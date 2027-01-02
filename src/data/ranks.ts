// Who may meet what (R545e). The random scenes and the actions were handed to whoever stood there: an emperor was asked to
// plead a poisoning, a boy of ten gave the city three thousand denarii, a man in debt was courted by a dancer. Each random
// scene and each action now says here whom it is for, and engine/whoNow.ts asks it in the places where scenes are chosen,
// queued and actions shown. Every id must stand here (tests/r545e.test.ts).
//
// The words: citizen (a grown man of any rank with something in hand), pauper (grown, little money or in debt), soldier (in
// the ranks), exile, ward (a boy under a guardian), caesar (on the throne). A list may add a lowest rank: "from:knight".

/** What a man is now, one word of the six. */
export type Role = 'citizen' | 'pauper' | 'soldier' | 'exile' | 'ward' | 'caesar';

/** The random scenes: every event with a weight. */
export const RANDOM_BANDS: Record<string, string> = {
  // a man's own affairs in Rome
  fire_insula: 'citizen pauper', client_in_trouble: 'citizen pauper', street_gang: 'citizen pauper', philosopher: 'citizen',
  merchant_venture: 'citizen', dinner_invitation: 'citizen', poet: 'citizen', veterans: 'citizen', friend_loan: 'citizen',
  rhodes: 'citizen', chariot_races: 'citizen pauper', rival_smear: 'citizen pauper', mother_marriage: 'citizen pauper',
  famous_case: 'citizen pauper', cotidie: 'citizen pauper', son_debts: 'citizen pauper', loan_request: 'citizen from:senator',
  inst_offer: 'citizen', interpres_letter: 'citizen pauper',
  // things that happen to anyone
  omen: 'citizen pauper caesar exile ward', plague: 'citizen pauper caesar ward', plague_abroad: 'citizen pauper',
  fever: 'citizen pauper caesar', kin_fever: 'citizen pauper caesar', melancholy: 'citizen pauper caesar',
  drink: 'citizen pauper caesar soldier exile', treasure: 'citizen pauper caesar', slave_unrest: 'citizen pauper caesar',
  grain_riot: 'citizen pauper caesar',
  // the Senate's business
  allied_envoys: 'citizen from:knight', publicani: 'citizen from:senator', bribe_offer: 'citizen pauper from:senator',
  assassination_plot: 'citizen pauper from:consular', vestal_scandal: 'citizen pauper caesar from:senator',
  exile_letters: 'exile',
  // the family
  kin_loan: 'citizen', kin_post: 'citizen pauper', kin_son_command: 'citizen pauper', kin_feud: 'citizen pauper caesar',
  kin_trial: 'citizen pauper from:senator', kin_canvass: 'citizen pauper', kin_turns: 'citizen pauper caesar',
  kin_brother_share: 'citizen pauper', kin_brother_turns: 'citizen pauper caesar', wife_salon_move: 'citizen pauper',
  // under another man's rule
  court_dinner: 'citizen pauper from:senator', court_post: 'citizen from:consular',
  // abroad on another man's staff
  post_embassy: 'citizen pauper', post_governor_ill: 'citizen pauper', post_ambush: 'citizen pauper',
  // the camp
  camp_dice_brawl: 'soldier', camp_cruel_centurion: 'soldier', camp_letter: 'soldier', camp_fever: 'soldier', camp_soothsayer: 'soldier',
  // boyhood
  child_papirius: 'ward', child_lemuria: 'ward', child_eulogy: 'ward', child_tables: 'ward', child_prince: 'ward',
  child_schoolmaster: 'ward', child_prize: 'ward', child_bully: 'ward', child_fever: 'ward', child_whisper: 'ward',
  child_triumph: 'ward', child_famous: 'ward', child_friend_dinner: 'ward', child_lost: 'ward', child_dog: 'ward',
  child_nurse: 'ward', child_omen: 'ward', child_stepfather: 'ward', child_masks: 'ward', child_tablet: 'ward', child_prodigy: 'ward',
  // the man on the throne (engine/caesarDays.ts holds the new ones)
  imp_frontier: 'caesar', imp_fire: 'caesar', imp_informer: 'caesar', imp_divine: 'caesar', imp_famine: 'caesar',
  caes_petitioner: 'caesar', caes_donative: 'caesar', caes_secretary: 'caesar', caes_cousin: 'caesar', caes_friend: 'caesar',
  caes_taster: 'caesar', caes_statue: 'caesar', caes_letter: 'caesar', caes_dinner: 'caesar', caes_advocate: 'caesar',
  caes_theatre: 'caesar', caes_walk: 'caesar', caes_legacy: 'caesar',
  // the poor man and the man in debt (engine/pauperDays.ts)
  egen_rent: 'pauper', egen_cloak: 'pauper', egen_baker: 'pauper', egen_basket: 'pauper', egen_cobbler: 'pauper',
  egen_creditor: 'pauper', egen_dole: 'pauper', egen_porter: 'pauper', egen_lamp: 'pauper', egen_silver: 'pauper',
};

/** Scenes that come by the queue, not by lot, and are not for the man on the throne: a star at the end stands for the rest
 *  of a family of ids. Nobody prosecutes him, seats him last, lends to him, or sends him to govern. */
export const NOT_CAESAR = `
  salutatio nundinae morning_crowd sermo casus_* acq_* balneae_* tribules follower_offer follower_ask friend_in_rome favour_asked
  protege_asks patron_petition client_in_trouble centumviri_* honorarium_* youth_* captatio_* captatores hospitium_* abroad_* iter_*
  prosecuted trial_* calumnia praevaricatio divinatio ver_absolvo ver_damno ver_accusator ver_ruina witness_* defend_enemy last_case
  laud_return ftrial_* iudex jury_duty famous_case case_*
  debt_due debt_gate bankruptcy sold_small usura_ask officium_loan officium_vote officium_son venture_moment merc_* merchant_venture
  election_won election_lost senate_eve polling_* election_eve suff_* rc_* canvass_escort quaestor_lots province_lots praetor_trial
  aedile_* games_hitch qp_* collega_* altercatio curia_lacessit filibuster_* sententia_first pedarius_walk discessio maiden_speech contio_called
  tribune_* trib_* extraordinary_offer imperial_legate_offer command_assigned proconsul_lot suffect_offer post_* staff_* tumultus_*
  ripa_* limes_* governor_arrival prov_* conventus_* comes_* tiro_* contub_* infra_* equestrian_status senate_enrolled nota_given
  feud_* rival_terms rival_plan_done rival_letters aemulus_* pact_* boni_combine senate_recall echo_clerk echo_tribe echo_paper echo_kept
  echo_witness echo_against mask_titulus mask_exposed poet_verses soror_sponsalia familia_offer youth_case house_disappointed
  backlash_* hum_* lib_* triumph_ornaments triumph_veto court_* black_banquet consilium ac_* conviva_* seianus_* maiestas_* adulatio_*
  idom_* adoptio_rogata praet_* tres_*
  circus_caesar_* hg_tra_* imperial_vows fest_lupercalia ex_creditor board_* inst_offer tl_rising scaena_star
  munera old_friend elder_embassy elder_arbiter elder_pupil faction_leader favour_called foreign_door deification
  christians_accused christian_denounced decian_libellus great_sacrifice traditor persecution_orders martyrs_arena governor_denounced
  christian_soldiers persec_court persec_book milvian_vision edict_milan donatists nicaea nicaea_news decius_censor ordination
  bishop_election bishop_court papal_election episc_hearing altar_symmachus eugenius_rome frigidus adrianople julian_dead scaena_ban
  damnatio edict_caracalla edict_prices amphitheatrum lustrum inv_* silanian lex_julia credit_crisis legatio_libera monument
  tutela_named ingratus library_sale partes_* brit_offer dos_suit dos_claim reditus_strike reditus_home urbs_accusers urbs_bronzes
  senex_bride pverdict_* decuma_charge veterani_poached familia_hire familia_lend familia_streets circus_masters circus_cheer circus_hiss
  sea_loan aet_vicus aet_pons aet_primus aet_corpus echo_villa echo_thanks pm_race province_patron oath_lapis heres_novus heres_mane heres_post
`;

/** Scenes that begin an affair only a man with something in hand can be asked into: they do not come to a man with an empty
 *  purse or in debt. Nothing that goes on from an earlier scene stands here. */
export const NOT_PAUPER = `
  scaena_star circus_star foreign_door library_offer familia_offer officium_loan hospitium_offer decuma_offer youth_surety captatio_offer
  sea_loan usura_ask follower_offer operae poet_verses temple_bids foster_savings centumviri_brief tribules morning_crowd
`;

/** The queued scenes that need a man at large: his house, his street, his callers, his own tent, his general. A prisoner of
 *  war does not meet them (R547). What reaches him all the same is not here: a death at home, a birth, the news of the
 *  world, and what his captors do with him. */
export const NOT_CAPTIVE = `
  contub_fallen contub_home contub_grudge contub_patron camp_* season_* soldier_* staff_* post_* tribune_* trib_* moment_* tent_* hiberna_* hwc_*
  regcons_* comes_* xenia letter lc_letter athens_letter deus_hospitis fides_regum regis_mors
  kin_stands kin_loan kin_post kin_feud kin_canvass kin_brother_share kin_turns kin_brother_turns wife_salon_move matrons_intelligence near_* convivium
  salutatio nundinae morning_crowd sermo casus_* acq_* balneae_* tribules follower_offer follower_ask friend_in_rome favour_asked favour_called
  protege_asks patron_petition client_in_trouble centumviri_* honorarium_* youth_* captatio_offer captatores hospitium_* abroad_* iter_*
  tiro_* treasure robigalia fest_* feriae compitalia october_horse caristia parentalia_friends mother_marriage canis_puppy canis_thief
  reditus_sale reditus_strike domus_auction library_* poet_* slave_unrest steward_theft water_theft bailiff_caught domus_pontiffs
  rival_invective rival_smear rival_terms feud_* rc_bribe altercatio curia_lacessit filibuster_* pedarius_walk discessio maiden_speech contio_called
  grain_famine grain_riot fire_insula earthquake insula_cracks street_* familia_offer circus_star scaena_star horoscope_cast defixio_offer
  sea_loan usura_ask officium_* merchant_venture merc_* venture_moment praet_* tres_* insidiae imperial_vows hw_begins
`;

/** The queued scenes a boy under a guardian may meet. All else is his guardian's business and does not come to him. */
export const FOR_WARDS = `al_* voc_* intro_orbus sol_* tab_* gra_*
  intro intro_* child_* pue_* foster_* canis_* tutela_* oath_* own_toga heir_* own_* first_beard mors_lectus mors_subita succession will_contested death_in_family
  bankruptcy sold_small omen plague earthquake eclipse prodigy house_prodigy pestilence dream mater_* stage_* hostage_* npc_princeps imperial_succession
  crisis_begins republic_saved hw_begins clades_war_end luctus_gentium ver_vesuvius vis_dacians vis_indians vis_caratacus vis_zenobia
  meet_christian christian_* christians_accused martyrs_arena martyr_* lapsed_return great_sacrifice persecution_orders decian_libellus
  easter_baptism papal_election traditor deification apotheosis_witness secular_games fest_saturnalia fest_megalesia fest_parentalia
  fest_lupercalia luctus_* birth vestal_lot capt_* urbs_capta exile_ends
`;

/** What comes to the boy on the throne (engine/puerAugustus.ts): his own scenes, the news of the world, and the deaths of his
 *  house. The ordinary ward's days (a guardian's ledgers, boys who will canvass for him) are not his, nor is Caesar's desk. */
export const FOR_BOY_PRINCEPS = `
  puer_* intro intro_* mors_lectus mors_subita succession exsequiae will_contested death_in_family omen plague earthquake eclipse prodigy
  pestilence stage_* crisis_begins hw_begins clades_war_end luctus_gentium luctus_* birth ver_vesuvius vis_* secular_games deification
  apotheosis_witness capt_* urbs_capta civil_war
`;

/** The actions, by whom they are for. */
export const ACTION_ROLES = {
  EVERYONE: 'citizen pauper soldier exile caesar ward',
  GROWN: 'citizen pauper soldier exile caesar',
  CIVIL: 'citizen pauper exile caesar',
  BENCHES: 'citizen pauper exile caesar ward', // everybody but the camp: a boy sat in the upper rows
  PRIVATE: 'citizen pauper soldier exile',
  TOWN: 'citizen pauper exile',
  CAMP: 'soldier',
  CAESAR: 'caesar',
  BOY: 'ward',
  PRINCE: 'caesar ward',
} as const;
export const ACTION_BANDS: Record<keyof typeof ACTION_ROLES, string> = {
  GROWN: `capt_day leave_school study_rhetoric train_arms study_philosophy manage_estates cultivate_informants spouse_salon propose_law carry_bill govern extort
    drill give_battle ext_letter ext_gift ext_news ext_commend ext_debt ext_secret sacrifice consult_haruspex watch_skies
    pontifical_ruling sibylline_oracle sacred_feast take_auspices paint_sign vow_temple join_cult abroad_letter provincial_works
    campaign_march campaign_forage campaign_siege campaign_storm winter_quarters levy_auxiliaries consul_agenda consul_levy censor_lectio
    censor_contracts censor_princeps lay_down_command estate_orders keep_parentalia keep_megalesia keep_october keep_saturnalia
    keep_compitalia intercalate rex_auxilia write_memoirs senex_tradit senex_ordinat raise_temple incubation serve_church choose_patron attend_instruction
    aid_christians religious_edict lex_sacra ask_lex seek_vates call_bishop speak_faith go_with_them recall_kin house_church send_mission state_cult pilgrimage near_talk near_counsel near_gift near_grant near_promise near_peace
    sell_partes go_baths sell_familia dictator_edict buy_servant free_servant bellum_indicere amicitia_renew near_letter
    choose_ambition`,
  BENCHES: `go_races`,
  EVERYONE: `firm_found firm_day firm_seek firm_rival side_begin side_work tent_spend vicus_men enrol_course attend_course rest solus_work contubernium tent_serve tent_learn tent_home tent_work tent_knot tent_role dux_visit dux_ask`,
  PRIVATE: `exul_day exul_ask tent_ask home_town solus_stone take_calling practise_calling take_work prepare_case canvass largitio endorsement lend_senators serve_legions audit_treasury
    grain_supply hold_court rouse_plebs purple_bid cross_rubicon fund_cause rally_cause feud_reconcile feud_terms feud_dirt
    seek_priesthood mithraeum petition_post post_duty post_skim post_resign abroad_season seek_staff_post staff_duty lead_column hold_assizes
    seek_prorogation aedile_games aedile_works quaestor_skim quaestor_grain praetor_edict praetor_quaestio seek_command_senate
    seek_command_people lend_to_senator call_loan receive_callers keep_lupercalia borrow repay_debt call_favour court_legacy
    call_in_favour ask_favour market_day petition_religion petition_citizenship father_help vestal_intercede counter_rival seek_board
    praetura_ask tres_ask board_mint board_watch board_freedom board_streets exs_recall_letter exs_foe_letter lib_redime lib_salutat lib_monumentum
    lib_magister lib_sevir enlist_ranks institor_send institor_tell mercator_go ride_frontier court_provincials write_to_rome treat_rival`,
  TOWN: `plebs_day plebs_ask senex_docet senex_iudex senex_sententia finance_venture tirocinium befriend patronage speech_rostra plead_case prosecute private_games court_salutatio
    mala_bread mala_hide mala_bury mala_child church_defensor plead_church`,
  CIVIL: `banquet endow_building great_work household_style found_titulus`,
  CAESAR: `donative flatter_senate imperial_grain proscribe appoint_prefect appoint_guard_captain groom_heir commend_candidate imperial_forum
    imperial_tour`,
  CAMP: `camp_ask legion_drill legion_tentmates legion_letters legion_dice legion_volunteer legion_train legion_leave`,
  BOY: `child_play child_forum child_campus child_mischief child_foster child_shrine child_accounts child_mother child_library child_nurse
    child_atrium child_salutatio child_bird solus_shine`,
  PRINCE: `puer_council puer_games puer_camp puer_sit puer_play puer_out`,
};
