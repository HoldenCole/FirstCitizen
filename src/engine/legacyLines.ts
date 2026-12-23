// What a life built, for the last screen: the standing ties and collections the recurring systems leave behind.
import type { GameState } from './types';
import { shortName } from './util';
import { household } from './householdState';
import { followers } from './followingState';
import { myDynast } from './dynastState';
import { tribus } from './tribus';
import { player } from './util';
import { TRAITS } from '../data/traits';
import { freedHouse } from './libertusState';
import { kinLine } from './libertusKin';
import { farmLine } from './promissa';
import { orbisLine } from './parvusOrbis';
import { honosLegacy } from './honos';
import { lisLegacy } from './lis';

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
  if (s.flags.tribeFavor !== undefined && s.year < 212) out.push(`The ${tribus(s)}, his tribe, held him at ${s.flags.tribeFavor}/10.`);
  const fr = household(s).filter((x) => x.freed).length;
  if (fr) out.push(`${fr} ${fr === 1 ? 'freedman' : 'freedmen'} who bore his name.`);
  const w = s.people[s.sflags.tutelaOf ?? ''];
  if (w?.alive) out.push(`Guardian of ${shortName(w)}.`);
  if (freedHouse(s) && s.sflags.libKin) { const l = kinLine(s); if (l) out.push(l); } // the one he left in slavery (R555)
  const farm = farmLine(s); if (farm) out.push(farm); // the farm he left for the standards
  const orbis = orbisLine(s); // his years in exile, or in the country (R555)
  if (orbis) out.push(orbis);
  const hon = honosLegacy(s); if (hon) out.push(hon); // his first year in office, where he began in it (R716)
  const lis = lisLegacy(s); if (lis) out.push(lis); // the matter of his first years (R703)
  const names = (s.sflags.famaDone ?? '').split(',').filter((t) => t && player(s).traits.includes(t)).map((t) => TRAITS[t]?.name.toLowerCase()).filter(Boolean);
  if (names.length) out.push(`Rome called him ${names.join(', ')}.`);
  const fb = household(s).find((x) => x.id === s.sflags.foster);
  if (fb) out.push(`${fb.name}, his foster-brother, ${fb.freed ? 'his freedman' : 'still at his side'}.`);
  if (s.sflags.dogName) out.push(`${s.sflags.dogName}, his dog, waiting at the door.`);
  if (s.flags.partes) out.push(`Shares worth ${s.flags.partes.toLocaleString()} denarii in a tax company, held in a knight's name.`);
  if (s.flags.colonies) out.push(`Veterans settled on the land in ${s.flags.colonies} ${s.flags.colonies === 1 ? 'colony' : 'colonies'}.`);
  if (s.sflags.historiaLine && s.sflags.historiaOf === s.playerId) out.push(s.sflags.historiaLine); // engine/historicus.ts
  return out;
}
