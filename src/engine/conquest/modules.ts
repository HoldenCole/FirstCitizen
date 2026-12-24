// The siege and the sea battle of R732, as Conquest plays them (seam.ts): the same scales, the same chance to begin from, and
// what they leave of either side told in the terms of the map.
import { placeOf, type Conquest, type Fight } from './state';
import * as Siege from '../obsidio';
import * as Sea from '../navalia';
import { COMES, HOLDS } from '../pugna';
import { foeOf } from './proelium';
import { MODULES } from './seam';
import { TWISTS } from './twists';

const share = (l: { mine: number; foe: number }) => ({ mine: { mid: 1 - l.mine, wing: (1 - l.mine) * 0.5 }, foe: { mid: 1 - l.foe, wing: (1 - l.foe) * 0.5 } });
MODULES.siege = {
  begin(s, c: Conquest, f: Fight) {
    const p = placeOf(c, f.at), look = foeOf(c, f).look, garr = f.attack ? f.garr ?? 1 : c.towns[f.at].garr;
    return Siege.newObsidio(s, { p: f.p, side: f.attack ? 'out' : 'in', way: (f.attack ? HOLDS : COMES)[look], site: p.port ? 'harbour' : p.ground === 'hills' ? 'rock' : 'plain', food: 3 + garr, of: 8, eye: true, voice: 11, ...((f.attack ? f.used : f.hisUsed).includes('gate') ? { bribed: true } : {}), ...(f.used.includes('ambush') ? { surprise: true } : {}) });
  },
  over: (x) => (x as Siege.Obsidio).over,
  at: (x) => { const o = x as Siege.Obsidio; return { tide: Siege.tide(o), turn: o.turn, of: o.of }; },
  playOut: (s, x) => { Siege.playOut(s, x as Siege.Obsidio, (_s, o) => Siege.wiseMoves(o)); },
  cost: (x) => share(Siege.left(x as Siege.Obsidio)),
};
MODULES.sea = {
  begin(s, c: Conquest, f: Fight) {
    const crow = TWISTS[c.war]?.crow, look = foeOf(c, f).look, heavy = Math.min(3, Math.max(1, Math.round(c.ships[c.me] / 2))), his = Math.min(3, Math.max(1, Math.round(c.ships[c.me === 0 ? 1 : 0] / 2))), line = (n: number): Sea.Kind[] => (['light', 'heavy', 'heavy', 'heavy', 'light'] as Sea.Kind[]).map((k, i) => (k === 'heavy' && Math.abs(i - 2) >= n ? 'light' : k));
    // the raven is worth much on the deck: the crews are weighed against it, so that the day is as likely as the map says
    return Sea.newNavalia(s, { p: f.p + (crow === undefined ? 0 : crow === c.me ? -0.24 : 0.38), way: look === 'romans' ? 'romans' : look === 'punic' || look === 'pikes' ? 'rowers' : 'raiders', mine: line(heavy), foe: line(his), hull: 92, shallows: true, eye: true, ...(crow === c.me ? { crow: true } : crow !== undefined ? { foeCrow: true } : {}), ...(f.used.includes('fresh') ? { reserve: true } : {}) });
  },
  over: (x) => (x as Sea.Navalia).over,
  at: (x) => { const n = x as Sea.Navalia; return { tide: Sea.tide(n), turn: n.turn, of: n.of }; },
  playOut: (s, x) => { Sea.playOut(s, x as Sea.Navalia, (_s, n) => Sea.wiseSignals(n)); },
  cost: (x) => share(Sea.left(x as Sea.Navalia)),
};
