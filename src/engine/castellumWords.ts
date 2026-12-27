// The fort (R586). A historian found a soldier of AD 98 asleep in the camp that Polybius describes: leather and tent pegs,
// year after year. From Augustus on the armies lived in forts built to last. Eight men (a contubernium) had a room in a
// barrack block, with a smaller one in front of it for the kit; the centurion lived at the end of the block; in the middle
// stood the headquarters, with the standards and the strongroom under them, the granaries and the hospital; the bath house
// was outside the gate, for fear of fire, and a village had grown up along the road beside it. The tents were for the summer
// and the enemy, and there they are left alone.
// The scenes of the camp are told in the words of the fort when the man who reads them is living in one. Nothing else in
// them changes: no dice, no numbers. A man of the cohorts is spoken of as one, too: he is in no legion (R586, point 3).
import type { GameState } from './types';
import { fortAge, inCohort, inFort } from './castellumState';

type Rule = [RegExp, string];
/** Things said of one scene only, before the common words. */
const OWN: Record<string, Rule[]> = {
  novicius_tent: [
    [/The tent is leather, and ten feet across, and it has eight men in it/, 'The room is fifteen feet by twelve, and it has eight men in it'],
    [/There is one dry place, by the pole, and one wet one, by the flap\. The mule sleeps outside, and is thought to have the best of it\./, 'There is one dry bed, by the hearth, and one wet one, where a tile has gone from the roof. The mule has a stall in the stable, and is thought to have the best of it.'],
    [/has the dry place, because/, 'has the dry one, because'],
    [/comes in under your shoulder and goes out by your knee/, 'comes in at your shoulder and goes out by your knee, and under the door'],
    [/Dig a trench round the tent, in the rain, by yourself\./, 'Get up on the roof, in the rain, by yourself, and see to the tile.'],
    [/one place up from the flap/, 'one place nearer to the hearth'],
  ],
  tent_silver: [
    [/There was a baggage train, and it was counted, as the rule is, by the quaestor's men, to be sold for the good of all\. It was one cup short\./, 'There is a chest in the cellar under the standards, and the clerks count what is in it four times a year, and this time they were one cup short.'],
    [/with his arm down a hole where the tent peg goes/, 'with his arm down a hole in the floor, where there ought to have been a board'],
  ],
  tent_saving: [[/on the same stretch of rampart/, 'on the same stretch of wall']],
  tent_wound: [[/The legion marches in the morning\. They will leave him here in the hospital shed, with the fevers\./, 'The cohorts go back to the fort in the morning. They will leave him here, in the hospital of a place whose name you never learned, with the fevers.']],
  contubernalis: [
    [/on the tent pole/, 'in strokes on the wall by the lamp'],
    [/on the inside, against the leather/, 'on the inside, against the wall'],
    [/The centurion is three tents away/, 'The centurion is three doors away'],
    [/There is a hen in the tent\./, 'There is a hen in the barrack room.'],
    [/He looks at the tent\. "I have/, 'He looks at the door of your room. "I have'],
    [/he has gone along the tents, looking at the kit, and he has stopped at yours/, 'he has gone along the block, looking at the kit, and he has stopped at your door'],
    [/he is not in your tent, for they have one of their own/, 'he is not in your room, for the optio has one of his own'],
    [/comes in under the tent flap/, 'comes in at the door'],
    [/on his side, near the flap/, 'on his side, near the door'],
  ],
  contub_fallen: [
    [/The fever came into the winter camp with the rain/, 'The fever came into the fort with the rain'],
    [/in the corner of the tent/, 'in the corner of the room'],
    [/The camp is on low ground/, 'The fort is on low ground'],
    [/in the hospital tent/, 'in the hospital'],
    [/The watchword tablet came back unmarked from the post of/, 'The man who goes round with the lantern had no answer from the post of'],
    [/The court of tribunes took an hour/, 'The prefect sat on it for an hour'],
    [/in the street between the tents/, 'in the street between the barracks'],
    [/into your tent/, 'into your room'],
  ],
  camp_fever: [[/Wet tents, short rations and the cold/, 'Smoke, damp walls and the cold'], [/hospital tents?/g, 'hospital'], [/Men are dying in the hospital/, 'Every bed round the hospital court has two in it, and men are dying there']],
  tie_door: [[/outside your tent/, 'at the door of your barrack']],
  novicius_cudgels: [[/from the tribune's tent to the gate/, 'from the headquarters to the gate']],
  novicius_theft: [[/When you gave your names in at the camp/, 'When you gave your names in at the fort'], [/fallen behind the pole/, 'fallen behind the bench'], [/Behind the pole/, 'Behind the bench']],
  novicius_corn: [[/there is a hand-mill to a tent, and it is the mule's whole reason for being there/, 'there is a hand-mill to a room, and an oven behind the bank for the whole century']],
  novicius_novus: [[/in the wet place by the flap/, 'in the cold place by the door']],
  offer_follow: [[/you put up the tent with its door to the north, as you always have/, 'they give you a room at the end of a block, with somebody else\'s name scratched on the door, and you take the same places in it that you have always had']],
  limes_noble: [[/who camp beside your cohort/, 'who have the stables next to your cohort'], [/how it builds its camp at night/, 'how it builds its camp at night when it is on the march']],
};
/** The common words: places first, then the men who share them. */
const COMMON: Rule[] = [
  [/\b(on|of) (your|Your|the) (?:tent|Tent) pole\b/g, '$1 $2 doorpost'], [/\bon the roof of your tent\b/g, 'on your roof'], [/\bon Your Tent\b/g, 'on Your Roof'], [/\bthe tent came down\b/g, 'half the roof came down'],
  [/\bin the next tent\b/g, 'in the next room'], [/\bfrom the next tent\b/g, 'from the next room'], [/\bthe nearest tent\b/g, 'the nearest block'],
  [/\bthe straw of the tent next to yours\b/g, 'the straw of the room next to yours'], [/\bthe two tents next to yours\b/g, 'the two rooms next to yours'], [/\bthree tents\b/g, 'three rooms'],
  [/\bfrom tent to tent\b/g, 'from door to door'], [/\bround the tents\b/g, 'round the barracks'], [/\bbetween the tents\b/g, 'between the barracks'], [/\balong the tents\b/g, 'along the block'],
  [/\bthe hospital tents?\b/g, 'the hospital'], [/\b(?:the (?:general|legate|governor|tribune|prefect)'s tent)\b/g, 'the headquarters'], [/\bhis headquarters tent\b/g, 'his headquarters'],
  [/\bIt is raining on the leather\b/g, 'It is raining on the tiles'],
  [/\b(outside|into|to) your tent\b/g, '$1 your room'], [/\bin (?:the|your) tent\b/g, 'in the barrack room'], [/\bin the same tent\b/g, 'in the same room'], [/\bin a tent\b/g, 'in a barrack room'],
  [/\bfrom the back of the tent\b/gi, 'From the back of the room'], [/\ball the way back to the tent\b/g, 'all the way back to the barracks'],
  [/\bin the Tent\b/g, 'in the Barracks'], [/\bevery tent\b/g, 'every mess'], [/\byour old tent\b/g, 'your old mess'],
  [/\btent-party's\b/g, 'mess\'s'], [/\btent-party\b/g, 'mess'],
  [/\b(the|your|own|whole|old|The|Your) tent\b/g, '$1 mess'], [/\b(everybody|somebody) in a tent\b/g, '$1 in a mess'], [/\bfor the tent\b/g, 'for the mess'], [/\baddressed to the tent\b/g, 'addressed to the mess'],
];
/** Whoever shares a room shares a table: on campaign too he is a messmate. */
const MATES: Rule[] = [[/\btentmate/g, 'messmate'], [/\bTentmate/g, 'Messmate']];
/** A cohort of the allies or the auxiliaries is no legion. Only "the legion" that is his own is meant: a numbered or a named one is let be. */
const COHORT: Rule[] = [
  [/\b(the|The|your|Your|a|whole|this|same|every) legion's\b/g, '$1 cohort\'s'], [/\b(the|The|your|Your|whole|this|same) legion\b(?! (?:of|from|in|on the)\b)/g, '$1 cohort'],
  [/\bA legionary\b/g, 'A soldier'], [/\ba legionary\b/g, 'a soldier'],
];
/** A pitched camp is still one, whoever is told of it: the barley and the tents outside the rampart. */
const KEEP = /tents? outside (?:the )?rampart|camp-tent/;
/** The days of a campaign, a siege or a battle that a scene names: there the tents stand. */
const FIELD = /^(?:hg_|hwc_|clades_(?!war_end)|soldier_battle|soldier_fight|battle|stage_|dac_|capt_|comes_|cann_|decimatio|moment_(?!guard)|evocatio|town_falls)/;

export function fortWords(id: string, t: string): string {
  let out = t;
  for (const [re, to] of OWN[id] ?? []) out = out.replace(re, to);
  return KEEP.test(out) ? out : COMMON.reduce((a, [re, to]) => a.replace(re, to), out);
}
export const cohortWords = (t: string): string => COHORT.reduce((a, [re, to]) => a.replace(re, to), t);
/** The words for a scene that this man has before him now. Asked before an answer takes effect, since that may take him out of the ranks. */
export function wordsNow(s: GameState, id: string): ((t: string) => string) | undefined {
  if (!s.player?.soldier) return undefined;
  const age = fortAge(s), fort = inFort(s) && !FIELD.test(id), cohort = inCohort(s) && !/^(?:hg_|hwc_|clades_(?!war_end))/.test(id);
  if (!age && !cohort) return undefined;
  return (t) => {
    const a = fort ? fortWords(id, t) : t, b = age ? MATES.reduce((x, [re, to]) => x.replace(re, to), a) : a;
    return cohort ? cohortWords(b) : b;
  };
}
