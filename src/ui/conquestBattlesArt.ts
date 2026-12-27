// The great battles (R738) as they are drawn: over the field, the wall and the sea of every battle this file lays the one thing
// that was only there on that day, and says the few words that go with it. The rules are engine/conquest/pugnae.ts; what is
// shown here is read out of the battle as it stands, so that the picture never says anything that is not so.
import { battleOf } from '../data/conquest/battles';
import { canMeet, crushes, drowns, hollow, isOut, level, MOON, NOON, out3, publius, ROAD, slipped, SLIP, SPENT, type Great } from '../engine/conquest/pugnae';
import { seesPlan } from '../engine/acies';
import { told } from './foeSigns';
import { nameOf, rounds } from '../engine/obsidio';
import type { Pugna } from '../engine/pugna';
import type { OwnWords } from './fieldGame';
import { area, arrow, path, puffs, series, tip, treeTop, type Plan } from './fieldArt';
import { groundOf } from './siegeArt';
import { camel } from './stageFigures';
import { n } from './titleScene';
import { bodyOf } from './warField';
import { HORIZON, tree, type TreeKind } from './warLand';
import { elephants } from './warMen';
import { waiting } from './warSea';
import { thrower } from './warSiege';

type Given = readonly { act: string; lane?: number; at?: number }[];
const pct = (p: number): string => `${Math.round(p * 100)}%`;
/** Hannibal's elephants, behind the line until they are loosed */
const herdAt = (p: Plan, herd: number): string => (herd ? `<g transform="translate(${n(p.W / 2 - p.bw * 1.5)} ${n(p.ry + 34)}) scale(.86)">${elephants('our', true, herd, Math.max(66, p.bw * 0.5) * herd)}</g>` : '');
const ownAt = (l: Given): number => { const o = l.find((x) => x.act === 'own'); return o ? o.lane ?? o.at ?? -1 : -9; };
const times = (k: number): string => `${k} turn${k === 1 ? '' : 's'}`;
/** a figure of the stage, made small enough to stand on the field */
const small = (art: string, x: number, y: number, k: number, flip = false): string => `<g transform="translate(${n(x)} ${n(y)}) scale(${flip ? -k : k} ${k})">${art}</g>`;
/** water that lies across the sheet or down it, between two uneven banks */
function river(at: [number, number][], w: number, seed: number, /** where it comes from, if it comes down the sheet: small there, and wider as it comes nearer */ far?: [number, number]): string {
  const wide = (y: number) => (far ? w * (0.16 + 0.94 * Math.max(0, (y - far[0]) / (far[1] - far[0]))) : w);
  const r = series(seed), one = (d: number) => at.map(([x, y], i) => { const a = at[Math.max(0, i - 1)], b = at[Math.min(at.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = -(b[1] - a[1]) / l, v = (b[0] - a[0]) / l, k = d * (wide(y) / 2 + (r() - 0.5) * wide(y) * 0.25); return [x + u * k, y + v * k] as const; });
  const line = (l: (readonly [number, number])[]) => l.map(([x, y], i) => (i ? `S ${n((l[i - 1][0] + x) / 2)} ${n((l[i - 1][1] + y) / 2 + (l[i - 1][1] === y ? 0 : 0))} ${n(x)} ${n(y)}` : `${n(x)} ${n(y)}`)).join(' '), up = one(-1), lo = one(1).reverse();
  let rip = ''; for (let k = 0; k < at.length * 5; k++) { const i = Math.floor(r() * (at.length - 1)), t = r(), x = at[i][0] + (at[i + 1][0] - at[i][0]) * t, y = at[i][1] + (at[i + 1][1] - at[i][1]) * t; rip += `M ${n(x + (r() - 0.5) * wide(y) * 0.5 - (far ? 8 : 0))} ${n(y + (r() - 0.5) * wide(y) * 0.5)} q ${far ? '4 -3 8 0 t 8 0' : '7 -4 14 0 t 14 0'} `; }
  return area(`M ${line(up)} L ${line(lo)} Z`, 'water') + path(`M ${line(up)} M ${line(lo)}`, 'line', 1.8) + path(rip, 'glint', 1.4);
}
const across = (p: Plan, y: number): [number, number][] => Array.from({ length: 9 }, (_, i) => [-40 + (p.W + 80) * i / 8, y + (i % 2 ? 9 : -9)]);
const skyline = (p: Plan): number => (p.W < 1400 ? HORIZON.tall : HORIZON.wide) + 2;
/** a stream beside the field, from the edge of the sky to the foot of the sheet, a little outwards */
const down = (p: Plan, x: number): [number, number][] => { const hz = skyline(p), s = x > p.W / 2 ? 1 : -1; return Array.from({ length: 8 }, (_, i) => { const t = (i / 7) ** 1.35; return [x - s * 46 * (1 - t) + (i % 2 ? 9 : -9) * (0.3 + t), hz + (p.H + 20 - hz) * t]; }); };
const beside = (p: Plan, right: boolean, w: number, seed: number): string => river(down(p, edge(p, right)), w, seed, [skyline(p), p.H]);
const edge = (p: Plan, right: boolean): number => { const w = p.cx(1) - p.cx(0); return right ? p.cx(4) + w * 0.64 : p.cx(0) - w * 0.64; };
/** a ravine between the two lines, before one lane */
function ravine(p: Plan, lane: number): string {
  const r = series(29), w = p.cx(1) - p.cx(0), y = (p.fy + p.my) / 2, x0 = lane ? p.cx(lane) - w * 0.52 : -40, x1 = lane ? p.W + 40 : p.cx(0) + w * 0.52, k = Math.round((x1 - x0) / 34), top: string[] = [], low: string[] = []; let d = '', e = '';
  for (let i = 0; i <= k; i++) { const x = x0 + (x1 - x0) * i / k, in0 = lane ? Math.min(1, i / 3) : Math.min(1, (k - i) / 3), h = (17 + r() * 13) * in0 + 2; top.push(`${n(x)} ${n(y - h)}`); low.push(`${n(x)} ${n(y + h * 0.8)}`); if (in0 > 0.4) { d += `M ${n(x)} ${n(y - h)} l ${n(-3 + r() * 6)} ${n(h * 0.8)} `; e += `M ${n(x + 9)} ${n(y + h * 0.8)} l ${n(-3 + r() * 6)} ${n(-h * 0.55)} `; } }
  return area(`M ${top.join(' L ')} L ${low.reverse().join(' L ')} Z`, 'rock') + `<path d="M ${top.join(' L ')} L ${[...low].join(' L ')} Z" fill="var(--fg-line)" opacity=".34"/>` + path(`M ${top.join(' L ')}`, 'line', 2.4) + path(`M ${low.join(' L ')}`, 'line', 2) + path(d, 'line', 1.6) + path(e, 'line', 1.2);
}
/** the hill under one of their bodies, as the field draws one under ours */
function hill(p: Plan, i: number): string {
  const x = p.cx(i, true), at = (k: number) => { const a = p.bw * (0.86 - k * 0.14), y = p.fy + 62 - k * 17, t = y - 124 + k * 22; return `M ${n(x - a)} ${n(y)} C ${n(x - a * 0.7)} ${n(t)} ${n(x + a * 0.7)} ${n(t)} ${n(x + a)} ${n(y)}`; };
  return area(`${at(0)} Z`, 'rise') + [0, 1, 2, 3].map((k) => path(at(k), 'line', k ? 1 : 1.6)).join('');
}
/** trees, and the standards that can be seen among them by whoever knows where to look */
function wood(p: Plan, x: number, y: number, w: number, h: number, seed: number, hides?: 'our' | 'their'): string {
  const r = series(seed), at = Array.from({ length: Math.round(w * h / 1500) }, () => { const a = r() * 6.28, k = Math.sqrt(r()); return [x + Math.cos(a) * k * w / 2, y + Math.sin(a) * k * h / 2] as const; }).sort((a, b) => a[1] - b[1]);
  const flags = hides ? [-0.22, 0.02, 0.25].map((k, i) => { const q = x + w * k, z = y + (i % 2 ? 6 : -8); return path(`M ${n(q)} ${n(z + 16)} V ${n(z - 26)}`, 'line', 2.6) + `<path d="M ${n(q - 9)} ${n(z - 26)} h 18 v 13 l -5 -3 l -4 4 l -4 -4 l -5 3 Z" fill="var(--fg-${hides}-flag)" stroke="var(--fg-line)" stroke-width="1.3"/>`; }).join('') : '';
  const half = Math.floor(at.length * 0.6); void p;
  return at.slice(0, half).map(([a, b]) => treeTop(a, b, 0.95 + r() * 0.5)).join('') + flags + at.slice(half).map(([a, b]) => treeTop(a, b, 0.95 + r() * 0.5)).join('');
}
/** a few hundred men, small: a body seen at some distance from the line */
const troop = (p: Plan, x: number, y: number, k: number, foe: boolean, look: Pugna['look'], str = 100): string => `<g transform="translate(${n(x)} ${n(y)}) scale(${k * 1.1})">${bodyOf(p, look, { str, nerve: 100, tired: 0, pos: 0, up: true, q: 1 }, foe ? 6 : 9, foe)}</g>`;
/** the road of men who go round behind the line, from one end to the other */
const round = (p: Plan, foe: boolean, from: number, to: number, c: 'us' | 'foe'): string => { const s = foe ? -1 : 1, y0 = foe ? p.fy : p.my, y = y0 + s * (p.bh / 2 + 78), a = p.cx(from), b = p.cx(to) + (to > from ? 1 : -1) * p.bw * 0.62; return path(`M ${n(a)} ${n(y0 + s * (p.bh / 2 + 8))} C ${n(a)} ${n(y)} ${n(a)} ${n(y)} ${n((a + b) / 2)} ${n(y)} S ${n(b)} ${n(y)} ${n(b)} ${n(y0 + s * 18)}`, c, 7, 'fg-dots') + area(tip(b, y0 + s * 4, 0, -s, 22), c); };
/** the great engine of the fifteenth legion, as whoever faces it or stands behind it sees it */
const engine = (x: number, y: number, up: 1 | -1): string => `<g transform="translate(${n(x)} ${n(y)}) scale(1.5)">${thrower(up)}</g>`;
/** the moon low behind their line, or behind whoever looks, who sees only its light; and what the night takes */
const night = (p: Plan, up: boolean, mine: boolean): string => {
  const y = skyline(p) - 40, x = p.W * 0.5 + (p.W > 1500 ? 430 : 210);
  return `<rect width="${p.W}" height="${p.H}" fill="#0a1030" opacity="${up ? 0.12 : 0.3}"/>${up && !mine ? `<circle cx="${n(x)}" cy="${y}" r="120" fill="#fff3c8" opacity=".14"/><circle cx="${n(x)}" cy="${y}" r="70" fill="#fff3c8" opacity=".2"/><circle cx="${n(x)}" cy="${y}" r="34" fill="#fbf0cd" stroke="#0a1030" stroke-width="1.5"/><path d="M ${n(x - 12)} ${y - 8} q 8 -6 14 2 M ${n(x + 2)} ${y + 12} q 8 2 12 -6" fill="none" stroke="#c9b98c" stroke-width="2.4"/>` : ''}`;
};
const rain = (p: Plan): string => { const r = series(77); let d = ''; for (let k = 0; k < p.W / 9; k++) d += `M ${n(r() * p.W)} ${n(r() * p.H)} l -7 26 `; return path(d, 'glint', 1.3).replace('/>', ' opacity=".5"/>'); };
const line2 = (g: Great): string => battleOf(g.id)!.hosts[g.me].say;

/** What a battle has of its own, for the screens that draw it. */
export function wordsOf(g: Great, look: Pugna['look']): OwnWords {
  const x = battleOf(g.id)!, me = g.me, a = g.a!, o = g.b!, v = g.n!, m = (g.a ?? g.b ?? g.n)!.mark ?? {}, tags = x.hosts[me].line.map((l) => l.tag);
  const w: OwnWords = { line: line2(g), ...(tags.length ? { names: tags } : {}) }, foes = [...x.hosts[me === 0 ? 1 : 0].line].reverse().map((l) => l.tag);
  switch (`${g.id}${me}`) {
    case 'cannae0': case 'cannae1': return { ...w,
      under: (p) => beside(p, me === 0, 66, 5),
      ...(me === 1 ? { verb: (q, i) => (q === 'give' && i === 2 ? 'Draw them in' : undefined), state: (i) => (i === 2 && hollow(a) ? `${hollow(a)} of 3 deep` : undefined) }
        : { verb: (q) => (q === 'own' ? 'Turn the outer files' : undefined), cost: (q) => (q === 'own' ? 'the Libyans do a quarter' : undefined), state: (i) => (i === 2 && m.turned ? 'facing both ways' : i === 2 && a.mine[2].up && a.mine[2].pos >= 1 ? 'in the hollow' : undefined) }) };
    case 'metaurus0': { const gone = m.left ? a.turn - m.left : -1; return { ...w, apart: (i) => !canMeet(g, i), none: (i) => (i === 4 && gone > 0 && !m.cross ? 'A few men keep the fires here. Nero has gone round.' : undefined),
      verb: (q) => (q === 'own' ? 'March round behind the line' : undefined), cost: (q) => (q === 'own' ? 'on their flank in 2 turns' : undefined), does: (i) => (i === 4 && !m.cross && a.foe[4].up ? 'on their hill' : undefined),
      state: (i) => (i === 4 && a.mine[4].up ? (gone === 1 ? 'on the march' : gone > 1 && !m.cross ? 'on their flank' : !m.cross ? 'at the ravine' : undefined) : undefined),
      under: (p) => (m.cross ? '' : ravine(p, 4)), over: (p, l) => (ownAt(l) === 4 || gone === 1 ? round(p, false, 4, 0, 'us') : gone > 1 ? troop(p, p.cx(0) - p.bw * 0.86, p.fy + 26, 0.55, false, look, 80) + arrow(p.cx(0) - p.bw * 0.8, p.fy, p.cx(0, true) - p.bw * 0.4, p.fy, 'us', 9) : '') }; }
    case 'metaurus1': { const gone = m.left ? a.turn - m.left : -1; return { ...w, apart: (i) => !canMeet(g, i),
      verb: (q) => (q === 'own' ? 'Wake the Gauls' : undefined), cost: (q) => (q === 'own' ? 'over the ravine next turn' : undefined), does: (i) => (i === 0 && !m.cross ? (gone >= 0 ? 'watch fires, no men' : 'at the ravine') : undefined), state: (i) => (i === 0 && !m.cross && a.mine[0].up ? (m.wake ? 'coming down' : 'asleep') : undefined),
      under: (p) => (m.cross ? '' : ravine(p, 0)), over: (p) => (gone === 1 ? (told() ? round(p, true, 0, 4, 'foe') : puffs(p.cx(2), p.sy + 10, p.bw * 1.4, 12)) : gone > 1 ? troop(p, p.cx(4) + p.bw * 0.86, p.my - 26, 0.55, true, look, 80) + arrow(p.cx(4) + p.bw * 0.8, p.my, p.cx(4) + p.bw * 0.46, p.my, 'foe', 9) : '') }; }
    case 'zama0': return { ...w, verb: (q) => (q === 'own' ? 'Open lanes in the line' : undefined), cost: (q) => (q === 'own' ? 'good against elephants, weak against swords' : undefined),
      over: (p, l) => (ownAt(l) < -1 || !told() ? '' : [1, 2, 3].filter((i) => a.plan[i]?.act === 'beasts').map((i) => [-0.32, 0, 0.32].map((k) => arrow(p.cx(i) + p.bw * k, p.fy + p.bh / 2 + 56, p.cx(i) + p.bw * k, p.my + p.bh / 2 + 40, 'foe', 5)).join('')).join('')) };
    case 'zama1': return { ...w, note: () => [['Elephants', m.herd ? `${times(m.herd).replace('turn', 'charge')} left` : 'gone']], verb: (q) => (q === 'own' ? 'Loose the elephants' : undefined), cost: (q, i) => (q === 'own' ? (told() ? (crushes(a, i) ? 'they −26: they are moving' : 'they −6: they open lanes') : 'good against men on the move, one charge a turn') : undefined),
      over: (p, l) => { const i = ownAt(l); return herdAt(p, m.herd) + (i >= 0 ? arrow(p.cx(i), p.ry - 20, p.cx(i), p.fy + p.bh, 'us', 13) : ''); },
      run: (p, l) => { const i = ownAt(l as Parameters<typeof ownAt>[0]), x = p.cx(i, true), y = p.fy + p.bh * 0.9; return i < 0 ? '' : `${herdAt(p, m.herd)}<g transform="translate(${n(x)} ${n(y)})"><g class="wm-herd" style="--dx:${n(p.W / 2 - p.bw * 1.5 - x)}px;--dy:${n(p.ry + 34 - y)}px">${elephants('our', true, 3, p.bw)}</g></g>`; } };
    case 'cynoscephalae0': return { ...w, verb: (q) => (q === 'own' ? 'Turn on their rear' : undefined), cost: (q) => (q === 'own' ? 'good against backs: their right, and a little the middle' : undefined), does: (i) => (m[`raw${i}`] && a.foe[i].up ? 'still forming' : undefined),
      over: (p, l) => (ownAt(l) === 3 ? path(`M ${n(p.cx(3))} ${n(p.my - 60)} C ${n(p.cx(3))} ${n(p.sy - 20)} ${n(p.cx(1))} ${n(p.sy - 20)} ${n(p.cx(1))} ${n(p.fy - p.bh / 2 - 26)}`, 'us', 9) + area(tip(p.cx(1), p.fy - p.bh / 2 - 8, 0, 1, 24), 'us') : '') };
    case 'cynoscephalae1': return { ...w, verb: (q, i) => (q === 'hold' && m[`raw${i}`] ? 'Form up' : undefined), cost: (q, i) => (q === 'hold' && m[`raw${i}`] ? 'in order from the next turn' : undefined),
      state: (i) => (!a.mine[i].up || i < 1 || i > 3 ? undefined : m[`raw${i}`] ? 'not formed' : !level(a, i) ? 'side open' : undefined) };
    case 'aquae0': return { ...w, verb: (q) => (q === 'own' ? 'Call Marcellus on them' : undefined), cost: (q, i) => (q === 'own' ? `${a.foe[i].tired > 62 ? 'they are spent' : a.foe[i].tired > 36 ? 'they are tired' : 'they are fresh'}: once, good against tired men` : undefined),
      under: (p) => wood(p, p.cx(3) + 40, p.sy + 6, p.bw * 2.3, 92, 41, m.out ? undefined : 'our'), over: (p, l) => { const i = ownAt(l); return i >= 0 ? arrow(p.cx(3) + 10, p.sy + 30, p.cx(i, true), p.fy - p.bh / 2 - 6, 'us', 11) : ''; } };
    case 'aquae1': { const now = m.wood === a.turn, t = m.at; return { ...w, verb: (q) => (q === 'own' ? 'Turn the rear ranks about' : undefined), cost: (q) => (q === 'own' ? 'the men from the wood do a fifth' : undefined), note: () => (now ? [['The wood', 'men are coming out of it']] : []), state: (i) => (now && told() && i === t ? 'men behind them' : undefined),
      under: (p) => [1, 2, 3].map((i) => hill(p, i)).join('') + wood(p, p.cx(1) - 40, p.ry + 26, p.bw * 2.3, 88, 41, m.wood && !now ? undefined : 'their'), over: (p) => (!now ? '' : told() ? arrow(p.cx(1), p.ry, p.cx(t), p.my + p.bh / 2 + 8, 'foe', 12) : puffs(p.cx(1) + 60, p.ry + 4, p.bw * 1.1, 5) + troop(p, p.cx(1) + 70, p.ry - 6, 0.5, true, look, 90)) }; }
    case 'carrhae0': return { ...w, note: () => [['Their arrows', m.camels ? 'as many as they like' : a.turn <= (m.dry ?? 0) ? 'for this turn only' : 'gone']], verb: (q) => (q === 'own' ? 'Send Publius for the camels' : undefined), cost: (q) => (q === 'own' ? `he gets there ${pct(publius(told() ? a : { ...a, plan: [] }))}${told() ? '' : ', more if their wing is away'}` : undefined),
      under: (p) => (m.camels ? [0, 1, 2, 3, 4].map((k) => small(camel(), p.cx(1) + k * 116 - 20, p.sy + 26 + (k % 2) * 10, 0.44, true)).join('') : ''), over: (p, l) => (ownAt(l) === 0 ? path(`M ${n(p.cx(0) - 20)} ${n(p.my - 60)} C ${n(p.cx(0) - p.bw * 0.7)} ${n(p.fy)} ${n(p.cx(0))} ${n(p.sy)} ${n(p.cx(1) - 70)} ${n(p.sy + 6)}`, 'us', 9) + area(tip(p.cx(1) - 56, p.sy + 6, 1, 0.1, 24), 'us') : '') };
    case 'carrhae1': return { ...w, note: () => [['Flights of arrows', String(m.arrows ?? 0)], ['Camel trains', String(m.camels ?? 0)]], verb: (q) => (q === 'own' ? 'Bring up the camels' : !m.arrows ? undefined : q === 'hold' ? 'Shoot' : q === 'give' ? 'Parthian shot' : undefined), cost: (q) => (q === 'own' ? 'six flights of arrows' : undefined), state: (i) => (a.mine[i].up && !m.arrows && a.mine[i].tired <= 36 && a.mine[i].nerve >= 32 ? 'no arrows' : undefined),
      under: (p) => Array.from({ length: (m.camels ?? 0) * 3 }, (_, k) => small(camel(), p.cx(2) - 250 + k * 100, p.ry + 46 + (k % 2) * 10, 0.44)).join('') };
    case 'pharsalus0': return { ...w, verb: (q) => (q === 'own' ? 'Raise the fourth line' : undefined), cost: (q) => (q === 'own' ? (told() ? (a.plan[4]?.act === 'flank' ? 'their horse −62' : 'their horse −20: too soon') : 'good against horse that rides round, once') : undefined),
      under: (p) => beside(p, false, 60, 9) + (m.used ? '' : [0, 1, 2].map((k) => troop(p, p.cx(3) + 92 + k * 74, p.my + 134 - k * 13, 0.4, false, look, 100)).join('')), over: (p, l) => (ownAt(l) === 4 ? arrow(p.cx(4) - 40, p.my + 96, p.cx(4) + 6, p.my - 96, 'us', 13, 50) : '') };
    case 'pharsalus1': return { ...w, note: () => (m.cohorts ? [['Behind his horse', m.cohorts > 1 ? 'something stands' : 'a few still stand']] : []), verb: (q) => (q === 'own' ? 'Slingers behind his horse' : undefined), cost: (q) => (q === 'own' ? (m.cohorts > 1 ? 'half of what stands there' : 'the rest of them') : undefined),
      under: (p) => beside(p, true, 60, 9) + (m.cohorts ? `<g opacity=".62">${Array.from({ length: m.cohorts + 1 }, (_, k) => troop(p, p.cx(1) - 92 - k * 74, p.fy - 92 + k * 13, 0.4, true, look, 100)).join('')}</g>` : ''), over: (p, l) => (ownAt(l) === 0 ? path([-34, -12, 12, 34].map((k) => `M ${n(p.cx(0) + k)} ${n(p.my - 50)} Q ${n(p.cx(0) + k - 30)} ${n(p.fy)} ${n(p.cx(0) + 60 + k)} ${n(p.fy - 86)}`).join(' '), 'us', 2.6, 'fg-shot') : '') };
    case 'teutoburg0': return { ...w, note: () => [['Out of the wood', `${out3(a)} of 3`]], verb: (q) => (q === 'own' ? 'March on' : undefined), cost: (q, i) => (q === 'own' ? `${ROAD + a.mine[i].pos > 1 ? `${ROAD + a.mine[i].pos} stages to the open` : 'out of the wood'}` : undefined), state: (i) => (isOut(a, i) ? 'out of the wood' : undefined),
      under: (p) => openLand(p, true) + forest(p, true), over: rain };
    case 'teutoburg1': return { ...w, note: () => [['Got away', `${slipped(a)} of 3`]], verb: (q, i) => (q === 'press' && m[`hid${i}`] ? 'Break cover' : q === 'give' ? 'Back into the trees' : q === 'hold' && m[`hid${i}`] ? 'Keep still' : undefined), state: (i) => (a.mine[i].up && m[`hid${i}`] ? 'in the trees' : undefined), does: (i) => (a.foe[i].up ? ((m[`r${i}`] ?? 0) >= SLIP ? 'got away' : (m[`r${i}`] ?? 0) > 1 ? ['', '', 'a third of the way', 'half of the way', 'nearly out'][m[`r${i}`]] : undefined) : undefined),
      under: (p) => openLand(p, false) + forest(p, false), over: rain };
    case 'cremona0': case 'cremona1': { const up = a.turn >= MOON, wait = MOON - a.turn, at = (p: Plan) => (me ? [p.cx(2) + p.bw * 0.72, p.my + 74, 1] : [p.cx(2) + p.bw * 0.72, p.fy - 76, -1]) as [number, number, 1 | -1]; return { ...w, note: () => [['Moon', up ? (me ? 'in your eyes' : 'behind you') : `in ${times(wait)}`], ['Great engine', m.engine ? (me ? 'ready' : 'shooting at the middle') : 'dead']],
      verb: (q) => (q === 'own' ? (me ? 'Aim the engine here' : 'Cut the engine’s ropes') : undefined), cost: (q) => (q === 'own' ? (me ? 'they −15' : 'two men, 60%') : undefined), does: (i) => (a.foe[i].up && !seesPlan(a, i) ? 'in the dark' : undefined),
      over: (p, l) => (m.engine ? engine(...at(p)) : '') + night(p, up, me === 0) + (me && ownAt(l) >= 0 && m.engine ? arrow(at(p)[0], at(p)[1] - 40, p.cx(ownAt(l)), p.fy + p.bh / 2 + 10, 'us', 7) : m.engine && !me ? arrow(at(p)[0], at(p)[1] + 40, p.cx(2) + 40, p.my - p.bh / 2 - 12, 'foe', 7) : '') }; }
    case 'bedriacum0': case 'bedriacum1': return { ...w, under: (p) => beside(p, me === 1, 74, 11) };
    case 'immae0': return { ...w, verb: (q, i) => (q === 'give' && (i === 0 || i === 4) ? 'Run from them' : undefined), over: heat };
    case 'immae1': return { ...w, does: (i) => (a.foe[i].up && a.mine[i].up && (i === 0 || i === 4) ? (a.foe[i].pos <= -3 ? 'can run no farther' : undefined) : undefined), state: (i) => ((i === 0 || i === 4) && a.mine[i].up && a.mine[i].tired >= SPENT ? 'spent in the heat' : undefined), over: heat };
    case 'milvius0': case 'milvius1': { const mine = me === 1, wet = drowns(a, mine), y = (p: Plan) => (mine ? p.ry + 46 : skyline(p) + 26); return { ...w, note: () => [['The river', wet ? (mine ? 'close behind you' : 'close behind them') : mine ? 'far enough behind' : 'far behind them']],
      under: (p) => river(across(p, y(p)), mine ? 78 : 40, 3) + `<g transform="translate(${n(p.W / 2)} ${n(y(p))}) scale(${mine ? 1 : 0.55})">${[-34, -11, 12, 35].map((k) => `<path d="M -34 ${k - 8} C -40 ${k} -30 ${k + 7} 0 ${k + 7} C 30 ${k + 7} 40 ${k} 34 ${k - 8} Z" fill="var(--fg-beam)" stroke="var(--fg-line)" stroke-width="1.6"/>`).join('')}${area('M -15 -52 H 15 V 52 H -15 Z', 'walk')}${path('M -15 -52 V 52 M 15 -52 V 52', 'line', 2)}${path(Array.from({ length: 12 }, (_, i) => `M -15 ${-46 + i * 8.6} H 15`).join(' '), 'line', 1)}</g>` }; }
    // —— walls ——
    case 'lilybaeum0': case 'lilybaeum1': return { ...w, note: () => [['Wind', m.gale ? 'a gale from the town' : m.next ? 'rising: a gale next round' : 'none']],
      cost: (q) => (m.gale && me === 0 && q === 'guard' ? 'the fire does a third' : undefined), over: (p) => (m.gale || m.next ? gusts(p, !!m.gale) : '') };
    case 'syracusae0': { const f = m.feast - o.turn; return { ...w, note: () => [['The feast', f === 0 ? 'tonight' : f > 0 ? `in ${rounds(f)}` : 'over']], does: (i) => (told() && m.aim === i ? 'engines aim here' : m.aimed === i && f !== 0 ? 'engines threw here' : f === 0 ? 'drunk' : undefined), over: (p) => (told() && m.aim >= 0 && !o.over ? aim(p, m.aim, 'foe') : '') }; }
    case 'syracusae1': { const f = m.feast - o.turn; return { ...w, note: () => [['The feast', f === 0 ? 'tonight' : f > 0 ? `in ${rounds(f)}` : 'over']], verb: (q, i) => (q === 'own' ? (i < 0 ? 'Forbid the feast' : 'Aim the engines here') : undefined), cost: (q, i) => (q === 'own' ? (i < 0 ? 'your heart −12, and the wall is manned' : o.posts[i].work ? 'the work −40' : told() && o.plan.some((z) => z.at === i && z.act === 'storm') ? 'their army −10, heart −7' : 'good against ladders') : undefined), over: (p, l) => { const i = ownAt(l); return i >= 0 ? aim(p, i, 'us') : ''; } }; }
    case 'alesia0': return { ...w, bare: true, end: o.how === 'stormed' ? 'They are over the wall.' : o.how === 'time' ? 'It grows dark, and the lines have held.' : 'The Gauls break, and run for their camps.', note: () => [['The town', m.town < 0 ? 'keeps still' : told() ? `comes out at ${nameOf(o, m.town)}` : 'is coming out'], ['Its men', String(Math.round(m.men))], ['Your horse', m.horse ? (o.turn >= 3 ? 'ready' : `ready in ${rounds(3 - o.turn)}`) : 'has ridden']], verb: (q) => (q === 'own' ? 'Horse behind them' : undefined), cost: (q, i) => (q === 'own' ? (!told() ? 'good against men who storm, once' : o.plan.some((z) => z.at === i && z.act === 'storm') ? 'their army −16, heart −20, once' : 'little: nobody storms here') : undefined),
      over: (p, l) => { const G = groundOf(p, p.W < 1500), i = ownAt(l); return (m.town >= 0 && !o.over && told() ? arrow(p.cx(m.town) + p.bw * 0.4, G.wy - G.h - 150, p.cx(m.town) + p.bw * 0.4, G.wy - G.h - 34, 'foe', 11) : '') + (i >= 0 ? path(`M ${n(p.cx(i) + p.bw * 0.95)} ${n(G.wy)} C ${n(p.cx(i) + p.bw * 1.25)} ${n(G.camp)} ${n(p.cx(i) + p.bw)} ${n(G.camp + 110)} ${n(p.cx(i) + 30)} ${n(G.camp + 92)}`, 'us', 9) + area(tip(p.cx(i) + 12, G.camp + 70, -0.5, -1, 24), 'us') : ''); } };
    case 'alesia1': return { ...w, bare: true, end: o.how === 'stormed' ? 'Your men are over the wall.' : o.how === 'time' ? 'It grows dark, and the lines have held.' : 'Your men break, and run for their camps.', note: () => [['Men in the town', String(Math.round(m.men))], ...(m.riders >= 0 && !told() ? [['Their horse', 'has left its camp'] as [string, string]] : [])], verb: (q) => (q === 'own' ? 'Shout to the town' : undefined), cost: (q) => (q === 'own' ? `they −${Math.round(32 * m.men / 100)} if you storm here too` : undefined), does: (i) => (told() && m.riders === i ? 'their horse rides round here' : undefined),
      over: (p, l) => { const G = groundOf(p, p.W < 1500), i = ownAt(l), r = m.riders; return (i >= 0 ? arrow(p.cx(i) + p.bw * 0.4, G.wy - G.h - 150, p.cx(i) + p.bw * 0.4, G.wy - G.h - 34, 'us', 11) : '') + (r >= 0 && !o.over && told() ? path(`M ${n(p.cx(r) + p.bw * 0.95)} ${n(G.wy)} C ${n(p.cx(r) + p.bw * 1.25)} ${n(G.camp)} ${n(p.cx(r) + p.bw)} ${n(G.camp + 110)} ${n(p.cx(r) + 30)} ${n(G.camp + 92)}`, 'foe', 9) + area(tip(p.cx(r) + 12, G.camp + 70, -0.5, -1, 24), 'foe') : ''); } };
    // —— water ——
    case 'mylae0': case 'mylae1': return w;
    case 'actium0': return { ...w, note: () => (m.queen === 1 ? [['Cleopatra', v.turn >= NOON - 1 ? 'making sail' : `waits, ${times(NOON - 1 - v.turn)}`]] : [['Cleopatra', m.queen === 2 ? 'has got away' : 'is in the fight']]), verb: (q) => (q === 'own' ? 'Open the middle for her' : undefined), cost: (q) => (q === 'own' ? 'she goes, and Antony after her' : undefined), over: (p) => (m.queen === 1 ? sails(p, true) : '') };
    case 'actium1': { const gaps = v.foe.filter((b) => !b.up).length; return { ...w, note: () => [['Gaps', `${Math.min(2, gaps)} of 2`], ['Wind for the south', v.turn >= NOON ? 'now' : `in ${times(NOON - v.turn)}`]], verb: (q) => (q === 'own' ? 'Set sail for the south' : undefined), cost: (q) => (q === 'own' ? 'out through the gaps: the day is yours' : undefined), over: (p) => (v.reserve ? sails(p, false) : '') }; }
    default: return { ...w, names: tags.length ? tags : foes };
  }
}
/** the end of the wood, and the light on the other side of it */
function openLand(p: Plan, low: boolean): string {
  const r = series(13), y = low ? p.my + 108 : p.fy - 66, s = low ? 1 : -1, l = Array.from({ length: 13 }, (_, i) => `${n(-30 + (p.W + 60) * i / 12)} ${n(y + (i % 2 ? 9 : -9))}`), far = low ? p.H + 10 : skyline(p);
  return area(`M ${l.join(' L ')} L ${p.W + 40} ${far} L -40 ${far} Z`, 'rise') + path(`M ${l.join(' L ')}`, 'line', 1.6) + Array.from({ length: Math.round(p.W / 60) }, (_, i) => treeTop(i * 60 + r() * 34, y - s * (8 + r() * 16), 0.9 + r() * 0.4)).join('');
}
/** One of the army's wagons, its mule on the right, the foot of the wheels at 0,0; `over`: it lies on its side. Cassius Dio 56.20: the train was long, and mixed up with the men. */
const wagon = (x: number, y: number, k: number, over = false): string => {
  const box = (d: string, c: string): string => `<path d="${d}" fill="var(--fg-${c})" stroke="var(--fg-line)" stroke-width="2.4" stroke-linejoin="round"/>`, wheel = (a: number): string => `<circle cx="${a}" cy="-14" r="14" fill="var(--fg-rock)" stroke="var(--fg-line)" stroke-width="3"/>${path(`M ${a - 14} -14 H ${a + 14} M ${a} -28 V 0`, 'line', 1.8)}`;
  const cart = box('M -58 -58 C -50 -88 14 -88 22 -58 Z', 'dust') + path('M -38 -60 C -36 -72 -34 -78 -30 -80 M -10 -60 C -10 -72 -8 -78 -6 -80', 'line', 1.6) + box('M -62 -58 H 26 L 22 -30 H -58 Z', 'rock') + wheel(-40) + wheel(6);
  const mule = path('M 24 -40 H 56', 'line', 3) + box('M 50 -54 C 58 -60 82 -58 92 -56 L 102 -76 L 104 -88 L 110 -78 L 124 -66 L 120 -58 L 110 -60 L 102 -40 L 102 0 H 95 L 93 -32 H 66 L 62 0 H 55 L 52 -36 Z', 'fold');
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k)})">${area('M-66 2c0 -9 190 -9 196 0c0 8 -190 9 -196 0z', 'shade', 0.5)}${over ? `<g transform="translate(-10 -8) rotate(-68 -20 -20)">${cart}</g>` : cart + mule}</g>`;
};
/** The army on the march (Dio 56.20; Velleius 2.119): one road between woods and marsh, its wagons between the bodies, and trees close on both sides. `low`: the Romans are the nearer line. */
function forest(p: Plan, low: boolean): string {
  const r = series(41), tall = p.W < 1500, y = (low ? p.my - (p.W < 1500 ? 22 : 18) : p.fy) + p.bh / 2 + 4, top = (x: number) => y - 26 + Math.sin(x / 170) * 7, wide = tall ? 44 : 50, xs = Array.from({ length: 25 }, (_, i) => -30 + ((p.W + 60) * i) / 24), kinds: TreeKind[] = ['fir', 'round', 'fir', 'bare'];
  const edge = (l: number[], h: number): string => l.map((x) => `${n(x)} ${n(top(x) + h)}`).join(' L '), rut = (h: number): string => `M ${edge(xs, h)}`;
  let o = area(`M ${edge(xs, 0)} L ${edge([...xs].reverse(), wide)} Z`, 'dust', 0.85) + path(rut(wide * 0.36) + rut(wide * 0.72), 'fold', 2.4) + path(rut(0) + rut(wide), 'line', 1.2);
  const wood: [number, number, number, TreeKind][] = [], step = tall ? 30 : 38, mid = (p.fy + p.my) / 2;
  // close behind the road, and close before the men who wait: what is left between them is a clearing no wider than a spear's throw
  for (let x = -20; x < p.W + 30; x += step) { wood.push([x + r() * step, p.fy - (tall ? 104 : 96) - r() * 24, (tall ? 0.62 : 0.78) + r() * 0.3, kinds[Math.floor(r() * 4)]]); if (r() < 0.62) wood.push([x + r() * step, low ? mid - 26 - r() * 22 : p.my - 42 - r() * 18, (tall ? 0.42 : 0.56) + r() * 0.2, kinds[Math.floor(r() * 4)]]); }
  o += wood.sort((a, b) => a[1] - b[1]).map((t) => tree(...t)).join('');
  for (let i = 0; i < 4; i++) o += wagon((p.cx(i, !low) + p.cx(i + 1, !low)) / 2 - (tall ? 6 : 10), y + (tall ? 20 : 16), tall ? 0.3 : 0.46, i === 2);
  return o;
}
const heat = (p: Plan): string => { const r = series(8); let d = ''; for (let k = 0; k < 16; k++) { const x = r() * p.W, y = 120 + r() * (p.H - 200); d += `M ${n(x)} ${n(y)} q 10 -8 20 0 t 20 0 t 20 0 `; } return path(d, 'dust', 2.2).replace('/>', ' opacity=".7"/>'); };
const gusts = (p: Plan, full: boolean): string => { const r = series(21); let d = ''; for (let k = 0; k < (full ? 26 : 8); k++) { const x = p.core[0] - 60 + r() * (p.core[2] + 120), y = 150 + r() * 420; d += `M ${n(x)} ${n(y)} c 16 26 -14 44 4 76 `; } return `<g class="fg-wind theirs">${path(d, 'glint', full ? 4 : 2.6)}</g>`; };
/** where the engines behind the wall throw, and what they throw */
function aim(p: Plan, i: number, c: 'us' | 'foe'): string {
  const G = groundOf(p, p.W < 1500), x = p.cx(i), y = G.wy + 62;
  return path([-46, 0, 46].map((k) => `M ${n(x + k * 0.5)} ${n(G.wy - G.h - 20)} Q ${n(x + k)} ${n(G.wy - G.h - 96)} ${n(x + k * 1.2)} ${n(y - 26)}`).join(' '), c, 3, 'fg-shot') + [-46, 0, 46].map((k) => `<circle cx="${n(x + k * 1.2)}" cy="${n(y - 10)}" r="10" fill="var(--fg-rock)" stroke="var(--fg-line)" stroke-width="2"/>`).join('') + `<ellipse cx="${n(x)}" cy="${n(y)}" rx="92" ry="24" fill="none" stroke="var(--fg-${c})" stroke-width="3.4" stroke-dasharray="10 7"/>`;
}
/** Cleopatra's sixty ships behind the middle, their great sails up when everybody else has his furled for the fight */
const sails = (p: Plan, foe: boolean): string => `${foe ? waiting(p, true) : ''}${[-1.5, -0.5, 0.5, 1.5].map((k) => { const s = foe ? 1 : 1.3, side = foe ? 'their' : 'our'; return `<g transform="translate(${n(p.W / 2 + k * (foe ? 58 : 76))} ${n(foe ? p.sy - 8 : p.ry + 12)}) scale(${s})">${path('M 0 20 V -30', 'line', 3)}<path d="M -21 -28 C -9 -24 9 -24 21 -28 C 27 -14 26 0 19 10 C 7 4 -7 4 -19 10 C -26 0 -27 -14 -21 -28 Z" fill="var(--fg-white)" stroke="var(--fg-line)" stroke-width="1.7"/><path d="M -12 -26 C -15 -12 -14 -2 -10 7 M 0 -25 V 5 M 12 -26 C 15 -12 14 -2 10 7" fill="none" stroke="var(--fg-${side}-flag)" stroke-width="4"/></g>`; }).join('')}`;
export { puffs };
