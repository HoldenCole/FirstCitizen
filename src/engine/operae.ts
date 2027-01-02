// Operae, the freedman's days. A slave freed by his master swore, at his freeing, to give his patron a number of days'
// work each year (Digest 38.1). A patron could take them himself, set them to his trade, lend them to a friend, or
// remit them; the lex Aelia Sentia of AD 4 forbade him to sell them for cash (Digest 38.1.37).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, age, log, player, shortName } from './util';
import { TOGA_AGE } from './childState';
import { household } from './householdState';
import { addBond, bonds } from './bonds';

const freedmen = (s: GameState) => household(s).filter((x) => x.freed);
/** The money their days bring in your trade: 120 a man, more for skill. */
export const operaeSum = (s: GameState) => freedmen(s).reduce((a, x) => a + 120 + x.skill * 30, 0);
const friend = (s: GameState): Person | undefined => bonds(s).filter((b) => b.kind === 'amicitia' && b.broken === undefined).map((b) => s.people[b.pid]).find((p) => p?.alive);
const lendBan = (s: GameState) => s.year >= 4;

export function operaeMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || s.month !== 0 || player(s).exiled || age(s, player(s)) < TOGA_AGE) return;
  if (s.flags.operaeYear !== undefined && s.year - s.flags.operaeYear < 3) return;
  if (!freedmen(s).length || !chance(s, 0.6)) return;
  s.flags.operaeYear = s.year;
  // he has told them once how he wants it, and it goes on so until the men are others, or ten years have gone (R894)
  const was = s.flags.operaeWay, o = was === undefined ? undefined : EVENTS.operae.options[was];
  if (o && s.year - (s.flags.operaeAsked ?? s.year) < 10 && s.flags.operaeMen === freedmen(s).length && !o.blocked?.(s, {})) { log(s, `The freedmen's days, as you have had them before. ${o.effect(s, { n: freedmen(s).length })}`); return; }
  s.flags.operaeAsked = s.year; s.flags.operaeMen = freedmen(s).length;
  s.pending.push({ eventId: 'operae', ctx: { n: freedmen(s).length } });
}

const EV: Record<string, EventDef> = {
  operae: {
    id: 'operae', image: '🧺', title: (_s, c) => (Number(c.n) === 1 ? "The freedman's days" : "The freedmen's days"),
    valid: (s) => freedmen(s).length > 0,
    text: (s, c) => `${Number(c.n) === 1 ? `${freedmen(s)[0]?.name ?? 'Your freedman'}, the freedman of your house, comes to the atrium at the new year to ask how you want the days he swore to you when he was freed. He owes you some weeks of work.` : `The ${Number(c.n)} freedmen of your house come to the atrium at the new year to ask how you want the days they swore to you when they were freed: ${freedmen(s).map((x) => x.name).join(', ')}. Each owes you some weeks of work.`}${lendBan(s) ? ' Since the lex Aelia Sentia, a patron may not sell those days for cash.' : ''}`,
    options: [
      { label: 'Put their days to work in your affairs.', hint: (s) => `+${operaeSum(s).toLocaleString()} denarii; their loyalty −5 each`,
        effect: (s) => { s.flags.operaeWay = 0; for (const x of freedmen(s)) x.loyalty = Math.max(0, x.loyalty - 5); return fx.join('They keep your accounts, carry your letters and mind your shops until the debt of days is paid', fx.money(s, operaeSum(s)), 'their loyalty −5'); } },
      { label: 'Lend their days to a friend.', labelFn: (s) => { const f = friend(s); return f ? `Lend their days to ${shortName(f)}.` : 'Lend their days to a friend.'; },
        hint: (s) => { const f = friend(s); return f ? `${shortName(f)} +10, and he owes you (beneficium)` : 'You have no sworn friend'; },
        blocked: (s) => (friend(s) ? null : 'You have no sworn friend to lend them to'),
        effect: (s) => { s.flags.operaeWay = 1; const f = friend(s)!; addOpinion(f, 10, 'You lent him your freedmen\'s days'); addBond(s, 'beneficium', f.id, 'you lent him your freedmen\'s days'); return fx.join(`Your freedmen spend their weeks at ${shortName(f)}'s house, and he writes to thank you`, `${shortName(f)} +10`, 'he owes you (beneficium)'); } },
      { label: 'Remit their days. Let them work for themselves.', hint: () => 'Their loyalty +10 each; popularity +1',
        effect: (s) => { s.flags.operaeWay = 2; for (const x of freedmen(s)) x.loyalty = Math.min(100, x.loyalty + 10); return fx.join('They kiss your hand, and the story of a generous patron goes round the shops', 'their loyalty +10', fx.popularity(s, 1)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
