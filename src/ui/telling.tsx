// What a window says (R717): its short telling, and the rest behind a quiet "More" for those who like to read. The setting
// "Long tellings" opens every window with all of it.
import { useMemo, useState } from 'preact/hooks';
import type { GameState, PendingEvent } from '../engine/types';
import { shortText } from '../engine/quies';
import { resultLine } from '../engine/brevis';
import { EventText } from './common';
import { store } from './store';

const More = ({ on, set }: { on: boolean; set: (v: boolean) => void }) => <button class="linkish ev-more" aria-expanded={on} onClick={() => set(!on)}>{on ? 'Less' : 'More'}</button>;

/** The words of the matter in hand. `full` is all of it, as the window would print it. */
export function Telling({ s, pe, full, dated }: { s: GameState; pe: PendingEvent; full: string; dated?: string }) {
  const [open, setOpen] = useState<PendingEvent>(), long = store.prefs.longTellings;
  // made once for each scene: what he has read is counted when he answers, and the words must not change under his eyes
  const brief = useMemo(() => (long ? full : shortText(s, pe, full)), [pe, long]);
  const more = open === pe, cut = full.trim().length - brief.length > 60; // a few words more are not worth a press: then all of it stands (R904)
  return <>
    <EventText text={more || !cut ? full : brief} year={s.year} dated={dated} />
    {cut && <More on={more} set={(v) => setOpen(v ? pe : undefined)} />}
  </>;
}
/** What came of it: one line, and the rest for whoever asks. */
export function useShortened(prose: string): [string, preact.JSX.Element | null] {
  const [open, setOpen] = useState<string>(), line = useMemo(() => (store.prefs.longTellings ? prose : resultLine(prose)), [prose, store.prefs.longTellings]);
  const more = open === prose, cut = line !== prose.trim();
  return [more || !cut ? prose : line, cut ? <More on={more} set={(v) => setOpen(v ? prose : undefined)} /> : null];
}
