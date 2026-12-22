// Where a matter comes to him: which of the drawn places (ui/placeArt.ts) stands at the head of an event, and behind the
// Actions page when he is away from Rome. One function answers for every event, from its id, its own words and picture,
// the year, and where the save says the man is (engine/place.ts). What an event says of its place counts first; the man's
// whereabouts decide what of it can be true (there is no Forum in Spain); and each kind of place has its own fallback.
import type { GameState } from '../engine/types';
import { placeOf, scenePlace, type Place, type PlaceKind } from '../engine/place';
import { hasHeld, isPrinceps, player, rankOf } from '../engine/util';
import type { PageView, Season } from './pageArt';
import type { Land, PlaceId, PlaceView } from './placeArt';
import { SIGNS } from './vignettes';

export const SEASONS: Season[] = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
/** what an event shows of itself: its id, its picture's sign, its title and its words */
export interface Told { id: string; image?: string; title: string; text: string }

/** the words that say where we are, each with its weight; the title counts three times, the opening twice */
const WORDS: [PlaceId, number, RegExp][] = [
  ['sickroom', 3, /\b(sickbed|sick-?bed|bedside|deathbed|on (his|her|your) pillow|(lies|lie|lying) (sick|ill|dying|in bed)|fever|plague|physician|doctors?|taken ill|falls? ill|gravely ill)\b/i],
  ['nursery', 3, /\b(cradle|newborn|new-born|midwi(fe|ves)|is born|wet[- ]nurse|swaddl\w+|gives? birth|in labou?r|laid on the ground at your feet|naming day)\b/i],
  ['tomb', 3, /\b(tombs?|funeral|pyre|buried|burial|mourners|bier|ashes|urn|Parentalia|grave)\b/i],
  ['curia', 3, /\b(Curia|the Senate house|in the Senate\b|the Senate (meets|sits|is summoned|debates|votes|will vote|hears|has been called)|on the benches|the benches|the House (meets|sits|divides|votes)|takes the floor|motion before|your turn to speak|princeps senatus)\b/i],
  ['court', 3, /\b(jury|jurors?|the court (sits|meets|opens|is)|in court|lawsuit|prosecut\w+|the praetor's (court|tribunal)|before the praetor|on trial|the trial|verdict|plaintiff|the hearing|advocates?)\b/i],
  ['campus', 3, /\b(Campus Martius|Field of Mars|the voting|polling|the ballot|canvass\w*|election day|the levy|the pens)\b/i],
  ['forum', 2, /\b(Forum|Rostra|Sacred Way|Comitium|Capitol|a crowd|the crowd|the assembly|tribunes?|contio)\b/i],
  ['circus', 4, /\b(Circus|chariots?|charioteers?|the races|racing|the Greens?|the Blues?)\b/i],
  ['arena', 4, /\b(gladiators?|gladiatorial|arena|amphitheatre|beast[- ]hunts?|wild beasts|lanista)\b/i],
  ['theatre', 4, /\b(theatre|stage|actors?|playwright|comedy|tragedy|mime|pantomimes?|the play)\b/i],
  ['baths', 4, /\b(the baths?|bath-?house|bathers|hot room|thermae)\b/i],
  ['school', 3, /\b(schoolmaster|grammarian|the school|his lessons|her lessons|tutor|pupils|rhetor(ic)?|teacher|lecture)\b/i],
  ['church', 4, /\b(bishops?|church|basilica of|baptis\w+|the altar of Victory|deacons?|monks?|presbyters?|the faithful)\b/i],
  ['temple', 3, /\b(temples?|altar|sacrific\w+|priests?|augurs?|haruspex|omens?|prodig(y|ies)|pontif\w+|Vestals?|the auspices|oracle|the god's|a vow|entrails)\b/i],
  ['palace', 3, /\b(palace|Palatine|the audience|audience with|the emperor (receives|summons|sends for|asks)|Caesar (summons|sends for|receives|asks you)|the throne|council of the emperor|the prefect of the Guard|the king('s court| receives| rises))\b/i],
  ['dinner', 3, /\b(dinner|dines?|dining|banquet|at (your|his|her|the) table|couches?|over the wine|wine is poured|the guests|feast|supper|a toast)\b/i],
  ['farm', 3, /\b(farms?|harvest|vineyards?|vines|olives?|estates?|bailiff|villa|orchard|the fields|shepherds?|flocks?|herds?|granar(y|ies)|the country|barley|slaves in the fields|overseer|quarry|the mine)\b/i],
  ['street', 3, /\b(streets?|insulae?|tenements?|landlord|Subura|the alley|alleys|cookshop|tavern|bakers?|shop|shops|neighbours|a fire|fire breaks|flames|rents?|the docks quarter|the crossroads|the market)\b/i],
  ['harbour', 3, /\b(harbour|the port|Ostia|Puteoli|Piraeus|quay|cargo|merchantm\w+|shipowner|the docks|ships? (is|are|has|have|comes?|lies?)|galleys|grain ships?|pirates?|warehouse)\b/i],
  ['ship', 3, /\b(at sea|on deck|the deck|the storm|your ship|the crossing|sail(s|ed|ing)? (for|from|to)|shipwreck|aboard|the helmsman|on board)\b/i],
  ['road', 3, /\b(on the road|the road|milestones?|the inn\b|innkeeper|brigands|bandits|on the march|the pass|a rider|riders?|your carriage|you ride|the journey|travell?ers?|via Appia|the Appian Way|column of)\b/i],
  ['camp', 3, /\b(the camp|in camp|legions?|the legionaries|centurions?|the rampart|the line|the battle|the enemy|cohorts?|the siege|the standards|the men (are|have|will|want|grumble)|soldiers|the wall|barbarians|sentries|scouts?|the army)\b/i],
  ['tent', 3, /\b(your tent|the tent|council of war|the staff|the legates?|headquarters|the map|the general's tent|a sealed order)\b/i],
  ['prison', 4, /\b(prison|dungeon|chains|the cell|gaoler|jailer|captives?|Tullianum|the condemned|manacles|shackles)\b/i],
  ['study', 3, /\b(letters?|writes? to you|the seal|sealed|scroll|tablets?|the accounts|account books|your books|ledgers?|your will|the poet|poems?|the historian|manuscript|a note|dispatch(es)?|your steward|the contract|a loan|moneylender|interest|creditors?|the auction)\b/i],
  ['garden', 3, /\b(garden|peristyle|the fountain|the colonnade|walks with you|under the fig|betroth\w+|suitor|courtship)\b/i],
  ['porch', 3, /\b(clients?|morning greeting|salutatio|at your door|the door|the doorkeeper|the porter|on the step|waits outside|knocks?)\b/i],
  ['atrium', 2, /\b(your (wife|son|daughter|father|mother|brother|sister|uncle|aunt|cousin|household|house|slave|freedman)|the household gods|the wax masks|ancestors|atrium|the family)\b/i],
  ['town', 3, /\b(the town|town council|decurions?|your home town|the townsmen|the city gates?|provincials|the governor|the colony|the tribe|tribesmen|chieftain|the elders|villages?|the Greeks|philosophers?|the agora)\b/i],
  ['hall', 3, /\b(your province|the tribunal|petitioners?|publicani|tax[- ]farmers?|the assizes|your governorship|the provincials|as governor|your lictors|the edict)\b/i],
];
/** events whose words lead elsewhere than where they happen: a tale told in the atrium about the baths, a law about farms
 *  read out in the Senate. The man's whereabouts still have the last word. */
const FIXED: Partial<Record<PlaceId, string>> = {
  atrium: 'sessio intro intro_child intro_heir intro_libertus decuma_offer idom_son_rumour wife_quarrel wife_intercedes soror_fama civ_challenge cw_pressure lib_negotium near_quarrel filius_offer amicus_mortuus father_line kin_feud wife_salon_move matrons_intelligence youth_surety_grudge fama_name memoria_hostage_word echo_son mates_last expositio_reditus fideicommissum tutela_named king_offer abroad_hospes imper_joke oath_truth oath_ruin follower_ask acq_meet_informer inst_home regius_plot vicinus_boy_latin hospitium_visit near_asks lib_vocat son_freedwoman kin_loan officium_loan idom_council vis_massiva feud_begins filius_rooms conspiracy assassination_plot walls_mock child_prodigy wife_counsel feud_rumour kin_brother_turns gr_flaccus_125 slave_unrest elder_pupil adoptio_ortus father_match hospitium_refuge memoria_hostage_gift partes_offer rival_terms kin_stands child_whisper child_stepfather birth_nurse witness_theirs witness_returns gr_achaios_plea house_prodigy soror_internuntia sterilitas_marcia succession ex_contubernalis sulla_proscription brit_call valetudo legatio_libera acq_meet_poet historicus_letter christian_household court_suspicion',
  study: 'hg_liber_august hg_liber_last caes_letter caes_legacy colq_island private_legion decuma_alms own_toga usura_default otium_dialogue follis_census bailiff_caught cw_defector tiro_t_accounts library_bequest tribune_general infra_accounts debt_due urbs_tomb tribune_vespasian dac_tribunus venture_moment inst_mors inst_clades spolia_claim son_toga lib_census equestrian_status merchant_venture sea_loan credit_crisis dos_suit bankruptcy sold_small persec_book edict_milan nicaea_news magister_offer ext_news_answer fides_regum trial_laudatores trial_witness praevaricatio centumviri_brief tutela_account trial_slaves iudex inst_offer mater_letter imper_brigade imper_bath imper_foundling imper_village imp_frontier usura_ask brit_revolt donatists nova_roma julian_dead julian_temples rc_slander epitaph lib_titulus wife_leaves alimenta edict_prices last_accounts',
  curia: 'palat_senate pg_rhodes filibuster_against filibuster_day purple_memory pax_isthmia hg_syr_kneel adoptio_aversus lr_pharnaces vis_eumenes afr_syphax triumph_request pg_philip cat_friends arb_rule pg_galba pg_carthage inv_honours hg_bib_cato hg_bib_oath hg_cat_reply gr_achaios_vote regius_release republic_saved rr_meherdates colq_alexandria cg_alans agnomen dictator_crisis hg_cat_statue colq_juthungi hg_arc_words foreign_envoys vis_saturninus triumph_veto extraordinary_offer imp_famine arb_seat rr_juba arb_door cg_euphrates han_varro altar_symmachus altar_victory provincial_embassy interregnum imp_divine deification proconsul_lot province_lots altercatio hg_soc_sagum tst_cyprus lr_libyssa cg_arabia cg_chatti cg_commagene cg_parthicus cg_probus tst_bithynia tst_cyrene vis_phrygia vis_demetrius pax_fetiales gr_graeci_150 gr_massilia_218 gr_fides_191 hg_cat_letters inv_coalition mig_curia vis_dacians maiestas_sententia gr_hiero_216 quaestor_lots proscriptions',
  forum: 'hg_alt_out hg_capta_third hg_bib_syria secular_games dictator_term_ends calendar_reform edict_caracalla han_minucius gg_grain hg_bib_land ver_triumphus ovation tst_gabinia tst_manilia vis_caratacus vis_diegis vis_zenobia child_triumph triumph hg_syr_statues hg_bib_last hg_bib_walls hg_dec_news su_march veterans id_ides id_flight cat_clodius_enemy cat_clodius_friend han_mourning su_terror su_terror_sullan hg_cat_pit gg_concord vis_hormizd jugurtha_commission hortensia_levy hg_cic_stones hg_bib_basket urbs_memor qp_old_governor hg_tra_departure hw_begins clades_war_end civil_war monument seianus_fall hg_tem_triumph hg_dec_fallen vis_indians walls_paint',
  campus: 'election_lost',
  street: 'hg_theo_entry hg_capta_gate hg_ala_ration hg_van_leo hg_alt_praetextatus sold_small egen_cloak egen_cobbler egen_dole egen_lamp egen_silver hg_arc_feast hg_soc_bier hg_tet_maxentius hg_tet_books id_lupercalia fest_lupercalia acq_meet_centurion poet_verses lib_tessera hg_cap_streets vis_ptolemy6 child_lost veterani_poached lib_ludus nuptiae_deductio street_beat hg_pons_corn plague pestilence antonine_plague',
  baths: 'balneae_sermo',
  dinner: 'caes_taster filius_mimic drink black_banquet',
  sickroom: 'last_days mors_lectus mater_fever child_nurse melancholy burial_dream morbus_fit caecus dream sec_fever podagra',
  garden: 'canis_puppy daughter_heart child_dog nubilis virgo_vow youth_love',
  tomb: 'ex_inimicus ex_alumnus ex_creditor ex_debitor ex_magister ex_uxor mors_subita',
  porch: 'officium_son youth_case protege_asks patron_petition slave_runs veterani_petition servus_chreste_comes profugus_reditus hostage_plea',
  court: 'decuma_charge centumviri_claque centumviri_attia dr_anguinum idom_public trial_speech ftrial_speech echo_pupil hg_soc_varius defixio_trial',
  camp: 'hg_adr_field hg_frig_wind hg_frig_east hg_syr_dawn hg_syr_tower rubicon frigidus comes_iazyges comes_cibalae comes_amisus comes_pluvia comes_semnones comes_limites comes_commodus hg_dec_beroe hwc_mithridates_chaeronea battle_crisis sacramentum rubicon_lost purple_lost purple_army hg_cann_water veterans_land qp_chest hg_pons_camp colq_zanticus hwc_dacia_bridge hwc_dacia_sarmizegetusa hwc_jewish_towns hwc_gaul_alesia hwc_servile_enna hwc_jugurtha_thala hwc_spartacus_vesuvius hwc_carrhae_desert cw_town comes_priscus usurper tribune_skirmish han_field han_field_won adrianople hwc_parthia2_revolt purple_passes hwc_goths_abritus evocatio cann_supplementum hwc_jewish_masada hg_dec_marsh comes_hadrianopolis',
  tent: 'war_hostage comes_sophonisba comes_supplex hwc_parthia2_armenia comes_marius oath_staff vis_parthamasiris',
  palace: 'caes_petitioner caes_donative palat_guard palat_widow coni_guard hg_bed_agrestis purple_contested vis_pipa colq_osroes rr_tiridates ct_consilium fw_plea_caesar infra_caesar prefect_ambition ct_petition ct_move_prefect ct_move_wife purple_guard rr_pharasmanes imp_informer seianus_offer consilium persec_court imperial_succession',
  temple: 'aedile_trophies hg_cap_hill urbs_curse pax_bellona vow_due omens_questioned gr_capitol fe_capitol',
  church: 'lapsed_return easter_baptism ordination christian_easter',
  theatre: 'scaena_riot',
  circus: 'echo_bread',
  arena: 'martyrs_arena familia_rudis',
  harbour: 'iter_mare_clausum afr_frumentum',
  ship: 'pirates_ransom pereg_pirates praedo_capti pirates_taken praedo_gothi',
  road: 'colq_bridge ver_vesuvius hg_cic_capena debt_gate iter_latrones iter_diploma ambush fe_galba',
  farm: 'otium_called contub_home treasure robigalia',
  town: 'veterani_war cann_oath hg_cann_busa hg_bed_mutina socius_rising',
  hall: 'ripa_throne',
  school: 'child_schoolmaster philosopher',
};
const FIX = new Map(Object.entries(FIXED).flatMap(([p, ids]) => ids.split(' ').map((id): [string, PlaceId] => [id, p as PlaceId])));

/** a matter told in several scenes under one id: each has its own ground, known by its title (data/vitae.ts) */
const BEAT: Record<string, PlaceId> = {
  'ruina What to Take': 'atrium', 'ruina The Last Dinner': 'dinner', 'ruina The Gate': 'road', 'ruina The Shoes': 'atrium', 'ruina A Day for the Senate': 'street', 'ruina Who Came': 'porch',
  'ruina The Count': 'camp', 'ruina The Door': 'porch', 'ruina The Father': 'porch', 'bankruptcy Bankrupt': 'forum', 'bankruptcy The Empty Rooms': 'atrium', 'bankruptcy Who Came': 'porch', 'vitae_medium What You Still Want': 'atrium',
};
const NIGHT = /\b(at night|by night|midnight|that night|first night|tonight|this night|in the night|after dark|in the dark|before dawn|before it is light|by lamplight|lamp-?light|the lamps|by torchlight|torches|the moon\b|moonlight|cannot sleep|you wake)\b/i;

/** places only the city of Rome has, and what stands for each of them in a town of another country */
const ELSEWHERE: Partial<Record<PlaceId, PlaceId>> = { forum: 'town', curia: 'study', court: 'hall', campus: 'town', circus: 'arena', street: 'town', porch: 'town', atrium: 'study', nursery: 'study', farm: 'town', tomb: 'tomb', garden: 'garden', palace: 'hall' };
type Map1 = Partial<Record<PlaceId, PlaceId>>;
/** what can be true where he is, for each kind of place, and what the page falls back on */
const HERE: Record<PlaceKind, { else: PlaceId; as: Map1 }> = {
  rome: { else: 'atrium', as: { hall: 'court', tent: 'study' } },
  home: { else: 'town', as: { forum: 'town', curia: 'study', campus: 'town', circus: 'arena', street: 'town', palace: 'study', court: 'town', porch: 'town', hall: 'town', tent: 'study' } },
  province: { else: 'hall', as: { ...ELSEWHERE, garden: 'study' } },
  staff: { else: 'camp', as: { ...ELSEWHERE, garden: 'tent', atrium: 'tent', nursery: 'tent', study: 'tent', curia: 'tent' } },
  post: { else: 'hall', as: ELSEWHERE },
  camp: { else: 'camp', as: { ...ELSEWHERE, garden: 'camp', atrium: 'tent', nursery: 'tent', study: 'tent', curia: 'tent', court: 'camp', palace: 'camp', campus: 'camp', forum: 'camp', hall: 'camp', dinner: 'tent', school: 'camp', street: 'camp', porch: 'camp', farm: 'camp' } },
  embassy: { else: 'palace', as: { ...ELSEWHERE, palace: 'palace', hall: 'palace', court: 'palace', forum: 'palace' } },
  court: { else: 'palace', as: { ...ELSEWHERE, palace: 'palace', hall: 'palace', court: 'palace', forum: 'palace' } },
  wedding: { else: 'palace', as: { ...ELSEWHERE, palace: 'palace', hall: 'palace', court: 'palace', forum: 'palace' } },
  season: { else: 'town', as: { ...ELSEWHERE, hall: 'town', court: 'town', palace: 'palace' } },
  school: { else: 'school', as: { ...ELSEWHERE, hall: 'town', court: 'school', palace: 'town' } },
  road: { else: 'road', as: { ...ELSEWHERE, atrium: 'tent', study: 'tent', curia: 'tent', nursery: 'tent', garden: 'tent', forum: 'road', street: 'town', palace: 'tent', porch: 'road' } },
  prisoner: { else: 'prison', as: { ...ELSEWHERE, atrium: 'prison', study: 'prison', curia: 'prison', nursery: 'prison', garden: 'prison', forum: 'prison', court: 'prison', street: 'prison', porch: 'prison', palace: 'prison', hall: 'prison', dinner: 'prison', baths: 'prison', theatre: 'prison', arena: 'prison', circus: 'prison', school: 'prison', temple: 'prison', church: 'prison', farm: 'prison', sickroom: 'prison', campus: 'prison' } },
  exile: { else: 'town', as: { ...ELSEWHERE, hall: 'town', court: 'study', palace: 'study', forum: 'study', campus: 'study', garden: 'garden', camp: 'town', tent: 'study' } },
};

/** The country round a pin on the map. */
export function landOf(at: Place): Land {
  const p = at.pin; if (at.kind === 'rome' || !p) return 'italy';
  if (p.lat < 33.6 || (p.lon > 35 && p.lat < 38.2)) return 'east';
  if (p.lat > 44.6 || (p.lat > 43 && p.lon > 14.5)) return 'north';
  if (p.lon > 18.8 || (p.lat < 38.4 && p.lon > 12.2 && p.lat > 36)) return 'greek'; // Greece, Asia, and Sicily's Greek cities
  return 'italy';
}
/** a place that the year does not have yet, or has no longer, gives way to its neighbour */
function inYear(p: PlaceId, year: number, abroad: boolean): PlaceId {
  if (p === 'church' && year < 313) return 'temple';
  if (p === 'temple' && year >= 392) return 'church'; // the altars are cold: Theodosius forbade the sacrifices in 391 and 392
  if (p === 'palace' && year < -27 && !abroad) return 'atrium';
  if (p === 'campus' && year >= 14) return 'curia'; // Tiberius gave the elections to the Senate
  if (p === 'arena' && year > 438) return 'circus';
  return p;
}
const strip = (t: string): string => t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const sign = (i?: string): string => (i ?? '').replace(/\uFE0F/g, '');

const STANDS = /\b(in|at|into|to|outside|through|across|before|round|down|up) (the |your |his |her |a |an |one of the )?$/i;
/** the kinds of place that are known by what is spoken of there and not by a word for the ground */
const TELLS: ReadonlySet<PlaceId> = new Set<PlaceId>(['study', 'atrium', 'camp', 'tent', 'sickroom', 'nursery', 'arena', 'circus']);

/** the place its words, its sign and its id point to, before asking where he is */
export function wordsPlace(e: Told, home = false): { place?: PlaceId; score: number } {
  const fixed = BEAT[`${e.id} ${e.title}`] ?? FIX.get(e.id); if (fixed) return { place: fixed, score: 99 };
  const text = strip(e.text), open = text.slice(0, 220), rest = text.slice(220, 900), at = SIGNS[sign(e.image)];
  let best: PlaceId | undefined, top = 0;
  for (const [p, w, re] of WORDS) {
    const all = new RegExp(re.source, 'gi'), count = (t: string): number => Math.min(2, (t.match(all) ?? []).length);
    // "in the Forum", "at the baths": a word with its place's own preposition says where we stand, not what is talked of
    const set = [...open.matchAll(all)].some((m) => STANDS.test(open.slice(Math.max(0, m.index - 16), m.index)) && !TELLS.has(p));
    let got = w * (count(e.title) * 2 + count(open) * 1.4 + count(rest) * 0.5 + (set ? 1 : 0)) + (at === p ? 4 : 0);
    if (home && (p === 'camp' || p === 'tent')) got *= 0.55;
    if (got > top) { top = got; best = p; }
  }
  return top >= 2.4 ? { place: best, score: top } : { place: at, score: 1 };
}

/** The place an event opens on. */
export function placeFor(s: GameState, e: Told, at: Place = placeOf(s)): PlaceId {
  const here = HERE[at.kind], tale = /^hg_/.test(e.id), said = wordsPlace(e, at.home && !tale), abroad = !at.home;
  let p = said.place ?? here.else;
  // a man at home in Rome goes to no camp of a sudden: only a matter that is all of war is shown there, or an hour of the
  // histories (hg_), which is told where it happened
  if (at.home && !tale && (p === 'camp' || p === 'tent') && said.score < 7) p = 'forum';
  p = here.as[p] ?? p; p = inYear(p, s.year, abroad && at.kind !== 'province');
  return here.as[p] ?? p;
}
const view = (s: GameState, place: PlaceId, land: Land, night: boolean): PlaceView => {
  const pc = player(s), r = rankOf(s, pc), home: PageView['home'] = isPrinceps(s) ? 3 : r >= 3 ? 2 : r >= 1 ? 1 : 0;
  return { place, land, season: SEASONS[s.month], night, home, border: !!pc.senator || hasHeld(pc, 'quaestor'), year: s.year };
};
/** business done by daylight: only its first words can make it night */
const BY_DAY: ReadonlySet<PlaceId> = new Set<PlaceId>(['curia', 'court', 'campus', 'circus', 'arena', 'theatre', 'forum', 'hall', 'church']);
/** What stands at the head of an event: the place, its country, its season and its hour. */
export function sceneOf(s: GameState, e: Told): PlaceView {
  const pe = s.pending[0], at = scenePlace(s, e.id, pe?.eventId === e.id ? pe.ctx : {}), place = placeFor(s, e, at);
  return view(s, place, landOf(at), NIGHT.test(e.title) || NIGHT.test(strip(e.text).slice(0, BY_DAY.has(place) ? 80 : 220)));
}
/** Where he is, for the head of the page while he is away from his house: none at Rome, where each page has its own strip. */
export function awayScene(s: GameState): PlaceView | undefined {
  const at = placeOf(s); if (at.kind === 'rome') return undefined;
  return view(s, HERE[at.kind].else, landOf(at), false);
}
