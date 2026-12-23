// The common stock (R726): what may happen to anybody, anywhere. Open in every life, each at most once in it.
import { ANYONE, check, fx, home, keep, kept, later, luck, sum, type Fors } from './types';

const j = fx.join;
export const COMMON: Fors[] = [
  { id: 'fo_purse_found', p: 0.8, who: ANYONE, image: '💰', title: 'A Purse in the Mud', place: 'street',
    text: (_s, c) => `You step on a purse. There are ${sum(c, 90)} denarii in it, and a lead tag with a name: Trebius, by the fish steps.`,
    opts: [
      { say: 'Take it back to Trebius.', p: luck(0.7), good: (s) => j('He weeps on your hand', fx.popularity(s, 3), fx.clients(s, 1)), bad: (s) => j('He says that it held twice as much', fx.stress(s, 3)) },
      { say: 'Keep it.', p: luck(0.65), good: (s, c) => j('Nobody saw', fx.money(s, sum(c, 90))), bad: (s) => j('A boy saw. He tells it well', fx.popularity(s, -4)) },
    ] },
  { id: 'fo_dog_follows', p: 0.7, image: '🚪', title: 'It Has Followed You Home', place: 'doorstep',
    text: () => 'A yellow dog with one ear has walked behind you since the market. It sits down on your step and looks at the door.',
    opts: [
      { say: 'Let it in.', good: (s) => { keep(s, 'a yellow dog with one ear'); later(s, 'fo_dog_night', 5); return j('It eats, and sleeps across your door', fx.stress(s, -3)); } },
      { say: 'Drive it off with a stick.', p: luck(0.6), good: () => 'It goes, and looks back once', bad: (s) => j('It has teeth on the other side', fx.health(s, -5)) },
    ] },
  { id: 'fo_dog_night', p: 0, when: (s) => kept(s, 'a yellow dog with one ear') && home(s), image: '🌙', title: 'The Dog Is Growling', place: 'chamber',
    text: () => 'It is past midnight. The yellow dog stands at the shutter with its hair up. Outside, somebody is breathing.',
    opts: [
      { say: 'Open, and let the dog go first.', p: luck(0.75), good: (s, c) => j('A thief leaves his sack and one sandal', fx.money(s, sum(c, 120))), bad: (s) => j('He had a knife. You both bleed', fx.health(s, -8)) },
      { say: 'Shout for the neighbours.', p: check('oratory', 6), good: (s) => j('The whole street turns out', fx.popularity(s, 3)), bad: (s) => j('It was the neighbour', fx.popularity(s, -2)) },
    ] },
];
