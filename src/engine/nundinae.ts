// The nundinae. Every eighth day was market day: the country people came into Rome to sell, to have their cases
// heard and to read the notices of new laws, which had to be posted for three market days before a vote. For a man
// with clients in the country, market day brought their troubles to his door. It is a beat in the month that comes
// round whatever else is happening: a petition, a rumour, a dealer, news from the farms.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { isWard } from './childState';
import { age, player } from './util';
import * as fx from './effects';

export const EVERY = 4; // months between the market days that bring you something
const KINDS = ['petition', 'rumour', 'dealer', 'farms'] as const;

export function nundinaeMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled || s.pending.length || !s.player.inRome || isWard(s) || age(s, pc) < 18) return;
  if (s.stats.monthsPlayed - (s.flags.nundinaeAt ?? -999) < EVERY) return;
  const n = s.flags.nundinaeN ?? 0;
  s.flags.nundinaeAt = s.stats.monthsPlayed;
  s.flags.nundinaeN = n + 1;
  s.pending.push({ eventId: 'nundinae', ctx: { kind: KINDS[n % KINDS.length], v: n } });
}

const TEXT: Record<string, string[]> = {
  petition: ['A farmer from your tribe has walked in from the hills for market day, with his neighbour, and a quarrel over a boundary stone that has gone on since their grandfathers. They want you to settle it.', 'Two of your country clients are waiting with a dispute over a mule that was sold lame, or went lame after it was sold; they are agreed only that you must judge it.'],
  rumour: ['Among the stalls of the Forum Boarium a wine-seller, who hears everything, lets it be known that he has heard something about you, and about who is saying it.', 'A barber by the Porta Fontinalis tells your freedman, as barbers do, what the senators he shaves have been saying this week. Some of it concerns you.'],
  dealer: ['A Greek dealer has set up his table under the colonnade for market day: little bronzes from Corinth, a silver cup, a bust of a philosopher he swears is Zeno. He has noticed you noticing.', 'A dealer from Capua is selling Campanian bronzes off a cart by the Temple of Saturn, and asks if your atrium has room for a little Hercules.'],
  farms: ['Your bailiff has come in from the country for market day with news of the farms: the vines, the olives, a quarrel among the slaves, and a field he thinks should go to pasture.', 'Your country steward rides in with the market crowd. The rain came late; the harvest will be middling; he wants to know whether you will come out and see for yourself.'],
};

const EV: Record<string, EventDef> = {
  nundinae: {
    id: 'nundinae', image: '🧺', title: () => 'Market day',
    text: (_s, c) => { const t = TEXT[String(c.kind)] ?? TEXT.petition; return t[Number(c.v ?? 0) % t.length]; },
    options: [
      // petition
      { label: 'Hear them out, and judge it.', hint: () => 'Clients +1; stress +2', hidden: (_s, c) => c.kind !== 'petition', blocked: (_s, c) => (c.kind !== 'petition' ? 'Not today' : null),
        effect: (s) => fx.join('You hear both men, walk the boundary in your head, and split the difference. Both go home grumbling about you to everyone they know, which is a kind of fame.', fx.clients(s, 1), fx.stress(s, 2)) },
      { label: 'Send them to your freedman.', hint: () => 'Nothing gained or lost', hidden: (_s, c) => c.kind !== 'petition', blocked: (_s, c) => (c.kind !== 'petition' ? 'Not today' : null),
        effect: () => 'Your freedman settles it, more or less, in your name.' },
      // rumour
      { label: 'Pay for the rest of it.', hint: () => 'Money −100; influence +1 (you know who is talking)', hidden: (_s, c) => c.kind !== 'rumour', blocked: (s, c) => (c.kind !== 'rumour' ? 'Not today' : s.player.money < 100 ? 'Not enough money' : null),
        effect: (s) => fx.join('For the price of an amphora you learn who has been saying what, and to whom. It is worth knowing.', fx.money(s, -100), fx.influence(s, 1)) },
      { label: 'Walk on: you do not buy gossip.', hint: () => 'Nothing gained or lost', hidden: (_s, c) => c.kind !== 'rumour', blocked: (_s, c) => (c.kind !== 'rumour' ? 'Not today' : null),
        effect: () => 'You walk on. Whatever it was, you will hear it soon enough for free.' },
      // dealer
      { label: 'Buy the bronze for your atrium.', hint: () => 'Money −400; dignitas +1', hidden: (_s, c) => c.kind !== 'dealer', blocked: (s, c) => (c.kind !== 'dealer' ? 'Not today' : s.player.money < 400 ? 'Not enough money' : null),
        effect: (s) => fx.join('It looks very well by the household shrine. Your friends are too polite to ask what you paid.', fx.money(s, -400), fx.dignitas(s, 1)) },
      { label: 'Pass it by.', hint: () => 'Nothing gained or lost', hidden: (_s, c) => c.kind !== 'dealer', blocked: (_s, c) => (c.kind !== 'dealer' ? 'Not today' : null),
        effect: () => 'He calls after you with a lower price, then a lower one. You keep walking.' },
      // farms
      { label: 'Ride out with him and see the farms.', hint: () => 'Stress −3', hidden: (_s, c) => c.kind !== 'farms', blocked: (_s, c) => (c.kind !== 'farms' ? 'Not today' : null),
        effect: (s) => fx.join('Three days in the country: the vines, the smell of the press, a dinner of beans and bacon. You come back to Rome lighter.', fx.stress(s, -3)) },
      { label: 'Tell him to do as he thinks best.', hint: () => 'Nothing gained or lost', hidden: (_s, c) => c.kind !== 'farms', blocked: (_s, c) => (c.kind !== 'farms' ? 'Not today' : null),
        effect: () => 'He rides back with the market crowd, pleased to be trusted.' },
    ],
  },
};
Object.assign(EVENTS, EV);
