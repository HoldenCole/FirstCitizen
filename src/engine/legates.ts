// Your legate, as a man with a will of his own. Legates in the field attacked without orders (Caesar's Sabinus,
// Cicero's brother Quintus holding a winter camp), and a general then had to decide whose glory a victory was, and
// whose fault a defeat. Credit him and his house loves you; claim it and he remembers. Cashier a failure, cover for
// him, or let him earn it back on the flank of the next battle.
import { addBond } from './bonds';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import { addOpinion, addRelation, player, shortName, stat } from './util';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const staff = (s: GameState): Person[] => (s.player.command?.staff ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive);
export const sallyOdds = (p: Person) => Math.min(0.85, 0.35 + stat(p, 'martial') * 0.04);
const TARGETS = ['a hill fort the enemy had left half-manned', 'a column of their wagons at a ford', 'their camp at dawn, while they slept', 'a village that was feeding their army'];

export function legatesMonthly(s: GameState): void {
  const cmd = s.player.command;
  if (s.gameOver || !cmd || !cmd.war || player(s).exiled || s.pending.length || !staff(s).length) return;
  if (s.month >= 10 || s.month <= 1) return; // the legions are in winter quarters
  if (s.stats.monthsPlayed - (s.flags.legateActAt ?? -99) < 18 || !chance(s, 0.04)) return;
  s.flags.legateActAt = s.stats.monthsPlayed;
  const l = pick(s, staff(s));
  const won = chance(s, sallyOdds(l));
  s.pending.push({ eventId: won ? 'legate_victory' : 'legate_blunder', ctx: { lid: l.id, target: pick(s, TARGETS) } });
}

const leg = (s: GameState, c: Record<string, unknown>) => s.people[String(c.lid)];
const valid = (s: GameState, c: Record<string, unknown>) => !!s.player.command && !!leg(s, c)?.alive;
const loyalty = (s: GameState, d: number) => { const c = s.player.command!; c.loyalty = clamp(c.loyalty + d, 0, 100); return `legions' loyalty ${d >= 0 ? '+' : '−'}${Math.abs(d)}`; };
const EV: Record<string, EventDef> = {
  legate_victory: {
    id: 'legate_victory', image: '🦅', title: (s, c) => `${shortName(leg(s, c))} Attacks Without Orders`, valid,
    text: (s, c) => `A rider comes in at a gallop. Your legate ${shortName(leg(s, c))}, without waiting for your orders, has fallen on ${String(c.target)} with two cohorts, and taken it. The men are cheering him in the camp. Now you must write your dispatch to the Senate, and say whose victory this was.`,
    options: [
      { label: 'Give him the credit in your dispatch, by name.', hint: () => 'His opinion +20; his house +15; dignitas +1 for generosity',
        effect: (s, c) => { const l = leg(s, c); addOpinion(l, 20, 'You credited him by name in your dispatch'); addRelation(s, l.familyId, 15); return fx.join(`The Senate reads ${shortName(l)}'s name aloud. His father weeps in the Curia`, fx.dignitas(s, 1)); } },
      { label: 'Report it as your own victory.', hint: () => 'Dignitas +5; his opinion −25, and he will remember whose glory it was',
        effect: (s, c) => { addOpinion(leg(s, c), -25, 'You took the credit for his victory'); return fx.join('Your dispatch tells of a stroke planned by the general and carried out by his officers', fx.dignitas(s, 5)); } },
      { label: 'Reprimand him for acting without orders.', hint: () => 'Legions\' loyalty +3 for discipline; his opinion −10',
        effect: (s, c) => { addOpinion(leg(s, c), -10, 'You reprimanded him for his victory'); return fx.join('You praise the result and reprimand the man in front of the officers. Discipline is the army', loyalty(s, 3)); } },
    ],
  },
  legate_blunder: {
    id: 'legate_blunder', image: '⚔', title: (s, c) => `${shortName(leg(s, c))}'s Rashness`, valid,
    text: (s, c) => `Your legate ${shortName(leg(s, c))}, without waiting for orders, attacked ${String(c.target)}, and was beaten off with the loss of a cohort. The survivors are back in camp with their wounded, and the whole army knows whose fault it was.`,
    options: [
      { label: 'Cashier him and send him home.', hint: () => 'He leaves your staff; his house −20; legions\' loyalty +4',
        effect: (s, c) => { const l = leg(s, c); const cmd = s.player.command!; cmd.staff = (cmd.staff ?? []).filter((id) => id !== l.id); addRelation(s, l.familyId, -20); addOpinion(l, -30, 'You cashiered him'); return fx.join(`${shortName(l)} rides for the coast without his command`, loyalty(s, 4), 'his house −20'); } },
      { label: 'Cover for him in your dispatch.', hint: () => 'His opinion +25; 30% the truth reaches Rome: dignitas −4',
        effect: (s, c) => { addOpinion(leg(s, c), 25, 'You covered for his blunder'); return chance(s, 0.3) ? fx.join('A tribune writes home what really happened', fx.dignitas(s, -4)) : 'Your dispatch tells of a reconnaissance in force. No one asks more'; } },
      { label: 'Let him earn it back: give him the flank in the next battle.', hint: (s, c) => `His opinion +10; next battle, his flank march is likelier (+10%: ${pct(Math.min(0.95, 0.3 + stat(leg(s, c), 'martial') * 0.04 + 0.1))}); legions' loyalty −2`,
        effect: (s, c) => { const l = leg(s, c); addOpinion(l, 10, 'You gave him a chance to redeem himself'); s.sflags.legateRedeem = l.id; addBond(s, 'fides', l.id, 'you gave him a chance to redeem himself'); return fx.join(`${shortName(l)} swears he will not fail you again`, loyalty(s, -2)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
