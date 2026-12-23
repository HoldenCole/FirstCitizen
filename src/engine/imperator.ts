// The emperor's day. A Princeps governed by answering: petitions handed up to him on the road or sent in through his
// secretaries, letters from his governors, charges the Senate laid before him (Millar, The Emperor in the Roman World).
// In December 238 the villagers of Skaptopara in Thrace, by hot springs between two army camps and two miles from a
// great fair, sent Gordian III a petition by Aurelius Pyrrus, a soldier of the Tenth Praetorian Cohort who owned land in
// the village: soldiers and officials left the road to quarter themselves on them and took food without paying, the
// governors' orders were ignored, the village had shrunk from many households to a few, and they would leave the homes
// of their fathers, to the loss of the treasury. The answer was two lines: a complaint of this kind belongs to the
// governor's justice, informed of the facts, not to an imperial rescript. They carved petition and answer on a stone
// (IGBulg IV 2236). Pliny, Trajan's legate in Bithynia, asked leave to form a guild of 150 craftsmen to fight fires at
// Nicomedia, after a fire the townsmen stood and watched, with not a pump or a bucket in the city; Trajan refused:
// whatever name you give them, men banded together for a common purpose soon become political clubs (Pliny, Letters
// 10.33-34). Prusa might build a new bath if it raised no new tax for it and cut none of its necessary spending
// (10.23-24). Children born free, exposed and raised as slaves (threptoi) were not to be refused their freedom, nor made
// to buy it back by repaying their keep (10.65-66). A woman called out to Hadrian on the road; he said he had no time;
// she cried "Then stop being emperor!", and he turned back and heard her (Dio 69.6.3). Tiberius, when the Senate wanted
// lampoons on him tried, said that in a free state tongue and mind should be free, and that if the Fathers opened that
// window every private quarrel would be brought to them as treason (Suetonius, Tiberius 28); yet in AD 21 the Senate
// condemned the knight Clutorius Priscus for a poem, and he was strangled in the prison the same day (Tacitus, Annals
// 3.49-51). The jokes are real ones: the couplet on Nero's Golden House and Veii (Suetonius, Nero 39), Cicero on the
// consul who never slept (Macrobius, Saturnalia 2.3.6), the couplet on Tiberius' mother (Tiberius 59), and Florus'
// verse on Hadrian's travels (Historia Augusta, Hadrian 16).
//
// While you are Caesar, in place of a market day (nundinae.ts): a village's petition, a governor's letter, a woman on
// the road, a senator's joke. Each comes once a reign at most: the woman on the road once, each governor's question
// once, each village once, each joke once (an heir who takes the throne is brought them afresh). The Christians of Pliny's letter (10.96-97) and Rome's aqueduct are already argued before
// you in council (courtiers.ts), and informers who bring plots are in court.ts (imp_informer) and courtiers.ts; the joke
// here is words alone, and comes oftener once you pay informers.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick, randInt, weightedPick } from './rng';
import * as fx from './effects';
import { addOpinion, addRelation, adjustWorld, age, gentes, log, player, shortName, signed } from './util';
import { isPrinceps } from './court';
import { isWard } from './childState';
import { killPerson } from './family';
import { exileNpc, npcImmune } from './courts';
import { factionName } from './factionNames';

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const fmt = (n: number) => n.toLocaleString('en-US');

/** Months between the emperor's cases, the chance each month once they have passed, and the most in one reign. */
export const GAP = 8;
export const MONTHLY = 0.1;
export const REIGN_MAX = 10;
/** The cases heard by the man now reigning: kept per emperor, so an heir who succeeds starts a count of his own. */
export const reignKey = (s: GameState) => `imperN_${s.playerId}`;
export const casesHeard = (s: GameState) => s.flags[reignKey(s)] ?? 0;
/** What the man now reigning has already been brought ('|' list of tags: road, brigade, village3, joke1...), kept per
 *  emperor like the count, so that no petition, letter or joke comes to him twice. */
export const seenKey = (s: GameState) => `imperSeen_${s.playerId}`;
const seenList = (s: GameState) => (s.sflags[seenKey(s)] ?? '').split('|').filter(Boolean);
export const seenInReign = (s: GameState, tag: string) => seenList(s).includes(tag);
const remember = (s: GameState, tag: string) => { s.sflags[seenKey(s)] = [...seenList(s), tag].join('|'); };

/** What each answer does. */
export const VILLAGE = { edictLegions: -2, edictPopularity: 3, edictAllies: -3, shelveStress: -2, shelveAllies: 2 } as const;
export const BRIGADE = { refuseAllies: 1, permitAllies: -2, clubStability: -2 } as const;
/** A guild of firemen turns into a faction in the city's quarrels: likelier when the empire is unquiet. */
export const brigadeClubOdds = (s: GameState) => clamp(0.45 - s.world.stability / 250, 0.1, 0.45);
export const BATH_COST = 50_000;
export const BATH = { permitAllies: -2, payAllies: -4, payDignitas: 2, refuseAllies: 1 } as const;
export const FOUNDLING = { freeDignitas: 2, freeStanding: -2, keepStanding: 1, keepDignitas: -1 } as const;
export const ROAD = { stopStress: 3, stopPopularity: 4, stopDignitas: 2, rideOnPopularity: -3 } as const;
export const JOKE = { pardonSenate: 4, pardonOpinion: 20, trySenate: -5, tryHouse: -20, exileSenate: -2, exileHouse: -10, exileYears: 10 } as const;

const legions = (s: GameState, d: number) => { s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + d, 0, 100); return `legions' loyalty ${signed(d)}`; };
const senate = (s: GameState, d: number) => { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + d, 0, 100); return `Senate's favour ${signed(d)}`; };
const allies = (s: GameState, d: number) => { adjustWorld(s, 'alliesDiscontent', d); return `allies' discontent ${signed(d)}`; };
const stability = (s: GameState, d: number) => { adjustWorld(s, 'stability', d); return `stability ${signed(d)}`; };
const at = <T>(arr: readonly T[], i: unknown): T => arr[Math.abs(Math.trunc(Number(i) || 0)) % arr.length];

// ————— the variants, chosen when a case comes (never while it is read) —————
const PLACES: readonly { text: string; from: number; to?: number }[] = [
  { text: 'a village in the Fayum, in Egypt', from: 14 },
  { text: 'a village of Phrygia, on an imperial estate beside the high road', from: 14 },
  { text: 'a village of Lydia, on the road down to the coast', from: 14 },
  { text: 'a village of Moesia, on the military road along the Danube', from: 14 },
  { text: 'a village of Galatia, between two posting-stations', from: 14 },
  { text: 'a village of Syria, below a legion\'s camp', from: 14 },
  { text: 'a village on an imperial estate in Africa', from: 14 },
  { text: 'a village of Thrace, by hot springs that every traveller stops for', from: 46 }, // a province from AD 46
  { text: 'a village of Dacia, below the gold mines', from: 107, to: 271 },
];
/** Skaptopara is the village of Thrace: in AD 238 that village's case is the real petition, and it comes once. */
const THRACE = PLACES.findIndex((p) => p.text.startsWith('a village of Thrace'));
/** Villages of the provinces this year that have not yet petitioned this emperor. */
const freePlaces = (s: GameState) => PLACES.map((p, i) => ({ p, i })).filter(({ p, i }) => s.year >= p.from && (p.to === undefined || s.year <= p.to) && !seenInReign(s, `village${i}`)).map(({ i }) => i);
const PLAINTS = [
  'Soldiers and officials passing along the road leave it to quarter themselves on the villagers, and take food and fodder without paying',
  'Soldiers and officials on the road take the villagers\' oxen and carts for the post, and the plough-teams come back lame, or not at all',
  'The soldiers posted to guard the road arrest villagers on any pretext, and let them go for money',
];
const LETTERS = ['brigade', 'bath', 'foundling'] as const;
const NAMES = ['Eutychia', 'Elpis', 'Tyche', 'Zosime', 'Irene'];
const WOES = [
  'her son was taken in the levy, and there is no one left to work her field',
  'a neighbour of great family has moved her boundary stones onto her land, and no magistrate will hear a widow against him',
  'her husband died on the frontier, and the savings he left with the standards have never been paid to her',
  'a tax-gatherer took her ox for a debt she had already paid, and she has the receipt',
];
const MENDS = [
  'Her son comes home with his discharge, signed by you.',
  'The stones go back where they stood, with a centurion to watch them set.',
  'The camp pays out her husband\'s savings to the last denarius, with a letter in your name.',
  'The ox comes home, and the tax-gatherer is asked to explain himself.',
];
const JOKES = [
  'said that Rome is becoming one house, yours, and the citizens had better move to Veii, unless the house gets to Veii first',
  'said that your consuls now hold office so briefly that one of them never once slept in his consulship',
  'recited a couplet about you that ends "may I die if even your mother can love you"',
  'recited a little verse: he would not be Caesar for the world, to tramp about among the Britons and suffer the Scythian frosts',
];
/** Florus' verse on Hadrian's travels needs a Caesar who might tramp among the Britons: not before Claudius took Britain (AD 43). */
const JOKE_FROM = [-999, -999, -999, 43];
const freeJokes = (s: GameState) => JOKES.map((_j, i) => i).filter((i) => s.year >= (JOKE_FROM[i] ?? -999) && !seenInReign(s, `joke${i}`));
/** A man who rules Rome before 27 BC (a civil war won in the Republic) is no emperor yet: the dictator, the master of Rome. */
const republic = (s: GameState) => s.year < -27;
const ruler = (s: GameState) => (republic(s) ? 'the master of Rome' : 'the emperor');

/** Senators an informer might charge for a joke: no magistrate in office or governor, no man of your house or your wife's, no one history has its own plans for. */
export function jokePool(s: GameState): Person[] {
  const pc = player(s);
  const wifeFam = pc.spouseId ? s.people[pc.spouseId]?.familyId : undefined;
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.senator && !p.hist && p.id !== s.playerId
    && p.familyId !== s.playerFamilyId && p.familyId !== wifeFam && !!s.families[p.familyId] && !s.families[p.familyId].isPlayer && age(s, p) >= 25
    && !npcImmune(s, p) && p.id !== s.sflags.prefect && p.id !== s.sflags.courtStoic);
}

type Group = 'village' | 'letter' | 'road' | 'joke';
interface Case { group: Group; can: (s: GameState) => boolean; weight: (s: GameState) => number; make: (s: GameState) => { eventId: string; ctx: Ctx } | undefined }
const CASES: Case[] = [
  { group: 'village', can: (s) => s.year >= 14 && freePlaces(s).length > 0, weight: () => 1,
    make: (s) => {
      const free = freePlaces(s);
      if (s.year === 238 && free.includes(THRACE)) { remember(s, `village${THRACE}`); return { eventId: 'imper_village', ctx: { place: -1, plaint: 0 } }; } // Skaptopara
      const here = pick(s, free);
      remember(s, `village${here}`);
      return { eventId: 'imper_village', ctx: { place: here, plaint: PLAINTS.indexOf(pick(s, PLAINTS)) } };
    } },
  { group: 'letter', can: (s) => LETTERS.some((k) => !seenInReign(s, k)), weight: () => 1,
    make: (s) => {
      const kind = pick(s, LETTERS.filter((k) => !seenInReign(s, k))); // each question once a reign
      remember(s, kind);
      // Pliny governed Bithynia from about 110 until his death there; under Trajan the province and its cities are named
      const pliny = s.year >= 110 && s.year <= 113 && Object.values(s.people).some((p) => p.alive && p.hist === 'pliny');
      const ctx: Ctx = { named: pliny ? 2 : s.year >= 98 && s.year <= 117 ? 1 : 0 };
      if (kind === 'foundling') ctx.name = randInt(s, 0, NAMES.length - 1);
      return { eventId: `imper_${kind}`, ctx };
    } },
  // Hadrian's woman on the road is a story told once of a reign, not a monthly custom
  { group: 'road', can: (s) => !seenInReign(s, 'road'), weight: () => 1,
    make: (s) => { remember(s, 'road'); return { eventId: 'imper_road', ctx: { v: WOES.indexOf(pick(s, WOES)) } }; } },
  // the Senate as a treason court belongs to the first two centuries of the emperors; each joke is told of a reign once
  { group: 'joke', can: (s) => s.year <= 235 && freeJokes(s).length > 0 && jokePool(s).length > 0, weight: (s) => (s.flags.delatores ? 2 : 1),
    make: (s) => {
      const pool = jokePool(s);
      if (!pool.length) return undefined;
      const pid = pick(s, pool).id, v = pick(s, freeJokes(s));
      remember(s, `joke${v}`);
      return { eventId: 'imper_joke', ctx: { pid, v } };
    } },
];

/** Monthly, while you reign: now and then a case only an emperor is brought, never the same kind twice running, and no
 *  petition, letter or joke that this emperor has been brought already. */
export function imperatorMonthly(s: GameState): void {
  // the man on the throne only: a private citizen has his market day instead (nundinae.ts)
  if (s.gameOver || s.pending.length || player(s).exiled || !isPrinceps(s) || isWard(s)) return;
  if (casesHeard(s) >= REIGN_MAX || s.stats.monthsPlayed - (s.flags.imperAt ?? -999) < GAP || !chance(s, MONTHLY)) return;
  const c = weightedPick(s, CASES.filter((x) => x.group !== s.sflags.imperLast && x.can(s)), (x) => x.weight(s));
  const made = c?.make(s);
  if (!c || !made) return;
  s.flags.imperAt = s.stats.monthsPlayed;
  s.flags[reignKey(s)] = casesHeard(s) + 1;
  s.sflags.imperLast = c.group;
  s.pending.push(made);
}

const skaptopara = (c: Ctx) => Number(c.place) === -1;
const named = (c: Ctx) => Number(c.named) >= 1;
const writer = (c: Ctx) => (Number(c.named) === 2 ? 'Pliny, your legate in Bithynia, writes' : named(c) ? 'The governor of Bithynia writes' : 'A governor writes from one of the Greek provinces');
const J = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid)];
const jokerName = (s: GameState, c: Ctx) => { const p = J(s, c); return p ? shortName(p) : 'the senator'; };
const houseOf = (s: GameState, p: Person) => gentes(s.families[p.familyId]?.nomen ?? p.nomen);

const EV: Record<string, EventDef> = {
  imper_village: {
    id: 'imper_village', image: '📜', title: (_s, c) => (skaptopara(c) ? 'The petition of Skaptopara' : 'A village petitions you'),
    valid: (s) => isPrinceps(s),
    text: (_s, c) => (skaptopara(c)
      ? 'Aurelius Pyrrus, a soldier of the Tenth Cohort of your Guard, has brought a petition from his own village, Skaptopara in Thrace, where he owns land. The village lies by hot springs, between two army camps, two miles from a great fair. Soldiers and officials on their way to the springs and the fair leave the high road, quarter themselves on the villagers and take food and fodder without paying. The governors have sent orders, and the orders have been ignored. The village has shrunk from many households to a few. If you do nothing, they write, they will leave the homes of their fathers, and your treasury will lose their taxes.'
      : `A petition has come up to you from ${at(PLACES, c.place).text}. ${at(PLAINTS, c.plaint)}. The villagers have complained to the governor, and nothing has changed. If you do nothing, they write, they will leave the homes of their fathers, and your treasury will lose their taxes.`),
    options: [
      { label: 'Send the usual answer: let them take it to the governor.', hint: () => 'Costs nothing and changes nothing: the governor decides, as before',
        effect: (_s, c) => (skaptopara(c)
          ? 'Your secretary drafts the answer in two lines: a complaint of this kind should be settled by the governor\'s justice, once he has the facts, not by a rescript of the emperor. You sign it. Pyrrus carries a copy home, and the villagers carve the whole exchange, their petition and your answer, on a stone in the village. Whether the soldiers ever paid, nobody recorded.'
          : 'Your secretary drafts the usual line: such complaints belong to the governor\'s justice, not to a rescript of the emperor. You sign it with a hundred others. Whether the soldiers ever pay, nobody records.') },
      { label: 'Write to the governor yourself: any soldier who takes without paying answers to you.',
        hint: () => `Legions' loyalty ${signed(VILLAGE.edictLegions)}; popularity ${signed(VILLAGE.edictPopularity)}; allies' discontent ${signed(VILLAGE.edictAllies)}`,
        effect: (s, c) => fx.join(`Your letter is posted ${skaptopara(c) ? 'at the springs and at the fair' : 'at every station on the road'}. For a season the soldiers pay, and the camps grumble that Caesar takes the peasants' side against his own men.`,
          legions(s, VILLAGE.edictLegions), fx.popularity(s, VILLAGE.edictPopularity), allies(s, VILLAGE.edictAllies)) },
      { label: 'Put it aside.', hint: () => `Stress ${signed(VILLAGE.shelveStress)}; allies' discontent ${signed(VILLAGE.shelveAllies)} (the village empties)`,
        effect: (s) => fx.join('The petition goes into a basket with the rest. A year later the village is half empty, and the tax-gatherers write to ask why.', fx.stress(s, VILLAGE.shelveStress), allies(s, VILLAGE.shelveAllies)) },
    ],
  },
  imper_brigade: {
    id: 'imper_brigade', image: '🔥', title: (_s, c) => (named(c) ? 'A fire brigade for Nicomedia?' : 'A fire brigade?'),
    valid: (s) => isPrinceps(s),
    text: (_s, c) => `${writer(c)}: ${named(c) ? 'while he was away on circuit, a fire ran through Nicomedia and burned many houses and two public buildings, the old men\'s hall and the temple of Isis, though a street runs between them' : 'a fire has run through one of his cities and burned whole streets'}. The wind spread it, and so did the townsmen, who stood and watched: there was not a pump or a bucket in the place. He asks leave to form a guild of craftsmen to fight fires, a hundred and fifty men at most. He will admit no one who is not a craftsman, and so few are easily watched. In the Greek cities, every club ends in politics.`,
    options: [
      { label: 'Refuse: give them pumps and buckets, not a club.', hint: () => `Allies' discontent ${signed(BRIGADE.refuseAllies)} (the city is let down, and the next fire will burn like this one)`,
        effect: (s) => fx.join('You write back that the province, and those cities above all, have been troubled by such clubs: whatever name you give them, men banded together for a common purpose soon become a faction. Let the city buy pumps and buckets, let the householders use them, and let them call on the crowd that gathers.', allies(s, BRIGADE.refuseAllies)) },
      { label: 'Permit it: a hundred and fifty men, and no more.',
        hint: (s) => `Allies' discontent ${signed(BRIGADE.permitAllies)}; ${pct(brigadeClubOdds(s))} the guild turns into a faction in the city's quarrels (stability ${signed(BRIGADE.clubStability)})`,
        effect: (s) => {
          const club = chance(s, brigadeClubOdds(s));
          return fx.join(club ? 'The guild is formed. Within two years the firemen march as a body in every quarrel of the city, and the governor writes again, less happily.' : 'The guild is formed and drilled, and the next fire is out by morning.',
            allies(s, BRIGADE.permitAllies), club ? stability(s, BRIGADE.clubStability) : '');
        } },
    ],
  },
  imper_bath: {
    id: 'imper_bath', image: '🛁', title: (_s, c) => (named(c) ? 'A new bath for Prusa?' : 'A new bath?'),
    valid: (s) => isPrinceps(s),
    text: (_s, c) => `${writer(c)}: the people of ${named(c) ? 'Prusa' : 'one of his towns'} have a bath that is old and filthy, and they beg leave to build a new one. He thinks it can be granted. The money can come from debts he is recovering for the town, and from what the townsmen now spend on oil for the bathers.`,
    options: [
      { label: 'Permit it, so long as no new tax is raised for it.', hint: () => `Allies' discontent ${signed(BATH.permitAllies)}`,
        effect: (s) => fx.join('You write back: if it will not strain the town\'s finances they may have their bath, so long as no new tax is laid on for it and nothing is taken from what they spend on necessities.', allies(s, BATH.permitAllies)) },
      { label: `Pay for it yourself (${fmt(BATH_COST)} denarii), with your name over the door.`,
        hint: () => `−${fmt(BATH_COST)} denarii; allies' discontent ${signed(BATH.payAllies)}; dignitas ${signed(BATH.payDignitas)}`,
        blocked: (s) => (s.player.money < BATH_COST ? `You need ${fmt(BATH_COST)} denarii` : null),
        effect: (s) => fx.join('Your architect goes out with the money and the plans. Two years later the town bathes under your name, in letters a foot high.', fx.money(s, -BATH_COST), allies(s, BATH.payAllies), fx.dignitas(s, BATH.payDignitas)) },
      { label: 'Refuse: let them pay their debts first.', hint: () => `Allies' discontent ${signed(BATH.refuseAllies)}`,
        effect: (s) => fx.join('The townsmen go on washing in the old bath, and grumbling about you in it.', allies(s, BATH.refuseAllies)) },
    ],
  },
  imper_foundling: {
    id: 'imper_foundling', image: '👶', title: () => 'Born free?',
    valid: (s) => isPrinceps(s),
    text: (s, c) => `${writer(c)} with a question, he says, that touches the whole province: the children the Greeks call threptoi, born free, left out to die on the rubbish heaps, and picked up and raised as slaves. One of them, a young woman named ${at(NAMES, c.name)}, has proved she was born free; the man who raised her will let her go only if she repays the cost of her keep for twenty years. ${named(c) ? 'He has found letters of earlier emperors to Achaea and to Sparta, and nothing for Bithynia.' : `He has found rulings of ${republic(s) ? 'the Senate and of earlier governors' : 'earlier emperors'} for other provinces, and nothing for his own.`}`,
    options: [
      { label: 'She is free, and owes nothing for her bread.',
        hint: (s) => `Dignitas ${signed(FOUNDLING.freeDignitas)}; standing with the ${factionName(s, 'optimates')} ${signed(FOUNDLING.freeStanding)} (masters lose slaves without payment)`,
        effect: (s, c) => fx.join(`You write back: freedom is not to be refused to those who claim it on these grounds, nor bought back by repaying what their rearing cost. ${at(NAMES, c.name)} walks out of his house with nothing but her name.`,
          fx.dignitas(s, FOUNDLING.freeDignitas), fx.standing(s, 'optimates', FOUNDLING.freeStanding)) },
      { label: 'She is free, once she has repaid what her rearing cost.', hint: () => 'Nothing changes for you; she will be years paying it',
        effect: (_s, c) => `${at(NAMES, c.name)} goes back to the same house, for wages now, to buy herself out of a debt for her own childhood.` },
      { label: 'Raised a slave, she stays a slave.', hint: (s) => `Standing with the ${factionName(s, 'optimates')} ${signed(FOUNDLING.keepStanding)}; dignitas ${signed(FOUNDLING.keepDignitas)}`,
        effect: (s, c) => fx.join(`${at(NAMES, c.name)} goes back to the loom. Every slave-owner in the province reads your answer with relief.`, fx.standing(s, 'optimates', FOUNDLING.keepStanding), fx.dignitas(s, FOUNDLING.keepDignitas)) },
    ],
  },
  imper_road: {
    id: 'imper_road', image: '🐎', title: () => 'A woman on the road',
    valid: (s) => isPrinceps(s),
    text: (s, c) => `You are riding out with your escort when a woman pushes through to your horse and holds up a petition: ${at(WOES, c.v)}. You tell her you have no time today. She shouts after you, loud enough for the whole column to hear: "${republic(s) ? 'Then stop ruling us!' : 'Then stop being emperor!'}" The column has halted. Everyone is looking at you.`,
    options: [
      { label: 'Turn back, and hear her.', hint: () => `Stress ${signed(ROAD.stopStress)}; popularity ${signed(ROAD.stopPopularity)}; dignitas ${signed(ROAD.stopDignitas)}`,
        effect: (s, c) => fx.join(`You turn your horse, get down on the verge and hear her out while the column stands in the sun. ${at(MENDS, c.v)} By evening the story is everywhere.`,
          fx.stress(s, ROAD.stopStress), fx.popularity(s, ROAD.stopPopularity), fx.dignitas(s, ROAD.stopDignitas)) },
      { label: 'Ride on.', hint: () => `Popularity ${signed(ROAD.rideOnPopularity)}`,
        effect: (s) => fx.join('You ride on. The story reaches the next town before you do.', fx.popularity(s, ROAD.rideOnPopularity)) },
    ],
  },
  imper_joke: {
    id: 'imper_joke', image: '🎭', title: () => 'A joke at dinner',
    valid: (s, c) => { const p = J(s, c); return isPrinceps(s) && !!p?.alive && !p.exiled; },
    text: (s, c) => { const p = J(s, c); return `An informer has charged ${jokerName(s, c)}${p ? `, a senator of the ${houseOf(s, p)},` : ''} with treason. At a dinner, before witnesses, he ${at(JOKES, c.v)}. Everyone laughed, and one of the guests was paid to remember. The consuls have brought the charge before the Senate, and the Senate waits to hear what you want before it votes.${s.flags.delatores ? ' Since you began to reward informers, they bring you every joke in Rome.' : ''}`; },
    options: [
      { label: '"In a free state, tongues should be free." Drop the charge.', hint: (s, c) => `Senate's favour ${signed(JOKE.pardonSenate)}; ${jokerName(s, c)} ${signed(JOKE.pardonOpinion)}`,
        effect: (s, c) => {
          const p = J(s, c)!;
          addOpinion(p, JOKE.pardonOpinion, 'You had a treason charge against him dropped');
          return fx.join('You tell the House that in a free state tongue and mind should be free, and that if the Fathers open this window they will hear nothing else: every private quarrel will be brought to them dressed as treason. The charge is dropped.', senate(s, JOKE.pardonSenate), `${shortName(p)} ${signed(JOKE.pardonOpinion)}`);
        } },
      { label: 'Let the Senate try him.', hint: () => `Senate's favour ${signed(JOKE.trySenate)}; he is condemned and strangled the same day; his house ${signed(JOKE.tryHouse)}`,
        effect: (s, c) => {
          const p = J(s, c)!; const house = houseOf(s, p);
          addRelation(s, p.familyId, JOKE.tryHouse);
          killPerson(s, p, ', strangled in the prison on the sentence of the Senate');
          log(s, `${shortName(p)} is condemned by the Senate for a joke about ${ruler(s)}, and strangled in the prison the same day.`, 'politics');
          return fx.join('You tell the Fathers only that they must do as they think right. They condemn him that afternoon, and he is strangled in the prison before dark. At the next dinner in Rome nobody tells a joke.', senate(s, JOKE.trySenate), `the ${house} ${signed(JOKE.tryHouse)}`);
        } },
      { label: 'Exile him to an island.', hint: () => `Senate's favour ${signed(JOKE.exileSenate)}; he goes into exile for ${JOKE.exileYears} years; his house ${signed(JOKE.exileHouse)}`,
        effect: (s, c) => {
          const p = J(s, c)!; const house = houseOf(s, p);
          addRelation(s, p.familyId, JOKE.exileHouse);
          exileNpc(s, p, JOKE.exileYears);
          log(s, `${shortName(p)} is exiled to an island for a joke about ${ruler(s)}.`, 'politics');
          return fx.join('You let it be known that death would be too much, and nothing too little. He sails for a rock in the Aegean with one slave and his books.', senate(s, JOKE.exileSenate), `the ${house} ${signed(JOKE.exileHouse)}`);
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
