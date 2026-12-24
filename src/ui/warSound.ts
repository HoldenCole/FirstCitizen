// The sounds of a war (R737), made on the spot like the rest (ui/sound.ts), with the same switch and the same volume: men on
// the march, the horns of each people, iron on iron, oars and a ram going home, fire, a wall that comes down, and a short
// theme for each people. `sing` schedules one on any rig; `cue` plays it for the player; `useHeard` follows the show of a turn.
import { useEffect } from 'preact/hooks';
import type { FoeLook } from '../engine/stage';
import { play, playOn, VOICES, type Rig } from './sound';
import type { Show } from './warPlay';

export type WarCue = 'march' | 'call' | 'clash' | 'shoot' | 'oars' | 'ram' | 'fire' | 'wall' | 'theme';
export const WAR_CUES: readonly WarCue[] = ['march', 'call', 'clash', 'shoot', 'oars', 'ram', 'fire', 'wall', 'theme'];
/** how long each may last, in seconds */
export const CUE_LIMIT: Readonly<Record<WarCue, number>> = { march: 1.9, call: 1.8, clash: 1.7, shoot: 0.9, oars: 1.9, ram: 1.6, fire: 1.9, wall: 2, theme: 5 };
const rnd = (a: number, b: number): number => a + Math.random() * (b - a), hz = (m: number): number => 440 * 2 ** ((m - 69) / 12);

/** A breath of noise through one band: a foot, a wave, a shield, a crackle. `to` is where the band slides. */
function burst(r: Rig, t: number, o: { f: number; to?: number; q?: number; vel: number; len: number; rise?: number; type?: BiquadFilterType; wet?: number; pan?: number }): void {
  const x = r.ctx, s = x.createBufferSource(), b = x.createBiquadFilter(), g = x.createGain(), w = x.createGain(), rise = Math.min(o.rise ?? 0.004, o.len * 0.6);
  s.buffer = r.noise; s.loop = true; b.type = o.type ?? 'bandpass'; b.Q.value = o.q ?? 1; b.frequency.setValueAtTime(o.f, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + o.len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vel, t + rise); g.gain.exponentialRampToValueAtTime(0.0004, t + o.len); w.gain.value = o.wet ?? 0.2;
  s.connect(b); b.connect(g); let out: AudioNode = g; const p = o.pan && typeof x.createStereoPanner === 'function' ? x.createStereoPanner() : undefined; if (p) { p.pan.value = Math.max(-1, Math.min(1, o.pan!)); g.connect(p); out = p; }
  out.connect(r.sfx.dry); out.connect(w); w.connect(r.sfx.send); s.start(t, rnd(0, 1.5)); s.stop(t + o.len + 0.02);
  s.onended = () => { for (const q of [s, b, g, w, ...(p ? [p] : [])]) { try { q.disconnect(); } catch { /* already gone */ } } };
}

type Tune = { root: number; mode: readonly number[]; beat: number; voice: 'horn' | 'lyre'; /** degree, beat, length in beats */ tune: readonly [number, number, number][]; drum: readonly [number, number][]; pitch: number; bright: number };
const DORIAN = [0, 2, 3, 5, 7, 9, 10], HARD = [0, 1, 4, 5, 7, 8, 10], FIVE = [0, 3, 5, 7, 10, 12, 15], LYDIAN = [0, 2, 4, 6, 7, 9, 11], PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];
/** Nothing is left of the music they marched to. These only keep the peoples apart, each by its own scale, pace and instrument. */
export const THEMES: Record<'romans' | 'punic' | 'north' | 'greek' | 'east', Tune> = {
  romans: { root: 50, mode: DORIAN, beat: 0.3, voice: 'horn', tune: [[0, 0, 1], [0, 1.5, 0.5], [4, 2, 2], [3, 4, 1], [4, 5, 1], [7, 6, 2.4], [4, 9, 1], [0, 10, 2.6]], drum: [[0, 1], [2, 0.6], [4, 1], [6, 0.6], [8, 1], [9, 0.5], [10, 1]], pitch: 70, bright: 0.6 },
  punic: { root: 57, mode: HARD, beat: 0.24, voice: 'lyre', tune: [[0, 0, 1], [1, 1, 1], [2, 2, 2], [1, 4, 1], [2, 5, 1], [4, 6, 2], [5, 8, 1], [4, 9, 1], [2, 10, 1], [1, 11, 1], [0, 12, 3]], drum: [[0, 1], [1.5, 0.45], [3, 0.7], [4.5, 0.45], [6, 1], [7.5, 0.45], [9, 0.7], [10.5, 0.45], [12, 1]], pitch: 92, bright: 0.55 },
  north: { root: 43, mode: FIVE, beat: 0.42, voice: 'horn', tune: [[0, 0, 2.4], [2, 2.6, 1], [3, 3.8, 2], [2, 6, 0.8], [0, 7, 2.8]], drum: [[0, 1], [0.5, 0.5], [2, 1], [2.5, 0.5], [4, 1], [4.5, 0.5], [6, 1], [7, 1]], pitch: 56, bright: 0.85 },
  greek: { root: 62, mode: LYDIAN, beat: 0.25, voice: 'lyre', tune: [[4, 0, 1], [3, 1, 1], [4, 2, 2], [6, 4, 1], [7, 5, 2], [4, 7, 1], [2, 8, 1], [3, 9, 1], [1, 10, 1], [0, 11, 3]], drum: [[0, 0.8], [2, 0.4], [4, 0.8], [7, 0.8], [9, 0.4], [11, 0.8]], pitch: 104, bright: 0.7 },
  east: { root: 55, mode: PHRYGIAN, beat: 0.2, voice: 'lyre', tune: [[4, 0, 1], [5, 1, 1], [4, 2, 1], [2, 3, 2], [4, 6, 1], [6, 7, 1], [5, 8, 1], [4, 9, 2], [2, 12, 1], [1, 13, 1], [0, 14, 4]], drum: [[0, 1], [1, 0.35], [1.5, 0.35], [3, 0.7], [4.5, 0.4], [6, 1], [7, 0.35], [7.5, 0.35], [9, 0.7], [10.5, 0.4], [12, 1], [14, 1]], pitch: 78, bright: 0.45 },
};
export const themeOf = (l: FoeLook): keyof typeof THEMES => (l === 'romans' ? 'romans' : l === 'punic' ? 'punic' : l === 'pikes' ? 'greek' : l === 'mailed' || l === 'riders' ? 'east' : 'north');

/** Schedule a cue on a rig at `t`. */
export function sing(r: Rig, k: WarCue, t: number, look: FoeLook = 'romans'): void {
  const d = VOICES.to(r), until = t + CUE_LIMIT[k], { lyre, horn, drum, crowd, clink } = VOICES;
  switch (k) {
    case 'march': for (let i = 0; i < 6; i++) { const at = t + i * 0.28; if (i % 2 === 0) drum(r, d, at, { pitch: i % 4 ? 66 : 58, vel: i % 4 ? 0.22 : 0.34, decay: 0.34, slap: 0.25 }); burst(r, at + 0.012, { f: 260, q: 0.7, vel: 0.2, len: 0.1, type: 'lowpass' }); burst(r, at + 0.05, { f: 5200, q: 2, vel: 0.022, len: 0.09, pan: i % 2 ? 0.3 : -0.3 }); } break;
    case 'call': { const x = themeOf(look), w = (f: number, at: number, len: number, bright: number, vel = 0.2, pan = 0) => horn(r, d, t + at, f, len, { vel, swell: 0.06, bright, pan, until });
      if (x === 'romans') { w(147, 0, 0.2, 0.6); w(220, 0.24, 0.2, 0.6); w(294, 0.48, 0.95, 0.65); }
      else if (x === 'north') { w(73, 0, 1.5, 1, 0.26, -0.25); w(110, 0.3, 1.2, 1, 0.17, 0.25); w(98, 0.75, 0.8, 0.9, 0.14); } // the carnyx, held upright over the heads
      else if (x === 'greek') { for (const [f, at, l] of [[440, 0, 0.12], [440, 0.18, 0.12], [440, 0.36, 0.12], [660, 0.54, 0.7]] as const) w(f, at, l, 0.35, 0.13); } // the straight trumpet
      else if (x === 'punic') { w(175, 0, 0.3, 0.55, 0.18); w(185, 0.34, 0.16, 0.55, 0.18); w(233, 0.54, 0.85, 0.6, 0.18); drum(r, d, t, { pitch: 92, vel: 0.3, decay: 0.3 }); drum(r, d, t + 0.54, { pitch: 92, vel: 0.36, decay: 0.4 }); }
      else { for (let i = 0; i < 12; i++) drum(r, d, t + i * 0.105, { pitch: i % 3 ? 118 : 74, vel: 0.12 + i * 0.022, decay: 0.24, slap: 0.4, pan: i % 2 ? 0.2 : -0.2 }); w(196, 0.6, 1, 0.5, 0.14); } break; }
    case 'clash': crowd(r, d, t, 1.6, { cheer: false, vel: 0.5, swell: 0.2, until }); for (let i = 0; i < 13; i++) { const at = t + rnd(0, 1.35), p = rnd(-0.6, 0.6); if (i % 3) { clink(r, d, at, rnd(760, 1500), rnd(0.035, 0.09)); burst(r, at, { f: rnd(1700, 3600), q: 3, vel: rnd(0.05, 0.13), len: 0.07, pan: p }); } else drum(r, d, at, { pitch: rnd(105, 165), vel: rnd(0.14, 0.26), decay: 0.13, slap: 0.9, pan: p }); } break;
    case 'shoot': for (let i = 0; i < 5; i++) burst(r, t + i * 0.07 + rnd(0, 0.04), { f: rnd(1500, 2100), to: rnd(3400, 4600), q: 2.4, vel: 0.3, len: rnd(0.28, 0.42), rise: 0.09, pan: rnd(-0.5, 0.5) }); for (let i = 0; i < 6; i++) burst(r, t + rnd(0.45, 0.8), { f: rnd(500, 900), q: 2, vel: 0.34, len: 0.05, pan: rnd(-0.5, 0.5) }); break;
    case 'oars': for (let i = 0; i < 3; i++) { const at = t + i * 0.6; drum(r, d, at, { pitch: 88, vel: 0.17, decay: 0.2, slap: 0.2 }); burst(r, at + 0.05, { f: 1300, to: 380, q: 0.8, vel: 0.13, len: 0.42, rise: 0.05 }); burst(r, at + 0.3, { f: 170, to: 240, q: 9, vel: 0.12, len: 0.22, rise: 0.08, pan: 0.2 }); } break;
    case 'ram': drum(r, d, t, { pitch: 44, vel: 0.6, decay: 0.9, slap: 0.8 }); for (let i = 0; i < 5; i++) burst(r, t + i * 0.06 + rnd(0, 0.03), { f: rnd(500, 1300), q: 1.4, vel: 0.24 - i * 0.03, len: rnd(0.07, 0.16), pan: rnd(-0.3, 0.3) }); burst(r, t + 0.12, { f: 900, to: 260, q: 0.6, vel: 0.2, len: 1.1, rise: 0.12, wet: 0.35 }); break;
    case 'fire': burst(r, t, { f: 230, q: 0.6, vel: 0.5, len: 1.8, rise: 0.4, type: 'lowpass' }); burst(r, t, { f: 700, to: 420, q: 0.7, vel: 0.16, len: 1.7, rise: 0.5 }); for (let i = 0; i < 26; i++) burst(r, t + rnd(0.05, 1.7), { f: rnd(1800, 5200), q: 3, vel: rnd(0.12, 0.5), len: rnd(0.012, 0.03), pan: rnd(-0.5, 0.5) }); break;
    case 'wall': burst(r, t, { f: 210, to: 90, q: 0.6, vel: 0.5, len: 1.7, rise: 0.12, type: 'lowpass', wet: 0.4 }); for (let i = 0; i < 9; i++) drum(r, d, t + rnd(0.02, 1.1), { pitch: rnd(48, 96), vel: rnd(0.14, 0.34), decay: rnd(0.15, 0.35), slap: 0.9, pan: rnd(-0.5, 0.5) }); break;
    case 'theme': { const x = THEMES[themeOf(look)], note = (g: number) => x.root + x.mode[((g % 7) + 7) % 7] + 12 * Math.floor(g / 7);
      for (const [g, at, len] of x.tune) if (x.voice === 'horn') horn(r, d, t + at * x.beat, hz(note(g)), len * x.beat, { vel: 0.15, swell: 0.06, bright: x.bright, until }); else { lyre(r, d, t + at * x.beat, note(g), { vel: 0.28, bright: x.bright, until }); if (len >= 2) lyre(r, d, t + at * x.beat + 0.02, note(g) - 12, { vel: 0.16, bright: 0.3, until }); }
      for (const [at, v] of x.drum) drum(r, d, t + at * x.beat, { pitch: x.pitch, vel: v * 0.26, decay: 0.3, slap: 0.35 }); break; }
  }
}
export const cue = (k: WarCue, look?: FoeLook): boolean => playOn(`war-${k}`, CUE_LIMIT[k], k === 'theme' || k === 'call', (r, t) => sing(r, k, t, look));

/** The sounds of a turn as it is shown, moment by moment, and how the day ended once it has been seen. */
export function useHeard(show: Pick<Show<never>, 'now' | 'nth'>, on: Partial<Record<'close' | 'fight' | 'bleed', () => WarCue[]>>, look: FoeLook, over?: 'won' | 'lost'): void {
  useEffect(() => { if (!show.nth) return; if (!show.now) { if (over) play(over === 'won' ? 'victory' : 'defeat'); return; } if (show.now === 'part') return; for (const k of on[show.now]?.() ?? []) cue(k, look); }, [show.now, show.nth]);
}
