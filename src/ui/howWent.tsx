// "What they did" (R769): the turn that is over, place by place: what each body of theirs did, what he had ordered there, and the order
// that would have been worth much more, if there was one. For whoever asks. The places without an order are in it too, for it is
// mostly these that lose a day. Of the turn that comes it tells nothing: his next move is his own (R743).
import { useMemo, useState } from 'preact/hooks';
import type { Worth } from '../engine/conquest/tale';
import { didWords, type Row, type Signed } from '../engine/conquest/drill';
import { Modal } from './common';
import { verbFor } from './practiceSigns';

export interface Went { k: Signed; l: readonly Row[]; /** the chance fell in it */ fell?: true; /** what each place was worth, in points of the chance: reckoned when it is asked for (tale.ts worthOfTurn, R787) */ worth?: () => Worth | undefined }
const ELSE: Record<string, string> = { reserve: 'the reserve', ride: 'rode there himself', scout: 'rode to look', volley: 'shot', loose: 'let the beasts go', own: 'as they thought best' };
const ordered = (k: Signed, t: string): string => t.split('+').map((a) => (k === 'field' || k === 'sea' ? ELSE[a] : undefined) ?? verbFor(k, a)).join(', ');
export function HowWent({ went, names }: { went: Went; names: readonly string[] }) {
  const [on, setOn] = useState(false), { k, l } = went, w = useMemo(() => (on ? went.worth?.() : undefined), [on]);
  // a place where nobody did anything, or where one of the two lay beaten, stands in it too if it moved the chance
  const more = (w?.at ?? []).flatMap((v, i) => (Math.abs(v) >= 1 && !l.some(([at]) => at === i) ? [i] : [])), all: (Row | number)[] = [...l, ...more].sort((a, b) => (typeof a === 'number' ? a : a[0]) - (typeof b === 'number' ? b : b[0]));
  const points = (v: number) => <td class={v > 0 ? 'hw-up' : v < 0 ? 'hw-down' : undefined}>{v > 0 ? `+${v}` : v < 0 ? `\u2212${-v}` : '0'}</td>, head = w ? w.at.reduce((p, v) => p + v, w.rest) : 0;
  return <> <button type="button" class="linkish fg-ask" onClick={() => setOn(true)}>What they did</button>{on && <Modal onClose={() => setOn(false)}><h2>The turn that is over</h2>
    <table class="hw"><thead><tr><th /><th>They</th><th>You</th><th>Better</th>{w && <th>Your chance</th>}</tr></thead><tbody>{all.map((r) => { if (typeof r === 'number') return <tr key={r}><th scope="row">{names[r]}</th><td colSpan={3} />{points(w!.at[r])}</tr>; const [at, act, mine, better] = r; return <tr key={at}><th scope="row">{names[at]}</th><td>{didWords(k, act).replace(/^they /, '')}</td><td>{mine ? ordered(k, mine) : <i>no order</i>}</td><td>{better ? <b>{verbFor(k, better)}</b> : <span class="hw-ok">little in it</span>}</td>{w && points(w.at[at])}</tr>; })}
      {w && <tr class="hw-rest"><th scope="row" colSpan={4}>The hour, and how they stand now</th>{points(w.rest)}</tr>}{w && <tr class="hw-sum"><th scope="row" colSpan={4}>All together</th>{points(head)}</tr>}</tbody></table>
    <div class="row"><button class="btn primary" data-first onClick={() => setOn(false)}>Back to the battle</button></div></Modal>}</>;
}
