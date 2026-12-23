// Promises on the canvass. "Promise everything," Quintus Cicero advised his brother in the little handbook on
// electioneering: men would rather be refused with a lie than with a no, and a man who fails to keep a promise loses
// one friend, while a man who will not promise loses many. The guilds, the rural tribes, the tax-farmers and the
// freedmen all came to a candidate's door wanting something. If you won, they came again, to collect.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { log, player } from './util';
import { imperialNames } from './factionNames';
import * as fx from './effects';

type Kind = 'fullers' | 'road' | 'publicani' | 'freedmen';
/** k: what was promised; y: the year canvassed (or, put off, the month it falls due); o: the office, or 'later'; d: how
 *  often it has been put off */
interface Pledge { k: Kind; y: number; o: string; d?: number }
/** how often a man can ask his creditors of the canvass to wait a year before they will not be put off */
export const MAX_DELAYS = 3;
export const PROMISE_VOTES = 3;
export const VAGUE_VOTES = 1;
export const BROKEN_VOTES = 2;

const ASKS: Record<Kind, { who: string; want: string; cost: string; deliver: (s: GameState) => string; blocked?: (s: GameState) => string | null }> = {
  fullers: { who: 'The masters of the fullers\' guild', want: 'a new hall for their guild, at the public charge, or at yours', cost: '−8,000 denarii; popularity +2',
    deliver: (s) => fx.join(fx.money(s, -8_000), 'The new hall of the fullers has your name over the door.', fx.popularity(s, 2)), blocked: (s) => (s.player.money < 8_000 ? 'Not enough money' : null) },
  road: { who: 'The leading men of a rural tribe', want: 'the road to their market town repaved before the next harvest', cost: '−15,000 denarii; clients +3',
    deliver: (s) => fx.join(fx.money(s, -15_000), 'The new road runs straight and white across their valley.', fx.clients(s, 3)), blocked: (s) => (s.player.money < 15_000 ? 'Not enough money' : null) },
  publicani: { who: 'A company of tax-farmers', want: 'your voice for a remission of their contract for Asia, which they bid too high', cost: 'Influence +3; Optimates −5 (the Senate hates the remission)',
    deliver: (s) => fx.join('You speak for the remission. The equites are grateful; the old senators are not.', fx.standing(s, 'optimates', -5), fx.influence(s, 3)) },
  freedmen: { who: 'The leaders of the freedmen of the Aventine', want: 'a law to spread the freedmen across all thirty-five tribes, so that their votes count', cost: 'Populares +4, Optimates −6',
    deliver: (s) => fx.join('You put your name to the bill. It will not pass; but you kept your word.', fx.standing(s, 'populares', 4), fx.standing(s, 'optimates', -6)) },
};

const list = (s: GameState): Pledge[] => { try { return JSON.parse(s.sflags.promises ?? '[]') as Pledge[]; } catch { return []; } };
const save = (s: GameState, l: Pledge[]) => { if (l.length) s.sflags.promises = JSON.stringify(l); else delete s.sflags.promises; };
function votes(s: GameState, d: number): void {
  const c = s.player.candidacy; if (!c) return;
  s.flags.promiseVotes = (s.flags.promiseVotesYear === c.year ? s.flags.promiseVotes ?? 0 : 0) + d;
  s.flags.promiseVotesYear = c.year;
}

/** What you promised on the canvass and have not yet paid, in words. */
export const promised = (s: GameState): string[] => list(s).map((p) => `${ASKS[p.k].who}: ${ASKS[p.k].want}`);

export function promisesMonthly(s: GameState): void {
  if (s.gameOver || player(s).exiled) return;
  const c = s.player.candidacy;
  const l = list(s);
  // after the vote: if you won the office they come to collect, one at a time; if you lost, the promises die
  if (!c && l.length) {
    // won only if you hold (or will hold) the office you canvassed for; a withdrawal, a trial or a defeat ends it
    // (a promise put off a year is marked o: 'later', y: the month it falls due)
    // elected men are listed in electedNext until they take office in January, when the record is written
    const won = l.filter((p) => p.o === 'later' || !!s.electedNext?.[p.o]?.includes(s.playerId) || player(s).offices.some((o) => o.office === p.o && o.year >= p.y));
    if (won.length < l.length) { log(s, `Your promises die with your candidacy: ${l.length - won.length} ${l.length - won.length > 1 ? 'men go' : 'man goes'} home without what you swore.`, 'info'); save(s, won); }
    const due = won.find((p) => p.o !== 'later' || s.stats.monthsPlayed >= p.y);
    if (due && !s.pending.length && chance(s, 0.25)) { save(s, won.filter((p) => p !== due)); s.pending.push({ eventId: 'promise_due', ctx: { k: due.k, d: due.d ?? 0 } }); }
    return;
  }
  if (!c || c.play) return;
  // every ask counts toward the two a candidacy brings, whatever you answered
  if (s.flags.promiseAskYear !== c.year) { s.flags.promiseAskYear = c.year; s.flags.promiseAsks = 0; delete s.sflags.promiseAsked; }
  if (s.pending.length || (s.flags.promiseAsks ?? 0) >= 2 || s.stats.monthsPlayed - (s.flags.promiseAt ?? -99) < 3 || !chance(s, 0.08)) return;
  s.flags.promiseAt = s.stats.monthsPlayed;
  const used = new Set([...l.map((p) => p.k), ...(s.sflags.promiseAsked ?? '').split(',').filter(Boolean)]);
  // Asia's taxes were farmed at Rome only after Gaius Gracchus' law of 123 BC, and not after Caesar took them from the
  // companies in 48 BC; a freedman's tribe mattered only while the tribes elected; the thirty-five tribes were complete in 241 BC
  const k = pick(s, (Object.keys(ASKS) as Kind[]).filter((x) => !used.has(x) && !(x === 'publicani' && (s.year < -123 || s.year > -48)) && !(x === 'freedmen' && (s.year < -241 || (imperialNames(s) && s.year >= 14)))));
  if (!k) return;
  s.flags.promiseAsks = (s.flags.promiseAsks ?? 0) + 1; s.sflags.promiseAsked = [...used, k].join(',');
  s.pending.push({ eventId: 'promise_ask', ctx: { k } });
}

/** From AD 14 the choice of magistrates went from the Campus to the Senate (Tacitus, Annals 1.15). */
const senateChooses = (s: GameState): boolean => imperialNames(s) && s.year >= 14;
const EV: Record<string, EventDef> = {
  promise_ask: {
    id: 'promise_ask', image: '🤝', title: () => 'A Promise on the Canvass',
    text: (s, c) => { const a = ASKS[c.k as Kind]; return `${a.who} wait for you in the atrium in their best togas. ${senateChooses(s) ? 'They have no votes to bring, since it is the Senate that chooses. But each of them has a patron in it, they say, and a patron likes to be asked; and they want' : 'They bring the votes of a good many men, they say, and they want'} only one thing: ${a.want}. The old hands at canvassing say to promise everything: most men forget, and the rest forgive. Your father said a Roman's word is his whole estate.`; },
    valid: (s) => !!s.player.candidacy,
    options: [
      { label: 'Promise it.', hint: (_s, c) => `+${PROMISE_VOTES} in the election. If you win, they will come to collect (${ASKS[c.k as Kind].cost}), and a broken promise costs popularity and votes for years`,
        effect: (s, c) => { const cd = s.player.candidacy!; save(s, [...list(s), { k: c.k as Kind, y: cd.year, o: cd.office }]); votes(s, PROMISE_VOTES); return `You clasp their hands and swear it. They go out to tell their friends. (+${PROMISE_VOTES} in the election)`; } },
      { label: 'Promise "to do what can be done".', hint: () => `+${VAGUE_VOTES} in the election; nothing owed`, effect: (s) => { votes(s, VAGUE_VOTES); return `They have heard that phrase before, from better liars than you. (+${VAGUE_VOTES} in the election)`; } },
      { label: 'Refuse: you will not sell your office before you hold it.', hint: () => 'Dignitas +2; Optimates +1', effect: (s) => fx.join('They thank you for your honesty, and go to see your rival.', fx.dignitas(s, 2), fx.standing(s, 'optimates', 1)) },
    ],
  },
  promise_due: {
    id: 'promise_due', image: '🤝', title: () => 'They Have Come to Collect',
    // the first visit, then each time they come back after being put off (ctx.d: how often), in other words
    text: (s, c) => {
      const sworn = senateChooses(s) ? 'when you stood' : 'on the Campus';
      const a = ASKS[c.k as Kind];
      const d = Number(c.d) || 0;
      if (d === 0) return `${a.who} are back in your atrium, smiling now. ${senateChooses(s) ? 'You are chosen; they spoke for you to their patrons, every man of them, and they have come for what you swore' : 'You are elected; they voted for you, every man of them, and they have come for what you swore'} ${sworn}: ${a.want}.`;
      if (d === 1) return `A year has gone by, as you asked. ${a.who} are in your atrium again, and not smiling now: they have come for ${a.want}, as you swore ${sworn} and swore again last year.`;
      return `Your porter does not need to announce them any more. ${a.who}, put off ${d} times, have come again for ${a.want}, and this time they have brought witnesses to your oath.`;
    },
    options: [
      { label: 'Keep your word.', hint: (_s, c) => ASKS[c.k as Kind].cost, blocked: (s, c) => ASKS[c.k as Kind].blocked?.(s) ?? null, effect: (s, c) => ASKS[c.k as Kind].deliver(s) },
      { label: 'Ask them to wait until next year.', hint: () => 'Stress +4; they will come back',
        blocked: (_s, c) => ((Number(c.d) || 0) >= MAX_DELAYS ? `They will not be put off again: you have asked them to wait ${MAX_DELAYS} times.` : null),
        effect: (s, c) => { save(s, [...list(s), { k: c.k as Kind, y: s.stats.monthsPlayed + 12, o: 'later', d: (Number(c.d) || 0) + 1 }]); return fx.join('You swear it again, with a date this time. They go away, less happy.', fx.stress(s, 4)); } },
      { label: 'Break it: things look different from the curule chair.', hint: () => `Popularity −4; −${BROKEN_VOTES} in every election from now on (men remember)`,
        effect: (s) => { s.flags.promisesBroken = (s.flags.promisesBroken ?? 0) + 1; return fx.join('You explain, at length, why it cannot be done this year. They leave without a word, and say a great many words outside.', fx.popularity(s, -4)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
