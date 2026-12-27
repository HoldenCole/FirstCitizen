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
/** Greek bronzes and plate in private houses: the taste that came home with the army of Asia in 187 BC (Livy 39.6; Pliny,
 *  Natural History 34.34). Before it there is no dealer in Rome to ask a price. */
const ART_FROM = -187;
const KINDS = ['tip', 'gossip', 'statues', 'counsel'] as const;
/** At most this many letters from the friend in one life, at least LETTER_GAP months apart (Atticus wrote often; a game
 *  that showed every letter would show nothing else). The count is in flags `letterN_<player id>`. */
export const LETTER_CAP = 8;
export const LETTER_GAP = 48;
/** The cups are several; the Hermes, for all its last letter, is one. */
const several = (what?: string): boolean => /\bcups$/.test(what ?? '');
/** What you did with his last letter, as he will ask about it. */
/** The tips, the works of art and the books a friend abroad might send: one of each is chosen when the letter comes. */
const TIPS = [
  { what: 'Egyptian grain', body: 'There will be a shortage of grain in Italy this autumn, he writes: the Nile flood was low. A man who bought Egyptian grain now would do well. He is buying himself.' },
  { what: 'Campanian oil', body: 'The olive harvest has failed in Africa and all down the south of Italy, he writes, and oil will be dear by winter. A man who bought Campanian oil now, while the dealers are asleep, would do well. He is buying himself.' },
  { what: 'Chian wine', body: 'A cargo of Chian wine is coming in at Puteoli under a captain who owes him money, he writes, and the price on the quay will be half what Rome pays by the Saturnalia. He has taken a share himself.' },
];
const ARTS = [
  { what: 'the Hermes', body: 'a bronze Hermes of the best Greek work, and two marble herms for a garden' },
  { what: 'the painted panel', body: 'a painted panel of Achilles among the daughters of Lycomedes, by a pupil of a pupil of Apelles, he swears' },
  { what: 'the silver cups', body: 'a pair of silver cups chased with the ransom of Hector, old work from a house in Pergamum that has fallen on hard times' },
];
const BOOKS = (s: GameState) => [
  // philosophy is first heard of at Rome with the embassy of 155 BC (Plutarch, Cato the Elder 22)
  s.year >= -155 ? 'three pages of philosophy: the Stoics, the Epicureans, and a story about his uncle' : 'three pages of sayings he has had from the old men in the colonnades, and a story about his uncle',
  s.year < -167 ? 'a copy of the speech of an old Greek on how to keep a quiet house, which he has had put into Latin for you' : s.year >= 65 ? 'a copy of Seneca\'s letters to Lucilius he has had made for you, with the passages on anger marked' : 'a copy of Xenophon on the running of a household he has had made for you, with the passages on a quiet mind marked',
  s.year >= 400 ? 'a long letter on the Confessions of the bishop of Hippo, which he begs you to read slowly' : 'a long letter on how his grandfather grew old without growing bitter, which he begs you to read slowly',
];
/** The tip and the work of art a letter offers: the one named in its ctx when it was queued, else the one its number picks. */
const tipOf = (c: Record<string, unknown>) => TIPS.find((t) => t.what === c.what) ?? TIPS[Number(c.v ?? 0) % TIPS.length];
const artOf = (c: Record<string, unknown>) => ARTS.find((a) => a.what === c.what) ?? ARTS[Number(c.v ?? 0) % ARTS.length];
/** The first choice of a letter, naming what he offers. */
export const actLabel = (c: Record<string, unknown>): string => ({ tip: `Buy ${tipOf(c).what} on his advice (${STAKE.toLocaleString()} denarii).`, gossip: 'Use what he tells you.', statues: `Send for ${artOf(c).what} (${STATUES.toLocaleString()} denarii).`, counsel: 'Take his advice, and rest.' } as Record<string, string>)[String(c.kind)] ?? 'Act on his letter.';
const ECHO: Record<string, (s: GameState) => string> = {
  tip_in: (s) => `He hopes the ${s.sflags.letterWhat ?? 'Egyptian grain'} did well by you.`,
  tip_lost: (s) => `He has heard what became of the ${s.sflags.letterWhat ?? 'Egyptian grain'}, and is sorry, and is almost sure that he said "perhaps".`,
  tip_out: (s) => `He forgives you for not trusting him on the ${s.sflags.letterWhat ?? 'Egyptian grain'}; it did well, he says, without saying how well.`,
  gossip_used: () => 'He hears you made use of what he told you, and asks you to burn his letters.',
  gossip_kept: () => 'He is glad you kept his gossip to yourself: the walls of Rome have ears.',
  statues_yes: (s) => `He asks whether ${s.sflags.letterWhat ?? 'the Hermes'} look${several(s.sflags.letterWhat) ? '' : 's'} well in your house.`,
  statues_no: (s) => `He has sold ${s.sflags.letterWhat ?? 'the Hermes'} to a Campanian banker, who does not deserve ${several(s.sflags.letterWhat) ? 'them' : 'it'}.`,
  counsel_took: () => 'He asks whether his advice served you.',
  counsel_not: () => 'He does not ask whether you took his advice. You both know.',
};

function correspondent(s: GameState) {
  // a Roman living abroad, as Atticus did in Athens, never your guest-friend's name (R524, consultant review 38 L8)
  if (!s.sflags.letterFriend) {
    let n = freshName(s);
    for (let i = 0; i < 6 && n === s.sflags.hospes; i++) n = freshName(s);
    s.sflags.letterFriend = n; s.sflags.letterCity = pick(s, CITIES);
  }
  return { name: s.sflags.letterFriend, city: s.sflags.letterCity ?? 'Athens' };
}
const senator = (s: GameState): Person | undefined => {
  const ps = Object.values(s.people).filter((p) => p.alive && p.senator && p.familyId !== s.playerFamilyId && !p.exiled);
  return ps.length ? pick(s, ps) : undefined;
};

export function lettersMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || age(s, pc) < 20 || pc.exiled || s.pending.length) return;
  // a letter every four or five years, and no more than LETTER_CAP in a life
  const n = s.flags[`letterN_${s.playerId}`] ?? 0;
  if (n >= LETTER_CAP || s.stats.monthsPlayed - (s.flags.letterAt ?? -999) < LETTER_GAP || !chance(s, 0.18)) return;
  // never the same kind of letter twice running; a senator's table talk is no use to a man in the ranks
  const kinds = KINDS.filter((k) => k !== s.sflags.letterKind && (k !== 'counsel' || s.player.stress >= 15) /* nobody has heard that you are troubled when you are not (R837) */ && (k !== 'statues' || (s.year >= ART_FROM && !s.player.soldier)) && !(k === 'gossip' && s.player.soldier));
  if (!kinds.length) return; // a man in the ranks with nothing on his mind: his friend has nothing for him this month (R838)
  s.flags.letterAt = s.stats.monthsPlayed;
  s.flags[`letterN_${s.playerId}`] = n + 1;
  correspondent(s);
  const kind = pick(s, kinds);
  s.sflags.letterKind = kind;
  const ctx: Record<string, string | number> = { kind, v: Math.floor(n / KINDS.length) + (s.flags.letterV ?? 0) };
  s.flags.letterV = (s.flags.letterV ?? 0) + 1;
  if (kind === 'gossip') { const p = senator(s); if (!p) return; ctx.pid = p.id; }
  // the thing he offers, named once here so the letter, the choice and its outcome all speak of the same cargo or work
  if (kind === 'tip') ctx.what = tipOf(ctx).what;
  if (kind === 'statues') ctx.what = artOf(ctx).what;
  s.pending.push({ eventId: 'letter', ctx });
}

// what he wrote to your father is not asked of you (R834)
const echo = (s: GameState) => (s.sflags.letterLast && (s.sflags.letterOf ?? s.playerId) === s.playerId ? ECHO[s.sflags.letterLast]?.(s) ?? '' : '');
const remember = (s: GameState, k: string) => { s.sflags.letterLast = k; s.sflags.letterOf = s.playerId; };
const opens = (s: GameState) => { const c = correspondent(s); return `A letter from ${c.name} in ${c.city}, sealed with his ring. ${echo(s)}`; };

const EV: Record<string, EventDef> = {
  letter: {
    id: 'letter', image: '✉', title: (s) => `A Letter from ${correspondent(s).city}`,
    valid: (s, c) => c.kind !== 'gossip' || !!s.people[String(c.pid)]?.alive,
    text: (s, c) => {
      const p = s.people[String(c.pid)];
      const body: Record<string, string> = {
        tip: tipOf(c).body,
        gossip: `He has dined with a freedman of ${p ? shortName(p) : 'a senator'}, who drinks too much. ${p ? shortName(p) : 'The senator'} ${p && p.opinion < 0 ? 'speaks of you with contempt at his own table, and is gathering friends against you' : 'is in debt to his eyes, and would sell his vote to anyone who paid his creditors'}.`,
        statues: `He has found ${artOf(c).body}. He can have them shipped to you for ${STATUES.toLocaleString()} denarii, which he swears is half what a Roman dealer would ask.`,
        counsel: `He has heard you are troubled, and sends ${BOOKS(s)[Number(c.v ?? 0) % 3]}. It is long, and kind, and he begs you to sleep more.`,
      };
      return `${opens(s)}\n\n${body[String(c.kind)]}`;
    },
    options: [
      { label: 'Act on his letter.', labelFn: (_s, c) => actLabel(c),
        hint: (s, c) => { const p = s.people[String(c.pid)]; return ({ tip: `${pct(TIP_ODDS)} it doubles (+${STAKE.toLocaleString()}); otherwise you lose the stake`, gossip: p && p.opinion < 0 ? 'Influence +4: you are ready for his friends; his opinion −5 when he learns how' : `−5,000 denarii to his creditors; his opinion +25: his vote is yours`, statues: `−${STATUES.toLocaleString()} denarii; dignitas +3 for a cultured house`, counsel: 'Stress −10; you spend fewer hours on business (influence −1)' } as Record<string, string>)[String(c.kind)]; },
        blocked: (s, c) => (c.kind === 'tip' && s.player.money < STAKE ? 'You do not have the stake.' : c.kind === 'statues' && s.player.money < STATUES ? 'You cannot afford them.' : c.kind === 'gossip' && (s.people[String(c.pid)]?.opinion ?? 0) >= 0 && s.player.money < 5_000 ? 'You cannot pay his creditors.' : null),
        effect: (s, c) => {
          const k = String(c.kind);
          if (k === 'tip') { remember(s, 'tip_in'); s.sflags.letterWhat = tipOf(c).what; return chance(s, TIP_ODDS) ? fx.join('He was right: the price doubles before the season turns, and you sell at the top', fx.money(s, STAKE)) : (remember(s, 'tip_lost'), fx.join('He was wrong: the price falls instead, and your stake sits in a warehouse at Puteoli until it is worth nothing', fx.money(s, -STAKE))); }
          if (k === 'gossip') { remember(s, 'gossip_used'); const p = s.people[String(c.pid)]; if (p.opinion < 0) { addOpinion(p, -5, 'You knew what he said at his own table'); return fx.join(`You are ready for ${shortName(p)}'s friends before they move`, fx.influence(s, 4)); } addOpinion(p, 25, 'You paid his creditors'); return fx.join(`${shortName(p)}'s creditors are quietly paid. He votes as you vote`, fx.money(s, -5_000)); }
          if (k === 'statues') { remember(s, 'statues_yes'); const a = artOf(c); s.sflags.letterWhat = a.what; const many = several(a.what); return fx.join(`${a.what.charAt(0).toUpperCase() + a.what.slice(1)} arrive${many ? '' : 's'} packed in straw, and visitors to your house stop talking when they see ${many ? 'them' : 'it'}`, fx.money(s, -STATUES), fx.dignitas(s, 3)); }
          remember(s, 'counsel_took'); return fx.join('You read his letter twice, and go to bed early for a month', fx.stress(s, -10), fx.influence(s, -1));
        } },
      { label: 'Write back with thanks, and do nothing.', hint: () => 'Nothing changes; he will ask about it in his next letter',
        effect: (s, c) => { remember(s, ({ tip: 'tip_out', gossip: 'gossip_kept', statues: 'statues_no', counsel: 'counsel_not' } as Record<string, string>)[String(c.kind)]); if (c.kind === 'tip') s.sflags.letterWhat = tipOf(c).what; if (c.kind === 'statues') s.sflags.letterWhat = artOf(c).what; return `You write him two pages about ${s.player.soldier ? 'the mud of the camp and the price of wine' : s.player.inRome ? 'the weather in Rome and the price of fish' : 'the weather and the price of fish'}.`; } },
    ],
  },
};
Object.assign(EVENTS, EV);
