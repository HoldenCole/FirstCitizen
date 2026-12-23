// Pay a Call (R711): five doors with a reason to knock at each, in place of a table of forty; the others are one click away. And
// nobody goes to drink wine with a man whom he is fighting in the courts. No dice: the same five for a season.
import type { GameState, Person } from './types';
import { houseOfBirth } from './gensName';
import { nameOf, steady, wifeNow } from './intima';
import { lisOf } from './lisState';
import { age, player } from './util';

/** Why his door is shut, if it is. */
export function courtFoe(s: GameState, p: Person): string | undefined {
  const t = s.player.trial, l = lisOf(s);
  if (t && (t.playerRole === 'defendant' ? t.prosecutorId : t.defendantId) === p.id) return 'You are in court against him. His porter has been told not to know you.';
  if (l && !l.end && l.foe === p.id) return 'He is fighting you. Whatever the two of you have to say is being said by other people.';
  return undefined;
}
const LINES = {
  office: ['His hall is full before it is light. Get there early, and bring something to read.', 'He has the year in his hands, and everybody wants a piece of it. He will give you as long as it takes to put on his shoes.', 'You will wait behind forty clients and a man with a petition about a drain.', 'His doorkeeper has never been so rude in his life. It goes with the office.'],
  warm: ['He asked at the baths what had become of you.', 'He will be glad, and will show you his new fishpond. It is a long fishpond.', 'He keeps a chair for you, and turns other people out of it.', 'He laughs at your jokes before you have finished them.'],
  cold: ['He does not like you. He will give you wine, and watch how much you take.', 'He has said a thing or two about you. He will be curious to see if you have heard.', 'It would be a short visit. It might be worth it.', 'His wife will be civil. She has the manners in that house.'],
  hers: ['He is one of WIFE\'s people, and she says that you never go.', 'WIFE has been telling you for a year to call on him.', 'He is of WIFE\'s house. You will be shown her as a child, in wax.'],
  old: ['He is AGE, and has known everybody. He repeats himself, but it is worth hearing twice.', 'He sits in the sun by the door. He is AGE. He will take you for your father, to begin with.', 'He is AGE, and wakes up at about the time that you would arrive.', 'He is AGE, and nobody asks him anything now. You could.'],
  peer: ['You are of an age. You were beaten in the same years, for the same Greek verbs.', 'He will stand when you stand. It would be as well to know him.', 'He is about where you are, and has been wondering the same thing about you.', 'He plays ball in the afternoons, badly, and wants somebody to play with.'],
  great: ['Half Rome does what he thinks. The other half would like to know what it is.', 'If he nods to you in the street next week it will be worth more than a dinner.', 'He listens to people with his eyes shut. Do not suppose that he is asleep.', 'He has seen a great many young men come up those steps, and remembers which of them wiped their feet.'],
} as const;
type Why = keyof typeof LINES;

/** The list with the five at its head, each with a line. */
export function fiveDoors(s: GameState, men: Person[]): { p: Person; line: string }[] {
  const open = men.filter((p) => !courtFoe(s, p) && p.opinion < 100), five: { p: Person; line: string }[] = [], w = wifeNow(s), hers = w && houseOfBirth(s, w)?.id, me = age(s, player(s)), season = `${s.year}:${Math.floor(s.month / 3)}`;
  const add = (why: Why, ok: (p: Person) => boolean, rank: (p: Person) => number): void => {
    if (five.length >= 5) return;
    const p = open.filter((x) => ok(x) && !five.some((f) => f.p === x)).sort((a, b) => rank(b) - rank(a))[0];
    if (p) five.push({ p, line: LINES[why][Math.floor(steady(p.id, s.year, why) * LINES[why].length)].replace('WIFE', w ? nameOf(w) : '').replace('AGE', String(age(s, p))) });
  };
  const some = (p: Person) => steady(p.id, season, 'door');
  add('warm', (p) => p.opinion >= 15, (p) => p.opinion);
  add('office', (p) => p.currentOffice === 'consul' || p.currentOffice === 'praetor' || p.currentOffice === 'censor', (p) => p.dignitas);
  add('hers', (p) => !!hers && p.familyId === hers, some);
  add('cold', (p) => p.opinion <= -10, (p) => p.dignitas);
  add('peer', (p) => Math.abs(age(s, p) - me) <= 4, some);
  add('old', (p) => age(s, p) >= 62, some);
  add('great', () => true, (p) => p.dignitas);
  while (five.length < Math.min(5, open.length)) add('great', () => true, some);
  return [...five, ...men.filter((p) => !five.some((f) => f.p === p)).map((p) => ({ p, line: '' }))];
}
