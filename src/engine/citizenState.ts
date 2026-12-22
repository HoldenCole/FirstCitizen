// Roman citizenship for players who start without it (Italian allies, provincial auxiliaries).
// Kept free of event imports so the soldier's discharge can grant it.
import type { GameState } from './types';
import { log, player } from './util';
import { isFreedman } from './libertusState';

export const isCitizen = (s: GameState): boolean => !s.flags.peregrinus && !s.flags.latinus;

/** Make the player (and so his house) Roman citizens. Returns the effect text. */
export function grantCitizenship(s: GameState, why: string): string {
  if (isCitizen(s)) return '';
  delete s.flags.peregrinus;
  delete s.flags.latinus; // a Junian Latin (engine/libertus.ts)
  // an Italian made a citizen serves in the legions from now on: there is no allied wing for him to go back to
  if (s.player.soldier?.unit === 'ala') delete s.player.soldier.unit;
  const pc = player(s);
  s.flags.newCitizen = s.year;
  s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${pc.praenomen} ${pc.nomen} was made a citizen of Rome, ${why}.`);
  log(s, `CIVIS ROMANUS SUM: you are a Roman citizen, ${why}.`, 'good');
  return `You are now a Roman citizen (${why}): ${isFreedman(s) ? 'you may make a will, and what you have is your children\'s' : 'you may vote, stand for office, and appeal to the people'}`;
}

/** Citizenship earned by a non-citizen soldier on leaving the ranks. */
export function dischargeCitizenship(s: GameState, rank: number, campaigns: number): string {
  if (isCitizen(s)) return '';
  const aux = s.player.soldier?.unit === 'auxilia';
  if (rank >= 3 && (aux || campaigns >= 4)) return grantCitizenship(s, (s.year - (s.player.soldier?.enlistedYear ?? s.year) >= 15 ? 'for long service as a centurion' : 'for your service as a centurion'));
  if (aux && campaigns >= 6) return grantCitizenship(s, 'by the bronze diploma of an honourable discharge');
  return aux ? 'You leave without the diploma: too few campaigns for the citizenship' : 'You are an ally still: only centurions of four campaigns, and a few of the decorated, are given the citizenship';
}
