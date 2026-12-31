// Scenes that happen to a man in Rome (round 536): a caller in his atrium, a word in the Forum, a debate in the House.
// The parts of the engine that queue them do not each ask where he is; this is the one place that does. While he is
// abroad (governing, on a staff, in camp, in exile, travelling) such a scene is not shown: it is held, and comes when he
// is home again, if that is soon enough and its premise still stands; if not, it is dropped. events.ts cleanPending
// holds, turn.ts endMonth brings back, one a month, and pickRandomEvent never draws one for a man who is away.
//
// A scene with its own wording for a man abroad does not belong here: births, deaths and comings of age told by letter
// (birth, son_toga, heir_inherits), the letters of friends and guest-friends, the dreams (dreams.ts). Nor does one that
// must be answered in its month: a warning of his health, a death, a succession, a great man's march on Rome. Put a new
// scene here if its text sets it in his house or in the city; leave it out if it can be true anywhere.
import type { GameState, PendingEvent } from './types';
import { isCaptive } from './captiveState';
import { triumphWaits } from './triumphState';

/** Not kept at all: whatever queued it will queue it again when he is home (a trial waits for him: turn.ts). */
const GONE = -1;
/** Months a scene is kept for his return. */
const SOON = 2;
const SEASON = 6;
/** a thing that comes once, or that something else waits on: kept through a governor's three years */
const LONG = 40;

const HOME: Record<number, string[]> = {
  [GONE]: ['trial_day', 'trial_speech', 'trial_verdict', 'fest_saturnalia', 'fest_megalesia', 'fest_parentalia', 'fest_lupercalia', 'compitalia', 'october_horse'],
  // told of this month's business in Rome: stale by the time he is home from anywhere far
  [SOON]: ['magnus_iudicium', 'magnus_repulsa', 'bribe_offer', 'favour_called', 'trib_levy', 'jugurtha_commission', 'jury_duty', 'contio_called', 'theatre_verdict', 'sententia_first', 'rival_invective',
    'haruspices', 'mask_funeral', 'promise_ask', 'grain_riot', 'chariot_races', 'vestal_scandal', 'court_dinner', 'plague', 'fever', 'allied_envoys', 'philosopher',
    'dynast_ask', 'pact_offer', 'consilium', 'ac_salutatio', 'ac_test', 'black_banquet', 'circus_caesar_dine', 'circus_caesar_ask', 'convivium', 'praevaricatio', 'trial_witness', 'balneae_sermo', 'balneae_comitatus', 'prodigy_noticed',
    'mother_marriage', 'feud_rumour', 'wife_rumour', 'aemulus_glory', 'monument', 'domus_auction', 'rc_endorse', 'rc_bribe', 'rc_slander', 'youth_surety', 'street_start'],
  [SEASON]: ['rival_terms', 'king_offer', 'assassination_plot', 'poet_verses', 'poet', 'street_gang', 'dinner_invitation', 'cotidie', 'cotidie_magister', 'client_in_trouble', 'rival_smear',
    'kin_loan', 'kin_trial', 'kin_feud', 'kin_son_command', 'loan_request', 'friend_loan', 'merchant_venture',
    'feud_clients', 'feud_informer', 'feud_dinner', 'feud_rumour', 'infra_accounts', 'infra_nobilis', 'favour_asked', 'officium_son', 'protege_asks', 'acq_meet_client',
    'court_suspicion', 'meet_christian', 'persec_son', 'mask_exposed', 'boni_combine', 'rival_letters', 'youth_case', 'sumptuary_lictor', 'morning_crowd', 'follower_poached',
    'wife_salon_move', 'sponsa_loquitur', 'nuptiae_meae', 'near_asks', 'near_given', 'near_quarrel', 'nubilis', 'council_quarrel', 'operae', 'urbs_curse', 'captatio_will', 'avus_knee', 'oath_ruin', 'house_disappointed',
    'arcanum', 'serus', 'educatio', 'educatio_back', 'via_votum', 'via_magister', 'via_labor', 'vitae_medium', 'heres_novus', 'heres_mane', 'heres_post', 'lib_porta', 'lib_nola', 'lib_tacet',
    // the lives of those nearest to you, and what an old choice brings back (engine/sui.ts, engine/echo.ts)
    'mater_basket', 'mater_name', 'mater_fever', 'mater_letter', 'mater_end', 'uxor_clay', 'uxor_enemy', 'uxor_sold', 'uxor_bad', 'uxor_stamp', 'uxor_pit',
    'filius_rooms', 'filius_mimic', 'filius_offer', 'filius_rostra', 'filius_clue', 'filius_proof', 'filius_table', 'filius_after', 'filia_letters', 'filia_box', 'filia_answer', 'filia_visit', 'filia_bundle',
    'servus_chreste', 'servus_widow', 'servus_offer', 'servus_sold', 'servus_shop', 'servus_chreste_comes', 'mates_door', 'mates_letter', 'mates_story', 'mates_last',
    'echo_clerk', 'echo_paper', 'echo_witness', 'echo_story', 'echo_against', 'echo_kept', 'echo_verse', 'echo_bread', 'echo_thanks', 'echo_son', 'echo_villa', 'echo_tribe', 'echo_pupil', 'echo_soldier',
    'insula_cracks', 'fire_insula', 'library_offer', 'hospitium_offer', 'bailiff_caught', 'omens_questioned', 'calumnia', 'laud_return',
    'nuptiae_petitio', 'sol_par', 'sol_olim', 'sol_causa', 'amor_vox', 'amor_rivalis', 'amor_sponsa', 'amor_finis', 'soror_sponsalia', 'soror_fama', 'daughter_heart', 'son_freedwoman', 'idom_son_rumour', 'elder_pupil', 'hospitium_visit', 'freedman_fortune', 'fama_name',
    'acq_back_client', 'acq_back_poet', 'acq_back_centurion', 'acq_back_informer',
    'father_line', 'alimenta', 'episc_hearing', 'episc_asylum', 'episc_penance', 'episc_manumit', 'follis_census', 'treasure', 'profugus_filius',
    // boyhood at home: not to a boy at his books in Athens or at Rhodes (engine/childhood.ts)
    'child_bully', 'child_fever', 'child_whisper', 'child_triumph', 'child_famous', 'child_friend_dinner', 'child_lost', 'child_dog', 'child_nurse', 'child_omen', 'child_stepfather', 'child_masks', 'child_tablet', 'child_prodigy'],
  // (the two trial scenes go when the trial does, by their own `valid`, and the trial waits for him: turn.ts)
  [LONG]: ['trial_friend', 'trial_terms', 'promise_due', 'faction_leader', 'sec_slave', 'christian_household', 'horoscope_found', 'mask_titulus', 'maiden_speech', 'senate_enrolled', 'horoscope_cast',
    'hostage_toga', 'memoria_hostage_gift', 'heir_calls', 'father_match', 'father_debts', 'profugus_reditus', 'tutela_year', 'tutela_account', 'witness_returns', 'foster_freedom', 'foster_savings', 'foster_heir',
    // his own temple: he sits with the builders and lays his own hand on the doorpost (engine/templeVow.ts asks again if it lapses)
    'temple_bids', 'temple_trouble', 'temple_dedication'],
};
/** Each scene set in his house or in the city, and the months it is kept for him. */
export const HOME_SCENES: ReadonlyMap<string, number> = new Map(Object.entries(HOME).flatMap(([months, ids]) => ids.map((id) => [id, Number(months)] as [string, number])));

/** The months a waiting scene is kept, undefined when it can be lived where he is. Of the falls (engine/vitae.ts) the old
 *  woman on his step after a lost war, and the senator's shoes sent back, are set at his house in Rome. */
export const homeMonths = (pe: PendingEvent): number | undefined => HOME_SCENES.get(pe.eventId)
  ?? (pe.eventId === 'ruina' && ((pe.ctx.k === 'war' && Number(pe.ctx.n ?? 0) > 0) || pe.ctx.k === 'nota') ? LONG : undefined);

/** Is this scene one he is too far away for now? */
export const tooFarFor = (s: GameState, id: string): boolean => !s.player.inRome && (HOME_SCENES.has(id) || (!!s.player.aide && id.startsWith('child_'))); // a boy in a general's tent has left his boyhood in Rome (R876)

/** Letters and strangers from beyond the frontier: they find a free man anywhere, on campaign or in exile, but not a prisoner
 *  of war. They come once, so they are kept until he is out (cycle 6). */
const LETTERS = /^(?:tie_\w+|ext_\w+_answer|belli_hospes|vidua_litterae)$/;
const monthsKept = (s: GameState, pe: PendingEvent): number | undefined => homeMonths(pe) ?? (LETTERS.test(pe.eventId) && isCaptive(s) ? 60 : undefined);

const people = (s: GameState, pe: PendingEvent) => Object.values(pe.ctx).filter((v): v is string => typeof v === 'string' && !!s.people[v]);
const free = (s: GameState, id: string) => !!s.people[id]?.alive && !s.people[id].exiled;

/** a trial begun against an exile runs on without him: it has no homecoming to wait for */
const holds = (s: GameState, pe: PendingEvent) => monthsKept(s, pe) !== undefined && !(pe.eventId.startsWith('trial_') && HOME_SCENES.get(pe.eventId) === GONE && s.people[s.playerId]?.exiled);

/** He is away, and this one will wait until he is home. */
export const keptForHome = (s: GameState, pe: PendingEvent): boolean => !s.player.inRome && holds(s, pe);

/** Take the scenes he is too far away for out of the queue and keep them. A scene of a kind already kept replaces it. */
export function holdHomeScenes(s: GameState): void {
  triumphWaits(s);
  if (s.player.inRome || !s.pending.some((pe) => monthsKept(s, pe) !== undefined)) return;
  for (const pe of s.pending) {
    const months = monthsKept(s, pe);
    if (months === undefined || !holds(s, pe)) continue;
    s.held = [...(s.held ?? []).filter((h) => h.eventId !== pe.eventId || h.quiet), { ...pe, until: s.stats.monthsPlayed + months, men: people(s, pe).filter((id) => free(s, id)) }];
  }
  s.pending = s.pending.filter((pe) => !holds(s, pe));
}

/** Once a month: drop what has waited too long, and, if he is in Rome with nothing else to answer, bring one scene back.
 *  `stands` is the scene's own premise (its `valid`, and its `weight` if it is one of the random ones); a scene whose
 *  people have died or gone into exile while it waited is dropped too. */
export function releaseHomeScenes(s: GameState, stands: (pe: PendingEvent) => boolean): void {
  if (!s.held) return;
  s.held = s.held.filter((h) => h.until >= s.stats.monthsPlayed && h.men.every((id) => free(s, id)));
  // his first seat in the House comes before anything he says in it, however full the month (R701b)
  const seat = s.player.inRome ? s.held.find((h) => h.eventId === 'senate_enrolled') : undefined;
  if (seat) {
    const { until: _until, men: _men, ...pe } = seat;
    s.held = s.held.filter((h) => h !== seat);
    if (stands(pe)) s.pending.unshift(pe);
  }
  if (s.player.inRome && !s.pending.length) {
    // (those kept for a quieter month have their own way back: engine/quies.ts)
    for (const h of s.held.filter((x) => !x.quiet)) {
      if (s.pending.length) break;
      s.held = s.held.filter((x) => x !== h);
      const { until: _until, men: _men, ...pe } = h;
      if (stands(pe)) s.pending.push(pe);
    }
  }
  if (!s.held.length) delete s.held;
}
