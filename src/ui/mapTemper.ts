// The Friends-and-foes view of the world map (R478): each people Rome has dealt with, painted by its mind to Rome. The
// seven bands are the World tab's attitude words (engine/foreignState.ts attitudeWord), from sworn enemies to allies,
// with the dark red of war over them while it fights Rome; a client of Rome is ringed in gold, whatever its mind, so a
// client kingdom that has turned against Rome shows as both. Pure, so the tests can hold it to attitudeWord.
import type { GameState } from '../engine/types';
import { POWER_DEFS, nameIn } from '../data/powers';
import { provinceNameIn } from '../data/world';
import { knownToRome } from '../data/firstContact';
import { atWarWithRome, foreignView } from '../engine/foreignState';
import { footingNow } from '../engine/paxSenatus';
import { foreignWarSummary } from '../engine/foreignWars';
import { westTroubles } from '../engine/galliae';

export type Temper = 'war' | 'sworn' | 'hostile' | 'wary' | 'cool' | 'friendly' | 'friends' | 'allies';
/** From war to alliance: the order of the legend and of the summary line. */
export const TEMPERS: readonly Temper[] = ['war', 'sworn', 'hostile', 'wary', 'cool', 'friendly', 'friends', 'allies'];
/** Each band's colour: reds for enmity, ochre for wariness, pale stone for no feeling either way, greens for friendship,
 *  darkening towards each end so the bands still part by lightness for a reader who cannot tell red from green. */
export const TEMPER_COLOUR: Record<Temper, string> = {
  war: '#7a1610', sworn: '#9e2418', hostile: '#c4512b', wary: '#d9a13a', cool: '#c9bc96', friendly: '#a7b85c', friends: '#6b9a46', allies: '#3a6f35',
};
/** Each band in words, for the legend and the hover line. */
export const TEMPER_WORD: Record<Temper, string> = {
  war: 'at war with Rome', sworn: 'sworn enemies of Rome', hostile: 'hostile to Rome', wary: 'wary of Rome', cool: 'cool to Rome',
  friendly: 'friendly to Rome', friends: 'friends of the Roman people', allies: 'allies of Rome',
};
/** How strongly a land is painted: a little more than the other views' foreign lands, so the bands read at a glance. */
export const TEMPER_ALPHA = { land: 0.5, selected: 0.68 } as const;

/** The band of a mind to Rome, on attitudeWord's thresholds. */
export function temperOfAttitude(a: number): Exclude<Temper, 'war'> {
  return a <= -60 ? 'sworn' : a <= -30 ? 'hostile' : a <= -10 ? 'wary' : a < 10 ? 'cool' : a < 35 ? 'friendly' : a < 55 ? 'friends' : 'allies';
}

/** A people's band this year, or undefined for one Rome knows only by hearsay (its land stays blank parchment, as in
 *  every view) or that does not stand. */
export function temperOf(s: GameState, id: string): Temper | undefined {
  if (!POWER_DEFS[id] || !knownToRome(s, id)) return undefined;
  const f = foreignView(s, id);
  if (!f || f.gone) return undefined;
  return atWarWithRome(s, id) ? 'war' : temperOfAttitude(f.attitude);
}

/** Rome holds it as a client (its dated footing, as the World tab gives it). */
export function clientOfRome(s: GameState, id: string): boolean {
  const def = POWER_DEFS[id];
  return !!def && knownToRome(s, id) && footingNow(s, def) === 'client';
}

/** "+22", "−8": a signed whole number with the minus sign. */
const signed = (n: number): string => { const r = Math.round(n); return r > 0 ? `+${r}` : r < 0 ? `−${-r}` : '0'; };

/** The hover line's part: "friendly to Rome (+22), a client of Rome"; "at war with Rome". */
export function temperLine(s: GameState, id: string): string | undefined {
  const t = temperOf(s, id);
  if (!t) return undefined;
  const a = foreignView(s, id)!.attitude;
  return `${TEMPER_WORD[t]}${t === 'war' ? '' : ` (${signed(a)})`}${clientOfRome(s, id) ? ', a client of Rome' : ''}`;
}

/** A band's count for the summary line: "3 wary", "1 friend of the Roman people", "2 allies". */
const COUNTED: Record<Temper, (n: number) => string> = {
  war: (n) => `${n} at war with Rome`, sworn: (n) => `${n} sworn ${n === 1 ? 'enemy' : 'enemies'}`, hostile: (n) => `${n} hostile`,
  wary: (n) => `${n} wary`, cool: (n) => `${n} cool`, friendly: (n) => `${n} friendly`,
  friends: (n) => `${n} ${n === 1 ? 'friend' : 'friends'} of the Roman people`, allies: (n) => `${n} ${n === 1 ? 'ally' : 'allies'}`,
};

/** The view's line when nothing is hovered: how the peoples on the map stand towards Rome, from war to alliance, over
 *  the peoples Rome knows among those given (each counted once). */
export function temperSummary(s: GameState, ids: readonly string[]): string {
  const count = new Map<Temper, number>();
  let n = 0;
  for (const id of new Set(ids)) {
    const t = temperOf(s, id);
    if (!t) continue;
    n++;
    count.set(t, (count.get(t) ?? 0) + 1);
  }
  if (!n) return 'Rome has dealt with none of the peoples on this map.';
  const parts = TEMPERS.filter((t) => count.get(t)).map((t) => COUNTED[t](count.get(t)!));
  const clients = [...new Set(ids)].filter((id) => temperOf(s, id) && clientOfRome(s, id)).length;
  return `${n === 1 ? 'Rome knows one people on this map' : `Of the ${n} peoples Rome knows on this map`}: ${parts.join(', ')}.${clients ? ` ${clients} ${clients === 1 ? 'is a client' : 'are clients'} of Rome.` : ''}`;
}

/** "the Numantines and the slave army of Eunus"; "A, B and C". */
const andList = (xs: string[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** The Wars view's line when nothing is hovered (R478): Rome's wars by name, then the wars between the peoples Rome
 *  knows of, each in a line, at most three. A war among peoples known only by hearsay is neither drawn nor told
 *  (R463), so it is not counted either. */
/** The peoples whom Rome fights beyond its provinces (Pompey's war in the East, 66-63 BC): no war of a province, and no peace either (R838). */
export const foesBeyond = (s: GameState): string[] => Object.values(POWER_DEFS).filter((d) => s.year >= d.from && (d.to === undefined || s.year <= d.to) /* Carthage has been ash for eighty years in 63 BC (R846) */ && temperOf(s, d.id) && (atWarWithRome(s, d.id) || footingNow(s, d) === 'war')).slice(0, 5).map((d) => nameIn(d, s.year));
export const beyondLine = (s: GameState): string => { const f = s.world.wars.length ? [] : foesBeyond(s); return f.length ? `Beyond them Rome is at war with ${andList(f)}.` : ''; };
/** Where one of Rome's wars is fought, as Rome knows it this month: Hannibal is not yet over the Alps before the autumn of 218 BC (Polybius 3.54-56). */
export const warPlace = (s: GameState, w: { name: string; province: string }): string => (w.name === 'Hannibal of Carthage' && s.year === -218 && s.month < 9 ? ', on his way to Italia by land' : `, in ${provinceNameIn(w.province, s.year)}`);
export function warsSummary(s: GameState): string {
  const rome = [...new Set(s.world.wars.map((w) => w.name))];
  const west = westTroubles(s);
  const head = [rome.length ? `Rome is at war with ${andList(rome)}.` : '', ...west.map((x) => x.line), !west.length && s.flags.westAt !== undefined && s.year >= 411 ? 'Nobody is fighting Rome this month. What was lost in the West is still lost.' : ''].filter(Boolean).join(' ') || ['The provinces are at peace.', beyondLine(s)].filter(Boolean).join(' ');
  const known = (s.foreignWars ?? []).filter((w) => knownToRome(s, w.by) && knownToRome(s, w.on));
  const lines = known.slice(0, 3).map((w) => foreignWarSummary(w, s));
  const more = known.length > 3 ? `${known.length - 3} more ${known.length - 3 === 1 ? 'war is' : 'wars are'} fought beyond the frontier.` : '';
  return [head, ...lines, more].filter(Boolean).join(' ');
}
