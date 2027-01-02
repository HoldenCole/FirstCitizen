// The familia in the Roman sense: the slaves and freedmen who ran a great house. Pure helpers only
// (no events), so the economy, mortality and schooling code can read them without import cycles.
import type { GameState, Person, Servant, ServantRole } from './types';
import { age, player, stat } from './util';
import { chance } from './rng';
import { tellIndex } from './told';
import { villageSchool } from './house';

export interface RoleDef { name: string; latin: string; desc: string; price: number; effect: (skill: number) => string }

export const ROLES: Record<ServantRole, RoleDef> = {
  vilicus: { name: 'Bailiff', latin: 'vilicus', price: 6000, desc: 'Runs your farms and villas while you are in Rome.',
    effect: (k) => `Estate income +${Math.round(k * 1.5)}%, and you can manage ${Math.ceil(k / 4)} more ${Math.ceil(k / 4) === 1 ? 'property' : 'properties'}` },
  dispensator: { name: 'Steward', latin: 'dispensator', price: 8000, desc: 'Keeps the household accounts and pays the bills.',
    effect: (k) => `Upkeep −${Math.round(k * 1.5)}%. A disloyal steward steals` },
  medicus: { name: 'Greek Doctor', latin: 'medicus', price: 12000, desc: 'A physician trained at Alexandria or Cos, for you and your family.',
    effect: (k) => `Your health +${(k * 0.025).toFixed(2)} a month; deaths in your family ${Math.round(k * 2.5)}% less likely` },
  scriba: { name: 'Secretary', latin: 'a manu', price: 5000, desc: 'Takes down your letters and keeps your correspondence moving.',
    effect: (k) => (k >= 7 ? 'Influence +1 a month' : 'Influence +1 every other month') },
  nomenclator: { name: 'Name-Caller', latin: 'nomenclator', price: 9000, desc: 'Walks at your elbow in the Forum and whispers the name, tribe and family of every voter you meet.',
    effect: (k) => `Votes +${Math.ceil(k / 3)} when you stand for office, while he is loyal (under 30 loyalty he sells his memory to your rivals: −3)` },
  paedagogus: { name: 'Greek Tutor', latin: 'paedagogus', price: 7000, desc: 'Teaches your children Greek, Homer and their letters.',
    effect: (k) => `Children learn ${k >= 6 ? 2 : 1} more a year at home, up to ${k >= 6 ? 2 : 1} higher; their courses go ${k >= 6 ? 50 : 25}% faster` },
};

export const SERVANT_NAMES = ['Tiro', 'Eros', 'Philemon', 'Diodotus', 'Alexion', 'Dionysius', 'Hermes', 'Syrus', 'Felix', 'Philotimus', 'Hilarus', 'Chrysogonus', 'Demetrius', 'Pamphilus', 'Callistus', 'Narcissus', 'Pallas', 'Zoilus', 'Menander', 'Statius', 'Acastus', 'Phaedrus', 'Antiochus', 'Epaphroditus'];

export const household = (s: GameState): Servant[] => s.player.household ?? [];
export const servant = (s: GameState, role: ServantRole): Servant | undefined => household(s).filter((x) => x.role === role).sort((a, b) => b.skill - a.skill)[0];
const skillOf = (s: GameState, role: ServantRole) => servant(s, role)?.skill ?? 0;

export const incomeBonus = (s: GameState) => 1 + skillOf(s, 'vilicus') * 0.015;
export const capacityBonus = (s: GameState) => Math.ceil(skillOf(s, 'vilicus') / 4);
export const upkeepFactor = (s: GameState) => 1 - skillOf(s, 'dispensator') * 0.015;
export const medicusFactor = (s: GameState) => 1 - skillOf(s, 'medicus') * 0.025;
export const tutorBonus = (s: GameState) => { const k = skillOf(s, 'paedagogus'); return k >= 6 ? 2 : k > 0 ? 1 : 0; };
export const servantUpkeep = (s: GameState) => household(s).reduce((a, x) => a + (x.freed ? 60 : 30), 0);

/** The stage of a child's schooling. */
export function schoolStage(s: GameState, p: Person): string | undefined {
  const a = age(s, p);
  if (a < 7 || a > 17) return undefined;
  if (villageSchool(s)) return a < 12 ? 'with the schoolmaster, who comes when the roads are dry' : p.gender === 'm' ? 'in the fields, with the men' : 'at the loom, with her mother';
  if (a < 12) return 'with the litterator, learning letters and sums';
  if (a < 15) return 'with the grammaticus, reading Homer and Ennius';
  return p.gender === 'm' ? 'with the rhetor, declaiming' : 'at home, with books and the loom';
}

export const isVestal = (s: GameState, p: Person) => p.vestal !== undefined && p.alive && s.year - p.vestal < 30;

/** Going over the accounts (Manage Your Affairs) may catch a thieving bailiff (event in engine/fortune.ts). */
export function auditBailiff(s: GameState): void {
  const b = servant(s, 'vilicus');
  if (!b?.thief || (s.flags.skimmed ?? 0) < 500) return;
  if (chance(s, 0.25 + stat(player(s), 'stewardship') * 0.03) && !s.pending.some((e) => e.eventId === 'bailiff_caught')) s.pending.push({ eventId: 'bailiff_caught', ctx: { id: b.id, sum: s.flags.skimmed ?? 0, v: tellIndex(s, 'bailiff', [0, 1, 2, 3]) } });
}

/** The names in use in the house: a freedman keeps his own at the end of his master's, and nobody else is given it. */
export const namesTaken = (s: GameState): Set<string> => new Set((s.player.household ?? []).flatMap((x) => [x.name, x.name.split(' ').pop()!]));
