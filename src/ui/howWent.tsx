// "What they did" (R769): the turn that is over, place by place: what each body of theirs did, what he had ordered there, and the order
// that would have been worth much more, if there was one. For whoever asks. The places without an order are in it too, for it is
// mostly these that lose a day. Of the turn that comes it tells nothing: his next move is his own (R743).
import { useState } from 'preact/hooks';
import { didWords, type Row, type Signed } from '../engine/conquest/drill';
import { Modal } from './common';
import { verbFor } from './practiceSigns';

export interface Went { k: Signed; l: readonly Row[]; /** the chance fell in it */ fell?: true }
const ELSE: Record<string, string> = { reserve: 'the reserve', ride: 'rode there himself', scout: 'rode to look', volley: 'shot', loose: 'let the beasts go', own: 'as they thought best' };
const ordered = (k: Signed, t: string): string => t.split('+').map((a) => (k === 'field' || k === 'sea' ? ELSE[a] : undefined) ?? verbFor(k, a)).join(', ');
export function HowWent({ went, names }: { went: Went; names: readonly string[] }) {
  const [on, setOn] = useState(false), { k, l } = went;
  return <> <button type="button" class="linkish fg-ask" onClick={() => setOn(true)}>What they did</button>{on && <Modal onClose={() => setOn(false)}><h2>The turn that is over</h2>
    <table class="hw"><thead><tr><th /><th>They</th><th>You</th><th>Better</th></tr></thead><tbody>{l.map(([at, act, mine, better]) => <tr key={at}><th scope="row">{names[at]}</th><td>{didWords(k, act).replace(/^they /, '')}</td><td>{mine ? ordered(k, mine) : <i>no order</i>}</td><td>{better ? <b>{verbFor(k, better)}</b> : <span class="hw-ok">little in it</span>}</td></tr>)}</tbody></table>
    <div class="row"><button class="btn primary" data-first onClick={() => setOn(false)}>Back to the battle</button></div></Modal>}</>;
}
