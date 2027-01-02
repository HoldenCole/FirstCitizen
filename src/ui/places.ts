// Where a matter comes to him: which of the drawn places (ui/placeArt.ts) stands at the head of an event, and behind the
// Actions page when he is away from Rome. One function answers for every event, from its id, its own words and picture,
// the year, and where the save says the man is (engine/place.ts). What an event says of its place counts first; the man's
// whereabouts decide what of it can be true (there is no Forum in Spain); and each kind of place has its own fallback.
import { FINES } from '../data/certFines';
import type { GameState } from '../engine/types';
import { ANNI_SERI } from '../data/anniSeri';
import { FORTUNA } from '../data/fortuna/index';
import { MAGNAE } from '../data/magnaeProvinciae';
import { airOf } from '../engine/sceneAir';
import { inFort } from '../engine/castellumState';
import { placeOf, scenePlace, type Place, type PlaceKind } from '../engine/place';
import { hasAtrium } from '../engine/house';
import { hasHeld, isPrinceps, player, rankOf } from '../engine/util';
import type { PageView, Season } from './pageArt';
import { evePlace } from '../engine/evePlace';
import type { Land, PlaceId, PlaceView } from './placeArt';
import { INDOORS } from './placeArt';
import { SIGNS } from './vignettes';

export const SEASONS: Season[] = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
/** what an event shows of itself: its id, its picture's sign, its title and its words */
export interface Told { id: string; image?: string; title: string; text: string }

/** the words that say where we are, each with its weight; the title counts three times, the opening twice */
const WORDS: [PlaceId, number, RegExp][] = [
  ['morning', 3.2, /\b(morning (greeting|call|callers|reception)|salutatio|the morning's callers|clients (crowd|wait|stand|fill|gather))\b/i],
  ['kitchen', 3.2, /\b(the kitchens?|the cook)\b/i],
  ['library', 3.2, /\b(library|librarian|book[- ]?rolls?|the historian|manuscript|the poet|poems?|copyists?|the philosophers?'s? books)\b/i],
  ['desk', 3.2, /\b(the accounts|account books|your books|ledgers?|your steward|moneylender|interest|creditors?|strongbox|a loan)\b/i],
  ['tavern', 3.2, /\b(taverns?|cookshops?|wine-?shops?|dice|the innkeeper's counter)\b/i],
  ['doorstep', 3.2, /\b(at your (own )?door|at the door|doorkeeper|the porter|on the (door)?step|waits outside|knocks?|knocking)\b/i],
  ['wedding', 3.6, /\b(the wedding (procession|day|torches)|bridal|the bride is (led|brought|carried))\b/i],
  ['rostra', 3, /\b(Rostra|contio|speaks? to the people|address(es)? the people|from the platform)\b/i],
  ['basilica', 3.2, /\b(Basilica (Porcia|Aemilia|Julia|Sempronia|Opimia|Ulpia)|the hundred men|Centumviral)\b/i],
  ['comitium', 3.2, /\b(steps of the (Curia|Senate house)|outside the (Curia|Senate)|before the Senate house|doors of the (Curia|Senate house))\b/i],
  ['steps', 3.2, /\b(altar|sacrific\w+|temple steps|steps of the temple|entrails|the victim|haruspex)\b/i],
  ['docks', 3.2, /\b(the docks|quays?|warehouses?|wharf|Ostia|stevedores?|unload\w*|cargo)\b/i],
  ['yard', 3.2, /\b(bailiff|overseer|vintage|the press|farmyard|slaves in the fields|barley|the steading)\b/i],
  ['highway', 3.2, /\b(milestones?|via Appia|the Appian Way|the high road|your carriage)\b/i],
  ['watchfires', 3.2, /\b(watch-?fires?|camp-?fires?|night watch|sentries|sentry|the fires|asleep on (guard|watch))\b/i],
  ['siege', 3.2, /\b(siege|besieg\w+|battering|the ram|siege-?works|the ramp|engines|storm the|the breach|scaling)\b/i],
  ['river', 3.2, /\b(the Rhine|the Danube|the Euphrates|the river|the far bank|river bank|the bridge|the ford)\b/i],
  ['field', 3.2, /\b(line of battle|battle ?lines?|the enemy's? (line|horse|cavalry)|drawn up|the left wing|the right wing|the battle)\b/i],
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
  docks: 'ori_arr_shields ori_ale_riot',
  atrium: 'inim_mater intro intro_child intro_heir inst_home adoptio_ortus hospitium_refuge memoria_hostage_gift child_whisper sulla_proscription christian_household foster_brother hg_tib_marcia cotidie_magister house_disappointed first_beard mask_titulus foster_freedom foster_heir senex_will child_toga puer_toga lib_kin_venia virgo_dowry hg_cat_freedman heres_novus filia_box hg_soc_drusus captatio_will amici_will filia_bundle vestal_lot scaena_son death_in_family mask_funeral foster_death arcanum omen aet_corpus heir_comes_of_age intro_faith council_quarrel aet_patet aet_sexaginta pater_claves rival_plan_done lib_candida stage_atrium stage_heir ruina prim_imago prim_municipes canis_mors house_prodigy avus_knee sessio aevi_obses aevi_amita prim_presbyter abroad_hospes aevi_corinthus child_prodigy',
  study: 'al_legatum sol_quis ori_arp_cicero ori_news ori_left ori_war ori_med_rights ori_ant_germanicus ori_lug_postumus ori_lon_hadrian av_book door_verginius door_tigellinus door_philippus lis_servus_3 prim_crater_2 filius_rooms lis_test_3 lis_fama_4 lis_mors lis_funus lis_liberi ubi_galba ubi_table ubi_cheer mores_hard mores_frank_2 mores_close hora_scaurus hora_sulla post_recalled hg_liber_august hg_liber_last price_letter caes_letter caes_legacy colq_island private_legion decuma_alms own_toga follis_census cw_defector tribune_general urbs_tomb tribune_vespasian dac_tribunus venture_moment inst_mors inst_clades spolia_claim son_toga merchant_venture sea_loan dos_suit bankruptcy sold_small persec_book edict_milan nicaea_news magister_offer ext_news_answer fides_regum trial_laudatores trial_witness praevaricatio centumviri_brief trial_slaves iudex inst_offer mater_letter imper_brigade imper_bath imper_foundling imper_village imp_frontier brit_revolt donatists nova_roma julian_dead julian_temples rc_slander epitaph lib_titulus wife_leaves alimenta edict_prices defend_enemy laud_return vox_widow_3 abroad_refuge tutor_will inim_finis exs_anulus abroad_court_exile throne_ring throne_again throne_exile throne_reward vidua_filius fin_plot lib_kin_caupona orb_tabulae orb_quaestio orb_nuptiae orb_ludus filius_clue balneae_strepitus hg_bed_echo exile_letters purple_island feud_informer court_post regis_mors ext_secret_answer post_offer king_needs protector_plea ripa_brittunculi sec_bribe ac_renuntiatio tie_letter tie_reply amicus_senex amicus_obit colq_nisibis comes_invitatio comes_contubernium lc_letter hostage_letter civ_ask friend_in_rome athens_letter persecution_orders governor_denounced testamentum caecus dynast_call burial_palatine persec_acts expositio_dies veterani_marsh veterani_vote tiro_graduate camp_letter regum_nuptiae aula_litterae exs_pupils memoria_rex memoria_heir vidua_litterae belli_hospes inst_letter inst_chance inst_wife inst_free inst_fellow inst_gift inst_old inst_bellum inst_heir inst_refugium merc_epistula ambition_done filius_proof filia_letters filia_answer mates_letter hg_ant_letter caes_secretary puer_signa puer_re_regent praet_letter lib_kin_epistula orb_tiberius orb_gaius orb_vesperae orb_marius orb_caesar orb_tresviri orb_actium orb_idus orb_cicero orb_ephebus pater_sigillum pater_epistula inim_codicilli letter offer_client hg_cic_plancius stone_theatre lib_kin_testamentum lib_kin_manus pater_procul tiro_t_office honorarium_accuser senate_recall quoted an_letter pater_consilium pater_anulus tribune_posting gal_client pact_strain dynast_offer friend_race feud_bill elder_arbiter famous_case jury_duty kin_trial rc_bribe luctus_gentium kin_turns son_debts memoria_rex_cold tres_fallen sella_away lex_julia youth_surety kin_son_command follis_praetor vitae_medium lib_iusiurandum idom_son_charged aemulus_dies foster_wedding sodalitas uxor_pit jugurtha_gold tiro_commend idom_woman_charged captatio_offer foster_son prim_brachium prim_brachium_2 aevi_corinthus_2 aevi_hortus_2 aevi_epigramma_2 aevi_sabbata_2 aet_dictum id_ides npc_princeps pue_tut5 cani_battle cani_wrong_name cani_knife cani_likeness verna_tired verna_dies',
  curia: 'ori_lug_claudius hg_tri_wall discessio deification deification_mine palat_senate pg_rhodes filibuster_against filibuster_day purple_memory pax_isthmia hg_syr_kneel adoptio_aversus lr_pharnaces vis_eumenes afr_syphax pg_philip cat_friends arb_rule pg_galba pg_carthage inv_honours hg_bib_cato hg_bib_oath hg_cat_reply gr_achaios_vote regius_release republic_saved rr_meherdates cg_alans agnomen dictator_crisis hg_cat_statue hg_arc_words foreign_envoys vis_saturninus triumph_veto extraordinary_offer imp_famine arb_seat rr_juba arb_door cg_euphrates han_varro altar_symmachus altar_victory provincial_embassy interregnum imp_divine deification proconsul_lot province_lots altercatio hg_soc_sagum tst_cyprus lr_libyssa cg_arabia cg_chatti cg_commagene cg_parthicus cg_probus tst_bithynia tst_cyrene vis_phrygia vis_demetrius pax_fetiales gr_graeci_150 gr_massilia_218 gr_fides_191 hg_cat_letters inv_coalition mig_curia vis_dacians maiestas_sententia gr_hiero_216 quaestor_lots proscriptions gr_flaccus_125 cg_dacia nota_given abroad_legatio_offer adulatio_flood fe_reckoning purple_senate suffect_offer ct_move_stoic ac_delator cg_goths cg_sarmatians fw_plea rival_invective sententia_first pedarius_walk child_papirius decius_censor maiden_speech haruspices mask_exposed seianus_stairs suff_canvass_result maiestas_cited maiestas_echo adulatio_gauls adulatio_thanks sella_vote sella_charge elder_embassy regum_suspicio cat_pater lib_curia curia_lacessit tres_fasces triumph_ornaments vis_auletes dr_diviciacus echo_against puer_curia became_princeps vox_noble_1 deditio suff_tabella infra_lectio prodigy magna_mater catiline_debate cat_oration eugenius_rome apotheosis_witness pg_athens command_assigned aet_primus pater_verbum gal_house hg_fin_hall hg_res_give hg_res_name hg_aug_will',
  forum: 'mores_frank hg_alt_out hg_bib_syria ovation veterans hg_cat_pit vis_hormizd hg_cic_stones seianus_fall hg_dec_fallen hg_tib_informer rc_endorse pverdict_council tiro_exile cat_laeca farmer_hands bacchanalia scu_threat crisis_begins vis_tiridates vis_herod morbus_onset senex_bride child_famous id_proscribed id_spoils fe_forum echo_kept nundinae hg_cap_dagger han_relief dac_caput heir_passed tabulae_novae post_day post_ends post_city post_service rival_funeral lib_delectus aemulus_glory idom_son_rumour tiro_pick forum_statue',
  campus: 'ori_bov_gate hg_tab_wax hg_tab_count hg_tab_narrow election_lost polling_day election_won morbus_campus cat_election han_election lustrum polling_baskets kin_stands_result hg_pun_spain prima_linea prima_funis prima_extrema',
  street: 'pur_testis pur_servus pur_fur pur_duo pur_rex_exilium pur_rex_mercator pur_rex_pax pur_rex_heres al_stips pur_leo pur_pestis al_ala voc_march voc_cart voc_table voc_corn voc_fever voc_rider voc_debt voc_omen voc_offer_people pue_ab_gauls pue_ab_letter pue_ab_spoils pue_ab_doctor pue_ab_buried gra_verbum gra_noctu intro_orbus intro_solus sol_domi sol_olim sol_toga sol_par ori_arp_vote ori_ita_trajan ori_ath_hadrian ori_ita_viriathus kin_taken com_street pue_sign pue_stone pue_poem pue_guest pue_scales door_sejanus lis_nomen_2 pue_master cani_story hg_act_door hg_aug_musa hg_res_door lis_test_1 lis_limes_1 lis_limes_6 lis_servus_1 lis_vici lis_victus lis_comitia ubi_capitol hora_crassus hora_nasica insidiae hg_stars_notice day_court_after hg_theo_entry hg_capta_gate hg_ala_ration hg_van_leo hg_alt_praetextatus sold_small egen_cloak egen_cobbler egen_dole egen_silver hg_arc_feast hg_soc_bier hg_tet_maxentius hg_tet_books poet_verses lib_tessera hg_cap_streets vis_ptolemy6 child_lost veterani_poached lib_ludus street_beat hg_pons_corn plague pestilence antonine_plague hg_cic_house assassination_plot tiber_flood hg_tra_entry walls_mock mates_last hg_cat_lamps grain_riot walls_paint backlash_plot su_march su_terror_sullan han_mourning hg_dec_news canvass_escort hg_bib_last echo_story rival_smear hg_syr_statues hg_tib_piso hg_tib_bronze hg_tib_ladder hg_tib_ropes echo_verse youth_son coni_nerve inim_funus lib_kin_rus hg_pons_entry hg_pons_gate capt_home hg_tri_birthday hg_tribute_boy hg_capta_vessels fire_insula street_gang imp_fire grain_famine compitalia street_start earthquake aedile_weights aedile_brigade familia_streets veterani_street board_portico aet_pons hum_debitum hum_incendium mater_basket servus_shop hg_tri_boards ver_ruina ver_idus caes_walk egen_rent egen_baker vox_widow_1 vox_widow_2 lib_kin_ornatrix lib_kin_pompa lib_kin_dos lib_kin_hasta meet_christian youth_love_after fest_megalesia cotidie reditus_home hum_patronus hum_sponsa hum_libertus stage_gate stage_way stage_bier prim_paries prim_paries_2 prim_incendium prim_incendium_2 prim_anulus_2 prim_pondus prim_pondus_2 prim_imago_2 aevi_medicus aevi_medicus_2 aevi_aqua aevi_aqua_2 aevi_octava aevi_octava_2 aevi_creta aevi_osculum aevi_osculum_2 aevi_pensio aevi_punctum_2 aevi_scalptor aevi_milesimus aevi_codices_2 aevi_scholaris aevi_poenulus aevi_poenulus_2 aevi_cerasus aevi_cerasus_2 aevi_aurelii aevi_aurelii_2 aevi_epigramma aevi_manes aevi_sabbata aevi_creta_2 aevi_rasor aevi_vitrum aevi_vitrum_2 aevi_stagnum aevi_lucerna aevi_lucerna_2 hg_med_athens hg_med_alexandria hg_fin_triumphs triumph vis_zenobia ver_triumphus child_triumph hg_tib_masks hg_capta_third hg_bib_walls prim_indicium_2 prim_indicium fama_name aevi_punctum aevi_aratrum aevi_aratrum_2 aevi_gladiator aevi_gladiator_2 aevi_pensio_2 hg_pun_gates hg_pun_slaves hg_as_chisel hg_as_leaving hg_as_baths hg_as_prices pue_hen pue_girl pue_foe1s pue_foe2s pue_foe4s pue_pal3 pue_pal3s pue_pal4s pue_snow pue_brand pue_nuts pue_body cani_roof honos_end',
  baths: 'pur_vicies hora_cato balneae_sermo court_plot balneae_cenipeta balneae_veteranus balneae_hadrian balneae_hadrian_crowd balneae_comitatus balneae_mixta lib_balneum echo_soldier egen_creditor inim_balneum an_soldiers cst_bath pue_scar pue_lip',
  dinner: 'pro_venit al_culpa al_verum gra_avis ori_first ori_arp_marius ori_lug_vienna door_maxentius_306 door_otho door_catiline door_drusus prim_fugitivus_2 lis_pax ubi_sulpicius mores_close_2 caes_taster filius_mimic drink black_banquet uxor_sold imper_joke father_line kin_brother_share follower_poached balneae_cenipeta_rumor feud_dinner court_dinner fest_saturnalia abroad_court_table prov_notable boni_combine convivium ripa_feast ac_test conviva_crystal conviva_gold tie_table gr_achaios_talk aemulus_offer aemulus_slight athens_home urbs_bronzes pverdict_broker tiro_t_dinner circus_caesar_dine child_friend_dinner fe_table heir_table lib_cena uxor_enemy filius_table filius_after caes_cousin caes_friend caes_dinner lib_kin_jug tutor_lanx comes_syphax dinner_invitation caristia prim_argentum prim_vocales prim_lectus_2 prim_argentum_2 aevi_plausor aevi_purpura_2 hg_sal_pompey aet_fides youth_surety_grudge prim_abacus_2 pue_song hg_act_music cani_nine ira_raised ira_after',
  garden: 'amor_vox ori_car_cyprian hg_xn_gardens kin_feud mores_hard_2 hora_crassus_o hora_cicero canis_puppy daughter_heart child_dog nubilis virgo_vow youth_love vis_cleopatra vis_syrians regius_son profugus_filius vicinus_boy_quarrel vicinus_boy_latin son_freedwoman pact_offer canis_thief child_omen orb_terminus orb_spectaculum orb_ficus orb_murus orb_hortus orb_heredes orb_reditus orb_fructus orb_arbiter comes_indi aevi_hortus aevi_amita_2 hg_sal_boy pue_bride pue_foe1 pue_pal1 pue_bro4 pue_crow cani_thirty cani_bench cani_bones',
  tomb: 'ori_pom_fight ex_inimicus ex_alumnus ex_creditor ex_debitor ex_magister ex_uxor mors_subita succession fest_parentalia parentalia_friends martyr_relics defixio_offer burial_bones luctus_parentalia expositio_memoria lib_heres mater_end ex_patronus exsequiae hg_dec_fabian prim_verbum_2 cst_club hg_tib_ashes pue_tomb',
  court: 'ori_syr_verres door_pliny door_clodius_against door_clodius_for lis_test_7 lis_limes_7 lis_nomen_7 lis_fama_7 lis_servus_7 day_court day_court_claim day_court_urn decuma_charge dr_anguinum idom_public echo_pupil hg_soc_varius defixio_trial prosecuted trial_day trial_verdict praetor_trial trial_jury oath_lapis urbs_accusers board_claim gr_trials backlash_charge caes_advocate christian_denounced calumnia reditus_strike casus_causa ver_absolvo lib_ius lib_ingratus trial_turn honos_2',
  camp: 'cas_fossa cas_puteus cas_ignis cas_laus cas_lingua cas_nomen cas_vicina tab_equi tab_speculator tab_gradus0 tab_sal tab_captivus tab_equus tab_hospes tab_toga tab_finis ori_camp hg_cann_water hg_st_oath hg_act_shore triumph_request hg_ale_women hg_ale_lost moment_ditch moment_mules moment_boots moment_shot id_philippi hg_adr_field hg_frig_wind hg_frig_east hg_syr_dawn frigidus comes_iazyges comes_cibalae comes_amisus comes_pluvia comes_semnones comes_limites comes_commodus battle_price hg_dec_beroe hwc_mithridates_chaeronea battle_crisis sacramentum rubicon_lost purple_lost purple_army veterans_land qp_chest colq_zanticus hwc_jewish_towns hwc_servile_enna hwc_jugurtha_thala hwc_spartacus_vesuvius hwc_carrhae_desert cw_town comes_priscus usurper tribune_skirmish adrianople hwc_parthia2_revolt purple_passes hwc_goths_abritus cann_supplementum hg_dec_marsh urbs_spolia vis_caratacus colq_emesa battle trib_quarrel troops_acclaim purple_alone tl_rising mutiny winter_where limes_market limes_deserter limes_noble limes_raid tumultus_milites hwc_numantia_treaty hwc_numantia_discipline hwc_cimbri_arausio hwc_cimbri_respite hwc_cimbri_aquae hwc_lucullus_cabira hwc_lucullus_mutiny hwc_gaul_sambre hwc_social_samnium hwc_spartacus_consuls_beaten hwc_spartacus_decimation hwc_spartacus_silarus hwc_sertorius_fawn tie_door comes_insidiae comes_limes hier_aelia legate_trapped legate_victory legate_blunder army_sacrifice christian_soldiers hiberna_held contub_patron capt_peril_cimbri capt_peril_fire capt_peril_crixus han_captive clades_mancinus_2 clades_carrhae_1 clades_varus_3 clades_abritus_3 soldier_promotion soldier_discharge soldier_orders camp_cruel_centurion camp_soothsayer season_muster season_end moment_supply offer_follow offer_crack offer_prefect cann_decree cann_petition cann_scipio comes_sucro comes_disciplina comes_tiara comes_zela comes_lorica comes_oescus comes_lues comes_castra comes_rex comes_petra comes_satala comes_caucasus dac_tapae dac_rex hg_cann_quarrel hg_gal_narbo hg_dan_caesars hg_dan_altar hg_tzi_prayer novicius_pay novicius_cudgels novicius_corn fundus_bos fundus_vicinus chickens post_military rr_parthamaspates jugurtha_numantia dies_redit milvian_vision enemy_envoys throne_envoys novicius_dilectus novicius_dilectus_2 novicius_gladius novicius_gladius_2 novicius_vacatio novicius_scutum_2 novicius_interpres novicius_equus novicius_ager_2 novicius_nomen novicius_nomen_2 novicius_horreum novicius_horreum_2 novicius_lingua_2 cst_pay cst_strength cst_roll cst_roses hg_st_oath hg_st_varus hg_st_york hg_st_hadrian hg_st_numantia ripa_games ripa_surgeon aevi_elephas aevi_sexennis_2 aevi_altera aevi_altera_2 aevi_imagines_2 aevi_aes aevi_quattuor aevi_capita aevi_capita_2 hg_med_cannae hg_med_dexippus hg_fin_roots colq_juthungi hg_st_sejanus hg_act_oath hg_act_eve hg_res_lot',
  tent: 'cas_chirurgus tab_aestus tab_gradus1 tab_gradus2 tab_advent tab_epistula tab_cuius tab_munus tab_locus tab_sella intro_castra column_offer aevi_sexennis hg_sal_dinner hg_fin_oath hg_zam_spies hg_zam_lost moment_dream moment_gift war_hostage comes_sophonisba comes_supplex hwc_parthia2_armenia comes_marius oath_staff vis_parthamasiris hg_tzi_milan comes_battarius purple_march purple_bribe cw_legate_wavers staff_extortion army_murmurs hwc_jugurtha_bocchus hwc_jugurtha_gold hwc_cimbri_noreia hwc_cimbri_vercellae hwc_mithridates_dardanus hwc_mithridates_vespers hwc_lucullus_chalcedon hwc_gaul_revolt hwc_hannibal_delay hwc_hannibal_metaurus hwc_social_citizenship hwc_goths_beroe hwc_sertorius_perperna hwc_servile_king foreign_terms lr_petra hiberna_siege decimatio_camp belli_dux regcons_jugurtha_numantia regcons_diviciacus_helvetii regcons_artavasdes_carrhae regcons_masinissa_zama hg_bed_tents contub_kin contubernalis fundus_mater interpres_letter comes_sapor comes_longinus comes_valens comes_constantia comes_argentocoxus comes_carthago dac_thesaurus clades_varus_1 hg_tem_council limes_tablets stage_wing stage_dawn novicius_interpres_2 novicius_lingua ripa_interpreter aevi_mel aevi_quattuor_2 hg_fin_dinner hg_fin_phil1 moment_guard regcons_eporedorix_revolt intro_centurio',
  palace: 'ori_col_franks ori_sir_decius ori_ita_hadrian ori_ale_vespasian ori_tarr_augustus door_maxentius_312 door_constantine door_diocletian caes_petitioner vox_fav_1 vox_fav_2 vox_fav_3 vox_fav_4 vox_fav_5 caes_donative palat_guard palat_widow coni_guard hg_bed_agrestis purple_contested vis_pipa colq_osroes rr_tiridates ct_consilium fw_plea_caesar prefect_ambition ct_petition ct_move_prefect ct_move_wife purple_guard rr_pharasmanes imp_informer seianus_offer consilium persec_court imperial_succession colq_ganna vis_diegis rr_aoric vox_noble_2 vox_noble_3 vox_town_1 vox_town_2 vox_town_3 purple_debt imperial_legate_offer coni_thanks edge_samos throne_tribune throne_dagger puer_re_cousin puer_re_names puer_regent puer_ring aula_nuptiae aula_partes aula_intro hum_gratia hum_nomen caes_statue guard_coup abroad_audience abroad_court_envoy abroad_court_counsel abroad_court_recall abroad_court_letter abroad_court_tutor ct_move_freedman ct_move_heir ac_salutatio ac_new_reign colq_kings vis_tricennalia hg_tra_plotina hg_arc_face throne_bones throne_papers purple_fallen throne_known foreign_consilium rr_vonones comes_herodes comes_stragulum scaena_stage colq_persae colq_alexandria',
  temple: 'ori_eph_antony finis_collegii lis_test_6 hg_pun_gone gg_aventine aedile_trophies hg_cap_hill urbs_curse pax_bellona vow_due omens_questioned gr_capitol fe_capitol comes_laurea deus_hospitis imperial_vows hg_tra_departure secular_games domus_pontiffs hg_tib_letter iter_votum temple_trouble vestal_scandal senate_enrolled pm_race hier_pompeius vow_falls_due temple_dedication feriae_flaw vestal_accused comes_basilides comes_apis hg_mar_asculum hg_cap_stone hg_cap_custos hg_syr_sphere lib_kin_insula orb_bellum hg_sacr_law aevi_bocchus aevi_bocchus_2 hg_fin_door',
  church: 'hg_xn_lateran hg_xn_sicininus nicaea_legates duo_episcopi gub_bishop lapsed_return easter_baptism ordination christian_easter bishop_election bishop_court nicaea papal_election episc_hearing episc_asylum episc_penance episc_manumit circus_bishop',
  theatre: 'pur_scaena ori_ant_theatre ori_ant_persians scaena_riot comes_isthmus comes_theatrum rr_agrippa vis_frisii theatre_verdict comes_mytilene hg_bed_ceres hg_ant_theatre caes_theatre comes_antiochia',
  circus: 'pur_vates honos_ludi hora_tacitus echo_bread comes_circus chariot_races race_laps race_turn race_end circus_colour circus_crash circus_caesar_ask circus_cheer circus_hiss hg_pons_circus hg_tet_vicennalia hg_ala_price',
  arena: 'ori_car_maxentius martyrs_arena familia_rudis dac_ludi vis_indians games_hitch amphitheatrum coni_day puer_cousin',
  harbour: 'voc_offer_trade ori_car_piso ori_put_bridge ori_syr_franks ori_tarr_franks ori_lon_light door_scipio hora_laelius iter_mare_clausum afr_frumentum edge_oceanus hwc_gaul_britannia praedo_ultio comes_corbulo pirates_freed comes_pharos merc_merx merc_portorium novicius_lilybaeum cann_release exs_island aevi_harena aevi_delator_2 aevi_stagnum_2',
  ship: 'classis_pugna hg_act_line hg_act_water pirates_ransom pereg_pirates praedo_capti pirates_taken praedo_gothi edge_thule iter_tempestas comes_thalamegos',
  road: 'pue_ab_road ori_pom_end ori_tarr_galba ori_med_alamanni door_caesar lis_limes_5 moment_water hora_scaevola ver_vesuvius hg_cic_capena debt_gate iter_latrones iter_diploma ambush fe_galba comes_pons clades_war_end civil_war hwc_hannibal_trasimene comes_caledonia hiberna_march clades_varus_2 cann_home fe_bedriacum novicius_march trib_road iter_viator prov_bandits ripa_arrian ripa_ptolemy ripa_iazyges hwc_parthia2_ctesiphon comes_edessa imper_road regum_pompa regcons_volux_bocchus comes_ravenna comes_lectica comes_leo merc_bellum post_ambush hg_ant_river throne_gate novicius_ariminum novicius_tannetum vicinus_farewell stage_road hwc_aristonicus_leucae hg_st_valerian aevi_obses_2 aevi_mel_2 hg_fin_appia familia_breakout ex_home',
  farm: 'gra_aper ori_arr_catilina case_boundary lis_test_2 lis_limes_2 lis_limes_3 lis_limes_4 hora_cato_e hora_pliny hora_spurinna otium_called contub_home treasure robigalia gr_achaios_hunt expositio_reditus otium_visitors aedile_graziers novicius_vibo prov_famine prim_signum aevi_vilicus aevi_vilicus_2 pue_tut4 pue_soil2 pue_soil4 gub_guest cani_olives',
  town: 'tab_tributum ori_governor ori_col_postumus ori_ale_bruchion ori_lug_fire ori_ant_quake ori_uti_cato ori_med_cremona ori_eph_goths ori_ale_caracalla hg_as_gold hg_as_gold_again veterani_war cann_oath hg_cann_busa hg_bed_mutina socius_rising merc_filius edict_caracalla province_patron comes_terrae_motus cann_archimedes comes_stagnum hg_dan_carnuntum hg_syr_sand hier_petronius comes_ctesiphon comes_sabinus comes_serapis comes_tyana comes_lucullus novicius_placentia novicius_mutina abroad_court_trader abroad_visit_sights plague_abroad orb_cannae orb_febris orb_sulla orb_princeps orb_princeps2 orb_princeps3 orb_princeps4 orb_social orb_zama orb_furnus tumultus_seditio hwc_social_asculum gr_massilia_exile munera hg_bed_baths hg_ant_mariades clades_mancinus_feast comes_athenae hwc_aristonicus_springs cst_wife cst_seal hg_st_aurelii ripa_captive hg_st_ides hg_fin_letters gub_arrival gub_wheat',
  school: 'pur_magister sol_praemium via_magister child_schoolmaster philosopher pereg_bench child_bully rhodes child_prince child_prize orb_corona aevi_delator pue_last pue_foe2 pue_foe5 pue_bro1 pue_voice pue_xn2',
  morning: 'ori_patron magnus_repulsa salutatio morning_crowd foreign_door protege_asks officium_son burial_veterans veterani_petition king_offer promise_ask promise_due clients_adrift old_friend hortensia_list tiro_t_names tiro_t_law tiro_t_canvass sella_helvidius expositio_alumnus aet_premit vis_massiva rival_terms jugurtha_commission idom_council operae elder_pupil patron_petition hostage_plea feud_begins feud_clients follower_ask follower_offer dynast_ask xenia kin_canvass honorarium_gift kin_stands allied_envoys youth_surety_repaid suff_canvass scaena_star casus_cliens pater_sella favour_asked rival_letters persec_son inv_friend divinatio tribules publicani lib_kin_hilarus patron_city veterani_patron faction_leader nuptiae_petitio lib_annus mater_name kin_post familia_offer familia_hire familia_lend circus_masters matrons_appeal ftrial_charge last_case circus_star scaena_laberius lib_kin_taberna prim_syngrapha prim_verbum prim_ficus_2 urbs_memor',
  doorstep: 'pur_rex_tributum pur_iudex al_domus voc_offer_arms sol_causa amor_finis amor_rivalis ori_cap_end cert_finis com_box com_land com_whistle av_other av_shield door_tiberius prim_crater lib_kin_after pue_tut2 pue_tut3 lis_test_5 lis_fama_5 hg_pun_tarentum capt_door hg_tib_book hospitium_shelter acq_meet_client youth_case regis_aurum captatores traditor library_offer backlash_riot hg_cat_dawn hg_son_home lib_pretium servus_chreste_comes mates_door echo_witness ver_accusator palat_family egen_porter lib_porta slave_runs hospitium_visit ex_contubernalis amicus_mortuus echo_tribe sterilitas_marcia tiro_t_letter profugus_reditus court_suspicion trial_friend vicinus_token witness_returns oath_ruin oath_truth infra_nobilis acq_back_client gr_achaios lib_vocat regius_plot heir_calls domus_auction pignoris_capio veterani_farmer acq_back_centurion lib_nola lib_kin_lana hg_capta_marcella cann_reditus vis_tigranes pverdict_thanks dac_bicilis aet_vicus echo_thanks egen_basket lib_kin_lamp exile_ends scaena_ban hg_alt_out_of_rome aet_abit lib_iuvenis hospitium_offer hostage_friend regius_arrives vicinus_boy_home prim_vocales_2 prim_signum_2 prim_anulus prim_cista_2 prim_abacus prim_arcula_2 prim_municipes_2 aevi_pexus aevi_pexus_2 aevi_scalptor_2 aevi_milesimus_2 aevi_harena_2 aevi_manes_2 aevi_codices cat_clodius_friend sponsa_loquitur prim_oratiuncula hg_as_nummi hg_as_bound pue_post pue_letter pue_foe4 pue_foe5s pue_shop2 pue_soil3 pue_bro3 pue_tooth pue_r_pal heres_post cani_chest',
  kitchen: 'verna_nurse hg_med_osca sumptuary_lictor inim_causa conviva_fare prim_presbyter_2 aevi_plausor_2 aevi_coquus aevi_coquus_2 hg_fin_name hg_as_runaway pue_pal2s pue_soil1 pue_mat2 pue_mat4 pue_cat pue_pal2 cani_keys verna_next',
  tavern: 'pur_hospes cas_alea ori_father lis_nomen_1 lis_nomen_6 taberna_felis iter_caupona tiro_t_son mates_story lib_kin_sua prim_ficus cst_birthday cst_bronze aevi_peregrinus aevi_peregrinus_2 acq_meet_centurion hg_as_sailor pue_liar pue_shop1 pue_shop3 pue_shop4 pue_shop5 pue_wine',
  runners: 'id_lupercalia fest_lupercalia',
  wedding: 'nuptiae_deductio nuptiae_meae',
  roofs: 'pue_foe3s',
  bank: 'pue_ab_rower gra_sigillum pue_foe3 pue_swim pue_secret pue_eels pue_crane cani_swim',
  mars: 'pur_pullus pue_recruit pue_race pue_horse prodigy_noticed',
  watchfires: 'cas_vigil cas_stipendium cas_lupi cas_vinum cas_captus cas_raid tab_tessera ori_lon_york trib_watch clades_cannae_3 clades_carrhae_3 contub_grudge eclipse tent_saving clades_mancinus_1 cann_camps hg_pons_camp hg_bed_brixellum hg_bed_night hwc_jugurtha_yoke hg_gal_icelus hg_dec_philippopolis throne_field novicius_galli novicius_rounds novicius_vacatio_2 novicius_scutum cst_vault aevi_elephas_2 aevi_furnus aevi_furnus_2 aevi_tuba hg_fin_draft novicius_ager',
  river: 'pur_pons cas_inundatio tab_pullus tab_charta ori_sir_irenaeus ori_col_trajan hg_xn_mincio moment_bridge limes_kin ripa_throne comes_vallum dac_pons hwc_dacia_bridge hwc_dacia_winter_raid rubicon comes_hadrianopolis hg_mar_tolenus hg_gal_marines ripa_market ripa_land ripa_vannius ripa_raid ripa_grievance ripa_ice ripa_transdanubians ripa_hostages ripa_son ripa_toll ripa_hermunduri ripa_nisibis hwc_lucullus_lycus hwc_gaul_helvetii hwc_hannibal_trebia hwc_social_consul_dead hwc_batavi_cerialis comes_signa comes_nilus comes_zeugma comes_fuscus dr_mona edge_philae hg_pons_wall novicius_river clades_arausio_1 clades_arausio_3 hg_dec_terms novicius_equus_2 aevi_aes_2 aevi_tuba_2 hg_med_ferry colq_bridge ripa_grain ripa_stone gub_peace',
  siege: 'ori_ath_sulla hg_syr_tower hg_med_numantia siege_storm hwc_numantia_wall hwc_numantia_fall hwc_mithridates_athens hwc_gaul_alesia hwc_jewish_jerusalem hwc_jewish_masada hwc_dacia_sarmizegetusa cann_engines moment_engineers town_falls evocatio comes_hatra comes_palmyra comes_numantia gr_massilia_siege hg_hier_tower tent_wound young_crown hg_hier_dam hg_tem_fire hwc_lucullus_cyzicus hwc_batavi_vetera hwc_servile_tauromenium hwc_sertorius_lauro comes_signum regcons_antiochus_jerusalem hg_tem_wall hg_tem_ring hg_tem_upper hg_syr_engines clades_mancinus_3 cann_artemis urbs_capta hwc_aristonicus_stratonicea',
  chamber: 'egen_lamp prim_syngrapha_2 dream comes_babylon lis_nomen_3 lis_fama_3 lis_servus_5 pue_measure pue_cloak pue_pal1s pue_greek1 pue_greek2 pue_greek3 pue_greek4 pue_mat1 pue_r_mat hg_fin_utica propos_try propos_met throne_passed wife_counsel child_lemuria child_masks ver_damno sec_freedom lib_tacet valetudo wife_rumour uxor_clay sterilitas_offer feud_rumour adoptio_vacua luctus_annus conspiracy melancholy burial_dream throne_box puer_night palat_night election_eve senate_eve morbus_fit puer_order prim_cista prim_fugitivus prim_lectus prim_arcula aevi_purpura aevi_rasor_2 heres_mane cani_teeth cani_bed cani_cough cani_fever verna_nurse_last',
  loom: 'amor_sponsa lis_fama_2 mother_marriage wife_quarrel birth_nurse matrons_intelligence wife_salon_move child_stepfather soror_sponsalia soror_internuntia soror_vidua near_asks near_given near_quarrel sterilitas_adopt wife_intercedes child_tablet noverca nuptiae_dies aevi_numeria aevi_numeria_2 cani_burn ira_accuses ',
  desk: 'via_labor ori_uti_burned ori_pom_quake ori_med_peace ori_syr_slaves ori_car_tacfarinas door_cicero_warn door_gaius lib_negotium lis_test_4 lis_nomen_4 lis_nomen_5 lis_servus_6 hora_verginius officium_loan kin_loan bribe_offer loan_repaid debt_due bailiff_caught steward_theft infra_accounts tutela_named tutela_account credit_crisis foster_savings father_debts lib_census regius_debts slave_unrest loan_request friend_loan last_accounts equestrian_status debtor_default filius_offer tiro_t_accounts usura_ask usura_default ingratus freedman_fortune partes_offer brit_call brit_offer uxor_bad uxor_stamp servus_sold cw_pressure client_in_trouble infra_caesar decuma_offer fideicommissum witness_theirs trial_grudge kin_brother_turns acq_meet_informer acq_back_informer sec_slave horoscope_found water_theft praet_games freedman_estate partes_ask suff_tertia echo_villa servus_offer sea_overdue board_coin tutela_year foster_son_rise defixio_found libera_legatio follis_crown servus_chreste echo_clerk echo_paper lib_kin_minoris lib_kin_son temple_bids post_fiscal casus_opus qp_books day_told gal_letter pythia_true tutor_testamentum servus_widow dos_claim circus_curse cst_letter hg_st_letters69 ripa_coin hg_fin_coin civitas_granted trial_terms insula_cracks filia_visit pue_tut1 gub_book gub_letter gub_shoe hg_act_brundisium',
  library: 'pur_liber ori_ath_heruli lis_adfinis hora_cremutius library_sale library_bequest father_match poet_book otium_dialogue historicus_letter acq_meet_poet ext_debt_answer deus_heres tie_guest adoptio_rogata gr_achaios_plea memoria_hostage_word horoscope_cast portrait centumviri_publish puer_re_master acq_back_poet poet tiro_t_reading',
  rostra: 'ori_nar_caesar ori_eph_vespers sec_leak av_answer door_fabius honos_vote hg_pun_field hg_tab_aloud contio_called gr_bill gr_veto gr_gaius child_eulogy hg_cat_forum han_trasimene tribune_veto collega_oath dispensation tst_gabinia tst_manilia hg_cic_dress hg_bib_land hg_bib_basket id_flight id_heirs jugurtha_people young_imperium gg_grain gg_concord su_terror lib_petitor gg_drusus tiro_t_quarrel han_minucius cat_clodius_enemy gr_treasure su_sulpicius collega_sky tiro_funeral heir_inherits casus_contio prim_oratiuncula_2 hg_cat_statue intro_honos',
  basilica: 'al_toga voc_trial voc_offer_forum ori_col_civilis com_oath com_accused av_after av_picture gold_scales lis_servus_4 hora_afer intro_libertus magnus_iudicium will_contested centumviri_claque centumviri_attia trial_speech ftrial_speech civ_challenge senex_querela reditus_sale su_auction qp_old_governor proscription_sale office_day filius_rostra tiro_t_notes soror_fama honos_1',
  steps: 'voc_list voc_offer_gods ori_cap_gone_over ori_tar_rock ori_tar_sack door_nasica hg_ala_pepper hg_frig_vesta lis_fama_1 ubi_laeca hora_aemilianus gg_stands echo_son isis_banned hostage_toga hg_tem_triumph calendar_reform consul_year october_horse decian_libellus great_sacrifice feriae gg_decree collega_start throne_day pythia_answer hg_sal_men trib_levy monument pue_books pue_shoulders pue_r_foe cani_arm',
  field: 'tab_acies tab_aquila tab_dies ori_sir_probus han_field han_field_won prov_call prov_single hg_ale_arms moment_boy moment_track hg_pons_charge hg_cann_horse hw_begins hostage_turns purple_battle cw_battle staff_battle battle_deploy hwc_jugurtha_muthul hwc_lucullus_tigranocerta hwc_hannibal_cannae hwc_hannibal_zama hwc_carrhae_carrhae hwc_dacia_tapae hwc_sertorius_sucro comes_gladius spolia_challenge devotio standard_hurled capt_rout clades_cannae_1 clades_cannae_2 clades_arausio_2 clades_carrhae_2 clades_abritus_1 clades_abritus_2 soldier_battle soldier_fight moment_line moment_scouts cann_zama hg_pist_line hg_pist_field hg_pist_field2 hg_pist_after hg_tzi_field hg_bed_field hg_mar_kin stage_stand stage_shock hg_st_bones hg_fin_field hg_fin_phil2 burial_field hg_zam_lanes hg_zam_line hg_ale_outer hg_fin_fourth',
  hall: 'door_valerian annus_prov ripa_nile comes_census case_banker case_citizen_killed case_king case_publicani case_citizenship ripa_hides ripa_centmarket post_egypt governor_arrival fin_levy fin_march fin_lend conventus_tour conventus_case conventus_appeal vicinus_market vicinus_ask vicinus_raid tumultus_latrones tumultus_index tumultus_incursio ripa_subsidy ripa_crafts ripa_maeatae pverdict_promise christians_accused mig_ask mig_refugium post_embassy ripa_trader ripa_bride magna_post magna_after case_curiales case_fugitive case_colonus case_palatine case_lustral case_prices case_nummi gub_leave',
  prison: 'ori_ale_peter lis_servus_2 capt_life capt_peril_longinus pirates_caught jugurtha_prison capt_season board_execution hg_dec_prison hg_med_jerusalem pue_xn3',
  yard: 'pur_puteal pur_faber gra_carcer hg_xn_treasure door_sura aevi_scholaris_2 pue_pal4 hg_pun_ring hora_macedonicus hora_fabius coni_oath fundus_limen ripa_horse hg_st_chisel aevi_remus aevi_remus_2 aevi_thermae aevi_thermae_2 aevi_nasus aevi_nasus_2 pue_goose pue_bro2 gub_bagaudae',
  comitium: 'pue_ab_saguntum gr_again legatio_libera pact_broken adulatio_freedman gr_hissed hortensia_levy hg_cat_clivus dictator_term_ends favour_called vis_prusias silanian damnatio officium_vote asian_rebate hg_fin_pyre hg_res_crowd',
  porch: 'ubi_veto mores_kind mores_kind_2 feud_candidate',
  cloakroom: 'balneae_fur pue_xn1',
  sickroom: 'hg_aug_ring hora_pompey last_days child_nurse mors_lectus mater_fever fever vicinus_boy_fever sec_fever kin_fever podagra tiro_t_sick child_fever post_governor_ill pater_aeger pater_lectus pue_mat3',
  nursery: 'via_votum educatio educatio_back birth senex_son cst_child',
  portico: 'pur_nummus pur_rex_aedilis vates_met door_macro propos_ask serus child_tables abroad_visit_talk hg_fin_stone',
  highway: 'cas_via cas_tiro ori_sir_dacia door_etruscus lis_fama_6 pue_pal5 pue_pal5s hora_frontinus hg_bed_rhine lib_sepulcrum street_bovillae',
  // the ranks at home: a tent of leather, or their room in a fort under the emperors (placeFor)
  barrack: 'cas_pater novicius_winter',
  mess: 'cas_arca cas_fames novicius_tent novicius_theft novicius_novus tent_silver contub_fallen decimatio_lot aevi_imagines camp_dice_brawl camp_fever intro_miles',
};
const FIX = new Map([...Object.entries(FIXED).flatMap(([p, ids]) => ids.split(' ').map((id): [string, PlaceId] => [id, p as PlaceId])), ...FORTUNA.map((f): [string, PlaceId] => [f.id, f.place])]); // chance's own say where they are (data/fortuna)

/** a matter told in several scenes under one id: each has its own ground, known by its title (data/vitae.ts) */
const BEAT: Record<string, PlaceId> = {
  // where a man from each town is first told that he is from there (engine/origo.ts, R870)
  'ori_first A Lodger in the City': 'dinner', 'ori_first Perfume': 'street', 'ori_first What It Really Costs': 'atrium', 'ori_first The Writing on the Wall': 'street', 'ori_first The Caudine Forks': 'dinner', 'ori_first Can You Really Tell?': 'atrium', 'ori_first The Envoy\'s Toga': 'forum', 'ori_first Trousers': 'baths', 'ori_first Your Own Statue': 'garden', 'ori_first Three Days From Here': 'steps', 'ori_first S and Sh': 'forum', 'ori_first A Word of Your Grandfather\'s': 'dinner', 'ori_first All the Words': 'tavern', 'ori_first What Are They Like?': 'dinner', 'ori_first In the River': 'atrium', 'ori_first Which Half': 'dinner', 'ori_first The Tide': 'dinner', 'ori_first The Little Greek': 'portico', 'ori_first The Banker\'s Son': 'portico', 'ori_first The Nickname': 'dinner', 'ori_first The Book': 'library', 'ori_first Take Your Time': 'docks',
  'ori_father The Same Voice': 'street', 'ori_father The Man With One Ear': 'atrium', 'ori_father To the Last Grain': 'street', 'ori_father In the Margin': 'study', 'ori_father Somebody Whom Your Father Knew': 'portico',
  // the last of each college (data/deorumFinis.ts): they come to him, and only the books are fetched from under Apollo's feet
  'finis_collegii Three Couches': 'atrium', 'finis_collegii Eleven Birds': 'doorstep', 'finis_collegii She Cannot Sleep': 'atrium', 'finis_collegii Is That All of Them?': 'temple',
  // the heir's first morning, and what comes of it (engine/heresMane.ts, R710)
  'heres_mane The First Morning': 'chamber', 'heres_mane The People at the Door': 'morning', 'heres_mane Somebody Asks You': 'study', 'heres_mane Something of Your Own': 'roofs',
  'heres_post A Letter to an Enemy': 'doorstep', 'heres_post The Man With the Barrow': 'doorstep', 'heres_post What Was Said This Morning': 'yard', 'heres_post What She Asked For': 'loom', 'heres_post Under the Third Tile': 'kitchen', 'heres_post Tomorrow, You Said': 'chamber', 'heres_post A Tree in a Sack': 'garden',
  'heres_post The Man on the Bench': 'morning', 'heres_post The Ring': 'atrium', 'heres_post Half a Letter': 'desk', 'heres_post If It Is You': 'atrium', 'heres_post Your Mother\'s House': 'loom', 'heres_post Beans': 'garden', 'heres_post The Two of You': 'dinner', 'heres_post What the Old Man Does Now': 'atrium',
  // the great posts (engine/magnaeProvinciae.ts) and the further scenes of the later years (R612): each scene names its own ground
  ...Object.fromEntries(MAGNAE.flatMap((x) => [...x.scenes.map((y): [string, PlaceId] => [`magna_post ${y.title}`, y.place as PlaceId]), [`magna_after ${x.after.title}`, x.after.place] as [string, PlaceId]])),
  ...Object.fromEntries(ANNI_SERI.map((x): [string, PlaceId] => [`serus ${x.title}`, x.place as PlaceId])),
  'lib_kin_after Before It Is Light': 'kitchen', 'lib_tessera Your First Vote': 'campus', 'pue_r_foe Twelve Men and Some Flowers': 'doorstep', 'pue_r_foe One Nut': 'street', 'pue_r_foe He Has a Stomach Ache': 'study',
  // a plot against a man who is nobody yet (engine/insidiae.ts, R597)
  'insidiae Something They Have Heard': 'forum', 'insidiae On the Wall by the Fountain': 'street', 'insidiae Say It to My Face': 'dinner', 'insidiae A Man Asking About You': 'street', 'insidiae Your Own Handwriting': 'desk', 'insidiae The Whole of It, Today': 'basilica',
  'insidiae Two Places at Once': 'camp', 'insidiae Under Your Blanket': 'mess', 'insidiae In Front of the Tent': 'camp',
  // a year in a province (engine/annusProvinciae.ts, R596)
  'annus_prov Four Words': 'hall', 'annus_prov What He Really Said': 'yard', 'annus_prov Say It Another Way': 'town', 'annus_prov Seven Governors': 'hall', 'annus_prov The Woman by the Third Pillar': 'hall', 'annus_prov Two Men Called Varro': 'desk', 'annus_prov The Quarry': 'yard', 'annus_prov A Basket': 'hall', 'annus_prov The Man with the String': 'bank', 'annus_prov The Ferryman': 'bank', 'annus_prov It Wants to Come Here': 'bank', 'annus_prov Who Goes First': 'bank', 'annus_prov The Third Key': 'desk', 'annus_prov Four Thousand and Ninety': 'kitchen', 'annus_prov A Man from the Treasury': 'desk', 'annus_prov The Next Quaestor': 'desk', 'annus_prov He Is Not to Be Disturbed': 'hall', 'annus_prov His Name at the Bottom': 'desk', 'annus_prov What They Say in Rome': 'desk', 'annus_prov One Shoe': 'hall', 'annus_prov The Best Room': 'kitchen', 'annus_prov Where the Bed Was': 'kitchen', 'annus_prov Forty Bushels': 'yard', 'annus_prov The Marks on the Wall': 'kitchen',
  'capt_life They Want a Song': 'camp', 'capt_life The Boy Looks the Other Way': 'watchfires',
  // the later years (engine/serus.ts, R594)
  'serus You Sat Behind Me': 'street', 'serus He Gets Up for You': 'forum', 'serus The Same Doctor': 'sickroom', 'serus It Says Here': 'library', 'serus What Is He Called?': 'forum', 'serus Better Than You': 'basilica', 'serus Where Do You Keep the Salt?': 'kitchen', 'serus The Last One on That Side': 'baths', 'serus Burn These': 'study', 'serus Where the Battle Was': 'field', 'serus The Last of Them': 'tomb', 'serus Your Father\'s Cough': 'chamber', 'serus He Has His Nose': 'doorstep', 'serus Who Will Eat Them?': 'garden',
  // courtship (engine/amor.ts, R874)
  'amor_vox The Box Under the Bed': 'loom', 'amor_vox The Other One': 'garden', 'amor_vox What Happened to Her Cousin': 'tomb', 'amor_vox The Nurse Comes Too': 'atrium', 'amor_vox Two Earrings': 'atrium', 'amor_vox She Asks You': 'garden',
  'amor_rivalis Another Lamp at the Door': 'doorstep', 'amor_rivalis A Bigger Bowl': 'atrium', 'amor_rivalis Somebody Is in Your Seat': 'circus', 'amor_rivalis What He Told Her People': 'atrium',
  'amor_sponsa The Colour of the Veil': 'doorstep', 'amor_sponsa He Wants to Talk About the Money': 'garden', 'amor_sponsa Something on the Roof': 'yard', 'amor_sponsa The Last of the Dolls': 'chamber', 'amor_sponsa What Somebody Told Her': 'loom',
  // a life that began with nobody (engine/solus.ts, R875)
  'sol_domi The Answer to the Sum': 'dinner', 'sol_domi What You Come To': 'desk', 'sol_domi Nineteen Bowls': 'kitchen', 'sol_domi The Man Who Came to Look': 'yard', 'sol_domi The Thumb': 'street', 'sol_domi Something of Your Own': 'street', 'sol_domi The Dry End': 'river', 'sol_domi The Lamp-maker\'s Door': 'doorstep',
  'sol_olim The Same Table': 'dinner', 'sol_olim The House by the Column': 'street', 'sol_olim The Scale on the Nail': 'street', 'sol_olim The Arch': 'river',
  'sol_causa The Woman Who Had Held the Lamp': 'street', 'sol_causa Who Had Bought the Ground': 'sickroom', 'sol_causa The Man Who Had Told You to Mind the Step': 'dinner',
  'amor_finis A Parcel': 'chamber', 'amor_finis Garlands on Her Door': 'street',
  // the roads of the children (engine/via.ts, R872)
  'via_votum The Trial of the Dog': 'yard', 'via_votum Eleven Men and a Goose': 'chamber', 'via_votum Clause Four': 'study', 'via_votum What the Figs Cost': 'kitchen', 'via_votum The Lamp': 'chamber', 'via_votum He Knows the Next Word': 'temple', 'via_votum The Inside of a Frog': 'chamber', 'via_votum Somebody Has Written in It': 'library', 'via_votum Who Filled the Lamps?': 'kitchen', 'via_votum The Bread Basket': 'doorstep', 'via_votum No Men': 'loom',
  'via_magister Do It Again': 'study', 'via_magister The Other Side Would Like a Word': 'desk', 'via_magister A Letter with Mud on It': 'desk', 'via_magister He Has Been Left in Charge': 'river', 'via_magister The Heir Is a Parrot': 'study', 'via_magister The Man With No Teeth': 'yard', 'via_magister The Chickens Will Not Eat': 'chamber', 'via_magister He Has Given Away the Horse': 'yard', 'via_magister He Says That It Is Wrong': 'portico', 'via_magister Who Wrote This?': 'dinner', 'via_magister Nine to Dinner, and a Tenth': 'dinner', 'via_magister The Woman From the Tanneries': 'garden',
  'via_labor He Has Dropped His Notes': 'court', 'via_labor Somebody Else\'s Mistake': 'desk', 'via_labor Two Brothers and One Answer': 'morning', 'via_labor The Vines Are on the Wrong Side': 'farm', 'via_labor Four Thousand Left Boots': 'docks', 'via_labor The Money for the Widows': 'church', 'via_labor The Bull Has Got Out': 'street', 'via_labor Nineteen Volumes': 'library', 'via_labor What Is Said About Her Evenings': 'baths', 'via_labor The Cook Has Given Notice': 'kitchen', 'via_labor There Are More of Them': 'doorstep',
  // the raising of the heir (engine/educatio.ts, R592)
  'educatio Something in the Corner': 'chamber', 'educatio The Honey Jar': 'yard', 'educatio Last but One': 'mars', 'educatio The Day You Said You Would': 'atrium', 'educatio A Question at Table': 'dinner', 'educatio Up on the Roof': 'roofs',
  // the question of a life (engine/propositum.ts, R591)
  'propos_ask The Bigger Half': 'camp', 'propos_ask A Lamp to Mend': 'study', 'propos_ask A Dead Man\'s Sandals': 'chamber', 'propos_ask Caps of Liberty': 'street', 'propos_ask Out on the Tiles': 'street', 'propos_ask Out of the Rain': 'steps', 'propos_ask The Day for the Masks': 'atrium', 'propos_ask A Clay Horse': 'yard',
  'propos_try Eleven Farms and a Ham': 'atrium', 'propos_try The Man About the Masks': 'atrium', 'propos_try Which One Is You?': 'atrium', 'propos_try A Field With a Pear Tree': 'tavern', 'propos_try Mud': 'dinner', 'propos_try A Vine in a Pot': 'chamber', 'propos_try The Man Who Was There': 'dinner', 'propos_try One Line for Each Man': 'school',
  'propos_try Two Heaps': 'study', 'propos_try A Story About You': 'kitchen', 'propos_try Asked Out': 'garden', 'propos_try The Middle of the Morning': 'sickroom', 'propos_try A Knock Before Light': 'chamber', 'propos_try It Cannot Lose': 'baths', 'propos_try Enough': 'desk', 'propos_try Holding the String': 'steps',
  'propos_try And Your People?': 'dinner', 'propos_try The Example': 'town', 'propos_try Two Carters and a Whip': 'street', 'propos_try Another Man of the Same Name': 'doorstep', 'propos_try Granddad': 'street', 'propos_try The Edge of the Table': 'hall', 'propos_try The Wall Behind the Temple': 'temple', 'propos_try What They Will Call You': 'dinner',
  'propos_try Twice With the Fingers': 'dinner', 'propos_try The Ear': 'baths', 'propos_try Leaves': 'yard', 'propos_try The Master Who Takes Six': 'school', 'propos_try What the Boys Sang': 'street', 'propos_try Whose He Is': 'street', 'propos_met The End of the Wall': 'atrium', 'propos_met Before Anyone Is Up': 'farm',
  'propos_met Two Men With a Ladder': 'street', 'propos_met An Ordinary Day': 'atrium', 'propos_met A Knock at Supper': 'dinner', 'propos_met Eleven Steps': 'curia', 'propos_met A Lamp-Wick': 'street', 'propos_met The Fourth Row': 'temple', 'propos_met Not Asked': 'desk', 'propos_met A Chair': 'desk',
  'ruina What to Take': 'atrium', 'ruina The Last Dinner': 'dinner', 'ruina The Gate': 'road', 'ruina The Shoes': 'atrium', 'ruina A Day for the Senate': 'street', 'ruina Who Came': 'porch',
  'ruina The Count': 'camp', 'ruina The Door': 'porch', 'ruina The Father': 'porch', 'bankruptcy Bankrupt': 'forum', 'bankruptcy The Empty Rooms': 'atrium', 'bankruptcy Who Came': 'porch', 'vitae_medium What You Still Want': 'atrium',
  'stage_stand Under the Wall': 'siege', 'lis_servus_6 What the Cook Remembers': 'study', 'lis_pax Eleven Paces of Lead': 'farm', 'inim_mater Look at the Onions': 'street', 'lis_pax Nineteen Times Paid': 'study', 'lis_pax A Third Cup': 'highway',
  'games_hitch A Flaw in the Rite': 'circus', 'games_hitch The Panthers Have Not Come': 'docks',
  'heres_novus A Man Comes to See What You Are': 'forum', 'heres_novus The Bottom Drawer': 'desk', 'heres_novus That Is Not How He Did It': 'study',
  'office_day Before the Legion': 'campus', 'office_day The Aedile\'s First Morning': 'street', 'office_day The Tribune Takes His Bench': 'forum',
  'contubernalis Read It to Me': 'camp', 'contubernalis He Moves His Lips': 'camp', 'contubernalis In His Own Hand': 'camp', 'contubernalis His Father Comes': 'camp', 'contubernalis Yes, Optio': 'field',
  'arcanum A Key That Fits Nothing': 'desk', 'arcanum The Street of the Glue-Makers': 'street', 'arcanum What He Did There': 'study', 'arcanum A Boy in the Kitchen': 'dinner', 'arcanum He Asks You': 'study', 'arcanum The Last One': 'chamber',
  'arcanum Somebody Brings Flowers': 'tomb', 'arcanum The Woman from Ostia': 'tomb', 'arcanum Whose Dead They Are': 'tomb', 'arcanum Where the Ring Went': 'street', 'arcanum The Room Behind the Dyer\'s': 'tavern', 'tutor_lanx Three Denarii': 'desk', 'arcanum The Best Player in Rome': 'sickroom',
  'arcanum The Man at the Door': 'doorstep', 'arcanum Eleven Paces': 'doorstep', 'arcanum Who Is There': 'doorstep', 'arcanum Ten Denarii': 'desk', 'arcanum Eels': 'harbour', 'arcanum He Is Carried Home': 'doorstep',
  'arcanum Who Eats the Bread': 'kitchen', 'arcanum What the Nurse Said': 'sickroom', 'arcanum The Other One': 'yard', 'arcanum Two Men at a Well': 'yard',
};
// the last scene of a long contest stands where its telling says (data/certFines.ts)
for (const x of Object.values(FINES)) for (const f of [x.won, x.lost]) if (f) BEAT[`cert_finis ${f.title}`] = f.place as PlaceId;
/** the days of each age (data/dailyLife.ts) come under a few ids, and only the title says which day it is */
const DAYS: ReadonlySet<string> = new Set(['cotidie', 'cotidie_magister', 'casus_causa', 'casus_cliens', 'casus_contio', 'casus_opus', 'nundinae', 'salutatio', 'chariot_races', 'dinner_invitation', 'vates_met']);
const DAY: Record<string, PlaceId> = Object.fromEntries((Object.entries({
  baths: ['Who Washes with Whom', 'The New Baths', 'Free on the Ides', 'Under the Great Vault', 'Market-Day Wash', 'The Farthing Bath', 'Lamps in the Hot Room'],
  arena: ['Swords, While They Last', 'A Praetor Pays', 'The Noon Show', 'The Aedile\'s Leopards', 'Fewer Lions'],
  yard: ['The Man Who Went Home', 'The Town Will Have to Pay', 'The Rent in Arrears', 'Fifty Where There Were Five', 'Friends of the Emperor'],
  farm: ['The Order to Burn', 'The Surveyor\'s Rope', 'Heads and Yokes', 'What a Great Man Does All Day'],
  desk: ['The Anteroom', 'Every Fifth Year, in Gold', 'One in Twenty', 'Before the Censor\'s Clerk', 'A Gift of Gold'],
  street: ['The Man With the Verses of Marcius', 'Simon the Magician', 'Tertullian of Carthage', 'The Wall', 'A Man from the Aediles', 'Across the Way'],
  forum: ['Cornelius Culleolus', 'Swords in the Forum', 'The Gold on the Table', 'Are You Willing?', 'Down to the Forum'],
  road: ['The Priest on Mount Carmel', 'Antony in the Desert', 'Simeon on His Pillar', 'The Priestess in the Cave at Cumae', 'The Man at the Gate', 'A Speech for Whoever Is There'],
  school: ['Origen of Alexandria', 'A New Teacher of Rhetoric', 'Homer and the Psalms', 'Fifty a Boy'], church: ['Cyprian of Carthage', 'Athanasius of Alexandria', 'Martin of Tours', 'Ambrose at Milan', 'Augustine, Bishop of Hippo', 'The Place by the Church Door', 'Old Gods at the Lamp'], theatre: ['What the People Shout', 'Hail, for Twelve Times'],
  docks: ['Marcion the Shipowner', 'The Harbour Clerk', 'Counting the Jars'], basilica: ['The Water-Clock'], study: ['Nigidius Figulus', 'Thrasyllus', 'Balbillus', 'Josephus', 'Jerome', 'Clement', 'The Letter to the Court'], library: ['What Is to Be Copied'], doorstep: ['Martha the Syrian', 'Callixtus, Deacon of Rome', 'Hermas', 'Nobody at the Door'], palace: ['Friends of the First Admission'], garden: ['The Lamp in the Garden'],
  temple: ['The Lots of Fortune at Praeneste', 'Battaces, Priest of the Great Mother', 'The Agent of Alexander\'s Snake', 'Julian the Theurgist', 'Spurinna, Reader of Entrails'],
  river: ['The Man at the Jordan', 'Veleda'],
  portico: ['Apollonius of Tyana', 'Plotinus', 'Justin the Philosopher'],
  dinner: ['Priscilla and Aquila', 'Pelagius the Briton'],
  tavern: ['An Old Centurion From Judaea', 'A Hearer of Mani'],
  prison: ['Ignatius of Antioch', 'Paul of Tarsus'],
  atrium: ['Peter', 'Marcella on the Aventine', 'Maximilla the Prophetess', 'Polycarp of Smyrna'],
} satisfies Partial<Record<PlaceId, string[]>>) as [PlaceId, string[]][]).flatMap(([p, titles]) => titles.map((x): [string, PlaceId] => [x, p])));
/** an opening that moves the scene to other ground than FIXED gives; every other opening of the event leaves it where it is */
const WALLS = /\b(ladders?|the siege|the breach|a breach|against the wall|the ram)\b/i;
const SAID: Record<string, [RegExp, PlaceId][]> = {
  dream: [[/dream-reader comes to your house/, 'atrium']],
  omen: [[/Capitol steps/, 'steps'], [/cattle market|Constantine's forum/, 'forum'], [/bedchamber/, 'chamber'], [/horse's feet/, 'road'], [/outside your tent/, 'camp']],
  aet_corpus: [[/at dinner|your guests|cup rattles/, 'dinner'], [/corner of your own street|hand in the street/, 'street']],
  fest_parentalia: [[/cupboards in the atrium/, 'atrium']],
  fest_saturnalia: [[/temple of Saturn/, 'temple'], [/Caesar draws lots|an emperor is expected/, 'palace'], [/is in the streets/, 'street']],
  fest_megalesia: [[/^April, and the Megalesian games/, 'theatre']],
  consul_year: [[/through the streets in your ivory chair|small coins thrown/, 'street']],
  aet_patet: [[/at the altar/, 'temple']], pater_verbum: [[/with a neighbour/, 'street']], lib_ius: [[/carried ladders/, 'street']], lib_candida: [[/goes down to the Forum/, 'forum']],
  stage_stand: [[WALLS, 'siege']], stage_shock: [[WALLS, 'siege']], soldier_battle: [[WALLS, 'siege']], soldier_fight: [[WALLS, 'siege']], staff_battle: [[WALLS, 'siege']],
  abroad_legatio_offer: [[/finds you at the baths/, 'baths'], [/^At the morning greeting Caesar/, 'palace'], [/^(Caesar is sending|A freedman of Caesar)/, 'atrium']],
  war_hostage: [[/at your door|reach Rome/, 'doorstep'], [/your tent|your camp/, 'tent']], trial_terms: [[/finds you at the baths/, 'baths']], abroad_visit_talk: [[/keeps you at table|merchant's table|banker's house/, 'dinner'], [/guest-house|inn of Ilium/, 'tavern']], ex_inimicus: [[/bundle from Rome/, 'study']],
  sessio: [[/^Neither of you is asleep/, 'chamber']], robigalia: [[/^A letter|brings word/, 'study']], tie_door: [[/writes to you/, 'study']], fin_plot: [[/comes to your camp/, 'tent']],
  abroad_audience: [[/parade ground/, 'field'], [/before dinner/, 'dinner'], [/temple court/, 'temple']],
  amicus_obit: [[/behind his bier/, 'tomb']], honorarium_accuser: [[/stops you in the Forum/, 'forum']], protector_plea: [[/to your tribunal/, 'hall']],
  post_day: [[/drawn up/, 'camp'], [/come out to the gate/, 'town'], [/sword from the man beside him/, 'palace']], post_ends: [[/into camp|the men parade/, 'camp']],
  post_military: [[/^Pirates/, 'harbour']], post_egypt: [[/rioting/, 'town']], post_service: [[/from the archive/, 'desk']],
  post_city: [[/grain ships are late|Greens and the Blues/, 'street'], [/pork-dealer/, 'court']],
};
/** the errands of a great man (engine/tiroPatronus.ts) open where his messenger finds you */
const ERRAND: [RegExp, PlaceId][] = [[/finds you in the Forum and draws/, 'forum'], [/^Before dawn a slave of .{3,40} is at your door/, 'doorstep']];
const saidIn = (e: Told): PlaceId | undefined => { const l = SAID[e.id] ?? (e.id.startsWith('tiro_t_') ? ERRAND : undefined); if (!l) return undefined; const t = strip(e.text).trim(); return l.find(([re]) => re.test(t))?.[1]; };
/** told away from Rome of ground that a man in his state has not (HERE), and yet he stands on it: a prisoner marched
 *  through Rome, an inn by the road, the queen's palace at Alexandria */
const THERE: ReadonlySet<string> = new Set(['annus_prov', 'gub_arrival', 'gub_book', 'gub_guest', 'gub_bagaudae', 'gub_bishop', 'gub_letter', 'gub_leave', 'gub_shoe', 'gub_wheat', 'gub_peace', 'magna_post', 'magna_after', 'capt_home', 'iter_caupona', 'comes_circus', 'comes_herodes', 'comes_indi', 'comes_stragulum', 'hg_cic_plancius', 'novicius_vibo', 'colq_alexandria', 'colq_osroes', 'colq_kings', 'edge_samos', 'vis_tricennalia', 'iter_viator', 'iter_latrones', 'iter_diploma', 'hg_fin_dinner', 'colq_persae', 'contub_home', 'hg_tib_ashes']);
/** the rooms of a man's own life. Everything else in the histories (hg_) is told where it happened, to a man at Rome or at
 *  home in a town of Italy; one who is abroad is not in the Forum, whatever is told him */
const HIS_ROOMS: ReadonlySet<PlaceId> = new Set<PlaceId>(['atrium', 'porch', 'study', 'garden', 'nursery', 'dinner', 'sickroom', 'morning', 'loom', 'library', 'desk', 'kitchen', 'chamber', 'summer', 'doorstep']);
/** what is done on the Campus by others than voters goes on there after the elections have left it, and the Senate house is no picture of it */
const NO_VOTE: ReadonlySet<string> = new Set(['lustrum']);
const NIGHT = /\b(at night|by night|midnight|that night|first night|tonight|this night|in the night|after dark|in the dark|before dawn|before (?:it is )?light|getting dark|nightfall|at dusk|after supper|by lamplight|lamp-?light|the lamps|by torchlight|torches|the moon\b|moonlight|cannot sleep|it is late(?=[.,])|you wake|(wet|dark|cold|clear|bright|black|bad|long|sleepless|winter|summer)('s)? night|dark already|you dream (that )?you)\b/i;
/** scenes of the night whose words do not say so */
const BY_NIGHT: ReadonlySet<string> = new Set(['gra_noctu The Statue', 'novicius_lilybaeum Lilybaeum', 'sessio With the Lamp Out', 'near_given What She Had Asked For', 'near_given What He Had Asked For', 'egen_lamp No Oil', 'serus Your Father\'s Cough', 'mores_hard_2 Home Before You Were Expected', 'mores_close_2 What Do You Think of Them?', 'child_lost Lost in the Subura', 'child_lost Lost Across the River', 'serus What It Comes To', 'serus Do Not Get Up', 'magna_post South-West', 'magna_post The Block by the Dyer\'s']);
/** told by day of what was done, or is done, by night: the words name the night and the scene is not in it */
const BY_LIGHT: ReadonlySet<string> = new Set(('hg_res_door insula_cracks aevi_aqua_2 balneae_strepitus idom_woman_charged christian_household trial_witness ripa_raid tumultus_incursio limes_raid grain_famine foster_death podagra julian_dead aedile_brigade earthquake tiber_flood '
  + 'cani_thirty hg_cat_letters gr_capitol hg_cann_quarrel aet_vicus hg_cic_house lib_porta lib_tacet lib_negotium novicius_placentia dies_redit orb_ludus orb_cicero orb_caesar prim_municipes prim_arcula_2 slave_runs slave_unrest').split(' '));

/** places only the city of Rome has, and what stands for each of them in a town of another country */
const ELSEWHERE: Partial<Record<PlaceId, PlaceId>> = { forum: 'town', curia: 'study', court: 'hall', campus: 'town', circus: 'arena', street: 'town', porch: 'town', atrium: 'study', nursery: 'study', farm: 'town', tomb: 'tomb', garden: 'garden', palace: 'hall' };
/** the second drawings and what each is a drawing of: where a man has no such place, he has not this one either */
const KIN: Partial<Record<PlaceId, PlaceId>> = {
  morning: 'atrium', loom: 'atrium', kitchen: 'atrium', chamber: 'atrium', library: 'study', desk: 'study', summer: 'dinner', doorstep: 'porch', tavern: 'street', wedding: 'street', runners: 'street',
  rostra: 'forum', basilica: 'court', comitium: 'curia', steps: 'temple', portico: 'school', cloakroom: 'baths', docks: 'harbour', yard: 'farm', highway: 'road', watchfires: 'camp', field: 'camp', siege: 'camp', river: 'camp', roofs: 'street', mars: 'campus', mess: 'tent', barrack: 'tent',
};
const WAR: ReadonlySet<PlaceId> = new Set<PlaceId>(['camp', 'tent', 'watchfires', 'field', 'siege', 'river']);
type Map1 = Partial<Record<PlaceId, PlaceId>>;
/** a town has house doors and taverns, as Rome has */
const TOWN: Map1 = { doorstep: 'doorstep', tavern: 'tavern' };
/** what can be true where he is, for each kind of place, and what the page falls back on */
const HERE: Record<PlaceKind, { else: PlaceId; as: Map1 }> = {
  rome: { else: 'atrium', as: { hall: 'court', tent: 'study' } },
  home: { else: 'town', as: { ...TOWN, forum: 'town', curia: 'study', campus: 'town', circus: 'arena', street: 'town', palace: 'study', court: 'town', porch: 'town', hall: 'town', tent: 'study' } },
  province: { else: 'hall', as: { ...ELSEWHERE, garden: 'study' } },
  staff: { else: 'camp', as: { ...ELSEWHERE, garden: 'tent', atrium: 'tent', nursery: 'tent', study: 'tent', curia: 'tent' } },
  post: { else: 'hall', as: ELSEWHERE },
  camp: { else: 'camp', as: { ...ELSEWHERE, garden: 'camp', atrium: 'tent', nursery: 'tent', study: 'tent', curia: 'tent', court: 'camp', palace: 'camp', campus: 'camp', forum: 'camp', hall: 'camp', dinner: 'tent', school: 'camp', street: 'camp', porch: 'camp', farm: 'camp' } },
  embassy: { else: 'palace', as: { ...ELSEWHERE, palace: 'palace', hall: 'palace', court: 'palace', forum: 'palace' } },
  court: { else: 'palace', as: { ...ELSEWHERE, palace: 'palace', hall: 'palace', court: 'palace', forum: 'palace' } },
  wedding: { else: 'palace', as: { ...ELSEWHERE, palace: 'palace', hall: 'palace', court: 'palace', forum: 'palace' } },
  season: { else: 'town', as: { ...ELSEWHERE, ...TOWN, hall: 'town', court: 'town', palace: 'palace' } },
  school: { else: 'school', as: { ...ELSEWHERE, ...TOWN, hall: 'town', court: 'school', palace: 'town' } },
  road: { else: 'road', as: { ...ELSEWHERE, farm: 'farm', atrium: 'tent', study: 'tent', curia: 'tent', nursery: 'tent', garden: 'tent', forum: 'road', street: 'town', palace: 'tent', porch: 'road' } },
  prisoner: { else: 'prison', as: { ...ELSEWHERE, atrium: 'prison', study: 'prison', curia: 'prison', nursery: 'prison', garden: 'prison', forum: 'prison', court: 'prison', street: 'prison', porch: 'prison', palace: 'prison', hall: 'prison', dinner: 'prison', baths: 'prison', theatre: 'prison', arena: 'prison', circus: 'prison', school: 'prison', temple: 'prison', church: 'prison', farm: 'prison', sickroom: 'prison', campus: 'prison' } },
  exile: { else: 'town', as: { ...ELSEWHERE, ...TOWN, hall: 'town', court: 'study', palace: 'study', forum: 'study', campus: 'study', garden: 'garden', camp: 'town', tent: 'study' } },
};

/** The country round a pin on the map. */
export function landOf(at: Place): Land {
  const p = at.pin; if (at.kind === 'rome' || !p) return 'italy';
  if (p.lat < 33.6 || (p.lon > 35 && p.lat < 38.2)) return 'east';
  if (p.lat > 44.6 || (p.lat > 43 && p.lon > 14.5)) return 'north';
  if (p.lon > 18.8 || (p.lat < 38.4 && p.lon > 12.2 && p.lat > 36)) return 'greek'; // Greece, Asia, and Sicily's Greek cities
  return 'italy';
}
/** told in a temple after the altars are cold, and of the temple: its books are carried off, its silver, its goddess's necklace */
const OLD_GODS: ReadonlySet<string> = new Set(['finis_collegii', 'hg_ala_pepper', 'hg_frig_vesta']);
/** a place that the year does not have yet, or has no longer, gives way to its neighbour */
function inYear(p: PlaceId, year: number, abroad: boolean, id = ''): PlaceId {
  if (p === 'church' && year < 313) return 'atrium'; // before the peace of the Church they meet in the hall of somebody's house, and there is no fire on an altar
  if (p === 'basilica' && year < -184) return 'court'; // Cato built the first of them, the Porcia, in 184 BC
  if (p === 'library' && year < -168) return 'study'; // the first great library in a Roman house was the king of Macedon's, brought home in 168 BC
  if ((p === 'temple' || p === 'steps') && year >= 392 && !OLD_GODS.has(id)) return 'church'; // the altars are cold: Theodosius forbade the sacrifices in 391 and 392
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

/** a call on a man in his own house (engine/sermo.ts): the talk may be of the Forum, and the room is still his */
const CALL = /^In the House of /, ROOMS: ReadonlySet<PlaceId> = new Set<PlaceId>(['study', 'library', 'garden', 'dinner', 'desk', 'sickroom']);
/** the place its words, its sign and its id point to, before asking where he is */
export function wordsPlace(e: Told, home = false): { place?: PlaceId; score: number } {
  const fixed = BEAT[`${e.id} ${e.title}`] ?? (DAYS.has(e.id) ? DAY[e.title] : undefined) ?? saidIn(e) ?? FIX.get(e.id); if (fixed) return { place: fixed, score: 99 };
  const call = CALL.test(e.title), text = strip(e.text), open = text.slice(0, 220), rest = text.slice(220, 900), at = SIGNS[sign(e.image)];
  let best: PlaceId | undefined, top = 0;
  for (const [p, w, re] of WORDS) {
    if (call && !ROOMS.has(p)) continue;
    const all = new RegExp(re.source, 'gi'), count = (t: string): number => Math.min(2, (t.match(all) ?? []).length);
    // "in the Forum", "at the baths": a word with its place's own preposition says where we stand, not what is talked of
    const set = [...open.matchAll(all)].some((m) => STANDS.test(open.slice(Math.max(0, m.index - 16), m.index)) && !TELLS.has(p));
    let got = w * (count(e.title) * 2 + count(open) * 1.4 + count(rest) * 0.5 + (set ? 1 : 0)) + (at === p ? 4 : 0);
    if (home && WAR.has(p)) got *= 0.55;
    if (got > top) { top = got; best = p; }
  }
  if (call) return { place: top >= 4 ? best : 'library', score: 99 };
  return top >= 2.4 ? { place: best, score: top } : { place: at, score: 1 };
}

/** The place an event opens on. */
/** One event told in several places (engine/dayTold.ts, engine/quoted.ts): its title says which. */
const BY_TITLE: Record<string, PlaceId> = {
  'What They Did to Octavius': 'rostra', 'The Legs of the Benches': 'doorstep', 'Its Weight in Gold': 'roofs', 'Soldiers in the Street': 'street', 'The White Boards': 'forum',
  'A Litter With One Arm': 'street', 'Nobody at the Gate': 'street', 'The Roof of Jupiter': 'temple',
  'A Tribune Pulled Down': 'desk', 'What Was in the River': 'desk', 'Three Thousand': 'desk', 'Inside the Walls': 'desk', 'A Copy of the List': 'desk', 'The Ides': 'desk', 'The Rings': 'desk', 'Jupiter\'s House': 'desk',
  'Whose Children They Were': 'campus', 'Eleven Boys and a Consul': 'street', 'The Kings of Alba': 'forum', 'What Came Off the Horse': 'street', 'No Masks and No Bier': 'desk', 'The Sword on the Floor': 'desk', 'What He Said about Hector': 'desk', 'From Dawn until the Evening': 'desk',
  'A Theme for Boys': 'school', 'As He Tells It': 'dinner', 'Who Is Speaking': 'curia', 'Her Hand on the Pole': 'street',
};
/** a post of Caesar's in the city is held in Rome: the Forum and the Senate house are round the corner */
const hereOf = (s: GameState, at: Place): { else: PlaceId; as: Map1 } => HERE[at.kind !== 'post' ? at.kind : at.home ? 'rome' : OFFICERS.has(s.player.post?.id ?? '') ? 'staff' : 'post'];
/** the posts of an officer under a governor: he has a tent and a line of men, and no tribunal and no lictors of his own (R708) */
const OFFICERS: ReadonlySet<string> = new Set(['trib_lat', 'leg_legionis', 'praef_coh', 'trib_ang', 'praef_alae']);
export function placeFor(s: GameState, e: Told, at: Place = placeOf(s)): PlaceId {
  if ((e.id === 'day_told' || (e.id === 'quoted' && at.home)) && BY_TITLE[e.title]) return inYear(BY_TITLE[e.title], s.year, false);
  if (s.year >= 312 && /^lis_(?:test|limes|nomen|fama)_7$/.test(e.id)) return 'church'; // the bishop judges it, in a room behind the church (engine/lis.ts)
  if (e.title === 'How You Came to Be Here') return s.sflags.background === 'libertus' ? 'study' : 'kitchen'; // his patron's room, or his mother with the beans in her lap (R837)
  if (e.id === 'mors_subita') { const pe = s.pending[0], p = pe?.eventId === e.id ? evePlace(pe.ctx) : undefined; if (p) return inYear(p as PlaceId, s.year, !at.home); } // the last day of a man (engine/mortes.ts)
  const here = hereOf(s, at), tale = /^hg_/.test(e.id), said = wordsPlace(e, at.home && !tale), abroad = !at.home;
  let p = said.place ?? here.else;
  // the camps, the fields and the ships of the histories are where they were, though the man in them counts as an exile in
  // some town (with Pompey in Greece, with Brutus at Philippi); a soldier in the ranks has his own share of a tent below
  if (tale && said.score === 99 && at.kind !== 'camp' && at.kind !== 'prisoner' && (WAR.has(p) || p === 'tavern' || /^hg_act_/.test(e.id))) return p;
  if (e.id === 'fo_ferrea_billet' && !hasAtrium(s)) return 'kitchen'; // they eat where he does, and he has one room (R840)
  if (e.id === 'contub_kin' && at.home) return 'atrium'; // the death that a soldier hears of in his tent is seen by a man at home
  // a man at home in Rome goes to no camp of a sudden: only a matter that is all of war is shown there, or an hour of the
  // histories (hg_), which is told where it happened
  if (at.home && !tale && WAR.has(p) && said.score < 7) p = 'forum';
  if (THERE.has(e.id) || (tale && at.home && said.score === 99 && !HIS_ROOMS.has(p))) return inYear(p, s.year, abroad, e.id);
  if (p === 'campus' && s.year >= 14 && NO_VOTE.has(e.id)) p = 'mars';
  const q = p; p = there(here.as, p); p = inYear(p, s.year, abroad && at.kind !== 'province', e.id); p = there(here.as, p);
  // a man of the ranks has no tent of his own: he lives with seven others, and under the emperors in a room of a fort
  if (q === 'mess' || (at.kind === 'camp' && s.player.soldier && p === 'tent' && q !== 'tent')) return at.home ? p : inFort(s) ? 'barrack' : 'mess';
  return p;
}
/** the place itself where he has it, or what stands for it where he is */
const there = (as: Map1, p: PlaceId): PlaceId => as[p] ?? as[KIN[p] ?? p] ?? p;
/** a bride goes home by torchlight, and the watch-fires are lit at dusk */
const AFTER_DARK: ReadonlySet<PlaceId> = new Set<PlaceId>(['wedding', 'watchfires']);
const view = (s: GameState, place: PlaceId, land: Land, night: boolean): PlaceView => {
  const pc = player(s), r = rankOf(s, pc), home: PageView['home'] = isPrinceps(s) ? 3 : r >= 3 ? 2 : r >= 1 ? 1 : 0;
  return { place, land, season: SEASONS[s.month], night: night || AFTER_DARK.has(place), home, border: !!pc.senator || hasHeld(pc, 'quaestor'), year: s.year };
};
/** business done by daylight: only its first words can make it night */
const BY_DAY: ReadonlySet<PlaceId> = new Set<PlaceId>(['curia', 'court', 'campus', 'circus', 'arena', 'theatre', 'forum', 'hall', 'church', 'rostra', 'basilica', 'comitium', 'morning', 'runners', 'field', 'highway', 'yard', 'docks']);
const TURNS: Partial<Record<PlaceId, RegExp>> = { tavern: /\b(tavern|cookshop|wine-?shop|innkeeper|the inn|dice|drinks?|drinking)\b/i, loom: /\b(wife|mother|daughters?|sisters?|aunt|nurse|grandmother|wool|loom)\b/i };
/** Whether a second drawing of a place can stand for it (ui/placeTurn.ts): where he is, in that year, at that season and hour. */
export function canStand(s: GameState, e: Told, p: PlaceId, v: PlaceView): boolean {
  if (p === 'watchfires' && !v.night) return false;
  if (p === 'summer' && (v.season === 'winter' || v.land === 'north')) return false; // nobody dines under the vine in the cold
  // a cookshop is no other view of a street, nor the women's room of a hall, unless the matter is of it
  const need = p !== v.place ? TURNS[p] : undefined; if (need && !need.test(`${e.title} ${e.text}`)) return false;
  if (p === 'loom' && /\b(is dead|the body|the bier|last breath)\b/i.test(e.text)) return false; // the dead lie in the hall, and nobody weaves beside them
  const pe = s.pending[0], at = scenePlace(s, e.id, pe?.eventId === e.id ? pe.ctx : {}), as = hereOf(s, at).as;
  return there(as, p) === p && inYear(p, s.year, !at.home && at.kind !== 'province', e.id) === p;
}
/** What stands at the head of an event: the place, its country, its season and its hour. */
/** leave "until the lamps are lit" is leave for the day */
const dark = (t: string): boolean => NIGHT.test(t.replace(/\b(?:until|till|before|when they (?:light|lit)) the lamps\b/gi, ''));
export function sceneOf(s: GameState, e: Told): PlaceView {
  const pe = s.pending[0], at = scenePlace(s, e.id, pe?.eventId === e.id ? pe.ctx : {}), said = airOf(e.id, e.text);
  const first = placeFor(s, e, at), place: PlaceId = said.room === 'basilica' && first === 'court' ? 'basilica' : first;
  const v = view(s, place, landOf(at), BY_NIGHT.has(`${e.id} ${e.title}`) || !BY_LIGHT.has(e.id) && e.title !== 'Now It Is True' && (dark(e.title) || dark(strip(e.text).slice(0, BY_DAY.has(place) ? 80 : 220))));
  return said.weather && !INDOORS.has(place) ? { ...v, air: said.weather } : v;
}
/** One of the places as it is this month, for a page of its own (ui/alumnus.tsx). */
export const inPlace = (s: GameState, place: PlaceId): PlaceView => view(s, place, 'italy' as PlaceView['land'], false);
/** The great church, for the page of the gods once the altars are shut. */
export const churchScene = (s: GameState): PlaceView => view(s, 'church', 'italy' as PlaceView['land'], false);
/** Where he is, for the head of the page while he is away from his house: none at Rome, where each page has its own strip. */
export function awayScene(s: GameState): PlaceView | undefined {
  const at = placeOf(s); if (at.kind === 'rome') return undefined;
  return view(s, hereOf(s, at).else, landOf(at), false);
}
