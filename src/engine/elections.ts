import { firmVotes } from './societasState';
import { sideEdge } from './parergonState';
import { marchYear, pollYear, toPolls } from './romanYear';
import { exileBar } from './exsiliumState';
import { isFreedman, isFreedSon, NO_OFFICE } from './libertusState';
import { electionReligion } from './religionState';
import { LAST_AGE } from './oldAgeState';
import { heldElsewhere } from './presence';
import { chargeable } from './courts';
import { iusLiberorumPart } from './iusLiberorum';
import { tribusPart } from './tribus';
import { patriaParts } from './origoState';
import { followingPart } from './followingState';
import { dynastPart, rivalDynastPart } from './dynastState';
import { rivalPush, rivalWithdrawn } from './rivalCandState';
import { petitioPart } from './comitiaState';
import { PARTS } from '../data/comitia';
import { kinElectionParts } from './kinState';
import { decisionElectionParts, isPatrician } from './decisionState';
import type { Faction, GameState, Person } from './types';
import { factionName, imperialNames } from './factionNames';
import { CONSUL_AGAIN_FREELY, CONSUL_ONCE, ELECTED_OFFICES, LISTED, LISTED_FROM, OFFICES, ladderFor, officeship, type LadderAge } from '../data/offices';
import { triumviriRule } from './triumviri';
import { caesarLost, stillLife } from './timeline';
import { OFFICE_ENDS } from '../data/imperium';
import { clericHouse, oneManHouse, loneSurname, scholarHouse, fated, figureOf, houseNameOk, namesakeClash, fateOf } from '../data/contemporaries';
import { magElse, magMen, magSeat } from './magistratus';
import { aside, fastiInaugurated, fastiOnRails, fastiMen, fastiSeat, isFastiMan, prepareFasti } from './fasti';
import { censorSeat, censorsDue, censorsOf, chiefPriestOf, consulsOut, electionNews, emperorNames, namedLine, suffectOnRecord } from './historyLock';
import { remember, rivalCanvass } from './rivalState';
import { chance, gauss, pick, rand, randInt, shuffle } from './rng';
import { makePerson } from './newgame';
import { heirsElder } from './childState';
import { relationLabel } from './family';
import { addOpinion, addYears, hasHeld, lastHeld, log, player, seatsFor, shortName, stat, yearsBetween, lawEnacted, addRelation, alliedFamilies, debtorSenators } from './util';
import { thisMove } from './memo';

/** An office of a famous man's career, which he has where his history holds: after Caesar's defeat the men of the fasti
 *  stand like any others (R601). */
const hisFate = (s: GameState, p: Person, office: string, year: number): boolean => !caesarLost(s) && fated(p, office, year);
/** History gave him this office in the year after `year`'s elections: a famous man's career (data/contemporaries.ts), or a
 *  consulship of the fasti while history runs on its rails (engine/fasti.ts). */
export const histSeat = (s: GameState, p: Person, office: string, year: number): boolean => hisFate(s, p, office, year) || fastiSeat(s, p.id, office, year) || magSeat(s, p.id, office, year) || censorSeat(s, p.id, office, year);
/** A man the game made who bears a famous man's name in his generation does not hold office under it (R527). */
const namesake = (s: GameState, p: Person, year: number, exiles?: Person[]): boolean => !!namesakeClash(p, addYears(year, 1), isFastiMan(s, p.id), s.sflags.scenario)
  || inExile(s, p, exiles);
const exilesNow = (s: GameState): Person[] => Object.values(s.people).filter((x) => x.exiled && x.alive);
/** A cousin of exactly his name sits in exile: elected now, this man would read as the condemned one come home. */
const inExile = (s: GameState, p: Person, exiles: Person[] = exilesNow(s)): boolean => exiles.some((x) => x.id !== p.id && x.nomen === p.nomen && x.praenomen === p.praenomen && x.cognomen === p.cognomen);

/** A real consul of a later year (engine/fasti.ts) waits for it: no suffect consulship this year (Lepidus Porcina in 138). */
const fastiLater = (s: GameState, p: Person, office: string, year: number): boolean => office === 'consul' && Number(s.sflags[`fastiMan_${p.id}`] ?? -9999) > addYears(year, 1) && !fastiSeat(s, p.id, office, year);

/** Age a person will have during the given year (assume birthday has passed). */
function ageInYear(p: Person, year: number): number {
  return yearsBetween(p.birthYear, year);
}

export interface Eligibility {
  ok: boolean;
  reasons: string[];
}

/** After Augustus the legions' tribunes are appointed by the emperor's legates: under the emperors, and through a civil
 *  war fought for the throne (imperialNames), not only while era is 'principate'. */
export const imperialTribunes = (s: GameState): boolean => imperialNames(s) && s.year >= 14;
/** From AD 14 the Senate, not the people, elects the magistrates (Tacitus, Annals 1.15): under the emperors, and
 *  through a war for the throne as in peace (no tribes, no Campus, no prerogative century: electionEve.ts). */
export const senateChooses = (s: GameState): boolean => imperialNames(s) && s.year >= 14;

/** The man marching on Rome stands for nothing in it, not even an office history gave him. */
const inArms = (s: GameState, p: Person): boolean => s.era === 'civil_war' && p.id === s.sflags.cwRebel;

/** Can this person stand for `office` in the elections held this year (taking office next year)? */
/** The offices of a man's first years in public life: none for a man past LAST_AGE. */
/** An office no one is named for any more (data/imperium.ts OFFICE_ENDS): the aediles and the tribunes of the plebs. */
export const gone = (office: string, termYear: number): boolean => OFFICE_ENDS[office] !== undefined && termYear > OFFICE_ENDS[office];
/** Antony, Lepidus and the young Caesar hold the state by law (the lex Titia, 27 November 43 BC: Appian, Civil Wars 4.7), and
 *  no office is voted on: engine/tresviri.ts. Only while history runs on its rails. */
export const threeHold = (s: GameState): boolean => (s.year > -43 || (s.year === -43 && s.month >= 11)) && s.year <= -30 && fastiOnRails(s) && triumviriRule(s);
/** Who hold it this month, by name: Lepidus was put out in September of 36 (Appian 5.126; Dio 49.12), and Antony was
 *  deprived of everything when war was declared, in the summer of 32 (Dio 50.4). */
export const holders = (s: GameState): ('antony' | 'lepidus' | 'octavian')[] => (s.year < -36 || (s.year === -36 && s.month < 8) ? ['antony', 'lepidus', 'octavian'] : s.year < -32 || (s.year === -32 && s.month < 5) ? ['antony', 'octavian'] : ['octavian']);
/** Their names, and how they are asked. */
export const holdersWords = (s: GameState): { short: string; long: string; ask: string } => ([
  { short: 'Caesar has', long: 'the young Caesar gives them out', ask: 'Ask him' },
  { short: 'Antony and Caesar have', long: 'Antony and the young Caesar give them out', ask: 'Ask one of them' },
  { short: 'The Three have', long: 'Antony, Lepidus and the young Caesar give them out', ask: 'Ask one of them' },
][holders(s).length - 1]);
/** The ladder of offices as it stands today for a term (data/offices.ts LADDER): of a year to come, by the rules of now. */
export function ladder(s: GameState, termYear = addYears(pollYear(s), 1)): LadderAge {
  return ladderFor(Math.min(termYear, addYears(pollYear(s), 1)), threeHold(s), imperialNames(s));
}
/** No one stands for this office any more: the Senate lists the men who must hold it, years ahead (engine/praetura.ts). */
export const listed = (s: GameState, office: string, termYear = addYears(pollYear(s), 1)): boolean => imperialNames(s) && termYear >= LISTED_FROM && LISTED.includes(office);
/** The least age at which this man may hold the office: by law, or as custom has it (`usual`: the age men think right). */
export function leastAge(s: GameState, p: Person, office: string, termYear?: number, usual = false): number {
  const l = ladder(s, termYear);
  if (office === 'consul' && l.consulByBirth) return l.consulByBirth[isPatrician(s, p) ? 0 : (s.families[p.familyId]?.prestige ?? 0) >= 50 ? 1 : 2];
  // where there is only custom, the men of other houses keep to it; you may defy it, and pay for it in votes
  const own = p.id === s.playerId && !usual ? l.floor : undefined;
  return (own ?? l.ages)[office] - (isPatrician(s, p) && office !== 'military_tribune' ? l.patricianYears : 0);
}
/** The office he lacks before this one, as the line of the page says it; undefined when he has what is needed. */
export function needsFirst(s: GameState, p: Person, office: string, termYear?: number): string | undefined {
  const l = ladder(s, termYear);
  const lists = [l.requires[office] ?? [], !isPatrician(s, p) ? l.plebeianAlso?.[office] ?? [] : []];
  const miss = lists.find((x) => x.length && !x.some((r) => hasHeld(p, r)));
  return miss && miss.map((r) => OFFICES[r].name).join(' or ');
}
/** What must be held before an office, for the page's table. */
export function needsLine(s: GameState, p: Person, office: string): string {
  const l = ladder(s);
  return [l.requires[office] ?? [], !isPatrician(s, p) ? l.plebeianAlso?.[office] ?? [] : []].filter((x) => x.length).map((x) => x.map((r) => OFFICES[r].name).join(' or ')).join('; ');
}
/** The line under the page's table of offices: how the ladder works in this age. */
export function ladderNote(s: GameState): string {
  const l = ladder(s);
  if (listed(s, 'praetor')) return `${l.note} No one stands for either: the Senate writes a man's name down years before, and he pays.`;
  return l.id === 'empire' && senateChooses(s) ? `${l.note} The Senate chooses them all, and the people only hear the names.` : l.note;
}
/** The rungs a man of this age still climbs to the consulship: an office that nobody fills any more is not one of them. */
export const rungsNow = (s: GameState): string[] => ['quaestor', 'aedile', 'praetor', 'consul', 'censor'].filter((o) => !gone(o, addYears(pollYear(s), 1)) && !(o === 'censor' && imperialNames(s)));
/** The age custom or law gives a new man for the quaestorship, for a line of the page. */
export const quaestorAge = (s: GameState): number => leastAge(s, player(s), 'quaestor', undefined, true);
/** Votes lost by a man younger than custom likes, where no law stops him (Livy 25.2.6). */
export const YOUTH_VOTES = -3;
const YOUNG_OFFICES = ['military_tribune', 'quaestor', 'tribune_plebs', 'aedile'];

export function eligibility(s: GameState, p: Person, office: string, electionYear = pollYear(s)): Eligibility {
  const def = OFFICES[office];
  const reasons: string[] = [];
  const termYear = addYears(electionYear, 1);
  if (p.id === s.playerId && isFreedman(s)) return { ok: false, reasons: [NO_OFFICE] };
  if (!p.alive || p.gender !== 'm') reasons.push('Only living Roman men may stand.');
  if (p.exiled) reasons.push(exileBar(s));
  if (p.offices.some((o) => o.office === 'princeps')) reasons.push('A man who has worn the purple stands for no lesser office.');
  if (p.id === s.playerId && s.player.staffPost) reasons.push('You are serving abroad on a governor\'s staff.');
  if (p.id === s.playerId && s.player.soldier) reasons.push('You are serving in the ranks of the legions.');
  if (p.id === s.playerId && s.player.post?.province) reasons.push('You hold an imperial post abroad.');
  // a candidate declared himself in person, in Rome (Caesar gave up his triumph to do it in 60 BC: Suetonius, Julius 18):
  // not from a king's court, a commission on the ground, Caesar's road or an enemy's camp (a governor's command is
  // the panel's own line)
  if (p.id === s.playerId && electionYear === pollYear(s) && !s.player.inRome && !p.exiled && !s.player.command && !s.player.staffPost && !s.player.soldier && !s.player.post?.province) {
    reasons.push(s.sflags.capt && s.sflags.captId === p.id ? `You are a prisoner of ${s.sflags.captWho ?? 'the enemy'}.` : 'You are away from Rome: a candidate declares himself in person.');
  }
  if (p.id === s.playerId && s.flags.peregrinus) reasons.push('You are not a Roman citizen.');
  if (p.id === s.playerId && s.flags.rexSacrorum) reasons.push('The King of the Sacred Rites may hold no other office.');
  if (p.id === s.playerId && s.flags.stoodAsideYear === electionYear) reasons.push('You stood aside for a sworn friend this year.');
  if (p.id === s.playerId && s.flags.otium) reasons.push('You have withdrawn from public life (Decisions: return to it).');
  if (inArms(s, p)) reasons.push('A man in arms against Rome stands for no office in it.');
  if (office === 'military_tribune' && imperialTribunes(s)) reasons.push('Under the emperors military tribunes are appointed, not elected: ask for a tribune\'s commission among the imperial posts.');
  // the people may exempt a prodigy from the age laws (engine/prodigy.ts): eight years early for praetor and consul
  const exempt = p.id === s.playerId && !!s.flags[`dispensation_${p.id}`] && (office === 'praetor' || office === 'consul');
  const rules = ladder(s, termYear);
  const minAge = leastAge(s, p, office, termYear) - (exempt ? 8 : 0);
  if (ageInYear(p, termYear) < minAge) reasons.push(`Minimum age ${minAge}${isPatrician(s, p) && office !== 'military_tribune' && (rules.patricianYears || (rules.consulByBirth && office === 'consul')) ? ' (patrician)' : ''}.`);
  if (p.id === s.playerId && threeHold(s) && office !== 'military_tribune' && office !== 'censor') reasons.push(`No office is voted on now: ${holdersWords(s).long}. ${holdersWords(s).ask}.`);
  if (p.id === s.playerId && listed(s, office, termYear)) reasons.push('No one stands for this office now: the Senate lists the men who must hold it, and what they must spend.');
  // the young men's offices: the consul who takes the names need not take an old man's
  if (p.id === s.playerId && YOUNG_OFFICES.includes(office) && ageInYear(p, termYear) > LAST_AGE) reasons.push(`A young man's office: the consul takes no name for it from a man past ${LAST_AGE}.`);
  if (gone(office, addYears(electionYear, 1))) reasons.push('Nobody stands for this office any more: it is given, and seldom.');
  if (def.plebeianOnly && isPatrician(s, p)) reasons.push('Patricians cannot be tribunes of the plebs.');
  const lacks = needsFirst(s, p, office, termYear);
  if (lacks && !(exempt && office === 'consul')) reasons.push(`Requires having been ${lacks}.`);
  // no stepping down the ladder: an ex-consul does not stand for quaestor. The tribunate sits beside the ladder:
  // an ex-aedile does not seek it, but an ex-tribune may still stand for quaestor.
  const step = (o: string) => (o === 'tribune_plebs' ? OFFICES.aedile.rank : OFFICES[o]?.rank ?? 0);
  const LADDER = ['military_tribune', 'quaestor', 'tribune_plebs', 'aedile', 'praetor', 'consul', 'censor'];
  if (LADDER.includes(office)) {
    const above = p.offices.find((o) => LADDER.includes(o.office) && o.office !== 'tribune_plebs' && step(o.office) > step(office) + (office === 'military_tribune' ? 3 : 0));
    if (above) reasons.push(`Already a former ${OFFICES[above.office].name.toLowerCase()}: one does not stand for a lower office.`);
  }
  const last = lastHeld(p, office);
  const free = office === 'consul' && termYear >= CONSUL_AGAIN_FREELY[0] && termYear <= CONSUL_AGAIN_FREELY[1] && fastiOnRails(s);
  if (last !== undefined && !free && yearsBetween(last, termYear) <= def.repeatGap) reasons.push(def.repeatGap >= 99 ? 'Already held.' : `Must wait ${def.repeatGap} years to hold it again.`);
  // the law of about 151 BC let no man be consul twice; Scipio Aemilianus was excused from it for 134 (Livy, Periochae 56),
  // and it was dead when Marius was elected year after year from 105. History's own men have their lists (data/fasti.ts)
  if (office === 'consul' && last !== undefined && !p.hist && !exempt && termYear >= CONSUL_ONCE[0] && termYear <= CONSUL_ONCE[1]) reasons.push('The law lets no man be consul a second time.');
  // biennium: two years between curule magistracies
  const curule = ['aedile', 'praetor', 'consul'];
  if (curule.includes(office) && rules.biennium) {
    for (const o of p.offices) if (curule.includes(o.office) && yearsBetween(o.year, termYear) < 2 && o.office !== office) reasons.push('Two years must pass between curule magistracies.');
  }
  if (p.currentOffice && p.currentOffice !== 'military_tribune' && office !== 'military_tribune' && OFFICES[p.currentOffice]?.imperium && s.player.command && p.id === s.playerId) {
    // governing abroad — cannot canvass in person
  }
  if (p.id === s.playerId && (s.flags.triumphWaitUntil ?? -1) > s.stats.monthsPlayed) reasons.push('You are waiting outside the sacred boundary for your triumph: to canvass in the city you would have to give it up.');
  if (office === 'censor' && !censorElectionYear(s, electionYear)) reasons.push(imperialNames(s) ? 'Censors are no longer elected: the emperors now take the censorship themselves.' : 'Censors are elected only every five years.');
  if (office === 'pontifex_maximus') reasons.push('Elected only when the office falls vacant.');
  const curb = s.laws.find((l) => l.id === 'lex_tribunicia_limit');
  if (curb && (lastHeld(p, 'tribune_plebs') ?? -9999) >= curb.enactedYear && office !== 'tribune_plebs' && office !== 'military_tribune') reasons.push('Ex-tribunes are barred from higher office (Lex de Tribunicia Potestate).');
  if (s.era === 'principate' && office === 'consul' && s.princepsId && s.princepsId !== p.id) {
    // Under the principate consul elections are steered by the Princeps
  }
  return { ok: reasons.length === 0, reasons };
}

export function censorElectionYear(s: GameState, year: number): boolean {
  // under the emperors censors were no longer elected: Claudius, Vespasian and Domitian took the office themselves;
  // a war for the throne (AD 69, 193, 312) brings back no censors either
  if (imperialNames(s)) return false;
  // while history runs on its rails censors are chosen in the summers they were (data/historyLock.ts CENSORS)
  const due = censorsDue(s, year);
  if (due !== undefined) return due;
  return ((year - s.flags.lastCensorElection) % 5 + 5) % 5 === 0 || s.flags.lastCensorElection === undefined;
}

export function familyPrestigeBonus(s: GameState, p: Person): number {
  return Math.min(25, s.families[p.familyId].prestige / 4);
}

/** Popularity proxy for NPCs: deterministic from dignitas and family */
function npcPopularity(s: GameState, p: Person): number {
  return Math.min(70, 15 + p.dignitas / 8 + s.families[p.familyId].prestige / 5 + (p.faction === 'populares' ? 8 : 0));
}

/** An office a man with nothing behind him may stand for (new men fill a thin field for it). */
const openToNew = (s: GameState, office: string): boolean => !(ladder(s).requires[office] ?? []).length && !OFFICES[office].plebeianOnly;

export interface ScoreBreakdown {
  total: number;
  parts: [string, number][];
}

/** What a slave for a father costs at the polls. */
export const FREED_SON_VOTES = -3;

/** For the consulship (and, less so, the praetorship) every great house canvasses, so each man's effort counts for less. */
export const crowding = (office: string): number => (office === 'consul' ? 0.7 : office === 'praetor' ? 0.85 : 1);
/** What the canvassing done is worth: each more hour of it is worth less, and past a point nothing. */
export const canvassed = (effort: number, crowd: number): number => Math.round(Math.min(18, Math.sqrt(Math.max(0, effort)) * 6) * crowd);
/** Expected (noise-free) electoral strength. */
export function candidateScore(s: GameState, p: Person, office: string): ScoreBreakdown {
  const def = OFFICES[office];
  const isPlayer = p.id === s.playerId;
  const parts: [string, number][] = [];
  parts.push(['Reputation (dignitas)', Math.round(10 * Math.log10(1 + Math.max(0, p.dignitas)))]);
  parts.push(['Ancestry', Math.round(familyPrestigeBonus(s, p))]);
  if (isPlayer && isFreedSon(s)) parts.push(['Son of a freedman', FREED_SON_VOTES]);
  // before the law of 180 BC only custom stops a young man, and it costs him votes
  if (isPlayer && ladder(s).floor) {
    const short = leastAge(s, p, office, undefined, true) - ageInYear(p, addYears(pollYear(s), 1));
    if (short > 0) parts.push(['Young for it, men say', YOUTH_VOTES * short]);
  }
  parts.push(['Oratory', Math.round(stat(p, 'oratory') * 0.9)]);
  const popWeight = def.assembly === 'centuriate' ? 0.18 : 0.3;
  const secret = lawEnacted(s, 'lex_tabellaria');
  const pop = isPlayer ? s.player.popularity : npcPopularity(s, p);
  parts.push(['Popularity', Math.round(pop * popWeight * (secret ? 1.25 : 1))]);
  // centuriate assembly is weighted toward the wealthy: optimates do well
  // The nobility closed ranks against new men at the top: the consulship was the nobles' preserve.
  if (office === 'consul' || office === 'censor') {
    const prestige = s.families[p.familyId].prestige;
    const noble = prestige >= 50;
    if (noble) parts.push(['Nobilitas (consular ancestors)', 6]);
    else if (prestige < 25) parts.push(['Novus homo — the nobles close ranks', -8]);
  }
  if (def.assembly === 'centuriate') {
    const fb = p.faction === 'optimates' ? 6 : p.faction === 'moderates' ? 3 : 0;
    parts.push([emperorNames(s, office) ? 'The word of the old houses at court' : senateChooses(s) ? 'Favour of the old houses' : 'Favour of the wealthy centuries', fb]);
  } else if (def.assembly === 'plebeian' || def.assembly === 'tribal') {
    const fb = p.faction === 'populares' ? 5 : p.faction === 'moderates' ? 2 : 0;
    parts.push([senateChooses(s) ? 'Favour of the lesser senators' : 'Favour of the tribes', fb]);
  }
  if (isPlayer) {
    const c = s.player.candidacy;
    const clientWeight = secret ? 0.04 : 0.08;
    parts.push(['Clients', Math.round(Math.min(16, Math.sqrt(s.player.clients) * clientWeight * 15))]);
    // a crown won in war, and a great patron's name (engine/prodigy.ts)
    if (s.flags[`crown_${p.id}`]) parts.push(['Your crown won in war', 4]);
    const patron = s.sflags.prodigyPatron ? s.people[s.sflags.prodigyPatron] : undefined;
    if (patron?.alive && patron.opinion > 0) parts.push([`Your patron ${shortName(patron)}`, 5]);
    // greatness (engine/greatness.ts): the pact's votes, the boni's enmity
    const partners = (s.sflags.pact ?? '').split(',').map((id) => s.people[id]).filter((q): q is Person => !!q?.alive);
    if (partners.length && !s.sflags.pactWith) parts.push([`Your pact with ${partners.map(shortName).join(' and ')}`, 8]);
    if ((s.flags.boniUntil ?? -9999) >= s.year) parts.push(['The boni combine against you', -5]);
    // pupils you taught the Forum (engine/elder.ts), now senators
    const pupils = Object.keys(s.flags).filter((k) => k.startsWith('pupil_')).map((k) => s.people[k.slice(6)]).filter((q) => q?.alive && q.senator && q.opinion > 0).length;
    if (pupils) parts.push(['Your pupils in the Senate', Math.min(3, pupils)]);
    // clients you lent to a kinsman's candidacy (engine/kinAmbitions.ts)
    if ((s.flags.kinClientsUntil ?? -9999) >= s.year) parts.push(['Your clients are canvassing for your kinsman', -5]);
    // favours called in from the small men who owe you (engine/favours.ts)
    if (s.flags.favourVotesYear === pollYear(s) && s.flags.favourVotes) parts.push(['Friends who owed you', s.flags.favourVotes]);
    // a sworn friend in the same race (engine/friendRace.ts): a joint canvass, or he stood aside
    if (c && s.flags.friendVotesYear === c.year && s.flags.friendVotes) parts.push([s.sflags.friendVotesWhy ?? 'A friend in the race', s.flags.friendVotes]);
    // men who owed you, called in (engine/officia.ts)
    if (c && s.flags.beneficiumVotesYear === c.year && s.flags.beneficiumVotes) parts.push(['Men who owed you canvass for you', s.flags.beneficiumVotes]);
    if (c && s.flags.dreamVotesYear === c.year && s.flags.dreamVotes) parts.push(['A dream you chose to believe', s.flags.dreamVotes]);
    if (c && s.flags.morbusVotesYear === c.year && s.flags.morbusVotes) parts.push(['The falling sickness on the Campus', s.flags.morbusVotes]);
    if (c && s.flags.honosVotesYear === c.year && s.flags.honosVotes) parts.push(['Your year in office, remembered', s.flags.honosVotes]); // (engine/honos.ts, R716)
    if (c && s.flags.promiseVotesYear === c.year && s.flags.promiseVotes) parts.push(['Promises on the canvass', s.flags.promiseVotes]);
    if (c && s.flags.handVotesYear === c.year && s.flags.handVotes) parts.push(['The farmer\'s hands', s.flags.handVotes]);
    if (c && s.flags.dayVotesYear === c.year && s.flags.dayVotes) parts.push(['Those who came to the Campus on the day', s.flags.dayVotes]);
    if (c && s.flags.escortVotesYear === c.year && s.flags.escortVotes) parts.push(['Your escort to the Forum', s.flags.escortVotes]);
    if (c && s.flags.wallVotesYear === c.year && s.flags.wallVotes) parts.push(['Notices on the walls', s.flags.wallVotes]);
    if (c && s.flags.sodalVotesYear === c.year && s.flags.sodalVotes) parts.push([senateChooses(s) ? 'Your club\'s friends' : 'A club in the tribes', s.flags.sodalVotes]);
    if (c && s.flags.lisVotesYear === c.year && s.flags.lisVotes) parts.push(['The old quarrel of your first years', s.flags.lisVotes]); // engine/lis.ts
    if (c && s.flags.promisesBroken) parts.push(['Promises you broke before', -2 * s.flags.promisesBroken]);
    const run = Math.round(sideEdge(s, 'vote')); if (run) parts.push(['What you learnt on the side', run]); // (engine/parergon.ts, R898)
    const firm = firmVotes(s); if (firm) parts.push(['The people who live by your firms', firm]); // (engine/societas.ts, R899)
    const ius = iusLiberorumPart(s); if (ius) parts.push(ius);
    const trib = tribusPart(s); if (trib) parts.push(trib);
    parts.push(...patriaParts(s)); // his own town, and what Rome says of it (engine/origo.ts, R870)
    const dyn = dynastPart(s); if (dyn) parts.push(dyn);
    const rdyn = rivalDynastPart(s); if (rdyn) parts.push(rdyn);
    const fol = followingPart(s); if (fol) parts.push(fol);
    // sworn friends canvass for you (engine/bonds.ts)
    const amici = (s.player.bonds ?? []).filter((b) => b.kind === 'amicitia' && b.broken === undefined && s.people[b.pid]?.alive && s.people[b.pid].opinion >= 10 && b.pid !== s.sflags.ranAgainst).length;
    if (amici) parts.push(['Your sworn friends canvass for you', Math.min(4, amici * 2)]);
    // the slave who whispers every voter's name (engine/household.ts); a disloyal one is paid to forget them
    const nom = (s.player.household ?? []).filter((x) => x.role === 'nomenclator').sort((a, b) => b.skill - a.skill)[0];
    if (nom) parts.push(nom.loyalty < 30 ? [`${nom.name}, your nomenclator, was paid to forget names`, -3] : [`${nom.name}, your nomenclator, knows every voter`, Math.ceil(nom.skill / 3)]);
    if (c) {
      // for the consulship (and, less so, the praetorship) every great house canvasses and buys: your effort counts for less
      const crowd = crowding(office);
      parts.push(['Canvassing', canvassed(c.effort, crowd)]);
      if (c.omen) parts.push(['The omen of the first vote', c.omen]);
      if (c.spent > 0) parts.push(['Largesse', Math.round(Math.min(14, Math.sqrt(c.spent / 500)) * crowd)]);
      // the first great names matter most: each further endorsement adds less (4, 7, 9, 11, 12... at most 16)
      if (c.endorsements.length) parts.push(['Endorsements', Math.round(Math.min(16, 6.9 * Math.sqrt(c.endorsements.length) - 2.9))]);
    }
    const st = s.player.standing;
    const favoured = Math.max(st.optimates, st.moderates, st.populares);
    if (favoured > 20) parts.push(['Faction support', Math.round(favoured / 10)]);
    const debtors = debtorSenators(s);
    if (debtors >= 5 && def.assembly === 'centuriate') parts.push(['Debtors among the knights and senators', Math.min(8, Math.round(debtors / 6))]);
    const allies = alliedFamilies(s);
    if (allies.length) parts.push([`Allied houses canvass for you (${allies.map((f) => f.nomen).join(', ')})`, Math.round(Math.min(5, allies.reduce((a, f) => a + Math.sqrt(Math.max(0, f.prestige)) * 0.5, 0)))]);
    const patronOf = Object.values(s.provinces ?? {}).filter((x) => x.patron).length;
    if (patronOf) parts.push([`Your provincial clients (${patronOf} province${patronOf > 1 ? 's' : ''})`, Math.min(6, patronOf * 2)]);
    if (s.sflags.leaderOf) parts.push([`Leader of the ${factionName(s, s.sflags.leaderOf as Faction)}`, 3]);
    const decs = s.player.decorations?.length ?? 0;
    if (decs) parts.push([`Decorations for valour (${decs})`, Math.min(8, decs * 2)]);
    const father = s.sflags.heirInherited ? undefined : heirsElder(s);
    const boyhood = (s.player.friends ?? []).filter((id) => s.people[id]?.alive && !s.people[id].exiled);
    if (boyhood.length) parts.push([`Your boyhood friends canvass for you (${boyhood.length})`, Math.min(4, boyhood.length)]);
    if (father?.alive && !father.exiled) parts.push([`Your ${relationLabel(s, father)}, ${father.praenomen} ${father.nomen}, canvasses for you`, father.opinion >= 20 ? 6 : 2]);
    for (const pr of electionReligion(s)) parts.push(pr);
    for (const pr of decisionElectionParts(s, office)) parts.push(pr);
    for (const pr of kinElectionParts(s)) parts.push(pr);
    if (s.flags.veteran) parts.push(['Your old comrades of the legion canvass the centuries', def.assembly === 'centuriate' ? 5 : 3]);
    const games = s.flags.gamesYear !== undefined && s.year - s.flags.gamesYear <= 6 ? Math.round(Math.min(10, s.flags.gamesScale ?? 0)) : 0;
    if (games > 0 && office !== 'aedile') parts.push(['The people remember your games', games]);
    if (s.flags.rivalOpposed === s.year && s.sflags.nemesis) parts.push([`The ${s.families[s.sflags.nemesis]?.nomen ?? 'rival'} back your opponent`, -6]);
    const losses = (s.flags[`repulsaYear_${office}`] ?? -9999) >= s.year - 8 ? s.flags[`repulsa_${office}`] ?? 0 : 0;
    if (losses > 0) parts.push([`Past defeats (repulsa ×${losses})`, -Math.min(15, losses * 5)]);
    if (s.difficulty === 'easy') parts.push(['Fortuna (easy)', 6]);
    if (s.difficulty === 'hard') parts.push(['Fortuna (hard)', -4]);
  } else {
    // NPCs canvass too
    const fam = s.families[p.familyId];
    parts.push(['Canvassing', Math.round(8 + p.ambition * 10 + (office === 'consul' || office === 'censor' ? 4 : 0))]);
    parts.push(['Family clients', Math.round(Math.min(16, Math.sqrt(Math.max(0, fam.prestige)) * 1.6 + fam.wealth / 300_000))]);
    // the praetorship opens the road to the consulship: its candidates spent and borrowed to win it
    if (office === 'praetor') parts.push(['Largesse and friends', Math.round(7 + p.ambition * 10)]);
    const rp = rivalPush(s, p);
    if (rp) parts.push(['His campaign against you', rp]);
    const rc = rivalCanvass(s, p, office);
    if (rc) parts.push([`Two years of canvassing by his house, against you`, rc]);
    if (hisFate(s, p, office, pollYear(s))) parts.push([`${figureOf(p)!.cognomen ?? p.nomen}'s fame: his name is on every lip`, 15]);
  }
  // Under the principate the Princeps' word outweighs the assembly's.
  if (imperialNames(s) && s.princepsId && s.princepsId !== p.id && office !== 'military_tribune') {
    const pr = s.people[s.princepsId];
    if (s.sflags[`commend_${office}`] === p.id && s.flags.commendYear === s.year) parts.push(['Commended by the Princeps', 20]);
    else if (isPlayer && pr?.alive) {
      const v = Math.max(-15, Math.min(12, Math.round(pr.opinion / 5)));
      if (v) parts.push([`The Princeps' ${v > 0 ? 'favour' : 'displeasure'}`, v]);
      if (s.flags.amicus && s.sflags.amicusOf === pr.id) parts.push(['Friend of the Princeps', 5]);
    }
  }
  // what was won from one part of the voters to the next, when the canvass is played (engine/comitia.ts, R722)
  const went = petitioPart(s, p, PARTS, isPlayer ? 18 - canvassed(s.player.candidacy?.effort ?? 0, 1) : 0);
  if (went) parts.push([isPlayer ? 'Where you have gone round, and with whom' : 'Where he has gone round', went]);
  const total = parts.reduce((a, [, v]) => a + v, 0);
  return { total, parts };
}

const NOISE = 7;

/** Famous men of this game (seated only at the start, so cached per game). */
const fameIdx = new WeakMap<object, { gen: string; ids: string[] }>();
function eligibleFame(s: GameState): Person[] {
  // (flags.figGen moves on when a later era's famous men are seated: see seatLaterFigures)
  const gen = `${thisMove()}:${s.flags.figGen ?? 0}`;
  let hit = fameIdx.get(s.people);
  if (!hit || hit.gen !== gen) { hit = { gen, ids: Object.values(s.people).filter((p) => p.hist).map((p) => p.id) }; fameIdx.set(s.people, hit); }
  const ids = hit.ids;
  return ids.map((id) => s.people[id]).filter(Boolean);
}

/** The man he has been told is against him is on the ballot, and in the projection of it, whoever else is left out (R906). */
function foeFirst(s: GameState, men: Person[], office: string, year: number): void {
  const c = s.player.candidacy; if (c?.office !== office || c.year !== year) return;
  const id = c.rival && !c.rival.withdrawn ? c.rival.id : c.face, at = men.findIndex((p) => p.id === id);
  if (at > 0) men.unshift(...men.splice(at, 1));
}
export function npcCandidates(s: GameState, office: string, year: number, opts: { fill?: boolean } = {}): Person[] {
  const seats = seatsFor(s, office, addYears(year, 1));
  const fastiNext = new Set(fastiMen(s, addYears(year, 1)).map((p) => p.id));
  const other = magElse(s, office, addYears(year, 1));
  const exiles = exilesNow(s);
  let eligible = stillLife(() => Object.values(s.people).filter(
    (p) => p.id !== s.playerId && !s.families[p.familyId].isPlayer && !clericHouse(s.families[p.familyId]) && p.gender === 'm' && p.alive && !rivalWithdrawn(s, p.id) && eligibility(s, p, office, year).ok
      && !(fastiNext.has(p.id) && office !== 'consul') && !other.has(p.id) && !fastiLater(s, p, office, year) && !namesake(s, p, year, exiles),
  ));
  // ambition-weighted selection; ensure competition
  const wanted = Math.max(seats + (seats <= 2 ? 4 : 2), Math.round(seats * 1.5));
  // the consul takes no name for a young man's office from any man past LAST_AGE, you or another, while there are younger
  // men to stand (R542: quaestors of sixty and more). The first year's offices are as the world was made (youngerMen, below).
  if (YOUNG_OFFICES.includes(office) && s.stats.monthsPlayed > 0) {
    const younger = eligible.filter((p) => ageInYear(p, addYears(year, 1)) <= LAST_AGE);
    if (younger.length >= wanted || openToNew(s, office)) eligible = younger;
  }
  // the same order the projected field uses (projectRace), so the men in the projection are the men on the ballot
  eligible.sort((a, b) => b.ambition * 2 + b.dignitas / 300 - (a.ambition * 2 + a.dignitas / 300));
  foeFirst(s, eligible, office, year);
  // Men whom history gave this office stand for it in that year, by dispensation if need be (Scipio was
  // consul at 31 without the praetorship; Marius held it five years running). They wait for it otherwise.
  const out: Person[] = [...eligibleFame(s), ...(office === 'consul' ? fastiMen(s, addYears(year, 1)).filter((p) => !p.hist) : office === 'censor' ? censorsOf(s, year).filter((p) => !p.hist) : magMen(s, office, addYears(year, 1)).filter((p) => !p.hist))].filter(
    (p) => p.alive && !p.exiled && p.id !== s.playerId && !s.families[p.familyId].isPlayer && !inArms(s, p) && histSeat(s, p, office, year)
      && !rivalWithdrawn(s, p.id) && !(office === 'tribune_plebs' && s.families[p.familyId].patrician) && !(office === 'censor' && !censorElectionYear(s, year)),
  );
  const electedAlready = new Set(Object.values(s.electedNext ?? {}).flat());
  for (const p of out.splice(0)) if (!electedAlready.has(p.id)) out.push(p);
  for (const p of eligible) {
    if (out.includes(p)) continue;
    if (electedAlready.has(p.id)) continue; // one office a year
    if (p.hist) continue; // famous men stand only for the offices history gave them (their fate, above)
    if (office === 'military_tribune' && p.offices.some((o) => o.office !== 'military_tribune')) continue; // a junior post
    if (opts.fill && (p.currentOffice || p.hist || p.id === s.sflags.pretender)) continue; // the opening year: famous men are where history put them
    if (fateOf(s, figureOf(p)).some(([o, y]) => o === office && y > year)) continue;
    if (out.length >= wanted) break;
    out.push(p);
  }
  // New men from the equestrian families of Italy fill out thin fields.
  // Men who stood before and lost come back first; only then do new names appear (so the register does not swell).
  // (they are drawn at random from men of a new man's standing, so a padded field is as strong as a fresh one would be)
  const spare = shuffle(s, eligible.filter((p) => !p.hist && !out.includes(p) && !electedAlready.has(p.id)
    && !(office === 'military_tribune' && p.offices.some((o) => o.office !== 'military_tribune'))
    && !s.families[p.familyId].patrician && (office !== 'praetor' || (p.dignitas >= 100 && p.dignitas <= 320))));
  const another = () => spare.shift() ?? newManCandidate(s, office);
  while (out.length < wanted && openToNew(s, office)) out.push(another());
  // The praetorship was always crowded: ex-quaestors from the municipal families of Italy stand for it too.
  if (office === 'praetor') { const crowd = Math.round(seats * 1.9); while (out.length < crowd) out.push(another()); }
  return out;
}

function newManCandidate(s: GameState, office: string): Person {
  const fams = Object.values(s.families).filter((f) => !f.isPlayer && !f.patrician && !oneManHouse(f));
  const fam = pick(s, fams);
  const a = ladder(s).ages[office] + randInt(s, 0, 4);
  const p = makePerson(s, {
    // a cadet of the house, without a surname it did not yet (or no longer) bear, in the years of his first offices too (data/contemporaries.ts HOUSE_YEARS)
    familyId: fam.id, gender: 'm', birthYear: addYears(s.year, -a), nomen: fam.nomen, cognomen: houseNameOk(fam.nomen, fam.cognomen, addYears(s.year, 1)) && houseNameOk(fam.nomen, fam.cognomen, addYears(s.year, -10)) ? fam.cognomen : undefined,
    faction: chance(s, 0.7) ? fam.faction : pick(s, ['optimates', 'moderates', 'populares'] as const),
  });
  if (scholarHouse(p) || loneSurname(p)) delete p.cognomen;
  p.opinion = fam.relation;
  // in an age when men stood for office at twenty his first post was a year or two before, and not at eleven (R836)
  const last = addYears(s.year, -1), held = (year: number, least: number): number => Math.min(last, Math.max(year, addYears(p.birthYear, least)));
  if (office !== 'military_tribune' && chance(s, 0.7)) {
    p.offices.push({ office: 'military_tribune', year: held(addYears(s.year, -randInt(s, 4, 9)), 17) });
    p.dignitas += 8;
  }
  if (office === 'praetor') {
    // a municipal grandee: rich, ambitious, with a great house behind him
    const q = randInt(s, 6, 10), l = ladder(s);
    p.offices.push({ office: 'quaestor', year: held(addYears(s.year, l.ages.praetor < 39 ? -Math.max(2, q - 4) : -q), 18) });
    if (l.plebeianAlso?.praetor) p.offices.push({ office: 'tribune_plebs', year: held(addYears(s.year, l.ages.praetor < 39 ? -Math.max(1, q - 6) : -4), 19) });
    p.dignitas += 80 + randInt(s, 0, 160);
    p.ambition = Math.max(p.ambition, 0.6 + rand(s) * 0.4);
  }
  return p;
}

/** How far apart such men stand (measured on real votes: a spread of about 8 round the middle man, who polls a little under the pattern below). */
const NEW_MAN_SPREAD = [0, 9, -9, 4, -4];
/** The expected strengths of new men standing for a first office (see newManCandidate), one for each house whose cadet might stand. */
function newManScores(s: GameState, office: string): number[] {
  const fams = Object.values(s.families).filter((f) => !f.isPlayer && !f.patrician && !clericHouse(f));
  return fams.length ? fams.map((fam, i) => candidateScore(s, {
    id: '_newman', praenomen: 'Gaius', nomen: fam.nomen, gender: 'm', birthYear: addYears(s.year, -(ladder(s).ages[office] + 2)), birthMonth: 0, familyId: fam.id, alive: true,
    stats: { oratory: 5, martial: 5, intrigue: 5, stewardship: 5, learning: 5 }, traits: [], faction: fam.faction, dignitas: office !== 'military_tribune' && i % 10 < 7 ? 8 : 0, ambition: 0.5,
    offices: office !== 'military_tribune' && i % 10 < 7 ? [{ office: 'military_tribune', year: addYears(s.year, -6) }] : [], childrenIds: [], opinion: fam.relation, health: 80, senator: false,
  } as unknown as Person, office).total + NEW_MAN_SPREAD[i % 5] - (office === 'quaestor' ? 5 : 1)) : [40];
}

/** The expected strength of a municipal ex-quaestor standing for praetor (see newManCandidate), without creating one. */
function municipalScore(s: GameState): number {
  const fams = Object.values(s.families).filter((f) => !f.isPlayer && !f.patrician && !oneManHouse(f));
  if (!fams.length) return 90;
  const fam = [...fams].sort((a, b) => a.prestige - b.prestige)[Math.floor(fams.length / 2)];
  const typical = {
    id: '_municipal', praenomen: 'Gaius', nomen: fam.nomen, gender: 'm', birthYear: addYears(s.year, -(ladder(s).ages.praetor + 2)), birthMonth: 0, familyId: fam.id, alive: true,
    stats: { oratory: 8, martial: 8, intrigue: 8, stewardship: 8, learning: 8 }, traits: [], faction: fam.faction, dignitas: 165, ambition: 0.8,
    offices: [{ office: 'quaestor', year: addYears(s.year, -8) }], childrenIds: [], opinion: 0, health: 80, senator: true,
  } as unknown as Person;
  return candidateScore(s, typical, 'praetor').total;
}

/** Projected standing of the player in the race (used for the "poll" UI). Deterministic-ish: no RNG used. */
export function projectRace(s: GameState, office: string): { name: string; score: number; isPlayer: boolean; id: string }[] {
  const year = pollYear(s);
  // derive a stable list without consuming RNG: top eligible by ambition*dignitas
  const seats = seatsFor(s, office);
  const wanted = Math.max(seats + (seats <= 2 ? 4 : 2), Math.round(seats * 1.5));
  // the same men npcCandidates would field: famous men only for their fated offices, no ex-magistrates as military tribunes
  const fame = [...eligibleFame(s), ...(office === 'consul' ? fastiMen(s, addYears(year, 1)).filter((p) => !p.hist) : office === 'censor' ? censorsOf(s, year).filter((p) => !p.hist) : magMen(s, office, addYears(year, 1)).filter((p) => !p.hist))]
    .filter((p) => p.alive && !p.exiled && p.id !== s.playerId && !rivalWithdrawn(s, p.id) && !s.families[p.familyId].isPlayer && !inArms(s, p) && histSeat(s, p, office, year));
  const fastiNext = new Set(fastiMen(s, addYears(year, 1)).map((p) => p.id));
  const other = magElse(s, office, addYears(year, 1));
  const exiles = exilesNow(s);
  let eligible = stillLife(() => Object.values(s.people)
      .filter((p) => p.id !== s.playerId && !s.families[p.familyId].isPlayer && !clericHouse(s.families[p.familyId]) && p.gender === 'm' && p.alive && !p.hist && !fame.includes(p) && !rivalWithdrawn(s, p.id)
        && !(office === 'military_tribune' && p.offices.some((o) => o.office !== 'military_tribune')) && eligibility(s, p, office, year).ok
        && !(fastiNext.has(p.id) && office !== 'consul') && !other.has(p.id) && !fastiLater(s, p, office, year) && !namesake(s, p, year, exiles)))
      .sort((a, b) => b.ambition * 2 + b.dignitas / 300 - (a.ambition * 2 + a.dignitas / 300));
  // nor any man too old for a young man's office (npcCandidates), while there are younger men to stand
  const anyNewMan = openToNew(s, office);
  if (YOUNG_OFFICES.includes(office)) {
    const younger = eligible.filter((p) => ageInYear(p, addYears(year, 1)) <= LAST_AGE);
    if (younger.length >= wanted || anyNewMan) eligible = younger;
  }
  foeFirst(s, eligible, office, year);
  const ids = [...fame, ...eligible].slice(0, wanted).map((p) => p.id);
  const rows = ids.map((id) => {
    const p = s.people[id];
    return { id, name: shortName(p), score: candidateScore(s, p, office).total, isPlayer: false };
  });
  // new men from the equestrian families of Italy fill a thin field for the first offices (see npcCandidates): without them
  // the forecast called a crowded vote certain
  if (anyNewMan && rows.length < wanted) {
    const est = newManScores(s, office);
    for (let i = 0; rows.length < wanted; i++) rows.push({ id: `newman_${i}`, name: 'A new man from the towns of Italy', score: est[i % est.length], isPlayer: false });
  }
  // the praetorship draws ex-quaestors from Italy whom nobody in Rome yet knows (see npcCandidates)
  if (office === 'praetor') {
    const crowd = Math.round(seats * 1.9);
    const est = municipalScore(s);
    for (let i = 0; rows.length < crowd; i++) rows.push({ id: `municipal_${i}`, name: 'An ex-quaestor from the towns of Italy', score: est, isPlayer: false });
  }
  const pc = player(s);
  rows.push({ id: pc.id, name: shortName(pc), score: candidateScore(s, pc, office).total, isPlayer: true });
  rows.sort((a, b) => b.score - a.score);
  return rows;
}

/** Probability estimate that the player wins, via quick deterministic Monte Carlo using a local PRNG. */
/** Score a full campaign adds (steady canvassing and two or three endorsements) for someone who has not yet declared.
 *  For the consulship every great house campaigns, so your canvassing counts for less. */
export const CAMPAIGN_ESTIMATE = 20;
export const campaignEstimate = (office: string) => (office === 'consul' ? 24 : CAMPAIGN_ESTIMATE);

/** Win chance if the player also runs a full campaign: used before declaring. */
export function projectedWinChance(s: GameState, office: string): number {
  return winChance(s, office, s.player.candidacy?.office === office ? 0 : campaignEstimate(office));
}

export function winChance(s: GameState, office: string, extra = 0): number {
  const rows = projectRace(s, office);
  const me = rows.find((r) => r.isPlayer)!;
  return placeChance(me.score + extra, rows.filter((r) => !r.isPlayer).map((r) => r.score), seatsFor(s, office));
}

/** Why a chance is poor (R854): the man who would take the last seat, and the two things in which he is furthest ahead. */
export function whyBehind(s: GameState, office: string): string {
  const rows = projectRace(s, office).filter((r) => !r.isPlayer).sort((a, b) => b.score - a.score), at = Math.min(seatsFor(s, office), rows.length) - 1, last = rows[at];
  // a man from the towns, whom the game does not name, may hold the last seat: then the nearest man with a name is measured
  const p = rows.slice(Math.max(0, at)).concat(rows).map((r) => s.people[r.id]).find(Boolean);
  if (!last || !p) return '';
  const mine = candidateScore(s, player(s), office), his = new Map(candidateScore(s, p, office).parts), own = new Map(mine.parts);
  // his clients and yours stand under two names; what a canvass brings is told by the chance after a full campaign
  own.set('Family clients', own.get('Clients') ?? 0); own.delete('Clients'); for (const k of ['Canvassing', 'Largesse and friends']) his.delete(k);
  if (last.score <= mine.total) return '';
  const gaps = [...new Set([...his.keys(), ...own.keys()])].map((k): [string, number, number] => [k, own.get(k) ?? 0, his.get(k) ?? 0]).filter(([, a, b]) => b - a >= 3).sort((x, y) => (y[2] - y[1]) - (x[2] - x[1])).slice(0, 2);
  return `The last seat would go to ${s.people[last.id] ? shortName(p) : last.name.replace(/^An? /, (x) => x.toLowerCase())}: strength ${last.score}, and yours is ${mine.total}, or about ${mine.total + campaignEstimate(office)} after a full campaign.${gaps.length ? ` ${s.people[last.id] ? 'You are furthest behind' : `Beside ${shortName(p)} you are furthest behind`} in ${gaps.map(([k, a, b]) => `${k.replace(/ \(.*\)$/, '').replace(/^[A-Z](?=[a-z])/, (x) => x.toLowerCase())} (${a} against ${b})`).join(' and ')}.` : ''}`;
}

/** The same chance for a man of another house standing this year, with `extra` added to his score (engine/suffragium.ts:
 *  a senator who canvasses for him). The field is the projected one, without you. */
export function npcWinChance(s: GameState, p: Person, office: string, extra = 0): number {
  const others = projectRace(s, office).filter((r) => !r.isPlayer && r.id !== p.id).map((r) => r.score);
  return placeChance(candidateScore(s, p, office).total + extra, others, seatsFor(s, office));
}

/** the best chance a man can have while others stand against him */
export const SUREST = 0.99;
/** how far from the middle a vote's noise can fall, in units of NOISE */
const SWING = 2 * 1.732;
/** Deterministic Monte Carlo (a local PRNG, no game RNG): how often a score of `mine` places within `seats` of the field. */
function placeChance(mine: number, others: number[], seats: number): number {
  let x = 12345;
  const lrand = () => {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    return x / 0x7fffffff;
  };
  const g = () => (lrand() + lrand() + lrand() + lrand() - 2) * 1.732;
  let wins = 0;
  const N = 400;
  for (let i = 0; i < N; i++) {
    const my = mine + g() * NOISE;
    let better = 0;
    for (const r of others) if (r + g() * NOISE > my) better++;
    if (better < seats) wins++;
  }
  // sure only when the widest swing of the vote could not unseat him; short of that, 400 wins in 400 is still not certain
  const nth = [...others].sort((a, b) => b - a)[seats - 1];
  return nth === undefined || mine - nth > 2 * SWING * NOISE ? 1 : Math.min(wins / N, SUREST);
}

export interface ElectionResult {
  office: string;
  winners: string[];
  ranking: { id: string; score: number }[];
}

export function runElection(s: GameState, office: string, year: number, includePlayer: boolean, fill = false): ElectionResult {
  const seats = seatsFor(s, office, addYears(year, 1));
  const cands = [...new Map(npcCandidates(s, office, year, { fill }).map((p) => [p.id, p])).values()]; // one name, one place in the poll
  if (includePlayer && !cands.some((p) => p.id === s.playerId)) cands.push(player(s));
  const ranking = cands.map((p) => ({ id: p.id, score: candidateScore(s, p, office).total + gauss(s) * NOISE }));
  ranking.sort((a, b) => b.score - a.score);
  // The fasti run true among the other candidates: a man history gave this office takes a seat from an
  // ordinary noble who out-polled him (the player still has to beat him on his own). Round 43.
  for (const r of ranking.slice(seats)) {
    const p = s.people[r.id];
    if (p.id === s.playerId || !histSeat(s, p, office, year)) continue;
    const top = ranking.slice(0, seats);
    const out = [...top].reverse().find((w) => w.id !== s.playerId && !histSeat(s, s.people[w.id], office, year));
    if (!out) continue;
    [r.score, out.score] = [out.score + 0.5, r.score];
    ranking.sort((a, b) => b.score - a.score);
  }
  // read down the poll, passing over a man the college rules bar (collegeBarred); history's men in the top seats are read
  // first, so the gens rule passes over an ordinary noble, not a man of the fasti. A thin field falls back to the top of the poll.
  const fasti = ranking.slice(0, seats).filter((r) => r.id !== s.playerId && histSeat(s, s.people[r.id], office, year));
  const winners: string[] = [];
  for (const r of [...fasti, ...ranking.filter((x) => !fasti.includes(x))]) if (winners.length < seats && !collegeBarred(s, office, year, r.id, winners)) winners.push(r.id);
  for (const r of ranking) if (winners.length < seats && !winners.includes(r.id)) winners.push(r.id);
  return { office, winners, ranking };
}

/** May this man take a seat beside `colleagues` in the poll held in `year`? Two men of one gens never sit together in a
 *  two-man college (consuls, censors): the seat passes to the next man of another family (unless history seated both, as
 *  the two Metelli censors of 102 BC). No man is consul again within ten years (the plebiscite of 342 BC, restated by
 *  Sulla), save the reigning princeps and a man whom history gave that consulship (the fasti record the exceptions:
 *  Marius, Cinna). The player is never passed over. */
export function collegeBarred(s: GameState, office: string, year: number, id: string, colleagues: string[]): boolean {
  const p = s.people[id];
  if (!p || id === s.playerId) return false;
  const fasti = histSeat(s, p, office, year);
  if (seatsFor(s, office) <= 2 && colleagues.some((c) => c !== id && s.people[c]?.nomen === p.nomen && !(fasti && s.people[c] && histSeat(s, s.people[c], office, year)))) return true;
  // no two men of one name and surname among the year's praetors either, history's men and your own house aside (R542)
  if (office === 'praetor' && !fasti && p.cognomen && s.stats.monthsPlayed > 0 && !s.families[p.familyId]?.isPlayer
    && colleagues.some((c) => c !== id && s.people[c]?.nomen === p.nomen && s.people[c]?.cognomen === p.cognomen)) return true;
  if (office !== 'consul' || id === s.princepsId || fasti) return false;
  const last = lastHeld(p, 'consul');
  // under the emperors a second consulship was a rare honour, and the fasti name the men who had it: no man of history is
  // given one the fasti do not know
  if (last !== undefined && imperialNames(s) && (p.hist || isFastiMan(s, p.id))) return true;
  return last !== undefined && yearsBetween(last, addYears(year, 1)) < 10;
}

/** Used at game start: put NPCs in this year's offices without player involvement. */
export function fillMagistratesForYear(s: GameState, year: number): void {
  const prevYear = addYears(year, -1);
  for (const office of ELECTED_OFFICES) {
    if (office === 'military_tribune' && imperialTribunes(s)) continue;
    if (gone(office, year)) { s.magistrates[office] = []; continue; }
    const have = s.magistrates[office] ?? [];
    const seats = seatsFor(s, office, year);
    if (have.length >= seats) continue;
    const res = runElection(s, office, prevYear, false, true);
    const fresh = res.winners.filter((id) => !have.includes(id)).slice(0, seats - have.length);
    if (have.length + fresh.length < seats) {
      // a thin field: anyone eligible who holds no office this year
      const more = runElection(s, office, prevYear, false).winners.filter((id) => !have.includes(id) && !fresh.includes(id) && !s.people[id].currentOffice && id !== s.sflags.pretender);
      fresh.push(...more.slice(0, seats - have.length - fresh.length));
    }
    s.magistrates[office] = [...have, ...fresh];
    for (const id of fresh) {
      const p = s.people[id];
      p.offices.push({ office, year });
      p.currentOffice = office;
      p.dignitas += OFFICES[office].dignitas;
      if (OFFICES[office].senator) p.senator = true;
    }
  }
  if (s.flags.lastCensorElection === undefined) s.flags.lastCensorElection = addYears(year, -2);
}

/** The first year's offices as the world was made went to whoever was hungriest, and half of the military tribunes were sixty. A
 *  greybeard in a young man's office gives his seat to a man of the age for it, where there is one (R901). No dice. */
const PRIME: Record<string, number> = { military_tribune: 34, quaestor: 40, tribune_plebs: 45, aedile: 48, praetor: 56 };
/** Where no house has a man of the age, the greybeard's own son takes the seat: one whom the game had not met. */
function sonOf(s: GameState, f: Person, born: number, year: number): Person | undefined {
  if (yearsBetween(f.birthYear, born) < 19) return undefined;
  let son: Person | undefined;
  aside(s, year + 9000, () => { son = makePerson(s, { familyId: f.familyId, gender: 'm', birthYear: addYears(born, -randInt(s, 0, 3)), nomen: f.nomen, cognomen: f.cognomen, faction: f.faction, fatherId: f.id }); });
  f.childrenIds.push(son!.id); son!.opinion = f.opinion;
  return son;
}
export function youngerMen(s: GameState, year: number): void {
  const prev = addYears(year, -1), exiles = exilesNow(s), soon = new Set(fastiMen(s, addYears(year, 1)).map((p) => p.id));
  const old = (p: Person) => ageInYear(p, year);
  for (const [office, prime] of Object.entries(PRIME)) {
    const seats = s.magistrates[office] ?? [], other = magElse(s, office, year);
    const late = seats.filter((id) => { const p = s.people[id]; return p && !p.hist && !isFastiMan(s, id) && id !== s.playerId && id !== s.sflags.heirFather && !s.families[p.familyId]?.isPlayer && old(p) > prime + 8; });
    if (!late.length) continue;
    const fit = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && !p.hist && !p.currentOffice && p.id !== s.playerId && p.id !== s.sflags.pretender && !s.families[p.familyId]?.isPlayer && !clericHouse(s.families[p.familyId])
      && old(p) <= prime + 8 && !soon.has(p.id) && !other.has(p.id) && (office === 'military_tribune' ? !p.offices.length && old(p) >= 18 : office === 'quaestor' ? !p.senator && old(p) >= 28 : eligibility(s, p, office, prev).ok) && !fastiLater(s, p, office, prev) && !namesake(s, p, prev, exiles))
      .sort((a, b) => b.ambition * 2 + b.dignitas / 300 - (a.ambition * 2 + a.dignitas / 300));
    for (const id of late) {
      const was = s.people[id], p = fit.shift() ?? sonOf(s, was, addYears(year, 4 - prime), year); if (!p) continue;
      was.offices = was.offices.filter((o) => !(o.office === office && o.year === year)); delete was.currentOffice; was.dignitas -= OFFICES[office].dignitas;
      if (was.senator && !was.offices.some((o) => OFFICES[o.office]?.senator)) was.senator = false;
      p.offices.push({ office, year }); p.currentOffice = office; p.dignitas += OFFICES[office].dignitas; if (OFFICES[office].senator) p.senator = true;
      s.magistrates[office] = s.magistrates[office].map((x) => (x === id ? p.id : x));
    }
  }
}

/** The vote you stood in has been held this month already: the count was played out on the day (electionEve.ts holdCount). */
export const polled = (s: GameState): boolean => toPolls(s) === 0 && !s.player.candidacy && s.player.lastElection?.year === s.year && s.player.lastElection.month === s.month && Object.values(s.electedNext ?? {}).some((x) => x.length);

/** Annual elections, held at the end of the election month. Returns log lines. `played`: how the vote the player stood in
 *  came out, when he has watched it (engine/comitia.ts). */
export function holdElections(s: GameState, played?: { winners: string[]; ranking: { id: string; score: number }[] }): void {
  const year = pollYear(s); // the year before the term these elections fill (engine/romanYear.ts)
  const pc = player(s);
  let cand = s.player.candidacy;
  s.electedNext = {};
  // under the emperors the military tribunes are the legates' appointments, not the people's (see the imperial posts)
  const offices = ELECTED_OFFICES.filter((o) => !(o === 'military_tribune' && imperialTribunes(s)) && !gone(o, addYears(year, 1)));
  if (censorElectionYear(s, year)) {
    offices.unshift('censor');
    s.flags.lastCensorElection = year;
  }
  // a candidacy declared in the spring can lapse by the summer (made suffect consul, exiled, sent abroad): it is withdrawn
  if (cand && cand.year === year) {
    const e = eligibility(s, pc, cand.office, year);
    if (!e.ok) {
      log(s, `Your name is struck from the list of candidates for the ${officeship(cand.office)}: ${e.reasons.join(' ')}`, 'bad');
      s.player.candidacy = cand = undefined;
    }
  }
  prepareFasti(s, addYears(year, 1)); // a famous consul seated since January is found now (engine/fasti.ts)
  const day = cand && cand.year === year ? played : undefined;
  if (day && cand) s.electedNext[cand.office] = day.winners; // his own vote has been held: those men stand for nothing else
  for (const office of offices) {
    const playerRuns = !!cand && cand.office === office && cand.year === year;
    const res = playerRuns && day ? { office, winners: [...day.winners], ranking: day.ranking } : runElection(s, office, year, playerRuns);
    if (office === 'consul') res.winners = consulsOut(s, res.winners);
    s.electedNext[office] = res.winners;
    const names = res.winners.map((id) => shortName(s.people[id]));
    const news = office === 'consul' || office === 'censor' ? electionNews(s, office, names, playerRuns) : undefined;
    // a kinsman of yours stands for it, and his result comes next month (engine/kinAmbitions.ts): the names wait for it
    const kin = s.player.kinRun;
    const named = playerRuns && emperorNames(s, office); // one line for one act: the emperors' word is the election
    if (news && !named && !(kin && kin.office === office && kin.year === year)) log(s, news, 'politics');
    if (playerRuns) {
      const won = res.winners.includes(pc.id);
      const place = res.ranking.findIndex((r) => r.id === pc.id) + 1;
      s.player.lastElection = { office, year: s.year, month: s.month, seats: res.winners.length, rows: res.ranking.map((r) => ({ id: r.id, score: Math.round(r.score * 10) / 10 })), ...(cand?.rival && res.ranking.some((r) => r.id === cand!.rival!.id) ? { feared: cand.rival.id } : {}) };
      if (won) {
        s.stats.electionsWon++;
        delete s.flags[`repulsa_${office}`];
        log(s, named ? `VICTORY! ${namedLine(s, res.winners.map((id) => s.people[id]), place, res.ranking.length)}` : `VICTORY! ${senateChooses(s) ? 'The Senate has chosen you' : `The ${OFFICES[office].assembly === 'centuriate' ? 'centuries' : 'tribes'} have spoken`}: you are elected ${OFFICES[office].name} (placed ${place} of ${res.ranking.length}).`, 'good');
        s.pending.push({ eventId: 'election_won', ctx: { office, place, of: res.ranking.length } });
        // endorsing families are pleased
        for (const f of cand!.endorsements) addRelation(s, f, 5);
        // the man who missed the last seat blames you, and his house with him
        const loser = res.ranking.find((r) => !res.winners.includes(r.id)); // the college rules may pass over a man (collegeBarred)
        const lp = loser && s.people[loser.id];
        if (lp && lp.id !== pc.id) {
          addOpinion(lp, -20, `You took his seat as ${OFFICES[office].name.toLowerCase()}`);
          addRelation(s, lp.familyId, office === 'consul' || office === 'censor' ? -12 : -6);
          remember(s, lp.familyId, `you took the last seat as ${OFFICES[office].name.toLowerCase()} from ${shortName(lp)}`, 'election');
        }
        // A defeated rival may drag a big spender into the bribery court
        const exposure = cand!.spent / 150_000 * (lawEnacted(s, 'lex_ambitus') ? 2 : 1);
        if (s.year < 220 && cand!.spent > 15_000 && chance(s, Math.min(0.65, exposure)) && chargeable(s)) s.pending.push({ eventId: 'prosecuted', ctx: { charge: 'ambitus' } });
      } else {
        s.stats.electionsLost++;
        // a repulsa marks a man as a loser; repeated defeats drag on the next campaign
        const recent = (s.flags[`repulsaYear_${office}`] ?? -9999) >= s.year - 8;
        s.flags[`repulsa_${office}`] = (recent ? s.flags[`repulsa_${office}`] ?? 0 : 0) + 1;
        s.flags[`repulsaYear_${office}`] = s.year;
        log(s, named ? `Defeat. ${namedLine(s, res.winners.map((id) => s.people[id]), place, res.ranking.length)}` : `Defeat. You placed ${place} of ${res.ranking.length} in the race for the ${officeship(office)}.`, 'bad');
        const w = res.ranking.filter((r) => res.winners.includes(r.id)).pop(); // the man who took the last seat, the one you nearly beat
        s.pending.push({ eventId: 'election_lost', ctx: { office, place, of: res.ranking.length, winner: w && s.people[w.id] && s.people[w.id].familyId !== s.playerFamilyId ? w.id : '' } });
      }
    }
  }
  s.player.candidacy = undefined;
}

/** A man who was named and not voted for takes his place among the men elected: the last of them who is no man of history
 *  gives it up, and the college rules hold. False when there is no place to give. */
export function seatPlayer(s: GameState, office: string): boolean {
  const seats = s.electedNext[office];
  if (!seats) return false;
  if (seats.includes(s.playerId)) return true;
  const i = seats.length - 1 - [...seats].reverse().findIndex((id) => !s.people[id]?.hist);
  if (seats.length && i >= seats.length) return false;
  if (seats.length) seats[i] = s.playerId; else seats.push(s.playerId);
  return true;
}

/** Caesar has lost his war (engine/era.ts endCivilWar): the consuls who were to follow him were his officers, named from
 *  his camp (Calenus and Vatinius for 47 BC), and the centuries are called again without them (R601). The player keeps a
 *  seat that he has won. */
export function consulsAfresh(s: GameState): void {
  const was = s.electedNext.consul;
  const his = new Set((s.sflags[`fasti_${addYears(s.year, 1)}`] ?? '').split(','));
  if (!was?.some((id) => id !== s.playerId && his.has(id))) return;
  const keep = was.filter((id) => id === s.playerId || !his.has(id));
  const taken = new Set(Object.values(s.electedNext).flat());
  for (const r of runElection(s, 'consul', s.year, false).ranking) {
    if (keep.length >= was.length) break;
    if (r.id !== s.playerId && !his.has(r.id) && !taken.has(r.id) && !collegeBarred(s, 'consul', s.year, r.id, keep)) keep.push(r.id);
  }
  s.electedNext.consul = keep;
  const gone = was.filter((id) => !keep.includes(id)).map((id) => shortName(s.people[id])), fresh = keep.filter((id) => !was.includes(id)).map((id) => shortName(s.people[id]));
  log(s, `The Senate holds that nobody was elected in Caesar's camp: ${gone.join(' and ')} will not be ${gone.length > 1 ? 'consuls' : 'consul'} next year.${fresh.length ? ` The centuries have voted again, for ${fresh.join(' and ')}.` : ''}`, 'politics');
}

/** Office-holders change: on the first of January, or before 153 BC on the Ides of March (engine/romanYear.ts). */
export function inaugurate(s: GameState): void {
  // clear current offices
  for (const ids of Object.values(s.magistrates)) for (const id of ids) {
    const p = s.people[id];
    // the throne is no year's office: the man on it keeps his title, though he is chief priest too and named among these
    if (p && p.currentOffice && p.currentOffice !== 'pontifex_maximus' && !(p.currentOffice === 'princeps' && s.princepsId === p.id)) p.currentOffice = undefined;
  }
  const throne = s.princepsId ? s.people[s.princepsId] : undefined;
  if (throne?.alive && !throne.currentOffice && throne.offices.some((o) => o.office === 'princeps')) throne.currentOffice = 'princeps'; // lost so in an older save
  const keepPM = s.magistrates.pontifex_maximus;
  const keepCensors = s.magistrates.censor && s.flags.censorUntil !== undefined && s.flags.censorUntil >= s.year ? s.magistrates.censor : undefined;
  s.magistrates = {};
  if (keepPM?.some((id) => s.people[id]?.alive)) s.magistrates.pontifex_maximus = keepPM.filter((id) => s.people[id]?.alive);
  else if (s.year >= -12 && s.princepsId && s.people[s.princepsId]?.alive) {
    // from 12 BC the chief priesthood goes with the throne (Augustus, Res Gestae 10); Gratian refused the robe (c. AD 382) and no one wore it after
    const pr = s.people[s.princepsId];
    if (s.year < 382) {
      s.magistrates.pontifex_maximus = [pr.id];
      if (!pr.offices.some((o) => o.office === 'pontifex_maximus')) pr.offices.push({ office: 'pontifex_maximus', year: s.year });
    }
  } else if (s.year < -12 && !heldElsewhere(s) && !s.pending.some((e) => e.eventId === 'pm_race')) { // the race is already open to you (engine/pontifex.ts)
    // the tribes choose a new chief priest from among the senior pontiffs: here, the first consular of the Senate.
    // From 12 BC the robe waits for the next man on the throne (a war for it included); after Gratian, for no one.
    const pm = chiefPriestOf(s) ?? Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.id !== s.playerId && p.offices.some((o) => o.office === 'consul')).sort((a, b) => b.dignitas - a.dignitas)[0];
    if (pm) { s.magistrates.pontifex_maximus = [pm.id]; pm.offices.push({ office: 'pontifex_maximus', year: s.year }); log(s, `The tribes elect ${shortName(pm)} Pontifex Maximus, chief priest of Rome for life.`, 'info'); }
  }
  if (keepCensors && !s.electedNext.censor) {
    s.magistrates.censor = keepCensors;
    for (const id of keepCensors) if (s.people[id]?.alive) s.people[id].currentOffice = 'censor';
  }
  for (const [office, ids] of Object.entries(s.electedNext)) {
    // a man condemned to exile between the election and January forfeits the office
    for (const id of ids) if (s.people[id]?.alive && s.people[id].exiled && id === s.playerId) log(s, `Exiled, you cannot take up the office of ${OFFICES[office].name} to which you were elected.`, 'bad');
    s.magistrates[office] = ids.filter((id) => s.people[id]?.alive && !s.people[id].exiled);
    for (const id of s.magistrates[office]) {
      const p = s.people[id];
      p.currentOffice = office;
      p.offices.push({ office, year: s.year });
      p.dignitas += OFFICES[office].dignitas;
      if (OFFICES[office].senator) p.senator = true;
      s.families[p.familyId].prestige += office === 'consul' ? 6 : office === 'censor' ? 6 : office === 'praetor' ? 2 : 0;
      if (office === 'censor') s.flags.censorUntil = addYears(s.year, 1);
    }
  }
  s.electedNext = {};
  if (marchYear(s.year)) s.flags.seatedYear = s.year;
  fastiInaugurated(s);
  suffectOnRecord(s);
}
