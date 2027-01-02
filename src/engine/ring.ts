// What can be done with this person, at this place, now. The one answer for every picture and every name in the game: the
// drawn hall, the drawn city, a face in a list. Nothing is written twice: the deeds are the ACTIONS and the DECISIONS
// themselves, with their own costs, odds and bars; here it is only said where each is done and to whom. What this file adds
// of its own is small: a greeting in the street, a match, a child's schooling, the choice of an heir (family.ts does the
// work), and what the city has this month and not the next (engine/occasio.ts).
// Pure: reading it throws no dice.
import { apOf } from './puncta';
import { ruinBar, ruinHim } from './certamen';
import { certamenOf } from './certamenState';
import { doorOf, goIn } from './ianuae';
import { duxOf, staffOf } from './officiumState';
import type { GameState, Person } from './types';
import { ACTIONS, CONTEST, actionBlocked, actionDesc, actionName, actionShown, type ActionArgSpec, type ActionDef } from './actions';
import { DECISIONS, decisionBlocked, decisionDesc, decisionKind, decisionName, decisionVisible, MOVED_ACTIONS, type DecisionDef } from './decisions';
import { guardianOf, isWard } from './childState';
import { nearName } from './coniunx';
import { laterOn } from './gradusState';
import { ROAD_TO, yoursToRaise } from './via';
import { imperialNames } from './factionNames';
import { markNow, takeMark } from './fortuna';
import { betroth, callBar, callFirst, mayCallOn, mayCourt } from './amor';
import { amorOf, betrothed, herOf } from './amorState';
import { currentHeir, heirCandidates, marriageCandidates, matchBar, proposeMarriage, refusedLately } from './family';
import { houseKind } from './house';
import { nemesis, nemesisHead } from './houses';
import { isVestal } from './householdState';
import { gladHand, occasionAt, occasionOdds, takeOccasion, canGreet, greetOdds, type Occasion } from './occasio';
import { ownMatches } from './ownClass';
import { placeOf } from './place';
import { aimsFor, beginPlot, canPlot, plotBar, plotNow, plotName, type Aim } from './machinae';
import { canDig, dig, digBar, missed, sources, useBar, useHold, usesOf, type Source, type Use } from './indagatio';
import { capital, dirtW, holdName } from './indicia';
import { rivals } from './rivalState';
import { patron } from './tiroPatronus';
import { age, fullName, houseHasMasks, isPrinceps, log, player, shortName, WED_AGE } from './util';
import { veiled } from './virgoState';

export type HomeSpot = 'self' | 'desk' | 'books' | 'chest' | 'altar' | 'masks' | 'couch' | 'door';
export type CitySpot = 'curia' | 'courts' | 'rostra' | 'market' | 'campus' | 'baths' | 'circus' | 'subura' | 'temple' | 'treasury' | 'docks' | 'school' | 'palace' | 'rival';
export type FarSpot = 'self' | 'men' | 'ground' | 'staff' | 'altar' | 'desk' | 'gate';
export type Spot = HomeSpot | CitySpot | FarSpot;

/** One thing to do: `take` does it; with `choices` something is chosen first. */
export interface Deed {
  /** the action's, the decision's, or this file's own */
  kind: 'act' | 'dec' | 'own'; id: string; name: string;
  /** null: open; else why not */
  why: string | null;
  /** denarii, influence, actions */
  cost: number; influence: number; ap: number;
  odds?: number;
  /** what it is, or what this choice of it gives */
  about: string;
  /** settled already: whom or what it is done to */
  arg?: string;
  /** there is something to choose first; for a person, only what concerns him (`of`) */
  pick?: boolean; of?: string;
  /** it cannot be taken back: the hand is asked twice */
  grave?: boolean;
}
export interface Choice { value: string; label: string; detail: string; why: string | null; odds?: number; cost?: number; /** somebody with a face */ who?: string }

const ids = (t: string): string[] => t.split(/\s+/).filter(Boolean);
/** Where each thing is done in Rome, the likeliest first. What is not named goes where its kind goes (KIND). */
const DONE_AT: [HomeSpot | CitySpot, string][] = [
  ['curia', 'senex_sententia propose_law consul_agenda carry_bill ask_favour call_in_favour call_favour endorsement flatter_senate commend_candidate praetura_ask tres_ask seek_staff_post seek_command_senate seek_board bellum_indicere amicitia_renew censor_lectio censor_princeps dictator_edict proscribe petition_religion intercalate triumvirate found_colony dictator_perpetuo restore_republic pater_patriae divide_empire new_capital sponsor_new_man leaving_oath otium return_negotium grant_citizenship son_on_staff'],
  ['courts', 'plead_case prosecute prepare_case hold_court praetor_quaestio praetor_edict board_freedom sordes voluntary_exile apprentice_advocate tirocinium_fori child_forum'],
  ['rostra', 'speech_rostra rouse_plebs seek_command_people rally_cause fund_cause donative lib_magister transitio agnomen statue recitatio'],
  ['market', 'market_day finance_venture take_calling practise_calling take_work buy_servant lend_senators sell_partes sell_familia publicani petition_citizenship lib_redime mala_bread'],
  ['campus', 'serve_legions canvass largitio train_arms contubernium consul_levy tent_serve tent_learn tent_ask tent_home enlist_ranks tent_work tent_knot tent_role keep_october child_campus transvectio child_troy'],
  ['baths', 'go_baths cultivate_informants baiae'],
  ['circus', 'go_races private_games aedile_games keep_megalesia puer_games funeral_games'],
  ['subura', 'board_watch board_streets aedile_works keep_compitalia child_mischief puer_out mala_hide mistress'],
  ['temple', 'seek_vates call_bishop speak_faith house_church send_mission sacrifice consult_haruspex seek_priesthood watch_skies pontifical_ruling sibylline_oracle vestal_intercede raise_temple endow_building great_work vow_temple join_cult keep_lupercalia incubation serve_church attend_instruction aid_christians imperial_forum'],
  ['treasury', 'audit_treasury quaestor_grain quaestor_skim board_mint censor_contracts grain_supply imperial_grain post_duty post_skim post_resign aurum_coronarium'],
  ['docks', 'home_town mercator_go institor_send institor_tell abroad_season lib_sevir pilgrimage imperial_tour delphi eleusis'],
  ['school', 'enrol_course attend_course leave_school philosophy child_greek_tutor'],
  ['palace', 'court_salutatio petition_post appoint_prefect appoint_guard_captain groom_heir puer_council puer_camp puer_sit strenae child_page latus_clavus state_cult religious_edict lex_sacra ask_lex divine_life'],
  ['rival', 'treat_rival counter_rival feud_dirt feud_reconcile feud_terms vengeance_vow'],
  ['door', 'senex_iudex receive_callers patronage befriend dux_visit dux_ask tirocinium child_salutatio sportula lib_salutat father_help'],
  ['couch', 'banquet spouse_salon near_talk near_gift near_counsel near_grant near_promise near_peace senex_docet child_bird birthday saturnalia keep_saturnalia sacred_feast call_on_kin child_mother child_play family_council'],
  ['desk', 'firm_found firm_day firm_seek firm_rival side_begin side_work senex_ordinat senex_tradit write_memoirs ext_letter ext_news ext_gift ext_commend ext_debt ext_secret abroad_letter near_letter exul_day exul_ask exs_recall_letter exs_foe_letter household_style commendatio make_will commentarii emancipate child_new_guardian beg_recall'],
  ['books', 'study_rhetoric study_philosophy child_library'],
  ['chest', 'manage_estates estate_orders lend_to_senator call_loan borrow repay_debt court_legacy free_servant child_accounts mala_bury give_to_poor'],
  ['altar', 'child_shrine keep_parentalia parentalia sick_vow juno_lucina saints_for_child restore_rite'],
  ['masks', 'choose_ambition hand_over divine_ancestry adopt_heir adopt_bought forged_pedigree tomb lib_monumentum'],
  ['self', 'rest'],
];
const PLACE = new Map(DONE_AT.flatMap(([p, t]) => ids(t).map((id): [string, HomeSpot | CitySpot] => [id, p])));
const RANK = new Map(DONE_AT.flatMap(([, t]) => ids(t).map((id, i): [string, number] => [id, i])));
const KIND: Record<string, HomeSpot | CitySpot> = { self: 'self', trade: 'market', social: 'couch', politics: 'curia', law: 'courts', command: 'desk', office: 'curia', camp: 'campus', religion: 'temple', boyhood: 'self', state: 'curia', career: 'curia', family: 'masks', life: 'self' };
/** Away from Rome: in a camp, a province, at a school, in exile. */
const FAR: [FarSpot, string][] = [
  ['men', 'tent_learn legion_tentmates legion_dice legion_train drill donative levy_auxiliaries rex_auxilia winter_quarters paint_sign sell_leave signa_savings burial_club child_play'],
  ['ground', 'legion_drill train_arms serve_legions give_battle lead_column campaign_march campaign_siege campaign_storm campaign_forage ride_frontier cross_rubicon purple_bid'],
  ['staff', 'tent_serve tent_ask tent_work tent_knot tent_role govern hold_assizes extort court_provincials provincial_works staff_duty seek_prorogation lay_down_command legion_volunteer legion_leave crack_legion attend_course enrol_course leave_school'],
  ['altar', 'take_auspices vow_temple mithraeum'],
  ['gate', 'tent_home'],
  ['self', 'rest study_rhetoric study_philosophy legion_letters'],
];
const FAR_PLACE = new Map(FAR.flatMap(([p, t]) => ids(t).map((id): [string, FarSpot] => [id, p])));
const FAR_OF: Partial<Record<HomeSpot | CitySpot, FarSpot>> = { self: 'self', books: 'self', couch: 'self', masks: 'desk', desk: 'desk', chest: 'desk', altar: 'altar', temple: 'altar' };

export const isFar = (s: GameState): boolean => placeOf(s).kind !== 'rome';
/** His house has what his standing gives it: no masks where nobody held office, no shrine in one room up a stair. */
export interface House { masks: boolean; books: boolean; shrine: boolean; hall: boolean }
const HAS: Partial<Record<HomeSpot, keyof House>> = { masks: 'masks', books: 'books', altar: 'shrine', couch: 'hall' };
export function houseOf(s: GameState, kind: string): House {
  return { masks: houseHasMasks(s) && !poorHouse(kind), books: (player(s).stats.learning ?? 0) >= 10 && !poorHouse(kind), shrine: kind !== 'tenement', hall: !poorHouse(kind) };
}
/** his own house as it stands */
export const myHouse = (s: GameState): House => houseOf(s, isPrinceps(s) ? 'palace' : houseKind(s));
const poorHouse = (kind: string): boolean => kind === 'tenement' || kind === 'rooms';

/** The door that is shut to him this month: the house of the man who hates him, or of the first who plots against him. */
export function foeAtHome(s: GameState): Person | undefined {
  const h = nemesisHead(s); if (h?.alive) return h;
  for (const r of rivals(s)) { const f = s.families[r.famId], p = f?.headId ? s.people[f.headId] : undefined; if (p?.alive) return p; }
  return undefined;
}
/** The places of the city that are there this year. */
export function citySpots(s: GameState): CitySpot[] {
  return ['curia', 'courts', 'rostra', 'market', 'campus', 'baths', 'circus', 'subura', 'temple', 'treasury', 'docks', 'school', ...(imperialNames(s) ? ['palace' as const] : []), ...(nemesis(s) || rivals(s).length ? ['rival' as const] : [])];
}
const CITY: ReadonlySet<string> = new Set<string>(['curia', 'courts', 'rostra', 'market', 'campus', 'baths', 'circus', 'subura', 'temple', 'treasury', 'docks', 'school', 'palace', 'rival']);
export const inCity = (p: Spot): p is CitySpot => CITY.has(p);

/** Where a deed is done as things stand: every one has a place, and the place is there to be clicked. */
export function spotOf(s: GameState, d: { id: string; kind: string }, house: House, far = isFar(s)): Spot {
  const at = d.id === 'take_work' && /^(advocate|jurist)$/.test(s.player.calling?.id ?? '') ? 'courts' : PLACE.get(d.id) ?? KIND[d.kind] ?? 'self';
  if (far) return FAR_PLACE.get(d.id) ?? (d.kind === 'camp' ? 'men' : d.kind === 'command' ? 'ground' : d.kind === 'religion' ? 'altar' : FAR_OF[at] ?? 'gate');
  if (at === 'palace' && !imperialNames(s)) return 'curia';
  if (at === 'rival' && !nemesis(s) && !rivals(s).length) return 'market';
  const needs = HAS[at as HomeSpot];
  return needs && !house[needs] ? (at === 'masks' ? 'desk' : 'self') : at;
}

type Def = { kind: 'act'; a: ActionDef } | { kind: 'dec'; a: DecisionDef };
const defOf = (d: Deed): Def | undefined => {
  if (d.kind === 'act') { const a = ACTIONS.find((x) => x.id === d.id); return a && { kind: 'act', a }; }
  if (d.kind === 'dec') { const a = DECISIONS.find((x) => x.id === d.id); return a && { kind: 'dec', a }; }
  return undefined;
};
/** Everything on his list this month, open or not. */
export function everyDeed(s: GameState): Def[] {
  return [...ACTIONS.filter((a) => !MOVED_ACTIONS.has(a.id) && actionShown(s, a) && !laterOn(s, a.id)).map((a): Def => ({ kind: 'act', a })), ...DECISIONS.filter((d) => decisionVisible(s, d)).map((a): Def => ({ kind: 'dec', a }))];
}
const optionsOf = (s: GameState, spec: ActionArgSpec | undefined): ReturnType<ActionArgSpec['options']> => { if (!spec) return []; try { return spec.options(s); } catch { return []; } };

/** played on the spot, with nothing to choose beforehand (quadrigae.ts) */
const played = (s: GameState, a: ActionDef): boolean => a.id === 'go_races' && !!s.plays;
function deedOf(s: GameState, x: Def): Deed {
  if (x.kind === 'act') {
    const a = x.a, why = actionBlocked(s, a), opts = why || !a.arg ? [] : optionsOf(s, a.arg);
    return { kind: 'act', id: a.id, name: actionName(s, a), why: why ?? (a.arg && !opts.some((o) => !o.disabled) ? opts[0]?.disabled ?? 'Nothing to choose from now.' : null), cost: a.cost?.(s) ?? 0, influence: 0, ap: apOf(s, a), odds: why || a.arg ? undefined : a.odds?.(s), about: played(s, a) ? 'Seven laps, a few men you come to know, and your money. Once a month.' : a.gain?.(s) ?? actionDesc(s, a), pick: !!a.arg && !played(s, a), grave: GRAVE.has(a.id) };
  }
  const d = x.a, why = decisionBlocked(s, d), c = d.cost?.(s) ?? {}, odds = why ? undefined : d.odds?.(s);
  return { kind: 'dec', id: d.id, name: decisionName(s, d), why, cost: c.money ?? 0, influence: c.influence ?? 0, ap: 0, odds: odds !== undefined && odds >= 0 ? odds : undefined, about: decisionDesc(s, d), pick: !!d.arg, grave: d.group !== 'regular' || !!d.once };
}
const kindOf = (x: Def): string => (x.kind === 'act' ? x.a.category : decisionKind(x.a));
const sorted = (list: Deed[]): Deed[] => list.map((d, i) => ({ d, i })).sort((a, b) => Number(!!a.d.why) - Number(!!b.d.why) || (RANK.get(a.d.id) ?? 50) - (RANK.get(b.d.id) ?? 50) || a.i - b.i).map((x) => x.d);

/** What can be done at a place: what is open first. */
export function deedsAt(s: GameState, spot: Spot, house: House = myHouse(s)): Deed[] {
  const far = isFar(s), out = sorted(everyDeed(s).filter((x) => spotOf(s, { id: x.a.id, kind: kindOf(x) }, house, far) === spot).map((x) => deedOf(s, x)));
  const o = far ? undefined : occasionAt(s, spot);
  const f = far ? undefined : markNow(s);
  if (f?.spot === spot) out.unshift({ ...none, kind: 'own', id: 'fors', name: 'Go and see', why: s.pending.length ? busy(s, 0) : null, about: `${f.line}. This month only.` });
  return o ? [occasionDeed(s, o), ...out] : out;
}
/** The places that have anything at all to do in them. */
export function liveSpots(s: GameState, house: House = myHouse(s)): Set<Spot> {
  const far = isFar(s);
  return new Set(everyDeed(s).map((x) => spotOf(s, { id: x.a.id, kind: kindOf(x) }, house, far)));
}

/** Is there anything to do there this month, were there actions left for it, and no scene waiting for an answer? A scene shuts every
 *  place while it stands open, and the city drawn behind it said for the whole month that there was nothing to do (R809). */
export const openHere = (s: GameState, spot: Spot): boolean => deedsAt(s.pending.length ? { ...s, pending: [] } : s, spot).some((d) => !d.why || /^Not enough action points/.test(d.why));

/** Deeds that change a life, and are not done with one press. The great decisions are all of them such. */
const GRAVE = new Set(ids('purple_bid proscribe lay_down_command enlist_ranks abroad_season mercator_go prosecute contubernium donative serve_legions sell_familia sell_partes'));
const none = { cost: 0, influence: 0, ap: 0 };
const busy = (s: GameState, ap: number): string | null => (s.pending.length ? 'Something waits for your answer first.' : s.player.actionsLeft < ap ? 'Not enough action points: it takes 2.' : null);
const occasionDeed = (s: GameState, o: Occasion): Deed => {
  const cost = o.cost?.(s) ?? 0;
  return { ...none, kind: 'own', id: 'occasion', name: o.name(s), why: busy(s, 1) ?? (s.player.money < cost ? `Costs ${cost.toLocaleString('en-US')} denarii.` : null), cost, ap: 1, odds: occasionOdds(s, o), about: `${o.line(s)}. This month only.` };
};

/** What a word aimed at nobody by name is about, when it is he who is asked. */
function forHim(s: GameState, p: Person): string[] {
  const pc = player(s), out: string[] = [];
  if (p.id === pc.spouseId) out.push('spouse_salon', 'juno_lucina', 'saints_for_child', 'divorce');
  if (p.id === pc.motherId) out.push('child_mother', 'near_letter');
  if (p.id === pc.fatherId) out.push('father_help', 'ask_father');
  if (p.id === patron(s)?.id) out.push('lib_salutat');
  if (p.id === guardianOf(s)?.id && isWard(s)) out.push('child_accounts', 'child_new_guardian');
  if (p.id === currentHeir(s)?.id) out.push('groom_heir', 'hand_over');
  if (p.id === s.princepsId) out.push('court_salutatio', 'petition_post', 'latus_clavus', 'strenae');
  if (p.id === s.player.staffPost?.governorId) out.push('staff_duty');
  if (p.id === duxOf(s)?.id && !staffOf(s)) out.push('dux_visit', 'dux_ask'); // the general whom he served under (R907)
  if (p.id === nemesisHead(s)?.id) out.push('feud_reconcile', 'feud_terms');
  const riv = rivals(s).find((r) => r.famId === p.familyId);
  if (riv && s.families[p.familyId]?.headId === p.id) out.push('treat_rival');
  return out;
}
/** A choice is about him if it is he, or says his name among other things ("p12:5000"), or is his whole house. */
const about = (p: Person, value: string): boolean => value === p.familyId || value.split(/[^\w-]+/).includes(p.id);

/** What comes first with a friend, and with a man who is not. */
const WARM = ids('near_grant near_peace near_talk child_play child_mother befriend near_counsel tirocinium near_gift lib_salutat staff_duty commend_candidate ask_favour call_in_favour call_favour court_salutatio son_on_staff endorsement spouse_salon banquet');
const COLD = ids('feud_dirt counter_rival prosecute feud_reconcile treat_rival feud_terms call_loan befriend near_peace proscribe');

/** Whether a match can be sought for one of the house. */
export function canMarry(s: GameState, p: Person): boolean {
  const pc = player(s);
  if (p.id === pc.motherId || p.id === pc.fatherId) return false;
  return p.alive && !p.spouseId && !isVestal(s, p) && !veiled(s, p) && age(s, p) >= WED_AGE && age(s, p) < 50;
}
const ofHouse = (s: GameState, p: Person): boolean => p.familyId === s.playerFamilyId;

/** What the house itself does with its own, and what may be said in the street. */
function ownDeeds(s: GameState, p: Person): Deed[] {
  const out: Deed[] = [], a = age(s, p), own = (id: string, name: string, x: Partial<Deed>): void => { out.push({ ...none, kind: 'own', id, name, why: null, about: '', of: p.id, ...x }); };
  if (canGreet(s, p)) own('greet', 'Greet him by name', { odds: greetOdds(s, p), about: 'His opinion +3. One man a month, and it costs no points.', why: s.pending.length ? busy(s, 0) : null, arg: p.id });
  if (!ofHouse(s, p) && !isWard(s)) {
    for (const o of doorOf(s, p.id)) own('door', o.door.name, { ap: 1, arg: o.door.id, about: `${o.door.news}. ${o.left === 1 ? 'The last month for it' : `${o.left} months left`}.`, why: o.why ?? busy(s, 1) }); // (ianuae.ts)
    // his own plot, and what he holds against him (machinae.ts, indicia.ts, R729)
    const here = !player(s).exiled && !isFar(s), on = plotNow(s);
    if (on?.who === p.id) own('plot_go', plotName(s, on), { about: 'Your plot, as it stands.', arg: p.id, why: s.pending.length ? busy(s, 0) : null });
    else if (canPlot(s, p)) own('plot', 'Work on him', { pick: true, about: 'A plot of your own: four months, one deed a month.', why: plotBar(s, p) ?? (s.pending.length ? busy(s, 0) : null) });
    if (here && dirtW(s, p)) own('use', `Use ${holdName(s, p)}`, { ap: 1, pick: true, about: `You hold ${holdName(s, p)}.`, why: useBar(s) ?? busy(s, 1) });
    if (here && canDig(s, p) && dirtW(s, p) < 3) own('dig', dirtW(s, p) ? 'Dig deeper' : 'Dig for what he hides', { ap: 1, pick: true, about: missed(s, p) ? 'You know now where to look.' : 'A word, then a witness, then the thing itself.', why: digBar(s, p) ?? busy(s, 1) });
  }
  if (!ofHouse(s, p) && !isWard(s)) { // a woman whom he courts, or might (amor.ts, R874)
    if (amorOf(s)?.id === p.id) own('court', betrothed(s) ? 'Your betrothed: see her, write to her' : 'Court her: see her, write, ask', { arg: p.id, about: 'All that is between you, on a page of its own.' });
    else if (mayCallOn(s, p)) own('woo', 'Call on her, and court her', { ap: 1, arg: p.id, about: 'You find a reason to call at her house. After that she has a page of her own.', why: callBar(s, p) ?? busy(s, 1) });
  }
  if (!ofHouse(s, p) || isWard(s)) return out;
  if (p.id === s.playerId && mayCourt(s)) { const w = herOf(s); own('court', w ? `${betrothed(s) ? 'Your betrothed' : 'You are courting'}${betrothed(s) ? ',' : ''} ${shortName(w)}` : 'Look for a wife yourself', { arg: p.id, about: 'At the races, at dinner, at a temple: meet her first, and ask afterwards.' }); }
  if (canMarry(s, p) && !p.betrothedTo) { const bar = matchBar(s, p.id); own('match', p.id === s.playerId ? 'Seek a wife' : 'Arrange a marriage', { ap: 1, pick: true, why: busy(s, 1) ?? bar, about: 'An alliance with another house.' }); }
  if (p.id === s.playerId) return out;
  if (yoursToRaise(s, p) && a <= ROAD_TO) own('road', `${p.gender === 'f' ? 'Her' : 'His'} road, teachers and work`, { arg: p.id, about: 'Lessons, a teacher, a master to follow, work for the house.' }); // a page of its own (R872)
  if (currentHeir(s)?.id !== p.id && heirCandidates(s).some((x) => x.id === p.id)) own('heir', p.gender === 'f' ? 'Make her your heir' : 'Make him your heir', { arg: p.id, about: 'The house goes to him when you die.' });
  return out;
}

/** What can be done with somebody: what is open first, and first of all what fits how he stands to you. */
export function deedsFor(s: GameState, id: string, house: House = myHouse(s)): Deed[] {
  const p = s.people[id];
  if (!p?.alive) return [];
  if (id === s.playerId) return [...ownDeeds(s, p), ...deedsAt(s, 'self', house)];
  const all = everyDeed(s), out: Deed[] = ownDeeds(s, p), mine = forHim(s, p), cold = p.opinion <= -20 || p.id === nemesisHead(s)?.id;
  for (const x of all) {
    const spec = x.a.arg, hits = optionsOf(s, spec).filter((o) => about(p, o.value));
    if (!hits.length) { if (mine.includes(x.a.id)) out.push(deedOf(s, x)); continue; }
    const base = deedOf(s, x), shut = x.kind === 'act' ? actionBlocked(s, x.a) : decisionBlocked(s, x.a), free = hits.filter((o) => !o.disabled), one = hits.length === 1;
    const name = x.kind === 'act' ? nearName(x.a.id, p) ?? base.name : base.name;
    out.push({ ...base, name: hits[0].value === p.familyId ? `${name}: his house` : name, why: shut ?? (free.length ? null : hits[0].disabled ?? null), odds: one && !shut ? chanceOf(x, s, hits[0].value) : undefined, about: one ? hits[0].detail || base.about : base.about, of: p.id, ...(one ? { arg: hits[0].value, pick: false } : { pick: true }) });
  }
  const first = cold ? COLD : WARM, at = (d: Deed): number => { if (d.kind === 'own') return d.id === 'greet' ? (cold ? 3.5 : 5.5) : d.id === 'door' ? -2 : d.id === 'plot_go' ? -1 : d.id === 'use' ? 0.5 : d.id === 'plot' ? (cold ? 0.6 : 5.6) : d.id === 'dig' ? (cold ? 0.7 : 7.5) : 4.5; const i = first.indexOf(d.id); return i < 0 ? 40 : i; };
  return out.map((d, i) => ({ d, i })).sort((a, b) => Number(!!a.d.why) - Number(!!b.d.why) || at(a.d) - at(b.d) || a.i - b.i).map((y) => y.d);
}
const chanceOf = (x: Def, s: GameState, arg: string): number | undefined => { const o = x.a.odds?.(s, arg); return o !== undefined && o >= 0 ? o : undefined; };

/** What there is to choose from: of this deed, or of the part of it that is about one man. */
export function choicesOf(s: GameState, d: Deed): Choice[] {
  if (d.kind === 'own') return ownChoices(s, d);
  const x = defOf(d); if (!x?.a.arg) return [];
  const p = d.of ? s.people[d.of] : undefined, some = optionsOf(s, x.a.arg).filter((o) => !p || about(p, o.value));
  return some.map((o): Choice => ({ value: o.value, label: o.label, detail: o.detail ?? '', why: o.disabled ?? null, odds: o.disabled ? undefined : x.a.arg!.kind === 'person' || x.a.odds ? chanceOf(x, s, o.value) : undefined, who: !d.of && s.people[o.value] ? o.value : undefined }))
    .map((c, i) => ({ c, i })).sort((a, b) => Number(!!a.c.why) - Number(!!b.c.why) || a.i - b.i).map((y) => y.c);
}
function ownChoices(s: GameState, d: Deed): Choice[] {
  const p = s.people[d.of ?? '']; if (!p) return [];
  if (d.id === 'plot') return [...aimsFor(s, p).map((a): Choice => ({ value: a.aim, label: a.name, detail: a.gain, why: plotBar(s, p) })), { value: 'ruin', label: 'Ruin him', detail: 'A contest of seven months: he leaves Rome, or you lose face', why: ruinBar(s, p) }].sort((a, b) => Number(!!a.why) - Number(!!b.why));
  if (d.id === 'dig') return sources(s, p).map((x): Choice => ({ value: x.k, label: x.name, detail: x.say, why: s.player.money < x.cost ? 'Not enough money' : null, odds: x.odds, cost: x.cost }));
  if (d.id === 'use') return usesOf(s, p).map((x): Choice => ({ value: x.k, label: x.name, detail: x.say, why: null, odds: x.odds }));
  if (d.id === 'match') return [...ownMatches(s, p.id), ...marriageCandidates(s, p.id)].map((m): Choice => ({ value: m.person.id, who: m.person.id, label: `${fullName(m.person)}, ${age(s, m.person)}`, detail: [m.station ?? '', p.gender === 'm' && m.dowry ? `Dowry ${m.dowry.toLocaleString('en-US')}` : ''].filter(Boolean).join('. '), odds: m.acceptChance, why: refusedLately(s, m.person.id) }))
    .sort((a, b) => Number(!!a.why) - Number(!!b.why) || worth(s, b) - worth(s, a));
  return [];
}
/** a match worth asking for: the greatness of the house, weighed by the odds of a yes */
const worth = (s: GameState, c: Choice): number => (0.35 + (s.families[s.people[c.value]?.familyId ?? '']?.prestige ?? 0) / 100) * Math.min(0.6, c.odds ?? 0);

/** Does one of this file's own deeds, and says what came of it. The actions and the decisions have their own doors
 *  (performAction, takeDecision). */
export function takeOwn(s: GameState, d: Deed, arg = d.arg): string {
  const p = s.people[d.of ?? arg ?? ''];
  if (d.id === 'occasion') return takeOccasion(s);
  if (d.id === 'fors') { takeMark(s); return ''; }
  if (!p?.alive) return '';
  if (d.id === 'greet') return canGreet(s, p) ? gladHand(s, p) : '';
  if (d.id === 'woo') { const t = callFirst(s, p); log(s, t, 'family'); return t; }
  if (d.id === 'door') return arg ? goIn(s, arg) : '';
  if (d.id === 'plot') return !arg ? '' : arg === 'ruin' ? ruinHim(s, p) : beginPlot(s, p, arg as Aim);
  if (d.id === 'use') { if (!arg || busy(s, 1)) return busy(s, 1) ?? ''; const t = useHold(s, p, arg as Use); log(s, t, 'politics'); return t; }
  if (d.id === 'dig') { if (!arg || busy(s, 1) || digBar(s, p)) return busy(s, 1) ?? digBar(s, p) ?? ''; s.player.actionsLeft--; const was = dirtW(s, p); let t = dig(s, p, arg as Source); if (dirtW(s, p) > was && certamenOf(s)?.foe === p.id) { const more = CONTEST.deed?.(s, 'feud_dirt'); if (more) t += ` ${more}`; } log(s, t, 'politics'); return capital(t); }
  if (d.id === 'match') {
    if (s.player.actionsLeft < 1 || s.pending.length || !arg) return busy(s, 1) ?? '';
    s.player.actionsLeft--;
    const r = proposeMarriage(s, p.id, arg, p.id === s.playerId ? (m) => betroth(s, m) : undefined); log(s, r.text, 'family'); return r.text;
  }
  if (d.id === 'heir') { s.player.heirId = p.id; return `${shortName(p)} is your heir.`; }
  return '';
}

/** Those who are with him where he is, away from Rome: his governor, his own people who live there too. */
export function withHim(s: GameState): Person[] {
  const gov = s.player.staffPost ? s.people[s.player.staffPost.governorId] : undefined;
  return [gov].filter((p): p is Person => !!p?.alive);
}
