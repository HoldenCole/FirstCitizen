// A dog. Romans loved their dogs and buried them with epitaphs: "Margarita", a hunting bitch from Gaul, "never barked
// without cause, and now is silent" (CIL 6.29896); Patrice, mourned "with tears, little dog, as you deserved"; and
// the mosaic at Pompeii that warns CAVE CANEM. A boy's dog grows old faster than the boy: the puppy of
// childhood (child_dog in engine/childhood.ts) lives on here.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { isWard } from './childState';
import { hasAtrium } from './house';
import { chance, pick, randInt } from './rng';
import * as fx from './effects';
import { age, log, player } from './util';

const NAMES = ['Margarita', 'Lycisca', 'Aquila', 'Melissa', 'Myia', 'Nebris', 'Theria']; // bitches' names from epitaphs and Ovid's hounds
export const EPITAPH = 300;
export const dogAge = (s: GameState) => (s.flags.dogBorn === undefined ? -1 : Math.floor((s.stats.monthsPlayed - s.flags.dogBorn) / 12));
const dog = (s: GameState) => s.sflags.dogName ?? 'your dog';
const male = (s: GameState) => s.sflags.dogName === 'Ferox';
const she = (s: GameState) => (male(s) ? 'he' : 'she');
const her = (s: GameState) => (male(s) ? 'his' : 'her');

export function canisMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled) return;
  if (s.flags.childDog === 1 && !s.sflags.dogName) { s.flags.childDog = 2; s.sflags.dogName = 'Ferox'; s.flags.dogBorn = s.stats.monthsPlayed; s.flags.dogLife = randInt(s, 10, 14); } // the boy's puppy (engine/childhood.ts)
  if (s.sflags.dogName && s.flags.dogBorn !== undefined) {
    if (s.player.stress > 10 && chance(s, 0.5)) s.player.stress -= 1; // he lies across your feet in the evenings
    if (s.pending.length) return;
    if (dogAge(s) >= (s.flags.dogLife ?? 12)) { s.pending.push({ eventId: 'canis_mors', ctx: {} }); return; }
    if (!s.flags.dogThief && dogAge(s) >= 2 && !(isWard(s) && !hasAtrium(s)) && /* a garden wall, a porter and a cook: not up a stair (R878) */ chance(s, 0.004)) { s.flags.dogThief = 1; s.pending.push({ eventId: 'canis_thief', ctx: {} }); }
    return;
  }
  if (s.pending.length || s.flags.dogAt !== undefined && s.stats.monthsPlayed - s.flags.dogAt < 60) return;
  if (age(s, pc) < 20 || !chance(s, 0.003)) return; // a boy's puppy comes as child_dog (engine/childhood.ts)
  s.flags.dogAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'canis_puppy', ctx: { name: pick(s, NAMES) } });
}

const EV: Record<string, EventDef> = {
  canis_puppy: {
    id: 'canis_puppy', image: '🐕', title: () => 'A Puppy',
    text: (_s, c) => `A friend back from Gaul sends you a puppy from his hunting kennels, all paws and ears. The slaves have already started calling her ${String(c.name)}.`,
    options: [
      { label: 'Keep her.', hint: () => 'While she lives: each month a 50% chance of stress −1 (she lies across your feet in the evenings); she grows old in 10 to 14 years',
        effect: (s, c) => { s.sflags.dogName = String(c.name); s.flags.dogBorn = s.stats.monthsPlayed; s.flags.dogLife = randInt(s, 10, 14); delete s.flags.dogThief; return `${String(c.name)} sleeps at the foot of your bed from the first night.`; } },
      { label: 'Give her to the kennels.', hint: () => 'No effect', effect: (_s, c) => `${String(c.name)} goes to the kennels. You hear her crying the first night.` },
    ],
  },
  canis_thief: {
    id: 'canis_thief', image: '🌙', title: () => 'A Noise in the Night',
    valid: (s) => !!s.sflags.dogName,
    text: (s) => `There is barking in the small hours: ${dog(s)} has gone for a man coming over the garden wall with a sack. He leaves the sack, a sandal and a good part of his leg behind him.`,
    options: [
      { label: 'Give the dog the best bone in the kitchen.', hint: () => 'Stress −3; the household tells the story for years (household loyalty +3)', effect: (s) => { for (const x of s.player.household ?? []) x.loyalty = Math.min(100, x.loyalty + 3); return fx.join(`The cook makes a hero of ${dog(s)}`, fx.stress(s, -3), 'household loyalty +3'); } },
      { label: 'Have the porter flogged for sleeping.', hint: () => 'Household loyalty −3; dignitas +1 (a well-kept house)', effect: (s) => { for (const x of s.player.household ?? []) x.loyalty = Math.max(0, x.loyalty - 3); return fx.join('The porter is flogged; the house is watchful', 'household loyalty −3', fx.dignitas(s, 1)); } },
    ],
  },
  canis_mors: {
    id: 'canis_mors', image: '🪦', title: (s) => `${dog(s)} Is Dying`,
    valid: (s) => !!s.sflags.dogName,
    text: (s) => `${dog(s)} is ${dogAge(s)} years old, grey in the muzzle and blind in one eye. This morning ${she(s)} could not get up from the hearth. ${she(s) === 'he' ? 'He' : 'She'} thumps ${her(s)} tail when ${she(s)} hears your step.`,
    options: [
      { label: `Bury the dog with an epitaph (${EPITAPH} denarii).`, hint: () => `−${EPITAPH} denarii; stress −2 (the grief is honoured)`, blocked: (s) => (s.player.money < EPITAPH ? `You need ${EPITAPH} denarii` : null),
        effect: (s) => { const n = dog(s); end(s); return fx.join(`A small stone by the road: "${n}, who never barked without cause, and now is silent"`, fx.money(s, -EPITAPH), fx.stress(s, -2)); } },
      { label: 'Sit by the hearth until the end, then let the slaves bury the dog.', hint: () => 'Stress +4', effect: (s) => { const n = dog(s); const h = her(s); end(s); return fx.join(`You sit by the hearth all day. ${n} dies with ${h} head on your foot`, fx.stress(s, 4)); } },
    ],
  },
};
function end(s: GameState) { log(s, `${dog(s)} is buried in the garden.`, 'family'); delete s.sflags.dogName; delete s.flags.dogBorn; delete s.flags.dogLife; s.flags.dogAt = s.stats.monthsPlayed; }
Object.assign(EVENTS, EV);
