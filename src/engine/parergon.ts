// Side projects (R898). He chooses one thing to do beside everything else: a book, a question, work for a man he knows, a thing
// to make. He sits down to it when he has an hour (one action of the month, twice a month at most, or "always"); twice on the
// way something happens that he must decide; and when it is finished he says what becomes of it. How good it is stands on the
// page the whole time, and so do the odds of the last day. Each leaves him something for life. One of each in a life.
import { SIDE, SIDES, type Side, type SideEdge, type SidePick } from '../data/parerga';
import { COURSES } from '../data/schools';
import { CALLINGS } from '../data/trades';
import { ACTIONS } from './actions';
import { addBond } from './bonds';
import { isFreedman } from './libertusState';
import { isCaptive } from './captiveState';
import { lineOf } from './casusState';
import { studied } from './education';
import * as fx from './effects';
import { EVENTS } from './events';
import { lot } from './origoState';
import { sideOf, sidesDone, type SideWork } from './parergonState';
import { inRomeNow } from './presence';
import { clamp } from './rng';
import { give, told, type Gain, type Pick } from './scenae';
import type { GameState, Person } from './types';
import { addOpinion, age, fmtMoney, log, player, shortName, STAT_NAMES, yearLabel } from './util';

export { sideOf, sidesDone } from './parergonState';
/** What one better turn is worth at the end, and a course that helps; sittings in a month; months between two requests. */
export const STEP = 0.05, LEARNT = 0.05, SITTINGS = 2, ASK_GAP = 48;
const now = (s: GameState): number => s.stats.monthsPlayed;
const pct = (x: number): string => `${Math.round(x * 100)}%`;
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const both = (l: string[]): string => l.filter(Boolean).map(cap).join('. ');
const days = (n: number): string => { const x = Math.round(n * 10) / 10; return x === 1 ? 'one day\'s work' : `${x} days' work`; };

// ————— what is open to him —————
const land = (s: GameState): boolean => s.player.properties.some((p) => ['farm', 'latifundium', 'vineyard', 'olive'].includes(p.type));
const warred = (s: GameState): boolean => !!s.player.soldier || !!s.player.command || !!(s.player.decorations ?? []).length || !!s.player.deeds || player(s).stats.martial >= 12;
const ASKS: Record<NonNullable<Side['ask']>, (s: GameState) => boolean> = {
  war: warred, land, law: (s) => studied(s, 'law'), votes: (s) => s.era !== 'principate', born: (s) => !isFreedman(s),
};
/** Work for somebody, and what grows or eats, is done in Rome by a free man; a book can be written in a tent. */
const here = (s: GameState, x: Side): boolean => (x.group !== 'serve' && x.group !== 'make') || x.id === 'body' || (s.player.inRome && !s.player.soldier && !player(s).exiled);
export const sideOpen = (s: GameState, x: Side): boolean => age(s, player(s)) >= x.from && (!x.ask || ASKS[x.ask](s)) && here(s, x) && !sidesDone(s).some((d) => d.id === x.id) && (x.group !== 'serve' || !!patronFor(s, x));
/** Whose letters, accounts, books: a senator in Rome who does not dislike him; the same one all year. */
export function patronFor(s: GameState, x: Side): Person | undefined {
  const l = Object.values(s.people).filter((p) => p.alive && p.senator && p.gender === 'm' && p.id !== s.playerId && p.familyId !== s.playerFamilyId && p.opinion >= -10 && age(s, p) >= 35 && !p.exiled && inRomeNow(s, p));
  return l.sort((a, b) => lot(s.seed + s.year, `${x.id}${a.id}`) - lot(s.seed + s.year, `${x.id}${b.id}`))[0];
}
export const boss = (s: GameState, w: SideWork | undefined = sideOf(s)): Person | undefined => (w?.who ? s.people[w.who] : undefined);
/** "writing a book on farming", "at work on letters in another man's name for Q. Fabius" */
export function sideName(s: GameState, w: SideWork): string { const x = SIDE[w.id], p = boss(s, w); return `${x.doing}${p ? `, for ${shortName(p)}` : ''}`; }

// ————— how it stands —————
const helps = (s: GameState, x: Side): string[] => (x.helps ?? []).filter((c) => studied(s, c));
/** What one sitting does of it. */
export const perSitting = (s: GameState, x: Side): number => clamp(1 + Math.max(0, player(s).stats[x.k] - 8) * 0.05 + helps(s, x).length * 0.25, 1, 2);
export const endOdds = (s: GameState, w: SideWork): number => { const x = SIDE[w.id]; return clamp(fx.checkChance(s, x.k, x.d) + helps(s, x).length * LEARNT + w.q * STEP, 0.05, 0.95); };
export const howGood = (q: number): string => (q >= 7 ? 'as good as you can make it' : q >= 4 ? 'good' : q >= 1 ? 'sound' : q >= -1 ? 'rough' : 'poor');
export const ready = (w: SideWork): boolean => w.done >= SIDE[w.id].need;
const list = (a: string[]): string => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const GAIN: [keyof Gain, string][] = [['dignitas', 'dignitas'], ['popularity', 'popularity'], ['influence', 'influence'], ['clients', 'clients']];
export const gainSaid = (g: Gain | undefined, by = 1): string => GAIN.filter(([k]) => g?.[k]).map(([k, w]) => `${w} +${Math.round((g![k] as number) * by)}`).join(', ');
/** What it leaves him for good, in figures. */
export function edgeSaid(e: SideEdge, by = 1): string {
  const p = (n: number | undefined, w: string) => (n ? `${w} +${pct(n * by)}` : '');
  return [p(e.trial, 'trials'), p(e.speech, 'speeches'), p(e.battle, 'battles'), p(e.trade, 'ventures'), p(e.land, 'income from land'), e.build ? `building ${pct(e.build * by)} cheaper` : '', e.ill ? `you fall ill ${pct(1 - e.ill)} less often` : '', e.vote ? `+${Math.round(e.vote * by * 10) / 10} strength in elections` : '',
    e.month ? `${Math.round(e.month * by)} denarii a month` : '', e.year ? `every January ${gainSaid(e.year)}` : '', e.pay ? `pay +${pct(e.pay.n * by)} as ${list(e.pay.of.map((c) => CALLINGS[c]?.name.toLowerCase()).filter(Boolean)).replace(/ and /, ' or ')}` : ''].filter(Boolean).join(', ');
}

// ————— beginning —————
const stopWhy = (s: GameState): string | null => (isCaptive(s) ? 'You are a prisoner.' : null);
function begin(s: GameState, id: string | undefined): string {
  const x = SIDE[id ?? '']; if (!x || sideOf(s) || !sideOpen(s, x)) return 'There is nothing of that kind to begin now.';
  const p = x.group === 'serve' ? patronFor(s, x) : undefined, paid = x.cost ? fx.money(s, -x.cost) : '';
  s.player.side = { id: x.id, ...(p ? { who: p.id } : {}), since: now(s), done: 0, q: 0, beat: 0 };
  log(s, `You begin on ${sideName(s, s.player.side)}.`, 'event');
  return both([`You have begun on ${sideName(s, s.player.side)}`, paid, `It wants about ${days(x.need)}, and there are no more than ${SITTINGS} sittings in a month`]) + '.';
}
const KIND: Record<Side['group'], string> = { write: 'A book', seek: 'A question', serve: 'For somebody', make: 'By hand' };
const offer = (s: GameState, x: Side) => {
  const p = x.group === 'serve' ? patronFor(s, x) : undefined, did = helps(s, x), odds = clamp(fx.checkChance(s, x.k, x.d) + did.length * LEARNT, 0.05, 0.95);
  const best = (x.helps ?? []).find((c) => !studied(s, c));
  return { value: x.id, label: `${p ? `For ${shortName(p)}` : KIND[x.group]} — ${x.name}`,
    detail: `${x.desc} ${Math.ceil(x.need / perSitting(s, x) / SITTINGS)} months${x.cost ? `, ${fmtMoney(x.cost)} denarii` : ''}. ${STAT_NAMES[x.k]}, ${pct(odds)}${did.length ? ` with ${list(did.map((c) => COURSES[c].name))}` : best ? ` (${COURSES[best].name} would add ${pct(LEARNT)})` : ''}. For good: ${edgeSaid(x.edge)}.`,
    ...(x.cost && s.player.money < x.cost ? { disabled: `You need ${fmtMoney(x.cost)} denarii.` } : {}) };
};
ACTIONS.push({
  id: 'side_begin', name: 'Begin a Side Project', category: 'self', desc: 'Something of your own beside everything else, for some months: write a book, find something out, work for a man you know, make something. Each leaves you an advantage for life.',
  visible: (s) => !sideOf(s) && age(s, player(s)) >= 12, blocked: (s) => stopWhy(s) ?? (SIDES.some((x) => sideOpen(s, x)) ? null : 'There is nothing of that kind left for you to do now.'),
  arg: { kind: 'route', label: 'What will it be?', options: (s) => SIDES.filter((x) => sideOpen(s, x)).map((x) => offer(s, x)) },
  run: begin,
});
/** He lets it go. What he had done is lost, and the man he was doing it for remembers it. */
export function dropSide(s: GameState): string {
  const w = sideOf(s); if (!w) return ''; const p = boss(s, w), name = sideName(s, w);
  delete s.player.side; s.pending = s.pending.filter((e) => !/^par_/.test(e.eventId)); if (p?.alive) addOpinion(p, -6, 'You left his work half done');
  return `You give up ${name}.${p?.alive ? ` ${shortName(p)}'s opinion of you −6.` : ''}`;
}

// ————— sitting down to it —————
const SAT: Record<Side['group'], string[]> = {
  write: ['You cross out more than you keep, and what you keep is good', 'It goes by itself today. You are late for dinner', 'One page. It has taken until dark', 'You read the first part over, and find that you meant something else'],
  seek: ['You have one answer more, and two new questions', 'Nothing comes of it today, and that is worth writing down too', 'It fits. You do it again, because you do not trust it, and it still fits', 'You fill two tablets, and borrow a third'],
  serve: ['It gets done, and nobody sees how', 'He puts his head round the door, and goes away again quietly', 'You find a better way to do it than the one you were shown', 'There is a good deal of it, and by evening there is less'],
  make: ['You go to bed aching, and very well pleased', 'It looks worse than it did yesterday. You are told that it always does, just here', 'You do the dull part, all of it, in one day', 'Somebody stops to look, and stays'],
};
const sat = (s: GameState): number => { const w = sideOf(s); return w?.at === now(s) ? w.n ?? 0 : 0; };
function sit(s: GameState): string {
  const w = sideOf(s); if (!w) return ''; const x = SIDE[w.id], n = perSitting(s, x);
  w.n = sat(s) + 1; w.at = now(s); w.done = Math.min(x.need, Math.round((w.done + n) * 100) / 100);
  const line = lineOf(s, `par_sat_${x.group}`, SAT[x.group]);
  const at = w.done / x.need, due = at >= 1 && w.beat >= 2 ? 'par_end' : at >= 0.66 && w.beat < 2 ? `par_${x.id}_${w.beat + 1}` : at >= 0.33 && w.beat < 1 ? `par_${x.id}_1` : '';
  if (due && !s.pending.some((e) => e.eventId === due)) s.pending.push({ eventId: due, ctx: {} });
  return `${line}. ${cap(stand(w))}.`;
}
/** "9 of 14 days' work done; so far it is good" */
export const stand = (w: SideWork): string => `${Math.floor(w.done * 10) / 10} of ${SIDE[w.id].need} days' work done; so far it is ${howGood(w.q)}`;
const WORK: Record<Side['group'], string> = { write: 'Write', seek: 'Go On With It', serve: 'Do His Work', make: 'Go On With It' };
ACTIONS.push({
  id: 'side_work', name: 'Your Side Project', category: 'self', desc: 'An hour at what you have in hand on the side.',
  nameNow: (s) => { const w = sideOf(s); return w ? `${WORK[SIDE[w.id].group]}: ${SIDE[w.id].name}` : 'Your Side Project'; },
  descNow: (s) => { const w = sideOf(s); if (!w) return 'An hour at what you have in hand on the side.'; const x = SIDE[w.id]; return `${cap(stand(w))}. One sitting does ${days(perSitting(s, x))}, ${SITTINGS} at most in a month. As it stands, ${pct(endOdds(s, w))} that it succeeds when it is finished.`; },
  visible: (s) => !!sideOf(s), blocked: (s) => { const w = sideOf(s); return stopWhy(s) ?? (!w ? 'You have nothing in hand.' : !here(s, SIDE[w.id]) ? 'It waits until you are home in Rome.' : s.pending.some((e) => e.eventId.startsWith('par_')) ? 'Something about it waits for your answer.' : sat(s) >= SITTINGS ? 'You have done what can be done on it this month.' : null); },
  run: (s) => sit(s),
});

// ————— its two turning points —————
function pickOf(s: GameState, o: SidePick): Pick {
  const say = (q = 0, w = 0) => [q ? `success at the end ${q > 0 ? '+' : '−'}${Math.round(Math.abs(q) * STEP * 100)}%` : '', w ? `${days(Math.abs(w))} ${w > 0 ? 'less' : 'more'} to do` : ''].filter(Boolean).join(', ');
  return { say: o.say, then: o.then, g: o.g, also: say(o.q, o.w) || (o.g ? undefined : 'the work stays as it is'),
    ...(o.k ? { p: clamp(fx.checkChance(s, o.k, o.d ?? 8), 0.1, 0.95), bad: o.bad, bg: o.bg, alsoBad: say(o.bq, o.bw) || (o.bg ? undefined : 'the work stays as it is') } : {}) };
}
for (const x of SIDES) for (const i of [0, 1] as const) {
  const scene = (s: GameState) => { const p = boss(s); return x.scenes(p ? shortName(p) : 'the senator')[i]; };
  EVENTS[`par_${x.id}_${i + 1}`] = told({ id: `par_${x.id}_${i + 1}`, image: x.scenes('')[i].image, title: (s) => scene(s).title, valid: (s) => sideOf(s)?.id === x.id && sideOf(s)!.beat === i }, {
    acts: 1, most: 3, beat: (s) => ({ text: scene(s).text, opts: x.scenes('')[i].opts.map((o) => pickOf(s, o)) }),
    then: (s, _c, n, _x, out, ok) => {
      const w = sideOf(s), o = x.scenes('')[i].opts[n]; if (!w) return out;
      const q = ok ? o.q ?? 0 : o.bq ?? 0, more = ok ? o.w ?? 0 : o.bw ?? 0;
      w.q += q; w.beat = i + 1; w.done = clamp(w.done + more, 0, x.need);
      const a = [q ? `The work is ${q > 0 ? 'better' : 'worse'} for it, and so far it is ${howGood(w.q)}` : '', more ? `${cap(days(Math.abs(more)))} ${more > 0 ? 'less' : 'more'} to do` : ''].filter(Boolean);
      return a.length ? `${out}${/\n\n/.test(out) ? ' ' : '\n\n'}${a.join('. ')}.` : out;
    },
  });
}

// ————— the last day —————
/** To whom a book is given, or a thing that he has made: the best friend he has in the Senate. */
const friendOf = (s: GameState): Person | undefined => Object.values(s.people).filter((p) => p.alive && p.senator && p.id !== s.playerId && p.familyId !== s.playerFamilyId && p.opinion >= 0 && !p.exiled).sort((a, b) => b.opinion + b.dignitas / 4 - a.opinion - a.dignitas / 4 || (a.id < b.id ? -1 : 1))[0];
const young = (s: GameState): Person[] => Object.values(s.people).filter((c) => (c.fatherId === s.playerId || c.motherId === s.playerId) && c.alive && age(s, c) >= 5 && age(s, c) < 20);
interface Last extends Pick { /** how much of its worth he keeps */ x: number; after?: (s: GameState, ok: boolean) => string }
function lasts(s: GameState): Last[] {
  const w = sideOf(s); if (!w) return []; const x = SIDE[w.id], p = endOdds(s, w), f = friendOf(s), b = boss(s, w), e = edgeSaid(x.edge);
  const half = (g: Gain | undefined): Gain => Object.fromEntries(Object.entries(g ?? {}).map(([k, n]) => [k, Math.max(1, Math.round((n as number) / 2))]));
  const worth = (n: number): number => Math.round((n * (1 + clamp(w.q, -4, 10) * 0.06)) / 10) * 10;
  const to = (g: Gain, op: number, then: string): Last[] => (f ? [{ say: `Give it to ${shortName(f)}.`, then, g, also: `${shortName(f)}'s opinion of you +${op}`, x: 1, after: () => { addOpinion(f, op, 'What you gave him, and had made yourself'); return `${shortName(f)}'s opinion of you +${op}`; } }] : []);
  if (x.group === 'write') return [
    { say: 'Let the whole city read it.', then: x.won, p, g: x.fame, bad: x.lost, bg: { dignitas: -1 }, x: 1 },
    ...(f ? [{ ...to(half(x.fame), 12, `His name is on the first page, before yours. ${shortName(f)} has it read to everybody who dines with him`)[0], say: `Put ${shortName(f)}'s name at the head of it.` }] : []),
    { say: 'Keep it in the house.', then: `It is for those who come after${young(s).length ? '. Somebody small has already drawn a horse in it' : ''}`, also: `your ${STAT_NAMES[x.k]} +1${young(s).length ? `, and +1 for each of your children under twenty` : ''}`, x: 1,
      after: () => { for (const c of young(s)) c.stats[x.k] = Math.min(20, c.stats[x.k] + 1); return fx.improve(s, x.k); } },
  ];
  if (x.group === 'seek') return [
    { say: 'Tell everybody what you have found.', then: x.won, p, g: x.fame, bad: x.lost, bg: { dignitas: -1 }, x: 1 },
    { say: 'Sell it to the man who can use it.', then: 'He counts it out to you, and asks you not to do any more of it for anybody else', g: { money: worth(x.pay) }, x: 1 },
    { say: 'Tell nobody, and use it.', then: 'There is one man in Rome who knows it, and he says nothing', also: `what it gives you for good is half as much again: ${edgeSaid(x.edge, 1.5)}`, x: 1.5 },
  ];
  if (x.group === 'serve') { const n = b ? shortName(b) : 'him', like = (op: number, bad: number) => (_s: GameState, ok: boolean) => { const d = ok ? op : bad; if (b?.alive) { addOpinion(b, d, 'The work that you did for him'); return `${n}'s opinion of you ${d < 0 ? '−' : '+'}${Math.abs(d)}`; } return ''; };
    return [
      { say: 'Take your pay.', then: x.won, p, g: { money: worth(x.pay) }, also: `${n}'s opinion of you +6`, bad: x.lost, bg: { money: Math.round(worth(x.pay) * 0.4 / 10) * 10 }, alsoBad: `${n}'s opinion of you −3`, x: 1, after: like(6, -3) },
      { say: 'Take no money for it. Let him owe you.', then: x.won, p, also: `${n} owes you a service, and his opinion of you +12`, bad: x.lost, alsoBad: `${n}'s opinion of you +2`, x: 1, after: (t, ok) => { const o = like(12, 2)(t, ok); if (ok && b?.alive) { addBond(t, 'beneficium', b.id, `${SIDE[w.id].doing.replace(/^another man's|^letters in another man's name/, (m) => (m.startsWith('letters') ? 'the letters you wrote for him' : 'his'))}`); return `${o}. He owes you a service`; } return o; } },
      { say: 'Ask him to bring you into his company.', then: x.won, p, g: { influence: 8, clients: 1 }, also: `${n}'s opinion of you +4`, bad: x.lost, bg: { influence: 2 }, x: 1, after: like(4, 0) },
    ];
  }
  const sale = x.pay ? [{ say: 'Sell it while it is talked of.', then: 'It goes out of the gate, and you find that you have walked after it as far as the corner', g: { money: worth(x.pay) }, also: `you keep nothing of what it would have given you (${e})`, x: 0 }] : [{ say: 'Say nothing about it. You know.', then: 'You carry the wine up yourself now, two jars at a time, when nobody is about', g: { health: 4, stress: -4 }, also: 'your Martial +1', x: 1, after: () => fx.improve(s, 'martial') }];
  return [{ say: x.id === 'body' ? 'Wrestle at the next games.' : 'Show it, and keep it.', then: x.won, p, g: x.fame, bad: x.lost, bg: { dignitas: -1 }, x: 1 }, ...sale, ...(x.pay ? to({ dignitas: 3, influence: 3 }, 15, `He did not know what to say. He has gone home with it himself, on foot`).map((l) => ({ ...l, also: `${l.also}; you keep nothing of what it would have given you`, x: 0 })) : [])];
}
EVENTS.par_end = told({ id: 'par_end', image: '📜', title: (s) => { const w = sideOf(s); return w ? `Finished: ${SIDE[w.id].name}` : 'It Is Finished'; }, valid: (s) => !!sideOf(s) && ready(sideOf(s)!) }, {
  acts: 1, most: 3, beat: (s) => {
    const w = sideOf(s); if (!w) return undefined; const x = SIDE[w.id], m = Math.max(1, now(s) - w.since);
    return { text: `It has taken you ${m === 1 ? 'a month' : `${m} months`}, and there is nothing more to do to it. It is ${howGood(w.q)}. For good, it leaves you this: ${edgeSaid(x.edge)}. What becomes of it now?`, opts: lasts(s) };
  },
  then: (s, _c, i, l, out, ok) => {
    const w = sideOf(s), last = l as Last; if (!w) return out; const x = SIDE[w.id], more = last.after?.(s, ok) ?? '';
    (s.player.sideDone ??= []).push({ id: w.id, year: s.year, ok, x: last.x, ...(w.who ? { who: w.who } : {}) });
    const doing = sideName(s, w); delete s.player.side; s.flags.par_last = now(s);
    log(s, `You have finished ${doing}.`, 'good'); void i;
    if (x.group === 'write' && ok && last.p !== undefined) s.player.houseHistory.push(`${yearLabel(s.year)}: ${player(s).praenomen} ${player(s).nomen} wrote ${doing}, and it was read.`);
    const a = [more, last.x ? `For good: ${edgeSaid(x.edge, last.x)}` : ''].filter(Boolean).map(cap);
    return a.length ? `${out}${/\n\n/.test(out) ? ' ' : '\n\n'}${a.join('. ')}.` : out;
  },
});

// ————— a man asks him —————
const ASKED: Record<string, string> = {
  letters: 'He has sat down to answer forty letters, he says, and has answered one, and it was to say no. He has heard that you can write.', accounts: 'He takes you into a back room, and lifts the lid off a fish basket. It is full of accounts. He has never shown it to anybody, he says.',
  books: 'He shows you a room full of books. He shows you quite a large mouse. He would be so grateful, he says, and waves at all of it.', runaway: 'He shuts the door himself before he begins. It is about a partner of his, and a strongbox, and it must not be talked about.',
  canvass: 'He is standing for office. He has a white toga, and a list, and a smile, and he has no idea at all what one does next.', hisson: 'He has a son of twelve. There is a crash from somewhere at the back as he says it. He pretends that he has not heard.',
};
EVENTS.par_ask = {
  id: 'par_ask', image: '🤝', title: (_s, c) => `${SIDE[String(c.id)]?.name ?? 'Work'}?`,
  text: (s, c) => `${s.people[String(c.who)] ? shortName(s.people[String(c.who)]) : 'A senator'} has asked you to come and see him. ${ASKED[String(c.id)] ?? ''}`,
  valid: (s, c) => !sideOf(s) && !!SIDE[String(c.id)] && !!s.people[String(c.who)]?.alive && here(s, SIDE[String(c.id)]),
  options: [
    { label: 'Say that you will do it.', hint: (s, c) => { const x = SIDE[String(c.id)]; return x ? `A side project of about ${Math.ceil(x.need / perSitting(s, x) / SITTINGS)} months: about ${fmtMoney(x.pay)} denarii, or a service owed. For good: ${edgeSaid(x.edge)}` : 'A side project of some 5 months'; },
      effect: (s, c) => { s.player.side = { id: String(c.id), who: String(c.who), since: now(s), done: 0, q: 0, beat: 0 }; return 'He shakes your hand with both of his. You can sit down to it under Actions, twice a month'; } },
    { label: 'Ask for half of the money now.', hint: (s, c) => { const x = SIDE[String(c.id)]; return `${pct(fx.checkChance(s, 'intrigue', 9))}: +${fmtMoney((x?.pay ?? 600) / 2)} denarii, and the work is yours; otherwise he finds somebody else`; },
      effect: (s, c) => { if (!fx.roll(s, fx.checkChance(s, 'intrigue', 9))) return 'He says that he will think about it. By the evening he has thought of your neighbour'; const x = SIDE[String(c.id)]; s.player.side = { id: x.id, who: String(c.who), since: now(s), done: 0, q: 0, beat: 0 }; return fx.join('He laughs, and sends for his purse', fx.money(s, x.pay / 2)); } },
    { label: 'Say that you have no time.', hint: () => 'His opinion of you −2', effect: (s, c) => { const p = s.people[String(c.who)]; if (p) addOpinion(p, -2); return 'He quite understands, he says. He is looking at the next name on his list. His opinion of you −2'; } },
  ],
};
/** What his finished work brings each January, and now and then a man who has work for him. */
export function parergonMonthly(s: GameState): void {
  if (s.gameOver || !player(s)?.alive) return;
  if (s.month === 0) for (const d of sidesDone(s)) { const y = SIDE[d.id]?.edge.year; if (y && d.x) { const g = give(s, y); if (g.length) log(s, `${SIDE[d.id].name}: ${g.join(', ')}.`, 'info'); } }
  const w = sideOf(s);
  // the man he worked for is dead: his heirs have no use for it
  if (w?.who && !s.people[w.who]?.alive) { const name = sideName(s, w); delete s.player.side; s.pending = s.pending.filter((e) => !/^par_/.test(e.eventId)); log(s, `There is nobody now to do it for: you lay down ${name}.`, 'info'); return; }
  // what has come to its turning point, or is finished, and is not before him already (an old save, a window that was dropped)
  if (w) { const at = w.done / SIDE[w.id].need, due = at >= 1 && w.beat >= 2 ? 'par_end' : at >= 0.66 && w.beat < 2 ? `par_${w.id}_${w.beat + 1}` : ''; if (due && here(s, SIDE[w.id]) && !s.pending.some((e) => e.eventId.startsWith('par_'))) s.pending.push({ eventId: due, ctx: {} }); return; }
  if (s.pending.length || age(s, player(s)) < 16 || !s.player.inRome || s.player.soldier || player(s).exiled || isCaptive(s)) return;
  s.flags.par_last ??= now(s); if (now(s) - s.flags.par_last < ASK_GAP || lot(s.seed, `par_ask${now(s)}`) % 25) return;
  const x = SIDES.filter((z) => z.group === 'serve' && sideOpen(s, z)).sort((a, b) => lot(s.seed + s.year, a.id) - lot(s.seed + s.year, b.id))[0], p = x && patronFor(s, x);
  if (x && p) { s.flags.par_last = now(s); s.pending.push({ eventId: 'par_ask', ctx: { id: x.id, who: p.id } }); }
}
