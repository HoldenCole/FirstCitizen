// The martyr's ending (R545e). "You are led away", and then a score of nothing, was all the game had for the bravest act in
// it. The Church kept its dead by the day of their death, which it called their birthday: the people of Smyrna gathered
// Polycarp's bones and met at the tomb each year (Martyrdom of Polycarp 18), Cyprian had the days of the dead in prison
// written down (Letters 12.2), and the names stand in the Roman list of AD 354. So the man who dies here is given
// a tomb, a day, and a Church that keeps it; his house, if one is left, keeps it too.
import type { GameState, Person } from './types';
import { imperialNames } from './factionNames';
import { MONTHS_EN } from '../data/world';
import { log, shortName, yearLabel } from './util';

export type Passion = 'sword' | 'prison' | 'standards';
const DAYS = ['the third day before the Nones', 'the Nones', 'the fourth day before the Ides', 'the Ides', 'the ninth day before the Kalends'];
const day = (s: GameState): string => `${DAYS[Math.abs(s.seed + s.year) % DAYS.length]} of ${MONTHS_EN[s.month]}`;
/** The day named from the month he died in: the Kalends are the next month's. */
const dayOf = (s: GameState): string => { const d = day(s); return /Kalends/.test(d) ? `the ninth day before the Kalends of ${MONTHS_EN[(s.month + 1) % 12]}` : d; };

const DEATH: Record<Passion, string> = {
  sword: 'The magistrate asks three times, as the rule is, and he asks the third time quite gently. Then he reads it from the tablet. It is done outside the walls, by a soldier who has done it before. You had thought that you would think of something great. You think of the cloak, which is a good one, and give it to him.',
  prison: 'There is no light down there, and one loses count. Somebody begins a psalm every evening, or what they take for evening, and each time there are fewer to sing it. The last night you begin it yourself.',
  standards: 'The legate has no choice, he says; and he looks as if that were true. It is in front of the standards, with the whole legion looking on, and it is very quiet. Your belt lies where you threw it. Nobody has liked to pick it up.',
};
const TOMB = (s: GameState): string => (s.year < 200 ? 'They came for the body after dark, with a sheet and some money for the guard, and put it in the ground on a brother\'s land beside the road. There is no name on the outside. Everybody who needs to know it knows it.'
  : 'They came for the body after dark, with a sheet and some money for the guard, and carried it down into the galleries under the vineyards by the road, where the Church has its dead. It is a plain shelf with three tiles across it. Somebody scratched the name in the mortar while it was wet, and a palm.');
const AFTER = (s: GameState): string => (s.year < 313 ? 'When the persecutions are over they build a small roof there, on four posts, and then a larger one.' : 'There is a roof over it in a few years, and lamps.');

/** What the Church makes of him: his death, his tomb and his day. Called once he is dead. */
export function passio(s: GameState, dead: Person, how: Passion): string {
  const d = dayOf(s), name = shortName(dead);
  const keeps = `Each year on ${d}, before it is light, they meet there with bread and a lamp. They call it his birthday. The names are read out, and his is one of them.`;
  s.player.houseHistory.push(`${yearLabel(s.year)}: the Church wrote down the day of ${name}'s death, ${d}, and keeps it each year at his tomb.`);
  if (s.gameOver) {
    s.gameOver = { ...s.gameOver, title: 'The Birthday of a Martyr', reason: `${DEATH[how]}\n\n${TOMB(s)}\n\n${keeps} ${AFTER(s)} The people who come are washerwomen, a baker, a clerk from the grain office, two or three children who are told not to run. None of them ever saw ${name}. The old woman who holds the lamp tells the children that he was afraid, and went. That is what she was told, she says, and she has always thought it the best part.\n\nThere is nobody left of his house. There is always somebody at the tomb.` };
    return DEATH[how];
  }
  log(s, `The Church writes down the day of ${name}'s death, ${d}. ${imperialNames(s) ? 'Its people' : 'They'} will meet at his tomb each year when it comes round.`, 'family');
  return `${DEATH[how]}\n\n${TOMB(s)} ${keeps}`;
}
