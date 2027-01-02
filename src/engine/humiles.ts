// A life for the man of the street under the emperors (Subura or the ranks, AD 68, 98, 250). The great ladder is shut to
// him; his own has other rungs, and other people hold it: the man who owns the corner, a neighbour's daughter, a freedman
// of Caesar's household who has places in his gift, and, if he goes on standing in the line at the morning reception, Caesar.
//
//  - The patron of the street: a master of the ward (vicomagister), chosen by the neighbours, most often a freedman
//    (Suetonius, Augustus 30; Cassius Dio 55.8.6 for 7 BC).
//  - Places: engine/imperial.ts, the third ladder. Freedmen of the household had places in their gift, and sold some
//    (Suetonius, Vespasian 23, on the attendant whose "brother" had to pay Caesar himself).
//  - A letter to the legions: recruits came with one if they could get it (Pliny, Letters 10.29 f.; P. Mich. VIII 468).
//  - Caesar and a small man: the gold ring as a gift (Tacitus, Histories 1.13; 2.57), money, a fountain for his street.
//
// The scenes run in the story rotation, months apart, and give way to anything already waiting. No dice but the options'.
import { isFreedman } from './libertusState';
import { newToRome } from './house';
import { isCitizen } from './citizenState';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { absMonth } from './courts';
import { reigningPrinceps } from './court';
import { caesarInRome } from './convivaCaesar';
import { isWard } from './childState';
import { marryOwnClass } from './family';
import { ownClassMatches, streetMan } from './ownClass';
import { humbleBorn } from './station';
import { frontierOf, POST_BY_ID, POSTS, postOdds, takePost } from './imperial';
import { giveName, noEnlisting } from './soldierState';
import { callingBlocked, callingRank } from './commerce';
import { CALLINGS } from '../data/trades';
import { isRomanIn, PROVINCES } from '../data/world';
import { imperialNames } from './factionNames';
import { addOpinion, aOrAn, age, player, sgn, shortName } from './util';
import * as fx from './effects';
import { waits } from './primordiaState';
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const n0 = (n: number) => n.toLocaleString('en-US');

/** The effects (the hints read these). */
export const HUM = {
  gap: 8, caesarGap: 3, nameAt: 40, favourAt: 80,
  manMoney: 60, manInfluence: 2, rentMoney: 160, rentPop: -2, ownDig: 1,
  speakInfluence: -2, speakOdds: 0.08,
  stall: 400, letterRegard: 10, noDebt: 1,
  fireHealth: -6, firePop: 5, fireMoney: 300, boxMoney: 200, boxPop: -3,
  tellCaesar: 4, tellPop: -4, foolStress: 3, foolInfluence: 2, foolCaesar: -4, refuseInfluence: -3, payBack: 300,
  bornDig: 3, bornPop: 3, bornCaesar: 4, askInfluence: 2, askCaesar: -2, fountPop: 6, fountCaesar: 2, fountLose: -2,
  ringDig: 10, ringCaesar: -15, purse: 3_000, purseCaesar: -10, streetPop: 12, streetCaesar: -5, nothingDig: 5, nothingCaesar: 5,
} as const;

const free = (s: GameState): boolean => { const pc = player(s); return !s.gameOver && pc.alive && !pc.exiled && s.player.inRome && !isWard(s) && !s.player.command && !s.player.staffPost && !s.player.soldier; };
const caesar = (s: GameState, d: number, why: string): string => { const pr = reigningPrinceps(s); if (!pr) return ''; addOpinion(pr, d, why); return `${shortName(pr)}'s opinion ${sgn(d)}`; };
const pick = <T>(xs: readonly T[], n: number): T => xs[((n % xs.length) + xs.length) % xs.length];
/** a number that stays with the house */
const seed = (s: GameState): number => [...s.playerFamilyId, ...player(s).nomen].reduce((a, c) => a + c.charCodeAt(0), s.player.generation);

const PATRONS = ['Lucius Aufidius Threptus', 'Gaius Clodius Eutychus', 'Aulus Caecina Restitutus', 'Publius Rutilius Faustus', 'Quintus Haterius Primio'];
const patron = (s: GameState): string => s.sflags.humPatronus ?? 'the man on the corner';
const short = (name: string): string => name.split(' ').slice(-1)[0];
/** A freedman of the household carries the name of the emperor who freed him, so he is a reign or two older than his master. */
export function householdName(s: GameState): string {
  const nomen = s.year < 14 ? 'Gaius Julius' : s.year < 41 ? 'Tiberius Julius' : s.year < 80 ? 'Tiberius Claudius' : s.year < 138 ? 'Titus Flavius' : s.year < 180 ? 'Publius Aelius' : 'Marcus Aurelius';
  const name = pick(['Epaphroditus', 'Onesimus', 'Narcissus', 'Abascantus', 'Callistus'].filter((x) => x !== 'Epaphroditus' || s.year > 100), seed(s));
  // Claudius' own secretaries are not to be met again: another common name of the household stands for theirs
  return `${nomen} ${nomen === 'Tiberius Claudius' ? ({ Narcissus: 'Hermes', Callistus: 'Felicio' } as Record<string, string>)[name] ?? name : name}`;
}
const libertus = (s: GameState): string => s.sflags.humLibertus ?? 'the freedman';
/** From Diocletian on the court is elsewhere: the places in Rome are in the gift of the City Prefect's office. */
const office = (s: GameState): string => (s.year >= 284 ? 'the office of the Prefect of the City' : 'Caesar\'s household');

const watchId = (s: GameState): string => (s.player.postsHeld?.includes('vigil') ? 'optio_vigilum' : 'vigil');
const messengerId = (s: GameState): string => (s.player.postsHeld?.includes('viator') ? 'lictor' : 'viator');
const placeBlocked = (s: GameState, id: string): string | null => (s.player.post ? 'You have a place already.' : POST_BY_ID[id].needs(s));
const placeHint = (id: string): string => { const d = POST_BY_ID[id]; return `${d.name} for ${d.years} years: ${n0(d.salary)} denarii a month, dignitas +${d.dignitas}`; };

export function humilesMonthly(s: GameState): void {
  if (s.pending.length || !free(s) || s.era !== 'principate' || !humbleBorn(s)) return;
  const pr = reigningPrinceps(s);
  if (!pr) return;
  const now = absMonth(s), since = now - (s.flags.humAt ?? -1e6), a = age(s, player(s));
  if (a < 17) return;
  const push = (id: string, ctx: Ctx = {}) => { s.flags[id] = now; s.flags.humAt = now; s.pending.push({ eventId: id, ctx }); };
  // Caesar's two scenes: his own, whoever he has become since
  if (since >= HUM.caesarGap && caesarHere(s, pr)) {
    if (s.flags.humNomen === undefined && pr.opinion >= HUM.nameAt) { s.flags.humNomen = now; return push('hum_nomen'); }
    if (s.flags.humNomen !== undefined && s.flags.humGratia === undefined && pr.opinion >= HUM.favourAt) { s.flags.humGratia = now; return push('hum_gratia'); }
  }
  if (!streetMan(s) || since < HUM.gap || s.stats.monthsPlayed < (isFreedman(s) ? 14 : 3)) return; // the freedman's first year is his own
  // a freedman has a patron already
  if (s.flags.hum_patronus === undefined && !isFreedman(s) && !waits(s, 'hum_patronus')) { s.sflags.humPatronus = pick(PATRONS, seed(s)); return push('hum_patronus'); }
  if (s.flags.hum_sponsa === undefined && !waits(s, 'hum_sponsa') && a >= 18 && a <= 50) { const m = ownClassMatches(s, s.playerId)[0]; if (m) return push('hum_sponsa', { bride: m.person.id }); }
  if (s.flags.hum_libertus === undefined && a <= 55 && !waits(s, 'hum_libertus')) { s.sflags.humLibertus = householdName(s); return push('hum_libertus'); }
  if (s.flags.hum_incendium === undefined && s.flags.humMan && now - s.flags.hum_patronus >= 24) return push('hum_incendium');
  if (s.flags.hum_debitum === undefined && s.flags.humDebt && now - s.flags.hum_libertus >= 18) return push('hum_debitum');
}
/** Caesar is in Rome to be stood in line for: not in the year of the four emperors, nor once the court has left the city. */
const caesarHere = (s: GameState, pr: Person): boolean => s.year < 284 && s.year !== 68 && s.year !== 69 && caesarInRome(s, pr);

const bride = (s: GameState, c: Ctx) => ownClassMatches(s, s.playerId).find((m) => m.person.id === c.bride);
const spokenOdds = (o: number): number => Math.min(0.95, o + HUM.speakOdds);
function ask(s: GameState, c: Ctx, spoken: boolean): string {
  const m = bride(s, c);
  if (!m) return 'She has been promised to somebody else.';
  const paid = spoken ? fx.influence(s, HUM.speakInfluence) : '';
  if (!fx.roll(s, spoken ? spokenOdds(m.acceptChance) : m.acceptChance)) return fx.join('Her father turns the cup round in his hands and says that she is young yet, and that he will think about it. He has thought about it', paid);
  return fx.join(marryOwnClass(s, s.playerId, m), paid);
}
/** The best of the places open to him, for a word from Caesar. */
const bestPlace = (s: GameState): string | undefined => POSTS.filter((p) => p.track === 'humble' && !p.needs(s)).sort((a, b) => b.salary - a.salary)[0]?.id;
const soldiered = (s: GameState): boolean => !!s.flags.veteran;
/** Who sees what goes on at the fountain: a man new to Rome has no aunt there. */
const gossip = (s: GameState): string => (newToRome(s) ? 'The woman who sells you bread' : 'Your aunt');
const nameless = (s: GameState): string => (s.player.post ? aOrAn(POST_BY_ID[s.player.post.id].name.toLowerCase()) : s.player.calling ? aOrAn(CALLINGS[s.player.calling.id].name.toLowerCase()) : s.flags.veteran ? 'an old soldier' : 'nobody in particular');

const EV: Record<string, EventDef> = {
  hum_patronus: {
    id: 'hum_patronus', image: '🚪', title: () => 'The Man on the Corner',
    valid: (s) => free(s) && streetMan(s),
    text: (s) => `${patron(s)} was a slave once, and now he owns the block you live in, the bakery under it and half the next street. The neighbours have made him master of the ward, so it is he who sacrifices at the crossroads shrine and settles who may put a stall where. This morning he is sitting outside the bakery with his feet in the sun, and he crooks a finger at you.\n\n"${newToRome(s) ? (isFreedman(s) ? 'I was on the block too, before you were born' : `Not from here, are you? ${soldiered(s) ? 'A soldier, by the way you stand' : 'Nor was I, once'}`) : 'I knew your father'}. You have two hands and you can count. What do you do all day?"`,
    options: [
      { label: 'Ask him to be your patron.', hint: () => `+${HUM.manMoney} denarii, influence +${HUM.manInfluence}; you are his man, and he will expect you when he needs you`,
        effect: (s) => { s.flags.humMan = 1; return fx.join(`${short(patron(s))} says that you may come in the mornings. There is a loaf in it, and sometimes a coin, and when he walks to the Forum you walk behind him`, fx.money(s, HUM.manMoney), fx.influence(s, HUM.manInfluence)); } },
      { label: 'Offer to collect his rents.', hint: () => `+${HUM.rentMoney} denarii; popularity ${sgn(HUM.rentPop)}; you are his man`,
        effect: (s) => { s.flags.humMan = 1; return fx.join('You go up four flights on the first of the month and come down with the money, less what is not there. By the third landing they know your step', fx.money(s, HUM.rentMoney), fx.popularity(s, HUM.rentPop)); } },
      { label: 'Tell him that you manage.', hint: () => `Dignitas ${sgn(HUM.ownDig)}; you owe him nothing`,
        effect: (s) => fx.join('"Good," he says, and shuts his eyes again. He does not seem to mind', fx.dignitas(s, HUM.ownDig)) },
    ],
  },
  hum_sponsa: {
    id: 'hum_sponsa', image: '💍', title: () => 'A Girl from Your Own Street',
    valid: (s, c) => free(s) && streetMan(s) && !!bride(s, c),
    text: (s, c) => { const m = bride(s, c)!; return `${m.person.nomen} is ${age(s, m.person)}, and her father is ${m.station}. You have known her by sight for as long as you have lived here${m.widow ? ', first as a girl and then as another man\'s wife; he died of the fever two summers ago' : ''}. Lately she has been at the fountain at the same hour as you. ${gossip(s)} has noticed it, and so has everybody else.\n\nThe great houses do not know that you exist. This father does, and he has asked ${newToRome(s) ? 'her' : 'your aunt'} what you earn. He could give ${n0(m.dowry)} denarii with her.`; },
    options: [
      { label: 'Go and speak to her father.', hint: (s, c) => { const m = bride(s, c); return m ? `${pct(m.acceptChance)}: you marry, and she brings ${n0(m.dowry)} denarii` : 'She is promised'; }, effect: (s, c) => ask(s, c, false) },
      { label: 'Ask your patron to speak for you.', hidden: (s) => !s.flags.humMan, blocked: (s) => (!s.flags.humMan ? 'You have no patron.' : s.player.influence < -HUM.speakInfluence ? `You need ${-HUM.speakInfluence} influence.` : null),
        hint: (s, c) => { const m = bride(s, c); return m ? `Influence ${sgn(HUM.speakInfluence)}; ${pct(spokenOdds(m.acceptChance))}: you marry, and she brings ${n0(m.dowry)} denarii` : 'She is promised'; }, effect: (s, c) => ask(s, c, true) },
      { label: 'Go to the fountain at another hour.', hint: () => 'Nothing changes; there will be others (Family page)', effect: (s) => newToRome(s) ? 'The woman with the bread says nothing at all for two days, which is the longest she has ever managed' : 'Your aunt says nothing at all for two days, which is the longest she has ever managed.' },
    ],
  },
  hum_libertus: {
    id: 'hum_libertus', image: '📜', title: (s) => (s.year >= 284 ? 'A Clerk with a List' : 'A Freedman of Caesar'),
    valid: (s) => free(s) && streetMan(s),
    text: (s) => `${libertus(s)} belongs to ${office(s)}. He was born a slave and he has a ring and a litter now, and the litter has got stuck in your street. While his bearers argue with a mule he looks you over from the cushions.\n\n"A man your age, standing about," he says. "I have places in my gift. Small ones. I like the people in them to remember who gave them." He has a list with him. He seems to have it with him always.`,
    options: [
      { label: 'Ask for a messenger\'s place.', labelFn: (s) => (messengerId(s) === 'viator' ? 'Ask for a messenger\'s place.' : 'Ask for a place among the lictors.'), blocked: (s) => placeBlocked(s, messengerId(s)), hint: (s) => `${placeHint(messengerId(s))}; you will owe him for it`,
        effect: (s) => { s.flags.humDebt = 1; return fx.join('He writes your name down and asks you to spell it', takePost(s, messengerId(s))); } },
      { label: 'Ask for a place in the watch.', hidden: (s) => s.year < 6, blocked: (s) => placeBlocked(s, watchId(s)), hint: (s) => `${placeHint(watchId(s))}; you will owe him for it`,
        effect: (s) => { s.flags.humDebt = 1; return fx.join('"Can you climb?" he says. You say that you can climb', takePost(s, watchId(s))); } },
      { label: 'Ask for a letter to the legions.', blocked: noEnlisting, hint: (s) => `You enlist and march for ${PROVINCES[sentTo(s)]?.name ?? sentTo(s)}; your officers' regard +${HUM.letterRegard}`,
        effect: (s) => { const line = giveName(s, sentTo(s)); s.player.soldier!.regard += HUM.letterRegard; return fx.join(line, `A letter with a good seal goes with you: your officers' regard +${HUM.letterRegard}`); } },
      { label: 'Ask for the price of a stall.', blocked: (s) => (s.player.calling && callingRank(s.player.calling.xp) > 1 ? 'You are past needing a stall.' : null), hint: () => `+${HUM.stall} denarii, enough to begin in a trade (Actions, Take Up a Calling); you will owe him for it`,
        effect: (s) => { s.flags.humDebt = 1; return fx.join('He counts it out of his own purse and has you sign for it. "I shall not ask for the money," he says', fx.money(s, HUM.stall)); } },
      { label: 'Help them get the mule out, and ask for nothing.', hint: () => `Dignitas ${sgn(HUM.noDebt)}; you owe him nothing`,
        effect: (s) => fx.join('The litter goes off up the hill, tilting. He has forgotten you by the corner, which may be the safest thing', fx.dignitas(s, HUM.noDebt)) },
    ],
  },
  hum_incendium: {
    id: 'hum_incendium', image: '🔥', title: () => 'Fire Under the Bakery',
    valid: (s) => free(s) && !!s.flags.humMan,
    text: (s) => `It begins in the bakery and goes up the stairs. By the time you are in the street the second floor is alight, and people are throwing down mattresses and then themselves. ${cap(patron(s))} is standing in his tunic with no shoes on. He has hold of your arm. His strongbox is in the back room on the ground floor, he says, and he says it several times.\n\nThe woman from the third floor is at her window with two children.`,
    options: [
      { label: 'Go up for the children.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', 6))}: popularity ${sgn(HUM.firePop)} and dignitas +2; otherwise others get them down, and health ${sgn(HUM.fireHealth)}`,
        effect: (s) => (fx.roll(s, fx.checkChance(s, 'martial', 6))
          ? fx.join('You come down with one under each arm and the mother holding your belt. The street talks of nothing else for a month, and in the end even the man with the strongbox does', fx.popularity(s, HUM.firePop), fx.dignitas(s, 2))
          : fx.join('The stairs go under you at the first landing. Two men of the watch get them down with a ladder while you are being carried across the street', fx.health(s, HUM.fireHealth))) },
      { label: 'Go in for the strongbox.', hint: () => `+${HUM.boxMoney} denarii; popularity ${sgn(HUM.boxPop)}`,
        effect: (s) => fx.join('It is hot enough to take the skin off your hands. He opens it in the gutter and counts, and gives you your share there and then. The woman got down by herself. She lives in the next street now, and does not greet you', fx.money(s, HUM.boxMoney), fx.popularity(s, HUM.boxPop)) },
      { label: 'Pull down the shed next door before it catches.', hint: (s) => `Stewardship check ${pct(fx.checkChance(s, 'stewardship', 6))}: you save his other block, and he gives you ${HUM.fireMoney} denarii; otherwise stress +4`,
        effect: (s) => (fx.roll(s, fx.checkChance(s, 'stewardship', 6))
          ? fx.join('Six of you have it down in the time it takes to say so. The fire looks at the gap and stops. In the morning he works out what it would have cost him, and is a while about it', fx.money(s, HUM.fireMoney))
          : fx.join('You have half the roof off when it goes, and the next block goes with it. He rebuilds. They always rebuild', fx.stress(s, 4))) },
    ],
  },
  hum_debitum: {
    id: 'hum_debitum', image: '🤝', title: (s) => `${short(libertus(s))} Remembers You`,
    valid: (s) => free(s) && !!s.flags.humDebt,
    text: (s) => `The same litter, and this time it has stopped on purpose. ${cap(libertus(s))} asks after your health, and then he comes to what he wants. There is a wine-shop on your street where men talk. He would like to know what they say about Caesar, and which of them say it, once a month, nothing written down.\n\n"I did not ask for the money back," he says. "I said that at the time."`,
    options: [
      { label: 'Tell him what they say.', hint: () => `Caesar's opinion ${sgn(HUM.tellCaesar)}; popularity ${sgn(HUM.tellPop)}`,
        effect: (s) => { delete s.flags.humDebt; return fx.join('You give him two names. In the spring one of the men has gone to live with his sister, people say. Nobody sits at your table now unless the others are full', caesar(s, HUM.tellCaesar, 'His freedman spoke well of you'), fx.popularity(s, HUM.tellPop)); } },
      { label: 'Tell him about the price of wine.', hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', 7))}: he grows bored and lets you be, influence ${sgn(HUM.foolInfluence)}; otherwise Caesar's opinion ${sgn(HUM.foolCaesar)} and stress ${sgn(HUM.foolStress)}`,
        effect: (s) => { delete s.flags.humDebt; return fx.roll(s, fx.checkChance(s, 'intrigue', 7))
          ? fx.join('You report for four months on Sabine wine, Falernian, and a quarrel about a dog. In the fifth he sends word that you need not come', fx.influence(s, HUM.foolInfluence))
          : fx.join('He hears you to the end. "I have another man in that wine-shop," he says, "and he tells me that you sit by the door and hear everything"', caesar(s, HUM.foolCaesar, 'His freedman spoke ill of you'), fx.stress(s, HUM.foolStress)); } },
      { label: `Pay him ${HUM.payBack} denarii and be done.`, blocked: (s) => (s.player.money < HUM.payBack ? `You need ${HUM.payBack} denarii.` : null), hint: () => `−${HUM.payBack} denarii; you owe him nothing more`,
        effect: (s) => { delete s.flags.humDebt; return fx.join('He takes it as another man would take a dead mouse. But he takes it', fx.money(s, -HUM.payBack)); } },
      { label: 'Say that you hear nothing.', hint: () => `Influence ${sgn(HUM.refuseInfluence)}`,
        effect: (s) => { delete s.flags.humDebt; return fx.join('"How restful," he says. The curtain drops. Doors that used to open for his name do not open for yours', fx.influence(s, HUM.refuseInfluence)); } },
    ],
  },
  hum_nomen: {
    id: 'hum_nomen', image: '👑', title: () => 'Caesar Learns Your Name',
    valid: (s) => free(s) && !!reigningPrinceps(s),
    text: (s) => { const pr = reigningPrinceps(s)!; return `You have stood in the line at his door so many mornings that the guards nod to you. Today Caesar stops. The slave at his elbow, who knows the name of every man in Rome worth knowing, opens his mouth and has nothing to put in it.\n\n"I see this man every time," ${shortName(pr)} says to him. "Who is he?"\n\nThe slave says that he is ${nameless(s)}. The senators on both sides have turned round to look. Caesar is still waiting, and it is you he is looking at.`; },
    options: [
      { label: 'Tell him your name, and what your father was.', labelFn: (s) => (isFreedman(s) ? 'Tell him your name, and what you were.' : 'Tell him your name, and what your father was.'), hint: () => `Dignitas ${sgn(HUM.bornDig)}, popularity ${sgn(HUM.bornPop)}, his opinion ${sgn(HUM.bornCaesar)}`,
        effect: (s) => fx.join(`You say it without dressing it up. He says it back to you, all of it, and gets it right. "Remember that one," he tells the slave. It is all over your street before you are home`, fx.dignitas(s, HUM.bornDig), fx.popularity(s, HUM.bornPop), caesar(s, HUM.bornCaesar, 'He knows your name')) },
      { label: 'Say your name, and that you want work.', blocked: (s) => (s.player.post ? 'You have a place already.' : bestPlace(s) ? null : 'There is no place open to you.'), hint: (s) => { const id = bestPlace(s); return id ? `${placeHint(id)}; his opinion ${sgn(HUM.askCaesar)}` : 'No place is open to you'; },
        effect: (s) => fx.join('Somebody behind you draws in his breath. Caesar laughs, which he does not often do before breakfast. "At last," he says, "a man who says so." A secretary takes you by the sleeve', takePost(s, bestPlace(s)!), caesar(s, HUM.askCaesar, 'You asked him for work')) },
      { label: 'Tell him that your street has no water.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 7))}: a fountain for your street, popularity ${sgn(HUM.fountPop)} and his opinion ${sgn(HUM.fountCaesar)}; otherwise his opinion ${sgn(HUM.fountLose)}`,
        effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', 7))
          ? fx.join('You tell him how many steps it is, there and back, and what an old woman carries. In the autumn men come with lead pipe. The basin has his name on it, and everybody calls it yours', fx.popularity(s, HUM.fountPop), caesar(s, HUM.fountCaesar, 'You spoke for your street'))
          : fx.join('You get as far as the stairs. "There is a curator of the waters," he says, and the line moves on', caesar(s, HUM.fountLose, 'You held up his morning'))) },
    ],
  },
  hum_gratia: {
    id: 'hum_gratia', image: '👑', title: () => 'What You Will Have of Him',
    valid: (s) => free(s) && !!reigningPrinceps(s),
    text: () => { return `Caesar takes your arm and walks you the length of the colonnade, out of hearing. The whole reception watches you go.\n\n"Every man in that room has asked me for something," he says. "You come, and you say good morning, and you go home to that street of yours. I have begun to wonder what is wrong with you. Ask."`; },
    options: [
      { label: 'Ask for the gold ring.', blocked: (s) => (s.flags.equestrian || player(s).senator ? 'You have it already.' : !isCitizen(s) ? 'For Roman citizens.' : null), hint: () => `You are a knight of Rome, though you have not a knight's fortune: dignitas ${sgn(HUM.ringDig)}, and a knight's posts are open to you; his opinion ${sgn(HUM.ringCaesar)}`,
        effect: (s) => { s.flags.equestrian = 1; return fx.join('He looks at your hand for a moment, as if to see whether it would fit. "They will hate it," he says, nodding at the room, and he does not smile. You have asked for the one thing that he had hoped you would not. The ring is sent the next day. You wear it to the bakery', fx.dignitas(s, HUM.ringDig), caesar(s, HUM.ringCaesar, 'He gave you the gold ring')); } },
      { label: 'Ask for the best place a man like you can have.', hidden: (s) => !!s.player.post || !bestPlace(s), blocked: (s) => (s.player.post ? 'You have a place already.' : bestPlace(s) ? null : 'There is no place open to you.'), hint: (s) => { const id = bestPlace(s); return id ? `${placeHint(id)}; his opinion ${sgn(HUM.purseCaesar)}` : 'No place is open to you'; },
        effect: (s) => fx.join('"Is that all?" he says, and tells a secretary, and the secretary tells another man, who finds that the place fell empty this morning', takePost(s, bestPlace(s)!), caesar(s, HUM.purseCaesar, 'He gave you a place')) },
      { label: 'Ask for money.', hint: () => `+${n0(HUM.purse)} denarii; his opinion ${sgn(HUM.purseCaesar)}`,
        effect: (s) => fx.join('"There," he says. "That is what I thought was wrong with you, and it is not." It comes in a sealed bag, by a slave who waits for a coin of his own', fx.money(s, HUM.purse), caesar(s, HUM.purseCaesar, 'You asked him for money')) },
      { label: 'Ask him to mend your street.', hint: () => `Popularity ${sgn(HUM.streetPop)}; his opinion ${sgn(HUM.streetCaesar)}`,
        effect: (s) => fx.join('Paving, a drain, and a lamp at the crossroads shrine. The old men come out to watch it done, and tell the workmen how. You cannot buy your own bread there for a year', fx.popularity(s, HUM.streetPop), caesar(s, HUM.streetCaesar, 'He mended your street')) },
      { label: 'Say that you like the mornings.', hint: () => `Dignitas ${sgn(HUM.nothingDig)}, his opinion ${sgn(HUM.nothingCaesar)}`,
        effect: (s) => fx.join('He does not say anything for the rest of the colonnade. At the end of it he lets go of your arm. "So did I, once," he says', fx.dignitas(s, HUM.nothingDig), caesar(s, HUM.nothingCaesar, 'You asked him for nothing')) },
    ],
  },
};
Object.assign(EVENTS, EV);

/** Recruits go where there is a war, if there is one on Roman ground, and to the frontier if there is none (R892). */
const sentTo = (s: GameState): string => s.world.wars.filter((w) => PROVINCES[w.province] && isRomanIn(PROVINCES[w.province], s.year)).sort((a, b) => Number(!!b.hist) - Number(!!a.hist))[0]?.province ?? (imperialNames(s) ? frontierOf(s) : QUIET.find((p) => PROVINCES[p] && isRomanIn(PROVINCES[p], s.year)) ?? 'italia');
/** Where the Republic kept its legions in a year without a war. */
const QUIET = ['hispania_citerior', 'macedonia', 'sicilia'];
/** A man of no rank may give his name in any age: under the Republic it could only be done at the outbreak of a great war (R892). */
const mayGive = (s: GameState): boolean => streetMan(s) || (!imperialNames(s) && !player(s).senator && !s.flags.equestrian && s.families[s.playerFamilyId].prestige < 25);
ACTIONS.push({
  id: 'enlist_ranks', name: 'Give Your Name to the Legions', category: 'self',
  desc: 'The recruiting officer\'s table is in the Campus Martius. Twenty years and more under the standards, regular pay, and a road up through the ranks for a man with no other. You leave Rome at once, and any calling lapses.',
  descNow: (s) => (imperialNames(s) ? 'The recruiting officer\'s table is in the Campus Martius. Twenty years and more under the standards, regular pay, and a road up through the ranks for a man with no other. You leave Rome at once, and any calling lapses.' : 'The names are taken on the Capitol, tribe by tribe. You serve for as long as they need you, sixteen campaigns at the most, for pay and a share of what is taken, and there is a road up through the ranks. You leave Rome at once, and any calling lapses.'),
  visible: (s) => mayGive(s) && s.player.inRome && age(s, player(s)) >= 17 && age(s, player(s)) <= 35 && !s.player.soldier && !s.flags.veteran,
  blocked: noEnlisting,
  gain: (s) => `You march for ${PROVINCES[sentTo(s)]?.name ?? sentTo(s)}${s.world.wars.find((w) => w.province === sentTo(s)) ? `, to the war with ${s.world.wars.find((w) => w.province === sentTo(s))!.name},` : ''} as ${s.flags.peregrinus ? 'an auxiliary' : 'a legionary'}.`,
  run: (s) => giveName(s, sentTo(s)),
});

/** The next step a man of the street can truly take, for the Overview: a place he may ask for now, the ranks, a trade, or
 *  the fortune that makes a knight. Undefined for anyone else. */
export function humbleRung(s: GameState): string | undefined {
  if (!streetMan(s) || player(s).exiled || s.player.soldier) return undefined;
  const post = s.player.post;
  const ladder = POSTS.filter((p) => p.track === 'humble');
  if (post) {
    const after = post.id === 'vigil' ? 'optio_vigilum' : post.id === 'viator' || post.id === 'optio_vigilum' ? 'lictor' : post.id === 'lictor' ? 'scriba_q' : undefined;
    return after ? `You serve as ${POST_BY_ID[post.id].name}. Attend to your post: your next rung is ${POST_BY_ID[after].name}, and a man who served well is given it sooner.`
      : 'You hold the best place a man of no family can have in Rome. The next rung is a knight\'s: a fortune of 100,000 denarii, or the gold ring from Caesar\'s hand.';
  }
  const held = s.player.postsHeld ?? [];
  const open = ladder.filter((p) => !p.needs(s)).sort((a, b) => b.salary - a.salary);
  const next = open.find((p) => !held.includes(p.id)) ?? open[0];
  if (next && reigningPrinceps(s)) return `Your next rung is a place as ${next.name} (${n0(next.salary)} denarii a month): petition for it under Actions, Politics (your odds ${pct(postOdds(s, next))}).`;
  if (!noEnlisting(s)) return 'Your next rung may be the army: Give Your Name to the Legions (Actions). A soldier can rise to centurion, and a first spear retires a knight.';
  const trade = !s.player.calling && Object.values(CALLINGS).find((c) => !c.senatorial && !callingBlocked(s, c.id));
  if (trade) return `Your next rung is a trade: take up a calling (Actions). ${trade.name} is open to you now.`;
  return 'Your next rung is a knight\'s fortune: 100,000 denarii in all you own, and the census enrols you.';
}
