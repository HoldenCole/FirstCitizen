// What the Actions page puts first, under "This month": six to eight things worth a month now, each with its reason; and, in the first year of a
// player's first life, which rows wait until he has found his feet. Read from the state, never written to it.
import { AT } from '../data/gradus';
import type { GameState } from '../engine/types';
import { courtsCost, type ActionDef } from '../engine/actions';
import { isPrinceps } from '../engine/court';
import { isWard } from '../engine/childState';
import { isFreedman } from '../engine/libertusState';
import { age, fmtMoney, player, stat } from '../engine/util';
import { followedOf, patron } from '../engine/tiroPatronus';

export interface Counsel { a: ActionDef; why: string }

/** feasts that come once a year: their rows are there only in their own month */
const FEASTS: [string, string][] = [['keep_compitalia', 'The feast of the crossroads is this month only'], ['keep_parentalia', 'The days of the dead are this month only'], ['keep_megalesia', 'The Great Mother’s games are this month only'], ['keep_saturnalia', 'The Saturnalia is this month only']];
/** The best uses of a month as things stand, most pressing first. `open` holds only what can be done now. */
export function counsel(s: GameState, open: ActionDef[], max = 8): Counsel[] {
  const caesar = isPrinceps(s), pc = player(s), p = s.player, a = age(s, pc), out: { id: string; w: number; why: string }[] = [];
  const say = (id: string, w: number, why: string) => out.push({ id, w, why });
  if (p.trial) say('prepare_case', 100, `Your trial is near: ${p.trial.prepared} of 3 preparations made`);
  if (p.soldier) {
    say('legion_letters', 50, 'A man who can write is a man they promote');
    say(p.soldier.rank >= 2 ? 'legion_train' : 'legion_drill', 60, p.soldier.rank >= 3 ? 'The legate looks at how a century stands' : 'Your centurion watches who works');
    say('legion_tentmates', 40, 'These are the men who will drag you out of the press');
  }
  if (pc.health < 50) say('rest', 95, `Your health is down to ${Math.round(pc.health)}`);
  else if (p.stress > 55) say('rest', 90, `The strain is telling on you: stress ${Math.round(p.stress)}`);
  else if (p.stress > 30) say('go_baths', 45, `An afternoon off would do you good: stress ${Math.round(p.stress)}`);
  if (p.candidacy) { if (!p.candidacy.play) say('canvass', 92, 'The vote is coming, and they like to be asked'); say('endorsement', 80, 'A great house can bring its people to the vote'); }
  if (p.command) { say('govern', 70, 'The province judges you by your courts'); say(p.command.war ? 'campaign_march' : 'hold_assizes', 72, p.command.war ? 'There is a war here to be won' : 'They are waiting for your judgments'); }
  if (p.command) { say('take_auspices', 68, 'No battle is lucky without them'); say('campaign_forage', 60, 'An army marches while it eats'); say('drill', 50, 'Drilled men hold when it matters'); say('court_provincials', 48, 'They will speak for you, or against you, in Rome'); say('provincial_works', 38, 'Your name stays on a bridge'); say('write_to_rome', 46, 'Out of sight is out of mind in the Senate'); }
  if (p.aide || p.staffPost) { say('tent_knot', 86, 'He has a trouble, and there are three ways out of it'); say('tent_work', 83, 'Work well done brings you on in your place'); }
  if (p.aide) { say('tent_ask', 88, 'The army knows your name, and he knows that it does'); say('tent_serve', 84, 'Every month that you are useful, somebody hears of it'); say('tent_learn', 52, 'There is a man here for everything, and he is bored'); }
  if (p.staffPost) { say('lead_column', 82, 'There is a war here, and you are at a table'); say('staff_duty', 70, 'Your governor will remember who was useful'); say('court_provincials', 52, 'Friends here last after your term'); say('ride_frontier', 48, 'Glory is made on the border, and so are wounds'); say('write_to_rome', 46, 'Rome forgets a man who does not write'); }
  if (pc.exiled) { say('exs_recall_letter', 78, 'Only friends in Rome can bring you home'); say('exs_foe_letter', 50, 'An enemy who relents no longer blocks the way'); }
  if (p.money < 3000) say('manage_estates', 85, p.money < 0 ? `You are ${fmtMoney(-p.money)} denarii in debt` : `Your strongbox is nearly empty: ${fmtMoney(p.money)} denarii`);
  const office = open.find((x) => x.category === 'office' && !['serve_legions', 'propose_law', 'post_resign', 'quaestor_skim', 'post_skim'].includes(x.id));
  if (office) say(office.id, 65, caesar ? 'They like to be asked, even now' : 'The duty of your office, and it lasts one year');
  if (a < 24 && !pc.senator && !p.soldier) {
    if (!patron(s)) say('tirocinium', Object.keys(followedOf(s)).length ? 58 : 88, 'How every senator began: carrying another man’s papers');
    say('befriend', 44, 'Whoever knows your face at twenty votes for it at thirty');
  }
  // the card of Plead a Case warns a poor speaker off the courts (courtsCost): then the page sends him to school first
  const poor = courtsCost(s), heard = (s.flags[`pleas${s.year}`] ?? 0) >= 3;
  if (stat(pc, 'oratory') < 9 || poor) say('study_rhetoric', a < 30 ? 62 : 46, poor && !caesar && !p.soldier ? (heard ? 'You have pleaded three times this year already, and a fourth pays half' : 'At your odds the courts would cost you more than they give: learn first') : 'Courts and elections are won by speaking well');
  if (stat(pc, 'martial') < 6 && a >= 16 && a < 40 && !p.soldier && !pc.offices.length && !isFreedman(s)) say('train_arms', 48, 'You may be sent to a war before you stand for anything');
  if (p.clients < 20) say('patronage', 54, Math.round(p.clients) < 1 ? 'Nobody greets you in the morning' : `Only ${Math.round(p.clients)} ${Math.round(p.clients) === 1 ? 'man greets' : 'men greet'} you in the morning`);
  if (!poor) say('plead_case', 58, 'A won case brings clients and a name');
  if (p.influence < 15 && a >= 20) say('banquet', 42, 'Influence is made at table');
  if (Math.round(p.clients) >= 1) say('receive_callers', 36, 'Your clients are at the door');
  say('near_grant', 74, 'One of yours is waiting for an answer');
  for (const [id, why] of FEASTS) say(id, 64, why);
  if (p.trial === undefined && p.popularity < 40 && !p.soldier) say('speech_rostra', p.candidacy ? 60 : 39, `The people hardly know you: popularity ${Math.round(p.popularity)}`);
  if (p.money > 20000) say('finance_venture', 37, `Money at rest earns nothing: ${p.money.toLocaleString('en-US')} denarii`);
  if (!p.calling && p.money < 1000) say('take_calling', 84, 'It pays every month, and you have nothing else that does');
  else if (p.money > 5000 && !p.calling) say('take_calling', 34, 'You have no calling yet, and one would pay');
  if (!p.command && p.influence >= 40) say('endorsement', 35, 'You have favours enough to spend one');
  say('near_talk', 33, 'An hour with your own people is seldom wasted');
  if (cannotRead(s) && !p.schooling) say('enrol_course', 88, 'Letters first: nothing else can be learned until you can read');
  else say('enrol_course', 32, 'A teacher would do more than a book');
  say('study_philosophy', 30, 'It steadies a man when things go badly');
  say('sacrifice', 29, 'It does no harm to be seen at an altar');
  say('manage_estates', 28, 'A bailiff who is watched steals less');
  say('near_letter', 27, 'A letter home is always welcome');
  say('abroad_letter', 26, 'A friendly king is worth a letter');
  say('attend_course', 60, 'Your course goes on only if you attend it');
  say('take_work', 62, 'There is work waiting, and you can choose which');
  say('firm_day', 57, 'The customers like to see whose name is over the door');
  say('firm_found', 41, 'It earns every month, and has room for your whole family');
  say('side_work', 58, 'What you have begun on the side gets on only when you sit down to it');
  say('side_begin', 42, 'A book, a question, a piece of work: each leaves something for life');
  say('practise_calling', 40, 'Your calling pays the months you work at it');
  say('contubernium', p.aide ? 0 : isWard(s) ? 50 : 41, isWard(s) ? 'A general will take a boy whom nobody will miss' : 'A post comes sooner to a man whom the army knows');
  say('solus_shine', 86, 'Nobody will ask after you until they have seen you');
  if (p.money < 60) say('solus_work', isWard(s) ? 58 : 82, 'It is not much, but it is paid tonight');
  say('child_bird', 47, 'It will not teach itself');
  if (a >= AT.old) {
    say('senex_tradit', 66, 'He is a grown man, and he is watching you do it');
    say('senex_docet', 51, 'What you know will not be written down by anybody else');
    say('senex_sententia', 49, 'They will ask you before they have made up their minds');
    say('senex_iudex', 43, 'There are two of them at the door, and they will not go to the praetor');
    say('senex_ordinat', 38, 'It is easier to do than to leave to somebody');
  }
  say('child_play', 80, 'The boys you play with now will stand by you in the Senate');
  say('child_salutatio', 55, a >= AT.big ? 'He does not give them to just anybody' : 'Learn who comes to the door, and why');
  say('child_shrine', 45, 'The gods of the house like to see you there');
  say('child_library', 43, 'What you read now you will quote at forty');
  say('child_campus', 42, 'Running and riding make a soldier');
  say('child_forum', 41, a >= AT.big ? 'See how a case is won' : 'You will want the voice for it later');
  say('child_mother', 40, a >= AT.big ? 'Nobody looks at a boy with a jug' : 'She knows more of this city than she says');
  say('child_accounts', 34, 'A boy who can count is not robbed later');
  const got: Counsel[] = [];
  for (const x of out.sort((m, n) => n.w - m.w)) {
    const def = open.find((d) => d.id === x.id);
    if (def && x.w < 34 && (def.odds?.(s) ?? 1) < 0.15) continue; // a make-weight that would come to nothing
    if (def && !got.some((g) => g.a.id === def.id)) got.push({ a: def, why: x.why });
    if (got.length >= max) break;
  }
  return got;
}

/** Months for which a way to spend a month is marked new after it first came up. */
export const NEW_FOR = 3;
const SEEN_KEY = 'first-citizen-seen-actions';
type Seen = Record<string, number>;
/** What has been shown before, and in which month of play it was first shown (0: long ago). Kept in the browser, not in the save. */
export function loadSeen(): Seen {
  try { const v = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '{}') as string[] | Seen; return Array.isArray(v) ? Object.fromEntries(v.map((id) => [id, 0])) : v; } catch { return {}; }
}
/** Adds what is on the page now. In a first life nothing is new, for everything is. */
export function markSeen(seen: Seen, ids: string[], month: number): Seen {
  const first = !Object.keys(seen).length, out = { ...seen };
  for (const id of ids) out[id] ??= first ? 0 : Math.max(1, month);
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(out)); } catch { /* private mode */ }
  return out;
}
export const isNew = (seen: Seen, id: string, month: number): boolean => { const at = seen[id]; return at !== undefined && at > 0 && month >= at && month - at < NEW_FOR; };

/** The headings the player has opened, by their id: they stay open until he shuts them. */
const OPEN_KEY = 'first-citizen-open-actions';
export function loadOpen(): string[] { try { const v = JSON.parse(localStorage.getItem(OPEN_KEY) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } }
export function keepOpen(ids: string[]): void { try { localStorage.setItem(OPEN_KEY, JSON.stringify(ids)); } catch { /* private mode */ } }

/** The month of a first life from which each row is shown; the rest (`LATE`) follow in the seventh. What belongs to an
 * office, a command, a camp or a boyhood is never held back: it comes with the post. */
const FROM: Record<string, number> = {
  tirocinium: 0, study_rhetoric: 0, train_arms: 0, befriend: 0, patronage: 0, manage_estates: 0, rest: 0, banquet: 0, plead_case: 0, near_talk: 0, attend_course: 0, legion_drill: 0, prepare_case: 0, canvass: 0, solus_work: 0,
  sacrifice: 2, study_philosophy: 2, enrol_course: 2, go_baths: 2, ask_favour: 2, contubernium: 2, near_gift: 2, receive_callers: 2, repay_debt: 0,
  take_calling: 4, estate_orders: 4, go_races: 4, choose_ambition: 4, consult_haruspex: 4, buy_servant: 4, market_day: 4,
};
const LATE = 6;
const ALWAYS = new Set(['office', 'command', 'camp', 'boyhood']);
/** a boy who has not had his letters: school is his first business, and is not held back (R878) */
const cannotRead = (s: GameState): boolean => isWard(s) && !(s.player.diplomas ?? []).includes('letters');
/** months until a row joins the list in a first life; 0 when it is there */
export const waitFor = (s: GameState, a: ActionDef): number => (ALWAYS.has(a.category) || (a.id === 'enrol_course' && cannotRead(s)) ? 0 : Math.max(0, (FROM[a.id] ?? LATE) - s.stats.monthsPlayed));

const KEY = 'first-citizen-found-feet';
/** Has whoever plays here been through a first half-year, or asked for the whole list? (No storage: yes.) */
export function foundFeet(s: GameState): boolean {
  if (s.stats.monthsPlayed >= LATE) { showAll(); return true; }
  try { return localStorage.getItem(KEY) !== null; } catch { return true; }
}
export function showAll(): void { try { localStorage.setItem(KEY, '1'); } catch { /* private mode */ } }
