// What a life built, for the last screen: the standing ties and collections the recurring systems leave behind.
import type { GameState } from './types';
import { shortName } from './util';
import { household } from './householdState';
import { followers } from './followingState';
import { myDynast } from './dynastState';
import { tribus } from './tribus';

export function legacyLines(s: GameState): string[] {
  const out: string[] = [];
  const v = s.flags.libraryVols ?? 0;
  if (s.flags.libraryGiven) out.push('His books were given to the people, in a reading-room that bears his name.');
  else if (v) out.push(`A library of ${v.toLocaleString()} rolls.`);
  const fs = followers(s);
  if (fs.length) out.push(`A following in the Senate: ${fs.map((p) => shortName(p)).join(', ')}.`);
  const d = myDynast(s);
  if (d) out.push(`One of ${shortName(d)}'s men to the end.`);
  if (s.sflags.hospes) out.push(`Guest-friend of ${s.sflags.hospes} of ${s.sflags.hospesAt}, by a token broken in half.`);
  if (s.flags.tribeFavor !== undefined) out.push(`The ${tribus(s)}, his tribe, held him at ${s.flags.tribeFavor}/10.`);
  const fr = household(s).filter((x) => x.freed).length;
  if (fr) out.push(`${fr} ${fr === 1 ? 'freedman' : 'freedmen'} who bore his name.`);
  const w = s.people[s.sflags.tutelaOf ?? ''];
  if (w?.alive) out.push(`Guardian of ${shortName(w)}.`);
  return out;
}
