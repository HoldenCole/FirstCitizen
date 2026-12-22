// The king beside you (consultant review 35, proposal 8): allied kings and chiefs who rode with Rome's armies in its great
// wars, and the counsel they gave. Before a chapter of a great war (data/histwars.ts), a man who is with that army (its
// commander, a legate, quaestor or tribune on its general's staff, a man on Caesar's post in its province, or a centurion
// in its ranks) hears a friendly king's counsel, and weighs it by what he knows of the man. He backs it, argues against
// it, or takes a third way, each with the odds stated: the general takes a subordinate's advice only so often (a commander
// decides for himself), and what is taken moves the odds of a chapter of that war (engine/histwars.ts counselShift),
// the king's regard for the house and his court's, and the general's opinion of him. The king joins the house's record
// (engine/exteri.ts). Each counsel comes once in a game, in its war and its year, and never to a man who is not there.
// - Young Jugurtha at Numantia, 134–133 BC: Scipio relied on the Numidian prince in council and in danger; Roman nobles
//   in the camp told him that at Rome everything was for sale, and Scipio warned him to court the friendship of the
//   Roman people, not of single Romans (Sallust, Jugurtha 7–8; Appian, Iberica 89). What he hears moves the odds of
//   the bought peace of 111 BC (Sallust, Jugurtha 29).
// - Masinissa before Zama, 202 BC: he came back to Scipio with 6,000 foot and 4,000 horse; his Numidians and Laelius'
//   horse drove Hannibal's cavalry off the field and came back in time to fall on the rear of his veterans (Polybius
//   15.5.12, 15.9.8, 15.12, 15.14.7–9; Livy 30.29, 30.33–35).
// - Volux, son of Bocchus, 105 BC: escorting Sulla to his father, he found Jugurtha camped across the road; suspected of
//   treachery, he swore he was true and counselled marching straight through Jugurtha's camp by night with himself at
//   Sulla's side, and they passed through (Sallust, Jugurtha 105–107).
// - Diviciacus the Aeduan, 58 BC: when the Aeduan grain did not come, Liscus named Dumnorix, Diviciacus' brother, as the
//   man behind it and behind the flight of the Aeduan horse; Diviciacus begged for him in tears, and Caesar spared him
//   for his brother's sake and set men to watch him (Caesar, Gallic War 1.16–20).
// - Eporedorix the Aeduan, 52 BC: he brought Caesar word at midnight that Litaviccus was turning the Aeduan column on
//   the march; Caesar marched by night, caught the column and showed it the chiefs said to be murdered, and Litaviccus
//   fled to Gergovia (Caesar, Gallic War 7.37–41).
// - Artavasdes of Armenia, 54 BC: he came to Crassus with 6,000 horsemen and promised 10,000 mailed horse and 30,000
//   foot if the army invaded through Armenia, where it would be fed and the hills would blunt the Parthian horse;
//   Crassus went by Mesopotamia, and an Arab chief, Ariamnes (Dio's Augarus), led him off the river into the plain,
//   against the quaestor Cassius' advice (Plutarch, Crassus 19–22; Cassius Dio 40.20–21).
// - Antiochus Epiphanes of Commagene at Jerusalem, AD 70: he came with his "Macedonians", wondered aloud why the Romans
//   were slow to go up to the wall, and was told by Titus, smiling, that the field was open to all; his men went up
//   and came back wounded (Josephus, Jewish War 5.460–465).
import type { GameState, Person, War } from './types';
import { EVENTS, type EventDef, type EventOption } from './events';
import { chance, clamp } from './rng';
import * as fx from './effects';
import { addOpinion, player, shortName } from './util';
import { counselKey, currentChapter } from './histwars';
import { governorOf } from './provstate';
import { foreignOf } from './foreignState';
import { knowExterus, moveRegard, noteExterus } from './exteri';
import { lostChair } from './fastiPassed';
import { HIST_BY_ID, HIST_GENERALS } from '../data/histwars';
import { POWER_DEFS } from '../data/powers';

type Ctx = Record<string, string | number>;
/** Where a man stands in the army: its commander, a man of its general's council, or a soldier of its ranks. */
export type Seat = 'cmd' | 'staff' | 'ranks';

/** One choice of a counsel scene: what a man at the council does, or what a commander does, and what follows. */
interface Way {
  label: string;
  /** the commander's own words, where they differ */
  cmd?: string;
  /** the chance that the council takes a subordinate's advice (a commander's choice is his own: always) */
  heed?: number;
  /** the change to Rome's odds in the chapter(s) when it is taken: [if it goes as hoped, if not, the chance it does] */
  shift: [number, number, number];
  /** the king's own regard for your house, and his court's regard for you */
  regard: number;
  court?: number;
  /** the general's opinion of you when the council takes it, and when it does not (never a commander's) */
  opinion?: [number, number];
  dignitas?: number;
  /** a wound the man risks himself (never a commander): [chance, health] */
  wound?: [number, number];
  /** the line when it is taken, and when the council does not take it */
  done: string;
  undone?: string;
  /** the line of the king's record (exteri.ts) */
  note: string;
}

/** What a counsel scene knows of the man who hears it: whether he commands, and the general's name if not. */
interface View { cmd: boolean; gen: string; quaestor: boolean }

export interface Consilium {
  id: string;
  /** the great war (data/histwars.ts) and the chapter(s) that must be the next to be fought */
  war: string;
  before: string[];
  /** the chapter(s) whose odds the counsel moves (war.chapter; another war's chapter for a counsel that bears later) */
  shifts: string[];
  /** the king, his power (data/powers.ts) and how the house's record knows him */
  power: string;
  who: string;
  role: 'king' | 'met';
  born?: number;
  /** the first year the counsel can come (BC negative), and its last month in the year of a dated battle */
  year: number;
  /** where it was, when that is not the province the war is counted in: Zama is in Africa, and Hannibal's war in Italy */
  province?: string;
  lastMonth?: number;
  /** ...and the first month it can come in that year (Titus sat down before Jerusalem in April AD 70) */
  firstMonth?: number;
  /** the lowest rank (soldier.ts SOLDIER_RANKS) at which a man of the ranks is there: a centurion (3) mostly */
  minRank: number;
  /** the general history gave it, when no man of the game leads */
  general: string;
  title: string;
  image: string;
  text: (v: View) => string;
  ways: [Way, Way, Way];
}

/** The months of the campaigning season, when councils sit before a battle (March to October). */
const SEASON = new Set([2, 3, 4, 5, 6, 7, 8, 9]);
const pct = (p: number) => `${Math.round(p * 100)}%`;
const sg = (n: number) => `${n >= 0 ? '+' : '−'}${Math.abs(Math.round(n * 100))}%`;
const sgn = (n: number) => `${n >= 0 ? '+' : '−'}${Math.abs(n)}`;

// —— the counsels ——
export const CONSILIA: Consilium[] = [
  {
    id: 'jugurtha_numantia', war: 'numantia', before: ['wall', 'fall'], shifts: ['jugurtha.gold'], power: 'numidia', who: 'Jugurtha', role: 'met', born: -160,
    year: -134, minRank: 0, general: 'Scipio', title: 'The Numidian Prince', image: '🏕️',
    text: (v) => `Jugurtha, the nephew of King Micipsa of Numidia, has been in the lines before Numantia since the summer, with the archers, slingers and elephants his uncle sent. He is young and handsome, the first to every danger and wise in council beyond his years. ${v.cmd ? 'You have' : `${v.gen} has`} come to lean on him, and the army likes him. Tonight he sits by your fire and asks you plainly about what the young nobles in the camp keep telling him: that at Rome everything can be bought, and that when his uncle dies the kingdom will go to the man who pays the right Romans for it.`,
    ways: [
      { label: 'Tell him to court the friendship of the Roman people, not of single Romans.', cmd: 'Praise him before the army, then warn him in private to court the Roman people, not single Romans.',
        shift: [0.05, 0.05, 1], regard: 4, dignitas: 1, note: 'was told at Numantia to court the Roman people, not single Romans',
        done: 'He hears you out gravely and thanks you, and you cannot tell what he thinks' },
      { label: 'Tell him what the young men say is true: at Rome, everything is for sale.',
        shift: [-0.05, -0.05, 1], regard: 10, note: 'heard at Numantia from a Roman that Rome was for sale',
        done: 'He laughs, fills your cup and asks the names of the men who matter' },
      { label: 'Tell the general what the young nobles are filling his head with.', cmd: 'Send the young nobles who talk to him back to their tents.',
        shift: [0.03, 0.03, 1], regard: -4, opinion: [3, 3], note: 'learned at Numantia that a Roman had told the general of his talk',
        done: 'The young nobles stop talking to him, and Jugurtha learns who saw to it' },
    ],
  },
  {
    id: 'masinissa_zama', war: 'hannibal', before: ['zama'], shifts: ['hannibal.zama'], power: 'numidia', who: 'Masinissa', role: 'king',
    year: -202, province: 'africa', minRank: 3, general: 'Scipio', title: 'Masinissa in Council', image: '🐎',
    text: (v) => `King Masinissa has come back to the camp with six thousand foot and four thousand Numidian horse, from the kingdom he has won back. At the council before the battle he asks ${v.cmd ? 'you' : v.gen} for the right wing. Let his Numidians chase Hannibal's horsemen off the field, he says, and they will come back in time to fall on the rear of the veterans while the legions hold them in front. He is the finest horseman in Africa, and every Roman in the tent knows what Numidians are like once they are chasing a beaten enemy.`,
    ways: [
      { label: 'Speak for his plan: his horse chase theirs off the field, then come back for the veterans.', cmd: 'Give Masinissa the right wing, and let his horse chase theirs off the field.',
        heed: 0.8, shift: [0.1, -0.05, 0.7], regard: 8, court: 5, opinion: [2, 0], note: 'rode on the right wing at Zama with your house\'s word behind his plan',
        done: 'Masinissa is given the right wing, and he grips your arm as he leaves the tent', undone: 'The council keeps the horse close. Masinissa thanks you all the same' },
      { label: 'Argue that the horse must stay on the wings while the elephants come on.', cmd: 'Keep the Numidians on the wings to guard the legions\' flanks.',
        heed: 0.5, shift: [0.03, 0.03, 1], regard: -6, court: -3, opinion: [1, -1], note: 'was held back at Zama on a Roman\'s advice',
        done: 'The horse are told to hold the wings. Masinissa says nothing, and looks it', undone: 'Masinissa is given his head. He has heard what you said' },
      { label: 'Ask to ride with his horsemen yourself.', cmd: 'Ride the line with him at dawn, before both armies.',
        shift: [0.02, 0.02, 1], regard: 12, court: 6, dignitas: 3, wound: [0.25, -10], note: 'rode beside a Roman of your house at Zama',
        done: 'You ride with the Numidians, and the king laughs to see a Roman keep up' },
    ],
  },
  {
    id: 'volux_bocchus', war: 'jugurtha', before: ['bocchus'], shifts: ['jugurtha.bocchus'], power: 'mauri', who: 'Volux', role: 'met',
    year: -106, minRank: 3, general: 'Sulla', title: 'The King\'s Son on the Road', image: '🌙',
    text: (v) => `On the road to King Bocchus ${v.cmd ? 'your column' : 'the envoy\'s column'} is met by his son Volux with a thousand horsemen. On the fifth day the scouts come in: Jugurtha is camped across the road, close by, with his own army. The officers look at Volux, and some of them say aloud what all of them think, that the king's son has brought you here to sell you. Volux swears by his gods that he is true. His counsel: march straight through Jugurtha's camp tonight, openly, with himself riding at the head of the column, and Jugurtha will not dare to touch you while the son of Bocchus is with you.`,
    ways: [
      { label: 'Back Volux: march through Jugurtha\'s camp tonight.', cmd: 'March through Jugurtha\'s camp tonight, with Volux at your side.',
        heed: 0.6, shift: [0.1, -0.08, 0.8], regard: 10, court: 5, opinion: [2, -1], note: 'rode through Jugurtha\'s camp with your house\'s word that he was true',
        done: 'The column marches through the Numidian fires in the dark with Volux at its head, and not a spear is thrown', undone: 'The column waits for day. Volux swallows the insult, and remembers who stood by him' },
      { label: 'Demand a hostage of Volux before the column goes a step further.', cmd: 'Demand a hostage of Volux before you go a step further.',
        heed: 0.7, shift: [0.04, 0.04, 1], regard: -6, court: -3, opinion: [1, 0], note: 'was made to give a hostage before the Romans would trust him',
        done: 'Volux gives his own cousin as a hostage, coldly, and the column goes on by daylight', undone: 'No one will insult the king\'s son. Volux has heard what you asked' },
      { label: 'Warn that Volux is leading the column into Jugurtha\'s hands.', cmd: 'Turn the column back to the coast.',
        heed: 0.4, shift: [-0.06, -0.06, 1], regard: -12, court: -5, opinion: [3, 1], note: 'was called a traitor by a Roman on the road to his father',
        done: 'The column turns back for the coast. The king hears why, and waits another season', undone: 'The column goes on, with your doubt. Volux knows who called him a traitor' },
    ],
  },
  {
    id: 'diviciacus_helvetii', war: 'gaul', before: ['helvetii'], shifts: ['gaul.helvetii'], power: 'gauls', who: 'Diviciacus', role: 'king',
    year: -58, minRank: 3, general: 'Caesar', title: 'Diviciacus Pleads for His Brother', image: '🌾',
    text: (v) => `The grain the Aedui promised has not come, and the army's ration runs out in two days. Pressed in council, the Aeduan magistrate Liscus names the man behind it: Dumnorix, Diviciacus' own brother, who holds the Aeduan taxes, keeps a band of horsemen at his own cost, has married a Helvetian, and began the flight of the Aeduan horse in the skirmish a few days ago. Diviciacus comes to ${v.cmd ? 'you' : v.gen} in tears. He raised his brother up himself, he says; if Rome punishes him, all Gaul will say it was his doing, and the Aedui will turn from him.`,
    ways: [
      { label: 'Speak for mercy: spare Dumnorix for his brother\'s sake, and set men to watch him.', cmd: 'Spare Dumnorix for his brother\'s sake, and set men to watch him.',
        heed: 0.8, shift: [0.06, -0.04, 0.75], regard: 10, court: 6, opinion: [1, 0], note: 'had his brother spared with your house\'s word behind him',
        done: 'Dumnorix is called in, told what is known, forgiven for his brother\'s sake and watched from then on. Diviciacus takes your hand', undone: 'It is decided without you. Diviciacus heard you speak' },
      { label: 'Argue that Dumnorix must be punished, as a lesson to the Aedui.', cmd: 'Punish Dumnorix as a lesson to the Aedui.',
        heed: 0.3, shift: [0.04, 0.04, 1], regard: -15, court: -8, note: 'heard a Roman of your house ask for his brother\'s punishment',
        done: 'Dumnorix is put in chains, and the Aeduan grain comes at once. Diviciacus does not look at you again', undone: 'Dumnorix is forgiven for Diviciacus\' sake. Diviciacus knows what you asked' },
      { label: 'Warn the general to keep Dumnorix\'s horsemen out of the line on the day.', cmd: 'Keep Dumnorix\'s horsemen out of the line on the day.',
        heed: 0.7, shift: [0.03, 0.03, 1], regard: -3, opinion: [2, 0], note: 'saw his brother\'s horsemen kept out of the line on a Roman\'s advice',
        done: 'Dumnorix\'s horsemen are sent to guard the baggage', undone: 'The Aeduan horse keep their place on the flank' },
    ],
  },
  {
    id: 'eporedorix_revolt', war: 'gaul', before: ['revolt'], shifts: ['gaul.revolt'], power: 'gauls', who: 'Eporedorix', role: 'met',
    year: -52, minRank: 3, general: 'Caesar', title: 'A Warning at Midnight', image: '🔥',
    text: () => 'At midnight a young Aeduan noble, Eporedorix, who commands horsemen in the camp, is brought to your tent. Litaviccus is leading ten thousand Aeduan foot to join the army, he says, and on the road he has told them the Romans murdered their chiefs who serve with the horse. They are killing the Roman citizens who march with them, and at dawn they will turn for the Arvernians. Eporedorix and his friend Viridomarus are among the chiefs said to be dead.',
    ways: [
      { label: 'Wake the general now.', cmd: 'March tonight with four legions and all the horse.',
        heed: 0.75, shift: [0.08, 0.08, 1], regard: 8, court: 5, opinion: [3, -1], note: 'brought word of Litaviccus to the Romans by night, and your house believed him',
        done: 'The army marches twenty-five miles in the dark and finds the Aeduan column on the road. The "murdered" chiefs ride out in front of it, and the column lays down its arms. Litaviccus escapes to Gergovia', undone: 'No one will move on a Gaul\'s word in the night. In the morning the column is gone' },
      { label: 'Ride out with Eporedorix to the column yourself, and show them the chiefs alive.', cmd: 'Send Eporedorix and the chiefs ahead of the army to show themselves to the column.',
        shift: [0.1, -0.02, 0.55], regard: 12, court: 6, dignitas: 3, wound: [0.3, -10], note: 'rode out with a Roman of your house to show the Aedui their chiefs alive',
        done: 'The chiefs the column thinks are dead ride out through the dark' },
      { label: 'Send a rider of your own to look before you wake anyone.', cmd: 'Send scouts to look before you march.',
        shift: [0.04, 0.04, 1], regard: -2, note: 'waited while a Roman sent to see whether his word was true',
        done: 'The rider is back before dawn: it is all as Eporedorix said, and the army marches with half a night lost' },
    ],
  },
  {
    id: 'artavasdes_carrhae', war: 'carrhae', before: ['desert'], shifts: ['carrhae.desert', 'carrhae.carrhae'], power: 'armenia', who: 'Artavasdes II', role: 'king',
    year: -54, minRank: 3, general: 'Crassus', title: 'Two Roads to Parthia', image: '👑',
    text: (v) => `King Artavasdes of Armenia has ridden into the camp with six thousand horsemen, his own guard. If ${v.cmd ? 'you' : v.gen} will invade Parthia by way of Armenia, he promises ten thousand mailed horsemen and thirty thousand foot at his own cost: the army will be fed all the way, and in the hills the Parthian horse will be useless. But ${v.cmd ? 'your own mind has been running' : 'the general\'s mind runs'} on the road across Mesopotamia, and an Arab chief named Ariamnes, who once did Pompey a service, says the Parthians are running with their treasure and the short road over the plain will catch them. ${v.quaestor ? 'You and the other officers who know the country' : 'The officers who know the country'} would keep to the Euphrates.`,
    ways: [
      { label: 'Speak for the king\'s road through Armenia.', cmd: 'Take the king\'s road through Armenia.',
        heed: 0.2, shift: [0.12, 0.12, 1], regard: 10, court: 6, opinion: [2, -2], note: 'offered Rome the road through Armenia, and a Roman of your house took his side',
        done: 'To the army\'s astonishment the eagles turn north for the Armenian hills, and Artavasdes\' horsemen ride beside them', undone: 'The general will not leave the men he garrisoned in the Mesopotamian towns. Artavasdes rides home, and remembers who took his side' },
      { label: 'Speak for the river road.', cmd: 'Keep to the Euphrates.',
        heed: 0.35, shift: [0.07, 0.07, 1], regard: 2, opinion: [1, -1], note: 'saw a Roman of your house take the river road\'s side against the Arab',
        done: 'The army keeps to the river, slow and well fed', undone: 'The general laughs at the caution of the men who know the country, and at yours' },
      { label: 'Back the general\'s plan, and the Arab\'s short road.', cmd: 'Take the short road over the plain with the Arab as guide.',
        shift: [-0.06, -0.06, 1], regard: -6, court: -4, opinion: [4, 4], note: 'rode home slighted when the Romans chose the Arab\'s road',
        done: 'The army turns off the river behind Ariamnes, and Artavasdes rides home' },
    ],
  },
  {
    id: 'antiochus_jerusalem', war: 'jewish', firstMonth: 4, before: ['jerusalem'], shifts: ['jewish.jerusalem'], power: 'commagene', who: 'Antiochus Epiphanes', role: 'met',
    year: 70, lastMonth: 6, minRank: 3, general: 'Titus', title: 'The Macedonians of Commagene', image: '🛡️',
    text: (v) => `Antiochus Epiphanes, the son of the king of Commagene, has come up to the siege with a guard of young men he calls his Macedonians: all of an age, tall, and armed and drilled in the Macedonian way. He says before the officers that he cannot understand why the Romans are so slow to go up to the wall. ${v.cmd ? 'You smile and tell him the field is open to all. He asks whether any of your officers will go up with his Macedonians.' : `${v.gen} smiles and says the field is open to all. The prince turns to the officers around him, you among them, and asks who will go up with his Macedonians.`}`,
    ways: [
      { label: 'Go up to the wall with his Macedonians.', cmd: 'Let the prince try the wall, and send a cohort up with him.',
        shift: [-0.02, -0.02, 1], regard: 14, court: 6, dignitas: 3, wound: [0.4, -12], note: 'went up to the wall of Jerusalem beside a Roman of your house',
        done: 'The Macedonians go up to the wall under the stones and the arrows with Romans beside them. They fight well, and they come back, most of them wounded' },
      { label: 'Counsel him to wait for the rams and the earthworks.', cmd: 'Forbid the prince his assault until the rams are up.',
        heed: 0.4, shift: [0.02, -0.02, 1], regard: 4, court: 2, note: 'was counselled by a Roman of your house to wait for the rams at Jerusalem',
        done: 'The prince keeps his Macedonians back for the day of the rams', undone: 'The prince laughs and goes up to the wall without you. His Macedonians come back, most of them wounded' },
      { label: 'Say nothing, and smile with the general.', cmd: 'Smile, and let him find out for himself.',
        shift: [-0.02, -0.02, 1], regard: -2, opinion: [2, 2], note: 'went up to the wall of Jerusalem while the Romans watched',
        done: 'The Macedonians go up to the wall alone and come back, most of them wounded. The Romans who watched say little' },
    ],
  },
];
export const CONSILIUM_BY_ID: Record<string, Consilium> = Object.fromEntries(CONSILIA.map((c) => [c.id, c]));

// —— who is there ——
/** The general who leads the chapter for the man who is not its commander: the man history gave it, if he is in the
 *  game and alive (data/histwars.ts HIST_GENERALS), else the governor of the war's province. */
function generalOf(s: GameState, war: War, ch: string): Person | undefined {
  const keys = HIST_GENERALS[`${war.hist}.${ch}`] ?? [];
  return keys.map((k) => Object.values(s.people).find((p) => p.alive && p.hist === k && !lostChair(s, p.id, s.year))).find(Boolean) ?? governorOf(s, war.province);
}
/** Where you stand in the army that fights the war: its commander, a man of its general's council (a staff post or a
 *  post of Caesar's in its province), or a soldier of its ranks of at least the counsel's rank. */
export function seatIn(s: GameState, war: War, minRank: number, province = war.province): Seat | undefined {
  const pc = player(s);
  if (!pc?.alive || pc.exiled) return undefined;
  if (s.player.command?.war === war.id) return 'cmd';
  if (s.player.staffPost?.province === province || s.player.post?.province === province) return 'staff';
  const sol = s.player.soldier;
  if (sol && sol.province === province && sol.rank >= minRank) return 'ranks';
  return undefined;
}
const doneKey = (c: Consilium) => `rcm_${c.id}`;
/** The war this counsel belongs to, if it burns now and its next chapter is one the counsel comes before. */
function warOf(s: GameState, c: Consilium): War | undefined {
  const war = s.world.wars.find((w) => w.hist === c.war);
  return war && c.before.includes(currentChapter(war)?.id ?? '') ? war : undefined;
}
/** The year of the chapter a counsel comes before (its last), for a counsel that must come before a dated battle. */
const battleYear = (c: Consilium): number | undefined => HIST_BY_ID[c.war]?.chapters.find((h) => h.id === c.before[c.before.length - 1])?.year;
/** The counsel due this month, if any: in its war and its year, before its chapter, in the campaigning season (and
 *  by its last month in the year of a dated battle), to a man who is there; once in a game. */
export function consiliumDue(s: GameState): { c: Consilium; war: War; seat: Seat } | undefined {
  if (!SEASON.has(s.month)) return undefined;
  for (const c of CONSILIA) {
    if (c.id === 'jugurtha_numantia' && s.flags.jugMet !== undefined) continue; // he has met him already (engine/jugurtha.ts)
    if (s.flags[doneKey(c)] || s.year < c.year || !POWER_DEFS[c.power]) continue;
    if (c.lastMonth !== undefined && s.year === battleYear(c) && s.month > c.lastMonth) continue;
    if (c.firstMonth !== undefined && s.year === battleYear(c) && s.month < c.firstMonth) continue;
    const war = warOf(s, c);
    const seat = war && seatIn(s, war, c.minRank, c.province);
    if (war && seat) return { c, war, seat };
  }
  return undefined;
}

/** Wired into turn.ts before histWarsMonthly: the counsel comes, and the war waits on it that month (histwars.ts). It
 *  queues behind whatever else the month brought, but never behind the battle it is meant to come before. */
export function regesComitesMonthly(s: GameState): void {
  if (s.gameOver) return;
  const due = consiliumDue(s);
  if (!due || s.pending.some((p) => p.ctx.war === due.war.id && /^(hwc_|regcons_)/.test(p.eventId))) return;
  s.flags[doneKey(due.c)] = s.year;
  s.pending.push({ eventId: eventId(due.c), ctx: { war: due.war.id, seat: due.seat } });
}

// —— the scene ——
const eventId = (c: Consilium) => `regcons_${c.id}`;
const warIn = (s: GameState, c: Ctx) => s.world.wars.find((w) => w.id === String(c.war));
const isCmd = (c: Ctx): boolean => c.seat === 'cmd';
function viewOf(s: GameState, c: Ctx, con: Consilium): View {
  const war = warIn(s, c);
  const g = war && !isCmd(c) ? generalOf(s, war, con.before[0]) : undefined;
  return { cmd: isCmd(c), gen: g && g.id !== s.playerId ? shortName(g) : con.general, quaestor: s.player.staffPost?.role === 'quaestor' };
}

/** His people's, in the possessive: "the Numidians'", "the Aedui's". */
const peoples = (con: Consilium): string => { const p = POWER_DEFS[con.power]?.people ?? 'his people'; return p.endsWith('s') ? `${p}'` : `${p}'s`; };
/** The odds change of a choice, as the hint reads it: what it does to the chapter(s) it moves. */
function shiftText(con: Consilium, w: Way): string {
  const hw = con.shifts[0].split('.')[0];
  const names = con.shifts.map((k) => { const [h, ch] = k.split('.'); return HIST_BY_ID[h]?.chapters.find((x) => x.id === ch)?.title ?? ch; });
  const where = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
  const [up, down, p] = w.shift;
  const odds = p >= 1 ? `Rome's odds at ${where} ${sg(up)}` : `Rome's odds at ${where} ${sg(up)} if it goes as he says (${pct(p)}), otherwise ${sg(down)}`;
  return hw === con.war ? odds : `${odds}, in ${HIST_BY_ID[hw]?.title ?? 'a later war'}`;
}
function wayHint(con: Consilium, w: Way, cmd: boolean): string {
  const heed = cmd || w.heed === undefined ? 1 : w.heed;
  const parts: string[] = [heed < 1 ? `${pct(heed)} the council takes it: ${shiftText(con, w)}` : shiftText(con, w)];
  parts.push(`${con.who}'s regard for your house ${sgn(w.regard)}${w.court ? `, ${peoples(con)} regard for you ${sgn(w.court)}` : ''}`);
  if (w.opinion && !cmd) {
    const [yes, no] = w.opinion;
    parts.push(yes === no || heed >= 1 ? `the general's opinion of you ${sgn(yes)}`
      : `the general's opinion of you ${sgn(yes)} if the council takes it${no ? `, ${sgn(no)} if not` : ''}`);
  }
  if (w.dignitas) parts.push(`dignitas ${sgn(w.dignitas)}`);
  if (w.wound && !cmd) parts.push(`${pct(w.wound[0])} you are wounded (${sgn(w.wound[1])} Health)`);
  return parts.join('; ');
}
function choose(s: GameState, c: Ctx, con: Consilium, w: Way): string {
  const war = warIn(s, c);
  const cmd = isCmd(c);
  const taken = cmd || w.heed === undefined || chance(s, w.heed);
  // the prince remembers it when he is king, as he does the other meeting before Numantia (engine/jugurtha.ts): the friend, the adviser, the man who kept away
  if (con.id === 'jugurtha_numantia') s.flags.jugMet = [2, 1, 3][con.ways.indexOf(w)] ?? 3;
  const parts: string[] = [taken ? w.done : w.undone ?? w.done];
  if (taken) {
    const d = w.shift[2] >= 1 || chance(s, w.shift[2]) ? w.shift[0] : w.shift[1];
    for (const k of con.shifts) {
      const [hw, ch] = k.split('.');
      s.flags[counselKey(hw, ch)] = clamp((s.flags[counselKey(hw, ch)] ?? 0) + d, -0.3, 0.3);
    }
  }
  // the king's record, and his regard and his court's
  const x = knowExterus(s, con.power, con.who, con.role, con.born !== undefined ? { born: con.born } : {});
  const real = moveRegard(s, x, w.regard);
  noteExterus(s, x, w.note, { regard: false });
  parts.push(`${con.who}'s regard for your house ${sgn(real)}`);
  if (w.court) {
    const f = foreignOf(s, con.power);
    f.you = clamp((f.you ?? 0) + w.court, -100, 100);
    parts.push(`${peoples(con)} regard for you ${sgn(w.court)}`);
  }
  if (w.opinion && !cmd && war) {
    const g = generalOf(s, war, con.before[0]);
    const d = taken ? w.opinion[0] : w.opinion[1];
    if (g && d && g.id !== s.playerId) { addOpinion(g, d, `your counsel in his war (${con.title})`); parts.push(`${shortName(g)} ${sgn(d)}`); }
  }
  if (w.dignitas) parts.push(fx.dignitas(s, w.dignitas));
  if (w.wound && !cmd && chance(s, w.wound[0])) parts.push('You are wounded', fx.health(s, w.wound[1]));
  return fx.join(...parts);
}

const EV: Record<string, EventDef> = {};
for (const con of CONSILIA) {
  const id = eventId(con);
  EV[id] = {
    id, image: con.image, title: () => con.title,
    valid: (s, c) => { const war = warIn(s, c); return !!war && !!seatIn(s, war, con.minRank, con.province); },
    text: (s, c) => `${con.text(viewOf(s, c, con))}\n\n${isCmd(c) ? 'The decision is yours.' : 'The council will hear you.'}`,
    options: con.ways.map((w): EventOption => ({
      label: w.label,
      labelFn: (_s, c) => (isCmd(c) && w.cmd ? w.cmd : w.label),
      hint: (_s, c) => wayHint(con, w, isCmd(c)),
      effect: (s, c) => choose(s, c, con, w),
    })),
  };
}

Object.assign(EVENTS, EV);
