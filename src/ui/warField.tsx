// The picture of a field battle (R737): the ground of ui/warLand.ts, the men of ui/warMen.ts, what both sides mean to do
// (ui/fieldArt.ts), and the turn as it is fought (ui/warPlay.ts). It is drawn from the engine's state and from nothing else;
// ui/fieldGame.tsx lays its buttons over it. A life's battles and Conquest's have the same picture.
import { useMemo } from 'preact/hooks';
import type { Acies, Body, Order } from '../engine/acies';
import { elephantsAt } from '../engine/mens';
import type { Pugna } from '../engine/pugna';
import { groundMore, prizeFlag } from './conquestGround';
import { blowArt, ourArt, puffs, theirArt, type Plan } from './fieldArt';
import { n, series } from './titleScene';
import { fieldLand, snowfall, type Clime, type Scene } from './warLand';
import { block, elephants, fallen, falling, leader, type Kit, type Spot } from './warMen';
import { signsField, told } from './foeSigns';
import type { OwnWords } from './fieldGame';
import { meeting, useOwn, type Before, type Show } from './warPlay';

/** how large a body is drawn, far and near */
export const FAR = 0.92, NEAR = 1.05;
export const kitOf = (look: Pugna['look'], foe: boolean): Kit => ({ look: foe ? look.foe : look.us ?? 'romans', year: look.year, side: foe ? 'their' : 'our' });
export type Horizon = Pick<Scene, 'far'> & { clime?: Clime };
export const sceneOf = (look: Pugna['look'], far?: Horizon): Scene => ({ ground: look.ground, clime: far?.clime ?? (look.dry || [look.foe, look.us].some((k) => k === 'mailed' || k === 'riders') ? 'east' : [look.foe, look.us].some((k) => k === 'tribes' || k === 'dacians') ? 'north' : 'south'), year: look.year, ...(look.winter ? { winter: true } : {}), ...(look.dry ? { dry: look.dry } : {}), ...(far?.far ? { far: far.far } : {}) });

const DRAWN = new Map<string, string>();
/** the same body is drawn once */
const once = (key: string, draw: () => string): string => { const have = DRAWN.get(key); if (have !== undefined) return have; const s = draw(); if (DRAWN.size > 160) DRAWN.clear(); DRAWN.set(key, s); return s; };
export function bodyOf(p: Plan, look: Pugna['look'], b: Body, i: number, foe: boolean, o: { run?: boolean; plain?: boolean; bows?: boolean; bands?: number } = {}): string {
  const kit = kitOf(look, foe), str = Math.round(Math.min(100, b.str) * (o.bands === 0 ? 0.5 : 1) / 4) * 4, shake = Math.round(Math.max(0, 62 - b.nerve) / 62 * 8) / 8, tired = b.tired > 62 ? 2 : b.tired > 36 ? 1 : 0;
  return once(JSON.stringify([kit, p.bw, p.bh, str, shake, tired, !!b.horse, i, o]), () => `<g transform="scale(${foe ? FAR : NEAR})">${block({ kit, w: p.bw, h: p.bh, str: o.run ? 45 : str, shake: o.run ? 1 : shake, tired, horse: b.horse, back: foe === !!o.run, seed: (foe ? 91 : 17) + i * 13, level: kit.look === 'pikes' && !b.horse && !tired, signs: !o.plain || !!o.bands, ...(o.bands !== undefined ? { bands: o.bands } : {}), ...(o.run ? { run: true } : {}), ...(o.bows ? { bows: true } : {}) })}</g>`);
}
/** what lies on the field where the lines have fought: shields, spears and signs, more of them with every man that is gone */
export function litter(p: Plan, look: Pugna['look'], a: Pick<Acies, 'mine' | 'foe'>): string {
  let o = '';
  a.mine.forEach((_b, i) => { for (const foe of [true, false]) { const b = foe ? a.foe[i] : a.mine[i], r = series((foe ? 300 : 500) + i * 19), gone = b.up ? Math.max(0, 96 - b.str) / 4.6 : 24, at: Spot[] = []; for (let k = 0; k < Math.min(24, Math.round(gone)); k++) { const far = b.up || k % 3 === 0; at.push({ x: p.cx(i, foe) + (r() - 0.5) * p.bw * 1.1, y: far ? (p.fy + p.my) / 2 + (foe ? -14 : 14) + (r() - 0.5) * 74 : (foe ? p.fy : p.my) + (r() - 0.5) * p.bh * 1.2, v: r() }); } if (at.length) o += fallen(kitOf(look, foe), at.sort((x, y) => x.y - y.y)); } });
  return o;
}
/** a flight of arrows or javelins, about its own middle, going up the sheet or down it */
const flight = (w: number, up: boolean, seed: number): string => { const r = series(seed); let d = '', t = ''; for (let k = 0; k < 13; k++) { const x = (r() - 0.5) * w, y = (r() - 0.5) * 46, s = up ? -1 : 1, q = (r() - 0.5) * 3; d += `M${n(x)} ${n(y)}l${n(q)} ${17 * s}`; t += `M${n(x + q)} ${n(y + 17 * s)}l0 ${3 * s}`; } return `<path d="${d}" stroke="var(--fg-line)" stroke-width="1.7" stroke-linecap="round" fill="none"/><path d="${t}" stroke="var(--fg-steel)" stroke-width="2.4" stroke-linecap="round" fill="none"/>`; };
/** the strokes of a clash, as an engraver would put them */
export const sparks = (w: number, seed: number): string => { const r = series(seed); let d = ''; for (let k = 0; k < 9; k++) { const x = (r() - 0.5) * w, y = (r() - 0.5) * 30; for (let q = 0; q < 5; q++) { const a = (q / 5) * 6.28 + r(); d += `M${n(x + Math.cos(a) * 4)} ${n(y + Math.sin(a) * 4)}l${n(Math.cos(a) * 7)} ${n(Math.sin(a) * 7)}`; } } return `<path d="${d}" stroke="var(--fg-white)" stroke-width="2.2" stroke-linecap="round" fill="none"/>`; };

/** the bands of an army as they stand in the line: how many in each body and with the reserve, and who they are */
export interface Ranked { lanes: number[]; reserve: number; light: number; who: { name: string; vet: number }[][] }
/** Horse on the ends, foot in the middle and then outwards, the last of the foot held back if there is a reserve. */
export function ranked(units: readonly { k: string; vet: number; name: string }[], lanes: number, reserve: boolean, horse = true): Ranked {
  const out: Ranked = { lanes: Array.from({ length: lanes }, () => 0), reserve: 0, light: 0, who: Array.from({ length: lanes }, () => []) }, mid = lanes === 5 ? [2, 1, 3] : [1, 0, 2], ends = lanes === 5 ? [0, 4] : [0, 2]; let f = 0, h = 0;
  const put = (l: number, u: { vet: number; name: string }) => { out.lanes[l]++; out.who[l].push({ name: u.name, vet: u.vet }); };
  for (const u of [...units].sort((a, b) => b.vet - a.vet)) { if (u.k === 'horse' && horse) put(ends[h++ % 2], u); else if (u.k === 'light' || u.k === 'beasts') out.light++; else { if (reserve && f % 4 === 3) out.reserve++; else put(mid[(reserve ? f % 4 : f) % 3], u); f++; } }
  return out;
}

/** The same where every band has been given its place (engine/conquest/line.ts): a part of the line, or behind it. */
export function stood(units: readonly { k: string; vet: number; name: string }[], at: readonly number[], lanes = 5): Ranked {
  const out: Ranked = { lanes: Array.from({ length: lanes }, () => 0), reserve: 0, light: 0, who: Array.from({ length: lanes }, () => []) };
  units.map((u, i) => ({ u, l: at[i] ?? 2 })).sort((a, b) => b.u.vet - a.u.vet).forEach(({ u, l }) => { if (u.k === 'light' || u.k === 'beasts') out.light++; else if (l >= lanes) out.reserve++; else { out.lanes[l]++; out.who[l].push({ name: u.name, vet: u.vet }); } });
  return out;
}

/** the bands of one body in words, those who have won two battles first: [words, veterans] */
export function called(l: readonly { name: string; vet: number }[]): [string, boolean][] {
  const m = new Map<string, number>(); for (const u of l) { const v = u.vet > 1, k = v ? (/^The /.test(u.name) ? `the ${u.name.slice(4)}, veterans` : `veteran ${u.name.replace(/^(Legionaries|Elephants|Horse)/, (x) => x.toLowerCase())}`) : u.name; m.set(`${+v}${k}`, (m.get(`${+v}${k}`) ?? 0) + 1); }
  return [...m].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([k, q]) => [`${q > 1 ? `${q} ` : ''}${k.slice(1)}`, k[0] === '1']);
}

/** ...and the one name that there is room for under a body: a band's own, if it is short enough, or what most of them are. All of them are told by "What is this?" (R744). */
export function shortly(l: readonly { name: string; vet: number }[]): [string, boolean][] {
  const own = l.filter((u) => /^The /.test(u.name) && u.name.length <= 22).sort((x, y) => y.vet - x.vet || x.name.length - y.name.length)[0]; if (own) return [[own.name, own.vet > 1]];
  if (l.length === 1 && /^Legionaries$/.test(l[0].name)) return [[l[0].vet > 1 ? 'veteran legionaries' : 'Legionaries', l[0].vet > 1]];
  const m = new Map<string, number>(); for (const u of l) if (!/^The /.test(u.name)) m.set(u.name, (m.get(u.name) ?? 0) + 1); const [k, n] = [...m].sort((x, y) => y[1] - x[1])[0] ?? ['Veterans', 0], old = l.some((u) => u.vet > 1);
  return [[`${n > 1 ? `${n} ` : ''}${n > 1 || k.length > 16 ? k : old && k !== 'Veterans' ? `veteran ${k.replace(/^(Legionaries|Elephants|Horse)$/, (x) => x.toLowerCase())}` : k}`, old]];
}

/** the elephants body by body: those that wait behind the one they were put with, and the one that is let loose there (R805) */
export const herdsAt = (at: readonly number[], loosed?: number): { i: number; many: number; goes?: true }[] => at.flatMap((m, i) => { const g = loosed === i && m > 0 ? 1 : 0; return [...(m > g ? [{ i, many: m - g }] : []), ...(g ? [{ i, many: 1, goes: true as const }] : [])]; });

export interface FieldView { p: Plan; a: Acies; look: Pugna['look']; given: Order[]; sees: (i: number) => boolean; home: number; show: Show<Before>; beat?: { b: { mine: number[]; foe: number[] }; n: number }; far?: Horizon; /** what bands stand where, when they can be counted */ bands?: [Ranked, Ranked]; own?: Pick<OwnWords, 'under' | 'over' | 'run'>; open?: boolean }
export function FieldPicture({ p, a, look, given, sees, home, show, beat, far, bands, own, open = told() }: FieldView) {
  const its = { ...useOwn(own, p, given, [], show.now) }, going = show.was && show.now && show.now !== 'part' ? own?.run?.(p, show.was.orders) : undefined; if (going) its.over = going;
  const s = useMemo(() => sceneOf(look, far), [look, far?.far]), land = useMemo(() => { const l = fieldLand(p, a.land, s); return { ...l, back: l.back + groundMore(p, a.land, a.prize) }; }, [p, a, s]), snow = useMemo(() => (look.winter ? snowfall(p.W, p.H) : ''), [p, look.winter]);
  const w = show.now ? show.was : undefined, early = show.now === 'close' || show.now === 'fight', apart = show.now === 'part' || !show.now, meet = useMemo(() => (w ? meeting(p, w) : undefined), [w, p]);
  const y = (i: number, foe: boolean) => (foe ? p.fy + a.foe[i].pos * p.step : p.my - a.mine[i].pos * p.step), rest = (i: number, foe: boolean) => ({ x: p.cx(i, foe), y: y(i, foe) });
  const trash = useMemo(() => litter(p, look, early && w ? w : a), [p, look, early, a.turn, a.over]);
  const go = (q: { x: number; y: number }) => ({ transform: `translate(${n(q.x)}px, ${n(q.y)}px)` }), shots = w && show.now === 'close' ? w : undefined, thrower = (k: Kit['look']) => k === 'romans' || k === 'riders' || k === 'hillmen' || k === 'tribes';
  const body = (i: number, foe: boolean) => {
    const now = (foe ? a.foe : a.mine)[i], old = w && (foe ? w.foe : w.mine)[i], from = early && old ? old : now, broke = !!old?.up && !now.up, round = foe ? undefined : meet?.via[i], at = !apart && meet ? (show.now === 'close' && round) || (foe ? meet.foe : meet.mine)[i] : rest(i, foe);
    if (!from.up && !broke) return null;
    const runs = broke && show.now === 'part', of = bands?.[foe ? 1 : 0].lanes[i], many = of === undefined ? {} : { bands: of }, cls = `fg-body wm-body ${foe ? 'theirs' : ''} ${show.now === 'fight' || show.now === 'bleed' ? 'wm-fights' : ''} ${show.now ? `wm-${show.now}` : ''} ${from.nerve < 42 && !show.now ? 'wm-wavers' : ''} ${runs ? 'wm-runs' : ''}`;
    return <g class={cls} key={`${foe ? 'f' : 'm'}${i}`} style={go(runs ? { x: at.x + (i % 2 ? 30 : -30), y: at.y + (foe ? -150 : 150) } : at)} dangerouslySetInnerHTML={{ __html: broke && !early ? bodyOf(p, look, old!, i, foe, { run: true }) : bodyOf(p, look, from, i, foe, many) }} />;
  };
  const spent = w && show.now !== 'part', tusks = spent ? w.tusks : a.tusks ?? 0, hasR = spent ? w.reserve : a.reserve, hasF = spent ? w.foeReserve : a.foeReserve, sent = w && !apart ? w.orders.find((o) => o.act === 'reserve') : undefined, second = w && !apart && w.foeReserve && !a.foeReserve ? w.second : undefined, loosed = w && !apart ? w.orders.find((o) => o.act === 'loose') : undefined;
  // the elephants and the slingers stand behind the body they were put with, and only those that are loosed go in
  const mid = (a.mine.length - 1) / 2, was = !apart && w ? w.mine[mid] : a.mine[mid], aside = hasR && was.up && was.pos <= -1; // the men kept back make room for a middle that falls back, and for its name
  const behind = (i: number, sling: boolean, many = 1) => p.cx(i) + (hasR && i === (aside ? mid - 1 : mid) ? (sling ? p.bw * 0.5 + (aside ? 24 : 78) : -p.bw * 0.5 - many * 28) : 0), tuskAt = spent ? w.tuskAt : a.tuskAt, both = (i: number) => (tuskAt?.[i] ?? 0) > 0 && (a.shotAt?.[i] ?? 0) > 0 && !(i === (aside ? mid - 1 : mid) && hasR);
  const herds: { k: string; i: number; many: number; x: number; goes?: true }[] = !tusks ? [] : !tuskAt ? [{ k: 'a', i: loosed?.lane ?? 0, many: tusks, x: p.W / 2 - p.bw * 1.15, ...(loosed ? { goes: true as const } : {}) }]
    : herdsAt(tuskAt, loosed?.lane).map((h) => ({ ...h, k: `s${h.i}${h.goes ? 'g' : ''}`, x: behind(h.i, false, h.many) - (both(h.i) ? 40 : 0) }));
  const slings = !((a.volleys ?? 0) > 0) ? [] : !a.shotAt ? [p.W / 2 + p.bw * (p.bw < 120 ? 1.9 : 1.42)] : a.shotAt.flatMap((m, i) => (m > 0 ? [behind(i, true) + (both(i) ? 46 : 0)] : []));
  const fresh = (q: number): Body => ({ str: q, nerve: 100, tired: 0, pos: 0, up: true, q: 1 }), order = [...a.mine.keys()];
  return (
    <svg class={`fg-svg ${show.now ? 'wm-on' : ''}`} viewBox={`0 0 ${p.W} ${p.H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <g dangerouslySetInnerHTML={{ __html: land.back }} />
      {a.prize?.by && <g dangerouslySetInnerHTML={{ __html: prizeFlag(p, a) }} />}
      {its.under && <g dangerouslySetInnerHTML={{ __html: its.under }} />}
      <g dangerouslySetInnerHTML={{ __html: trash }} />
      {hasF && <g class="fg-body wm-body" style={go(second !== undefined && a.foe[second] ? { x: p.cx(second, true), y: p.fy - p.bh * 0.5 } : { x: (p.cx(Math.floor(a.foe.length / 2), true) + p.cx(Math.floor(a.foe.length / 2) - 1, true)) / 2, y: p.sy + 20 })} dangerouslySetInnerHTML={{ __html: `<g transform="scale(.66)">${bodyOf(p, look, fresh(96), 7, true, { plain: true, ...(bands?.[1].reserve ? { bands: bands[1].reserve } : {}) })}</g>` }} />}
      {order.map((i) => body(i, true))}
      {(a.shots ?? 0) > 0 && <g transform={`translate(${p.W / 2 + p.bw * 1.06} ${p.sy + 30}) scale(.76)`} dangerouslySetInnerHTML={{ __html: once(`ts${bands?.[1].light}${JSON.stringify(kitOf(look, true))}`, () => block({ kit: kitOf(look, true), w: 84, h: 32, str: 100, back: false, seed: 71, bows: true, ...(bands?.[1].light ? { signs: true, bands: bands[1].light } : {}) })) }} />}
      {!apart && w ? w.plan.map((q, i) => (q.act === 'beasts' && w.foe[i].up ? <g class="fg-body wm-body wm-fights" key={`b${i}`} style={go({ x: p.cx(i), y: (meet?.mine[i].y ?? 0) - p.bh * 0.62 })} dangerouslySetInnerHTML={{ __html: elephants('their', false, 3, p.bw) }} /> : null)) : a.over ? null : a.foe.map((b, i) => (elephantsAt(a, i) && b.up ? <g class="fg-body wm-body" key={`b${i}`} style={go({ x: p.cx(i, true), y: y(i, true) + p.bh * 0.5 + 30 })} dangerouslySetInnerHTML={{ __html: elephants('their', false, 3, p.bw) }} /> : null))}
      {order.map((i) => body(i, false))}
      {herds.map((h) => <g key={`h${h.k}`} class="fg-body wm-body" style={go(h.goes ? { x: p.cx(h.i, true), y: (meet?.foe[h.i].y ?? p.fy) + p.bh * 0.9 } : { x: h.x, y: p.ry + 34 })} dangerouslySetInnerHTML={{ __html: `<g transform="scale(${h.goes ? 1 : 0.86})">${elephants('our', true, h.many, 66 * h.many)}</g>` }} />)}
      {slings.map((x, i) => <g key={`l${i}`} transform={`translate(${n(x)} ${p.ry + 14})`} dangerouslySetInnerHTML={{ __html: once(`tm${bands?.[0].light}${JSON.stringify(kitOf(look, false))}`, () => block({ kit: kitOf(look, false), w: 84, h: 32, str: 100, back: true, seed: 72, bows: true, ...(bands?.[0].light ? { signs: true, bands: bands[0].light } : {}) })) }} />)}
      {hasR && <g class="fg-body wm-body" style={go(sent ? { x: p.cx(sent.lane), y: (meet?.mine[sent.lane].y ?? p.my) + p.bh * 0.5 } : { x: aside ? p.cx(mid - 1) : p.W / 2, y: p.ry + 6 })} dangerouslySetInnerHTML={{ __html: `<g transform="scale(.7)">${bodyOf(p, look, fresh(100), 8, false, { plain: true, ...(bands?.[0].reserve ? { bands: bands[0].reserve } : {}) })}</g>` /* smaller, as his are, and clear of the name of the men before them (R831) */ }} />}
      <g dangerouslySetInnerHTML={{ __html: a.over || show.now ? '' : (open ? theirArt(p, a, sees) : signsField(p, a)) + ourArt(p, a, given, home) }} />
      <g class="fg-body wm-body" style={go(a.lead >= 0 ? { x: p.cx(a.lead) + p.bw * 0.34, y: (!apart && meet ? meet.mine[a.lead].y : y(a.lead, false)) + p.bh / 2 + 24 } : { x: home, y: p.ry + (p.W < 1600 ? 50 : 22) })} dangerouslySetInnerHTML={{ __html: `<g transform="scale(${p.W < 1600 && a.lead < 0 ? 1.05 : 1.4})">${once(`chief${JSON.stringify(kitOf(look, false))}`, () => leader(kitOf(look, false), true))}</g>` }} />
      {shots && order.map((i) => { const his = shots.plan[i].act, foeShoots = his === 'shoot' || (his === 'flank' && look.foe === 'riders'), mine = shots.orders.some((o) => o.lane === i && o.act === 'volley'), both = shots.mine[i].up && shots.foe[i].up; if (!both) return null; const A = { x: p.cx(i, true), y: y(i, true) - 20 }, B = { x: p.cx(i), y: y(i, false) - 20 }, us = mine || (thrower(kitOf(look, false).look) && !shots.mine[i].horse && meet?.met[i]), him = foeShoots || (thrower(look.foe) && !shots.foe[i].horse && meet?.met[i]);
        return <g key={`s${i}`}>{us && <Flight from={B} to={A} w={p.bw} up seed={i + 3} late={i * 60} thick={mine ? 3 : 1} />}{him && <Flight from={A} to={B} w={p.bw} up={false} seed={i + 9} late={90 + i * 50} thick={foeShoots ? 3 : 1} />}</g>; })}
      {meet && !apart && order.map((i) => (meet.met[i] ? <g key={`d${i}`} transform={`translate(${n((meet.mine[i].x + meet.foe[i].x) / 2)} ${n(meet.mine[i].y - p.bh * 0.62)})`}>{(show.now === 'fight' || show.now === 'bleed') && <><g class="wm-spark" style={{ animationDelay: `${i * 70}ms` }} dangerouslySetInnerHTML={{ __html: sparks(p.bw * 0.9, i + 21) }} /></>}<g class={`wm-dust ${show.now}`} style={{ animationDelay: `${i * 60}ms` }} dangerouslySetInnerHTML={{ __html: puffs(0, 14, p.bw * 1.06, i + 4) }} /></g> : null))}
      {meet && w && (show.now === 'fight' || show.now === 'bleed') && order.map((i) => (meet.met[i] ? <g key={`x${i}`} dangerouslySetInnerHTML={{ __html: [true, false].map((foe) => { const was = (foe ? w.foe : w.mine)[i], now = (foe ? a.foe : a.mine)[i], at = (foe ? meet.foe : meet.mine)[i]; return `<g transform="translate(${n(at.x)} ${n(at.y + (foe ? 1 : -1) * p.bh * 0.5)}) scale(${foe ? FAR : NEAR})">${falling(kitOf(look, foe), !foe, was.horse, p.bw, was.str - (now.up ? now.str : 0), (foe ? 700 : 800) + i * 7 + a.turn)}</g>`; }).join('') }} /> : null))}
      <g dangerouslySetInnerHTML={{ __html: land.front }} />
      {its.over && <g dangerouslySetInnerHTML={{ __html: its.over }} />}
      {snow && <g dangerouslySetInnerHTML={{ __html: snow }} />}
      {beat && apart && <g class="fg-blows" key={beat.n} dangerouslySetInnerHTML={{ __html: beat.b.mine.map((k, i) => blowArt(p.cx(i), y(i, false) + 8, k, false)).join('') + beat.b.foe.map((k, i) => blowArt(p.cx(i, true), y(i, true) + 8, k, true)).join('') }} />}
    </svg>
  );
}
/** arrows in the air: they go up and come down (ui/war.css .wm-shot) */
export function Flight({ from, to, w, up, seed, late, thick }: { from: { x: number; y: number }; to: { x: number; y: number }; w: number; up: boolean; seed: number; late: number; thick: number }) {
  return <>{Array.from({ length: thick }, (_, k) => <g class="wm-shot" key={k} style={{ '--ax': `${n(from.x)}px`, '--ay': `${n(from.y)}px`, '--mx': `${n((from.x + to.x) / 2)}px`, '--my': `${n((from.y + to.y) / 2 - 44)}px`, '--bx': `${n(to.x)}px`, '--by': `${n(to.y)}px`, animationDelay: `${late + k * 170}ms` }} dangerouslySetInnerHTML={{ __html: flight(w * 0.9, up, seed + k * 5) }} />)}</>;
}
