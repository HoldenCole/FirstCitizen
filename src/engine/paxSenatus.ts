// The House's peace (Round 448): when the Senate may accept an enemy's terms, what the terms are, and the one record of
// a peace made in this game, which the World tab (ui/world.tsx), the dated days of engine/legatiPacis.ts and anything
// else that asks whether Rome is still at war with a people read.
//
// The motion "Accept Terms from …" (engine/senate.ts routineBusiness; a consul's agenda, engine/offices.ts) is put only
// against a foreign people that can swear a treaty: never against a Roman outlaw, rebels, slaves, brigands or pirates.
// Rome made no treaty with Sertorius, a Roman proscribed by Sulla's party, whose war ended only when his own officers
// murdered him (Plutarch, Sertorius 6, 26; Appian, Civil Wars 1.108–114), nor with the slaves of Eunus or Spartacus,
// whose wars ended in crosses (Diodorus 34/35.2.23; Appian, Civil Wars 1.120). And a great war of data/histwars.ts is
// not ended by terms before its own end has come: its last battle fought in this game, or the year history fought it
// gone by; a war history won, never (Round 481: it ends at its last battle won, or by its date as history ended it).
// After Cannae Hannibal sent Carthalo to talk of peace, and a lictor told him to be out of Roman territory by
// nightfall (Livy 22.58.7–9); Carthage had its peace only after Zama (Polybius 15.18; Livy 30.37–43).
//
// The terms (Round 458): the Republic paid no enemy. What a beaten Senate gave was its friendship and the ground the
// enemy stood on: in 140 BC Servilianus' treaty made Viriathus a friend of the Roman people and left his men the land
// they held, and the people ratified it (Appian, Iberica 69). The House could disown a general's shameful peace instead
// (Mancinus, 137 BC: Plutarch, Tiberius Gracchus 5–7; Appian, Iberica 80, 83; that is engine/deditio.ts). The first
// Roman silver paid to an enemy was Domitian's to Decebalus (Cassius Dio 67.7.4), and under the emperors war and peace
// are Caesar's, not the House's.
//
// The record: sflags pax_<power> (or pax_<the enemy's name>, for a people no power of data/powers.ts owns) =
// "year|month|kind|war|terms", kind 'accepted' (the House took the enemy's terms) or 'granted' (Rome gave a beaten enemy
// its terms). It holds until Rome is at war with that people again (engine/legatiPacis.ts breakPeaces), or a later war
// that history dates (data/powers.ts footing) has begun. A great war that ends in this game, by a peace on record, its
// last battle won, or Rome beaten in the field, ends the dated footing of war that stood for it (footingNow), so the
// World tab says "at war" only while a war burns or history dates a war that this game has not ended.
import type { GameState, War } from './types';
import { footingIn, POWER_DEFS, powerExists, type PowerDef, type Stance } from '../data/powers';
import { HIST_BY_ID } from '../data/histwars';
import { WAR_ENDS } from '../data/peaces';
import { PROVINCES, provinceNameIn } from '../data/world';
import { HIST_WAR_POWER, foreignOf, warEnemies } from './foreignState';
import { log, yearLabel, yearsBetween } from './util';
import { clamp } from './rng';

/** The House's terms and what they cost (the motion's "If passed" line and the enactment read these). */
export const PAX = {
  /** the war goes this badly (progress below) ... */
  losing: -40,
  /** ... in its third year at least, before the House takes it up of its own accord */
  years: 3,
  stability: 3,
  military: 4,
  /** the people who made the peace: their attitude to Rome rises, and so does their might */
  attitude: 15,
  might: 5,
} as const;

/** Enemies with no people to swear a treaty: slaves, rebels, brigands, pirates, rioters, raiders by sea, the hill
 *  tribes inside a province, the peasants' risings of Gaul and Egypt, and Sertorius, a Roman outlaw. */
const LAWLESS = /\b(?:rebels?|slaves?|brigands|pirates|rioters|sea-raiders|hill tribes|Bagaudae|Bucoli|Sertorius)\b|^Rebels of /i;

const stands = (s: GameState, id: string): boolean => { const d = POWER_DEFS[id]; return !!d && powerExists(d, s.year) && !s.foreign?.[id]?.gone; };
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

export interface Foe {
  /** the power of data/powers.ts, if one owns the war */
  power?: string;
  /** "the Carthaginians", or the war's own name for a people no power owns ("the Celtiberians") */
  people: string;
}

/** The foreign people who could swear Rome a peace in this war, if any: the power a great war is fought against
 *  (foreignState.ts HIST_WAR_POWER) while it stands, or the people a war of the frontier is named for. */
export function foeOf(s: GameState, war: War): Foe | undefined {
  if (war.hist) {
    const id = HIST_WAR_POWER[war.hist];
    return id && stands(s, id) ? { power: id, people: POWER_DEFS[id].people } : undefined;
  }
  if (LAWLESS.test(war.name)) return undefined;
  // the power whose armies carry the war's name (a king who went over to it is named in its peace: enactPeace)
  const def = Object.values(POWER_DEFS).find((d) => d.warName === war.name && stands(s, d.id));
  return def ? { power: def.id, people: def.people } : { people: war.name };
}

/** A great war's last battle (data/histwars.ts), and the year it may be fought until: its own year, or the year before
 *  data/peaces.ts WAR_ENDS ends the war by date. */
function lastBattle(warId: string): { id: string; year?: number } | undefined {
  const def = HIST_BY_ID[warId];
  const fin = def?.chapters.find((c) => c.final) ?? def?.chapters[def.chapters.length - 1];
  if (!fin) return undefined;
  return { id: fin.id, year: fin.year ?? (WAR_ENDS[warId] ? WAR_ENDS[warId].by - 1 : undefined) };
}

/** The war's own end has come in this game: its last battle has been fought (a won one ends the war, so here a lost
 *  one), or the year history fought it has gone by. A war of the frontier has no date to wait for. A war history won
 *  (data/peaces.ts WAR_ENDS) has no end but its own (Round 481): while it burns Rome is not beaten in the field and the
 *  House takes no terms, not even after a last battle lost, for it ends at that battle won, or by its date as history
 *  ended it (engine/histwars.ts endByDate). Only a war history lost (Carrhae, Abritus) ends as before. */
export function endCome(s: GameState, war: War): boolean {
  if (!war.hist) return true;
  if (WAR_ENDS[war.hist]?.won) return false;
  const fin = lastBattle(war.hist);
  if (!fin) return true;
  if (s.sflags[`hwc_${war.hist}_${fin.id}`] !== undefined) return true;
  return fin.year !== undefined && s.year > fin.year;
}

/** How low a great war can sink before its own end has come (R459). */
export const ENDURE_FLOOR = -95;

/** Rome endures (R459): a great war of data/histwars.ts is not lost in the field before its own end has come (endCome).
 *  After Cannae the Senate would not let Hannibal's envoy Carthalo into the city, cut the mourning to thirty days and
 *  refused to ransom the captives (Livy 22.57–61; Polybius 6.58). The war goes on, at its worst, until its last battle is
 *  fought or its year has gone by; then it can be lost, if history lost it (a war history won is held to the end of its
 *  date: R481). engine/military.ts and engine/histwars.ts call this before they ask whether a war is lost. */
export function endure(s: GameState, war: War): void {
  if (war.hist && !endCome(s, war) && war.progress < ENDURE_FLOOR) war.progress = ENDURE_FLOOR;
}

/** The House may be asked to accept terms in this war: a foreign people (foeOf) whose war has reached its own end
 *  (endCome), and neither under the emperors (war and peace are Caesar's business) nor in a civil war. Strict, for the
 *  House's own business: losing badly (progress below −40) in its third year at least. Loose, for a consul's agenda:
 *  losing at all. */
export function peaceable(s: GameState, war: War, loose = false): boolean {
  if (s.era === 'principate' || s.era === 'civil_war') return false;
  if (!foeOf(s, war) || !endCome(s, war)) return false;
  return loose ? war.progress < 0 : war.progress < PAX.losing && yearsBetween(war.startedYear, s.year) >= PAX.years;
}

/** The worst war the House may end on terms, if any. */
export function termsWar(s: GameState, loose = false): War | undefined {
  return s.world.wars.filter((w) => peaceable(s, w, loose)).sort((a, b) => a.progress - b.progress)[0];
}

/** The terms in a clause or two: the friendship Rome gives, and what the enemy keeps. A people that invaded a province
 *  (a theatre: Italy, in Hannibal's war) marches out with its plunder; any other keeps the ground it took. */
function termsText(s: GameState, war: War): string {
  const where = provinceNameIn(war.province, s.year);
  return PROVINCES[war.province]?.theatre
    ? `they are named friends of the Roman people, and march out of ${where} with their arms and their plunder`
    : `they are named friends of the Roman people, and keep the land they hold in ${where}`;
}

/** The motion's parameters: the war, and the "If passed" line with every number in it. */
export function termsParams(s: GameState, war: War): Record<string, string | number> {
  const foe = foeOf(s, war);
  const them = foe?.power ? `, ${foe.people}' attitude to Rome +${PAX.attitude}, their might +${PAX.might}` : '';
  return {
    war: war.id,
    effects: `Terms: ${termsText(s, war)}. Ends the war against ${war.name}. Rome pays nothing; stability −${PAX.stability}, military strength −${PAX.military}${them}; the Optimates will call it a disgrace.`,
  };
}

// ————— the record —————

export type PaxKind = 'accepted' | 'granted';
export interface Pax { year: number; month: number; kind: PaxKind; war: string; terms: string }
const keyOf = (id: string): string => `pax_${id}`;

/** Write the peace into the one record (terms in plain words, without "|"). */
export function writePax(s: GameState, id: string, kind: PaxKind, war: string, terms: string): void {
  s.sflags[keyOf(id)] = [s.year, s.month, kind, war.replace(/\|/g, '/'), terms.replace(/\|/g, '/')].join('|');
}
/** The peace made with a people in this game, if one is on record. */
export function paxOf(s: GameState, id: string): Pax | undefined {
  const v = s.sflags[keyOf(id)];
  if (!v) return undefined;
  const [y, m, k, war = '', ...rest] = v.split('|');
  return { year: Number(y), month: Number(m), kind: k === 'granted' ? 'granted' : 'accepted', war, terms: rest.join('/') };
}
/** Strike a peace from the record (Rome is at war with them again). */
export function breakPax(s: GameState, id: string): void { delete s.sflags[keyOf(id)]; }
/** The power ids that have a peace on record. */
export function paxPowers(s: GameState): string[] {
  return Object.keys(s.sflags).filter((k) => k.startsWith('pax_') && !!POWER_DEFS[k.slice(4)]).map((k) => k.slice(4));
}

/** The year the dated footing in force began (data/powers.ts footing). */
function footingSince(def: PowerDef, year: number): number {
  let since = def.footing[0]?.[0] ?? -1e9;
  for (const [y] of def.footing) if (y <= year) since = y;
  return since;
}

/** How a great war against the power ended in this game, where the dated footing in force began no later than its last
 *  battle's year (so it is that war's footing, not a later war's): 'won' at its last battle, or 'lost' where history won
 *  it (Rome beaten in the field before its end: military.ts endWar at progress −100). A war history lost (Carrhae,
 *  Abritus: data/peaces.ts WAR_ENDS) keeps history's footing after it, for no peace came of Carrhae (Dio 40.28–30). */
function endedByArms(s: GameState, id: string, since: number): 'won' | 'lost' | undefined {
  for (const [war, p] of Object.entries(HIST_WAR_POWER)) {
    if (p !== id || s.world.wars.some((w) => w.hist === war)) continue;
    const began = s.sflags[`hw_${war}`];
    const fin = lastBattle(war);
    if (!began || began === 'missed' || !fin || fin.year === undefined || since > fin.year) continue;
    if (s.sflags[`hwc_${war}_${fin.id}`] === 'won') return 'won';
    if (WAR_ENDS[war]?.won !== false) return 'lost';
  }
  return undefined;
}

/** Rome's footing with a power this year: the footing history dates (data/powers.ts footingIn), unless this game has
 *  already ended the war that footing stands for: by a peace on record or by winning its last battle (then it is wary),
 *  or by losing it in the field (then they are hostile, and no war burns). (A war that burns now is the World tab's own
 *  business: atWarWithRome.) */
export function footingNow(s: GameState, def: PowerDef): Stance {
  const st = footingIn(def, s.year);
  if (st !== 'war') return st;
  const since = footingSince(def, s.year);
  const p = paxOf(s, def.id);
  if (p && p.year >= since) return 'wary';
  const end = endedByArms(s, def.id, since);
  return end === 'won' ? 'wary' : end === 'lost' ? 'hostile' : 'war';
}

/** The peace on record still holds: no later war that history dates has begun since it was made. */
export function paxHolds(s: GameState, def: PowerDef): Pax | undefined {
  const p = paxOf(s, def.id);
  if (!p) return undefined;
  return def.footing.some(([y, f]) => f === 'war' && y > p.year && y <= s.year) ? undefined : p;
}

/** The World tab's line for a people at peace by a treaty of this game: "At peace with Rome since 201 BC, on Rome's
 *  terms: …". Empty when no peace on record holds. */
export function paxLine(s: GameState, id: string): string {
  const def = POWER_DEFS[id];
  const p = def ? paxHolds(s, def) : undefined;
  if (!p) return '';
  return p.kind === 'granted'
    ? `At peace with Rome since ${yearLabel(p.year)}, on Rome's terms: ${p.terms}`
    : `At peace with Rome since ${yearLabel(p.year)}, when the Senate accepted their terms: ${p.terms}`;
}

// ————— the peace the House accepts —————

/** The House has voted to accept the enemy's terms (engine/senate.ts enactDecree 'peace'): the war ends, Rome loses
 *  face, the people who made the peace grow bolder, and the peace goes into the record and the world's news. The
 *  power's war is not told again by engine/foreign.ts (its mark, sflags fw_<power>, is taken away). */
export function enactPeace(s: GameState, params: Record<string, string | number> | undefined): void {
  const w = s.world;
  const war = w.wars.find((x) => x.id === params?.war);
  if (!war) return;
  const foe = foeOf(s, war);
  if (!foe || !endCome(s, war)) {
    // a motion put before these rules (an old save): there is no one to swear it, or the war has not reached its end
    log(s, `The House voted to accept terms from ${war.name}, but ${foe ? 'the war has not reached its end, and no envoy waits for an answer' : 'there is no people to swear a treaty with'}: the war goes on.`, 'politics');
    return;
  }
  const terms = termsText(s, war); // an old save's motion may carry a sum Rome was to pay ('ind'): the Republic pays none
  const enemies = warEnemies(s, war); // read before the war is gone: its allies fight beside it only while it burns
  w.wars = w.wars.filter((x) => x !== war);
  if (s.sflags.cladesWar === war.id) s.flags.cladesWarWon = 2;
  w.stability = clamp(w.stability - PAX.stability, 0, 100);
  w.militaryStrength = clamp(w.militaryStrength - PAX.military, 0, 100);
  const cmd = s.player.command;
  if (cmd?.war === war.id) {
    if (cmd.campaign) cmd.campaign.wins = 0;
    cmd.war = undefined;
  }
  let them = '';
  if (foe.power) {
    const f = foreignOf(s, foe.power);
    const a0 = f.attitude, m0 = f.might;
    f.attitude = clamp(f.attitude + PAX.attitude, -100, 100);
    f.might = clamp(f.might + PAX.might, 0, 100);
    const da = Math.round(f.attitude - a0), dm = Math.round(f.might - m0);
    them = `; their attitude to Rome ${da >= 0 ? '+' : '−'}${Math.abs(da)}, their might ${dm >= 0 ? '+' : '−'}${Math.abs(dm)}`;
  }
  writePax(s, foe.power ?? war.name, 'accepted', war.name, terms);
  for (const id of enemies) {
    if (id !== foe.power) writePax(s, id, 'accepted', war.name, `they were named in the peace with ${foe.people}`);
    // engine/foreign.ts watchWars follows a war under a power's name (sflags fw_<power> = "war id|…") and tells its end
    // once; this peace has told it
    if (s.sflags[`fw_${id}`]?.split('|')[0] === war.id) { delete s.sflags[`fw_${id}`]; delete s.flags[`fw_${id}`]; }
  }
  log(s, `PEACE: the Senate has accepted the terms of ${foe.people}, and the war against ${war.name} is over. ${cap(terms)} (stability −${PAX.stability}, military strength −${PAX.military}${them}).`, 'war');
}
