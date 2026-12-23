// The recruit's first year (R555): one scene a month between the oath and the first battle, in a month with nothing else in
// it. The words are data/novicius.ts. A man who first puts on the boots, in any age, has them; the conscript of 218 BC has the
// marches of the army that he is in besides. What he chose is kept in s.sflags.novicius ("march:wool|pay:home"), and the later
// scenes of the year read it. No dice here but those of a choice.
import type { GameState } from './types';
import { EVENTS } from './events';
import { PLACENTIA, TIRO, TIRO_218, type TiroScene, type TiroTold } from '../data/novicius';
import { told, type Ctx } from './scenae';
import { comrade } from './soldier';
import { nickOf } from './soldierState';
import { legionOf } from './noviciusState';
import { noteJourney } from './iterVitae';
import { isCaptive } from './captiveState';
import * as fx from './effects';
import { putOff, waits } from './primordiaState';

const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
const now = (s: GameState) => s.stats.monthsPlayed;
/** The months of a soldier's life that still count as his first. */
export const FIRST_YEAR = 15;
/** What was put off at the start of his life may still come to a man this long in the ranks. */
const SECOND_YEAR = 42;
const chosen = (s: GameState): [string, string][] => (s.sflags.novicius ?? '').split('|').filter(Boolean).map((x) => x.split(':') as [string, string]);
const played = (s: GameState, id: string): boolean => chosen(s).some(([k]) => k === id);
const didOf = (s: GameState, id: string): string => chosen(s).find(([k]) => k === id)?.[1] ?? '';
const keep = (s: GameState, id: string, what: string): void => { s.sflags.novicius = [...(s.sflags.novicius ?? '').split('|').filter(Boolean), `${id}:${what}`].join('|'); };

function toldTo(s: GameState): TiroTold {
  const sol = s.player.soldier, n = nickOf(sol?.comrades[0] ?? comrade(s)), o = nickOf(sol?.comrades[1] ?? sol?.comrades[0] ?? comrade(s));
  const dry = /\bthe Batavian\b/.test(sol?.comrades[0] ?? '') ? o : n;
  return { n, N: cap(n), o, O: cap(o), dry, did: (k) => didOf(s, k), odds: (stat, dc) => fx.checkChance(s, stat, dc), year: s.year, men: sol?.unit === 'auxilia' || sol?.unit === 'ala' ? 'the cohort' : 'the legion' };
}
const DATED: TiroScene[] = [...Object.values(TIRO_218.semp), ...Object.values(TIRO_218.atil), PLACENTIA];
export const TIRO_SCENES: TiroScene[] = [...TIRO, ...DATED];
/** The morning after: it comes straight upon the watch. */
const FOLLOWS: Record<string, string> = { rounds: 'cudgels' };

for (const d of TIRO_SCENES) EVENTS[`novicius_${d.id}`] = told({
  id: `novicius_${d.id}`, image: d.image, title: () => d.title,
  valid: (s) => !!s.player.soldier && !isCaptive(s),
}, {
  beat: (s) => (s.player.soldier ? d.beat(toldTo(s)) : undefined),
  then: (s, _c: Ctx, i, x, _out, ok) => {
    keep(s, d.id, `${x.k ?? i}${x.p === undefined ? '' : ok ? '+' : '-'}`);
    if (FOLLOWS[d.id]) s.pending.unshift({ eventId: `novicius_${FOLLOWS[d.id]}`, ctx: {} });
  },
});

/** A levy of the spring of 218 BC: one of the two armies that will stand on the Trebia, by the seed of the game. */
function drafted(s: GameState): void {
  const sol = s.player.soldier!;
  if (s.sflags.noviciusLegion || s.year !== -218 || s.month > 4 || sol.province !== 'italia' || sol.enlistedYear !== -218) return;
  s.sflags.noviciusLegion = (s.seed >>> 3) % 2 ? 'semp' : 'atil';
}
/** Sempronius' legions are in Sicily from June until the consul is called back. */
function shipped(s: GameState): void {
  const sol = s.player.soldier!;
  if (legionOf(s) !== 'semp' || s.year !== -218) return;
  const at = s.month >= 5 && s.month < 10 ? 'sicilia' : 'italia';
  if (sol.province === at || !['sicilia', 'italia'].includes(sol.province)) return;
  sol.province = at;
  if (at === 'sicilia') s.flags.soldierIdle = -12;
  noteJourney(s, at, 'ranks');
}
/** Each month, before the day's battles are read: where the legion is, and when he first put on the boots. */
export function noviciusMonthly(s: GameState): void {
  const sol = s.player.soldier;
  if (!sol || s.gameOver) return;
  if (s.flags.noviciusAt === undefined) { if (sol.enlistedYear !== s.year || sol.rank > 0 || s.flags.veteran || s.flags.sawBattle) return; s.flags.noviciusAt = now(s); }
  drafted(s);
  shipped(s);
}
/** The scene of this month, if his first year still has one for it. */
export function noviciusScene(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  const sol = s.player.soldier;
  if (!sol || s.flags.noviciusAt === undefined || isCaptive(s) || sol.rank > 1 || now(s) - s.flags.noviciusAt >= (['theft', 'river'].some((k) => putOff(s, k) && !played(s, k)) ? SECOND_YEAR : FIRST_YEAR)) return undefined;
  const ev = (d: TiroScene | undefined) => (d && !played(s, d.id) ? { eventId: `novicius_${d.id}`, ctx: {} } : undefined);
  const l = legionOf(s);
  if (l && s.year === -218) { const own = ev(TIRO_218[l][s.month]); if (own) return own; }
  if (l && s.year === -217 && s.month <= 1 && /hannibal\.trebia:\d:0/.test(s.sflags.dies ?? '')) { const own = ev(PLACENTIA); if (own) return own; }
  const since = now(s) - s.flags.noviciusAt;
  const fit = TIRO.filter((d) => !played(s, d.id) && d.id !== 'cudgels' && (!d.months || d.months.includes(s.month)) && (d.id !== 'novus' || since >= 10) && (d.id !== 'rounds' || played(s, 'theft') || !putOff(s, 'theft')));
  // each recruit has drawn some of these, and the rest keep (engine/primordia.ts, R575); the levy of 218 BC, which has a scene
  // for every month until the Trebia, goes on to those when it has no other
  return ev(fit.find((d) => !waits(s, d.id) && (since < FIRST_YEAR || putOff(s, d.id) || d.id === 'rounds')) ?? (l && s.year === -218 ? fit[0] : undefined));
}
