// Invective. A rival rises in the Senate and attacks you by name: your birth, your money, your morals, your
// friends. Romans expected an answer in kind (Cicero against Catiline, against Piso, against Antony), and the
// house listened to see who would win. Answer him, read out the letters you hold, keep a dignified silence, or
// walk out and take the quarrel to the people.
import { freedHouse, isFreedSon } from './libertusState';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick, rand } from './rng';
import { ritesBanned } from './riteLaw';
import { gentes, hasWife, player, shortName, stat } from './util';
import { rivals, headHere, headOf, remember } from './rivalState';
import { dirtW, spendHold } from './indicia';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
/** Months between two attacks in the Senate. */
export const INVECTIVE_GAP = 36;
const grownSon = (s: GameState) => player(s).childrenIds.some((id) => { const p = s.people[id]; return !!p?.alive && p.gender === 'm' && s.year - p.birthYear >= 16; });
const newMan = (s: GameState) => (s.families[s.playerFamilyId]?.prestige ?? 0) < 30;
const heldOffice = (s: GameState, ...offices: string[]) => player(s).offices.some((o) => offices.includes(o.office));
/** What he speaks of for an hour, if it can be said of you: never one of the last two (s.flags.invTaunt_1, _2). */
export const TAUNTS: [string, (s: GameState) => boolean][] = [
  ['your grandfather, who sold fish', (s) => newMan(s) && !freedHouse(s)],
  ['your ancestors, whose wax masks are the only thing in your house that has not decayed', (s) => !newMan(s)],
  ['the money you made in your province', (s) => heldOffice(s, 'praetor', 'consul')],
  ['your wife\'s friends', hasWife],
  ['the bribes at your last election', (s) => player(s).offices.length > 0],
  ['the way you ran at the first charge', () => true],
  ['your debts, and the moneylenders who sit on your doorstep', () => true],
  ['your son\'s debts and your son\'s mistresses', grownSon],
  ['the Greek you speak at dinner, and the Greek boys who serve it', () => true],
  ['your fishponds, and the bearded mullets you feed by hand', (s) => s.year >= -100],
  ['your accent, which still smells of the country town you came from', newMan],
  ['the freedmen who run your house, and the one who runs you', () => true],
  ['your perfume, your curled hair and the way you scratch your head with one finger', () => true],
  ['every speech you have ever made, which he quotes back to you, badly', () => true],
  ['the friends you keep, and the friends you have sold', () => true],
  ['your father, and the market he was bought in, and the price', isFreedSon],
];
/** What the House was doing when he rose (and returns to, if you keep silent): never the same twice running. */
export const DEBATES: [string, string][] = [
  ['a debate on the water supply', 'the water supply'],
  ['a motion about repairs to the roads', 'the roads'],
  ['a governor\'s dispatch, read out in full', 'the dispatch'],
  ['a dispute over the boundaries of a temple estate', 'the temple boundaries'],
  ['a debate on the grain contracts', 'the grain contracts'],
  ['a letter from a client king about his succession', 'the king\'s letter'],
  ['a motion to decree thanksgivings to the gods', 'the thanksgivings'],
  ['a report on the state of the sewers', 'the sewers'],
];
/** the same list, in a year that decrees nothing to the gods */
const debate = (s: GameState, i: unknown): [string, string] => { const d = at(DEBATES, i); return ritesBanned(s) && /to the gods/.test(d[0]) ? ['a motion to thank the emperor for his letter', 'the emperor\'s letter'] : ritesBanned(s) && /temple/.test(d[0]) ? ['a dispute over the boundaries of a public estate', 'the boundaries'] : d; };
const at = <T,>(xs: readonly T[], i: unknown): T => xs[Math.abs(Math.trunc(Number(i) || 0)) % xs.length];
/** one of the indices `ok` allows, avoiding the last `keep` remembered under `key` (key_1 the latest) */
function fresh(s: GameState, key: string, n: number, keep: number, ok: (i: number) => boolean = () => true): number {
  const recent: number[] = [];
  for (let k = 1; k <= keep; k++) { const v = s.flags[`${key}_${k}`]; if (v !== undefined) recent.push(v); }
  const all = Array.from({ length: n }, (_, i) => i).filter(ok);
  const left = all.filter((i) => !recent.includes(i));
  const pool = left.length ? left : all.length ? all : [0];
  const v = pool[Math.floor(rand(s) * pool.length)];
  for (let k = keep; k > 1; k--) { const prev = s.flags[`${key}_${k - 1}`]; if (prev !== undefined) s.flags[`${key}_${k}`] = prev; }
  s.flags[`${key}_1`] = v;
  return v;
}
const him = (s: GameState, c: Record<string, unknown>): Person | undefined => { if (c.pid && s.people[String(c.pid)]) return s.people[String(c.pid)]; const f = s.families[String(c.fam)]; return f ? headOf(s, f) : undefined; };
export const answerOdds = (s: GameState, p: Person) => clamp(0.5 + (stat(player(s), 'oratory') - stat(p, 'oratory')) * 0.05, 0.1, 0.9);
const rival = (s: GameState, c: Record<string, unknown>) => (s.rivals ?? []).find((r) => r.famId === c.fam);

export function invectiveMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || !pc.senator || pc.exiled || !s.player.inRome || s.pending.length) return;
  if (s.stats.monthsPlayed - (s.flags.invectiveAt ?? -99) < INVECTIVE_GAP || !chance(s, 0.03)) return;
  const rs = rivals(s).filter((r) => headHere(s, r.famId, (p) => p.senator));
  if (!rs.length) return;
  s.flags.invectiveAt = s.stats.monthsPlayed;
  const fam = pick(s, rs).famId;
  const t = fresh(s, 'invTaunt', TAUNTS.length, 2, (i) => TAUNTS[i][1](s));
  s.pending.push({ eventId: 'rival_invective', ctx: { fam, pid: headHere(s, fam, (p) => p.senator)!.id, taunt: TAUNTS[t][0], t, d: fresh(s, 'invDebate', DEBATES.length, 1) } });
}

const EV: Record<string, EventDef> = {
  rival_invective: {
    id: 'rival_invective', image: '🗣', title: (s, c) => `${shortName(him(s, c)!)} Attacks You in the Senate`,
    valid: (s, c) => !!him(s, c)?.alive && player(s).senator,
    text: (s, c) => `The Senate is half asleep over ${debate(s, c.d)[0]} when ${shortName(him(s, c)!)} of the ${gentes(s.families[String(c.fam)].nomen)} asks leave to speak, and turns to face you. For an hour he speaks of ${String(c.taunt)}. The benches are awake now, and looking at you.`,
    options: [
      { label: 'Rise and answer him in kind.', hint: (s, c) => `Oratory against his: ${pct(answerOdds(s, him(s, c)!))}. Win: dignitas +5 and his house's plan against you set back (−30). Lose: dignitas −5 and his plan advances (+10)`,
        effect: (s, c) => {
          const p = him(s, c)!; const r = rival(s, c);
          if (chance(s, answerOdds(s, p))) { if (r) r.progress = Math.max(0, r.progress - 30); remember(s, p.familyId, 'you humiliated the head of their house in the Senate', 'insult'); return fx.join([`You answer for two hours. By the end the benches are laughing at ${shortName(p)}, not at you`, `You thank ${shortName(p)} for his trouble, and go through it point by point. At the fourth somebody laughs, and at the sixth he sits down`, `You say six words. They are about ${shortName(p)}, and the whole House will be saying them tomorrow`][Math.abs(s.year) % 3], fx.dignitas(s, 5), r ? 'their plan −30' : ''); }
          if (r) r.progress = Math.min(100, r.progress + 10);
          return fx.join(`You stumble for words, and ${shortName(p)} smiles. The story is all over the Forum by evening`, fx.dignitas(s, -5), r ? 'their plan +10' : '');
        } },
      { label: 'Read out the letters you hold against him.', hint: () => 'Certain: his dignitas −15 and his house\'s plan against you is ruined (to 0). The letters are spent',
        hidden: (s, c) => !dirtW(s, him(s, c)), blocked: (s, c) => (dirtW(s, him(s, c)) ? null : 'You hold nothing against him.'),
        effect: (s, c) => { const p = him(s, c)!; const r = rival(s, c); p.dignitas = Math.max(0, p.dignitas - 15); if (r) r.progress = 0; spendHold(s, p); return fx.join(`You do not answer. You read, in a level voice, a letter in ${shortName(p)}'s own hand. He leaves the Curia before you finish`, `${shortName(p)}'s dignitas −15`, r ? 'their plan ruined' : ''); } },
      { label: 'Keep a dignified silence.', hint: () => 'Dignitas −1; the Silent Benches admire your restraint (+4)',
        effect: (s, c) => fx.join(`You let him talk himself out, and then ask the consul to return to ${debate(s, c.d)[1]}`, fx.dignitas(s, -1), fx.standing(s, 'moderates', 4)) },
      { label: 'Walk out, and take the quarrel to the Forum.', hint: () => 'Popularity +3; Optimates −4',
        effect: (s) => fx.join('You walk out in the middle of his speech, and give your answer from the Rostra to a crowd that likes it better', fx.popularity(s, 3), fx.standing(s, 'optimates', -4)) },
    ],
  },
};
Object.assign(EVENTS, EV);
