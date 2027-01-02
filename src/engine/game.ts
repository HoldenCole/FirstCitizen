// Public facade used by the UI and the bot players.
import './eraEvents';
import { startingDiplomas } from './education';
import { seedAnnals } from './annals';
import { DEFAULT_RULES } from './rules';
import { seedForeign } from './foreignState';
import { seedExteri } from './exteri';
import { seedJourneys } from './iterVitae';
import { seedTongues } from './linguae';
import { placeOf } from './place';
import './eraActions';
import './houses';
import './offices';
import './court';
import './provinces';
import './battle';
import './warCommand';
import './fortune';
import './greatness';
import './courtiers';
import './rivalDeals';
import './salutatio';
import './festa'; // keep a festival by choice (R531)
import './electionEve';
import './moments';
import './convivium';
import './elder';
import './familyVoices';
import './pontifex';
import './creditors';
import './courtsEve';
import './favours';
import './kings';
import './regii';
import './protector';
import './vicinus'; // a governor's neighbour across the river: a market, a raid, a favour, a parting (R410)
import './limes'; // the frontier as people for the soldier and the provincial: kin, market day, a deserter, Vindolanda, a chief's son, raiders (R416)
import './ripa'; // beyond the river: the chiefs, market, ford and grievance of a frontier post, and a scene a season with its people (R491)
import './tumultus'; // under the emperors a province's trouble is local: brigands, a riot, a mutinous cohort, raiders from the hills (R500)
import './romeVisitors';
import './testamenta'; // the Republican House takes kings' wills and gives Pompey the sea and the East (Cyrene, Bithynia, Cyprus)
import './regisAurum'; // a king's envoys make a rival's head their advocate in the House (Republic)
import './puerRegius'; // a king's son among the boys of Rome, who may reign and remember
import './patresGentes'; // the Republican House and the peoples beyond Italy, 200–149 BC: Philip, Rhodes, the philosophers, Carthage, Galba
import './graecia'; // the Greek world at Rome's door: Massilia's warnings, Hiero's gifts, the Aetolians' faith, the Achaean thousand, the siege of Massilia (R471)
import './legatiPacis'; // the embassies that sue for peace: Carthage in the temple of Bellona, the peace of 201 BC, the decree for Philip (R448)
import './curiaGentium'; // the imperial House hears the nations (Commagene, Arabia, the Euphrates, Dacia, the Goths)
import './colloquia'; // Caesar meets a king: the Euphrates island, the bridge of boats, Hadrian, Zanticus, Nisibis (R433)
import './druidae'; // the druids: Diviciacus in Rome, the serpents' egg before Claudius, the crossing to Mona (R435)
import './hierosolyma'; // the Temple at Jerusalem: Pompey at the curtain, Gaius' statue, the furrow of Aelia (R444)
import './extremaOrbis'; // the edges of the world: Samos, Thule, the Ocean, Philae (R445)
import './legatiRegum'; // Rome's legates between kings at war: Hannibal at Libyssa, Pharnaces and Eumenes, the march on Petra (R452)
import './arbitri'; // Rome as judge between kings: Masinissa and Carthage, Prusias and Attalus, Cyprus, the false Ariarathes, Syllaeus (R464)
import './peregrinatio'; // a season of study abroad: pirates on the crossing, a foreign noble on the bench (R453)
import './senectus'; // the guest-friend abroad grows old, dies, and his heir writes (R454)
import './regisMors'; // the king is dying: the guest-friend at his court writes ahead of the succession (R462)
import './xenia'; // gifts from the friends abroad at the house's great days (R455)
import './civitasAmici'; // a friend abroad asks you to win him the citizenship (R512)
import './auxiliaRegum'; // a commander sends to the kings on his frontier for men (R513)
import './deusHospitis'; // a friend abroad sends his people's god (R456)
import './regesRedeuntes'; // the prince met in Rome comes back a king: Juba, Vonones, Meherdates, Agrippa, Parthamaspates, Pharasmanes, Tiridates, Aoric (R439)
import './amiciExteri'; // letters, gifts, questions and debts to the people your house knows abroad (R438)
import './finitimi'; // a governor's friendly neighbours: a king's levy, a plot at court, a lender's horse, a march without leave (R450)
import './jugurtha';
import './rivalFuneral';
import './famousCase';
import './wife';
import './childFever';
import './census';
import './legates';
import './boyhood';
import './letters';
import './memoirs';
import './invective';
import './juror';
import './senateVoice';
import './discessio';
import './wifeArc';
import './vows';
import './aemulus';
import './hostage';
import './captatio';
import './officia';
import './amicusCaesaris';
import './games';
import './secretary';
import './templeVow';
import './invidia';
import './youthCase';
import './triumph';
import './pirates';
import './horoscope';
import './silanian';
import './adultery';
import './altercatio';
import './lacessit';
import './dreams';
import './collega';
import './domus';
import './morbus';
import './poet';
import './promises';
import './usura';
import './streetWar';
import './youngHeir';
import './defendEnemy';
import './divinatio';
import './oldFriend';
import './athens';
import './hands';
import './rebate';
import './papirius';
import './creditCrisis';
import './nundinae';
import './theatre';
import './escort';
import './evocatio';
import './lastCase';
import './compitalia';
import './seaLoan';
import './spolia';
import './walls';
import './rivalLetters';
import './feriae';
import './lemuria';
import './octoberHorse';
import './epitaph';
import './robigalia';
import './praevaricatio';
import './magnaMater';
import './insula';
import './deditio';
import './caristia';
import './legatio';
import './theatreVerdict';
import './ovation';
import './nutrix';
import './calumnia';
import './fideicommissum';
import './devotio';
import './monument';
import './firstEulogy';
import './tabulaeNovae';
import './patronCity';
import './sodalitas';
import './twelveTables';
import './testamentum';
import './eclipse';
import './earthquake';
import './blackBanquet';
import './firstBeard';
import './standard';
import './laudatores';
import './caecus';
import './oldAge'; // what age takes and gives from fifty-eight, the son who waits, the house handed over in his lifetime (R538)
import './flood';
import './secularGames';
import './sumptuary';
import './waterTheft';
import './alimenta';
import './orphanClients';
import './consilium';
import './iudex';
import './portrait';
import './sacramentum';
import './maidenSpeech';
import './tutorWill';
import './haruspices';
import './proscriptionSale';
import './damnatio';
import './antoninePlague';
import './imagines';
import './avitum';
import './commilitones';
import './provocatio';
import './inCastris';
import './columna';
import './hospitium';
import './tutela';
import './ingratus';
import './laudReturn';
import './operae';
import './tribules';
import './library';
import './morningCrowd';
import './dynast';
import './following';
import './munera';
import './rivalPoach';
import './collactaneus';
import './avus';
import './otiumScenes';
import './bonaLibertorum';
import './followerTrial';
import './contio';
import './defixio';
import './fama';
import './podagra';
import './canis';
import './partes';
import './witness';
import './edicts';
import './amphitheatrum';
import './britannia';
import './seianus';
import './filibuster';
import './leisure';
import './supremi';
import './burial';
import './iuventus';
import './hiberna';
import './apotheosis';
import './constantinopolis';
import './dos';
import './centumviri';
import './conventus';
import './nuptiae';
import './senatusMunus';
import './aedilitas';
import './urbsCapta';
import './suffragium';
import './maiestas';
import './reditus';
import './senexNuptiae';
import './iter';
import './adulatio';
import './soror';
import './follis';
import './praetura';
import './tresviri';
import './episcopus';
import './provinciaVerdict';
import './virgoSacra';
import './persecutorum';
import './balneae';
import './scaena';
import './familia';
import './iudiciumDomesticum';
import './expositio';
import './adoptioRogata';
import './sterilitas';
import './veterani';
import './decumaHerculis';
import './infraCensum';
import './decimatio';
import './historicus';
import './convivaCaesar';
import './tiroPatronus';
import './sermo';
import './quaestorPater';
import './honorarium';
import './sellaVacua';
import './hortensia';
import './luctus';
import './circus';
import './imperator';
import './embassy';
import './friendRace';
import './civilwar';
import './histwars';
import './soldier';
import './season';
import './citizenship';
import './heir';
import './religion';
import './imperial';
import './dictator';
import './household';
import './rivals';
import './christianEmpire';
import './episcopi';
import './legesSacrae';
import './conversio';
import './vates';
import './origo';
import './hingeFides';
import './faith';
import './decisions';
import './childhood';
import './pueritia';
import './kin';
import './religionPolitics'; // after religion.ts: it wraps watch_skies and adds to the prodigy event
import './decisionsMore';
import './foreign'; // the powers beyond the frontier: successions, raids, envoys, world news
import './abroad'; // a Roman abroad: letters to kings, guest-friends, embassies (pushes the abroad_ actions)
import './aula'; // a foreign court's people: the guest-friend names them; back one, carry a letter, speak for a match (R492)
import './exsilium'; // an exile's letters to Rome and to the man who condemned him, and the life of his place of exile (R449)
import './tieLetter'; // the inherited friend's first letter in the first months of a life (tie_letter)
import './gradus'; // what is done at seven, at twelve, at sixteen and at fifty-five (R877)
import './memoria'; // the world remembers your house: the king you raised, the hostage sent home, letters of mourning to the heir (R411)
import './luctusGentium'; // the world mourns a great Roman: the courts that loved him answer his funeral (R516)
import './foreignWars'; // wars between the powers beyond the frontier, and an ally's plea
import './nuptiaeRegum'; // royal weddings: a wedding at a court you know, the Senate's suspicion, a bride's road (R474)
import './bellum'; // the consul's motion for war on a people beyond the frontier, and a friendship renewed
import './belliReditus'; // Rome's wars reach the house's friends and hostages beyond the frontier (R419)
import './profugi'; // the refugee in your house and the widow of the friend who died for Rome (R501)
import './migrantes'; // the wandering peoples: their envoys at a governor's camp and before the House, allies fleeing ahead of them (R475)
import './regesComites'; // allied kings' counsel before the chapters of Rome's great wars (R466)
import './captivitas'; // taken by the enemy in a lost battle: the rout, the captivity, the ransom and the road home (R467)
import './praedones'; // taken at sea: the pirates' years and the Gothic sea raids, the ransom, the promise kept (R488)
import './cannenses'; // the legions of Cannae: Sicily under the decree, Syracuse, Africa and Zama, and the oath at Canusium (R469)
import './comitatus'; // Caesar's companions on his journeys abroad (R460)
import './comitatusDuces'; // Caesar's road from every start: the generals' legs and a young man's way in (R490)
import './interpres'; // a letter in the enemy's tongue taken on the road, read by the governor or his interpreters (R472)
import './bellumDacicum'; // Trajan's Dacian wars for a young man: the tribune's offer, Tapae, the bridge, the king's death, his gold (R473)
import './casus'; // one case, client or errand out of the month's work, with a decision
import './libertus'; // the freedman: his year, his patron, his tomb, his son
import './cella'; // a prisoner's days (R893)
import './humiles'; // the man of the street under the emperors: his patron, a bride of his own class, a freedman's offer, Caesar
// the hinge days of every start, a chain to a file (engine/hingeDays.ts, R538b)
import './catilineDays';
import './cannaeEquites';
import './templumArdens';
import './ponsMulvius';
import './romaUltima'; // from Adrianople to the ships of Gaiseric, and the end of the book (R556)
import './bellumSociale';
import './traianusRomae';
import './annusDecii';
import './ducisLatere'; // Zama and Alesia at the general's side (R610)
import './annosBelli'; // from Tarentum to Hannibal's recall, 212 to 203 BC (R610)
import './inMedio';
import './tetrarchia';
import './galbaeIter';
import './bibulusConsul'; // eight days of history lived in scenes (R543b)
import './ciceroExul';
import './tertiusTriumphus';
import './capitoliumArdens';
import './bedriacum';
import './syracusae';
import './arcusConstantini';
import './aetasSera';
import './antiochiaCapta';
import './tiberiana'; // Rome under Tiberius, AD 20 to 37 (R563)
import './tabella'; // the first ballot, 139 BC (R582)
import './statio'; // the great news, lived at the post (R586)
import './finisRei'; // the end of the Republic, 49 to 42 BC, by side and by place (R584)
import './actiumDies'; // Actium from either side, January 27 BC inside the House and out of it, and the summer of the ring (R708)
import './hingeStage'; // which of them are played full screen
import './daciaRomae'; // the end of the Dacian war seen from Rome: the king's head on the stairs, the games of 123 days
import './amiciAfricae'; // Rome's first friends in Africa: Syphax's centurions in 213 BC, grain from Egypt in 210 BC (R473)
import './institor'; // your man abroad: a freedman trading for the house at Delos or Alexandria, his letters and his dangers (R477)
import './mercator'; // the merchant's roads: going abroad with your own cargo, the partner, his son, the customs and his letter (R493)
import './stageBeats'; // the first steps of a staged affair: the wait before a soldier's fight, the night before a funeral, the triumphal gate
import './suiMater'; // the lives of those nearest to you, told in a few scenes over years (engine/sui.ts): your mother,
import './suiUxor'; // your wife,
import './suiFilius'; // a grown son,
import './suiFilia'; // a married daughter,
import './suiServus'; // the man who keeps your books,
import './vitae'; // the look back at forty, the fall and the grave,
import './libertusUxor';
import './exsulEpistulae'; // the letters to an exile, from people of this save (R555)
import './libertusKin'; // the one he left in slavery, until it is settled (R555)
import './heres';
import './sessions';
import './tentLives';
import './arcana'; // the other secrets of a house, of which a life has two or three,
import './contubernales'; // and the men of your tent, in camp and after it
import type { GameState } from './types';
import { LAWS } from '../data/laws';
import { RANKS } from '../data/offices';
import { age, fullName, rankOf } from './util';
import { PROVINCES } from '../data/world';
import { frontierOf, POST_BY_ID } from './imperial';
import { createNewGame, SAVE_VERSION, type NewGameOptions } from './newgame';
import { nameTheNameless } from './newgame';
import { figureOf, sameMan } from '../data/contemporaries';
import { initReligion } from './religionState';
import { endMonth } from './turn';
import { performAction, declareCandidacy } from './actions';
import { resolveEvent } from './events';
import './coniuratio'; // a plot against the prince takes months, and can be betrayed; who can be hailed (R545e)
import './palatium'; // the first night in the palace
import './acclamatio'; // the way to the throne on the full stage, and what comes back of it (after palatium, whose scenes it takes up)
import './puerAugustus'; // the boy on the throne
import './voxPrincipis'; // the emperor's daily voice
import './caesarDays'; // scenes only the man on the throne meets (R545e)
import './pauperDays'; // and scenes only a poor man or a man in debt meets
import './fortuna'; // what comes by chance (R726)
import './purse'; // gifts and stakes at a fixed sum are closed to a man who has not got it (R545e)
import './cotidie'; // the stock scenes and the standing actions in the dress of their age: last, it wraps the others (R538c)
import { layFreed } from './libertus';
import { layEchoes } from './echo'; // what an old choice brings back, years after
import { layNature } from './nature'; // last: it is laid over every event registered above (R537)
import { layCastellum } from './castellum'; // and the words of the fort over the scenes of the camp, under the emperors (R586)
import { layVeil } from './veil';
import { layLastAnswer } from './lastAnswer'; // and after everything that shuts an answer
import { ownExile } from './family';
import { postedAway } from './exsiliumState';
import { compressToBase64, decodeExport, decodeSave, encodeSave } from './saveCodec';

layFreed();
layEchoes();
layNature();
layCastellum();
layVeil();
layLastAnswer();

export * from './types';
export { createNewGame, endMonth, performAction, declareCandidacy, resolveEvent, SAVE_VERSION };
export type { NewGameOptions };

/** Saves are stored compressed (saveCodec.ts, 8–10x smaller) under the v2 keys; a v1 key holds an older build's plain
 *  JSON, read once as a fallback and removed after the first compressed save, so the space comes back. An older build
 *  finds no v1 save and starts afresh rather than overwriting the compressed one. */
const SAVE_KEY = 'first-citizen-save-v2';
const SLOT_PREFIX = 'first-citizen-slot2-';
const OLD_SAVE_KEY = 'first-citizen-save-v1';
const OLD_SLOT_PREFIX = 'first-citizen-slot-';

/** One famous man seated twice in an old save (as a boy of the 91 BC list and again from the 63 BC one) becomes one man:
 *  the first of the two, under the later key; everything that points at the second points at him. If either is dead, he is. */
function oneOfEach(raw: GameState): GameState {
  if (!raw || typeof raw !== 'object' || !raw.people) return raw;
  let s = raw;
  const famous = Object.values(raw.people).filter((p) => p.hist);
  for (const [i, a] of famous.entries()) for (const b of famous.slice(i + 1)) {
    if (a.id === raw.playerId || b.id === raw.playerId || !sameMan(figureOf(a), figureOf(b))) continue;
    const { [b.id]: second, ...people } = s.people;
    const first = people[a.id];
    if (!second || !first) continue;
    const alive = first.alive && second.alive;
    const seated = [...first.offices];
    for (const o of second.offices) if (!seated.some((x) => x.office === o.office && x.year === o.year)) seated.push(o);
    people[a.id] = {
      ...first, hist: second.hist, offices: seated.sort((x, y) => x.year - y.year), dignitas: Math.max(first.dignitas, second.dignitas), senator: first.senator || second.senator,
      alive, ...(alive ? {} : { deathYear: first.alive ? second.deathYear : first.deathYear }), currentOffice: alive ? second.currentOffice ?? first.currentOffice : undefined,
      spouseId: alive ? first.spouseId ?? second.spouseId : undefined, childrenIds: [...new Set([...first.childrenIds, ...second.childrenIds])],
    };
    // his id wherever the second's stood, whole ids only: in fields, in lists, and inside keys and joined strings
    s = JSON.parse(JSON.stringify({ ...s, people }).replace(new RegExp(`(?<![A-Za-z0-9])${b.id}(?![A-Za-z0-9])`, 'g'), a.id)) as GameState;
    for (const seats of [s.magistrates, s.electedNext]) for (const [office, ids] of Object.entries(seats ?? {})) seats[office] = [...new Set(ids)].filter((id) => alive || id !== a.id);
    for (const p of Object.values(s.people)) if (p.spouseId === a.id && s.people[a.id].spouseId !== p.id) delete p.spouseId;
    if (!alive) for (const f of Object.values(s.families)) if (f.headId === a.id) f.headId = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId === f.id)?.id;
    if (s.flags) s.flags.figGen = (s.flags.figGen ?? 0) + 1;
  }
  return s;
}

export function migrate(raw: unknown): GameState {
  const s = oneOfEach(raw as GameState);
  if (!s || typeof s !== 'object' || !s.people || !s.player || !s.playerId || !s.people[s.playerId]) throw new Error('Not a First Citizen save.');
  if (!s.sflags) (s as GameState).sflags = {};
  if (!s.version) s.version = 1;
  if (s.version < 2) {
    s.player.favours = [];
    s.version = 2;
  }
  if (s.version < 3) {
    s.provinces = {};
    s.version = 3;
  }
  // v5: religion
  if (s.version < 5 && !s.religion) s.religion = initReligion(s);
  // v6: Person.hist (named contemporaries) is optional; older saves simply have none.
  // v7: PlayerState.household and Person.vestal are optional too.
  // v8: GameState.rivals is optional; rival houses appear as hatred grows.
  // v9: optional PlayerState.lastElection (the results board), PlayerState.works (the Forum view) and per-faction support on Senate history.
  // v10: Religion.status/stateCult/patron/favour and Command.enforce are optional (status is derived from the old flags);
  // the edicts on the Christians are actions now, not laws.
  // v11: PlayerState.decisions/decisionsOpen/decisionsSeen are optional (engine/decisions.ts); decision effects live in flags.
  if (s.version < 10) s.laws = s.laws.filter((l) => LAWS[l.id]);
  // v12: optional GameState.annals (engine/annals.ts); an old save starts its annals from what its log still holds.
  if (s.version < 12) s.annals ??= seedAnnals(s);
  // v13: the rules of the world (engine/rules.ts) and the powers beyond the frontier (engine/foreignState.ts)
  if (s.version < 13) {
    s.rules ??= { ...DEFAULT_RULES };
    s.foreign ??= seedForeign(s);
  }
  // v14: the Dacian war runs in Dio's order (R417: Tapae, the winter raid, the bridge, Sarmizegetusa) where a v13 save
  // had the bridge first; a war in progress keeps its place: the next chapter it was to fight, by the old order, in the new
  if (s.version < 14) for (const w of s.world.wars) if (w.hist === 'dacia' && w.chapter !== undefined) w.chapter = [0, 0, 1, 3][w.chapter] ?? w.chapter;
  // v15: the people your house knows abroad, one record each (engine/exteri.ts); an old save's guest-friends become records
  if (s.version < 15) s.exteri ??= seedExteri(s);
  // v16: where the head of the house went (engine/iterVitae.ts, the World map's "Your life"); an old save's journeys are
  // seeded from what it knows of him: provinces governed, the post he holds, his exile, studies abroad, embassies
  if (s.version < 16) s.player.journeys ??= seedJourneys(s);
  // before round 536 a man born BC could be left without a praenomen, and Pompey and Cicero were seated twice
  nameTheNameless(s);
  // before R715d a man whose first name nobody has recorded was given one at every load: it is taken back
  for (const p of Object.values(s.people)) if (p.hist && p.praenomen && figureOf(p)?.praenomen === '') p.praenomen = '';
  // v4: historical wars and the soldier's path add only optional fields (War.hist, player.soldier, player.decorations)
  // repair: an heir who inherited his dead father's absence from Rome (fixed in round 21) comes home
  const pc = s.people[s.playerId];
  // before R715d an heir who was in exile when he became head of the house had no term that could end; a dead man stayed
  // the heir named in the will; and a man who took the throne went on standing for his old office
  if (pc?.alive && pc.exiled && s.flags.exileUntil === undefined) ownExile(s, pc);
  if (s.player.heirId && !s.people[s.player.heirId]?.alive) delete s.player.heirId;
  if (s.princepsId === s.playerId) s.player.candidacy = undefined;
  // a course abroad keeps him in its city (engine/education.ts, R483): an old save's course, from before it took a man
  // out of Rome, takes him there while nothing else holds him; the course goes on where it stood
  if (s.player.schooling && !s.sflags.studyAt && placeOf(s).kind === 'school') { s.sflags.studyAt = s.player.schooling.course; s.player.inRome = false; }
  if (!s.player.inRome && pc && !pc.exiled && !postedAway(s) && !s.sflags.abroadMission && !s.sflags.capt && !s.sflags.cmIter && !s.sflags.seasonAt && !s.sflags['nup:at'] && !s.sflags.studyAt && s.sflags.fledWho !== s.playerId && !s.sflags['merc:who']) s.player.inRome = true;
  // the education ladder (engine/education.ts): an old save's man has the schooling his learning shows
  s.player.diplomas ??= startingDiplomas(s);
  // v17: the tongues he speaks (engine/linguae.ts, R472); an old save's man has Latin, the Greek his schooling shows and
  // the tongue of each people he lived among for years by the map of his life (provinces governed, posts, exile, a court)
  if (s.version < 17) s.player.tongues ??= seedTongues(s);
  // v18: the courts your house has been at (engine/aula.ts, R492): an optional GameState.aula, made the first time a
  // court's people are named; an old save has met none of them, and nothing needs filling
  // repair (R701d): under an emperor without a frontier a new officer could be sent to no province at all
  const nowhere = (p?: { province?: string }): boolean => !!p && !PROVINCES[p.province ?? ''];
  if (s.player.soldier && nowhere(s.player.soldier)) s.player.soldier.province = frontierOf(s);
  if (s.player.post && POST_BY_ID[s.player.post.id]?.abroad && nowhere(s.player.post)) s.player.post.province = frontierOf(s);
  s.version = SAVE_VERSION;
  return s;
}

/** Returns false if the browser refused the save (storage full or blocked). */
export function saveToStorage(s: GameState, slot?: string): boolean {
  try {
    localStorage.setItem(slot ? SLOT_PREFIX + slot : SAVE_KEY, encodeSave(JSON.stringify(s)));
    localStorage.removeItem(slot ? OLD_SLOT_PREFIX + slot : OLD_SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function loadFromStorage(slot?: string): GameState | undefined {
  try {
    const raw = localStorage.getItem(slot ? SLOT_PREFIX + slot : SAVE_KEY) ?? localStorage.getItem(slot ? OLD_SLOT_PREFIX + slot : OLD_SAVE_KEY);
    if (!raw) return undefined;
    return migrate(JSON.parse(decodeSave(raw)));
  } catch {
    return undefined;
  }
}

/** Something is kept as the autosave, but it cannot be read: a new life must not wipe it out without a word. */
export function autosaveDamaged(): boolean {
  try { return !!(localStorage.getItem(SAVE_KEY) ?? localStorage.getItem(OLD_SAVE_KEY)) && !loadFromStorage(); } catch { return false; }
}
/** The autosave as it lies in storage, readable or not, for the player to copy. */
export const autosaveText = (): string => { try { return localStorage.getItem(SAVE_KEY) ?? localStorage.getItem(OLD_SAVE_KEY) ?? ''; } catch { return ''; } };

// ————— places to keep a game (the Saves window) —————
/** The places a game can be kept in, besides the autosave. */
export const SAVE_SLOTS = ['1', '2', '3', '4', '5', '6'] as const;
/** What a place holds, without unpacking the whole game. */
export interface SlotInfo { name: string; rank: string; year: number; month: number; era: string; age: number }
const SLOT_INFO_PREFIX = 'first-citizen-slotinfo-';

export function describeSave(s: GameState): SlotInfo {
  const pc = s.people[s.playerId];
  return { name: fullName(pc), rank: RANKS[rankOf(s, pc)].name, year: s.year, month: s.month, era: s.era, age: age(s, pc) };
}
export function saveToSlot(s: GameState, slot: string): boolean {
  if (!saveToStorage(s, slot)) return false;
  try { localStorage.setItem(SLOT_INFO_PREFIX + slot, JSON.stringify(describeSave(s))); } catch { /* read from the game itself instead */ }
  return true;
}
/** The label of a kept game; undefined if the place is empty (or what is in it cannot be read). */
export function slotInfo(slot: string): SlotInfo | undefined {
  try {
    if (localStorage.getItem(SLOT_PREFIX + slot) === null && localStorage.getItem(OLD_SLOT_PREFIX + slot) === null) return undefined;
    const raw = localStorage.getItem(SLOT_INFO_PREFIX + slot);
    if (raw) return JSON.parse(raw) as SlotInfo;
    const s = loadFromStorage(slot);
    return s && describeSave(s);
  } catch {
    return undefined;
  }
}
export function deleteSlot(slot: string): void {
  try { for (const p of [SLOT_PREFIX, OLD_SLOT_PREFIX, SLOT_INFO_PREFIX]) localStorage.removeItem(p + slot); } catch { /* storage blocked */ }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(OLD_SAVE_KEY);
  } catch {
    /* ignore */
  }
}

export function exportSave(s: GameState): string {
  return compressToBase64(JSON.stringify(s));
}

/** Reads a new code or an old one (btoa of the plain JSON). */
export function importSave(code: string): GameState {
  return migrate(JSON.parse(decodeExport(code)));
}
