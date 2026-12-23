// The powers beyond the frontier as they stand now: read helpers shared by the engine (engine/foreign.ts) and the
// World tab (ui/world.tsx). Nothing here draws a random number or changes the state, except seedForeign (a new game,
// an old save) and foreignOf (which makes a power's record the first time the engine touches it).
import { FOREIGN_NEWS } from '../data/foreignNews';
import type { ForeignPower, GameState, War } from './types';
import { POWER_DEFS, footingIn, powerExists, rulerIn, strengthIn, type PowerDef, type Stance } from '../data/powers';
import { HIST_BY_ID, type WarAlly } from '../data/histwars';
import { peaceOver } from '../data/peaces';
import { heirsHistory } from './timeline';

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
  for (const def of Object.values(POWER_DEFS)) if (powerExists(def, s.year)) out[def.id] = { ...freshPower(def, s.year), rulerSeen: rulerIn(def, s.year, s.month)?.name };
  return out;
}

/** Who rules the power this year: a ruler of the game's making while he lasts, else the one history gives. */
export function rulerNow(s: GameState, id: string): string | undefined {
  // a dated line has told the end of him and his kingdom (Mithridates, dead in the spring of 63 BC): nobody writes to him after it
  if (FOREIGN_NEWS.some((n) => n.ends && n.power === id && s.flags[`fn_${n.id}`] !== undefined)) return undefined;
  const f = s.foreign?.[id];
  if (f?.ruler && (f.rulerUntil === undefined || s.year <= f.rulerUntil)) return f.ruler;
  const def = POWER_DEFS[id];
  const r = def && rulerIn(def, s.year, s.month);
  return r && !(r.from >= -42 && r.from <= 14 && ROME_MADE.has(id) && !heirsHistory(s)) ? r.name : undefined;
}
/** Thrones that Antony, Octavian and Augustus filled (Herod, Amyntas, Archelaus, Tigranes). Where Caesar lost his war or
 *  outlived the Ides none of those men gave them away, and the game names no king there rather than one of theirs. */
const ROME_MADE = new Set(['judaea', 'galatians', 'cappadocia', 'armenia', 'mauri', 'commagene', 'bosporus']);

/** The great wars of data/histwars.ts, by the power each is fought against (they carry their own names: "Hannibal of
 *  Carthage", "King Decebalus of Dacia"); the Cimbri and the Batavians' German allies count as the Germans. */
export const HIST_WAR_POWER: Record<string, string> = {
  hannibal: 'carthage', numantia: 'iberians', jugurtha: 'numidia', cimbri: 'germans', mithridates: 'pontus', lucullus: 'pontus', gaul: 'gauls',
  carrhae: 'parthia', parthia2: 'parthia', dacia: 'dacians', goths: 'goths', batavi: 'germans',
};

const standsNow = (s: GameState, id: string): boolean => { const d = POWER_DEFS[id]; return !!d && powerExists(d, s.year) && !s.foreign?.[id]?.gone; };

/** sflags keys a king's choice in Rome's war leaves (engine/fidesRegum.ts): the war's id, while that war burns. A king
 *  who went over to Rome's enemy is at war with Rome until the war ends; one who sits still sends no gifts until then. */
export const overKey = (id: string): string => `frOver_${id}`;
export const stillKey = (id: string): string => `frStill_${id}`;
/** sflags key of a court's answer in one war of Rome's (engine/fidesRegum.ts): 'asked' while its patron decides, then
 *  'keep', 'still' or 'over'; once per war per court. */
export const choiceKey = (warId: string, id: string): string => `fides_${warId}_${id}`;
const burning = (s: GameState, warId: string | undefined): boolean => !!warId && s.world.wars.some((w) => w.id === warId);

/** A great war's dated ally holds now (data/histwars.ts `allies`): inside its years, and once the chapter it waits for
 *  has been fought in this game (engine/histwars.ts keeps hwc_<war>_<chapter>; the war's chapter index has passed it). */
export function allyHolds(s: GameState, war: War, a: WarAlly): boolean {
  if (s.year < a.from || (s.year === a.from && s.month < (a.month ?? 0)) || (a.to !== undefined && s.year > a.to)) return false;
  if (a.after && war.hist) {
    const idx = HIST_BY_ID[war.hist]?.chapters.findIndex((c) => c.id === a.after) ?? -1;
    if (s.sflags[`hwc_${war.hist}_${a.after}`] === undefined && !(idx >= 0 && (war.chapter ?? 0) > idx)) return false;
  }
  return standsNow(s, a.power);
}

/** The power fights Rome beside this war's enemy now: a dated ally of the great war, or a king who went over in it. */
export function allyOfWar(s: GameState, war: War, id: string): boolean {
  const a = war.hist ? HIST_BY_ID[war.hist]?.allies?.find((x) => x.power === id) : undefined;
  if (a && allyHolds(s, war, a)) return true;
  return s.sflags[overKey(id)] === war.id && standsNow(s, id);
}

/** The war's own foe: the power whose name the war carries, or the foe of one of the great wars. */
function mainFoe(s: GameState, war: { name: string; hist?: string }): string | undefined {
  const id = war.hist && HIST_WAR_POWER[war.hist] ? HIST_WAR_POWER[war.hist] : Object.values(POWER_DEFS).find((d) => d.warName === war.name && powerExists(d, s.year) && !s.foreign?.[d.id]?.gone)?.id;
  return id && standsNow(s, id) ? id : undefined;
}

/** The powers fighting beside a war's enemy now: the great war's dated allies that hold (Armenia in Lucullus' war once
 *  Tigranes has refused to give up Mithridates, the Moors in Jugurtha's), then the kings who went over in it. */
export function warAllies(s: GameState, war: War): string[] {
  const out: string[] = [];
  for (const a of (war.hist ? HIST_BY_ID[war.hist]?.allies : undefined) ?? []) if (allyHolds(s, war, a) && !out.includes(a.power)) out.push(a.power);
  for (const [k, v] of Object.entries(s.sflags)) if (k.startsWith('frOver_') && v === war.id && standsNow(s, k.slice(7)) && !out.includes(k.slice(7))) out.push(k.slice(7));
  return out;
}

/** Every power Rome fights in this war: its own foe first, then those beside it (none for slaves, pirates or rebels). */
export function warEnemies(s: GameState, war: War): string[] {
  const main = mainFoe(s, war);
  return [...(main ? [main] : []), ...warAllies(s, war).filter((p) => p !== main)];
}

/** The standing power a Roman war is fought against: the power whose name the war carries, or the foe of one of the
 *  great wars; when that foe no longer stands, a power still fighting beside it (warAllies); none for rebel slaves,
 *  pirates or a province's own rebels. warEnemies lists them all. */
export function warPower(s: GameState, war: { name: string; hist?: string; id?: string }): string | undefined {
  const main = mainFoe(s, war);
  if (main || !war.id) return main;
  return warAllies(s, war as War)[0];
}

/** Is Rome fighting this power now: a war under its name, one of the great wars fought against it, a great war it has
 *  joined on its dated entry (data/histwars.ts `allies`), or a war in which its king went over to Rome's enemy? */
export function atWarWithRome(s: GameState, id: string): boolean {
  const def = POWER_DEFS[id];
  if (!def || !powerExists(def, s.year) || s.foreign?.[id]?.gone) return false;
  return s.world.wars.some((w) => (!!def.warName && w.name === def.warName) || (!!w.hist && HIST_WAR_POWER[w.hist] === id) || allyOfWar(s, w, id));
}

/** The war Rome fights against the power now, if any (for the World tab's "at war with Rome" line). */
export function warAgainst(s: GameState, id: string): War | undefined {
  const def = POWER_DEFS[id];
  if (!def || !powerExists(def, s.year) || s.foreign?.[id]?.gone) return undefined;
  return s.world.wars.find((w) => (!!def.warName && w.name === def.warName) || (!!w.hist && HIST_WAR_POWER[w.hist] === id) || allyOfWar(s, w, id));
}

/** The king sits still in a war of Rome's that still burns (engine/fidesRegum.ts): no gifts from him until it ends. */
export function sitsStill(s: GameState, id: string): boolean {
  return burning(s, s.sflags[stillKey(id)]);
}

/** A court that sends no gifts or tribute to a Roman this year: its people are at war with Rome, or its king sits
 *  still in Rome's war. */
export function withholds(s: GameState, id: string): boolean {
  return atWarWithRome(s, id) || sitsStill(s, id);
}

/** The power whose war this is, when engine/foreign.ts follows it under the power's name (sflags fw_<power> = "war
 *  id|province"): such a war's end is told once, by foreign.ts, with the power's peace. */
export function warOwner(s: GameState, warId: string): string | undefined {
  for (const [k, v] of Object.entries(s.sflags)) if (k.startsWith('fw_') && v.split('|')[0] === warId) return k.slice(3);
  return undefined;
}

/** How a power's temper towards Rome weighs on a rising under its name (military.ts yearlyWars): friends of Rome raid
 *  seldom (×0.3 at attitude 35 or more, ×0.7 at 10 or more), sworn enemies more often (×1.25 at −35 or worse); 1 for a
 *  name no standing power owns (rebel slaves, pirates, a province's own rebels). 0 while a dated peace binds the name
 *  (data/peaces.ts): no rising under it, whatever the temper. */
export function warTemper(s: GameState, warName: string): number {
  if (peaceOver(s, warName)) return 0;
  const def = Object.values(POWER_DEFS).find((d) => d.warName === warName && powerExists(d, s.year) && !s.foreign?.[d.id]?.gone);
  const a = def ? s.foreign?.[def.id]?.attitude : undefined;
  if (a === undefined) return 1;
  return a >= 35 ? 0.3 : a >= 10 ? 0.7 : a <= -35 ? 1.25 : 1;
}

/** The power's attitude to Rome, in words. */
export function attitudeWord(a: number): string {
  return a <= -60 ? 'sworn enemies of Rome' : a <= -30 ? 'hostile' : a <= -10 ? 'wary' : a < 10 ? 'cool' : a < 35 ? 'friendly' : a < 55 ? 'friends of the Roman people' : 'allies of Rome';
}

/** The same of a court or a city, one thing and not a people: "the court is a friend of the Roman people". */
export const attitudeWordOne = (a: number): string => attitudeWord(a).replace(/^sworn enemies/, 'a sworn enemy').replace(/^friends/, 'a friend').replace(/^allies/, 'an ally');

/** What the power's court thinks of you, in words. */
export function regardWord(y: number | undefined): string {
  if (y === undefined) return 'Your name is not known at their court.';
  return y <= -50 ? 'They would see you dead.' : y <= -20 ? 'They count you an enemy.' : y < 10 ? 'They know your name, no more.' : y < 40 ? 'They think well of you.' : y < 70 ? 'They count you a friend.' : 'They would take you in as one of their own.';
}

/** The power's strength, in words. */
export function mightWord(m: number): string {
  return m < 20 ? 'broken' : m < 35 ? 'weak' : m < 55 ? 'a power to reckon with' : m < 75 ? 'strong' : 'at the height of its power';
}
