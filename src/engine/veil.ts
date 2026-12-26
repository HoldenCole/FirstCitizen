// What the other one will think of it is found out by saying it (R545). In a scene that is only talk, the hint of a choice
// keeps to what you spend, promise or risk; "his opinion +4" goes out of sight into the option's `details`, which the
// window may show on hover, and comes back into the hint for a reader who has asked for it (`flags.talkShown`). A choice
// with odds keeps every word of them, whatever hangs on it. Choices that are acts and not words (a vote, a loan, a law)
// are left as they were. The great man's talk does the same by itself (engine/sermo.ts).
import type { GameState } from './types';
import { EVENTS } from './events';

/** Scenes of talk among those nearest to you, and at the table. */
const TALKS = [
  'near_asks', 'near_quarrel', 'sponsa_loquitur', 'nuptiae_meae', 'convivium',
  'mater_basket', 'mater_fever', 'mater_letter', 'mater_end', 'uxor_clay', 'uxor_enemy', 'uxor_sold', 'uxor_bad', 'uxor_stamp', 'uxor_pit',
  'filius_rooms', 'filius_mimic', 'filius_offer', 'filius_table', 'filius_after', 'filia_letters', 'filia_box', 'filia_answer', 'filia_visit', 'filia_bundle',
  'servus_chreste', 'servus_widow', 'servus_offer', 'servus_shop', 'servus_chreste_comes', 'mates_door', 'mates_letter', 'mates_story', 'mates_last', 'wife_salon_move', 'daughter_heart',
];
const OPINION = /^(?:(?:his|her|their|your [\w' ]+?|[\w' ]+?'s|the [\w' ]+?'s) )?opinion(?: of you)? [+−±-]?\d+(?: \([^)]*\))?$/i;
/** The hint without what somebody will think: each clause that says only that is taken out, unless it hangs on odds. */
export function veiled(hint: string): string {
  if (!/opinion/i.test(hint)) return hint;
  const out = hint.split('; ').map((part) => {
    if (/%|otherwise/.test(part)) return part;
    return part.split(', ').filter((x) => !OPINION.test(x.replace(/\.$/, '').trim())).join(', ');
  }).filter(Boolean).join('; ');
  return out && out.charAt(0).toUpperCase() + out.slice(1);
}
const NOTHING = 'Nothing is staked but what they think of you';

const keep = <F extends (...a: never[]) => unknown>(f: F, from: unknown): F => { const src = String(from); f.toString = () => src; return f; };
let laid = false;
/** Once, after every other layer (engine/game.ts). */
export function layVeil(): void {
  if (laid) return;
  laid = true;
  for (const id of TALKS) for (const o of EVENTS[id]?.options ?? []) {
    const { hint } = o;
    if (!hint) continue;
    o.details = hint;
    o.hint = keep((s: GameState, c) => { const t = hint(s, c); return s.flags.talkShown ? t : t && (veiled(t) || NOTHING); }, hint);
  }
}
