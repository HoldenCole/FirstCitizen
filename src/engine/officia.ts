// Officia: obligations come due. A Roman who took a service (gratia) was expected to return it when asked, and the
// asking came at the creditor's convenience, not his: a vote on a motion you dislike, a son to be brought forward,
// money in a bad year. Refusing is ingratitude, which Romans named as a vice beside cowardice. The other way round,
// a beneficium you did is a claim you may call in: votes, patronage, or a purse.
import type { GameState, Person } from './types';
import { ACTIONS } from './actions';
import { EVENTS, rollOpening, type EventDef, type Opening } from './events';
import { chance, rand } from './rng';
import { addOpinion, addRelation, age, log, onTheMarch, player, shortName, stat, wearsPurple } from './util';
import { dirtW, hold, holdName } from './indicia';
import { doorsNow } from './ianuae';
import { inRomeNow } from './presence';
import { headHere, rivals } from './rivalState';
import { nemesisHead } from './houses';
import { addBond, bonds, bondsWith, breach, cleanWhy, inheritWhy, repay } from './bonds';
import { rel } from './religionState';
import { senateChooses } from './elections';
import { inTheField } from './provstate';
import * as fx from './effects';
import { tell } from './told';
import { caduca, caducaHint } from './iusLiberorum';

/** Months before a debt can be called in, the gap between calls, and the monthly chance once one is ripe. */
export const LENT_FOR = 18, RIPE = 12, GAP = 12, CALL = 0.05;
const him = (s: GameState, c: Record<string, unknown>) => s.people[String(c.pid)];
/** What he asks: the sum he lent you, if this debt was a loan, else a share of your fortune. */
const due = (s: GameState, c: Record<string, unknown>) => Number(c.sum) || loanAsk(s);
const pietasUp = (s: GameState, d: number) => { const r = rel(s); const b = r.pietas; r.pietas = Math.max(0, Math.min(100, r.pietas + d)); const g = Math.round(r.pietas - b); return g ? `pietas ${g > 0 ? '+' : '−'}${Math.abs(g)}` : ''; };
const settleCost = (s: GameState) => bonds(s).filter((b) => b.kind === 'gratia' && b.broken === undefined).reduce((n, b) => n + (b.sum ?? 2_000), 0);
export const loanAsk = (s: GameState) => Math.round(Math.min(20_000, Math.max(2_000, s.player.money * 0.05)) / 500) * 500;
/** The sons his house can send or leave: a real man's are those history gave him, never one this game invented for him. */
const sonsOf = (s: GameState, p: Person): Person[] => Object.values(s.people).filter((q) => q.fatherId === p.id && q.alive && q.gender === 'm' && (!p.hist || !!q.hist));
/** A son old enough to run up debts of his own. */
const hasSon = (s: GameState, p: Person): boolean => sonsOf(s, p).some((q) => age(s, q) >= 16);
const sonOf = (s: GameState, p: Person) => sonsOf(s, p).find((q) => age(s, q) >= 15 && age(s, q) <= 25);
/** What a friend leaves in his will, a different thing each time (told.ts). */
const LEGACY = ['a silver cup and his copy of Ennius', 'a ring, and the dice that you always said were loaded', 'a walking-stick, "since he will be needing one"', 'a small table of citrus wood, with the mark on it where you put down the lamp', 'two jars from the year that you met, both of them full', 'a Greek cloak that he never dared to wear'];

/** Which way a man wants the pending motion to go: with his proposer, else with his bloc. */
export function wantsVote(s: GameState, p: Person): 'for' | 'against' {
  const m = s.senate.motion;
  if (!m || m.proposerId === p.id) return 'for';
  return (m.support[p.faction] ?? 0.5) >= 0.5 ? 'for' : 'against';
}

/** A legacy from a sworn friend's will: Romans named their amici in their wills, and counted them. */
export const willLegacy = (s: GameState, p: Person) => Math.round(Math.min(30_000, Math.max(2_000, (s.families[p.familyId]?.wealth ?? 0) * 0.02 * (0.5 + Math.max(0, p.opinion) / 100))) / 500) * 500;
const heirOf = (s: GameState, p: Person) => sonsOf(s, p).filter((q) => age(s, q) >= 16 && q.familyId !== s.playerFamilyId).sort((a, b) => a.birthYear - b.birthYear)[0];

/** Bonds outlive the man: a friend's will is read, and debts pass to the eldest son, as Roman obligations did. */
export function deadBonds(s: GameState): void {
  for (const b of bonds(s).filter((x) => x.broken === undefined && s.people[x.pid] && !s.people[x.pid].alive)) {
    const p = s.people[b.pid];
    const son = heirOf(s, p);
    // a loan is owed to the house even with no grown son: it passes to the head of his family
    const head = s.families[p.familyId]?.headId ? s.people[s.families[p.familyId].headId!] : undefined;
    const to = son ?? (b.sum && head?.alive && head.id !== s.playerId ? head : undefined);
    if ((b.kind === 'gratia' || b.kind === 'beneficium') && to && !bondsWith(s, to.id, b.kind).length) {
      const heir = to;
      b.pid = heir.id; b.why = inheritWhy(b.why, heir === son ? 'his' : 'kin');
      log(s, `${shortName(p)} is dead, and ${b.kind === 'gratia' ? 'what you owed him passes to' : 'what he owed you passes to'} ${heir === son ? 'his son' : 'the head of his house,'} ${shortName(heir)}, as such things do.`, 'event');
      continue;
    }
    if (b.kind === 'amicitia' && s.pending.some((e) => e.eventId === 'amici_will')) continue; // one will at a time; the next is read next month
    s.player.bonds = bonds(s).filter((x) => x !== b);
    if (b.kind === 'amicitia') s.sflags.mourned = [...(s.sflags.mourned ?? '').split(',').filter(Boolean).filter((x) => x !== p.id), p.id].slice(-5).join(',');
    if (b.kind === 'amicitia') {
      // the will of a close friend is a scene (at most every two years); a lesser friend's is a line in the day's news
      const sum = willLegacy(s, p);
      // a true friend's will is always a scene; a rich acquaintance's only when no will has been staged for two years
      if (p.opinion >= 30 || (sum >= 10_000 && s.stats.monthsPlayed - (s.flags.willSceneAt ?? -99) >= 24)) {
        s.flags.willSceneAt = s.stats.monthsPlayed;
        s.pending.push({ eventId: 'amici_will', ctx: { pid: p.id, sum, son: son?.id ?? '' } });
      } else {
        const small = Math.round(sum / 4 / 100) * 100;
        const fam = s.families[p.familyId]; if (fam) fam.wealth = Math.max(0, fam.wealth - small);
        log(s, fx.join(`${shortName(p)}'s will is read: to his friend, ${tell(s, 'legacy', LEGACY)}.`, fx.money(s, small)), 'event');
      }
    }
  }
}


/** The Parentalia's openings, so the February rites read differently from year to year (Ovid, Fasti 2.533–582: the
 *  tile and garlands, grain and salt, bread soaked in wine and violets; the temples shut and no weddings; the old woman's
 *  rite to Tacita; John the Lydian, On the Months 4.29: the magistrates without their insignia). */
export const PARENTALIA_OPENINGS: Opening[] = [
  { text: () => 'It is the days of the Parentalia, when the temples close and Romans carry violets, salt and bread soaked in wine out to the tombs along the roads.' },
  { text: () => 'February, and the doors of the temples are shut: for nine days the dead are owed their due, no one marries, and the magistrates go about without their insignia.' },
  { text: () => 'The Feralia is close. Along the roads out of the city the tombs are swept and garlanded, little lamps burn in their niches, and families sit at the graves to eat with their dead.' },
  { text: (s) => `A raw February morning, and the steward has the baskets ready: a tile wreathed with garlands, a scattering of grain, a pinch of salt, bread soaked in wine and loose violets. ${s.year >= 10 ? 'The dead, Ovid says, ask no more than that.' : 'The dead, the old women say, ask no more than that.'}` },
  { text: () => 'The city goes quiet for its dead. Weddings wait until the month is out, and every road beyond the gates is full of families carrying baskets out to the tombs.' },
  { text: () => 'In the next street an old woman is doing the rite to Tacita, the silent goddess, with black beans and thread and a fish\'s head sewn shut, and the tombs along the roads are crowded with the living.' },
];

/** The oldest ripe debt is called in, now and then. */
export function officiaMonthly(s: GameState): void {
  if (!s.gameOver && !s.pending.length) deadBonds(s);
  const pl = s.sflags.officiaPledge; // a promised vote on a motion that lapsed or was withdrawn is void
  if (pl && pl.split('|')[2] !== s.senate.motion?.id) delete s.sflags.officiaPledge;
  if (s.gameOver || s.pending.length || s.player.soldier) return;
  const now = s.stats.monthsPlayed;
  // the Parentalia in February: the rites at the tombs of the friends whose wills named you
  const mourned = (s.sflags.mourned ?? '').split(',').filter((id) => s.people[id]);
  if (s.month === 0 && mourned.length && s.flags.parentaliaYear !== s.year && s.player.inRome && chance(s, 0.5)) {
    s.flags.parentaliaYear = s.year;
    const ctx: Record<string, string | number> = { ids: mourned.join(',') };
    ctx.o = rollOpening(s, 'parentalia', PARENTALIA_OPENINGS, ctx);
    s.pending.push({ eventId: 'parentalia_friends', ctx });
    return;
  }
  // abroad: a sworn friend in Rome keeps your name alive in the Senate while you are away
  if (!s.player.inRome && !player(s).exiled && !onTheMarch(s) && now - (s.flags.romeFriendAt ?? -99) >= ROME_FRIEND_GAP && chance(s, 0.05)) {
    const f = bonds(s).filter((b) => b.kind === 'amicitia' && b.broken === undefined).map((b) => s.people[b.pid]).find((q) => q?.alive && q.senator && !q.exiled && q.opinion >= 10 && !inTheField(s, q.id));
    if (f) { s.flags.romeFriendAt = now; s.pending.push({ eventId: 'friend_in_rome', ctx: { pid: f.id, v: freshLetter(s) } }); return; }
  }
  // old age: the reckoning of a life's obligations, once
  if (!s.flags.lastAccounts && age(s, player(s)) >= 62 && s.player.inRome && bonds(s).length >= 2 && chance(s, 0.03)) { s.flags.lastAccounts = 1; s.pending.push({ eventId: 'last_accounts', ctx: {} }); return; }
  // a young man of another house asks to follow you in the Forum, as you once followed a great man
  const pc0 = player(s);
  if (pc0.senator && pc0.dignitas >= 150 && age(s, pc0) >= 38 && s.player.inRome && now - (s.flags.protegeAt ?? -99) >= 36 && bonds(s).filter((b) => b.why.startsWith('you brought him forward')).length < 3 && chance(s, 0.03)) {
    const y = Object.values(s.people).find((q) => q.alive && !q.exiled && q.gender === 'm' && q.familyId !== s.playerFamilyId && age(s, q) >= 17 && age(s, q) <= 24 && q.fatherId && s.people[q.fatherId]?.alive && !bondsWith(s, q.id).length && chance(s, 0.3));
    if (y) { s.flags.protegeAt = now; s.pending.push({ eventId: 'protege_asks', ctx: { pid: y.id, father: y.fatherId! } }); return; }
  }
  // money is asked for again within two years: nobody forgets that he lent it (R728)
  const lent = bonds(s).find((b) => b.kind === 'gratia' && b.broken === undefined && b.sum && now - b.since >= LENT_FOR && b.pid !== s.princepsId && s.people[b.pid]?.alive && !s.people[b.pid].exiled);
  if (now - (s.flags.officiaAt ?? -99) < GAP || (!lent && !chance(s, CALL))) return;
  const due = lent ?? bonds(s).filter((b) => b.kind === 'gratia' && b.broken === undefined && now - b.since >= RIPE && s.people[b.pid]?.alive && !s.people[b.pid].exiled && b.pid !== s.princepsId).sort((a, b) => a.since - b.since)[0];
  if (!due) return;
  const p = s.people[due.pid];
  const m = s.senate.motion;
  const pc = player(s);
  let kind = 'officium_loan';
  if (due.sum) kind = 'officium_loan';
  else if (m && pc.senator && s.player.inRome && m.proposerId !== s.playerId && !s.sflags.officiaPledge && chance(s, 0.6)) kind = 'officium_vote';
  else if (sonOf(s, p) && chance(s, 0.6)) kind = 'officium_son';
  s.flags.officiaAt = now;
  s.pending.push({ eventId: kind, ctx: { pid: p.id, why: due.why, stance: m ? wantsVote(s, p) : 'for', motion: m?.id ?? '', title: m?.title ?? '', son: sonOf(s, p)?.id ?? '', sum: kind === 'officium_loan' ? due.sum ?? 0 : 0, n: kind === 'officium_loan' && due.sum ? s.flags.officiaAsked ?? 0 : 0 } });
  if (kind === 'officium_loan' && due.sum) s.flags.officiaAsked = (s.flags.officiaAsked ?? 0) + 1;
}

const ingrate = (s: GameState, c: Record<string, unknown>, how: string) => breach(s, String(c.pid), how) || `${shortName(him(s, c))} says nothing, and does not ask again`;
const refuse = { label: 'Refuse him.', hint: () => 'Ingratitude: you break faith with him (his opinion −25, his house −15, dignitas −4, every man bound to you −5)' };

/** A bond's reason as a noun phrase: "he stood by you at your trial" reads "how he stood by you at your trial". */
const deed = (why: unknown): string => { const w = cleanWhy(String(why)); return /^(he|you|his|your|they)\b/.test(w) ? `how ${w}` : w; };

/** Months between two letters from a friend in Rome while you are abroad. */
export const ROME_FRIEND_GAP = 36;
/** What the friend in Rome writes (friend_in_rome): the news differs, the offer is the same. Chosen when the letter is
 *  queued (ctx.v), never one of the last two he sent (s.flags.romeLetter_1, _2). */
export const ROME_LETTERS: ((s: GameState, name: string) => string)[] = [
  (_s, n) => `A letter reaches you from Rome, from your sworn friend ${n}. The city forgets an absent man quickly, he writes; men who smiled at you are already saying things in the Senate they would not say to your face. "Tell me what you want done, and I will do it."`,
  (_s, n) => `${n} writes from Rome: someone in the Senate has taken to calling you "our absent Alexander", and the joke is getting more laughter than it deserves. "Say the word and I will answer it, in the House or out of it."`,
  (_s, n) => `A thick packet from ${n}: the price of bread, a trial the whole Forum is talking about, a scandal at a dinner party, and at the very end, as if in passing, that two of your clients have been seen at another man's door in the mornings. "I can keep them warm for you, if you like."`,
  (_s, n) => `${n} writes that a story is going round the barbers' shops: that you are making yourself rich where you are, and will come home to buy the consulship. He does not believe it, he says, but others are beginning to. "Let me answer it for you."`,
  (_s, n) => `A letter from ${n}, written in Greek in case it is opened on the road. A man has been asking about your affairs in Rome: your debts, your freedmen, who visits your house. He has been paying for the answers. "Tell me how you want this handled."`,
  (_s, n) => `${n} has called at your house in Rome, he writes. Your steward keeps it well, but the morning crowd at your door has thinned, and men who used to wait there have found other doors. "A house needs a master, or a friend who stands in for him."`,
  (_s, n) => `${n} writes from his villa in the hills: the city is hot and empty and the House is in recess, but in the autumn certain men mean to raise your name in the Senate while you cannot answer. "Use me. That is what friends are for."`,
];
/** "the city is hot and empty and the House is in recess": a letter of the late summer */
const HOT_LETTER = 6;
/** the next letter: never one of the last two (key_1 is the latest) */
function freshLetter(s: GameState): number {
  const recent = [s.flags.romeLetter_1, s.flags.romeLetter_2].filter((x) => x !== undefined);
  const left = ROME_LETTERS.map((_, i) => i).filter((i) => !recent.includes(i) && (i !== HOT_LETTER || (s.month >= 6 && s.month <= 8)));
  const v = left[Math.floor(rand(s) * left.length)];
  if (s.flags.romeLetter_1 !== undefined) s.flags.romeLetter_2 = s.flags.romeLetter_1;
  s.flags.romeLetter_1 = v;
  return v;
}

/** How a loan without interest is asked for, the first time and the times after it (R893). */
const WANTED: ((n: string, sum: string) => string)[] = [
  (n, sum) => `${n} sends his freedman with a polite note: the ${sum} denarii he lent you without interest are wanted back. It has been a bad year for him.`,
  (n, sum) => `It is the same freedman, and a shorter note. ${n} had understood that it would be this year. There are ${sum} denarii, and he has underlined the number.`,
  (n, sum) => `There is no note this time. ${n} has come himself, and has sat down, and is looking at your furniture as if he were adding it up. "${sum}," he says at last.`,
  (n, sum) => `${n} no longer mentions the ${sum} denarii. He asks after your health, in front of people, in a certain voice. Everybody in the portico knows what the voice is about.`,
  (n, sum) => `The freedman of ${n} knows your doorkeeper by name now, and they have been talking about their knees. He is sorry to trouble you. It is about the ${sum} denarii.`,
];
/** A loan may be worked off only by a man who cannot pay even half, and who has been asked before (R893). */
const mayWorkItOff = (s: GameState, c: Record<string, string | number>): boolean => !!c.sum && s.player.money < due(s, c) / 2 && Number(c.n ?? 0) >= 1;
const EV: Record<string, EventDef> = {
  friend_in_rome: {
    id: 'friend_in_rome', image: '✉', title: (s, c) => `A Letter from ${shortName(him(s, c))}`,
    valid: (s, c) => !!him(s, c)?.alive,
    text: (s, c) => ROME_LETTERS[Math.abs(Math.trunc(Number(c.v) || 0)) % ROME_LETTERS.length](s, shortName(him(s, c))),
    options: [
      { label: 'Ask him to speak for you in the Senate.', hint: () => 'Dignitas +3; his opinion −2, for it costs him', effect: (s, c) => { addOpinion(him(s, c), -2, 'He spoke for you in the Senate while you were away'); return fx.join(`${shortName(him(s, c))} rises in the Curia and answers your critics by name`, fx.dignitas(s, 3)); } },
      { label: 'Ask him to keep your clients warm.', hint: () => 'Clients +3; influence +2', effect: (s, c) => fx.join(`${shortName(him(s, c))}'s door is open to your clients every morning you are away`, fx.clients(s, 3), fx.influence(s, 2)) },
      { label: 'Tell him you need nothing, and thank him.', hint: () => 'His opinion +5', effect: (s, c) => { addOpinion(him(s, c), 5, 'You asked nothing of him'); return `You write back about the weather, the wine and his children. He keeps the letter (his opinion +5)`; } },
    ],
  },
  parentalia_friends: {
    id: 'parentalia_friends', image: '🌸', title: () => 'The Parentalia',
    text: (s, c) => `${(PARENTALIA_OPENINGS[Number(c.o ?? 0)] ?? PARENTALIA_OPENINGS[0]).text(s, c)} Your own dead have their rites. So do your friends: ${String(c.ids).split(',').map((id) => shortName(s.people[id])).join(', ')}, whose will${String(c.ids).includes(',') ? 's' : ''} named you. ${String(c.ids).includes(',') ? 'Their sons' : 'His family'} will notice who comes.`,
    options: [
      { label: 'Go out to their tombs yourself, with offerings.', hint: (_s, c) => `−${(300 * String(c.ids).split(',').length).toLocaleString()} denarii; pietas +2; each friend's house +5`,
        effect: (s, c) => { const ids = String(c.ids).split(','); for (const id of ids) { const f = s.families[s.people[id]?.familyId ?? '']; if (f) addRelation(s, f.id, 5); } return fx.join('You stand at each tomb on the Appian Way while the slaves set out the violets. The sons see you', fx.money(s, -300 * ids.length), pietasUp(s, 2), `${ids.length === 1 ? 'his house' : 'their houses'} +5`); } },
      { label: 'Send a freedman with the offerings.', hint: () => '−200 denarii; nothing more', effect: (s) => fx.join('The rites are done, correctly, by someone else', fx.money(s, -200)) },
      { label: 'Let the dead look after themselves this year.', hint: () => 'Pietas −2; each friend\'s house −5', effect: (s, c) => { const ids = String(c.ids).split(','); for (const id of ids) { const f = s.families[s.people[id]?.familyId ?? '']; if (f) addRelation(s, f.id, -5); } return fx.join('No one from your house is seen at their tombs. It is remarked on', pietasUp(s, -2), `${ids.length === 1 ? 'his house' : 'their houses'} −5`); } },
    ],
  },
  protege_asks: {
    id: 'protege_asks', image: '🧑‍🎓', title: (s, c) => `${shortName(him(s, c))} Asks to Follow You`,
    valid: (s, c) => !!him(s, c)?.alive && !!s.people[String(c.father)]?.alive,
    text: (s, c) => `${shortName(s.people[String(c.father)])} brings his son ${shortName(him(s, c))} to your morning reception. The young man wants what you once wanted: to follow a great man for a year, carry his papers, hear him speak, and be seen at his side. His father does not say that this would put his house in your debt. He does not need to.`,
    options: [
      { label: 'Take him on.', hint: () => 'Influence −3; the young man owes you (beneficium); his opinion +20, his father +15, his house +10',
        effect: (s, c) => { const y = him(s, c), f = s.people[String(c.father)]; addBond(s, 'beneficium', y.id, 'you brought him forward in the Forum'); addOpinion(y, 20, 'You brought him forward'); addOpinion(f, 15, 'You took his son into your following'); addRelation(s, y.familyId, 10); return fx.join(`${shortName(y)} ${player(s).currentOffice === 'consul' || player(s).currentOffice === 'praetor' ? 'walks behind your lictors' : 'walks a step behind you'} all year, and learns how a Roman speaks`, fx.influence(s, -3), 'he owes you (beneficium); his father +15, his house +10'); } },
      { label: 'Decline, kindly: your following is full.', hint: () => 'His father −5', effect: (s, c) => { addOpinion(s.people[String(c.father)], -5, 'You declined his son'); return 'The father bows and takes his son to another man\'s door'; } },
    ],
  },
  last_accounts: {
    id: 'last_accounts', image: '🕯️', title: () => 'The Accounts of a Life',
    text: (s) => { const owe = bonds(s).filter((b) => b.kind === 'gratia' && b.broken === undefined).length, broken = bonds(s).filter((b) => b.broken !== undefined && s.people[b.pid]?.alive).length; return `You are old. One winter evening you have the steward bring the household books, and then, because they are not in the books, you make a list of the other debts: ${owe ? `${owe === 1 ? 'one man' : `${owe} men`} you still owe` : 'no man you still owe'}, ${broken ? `${broken === 1 ? 'one living man' : `${broken} living men`} whose faith you broke` : 'no living man whose faith you broke'}. ${s.year >= -44 ? 'Cicero wrote that friendship is the only thing in human life on whose usefulness everyone agrees.' : 'Your father used to say that a man is worth what his friends will do for him.'}`; },
    options: [
      { label: 'Repay every debt you owe, in coin, before you die.', hint: (s) => `−${settleCost(s).toLocaleString()} denarii (each loan at its full sum, other debts 2,000); every debt of gratia is repaid (each man +5), and none passes to your son`,
        blocked: (s) => (!bonds(s).some((b) => b.kind === 'gratia' && b.broken === undefined) ? 'You owe no one' : s.player.money < settleCost(s) ? 'You cannot afford it' : null),
        effect: (s) => { const cost = settleCost(s); const owed = bonds(s).filter((b) => b.kind === 'gratia' && b.broken === undefined).map((b) => b.pid); for (const pid of owed) repay(s, pid); return fx.join(`Letters go out with your seal, each with a gift. ${owed.length} m${owed.length === 1 ? 'an is' : 'en are'} repaid`, fx.money(s, -cost)); } },
      { label: 'Go to the men whose faith you broke, and ask their pardon.', hint: () => 'Dignitas −2, for pride swallowed; each living man you wronged: the breach is forgiven (his opinion +20, the bond is ended)',
        blocked: (s) => (!bonds(s).some((b) => b.broken !== undefined && s.people[b.pid]?.alive) ? 'There is no one to ask' : null),
        effect: (s) => { const ws = bonds(s).filter((b) => b.broken !== undefined && s.people[b.pid]?.alive); for (const b of ws) addOpinion(s.people[b.pid], 20, 'He came, old, to ask my pardon'); s.player.bonds = bonds(s).filter((b) => !ws.includes(b)); return fx.join(`You go on foot, without lictors. ${[...new Set(ws.map((b) => shortName(s.people[b.pid])))].join(', ')} ${ws.length === 1 ? 'hears' : 'hear'} you out`, fx.dignitas(s, -2), 'the old wounds are closed'); } },
      { label: 'Write a dialogue on friendship, and name your friends in it.', hint: () => 'Dignitas +4; every sworn friend still living +10; your son inherits the fame of it', effect: (s) => { const fs = bonds(s).filter((b) => b.kind === 'amicitia' && b.broken === undefined && s.people[b.pid]?.alive); for (const b of fs) addOpinion(s.people[b.pid], 10, 'He named me in his dialogue on friendship'); s.flags.memoirHeirDig = (s.flags.memoirHeirDig ?? 0) + 5; return fx.join(`The book is copied and read aloud at dinners${fs.length ? `; ${fs.map((b) => shortName(s.people[b.pid])).join(', ')} ${fs.length === 1 ? 'finds himself' : 'find themselves'} in it` : ''}`, fx.dignitas(s, 4), 'your heir: dignitas +5 when he inherits'); } },
    ],
  },
  amici_will: {
    id: 'amici_will', image: '📜', title: (s, c) => `The Will of ${shortName(him(s, c))}`,
    text: (s, c) => `${shortName(him(s, c))}, your sworn friend, is dead, and his will is read before the seven witnesses. After the heirs come the friends, in the order he valued them, and your name is among the first: ${Number(c.sum).toLocaleString()} denarii "to my friend, who kept faith." Rome reads wills the way it reads election results.`,
    options: [
      { label: 'Accept it, and wear mourning for him.', hint: (s, c) => `+${caduca(s, Number(c.sum)).kept.toLocaleString()} denarii${caducaHint(s)}; dignitas +1, for a man remembered in a friend's will`, effect: (s, c) => { const f = s.families[him(s, c)?.familyId ?? '']; if (f) f.wealth = Math.max(0, f.wealth - Number(c.sum)); const cd = caduca(s, Number(c.sum)); return fx.join('You take the legacy, and the dark toga, and Rome counts the one as honour as surely as the other', fx.money(s, cd.kept), cd.note, fx.dignitas(s, 1)); } },
      { label: 'Give it back to his sons.', hint: (s, c) => `Dignitas +3; his house +20${s.people[String(c.son)] ? `; his son's opinion +25, and he owes you (beneficium)` : ''}`,
        effect: (s, c) => { const p = him(s, c); const son = s.people[String(c.son)]; addRelation(s, p.familyId, 20); if (son?.alive) { addOpinion(son, 25, 'You gave back his father\'s legacy'); addBond(s, 'beneficium', son.id, 'you gave back his father\'s legacy'); }
          return fx.join('You return the legacy to the family, with a letter that is read aloud in their atrium', fx.dignitas(s, 3), 'his house +20', son?.alive ? `${shortName(son)} +25, and he owes you (beneficium)` : ''); } },
      { label: 'Spend it on funeral games in his name.', hint: () => 'Popularity +4; dignitas +1', effect: (s) => fx.join('Gladiators fight at his tomb, and the people who never knew him cheer his name', fx.popularity(s, 4), fx.dignitas(s, 1)) },
    ],
  },
  officium_vote: {
    id: 'officium_vote', image: '🏛️', title: (s, c) => `${shortName(him(s, c))} Asks Your Vote`,
    valid: (s, c) => !!him(s, c)?.alive && s.senate.motion?.id === c.motion,
    text: (s, c) => `${shortName(him(s, c))} comes before the Senate meets. He does not mention ${deed(c.why)}; he does not need to. He asks you to vote ${c.stance === 'for' ? 'for' : 'against'} "${String(c.title)}". "I know your mind on it," he says. "I am asking anyway."`,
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
    text: (s, c) => `${shortName(him(s, c))} brings his son ${shortName(s.people[String(c.son)])} to your morning reception. The boy is ${age(s, s.people[String(c.son)])} and wants a career. His father reminds you, gently, of ${deed(c.why)}, and asks you to take the young man into your following: to be seen at your side in the Forum, to learn the work, to be introduced.`,
    options: [
      { label: 'Take the boy on. You remember being young.', hint: () => 'Influence −4 and −1,000 denarii for his keep; the debt is repaid (his opinion +5); the son\'s opinion +25 and his house +5. A young man who owes you',
        effect: (s, c) => { const son = s.people[String(c.son)]; const r = repay(s, String(c.pid)); addOpinion(son, 25, 'You brought him forward as a young man'); addRelation(s, son.familyId, 5); addBond(s, 'beneficium', son.id, 'you brought him forward as a young man'); return fx.join(`${shortName(son)} walks behind you in the Forum all that year, and learns fast`, fx.influence(s, -4), fx.money(s, -1_000), r, 'his son +25, his house +5, and the son owes you (beneficium)'); } },
      { ...refuse, effect: (s, c) => ingrate(s, c, 'you would not bring his son forward') },
    ],
  },
  officium_loan: {
    id: 'officium_loan', image: '💰', title: (s, c) => `${shortName(him(s, c))} Needs Money`,
    valid: (s, c) => !!him(s, c)?.alive,
    text: (s, c) => c.sum ? WANTED[Math.min(Number(c.n ?? 0), WANTED.length - 1)](shortName(him(s, c)), due(s, c).toLocaleString()) : `It is a bad year for ${shortName(him(s, c))}: a ship lost, a harvest failed, ${hasSon(s, him(s, c)) ? 'a son' : 'a friend'}'s debts. He would not ask a stranger. He asks you, because of ${deed(c.why)}. The sum is ${due(s, c).toLocaleString()} denarii.`,
    options: [
      { label: 'Give it, and do not speak of repayment.', labelFn: (_s, c) => (c.sum ? 'Repay him in full, with your thanks.' : 'Give it, and do not speak of repayment.'), hint: (s, c) => (c.sum ? `−${due(s, c).toLocaleString()} denarii; the loan is repaid, and the debt with it (his opinion +5)` : `−${due(s, c).toLocaleString()} denarii; the debt is repaid with interest (his opinion +15, his house +5)`),
        blocked: (s, c) => (s.player.money < due(s, c) ? 'You do not have it' : null),
        effect: (s, c) => { const amt = due(s, c); const p = him(s, c); const r = repay(s, p.id); if (c.sum) return fx.join('You count it out to his freedman yourself, and send a cup of good wine with it', fx.money(s, -amt), r); addOpinion(p, 10, 'You gave him money without a word of repayment'); addRelation(s, p.familyId, 5); return fx.join(`He weeps a little, and is ashamed of it`, fx.money(s, -amt), r, 'his opinion +10 more, his house +5'); } },
      { label: 'Give half, with excuses about your own expenses.', labelFn: (_s, c) => (c.sum ? 'Repay half, and ask for time on the rest he will never see.' : 'Give half, with excuses about your own expenses.'), hint: (s, c) => `−${Math.round(due(s, c) / 2).toLocaleString()} denarii; the debt is repaid, but grudgingly (his opinion −5 in all)`,
        blocked: (s, c) => (s.player.money < due(s, c) / 2 ? 'You do not have even half' : null),
        effect: (s, c) => { const r = repay(s, String(c.pid)); addOpinion(him(s, c), -10, 'You gave him half of what he needed'); return fx.join('He thanks you, precisely', fx.money(s, -Math.round(due(s, c) / 2)), r, 'his opinion −10'); } },
      { label: 'Tell him plainly that you cannot, and ask for time.', hint: () => 'Only when you cannot pay even half: no breach; the debt stands and he will ask again in a year (his opinion −5)',
        blocked: (s, c) => (s.player.money >= due(s, c) / 2 ? 'You can afford at least half' : null), hidden: (s, c) => s.player.money >= due(s, c) / 2,
        effect: (s, c) => { addOpinion(him(s, c), -5, 'You could not pay what you owed him'); s.flags.officiaAt = s.stats.monthsPlayed; return `${shortName(him(s, c))} looks at your atrium, and believes you. "Next year, then" (his opinion −5)`; } },
      { label: 'Offer to work it off.', hint: (s) => `Only when you cannot pay even half, and he has asked before: a season of his errands, his letters and his tenants, and you are quits. Stress +10, dignitas −2${stat(player(s), 'stewardship') >= 8 ? '; his opinion +5, as you do it well' : ''}`,
        hidden: (s, c) => !mayWorkItOff(s, c), blocked: (s, c) => (mayWorkItOff(s, c) ? null : 'He would rather have the money, and you have it.'),
        effect: (s, c) => { const p = him(s, c), r = repay(s, p.id); delete s.flags.officiaAsked; if (stat(player(s), 'stewardship') >= 8) addOpinion(p, 5, 'You worked off what you owed him, and did it well'); return fx.join('You are up before he is, for a whole season. You find out how many steps there are in his house, and who has been watering the wine. At the end of it he tears the tablet across, and gives you both halves', r, fx.stress(s, 10), fx.dignitas(s, -2)); } },
      { ...refuse, effect: (s, c) => ingrate(s, c, 'you turned him away in his need') },
    ],
  },
};
Object.assign(EVENTS, EV);

/** Favours with a name (R729): what he does for you, and what it costs beyond being in his debt. The same are asked, and called in. */
interface Service { id: string; ask: string; did: string; price: number; gain: (s: GameState, p: Person) => string | null; run: (s: GameState, p: Person) => string }
/** Whom he would take you to: a great man with something on foot who does not know you, or the first man of the year. */
function meets(s: GameState, by: Person): Person | undefined {
  const ok = (p: Person | undefined): p is Person => !!p && p.alive && !p.exiled && p.gender === 'm' && p.id !== by.id && p.familyId !== s.playerFamilyId && p.familyId !== by.familyId && p.opinion < 15 && p.opinion > -40 && !wearsPurple(s, p) && inRomeNow(s, p);
  return doorsNow(s).find((o) => o.why?.startsWith('He must') && ok(o.man))?.man ?? Object.values(s.people).filter((p) => ok(p) && (p.currentOffice === 'consul' || p.currentOffice === 'censor')).sort((a, b) => b.dignitas - a.dignitas)[0];
}
const foeOf = (s: GameState, by: Person): Person | undefined => { const p = nemesisHead(s) ?? rivals(s).map((r) => headHere(s, r.famId)).find((x) => !!x); return p && p.id !== by.id && p.familyId !== by.familyId && dirtW(s, p) < 3 ? p : undefined; };
const SERVICES: Service[] = [
  { id: 'court', ask: 'to speak for you in court', did: 'he spoke for you at your trial', price: 3, gain: (s, p) => (s.player.trial && s.player.trial.prosecutorId !== p.id && s.player.trial.defendantId !== p.id ? 'Your chance at the trial +6%' : null),
    run: (s, p) => { const t = s.player.trial!; t.edge = (t.edge ?? 0) + 0.06; return `${shortName(p)} will sit on your bench, in his good toga (your chance at the trial +6%)`; } },
  { id: 'meet', ask: 'to bring you to a man', did: 'he took you to a man you wished to know', price: 2, gain: (s, p) => { const m = meets(s, p); return m ? `${shortName(m)}'s opinion of you +12` : null; },
    run: (s, p) => { const m = meets(s, p)!; addOpinion(m, 12, `${shortName(p)} brought you to me`); return `${shortName(p)} walks you to ${shortName(m)}'s door, and says who you are (his opinion +12)`; } },
  { id: 'know', ask: 'what he knows of your enemy', did: 'he told you what he knew of your enemy', price: 4, gain: (s, p) => { const f = foeOf(s, p); return f ? `Something to hold against ${shortName(f)}` : null; },
    run: (s, p) => { const f = foeOf(s, p)!; hold(s, f, Math.min(3, dirtW(s, f) + 1) as 1 | 2 | 3); return `${shortName(p)} shuts the door, and tells you. You hold ${holdName(s, f)}`; } },
];
const services = (s: GameState, p: Person) => SERVICES.flatMap((v) => { const g = v.gain(s, p); return g ? [{ v, g }] : []; });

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
        c ? { value: `${p.id}|votes`, label: `${shortName(p)}: canvass for you`, detail: `Votes +${FAVOUR_VOTES} at your election (${cleanWhy(b.why)})` }
          : { value: `${p.id}|patron`, label: `${shortName(p)}: lend you his following`, detail: `Influence +6 (${cleanWhy(b.why)})` },
        ...services(s, p).map(({ v, g }) => ({ value: `${p.id}|${v.id}`, label: `${shortName(p)}: ${v.ask}`, detail: `${g} (${cleanWhy(b.why)})` })),
        { value: `${p.id}|purse`, label: `${shortName(p)}: a purse for your causes`, detail: `+${purse(s, p).toLocaleString()} denarii (${cleanWhy(b.why)})` },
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
      return fx.join(`${shortName(p)} ${senateChooses(s) ? 'goes from one senator\'s door to the next' : 'walks the tribes'} for you, and tells every man he meets what you did for him`, `votes +${FAVOUR_VOTES} at the election`);
    }
    { const v = SERVICES.find((x) => x.id === what); if (v?.gain(s, p)) return v.run(s, p); }
    if (what === 'patron') return fx.join(`${shortName(p)}'s clients wait at your door for a month`, fx.influence(s, 6));
    const amt = purse(s, p); const fam = s.families[p.familyId]; if (fam) fam.wealth = Math.max(0, fam.wealth - amt);
    return fx.join(`${shortName(p)} sends a purse, and a note that says only "We are quits"`, fx.money(s, amt));
  },
});

/** Asking a favour: obligation as a currency you choose to spend. The man who grants it is owed (gratia), and will
 *  call it in when it suits him (officiaMonthly). */
export const MAX_LOANS = 2;
export const openLoans = (s: GameState) => bonds(s).filter((b) => b.kind === 'gratia' && b.broken === undefined && b.sum).length;
export const askOdds = (s: GameState, p: Person) => Math.min(0.9, Math.max(0.1, 0.35 + p.opinion / 100 + (player(s).dignitas - p.dignitas) / 1000));
export const askLoan = (s: GameState, p: Person) => Math.round(Math.min(25_000, Math.max(2_000, (s.families[p.familyId]?.wealth ?? 0) * 0.05)) / 500) * 500;
export function askable(s: GameState): Person[] {
  return Object.values(s.people)
    .filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.id !== s.playerId && p.familyId !== s.playerFamilyId && p.opinion >= 15 && age(s, p) >= 25 && (p.senator || s.families[p.familyId]?.headId === p.id) && !bondsWith(s, p.id, 'gratia').length)
    .sort((a, b) => b.opinion - a.opinion).slice(0, 4);
}
ACTIONS.push({
  id: 'ask_favour', name: 'Ask a Favour', category: 'politics',
  desc: 'Ask a man who thinks well of you for a service: a loan without interest, his endorsement, his voice in court, a door opened, or what he knows. If he grants it, you owe him (gratia), and one day he will ask something back.',
  visible: (s) => askable(s).length > 0,
  blocked: (s) => (!s.player.inRome ? 'You must be in Rome.' : s.flags.askedAt === s.stats.monthsPlayed ? 'You have asked one favour this month already.' : null),
  arg: {
    kind: 'route', label: 'Of whom, and what?',
    options: (s) => askable(s).flatMap((p) => {
      const c = s.player.candidacy;
      const loans = openLoans(s);
      const o = [{ value: `${p.id}|loan`, label: `${shortName(p)}: a loan without interest`, detail: `${Math.round(askOdds(s, p) * 100)}%: +${askLoan(s, p).toLocaleString()} denarii, repaid in full when he asks; you owe him (gratia). If he refuses, his opinion −3`, disabled: loans >= MAX_LOANS ? `You already owe ${loans} men money; no one lends to a man who borrows everywhere` : undefined }];
      if (c && !c.endorsements.includes(p.familyId)) o.push({ value: `${p.id}|endorse`, label: `${shortName(p)}: his endorsement`, detail: `${Math.round(askOdds(s, p) * 100)}%: his house endorses your candidacy; you owe him (gratia). If he refuses, his opinion −3`, disabled: undefined });
      for (const { v, g } of services(s, p)) o.push({ value: `${p.id}|${v.id}`, label: `${shortName(p)}: ${v.ask}`, detail: `${Math.round(askOdds(s, p) * 100)}%: ${g}; price: influence −${v.price}, and you owe him (gratia). If he refuses, his opinion −3`, disabled: s.player.influence < v.price ? `You need ${v.price} influence` : undefined });
      return o;
    }),
  },
  // with no one chosen yet (the odds tag on the action), the best of the men you could ask for something now
  odds: (s, arg) => {
    if (arg) { const p = s.people[String(arg).split('|')[0]]; return p ? askOdds(s, p) : 0; }
    const men = askable(s);
    const open = men.filter((p) => openLoans(s) < MAX_LOANS || (!!s.player.candidacy && !s.player.candidacy.endorsements.includes(p.familyId)));
    return Math.max(0, ...(open.length ? open : men).map((p) => askOdds(s, p)));
  },
  run: (s, arg) => {
    const [pid, what] = String(arg).split('|');
    const p = s.people[pid];
    if (!p) return 'He is not to be found.';
    s.flags.askedAt = s.stats.monthsPlayed;
    if (!chance(s, askOdds(s, p))) { addOpinion(p, -3, 'You asked him a favour he would not grant'); return `${shortName(p)} regrets that he cannot, just now. (his opinion −3)`; }
    if (what === 'endorse' && s.player.candidacy) {
      s.player.candidacy.endorsements.push(p.familyId);
      addBond(s, 'gratia', p.id, 'he endorsed your candidacy when you asked');
      return fx.join(`${shortName(p)} lets it be known in the Forum that his house is for you`, 'endorsement +1', 'you owe him (gratia)');
    }
    { const v = SERVICES.find((x) => x.id === what);
      if (v) { if (!v.gain(s, p)) return 'There is nothing in it for you now.'; const t = v.run(s, p); addBond(s, 'gratia', p.id, v.did); return fx.join(t, fx.influence(s, -v.price), 'you owe him (gratia)'); } }
    if (openLoans(s) >= MAX_LOANS) return 'No one lends to a man who already owes money all over the Forum.';
    const amt = askLoan(s, p);
    addBond(s, 'gratia', p.id, `he lent you ${amt.toLocaleString()} denarii without interest`);
    const nb = bondsWith(s, p.id, 'gratia')[0]; if (nb) nb.sum = amt;
    const fam = s.families[p.familyId]; if (fam) fam.wealth = Math.max(0, fam.wealth - amt);
    return fx.join(`${shortName(p)} sends the money by his freedman, without a contract. "Next year will do"`, fx.money(s, amt), 'you owe him (gratia)');
  },
});

/** Paying before he is asked (R728): the money of a friend, or a great man's loan with its interest. */
const lentBy = (s: GameState): { pid: string; sum: number; bond?: boolean }[] => [
  ...bonds(s).filter((b) => b.kind === 'gratia' && b.broken === undefined && b.sum).map((b) => ({ pid: b.pid, sum: b.sum!, bond: true })),
  ...(s.player.debts ?? []).map((d) => ({ pid: d.personId, sum: d.amount })),
].filter((x) => s.people[x.pid]?.alive);
ACTIONS.push({
  id: 'repay_debt', name: 'Repay What You Borrowed', category: 'social',
  desc: 'Send the money back before it is asked for. He will think the better of you, and you owe him nothing.',
  visible: (s) => lentBy(s).length > 0,
  blocked: (s) => (lentBy(s).some((x) => x.sum <= s.player.money) ? null : `You need ${Math.min(...lentBy(s).map((x) => x.sum)).toLocaleString('en-US')} denarii.`),
  arg: { kind: 'route', label: 'Whom do you repay?', options: (s) => lentBy(s).map((x) => ({ value: `${x.pid}|${x.bond ? 'bond' : 'debt'}`, label: shortName(s.people[x.pid]), detail: `−${x.sum.toLocaleString('en-US')} denarii; his opinion +${x.bond ? 5 : 10}`, disabled: x.sum > s.player.money ? 'You do not have it.' : undefined })) },
  run: (s, arg) => {
    const [pid, kind] = String(arg).split('|'), x = lentBy(s).find((y) => y.pid === pid && !!y.bond === (kind === 'bond')), p = s.people[pid];
    if (!x || !p || x.sum > s.player.money) return 'You do not have the money.';
    const paid = fx.money(s, -x.sum);
    if (x.bond) { const b = bonds(s).find((y) => y.pid === pid && y.kind === 'gratia' && y.sum === x.sum); if (b) s.player.bonds = bonds(s).filter((y) => y !== b); addOpinion(p, 5, 'You repaid him before he asked'); }
    else { s.player.debts = s.player.debts!.filter((d) => d.personId !== pid); addOpinion(p, 10, 'You repaid him before the day'); }
    const f = s.families[p.familyId]; if (f) f.wealth += x.sum;
    return fx.join(`${shortName(p)} has the money counted, and sends you back the tablets`, paid, `his opinion +${x.bond ? 5 : 10}`);
  },
});
