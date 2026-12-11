// Honours of the house: milestones checked each month and shown in the Legacy card.
import type { GameState } from './types';
import { age, hasHeld, log, player } from './util';

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  check?: (s: GameState) => boolean;
}

const anyHeld = (s: GameState, office: string) => Object.values(s.people).some((p) => p.familyId === s.playerFamilyId && hasHeld(p, office));

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'quaestor', name: 'The Ladder of Honours', desc: 'A man of your house holds the quaestorship.', check: (s) => anyHeld(s, 'quaestor') },
  { id: 'praetor', name: 'Imperium', desc: 'A man of your house is praetor.', check: (s) => anyHeld(s, 'praetor') },
  { id: 'consul', name: 'Consul', desc: 'A man of your house is consul of Rome.', check: (s) => anyHeld(s, 'consul') },
  { id: 'suo_anno', name: 'In His Year', desc: 'Win the consulship at 42 or younger.', check: (s) => { const pc = player(s); const c = pc.offices.find((o) => o.office === 'consul'); return !!c && c.year - pc.birthYear <= 42; } },
  { id: 'novus_consul', name: 'Novus Homo', desc: 'Become consul as the first of a house without consular ancestors.', check: (s) => s.sflags.startedNovus === '1' && anyHeld(s, 'consul') },
  { id: 'censor', name: 'Censor', desc: 'Hold the censorship, the summit of the career.', check: (s) => anyHeld(s, 'censor') },
  { id: 'pontifex', name: 'Pontifex Maximus', desc: 'Be chosen chief priest of Rome.', check: (s) => anyHeld(s, 'pontifex_maximus') },
  { id: 'triumph', name: 'Triumphator', desc: 'Ride in triumph through Rome.' },
  { id: 'lawgiver', name: 'Lawgiver', desc: 'Carry three laws.', check: (s) => s.stats.lawsPassed >= 3 },
  { id: 'faction_leader', name: 'First Among Equals', desc: 'Lead a faction of the Senate.', check: (s) => !!s.sflags.leaderOf },
  { id: 'princeps_senatus', name: 'Princeps Senatus', desc: 'Be named first man of the Senate.' },
  { id: 'great_games', name: 'Panem et Circenses', desc: 'Stage the grandest games as aedile.', check: (s) => (s.flags.gamesScale ?? 0) >= 10 },
  { id: 'generations', name: 'A House That Endures', desc: 'Play into the third generation.', check: (s) => s.player.generation >= 3 },
  { id: 'old_age', name: 'Full of Years', desc: 'Live to 75.', check: (s) => age(s, player(s)) >= 75 },
  { id: 'princeps', name: 'First Citizen', desc: 'Become Princeps.' },
  { id: 'dynasty', name: 'Dynasty', desc: 'Pass the principate to your heir.' },
  { id: 'tyrannicide', name: 'Sic Semper Tyrannis', desc: 'Lead the plot that strikes down a Princeps.' },
];

export function checkAchievements(s: GameState): void {
  for (const a of ACHIEVEMENTS) {
    if (!a.check || s.player.achievements.includes(a.id)) continue;
    if (a.check(s)) {
      s.player.achievements.push(a.id);
      log(s, `Honour of the house: ${a.name} — ${a.desc}`, 'good');
    }
  }
}
