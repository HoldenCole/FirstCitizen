// Offices under the Three (27 November 43 BC to the fall of Alexandria, while history runs on its rails). The lex Titia
// gave Antony, Lepidus and the young Caesar the naming of the magistrates for five years (Appian, Civil Wars 4.2, 4.7;
// Dio 46.55), and they renewed it. They named men for years ahead and several consuls to a year (Dio 48.35), sixty-seven
// praetors one after another in 38 BC (48.43.2), and let men hold an office for days so as to have held it (48.53). Lepidus
// lost his army and his place among them in September 36 BC (Appian 5.126; Dio 49.12); Antony broke with Caesar in 32.
//
//   sflags.tresFrom    whose promise he has ('antony', 'lepidus', 'octavian')   sflags.tresOffice  the office
//   flags.tresYear     the year he is to hold it                                sflags.tresGave    whose gift he last held
//   flags.trv_<id>     the year a line of news was told
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { OFFICES, officeship } from '../data/offices';
import { eligibility, seatPlayer, threeHold, winChance } from './elections';
import { figure, isAlive } from './timeline';
import { pollYear, sincePolls, votedYear } from './romanYear';
import { chance, clamp } from './rng';
import * as fx from './effects';
import { addOpinion, addYears, fmtMoney, hasHeld, log, player, shortName, yearLabel } from './util';

type Who = 'antony' | 'lepidus' | 'octavian';
const WHO: Who[] = ['antony', 'lepidus', 'octavian'];
export const THREE_NAME: Record<Who, string> = { antony: 'Antony', lepidus: 'Lepidus', octavian: 'Caesar' };
const pct = (x: number): string => `${Math.round(x * 100)}%`;
/** The man himself, if the game has him. Lepidus is no figure of the timeline: he is known by his consulship of 46 BC. */
export function threeMan(s: GameState, k: Who): Person | undefined {
  if (k !== 'lepidus') return figure(s, k);
  return Object.values(s.people).find((p) => p.alive && p.praenomen === 'Marcus' && p.nomen === 'Aemilius' && p.cognomen === 'Lepidus' && p.offices.some((o) => o.office === 'consul' && o.year === -46));
}
/** Does he still hold his third of the state? */
export function holdsHisThird(s: GameState, k: Who): boolean {
  if (!threeHold(s)) return false;
  if (k === 'lepidus') return s.year < -36 || (s.year === -36 && s.month < 8);
  if (k === 'antony' && (s.year > -32 || (s.year === -32 && s.month >= 5))) return false;
  return !figure(s, k) || isAlive(s, k);
}

/** What each of them asks: Antony sells, Lepidus sells cheaply, and Caesar would sooner have the service than the silver. */
const PRICE: Record<string, number> = { quaestor: 4000, tribune_plebs: 5000, aedile: 6000, praetor: 15_000, consul: 40_000 };
const TERMS: Record<Who, { silver: number; favour: number; ready: number; word: string }> = {
  antony: { silver: 1.5, favour: 6, ready: 0.1, word: 'He sells offices as other men sell horses, and is as pleasant about it' },
  lepidus: { silver: 0.6, favour: 5, ready: 0.15, word: 'He is flattered to be asked, and the other two may not feel bound by what he says' },
  octavian: { silver: 0.5, favour: 12, ready: 0, word: 'He is polite, writes down your name, and wants to know what you will do for him' },
};
/** Years from the next term that an office is promised for: the great ones are given away furthest ahead. */
const AHEAD: Record<string, number> = { quaestor: 1, tribune_plebs: 1, aedile: 1, praetor: 2, consul: 3 };
export const JEALOUS = -4;
/** The odds that a promised year goes to another man first. */
export const TAKEN_BACK = 0.15;
export const askSilver = (k: Who, office: string): number => Math.round(PRICE[office] * TERMS[k].silver / 100) * 100;
export const askYear = (s: GameState, office: string): number => addYears(pollYear(s), AHEAD[office]);
/** His odds of a yes: what his chance would have been before the voters, and what the man thinks of him. */
export const threeOdds = (s: GameState, k: Who, office: string): number => clamp(winChance(s, office) + TERMS[k].ready + (threeMan(s, k)?.opinion ?? 0) / 200, 0.05, 0.95);
const parse = (arg?: string): [Who, string] | undefined => { const [k, o] = (arg ?? '').split(':'); return WHO.includes(k as Who) && PRICE[o] ? [k as Who, o] : undefined; };
/** The offices he is of an age and standing to be given. */
const may = (s: GameState): string[] => ['consul', 'praetor', 'aedile', 'tribune_plebs', 'quaestor'].filter((o) => !s.electedNext[o]?.includes(s.playerId) && eligibility(s, player(s), o, addYears(askYear(s, o), -1)).reasons.every((r) => r.startsWith('No office is voted on')));
const drop = (s: GameState): void => { delete s.sflags.tresFrom; delete s.sflags.tresOffice; delete s.flags.tresYear; };

/** The line of "What next?" and of the Career page while no office is voted on. */
export function tresviriLine(s: GameState): string | undefined {
  if (!threeHold(s) || player(s).exiled) return undefined;
  const k = s.sflags.tresFrom as Who | undefined, o = s.sflags.tresOffice;
  if (k && o && s.flags.tresYear !== undefined) return `${THREE_NAME[k]} has promised you the ${officeship(o)} for ${yearLabel(s.flags.tresYear)}. It is as good as his word, and his word is as good as his army.`;
  return `Nobody votes for offices now. ${WHO.filter((x) => holdsHisThird(s, x)).map((x) => THREE_NAME[x]).join(', ').replace(/, ([^,]*)$/, ' and $1')} ${WHO.filter((x) => holdsHisThird(s, x)).length > 1 ? 'give' : 'gives'} them out, years ahead: ask for one (Actions, Politics).`;
}

const NEWS: { id: string; year: number; month: number; text: string }[] = [
  { id: 'ventidius', year: -43, month: 11, text: 'Publius Ventidius is consul for what is left of the year. He was led through Rome as a child among the prisoners in a triumph, and afterwards hired out mules. He was praetor until the day before.' },
  { id: 'balbus', year: -40, month: 11, text: 'The Three have turned the consuls out with a few days of the year to run, and put in two others. One of them is Lucius Cornelius Balbus, who was born at Gades. No man born outside Italy was ever consul before.' },
  { id: 'ahead', year: -39, month: 5, text: 'Antony and Caesar have written down the consuls for eight years to come. There are to be several pairs to a year. Some of the men on the list have asked to have it in writing.' },
  { id: 'sixtyseven', year: -38, month: 10, text: 'There have been sixty-seven praetors this year, one after another. A boy was chosen quaestor too, and put on the toga of manhood the day after.' },
  { id: 'lepidus', year: -36, month: 8, text: 'News from Sicily: Lepidus claimed the island with twenty-two legions behind him. Young Caesar walked into his camp almost alone, and the legions went over to him one after another. Lepidus put off his general\'s cloak and asked for his life. He has it, and he is still chief priest. There are two of the Three left.' },
  { id: 'oneday', year: -33, month: 0, text: 'Caesar entered on the consulship on the first of January and laid it down the same day, so that another man might have it. Several more are waiting.' },
];

/** Each month: the news of the offices, the promise that falls due, and the man who falls. */
export function tresviriMonthly(s: GameState): void {
  if (s.year < -43 || s.year > -27 || s.gameOver) return;
  if (threeHold(s)) for (const n of NEWS) if (s.year === n.year && s.month === n.month && s.flags[`trv_${n.id}`] === undefined) { s.flags[`trv_${n.id}`] = s.year; log(s, n.text, 'politics'); }
  const pc = player(s), k = s.sflags.tresFrom as Who | undefined, o = s.sflags.tresOffice, y = s.flags.tresYear;
  // the man who gave, or promised, has fallen
  for (const w of ['lepidus', 'antony'] as Who[]) {
    if (!threeHold(s) || holdsHisThird(s, w) || (k !== w && s.sflags.tresGave !== w)) continue;
    const had = k === w;
    if (s.sflags.tresGave === w) delete s.sflags.tresGave;
    s.pending.push({ eventId: 'tres_fallen', ctx: { who: w, office: had && o ? o : '', year: had && y !== undefined ? y : 0 } });
    if (had) drop(s);
    return;
  }
  if (!k || !o || y === undefined) return;
  if (pc.exiled || s.princepsId === s.playerId || s.year > y || (!threeHold(s) && k !== 'octavian')) { drop(s); return; }
  if ((threeMan(s, k)?.opinion ?? 0) <= -30) {
    log(s, `${THREE_NAME[k]} has crossed your name off his list. The ${officeship(o)} he promised you goes to a man he likes.`, 'bad');
    drop(s);
    return;
  }
  const away = !!s.player.command || !!s.player.soldier || !!s.sflags.capt;
  const due = o === 'consul' ? s.year === y && s.month === 8 : sincePolls(s) >= 0 && y === addYears(votedYear(s), 1);
  if (!due) return;
  if (away || chance(s, TAKEN_BACK)) {
    s.flags.tresYear = addYears(y, 1);
    log(s, away ? `You are away from Rome, and the ${officeship(o)} ${THREE_NAME[k]} promised you goes to another man. He says that you shall have it in ${yearLabel(s.flags.tresYear)}.` : `${THREE_NAME[k]} has needed your ${officeship(o)} for somebody else. He is very sorry. You are to have it in ${yearLabel(s.flags.tresYear)}.`, 'bad');
    return;
  }
  if (o === 'consul') s.pending.push({ eventId: 'tres_fasces', ctx: { who: k } });
  else if (seatPlayer(s, o)) log(s, `The names of next year's magistrates have been posted, and nobody was asked to vote on them. You are ${OFFICES[o].name.toLowerCase()}, by the gift of ${THREE_NAME[k]}.`, 'good');
  else return;
  s.sflags.tresGave = k;
  drop(s);
}

const like = (s: GameState, k: Who, d: number, why: string): string => { const p = threeMan(s, k); if (!p) return ''; addOpinion(p, d, why); return `${THREE_NAME[k]} ${d < 0 ? '−' : '+'}${Math.abs(d)}`; };
const saveOdds = (s: GameState): number => clamp(0.4 + (threeMan(s, 'octavian')?.opinion ?? 0) / 200, 0.1, 0.8);
const W = (c: Record<string, string | number>): Who => String(c.who) as Who;
const EV: Record<string, EventDef> = {
  tres_fallen: {
    id: 'tres_fallen', image: '📜', title: (_s, c) => `${THREE_NAME[W(c)]} Can Give You Nothing Now`,
    valid: (s) => !player(s).exiled,
    text: (_s, c) => `${W(c) === 'lepidus' ? 'Lepidus has no army any more, and a man without an army has no offices to give.' : 'Antony has broken with Caesar, and it is Caesar who sits in Rome. Hundreds of senators have taken ship to the East.'} ${c.office ? `You have ${THREE_NAME[W(c)]}'s promise of the ${officeship(String(c.office))} for ${yearLabel(Number(c.year))}. You have it in writing, which was thought clever at the time.` : `You had your last office from ${THREE_NAME[W(c)]}, and it is remembered who thanked him for it, and how loudly.`}\n\nA freedman of Caesar's calls in the morning. He admires the house and asks nothing.`,
    options: [
      { label: 'Write to Caesar that you were always his friend.', hint: (s, c) => (c.office ? `Influence −6; ${pct(saveOdds(s))} he lets the promise stand as his own; otherwise it is void` : `Influence −6; Caesar +6; ${THREE_NAME[W(c)]} −15`),
        blocked: (s) => (s.player.influence < 6 ? 'You need 6 influence' : null),
        effect: (s, c) => {
          const p = saveOdds(s), cost = fx.influence(s, -6), him = like(s, W(c), -15, 'You went over to Caesar the day I fell');
          if (!c.office) return fx.join('Caesar thanks you for your letter. He has had four hundred like it', cost, like(s, 'octavian', 6, 'You wrote to me in good time'), him);
          if (!chance(s, p)) return fx.join('Caesar answers that he has the greatest respect for promises, and that this one was not his', cost, him);
          s.sflags.tresFrom = 'octavian'; s.sflags.tresOffice = String(c.office); s.flags.tresYear = Number(c.year);
          return fx.join(`Caesar answers that the ${officeship(String(c.office))} is yours in ${yearLabel(Number(c.year))}, as he had always intended`, cost, him);
        } },
      { label: `Say in public that he was good to you.`, hint: (_s, c) => `Dignitas +4; ${THREE_NAME[W(c)]} +10; Caesar −8${c.office ? '; the promise is void' : ''}`, last: true,
        effect: (s, c) => fx.join('You say it at dinner, before nine people. Eight of them look at the ninth', fx.dignitas(s, 4), like(s, W(c), 10, 'You spoke well of me when I had fallen'), like(s, 'octavian', -8, 'You spoke well of a man I had broken')) },
    ],
  },
  tres_fasces: {
    id: 'tres_fasces', image: '🪑', title: () => 'Consul from September',
    valid: (s) => !player(s).exiled && player(s).currentOffice !== 'consul',
    text: (s, c) => `The consuls have been asked to lay down their office, and have found that they wished to. You are consul, by the gift of ${THREE_NAME[W(c)]}, with twelve lictors and a colleague you have never met. The year will not carry your name, and in November two others are to have their turn. ${hasHeld(player(s), 'consul') ? 'You have done this before, when it took longer.' : 'But your house will have its consular mask, and a mask does not say for how many weeks.'}`,
    options: [
      { label: 'Hold it for the two months.', hint: () => 'You have been consul: dignitas +60, influence +10', effect: (s) => fx.join('You preside over the Senate five times, and it agrees with letters that have come from elsewhere', suffect(s), fx.dignitas(s, 60), fx.influence(s, 10)) },
      { label: 'Lay it down after a week, so that he can oblige another friend.', hint: (_s, c) => `You have been consul: dignitas +45; ${THREE_NAME[W(c)]} +12`, effect: (s, c) => fx.join('You have the lictors for seven days. The colleague you have never met sends a note to say that he is sorry to have missed you', suffect(s), fx.dignitas(s, 45), like(s, W(c), 12, 'You laid down the consulship when I needed it')) },
    ],
  },
};
Object.assign(EVENTS, EV);
function suffect(s: GameState): string {
  const pc = player(s);
  pc.offices.push({ office: 'consul', year: s.year });
  pc.senator = true;
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(pc)} was suffect consul.`);
  return '';
}

ACTIONS.push({
  id: 'tres_ask', name: 'Ask One of the Three for an Office', category: 'politics',
  desc: 'Nobody votes. Antony, Lepidus and the young Caesar write the lists of magistrates between them, years ahead, and what one has promised another may forget. Each has his price, and to ask one of them is noticed by the others. The money is paid only if he says yes.',
  nameNow: (s) => (WHO.filter((k) => holdsHisThird(s, k)).length > 2 ? 'Ask One of the Three for an Office' : holdsHisThird(s, 'antony') ? 'Ask Antony or Caesar for an Office' : 'Ask Caesar for an Office'),
  visible: (s) => threeHold(s) && !player(s).exiled && s.princepsId !== s.playerId,
  blocked: (s) => (s.sflags.tresFrom ? `You have ${THREE_NAME[s.sflags.tresFrom as Who]}'s promise already.` : may(s).length ? null : 'You are not of an age or a standing to be given any office yet.'),
  odds: (s, arg) => { const a = parse(arg); return a ? threeOdds(s, a[0], a[1]) : undefined; },
  gain: (s) => `He promises you the office for a year to come. When the year comes there is a chance of ${pct(TAKEN_BACK)} that it goes to another man first and you wait a year. The others ${JEALOUS < 0 ? '−' : '+'}${Math.abs(JEALOUS)}${s.year < -36 ? '. If the man who promised falls, his promise falls with him' : ''}`,
  arg: {
    kind: 'route', label: 'Whom do you ask, and for what?',
    options: (s) => WHO.filter((k) => holdsHisThird(s, k)).flatMap((k) => may(s).map((o) => ({
      value: `${k}:${o}`,
      label: `${THREE_NAME[k]}: the ${officeship(o)} for ${yearLabel(askYear(s, o))}, ${pct(threeOdds(s, k, o))}`,
      detail: `${TERMS[k].word}. Influence −${TERMS[k].favour}; −${fmtMoney(askSilver(k, o))} denarii if he agrees.`,
      disabled: s.player.influence < TERMS[k].favour ? `You need ${TERMS[k].favour} influence` : s.player.money < askSilver(k, o) ? `You need ${fmtMoney(askSilver(k, o))} denarii` : undefined,
    }))),
  },
  run: (s, arg) => {
    const a = parse(arg);
    if (!a || !holdsHisThird(s, a[0])) return 'He has nothing to give.';
    const [k, o] = a, p = threeOdds(s, k, o), year = askYear(s, o);
    const spent = [fx.influence(s, -TERMS[k].favour), ...WHO.filter((x) => x !== k && holdsHisThird(s, x)).map((x) => like(s, x, JEALOUS, `You went to ${THREE_NAME[k]} for an office`))];
    if (!chance(s, p)) return fx.join(`${THREE_NAME[k]} is sorry. The ${officeship(o)} is given away for some years to come, and he shows you the list, with his thumb over a part of it`, ...spent);
    s.sflags.tresFrom = k; s.sflags.tresOffice = o; s.flags.tresYear = year;
    return fx.join(`${THREE_NAME[k]} writes your name against ${yearLabel(year)}. You are to have the ${officeship(o)}`, fx.money(s, -askSilver(k, o)), ...spent);
  },
});
