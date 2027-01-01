// The imperial career. Under the Principate the old elections still happen, but a man's career is
// made by appointment: the Princeps hands out salaried posts to senators and knights who please him.
// Two ladders, as in the Empire itself:
// - senators: broad-stripe tribune, curator of a road, legate of a legion, curator of the waters,
//   prefect of the City, plus governorships (imperial provinces at his pleasure, senatorial by lot)
//   and the suffect consulship as a gift;
// - knights: the three officer posts (tres militiae), procurator, and the great prefectures: the fleet,
//   the grain, Egypt and the Praetorian Guard.
// Under both, a third for the man of the street, all of it in Rome: the attendants of the magistrates and of Caesar
// (apparitores: messenger, lictor, clerk, in companies whose places were given or bought; Tacitus, Annals 13.27; CIL VI
// 1877 ff.) and the seven cohorts of the watch (vigiles, from AD 6; Cassius Dio 55.26; Digest 1.15).
// Each post pays a salary, has duties that build merit, and brings crises. Merit decides how the
// Princeps remembers you when the post ends.
import { courtSeat, dutyThen } from './malaTempora';
import { broadStriped } from './station';
import { dictatorCaesar, rulerWords } from './rulerWords';
import { imperialNames } from './factionNames';
import { fieldBar, staffBar, tooOldFor } from './oldAgeState';
import { isCitizen } from './citizenState';
import { isCaptive } from './captiveState';
import type { GameState, StatKey } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { chance, clamp, pick, rand } from './rng';
import { edge, noteFight } from './manus'; // what fighting has taught him (R885)
import { designate, addOpinion, age, hasHeld, log, player, sgn, shortName, stat, STAT_NAMES } from './util';
import { absMonth, underCharge } from './courts';
import { legionWord, legionsFor, giveCommand } from './military';
import { beginCivilWar } from './era';
import { courtGift } from './court';
import { senatorsShut, hisToGive } from './galliae';
import { OFFICES } from '../data/offices';
import { PROVINCES, isRomanIn } from '../data/world';
import { POST_SAID } from '../data/postSaid';
import * as fx from './effects';
import { noteJourney } from './iterVitae';
import { onTrip } from './mercatorState';
import { crossingHint } from './praedones';
import { postedAway } from './exsiliumState';
import { streetMan } from './ownClass';
import { isFreedman } from './libertusState'; // Claudius gave cohorts and cavalry wings to his freedman Felix (Suetonius, Claudius 28), but no legion's tribune was born a slave

type Track = 'senatorial' | 'equestrian' | 'humble';
type Kind = 'military' | 'fiscal' | 'city' | 'egypt' | 'service';
export interface PostDef {
  id: string; name: string; latin: string; track: Track; kind: Kind; years: number; salary: number; dignitas: number;
  abroad: boolean; desc: string; needs: (s: GameState) => string | null; opinion: number;
}

const held = (s: GameState, id: string) => (s.player.postsHeld ?? []).includes(id);
/** how many terms you have served in a post: the junior posts were not given to the same man again and again */
export const timesHeld = (s: GameState, id: string) => (s.player.postsHeld ?? []).filter((x) => x === id).length;
const senator = (s: GameState) => player(s).senator;
/** a knight's career is for equestrian families, not the sons of senatorial houses (prestige 40+) */
const knight = (s: GameState) => !!s.flags.equestrian && !player(s).senator && s.families[s.playerFamilyId].prestige < 40;
/** Gallienus (c. AD 262) took the legions from senators and gave them to equestrian officers. */
const noSenatorCommands = (s: GameState) => (s.year >= 262 ? 'Since Gallienus, senators no longer command troops: the legions go to equestrian officers.' : null);
/** No senator was called to the House after sixty (Seneca, On the Shortness of Life 20.4: the law enlists no soldier after
 *  fifty and summons no senator after sixty), and nobody sent an old man to a frontier or a road. The posts of the city
 *  that went to old consulars stay open. */
export { LAST_AGE } from './oldAgeState';
const tooOld = (s: GameState) => tooOldFor(s, 'post');
const tooWorn = (s: GameState) => staffBar(s); // and for an officer or a steward abroad, what his body will bear
const minAge = (s: GameState, a: number) => (age(s, player(s)) >= a ? null : `You must be ${a}.`);

export const POSTS: PostDef[] = [
  { id: 'trib_lat', name: 'Broad-Stripe Tribune', latin: 'tribunus laticlavius', track: 'senatorial', kind: 'military', years: 2, salary: 150, dignitas: 6, abroad: true, opinion: -10,
    desc: 'Second in command of a legion at nineteen: a post for the sons of senatorial houses, and for a knight\'s son to whom Caesar grants the broad stripe. The first step of a senator\'s career.',
    needs: (s) => noSenatorCommands(s) ?? (senator(s) ? 'Too senior.' : age(s, player(s)) > 26 ? 'For young men only (under 27).' : knight(s) && !broadStriped(s) ? 'A knight needs Caesar\'s grant of the broad stripe first. Your posts begin with a cohort.' : minAge(s, 18) ?? (s.families[s.playerFamilyId].prestige < 25 && !s.flags.equestrian ? 'Only sons of senatorial or equestrian houses.' : held(s, 'trib_lat') ? 'Already held.' : null)) },
  { id: 'curator_viarum', name: 'Curator of a Great Road', latin: 'curator viae', track: 'senatorial', kind: 'fiscal', years: 2, salary: 400, dignitas: 10, abroad: false, opinion: 0,
    desc: 'Keep the Via Appia or the Flaminia in repair: contracts, milestones and the gratitude of every town along it.',
    // the governors of Italy's regions took over the roads with the rest (R613)
    needs: (s) => (s.year > 311 ? 'The governors of Italy see to the roads now.' : !hasHeld(player(s), 'quaestor') ? 'For former quaestors.' : tooOld(s)) },
  { id: 'leg_legionis', name: 'Legate of a Legion', latin: 'legatus legionis', track: 'senatorial', kind: 'military', years: 3, salary: 900, dignitas: 20, abroad: true, opinion: 15,
    desc: 'Command five thousand legionaries on the frontier, under the governor. A legion that loves its legate is the most dangerous thing in the Empire.',
    needs: (s) => noSenatorCommands(s) ?? tooWorn(s) ?? (hasHeld(player(s), 'consul') ? 'You have been consul: a consular governs a province, and has the legates under him.' : !hasHeld(player(s), 'praetor') && !(hasHeld(player(s), 'quaestor') && age(s, player(s)) >= 30) ? 'For former praetors (or former quaestors over 30).' : null) },
  { id: 'curator_aquarum', name: 'Curator of the Waters', latin: 'curator aquarum', track: 'senatorial', kind: 'city', years: 3, salary: 1000, dignitas: 25, abroad: false, opinion: 20,
    desc: 'Nine aqueducts, seven hundred slaves, and every rich man in Rome tapping the pipes illegally. A consular\'s post.',
    needs: (s) => (!hasHeld(player(s), 'consul') ? 'For former consuls.' : null) },
  // the senator's late ladder (R545d): correctores of the regions of Italy from the 280s (ILS 614, 1210; Aurelius Victor 39.10),
  // a consularis in Campania from the 330s (ILS 1216, 1223), the vicar of the City from the 320s (Theodosian Code 1.2.7, 11.30.9)
  { id: 'corrector', name: 'Corrector of a Region of Italy', latin: 'corrector Italiae', track: 'senatorial', kind: 'fiscal', years: 2, salary: 900, dignitas: 18, abroad: false, opinion: 5,
    desc: 'Italy has governors now, like any province, and calls them correctors to spare its feelings. You hear the cases, see to the taxes, and put right what the town councils have done with their money.',
    needs: (s) => (s.year < 282 ? 'Italy has no governors yet.' : !hasHeld(player(s), 'praetor') ? 'For former praetors.' : tooWorn(s)) },
  { id: 'consularis_campaniae', name: 'Consularis of Campania', latin: 'consularis Campaniae', track: 'senatorial', kind: 'fiscal', years: 2, salary: 1100, dignitas: 22, abroad: false, opinion: 15,
    desc: 'The best government in Italy, with the bay in front of it and half the Senate\'s villas inside it. Your courtesy will be tried more often than your justice.',
    needs: (s) => (s.year < 333 ? 'Campania has a corrector, not a consularis.' : !hasHeld(player(s), 'praetor') ? 'For former praetors.' : tooWorn(s)) },
  { id: 'vicarius_urbis', name: 'Vicar of the City', latin: 'vicarius urbis Romae', track: 'senatorial', kind: 'city', years: 2, salary: 1300, dignitas: 30, abroad: false, opinion: 25,
    desc: 'You stand in for the praetorian prefect over the ten provinces of southern Italy and the islands, and sit in Rome, where the prefect of the City will never forgive you for it.',
    needs: (s) => (s.year < 320 ? 'No vicar sits in Rome yet for a senator to be.' : !held(s, 'corrector') && !held(s, 'consularis_campaniae') && !hasHeld(player(s), 'consul') ? 'After a corrector\'s or a consularis\' government, or a consulship.' : tooWorn(s)) },
  { id: 'praef_urbi', name: 'Prefect of the City', latin: 'praefectus urbi', track: 'senatorial', kind: 'city', years: 5, salary: 1600, dignitas: 50, abroad: false, opinion: 45,
    desc: 'Rome itself: the urban cohorts, the courts of the city, order in the streets while the Princeps is away. The summit of a senator\'s career.',
    needs: (s) => (!hasHeld(player(s), 'consul') ? 'For former consuls.' : minAge(s, 45)) },
  { id: 'praef_coh', name: 'Prefect of a Cohort', latin: 'praefectus cohortis', track: 'equestrian', kind: 'military', years: 2, salary: 300, dignitas: 6, abroad: true, opinion: -10,
    desc: 'The first of the three officer posts of a knight: five hundred auxiliaries on the frontier.',
    needs: (s) => (!knight(s) ? 'For knights (equites) of equestrian families, not senators or their sons.' : held(s, 'trib_lat') ? 'You have worn the broad stripe: a senator\'s road goes on to the quaestorship, and not back to a cohort.' : minAge(s, 20) ?? (held(s, 'praef_coh') ? 'Already held.' : tooWorn(s))) },
  { id: 'trib_ang', name: 'Narrow-Stripe Tribune', latin: 'tribunus angusticlavius', track: 'equestrian', kind: 'military', years: 2, salary: 400, dignitas: 8, abroad: true, opinion: -5,
    desc: 'The second officer post: a staff tribune of a legion, with the cohorts in your charge.',
    needs: (s) => (!knight(s) ? 'For knights.' : isFreedman(s) ? 'You were born a slave: the ring opens the auxiliaries to you, and not the legions.' : !held(s, 'praef_coh') ? 'After the prefecture of a cohort.' : held(s, 'trib_ang') ? 'Already held.' : tooWorn(s)) },
  { id: 'praef_alae', name: 'Prefect of a Cavalry Wing', latin: 'praefectus alae', track: 'equestrian', kind: 'military', years: 2, salary: 600, dignitas: 12, abroad: true, opinion: 0,
    desc: 'The third officer post: five hundred horsemen, the eyes and fist of the army.',
    needs: (s) => (!knight(s) ? 'For knights.' : isFreedman(s) ? (!held(s, 'praef_coh') ? 'After the prefecture of a cohort.' : held(s, 'praef_alae') ? 'Already held.' : tooWorn(s)) : !held(s, 'trib_ang') ? 'After the narrow-stripe tribunate.' : held(s, 'praef_alae') ? 'Already held.' : tooWorn(s)) },
  { id: 'procurator', name: 'Procurator of a Province', latin: 'procurator Augusti', track: 'equestrian', kind: 'fiscal', years: 3, salary: 1100, dignitas: 15, abroad: true, opinion: 5,
    desc: 'The Princeps\' own steward in a province: his taxes, his estates, his mines, and a quiet eye on the governor.',
    needs: (s) => (!knight(s) ? 'For knights.' : !held(s, 'praef_coh') && !s.flags.primipilaris ? 'After an officer post, or as a former first spear.' : tooWorn(s)) },
  { id: 'praef_classis', name: 'Prefect of the Fleet', latin: 'praefectus classis Misenensis', track: 'equestrian', kind: 'military', years: 3, salary: 1500, dignitas: 25, abroad: false, opinion: 20,
    desc: 'The fleet at Misenum: fifty warships, ten thousand sailors, the sea lanes of the grain.',
    needs: (s) => (!knight(s) ? 'For knights.' : !held(s, 'procurator') ? 'After a procuratorship.' : tooWorn(s)) },
  { id: 'praef_annonae', name: 'Prefect of the Grain', latin: 'praefectus annonae', track: 'equestrian', kind: 'city', years: 3, salary: 1800, dignitas: 30, abroad: false, opinion: 25,
    desc: 'Feed a million people. The grain fleets, the warehouses at Ostia, the dole. If bread runs short, the crowd knows your name.',
    needs: (s) => (!knight(s) ? 'For knights.' : !held(s, 'procurator') ? 'After a procuratorship.' : null) },
  { id: 'praef_aegypti', name: 'Prefect of Egypt', latin: 'praefectus Aegypti', track: 'equestrian', kind: 'egypt', years: 3, salary: 2500, dignitas: 45, abroad: true, opinion: 40,
    desc: 'No senator may set foot in Egypt without leave. Its prefect, a knight, rules the richest land on earth like a pharaoh, with two legions and the grain of Rome.',
    needs: (s) => (!knight(s) ? 'For knights.' : !held(s, 'praef_annonae') && !held(s, 'praef_classis') ? 'After the grain or the fleet.' : tooOldFor(s, 'hard')) },
  { id: 'praef_praetorio', name: 'Praetorian Prefect', latin: 'praefectus praetorio', track: 'equestrian', kind: 'city', years: 5, salary: 3000, dignitas: 60, abroad: false, opinion: 55,
    desc: 'Commander of the Guard, the Princeps\' right hand, judge of appeals. The most powerful man in Rome who is not the Princeps, and often the most dangerous.',
    needs: (s) => (!knight(s) ? 'For knights.' : !held(s, 'praef_aegypti') && !held(s, 'praef_annonae') ? 'After Egypt or the grain.' : tooOldFor(s, 'hard')) },
  // ——— the street's own ladder: citizens and free men of Rome with no rank to lose ———
  { id: 'vigil', name: 'Watchman of the Vigiles', latin: 'vigil', track: 'humble', kind: 'service', years: 2, salary: 45, dignitas: 1, abroad: false, opinion: -30,
    desc: 'Buckets, hooks and a lamp, in one of the seven cohorts of the watch: fires by night, and thieves when there are no fires.',
    needs: (s) => (!streetMan(s) ? 'For men of the street.' : s.year < 6 ? 'There is no watch yet.' : minAge(s, 17) ?? (age(s, player(s)) > 45 ? 'For men up to 45: it is ladders and roofs.' : null)) },
  { id: 'viator', name: 'Messenger to the Consuls', latin: 'viator', track: 'humble', kind: 'service', years: 2, salary: 60, dignitas: 2, abroad: false, opinion: -15,
    desc: 'A place in the company of messengers: you carry the consuls\' summons to men who would rather not be found at home.',
    needs: (s) => (!streetMan(s) ? 'For men of the street.' : !isCitizen(s) ? 'For Roman citizens.' : minAge(s, 17) ?? tooOld(s)) },
  { id: 'optio_vigilum', name: 'Under-officer of the Watch', latin: 'optio vigilum', track: 'humble', kind: 'service', years: 3, salary: 90, dignitas: 3, abroad: false, opinion: -10,
    desc: 'Eighty watchmen, their buckets, their quarrels and their roster. The centurion signs what you put in front of him.',
    needs: (s) => (!streetMan(s) ? 'For men of the street.' : !held(s, 'vigil') ? 'After a term as watchman.' : tooOld(s)) },
  { id: 'lictor', name: 'Lictor', latin: 'lictor', track: 'humble', kind: 'service', years: 3, salary: 110, dignitas: 4, abroad: false, opinion: 0,
    desc: 'You walk in front of Caesar and the magistrates with the bundle of rods on your shoulder, and the crowd gets out of the way.',
    needs: (s) => (!streetMan(s) ? 'For men of the street.' : !isCitizen(s) ? 'For Roman citizens.' : !held(s, 'viator') && !held(s, 'optio_vigilum') ? 'After the messengers, or an under-officer\'s place in the watch.' : tooOld(s)) },
  { id: 'scriba_q', name: 'Clerk to the Quaestors', latin: 'scriba quaestorius', track: 'humble', kind: 'service', years: 3, salary: 200, dignitas: 8, abroad: false, opinion: 10,
    desc: 'The best place a man of no family can have in Rome: you keep the Treasury\'s tablets, know every debt and every fine, and some of your company have died knights.',
    needs: (s) => (!streetMan(s) ? 'For men of the street.' : !isCitizen(s) ? 'For Roman citizens.' : !held(s, 'lictor') ? 'After the lictors.' : stat(player(s), 'learning') < 4 ? 'Needs learning 4: you must write a fair hand.' : tooOld(s)) },
];
/** Terms a man may serve in one post: two (a procurator stewards up to four provinces in turn). Without a limit the
 *  Princeps offered the same post again each time it ended, and a man kept one road for forty years. */
const MAX_TERMS: Record<string, number> = { procurator: 4 };
export const maxTerms = (id: string) => MAX_TERMS[id] ?? 2;
for (const p of POSTS) {
  const needs = p.needs;
  p.needs = (s) => (p.abroad && player(s).currentOffice ? 'A magistrate in office does not leave Rome: when your year is over.' : null) ?? needs(s) ?? (timesHeld(s, p.id) >= maxTerms(p.id) ? `You have served ${maxTerms(p.id) === 2 ? 'two terms' : `${maxTerms(p.id)} terms`} in this post already; the Princeps has other men to reward.` : null);
}
/** The post's name in his day: once no senator's son served as a tribune (after Gallienus), nobody spoke of the stripe. */
export const postTitle = (s: GameState, def: PostDef): { name: string; latin: string } => (def.id === 'procurator' && s.year >= 284 ? { name: 'Keeper of the Emperor’s Accounts', latin: 'rationalis' } : def.id === 'trib_ang' && s.year >= 284 ? { name: 'Tribune of a Legion', latin: 'tribunus legionis' } : def);
export const POST_BY_ID: Record<string, PostDef> = Object.fromEntries(POSTS.map((p) => [p.id, p]));

/** Senatorial provinces are governed by proconsuls chosen by lot; the rest belong to the Princeps. */
export const SENATORIAL = new Set(['asia', 'africa', 'macedonia', 'hispania_ulterior', 'gallia_transalpina', 'sicilia', 'cilicia']);
/** What a former praetor may draw. From Diocletian only Greece still has a proconsul besides the two great provinces
 *  (Notitia Dignitatum; the game's Macedonia holds Greece): Sicily, Spain and the rest have governors of the emperor's own (R613). */
const LOT_LAND = (s: GameState) => (s.year >= 284 ? ['macedonia'] : ['macedonia', 'hispania_ulterior', 'gallia_transalpina', 'sicilia', 'cilicia']);
export const provinceKind = (s: GameState, id: string) => (!imperialNames(s) ? 'republican' : SENATORIAL.has(id) ? 'senatorial' : 'imperial');

const reigning = (s: GameState) => (s.era === 'principate' && s.princepsId && s.princepsId !== s.playerId ? s.people[s.princepsId] : undefined);
// a man at his studies abroad is offered no post until the course is done (engine/education.ts, R483)
// nor a man on a season abroad (engine/abroad.ts seasonOn)
// a merchant away with his own cargo is offered no post until he is home (engine/mercator.ts, R493)
const busy = (s: GameState) => !!(s.player.post || s.player.command || s.player.staffPost || s.player.soldier || player(s).exiled || s.sflags.studyAt || onTrip(s) || (s.sflags.seasonAt && s.sflags.seasonWho === s.playerId));
/** Where Caesar sends a new officer this month: a dated great war's province first (data/histwars.ts: Moesia in the
 *  Dacian wars, R479), else a war on any frontier, else one of the quiet frontier armies. Chosen by the month, not
 *  the dice (R509), so that the offer and the petition can name the province, and the sea it lies across, before he
 *  takes the post (engine/praedones.ts crossingHint). Pure. */
export function frontierOf(s: GameState, senatorial = false): string {
  const wars = s.world.wars.filter((w) => PROVINCES[w.province] && !PROVINCES[w.province].theatre && hisToGive(s, w.province) && !(senatorial && senatorsShut(s, w.province)));
  const great = wars.filter((w) => !!w.hist);
  // R491: the Rhine armies too (the game's Gaul holds the Rhine frontier), where the peoples across it come to a post
  const rhine = s.year >= -12 ? ['gallia_transalpina'] : [];
  const list = great.length ? great.map((w) => w.province) : wars.length ? wars.map((w) => w.province)
    : ['pannonia', 'moesia', 'britannia', 'syria', 'hispania_citerior', 'dacia', ...rhine].filter((p) => PROVINCES[p] && isRomanIn(PROVINCES[p], s.year) && hisToGive(s, p));
  // an emperor who holds none of the frontiers (Maxentius, with Italy, Africa and the islands) has one legion of the line left: the Third Augusta, in Africa
  if (!list.length) return hisToGive(s, 'africa') ? 'africa' : 'italia';
  const n = list.length;
  return list[((absMonth(s) % n) + n) % n];
}
/** The province a post sends him to, or undefined for a post in Rome or Italy. Pure. */
export const postProvince = (s: GameState, def: PostDef): string | undefined => (def.abroad ? (def.kind === 'egypt' ? 'aegyptus' : frontierOf(s, def.track === 'senatorial')) : undefined);
/** For an offer or a petition: " in Moesia" where the post lies abroad, else ''. */
function postAt(s: GameState, def: PostDef): string {
  const prov = postProvince(s, def);
  return prov ? ` in ${PROVINCES[prov]?.name ?? prov}` : '';
}
/** ...and what its crossing risks: "; Saxon raiders are out in the Ocean strait: 5% that the crossing falls to them",
 *  or '' by road, at home, or with no raiders out. */
function postSea(s: GameState, def: PostDef): string {
  const prov = postProvince(s, def);
  return prov ? crossingHint(s, prov, 'the crossing') : '';
}

export const careerTrack = (s: GameState): Track => (knight(s) ? 'equestrian' : streetMan(s) ? 'humble' : 'senatorial');
export const postSalary = (s: GameState) => (s.player.post ? POST_BY_ID[s.player.post.id]?.salary ?? 0 : 0);

export function postOdds(s: GameState, def: PostDef): number {
  const pr = reigning(s);
  if (!pr) return 0;
  const pc = player(s);
  return clamp(0.3 + (pr.opinion - def.opinion) / 80 + pc.dignitas / 1500 + (s.flags.amicus ? 0.1 : 0) + stat(pc, def.kind === 'military' ? 'martial' : def.kind === 'fiscal' ? 'stewardship' : 'oratory') * 0.015, 0.05, 0.9);
}

/** In his year of office at Rome: he has work, and Caesar gives him no other. */
const magistracy = (s: GameState): boolean => ['quaestor', 'aedile', 'tribune_plebs', 'praetor', 'consul', 'censor'].includes(player(s).currentOffice ?? '');
/** He handed this post over to a successor inside the last year. */
const HANDED = 12;
const handedOver = (s: GameState, id: string): boolean => s.sflags.postLeft === id && absMonth(s) - (s.flags.postLeftAt ?? -1e6) < HANDED;
/** the posts past the officer grades: a man commanded before he stewarded a province (Pflaum's careers: procurators were rarely under thirty) */
const SENIOR = new Set(['procurator', 'praef_classis', 'praef_annonae', 'praef_aegypti', 'praef_praetorio', 'leg_legionis', 'curator_aquarum', 'praef_urbi']);
export function eligiblePosts(s: GameState): PostDef[] {
  const a = age(s, player(s));
  if (a < 18 || magistracy(s) || designate(s)) return []; // no boy is made an officer of Caesar's, whatever his father held; nor a man in his year of office
  return POSTS.filter((p) => !p.needs(s) && !handedOver(s, p.id) && (a >= 30 || !SENIOR.has(p.id)));
}

export function takePost(s: GameState, id: string): string {
  const def = POST_BY_ID[id];
  const province = postProvince(s, def);
  s.player.post = { id, since: absMonth(s), until: absMonth(s) + def.years * 12, merit: 50, province };
  if (province) noteJourney(s, province, 'post', postTitle(s, def).name); // the map of a life (engine/iterVitae.ts, R463)
  s.player.inRome = !def.abroad; // a post in the city brings home a man who was riding with Caesar when it was given him
  s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(player(s))} was made ${postTitle(s, def).name}${province ? ` in ${PROVINCES[province]?.name ?? province}` : ''}.`);
  log(s, `You are appointed ${postTitle(s, def).name} (${postTitle(s, def).latin})${province ? ` in ${PROVINCES[province]?.name}` : ''}.`, 'good');
  return fx.join(`You are ${postTitle(s, def).name}${province ? ` in ${PROVINCES[province]?.name}` : ''} for ${def.years} years`, fx.dignitas(s, def.dignitas), `Salary ${def.salary.toLocaleString()} denarii a month`);
}

// a friend of Caesar's is given the best post at home that he may hold and that is in this Caesar's gift to such a man (engine/court.ts court_post, R613)
courtGift.best = (s) => { const pr = reigning(s); return pr && !busy(s) ? eligiblePosts(s).filter((p) => !p.abroad && p.track !== 'humble' && pr.opinion >= p.opinion - 10).sort((a, b) => b.salary - a.salary)[0]?.id : undefined; };
courtGift.name = (s, id) => postTitle(s, POST_BY_ID[id]).name;
courtGift.hint = (s, id) => { const d = POST_BY_ID[id]; return `${postTitle(s, d).name} for ${d.years} years: dignitas +${d.dignitas}, salary ${d.salary.toLocaleString()} denarii a month`; };
courtGift.take = takePost;

function endPost(s: GameState, why: 'term' | 'resign' | 'recalled'): string {
  const post = s.player.post!;
  const def = POST_BY_ID[post.id];
  delete s.player.post;
  s.sflags.postLeft = post.id; s.flags.postLeftAt = absMonth(s);
  if (!player(s).exiled && !postedAway(s)) s.player.inRome = true; // a man on a governor's staff stays where he serves
  (s.player.postsHeld ??= []).push(post.id);
  const pr = reigning(s);
  const parts: string[] = [];
  if (why === 'term') {
    const d = Math.round((post.merit - 50) / 4);
    if (pr) addOpinion(pr, d);
    parts.push(`Your merit in the post: ${Math.round(post.merit)}/100`);
    if (pr) parts.push(`${shortName(pr)}'s opinion ${sgn(d)}`);
    if (post.merit >= 70) parts.push(fx.dignitas(s, Math.round(def.dignitas / 2)));
  } else if (why === 'resign') { parts.push(`You lay down your post as ${postTitle(s, def).name}`); if (pr) { addOpinion(pr, -8); parts.push(`${shortName(pr)}'s opinion −8`); } }
  else if (why === 'recalled') parts.push(fx.dignitas(s, -Math.round(def.dignitas / 2)));
  log(s, `Your term as ${postTitle(s, def).name} ends.`, 'event');
  return fx.join(...parts);
}

/** One man, one place (R701b). A post goes to another man when its holder takes a duty that he cannot do beside it: any
 *  post, when he goes to an army, a governor's staff or the ranks; a post abroad, or one of a knight's or a street man's,
 *  when he enters on a magistracy of the Roman people; and a senator's post at Rome only when the magistracy takes him
 *  out of the city (a prefect of the City may be consul as well). Called when the magistrates take office, and each month. */
export function yieldPost(s: GameState): boolean {
  const post = s.player.post, def = post ? POST_BY_ID[post.id] : undefined;
  if (!post || !def) return false;
  const office = magistracy(s) ? OFFICES[player(s).currentOffice!].name : '';
  const away = !!(s.player.staffPost || s.player.soldier);
  if (!away && !(office && (def.abroad || def.track !== 'senatorial'))) return false;
  (s.player.postsHeld ??= []).push(post.id);
  delete s.player.post;
  s.sflags.postLeft = post.id; s.flags.postLeftAt = absMonth(s);
  // its scenes go with it, and so does the parting at the end of a term
  s.pending = s.pending.filter((e) => !/^post_(?!offer$)/.test(e.eventId));
  if (!postedAway(s) && !player(s).exiled) s.player.inRome = true;
  log(s, `You hand over your post as ${postTitle(s, def).name}: ${away ? 'you serve elsewhere now' : `a man cannot do that and be ${office} of the Roman people`}.`, 'event');
  return true;
}

// ————————————————— Monthly —————————————————

export function imperialMonthly(s: GameState): void {
  // a scenario's pretender rises in spring
  // (Constantine crossed the Alps in spring but reached Rome only in October 312)
  if (s.sflags.pretender && s.sflags.pretender === s.princepsId) delete s.sflags.pretender; // he has the throne already
  if (s.sflags.pretender && s.era === 'principate' && s.month >= (s.people[s.sflags.pretender]?.hist === 'constantine' ? 8 : 3) && s.people[s.sflags.pretender]?.alive) {
    const id = s.sflags.pretender;
    delete s.sflags.pretender;
    s.sflags.cwFromPrincipate = '1';
    beginCivilWar(s, id, 'senate');
    return;
  }
  yieldPost(s);
  const pc = player(s);
  const post = s.player.post;
  const pr = reigning(s);
  // a post lapses if no emperor rules any more, if you hold a command instead, or if you are the man who has risen
  // against the emperor who gave it. Caesar holds no post of his own, and nobody keeps one for a prisoner. In a war between two others for the throne its holder stays at his desk.
  if (post && (!imperialNames(s) || s.player.command || s.princepsId === s.playerId || isCaptive(s) || (s.era === 'civil_war' && s.sflags.cwRebel === s.playerId))) {
    (s.player.postsHeld ??= []).push(post.id);
    delete s.player.post;
    if (!postedAway(s) && !player(s).exiled && !isCaptive(s)) s.player.inRome = true;
    log(s, `Your post as ${POST_BY_ID[post.id] ? postTitle(s, POST_BY_ID[post.id]).name : 'an imperial officer'} lapses.`, 'event');
    return;
  }
  if (post) {
    post.merit = clamp(post.merit - 0.6, 0, 100);
    if (absMonth(s) >= post.until) {
      if (!s.pending.some((e) => e.eventId === 'post_ends')) s.pending.push({ eventId: 'post_ends', ctx: { id: post.id, v: endingOf(s) } });
      return;
    }
    if (post.merit < 15 && pr && chance(s, 0.1)) { s.pending.push({ eventId: 'post_recalled', ctx: { id: post.id } }); return; }
    queuePostScene(s, post.id);
    return;
  }
  if (!pr || busy(s) || s.gameOver) return;
  // the Princeps offers a post to a man he likes
  if (pr.opinion >= 0 && chance(s, 0.025 + Math.max(0, pr.opinion) / 2500)) {
    const opts = eligiblePosts(s).filter((p) => pr.opinion >= p.opinion - 10 && !(p.abroad && underCharge(s))).sort((a, b) => b.salary - a.salary);
    if (opts.length && !s.pending.some((e) => e.eventId === 'post_offer')) s.pending.push({ eventId: 'post_offer', ctx: { id: opts[0].id } });
  }
  // January: the lot for the senatorial provinces
  if (s.month === 0 && pc.senator && s.player.inRome && !pc.currentOffice && !underCharge(s)) {
    const lastPr = pc.offices.filter((o) => o.office === 'praetor').map((o) => o.year).pop();
    const lastCos = pc.offices.filter((o) => o.office === 'consul').map((o) => o.year).pop();
    const consular = lastCos !== undefined && s.year - lastCos >= 5;
    const praetorian = lastCos === undefined && lastPr !== undefined && s.year - lastPr >= 3;
    if ((consular || praetorian) && !fieldBar(s) && chance(s, 0.3)) {
      const pool = (consular ? ['asia', 'africa'] : LOT_LAND(s)).filter((p) => PROVINCES[p] && isRomanIn(PROVINCES[p], s.year) && hisToGive(s, p));
      if (pool.length) s.pending.push({ eventId: 'proconsul_lot', ctx: { province: pick(s, pool), consular: consular ? 1 : 0 } });
    }
  }
  // a suffect consulship as a gift
  // (two clear years after the praetorship, and not while he holds another office: never praetor and consul in one year)
  const prYear = pc.offices.filter((o) => o.office === 'praetor').map((o) => o.year).pop();
  if (pc.senator && hasHeld(pc, 'praetor') && prYear !== undefined && s.year - prYear >= 2 && !pc.currentOffice && !hasHeld(pc, 'consul') && age(s, pc) >= 33 && pr.opinion >= 30 && chance(s, 0.015)) s.pending.push({ eventId: 'suffect_offer', ctx: {} });
}

// ————————————————— Events —————————————————

const merit = (s: GameState, d: number) => { const p = s.player.post; if (!p) return ''; const b = p.merit; p.merit = clamp(p.merit + d, 0, 100); const g = Math.round(p.merit - b); return g ? `Merit ${sgn(g)}` : ''; };
const postName = (s: GameState, c: Record<string, unknown>) => { const d = POST_BY_ID[String(c.id)]; return d ? postTitle(s, d).name : 'your post'; };
const provOf = (s: GameState) => (s.player.post?.province ? PROVINCES[s.player.post.province]?.name : s.player.post?.id === 'corrector' ? 'Italy' : s.player.post?.id === 'consularis_campaniae' ? 'Campania' : 'Rome');

/** what a month at each kind of post looks like */
const DUTY: Record<string, string[]> = {
  military: ['You inspect the camp ditches and find them two feet shallow. The centurions dig.', 'A month of route marches, weapons drill and arguments about the grain ration.', 'You ride the forts along the frontier and read the scouts\' reports by lamplight.', 'Deserters are brought in; you sit in judgement under the standards.', 'The granary floor has gone soft. You have it lifted, and find out what the last prefect was selling.', 'A tribune of twenty wants to attack somebody. You give him the latrines to dig, and he digs them very well.', 'Forty remounts arrive, and nine of them can be ridden. You write to the dealer, and then to the dealer\'s cousin on the governor\'s staff.', 'You take the men out for three days in the rain without tents. On the third day they begin to sing.'],
  fiscal: ['You audit the accounts of the imperial estates and find a steward who has been inventive.', 'A month of contracts, receipts and letters to the Palatine about arrears.', 'You ride out to see the mines for yourself. The overseers are not pleased to see you.', 'The tax-collectors\' returns are late again. You send soldiers to remind them.', 'Two villages both say the same olive press is taxed in the other. You go and look at the press.', 'A chest comes in a hundredweight light, with every seal unbroken. You have the seals looked at.', 'The lessees of the pasture want a year\'s grace for the drought. You ride until you find the drought, and it is where they said.', 'You sign four hundred receipts, and read the first two hundred.'],
  city: ['Petitioners from dawn to dusk, and a stack of reports from the watch.', 'You walk the city with your staff and see what the reports leave out.', 'A month of hearings, rosters and complaints from senators who expect favours.', 'A warehouse collapses at the river port; you spend a week on the inquiry.', 'A block in the Subura has been shored up with a mast. You have the people out by nightfall and the landlord in by morning.', 'The bakers say it is the millers, and the millers say it is the barges. You spend a month on the river finding out.', 'Someone has been selling the lead pipes, a length at a time, from the street end inwards.', 'You post the price of bread, and walk back at noon to see whether anyone has looked at it.'],
  // the road curator has his own month: milestones and culverts, not tax returns
  curator_viarum: ['You ride the road from milestone to milestone and note every rut. The contractors will hear of each one.', 'A spring flood carries off a culvert below a hill town; you spend the month on masons and gravel.', 'The landowners along the road owe its upkeep by ancient custom, and every one of them has a reason why not this year.', 'You inspect the posting-stations and find the post horses lent out to the station-master\'s friends.', 'A new bridge is to be built in stone; you read the bids and choose the one that will not fall down.'],
  corrector: ['You hear cases for nine days in a town that has not seen a governor since the spring. Most are about water.', 'Two town councillors have joined the clergy, and their colleagues want to know who will pay their share. You write to ask.', 'You ride from one council house to the next with the tax lists. In each of them the best chairs are empty.', 'The bath-house at a small town has been closed for want of wood, and the money for the wood is in the accounts. You find it, in part.'],
  consularis_campaniae: ['You dine at eleven villas in a month, and in each of them there is a small matter that your host would like to mention.', 'The harbour at Puteoli wants piles, and the city of Puteoli wants Rome to buy them.', 'You hear cases at Capua, under a statue of a man who governed better. He governed when there was money.', 'The wine for the Roman dole goes off in the sun at the wharf, while two offices decide who should have moved it.'],
  vicarius_urbis: ['Appeals from ten provinces, in bundles. The prefect of the City has sent back three that should have gone to him, and kept four that should not.', 'You sit from dawn. The advocates speak to the water clock, and the clerks count their fees by the line.', 'A month of letters to governors who have written to the prefect instead.', 'The emperor\'s rescript comes back on a case from the spring. You find that the man has died, and that his widow has married the other side.'],
  vigil: ['Five nights of false alarms, and one that was not. You go home at dawn smelling of smoke.', 'You carry water up more stairs than you can count, and wake a whole block to look at its braziers.', 'A quiet month. The watch throws dice under the archway and listens.'],
  optio_vigilum: ['You settle the roster, two fights and a missing ladder.', 'You take the men through the hooks and the pump until they can do it in the dark.', 'The centurion wants to know who broke the pump. You tell him it is mended.'],
  viator: ['You carry eleven summonses up eleven hills. Four of the men are at home.', 'You walk to Tibur and back with a letter that turns out to say no.', 'A month on doorsteps. You know every doorkeeper in Rome by name, and what each of them drinks.'],
  lictor: ['You walk in front with the rods on your shoulder, and the street opens.', 'Three processions, two funerals and a day in the sun outside the Senate house.', 'You stand behind a chair for a month and hear a good deal, and look as if you had not.'],
  scriba_q: ['Receipts, fines and contracts. You find a false total in the third tablet you try.', 'You copy the year\'s contracts fair, and find where the last clerk had been generous.', 'The quaestor asks you what the rule is. You show him the place, and he says that is what he thought.'],
  egypt: ['You sail up the Nile to inspect the dykes before the flood.', 'The grain fleet sails for Ostia on time, which is all Rome asks of you.', 'Riots between Greeks and Jews in Alexandria take a week to quiet.', 'You hear petitions in the great hall at Alexandria, in Greek, all day.', 'You open the seals on a village\'s tax rolls. The village moved away nine years ago, and has paid every year since.', 'A crocodile has been put in a rival\'s bath. The petition runs to eleven columns, and you hear all of it.', 'The river rises two fingers short. The priests, the engineers and the grain clerks each bring you a different number, and you send Rome the worst.', 'You go up as far as the statue that sings at dawn. It sings, or something does, and you write nothing about it in the report.'],
};

/** The month's line: the next in the list each time he works at it, so that three in a month are three different ones. */
const dutyLine = (s: GameState, xs: string[]): string => { s.flags.dutyN = (s.flags.dutyN ?? age(s, player(s))) + 1; return xs[s.flags.dutyN % xs.length]; };

// ————————————————— Scenes at a post —————————————————
// Each kind of post has its own troubles, and each trouble its own three answers: a bribe is answered with a
// bribe's choices, a fire with a fire's. Which trouble comes up is rolled when the scene is queued (ctx.sit, plus
// ctx.n for names and places), never one of the last few at the same kind of desk, and scenes come at most
// once in POST_SCENE_GAP months.

/** Months between two scenes at a post (post_military, post_fiscal, post_city, post_egypt). */
export const POST_SCENE_GAP = 12;
const POST_SCENE_CHANCE = 0.08;

type Ctx = Record<string, string | number>;
/** What an answer does: merit at the post, the usual stats, the Princeps' opinion, Rome's grain. */
interface Delta { money?: number; merit?: number; dignitas?: number; popularity?: number; clients?: number; influence?: number; opinion?: number; grain?: number; stress?: number; health?: number }
/** A sure answer (d); a test of a stat (k: win or lose); or a sure gain (d) with a chance (p) of a cost (risk). */
export interface Answer { label: string; d?: Delta; k?: StatKey; win?: Delta; lose?: Delta; p?: number; risk?: Delta; riskText?: string; note?: string }
/** `where`: the provinces it can happen in (every one, unless it says) */
export interface Situation { id: string; title: string; posts?: string[]; where?: (prov: string) => boolean; /** the months it can come in (0 = January); any, without it */ months?: number[]; text: (s: GameState, c: Ctx) => string; answers: [Answer, Answer, Answer] }

const at = <T,>(xs: readonly T[], i: unknown): T => xs[Math.abs(Math.trunc(Number(i) || 0)) % xs.length];
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
/** the emperor's household: the Palatine, until the tetrarchs moved the court about the Empire */
const court = (s: GameState) => (s.year >= 284 ? 'the court' : s.year >= -27 ? 'the Palatine' : reigning(s)?.hist === 'caesar' ? 'the dictator\'s house' : 'the first man\'s house');
const fill = (s: GameState, x: string) => x.replace(/\{court\}/g, court(s));
const prName = (s: GameState) => { const pr = reigning(s); return pr ? shortName(pr) : 'the Princeps'; };

const D_ORDER = ['money', 'merit', 'dignitas', 'popularity', 'clients', 'influence', 'opinion', 'grain', 'stress', 'health'] as const;
const D_NAME: Record<keyof Delta, string> = { money: 'denarii', merit: 'merit', dignitas: 'dignitas', popularity: 'popularity', clients: 'clients', influence: 'influence', opinion: 'the Princeps\' opinion', grain: 'grain in Rome', stress: 'stress', health: 'health' };
/** "+3,000 denarii, merit +8, clients +4": the numbers an answer applies, in the order they are applied */
export function describeDelta(d: Delta): string {
  return D_ORDER.filter((k) => d[k]).map((k) => (k === 'money' ? `${d.money! > 0 ? '+' : '−'}${Math.abs(d.money!).toLocaleString()} denarii` : `${D_NAME[k]} ${sgn(d[k]!)}`)).join(', ');
}
function applyDelta(s: GameState, d: Delta): string {
  const parts: string[] = [];
  if (d.money) parts.push(fx.money(s, d.money));
  if (d.merit) parts.push(merit(s, d.merit));
  if (d.dignitas) parts.push(fx.dignitas(s, d.dignitas));
  if (d.popularity) parts.push(fx.popularity(s, d.popularity));
  if (d.clients) parts.push(fx.clients(s, d.clients));
  if (d.influence) parts.push(fx.influence(s, d.influence));
  const pr = reigning(s);
  if (d.opinion && pr) { addOpinion(pr, d.opinion); parts.push(`${shortName(pr)}'s opinion ${sgn(d.opinion)}`); }
  if (d.grain) { s.world.grain = clamp(s.world.grain + d.grain, 0, 100); parts.push(`Grain ${sgn(d.grain)}`); }
  if (d.stress) parts.push(fx.stress(s, d.stress));
  if (d.health) parts.push(fx.health(s, d.health));
  return fx.join(...parts);
}
/** the odds of a test at a post: 50% and 3% a point of the stat, between 30% and 90% */
const sceneOdds = (s: GameState, k: StatKey) => clamp(0.5 + stat(player(s), k) * 0.03, 0.3, 0.9);
export function answerHint(s: GameState, a: Answer): string {
  if (a.k) return `${STAT_NAMES[a.k]} ${Math.round(sceneOdds(s, a.k) * 100)}%: ${describeDelta(a.win ?? {})}; otherwise ${describeDelta(a.lose ?? {})}`;
  const base = cap(describeDelta(a.d ?? {})) + (a.note ? ` (${a.note})` : '');
  return a.p ? `${base}; ${Math.round(a.p * 100)}%: ${fill(s, a.riskText ?? 'it goes wrong')} (${describeDelta(a.risk ?? {})})` : base;
}
/** The prefect of the fleet who sails himself fights for it on the water (engine/navalia.ts), at the odds that the answer showed. */
function putToSea(s: GameState, c: Ctx): string {
  s.pending.unshift({ eventId: 'classis_pugna', ctx: { n: Number(c.n ?? 0) } });
  return 'The galleys are run down the slips, and you are rowed out to the first of them.';
}
export const classisOdds = (s: GameState): number => clamp(sceneOdds(s, 'martial') + edge(s), 0.3, 0.95);
const PREY = (): Answer => MILITARY.find((x) => x.id === 'pirates')!.answers[0];
/** What came of it: rolled, or played out on the water (engine/pugna.ts). */
export function classisDone(s: GameState, c: Ctx, won: boolean, played = false): string {
  s.flags.classisWon = won ? 1 : 0;
  const step = noteFight(s, won);
  if (c.day === 'actium') return won ? fx.join('The sea is yours from the gulf to the horizon.', fx.dignitas(s, 10), step) : fx.join('The sea is his.', fx.dignitas(s, -6), step);
  const [well, badly] = played ? ['You tow four of them home by the nose.', 'They are among the islands before you can turn.'] : POST_SAID['military/pirates'][0];
  return won ? fx.join(well, applyDelta(s, PREY().win ?? {}), step) : fx.join(badly, applyDelta(s, PREY().lose ?? {}), step);
}
function answerBlocked(s: GameState, a: Answer): string | null {
  const cost = -(a.d?.money ?? 0);
  return cost > 0 && s.player.money < cost ? `You don't have ${cost.toLocaleString()} denarii.` : null;
}
/** What an answer comes to: its own words for that trouble (data/postSaid.ts), then the sums. */
function runAnswer(s: GameState, a: Answer, said: string | [string, string] = ''): string {
  const [well, badly] = Array.isArray(said) ? said : [said, said];
  if (a.k) return rand(s) < sceneOdds(s, a.k) ? fx.join(well || 'It goes your way.', applyDelta(s, a.win ?? {})) : fx.join(badly || 'It goes badly.', applyDelta(s, a.lose ?? {}));
  const parts = [well, applyDelta(s, a.d ?? {})];
  if (a.p && rand(s) < a.p) { const r = applyDelta(s, a.risk ?? {}); if (r) parts.push(`${cap(fill(s, a.riskText ?? 'it goes wrong'))}: ${r}`); }
  return fx.join(...parts) || 'It is done.';
}

const ROADS: { name: string; towns: string[] }[] = [
  { name: 'the Via Appia', towns: ['Tarracina', 'Fundi', 'Capua', 'Beneventum', 'Venusia'] },
  { name: 'the Via Flaminia', towns: ['Narnia', 'Spoletium', 'Fanum Fortunae', 'Ocriculum', 'Forum Flaminii'] },
  { name: 'the Via Aemilia', towns: ['Bononia', 'Mutina', 'Parma', 'Placentia', 'Faventia'] },
  { name: 'the Via Latina', towns: ['Anagnia', 'Ferentinum', 'Fabrateria', 'Aquinum', 'Casinum'] },
  { name: 'the Via Salaria', towns: ['Reate', 'Asculum', 'Eretum', 'Interocrea', 'Truentum'] },
  { name: 'the Via Valeria', towns: ['Tibur', 'Carsioli', 'Alba Fucens', 'Corfinium', 'Marruvium'] },
  { name: 'the Via Aurelia', towns: ['Alsium', 'Centumcellae', 'Cosa', 'Pisae', 'Luna'] },
  { name: 'the Via Cassia', towns: ['Sutrium', 'Volsinii', 'Clusium', 'Arretium', 'Florentia'] },
];
/** the road a curator keeps, fixed for his term (by the month he took it up) */
const roadOf = (s: GameState) => at(ROADS, s.player.post?.since ?? 0);
const PROV_TOWNS: Record<string, string[]> = {
  pannonia: ['Carnuntum', 'Savaria', 'Siscia', 'Poetovio', 'Emona'],
  britannia: ['Londinium', 'Camulodunum', 'Verulamium', 'Eboracum', 'Lindum'],
  syria: ['Antioch', 'Apamea', 'Damascus', 'Berytus', 'Emesa'],
  hispania_citerior: ['Tarraco', 'Carthago Nova', 'Caesaraugusta', 'Clunia', 'Asturica'],
  dacia: ['Sarmizegetusa', 'Apulum', 'Napoca', 'Porolissum', 'Drobeta'],
  aegyptus: ['Oxyrhynchus', 'Hermopolis', 'Arsinoe', 'Thebes', 'Syene'],
};
/** a town where the post is: on the curator's road, in the procurator's province, or near Rome */
function townOf(s: GameState, c: Ctx): string {
  const post = s.player.post;
  if (post?.id === 'curator_viarum') return at(roadOf(s).towns, c.n);
  if (post?.id === 'consularis_campaniae') return at(['Capua', 'Puteoli', 'Neapolis', 'Nola', 'Abellinum'], c.n);
  if (post?.id === 'corrector') return at(['Tarentum', 'Salernum', 'Consentia', 'Venusia', 'Spoletium'], c.n);
  if (post?.province) return PROV_TOWNS[post.province] ? at(PROV_TOWNS[post.province], c.n) : `a town in ${provOf(s)}`;
  return at(['Ostia', 'Tibur', 'Praeneste', 'Aricia', 'Lanuvium'], c.n);
}
/** where the post is held, for the scenes: the fleet lies at Misenum */
const placeOf = (s: GameState) => (s.player.post?.id === 'praef_classis' ? 'Misenum' : provOf(s));
/** the aqueducts that stand in a given year (the Claudia and the Anio Novus were finished in AD 52) */
const AQUEDUCTS: [string, number][] = [['Aqua Appia', -312], ['Aqua Marcia', -144], ['Aqua Julia', -33], ['Aqua Virgo', -19], ['Aqua Claudia', 52], ['Anio Novus', 52], ['Aqua Traiana', 109]];
const aqueduct = (s: GameState, i: unknown) => at(AQUEDUCTS.filter(([, y]) => y <= s.year).map(([n]) => n), i);
const CONTRACTORS = ['Lucius Cominius', 'Gaius Vibius', 'Quintus Fufius', 'Marcus Sittius', 'Gnaeus Lollius', 'Publius Annius'];
const FREEDMEN = ['Felix', 'Hermes', 'Phoebus', 'Euhodus', 'Epaphras', 'Abascantus', 'Zosimus'];
const bribe = (label: string, sum: number, m: number, p = 0.25, op = -15, riskText = 'it reaches the Princeps'): Answer => ({ label, d: { money: sum, merit: -m }, p, risk: { opinion: op }, riskText });
/** How raiders come at a post, by its province: over the river on the Rhine, the Danube and the Euphrates, past the Wall in
 *  Britain, down from the mountains in Dacia; Spain has no frontier, only its own hills. */
function raidersOf(s: GameState): string {
  const burned = `burned a fort in ${provOf(s)}.`;
  switch (s.player.post?.province) {
    case 'britannia': return `Raiders have come down out of the north at night and ${burned}`;
    case 'dacia': return `Raiders have come over the passes at night and ${burned}`;
    case 'hispania_citerior': return `Robbers have come down from the hills at night and burned a watch-post in ${provOf(s)}.`;
    case 'pannonia': case 'moesia': case 'gallia_transalpina': case 'syria': return `Raiders have crossed the river at night and ${burned}`;
    default: return `Raiders have come over the frontier at night and ${burned}`;
  }
}
const LAND = ['trib_lat', 'leg_legionis', 'praef_coh', 'trib_ang', 'praef_alae'];

const FISCAL: Situation[] = [
  { id: 'contractor', title: 'A Contractor\'s Offer',
    text: (s, c) => `${at(CONTRACTORS, c.n)}, who has bid for ${s.player.post?.id === 'curator_viarum' ? `the resurfacing of twenty miles of ${roadOf(s).name}` : `the lease of the imperial quarries in ${provOf(s)}`}, offers you a tenth of the contract if he gets it. His is not the lowest bid.`,
    answers: [
      { label: 'Award it to the lowest bid.', d: { merit: 10, dignitas: 2 } },
      bribe('Take his tenth.', 8000, 6),
      { label: 'Bar him from public contracts, and let it be known why.', d: { merit: 6, dignitas: 4, influence: -3 }, note: 'his friends among the knights remember' },
    ] },
  { id: 'predecessor', title: 'Your Predecessor\'s Books',
    text: () => 'The books of your predecessor do not add up: ten thousand denarii have gone somewhere between the receipts and the treasury. He was, and is, a friend of the Princeps.',
    answers: [
      { label: 'Report it all to {court}.', d: { merit: 10, opinion: -5 }, note: 'you embarrass his friend' },
      { label: 'Cover the gap quietly from next year\'s revenue.', d: { merit: -3, opinion: 4 } },
      { label: 'Write to your predecessor and invite him to repay it.', k: 'intrigue', win: { merit: 8, influence: 3 }, lose: { merit: -2, stress: 5 } },
    ] },
  { id: 'arrears', title: 'A Town in Arrears',
    text: (s, c) => `The council of ${townOf(s, c)} begs to have its arrears forgiven: the harvest failed, and half the town is living on acorns.`,
    answers: [
      { label: 'Collect in full: the law is the law.', d: { merit: 8, stress: 2 } },
      { label: 'Forgive the arrears, and answer for it to {court}.', d: { merit: -3, dignitas: 2, clients: 8 } },
      { label: 'Spread the debt over five years.', d: { merit: 4, clients: 3, stress: 2 } },
    ] },
  { id: 'freedman', title: 'A Freedman of the Household',
    text: (s, c) => `${at(FREEDMEN, Number(c.n) >> 2)}, a freedman of ${s.year < -27 ? `${prName(s)}'s` : 'the Princeps\''} household, asks you to overlook certain irregularities on ${s.year < -27 ? 'one of his master\'s estates, which' : 'an imperial estate'} he manages. He mentions, in passing, how often he sees his master.`,
    answers: [
      { label: 'Write it all down and send it to Rome.', d: { merit: 10, influence: -4 }, note: 'the freedmen of the household have long memories' },
      bribe('Overlook it, for a consideration.', 6000, 5, 0.2),
      { label: 'Overlook it, and make a friend at court.', d: { merit: -4, influence: 6 } },
    ] },
  { id: 'oxen', title: 'The Plough Oxen', posts: ['procurator'],
    text: (s, c) => `The tax collectors have seized the plough oxen of a village near ${townOf(s, c)} for arrears. The headman has walked three days to stand in your hall, and says that without oxen there will be no harvest to tax next year.`,
    answers: [
      { label: 'Give back the oxen and fine the collectors.', d: { merit: -2, dignitas: 3, clients: 5 } },
      { label: 'Let the collectors keep them: the arrears are owed.', d: { merit: 6, stress: 3 } },
      { label: 'Pay the arrears from your own purse.', d: { money: -2000, merit: 4, clients: 8 } },
    ] },
  { id: 'tenants', title: 'The Tenants\' Petition', posts: ['procurator'],
    text: () => 'The tenants of an imperial estate complain that the head lessee makes them work six days a year on his land, not the two the law allows, and has had those who complained beaten. They have sent their petition to you, and a copy to the Princeps.',
    answers: [
      { label: 'Uphold the law: two days, no more.', d: { merit: 6, clients: 6, influence: -3 }, note: 'the lessee has friends' },
      { label: 'Side with the lessee: he pays the rents on time.', d: { merit: 4 }, p: 0.3, risk: { opinion: -10 }, riskText: 'the Princeps reads their copy' },
      { label: 'Leave it to the Princeps, since he has the copy.', d: { merit: -2, opinion: 3 } },
    ] },
  { id: 'silver', title: 'The Light Cart', posts: ['procurator'],
    text: (s) => `A cart of the tax silver of ${provOf(s)} has reached your strongroom light by a fifth. The escort swear that bandits fell on them in the hills; not one of them has a scratch.`,
    answers: [
      { label: 'Have the escort searched and questioned.', d: { merit: 8, stress: 3 } },
      { label: 'Make up the shortfall from your own purse.', d: { money: -4000, merit: 6 } },
      { label: 'Report the loss as the work of bandits.', d: { merit: -4 } },
    ] },
  { id: 'landowner', title: 'A Consular Who Will Not Pay', posts: ['curator_viarum'],
    text: (s, c) => `By ancient custom the estates along ${roadOf(s).name} pay for its upkeep. A former consul with a villa near ${townOf(s, c)} refuses his share, and dares you to make him.`,
    answers: [
      { label: 'Make him pay, consular or not.', d: { merit: 10, influence: -5 }, note: 'he has friends in the Senate' },
      { label: 'Let it go, and pay the masons from the road fund.', d: { merit: -4, influence: 3 } },
      { label: 'Shame him in the Senate.', k: 'oratory', win: { merit: 8, dignitas: 4 }, lose: { influence: -3, stress: 5 } },
    ] },
  { id: 'councillors', title: 'The Empty Chairs', posts: ['corrector', 'consularis_campaniae'],
    text: (s, c) => `The council of ${townOf(s, c)} is short of its number again. Six men who should be answerable for the town's taxes have gone: one to the army, two ${s.year >= 313 ? 'to the Church' : 'to sea'}, one into an office at court, and two, it is thought, to a cousin's farm. The rest beg you to bring them back, or to take their share off the list.`,
    answers: [
      { label: 'Have them fetched back, and put their names up in the forum.', d: { merit: 8, popularity: -2 } },
      { label: 'Take the share of the missing off the list.', d: { merit: -4, clients: 6 } },
      { label: 'Find six men who have grown rich enough to be councillors, and tell them the news.', k: 'intrigue', win: { merit: 8, dignitas: 2 }, lose: { merit: -2, stress: 5 } },
    ] },
  { id: 'villa_tax', title: 'A Neighbour of Yours', posts: ['corrector', 'consularis_campaniae'],
    text: (s, c) => `Near ${townOf(s, c)} there is an estate that appears on the tax list as forty acres of rough pasture. It has a colonnade. It belongs to a man who sits two places from you in the Senate, and he has asked you to dinner there.`,
    answers: [
      { label: 'Dine, admire the colonnade, and have the land measured in the morning.', d: { merit: 10, influence: -4 }, note: 'he sits two places from you' },
      { label: 'Dine, and find that it is indeed rather rough pasture.', d: { merit: -4, influence: 5 } },
      { label: 'Write to him first, so that he may correct a clerk\'s mistake.', k: 'oratory', win: { merit: 6, influence: 2 }, lose: { merit: -2, influence: -2 } },
    ] },
  { id: 'bridge', title: 'The Cracked Bridge', posts: ['curator_viarum'],
    text: (s, c) => `The new stone bridge on ${roadOf(s).name} near ${townOf(s, c)} has cracked within a year of its dedication. The contractor, ${at(CONTRACTORS, Number(c.n) >> 1)}, swears the masonry is sound and the river is to blame.`,
    answers: [
      { label: 'Have it pulled down and rebuilt at his cost.', d: { merit: 8, stress: 3 } },
      { label: 'Inspect the foundations yourself.', k: 'stewardship', win: { merit: 12, dignitas: 3 }, lose: { merit: -2, stress: 4 } },
      { label: 'Prop it up and say nothing.', d: { merit: -2 }, p: 0.3, risk: { merit: -8, dignitas: -5 }, riskText: 'it falls in the spring flood' },
    ] },
  { id: 'milestones', title: 'The Milestones', posts: ['curator_viarum'],
    text: (s) => `The towns along ${roadOf(s).name} want new milestones cut ${s.year >= -27 ? 'with the Princeps\' name in letters a foot high, and yours beneath it' : dictatorCaesar(s) ? 'with Caesar\'s name in letters a foot high, and yours beneath it' : 'with your name in letters a foot high'}, and they want you to pay for the stone.`,
    answers: [
      { label: 'Pay for the stone: his name deserves it.', d: { money: -3000, merit: 4, opinion: 3 } },
      { label: 'Let the towns pay, and cut only his name.', d: { merit: 3 } },
      { label: 'Let the towns pay, and cut both names.', d: { merit: 2, dignitas: 3 }, p: 0.2, risk: { opinion: -5 }, riskText: 'someone at {court} finds your letters too large' },
    ] },
];

const MILITARY: Situation[] = [
  { id: 'pay', title: 'Four Months Unpaid',
    text: (s) => `${s.player.post?.id === 'praef_classis' ? 'The rowers of the fleet' : 'The men'} have not been paid for four months: the pay chests are ${s.player.post?.province ? `somewhere on the road from Rome to ${provOf(s)}` : 'stuck in some office in Rome'}. This morning they refused to drill.`,
    answers: [
      { label: 'Pay them from your own purse until the chests come.', d: { money: -3000, merit: 8, clients: 4 } },
      { label: 'Face them down on the parade ground.', k: 'martial', win: { merit: 10, dignitas: 3 }, lose: { merit: -6, stress: 6 } },
      { label: 'Write to {court} for the pay chests, and wait.', d: { merit: -4 } },
    ] },
  { id: 'quartermaster', title: 'The Quartermaster\'s Stores',
    text: () => 'The stores are short: a thousand pairs of boots, two hundred cloaks and half the winter\'s grain have been sold to traders by the quartermaster, who has a house in town he could never have bought on his pay.',
    answers: [
      { label: 'Flog him, and make him buy it all back.', d: { merit: 8, stress: 2 } },
      { label: 'Buy new stores at once from your own purse.', d: { money: -2000, merit: 6, clients: 2 } },
      bribe('Take a share and keep quiet.', 4000, 8),
    ] },
  { id: 'raid', title: 'Raiders in the Night', posts: LAND,
    text: (s) => `${raidersOf(s)} The smoke could be seen from your camp at dawn.`,
    answers: [
      { label: 'Lead the pursuit yourself.', k: 'martial', win: { merit: 15, dignitas: 5 }, lose: { merit: -5, health: -10 } },
      { label: 'Rebuild the fort and double the watch.', d: { merit: 5, stress: 3 } },
      { label: 'Write to the governor and wait for orders.', d: { merit: -4 } },
    ] },
  { id: 'king', title: 'A King from Beyond the Frontier', posts: LAND, where: (p) => p !== 'hispania_citerior',
    text: (_s, c) => `A king of the tribes beyond the frontier comes to your camp to ask for the friendship of Rome. He has brought his sons, his warriors and ${at(['a list of the gifts he expects', 'a herd of horses as a present, and a longer list of what he expects in return', 'twelve wagons of furs and amber, and expectations to match'], c.n)}.`,
    answers: [
      { label: 'Receive him with gifts from your own purse.', d: { money: -2000, merit: 8, dignitas: 3 } },
      { label: 'Take his eldest son as a hostage for his good faith.', d: { merit: 6, stress: 2 } },
      { label: 'Send him away: Rome does not buy friends.', d: { dignitas: 2 }, p: 0.3, risk: { merit: -8 }, riskText: 'he raids the frontier in the spring' },
    ] },
  { id: 'centurion', title: 'A Death Under the Vine Staff', posts: LAND,
    text: (_s, c) => `A centurion the men call "${at(['Bring Me Another', 'Old Iron', 'the Butcher', 'Vine Staff', 'the Ox'], c.n)}" has flogged a soldier to death for a dirty shield, and the cohort is muttering about him.`,
    answers: [
      { label: 'Try him under the standards.', d: { merit: 6, clients: 4, stress: 3 } },
      { label: 'Back him: discipline is discipline.', d: { merit: 4 }, p: 0.25, risk: { merit: -10, health: -5 }, riskText: 'the cohort riots' },
      { label: 'Transfer him quietly to another legion.', d: { merit: -3 } },
    ] },
  { id: 'fort', title: 'Before the Snow', posts: LAND, months: [7, 8, 9], where: (p) => !['aegyptus', 'africa', 'syria', 'iudaea', 'arabia', 'cyrenaica'].includes(p),
    text: () => 'The governor wants a new fort finished before the snow, and the men, who have dug ditches since the spring, are worn out.',
    answers: [
      { label: 'Drive them: the governor wants it.', d: { merit: 8, health: -3, stress: 3 } },
      { label: 'Hire local labour from your own purse.', d: { money: -2500, merit: 6, clients: 3 } },
      { label: 'Tell the governor it cannot be done this year.', d: { merit: -5 } },
    ] },
  { id: 'pirates', title: 'Pirates', posts: ['praef_classis'],
    text: (s, c) => `Pirates out of ${at(['the Illyrian islands', s.year < 200 ? 'the coves of Cilicia' : 'the islands off Dalmatia', 'the Balearic harbours', 'the coast of Mauretania'], c.n)} have taken two grain ships off ${at(['Brundisium', 'Puteoli', 'Sicily', 'Ostia'], Number(c.n) >> 2)}.`,
    answers: [
      { label: 'Sail against them yourself.', k: 'martial', win: { merit: 15, dignitas: 5 }, lose: { merit: -5, health: -10 } },
      { label: 'Convoy the grain ships until the autumn.', d: { merit: 6, grain: 2, stress: 4 } },
      { label: 'Report it to {court} and wait for orders.', d: { merit: -4 } },
    ] },
  { id: 'storm', title: 'Storm off the Cape', posts: ['praef_classis'],
    text: () => 'A squadron was caught by a storm off Cape Misenum: four ships lost with their crews, and the surviving captains blame each other.',
    answers: [
      { label: 'Hold an inquiry and punish the guilty.', d: { merit: 6, stress: 3 } },
      { label: 'Pay the drowned men\'s families from your own purse.', d: { money: -3000, merit: 4, clients: 6 } },
      { label: 'Blame the weather in your report.', d: { merit: -4 } },
    ] },
];

const CITY: Situation[] = [
  { id: 'fire', title: 'Fire', posts: ['praef_urbi', 'praef_praetorio', 'curator_aquarum'],
    text: (_s, c) => `Fire has broken out in the tenements ${at(['below the Esquiline', 'of the Subura', 'across the river', 'by the Circus', 'on the Aventine'], c.n)}, and the wind is rising.`,
    answers: [
      { label: 'Take charge in person.', k: 'stewardship', win: { merit: 14, popularity: 4 }, lose: { merit: -6 } },
      { label: 'Pull down the houses in its path.', d: { merit: 6, popularity: -5 } },
      { label: 'Leave it to the watch.', d: { merit: -3 } },
    ] },
  { id: 'grain', title: 'The Bakeries Shut', posts: ['praef_annonae', 'praef_urbi'],
    text: () => 'The grain ships are late, the bakeries are shutting, and the crowd outside the warehouses grows every morning.',
    answers: [
      { label: 'Buy grain in Campania at any price, with your own money.', d: { money: -5000, merit: 10, popularity: 4, grain: 3 } },
      { label: 'Ration the dole and post soldiers at the bakeries.', d: { merit: 5, popularity: -4 } },
      { label: 'Report it to {court} and let them decide.', d: { merit: -3 } },
    ] },
  { id: 'factions', title: 'The Factions', posts: ['praef_urbi', 'praef_praetorio'],
    text: (_s, c) => `The ${at(['Greens', 'Blues'], c.n)} and the ${at(['Blues', 'Greens'], c.n)} are fighting in the streets after the races, with clubs and knives.`,
    answers: [
      { label: 'Send in the cohorts.', d: { merit: 6, popularity: -5 } },
      { label: 'Meet the faction leaders and broker a truce.', k: 'oratory', win: { merit: 12, popularity: 3 }, lose: { merit: -5 } },
      { label: 'Close the Circus for a month.', d: { merit: 3, popularity: -2, stress: 2 } },
    ] },
  { id: 'slaves', title: 'Four Hundred Slaves', posts: ['praef_urbi'],
    text: () => 'A senator\'s slaves have murdered their master in his bed, and by the old law every slave under his roof must die: four hundred of them, women and children among them. A crowd is gathering to stop it.',
    answers: [
      { label: 'Carry out the law.', d: { merit: 6, popularity: -6 } },
      { label: 'Ask the Senate to spare the women and children.', k: 'oratory', win: { merit: 2, popularity: 6, dignitas: 3 }, lose: { merit: -4, popularity: 2 } },
      { label: 'Refer it to the Princeps.', d: { merit: -2 } },
    ] },
  { id: 'appeal', title: 'An Appeal', posts: ['praef_urbi', 'praef_praetorio', 'vicarius_urbis'],
    text: (_s, c) => `An appeal comes before your court from ${at(['a shipper of Puteoli', 'a widow of Carthage', 'a town councillor of Lugdunum', 'a merchant of Ephesus', 'a veteran of the Danube legions'], c.n)}: a freedman of a great house has seized an inheritance that was not his, and every lower court found for the freedman.`,
    answers: [
      { label: 'Find for the appellant.', d: { merit: 8, influence: -3 } },
      { label: 'Find for the freedman: his patron has friends.', d: { merit: -4, influence: 5 } },
      { label: 'Send it up to the Princeps.', d: { merit: -2, opinion: 2 } },
    ] },
  { id: 'precedence', title: 'Whose Case Is It?', posts: ['vicarius_urbis'],
    text: () => 'A pork-dealer has been struck by a senator\'s coachman, inside the hundredth milestone. The prefect of the City says that it is his case, because of the senator. You say that it is yours, because of the road. The pork-dealer has now stood in two waiting rooms for eleven days, and both offices have charged him for the paper.',
    answers: [
      { label: 'Hear it yourself this afternoon.', d: { merit: 8, influence: -3 }, note: 'the prefect of the City writes to complain of you' },
      { label: 'Give way to the prefect.', d: { merit: -3, influence: 4 } },
      { label: 'Send the question up to {court}.', d: { merit: -2, opinion: 2 } },
    ] },
  { id: 'dole_wine', title: 'The Swine of Lucania', posts: ['vicarius_urbis'],
    text: () => 'Lucania and the Bruttii owe Rome their pigs for the dole. The pigs are weighed when they set out and weighed again when they arrive, and they walk two hundred miles between. The towns ask to be charged for the pig that arrives. The guild of pork-dealers would rather be paid for the one that left.',
    answers: [
      { label: 'Let the towns pay in silver, at the market price.', d: { merit: 8, clients: 3, influence: -3 } },
      { label: 'Find for the guild: Rome must eat.', d: { merit: 3, grain: 2, stress: 2 } },
      bribe('Take the guild\'s present, and find for the guild.', 7000, 5),
    ] },
  { id: 'astrologers', title: 'The Astrologers', posts: ['praef_urbi', 'praef_praetorio', 'vicarius_urbis'],
    text: () => 'Astrologers in the Forum are selling horoscopes that give the year of the Princeps\' death, and doing a brisk trade.',
    answers: [
      { label: 'Expel every astrologer from the city.', d: { merit: 6, opinion: 3 } },
      { label: 'Find out who has been buying.', k: 'intrigue', win: { merit: 10, opinion: 4 }, lose: { influence: -4, stress: 4 } },
      { label: 'Ignore it: astrologers are always expelled, and always come back.', d: { merit: -3 } },
    ] },
  { id: 'guard', title: 'Talk in the Barracks', posts: ['praef_praetorio'],
    text: () => 'A tribune of the Guard has been heard in the barracks wondering aloud whether another master might pay the Guard better.',
    answers: [
      { label: 'Arrest him tonight.', d: { merit: 8, stress: 3 } },
      { label: 'Report it to the Princeps and let him decide.', d: { merit: 2, opinion: 4 } },
      { label: 'Buy his loyalty with a promotion.', d: { merit: -3, influence: 5 } },
    ] },
  { id: 'theft', title: 'Stolen Water', posts: ['curator_aquarum'],
    text: (s, c) => `Your inspectors find a rich man's villa on the ${at(['Quirinal', 'Esquiline', 'Pincian', 'Caelian'], c.n)} drawing from the ${aqueduct(s, Number(c.n) >> 2)} through a pipe that is in no register, as half the neighbourhood does.`,
    answers: [
      { label: 'Cut the pipe and fine him.', d: { merit: 8, influence: -4 } },
      { label: 'Make him buy a grant, and register the pipe.', d: { merit: 5, clients: 2 } },
      { label: 'Look the other way: he is a friend of a friend.', d: { merit: -4, influence: 4 } },
    ] },
  { id: 'burst', title: 'The Arches Leak', posts: ['curator_aquarum'],
    text: (s, c) => `A channel of the ${aqueduct(s, c.n)} has burst outside the walls, and half the fountains of the city are dry.`,
    answers: [
      { label: 'Put all seven hundred slaves of the water staff on it, day and night.', d: { merit: 10, stress: 5 } },
      { label: 'Hire contractors from your own purse to finish it faster.', d: { money: -4000, merit: 8, popularity: 3 } },
      { label: 'Let the repairs take their course.', d: { merit: -5, popularity: -3 } },
    ] },
  { id: 'drought', title: 'A Dry Summer', posts: ['curator_aquarum'], months: [5, 6, 7, 8],
    text: () => 'A dry summer: the springs in the hills are low, and the baths, the fountains and the private grants cannot all have their water.',
    answers: [
      { label: 'Cut the private grants first.', d: { merit: 6, influence: -5 } },
      { label: 'Cut the baths first.', d: { merit: 6, popularity: -4 } },
      { label: 'Cut everyone a little.', d: { merit: 3 } },
    ] },
  { id: 'weights', title: 'Short Weight', posts: ['praef_annonae'],
    text: () => 'The bakers of Ostia are selling their loaves short-weight, and your inspectors have been paid to weigh them with a thumb on the scale.',
    answers: [
      { label: 'Break the guild masters in court.', d: { merit: 8, popularity: 3 } },
      { label: 'Replace the inspectors and say no more.', d: { merit: 4 } },
      bribe('Take a share, like the inspectors.', 5000, 6),
    ] },
  { id: 'tokens', title: 'The Dole Tokens', posts: ['praef_annonae'],
    text: (s) => `A crowd ${s.year >= 41 ? 'at the Porticus Minucia' : 'outside the grain office'} says the dole tokens have been stolen and sold, and they want their bread today.`,
    answers: [
      { label: 'Issue bread from the warehouses now.', d: { merit: 4, popularity: 5, grain: -3 } },
      { label: 'Find the thieves first.', k: 'stewardship', win: { merit: 12, popularity: 3 }, lose: { merit: -4, popularity: -3 } },
      { label: 'Clear them away with soldiers.', d: { merit: 3, popularity: -6 } },
    ] },
  { id: 'shipowners', title: 'The Shipowners', posts: ['praef_annonae'],
    text: () => 'The shipowners of Alexandria will not sail until their old privileges are renewed: freedom from other public burdens, and a bounty for every ship that risks the winter sea.',
    answers: [
      { label: 'Renew them on the old terms.', d: { merit: 6, grain: 3 } },
      { label: 'Bargain hard.', k: 'stewardship', win: { merit: 10, grain: 2 }, lose: { merit: -4, grain: -3 } },
      { label: 'Refer it to the Princeps.', d: { merit: -3 } },
    ] },
];

const EGYPT: Situation[] = [
  { id: 'nile', title: 'A Low Nile',
    text: () => 'The Nile flood is low this year: the nilometer at Memphis stands three cubits short, and the grain fleet for Rome will be short with it.',
    answers: [
      { label: 'Send Rome every grain you can, whatever it costs Egypt.', d: { merit: 12, grain: 6 } },
      { label: 'Open the granaries to the villages first.', d: { merit: -4, clients: 8, grain: -2 } },
      bribe('Speculate on the shortage, as prefects do.', 20_000, 8, 0.3, -20, 'the Princeps hears'),
    ] },
  { id: 'riots', title: 'Riots in Alexandria',
    text: () => 'Greeks and Jews are rioting in Alexandria again: the theatre is full of shouting, and a synagogue has burned.',
    answers: [
      { label: 'Keep order with the legions.', d: { merit: 6 } },
      { label: 'Summon the leaders of both peoples and hear them out.', k: 'oratory', win: { merit: 10, dignitas: 3 }, lose: { merit: -4, stress: 4 } },
      { label: 'Side with the Greeks: the gymnasium has the louder friends.', d: { merit: -2, influence: 4 } },
    ] },
  { id: 'priests', title: 'The Priests',
    text: (_s, c) => `The priests of ${at(['the temple of Isis at Philae', 'the temple of Horus at Edfu', 'the temple of Hathor at Dendera', 'the Serapeum at Memphis'], c.n)} ask for their old privileges back: their lands untaxed, and their sacred animals fed at the state's cost.`,
    answers: [
      { label: 'Restore them: the gods of Egypt keep the villages quiet.', d: { merit: 4, dignitas: 2 } },
      { label: 'Refuse: Caesar is pharaoh now, and the temples pay.', d: { merit: 6, stress: 2 } },
      bribe('Sell the privileges back to them.', 10_000, 6, 0.25, -15, 'the Princeps hears'),
    ] },
  { id: 'flight', title: 'The Empty Village',
    text: () => 'A whole village in the Fayum has fled into the marshes rather than pay its taxes, and its fields lie empty in the sowing season.',
    answers: [
      { label: 'Forgive the arrears and bring them home.', d: { merit: -2, clients: 5, grain: 1 } },
      { label: 'Send soldiers into the marshes.', d: { merit: 5, stress: 3 } },
      { label: 'Make the next village pay their share.', d: { merit: 6 }, p: 0.3, risk: { merit: -8 }, riskText: 'that village flees too' },
    ] },
  { id: 'nubia', title: 'Raiders from the South',
    text: () => 'Raiders from beyond the First Cataract have fallen on Syene and Elephantine and carried off the statues of the Princeps.',
    answers: [
      { label: 'Lead a column up the Nile yourself.', k: 'martial', win: { merit: 15, dignitas: 5 }, lose: { merit: -5, health: -10 } },
      { label: 'Fortify the frontier at the cataract.', d: { merit: 5, stress: 2 } },
      { label: 'Buy them off.', d: { money: -5000, merit: 3 } },
    ] },
];

// the small places: the watch goes by night with hooks and buckets; the messenger, the lictor and the clerk go by day
const WATCH = ['vigil', 'optio_vigilum'];
const ATTEND = ['viator', 'lictor', 'scriba_q'];
const SERVICE: Situation[] = [
  { id: 'twofires', title: 'Two Fires', posts: WATCH,
    text: () => 'Two fires in one night, and buckets for one. A tenement is burning by the Porta Esquilina with people on the top floor. On the Caelian it is a senator\'s storeroom, and his steward has got to you first.',
    answers: [
      { label: 'Go to the tenement.', d: { merit: 3, popularity: 4 } },
      { label: 'Go to the storeroom.', d: { merit: 6, influence: 2, popularity: -3 } },
      { label: 'Go up the tenement stairs yourself.', k: 'martial', win: { merit: 12, popularity: 6 }, lose: { merit: 4, health: -8 } },
    ] },
  { id: 'buckets', title: 'No Water on the Third Floor', posts: WATCH,
    text: () => 'Every tenant must keep water in his room against fire. You are going up a block in the Subura with a lamp, trying doors, and on the third floor there is not a full bucket on the landing. An old woman tells you the fountain is four streets off.',
    answers: [
      { label: 'Report them all to the prefect.', d: { merit: 7, popularity: -3 } },
      { label: 'Fill the buckets with them, and report nothing.', d: { merit: -1, popularity: 3, stress: 1 } },
      { label: 'Take a small coin at each door to have seen a bucket.', d: { money: 60, merit: -4 }, p: 0.25, risk: { merit: -10 }, riskText: 'one of them tells the centurion' },
    ] },
  { id: 'baths', title: 'The Man with Two Cloaks', posts: WATCH, months: [7],
    text: () => 'The baths have closed. You stop a man in the street behind them who is wearing one good cloak over another. He says it is a cold night. It is August.',
    answers: [
      { label: 'Take him to the prefect with both cloaks.', d: { merit: 7 } },
      { label: 'Take the cloaks back to the baths and let him run.', d: { merit: 2, popularity: 2 } },
      { label: 'Keep the better cloak.', d: { money: 40, merit: -3 }, p: 0.3, risk: { merit: -10 }, riskText: 'its owner sees it on your back' },
    ] },
  { id: 'notathome', title: 'Not at Home', posts: ATTEND,
    text: (_s, c) => `You are sent to a great house on the ${at(['Quirinal', 'Caelian', 'Esquiline'], c.n)} with a summons. The doorkeeper says his master is in the country. You can hear the master through the wall, shouting about a fish.`,
    answers: [
      { label: 'Read the summons aloud in the street, all of it.', d: { merit: 8, influence: -2 } },
      { label: 'Sit down on the step until he comes out.', d: { merit: 5, stress: 3 } },
      { label: 'Take the doorkeeper\'s coin and report him in the country.', d: { money: 80, merit: -5 }, p: 0.25, risk: { merit: -10 }, riskText: 'he is seen at the theatre that afternoon' },
    ] },
  { id: 'crowd', title: 'The Narrow Street', posts: ATTEND,
    text: () => 'The procession has stuck. A builder\'s cart with a column on it fills the street from wall to wall, the oxen will not back, and behind you the magistrate has begun to ask what the delay is.',
    answers: [
      { label: 'Shout and use the rods on the carter.', d: { merit: 5, popularity: -3 } },
      { label: 'Put your shoulder to the wheel with the carter.', k: 'martial', win: { merit: 8, popularity: 3 }, lose: { merit: -2, health: -4 } },
      { label: 'Talk the magistrate into another street.', k: 'oratory', win: { merit: 8, influence: 1 }, lose: { merit: -4 } },
    ] },
  { id: 'paper', title: 'The Missing Tablet', posts: ATTEND,
    text: (_s, c) => `A record has gone from the archive under the Capitol: a fine laid on ${at(CONTRACTORS, c.n)}, who builds for half of Rome. You were the last to sign for it.`,
    answers: [
      { label: 'Go to your superior tonight and say so.', d: { merit: 4, stress: 3 } },
      { label: 'Find out who has it.', k: 'intrigue', win: { merit: 10, influence: 2 }, lose: { merit: -5, stress: 4 } },
      { label: 'Go to the contractor and let him thank you for your silence.', d: { money: 150, merit: -4 }, p: 0.3, risk: { merit: -12, dignitas: -2 }, riskText: 'the tablet turns up' },
    ] },
  { id: 'buyer', title: 'A Man Who Wants Your Place',
    text: () => 'A cheerful man with a ring too big for him buys you a drink and comes to the point. Places like yours change hands. He will give two hundred denarii to have you speak for his nephew when the next one falls empty, and the nephew cannot read.',
    answers: [
      { label: 'Finish the drink and say no.', d: { merit: 5 } },
      { label: 'Take it, and speak for the nephew.', d: { money: 200, merit: -6 }, p: 0.2, risk: { dignitas: -2 }, riskText: 'the nephew tells everyone what you cost' },
      { label: 'Speak for the nephew for nothing, if he learns his letters.', d: { merit: 1, clients: 2 } },
    ] },
  { id: 'pay', title: 'The Pay Is Late',
    text: () => 'Your company has not been paid for two months. The men want somebody to go to the Treasury and say so, and one after another they stop talking and look at you.',
    answers: [
      { label: 'Go, and say it plainly.', k: 'oratory', win: { merit: 4, clients: 3, popularity: 2 }, lose: { merit: -6, stress: 3 } },
      { label: 'Write it down, signed by all of them.', d: { merit: 2, stress: 2, clients: 1 } },
      { label: 'Look at somebody else.', d: { popularity: -1, stress: 1 } },
    ] },
];

export const SITUATIONS: Record<Kind, Situation[]> = { military: MILITARY, fiscal: FISCAL, city: CITY, egypt: EGYPT, service: SERVICE };
/** the troubles a post can have: those of its kind, less the ones that belong to other desks */
export const situationsFor = (postId: string, prov?: string): number[] => {
  const def = POST_BY_ID[postId];
  if (!def) return [];
  return SITUATIONS[def.kind].map((x, i) => ((!x.posts || x.posts.includes(postId)) && (!prov || !x.where || x.where(prov)) ? i : -1)).filter((i) => i >= 0);
};
/** One of `pool`, avoiding the last `keep` choices remembered under `key` in s.flags (key_1 is the latest). */
function fresh(s: GameState, key: string, pool: number[], keep: number): number {
  const recent: number[] = [];
  for (let k = 1; k <= keep; k++) { const v = s.flags[`${key}_${k}`]; if (v !== undefined) recent.push(v); }
  let left = pool.filter((i) => !recent.includes(i));
  if (!left.length) left = pool.filter((i) => i !== recent[0]);
  if (!left.length) left = pool;
  const v = left[Math.floor(rand(s) * left.length)];
  for (let k = keep; k > 1; k--) { const prev = s.flags[`${key}_${k - 1}`]; if (prev !== undefined) s.flags[`${key}_${k}`] = prev; }
  s.flags[`${key}_1`] = v;
  return v;
}
/** How a term ends (postEndText's `v`): never an opening and verdict just heard, and no verdict given at any of the last three. */
function endingOf(s: GameState): number {
  const said = [1, 2, 3].map((k) => s.flags[`postEnds_${k}`]).filter((v) => v !== undefined).map((v) => Math.floor(v / 3));
  return fresh(s, 'postEnds', Array.from({ length: 15 }, (_, v) => v).filter((v) => !said.includes(Math.floor(v / 3))), 3);
}
/** queue a scene at the post, if one is due: at most one in POST_SCENE_GAP months */
function queuePostScene(s: GameState, postId: string): void {
  const def = POST_BY_ID[postId];
  if (!def || absMonth(s) - (s.flags.postSceneAt ?? -1e6) < POST_SCENE_GAP || s.pending.some((e) => e.eventId.startsWith('post_'))) return;
  if (!chance(s, POST_SCENE_CHANCE)) return;
  const pool = situationsFor(postId, s.player.post?.province).filter((i) => SITUATIONS[def.kind][i].months?.includes(s.month) ?? true);
  if (!pool.length) return;
  // never one of the last three troubles (two at a desk with only four, so that the order cannot be foretold)
  const sit = fresh(s, `postSit_${def.kind}`, pool, Math.max(1, Math.min(3, pool.length - 2)));
  s.flags.postSceneAt = absMonth(s);
  s.pending.push({ eventId: `post_${def.kind}`, ctx: { id: postId, sit, n: Math.floor(rand(s) * 1000) } });
}
const sitOf = (kind: Kind, c: Ctx): Situation => at(SITUATIONS[kind], c.sit);
function sceneOptions(kind: Kind): EventDef['options'] {
  return [0, 1, 2].map((i) => ({
    label: SITUATIONS[kind][0].answers[i].label,
    labelFn: (s: GameState, c: Ctx) => fill(s, sitOf(kind, c).answers[i].label),
    hint: (s: GameState, c: Ctx) => answerHint(s, sitOf(kind, c).answers[i]),
    blocked: (s: GameState, c: Ctx) => answerBlocked(s, sitOf(kind, c).answers[i]),
    effect: (s: GameState, c: Ctx) => (i === 0 && sitOf(kind, c).id === 'pirates' ? putToSea(s, c) : runAnswer(s, sitOf(kind, c).answers[i], POST_SAID[`${kind}/${sitOf(kind, c).id}`]?.[i])),
  }));
}
const atPost = (s: GameState, c: Ctx) => !!s.player.post && (c.id === undefined || s.player.post.id === String(c.id));

// ————————————————— The end of a term —————————————————
// How the handing-over reads depends on the kind of post and on how it went (merit at the end); the wording is
// rolled when the scene is queued (ctx.v), never one of the last two.

const END_OPEN: Record<Kind | 'fleet', ((s: GameState) => string)[]> = {
  military: [
    () => 'Your successor rides into camp with his letters of appointment, and the men parade for him as they paraded for you.',
    () => 'You hand the standards, the strongbox keys and the duty rosters to your successor at the gate of the camp.',
    (s) => `The trumpets sound for you one last time: your successor has reached ${placeOf(s)} with his letters of appointment.`,
  ],
  fleet: [
    () => 'Your successor steps ashore at Misenum with his letters of appointment, and the fleet dips its oars for him as it did for you.',
    () => 'You hand over the fleet, its ten thousand sailors and its leaking triremes to your successor on the mole at Misenum.',
    () => 'The flagship\'s trumpets sound for you one last time: your successor has come down from Rome with his letters.',
  ],
  fiscal: [
    () => 'Your successor arrives with his letters of appointment and a train of clerks who want the keys to your archive.',
    () => 'You hand over the ledgers, the seals and the keys of the strongroom to the man who replaces you.',
    (s) => (s.player.post?.id === 'curator_viarum' ? `You ride ${roadOf(s).name} one last time, milestone by milestone, with your successor beside you.` : 'Your last month goes on receipts, and your successor signs for every one of them.'),
  ],
  city: [
    () => 'Your successor arrives at your offices with his letters of appointment, and the petitioners in the hall turn to face him.',
    () => 'The rosters, the reports and the endless petitions pass to your successor.',
    () => 'Rome wakes to a new name on the notices outside your offices: your successor has his letters.',
  ],
  egypt: [
    () => 'Your successor lands at Alexandria with his letters of appointment; the grain fleet that brought him will carry you home.',
    () => 'You hand Egypt to your successor in the great hall at Alexandria, before the priests, the Greeks and the soldiers.',
    () => 'The last petitions in Greek, the last report on the flood: your successor has reached Alexandria.',
  ],
  service: [
    () => 'A younger man is standing where you usually stand, and he has been told your name. You show him where the draught comes in and which of the others to believe.',
    () => 'You give back what was issued to you, and the clerk counts it twice.',
    () => 'The company drinks your health in the usual place, and pays for the wine, which is not usual.',
  ],
};
/** Nobody wrote to the Palatine about a watchman: what his own company says of him. */
const SMALL_VERDICT = [
  'Your name has gone up the stairs with a good word on it, from men who seldom write one.',
  'Nobody has a word to say against you, and nobody has gone out of his way to say one for you.',
  'The roll says you served your term. It says nothing else.',
];
const END_VERDICT: ((s: GameState) => string)[][] = [
  [ // merit 70 and over
    (s) => `The reports that went to ${court(s)} about you were glowing.`,
    (s) => `Word comes from ${court(s)} that ${prName(s)} read your last report twice and spoke of it at dinner.`,
    (s) => `Men you have never met greet you in the street: your name has been spoken at ${court(s)}.`,
    () => 'A copy of your last accounts has been sent round to other men in posts like yours, to show them how it is done.',
    (s) => `The clerk who keeps the lists at ${court(s)} has put a small mark beside your name. It is the good kind.`,
  ],
  [ // 40 to 69
    () => 'You did what was asked, no more, no less.',
    (s) => `${cap(court(s))} files your last report with a hundred others.`,
    (s) => `Nobody at ${court(s)} will remember your term, which is not the worst thing that can be said of it.`,
    () => 'There were better men in the post before you, and there were worse, and the files will not say which you were.',
    () => 'You are thanked in one line, and the line is the one that they use.',
  ],
  [ // under 40
    (s) => `The reports that went to ${court(s)} were not kind.`,
    (s) => `A freedman at ${court(s)} lets it be known that ${prName(s)} was disappointed in you.`,
    (s) => `Your successor's first letter to ${court(s)} is about the state you left things in.`,
    () => 'You are thanked for your service in a letter that does not say what the service was.',
    () => 'The clerks who worked under you are asked some questions after you go, and they answer them.',
  ],
];
/** the wording of a term's end (ctx.v: 0–14, the opening line v % 3 and the verdict ⌊v / 3⌋) */
export function postEndText(s: GameState, c: Ctx): string {
  const def = POST_BY_ID[String(c.id)];
  const m = s.player.post?.merit ?? 50;
  const v = Math.abs(Math.trunc(Number(c.v) || 0));
  const open = at(END_OPEN[def?.id === 'praef_classis' ? 'fleet' : def?.kind ?? 'city'], v)(s);
  const verdict = def?.kind === 'service' ? SMALL_VERDICT[m >= 70 ? 0 : m >= 40 ? 1 : 2] : at(END_VERDICT[m >= 70 ? 0 : m >= 40 ? 1 : 2], Math.floor(v / 3))(s);
  return `${open} Your years as ${postName(s, c)} are over. ${verdict}`;
}

const EV: Record<string, EventDef> = {
  post_offer: {
    id: 'post_offer', image: '📜', title: (s, c) => (POST_BY_ID[String(c.id)]?.track === 'humble' ? `A Place Is Going: ${postName(s, c)}` : `The Princeps Offers: ${postName(s, c)}`),
    valid: (s, c) => !busy(s) && !!reigning(s) && !POST_BY_ID[String(c.id)].needs(s),
    text: (s, c) => { const d = POST_BY_ID[String(c.id)]; if (d.track === 'humble') return `A freedman of ${shortName(reigning(s)!)}'s household stops at your door, looks at the door, and then at a list. There is a place going: ${d.name} (${d.latin}). Your name has been put against it.\n\n${d.desc}\n\nIt is for ${d.years} years, at ${d.salary.toLocaleString()} denarii a month. There are other names under yours.`; return `A letter sealed with the Princeps' ring. ${shortName(reigning(s)!)} has decided to make you ${d.name} (${d.latin}).\n\n${d.desc}\n\nIt is for ${d.years} years, at a salary of ${d.salary.toLocaleString()} denarii a month. One does not refuse the Princeps lightly.`; },
    options: [
      { label: 'Accept with gratitude.', hint: (s, c) => { const d = POST_BY_ID[String(c.id)]; return `${postTitle(s, d).name}${postAt(s, d)} for ${d.years} years: dignitas +${d.dignitas}, salary ${d.salary.toLocaleString()} denarii a month${d.abroad ? '; you leave Rome' : ''}${postSea(s, d)}; his opinion +3`; }, effect: (s, c) => { addOpinion(reigning(s)!, 3); return takePost(s, String(c.id)); } },
      { label: 'Decline, pleading your health.', hint: () => 'His opinion −6', effect: (s) => { addOpinion(reigning(s)!, -6); return 'He accepts your excuse, coolly.'; } },
    ],
  },
  post_ends: {
    id: 'post_ends', image: '🏛', title: (s, c) => `The End of Your Term: ${postName(s, c)}`,
    valid: (s, c) => s.player.post?.id === String(c.id),
    text: (s, c) => postEndText(s, c),
    options: [{ label: 'Hand over your post.', effect: (s) => endPost(s, 'term') }],
  },
  post_recalled: {
    id: 'post_recalled', image: '✉', title: () => 'Recalled',
    valid: (s, c) => s.player.post?.id === String(c.id),
    text: (s, c) => `A courier from the Palatine: you are relieved of your post as ${postName(s, c)}, effective at once, "so that you may rest". Everyone in ${provOf(s)} knows what it means.`,
    options: [{ label: 'Go home.', hint: (_s, c) => `Your post ends; dignitas −${Math.round((POST_BY_ID[String(c.id)]?.dignitas ?? 0) / 2)}`, effect: (s) => endPost(s, 'recalled') }],
  },
  post_military: {
    id: 'post_military', image: '⚔', title: (s, c) => `${postName(s, c)}: ${sitOf('military', c).title}`,
    valid: atPost,
    text: (s, c) => sitOf('military', c).text(s, c),
    options: sceneOptions('military'),
  },
  post_fiscal: {
    id: 'post_fiscal', image: '💰', title: (s, c) => `${postName(s, c)}: ${sitOf('fiscal', c).title}`,
    valid: atPost,
    text: (s, c) => sitOf('fiscal', c).text(s, c),
    options: sceneOptions('fiscal'),
  },
  post_city: {
    id: 'post_city', image: '🔥', title: (s, c) => `${postName(s, c)}: ${sitOf('city', c).title}`,
    valid: atPost,
    text: (s, c) => sitOf('city', c).text(s, c),
    options: sceneOptions('city'),
  },
  post_service: {
    id: 'post_service', image: '🔥', title: (s, c) => `${postName(s, c)}: ${sitOf('service', c).title}`,
    valid: atPost,
    text: (s, c) => sitOf('service', c).text(s, c),
    options: sceneOptions('service'),
  },
  post_egypt: {
    id: 'post_egypt', image: '🐊', title: (s, c) => `${postName(s, c)}: ${sitOf('egypt', c).title}`,
    valid: atPost,
    text: (s, c) => `${sitOf('egypt', c).text(s, c)} Rome is watching, and Rome is hungry.`,
    options: sceneOptions('egypt'),
  },
  proconsul_lot: {
    id: 'proconsul_lot', image: '🗳', title: (_s, c) => `The Lot Falls on You: ${PROVINCES[String(c.province)]?.name}`,
    valid: (s) => !busy(s) && !fieldBar(s) && !underCharge(s),
    text: (s, c) => `${s.year >= 284 ? 'There is still an urn, and it is still shaken. The names that go into it have come from the court in a letter, and this year the letter was short.' : 'In the Senate the urn is shaken and the names drawn for the senatorial provinces, as in the old Republic.'} ${PROVINCES[String(c.province)]?.name} falls to you, for one year, as proconsul with twelve lictors. ${Number(c.consular) ? 'It is one of the two great provinces kept for former consuls.' : 'A peaceful province: assizes, petitions, and the chance to get rich honestly or otherwise.'}`,
    options: [
      { label: 'Go out as proconsul.', hint: (s, c) => `Govern ${PROVINCES[String(c.province)]?.name} as proconsul for a year, with ${legionWord(legionsFor(s, String(c.province), 1))}; you leave Rome`, effect: (s, c) => giveCommand(s, Number(c.consular) ? 'consul' : 'praetor', String(c.province), { legions: 1, years: 1 }) },
      { label: 'Excuse yourself and stay in Rome.', hint: () => 'Nothing', effect: () => 'Another man takes the province.' },
    ],
  },
  suffect_offer: {
    id: 'suffect_offer', image: '🪑', title: () => 'A Suffect Consulship',
    valid: (s) => !hasHeld(player(s), 'consul') && !!reigning(s),
    text: (s) => `${shortName(reigning(s)!)} has put your name on the list: you will be suffect consul for two months of this year, when the ordinary consuls step down. It is not the January consulship that names the year, but it is the consulship, and your house will have its consular mask.`,
    options: [
      { label: 'Accept the fasces.', hint: () => 'You become consul (suffect): dignitas +60, influence +10; his opinion +3', effect: (s) => { const pc = player(s); pc.offices.push({ office: 'consul', year: s.year }); addOpinion(reigning(s)!, 3); s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(pc)} was suffect consul.`); return fx.join('You are consul (suffect)', fx.dignitas(s, 60), fx.influence(s, 10)); } },
      { label: 'Decline, with thanks: a man should earn the January fasces.', hint: () => 'His opinion −6; the people admire the modesty (popularity +2).', effect: (s) => { addOpinion(reigning(s)!, -6); return fx.join(`${shortName(reigning(s)!)}'s opinion −6`, fx.popularity(s, 2)); } },
    ],
  },
};
EV.classis_pugna = {
  id: 'classis_pugna', image: '⛵', title: (_s, c) => (c.day === 'actium' ? 'Actium' : 'The Pirates\' Ships'),
  text: (_s, c) => (c.day === 'actium' ? 'Antony\'s ships lie across the mouth of the gulf, tall as houses. At midday the wind gets up.' : 'You are two days out before the lookout sees their sails.'),
  options: [{ label: 'Row at them.', hint: (s, c) => `Martial ${Math.round(classisOdds(s) * 100)}%: ${c.day === 'actium' ? 'the sea is yours (dignitas +10); otherwise dignitas −6' : `${describeDelta(PREY().win ?? {})}; otherwise ${describeDelta(PREY().lose ?? {})}`}`, effect: (s, c) => classisDone(s, c, fx.roll(s, classisOdds(s))) }],
};
Object.assign(EVENTS, EV);

// ————————————————— Actions —————————————————

/** What is said of a man at his post who has nothing more to prove. */
ACTIONS.push(
  {
    id: 'petition_post', name: 'Petition the Princeps for a Post', category: 'politics', nameNow: (s) => rulerWords(s, 'Petition the Princeps for a Post'),
    descNow: (s) => (s.year < -27 ? 'Send a petition (libellus) to the first man in Rome, with the right friends to put it in his hand. The odds depend on his opinion of you, your dignitas, and how great a post you ask for.' : 'Send a petition (libellus) to the Palatine, with the right friends to put it in his hand. The odds depend on his opinion of you, your dignitas, and how great a post you ask for.'),
    desc: 'Send a petition (libellus) to the Palatine, with the right friends to put it in his hand. The odds depend on his opinion of you, your dignitas, and how great a post you ask for.',
    visible: (s) => !!reigning(s) && !busy(s),
    blocked: (s) => (magistracy(s) ? 'Not in your year of office.' : designate(s) ? 'You are elected to office for next year: a magistrate-designate stays in Rome.' : s.player.influence < 10 ? 'You need 10 influence to get a petition read.' : absMonth(s) - (s.flags.petitionPostAt ?? -1e6) < 6 ? 'Your last petition is still on his desk.' : null),
    arg: { kind: 'route', label: 'Which post?', options: (s) => POSTS.filter((p) => p.track === careerTrack(s)).map((p) => ({ value: p.id, label: `${postTitle(s, p).name} (${postTitle(s, p).latin})`, detail: `${p.desc} ${p.years} years, ${p.salary.toLocaleString()}/month${postAt(s, p).replace(/^ in/, ', in')}${postSea(s, p)}. Odds ${Math.round(postOdds(s, p) * 100)}%.`, disabled: p.needs(s) ?? (handedOver(s, p.id) ? 'You have just handed it over to another man.' : undefined) })) },
    // with no post chosen yet (the odds tag on the action), the best odds among the posts open to you
    odds: (s, arg) => (arg ? (POST_BY_ID[arg] ? postOdds(s, POST_BY_ID[arg]) : 0) : Math.max(0, ...POSTS.filter((p) => p.track === careerTrack(s) && !p.needs(s) && !handedOver(s, p.id)).map((p) => postOdds(s, p)))),
    run: (s, arg) => {
      const def = POST_BY_ID[arg ?? ''];
      if (!def) return 'No post chosen.';
      s.flags.petitionPostAt = absMonth(s);
      const paid = fx.influence(s, -10);
      if (rand(s) < postOdds(s, def)) return fx.join(paid, takePost(s, def.id));
      return fx.join(paid, 'The answer comes back through a freedman: not at present.');
    },
  },
  {
    id: 'post_duty', name: 'Attend to Your Post', category: 'office',
    descNow: (s) => (s.year < -27 ? 'Inspections, reports, judgements, and endless letters to Rome.' : s.year >= 284 ? 'Inspections, reports, judgements, the endless correspondence with the court.' : 'Inspections, reports, judgements, the endless correspondence with the Palatine.') + ' Merit decides how you are remembered when the post ends.',
    desc: 'Inspections, reports, judgements, the endless correspondence with the Palatine. Merit decides how you are remembered when the post ends.',
    visible: (s) => !!s.player.post,
    run: (s) => {
      const def = POST_BY_ID[s.player.post!.id];
      const m = merit(s, 9 + Math.round(stat(player(s), def.kind === 'military' ? 'martial' : 'stewardship') / 3));
      // once your record is spotless, the work still earns you something: the Princeps hears of it
      const pr = reigning(s), then = dutyThen(s), first = !m && !then && !s.player.post!.praised; // said once in a post, and after that only the figure; in a siege or a sack, and in the months after it, nobody speaks of records (R709)
      if (first) s.player.post!.praised = true;
      const extra = m ? '' : pr ? (addOpinion(pr, 2), first ? `There is no more to be written on your sheet, and ${s.year < -27 ? 'the men about him have' : `${courtSeat(s)} has`} noticed (${shortName(pr)}'s opinion +2)` : `${shortName(pr)}'s opinion +2`) : fx.dignitas(s, 1);
      return fx.join(then ?? dutyLine(s, DUTY[def.id] ?? DUTY[def.kind] ?? DUTY.city), m, extra, fx.stress(s, 3));
    },
  },
  {
    id: 'post_skim', name: 'Profit from Your Post', category: 'office',
    desc: 'Every post has its perquisites, official and otherwise. Take them.',
    visible: (s) => !!s.player.post,
    odds: () => 0.8,
    run: (s) => {
      const def = POST_BY_ID[s.player.post!.id];
      const gain = def.salary * 3;
      const parts = [fx.money(s, gain), merit(s, -6)];
      if (rand(s) < 0.2 && reigning(s)) { addOpinion(reigning(s)!, -10); parts.push('Word reaches the Palatine: his opinion −10'); }
      return fx.join(...parts);
    },
  },
  {
    id: 'post_resign', name: 'Resign Your Post', category: 'office',
    desc: 'Ask to be released early. The Princeps does not like men who leave his service.',
    visible: (s) => !!s.player.post,
    run: (s) => endPost(s, 'resign'),
  },
);
