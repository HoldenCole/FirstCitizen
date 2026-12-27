// What an event's picture is of, when it is not the place it happens in: the thing the telling turns on, drawn close
// (ui/stillLife.ts), or a scene made for it (ui/setPieces.ts). A place with nobody in it tells a player nothing of a key
// that fits no lock. Named by hand, event by event; a letter with nothing else to show is a letter. Pure.
import type { Subject, Piece } from './setPieces';
import type { Still } from './stillLife';

const THING: Partial<Record<Still, string>> = {
  letter: 'hg_dec_fallen',
  halves: 'hospitium_offer vicinus_token aevi_obses aevi_obses_2', key: 'arcanum aevi_vilicus_2 aevi_punctum',
  ring: 'prim_anulus_2 hora_sulla pue_tut1 exs_anulus', knife: 'hg_soc_drusus', dagger: 'hg_cap_dagger throne_dagger backlash_plot assassination_plot',
  mask: 'mask_titulus mask_exposed', masks: 'child_masks hg_tib_masks propos_ask house_disappointed', actorMask: 'scaena_star scaena_ban scaena_son scaena_stage scaena_laberius filius_mimic vox_fav_5',
  razor: 'first_beard aevi_rasor hg_as_prices', purse: 'bribe_offer filius_offer servus_offer foster_savings friend_loan loan_request officium_loan kin_loan purple_bribe rc_bribe sec_bribe loan_repaid honorarium_gift pue_foe5 hg_bed_echo vox_fav_3',
  money: 'usura_ask brit_offer purple_debt novicius_pay cst_pay tent_saving servus_chreste credit_crisis caes_donative inim_codicilli', bronzeMoney: 'aevi_aes follis_census aevi_pensio aevi_pensio_2 pue_shop3', bearded: 'orb_princeps board_coin hg_fin_coin ripa_coin aevi_octava',
  jars: 'fo_flood_cellar venture_moment hg_as_nummi merc_merx aevi_harena pue_shop1', stamped: 'prim_signum prim_signum_2', goldCup: 'conviva_gold', glass: 'conviva_crystal aevi_vitrum aevi_vitrum_2', twoCups: 'filius_table filius_after drink',
  dish: 'tutor_lanx hora_cicero', silver: 'egen_silver urbs_spolia', spoons: 'prim_argentum prim_argentum_2', figs: 'pg_carthage novicius_ager_2 orb_ficus prim_ficus_2 orb_heredes aevi_manes_2', loaf: 'hg_fin_roots hg_cann_busa novicius_lingua grain_famine prim_arcula_2 grain_riot hg_gal_narbo aevi_furnus aevi_furnus_2 orb_furnus alimenta hg_ala_ration pue_xn3 hg_dec_prison',
  crust: 'echo_bread moment_supply hg_arc_feast', cheese: 'prim_municipes throne_known', eggs: 'pue_hen', shrooms: 'ct_move_wife', pot: 'pue_soil1 aevi_poenulus_2 aevi_poenulus', honey: 'aevi_mel aevi_mel_2', shards: 'pue_cat', vase: 'aevi_corinthus',
  sword: 'novicius_gladius comes_gladius throne_reward', woodSword: 'pue_foe1 familia_rudis', hooves: 'comes_lorica', shield: 'novicius_scutum novicius_scutum_2 hg_st_york', signShield: 'hg_pons_camp',
  boots: 'moment_boots', sandals: 'pue_mat1 pue_soil2 egen_cobbler', mill: 'novicius_corn', dice: 'camp_dice_brawl hg_fin_draft', board: 'hora_scaevola', lamp: 'aevi_sabbata ver_damno', lampOut: 'egen_lamp lib_kin_lamp caecus', lamps: 'aevi_lucerna aevi_lucerna_2 hg_cat_lamps', waterClock: 'casus_causa filibuster_day hg_bib_cato filibuster_against',
  wreath: 'comes_laurea comes_lucullus comes_petra child_prize orb_corona', crown: 'follis_crown rr_juba comes_zeugma xenia', diadem: 'vis_diegis comes_apis vis_parthamasiris rr_parthamaspates rr_vonones rr_tiridates lr_pharnaces cg_commagene case_king', sceptre: 'ripa_ptolemy',
  head: 'hg_fin_stone portrait hora_cremutius caes_statue orb_princeps2', noNose: 'aevi_nasus aevi_nasus_2 damnatio', hand: 'aevi_corinthus_2', stele: 'epitaph cst_club lib_titulus hora_verginius ver_ruina', mason: 'aevi_scalptor aevi_scalptor_2 hg_as_chisel hg_st_chisel', boundary: 'ripa_stone orb_terminus pue_soil4 case_boundary fundus_vicinus', milestone: 'hg_st_valerian lis_fama_6 aevi_milesimus_2 hora_frontinus',
  bronze: 'patron_city edict_caracalla aevi_capita hg_tib_bronze comes_antiochia monument aevi_capita_2 cst_bronze', notice: 'hg_stars_notice case_prices edict_prices hg_bib_walls id_proscribed sulla_proscription su_auction persecution_orders great_sacrifice lis_comitia proscriptions edict_milan', chalk: 'aevi_creta aevi_creta_2 egen_baker', scrawl: 'rival_smear echo_verse poet_verses walls_paint pue_xn2 walls_mock',
  chest: 'gr_treasure qp_chest infra_accounts aevi_aes_2 cst_seal lib_kin_dos horoscope_found dac_thesaurus', treasure: 'treasure hg_capta_vessels regis_aurum jugurtha_gold', box: 'prim_cista prim_arcula pue_r_mat filia_box tent_silver throne_ring moment_gift lis_mors',
  earring: 'pue_mat2', toga: 'own_toga pue_measure hostage_toga', stripedToga: 'lib_curia infra_lectio lib_petitor', purple: 'aevi_purpura', cap: 'sec_freedom lib_annus intro_libertus civitas_granted episc_manumit testamentum', curse: 'defixio_found circus_curse defixio_offer defixio_trial urbs_curse',
  scales: 'hg_as_gold hg_as_gold_again hora_scaurus', weight: 'prim_pondus prim_pondus_2 aedile_weights orb_gaius', urn: 'province_lots quaestor_lots proconsul_lot trial_jury vestal_lot decimatio_lot hg_tab_aloud', ashes: 'hg_tib_ashes burial_bones throne_bones', eagle: 'comes_signa comes_signum cst_roses hg_st_ides army_sacrifice cst_vault',
  vine: 'aevi_altera camp_cruel_centurion', brokenVine: 'aevi_altera_2', horn: 'aevi_tuba aevi_tuba_2', plough: 'aevi_aratrum aevi_aratrum_2 hier_aelia', cherries: 'aevi_cerasus', sprout: 'aevi_cerasus_2', fountain: 'aevi_aqua moment_water', dryFountain: 'aevi_aqua_2 aevi_punctum_2 water_theft', nuts: 'pue_nuts pue_foe1s fest_saturnalia', tooth: 'pue_tooth vox_widow_2',
  tile: 'uxor_clay uxor_stamp uxor_sold uxor_bad uxor_enemy uxor_pit', chair: 'inim_finis sella_away sella_helvidius maiestas_cited sella_vote sella_charge hg_syr_kneel', fasces: 'tres_fasces collega_start hg_bib_syria', brokenRods: 'hg_bib_basket', toys: 'expositio_reditus expositio_dies', flint: 'oath_lapis pax_fetiales', shells: 'hora_laelius', sacks: 'imp_famine merc_portorium lib_tessera hg_pons_corn egen_dole ripa_grain novicius_theft', pepper: 'hg_ala_pepper',
  bough: 'amicus_mortuus inim_funus aemulus_dies luctus_annus', chain: 'aevi_delator_2', bullets: 'moment_shot', bench: 'aevi_delator pue_last orb_tiberius', figurine: 'aevi_bocchus aevi_bocchus_2 aevi_hortus', cloak: 'egen_cloak pue_cloak hg_soc_sagum', doorpost: 'pue_post',
  rolls: 'library_offer library_sale library_bequest persec_book traditor pue_books tiro_t_reading centumviri_publish hg_tet_books', bookRoll: 'poet_book deus_heres aevi_epigramma aevi_epigramma_2 aevi_codices pue_greek2 pue_greek3 puer_re_master persec_acts otium_dialogue', black: 'amicus_obit memoria_heir inst_mors inst_heir', tablets: 'child_tablet pue_letter prim_oratiuncula prim_vocales aet_dictum pue_greek1 lis_nomen_4 father_debts steward_theft lib_iusiurandum prim_abacus last_accounts', tablets2: 'limes_tablets partes_offer sea_loan prim_syngrapha lis_test_3 debt_due echo_paper aevi_numeria novicius_dilectus', torn: 'ac_renuntiatio',
  packet: 'filius_proof hg_cat_letters tiro_t_letter inst_gift aevi_aurelii tst_cyrene tst_bithynia', letter2: 'hg_fin_letters throne_exile exile_letters',
};
const SCENE: Partial<Record<Piece, string>> = {
  redMoon: 'eclipse', king: 'spolia_challenge', fire: 'fire_insula imp_fire hora_crassus pue_pal4s aedile_brigade prim_incendium prim_incendium_2 hum_incendium inst_clades imper_brigade', fallen: 'prim_paries_2 insula_cracks', slope: 'prim_paries', oldBeard: 'aevi_rasor_2', quake: 'earthquake comes_terrae_motus', flood: 'tiber_flood hg_res_door', emptyHall: 'hg_fin_hall', ash: 'ver_vesuvius',
  camps: 'cann_camps hg_dec_philippopolis novicius_galli', capitol: 'fe_capitol', sign: 'milvian_vision', elephants: 'cann_zama aevi_elephas aevi_elephas_2', triumph: 'child_triumph ver_triumphus hg_fin_triumphs vis_zenobia hg_tem_triumph', wicker: 'capt_peril_fire', cauldron: 'capt_peril_cimbri', fawn: 'hwc_sertorius_fawn',
  ropes: 'hg_tib_ropes hg_syr_statues', lion: 'comes_leo', boats: 'colq_bridge', pier: 'dac_pons', ice: 'ripa_ice', crane: 'pue_crane casus_opus',
};
/** scenes of the night whatever the hour of the telling, and those that nobody could see in the dark */
export const DARK: ReadonlySet<Piece> = new Set<Piece>(['redMoon', 'camps']), DAYLIT: ReadonlySet<Piece> = new Set<Piece>(['king', 'sign', 'elephants', 'triumph', 'lion', 'crane', 'pier', 'oldBeard', 'slope', 'ash']);
const OF = new Map<string, Subject>();
for (const [still, ids] of Object.entries(THING) as [Still, string][]) for (const id of ids.split(' ')) if (id) OF.set(id, { still });
for (const [piece, ids] of Object.entries(SCENE) as [Piece, string][]) for (const id of ids.split(' ')) OF.set(id, { piece });
OF.set('spolia_claim', { still: 'armour', setting: 'capitol' });
export const SUBJECT_IDS: readonly string[] = [...OF.keys()];

/** the rooms where a letter is read; one that reaches him in the field or at the door is the place's */
const READ = /^(desk|study|library|atrium|chamber|loom|tent|mess|barrack|morning|palace)$/, FORMS: readonly Still[] = ['letter', 'packet', 'letter2', 'tablets'];
export function subjectOf(t: { id: string; image?: string; title: string }, place: string): Subject | undefined {
  if (t.id === 'propos_ask' && t.title !== 'The Day for the Masks') return t.title === 'The Bigger Half' ? { still: 'cheese' } : undefined; // the wall of masks is for the house that has one (R846)
  const own = OF.get(t.id); if (own && !(t.id === 'lib_tessera' && /Vote/.test(t.title))) return own; // a citizen's tribe is a vote first, and a ticket for the corn later
  if (READ.test(place) && (t.image === '✉' || /\b[Ll]etters?\b|\bwrites from\b/.test(t.title))) { let h = 0; for (const c of t.id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return { still: FORMS[h % FORMS.length] }; }
  return undefined;
}
