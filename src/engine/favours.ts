// Favours. The small men you have helped (a client whose case you won, a poet you paid, a centurion you drank with,
// an informer, a man at your morning salutatio) owe you, and you can call it in. What each can do depends on who he
// is: a client canvasses his tribe, a poet writes, a centurion brings old soldiers to the Campus or swears for you in
// court, an informer finds dirt. The more he owes, the likelier he pays; a man who refuses owes you nothing after.
// And now and then one of them comes to ask something of you.
import { turns } from './dynastState';
import { pollYear } from './romanYear';
import type { GameState } from './types';
import { ACTIONS } from './actions';
import { EVENTS, type EventDef } from './events';
import { howOf, list, stillAbout, type Acquaintance } from './acquaintances';
import { holdHouse } from './indicia';
import { chance, pick } from './rng';
import { gentes, log, player } from './util';
import { senateChooses } from './elections';
import { rivals } from './rivalState';
import { fathersTime, isWard } from './childState';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const friends = (s: GameState) => list(s).filter((a) => a.owed > 0 && stillAbout(s, a) && !(a.after ?? '').startsWith('turned'));
export const favourOdds = (a: Acquaintance) => Math.min(0.95, 0.45 + a.owed * 0.1);

interface Ask { label: string; detail: (s: GameState) => string; ok: (s: GameState) => string | null; grant: (s: GameState, a: Acquaintance) => string }
const ASKS: Record<Acquaintance['kind'], Ask> = {
  client: { label: 'canvass for you', detail: () => '+4 at this year\'s election', ok: (s) => (s.player.candidacy ? null : 'You are not standing for anything this year.'),
    grant: (s, a) => { s.flags.favourVotes = (s.flags.favourVotesYear === pollYear(s) ? s.flags.favourVotes ?? 0 : 0) + 4; s.flags.favourVotesYear = pollYear(s); return senateChooses(s) ? `${a.name} goes round the freedmen who keep the great men's doors, with your name (+4 at the election)` : `${a.name} walks his tribe street by street with your name (+4 at the election)`; } },
  poet: { label: 'write verses in your praise', detail: () => 'Popularity +3; dignitas +2', ok: () => null,
    grant: (s, a) => fx.join(`${a.name}'s verses are sung in the taverns`, fx.popularity(s, 3), fx.dignitas(s, 2)) },
  centurion: { label: 'stand for you', detail: (s) => (s.player.trial ? 'Swears for you at your trial: your chance +4%' : 'Brings old soldiers to vote: +3 at this year\'s election'),
    ok: (s) => (s.player.trial || s.player.candidacy ? null : 'You have no trial and no election for him to stand at.'),
    grant: (s, a) => {
      const t = s.player.trial;
      if (t) { t.edge = (t.edge ?? 0) + 0.04; return `${a.name} will swear to your character in his old parade armour (your chance at trial +4%)`; }
      s.flags.favourVotes = (s.flags.favourVotesYear === pollYear(s) ? s.flags.favourVotes ?? 0 : 0) + 3; s.flags.favourVotesYear = pollYear(s);
      return `${a.name} brings forty old soldiers to the Campus to vote for you (+3 at the election)`;
    } },
  informer: { label: 'find something on your rival', detail: () => 'Letters against the head of a rival house, to read at a trial', ok: (s) => (rivals(s).length ? null : 'You have no rival house.'),
    grant: (s, a) => { const r = pick(s, rivals(s)); holdHouse(s, r.famId); return `${a.name} brings you letters that would ruin a man ${s.families[r.famId] ? `of the ${gentes(s.families[r.famId].nomen)}` : 'of a rival house'}, if you accuse him`; } },
};

ACTIONS.push({
  id: 'call_favour', name: 'Call In a Favour', category: 'social',
  desc: 'The small men you have helped owe you. A client canvasses for you, a poet writes your praises, a centurion stands for you, an informer finds dirt. The more he owes, the likelier he pays. A man who refuses owes you nothing after.',
  visible: (s) => friends(s).length > 0,
  arg: {
    kind: 'route', label: 'Whom do you ask?',
    options: (s) => friends(s).map((a) => ({
      value: a.id,
      label: `${a.name}, ${howOf(s, a)}: ${ASKS[a.kind].label}`,
      detail: `${ASKS[a.kind].detail(s)}. He owes you ${turns(a.owed)}: ${pct(favourOdds(a))} he does it.`,
      disabled: ASKS[a.kind].ok(s) ?? undefined,
    })),
  },
  // with no one chosen yet (the odds tag on the action), the best of the men who could do something for you now
  odds: (s, arg) => {
    if (arg) { const a = list(s).find((x) => x.id === arg); return a ? favourOdds(a) : 0; }
    const fs = friends(s);
    const able = fs.filter((a) => !ASKS[a.kind].ok(s));
    return Math.max(0, ...(able.length ? able : fs).map(favourOdds));
  },
  run: (s, arg) => {
    const a = list(s).find((x) => x.id === arg)!;
    if (chance(s, favourOdds(a))) { const out = ASKS[a.kind].grant(s, a); a.owed = Math.max(0, a.owed - 2); return fx.join(out, `he owes you ${turns(a.owed)} now`); }
    a.owed = 0;
    return `${a.name} has troubles of his own, he says, and cannot. Whatever he owed you, he does not think he owes it now`;
  },
});

/** Monthly: now and then a man who owes you asks something back. */
export function favoursMonthly(s: GameState): void {
  if (s.gameOver) return;
  const lent = s.flags.favourLoanBack;
  if (lent !== undefined && lent < s.year) { delete s.flags.favourLoanBack; log(s, fx.join(`An old friend repays the loan ${fathersTime(s, lent) ? 'your father' : 'you'} made him`, fx.money(s, LOAN)), 'good'); }
  // a boy under a guardian is not asked for loans, places or his voice in the courts
  if (s.pending.length || !s.player.inRome || player(s).exiled || isWard(s)) return;
  const fs = friends(s);
  if (!fs.length || s.stats.monthsPlayed - (s.flags.favourAskedAt ?? -99) < 18 || !chance(s, 0.04)) return;
  s.flags.favourAskedAt = s.stats.monthsPlayed;
  const a = pick(s, fs);
  s.pending.push({ eventId: 'favour_asked', ctx: { acq: a.id, kind: pick(s, ['loan', 'son', 'suit']) } });
}

const who = (s: GameState, c: Record<string, unknown>) => list(s).find((a) => a.id === c.acq);
const LOAN = 3_000;
const WANTS: Record<string, { what: string; give: string; hint: string; cost: (s: GameState) => string }> = {
  loan: { what: 'a loan of 3,000 denarii until the harvest', give: 'Lend him the money.', hint: '−3,000 denarii (half the time he repays it within the year)', cost: (s) => { if (chance(s, 0.5)) s.flags.favourLoanBack = s.year; return fx.money(s, -LOAN); } },
  son: { what: 'a place for his son on your staff', give: 'Take the boy on.', hint: 'Stress +3; the boy will remember (clients +2)', cost: (s) => fx.join(fx.stress(s, 3), fx.clients(s, 2)) },
  suit: { what: 'your voice in a small lawsuit against his landlord', give: 'Speak for him before the praetor.', hint: 'Stress +4; popularity +1 among the small men', cost: (s) => fx.join(fx.stress(s, 4), fx.popularity(s, 1)) },
};
const EV: Record<string, EventDef> = {
  favour_asked: {
    id: 'favour_asked', image: '🙏', title: (s, c) => `${who(s, c)?.name ?? 'An Old Friend'} Asks`,
    valid: (s, c) => !isWard(s) && !!who(s, c),
    text: (s, c) => { const a = who(s, c)!; return `${a.name}, ${howOf(s, a)}, waits in your atrium in a clean toga that has been folded away for a long time. He has always been grateful, he says, and he would not ask if he had anyone else to ask: ${WANTS[String(c.kind)].what}. He owes you ${turns(a.owed)}.`; },
    options: [
      { label: 'Grant it.', labelFn: (_s, c) => WANTS[String(c.kind)].give, hint: (_s, c) => `${WANTS[String(c.kind)].hint}. He owes you 2 more`,
        blocked: (s, c) => (c.kind === 'loan' && s.player.money < LOAN ? `You do not have ${LOAN.toLocaleString()} denarii to lend.` : null),
        effect: (s, c) => { const a = who(s, c)!; a.owed += 2; return fx.join(WANTS[String(c.kind)].cost(s), `${a.name} owes you ${turns(a.owed)} now`); } },
      { label: 'Refuse him kindly.', hint: (s, c) => `He owes you 2 less${(who(s, c)?.owed ?? 0) <= 2 ? '; that leaves nothing, and he will not forget it' : ''}`,
        effect: (s, c) => {
          const a = who(s, c)!; a.owed -= 2;
          if (a.owed <= 0) { a.after = 'turned against you when you refused him'; return fx.join(`${a.name} goes away without a word. He tells his street what kind of patron you are`, fx.popularity(s, -1)); }
          return `${a.name} understands, he says. He owes you ${turns(a.owed)} now`;
        } },
    ],
  },
};
Object.assign(EVENTS, EV);

