// The raising of the one who will have the house (R592). The scenes are in data/educatio.ts; here is whose they are, when they
// come, and where the mark is kept: `sflags.raised_<id>`, "k:age|k:age". A house that changes hands reads two of them back.
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import { BACK, KEPT, LEAVES, RAISE, type Raised, type RaiseKey } from '../data/educatio';
import { about } from './forma';
import { inWords } from './house';
import { nameOf, steady } from './intima';
import { isWard } from './childState';
import { told } from './scenae';
import { age, player } from './util';

const ORDER = Object.keys(RAISE) as RaiseKey[];
const now = (s: GameState): number => s.stats.monthsPlayed;
/** Months between one and the next. */
const EVERY = 20;
const marksOf = (s: GameState, id: string): [string, number][] => (s.sflags[`raised_${id}`] ?? '').split('|').filter(Boolean).map((x) => { const [k, a] = x.split(':'); return [k, Number(a)]; });

/** The one it is about: the eldest boy in the house who is not grown, or if there is none the eldest girl. */
const ward = (s: GameState, from: number, to: number): Person | undefined => player(s).childrenIds.map((id) => s.people[id]).filter((c): c is Person => !!c?.alive && !c.exiled && !c.spouseId && age(s, c) >= from && age(s, c) < to)
  .sort((a, b) => (a.gender === b.gender ? a.birthYear - b.birthYear : a.gender === 'm' ? -1 : 1))[0];

const told0 = (s: GameState, c: Person): Raised => {
  const f = c.gender === 'f', a = about(s);
  return { n: nameOf(c), age: age(s, c), f, he: f ? 'she' : 'he', him: f ? 'her' : 'him', his: f ? 'her' : 'his', tie: f ? 'daughter' : 'son', mother: a.wife, steward: a.steward, poor: s.player.money < 500 };
};
const keyOf = (c: Record<string, string | number>): RaiseKey => (String(c.k) in RAISE ? String(c.k) as RaiseKey : 'dark');

/** Four months after he has the house, what he was made of comes up by itself. Once in a headship. */
export function backScene(s: GameState): { eventId: string; ctx: Record<string, string | number> } | undefined {
  const at = s.flags.heresAt;
  if (at === undefined || s.flags.raiseBack || now(s) - at < 4 || now(s) - at > 24 || !s.player.inRome || s.player.soldier || isWard(s) || player(s).exiled) return undefined;
  if (!broughtBack(s).length) return undefined;
  s.flags.raiseBack = 1;
  return { eventId: 'educatio_back', ctx: {} };
}
export function raisingScene(s: GameState): { eventId: string; ctx: Record<string, string | number> } | undefined {
  if (!s.player.inRome || s.player.soldier || isWard(s) || player(s).exiled || s.gameOver) return undefined;
  if (now(s) - (s.flags.raiseAt ?? -99) < EVERY) return undefined;
  const seen = (s.sflags.raiseSeen ?? '').split(' ');
  for (const k of ORDER) {
    if (seen.includes(k)) continue;
    const c = ward(s, RAISE[k].from, RAISE[k].to);
    if (!c) continue;
    s.flags.raiseAt = now(s);
    s.sflags.raiseSeen = [...seen.filter(Boolean), k].join(' ');
    return { eventId: 'educatio', ctx: { k, pid: c.id } };
  }
  return undefined;
}
/** The lines on the child's page: "At five: you lifted up the blanket." */
export function raisedLines(s: GameState, p: Person): string[] {
  const f = p.gender === 'f', w = { n: nameOf(p), he: f ? 'she' : 'he', him: f ? 'her' : 'him', his: f ? 'her' : 'his' };
  return p.id === s.playerId ? [] : marksOf(s, p.id).filter(([k]) => k in KEPT).map(([k, a]) => `At ${inWords(a)}: ${KEPT[k](w)}.`);
}
/** What the new head of the house has kept of the old one, two things of all that there were; '' if he was not raised in it. */
export function broughtBack(s: GameState): string[] {
  const l = marksOf(s, s.playerId).filter(([k]) => k in BACK);
  if (!l.length || player(s).gender === 'f') return [];
  const at = Math.floor(steady(s.seed, s.playerId, 'raised') * l.length);
  return [...new Set([l[at][0], l[l.length - 1 - (at === l.length - 1 ? 1 : 0)]?.[0] ?? l[0][0]])].slice(0, 2).map((k) => BACK[k]);
}

const FATHER = (s: GameState): string => { const d = s.people[player(s).fatherId ?? '']; return d && d.id === s.sflags.heresOf ? 'your father' : 'the old man'; };
Object.assign(EVENTS, {
  educatio_back: told({
    id: 'educatio_back', image: '🗝', title: () => 'What You Were Given', valid: (s) => broughtBack(s).length > 0,
  }, {
    beat: (s) => {
      const l = broughtBack(s);
      return l.length ? {
        text: `It is your house now, and people have stopped asking you how you are. It does not come when you are ready for it. It comes when you are looking for something else.\n\n${l.join('\n\n')}`,
        opts: [
          { say: 'Tell it to somebody.', then: `You tell ${about(s).wife || about(s).steward}, and it makes a better story than you had expected, and somewhere in the middle of it ${FATHER(s)} is walking about the room again with his belt undone`, g: { stress: -6 } },
          { say: 'Do as he did.', then: 'You do not decide it. But a week later, to somebody smaller than you are, you hear yourself say exactly what he said, with the same stop in the middle of it', g: { stress: -2, dignitas: 2 } },
          { say: 'Do it better.', then: 'You mean to. He had meant to, very likely. It is a thing that is handed down, like the silver, and nobody has ever yet got to the bottom of the box', g: { stress: 2, influence: 2 } },
        ],
      } : undefined;
    },
    acts: 1,
  }),
  educatio: told({
    id: 'educatio', image: '🧒', title: (_s, c) => RAISE[keyOf(c)].title,
    valid: (s, c) => { const p = s.people[String(c.pid ?? '')]; return !!p?.alive && s.player.inRome; },
  }, {
    beat: (s, c) => { const p = s.people[String(c.pid ?? '')]; return p ? RAISE[keyOf(c)].beat(told0(s, p)) : undefined; },
    who: (s, c) => s.people[String(c.pid ?? '')],
    acts: 1,
    then: (s, c, _i, x, out) => {
      const p = s.people[String(c.pid ?? '')], [stat, n] = LEAVES[x.k ?? ''] ?? [];
      if (!p || !stat || !n || !x.k) return;
      p.stats[stat] = Math.min(25, p.stats[stat] + n);
      s.sflags[`raised_${p.id}`] = [s.sflags[`raised_${p.id}`], `${x.k}:${age(s, p)}`].filter(Boolean).join('|');
      return `${out.replace(/\.$/, '')}; ${nameOf(p)}'s ${stat} +${n}.`;
    },
  }),
});
