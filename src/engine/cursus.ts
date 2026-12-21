// R507, the living map: how long a letter takes, and by which way, in the manner of ORBIS (W. Scheidel and E. Meeks,
// the Stanford Geospatial Network Model of the Roman World; Scheidel, "The shape of the Roman world", JRA 27 (2014)).
// The network is data/cursus.ts; the search is a shortest-time search in which a letter may wait in port: for the sea
// to open in spring, or for the monsoon. Pure, no randomness: the same letter, month and year always take the same days.
//
// The speeds:
// - a courier on the roads, 67 km a day: Scheidel's median of the estimates for official couriers (Ramsay 1925,
//   Stoffel 1994, Kolb 2000; the range runs from the fifties to the eighties of km a day);
// - a ship, 140 km a day, more before the wind and less against it: Casson ("Speed under sail of ancient ships",
//   TAPA 82, 1951) finds 4 to 6 knots with a fair wind and 2 to 2.5 against a foul one. The summer winds of the
//   Mediterranean blow from the north and north-west (the Etesians), so a ship bound south-east runs before them (the
//   records of Pliny, Natural History 19.3–4: from the Sicilian strait to Alexandria in six and seven days, from
//   Puteoli in nine), and one bound for Italy from Egypt beats against them (Acts 27.4–8). The factor here is
//   1 + 0.35·cos(bearing − 150°): 189 km a day running south-south-east, 91 km a day beating north-north-west. A day
//   is added at each port for finding a ship;
// - the sea is shut from 11 November to 10 March (Vegetius, Epitome 4.39). A letter that reaches a port in those
//   months goes on by land where a road runs, or waits for spring; a ship already at sea finishes its voyage. ORBIS
//   itself keeps the sea open in winter (only the Atlantic and the north-west are rougher), Scheidel holding that it
//   was never truly closed; the game follows Vegetius, as its trade and travel already do (engine/commerce.ts
//   SAILING_CLOSED, engine/iter.ts seaSeason). The straits (Sicily, the Bosporus, the Hellespont) are crossed all year.
//
// Checks against attested times (tests/r507.test.ts): Caesar's and Quintus Cicero's letters from Britain reached
// Cicero in Rome in 26 to 32 days (Cicero, To Quintus 3.1.13, 3.1.25; To Atticus 4.18.5); the news of Pertinax's
// accession at Rome on 1 January 193 was proclaimed at Alexandria on 6 March, 64 days on, in the sea's closed months
// (BGU II 646); Pliny's records above; ORBIS's fastest summer journey from Rome to Londinium, 27 days; and Pliny's
// road to India, about 94 days from Alexandria (Natural History 6.101–106).
import { CURSUS_EDGES, CURSUS_GONE, CURSUS_NAMES, CURSUS_NODES, type CursusMode, type CursusNode, type LonLat } from '../data/cursus';
import { ROME_LONLAT } from '../data/world';
import { capitalIn } from '../data/mapRegions';
import { POWER_DEFS, seatIn } from '../data/powers';
import type { GameState, Journey } from './types';
import { placeOf } from './place';
import { hostTown } from './hospites';
import { placeAt, townAt, type PlaceAt } from './iterVitae';
import { yearLabel } from './util';

export type { LonLat } from '../data/cursus';

/** A courier's day on the roads, in km (Scheidel 2014). */
export const COURIER_KM = 67;
/** A ship's day at sea in a beam wind, in km (Casson 1951). */
export const SHIP_KM = 140;
/** How much a fair wind adds to a ship's day, or a foul one takes away, and the bearing it carries a ship towards. */
export const WIND = 0.35;
export const DOWNWIND = 150;
/** Finding a ship, at each port a letter takes ship. */
export const BOARDING_DAYS = 1;
/** Crossing a strait. */
export const FERRY_DAYS = 0.5;
/** The day of the year the sea shuts (11 November) and opens (10 March): Vegetius 4.39. */
export const SEA_SHUTS = 315;
export const SEA_OPENS = 69;
/** A road's length against the straight line between its towns, where data/cursus.ts gives no other. */
export const ROAD_K = 1.15;
/** The last stretch from a place off the network to its nearest towns: a road a third longer than the straight line. */
const LAST_LEG_K = 1.3;
/** A place this close to a town of the network is at that town. */
const SNAP_KM = 15;

const MONTH_START = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
/** The day of the year (1–365) of a day of a month (0 = January). */
export const dayOfYear = (month: number, day = 1): number => MONTH_START[((month % 12) + 12) % 12] + Math.max(1, Math.min(31, Math.round(day)));
/** Whether the sea is shut on that day of the year (Vegetius). */
export const seaShut = (doy: number): boolean => doy >= SEA_SHUTS || doy < SEA_OPENS;
/** Whether the sea is shut on the first of a month, when the month's letter goes: December to March (to the 10th). */
export const seaShutIn = (month: number): boolean => seaShut(dayOfYear(month, 1));

const RAD = Math.PI / 180;
/** Great-circle distance in km. */
export function km(a: LonLat, b: LonLat): number {
  const p1 = a[1] * RAD, p2 = b[1] * RAD, dp = p2 - p1, dl = (b[0] - a[0]) * RAD;
  const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}
/** The bearing from a to b, degrees clockwise from north. */
export function bearing(a: LonLat, b: LonLat): number {
  const p1 = a[1] * RAD, p2 = b[1] * RAD, dl = (b[0] - a[0]) * RAD;
  const y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return (Math.atan2(y, x) / RAD + 360) % 360;
}
const pathKm = (pts: LonLat[]): number => pts.slice(1).reduce((t, p, i) => t + km(pts[i], p), 0);
/** Days under sail along a lane, each stretch at the speed its bearing gives against the summer wind. */
export function sailDays(pts: LonLat[]): number {
  let d = 0;
  for (let i = 1; i < pts.length; i++) d += km(pts[i - 1], pts[i]) / (SHIP_KM * (1 + WIND * Math.cos((bearing(pts[i - 1], pts[i]) - DOWNWIND) * RAD)));
  return d;
}

interface Arc { to: number; mode: CursusMode; days: number; pts: LonLat[]; win?: [number, number] }
interface Graph { nodes: CursusNode[]; out: Arc[][]; byName: Map<string, number> }
const norm = (t: string): string => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
let GRAPH: Graph | undefined;
function graph(): Graph {
  if (GRAPH) return GRAPH;
  const nodes = CURSUS_NODES;
  const idx = new Map(nodes.map((n, i) => [n.id, i]));
  const out: Arc[][] = nodes.map(() => []);
  for (const e of CURSUS_EDGES) {
    const ia = idx.get(e.a), ib = idx.get(e.b);
    if (ia === undefined || ib === undefined) throw new Error(`cursus: no town ${ia === undefined ? e.a : e.b}`);
    const fwd: LonLat[] = [[nodes[ia].lon, nodes[ia].lat], ...(e.via ?? []), [nodes[ib].lon, nodes[ib].lat]];
    const rev = [...fwd].reverse();
    const time = (pts: LonLat[], fixed?: number): number =>
      e.mode === 'road' ? fixed ?? (pathKm(pts) * (e.k ?? ROAD_K)) / COURIER_KM
        : e.mode === 'ferry' ? FERRY_DAYS
          : e.mode === 'sea' ? BOARDING_DAYS + sailDays(pts)
            : fixed ?? 0;
    out[ia].push({ to: ib, mode: e.mode, days: time(fwd, e.days), pts: fwd, ...(e.win ? { win: e.win } : {}) });
    out[ib].push({ to: ia, mode: e.mode, days: time(rev, e.back ?? e.days), pts: rev, ...(e.backWin ? { win: e.backWin } : {}) });
  }
  const byName = new Map<string, number>();
  nodes.forEach((n, i) => {
    for (const t of [n.name, ...n.aka, ...(CURSUS_NAMES[n.id] ?? []).map((x) => x[1])]) if (!byName.has(norm(t))) byName.set(norm(t), i);
  });
  GRAPH = { nodes, out, byName };
  return GRAPH;
}
const gone = (id: string, year: number): boolean => { const g = CURSUS_GONE[id]; return !!g && year >= g[0] && year <= g[1]; };
/** A town of the network by any of its names, if it stands that year. */
export function cursusTown(name: string, year = 0): CursusNode | undefined {
  const i = graph().byName.get(norm(name));
  return i === undefined || gone(graph().nodes[i].id, year) ? undefined : graph().nodes[i];
}
/** A town's name in a year (data/cursus.ts CURSUS_NAMES): Dicaearchia before Puteoli, Constantinopolis after Byzantium. */
export function townName(id: string, year: number): string {
  const n = CURSUS_NODES.find((x) => x.id === id);
  const dated = (CURSUS_NAMES[id] ?? []).filter(([y]) => year >= y).pop();
  return dated ? dated[1] : n?.name ?? id;
}

/** Where a letter starts or ends: a point, with the name of the place there when it is known. */
export interface End { at: LonLat; name?: string }
export type Where = LonLat | End | string;
export interface LetterLeg { mode: CursusMode; a: string; b: string; from: string; to: string; days: number; wait?: number; pts: LonLat[] }
export interface Letter {
  /** whole days, door to door */
  days: number;
  by: 'sea' | 'land' | 'both';
  /** days spent in port waiting for the season, and which */
  waits?: number;
  waitFor?: 'spring' | 'monsoon';
  /** the way, from the first point to the last */
  route: LonLat[];
  legs: LetterLeg[];
  /** the port where it first takes ship, named as in that year */
  ship?: string;
}

interface Hook { node?: number; links: { i: number; days: number }[]; at: LonLat; name?: string }
/** Joins a place to the network: the town of its name, else the town it stands on, else its three nearest towns on the
 *  mainland by a last stretch of road. */
function hook(e: End, year: number): Hook {
  const g = graph();
  const here = (i: number): LonLat => [g.nodes[i].lon, g.nodes[i].lat];
  if (e.name) {
    const i = g.byName.get(norm(e.name));
    if (i !== undefined && !gone(g.nodes[i].id, year) && km(e.at, here(i)) < 400) return { node: i, links: [], at: e.at, name: e.name };
  }
  const near = g.nodes.map((n, i) => ({ i, d: km(e.at, [n.lon, n.lat]) })).filter((x) => !gone(g.nodes[x.i].id, year)).sort((a, b) => a.d - b.d);
  if (near[0] && near[0].d <= SNAP_KM) return { node: near[0].i, links: [], at: e.at, name: e.name };
  return { links: near.filter((x) => !g.nodes[x.i].isle).slice(0, 3).map((x) => ({ i: x.i, days: (x.d * LAST_LEG_K) / COURIER_KM })), at: e.at, name: e.name };
}
const doyOf = (d0: number, day: number): number => ((((d0 - 1 + day) % 365) + 365) % 365) + 1;
/** Days from t (days after the letter left on day-of-year d0) until a ship may sail: none while the sea is open, else to
 *  the morning of 10 March. */
function shutWait(d0: number, t: number): number {
  const day = Math.floor(t + 1e-9), doy = doyOf(d0, day);
  if (!seaShut(doy)) return 0;
  return day + (doy >= SEA_SHUTS ? 365 - doy + SEA_OPENS : SEA_OPENS - doy) - t;
}
/** The same for a window of days of the year (the monsoon), which may run over the new year. */
function windowWait(d0: number, t: number, [a, b]: [number, number]): number {
  const day = Math.floor(t + 1e-9), doy = doyOf(d0, day);
  if (a <= b ? doy >= a && doy <= b : doy >= a || doy <= b) return 0;
  return day + ((a - doy + 365) % 365) - t;
}

const CACHE = new Map<string, Letter | null>();
function endOf(w: Where, year: number): End | undefined {
  if (Array.isArray(w)) return { at: w };
  if (typeof w !== 'string') return w;
  const n = cursusTown(w, year);
  if (n) return { at: [n.lon, n.lat], name: w };
  const t = townAt(w);
  if (t) return { at: t, name: w };
  const p = placeAt(w, year);
  return p ? placeEnd(p, year) : undefined;
}
/** A place of the map as a letter's end: a province at its seat, by the seat's name (so Britannia is Londinium). */
export function placeEnd(p: PlaceAt, year: number): End {
  const cap = p.prov ? capitalIn(p.prov, year) : undefined;
  return { at: [p.lon, p.lat], name: cap ? cap[0] : p.name };
}

/** How long a letter takes from one place to another, leaving on a day of a month (0 = January; the first of the month
 *  unless `day` says otherwise) in a year (for the names of ports, and Carthage's years in ruins): the fastest way by
 *  road and sea, waiting in port where the sea is shut and no road runs. Undefined only for a place the game cannot
 *  find. Pure; remembered, so the map can ask often. */
export function letterTime(from: Where, to: Where, month: number, opts: { day?: number; year?: number } = {}): Letter | undefined {
  const year = opts.year ?? 0;
  const a = endOf(from, year), b = endOf(to, year);
  if (!a || !b) return undefined;
  const d0 = dayOfYear(month, opts.day ?? 1);
  const key = `${a.at.join(',')}|${a.name ?? ''}|${b.at.join(',')}|${b.name ?? ''}|${d0}|${year}`;
  const hit = CACHE.get(key);
  if (hit !== undefined) return hit ?? undefined;
  const got = search(a, b, d0, year);
  if (CACHE.size > 4000) CACHE.clear();
  CACHE.set(key, got ?? null);
  return got;
}

function search(a: End, b: End, d0: number, year: number): Letter | undefined {
  const g = graph();
  const name = (i: number) => townName(g.nodes[i].id, year);
  const ll = (i: number): LonLat => [g.nodes[i].lon, g.nodes[i].lat];
  const ha = hook(a, year), hb = hook(b, year);
  const local = (): Letter => {
    const d = km(a.at, b.at) * LAST_LEG_K / COURIER_KM;
    return { days: Math.max(1, Math.round(d)), by: 'land', route: [a.at, b.at], legs: [{ mode: 'road', a: '', b: '', from: a.name ?? '', to: b.name ?? '', days: d, pts: [a.at, b.at] }] };
  };
  if (km(a.at, b.at) < 25 || (ha.node !== undefined && ha.node === hb.node)) return local();
  const n = g.nodes.length;
  const dist = new Array<number>(n).fill(Infinity);
  const prev: ({ from: number; arc?: Arc; wait: number; head?: number } | undefined)[] = new Array(n);
  const done = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (gone(g.nodes[i].id, year)) done[i] = 1;
  if (ha.node !== undefined) { dist[ha.node] = 0; prev[ha.node] = { from: -1, wait: 0 }; }
  for (const l of ha.links) if (l.days < dist[l.i]) { dist[l.i] = l.days; prev[l.i] = { from: -1, wait: 0, head: l.days }; }
  for (;;) {
    let u = -1, best = Infinity;
    for (let i = 0; i < n; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
    if (u < 0) break;
    done[u] = 1;
    for (const arc of g.out[u]) {
      if (done[arc.to]) continue;
      const t = dist[u];
      const wait = arc.mode === 'sea' ? shutWait(d0, t) : arc.win ? windowWait(d0, t, arc.win) : 0;
      const at = t + wait + arc.days;
      if (at < dist[arc.to] - 1e-9) { dist[arc.to] = at; prev[arc.to] = { from: u, arc, wait }; }
    }
  }
  let end = -1, total = Infinity, tail = 0;
  if (hb.node !== undefined) { end = hb.node; total = dist[end]; }
  for (const l of hb.links) if (dist[l.i] + l.days < total) { end = l.i; total = dist[l.i] + l.days; tail = l.days; }
  if (end < 0 || !Number.isFinite(total)) return undefined;
  const chain: { from: number; to: number; arc: Arc; wait: number }[] = [];
  let v = end;
  while (prev[v] && prev[v]!.from >= 0) { const p = prev[v]!; chain.unshift({ from: p.from, to: v, arc: p.arc!, wait: p.wait }); v = p.from; }
  const legs: LetterLeg[] = [];
  const head = prev[v]?.head;
  if (head) legs.push({ mode: 'road', a: '', b: g.nodes[v].id, from: a.name ?? '', to: name(v), days: head, pts: [a.at, ll(v)] });
  for (const c of chain) legs.push({ mode: c.arc.mode, a: g.nodes[c.from].id, b: g.nodes[c.to].id, from: name(c.from), to: name(c.to), days: c.arc.days, ...(c.wait > 0.01 ? { wait: c.wait } : {}), pts: c.arc.pts });
  if (tail) legs.push({ mode: 'road', a: g.nodes[end].id, b: '', from: name(end), to: b.name ?? '', days: tail, pts: [ll(end), b.at] });
  // the way, from the letter's own first point to its last: a place standing on (or named for) a town takes the
  // town's first or last stretch, its own point where it is near the town (a mark drawn off its town keeps the town)
  const route: LonLat[] = [];
  for (const l of legs) for (const p of l.pts) if (!route.length || route[route.length - 1][0] !== p[0] || route[route.length - 1][1] !== p[1]) route.push(p);
  if (!head && km(a.at, route[0]) <= 60) route[0] = a.at;
  if (!tail && km(b.at, route[route.length - 1]) <= 60) route[route.length - 1] = b.at;
  const seaDays = legs.filter((l) => l.mode === 'sea' || l.mode === 'monsoon').reduce((t, l) => t + l.days, 0);
  const landDays = legs.reduce((t, l) => t + l.days, 0) - seaDays;
  const waits = legs.reduce((t, l) => t + (l.wait ?? 0), 0);
  const ship = legs.find((l) => l.mode === 'sea' || l.mode === 'monsoon')?.from;
  return {
    days: Math.max(1, Math.round(total)),
    by: seaDays === 0 ? 'land' : landDays <= Math.max(1, 0.12 * (seaDays + landDays)) ? 'sea' : 'both',
    ...(waits >= 0.5 ? { waits: Math.round(waits), waitFor: legs.some((l) => l.mode === 'monsoon' && (l.wait ?? 0) >= 0.5) ? 'monsoon' as const : 'spring' as const } : {}),
    route, legs, ...(ship ? { ship } : {}),
  };
}

/** The way a letter went, in words, for a hover: "by sea from Ostia", "by the roads", "by road to Brundisium, then by
 *  sea", "by sea from Ostia to Massilia, then by road". A short road to or from a port (Rome to Ostia) is not told. */
export function routeWords(l: Letter): string {
  type Run = { kind: 'land' | 'sea' | 'nile' | 'monsoon'; from: string; to: string; days: number };
  const runs: Run[] = [];
  for (const g of l.legs) {
    const kind = g.mode === 'sea' ? 'sea' : g.mode === 'monsoon' ? 'monsoon' : g.mode === 'river' ? 'nile' : 'land';
    const last = runs[runs.length - 1];
    if (last && last.kind === kind) { last.to = g.to; last.days += g.days; } else runs.push({ kind, from: g.from, to: g.to, days: g.days });
  }
  while (runs.length > 1 && runs[0].kind === 'land' && runs[0].days < 1) runs.shift();
  while (runs.length > 1 && runs[runs.length - 1].kind === 'land' && runs[runs.length - 1].days < 1) runs.pop();
  const n = runs.length;
  if (n > 3) {
    const monsoon = runs.some((r) => r.kind === 'monsoon') ? ', and with the monsoon from Berenice' : '';
    return runs[0].kind === 'sea' ? `by sea and road from ${runs[0].from}${monsoon}` : `by road and sea, taking ship at ${l.ship}${monsoon}`;
  }
  return runs.map((r, i) => {
    const to = i < n - 1 ? ` to ${r.to}` : '';
    const then = i === n - 1 && i > 0 ? 'then ' : '';
    if (r.kind === 'land') return `${then}${n === 1 ? 'by the roads' : `by road${to}`}`;
    if (r.kind === 'sea') return `${then}by sea${i === 0 ? ` from ${r.from}` : ''}${to}`;
    if (r.kind === 'nile') return `${then}by the Nile${to}`;
    return `${then}with the monsoon${i === 0 ? ` from ${r.from}` : ''}${to}`;
  }).join(', ');
}

/** Where a letter of the house starts: from the head of the house where he is abroad (engine/place.ts placeOf),
 *  else from Rome. `label` is the place as the game names it. */
export function letterFrom(s: GameState): End & { key: string; label: string } {
  const pin = placeOf(s).pin;
  if (!pin) return { at: ROME_LONLAT, name: 'Rome', key: 'rome', label: 'Rome' };
  return { ...placeEnd(pin, s.year), key: pin.key, label: pin.name };
}
/** Where one the house knows abroad lives this year: his town (engine/hospites.ts hostTown), at its point on the map,
 *  else his court's seat. */
export function friendWhere(power: string, name: string, year: number): (End & { label: string }) | undefined {
  const d = POWER_DEFS[power];
  if (!d) return undefined;
  const seat = seatIn(d, year);
  const town = hostTown(power, name, year);
  const own = townAt(town) ?? (() => { const n = cursusTown(town, year); return n ? [n.lon, n.lat] as LonLat : undefined; })();
  return own ? { at: own, name: town, label: town } : { at: [seat.lon, seat.lat], name: seat.name, label: seat.name };
}

const daysWord = (n: number): string => `${n} day${n === 1 ? '' : 's'}`;
/** The World tab's line for one the house knows abroad (R507): how long a letter takes to reach him this month, and in
 *  the other season. "A letter reaches him at Antiochia in about 17 days now; in winter, with the sea closed, about 52
 *  by the roads." From the head of the house's place when he is abroad. */
export function letterLine(s: GameState, to: End & { label: string }, she = false): string {
  const from = letterFrom(s);
  const him = she ? 'her' : 'him';
  const src = from.key === 'rome' ? '' : ` from ${from.label}`;
  const now = letterTime(from, to, s.month, { year: s.year });
  if (!now) return '';
  if (km(from.at, to.at) < 25) return `${she ? 'She' : 'He'} lives where you are: a note reaches ${him} within the day.`;
  const shut = seaShutIn(s.month);
  const alt = letterTime(from, to, shut ? 5 : 0, { year: s.year });
  if (!alt || (now.by === 'land' && alt.by === 'land' && !now.waits && !alt.waits)) return `A letter${src} reaches ${him} at ${to.label} in about ${daysWord(now.days)} by the roads, summer or winter.`;
  const wait = (l: Letter) => (l.waitFor === 'monsoon' ? 'for the monsoon' : 'for the sea to open');
  const first = now.waits
    ? `A letter${src} for ${to.label} waits about ${daysWord(now.waits)} ${wait(now)} and reaches ${him} in about ${daysWord(now.days)}`
    : `A letter${src} reaches ${him} at ${to.label} in about ${daysWord(now.days)} now${shut && now.by === 'land' && alt.by !== 'land' ? ', by the roads while the sea is closed' : ''}`;
  const second = shut
    ? `in summer${alt.by !== 'land' && now.by === 'land' ? ', by sea,' : ''} about ${alt.days}`
    : alt.waits ? `in winter about ${alt.days} in all, ${alt.waits} of them waiting ${wait(alt)}`
      : alt.by === 'land' && now.by !== 'land' ? `in winter, with the sea closed, about ${alt.days} by the roads` : `in winter about ${alt.days}`;
  return `${first}; ${second}.`;
}

/** One road of the head of the house's journeys (R507, the Peutinger roads of the Your-life view): from where he set
 *  out to where he went, with each time he went that way. */
export interface JourneyRoad { key: string; from: PlaceAt; to: PlaceAt; trips: { y: number; m: number; what: Journey['what'] }[]; letter: Letter }
/** The roads of his journeys (s.player.journeys, his own, oldest first): each from where he set out (from the place of
 *  the journey before when he went straight on from it, within a year, or within three when he was taken captive
 *  there; else from Rome, or for his first journey from where he was born) to the place, along the way a letter would
 *  go in that month and year. One road for each pair of places; a journey that goes nowhere draws none. Pure. */
export function journeyRoads(s: GameState, born?: PlaceAt): JourneyRoad[] {
  const own = (s.player.journeys ?? []).filter((j) => (j.by ?? s.playerId) === s.playerId).slice().sort((a, b) => a.y * 12 + a.m - (b.y * 12 + b.m));
  const rome: PlaceAt = { key: 'rome', name: 'Rome', lon: ROME_LONLAT[0], lat: ROME_LONLAT[1] };
  const roads = new Map<string, JourneyRoad>();
  let prev: { j: Journey; at: PlaceAt } | undefined;
  for (const j of own) {
    const at = placeAt(j.place, j.y);
    if (!at) continue;
    const gap = prev ? j.y * 12 + j.m - (prev.j.y * 12 + prev.j.m) : Infinity;
    const from = prev && gap <= (j.what === 'captive' ? 36 : 12) ? prev.at : !prev && born ? born : rome;
    prev = { j, at };
    if (from.key === at.key || km([from.lon, from.lat], [at.lon, at.lat]) < 30) continue;
    const key = `${from.key}>${at.key}`;
    const road = roads.get(key);
    if (road) { road.trips.push({ y: j.y, m: j.m, what: j.what }); continue; }
    const letter = letterTime(placeEnd(from, j.y), placeEnd(at, j.y), j.m, { year: j.y });
    if (letter) roads.set(key, { key, from, to: at, trips: [{ y: j.y, m: j.m, what: j.what }], letter });
  }
  return [...roads.values()];
}
/** A road's hover: "To Antiochia, AD 115: about 17 days, by sea from Ostia." The years of every journey that way (to
 *  the year shown), the first one's days and way. */
export function journeyLine(r: JourneyRoad, upTo = Infinity): string {
  const ys = [...new Set(r.trips.filter((t) => t.y <= upTo).map((t) => t.y))];
  const years = ys.length <= 3 ? ys.map(yearLabel).join(ys.length === 2 ? ' and ' : ', ') : `${ys.slice(0, 2).map(yearLabel).join(', ')} and ${ys.length - 2} more times`;
  const src = r.from.key === 'rome' ? '' : ` from ${r.from.name}`;
  const wait = r.letter.waits ? `, ${r.letter.waits} of them waiting ${r.letter.waitFor === 'monsoon' ? 'for the monsoon' : 'for the sea to open'}` : '';
  return `To ${r.to.name}${src}, ${years}: about ${daysWord(r.letter.days)}${wait}, ${routeWords(r.letter)}.`;
}
