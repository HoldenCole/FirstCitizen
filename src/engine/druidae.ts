// The druids (Round 435): Rome and the priests of the Gauls and the Britons, who kept their peoples' law, judged their
// quarrels and taught that the soul does not die but passes into another body (Caesar, Gallic War 6.13–14). Three days
// on which a Roman met them:
// - 61 BC: Diviciacus, a druid and the first man of the Aedui, comes to Rome to ask the Senate for help against the
//   Sequani and the German king Ariovistus they had called in. He alone of the Aeduan nobles had sworn no oath to the
//   victors and given no children as hostages, so he alone could go (Caesar, Gallic War 1.31.9, 6.12.5). Cicero knew
//   him as a guest of his house, a man who claimed the knowledge of nature the Greeks call physiologia and foretold
//   things by augury and by reckoning (Cicero, On Divination 1.90). In the consulship of Messalla and Piso the Senate
//   decreed that whoever held the Province should defend the Aedui and Rome's other friends (Gallic War 1.35.4), and
//   did nothing more.
// - AD 48: Claudius, who abolished the druids' religion among the Gauls, which Augustus had only forbidden to citizens
//   (Suetonius, Claudius 25.5), put to death a Roman knight of the Vocontii for wearing a druid's egg in his bosom at
//   his trial; the druids said the egg won lawsuits and the favour of princes, and that serpents made it from their
//   froth in summer (Pliny, Natural History 29.52–54). Neither writer gives a year: the game sets it in Claudius'
//   censorship, when he heard cases himself.
// - AD 60: Suetonius Paulinus crosses the strait to Mona. Women in black with torches run like Furies through the
//   Britons' ranks, the druids raise their hands to heaven and pour out curses, and the soldiers stand as if their limbs
//   were bound, until their general shames them for fearing a troop of frantic women; the groves are cut down, where
//   the altars ran with captives' blood (Tacitus, Annals 14.29–30). Word of Boudica's rising reaches him there (14.31,
//   told by engine/britannia.ts).
// Each comes once in a game, in its year, to a player who can be there; anyone else hears a line. Diviciacus is written
// into the house's record of the world (engine/exteri.ts), as the envoy you spoke for or the guest who dined with you.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, powerExists } from '../data/powers';
import { foreignOf } from './foreignState';
import { reigningPrinceps } from './court';
import { knowExterus } from './exteri';
import { addOpinion, age, log, player } from './util';
import { chance, clamp } from './rng';
import * as fx from './effects';

const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const den = (n: number): string => `${n.toLocaleString('en-US')} denarii`;

export interface DruidDay {
  id: string;
  year: number;
  /** the month it happens (0 January … 11 December) */
  month: number;
  /** the people whose priests these are (a key of POWER_DEFS), which must stand that year, if any */
  power?: string;
  /** the Caesar (`hist` key) who must reign, if any */
  caesar?: string;
  /** the line everyone else hears */
  away: string;
}

export const DRUID_DAYS: DruidDay[] = [
  // Caesar, Gallic War 1.31, 1.35.4, 6.12; Cicero, On Divination 1.90
  { id: 'dr_diviciacus', year: -61, month: 2, power: 'gauls',
    away: 'Diviciacus, a druid and the first man of the Aedui, has been in Rome asking the Senate for help against the Sequani and the German king Ariovistus. The Senate has decreed that whoever governs the Province shall defend the Aedui and Rome\'s other friends, and done nothing more.' },
  // Suetonius, Claudius 25.5; Pliny, Natural History 29.52–54
  { id: 'dr_anguinum', year: 48, month: 4, caesar: 'claudius_e',
    away: 'Claudius has had a Roman knight of the Vocontii put to death for wearing a druid\'s egg in his bosom at his trial, a charm the druids say wins lawsuits and the favour of princes. The druids\' religion, which Augustus forbade to citizens, Caesar now forbids to everyone.' },
  // Tacitus, Annals 14.29–30
  { id: 'dr_mona', year: 60, month: 3, power: 'britons',
    away: 'Suetonius Paulinus has crossed the strait to Mona, the island of the druids. Women in black ran through the Britons\' ranks with torches, and the druids cursed with their hands raised to heaven, and for a moment the soldiers stood as if bound; then they went in. The groves where the druids read the future in captives\' entrails have been cut down.' },
];

/** The odds and effects (the hints read these). */
export const DRU = {
  minAge: 16, angAge: 25,
  // Diviciacus, 61 BC
  divSpeakRegard: 10, divSpeakDig: 2,
  divDinner: 600, divDinnerRegard: 5, divBirds: 0.5, divBirdsGood: -3, divBirdsBad: 3,
  divForumPop: 3, divForumRegard: -8,
  // the druid's egg, AD 48
  angQuiet: 2,
  angPlead: -2, angPleadMore: -8, angPleadRisk: 0.4, angPleadDig: 2,
  angEggDc: 8, angEggCaesar: 4, angEggDig: 2, angEggFail: -1,
  // Mona, AD 60
  monFirstDc: 9, monFirstDig: 4, monFirstWound: -10,
  monShameDig: 2, monShameStress: -2,
  monSpareRegard: 6, monSpareDig: -1,
} as const;

const dayOf = (id: string): DruidDay => DRUID_DAYS.find((d) => d.id === id)!;
const alive = (s: GameState, key: string): boolean => Object.values(s.people).some((x) => x.hist === key && x.alive);

/** The day can happen this year: its people stand, and its Caesar reigns. */
export function holds(s: GameState, d: DruidDay): boolean {
  if (d.power) {
    const def = POWER_DEFS[d.power];
    if (!def || !powerExists(def, s.year) || s.foreign?.[d.power]?.gone) return false;
  }
  return !d.caesar || reigningPrinceps(s)?.hist === d.caesar;
}

/** Serving in a province this year: a command, a governor's staff, a post, or the ranks of its legions. */
const servesIn = (s: GameState, prov: string): boolean =>
  [s.player.command?.province, s.player.staffPost?.province, s.player.post?.province, s.player.soldier?.province].includes(prov);

/** The player is there: alive, free, not Caesar himself, of age, and where the day happens. */
export function there(s: GameState, d: DruidDay): boolean {
  const pc = player(s);
  if (!pc.alive || pc.exiled || s.princepsId === s.playerId) return false;
  if (d.id === 'dr_mona') return servesIn(s, 'britannia');
  return s.player.inRome && age(s, pc) >= (d.id === 'dr_anguinum' ? DRU.angAge : DRU.minAge);
}
const stillOn = (id: string) => (s: GameState): boolean => holds(s, dayOf(id)) && there(s, dayOf(id));

/** A people's regard for you: "the Gauls' regard for you +10 (12 → 22)". */
function regard(s: GameState, power: string, label: string, d: number): string {
  const f = foreignOf(s, power);
  const before = f.you ?? 0;
  f.you = clamp(Math.round(before + d), -100, 100);
  return `${label} regard for you ${sg(f.you - before)} (${before} → ${f.you})`;
}
const caesar = (s: GameState, d: number): string => {
  const pr = reigningPrinceps(s);
  if (!pr) return '';
  addOpinion(pr, d);
  return `Caesar's opinion ${sg(d)}`;
};
/** Speaking against Caesar: a sure loss of his favour, and a chance of a worse one. */
const risky = (s: GameState, d: number, p: number, more: number): string => {
  const pr = reigningPrinceps(s);
  if (!pr) return '';
  const worse = chance(s, p);
  addOpinion(pr, worse ? d + more : d);
  return worse ? `Caesar's opinion ${sg(d + more)}: he asked afterwards who you were` : `Caesar's opinion ${sg(d)}`;
};
const host = (s: GameState): string => (alive(s, 'cicero') ? 'Cicero, who says' : 'a senator who is his guest-friend, and who says');

const EV: Record<string, EventDef> = {
  dr_diviciacus: {
    id: 'dr_diviciacus', image: '🌿', title: () => 'The Druid of the Aedui', valid: stillOn('dr_diviciacus'),
    text: (s) => `A Gaul with a gold torque at his neck is in Rome, and the city talks of him: Diviciacus, the first man of the Aedui, and one of the druids who keep the Gauls' law and teach that the soul does not die. The Sequani called the German king Ariovistus across the Rhine against his people, and Ariovistus beat them and stayed. Every other Aeduan noble has sworn an oath to the victors and given his children as hostages; Diviciacus alone, bound by neither, has come to beg the Senate for help. He lodges with ${host(s)} the man reads the flight of birds and knows what the Greeks call the nature of things.`,
    options: [
      { label: 'Speak in the House for the Aedui.', blocked: (s) => (player(s).senator ? null : 'Only a senator speaks in the House.'),
        hint: () => `The Gauls' regard for you +${DRU.divSpeakRegard}; Dignitas +${DRU.divSpeakDig}`,
        effect: (s) => {
          knowExterus(s, 'gauls', 'Diviciacus', 'envoy', { note: 'heard you speak for the Aedui in the Senate' });
          return fx.join('The Senate decrees that whoever governs the Province shall defend the Aedui and the other friends of the Roman people, and does nothing more. Diviciacus thanks you all the same, a man who has learned what a decree is worth', regard(s, 'gauls', 'The Gauls\'', DRU.divSpeakRegard), fx.dignitas(s, DRU.divSpeakDig));
        } },
      { label: 'Ask him to dinner, and to read the birds for you.', blocked: (s) => (s.player.money < DRU.divDinner ? 'You cannot spare it.' : null),
        hint: () => `−${den(DRU.divDinner)}; the Gauls' regard for you +${DRU.divDinnerRegard}; at ${pct(DRU.divBirds)} odds the birds fly on the right (Stress ${sg(DRU.divBirdsGood)}), else on the left (Stress ${sg(DRU.divBirdsBad)})`,
        effect: (s) => {
          knowExterus(s, 'gauls', 'Diviciacus', 'guest', { note: 'dined at your house in Rome and read the birds for you' });
          const good = fx.roll(s, DRU.divBirds);
          return fx.join(good
            ? 'He talks of the stars and the size of the world, of rivers and the souls of the dead, and at dawn he stands on your roof and watches the birds come in from the right. Your house will stand, he says'
            : 'He talks of the stars and the size of the world, of rivers and the souls of the dead, and at dawn he stands on your roof and watches a crow go by on the left. He will not say what it means, which is worse than if he had',
          fx.money(s, -DRU.divDinner), regard(s, 'gauls', 'The Gauls\'', DRU.divDinnerRegard), fx.stress(s, good ? DRU.divBirdsGood : DRU.divBirdsBad));
        } },
      { label: 'Say in the Forum that Rome owes nothing to the Gauls who burned it.',
        hint: () => `Popularity +${DRU.divForumPop}; the Gauls' regard for you ${sg(DRU.divForumRegard)}`,
        effect: (s) => fx.join('The crowd remembers the Allia and the Capitol besieged, and cheers you. Diviciacus hears of it the same evening, and says nothing', fx.popularity(s, DRU.divForumPop), regard(s, 'gauls', 'The Gauls\'', DRU.divForumRegard)) },
    ],
  },
  dr_anguinum: {
    id: 'dr_anguinum', image: '🐍', title: () => 'The Serpents\' Egg', valid: stillOn('dr_anguinum'),
    text: () => 'Caesar is hearing cases himself in the Forum, as he likes to, and you are among the men round his tribunal. A Roman knight of the Vocontii, a lawsuit of his own before Caesar, is searched, and something is found in the fold of his toga: a ball the size of a small apple, its rind like gristle and pitted with little cups. The court knows it at once for a druid\'s egg, the charm the Gauls say wins lawsuits and the favour of princes.\n\nClaudius has forbidden the druids\' religion to everyone, as Augustus forbade it to citizens. The knight goes grey. Caesar is looking at the egg with great interest.',
    options: [
      { label: 'Hold your tongue.', hint: () => `Stress +${DRU.angQuiet}`,
        effect: (s) => fx.join('The knight is led away, and put to death before the month is out. The egg, they say, is kept in a box in the palace', fx.stress(s, DRU.angQuiet)) },
      { label: 'Say that it is a charm like any other, and the man a Roman knight.',
        hint: () => `Dignitas +${DRU.angPleadDig}; Caesar's opinion ${sg(DRU.angPlead + DRU.angPleadMore)} at a ${pct(DRU.angPleadRisk)} chance, else ${sg(DRU.angPlead)}`,
        effect: (s) => fx.join('Every man at the tribunal wears something against the evil eye, you say, and nobody has died of it yet. Claudius hears you out, mumbles to his freedmen, and the knight dies all the same; but men remember who spoke', fx.dignitas(s, DRU.angPleadDig), risky(s, DRU.angPlead, DRU.angPleadRisk, DRU.angPleadMore)) },
      { label: 'Ask to hold the egg, and tell the court what the Gauls say of it.',
        hint: (s) => `Learning check (${pct(fx.checkChance(s, 'learning', DRU.angEggDc))}): Caesar's opinion +${DRU.angEggCaesar} and Dignitas +${DRU.angEggDig}; or Dignitas ${sg(DRU.angEggFail)}`,
        effect: (s) => (fx.roll(s, fx.checkChance(s, 'learning', DRU.angEggDc))
          ? fx.join('Serpents make it from their froth in summer and toss it in the air, you say, and a man must catch it in his cloak before it touches the ground and ride for running water, which they will not cross; the druids prove it by binding it in gold and watching it float against the stream. Claudius, who has written the history of the Etruscans, is delighted, and asks where you read it. The knight dies all the same', caesar(s, DRU.angEggCaesar), fx.dignitas(s, DRU.angEggDig))
          : fx.join('You turn it over and can say nothing about it that the court did not know, and a freedman takes it out of your hand. The knight dies all the same', fx.dignitas(s, DRU.angEggFail))) },
    ],
  },
  dr_mona: {
    id: 'dr_mona', image: '🌊', title: () => 'The Island of the Druids', valid: stillOn('dr_mona'),
    text: () => 'Suetonius Paulinus has brought the army to the strait of Mona, the island where the druids keep their groves and the Britons\' fugitives hide. The infantry crosses in flat-bottomed boats built for the shallows; the cavalry fords, or swims beside the horses.\n\nOn the far shore the enemy stands in a dense line, and through it run women in black like Furies, their hair loose, brandishing torches, while the druids stand round with their hands raised to heaven, pouring out curses. In the boats the rowing stops. No one moves.',
    options: [
      { label: 'Be the first man ashore.',
        hint: (s) => `Martial check (${pct(fx.checkChance(s, 'martial', DRU.monFirstDc))}): Dignitas +${DRU.monFirstDig}; or a wound, Health ${sg(DRU.monFirstWound)}`,
        effect: (s) => (fx.roll(s, fx.checkChance(s, 'martial', DRU.monFirstDc))
          ? fx.join('You go over the side into the shallows and up the shingle, and the line behind you comes on with a roar. The groves are cut down by evening, the altars with them', fx.dignitas(s, DRU.monFirstDig))
          : fx.join('You go over the side into the shallows, and a spear takes you in the thigh before you reach the shingle; the men behind carry you up the beach. The groves are cut down by evening, the altars with them', fx.health(s, DRU.monFirstWound))) },
      { label: 'Shout to the men: they are afraid of women and old priests.',
        hint: () => `Dignitas +${DRU.monShameDig}; Stress ${sg(DRU.monShameStress)}`,
        effect: (s) => fx.join('Someone laughs, then a whole boat, and the oars bite again; the general is calling out the same thing from the shore. The line breaks at the water\'s edge, and the groves are cut down by evening', fx.dignitas(s, DRU.monShameDig), fx.stress(s, DRU.monShameStress)) },
      { label: 'Spare the priests who yield, and let the women go.',
        hint: () => `The Britons' regard for you +${DRU.monSpareRegard}; Dignitas ${sg(DRU.monSpareDig)}`,
        effect: (s) => fx.join('When the line breaks you send the druids who throw down their branches to the general under guard, and let the women run into the woods. Paulinus calls it softness. The groves are cut down by evening all the same', regard(s, 'britons', 'The Britons\'', DRU.monSpareRegard), fx.dignitas(s, DRU.monSpareDig)) },
    ],
  },
};

/** Each month: a druids' day due this month comes to a player who is there as a scene, or is told in a line. */
export function druidaeMonthly(s: GameState): void {
  if (s.gameOver) return;
  for (const d of DRUID_DAYS) {
    if (d.year !== s.year || s.month < d.month || s.flags[d.id] !== undefined) continue;
    s.flags[d.id] = s.year;
    if (!holds(s, d)) continue;
    if (there(s, d)) s.pending.push({ eventId: d.id, ctx: {} });
    else if (player(s).alive) log(s, d.away, 'world');
  }
}

Object.assign(EVENTS, EV);
