// The calendar ahead: the fixed dates of the next few months, so a man can prepare for them (engine only reads state).
import { trialWhen } from './courts';
import type { GameState } from './types';
import { pollYear, toPolls } from './romanYear';
import { marketWait } from './nundinae';
import { age, player } from './util';

export interface Coming { months: number; text: string; /** where it hangs on something else than the calendar */ when?: string }

/** Months from now until calendar month m (0 if it is this month). */
const until = (s: GameState, m: number) => (m - s.month + 12) % 12;

export function upcoming(s: GameState, horizon = 6): Coming[] {
  const pc = player(s);
  const out: Coming[] = [];
  const add = (months: number, text: string) => { if (months >= 0 && months <= horizon) out.push({ months, text }); };
  const adult = age(s, pc) >= 18 && !pc.exiled;
  if (adult && s.player.inRome) {
    add(marketWait(s), 'a busy market day'); // there was one every eighth day: this is one that brings him something (R850)
    if (age(s, pc) >= 20) add(s.flags.compitaliaYear === s.year ? 12 - s.month : s.month === 0 ? 0 : 12 - s.month, 'the Compitalia');
    if (s.year < 390 && !(s.month === 9 && s.flags.octoberKept === s.year)) add(until(s, 9), 'the October Horse');
  }
  if (pc.currentOffice === 'consul' && s.flags.feriaeYear !== s.year && s.month <= 4) add(s.month < 2 ? 2 - s.month : 0, 'the Latin Festival on the Alban Mount');
  const c = s.player.candidacy;
  if (c && c.year === pollYear(s) && toPolls(s) >= 0) add(toPolls(s), 'the elections');
  const t = s.player.trial;
  // a charge that waits for his office or his road has no month yet: it was "next month" for half a year (R728)
  const wait = t && (t.playerRole === 'defendant' || !s.player.inRome) ? trialWhen(s) : 'next month';
  if (t && wait !== 'next month') out.push({ months: Math.min(horizon, 6), text: 'your trial', when: wait });
  else if (t) add((t.year - s.year) * 12 + t.month - s.month, 'your trial');
  // loans falling due have their own lines in Threads
  return out.sort((a, b) => a.months - b.months);
}

/** "this month", or "when you lay down your office" */
export const whenComing = (c: Coming): string => c.when ?? whenText(c.months);
export const whenText = (m: number) => (m === 0 ? 'this month' : m === 1 ? 'next month' : `in ${m} months`);
