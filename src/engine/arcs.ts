// Arcs: the age's crises as stories in stages. Each stage comes on history's date: the player who is
// there is asked to take a side; the player who is not hears of it. Where he stood is remembered.
import { DAY_OF, tellDay } from './dayTell';
import type { ArcState, GameState, Person } from './types';
import { addYears, age, log, player, shortName, yearLabel } from './util';
import { exileTerm, inExileCamp, postedAway, quitService, settleExile } from './exsiliumState';
import { triumviriAwait } from './triumviri';
import { onIdesRoad } from './timeline';

export interface ArcStage {
  /** the year and month the scene is seen */
  year: number;
  month: number;
  /** the event to show (or a function choosing one) */
  eventId: string | ((s: GameState) => string);
  /** is the player there, and old enough to take part? */
  present: (s: GameState) => boolean;
  /** what the player hears instead (a log line), and the stance recorded for it, if any */
  absent: (s: GameState) => string;
  absentStance?: (s: GameState) => string | undefined;
  /** waits past its date until this holds (e.g. a battle has been fought) */
  ready?: (s: GameState) => boolean;
  /** it falls in the same few days as the stage before it, and is put out with it */
  sameDays?: boolean;
  /** history's own side of the stage, whatever the player did */
  after?: (s: GameState) => void;
}

export interface ArcDef {
  id: string;
  title: string;
  /** may the arc begin, on its first stage's date? */
  start: (s: GameState) => boolean;
  stages: ArcStage[];
  /** famous men (hist keys) whose deaths the arc tells, so ordinary mortality leaves them alone */
  scripted?: string[];
}

export const ARCS: Record<string, ArcDef> = {};

export function arcState(s: GameState, id: string): ArcState | undefined {
  return s.arcs?.[id];
}

/** Will one of the age's crises reach a stage within this many months (an arc under way, or one whose first stage is
 *  due and may begin)? An errand that takes a man out of Rome waits until it has passed. */
export function arcSoon(s: GameState, months: number): boolean {
  const nowOrd = s.year * 12 + s.month;
  for (const def of Object.values(ARCS)) {
    const st = s.arcs?.[def.id];
    if (st?.done) continue;
    const stage = st ? def.stages[st.stage] : def.stages[0];
    if (!stage || (!st && !def.start(s))) continue;
    const gap = stage.year * 12 + stage.month - nowOrd;
    if (gap >= 0 && gap <= months) return true;
  }
  return false;
}

/** The month after this one: an event pushed now is seen then. */
function nextMonth(s: GameState): [number, number] {
  return s.month === 11 ? [addYears(s.year, 1), 0] : [s.year, s.month + 1];
}
const ord = (y: number, m: number) => y * 12 + m;

/** In Rome, with no service that keeps him elsewhere. A post of Caesar's in the city itself does not: his lictor, the
 *  water commissioner and the prefect of the watch are at home (R570). */
export const homeNow = (s: GameState): boolean => s.player.inRome && !postedAway(s) && !player(s).exiled && !onIdesRoad(s);
/** An adult in Rome, free to act: the usual test for being there. */
export function inTheCity(s: GameState): boolean {
  const pc = player(s);
  return pc.alive && age(s, pc) >= 16 && homeNow(s);
}

/** Called each month before the calendar turns. */
export function arcsMonthly(s: GameState): void {
  if (s.gameOver) return;
  const [ny, nm] = nextMonth(s);
  for (const def of Object.values(ARCS)) for (let more = true; more;) {
    more = false;
    let st = s.arcs?.[def.id];
    if (!st) {
      const first = def.stages[0];
      if (first.year !== ny || first.month !== nm || !def.start(s)) continue;
      st = { stage: 0, tally: 0, stances: [] };
      (s.arcs ??= {})[def.id] = st;
    }
    if (st.done) continue;
    // the next stage waits until the player has answered the last one: its scene may depend on his answer
    if (st.waiting && s.pending.some((e) => e.eventId === st!.waiting)) continue;
    delete st.waiting;
    const stage = def.stages[st.stage];
    if (!stage || ord(ny, nm) < ord(stage.year, stage.month)) continue;
    if (stage.ready && !stage.ready(s)) continue;
    st.stage++;
    if (stage.present(s)) {
      const eventId = typeof stage.eventId === 'string' ? stage.eventId : stage.eventId(s);
      // a stage that waited for the event it tells is headed with the month of that event (engine/sceneDate.ts)
      s.pending.push({ eventId, ctx: {}, ...(stage.ready && ord(stage.year, stage.month) <= ord(s.year, s.month) ? { at: [s.year, s.month] as [number, number] } : {}) });
      st.waiting = eventId;
    }
    else {
      // a man kept from the scene may still be in Rome (ill, or in office): it is no news from Rome to him
      const home = homeNow(s);
      const told = DAY_OF[typeof stage.eventId === 'string' ? stage.eventId : stage.eventId(s)];
      if (told) tellDay(s, told); // a boy sees it, a man abroad reads of it from one who was there; the day-book has the bare news
      const line = home ? stage.absent(s).replace(/^News from Rome: ([a-z])?/, (_m, a?: string) => (a ?? '').toUpperCase()) : stage.absent(s);
      // dated on the stage's own month (the hook runs the month before), so "the Nones of December" is not filed in November
      if (line) { s.log.push({ year: ny, month: nm, text: line, kind: 'politics' }); if (s.log.length > 600) s.log.splice(0, s.log.length - 600); }
      const stance = stage.absentStance?.(s);
      if (stance) recordStance(s, st, stance);
    }
    stage.after?.(s);
    if (st.stage >= def.stages.length) st.done = true;
    else if (def.stages[st.stage].sameDays) { more = true; delete st.waiting; } // two scenes of the same few days
  }
}

function recordStance(s: GameState, st: ArcState, stance: string, side = 0): void {
  const line = `${stance}, ${yearLabel(s.year)}`;
  st.sides = [...st.stances.map((_, i) => st.sides?.[i] ?? 0), side];
  st.stances.push(line);
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${player(s).praenomen} ${/^(Away|In|A boy)\b/.test(stance) ? 'was ' : ''}${stance.charAt(0).toLowerCase()}${stance.slice(1)}.`);
}

/** Take a side in an arc: d below 0 is the Senate's side, above 0 the reformers'. Returns '' (for fx.join). */
export function takeSide(s: GameState, arcId: string, d: number, stance?: string): string {
  const st = (s.arcs ??= {})[arcId] ??= { stage: 0, tally: 0, stances: [] };
  st.tally += d;
  if (stance) recordStance(s, st, stance, d);
  return '';
}

/** Is this famous man's death told by an arc that is under way? */
export function arcScripted(s: GameState, hist: string | undefined): boolean {
  if (triumviriAwait(s, hist)) return true; // Brutus and Antony, whose ends engine/triumviri.ts tells
  if (!hist || !s.arcs) return false;
  return Object.values(ARCS).some((a) => a.scripted?.includes(hist) && s.arcs![a.id] && !s.arcs![a.id].done);
}

/** Is this famous man still needed by an arc that has not yet run its course (started or not)? Chance, as
 *  opposed to the player, should not exile him before his story is told. */
export function arcAwaits(s: GameState, hist: string | undefined): boolean {
  if (!hist) return false;
  if (triumviriAwait(s, hist)) return true;
  const now = ord(s.year, s.month);
  return Object.values(ARCS).some((a) => {
    if (!a.scripted?.includes(hist) || s.arcs?.[a.id]?.done) return false;
    const last = a.stages[a.stages.length - 1];
    return now <= ord(last.year, last.month);
  });
}

/** Every stance the player has taken, oldest first. */
export function allStances(s: GameState): string[] {
  return Object.values(s.arcs ?? {}).flatMap((a) => a.stances);
}

// ————————————————— Helpers for writing arcs —————————————————

/** A famous man (by his hist key), alive and not of the player's own house. */
export function living(s: GameState, key: string): Person | undefined {
  return Object.values(s.people).find((p) => p.alive && !p.exiled && p.hist === key && !s.families[p.familyId]?.isPlayer); // an exile is not in Rome to play his part
}

/** His short name, or a fallback if he is dead or is the player's kin. */
export function nameOf(s: GameState, key: string, fallback: string): string {
  const p = living(s, key);
  return p ? shortName(p) : fallback;
}

/** Where the player was, for an "away" stance. */
export function whereAway(s: GameState): string {
  const pc = player(s);
  if (age(s, pc) < 16) return 'A boy';
  if (s.player.soldier) return 'In the ranks, far from Rome';
  if (s.player.staffPost || s.player.command) return 'Away in the provinces';
  if (inExileCamp(s)) return 'Away with the army';
  if (pc.exiled) return 'In exile';
  return 'Away from Rome';
}

/** An adult, alive, not in exile: may be reached by the consequences of what he did, wherever he is. */
export function reachable(s: GameState): boolean {
  const pc = player(s);
  return pc.alive && age(s, pc) >= 16 && !pc.exiled;
}

/** Leave Rome of your own will for some years (not a court's exile: no fine). He leaves whatever service he is in
 *  (exsiliumState.ts quitService: a command, a governor's staff, a post, the ranks, a board), his candidacy (a
 *  candidate canvassed in person) and the office of a military tribune, which is served with the army; a magistrate
 *  of the city keeps his office, as Brutus and Cassius left Rome as praetors in 44 BC with the Senate's leave (Cicero,
 *  Philippics 2.31). The scenes that call this write their own lines, so what he gives up goes to the log, and is
 *  returned. A man already condemned stays condemned; the longer term holds. `at`: where the scene says that he went (a
 *  seat's id, or "town:<name>"); absent, he goes where he pleases. */
export function withdraw(s: GameState, years: number, at?: string): string {
  const pc = player(s);
  const parts: string[] = [];
  if (pc.currentOffice === 'military_tribune') {
    pc.currentOffice = undefined;
    for (const [o, ids] of Object.entries(s.magistrates)) s.magistrates[o] = ids.filter((id) => id !== pc.id);
    parts.push('You give up your place as military tribune.');
  }
  const served = quitService(s);
  if (served) parts.push(served);
  if (s.player.candidacy) { s.player.candidacy = undefined; parts.push('Your candidacy lapses: a candidate must canvass in person.'); }
  const condemned = !!pc.exiled && !s.flags.withdrawn;
  const term0 = pc.exiled ? exileTerm(s) : undefined;
  const term = addYears(s.year, years);
  pc.exiled = true;
  s.player.inRome = false;
  if (term0 === undefined || term > term0) s.flags.exileUntil = term;
  if (!condemned) {
    s.flags.withdrawn = 1; // not condemned: the homecoming is a quiet one (events.ts exile_ends)
    delete s.sflags.exsAt; // he goes where he pleases: no place of sentence
    delete s.sflags.exsBy;
    if (at) settleExile(s, at);
  }
  const line = parts.join(' ');
  if (line) log(s, line, 'info');
  return line;
}
