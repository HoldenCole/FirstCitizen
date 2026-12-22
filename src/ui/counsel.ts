// What the Actions page puts first: a few things worth a month now, each with its reason; and, in the first year of a
// player's first life, which rows wait until he has found his feet. Read from the state, never written to it.
import type { GameState } from '../engine/types';
import type { ActionDef } from '../engine/actions';
import { age, player, stat } from '../engine/util';
import { patron } from '../engine/tiroPatronus';

export interface Counsel { a: ActionDef; why: string }

/** The best uses of a month as things stand, most pressing first. `open` holds only what can be done now. */
export function counsel(s: GameState, open: ActionDef[], max = 3): Counsel[] {
  const pc = player(s), p = s.player, a = age(s, pc), out: { id: string; w: number; why: string }[] = [];
  const say = (id: string, w: number, why: string) => out.push({ id, w, why });
  if (p.trial) say('prepare_case', 100, `Your trial is near: ${p.trial.prepared} of 3 preparations made`);
  if (p.soldier) {
    say('legion_letters', 50, 'A man who can write is a man they promote');
    say(p.soldier.rank >= 2 ? 'legion_train' : 'legion_drill', 60, 'Your centurion watches who works');
    say('legion_tentmates', 40, 'These are the men who will drag you out of the press');
  }
  if (pc.health < 50) say('rest', 95, `Your health is down to ${pc.health}`);
  else if (p.stress > 55) say('rest', 90, `The strain is telling on you: stress ${p.stress}`);
  else if (p.stress > 30) say('go_baths', 45, `An afternoon off would do you good: stress ${p.stress}`);
  if (p.candidacy) { say('canvass', 92, 'The vote is coming, and they like to be asked'); say('endorsement', 80, 'A great house can bring its people to the vote'); }
  if (p.command) { say('govern', 70, 'The province judges you by your courts'); say(p.command.war ? 'campaign_march' : 'hold_assizes', 72, p.command.war ? 'There is a war here to be won' : 'They are waiting for your judgments'); }
  if (p.staffPost) say('staff_duty', 70, 'Your governor will remember who was useful');
  if (p.money < 3000) say('manage_estates', 85, `Your strongbox is nearly empty: ${p.money.toLocaleString('en-US')} denarii`);
  const office = open.find((x) => x.category === 'office' && !['serve_legions', 'propose_law', 'post_resign', 'quaestor_skim', 'post_skim'].includes(x.id));
  if (office) say(office.id, 65, 'The duty of your office, and it lasts one year');
  if (a < 24 && !pc.senator && !p.soldier) {
    if (!patron(s)) say('tirocinium', 88, 'How every senator began: carrying another man’s papers');
    say('befriend', 44, 'Whoever knows your face at twenty votes for it at thirty');
  }
  if (stat(pc, 'oratory') < 9) say('study_rhetoric', a < 30 ? 62 : 46, 'Courts and elections are won by speaking well');
  if (stat(pc, 'martial') < 6 && a >= 16 && a < 40) say('train_arms', 48, 'You may be sent to a war before you stand for anything');
  if (p.clients < 20) say('patronage', 54, `Only ${p.clients} men greet you in the morning`);
  if (stat(pc, 'oratory') >= 7) say('plead_case', 58, 'A won case brings clients and a name');
  if (p.influence < 15 && a >= 20) say('banquet', 42, 'Influence is made at table');
  say('receive_callers', 36, 'Your clients are at the door');
  say('attend_course', 60, 'Your course goes on only if you attend it');
  say('practise_calling', 40, 'Your calling pays the months you work at it');
  say('child_play', 80, 'The boys you play with now will stand by you in the Senate');
  say('child_salutatio', 55, 'Learn who comes to the door, and why');
  say('child_shrine', 45, 'The gods of the house like to see you there');
  const got: Counsel[] = [];
  for (const x of out.sort((m, n) => n.w - m.w)) {
    const def = open.find((d) => d.id === x.id);
    if (def && !got.some((g) => g.a.id === def.id)) got.push({ a: def, why: x.why });
    if (got.length >= max) break;
  }
  return got;
}

/** The month of a first life from which each row is shown; the rest (`LATE`) follow in the seventh. What belongs to an
 * office, a command, a camp or a boyhood is never held back: it comes with the post. */
const FROM: Record<string, number> = {
  tirocinium: 0, study_rhetoric: 0, train_arms: 0, befriend: 0, patronage: 0, manage_estates: 0, rest: 0, banquet: 0, plead_case: 0, near_talk: 0, attend_course: 0, legion_drill: 0, prepare_case: 0, canvass: 0,
  sacrifice: 2, study_philosophy: 2, enrol_course: 2, go_baths: 2, ask_favour: 2, contubernium: 2, near_gift: 2, receive_callers: 2,
  take_calling: 4, estate_orders: 4, go_races: 4, choose_ambition: 4, consult_haruspex: 4, buy_servant: 4, market_day: 4,
};
const LATE = 6;
const ALWAYS = new Set(['office', 'command', 'camp', 'boyhood']);
/** months until a row joins the list in a first life; 0 when it is there */
export const waitFor = (s: GameState, a: ActionDef): number => (ALWAYS.has(a.category) ? 0 : Math.max(0, (FROM[a.id] ?? LATE) - s.stats.monthsPlayed));

const KEY = 'first-citizen-found-feet';
/** Has whoever plays here been through a first half-year, or asked for the whole list? (No storage: yes.) */
export function foundFeet(s: GameState): boolean {
  if (s.stats.monthsPlayed >= LATE) { showAll(); return true; }
  try { return localStorage.getItem(KEY) !== null; } catch { return true; }
}
export function showAll(): void { try { localStorage.setItem(KEY, '1'); } catch { /* private mode */ } }
