// The fasti. Romans did not number their years: they named them after the two consuls ("in the consulship of
// Messalla and Piso"), and a man's highest hope was that a year would carry his name for ever.
import type { GameState } from './types';
import { log, shortName } from './util';

/** "the consulship of X and Y", with the player first if he is one of them. */
export function consulship(s: GameState, plain = false): string {
  const ids = (s.magistrates.consul ?? []).filter((id) => s.people[id]);
  if (!ids.length) return '';
  if (!plain && ids.includes(s.playerId)) {
    const other = ids.find((id) => id !== s.playerId);
    return other ? `your consulship, with ${shortName(s.people[other])}` : 'your consulship';
  }
  return `the consulship of ${ids.map((id) => shortName(s.people[id])).join(' and ')}`;
}

/** From 1 September 312 the late empire also counted its years in fifteen-year tax cycles, the indictions: 1 to 15, then again. 0 before. */
export function indiction(s: Pick<GameState, 'year' | 'month'>): number {
  if (s.year < 312 || (s.year === 312 && s.month < 8)) return 0;
  const cycles = s.year - 312 + (s.month >= 8 ? 1 : 0);
  return ((cycles - 1) % 15) + 1;
}

const SNAP = ['electionsWon', 'electionsLost', 'lawsPassed', 'battlesWon', 'trialsWon'] as const;

/** At the turn of the year, before the new consuls take office: a line in the annalist's voice for the year just ended. */
export function annalYearly(s: GameState): void {
  const st = s.stats; const pc = s.people[s.playerId];
  const had = s.flags.annSnap === 1;
  const d = (k: typeof SNAP[number]) => st[k] - (s.flags[`ann_${k}`] ?? st[k]);
  const dig = Math.round(pc.dignitas - (s.flags.annDig ?? pc.dignitas));
  const done: string[] = [];
  if (had) {
    const n = (x: number, one: string, many: string) => (x === 1 ? one : `${x} ${many}`);
    if (d('electionsWon')) done.push(`was elected ${n(d('electionsWon'), 'once', 'times')}`);
    if (d('electionsLost')) done.push(`lost ${n(d('electionsLost'), 'an election', 'elections')}`);
    if (d('lawsPassed')) done.push(`carried ${n(d('lawsPassed'), 'a law', 'laws')}`);
    if (d('battlesWon')) done.push(`won ${n(d('battlesWon'), 'a battle', 'battles')}`);
    if (d('trialsWon')) done.push(`won ${n(d('trialsWon'), 'a case', 'cases')} in the courts`);
    if (dig >= 25) done.push('rose in the city\'s esteem');
    else if (dig <= -25) done.push('fell in the city\'s esteem');
  }
  if (done.length && pc.alive) {
    const cos = consulship(s, true);
    const last = done.length > 1 ? `${done.slice(0, -1).join(', ')} and ${done[done.length - 1]}` : done[0];
    const yr = s.year - 1 === 0 ? -1 : s.year - 1;
    log(s, `The annals for ${yr < 0 ? -yr + ' BC' : 'AD ' + yr}: ${cos ? `in ${cos}, ` : ''}${shortName(pc)} ${last}.`, 'info');
  }
  s.flags.annSnap = 1; s.flags.annDig = Math.round(pc.dignitas);
  for (const k of SNAP) s.flags[`ann_${k}`] = st[k];
}
