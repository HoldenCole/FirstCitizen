// What a man always answers the same way, his household learns to answer for him (R558). A small scene that comes round
// again and again, and that he has twice answered alike, is dealt with as he would have dealt with it, and told in the
// day-book; every few times it is still brought to him, and a different answer breaks the habit. Only scenes with little
// at stake are ever dealt with so. The player sets it in Settings ("Things you always answer alike", sceneRules.ts).
import type { GameState, PendingEvent } from './types';
import { answered, EVENTS, resolveEvent } from './events';
import { sceneNums } from './sceneRules';
import { player } from './util';

/** The scenes a household can answer for its master. */
export const HABIT_SCENES = new Set([
  'christian_easter', 'fest_saturnalia', 'fest_lupercalia', 'fest_parentalia',
  'omen', 'ripa_toll', 'ripa_market', 'ripa_feast', 'ripa_grievance', 'imperial_vows', 'robigalia', 'compitalia', 'caristia', 'october_horse', 'fest_megalesia',
]);

/** The feasts of the year (R711): once he has kept one, the next are a line in the day-book, so many times over, unless there
 *  is something in it for him this year (a new grave at the Parentalia, games that he is giving). */
const FEASTS: Record<string, number> = { christian_easter: 9, fest_saturnalia: 2, fest_lupercalia: 2, fest_parentalia: 2, fest_megalesia: 2, robigalia: 2, october_horse: 2 };
const stirs = (s: GameState, pe: PendingEvent): boolean => !!pe.ctx.dead || (pe.eventId === 'fest_megalesia' && !!player(s).currentOffice);

// one number a scene: the answer × 1000, the times running × 10 (to 99), and how often it has been dealt with since he was last asked
const key = (id: string) => `hab_${id}`;
const read = (s: GameState, id: string) => { const v = s.flags[key(id)]; return v === undefined ? undefined : { opt: Math.floor(v / 1000), run: Math.floor((v % 1000) / 10), told: v % 10 }; };
const write = (s: GameState, id: string, opt: number, run: number, told: number) => { s.flags[key(id)] = opt * 1000 + Math.min(99, run) * 10 + Math.min(9, told); };

/** He has answered: the same as last time, or not. */
export function noteAnswer(s: GameState, id: string, opt: number): void {
  if (!HABIT_SCENES.has(id) || !s.people[s.playerId]?.alive) return;
  const h = read(s, id);
  write(s, id, opt, h?.opt === opt ? h.run + 1 : 1, 0);
}

/** The answer his household would give to this scene now, or undefined if it must be brought to him. */
export function habitOf(s: GameState, pe: PendingEvent): number | undefined {
  if (!HABIT_SCENES.has(pe.eventId) || pe.ctx.chosen) return undefined;
  const h = read(s, pe.eventId), n = sceneNums(s, 'habits');
  const feast = FEASTS[pe.eventId] !== undefined && n.run < Infinity;
  if (feast && stirs(s, pe)) return undefined;
  if (!h || h.run < (feast ? 1 : n.run) || h.told >= (feast ? Math.max(n.fold, FEASTS[pe.eventId]) : n.fold)) return undefined;
  const o = EVENTS[pe.eventId]?.options[h.opt];
  return !o || o.hidden?.(s, pe.ctx) || o.blocked?.(s, pe.ctx) ? undefined : h.opt;
}

/** At the turn of the month: what the household can answer is answered, and written down. */
export function runHabits(s: GameState): void {
  if (s.gameOver || !player(s).alive) return;
  for (const pe of [...s.pending]) {
    const opt = habitOf(s, pe), at = s.pending.indexOf(pe);
    if (opt === undefined || at < 0) continue;
    const h = read(s, pe.eventId)!, title = EVENTS[pe.eventId].title(s, pe.ctx);
    s.pending.splice(at, 1);
    s.pending.unshift(pe);
    resolveEvent(s, opt);
    if (s.pending[0] === pe) s.pending.shift(); // no longer so: nobody need be asked
    write(s, pe.eventId, h.opt, h.run, h.told + 1);
    const line = [...s.log].reverse().find((l) => l.text.startsWith(`${title}: `));
    if (line) line.text = `${title}, ${FEASTS[pe.eventId] !== undefined && h.run < 2 ? 'kept as you kept it last' : 'as you always answer it'}: ${line.text.slice(title.length + 2)}`;
  }
}
answered.push(noteAnswer);
