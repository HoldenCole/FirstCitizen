// Sound, made on the spot with the Web Audio API: no files to load. A plucked lyre when something happens, a muted
// gong for the turn of the month, a coin when money comes in, a cornu for war and triumph, a low drum for a death.
// Every sound is short and quiet; it can be turned off in the settings.
import { store } from './store';

export type Cue = 'turn' | 'event' | 'choose' | 'coin' | 'horn' | 'death' | 'fail';
let ctx: AudioContext | undefined;
function audio(): AudioContext | undefined {
  if (typeof window === 'undefined' || !store.prefs.sound) return undefined;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return undefined;
  ctx ??= new AC();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(a: AudioContext, freq: number, at: number, dur: number, type: OscillatorType, gain: number, bend = 1): void {
  const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, a.currentTime + at);
  if (bend !== 1) o.frequency.exponentialRampToValueAtTime(freq * bend, a.currentTime + at + dur);
  const v = gain * store.prefs.volume;
  g.gain.setValueAtTime(0.0001, a.currentTime + at);
  g.gain.exponentialRampToValueAtTime(Math.max(v, 0.0002), a.currentTime + at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + at + dur);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + at); o.stop(a.currentTime + at + dur + 0.05);
}

// a Dorian lyre: D E F G A B C
const LYRE = [293.7, 329.6, 349.2, 392.0, 440.0, 493.9, 523.3];
let lastAt = 0;
export function play(cue: Cue): void {
  const a = audio(); if (!a) return;
  // a result's sound and the next event's lyre would land together: let the lyre wait
  const now = a.currentTime;
  const wait = cue === 'event' && now - lastAt < 0.4 ? 0.5 : 0;
  lastAt = now + wait;
  switch (cue) {
    case 'turn': tone(a, 110, 0, 1.2, 'sine', 0.18, 0.98); tone(a, 220.5, 0, 0.8, 'sine', 0.05); break;
    case 'event': [0, 2, 4].forEach((n, i) => tone(a, LYRE[n], wait + i * 0.07, 0.9, 'triangle', 0.08)); break;
    case 'choose': tone(a, LYRE[4], 0, 0.25, 'triangle', 0.06); break;
    case 'coin': tone(a, 1975, 0, 0.18, 'square', 0.025); tone(a, 2637, 0.06, 0.3, 'sine', 0.04); break;
    case 'horn': [0, 0.28, 0.56].forEach((t, i) => tone(a, i === 2 ? 220 : 165, t, i === 2 ? 0.9 : 0.24, 'sawtooth', 0.04)); break;
    case 'death': tone(a, 73.4, 0, 1.8, 'sine', 0.22, 0.9); tone(a, 73.4, 0.9, 1.8, 'sine', 0.15, 0.9); break;
    case 'fail': tone(a, LYRE[3], 0, 0.4, 'triangle', 0.06); tone(a, LYRE[2] * 0.94, 0.15, 0.6, 'triangle', 0.06); break;
  }
}

/** Pick a sound for a result from what it says: plain words, no hidden state. */
export function cueFor(text: string): Cue {
  if (/\b(dies|died|is dead|death of|you are dead)\b/i.test(text)) return 'death';
  // failure first: "you were not elected" and "your legions are routed" must not sound a fanfare
  if (/\b(not elected|condemned|defeated|routed|you lose|you lost|fails|failed|vetoed|denied|refused)\b/i.test(text)) return 'fail';
  if (/\b(triumph|elected|victory|acquitted|you win|you won)\b/i.test(text)) return 'horn';
  if (/\+[\d,]+ denarii|denarii \+/i.test(text)) return 'coin';
  return 'choose';
}

store.onResult = (text) => play(cueFor(text));
