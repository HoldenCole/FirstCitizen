// A son at Athens. Cicero sent his son Marcus to study in Athens on an allowance of 80,000 sesterces a year; the
// boy spent more, drank with his rhetoric teacher Gorgias, and wrote dutiful letters in Greek. Cicero ordered Gorgias
// dismissed, and the boy promised to reform (he did, for a while). Sending a son abroad is a thread of letters, not a
// single payment: the money goes out, and news comes back every few months.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, rand } from './rng';
import { addOpinion, player } from './util';
import * as fx from './effects';

export const LETTERS = 3;
export const GAP = 5;
export const REFORM = 0.5;
export const DEBTS = 3000;

const son = (s: GameState): Person | undefined => { const p = s.sflags.athensSon ? s.people[s.sflags.athensSon] : undefined; return p?.alive ? p : undefined; };
const up = (p: Person, k: 'learning' | 'oratory', d: number) => { p.stats[k] = Math.max(0, Math.min(25, p.stats[k] + d)); };

/** Called from the coming-of-age choice: the letters begin a few months later. */
export function startAthens(s: GameState, p: Person): void {
  s.sflags.athensSon = p.id;
  s.flags.athensLetters = 0;
  s.flags.athensNext = s.stats.monthsPlayed + GAP;
}

function end(s: GameState): void { delete s.sflags.athensSeen; delete s.sflags.athensSon; delete s.flags.athensLetters; delete s.flags.athensNext; }

export function athensMonthly(s: GameState): void {
  if (!s.sflags.athensSon) return;
  const p = son(s);
  if (!p || p.id === s.playerId || player(s).exiled) { end(s); return; }
  if (s.sflags.studyAt === 'athens') return; // the father is in Athens himself, and can look in at the door
  if (s.gameOver || s.pending.length || s.stats.monthsPlayed < (s.flags.athensNext ?? 0)) return;
  const n = s.flags.athensLetters ?? 0;
  if (n >= LETTERS) {
    end(s); up(p, 'learning', 1);
    s.pending.push({ eventId: 'athens_home', ctx: { pid: p.id } });
    return;
  }
  // each kind of letter comes once: debts are not run up twice, and Gorgias, once dismissed or forgiven, stays settled
  const seen = (s.sflags.athensSeen ?? '').split(',');
  const kinds = (['praise', 'debts', 'drink'] as const).filter((k) => !seen.includes(k));
  const r = rand(s);
  const kind = kinds.length ? kinds[Math.min(kinds.length - 1, Math.floor(r * kinds.length))] : 'praise';
  s.sflags.athensSeen = [...seen.filter(Boolean), kind].join(',');
  s.flags.athensLetters = n + 1;
  s.flags.athensNext = s.stats.monthsPlayed + GAP;
  s.pending.push({ eventId: 'athens_letter', ctx: { pid: p.id, kind } });
}

const TEXT: Record<string, (p: Person) => string> = {
  praise: (p) => `A letter from Athens, from ${p.praenomen}'s tutor, in careful Latin: the young man rises before dawn, declaims twice a day, and argued a thesis before the head of the Academy last month without disgracing himself. He would benefit, the tutor adds, from a few more books.`,
  debts: (p) => `A letter from ${p.praenomen}, in Greek to show you he has learned it. He is well. He is studying hard. Athens is very expensive. There is a list of what he owes enclosed, which is longer than the letter: ${DEBTS.toLocaleString()} denarii, to booksellers, a horse dealer, and a man described only as Philo.`,
  drink: (p) => `A friend of yours, passing through Athens, writes that he dined with ${p.praenomen}. The young man is charming. He is also drinking every night with his teacher of rhetoric, a Greek named Gorgias who teaches him a great deal about pleasure and very little about declamation.`,
};

const EV: Record<string, EventDef> = {
  athens_letter: {
    id: 'athens_letter', image: '📜', title: (s, c) => `A Letter from Athens: ${s.people[String(c.pid)]?.praenomen ?? 'your son'}`,
    text: (s, c) => (TEXT[String(c.kind)] ?? TEXT.praise)(s.people[String(c.pid)]),
    valid: (s, c) => !!s.people[String(c.pid)]?.alive,
    options: [
      // praise
      { label: 'Send money for the books.', hint: () => 'Money −800; his learning +1', hidden: (_s, c) => c.kind !== 'praise', blocked: (s, c) => (c.kind !== 'praise' ? 'Not this letter' : s.player.money < 800 ? 'You cannot afford it' : null),
        effect: (s, c) => { up(s.people[String(c.pid)], 'learning', 1); return fx.join('The books go out with the next ship. His learning +1', fx.money(s, -800)); } },
      { label: 'Write back that you are proud of him.', hint: () => 'His opinion +8', hidden: (_s, c) => c.kind !== 'praise', blocked: (_s, c) => (c.kind !== 'praise' ? 'Not this letter' : null),
        effect: (s, c) => { addOpinion(s.people[String(c.pid)], 8, 'you wrote that you were proud of him'); return 'You write it plainly, which you have never managed to say aloud. His opinion +8'; } },
      // debts
      { label: 'Pay what he owes.', hint: () => `Money −${DEBTS.toLocaleString()}; his opinion +10`, hidden: (_s, c) => c.kind !== 'debts', blocked: (s, c) => (c.kind !== 'debts' ? 'Not this letter' : s.player.money < DEBTS ? 'You cannot afford it' : null),
        effect: (s, c) => { addOpinion(s.people[String(c.pid)], 10, 'you paid his debts in Athens'); return fx.join('Your agent in Athens settles with the booksellers, the horse dealer, and Philo. His opinion +10', fx.money(s, -DEBTS)); } },
      { label: 'Pay half, with a letter about thrift.', hint: () => `Money −${(DEBTS / 2).toLocaleString()}; his opinion −5`, hidden: (_s, c) => c.kind !== 'debts', blocked: (s, c) => (c.kind !== 'debts' ? 'Not this letter' : s.player.money < DEBTS / 2 ? 'You cannot afford it' : null),
        effect: (s, c) => { addOpinion(s.people[String(c.pid)], -5, 'you lectured him on thrift'); return fx.join('You pay the booksellers and write three pages on the virtues of your grandfather, who owned one cloak. His opinion −5', fx.money(s, -DEBTS / 2)); } },
      { label: 'Pay nothing: let him learn what debt is.', hint: () => 'His opinion −15; his learning −1 (he sells his books)', hidden: (_s, c) => c.kind !== 'debts', blocked: (_s, c) => (c.kind !== 'debts' ? 'Not this letter' : null),
        effect: (s, c) => { const p = s.people[String(c.pid)]; addOpinion(p, -15, 'you left him to his creditors'); up(p, 'learning', -1); return 'He sells his books to pay Philo. His opinion −15, learning −1'; } },
      // drink
      { label: 'Write to dismiss Gorgias.', hint: () => 'His opinion −10; the drinking stops and he works again (his learning +1); no word of it reaches Rome', hidden: (_s, c) => c.kind !== 'drink', blocked: (_s, c) => (c.kind !== 'drink' ? 'Not this letter' : null),
        effect: (s, c) => { const p = s.people[String(c.pid)]; addOpinion(p, -10, 'you had his teacher dismissed'); up(p, 'learning', 1); return 'You write to Gorgias, briefly, and to your son, at length. Gorgias leaves Athens, and your son goes back to his books. His opinion −10, learning +1'; } },
      { label: 'Recall him to Rome at once.', hint: () => 'His opinion −15; the letters end and he comes home with what he has learned', hidden: (_s, c) => c.kind !== 'drink', blocked: (_s, c) => (c.kind !== 'drink' ? 'Not this letter' : null),
        effect: (s, c) => { addOpinion(s.people[String(c.pid)], -15, 'you called him home from Athens'); end(s); return 'He comes home on the next ship, sullen and sunburned. His opinion −15'; } },
      { label: 'Let him be young.', hint: () => `${Math.round(REFORM * 100)}% he reforms on his own (his learning +1); otherwise the talk reaches Rome (dignitas −2)`, hidden: (_s, c) => c.kind !== 'drink', blocked: (_s, c) => (c.kind !== 'drink' ? 'Not this letter' : null),
        effect: (s, c) => {
          const p = s.people[String(c.pid)];
          if (chance(s, REFORM)) { up(p, 'learning', 1); return `${p.praenomen} tires of Gorgias before you do, and goes back to his books. His learning +1`; }
          return fx.join(`The story of ${p.praenomen} and Gorgias reaches Rome before your answer reaches Athens.`, fx.dignitas(s, -2));
        } },
    ],
  },
  athens_home: {
    id: 'athens_home', image: '⛵', title: (s, c) => `${s.people[String(c.pid)]?.praenomen ?? 'Your son'} Comes Home`,
    text: (s, c) => { const p = s.people[String(c.pid)]; return `${p.praenomen} comes home from Athens with a beard, a Greek accent he will lose within a month, and two cases of books. At dinner he quotes Plato at you, and catches himself, and grins. He is a man now, and a better-read one than his father. (His learning +1)`; },
    valid: (s, c) => !!s.people[String(c.pid)]?.alive,
    options: [{ label: 'Welcome him home.', hint: () => 'His opinion +5', effect: (s, c) => { addOpinion(s.people[String(c.pid)], 5, 'you welcomed him home from Athens'); return 'He talks until the lamps are out, and you let him. His opinion +5'; } }],
  },
};
Object.assign(EVENTS, EV);
