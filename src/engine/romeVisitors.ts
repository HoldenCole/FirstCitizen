// The world comes to Rome. Kings and envoys from beyond the frontier were a sight of the city, and a man in Rome that
// year saw them for himself: Prusias II of Bithynia in a freedman's cap at the Senate's door (167 BC), the captive
// Caratacus before Claudius (AD 51), two Frisian chiefs taking their seats among the senators in Pompey's theatre
// (AD 58), Tiridates crowned in the Forum (AD 66), and Indian envoys at Trajan's games (AD 107). Each comes once, in its
// year, to a player in Rome while the history still holds (its Caesar reigns, its people stand); a man away from Rome
// hears of it in a line instead. Every choice moves that people's regard for you (foreignState.ts), and some Caesar's.
import type { ForeignPower, GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, powerExists } from '../data/powers';
import { FOREIGN_NEWS } from '../data/foreignNews';
import { foreignOf } from './foreignState';
import { newsMonth } from './foreign';
import { reigningPrinceps } from './court';
import { addOpinion, log, player, sgn } from './util';
import { clamp } from './rng';
import * as fx from './effects';

interface Visit {
  id: string;
  year: number;
  /** the month it comes: its own, or the month after the world's news of it (data/foreignNews.ts) */
  month: number | string;
  power: string;
  /** the Caesar (his `hist` key) whose day it was: no visit when another holds the throne */
  caesar?: string;
  /** the line a man away from Rome hears ('' when the world's news already tells it) */
  away: string;
}
export const VISITS: Visit[] = [
  // Livy 45.44; Polybius 30.18
  { id: 'vis_prusias', year: -167, month: 4, power: 'bithynia', away: 'King Prusias of Bithynia has come to Rome in the cap of a freedman, kissed the threshold of the Senate house and called the senators his saviour gods.' },
  // Tacitus, Annals 12.36–37
  { id: 'vis_caratacus', year: 51, month: 'caratacus', power: 'britons', caesar: 'claudius_e', away: 'Caratacus has been led in chains before Claudius on the parade ground of the Praetorian camp, spoken for his life, and been pardoned with his wife and brothers.' },
  // Tacitus, Annals 13.54
  { id: 'vis_frisii', year: 58, month: 5, power: 'germans', caesar: 'nero_f', away: 'Two chiefs of the Frisii, Verritus and Malorix, shown the sights of Rome, walked down into the orchestra of Pompey\'s theatre and sat among the senators. Nero made them citizens.' },
  // Suetonius, Nero 13; Dio 63.4–6
  { id: 'vis_tiridates', year: 66, month: 'tiridates_rome', power: 'armenia', caesar: 'nero_f', away: '' },
  // Dio 68.15.1
  { id: 'vis_indians', year: 107, month: 6, power: 'india', caesar: 'trajan_f', away: 'Envoys from India have watched Trajan\'s games for the Dacian triumph from the senators\' seats.' },
];
export const VISIT = { prusiasLaugh: -5, prusiasGift: 8, prusiasScorn: -10, carDeath: -10, carPop: 2, carPraise: 3, carSeek: 10, carSeekCaesar: -2, friRoom: 10, friRoomDig: -1, friUsher: -10, friUsherDig: 1, friCheer: 5, tirForum: 3, tirForumYou: 5, tirFeast: 5000, tirFeastYou: 15, tirFeastParthia: 5, indTalk: 10, indMock: -5 };

const monthOf = (v: Visit): number => {
  if (typeof v.month === 'number') return v.month;
  const n = FOREIGN_NEWS.find((x) => x.id === v.month);
  return n ? Math.min(11, newsMonth(n) + 1) : 6;
};
const present = (s: GameState): boolean => { const pc = player(s); return pc.alive && !pc.exiled && s.player.inRome && s.princepsId !== s.playerId; };
const holds = (s: GameState, v: Visit): boolean => {
  const def = POWER_DEFS[v.power];
  if (!def || !powerExists(def, s.year) || s.foreign?.[v.power]?.gone) return false;
  return !v.caesar || reigningPrinceps(s)?.hist === v.caesar;
};

/** Each month: a visit due this month comes to a player in Rome (whatever else waits, unless the month is crowded),
 *  or is told in a line to one away. */
export function visitorsMonthly(s: GameState): void {
  if (s.gameOver) return;
  for (const v of VISITS) {
    if (v.year !== s.year || s.month < monthOf(v) || s.flags[v.id] !== undefined) continue;
    s.flags[v.id] = s.year;
    if (!holds(s, v)) continue;
    if (present(s) && s.pending.length <= 2) s.pending.push({ eventId: v.id, ctx: {} });
    else if (v.away) log(s, v.away, 'world');
  }
}

const nudge = (f: ForeignPower, d: number): number => {
  const before = f.you ?? 0;
  f.you = clamp(before + d, -100, 100);
  return f.you - before;
};
const regard = (s: GameState, power: string, d: number): string => `their regard for you ${sgn(nudge(foreignOf(s, power), d))}`;
const caesar = (s: GameState, d: number): string => {
  const pr = reigningPrinceps(s);
  if (!pr) return '';
  addOpinion(pr, d);
  return `Caesar's opinion ${sgn(d)}`;
};
const senatorOnly = (s: GameState): string | null => (player(s).senator ? null : 'Only a senator has a seat there.');
const stillHolds = (id: string) => (s: GameState) => { const v = VISITS.find((x) => x.id === id)!; return holds(s, v) && present(s); };

const EV: Record<string, EventDef> = {
  vis_prusias: {
    id: 'vis_prusias', image: '🎓', title: () => 'A King in a Freedman\'s Cap', valid: stillHolds('vis_prusias'),
    text: () => 'King Prusias of Bithynia has come to Rome with his son Nicomedes. At the doors of the Senate house he stops, takes off his diadem, puts on the felt cap of a slave lately freed, and kisses the threshold. Inside, he greets the fathers as his saviour gods, and calls himself their freedman.\n\nThe young men on the steps are laughing behind their hands. The old men are deciding what such a king is worth.',
    options: [
      { label: 'Laugh with the young men on the steps.', hint: () => `Bithynia's regard for you ${sgn(VISIT.prusiasLaugh)}; popularity +1`,
        effect: (s) => fx.join('You laugh, and someone tells the king who laughed', fx.popularity(s, 1), regard(s, 'bithynia', VISIT.prusiasLaugh)) },
      { label: 'Vote him the Senate\'s gifts and a house in Rome.', hint: () => `Bithynia's regard for you +${VISIT.prusiasGift}; +1 standing with the Optimates`, blocked: senatorOnly,
        effect: (s) => fx.join('The House gives him a house, gifts and a sacrifice on the Capitol, and you speak for all three. A king who calls himself your freedman is cheap to keep', fx.standing(s, 'optimates', 1), regard(s, 'bithynia', VISIT.prusiasGift)) },
      { label: 'Say aloud that a king who grovels so will betray anyone.', hint: () => `Dignitas +2; Bithynia's regard for you ${sgn(VISIT.prusiasScorn)}`,
        effect: (s) => fx.join('You say it on the steps, loudly enough. It is repeated in the Forum by nightfall, and in Nicomedia within the month', fx.dignitas(s, 2), regard(s, 'bithynia', VISIT.prusiasScorn)) },
    ],
  },
  vis_caratacus: {
    id: 'vis_caratacus', image: '⛓', title: () => 'Caratacus Before Caesar', valid: stillHolds('vis_caratacus'),
    text: () => 'The Praetorian cohorts stand under arms on the parade ground before their camp, and the people crowd in to see the man who fought Rome for nine years. His followers are led past first, then his brothers, his wife and his daughter, all begging. Caratacus does not beg. Before Caesar\'s tribunal he speaks: had he been less great a king, he would have come to Rome as a friend and not a captive; if Rome wishes to rule the world, must the world welcome slavery?\n\nCaesar is moved. The crowd waits to see which way.',
    options: [
      { label: 'Shout for his death with the crowd.', hint: () => `Popularity +${VISIT.carPop}; the Britons' regard for you ${sgn(VISIT.carDeath)}`,
        effect: (s) => fx.join('You shout with the rest. Caesar pardons him all the same, and the Briton looks along the benches as if to remember faces', fx.popularity(s, VISIT.carPop), regard(s, 'britons', VISIT.carDeath)) },
      { label: 'Praise Caesar\'s mercy in the House, as worthy of the Scipios.', hint: () => `Caesar's opinion +${VISIT.carPraise}`, blocked: senatorOnly,
        effect: (s) => fx.join('You compare it to Syphax shown by Scipio and Perseus by Paullus, and the House takes up the comparison. Caesar hears that you made it', caesar(s, VISIT.carPraise)) },
      { label: 'Seek him out afterwards, as one man of rank to another.', hint: () => `The Britons' regard for you +${VISIT.carSeek}; Caesar's opinion ${sgn(VISIT.carSeekCaesar)}`,
        effect: (s) => fx.join('You find him in the house where he is kept, and talk with him of horses and rivers. Word of the visit reaches the Palace, where it is not admired', regard(s, 'britons', VISIT.carSeek), caesar(s, VISIT.carSeekCaesar)) },
      { label: 'Watch, and say nothing.', hint: () => 'Nothing changes', effect: () => 'You watch a king spared, and go home thinking about it' },
    ],
  },
  vis_frisii: {
    id: 'vis_frisii', image: '🎭', title: () => 'Two Frisians in the Orchestra', valid: stillHolds('vis_frisii'),
    text: () => 'Two chiefs of the Frisii, Verritus and Malorix, have come to Rome to plead for their lands on the Rhine, and while they wait for Caesar they are shown the sights. In Pompey\'s theatre they ask who the men in the orchestra are, and are told: the senators, and the envoys of peoples who are brave and loyal to Rome. "No people on earth is braver or more loyal than the Germans," says one of them, and the two walk down and sit among the senators.\n\nThe theatre holds its breath; the senators look at one another.',
    options: [
      { label: 'Make room for them on your bench.', hint: () => `The Germans' regard for you +${VISIT.friRoom}; dignitas ${sgn(VISIT.friRoomDig)}`, blocked: senatorOnly,
        effect: (s) => fx.join('You move along and make room. The crowd cheers the rough, proud gesture, and two Frisians remember the Roman who moved first', fx.dignitas(s, VISIT.friRoomDig), regard(s, 'germans', VISIT.friRoom)) },
      { label: 'Call for the ushers.', hint: () => `Dignitas +${VISIT.friUsherDig}; the Germans' regard for you ${sgn(VISIT.friUsher)}`, blocked: senatorOnly,
        effect: (s) => fx.join('You beckon the ushers, but the crowd is on the Germans\' side and the ushers take their time. The Frisians have seen who called them', fx.dignitas(s, VISIT.friUsherDig), regard(s, 'germans', VISIT.friUsher)) },
      { label: 'Cheer them from the upper seats.', hint: () => `Popularity +1; the Germans' regard for you +${VISIT.friCheer}`,
        effect: (s) => fx.join('You cheer with the theatre. Nero, when he hears of it, makes them both citizens', fx.popularity(s, 1), regard(s, 'germans', VISIT.friCheer)) },
    ],
  },
  vis_tiridates: {
    id: 'vis_tiridates', image: '👑', title: () => 'The Golden Day', valid: stillHolds('vis_tiridates'),
    text: () => 'At dawn the Forum is full: the people in white on every roof, the cohorts in armour around the temples, the senators in their places by the Rostra. Tiridates of Armenia, brother of the King of Kings, comes up between the soldiers, kneels before Caesar on his curule chair, and calls him his god and master. Caesar lifts him up and sets the diadem on his head. The theatre of Pompey is gilded inside and out for the day, and the people call it golden.\n\nHis three thousand Parthian horsemen will be in Rome for weeks, at the treasury\'s cost.',
    options: [
      { label: 'Stand among the senators by the Rostra.', hint: () => `Caesar's opinion +${VISIT.tirForum}; Armenia's regard for you +${VISIT.tirForumYou}`, blocked: senatorOnly,
        effect: (s) => fx.join('You stand in your place in the purple-striped ranks while the world kneels to Rome. Caesar looks along the senators and sees you there', caesar(s, VISIT.tirForum), regard(s, 'armenia', VISIT.tirForumYou)) },
      { label: 'Feast his Parthian horsemen at your house.', hint: () => `−${VISIT.tirFeast.toLocaleString('en-US')} denarii; Armenia's regard for you +${VISIT.tirFeastYou}, Parthia's +${VISIT.tirFeastParthia}`,
        blocked: (s) => (s.player.money < VISIT.tirFeast ? `Needs ${VISIT.tirFeast.toLocaleString('en-US')} denarii.` : null),
        effect: (s) => fx.join('Forty Parthian nobles eat lying down at your tables, admire your silver and drink your wine unmixed. One of them is the king\'s cousin', fx.money(s, -VISIT.tirFeast), regard(s, 'armenia', VISIT.tirFeastYou), regard(s, 'parthia', VISIT.tirFeastParthia)) },
      { label: 'Watch from a rooftop, and count the cost.', hint: () => 'Nothing changes', effect: () => 'You watch the gilded day from a rooftop on the Velia and reckon what it costs: the treasury pays for every horse and every horseman, every day' },
    ],
  },
  vis_indians: {
    id: 'vis_indians', image: '🐘', title: () => 'Envoys from India', valid: stillHolds('vis_indians'),
    text: () => 'Trajan\'s games for the Dacian triumph go on for months, and among the guests in the senators\' seats are envoys from India, dark men in fine white cotton with gold at their ears, who have come by sea from Barygaza and up the Nile. They watch ten thousand gladiators and eleven thousand beasts with polite faces. One of them speaks a little Greek.',
    options: [
      { label: 'Talk with them through an interpreter about pepper and pearls.', hint: () => `India's regard for you +${VISIT.indTalk}`,
        effect: (s) => fx.join('You talk an afternoon away about the monsoon, the pepper coast and the price of pearls at Muziris. They promise to remember your name to their king', regard(s, 'india', VISIT.indTalk)) },
      { label: 'Laugh at their dress with your neighbours.', hint: () => `Popularity +1; India's regard for you ${sgn(VISIT.indMock)}`,
        effect: (s) => fx.join('Your neighbours laugh; the envoy who speaks Greek does not', fx.popularity(s, 1), regard(s, 'india', VISIT.indMock)) },
      { label: 'Watch the games.', hint: () => 'Nothing changes', effect: () => 'You watch the beasts die, and the Indians watching them' },
    ],
  },
};
Object.assign(EVENTS, EV);
