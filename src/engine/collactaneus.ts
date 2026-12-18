// The foster-brother (collactaneus): the nurse's son, a slave of the house, who shared your milk and your games.
// Freed at your coming of age he became, as such men often did, the most trusted of your freedmen; and when you were
// ruined he could be the one man who brought you his savings unasked.
import type { GameState, Servant } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import * as fx from './effects';
import { age, player } from './util';
import { TOGA_AGE } from './childState';
import { ROLES, household } from './householdState';

const NAMES = ['Eutychus', 'Hilarus', 'Felix', 'Phileros', 'Anteros', 'Primus', 'Zosimus', 'Faustus'];
export const LOAN = 3000;
export const SALE = 800;
const TAX = Math.round(ROLES.scriba.price * 0.05);
export const foster = (s: GameState): Servant | undefined => household(s).find((x) => x.id === s.sflags.foster);
const name = (s: GameState) => s.sflags.fosterName ?? 'the boy';

export function collactaneusMonthly(s: GameState): void {
  const pc = player(s); const a = age(s, pc);
  if (s.gameOver || s.pending.length || pc.exiled) return;
  if (!s.flags.fosterMet && a >= 5 && a <= 9 && s.sflags.background !== 'plebs' && chance(s, 0.04)) {
    s.flags.fosterMet = 1; s.sflags.fosterName = pick(s, NAMES);
    s.pending.push({ eventId: 'foster_brother', ctx: {} });
    return;
  }
  if (s.flags.fosterMet === 2 && a >= TOGA_AGE && !s.flags.fosterFreed) {
    s.flags.fosterFreed = 1;
    s.pending.push({ eventId: 'foster_freedom', ctx: {} });
    return;
  }
  const f = foster(s);
  if (f?.freed && !s.flags.fosterLent && a >= 25 && s.player.money < 0 && chance(s, 0.08)) {
    s.flags.fosterLent = 1;
    s.pending.push({ eventId: 'foster_savings', ctx: {} });
  }
}

/** He takes the secretary's desk: a weaker secretary is sold on to make room, and the household stays within its 8. */
const join = (s: GameState, freed: boolean, skill: number) => {
  const pc = s.people[s.playerId];
  const x: Servant = { id: `foster_${s.stats.monthsPlayed}`, name: freed ? `${pc.praenomen} ${pc.nomen} ${name(s)}` : name(s), role: 'scriba', skill, loyalty: freed ? 95 : 70, freed, since: s.stats.monthsPlayed };
  let rest = household(s).filter((y) => !(y.role === 'scriba' && y.skill <= skill));
  if (rest.length >= 8) rest = rest.slice(rest.length - 7);
  s.player.household = [...rest, x]; s.sflags.foster = x.id;
};

const EV: Record<string, EventDef> = {
  foster_brother: {
    id: 'foster_brother', image: '👦', title: () => 'Your foster-brother',
    text: (s) => `${name(s)} is the nurse's son, born the same month as you, a slave of the house. You were fed at the same breast and slept in the same nursery. Now your father's steward wants him in the kitchens, and your tutor says a free boy should not spend his days with a slave's son.`,
    options: [
      { label: 'Keep him at your side.', hint: () => 'He shares your lessons and games; at your coming of age you decide his future (freed, he would be your most loyal freedman)',
        effect: (s) => { s.flags.fosterMet = 2; return `${name(s)} carries your satchel to school and sits on the floor behind you. He learns the letters faster than you do, and says nothing about it.`; } },
      { label: 'Send him to the kitchens.', hint: () => 'He goes where your steward wants him; nothing more comes of it',
        effect: (s) => `${name(s)} goes to the kitchens. You see him sometimes across the yard, carrying wood, and he does not look up.` },
    ],
  },
  foster_freedom: {
    id: 'foster_freedom', image: '🎓', title: () => 'The toga, and the foster-brother',
    valid: (s) => s.flags.fosterMet === 2,
    text: (s) => `You put on the toga of manhood this year. ${name(s)}, who has followed you everywhere since the nursery, stands at the back of the atrium while the household gods are given your boyhood amulet. By old custom a master may free a slave on a day like this, before the magistrate, with a touch of the rod.`,
    options: [
      { label: 'Free him before the praetor.', hint: () => `He becomes your freed secretary (skill 4, loyalty 95), replacing any weaker one; the 5% manumission tax (−${TAX} denarii); clients +4`,
        effect: (s) => { join(s, true, 4); return fx.join(`The lictor's rod touches ${name(s)}'s head; he walks out of the tribunal a citizen, ${s.people[s.playerId].praenomen} ${s.people[s.playerId].nomen} ${name(s)}, wearing the cap of freedom`, 'a freed secretary joins your household', fx.money(s, -TAX), fx.clients(s, 4)); } },
      { label: 'Keep him as your slave secretary.', hint: () => 'He becomes your secretary (skill 4, loyalty 70), replacing any weaker one; you can free him later',
        effect: (s) => { join(s, false, 4); return `${name(s)} takes over your letters. He does not ask about the rod, and you do not mention it.`; } },
      { label: `Sell him (+${SALE.toLocaleString('en-US')} denarii).`, hint: () => `+${SALE.toLocaleString('en-US')} denarii; the household sees it (loyalty −5)`,
        effect: (s) => { for (const y of household(s)) y.loyalty = Math.max(0, y.loyalty - 5); return fx.join(`${name(s)} is sold to a dealer for a house in Capua`, fx.money(s, SALE), 'household loyalty −5'); } },
    ],
  },
  foster_savings: {
    id: 'foster_savings', image: '👛', title: () => 'Your freedman\'s savings',
    valid: (s) => !!foster(s)?.freed && s.player.money < 0,
    text: (s) => `${name(s)}, your foster-brother and freedman, comes to you after dark with a leather bag. It holds ${LOAN.toLocaleString('en-US')} denarii, everything he has saved since the day you freed him. He has heard what the money-lenders are saying about you, and he will not take interest from the boy he grew up with.`,
    options: [
      { label: 'Take it.', hint: () => `+${LOAN.toLocaleString('en-US')} denarii; he will never ask for it back; his loyalty +5`,
        effect: (s) => { const f = foster(s)!; f.loyalty = Math.min(100, f.loyalty + 5); return fx.join(`You take the bag. Neither of you can speak for a moment`, fx.money(s, LOAN)); } },
      { label: 'Refuse it. Not from him.', hint: () => 'Dignitas +1; stress −3',
        effect: (s) => fx.join(`You close his hands over the bag and send him home. It is the best thing anyone has done for you in a year`, fx.dignitas(s, 1), fx.stress(s, -3)) },
    ],
  },
};
Object.assign(EVENTS, EV);
