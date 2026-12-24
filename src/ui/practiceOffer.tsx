// Before the first real fight of a kind (R749) he is asked, once and in one quiet line, whether he would like to practise it. It can be
// passed by; the lesson lies over the page, and the fight waits under it as it was.
import { useState } from 'preact/hooks';
import type { Subject } from '../engine/conquest/drill';
import { laurels } from './conquestKeep';
import { PracticePage } from './practice';
import { OFFER, offerOnce } from './practiceKeep';

export function Offer({ k }: { k: Subject }) {
  const [on] = useState(() => offerOnce(k, laurels().length > 0)), [open, setOpen] = useState(false); if (!on) return null;
  return <><p class={k === 'rank' ? 'pr-offer in-head' : 'pr-offer cq-hint'}>{OFFER[k]} <button class="linkish" onClick={() => setOpen(true)}>Practise it first</button></p>{open && <PracticePage over first={k} back={() => setOpen(false)} />}</>;
}
