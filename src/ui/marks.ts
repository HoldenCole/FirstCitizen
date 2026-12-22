// Colour the numbers in a result: a gain in green, a loss in red. Stress, enmity, unrest, debt and risk read the other
// way round (a fall is good news). Only signed numbers are marked, so prose like "in 63 BC" is left alone.
export interface Piece { t: string; cls?: 'up' | 'down' }
const NUM = /([+−-]\d+(?:,\d{3})*(?:\.\d+)?%?)/g;
const BAD = /\b(stress|enmity|unrest|debt|risk|suspicion|scandal|infamia|disgust|grievance|heat)\b/i;

export function markup(text: string): Piece[] {
  const out: Piece[] = [];
  let last = 0;
  for (const m of text.matchAll(NUM)) {
    const i = m.index ?? 0;
    const prev = text[i - 1];
    if (prev && /[\w\d]/.test(prev)) continue; // a range like 10-20 or a date, not a change
    if (i > last) out.push({ t: text.slice(last, i) });
    const up = m[1][0] === '+';
    // the clause the number sits in: from the last stop or comma before it to the next one after
    const from = Math.max(text.lastIndexOf('.', i - 1), text.lastIndexOf(',', i - 1), text.lastIndexOf(';', i - 1), text.lastIndexOf('(', i - 1)) + 1;
    const rest = text.slice(i + m[1].length);
    const end = rest.search(/[.,;)]\s|[.,;)]$/);
    const ctx = text.slice(from, i) + (end < 0 ? rest : rest.slice(0, end));
    // a man's opinion of you, his house's too, is yours to win or lose; only what he owns reads the other way
    // a loss to someone else ("his dignitas −10", "her opinion −60") is not your loss: read it the other way
    const theirs = /\b(his|her|their|enemy|enemy's)\b/i.test(ctx) && /\b(dignitas|popularity|influence|prestige|health|strength|money|denarii|clients|standing|numbers|men|legions?)\b/i.test(ctx) && !/\b(your|you)\b/i.test(ctx);
    const bad = BAD.test(ctx) !== theirs;
    out.push({ t: m[1], cls: up !== bad ? 'up' : 'down' });
    last = i + m[1].length;
  }
  if (last < text.length) out.push({ t: text.slice(last) });
  return out;
}
