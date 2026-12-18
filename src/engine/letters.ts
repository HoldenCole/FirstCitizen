// Letters. A Roman of affairs had a friend abroad who wrote to him every few months (Cicero had Atticus, in Athens):
// news, a tip on the market, gossip about a senator, a commission for statues, and always a question about what he
// had done with the last advice. Each letter remembers your answer to the one before.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { addOpinion, age, player, shortName } from './util';
import { freshName } from './acquaintances';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const CITIES = ['Athens', 'Rhodes', 'Alexandria', 'Massilia'];
const STAKE = 10_000;
const TIP_ODDS = 0.6;
const STATUES = 8_000;
const KINDS = ['tip', 'gossip', 'statues', 'counsel'] as const;
/** What you did with his last letter, as he will ask about it. */
const ECHO: Record<string, string> = {
  tip_in: 'He hopes the Egyptian grain did well by you.',
  tip_out: 'He forgives you for not trusting his Egyptian grain; it did well, he says, without saying how well.',
  gossip_used: 'He hears you made use of what he told you, and asks you to burn his letters.',
  gossip_kept: 'He is glad you kept his gossip to yourself: the walls of Rome have ears.',
  statues_yes: 'He asks whether the Hermes stands well in your library.',
  statues_no: 'He has sold the Hermes to a Campanian banker, who does not deserve it.',
  counsel_took: 'He asks whether his advice served you.',
  counsel_not: 'He does not ask whether you took his advice. You both know.',
};

function correspondent(s: GameState) {
  if (!s.sflags.letterFriend) { s.sflags.letterFriend = freshName(s); s.sflags.letterCity = pick(s, CITIES); }
  return { name: s.sflags.letterFriend, city: s.sflags.letterCity ?? 'Athens' };
}
const senator = (s: GameState): Person | undefined => {
  const ps = Object.values(s.people).filter((p) => p.alive && p.senator && p.familyId !== s.playerFamilyId && !p.exiled);
  return ps.length ? pick(s, ps) : undefined;
};

export function lettersMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || age(s, pc) < 20 || pc.exiled || s.pending.length) return;
  if (s.stats.monthsPlayed - (s.flags.letterAt ?? -99) < 7 || !chance(s, 0.18)) return;
  s.flags.letterAt = s.stats.monthsPlayed;
  correspondent(s);
  const kind = pick(s, [...KINDS]);
  const ctx: Record<string, string | number> = { kind };
  if (kind === 'gossip') { const p = senator(s); if (!p) return; ctx.pid = p.id; }
  s.pending.push({ eventId: 'letter', ctx });
}

const echo = (s: GameState) => (s.sflags.letterLast ? ECHO[s.sflags.letterLast] ?? '' : '');
const remember = (s: GameState, k: string) => { s.sflags.letterLast = k; };
const opens = (s: GameState) => { const c = correspondent(s); return `A letter from ${c.name} in ${c.city}, sealed with his ring. ${echo(s)}`; };

const EV: Record<string, EventDef> = {
  letter: {
    id: 'letter', image: '✉', title: (s) => `A Letter from ${correspondent(s).city}`,
    valid: (s, c) => c.kind !== 'gossip' || !!s.people[String(c.pid)]?.alive,
    text: (s, c) => {
      const p = s.people[String(c.pid)];
      const body: Record<string, string> = {
        tip: `There will be a shortage of grain in Italy this autumn, he writes: the Nile flood was low. A man who bought Egyptian grain now would do well. He is buying himself.`,
        gossip: `He has dined with a freedman of ${p ? shortName(p) : 'a senator'}, who drinks too much. ${p ? shortName(p) : 'The senator'} ${p && p.opinion < 0 ? 'speaks of you with contempt at his own table, and is gathering friends against you' : 'is in debt to his eyes, and would sell his vote to anyone who paid his creditors'}.`,
        statues: `He has found a bronze Hermes of the best Greek work, and two marble herms for a library. He can have them shipped to you for ${STATUES.toLocaleString()} denarii, which he swears is half what a Roman dealer would ask.`,
        counsel: `He has heard you are troubled, and writes three pages of philosophy: the Stoics, the Epicureans, and a story about his uncle. It is long, and kind, and he begs you to sleep more.`,
      };
      return `${opens(s)}\n\n${body[String(c.kind)]}`;
    },
    options: [
      { label: 'Act on his letter.', labelFn: (_s, c) => ({ tip: `Buy grain on his advice (${STAKE.toLocaleString()} denarii).`, gossip: 'Use what he tells you.', statues: `Send for the statues (${STATUES.toLocaleString()} denarii).`, counsel: 'Take his advice, and rest.' } as Record<string, string>)[String(c.kind)],
        hint: (s, c) => { const p = s.people[String(c.pid)]; return ({ tip: `${pct(TIP_ODDS)} it doubles (+${STAKE.toLocaleString()}); otherwise you lose the stake`, gossip: p && p.opinion < 0 ? 'Influence +4: you are ready for his friends; his opinion −5 when he learns how' : `−5,000 denarii to his creditors; his opinion +25: his vote is yours`, statues: `−${STATUES.toLocaleString()} denarii; dignitas +3 for a cultured house`, counsel: 'Stress −10; you spend fewer hours on business (influence −1)' } as Record<string, string>)[String(c.kind)]; },
        blocked: (s, c) => (c.kind === 'tip' && s.player.money < STAKE ? 'You do not have the stake.' : c.kind === 'statues' && s.player.money < STATUES ? 'You cannot afford them.' : c.kind === 'gossip' && (s.people[String(c.pid)]?.opinion ?? 0) >= 0 && s.player.money < 5_000 ? 'You cannot pay his creditors.' : null),
        effect: (s, c) => {
          const k = String(c.kind);
          if (k === 'tip') { remember(s, 'tip_in'); return chance(s, TIP_ODDS) ? fx.join('The fleet is late and the price doubles. You sell in October', fx.money(s, STAKE)) : fx.join('The rains come after all, and grain is cheap. Your stake rots in a warehouse at Puteoli', fx.money(s, -STAKE)); }
          if (k === 'gossip') { remember(s, 'gossip_used'); const p = s.people[String(c.pid)]; if (p.opinion < 0) { addOpinion(p, -5, 'You knew what he said at his own table'); return fx.join(`You are ready for ${shortName(p)}'s friends before they move`, fx.influence(s, 4)); } addOpinion(p, 25, 'You paid his creditors'); return fx.join(`${shortName(p)}'s creditors are quietly paid. He votes as you vote`, fx.money(s, -5_000)); }
          if (k === 'statues') { remember(s, 'statues_yes'); return fx.join('The Hermes arrives in straw, and visitors to your library stop talking when they see it', fx.money(s, -STATUES), fx.dignitas(s, 3)); }
          remember(s, 'counsel_took'); return fx.join('You read his letter twice, and go to bed early for a month', fx.stress(s, -10), fx.influence(s, -1));
        } },
      { label: 'Write back with thanks, and do nothing.', hint: () => 'Nothing changes; he will ask about it in his next letter',
        effect: (s, c) => { remember(s, ({ tip: 'tip_out', gossip: 'gossip_kept', statues: 'statues_no', counsel: 'counsel_not' } as Record<string, string>)[String(c.kind)]); return `You write him two pages about the weather in Rome and the price of fish.`; } },
    ],
  },
};
Object.assign(EVENTS, EV);
