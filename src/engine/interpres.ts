// A letter in the enemy's tongue, taken on the road (Round 472). A governor at war has a courier brought in with a letter
// sewn into his gear: a man who reads the tongue reads it himself, as it was written; one who does not gives it to the
// camp's interpreters, who may get it wrong; or it goes to Rome under seal. The letter Hasdrubal sent his brother, taken
// with its riders, told Nero where to march before the Metaurus (Livy 27.43); Caesar wrote to Quintus Cicero in Greek
// letters, so that the Gauls could not read it if they took it (Caesar, Gallic War 5.48.4). The odds a hint shows are the
// odds the effect rolls (LETTER); the tongues are engine/linguae.ts's.
import type { GameState, War } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { chance, clamp } from './rng';
import { sgn } from './util';
import * as fx from './effects';
import { warPower } from './foreignState';
import { POWER_DEFS } from '../data/powers';
import { provinceTongues, tongueLevel, tongueName, tongueOf } from './linguae';

type Ctx = Record<string, string | number>;

/** The letter read right moves the war your way (you know where they will be, and with how many); misread, you march on
 *  a wrong report. `self` is the chance he reads it right himself, by his level in the tongue (none, working, fluent,
 *  his own); `interp` the interpreters'. Sent to Rome unread, it is the Senate's: dignitas, and the war unchanged. */
export const LETTER = { self: [0, 0.8, 1, 1], interp: 0.6, right: 8, wrong: -6, romeDig: 2, weight: 1.5, cooldown: 48 } as const;

/** The war his command fights, and the tongue its enemy writes in: the enemy power's, else the province's (none for a war
 *  in a land whose tongue the game does not know). */
export function letterWar(s: GameState): { war: War; tongue: string } | undefined {
  const cmd = s.player.command;
  if (!cmd?.war) return undefined;
  const war = s.world.wars.find((w) => w.id === cmd.war);
  if (!war) return undefined;
  const pw = warPower(s, war);
  const tongue = (pw ? tongueOf(pw) : undefined) ?? provinceTongues(war.province, s.year)[0];
  return tongue ? { war, tongue } : undefined;
}

const pct = (p: number): string => `${Math.round(p * 100)}%`;
const N = (s: GameState, c: Ctx): string => tongueName(String(c.t), s.year);
const lvl = (s: GameState, c: Ctx): number => Math.min(3, tongueLevel(s, String(c.t)));
/** His own chance of reading it right (0: he cannot read it). */
export const selfOdds = (s: GameState, c: Ctx): number => LETTER.self[lvl(s, c)];
/** Move the war; "the war +8". */
function warBy(s: GameState, c: Ctx, d: number): string {
  const w = s.world.wars.find((x) => x.id === String(c.war));
  if (w) w.progress = clamp(w.progress + d, -100, 100);
  return `the war ${sgn(d)}`;
}
const right = (s: GameState, c: Ctx): string => warBy(s, c, LETTER.right);
const wrong = (s: GameState, c: Ctx): string => warBy(s, c, LETTER.wrong);
const outcome = `read right, you march on it: the war ${sgn(LETTER.right)}; misread, you march on a wrong report: the war ${sgn(LETTER.wrong)}`;

const LETTER_OPEN: Opening[] = [
  { text: (s, c) => `Your scouts bring in a rider taken at a ford before dawn, with a letter sewn into the lining of his saddle-cloth. It is written in ${N(s, c)}, in a small close hand, and sealed with a ring.` },
  { text: (s, c) => `A patrol has caught a man on the road by night with a letter hidden in a hollow staff. He will not say who sent him or to whom, but the letter is in ${N(s, c)}.` },
  { text: (s, c) => `The cavalry bring in two riders and a lame horse. One of the riders carried a letter in ${N(s, c)}, folded small and sewn into his belt: one of the leaders of ${String(c.foe)} writing to another, by the look of it.` },
];

const EV: Record<string, EventDef> = {
  interpres_letter: {
    id: 'interpres_letter', image: '✉',
    title: () => 'A Letter Taken on the Road',
    weight: (s) => (letterWar(s) ? LETTER.weight : 0),
    cooldown: LETTER.cooldown,
    ctx: (s) => {
      const lw = letterWar(s);
      if (!lw) return undefined;
      const pw = warPower(s, lw.war);
      const c: Ctx = { war: lw.war.id, t: lw.tongue, foe: pw && POWER_DEFS[pw] ? POWER_DEFS[pw].people : 'the enemy' };
      c.o = rollOpening(s, 'interpres_letter', LETTER_OPEN, c);
      return c;
    },
    valid: (s, c) => s.player.command?.war === String(c.war) && s.world.wars.some((w) => w.id === String(c.war)),
    text: (s, c) => `${openingText(LETTER_OPEN, s, c)}\n\nIf it is what it looks like, it says where ${String(c.foe)} mean to be within the month, and with how many. ${lvl(s, c) ? `You read ${N(s, c)} yourself, and need no one else in the tent.` : `You do not read ${N(s, c)}, and will have to take someone's word for what it says.`} The camp has two interpreters, and an interpreter sometimes reads what he thinks the general wants to hear.`,
    options: [
      { label: 'Read it yourself, by the lamp, alone.',
        hidden: (s, c) => !lvl(s, c),
        blocked: (s, c) => (lvl(s, c) ? null : `You do not read ${N(s, c)}.`),
        hint: (s, c) => (selfOdds(s, c) >= 1 ? `Certain: you read ${N(s, c)} as its own people do, and march on what it says: the war ${sgn(LETTER.right)}` : `${pct(selfOdds(s, c))} (your working ${N(s, c)}): ${outcome}`),
        effect: (s, c) => (selfOdds(s, c) >= 1 || chance(s, selfOdds(s, c))
          ? fx.join(`You read it twice by the lamp, with no one else in the tent. It is what it looked like: where ${String(c.foe)} will gather and when, and how many. You march on it before they do`, right(s, c))
          : fx.join(`You read it yourself, and a word you took for a river was a man's name. You march on your own reading and lose ten days finding out`, wrong(s, c))) },
      { label: 'Give it to the interpreters.',
        hint: () => `${pct(LETTER.interp)}: ${outcome}`,
        effect: (s, c) => (chance(s, LETTER.interp)
          ? fx.join(`The two interpreters read it apart, and their readings agree: where ${String(c.foe)} will gather and when, and how many. You march on it`, right(s, c))
          : fx.join('The interpreters agree on a reading, and it is wrong: a feint is taken for the real thing, and you march the legions to the wrong valley', wrong(s, c))) },
      { label: 'Send it to Rome under seal, unread.',
        hint: () => `Dignitas ${sgn(LETTER.romeDig)} (the Senate sees a governor who sends everything home); the war unchanged`,
        effect: (s) => fx.join('The letter goes to Rome with your next dispatch, its seal unbroken, and the courier with it in chains', fx.dignitas(s, LETTER.romeDig)) },
    ],
  },
};
Object.assign(EVENTS, EV);
