// The House divides (R583). The presiding magistrate sent those who agreed with an opinion to one side of the floor and
// all who thought anything else to the other ("qui hoc censetis, illuc transite; qui alia omnia, in hanc partem": Pliny,
// Letters 8.14.19–20; Festus 314 L), and the side with more men on it had carried the day. Nobody was counted aloud unless
// somebody asked for it ("numera": Festus 174 L). The vote itself is worked out in engine/senate.ts and nothing here changes
// it: when you have taken part in a debate that mattered to you, the end of it is seen, and not read in the day-book.
import type { GameState, Motion, Person } from './types';
import { EVENTS, type EventDef } from './events';
import type { Beat, Tally } from './tally';
import { WATCH, END, type End } from '../data/discessioTexts';
import { addOpinion, addStanding, player, shortName } from './util';
import { DIVISION } from './senate';
import { inRomeNow } from './presence';
import { tellIndex } from './told';
import { clamp } from './rng';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
/** Your own motion is always seen to its end; another man's no more than once in this many months. */
const REST = 14;
/** Fewer than this many men in a hundred between the two sides is a near thing. */
const NEAR = 0.1;

/** He was on the floor: alive, in Rome that day, and not the emperor, whose hand is not taken on the way out. */
const across = (s: GameState, p: Person | undefined): boolean => inRomeNow(s, p) && p!.id !== s.princepsId;
const first = (s: GameState, m: Motion, side: 'for' | 'against'): Person | undefined => {
  const ids = [...(m.debate ?? []).filter((d) => d.stance === side).map((d) => d.speakerId), ...(side === 'for' ? [m.proposerId] : [])];
  return ids.filter((id) => id !== s.playerId).map((id) => s.people[id]).find((p) => across(s, p));
};
/** A vote has been taken in which the player stood on one side (engine/senate.ts#resolveMotion). */
export function divisionSeen(s: GameState, m: Motion, vote: 'for' | 'against' | 'abstain', yes: number, no: number, carried: boolean): void {
  if (vote === 'abstain' || m.route !== 'senate' || yes + no < 20 || player(s).currentOffice === 'princeps' || s.princepsId === s.playerId) return;
  const own = m.proposerId === s.playerId, now = s.stats.monthsPlayed, near = Math.abs(yes - no) / (yes + no) < NEAR;
  if (!own && (now - (s.flags.divisionAt ?? -99) < REST || !(m.playerSpoke || (m.playerLobbied && near)))) return;
  s.flags.divisionAt = now;
  const mine = vote === 'for' ? yes : no, his = vote === 'for' ? no : yes, won = mine > his || (mine === his && vote === 'against');
  const end: End = `${won ? 'won' : 'lost'}${near ? 'Near' : ''}`;
  s.pending.push({ eventId: 'discessio', ctx: { t: m.title, v: vote, mine, his, end, k: tellIndex(s, `disc_${end}`, END[end].map((_, i) => i)), w: s.stats.monthsPlayed % 3, own: own ? 1 : 0, people: yes > no && !carried ? 1 : 0,
    pid: first(s, m, vote)?.id ?? '', oid: first(s, m, vote === 'for' ? 'against' : 'for')?.id ?? '', mo: s.month, yr: s.year } });
}

const BENCHES: [string, number][] = [['The former consuls', 0.1], ['The former praetors', 0.22], ['The benches behind them', 0.4], ['The last to make up their minds', 0.28]];
/** The division, bench after bench: the numbers come out at the vote as it was. */
export function divisionTally(eventId: string, c: Ctx): Tally | undefined {
  if (eventId !== 'discessio') return undefined;
  const mine = Number(c.mine), all = mine + Number(c.his), won = String(c.end).startsWith('won'), k = Number(c.w), p = mine / all;
  // the front benches lean one way or the other, and the last men put it right
  const sway = [[0.1, -0.05, 0.02], [-0.09, 0.04, -0.02], [0.04, 0.07, -0.06]][k % 3];
  let n = 0, y = 0;
  const beats = BENCHES.map(([name, part], i): Beat => {
    const last = i === BENCHES.length - 1, size = last ? all - n : Math.round(all * part);
    const left = all - n - size; // men still to come after these
    const yours = last ? mine - y : clamp(Math.round(size * clamp(p + sway[i], 0, 1)), Math.max(0, mine - y - left), Math.min(size, mine - y));
    n += size; y += yours;
    const t = y / n > 0.55 ? 'ahead' : y / n < 0.45 ? 'behind' : 'even';
    return { name, n: size, yours, his: size - yours, text: last ? '' : WATCH[t][(k + i) % WATCH[t].length] };
  });
  return { unit: 'floor', need: Math.floor(all / 2) + 1, beats, end: won ? 'won' : String(c.end).endsWith('Near') ? 'near' : 'rout' };
}

const man = (s: GameState, id: unknown): Person | undefined => { const p = s.people[String(id ?? '')]; return across(s, p) ? p : undefined; };
const won = (c: Ctx): boolean => String(c.end).startsWith('won');
const EV: EventDef = {
  id: 'discessio', image: '🏛',
  stage: (s, c) => ({ kind: 'election', step: 1, of: 1, title: String(c.t), us: man(s, c.pid) ? [String(c.pid)] : [], them: man(s, c.oid) ? [String(c.oid)] : [] }),
  title: (_s, c) => (won(c) ? (c.v === 'for' ? 'The Motion Is Carried' : 'The Motion Falls') : c.v === 'for' ? 'The Motion Falls' : 'The Motion Is Carried'),
  text: (_s, c) => `${END[c.end as End][Number(c.k)] ?? END[c.end as End][0]}${c.people ? ' But a law needs the people as well, and the people, when it is read to them, will not have it.' : ''}`,
  options: [
    { label: 'Go across the floor and take his hand.', labelFn: (s, c) => { const o = man(s, c.oid); return o ? `Go across the floor and take ${shortName(o)}’s hand.` : 'Go across the floor.'; },
      hint: () => 'His opinion +8',
      blocked: (s, c) => (man(s, c.oid) ? null : 'Nobody of note spoke on the other side'), hidden: (s, c) => !man(s, c.oid),
      effect: (s, c) => { const o = man(s, c.oid)!; addOpinion(o, 8, 'He took my hand after the vote'); return fx.join(won(c) ? `${shortName(o)} looks at the hand first, and then takes it. "Next time," he says, quite kindly` : `"You spoke well," says ${shortName(o)}, who can afford to, and he walks with you as far as the door`, `${shortName(o)}’s opinion +8`); } },
    { label: 'Walk out with the men who stood by you.', hint: () => 'Stress −3',
      effect: (s, c) => fx.join(won(c) ? 'You go down the steps in the middle of them, all talking at once, and somebody has already begun to tell it wrong' : 'Nobody says much. Somebody knows a place that has opened its wine early, and it turns out that everybody was going that way', fx.stress(s, -3)) },
    { label: 'Tell your friends what comes next.', hint: (_s, c) => (won(c) ? 'Influence +2; stress +2' : 'Your own party’s standing +2; stress +2'),
      effect: (s, c) => { if (won(c)) return fx.join('While they are still pleased with themselves you go from one to another with the next thing you want. Two of them say yes before they have listened', fx.influence(s, 2), fx.stress(s, 2)); const f = player(s).faction; return fx.join('"It will come back," you say, "and so shall we." You have them counting heads for the next time before the lictors have shut the doors', (addStanding(s, f, 2), 'your party’s standing +2'), fx.stress(s, 2)); } },
  ],
};
EVENTS.discessio = EV;
DIVISION.seen = divisionSeen;
