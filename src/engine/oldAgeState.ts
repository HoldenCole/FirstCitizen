// What age does to a man, in one place and pure, so that every road to an office, a command or an action can ask it.
// Rome had its own numbers. Seneca (On the Shortness of Life 20.4) says that the law enlists no soldier after fifty and
// summons no senator after sixty; the sexagenarii were the butt of a proverb, "sixty-year-olds off the bridge" (Festus;
// Cicero, For Roscius of Ameria 100). The posts of the city were another matter: Lucius Volusius died Prefect of the City
// at ninety-three (Tacitus, Annals 13.30), and Turannius ran the grain past ninety (Seneca, 20.3), so those have no limit.
// The infirmities are traits (data/traits.ts), so that they show on the character screen and weigh in every odds by
// themselves; whether Rome knows of one is flags.aetHid_<trait>. The scenes are in engine/oldAge.ts.
import type { GameState, Person } from './types';
import { clamp } from './rng';
import { age, player } from './util';

/** No post at the public's bidding after this (imperial posts abroad, roads, a place on a staff, the young men's offices). */
export const LAST_AGE = 60;
/** No province or army after this. */
export const FIELD_AGE = 65;
/** The great prefectures of a knight that need a horse, a ship or a whole day on the feet. */
export const HARD_AGE = 70;

export const INFIRMITIES = ['dim_eyes', 'deaf', 'tremor', 'short_breath', 'forgetful', 'gouty'] as const;
export type Infirmity = (typeof INFIRMITIES)[number];
export const infirmities = (p: Person): Infirmity[] => INFIRMITIES.filter((k) => p.traits.includes(k));
export const hiddenInf = (s: GameState, k: string): boolean => !!s.flags[`aetHid_${k}`];
/** What Rome can see is wrong with him. */
export const openInf = (s: GameState): Infirmity[] => infirmities(player(s)).filter((k) => !hiddenInf(s, k));

/** The most his body can do at this age: from sixty it falls 1.6 a year from 90, and 3 for each lasting infirmity. */
export function healthCeiling(s: GameState, p: Person = player(s)): number {
  const a = age(s, p);
  if (a < 60) return 100;
  return clamp(Math.round(90 - (a - 60) * 1.6 - infirmities(p).length * 3), 30, 100);
}

export type Work = 'post' | 'field' | 'hard';
const LIMIT: Record<Work, number> = { post: LAST_AGE, field: FIELD_AGE, hard: HARD_AGE };
const WHY: Record<Work, string> = {
  post: `For men up to ${LAST_AGE}: the law asks no public work of a man past that age.`,
  field: `No army or province goes to a man past ${FIELD_AGE}: he is excused from the camp and the road.`,
  hard: `For men up to ${HARD_AGE}: it is work for a man who can still be on his feet from dawn to dusk.`,
};
/** Why a man of his age is not given this work, or null. The one rule every appointment asks. */
export const tooOldFor = (s: GameState, work: Work): string | null => (age(s, player(s)) > LIMIT[work] ? WHY[work] : null);

const BODY: [string, string][] = [
  ['blind', 'A blind man cannot lead an army.'],
  ['short_breath', 'You cannot ride a mile without stopping for breath, and everyone who decides these things has seen it.'],
  ['gouty', 'A man who is carried to the Forum with a swollen foot is not sent to an army.'],
  ['tremor', 'Your hands shake on the reins, and the men who give out armies have seen it.'],
];
/** Why his body keeps him from the camp and the saddle: only what is known counts (a man may hide it). */
export const unfitFor = (s: GameState): string | null => {
  const pc = player(s);
  return BODY.find(([k]) => pc.traits.includes(k) && !hiddenInf(s, k))?.[1] ?? null;
};
/** Age first, then the body: no army, no province, no legion. */
export const fieldBar = (s: GameState): string | null => tooOldFor(s, 'field') ?? unfitFor(s);
/** A place on another man's staff, or an officer's post abroad. */
export const staffBar = (s: GameState): string | null => tooOldFor(s, 'post') ?? unfitFor(s);

/** Books need eyes, his own or another's: a secretary in the house, or the slave set aside to read to him. */
export function readBar(s: GameState): string | null {
  const t = player(s).traits;
  if (!t.includes('blind') && !t.includes('dim_eyes')) return null;
  if (s.flags.aetReader || (s.player.household ?? []).some((x) => x.role === 'scriba')) return null;
  return `${t.includes('blind') ? 'You are blind' : 'You can no longer make out the letters'}, and no one in the house reads to you: buy a secretary (Actions, Buy a Skilled Slave).`;
}
/** The open Forum needs a chest; the courts and the House are smaller rooms. */
export const rostraBar = (s: GameState): string | null =>
  (player(s).traits.includes('short_breath') ? 'You have not the breath to be heard across the open Forum. The courts and the Senate are smaller places.' : null);
/** The drill-field. */
export const armsBar = (s: GameState): string | null => {
  const t = player(s).traits;
  return t.includes('blind') ? 'You are blind.' : t.includes('short_breath') ? 'You have not the breath for the drill-field.' : t.includes('gouty') ? 'You cannot stand on that foot, let alone fence on it.' : null;
};

/** One scene of old age in this many months, whichever file it comes from. */
export const AETAS_GAP = 8;
export const AETAS_FROM = 58;
export const aetasQuiet = (s: GameState): boolean => s.flags.aetasAt === undefined || s.stats.monthsPlayed - s.flags.aetasAt >= AETAS_GAP;

/** The old head of the house who has handed it over and lives on in it. */
export const oldHead = (s: GameState): Person | undefined => {
  const p = s.sflags.oldHead ? s.people[s.sflags.oldHead] : undefined;
  return p?.alive && p.id !== s.playerId ? p : undefined;
};
/** What is remembered between him and the man who has the house now (sflags.oldHeadMemo), told again at his deathbed. */
export const memoOf = (s: GameState): string[] => (s.sflags.oldHeadMemo ?? '').split(',').filter(Boolean);
export const addMemo = (s: GameState, k: string): void => { if (!memoOf(s).includes(k)) s.sflags.oldHeadMemo = [...memoOf(s), k].join(','); };
export function clearOldHead(s: GameState): void {
  delete s.sflags.oldHead; delete s.sflags.oldHeadMemo; delete s.sflags.oldHeadDone; delete s.flags.oldHeadSeal;
  for (const k of ['paterEpistAt', 'paterEpistN', 'paterGraece']) delete s.flags[k];
  delete s.sflags.paterRel; delete s.sflags.paterWhere;
}
