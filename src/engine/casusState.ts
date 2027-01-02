// The month's work, told as work: whom you spoke for, who sat down in your atrium, what you said from the Rostra. The
// player takes these actions several times a month for years, so no line comes back until the whole list has gone round,
// and when one of them is taken again in the same month it now and then stops at one man and asks for a decision
// (engine/casus.ts). Such a scene takes the place of the next chance event: there are no more windows than before.
// Kept free of event imports, so that the actions can use it. No dice.
import type { GameState } from './types';
import { ageOfDay, dayInstead } from './cotidieState';
import { LINES } from '../data/periodLines';

/** The next line of a list kept under this key: each is told once before any is told again. */
export function nextOf<T>(s: GameState, key: string, list: readonly T[]): T {
  const k = `casN_${key}`;
  const n = s.flags[k] ?? (s.seed % list.length);
  s.flags[k] = n + 1;
  return list[n % list.length];
}

/** The next line of the age's own list, if it has one (data/periodLines.ts). */
export function ownLine(s: GameState, key: string): string | undefined {
  const age = ageOfDay(s), own = age && LINES[key]?.[age];
  return own ? nextOf(s, `${key}_${age}`, own) : undefined;
}
export const lineOf = (s: GameState, key: string, list: readonly string[]): string => ownLine(s, key) ?? nextOf(s, key, list);

const CAUSAE: [string, string][] = [
  ['a baker named Tuccius', 'whose neighbour says the smoke has spoiled his washing'],
  ['a widow named Oppia', 'whose brother-in-law has moved her boundary stone by night'],
  ['Mevius, a carter', 'over a jar of oil that was whole when it left Ostia'],
  ['a schoolmaster named Seius', 'who has not been paid since the Saturnalia'],
  ['the heirs of one Trebonius', 'over a will with a word scratched out'],
  ['Numisius, who keeps bees', 'against a man who says that they are his bees'],
  ['a freedman of the Pupii', 'whose old master wants more days of work than he swore to'],
  ['Vibius, a mason', 'whose wall is still standing and whose fee is not'],
  ['two brothers named Herennius', 'who have not spoken since the farm was divided'],
  ['a mule-dealer named Lollius', 'over a mule that was blind on one side'],
  ['Naevia, a midwife', 'over a slave sold to her as healthy'],
  ['a landlord named Titinius', 'against a tenant who has taken the doors with him'],
  ['Pupius, a fuller', 'over a toga that was white when it came in'],
  ['an innkeeper named Coranus', 'whose guest left by the window'],
  ['a boatman named Ampliatus', 'over a collision in which both boats were standing still'],
  ['Septicius, a goldsmith', 'over a ring that he says was never gold'],
  ['the guild of the flute-players', 'who were hired for a funeral that did not take place'],
  ['a drover named Caesius', 'whose oxen have eaten a garden, and enjoyed it'],
];
/** When the told cases have all been heard once, the courts go on: a name, and a matter, that have not met before. */
const SUITORS = ['Statius, who sells rope', 'a barber named Philo', 'a potter named Cissus', 'the widow of a man named Rutilius', 'Gavius, a drover', 'a cook named Eros', 'a tile-maker named Orbius', 'Fadia, who keeps a cookshop', 'a dyer named Hilarus',
  'a farmer from Nomentum named Turius', 'the sons of a man named Nigidius', 'a ferryman named Tubero', 'a wool-dealer named Scantius', 'Helvia, a nurse', 'a carpenter named Diphilus', 'an oil-seller named Maecius', 'a gravedigger named Vestorius'];
const MATTERS = ['over a well that two houses use, and only one has paid for', 'about a dowry that was promised out loud and never sent', 'against a neighbour whose pigs have learned to open the gate', 'over a loan with no witness but the lender\'s brother',
  'about a beam that came through the wrong ceiling', 'over a partnership that was made with a handshake and ended with a stick', 'over a cartload of figs that arrived as something else', 'about a drain, and where it goes', 'against a cousin who had the house keys "only for the summer"',
  'over a slave whom two men say they bought', 'about eleven days\' wages', 'over a ladder that was lent, and a leg that was broken', 'about a wall that has moved', 'against a man who was paid to keep quiet, and did not', 'about a name left out of a will', 'over a boat with two owners and one hole', 'over a tombstone with the wrong man on it', 'against a tenant who has let the rooms to six others', 'about a light that a new wall has taken away'];
const causa = (s: GameState): string[] => {
  const all = LINES.causa?.[ageOfDay(s) ?? 'highRepublic' as never] ?? CAUSAE, n = s.flags.causaN ?? 0;
  s.flags.causaN = n + 1;
  if (n < all.length) return lineOf(s, 'causa', CAUSAE.map((x) => x.join('|'))).split('|');
  const k = n - all.length + (s.seed % 97); // seventeen names and nineteen matters: no pair twice in three hundred cases
  return [SUITORS[k % SUITORS.length], MATTERS[k % MATTERS.length]];
};
export const wonCase = (s: GameState): string => { const [who, what] = causa(s); return `You win the case for ${who}, ${what}.`; };
export const lostCase = (s: GameState): string => { const [who, what] = causa(s); return `You lose the case for ${who}, ${what}.`; };

const CLIENTES = [
  'You find a place on a barge for a boy from the next street, and his whole family comes to thank you.',
  'You lend a cobbler the price of his leather. He brings his brothers.',
  'You stand surety for a man who has never been late with anything, except this once.',
  'You read a letter aloud for a man who cannot, and answer it for him. He tells people.',
  'You get a potter\'s nephew out of the cells, and send him home by the back way.',
  'You settle a quarrel over a shared staircase. Both sides come to you now.',
  'You bury a man whose sons could not pay for it. The street walks behind him, and some of it stays with you.',
  'You find work on a roof for three men up from the country.',
  'You give away forty loaves on a wet morning and learn the names of the people who take them.',
  'You write to a magistrate about a lease. He answers, which surprises everybody.',
];
export const tookClients = (s: GameState): string => lineOf(s, 'cliens', CLIENTES);

const APPLAUSE = [
  'You speak about the price of bread, and the crowd applauds.',
  'You begin badly, drop what you had prepared, and talk to them. The crowd applauds.',
  'You tell them what they paid for the last war, and who was paid. The crowd applauds.',
  'You name the drains nobody will mend. Somebody at the back names a few more, and the crowd applauds.',
  'You are short, for once. The crowd applauds, perhaps for that.',
  'It rains, and they stay. When you finish the crowd applauds.',
];
const CHANTS = ['The crowd chants your name, and goes on after you have come down!', 'They carry you as far as the temple of Castor before you can make them stop. The crowd chants your name!', 'A man lifts his son up to see you. The crowd chants your name!'];
const HECKLERS = [
  'Hecklers drown you out.', 'A man selling sausages has the louder voice. You are drowned out.', 'You lose your place, and they see you lose it.',
  'Somebody makes a noise like a goat at the end of every sentence. By the fourth they are waiting for him.', 'A funeral goes by with flutes, and the crowd goes with it.',
];
export const applauded = (s: GameState): string => lineOf(s, 'plausus', APPLAUSE);
export const chanted = (s: GameState): string => lineOf(s, 'clamor', CHANTS);
export const heckled = (s: GameState): string => lineOf(s, 'sibilus', HECKLERS);

/** Months between two of these scenes. */
export const CASUS_GAP = 5;
/** Once a life has had every case of a list, months before one of them comes back: with eight in a list, none is met twice
 *  in fifty years. */
export const CASUS_REST = 72;
/** The lists of engine/casus.ts, which fills them in, by event: the years each case belongs to. */
export const CASES: Record<string, readonly { from?: number; to?: number }[]> = {};
const inList = (s: GameState, ev: string): number => (CASES[ev] ?? []).filter((x) => (x.from === undefined || s.year >= x.from) && (x.to === undefined || s.year <= x.to)).length;
const SCENE: Record<string, string> = { plead_case: 'casus_causa', patronage: 'casus_cliens', speech_rostra: 'casus_contio', practise_calling: 'casus_opus' };
/** The callings of the pen; the others buy, sell and build. */
const DESK = new Set(['jurist', 'scriba', 'teacher', 'medicus', 'architectus', 'philosophus', 'scriptor']);
/** An action has been taken: the second time in a month it may bring a man with a face. */
export function noteRepeat(s: GameState, id: string): void {
  let ev = SCENE[id];
  if (!ev) return;
  const now = s.stats.monthsPlayed;
  const again = s.flags[`casAt_${id}`] === now;
  s.flags[`casAt_${id}`] = now;
  if (!again || s.pending.length || s.gameOver || !s.player.inRome || now - (s.flags.casusAt ?? -1e6) < CASUS_GAP) return;
  if (id === 'practise_calling' && s.player.calling?.id === 'advocate') ev = 'casus_causa';
  const k = `casV_${ev}`, first = s.seed % 7;
  const v = s.flags[k] ?? first;
  // the same call upon him as this age had it (data/dailyLife.ts)
  const place = ev === 'casus_causa' ? 'advocate' : ev === 'casus_cliens' ? 'callers' : ev === 'casus_contio' ? 'speech' : DESK.has(s.player.calling?.id ?? '') ? 'desk' : 'trade';
  const day = dayInstead(s, place);
  if (!day) {
    // every case of this work has been heard: the work goes on, and one stops at the door only now and then
    if (v - first >= inList(s, ev) && now - (s.flags[`casAt_${ev}`] ?? -1e6) < CASUS_REST) return;
    s.flags[k] = v + 1; // a day of the age leaves the case for the next time
    s.flags[`casAt_${ev}`] = now;
  }
  s.flags.casusAt = now;
  s.flags.casusOwed = 1; // the next chance event stays away for it (engine/turn.ts)
  s.pending.push({ eventId: ev, ctx: day ? { v, day } : { v } });
}
/** The chance event due this month gives its place to the scene already had. */
export function owedScene(s: GameState): boolean {
  if (!s.flags.casusOwed) return false;
  delete s.flags.casusOwed;
  return true;
}
