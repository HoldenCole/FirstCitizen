// What can be seen of the other side, in words and in lines (R743): how a body of his stands, whether it is fresh, tired or shaken,
// what it did last turn, and the sign that engine/mens.ts, mensMuri.ts and mensMaris.ts have given it. Never what it will do: a sign
// fits two or three things. His next move is drawn only for those who ask for it in the settings, and in the war that teaches.
import { breathOf, seesPlan, type Acies, type FoeAct, type Order } from '../engine/acies';
import { near, type Mind, type Sign as FieldSign } from '../engine/mens';
import type { Sign as SeaSign } from '../engine/mensMaris';
import { fieldMeans, goodFor, sayMeans, seaMeans, wallMeans } from '../engine/signa';
import type { Sign as WallSign } from '../engine/mensMuri';
import type { Navalia, ShipAct } from '../engine/navalia';
import type { InAct, Obsidio, OutAct } from '../engine/obsidio';
import { area, path, puffs, series, type Plan } from './fieldArt';
import { store } from './store';
import { n } from './titleScene';

/** He has asked to be told what comes (settings: Show the enemy's next move). */
export const told = (): boolean => store.prefs.nextMove === true;

// —— who he is ——
/** Hannibal: cunning. Before the first blow, and for as long as nothing else is worth the line. */
export const temperLine = (m: Mind | undefined, name?: string): string => (m ? name ? `${name}: ${m.t}.` : `Their general is called ${m.t}.` : '');
/** why he did what he did, when it is over */
export const whyLine = (m: Mind | undefined): string => (m?.why ?? '').replace(/^He /, 'Their general '); // under a victory nobody knew who "he" was (R788)

// —— the field ——
export const FOOT: Record<FieldSign, string> = { close: 'closing up', stir: 'stirring', gaps: 'gaps', still: 'standing', column: 'column', loose: 'at ease' };
const DID: Record<FoeAct, string> = { stand: 'stood', press: 'came on', charge: 'charged', feign: 'drew back', shoot: 'shot', flank: 'went round', rest: 'drew breath', beasts: 'sent the elephants', close: 'closed in' };
/** Mist, dust and night hide a part of their line, and its sign with it: only from close by is it seen (R804: until then the sign stood there all the same). */
export const veiled = (a: Acies, i: number): boolean => !!a.blind && !!a.mind && a.foe[i].up && !near(a, i) && !seesPlan(a, i);
export const veil = (a: Acies): string => (a.mist ? 'mist' : a.night ? 'dark' : 'unseen');
export const seenField = (a: Acies, i: number): string => { const x = a.mind?.sign[i] as FieldSign | ''; return !a.foe[i].up || !x ? '' : veiled(a, i) ? veil(a) : FOOT[x]; };
export const howField = (a: Acies, i: number): string => { const b = a.foe[i]; return !b.up ? '' : b.nerve < 32 ? 'shaken' : b.tired > 62 ? 'spent' : b.tired > 36 ? 'tired' : a.turn > 1 && b.tired < 8 ? 'fresh' : ''; };
const twice = (l: string[]): string => { const [x, y] = l.slice(-2); return !x ? '' : !y ? `They ${x}.` : x === y ? `They ${x}, twice running.` : `They ${x}, then ${y}.`; };
/** What stood before this body in the last two turns, and dust behind it now. */
export function sawField(a: Acies, i: number): string { const m = a.mind; if (!m || !a.foe[i].up) return ''; if (m.dust === i && !veiled(a, i)) return 'There is dust behind them.'; return twice(m.hist.map((h) => DID[h[i] as FoeAct] ?? 'stood')); }
export const sureField = (a: Acies, i: number): boolean => near(a, i);
/** What the sign over a part of his line can be (R744, engine/signa.ts): two or three things, and never which of them it is. */
export const COMES: Record<FoeAct, string> = { stand: 'wait', press: 'come on', charge: 'charge', feign: 'draw you on', shoot: 'shoot', flank: 'ride round you', rest: 'rest', beasts: 'send the elephants', close: 'close in' };
export const meansField = (a: Acies, i: number): string => veiled(a, i) ? `${veil(a).replace(/^./, (x) => x.toUpperCase())}: ride there, or send riders, to see them.` : sayMeans(seenField(a, i), fieldMeans(a, i), COMES);
/** What an order is good against, and what it costs you whatever he does. */
export function orderField(o: Order): [string, string] | undefined {
  const b = breathOf(o.act), wind = b > 0 ? `breath −${b}` : `breath +${-b}`;
  const good = goodFor('field', o.act); return !good || o.act === 'volley' ? undefined : [good, o.act === 'scout' ? '' : o.act === 'give' ? 'a step back' : wind];
}
/** The signs, drawn: ranks closed behind their shields, gaps with the ground in them, a column with its dust, standards that move. */
export function signsField(p: Plan, a: Acies): string {
  const m = a.mind; if (!m || a.over) return ''; let o = '';
  a.foe.forEach((b, i) => {
    if (!b.up) return; const x = p.cx(i, true), y = p.fy + b.pos * p.step, w = p.bw * 0.92, h = p.bh, s = m.sign[i] as FieldSign | '', r = series(i * 7 + a.turn * 13);
    if (veiled(a, i)) { o += [-0.62, -0.2, 0.22, 0.6].map((k, j) => puffs(x + (j % 2 ? 9 : -9), y + h * k, w * (1.02 - Math.abs(k) * 0.2), i * 5 + j + a.turn)).join(''); return; }
    if (s === 'close') { let d = ''; for (let k = 0; k < 15; k++) d += `M ${n(x - w / 2 + (k * w) / 14)} ${n(y + h / 2 + 1)} v 9 `; o += path(`M ${n(x - w / 2 - 5)} ${n(y + h / 2 + 9)} H ${n(x + w / 2 + 5)}`, 'line', 4.4) + path(d, 'line', 2.2); }
    if (s === 'stir') o += `<g opacity=".7">${puffs(x, y + h / 2 + 8, w * 0.8, i + a.turn)}</g>${[-0.3, 0.02, 0.33].map((k) => { const q = x + w * k + (r() - 0.5) * 12, z = y - h * 0.1, t = (r() - 0.5) * 16; return path(`M ${n(q)} ${n(z)} l ${n(t)} -34`, 'line', 2.4) + `<path d="M ${n(q + t)} ${n(z - 34)} l 17 5 l -15 8 Z" fill="var(--fg-foe)" stroke="var(--fg-line)" stroke-width="1"/>`; }).join('')}`;
    if (s === 'gaps') for (const k of [-0.2, 0.2]) { const q = x + w * k; o += area(`M ${n(q - 9)} ${n(y - h / 2 - 8)} C ${n(q - 3)} ${n(y)} ${n(q - 13)} ${n(y + 8)} ${n(q - 8)} ${n(y + h / 2 + 8)} H ${n(q + 9)} C ${n(q + 4)} ${n(y + 6)} ${n(q + 13)} ${n(y - 6)} ${n(q + 8)} ${n(y - h / 2 - 8)} Z`, 'ground'); }
    if (s === 'column') { const e = i < a.foe.length / 2 ? 1 : -1; o += `<g opacity=".8">${puffs(x - e * w * 0.44, y - h * 0.34, w * 0.42, i + 3)}${puffs(x - e * w * 0.3, y - h * 0.62, w * 0.3, i + 6)}</g>`; }
  });
  if (m.dust !== undefined) o += puffs(p.cx(m.dust, true), p.sy + 4, p.bw * 0.86, 31) + puffs(p.cx(m.dust, true) + 14, p.sy + 22, p.bw * 0.6, 37);
  return o;
}

// —— a wall ——
export const WALL: Record<WallSign, string> = { ladders: 'ladders ready', timber: 'timber coming up', earth: 'baskets of earth', engines: 'engines wound', watch: 'men on the watch', torches: 'torches lit', gate: 'noise at the small door', hammers: 'hammering', crowd: 'a crowd', quiet: 'quiet' };
const DONE: Record<OutAct | InAct, string> = { ram: 'brought up a ram', tower: 'built a tower', mine: 'dug', shoot: 'shot', guard: 'stood guard', storm: 'came with ladders', ring: 'dug their ring', herald: 'sent a herald', sally: 'came out', fire: 'threw fire', counter: 'dug back', mend: 'mended the wall', man: 'crowded here', ration: 'cut the bread', treat: 'asked for a truce', scout: '', own: '' };
export const seenWall = (o: Obsidio, i: number): string => { const x = o.mind?.sign[i] as WallSign | ''; return !x || o.over ? '' : WALL[x]; };
export function sawWall(o: Obsidio, i: number): string {
  const h = o.mind?.hist ?? []; if (!h.length) return ''; const at = h[h.length - 1].filter((x) => x.endsWith(String(i)) && !x.endsWith('-1')).map((x) => DONE[x.replace(/-?\d$/, '') as OutAct]).filter(Boolean);
  return at.length ? `Last round they ${[...new Set(at)].join(', and ')}${at.some((x) => x.endsWith('here')) ? '' : ' here'}.` : 'Last round they did nothing here.';
}
export const BEFORE: Record<OutAct | InAct | 'none', string> = { none: 'do nothing', ram: 'bring up a ram', tower: 'build a tower', mine: 'dig a mine', shoot: 'shoot', guard: 'stand guard', storm: 'bring ladders', ring: 'dig their ring', herald: 'send a herald', sally: 'come out', fire: 'throw fire', counter: 'dig to your mine', mend: 'mend the wall', man: 'send men here', ration: 'cut their bread', treat: 'ask for time', scout: 'look', own: 'do nothing' };
/** ...at a place of the wall */
/** Nobody hammers for show: without a mine of yours it is their wall, before a breach or behind it. A mine that is not there is not named. */
export const meansWall = (o: Obsidio, i: number): string => o.side === 'out' && o.mind?.sign[i] === 'hammers' && !o.over && o.posts[i].work?.kind !== 'mine' ? 'Hammering: they mend the wall, or build a new one behind it.' : sayMeans(seenWall(o, i), wallMeans(o, i), BEFORE);
/** A sign at one place of the wall: `y` is the top of it, `foot` the ground before it, `camp` where the army lies. */
export function signsWall(o: Obsidio, at: { x: (i: number) => number; half: number; top: number; foot: number; camp: number; up: 1 | -1; flame: (x: number, y: number, k: number) => string }): string {
  const m = o.mind; if (!m || o.over) return ''; let s = '';
  m.sign.forEach((q, i) => {
    const x = at.x(i), w = at.half, up = at.up, c = at.camp - up * 78;
    switch (q as WallSign) {
      case 'ladders': s += [0, 1].map((k) => path(`M ${n(x - w * 0.55 + k * 12)} ${n(c + k * 22)} h ${n(w * 0.8)} M ${n(x - w * 0.55 + k * 12)} ${n(c + 11 + k * 22)} h ${n(w * 0.8)} ${Array.from({ length: 9 }, (_, q) => `M ${n(x - w * 0.51 + k * 12 + q * w * 0.09)} ${n(c + k * 22)} v 11`).join(' ')}`, 'line', 2.8)).join(''); break;
      case 'timber': s += [0, 1, 2].map((k) => `<path d="M ${n(x - w * 0.5 + k * 9)} ${n(c + k * 9)} h ${n(w * 0.62)}" stroke="var(--fg-beam)" stroke-width="8" stroke-linecap="round"/>${path(`M ${n(x - w * 0.5 + k * 9)} ${n(c + k * 9 + 4)} h ${n(w * 0.62)}`, 'line', 1.3)}`).join(''); break;
      case 'earth': s += area(`M ${n(x - 46)} ${n(c + 16)} q 20 -34 44 -32 q 26 -2 48 32 Z`, 'fold') + path(`M ${n(x - 46)} ${n(c + 16)} q 20 -34 44 -32 q 26 -2 48 32`, 'line', 1.8); break;
      case 'engines': s += path(`M ${n(x - w * 0.45)} ${n((o.side === 'out' ? at.top - 6 : c))} l 26 -20 M ${n(x - w * 0.45)} ${n((o.side === 'out' ? at.top - 6 : c) - 20)} l 26 20 M ${n(x + w * 0.35)} ${n((o.side === 'out' ? at.top - 6 : c))} l 26 -20 M ${n(x + w * 0.35)} ${n((o.side === 'out' ? at.top - 6 : c) - 20)} l 26 20`, 'line', 4); break;
      case 'torches': s += [-0.36, 0, 0.36].map((k) => path(`M ${n(x + k * w)} ${n(at.top - 4)} v -16`, 'line', 3) + at.flame(x + k * w, at.top - 18, 0.44)).join(''); break;
      case 'gate': s += path(`M ${n(x - 17)} ${n(at.foot)} v -34 q 17 -15 34 0 v 34`, 'line', 3.4) + `<path d="M ${n(x - 6)} ${n(at.foot)} v -30 l 20 8 v 28 Z" fill="var(--fg-line)"/>`; break;
      case 'hammers': s += path(`M ${n(x - 42)} ${n(at.foot - 2)} V ${n(at.top - 8)} M ${n(x + 42)} ${n(at.foot - 2)} V ${n(at.top - 8)} M ${n(x - 52)} ${n((at.foot + at.top) / 2)} h 104`, 'beam', 5); break;
      case 'crowd': s += path(Array.from({ length: 13 }, (_, k) => `M ${n(x - w * 0.6 + (k * w * 1.2) / 12)} ${n(at.top - 7 - (k % 3) * 3)} h .1`).join(' '), 'line', 9); break;
      case 'watch': s += path(`M ${n(x - w * 0.5)} ${n(c + 20)} Q ${n(x)} ${n(c - 26 * up)} ${n(x + w * 0.5)} ${n(c + 20)}`, 'line', 3, 'fg-dots'); break;
      default: break;
    }
  });
  return s;
}

// —— the sea ——
export const WATER: Record<SeaSign, string> = { oars: 'oars out', decks: 'men on deck', smoke: 'smoke', swing: 'swinging', quiet: 'lying still' };
const ROWED: Record<ShipAct, string> = { stand: 'lay still', ram: 'rammed', shear: 'went for your oars', board: 'boarded', fire: 'threw fire', back: 'backed water', round: 'came round', cut: 'cut loose', own: 'lay still' };
export const seenSea = (v: Navalia, i: number): string => { const x = v.mind?.sign[i] as SeaSign | ''; return !x || !v.foe[i].up || v.over ? '' : WATER[x]; };
export const sawSea = (v: Navalia, i: number): string => (v.foe[i].up && !v.over ? twice((v.mind?.hist ?? []).map((h) => ROWED[(h.find((x) => x.endsWith(String(i)))?.replace(/\d$/, '') ?? 'stand') as ShipAct])) : '');
export const AFLOAT: Record<ShipAct, string> = { stand: 'stay', ram: 'ram', shear: 'go for your oars', board: 'board', fire: 'throw fire', back: 'back away', round: 'come round', cut: 'cut loose', own: 'lie still' };
/** ...of a squadron */
export const meansSea = (v: Navalia, i: number): string => sayMeans(seenSea(v, i), seaMeans(v, i), AFLOAT);
export function signsSea(p: Plan, v: Navalia, y: (i: number) => number): string {
  const m = v.mind; if (!m || v.over) return ''; let o = '';
  m.sign.forEach((q, i) => {
    if (!v.foe[i].up || v.locked[i]) return; const x = p.cx(i, true), z = y(i), w = p.bw;
    switch (q as SeaSign) {
      case 'oars': o += path([-0.34, 0, 0.34].map((k) => `M ${n(x + w * k - 13)} ${n(z + 62)} q 13 15 26 0 M ${n(x + w * k - 8)} ${n(z + 74)} q 8 10 16 0`).join(' '), 'glint', 4); break;
      case 'decks': o += path(Array.from({ length: 11 }, (_, k) => `M ${n(x - w * 0.36 + (k % 3) * w * 0.36 + ((k * 7) % 5) * 3 - 6)} ${n(z - 26 + Math.floor(k / 3) * 13)} h .1`).join(' '), 'line', 7); break;
      case 'smoke': o += `<g opacity=".85">${puffs(x + 8, z - 52, w * 0.34, i + 3)}${puffs(x + 22, z - 76, w * 0.24, i + 8)}</g>`; break;
      case 'swing': o += path(`M ${n(x - w * 0.3)} ${n(z + 66)} q ${n(w * 0.3)} 22 ${n(w * 0.62)} -8 M ${n(x - w * 0.18)} ${n(z + 80)} q ${n(w * 0.22)} 14 ${n(w * 0.44)} -8`, 'glint', 3.4); break;
      default: break;
    }
  });
  return o;
}
/** How a battle stands, when nothing has broken: where the chance of the day is told beside it, by that number, so that the two never quarrel (R744) */
export const byOdds = (p: number): string => (p >= 0.68 ? 'You have the better of it.' : p >= 0.55 ? 'You are a little ahead.' : p > 0.45 ? 'It is even.' : p > 0.32 ? 'They are a little ahead.' : 'They have the better of it.');
