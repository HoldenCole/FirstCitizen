// The tribesmen's asks (the standing tally is in tribus.ts, kept free of events so elections can read it).
import { waits } from './primordiaState';
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import * as fx from './effects';
import { age, player } from './util';
import { TOGA_AGE } from './childState';
import { freshName } from './acquaintances';
import { bump, comitia, rivalInTribe, tribeFavor, tribesLive, tribus } from './tribus';

const ASKS = [
  { key: 'dowry', text: 'needs a dowry for his daughter, or the match falls through', cost: 1500 },
  { key: 'suit', text: 'is being sued by a neighbour over a boundary stone, and wants a great man beside him in court', cost: 0 },
  { key: 'loan', text: 'lost his harvest to hail and asks for a loan he may never repay', cost: 1000 },
  { key: 'feast', text: 'asks, on behalf of the tribe, whether you will give the tribesmen a dinner this year, as great men do', cost: 2500 },
];

export function tribusMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || player(s).exiled || s.flags.peregrinus || s.flags.latinus || age(s, player(s)) < TOGA_AGE) return;
  // a tribesman asks at your door in Rome (the court, the tribe's dinner): not of a man in camp or abroad
  if (!s.player.inRome || s.player.soldier || !tribesLive(s)) return;
  if (imperialNames(s) && s.princepsId === s.playerId) return; // a tribesman petitions Caesar through his secretaries, not at the door
  if (s.flags.tribusAt !== undefined && s.stats.monthsPlayed - s.flags.tribusAt < 36) return; // three years between asks (R531; it was 20 months)
  if (waits(s, 'tribules') || !chance(s, 0.04)) return;
  s.flags.tribusAt = s.stats.monthsPlayed;
  const a = pick(s, ASKS);
  s.pending.push({ eventId: 'tribules', ctx: { who: freshName(s), key: a.key, text: a.text, cost: a.cost } });
}

const EV: Record<string, EventDef> = {
  tribules: {
    id: 'tribules', image: '🗳️', title: (s) => `A man of the ${tribus(s)}`,
    text: (s, c) => `${String(c.who)}, of your own tribe, the ${tribus(s)}, ${String(c.text)}. ${comitia(s) ? 'Tribesmen vote together, and remember who stood by them.' : 'The tribes no longer elect, but a man is still judged by how he treats his own.'} Your tribe's goodwill: ${tribeFavor(s)}/10.${rivalInTribe(s) ? ` The ${rivalInTribe(s)} are enrolled in the same tribe, and court the same men: while they do, your tribe is worth a vote less to you.` : ''}`,
    options: [
      { label: 'Do what he asks.', labelFn: (_s, c) => (c.key === 'suit' ? 'Stand beside him in court.' : c.key === 'feast' ? 'Give the tribe its dinner.' : 'Give him the money.'),
        hint: (s, c) => `${Number(c.cost) ? `−${Number(c.cost).toLocaleString()} denarii; ` : 'Stress +2; '}${c.key === 'feast' && s.year >= -63 && s.year < 14 ? 'a dinner for the tribe is bribery under the lex Tullia: exposure +5; ' : ''}tribe's goodwill +2; clients +1${comitia(s) ? '; at 4 or more, votes in every election' : ''}`,
        blocked: (s, c) => (Number(c.cost) > 0 && s.player.money < Number(c.cost) ? `You need ${Number(c.cost).toLocaleString()} denarii` : null),
        effect: (s, c) => fx.join(c.key === 'feast' && s.year >= -63 && s.year < 14 ? ((s.player.bribeRisk += 5), 'bribery exposure +5') : '', c.key === 'suit' ? 'You stand beside him in your toga, and the neighbour settles before the praetor sits' : `${String(c.who)} tells the whole tribe`, Number(c.cost) ? fx.money(s, -Number(c.cost)) : fx.stress(s, 2), bump(s, 2), fx.clients(s, 1)) },
      { label: 'Send your freedman with a smaller sum.', hint: (_s, c) => `−${Math.round(Number(c.cost) / 3).toLocaleString()} denarii; tribe's goodwill +1`,
        hidden: (_s, c) => !Number(c.cost),
        blocked: (s, c) => (!Number(c.cost) ? 'He wants you, not your money' : s.player.money < Math.round(Number(c.cost) / 3) ? 'You lack even that' : null),
        effect: (s, c) => fx.join('He is grateful, a little', fx.money(s, -Math.round(Number(c.cost) / 3)), bump(s, 1)) },
      { label: 'You cannot help every man in a tribe of thousands.', hint: () => "Tribe's goodwill −1", effect: (s, c) => fx.join(`${String(c.who)} goes away, and talks`, bump(s, -1)) },
    ],
  },
};
Object.assign(EVENTS, EV);
