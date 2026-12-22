// The veto and the backlash: the parts the Senate and the actions read (engine/backlash.ts has the scenes).
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { LAWS } from '../data/laws';
import { clamp, rand } from './rng';
import { log, player, stat } from './util';

/** How hated a law is by the bloc that hates it most (0–1); a repeal reverses the stances. */
export function radicalness(lawId: string, repeal = false): number {
  const l = LAWS[lawId];
  if (!l) return 0;
  const st = Object.values(l.stance).map((v) => (repeal ? -v : v));
  return Math.max(0, -Math.min(...st));
}

/** The chance an opposing tribune vetoes a bill you propose. Only bills some bloc truly hates draw one. */
export function vetoChance(s: GameState, lawId: string, repeal = false): number {
  if (imperialNames(s)) return 0;
  const r = radicalness(lawId, repeal);
  if (r < 0.4) return 0;
  return clamp(r * 0.6 - (s.player.popularity - 50) / 300 - stat(player(s), 'intrigue') * 0.005, 0.05, 0.6);
}

/** Called when you propose a bill: a tribune may interpose his veto. */
export function vetoCheck(s: GameState, lawId: string, repeal: boolean): void {
  if (rand(s) < vetoChance(s, lawId, repeal)) s.pending.push({ eventId: 'tribune_veto', ctx: { law: lawId, ...(repeal ? { repeal: 1 } : {}) } });
}

/** Heat left by a radical law: it fades a point a month, and brings trouble while it lasts. */
export function addHeat(s: GameState, n: number): void {
  s.flags.backlashHeat = Math.min(30, (s.flags.backlashHeat ?? 0) + n);
}

/** Called when a bill of yours becomes law. */
export function lawBacklash(s: GameState, lawId: string, repeal: boolean): void {
  const r = radicalness(lawId, repeal);
  if (r >= 0.4) {
    addHeat(s, Math.round(r * 12));
    log(s, `The men who hated the bill have not forgotten who carried it.`, 'politics');
  }
}

