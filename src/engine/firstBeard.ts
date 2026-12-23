// The first beard. A young Roman let his beard grow until somewhere past twenty, then had it shaved for the first
// time and dedicated the clippings to a god; the day was kept as a feast in the house. Octavian shaved his at
// twenty-four and gave a great public festival for it (Dio 48.34); Nero put his in a golden box set with pearls and
// dedicated it on the Capitol to Jupiter (Suetonius, Nero 12).
import { ritesBanned } from './riteLaw';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, age, hasWife, shortName } from './util';
import { isChristian } from './religionState';

export const FEAST = 1500;
export const GOLD = 6000;
export const sonForBeard = (s: GameState): Person | undefined =>
  Object.values(s.people).find((p) => p.alive && !p.exiled && p.gender === 'm' && p.fatherId === s.playerId && age(s, p) >= 21 && age(s, p) <= 24 && !p.spouseId && !p.childrenIds.length && !s.flags[`beard_${p.id}`]);

export function firstBeardMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || !s.player.inRome || !chance(s, 0.05)) return;
  const son = sonForBeard(s);
  if (!son) return;
  s.flags[`beard_${son.id}`] = 1;
  s.pending.push({ eventId: 'first_beard', ctx: { sonId: son.id } });
}

const son = (s: GameState, c: Record<string, unknown>) => s.people[String(c.sonId)];
const fond = (s: GameState, c: Record<string, unknown>, d: number) => { const p = son(s, c); addOpinion(p, d); return `${shortName(p)}'s opinion +${d}`; };

/** No god has the hair: a Christian house, or a year when the law shuts the temples and the household shrine. */
const noGod = (s: GameState) => isChristian(s) || ritesBanned(s);
const EV: Record<string, EventDef> = {
  first_beard: {
    id: 'first_beard', image: '🪒', title: () => 'The First Beard',
    valid: (s, c) => !!son(s, c)?.alive,
    text: (s, c) => `${shortName(son(s, c))} has worn a young man's beard for a year or two now, soft and uneven, and the barber says it is time. The first shaving is a day for the house: the hair is gathered up and ${noGod(s) ? 'laid by with a prayer, where your grandfather would have given it to a god' : 'given to a god'}, and after that he is a man in his face as well as in his toga. He asks you, a little too casually, what you mean to do for it.`,
    options: [
      { label: 'Keep it in the house: the Lares, a cake, the family at dinner.', labelFn: (s) => (noGod(s) ? 'Keep it in the house: a prayer, a cake, the family at dinner.' : 'Keep it in the house: the Lares, a cake, the family at dinner.'), hint: (s, c) => `Stress −3; ${shortName(son(s, c))}'s opinion +3`,
        effect: (s, c) => fx.join(`The clippings go into a little box ${noGod(s) ? 'with his baby teeth' : 'before the household gods'}, and ${hasWife(s) ? 'your wife cries' : 'his old nurse cries'}, and the slaves get wine.`, fx.stress(s, -3), fond(s, c, 3)) },
      { label: `A feast for the clients and the friends of the house (${FEAST}).`, hint: (s, c) => `−${FEAST}; clients +3, ${shortName(son(s, c))}'s opinion +8`,
        blocked: (s) => (s.player.money < FEAST ? `You need ${FEAST} denarii.` : null),
        effect: (s, c) => fx.join(`Half the Forum comes to dinner and drinks to ${shortName(son(s, c))}'s smooth chin. He is introduced to every man who might one day be useful.`, fx.money(s, -FEAST), fx.clients(s, 3), fond(s, c, 8)) },
      { label: `A golden box, set with pearls, dedicated on the Capitol (${GOLD}).`, labelFn: (s) => (noGod(s) ? `A golden box, set with pearls, given to the church (${GOLD}).` : `A golden box, set with pearls, dedicated on the Capitol (${GOLD}).`), hint: (s, c) => `${s.year >= 59 && !noGod(s) ? 'As Nero did: ' : ''}−${GOLD}; dignitas +3 but popularity −3, for the Forum calls it a prince's vanity; ${shortName(son(s, c))}'s opinion +12`,
        blocked: (s) => (s.player.money < GOLD ? `You need ${GOLD} denarii.` : null),
        effect: (s, c) => fx.join(`${noGod(s) ? 'The box is carried through the streets to the church and into the bishop\'s keeping.' : 'The box goes up the Capitol in procession and into Jupiter\'s keeping.'} ${shortName(son(s, c))} walks behind it like a young king. Some of the crowd are impressed; more are amused.`, fx.money(s, -GOLD), fx.dignitas(s, 3), fx.popularity(s, -3), fond(s, c, 12)) },
    ],
  },
};
Object.assign(EVENTS, EV);
