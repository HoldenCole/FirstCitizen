// The baths (balneae, thermae). From about 200 BC, when Plautus' audiences already knew the bath and the bath-keeper,
// Romans of every rank spent the afternoon at the baths: exercise in the yard, the warm room, the hot room, the cold
// plunge, and the talk of the city in the steam. The great public baths came later: Agrippa's (25-19 BC), Nero's
// (c. AD 62), Titus' (80), Trajan's (109), Caracalla's (216), Diocletian's (306), and in Constantine's new city the
// Baths of Zeuxippus (330). What can happen there:
// - The dinner-hunter. Martial's Menogenes catches your ball, brings the slack one back out of the dust when he has
//   already bathed, calls your towel whiter than snow when it is dirtier than a baby's bib, says you have combed your
//   thin hair into the locks of Achilles, and keeps it up "until, worn out, you say: Come!" (Martial 12.82); Selius
//   tries every bath in Rome for an invitation (2.14).
// - The bath-thief. The jurists gave bath-thieves a title of their own (Digest 47.17, de furibus balneariis); the
//   prefect of the watch judged the attendants paid to mind clothes in the baths (capsarii, Digest 1.15.3.5), and a
//   bath-keeper who took a fee for minding them answered for their loss under the hire (Ulpian, Digest 16.3.1.8).
//   Catullus mocks "the best of bath-thieves" (33); the curse tablets from the spring at Bath beg the goddess to
//   punish whoever took a cloak.
// - The old soldier. Hadrian often bathed in public, among everyone. Seeing a veteran he had known in the army rubbing
//   his back on the marble because he had no slave, he gave him slaves and the cost of their keep; when a row of old
//   men tried the same trick another day, he had them called out and told them to rub each other down (Historia
//   Augusta, Hadrian 17.5-7).
// - A word in the warm room. Business was done in the steam: the joint canvass at the elections (the compact of 54 BC,
//   Cicero, Letters to Atticus 4.17), then from AD 14 the elections held in the Senate (Tacitus, Annals 1.15), and later
//   the petition to Caesar for a friend (Pliny asks Trajan for Suetonius' right of three children, Letters 10.94).
// - The noise. Seneca lodged over a bath and listed its din: the weightlifters' grunts, the masseur's slap, the man
//   counting his catches, the hair-plucker's shriek, the sausage-seller's cry; then he moved out (Letters 56). At
//   Liternum he saw the little dark bath Scipio Africanus washed in, and set it against the Alexandrian marble and
//   silver taps of his own day (Letters 86). Cicero wrote ahead to Terentia to have a basin put in the bath at
//   Tusculum (Letters to Friends 14.20).
// - The late empire. Senators who came to the baths with fifty slaves and roared "Where are our people?" (Ammianus
//   28.4.9); and Christian unease at mixed bathing, which Hadrian had forbidden (HA Hadrian 18.10): Clement of
//   Alexandria (Paedagogus 3.5), the council of Laodicea (canon 30), Jerome (Letters 107.11).
// The afternoon itself is the go_baths action (leisure.ts); this module is what can happen there, and a man who spends
// his afternoons at the baths meets it more often.
import { waits } from './primordiaState';
import { figure, heldThrone } from './timeline';
import { isFreedman } from './libertusState';
import type { GameState, PendingEvent, Person, Property } from './types';
import { EVENTS, type EventDef } from './events';
import { growthChance } from './actions';
import { chance, clamp, pick } from './rng';
import * as fx from './effects';
import { addOpinion, addRelation, age, gentes, houseHasMasks, player, rankOf, shortName, vary, wearsPurple } from './util';
import { PROVINCES } from '../data/world';
import { asHistory } from '../data/histwars';
import { isPrinceps, reigningPrinceps } from './court';
import { isWard } from './childState';
import { addBond, bonded } from './bonds';
import { inRomeNow } from './presence';
import { headHere, planVerb, remember, rivals } from './rivalState';
import { wellBorn } from './station';
import { isChristian } from './religionState';
import { christianStatus, patron } from './faithState';
import { favour, merit } from './faith';

type Ctx = Record<string, string | number>;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const dn = (n: number) => n.toLocaleString('en-US');

// ——— when and where ———
/** public baths in Rome from about 200 BC */
export const OPEN_YEAR = -200;
/** months between two scenes at the baths */
export const COOLDOWN = 10;
/** months before a scene that can come more than once in a life (the thief, the old soldier, the word in the warm room)
 *  comes again: with four ways to open each, a man in the capital from sixteen to sixty-five sees none of them twice */
export const REPEAT_GAP = 150;
/** a month's chance of a scene once the cooldown is past… */
export const SCENE_CHANCE = 0.1;
/** …and if you spent an afternoon at the baths this month or last (go_baths in leisure.ts) */
export const BATHER_CHANCE = 0.3;
export const sceneChance = (s: GameState) => (s.stats.monthsPlayed - (s.flags.bathMonth ?? -99) <= 1 ? BATHER_CHANCE : SCENE_CHANCE);

/** in Constantine's new city, if you took a house and a seat in its Senate there (constantinopolis.ts) */
const inNewRome = (s: GameState) => s.sflags.novaRoma === 'went' && s.year >= 330;
export const cityOf = (s: GameState) => (inNewRome(s) ? 'Constantinople' : 'Rome');
/** the great baths of the capital in your day */
export function bathName(s: GameState): string {
  if (inNewRome(s)) return 'the Baths of Zeuxippus';
  const y = s.year;
  if (y >= 306) return 'the Baths of Diocletian';
  if (y >= 216) return 'the Baths of Caracalla';
  // an emperor who never reigned in this game built none (R542)
  const reigned = (k: string) => !figure(s, k) || heldThrone(s, k);
  if (y >= 109 && reigned('trajan_f')) return 'the Baths of Trajan';
  if (y >= 80 && reigned('titus')) return 'the Baths of Titus';
  if (y >= 62) return 'the Baths of Nero';
  if (y >= -19) return 'the Baths of Agrippa';
  if (y >= -60) return 'the Senian baths';
  return 'the public baths';
}

// ——— what this man has already met (kept with his id, so an heir starts fresh) ———
const marks = (s: GameState): string[] => { const [pid, list] = (s.sflags.balneaeSeen ?? '').split('|'); return pid === s.playerId && list ? list.split(',') : []; };
const marked = (s: GameState, k: string) => marks(s).includes(k);
const mark = (s: GameState, k: string) => { s.sflags.balneaeSeen = `${s.playerId}|${[...new Set([...marks(s), k])].join(',')}`; };

// ——— the dinner-hunter ———
export const DINNER = 100;
export const jokeOdds = (s: GameState) => fx.checkChance(s, 'oratory', 8);
/** an enemy who dines with your rival pays for his dinners with stories about you, and their plan moves on */
export const MENO_SPITE = 15;
/** what his news is worth against a rival's plan, and what it costs you to use it */
export const SPOIL = 30;
export const SPOIL_COST = 3;
export const GIFT = 300;
export const RETAINER = 200;
/** months at your table before he brings you something worth hearing */
export const MENO_WAIT = 9;
const MENO_NAMES = ['Menogenes', 'Selius'];
type MenoState = 'guest' | 'snubbed' | 'mocked' | 'enemy' | 'done';
interface Meno { state: MenoState; since: number; name: string }
const menoOf = (s: GameState): Meno | undefined => {
  const [pid, state, since, name] = (s.sflags.balneaeMeno ?? '').split('|');
  return pid === s.playerId && name ? { state: state as MenoState, since: Number(since), name } : undefined;
};
const setMeno = (s: GameState, state: MenoState, name: string) => { s.sflags.balneaeMeno = [s.playerId, state, s.stats.monthsPlayed, name].join('|'); };
const N = (s: GameState, c: Ctx) => String(c.name ?? menoOf(s)?.name ?? 'Menogenes');
/** the house that would feed an enemy of yours: your first rival, if you have one */
const spiteHouse = (s: GameState) => rivals(s)[0];
const spiteText = (s: GameState) => {
  const r = spiteHouse(s);
  return r ? `he dines with the ${gentes(s.families[r.famId].nomen)} from then on, and pays for his dinners with stories about you (their plan against you +${MENO_SPITE}%)` : `he takes his stories about you round every bath in ${cityOf(s)} (dignitas −2)`;
};
/** whom he overheard: the head of a house that is your rival, else the senator who likes you least */
function rumorTarget(s: GameState): Person | undefined {
  for (const r of rivals(s)) { const h = headHere(s, r.famId); if (h) return h; }
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== s.princepsId && p.opinion < 0 && inRomeNow(s, p))
    .sort((a, b) => a.opinion - b.opinion || (a.id < b.id ? -1 : 1))[0];
}
const T = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid)];
const rivalOfMan = (s: GameState, p: Person | undefined) => (p ? rivals(s).find((r) => r.famId === p.familyId) : undefined);
const SLANDERS = ['you owe more than you own', 'your speeches are written for you by a Greek freedman', 'you would sell your friends for the price of a dinner'];

// ——— the bath-thief ———
export const LOOT: Record<string, { value: number; what: (s: GameState) => string; runs: string }> = {
  clothes: { value: 60, what: (s) => (s.year >= 200 ? 'your cloak and your good tunic' : 'your toga and tunic'), runs: 'a bundle of your clothes under his arm' },
  ring: { value: 250, what: () => 'your gold signet ring, with your seal cut in the stone', runs: 'something small and gold in his fist' },
  purse: { value: 40, what: () => 'the purse with your bath money and the day\'s shopping', runs: 'your purse in his fist' },
};
export const loot = (c: Ctx) => LOOT[String(c.what)] ?? LOOT.clothes;
/** a martial check, and a man past forty-five runs slower on wet marble */
export const chaseOdds = (s: GameState) => clamp(fx.checkChance(s, 'martial', 7) - Math.max(0, age(s, player(s)) - 45) * 0.01, 0.05, 0.95);
/** how the theft happens (ctx.v, chosen when the scene is queued): always the niche in the changing room, the attendant
 *  paid to mind it, and the thief running for the exercise yard */
export const FUR_OPENINGS: ((s: GameState, c: Ctx) => string)[] = [
  (s, c) => `You come out of the hot room at ${bathName(s)} pink and easy, and the niche in the changing room where you left your things is empty: ${loot(c).what(s)}, gone. The attendant you paid to mind it swears by every god that he never took his eyes off it. Then a shout from the door: a thin man in a wet tunic is running for the exercise yard with ${loot(c).runs}.`,
  (s, c) => `You are still dripping from the cold plunge at ${bathName(s)} when the attendant you paid to mind your things comes running, white as chalk. While he went for oil, someone emptied your niche in the changing room: ${loot(c).what(s)}, gone. And there goes the man who did it, out across the exercise yard with ${loot(c).runs}, his bare feet slapping on the wet stone.`,
  (s, c) => `In the changing room at ${bathName(s)} a stranger with a friendly face admired the mosaics with you while you undressed. When you come back from the hot room he has gone, and so has everything in your niche: ${loot(c).what(s)}. The attendant you paid to mind it was asleep on his stool. A shout from the colonnade: there is your friend of the mosaics, crossing the exercise yard with ${loot(c).runs}.`,
  (s, c) => `A scuffle breaks out at the door of the changing room at ${bathName(s)}, and the attendant you paid to mind your things turns round to watch it. When he turns back your niche is empty: ${loot(c).what(s)}, gone. The scuffle was a trick, and the man who played it is already halfway across the exercise yard with ${loot(c).runs}.`,
];

// ——— the old soldier ———
export const VET_GIFT = 800;
export const HADRIAN_GIFT = 2_500;
export const CROWD_GIFT = 10_000;
/** your latest battle since you were seventeen, where you remember it */
function campaignOf(s: GameState): string {
  const pc = player(s);
  let best: { id: string; year: number } | undefined;
  for (const [id, p] of Object.entries(s.provinces)) for (const b of p.battles ?? []) if (b.year - pc.birthYear >= 17 && (!best || b.year > best.year)) best = { id, year: b.year };
  return best ? PROVINCES[best.id]?.name ?? '' : '';
}
/** you served: battles of your own, a military tribunate, a decoration, or years in the ranks */
function served(s: GameState): boolean {
  const pc = player(s);
  if (campaignOf(s) || pc.offices.some((o) => o.office === 'military_tribune') || (s.player.decorations?.length ?? 0) > 0) return true;
  const me = `${pc.praenomen} ${pc.nomen}`;
  return s.player.houseHistory.some((h) => {
    const m = /^(?:(\d+) BC|AD (\d+)): (.+?) left the legions/.exec(h);
    return !!m && m[3] === me && (m[1] ? -Number(m[1]) : Number(m[2])) - pc.birthYear >= 16;
  });
}
const vetLine = (c: Ctx) => (Number(c.served) ? (c.where ? `You know the face: he carried a pack in your legion in ${c.where}, and he knows yours.` : 'You know the face: he served in your legion, and he knows yours.')
  : 'He has a soldier\'s scars, and twenty years under the standards in the set of his shoulders.');
const vetGain = (c: Ctx) => (Number(c.served) ? 2 : 1);
/** how you come on him (ctx.v, chosen when the scene is queued): an old soldier with no slave to scrape him (Hadrian's
 *  veteran at the wall, Historia Augusta, Hadrian 17.6), seen four ways, so a life never meets the same one twice */
/** Discharge money is Augustus' (13 BC: Cassius Dio 54.25); before it a man came home with his pay. */
const bounty = (s: GameState): string => (s.year < -13 ? 'A soldier\'s pay' : 'A soldier\'s bounty');
export const VET_OPENINGS: ((s: GameState, c: Ctx) => string)[] = [
  // the wall is a story of Hadrian's (Historia Augusta, Hadrian 17.6-7): it is told of his own years and those after him
  (s, c) => (s.year < 117 || s.year > 180 ? `In the hot room at ${bathName(s)} an old man goes along the bench with a strigil in his hand, asking one after another to do the middle of his back. ${vetLine(c)} Someone asks him where his slave is. "I had a comrade for it," he says. "He died in the autumn."` : `In the hot room at ${bathName(s)} an old man is rubbing his back against the marble wall, up and down, like an ox at a gatepost. ${vetLine(c)} Someone asks him why he lets the wall do it. "Because I have no slave to scrape me," he says. "${bounty(s)} doesn't run to slaves."`),
  (s, c) => `In the warm room at ${bathName(s)} an old man is trying to scrape his own back with a bronze strigil, reaching over one shoulder and then the other and missing the middle every time. ${vetLine(c)} A young man laughs and asks where his slave is. "Haven't got one," he says. "${bounty(s)} doesn't run to slaves, and the gods made my arms too short."`,
  (s, c) => `In the changing room at ${bathName(s)} an old man sits on the bench oiled but unscraped, the oil going grey on his skin while the slaves of richer men work around him. ${vetLine(c)} When the attendant asks whose slave will scrape him, he spreads his hands. "Nobody's," he says. "${bounty(s)} doesn't run to slaves."`,
  (s, c) => `There is a queue for the masseur at ${bathName(s)}, and an old man at the back of it counts the coins in his palm, finds them short, and goes off to do what he can of it himself, grunting. ${vetLine(c)} "No slave to scrape me," he tells the man who stares. "${bounty(s)} doesn't run to slaves."`,
];

// ——— a word in the warm room ———
/** the chance that what you tell his enemy comes back to him: your intrigue decides */
export const leakOdds = (s: GameState) => 1 - fx.checkChance(s, 'intrigue', 8);
/** senators of other houses who might take you aside: not hostile, not already bound to you either way */
function confidants(s: GameState): Person[] {
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && !wearsPurple(s, p) && inRomeNow(s, p) && age(s, p) >= 25 && p.opinion >= -20 && !bonded(s, p.id, 'gratia') && !bonded(s, p.id, 'beneficium'));
}
/** his enemy in the room: the first man of the other side, from a third house */
function foeOf(s: GameState, him: Person): Person | undefined {
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.familyId !== him.familyId && !wearsPurple(s, p) && inRomeNow(s, p) && age(s, p) >= 25 && p.faction !== him.faction)
    .sort((a, b) => b.dignitas - a.dignitas || (a.id < b.id ? -1 : 1))[0];
}
const H = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid)];
const F = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.foe)];
const house = (s: GameState, p: Person) => gentes(s.families[p.familyId]?.nomen ?? p.nomen);
/** how he takes you aside (ctx.v, chosen when the scene is queued): always in the warm room, always low, and always
 *  with his enemy somewhere in the steam */
export const SERMO_OPENINGS: ((s: GameState, him: Person, foe: Person) => string)[] = [
  (s, him, foe) => `The warm room is dim and full of steam. ${shortName(him)} of the ${house(s, him)} sits down on the bench beside you, waits until the man on your other side has gone through to the hot pool, and speaks low. ${proposal(s, him)} "Between the two of us," he says, "and nobody else." Across the room, a pale shape in the steam, ${shortName(foe)} of the ${house(s, foe)} is being oiled. Everyone knows there is no love lost between their houses.`,
  (s, him, foe) => `${shortName(him)} of the ${house(s, him)} has been waiting for you on a bench in the warm room, a towel over his head against the drips from the vault. He moves up to make room, says something about the weather, and then, very low, comes to the point. ${proposal(s, him)} "This stays between us," he says. Through the steam you can make out ${shortName(foe)} of the ${house(s, foe)}, talking loudly by the door; there is bad blood between his house and the ${house(s, him)}.`,
  (s, him, foe) => `You are lying face down on the slab in the warm room when ${shortName(him)} of the ${house(s, him)} sends the masseur off for more oil and takes his stool. ${proposal(s, him)} "Not a word of this outside these walls," he says. On the far bench, close enough to hear if the steam were thinner, sits ${shortName(foe)} of the ${house(s, foe)}, his house's oldest enemy.`,
  (s, him, foe) => `The warm room is crowded today, and ${shortName(him)} of the ${house(s, him)} steers you into the corner by the brazier, where the roar from the hot pool covers voices. ${proposal(s, him)} "You and I," he says, "and no one else." Over his shoulder ${shortName(foe)} of the ${house(s, foe)} is watching the two of you through the steam. His house and the ${house(s, him)} have hated each other for a generation.`,
];
function proposal(s: GameState, him: Person): string {
  if (s.year < 14) return 'He offers an alliance for the elections: when you stand, his clients and his tribe will walk for you, and when his son stands, yours will walk for him.';
  if (s.year < 100) return 'He offers an alliance in the Senate, which chooses the magistrates now: his friends\' votes for yours when the House elects, and on the motions after.';
  const e = reigningPrinceps(s);
  const n = [...him.id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 3;
  if (n === 1) return `His nephew wants a tribune's commission with one of the legions, and ${e ? shortName(e) : 'Caesar'} reads such letters sooner with two names under them than with one. He would like yours. When you have a young man of your own to place, you shall have his.`;
  if (n === 2) return `There is a curatorship coming empty, and he means to ask ${e ? shortName(e) : 'Caesar'} for it. He wants somebody to be heard praising him in the right houses before he does. When it is your turn to ask for something, he will do the praising.`;
  return `He is getting up a petition to ${e ? shortName(e) : 'Caesar'} for his son's first post on a governor's staff, and he wants your name beside his. When you have a request of your own, his name will be beside yours.`;
}

// ——— the noise ———
export const BATH_GRAND = 15_000;
export const BATH_PLAIN = 3_000;
/** a bath of your own: each month at home, this chance of stress −1, while stress is above the floor */
export const RELIEF = 0.5;
export const RELIEF_FLOOR = 10;
/** the philosopher's lesson teaches what a month of study would */
export const lessonOdds = (s: GameState) => growthChance(s, 'learning');
const SITES = ['domus', 'villa', 'latifundium', 'vineyard', 'olive', 'farm'];
const GRAND = ['domus', 'villa'];
const PLACE: Record<string, string> = { domus: 'your house on the Palatine', villa: 'your villa on the bay', latifundium: 'your estate in the south', vineyard: 'your vineyard in Campania', olive: 'your olive farm in the Sabine hills', farm: 'your farm in Latium' };
/** where you would build: the grandest house you own */
function bathSite(s: GameState): Property | undefined {
  for (const t of SITES) { const p = s.player.properties.find((x) => x.type === t); if (p) return p; }
  return undefined;
}
const site = (s: GameState, c: Ctx) => s.player.properties.find((p) => p.id === String(c.prop));
const grand = (s: GameState, c: Ctx) => GRAND.includes(site(s, c)?.type ?? '');
export const bathCost = (s: GameState, c: Ctx) => (grand(s, c) ? BATH_GRAND : BATH_PLAIN);
export const bathDignitas = (s: GameState, c: Ctx) => (grand(s, c) ? 2 : 1);
/** Not in the first years of a life: they have scenes of their own (R611). */
const NOISE_FROM = 36;
/** The din as Seneca heard it, from Nero's day; before that, a small bath of the old kind, and the people in it. */
const din = (s: GameState): string => (s.year >= 54 ? 'The grunts of the weightlifters, or of men pretending to lift; the slap of the masseur\'s hand on shoulders, flat or cupped; a ball-player counting his catches out loud; a brawler; a thief caught in the changing room; a man who loves the sound of his own voice in the bath; the great splash of someone jumping into the pool; and over it all the thin shriek of the hair-plucker, who is never quiet except when he is plucking an armpit and making someone else shriek instead. Under the windows the drink-seller, the sausage-man and the pastry-cook each cry their wares to their own tune.'
  : 'First there is the stoker, with his shovel, and his cough. Then the bath-man, who shouts up the street that it is hot, whether it is or not. After him come two old men who have a quarrel about a boundary, and have it every day, in the hot room, because of the echo. There is a boy who has been told not to jump in. There is somebody who sings, and has one song. The women have the mornings, and they are worse, says your cook, for they stop when they hear a window open.');
export const hasPrivateBath = (s: GameState) => !!s.sflags.balneum && s.player.properties.some((p) => p.id === s.sflags.balneum);
const placeOf = (s: GameState, c: Ctx) => PLACE[site(s, c)?.type ?? ''] ?? 'your house';
function offer(s: GameState, c: Ctx): string {
  const place = placeOf(s, c);
  // Scipio is Africanus where this game's Zama went as history's, not by your hand in his place (Round 481)
  if (!grand(s, c)) return `a bath of your own at ${place}: nothing grand, a little dark room with slits for windows, ${s.year >= -183 && asHistory(s, 'hannibal', 'zama') ? 'like the one Scipio Africanus washed in at Liternum after he had beaten Hannibal' : isFreedman(s) ? 'like the ones they washed in before the war' : 'like the one your grandfather washed in'}`;
  return s.year >= -90 ? `a bath of your own at ${place}, with Alexandrian marble on the walls and the water running from silver taps` : `a bath of your own at ${place}, with a hot room and a cold plunge, such as the rich are beginning to build`;
}
const philosopher = (s: GameState) => (s.year >= 66 ? 'Seneca, who once lodged over a bath himself, wrote that the noise is all outside you, and a mind at peace can sleep through it.'
  : s.year >= 63 ? 'Seneca, who is lodging over a bath himself, writes to his friend Lucilius that the noise is all outside you, and a mind at peace can sleep through it.'
  : 'The philosophers say the noise is all outside you, and a mind at peace can sleep through it.');

// ——— the late empire ———
export const RETINUE = 4_000;
/** the great men of other houses, the richest first */
function peers(s: GameState): Person[] {
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && !wearsPurple(s, p) && inRomeNow(s, p) && age(s, p) >= 25)
    .sort((a, b) => (s.families[b.familyId]?.wealth ?? 0) - (s.families[a.familyId]?.wealth ?? 0) || (a.id < b.id ? -1 : 1));
}
/** standing in the Church as merit() will grant it (Saint Peter's clients earn a quarter more) */
const meritOf = (s: GameState, d: number) => (patron(s) === 'peter' && d > 0 ? Math.round(d * 1.25) : d);
const prefect = (s: GameState) => (inNewRome(s) && s.year < 359 ? 'the proconsul of the city' : 'the prefect of the city');

// ——— the private bath at work ———
function privateBathMonth(s: GameState): void {
  const id = s.sflags.balneum;
  if (!id) return;
  if (!s.player.properties.some((p) => p.id === id)) { delete s.sflags.balneum; return; } // sold, burned or seized: the bath went with the house
  if (s.player.inRome && s.player.stress > RELIEF_FLOOR && chance(s, RELIEF)) s.player.stress -= 1;
}

// ——— which scene ———
interface Scene { id: string; once?: boolean; ok: (s: GameState) => boolean; ctx: (s: GameState) => Ctx | undefined }
const notCaesar = (s: GameState) => !isPrinceps(s);
const ranked = (s: GameState) => player(s).senator || rankOf(s, player(s)) >= 1;
/** a follow-up waits for your next visit, and comes first */
const FOLLOW_UPS: Scene[] = [
  { id: 'balneae_cenipeta_rumor', ok: (s) => { const m = menoOf(s); return !!m && m.state === 'guest' && s.stats.monthsPlayed - m.since >= MENO_WAIT && !!rumorTarget(s); }, ctx: (s) => { const t = rumorTarget(s); return t ? { pid: t.id } : undefined; } },
  { id: 'balneae_hadrian_crowd', once: true, ok: (s) => isPrinceps(s) && marked(s, 'hadrianGave'), ctx: () => ({}) },
];
const SCENES: Scene[] = [
  { id: 'balneae_cenipeta', once: true, ok: (s) => notCaesar(s) && (s.player.money >= 1000 || rankOf(s, player(s)) >= 1), ctx: (s) => ({ name: pick(s, MENO_NAMES) }) },
  { id: 'balneae_fur', ok: notCaesar, ctx: (s) => ({ what: pick(s, rankOf(s, player(s)) >= 1 ? ['clothes', 'ring', 'purse'] : ['clothes', 'purse']) }) },
  { id: 'balneae_veteranus', ok: (s) => notCaesar(s) && s.year >= -100, ctx: (s) => ({ served: served(s) ? 1 : 0, where: campaignOf(s) }) },
  { id: 'balneae_hadrian', once: true, ok: isPrinceps, ctx: (s) => ({ served: served(s) ? 1 : 0, where: campaignOf(s) }) },
  {
    id: 'balneae_sermo',
    ok: (s) => notCaesar(s) && age(s, player(s)) >= 20 && (ranked(s) || !!s.player.candidacy) && (s.year < 100 || !!reigningPrinceps(s)) && confidants(s).length > 0,
    ctx: (s) => {
      const pool = confidants(s);
      for (let i = 0; i < 4; i++) { const him = pick(s, pool); const foe = foeOf(s, him); if (foe) return { pid: him.id, foe: foe.id }; }
      return undefined;
    },
  },
  { id: 'balneae_strepitus', ok: (s) => notCaesar(s) && !hasPrivateBath(s) && !!bathSite(s) && s.stats.monthsPlayed >= NOISE_FROM, ctx: (s) => ({ prop: bathSite(s)!.id }) },
  { id: 'balneae_comitatus', once: true, ok: (s) => notCaesar(s) && s.year >= 300 && ranked(s) && peers(s).length > 0, ctx: (s) => ({ pid: pick(s, peers(s).slice(0, 3)).id }) },
  { id: 'balneae_mixta', once: true, ok: (s) => notCaesar(s) && s.year >= 200 && isChristian(s) && christianStatus(s) >= 2, ctx: () => ({}) },
];

/** scenes that can come more than once in a life: the ways each can open, and each waits REPEAT_GAP months before it
 *  can come again. One opening is chosen when the scene is queued: one this man has not met yet, and when he has met
 *  them all, any but the last (kept with his id, so an heir starts fresh). */
const OPENINGS: Record<string, number> = { balneae_fur: FUR_OPENINGS.length, balneae_sermo: SERMO_OPENINGS.length, balneae_veteranus: VET_OPENINGS.length };
const resting = (s: GameState, id: string) => OPENINGS[id] !== undefined && s.stats.monthsPlayed - (s.flags[`balneaeAt_${id}`] ?? -1e9) < REPEAT_GAP;
/** the openings of a scene this man has met, in order */
export const openingsMet = (s: GameState, id: string): number[] => { const [pid, list] = (s.sflags[`balneaeV_${id}`] ?? '').split('|'); return pid === s.playerId && list ? list.split(',').map(Number) : []; };
function chooseOpening(s: GameState, id: string, ways: number): number {
  const met = openingsMet(s, id);
  const all = [...Array(ways).keys()];
  const fresh = all.filter((i) => !met.includes(i));
  const v = pick(s, fresh.length ? fresh : all.filter((i) => i !== met[met.length - 1]));
  s.sflags[`balneaeV_${id}`] = `${s.playerId}|${[...(fresh.length ? met : []), v].join(',')}`;
  return v;
}

function nextScene(s: GameState): { scene: Scene; ev: PendingEvent } | undefined {
  const last = s.sflags.balneaeLast;
  const open = (list: Scene[]) => list.filter((sc) => sc.id !== last && !(sc.once && marked(s, sc.id)) && !resting(s, sc.id) && !waits(s, sc.id) && sc.ok(s));
  const due = open(FOLLOW_UPS)[0];
  const choices = due ? [] : open(SCENES);
  const scene = due ?? (choices.length ? pick(s, choices) : undefined);
  const ctx = scene?.ctx(s);
  return scene && ctx ? { scene, ev: { eventId: scene.id, ctx } } : undefined;
}

/** Monthly: a bath of your own eases you; and every year or two, if you are in the capital, a scene at the baths. */
export function balneaeMonthly(s: GameState): void {
  if (s.gameOver) return;
  const pc = player(s);
  if (!pc || pc.exiled) return;
  privateBathMonth(s);
  if (s.pending.length || !s.player.inRome || isWard(s) || age(s, pc) < 16 || s.year < OPEN_YEAR) return;
  if (s.flags.balneaeAt !== undefined && s.stats.monthsPlayed - s.flags.balneaeAt < COOLDOWN) return;
  if (!chance(s, sceneChance(s))) return;
  const next = nextScene(s);
  if (!next) return;
  if (next.scene.once) mark(s, next.scene.id);
  const ways = OPENINGS[next.scene.id];
  if (ways !== undefined) {
    next.ev.ctx.v = chooseOpening(s, next.scene.id, ways);
    s.flags[`balneaeAt_${next.scene.id}`] = s.stats.monthsPlayed;
  }
  s.flags.balneaeAt = s.stats.monthsPlayed;
  s.sflags.balneaeLast = next.scene.id;
  s.pending.push(next.ev);
}

/** Too blind or too old to run after a thief on wet marble (R701b). */
const slow = (s: GameState): string | null => (player(s).traits.includes('blind') ? 'You cannot see him.' : age(s, player(s)) >= 70 ? 'You are too old to run on wet marble.' : null);
const EV: Record<string, EventDef> = {
  balneae_cenipeta: {
    id: 'balneae_cenipeta', image: '🍽', title: () => 'The Dinner-hunter',
    // the great baths, where one could choose, are Agrippa's and after (R585): before them it was one dark vault to a quarter
    text: (s, c) => s.year < -20 ? `There is one bath in your part of ${cityOf(s)}: two rooms, a boiler and a window that a cat could not get through. ${N(s, c)} is always in it. He has no slave with him and no towel. He holds the door for you; he tells the others to move up. When you throw a ball in the yard it is he who runs for it, and he is not a young man. He has admired your sandals, and the way that you sneeze; it was so, he believes, that Achilles wore his hair. Whatever you say, he looks round at the bench, to be sure that they have heard it. He has not dined, one understands, since the day before yesterday. He does not mention it. He asks what your cook is called.` : `You cannot shake off ${N(s, c)} at the baths. Whichever one you choose, he is there before you. In the exercise yard he snatches at your ball with either hand, so that he can tell you he caught it for you; he fishes the slack ball out of the dust and brings it back, though he has bathed already and has his slippers on. He calls your towel whiter than snow, though it is dirtier than a baby's bib. While you comb ${age(s, player(s)) >= 40 ? 'the few hairs you have left' : 'your hair'}, he tells you that you have arranged the locks of Achilles. He fetches you a cup of the cloudy stuff from the bottom of the jar, and wipes the sweat off your forehead with his own hand. He praises everything and admires everything, and the whole hot room knows what he is waiting for: the word "Come!", and a dinner.`,
    options: [
      { label: 'Give in: "Come to dinner, then."', hint: () => `−${DINNER} denarii (he eats like three men); he becomes your ears in the baths, and in a year or so he brings you something worth hearing`,
        blocked: (s) => (s.player.money < DINNER ? `You need ${DINNER} denarii` : null),
        effect: (s, c) => { setMeno(s, 'guest', N(s, c)); return fx.join(`${N(s, c)} is on your lowest couch that evening, and two evenings out of three after that. He eats like three men, and talks between mouthfuls about everyone at the baths`, fx.money(s, -DINNER)); } },
      { label: 'Look through him as if he were steam.', hint: () => 'Popularity −2: he tells every bath in the city what he saw of you',
        effect: (s, c) => { setMeno(s, 'snubbed', N(s, c)); return fx.join(`${N(s, c)} finds another man to admire by the afternoon. By the end of the week every bath in ${cityOf(s)} has heard about your knobbly knees, your darned towel and what you tip the attendant`, fx.popularity(s, -2)); } },
      { label: 'Make a joke of him, loud enough for the whole room.', hint: (s) => `Oratory check ${pct(jokeOdds(s))}: the room laughs with you (popularity +3, stress −2); otherwise he never forgives you, and ${spiteText(s)}`,
        effect: (s, c) => {
          const n = N(s, c);
          if (chance(s, jokeOdds(s))) { setMeno(s, 'mocked', n); return fx.join(`"${n} has caught every ball in ${cityOf(s)} but the one he is after," you tell the hot room, "and that one is an invitation to dinner." The room roars. He slinks off to try his luck at another bath`, fx.popularity(s, 3), fx.stress(s, -2)); }
          setMeno(s, 'enemy', n);
          const r = spiteHouse(s);
          if (r) { r.progress = Math.min(100, r.progress + MENO_SPITE); return `The joke dies in the steam, and ${n} laughs louder than anyone. Within the month he is dining with the ${gentes(s.families[r.famId].nomen)}, and paying for his dinners with stories about you (their plan against you +${MENO_SPITE}%).`; }
          return fx.join(`The joke dies in the steam, and ${n} laughs louder than anyone. Then he takes a story about you round every bath in ${cityOf(s)}, and it improves each time he tells it`, fx.dignitas(s, -2));
        } },
    ],
  },
  balneae_cenipeta_rumor: {
    id: 'balneae_cenipeta_rumor', image: '👂', title: (s, c) => `What ${N(s, c)} Heard`,
    valid: (s, c) => menoOf(s)?.state === 'guest' && !!T(s, c)?.alive && !T(s, c)!.exiled,
    text: (s, c) => {
      const t = T(s, c)!; const r = rivalOfMan(s, t); const n = N(s, c);
      return `${n} has dined at your table two or three nights a week since the afternoon you gave in to him at the baths, and paid for every dinner in gossip, nearly all of it worthless. Tonight, between the eggs and the apples, he lowers his voice. In the hot room at ${bathName(s)}, the freedmen of ${shortName(t)} were talking while they scraped their master down. ${r ? `Their master is ${planVerb(s, r.plan)}, and they named the men who are helping him.` : `Their master has been telling every bath in ${cityOf(s)} that ${vary(s, SLANDERS)}, and he means to say it in the Curia.`} ${n} gives you the names, and reaches for another apple.`;
    },
    options: [
      { label: 'Use it.', labelFn: (s, c) => (rivalOfMan(s, T(s, c)) ? 'Use it: see the men he is counting on before he does.' : `Get to ${shortName(T(s, c)!)} first, with a gift and a kind word.`),
        hint: (s, c) => (rivalOfMan(s, T(s, c)) ? `Influence −${SPOIL_COST}; their plan against you set back ${SPOIL}%` : `−${GIFT} denarii; his opinion +10`),
        blocked: (s, c) => (rivalOfMan(s, T(s, c)) ? (s.player.influence < SPOIL_COST ? `You need ${SPOIL_COST} influence` : null) : (s.player.money < GIFT ? `You need ${GIFT} denarii` : null)),
        effect: (s, c) => {
          const t = T(s, c)!; const r = rivalOfMan(s, t);
          setMeno(s, 'done', N(s, c));
          if (r) { r.progress = Math.max(0, r.progress - SPOIL); return fx.join(`You call on three of the names before the week is out. By the month's end ${shortName(t)} finds doors shut that were open to him`, fx.influence(s, -SPOIL_COST), `their plan against you set back ${SPOIL}% (now ${Math.round(r.progress)}%)`); }
          addOpinion(t, 10, 'He sent me a gift and a kind word');
          return fx.join(`A jar of Falernian goes round to his house with a note in your own hand. He has the grace to stop`, fx.money(s, -GIFT), `${shortName(t)} +10`);
        } },
      { label: 'Pay him to keep his ears open.', labelFn: (s, c) => `Pay ${N(s, c)} to keep his ears open.`, hint: () => `−${RETAINER} denarii; influence +2`,
        blocked: (s) => (s.player.money < RETAINER ? `You need ${RETAINER} denarii` : null),
        effect: (s, c) => { setMeno(s, 'done', N(s, c)); return fx.join(`${N(s, c)} weighs the purse in his hand and swears by Hercules. From now on he bathes where your enemies bathe`, fx.money(s, -RETAINER), fx.influence(s, 2)); } },
      { label: 'Tell him you do not buy gossip at your table.', hint: () => 'Dignitas +1; he finds another table',
        effect: (s, c) => { setMeno(s, 'done', N(s, c)); return fx.join(`${N(s, c)} looks wounded, finishes the apples, and is not seen at your door again`, fx.dignitas(s, 1)); } },
    ],
  },
  balneae_fur: {
    id: 'balneae_fur', image: '🧺', title: () => 'Stop, Thief!',
    text: (s, c) => FUR_OPENINGS[(Number(c.v) || 0) % FUR_OPENINGS.length](s, c),
    options: [
      { label: 'After him, through the exercise yard!', hidden: (s) => !!slow(s), blocked: slow, hint: (s, c) => `Martial check ${pct(chaseOdds(s))}: you bring him down and get it back (popularity +2); otherwise you go flat on the oiled marble and he is gone (−${loot(c).value} denarii to replace it; stress +3, popularity −1)`,
        effect: (s, c) => (chance(s, chaseOdds(s))
          ? fx.join('You catch him by the cold plunge and sit on him until the attendants come with a rope, to the applause of half the bath', fx.popularity(s, 2))
          : fx.join('Three strides on the oiled marble and you are flat on your back, to the delight of the whole yard. He is over the wall and gone', fx.money(s, -loot(c).value), fx.stress(s, 3), fx.popularity(s, -1))) },
      { label: 'Make the bath-keeper pay: his man took your money to mind it.', hint: (_s, c) => `He must pay its worth (${loot(c).value} denarii), so you replace it at no loss; popularity −1: the neighbourhood thinks it mean`,
        effect: (s, c) => fx.join(`The law is on your side: a keeper whose man took a fee to mind your things answers for them. He counts ${loot(c).value} denarii out of the till with a face like vinegar, and the whole street hears about it`, fx.popularity(s, -1)) },
      { label: 'Laugh it off, and go home.', labelFn: (_s, c) => (String(c.what) === 'clothes' ? 'Borrow a tunic and walk home laughing.' : 'Laugh it off, and go home.'),
        hint: (_s, c) => `−${loot(c).value} denarii to replace it; stress −2; popularity +2 (the city likes a man who can laugh at himself)`,
        blocked: (s, c) => (s.player.money < loot(c).value ? `You need ${loot(c).value} denarii to replace it` : null),
        effect: (s, c) => fx.join(String(c.what) === 'clothes' ? `You walk home through ${cityOf(s)} in a bath-boy's borrowed tunic, waving to people you know. The story is round the Forum by dinner, and does you nothing but good` : `You laugh about it all the way home${String(c.what) === 'ring' ? ', and have a new seal cut, and warn your banker' : ''}. The story is round the Forum by dinner, and does you nothing but good`,
          fx.money(s, -loot(c).value), fx.stress(s, -2), fx.popularity(s, 2)) },
    ],
  },
  balneae_veteranus: {
    id: 'balneae_veteranus', image: '🛡', title: (_s, c) => ((Number(c.v) || 0) % VET_OPENINGS.length === 0 ? 'An Old Soldier in the Hot Room' : 'An Old Soldier at the Baths'),
    text: (s, c) => VET_OPENINGS[(Number(c.v) || 0) % VET_OPENINGS.length](s, c),
    options: [
      { label: 'Give him a slave of your own, and the money to keep him.', hint: (_s, c) => `−${dn(VET_GIFT)} denarii; clients +${vetGain(c)}; popularity +${vetGain(c)}${Number(c.served) ? ' (the men of your old legion hear of it)' : ''}`,
        blocked: (s) => (s.player.money < VET_GIFT ? `You need ${dn(VET_GIFT)} denarii` : null),
        effect: (s, c) => fx.join('You give him the boy who carries your oil-flask, and a purse for the boy\'s keep. The old man cannot speak; then he can, and the whole room hears what he thinks of you', fx.money(s, -VET_GIFT), fx.clients(s, vetGain(c)), fx.popularity(s, vetGain(c))) },
      { label: 'Have your slave scrape him down, and hear his stories.', hint: () => 'Stress −2; popularity +1',
        effect: (s, c) => fx.join(`Your slave scrapes him down with your own strigil while he tells you ${Number(c.served) ? 'about the campaign you shared, as it looked from the front rank' : 'what a battle looks like from the front rank'}`, fx.stress(s, -2), fx.popularity(s, 1)) },
      { label: 'Pass by.', hint: () => 'No effect',
        effect: (_s, c) => (Number(c.served) ? 'You go through to the cold plunge. He saw you see him, and says nothing.' : 'You go through to the cold plunge. Behind you the scraping goes on.') },
    ],
  },
  balneae_hadrian: {
    id: 'balneae_hadrian', image: '🏛', title: () => 'Caesar at the Public Baths',
    valid: (s) => isPrinceps(s),
    text: (s, c) => `Now and then you bathe in the public baths, among everyone, as a good prince should. Today, in the hot room at ${bathName(s)}, an old man is rubbing his back and the rest of himself against the marble wall. You know him: ${c.where ? `he served under you in ${c.where}` : Number(c.served) ? 'he served under you in the legions' : 'he stood guard at your door when you were young'}. You ask him why he lets the marble scrape him. "Because I have no slave, Caesar," he says, and the whole room goes quiet to hear what you will say.`,
    options: [
      { label: 'Give him slaves, and the money to keep them.', hint: () => `−${dn(HADRIAN_GIFT)} denarii; popularity +4; the story will go round the city`,
        blocked: (s) => (s.player.money < HADRIAN_GIFT ? `You need ${dn(HADRIAN_GIFT)} denarii` : null),
        effect: (s) => { mark(s, 'hadrianGave'); return fx.join(`You give him two slaves from your own household and the money for their keep. By evening the story is in every bath in ${cityOf(s)}`, fx.money(s, -HADRIAN_GIFT), fx.popularity(s, 4)); } },
      { label: 'Laugh with him, and have a freedman scrape him down.', hint: () => 'Popularity +1; stress −2',
        effect: (s) => fx.join('Your freedman scrapes him while the two of you talk about the old days, and the room watches Caesar laugh', fx.popularity(s, 1), fx.stress(s, -2)) },
      { label: 'Pass by: Caesar does not bathe to be begged from.', hint: () => 'Popularity −1',
        effect: (s) => fx.join('You go through to the cold plunge. The room is very quiet behind you', fx.popularity(s, -1)) },
    ],
  },
  balneae_hadrian_crowd: {
    id: 'balneae_hadrian_crowd', image: '👴', title: () => 'A Row of Backs Against the Marble',
    valid: (s) => isPrinceps(s),
    text: (s) => `Word of your gift has gone round ${cityOf(s)}. Today, when you come into the hot room, there is a row of old men along the marble wall, rubbing their backs on it with long groans, every one of them with an eye on you.`,
    options: [
      { label: 'Have them called over, and tell them to scrape each other.', hint: () => 'Popularity +3; stress −2: the joke will outlive you',
        effect: (s) => fx.join('"There are two of you to every back," you tell them. "Take turns." The room roars, the old men scrape each other down, grumbling, and the joke goes round the empire', fx.popularity(s, 3), fx.stress(s, -2)) },
      { label: 'Give them all slaves too.', hint: () => `−${dn(CROWD_GIFT)} denarii; popularity +5; tomorrow there will be twice as many`,
        blocked: (s) => (s.player.money < CROWD_GIFT ? `You need ${dn(CROWD_GIFT)} denarii` : null),
        effect: (s) => fx.join('You give, and they bless your name, and the next day there are twice as many old men at the wall', fx.money(s, -CROWD_GIFT), fx.popularity(s, 5)) },
      { label: 'Have the attendants put them out.', hint: () => 'Popularity −3',
        effect: (s) => fx.join('The attendants hustle the old men into the street in their towels. The city talks of nothing else for a week', fx.popularity(s, -3)) },
    ],
  },
  balneae_sermo: {
    id: 'balneae_sermo', image: '♨', title: () => 'A Word in the Warm Room',
    valid: (s, c) => !!H(s, c)?.alive && !H(s, c)!.exiled && !!F(s, c)?.alive && !F(s, c)!.exiled,
    text: (s, c) => SERMO_OPENINGS[(Number(c.v) || 0) % SERMO_OPENINGS.length](s, H(s, c)!, F(s, c)!),
    options: [
      { label: 'Take his hand on it.', hint: (s, c) => `${shortName(H(s, c)!)} +10; his house +5; a favour owed both ways: you owe him one (gratia), and he owes you one (beneficium)`,
        effect: (s, c) => {
          const him = H(s, c)!;
          addBond(s, 'gratia', him.id, 'a pact made in the warm room of the baths');
          addBond(s, 'beneficium', him.id, 'a pact made in the warm room of the baths');
          addOpinion(him, 10, 'We made a pact in the baths');
          addRelation(s, him.familyId, 5);
          return fx.join('You clasp wet hands on it in the steam', `${shortName(him)} +10`, 'his house +5', 'you owe each other a favour (gratia and beneficium)');
        } },
      { label: 'Decline, with every courtesy.', hint: (s, c) => `${shortName(H(s, c)!)} −2`,
        effect: (s, c) => { const him = H(s, c)!; addOpinion(him, -2, 'He turned down my offer in the baths'); return fx.join('"Another time, perhaps," he says, and goes through to the hot pool', `${shortName(him)} −2`); } },
      { label: 'Tell his enemy what he said.', labelFn: (s, c) => `Tell ${shortName(F(s, c)!)} what he said.`,
        hint: (s, c) => `${shortName(F(s, c)!)} +10; influence +3; ${pct(leakOdds(s))} it comes out (your intrigue decides): then ${shortName(H(s, c)!)} −25 and his house −20, and they will not forget it`,
        effect: (s, c) => {
          const him = H(s, c)!; const foe = F(s, c)!;
          addOpinion(foe, 10, 'He told me what my enemy said in confidence');
          if (!chance(s, leakOdds(s))) return fx.join(`You find ${shortName(foe)} in the cold room and tell him everything. Nobody ever learns where he heard it`, `${shortName(foe)} +10`, fx.influence(s, 3));
          addOpinion(him, -25, 'He carried my words to my enemy');
          addRelation(s, him.familyId, -20);
          remember(s, him.familyId, `you carried what the head of their house said in the baths to ${shortName(foe)}`, 'insult');
          return fx.join(`You find ${shortName(foe)} in the cold room and tell him everything. But an attendant saw your heads together, and within the month ${shortName(him)} knows who told`, `${shortName(foe)} +10`, fx.influence(s, 3), `${shortName(him)} −25`, 'his house −20');
        } },
    ],
  },
  balneae_strepitus: {
    id: 'balneae_strepitus', image: '📢', title: () => 'The Noise',
    valid: (s, c) => !!site(s, c) && !hasPrivateBath(s),
    text: (s, c) => {
      const home = site(s, c)?.type === 'domus' ? 'A bath has opened against the back wall of your house, and from noon until the lamps are lit you live inside its noise.' : wellBorn(s) || houseHasMasks(s) ? `A bath has opened in the next street, under the windows of your house in ${cityOf(s)},` + ' and from noon until the lamps are lit you live inside its noise.' : `Your lodgings in ${cityOf(s)} are over a bath, and from noon until the lamps are lit you live inside its noise.`;
      return `${home} ${din(s)}\n\nYour steward has ${s.year >= 54 ? 'the answer every man of means has now' : 'an answer, and has had a builder in to look'}: ${offer(s, c)}. ${philosopher(s)}`;
    },
    options: [
      { label: 'Build a bath of your own.', labelFn: (s, c) => `Build a bath of your own at ${placeOf(s, c)}.`,
        hint: (s, c) => `−${dn(bathCost(s, c))} denarii; dignitas +${bathDignitas(s, c)}; then, while the house is yours, each month you are at home a ${pct(RELIEF)} chance of stress −1 (while it is above ${RELIEF_FLOOR})`,
        blocked: (s, c) => (s.player.money < bathCost(s, c) ? `You need ${dn(bathCost(s, c))} denarii` : null),
        effect: (s, c) => {
          const cost = bathCost(s, c); const dig = bathDignitas(s, c);
          s.sflags.balneum = String(c.prop);
          return fx.join(grand(s, c) ? 'The builders are in for a summer. By autumn you have a hot room of your own, a cold plunge lined with marble, and silence' : 'The builders are in for a month. You have a little dark bath of your own, a furnace, a tub and silence',
            fx.money(s, -cost), fx.dignitas(s, dig), 'a lasting comfort (stress −1 in about half the months you are at home)');
        } },
      { label: 'Go on bathing with the city.', hint: () => 'Popularity +2; clients +1 (a man you meet in the pool)',
        effect: (s) => fx.join('You go on bathing with your neighbours, naked and equal in the pool, and a fuller you got talking to in the steam asks if he may greet you in the mornings', fx.popularity(s, 2), fx.clients(s, 1)) },
      { label: 'Take the philosopher\'s lesson, and keep the noise out of your head.', hint: (s) => `Stress −2; ${pct(lessonOdds(s))} learning +1 (as a month's study would)`,
        effect: (s) => {
          const learnt = chance(s, lessonOdds(s));
          return fx.join(`You make yourself read through the din, and by the month's end you hear ${s.year >= 54 ? 'the hair-plucker' : 'the stoker'} no more than the sea${s.year >= 63 ? '. Seneca, you remember, moved out in the end' : ''}`, fx.stress(s, -2), learnt ? fx.improve(s, 'learning') : '');
        } },
    ],
  },
  balneae_comitatus: {
    id: 'balneae_comitatus', image: '👥', title: () => '"Where Are Our People?"',
    valid: (s, c) => !!T(s, c)?.alive && !T(s, c)!.exiled,
    text: (s, c) => `${shortName(T(s, c)!)} sweeps into ${bathName(s)} with fifty slaves at his heels, as the great houses do now, and the moment he is through the door he roars, as if the place were on fire: "Where are our people?" His people come running: towels, oil-flasks, a silver basin, a boy for his sandals and a boy for his rings. You came with two slaves and a towel. In the hot room the talk is of nothing but who came with how many, and whose silks are whose.`,
    options: [
      { label: 'Keep up with your peers: buy and dress a retinue of your own.', hint: (s, c) => `−${dn(RETINUE)} denarii; dignitas +3; ${shortName(T(s, c)!)} +5`,
        blocked: (s) => (s.player.money < RETINUE ? `You need ${dn(RETINUE)} denarii` : null),
        effect: (s, c) => { const p = T(s, c)!; addOpinion(p, 5, 'He keeps up the dignity of our order'); return fx.join(`The next month you come to the baths with forty men in your colours, and ${shortName(p)} greets you across the hot room as an equal`, fx.money(s, -RETINUE), fx.dignitas(s, 3), `${shortName(p)} +5`); } },
      { label: 'Go as you are, with two slaves and a towel.', hint: (s) => `Stress +2 (the stares); the Christians' regard +3${isChristian(s) ? `; standing in the Church +${meritOf(s, 2)}` : ' (they admire a plain life, even in a pagan)'}`,
        effect: (s) => fx.join(isChristian(s) ? 'You go on bathing plainly. The stares are hard to bear, but the clergy speak of you as an example to the rich' : 'You go on bathing plainly. The stares are hard to bear; the Christians, who make a virtue of plain living, notice',
          fx.stress(s, 2), favour(s, 3), merit(s, 2)) },
    ],
  },
  balneae_mixta: {
    id: 'balneae_mixta', image: '✝', title: () => 'Men and Women in the Same Water',
    valid: (s) => isChristian(s) && christianStatus(s) >= 2,
    text: (s) => `The bath you have used for years has begun letting women in at the men's hours again, as the custom was before Hadrian divided the baths between the sexes. Half the city does not care. Your bishop does: Clement of Alexandria wrote that women who would not undress before their own husbands let any stranger at the baths see them naked${s.year >= 364 ? ', and the bishops at Laodicea have forbidden any Christian man to bathe with women' : ''}${s.year >= 403 ? '; Jerome writes from Bethlehem that a grown girl should not go to the baths at all' : ''}. Your friends at the baths think the whole fuss ridiculous.`,
    options: [
      { label: 'Keep to the men\'s hours.', labelFn: (s) => (hasPrivateBath(s) ? 'Keep away from the mixed hours, and bathe at home.' : 'Keep to the men\'s hours, even if it means bathing at dawn.'),
        hint: (s) => `The Christians' regard +3; standing in the Church +${meritOf(s, 2)}${hasPrivateBath(s) ? '' : '; stress +1 (cold comfort at dawn)'}`,
        effect: (s) => { const home = hasPrivateBath(s); return fx.join(home ? 'You bathe at home now, and your friends tease you about it at dinner' : 'You bathe at first light now, with the bakers and the old men', favour(s, 3), merit(s, 2), home ? '' : fx.stress(s, 1)); } },
      { label: 'Bathe as you always have: the sin is in the eye, not the water.', hint: () => 'Stress −2; the Christians\' regard −3',
        effect: (s) => fx.join('You go on as before, and keep your eyes on the ceiling', fx.stress(s, -2), favour(s, -3)) },
      { label: 'Complain to the authorities: Hadrian\'s law still stands.', labelFn: (s) => `Complain to ${prefect(s)}: Hadrian's law still stands.`, hint: () => 'Influence −2; the Christians\' regard +4; popularity −2 (the bathers do not thank you)',
        blocked: (s) => (s.player.influence < 2 ? 'You need 2 influence' : null),
        effect: (s) => fx.join(`${prefect(s)[0].toUpperCase()}${prefect(s).slice(1)} sends a man with a staff, and the keeper paints the old hours on the door again. The bathers know whom to thank, and do not`, fx.influence(s, -2), favour(s, 4), fx.popularity(s, -2)) },
    ],
  },
};
Object.assign(EVENTS, EV);
