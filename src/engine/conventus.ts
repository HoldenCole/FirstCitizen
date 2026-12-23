// The governor on circuit. Each year a governor went round the assize towns (conventus) of his province to try the cases
// waiting there, with a council (consilium) of his legates, quaestor and friends beside him on the tribunal. Cicero,
// proconsul of Cilicia in 51–50 BC, held the assizes at Laodicea for the dioceses of Cibyra and Apamea and then of
// Synnada, and boasted that the cities paid nothing for him or his staff, not even the hay and firewood the Julian law
// allowed (letters to Atticus 5.16, 5.21, 6.2). Verres, praetor in Sicily in 73–71 BC, sold his verdicts and let his
// tithe-farmers strip the farmers (Cicero, Verrines 2.2–3). Under the Principate a Roman citizen on trial could appeal
// to Caesar, and the Julian law on public violence punished any official who condemned, flogged or killed a citizen who
// had appealed (Digest 48.6.7; Paulus, Sententiae 5.26.1). Festus, procurator of Judaea, spoke with his council and told
// Paul: "You have appealed to Caesar; to Caesar you shall go" (Acts 25:10–12). Pliny, governor of Bithynia-Pontus about
// AD 111, had the Christians who persisted led away to death but marked those who were citizens to be sent to Rome
// (Letters 10.96). After AD 212 nearly every free man was a citizen, and the appeal no longer set a man apart.
//
// While you govern: the year's circuit (ride it all, sit at your seat, or sell the verdicts), a hard case between the
// strong and the weak, and under the emperors a citizen who appeals to Caesar.
import { imperialNames, taxFarmers } from './factionNames';
import type { Faction, GameState } from './types';
import { lateWest } from './galliae';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import * as fx from './effects';
import { addOpinion, fmtMoney, player, sgn, stat } from './util';
import { PROVINCES } from '../data/world';
import { provState } from './provstate';
import { citiesIn } from './provinces';
import { isWinter } from './campaign';
import { reigningPrinceps } from './court';
import { christianStatus } from './faithState';
import { isChristian } from './religionState';

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;

/** The full circuit at your own charge: lictors, clerks, escort and their keep on the road, as Cicero paid his. */
export const CIRCUIT_COST = 3000;
/** A month, once a calendar year, while the circuit is due. */
export const TOUR_CHANCE = 0.12;
/** the assize circuit's openings, taken in turn year by year */
const TOUR_OPENINGS = 4;
export const CASE_CHANCE = 0.03;
/** Months between two hard cases. */
export const CASE_COOLDOWN = 12;
export const APPEAL_CHANCE = 0.01;
/** Months between two appeals to Caesar. */
export const APPEAL_COOLDOWN = 36;
/** Repetundae risk added when the losers of bought verdicts get their complaints to Rome. */
export const EXPOSED_RISK = 15;
/** The Princeps' opinion lost when you refuse a citizen's appeal outright. */
export const REFUSE_OPINION = 10;
/** The Princeps' opinion lost when the man you tried anyway has friends who reach the Palace. */
export const TROUBLE_OPINION = 6;

const wealthOf = (s: GameState) => PROVINCES[s.player.command?.province ?? '']?.wealth ?? 8000;
/** What the litigants of a year's assizes will pay for their verdicts. */
export const verdictTake = (s: GameState) => Math.round((wealthOf(s) * 1.5) / 1000) * 1000;
/** The chance the losers of bought verdicts get their complaints to Rome: a cunning man covers his tracks better. */
export const verdictExposure = (s: GameState) => clamp(0.55 - stat(player(s), 'intrigue') * 0.02, 0.15, 0.55);
/** The strong party's thanks for a verdict in his favour. */
export const caseGift = (s: GameState) => Math.round((wealthOf(s) * 0.8) / 500) * 500;
/** Your council finds a judgement both sides accept: your better of learning and intrigue, +5% for each legate. */
export const consiliumOdds = (s: GameState) =>
  clamp(Math.max(fx.checkChance(s, 'learning', 8), fx.checkChance(s, 'intrigue', 8)) + 0.05 * (s.player.command?.staff?.length ?? 0), 0.05, 0.95);
/** The man you tried in spite of his appeal has friends who reach the Palace (a Christian has fewer of them). */
export const appealTrouble = (s: GameState, c: Ctx) => clamp((c.kind === 'christian' ? 0.35 : 0.5) - (stat(player(s), 'intrigue') - 5) * 0.03, 0.1, 0.6);

// ————————————————— Where the assizes sit —————————————————
const MORE_TOWNS: Record<string, string[]> = {
  syria: ['Antioch', 'Apamea', 'Damascus', 'Tyre'],
  aegyptus: ['Alexandria', 'Pelusium', 'Memphis'],
  pannonia: ['Carnuntum', 'Siscia', 'Poetovio', 'Savaria'],
  britannia: ['Camulodunum', 'Londinium', 'Verulamium'],
  dacia: ['Sarmizegetusa', 'Apulum', 'Napoca'],
  moesia: ['Naissus', 'Tomi', 'Odessus', 'Ratiaria'],
};
/** The towns of the circuit this year (a free city is no part of it: engine/provinces.ts citiesIn). */
export const assizeTowns = (prov: string, year: number): string[] => citiesIn(prov, year) ?? MORE_TOWNS[prov] ?? ['the chief city'];
/** The governor's seat, where a lazy man holds all his court. */
export function seatOf(s: GameState, prov: string): string {
  if (prov === 'asia') return 'Ephesus';
  if (prov === 'africa') return s.year < -27 ? 'Utica' : 'Carthage';
  if (prov === 'hispania_citerior') return s.year < -27 ? 'Carthago Nova' : 'Tarraco';
  if (prov === 'britannia') return s.year < 61 ? 'Camulodunum' : 'Londinium';
  // the praetor sat at Lilybaeum while Syracuse was Hiero's (data/mapRegions.ts LATER_SEATS)
  if (prov === 'sicilia') return s.year < -211 ? 'Lilybaeum' : 'Syracuse';
  return assizeTowns(prov, s.year)[0];
}
const provName = (id: string) => PROVINCES[id]?.name ?? id;
const listOf = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** Since a flag was set, in months played (never set: forever). */
const since = (s: GameState, k: string) => (s.flags[k] === undefined ? Infinity : s.stats.monthsPlayed - s.flags[k]);

/** Under the emperors, before nearly everyone was a citizen, and with a Caesar to appeal to who is not you. */
export const appealPossible = (s: GameState) => s.era === 'principate' && s.year >= -27 && s.year < 212 && !!reigningPrinceps(s);

export function conventusMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || player(s).exiled) return;
  const cmd = s.player.command;
  if (!cmd || s.era === 'civil_war' || cmd.campaign?.siege || cmd.battle) return;
  const def = PROVINCES[cmd.province];
  if (!def || def.theatre || lateWest(s, cmd.province)) return; // after 407 in the West no governor rides a circuit (R709)
  const base = { province: cmd.province };
  if (appealPossible(s) && since(s, 'conventusAppealAt') >= APPEAL_COOLDOWN && chance(s, APPEAL_CHANCE)) {
    s.flags.conventusAppealAt = s.stats.monthsPlayed;
    const christian = s.year >= 64 && christianStatus(s) <= 1 && !isChristian(s) && chance(s, 0.4);
    s.pending.push({ eventId: 'conventus_appeal', ctx: { ...base, town: pick(s, assizeTowns(cmd.province, s.year)), kind: christian ? 'christian' : 'riot' } });
    return;
  }
  // the circuit is due once a year; a general at war rides it only in the winter, as Cicero did after the Amanus
  if (s.flags.conventusTourYear !== s.year && (cmd.months ?? 0) >= 2 && (!cmd.war || isWinter(s)) && chance(s, TOUR_CHANCE)) {
    s.flags.conventusTourYear = s.year;
    // the openings take turns, so a long governorship does not hear the same words every year
    const v = ((s.flags.conventusTourV ?? -1) + 1) % TOUR_OPENINGS;
    s.flags.conventusTourV = v;
    s.pending.push({ eventId: 'conventus_tour', ctx: { ...base, v } });
    return;
  }
  if ((cmd.months ?? 0) >= 1 && since(s, 'conventusCaseAt') >= CASE_COOLDOWN && chance(s, CASE_CHANCE)) {
    s.flags.conventusCaseAt = s.stats.monthsPlayed;
    s.pending.push({ eventId: 'conventus_case', ctx: { ...base, town: pick(s, assizeTowns(cmd.province, s.year)), kind: chance(s, 0.5) ? (s.year < 284 ? 'tithe' : 'guild') : 'land' } });
  }
}

// ————————————————— Effects on the province —————————————————
const here = (s: GameState) => (s.player.command ? provState(s, s.player.command.province) : undefined);
function regard(s: GameState, d: number): string {
  const p = here(s);
  if (p) p.rep = clamp(p.rep + d, -100, 100);
  return `the province's regard ${sgn(d)}`;
}
function unrest(s: GameState, d: number): string {
  const p = here(s);
  if (p) p.unrest = clamp(p.unrest + d, 0, 100);
  return `unrest ${sgn(d)}`;
}
function grip(s: GameState, d: number): string {
  const p = here(s);
  if (p) p.publicani = clamp(p.publicani + d, 0, 100);
  return `the ${taxFarmers(s)}' grip ${sgn(d)}`;
}
function princeps(s: GameState, d: number, why: string): string {
  const pr = reigningPrinceps(s);
  if (pr) addOpinion(pr, d, why);
  return `the Princeps' opinion ${sgn(d)}`;
}
const docket = (s: GameState) => s.player.command?.docket ?? 0;
/** At the seat alone, the cases of the near towns are heard: half the roll, rounded up. */
const seatHeard = (s: GameState) => Math.ceil(docket(s) / 2);
const cases = (n: number) => (n ? `${n} case${n === 1 ? '' : 's'}` : 'no cases');
const fname = (s: GameState, f: Faction) =>
  (imperialNames(s) ? { optimates: 'Traditionalists', populares: 'Courtiers', moderates: 'Silent Benches' } : { optimates: 'Optimates', populares: 'Populares', moderates: 'Silent Benches' })[f];
const tithe = (c: Ctx) => c.kind === 'tithe';
/** From Diocletian no company farms anything here: it is the guilds that come to law, for the sons who will not do what their
 *  fathers did (Theodosian Code 13.5 on the shipmasters, 14.3 on the bakers; the boy and his ship are invented). R613 */
const guild = (c: Ctx) => c.kind === 'guild';
const agents = (s: GameState) => (s.year < 180 ? `the agents of the Roman company that farms ${farmed(s)}. The company says the city owes` : 'the men who collect the harbour dues for Caesar. They say the city owes');
const partners = (s: GameState) => (s.year < 180 ? 'The company\'s partners are Roman knights, with friends in the Senate and on the juries at Rome. Its chief agent mentions, as he leaves, that the company knows how to thank a governor.' : 'The chief of them is a knight, who owes his place to the man that keeps Caesar\'s accounts. He mentions, as he leaves, that his friend knows how to thank a governor.');
const BOY = (town: string) => `Eleven shipmasters of ${town} have come before your tribunal in their good cloaks, against a boy of nineteen called Callistus. His father was the twelfth. He went down off the cape in March, with his ship and four thousand measures of the emperor's corn.\n\nThe guild says that the son of a shipmaster is a shipmaster, with whatever his father left him, and that the law says so, and it does. He must build another ship. If he does not, the eleven must build it for him. "What did he leave me?" says Callistus. "He left me a dog." He has found a place with a stonecutter. He likes it there. He says that stone stays where you put it.\n\nIn the evening the oldest of the eleven comes to your lodging with a gift, and says that it is not a gift, it is for the dog.`;
/** What the Roman company farms: the tithe in the Republic; once Caesar took the direct taxes from them, the dues. */
const farmed = (s: GameState) => (s.year < -47 ? 'the tithe' : 'the harbour dues');
const inProvince = (s: GameState, c: Ctx) => s.player.command?.province === String(c.province);
/** The province's part of a result, last and in brackets, as the assize cases in provinces.ts give it. */
const local = (...xs: string[]) => `(${xs.join(', ')})`;

const EV: Record<string, EventDef> = {
  conventus_tour: {
    id: 'conventus_tour', image: '⚖', title: (_s, c) => `The Assizes of ${provName(String(c.province))}`,
    valid: inProvince,
    text: (s, c) => {
      const prov = String(c.province);
      const n = docket(s);
      const towns = listOf(assizeTowns(prov, s.year));
      const open = [
        `The year's assizes are due. In ${towns} the litigants of ${provName(prov)} have waited since the last circuit: heirs and creditors, cities quarrelling over water and boundaries, a widow with a will, men who have walked three days to stand before the governor's tribunal.`,
        `The towns of the circuit in ${provName(prov)} have sent to ask when the governor's tribunal will come to them: ${towns}. A city wants its boundary stones read again, a moneylender holds a whole village's bond, and two brothers have quarrelled over one olive grove since their father died.`,
        `Your clerk brings the year's circuit roll: ${towns}, and the day each town expects your tribunal. The petitions are piling up in your anteroom already: a will contested by three nephews, a temple that says a city has taken its land, a ship seized for a debt that was paid.`,
        `Deputations from ${towns} have come to settle the dates of the year's assizes in ${provName(prov)}. In every town men wait for the governor's justice, and some for his favour: a murdered steward's kin, fullers against the city that took their water, an heir who swears the will was forged.`,
      ][Number(c.v ?? 0) % TOUR_OPENINGS];
      return `${open}${n ? ` Your clerks count ${cases(n)} on the roll that need you.` : ''}\n\nYou can ride the whole circuit with your lictors and your council, town by town; you can sit in ${seatOf(s, prov)} and let them come to you; or you can ${s.year > -70 ? 'do as Verres did in Sicily, and ' : ''}let it be known that a verdict can be bought.`;
    },
    options: [
      { label: 'Ride the whole circuit, at your own expense.',
        hint: (s) => `−${fmtMoney(CIRCUIT_COST)} denarii (your retinue's keep), health −3, stress +5; ${docket(s) ? `all ${cases(docket(s))} waiting are heard` : 'no cases are waiting'}; the province's regard +8, unrest −3; popularity +2 (the news reaches Rome)`,
        blocked: (s) => (s.player.money < CIRCUIT_COST ? `You need ${fmtMoney(CIRCUIT_COST)} denarii for the road` : null),
        effect: (s) => {
          const n = docket(s);
          if (s.player.command) s.player.command.docket = 0;
          return fx.join(`Weeks in the saddle and on the tribunal, in dust and rain; ${cases(n)} heard, and every town sees the governor with its own eyes`, fx.money(s, -CIRCUIT_COST), fx.health(s, -3), fx.stress(s, 5), fx.popularity(s, 2), local(regard(s, 8), unrest(s, -3)));
        } },
      { label: 'Hold the assizes at your seat, and let them come to you.',
        hint: (s) => `No cost to you; ${docket(s) ? `${seatHeard(s)} of the ${cases(docket(s))} waiting are heard and the far towns wait` : 'no cases are waiting'}; the provincials grumble (the province's regard −4, unrest +2)`,
        effect: (s, c) => {
          const n = seatHeard(s);
          if (s.player.command) s.player.command.docket = Math.max(0, docket(s) - n);
          return fx.join(`You hold court in ${seatOf(s, String(c.province))} and hear ${cases(n)}; the men from the hill towns could not afford the journey`, local(regard(s, -4), unrest(s, 2)));
        } },
      { label: 'Let it be known that verdicts can be bought.',
        hint: (s) => `+${fmtMoney(verdictTake(s))} denarii, written on your record as extortion (+${fmtMoney(verdictTake(s))} denarii, which a prosecutor can use); every case is settled; the province's regard −6; ${pct(verdictExposure(s))} the losers' complaints reach Rome (repetundae risk +${EXPOSED_RISK})`,
        effect: (s) => {
          const take = verdictTake(s);
          const cmd = s.player.command;
          if (cmd) { cmd.extorted += take; cmd.docket = 0; }
          const exposed = fx.roll(s, verdictExposure(s));
          if (exposed) s.player.repetundaeRisk += EXPOSED_RISK;
          const after = exposed ? `The losers club together and send an embassy to Rome with their documents: repetundae risk +${EXPOSED_RISK}` : 'The losers grumble, but nobody sails for Rome this year';
          return fx.join('Your freedman keeps a price list. Heirs are disinherited and debts forgiven by the highest bidder, and every case is settled quickly', fx.money(s, take), `extortion on your record +${fmtMoney(take)} denarii`, `${local(regard(s, -6))}.`, after);
        } },
    ],
  },

  conventus_case: {
    id: 'conventus_case', image: '📜', title: (_s, c) => `A Hard Case at ${c.town}`,
    valid: inProvince,
    text: (s, c) => (guild(c) ? BOY(String(c.town)) : tithe(c)
      ? `At ${c.town} the council of the city stands before your tribunal against ${agents(s)} a third more than it has paid, and wants its magistrates held until it pays; the city says the agents measure with false measures and flog the men who complain. ${partners(s)}`
      : `At the assizes in ${c.town} a smallholder stands before your tribunal in a patched tunic, with his wife and children behind him. The richest man of the district claims his farm under a loan the farmer's father took, which the farmer swears was repaid. The magnate has a sealed bond and an advocate trained in Rome; the farmer has three neighbours who will swear to the boundary stones, and nothing else. That evening the magnate's steward calls at your lodging with a gift.`),
    options: [
      { label: 'Find for the strong.', labelFn: (s, c) => (guild(c) ? 'Find for the guild: he is his father\'s son.' : tithe(c) ? `Find for the ${taxFarmers(s)}: the contract is the contract.` : 'Find for the magnate: a bond is a bond.'),
        hint: (s, c) => (guild(c) ? `+${fmtMoney(caseGift(s))} denarii; standing with the ${fname(s, 'moderates')} +2; the province's regard −5, unrest +3`
          : tithe(c)
          ? `+${fmtMoney(caseGift(s))} denarii; standing with the ${fname(s, 'moderates')} +3; the province's regard −6, the ${taxFarmers(s)}' grip +5`
          : `+${fmtMoney(caseGift(s))} denarii; standing with the ${fname(s, 'optimates')} +2; the province's regard −5, unrest +3`),
        effect: (s, c) => (guild(c)
          ? fx.join('They have a ship half built already, on the slip, and take him to look at it. In May he sails for Rome with corn. He is sick from the harbour mouth to the Tiber, and he comes home again, and he is told that he must go in June', fx.money(s, caseGift(s)), fx.standing(s, 'moderates', 2), local(regard(s, -5), unrest(s, 3)))
          : tithe(c)
          ? fx.join('The magistrates are held in their own council-house until the city pays. The men who took the money remember their friends', fx.money(s, caseGift(s)), fx.standing(s, 'moderates', 3), local(regard(s, -6), grip(s, 5)))
          : fx.join('The farmer and his children leave the land his grandfather cleared. The magnate sends you a silver dinner service', fx.money(s, caseGift(s)), fx.standing(s, 'optimates', 2), local(regard(s, -5), unrest(s, 3)))) },
      { label: 'Find for the weak.', labelFn: (_s, c) => (guild(c) ? 'Let the boy cut stone.' : tithe(c) ? 'Find for the city, and send the agents packing.' : 'Find for the farmer, on his neighbours\' oath.'),
        hint: (s, c) => (guild(c) ? `Popularity +2; the province's regard +6, unrest −2; standing with the ${fname(s, 'moderates')} −2`
          : tithe(c)
          ? `Popularity +2; the province's regard +7, the ${taxFarmers(s)}' grip −5; standing with the ${fname(s, 'moderates')} −3`
          : `Popularity +2; the province's regard +6, unrest −2; standing with the ${fname(s, 'optimates')} −2`),
        effect: (s, c) => (guild(c)
          ? fx.join('He runs all the way back to the yard. The eleven shipmasters stand on the steps and work out what a twelfth of a ship comes to, for each of them, and one of the younger ones says quietly that his own boy can sing', fx.popularity(s, 2), fx.standing(s, 'moderates', -2), local(regard(s, 6), unrest(s, -2)))
          : tithe(c)
          ? fx.join(s.year < 180 ? 'The city votes you a statue; the company writes to its partners in Rome' : 'The city votes you a statue; the collectors write to a friend on the Palatine', fx.popularity(s, 2), fx.standing(s, 'moderates', -3), local(regard(s, 7), grip(s, -5)))
          : fx.join('The farmer kisses your hand on the tribunal steps, and the story goes round every market in the province', fx.popularity(s, 2), fx.standing(s, 'optimates', -2), local(regard(s, 6), unrest(s, -2)))) },
      { label: 'Refer it to your council (consilium), and weigh their opinions.',
        hint: (s) => `Council check ${pct(consiliumOdds(s))} (your better of Learning and Intrigue, +5% for each legate on your staff): a judgement both sides accept (dignitas +3, the province's regard +4); otherwise the council splits and the case drags on (the province's regard −2, stress +4)`,
        effect: (s, c) => (fx.roll(s, consiliumOdds(s))
          ? fx.join(guild(c) ? 'Your council finds an old ruling: a man may pay another to sail for him. A cousin in the next street has always wanted a ship and never had a name for it. Callistus pays him in gravestones' : tithe(c) ? 'Your quaestor goes through the company\'s measures and finds them short; the city pays the honest sum, and the agents are fined for the rest' : 'Your legate finds the old receipt in the town archive; the magnate keeps a strip of pasture for his trouble, and the farmer keeps his farm', fx.dignitas(s, 3), local(regard(s, 4)))
          : fx.join('Your council argues for three days and agrees on nothing. The case is adjourned to next year\'s assizes', fx.stress(s, 4), local(regard(s, -2)))) },
    ],
  },

  conventus_appeal: {
    id: 'conventus_appeal', image: '🏛', title: () => 'Caesarem Appello',
    valid: (s, c) => inProvince(s, c) && !!reigningPrinceps(s),
    text: (_s, c) => (c.kind === 'christian'
      ? `Informers at ${c.town} have brought you a list of names: men and women accused of being Christians. You asked each of them three times, warning them of the penalty. Those who denied it offered incense and wine before the image of the Princeps and were let go; some would not. One of these is a Roman citizen, and when you pronounce on him he says it before the whole court: "I appeal to Caesar." Your council looks at you.`
      : `The leading men of ${c.town} have brought a man before your tribunal and want his life: he stirred up the crowd, they say, profaned their festival and set the city against itself. He has been two days in chains. When you ask whether he will go back to ${c.town} to be tried there, before men who hate him, he stands and answers in Latin, so the whole court hears: "I am a Roman citizen. I stand before Caesar's tribunal, where I ought to be tried. Caesarem appello: I appeal to Caesar." The accusers howl. Your council looks at you.`),
    options: [
      { label: '"You have appealed to Caesar: to Caesar you shall go."',
        hint: () => 'Safe and lawful: he sails for Rome under guard with your report; dignitas +1; his accusers are cheated of their verdict (the province\'s regard −2)',
        effect: (s) => fx.join('You confer with your council and give the old answer. A centurion and four soldiers take him down to the harbour, with your letter to the Palace sealed in a box', fx.dignitas(s, 1), local(regard(s, -2))) },
      { label: 'Refuse the appeal and pass sentence yourself.',
        hint: () => `Against the Julian law on public violence, and the Palace will hear of it: the Princeps' opinion −${REFUSE_OPINION}; the accusers are satisfied (the province's regard +6, unrest −3)`,
        effect: (s, c) => fx.join(c.kind === 'christian' ? 'You rule that a Christian is a Christian, citizen or not, and send him to death with the rest. The informers are pleased. His brother takes ship for Rome the same week' : 'You rule that a riot in your province is a governor\'s business and sentence him. The city cheers. His brother takes ship for Rome the same week', princeps(s, -REFUSE_OPINION, 'He refused a citizen his appeal to me'), local(regard(s, 6), unrest(s, -3))) },
      { label: 'Rule that he appealed too late, and try him all the same.',
        hint: (s, c) => `The province's regard +3; ${pct(appealTrouble(s, c))} his friends reach the Palace (the Princeps' opinion −${TROUBLE_OPINION}, stress +4); otherwise the matter dies quietly`,
        effect: (s, c) => {
          if (fx.roll(s, appealTrouble(s, c))) return fx.join('You try him yourself and relegate him to an island. Before he has landed there a freedman of the Palace writes to ask, very politely, why a citizen\'s appeal was not received', princeps(s, -TROUBLE_OPINION, 'He ignored a citizen\'s appeal to me'), fx.stress(s, 4), local(regard(s, 3)));
          return fx.join('You try him yourself and relegate him to an island. Nobody in Rome asks about him', local(regard(s, 3)));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
