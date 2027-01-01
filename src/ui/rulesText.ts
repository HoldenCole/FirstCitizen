// The words for the rules of the world (engine/rules.ts): the four dials on the new-game screen and the line in the
// menu. Every number is worked out from RULE_SCALE, so a change to a factor changes the words with it.
import { RULE_KEYS, RULE_SCALE, growthOf, rulesOf, type RuleKey } from '../engine/rules';
import { GROWTH_SAY, growthTip } from '../engine/usus';
import type { GameState, RuleLevel } from '../engine/types';

/** The chance of a chance scene in a month at the ordinary pace, and its share in a month after one with a scene:
 *  engine/turn.ts (RANDOM_EVENT_CHANCE, AFTER_SCENE) multiplies these same numbers by the dial (tests/rules.test.ts
 *  holds them together). */
export const BASE_SCENE_CHANCE = 0.3;
export const AFTER_SCENE_SHARE = 0.5;

const pct = (x: number): string => `${Math.round(x * 100)}%`;
/** "40% less often" for a factor of 0.6, "50% more often" for 1.5, and `same` at 1. */
const shift = (f: number, less: string, more: string, same: string): string => (f < 1 ? `${pct(1 - f)} ${less}` : f > 1 ? `${pct(f - 1)} ${more}` : same);

export interface RuleText {
  /** the dial's name on the new-game screen and in the menu */
  name: string;
  /** what each setting is called, from the gentlest to the hardest */
  label: Record<RuleLevel, string>;
  /** one line for a setting, with the number it changes */
  desc: (lv: RuleLevel) => string;
}

export const RULE_TEXT: Record<RuleKey, RuleText> = {
  pace: {
    name: 'Pace of life',
    label: { low: 'Quiet', normal: 'Ordinary', high: 'Busy' },
    // the roll is made only in a month that brings no other scene (engine/turn.ts), so the line says so
    desc: (lv) => `In a month that brings no other scene, a chance scene comes ${pct(BASE_SCENE_CHANCE * RULE_SCALE.pace[lv])} of the time${lv === 'normal' ? '' : ` (${pct(BASE_SCENE_CHANCE)} in the ordinary world)`}, and half as often in the month after a scene.`,
  },
  mortality: {
    name: 'Mortality',
    label: { low: 'Gentle', normal: 'Roman', high: 'Harsh' },
    desc: (lv) => `Sickness and age kill ${shift(RULE_SCALE.mortality[lv], 'less often than', 'more often than', 'as often as')} they did in Rome, you and your house included.`,
  },
  frontiers: {
    name: 'Frontiers',
    label: { low: 'Quiet', normal: 'Ordinary', high: 'Restless' },
    desc: (lv) => `The peoples beyond the frontier make war ${shift(RULE_SCALE.frontiers[lv], 'less often', 'more often', 'as often as they ever did')}.`,
  },
  rivals: {
    name: 'Rivals',
    label: { low: 'Forgiving', normal: 'Ordinary', high: 'Relentless' },
    desc: (lv) => `Rival houses press their plans ${shift(RULE_SCALE.rivals[lv], 'more slowly', 'faster', 'as fast as their hatred and cunning allow')}.`,
  },
  chance: {
    name: 'Chance',
    label: { low: 'Few', normal: 'Usual', high: 'Many' },
    desc: (lv) => `Strangers, accidents and strokes of luck find you ${lv === 'low' ? 'three or four' : lv === 'high' ? 'six or seven' : 'about five'} times a year.`,
  },
};

/** The dial that is a number and not a word (engine/usus.ts, R885). */
export const GROWTH_NAME = 'Battle experience';

/** A setting's name inside a sentence: "busy", but "Roman". */
const word = (label: string): string => (label === 'Roman' ? label : label.toLowerCase());

/** "Pace of life busy · Mortality Roman · Frontiers quiet · Rivals ordinary": this game's rules, for the menu. */
export const rulesLine = (s: GameState): string => RULE_KEYS.filter((k) => k !== 'chance' || rulesOf(s).chance).map((k) => `${RULE_TEXT[k].name} ${word(RULE_TEXT[k].label[rulesOf(s)[k] ?? 'normal'])}`).concat(rulesOf(s).usus === undefined ? [] : [`${GROWTH_NAME} ${GROWTH_SAY[growthOf(s)].toLowerCase()}`]).join(' · ');

/** Each of this game's rules with the number it changes, one to a line (the menu line's tooltip). */
export const rulesTip = (s: GameState): string => RULE_KEYS.map((k) => `${RULE_TEXT[k].name}: ${RULE_TEXT[k].desc(rulesOf(s)[k] ?? 'normal')}`).concat(`${GROWTH_NAME}: ${growthTip(growthOf(s))}`).join('\n');
