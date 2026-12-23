// The months of a prisoner (R593): who was on the other end of the chain. The words are data/captivi.ts; what he may do about
// his freedom is captivitas.ts, which lets one of these come in the months between its own.
import type { GameState } from './types';
import { EVENTS } from './events';
import { DOOR, LIFE, LIFE_AT, LIFE_SCENES, LIFE_TITLE, type Held, type LifeKey } from '../data/captivi';
import { about } from './forma';
import { told, type Ctx } from './scenae';
import { player } from './util';

const did = (s: GameState, k: LifeKey): string => new RegExp(`(?:^| )${k}:(\\w+)`).exec(s.sflags.captDid ?? '')?.[1] ?? '';
const held = (s: GameState): Held => {
  const a = about(s);
  return { name: player(s).praenomen, who: s.sflags.captWho ?? 'the enemy', staff: s.sflags.captSeat === 'staff', pansa: did(s, 'chain'), colt: did(s, 'colt'), wall: did(s, 'wall'), sick: did(s, 'sick'), wife: a.wife, steward: a.steward, far: s.sflags.capt === 'carrhae' || s.sflags.capt === 'parthia2', escape: Math.min(0.7, EXTRA.odds(s) + 0.1) };
};
/** Given by captivitas.ts: his odds of an escape there, and the road home (this file must not import that one). */
export const EXTRA: { odds: (s: GameState) => number; home: (s: GameState) => string; free: (s: GameState) => string } = { odds: () => 0.3, home: () => '', free: () => '' };

/** The next scene of it, in a month when nothing else is asked of him. */
export function lifeScene(s: GameState, months: number): { eventId: string; ctx: Ctx } | undefined {
  const n = s.flags.captLife ?? 0, k = LIFE[n];
  if (!k || months < LIFE_AT[k] || s.pending.length) return undefined;
  s.flags.captLife = n + 1;
  return { eventId: 'capt_life', ctx: { k } };
}
/** Half a year after he is home. */
export function captiveDoor(s: GameState): void {
  if (s.flags.captDoorAt === undefined || s.stats.monthsPlayed < s.flags.captDoorAt || !s.player.inRome || s.pending.length) return;
  delete s.flags.captDoorAt;
  s.pending.push({ eventId: 'capt_door', ctx: {} });
}
/** He is going home: what he did there is kept until the man comes to his door. */
export function leavesChain(s: GameState): void {
  if (did(s, 'chain') && did(s, 'wall') !== 'both') s.flags.captDoorAt = s.stats.monthsPlayed + 7; else delete s.sflags.captDid;
  delete s.flags.captLife;
}
const key = (c: Ctx): LifeKey => ((LIFE as readonly string[]).includes(String(c.k)) ? String(c.k) as LifeKey : 'chain');
Object.assign(EVENTS, {
  capt_life: told({
    id: 'capt_life', image: '⛓', title: (_s, c) => LIFE_TITLE[key(c)], valid: (s) => !!s.sflags.capt && s.sflags.captId === s.playerId && player(s).alive,
  }, {
    beat: (s, c) => LIFE_SCENES[key(c)](held(s)), acts: 1,
    then: (s, c, _i, x, out, ok) => {
      s.sflags.captDid = [s.sflags.captDid, `${key(c)}:${ok ? x.k : `${x.k}No`}`].filter(Boolean).join(' ');
      if (ok && (x.k === 'free' || (key(c) === 'wall' && x.k === 'both'))) return `${out}\n\n${EXTRA.home(s)}.`;
    },
  }),
  capt_door: told({ id: 'capt_door', image: '🚪', title: () => 'Left First', valid: (s) => s.player.inRome }, {
    beat: (s) => DOOR(held(s)), acts: 1, then: (s) => { delete s.sflags.captDid; },
  }),
});

// two of the answers of a chained man end at home: the hint says so, and what it is worth there
{
  const life = EVENTS.capt_life;
  life.options = life.options.map((o, i) => ({ ...o, hint: (s: GameState, c: Ctx) => {
    const line = o.hint?.(s, c) ?? '', x = LIFE_SCENES[key(c)](held(s)).opts[i];
    return x && (x.k === 'free' || (key(c) === 'wall' && x.k === 'both')) ? line.replace(/(\d+%: )/, `$1you are home, ${EXTRA.free(s)}, `) : line;
  } }));
}
