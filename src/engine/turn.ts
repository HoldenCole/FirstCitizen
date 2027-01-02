import { runHabits } from './habits';
import { keepPace } from './quies';
import { bringBrides } from './sponsae';
import { fortunaMonthly } from './fortuna';
import { isPauper, whoNow } from './whoNow';
import { resMeets } from './res';
import { magnusComes, magnusMeets } from './magnus';
import { magistratesTurn, marchYear, oldSave, seated, toPolls } from './romanYear';
import { imperialNames } from './factionNames';
import { rememberDeeds } from './natura';
import { eduCapacity, schoolingMonthly } from './education';
import { annalsYearly } from './annals';
import { isWard, wardMonthly } from './childState';
import { kinYearly } from './kinState';
import { pruneDead } from './prune';
import { seatLaterFigures } from './newgame';
import type { GameState, Property } from './types';
import { LAWS } from '../data/laws';
import { canitiesScene } from './canities';
import { iraScene } from './domusIra';
import { vernaScene } from './vernae';
import { VOTE_PRICE } from '../data/petitio';
import { tellIndex } from './told';
import { OFFICES, ELECTION_MONTH } from '../data/offices';
import { PROPERTY_TYPES } from '../data/world';
import { TRAITS } from '../data/traits';
import { chance, clamp, gauss, rand, randInt, pick } from './rng';
import { ruleScale } from './rules';
import {
  addYears, age, applyWorldDeltas, fmtMoney, fullName, log, netWorth, player, rankOf, influenceCap, dignitasFloor, popularityRest, stat, shortName, lawEnacted, isPrinceps,
  trimLog,
} from './util';
import { rulerWords } from './rulerWords';
import { forget } from './memo';
import { holdElections, inaugurate, polled } from './elections';
import { petitioMonthly } from './comitia';
import { honosCalls, honosKeepsLot, honosMonthly, honosTurn, honosVotes } from './honos';
import { certamenTurn } from './certamen';
import { opusTurn } from './opus';
import { benchesAfterCannae, leadershipMonthly, resolveMotion, scheduleMotion, updateSeats } from './senate';
import { birthTick, educationTick, yearlyHealth } from './family';
import { assignCommand, endCommand, monthlyWars, yearlyWars } from './military';
import { onStreet } from './vicusState';
import { EVENTS, heldScenesMonthly, pickRandomEvent, setAside } from './events';
import { runFocus } from './focus';
import { mosMonthly } from './mos';
import { ianuaMonthly } from './ianua';
import { immuneFromTrial, absMonth, dropDeadTrial } from './courts';
import { upkeepPerMonth } from './actions';
import { npcYearly } from './npc';
import { checkEra } from './era';
import { expectationsYearly, feudMonthly } from './houses';
import { courtMonthly } from './court';
import { coniuratioMonthly } from './coniuratio';
import { courtiersMonthly } from './courtiers';
import { quaestorLots } from './offices';
import { checkAchievements } from './achievements';
import { provincesMonthly, provincesYearly } from './provinces';
import { civilWarMonthly } from './civilwar';
import { histWarsMonthly } from './histwars';
import { regesComitesMonthly } from './regesComites';
import { captivitasMonthly } from './captivitas';
import { cannensesMonthly } from './cannenses';
import { SOLDIER_RANKS, soldierMonthly } from './soldier';
import { castraMonthly } from './vitaCastrensis';
import { seasonMonthly } from './season';
import { citizenshipMonthly } from './citizenship';
import { allowance, allowanceLabel, heirMonthly } from './heir';
import { religionMonthly } from './religion';
import { imperialMonthly, postSalary, yieldPost } from './imperial';
import { contemporariesMonthly } from './contemporaries';
import { republicBeats } from './republicBeats';
import { arcsMonthly } from './arcs';
import { columnMonthly } from './cannaeEquites';
import { consulsHeldBack } from './consulesSeri';
import './arcGracchi';
import './arcCatiline';
import './arcSulla';
import './arcIdes';
import './arcCannae';
import './arcGaius';
import './arcFourEmperors';
import { postingsMonthly } from './postings';
import { ambitionsMonthly } from './ambitions';
import { boardsMonthly } from './boards';
import { rivalCandidatesMonthly } from './rivalCands';
import { backlashMonthly } from './backlash';
import { priceMonthly } from './battlePrice';
import { quotedMonthly } from './quoted';
import { daysMonthly } from './dayTold';
import { acquaintancesMonthly } from './acquaintances';
import { kinAmbitionsMonthly } from './kinAmbitions';
import { flavianBeats } from './imperialBeats';
import { dictatorMonthly } from './dictator';
import { onTheDayMonthly } from './onTheDay';
import { firstManOf } from './historyLock';
import { historyDaysMonthly } from './historyDays';
import { householdMonthly } from './household';
import { rivalsMonthly } from './rivals';
import { regisAurumMonthly } from './regisAurum';
import { puerRegiusMonthly } from './puerRegius';
import { throneMonthly } from './acclamatio';
import { puerMonthly } from './puerAugustus';
import { voxMonthly } from './voxPrincipis';
import { christianMonthly } from './christianEmpire';
import { faithMonthly } from './faith';
import { episcopiMonthly } from './episcopi';
import { lawPeace, legesMonthly } from './legesSacrae';
import { conversioMonthly } from './conversio';
import { vatesMonthly } from './vates';
import { origoMonthly } from './origo';
import { solusMonthly } from './solus';
import { duxMonthly } from './dux';
import { officiumMonthly } from './officium';
import { tabMonthly } from './tabernaculum';
import { ranksMonthly } from './castra';
import { proci } from './proci';
import { boyDecides } from './puer';
import { gradusMonthly } from './gradus'; // after the other files that add to a boy's list
import { decisionsMonthly } from './decisions';
import { moreDecisionsMonthly } from './decisionsMore';
import { patronIncome, policyStability } from './faithState';
import { capacityBonus, incomeBonus, servant, servantUpkeep, upkeepFactor } from './householdState';
import { callingMonthly, callingPay, marketMonthly, propertyFactor, propertyRisk, propertyUpkeep, propertyVariance, sordidYearly, venturesMonthly } from './commerce';
import { prodigyMonthly } from './prodigy';
import { greatnessMonthly } from './greatness';
import { veteraniMonthly } from './veterani';
import { decumaHerculisMonthly } from './decumaHerculis';
import { infraCensumMonthly } from './infraCensum';
import { decimatioMonthly } from './decimatio';
import { historicusMonthly } from './historicus';
import { convivaCaesarMonthly } from './convivaCaesar';
import { tiroPatronusMonthly } from './tiroPatronus';
import { quaestorPaterMonthly } from './quaestorPater';
import { honorariumMonthly } from './honorarium';
import { sellaVacuaMonthly } from './sellaVacua';
import { hortensiaMonthly } from './hortensia';
import { rivalDealsMonthly } from './rivalDeals';
import { religionPoliticsMonthly } from './religionPolitics';
import { salutatioMonthly } from './salutatio';
import { putBack } from './cotidieState';
import { electionEveMonthly } from './electionEve';
import { elderMonthly } from './elder';
import { familyVoicesMonthly } from './familyVoices';
import { pontifexMonthly } from './pontifex';
import { creditorsMonthly } from './creditors';
import { courtsEveMonthly } from './courtsEve';
import { indiciaMonthly } from './indicia';
import { machinaeMonthly } from './machinae';
import { ianuaeMonthly } from './ianuae';
import { favoursMonthly } from './favours';
import { kingsMonthly } from './kings';
import { regiiMonthly } from './regii';
import { protectorMonthly } from './protector';
import { vicinusMonthly } from './vicinus';
import { finitimiMonthly } from './finitimi';
import { limesMonthly } from './limes';
import { ripaMonthly } from './ripa'; // beyond the river: a scene a season on a frontier post, its chiefs remembered by the house (R491)
import { visitorsMonthly } from './romeVisitors';
import { curiaMonthly } from './curiaGentium';
import { testamentaMonthly } from './testamenta';
import { patresMonthly } from './patresGentes';
import { graeciaMonthly } from './graecia';
import { legatiMonthly } from './legatiPacis';
import { firstContactMonthly } from './firstContact';
import { migrantesMonthly } from './migrantes';
import { belliReditusMonthly } from './belliReditus';
import { profugiMonthly } from './profugi';
import { jugurthaMonthly } from './jugurtha';
import { exitusMonthly } from './exitus';
import { versuraeMonthly } from './versurae';
import { rivalFuneralMonthly } from './rivalFuneral';
import { wifeMonthly } from './wife';
import { nearMonthly, nearScene } from './coniunx';
import { mediumScene, soldUp } from './vitaeState';
import './propositum';
import './certFinis';
import { vowScene } from './propositumState';
import { heirScene } from './heres';
import { backScene, raisingScene } from './educatio';
import { viaMonthly, viaScene } from './via';
import { amorMonthly, amorScene } from './amor';
import { lateScene, thinYear } from './serus';
import { magnaHolds, magnaMonthly } from './magnaeProvinciae';
import { plotScene } from './insidiae';
import { provinceScene } from './annusProvinciae';
import { noviciusMonthly, noviciusScene } from './novicius';
import { diesScene } from './dies';
import { arcBegins, arcScene, keptWaiting } from './sui';
import { pythiaMonthly } from './pythia';
import { censusMonthly } from './census';
import { legatesMonthly } from './legates';
import { boyhoodMonthly } from './boyhood';
import { pueritiaMonthly } from './pueritia';
import { streetBack } from './vicusRediit';
import { monthGives, saved } from './puncta';
import { vocatioMonthly } from './vocatio';
import { alumnusMonthly } from './alumnus';
import { lettersMonthly } from './letters';
import { invectiveMonthly } from './invective';
import { jurorMonthly } from './juror';
import { senateVoiceMonthly } from './senateVoice';
import { lacessitMonthly } from './lacessit';
import { wifeArcMonthly } from './wifeArc';
import { vowsMonthly } from './vows';
import { aemulusMonthly } from './aemulus';
import { hostageMonthly } from './hostage';
import { captatioMonthly } from './captatio';
import { embassyMonthly } from './embassy';
import { friendRaceMonthly } from './friendRace';
import { officiaMonthly } from './officia';
import { amicusMonthly } from './amicusCaesaris';
import { secretaryMonthly } from './secretary';
import { templeMonthly } from './templeVow';
import { invidiaMonthly } from './invidia';
import { youthCaseMonthly } from './youthCase';
import { triumphMonthly } from './triumph';
import { horoscopeMonthly } from './horoscope';
import { silanianMonthly } from './silanian';
import { adulteryMonthly } from './adultery';
import { dreamsMonthly } from './dreams';
import { collegaMonthly } from './collega';
import { domusMonthly } from './domus';
import { morbusMonthly } from './morbus';
import { poetMonthly } from './poet';
import { promisesMonthly } from './promises';
import { athensMonthly } from './athens';
import { rebateMonthly } from './rebate';
import { seaLoanMonthly } from './seaLoan';
import { dosMonthly } from './dos';
import { centumviriMonthly } from './centumviri';
import { conventusMonthly } from './conventus';
import { nuptiaeMonthly } from './nuptiae';
import { senatusMunusMonthly } from './senatusMunus';
import { aedilitasMonthly } from './aedilitas';
import { urbsCaptaMonthly } from './urbsCapta';
import { suffragiumMonthly } from './suffragium';
import { maiestasMonthly } from './maiestas';
import { reditusMonthly } from './reditus';
import { senexNuptiaeMonthly } from './senexNuptiae';
import { iterMonthly } from './iter';
import { adulatioMonthly } from './adulatio';
import { sororMonthly } from './soror';
import { follisMonthly } from './follis';
import { praeturaMonthly } from './praetura';
import { tresviriMonthly } from './tresviri';
import { episcopusMonthly } from './episcopus';
import { provinciaVerdictMonthly } from './provinciaVerdict';
import { virgoSacraMonthly } from './virgoSacra';
import { persecutorMonthly } from './persecutorum';
import { balneaeMonthly } from './balneae';
import { scaenaMonthly } from './scaena';
import { familiaMonthly } from './familia';
import { iudiciumDomesticumMonthly } from './iudiciumDomesticum';
import { expositioMonthly, namingDay } from './expositio';
import { adoptioRogataMonthly } from './adoptioRogata';
import { sterilitasMonthly } from './sterilitas';
import { luctusMonthly } from './luctus';
import { circusMonthly } from './circus';
import { homeNewsMonthly } from './homeNews';
import { tributeWithheld } from './galliae';
import { galliaeMonthly } from './galliaeScenes';
import { summerMonthly } from './annus337';
import { imperatorMonthly } from './imperator';
import { nundinaeMonthly } from './nundinae';
import { evocatioMonthly } from './evocatio';
import { usuraMonthly } from './usura';
import { streetWarMonthly } from './streetWar';
import { youngHeirMonthly } from './youngHeir';
import { defendEnemyMonthly } from './defendEnemy';
import { divinatioMonthly } from './divinatio';
import { oldFriendMonthly } from './oldFriend';
import { handsMonthly } from './hands';
import { creditCrisisMonthly } from './creditCrisis';
import { theatreMonthly } from './theatre';
import { escortMonthly } from './escort';
import { lastCaseMonthly } from './lastCase';
import { compitaliaMonthly } from './compitalia';
import { spoliaMonthly } from './spolia';
import { wallsMonthly } from './walls';
import { rivalLettersMonthly } from './rivalLetters';
import { feriaeMonthly } from './feriae';
import { octoberHorseMonthly } from './octoberHorse';
import { annalYearly, consulship } from './fasti';
import { epitaphMonthly } from './epitaph';
import { robigaliaMonthly } from './robigalia';
import { praevaricatioMonthly } from './praevaricatio';
import { magnaMaterMonthly } from './magnaMater';
import { insulaMonthly } from './insula';
import { deditioMonthly } from './deditio';
import { caristiaMonthly } from './caristia';
import { legatioMonthly } from './legatio';
import { theatreVerdictMonthly } from './theatreVerdict';
import { fideicommissumMonthly } from './fideicommissum';
import { devotioMonthly } from './devotio';
import { monumentMonthly } from './monument';
import { tabulaeNovaeMonthly } from './tabulaeNovae';
import { patronCityMonthly } from './patronCity';
import { sodalitasMonthly } from './sodalitas';
import { testamentumMonthly } from './testamentum';
import { eclipseMonthly } from './eclipse';
import { earthquakeMonthly } from './earthquake';
import { blackBanquetMonthly } from './blackBanquet';
import { firstBeardMonthly } from './firstBeard';
import { standardMonthly } from './standard';
import { caecusMonthly } from './caecus';
import { aetasMonthly } from './oldAge';
import { fieldBar } from './oldAgeState';
import { floodMonthly } from './flood';
import { secularGamesMonthly } from './secularGames';
import { sumptuaryMonthly } from './sumptuary';
import { waterTheftMonthly } from './waterTheft';
import { alimentaMonthly } from './alimenta';
import { consiliumMonthly } from './consilium';
import { iudexMonthly } from './iudex';
import { portraitMonthly } from './portrait';
import { sacramentumMonthly } from './sacramentum';
import { maidenSpeechMonthly } from './maidenSpeech';
import { tutorWillMonthly } from './tutorWill';
import { haruspicesMonthly } from './haruspices';
import { proscriptionSaleMonthly } from './proscriptionSale';
import { damnatioMonthly } from './damnatio';
import { antoninePlagueMonthly } from './antoninePlague';
import { imaginesMonthly } from './imagines';
import { avitumMonthly } from './avitum';
import { militesMonthly } from './commilitones';
import { provocatioMonthly } from './provocatio';
import { hospitiumMonthly } from './hospitium';
import { tutelaMonthly } from './tutela';
import { ingratusMonthly } from './ingratus';
import { laudReturnMonthly } from './laudReturn';
import { operaeMonthly } from './operae';
import { tribusMonthly } from './tribules';
import { libraryMonthly } from './library';
import { morningCrowdMonthly } from './morningCrowd';
import { dynastMonthly } from './dynast';
import { followingMonthly } from './following';
import { muneraMonthly } from './munera';
import { rivalPoachMonthly } from './rivalPoach';
import { collactaneusMonthly } from './collactaneus';
import { avusMonthly } from './avus';
import { otiumScenesMonthly } from './otiumScenes';
import { bonaLibertorumMonthly } from './bonaLibertorum';
import { followerTrialMonthly } from './followerTrial';
import { contioMonthly } from './contio';
import { defixioMonthly } from './defixio';
import { famaMonthly } from './fama';
import { podagraMonthly } from './podagra';
import { canisMonthly } from './canis';
import { partesMonthly } from './partes';
import { witnessMonthly } from './witness';
import { edictsMonthly } from './edicts';
import { amphitheatrumMonthly } from './amphitheatrum';
import { britanniaMonthly } from './britannia';
import { seianusMonthly } from './seianus';
import { filibusterMonthly } from './filibuster';
import { supremiMonthly } from './supremi';
import { naturalDeath, valetudoMonthly } from './valetudo';
import './mortes';
import { heresPost, maneScene } from './heresMane';
import { burialMonthly } from './burial';
import { iuventusMonthly } from './iuventus';
import { hibernaMonthly } from './hiberna';
import { apotheosisMonthly } from './apotheosis';
import { constantinopolisMonthly } from './constantinopolis';
import { followers } from './followingState';
import { fortuneYearly, loanInterest, loansMonthly, styleName, styleMonthly } from './fortune';
import { schoolingCost } from './education';
import { abroadMonthly } from './abroad';
import { aulaMonthly } from './aula';
import { exsiliumMonthly } from './exsilium';
import { exulMonthly } from './exul';
import { orbisMonthly } from './parvusOrbis';
import { inimicitiaeMonthly } from './inimicitiae';
import { moresMonthly } from './mores';
import { ubiMonthly } from './ubiEras';
import { promissaMonthly } from './promissa';
import { tieLetterMonthly } from './tieLetter';
import { peregrinatioMonthly } from './peregrinatio';
import { senectusMonthly } from './senectus';
import { regisMorsMonthly } from './regisMors';
import { xeniaMonthly } from './xenia';
import { civitasMonthly } from './civitasAmici';
import { auxiliaRegumMonthly } from './auxiliaRegum';
import { deusMonthly } from './deusHospitis';
import { memoriaMonthly } from './memoria';
import { luctusGentiumMonthly } from './luctusGentium';
import { foreignWarsMonthly } from './foreignWars';
import { nuptiaeRegumMonthly } from './nuptiaeRegum';
import { foreignMonthly } from './foreign';
import { colloquiaMonthly } from './colloquia';
import { druidaeMonthly } from './druidae';
import { hierosolymaMonthly } from './hierosolyma';
import { extremaMonthly } from './extremaOrbis';
import { legatiRegumMonthly } from './legatiRegum';
import { arbitriMonthly } from './arbitri';
import { regesMonthly } from './regesRedeuntes';
import { amiciExteriMonthly } from './amiciExteri';
import { linguaeMonthly } from './linguae';
import { comitatusMonthly } from './comitatus';
import { bellumDacicumMonthly } from './bellumDacicum';
import { daciaRomaeMonthly } from './daciaRomae';
import { hingeDaysMonthly } from './hingeDays';
import { forumStatueMonthly } from './aetasSera';
import { westMonthly } from './romaUltima';
import { gubernatorMonthly } from './gubernator';
import './solidus'; // the year the accounts turn to gold (R709)
import { malaMonthly } from './malaActiones';
import { deorumFinisMonthly } from './deorumFinis';
import { holdThroneNews, throneSeen } from './throneNews';
import { filiusMonthly } from './bellumFilii';
import { humilesMonthly } from './humiles';
import { libertusFirst, libertusMonthly } from './libertus';
import { isFreedman } from './libertusState';
import { owedScene } from './casusState';
import { amiciAfricaeMonthly } from './amiciAfricae';
import { institorMonthly } from './institor';
import { negotiaMonthly } from './negotia';
import { professioMonthly } from './professio';
import { parergonMonthly } from './parergon';
import { companyMoney, companyMonthly, companyNet, firmForDebt } from './societas';
import { firmHousehold, firmsOf } from './societasState';
import { sideEdge } from './parergonState';
import { plebsMonthly } from './plebs';
import { mercatorMonthly } from './mercator';
import { lisBegin, lisMonthly, lisYields } from './lis';
import { primordiaBegin, primordiaMonthly } from './primordia';
import { vitaMonthly } from './conquest/vita';

export interface MonthReport {
  income: number;
  upkeep: number;
  lines: string[];
  /** what the standing focus earned or cost before the accounts were made up, and what else moved the purse that month;
   *  endMonth counts both into income and upkeep, so that income less upkeep is the whole change in your money */
  routine?: number;
  other?: number;
}

export function propertyCapacity(s: GameState): number {
  const pc = player(s);
  let cap = 2 + Math.floor(stat(pc, 'stewardship') / 3);
  const sp = pc.spouseId ? s.people[pc.spouseId] : undefined;
  if (sp) cap += Math.floor(stat(sp, 'stewardship') / 5);
  return cap + capacityBonus(s) + eduCapacity(s);
}

const DISASTERS: Record<string, string> = { insula: 'fire', ship: 'storm', vineyard: 'blight', olive: 'frost', bakery: 'fire', baths: 'the furnace explodes', ludus: 'a breakout', horrea: 'flood', mine: 'a collapse', brickworks: 'a kiln collapses', workshop: 'a fire in the potters\' kilns', farm: 'drought', villa: 'a winter storm off the bay', domus: 'a fire next door', latifundium: 'the slaves run off' };

/** A property's income this month before chance: condition, market, crop, labour, bailiff, patron, and too many to manage. */
export function expectedIncome(s: GameState, pr: Property): number {
  const t = PROPERTY_TYPES[pr.type];
  const over = s.player.properties.length > propertyCapacity(s);
  return t.income * (pr.condition / 100) * (over ? 0.75 : 1) * incomeBonus(s) * patronIncome(s) * propertyFactor(s, pr);
}

export interface Forecast { income: [string, number][]; upkeep: [string, number][]; net: number }

/** What a month should bring in and cost, before chance: the Estates panel shows this, and the economy pays the same. */
export function forecast(s: GameState): Forecast {
  const inc: [string, number][] = [];
  const up: [string, number][] = [];
  const pc = player(s);
  const add = (a: [string, number][], k: string, v: number) => { if (Math.round(v)) a.push([k, Math.round(v)]); };
  add(inc, 'Property', s.player.properties.reduce((a, pr) => a + expectedIncome(s, pr), 0));
  add(inc, 'Your calling', callingPay(s));
  if (pc.currentOffice) add(inc, 'Office perquisites', OFFICES[pc.currentOffice].rank * 150);
  add(inc, 'Gifts from clients', s.player.clients * 2);
  if (s.player.soldier) add(inc, 'Army pay', SOLDIER_RANKS[s.player.soldier.rank].pay);
  add(inc, allowanceLabel(s), allowance(s));
  add(inc, 'Salary', postSalary(s));
  add(inc, 'What you made on the side', sideEdge(s, 'month'));
  const co = companyNet(s); add(inc, 'Your firms', co.income);
  add(inc, 'Interest on loans', loanInterest(s));
  const f = upkeepFactor(s);
  add(up, `Household (${styleName(s)})`, upkeepPerMonth(s) * firmHousehold(s) * f);
  add(up, 'Slaves and freedmen', servantUpkeep(s) * f);
  add(up, 'Property upkeep', s.player.properties.reduce((a, pr) => a + propertyUpkeep(pr), 0) * f);
  add(up, "Children's teachers", schoolingCost(s) * f);
  add(up, 'Your firms: wages, rent and partners', co.upkeep);
  if (s.player.money < 0) add(up, 'Interest on your debt', -s.player.money * 0.01);
  const net = inc.reduce((a, x) => a + x[1], 0) - up.reduce((a, x) => a + x[1], 0);
  return { income: inc, upkeep: up, net };
}

/** What one property is worth a month: its expected income less its upkeep, with a steward's saving taken off it. */
export const propertyNet = (s: GameState, pr: Property): number => expectedIncome(s, pr) - propertyUpkeep(pr) * upkeepFactor(s);
/** All of them together, rounded as the forecast rounds them, so every page shows the same sum. */
export function propertyTotals(s: GameState): { income: number; upkeep: number; net: number } {
  const income = Math.round(s.player.properties.reduce((a, pr) => a + expectedIncome(s, pr), 0));
  const upkeep = Math.round(s.player.properties.reduce((a, pr) => a + propertyUpkeep(pr), 0) * upkeepFactor(s));
  return { income, upkeep, net: income - upkeep };
}

/** Monthly finances. Returns income/upkeep for the report. */
export function economy(s: GameState): MonthReport {
  const lines: string[] = [];
  let income = 0;
  let upkeep = upkeepPerMonth(s) * firmHousehold(s) + servantUpkeep(s);
  const over = Math.max(0, s.player.properties.length - propertyCapacity(s));
  let skim = 0;
  const bailiff = servant(s, 'vilicus');
  for (const pr of [...s.player.properties]) {
    const t = PROPERTY_TYPES[pr.type];
    let inc = expectedIncome(s, pr) * (1 + (rand(s) * 2 - 1) * propertyVariance(pr));
    // a thieving bailiff keeps a share of what the land brings in (Manage Your Affairs may catch him)
    if (bailiff?.thief && t.rural) { const k = Math.max(0, inc) * 0.15; skim += k; inc -= k; }
    income += Math.max(0, inc);
    upkeep += propertyUpkeep(pr);
    const was = pr.condition;
    pr.condition = clamp(pr.condition - (over > 0 ? 2.5 : 1) * rand(s), 0, 100);
    // a warning as it slips into disrepair (income falls with condition): repair with Manage Your Affairs
    if (was >= 40 && pr.condition < 40 && isWard(s)) { // a boy mends nothing himself: whoever keeps the estate for him sees to it, and it is paid out of the estate (R878)
      const cost = Math.min(Math.max(0, s.player.money), Math.round(t.cost * 0.04));
      s.player.money -= cost; pr.condition = clamp(pr.condition + 36, 0, 100);
      lines.push(`Your guardian has your ${t.name.charAt(0).toLowerCase()}${t.name.slice(1)} repaired before it falls down, out of your money: −${fmtMoney(cost)} denarii. Condition now ${Math.round(pr.condition)}%.`);
    } else if (was >= 40 && pr.condition < 40) lines.push(`Your ${t.name.charAt(0).toLowerCase()}${t.name.slice(1)} is falling into disrepair (${Math.round(pr.condition)}%): its income falls with it. Manage Your Affairs repairs every property.`);
    if (rand(s) < propertyRisk(pr) && pr.condition >= 5) { // what is a ruin already cannot burn again
      pr.condition = clamp(pr.condition - randInt(s, 25, 60), 0, 100);
      lines.push(`Disaster strikes your ${t.name.charAt(0).toLowerCase()}${t.name.slice(1)}: ${DISASTERS[pr.type] ?? 'calamity'}. Condition now ${Math.round(pr.condition)}%.${pr.guarded ? '' : ' (A guard against it can be set under Actions: Run Your Estates.)'}`);
    }
  }
  if (skim > 0) s.flags.skimmed = (s.flags.skimmed ?? 0) + Math.round(skim);
  if (over > 0 && s.player.properties.length && s.month === 0) lines.push(`Your holdings exceed what you can manage (${s.player.properties.length}/${propertyCapacity(s)}). Income suffers.`);
  // office income: governors & magistrates have expenses but also perquisites
  const pc = player(s);
  if (pc.currentOffice) income += OFFICES[pc.currentOffice].rank * 150;
  // clients bring small gifts; also cost
  income += s.player.clients * 2;
  // a soldier's stipendium
  if (s.player.soldier) income += SOLDIER_RANKS[s.player.soldier.rank].pay;
  // an heir's allowance from his father
  income += allowance(s);
  // an imperial post's salary
  income += postSalary(s);
  income += sideEdge(s, 'month'); // a crane, a vineyard of his own planting (engine/parergon.ts, R898)
  // a trade or profession, and cargoes coming home
  income += callingMonthly(s, lines);
  // the children's teachers (engine/education.ts)
  upkeep += schoolingMonthly(s, lines);
  { const v = viaMonthly(s, lines); income += v.income; upkeep += v.upkeep; } // their own teachers, masters and work (engine/via.ts, R872)
  wardMonthly(s, lines);
  venturesMonthly(s, lines);
  marketMonthly(s, lines);
  if (s.month === 0) { sordidYearly(s); kinYearly(s, lines); }
  income += loansMonthly(s, lines);
  styleMonthly(s);
  if (s.month === 0) fortuneYearly(s, lines);
  income = Math.round(income);
  upkeep = Math.round(upkeep * upkeepFactor(s));
  { const c = companyMoney(s, lines); income += Math.round(c.income); upkeep += c.upkeep; } // his firms (engine/societas.ts, R899)
  s.player.money += income - upkeep;
  return { income, upkeep, lines };
}

/** The core turn. Advances one month. */
/** A month's chance of a random scene when nothing else is waiting (it was 0.45: R531), and its share in a month that
 *  follows one with a scene. */
export const RANDOM_EVENT_CHANCE = 0.3;
export const AFTER_SCENE = 0.5;

export function endMonth(s: GameState, playerVote: 'for' | 'against' | 'abstain' = 'abstain'): MonthReport {
  forget(); trimLog(s);
  const purse = s.player.money;
  const report = playMonth(s, playerVote);
  bringBrides(s); // a young man has somebody to ask for (engine/sponsae.ts, R728)
  keepPace(s); // few windows, and nothing twice (engine/quies.ts, R717): only where the page asks for it
  runHabits(s); // what he always answers alike is answered for him (engine/habits.ts)
  ianuaMonthly(s); // a door opens to him: an office, a command, a great decision (engine/ianua.ts, R895)
  fortunaMonthly(s); // and what chance brings, where nothing else is before him (engine/fortuna.ts, R726)
  mosMonthly(s); // and what he always does, he does (engine/mos.ts, R895)
  // the steward's sums add up: the routine's gains and costs, and whatever else came in or went out as the month turned
  // (interest, instalments, a ship home), stand on one side or the other, so that income less upkeep is what the purse shows
  const other = s.player.money - purse - (report.routine ?? 0) - (report.income - report.upkeep);
  report.other = other;
  for (const d of [report.routine ?? 0, other]) if (d > 0) report.income += d; else report.upkeep -= d;
  return report;
}

function playMonth(s: GameState, playerVote: 'for' | 'against' | 'abstain'): MonthReport {
  honosTurn(s); // a man who began in office: his errands, and the enemy's, before the vote (R716)
  petitioMonthly(s); // the canvass he plays: his rivals make their rounds (R722)
  certamenTurn(s); // the contest he has set himself: the other man's move (R724); nothing for a man who has chosen none
  opusTurn(s); // the great work that his house has in hand (R844)
  lisBegin(s); // the one long matter of his first two years, and who the enemy is (R703): no dice
  primordiaBegin(s); // what this life opens with, and what it keeps for later (R575)
  throneSeen(s);
  const purse = s.player.money;
  runFocus(s);
  const routine = s.player.money - purse;
  rememberDeeds(s);
  const report = economy(s);
  report.routine = routine;
  const pc = player(s);
  const p = s.player;
  if (s.month === 0) { pruneDead(s); seatLaterFigures(s); }

  // —— Senate vote ——
  if (s.senate.motion && !honosCalls(s)) {
    const vote = s.flags.mustVoteAgainst ? 'against' : playerVote === 'abstain' && honosVotes(s) ? 'for' : playerVote;
    delete s.flags.mustVoteAgainst;
    const canVote = pc.senator && p.inRome && !pc.exiled;
    resolveMotion(s, canVote ? vote : 'abstain');
  }

  // —— Fame fades: dignitas above what your offices and triumphs guarantee decays slowly ——
  const floor = dignitasFloor(s);
  if (pc.dignitas > floor) pc.dignitas = Math.round(pc.dignitas - (pc.dignitas - floor) * 0.01);

  // —— Influence, popularity, stress ——
  const officeInf = pc.currentOffice ? OFFICES[pc.currentOffice].influence : 0;
  const clientInf = Math.floor(p.clients / 25);
  const rankInf = rankOf(s, pc);
  const priestInf = pc.traits.includes('augur') || pc.traits.includes('pontifex') ? 1 : 0;
  let inf = officeInf + clientInf + rankInf + priestInf + (pc.traits.includes('ambitious') ? 1 : 0);
  const infCap = influenceCap(s);
  p.influence = Math.min(infCap, p.influence + inf);
  inf = 0;
  const popBase = popularityRest(s);
  p.popularity = clamp(p.popularity + (popBase - p.popularity) * 0.04, 0, 100);
  // a boy's guardian carries the debts, and the worry
  let stressDelta = -3 + (p.money < 0 && !isWard(s) ? 6 : 0) + (pc.currentOffice ? 2 : 0) + (p.trial ? 5 : 0);
  for (const t of pc.traits) stressDelta += (TRAITS[t]?.stress ?? 0) * 10;
  if (pc.traits.includes('ambitious') && !pc.currentOffice && rankOf(s, pc) < 4 && age(s, pc) > 25) stressDelta += 1;
  p.stress = clamp(p.stress + stressDelta, 0, 100);
  if (p.stress > 85) pc.health = clamp(pc.health - 2, 1, 100);
  else {
    const a = age(s, pc);
    const cap = clamp(100 - Math.max(0, a - 40) * 1.3, 30, 100);
    if (pc.health < cap) pc.health = clamp(pc.health + (a < 40 ? 2 : a < 60 ? 1 : 0.5), 1, cap);
  }
  p.repetundaeRisk = Math.max(0, p.repetundaeRisk - 0.5);
  p.bribeRisk = Math.max(0, p.bribeRisk - 0.5);
  if (followers(s).length >= 3) p.influence += 1; // your following carries your word round the Senate (engine/following.ts)

  // —— Debt ——
  if (p.money < 0) {
    const debtor = whoNow(s).role; // who is told of it: Caesar's purse, a boy's guardian, or the man himself
    if (p.money < -5000 - Math.max(0, netWorth(s)) * 0.1 && p.properties.length) {
      // forced sale of the most valuable property
      const pr = p.properties.sort((a, b) => PROPERTY_TYPES[b.type].cost - PROPERTY_TYPES[a.type].cost)[0];
      const val = Math.round(PROPERTY_TYPES[pr.type].cost * 0.5);
      p.properties = p.properties.filter((x) => x !== pr);
      p.money += val;
      const what = `${PROPERTY_TYPES[pr.type].name.charAt(0).toLowerCase()}${PROPERTY_TYPES[pr.type].name.slice(1)} for ${val.toLocaleString()} denarii`;
      const lost = Math.min(5, pc.dignitas), told = Math.round(lost) > 0 ? ` (dignitas −${Math.round(lost)})` : '';
      report.lines.push(debtor === 'caesar' ? `The privy purse is empty and there are the soldiers to pay: you put your ${what} under the hammer. Nobody bids against the man who buys it${told}.`
        : debtor === 'ward' ? `The creditors are at your guardian's door. He sells your ${what}, and tells you after${told}.` : `Your creditors have your ${PROPERTY_TYPES[pr.type].name.charAt(0).toLowerCase()}${PROPERTY_TYPES[pr.type].name.slice(1)} sold for ${val.toLocaleString()} denarii${told}.`);
      pc.dignitas -= lost;
    } else if (p.money < -5000 && firmsOf(s).length) {
      report.lines.push(firmForDebt(s)!); // (engine/societas.ts, R899)
    } else if (p.money < -20_000 - rankOf(s, pc) * 20_000) {
      // Bankruptcy: creditors seize what they can; a bankrupt cannot remain a senator.
      p.money = 0;
      p.properties = [];
      pc.dignitas = Math.round(pc.dignitas * 0.7);
      p.popularity = Math.max(0, p.popularity - 10);
      if (debtor === 'caesar') report.lines.push('The privy purse can pay nobody. The state treasury takes over your debts, and the senators who voted it look at the floor. Dignitas −30%, popularity −10.');
      else {
        s.pending.push(isWard(s) || (isPauper(s) && !pc.senator && rankOf(s, pc) < 1) ? { eventId: 'sold_small', ctx: {} } : { eventId: 'bankruptcy', ctx: { senator: pc.senator ? 1 : 0, ...soldUp(s) } });
        if (pc.senator) pc.senator = false;
      }
    } else {
      const interest = Math.round(-p.money * 0.01);
      // said once a quarter, not every month
      if (s.month % 3 === 0) report.lines.push(debtor === 'caesar' ? `The privy purse is overdrawn (${fmtMoney(-p.money)} denarii). The bankers charge Caesar 1% a month like anyone else (${fmtMoney(interest)} denarii this month), and do not whisper about it where you can hear.`
        : debtor === 'ward' ? `Your guardian has let the estate fall into debt (${fmtMoney(-p.money)} denarii). It costs 1% a month (${fmtMoney(interest)} denarii this month). He does not speak of it at dinner.`
          : `You are in debt (${fmtMoney(-p.money)} denarii). Moneylenders charge 1% a month (${fmtMoney(interest)} denarii this month), and men whisper about your credit.${report.upkeep > report.income ? ` The debt grows by itself: your house takes in ${fmtMoney(report.income)} denarii a month and costs ${fmtMoney(report.upkeep)} denarii.` : ''}`);
      p.money -= interest;
    }
  }

  const queue = setAside(s); // a scene that he will never be shown does not silence the hooks after it (engine/events.ts)
  // —— Wars ——
  monthlyWars(s);
  patresMonthly(s); // the Republican House decides about Philip, Rhodes, Athens, Carthage and Galba, 200–149 BC (R425)
  graeciaMonthly(s); // the Greek cities and leagues before the House, 218–125 BC, the Achaean in your house, Massilia's siege (R471)
  testamentaMonthly(s); // the Republican House reads a king's will before the war it starts (Bithynia, December 75 BC)
  regesComitesMonthly(s); // an allied king's counsel before a great war's chapter: the chapter waits on it (R466)
  histWarsMonthly(s);
  vitaMonthly(s); // after the wars have moved or ended: the war he fights on the map (conquest/vita.ts, R742)
  captivitasMonthly(s); // after histWarsMonthly: the rout of a lost chapter, and a captive's half-years and release (R467)
  cannensesMonthly(s); // after the rout: the men who lived through Cannae, held in Sicily by the Senate's decree (R469)
  legatiMonthly(s); // after histWarsMonthly, so the war's state is known: the embassies that sue for peace, 203–188 BC (R448)
  noviciusMonthly(s); // where a recruit's legion lies in his first year (R555)
  soldierMonthly(s);
  seasonMonthly(s);
  citizenshipMonthly(s);
  heirMonthly(s);
  religionMonthly(s);
  imperialMonthly(s);
  contemporariesMonthly(s);
  republicBeats(s);
  homeNewsMonthly(s); // Rome's own great news, a line in its month; no dice (data/homeNews.ts)
  galliaeMonthly(s); // the emperors in Gaul, 260 to 274 (engine/galliaeScenes.ts)
  summerMonthly(s); // 337, three months without an Augustus (engine/annus337.ts)
  arcsMonthly(s);
  columnMonthly(s); // on the road to Cannae (R846)
  filiusMonthly(s); // a son let go to a great war comes home, or does not
  jugurthaMonthly(s); // dated (134–104 BC): after histWarsMonthly, so the war's end is known (engine/jugurtha.ts)
  postingsMonthly(s);
  ambitionsMonthly(s);
  boardsMonthly(s);
  rivalCandidatesMonthly(s);
  backlashMonthly(s);
  daysMonthly(s); // the night the Capitol burned, 83 BC (engine/dayTold.ts)
  quotedMonthly(s); // somebody quotes a public stand he once took (engine/quoted.ts)
  priceMonthly(s); // a father writes about the day his boy was spent, or was not (engine/battlePrice.ts)
  queue.sweep();
  acquaintancesMonthly(s);
  kinAmbitionsMonthly(s);
  flavianBeats(s);
  onTheDayMonthly(s); // before the dictatorship's dice: Fabius in 217 BC is history's
  benchesAfterCannae(s);
  historyDaysMonthly(s); // the men, laws, deaths and news the tables date, before the dice (engine/historyDays.ts, R541)
  dictatorMonthly(s);
  householdMonthly(s);
  rivalsMonthly(s);
  regisAurumMonthly(s);
  prodigyMonthly(s);
  greatnessMonthly(s);
  rivalDealsMonthly(s);
  religionPoliticsMonthly(s);
  queue.sweep();
  electionEveMonthly(s);
  salutatioMonthly(s);
  elderMonthly(s);
  familyVoicesMonthly(s);
  pontifexMonthly(s);
  creditorsMonthly(s);
  queue.sweep();
  honosMonthly(s); // his first year in office goes on (R716): nothing in any other life
  libertusFirst(s); // a freedman's oath, and what is asked for his own (R900): nothing in any other life, and no dice
  lisMonthly(s); // its next scene, before the others are chosen (R703): no dice
  courtsEveMonthly(s);
  witnessMonthly(s); // the other side's witness, a month before your trial (only if the eve brought nothing)
  // The story hooks below each give way when an event is already waiting, so whichever runs first wins the month.
  // Rotate their order each month so no module's place in this list is a hidden priority (each still does its upkeep).
  const story = [favoursMonthly, civitasMonthly, kingsMonthly, regiiMonthly, protectorMonthly, vicinusMonthly, finitimiMonthly, limesMonthly, ripaMonthly, rivalFuneralMonthly, wifeMonthly, censusMonthly, legatesMonthly, boyhoodMonthly, lettersMonthly, invectiveMonthly, jurorMonthly, wifeArcMonthly, vowsMonthly, aemulusMonthly, hostageMonthly, captatioMonthly, embassyMonthly, friendRaceMonthly, officiaMonthly, amicusMonthly, secretaryMonthly, templeMonthly, invidiaMonthly, youthCaseMonthly, horoscopeMonthly, silanianMonthly, adulteryMonthly, dreamsMonthly, domusMonthly, morbusMonthly, poetMonthly, usuraMonthly, streetWarMonthly, youngHeirMonthly, defendEnemyMonthly, imaginesMonthly, divinatioMonthly, oldFriendMonthly, handsMonthly, creditCrisisMonthly, theatreMonthly, escortMonthly, lastCaseMonthly, spoliaMonthly, wallsMonthly, rivalLettersMonthly, feriaeMonthly, epitaphMonthly, praevaricatioMonthly, magnaMaterMonthly, insulaMonthly, deditioMonthly, legatioMonthly, theatreVerdictMonthly, fideicommissumMonthly, devotioMonthly, monumentMonthly, tabulaeNovaeMonthly, patronCityMonthly, sodalitasMonthly, testamentumMonthly, eclipseMonthly, earthquakeMonthly, blackBanquetMonthly, firstBeardMonthly, standardMonthly, caecusMonthly, floodMonthly, secularGamesMonthly, sumptuaryMonthly, waterTheftMonthly, alimentaMonthly, consiliumMonthly, iudexMonthly, portraitMonthly, sacramentumMonthly, maidenSpeechMonthly, tutorWillMonthly, haruspicesMonthly, proscriptionSaleMonthly, damnatioMonthly, antoninePlagueMonthly, hospitiumMonthly, tutelaMonthly, ingratusMonthly, laudReturnMonthly, operaeMonthly, tribusMonthly, libraryMonthly, morningCrowdMonthly, dynastMonthly, followingMonthly, muneraMonthly, rivalPoachMonthly, collactaneusMonthly, avusMonthly, otiumScenesMonthly, bonaLibertorumMonthly, followerTrialMonthly, contioMonthly, defixioMonthly, famaMonthly, podagraMonthly, canisMonthly, partesMonthly, edictsMonthly, amphitheatrumMonthly, britanniaMonthly, seianusMonthly, supremiMonthly, burialMonthly, iuventusMonthly, hibernaMonthly, apotheosisMonthly, constantinopolisMonthly, centumviriMonthly, nuptiaeMonthly, senatusMunusMonthly, aedilitasMonthly, urbsCaptaMonthly, suffragiumMonthly, maiestasMonthly, reditusMonthly, senexNuptiaeMonthly, iterMonthly, adulatioMonthly, sororMonthly, follisMonthly, episcopusMonthly, provinciaVerdictMonthly, virgoSacraMonthly, persecutorMonthly, balneaeMonthly, scaenaMonthly, familiaMonthly, iudiciumDomesticumMonthly, expositioMonthly, adoptioRogataMonthly, luctusMonthly, sterilitasMonthly, circusMonthly, veteraniMonthly, decumaHerculisMonthly, infraCensumMonthly, decimatioMonthly, historicusMonthly, convivaCaesarMonthly, tiroPatronusMonthly, quaestorPaterMonthly, honorariumMonthly, sellaVacuaMonthly, hortensiaMonthly];
  queue.sweep();
  praeturaMonthly(s); // from AD 320: the offices the Senate lays on him, each in its year (no dice before)
  tresviriMonthly(s); // 43 to 30 BC: what one of the Three has promised him (no dice outside those years)
  provocatioMonthly(s); // a man comes out before the enemy's line (R791): once soon after his war begins, and seldom again
  avitumMonthly(s); // a war that his house won in Conquest (R790): nothing in any other life, and no dice
  militesMonthly(s); // the men of a war that he fought on the map (R808): likewise
  promisesMonthly(s); // promises follow the candidacy and the vote, not the rotation
  amorMonthly(s); // the woman whom he is courting, the other man, and the day itself (R874): nothing for anybody else
  nearMonthly(s); // what your wife, children and sworn friend carry about you: a wish, a promise fallen due (no scene, no dice)
  collegaMonthly(s); // the colleague's year is a fixed course (start, sky, last day): not one of the rotating hooks
  athensMonthly(s); // a son's letters from Athens come on their own schedule
  rebateMonthly(s); // the rebate motion, and a bet on it, keep their own time
  seaLoanMonthly(s); // a sea loan, its storm news and its return keep their own time
  dosMonthly(s); // a dowry claimed back: instalments fall due on their own time, and the marriage is watched every month
  evocatioMonthly(s); // a siege follows its own course
  triumphMonthly(s); // a delayed triumph is due, whatever else the month holds
  valetudoMonthly(s); // a threshold of health or stress newly crossed: someone speaks, with the numbers (R528)
  const start = s.stats.monthsPlayed % story.length;
  for (let i = 0; i < story.length; i++) { queue.sweep(); story[(start + i) % story.length](s); }
  queue.sweep();
  aetasMonthly(s); // from fifty-eight: what age takes, what the world gives an old man for it, and a son who waits (engine/oldAge.ts); no dice before
  libertusMonthly(s); // the freedman's own year, his patron and his son: does nothing for any other birth
  humilesMonthly(s); // the man of the street under the emperors: after the rotation, so that no other hook's turn is moved
  pythiaMonthly(s); // the line from Delphi comes true, one way or the other
  queue.sweep();
  throneMonthly(s); // what he did on the way to the throne comes back to him (engine/acclamatio.ts, R554): no dice
  queue.sweep();
  puerMonthly(s); // the boy on the throne, his regent and his grown years (engine/puerAugustus.ts, R554): no dice in the choosing
  queue.sweep();
  voxMonthly(s); // petitions that follow an earlier answer, and the favourite (engine/voxPrincipis.ts, R554): no dice
  queue.sweep();
  imperatorMonthly(s); // on the throne there is no market day: the cases only Caesar is brought
  queue.sweep();
  nundinaeMonthly(s); // market day comes round on its own beat, after the story scenes: it waits a month if one came
  deorumFinisMonthly(s); // the old religion of the state ends, one thing at a time (engine/deorumFinis.ts, R709)
  queue.sweep();
  christianMonthly(s);
  faithMonthly(s);
  episcopiMonthly(s); // the bishops of Rome, one after another (R860)
  legesMonthly(s); // the emperors' laws on religion (R862)
  conversioMonthly(s); // who of his own is baptised, and who is taken (R863)
  gradusMonthly(s); // what a young man's years have opened to him, and what an old man's son does for him (R877)
  ranksMonthly(s); // a soldier's own days, and the fights that always come (R892)
  companyMonthly(s); // his firms: work finished, people, rivals, and what happens there (R899)
  parergonMonthly(s); // what he has in hand on the side (R898)
  professioMonthly(s); // a step of his career, or a calling that his studies have opened (R897)
  negotiaMonthly(s); // what comes to a working man in his calling (R893)
  plebsMonthly(s); // a plain man's street (R893)
  tabMonthly(s); // a young man in a general's tent (R876): nothing for anybody else
  officiumMonthly(s); // his place on a staff, and the general's trouble of the month (R908)
  duxMonthly(s); // the general whom he served under, at home (R907)
  alumnusMonthly(s); // the people who bring him up (R889): a wing, a house, and what they are to him as a man
  boyDecides(s); // the days on which a boy has to decide something, and the man who pays for his school (R892)
  proci(s); // the houses that ask for him (R892)
  solusMonthly(s); // the life that began with nobody (R875): nothing for anybody else
  origoMonthly(s); // the town he was born in, and what his father left him (R870)
  vatesMonthly(s); // what a seer told him, come true or not (R861)
  queue.sweep();
  decisionsMonthly(s);
  moreDecisionsMonthly(s);
  queue.sweep();
  provincesMonthly(s);
  auxiliaRegumMonthly(s); // the kings' men go home when the war or the command ends, or desert when their king goes over (R513)
  queue.sweep();
  conventusMonthly(s); // the governor's assizes, hard cases and appeals to Caesar

  // —— World drift ——
  worldMonthly(s);
  queue.sweep();
  tieLetterMonthly(s); // the house's friend abroad writes in the first months of a life (a dated scene)
  peregrinatioMonthly(s); // a course at Rhodes or Athens: pirates on the crossing, a foreign noble on the bench (R453)
  senectusMonthly(s); // the guest-friend abroad grows old and dies, and his heir writes (R454)
  queue.sweep();
  regisMorsMonthly(s); // the king is dying: the guest-friend at his court writes ahead of the succession (R462)
  xeniaMonthly(s); // gifts from the friends abroad for a consulship, a triumph, a wedding, a child (R455)
  deusMonthly(s); // a friend abroad sends his people's god, at a sickbed or years into the friendship (R456)
  puerRegiusMonthly(s); // the king's son a boy of the house knew comes into his kingdom, and remembers (R424)
  memoriaMonthly(s); // the debts abroad come back: the king you raised writes, the hostage sends word, friends write to the heir (every month: it keeps the head of the house)
  luctusGentiumMonthly(s); // two to six months after a head of the house dies, the courts that loved him answer his funeral (R516)
  queue.sweep();
  abroadMonthly(s); // your own ties abroad first: a guest-friend's letter comes before the Senate hears the news
  aulaMonthly(s); // the people of the court he is staying at, and their ends in their years (R492)
  queue.sweep();
  exsiliumMonthly(s); // an exile's place kept true, and the scene of the island or the town he was sent to (R449)
  exulMonthly(s); // his days there, and what Rome says of him (R894)
  orbisMonthly(s); // his neighbours there, and the great days as they reach him; a retired man's too (R555)
  promissaMonthly(s); // the farm that the recruit left, and the guardian of a ward (R555)
  inimicitiaeMonthly(s); // the enemy whom his father left him (R555)
  queue.sweep();
  amiciExteriMonthly(s); // the people your house knows abroad answer its letters (R438)
  linguaeMonthly(s); // a month among another people, or with one of them under your roof, counts towards their tongue (R472)
  comitatusMonthly(s); // Caesar's companions on his journeys abroad (R460)
  queue.sweep();
  foreignMonthly(s); // the powers beyond the frontier: successions, drift, raids, envoys, the world's news
  firstContactMonthly(s); // the first meetings with peoples beyond the frontier, told in their year (R418)
  migrantesMonthly(s); // the wandering peoples: envoys asking land of a governor or the House, allies fleeing ahead of them (R475)
  belliReditusMonthly(s); // the war you voted reaches your guest-friend, your hostages and the boy you raised (R419)
  profugiMonthly(s); // the refugee in your house, his son and his people; the widow of the friend who died for Rome (R501)
  foreignWarsMonthly(s); // and their wars with each other, after January's drift
  queue.sweep();
  visitorsMonthly(s); // and the kings and envoys who come to Rome in their years (Prusias, Caratacus, Tiridates)
  nuptiaeRegumMonthly(s); // and the courts' royal weddings, once foreignWarsMonthly has brought the year's bonds into force (R474)
  queue.sweep();
  curiaMonthly(s); // and the House hears the nations under the emperors (Commagene, Arabia, the Euphrates, Dacia, the Goths)
  colloquiaMonthly(s); // and Caesar, or his legate, meets a king on the frontier with his companions (R433)
  druidaeMonthly(s); // and the druids: the Aeduan in the Senate, the egg at Caesar's tribunal, Mona (R435)
  hierosolymaMonthly(s); // and the Temple at Jerusalem: 63 BC, AD 40, AD 130 (R444)
  extremaMonthly(s); // and the edges of the world: Samos 21 BC, Thule AD 84, the Ocean AD 116, Philae AD 298 (R445)
  legatiRegumMonthly(s); // and Rome's legates between kings at war: Libyssa 183 BC, Pharnaces 182 BC, Petra AD 37 (R452)
  arbitriMonthly(s); // and Rome as judge between kings at peace with it: their envoys at the door, the hearing, the ruling (R464)
  queue.sweep();
  regesMonthly(s); // and the princes Rome kept go out to their thrones or come back kings (R439)
  bellumDacicumMonthly(s); // and Trajan's Dacian wars for a young man who serves in them, AD 101–106 (R473)
  daciaRomaeMonthly(s); // and their end as Rome saw it: the king's head, and the games of 123 days
  amiciAfricaeMonthly(s); // and Rome's first friends in Africa: Syphax's centurions, 213 BC; grain from Egypt, 210 BC (R473)
  queue.sweep();
  institorMonthly(s); // and your freedman abroad: his accounts, his letters, the dated days of his city (R477)
  mercatorMonthly(s); // and the merchant away with his own cargo: the market, the son, the customs, the homecoming, the letter (R493)

  // —— Elections ——
  // (a game saved before the old calendar was kept has voted, or seated its men, already: engine/romanYear.ts)
  if (toPolls(s) === 0 && !polled(s) && !(marchYear(s.year) && s.month < ELECTION_MONTH && oldSave(s) && (seated(s) || Object.values(s.electedNext).some((x) => x.length)))) holdElections(s);

  // —— Trial due? ——
  // a magistrate or a governor cannot be tried while he holds office: the charge waits for him (engine/courts.ts)
  // a man abroad (serving on a staff or in the ranks, governing, commanding, on the road) answers, or pleads, when he
  // is home again; an exile has no home to come back to
  dropDeadTrial(s); // the other party has died since the charge was laid
  const away = (!!(p.staffPost || p.soldier || p.command) || !p.inRome) && !player(s).exiled;
  const defending = p.trial?.playerRole === 'defendant';
  if (p.trial && ((defending && immuneFromTrial(s)) || away) && absMonth(s) >= p.trial.year * 12 + p.trial.month - 1) {
    if (!p.trial.waiting) log(s, defending && immuneFromTrial(s) ? 'The charge against you must wait: no magistrate can be brought to trial while he holds office. It will be heard when you lay it down.' : defending ? 'The charge against you must wait until you are back in Rome to answer it.' : 'The case you are bringing must wait until you are back in Rome to plead it.', 'info');
    p.trial.waiting = 1;
    const next = absMonth(s) + 2;
    p.trial.year = Math.floor(next / 12); p.trial.month = next - p.trial.year * 12;
  } else if (p.trial?.waiting && !away && !(defending && immuneFromTrial(s))) { // home again, or out of office: it is heard now
    delete p.trial.waiting;
    const due = absMonth(s) + 1;
    p.trial.year = Math.floor(due / 12); p.trial.month = due - p.trial.year * 12;
  }
  if (p.trial?.playerRole === 'defendant' && isPrinceps(s)) p.trial = undefined; // a case begun against a private man lapses when he is Caesar
  if (p.trial && absMonth(s) >= p.trial.year * 12 + p.trial.month - 1 && !s.pending.some((e) => e.eventId === 'trial_day')) {
    s.pending.push({ eventId: 'trial_day', ctx: { charge: p.trial.charge } });
  }

  // —— Births ——
  queue.sweep();
  birthTick(s);
  namingDay(s); // the question some fathers ask before a child is named: with the news of the birth

  // news of the month to come may have been written while this one was still being worked (engine/arcs.ts): it goes under it
  const now = s.year * 12 + s.month, ahead = (l: { year: number; month: number }) => l.year * 12 + l.month > now;
  if (s.log.some(ahead)) s.log = [...s.log.filter((l) => !ahead(l)), ...s.log.filter(ahead)];

  // —— Advance calendar ——
  s.month++;
  s.stats.monthsPlayed++;
  delete s.flags.foughtThisMonth;
  if (s.month > 11) {
    annalsYearly(s); // the closing year goes into the annals before the calendar turns
    s.month = 0;
    // there is no year 0, so a month counted as year x 12 leaps a year here: what is owed or awaited is put forward with it
    if (s.year === -1) {
      for (const x of [...(p.ventures ?? []), ...(p.debts ?? [])]) x.due += 12;
      for (const x of [p.board, p.post]) if (x) { x.since += 12; x.until += 12; }
      for (const k of ['fertilityUntil', 'poetUntil', 'vowUntil', 'pactUntil', 'dictatorUntil', 'harvestUntil', 'contubOrphanUntil', 'contubWardsUntil', 'caesarLoanDue', 'captNext', 'quotedNext'] as const) if (s.flags[k] !== undefined) s.flags[k] += 12;
      for (const h of s.player.properties) if (h.replantedUntil !== undefined) h.replantedUntil += 12;
    }
    s.year = addYears(s.year, 1);
    newYear(s);
  } else if (s.month > 0 && magistratesTurn(s) && !seated(s)) {
    enterOffice(s); // before 153 BC: the Ides of March (engine/romanYear.ts)
    updateSeats(s);
    nameTheYear(s);
  }

  // —— Exile ——
  if (pc.exiled && s.flags.exileUntil !== undefined && s.year >= s.flags.exileUntil && s.month === 0) {
    s.pending.push({ eventId: 'exile_ends', ctx: {} });
  }

  // —— Player mortality (monthly slice) ——
  // no death by illness, stress or wine before a warning has been seen (engine/valetudo.ts, R528)
  naturalDeath(s);
  if (s.gameOver) return report;

  // —— Loans repaid ——
  for (const [k, v] of Object.entries(s.flags)) {
    if (k.startsWith('loan_') && absMonth(s) >= v) {
      const pid = k.slice(5);
      delete s.flags[k];
      const debtor = s.people[pid];
      if (debtor?.alive && chance(s, 0.85)) s.pending.push({ eventId: 'loan_repaid', ctx: { pid } });
      else log(s, `${debtor ? shortName(debtor) : 'Your debtor'} will never repay the 20,000 denarii.`, 'bad');
    }
  }

  // —— Equestrian enrolment ——
  if (isFreedman(s)) { /* no fortune makes a knight of a man born a slave: his own scene says so (engine/libertus.ts) */ }
  else if (!s.flags.equestrian && !player(s).senator && netWorth(s) >= 100_000) s.pending.push({ eventId: 'equestrian_status', ctx: {} });

  queue.sweep();
  ubiMonthly(s); // somebody asks him where he had been (R620)
  moresMonthly(s); // what he has come to be called, when it comes back to him (R618)
  primordiaMonthly(s); // a scene of his own birth's, or what came of it (R575)
  vocatioMonthly(s); // the road of his life: the days that turn him, and its steps (engine/vocatio.ts, R888): no dice
  pueritiaMonthly(s); // a boy's year brought up to its scenes, and what comes back of them to the man (R609): no dice

  streetBack(s); // the people of his street, when he is a man (R903): no dice

  // —— The feasts with a day of their own ——
  // asked for once the calendar has turned, so each is seen (and logged) in its own month
  compitaliaMonthly(s); // January
  caristiaMonthly(s); // 22 February
  robigaliaMonthly(s); // 25 April
  octoberHorseMonthly(s); // 15 October

  queue.sweep();
  // —— Random event ——
  // a month after one that brought a scene is mostly left quiet, so the months between scenes are felt (R531)
  const afterScene = s.flags.sceneMonth === s.stats.monthsPlayed - 1;
  const evChance = RANDOM_EVENT_CHANCE * (afterScene ? AFTER_SCENE : 1) * ruleScale(s, 'pace') * (s.fortuna ? 0.5 : 1) * (onStreet(s) ? 0.3 : 1); // the Pace of life dial (engine/rules.ts; its words in ui/rulesText.ts)
  const quiet = s.player.quietUntil !== undefined && absMonth(s) < s.player.quietUntil;
  // one of your own comes before a stranger, in a month with nothing else in it, and at most once in six (engine/sui.ts, engine/coniunx.ts);
  // a city where every month brings its caller must not keep them out: kept waiting, they come beside one other scene
  const own = (s.pending.length === 0 || (s.pending.length === 1 && keptWaiting(s))) && !quiet ? (s.pending.length ? undefined : noviciusScene(s) ?? diesScene(s)) ?? maneScene(s) ?? backScene(s) ?? heresPost(s) ?? heirScene(s) ?? raisingScene(s) ?? viaScene(s) ?? amorScene(s) ?? vowScene(s) ?? plotScene(s) ?? (magnaHolds(s) ? undefined : provinceScene(s)) ?? mediumScene(s) ?? lateScene(s) ?? arcScene(s) ?? iraScene(s) ?? nearScene(s) ?? vernaScene(s) ?? canitiesScene(s) ?? magnusComes(s) ?? magnusMeets(s) ?? resMeets(s) ?? arcBegins(s) : undefined;
  if (own) s.pending.push(own);
  if (s.pending.length === 0 && !quiet && rand(s) < evChance) {
    const owed = owedScene(s); // a scene the month's work already brought takes its place (engine/casus.ts)
    const ev = pickRandomEvent(s);
    if (ev && owed) putBack(s, ev.ctx.day); // its day keeps for another month
    else if (ev) s.pending.push(ev);
  }

  // —— Era checks (crisis, civil war, principate) ——
  queue.sweep();
  feudMonthly(s);
  courtMonthly(s);
  indiciaMonthly(s); machinaeMonthly(s); ianuaeMonthly(s); // what he holds against others, and his own plot (R729)
  coniuratioMonthly(s); // the plot he has joined goes on by its own clock (R545e)
  courtiersMonthly(s);
  checkAchievements(s);
  leadershipMonthly(s);
  checkEra(s);
  castraMonthly(s); // twenty-five years in a fort: a scene now and then, and the last roll call (engine/vitaCastrensis.ts, R586); no dice
  queue.sweep();
  forumStatueMonthly(s); // the one honour left to a private man (R613)
  hingeDaysMonthly(s); // the great days lived scene by scene, set round the arcs' own (engine/hingeDays.ts, R538b)
  westMonthly(s); // Britain and Africa, let go (engine/romaUltima.ts, R556)
  civilWarMonthly(s);

  // —— New month: schedule Senate business, reset actions ——
  scheduleMotion(s);
  senateVoiceMonthly(s);
  lacessitMonthly(s); // one man goes for you across the floor (R543)
  filibusterMonthly(s); // talking out the day: after the month's motion is scheduled
  queue.sweep();
  // a fresh motion brings the men who want it to fail (the random roll above comes before the Senate's business is set)
  if (s.senate.motion && !s.pending.length && rand(s) < 0.06) {
    const b = EVENTS.bribe_offer;
    const last = s.flags.ev_bribe_offer;
    if (b.weight!(s) > 0 && !(s.player.soldier || player(s).exiled || isWard(s)) && (last === undefined || absMonth(s) - last >= (b.cooldown ?? 6))) {
      s.flags.ev_bribe_offer = absMonth(s);
      s.pending.push({ eventId: 'bribe_offer', ctx: { v: tellIndex(s, 'votePrice', [...VOTE_PRICE.keys()]) } });
    }
  }
  const lost = s.flags.lostActions ?? 0;
  delete s.flags.lostActions;
  // a month away (at sea, say) can take every action; otherwise there is always one
  // and what he did not use of the last is his still, up to what can be kept (engine/puncta.ts, R888)
  p.actionsLeft = saved(Math.max(0, p.actionsLeft), monthGives(s, lost));

  // some lines were already logged where they happened (ventures, schooling): don't repeat them a month later
  const logged = new Set(s.log.slice(-80).map((e) => e.text));
  // the book has them in the words of their year, so they are looked for in those (R837: in 218 BC every cargo and every lesson stood there twice)
  for (const l of report.lines) if (!logged.has(l) && !logged.has(rulerWords(s, l))) log(s, l, reportTone(l));
  queue.sweep();
  versuraeMonthly(s); // one of his men has fallen, or the mountain has burst (engine/versurae.ts, R542)
  exitusMonthly(s); // the deaths of the month: the nearest is a scene, the far ones are named in it, the rest come after (engine/exitus.ts, R542)
  queue.sweep();
  heldScenesMonthly(s); // scenes set in Rome wait for a man who is away, and come when he is home (engine/homeScenes.ts)
  holdThroneNews(s); // who rules now is told by its scene first, and by the log after it (R556)
  feastInItsPlace(s);
  queue.sweep();
  gubernatorMonthly(s); // the governor of what is left of the West (engine/gubernator.ts, R709): no dice
  magnaMonthly(s); // one person through the whole of a great post, and once more after it (R612): no dice
  lisYields(s); // …and it gives way to a great day in the same month
  thinYear(s); // from forty-five on no quarter at home goes by with nothing in it (R612): no dice
  malaMonthly(s); // the months of a siege, a sack or the lists (engine/malaActiones.ts, R709)
  queue.sweep();
  if (s.pending.length) s.flags.sceneMonth = s.stats.monthsPlayed;
  queue.back();
  return report;
}

/** The Saturnalia falls on the seventeenth: the days of an arc dated earlier in the same December (the Nones of 63 BC)
 *  are told before it. The fight for the Capitol in AD 69 began on the eighteenth, and comes after. */
export function feastInItsPlace(s: GameState): void {
  const i = s.month === 11 && s.year !== 69 ? s.pending.findIndex((pe) => pe.eventId === 'fest_saturnalia') : -1;
  const last = s.pending.reduce((n, pe, k) => (EVENTS[pe.eventId]?.arc ? k : n), -1);
  if (i < 0 || last < i) return;
  const [feast] = s.pending.splice(i, 1);
  s.pending.splice(last, 0, feast);
}

/** the month's report mixes windfalls with losses: colour each line by what it says, not all of them red */
export function reportTone(l: string): 'good' | 'bad' | 'info' {
  if (/^Market:/.test(l)) return 'info';
  if (/[−-]\d|\bdebt|default|disrepair|disaster|cannot pay|force the sale|exceed|written off|whisper|suffers|freedman|poor across/i.test(l)) return 'bad';
  if (/\+\d|\brise to\b|grateful|remembers you|sought|splendid|talk of Rome|fine harvest|old Roman virtue/i.test(l)) return 'good';
  return 'info';
}

function worldMonthly(s: GameState): void {
  const w = s.world;
  for (const law of s.laws) {
    const def = LAWS[law.id];
    if (def.monthly) applyWorldDeltas(s, def.monthly);
  }
  // base revenue of the Republic: provincial tribute minus ordinary expenses
  w.treasury += 140_000 - 110_000 - w.corruption * 400 - tributeWithheld(s, 140_000); // (provinces that obey another master send nothing: engine/galliae.ts)
  // grain seasonal
  w.grain = clamp(w.grain + (s.month >= 7 && s.month <= 9 ? 1.5 : -0.6) + gauss(s) * 1.2 - (w.wars.some((x) => x.province === 'sicilia' || x.province === 'africa') ? 1.5 : 0), 0, 100);
  // unrest follows hunger and land
  const years = s.stats.monthsPlayed / 12;
  const targetUnrest = 22 + (50 - w.grain) * 0.6 + (lawEnacted(s, 'lex_agraria') ? -10 : 12 + Math.min(20, years * 0.3)) + w.corruption * 0.15;
  w.plebUnrest = clamp(w.plebUnrest + (targetUnrest - w.plebUnrest) * 0.03 + gauss(s) * 0.6, 0, 100);
  const civitas = s.laws.find((l) => l.id === 'lex_civitate');
  const targetAllies = civitas ? (civitas.clauses?.includes('latins_only') ? 35 : 10) : Math.min(85, 40 + years * 0.45);
  w.alliesDiscontent = clamp(w.alliesDiscontent + (targetAllies - w.alliesDiscontent) * 0.01 + gauss(s) * 0.3, 0, 100);
  // the latifundia fill with captives over time; unrest drifts toward a rising target
  const targetSlaves = 35 + Math.min(35, years * 0.4);
  w.slaveUnrest = clamp(w.slaveUnrest + (targetSlaves - w.slaveUnrest) * 0.015 + gauss(s) * 0.4, 0, 100);
  // a deficit forces emergency measures: public land sold, tribute pressed from the provinces
  if (w.treasury < 0) {
    w.treasury += 60_000 + Math.min(250_000, -w.treasury * 0.012);
    w.alliesDiscontent = clamp(w.alliesDiscontent + 0.05, 0, 100);
    // the dole is cut and the soldiers' pay runs late
    w.plebUnrest = clamp(w.plebUnrest + 0.15, 0, 100);
  }
  // Stability seeks a target set by the Republic's ills. Latent strain (latifundia, professional
  // armies, the spoils of empire) grows with time, so the Republic decays unless actively repaired.
  w.stability = clamp(w.stability + (stabilityTarget(s) - w.stability) * 0.03 + gauss(s) * 0.4, 0, 100);
  // the spoils of empire corrupt: corruption seeks a rising level; reform laws lower it for good
  const lawCorruption = s.laws.reduce((a, l) => a + (LAWS[l.id].onEnact.corruption ?? 0) * 0.6, 0);
  const targetCorruption = clamp(35 + Math.min(25, years * 0.35) + lawCorruption, 5, 95);
  w.corruption = clamp(w.corruption + (targetCorruption - w.corruption) * 0.015, 0, 100);
  w.militaryStrength = clamp(w.militaryStrength + (55 - w.militaryStrength) * 0.01, 0, 100);
  if (w.treasury < 0) w.militaryStrength = clamp(w.militaryStrength - 0.3, 0, 100);
}

export interface StabilityPart { label: string; value: number }

/** The forces acting on the Republic's stability — shown to the player as a breakdown. */
export function stabilityParts(s: GameState): StabilityPart[] {
  const w = s.world;
  const years = s.stats.monthsPlayed / 12;
  // the strain of empire is the Republic's age, not yours: a game begun in 91 BC inherits fifty years of it
  const strainYears = imperialNames(s) ? years : Math.max(years, s.year + 140);
  const parts: StabilityPart[] = [
    { label: 'Ancestral concord', value: 75 },
    { label: 'Plebeian unrest', value: -Math.max(0, w.plebUnrest - 30) * 0.45 },
    { label: 'Italian allies\u2019 discontent', value: -Math.max(0, w.alliesDiscontent - 30) * 0.35 },
    { label: 'Corruption', value: -Math.max(0, w.corruption - 30) * 0.3 },
    { label: 'Slave unrest', value: -Math.max(0, w.slaveUnrest - 50) * 0.3 },
    { label: 'Wars', value: -w.wars.reduce((a, x) => a + x.severity, 0) * 2.5 },
    { label: 'Empty treasury', value: w.treasury < 0 ? -Math.min(12, 3 + -w.treasury / 1_000_000) : 0 },
    { label: 'Strain of empire (grows with time)', value: -Math.min(30, strainYears * 0.4) },
    { label: 'Professional armies loyal to generals', value: lawEnacted(s, 'lex_militaris') ? -6 : 0 },
    { label: 'Laws in force', value: s.laws.reduce((a, l) => a + (LAWS[l.id].onEnact.stability ?? 0) * 0.5, 0) },
  ];
  if (s.era === 'principate') parts.push({ label: 'Order of the Principate', value: 25 });
  if (s.religion) parts.push({ label: 'Peace with the gods', value: (s.religion.pax - 50) * 0.12 });
  parts.push({ label: 'Religious policy toward the Christians', value: policyStability(s) + lawPeace(s) });
  return parts.filter((p) => Math.abs(p.value) >= 0.5).map((p) => ({ ...p, value: Math.round(p.value * 10) / 10 }));
}

export function stabilityTarget(s: GameState): number {
  return clamp(stabilityParts(s).reduce((a, p) => a + p.value, 0), 0, 100);
}

/** The magistrates' year turns: the old men lay down office and their commands, and the new ones take them up. On the first
 *  of January, or before 153 BC on the Ides of March (engine/romanYear.ts). */
function enterOffice(s: GameState): void {
  const pc = player(s);
  const wasOffice = pc.currentOffice;
  // Commands that expire
  if (s.player.command && s.year > s.player.command.untilYear && !(s.era === 'civil_war' && s.sflags.cwRebel === s.playerId)) endCommand(s);
  provincesYearly(s);
  annalYearly(s); // the year just ended, under its own consuls
  inaugurate(s);
  consulsHeldBack(s); // 53 and 52 BC opened with nobody in the chairs
  const nowOffice = player(s).currentOffice;
  yieldPost(s); // a post in Caesar's service is handed over before the new year's work begins
  if (wasOffice === 'praetor' || wasOffice === 'consul') {
    if (!s.player.command && !player(s).exiled) {
      const why = fieldBar(s);
      // consul in the year after his praetorship: he has a year's work at Rome, and no lot is drawn for him
      if (nowOffice) log(s, `One year of office is over and another begins: no province is drawn for you while you are ${OFFICES[nowOffice].name.toLowerCase()}.`, 'event');
      else if (why) log(s, `Your year is over, and no province is drawn for you. ${why}`, 'event');
      else if (!honosKeepsLot(s)) assignCommand(s, wasOffice);
    }
  }
  if (nowOffice === 'quaestor') quaestorLots(s);
  else delete s.sflags.quaestorPost;
  if (nowOffice === 'quaestor' && !s.flags.senateEnrolled) {
    s.flags.senateEnrolled = 1;
    s.pending.push({ eventId: 'senate_enrolled', ctx: {} });
  }
  if (nowOffice === 'consul') s.pending.push({ eventId: 'consul_year', ctx: {} });
  // a censorship spans two years and the chief pontificate a lifetime: record the year an office is taken, once
  if (nowOffice && player(s).offices.some((o) => o.office === nowOffice && o.year === s.year)) s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(player(s))} took office as ${OFFICES[nowOffice].name}.`);
}

/** The censors' leader of the House, and the year named after its consuls. */
function nameTheYear(s: GameState): void {
  // Princeps Senatus chosen each lustrum by the censors
  if (s.magistrates.censor?.length && !s.flags[`ps_${s.year}`]) {
    s.flags[`ps_${s.year}`] = 1;
    const senior = Object.values(s.people).filter((p) => p.alive && p.senator && !p.exiled && p.id !== s.princepsId && !p.offices.some((o) => o.office === 'princeps') && (p.offices.some((o) => o.office === 'censor' || o.office === 'consul')));
    senior.sort((a, b) => b.dignitas - a.dignitas);
    // until Sulla's day the first name on the roll was a patrician's, as far as is known (Livy 27.11.9-12 has the censors
    // quarrel over which patrician); it is your own if you are one (R545d)
    if (s.year < -81) { const pat = senior.filter((p) => s.families[p.familyId]?.patrician); if (pat.length) senior.splice(0, senior.length, ...pat); }
    // on history's rails the censors name the man they named, or no one is named; you, if your name leads the roll, all the same
    const his = senior[0]?.id === s.playerId ? undefined : firstManOf(s);
    const chosen = his === undefined ? senior[0] : s.people[his];
    if (chosen && chosen.id !== s.senate.princepsSenatus) {
      s.senate.princepsSenatus = chosen.id;
      log(s, `The censors name ${shortName(chosen)} Princeps Senatus — first to speak in the Senate.`, chosen.id === s.playerId ? 'good' : 'politics');
      if (chosen.id === s.playerId && !s.player.achievements.includes('princeps_senatus')) s.player.achievements.push('princeps_senatus');
    }
  }
  log(s, `${marchYear(s.year) ? 'The Ides of March, and new consuls. The year is named' : 'A new year begins'}: ${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}${consulship(s) ? `, ${consulship(s)}` : imperialNames(s) ? '' : ', with no consuls'}.`, s.magistrates.consul?.includes(s.playerId) ? 'good' : 'politics');
}

function newYear(s: GameState): void {
  // how often each random event has come up fades with time (see pickRandomEvent)
  for (const k of Object.keys(s.flags)) if (k.startsWith('evn_')) { s.flags[k] *= 0.85; if (s.flags[k] < 0.2) delete s.flags[k]; }
  if (magistratesTurn(s)) enterOffice(s);

  yearlyHealth(s);
  educationTick(s);
  yearlyWars(s);
  updateSeats(s);
  npcYearly(s);
  expectationsYearly(s);
  // laws with a five-year term lapse
  for (const l of [...s.laws]) {
    if (l.clauses?.includes('sunset') && s.year - l.enactedYear >= 5) {
      s.laws = s.laws.filter((x) => x !== l);
      applyWorldDeltas(s, LAWS[l.id].onEnact, -0.5);
      log(s, `The ${LAWS[l.id].name} lapses after its five-year term.`, 'politics');
    }
  }
  // (sons come of age at the Liberalia: see household.ts, son_toga)
  if (magistratesTurn(s)) nameTheYear(s);
  void fullName;
  void pick;
}
