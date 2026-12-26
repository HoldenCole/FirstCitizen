// Whose large face stands in the picture of an event (ui/eventWindow.tsx). engine/cast.ts finds everybody the matter is
// about; here the ones who are not in the room are left out: a man who is written of, gossiped of, accused, buried or
// abroad, or for whom a freedman speaks. A face beside a voice is taken for the speaker, so when somebody without a
// portrait speaks (a steward, a midwife) there is none. Settled by hand, event by event. Pure.
import { FINES } from '../data/certFines';
import type { Person } from './types';

/** nobody with a face is there, or it is somebody else who speaks */
const NOBODY: ReadonlySet<string> = new Set((
  'election_lost succession rival_smear feud_informer son_debts cw_legate_wavers civil_war usurper imperial_succession tl_rising feud_begins feud_bill feud_rumour purple_contested prefect_ambition imp_informer imperial_vows deification deification_mine '
  + 'abroad_court_letter praetor_trial debtor_default rival_terms pact_broken ct_move_prefect ct_move_wife elder_arbiter debt_due debt_gate trial_grudge regius_son sec_bribe ac_salutatio ac_renuntiatio ac_new_reign lc_letter regis_aurum gr_achaios_hunt rival_funeral wife_rumour '
  + 'legate_trapped legate_victory legate_blunder jury_duty wife_leaves aemulus_dies aemulus_glory friend_in_rome parentalia_friends amici_will inv_friend youth_case youth_son triumph_veto horoscope_cast horoscope_found silanian lex_julia collega_sky collega_oath poet_verses street_start '
  + 'heir_table heir_passed divinatio athens_letter last_case rival_letters decius_censor deditio caristia birth_nurse calumnia monument water_theft clients_adrift iudex tutor_will haruspices proscription_sale tutela_named laud_return dynast_offer follower_poached defixio_offer defixio_found '
  + 'filibuster_day burial_palatine youth_love_after youth_surety_grudge hiberna_siege hiberna_march apotheosis_witness dos_claim dos_suit centumviri_brief centumviri_attia pignoris_capio aedile_graziers aedile_weights suff_tabella maiestas_sententia reditus_sale reditus_strike senex_bride senex_will '
  + 'adulatio_freedman adulatio_gauls adulatio_flood adulatio_thanks follis_crown balneae_cenipeta_rumor scaena_laberius familia_hire idom_son_charged idom_son_rumour idom_woman_charged expositio_dies adoptio_rogata adoptio_vacua veterani_poached decimatio_lot tiro_pick '
  + 'day_court day_court_claim day_court_urn day_court_after tiro_funeral tiro_exile qp_chest qp_old_governor sella_vote sella_away sella_helvidius hortensia_list imper_joke contub_patron tribune_general offer_follow offer_client father_match heir_inherits vestal_accused son_toga '
  + 'kin_trial kin_canvass kin_turns memoria_heir luctus_gentium tribune_vespasian rc_endorse rc_bribe rc_slander kin_stands_result kin_brother_turns wife_salon_move dac_tribunus nubilis mater_basket mater_name uxor_enemy uxor_pit filius_mimic filius_clue filius_proof filia_letters filia_visit '
  + 'echo_paper echo_son echo_verse ver_accusator ver_ruina ver_triumphus caes_statue caes_advocate battle_price price_letter day_told throne_papers throne_passed pater_sigillum '
  + 'lis_test_2 lis_test_3 lis_test_4 lis_test_5 lis_limes_2 lis_limes_3 lis_limes_4 lis_limes_5 lis_nomen_2 lis_nomen_3 lis_nomen_4 lis_fama_2 lis_fama_3 lis_fama_4 lis_fama_5 lis_servus_2 lis_servus_3 lis_servus_4 lis_servus_5 lis_vici lis_victus lis_comitia lis_liberi lis_mors lis_funus'
).split(' '));
/** of several who are named only one is there: which, in the order the telling names them */
const ONE: Record<string, number> = { cani_chest: 0, defend_enemy: 1, nuptiae_petitio: 1, soror_fama: 1, daughter_heart: 0, ac_delator: 0, ftrial_charge: 0, nuptiae_dies: 0, maiestas_echo: 0, senex_querela: 0, soror_sponsalia: 0, soror_internuntia: 0, soror_vidua: 0, balneae_sermo: 0, idom_council: 0, sella_charge: 0, kin_feud: 0, kin_brother_share: 0, ver_absolvo: 0, ver_damno: 0, conviva_gold: 0, tiro_t_son: 0, tiro_t_canvass: 0 };
/** he has written, or he has sent somebody: whatever the event, he is not here himself */
const SENT = /^(A|The) (letter|note|courier|rider|messenger)\b|\bwrites (to you|from)\b|^Before dawn a slave of |freedman finds you in the Forum|\bhas sent (his|her) (freedman|steward|slave)\b/;
/** the ones that a letter lies between and who are in the room all the same */
const BOTH: ReadonlySet<string> = new Set(['filia_answer', 'mater_letter', 'lis_test_6', 'tiro_graduate']);

/** the last scene of a contest is one event told in many ways (data/certFines.ts): known by the end of its telling */
const spokenOf = (text: string): boolean => { const end = (x: string): string => x.replace(/<[^>]*>/g, '').replace(/[^\p{L}]/gu, '').slice(-24), at = end(text); return Object.values(FINES).some((x) => [x.won, x.lost].some((y) => y?.gone && end(y.text('', '')) === at)); };
/** The people whose faces the picture may show, the speaker first. `cast` comes in the order the telling names them. */
export function presentIn(id: string, text: string, cast: Person[], names: (p: Person) => boolean, letter = false): Person[] {
  if (!cast.length || NOBODY.has(id) || (id === 'cert_finis' && spokenOf(text))) return [];
  if (!BOTH.has(id) && (letter || SENT.test(text.replace(/<[^>]*>/g, '').trim()))) return [];
  if (id in ONE) return cast.slice(ONE[id], ONE[id] + 1);
  const named = cast.filter(names); // somebody is named: the head of his house, whom nobody mentions, is not there
  return named.length ? named : cast;
}
