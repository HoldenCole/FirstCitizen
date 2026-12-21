// The state of the player's life abroad that other modules must touch without the scenes: what an embassy in hand
// keeps, what dies with the man when his heir takes the house, and the exile he is in. Registers no events, so that
// engine/family.ts (which must not import a module that registers events) can call it; the scenes are engine/abroad.ts.
import type { GameState } from './types';
import { POWER_DEFS, powerExists } from '../data/powers';
import { inheritedTie } from './tieAbroad';
import { freeToGo } from './exsiliumState';

/** The flags an embassy in hand keeps (cleared when it ends, or when the player dies). */
export const MISSION_FLAGS = ['abroadFrom', 'abroadImp', 'abroadAudienceAt', 'abroadReturnAt', 'abroadQueued', 'abroadDone', 'abroadWaited', 'abroadAtt', 'abroadYou', 'abroadDig'];

/** End the embassy in hand, whatever its state. */
export function clearMission(s: GameState): void {
  delete s.sflags.abroadMission;
  for (const k of MISSION_FLAGS) delete s.flags[k];
}

/** The player's present exile, keyed to its start: the month (year × 12 + month) in which the module that keeps the
 *  record `key` first saw him in exile. Its term is read from whichever record holds it (s.flags.exileUntil, set by the
 *  courts, a withdrawal or a flight; or the man's own exiledUntil): a recall that shortens the term is the same exile,
 *  a later term than the one last seen is a new sentence. Undefined, and the record cleared, when he is not in exile.
 *  Call it every month before any early return, so that the end of one exile is seen before the next begins. */
export function exileStart(s: GameState, key: string): number | undefined {
  const pc = s.people[s.playerId];
  const at = `${key}At`, to = `${key}To`;
  if (!pc?.exiled) { delete s.flags[at]; delete s.flags[to]; return undefined; }
  const term = pc.exiledUntil ?? s.flags.exileUntil;
  const seen = s.flags[to];
  if (s.flags[at] === undefined || (term !== undefined && seen !== undefined && term > seen)) s.flags[at] = s.year * 12 + s.month;
  if (term !== undefined) s.flags[to] = term;
  else delete s.flags[to];
  return s.flags[at];
}

/** One refuge in each exile: a guest-friend's house (hospitium.ts) or a friendly court abroad (abroad.ts), whichever
 *  is taken first. Open while no refuge waits in the queue and none was taken since this exile began (flags.refugeTaken:
 *  the exile's start, from exileStart under 'refugeExile'), and while he is free to go to it: not still in Rome's
 *  service, not relegated to an island, not a prisoner (exsiliumState.ts freeToGo, R449). Called from the monthly
 *  queues only: it keeps the exile's start in flags. */
export function refugeOpen(s: GameState): boolean {
  const ex = exileStart(s, 'refugeExile');
  return ex !== undefined && s.flags.refugeTaken !== ex && freeToGo(s) && !s.pending.some((p) => p.eventId === 'abroad_refuge' || p.eventId === 'hospitium_refuge');
}
/** Was a refuge taken in this exile? A pure read, for `valid`. */
export const refugeTaken = (s: GameState): boolean => s.flags.refugeTaken !== undefined && s.flags.refugeTaken === s.flags.refugeExileAt;
/** The exile takes a refuge: no second one is offered in it. */
export function takeRefuge(s: GameState): void {
  const ex = exileStart(s, 'refugeExile');
  if (ex !== undefined) s.flags.refugeTaken = ex;
}

// —— A refuge at a court abroad (R440): the house's record of it, and the flags its chapter keeps ——
/** How a refuge at a court ended: he went home, he would not go home when Rome recalled him (and died there), the court
 *  fell, or he died there before any recall. */
export type RefugeEnd = 'home' | 'stay' | 'fell' | 'died';
/** One refuge of the house at a court abroad: the power, the year he came, the year he left (absent while he is there,
 *  and in saves older than R440), the ruler who received him, and how it ended. */
export interface Refuge { id: string; from: number; to?: number; king?: string; how?: RefugeEnd }
const ENDS: RefugeEnd[] = ['home', 'stay', 'fell', 'died'];
/** The house's refuges abroad, oldest first, from sflags.refugeAt ("power:from:to:king:how", comma-separated, trailing
 *  parts left out; an older save keeps "power:from"). The record outlives the man: it is the house's deed. */
export function houseRefuges(s: GameState): Refuge[] {
  return (s.sflags.refugeAt ?? '').split(',').filter(Boolean).map((e) => {
    const [id, from, to, king, how] = e.split(':');
    const r: Refuge = { id, from: Number(from) };
    if (to) r.to = Number(to);
    if (king) r.king = king;
    if (how && (ENDS as string[]).includes(how)) r.how = how as RefugeEnd;
    return r;
  }).filter((r) => r.id && Number.isFinite(r.from));
}
/** Keep the house's refuges (the last six); a ruler's name loses any ':' or ',' that would break the record. */
export function writeRefuges(s: GameState, list: Refuge[]): void {
  const out = list.slice(-6).map((r) => [r.id, String(r.from), r.to !== undefined ? String(r.to) : '', (r.king ?? '').replace(/[:,]/g, ''), r.how ?? ''].join(':').replace(/:+$/, '')).join(',');
  if (out) s.sflags.refugeAt = out; else delete s.sflags.refugeAt;
}
/** What the chapter of a refuge keeps while the exile lives at the court (engine/abroad.ts): the court; when he came,
 *  when its next scene is due, the months between its scenes, the scenes done, whether the recall has been offered,
 *  refused (he stays) or taken (he goes home in January), and whether he came as a guest for a season of a short
 *  withdrawal rather than as an exile (R449). */
export const COURT_SFLAGS = ['refugeCourt'];
export const COURT_FLAGS = ['refugeFrom', 'refugeNext', 'refugeGap', 'refugeDone', 'refugeRecall', 'refugeStay', 'refugeHome', 'refugeVisit'];
/** The court abroad where the exile lives now, if any. A pure read. */
export const refugeCourt = (s: GameState): string | undefined => s.sflags.refugeCourt || undefined;
/** The refuge in hand ends: its last year and how it ended go into the house's record, and the chapter's flags go. */
export function closeRefuge(s: GameState, how?: RefugeEnd): void {
  const id = s.sflags.refugeCourt;
  if (id) {
    const list = houseRefuges(s);
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].id !== id || list[i].to !== undefined) continue;
      list[i].to = s.year;
      if (how) list[i].how = how;
      break;
    }
    writeRefuges(s, list);
  }
  for (const k of COURT_SFLAGS) delete s.sflags[k];
  for (const k of COURT_FLAGS) delete s.flags[k];
}

/** When the player dies and his heir takes the house: the letters he sent to kings, the wars that cost him his name at
 *  a court (engine/foreign.ts), the embassy in hand and the refuge die with him. The courts remember the son at half his
 *  father's regard; a guest-friend abroad passes to the heir, as hospitium passed from father to son, and writes to him
 *  (the flags engine/memoria.ts reads to queue the letters). Called by engine/family.ts on succession; it touches
 *  nothing else. */
/** How strongly a court must have felt about the dead head of the house, one way or the other, for its answer to his
 *  funeral to be written down (engine/luctusGentium.ts, R516). */
export const LUCTUS_FELT = 40;

export function abroadSuccession(s: GameState, dead?: { id: string; rank: number }): void {
  // a man who died at a court abroad: the house's record keeps the year, and whether he had refused Rome's recall
  if (s.sflags.refugeCourt) closeRefuge(s, s.flags.refugeStay ? 'stay' : 'died');
  for (const k of Object.keys(s.flags)) if (k.startsWith('abroadLetter_')) delete s.flags[k];
  for (const k of Object.keys(s.sflags)) if (k.startsWith('fwy_')) delete s.sflags[k];
  clearMission(s);
  delete s.flags.abroadRefuge;
  delete s.flags.abroadExileAt;
  delete s.flags.abroadExileTo;
  // the guest-friends abroad still standing write to the heir in his first months (engine/memoria.ts queues the
  // letters from sflags.memHeir = "pid:regard lost,…"): the house's inherited tie first, at most two; the dead man is
  // the head of the house memoria last saw (sflags.memHead), else the heir's father
  const tie = inheritedTie(s)?.power;
  const friends = Object.entries(s.foreign ?? {})
    .filter(([id, f]) => !!f.friend && !f.gone && !!POWER_DEFS[id] && powerExists(POWER_DEFS[id], s.year))
    .map(([id]) => id)
    .sort((a, b) => Number(b === tie) - Number(a === tie))
    .slice(0, 2);
  const before = Object.fromEntries(friends.map((id) => [id, s.foreign![id].you ?? 0]));
  // R516: the courts that loved or hated the dead man, before the halving below, for the world's answer to his funeral
  // (engine/luctusGentium.ts reads and clears sflags.luctusGentium = "deadId|month|rank|pid:regard,…")
  const felt = Object.entries(s.foreign ?? {})
    .filter(([id, f]) => !f.gone && Math.abs(f.you ?? 0) >= LUCTUS_FELT && !!POWER_DEFS[id] && powerExists(POWER_DEFS[id], s.year))
    .map(([id, f]) => `${id}:${f.you}`);
  if (dead && felt.length) s.sflags.luctusGentium = `${dead.id}|${s.stats.monthsPlayed}|${dead.rank}|${felt.join(',')}`;
  else delete s.sflags.luctusGentium;
  for (const f of Object.values(s.foreign ?? {})) if (f.you !== undefined) f.you = Math.round(f.you / 2);
  delete s.sflags.memHeir; delete s.flags.memHeirAt; delete s.flags.memHeirNext; delete s.sflags.memHeirOf;
  if (friends.length) {
    s.sflags.memHeir = friends.map((id) => `${id}:${Math.max(0, before[id] - (s.foreign![id].you ?? 0))}`).join(',');
    s.flags.memHeirAt = s.stats.monthsPlayed;
    const dead = s.sflags.memHead && s.sflags.memHead !== s.playerId ? s.sflags.memHead : s.people[s.playerId]?.fatherId;
    if (dead) s.sflags.memHeirOf = dead;
  }
}
