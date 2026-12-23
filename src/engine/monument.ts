// The monument war. In 91 BC King Bocchus of Mauretania set up gilded statues on the Capitol showing himself handing
// Jugurtha over to Sulla: the capture that had ended Marius' war, and that Marius said was his. Marius tried to have
// them torn down, Sulla's friends defended them, and only the Social War stopped the city from fighting over them
// (Plutarch, Sulla 6; Marius 32). Romans fought for memory in bronze as hard as for office.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { addOpinion, age, player, shortName } from './util';
import { enemyOf } from './rivalState';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const OWN = 8000;
export const RIOT = 0.4;
export const removeChance = (s: GameState) => fx.checkChance(s, 'oratory', 11);

export function monumentMonthly(s: GameState): void {
  const pc = player(s);
  if (imperialNames(s) || !pc.senator || pc.exiled || !s.player.inRome || s.gameOver || s.pending.length || age(s, pc) < 30 || s.stats.battlesWon - (s.flags.battlesBefore ?? 0) < 1) return; // your friends' claim needs a war of your own behind it
  if (s.stats.monthsPlayed - (s.flags.monumentAt ?? -999) < 120 || !chance(s, 0.008)) return;
  const r = enemyOf(s, (p) => p.dignitas >= 120 && !s.world.wars.some((w) => w.commanderId === p.id));
  if (!r) return;
  s.flags.monumentAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'monument', ctx: { rid: r.id } });
}

const EV: Record<string, EventDef> = {
  monument: {
    id: 'monument', image: '🗿', title: () => 'Bronze on the Capitol',
    valid: (s, c) => !!s.people[String(c.rid)]?.alive,
    text: (s, c) => { const r = s.people[String(c.rid)]; return `A client king who owes ${shortName(r)} everything has paid for a group of gilded statues on the Capitol, beside the temple of Jupiter: ${shortName(r)} in armour, receiving a defeated enemy in chains. Your friends say the deed in bronze was half yours, or more than half, and that every Roman who climbs to the temple will now see it as all his.\n\nThe Forum is waiting to see what you do. So is he.`; },
    options: [
      { label: 'Raise a finer monument of your own beside it.', hint: () => `−${OWN.toLocaleString()} denarii; dignitas +6; his opinion −10`, blocked: (s) => (s.player.money < OWN ? 'Not enough money' : null),
        effect: (s, c) => { const r = s.people[String(c.rid)]; addOpinion(r, -10, 'you set up a monument against his'); return fx.join('Your bronze goes up within the year, a head taller than his, and the guides on the Capitol now tell both stories.', fx.money(s, -OWN), fx.dignitas(s, 6), `${shortName(r)}'s opinion −10`); } },
      { label: 'Move in the Senate that it be taken down.', hint: (s) => `Oratory check ${pct(removeChance(s))}: removed (his dignitas −15, opinion −25); if not, you look jealous (dignitas −3)`,
        effect: (s, c) => {
          const r = s.people[String(c.rid)];
          if (chance(s, removeChance(s))) { r.dignitas = Math.max(0, r.dignitas - 15); addOpinion(r, -25, 'you had his monument taken down'); return fx.join('You argue that the Capitol belongs to Jupiter and to Rome, not to foreign kings and their friends. The Senate agrees, and the statues come down.', `${shortName(r)}'s dignitas −15, opinion −25`); }
          return fx.join('The Senate decides that a gift of a friendly king cannot be refused. Men smile when you pass.', fx.dignitas(s, -3));
        } },
      { label: 'Have your clients pull it down at night.', hint: () => `His dignitas −10, opinion −40; ${pct(RIOT)} it is traced to you and his friends riot: popularity −3, dignitas −5, the Optimates' regard −3`,
        effect: (s, c) => {
          const r = s.people[String(c.rid)];
          r.dignitas = Math.max(0, r.dignitas - 10); addOpinion(r, -40, 'your men tore down his monument');
          const base = fx.join('In the morning the statues lie in pieces on the temple steps.', `${shortName(r)}'s dignitas −10, opinion −40`);
          if (!chance(s, RIOT)) return base;
          return fx.join(base, 'By noon everyone knows whose men had the ropes, and his friends fight yours on the Clivus', fx.popularity(s, -3), fx.dignitas(s, -5), fx.standing(s, 'optimates', -3));
        } },
      { label: 'Let it stand: bronze does not vote.', hint: () => 'His dignitas +10',
        effect: (s, c) => { const r = s.people[String(c.rid)]; r.dignitas += 10; return `You say nothing. The statues glitter on the Capitol, and men look at ${shortName(r)} a little differently. (His dignitas +10)`; } },
    ],
  },
};
Object.assign(EVENTS, EV);
