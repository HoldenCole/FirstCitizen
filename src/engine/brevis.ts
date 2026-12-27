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

export const SHORT = 42, LONG = 54;
/** A name that is no more than the first word of its sentence does not count. */
const PROPER = /(?<=[a-z,] )(?!I\b)[A-Z][a-z]{2,}/;
/** A "he" before anybody is named. */
const orphan = (t: string): boolean => { const i = t.search(PRONOUN), name = t.search(NAMED); return i >= 0 && (name < 0 || name > i); };
/** Words that may be added so that what the answers speak of has been named. */
const NAMING = 15;
/** Up to this it is told whole rather than leave out what an answer speaks of. */
const WHOLE = 62;
/** And a longer one has this many words where fewer leave out such a thing. */
const ROOM = 45;
/** More than this only if the scene cannot be answered without it. */
const MOST = 80;
const LEANS = /^["“']?(?:(?:And|But|So|Then|Yet|Or|Nor|For|Now|Still|Therefore|When|If|While|As|After|Before|In|On|At|By|With|Behind|Beside)\s+)?(?:he|she|they|it|his|her|hers|their|theirs|him|them|its|this|that|these|those|both|neither|another|others|the other|the others|one of them|some of them|none|all of them|such|there)\b/i;
const JOINS = /^["“']?(?:And|But|So|Then|Yet|Or|Nor|Therefore|Otherwise|Even so|Besides|Instead|Also|Too|Still|Afterwards|Later|Here|Yes|No|Not|Because)\b/;
const PRONOUN = /\b(?:he|she|they|him|them|his|her|their)\b/i;
const NAMED = /(?<=\S\s)(?:[A-Z][a-z]+|[A-Z]\.|M'\.)|\b(?:man|woman|boy|girl|slave|freedman|client|letter|messenger|mother|father|son|daughter|wife|brother|sister|friend|neighbour|steward|nurse|priest|centurion|soldier|governor|consul|praetor|tribune|merchant|widow)\b/;
const SPEECH_ONLY = /^["“][^"”]*["”]$/;
const STOP = new Set('about after again against along among because been before being between could does down each else ever every from give goes have here himself home into itself just keep know last leave less like make many more most much must never none nothing once only other over quite same send should some such take tell than that their them then there these they thing this those though through till under until upon very want well were what when where which while will with would your yours yourself'.split(' '));
const stem = (w: string): string => w.toLowerCase().replace(/['’]s$/, '').replace(/(?:ing|ed|es|s|e)$/, '');
const contentWords = (t: string): string[] => (t.match(/[\p{L}'’]{4,}/gu) ?? []).filter((w) => !STOP.has(w.toLowerCase())).map(stem);

// —— what the answers speak of ——
const wordOf = (w: string): string => w.toLowerCase().replace(/['’]s$/, '').replace(/(?:ies|ing|ed|es|s|e|y)$/, '');
const refsIn = (t: string): Set<string> => new Set((t.match(/[\p{L}'’-]+/gu) ?? []).flatMap((w) => [w, ...w.split('-')]).map(wordOf));
const WHICH = /^(?:old|young|other|little|big|small|great|first|second|third|last|dead|new|whole|poor|two|three|four|five|best|same|red|white|black|good|rich|sick|next)$/;
const ANY = new Set('man men way rest matter truth thing things one time day word words name people house room city money sum price cost most others world gods moment right left end nothing whom what that them him her his own not day days month year hand hands head side part half door eyes face mind life work country court company army and but for you your with from who all any they are was has had will would can may let one\'s'.split(' '));
/** Things of which it matters that they were named, though the words are common: only as "the head", "that door". */
const THING = /^(?:head|face|door|hand|name|word)s?$/;
/** A man by all his names, or by his praenomen and one of them. */
const BY_NAME = /\b(?:[A-Z]|Ap|Cn|Sp|Ti|Mam|Ser|Sex|M')\. [A-Z][a-z]{2,}|\b[A-Z][a-z]{2,}(?: [A-Z][a-z]{2,})+|\b(?:Caesar|Cicero|Cato|Pompey|Clodius|Catiline|Hannibal|Nero|Augustus|Constantine)\b/;
const HER = /\bshe\b|\bher\b(?=[,.;:!?]|$| (?:to|for|in|at|and|with|on|from|out|away|go|that|of|if|what|how|the|a)\b)/i, SHE = /\b(?:woman|girl|wife|sister|mother|daughter|queen|widow|lady|bride|aunt|empress|she)\b/i;
const she = (t: string): boolean => SHE.test(t) || /\b[A-Z][a-z]+a\b/.test(t);
const LAST_ASKED = /[^.!?…"“”]*\?(?=["”]?\s*$)/;
/** What a short telling leaves out though the answers speak of it: things and men by name, "him" when nobody was named, and
 *  a question that they reply to ("?"). Read over every scene of the game in tests/r728.test.ts. */
export function lacks(full: string, short: string, choices: string[]): string[] {
  if (short.trim() === full.trim()) return [];
  const all = refsIn(full), has = refsIn(short), out = new Set<string>();
  const want = (w: string) => { const k = wordOf(w); if (k.length > 1 && all.has(k) && !has.has(k)) out.add(w); };
  for (const l of choices) {
    for (const m of l.matchAll(/\b(the|his|her|their|its|that|this|those|these|both|a|an) ([a-z'-]+)(?: ([a-z'-]+))?/gi)) {
      const w = WHICH.test(m[2]) && m[3] ? m[3] : m[2];
      if (w.length > 2 && !WHICH.test(w) && !/^(?:Romans?|Princeps)$/.test(w) && (!ANY.has(w) || THING.test(w) && /^(?:the|that)$/i.test(m[1]))) want(w);
    }
    for (const m of l.matchAll(/(?<=[a-z,] )(?!(?:Romans?|Rome|Princeps|Caesar|Senate|House|Forum|Republic|Greek|Latin)\b)([A-Z][a-z]{2,})/g)) want(m[1]);
  }
  const say = choices.join(' ');
  if (/\b(?:him|he)\b/i.test(say) && BY_NAME.test(full) && !BY_NAME.test(short) && !PROPER.test(short)) out.add('@');
  if (HER.test(say) && !SHE.test(say.replace(/\bshe\b/gi, '')) && she(full) && !she(short)) out.add('@f');
  const q = LAST_ASKED.exec(full.trim())?.[0].trim();
  if (q && !short.includes(q) && !/\?[^?]{0,40}$/.test(short)) out.add('?');
  if (choices.some((l) => /^["“]/.test(l)) && !/["“?]/.test(short) && /["“]/.test(full)) out.add('"'); // he answers what somebody said
  return [...out];
}
function answersFor(t: string, refs: Set<string>, w: string, full: string): boolean {
  if (w === '@') return BY_NAME.test(t);
  if (w === '@f') return she(t);
  if (w === '?') return t.includes(LAST_ASKED.exec(full.trim())![0].trim());
  if (w === '"') return /["“]/.test(t);
  return refs.has(wordOf(w));
}

const METER = /regard for your house stands at|% of seasons on this stretch|^The .* (?:\+|−)\d/;
const FOLDED = /^What passes to you: /;
/** Men to choose from: each keeps his name and the first thing said of him. */
function listed(text: string): string {
  const lines = text.split('\n').map((x) => x.trim()).filter(Boolean), at = lines.findIndex((l) => l.startsWith('•'));
  const item = (l: string) => (l.startsWith('•') ? sentences(l.replace(/;\s.*$/, '.'))[0] : l);
  const head = lines.slice(0, at), lead = head.length > 1 ? head.slice(-1) : head, tail = lines.slice(at).filter((l) => l.startsWith('•') || /\d/.test(l));
  return [...lead, ...tail.map(item)].join('\n');
}
/** What came of a choice, in one line: how it begins and how it ends, whole sentences only. The end is never left out, for that is where it
 *  says whether it went well or ill (R831: a lost lawsuit read like a won one). `end` false: a list of things, of which the first few do. */
export function resultLine(prose: string, limit = 26, end = true): string {
  const all = paragraphs(prose).flatMap(sentences); let out = '', n = 0;
  if (wordCount(prose) <= limit + 6) return prose.trim();
  // what came of it stands first, and what was told besides comes after: the first is not cut up to make room for the second (R849)
  const [head, ...more] = paragraphs(prose); if (end && more.length && wordCount(head) >= 12 && wordCount(head) <= limit + 14) return head;
  if (end && all.length > 1) {
    const last = all[all.length - 1], room = limit - wordCount(last); let i = 1; out = all[0]; n = wordCount(out);
    while (i < all.length - 1 && n + wordCount(all[i]) <= room) { out += ` ${all[i]}`; n += wordCount(all[i++]); }
    // a dozen words are not worth a gap in the telling: then it is told whole
    if (wordCount(prose) - n - wordCount(last) <= 12) return prose.trim();
    return `${out} … ${last}`;
  }
  for (const x of all) { const w = wordCount(x); if (out && n + w > limit) break; out += (out ? ' ' : '') + x; n += w; }
  return out;
}
/** The heart of a telling. `choices`: what the answers say, for what they speak of must be known; `known`: what was read. */
export function heartOf(text: string, choices: string[] = [], known?: Set<string>, limit = SHORT): string {
  if (/•/.test(text)) return listed(text);
  const folded = paragraphs(text).filter((p) => FOLDED.test(p)); // figures the window keeps under their own heading
  if (folded.length) return [heartOf(paragraphs(text).filter((p) => !FOLDED.test(p)).join('\n\n'), choices, known, limit), ...folded].join('\n\n');
  const units: { t: string; n: number; par: number; first: boolean; needs: boolean; old: boolean }[] = [];
  // a speech that runs on into the next paragraph has no closing mark: it gets one, since the two may be parted here
  const shut = (p: string): string => ((p.match(/"/g) ?? []).length % 2 ? `${p}"` : p);
  paragraphs(text).forEach((p, par) => sentences(shut(p)).forEach((t, k) => {
    const before = units[units.length - 1];
        const key = keyOf(t);
    units.push({ t, n: wordCount(t), par, first: k === 0, needs: !!before && (LEANS.test(t) || JOINS.test(t) || orphan(t) || SPEECH_ONLY.test(t)), old: !!key && !!known?.has(key) });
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
  // the opening says who and where; then one unbroken run says what it comes to, and most often that is how it ends. A run
  // that leaves words out before it must be able to stand there: no "he" whose name is gone, not "But…", no speech without
  // its speaker. And whoever and whatever the answers speak of is named, and what they reply to is asked (R728)
  const idle = (x: string) => METER.test(x) || DROP.test(x), last = idle(units[units.length - 1].t) ? units.length - 2 : units.length - 1;
  const lack = choices.length ? lacks(text, '', choices) : [], holds = units.map((u) => { const has = refsIn(u.t); return new Set(lack.filter((w) => answersFor(u.t, has, w, text))); });
  const missed = (l: number[]): number => lack.filter((w) => !l.some((k) => holds[k].has(w))).length;
  const size = (l: number[]): number => l.reduce((n, k) => n + units[k].n, 0);
  const loose = (k: number): number => (!units[k].needs ? units[k].first ? 0.5 : 1.5 : JOINS.test(units[k].t) || SPEECH_ONLY.test(units[k].t) || orphan(units[k].t) ? 9 : 5) + (/^(?:\S+ ){0,3}(?:it|its|them)\b/i.test(units[k].t) ? 3 : 0);
  const worth = (l: number[]): number => {
    const n = size(l); let v = -missed(l) * 22, gaps = 0;
    l.forEach((k, i) => { v += Math.max(value[k], -6); if (k && l[i - 1] !== k - 1) { v -= loose(k) + (units[k].n < 4 ? 4 : 0); gaps++; } });
    return v + (l.includes(last) ? 5 : 0) - Math.max(0, gaps - 1) * 2 - Math.max(0, limit - 12 - n) / 6 - Math.max(0, n - limit - 5) * 0.5 - Math.max(0, n - limit - NAMING) * 1.2;
  };
  const span = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from + 1) }, (_x, i) => from + i);
  let kept = [0], top = worth(kept);
  const tryOn = (l: number[]): void => { if (size(l) > MOST && l.length > 1) return; const v = worth(l); if (v > top) { top = v; kept = l; } };
  for (let open = -1; open <= last; open++) {
    const o = span(0, open); if (size(o) > MOST) break;
    for (let from = open + 1; from < units.length; from++) for (let to = from; to < units.length; to++) { if (size(o) + size(span(from, to)) > MOST) break; if (open >= 0 || !units[from].needs) tryOn([...o, ...span(from, to)]); }
  }
  // what is still not named is put in, with the sentence it leans on, and what can be spared goes out for it
  for (let turn = 0; turn < 6; turn++) {
    const was = top, base = kept;
    for (let k = 0; k < units.length; k++) {
      if (base.includes(k)) { tryOn(base.filter((x) => x !== k)); continue; }
      if (DROP.test(units[k].t)) continue;
      const more = [...base, k, ...(units[k].needs && k && !base.includes(k - 1) ? [k - 1] : [])].sort((x, y) => x - y);
      tryOn(more);
      for (const x of base) tryOn(more.filter((y) => y !== x));
    }
    if (top <= was) break;
  }
  // one speech, which is never cut, may be longer than all that: then it stands with the opening, or by itself
  if (missed(kept)) for (let k = 0; k < units.length; k++) for (const l of units[k].needs && k ? [[0, k], [k - 1, k], [k]] : [[0, k], [k]]) if (new Set(l).size === l.length && missed(l) < missed(kept)) kept = l;
  if (!kept.length || total <= LONG + 5 && size(kept) > total - 12) return text.trim();
  // the opening names the matter, and is put back where there is room for it: "the boy is on his knees", and nobody had said what he broke (R840)
  const head = units[0]; if (!kept.includes(0) && !head.old && head.n >= 5 && !orphan(head.t) && !idle(head.t) && size(kept) + head.n <= WHOLE) kept = [0, ...kept];
  let out = '', par = -1;
  kept.forEach((k) => { out += out ? (units[k].par !== par && units[k].t.startsWith('"') ? '\n\n' : ' ') : ''; out += units[k].t; par = units[k].par; });
  if (choices.length && lacks(text, out, choices).length) { if (total <= WHOLE) return text.trim(); if (limit < ROOM) return heartOf(text, choices, known, ROOM); }
  return out;
}
