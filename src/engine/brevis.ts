// The short telling of a window (R717): who wants what of him, and what hangs on it, in some forty-five words. The scenes met
// most often have theirs written by hand (data/brevis.ts); the rest are shortened here by a rule that keeps whole
// sentences and whole speeches only, keeps what the choices speak of, and never keeps a "he" whose name it has dropped.
// Pure: nothing is changed, nothing is rolled. The whole telling stands behind "More" (ui/eventWindow.tsx).
import { DROP } from '../data/brevisMore';
const TITLE = /(?:^|[\s"“(])(?:[A-Z]|Ap|Cn|Sp|Ti|Mam|Ser|Sex|Tib|Quint|St|M')\.$/;
/** Sentences, each whole: a speech is never cut in two. */
export function sentences(par: string): string[] {
  const out: string[] = []; let from = 0, open = false;
  for (let i = 0; i < par.length; i++) {
    const c = par[i];
    if (c === '“') open = true; else if (c === '”') open = false; else if (c === '"') open = !open;
    if (open || !/[.!?…]/.test(c) && !(/["”)]/.test(c) && /[.!?…]/.test(par[i - 1] ?? ''))) continue;
    if (/[.!?…"”)]/.test(par[i + 1] ?? '')) continue;
    const rest = par.slice(i + 1), next = /^\s+(\S)/.exec(rest);
    if (!next) continue;
    if (!/["“(A-Z0-9•+−]/.test(next[1]) || TITLE.test(par.slice(from, i + 1))) continue;
    out.push(par.slice(from, i + 1).trim()); from = i + 1;
  }
  const last = par.slice(from).trim(); if (last) out.push(last);
  return out;
}
export const paragraphs = (t: string): string[] => t.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
export const wordCount = (t: string): number => t.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** A sentence without its names and figures, as a short number: the same words about another man are the same words. */
function keyOf(x: string): string | undefined {
  const bare = x.replace(/\d[\d,.]*/g, '').replace(/(?<=\S\s)[A-Z][\p{L}'.]*/gu, '').toLowerCase().replace(/[^\p{L} ]/gu, '').replace(/\s+/g, ' ').trim();
  if (bare.split(' ').length < 4) return undefined;
  let h = 2166136261; for (let i = 0; i < bare.length; i++) h = Math.imul(h ^ bare.charCodeAt(i), 16777619);
  return ((h >>> 0) % 60466176).toString(36);
}
export const sentenceKeys = (t: string): string[] => paragraphs(t).flatMap(sentences).map(keyOf).filter((k): k is string => !!k);
/** How much of it, by words, has been read. */
export function knownShare(t: string, known: Set<string>): number {
  let all = 0, had = 0;
  for (const x of paragraphs(t).flatMap(sentences)) { const k = keyOf(x), n = wordCount(x); all += n; if (k && known.has(k)) had += n; }
  return all ? had / all : 0;
}

export const SHORT = 45, LONG = 58;
/** A name that is no more than the first word of its sentence does not count. */
const PROPER = /(?<=[a-z,] )(?!I\b)[A-Z][a-z]{2,}/;
/** Words that may be added so that what the answers speak of has been named. */
const NAMING = 17;
const LEANS = /^["“']?(?:(?:And|But|So|Then|Yet|Or|Nor|For|Now|Still|Therefore|When|If|While|As|After|Before|In|On|At|By|With|Behind|Beside)\s+)?(?:he|she|they|it|his|her|hers|their|theirs|him|them|its|this|that|these|those|both|neither|another|others|the other|the others|one of them|some of them|none|all of them|such|there)\b/i;
const JOINS = /^["“']?(?:And|But|So|Then|Yet|Or|Nor|Therefore|Otherwise|Even so|Besides|Instead|Also|Too|Still|Afterwards|Later|Here|Yes|No|Not|Because)\b/;
const PRONOUN = /\b(?:he|she|they|him|them|his|her|their)\b/i;
const NAMED = /(?<=\S\s)(?:[A-Z][a-z]+|[A-Z]\.|M'\.)|\b(?:man|woman|boy|girl|slave|freedman|client|letter|messenger|mother|father|son|daughter|wife|brother|sister|friend|neighbour|steward|nurse|priest|centurion|soldier|governor|consul|praetor|tribune|merchant|widow)\b/;
const SPEECH_ONLY = /^["“][^"”]*["”]$/;
const STOP = new Set('about after again against along among because been before being between could does down each else ever every from give goes have here himself home into itself just keep know last leave less like make many more most much must never none nothing once only other over quite same send should some such take tell than that their them then there these they thing this those though through till under until upon very want well were what when where which while will with would your yours yourself'.split(' '));
const stem = (w: string): string => w.toLowerCase().replace(/['’]s$/, '').replace(/(?:ing|ed|es|s|e)$/, '');
const contentWords = (t: string): string[] => (t.match(/[\p{L}'’]{4,}/gu) ?? []).filter((w) => !STOP.has(w.toLowerCase())).map(stem);

const METER = /regard for your house stands at|% of seasons on this stretch|^The .* (?:\+|−)\d/;
const FOLDED = /^What passes to you: /;
/** Men to choose from: each keeps his name and the first thing said of him. */
function listed(text: string): string {
  const lines = text.split('\n').map((x) => x.trim()).filter(Boolean), at = lines.findIndex((l) => l.startsWith('•'));
  const item = (l: string) => (l.startsWith('•') ? sentences(l.replace(/;\s.*$/, '.'))[0] : l);
  const head = lines.slice(0, at), lead = head.length > 1 ? head.slice(-1) : head, tail = lines.slice(at).filter((l) => l.startsWith('•') || /\d/.test(l));
  return [...lead, ...tail.map(item)].join('\n');
}
/** What came of a choice, in one line: as much of its beginning as is one breath, whole sentences only. */
export function resultLine(prose: string, limit = 26): string {
  const all = paragraphs(prose).flatMap(sentences); let out = '', n = 0;
  if (wordCount(prose) <= limit + 6) return prose.trim();
  for (const x of all) { const w = wordCount(x); if (out && n + w > limit) break; out += (out ? ' ' : '') + x; n += w; }
  return out;
}
/** The heart of a telling. `choices`: what the answers say, for what they speak of must be known; `known`: what was read. */
export function heartOf(text: string, choices: string[] = [], known?: Set<string>, limit = SHORT): string {
  if (/•/.test(text)) return listed(text);
  const folded = paragraphs(text).filter((p) => FOLDED.test(p)); // figures the window keeps under their own heading
  if (folded.length) return [heartOf(paragraphs(text).filter((p) => !FOLDED.test(p)).join('\n\n'), choices, known, limit), ...folded].join('\n\n');
  const units: { t: string; n: number; par: number; first: boolean; needs: boolean; old: boolean }[] = [];
  paragraphs(text).forEach((p, par) => sentences(p).forEach((t, k) => {
    const before = units[units.length - 1], i = t.search(PRONOUN), name = t.search(NAMED);
    const orphan = i >= 0 && (name < 0 || name > i);
    const key = keyOf(t);
    units.push({ t, n: wordCount(t), par, first: k === 0, needs: !!before && (LEANS.test(t) || JOINS.test(t) || orphan || SPEECH_ONLY.test(t)), old: !!key && !!known?.has(key) });
  }));
  const total = units.reduce((a, u) => a + u.n, 0), fresh = units.some((u) => !u.old);
  // every word of it was read before: one sentence is enough to say which matter this is, the one with this day's figures
  if (known?.size && !fresh && units.length > 1) { const free = units.filter((u) => !u.needs); return (free.find((u) => /\d/.test(u.t) && u.n < 30) ?? free.filter((u) => u.n < 30)[0] ?? units[0]).t; }
  if (total <= LONG && !(fresh && units.some((u) => u.old))) return text.trim();
  const asked = new Set(contentWords(choices.join(' ')));
  const seen = new Set<string>(), value = units.map((u, i) => {
    let v = i === 0 ? 3 : u.first ? 1 : 0;
    for (const w of new Set(contentWords(u.t))) if (asked.has(w) && !seen.has(w)) { seen.add(w); v += 3; }
    if (/\d.*(?:denarii|%|years?|months?|days?|men|chance)|chance|dowry|debt|owes?\b/i.test(u.t)) v += 2;
    if (/\?/.test(u.t)) v += 3; else if (/["“]/.test(u.t)) v += 1;
    if (/\b(?:asks?|wants?|offers?|begs?|must|needs?|demands?|proposes?|would like|will not|is dead|has died|you may|if you|for you to say|your leave)\b/i.test(u.t)) v += 4;
    if (DROP.test(u.t)) v -= 6;
    if (METER.test(u.t)) v -= 4; // a standing figure, which its page has too
    if (i === units.length - 1 && u.n < 14 && units.length > 3 && !/[?\d]/.test(u.t)) v -= 1; // the last dry word
    if (u.old && fresh) v -= 4;
    return v;
  });
  // the opening says who and where; then one unbroken run says what it comes to, and most often that is how it ends
  const sum = (from: number, to: number) => { let v = 0, n = 0; for (let k = from; k <= to; k++) { v += Math.max(value[k], -6); n += units[k].n; } return { v, n }; };
  const idle = (x: string) => METER.test(x) || DROP.test(x), last = idle(units[units.length - 1].t) ? units.length - 2 : units.length - 1, seats = units[0].n > 28 ? limit + 13 : limit + 8;
  let best = { top: -99, open: 0, from: 1, to: 0 };
  for (let open = 0; open <= last; open++) {
    const o = sum(0, open); if (open && o.n > seats) break;
    const rate = (from: number, to: number) => {
      const r = to < from ? { v: 0, n: 0 } : sum(from, to), n = o.n + r.n;
      if (n > seats && to >= from) return;
      const lost = Math.max(0, limit - 12 - n) / 6, jump = to >= from && from > open + 1;
      // a run that leaves words out before it must be able to stand there: not "But…", not a speech whose speaker is gone
      if (jump && (JOINS.test(units[from].t) || SPEECH_ONLY.test(units[from].t) && !units[from].first)) return;
      const top = o.v + r.v + (to === last && to >= from ? 4 : 0) - lost - (jump ? units[from].first && !/\b(?:that|those) (?:man|woman|day|place)\b/.test(units[from].t) ? 0.5 : units[from].needs ? 5 : 1.5 : 0) - (jump && units[from].n < 4 ? 4 : 0) - (jump && /^(?:\S+ ){0,6}(?:it|its|them|there)\b/i.test(units[from].t) ? 3 : 0);
      if (top > best.top) best = { top, open, from, to };
    };
    rate(1, 0);
    for (let from = open + 1; from <= last; from++) for (let to = from; to < units.length; to++) rate(from, to);
  }
  const kept = units.map((_u, k) => k).filter((k) => k <= best.open || k >= best.from && k <= best.to);
  // whoever and whatever the answers speak of was named: "tell the tent about the cat" needs the cat, "beside him" needs a man
  const full = () => kept.reduce((n, k) => n + units[k].n, 0), held = new Set([0]), take = (k: number): void => {
    held.add(k);
    // what says nothing that the answers turn on makes room for it
    const spare = kept.filter((x) => !held.has(x) && value[x] < 4 && !units[x + 1]?.needs).sort((a, b) => value[a] - value[b]), was = [...kept];
    while (full() + units[k].n > limit + NAMING && spare.length) kept.splice(kept.indexOf(spare.shift()!), 1);
    if (full() + units[k].n > limit + NAMING) { kept.splice(0, kept.length, ...was); return; }
    if (!kept.includes(k)) kept.push(k);
    if (units[k].needs && k && !kept.includes(k - 1) && full() + units[k - 1].n <= limit + NAMING) kept.push(k - 1);
    kept.sort((a, b) => a - b);
  };
  if (choices.length) {
    const say = choices.join(' '), has = (k: number, w: string) => new RegExp(`\\b${w}`, 'i').test(units[k].t);
    const things = [...new Set([...say.matchAll(/\b(?:the|a|an|his|her|their|your) ([a-z]{3,})|(?<=[a-z,] )([A-Z][a-z]{2,})/g)].map((m) => m[1] ?? m[2]))].filter((w) => !STOP.has(w.toLowerCase()));
    for (const w of things) if (!kept.some((k) => has(k, w))) { const k = units.findIndex((u, i) => i <= last && has(i, w) && !DROP.test(u.t)); if (k >= 0) take(k); }
    if (/\b(?:him|he|his|her|she)\b/i.test(say) && !kept.some((k) => PROPER.test(units[k].t))) {
      const by = units.map((u, i) => (i <= last && PROPER.test(u.t) ? i : -1)).filter((i) => i >= 0).pop() ?? (kept.some((k) => NAMED.test(units[k].t)) ? -1 : units.findIndex((u, i) => i <= last && NAMED.test(u.t)));
      if (by >= 0) take(by);
    }
  }
  // and the last thing told before he must answer is where the matter stands
  const end = units.findIndex((u) => u.par === units[last].par);
  if (end > 0 && !kept.some((k) => k >= end) && !/^["“]/.test(units[end].t)) { take(end); if (units[end].n < 8 && end < last) take(end + 1); }
  let out = '', par = -1;
  kept.forEach((k) => { out += out ? (units[k].par !== par && units[k].t.startsWith('"') ? '\n\n' : ' ') : ''; out += units[k].t; par = units[k].par; });
  return out;
}
