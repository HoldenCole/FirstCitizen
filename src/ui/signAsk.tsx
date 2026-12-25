// "What answers it?" (R768): in a battle, beside the sign of the body that is chosen, and only for him who asks. It opens the table of signs
// that Practice has (R749), at that sign: what it was in ten times, and the order that is mostly good. What this enemy means by it now,
// nobody tells him (R743).
import { useState } from 'preact/hooks';
import { SIGNS, type Signed } from '../engine/conquest/drill';
import { SignTable } from './practiceSigns';

export function SignAsk({ k, sign, here }: { k: Signed; sign?: string; /** what it can be in this battle: elephants, say, are in no table */ here?: string }) {
  const [on, setOn] = useState(false); if (!sign || !(SIGNS[k] as readonly string[]).includes(sign)) return null;
  return <> <button type="button" class="linkish fg-ask" onClick={() => setOn(true)}>What answers it?</button>{on && <span class="modal pr-over"><i class="modal-close" style={{ display: 'none' }} /><SignTable first={k} sign={sign} here={here} back={() => setOn(false)} /></span>}</>;
}
