// Pure helpers for engine/valetudo.ts (no events), so family.ts (playerDies) and focus.ts can read them without an
// import cycle. Health and stress have thresholds; a man is warned at each before the illness can take him, and his
// death is told as a scene: at his bedside when it comes slowly, in a few lines when it comes all at once.
import type { GameState, Person } from './types';
import { household } from './householdState';
import { bonds } from './bonds';
import { DEATH_OF } from '../data/mortes';
import { PROVINCES } from '../data/world';
import { age, player, shortName } from './util';

/** health below these: ailing (1), gravely ill (2), dying (3) */
export const HEALTH_TIERS = [50, 30, 15];
/** stress at or above these: sleepless (1), breaking down (2) */
export const STRESS_TIERS = [80, 95];
/** recovered: the next decline is warned afresh */
export const HEALTH_WELL = 65;
export const STRESS_CALM = 50;
/** the standing focus rests instead of working when stress is this high or health this low (engine/focus.ts) */
export const TIRED_STRESS = 75;
export const TIRED_HEALTH = 40;

export const healthTier = (h: number): number => HEALTH_TIERS.filter((t) => h < t).length;
export const stressTier = (st: number): number => STRESS_TIERS.filter((t) => st >= t).length;
export const drinks = (s: GameState): boolean => player(s).traits.includes('drunkard');

/** A death the illness, the stress or the wine is behind: it may not come before a warning has been seen. */
export const illDeath = (s: GameState): boolean => player(s).health < 60 || s.player.stress >= STRESS_TIERS[0] || drinks(s);
/** Whether this man has been warned in a scene he answered (or had his last days told, engine/supremi.ts). */
export const warned = (s: GameState): boolean => !!s.flags.valetudoSeen;

/** Why the focus rests this month instead of working, or undefined. */
export function tiredWhy(s: GameState): string | undefined {
  const st = Math.round(s.player.stress);
  const h = Math.round(player(s).health);
  if (st >= TIRED_STRESS && h < TIRED_HEALTH) return `stress ${st}, health ${h}`;
  if (st >= TIRED_STRESS) return `stress ${st} (it rests at ${TIRED_STRESS} or more)`;
  if (h < TIRED_HEALTH) return `health ${h} (it rests below ${TIRED_HEALTH})`;
  return undefined;
}

/** Deaths that come slowly get a deathbed; the rest (battle, murder, the sword, a stroke) a short scene. */
const SLOW = /illness|would not break|old age|of his wounds|in his bed|wasting|consumption|in captivity|plague|fever/i;
const FAST = /suddenly|killed|cut down|stabbed|executed|beheaded|clubbed|by his own hand|opening his veins|martyr|devoted|drowned|shipwreck|under the clubs/i;
export const slowDeath = (cause: string): boolean => SLOW.test(cause) && !FAST.test(cause);

/** A sudden end that comes to a man at home, or wherever he lives; any other tells its own place (cut down in the Forum, killed
 *  at Cannae), and the scene does not put him in his house as well. */
const INDOORS = /suddenly|by his own hand|opening his veins/i;
export const placedByCause = (cause: string, where: string): boolean => (DEATH_OF.has(cause) ? !!DEATH_OF.get(cause)!.out : !slowDeath(cause) && !INDOORS.test(cause)
  && (where === 'in his house in Rome' || /\b(?:at|in|on|beside|before|under|leading)\b/i.test(cause)));

/** Where the head of the house is when he dies, read before playerDies clears his posting. */
export function deathPlace(s: GameState): string {
  const pc = player(s);
  if (pc.exiled) return 'in exile, far from Rome';
  const prov = s.player.command?.province ?? s.player.post?.province;
  if (prov) return `in ${PROVINCES[prov]?.name ?? 'his province'}`;
  if (s.player.soldier) return 'in camp, among the legions';
  if (!s.player.inRome) return 'away from Rome';
  return 'in his house in Rome';
}

/** Who stands at the bed: the wife, the heir, the other children, the physician, a freedman, a sworn friend. */
export function bedside(s: GameState, heir: Person, heirRel: string): string[] {
  const pc = player(s);
  const out: string[] = [];
  const wife = pc.spouseId ? s.people[pc.spouseId] : undefined;
  if (wife?.alive) out.push(`his wife ${shortName(wife)}`);
  if (!heir.exiled) out.push(`his ${heirRel} ${shortName(heir)}, ${age(s, heir)}`); // a banished son is not in Rome
  const kids = pc.childrenIds.map((id) => s.people[id]).filter((c): c is Person => !!c?.alive && !c.exiled && c.id !== heir.id).slice(0, 2);
  if (kids.length) out.push(kids.map((k) => `${k.gender === 'f' ? 'his daughter' : 'his son'} ${shortName(k)}`).join(' and '));
  const doc = household(s).filter((x) => x.role === 'medicus').sort((a, b) => b.skill - a.skill)[0];
  if (doc) out.push(`${doc.name} the physician`);
  const freed = household(s).find((x) => x.freed && x.role !== 'medicus' && x.name !== doc?.name);
  if (freed) out.push(`${freed.name}, his freedman`);
  const friendBond = bonds(s).find((b) => b.kind === 'amicitia' && b.broken === undefined && s.people[b.pid]?.alive);
  if (friendBond) out.push(`his friend ${shortName(s.people[friendBond.pid])}`);
  if (!out.length) out.push('nobody of his own blood');
  return out;
}

/** "a, b and c" */
export const andList = (xs: string[]): string => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
