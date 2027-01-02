// Action points (R888): what a month gives, what can be put by, and what each thing costs. A month is six points, and what he does not
// use is kept, up to twenty-four; a word with a friend is one, a day's work two, a case three, and the great things of a life six,
// which is never more than a month brings. In the state they stand as they always did, in days' work (s.player.actionsLeft: one is two points), so that every old save,
// and everything that takes "an action", goes on as it was. With points to spare he can put more into a thing than it asks.
import type { GameState } from './types';
import type { ActionDef } from './actions';
import { roadCheaper } from './vocatioState';
import { onStreet } from './vicusState';

/** Points in a day's work. */
export const PER = 2;
export const points = (days: number): number => Math.round(days * PER);
/** A month's, and the most that can be kept, in days' work. */
export const MONTH = 3, BANK = 12;
/** A boy with his street has nobody's business but his own: ten points a month (R891). */
export const BOY_MONTH = 5;
export const nPoints = (days: number): string => { const n = points(days); return `${n} point${n === 1 ? '' : 's'}`; };
/** What is not a day's work (two points) is here, in points. */
const PRICE: Record<string, number> = Object.fromEntries(([
  [1, `firm_seek befriend near_talk near_counsel near_gift near_grant near_peace near_letter go_baths market_day receive_callers legion_tentmates legion_dice tent_serve tent_work dux_visit dux_ask
    ext_letter ext_gift ext_news ext_commend abroad_letter write_to_rome exs_recall_letter exs_foe_letter call_loan repay_debt call_favour call_in_favour
    sacrifice watch_skies keep_parentalia keep_lupercalia keep_megalesia keep_october keep_saturnalia keep_compitalia speak_faith go_with_them solus_stone
    lib_salutat leave_school puer_sit puer_play father_help child_play child_shrine child_mother child_nurse child_atrium child_bird child_foster child_salutatio`],
  [3, `take_work plead_case speech_rostra banquet tirocinium contubernium cultivate_informants finance_venture carry_bill seek_priesthood petition_post seek_staff_post
    seek_board great_work raise_temple campaign_siege campaign_storm aedile_games consul_levy religious_edict court_legacy senex_sententia tent_ask`],
  [4, `prosecute private_games endow_building propose_law give_battle seek_command_senate seek_command_people bellum_indicere proscribe imperial_forum
    pilgrimage write_memoirs mercator_go found_titulus dictator_edict`],
  [6, 'abroad_season imperial_tour purple_bid cross_rubicon'], // never more than a month brings: no day is missed for want of points
] as [number, string][]).flatMap(([n, ids]) => ids.split(/\s+/).filter(Boolean).map((id) => [id, n])));
/** What an action takes now, in days' work: a point less for what belongs to the road he has chosen. */
export function apOf(s: GameState, a: Pick<ActionDef, 'id' | 'ap'>): number {
  if (a.ap === 0) return 0;
  const n = PRICE[a.id] ?? (a.ap ?? 1) * PER, c = roadCheaper(s, a.id); return c === 'free' ? 0 : Math.max(1, n - (c ? 1 : 0)) / PER;
}
export const noPoints = (s: GameState, days: number): string => `Not enough action points: it takes ${points(days)}, and you have ${points(s.player.actionsLeft)}.`;
/** What the new month brings on top of what was kept; the boys run errands for their king, a point a month for each part of the city that he has taken (R892). */
export const monthGives = (s: GameState, lost: number): number => onStreet(s) ? BOY_MONTH + onStreet(s)!.crowns.length / 2 : Math.max(lost >= 3 ? 0 : 1, Math.min(s.player.stress > 90 ? 2 : 9, MONTH - lost + (s.difficulty === 'easy' ? 1 : 0)));
/** What he has after it: a month's share stops at what can be kept, and takes nothing from him who was given more. */
export const saved = (had: number, gives: number): number => Math.max(had, Math.min(BANK, had + gives));
/** What of it would be lost if the month ended now: there is no room for it. */
export const wouldLose = (s: GameState): number => { const g = monthGives(s, s.flags.lostActions ?? 0); return g - (saved(s.player.actionsLeft, g) - s.player.actionsLeft); };
/** Two points more put into a thing that can fail; three times at most. */
export const PUSH = 0.15, MOST_PUSH = 3;
