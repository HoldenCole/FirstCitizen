// The inherited tie as a scene (R406). In the first months of a life whose house holds a friendship beyond the frontier
// (engine/tieAbroad.ts), the friend writes to the young man, in his own voice and naming the old tie, as a guest-friend
// wrote to the son of a house when the father died or the son came of age: Cicero's Diviciacus, Deiotarus' letters to
// the Romans he had served beside (Cicero, For King Deiotarus 39–41). The young man can send what his purse allows,
// answer warmly in his own hand, ask how things stand at the court, or let the letter lie.
import type { GameState } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { clamp } from './rng';
import { age, player } from './util';
import * as fx from './effects';
import { atWarWithRome, attitudeWord, foreignOf, foreignView, mightWord, powersNow, rulerNow } from './foreignState';
import { POWER_DEFS, rulerIn } from '../data/powers';
import { inheritedTie, type Tie } from './tieAbroad';
import { hostTown } from './hospites';

type Ctx = Record<string, string | number>;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;

/** The months of the game in which the letter can come (from the second month), and the month by which it comes
 *  whatever else waits. */
export const TIE_LETTER_FROM = 1;
export const TIE_LETTER_BY = 6;
/** What each answer does to the court's regard for you. */
export const TIE_GIFT_REGARD = 6;
export const TIE_WARM_REGARD = 3;
export const TIE_ASK_REGARD = 2;
export const TIE_LIE_REGARD = -5;
/** The gift a young house can afford: a tenth of the purse, rounded to 50, at least 100 denarii and at most 500. */
export const tieGift = (s: GameState): number => clamp(Math.round(s.player.money / 10 / 50) * 50, 100, 500);

/** How the house came by its tie, for the voice of the letter: a forebear's service to a king, a trading partner, a
 *  soldier father's comrade, a mother's kin across the frontier. */
export function tieKind(t: Tie): 'old' | 'trade' | 'soldier' | 'kin' {
  if (t.bgs.includes('patrician') || t.bgs.includes('nobilis')) return 'old';
  if (t.bgs.includes('novus') || t.bgs.includes('plebs') || t.bgs.includes('socius')) return 'trade';
  if (t.bgs.includes('provincial')) return 'kin';
  return 'soldier';
}

const pidOf = (c: Ctx) => String(c.pid);
const writer = (c: Ctx) => String(c.name || '') || 'A secretary of the court';
const youNow = (s: GameState, c: Ctx) => foreignView(s, pidOf(c))?.you ?? 0;
const after = (s: GameState, c: Ctx, d: number) => clamp(youNow(s, c) + d, -100, 100);
const people = (c: Ctx) => POWER_DEFS[pidOf(c)]?.people ?? 'his people';
const townOf = (c: Ctx) => hostTown(pidOf(c), String(c.name || '') || undefined);

const OPEN: Opening[] = [
  // a forebear's service to a king
  { ok: (_s, c) => c.kind === 'old' && !!c.name, text: (_s, c) => `A letter comes from ${townOf(c)}, sealed with a ring you do not know. "${writer(c)} to the son of a house my house has loved," it begins. "Your forebear stood by our kings when it cost him something, and the half of the token he broke with mine is in your house still. I hear you are a man now. Write to me, and let us be to each other what our fathers were."` },
  { ok: (_s, c) => c.kind === 'old' && !!c.name, text: (_s, c) => `Among the morning's letters is one in a fine Greek hand from ${townOf(c)}. ${writer(c)} writes that he has heard of your coming of age from a Roman trader, and that he raised a cup at the news: "Your family's name is spoken at our court as it was in your grandfather's day. I would not have it forgotten in yours."` },
  { ok: (_s, c) => c.kind === 'old' && !!c.name, text: (_s, c) => `Your mother brings you a letter she has kept back until you were old enough to answer it yourself. It is from ${writer(c)}, of ${townOf(c)}, and it speaks of the old friendship between your house and the court as if it were yesterday: "The token is broken in two, and each half is good only with the other. Send me word that yours is still kept."` },
  // a trading partner
  { ok: (_s, c) => c.kind === 'trade' && !!c.name, text: (_s, c) => `A trader brings you a letter wrapped in oilcloth. "${writer(c)}, at ${townOf(c)}, to the son of my old partner," it begins. "Your father never cheated me by a single jar, and I never cheated him. They tell me you are a man now. Is the house still trading, and will you trust me as he did?"` },
  { ok: (_s, c) => c.kind === 'trade' && !!c.name, text: (_s, c) => `A letter arrives with the first ships of the season, from ${writer(c)} at ${townOf(c)}. It is mostly prices, as his letters to your father always were, and then, at the end: "I owe your house more than coin. If you ever need a friend in ${townOf(c)}, you have one. Write and tell me how you do."` },
  { ok: (_s, c) => c.kind === 'trade' && !!c.name, text: (_s, c) => `Your father's old clerk brings you a letter that came by a merchant's hand. ${writer(c)}, of ${townOf(c)}, has heard that the son of his old friend has put on the toga of a man, and sends his greetings, a little sack of spice for your mother, and a question: will the friendship go on in the next generation?` },
  // a soldier father's comrade
  { ok: (_s, c) => c.kind === 'soldier' && !!c.name, text: (_s, c) => `A letter in rough Latin comes by way of a veteran who served on the frontier. "${writer(c)} to the son of a Roman soldier I was proud to call my friend," it begins. "I have not forgotten your father, and I will not. If his son is the man he was, write to me, and know that there is a house among ${people(c)} that is yours."` },
  { ok: (_s, c) => c.kind === 'soldier' && !!c.name, text: (_s, c) => `Your mother hands you a letter with a smile: "He writes every year. This one is for you." It is from ${writer(c)}, your father's old friend among ${people(c)}, who writes that he has heard the boy is a man now, and asks whether you will keep the friendship your father kept.` },
  // a mother's kin beyond the frontier
  { ok: (_s, c) => c.kind === 'kin' && !!c.name, text: (_s, c) => `A trader from across the frontier brings a letter, and a word for your mother in her own tongue. It is from ${writer(c)}, her kinsman: "Your mother's people have not forgotten her, nor her son. You are of our blood as well as Rome's. Write to us, cousin, and tell us what kind of man you are."` },
  { ok: (_s, c) => c.kind === 'kin' && !!c.name, text: (_s, c) => `Your mother's kinsman ${writer(c)} has sent a letter across the frontier, written for him by a scribe who knows Latin. He sends a ring of twisted gold, and asks after the boy he last saw at his naming feast: "Do they make a Roman of you? Remember there is a hearth among ${people(c)} where you are kin."` },
  // any tie, when no friend is named: the court itself remembers
  { ok: (_s, c) => !c.name, text: (_s, c) => `A letter comes from ${townOf(c)} under the seal of the court: a secretary writes, on his master's behalf, that the names of the Romans who once served the throne are kept there, yours among them, and that a word from the son would be welcome.` },
];

/** Wire into turn.ts, beside abroadMonthly: in the first months of a life with an inherited tie, the friend's letter,
 *  once. It comes in the first quiet month from the second of his life as a man (the start, or his sixteenth year for a
 *  boy), and in the sixth whatever else waits. */
export function tieLetterMonthly(s: GameState): void {
  if (s.gameOver || s.flags.tieLetterDone) return;
  const t = inheritedTie(s);
  const pc = player(s);
  if (!t || !pc?.alive || age(s, pc) < 16) return;
  const m = s.stats.monthsPlayed;
  if (s.flags.tieLetterFrom === undefined) {
    // a grown man met long after the start is an old save: the friend's first letter is long past
    if (m > TIE_LETTER_BY && age(s, pc) > 16) { s.flags.tieLetterDone = 1; return; }
    s.flags.tieLetterFrom = m <= TIE_LETTER_BY ? 0 : m;
  }
  const k = m - s.flags.tieLetterFrom;
  if (k > TIE_LETTER_BY) { s.flags.tieLetterDone = 1; return; }
  if (k < TIE_LETTER_FROM || (s.pending.length && k < TIE_LETTER_BY)) return;
  s.flags.tieLetterDone = 1;
  if (!stands(s, t.power)) return;
  const f = foreignView(s, t.power);
  const c: Ctx = { pid: t.power, name: t.friend ? f?.friend ?? '' : '', kind: tieKind(t) };
  c.o = rollOpening(s, 'tie_letter', OPEN, c);
  s.pending.push({ eventId: 'tie_letter', ctx: c });
}

const stands = (s: GameState, id: string) => powersNow(s).some((d) => d.id === id) && !atWarWithRome(s, id);

/** Move the court's regard for you and say so, with its numbers. */
function moveRegard(s: GameState, c: Ctx, d: number): string {
  const f = foreignOf(s, pidOf(c));
  const y0 = f.you ?? 0;
  f.you = clamp(y0 + d, -100, 100);
  return `their regard for you ${sg(f.you - y0)} (now ${num(f.you)})`;
}

/** What the friend's answer tells: the court's temper towards Rome, its strength, and the ruler's health (a ruler
 *  whose reign the dated list ends within three years is failing). Rolls no dice. */
export function courtNews(s: GameState, id: string): string {
  const d = POWER_DEFS[id];
  const f = foreignView(s, id);
  if (!d || !f) return '';
  const w = attitudeWord(f.attitude);
  const who = d.kind === 'tribes' ? 'the chiefs are' : 'the court is';
  const temper = `${/Rom/.test(w) ? `${who} ${w}` : `${who} ${w} towards Rome`} (attitude ${num(f.attitude)}), and their ${d.kind === 'tribes' ? 'people' : d.kind} is ${mightWord(f.might)}`;
  const name = rulerNow(s, id);
  if (!name) return d.kind === 'tribes' ? `${temper}; no one man leads ${d.people} this year, and the chiefs quarrel over who should`
    : d.kind === 'city' || d.kind === 'league' ? `${temper}; the magistrates of ${d.name} are at odds, and no one man speaks for them`
      : `${temper}; the throne of ${d.name} stands empty this year, and the nobles quarrel over who should fill it`;
  const dated = rulerIn(d, s.year);
  const failing = !!dated && dated.name === name && dated.to - s.year <= 3;
  const q = !!dated?.queen && dated.name === name;
  return `${temper}; ${name} ${failing ? `is failing, and the physicians do not expect ${q ? 'her' : 'him'} to see many more winters: men are already choosing whom to follow after ${q ? 'her' : 'him'}` : `is in good health, and ${q ? 'her' : 'his'} hold is firm`}`;
}

const EV: Record<string, EventDef> = {
  tie_letter: {
    id: 'tie_letter', image: '✉️', title: () => 'A Letter from an Old Friend of the House',
    valid: (s, c) => stands(s, pidOf(c)),
    text: (s, c) => `${openingText(OPEN, s, c)} Their regard for your house stands at ${num(youNow(s, c))}.`,
    options: [
      { label: 'Send a gift the house can afford, with your answer.',
        hint: (s, c) => `Costs ${den(tieGift(s))} (a tenth of your purse, 100–500). Their regard for you ${sg(TIE_GIFT_REGARD)} (${num(youNow(s, c))} → ${num(after(s, c, TIE_GIFT_REGARD))})`,
        blocked: (s) => (s.player.money < tieGift(s) ? `You need ${den(tieGift(s))}.` : null),
        effect: (s, c) => fx.join(`You send your answer with a gift chosen for the man, and he will know the house still keeps faith`, fx.money(s, -tieGift(s)), moveRegard(s, c, TIE_GIFT_REGARD)) },
      { label: 'Write back warmly, in your own hand.',
        hint: (s, c) => `Free. Their regard for you ${sg(TIE_WARM_REGARD)} (${num(youNow(s, c))} → ${num(after(s, c, TIE_WARM_REGARD))})`,
        effect: (s, c) => fx.join(`You write back at length, in your own hand, of your father, your house and your hopes, and seal it with the family ring`, moveRegard(s, c, TIE_WARM_REGARD)) },
      { label: 'Answer, and ask him how things stand at his court.',
        hint: (s, c) => `Free. Their regard for you ${sg(TIE_ASK_REGARD)} (${num(youNow(s, c))} → ${num(after(s, c, TIE_ASK_REGARD))}); his answer tells you the court's temper towards Rome, its strength and the ruler's health`,
        effect: (s, c) => {
          const news = courtNews(s, pidOf(c));
          return fx.join(`You answer, and ask what a Roman should know of ${people(c)}. His reply comes within the season: ${news}`, moveRegard(s, c, TIE_ASK_REGARD));
        } },
      { label: 'Let the letter lie unanswered.',
        hint: (s, c) => `Their regard for you ${sg(TIE_LIE_REGARD)} (${num(youNow(s, c))} → ${num(after(s, c, TIE_LIE_REGARD))}): an old friendship left to cool`,
        effect: (s, c) => fx.join(`The letter goes into a chest unanswered. In ${townOf(c)} they will notice`, moveRegard(s, c, TIE_LIE_REGARD)) },
    ],
  },
};
Object.assign(EVENTS, EV);
