// Your tribe. Every citizen was enrolled in one of the 35 tribes, and voted in it. A candidate's own tribesmen
// (tribules) were expected to carry their tribe for him, and a great man kept them sweet for decades with loans,
// dowries, dinners and help in court (Q. Cicero, Commentariolum 18, 32). Elections passed to the Senate under Tiberius
// in AD 14 (Tacitus, Annals 1.15), after which the tribe's goodwill bought honour, not votes.
import type { GameState } from './types';
import { gentes, player } from './util';
import { rivals } from './rivalState';
import { freedHouse, urbanTribe } from './libertusState';

const TRIBES = ['Aemilia', 'Aniensis', 'Arnensis', 'Camilia', 'Claudia', 'Clustumina', 'Cornelia', 'Esquilina', 'Fabia', 'Falerna', 'Galeria', 'Horatia', 'Lemonia', 'Maecia', 'Menenia', 'Oufentina', 'Palatina', 'Papiria', 'Pollia', 'Pomptina', 'Publilia', 'Pupinia', 'Quirina', 'Romilia', 'Sabatina', 'Scaptia', 'Sergia', 'Stellatina', 'Suburana', 'Teretina', 'Tromentina', 'Velina', 'Voltinia', 'Voturia', 'Collina'];

/** The old gentes gave their names to the rural tribes; the Tullii of Arpinum sat in the Cornelia. */
const EPONYM: Record<string, string> = { Cornelius: 'Cornelia', Claudius: 'Claudia', Fabius: 'Fabia', Aemilius: 'Aemilia', Papirius: 'Papiria', Sergius: 'Sergia', Veturius: 'Voturia', Menenius: 'Menenia', Horatius: 'Horatia', Romilius: 'Romilia', Pupinius: 'Pupinia', Voltinius: 'Voltinia', Camilius: 'Camilia', Galerius: 'Galeria', Lemonius: 'Lemonia', Pollius: 'Pollia', Tullius: 'Cornelia', Julius: 'Fabia', Sempronius: 'Falerna', Licinius: 'Stellatina', Pompeius: 'Clustumina' };

/** Your tribe's name: fixed by your house's name, so father and son vote in the same one. */
export const tribus = (s: GameState): string => (freedHouse(s) ? urbanTribe(s, player(s).nomen) : tribeOf(player(s).nomen));
/** The tribe a house of this nomen votes in. */
export function tribeOf(n: string): string {
  if (EPONYM[n]) return EPONYM[n];
  let h = 0; for (const ch of String(n)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TRIBES[h % TRIBES.length];
}
/** Goodwill in your tribe, 0..10. */
export const tribeFavor = (s: GameState) => s.flags.tribeFavor ?? 3;
export const bump = (s: GameState, d: number) => { s.flags.tribeFavor = Math.max(0, Math.min(10, tribeFavor(s) + d)); return `your tribe's goodwill ${d >= 0 ? '+' : '−'}${Math.abs(d)} (now ${tribeFavor(s)}/10)`; };
export const comitia = (s: GameState) => s.year < 14;
/** A man's tribe is part of his name, and means something to him, until everyone is a citizen (AD 212); after that it is all
 *  but gone from the inscriptions. */
export const tribesLive = (s: GameState) => s.year < 212;

/** A rival house enrolled in your own tribe: its men split the tribe's vote with you. */
export function rivalInTribe(s: GameState): string | undefined {
  const mine = tribus(s);
  for (const r of rivals(s)) { const f = s.families[r.famId]; if (f && f.id !== s.playerFamilyId && tribeOf(f.nomen) === mine) return gentes(f.nomen); }
  return undefined;
}

/** The vote-tally line, while the tribes still elect. */
export function tribusPart(s: GameState): [string, number] | undefined {
  if (!comitia(s)) return undefined;
  const f = tribeFavor(s);
  const r = rivalInTribe(s);
  if (f >= 4) { const v = Math.floor((f - 2) / 2) - (r ? 1 : 0); return v > 0 ? [`Your tribe, the ${tribus(s)}${r ? `, split with the ${r}` : ''}`, v] : undefined; }
  if (f <= 1) return [`Your tribe, the ${tribus(s)}, sits on its hands`, -1];
  return undefined;
}

