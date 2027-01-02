// Courtship (R874). A free man looks for a wife where women are: at the races, at dinner, at a temple. He speaks to one of
// them, and from then on she has a page of her own (ui/amor.tsx): he calls, writes, brings something, sits with her father,
// or meets her at the garden wall. She likes some subjects and cannot bear one, and he finds out which. What she feels
// changes the odds when he asks for her. Another man may be after her, and he has a clock. When her people say yes there is
// a ring, and the wedding is some months off; the wedding itself is engine/coniunx.ts. A man who never opens the page
// marries as he did before (family.ts proposeMarriage), and no dice are thrown for him here.
import { ALONE, CAUGHT, DEAD, FAULTS_OF, FIRST, FOND, GIFT_HATE, GIFT_SO, LESS, LETTER_HATE, LETTER_SO, LOST, NO_FOND, NOBODY, NOT_HIM, PLACES, PROSPECTS, RIVAL, say, SPONSA, STREET_RIVALS, TOPIC_KEYS, TOPICS, TURN, VOX, YES, YES_STRANGE, type AmorPick, type AmorPlace, type AmorScene, type Her, type Topic } from '../data/amores';
import { monthsFor } from '../data/world';
import { amorOf, clearAmor, herOf, rivalOfHeart } from './amorState';
import { isWard } from './childState';
import * as fx from './effects';
import { EVENTS } from './events';
import { bloodKin, dayBar, marriageCandidates, marry, marryOwnClass, matchBar, matchNoWords, noteRefusal, ownNo, refusedLately, type Match } from './family';
import { matchHouse } from './gensName';
import { keepInMind, nameOf, steady } from './intima';
import { herWedding } from './matresState';
import { ownMatches } from './ownClass';
import { inRomeNow } from './presence';
import { isChristian } from './religionState';
import { chance, clamp } from './rng';
import { told } from './scenae';
import { metBefore } from './sponsae';
import { humbleBorn } from './station';
import { tellIndex } from './told';
import type { Amor, GameState, Person } from './types';
import { addOpinion, addRelation, age, fullName, log, player, shortName, stat, WED_AGE } from './util';

const now = (s: GameState): number => s.stats.monthsPlayed;
/** What was said, and then the numbers; a man whom she already loves with her whole heart gets no number. */
const sum = (t: string, ...n: string[]): string => { const l = n.filter(Boolean).join('; '); return l ? `${t} ${l}.` : t; };
const signed = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;

// ——— who she is ———
/** The man who can give her away, as she would call him. */
export function giverWord(s: GameState, p: Person): string {
  if (amorOf(s)?.own?.person.id === p.id) return 'father';
  const f = p.fatherId ? s.people[p.fatherId] : undefined;
  if (f?.alive && !f.exiled) return 'father';
  const head = s.people[matchHouse(s, p).fam.headId ?? ''];
  return !head?.alive ? 'guardian' : head.fatherId && head.fatherId === p.fatherId ? 'brother' : age(s, head) - age(s, p) >= 15 ? 'uncle' : 'cousin';
}
export const giverOf = (s: GameState, p: Person): Person | undefined => { const f = p.fatherId ? s.people[p.fatherId] : undefined; return f?.alive && !f.exiled ? f : s.people[matchHouse(s, p).fam.headId ?? '']; };
const words = (s: GameState, p: Person): Her => ({ n: nameOf(p), fa: giverWord(s, p), x: isChristian(s) || s.year >= 392, hum: humbleBorn(s) && !player(s).senator, r: rivalName(s) });
const rivalName = (s: GameState): string => { const r = rivalOfHeart(s); return r ? shortName(r) : amorOf(s)?.riv?.name ?? ''; };
const wedBefore = (s: GameState, p: Person): boolean => !!amorOf(s)?.own?.widow || p.childrenIds.length > 0 || Object.values(s.people).some((x) => x.spouseId === p.id && !x.alive);

/** What she likes to talk of, and what she cannot bear. The first shows in her nature, the second in what she was doing when
 *  he first saw her; the third he finds out by saying it. */
export function tastes(p: Person): { love: [Topic, Topic]; hate: Topic } {
  const at = (list: Topic[], k: string): Topic => list[Math.floor(steady(p.id, 'amor', k) * list.length)];
  const one = p.traits.map((t) => FOND[t]).find(Boolean) ?? at(TOPIC_KEYS, 'a');
  const two = at(TOPIC_KEYS.filter((k) => k !== one), 'b');
  return { love: [one, two], hate: at(TOPIC_KEYS.filter((k) => k !== one && k !== two), 'c') };
}
export type Takes = 'love' | 'so' | 'hate';
export const takes = (p: Person, k: Topic): Takes => { const t = tastes(p); return t.love.includes(k) ? 'love' : t.hate === k ? 'hate' : 'so'; };
/** What could be seen of her across a room. */
export const clueOf = (s: GameState, p: Person): string => say(TOPICS[tastes(p).love[1]].clue[steady(p.id, 'clue') < 0.5 ? 0 : 1], words(s, p));

const GAIN: Record<Takes, number[]> = { love: [9, 7, 5, 2], so: [4, 3, 2, 1], hate: [-6, -6, -4, -4] };
const GIFT: Record<Takes, number> = { love: 9, so: 3, hate: -3 };
/** What a talk on this subject does the next time: less each time that it is gone over again. */
export const talkWorth = (s: GameState, k: Topic): number => { const a = amorOf(s), w = herOf(s); return a && w ? GAIN[takes(w, k)][Math.min(3, a.n[k] ?? 0)] : 0; };
export const letterWorth = (s: GameState, k: Topic): number => { const n = talkWorth(s, k); return n < 0 ? -3 : Math.ceil(n / 2); };
export const isKnown = (s: GameState, k: Topic): boolean => (amorOf(s)?.n[k] ?? 0) > 0 || !!amorOf(s)?.gave?.includes(k);

export const FEELS: [number, string][] = [[85, 'has made up her mind'], [65, 'looks for you along the street'], [45, 'is glad when you come'], [25, 'has begun to notice you'], [0, 'hardly knows you']];
export const feels = (w: number): string => FEELS.find(([n]) => w >= n)![1];
function warm(s: GameState, d: number): string {
  const a = amorOf(s); if (!a || !d) return '';
  const was = Math.round(a.w), step = feels(a.w); a.w = clamp(a.w + d, 0, 100);
  const by = Math.round(a.w) - was; if (!by) return '';
  return `Her feeling for you ${signed(by)} (${Math.round(a.w)})${feels(a.w) !== step ? `: she ${feels(a.w)}` : ''}`;
}
function sway(s: GameState, d: number): string {
  const a = amorOf(s), w = herOf(s); if (!a || !w || !d) return '';
  const was = a.h; a.h = clamp(a.h + d, -20, 30); return a.h === was ? '' : `Her ${giverWord(s, w)}'s yes ${signed(a.h - was)}%`;
}

// ——— may he court at all ———
export function courtBar(s: GameState): string | null {
  const pc = player(s);
  if (pc.gender !== 'm' || !pc.alive || pc.spouseId || isWard(s)) return 'You are not looking for a wife.';
  if (age(s, pc) < WED_AGE) return `You are too young to marry. At ${WED_AGE}.`;
  return dayBar(s, pc.id);
}
/** Whether the page has anything to offer him. */
export const mayCourt = (s: GameState): boolean => { const pc = player(s); return !!amorOf(s) || (pc.gender === 'm' && !pc.spouseId && !isWard(s) && age(s, pc) >= WED_AGE && age(s, pc) < 60 && !pc.exiled && !s.player.soldier); };
const noAp = (s: GameState): string | null => (s.player.actionsLeft < 1 ? 'You have no action left this month.' : null);

// ——— looking about him ———
/** The months with races: April and July from the years when those games were founded, September and November before them. */
const RACES = (s: GameState): boolean => (s.month === 3 && s.year >= -194) || (s.month === 6 && s.year >= -208) || s.month === 8 || s.month === 10;
export const placesNow = (s: GameState): { key: AmorPlace; name: string; line: string; why: string | null }[] => (Object.keys(PLACES) as AmorPlace[]).map((key) => {
  const h = words(s, player(s)), went = s.player.amorOut?.at === now(s) && s.player.amorOut.went.includes(key), name = key === 'templum' && h.x ? 'A vigil' : key === 'cena' && h.hum ? 'A neighbour\'s table' : PLACES[key].name;
  return { key, name, line: say(PLACES[key].line, h), why: went ? 'You have been there this month.' : key === 'ludi' && !RACES(s) ? `The next races are in ${monthsFor(s.year)[[3, 6, 8, 10, 15].find((m) => m > s.month && !(m === 3 && s.year < -194) && !(m === 6 && s.year < -208))! % 12]}.` : noAp(s) };
});
/** Everyone whom he might speak to: neighbours' daughters for a man of the street, and the daughters of the lists. */
function pool(s: GameState): Match[] {
  const past = s.player.amorPast ?? [];
  return [...ownMatches(s, s.playerId), ...marriageCandidates(s, s.playerId)].filter((m) => !m.person.hist && !past.includes(m.person.id) && !refusedLately(s, m.person.id));
}
/** The three whom he saw there. In February and in May the houses give no answers, but the women are out all the same. */
export function seenNow(s: GameState): Match[] {
  const o = s.player.amorOut; if (!o || o.at !== now(s) || amorOf(s)) return [];
  const all = anyMonth(s, () => pool(s)); return o.who.map((id) => all.find((m) => m.person.id === id)).filter((m): m is Match => !!m);
}
/** The lists of the houses are shut in the two unlucky months (family.ts matchBar); to look at a woman no month is unlucky. */
function anyMonth<T>(s: GameState, f: () => T): T { const m = s.month; if (m !== 1 && m !== 4) return f(); s.month = m + 1; const out = f(); s.month = m; return out; }
export function goOut(s: GameState, key: AmorPlace): string {
  const x = placesNow(s).find((p) => p.key === key), bar = courtBar(s) ?? x?.why; if (bar || !x) return bar ?? '';
  s.player.actionsLeft--;
  const went = s.player.amorOut?.at === now(s) ? s.player.amorOut.went : [];
  const all = anyMonth(s, () => pool(s)).sort((p, q) => steady(p.person.id, key, now(s)) - steady(q.person.id, key, now(s)));
  const own = all.filter((m) => m.station), great = all.filter((m) => !m.station), who = own.length ? [...own.slice(0, 2), ...great.slice(0, 1)] : great.slice(0, 3);
  // one at least whose people might hear of him, if there is one in Rome
  if (who.length && !who.some((m) => m.acceptChance >= 0.35)) { const y = all.find((m) => m.acceptChance >= 0.35 && !who.includes(m)); if (y) who[who.length - 1] = y; }
  s.player.amorOut = { at: now(s), went: [...went, key], place: key, who: who.map((m) => m.person.id) };
  return who.length ? say(PLACES[key].go, words(s, player(s))) : NOBODY;
}
export function begin(s: GameState, m: Match, met: string): Amor {
  const p = m.person, pc = player(s);
  if (amorOf(s)) { const kept = amorOf(s)!.w >= 45, t = letGo(s); if (kept) log(s, t, 'family'); }
  s.player.amorPast = (s.player.amorPast ?? []).filter((x) => x !== p.id);
  s.player.amor = { id: p.id, ...(m.station ? { own: m } : {}), at: now(s), met, n: {}, did: {}, h: 0, base: m.acceptChance, w: clamp(15 + clamp(Math.round(p.opinion / 5), -10, 15) + (metBefore(s, p) ? 8 : 0) + (pc.traits.includes('charismatic') ? 4 : 0), 5, 45) };
  return s.player.amor;
}
/** He goes over and says something. */
export function speakTo(s: GameState, id: string): string {
  const o = s.player.amorOut, m = seenNow(s).find((x) => x.person.id === id); if (!o || !m) return '';
  const a = begin(s, m, o.place), key = o.place as AmorPlace, h = words(s, m.person); a.did.call = now(s);
  return `${say(FIRST[key][tellIndex(s, `amor_${key}`, [0, 1])], h)} ${warm(s, 5)}.`;
}
/** Whether he can simply call at her house: a free woman of the lists, whom he has found on her own page. */
export function callBar(s: GameState, p: Person): string | null {
  if (s.player.amor) return amorOf(s)!.id === p.id ? null : 'You are courting somebody already.';
  return courtBar(s) ?? refusedLately(s, p.id) ?? noAp(s);
}
export const mayCallOn = (s: GameState, p: Person): boolean => p.gender === 'f' && !p.hist && mayCourt(s) && !amorOf(s) && !courtBar(s) && anyMonth(s, () => marriageCandidates(s, s.playerId, p.id)).some((m) => m.person.id === p.id);
export function callFirst(s: GameState, p: Person): string {
  if (callBar(s, p) || amorOf(s)) return callBar(s, p) ?? '';
  const m = anyMonth(s, () => marriageCandidates(s, s.playerId, p.id)).find((x) => x.person.id === p.id); if (!m) return 'She is not to be asked for.';
  s.player.actionsLeft--; const a = begin(s, m, 'domus'); a.did.call = now(s);
  return `${say(FIRST.domus[tellIndex(s, 'amor_domus', [0, 1])], words(s, p))} ${warm(s, 3)}.`;
}

// ——— month by month at her door ———
const since = (s: GameState, k: string): number => { const at = amorOf(s)?.did[k]; return at === undefined ? 99 : now(s) - at; };
const here = (s: GameState): string | null => courtBar(s);
const wait = (n: number): string => (n === 1 ? 'Next month.' : `In ${n} months.`);
const did = (s: GameState, k: string): void => { const a = amorOf(s)!; a.did[k] = now(s); a.did.last = now(s); };
export const visitBar = (s: GameState): string | null => here(s) ?? (since(s, 'call') < 1 ? 'You have seen her this month.' : noAp(s));
export function visit(s: GameState, k: Topic): string {
  const a = amorOf(s), w = herOf(s); if (!a || !w || visitBar(s)) return visitBar(s) ?? '';
  s.player.actionsLeft--; const v = takes(w, k), d = talkWorth(s, k), h = words(s, w); did(s, 'call'); a.n[k] = (a.n[k] ?? 0) + 1;
  const list = TOPICS[k][v]; return sum(say(list[tellIndex(s, `amor_${k}_${v}`, list.map((_x, i) => i))], h), warm(s, d));
}
/** Away from Rome a letter is all that there is, and it can go every month; at home, every second one. */
export const letterBar = (s: GameState): string | null => { const gap = s.player.inRome && !player(s).exiled ? 2 : 1, n = gap - since(s, 'letter'); return n > 0 ? `You have written. ${wait(n)}` : null; };
export function write(s: GameState, k: Topic): string {
  const a = amorOf(s), w = herOf(s); if (!a || !w || letterBar(s)) return letterBar(s) ?? '';
  const v = takes(w, k), d = letterWorth(s, k), h = words(s, w); did(s, 'letter'); const first = !a.wrote?.includes(k); if (first) (a.wrote ??= []).push(k); a.n[k] = (a.n[k] ?? 0) + 1;
  const list = v === 'hate' ? LETTER_HATE : LETTER_SO, t = v === 'love' && first ? say(TOPICS[k].letter, h) : list[tellIndex(s, `amor_letter_${v}`, list.map((_x, i) => i))];
  return sum(t, warm(s, d));
}
export const giftPrice = (s: GameState, k: Topic): number => { const pc = player(s), base = amorOf(s)?.own ? 12 : 60 + 40 * Math.min(8, Math.floor(pc.dignitas / 30)); return Math.max(3, Math.round(base * TOPICS[k].dear / 5) * 5); };
export const giftBar = (s: GameState, k?: Topic): string | null => { const n = 3 - since(s, 'gift'); return here(s) ?? (n > 0 ? `Not every month. ${wait(n)}` : k && s.player.money < giftPrice(s, k) ? 'You cannot pay for it.' : null); };
export const giftsLeft = (s: GameState): Topic[] => TOPIC_KEYS.filter((k) => !amorOf(s)?.gave?.includes(k));
export function giftWorth(s: GameState, k: Topic): number { const w = herOf(s)!; return GIFT[takes(w, k)] + (w.traits.includes('greedy') ? 2 : 0); }
export function giveHer(s: GameState, k: Topic): string {
  const a = amorOf(s), w = herOf(s); if (!a || !w || giftBar(s, k) || a.gave?.includes(k)) return giftBar(s, k) ?? '';
  const v = takes(w, k), d = giftWorth(s, k), h = words(s, w); did(s, 'gift'); (a.gave ??= []).push(k);
  const paid = fx.money(s, -giftPrice(s, k)), list = v === 'so' ? GIFT_SO : GIFT_HATE;
  return sum(v === 'love' ? say(TOPICS[k].given, h) : list[tellIndex(s, `amor_gift_${v}`, list.map((_x, i) => i))], warm(s, d), paid);
}
export const wallOdds = (s: GameState): number => clamp(0.4 + stat(player(s), 'intrigue') * 0.035, 0.2, 0.9);
export const wallBar = (s: GameState): string | null => here(s) ?? (amorOf(s)!.w < 30 ? 'She would not come. She must know you better first.' : since(s, 'wall') < 2 ? 'Not again so soon.' : noAp(s));
export const WALL = { w: 8, h: -8 } as const;
export function atTheWall(s: GameState): string {
  const w = herOf(s); if (!w || wallBar(s)) return wallBar(s) ?? '';
  s.player.actionsLeft--; did(s, 'wall'); const h = words(s, w);
  if (chance(s, wallOdds(s))) return sum(ALONE[tellIndex(s, 'amor_wall', ALONE.map((_x, i) => i))], warm(s, WALL.w));
  return sum(say(CAUGHT[tellIndex(s, 'amor_caught', CAUGHT.map((_x, i) => i))], h), sway(s, WALL.h), fx.dignitas(s, -1));
}

// ——— the man who can say yes ———
export const SITS = { ok: 8, bad: -3, less: 8, share: 0.25, turn: 8, influence: 6 } as const;
export const sitOdds = (s: GameState): number => fx.checkChance(s, 'oratory', 7);
export const sitBar = (s: GameState): string | null => { const n = 3 - since(s, 'father'); return here(s) ?? (n > 0 ? `He has heard you. ${wait(n)}` : amorOf(s)!.h >= 30 ? 'He thinks as well of you as he ever will.' : noAp(s)); };
export function sitWith(s: GameState): string {
  const w = herOf(s); if (!w || sitBar(s)) return sitBar(s) ?? '';
  s.player.actionsLeft--; did(s, 'father'); const ok = chance(s, sitOdds(s)), list = ok ? PROSPECTS.ok : PROSPECTS.bad;
  return sum(list[tellIndex(s, `amor_sit_${ok}`, list.map((_x, i) => i))], sway(s, ok ? SITS.ok : SITS.bad));
}
export const lessBar = (s: GameState): string | null => here(s) ?? (amorOf(s)!.less ? 'You have done that.' : null);
export function takeLess(s: GameState): string { const a = amorOf(s); if (!a || lessBar(s)) return lessBar(s) ?? ''; a.less = SITS.share; a.did.last = now(s); return sum(LESS, sway(s, SITS.less), `the dowry −${SITS.share * 100}%`); }
export const turnBar = (s: GameState): string | null => here(s) ?? (amorOf(s)!.did.turn !== undefined ? 'You have done that.' : s.player.influence < SITS.influence ? `It needs ${SITS.influence} influence.` : null);
export function goodTurn(s: GameState): string { const w = herOf(s); if (!w || turnBar(s)) return turnBar(s) ?? ''; amorOf(s)!.did.turn = now(s); amorOf(s)!.did.last = now(s); return sum(TURN(words(s, w)), sway(s, SITS.turn), fx.influence(s, -SITS.influence)); }

// ——— the other man ———
function someRival(s: GameState, w: Person): Amor['riv'] {
  const at = { n: 25, at: now(s) };
  if (amorOf(s)!.own) { const l = STREET_RIVALS.filter(([n]) => !n.endsWith(player(s).nomen)), [name, what] = l[Math.floor(steady(w.id, 'riv') * l.length)]; return { name, what, ...at }; }
  const pc = player(s), can = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && !p.hist && !p.spouseId && !p.betrothedTo && !p.exiled && p.familyId !== s.playerFamilyId && p.familyId !== w.familyId && !bloodKin(p, w) && p.id !== s.princepsId && age(s, p) >= 20 && age(s, p) <= 45 && inRomeNow(s, p));
  // one who has no love for him already, if there is such a one
  const m = can.sort((p, q) => p.opinion - q.opinion || Math.abs(age(s, p) - age(s, pc)) - Math.abs(age(s, q) - age(s, pc)) || (p.id < q.id ? -1 : 1))[0];
  return m ? { id: m.id, name: shortName(m), ...at } : undefined;
}
export const rivalWord = (n: number): string => (n >= 80 ? 'is about to be told yes' : n >= 55 ? 'has a place kept for him at table' : n >= 35 ? 'is well thought of there' : 'has called more than once');
const less = (s: GameState, d: number): string => { const v = amorOf(s)?.riv; if (!v) return ''; const was = v.n; v.n = clamp(v.n + d, 0, 100); return v.n === was ? '' : `His suit ${signed(Math.round(v.n - was))} (${Math.round(v.n)} of 100)`; };
export const RIVAL_DOES = { look: -35, spoke: -30, faced: 0.3 } as const;
export const FAULT_OF = (i: number): string => FAULTS_OF[i];
export const lookOdds = (s: GameState): number => fx.checkChance(s, 'intrigue', 7);
export const lookBar = (s: GameState): string | null => here(s) ?? (amorOf(s)!.riv?.fault !== undefined ? 'You have found out what there is.' : since(s, 'look') < 1 ? 'You have asked this month.' : noAp(s));
export function lookInto(s: GameState): string {
  const a = amorOf(s), w = herOf(s), v = a?.riv; if (!a || !w || !v || lookBar(s)) return lookBar(s) ?? '';
  s.player.actionsLeft--; a.did.look = now(s); a.did.last = now(s); const him = rivalOfHeart(s);
  if (!chance(s, lookOdds(s))) { if (him) addOpinion(him, -8, 'You had people ask about him'); return `Nobody will say anything, and somebody tells ${rivalName(s)} that you asked. ${less(s, 5)}${him ? '; his opinion of you −8' : ''}.`; }
  v.fault = tellIndex(s, 'amor_fault', FAULTS_OF.map((_x, i) => i));
  return `${FAULTS_OF[v.fault]}. Her ${giverWord(s, w)} hears of it, and it was not you who told him. ${less(s, RIVAL_DOES.look)}.`;
}
export const faceOdds = (s: GameState): number => { const him = rivalOfHeart(s); return clamp(RIVAL_DOES.faced + stat(player(s), 'martial') * 0.02 + (him ? (player(s).dignitas - him.dignitas) / 300 : 0.1), 0.1, 0.8); };
export const faceBar = (s: GameState): string | null => here(s) ?? (amorOf(s)!.riv?.faced ? 'You have said it to him once.' : noAp(s));
export function faceHim(s: GameState): string {
  const a = amorOf(s), v = a?.riv; if (!a || !v || faceBar(s)) return faceBar(s) ?? '';
  s.player.actionsLeft--; v.faced = 1; a.did.last = now(s); const him = rivalOfHeart(s), n = rivalName(s);
  if (chance(s, faceOdds(s))) { delete a.riv; a.gone = 1; return `You wait for ${n} at the corner, and tell him that you mean to marry her. He looks at you for some time. "Do you?" he says. "I had only meant to think about it." He does not call there again.`; }
  if (him) addOpinion(him, -12, 'You told him to keep away from a woman'); return `You wait for ${n} at the corner, and tell him that you mean to marry her. "So do I," he says, quite pleasantly. By the evening she has heard about it, and thinks that you might both have asked her. ${[warm(s, -4), less(s, 6), him ? 'his opinion of you −12' : ''].filter(Boolean).join('; ')}.`;
}
export const herWordBar = (s: GameState): string | null => here(s) ?? (amorOf(s)!.riv?.spoke ? 'She has said it once.' : amorOf(s)!.w < 60 ? 'She must feel more for you first (60).' : null);
export function herWord(s: GameState): string { const a = amorOf(s), w = herOf(s), v = a?.riv; if (!a || !w || !v || herWordBar(s)) return herWordBar(s) ?? ''; v.spoke = 1; a.did.last = now(s); return `She goes in to her ${giverWord(s, w)}, and you hear one side of it from the hall. It is quite short. "Not if he had two farms," she is saying. ${less(s, RIVAL_DOES.spoke)}.`; }

// ——— to ask ———
export function matchNow(s: GameState): Match | undefined { const a = amorOf(s); return !a ? undefined : a.own ?? anyMonth(s, () => marriageCandidates(s, s.playerId, a.id)).find((m) => m.person.id === a.id); }
/** The odds of a yes, and every part of them. */
export function askOdds(s: GameState): { p: number; parts: [string, number][] } {
  const a = amorOf(s)!, w = herOf(s)!, base = matchNow(s)?.acceptChance ?? a.base ?? 0.3; a.base = base;
  const parts: [string, number][] = [[`her people, as they see your house`, base], ['her own feeling', (a.w - 40) / 200]];
  if (a.h) parts.push([`what you have done with her ${giverWord(s, w)}`, a.h / 100]);
  if (a.riv) parts.push([`${rivalName(s)}`, -a.riv.n / 500]);
  return { p: clamp(parts.reduce((n, x) => n + x[1], 0), 0.03, 0.97), parts };
}
export const askBar = (s: GameState): string | null => { const a = amorOf(s)!, n = a.no === undefined ? 0 : 3 - (now(s) - a.no); return a.yes !== undefined ? 'You are betrothed.' : here(s) ?? matchBar(s, s.playerId) ?? (n > 0 ? `They have said no. ${wait(n)}` : !matchNow(s) ? 'Her people are not giving her to anybody now.' : noAp(s)); };
export function askForHer(s: GameState): { ok: boolean; text: string } {
  const a = amorOf(s), w = herOf(s); if (!a || !w || askBar(s)) return { ok: false, text: askBar(s) ?? '' };
  const m = matchNow(s)!, { p } = askOdds(s); s.player.actionsLeft--; a.did.last = now(s);
  if (chance(s, p)) return { ok: true, text: betroth(s, m) };
  a.no = now(s); noteRefusal(s, a.id); if (!a.own) addRelation(s, matchHouse(s, w).fam.id, -2);
  const h = words(s, w), t = a.w >= 60 ? say(NO_FOND[tellIndex(s, 'amor_no', [0, 1])], h) : a.own ? `He says no. ${ownNo(s, a.own)}` : `He says no. ${matchNoWords(s, m)}`;
  return { ok: false, text: `${t}\n\nYou can ask again in three months. ${a.w >= 60 ? 'She will wait for you.' : warm(s, -4) ? 'She has heard that you asked, and how it went.' : ''}`.trim() };
}
/** The first month, three from now at the soonest, in which a Roman may marry; June if it is near, which is Juno's own. */
export function dayFor(s: GameState, least = 3): number {
  const ok = [least, least + 1, least + 2].filter((k) => { const m = (s.month + k) % 12; return s.year >= 380 || (m !== 1 && m !== 4); });
  return now(s) + (ok.find((k) => (s.month + k) % 12 === 5) ?? ok[0]);
}
export const dayName = (s: GameState): string => { const d = (amorOf(s)?.day ?? now(s)) - now(s); return d <= 0 ? 'as soon as you are home' : `in ${monthsFor(s.year)[(s.month + d) % 12]}`; };
/** The ring. Also for a man who asked her people before he had ever spoken to her (family.ts proposeMarriage). */
export function betroth(s: GameState, m: Match): string {
  let a = amorOf(s); const p = m.person, pc = player(s), stranger = a?.id !== p.id;
  if (stranger) { a = begin(s, m, 'pactum'); a.w = Math.min(a.w, 30); }
  a!.yes = now(s); a!.day = dayFor(s); a!.dow = Math.round(m.dowry * (1 - (a!.less ?? 0)) / 10) * 10; a!.did.last = now(s); delete a!.riv; a!.gone = 1; delete a!.no;
  if (!a!.own) { pc.betrothedTo = p.id; p.betrothedTo = pc.id; addRelation(s, matchHouse(s, p).fam.id, 8); }
  const h = words(s, p), list = stranger || a!.w < 40 ? YES_STRANGE : YES, t = say(list[tellIndex(s, list === YES ? 'amor_yes' : 'amor_yes_new', list.map((_x, i) => i))], h);
  log(s, `Betrothed: ${fullName(pc)} and ${fullName(p)}${a!.own ? `, whose father is ${a!.own.station}` : ''}. The wedding is set for ${monthsFor(s.year)[(s.month + a!.day! - now(s)) % 12]}.`, 'family');
  return `${t}\n\nThe wedding will be ${dayName(s)}. ${a!.dow ? `She will bring ${a!.dow.toLocaleString('en-US')} denarii. ` : ''}${warm(s, stranger ? 0 : 6)}`.trim().replace(/([^.!?"])$/, '$1.');
}

// ——— to stop ———
export const breakCost = (s: GameState): string => { const a = amorOf(s)!, w = herOf(s)!; return a.yes === undefined ? (a.w >= 45 ? 'her opinion of you −20' : 'nothing is owed') : [`dignitas −4, her opinion of you −40`, a.own ? '' : `the ${matchHouse(s, w).fam.nomen} −20`, s.year >= 320 ? `the pledge is paid back fourfold (${Math.round((a.dow ?? 0) / 4).toLocaleString('en-US')} denarii)` : ''].filter(Boolean).join(', '); };
/** He goes there no more. */
export function letGo(s: GameState): string {
  const a = amorOf(s), w = herOf(s); if (!a || !w) return '';
  const out: string[] = [], n = nameOf(w), was = a.yes !== undefined;
  if (was) {
    out.push(`You send the tablets back. The iron ring comes home the same evening, in a twist of cloth, with nothing written on it`, fx.dignitas(s, -4)); addOpinion(w, -40, 'You broke your word to her');
    if (!a.own) { const f = matchHouse(s, w).fam; addRelation(s, f.id, -20); out.push(`the ${f.nomen} −20`); }
    if (s.year >= 320 && a.dow) out.push(fx.money(s, -Math.round(a.dow / 4)));
    log(s, `The betrothal of ${fullName(player(s))} and ${fullName(w)} is broken off by him.`, 'family');
  } else { out.push(a.w >= 45 ? `You do not go there again. ${n} asks the porter once if there was a letter, and then she does not ask` : `You do not go there again. ${n} is not likely to notice`); if (a.w >= 45) { addOpinion(w, -20, 'You stopped coming to her door'); out.push('her opinion of you −20'); } }
  clearAmor(s); return `${out.join('; ')}.`;
}
export const putOffBar = (s: GameState): string | null => ((amorOf(s)?.off ?? 0) >= 2 ? 'It has been put off twice already.' : null);
export function putOff(s: GameState): string { const a = amorOf(s); if (!a || a.yes === undefined || putOffBar(s)) return putOffBar(s) ?? ''; a.off = (a.off ?? 0) + 1; a.day = dayFor(s, Math.max(3, a.day! - now(s) + 2)); const lost = warm(s, -8); return sum(`You ask for a little longer. "Of course," she says, and counts on her fingers under the edge of the table. The wedding will be ${dayName(s)}.`, lost); }

// ——— month by month ———
const seenScenes = (s: GameState): string[] => (s.sflags.amorSeen ?? '').split(' ').filter(Boolean);
/** The month at her door: what is let slip, what the other man does, and the day itself. No dice for a man who courts nobody. */
export function amorMonthly(s: GameState): void {
  if (s.player.amorOut && s.player.amorOut.at < now(s)) delete s.player.amorOut;
  const a = amorOf(s); if (!a || s.gameOver) return;
  const pc = player(s), w = herOf(s);
  if (!w || pc.spouseId || isWard(s)) { clearAmor(s); return; }
  const h = words(s, w), n = nameOf(w), tell = (t: string): void => log(s, t, 'family');
  if (!w.alive) { s.pending.push({ eventId: 'amor_finis', ctx: { k: 'mors', n, fa: h.fa, r: '', w: Math.round(a.w) } }); clearAmor(s); return; }
  if (w.spouseId || w.exiled || w.vestal !== undefined) { tell(`${n} is not to be married to you now. ${w.spouseId ? 'She has a husband.' : w.exiled ? 'She has gone into exile with her people.' : 'She has gone to serve Vesta.'}`); clearAmor(s); return; }
  if (pc.exiled && a.w < 85) { tell(a.yes !== undefined ? `Her ${h.fa} sends back the ring that you gave to ${n}. A man under sentence does not marry.` : `There are no more letters from ${n}. Her ${h.fa} has seen to it.`); clearAmor(s); return; }
  const quiet = now(s) - (a.did.last ?? a.did.call ?? a.at);
  if (quiet >= 1) a.w = clamp(a.w - (a.yes !== undefined ? 1 : 3), 0, 100);
  if (a.yes === undefined && quiet === 3) tell(`${n} has not seen you or had a word from you for three months.`);
  if (a.yes === undefined && quiet >= 9) { tell(`${n} has stopped expecting you.`); clearAmor(s); return; }
  if (a.yes !== undefined) { theDay(s, a, w); return; }
  const v = a.riv;
  if (v) {
    const him = rivalOfHeart(s);
    if (v.id && (!him?.alive || him.exiled || him.spouseId)) { tell(`${v.name} no longer calls on ${n}.`); delete a.riv; a.gone = 1; return; }
    v.n = clamp(v.n + 9 + Math.floor(steady(a.id, now(s), 'suit') * 8), 0, 100);
    if (v.n < 100) return;
    if (a.w >= 70 && !v.not) { v.not = 1; v.n = 60; tell(say(NOT_HIM[0], h)); return; }
    if (him) { w.spouseId = him.id; him.spouseId = w.id; }
    tell(`${n} is given to ${v.name}, whom you had seen at her door.`);
    s.pending.push({ eventId: 'amor_finis', ctx: { k: 'lost', n, fa: h.fa, r: v.name, w: Math.round(a.w), v: tellIndex(s, 'amor_lost', LOST.map((_x, i) => i)), ...(a.own ? {} : { pid: w.id }) } });
    clearAmor(s);
  }
}
function theDay(s: GameState, a: Amor, w: Person): void {
  const next = (s.month + 1) % 12, bar = dayBar(s, s.playerId), pc = player(s);
  if (now(s) + 1 < a.day! || (s.year < 380 && (next === 1 || next === 4))) return;
  if (bar) { // the groom leads her home from her father's door: it waits for him, but not for ever
    if (now(s) - a.yes! >= 30 && a.w < 80) { log(s, `Her ${giverWord(s, w)} will not wait for you any longer. ${nameOf(w)}'s ring comes back, and she is to marry somebody else.`, 'family'); clearAmor(s); }
    return;
  }
  const months0 = Math.max(1, now(s) - a.at), w0 = Math.round(a.w), own = a.own, dow = a.dow ?? 0, met = a.met;
  clearAmor(s); s.player.amorPast = [];
  if (own) marryOwnClass(s, pc.id, { ...own, dowry: dow });
  else { const { fam, moves } = matchHouse(s, w); if (moves) { w.familyId = fam.id; s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1; } marry(s, pc, w, dow); }
  const to = clamp(22 + Math.round(w0 * 0.55), 30, 80), d = to - w.opinion;
  if (d > 0) keepInMind(s, w, met === 'pactum' ? `took ${months0} months to find out who she was, before the wedding` : `came to her door for ${months0} ${months0 === 1 ? 'month' : 'months'} before the wedding`, d);
  if (w0 < 40) return; // still strangers: she asks to speak before the day (coniunx.ts sponsa_loquitur)
  const e = s.pending.find((x) => x.eventId === 'sponsa_loquitur' && x.ctx.pid === w.id); if (!e) return;
  e.eventId = 'nuptiae_meae'; e.ctx = { pid: w.id, am: 1, v: tellIndex(s, 'amor_day', [0, 1, 2]), ...herWedding(s) };
}

// ——— the scenes ———
type Ctx = Record<string, string | number>;
const EVERY = 2;
/** She has something to say, or there is somebody else on the step, or something goes wrong with the wedding. */
export function amorScene(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  const a = amorOf(s), w = herOf(s); if (!a || !w || s.gameOver || courtBar(s) || now(s) - (a.did.scene ?? a.at) < EVERY) return undefined;
  const said = seenScenes(s), x = isChristian(s) || s.year >= 392, wed = wedBefore(s, w), months0 = now(s) - a.at;
  const next = (list: AmorScene[]): AmorScene | undefined => { const l = list.filter((y) => !said.includes(y.key) && !(y.old && x) && !(y.girl && wed)); return l[Math.floor(steady(a.id, 'scene', list[0].key) * l.length)]; };
  const out = (eventId: string, y: AmorScene) => { s.sflags.amorSeen = [...said, y.key].join(' '); a.did.scene = now(s); return { eventId, ctx: { k: y.key, pid: a.id } as Ctx }; };
  if (a.yes !== undefined) {
    if (a.mid || a.day! - now(s) < 1 || now(s) - a.yes < 1) return undefined;
    const y = next(SPONSA); if (!y) return undefined; a.mid = 1; return out('amor_sponsa', y);
  }
  if (!a.riv && !a.gone && months0 >= 2) {
    if (steady(a.id, a.at, 'riv') < 0.65) { const riv = someRival(s, w); if (riv) { a.riv = riv; const y = next(RIVAL); if (y) return out('amor_rivalis', y); log(s, `${riv.name} has begun to call on ${nameOf(w)}.`, 'family'); return undefined; } }
    a.gone = 1;
  }
  if (!a.told && a.w >= 40) { const y = next(VOX); if (y) { a.told = y.key; return out('amor_vox', y); } a.told = '-'; }
  return undefined;
}
const wordsNow = (s: GameState): Her => { const w = herOf(s); return w ? words(s, w) : { n: '', fa: 'father', x: false, hum: false, r: '' }; };
const part = (n: number | undefined, t: string, unit = ''): string => (n ? `${t} ${signed(n)}${unit}` : '');
/** Everything that a choice does to the courtship stands in its hint. */
function hinted(s: GameState, x: AmorPick): AmorPick {
  const fa = wordsNow(s).fa, all = (w?: number, h?: number, rv?: number): string => [part(w, 'her feeling'), part(h, `her ${fa}'s yes`, '%'), part(rv, 'his suit')].filter(Boolean).join(', ');
  const yes = amorOf(s)?.yes !== undefined, tail = [x.less ? `the dowry −${x.less * 100}%` : '', x.off ? `the wedding ${x.off} months later` : ''].filter(Boolean).join(', ');
  return { ...x, also: [all(x.w, yes ? undefined : x.h, x.rv), yes && x.h ? 'her people are pleased' : '', tail].filter(Boolean).join(', ') || undefined, alsoBad: all(x.badW, x.badH, x.badRv) || undefined };
}
function scene(ev: string, image: string, title: string, list: AmorScene[]): void {
  const at = (s: GameState, c: Ctx) => { const y = list.find((z) => z.key === c.k); return y && herOf(s) ? { y, ...y.make(wordsNow(s)) } : undefined; };
  EVENTS[ev] = told({ id: ev, image, title: (_s, c) => list.find((z) => z.key === c.k)?.title ?? title, valid: (s, c) => !!herOf(s)?.alive && amorOf(s)!.id === c.pid }, {
    beat: (s, c) => { const x = at(s, c); return x && { text: x.text, opts: x.opts.map((o) => hinted(s, o)) }; },
    who: (s) => herOf(s), acts: 1,
    then: (s, c, i, _x, out, ok) => {
      const a = amorOf(s), o = at(s, c)?.opts[i]; if (!a || !o) return;
      a.did.last = now(s);
      const lost = ok ? o.less : o.k === 'ship' ? 0.2 : undefined; if (lost && a.dow) a.dow = Math.round(a.dow * (1 - lost) / 10) * 10;
      if (ok && o.off && a.day !== undefined) a.day = dayFor(s, a.day - now(s) + o.off);
      const fam = a.yes !== undefined && !a.own && o.h && ok ? herOf(s) : undefined; if (fam) addRelation(s, matchHouse(s, fam).fam.id, Math.sign(o.h!) * 5);
      const nums = [warm(s, (ok ? o.w : o.badW) ?? 0), a.yes === undefined ? sway(s, (ok ? o.h : o.badH) ?? 0) : '', less(s, (ok ? o.rv : o.badRv) ?? 0), lost ? `The dowry −${lost * 100}%` : '', ok && o.off ? `The wedding will be ${dayName(s)}` : ''].filter(Boolean);
      return nums.length ? `${out}${/\n\n/.test(out) ? ' ' : '\n\n'}${nums.join('. ')}.` : out;
    },
  });
}
scene('amor_vox', '🕯', 'She Tells You Something', VOX);
scene('amor_rivalis', '🚪', 'Another Man', RIVAL);
scene('amor_sponsa', '💍', 'Before the Wedding', SPONSA);
Object.assign(EVENTS, {
  amor_finis: told({ id: 'amor_finis', image: '✉', title: (_s, c) => (c.k === 'mors' ? 'A Parcel' : 'Garlands on Her Door') }, {
    acts: 1,
    beat: (_s, c) => {
      const h: Her = { n: String(c.n), fa: String(c.fa), r: String(c.r), x: false, hum: false }, fond = Number(c.w) >= 45;
      if (c.k === 'mors') return { text: say(DEAD, h), opts: [
        { say: 'Walk behind her people to the tomb.', then: 'You keep to the back. At the gate her nurse sees you, and takes hold of your sleeve, and does not let go of it until the end.', g: { stress: 6 } },
        { say: 'Put the parcel away, and go to work.', then: 'You do a great deal of work. In the spring you come upon the parcel, when you are looking for something else.', g: { stress: 3 } },
        { say: 'Put it on the fire with her.', then: `Her ${h.fa} nods to you across it. The clay goes black, and the paper goes up like birds.`, g: { stress: 5 } },
      ] };
      return { text: `${say(LOST[Number(c.v) % LOST.length], h)}\n\n${fond ? 'There is a note, much folded, by the hand of the kitchen girl. "I said no for as long as I could," it says.' : `You try to remember what colour her eyes were.`}`, opts: [
        { say: 'Send them something handsome.', then: `It is a silver dish. ${h.r} writes to thank you. She has put her name under his, quite small.`, g: { money: -100, dignitas: 1 } },
        { say: 'Walk about until it is dark.', then: 'You meet a man you know, who asks if you are well. You go with him to see his new pump.', g: { stress: 4 } },
        { say: 'Go to the wedding, and sing louder than anybody.', then: `You know all the verses. ${fond ? 'She looks round once, on the step.' : 'It is a very good party.'} In the morning you have no voice, and a number of new friends.`, g: { popularity: 1, stress: 2 } },
      ] };
    },
  }),
});
