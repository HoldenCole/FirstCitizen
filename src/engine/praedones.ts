// Taken at sea (consultant review 36, proposal 8; R488). R467's captives were men of a lost battle; these are men who
// never stood in one. In the pirates' years a crossing to a province, or out and home on a season abroad, can fall to
// them, once in a life (a student's crossing has its own pirates: engine/peregrinatio.ts).
// - The Cilician pirates grew strong while Rome fought its civil wars and Mithridates paid them (Appian, Mithridatic
//   Wars 92–93). By the 70s BC they had more than a thousand ships, with gilded sterns, purple awnings and silvered
//   oars, and had taken four hundred cities (Plutarch, Pompey 24); they raided Caieta and Misenum and burned the consul's fleet at Ostia (Cicero, On Pompey's Command
//   32–33; Dio 36.22). They took the young Julius Caesar off Pharmacussa near Miletus in 75 BC and asked twenty talents;
//   he told them he was worth fifty, sent his companions to the cities of the coast for the silver, lived thirty-eight
//   days among them as if they were his bodyguard, read them his speeches, and promised to crucify them. Freed, he
//   manned ships at Miletus, caught them at anchor, and crucified them, cutting their throats first because they had
//   treated him well (Plutarch, Caesar 2; Suetonius, Julius 4, 74; Velleius 2.42). Publius Clodius fell into their
//   hands too, and they let him go for fear of Pompey (Dio 36.17.3). Pompey swept the sea in three months of 67 BC,
//   and settled the pirates he spared inland (Plutarch, Pompey 26–28).
// - The Goths and the Borani took ships from the Bosporan harbours in AD 256 and raided the coasts of the Euxine:
//   Pityus, then Trapezus, where they took a great many captives; then Chalcedon, Nicomedia, Nicaea and Prusa (Zosimus
//   1.32–35). In 267–268 the Heruli sailed through the straits and sacked Athens (Dexippus; Historia Augusta, Gallienus
//   13). Gregory the Wonderworker's Canonical Letter rules on the captives of Pontus and on the men who helped the
//   raiders; Cyprian's Christians at Carthage had raised a hundred thousand sesterces to buy back the captives of
//   Numidia in AD 253 (Cyprian, Letter 62).
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import * as fx from './effects';
import { log, player, yearLabel, fullName } from './util';
import { provinceNameIn } from '../data/world';
import { noteJourney } from './iterVitae';

type Ctx = Record<string, string | number>;

/** The tuning, for the hints and the tests. */
export const PRAEDO = {
  /** a crossing's chance of capture: the worst years (75 BC to Pompey's sweep in spring 67), the years before in the
   *  eastern seas and in the western, and the Gothic raids */
  peak: 0.1, eastBefore: 0.04, westBefore: 0.02, goths: 0.08,
  stress: 6, longStress: 10, haggleDiff: 9, haggleShare: 0.6, haggleFail: 1.25, boldShare: 1.5, boldDig: 3, boldPop: 2,
  citiesInf: -3, ultioCost: 2000, ultioDiff: 9, ultioDig: 4, ultioPop: 3, ultioFailStress: 5, letGoStress: -3,
  fleeDiff: 10, fleeDig: 2, fleeHurt: -8, bishopShare: 0.4, bishopStress: 12,
} as const;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const den = (n: number) => `${Math.round(n).toLocaleString('en-US')} denarii`;

/** the eastern seas, where the pirates hunted before their worst years: the provinces, the places of a season and the
 *  courts a guest-friend's season sails to */
const EAST = new Set(['asia', 'cilicia', 'syria', 'aegyptus', 'macedonia', 'athens', 'rhodes', 'delphi', 'troy', 'alexandria',
  'pontus', 'bithynia', 'pergamon', 'cappadocia', 'ptolemies', 'seleucids', 'cretans', 'galatians', 'armenia', 'commagene', 'judaea',
  'nabataeans', 'bosporus', 'achaeans', 'aetolians']);
/** the coasts the Goths' ships reached, and when: the Euxine and Bithynia from 256 (Zosimus 1.32–35), the Aegean coast
 *  of Asia and the Troad from 262, Greece with the Heruli in 267–268 */
const GOTH_SEA: Record<string, [number, number]> = { asia: [256, 268], bosporus: [256, 268], moesia: [256, 268], troy: [262, 268], athens: [267, 268], macedonia: [267, 268], delphi: [267, 268] };

/** The pirates' years: Caesar taken in 75 BC, until Pompey's sweep in the spring of 67. */
const peakYears = (s: GameState): boolean => s.year >= -75 && (s.year < -67 || (s.year === -67 && s.month <= 2));
const pirateYears = (s: GameState): boolean => s.year >= -100 && (s.year < -67 || (s.year === -67 && s.month <= 2));
const gothYears = (s: GameState): boolean => s.year >= 256 && s.year <= 268;
const gothSea = (s: GameState, region: string): boolean => { const r = GOTH_SEA[region]; return !!r && s.year >= r[0] && s.year <= r[1]; };

/** The chance a crossing to or from this sea falls to raiders this year (0 outside their years). */
export function seaRaidOdds(s: GameState, region: string): number {
  if (peakYears(s)) return PRAEDO.peak;
  if (pirateYears(s)) return EAST.has(region) ? PRAEDO.eastBefore : PRAEDO.westBefore;
  if (gothSea(s, region)) return PRAEDO.goths;
  return 0;
}
/** The line a season's destination adds about the raiders at sea, or ''. */
export function seaRaidLine(s: GameState, region: string): string {
  const p = seaRaidOdds(s, region);
  if (!p) return '';
  return gothYears(s) ? ` The Goths' ships are on the sea: ${pct(p)} that a crossing falls to them.` : ` The pirates own the sea: ${pct(p)} that a crossing falls to them.`;
}

/** Taken at sea once in a life (sflags.praedo: the ids of the men taken), here or on a student's crossing (engine/
 *  peregrinatio.ts pereg_pirates, which marks it too). */
export const takenAtSea = (s: GameState): boolean => (s.sflags.praedo ?? '').split(',').includes(s.playerId);
export const markTakenAtSea = (s: GameState): void => { s.sflags.praedo = [...(s.sflags.praedo ?? '').split(',').filter(Boolean), s.playerId].join(','); };

/** What the raiders ask for a man: a fifth of his purse, rounded to 100, from 1,500 denarii (5,000 for a senator) to 20,000. */
export const askOf = (s: GameState): number => clamp(Math.round(s.player.money / 5 / 100) * 100, player(s).senator ? 5000 : 1500, 20000);

/** Where they hold him, and where the map of a life pins it (engine/iterVitae.ts TOWNS). */
function holdOf(s: GameState, region: string): { camp: string; town: string } {
  if (gothYears(s)) return region === 'athens' || region === 'macedonia' || region === 'delphi'
    ? { camp: 'the raiders\' camp on the beach below Athens, among their long ships', town: 'Athens' }
    : { camp: 'the raiders\' camp on the shore by Chalcedon, among their beached long ships', town: 'Chalcedon' };
  // Coracesium held out last against Pompey (Plutarch, Pompey 28); Caesar was held on Pharmacussa; the Cretans
  // harboured the pirates and bought what they took, until Metellus' war of 69–67 BC (Florus 1.42)
  if (['cilicia', 'syria', 'aegyptus', 'alexandria', 'seleucids', 'ptolemies', 'judaea', 'nabataeans', 'commagene'].includes(region)) return { camp: 'their stronghold at Coracesium, on the rocks of the Cilician coast', town: 'Coracesium' };
  if (['asia', 'rhodes', 'troy', 'pergamon', 'bithynia', 'pontus', 'cappadocia', 'galatians', 'armenia', 'bosporus'].includes(region)) return { camp: 'the island of Pharmacussa, off Miletus', town: 'Pharmacussa' };
  return { camp: 'a cove of the Cretan coast where the pirates keep their captives', town: 'Cydonia' };
}

/** A crossing's raiders, if they come: the scene to queue and its ctx, once in a life. `to` names where he sails. */
export function seaRaidScene(s: GameState, region: string, to: string): { eventId: string; ctx: Ctx } | undefined {
  const p = seaRaidOdds(s, region);
  if (!p || takenAtSea(s) || !player(s)?.alive || !chance(s, p)) return undefined;
  markTakenAtSea(s);
  const h = holdOf(s, region);
  return { eventId: gothYears(s) ? 'praedo_gothi' : 'praedo_capti', ctx: { to, camp: h.camp, town: h.town, ask: askOf(s), p: Math.round(p * 100) } };
}
/** Where a province crossing sails to: home to Italy, or out to the province's name. */
export const crossingTo = (s: GameState, prov: string, dir: string): string => (dir === 'home' ? 'Italy' : provinceNameIn(prov, s.year));

const ask = (c: Ctx) => Number(c.ask) || 1500;
const haggleOdds = (s: GameState) => fx.checkChance(s, 'oratory', PRAEDO.haggleDiff);
const citiesOdds = (s: GameState) => clamp(0.3 + (player(s)?.dignitas ?? 0) / 200, 0.3, 0.8);
const ultioOdds = (s: GameState) => fx.checkChance(s, 'martial', PRAEDO.ultioDiff);
const fleeOdds = (s: GameState) => fx.checkChance(s, 'martial', PRAEDO.fleeDiff);

/** He is held: the house's record, the map of a life, and the log. */
function held(s: GameState, c: Ctx, who: string): void {
  noteJourney(s, String(c.town), 'captive', String(c.camp));
  log(s, `${fullName(player(s))} is taken at sea by ${who}, and held at ${String(c.camp)}.`, 'bad');
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(player(s))} was taken at sea by ${who}, and ransomed.`);
}
/** Pay what he can, all of it if his house can raise it. */
const pay = (s: GameState, n: number): string => fx.money(s, -Math.min(s.player.money, Math.round(n / 100) * 100));

const EV: Record<string, EventDef> = {
  praedo_capti: {
    id: 'praedo_capti', image: '⚓', title: () => 'Taken by Pirates',
    valid: (s) => !!player(s)?.alive,
    text: (s, c) => `On the crossing to ${String(c.to)}, two light galleys run your ship down, low and fast, with purple awnings and silvered oars: the Cilicians like to show off what they have taken. One crossing in ${Math.round(100 / (Number(c.p) || 10))} falls to them in these years, and the passengers worth a ransom go aboard their ships. They bring you to ${String(c.camp)}, and their chief names your price: ${den(ask(c))}.${s.year >= -68 && s.year <= -67 ? ' They have just burned the consul\'s fleet in the harbour at Ostia, and they laugh at Roman names.' : ''}`,
    options: [
      { label: 'Send your freedman for the silver, and wait.',
        hint: (_s, c) => `Certain: −${den(ask(c))}, stress +${PRAEDO.stress}; forty days among them, then they set you ashore`,
        blocked: (s, c) => (s.player.money < ask(c) ? `Your house cannot raise ${den(ask(c))}.` : null),
        effect: (s, c) => { held(s, c, 'pirates'); return fx.join(`Your freedman comes back with the silver inside forty days. The pirates count it twice and set you ashore with their compliments`, fx.money(s, -ask(c)), fx.stress(s, PRAEDO.stress)); } },
      { label: 'Bargain with their chief, as one man of business with another.',
        hint: (s, c) => `Oratory check ${pct(haggleOdds(s))}: he takes ${pct(PRAEDO.haggleShare)} of his price (−${den(ask(c) * PRAEDO.haggleShare)}), stress +${PRAEDO.stress}; if not, he raises it by a quarter (−${den(ask(c) * PRAEDO.haggleFail)}, all your house can raise) and keeps you longer, stress +${PRAEDO.longStress}`,
        effect: (s, c) => {
          held(s, c, 'pirates');
          if (fx.roll(s, haggleOdds(s))) return fx.join('The chief enjoys a man who argues, and comes down further than he meant to. You shake hands on it like two merchants at Delos', pay(s, ask(c) * PRAEDO.haggleShare), fx.stress(s, PRAEDO.stress));
          return fx.join('The chief stops smiling. The price goes up by a quarter, and you wait two months in chains for your freedman to scrape it together', pay(s, ask(c) * PRAEDO.haggleFail), fx.stress(s, PRAEDO.longStress));
        } },
      { label: 'Tell them they ask too little for a man like you, and promise to come back and crucify them all.',
        hint: (_s, c) => `You pay half as much again as they asked (−${den(ask(c) * PRAEDO.boldShare)}). Certain: they think you mad, and when the story reaches Rome, Dignitas +${PRAEDO.boldDig} and popularity +${PRAEDO.boldPop}; and you may come back for them`,
        blocked: (s, c) => (s.player.money < ask(c) * PRAEDO.boldShare ? `Your house cannot raise ${den(ask(c) * PRAEDO.boldShare)}.` : null),
        effect: (s, c) => {
          held(s, c, 'pirates');
          s.pending.push({ eventId: 'praedo_ultio', ctx: { camp: String(c.camp), paid: Math.round(ask(c) * PRAEDO.boldShare) } });
          return fx.join('You tell them you are worth far more, order them to keep quiet while you sleep, read them your speeches, and call them barbarians when they do not admire them. They laugh, and call you a madman, and when the silver comes they let you go with real regret. The story is in every house in Rome by winter', fx.money(s, -ask(c) * PRAEDO.boldShare), fx.dignitas(s, PRAEDO.boldDig), fx.popularity(s, PRAEDO.boldPop));
        } },
      { label: 'Send to the cities of the coast: they must ransom a Roman.',
        hint: (s, c) => `${pct(citiesOdds(s))} (better with your Dignitas): the cities pay, and your house owes them, Influence ${PRAEDO.citiesInf}, stress +${PRAEDO.stress}; if not, the silver comes from your own house after all (−${den(ask(c))}, all it can raise), stress +${PRAEDO.longStress}`,
        effect: (s, c) => {
          held(s, c, 'pirates');
          if (fx.roll(s, citiesOdds(s))) return fx.join('The magistrates of three cities find the money between them sooner than offend Rome, and the pirates set you ashore with a receipt', fx.influence(s, PRAEDO.citiesInf), fx.stress(s, PRAEDO.stress));
          return fx.join('The cities plead their own debts to the pirates, the weeks run out, and in the end the silver comes from your own house', pay(s, ask(c)), fx.stress(s, PRAEDO.longStress));
        } },
    ],
  },
  praedo_ultio: {
    id: 'praedo_ultio', image: '⛵', title: () => 'The Promise',
    valid: (s) => !!player(s)?.alive,
    text: (_s, c) => `Ashore at Miletus, with your ransom paid, you have not forgotten what you promised the men of ${String(c.camp)}. The harbour is full of ships whose owners hate the pirates as much as you do, and the governor of the province is three days away and in no hurry.`,
    options: [
      { label: 'Man four ships at Miletus and go back for them before they sail.',
        hint: (s, c) => `Costs ${den(PRAEDO.ultioCost)}. Military check ${pct(ultioOdds(s))}: you take them and their silver (your ransom back, +${den(Number(c.paid) || 0)}), Dignitas +${PRAEDO.ultioDig} and popularity +${PRAEDO.ultioPop}; if not, they have gone, stress +${PRAEDO.ultioFailStress}`,
        blocked: (s) => (s.player.money < PRAEDO.ultioCost ? `You need ${den(PRAEDO.ultioCost)} to hire the ships.` : null),
        effect: (s, c) => {
          const cost = fx.money(s, -PRAEDO.ultioCost);
          if (fx.roll(s, ultioOdds(s))) {
            log(s, `${fullName(player(s))} goes back for the pirates who held him, and crucifies them as he promised.`, 'good');
            return fx.join('You catch them at anchor, still drunk on your silver. You take back every coin and the men with it, and when the governor talks of selling them you crucify them on the shore as you promised them, cutting their throats first, because they treated you well', cost, fx.money(s, Number(c.paid) || 0), fx.dignitas(s, PRAEDO.ultioDig), fx.popularity(s, PRAEDO.ultioPop));
          }
          return fx.join('The island is empty when you reach it: cold ashes, a broken jar, and the marks of keels on the beach', cost, fx.stress(s, PRAEDO.ultioFailStress));
        } },
      { label: 'Let it go: you are alive, and the sea is wide.',
        hint: () => `Stress ${PRAEDO.letGoStress}`,
        effect: (s) => fx.join('You take the first ship home and leave the pirates to Rome\'s admirals', fx.stress(s, PRAEDO.letGoStress)) },
    ],
  },
  praedo_gothi: {
    id: 'praedo_gothi', image: '⚓', title: () => 'The Long Ships',
    valid: (s) => !!player(s)?.alive,
    text: (_s, c) => `On the crossing to ${String(c.to)}, long ships come out of the haze, crammed with Goths and Borani rowing boats the Bosporans gave them. One crossing in ${Math.round(100 / (Number(c.p) || 8))} falls to them in these years. Your ship is taken without a fight, and the passengers are herded to ${String(c.camp)} with the plunder of a dozen towns. Their chief wants silver for a Roman, and he names ${den(ask(c))}.`,
    options: [
      { label: 'Send your freedman to the nearest city to raise your ransom.',
        hint: (_s, c) => `Certain: −${den(ask(c))} (all your house can raise), stress +${PRAEDO.stress + 2}`,
        effect: (s, c) => { held(s, c, 'Gothic raiders'); return fx.join('Your freedman goes from banker to banker in a city half mad with fear, and comes back with the silver. The chief weighs it and lets you go', pay(s, ask(c)), fx.stress(s, PRAEDO.stress + 2)); } },
      { label: 'Slip away from their camp in the dark.',
        hint: (s, c) => `Military check ${pct(fleeOdds(s))}: you get away, Dignitas +${PRAEDO.fleeDig}, stress +${PRAEDO.stress}; if not, a beating (health ${PRAEDO.fleeHurt}), stress +${PRAEDO.longStress}, and your house pays the ransom after all (−${den(ask(c))}, all it can raise)`,
        effect: (s, c) => {
          held(s, c, 'Gothic raiders');
          if (fx.roll(s, fleeOdds(s))) return fx.join('You wait for a night when the guards are drunk on the wine of the towns, and walk out between the ships to the hills. Two days later you reach a Roman post', fx.dignitas(s, PRAEDO.fleeDig), fx.stress(s, PRAEDO.stress));
          return fx.join('A dog barks, and they bring you back with a broken nose. Your house pays for you in the end', fx.health(s, PRAEDO.fleeHurt), fx.stress(s, PRAEDO.longStress), pay(s, ask(c)));
        } },
      { label: 'Wait for the bishop of the town, who is gathering silver to buy back the captives.',
        hint: (_s, c) => `Certain: −${den(ask(c) * PRAEDO.bishopShare)}, your share of the common ransom; a long half-year among them, stress +${PRAEDO.bishopStress}`,
        effect: (s, c) => { held(s, c, 'Gothic raiders'); return fx.join('The bishop\'s people go from house to house for the captives\' silver, and half a year later he comes down to the beach himself to count out the ransom. You walk home with the others', pay(s, ask(c) * PRAEDO.bishopShare), fx.stress(s, PRAEDO.bishopStress)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
