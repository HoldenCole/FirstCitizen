// What money is called and how it is counted, by the year (R709). The game keeps every sum as one number, in the denarii of
// the late Republic, and only the showing of it turns.
// - From 371 sums are told in gold. Forty of the game's denarii make a solidus, as in engine/follis.ts, so that a rich man's 40,000 is 1,000 pieces;
//   what is worth less than one is told in the small bronze, at the 7,000 nummi for a solidus of Valentinian III's law of 445
//   (Novel 16). The solidus was 1/72 of a pound of gold.
// - The state's money is on the scale of the state's: the game's own number is too small by far. In 157 BC there were some 25
//   million denarii in the temple of Saturn (Pliny, Natural History 33.55); Tiberius left 675 million (Suetonius, Gaius 37),
//   and Antoninus Pius as much (Cassius Dio 74.8); Marcian left 100,000 pounds of gold in the East, 7 million solidi (John the
//   Lydian, On the Magistracies 3.43), and the West after 395 had a small part of that.
// U+2060, which nobody sees, marks a number that has been turned already, for a text may be read through this more than once.
export const GOLD_FROM = 371;
const RATE = 40, SMALL = 175;
export const DONE = '\u2060';
export const inGold = (year: number): boolean => year >= GOLD_FROM;

const short = (n: number): string => {
  if (n >= 10_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 100_000) return `${Math.round(n / 1000)}k`;
  return Math.round(n).toLocaleString('en-US');
};
/** Solidi without the word: whole ones, and halves below ten. */
const gold = (v: number): string => { if (v >= 10) return short(v); const h = Math.round(v * 2), w = Math.floor(h / 2); return h % 2 ? `${w || ''}½` : String(w); };
/** A sum with its coin. */
export function sum(n: number): string {
  if (!n) return '0 solidi';
  if (n < RATE) return `${(Math.round(n) * SMALL).toLocaleString('en-US')} nummi`;
  const g = gold(n / RATE);
  return `${g} ${g === '1' ? 'solidus' : 'solidi'}`;
}
/** A bare number for a table or a tag, whose heading says the coin. */
export function bare(n: number, year: number): string {
  const sign = n < 0 ? '−' : '', a = Math.abs(Math.round(n));
  return sign + (inGold(year) ? `${a && a < RATE / 2 ? '½' : gold(a / RATE)}${DONE}` : short(a));
}

/** How many times the game's number the state's money was. */
export const treasuryScale = (year: number): number => (year < -167 ? 2 : year < -29 ? 5 : year < GOLD_FROM ? 20 : year < 395 ? 0.25 : 0.05);
export const treasuryShown = (n: number, year: number): string => `${n < 0 ? '−' : ''}${short(Math.abs(n) * treasuryScale(year))}${inGold(year) ? DONE : ''}`;

const num = (t: string, k = ''): number => Number(t.replace(/,/g, '')) * (k === 'k' ? 1000 : k === 'M' ? 1_000_000 : 1);
const N = '(\\d[\\d,]*(?:\\.\\d+)?)([kM]?)';
const UNIT = '(?:denarii|denarius|den\\.)(?! of account)';
const STATE = new RegExp(`(\\b[Tt]reasury)(?!${DONE})(\\)?:? )([+−-])${N}(?![\\d%])( denarii)?`, 'g');
const RANGE = new RegExp(`${N}( ?[–-] ?| to | or | and )${N} ${UNIT}`, 'g');
const ONE = new RegExp(`${N} ${UNIT}`, 'g');
const FIRST = new RegExp(`\\b[Dd]enarii ([+−])${N}(?!${DONE}|[\\d,])`, 'g');
const WORDS: Record<string, number> = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, sixteen: 16, eighteen: 18, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const W = Object.keys(WORDS).join('|');
const SPELT = new RegExp(`\\b(${W})(?:[- ](one|two|three|four|five|six|seven|eight|nine))?( hundred)?( thousand)? (?:silver )?(?:denarii|denarius)\\b`, 'gi');
const spelt = (n: number): string => Object.entries(WORDS).find(([k, v]) => v === n && k !== 'a')?.[0] ?? n.toLocaleString('en-US');

/** The same sum stands in the text once more: it goes from a man's own purse to the state, or back, and is one sum in both. */
const ownPurse = (text: string, n: string): boolean => text.replace(/(\b[Tt]reasury)\)?:? [+−-][\d,.]+[kM]?/g, '').split(/[^\d,.kM]+/).some((x) => x.replace(/[,.]+$/, '') === n);
/** A text's sums as they were counted in that year. */
export function coinWords(text: string, year: number): string {
  let t = text;
  if (/reasury/.test(t)) t = t.replace(STATE, (_m, w: string, gap: string, sign: string, n: string, k: string, unit?: string) => `${w}${DONE}${gap}${sign}${short(num(n, k) * (ownPurse(text, n + k) ? (inGold(year) ? 1 / RATE : 1) : treasuryScale(year)))}${unit ? (inGold(year) ? ' solidi' : unit) : ''}`);
  if (!inGold(year) || !/[Dd]enari|den\.|\d\/mo/.test(t)) return t;
  return t
    .replace(RANGE, (_m, a: string, ak: string, mid: string, b: string, bk: string) => (num(a, ak) < RATE ? `${sum(num(a, ak || bk))}${mid}${sum(num(b, bk))}` : `${gold(num(a, ak) / RATE)}${mid}${sum(num(b, bk))}`))
    .replace(/(\d[\d,]*)\/mo(nth)?\b/g, (_m, a: string, long?: string) => `${bare(num(a), year)}/mo${long ?? ''}`)
    .replace(ONE, (_m, a: string, k: string) => sum(num(a, k)))
    .replace(FIRST, (_m, sign: string, a: string, k: string) => { const [v, u] = sum(num(a, k)).split(' '); return `${u[0].toUpperCase()}${u.slice(1)} ${sign}${v}`; })
    .replace(SPELT, (_m, a: string, b: string | undefined, h: string | undefined, th: string | undefined) => {
      const v = (WORDS[a.toLowerCase()] + (b ? WORDS[b.toLowerCase()] : 0)) * (h ? 100 : 1) * (th ? 1000 : 1);
      const s = v < RATE ? `${spelt(v * SMALL)} nummi` : (() => { const g = Math.round(v / RATE); return `${spelt(g)} ${g === 1 ? 'solidus' : 'solidi'}`; })();
      return /^[A-Z]/.test(a) ? s[0].toUpperCase() + s.slice(1) : s;
    })
    .replace(new RegExp(`${DONE}( ?)(?:denarii|den\\.)`, 'g'), `${DONE}$1solidi`)
    .replace(/\b([Dd])enarii(?= [+−][\d,.½]+[kM]?\u2060)/g, (_m, d: string) => (d === 'D' ? 'Solidi' : 'solidi'))
    // what stands after a number set in an element of its own, and the word at the head of a column
    .replace(/^( ?)(?:denarii|den\.)(?![a-z])/, '$1solidi').replace(/^Denarii$/, 'Solidi');
}
