// Legions and campaigns: pure helpers used by military.ts (battles) and provinces.ts (actions, events).
import type { Command, GameState, Legion } from './types';
import { chance, clamp, pick, randInt } from './rng';
import { addYears, newId, player, stat } from './util';

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
export const LEGION_TITLES = ['Victrix', 'Martia', 'Fulminata', 'Ferrata', 'Fortis', 'Invicta', 'Gemina', 'Alaudae', 'Fidelis', 'Triumphalis'];

/** Raise the legions of a new command; numerals follow on from the state's other armies. */
export function raiseRoster(s: GameState, n: number, base = 50): Legion[] {
  const start = randInt(s, 0, 10);
  return Array.from({ length: n }, (_, i) => ({
    id: newId(s, 'l'), name: `Legio ${NUMERALS[(start + i) % NUMERALS.length]}`,
    veterans: clamp(base - 30 + randInt(s, 0, 25), 5, 90), strength: 100, eagle: true,
  }));
}

/** Make sure an older command has a roster and campaign record (saves from before v0.5). */
export function ensureRoster(s: GameState, cmd: Command): Legion[] {
  if (cmd.legions === 0) return (cmd.roster ??= []); // a proconsul of a province without an army (R545d)
  if (!cmd.roster || cmd.roster.length === 0) { cmd.roster = raiseRoster(s, Math.max(1, cmd.legions)); syncLegions(cmd); }
  return cmd.roster;
}

export function syncLegions(cmd: Command): void {
  if (cmd.roster) cmd.legions = cmd.roster.length;
}

export function avgVeterans(cmd: Command): number {
  const r = cmd.roster ?? [];
  return r.length ? r.reduce((a, l) => a + l.veterans, 0) / r.length : 30;
}
export function avgStrength(cmd: Command): number {
  const r = cmd.roster ?? [];
  return r.length ? r.reduce((a, l) => a + l.strength, 0) / r.length : 90;
}

/** Best martial skill among your legates. */
export function legateBonus(s: GameState, cmd: Command): number {
  const best = Math.max(0, ...(cmd.staff ?? []).map((id) => s.people[id]).filter((p) => p?.alive).map((p) => stat(p!, 'martial')));
  return Math.round(best / 2);
}

export const isWinter = (s: GameState) => s.month >= 10 || s.month <= 1;
/** Winters are named by the year in which they begin (November). */
export const winterSeason = (s: GameState) => (s.month >= 10 ? s.year : addYears(s.year, -1));
export const inWinterQuarters = (s: GameState, cmd: Command) => isWinter(s) && cmd.campaign?.winterYear === winterSeason(s);

/** Battle modifiers from the state of the army: experience, numbers, supply, legates, depth of advance. */
export function armyModifier(s: GameState, cmd: Command): { total: number; parts: [string, number][] } {
  const parts: [string, number][] = [];
  if (cmd.roster) {
    parts.push(['Veterans', Math.round((avgVeterans(cmd) - 40) / 6)]);
    parts.push(['Men under the standards', Math.round((avgStrength(cmd) - 85) / 5)]);
  }
  const lb = legateBonus(s, cmd);
  if (lb) parts.push(['Your legates', lb]);
  const c = cmd.campaign;
  if (c) {
    if (c.supply < 25) parts.push(['Hunger in the ranks', -8]);
    else if (c.supply > 70) parts.push(['Well supplied', 2]);
    if (c.advance < 20) parts.push(['The enemy chooses the ground (advance first)', -5]);
  }
  if (isWinter(s) && !inWinterQuarters(s, cmd)) parts.push(['Winter campaigning', -4]);
  return { total: parts.reduce((a, [, v]) => a + v, 0), parts: parts.filter(([, v]) => v !== 0) };
}

/** Strength a legion loses in a battle won, and in one lost (before the tactic's spread): rosterAfterBattle, quoted by the battle hints. */
export const WON_LOSS = [2, 9] as const;
export const LOST_LOSS = [10, 22] as const;

/** After a battle: experience, losses, eagles. lossMult scales the losses (the tactic and the crisis of the day, military.ts
 *  fightBattle). Returns extra text. */
export function rosterAfterBattle(s: GameState, cmd: Command, won: boolean, spread: number, severity: number, lossMult = 1): string {
  const roster = ensureRoster(s, cmd);
  const out: string[] = [];
  for (const l of roster) {
    if (won) {
      l.veterans = clamp(l.veterans + 6 + severity * 2, 0, 100);
      l.strength = clamp(l.strength - Math.round(randInt(s, WON_LOSS[0], WON_LOSS[1]) * lossMult), 0, 100);
    } else {
      l.veterans = clamp(l.veterans + 2, 0, 100);
      l.strength = clamp(l.strength - Math.round(randInt(s, LOST_LOSS[0], LOST_LOSS[1]) * spread * lossMult), 0, 100);
    }
  }
  if (won && severity >= 2) {
    const unnamed = roster.filter((l) => !l.auxilia && !LEGION_TITLES.some((t) => l.name.endsWith(t)));
    if (unnamed.length && LEGION_TITLES.some((t) => !roster.some((x) => x.name.endsWith(t))) && chance(s, 0.5)) {
      const l = pick(s, unnamed);
      l.name = `${l.name} ${pick(s, LEGION_TITLES.filter((t) => !roster.some((x) => x.name.endsWith(t))))}`;
      out.push(`For its valour the ${l.name.split(' ').slice(0, 2).join(' ')} takes the title ${l.name.split(' ').slice(2).join(' ')}.`);
    }
  }
  if (!won && chance(s, 0.12 * spread)) {
    const withEagle = roster.filter((l) => l.eagle && !l.auxilia);
    if (withEagle.length) {
      const l = pick(s, withEagle);
      l.eagle = false;
      player(s).dignitas = Math.max(0, player(s).dignitas - 20);
      out.push(`Disgrace: the eagle of ${l.name} is lost to the enemy. (−20 Dignitas)`);
    }
  }
  // the strongest legion always survives as the army's core, even when every legion is broken
  const core = roster.reduce((a, l) => (l.strength > a.strength ? l : a), roster[0]);
  const broken = roster.filter((l) => l.strength < 15 && l !== core);
  if (broken.length && roster.length > 1) {
    cmd.roster = roster.filter((l) => !broken.includes(l));
    out.push(`${broken.map((l) => l.name).join(', ')} ${broken.length > 1 ? 'are' : 'is'} broken and disbanded.`);
  }
  if (cmd.campaign) {
    cmd.campaign.advance = clamp(cmd.campaign.advance + (won ? 12 : -10), 0, 100);
    cmd.campaign.supply = clamp(cmd.campaign.supply - 6, 0, 100);
  }
  syncLegions(cmd);
  return out.join(' ');
}

/** Monthly upkeep of an army in the field. Returns a pending mutiny if one breaks out. */
export function campaignMonthly(s: GameState, cmd: Command): void {
  const roster = ensureRoster(s, cmd);
  const c = cmd.campaign;
  if (cmd.war && !c) cmd.campaign = { supply: 70, advance: 0 };
  if (!cmd.war && c) {
    // the war is over: the army recovers
    c.supply = clamp(c.supply + 10, 0, 100);
  }
  const camp = cmd.campaign;
  if (camp && cmd.war && !s.vita) { // bread is the map's own business while he fights there (engine/conquest/vita.ts, R742)
    const inQuarters = inWinterQuarters(s, cmd);
    if (!inQuarters) camp.supply = clamp(camp.supply - (2 + roster.length * 0.8) - (isWinter(s) ? 4 : 0), 0, 100);
    if (camp.supply <= 0) {
      for (const l of roster) l.strength = clamp(l.strength - 4, 0, 100);
      cmd.loyalty = clamp(cmd.loyalty - 5, 0, 100);
    }
  }
  // the ranks refill slowly from recruits
  if (!s.vita) for (const l of roster) if (l.strength < 100) l.strength = clamp(l.strength + 1.5, 0, 100);
  const quiet = (s.flags.mutinyQuiet ?? -1) > s.stats.monthsPlayed; // ringleaders punished: the men keep their heads down for a while
  if (!quiet && cmd.legions && cmd.loyalty < 25 && (!camp || camp.supply < 30 || isWinter(s)) && chance(s, 0.15) && !s.pending.some((e) => e.eventId === 'mutiny')) {
    s.pending.push({ eventId: 'mutiny', ctx: {} });
  } else if (!quiet && cmd.war && (cmd.months ?? 0) >= 18 && cmd.loyalty >= 25 && cmd.loyalty < 45 && s.stats.monthsPlayed - (s.flags.murmurAt ?? -99) >= 24 && !s.pending.length && chance(s, 0.04)) {
    // before a mutiny, the murmuring: the men question the oath (as at Vesontio, before Caesar's speech)
    s.flags.murmurAt = s.stats.monthsPlayed;
    s.pending.push({ eventId: 'army_murmurs', ctx: {} });
  }
}
