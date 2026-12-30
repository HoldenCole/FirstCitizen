// The battle from the ground (R719): the man in his rank with a comrade on either side, three of the enemy in front of them,
// and the great battle behind, which goes its own way. The country is the stage's own (ui/stageBattle.ts), the men are the
// stage's figures. ui/fieldGame.tsx lays what can be done over it.
import type { Ordo, RivalKind } from '../engine/ordo';
import type { StageView } from '../engine/stage';
import * as F from './stageFigures';
import { country, frontAt, posed } from './stageBattle';
import { Cast } from './stageKit';
import { DEFS, fill, line, n, series } from './titleScene';
import { decks, opening } from './rankPlaces';

export const RANK = { W: 1600, H: 620, core: [545, 176, 510, 444] as [number, number, number, number] };
/** where they stand: the left-hand man is the one further off */
const ROW = [{ y: 416, k: 1.02, us: 722, them: 872 }, { y: 506, k: 1.28, us: 704, them: 894 }, { y: 606, k: 1.56, us: 682, them: 922 }];
export const spot = (o: Ordo, what: 'left' | 'me' | 'right' | number): { x: number; y: number; k: number } => {
  const r = typeof what === 'number' ? ROW[what] : ROW[what === 'left' ? 0 : what === 'me' ? 1 : 2];
  return { x: (typeof what === 'number' ? r.them : r.us) + o.line * 16, y: r.y, k: r.k };
};
export const STANDARD_AT = { x: 610, y: 470 };

/** his own side's colour: a purple army stood under red standards (R788) */
export const dye = (l: StageView['look']): string => (l.dyed ? 'cq-mine' : 'red');
const ours = (l: StageView['look']): string => (l.us && l.us !== 'romans' ? F.banner : F.standard)(dye(l));
/** The country and the two armies far off: drawn once, and the armies move when the day does. */
export function rankBack(v: StageView, key: string, at?: 'gate' | 'breach' | 'deck'): string {
  const l = v.look, c = new Cast(`${key}b`, v.me), r = series(41), land = at === 'deck' ? decks() : at ? opening(l, at) : country(l, r, c), us = l.us && l.us !== 'romans' ? F.foesOf(l.us, l.age, l.year, l.usFolk) : F.romansOf(l.age, l.year), them = F.againstOf(l);
  const file = (foe: boolean): string => { let o = ''; for (const [y, k, gap] of [[318, 0.36, 17], [338, 0.44, 21]] as const) for (let i = 25; i >= 0; i--) { const m = foe ? them : us, p = i % Math.min(3, m.length), x = (foe ? 1 : -1) * (12 + i * gap); if (!foe && i % 9 === 4) o += c.put('std', () => ours(l), x, y - 10, k); o += c.put(`${foe ? 'f' : 'u'}${p}`, () => F.warrior(i > 6 ? posed(m[p], 'wait') : m[p]), x, y + (r() - 0.5) * 5, k, foe); } return o; };
  const walls = !!at || l.ground === 'walls' || l.ground === 'rampart' || l.ground === 'sea';
  const armies = walls ? '' : `<g class="fg-far">${file(false)}${file(true)}</g>`;
  return `<svg class="st-plate" viewBox="0 0 1600 620" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${DEFS}${c.defs()}${land}${armies}</svg>`;
}
export const farShift = (tide: number): number => frontAt(0.5 + tide * 0.32);

const lean = (x: number, y: number, a: number, body: string): string => (a ? `<g transform="rotate(${a} ${n(x)} ${n(y)})">${body}</g>` : body);
/** The six men, as they stand now. */
/** `open`: whom each will strike is drawn, for him who has asked to be told; else only between whom they look (R743). */
export function rankFront(v: StageView, o: Ordo, key: string, open = false): string {
  const l = v.look, c = new Cast(`${key}f`, v.me), us = l.us && l.us !== 'romans' ? F.foesOf(l.us, l.age, l.year, l.usFolk) : F.romansOf(l.age, l.year), them = F.againstOf(l), chief = o.lead !== undefined, foot = them.filter((x) => x.arm !== 'pike');
  const cast = foot.length ? foot : them;
  let out = '';
  const mate = (k: 'left' | 'right'): string => {
    const p = spot(o, k), m = o[k], i = k === 'left' ? 1 : 2, hit = o.blows.some((b) => b.on === k && b.hit);
    if (m.hp <= 0) return c.put('usdown', () => F.fallen(us[0].tunic ?? 'red', us[0].shield, dye(l)), p.x - 10, p.y, p.k, true);
    return lean(p.x, p.y, m.hp === 1 ? -9 : 0, `<g${hit ? ' class="fg-hit"' : ''}>${c.put(`u${i}${m.hp}`, () => F.warrior({ ...us[i % us.length], arm: m.hp === 1 ? 'none' : 'sword' }), p.x, p.y, p.k)}</g>`);
  };
  /** the one who is worth it (R736): a head taller, or on something that is */
  const rival = (k: RivalKind, f: Ordo['foes'][number], p: { x: number; y: number; k: number }, look: F.Look): string => {
    const up = f.look === 'raise', arm = up ? 'sword' as const : 'none' as const, big = { ...look, arm, stride: up ? 1.3 : 0.6, ...(f.look === 'open' ? { shield: 'none' as const } : {}) };
    if (k === 'elephant') return c.put('ele', () => F.elephant(l.dyed ? 'cq-his' : 'red'), p.x + 62 * p.k, p.y, p.k * 1.12, true);
    if (k === 'lancer') return c.put(`lance${f.look}`, () => F.rider({ ...look, arm: up ? 'pike' : 'spear', stride: 1 }, 'edge', true), p.x + 34 * p.k, p.y, p.k * 1.04, true);
    if (k === 'bearer') return c.put('hisstd', () => (l.foe === 'romans' ? F.standard : F.banner)(l.dyed ? 'cq-his' : 'red'), p.x + 20 * p.k, p.y - 8, p.k * 0.9) + c.put(`bear${f.look}`, () => F.warrior(big), p.x, p.y, p.k * 1.08, true);
    return c.put(`rival${f.look}`, () => F.warrior({ ...big, plume: 'gold', cloak: 'gold', ...(k === 'captain' ? { helm: 'crested' as const } : {}) }), p.x + 4, p.y, p.k * (k === 'champion' ? 1.24 : 1.1), true);
  };
  const foe = (i: number): string => {
    const f = o.foes[i], p0 = spot(o, i), p = f.kind === 'brute' && !f.rival && f.hp > 0 ? { ...p0, k: p0.k * 1.17 } : p0, look = cast[i % cast.length], hit = o.blows.some((b) => b.on === i && b.hit);
    // they are gone when it is said that they are: backs turned, shields thrown away, further off each (R744)
    if (o.over === 'broke' && f.hp > 0) { const x = p.x + (96 + i * 26) * p.k; return lean(x, p.y, 9, c.put(`flee${i}`, () => F.warrior({ ...look, shield: 'none', arm: 'none', stride: 1.5 }), x, p.y - 10, p.k * 0.94)); }
    if (f.rival && f.hp > 0) return lean(p.x, p.y, f.look === 'raise' ? -5 : f.look === 'open' ? 6 : 0, `<g${hit ? ' class="fg-hit"' : ''}>${rival(f.rival, f, p, look)}</g>`);
    if (f.hp <= 0) return c.put(`fdown${i}`, () => F.fallen(look.tunic ?? 'toga2', look.shield, look.paint), p.x + 22, p.y, p.k);
    const pose = f.look === 'raise' ? { ...look, arm: look.arm === 'spear' || look.arm === 'throw' ? 'throw' as const : 'sword' as const, stride: 1.3 } : f.look === 'open' ? { ...look, shield: 'none' as const, arm: 'none' as const, stride: 0.7 } : { ...look, stride: 0.6 };
    return lean(p.x, p.y, f.look === 'raise' ? -7 : f.look === 'open' ? 10 : 0, `<g${hit ? ' class="fg-hit"' : ''}>${c.put(`f${i}${f.look}`, () => F.warrior(pose), p.x, p.y, p.k, true)}${f.hp === 1 ? line(`M ${n(p.x - 6 * p.k)} ${n(p.y - 62 * p.k)} l ${n(5 * p.k)} ${n(16 * p.k)}`, 3.4 * p.k, 1, 'red') : ''}</g>`);
  };
  const me = (): string => {
    const p = spot(o, 'me'), look: F.Look = { ...us[0], ...(chief && l.us && l.us !== 'romans' ? { cloak: dye(l) } : chief ? { cloak: dye(l), helm: us[0].helm === 'ridge' ? 'ridge' : 'crested', plume: dye(l) } : {}), ...(o.shield <= 0 ? { shield: 'none' as const } : {}) };
    const body = `${o.standard === 'mine' ? c.put('std', () => ours(l), p.x - 16 * p.k, p.y - 10, p.k * 0.86) : ''}${c.mine(`rank${o.shield > 0 ? 1 : 0}`, (own) => F.warrior({ ...look, ...own }), p.x, p.y, p.k)}`;
    return lean(p.x, p.y, o.over === 'dead' ? -70 : 0, `<g${o.blows.some((b) => b.on === 'me' && b.hit) ? ' class="fg-hit"' : ''}>${body}</g>`);
  };
  if (o.standard === 'up') out += c.put('std', () => ours(l), STANDARD_AT.x, STANDARD_AT.y, 1.1) + c.put('bearer', () => F.warrior({ ...us[0], arm: 'none', stride: 0.4 }), STANDARD_AT.x + 6, STANDARD_AT.y, 1.1);
  if (o.standard === 'down') out += `<g transform="rotate(74 ${STANDARD_AT.x} ${STANDARD_AT.y})">${c.put('std', () => ours(l), STANDARD_AT.x, STANDARD_AT.y, 1.1)}</g>` + c.put('usdown', () => F.fallen(us[0].tunic ?? 'red', us[0].shield, dye(l)), STANDARD_AT.x - 26, STANDARD_AT.y + 6, 1.05);
  // the second rank, close behind, and paler: nothing is asked of them
  out += '<g opacity=".5">';
  for (const [x, y, k, i] of [[560, 420, 1, 1], [530, 512, 1.24, 2], [492, 612, 1.5, 0]] as const) out += c.put(`w${i}`, () => F.warrior(posed(us[i % us.length], 'wait')), x + o.line * 14, y, k);
  for (const [x, y, k, i] of [[1016, 420, 1, 1], [1056, 512, 1.24, 2], [1104, 612, 1.5, 0]] as const) out += o.over === 'broke' ? c.put(`gflee${i}`, () => F.warrior({ ...cast[(i + 1) % cast.length], shield: 'none', arm: 'none', stride: 1.5 }), x + 170 + i * 40, y - 14, k * 0.92) : c.put(`g${i}`, () => F.warrior(posed(cast[(i + 1) % cast.length], 'wait')), x + o.line * 14 + (o.gap ? 34 : 0), y, k, true);
  out += '</g>';
  // far to near, so that each stands before the one behind him
  out += foe(0) + mate('left') + foe(1) + me() + foe(2) + mate('right');
  // between whom they look, those who have their arms up
  if (!open && !o.over) o.foes.forEach((f, i) => { if (f.look !== 'raise' || f.hp <= 0) return; const a = spot(o, i), x0 = a.x - 12 * a.k, y0 = a.y - 116 * a.k;
    for (const k of f.eye ?? []) { const b = spot(o, k), x1 = b.x + 6 * b.k, y1 = b.y - 118 * b.k, mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 16, way = `M ${n(x0)} ${n(y0)} Q ${n(mx)} ${n(my)} ${n(x1)} ${n(y1)}`; out += line(way, 6, 0.8, 'marble') + `<path d="${way}" fill="none" stroke="var(--ts-ink)" stroke-width="3.4" stroke-dasharray="1 10" stroke-linecap="round"/>` + `<circle cx="${n(x1)}" cy="${n(y1)}" r="6" fill="var(--ts-marble)" stroke="var(--ts-ink)" stroke-width="2.4"/>`; } });
  // whom they have their arms up for
  o.foes.forEach((f, i) => {
    if (!open || f.look !== 'raise' || !f.at || f.hp <= 0 || o.over) return;
    const a = spot(o, i), b = spot(o, f.at), x0 = a.x - 26 * a.k, y0 = a.y - 100 * a.k, x1 = b.x + 24 * b.k, y1 = b.y - 78 * b.k, mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 26, dx = x1 - mx, dy = y1 - my, q = Math.hypot(dx, dy) || 1, u = dx / q, w = dy / q;
    const shaft = `M ${n(x0)} ${n(y0)} Q ${n(mx)} ${n(my)} ${n(x1 - u * 12)} ${n(y1 - w * 12)}`, head = `M ${n(x1)} ${n(y1)} L ${n(x1 - u * 20 - w * 11)} ${n(y1 - w * 20 + u * 11)} L ${n(x1 - u * 20 + w * 11)} ${n(y1 - w * 20 - u * 11)} Z`;
    out += line(shaft, 9, 0.9, 'marble') + line(shaft, 5, 1, 'red') + fill(head, 'red', ' stroke="var(--ts-marble)" stroke-width="2"');
  });
  return `<svg class="st-plate" viewBox="0 0 1600 620" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${c.defs()}${out}</svg>`;
}
