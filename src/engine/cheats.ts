// Cheats: a sandbox menu for testing and for players who want to see the late game.
// Every cheat marks the save (flags.cheats counts them) so a cheated legacy is never mistaken for an earned one.
import type { GameState } from './types';
import { clamp } from './rng';
import { log, player, shortName, yearLabel, addYears } from './util';
import { endMonth } from './turn';
import { endCivilWar } from './era';
import { cleanPending } from './events';
import { OFFICES } from '../data/offices';
import { leastAge } from './elections';
import * as fx from './effects';

export interface Cheat {
  id: string;
  group: 'Purse and name' | 'Body and mind' | 'Career' | 'The Republic' | 'Time';
  name: string;
  desc: string;
  /** why it cannot be used just now */
  blocked?: (s: GameState) => string | null;
  run: (s: GameState) => string;
}

const STAT_KEYS = ['oratory', 'martial', 'intrigue', 'stewardship', 'learning'] as const;

/** Offices a cheat can enter in your record, in ladder order. */
export const CHEAT_OFFICES = ['military_tribune', 'quaestor', 'aedile', 'praetor', 'consul', 'censor'] as const;

function mark(s: GameState): void {
  s.flags.cheats = (s.flags.cheats ?? 0) + 1;
}

const noGame = (s: GameState) => (s.gameOver ? 'The game is over.' : null);
/** A fresh month's actions, as endMonth gives them. */
const fullActions = (s: GameState) => { const n = 3 + (s.difficulty === 'easy' ? 1 : 0); return s.player.stress > 90 ? Math.min(n, 2) : n; };

export const CHEATS: Cheat[] = [
  { id: 'money_small', group: 'Purse and name', name: '+100,000 denarii', desc: 'A windfall from a forgotten uncle.', run: (s) => fx.money(s, 100_000) },
  { id: 'money_big', group: 'Purse and name', name: '+1,000,000 denarii', desc: 'The fortune of a Crassus.', run: (s) => fx.money(s, 1_000_000) },
  { id: 'debt', group: 'Purse and name', name: 'Clear your debts', desc: 'Your money is set to zero if it is below zero.', blocked: (s) => (s.player.money >= 0 ? 'You owe nothing.' : null), run: (s) => fx.money(s, -s.player.money) },
  { id: 'dignitas', group: 'Purse and name', name: '+100 dignitas', desc: 'Your name is spoken with respect.', run: (s) => fx.dignitas(s, 100) },
  { id: 'influence', group: 'Purse and name', name: '+50 influence', desc: 'Favours owed across the city.', run: (s) => fx.influence(s, 50) },
  { id: 'popularity', group: 'Purse and name', name: '+25 popularity', desc: 'The plebs cheer your name.', blocked: (s) => (s.player.popularity >= 100 ? 'Your popularity is already 100.' : null), run: (s) => { const before = s.player.popularity; s.player.popularity = clamp(before + 25, 0, 100); return `Popularity ${Math.round(before)} → ${Math.round(s.player.popularity)}`; } },
  { id: 'clients', group: 'Purse and name', name: '+50 clients', desc: 'A crowd at your door every morning.', run: (s) => fx.clients(s, 50) },
  { id: 'standing', group: 'Purse and name', name: 'Every faction warms to you', desc: '+20 standing with the Optimates, Populares and Silent Benches.', run: (s) => { for (const f of ['optimates', 'populares', 'moderates'] as const) s.player.standing[f] = clamp(s.player.standing[f] + 20, -100, 100); return '+20 standing with every faction'; } },

  { id: 'heal', group: 'Body and mind', name: 'Full health, no stress', desc: 'A month at Baiae in a single moment.', blocked: (s) => (player(s).health >= 100 && s.player.stress <= 0 ? 'You are already hale and calm.' : null), run: (s) => { const p = player(s); p.health = 100; s.player.stress = 0; return 'Health 100, stress 0'; } },
  { id: 'actions', group: 'Body and mind', name: 'Refill this month’s actions', desc: 'Back to a fresh month’s actions (two while stress is above 90).', blocked: (s) => noGame(s) ?? (s.player.actionsLeft >= fullActions(s) ? 'Your actions are already full.' : null), run: (s) => { s.player.actionsLeft = fullActions(s); return `${s.player.actionsLeft} actions this month`; } },
  { id: 'skills', group: 'Body and mind', name: '+5 to every skill', desc: 'Oratory, martial, intrigue, stewardship and learning (at most 25).', blocked: (s) => (STAT_KEYS.every((k) => player(s).stats[k] >= 25) ? 'Every skill is already 25.' : null), run: (s) => { const p = player(s); for (const k of STAT_KEYS) p.stats[k] = clamp(p.stats[k] + 5, 0, 25); return STAT_KEYS.map((k) => `${k} ${p.stats[k]}`).join(', '); } },
  { id: 'younger', group: 'Body and mind', name: 'Ten years younger', desc: 'Your birth year moves ten years later (no younger than 16).', blocked: (s) => (s.year - player(s).birthYear <= 16 ? 'You cannot be younger than 16.' : null), run: (s) => { const p = player(s); const age = s.year - p.birthYear; const shift = Math.min(10, Math.max(0, age - 16)); p.birthYear = addYears(p.birthYear, shift); return shift ? `You are ${shift} years younger` : 'You cannot be younger than 16'; } },

  { id: 'senator', group: 'Career', name: 'Enrol in the Senate', desc: 'The censors add your name to the roll.', blocked: (s) => (player(s).senator ? 'You are already a senator.' : null), run: (s) => { player(s).senator = true; return 'You are now a senator'; } },
  { id: 'princeps', group: 'Career', name: 'Become Princeps', desc: 'Rome is yours. Ends the Republic, or takes the purple from the reigning emperor.', blocked: (s) => (s.princepsId === s.playerId ? 'You are already Princeps.' : s.gameOver ? 'The game is over.' : null), run: (s) => {
    const old = s.princepsId ? s.people[s.princepsId] : undefined;
    if (old && old.currentOffice === 'princeps') old.currentOffice = undefined;
    s.sflags.cwRebel = s.playerId;
    s.sflags.cwSide = 'rebel';
    if (s.era === 'principate') s.sflags.cwFromPrincipate = '1';
    endCivilWar(s, true);
    s.pending = s.pending.filter((e) => e.eventId !== 'proscriptions');
    return old ? `${shortName(old)} is set aside. You are Princeps` : 'The Republic is ended. You are Princeps';
  } },

  { id: 'stability_up', group: 'The Republic', name: 'Stability +20', desc: 'Concord returns to the city.', run: (s) => { const b = s.world.stability; s.world.stability = clamp(b + 20, 0, 100); return `Stability ${Math.round(b)} → ${Math.round(s.world.stability)}`; } },
  { id: 'stability_down', group: 'The Republic', name: 'Stability −20', desc: 'Push the Republic toward crisis, to see what follows.', run: (s) => { const b = s.world.stability; s.world.stability = clamp(b - 20, 0, 100); return `Stability ${Math.round(b)} → ${Math.round(s.world.stability)}`; } },
  { id: 'treasury', group: 'The Republic', name: 'Treasury +5,000,000', desc: 'A king’s hoard reaches the Aerarium.', run: (s) => { s.world.treasury += 5_000_000; return 'Treasury +5,000,000'; } },
  { id: 'peace', group: 'The Republic', name: 'End every war', desc: 'Every enemy sues for peace at once.', blocked: (s) => (s.world.wars.length ? null : 'Rome is at peace.'), run: (s) => {
    const n = s.world.wars.length;
    s.world.wars = [];
    if (s.player.command) s.player.command.war = undefined;
    return `${n} war${n > 1 ? 's' : ''} ended`;
  } },

  { id: 'skip_year', group: 'Time', name: 'Skip ahead up to a year', desc: 'Months pass until something needs your decision, or a year has gone by. Unused actions are lost.', blocked: (s) => (s.gameOver ? 'The game is over.' : s.pending.length ? 'Answer the events waiting for you first.' : null), run: (s) => {
    let n = 0;
    while (n < 12 && !s.pending.length && !s.gameOver) { endMonth(s); cleanPending(s); n++; }
    return `${n} month${n === 1 ? '' : 's'} passed. It is now ${yearLabel(s.year)}`;
  } },
];

/** Why an office cannot be entered in your record: already held, or you are younger than its minimum age. */
export function grantOfficeBlocked(s: GameState, office: string): string | null {
  const p = player(s);
  if (s.gameOver) return 'The game is over.';
  if (p.offices.some((o) => o.office === office)) return 'Already in your record.';
  return null;
}

/** Enter an office in your record as if held at its minimum age (or two years ago if that is later), so the next step opens. */
export function grantOffice(s: GameState, office: string): string {
  const p = player(s);
  const why = grantOfficeBlocked(s, office);
  if (why) return why;
  mark(s);
  // too young for it? You are made old enough (the minimum age and a year since), so the record makes sense
  const min = leastAge(s, p, office, undefined, true);
  const aged = s.year - p.birthYear < min + 1;
  if (aged) {
    const was = p.birthYear;
    p.birthYear = addYears(s.year, -(min + 1));
    for (const id of [p.fatherId, p.motherId]) if (id && s.people[id]) s.people[id].birthYear -= was - p.birthYear; // his parents are older with him
  }
  const year = Math.min(addYears(s.year, -1), Math.max(addYears(p.birthYear, min), addYears(s.year, -2 - (CHEAT_OFFICES.length - 1 - CHEAT_OFFICES.indexOf(office as typeof CHEAT_OFFICES[number])) * 2)));
  p.offices.push({ office, year });
  // and the rungs a man must have climbed to reach it, two years apart, so nobody asks a consul to stand for quaestor
  let at = year;
  for (const below of [...CHEAT_OFFICES.slice(1, CHEAT_OFFICES.indexOf(office as typeof CHEAT_OFFICES[number]))].reverse()) {
    if (below === 'aedile' || p.offices.some((o) => o.office === below)) continue;
    at = addYears(at, -3);
    p.offices.push({ office: below, year: at });
  }
  p.offices.sort((a, b) => a.year - b.year);
  if (office !== 'military_tribune') p.senator = true;
  log(s, `(Cheat) ${OFFICES[office].name} entered in your record.`, 'info');
  return `You are now a former ${OFFICES[office].name.toLowerCase()}${office !== 'military_tribune' ? ' and a senator' : ''}${aged ? ` (and ${min + 1} years old, so the record makes sense)` : ''}`;
}

export function runCheat(s: GameState, id: string): string {
  const c = CHEATS.find((x) => x.id === id);
  if (!c) return '';
  const why = c.blocked?.(s);
  if (why) return why;
  mark(s);
  const out = c.run(s);
  log(s, `(Cheat) ${c.name}.`, 'info');
  return out;
}

export const cheatsUsed = (s: GameState): number => s.flags.cheats ?? 0;
