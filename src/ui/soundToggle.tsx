// The speaker in the top bar. A click steps through everything on → music off → all off; the little arrow beside it
// opens a volume slider. Sound on/off and the volume are the same Prefs as in the Settings window (sound.ts keeps the
// two in step); music on/off is kept by sound.ts.
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { cycleSound, getVolume, onSoundChange, play, setVolume, soundState, type SoundState } from './sound';

/** What the button says, as its tooltip and to a screen reader: the state in words, then what a click will do. */
export const SOUND_TOGGLE_TEXT: Readonly<Record<SoundState, string>> = {
  all: 'Sound on: music and effects. Click to turn the music off.',
  sfx: 'Music off: sound effects only. Click to turn all sound off.',
  off: 'Sound off. Click to turn music and effects on.',
};

/** A speaker in the text colour: two waves (everything on), one (effects only), or a cross (silence). */
export function SpeakerGlyph({ state }: { state: SoundState }) {
  return (
    <svg class="sound-toggle__icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"
      fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3.5 9.5h3.6L12 5.6v12.8l-4.9-3.9H3.5z" fill="currentColor" />
      {state === 'off' ? <path d="M15.8 9.6l4.8 4.8M20.6 9.6l-4.8 4.8" /> : <path d="M15.4 9.3a3.9 3.9 0 0 1 0 5.4" />}
      {state === 'all' ? <path d="M18.1 6.7a7.6 7.6 0 0 1 0 10.6" /> : null}
    </svg>
  );
}

/** The speaker button, and with `volume` (the default) an arrow that opens a volume slider below it. */
export function SoundToggle({ volume = true }: { volume?: boolean }) {
  const [state, setState] = useState<SoundState>(() => soundState());
  const [vol, setVol] = useState(() => getVolume());
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panelId = useId();
  // follow every change, the Settings window's included
  useEffect(() => onSoundChange(() => { setState(soundState()); setVol(getVolume()); }), []);
  // the slider closes on a click elsewhere or on Escape
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away, true);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away, true);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  const text = SOUND_TOGGLE_TEXT[state];
  const pct = Math.round(vol * 100);
  return (
    <div
      ref={root}
      class={`sound-toggle sound-toggle--${state}${open ? ' sound-toggle--open' : ''}`}
      // Enter on these buttons presses them; it must not reach the page's Enter, which ends the month
      onKeyDown={(e) => { if (e.key === 'Enter') e.stopPropagation(); }}
    >
      <button type="button" class="sound-toggle__btn" title={text} aria-label={text}
        onClick={() => { if (cycleSound() === 'all') play('note'); }}>
        <SpeakerGlyph state={state} />
      </button>
      {volume ? (
        <>
          <button type="button" class="sound-toggle__more" title={`Volume: ${pct}%`} aria-label={`Volume: ${pct}%`}
            aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}>
            ▾
          </button>
          <div class="sound-toggle__panel" id={panelId} hidden={!open}>
            <input type="range" class="sound-toggle__volume" min={0} max={100} step={5} value={pct}
              disabled={state === 'off'} aria-label="Volume" aria-valuetext={`${pct}%`}
              onInput={(e) => setVolume(Number((e.currentTarget as HTMLInputElement).value) / 100)}
              onChange={() => play('coin')} />
          </div>
        </>
      ) : null}
    </div>
  );
}
