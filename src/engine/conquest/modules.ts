// The siege and the sea battle of R732, as Conquest plays them (seam.ts): the same scales, the same chance to begin from, and
// what they leave of either side told in the terms of the map.
import { placeOf, type Conquest, type Fight } from './state';
import * as Siege from '../obsidio';
import * as Sea from '../navalia';
import { COMES, HOLDS } from '../pugna';
import { foretold, playPlain, weighFoe } from './augur';
import { foeOf, power } from './proelium';
import { clamp } from '../rng';
import { MODULES } from './seam';
import { TWISTS } from './twists';
import { plainWits } from './wits';
import { isFirst } from './first';

/** The towns of the small war that teaches (R744): old walls and little corn, so that they are open, or worth a storm, on the second or third turn. The chance is weighed as everywhere. */
const LOW = { wall: 48, food: 2, of: 6 };
const share = (l: { mine: number; foe: number }) => ({ mine: { mid: 1 - l.mine, wing: (1 - l.mine) * 0.5 }, foe: { mid: 1 - l.foe, wing: (1 - l.foe) * 0.5 } });
MODULES.siege = {
  begin(s, c: Conquest, f: Fight) {
    const p = placeOf(c, f.at), look = foeOf(c, f).look, garr = f.attack ? f.garr ?? 1 : c.towns[f.at].garr;
    // the men who are there, and no others: five bands on the wall are a full garrison, and one is a third of it
    const host = c.armies.find((a) => a.id === (f.attack ? f.mine : f.foe)), out = Math.round(clamp(46 + 10 * (host?.units ?? []).reduce((n, u) => n + power(u), 0), 56, 126)), town = Math.round(clamp(24 + 14 * garr, 38, 116));
    const o = Siege.newObsidio(s, { p: 0.5, men: f.attack ? out : town, foeMen: f.attack ? town : out, side: f.attack ? 'out' : 'in', way: (f.attack ? HOLDS : COMES)[look], site: p.port ? 'harbour' : p.ground === 'hills' ? 'rock' : 'plain', food: 3 + garr, of: 8, eye: true, voice: 11, ...((f.attack ? f.used : f.hisUsed).includes('gate') ? { bribed: true } : {}), ...(f.used.includes('ambush') ? { surprise: true } : {}), mind: plainWits(c, f), ...(isFirst(c) && f.attack ? LOW : {}) });
    o.from = { out, in: town };
    const day = weighFoe('siege', f.p, (k) => { const x = JSON.parse(JSON.stringify(o)) as Siege.Obsidio; if (f.attack) { x.in.q = clamp(k, 0.5, 2.4); for (const y of x.posts) { y.men = Math.round(y.men * clamp(k, 0.7, 1.5) ** 0.3); if (k > 2.4) y.wall = Math.round(y.wall * (1 + (Math.min(k, 3.6) - 2.4) * 0.12)); } if (k > 2.4) x.out.q = 2.4 / k; /* a garrison can be only so good: beyond that his own men find it the harder */ } else x.out.q = k; return x; }, c.level);
    if (f.attack) (day as Siege.Obsidio).grace = true; // after the weighing: the turn that he may be given makes no garrison the stronger for it
    return day;
  },
  over: (x) => (x as Siege.Obsidio).over,
  at: (x) => { const o = x as Siege.Obsidio; return { tide: foretold('siege', o), turn: o.turn, of: o.of }; },
  playOut: (s, x) => { playPlain('siege', x as Siege.Obsidio, s); },
  cost: (x) => share(Siege.left(x as Siege.Obsidio)),
};
MODULES.sea = {
  begin(s, c: Conquest, f: Fight) {
    const crow = TWISTS[c.war]?.crow, look = foeOf(c, f).look, heavy = Math.min(3, Math.max(1, Math.round(c.ships[c.me] / 2))), his = Math.min(3, Math.max(1, Math.round(c.ships[c.me === 0 ? 1 : 0] / 2))), line = (n: number): Sea.Kind[] => (['light', 'heavy', 'heavy', 'heavy', 'light'] as Sea.Kind[]).map((k, i) => (k === 'heavy' && Math.abs(i - 2) >= n ? 'light' : k));
    const n = Sea.newNavalia(s, { p: 0.5, way: look === 'romans' ? 'romans' : look === 'punic' || look === 'pikes' ? 'rowers' : 'raiders', mine: line(heavy), foe: line(his), hull: Sea.hulls(c.ships[c.me], c.ships[c.me === 0 ? 1 : 0]), foeHull: Sea.hulls(c.ships[c.me === 0 ? 1 : 0], c.ships[c.me]), shallows: true, eye: true, ...(crow === c.me ? { crow: true } : crow !== undefined ? { foeCrow: true } : {}), ...(f.used.includes('fresh') ? { reserve: true } : {}), mind: plainWits(c, f) });
    n.from = { mine: Sea.weight(n.mine), foe: Sea.weight(n.foe) };
    // the raven is worth much on the deck: it is weighed with the crews, so that the day is as likely as the map says
    return weighFoe('sea', f.p, (k) => { const x = JSON.parse(JSON.stringify(n)) as Sea.Navalia; for (const y of x.foe) y.q *= k; return x; }, c.level);
  },
  over: (x) => (x as Sea.Navalia).over,
  at: (x) => { const n = x as Sea.Navalia; return { tide: foretold('sea', n), turn: n.turn, of: n.of }; },
  playOut: (s, x) => { playPlain('sea', x as Sea.Navalia, s); },
  cost: (x) => share(Sea.left(x as Sea.Navalia)),
};
