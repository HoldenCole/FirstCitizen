// Officia: obligations come due. A Roman who took a service (gratia) was expected to return it when asked, and the
// asking came at the creditor's convenience, not his: a vote on a motion you dislike, a son to be brought forward,
// money in a bad year. Refusing is ingratitude, which Romans named as a vice beside cowardice. The other way round,
// a beneficium you did is a claim you may call in: votes, patronage, or a purse.
import type { GameState, Person } from './types';
import { ACTIONS } from './actions';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { addOpinion, addRelation, age, log, player, shortName } from './util';
import { addBond, bonds, bondsWith, breach, repay } from './bonds';
import * as fx from './effects';

/** Months before a debt can be called in, the gap between calls, and the monthly chance once one is ripe. */
export const RIPE = 12, GAP = 12, CALL = 0.05;
const him = (s: GameState, c: Record<string, unknown>) => s.people[String(c.pid)];
export const loanAsk = (s: GameState) => Math.round(Math.min(20_000, Math.max(2_000, s.player.money * 0.05)) / 500) * 500;
const sonOf = (s: GameState, p: Person) => Object.values(s.people).find((q) => q.fatherId === p.id && q.alive && q.gender === 'm' && age(s, q) >= 15 && age(s, q) <= 25);
/** Which way a man wants the pending motion to go: with his proposer, else with his bloc. */
export function wantsVote(s: GameState, p: Person): 'for' | 'against' {
  const m = s.senate.motion;
  if (!m || m.proposerId === p.id) return 'for';
  return (m.support[p.faction] ?? 0.5) >= 0.5 ? 'for' : 'against';
}

/** A legacy from a sworn friend's will: Romans named their amici in their wills, and counted them. */
export const willLegacy = (s: GameState, p: Person) => Math.round(Math.min(30_000, Math.max(2_000, (s.families[p.familyId]?.wealth ?? 0) * 0.02 * (0.5 + Math.max(0, p.opinion) / 100))) / 500) * 500;
const heirOf = (s: GameState, p: Person) => Object.values(s.people).filter((q) => q.fatherId === p.id && q.alive && q.gender === 'm' && age(s, q) >= 16 && q.familyId !== s.playerFamilyId).sort((a, b) => a.birthYear - b.birthYear)[0];

/** Bonds outlive the man: a friend's will is read, and debts pass to the eldest son, as Roman obligations did. */
export function deadBonds(s: GameState): void {
  for (const b of bonds(s).filter((x) => x.broken === undefined && s.people[x.pid] && !s.people[x.pid].alive)) {
    const p = s.people[b.pid];
    const son = heirOf(s, p);
    if ((b.kind === 'gratia' || b.kind === 'beneficium') && son && !bondsWith(s, son.id, b.kind).length) {
      b.pid = son.id; b.why = `his father's: ${b.why.replace(/^his father's: /, '')}`;
      log(s, `${shortName(p)} is dead, and ${b.kind === 'gratia' ? 'what you owed him passes to' : 'what he owed you passes to'} his son ${shortName(son)}, as such things do.`, 'event');
      continue;
    }
    if (b.kind === 'amicitia' && s.pending.some((e) => e.eventId === 'amici_will')) continue; // one will at a time; the next is read next month
    s.player.bonds = bonds(s).filter((x) => x !== b);
    if (b.kind === 'amicitia') s.pending.push({ eventId: 'amici_will', ctx: { pid: p.id, sum: willLegacy(s, p), son: son?.id ?? '' } });
  }
}

/** The oldest ripe debt is called in, now and then. */
export function officiaMonthly(s: GameState): void {
  if (!s.gameOver && !s.pending.length) deadBonds(s);
  const pl = s.sflags.officiaPledge; // a promised vote on a motion that lapsed or was withdrawn is void
  if (pl && pl.split('|')[2] !== s.senate.motion?.id) delete s.sflags.officiaPledge;
  if (s.gameOver || s.pending.length || s.player.soldier) return;
  const now = s.stats.monthsPlayed;
  if (now - (s.flags.officiaAt ?? -99) < GAP || !chance(s, CALL)) return;
  const due = bonds(s).filter((b) => b.kind === 'gratia' && b.broken === undefined && now - b.since >= RIPE && s.people[b.pid]?.alive && !s.people[b.pid].exiled).sort((a, b) => a.since - b.since)[0];
  if (!due) return;
  const p = s.people[due.pid];
  const m = s.senate.motion;
  const pc = player(s);
  let kind = 'officium_loan';
  if (m && pc.senator && s.player.inRome && m.proposerId !== s.playerId && !s.sflags.officiaPledge && chance(s, 0.6)) kind = 'officium_vote';
  else if (sonOf(s, p) && chance(s, 0.6)) kind = 'officium_son';
  s.flags.officiaAt = now;
  s.pending.push({ eventId: kind, ctx: { pid: p.id, why: due.why, stance: m ? wantsVote(s, p) : 'for', motion: m?.id ?? '', title: m?.title ?? '', son: sonOf(s, p)?.id ?? '' } });
}

const ingrate = (s: GameState, c: Record<string, unknown>, how: string) => breach(s, String(c.pid), how) || `${shortName(him(s, c))} says nothing, and does not ask again`;
const refuse = { label: 'Refuse him.', hint: () => 'Ingratitude: you break faith with him (his opinion −25, his house −15, dignitas −4, every man bound to you −5)' };

const EV: Record<string, EventDef> = {
  amici_will: {
    id: 'amici_will', image: '📜', title: (s, c) => `The Will of ${shortName(him(s, c))}`,
    text: (s, c) => `${shortName(him(s, c))}, your sworn friend, is dead, and his will is read before the seven witnesses. After the heirs come the friends, in the order he valued them, and your name is among the first: ${Number(c.sum).toLocaleString()} denarii "to my friend, who kept faith." Rome reads wills the way it reads election results.`,
    options: [
      { label: 'Accept it, and wear mourning for him.', hint: (_s, c) => `+${Number(c.sum).toLocaleString()} denarii; dignitas +1, for a man remembered in a friend's will`, effect: (s, c) => { const f = s.families[him(s, c)?.familyId ?? '']; if (f) f.wealth = Math.max(0, f.wealth - Number(c.sum)); return fx.join('You take the legacy, and the dark toga, and Rome counts the one as honour as surely as the other', fx.money(s, Number(c.sum)), fx.dignitas(s, 1)); } },
      { label: 'Give it back to his sons.', hint: (s, c) => `Dignitas +3; his house +20${s.people[String(c.son)] ? `; his son's opinion +25, and he owes you (beneficium)` : ''}`,
        effect: (s, c) => { const p = him(s, c); const son = s.people[String(c.son)]; addRelation(s, p.familyId, 20); if (son?.alive) { addOpinion(son, 25, 'You gave back his father\'s legacy'); addBond(s, 'beneficium', son.id, 'you gave back his father\'s legacy'); }
          return fx.join('You return the legacy to the family, with a letter that is read aloud in their atrium', fx.dignitas(s, 3), 'his house +20', son?.alive ? `${shortName(son)} +25, and he owes you (beneficium)` : ''); } },
      { label: 'Spend it on funeral games in his name.', hint: () => 'Popularity +4; dignitas +1', effect: (s) => fx.join('Gladiators fight at his tomb, and the people who never knew him cheer his name', fx.popularity(s, 4), fx.dignitas(s, 1)) },
    ],
  },
  officium_vote: {
    id: 'officium_vote', image: '🏛️', title: (s, c) => `${shortName(him(s, c))} Asks Your Vote`,
    valid: (s, c) => !!him(s, c)?.alive && s.senate.motion?.id === c.motion,
    text: (s, c) => `${shortName(him(s, c))} comes before the Senate meets. He does not mention ${String(c.why)}; he does not need to. He asks you to vote ${c.stance === 'for' ? 'for' : 'against'} "${String(c.title)}". "I know your mind on it," he says. "I am asking anyway."`,
    options: [
      { label: 'Give him your word.', labelFn: (_s, c) => `Give him your word: you will vote ${c.stance === 'for' ? 'for' : 'against'} it.`, hint: (_s, c) => `When the vote is taken: vote ${c.stance === 'for' ? 'for' : 'against'} it and the debt is repaid (his opinion +5). Vote the other way, or abstain, and you break faith`,
        effect: (s, c) => { s.sflags.officiaPledge = `${String(c.pid)}|${String(c.stance)}|${String(c.motion)}`; return `You give him your hand on it. Now you must vote ${c.stance === 'for' ? 'for' : 'against'} "${String(c.title)}"`; } },
      { label: 'Offer him something else: a gift, and your regrets.', hint: (s) => `−${loanAsk(s).toLocaleString()} denarii; the debt is repaid, but he takes it as an insult wrapped in silver (his opinion −5 in all)`,
        blocked: (s) => (s.player.money < loanAsk(s) ? 'You cannot afford a gift that would not insult him more' : null),
        effect: (s, c) => { const amt = loanAsk(s); const r = repay(s, String(c.pid)); addOpinion(him(s, c), -10, 'You paid him off instead of voting with him'); return fx.join('He takes the silver. He does not smile', fx.money(s, -amt), r, 'his opinion −10'); } },
      { ...refuse, effect: (s, c) => ingrate(s, c, 'you refused him your vote when he asked for it') },
    ],
  },
  officium_son: {
    id: 'officium_son', image: '👦', title: (s, c) => `${shortName(him(s, c))}'s Son`,
    valid: (s, c) => !!him(s, c)?.alive && !!s.people[String(c.son)]?.alive,
    text: (s, c) => `${shortName(him(s, c))} brings his son ${shortName(s.people[String(c.son)])} to your morning reception. The boy is ${age(s, s.people[String(c.son)])} and wants a career. His father reminds you, gently, of ${String(c.why)}, and asks you to take the young man into your following: to be seen at your side in the Forum, to learn the work, to be introduced.`,
    options: [
      { label: 'Take the boy on. You remember being young.', hint: () => 'Influence −4 and −1,000 denarii for his keep; the debt is repaid (his opinion +5); the son\'s opinion +25 and his house +5. A young man who owes you',
        effect: (s, c) => { const son = s.people[String(c.son)]; const r = repay(s, String(c.pid)); addOpinion(son, 25, 'You brought him forward as a young man'); addRelation(s, son.familyId, 5); addBond(s, 'beneficium', son.id, 'you brought him forward as a young man'); return fx.join(`${shortName(son)} walks behind you in the Forum all that year, and learns fast`, fx.influence(s, -4), fx.money(s, -1_000), r, 'his son +25, his house +5, and the son owes you (beneficium)'); } },
      { ...refuse, effect: (s, c) => ingrate(s, c, 'you would not bring his son forward') },
    ],
  },
  officium_loan: {
    id: 'officium_loan', image: '💰', title: (s, c) => `${shortName(him(s, c))} Needs Money`,
    valid: (s, c) => !!him(s, c)?.alive,
    text: (s, c) => `It is a bad year for ${shortName(him(s, c))}: a ship lost, a harvest failed, a son's debts. He would not ask a stranger. He asks you, because of ${String(c.why)}. The sum is ${loanAsk(s).toLocaleString()} denarii.`,
    options: [
      { label: 'Give it, and do not speak of repayment.', hint: (s) => `−${loanAsk(s).toLocaleString()} denarii; the debt is repaid with interest (his opinion +15, his house +5)`,
        blocked: (s) => (s.player.money < loanAsk(s) ? 'You do not have it' : null),
        effect: (s, c) => { const amt = loanAsk(s); const p = him(s, c); const r = repay(s, p.id); addOpinion(p, 10, 'You gave him money without a word of repayment'); addRelation(s, p.familyId, 5); return fx.join(`He weeps a little, and is ashamed of it`, fx.money(s, -amt), r, 'his opinion +10 more, his house +5'); } },
      { label: 'Give half, with excuses about your own expenses.', hint: (s) => `−${Math.round(loanAsk(s) / 2).toLocaleString()} denarii; the debt is repaid, but grudgingly (his opinion −5 in all)`,
        blocked: (s) => (s.player.money < loanAsk(s) / 2 ? 'You do not have even half' : null),
        effect: (s, c) => { const r = repay(s, String(c.pid)); addOpinion(him(s, c), -10, 'You gave him half of what he needed'); return fx.join('He thanks you, precisely', fx.money(s, -Math.round(loanAsk(s) / 2)), r, 'his opinion −10'); } },
      { ...refuse, effect: (s, c) => ingrate(s, c, 'you turned him away in his need') },
    ],
  },
};
Object.assign(EVENTS, EV);

/** Calling in a beneficium: the man who owes you pays, and the claim is spent. */
const purse = (s: GameState, p: Person) => Math.round(Math.min(10_000, Math.max(1_000, (s.families[p.familyId]?.wealth ?? 0) * 0.01)) / 500) * 500;
export const FAVOUR_VOTES = 3;
ACTIONS.push({
  id: 'call_in_favour', name: 'Call in a beneficium', category: 'politics',
  desc: 'A man who owes you a service (beneficium) can be asked to repay it: votes, patronage or a purse. The claim is spent.',
  visible: (s) => bonds(s).some((b) => b.kind === 'beneficium' && b.broken === undefined && s.people[b.pid]?.alive),
  blocked: (s) => (!s.player.inRome ? 'You must be in Rome.' : null),
  arg: {
    kind: 'route', label: 'Whom, and for what?',
    options: (s) => bonds(s).filter((b) => b.kind === 'beneficium' && b.broken === undefined && s.people[b.pid]?.alive).flatMap((b) => {
      const p = s.people[b.pid];
      const c = s.player.candidacy;
      return [
        c ? { value: `${p.id}|votes`, label: `${shortName(p)}: canvass for you`, detail: `Votes +${FAVOUR_VOTES} at your election (${b.why})` }
          : { value: `${p.id}|patron`, label: `${shortName(p)}: lend you his following`, detail: `Influence +6 (${b.why})` },
        { value: `${p.id}|purse`, label: `${shortName(p)}: a purse for your causes`, detail: `+${purse(s, p).toLocaleString()} denarii (${b.why})` },
      ];
    }),
  },
  run: (s, arg) => {
    const [pid, what] = String(arg).split('|');
    const p = s.people[pid];
    const b = p && bondsWith(s, pid, 'beneficium')[0];
    if (!b) return 'He owes you nothing now.';
    s.player.bonds = bonds(s).filter((x) => x !== b);
    if (what === 'votes' && s.player.candidacy) {
      const yr = s.player.candidacy.year;
      s.flags.beneficiumVotes = (s.flags.beneficiumVotesYear === yr ? s.flags.beneficiumVotes ?? 0 : 0) + FAVOUR_VOTES; s.flags.beneficiumVotesYear = yr;
      return fx.join(`${shortName(p)} walks the tribes for you, and tells every man he meets what you did for him`, `votes +${FAVOUR_VOTES} at the election`);
    }
    if (what === 'patron') return fx.join(`${shortName(p)}'s clients wait at your door for a month`, fx.influence(s, 6));
    return fx.join(`${shortName(p)} sends a purse, and a note that says only "We are quits"`, fx.money(s, purse(s, p)));
  },
});
