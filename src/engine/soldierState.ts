// Creating a soldier's service record. Kept free of event imports so newgame.ts can use it.
import type { GameState, Soldier } from './types';
import { PRAENOMINA_M } from '../data/names';
import { pick } from './rng';
import { noteJourney } from './iterVitae';

const COMRADE_NOMINA = ['Vibius', 'Petronius', 'Allienus', 'Titurius', 'Vettius', 'Herennius', 'Pupius', 'Trebonius', 'Lucilius', 'Seius', 'Afranius', 'Numisius', 'Ofonius', 'Pacuvius'];
const NICKNAMES = ['the Mule', 'Sparrow', 'Bald', 'the Greek', 'Squint', 'Bigfoot', 'the Priest', 'Lucky', 'Sour Wine', 'Old Shield'];

/** a new tentmate, with a nickname nobody else in the tent has */
export function makeComrade(s: GameState): string {
  const taken = s.player.soldier?.comrades ?? [];
  const free = NICKNAMES.filter((n) => !taken.some((c) => c.endsWith(`called ${n}`)));
  const own = s.people[s.playerId]?.nomen;
  const nomina = COMRADE_NOMINA.filter((n) => n !== own);
  return `${pick(s, PRAENOMINA_M)} ${pick(s, nomina)}, called ${pick(s, free.length ? free : NICKNAMES)}`;
}

/** A tentmate named in the middle of a sentence: his nickname is set off by a comma on each side
 *  ("Aulus Pupius, called Sparrow, comes with you"). At the end of a sentence or a list, use the name as it is. */
export const comradeMid = (name: string): string => (name.includes(', called ') ? `${name},` : name);

export function enlist(s: GameState, province: string): Soldier {
  const sol: Soldier = {
    rank: 0, renown: 0, regard: 30, bond: 20, province, campaigns: 0, wounds: 0, enlistedYear: s.year,
    comrades: [], lastFight: -1e6,
  };
  s.player.soldier = sol;
  noteJourney(s, province, 'ranks'); // the map of a life (engine/iterVitae.ts, R463)
  for (let i = 0; i < 3; i++) sol.comrades.push(makeComrade(s));
  s.player.inRome = false;
  return sol;
}
