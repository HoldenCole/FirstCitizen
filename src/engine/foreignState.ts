// The powers beyond the frontier as they stand now: read helpers shared by the engine (engine/foreign.ts) and the
// World tab (ui/world.tsx). Nothing here draws a random number or changes the state, except seedForeign (a new game,
// an old save) and foreignOf (which makes a power's record the first time the engine touches it).
import type { ForeignPower, GameState } from './types';
import { POWER_DEFS, footingIn, powerExists, rulerIn, strengthIn, type PowerDef, type Stance } from '../data/powers';

/** The attitude each footing pulls a power towards, year by year (engine/foreign.ts drifts it there). */
export const STANCE_TARGET: Record<Stance, number> = { ally: 60, client: 50, friend: 30, neutral: 0, wary: -20, hostile: -50, war: -80 };

/** The powers that stand on their own this year and have not been absorbed or broken. */
export function powersNow(s: GameState): PowerDef[] {
  return Object.values(POWER_DEFS).filter((d) => powerExists(d, s.year) && !s.foreign?.[d.id]?.gone);
}

/** A fresh record for a power, as its footing and strength stand in this year. */
export function freshPower(def: PowerDef, year: number): ForeignPower {
  return { attitude: STANCE_TARGET[footingIn(def, year)], might: strengthIn(def, year) };
}

/** The record of a power, for reading (an untouched power reads as its footing and strength give it). */
export function foreignView(s: GameState, id: string): ForeignPower | undefined {
  const def = POWER_DEFS[id];
  if (!def) return undefined;
  return s.foreign?.[id] ?? freshPower(def, s.year);
}

/** The record of a power, for the engine to change: made the first time it is needed. */
export function foreignOf(s: GameState, id: string): ForeignPower {
  s.foreign ??= {};
  return (s.foreign[id] ??= freshPower(POWER_DEFS[id], s.year));
}

/** Every power that stands at the start of a game (or when an old save first loads), as history has it then. */
export function seedForeign(s: GameState): Record<string, ForeignPower> {
  const out: Record<string, ForeignPower> = {};
  for (const def of Object.values(POWER_DEFS)) if (powerExists(def, s.year)) out[def.id] = { ...freshPower(def, s.year), rulerSeen: rulerIn(def, s.year)?.name };
  return out;
}

/** Who rules the power this year: a ruler of the game's making while he lasts, else the one history gives. */
export function rulerNow(s: GameState, id: string): string | undefined {
  const f = s.foreign?.[id];
  if (f?.ruler && (f.rulerUntil === undefined || s.year <= f.rulerUntil)) return f.ruler;
  const def = POWER_DEFS[id];
  return def ? rulerIn(def, s.year)?.name : undefined;
}

/** The great wars of data/histwars.ts, by the power each is fought against (they carry their own names: "Hannibal of
 *  Carthage", "King Decebalus of Dacia"); the Cimbri and the Batavians' German allies count as the Germans. */
export const HIST_WAR_POWER: Record<string, string> = {
  hannibal: 'carthage', numantia: 'iberians', jugurtha: 'numidia', cimbri: 'germans', mithridates: 'pontus', lucullus: 'pontus', gaul: 'gauls',
  carrhae: 'parthia', parthia2: 'parthia', dacia: 'dacians', goths: 'goths', batavi: 'germans',
};

/** The standing power a Roman war is fought against: the power whose name the war carries, or the foe of one of the
 *  great wars; none for rebel slaves, pirates or a province's own rebels. */
export function warPower(s: GameState, war: { name: string; hist?: string }): string | undefined {
  const id = war.hist && HIST_WAR_POWER[war.hist] ? HIST_WAR_POWER[war.hist] : Object.values(POWER_DEFS).find((d) => d.warName === war.name && powerExists(d, s.year) && !s.foreign?.[d.id]?.gone)?.id;
  const def = id ? POWER_DEFS[id] : undefined;
  return def && powerExists(def, s.year) && !s.foreign?.[def.id]?.gone ? def.id : undefined;
}

/** Is Rome fighting this power now: a war under its name, or one of the great wars fought against it? */
export function atWarWithRome(s: GameState, id: string): boolean {
  const def = POWER_DEFS[id];
  if (!def || !powerExists(def, s.year) || s.foreign?.[id]?.gone) return false;
  return s.world.wars.some((w) => (!!def.warName && w.name === def.warName) || (!!w.hist && HIST_WAR_POWER[w.hist] === id));
}

/** The power whose war this is, when engine/foreign.ts follows it under the power's name (sflags fw_<power> = "war
 *  id|province"): such a war's end is told once, by foreign.ts, with the power's peace. */
export function warOwner(s: GameState, warId: string): string | undefined {
  for (const [k, v] of Object.entries(s.sflags)) if (k.startsWith('fw_') && v.split('|')[0] === warId) return k.slice(3);
  return undefined;
}

/** How a power's temper towards Rome weighs on a rising under its name (military.ts yearlyWars): friends of Rome raid
 *  seldom (×0.3 at attitude 35 or more, ×0.7 at 10 or more), sworn enemies more often (×1.25 at −35 or worse); 1 for a
 *  name no standing power owns (rebel slaves, pirates, a province's own rebels). */
export function warTemper(s: GameState, warName: string): number {
  const def = Object.values(POWER_DEFS).find((d) => d.warName === warName && powerExists(d, s.year) && !s.foreign?.[d.id]?.gone);
  const a = def ? s.foreign?.[def.id]?.attitude : undefined;
  if (a === undefined) return 1;
  return a >= 35 ? 0.3 : a >= 10 ? 0.7 : a <= -35 ? 1.25 : 1;
}

/** The power's attitude to Rome, in words. */
export function attitudeWord(a: number): string {
  return a <= -60 ? 'sworn enemies of Rome' : a <= -30 ? 'hostile' : a <= -10 ? 'wary' : a < 10 ? 'cool' : a < 35 ? 'friendly' : a < 55 ? 'friends of the Roman people' : 'allies of Rome';
}

/** What the power's court thinks of you, in words. */
export function regardWord(y: number | undefined): string {
  if (y === undefined) return 'Your name is not known at their court.';
  return y <= -50 ? 'They would see you dead.' : y <= -20 ? 'They count you an enemy.' : y < 10 ? 'They know your name, no more.' : y < 40 ? 'They think well of you.' : y < 70 ? 'They count you a friend.' : 'They would take you in as one of their own.';
}

/** The power's strength, in words. */
export function mightWord(m: number): string {
  return m < 20 ? 'broken' : m < 35 ? 'weak' : m < 55 ? 'a power to reckon with' : m < 75 ? 'strong' : 'at the height of its power';
}
