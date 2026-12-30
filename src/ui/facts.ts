// What a choice may bring, and what came of it, as a short list a reader can take in at a glance: one fact to a line, its
// figure in a column of its own. The engine goes on writing its lines as sentences ("Martial check 64%: dignitas +4;
// otherwise health −15"); here they are taken apart for print, and nothing they say is dropped (tests/r545b.test.ts reads
// every event's line). Whether a change is told in words or in figures is the player's setting: a line is never half one
// and half the other. Pure, no store: the callers pass the setting in.
import { clauseOf, denied, GIFTS, wayOf } from './forkNames';
import { hintWords, sizeWords } from './hintWords';
import { isGain } from './marks';

export interface Fact {
  /** what changes, or a plain statement when there is no `value` */
  label: string;
  value?: string;
  /** what belongs to the figure: "(now 12)", "as a loan" */
  note?: string;
  cls?: 'up' | 'down';
  /** the chance of this one thing, when it has its own */
  odds?: string;
}
export interface Fork { odds: string; other: string; /** what happens in each: "They agree", "They do not" */ name: string; otherName: string; by?: string; /** what the line says of the chance itself: "better with your dignitas" */ aside?: string; /** what the line itself calls the other way: "If it falls flat" */ alt?: string; /** which side is the good one; undefined when it cannot be told */ good?: 'a' | 'b'; a: Fact[]; b: Fact[] }
export type Part = { facts: Fact[] } | { fork: Fork };
export type Mode = 'words' | 'figures';

const NUM = '[+−](?:\\d[\\d,]*(?:\\.\\d+)?½?|½)[kM]?%?';
const ABBR = /(?:^|[\s(“"'‘])(?:[A-Z]['’]?|Cn|Ti|Sp|Ap|Sex|Ser|Mam|Fl|St|Tib|Q|vs|etc)$/;

interface Piece { t: string; sep: string }
/** cut at the marks given, outside brackets and quotations; each piece keeps the mark that ended it */
function cut(text: string, marks: RegExp): Piece[] {
  const out: Piece[] = []; let depth = 0, quoted = false, from = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '(') depth++; else if (c === ')') depth = Math.max(0, depth - 1); else if (c === '“') quoted = true; else if (c === '”') quoted = false; else if (c === '"') quoted = !quoted;
    if (depth || quoted || !marks.test(c) || (text[i + 1] !== ' ' && c !== '·')) continue;
    if (c === '.' && (ABBR.test(text.slice(Math.max(0, i - 6), i)) || !/[A-Z0-9+−“"‘(]/.test(text[i + 2] ?? ''))) continue;
    out.push({ t: text.slice(from, i).trim(), sep: c }); from = i + 2;
  }
  const last = text.slice(from).trim(); if (last) out.push({ t: last, sep: '' });
  return out.filter((p) => p.t);
}
const cap = (t: string): string => t.replace(/^[a-zà-ž]/, (c) => c.toUpperCase());

/** words a name for a thing never has: where one stands before a figure, it is a sentence and stays one */
const SAID = /\b(you|he|she|they|it|we|is|are|was|were|be|and|or|if|will|to|by|costs?|gives?|gains?|loses?|takes?|but|then|than|only|not|worth|comes?|goes|pays?|who|that|more|less|down|up|about|each|every|when|because|as)\b/i;
const NAMEY = /\b(attitude to Rome|(?:regard|opinion|memory|bond|respect|goodwill|trust)(?: for| of| with| towards?)? (?:you and your house|your house|your name|you))\b/gi;
const named = (l: string): boolean => l.length <= 60 && l.split(' ').length <= 9 && /^[A-Za-zÀ-ž'’“"]/.test(l) && !/[:;.!?](?!\w)/.test(l.replace(/\b(?:[A-Z]['’]?|Cn|Ti|Sp|Ap|Sex|Ser|Mam)\./g, '')) && !/^now$/i.test(l) && !/[()]/.test(l.replace(/\([^()]*\)/g, '')) && !SAID.test(l.replace(NAMEY, 'regard').replace(/^(the regard .+) for (you|your house)$/i, '$1'));

const LABEL_FIRST = new RegExp(`^(.+?) (${NUM})(?:( denarii| denarius| quadrigati| nummi| solidi| solidus| points?| more| years?| months?| men| in the elections?| at the polls| at elections))?(?: (\\(.+\\)|now .+|a (?:month|year|season)\\b.*|for .+|in .+|from .+|at .+|each\\b.*|every .*|and [a-z]+))?$`);
const FIGURE_FIRST = new RegExp(`^(${NUM})(?: (.+))?$`);
/** a sum, or a count of things, which stay figures in either language */
const COUNTED = /\b(denarii|money|savings|treasury|share|dowry|loan|price|costs?|chance|odds|votes?|elections?|polls|actions?|(?<!['’]s )men|cohorts?|legions?|ships?|months?|years?|slaves|gladiators|properties|followers|condition|income|rent|debts?|purse|modii|talents)\b/i;

/** One clause as a fact, if it is one. */
export function factOf(raw: string, mode: Mode): Fact | undefined {
  const t = raw.replace(/[.,;]$/, '').trim(); let label = '', num = '', unit = '', note = '';
  // what a mishap may cost at the most
  const most = /^up to (?=[+−]\d)/i.test(t) ? factOf(t.slice(6), mode) : undefined; if (most) return most.label === 'Money' ? { ...most, value: `at most ${most.value}` } : undefined;
  const f = FIGURE_FIRST.exec(t), l = f ? null : LABEL_FIRST.exec(t);
  if (f) {
    num = f[1]; const rest = f[2] ?? '';
    const sum = parse(num) >= 100 && /^(?:now|for certain|by the summer|when\b|from\b|back\b|every (?:January|year)\b)/.test(rest);
    const money = /^(denarii|denarius|quadrigati|nummi|solidi|solidus)\b,?\s*(.*)$/.exec(sum ? `denarii ${rest}` : rest);
    if (money) { if (money[2].length > 46) return undefined; label = 'Money'; unit = ` ${money[1]}`; note = money[2]; }
    else if (!rest) { if (Math.abs(parse(num)) < 100) return undefined; label = 'Money'; }
    else {
      const b = /^(.*?)(?: (\(.+\)|now .+|a (?:month|year|season)\b.*))?$/.exec(rest)!; label = b[1]; note = b[2] ?? '';
      if (/^(to|of|a|an|in|at|on|for|from|by|with|the)\b/i.test(label)) { if (!/^with the /i.test(label) && !/^in the election/i.test(label)) return undefined; label = /^with/i.test(label) ? `standing ${label}` : 'votes in the election'; }
      if (num.endsWith('%')) return undefined;
    }
  } else if (l) { label = l[1]; num = l[2]; unit = l[3] ?? ''; note = l[4] ?? ''; }
  else {
    const c = /^(costs?|price|a fee of|fee) (?:you )?(\d[\d,.½]*[kM]?)( denarii| quadrigati| nummi| solidi| solidus| influence)?(?: ((?:\(|in |a |for |from |out ).{1,46}))?$/i.exec(t); if (!c) return undefined;
    return { label: 'Cost', value: `${c[2]}${c[3] ?? ' denarii'}`, cls: 'down', ...(c[4] ? { note: c[4] } : {}) };
  }
  if (SIGNED.test(label) || !named(label) || note.length > 60) return undefined;
  const up = num[0] === '+', n = parse(num);
  const money = /denari|quadrigati|nummi|solid/.test(unit), keep = mode === 'figures' || SIGNED.test(note) || money || (!!unit && unit !== ' more') || COUNTED.test(label) || label === 'Money' || Math.abs(n) >= 200 || num.endsWith('%') || /[kM.]/.test(num);
  const out: Fact = { label: cap(label), value: keep ? num + unit : sizeWords(label.replace(NAMEY, 'regard').replace(/^(his|her|their|your) /i, ''), Math.abs(n), up), cls: isGain(money && !/debt|owe/i.test(label) ? 'denarii' : label, up) ? 'up' : 'down' };
  // "(15 → 18)" is the same figure told again: with the change in words, it goes
  if (note && !(mode === 'words' && !keep && /^\([+−]?\d+ → [+−]?\d+\)$|^\(now \d+(?:\/\d+)?\)$|^now \d+$/.test(note))) out.note = note;
  return out;
}
const parse = (t: string): number => Number(t.replace(/[^\d.]/g, '')) * (/k/.test(t) ? 1000 : /M/.test(t) ? 1e6 : 1);

const WORDED = /\b(?:a little|far)? ?(?:up|down)\b/g, SIGNED = /[+−]\d/;
/** A sentence with its changes in words, unless some of them can only be figures: then all of it stays in figures. */
const inWords = (t: string): string => { const w = hintWords(t); return SIGNED.test(w) && (w.match(WORDED) ?? []).length > (t.match(WORDED) ?? []).length ? t : w; };

/** a clause and what stands after it in brackets: "the king sends grain (grain +8)" */
function clause(t: string, mode: Mode): Fact[] {
  const one = factOf(t, mode); if (one) return [one];
  const joined = /^(.+),? and (.+?)$/.exec(t);
  if (joined && !/[()]/.test(joined[2])) { const b = factOf(joined[2], mode); if (b) return [...clause(joined[1], mode), b]; }
  // "her house: relation −10", "he takes him instead: his opinion +15"
  const told = /^([^():]+): (.+)$/.exec(t);
  if (told) { const f = factOf(told[2], mode); if (f) return told[1].split(' ').length <= 3 ? [{ ...f, label: `${cap(told[1])}: ${told[2].startsWith(f.label.slice(1), 1) ? told[2].slice(0, f.label.length) : f.label.toLowerCase()}` }] : [...clause(told[1], mode), f]; }
  const own = /^(?:(?:a )?(\d{1,3}%)(?: chance)?(?: that| of|:|,)? )(.+)$/i.exec(t);
  if (own && !/^(to|of|a month|a year|more|less)\b/i.test(own[2])) { const [first, ...rest] = clause(own[2], mode); return [{ ...first, label: cap(first.label), odds: own[1] }, ...rest]; }
  const tail = /^([^()]+?) \(([^()]+)\)$/.exec(t);
  if (tail) { const inner = list(tail[2], mode, true); if (inner) return [...clause(tail[1], mode), ...inner]; }
  return [{ label: cap((mode === 'words' ? inWords(t) : t).replace(/^and /, '')) }];
}
/** Clauses of a sentence. `strict`: only if every one of them is a fact. */
function list(t: string, mode: Mode, strict = false): Fact[] | undefined {
  const bits = cut(t.replace(/\.$/, ''), /[,;]/), out: Fact[] = []; let open = '';
  const flush = (): void => { if (open) { out.push(...clause(open, mode)); open = ''; } };
  for (const bit of bits) {
    // "learning +1, and 40%: oratory +1": each stands on a line of its own, and needs no "and"
    const b = open ? bit : { ...bit, t: bit.t.replace(/^and (?=\S)/, '') };
    const f = factOf(b.t, mode) ?? (/^and /.test(b.t) ? factOf(b.t.slice(4), mode) : undefined), two = f ? undefined : clause(b.t, mode);
    // "his opinion −1, now 99"
    if (/^now [\d,]+(?:\/\d+)?(?:, \w+)?$/.test(b.t) && !open && out.length) { if (mode === 'figures') out[out.length - 1] = { ...out[out.length - 1], note: `(${b.t})` }; continue; }
    // "her father's house +3, when it hears"
    if (!f && !open && out.length && out[out.length - 1].value && !out[out.length - 1].note && /^(?:when|once|after|before|until|while) [^+−\d]{2,40}$/.test(b.t)) { out[out.length - 1] = { ...out[out.length - 1], note: b.t }; continue; }
    if (f) { flush(); out.push(f); } else if (two && two.length > 1 && two.every((x) => x.value) ) { flush(); out.push(...two); } else if (strict) return undefined;
    else { open = open ? `${open}, ${b.t}` : b.t; }
    if (b.sep === ';') flush();
  }
  flush(); return out;
}

const ODDS = /(?:^|(?<=[;.,·:] ?)|(?<=^[^;.]{0,40}[:·] ))((?:(?:(?:an? )?([A-Z]?[a-z]+(?: [a-z]+)?) check:? |(?:Escape|Mercy|Flight|Passes|He yields|He agrees):? ))?(\d{1,3})%(?: chance| _+)?:?,? )/;
const ELSE = /(?:[;.,:—]| —)? (?:otherwise|if not,|if it fails,|failure:|failing[:,]|or else)[,:]? (?:_+ )?/i;
/** the other way told by what goes wrong: "; if they see through it: ...", ". If it falls flat, ..." */
const WRONG = /[;.] (if (?!not\b|(?:he|she) keeps\b|you\b|they do\b|it lands\b)[a-z][^:,;.%_]{2,40})[:,] /i;
const ILL = /\b(die|dies|death|dead|killed|cut down|executed|refus\w+|lost|loses?|fails?|beaten|caught|condemned|denounced|burn\w*|ambush\w*|wound\w*|offended|exile\w*|struck from|worse|angry|turns? on you|robbed|found out|arrested|scar\w*|you pay|laugh\w*|resent\w*|too late)\b/i;
/** The two ways are called good and bad only where the game itself says so: a check of your own gifts, or figures that all
 *  point one way on this side and the other way on that. Anything else is left to the reader. */
const better = (a: Fact[], b: Fact[], rawA: string): boolean => {
  const n = (fs: Fact[], cls: string): number => fs.filter((f) => f.cls === cls).length;
  return n(a, 'up') > 0 && !n(a, 'down') && !ILL.test(rawA) && !n(b, 'up') && n(b, 'down') > 0;
};
/** what holds however the choice falls out, though it is written last */
const ANYWAY = /^(?:in your nature|against your nature|costs? \d|free|you owe|either way|in any case|then you)\b|\beither way\b|\bwill care$/i;

/** The name of a side, when the line itself begins by telling what happens there; the rest of it stays under the name. */
function lift(facts: Fact[]): { name: string; rest: Fact[] } | undefined {
  const i = facts.findIndex((f) => !f.odds && (!f.value || /^[^():]+: /.test(f.label))), f = facts[i]; if (!f || i > 1) return undefined;
  const m = /^([^():;,]+?)(?:: (.+)|,? \((.+)\)|, (.+))?$/.exec(f.label); if (!m) return undefined;
  const bare = (AS_CLAUSE[m[1]] ?? m[1]).replace(/^That /, ''), name = / (?:he|she|they|you) \w+$/.test(bare) ? bare : bare.replace(/^If /, ''), more = m[2] ?? m[3] ?? m[4];
  if (/^It does not end there$/i.test(name) || name.length > 64 || /\d|\b(?:up|down)$/.test(name) || !(clauseOf(name) || OUTCOME.test(name))) return undefined;
  return { name: cap(name), rest: [...facts.slice(0, i), ...(more || f.value ? [{ ...f, label: cap(more ?? '') }] : []), ...facts.slice(i + 1)] };
}
/** one word may be the whole of what happens */
const OUTCOME = /^(?:victory|defeat|acquittal|forgiven|condemned|refused|success)$/i;
const AS_CLAUSE: Record<string, string> = { 'To land': 'It lands', 'To learn': 'You learn', 'No basket': 'There is no basket' };
const NOTHING = /^(?:it goes well|it does not|nothing(?: gained(?: or lost)?)?)$/i;
function namesOf(a: Fact[], b: Fact[], x: { by?: string; good?: 'a' | 'b'; alt?: string; say?: string }): Pick<Fork, 'name' | 'otherName' | 'a' | 'b'> {
  const way = wayOf(x.say), gift = x.by ? GIFTS[x.by] : undefined;
  // a figure alone on the other side is of the thing that stands last on this one: "loyalty +5; otherwise −3"
  const of = [...a].reverse().find((f) => f.value), B = b.map((f) => (of && !f.value && /^[+−]\d[\d,]*%?$/.test(f.label) ? { ...of, value: f.label, cls: isGain(of.label, f.label[0] === '+') ? 'up' as const : 'down' as const } : f));
  const A = way ? undefined : lift(a), O = way ? undefined : lift(B), well = x.good !== 'b';
  const name = way?.[0] ?? A?.name ?? gift?.[0] ?? (well ? 'It goes well' : 'It goes badly');
  const otherName = way?.[1] ?? x.alt?.replace(/^If (.)/, (_m, c: string) => c.toUpperCase()) ?? O?.name ?? (A ? denied(A.name) : gift?.[1]) ?? (well ? 'It goes badly' : 'It goes well');
  // "It does not" is an answer to "It goes well": under any other name it says that there is nothing to lose
  const told = (fs: Fact[]): Fact[] => (fs.length > 1 ? fs.filter((f) => f.value || !NOTHING.test(f.label)) : fs.map((f) => (!f.value && /^it does not$/i.test(f.label) && otherName !== 'It does not' ? { ...f, label: 'Nothing changes' } : f)));
  const rest = told(O && otherName === O.name ? O.rest : B);
  // "It does not 65%" is no name for a side: that side is where nothing comes of it (R834), or the good one, when this one is the javelin (R840)
  if (/^it does not$/i.test(otherName) && !/^it goes well$/i.test(name) || /^it does not$/i.test(otherName) && !rest.length) return { name, otherName: !well || ILL.test(name) || rest.some((f) => f.cls === 'up') && !rest.some((f) => f.cls === 'down') && (a.some((f) => f.cls === 'down') || !a.some((f) => f.cls === 'up')) ? 'It goes well' : 'It fails', a: told(A?.rest ?? a), b: rest.length ? rest : [{ label: 'Nothing changes' }] };
  return { name, otherName, a: told(A?.rest ?? a), b: rest };
}

/** The line under a choice, taken apart: plain facts, and where a die is cast, its two ways. */
export function readChoice(hint: string, mode: Mode, say?: string): Part[] {
  // "becomes −20" is where a thing will stand, and not a loss of twenty (R835)
  const text = hint.replace(/ · /g, '; ').replace(/\s+/g, ' ').replace(/^Safe: /, 'Safe; ').replace(/\bbecomes (?=[−-]\d)/g, 'will stand at ').trim(); if (!text) return [];
  const flat = (t: string): Fact[] => cut(t, /[.;]/).flatMap((p) => list(p.t, mode) ?? []);
  const m = ODDS.exec(shield(text));
  if (m) {
    const at = m.index, start = at + m[1].length, rest = shield(text).slice(start), w = WRONG.exec(rest), o = ELSE.exec(rest), alt = w && (!o || w.index < o.index) ? w : undefined, e = alt ?? o;
    if (e) {
      const told = /(?:^|; |(?<=[a-z\d)])\. )([^;:]{3,40}): $/.exec(text.slice(0, at)), before = text.slice(0, told ? told.index : at).replace(/(?:[;,.:]|,? and)\s*$/, ''), a = text.slice(start, start + e.index); let b = text.slice(start + e.index + e[0].length), after = '';
      // a second die after the first: its own fork
      const next = [...shield(b).matchAll(/[;.] (?=(?:[A-Z]?[a-z]+(?: [a-z]+)? check:? )?\d{1,3}%)/g)].find((x) => ELSE.test(shield(b).slice(x.index + 2)));
      if (next) { after = b.slice(next.index + 2); b = b.slice(0, next.index); }
      const bits = cut(b, /[.;]/); let k = bits.length; while (k > 1 && ANYWAY.test(bits[k - 1].t)) k--;
      const own = bits.slice(0, k), late = bits.slice(k).map((x) => x.t).join('; ');
      const A = flat(a), B = own.flatMap((p) => list(p.t, mode) ?? []), rawB = own.map((x) => x.t).join(' ');
      const n = Number(m[3]), aside = /\(([^()]*)\)/.exec(text.slice(at, start))?.[1] ?? (told ? told[1].replace(/^[A-Z](?=[a-z]+(?: [a-z]|$))/, (c) => c.toLowerCase()) : /^(Escape|Mercy|Flight)\b/.exec(m[1])?.[1].toLowerCase());
      const good = m[2] || better(A, B, a) || (alt && !ILL.test(a)) ? 'a' as const : better(B, A, rawB) ? 'b' as const : undefined;
      const fork: Fork = { odds: `${n}%`, other: `${100 - n}%`, ...namesOf(A, B, { by: m[2] && cap(m[2]), good, alt: alt && cap(alt[1]), say }), ...(m[2] ? { by: cap(m[2]) } : {}), ...(aside ? { aside } : {}), ...(good ? { good } : {}), ...(alt ? { alt: cap(alt[1]) } : {}) };
      const lead = [...flat(before), ...flat(late)];
      // two sides that say the same are no choice of the dice ("50% Stress a little up, 50% Stress a little up", R835)
      const line = (xs: Fact[]): string => xs.map((x) => `${x.label}|${x.value ?? ''}|${x.note ?? ''}`).join(';');
      if (fork.a.length && line(A) === line(B)) return [{ facts: [...lead, ...fork.a] }, ...(after ? readChoice(after, mode) : [])];
      return [...(lead.length ? [{ facts: lead }] : []), { fork }, ...(after ? readChoice(after, mode) : [])];
    }
  }
  return [{ facts: flat(text) }];
}
/** Influence stops at what his rank allows: a choice that promises more of it says so beforehand, and not only after (R849). */
export function atLimit(parts: Part[], full: boolean): Part[] {
  const one = (f: Fact): Fact => (f.label === 'Influence' && f.cls === 'up' && f.value ? { ...f, value: 'at its limit', cls: undefined } : f);
  return full ? parts.map((p) => ('facts' in p ? { facts: p.facts.map(one) } : { fork: { ...p.fork, a: p.fork.a.map(one), b: p.fork.b.map(one) } })) : parts;
}
/** brackets and quotations blanked, so that a chance inside them is not taken for the choice's own */
const shield = (t: string): string => t.replace(/\([^()]*\)/g, (m) => '_'.repeat(m.length)).replace(/“[^”]*”/g, (m) => '_'.repeat(m.length));

/** a fact in one breath: "Clients +5" */
export const figureLine = (f: Fact): string => `${f.odds ? `${f.odds}: ` : ''}${f.label}${f.value ? ` ${f.value}` : ''}${f.note ? ` ${f.note}` : ''}`;
const STILL = /^(?:and )?(?:Dignitas|Popularity|Stress|Health|Influence) can (?:fall no lower|rise no higher)$/;
export interface Outcome { prose: string; facts: Fact[] }
/** What came of it: the telling, and under it the figures. A figure leaves its sentence only from the end of it, or when the
 *  sentence is nothing else, so that what is left still reads. Figures stay figures here, whatever the setting. */
export function readResult(text: string): Outcome {
  const facts: Fact[] = [];
  const paras = text.split(/\n\s*\n/).map((para) => {
    const kept: string[] = [];
    for (const s of cut(para.replace(/\s+/g, ' ').trim(), /[.;]/)) {
      const bits = cut(s.t.replace(/[.]$/, ''), /,/), got: Fact[][] = []; let k = bits.length;
      while (k > 0) {
        const t = bits[k - 1].t.replace(/^and /, ''), f = factOf(t, 'figures');
        if (f) { got.unshift([f]); k--; continue; }
        // ", now 32": it belongs to the figure before it
        if (/^now (?:[−+]?[\d,]+(?:%|\/\d+)?|[a-z ]{1,20} \([\d,]+\))$/.test(t) && k > 1) { const g = factOf(bits[k - 2].t, 'figures'); if (g) { got.unshift([{ ...g, note: `(${t.replace(/ \((\d+)\)$/, ', $1')})` }]); k -= 2; continue; } }
        const tail = /^(.*?) ?\(([^()]+)\)$/.exec(bits[k - 1].t), inner = tail && list(tail[2], 'figures', true);
        if (tail && inner?.length) { got.unshift(inner); if (tail[1]) { bits[k - 1] = { t: tail[1], sep: '' }; const again = factOf(tail[1], 'figures'); if (again) continue; } else k--; }
        // "the king takes it ill: his regard −6": the figure goes to its line, the telling stays
        if (!k) break;
        const told = /^(.+): ([^:]+)$/.exec(bits[k - 1].t), last = told && factOf(told[2], 'figures');
        if (told && last) { got.unshift([last]); bits[k - 1] = { t: told[1], sep: '' }; }
        break;
      }
      facts.push(...got.flat());
      const left = bits.slice(0, k).map((b) => b.t).join(', ');
      // a thing that was at its floor or its roof already did not move, and there is nothing to tell (R854)
      if (left && !STILL.test(left)) kept.push(left + (/[.!?…:]$|[^\w,][”"’]$/.test(left) ? '' : s.sep === ';' && k === bits.length ? ';' : '.'));
    }
    return kept.map((k, i) => (i && /[.!?…][”"’]?$/.test(kept[i - 1]) ? cap(k) : k)).join(' ').replace(/;$/, '.');
  });
  return { prose: paras.filter(Boolean).map(cap).join('\n\n'), facts: summed(facts) };
}
/** the same thing changed twice in one answer (the talk itself, and what was said in it) is one line with the sum of it */
function summed(facts: Fact[]): Fact[] {
  const out: Fact[] = [], parts = (f: Fact): RegExpExecArray | null => (f.note || f.odds ? null : /^([+−])([\d,]+)( denarii| quadrigati| nummi| solidi)?$/.exec(f.value ?? ''));
  const n = (m: RegExpExecArray): number => Number(m[2].replace(/,/g, ''));
  for (const f of facts) {
    const now = parts(f), i = now ? out.findIndex((x) => { const m = parts(x); return !!m && x.label.toLowerCase() === f.label.toLowerCase() && m[1] === now[1] && m[3] === now[3]; }) : -1;
    if (!now || i < 0) {
      const j = now && !now[3] && !/money|savings|treasury/i.test(f.label) ? out.findIndex((x) => { const m = parts(x); return !!m && !m[3] && x.label.toLowerCase() === f.label.toLowerCase(); }) : -1;
      if (j < 0) { out.push(f); continue; }
      const m = parts(out[j])!, d = (m[1] === '+' ? 1 : -1) * n(m) + (now![1] === '+' ? 1 : -1) * n(now!), up = d > 0;
      out[j] = { ...out[j], value: d ? `${up ? '+' : '−'}${Math.abs(d)}` : 'as it was', cls: d ? (isGain(f.label, up) ? 'up' : 'down') : undefined, note: `(${m[1]}${m[2]}, ${now![1]}${now![2]})` }; continue;
    }
    const was = parts(out[i])!; out[i] = { ...out[i], value: `${now[1]}${(n(was) + n(now)).toLocaleString('en-US')}${now[3] ?? ''}` };
  }
  return out;
}

/** Why a choice is shut. "Not enough money" also names the price, read from the line it would have had. */
export function shutLine(why: string, hint: string): string {
  if (!/^not enough money\.?$/i.test(why)) return why;
  const m = /(?:^|[;.,·(] ?)−([\d,.]{1,}½?[kM]?)( solid(?:i|us)| nummi)(?! ?(?:influence|clients))/i.exec(hint) ?? /(?:^|[;.,·(] ?)−([\d,]{3,}[kM]?)(?! ?(?:influence|clients))|(?:costs?|price:?|pay) (?:you )?([\d,]{3,}[kM]?)/i.exec(hint);
  const gold = !!m && /^ (?:solid|nummi)/.test(m[2] ?? ''), sum = gold ? m[1] : m?.[1] ?? m?.[2]; // a hint read in gold already says its coin (data/coinage.ts)
  return sum ? `Not enough money: it costs ${sum.replace(/,$/, '')}${gold ? m![2] : ' denarii'}` : why;
}
