// A column of his own (R801): a man on another man's staff, in a province where there is a war with a map, is offered a part of the
// army once, and may ask for it later. The war itself is engine/conquest/vita.ts; what his column is and does, conquest/legatus.ts.
import { ACTIONS } from './actions';
import { columnOffer, offered, openWar, PER, STAFF, STAFF_MOST, terms, warOfStaff, whyNoMap } from './conquest/vita';
import { EVENTS, type EventDef } from './events';
import type { GameState } from './types';
import { shortName } from './util';

const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
const chief = (s: GameState): string => { const g = s.people[s.player.staffPost?.governorId ?? '']; return g ? shortName(g) : 'The general'; };
const bands = (s: GameState): string => NUM[terms(s)?.bands ?? 4];
const gains = (): string => `each battle that your column wins: dignitas +${STAFF.win}, ${STAFF_MOST} at the most; each that it loses: −${STAFF.lose}. He will ask you for places: his opinion +${STAFF.thanks} if you take one in time, −${STAFF.cold} if not`;
const open = (s: GameState): boolean => !!warOfStaff(s) && offered(s);
const go = (s: GameState, yes: string): string => (openWar(s) ? yes : 'There is no room for a column this month.');

columnOffer.give = (s: GameState): void => {
  const w = warOfStaff(s); if (!w || !offered(s) || s.sflags[`vita_${w.id}`] || s.pending.some((p) => p.eventId === 'column_offer')) return;
  s.sflags[`vita_${w.id}`] = 'asked'; s.pending.push({ eventId: 'column_offer', ctx: {} });
};
const offer: EventDef = {
  id: 'column_offer', image: '⚔', title: () => 'A Column of Your Own', valid: open,
  text: (s) => `${chief(s)} looks at you across the map for some time.\n\n"You can have ${bands(s)} bands," he says, "and nobody to tell you what to do with them, except me, and I shall be somewhere else."`,
  options: [
    { label: 'I shall take them.', blocked: (s) => whyNoMap(s) ?? null, hint: () => `you lead your column on a map of the war, and he leads the rest; a turn is ${PER} months; ${gains()}`, effect: (s) => go(s, 'He gives you the roll. Two of the men on it are dead, and nobody has told the clerk.') },
    { label: 'I am more use at your table.', hint: () => 'no change; you can ask him for a column later', effect: () => 'He nods, and gives you the letters about the mules.' },
  ],
};
Object.assign(EVENTS, { column_offer: offer });
ACTIONS.push({
  id: 'lead_column', name: 'Ask for a Column', category: 'command',
  desc: 'Lead a part of the army yourself, on the map of the war. The general moves the rest.',
  visible: open, blocked: (s) => whyNoMap(s) ?? null,
  gain: () => `A turn is ${PER} months; ${gains()}.`,
  run: (s) => go(s, `${chief(s)} pushes the map across the table to you.`),
});
