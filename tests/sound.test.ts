// Sound (src/ui/sound.ts) and the speaker in the top bar (src/ui/soundToggle.tsx). Node has no Web Audio, so a strict
// fake AudioContext stands in for the browser's: it refuses, as a browser does (and records it, since the module
// swallows errors), a non-finite value or time, a negative time, an exponential ramp to zero, a source started twice
// or stopped before it starts, a buffer out of range, a reverb impulse at another sample rate.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '../src/engine/types';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { log } from '../src/engine/util';
import { cueFor, karplusStrong, kindFor, kindForEvent, moodFor, pluckDecay, toneOf, type SoundKind, type SoundState } from '../src/ui/sound';
import { SOUND_TOGGLE_TEXT, SpeakerGlyph } from '../src/ui/soundToggle';

type SoundModule = typeof import('../src/ui/sound');
type StoreModule = typeof import('../src/ui/store');
const PREFS_KEY = 'first-citizen-prefs-v1';

// ————————————————— a fake Web Audio, as strict as a browser —————————————————

const audioErrors: string[] = [];
function refuse(msg: string, E: new (m: string) => Error = RangeError): never {
  audioErrors.push(msg);
  throw new E(msg);
}
function finite(what: string, ...xs: unknown[]): void {
  for (const x of xs) if (typeof x !== 'number' || !Number.isFinite(x)) refuse(`${what}: ${String(x)} is not a finite number`, TypeError);
}
function notNegative(what: string, t: number): void {
  if (t < 0) refuse(`${what}: negative time ${t}`);
}

interface ParamEvent { type: 'set' | 'linear' | 'exp' | 'target' | 'cancel' | 'hold'; value: number; time: number }
class FakeParam {
  /** Firefox has no cancelAndHoldAtTime */
  static noHold = false;
  readonly events: ParamEvent[] = [];
  private v: number;
  constructor(v: number) {
    this.v = v;
    if (FakeParam.noHold) Object.defineProperty(this, 'cancelAndHoldAtTime', { value: undefined });
  }
  get value(): number { return this.v; }
  set value(x: number) { finite('AudioParam.value', x); this.v = x; }
  private add(type: ParamEvent['type'], what: string, value: number, time: number): this {
    finite(what, value, time);
    notNegative(what, time);
    this.events.push({ type, value, time });
    return this;
  }
  setValueAtTime(value: number, time: number): this { return this.add('set', 'setValueAtTime', value, time); }
  linearRampToValueAtTime(value: number, time: number): this { return this.add('linear', 'linearRampToValueAtTime', value, time); }
  exponentialRampToValueAtTime(value: number, time: number): this {
    if (value === 0) refuse('exponentialRampToValueAtTime: a ramp to zero');
    return this.add('exp', 'exponentialRampToValueAtTime', value, time);
  }
  setTargetAtTime(value: number, time: number, constant: number): this {
    finite('setTargetAtTime', constant);
    if (constant < 0) refuse('setTargetAtTime: negative time constant');
    return this.add('target', 'setTargetAtTime', value, time);
  }
  cancelScheduledValues(time: number): this { return this.add('cancel', 'cancelScheduledValues', 0, time); }
  cancelAndHoldAtTime(time: number): this { return this.add('hold', 'cancelAndHoldAtTime', 0, time); }
  last(): ParamEvent | undefined { return this.events[this.events.length - 1]; }
}

class FakeNode {
  readonly context: FakeAudioContext;
  readonly kind: string;
  readonly outputs = new Set<FakeNode | FakeParam>();
  disconnected = false;
  constructor(context: FakeAudioContext, kind: string) {
    this.context = context;
    this.kind = kind;
    context.nodes.push(this);
  }
  connect(dest: unknown): unknown {
    if (dest instanceof FakeNode) {
      if (dest.context !== this.context) refuse('connect: a node of another context', Error);
      this.outputs.add(dest);
      return dest;
    }
    if (dest instanceof FakeParam) { this.outputs.add(dest); return undefined; }
    return refuse('connect: neither a node nor a parameter', TypeError);
  }
  disconnect(): void {
    this.outputs.clear();
    this.disconnected = true;
  }
}
class FakeGain extends FakeNode {
  readonly gain = new FakeParam(1);
  constructor(c: FakeAudioContext) { super(c, 'gain'); }
}
class FakeBiquad extends FakeNode {
  type = 'lowpass';
  readonly frequency = new FakeParam(350);
  readonly Q = new FakeParam(1);
  readonly gain = new FakeParam(0);
  readonly detune = new FakeParam(0);
  constructor(c: FakeAudioContext) { super(c, 'biquad'); }
}
class FakeCompressor extends FakeNode {
  readonly threshold = new FakeParam(-24);
  readonly knee = new FakeParam(30);
  readonly ratio = new FakeParam(12);
  readonly attack = new FakeParam(0.003);
  readonly release = new FakeParam(0.25);
  constructor(c: FakeAudioContext) { super(c, 'compressor'); }
}
class FakePanner extends FakeNode {
  readonly pan = new FakeParam(0);
  constructor(c: FakeAudioContext) { super(c, 'panner'); }
}
class FakeBuffer {
  readonly numberOfChannels: number;
  readonly length: number;
  readonly sampleRate: number;
  private readonly data: Float32Array[];
  constructor(channels: number, length: number, sampleRate: number) {
    finite('createBuffer', channels, length, sampleRate);
    if (channels < 1 || channels > 32 || length < 1 || sampleRate < 3000 || sampleRate > 768000) refuse(`createBuffer(${channels}, ${length}, ${sampleRate})`, Error);
    this.numberOfChannels = channels;
    this.length = Math.floor(length);
    this.sampleRate = sampleRate;
    this.data = Array.from({ length: channels }, () => new Float32Array(this.length));
  }
  get duration(): number { return this.length / this.sampleRate; }
  getChannelData(ch: number): Float32Array {
    if (!(ch >= 0 && ch < this.numberOfChannels)) refuse(`getChannelData(${ch})`, Error);
    return this.data[ch];
  }
}
class FakeConvolver extends FakeNode {
  normalize = true;
  private b: FakeBuffer | null = null;
  constructor(c: FakeAudioContext) { super(c, 'convolver'); }
  get buffer(): FakeBuffer | null { return this.b; }
  set buffer(b: FakeBuffer | null) {
    if (b && b.sampleRate !== this.context.sampleRate) refuse('ConvolverNode.buffer: another sample rate', Error);
    if (b && ![1, 2, 4].includes(b.numberOfChannels)) refuse('ConvolverNode.buffer: 1, 2 or 4 channels', Error);
    this.b = b;
  }
}
class FakeSource extends FakeNode {
  startAt?: number;
  stopAt?: number;
  onended: (() => void) | null = null;
  start(when = 0, offset = 0): void {
    finite('start', when, offset);
    notNegative('start', when);
    if (offset < 0) refuse('start: negative offset');
    if (this.startAt !== undefined) refuse('start: called twice', Error);
    this.startAt = when;
  }
  stop(when = 0): void {
    finite('stop', when);
    notNegative('stop', when);
    if (this.startAt === undefined) refuse('stop: before start', Error);
    this.stopAt = when;
  }
  /** what the browser does once the source has played out */
  end(): void { this.onended?.(); }
}
class FakeOscillator extends FakeSource {
  private t = 'sine';
  readonly frequency = new FakeParam(440);
  readonly detune = new FakeParam(0);
  constructor(c: FakeAudioContext) { super(c, 'oscillator'); }
  get type(): string { return this.t; }
  set type(x: string) {
    if (!['sine', 'square', 'sawtooth', 'triangle'].includes(x)) refuse(`OscillatorNode.type ${x}`, TypeError);
    this.t = x;
  }
}
class FakeBufferSource extends FakeSource {
  buffer: FakeBuffer | null = null;
  loop = false;
  readonly playbackRate = new FakeParam(1);
  readonly detune = new FakeParam(0);
  constructor(c: FakeAudioContext) { super(c, 'buffer-source'); }
}

class FakeAudioContext {
  static made: FakeAudioContext[] = [];
  /** older Safari has no createStereoPanner */
  static noPanner = false;
  sampleRate = 48000;
  currentTime = 0;
  state: 'suspended' | 'running' | 'closed' = 'suspended';
  readonly nodes: FakeNode[] = [];
  readonly buffers: FakeBuffer[] = [];
  readonly destination: FakeNode;
  resumed = 0;
  suspended = 0;
  constructor() {
    FakeAudioContext.made.push(this);
    this.destination = new FakeNode(this, 'destination');
    if (FakeAudioContext.noPanner) Object.defineProperty(this, 'createStereoPanner', { value: undefined });
  }
  createGain(): FakeGain { return new FakeGain(this); }
  createBiquadFilter(): FakeBiquad { return new FakeBiquad(this); }
  createDynamicsCompressor(): FakeCompressor { return new FakeCompressor(this); }
  createStereoPanner(): FakePanner { return new FakePanner(this); }
  createConvolver(): FakeConvolver { return new FakeConvolver(this); }
  createOscillator(): FakeOscillator { return new FakeOscillator(this); }
  createBufferSource(): FakeBufferSource { return new FakeBufferSource(this); }
  createBuffer(channels: number, length: number, sampleRate: number): FakeBuffer {
    const b = new FakeBuffer(channels, length, sampleRate);
    this.buffers.push(b);
    return b;
  }
  resume(): Promise<void> { this.resumed++; this.state = 'running'; return Promise.resolve(); }
  suspend(): Promise<void> { this.suspended++; this.state = 'suspended'; return Promise.resolve(); }
  sources(): FakeSource[] { return this.nodes.filter((n): n is FakeSource => n instanceof FakeSource); }
  gains(): FakeGain[] { return this.nodes.filter((n): n is FakeGain => n instanceof FakeGain); }
  /** the lyre's notes: buffer sources that are neither looped noise nor the one-sample unlock */
  plucks(): FakeBufferSource[] { return this.nodes.filter((n): n is FakeBufferSource => n instanceof FakeBufferSource && !n.loop && (n.buffer?.length ?? 0) > 1); }
  /** drum strokes: sine thumps whose pitch drops (nothing else here ramps a frequency exponentially) */
  drumOscillators(): FakeOscillator[] { return this.nodes.filter((n): n is FakeOscillator => n instanceof FakeOscillator && n.frequency.events.some((e) => e.type === 'exp')); }
  /** the chain's end: compressor → destination, pause → compressor, master → pause */
  chain(): { pause: FakeGain; master: FakeGain } {
    const comp = this.nodes.find((n) => n instanceof FakeCompressor);
    const pause = this.gains().find((g) => comp && g.outputs.has(comp));
    const master = this.gains().find((g) => pause && g.outputs.has(pause));
    if (!pause || !master) throw new Error('no chain');
    return { pause, master };
  }
}

/** a page's window or document: listeners, and a way to fire them */
class FakeTarget {
  readonly on = new Map<string, ((e: unknown) => void)[]>();
  visibilityState: 'visible' | 'hidden' = 'visible';
  addEventListener(type: string, fn: (e: unknown) => void): void { this.on.set(type, [...(this.on.get(type) ?? []), fn]); }
  removeEventListener(type: string, fn: (e: unknown) => void): void { this.on.set(type, (this.on.get(type) ?? []).filter((f) => f !== fn)); }
  querySelector(): null { return null; }
  fire(type: string): void { for (const fn of this.on.get(type) ?? []) fn({ type }); }
}

class MemoryStorage {
  private readonly m = new Map<string, string>();
  constructor(seed: Record<string, string> = {}) { for (const [k, v] of Object.entries(seed)) this.m.set(k, v); }
  get length(): number { return this.m.size; }
  clear(): void { this.m.clear(); }
  getItem(k: string): string | null { return this.m.get(k) ?? null; }
  key(i: number): string | null { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string): void { this.m.delete(k); }
  setItem(k: string, v: string): void { this.m.set(k, String(v)); }
}

// ————————————————— helpers —————————————————

/** A fresh page load: new module state, the given localStorage. */
async function load(storage: Record<string, string> | object = {}): Promise<{ sound: SoundModule; store: StoreModule['store']; mem: MemoryStorage }> {
  vi.resetModules();
  const mem = storage instanceof MemoryStorage ? storage : new MemoryStorage(storage as Record<string, string>);
  vi.stubGlobal('localStorage', storage instanceof MemoryStorage || isPlain(storage) ? mem : storage);
  const sound = await import('../src/ui/sound');
  const { store } = await import('../src/ui/store');
  return { sound, store, mem };
}
const isPlain = (o: object): boolean => Object.values(o).every((v) => typeof v === 'string');
const flush = async (): Promise<void> => { for (let i = 0; i < 5; i++) await Promise.resolve(); };
const fakeClock = (): void => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'] });
  vi.setSystemTime(1_000_000);
};
/** A page load, a fake clock, and the player's first click: the context is made and running. */
async function live(storage: Record<string, string> = {}): Promise<{ sound: SoundModule; store: StoreModule['store']; ctx: FakeAudioContext }> {
  const { sound, store } = await load(storage);
  vi.stubGlobal('AudioContext', FakeAudioContext);
  fakeClock();
  sound.unlockAudio();
  await flush();
  const ctx = FakeAudioContext.made[0];
  expect(ctx?.state).toBe('running');
  return { sound, store, ctx };
}
/** Let the music's timer run for `secs`, the audio clock keeping pace. */
function run(ctx: FakeAudioContext, secs: number): void {
  for (let t = 0; t < secs - 1e-9; t += 0.3) {
    ctx.currentTime += 0.3;
    vi.advanceTimersByTime(300);
  }
}
/** a linear ramp to a value matching `ok`, ending at `time` */
const rampsTo = (ctx: FakeAudioContext, time: number, ok: (v: number) => boolean): boolean =>
  ctx.gains().some((g) => g.gain.events.some((e) => e.type === 'linear' && Math.abs(e.time - time) < 1e-6 && ok(e.value)));

beforeEach(() => {
  audioErrors.length = 0;
  FakeAudioContext.made.length = 0;
  FakeAudioContext.noPanner = false;
  FakeParam.noHold = false;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// ————————————————— without Web Audio —————————————————

describe('without Web Audio (the test runner, an old browser)', () => {
  it('every export is a safe no-op', async () => {
    const { sound } = await load();
    const called = new Set<string>();
    const call = (name: keyof SoundModule, fn: () => unknown): unknown => { called.add(name); return fn(); };
    expect(call('audioReady', () => sound.audioReady())).toBe(false);
    for (const k of [...sound.SOUND_KINDS, 'turn', 'choose', 'horn', 'fail', 'nonsense']) expect(call('play', () => sound.play(k as SoundKind)), k).toBe(false);
    expect(call('playOn', () => sound.playOn('war-clash', 1, true, () => { throw new Error('nobody is listening'); }))).toBe(false);
    expect(() => {
      call('unlockAudio', () => sound.unlockAudio());
      call('setMusic', () => { sound.setMusic(false); sound.setMusic(true); });
      call('setMood', () => { for (const m of sound.MOODS) sound.setMood(m); sound.setMood('jolly' as never); });
      call('setOver', () => { sound.setOver({ key: 'map romans', def: {} as never }); expect(sound.getOver()?.key).toBe('map romans'); sound.setOver(); });
      call('getOver', () => expect(sound.getOver()).toBeUndefined());
      call('getMood', () => sound.getMood());
      call('setSfx', () => { sound.setSfx(false); sound.setSfx(true); });
      call('setVolume', () => sound.setVolume(0.4));
      call('setSoundSettings', () => sound.setSoundSettings({}));
      call('setSoundState', () => sound.setSoundState('all'));
      call('cycleSound', () => sound.cycleSound());
      call('soundState', () => sound.soundState());
      call('onSoundChange', () => sound.onSoundChange(() => undefined)());
      call('getSfx', () => sound.getSfx());
      call('getMusic', () => sound.getMusic());
      call('getVolume', () => sound.getVolume());
      call('getSoundSettings', () => sound.getSoundSettings());
      call('kindFor', () => sound.kindFor('+3 Dignitas'));
      call('kindForEvent', () => sound.kindForEvent('birth'));
      call('toneOf', () => sound.toneOf(''));
      call('cueFor', () => sound.cueFor(''));
      call('pluckDecay', () => sound.pluckDecay(220));
      call('karplusStrong', () => sound.karplusStrong(220, 44100, { seconds: 0.1 }));
      call('moodFor', () => sound.moodFor(createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 1 })));
    }).not.toThrow();
    expect(sound.getMood()).toBe('triumph'); // remembered, for the music once there is sound
    expect(sound.play('event')).toBe(false);
    // constants
    for (const name of ['SOUND_KINDS', 'MOODS', 'RATE_LIMIT_MS', 'SOUND_LIMIT', 'SOUND_KEY', 'FADE_IN', 'FADE_OUT'] as const) called.add(name);
    // these four are the building blocks for a context you hold (the live chain, or an OfflineAudioContext): they take it
    for (const name of ['createRig', 'scheduleSound', 'MusicBed', 'VOICES'] as const) called.add(name);
    expect(Object.keys(sound).length).toBeGreaterThan(30);
    expect(Object.keys(sound).filter((k) => !called.has(k))).toEqual([]);
  });

  it('survives a browser that refuses an AudioContext, or makes a broken one', async () => {
    const a = await load();
    vi.stubGlobal('AudioContext', class { constructor() { throw new Error('NotAllowedError'); } });
    expect(() => a.sound.unlockAudio()).not.toThrow();
    expect(a.sound.play('event')).toBe(false);
    const b = await load();
    vi.stubGlobal('AudioContext', class { state = 'running'; currentTime = 0; sampleRate = 44100; });
    expect(() => { b.sound.unlockAudio(); b.sound.setMusic(true); b.sound.setMood('war'); }).not.toThrow();
    expect(b.sound.play('event')).toBe(false);
    expect(b.sound.audioReady()).toBe(false);
  });

  it('makes the AudioContext only inside a real gesture, and only once', async () => {
    const { sound } = await load();
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.stubGlobal('navigator', { userActivation: { isActive: false } });
    sound.unlockAudio();
    expect(FakeAudioContext.made).toHaveLength(0);
    vi.stubGlobal('navigator', { userActivation: { isActive: true } });
    sound.unlockAudio();
    sound.unlockAudio();
    await flush();
    sound.unlockAudio();
    expect(FakeAudioContext.made).toHaveLength(1);
    expect(FakeAudioContext.made[0].resumed).toBe(1);
    expect(sound.audioReady()).toBe(true);
  });
});

// ————————————————— settings —————————————————

describe('settings', () => {
  it('start with everything on at the Settings window\'s Normal volume', async () => {
    const { sound } = await load();
    expect(sound.getSoundSettings()).toEqual({ sfx: true, music: true, volume: 0.6 });
    expect(sound.soundState()).toBe('all');
  });

  it('round-trip through localStorage: sound and volume in the Prefs, music under its own key', async () => {
    const a = await load();
    a.sound.setMusic(false);
    a.sound.setVolume(0.3);
    expect(JSON.parse(a.mem.getItem(a.sound.SOUND_KEY) ?? '')).toEqual({ music: false });
    expect(JSON.parse(a.mem.getItem(PREFS_KEY) ?? '')).toMatchObject({ sound: true, volume: 0.3 });
    a.sound.setSfx(false);
    expect(JSON.parse(a.mem.getItem(PREFS_KEY) ?? '')).toMatchObject({ sound: false, volume: 0.3 });
    expect(a.store.prefs).toMatchObject({ sound: false, volume: 0.3 });
    // the next page load reads them back
    const b = await load(a.mem);
    expect(b.sound.getSoundSettings()).toEqual({ sfx: false, music: false, volume: 0.3 });
    expect(b.sound.soundState()).toBe('off');
  });

  it('fall back to the defaults when the storage is unreadable, or refuses to be touched', async () => {
    const a = await load({ 'first-citizen-sound': '{not json', [PREFS_KEY]: '[' });
    expect(a.sound.getSoundSettings()).toEqual({ sfx: true, music: true, volume: 0.6 });
    const b = await load({ 'first-citizen-sound': '{"music":"no"}' });
    expect(b.sound.getMusic()).toBe(true);
    const denied = { getItem: () => { throw new Error('SecurityError'); }, setItem: () => { throw new Error('SecurityError'); } };
    const c = await load(denied);
    expect(c.sound.getSoundSettings()).toEqual({ sfx: true, music: true, volume: 0.6 });
    expect(() => c.sound.setMusic(false)).not.toThrow();
    expect(c.sound.getMusic()).toBe(false); // for this session
  });

  it('clamp the volume and ignore nonsense', async () => {
    const { sound } = await load();
    sound.setVolume(7);
    expect(sound.getVolume()).toBe(1);
    sound.setVolume(-2);
    expect(sound.getVolume()).toBe(0);
    sound.setVolume(Number.NaN);
    expect(sound.getVolume()).toBe(0);
  });

  it('follow the Settings window, and tell their listeners only of sound changes', async () => {
    const { sound, store } = await load();
    const seen: SoundState[] = [];
    const off = sound.onSoundChange(() => seen.push(sound.soundState()));
    sound.onSoundChange(() => { throw new Error('a careless listener'); });
    store.setPrefs({ sound: false }); // the Sound row
    expect(sound.getSfx()).toBe(false);
    store.setPrefs({ volume: 1 }); // the Volume row
    expect(sound.getVolume()).toBe(1);
    store.setPrefs({ notices: false }); // nothing to do with sound
    expect(seen).toEqual(['off', 'off']);
    off();
    store.setPrefs({ sound: true });
    expect(seen).toHaveLength(2);
    // music is kept here, but the store's windows hear of it too
    let renders = 0;
    store.subscribe(() => { renders++; });
    sound.setMusic(false);
    expect(renders).toBe(1);
    sound.setMusic(false); // no change, no news
    expect(renders).toBe(1);
  });

  it('cycle the speaker: all on → music off → all off → all on', async () => {
    const { sound } = await load();
    expect(sound.cycleSound()).toBe('sfx');
    expect(sound.getSoundSettings()).toMatchObject({ sfx: true, music: false });
    expect(sound.cycleSound()).toBe('off');
    expect(sound.getSfx()).toBe(false);
    expect(sound.cycleSound()).toBe('all');
    expect(sound.getSoundSettings()).toMatchObject({ sfx: true, music: true });
  });
});

// ————————————————— the lyre string —————————————————

describe('the Karplus–Strong lyre string', () => {
  const PITCHES = [73.42, 110, 146.83, 220, 293.66, 440, 587.33, 1174.66];
  const rms = (x: Float32Array, a: number, b: number): number => {
    let s = 0;
    for (let i = a; i < b; i++) s += x[i] * x[i];
    return Math.sqrt(s / Math.max(1, b - a));
  };
  /** the period in samples, by autocorrelation around the expected one */
  const period = (x: Float32Array, sr: number, f: number): number => {
    const P = sr / f;
    const from = Math.floor(sr * 0.05);
    const n = Math.floor(sr * 0.2);
    const corr = (lag: number): number => {
      let c = 0;
      for (let i = from; i < from + n; i++) c += x[i] * x[i + lag];
      return c;
    };
    let best = -Infinity;
    let at = 0;
    for (let lag = Math.floor(P * 0.8); lag <= Math.ceil(P * 1.25); lag++) {
      const c = corr(lag);
      if (c > best) { best = c; at = lag; }
    }
    const a = corr(at - 1);
    const c = corr(at + 1);
    return at + (a - c) / (2 * (a - 2 * best + c));
  };

  it.each([44100, 48000])('is finite, at most full scale, decaying, without DC and in tune for several pitches at %i Hz', (sr) => {
    for (const f of PITCHES) {
      const x = karplusStrong(f, sr);
      expect(x.length, `${f}`).toBe(Math.round(sr * Math.min(2.4, 0.75 * pluckDecay(f) + 0.25)));
      let peak = 0;
      let sum = 0;
      for (const v of x) {
        expect(Number.isFinite(v)).toBe(true);
        peak = Math.max(peak, Math.abs(v));
        sum += v;
      }
      expect(peak, `${f}`).toBeLessThanOrEqual(1);
      expect(peak, `${f}`).toBeGreaterThan(0.2);
      expect(Math.abs(sum / x.length), `${f}`).toBeLessThan(1e-3);
      const q = Math.floor(x.length / 4);
      const quarters = [0, 1, 2, 3].map((i) => rms(x, i * q, (i + 1) * q));
      expect(quarters[1], `${f}`).toBeLessThan(quarters[0]);
      expect(quarters[2], `${f}`).toBeLessThan(quarters[1]);
      expect(rms(x, x.length - Math.floor(x.length / 10), x.length), `${f}`).toBeLessThan(0.1 * rms(x, 0, Math.floor(x.length / 10)));
      expect(x[x.length - 1], `${f}`).toBeCloseTo(0, 3);
      expect(Math.abs(sr / period(x, sr, f) - f) / f, `${f}`).toBeLessThan(0.005);
    }
  });

  it('gives silence, not noise or NaN, out of range, and repeats itself with a seeded random', () => {
    for (const f of [0, -5, Number.NaN, 10, 44100 / 4, Infinity]) {
      const x = karplusStrong(f, 44100);
      expect(x.length).toBeGreaterThan(0);
      expect(x.every((v) => v === 0), String(f)).toBe(true);
    }
    expect(karplusStrong(220, Number.NaN).some((v) => v !== 0)).toBe(true); // a bad rate falls back to 44.1 kHz
    expect(karplusStrong(220, 44100, { seconds: 0.5 }).length).toBe(22050);
    const seeded = (seed: number) => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
    const a = karplusStrong(330, 44100, { random: seeded(7), brightness: 0.9, position: 0.4, decay: 1.5 });
    expect(karplusStrong(330, 44100, { random: seeded(7), brightness: 0.9, position: 0.4, decay: 1.5 })).toEqual(a);
    expect(karplusStrong(330, 44100, { random: seeded(8), brightness: 0.9, position: 0.4, decay: 1.5 })).not.toEqual(a);
  });

  it('rings longer on the low strings', () => {
    let prev = Infinity;
    for (let f = 20; f < 8000; f *= 1.25) {
      const d = pluckDecay(f);
      expect(d).toBeLessThanOrEqual(prev);
      expect(d).toBeGreaterThanOrEqual(0.9);
      expect(d).toBeLessThanOrEqual(3.4);
      prev = d;
    }
  });
});

// ————————————————— the live context —————————————————

describe('cues', () => {
  it('sound every cue within its time limit, scheduled ahead, and leave nothing plugged in once they end', async () => {
    const { sound, ctx } = await live();
    run(ctx, 3); // the music is playing underneath
    for (const kind of sound.SOUND_KINDS) {
      vi.advanceTimersByTime(1000);
      const before = ctx.nodes.length;
      expect(sound.play(kind), kind).toBe(true);
      const made = ctx.nodes.slice(before);
      const srcs = made.filter((n): n is FakeSource => n instanceof FakeSource);
      expect(srcs.length, kind).toBeGreaterThan(0);
      for (const s of srcs) {
        expect(s.startAt, kind).toBeGreaterThanOrEqual(ctx.currentTime);
        expect(s.stopAt, `${kind} never stops`).toBeDefined();
      }
      const first = Math.min(...srcs.map((s) => s.startAt as number));
      const last = Math.max(...srcs.map((s) => s.stopAt as number));
      expect(last - first, kind).toBeLessThanOrEqual(sound.SOUND_LIMIT[kind] + 1e-9);
      for (const s of srcs) s.end();
      expect(made.filter((n) => !n.disconnected).map((n) => n.kind), kind).toEqual([]);
    }
    expect(sound.SOUND_LIMIT.death).toBe(4);
    expect(Math.max(...sound.SOUND_KINDS.filter((k) => k !== 'death').map((k) => sound.SOUND_LIMIT[k]))).toBe(2.5);
    for (const b of ctx.buffers) for (let ch = 0; ch < b.numberOfChannels; ch++) {
      expect(b.getChannelData(ch).every((v) => Number.isFinite(v) && Math.abs(v) <= 1)).toBe(true);
    }
    expect(audioErrors).toEqual([]);
  });

  it('rate-limit each cue to once per 250 ms, by the clock', async () => {
    const { sound } = await live();
    expect(sound.play('coin')).toBe(true);
    expect(sound.play('coin')).toBe(false);
    vi.advanceTimersByTime(sound.RATE_LIMIT_MS - 1);
    expect(sound.play('coin')).toBe(false);
    expect(sound.play('good')).toBe(true); // another cue is not held back
    vi.advanceTimersByTime(1);
    expect(sound.play('coin')).toBe(true);
    expect(sound.play('fail')).toBe(true); // the first version's name for 'bad' …
    expect(sound.play('bad')).toBe(false); // … is the same cue
    expect(audioErrors).toEqual([]);
  });

  it('let an event\'s cue wait half a second when another cue has just sounded', async () => {
    const { sound, ctx } = await live();
    ctx.currentTime = 4;
    const firstStart = (kind: SoundKind): number => {
      const before = ctx.nodes.length;
      expect(sound.play(kind), kind).toBe(true);
      return Math.min(...ctx.nodes.slice(before).filter((n): n is FakeSource => n instanceof FakeSource).map((s) => s.startAt as number));
    };
    for (const kind of ['event', 'birth', 'battle'] as const) {
      vi.advanceTimersByTime(1000);
      expect(firstStart('month')).toBeCloseTo(4.02, 6); // the page of the month at once …
      vi.advanceTimersByTime(100);
      expect(firstStart(kind), kind).toBeCloseTo(4 + 0.02 + 0.5, 6); // … the event's cue after it
    }
    vi.advanceTimersByTime(1000);
    expect(firstStart('event')).toBeCloseTo(4.02, 6); // alone, at once
    vi.advanceTimersByTime(100);
    expect(firstStart('coin')).toBeCloseTo(4.02, 6); // a coin answers a click: never kept waiting
  });

  it('take the first version\'s cue names: the turn of the month is a page, or the new year\'s phrase in Ianuarius', async () => {
    const { sound, store, ctx } = await live();
    sound.setMusic(false);
    const sources = (fn: () => void): FakeSource[] => { const n = ctx.nodes.length; fn(); return ctx.nodes.slice(n).filter((x): x is FakeSource => x instanceof FakeSource); };
    const page = sources(() => sound.play('turn'));
    expect(page.length).toBe(2);
    expect(page.every((s) => s instanceof FakeBufferSource && s.loop)).toBe(true); // brushed noise
    vi.advanceTimersByTime(1000);
    store.game = { month: 0 } as unknown as GameState;
    const year = sources(() => sound.play('turn'));
    expect(year.length).toBe(4);
    expect(year.every((s) => s instanceof FakeBufferSource && !s.loop)).toBe(true); // four plucked notes
    store.game = undefined;
    for (const cue of ['event', 'choose', 'coin', 'horn', 'death', 'fail'] as const) {
      vi.advanceTimersByTime(1000);
      expect(sound.play(cue), cue).toBe(true);
    }
    expect(audioErrors).toEqual([]);
  });

  it('are silent with sound off in Settings, the music too, and follow the volume', async () => {
    const { sound, store, ctx } = await live();
    const { master } = ctx.chain();
    const normal = master.gain.value;
    expect(normal).toBeCloseTo(0.82 * Math.pow(0.6, 1.5), 6);
    store.setPrefs({ volume: 0.3 });
    expect((master.gain.last()?.value ?? 0) / normal).toBeCloseTo(Math.pow(0.5, 1.5), 4); // a perceptual taper
    store.setPrefs({ volume: 0 });
    expect(master.gain.last()?.value).toBe(0);
    store.setPrefs({ volume: 0.6 });
    const drone = ctx.sources().filter((s) => s instanceof FakeOscillator);
    expect(drone.length).toBeGreaterThan(0);
    expect(drone.every((s) => s.stopAt === undefined)).toBe(true);
    store.setPrefs({ sound: false });
    expect(sound.play('event')).toBe(false);
    expect(drone.every((s) => s.stopAt !== undefined)).toBe(true); // the bed has faded out
    store.setPrefs({ sound: true });
    vi.advanceTimersByTime(1000);
    expect(sound.play('event')).toBe(true);
    expect(audioErrors).toEqual([]);
  });

  it('work in older browsers too: no cancelAndHoldAtTime (Firefox), no StereoPanner (old Safari)', async () => {
    FakeParam.noHold = true;
    FakeAudioContext.noPanner = true;
    const { sound, store, ctx } = await live();
    run(ctx, 5);
    for (const kind of sound.SOUND_KINDS) { vi.advanceTimersByTime(1000); expect(sound.play(kind), kind).toBe(true); }
    store.setPrefs({ volume: 0.3 });
    sound.setMood('war');
    run(ctx, 5);
    sound.setMusic(false);
    sound.setMusic(true);
    run(ctx, 5);
    expect(ctx.nodes.some((n) => n instanceof FakePanner)).toBe(false);
    expect(audioErrors).toEqual([]);
  });
});

describe('music', () => {
  it('starts only after the first gesture, fades in over 3 s, pauses while the page is hidden, and fades out over 1.5 s', async () => {
    const win = new FakeTarget();
    const doc = new FakeTarget();
    vi.stubGlobal('window', win);
    vi.stubGlobal('document', doc);
    const { sound } = await load();
    vi.stubGlobal('AudioContext', FakeAudioContext);
    fakeClock();
    sound.setMusic(true);
    expect(sound.play('event')).toBe(false);
    expect(FakeAudioContext.made).toHaveLength(0); // nothing before the player touches the page
    expect(win.on.get('pointerdown')?.length).toBe(1);
    win.fire('pointerdown');
    await flush();
    const ctx = FakeAudioContext.made[0];
    expect(ctx.state).toBe('running');
    expect(rampsTo(ctx, 0.05 + sound.FADE_IN, (v) => v > 0)).toBe(true);
    run(ctx, 30);
    const notes = ctx.plucks().length;
    expect(notes).toBeGreaterThanOrEqual(3);
    expect(notes).toBeLessThan(40);
    // hidden: everything fades at once, the context sleeps, no notes are written
    const { pause } = ctx.chain();
    doc.visibilityState = 'hidden';
    doc.fire('visibilitychange');
    expect(pause.gain.last()).toMatchObject({ type: 'linear', value: 0 });
    expect(sound.play('coin')).toBe(false);
    vi.advanceTimersByTime(300);
    await flush();
    expect(ctx.suspended).toBe(1);
    run(ctx, 20);
    expect(ctx.plucks().length).toBe(notes);
    // back, without the missed notes crammed in at once
    const back = ctx.nodes.length;
    doc.visibilityState = 'visible';
    doc.fire('visibilitychange');
    await flush();
    expect(ctx.state).toBe('running');
    expect(pause.gain.last()).toMatchObject({ type: 'linear', value: 1 });
    for (const s of ctx.nodes.slice(back)) if (s instanceof FakeSource) expect(s.startAt).toBeGreaterThanOrEqual(ctx.currentTime);
    run(ctx, 20);
    expect(ctx.plucks().length).toBeGreaterThan(notes);
    vi.advanceTimersByTime(1000);
    expect(sound.play('coin')).toBe(true);
    // off: the bed fades out over 1.5 s and its drone stops just after
    const drone = ctx.sources().filter((s): s is FakeOscillator => s instanceof FakeOscillator && s.stopAt === undefined);
    const t = ctx.currentTime;
    sound.setMusic(false);
    expect(rampsTo(ctx, t + sound.FADE_OUT, (v) => v === 0)).toBe(true);
    expect(drone.length).toBeGreaterThan(0);
    for (const s of drone) expect(s.stopAt).toBeCloseTo(t + sound.FADE_OUT + 0.05, 6);
    const after = ctx.plucks().length;
    run(ctx, 20);
    expect(ctx.plucks().length).toBe(after);
    expect(audioErrors).toEqual([]);
  });

  it('switches mood without a hitch: war is lower, with a drum; every mood can follow every other', async () => {
    const { sound, ctx } = await live();
    run(ctx, 12);
    expect(ctx.drumOscillators()).toHaveLength(0); // peace has no drum
    sound.setMood('war');
    expect(sound.getMood()).toBe('war');
    // a new drone a fourth lower: A at 55 Hz under the Phrygian lyre
    expect(ctx.sources().some((s) => s instanceof FakeOscillator && Math.abs(s.frequency.value - 55) < 0.01 && s.stopAt === undefined)).toBe(true);
    run(ctx, 20);
    expect(ctx.drumOscillators().length).toBeGreaterThan(5);
    // a stall of five seconds (a long month's end): the beats it missed are skipped, not played all at once
    ctx.currentTime += 5;
    const drums = ctx.drumOscillators().length;
    vi.advanceTimersByTime(300);
    const fresh = ctx.drumOscillators().slice(drums);
    expect(fresh.length).toBeLessThanOrEqual(4);
    for (const s of fresh) expect(s.startAt).toBeGreaterThan(ctx.currentTime - 0.31);
    for (const a of sound.MOODS) for (const b of sound.MOODS) {
      sound.setMood(a);
      run(ctx, 0.6);
      sound.setMood(b);
      run(ctx, 0.6);
    }
    sound.setMood('jolly' as never);
    expect(sound.MOODS).toContain(sound.getMood());
    expect(audioErrors).toEqual([]);
  });

  it('plays mourning sparser than triumph, and fades the bed in and out as asked (offline, on a rig of its own)', async () => {
    const { sound } = await load();
    const bed = (mood: 'mourning' | 'triumph') => {
      const ctx = new FakeAudioContext();
      ctx.state = 'running';
      const r = sound.createRig(ctx as unknown as BaseAudioContext);
      const b = new sound.MusicBed(r, mood);
      b.start(0);
      for (let t = 1; t <= 300; t++) b.tick(t);
      const fade = r.music.fade.gain as unknown as FakeParam;
      expect(fade.events.find((e) => e.type === 'linear')).toMatchObject({ time: sound.FADE_IN });
      b.stop(300);
      expect(fade.last()).toMatchObject({ type: 'linear', value: 0, time: 300 + sound.FADE_OUT });
      return ctx.plucks().length;
    };
    const mourning = bed('mourning');
    const triumph = bed('triumph');
    expect(mourning).toBeGreaterThan(10);
    expect(triumph).toBeGreaterThan(2 * mourning);
    expect(audioErrors).toEqual([]);
  });
});

// ————————————————— reading the game —————————————————

describe('reading the game', () => {
  const calm = (): GameState => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 3, scenario: 'gracchi' });
    s.log = [];
    s.pending = [];
    s.world.wars = [];
    s.era = 'republic';
    delete s.player.command;
    delete s.player.soldier;
    delete s.player.staffPost;
    return s;
  };

  it('moodFor: war on campaign or in civil war, mourning after a death in the house, triumph on the day', () => {
    const s = calm();
    expect(moodFor(s)).toBe('peace');
    s.era = 'civil_war';
    expect(moodFor(s)).toBe('war');
    s.era = 'republic';
    s.world.wars = [{ id: 'w1', name: 'The war in Spain', province: 'hispania', enemyStrength: 50, startedYear: s.year, progress: 0, severity: 2 }];
    expect(moodFor(s)).toBe('peace'); // a war far away
    s.player.soldier = { province: 'hispania' } as unknown as NonNullable<GameState['player']['soldier']>;
    expect(moodFor(s)).toBe('war'); // his war
    delete s.player.soldier;
    s.pending = [{ eventId: 'triumph', ctx: {} }];
    expect(moodFor(s)).toBe('triumph');
    s.pending = [{ eventId: 'death_in_family', ctx: {} }];
    expect(moodFor(s)).toBe('mourning');
    s.pending = [];
    log(s, 'TRIUMPH: Ride up the Capitol — the crowd roars.', 'event');
    expect(moodFor(s)).toBe('triumph');
    s.month = (s.month + 1) % 12;
    if (s.month === 0) s.year++;
    expect(moodFor(s)).toBe('peace'); // the day is over
    log(s, 'Your father, Marcus Vibius, has died.', 'family');
    expect(moodFor(s)).toBe('mourning');
    s.year++;
    expect(moodFor(s)).toBe('peace'); // a year on
    log(s, 'Gaius Vibius dies in his bed, aged 63.', 'bad');
    expect(moodFor(s)).toBe('mourning');
    s.year++;
    s.gameOver = { reason: 'death', score: 10 };
    expect(moodFor(s)).toBe('mourning');
  });

  it('kindForEvent: the crowd for elections, a horn for battle, the drum for a death', () => {
    const cases: [string, SoundKind, string?][] = [
      ['election_won', 'election_won'], ['election_lost', 'election_lost'], ['birth', 'birth'],
      ['death_in_family', 'death'], ['succession', 'death'], ['triumph', 'victory'], ['ovation', 'victory'],
      ['battle', 'battle'], ['battle_deploy', 'battle'], ['battlefield', 'event'], ['ambush', 'battle', '⚔'], ['ambush', 'battle', '⚔️'], ['dinner', 'event', '🍷'],
    ];
    for (const [id, kind, image] of cases) expect(kindForEvent(id, image), id).toBe(kind);
    // the events it names exist
    for (const id of ['election_won', 'election_lost', 'birth', 'death_in_family', 'succession', 'triumph', 'ovation', 'battle', 'battle_deploy']) expect(EVENTS[id], id).toBeDefined();
  });

  it('kindFor: good or bad from the numbers, and the big moments by name', () => {
    const cases: [string, SoundKind][] = [
      ['You were not elected.', 'election_lost'],
      ['You lost the election to Gaius Marius.', 'election_lost'],
      ['You are elected consul.', 'election_won'],
      ['Your legions are routed.', 'defeat'],
      ['You are condemned. −20 Dignitas.', 'bad'],
      ['Your father dies, aged 61.', 'death'],
      ['A great victory! +10 Dignitas.', 'victory'],
      ['Acquitted.', 'good'],
      ['+3 Dignitas, +2 Popularity.', 'good'],
      ['+5 standing with the Optimates.', 'good'],
      ['−5 Popularity, +4 Stress.', 'bad'],
      ['A long rest. −5 Stress.', 'good'],
      ['−500 denarii, +2 Oratory.', 'good'], // money spent is a price paid, not a misfortune
      ['−20 Influence. The motion is tabled.', 'note'],
      ['+2,000 denarii', 'coin'],
      ['You walk in the Forum.', 'note'],
    ];
    for (const [text, kind] of cases) expect(kindFor(text), text).toBe(kind);
    expect(toneOf('+1 Health, −3 Popularity, −2 Dignitas')).toBe('bad');
    expect(toneOf('')).toBe('neutral');
  });

  it('cueFor still answers as the first version did', () => {
    expect(cueFor('You were not elected.')).toBe('fail');
    expect(cueFor('Your legions are routed.')).toBe('fail');
    expect(cueFor('You are elected consul.')).toBe('horn');
    expect(cueFor('+2,000 denarii')).toBe('coin');
    expect(cueFor('Your father dies.')).toBe('death');
    expect(cueFor('You walk in the Forum.')).toBe('choose');
  });
});

// ————————————————— the speaker —————————————————

describe('the speaker in the top bar', () => {
  type VNodeLike = { type: unknown; props: { children?: unknown; d?: string } };
  const paths = (v: unknown): string[] => {
    if (Array.isArray(v)) return v.flatMap(paths);
    if (!v || typeof v !== 'object' || !('props' in v)) return [];
    const n = v as VNodeLike;
    return [...(n.type === 'path' && n.props.d ? [n.props.d] : []), ...paths(n.props.children)];
  };

  it('says its state in words and what a click will do', () => {
    expect(SOUND_TOGGLE_TEXT.all).toMatch(/^Sound on: music and effects\. Click to turn the music off\.$/);
    expect(SOUND_TOGGLE_TEXT.sfx).toMatch(/^Music off: sound effects only\. Click to turn all sound off\.$/);
    expect(SOUND_TOGGLE_TEXT.off).toMatch(/^Sound off\. Click to turn music and effects on\.$/);
  });

  it('draws two waves, one, or a cross', () => {
    const all = paths(SpeakerGlyph({ state: 'all' }));
    const sfx = paths(SpeakerGlyph({ state: 'sfx' }));
    const off = paths(SpeakerGlyph({ state: 'off' }));
    expect([all.length, sfx.length, off.length]).toEqual([3, 2, 2]);
    expect(new Set([all, sfx, off].map((d) => d.join('|'))).size).toBe(3);
  });
});
