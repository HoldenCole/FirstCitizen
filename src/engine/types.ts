// Core data model for First Citizen. Everything in GameState must be plain JSON
// so it can be saved, cloned and replayed deterministically.

export type Faction = 'optimates' | 'populares' | 'moderates';
export type Gender = 'm' | 'f';
export type StatKey = 'oratory' | 'martial' | 'intrigue' | 'stewardship' | 'learning';
export type Background = 'patrician' | 'nobilis' | 'novus' | 'plebs' | 'miles' | 'socius' | 'provincial' | 'heir' | 'libertus';
export type Era = 'republic' | 'crisis' | 'civil_war' | 'principate';

export type Stats = Record<StatKey, number>;

export interface OpinionMod {
  r: string;
  v: number;
}

/** What the player has chosen of a person's looks (ui/looks.ts); whatever is left out follows blood, age, rank and fashion.
 *  Drawing only: the engine never reads it, and his children inherit from it. */
export interface Look { face?: number; skin?: number; eyes?: string; hair?: string; hue?: string; dyed?: boolean; beard?: string; dress?: string; jewel?: string; cloth?: number; wrap?: number; wall?: number }

export interface Person {
  id: string;
  praenomen: string;
  /** the name the dice gave him, where his house would not have (engine/newgame.ts): later throws go by it, so that they fall as they would have */
  thrown?: string;
  nomen: string;
  cognomen?: string;
  /** the name men call him by now, where it is no longer the one he was born to (Caesar's heir, then Augustus: engine/contemporaries.ts) */
  styled?: string;
  gender: Gender;
  birthYear: number; // negative = BC
  birthMonth: number; // 0-11
  familyId: string;
  alive: boolean;
  deathYear?: number;
  /** the month of his death (0 = January), for those who died in play */
  diedMonth?: number;
  stats: Stats;
  traits: string[];
  faction: Faction;
  dignitas: number;
  health: number; // 0-100
  spouseId?: string;
  fatherId?: string;
  motherId?: string;
  /** the house she married out of (engine/gensName.ts): two branches may bear one name */
  bornIn?: string;
  /** the man who adopted him (engine/family.ts adopt); fatherId stays his father by blood */
  adoptedBy?: string;
  childrenIds: string[];
  /** Opinion of the player character, -100..100 */
  opinion: number;
  /** Why he feels as he does: remembered reasons (label, points), fading each year. The rest is his house's feeling and older dealings. */
  opMods?: OpinionMod[];
  look?: Look;
  /** the blood he was first drawn with (ui/looks.ts keepBlood): his face stays his, however his kin change */
  blood?: number;
  /** The great things you did for him or against him, with the year, kept for life (engine/natura.ts); `to`: the head of your house who did it. */
  deeds?: { y: number; r: string; v: number; to: string }[];
  /** Highest office ever held (office id), used for rank. */
  offices: OfficeRecord[];
  currentOffice?: string;
  senator: boolean;
  /** the faith of one of yours, once it is not the house's old one: baptised, or being taught for it (engine/conversio.ts) */
  creed?: 'christ' | 'hearer';
  exiled?: boolean;
  exiledUntil?: number; // year a condemned man may first hope to be recalled
  /** NPC ambition: how likely they are to run for office */
  ambition: number;
  /** player-house fields */
  education?: StatKey;
  /** courses finished, for a child of the house (the head's own are on PlayerState) */
  diplomas?: string[];
  /** the course a child is studying now, and months done (fractional: a good tutor speeds it) */
  studying?: { course: string; months: number };
  /** what a child studies next: 'auto' (the ladder: letters, grammar, rhetoric), 'none', or a course id */
  schoolPlan?: string;
  betrothedTo?: string;
  /** a real man of the age (data/contemporaries.ts key) */
  hist?: string;
  /** a Vestal Virgin since this year (thirty years of service) */
  vestal?: number;
  /** the road a child of the house is on: who teaches him, whom he follows, what work he does (engine/via.ts, R872) */
  via?: Via;
  /** what one near to you carries about you: a wish, a quarrel, what is remembered (engine/intima.ts); goes with the person */
  inner?: Inner;
}

/** A child's road through life (engine/via.ts). Months are `stats.monthsPlayed`. */
export interface Via {
  /** the road (data/viae.ts VIAE) */
  k?: string;
  /** what he is known for on it, 0 to 100 */
  n: number;
  /** the head of the house has heard what he wants; and was thanked, or not, for his choice */
  asked?: 1; judged?: 1;
  /** a teacher of his own */
  tutor?: { n: string; k: StatKey; sk: number; fault: string; fee: number; at: number };
  /** the one he follows: a person, or a master for hire (no id) */
  with?: { id?: string; k: string; sk: number; trait?: string; foe?: string; at: number; until: number; seen?: 1 };
  /** who would not have him, and until which month they are not asked again */
  no?: Record<string, number>;
  /** the work he does for the house, and when it is next looked at */
  job?: { k: string; at: number; next: number };
  /** the work that has gone wrong and waits for a word from you */
  bad?: string;
  /** those he followed to the end, and a man who holds it against him */
  ties?: string[]; foe?: string;
  /** his life so far, in lines */
  was?: { y: number; t: string }[];
}

/** A near person's own mind: a wife, a grown child, a sworn friend (engine/intima.ts, engine/coniunx.ts). */
export interface Inner {
  /** the wish (a key of WANTS, engine/coniunx.ts), since when, and whether she has told you */
  want?: string;
  since?: number;
  told?: 1;
  /** the month in which something was last asked of you */
  asked?: number;
  /** the month by which you promised it */
  by?: number;
  /** wishes granted, and wishes she has given up */
  had?: string[];
  lost?: string[];
  /** a running quarrel: since when, and what about */
  feud?: { at: number; about: string; had?: 1 };
  /** months together at home, for the wife who asked for a year; the month a match was last put before you */
  home?: number;
  matchAt?: number;
  /** what is remembered of you: year, words after "you ...", and how it weighed */
  said?: { y: number; t: string; v: number }[];
  /** months played when you last talked, gave, asked counsel */
  talk?: number;
  gift?: number;
  counsel?: number;
  /** how far her patience has been told of: 1 a year without a word, 2 she has had enough (engine/wifeArc.ts, R873) */
  cold?: number;
  /** the head of your house this mind is about: an heir starts afresh */
  to?: string;
}

export interface OfficeRecord {
  office: string;
  year: number;
  province?: string;
}

export interface Family {
  id: string;
  nomen: string;
  cognomen?: string;
  patrician: boolean;
  prestige: number; // accumulated nobilitas (ancestor masks)
  wealth: number; // abstract for NPC houses, in denarii
  faction: Faction;
  headId?: string;
  /** Opinion of the player's house, -100..100 */
  relation: number;
  isPlayer?: boolean;
  alliance?: boolean; // bound by marriage to player house
}

export interface Property {
  id: string;
  type: string; // key into PROPERTY_TYPES
  name: string;
  condition: number; // 0-100
  boughtYear: number;
  /** improvements made (engine/commerce.ts): each adds a third to its income */
  level?: number;
  /** who works the land (rural only): slaves earn more and run off; tenants pay less but steadily */
  labour?: 'slaves' | 'tenants';
  /** what a farm or estate grows (engine/commerce.ts CROPS); unset = its type's own commodity */
  crop?: 'grain' | 'wine' | 'oil' | 'pasture';
  /** replanted: earns half until this absolute month, while the new crop comes in */
  replantedUntil?: number;
  /** a watch, a guard or a sea-wall against its disaster: costs upkeep, cuts the risk */
  guarded?: boolean;
}

/** A trade or profession practised month by month (data/trades.ts CALLINGS). */
export interface Calling {
  id: string;
  xp: number;
  since: number;
}

/** A cargo or contract financed and waited on (data/trades.ts VENTURES). */
export interface Venture {
  kind: string;
  stake: number;
  /** absolute month it comes home */
  due: number;
  odds: number;
  /** the ship (or caravan) and the partner who sails with it, for the story */
  ship?: string;
  partner?: string;
  /** a mid-voyage decision changed what it will bring home (×) */
  mult?: number;
  /** its mid-voyage moment has come (or been skipped) */
  moment?: number;
}

export interface Candidacy {
  office: string;
  year: number; // the election year
  effort: number; // canvassing points
  spent: number; // largitio money
  endorsements: string[]; // familyIds
  /** the named man running against you (engine/rivalCands.ts) */
  rival?: RivalCandidate;
  /** the man who stood against him on the Rostra: the board and the day go on showing him (engine/comitia.ts) */
  face?: string;
  /** votes the prerogative century's omen moved when canvassing could move no more (engine/electionEve.ts) */
  omen?: number;
  /** his one great speech from the Rostra has been made (engine/oratio.ts) */
  contio?: 1;
  /** the canvass and the vote as they are played (engine/comitia.ts, R722); absent when the windows ask, as they always did */
  play?: import('./comitiaState').Petitio;
  /** he has left this canvass to the old way (engine/comitia.ts) */
  quick?: 1;
}

export interface RivalCandidate {
  id: string;
  /** what his campaign has added to his score */
  push: number;
  /** caught buying votes */
  bribing?: boolean;
  /** he stood down */
  withdrawn?: boolean;
  moves: number;
}

export interface Command {
  province: string;
  legions: number; // number of legions
  /** he went out as a praetor or as a consul (absent in old saves) */
  rank?: 'praetor' | 'consul';
  loyalty: number; // 0-100 soldiers' loyalty to the player
  untilYear: number;
  war?: string; // war id being fought here
  imperatorSalute?: boolean;
  /** how hard you enforce an edict of persecution here: 0 shield them … 3 zealous */
  enforce?: number;
  extorted: number;
  squeezes?: number; // times you have squeezed this province (each takes less and angers more)
  /** months served in this command */
  months?: number;
  /** the governor's edict for the province */
  edict?: 'publicani' | 'provincials' | 'balanced';
  /** cases waiting for the assize circuit */
  docket?: number;
  /** person ids of your legates (kin and allies) */
  staff?: string[];
  /** voted by the people, several years, extra legions */
  extraordinary?: boolean;
  /** a legate of the Princeps in an imperial province */
  imperial?: boolean;
  prorogued?: boolean;
  /** works begun in this command (type ids) */
  worksDone?: string[];
  roster?: Legion[];
  campaign?: Campaign;
  /** a battle being fought, scene by scene (engine/battle.ts): the grounds on offer, then the ground and tactic chosen */
  battle?: { grounds: string[]; ground?: string; tactic?: string; waited?: boolean };
}

export interface Legion {
  id: string;
  name: string;
  /** experience 0-100 */
  veterans: number;
  /** men under the standards, 0-100 */
  strength: number;
  eagle: boolean;
  auxilia?: boolean;
}

export interface Campaign {
  /** 0-100 */
  supply: number;
  /** how deep into enemy country, 0-100 */
  advance: number;
  siege?: { town: string; progress: number };
  /** year of the last winter quarters */
  winterYear?: number;
  /** battles you have won in this war */
  wins?: number;
}

export interface ProvinceState {
  prosperity: number;
  unrest: number;
  /** grip of the Roman tax-farmers, 0-100 */
  publicani: number;
  /** the province's regard for your house, -100..100 */
  rep: number;
  /** your house is patron of the province */
  patron?: boolean;
  works: { type: string; name: string; year: number; by: string }[];
  /** years in which your house governed it */
  governed: number[];
  /** battles you fought here, newest last (at most 12): `at` is how far toward the enemy's side it was fought, 0-1 */
  battles?: { year: number; won: boolean; enemy: string; at: number }[];
}

export interface StaffPost {
  governorId: string;
  province: string;
  role: 'legate' | 'quaestor' | 'tribune';
  untilYear: number;
}

export interface War {
  id: string;
  name: string;
  province: string;
  enemyStrength: number; // abstract, 0-100
  startedYear: number;
  commanderId?: string; // person id
  progress: number; // -100 (lost) .. 100 (won)
  severity: number; // 1-3
  /** a historical war (data/histwars.ts) and the chapter it has reached */
  hist?: string;
  chapter?: number;
  /** absolute month of the last chapter, to space them out */
  chapterAt?: number;
  /** a stronghold of theirs has fallen to you: the war can now be finished (engine/military.ts) */
  stronghold?: boolean;
  /** absolute month their envoys last came to you */
  envoysAt?: number;
}

/** A tentmate remembered after the discharge: his name, and the service you did together. */
export interface Mate { n: string; prov: string; from: number; to: number; camps: number; gone?: boolean }

/** Service in the ranks: the soldier's path from conscript to first spear. */
export interface Soldier {
  /** 0 miles … 5 primus pilus */
  rank: number;
  /** deeds noticed by officers; drives promotion */
  renown: number;
  /** what your centurion and the general think of you, 0-100 */
  regard: number;
  /** bond with your tentmates, 0-100 */
  bond: number;
  province: string;
  campaigns: number;
  wounds: number;
  enlistedYear: number;
  comrades: string[];
  /** absolute month of the last engagement */
  lastFight: number;
  /** the general you served best, who may become your patron */
  patronId?: string;
  /** this season's post: line, scouts, engineers, guard, supply */
  role?: string;
  /** how you fight when fights resolve without asking: careful, steady, bold */
  stance?: 'careful' | 'steady' | 'bold';
  /** transferred to a crack veteran legion */
  crack?: boolean;
  /** what happened this campaigning season */
  /** allied cohort or auxiliary unit: a non-citizen's service */
  unit?: 'ala' | 'auxilia';
  season?: { fights: number; won: number; renown: number; wounds: number; year: number;
    /** his renown when the season opened; how many of its dated battles were Rome's; the river crossing: 1 he held it, 2 he did not */
    from?: number; days?: number; crossing?: 1 | 2 };
  /** the year each of the midsummer scenes last came to him (engine/season.ts) */
  moments?: Record<string, number>;
  /** the war of his last spring muster, and the year of his first muster against it */
  warId?: string;
  warYear?: number;
  /** every nickname the tent has had: none is given twice (soldierState.ts makeComrade) */
  nicks?: string[];
  /** the month (stats.monthsPlayed) in which each man of the tent came to it; not there for one who came before R833 */
  came?: Record<string, number>;
  /** the tent as it is played (engine/papilio.ts, R725) */
  tent?: import('./papilioState').Tent;
}

export interface Law {
  id: string;
  enactedYear: number;
  proposerId: string;
  /** clauses written into the bill (see data/clauses.ts) */
  clauses?: string[];
}

export type MotionKind = 'law' | 'repeal' | 'decree';

export interface Motion {
  id: string;
  kind: MotionKind;
  lawId?: string;
  decreeId?: string;
  title: string;
  proposerId: string;
  /** support in each bloc, 0..1 */
  support: Record<Faction, number>;
  route: 'senate' | 'tribal';
  debateRound: number;
  playerSpoke: boolean;
  playerLobbied: number;
  vetoed?: boolean;
  /** player's stance, for after-effects */
  playerStance?: 'for' | 'against';
  argument?: string;
  params?: Record<string, string | number>;
  /** speeches given by named senators, in order of seniority */
  debate?: DebateSpeech[];
  /** the player has already struck a bargain over this motion */
  bargained?: boolean;
  /** clauses the proposer has written into the bill */
  clauses?: string[];
  /** the player has been asked for a sententia or seen the House divide on this motion */
  asked?: number;
  /** who came to the House for it, and how far the asking goes (engine/curiaDay.ts) */
  day?: SenateDay;
  /** how many times a man has risen against the player over this motion (engine/lacessit.ts, engine/altercatio.ts) */
  clash?: number;
}

/** One sitting of the House (engine/curiaDay.ts). */
export interface SenateDay {
  present: number;
  /** why it is full or thin */
  why: string;
  /** senators who must be present for the vote to stand */
  need?: number;
  /** when the player is asked: 'free', a magistrate or the mover, who speaks when he likes */
  asked: 'free' | 'early' | 'late' | 'never';
}

export interface DebateSpeech {
  /** he will not commit himself, and is counted with the side he leans to */
  hedge?: boolean;
  /** how he says it: a known man's manner, or a quarrel with the player that he has not forgotten */
  how?: string;
  speakerId: string;
  stance: 'for' | 'against';
  line: string;
  /** how many votes the speech moved */
  moved: number;
}

/** A political IOU: vote trading and help in the courts create debts of honour. */
export interface Favour {
  personId: string;
  /** 'owed' = the player owes this man; 'due' = he owes the player */
  dir: 'owed' | 'due';
  year: number;
  reason: string;
}

export interface SenateState {
  /** seats per bloc */
  seats: Record<Faction, number>;
  motion?: Motion;
  /** motions already handled this year (ids) */
  history: { title: string; passed: boolean; year: number; month: number; votes: [number, number]; support?: Record<Faction, number>; /** whose votes: senators (default), tribes, or the Senate's vote overturned by the people */ body?: 'tribes' | 'people' }[];
  princepsSenatus?: string;
}

export interface Religion {
  /** pax deorum, 0–100: the peace between Rome and her gods */
  pax: number;
  /** the player's reputation for piety, 0–100 */
  pietas: number;
  cults: string[];
  /** % of the Empire that is Christian */
  christians: number;
  prodigyAt: number;
  auspices?: { at: number; good: boolean };
  vow?: { god: string; cost: number; at: number; won?: boolean; dueBy?: number; /** the war it was made for */ war?: string; /** made by the head of the house before him, and owed by the heir (Ulpian, Digest 50.12.2) */ his?: 1 };
  omen?: { year: number; good: boolean; /** a dark one, sacrificed away */ averted?: 1 };
  lastPrinceps?: string;
  /** the Christians' standing in law (0 persecuted … 4 the state Church); absent in old saves */
  status?: number;
  /** the high god of the state */
  stateCult?: 'gods' | 'isis' | 'sol' | 'christ';
  /** your patron god or saint */
  patron?: string;
  patronAt?: number;
  /** how the Christians regard you, −100…100 */
  favour?: number;
  /** the emperors' laws on religion that stand, by id (data/leges.ts), with who made each (engine/legesSacrae.ts); absent until the first month that asks */
  laws?: Record<string, { y: number; by: string }>;
  /** the bishops and priests that he sent out, by province (engine/conversio.ts) */
  missions?: Record<string, number>;
}

export interface World {
  treasury: number; // denarii, state aerarium
  stability: number; // 0-100 concord of the Republic
  plebUnrest: number; // 0-100
  alliesDiscontent: number; // 0-100 Italian allies
  corruption: number; // 0-100
  grain: number; // 0-100 grain supply
  militaryStrength: number; // 0-100 quality/size of legions
  slaveUnrest: number; // 0-100
  popularPower: number; // 0-100 balance, 50 = even (0 optimates dominant)
  wars: War[];
}

/** one year in the annals of the house (engine/annals.ts) */
export interface AnnalYear {
  year: number;
  /** the head of the house when the year closed, and his age */
  who: string;
  age: number;
  lines: string[];
}

export interface LogEntry {
  year: number;
  month: number;
  text: string;
  /** 'world': news from beyond the frontier that touches Rome only from afar (folded together in the logs) */
  kind: 'info' | 'good' | 'bad' | 'event' | 'politics' | 'family' | 'war' | 'world';
}

export interface PendingEvent {
  eventId: string;
  /** context data for the event text/options */
  ctx: Record<string, string | number>;
  /** the year and month (0 to 11) it happens in, when that is not the month it is shown in (engine/sceneDate.ts) */
  at?: [number, number];
  /** news of how it came out, kept back until it has been lived */
  then?: LogEntry[];
}

/** A bond between you and a real man (engine/bonds.ts): sworn friendship, a debt of service, your word given. */
export type BondKind = 'amicitia' | 'gratia' | 'fides' | 'beneficium';
export interface Bond {
  kind: BondKind;
  pid: string;
  /** months played when it was made */
  since: number;
  /** how it was made, in a few words */
  why: string;
  /** months played when you broke it */
  broken?: number;
  /** for a loan: the sum owed back */
  sum?: number;
}

export interface Trial {
  id: string;
  charge: string; // key into CHARGES
  prosecutorId: string;
  defendantId: string;
  month: number;
  year: number;
  playerRole: 'prosecutor' | 'defendant' | 'advocate';
  strength: number; // evidence strength, 0-100 (favours prosecution)
  prepared: number; // player preparation
  claim?: string; // what a civil suit is about, fixed when it is brought
  debt?: 1; // it is over money you owe him (creditors.ts): paid, it falls; lost, it is paid
  waiting?: number; // 1 once it has been put off because the defendant holds office
  eve?: number; // 1 once the weeks before the trial have had their moment (courtsEve.ts)
  edge?: number; // what the witnesses and the speech have won or lost so far (courts.ts trialChance)
  advocate?: string; // the advocate retained for the speech, by name
  advocateOratory?: number; // his oratory, which speaks in place of yours
  oath?: number; // 1 once you have been challenged to swear by Jupiter Lapis (vows.ts)
  voices?: { id: string; side: 'for' | 'against' }[]; // named men who will speak at the trial (courtsEve.ts), named in the verdict
  day?: 'broke' | 'beaten' | 'done'; // how the witnesses' hour went (events.ts nextBeat)
  turn?: 'own' | 'cross' | 'lost' | 'friend' | 'left'; // what was done about the witness nobody announced (trialTurn.ts)
  was?: number; // the chance before the last thing said, for the benches on the stage
  wife?: number; // 1 once your wife has had her chance to plead for you (wifeArc.ts)
}

export type RivalPlan = 'consulship' | 'prosecution' | 'marriage' | 'coalition';

/** A rival house with a plan of its own (engine/rivals.ts). */
export interface Rival {
  famId: string;
  plan: RivalPlan;
  /** 0..100: the plan fires at 100 */
  progress: number;
  since: number;
  /** what they remember you did */
  memory: string[];
  tags: ('election' | 'court' | 'law' | 'insult')[];
}

export type ServantRole = 'vilicus' | 'dispensator' | 'medicus' | 'scriba' | 'paedagogus' | 'nomenclator';

/** A skilled slave or freedman of the household. */
export interface Servant {
  id: string;
  name: string;
  role: ServantRole;
  /** 1..10 */
  skill: number;
  /** 0..100 */
  loyalty: number;
  freed: boolean;
  since: number;
  /** a bailiff who keeps a share of the estates' income (hidden until Manage Your Affairs catches him) */
  thief?: boolean;
  /** his age when he came, if it is known (engine/vernaState.ts works it out for the others) */
  came?: number;
}

/** the player's last election, for the results board */
export interface ElectionNight {
  /** the month it was held (0 to 11); older saves: the month elections are held in (data/offices.ts) */
  month?: number;
  office: string;
  year: number;
  seats: number;
  rows: { id: string; score: number }[];
  /** the man who had gone round against you, when he was still standing on the day */
  feared?: string;
  /** he watched this vote part by part (engine/comitia.ts): the count is not told him again */
  seen?: 1;
}

/** A courtship (engine/amor.ts, R874). Months are `stats.monthsPlayed`. */
export interface Amor {
  id: string;
  /** a woman of his own station, who is not in the register of people until the wedding */
  own?: import('./family').Match;
  at: number;
  /** where they met: a key of PLACES, 'domus' (he called on her), or 'pactum' (her people were asked first) */
  met: string;
  /** what she feels for him, 0 to 100; and what he has done with her father, in points of the odds */
  w: number; h: number;
  /** the subjects he has tried with her, and how often */
  n: Record<string, number>;
  /** presents given, by subject; and the months in which each thing was last done */
  gave?: string[]; wrote?: string[];
  did: Record<string, number>;
  /** the last odds that her people would say yes to anybody like him, for a month in which nobody can be asked */
  base?: number;
  /** her people said no, in this month; so much of the dowry has been let go */
  no?: number; less?: number;
  /** another man: a person, or a name of the street; how near he is to a yes, 0 to 100 */
  riv?: { id?: string; name: string; what?: string; n: number; at: number; fault?: number; spoke?: 1; faced?: 1; not?: 1 };
  gone?: 1;
  /** she has told him something */
  told?: string;
  /** betrothed since, the day, the dowry agreed, and how often the day was put off */
  yes?: number; day?: number; dow?: number; off?: number; mid?: 1;
}

/** Whose tent he is in, where, and since when (absolute month). */
export interface Aide { general: string; province: string; since: number }

export interface PlayerState {
  /** the woman he is courting, those he no longer courts, and the places that he went to this month to look (R874) */
  amor?: Amor; amorPast?: string[];
  amorOut?: { at: number; went: string[]; place: string; who: string[] };
  /** the last election you stood in */
  lastElection?: ElectionNight;
  /** buildings your house raised in the Forum */
  works?: { kind: 'temple' | 'portico' | 'basilica' | import('../data/opera').OpusKind; name: string; year: number; /** where it stands (R844) */ site?: import('../data/opera').OpusSite; /** opened before it was finished */ bare?: 1 }[];
  opus?: import('./opusState').Opus;
  money: number;
  influence: number;
  popularity: number; // 0-100 favour of the people
  stress: number; // 0-100
  /** what he has to spend, in days' work: one is two action points, and what is not used is kept (engine/puncta.ts, R888) */
  actionsLeft: number;
  /** how much of it his routine leaves alone at the month's end */
  reserve?: number;
  /** what he always does, whenever it is open (engine/mos.ts, R895) */
  mos?: { who: string; list: { id: string; arg?: string }[]; did?: string[] };
  /** a year on one of the lesser boards (engine/boards.ts); absolute months */
  board?: { id: string; since: number; until: number; caseDone?: boolean };
  /** small men met along the way, who come back (engine/acquaintances.ts) */
  acquaintances?: import('./acquaintances').Acquaintance[];
  /** the lives of those nearest to him, as far as they have been told (engine/sui.ts) */
  arcs?: Record<string, import('./sui').LifeArc>;
  /** what an old choice will bring, and when (engine/echo.ts) */
  echoes?: import('./sui').Echo[];
  /** the men of his tent who were alive when he left the legions (engine/contubernales.ts) */
  mates?: Mate[];
  /** a kinsman's candidacy this year, and the odds your backing gave him (engine/kinAmbitions.ts) */
  kinRun?: { pid: string; office: string; year: number; odds: number; backed: 'full' | 'name' | 'bought' | 'clients' };
  /** a personal goal (engine/ambitions.ts) */
  ambition?: import('./ambitions').AmbitionState;
  ambitionsDone?: string[];
  /** the contest he has set himself, and what became of the last (engine/certamen.ts, R724) */
  certamen?: import('./certamenState').Certamen;
  certPast?: import('./certamenState').CertPast;
  /** a standing focus (engine/focus.ts): unused actions go to it at the month's end */
  focus?: string;
  /** passing quiet months: no random events until this absolute month */
  quietUntil?: number;
  clients: number;
  properties: Property[];
  /** sworn friendships, debts of service and words given (engine/bonds.ts) */
  bonds?: Bond[];
  candidacy?: Candidacy;
  command?: Command;
  /** serving abroad on a governor's staff */
  staffPost?: StaffPost;
  /** a young man in a general's tent, who is no officer yet (engine/tabernaculum.ts, R876) */
  aide?: Aide;
  /** his place on the staff, and what he does in it (engine/officium.ts, R908) */
  officium?: import('./officiumState').Officium;
  /** an appointment from the Princeps (see engine/imperial.ts) */
  post?: { id: string; since: number; until: number; merit: number; province?: string; /** he has been told that his record is full */ praised?: boolean };
  postsHeld?: string[];
  /** months since last salutatio etc. */
  inRome: boolean;
  houseHistory: string[]; // notable deeds for the house chronicle
  heirId?: string;
  generation: number;
  gloryTotal: number; // score-like lifetime achievements
  achievements: string[];
  favours: Favour[];
  repetundaeRisk: number; // accumulated extortion exposure
  bribeRisk: number; // accumulated ambitus exposure
  /** standing with factions -100..100 */
  standing: Record<Faction, number>;
  trial?: Trial;
  /** years in which you brought a prosecution: many in a decade and the Forum calls you an informer (courts.ts) */
  prosecutions?: number[];
  triumphs: number;
  /** military decorations: civica, muralis, armillae, phalerae, graminea */
  decorations?: string[];
  /** whom he killed and whom he brought out, with his own hands (engine/manus.ts) */
  deeds?: import('./manus').Deeds;
  /** the men whom he has beaten with a wooden sword, and the bout that is being fought (engine/palus.ts, R892) */
  palus?: import('./palus').Palus;
  soldier?: Soldier;
  lastStudy: Partial<Record<StatKey, number>>;
  /** decisions taken: id (and `personId:id`) → absolute month (engine/decisions.ts) */
  decisions?: Record<string, number>;
  /** major decisions currently open, to announce new ones once */
  decisionsOpen?: string[];
  /** decisions the player has seen on the Decisions tab */
  decisionsSeen?: string[];
  /** skilled slaves and freedmen of the household (engine/householdState.ts) */
  household?: Servant[];
  /** your trade or profession (engine/commerce.ts) */
  calling?: Calling;
  /** what he has in hand on the side, and what he has finished (engine/parergon.ts, R898) */
  /** the firms of his house (engine/societas.ts, R899) */ company?: import('./societasState').Company;
  side?: import('./parergonState').SideWork; sideDone?: import('./parergonState').SideDone[];
  /** Boyhood friends (person ids) made while a ward: see engine/childhood.ts. */
  friends?: string[];
  ventures?: Venture[];
  /** money lent to named senators (engine/fortune.ts): a debtor votes with you, and a called loan can ruin him */
  loans?: { personId: string; amount: number; year: number }[];
  /** what you owe to great men (engine/creditors.ts): due is an absolute month */
  debts?: { personId: string; amount: number; due: number; /** the month it was lent */ at?: number; /** called in before its day, and at what bad time (creditors.ts, R729) */ early?: 'canvass' | 'trial'; /** he has been to law over it once (R834) */ sued?: 1; /** lent him for the canvass that won the office he begins with (inOffice.ts, R846) */ seat?: 1 }[];
  /** how the house lives (engine/fortune.ts): below your rank costs dignitas, splendour buys it */
  style?: 'frugal' | 'fitting' | 'splendid';
  /** courses finished (data/schools.ts) */
  diplomas?: string[];
  /** the course you are studying, and months done */
  schooling?: { course: string; months: number };
  /** where the head of the house went, oldest first (engine/iterVitae.ts): the map of a life */
  journeys?: Journey[];
  /** the tongues the head of the house speaks, by id (engine/linguae.ts): an heir starts again with his own */
  tongues?: Record<string, Tongue>;
}

/** A tongue the head of the house speaks, or is picking up (engine/linguae.ts). */
export interface Tongue {
  /** 0 picking it up, 1 a working tongue, 2 fluent, 3 his own */
  level: number;
  /** how he came by it, as the character sheet says it after the tongue's name ("from the grammaticus") */
  how: string;
  /** the year he reached this level */
  since?: number;
  /** months lived among its speakers (a command, a staff post, the ranks, exile, a court, captivity, a season, an embassy) */
  m?: number;
  /** months at home with one of its speakers under his roof */
  h?: number;
  /** where he was last among its speakers ("in Africa", "among the Parthians") */
  w?: string;
  /** 1: his months among its speakers were spent in more than one place */
  x?: number;
  /** 1: this level came from his years among them, so a higher level's line replaces this one's */
  a?: number;
}

/** One going-out of a life (engine/iterVitae.ts): a command or a staff post begun, an exile, a course abroad, an embassy.
 *  `place` is a province id, a power id (its seat that year) or a town's name; `by` is the head of the house then. */
export interface Journey {
  y: number;
  m: number;
  place: string;
  what: 'command' | 'staff' | 'post' | 'ranks' | 'exile' | 'study' | 'embassy' | 'captive' | 'comes' | 'season';
  /** a few words: the rank, the course, the king */
  note?: string;
  by?: string;
}

/** Where an arc (a crisis in stages) has got to, and where the player stood. */
export interface ArcState {
  /** the next stage to fire */
  stage: number;
  /** below 0: the Senate's side; above 0: the reformers' */
  tally: number;
  stances: string[];
  /** the side each stance took, beside it in the list (as `tally`); 0 for one that took none. Missing in older saves. */
  sides?: number[];
  done?: boolean;
  /** the scene last pushed, which the next stage waits for */
  waiting?: string;
}

/** A dial set at the start of the game (engine/rules.ts): below, at, or above the ordinary. */
export type RuleLevel = 'low' | 'normal' | 'high';
export interface GameRules {
  /** how often a scene interrupts the month */
  pace: RuleLevel;
  /** sickness and death */
  mortality: RuleLevel;
  /** how restless the peoples beyond the frontier are */
  frontiers: RuleLevel;
  /** how hard rival houses press their plans */
  rivals: RuleLevel;
  /** how often chance finds him (engine/fortuna.ts); not in older saves */
  chance?: RuleLevel;
  /** how fast war teaches him (engine/usus.ts); an older save has the ordinary pace */
  usus?: import('./usus').Growth;
}

/** A power beyond the frontier as it stands now (engine/foreignState.ts); what never changes is in data/powers.ts. */
export interface ForeignPower {
  /** towards Rome: −100 (war to the knife) … +100 (a friend and ally of the Roman people) */
  attitude: number;
  /** its strength in the field and at home, 0–100 */
  might: number;
  /** towards you, −100…100; absent while they do not know your name */
  you?: number;
  /** the ruler the game last announced (a succession is logged when this changes) */
  rulerSeen?: string;
  /** a ruler the dated list does not give (a king of your making, a usurper), who reigns until the year `rulerUntil` */
  ruler?: string;
  rulerUntil?: number;
  /** absolute month of its last scene with you (envoys, raids, letters), to space them */
  lastAt?: number;
  /** a noble of their court bound to your house by guest-friendship */
  friend?: string;
  /** absorbed into Rome or destroyed: it keeps its record but no longer acts */
  gone?: boolean;
}

/** A person beyond the frontier whom your house knows (engine/exteri.ts): one record that every system reads, so he is
 *  known when he comes back, and his story outlives the scene that made him. */
export interface Exterus {
  /** his name as the game writes it, without his town or title ("Sosibius"; a king by the name he reigns under) */
  name: string;
  /** the power he belongs to (data/powers.ts id) */
  power: string;
  /** how your house first came to know him: the inherited friend, a go-between at a governor's tribunal, a prince
   *  raised in your house, a hostage, a boy taken in, a guest lodged in Rome, an envoy at your door, a king, or a man
   *  met abroad who was never at your house (a prince handed over on a bridge, a king's envoy at a summit) */
  role: 'friend' | 'go' | 'prince' | 'hostage' | 'boy' | 'guest' | 'envoy' | 'king' | 'met';
  /** the year your house first knew him */
  since: number;
  /** his birth year, where it matters (a boy or a prince grows up) */
  born?: number;
  /** the record he belongs to, by key (a son, a nephew) */
  of?: string;
  /** where he is: at home among his people (absent), under your roof, or gone for good */
  at?: 'house' | 'gone' | 'dead';
  /** your house and his broke a guest-token between them, and each keeps a half */
  token?: boolean;
  /** the head of your house who knew him (s.playerId then): an heir knows his father's people by name */
  by: string;
  /** his old age (engine/senectus.ts): the year he dies (moved by a physician's rally), whether he has written of it,
   *  and whether your house promised to stand by his heir */
  senex?: { dies: number; wrote?: 1; pledged?: 1 };
  /** the god he sent your house, and where it went (R456): 'sent' while the scene waits */
  deus?: { short: string; where: 'sent' | 'home' | 'temple' | 'kept' | 'jerusalem' | 'thanks'; at?: string };
  /** what passed between him and your house, oldest first (at most EXTERI_NOTES) */
  notes: { y: number; t: string }[];
  // —— R438: a cast you can act on (engine/amiciExteri.ts); all optional, absent in older saves ——
  /** a woman (a seer, a queen): the letters and scenes say "she" and "her" (a queen of her people's dated ruler list
   *  is read as one without it: engine/exteri.ts isWoman) */
  she?: true;
  /** his own regard for your house, −100…100, apart from his court's (ForeignPower.you): absent until the house first
   *  writes to him, when it is fixed from his role and the record (engine/exteri.ts regardOf) */
  regard?: number;
  /** the game month (stats.monthsPlayed) your house last wrote to him: written to again within a year, he answers
   *  more coldly */
  wrote?: number;
  /** when he last answered your house, as year × 12 + month (as ForeignPower.lastAt counts), and how, in a word or two */
  answered?: number;
  answer?: string;
  /** the year your house called in what he owed it (once), and the year it last commended a young man to him */
  called?: number;
  commended?: number;
  /** your house's letter on its way to him (one at a time): what it asks, the game month his answer is due, who wrote,
   *  whether it goes well (decided when sent, at the odds shown), and what went with it */
  wait?: ExterusLetter;
}

/** What a letter of your house to a man abroad asks of him (engine/amiciExteri.ts). */
export type ExterusAsk = 'letter' | 'gift' | 'news' | 'commend' | 'debt' | 'secret';
/** A letter on its way to a man abroad: `ok` 1 is the warm answer (a gift returned, a frank account, a son well
 *  received, a debt honoured, a secret letter that gets through), rolled when sent at the odds shown; `pr` 1 if it was
 *  sent within a year of the last (a cool answer then costs regard); `g` the gift sent, `ret` what comes back for it;
 *  `son` the son of the house commended (absent: a young man of your following). */
export interface ExterusLetter { k: ExterusAsk; at: number; by: string; ok: 0 | 1; pr?: 1; g?: number; ret?: 'coin' | 'goods'; son?: string }
/** The courts your house has been at (engine/aula.ts, R492): kept from heir to heir, like the people it knows abroad. */
export interface AulaState {
  /** court id (data/aulici.ts) → the year your house was first named its people */
  met: Record<string, number>;
  /** power id → the courtier your house backs at that court (his key) */
  backs: Record<string, string>;
  /** courtier key → the year your house heard of his end; "m:<match>" → the year it spoke, or kept out, of a match */
  heard: Record<string, number>;
  /** the stay at a court in hand: the court, the month it began (stats.monthsPlayed), the scenes done in it (bits) */
  stay?: { c: string; at: number; did: number };
}

/** A war between two powers beyond the frontier, not Rome's (engine/foreignWars.ts; the quarrels in data/rivalries.ts). */
export interface ForeignWar {
  /** the quarrel's id in data/rivalries.ts */
  id: string;
  /** the power that marched first, and the one it marched on */
  by: string;
  on: string;
  started: number;
  /** the years' fighting: +1 for each year the aggressor wins, −1 for each it loses */
  score: number;
  /** the side that is losing has begged Rome's help ('due'), and been heard ('heard') */
  plea?: 'due' | 'heard';
}

// ————— a game of words (engine/oratio.ts, R718) —————
export type OrSetting = 'court' | 'curia' | 'contio';
export type OrKind = 'law' | 'heart' | 'wit' | 'answer' | 'hold' | 'man' | 'stake' | 'witness' | 'pity' | 'friend' | 'calls' | 'purse' | 'advocate' | 'letters';
/** A man you know, before his bench. There is one way to win him. */
export interface OrMan { id: string; way: 'debt' | 'fear' | 'point' | 'proud' | 'price' | 'clause' | 'hush'; st: 'open' | 'won' | 'lost'; seen?: 1; /** he has been sent to bring others over */ sent?: 1; /** the other man has won him */ bought?: 1 }
export interface OrBench {
  name: string; n: number;
  /** the part of it that is with you, now and when the day began */
  x: number; x0: number;
  /** the kind of speech it listens to, and whether you have found that out */
  ear: 'law' | 'heart' | 'wit'; seen?: 1;
  /** first letters of what it has heard from you already */
  heard: string;
  /** turns you still stand by it; the case has been proved to it, and what is proved stays so; an adviser who sits alone */
  hold?: number; proof?: 1; alone?: 1;
  /** a bench of jurors: the kind of proof it goes by (engine/causa.ts) */
  weighs?: ProofStuff;
  f?: Faction; man?: OrMan;
}
export interface Oratio {
  k: OrSetting; foe: string; side?: 'for' | 'against'; mid?: string;
  turn: number; of: number; voice: number; full: number;
  benches: OrBench[]; hand: OrKind[]; used: Partial<Record<OrKind, number>>;
  over?: 1;
  /** the advocate's oratory and who he is; the friend who spoke; the man nobody announced has been; how often the other man was shamed; money and influence spent */
  adv?: number; advocate?: string; friend?: string; sprung?: 1; shamed?: number; paid?: number; spent?: number;
  /** a trial (engine/causa.ts, R730): his proofs and yours, what he is about to do, and what was last done */
  mine?: Proof[]; his?: Proof[]; it?: ProofAct; said?: ProofBeat;
  /** the floor of the House (engine/curiaFloor.ts, R730): before which group each of you stands, the hours gone, what he is about to do, and what was last done */
  floor?: { me: number; him: number; hours: number; will?: FloorWill; last?: FloorBeat; home?: 1; called?: 1 };
  /** the people before the Rostra (engine/turba.ts, R730): how hot they are, 0 to 100; what you may still speak of; where a heckler stands; what his men are about to do; what was last done */
  crowd?: { heat: number; themes: Theme[]; wish: Theme[]; heckler?: number; will?: CrowdWill; last?: CrowdBeat; riot?: 1; left?: number };
}
/** What a man may speak of from the Rostra. */
export type Theme = 'bread' | 'land' | 'debts' | 'fathers' | 'enemy' | 'streets' | 'vote' | 'scars' | 'father';
export interface CrowdAct { do: 'speak' | 'story' | 'hush' | 'answer' | 'throw'; on?: Theme }
/** His men: a heckler gets up, they work on a part, they pick a fight, or they send flute players past. */
export interface CrowdWill { k: 'heckle' | 'work' | 'stir' | 'flutes'; at?: number }
export interface CrowdBeat { me: CrowdAct; ok: boolean; d: number[]; heat: number; him?: CrowdWill; hd?: number[]; hheat?: number; left?: 1 }
/** One stroke on the floor of the House. `at` is the group, `from` the group whose leader is sent there. */
export interface FloorAct { do: 'ask' | 'argue' | 'give' | 'send' | 'friend' | 'calls' | 'stake' | 'talk'; at?: number; from?: number }
export interface FloorWill { k: 'woo' | 'offer' | 'name' | 'call'; at?: number }
export interface FloorBeat { me: FloorAct; ok: boolean; d: number[]; read?: 1; far?: 1; his: { will: FloorWill; d: number[]; stopped?: 1; kept?: 1 }[] }
/** What a proof is made of: a man's oath, a piece of writing, or tears. A writing breaks an oath, an oath breaks tears, tears drown a writing. */
export type ProofStuff = 'oath' | 'paper' | 'tears' | 'quiet';
export type ProofKind = 'law' | 'plea' | 'neighbour' | 'witness' | 'accounts' | 'alibi' | 'letters' | 'friend' | 'family' | 'scars' | 'mask' | 'purse' | 'calls' | 'advocate' | 'his_oath' | 'his_paper' | 'his_tears' | 'sprung';
export interface Proof {
  k: ProofKind; of: ProofStuff;
  /** men of fifty it is worth where it is weighed; the chance that it comes off */
  f: number; p: number;
  /** on the table, broken, or used up; absent while it is held back */
  st?: 'laid' | 'broken' | 'spent';
  /** what it gave to each bench, and the turn it was laid in; it is believed, and nothing breaks it; you know that he has it */
  d?: number[]; at?: number; firm?: 1; seen?: 1; tale?: string;
}
/** One stroke of a trial: a proof laid, a proof that breaks another, questions, an objection, a turn spent listening. `c` is his own proof, `on` the other man's. */
export interface ProofAct { do: 'lay' | 'answer' | 'question' | 'object' | 'listen'; c?: number; on?: number }
export interface ProofBeat { me: ProofAct; ok: boolean; d: number[]; him?: ProofAct; hok?: boolean; hd?: number[]; stopped?: 1; /** proofs that are believed at last: the bench, and how far it moved */ sank?: [number, number][] }

export interface GameState {
  /** what you hold against whom (engine/indicia.ts), and the plot you have begun (engine/machinae.ts, R729) */
  indicia?: import('./indicia').Indicia;
  machinae?: import('./machinae').Machinae;
  /** the war he commands, while he fights it on the map of Conquest (engine/conquest/vita.ts, R742): optional, and no bot ever has it */
  vita?: import('./conquest/vita').Vita;
  /** the war that this house won before the life began, and the quarrel about it (engine/avitum.ts, R790) */
  avitum?: import('./avitumState').Avitum;
  /** the men who served under him in a war fought on the map, and what is between them and him (engine/commilitones.ts, R808) */
  milites?: import('./commilitonesState').Milites;
  /** the drivers of the Circus, what is known of them, and the race day that is open (engine/quadrigae.ts, R723) */
  circus?: import('./quadrigae').Stable;
  /** the street of his boyhood (engine/vicus.ts, R886) */
  vicus?: import('./vicusState').Vicus;
  /** the people who bring him up, and how near they are to him (engine/alumnus.ts, R889) */
  alumnus?: import('./alumnusState').Alumnus;
  /** the general whom he served under, now that he is home (engine/dux.ts, R907) */
  dux?: import('./officiumState').Dux;
  /** the road he has chosen, and what draws him (engine/vocatio.ts, R888) */
  voc?: import('./vocatioState').Vocation;
  /** the player plays the games of the city himself: the windows that told them give way (set by the screen from his settings) */
  plays?: 1;
  /** a debate, a trial or a speech being played (engine/oratio.ts) */
  oratio?: Oratio;
  /** the battle that is being played on the field, between one turn and the next (engine/pugna.ts) */
  pugna?: import('./pugna').Pugna;
  version: number;
  seed: number;
  rng: number;
  /** per-save memory of which prose lines each list has used (engine/rng.ts pick), so lines do not repeat until all have had their turn */
  lineMemory?: Record<string, number>;
  /** the annals of the house: each closed year's milestones and turning points, kept when the log forgets them (engine/annals.ts) */
  annals?: AnnalYear[];
  year: number; // negative = BC
  month: number; // 0..11
  era: Era;
  difficulty: 'easy' | 'normal' | 'hard';
  /** the rules of the world chosen at the start (engine/rules.ts): how busy, deadly, restless and vengeful it is */
  rules?: GameRules;
  /** the powers beyond the frontier, as they stand towards Rome and towards you (engine/foreignState.ts) */
  foreign?: Record<string, ForeignPower>;
  /** wars between the powers beyond the frontier (engine/foreignWars.ts) */
  foreignWars?: ForeignWar[];
  /** the people beyond the frontier your house knows, keyed "power|name" (engine/exteri.ts); kept from heir to heir */
  exteri?: Record<string, Exterus>;
  /** the courts your house has been at and its people there (engine/aula.ts, R492); absent in older saves */
  aula?: AulaState;
  playerId: string;
  playerFamilyId: string;
  people: Record<string, Person>;
  families: Record<string, Family>;
  player: PlayerState;
  world: World;
  senate: SenateState;
  laws: Law[];
  pending: PendingEvent[];
  /** scenes set in Rome, kept for a man who is away until `until` (months played); `men`: those of its people who were
   *  alive and free when it was put by (engine/homeScenes.ts) */
  held?: (PendingEvent & { until: number; men: string[]; /** kept for a month with room in it (engine/quies.ts) */ quiet?: 1 })[];
  /** few windows (engine/quies.ts): the man, the months in which one opened by itself this year, what he has read, and
   *  whether he is letting time go by. Not there: the scenes come as they come */
  quies?: { man: string; at: number[]; read: Record<string, { at: number; keys: string[] }>; passing?: 1; /** the year whose muster gave him his old post unasked */ post?: number };
  /** what chance has in store for this man (engine/fortuna.ts, R726). `at`: the month played in which it last came; `win`: in
   *  which a window last opened; `had`: every event of his life with the answer he gave ("1+", "0-"); `old`: what the men of
   *  the house before him had; `mark`: a sight in the city this month. Not there: only the old random scenes come */
  /** the great things that open to him are told him (engine/ianua.ts, R895): what he was told, and the offices he will not be asked about */
  ianua?: { man: string; seen: string[]; at?: number; year?: number; never?: string[]; /** the chance at each when he was last asked */ asked?: Record<string, number> };
  fortuna?: { /** the men the small scenes go round among: what he last did to each (id|answer|month played) */ met?: Record<string, string>; man: string; from: number; at?: number; win?: number; sets: string[]; had: Record<string, string>; old?: string[]; greats?: number[]; due?: { id: string; at: number; c?: Record<string, string | number> }[]; mark?: { id: string; c: Record<string, string | number> }; kept?: string[] };
  log: LogEntry[];
  flags: Record<string, number>;
  /** string-valued flags (ids, choices) */
  sflags: Record<string, string>;
  /** what this player has been told in earlier games (engine/told.ts): handed over by the page at the start, never by a test or a simulation */
  heard?: Record<string, number>;
  /** the age's crises played as stories (engine/arcs.ts) */
  arcs?: Record<string, ArcState>;
  nextId: number;
  /** title: an ending with a name of its own (engine/martyr.ts); without one, the end of a house */
  gameOver?: { reason: string; score: number; title?: string; /** how the last of the house died (engine/lastPage.ts) */ cause?: string };
  /** current office-holders keyed by office id -> person ids for current year */
  magistrates: Record<string, string[]>;
  /** elected for next year */
  electedNext: Record<string, string[]>;
  princepsId?: string;
  religion?: Religion;
  /** rival houses with plans (engine/rivals.ts) */
  rivals?: Rival[];
  /** state of each province (created lazily) */
  provinces: Record<string, ProvinceState>;
  /** the scenes he has answered that rest on an ancient writer, each once, for the page of notes (R705) */
  noted?: { id: string; title: string; year: number; month: number }[];
  stats: { monthsPlayed: number; electionsWon: number; electionsLost: number; lawsPassed: number; battlesWon: number; trialsWon: number };
}
