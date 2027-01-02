// What he always does (R895). Any action of the month can be set to do itself whenever it is open: lessons, the trade, the
// patron's hall in the morning. The list is his own and in his order; it runs as the month begins, before anything he chooses
// himself, and it takes its points and its money as if he had pressed it. It never does what cannot be undone, and it rests
// when he is worn out, as his routine does (focus.ts). s.player.mos; an heir begins with none.
import { ACTIONS, actionBlocked, actionName, actionShown, performAction, type ActionDef } from './actions';
import { apOf } from './puncta';
import type { GameState } from './types';
import { player } from './util';
import { tiredWhy } from './valetudoState';
import { onStreet } from './vicusState';
import { byRoutine } from './vocatioState';

export interface Mos { who: string; list: { id: string; arg?: string }[]; /** what it did as this month began */ did?: string[] }
/** What is done once, or ends something, or is a great matter of a life: a man does it himself or not at all. */
const ONCE = new Set(`firm_found side_begin leave_school sell_familia choose_ambition home_town free_servant lib_redime lib_monumentum enlist_ranks legion_volunteer take_calling enrol_course mala_hide mala_bury
  tirocinium contubernium borrow great_work raise_temple endow_building proscribe appoint_guard_captain groom_heir purple_bid lay_down_command give_battle campaign_storm campaign_siege campaign_march
  bellum_indicere censor_princeps consul_levy dictator_edict mercator_go institor_send abroad_season pilgrimage exs_recall_letter petition_post seek_staff_post seek_command_senate seek_command_people
  seek_board seek_priesthood join_cult praetura_ask tres_ask seek_prorogation propose_law carry_bill prosecute write_memoirs sell_partes tent_home exul_ask lead_column imperial_tour imperial_forum
  household_style near_promise near_peace feud_terms vestal_intercede buy_servant senex_tradit senex_ordinat court_legacy church_defensor plead_church puer_council`.split(/\s+/));
/** In place of a choice: whatever is open, each in its turn. */
export const TURNS = '*';
export const mayAlways = (id: string): boolean => !ONCE.has(id);
const mine = (s: GameState): Mos | undefined => (s.player.mos?.who === s.playerId ? s.player.mos : undefined);
export const mosList = (s: GameState): { id: string; arg?: string }[] => mine(s)?.list ?? [];
export const mosDid = (s: GameState): string[] => mine(s)?.did ?? [];
export const isAlways = (s: GameState, id: string, arg?: string): boolean => mosList(s).some((m) => m.id === id && m.arg === arg);
/** On, or off again. An action that asks for a choice is kept with the choice. */
export function setAlways(s: GameState, id: string, arg?: string, on = !isAlways(s, id, arg)): void {
  const list = mosList(s).filter((m) => m.id !== id || m.arg !== arg);
  if (on && mayAlways(id)) list.push(arg === undefined ? { id } : { id, arg });
  if (list.length) s.player.mos = { who: s.playerId, list, ...(mine(s)?.did ? { did: mine(s)!.did } : {}) }; else delete s.player.mos;
}
const def = (id: string): ActionDef | undefined => ACTIONS.find((a) => a.id === id);
/** "Attend your course", or with its choice: "Call on a client: Q. Fabius". */
export function mosName(s: GameState, m: { id: string; arg?: string }): string {
  const a = def(m.id); if (!a) return '';
  if (m.arg === undefined || m.arg === TURNS) return actionName(s, a);
  let l: string | undefined; try { l = a.arg?.options(s).find((o) => o.value === m.arg)?.label; } catch { /* the choice is not open now */ }
  return l ? `${actionName(s, a)}: ${l.split(/ [—–] /)[0]}` : actionName(s, a);
}
const REST = new Set(['rest', 'go_baths', 'incubation']);
/** rest is taken when there is something to rest from */
const fresh = (s: GameState): boolean => s.player.stress < 40 && player(s).health >= 70;
const chosen = (s: GameState, a: ActionDef, arg?: string) => { const all = a.arg!.options(s); if (arg !== undefined && arg !== TURNS) return all.find((o) => o.value === arg); const open = all.filter((o) => !o.disabled); return open[s.stats.monthsPlayed % open.length] ?? all[0]; };
/** Why it does not do itself this month; undefined: it will, or it has been done. */
export function mosWhy(s: GameState, m: { id: string; arg?: string }): string | undefined {
  const a = def(m.id); if (!a || !actionShown(s, a)) return 'Not open to you now';
  const tired = tiredWhy(s); if (tired && !REST.has(m.id)) return `You are worn out: ${tired}`;
  if (m.id === 'rest' && fresh(s)) return 'You are rested: it waits until your stress is 40 or your health under 70';
  return bare(s, () => actionBlocked(s, a) ?? (a.arg ? ((o) => (!o ? 'Nothing to choose from now' : o.disabled))(chosen(s, a, m.arg)) : undefined)) || undefined;
}
/** With what waits for his answer set aside: his habits do not wait for it. */
function bare<T>(s: GameState, f: () => T): T { const was = s.pending; s.pending = []; try { return f(); } finally { s.pending = [...was, ...s.pending]; } }
/** As the month begins. Returns the names of what was done. */
export function runMos(s: GameState): string[] {
  const m = mine(s); if (!m) { if (s.player.mos) delete s.player.mos; return []; }
  const did: string[] = []; delete m.did;
  for (const x of [...m.list]) {
    const a = def(x.id); if (!a || s.gameOver || s.playerId !== m.who || mosWhy(s, x) || s.player.actionsLeft < apOf(s, a)) continue;
    // a price is paid out of what he has to spare, never out of his last month's keep
    const cost = a.cost?.(s) ?? 0; if (cost > 0 && s.player.money < cost * 2) continue;
    const name = mosName(s, x), had = s.player.actionsLeft, log = s.log.length;
    bare(s, () => byRoutine(() => performAction(s, x.id, a.arg ? chosen(s, a, x.arg)!.value : undefined)));
    if (s.player.actionsLeft < had || s.log.length > log) did.push(name);
  }
  if (did.length && mine(s)) m.did = did;
  return did;
}
/** At the turn of the month; a boy with his street has his days counted elsewhere, and is asked there (vicus.ts). */
export const mosMonthly = (s: GameState): void => { if (!s.gameOver && !onStreet(s)) runMos(s); };
