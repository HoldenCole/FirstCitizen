// Colour the numbers in a result: a gain in green, a loss in red. Stress, enmity, unrest, debt and risk read the other
// way round (a fall is good news). Only signed numbers are marked, so prose like "in 63 BC" is left alone.
export interface Piece { t: string; cls?: 'up' | 'down' }
const NUM = /([+−-]\d+(?:,\d{3})*(?:\.\d+)?(?:[kM]\b|%)?)/g;
const BAD = /\b(stress|enmity|unrest|debts?|risk|suspicion|scandal|infamia|disgust|grievances?|heat|discontent|exposure|anger|envy|hatred|danger|interest owed|arrears|raids?|corruption|(farmers|collectors)['’] grip)\b/i;
/** what another feels for you, or his bond with you: it is your gain when it grows, whoever's it is */
const FELT = /\b(opinion|feelings?|regard|loyalty|bond|standing|goodwill|trust|friendship|affection|respect|memory|relation|house|kin)\b/i;
/** the health of a man who is no enemy is the health of one of yours; and a name on a road is one of your own young's (via.ts);
 *  the yes of a woman's father is what you came for (amor.ts) */
const WELL = /\bhealth\b|['’]s yes\b|\b(?:his|her) name\b|\b(?:her|your|the man['’]s) chance\b/i;
/** whose loss is your gain, said of the thing itself */
const FOE = /\b(enem(y|ies)|rival)(['’]s)?\b/i;
/** Is a change good news? One rule for every line that colours a figure: `what` is the clause the figure stands in. */
export function isGain(what: string, up: boolean): boolean {
  if (FELT.test(what) && !BAD.test(what)) return up;
  if (WELL.test(what) && !FOE.test(what)) return up;
  // a loss to someone else ("his dignitas −10") is not your loss: read it the other way
  const theirs = (/\b(his|her|their)\b/i.test(what) || FOE.test(what)) && !/\b(your|you)\b/i.test(what);
  return up !== (BAD.test(what) !== theirs);
}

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
    out.push({ t: m[1], cls: isGain(ctx, up) ? 'up' : 'down' });
    last = i + m[1].length;
  }
  if (last < text.length) out.push({ t: text.slice(last) });
  return out;
}
