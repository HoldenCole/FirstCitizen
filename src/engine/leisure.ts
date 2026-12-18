// Two Roman afternoons. The baths: Seneca lived over one and complained of the grunting weight-lifters, the depilator's
// shrieks and the sausage-sellers (Letters 56); men did business there, and Martial cadged dinners in them. The races:
// the Circus Maximus held some 150,000, the colours (Greens, Blues, Reds, Whites) had fanatical followings, and Pliny
// the Younger was baffled that grown men cared so much for a coloured tunic (Letters 9.6).
import type { GameState } from './types';
import { ACTIONS, growthChance, notInRome } from './actions';
import { chance, pick } from './rng';
import * as fx from './effects';
import { addOpinion, age, player, shortName } from './util';

export const BATH_COST = 25;
export const MEET = 0.5;
export const OVERHEAR = 0.2;
export const BETS = [500, 2000];
export const COLOURS = [
  { value: 'green', label: 'the Greens', odds: 0.4, pays: 2.2, crowd: 2 },
  { value: 'blue', label: 'the Blues', odds: 0.4, pays: 2.2, crowd: 0 },
  { value: 'red', label: 'the Reds', odds: 0.12, pays: 7, crowd: 0 },
  { value: 'white', label: 'the Whites', odds: 0.08, pays: 11, crowd: 0 },
];
const grownUp = (s: GameState) => age(s, player(s)) >= 16;
/** overheard secrets teach a beginner more than an old hand: never more than the study actions would */
export const overhearChance = (s: GameState) => Math.min(OVERHEAR, growthChance(s, 'intrigue'));
/** the Greens became the people's colour under the emperors (Caligula and Nero backed them) */
export const crowdColour = (s: GameState) => s.year >= 14;
const once = (s: GameState, k: string) => ((s.flags[k] ?? -9) === s.stats.monthsPlayed ? 'Once a month.' : null);

ACTIONS.push(
  {
    id: 'go_baths', name: 'Spend the Afternoon at the Baths', category: 'social',
    desc: 'Exercise, the hot room, the cold plunge, a massage, and the talk of half the city in the steam.',
    visible: grownUp, blocked: (s) => notInRome(s) ?? once(s, 'bathMonth') ?? (s.player.money < BATH_COST ? `You need ${BATH_COST} denarii` : null),
    cost: () => BATH_COST,
    gain: (s) => `Stress −4; ${Math.round(MEET * 100)}% you fall in with a senator (his opinion +5); ${Math.round(overhearChance(s) * 100)}% you overhear something worth knowing (intrigue +1). Once a month`,
    run: (s) => {
      s.flags.bathMonth = s.stats.monthsPlayed;
      const out = [fx.money(s, -BATH_COST), fx.stress(s, -4)];
      const pool = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId);
      if (pool.length && chance(s, MEET)) { const p = pick(s, pool); addOpinion(p, 5, 'We talked in the baths'); out.push(`you share a bench in the hot room with ${shortName(p)} (+5)`); }
      if (chance(s, overhearChance(s))) out.push(`two freedmen in the next basin discuss their masters' debts: ${fx.improve(s, 'intrigue')}`);
      return fx.join('An afternoon of steam and gossip', ...out);
    },
  },
  {
    id: 'go_races', name: 'A Day at the Races', category: 'social',
    desc: 'A day of races in the Circus Maximus, the crowd roaring for its colours. Back a colour, and bet if you like. Once a month.',
    visible: grownUp, blocked: (s) => notInRome(s) ?? once(s, 'raceMonth'),
    arg: {
      kind: 'route', label: 'Back which colour, with how much?',
      options: (s) => COLOURS.flatMap((c) => [0, ...BETS].map((b) => ({
        value: `${c.value}:${b}`,
        label: `${c.label[0].toUpperCase()}${c.label.slice(1)}${b ? `, ${b.toLocaleString('en-US')} denarii` : ', no bet'}`,
        detail: `${Math.round(c.odds * 100)}% they win the big race${b ? ` (+${Math.round(b * (c.pays - 1)).toLocaleString('en-US')}; otherwise −${b.toLocaleString('en-US')})` : ''}${c.crowd && b && crowdColour(s) ? `; the crowd's colour: popularity +${c.crowd}` : ''}; stress −3`,
        disabled: b > s.player.money ? `You need ${b.toLocaleString('en-US')} denarii` : undefined,
      }))),
    },
    odds: (_s, arg) => COLOURS.find((c) => c.value === (arg ?? '').split(':')[0])?.odds ?? 0.4,
    run: (s, arg) => {
      const [col, bet] = (arg ?? 'green:0').split(':');
      const c = COLOURS.find((x) => x.value === col) ?? COLOURS[0];
      const b = Number(bet) || 0;
      const won = chance(s, c.odds);
      s.flags.raceMonth = s.stats.monthsPlayed;
      const out = [fx.stress(s, -3)];
      if (c.crowd && b && crowdColour(s)) out.push(fx.popularity(s, c.crowd));
      if (b) out.push(fx.money(s, won ? Math.round(b * (c.pays - 1)) : -b));
      return fx.join(won ? `${c.label[0].toUpperCase()}${c.label.slice(1)} take the big race by a length, and you are on your feet with the rest` : `${c.label[0].toUpperCase()}${c.label.slice(1)} crash at the turning post`, ...out);
    },
  },
);
