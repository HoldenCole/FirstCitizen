// Conversations (R537e). To pay a call, to walk at a great man's side or to give a dinner used to be one line of result.
// Now he says something that belongs to him and to this month, you choose what to answer, he answers back, asks something
// of his own, and has the last word: one window that goes on (EventDef.goesOn). What you promised, refused, kept quiet or
// laughed at is kept, one matter for each man, and he speaks of it when he sees you next. The words are in data/voices.ts
// (the best-known men) and data/talk.ts (everybody else). Nothing here is rolled; every answer shows what it does.
import { courtFoe } from './visitState';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { OFFICES } from '../data/offices';
import { ASKS, ASKS_AGE, MATTERS, TABLE, TOPICS, type Ask, type Facts, type Manner, type TableGain, type TableNames, type TableScene, type Tone } from '../data/talk';
import { voiceKey, voiceScenes, type Grant, type VoiceScene } from '../data/voices';
import { dayYear } from './cotidieState';
import { newlyCrowned } from './timeline';
import { newFirst, tell, tellIndex, untold } from './told';
import { MATTERS_MORE } from '../data/talkMatters';
import { REMARKS } from '../data/toldTexts';
import { natureOf, tellingDeed, type Nature } from './natura';
import { bonded } from './bonds';
import { wifeOf } from './wife';
import { hasAtrium, hasFreedmen, hasSteward } from './house';
import { SERVANT_NAMES, servant } from './householdState';
import { addOpinion, addRelation, age, fmtMoney, gentes, player, shortName, yearsBetween, WED_AGE } from './util';
import * as fx from './effects';
import { natureHint, stanceOfTone, type TraitMark } from './nature';
import { againstOdds, comeAfter } from './echo';
import { dealMagnus, dueBeat, magnusAnswers, magnusOpen, magnusPlayed, nextWay, talkCtx } from './magnus';
import { magnusOf, maySay, remark } from './magnusState';
import { comes, dueStage, ownOf, played, resOf, stageOf, wasOf } from './res';

type Ctx = Record<string, string | number>;
type Give = Grant | 'pay' | 'speak' | 'youth' | 'sell' | 'claim' | 'sorry';
interface Answer { you: string; he: string; op: number; give?: Give; tone?: Tone }

// ——— his manner, and the tones he likes ———
const MANNER: Record<Nature, Manner> = { hot: 'blunt', bold: 'blunt', driven: 'blunt', sly: 'smooth', greedy: 'smooth', cool: 'smooth', warm: 'kind', easy: 'kind', timid: 'kind', upright: 'grave', proud: 'grave', learned: 'grave' };
export const manner = (p: Person): Manner => MANNER[natureOf(p)];
/** The same, for a man of one of the eight sorts (data/magni.ts), whose manner goes with it. */
const mannerOf = (s: GameState, p: Person): Manner => magnusOf(s, p.id)?.manner ?? manner(p);
const LIKES: Record<Nature, [likes: Tone[], dislikes: Tone[]]> = {
  hot: [['frank', 'bold'], ['sly']], sly: [['sly', 'wry'], ['bold']], greedy: [['sly'], ['firm']], driven: [['bold', 'sly'], ['firm']],
  upright: [['frank', 'firm'], ['sly']], warm: [['kind'], ['sly', 'firm']], cool: [['firm', 'wry'], ['kind']], timid: [['kind'], ['bold']],
  bold: [['bold', 'frank'], ['sly']], learned: [['wry', 'frank'], ['bold']], proud: [['kind', 'firm'], ['wry']], easy: [['wry', 'kind'], ['bold']],
};
/** What the tone of an answer is worth with him. */
export function toneWorth(p: Person, t: Tone): number {
  const [likes, dislikes] = LIKES[natureOf(p)];
  return likes.includes(t) ? 3 : dislikes.includes(t) ? -2 : 1;
}

// ——— the matter he keeps ———
interface Matter { key: string; at: number; sum: number }
const MATTERS_KEPT = 12;
const matterKey = (pid: string) => `talk_${pid}`;
export function matterOf(s: GameState, pid: string): Matter | undefined {
  const raw = s.sflags[matterKey(pid)];
  if (!raw) return undefined;
  const [key, at, sum] = raw.split('|');
  return MATTERS[key] ? { key, at: Number(at), sum: Number(sum) } : undefined;
}
/** The ways of saying it that nobody has used to him yet (R728): each speech is one man's in one life. */
const waysOf = (key: string): (typeof MATTERS)[string][] => [MATTERS[key], ...(MATTERS_MORE[key] ?? [])];
const waysLeft = (s: GameState, key: string): number[] => untold(s, `mat_${key}`, waysOf(key).map((_w, i) => i));
const wayOf = (c: Ctx): (typeof MATTERS)[string] => waysOf(String(c.key))[Number(c.way ?? 0)] ?? MATTERS[String(c.key)];
function setMatter(s: GameState, p: Person, key: string): void {
  s.sflags[matterKey(p.id)] = `${key}|${s.stats.monthsPlayed}|${loanSum(p)}`;
  const kept = Object.keys(s.sflags).filter((k) => k.startsWith('talk_'));
  const at = (k: string) => (s.people[k.slice(5)]?.alive ? Number(s.sflags[k].split('|')[1]) : -1);
  for (const k of kept.sort((a, b) => at(a) - at(b)).slice(0, Math.max(0, kept.length - MATTERS_KEPT))) delete s.sflags[k];
}
const loanSum = (p: Person): number => (p.senator ? 1_000 : 300);

// ——— what is true today ———
const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const KIN: [(p: Person, me: Person) => boolean, string][] = [
  [(q, m) => q.fatherId === m.id && q.gender === 'm', 'son'], [(q, m) => q.fatherId === m.id, 'daughter'], [(q, m) => q.id === m.spouseId || q.spouseId === m.id, 'wife'],
  [(q, m) => q.id === m.fatherId, 'father'], [(q, m) => q.id === m.motherId, 'mother'],
];
const ago = (s: GameState, y: number): string => { const n = yearsBetween(y, s.year); return n <= 0 ? 'this year' : n === 1 ? 'last year' : `${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? n} years ago`; };
/** A deed as he would say it to you: "You spoke for his son" is "You spoke for my son". Only when it can be turned cleanly. */
function toMe(r: string): string {
  if (!/^You /.test(r) || /\b(he|they|their|them|she|her|house|himself)\b/i.test(r)) return '';
  return `${r.replace(/\bhis\b/g, 'my').replace(/\bhim\b/g, 'me').replace(/[.\s]+$/, '')}.`;
}
const called = (p?: Person): string => (p ? (p.gender === 'f' ? p.nomen : p.praenomen) : '');

export function factsOf(s: GameState, p: Person): Facts & { deedGood?: boolean } {
  const kids = p.childrenIds.map((id) => s.people[id]).filter((c): c is Person => !!c?.alive);
  const son = kids.find((c) => c.gender === 'm' && age(s, c) >= 9 && age(s, c) <= 18);
  const daughter = kids.find((c) => c.gender === 'f' && age(s, c) >= WED_AGE && age(s, c) <= 22 && !c.spouseId && !c.betrothedTo);
  const w = p.spouseId ? s.people[p.spouseId] : undefined;
  const lost = Object.values(s.people).find((q) => !q.alive && q.deathYear === s.year && q.id !== s.playerId && KIN.some(([is]) => is(q, p)));
  const war = [...s.world.wars].sort((a, b) => b.severity - a.severity)[0];
  const h = s.senate.history[0];
  const fresh = !!h && !h.body && p.senator && player(s).senator && (s.year - h.year) * 12 + s.month - h.month <= 2 && h.votes[0] + h.votes[1] > 0;
  const deed = tellingDeed(s, p);
  const held = (o: string) => p.offices.some((x) => x.office === o) || p.currentOffice === o;
  const next = !p.senator || p.ambition < 0.35 || s.year >= 284 || held('consul') ? '' : held('praetor') ? 'consul' : 'praetor';
  const mine = player(s).currentOffice;
  const m = matterOf(s, p.id);
  return {
    he: shortName(p), his: gentes(p.nomen), mine: gentes(s.families[s.playerFamilyId].nomen),
    office: p.currentOffice && OFFICES[p.currentOffice] ? lower(OFFICES[p.currentOffice].name) : '', next,
    war: war ? `the war with ${/^(Rebel|King )/.test(war.name) && !war.name.startsWith('King') ? lower(war.name) : war.name.replace(/^(\w+) of [A-Z]\w+$/, '$1')}` : '',
    law: fresh ? h.title.split(/ — |: /)[0] : '', lawPassed: !!h?.passed, count: fresh ? `${h.votes[0]} to ${h.votes[1]}` : '',
    deed: deed ? toMe(deed.r) : '', deedYear: deed ? ago(s, deed.y) : '', deedGood: deed ? deed.v > 0 : undefined,
    son: called(son), daughter: called(daughter), wife: w?.alive && w.gender === 'f' ? shortName(w) : '',
    dead: lost ? `His ${KIN.find(([is]) => is(lost, p))![1]} ${called(lost)}` : '', to: called(lost),
    myOffice: mine && OFFICES[mine] ? lower(OFFICES[mine].name) : '', money: fmtMoney(m?.sum || loanSum(p)), age: age(s, p),
  };
}

// ——— which matter comes up ———
/** What stands between the two of you, or has just happened to one of you, comes before the talk of the day. */
const FIRST = ['mourning', 'deed_bad', 'feud', 'deed_good', 'debt', 'lost', 'my_office'];
function topicFits(s: GameState, p: Person, f: ReturnType<typeof factsOf>, i: number, follow: boolean): boolean {
  const t = TOPICS[i];
  if (!inYears(s, t)) return false;
  if (t.id === 'tn_f_acclaim' && !newlyCrowned(s, 3)) return false; // the House has just acclaimed him
  if (t.id === 'en_f_recitation' && s.month !== 3) return false; // "It is April"
  if (!!t.caesar !== (p.id === s.princepsId) || (t.follow && !follow)) return false;
  switch (t.like ?? t.id) {
    case 'deed_good': return !!f.deed && !!f.deedGood;
    case 'deed_bad': return !!f.deed && f.deedGood === false;
    case 'feud': return !follow && (s.families[p.familyId]?.relation ?? 0) <= -30;
    case 'debt': return bonded(s, p.id, 'gratia');
    case 'office': return !!f.office;
    case 'wants': return !!f.next && !f.office;
    case 'son': return !!f.son;
    case 'daughter': return !!f.daughter;
    case 'wife_first': return !follow && !!f.wife && p.opinion >= 0;
    case 'mourning': return !!f.dead;
    case 'old': return age(s, p) >= 63 && p.senator;
    case 'law': return !!f.law;
    case 'war': return !!f.war;
    case 'unrest': return s.world.plebUnrest >= 55;
    case 'grain': return s.world.grain <= 35;
    case 'my_office': return !!f.myOffice && player(s).offices.some((o) => o.office === player(s).currentOffice && yearsBetween(o.year, s.year) <= 1);
    case 'lost': { const e = s.player.lastElection; return !!e && !f.myOffice && yearsBetween(e.year, s.year) <= 1 && e.rows.findIndex((r) => r.id === s.playerId) >= e.seats; }
    default: return true;
  }
}
// kept in lists of this many, so that each stays within the bits of a number; the first holds what is personal
const PART = 18;
const PARTS = Math.ceil(TOPICS.length / PART);
/** The year whose talk it is: a Republic that has outlived Actium keeps the Republic's (engine/cotidieState.ts). */
const talkYear = (s: GameState): number => dayYear(s) ?? s.year;
/** The talk of a city that lost its army at Cannae: unsaid where that battle was won (R562). */
const OF_CANNAE = new Set(['hn_son', 'hn_volones', 'hn_cannenses', 'hn_old', 'hq_w_stone', 'ht_glove', 'h_rings', 'ht_bread']);
const inYears = (s: GameState, t: { id?: string; from?: number; to?: number }): boolean => { const y = talkYear(s); if (t.id && OF_CANNAE.has(t.id) && s.sflags.hwc_hannibal_cannae === 'won') return false; return (t.from === undefined || y >= t.from) && (t.to === undefined || y <= t.to); };
/** The talk that names no year was written for the Republic between Zama and Actium: elsewhere it waits until the age's own is used up. */
const TODAY = new Set(['war', 'law', 'unrest', 'grain', 'wants']); // but a war or a law of this month is news in any age
const atHome = (s: GameState, t: { id: string; from?: number; caesar?: 1; where?: string }): boolean => t.from !== undefined || TODAY.has(t.id) || t.caesar === 1 || t.where === 'caesar' || (talkYear(s) >= -200 && talkYear(s) <= -31);
/** Those among them that no earlier game of this player has told; none when all have been. */
const newTopics = (s: GameState, l: number[]): number[] => (s.heard ? l.filter((i) => !((s.heard![`talk${Math.floor(i / PART)}`] ?? 0) & (1 << (i % PART)))) : l);
/** The tomb, the view, the dream, the plates: each of these is one man's matter (engine/res.ts), and no other man's remark. */
const OWNED = /^a_/;
/** What he asks belongs to a matter in the same way. */
const OWNED_ASKS = new Set(['judge', 'dinner', 'slave', 'gods', 'advice']);
function chooseTopic(s: GameState, p: Person, follow: boolean, only = false): number {
  const f = factsOf(s, p), mag = magnusOf(s, p.id);
  const fits = TOPICS.map((_t, i) => i).filter((i) => !OWNED.test(TOPICS[i].id) && maySay(mag, TOPICS[i].id) && topicFits(s, p, f, i, follow));
  const fresh = Array.from({ length: PARTS }, (_, k) => untold(s, `talk${k}`, fits.filter((i) => Math.floor(i / PART) === k).map((i) => i % PART)).map((i) => i + k * PART)).flat();
  const say = (i: number): number => tellIndex(s, `talk${Math.floor(i / PART)}`, [i % PART]) < 0 ? -1 : i;
  for (const id of FIRST) {
    const i = TOPICS.findIndex((t) => t.id === id);
    if (fresh.includes(i)) return say(i);
  }
  if (only) return -1;
  const home = fresh.filter((i) => atHome(s, TOPICS[i]));
  const way = follow ? home.filter((i) => TOPICS[i].follow) : [];
  // his own affairs and the talk of the age, turn about; what any age might say when those are used up
  const own = home.filter((i) => i < PART || TOPICS[i].like), age_ = home.filter((i) => TOPICS[i].from !== undefined && !TOPICS[i].like);
  const lists = way.length ? [way] : s.stats.monthsPlayed % 2 ? [age_, own, home, fresh] : [own, age_, home, fresh];
  const list = lists.map((l) => newTopics(s, l)).find((l) => l.length) ?? lists.find((l) => l.length);
  return list ? say(list[(s.seed + s.stats.monthsPlayed * 7) % list.length]) : -1;
}
/** What he asks at the end is numbered through two lists: the old one, and from 100 on what each age asks for. */
const AGE_ASK = 100;
const askAt = (i: number): Ask => (i >= AGE_ASK ? ASKS_AGE[i - AGE_ASK] : ASKS[i]);
function chooseAsk(s: GameState, p: Person, follow: boolean): number {
  const where = p.id === s.princepsId ? 'caesar' : follow ? 'follow' : undefined;
  const f = factsOf(s, p);
  const fits = (a: Ask): boolean => {
    if (OWNED_ASKS.has(a.id) || !maySay(magnusOf(s, p.id), a.id) || a.where !== where || !inYears(s, a) || (a.warm !== undefined && p.opinion < a.warm)) return false;
    switch (a.need) {
      case 'you_senator': return player(s).senator;
      case 'child': return !!f.son;
      case 'old': return age(s, p) >= 60;
      case 'optimates': case 'moderates': case 'populares': return p.faction === a.need && s.year < -26;
      default: return true;
    }
  };
  const places = (l: Ask[], ok: (a: Ask) => boolean): number[] => l.map((a, i) => (fits(a) && ok(a) ? i : -1)).filter((i) => i >= 0);
  // what this age asks for first; then what men ask in any
  const age_ = untold(s, 'talkQ1', places(ASKS_AGE, () => true));
  if (age_.length) return AGE_ASK + tellIndex(s, 'talkQ1', age_);
  const old = untold(s, 'talkQ', places(ASKS, (a) => atHome(s, a))), any = untold(s, 'talkQ', places(ASKS, () => true));
  return old.length || any.length ? tellIndex(s, 'talkQ', old.length ? old : any) : -1;
}
/** The question that goes with his matter, if he would ask it of you. */
function ownAsk(s: GameState, p: Person, id: string | undefined): number {
  const i = id ? ASKS.findIndex((a) => a.id === id) : -1;
  return i >= 0 && inYears(s, ASKS[i]) && (ASKS[i].warm === undefined || p.opinion >= ASKS[i].warm!) && untold(s, 'talkQ', [i]).length ? tellIndex(s, 'talkQ', [i]) : -1;
}
const voiceFits = (s: GameState, p: Person): number[] => voiceScenes(p).map((v, i) => (s.year >= v.from && s.year <= v.to && (!v.when || v.when(s, p)) ? i : -1)).filter((i) => i >= 0);

/** Months before the same man has something new to say, on a visit and at his side. */
export const TALK_AGAIN = { call: 4, follow: 2 };
/** Open a conversation if he has one in him this month. */
export function openTalk(s: GameState, pid: string, kind: 'call' | 'follow'): boolean {
  const p = s.people[pid];
  if (!p?.alive || s.pending.some((e) => e.eventId === 'sermo')) return false;
  if (courtFoe(s, p)) return false; // no small talk with a man whom he is fighting in the courts (R711)
  const now = s.stats.monthsPlayed, mag = kind === 'follow' ? dealMagnus(s, p) : magnusOf(s, pid);
  const last = Number(s.sflags.talkLast?.split('|')[1] ?? -99), who = s.sflags.talkLast?.split('|')[0];
  if (last === now || (who === pid && now - last < TALK_AGAIN[kind])) return false;
  const c: Ctx = { pid, kind, turn: 1 };
  const kept = matterOf(s, pid), m = kept && waysLeft(s, kept.key).length ? kept : undefined; // said by every man who could say it: he lets it be
  const voices = newFirst(s, voiceKey(p), untold(s, voiceKey(p), voiceFits(s, p)));
  // a promise or a grudge waits for the next time when his own story has moved on (magnus.ts)
  if (m && now - m.at >= 1 && !(mag && dueBeat(s, p) > 0)) { c.src = 'm'; c.i = 0; c.key = m.key; c.way = tellIndex(s, `mat_${m.key}`, waysLeft(s, m.key)); }
  else if (voices.length) { c.src = 'v'; c.i = tellIndex(s, voiceKey(p), voices); }
  else if (mag && !ownOf(s, pid)?.stage) {
    // one of the eight sorts of great man: his story, what he remembers of you, his ways; then the talk of the day
    const n = dueBeat(s, p), i = n === 0 ? -1 : chooseTopic(s, p, kind === 'follow', true);
    const way = i >= 0 || n >= 0 ? undefined : nextWay(s, p), t = i >= 0 || n >= 0 || way ? i : chooseTopic(s, p, kind === 'follow');
    if (t >= 0) { c.src = 't'; c.i = t; }
    else if (n < 0 && !way) return false;
    else { Object.assign(c, talkCtx(s, p, n >= 0 ? `s${n}` : way!.key, way?.mem)); if (n >= 0) c.kind = 'call'; }
  } else {
    // his own matter: at the first meeting, and then as the years bring it on; what has just happened to either of you goes before it
    const own = resOf(s, p), due = own && !comes(own) ? dueStage(s, own) : -1;
    const i = due === 0 ? -1 : chooseTopic(s, p, kind === 'follow', due > 0);
    if (own && due >= 0 && i < 0) { c.src = 'o'; c.key = own.res.id; c.i = due; c.did = own.did; c.kind = 'call'; }
    else if (i < 0) return false;
    else { c.src = 't'; c.i = i; }
  }
  c.ask = c.src === 'v' ? 0 : c.src === 'g' ? -1 : c.src === 'o' ? ownAsk(s, p, stageOf(String(c.key), Number(c.i))?.ask) : chooseAsk(s, p, kind === 'follow');
  s.sflags.talkLast = `${pid}|${now}`;
  s.pending.push({ eventId: 'sermo', ctx: c });
  return true;
}

/** A word in passing that is his and nobody else's: each of them once. '' when there is none left. */
function asideOf(s: GameState, pid: string): string {
  const own = ownOf(s, pid);
  if (!own?.stage) return '';
  const l = own.res.aside, left = untold(s, `res_${own.res.id}`, l.map((_x, i) => i));
  return left.length ? l[tellIndex(s, `res_${own.res.id}`, left)] : '';
}
/** After an errand for your patron he has something to say: a talk in the same window if he has one in him, else a word. */
export function talkAfter(s: GameState, pid: string, errand: () => string): string {
  const p = s.people[pid];
  const before = p?.opinion ?? 0;
  const out = errand();
  if (!p?.alive || out === '') return out;
  const queued = s.pending.length;
  if (openTalk(s, pid, 'follow')) {
    const [pe] = s.pending.splice(queued, 1);
    s.pending.unshift({ ...pe, ctx: { ...pe.ctx, out: fx.tidy(out) } });
    return out;
  }
  const mag = magnusOf(s, pid), word = mag ? remark(s, p, p.opinion >= before) : asideOf(s, pid);
  if (mag && !word) return out;
  if (word) return `${out.replace(/([^.!?"”)])$/, '$1.')} ${word}`;
  const r = REMARKS[manner(p)][p.opinion >= before ? 'good' : 'bad'];
  return `${out.replace(/([^.!?"”)])$/, '$1.')} ${tell(s, `say_${manner(p)}_${p.opinion >= before ? 'good' : 'bad'}`, r)}`;
}

// ——— the words of the scene ———
const who = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid ?? '')];
const voice = (p: Person, c: Ctx): VoiceScene | undefined => voiceScenes(p)[Number(c.i)];
function openText(s: GameState, p: Person, c: Ctx): string {
  if (c.src === 'v') return voice(p, c)?.open ?? '';
  if (c.src === 'g') return magnusOpen(s, p, c);
  if (c.src === 'o') {
    const st = stageOf(String(c.key), Number(c.i));
    const o = st?.topic ? TOPICS.find((t) => t.id === st.topic)!.open(factsOf(s, p)) : undefined;
    return o ? (st!.as && o[st!.as]) ?? o[mannerOf(s, p)] ?? o.all ?? '' : st?.open?.(wasOf(p, String(c.did ?? ''), age(s, p))) ?? '';
  }
  const f = factsOf(s, p);
  if (c.src === 'm') return wayOf(c).open(f);
  const o = TOPICS[Number(c.i)].open(f);
  return o[mannerOf(s, p)] ?? o.all ?? '';
}
function answersOf(s: GameState, c: Ctx, turn: number): Answer[] {
  const p = who(s, c);
  if (!p) return [];
  const of = (r: readonly (readonly [string, string, number, Give?])[]): Answer[] => r.map(([you, he, op, give]) => ({ you, he, op, give }));
  if (c.src === 'v') { const v = voice(p, c); return v ? of(turn === 1 ? v.one : v.two) : []; }
  if (c.src === 'g') return magnusAnswers(s, p, c);
  const f = factsOf(s, p);
  if (turn === 2) return Number(c.ask) >= 0 ? of(askAt(Number(c.ask)).ans(f)) : [];
  if (c.src === 'm') return of(wayOf(c).ans(f));
  const st = c.src === 'o' ? stageOf(String(c.key), Number(c.i)) : undefined;
  if (c.src === 'o' && !st?.topic) return of(st?.ans?.(wasOf(p, String(c.did ?? ''))) ?? []);
  return (st ? TOPICS.find((t) => t.id === st.topic)! : TOPICS[Number(c.i)]).ans(f).map(([tone, you, good, bad, give]) => {
    const op = toneWorth(p, tone);
    // a hard word taken well leaves nothing behind it, and a kindness that was not wanted leaves no promise
    const sour = give === 'mocked' || give === 'blunt';
    return { you, he: op > 0 ? good : bad, op, give: !give || (op > 0) === sour ? undefined : give, tone };
  });
}
const askText = (s: GameState, p: Person, c: Ctx): string => (c.src === 'v' ? voice(p, c)?.ask ?? '' : Number(c.ask) >= 0 ? askAt(Number(c.ask)).say(factsOf(s, p)) : '');

/** What an answer does besides his opinion, as the hint tells it. */
const GIVES: Record<Give, (f: Facts) => string> = {
  'vow:word': () => 'you give your word, and he will ask how you kept it', 'vow:coin': (f) => `you promise him ${f.money} denarii, and he will wait for them`,
  'vow:youth': () => 'you promise your time, and he will expect it', 'vow:quiet': () => 'you have a secret to keep', owe: () => 'he will feel that he owes you something',
  know: () => 'you learn something: influence +1', dig: () => 'it is spoken of: dignitas +1', calm: () => 'stress −2',
  blunt: () => 'he will come back to it', refused: () => 'he will remember that you said no', mocked: () => 'he will carry it with him',
  pay: (f) => `${f.money} denarii; your promise is kept`, speak: () => 'influence −3; your word is kept', youth: () => 'stress +3; your promise is kept',
  sell: () => 'influence +4, dignitas −2; he will know who told', claim: () => 'influence +3; he is out of your debt', sorry: () => 'dignitas −1; it is made good',
};
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0');
/** Before he has answered you do not see what he will think of it: only what you promise or spend, and the odds. The whole
 *  of it is in the option's `details`, for a reader who has asked to see it (`flags.talkShown`). */
export const talkShown = (s: GameState): boolean => !!s.flags.talkShown;
const hintOf = (s: GameState, c: Ctx, i: number): string => { const t = detailsOf(s, c, i); return talkShown(s) ? t : fx.hintLine(t.replace(/^His opinion [^;]*(; )?/, '')); };
function detailsOf(s: GameState, c: Ctx, i: number): string {
  const a = answersOf(s, c, Number(c.turn ?? 1))[i], p = who(s, c);
  const x = a && stanceOfTone(s, a.tone);
  return a && p ? `His opinion ${signed(a.op)}${a.give ? `; ${GIVES[a.give](factsOf(s, p))}` : ''}${a.give && SOUR.has(a.give) ? againstOdds(s, 'talk') : ''}${x ? `; ${natureHint(x)}` : ''}` : '';
}
/** What he takes away with him and may use: a refusal, a laugh, a secret sold. */
const SOUR = new Set<Give>(['refused', 'mocked', 'sell']);
/** The temper at work on an answer, for the mark beside it (the tone of what you say: engine/nature.ts). */
export function talkMark(s: GameState, id: string, i: number, c: Ctx): TraitMark | undefined {
  const x = id === 'sermo' ? stanceOfTone(s, answersOf(s, c, Number(c.turn ?? 1))[i]?.tone) : undefined;
  return x && { trait: x.trait, name: x.name, way: x.stress > 0 ? 'against' : 'for' };
}
function why(s: GameState, c: Ctx, i: number): string | null {
  const a = answersOf(s, c, Number(c.turn ?? 1))[i], p = who(s, c);
  if (a?.give === 'pay' && p && s.player.money < (matterOf(s, p.id)?.sum ?? 0)) return 'You have not the money.';
  if (a?.give === 'speak' && s.player.influence < 3) return 'You have not the credit for it: it takes 3 influence.';
  return null;
}
function carry(s: GameState, p: Person, a: Answer): string {
  const f = factsOf(s, p);
  const settled = () => { delete s.sflags[matterKey(p.id)]; };
  switch (a.give) {
    case undefined: return '';
    case 'know': return fx.influence(s, 1);
    case 'dig': return fx.dignitas(s, 1);
    case 'calm': return fx.stress(s, -2);
    case 'pay': { const sum = matterOf(s, p.id)?.sum ?? 0; settled(); return fx.money(s, -sum); }
    case 'speak': settled(); return fx.influence(s, -3);
    case 'youth': settled(); return fx.stress(s, 3);
    case 'claim': settled(); return fx.influence(s, 3);
    case 'sorry': settled(); return fx.dignitas(s, -1);
    case 'sell': setMatter(s, p, 'mocked'); return fx.join(fx.influence(s, 4), fx.dignitas(s, -2)).replace(/\.$/, '');
    default: setMatter(s, p, a.give); return GIVES[a.give](f);
  }
}
/** Both answers take effect together, when he has had the last word. */
function endTalk(s: GameState, c: Ctx, last: Answer, i: number): string {
  const p = who(s, c)!;
  const said = Number(c.turn) === 2 ? [answersOf(s, c, 1)[Number(c.one)], last] : [last];
  const before = p.opinion;
  if (c.src === 'o') played(s, p.id, String(c.key), Number(c.i), Number(c.turn) === 2 ? Number(c.one) : i, said[0].op > 0);
  if (c.src === 'g') magnusPlayed(s, p.id, c, i, last.op > 0);
  // the matter he brought up is dealt with, however it was answered; a new one may take its place
  if (c.src === 'm') { const keep = said[0].give; if (keep !== 'pay') delete s.sflags[matterKey(p.id)]; }
  addOpinion(p, said.reduce((n, a) => n + a.op, 0), 'What you said to him, and how');
  const d = Math.round(p.opinion - before);
  const rest = [...new Set(said.map((a) => carry(s, p, a)).filter(Boolean))];
  const sat = said.reduce((n, a) => n + (stanceOfTone(s, a.tone)?.stress ?? 0), 0);
  if (sat) { const st = fx.stress(s, sat); if (st) rest.push(st); } // at the end of the scale nothing changes, and nothing is said
  const sour = said.find((a) => a.give && SOUR.has(a.give));
  if (sour) comeAfter(s, 'talk', p.id, sour.give === 'refused' ? 'said no to me across my own table' : sour.give === 'sell' ? 'sold what I had told you in my own house' : 'laughed at me in my own house');
  const parts = [d ? `His opinion ${signed(d)}` : `His opinion is as it was (${Math.round(p.opinion)})`, ...rest];
  return `${last.he}\n\n${parts.filter(Boolean).join('; ')}.`;
}
function answer(s: GameState, c: Ctx, i: number): string {
  const p = who(s, c)!;
  const a = answersOf(s, c, Number(c.turn))[i];
  if (Number(c.turn) === 1 && askText(s, p, c)) {
    s.pending.unshift({ eventId: 'sermo', ctx: { ...c, turn: 2, one: i } });
    return '';
  }
  return endTalk(s, c, a, i);
}

const three = [0, 1, 2].map((i): EventDef['options'][number] => ({
  label: `Answer ${i + 1}`,
  labelFn: (s, c) => answersOf(s, c, Number(c.turn ?? 1))[i]?.you ?? '',
  hint: (s, c) => hintOf(s, c, i),
  details: (s, c) => detailsOf(s, c, i),
  blocked: (s, c) => why(s, c, i),
  effect: (s, c) => answer(s, c, i),
}));

const EV: Record<string, EventDef> = {
  sermo: {
    id: 'sermo', image: '🗣', goesOn: true,
    title: (s, c) => { const p = who(s, c); return !p ? 'A Call' : c.kind === 'meet' ? shortName(p) : p.id === s.princepsId ? 'Before Caesar' : c.kind === 'follow' ? `At ${shortName(p)}'s Side` : `In the House of ${shortName(p)}`; },
    valid: (s, c) => { const p = who(s, c); return !!p?.alive && !p.exiled && s.player.inRome && (c.src !== 'm' || Number(c.turn) === 2 || !!MATTERS[String(c.key)]) && (c.src !== 'o' || !!stageOf(String(c.key), Number(c.i))); },
    text: (s, c) => {
      const p = who(s, c);
      if (!p) return '';
      if (Number(c.turn) !== 2) return `${c.out ? `${c.out}\n\n` : ''}${openText(s, p, c)}`;
      const a = answersOf(s, c, 1)[Number(c.one)];
      return `${a.you}\n\n${a.he}\n\n${askText(s, p, c)}`;
    },
    options: three,
  },
};
Object.assign(EVENTS, EV);

// ——— the two actions that open one ———
for (const [id, kind] of [['befriend', 'call'], ['tirocinium', 'follow']] as const) {
  const a = ACTIONS.find((x) => x.id === id);
  if (!a) continue;
  const run = a.run;
  a.run = (s, pid) => { if (kind === 'follow' && pid && s.people[pid]) dealMagnus(s, s.people[pid]); const out = run(s, pid); if (!pid || openTalk(s, pid, kind)) return out; const w = out ? asideOf(s, pid) : ''; return w ? `${out.replace(/([^.!?"”)])$/, '$1.')} ${w}` : out; };
}

// ——— the second course (engine/convivium.ts goes on into it) ———
/** The second table scene of a dinner: who speaks, and to what end. -1 when none is left that this life has not had. */
export function secondCourse(s: GameState, guest: Person): number {
  const w = wifeOf(s);
  const fits = TABLE.map((_t, i) => i).filter((i) => {
    const t = TABLE[i];
    if (!inYears(s, t)) return false;
    if (t.id === 'tt_knock' && s.princepsId === s.playerId) return false; // no officer billets his men on Caesar
    if (t.by === 'wife') return !!w;
    // the steward with his tablet, the cook who weeps and the rich freedman belong to a great house
    if (t.by === 'steward' && !hasSteward(s) || t.by === 'cook' && !hasAtrium(s) || t.by === 'freedman' && !hasFreedmen(s)) return false;
    if (t.id === 's_taster') return !!s.princepsId;
    if (t.id === 'f_ship') return age(s, player(s)) >= 34; // a jar of oil he gave, and then a ship: that takes years
    if (t.id === 'h_son') return factsOf(s, guest).son !== '';
    return true;
  });
  // the table talk of these years goes first
  const left = untold(s, 'table', fits), dated_ = left.filter((i) => TABLE[i].from !== undefined && TABLE[i].id !== 's_taster');
  const fresh = dated_.length ? dated_ : left;
  // she is the lady of the house: every other dinner is hers while she has something to say
  const hers = fresh.filter((i) => TABLE[i].by === 'wife');
  return fresh.length ? tellIndex(s, 'table', hers.length && s.stats.monthsPlayed % 2 === 0 ? hers : fresh) : -1;
}
export function tableNames(s: GameState, guest: Person, other: Person): TableNames {
  const w = wifeOf(s);
  const st = servant(s, 'dispensator') ?? servant(s, 'vilicus') ?? servant(s, 'scriba');
  return { wife: w ? called(w) : '', steward: st && !st.freed ? st.name : SERVANT_NAMES[(s.seed >>> 3) % SERVANT_NAMES.length], guest: shortName(guest), other: shortName(other) };
}
export const tableScene = (i: number): TableScene | undefined => TABLE[i];
const GAIN: Record<keyof TableGain, string> = { who: 'his opinion', wife: 'your wife\'s opinion', guest: 'the guest of honour\'s opinion', house: 'the other guest\'s house', money: 'denarii', influence: 'influence', dignitas: 'dignitas', popularity: 'popularity', stress: 'stress' };
export const gainText = (g: TableGain): string => { const t = (Object.entries(g) as [keyof TableGain, number][]).map(([k, n]) => (k === 'money' ? `${signed(n)} denarii` : `${GAIN[k]} ${signed(n)}`)).join(', '); return t.charAt(0).toUpperCase() + t.slice(1); };
export function takeGain(s: GameState, g: TableGain, guest: Person, other: Person): string {
  const w = wifeOf(s);
  if (g.wife && w) addOpinion(w, g.wife, 'What you said to her at dinner');
  if (g.guest) addOpinion(guest, g.guest, 'Your dinner');
  if (g.house) addRelation(s, other.familyId, g.house);
  if (g.money) fx.money(s, g.money);
  // what really moved: a value at its limit gives nothing, and is not said to
  const got: TableGain = { ...g }, pc = player(s);
  const move = (k: 'influence' | 'dignitas' | 'popularity' | 'stress', read: () => number, act: (s: GameState, d: number) => string) => {
    if (!g[k]) return;
    const was = read(); act(s, g[k]!);
    const real = Math.round(read() - was);
    if (real) got[k] = real; else delete got[k];
  };
  move('influence', () => s.player.influence, fx.influence);
  move('dignitas', () => pc.dignitas, fx.dignitas);
  move('popularity', () => s.player.popularity, fx.popularity);
  move('stress', () => s.player.stress, fx.stress);
  return Object.keys(got).length ? gainText(got) : '';
}
