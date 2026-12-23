// Recurring named people. Small men you meet along the way (a client whose case you won, a poet you
// paid, a centurion you drank with, an informer) are kept by name, and come back years later with a
// favour, a request or a betrayal. They are light records, not full persons, so saves stay small.
import { onThrone } from './whoNow';
import { waits } from './primordiaState';
import { fathersTime, isWard } from './childState';
import { kinTie } from './family';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { absMonth } from './courts';
import { PRAENOMINA_M } from '../data/names';
import { CLIENT_TRADES } from '../data/dailyLifeMore';
import { chance, pick, randInt } from './rng';
import { player, stat, yearLabel, yearsBetween } from './util';
import * as fx from './effects';

export type AcqKind = 'client' | 'poet' | 'centurion' | 'informer';

export interface Acquaintance {
  id: string;
  name: string;
  kind: AcqKind;
  /** the year you met */
  met: number;
  /** how you met, in a phrase: "whose case you won" */
  how: string;
  /** what he owes you: above 0 a friend, 0 or below a risk */
  owed: number;
  /** the absolute month he comes back */
  due: number;
  /** what became of him, once he has come back */
  after?: string;
  /** the head of the house who met him (missing in older saves) */
  by?: string;
}

const NOMINA = ['Sextius', 'Vettius', 'Otacilius', 'Mamilius', 'Plaetorius', 'Saufeius', 'Tettius', 'Numisius', 'Afranius', 'Lartius', 'Ovinius', 'Rubrius'];
/** What small men do for a living in this age: eight trades, whatever the year (one throw of the dice). */
/** "a fuller", "an oil-seller" */
const aTrade = (c: Record<string, unknown>): string => `${/^[aeiou]/i.test(String(c.trade)) ? 'an' : 'a'} ${c.trade}`;
const capT = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
export const tradesOf = (year: number): readonly string[] => CLIENT_TRADES.find(([to]) => year <= to)![1];
const MAX_KNOWN = 8;
const MEET_GAP = 14;

export const list = (s: GameState) => (s.player.acquaintances ??= []);
/** How he knows the house: "whose case you won", or "whose case your father won" (your brother, your uncle) when it was the man before you he knew. */
export function howOf(s: GameState, a: Acquaintance): string {
  if (a.by ? a.by === s.playerId : !fathersTime(s, a.met)) return a.how;
  const m = s.people[a.by ?? player(s).fatherId ?? ''];
  const tie = m ? kinTie(s, m) : undefined;
  return a.how.replace(/\byou\b/, tie && !tie.includes('(') ? `your ${tie}` : 'your house');
}
const waiting = (s: GameState) => list(s).filter((a) => !a.after && stillAbout(s, a));
/** A man you met this long ago is dead, or past walking to your door (years). */
export const FORGOTTEN = 35;
/** He can still come: he is not older than his story. */
export const stillAbout = (s: GameState, a: Acquaintance): boolean => yearsBetween(a.met, s.year) <= FORGOTTEN;
/** A small man's name, never that of a man you already know, dead or living (the next name of the list instead). */
export const freshName = (s: GameState) => {
  const pre = pick(s, PRAENOMINA_M.slice(0, 8));
  const at = NOMINA.indexOf(pick(s, NOMINA));
  const known = new Set((s.player.acquaintances ?? []).map((a) => a.name.split(' ').pop()));
  const free = NOMINA.map((_, i) => NOMINA[(at + i) % NOMINA.length]).find((n) => !known.has(n));
  return `${pre} ${free ?? NOMINA[at]}`;
};
/** The next telling of a scene, in turn, so no two men of one kind bring the same story. */
const telling = (s: GameState, key: string): number => { const k = `acqV_${key}`; const n = s.flags[k] ?? 0; s.flags[k] = n + 1; return n; };
const at = <T,>(list: T[], v: unknown): T => list[(((Number(v) || 0) % list.length) + list.length) % list.length];

export function meet(s: GameState, kind: AcqKind, how: string, owed: number, name?: string): Acquaintance {
  const a: Acquaintance = { id: `a${s.stats.monthsPlayed}_${list(s).length}`, name: name ?? freshName(s), kind, met: s.year, how, owed, due: absMonth(s) + randInt(s, 24, 84), by: s.playerId };
  list(s).push(a);
  if (list(s).length > 24) list(s).splice(0, list(s).length - 24);
  return a;
}

/** Called each month: now and then a meeting worth remembering; and old acquaintances come back when due. */
export function acquaintancesMonthly(s: GameState): void {
  const pc = player(s);
  // nobody walks in on Caesar: these scenes are not told of a man on the throne (data/ranks.ts), and one put in the
  // month's list only to be dropped again would hold up every scene of the reign that waits for an empty list
  if (s.gameOver || !pc.alive || s.pending.length || onThrone(s)) return;
  const now = absMonth(s);
  // one comes back
  const back = waiting(s).find((a) => a.due <= now);
  if (back && s.player.inRome && !pc.exiled && !isWard(s)) {
    s.pending.push({ eventId: `acq_back_${back.kind}`, ctx: { acq: back.id, v: telling(s, `back_${back.kind}`) } });
    return;
  }
  // a new meeting, now and then
  if (isWard(s) || waiting(s).length >= MAX_KNOWN || (s.flags.acqMet !== undefined && now - s.flags.acqMet < MEET_GAP) || !s.player.inRome || pc.exiled || !chance(s, 0.12)) return;
  const kinds: AcqKind[] = [];
  if ((s.flags.casesWon ?? 0) > (s.flags.acqCases ?? 0)) kinds.push('client', 'client');
  if (pc.dignitas >= 25 && s.player.money >= 5000 && !waiting(s).some((a) => a.kind === 'poet')) kinds.push('poet');
  if (s.flags.veteran || pc.offices.some((o) => o.office === 'military_tribune') || s.player.decorations?.length) kinds.push('centurion');
  if (stat(pc, 'intrigue') >= 7) kinds.push('informer');
  // two of a kind in a life is a pattern; nine is a template
  const fresh = kinds.filter((k) => !waits(s, k) && (s.flags[`acqN_${k}_${s.playerId}`] ?? 0) < 2);
  if (!fresh.length) return;
  const kind = pick(s, fresh);
  s.flags[`acqN_${kind}_${s.playerId}`] = (s.flags[`acqN_${kind}_${s.playerId}`] ?? 0) + 1;
  s.flags.acqMet = now;
  s.flags.acqCases = s.flags.casesWon ?? 0;
  s.pending.push({ eventId: `acq_meet_${kind}`, ctx: { name: freshName(s), trade: pick(s, tradesOf(s.year)), v: telling(s, `meet_${kind}`) } });
}

/** The one who had money of you, and has it to give back. */
const STOCKED = 'the centurion whose farm you stocked';
type Ctx = Record<string, string | number>;
/** "An armourer", "A fuller", to open a sentence. */
const who = (s: GameState, c: Ctx) => list(s).find((a) => a.id === String(c.acq));
const since = (s: GameState, a: Acquaintance) => `whom ${a.by && a.by !== s.playerId ? 'he' : 'you'} met ${a.met === s.year ? 'this year' : `in ${yearLabel(a.met)}`}`;
/** You sent him away, or he owes you nothing: he does not come back out of gratitude. */
const slighted = (s: GameState, c: Ctx): boolean => (who(s, c)?.owed ?? 1) <= 0;
const close = (s: GameState, c: Record<string, string | number>, what: string) => { const a = who(s, c); if (a) a.after = what; };

/** What the man was sued for, and what he brings with him. */
const CASES: ((c: Ctx) => string)[] = [
  (c) => `${capT(aTrade(c))} named ${c.name} is waiting at your door with a basket of figs and his whole family. You won his case in the courts: a neighbour had sued him over a party wall, and would have ruined him.`,
  (c) => `${c.name}, ${aTrade(c)}, has walked across the city in his good tunic to stand in your doorway. You won his case: a partner had said the money in the strongbox was all his. He has brought you a goose, alive, and does not know where to put it.`,
  (c) => `There is ${aTrade(c)} at your door this morning, ${c.name}, with his mother on his arm. You won his case: the landlord wanted three years' rent for a room that had burned down. The old woman kisses your hand before anyone can stop her.`,
  (c) => `${capT(aTrade(c))} called ${c.name} has sent in a jar of his own oil with your name scratched on the neck, and is waiting outside to see whether you like it. You won his case: a buyer had sworn before the judge that he never had the goods he had not paid for.`,
];
/** The men who hear things, and where they hear them. */
const EARS: { how: string; text: (c: Ctx) => string }[] = [
  { how: 'the Treasury clerk who sells secrets', text: (c) => `A freedman called ${c.name}, a clerk in the Treasury, sells what he hears. He offers you a sample: who dined with whom last night, and what they said about you. It is accurate.` },
  { how: 'the barber who sells secrets', text: (c) => `${c.name} shaves half the senators on the Quirinal, and men talk under the razor. While he does your chin he tells you, as if to pass the time, what two of them said of you this week. Then he tells you his price for the rest.` },
  { how: 'the litter-bearer who sells secrets', text: (c) => `${c.name} was born a slave and carried a consular's litter until he bought his freedom. The men who carry it now still drink with him, and he knows where it stops at night. He names one house, for nothing, to show you that he can.` },
];
/** How an old client comes back: the man he has become. */
const RETURNS: ((s: GameState, a: Acquaintance) => string)[] = [
  (s, a) => `${a.name}, ${howOf(s, a)}, ${since(s, a)}, is head of his guild now. ${heard(s)} He comes with twenty men of his trade behind him.`,
  (s, a) => `You do not know him at first: ${a.name}, ${howOf(s, a)}, ${since(s, a)}, has grown stout and has three shops. ${heard(s)} He has shut all three for the morning and brought everyone who works in them.`,
  (s, a) => `The street outside is full. ${a.name}, ${howOf(s, a)}, ${since(s, a)}, has married the widow who owned his building, and the tenants now do as he says. ${heard(s)} Twenty of them are at your door, washed.`,
  (s, a) => `${a.name}, ${howOf(s, a)}, ${since(s, a)}, comes to your door leaning on a son as tall as the lintel. His sons have the business now, and all their friends are with them. ${heard(s)} "I told them whose door it was," he says.`,
];
/** How a client you sent away comes back: the man he has become, and he has not forgotten either. */
const SLIGHTED: ((s: GameState, a: Acquaintance) => string)[] = [
  (s, a) => `${a.name}, ${howOf(s, a)}, ${since(s, a)}, is head of his guild now. He goes by your door this morning with twenty men of his trade behind him, on the way to somebody else's. He stops, and points out to them the place where he stood.`,
  (s, a) => `You do not know him at first: ${a.name}, ${howOf(s, a)}, ${since(s, a)}, has grown stout and has three shops. Over the counter of each of them he tells the story of the morning you sent him away. It has become a good story, and there are more people in it every year.`,
  (s, a) => `${a.name}, ${howOf(s, a)}, ${since(s, a)}, has married the widow who owned his building, and the tenants now do as he says. Your steward hears what he says about you.`,
];
const heard = (s: GameState) => (s.player.candidacy ? 'He has heard you are standing for office.' : 'He has heard you have enemies.');
/** What the second man who sells secrets has for you, and what he sold when he went to others. */
const NEWS: [(s: GameState, a: Acquaintance) => string, (s: GameState, a: Acquaintance) => string][] = [
  [(s, a) => `${a.name}, ${howOf(s, a)}, ${since(s, a)}, sends a note by a slave boy: there is a man going round the houses of your enemies with a list of your debts and your dinners. For another purse he will tell you the name.`,
    (s, a) => `${a.name}, ${howOf(s, a)}, ${since(s, a)}, has found buyers who pay better. Your steward hears that your accounts have been copied and are being read aloud in a house on the Palatine.`],
  [(s, a) => `${a.name}, ${howOf(s, a)}, ${since(s, a)}, falls in beside you on the Sacred Way and talks about the weather for a hundred paces. Then he says that one of your own guests is paid to remember what you say at table. He knows which, and he has a price.`,
    (s, a) => `Something you said at your own table last month, to four friends, is all over the Forum. ${a.name}, ${howOf(s, a)}, ${since(s, a)}, sold it. He had it from a boy who pours your wine.`],
];
const MEET: Record<string, EventDef> = {
  acq_meet_client: {
    id: 'acq_meet_client', image: '🧺', title: (_s, c) => `${c.name} the ${c.trade}`,
    text: (_s, c) => `${at(CASES, c.v)(c)} He wants to thank you, and he wants you to know that he does not forget.`,
    options: [
      { label: 'Take him into your clientela.', hint: () => 'Clients +1; it matters to him', effect: (s, c) => { meet(s, 'client', `the ${c.trade} whose case you won`, 2, String(c.name)); return fx.join(`${c.name} will greet you every morning from now on`, fx.clients(s, 1)); } },
      { label: 'Thank him, and send him home.', hint: () => 'No change', effect: (s, c) => { meet(s, 'client', `the ${c.trade} whose case you won`, 1, String(c.name)); return 'He goes away happy all the same.'; } },
    ],
  },
  acq_meet_poet: {
    id: 'acq_meet_poet', image: '📜', title: (_s, c) => `A Poet Named ${c.name}`,
    text: (_s, c) => Number(c.v) % 2 === 1 ? `Your bookseller has a copyist who writes the fairest hand in the shop and spoils every tenth sheet with lines of his own. His name is ${c.name}. The bookseller means to dismiss him; you have read the spoiled sheets, and they are the best thing in the shop. He eats when he is paid, which is not often.`
      : `A thin young man from the hill towns, ${c.name}, has been reading his verses in the bookshops of the Argiletum. They are rough, and very good. Your freedman says he has no patron and owes money to three landlords.`,
    options: [
      { label: 'Become his patron.', hint: () => '−1,500 denarii; popularity +1; poets remember who fed them', blocked: (s) => (s.player.money < 1500 ? 'You need 1,500 denarii.' : null), effect: (s, c) => { meet(s, 'poet', 'the poet whose debts you paid', 2, String(c.name)); return fx.join(`${c.name} dedicates his next book to you before it is even written`, fx.money(s, -1500), fx.popularity(s, 1)); } },
      { label: 'Not now.', hint: () => 'He will remember that too', effect: (s, c) => { meet(s, 'poet', 'the poet you turned away', -1, String(c.name)); return 'He bows, and goes, and does not look back.'; } },
    ],
  },
  acq_meet_centurion: {
    id: 'acq_meet_centurion', image: '🛡', title: (_s, c) => `Centurion ${c.name}`,
    text: (s, c) => `In a wine-shop by the Porta Capena a scarred centurion, ${c.name}, recognises you from the legion. ${s.year < -107 ? 'His campaigns are served, and he has gone home to the few acres his father left him, but he has' : `He has his discharge and a plot of land ${s.year >= 6 ? 'in a veterans\' colony' : 'promised by his general'}, but`} no money to stock ${s.year < -107 ? 'them' : 'it'}.`,
    options: [
      { label: 'Lend him the money.', hint: () => '−1,000 denarii; he will owe you', blocked: (s) => (s.player.money < 1000 ? 'You need 1,000 denarii.' : null), effect: (s, c) => { meet(s, 'centurion', STOCKED, 2, String(c.name)); return fx.join(`${c.name} grips your arm and says nothing, which from him is a speech`, fx.money(s, -1000)); } },
      { label: 'Buy him a drink, and talk of old campaigns.', hint: () => 'Stress −3', effect: (s, c) => { meet(s, 'centurion', 'the centurion you drank with', 1, String(c.name)); return fx.join('Three jugs, and every battle refought on the tabletop', fx.stress(s, -3)); } },
    ],
  },
  acq_meet_informer: {
    id: 'acq_meet_informer', image: '👁', title: (_s, c) => `${c.name}, Who Hears Things`,
    text: (_s, c) => at(EARS, c.v).text(c),
    options: [
      { label: 'Put him on a retainer.', hint: () => '−500 denarii; influence +2. Men who sell secrets sell them to anyone', blocked: (s) => (s.player.money < 500 ? 'You need 500 denarii.' : null), effect: (s, c) => { meet(s, 'informer', at(EARS, c.v).how, 0, String(c.name)); return fx.join('He will send word when he hears anything', fx.money(s, -500), fx.influence(s, 2)); } },
      { label: 'Send him away.', hint: () => 'No change', effect: (s, c) => { meet(s, 'informer', 'the informer you sent away', -1, String(c.name)); return 'He shrugs. There are other buyers.'; } },
    ],
  },
};

const BACK: Record<string, EventDef> = {
  acq_back_client: {
    id: 'acq_back_client', image: '🧺', title: (s, c) => `${who(s, c)?.name ?? 'An Old Client'} Remembers`,
    valid: (s, c) => !!who(s, c),
    text: (s, c) => at(slighted(s, c) ? SLIGHTED : RETURNS, c.v)(s, who(s, c)!),
    options: [{ label: 'Welcome them.', hidden: slighted, blocked: (s, c) => (slighted(s, c) ? 'He has not come to you.' : null), hint: (s) => (s.player.candidacy ? 'Your canvassing +4' : 'Clients +4, popularity +2'), effect: (s, c) => {
      close(s, c, 'brought his people to your side');
      if (s.player.candidacy) { s.player.candidacy.effort += 4; return 'They walk the Forum for you every morning until the election. (Canvassing +4)'; }
      return fx.join('Twenty new faces at your morning door', fx.clients(s, 4), fx.popularity(s, 2));
    } },
    { label: 'Go out to him, and give him your hand.', hidden: (s, c) => !slighted(s, c), blocked: (s, c) => (slighted(s, c) ? null : 'He bears you no grudge.'),
      hint: (s) => `Oratory check ${Math.round(fx.checkChance(s, 'oratory', 8) * 100)}%: he takes it (clients +1); otherwise popularity −3`, effect: (s, c) => {
        if (fx.roll(s, fx.checkChance(s, 'oratory', 8))) { close(s, c, 'took your hand, though you had once sent him away'); return fx.join('You say his name before he has to say it, and that you were wrong. He looks at the hand for some time', fx.clients(s, 1)); }
        close(s, c, 'would not take your hand'); return fx.join('He has his hands full, he says, and shows you that they are empty', fx.popularity(s, -3));
      } },
    { label: 'Let him talk.', hidden: (s, c) => !slighted(s, c), blocked: (s, c) => (slighted(s, c) ? null : 'He bears you no grudge.'),
      hint: () => 'Popularity −2', effect: (s, c) => { close(s, c, 'told the street how you had sent him away'); return fx.join('He has been waiting some years to be asked about it, and people ask', fx.popularity(s, -2)); } }],
  },
  acq_back_poet: {
    id: 'acq_back_poet', image: '📜', title: (s, c) => `The Verses of ${who(s, c)?.name ?? 'a Poet'}`,
    valid: (s, c) => !!who(s, c),
    text: (s, c) => { const a = who(s, c)!; const other = Number(c.v) % 2 === 1; return other && a.owed > 0
      ? `Three men have quoted the same line to you this morning before you learn whose it is: ${a.name}, ${howOf(s, a)}, ${since(s, a)}, has brought out a book. Your name is on the first sheet, spelled correctly.`
      : other ? `At the barber's they stop talking when you come in. A slave boy tells you why: ${a.name}, ${howOf(s, a)}, ${since(s, a)}, has brought out a book, and the seventh poem in it is about a rich man and a closed door.`
      : a.owed > 0
      ? `${a.name}, ${howOf(s, a)}, ${since(s, a)}, is the most talked-about poet in Rome. His new book opens with a poem to you, and the whole city is reciting it.`
      : `${a.name}, ${howOf(s, a)}, ${since(s, a)}, has found a patron among your enemies. His new book has a poem about you in it, and it is very funny.`; },
    options: [{ label: 'Read it.', hint: (s, c) => ((who(s, c)?.owed ?? 0) > 0 ? 'Dignitas +4, popularity +3' : 'Dignitas −3, popularity −2'), effect: (s, c) => {
      const good = (who(s, c)?.owed ?? 0) > 0;
      close(s, c, good ? 'wrote a poem in your honour' : 'wrote a satire on you');
      return good ? fx.join('Your name will outlive you in his lines', fx.dignitas(s, 4), fx.popularity(s, 3)) : fx.join('The boys in the street sing it as you pass', fx.dignitas(s, -3), fx.popularity(s, -2));
    } }],
  },
  acq_back_centurion: {
    id: 'acq_back_centurion', image: '🛡', title: (s, c) => `${who(s, c)?.name ?? 'An Old Soldier'} Comes to Rome`,
    valid: (s, c) => !!who(s, c),
    text: (s, c) => { const a = who(s, c)!; return `${a.name}, ${howOf(s, a)}, ${since(s, a)}, comes up from Campania with a dozen veterans from the colony. ${a.owed > 1 && a.how === STOCKED ? 'He has repaid every coin, and brought the interest in kind: men.' : a.owed > 1 ? 'He has not forgotten what you have done for him, and he has brought it back in kind: men.' : 'They have heard you might need friends.'}${s.sflags.ashSoldier === a.name ? ' Of his land under the mountain he says only that it was good land.' : ''}`; },
    options: [
      { label: 'Take them into your following.', hint: () => 'Clients +6; your house is safer in a riot', effect: (s, c) => { close(s, c, 'brought his veterans to your door'); s.flags.backlashHeat = Math.max(0, (s.flags.backlashHeat ?? 0) - 4); return fx.join('Twelve hard men who know how to stand in a line', fx.clients(s, 6)); } },
      { label: 'Ask him to train your sons.', labelFn: (s) => (player(s).childrenIds.some((id) => s.people[id]?.alive && s.people[id].gender === 'm') ? 'Ask him to train your sons.' : 'Ask him to drill you, the old way.'), hint: () => 'Martial +1', effect: (s, c) => { close(s, c, 'taught your household the sword'); return fx.join('A winter of drill in your courtyard', fx.improve(s, 'martial')); } },
    ],
  },
  acq_back_informer: {
    id: 'acq_back_informer', image: '👁', title: (s, c) => `${who(s, c)?.name ?? 'The Informer'} Again`,
    valid: (s, c) => !!who(s, c),
    text: (s, c) => { const a = who(s, c)!; return at(NEWS, c.v)[a.owed >= 0 ? 0 : 1](s, a); },
    options: [
      { label: 'Pay him.', hint: () => '−1,000 denarii; stress −4, influence +4', effect: (s, c) => { close(s, c, 'sold you a name'); return fx.join('The name is one you know. Now you know what he is doing', fx.money(s, -1000), fx.stress(s, -4), fx.influence(s, 4)); } },
      { label: 'Have nothing to do with him.', hint: () => 'Bribery exposure +6, influence −3', effect: (s, c) => { close(s, c, 'sold your secrets'); s.player.bribeRisk += 6; return fx.join('What he has goes to someone else', 'Bribery exposure +6', fx.influence(s, -3)); } },
    ],
  },
};
Object.assign(EVENTS, MEET, BACK);

/** For the character page: everyone remembered, newest first. */
export function acquaintanceLines(s: GameState): string[] {
  return [...list(s)].reverse().map((a) => `${a.name}, ${howOf(s, a)} (${yearLabel(a.met)})${a.after ? `: ${a.after}` : ''}`);
}
