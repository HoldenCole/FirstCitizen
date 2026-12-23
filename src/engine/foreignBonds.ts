// Kin and allies beyond the frontier (data/alliances.ts): royal marriages, shared dynasties and sworn alliances between
// two powers, in force from their first year to their last while both powers stand. A bond comes into force with a line
// of world news; one history makes after a battle (`after`: Artavasdes' sister given to Pacorus after Carrhae, Plutarch,
// Crassus 33) comes in the month that battle is fought in this game, or after its date where its war does not burn
// (Round 451). While it holds:
// - a partner may come into the other's war with a third power (engine/foreignWars.ts) when that side is losing, a
//   chance of JOIN_CHANCE each January, and then fights beside it for the rest of the war, adding JOIN_SHARE of its
//   might to that side's in each year's fighting (foreignWars.ts yearOdds);
// - the two partners do not fall out: their quarrel, if they have one, does not flare (foreignWars.ts flare);
// - when Rome is at war with one partner, the other turns cold to Rome, once for each such war (its attitude to Rome
//   falls by COOL), and each January may send men against Rome (SEND_CHANCE; its attitude falls by SEND_ATT).
// The state is kept in flags and sflags: fbOn_<bond> (the year its news was told), fbCool_<bond>_<power> (the year the
// power turned cold over its partner's war with Rome, cleared when that war ends), fbYear (the January last run), and
// sflags fbAlly_<quarrel>_<side> = "<partner>|<the war's first year>" for a partner fighting beside a side.
// Every line is world news (log kind 'world'). This module reads foreignWars' state but never imports it.
import type { ForeignWar, GameState } from './types';
import { BONDS, bindsAgainstRome, movesAgainstRome, type BondDef } from '../data/alliances';
import { HIST_BY_ID } from '../data/histwars';
import { POWER_DEFS, powerExists, seatIn } from '../data/powers';
import { RIVALRIES } from '../data/rivalries';
import { atWarWithRome, choiceKey, foreignOf, foreignView, rulerNow, warAgainst } from './foreignState';
import { chance, clamp } from './rng';
import { log } from './util';
import { knownToRome } from '../data/firstContact';

/** the chance each January that a partner comes into a losing partner's war with a third power */
export const JOIN_CHANCE = 0.4;
/** the share of its might a partner brings to the side it fights beside (the rest stays home to guard its own lands) */
export const JOIN_SHARE = 0.5;
/** the fall in a partner's attitude to Rome, once for each war Rome makes on the other partner */
export const COOL = 10;
/** the chance each January that a partner sends men to the other's war with Rome, and the fall in its attitude when it does */
export const SEND_CHANCE = 0.25;
export const SEND_ATT = 5;

const RIV = Object.fromEntries(RIVALRIES.map((r) => [r.id, r]));
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const poss = (n: string): string => (n.endsWith('s') ? `${n}'` : `${n}'s`);
const name = (id: string): string => POWER_DEFS[id]?.name ?? id;
const people = (id: string): string => POWER_DEFS[id]?.people ?? id;
/** "Tigranes II of Armenia", or the people when no one rules them alone ("the Gauls") */
const who = (s: GameState, id: string): string => { const r = rulerNow(s, id); return r ? `${r} of ${name(id)}` : people(id); };
const verb = (s: GameState, id: string, one: string, many: string): string => (rulerNow(s, id) ? one : many);
const stands = (s: GameState, id: string): boolean => { const d = POWER_DEFS[id]; return !!d && powerExists(d, s.year) && !s.foreign?.[id]?.gone; };
/** what binds the two, for the news */
const tie = (b: BondDef): string => (b.kind === 'kin' ? 'the two royal houses are kin' : 'the two peoples are sworn allies');

/** The other power of a bond. */
export const partnerOf = (b: BondDef, id: string): string => (b.a === id ? b.b : b.a);

/** Inside its years, with both its powers standing. */
const open = (s: GameState, b: BondDef): boolean => b.from <= s.year && s.year <= b.to && stands(s, b.a) && stands(s, b.b);

/** The battle a bond is made after (data/alliances.ts `after`), as data/histwars.ts dates it. */
const beatOf = (b: BondDef) => (b.after ? HIST_BY_ID[b.after.war]?.chapters.find((c) => c.id === b.after!.chapter) : undefined);

/** A bond made after a battle may come (Round 451): the battle has been fought in this game, won or lost; or, while its
 *  war does not burn (it never broke out, or ended without it), the battle's month in history has come. While the war
 *  burns and the battle waits, the bond waits with it: no wedding at the Armenian court before Carrhae. */
export function beatCame(s: GameState, b: BondDef): boolean {
  if (!b.after) return true;
  if (s.sflags[`hwc_${b.after.war}_${b.after.chapter}`] !== undefined) return true;
  if (s.world.wars.some((w) => w.hist === b.after!.war)) return false;
  const ch = beatOf(b);
  return ch?.year === undefined || s.year * 12 + s.month >= ch.year * 12 + (ch.month ?? 0);
}

/** A bond made after a battle is this game's news (its line is told when it comes): the battle's war broke out in
 *  this game, or the battle's year is now. Otherwise it was made before the game began, and simply holds. */
function newsNow(s: GameState, b: BondDef): boolean {
  if (!b.after) return b.from === s.year;
  const began = s.sflags[`hw_${b.after.war}`];
  return (began !== undefined && began !== 'missed') || s.year === beatOf(b)?.year;
}

/** A bond holds now: inside its years, and both its powers stand; one made after a battle (`after`) only once that
 *  battle has come, and where its coming is this game's news, once its line has been told (foreignBondsMonthly, in
 *  turn after engine/fidesRegum.ts, so no court chooses by it before the line). */
export function bondInForce(s: GameState, b: BondDef): boolean {
  if (!open(s, b)) return false;
  if (!b.after || s.flags[`fbOn_${b.id}`] !== undefined) return true;
  return beatCame(s, b) && !newsNow(s, b);
}

/** The bonds in force for a power this year (for the World tab and the map). */
export function bondsOf(s: GameState, id: string): BondDef[] {
  return BONDS.filter((b) => (b.a === id || b.b === id) && bondInForce(s, b));
}

/** Two powers are bound to each other this year, in either order. */
export function bonded(s: GameState, a: string, b: string): boolean {
  return bondsOf(s, a).some((x) => partnerOf(x, a) === b);
}

/** For the people's card: "Kin to the court of Sinope: Tigranes married Cleopatra, Mithridates' daughter (Justin 38.3)";
 *  a contact that binds nothing reads "In touch with Parthia: …". The court is named by its seat in the year given
 *  (Tigranocerta in Tigranes' years of empire: data/powers.ts seatIn), else by its capital. */
export function bondCard(b: BondDef, id: string, year?: number): string {
  const o = POWER_DEFS[partnerOf(b, id)];
  const to = o.kind === 'tribes' ? o.people : o.name;
  const head = b.binds === 'none' ? `In touch with ${to}` : b.kind === 'kin' ? `Kin to the court of ${(year === undefined ? o.capital : seatIn(o, year)).name}` : `Sworn allies of ${to}`;
  return `${head}: ${b.card} (${b.source.split(';')[0].trim()}).`;
}

// —— beside a partner in its war with a third power ——

const allyKey = (w: ForeignWar, side: string): string => `fbAlly_${w.id}_${side}`;

/** The partner fighting beside a side of a war, while its bond still holds and both stand. */
export function allyIn(s: GameState, w: ForeignWar, side: string): string | undefined {
  const v = s.sflags?.[allyKey(w, side)];
  if (!v) return undefined;
  const [p, started] = v.split('|');
  if (Number(started) !== w.started) return undefined; // left over from an earlier war over the same quarrel
  return bonded(s, side, p) ? p : undefined;
}

/** The might a partner adds to a side's in a year's fighting (0 without one). */
export function allyMight(s: GameState, w: ForeignWar, side: string): number {
  const p = allyIn(s, w, side);
  return p ? Math.round(JOIN_SHARE * (foreignView(s, p)?.might ?? 0)) : 0;
}

/** The power is fighting a war beyond the frontier: as one of its two sides, or beside one of them. */
export function fighting(s: GameState, id: string): boolean {
  return (s.foreignWars ?? []).some((w) => w.by === id || w.on === id || allyIn(s, w, w.by) === id || allyIn(s, w, w.on) === id);
}

/** A war has ended: its partners go home. */
export function clearAllies(s: GameState, w: ForeignWar): void {
  if (!s.sflags) return;
  delete s.sflags[allyKey(w, w.by)];
  delete s.sflags[allyKey(w, w.on)];
}

/** For the war's lines (foreignWars.ts): ", with the Armenians beside them" after the line on who has the better of it,
 *  or ", though the Armenians fight beside the men of Pontus" when that side is not ahead; nothing without a partner. */
export function allyNote(s: GameState, w: ForeignWar): string {
  const by = allyIn(s, w, w.by), on = allyIn(s, w, w.on);
  if (by && on) return `; ${people(by)} fight beside ${people(w.by)}, and ${people(on)} beside ${people(w.on)}`;
  const side = by ? w.by : on ? w.on : undefined;
  const p = by ?? on;
  if (!side || !p) return '';
  const ahead = (w.score > 0 && side === w.by) || (w.score < 0 && side === w.on);
  return ahead ? `, with ${people(p)} beside them` : `, though ${people(p)} fight beside ${people(side)}`;
}

/** January, before a war's year of fighting: a partner of the losing side may come in beside it (JOIN_CHANCE), unless it
 *  is fighting a war of its own, is bound to the enemy as well, or is at war with Rome (Rome's war comes first, Round
 *  427: no side at war with Rome is joined either, for that war is given up this January). One partner at most beside
 *  each side; a bond that binds nothing (a gift) brings no one, and an ally who sends men comes only to the other's war. */
export function joinWar(s: GameState, w: ForeignWar): void {
  const side = w.score < 0 ? w.by : w.score > 0 ? w.on : undefined;
  const r = RIV[w.id];
  if (!side || !r || s.year >= r.to || allyIn(s, w, side)) return; // a war in its quarrel's last year ends this January
  const foe = side === w.by ? w.on : w.by;
  if (atWarWithRome(s, side) || atWarWithRome(s, foe)) return;
  for (const b of bondsOf(s, side)) {
    const p = partnerOf(b, side);
    // a contact binds nothing, and an ally who sends men sends them one way (Round 436: data/alliances.ts `binds`)
    if (b.binds === 'none' || (b.binds === 'men' && b.comes !== p)) continue;
    if (p === foe || bonded(s, p, foe) || fighting(s, p) || atWarWithRome(s, p)) continue;
    if (!chance(s, JOIN_CHANCE)) continue;
    s.sflags[allyKey(w, side)] = `${p}|${w.started}`;
    log(s, `${cap(people(p))} come into the war over ${r.over} beside ${people(side)}: ${tie(b)}.`, 'world');
    return;
  }
}

/** January (foreignWars.ts, before the year's fighting): a partner fighting beside a side goes home if Rome is at war
 *  with it now, with a line; Rome's war comes first (Round 427). */
export function recallAllies(s: GameState, w: ForeignWar): void {
  const r = RIV[w.id];
  for (const side of [w.by, w.on]) {
    const p = allyIn(s, w, side);
    if (!p || !atWarWithRome(s, p)) continue;
    delete s.sflags[allyKey(w, side)];
    log(s, `${cap(people(p))} go home from the war over ${r?.over ?? 'old quarrels'}: Rome's war is upon them, and ${people(side)} fight on alone.`, 'world');
  }
}

// —— a partner of Rome's enemy ——

/** Change a power's attitude to Rome; the line that tells it, with the change that really happened. */
function cool(s: GameState, id: string, d: number): string {
  const f = foreignOf(s, id);
  const before = f.attitude;
  f.attitude = clamp(Math.round(before - d), -100, 100);
  const real = before - f.attitude;
  return real === 0 ? `${poss(name(id))} attitude to Rome can fall no lower` : `${poss(name(id))} attitude to Rome −${real}`;
}

const coolKey = (b: BondDef, id: string): string => `fbCool_${b.id}_${id}`;

/** Rome at war with one partner (p): the other (q) turns cold once for the war, and in January may send men. */
function romeAtWar(s: GameState, b: BondDef, on: boolean, p: string, q: string, january: boolean): void {
  const key = coolKey(b, q);
  if (!atWarWithRome(s, p)) { if (s.flags[key] !== undefined) delete s.flags[key]; return; }
  if (!on || atWarWithRome(s, q)) return;
  // only a bond that binds the partner to fight or to send men moves it (data/alliances.ts `binds`, Round 436): a pact
  // against others, or a bare contact such as Decebalus' gift to Pacorus, does not turn it from Rome
  if (!movesAgainstRome(b, q)) return;
  // a partner that has chosen to keep faith with Rome or to sit still in this war (engine/fidesRegum.ts) neither turns
  // away Rome's traders nor sends men: its choice was told with its line; one that went over is at war with Rome itself
  const w = warAgainst(s, p);
  const chose = w ? s.sflags[choiceKey(w.id, q)] : undefined;
  if (chose === 'keep' || chose === 'still') return;
  if (s.flags[key] === undefined) {
    s.flags[key] = s.year;
    log(s, `${cap(people(q))} turn away Roman traders and envoys: Rome is at war with ${who(s, p)}, and ${tie(b)}. ${cap(cool(s, q, COOL))}.`, 'world');
    return;
  }
  // men come only from the year history dates the partner's coming in (Tigranes, 70 BC), and never from a power the war
  // names among its dated allies (data/histwars.ts `allies`): that one enters on its day, with its own line
  if (!january || !bindsAgainstRome(b, q, s.year) || (w?.hist && HIST_BY_ID[w.hist]?.allies?.some((a) => a.power === q)) || !chance(s, SEND_CHANCE)) return;
  const line = Math.abs(s.year) % 2 === 0
    ? `${cap(who(s, q))} ${verb(s, q, 'sends', 'send')} men to fight beside ${who(s, p)} against Rome.`
    : `Word comes from beyond the frontier that ${who(s, q)} ${verb(s, q, 'has', 'have')} sent men to ${who(s, p)}, to fight against Rome.`;
  log(s, `${line} ${cap(cool(s, q, SEND_ATT))}.`, 'world');
}

/** Each month (from foreignWars.ts, before January's wars): a bond whose first year this is comes into force with its
 *  line, once (one made after a battle, in the month the battle has come: data/alliances.ts `after`); and the partners
 *  of Rome's enemies turn cold, and in January may send men. */
export function foreignBondsMonthly(s: GameState): void {
  if (s.gameOver) return;
  const january = s.month === 0 && s.flags.fbYear !== s.year;
  if (january) s.flags.fbYear = s.year;
  for (const b of BONDS) {
    const comes = b.after ? open(s, b) && beatCame(s, b) && newsNow(s, b) : bondInForce(s, b) && b.from === s.year;
    if (comes && s.flags[`fbOn_${b.id}`] === undefined) {
      s.flags[`fbOn_${b.id}`] = s.year;
      // told as it is once Rome knows both courts; as Rome heard it, or not at all, before that (R461)
      const told = knownToRome(s, b.a) && knownToRome(s, b.b) ? b.plan ?? b.how : b.rumour;
      if (!b.news && told) log(s, told, 'world');
    }
    const on = bondInForce(s, b);
    romeAtWar(s, b, on, b.a, b.b, january);
    romeAtWar(s, b, on, b.b, b.a, january);
  }
}
