// The flags that outlive the head of the house: the world's, the house's, those marked with the man's own id, and those the
// system that owns them drops by itself. Every other flag must be gone when the heir takes his place (tests/r536f.test.ts).
// A new flag fails that test until it is cleared (engine/successionKeys.ts, or its own module) or, if it is not the dead
// man's, named here. A star stands for whatever is filled in after the prefix.
const list = (t: string) => t.trim().split(/\s+/);
export const KEPT_FLAGS = list(`
stagesOn boyhood solStone viaAt homeRegard patriaGone patriaPatron patriaVisit patriaVisits patriaPlead ori_day_*
creedSaid cultRenewed houseChurch oldGods_* solGiven taken_*
cannaeBenches feudPeace bondSeen_amicitia westLost_* malaBuried fin_* westAt westOut_* westLost_britannia westLost_africa succN reditusBack_* hg_tra_departure hg_salva
occ_* vernaAt vernaOld_*
workT_* workN_* workN_toga schoolScene_s* boyRead boyReadNot boyFamous boyPrize boyWays boyTables wardFeud talkShown heresAt heresN battlesBefore
freed_* libAt libPlot libTomb
fastiOutLast gal_* gal_clientAt gal_houseAt gal_letterAt fc_galliae fn_palmyra_falls tl_rising_postumus an_bier an_kin
day_*
hitch_*
hg_* door_* hg_dec_beroe hg_dec_news hg_dec_philippopolis
hl_col_* hl_law_* hl_war_* tl_war_caesar
casN_* casV_* casAt_* casusAt casusOwed acqV_* defixioGone dacCaput dacLudi hum_* hum_patronus hum_sponsa hum_libertus hum_incendium hum_debitum dac_rex humAt humMan humDebt
iterLeft ctIssueAt ctIssueN fenvYours handedOver_* rcm_jugurtha_numantia reserveTold sb_colline sb_march staffScheme timesAccused trv_* trv_philippi trv_actium trv_alexandria trv_war
abroadHospesYear abroadLegatioAt abroadWarnN acqMet acqN_* adoptioAt adrianople adriftYear adulatioAgrippina adulatioAt adulatioGauls
adulatioMovedYear adulatioPallas adulatioPiso adulatioSilentYear adulterySeen aedAt aedYear aemulusGone afrGrain afrSyphax afrSyphaxEcho alimentaCap
alimentaPaid alimentaSeen alliance_* altar384 altarVictory amicitia_* amicusRex_* amphi80 annDig ann_* antPlagueSeen apoAt apoDue arbAt arbBack
arbFrom arbReach arbStage armySacrifice asiaStake askedAt auditFinds auditYear avusAt bacchanaliaHit badAqueduct balneaeAt balneaeAt_* bathMonth
battleGroundOpen beard_* blackBanquetSeen brShare_* brTurned_* britCall britLoan britOffer britPaid britRevolt burialAt burialSeen caesarLoan
caesarLoanDue calendarDrift calendarReformed cannAfrica cannAfricaFrom cannHeard cannRange cannRanks cannensis capt captCannae captFriend captFrom
captNext captPeril captPrice captServed captSold captSoldNews captTries captatioAt captatioVisit captatioVisits caristiaAt case_* catilineVote cd_*
censorDined censorUntil cgWait_* cheats childDog childTriumphSeen christianHouse circusCaesar_* circusLastName civLast cladesAquila cladesMancinusAt
cladesVarusNews cladesWarFrom cladesWarProg cladesWarWon clades_* clades_varus clemency cmFrom cmPost cme_gladius cme_indi cme_theatrum coa_* collegaShut
collegaSkyN collegaSkyYear collegaVoidYear collegaYear colonies commendYear compitaliaWait compitaliaYear consiliumYear contioAt contractsLet
contubAshesAt contubFeverAt contubFlogAt contubLetterAt contubOrphanUntil contubWardsUntil conventusAppealAt conventusCaseAt conventusTourV
conventusTourYear convivaAt convivaCrystal convivaOpen cp_* cp_freedman cp_heir cp_prefect cp_stoic cp_wife creditCrisisSeen crowdAt crown_*
crownsWeighed ctMoveAt ctPetAt cultAt cvAt cwCooldown cwMonths cwProgress cwSoldAt dacAt_* dacAt_dac_rex dacTrib* dacTribServed damnatioYear debtFled_* decimAt
decimSeen deciusCensor decumaChargeOp defendEnemyAt defiedSenate defixioAt delatores deusAt dictatorAt dictatorEdict dictatorUntil dispensation_*
divinatioAt divineBelieved divorced_* dogAt dogBorn dogLife dogThief domusBurned domusOfferAt donatists dosClaimAt dosClaimFault dosClaimKids
dosClaimSum dosInstLeft dosInstNext dosInstOwed dosStake dosSuitAt dosSum dos_* dreamAt drownedChickens drownedLiver dynastAt edge_thule_held edict212
edict301 edictAt edictMilan emancipated_* embassyAt embassyAt_* episcopusAt equestrian escortSeen eugenius ev_* ev_bribe_offer eveSeen eveYear evn_*
expositioAt extraOfferYear famEpoch famaAt fama_* familia familiaAt familiaCaesar familiaCond familiaHireN familiaNext familiaOfferAt familiaRudisSaid familiaWins famineAt
fastiNextId fasti_drift fatherDebts fatherHelpAt fatherLineN_* fatherLineYear fatherMatch favourAskedAt favourLoanBack fbOn_* fbYear fc_* feOthonian
feStep feastYear fenvAt fenvHeardYear fenvLine fenvLines fenvYear feriaeYear feudAt feudTermsAt figGen fightDetail fightTold floodYear fnWait_* fn_*
fn_aretas_antipas fn_delphi_rocks fn_pompey_temple follisAt follisPaid follisPraetorAt followAt foreignYear forumYear fosterAt fosterDead fosterRose
fosterSon fosterSonAt fosterWed fosterWedAt foughtThisMonth fourEmperors fr_* friendRaceFor friendWithdrewYear frigidus ftrialAt fwCaesarYear
fwPleaOpen fwRest_* fwYear fw_* gabiniaCommander gangWarSeen grAchaiosBond grAchaiosFrom grAchaiosOffered grAchaiosPlea grAchaiosStage grAchaiosVote
grRhodes grSiege grStayHome gr_graeci_150 grainMonth guardianFound guardianHonesty guardianSkim handsAt handsSeen haruspicesYear harvest harvestUntil
hbSol hbThessalonica hb_* hb_valerian lrwon_* hb_abdication hb_constantineMarch hb_galerius hb_maxentius heirAuct heirDebt heirGroomYear heirSeen hibernaAt
hierAeliaFounded historiaAt historiaOpen honorSeen horoscopeDue horoscopeSeen hortensiaAt hospesBond hospesExileAt hospesOffered hospesRefuge
hospesShelter hospesVisitAt hospesVisits hostageCmd hostageDue hostageFrom hostageLoyal hostagePost hostageStage houseMemoirs hwYear hwm_* idomAt
imperAt imperialWorks incubationAt ingratusYear inst:refuge inst:serial insulaAt intercalatedYear invCoalAt invFriendAt invHonAt invTaunt_1
invectiveAt isisHit italiaRebel quotedTold iterAt iterDue iterVow iterWasInRome iudexYear julianDead julianTemples juryAt kinClientsUntil kinRunYear kingNeedAt
kingOffered kingPaidYear kingSince kinloan_* lastCensorElection lastExpulsion lastLoyalty lastShame latusClavus laudAt lcAt lcWait_* lectioCount
lectioYear legateActAt legateOfferYear legatioAt legionChristians legionLoyalty lessonAt letterAt letterN_* letterV libellus liberaAt libraryAt
libraryPeak librarySoldAt libraryVols limesNobleDue loanBook loanInfluence loan_* lr_petra_held luctusAt luctusDied luctusFanum luctusVilla lustrumFor
magisterEquitum magnaMaterSeen maiestasAt mariusTrophies maskForged matronAt memHeirAt memRexAt memoir_* merc:* merc:caught merc:from merc:id
merc:last merc:letterAt merc:letterCaught merc:letterOk merc:months merc:serial merc:stage merc:war merc:winter merc:xBack merc:xCost merc:xOdds
merchantLast mig:open:* milvian milvianDone mithrasAt mkt_* mkt_grain monumentAt morbusAt motherNag_* muneraAt murmurAt mutinyQuiet newCitizen nicaea
novaRoma novercaSeen nundBought nundinaeAt nundinaeL_* nundinaeN nup:d:* nup:e:* nup:from nup:m nup:on:* nup:r:* nup:s:* nuptAt nuptB_* nuptDay oathAt
oathLoanBack oathLoanSum oathYear oath_* octoberAt octoberKept officiaAt oldFriendAt omenYear open_* open_abroad_audience open_abroad_audience2
open_fenv_* open_fterms open_lost open_ripa_* open_trialDay open_veto operaeAsked operaeMen operaeWay operaeYear oracleAt othoLoan otiumAt parentaliaYear partes partesAt partesYear
patronAskAt paxApamea paxDue_* pax_fetiales pd_* peregrinus persecution petitionAt petitionPostAt pignusAt pilgrimAt pleas* plinyAt plotGuard plotSuppressed
plagueAbroadN pmRaceYear poachAt poetAt poetBook poetSeen poetUntil postEnds_* postSceneAt prefectTrusted prerogFor prodigyAt prodigyOwed promiseAt proscSaleYear protegeAt
psNamedBy ps_* publicaniAt publicaniFriend publicaniStake puer_* pupilAsked_* pupil_* purpleAlone purpleAt purpleDue purpleGuard purpleL purpleMonths
purpleOwed purplePaid purpleR purpleTick quaestioAt quakeYear raceMonth rcEndorseLast rebateBetDue rebateSeen reditusAmnesty reditusAt reditusNewReign
refugeDone refugeExileAt refugeFrom refugeGap refugeHome refugeNext refugeRecall refugeStay refugeTaken refugeVisit regAurumAt regiusAsked regiusBond
regiusDebts regiusFrom regiusStage relicsAt religionPetitionAt repealed_* repealed_lex_agraria ripaAt ripaLast ripaRaid ripaStart ripaTick ripaTrade
riteHome_* rt_* seatedYear riteL_* riteLaterAt_* riteLaterAt_lupercalia riteV_* riteW_* rite_* rivalBloc_* rivalConsul_* rivalLettersAt rivalOpposed rmDone_* robigoAt robigoLine
romeFriendAt romeLetter_1 romeLetter_2 rrLoan_* rrLoan_antiochus rulingAt salonMonth salutatioAt salutatioMonth salutatioSeen sawMartyrs sb_* scaenaAt
scaenaBanSeen scaenaLaberius scaenaSon_* sceneMonth scuYear seaLoanAt seaLoanDue seaLoanSingle seaStorm seasonBack cometoAt seasonDone seasonFrom seasonMonths
seated_* secAsked secAt secFever secFreed secLoyal secOffered secSince secWill secularSeen sejFall sejOffer sellaAt sellaDied sellaDiedAt
senateEnrolled senateEveLast senateEveLineLast senateEveSeen senateFavour senexAt seq_dinner_invitation seq_poet shockUntil_* shock_* sibylAt silanianSeen skimmed
sodalSeen sonDebtBarred_* sonDebtK_1 sonDebtK_2 sonDebtN_* sorKeepAt_* sorKeep_* sororAt spoilsDedicated staffBattleYear staffSkirmish standardYear
sterilAt suffCanvassAt suffLobbied suffTabellaSeen suffTertiaYear suitAny suit_* sumptuaryYear tabulaeAt templeAt templeMonth templeNatalis templeQ
templeStage templeYear termsTaken_* tetrarchy theatreSeen theatreVerdictAt tieAskLast tieDoorDone tieDoorMet tieGuestAway tieGuestHome tieLetterDone
dayCourt hb_italia352 tieLetterFrom tieTableAt tiro* tiroCommended tiroDone tiroNext tiroSeason tiroTaskAt tiroTasks tl_rising_* tl_rising_vindex tl_vindexEnd tl_war_*
toga_* toleration tomb_* tourYear treatYear tribDutyAt tribalLaws tribeFavor tribuneChoice tribunePostYear tribusAt honours_* statueAsked_* triumphPetition triumphs_*
trophy_* trustAt tstHush_* tstHush_tst_gabinia tumultusAt tumultusDue tutelaOffered tutelaYear urbsAt urbsHH urbsSeen usuraOfferAt usuraYear
ventureMomentAt vespasianTribune vestalAskedAt vestalTried_* vetLegions veteraniAngry veteraniAsks veteraniAt veteraniColonyN veteraniColonyYear
veteraniDue veteraniEnd veteraniFarmerDue veteraniGreatAt veteraniGreatCol veteraniLeg veteraniLoy veteraniLoyal veteraniMon veteraniN
veteraniPatronDue veteraniPoach veteraniVoteYear veteransAngry veteransLast vicBoyKept vicBoyStage virgoAt visAuletesLoan visWait_* voiceAt divisionAt vowDebt
vowDelays vowDueAt wallsSeen waterYear wed_* bore_* wifeEvAt wifeLeaveAt willSceneAt witnessAt xenCos xenKidGifts xenKids xenTri youthCaseSeen youthSonSeen
oldHeadSeal paterEpistAt paterEpistN paterGraece
hn_cicero_exile sb_cinna inimAt inimN causaN capToldIn libKinEndAt libKinFree libKinPaid
`);
export const KEPT_SFLAGS = list(`
  notiTold
  inceptaTold
patria patriaGave
dom_* dom_sui_*
vernaBoy vernaNext
cosYear_* cosSeri
memorySettled titulus malaChild vowHis raised_* viaSeen amorSeen provSeen magnaSeen casesHeard
hw_mithridates hwc_numantia_fall hwc_numantia_wall hwc_sertorius_perperna
fastiOut_* toldPrinceps pueritiaTold
throneTold nurseDead libKin libKinId libPatron battleDeploySeen
suiTold resUsed magni heresOf
paterRel paterWhere orbisSeen fundusDid fundusEnd inimDid inimEnd libKinDid libKinEnd libKinLeft libKinName
libKin libKinId libPatron
cladesNews hwc_hannibal_trasimene hwc_numantia_treaty hwy_numantia_treaty
humPatronus humLibertus hwc_dacia_sarmizegetusa
comesAsked comesRode lrp_* served_* triumviri
abroadNews_* acReign acclaimYear adulatioMovedBy adulatioMovedFor adulatioMovedUnder adulatioSilentBy adulatioSilentOn adulatioSilentUnder aedDone
afrSyphaxBy afrSyphaxWarn agnomen_* alimentaLand alliedChoice altar384 apoDivus apoHist apoLast apoName arbGift arbOn arbWho background balneaeLast
balneaeMeno balneaeSeen balneaeV_* balneum brHospes brSpared_* capt captAt captId captSeat captWho civDue cladesWar cladesWarName cladesWarProv
cladesWarRole cmCaesar cmIter cmWho cmd_* coEmperor collegaEnemy collegaId collegaSkyLaws collegaVoid commend_* commend_consul contubAshes
contubAvenge contubGrudge contubGrudgeFor contubLetter contubOrphan contubWardsOf convivaOf courtFreedman courtStoic ctPetSeen cwFromPrincipate
cwRebel cwSide decumaWho deditioWar dictator dirtOn divineAncestor dogName dosClaim dosHusband dosInstFam dosInstW dosSuit dosWife episcopusLast
eugenius evocatioTown exEmperor familiaArm familiaFreed familiaHad familiaLanista familiaStar fastiMan_* fasti_* fasti_driftWhy fbAlly_* fdoorLoan fenvHeard
fenvRef feudLast follisCrown follisSons fosterHeir_* fosterLife fosterManu_* fosterOf_* fosterSonName fosterWife friendWithdrew fw_* garrison
grAchaios grAchaiosHome groomedHeir grudge_* heirElder heirFather heirInherited historiaLine historiaOf horoscopeOf hospes hospesAt hostage hostageGens
hostageLord hostagePid hostageWas hostageWay hostageWhy hwLost hw_* hw_cimbri hw_gaul hw_jewish hw_social hwa_* hwa_hannibal_zama hwc_*
hwc_cimbri_arausio hwc_dacia_* hwc_dacia_bridge hwc_goths_abritus hwc_goths_beroe hwc_social_consul_dead hwc_hannibal_* hwc_hannibal_cannae hwc_hannibal_metaurus hwc_hannibal_zama hwc_jewish_jerusalem
hwc_jugurtha_bocchus hwc_parthia2_armenia hwc_parthia2_ctesiphon hwp_* hwr_* hwt_* hwy_* hwy_hannibal_zama hwy_jugurtha_bocchus imperLast inheritedFoe
inst:past iterProv iterTablet iterVowBy iterVowGod iterWho jugDone julianMan kingClient kingFriend kingKey kingPid kingRealm kingsLost lastIssues
lastWonWar lcRes_* mag_* legateRedeem letterCity letterFriend letterKind letterLast letterOf letterWhat limesNoble limesNobleWho loyalAlly lr_* lrb_* lrt_* lrw_*
luctusMemo luctusOf luctusParPid luctusPid luctusSeen marciaBy marciaFriend marciaWife memHead memHeir memHeirOf memHostageWhy memRex memRexHeir
memoirKind merc:* merc:lastBy merc:letterBy merc:letterP merc:letterRoad merc:partner merc:road merc:who merc:xWhat mig:ask:* mig:said:cimbri
mig:said:dardani mourned nemesis newCapital novaRoma nup:at nup:p:* nup:q:* nup:t:* nup:w:* nup:who nuptBride nuptGroom oathLoanTo officiaPledge
origin patronOf peace_* peregDone poetFriend praedo praedoBy praedoSpot praedoX praevId prefect pretender profugi protCmd puerRegius purple
purpleFallen purpleFoe pxZamaBy rcBack_* reditusReign refugeAt regiiDone regius regiusFate regiusGone retiredPrinceps ripaChiefs ripaDone ripaHist
ripaKey ripaLine ripaWho riteEmp riteLater_* riteLater_lupercalia riteMourned riteWho_* rivalDynastFam rivalDynastOf rmBy_* rmOwed_* rmSide_* rmWon_*
rrDid_* rrDid_antiochus scaenaAsked scenario scene_ scene_* seasonAt seasonBackBy cometo cometoBy seasonSeen seasonWho secMaster secretary sellaDiedName
senate_imperio senexClause senexConc senexOf senexSon senexWife siegeTowns sordesTrial sororKept soror_* startedNovus sterilWife templeBid templeDone
templeGod throneClaim tieAbroad tieGuest tieGuestWhere tiroLost tiroOf tiroPatron tl_fled_* tl_init tl_off_* tl_rose_* tl_side tl_since tl_throne
tl_throneAt tl_throneOn tribDutyLast triumphPetitionId tumNames tumultusLast urbsCh usura veteraniBy veteraniColony veteraniColonyBy
veteraniColonyKind veteraniColonyProv veteraniColonyTown veteraniFrom veteraniGreatBy veteraniKind veteraniLegion veteraniOf veteraniProv
veteraniStreetOf veteraniTroop veteraniWarOf vicBoy vicHost vicRediit viduae visDid_* visDid_massiva visDid_ptolemy6 vowFor vowGod vowUnpaid witnessAgainst
xenBy xenSpouse youthCaseOf
oldHead oldHeadDone oldHeadMemo
`);
