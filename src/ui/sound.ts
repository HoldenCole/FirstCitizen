// Sound and music, made on the spot with the Web Audio API: no files to load.
//
// The voices: a plucked lyre (the cithara, by Karplus–Strong), a cornu (the army's horn), a frame drum (tympanum), a
// crowd in the Forum, a coin, a leaf of a wax tablet turned. `play(kind)` sounds a short cue; the music is a quiet bed,
// a drone and a lyre wandering in a mode, whose mode and pace follow the mood of the game (`setMood`).
//
// Browsers forbid sound before the player touches the page, so the AudioContext is made (or resumed) on the first
// pointer or key press, and until then everything here does nothing. Without Web Audio (an old browser, the test
// runner) everything does nothing, and nothing here ever throws.
//
// Sound on/off and the volume are the player's Prefs in the store (store.prefs.sound and store.prefs.volume, the Sound and
// Volume rows of the Settings window). Sound off silences everything, music included. Music on/off is kept here, in
// localStorage under 'first-citizen-sound'.
import type { GameState } from '../engine/types';
import { store } from './store';

export type SoundKind =
  | 'event' | 'good' | 'bad' | 'battle' | 'victory' | 'defeat' | 'coin' | 'month' | 'year'
  | 'election_won' | 'election_lost' | 'death' | 'birth' | 'click'
  /** a single soft pluck: a plain result */
  | 'note';
/** The cue names of the first version of this module, still accepted by `play`. */
export type Cue = 'turn' | 'event' | 'choose' | 'coin' | 'horn' | 'death' | 'fail';
export type Mood = 'peace' | 'war' | 'mourning' | 'triumph';

export const SOUND_KINDS: readonly SoundKind[] = ['event', 'good', 'bad', 'battle', 'victory', 'defeat', 'coin', 'month', 'year', 'election_won', 'election_lost', 'death', 'birth', 'click', 'note'];
export const MOODS: readonly Mood[] = ['peace', 'war', 'mourning', 'triumph'];

/** The same cue is not sounded twice within this many milliseconds. */
export const RATE_LIMIT_MS = 250;
/** How long each cue may last, in seconds (from its first sound to the last source stopping; the reverb rings on). */
export const SOUND_LIMIT: Readonly<Record<SoundKind, number>> = {
  event: 2.5, good: 2.5, bad: 2.5, battle: 2.5, victory: 2.5, defeat: 2.5, coin: 2.5, month: 2.5, year: 2.5,
  election_won: 2.5, election_lost: 2.5, death: 4, birth: 2.5, click: 2.5, note: 2.5,
};

// ————————————————— settings —————————————————

export interface SoundSettings {
  /** short cues: store.prefs.sound, which also silences the music when off */
  sfx: boolean;
  /** the music bed */
  music: boolean;
  /** 0..1: store.prefs.volume */
  volume: number;
}
/** localStorage key of the one setting kept here: { music: boolean } */
export const SOUND_KEY = 'first-citizen-sound';

const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x);
const clamp01 = (x: number): number => clamp(x, 0, 1);
const rnd = (a: number, b: number): number => a + Math.random() * (b - a);
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)];
const mtof = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

function storage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined; // a sandboxed page may refuse even to show its storage
  }
}

function loadMusic(): boolean {
  try {
    const o: unknown = JSON.parse(storage()?.getItem(SOUND_KEY) ?? 'null');
    if (o && typeof o === 'object' && typeof (o as { music?: unknown }).music === 'boolean') return (o as { music: boolean }).music;
  } catch { /* unreadable: music on */ }
  return true;
}

let music = loadMusic();
const listeners = new Set<() => void>();

export const getSfx = (): boolean => store.prefs.sound !== false;
export const getMusic = (): boolean => music;
export const getVolume = (): number => {
  const v = store.prefs.volume;
  return typeof v === 'number' && Number.isFinite(v) ? clamp01(v) : 0.6;
};
export const getSoundSettings = (): SoundSettings => ({ sfx: getSfx(), music, volume: getVolume() });
/** the bed plays when sound is on and music is on */
const musicWanted = (): boolean => getSfx() && music;

/** Call `fn` whenever sound, music or volume changes (from here or from the Settings window); returns the unsubscribe. */
export function onSoundChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
function changed(): void {
  applySettings();
  for (const l of [...listeners]) {
    try { l(); } catch { /* a listener's fault is its own */ }
  }
}

/** Change any of the three: sfx and volume go to the store's Prefs (and so to the Settings window), music is kept here. */
export function setSoundSettings(patch: Partial<SoundSettings>): void {
  const prefs: { sound?: boolean; volume?: number } = {};
  if (typeof patch.sfx === 'boolean' && patch.sfx !== getSfx()) prefs.sound = patch.sfx;
  if (typeof patch.volume === 'number' && Number.isFinite(patch.volume) && clamp01(patch.volume) !== getVolume()) prefs.volume = clamp01(patch.volume);
  const musicChanged = typeof patch.music === 'boolean' && patch.music !== music;
  if (musicChanged) {
    music = patch.music as boolean;
    try { storage()?.setItem(SOUND_KEY, JSON.stringify({ music })); } catch { /* the setting lasts this session */ }
  }
  // the store tells everyone (us included, below) when its Prefs change
  if (prefs.sound !== undefined || prefs.volume !== undefined) store.setPrefs(prefs);
  else if (musicChanged) {
    changed();
    store.emit(); // so that a window drawn from the store (Settings) shows it too
  }
}
/** Sound effects on or off (store.prefs.sound); off silences the music too. */
export const setSfx = (on: boolean): void => setSoundSettings({ sfx: !!on });
/** Music on or off: it fades in over 3 s (once the player has touched the page) and out over 1.5 s. */
export const setMusic = (on: boolean): void => setSoundSettings({ music: !!on });
/** 0..1 (store.prefs.volume) */
export const setVolume = (v: number): void => setSoundSettings({ volume: v });

// the Settings window changes the Prefs directly: follow it
let seen = { sfx: getSfx(), volume: getVolume() };
store.subscribe(() => {
  const now = { sfx: getSfx(), volume: getVolume() };
  if (now.sfx === seen.sfx && now.volume === seen.volume) return;
  seen = now;
  changed();
});

/** What the speaker in the top bar shows: everything, effects without music, or silence. */
export type SoundState = 'all' | 'sfx' | 'off';
export function soundState(s: SoundSettings = getSoundSettings()): SoundState {
  return !s.sfx ? 'off' : s.music ? 'all' : 'sfx';
}
/** Set the speaker's state: 'all' (sound and music on), 'sfx' (music off), 'off' (sound off). */
export function setSoundState(st: SoundState): void {
  if (st === 'off') setSoundSettings({ sfx: false });
  else setSoundSettings({ sfx: true, music: st === 'all' });
}
/** All on → music off → all off → all on. Returns the new state. */
export function cycleSound(): SoundState {
  const next: SoundState = ({ all: 'sfx', sfx: 'off', off: 'all' } as const)[soundState()];
  setSoundState(next);
  return next;
}

// ————————————————— the lyre string (Karplus–Strong) —————————————————

export interface PluckOptions {
  /** length of the buffer in seconds (default: from the decay, at most 2.4 s) */
  seconds?: number;
  /** seconds for the fundamental to fall by 60 dB (default: longer for the low strings) */
  decay?: number;
  /** 0 a soft fingertip on gut … 1 a hard plectrum (default 0.45) */
  brightness?: number;
  /** where the string is plucked, as a fraction of its length (default 0.18) */
  position?: number;
  /** noise in [0, 1) (default Math.random): pass a seeded one for repeatable buffers */
  random?: () => number;
}

/** A gut string's ring: about 3.4 s for the lowest strings, under a second for the highest. */
export function pluckDecay(freq: number): number {
  return clamp(3.4 - Math.log2(Math.max(freq, 1) / 110), 0.9, 3.4);
}

/**
 * One pluck of a lyre string, as samples in [−1, 1]: a burst of softened noise (the string drawn aside by a fingertip,
 * with the grain of the gut) circulating in a delay line one period long, through a gentle low-pass that takes the high
 * harmonics first. A first-order all-pass holds the fraction of a sample, so even the high strings are in tune; the
 * loss per period is set so that the fundamental dies away in `decay` seconds. The buffer fades out at its end and
 * never has a DC offset. Frequencies out of range give silence.
 */
export function karplusStrong(freq: number, sampleRate: number, o: PluckOptions = {}): Float32Array {
  const sr = Number.isFinite(sampleRate) && sampleRate > 0 ? sampleRate : 44100;
  const ok = Number.isFinite(freq) && freq >= 20 && freq <= sr / 8;
  const t60 = Math.max(0.05, Number.isFinite(o.decay) ? (o.decay as number) : pluckDecay(ok ? freq : 220));
  const seconds = clamp(Number.isFinite(o.seconds) ? (o.seconds as number) : Math.min(2.4, 0.75 * t60 + 0.25), 0.02, 10);
  const len = Math.max(1, Math.round(sr * seconds));
  const out = new Float32Array(len);
  if (!ok) return out;
  const random = o.random ?? Math.random;
  const bright = clamp(o.brightness ?? 0.45, 0, 1);

  // the loop's delay, P samples = N in the line + 1 in the low-pass + the all-pass's fraction (kept in 0.1–1.1)
  const P = sr / freq;
  const N = Math.max(4, Math.floor(P - 1.1));
  const frac = P - 1 - N;
  const C = (1 - frac) / (1 + frac);
  // the loop low-pass: three symmetric taps [g, 1−2g, g], one sample of delay at every frequency
  const g = 0.25 - 0.12 * bright;
  const h1 = 1 - 2 * g + 2 * g * Math.cos((2 * Math.PI * freq) / sr); // its gain at the fundamental
  const rho = Math.min(0.99995, Math.pow(0.001, 1 / (freq * t60)) / h1);

  // the excitation, one period long
  const line = new Float32Array(N);
  const M = clamp(Math.round(clamp(o.position ?? 0.18, 0.02, 0.5) * N), 1, N - 1);
  for (let i = 0; i < N; i++) {
    const tri = i < M ? i / M : (N - i) / (N - M);
    line[i] = 0.6 * tri + 0.4 * (random() * 2 - 1);
  }
  // softened forwards and backwards (no phase shift): the softer the touch, the darker the start
  const a = 0.2 + 0.55 * bright;
  for (let pass = 0; pass < 2; pass++) {
    let y = line[N - 1];
    for (let i = 0; i < N; i++) { y += a * (line[i] - y); line[i] = y; }
    y = line[0];
    for (let i = N - 1; i >= 0; i--) { y += a * (line[i] - y); line[i] = y; }
  }
  let mean = 0;
  for (let i = 0; i < N; i++) mean += line[i];
  mean /= N;
  let peak = 0;
  for (let i = 0; i < N; i++) { line[i] -= mean; peak = Math.max(peak, Math.abs(line[i])); }
  if (!(peak > 0)) return out;
  for (let i = 0; i < N; i++) line[i] *= 0.9 / peak;

  // the string
  let idx = 0, p1 = line[N - 1], p2 = line[N - 2], apx = 0, apy = 0;
  for (let n = 0; n < len; n++) {
    const cur = line[idx];
    out[n] = cur;
    const lp = g * cur + (1 - 2 * g) * p1 + g * p2;
    p2 = p1; p1 = cur;
    const ap = C * lp + apx - C * apy;
    apx = lp; apy = ap;
    line[idx] = rho * ap;
    idx = idx + 1 === N ? 0 : idx + 1;
  }
  // no DC: the loop filter's first two taps count two samples twice, which leaves a small offset on a short string
  const R = 1 - (2 * Math.PI * 20) / sr;
  let x1 = 0, y1 = 0;
  peak = 0;
  for (let n = 0; n < len; n++) {
    const x = out[n];
    y1 = x - x1 + R * y1;
    x1 = x;
    out[n] = y1;
    peak = Math.max(peak, Math.abs(y1));
  }
  if (peak > 0.95) for (let n = 0; n < len; n++) out[n] *= 0.95 / peak;
  // a soft start (no click) and a soft end (no cut)
  const fadeIn = Math.min(len, Math.round(sr * 0.0015));
  for (let i = 0; i < fadeIn; i++) out[i] *= i / fadeIn;
  const fadeOut = Math.min(len, Math.round(sr * Math.min(0.3, seconds * 0.25)));
  for (let i = 0; i < fadeOut; i++) out[len - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / fadeOut);
  return out;
}

// ————————————————— the signal chain —————————————————

/** The whole chain on one context: master volume, effects and music buses, a shared reverb, a limiter. */
export interface Rig {
  ctx: BaseAudioContext;
  /** the volume */
  master: GainNode;
  /** fades everything out while the page is hidden */
  pause: GainNode;
  /** effects: voices connect dry to `dry` and, through their own send, to `send` (the reverb) */
  sfx: { dry: GainNode; send: GainNode };
  /** music: voices connect to `input` (which ducks under big cues); `fade` fades the bed and its reverb together */
  music: { input: GainNode; fade: GainNode };
  /** input of the shared reverb */
  reverb: GainNode;
  /** two seconds of white noise */
  noise: AudioBuffer;
  /** Karplus–Strong buffers by pitch */
  plucks: Map<number, AudioBuffer>;
}

const REVERB_SECONDS = 2.2;
const REVERB_RETURN = 0.55;
const MUSIC_SEND = 0.6;
const MAX_PLUCKS = 48;

/** Chrome's compressor adds about +1.7 dB of make-up gain below its threshold (measured): take it back. */
const OUTPUT_TRIM = 0.82;
/** A perceptual taper: the Settings window's Soft (0.3) is about −16 dB, Normal (0.6) about −7 dB, Loud (1) 0 dB. */
const volumeGain = (v: number): number => OUTPUT_TRIM * Math.pow(clamp01(v), 1.5);

/** A hall's answer to a clap: decaying stereo noise that darkens as it fades, after a few early reflections. */
function hallImpulse(ctx: BaseAudioContext, seconds = REVERB_SECONDS): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.max(2, Math.floor(sr * seconds));
  const buf = ctx.createBuffer(2, len, sr);
  const pre = Math.min(len - 1, Math.floor(sr * 0.012));
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    const R = 1 - (2 * Math.PI * 120) / sr; // a DC blocker: the hall answers no rumble
    let lp = 0, x1 = 0, y1 = 0;
    for (let i = pre; i < len; i++) {
      const t = (i - pre) / sr;
      const env = Math.pow(10, (-3 * t) / seconds) * Math.min(1, t / 0.02);
      const a = 0.16 + 0.7 * Math.exp(-t * 2.4);
      lp += a * (Math.random() * 2 - 1 - lp);
      y1 = lp - x1 + R * y1;
      x1 = lp;
      d[i] = clamp(y1 * env, -1, 1); // the DC blocker can overshoot a noise peak; a sample never leaves [−1, 1]
    }
    for (let k = 0; k < 5; k++) {
      const at = pre + Math.floor(sr * rnd(0.006, 0.06));
      if (at < len) d[at] = clamp(d[at] + (Math.random() < 0.5 ? -1 : 1) * (0.32 - k * 0.05), -1, 1);
    }
  }
  return buf;
}

export function createRig(ctx: BaseAudioContext, s: SoundSettings = getSoundSettings()): Rig {
  const gain = (v: number): GainNode => { const n = ctx.createGain(); n.gain.value = v; return n; };
  // a limiter, only for the rare pile-up of cues at full volume
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -4;
  limiter.knee.value = 3;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.25;
  const master = gain(volumeGain(s.volume));
  const pause = gain(1);
  master.connect(pause);
  pause.connect(limiter);
  limiter.connect(ctx.destination);

  const reverb = gain(1);
  const conv = ctx.createConvolver();
  conv.buffer = hallImpulse(ctx);
  const ret = gain(REVERB_RETURN);
  const clean = ctx.createBiquadFilter(); // the hall's low end only muddies the drone
  clean.type = 'highpass';
  clean.frequency.value = 160;
  clean.Q.value = 0.7;
  reverb.connect(conv);
  conv.connect(clean);
  clean.connect(ret);
  ret.connect(master);

  const sfxDry = gain(s.sfx ? 1 : 0);
  const sfxSend = gain(s.sfx ? 1 : 0);
  sfxDry.connect(master);
  sfxSend.connect(reverb);

  const mIn = gain(1);
  const mFade = gain(0);
  const mSend = gain(MUSIC_SEND);
  mIn.connect(mFade);
  mFade.connect(master);
  mFade.connect(mSend);
  mSend.connect(reverb);

  const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  return { ctx, master, pause, sfx: { dry: sfxDry, send: sfxSend }, music: { input: mIn, fade: mFade }, reverb, noise, plucks: new Map() };
}

/** Move a parameter to `v` over `secs` from time `t`, from wherever it is now. */
function ramp(p: AudioParam, v: number, t: number, secs: number): void {
  const hold = (p as AudioParam & { cancelAndHoldAtTime?: (t: number) => void }).cancelAndHoldAtTime;
  if (typeof hold === 'function') hold.call(p, t);
  else { const now = p.value; p.cancelScheduledValues(t); p.setValueAtTime(now, t); }
  p.linearRampToValueAtTime(v, t + Math.max(0.005, secs));
}

/** Where a voice goes: dry into `dry`, and if there is a `wet` input, through a send of its own into the reverb. */
interface Dest { dry: AudioNode; wet?: AudioNode }
const sfxDest = (r: Rig): Dest => ({ dry: r.sfx.dry, wet: r.sfx.send });
const musicDest = (r: Rig): Dest => ({ dry: r.music.input });

/** Connect a voice's last node; returns the nodes made on the way (to disconnect when it ends). */
function route(r: Rig, node: AudioNode, d: Dest, wet: number, pan = 0): AudioNode[] {
  const made: AudioNode[] = [];
  let out = node;
  const ctx = r.ctx as BaseAudioContext & { createStereoPanner?: () => StereoPannerNode };
  if (pan && typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.value = clamp(pan, -1, 1);
    node.connect(p);
    out = p;
    made.push(p);
  }
  out.connect(d.dry);
  if (d.wet && wet > 0) {
    const s = r.ctx.createGain();
    s.gain.value = wet;
    out.connect(s);
    s.connect(d.wet);
    made.push(s);
  }
  return made;
}

/** Once `src` has stopped, unplug the voice so that nothing lingers in the graph. */
function cleanup(src: AudioScheduledSourceNode, nodes: AudioNode[]): void {
  src.onended = () => {
    for (const n of nodes) {
      try { n.disconnect(); } catch { /* already gone */ }
    }
  };
}

function biquad(r: Rig, type: BiquadFilterType, freq: number, q: number): BiquadFilterNode {
  const f = r.ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}

function noiseSource(r: Rig, t: number, dur: number): AudioBufferSourceNode {
  const s = r.ctx.createBufferSource();
  s.buffer = r.noise;
  s.loop = true;
  s.start(t, rnd(0, Math.max(0, r.noise.duration - 0.05)));
  s.stop(t + Math.max(0.01, dur));
  return s;
}

function pluckBuffer(r: Rig, midi: number): AudioBuffer {
  const key = Math.round(midi * 4) / 4;
  const hit = r.plucks.get(key);
  if (hit) {
    r.plucks.delete(key); // the most recent at the end: the oldest is dropped first
    r.plucks.set(key, hit);
    return hit;
  }
  const sr = r.ctx.sampleRate;
  const data = karplusStrong(mtof(key), sr);
  const b = r.ctx.createBuffer(1, data.length, sr);
  b.getChannelData(0).set(data);
  r.plucks.set(key, b);
  if (r.plucks.size > MAX_PLUCKS) {
    const oldest = r.plucks.keys().next();
    if (!oldest.done) r.plucks.delete(oldest.value);
  }
  return b;
}

// ————————————————— the voices —————————————————

interface VoiceOpts {
  vel?: number;
  wet?: number;
  pan?: number;
  /** no source of this voice plays past this time */
  until?: number;
}

/** A lyre string plucked at `t`; returns when it stops. */
function lyre(r: Rig, d: Dest, t: number, midi: number, o: VoiceOpts & { bright?: number } = {}): number {
  const ctx = r.ctx;
  const vel = o.vel ?? 0.4;
  const bright = clamp(o.bright ?? 0.5, 0, 1);
  const buf = pluckBuffer(r, midi);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = Math.pow(2, rnd(-2, 2) / 1200); // no two plucks quite alike
  const f = mtof(midi);
  const lp = biquad(r, 'lowpass', Math.min(9000, f * (3 + 7 * bright) + 700 + 1200 * vel), 0.5);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vel, t + 0.005);
  let end = t + buf.duration;
  if (o.until !== undefined && end > o.until) {
    g.gain.setTargetAtTime(0, Math.max(t + 0.01, o.until - 0.35), 0.08);
    end = Math.max(t + 0.02, o.until);
  }
  src.connect(lp);
  lp.connect(g);
  const made = route(r, g, d, o.wet ?? 0.35, o.pan ?? 0);
  src.start(t);
  src.stop(end);
  cleanup(src, [src, lp, g, ...made]);
  return end;
}

/** The cornu: two detuned saws through a low-pass that opens as the note swells, a lip's scoop up to pitch, vibrato. */
function horn(r: Rig, d: Dest, t: number, freq: number, dur: number, o: VoiceOpts & { swell?: number; bright?: number } = {}): number {
  const ctx = r.ctx;
  if (o.until !== undefined) dur = Math.max(0.05, Math.min(dur, o.until - t - 0.06));
  const vel = o.vel ?? 0.2;
  const swell = Math.min(o.swell ?? 0.09, dur * 0.6);
  const bright = clamp(o.bright ?? 0.5, 0, 1);
  const rel = Math.min(0.22, dur * 0.3);
  const end = t + dur;
  const stop = end + 0.06;
  const lp = biquad(r, 'lowpass', freq * 1.3, 1.1);
  const lo = freq * 1.3;
  const hi = Math.min(8000, freq * (2.6 + 4.5 * bright));
  lp.frequency.setValueAtTime(lo, t);
  lp.frequency.linearRampToValueAtTime(hi, t + swell * 1.3);
  lp.frequency.setTargetAtTime(hi * 0.72, t + swell * 1.3, Math.max(0.05, dur * 0.35));
  lp.frequency.setTargetAtTime(lo, end - rel, rel / 3);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vel, t + swell);
  g.gain.setTargetAtTime(vel * 0.8, t + swell, Math.max(0.05, dur * 0.4));
  g.gain.setTargetAtTime(0, end - rel, rel / 4);
  // vibrato, coming in once the note is steady
  const lfo = ctx.createOscillator();
  lfo.frequency.value = rnd(4.6, 5.6);
  const depth = ctx.createGain();
  depth.gain.setValueAtTime(0, t);
  depth.gain.linearRampToValueAtTime(7, t + Math.min(dur, 0.5));
  lfo.connect(depth);
  const oscs = [-6, 6].map((cents) => {
    const x = ctx.createOscillator();
    x.type = 'sawtooth';
    x.frequency.value = freq;
    x.detune.setValueAtTime(cents - 40, t); // the lips find the note from below
    x.detune.linearRampToValueAtTime(cents, t + Math.min(0.07, dur * 0.5));
    depth.connect(x.detune);
    x.connect(lp);
    return x;
  });
  lp.connect(g);
  const made = route(r, g, d, o.wet ?? 0.4, o.pan ?? 0);
  for (const x of oscs) { x.start(t); x.stop(stop); }
  lfo.start(t);
  lfo.stop(stop);
  cleanup(lfo, [...oscs, lfo, depth, lp, g, ...made]);
  return stop;
}

/** The tympanum: a sine thump that drops in pitch, a quicker overtone of the skin, a short slap of the hand. */
function drum(r: Rig, d: Dest, t: number, o: VoiceOpts & { pitch?: number; decay?: number; slap?: number } = {}): number {
  const ctx = r.ctx;
  const pitch = o.pitch ?? 80;
  const vel = o.vel ?? 0.6;
  const decay = Math.max(0.08, o.decay ?? 0.5);
  const stop = t + decay + 0.03;
  const mix = ctx.createGain();
  const body = ctx.createOscillator();
  body.frequency.setValueAtTime(pitch * 2.2, t);
  body.frequency.exponentialRampToValueAtTime(pitch, t + 0.05);
  const bg = ctx.createGain();
  bg.gain.setValueAtTime(0, t);
  bg.gain.linearRampToValueAtTime(vel, t + 0.004);
  bg.gain.exponentialRampToValueAtTime(0.0004, t + decay);
  body.connect(bg);
  bg.connect(mix);
  const skin = ctx.createOscillator();
  skin.frequency.setValueAtTime(pitch * 1.59 * 1.7, t);
  skin.frequency.exponentialRampToValueAtTime(pitch * 1.59, t + 0.04);
  const sg = ctx.createGain();
  sg.gain.setValueAtTime(0, t);
  sg.gain.linearRampToValueAtTime(vel * 0.3, t + 0.003);
  sg.gain.exponentialRampToValueAtTime(0.0004, t + decay * 0.4);
  skin.connect(sg);
  sg.connect(mix);
  const n = noiseSource(r, t, 0.09);
  const bp = biquad(r, 'bandpass', 1100, 0.9);
  const soft = biquad(r, 'lowpass', 2800, 0.7); // a palm on hide, not a cymbal
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(vel * (o.slap ?? 0.5) * 1.2, t + 0.001);
  ng.gain.exponentialRampToValueAtTime(0.0004, t + 0.08);
  n.connect(bp);
  bp.connect(soft);
  soft.connect(ng);
  ng.connect(mix);
  const made = route(r, mix, d, o.wet ?? 0.25, o.pan ?? 0);
  body.start(t); body.stop(stop);
  skin.start(t); skin.stop(stop);
  cleanup(body, [body, bg, skin, sg, n, bp, soft, ng, mix, ...made]);
  return stop;
}

/** A voice in the crowd crying out: a buzz through the formants of "ah", gliding up and falling back. */
function shout(r: Rig, into: AudioNode, t: number, f0: number, len: number, vel: number): void {
  const ctx = r.ctx;
  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(f0 * 0.86, t);
  o.frequency.linearRampToValueAtTime(f0 * 1.1, t + len * 0.35);
  o.frequency.linearRampToValueAtTime(f0 * 0.9, t + len);
  const f1 = biquad(r, 'bandpass', rnd(700, 820), 6);
  const f2 = biquad(r, 'bandpass', rnd(1100, 1250), 7);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vel, t + len * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0004, t + len);
  o.connect(f1);
  o.connect(f2);
  f1.connect(g);
  f2.connect(g);
  g.connect(into);
  o.start(t);
  o.stop(t + len + 0.02);
  cleanup(o, [o, f1, f2, g]);
}

/** A crowd: noise through the bands of many voices, swelling, rippling, fading; a cheer swells fast and bright. */
function crowd(r: Rig, d: Dest, t: number, dur: number, o: VoiceOpts & { cheer?: boolean; swell?: number } = {}): number {
  const ctx = r.ctx;
  const cheer = o.cheer ?? true;
  if (o.until !== undefined) dur = Math.max(0.1, Math.min(dur, o.until - t - 0.02));
  const vel = o.vel ?? 0.5;
  const swell = Math.min(o.swell ?? (cheer ? 0.3 : 0.9), dur * 0.5);
  const end = t + dur;
  const src = noiseSource(r, t, dur + 0.02);
  const sum = ctx.createGain();
  const bands: [number, number, number][] = cheer
    ? [[480, 1.3, 1], [1050, 1.6, 0.85], [2300, 2, 0.5], [3500, 2.4, 0.22]]
    : [[300, 1.1, 1], [620, 1.4, 0.65], [1150, 1.8, 0.28]];
  const made: AudioNode[] = [src, sum];
  for (const [f, q, a] of bands) {
    const bp = biquad(r, 'bandpass', f * rnd(0.95, 1.05), q);
    const bg = ctx.createGain();
    bg.gain.value = a;
    src.connect(bp);
    bp.connect(bg);
    bg.connect(sum);
    made.push(bp, bg);
  }
  // the hubbub's own flutter
  const am = ctx.createGain();
  am.gain.value = 0.8;
  const lfos = (cheer ? [3.3, 5.2] : [1.7, 2.6]).map((hz, i) => {
    const l = ctx.createOscillator();
    l.frequency.value = hz * rnd(0.9, 1.1);
    const lg = ctx.createGain();
    lg.gain.value = i ? 0.07 : 0.12;
    l.connect(lg);
    lg.connect(am.gain);
    made.push(l, lg);
    return l;
  });
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(vel, t + swell);
  const fadeAt = t + swell + (dur - swell) * (cheer ? 0.45 : 0.25);
  for (let at = t + swell; at < fadeAt;) {
    at = Math.min(fadeAt, at + rnd(0.12, 0.35));
    env.gain.linearRampToValueAtTime(vel * rnd(0.62, 1.05), at);
  }
  env.gain.setTargetAtTime(0, fadeAt, (end - fadeAt) / 6);
  // voices live between a few hundred hertz and a few kilohertz; a band-pass alone lets the hiss through
  const hp = biquad(r, 'highpass', cheer ? 220 : 160, 0.7);
  const lp = biquad(r, 'lowpass', cheer ? 4200 : 1500, 0.7);
  sum.connect(hp);
  hp.connect(lp);
  lp.connect(am);
  am.connect(env);
  made.push(hp, lp, am, env, ...route(r, env, d, o.wet ?? 0.35, o.pan ?? 0));
  if (cheer) {
    for (let i = 0; i < 7; i++) {
      const len = rnd(0.35, 0.8);
      const at = t + rnd(0.05, Math.max(0.1, dur * 0.5));
      if (at + len < end) shout(r, env, at, rnd(190, 380), len, rnd(0.02, 0.045));
    }
  }
  for (const l of lfos) { l.start(t); l.stop(end + 0.02); }
  cleanup(src, made);
  return end + 0.02;
}

/** A coin on a coin: a few inharmonic high partials, gone in a moment. */
function clink(r: Rig, d: Dest, t: number, f0: number, vel: number): number {
  const ctx = r.ctx;
  const parts: [number, number, number][] = [[1, 1, 0.24], [1.47, 0.6, 0.16], [2.09, 0.42, 0.1], [2.76, 0.3, 0.07]];
  const mix = ctx.createGain();
  let stop = t;
  const srcs: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [mix];
  for (const [ratio, amp, dec] of parts) {
    const o = ctx.createOscillator();
    o.frequency.value = f0 * ratio * rnd(0.995, 1.005);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel * amp, t + 0.0015);
    g.gain.exponentialRampToValueAtTime(0.0003, t + dec);
    o.connect(g);
    g.connect(mix);
    o.start(t);
    o.stop(t + dec + 0.02);
    stop = Math.max(stop, t + dec + 0.02);
    srcs.push(o);
    nodes.push(o, g);
  }
  const n = noiseSource(r, t, 0.012);
  const hp = biquad(r, 'highpass', 5000, 0.7);
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(vel * 0.5, t + 0.001);
  ng.gain.exponentialRampToValueAtTime(0.0003, t + 0.01);
  n.connect(hp);
  hp.connect(ng);
  ng.connect(mix);
  nodes.push(n, hp, ng, ...route(r, mix, d, 0.15, rnd(-0.2, 0.2)));
  cleanup(srcs[0], nodes);
  return stop;
}

/** A leaf turned: a brush of noise sweeping up through a band, and the leaf settling. */
function page(r: Rig, d: Dest, t: number, vel: number): number {
  const ctx = r.ctx;
  const dur = 0.24;
  const src = noiseSource(r, t, dur + 0.01);
  const hp = biquad(r, 'highpass', 450, 0.7);
  const bp = biquad(r, 'bandpass', 800, 0.9);
  bp.frequency.setValueAtTime(700, t);
  bp.frequency.exponentialRampToValueAtTime(3000, t + dur * 0.6);
  bp.frequency.exponentialRampToValueAtTime(1600, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vel, t + 0.05);
  g.gain.linearRampToValueAtTime(vel * 0.45, t + 0.13);
  g.gain.exponentialRampToValueAtTime(0.0003, t + dur);
  const top = biquad(r, 'lowpass', 6500, 0.7);
  src.connect(hp);
  hp.connect(bp);
  bp.connect(top);
  top.connect(g);
  const made = route(r, g, d, 0.12, rnd(-0.15, 0.15));
  // the leaf settles
  const t2 = t + 0.17;
  const s2 = noiseSource(r, t2, 0.06);
  const lp2 = biquad(r, 'bandpass', 1100, 1.2);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0, t2);
  g2.gain.linearRampToValueAtTime(vel * 0.4, t2 + 0.005);
  g2.gain.exponentialRampToValueAtTime(0.0003, t2 + 0.05);
  s2.connect(lp2);
  lp2.connect(g2);
  g2.connect(g);
  cleanup(src, [src, hp, bp, top, g, s2, lp2, g2, ...made]);
  return Math.max(t + dur + 0.01, t2 + 0.06);
}

/** A button: the faintest tick. */
function tick(r: Rig, d: Dest, t: number, vel: number): number {
  const ctx = r.ctx;
  const o = ctx.createOscillator();
  o.frequency.value = 1900;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vel, t + 0.001);
  g.gain.exponentialRampToValueAtTime(0.0002, t + 0.025);
  o.connect(g);
  const made = route(r, g, d, 0, 0);
  o.start(t);
  o.stop(t + 0.03);
  cleanup(o, [o, g, ...made]);
  return t + 0.03;
}

// ————————————————— modes and moods —————————————————

const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];
const AEOLIAN = [0, 2, 3, 5, 7, 8, 10];
const MIXOLYDIAN = [0, 2, 4, 5, 7, 9, 10];

/** The pitch (MIDI) of a scale degree: 0 the tonic, 7 its octave, −3 the fifth below. */
const degree = (root: number, mode: readonly number[], deg: number): number => root + mode[((deg % 7) + 7) % 7] + 12 * Math.floor(deg / 7);

export interface MoodDef {
  /** the lyre's tonic (MIDI) and mode */
  root: number;
  mode: readonly number[];
  /** the drone's root (MIDI); its fifth sounds with it */
  drone: number;
  droneLevel: number;
  /** seconds of one slow breath of the drone */
  breath: number;
  /** seconds between phrases */
  gap: [number, number];
  /** chance that a phrase is a figure of several notes, and how many */
  figure: number;
  figLen: [number, number];
  /** seconds between the notes of a figure */
  step: number;
  vel: [number, number];
  bright: number;
  /** the lowest and highest degree the melody may reach */
  low: number;
  high: number;
  /** a pulse on the drum: seconds per beat and the weight of each beat of the bar */
  drum?: { beat: number; pitch: number; bar: readonly number[]; chance: number };
  /** a horn swelling now and then: seconds between swells */
  horn?: [number, number];
  /** a tune of its own, of which a part comes back now and then instead of a wandering phrase: degree, beat, length in beats */
  tune?: { notes: readonly (readonly [number, number, number])[]; beat: number; chance: number; voice: 'horn' | 'lyre' };
}
/** What is played over the mood of the house while a war is on the screen (ui/warSound.ts bedOf). Of the same `key` it changes without a break. */
export interface Over { key: string; def: MoodDef }

const MOOD_DEFS: Record<Mood, MoodDef> = {
  // the Dorian of the citharists, unhurried
  peace: { root: 62, mode: DORIAN, drone: 38, droneLevel: 1, breath: 11, gap: [2, 6], figure: 0.35, figLen: [2, 2], step: 0.3, vel: [0.22, 0.36], bright: 0.45, low: -4, high: 8 },
  // lower and darker, a march on the drum, the cornu swelling now and then
  war: { root: 57, mode: PHRYGIAN, drone: 33, droneLevel: 0.9, breath: 8, gap: [2.5, 5.5], figure: 0.3, figLen: [2, 3], step: 0.26, vel: [0.2, 0.32], bright: 0.4, low: -3, high: 7, drum: { beat: 0.82, pitch: 68, bar: [1, 0, 0.55, 0.25], chance: 1 }, horn: [12, 26] },
  // slow, minor, sparse
  mourning: { root: 62, mode: AEOLIAN, drone: 38, droneLevel: 0.8, breath: 16, gap: [4, 9], figure: 0.15, figLen: [2, 2], step: 0.45, vel: [0.16, 0.26], bright: 0.25, low: -5, high: 4 },
  // bright, quick figures, the drum now and then
  triumph: { root: 62, mode: MIXOLYDIAN, drone: 38, droneLevel: 1, breath: 9, gap: [1.2, 3.5], figure: 0.6, figLen: [2, 4], step: 0.17, vel: [0.17, 0.27], bright: 0.6, low: -3, high: 10, drum: { beat: 0.6, pitch: 86, bar: [1, 0, 0.5, 0], chance: 0.45 }, horn: [20, 40] },
};

const DRONE_LEVEL = 0.095;
/** the whole bed, at full volume about −24 LUFS in peace (−27 in mourning) */
const MUSIC_LEVEL = 1.4;
const MUSIC_DRUM = 0.26;
const MUSIC_HORN = 0.062;

/** The good chord of a mode: its tonic triad if that is major, else the major triad on its third. */
const goodDegrees = (m: readonly number[]): number[] => (m[2] === 4 ? [0, 2, 4] : [2, 4, 6]);
/** A falling minor second (a mode with one) or a falling minor third, landing on the tonic or the fifth. */
const badDegrees = (m: readonly number[]): number[] => (m[1] === 1 ? [1, 0] : m[2] === 3 ? [2, 0] : [-1, -3]);

// ————————————————— the cues —————————————————

const LEGACY: Record<Cue, SoundKind | 'turn'> = { turn: 'turn', event: 'event', choose: 'note', coin: 'coin', horn: 'victory', death: 'death', fail: 'bad' };
function resolveKind(k: SoundKind | Cue): SoundKind {
  const x = (LEGACY as Record<string, SoundKind | 'turn' | undefined>)[k] ?? (k as SoundKind);
  if (x !== 'turn') return x;
  // the first version sounded one cue at every month's end: a new year now gets its own
  const g = store.game;
  return g && !g.gameOver && g.month === 0 ? 'year' : 'month';
}

/** The harmonic series of a natural horn whose fourth harmonic lies between 110 and 220 Hz, in the mood's key. */
function hornSeries(root: number): (h: number) => number {
  let f = mtof(root) / 4;
  while (f * 4 >= 220) f /= 2;
  while (f * 4 < 110) f *= 2;
  return (h: number) => f * h;
}

/** Schedule cue `kind` at `t` on any rig (a live one, or an OfflineAudioContext's): no settings, no rate limit. */
export function scheduleSound(r: Rig, kind: SoundKind | Cue, t = r.ctx.currentTime, mood: Mood = currentMood): void {
  const k = resolveKind(kind);
  const until = t + SOUND_LIMIT[k];
  const d = sfxDest(r);
  const m = MOOD_DEFS[mood];
  const note = (deg: number) => degree(m.root, m.mode, deg);
  const H = hornSeries(m.root);
  switch (k) {
    case 'event': // two soft notes, a fourth apart
      lyre(r, d, t, note(-3), { vel: 0.6, bright: 0.45, pan: -0.15, until });
      lyre(r, d, t + 0.15, note(0), { vel: 0.68, bright: 0.45, pan: 0.15, until });
      break;
    case 'note':
      lyre(r, d, t, note(pick([0, 2, 4])), { vel: 0.55, bright: 0.4, until });
      break;
    case 'good': // a major third and fifth, rising
      goodDegrees(m.mode).forEach((g, i) => lyre(r, d, t + i * 0.1, note(g), { vel: 0.42 + i * 0.05, bright: 0.55, pan: -0.2 + i * 0.2, until }));
      break;
    case 'bad': // falling, low and dark
      badDegrees(m.mode).forEach((g, i) => lyre(r, d, t + i * 0.24, note(g - 7), { vel: 0.46 - i * 0.04, bright: 0.18, until }));
      break;
    case 'battle': { // the cornu sounds the advance
      const call: [number, number, number][] = [[4, 0, 0.2], [6, 0.24, 0.2], [8, 0.48, 1.0]];
      for (const [h, at, len] of call) horn(r, d, t + at, H(h), len, { vel: 0.25, swell: 0.07, bright: 0.65, until });
      break;
    }
    case 'victory': {
      const call: [number, number, number][] = [[4, 0, 0.16], [6, 0.18, 0.16], [8, 0.36, 0.16], [8, 0.54, 0.9]];
      for (const [h, at, len] of call) horn(r, d, t + at, H(h), len, { vel: 0.23, swell: 0.06, bright: 0.7, pan: -0.1, until });
      crowd(r, d, t + 0.35, 2.1, { cheer: true, vel: 0.85, swell: 0.35, pan: 0.1, until });
      break;
    }
    case 'defeat':
      drum(r, d, t, { pitch: 58, vel: 0.42, decay: 0.9, slap: 0.3 });
      drum(r, d, t + 0.55, { pitch: 54, vel: 0.3, decay: 0.9, slap: 0.2 });
      [4, 2, 0, -3].forEach((g, i) => lyre(r, d, t + 0.3 + i * 0.28, note(g - 7), { vel: 0.48 - i * 0.04, bright: 0.15, until }));
      break;
    case 'coin':
      { const f0 = rnd(2300, 2800); clink(r, d, t, f0, 0.46); clink(r, d, t + rnd(0.06, 0.1), f0 * rnd(0.9, 0.96), 0.27); }
      break;
    case 'month':
      page(r, d, t, 0.46);
      break;
    case 'year': // a phrase falling home to the tonic
      [4, 3, 1, 0].forEach((g, i) => lyre(r, d, t + i * 0.2, note(g), { vel: i === 3 ? 0.6 : 0.5, bright: 0.45, pan: 0.2 - i * 0.12, until }));
      break;
    case 'election_won':
      crowd(r, d, t, 2.3, { cheer: true, vel: 0.55, swell: 0.3, until });
      [...goodDegrees(m.mode), goodDegrees(m.mode)[0] + 7].forEach((g, i) => lyre(r, d, t + 0.15 + i * 0.11, note(g), { vel: 0.38 + i * 0.04, bright: 0.6, pan: -0.25 + i * 0.16, until }));
      break;
    case 'election_lost':
      crowd(r, d, t, 2.4, { cheer: false, vel: 0.8, swell: 0.6, until });
      badDegrees(m.mode).forEach((g, i) => lyre(r, d, t + 0.5 + i * 0.3, note(g - 7), { vel: 0.35, bright: 0.15, until }));
      break;
    case 'death': // slow strokes of the drum, and a low phrase falling
      [0, 1.15, 2.3].forEach((at, i) => drum(r, d, t + at, { pitch: 56, vel: 0.53 - i * 0.09, decay: 1.2, slap: 0.12, wet: 0.35 }));
      [-3, -5, -6, -7].forEach((g, i) => lyre(r, d, t + 0.4 + i * 0.5, note(g), { vel: 0.45, bright: 0.15, until }));
      break;
    case 'birth': // high and gentle
      [...goodDegrees(m.mode), goodDegrees(m.mode)[0] + 7].forEach((g, i) => lyre(r, d, t + i * 0.13, note(g + 7), { vel: 0.48, bright: 0.5, pan: -0.3 + i * 0.2, until }));
      break;
    case 'click':
      tick(r, d, t, 0.145);
      break;
  }
}

// ————————————————— the music bed —————————————————

interface Drone {
  release(at: number, fade: number): void;
}

/** Root and fifth: a sine on the root and soft saws through a slowly moving low-pass, breathing in and out. */
function makeDrone(r: Rig, m: MoodDef, at: number, fade: number): Drone {
  const ctx = r.ctx;
  const f0 = mtof(m.drone);
  const out = ctx.createGain();
  out.gain.setValueAtTime(0, at);
  out.gain.linearRampToValueAtTime(DRONE_LEVEL * m.droneLevel, at + fade);
  const breath = ctx.createGain();
  breath.gain.value = 0.75;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 1 / m.breath;
  const lg = ctx.createGain();
  lg.gain.value = 0.25;
  lfo.connect(lg);
  lg.connect(breath.gain);
  const lp = biquad(r, 'lowpass', f0 * 4, 0.6);
  const lfo2 = ctx.createOscillator();
  lfo2.frequency.value = 1 / (m.breath * 1.7);
  const lg2 = ctx.createGain();
  lg2.gain.value = f0 * 1.4;
  lfo2.connect(lg2);
  lg2.connect(lp.frequency);
  const sine = ctx.createOscillator();
  sine.frequency.value = f0;
  const sg = ctx.createGain();
  sg.gain.value = 0.5;
  sine.connect(sg);
  sg.connect(breath);
  const srcs: OscillatorNode[] = [sine, lfo, lfo2];
  const nodes: AudioNode[] = [out, breath, lg, lp, lg2, sg];
  for (const [ratio, cents, level] of [[1, -4, 0.2], [1, 5, 0.2], [1.5, -3, 0.14], [1.5, 4, 0.14]] as const) {
    const s = ctx.createOscillator();
    s.type = 'sawtooth';
    s.frequency.value = f0 * ratio;
    s.detune.value = cents;
    const g = ctx.createGain();
    g.gain.value = level;
    s.connect(g);
    g.connect(lp);
    srcs.push(s);
    nodes.push(g);
  }
  lp.connect(breath);
  breath.connect(out);
  out.connect(r.music.input);
  for (const s of srcs) s.start(at);
  return {
    release(t: number, f: number) {
      ramp(out.gain, 0, t, f);
      for (const s of srcs) s.stop(t + f + 0.05);
      cleanup(srcs[0], [...srcs, ...nodes]);
    },
  };
}

export const FADE_IN = 3;
export const FADE_OUT = 1.5;
/** seconds over which the drone of one mood gives way to the next */
const CROSSFADE = 2.5;
/** A note due this long before the end of a tick's window is late (live, the window ends 1.2 s ahead: 0.3 s late). */
const LATE = 1.5;

/** The generative bed. `tick(until)` schedules everything due before `until`; live, a timer calls it a second ahead. */
export class MusicBed {
  readonly r: Rig;
  mood: Mood;
  running = false;
  private deg = 0;
  private nextNote = 0;
  private nextBeat = Infinity;
  private beat = 0;
  private barOn = true;
  private nextHorn = Infinity;
  private drone?: Drone;
  private over?: Over;
  private last = -1;

  constructor(r: Rig, mood: Mood = 'peace', over?: Over) {
    this.r = r;
    this.mood = mood;
    this.over = over;
  }
  private get def(): MoodDef { return this.over?.def ?? MOOD_DEFS[this.mood]; }

  start(at: number, fade = FADE_IN): void {
    if (this.running) return;
    this.running = true;
    ramp(this.r.music.fade.gain, MUSIC_LEVEL, at, fade);
    this.begin(at, fade);
    this.nextNote = at + rnd(0.6, 1.6);
  }

  stop(at: number, fade = FADE_OUT): void {
    if (!this.running) return;
    this.running = false;
    ramp(this.r.music.fade.gain, 0, at, fade);
    this.drone?.release(at, fade);
    this.drone = undefined;
  }

  setMood(mood: Mood, at: number): void {
    if (mood === this.mood || !MOOD_DEFS[mood]) return;
    this.mood = mood;
    if (!this.over) this.turn(at);
  }
  /** a war is on the screen, or is gone from it */
  setOver(over: Over | undefined, at: number): void {
    const same = this.over?.key === over?.key;
    this.over = over;
    if (!same) this.turn(at);
  }
  private turn(at: number): void {
    if (!this.running) return;
    this.drone?.release(at, CROSSFADE);
    this.begin(at, CROSSFADE);
    this.nextNote = Math.min(this.nextNote, at + rnd(0.8, 2));
  }

  tick(until: number): void {
    if (!this.running) return;
    const m = this.def;
    const d = musicDest(this.r);
    // after a stall (a long month's end, a tab put to sleep) what is already late is skipped, not crammed in at once
    const late = until - LATE;
    if (this.nextNote < late) this.nextNote = late + rnd(0.4, 1);
    if (m.drum && this.nextBeat < late) {
      const skip = Math.ceil((late - this.nextBeat) / m.drum.beat);
      this.nextBeat += skip * m.drum.beat;
      this.beat += skip;
    }
    if (this.nextHorn < late) this.nextHorn = late + rnd(1, 4);
    for (let guard = 0; this.nextNote < until && guard < 32; guard++) {
      const len = this.phrase(this.nextNote, m, d);
      this.nextNote += len + rnd(m.gap[0], m.gap[1]);
    }
    if (m.drum) {
      for (let guard = 0; this.nextBeat < until && guard < 64; guard++) {
        const pos = this.beat % m.drum.bar.length;
        if (pos === 0) this.barOn = Math.random() < m.drum.chance;
        const w = m.drum.bar[pos];
        if (w > 0 && this.barOn) drum(this.r, d, this.nextBeat + rnd(-0.006, 0.006), { pitch: m.drum.pitch, vel: MUSIC_DRUM * w * rnd(0.9, 1.05), decay: 0.55, slap: 0.22, wet: 0 });
        this.beat++;
        this.nextBeat += m.drum.beat;
      }
    }
    if (m.horn) {
      for (let guard = 0; this.nextHorn < until && guard < 8; guard++) {
        const len = rnd(2.6, 4);
        horn(this.r, d, this.nextHorn, mtof(degree(m.root, m.mode, pick([0, 0, 4, -3])) - 12), len, { vel: MUSIC_HORN, swell: 1.1, bright: 0.3, wet: 0 });
        this.nextHorn += len + rnd(m.horn[0], m.horn[1]);
      }
    }
  }

  /** the drone, drum and horn of the current mood, from `at` */
  private begin(at: number, fade: number): void {
    const m = this.def;
    this.drone = makeDrone(this.r, m, at, fade);
    this.deg = clamp(this.deg, m.low, m.high);
    this.beat = 0;
    this.barOn = true;
    this.nextBeat = m.drum ? at + rnd(0.8, 1.6) : Infinity;
    this.nextHorn = m.horn ? at + rnd(4, 10) : Infinity;
  }

  /** a single note, a figure of several, now and then with the fifth below; returns its length in seconds */
  private phrase(t: number, m: MoodDef, d: Dest): number {
    if (m.tune && Math.random() < m.tune.chance) return this.part(t, m, m.tune, d);
    const n = Math.random() < m.figure ? Math.round(rnd(m.figLen[0], m.figLen[1])) : 1;
    let at = t;
    for (let i = 0; i < n; i++) {
      this.deg = this.walk(m);
      const midi = degree(m.root, m.mode, this.deg);
      const vel = rnd(m.vel[0], m.vel[1]) * (i ? 0.85 : 1);
      lyre(this.r, d, at, midi, { vel, bright: m.bright, wet: 0, pan: rnd(-0.35, 0.35) });
      const below = degree(m.root, m.mode, this.deg - 4);
      if (i === 0 && midi - below === 7 && Math.random() < 0.18) lyre(this.r, d, at + 0.015, below, { vel: vel * 0.6, bright: m.bright, wet: 0 });
      if (i < n - 1) at += m.step * rnd(0.85, 1.2);
    }
    return at - t;
  }

  /** a part of the tune: its first half, its second, or all of it, and not the same part twice running */
  private part(t: number, m: MoodDef, x: NonNullable<MoodDef['tune']>, d: Dest): number {
    const which = pick([0, 1, 2].filter((v) => v !== this.last)), mid = Math.ceil(x.notes.length / 2);
    this.last = which;
    const l = which === 0 ? x.notes.slice(0, mid) : which === 1 ? x.notes.slice(mid) : x.notes, from = l[0][1];
    let end = t;
    for (const [deg, beat, len] of l) {
      const at = t + (beat - from) * x.beat, vel = rnd(m.vel[0], m.vel[1]);
      if (x.voice === 'horn') horn(this.r, d, at, mtof(degree(m.root, m.mode, deg) - 12), len * x.beat, { vel: vel * 0.34, swell: 0.12, bright: 0.35, wet: 0 });
      else lyre(this.r, d, at, degree(m.root, m.mode, deg), { vel, bright: m.bright, wet: 0 });
      end = Math.max(end, at + len * x.beat);
    }
    this.deg = clamp(l[l.length - 1][0], m.low, m.high);
    return end - t;
  }

  /** mostly steps, now and then a leap, drawn back now and then to the tonic, the fifth or the octave */
  private walk(m: MoodDef): number {
    const x = Math.random();
    const step = x < 0.33 ? 1 : x < 0.66 ? -1 : x < 0.78 ? 2 : x < 0.88 ? -2 : x < 0.94 ? 4 : -3;
    let next = this.deg + step;
    if (next > m.high || next < m.low) next = this.deg - step;
    if (Math.random() < 0.16) next = pick([0, 4, 7, -3].filter((v) => v >= m.low && v <= m.high));
    return clamp(next, m.low, m.high);
  }
}

// ————————————————— the live context —————————————————

const LOOKAHEAD = 1.2;
const TICK_MS = 300;

let rig: Rig | undefined;
let bed: MusicBed | undefined;
let timer: ReturnType<typeof setInterval> | undefined;
let suspendTimer: ReturnType<typeof setTimeout> | undefined;
let currentMood: Mood = 'peace';
let over: Over | undefined;
const lastPlayed = new Map<string, number>();
let lastAny = -Infinity;

type AudioContextClass = new () => AudioContext;
function audioContextClass(): AudioContextClass | undefined {
  const g = globalThis as unknown as { AudioContext?: AudioContextClass; webkitAudioContext?: AudioContextClass };
  return g.AudioContext ?? g.webkitAudioContext;
}
const hidden = (): boolean => typeof document !== 'undefined' && document.visibilityState === 'hidden';
const running = (r: Rig | undefined): r is Rig => !!r && r.ctx.state === 'running';

/** True once the player has touched the page and the browser lets us play. */
export const audioReady = (): boolean => running(rig);

function startTimer(): void {
  if (timer !== undefined) return;
  timer = setInterval(() => {
    try {
      if (rig && bed) bed.tick(rig.ctx.currentTime + LOOKAHEAD);
    } catch { /* the next tick tries again */ }
  }, TICK_MS);
}
function stopTimer(): void {
  if (timer !== undefined) clearInterval(timer);
  timer = undefined;
}

function startMusic(): void {
  const r = rig;
  if (!running(r) || !musicWanted() || hidden()) return;
  bed ??= new MusicBed(r, currentMood, over);
  bed.setMood(currentMood, r.ctx.currentTime);
  bed.setOver(over, r.ctx.currentTime);
  if (!bed.running) bed.start(r.ctx.currentTime + 0.05, FADE_IN);
  bed.tick(r.ctx.currentTime + LOOKAHEAD);
  startTimer();
}
function stopMusic(): void {
  if (rig && bed?.running) bed.stop(rig.ctx.currentTime, FADE_OUT);
  stopTimer();
}

/** Bring the live chain in line with the settings: volume, effects on or off, music fading in or out. */
function applySettings(): void {
  const r = rig;
  if (!r) return;
  try {
    const t = r.ctx.currentTime;
    const on = getSfx();
    ramp(r.master.gain, volumeGain(getVolume()), t, 0.06);
    // off gently (a cue may be sounding), on at once (the speaker answers its own click with a note)
    ramp(r.sfx.dry.gain, on ? 1 : 0, t, on ? 0.015 : 0.08);
    ramp(r.sfx.send.gain, on ? 1 : 0, t, on ? 0.015 : 0.08);
    if (musicWanted()) startMusic();
    else stopMusic();
  } catch { /* no sound, no error */ }
}

function ready(): void {
  if (!running(rig)) return;
  applySettings();
}

/**
 * Make (or resume) the AudioContext. Runs by itself on the player's first pointer or key press; call it from a click
 * handler of your own if you like. Does nothing without Web Audio.
 */
export function unlockAudio(): void {
  try {
    if (running(rig)) return;
    if (!rig) {
      const AC = audioContextClass();
      if (!AC) return;
      // a press that the browser does not count as a gesture would only earn a warning and a suspended context
      const ua = typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation;
      if (ua && !ua.isActive) return;
      const ctx = new AC();
      rig = createRig(ctx);
      // older Safari opens the output only for a sound started inside the gesture: a silent one will do
      const b = ctx.createBuffer(1, 1, ctx.sampleRate);
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(ctx.destination);
      s.start(0);
    }
    const ctx = rig.ctx as AudioContext;
    if (ctx.state === 'running') { ready(); return; }
    if (hidden() || typeof ctx.resume !== 'function') return;
    const p = ctx.resume();
    if (p && typeof p.then === 'function') p.then(ready, () => { /* wait for the next gesture */ });
    else ready();
  } catch { /* no sound, no error */ }
}

function onVisibility(): void {
  const r = rig;
  if (!r) return;
  try {
    const ctx = r.ctx as AudioContext;
    if (hidden()) {
      stopTimer();
      ramp(r.pause.gain, 0, ctx.currentTime, 0.25);
      if (suspendTimer !== undefined) clearTimeout(suspendTimer);
      suspendTimer = setTimeout(() => {
        if (hidden() && typeof ctx.suspend === 'function') ctx.suspend().catch(() => { /* it will be resumed anyway */ });
      }, 300);
    } else {
      if (suspendTimer !== undefined) clearTimeout(suspendTimer);
      const back = () => { ramp(r.pause.gain, 1, ctx.currentTime, 0.8); ready(); };
      if (ctx.state === 'running') back();
      else if (typeof ctx.resume === 'function') ctx.resume().then(back, () => { /* the next gesture will do it */ });
    }
  } catch { /* no sound, no error */ }
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  const gesture = () => { if (!running(rig)) unlockAudio(); };
  for (const e of ['pointerdown', 'pointerup', 'mousedown', 'touchend', 'keydown', 'click']) window.addEventListener(e, gesture, { capture: true, passive: true });
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);
}

/** The cues an event sounds as it opens: they wait half a second after another cue rather than sound over it. */
const WAITS: ReadonlySet<SoundKind> = new Set(['event', 'battle', 'victory', 'defeat', 'election_won', 'election_lost', 'death', 'birth']);
/** Big moments: the music steps back for a moment. */
const DUCKS: ReadonlySet<SoundKind> = new Set(['battle', 'victory', 'defeat', 'election_won', 'election_lost', 'death', 'birth', 'year']);
function duck(r: Rig, t: number, secs: number): void {
  const p = r.music.input.gain;
  p.cancelScheduledValues(t);
  p.setTargetAtTime(0.55, t, 0.06);
  p.setTargetAtTime(1, t + secs, 0.5);
}

/**
 * Sound a cue. Does nothing (and returns false) when effects are off, before the player has touched the page, while the
 * page is hidden, without Web Audio, or when the same cue sounded less than RATE_LIMIT_MS ago. Never throws.
 */
export function play(kind: SoundKind | Cue): boolean {
  try {
    const k = resolveKind(kind);
    if (!SOUND_LIMIT[k] || !getSfx() || hidden()) return false;
    const r = rig;
    if (!running(r)) return false;
    const now = Date.now();
    if (now - (lastPlayed.get(k) ?? -Infinity) < RATE_LIMIT_MS) return false;
    lastPlayed.set(k, now);
    // a result's cue (or the page of the month) and the next event's cue would land together: the event waits its turn
    const wait = WAITS.has(k) && now - lastAny < 400 ? 0.5 : 0;
    lastAny = now;
    const t = r.ctx.currentTime + 0.02 + wait;
    scheduleSound(r, k, t, currentMood);
    if (DUCKS.has(k)) duck(r, t, SOUND_LIMIT[k] * 0.7);
    return true;
  } catch {
    return false;
  }
}

/** The voices, for the sounds of a war (ui/warSound.ts). */
export const VOICES = { lyre, horn, drum, crowd, clink, to: sfxDest };
/** Play a sound made elsewhere from these voices, `secs` long at the most, under the same rules as `play`. */
export function playOn(key: string, secs: number, big: boolean, make: (r: Rig, t: number) => void): boolean {
  try {
    const r = rig, now = Date.now();
    if (!getSfx() || hidden() || !running(r) || now - (lastPlayed.get(key) ?? -Infinity) < RATE_LIMIT_MS) return false;
    lastPlayed.set(key, now); lastAny = now;
    const t = r.ctx.currentTime + 0.02;
    make(r, t); if (big) duck(r, t, secs * 0.7);
    return true;
  } catch { return false; }
}

/** The music's mode and pace: peace, war (lower, drum and horn), mourning (slow, minor, sparse), triumph (bright, quick). */
export function setMood(mood: Mood): void {
  if (!MOOD_DEFS[mood] || mood === currentMood) return;
  currentMood = mood;
  try {
    if (rig && bed) bed.setMood(mood, rig.ctx.currentTime);
  } catch { /* no sound, no error */ }
}
export const getMood = (): Mood => currentMood;
/** A war is on the screen, and has music of its own; nothing gives it back to the mood of the house. */
export function setOver(o?: Over): void {
  over = o;
  try {
    if (rig && bed) bed.setOver(o, rig.ctx.currentTime);
  } catch { /* no sound, no error */ }
}
export const getOver = (): Over | undefined => over;

// ————————————————— reading the game —————————————————

/** The mood of the house: mourning after a death in it, triumph on the day of a triumph, war on campaign or in civil war. */
export function moodFor(s: GameState): Mood {
  if (s.gameOver) return 'mourning';
  const ev = s.pending[0]?.eventId;
  if (ev === 'triumph' || ev === 'ovation') return 'triumph';
  if (ev === 'death_in_family' || ev === 'succession') return 'mourning';
  // the log of the last three months: a death in the house, or a triumph this month
  const now = s.year * 12 + s.month;
  for (let i = s.log.length - 1; i >= 0; i--) {
    const e = s.log[i];
    const at = e.year * 12 + e.month;
    if (now - at > 2) break;
    if (e.kind === 'family' && /\b(has died|dies)\b/.test(e.text)) return 'mourning';
    if (e.kind === 'bad' && /\bdies\b.*\baged \d/.test(e.text)) return 'mourning';
    if (e.kind === 'event' && at === now && /^(TRIUMPH|An ovation instead):/.test(e.text)) return 'triumph';
  }
  const p = s.player;
  const wars = s.world.wars ?? [];
  const warIn = (prov?: string): boolean => !!prov && wars.some((w) => w.province === prov);
  if (s.era === 'civil_war') return 'war';
  if (p.command?.war && wars.some((w) => w.id === p.command?.war)) return 'war';
  if (warIn(p.soldier?.province) || warIn(p.staffPost?.province) || warIn(p.aide?.province)) return 'war';
  return 'peace';
}

/** The cue for an event as it opens. */
export function kindForEvent(eventId: string, image?: string): SoundKind {
  switch (eventId) {
    case 'election_won': return 'election_won';
    case 'election_lost': return 'election_lost';
    case 'birth': return 'birth';
    case 'death_in_family':
    case 'succession': return 'death';
    case 'triumph':
    case 'ovation': return 'victory';
  }
  if (/^battle(_|$)/.test(eventId) || image === '⚔' || image === '⚔️') return 'battle';
  return 'event';
}

const DEATH_RE = /\b(dies|died|is dead|death of|you are dead)\b|\bis (killed|executed|murdered|stabbed|beheaded|cut down)\b.*, aged \d/i;
/**
 * Good or bad, read from the numbers a result states ("+3 Dignitas", "−2 Popularity", "+5 Stress"). Money and influence
 * spent are a price the player chose to pay, not a misfortune, so only their gains count.
 */
export function toneOf(text: string): 'good' | 'bad' | 'neutral' {
  let good = 0;
  let bad = 0;
  for (const m of text.matchAll(/([+−-])\d[\d,]*\s+(standing|[A-Z][A-Za-z]+)/g)) {
    const up = m[1] === '+';
    const what = m[2];
    if (what === 'Stress') { if (up) bad++; else good++; } else if (up) good++;
    else if (what !== 'Influence') bad++;
  }
  return bad > good ? 'bad' : good > 0 || /\+[\d,.½kM]+ (?:denarii|quadrigati|nummi|solidi|solidus)/.test(text) ? 'good' : 'neutral';
}

/** The cue for what came of an action or a choice, from the words and numbers of the result. */
export function kindFor(text: string): SoundKind {
  if (DEATH_RE.test(text)) return 'death';
  if (/\bnot elected\b|\blos(e|t) the election\b/i.test(text)) return 'election_lost';
  if (/\b(routed|defeated|you lose|you lost)\b/i.test(text)) return 'defeat';
  if (/\b(condemned|convicted|you fail|vetoed|relegated)\b/i.test(text)) return 'bad';
  if (/\belected\b/i.test(text)) return 'election_won';
  if (/\b(triumph|victory|victorious|you win|you won)\b/i.test(text)) return 'victory';
  if (/\bacquitted\b/i.test(text)) return 'good';
  const tone = toneOf(text);
  if (tone === 'bad') return 'bad';
  if (/\+[\d,.½kM]+ (?:denarii|quadrigati|nummi|solidi|solidus)|(?:denarii|quadrigati|nummi|solidi|solidus) \+/i.test(text)) return 'coin';
  return tone === 'good' ? 'good' : 'note';
}

/** @deprecated the first version's cue for a result; `kindFor` tells more apart. */
export function cueFor(text: string): Cue {
  if (DEATH_RE.test(text)) return 'death';
  // failure first: "you were not elected" and "your legions are routed" must not sound a fanfare
  if (/\b(not elected|condemned|defeated|routed|you lose|you lost|you fail|vetoed|relegated)\b/i.test(text)) return 'fail';
  if (/\b(triumph|elected|victory|acquitted|you win|you won)\b/i.test(text)) return 'horn';
  if (/\+[\d,.½kM]+ (?:denarii|quadrigati|nummi|solidi|solidus)|(?:denarii|quadrigati|nummi|solidi|solidus) \+/i.test(text)) return 'coin';
  return 'choose';
}

// an action's result (store.report) sounds its cue
store.onResult = (text) => { play(kindFor(text)); };
