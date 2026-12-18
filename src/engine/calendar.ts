// The calendar ahead: the fixed dates of the next few months, so a man can prepare for them (engine only reads state).
import type { GameState } from './types';
import { ELECTION_MONTH } from '../data/offices';
import { EVERY as MARKET_EVERY } from './nundinae';
import { absMonth } from './courts';
import { age, player } from './util';

export interface Coming { months: number; text: string }

/** Months from now until calendar month m (0 if it is this month). */
const until = (s: GameState, m: number) => (m - s.month + 12) % 12;

export function upcoming(s: GameState, horizon = 6): Coming[] {
  const pc = player(s);
  const out: Coming[] = [];
  const add = (months: number, text: string) => { if (months >= 0 && months <= horizon) out.push({ months, text }); };
  const adult = age(s, pc) >= 18 && !pc.exiled;
  if (adult && s.player.inRome) {
    const next = (s.flags.nundinaeAt ?? -999) + MARKET_EVERY - s.stats.monthsPlayed;
    add(Math.max(1, next), 'market day');
    add(s.flags.compitaliaYear === s.year ? 12 - s.month : s.month <= 1 ? 0 : 12 - s.month, 'the Compitalia');
    if (s.year + (s.month > 9 ? 1 : 0) - (s.flags.octoberAt ?? -9999) >= 4) add(until(s, 9), 'the October Horse');
  }
  if (pc.currentOffice === 'consul' && s.flags.feriaeYear !== s.year && s.month <= 4) add(s.month < 2 ? 2 - s.month : 0, 'the Latin Festival on the Alban Mount');
  const c = s.player.candidacy;
  if (c && c.year === s.year && s.month <= ELECTION_MONTH) add(ELECTION_MONTH - s.month, 'the elections');
  const t = s.player.trial;
  if (t) add((t.year - s.year) * 12 + t.month - s.month, 'your trial');
  if (s.flags.seaLoanDue !== undefined) add(s.flags.seaLoanDue - s.stats.monthsPlayed, 'the grain ships due at Puteoli');
  if (s.flags.caesarLoanDue !== undefined) add(s.flags.caesarLoanDue - absMonth(s), 'Caesar\'s loan falls due');
  return out.sort((a, b) => a.months - b.months);
}

export const whenText = (m: number) => (m === 0 ? 'this month' : m === 1 ? 'next month' : `in ${m} months`);
