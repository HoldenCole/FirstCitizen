// Your tribe. Every citizen was enrolled in one of the 35 tribes, and voted in it. A candidate's own tribesmen
// (tribules) were expected to carry their tribe for him, and a great man kept them sweet for decades with loans,
// dowries, dinners and help in court (Q. Cicero, Commentariolum 18, 32). Elections passed to the Senate under Tiberius
// in AD 14 (Tacitus, Annals 1.15), after which the tribe's goodwill bought honour, not votes.
import type { GameState } from './types';
import { player } from './util';

const TRIBES = ['Aemilia', 'Aniensis', 'Arnensis', 'Camilia', 'Claudia', 'Clustumina', 'Cornelia', 'Esquilina', 'Fabia', 'Falerna', 'Galeria', 'Horatia', 'Lemonia', 'Maecia', 'Menenia', 'Oufentina', 'Palatina', 'Papiria', 'Pollia', 'Pomptina', 'Publilia', 'Pupinia', 'Quirina', 'Romilia', 'Sabatina', 'Scaptia', 'Sergia', 'Stellatina', 'Suburana', 'Teretina', 'Tromentina', 'Velina', 'Voltinia', 'Voturia', 'Collina'];

/** The old gentes gave their names to the rural tribes; the Tullii of Arpinum sat in the Cornelia. */
const EPONYM: Record<string, string> = { Cornelius: 'Cornelia', Claudius: 'Claudia', Fabius: 'Fabia', Aemilius: 'Aemilia', Papirius: 'Papiria', Sergius: 'Sergia', Veturius: 'Voturia', Menenius: 'Menenia', Horatius: 'Horatia', Romilius: 'Romilia', Pupinius: 'Pupinia', Voltinius: 'Voltinia', Camilius: 'Camilia', Galerius: 'Galeria', Lemonius: 'Lemonia', Pollius: 'Pollia', Tullius: 'Cornelia', Julius: 'Fabia', Sempronius: 'Falerna', Licinius: 'Stellatina', Pompeius: 'Clustumina' };

/** Your tribe's name: fixed by your house's name, so father and son vote in the same one. */
export function tribus(s: GameState): string {
  const n = player(s).nomen;
  if (EPONYM[n]) return EPONYM[n];
  let h = 0; for (const ch of String(n)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TRIBES[h % TRIBES.length];
}
/** Goodwill in your tribe, 0..10. */
export const tribeFavor = (s: GameState) => s.flags.tribeFavor ?? 3;
export const bump = (s: GameState, d: number) => { s.flags.tribeFavor = Math.max(0, Math.min(10, tribeFavor(s) + d)); return `your tribe's goodwill ${d >= 0 ? '+' : ''}${d} (now ${tribeFavor(s)}/10)`; };
export const comitia = (s: GameState) => s.year < 14;

/** The vote-tally line, while the tribes still elect. */
export function tribusPart(s: GameState): [string, number] | undefined {
  if (!comitia(s)) return undefined;
  const f = tribeFavor(s);
  if (f >= 4) return [`Your tribe, the ${tribus(s)}`, Math.floor((f - 2) / 2)];
  if (f <= 1) return [`Your tribe, the ${tribus(s)}, sits on its hands`, -1];
  return undefined;
}

