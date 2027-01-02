// A standing focus: the routine of a season, run for you. Whatever actions you leave unused at the
// end of a month go to your focus (the courts, your clients, your studies…), exactly as if you had
// clicked them, so the numbers are the same and the clicks are kept for real choices.
import { onThrone } from './whoNow';
import { hasFreedmen } from './house';
import type { GameState } from './types';
import { ACTIONS, actionBlocked, actionShown, courtsCost, performAction } from './actions';
import { apOf } from './puncta';
import { byRoutine } from './vocatioState';
import { log } from './util';
import { isWard } from './childState';
import { tiredWhy } from './valetudoState';

export interface FocusDef {
  id: string;
  name: string;
  desc: string;
  /** actions tried in order; the first open one (needing no choice of target) is taken */
  actions: string[];
  /** the days of a boy, and of nobody else (engine/vicus.ts, R886) */
  boy?: true;
}

export const FOCI: FocusDef[] = [
  { id: 'courts', name: 'The courts', desc: 'Plead cases: fees, clients and a name in the Forum.', actions: ['plead_case', 'take_work'] },
  { id: 'clients', name: 'Your clients', desc: 'Take on clients: they greet you each morning, and vote as you ask.', actions: ['patronage'] },
  { id: 'calling', name: 'Your calling', desc: 'Work at your trade or profession.', actions: ['take_work', 'practise_calling'] },
  { id: 'study', name: 'Study', desc: 'Your course if you have one; otherwise rhetoric, then philosophy.', actions: ['attend_course', 'study_rhetoric', 'study_philosophy'] },
  { id: 'arms', name: 'Arms', desc: 'Train at arms: sword, javelin and horse, in Rome or in camp.', actions: ['train_arms'] },
  { id: 'forum', name: 'The Forum', desc: 'Speak from the Rostra. Wins popularity, if it goes well.', actions: ['speech_rostra'] },
  { id: 'estates', name: 'Your estates', desc: 'Manage your affairs, and rest when you need it.', actions: ['manage_estates', 'rest'] },
  { id: 'duty', name: 'Your duty', desc: 'The work of whatever post you hold: a board, the province, the treasury, the courts, the legions.', actions: ['govern', 'court_provincials', 'board_mint', 'board_watch', 'board_freedom', 'board_streets', 'audit_treasury', 'quaestor_grain', 'grain_supply', 'hold_court', 'serve_legions', 'manage_estates'] },
  { id: 'boy_school', boy: true, name: 'School', desc: 'Your lessons, one course after another; then your father\'s books and the Forum.', actions: ['attend_course', 'child_library', 'child_forum'] },
  { id: 'boy_campus', boy: true, name: 'The Campus', desc: 'Riding, running, the river and the wooden sword.', actions: ['child_campus'] },
  { id: 'boy_city', boy: true, name: 'The city', desc: 'Loose in the streets: sharp wits, a few coins, a few bruises.', actions: ['solus_work', 'child_mischief', 'child_forum'] },
  { id: 'boy_home', boy: true, name: 'Home', desc: 'Your mother, the shrine and the accounts; and sleep.', actions: ['child_accounts', 'child_mother', 'child_shrine', 'rest'] },
];
/** What there is to choose from, at his age. */
export const fociOf = (s: GameState): FocusDef[] => FOCI.filter((f) => !!f.boy === isWard(s));
/** The line of a focus as its age has it: the Forum's is the words of its own action, once the people have no assemblies
 *  to be spoken to (data/periodWords.ts). */
export const focusDesc = (s: GameState, f: FocusDef): string => (f.id === 'forum' ? ACTIONS.find((a) => a.id === 'speech_rostra')?.descNow?.(s) ?? f.desc : f.desc);
export const FOCUS_BY_ID: Record<string, FocusDef> = Object.fromEntries(FOCI.map((f) => [f.id, f]));

const open = (s: GameState, id: string) => { const a = ACTIONS.find((x) => x.id === id); return !!a && !a.arg && actionShown(s, a) && !actionBlocked(s, a); };

/** Why the routine rests this month instead of working (stress high or health low, engine/valetudoState.ts), or undefined. */
export const focusPaused = (s: GameState): string | undefined => tiredWhy(s);

/** The action the focus would take now, if any. Rest is taken only when stress or health call for it; and when they
 * call for it loudly (focusPaused) the routine rests or does nothing, instead of grinding on (R528). */
export function focusAction(s: GameState, focusId: string): string | undefined {
  const f = FOCUS_BY_ID[focusId];
  if (!f || (f.boy && !isWard(s))) return undefined;
  if (focusPaused(s)) return open(s, 'rest') ? 'rest' : undefined;
  for (const id of f.actions) {
    const a = ACTIONS.find((x) => x.id === id);
    if (!a || a.arg || !actionShown(s, a) || actionBlocked(s, a)) continue;
    if (id === 'rest' && s.player.stress < 40) continue;
    return id;
  }
  return undefined;
}

/** Spend the month's unused actions on the focus. Returns how many it took. */
export function runFocus(s: GameState): number {
  const id = s.player.focus;
  if (!id || s.gameOver || s.pending.length) return 0;
  let n = 0;
  const keep = s.player.reserve ?? 0; // what he puts by is not for the routine (R888)
  const why = focusPaused(s);
  if (why && s.player.actionsLeft > keep) {
    const name = FOCUS_BY_ID[id]?.name.replace(/^The /, 'the ').replace(/^Your /, 'your ') ?? 'your routine';
    log(s, `Your household will not let ${name} have the month: ${why}. ${focusAction(s, id) ? 'You go to the country to rest instead.' : 'Your action points are kept.'}`, 'info');
  }
  // a routine that loses as often as it wins eats a man's name: say so once a year, before it does
  if (!why && s.player.actionsLeft > keep && id === 'courts' && !onThrone(s) && !s.player.soldier && courtsCost(s) && s.flags.courtsWarn !== s.year) {
    s.flags.courtsWarn = s.year;
    log(s, `${hasFreedmen(s) ? 'Your freedman, who keeps the list, says' : 'The clerk of the court, who keeps the list, says'} you lose too many cases: each defeat costs dignitas and stress, and at these odds the courts take more than they give. Study rhetoric for a season, or set another routine.`, 'info');
  }
  for (let guard = 0; guard < 6 && s.player.actionsLeft > keep; guard++) {
    // a month begun worn out is a month of rest, all of it: the routine does not go back to the courts at the first relief
    const act = why ? (open(s, 'rest') ? 'rest' : undefined) : focusAction(s, id);
    if (!act) break;
    const before = s.player.actionsLeft, a = ACTIONS.find((x) => x.id === act)!;
    if (before - apOf(s, a) < keep) break;
    byRoutine(() => performAction(s, act));
    if (s.player.actionsLeft >= before) break;
    n++;
    if (s.pending.length) break;
  }
  return n;
}
