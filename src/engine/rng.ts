import type { GameState } from './types';

// mulberry32 — tiny, fast, deterministic. The state lives inside GameState.rng
// so saves and replays stay reproducible.
export function nextRandom(s: { rng: number }): number {
  let t = (s.rng = (s.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const rand = nextRandom;

export function randInt(s: GameState, min: number, max: number): number {
  return min + Math.floor(nextRandom(s) * (max - min + 1));
}

export function chance(s: GameState, p: number): boolean {
  return nextRandom(s) < p;
}

/** How many prose lists the save remembers. */
const LINE_MEMORY_CAP = 400;

function hashLine(x: string): string {
  let h = 2166136261;
  for (let i = 0; i < x.length; i++) h = Math.imul(h ^ x.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

/** A list of prose lines (not names or ids): picks from it should not repeat until every line has had its turn. */
const isProse = (arr: readonly unknown[]) => arr.length >= 2 && arr.length <= 30 && typeof arr[0] === 'string' && (arr[0] as string).length > 25;

export function pick<T>(s: GameState, arr: readonly T[]): T {
  const r = nextRandom(s);
  if (!isProse(arr)) return arr[Math.floor(r * arr.length)];
  // per-save line memory: each list remembers which lines it has used, and serves the rest first
  const mem = (s.lineMemory ??= {});
  const key = hashLine(arr[0] as string);
  if (!(key in mem)) {
    const keys = Object.keys(mem);
    if (keys.length >= LINE_MEMORY_CAP) delete mem[keys[0]];
  }
  const full = 2 ** arr.length - 1;
  const used = (mem[key] ?? 0) & full;
  let left = 0;
  for (let i = 0; i < arr.length; i++) if (!(used & (1 << i))) left++;
  let n = Math.floor(r * left);
  let idx = 0;
  for (let i = 0; i < arr.length; i++) {
    if (used & (1 << i)) continue;
    if (n-- === 0) { idx = i; break; }
  }
  const now = used | (1 << idx);
  // a used-up list starts again, but never with the line it just gave
  mem[key] = now === full ? 1 << idx : now;
  return arr[idx];
}

export function weightedPick<T>(s: GameState, items: readonly T[], weight: (t: T) => number): T | undefined {
  let total = 0;
  for (const it of items) total += Math.max(0, weight(it));
  if (total <= 0) return undefined;
  let r = nextRandom(s) * total;
  for (const it of items) {
    r -= Math.max(0, weight(it));
    if (r <= 0) return it;
  }
  return items[items.length - 1];
}

/** Approximately normal with mean 0, sd 1. */
export function gauss(s: GameState): number {
  return (nextRandom(s) + nextRandom(s) + nextRandom(s) + nextRandom(s) - 2) * 1.732;
}

export function shuffle<T>(s: GameState, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom(s) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
