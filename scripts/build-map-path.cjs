// Builds src/data/mapPath.ts, the coastline, great rivers and lakes of the world map, from Natural Earth 1:10m
// (public domain). Usage: node scripts/build-map-path.cjs <folder with the Natural Earth geojson files>
// Needs ne_10m_land, ne_10m_lakes and ne_10m_rivers_lake_centerlines.
// The projection must not change: the province maps (data/mapDetail.ts, data/provinceDetail.ts) share it.
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('usage: node scripts/build-map-path.cjs <natural-earth-folder>'); process.exit(1); }
const read = (n) => JSON.parse(fs.readFileSync(path.join(dir, n + '.geojson'), 'utf8'));
// the projection of the world map: equirectangular, scaled by cos(38°)
const LON0 = -11, LAT1 = 50, KX = 0.788010753606722, SCALE = 23.500337316158866;
const P = (lon, lat) => [(lon - LON0) * KX * SCALE, (LAT1 - lat) * SCALE];
// the Mediterranean frame (the Republic tab's map) and the known world (the World tab's map)
const MAP_W = 1000, MAP_H = 529;
const B = [-11, 13, 63, 58];
const [kx0, ky0] = P(B[0], B[3]), [kx1, ky1] = P(B[2], B[1]);
const clampLL = ([lo, la]) => [Math.max(B[0], Math.min(B[2], lo)), Math.max(B[1], Math.min(B[3], la))];
const inB = ([lo, la]) => lo > B[0] - 1 && lo < B[2] + 1 && la > B[1] - 1 && la < B[3] + 1;
const rings = (g) => (g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : []);
const lines = (g) => (g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []);

// Douglas–Peucker on projected points
function dp(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1e-9;
    let worst = -1, wd = 0;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / len;
      if (d > wd) { wd = d; worst = i; }
    }
    if (worst > 0 && wd > tol) { keep[worst] = 1; stack.push([a, worst], [worst, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const r1 = (n) => Math.round(n * 10);
const tenth = (q) => { const s = (q / 10).toFixed(1).replace(/\.0$/, ''); return s.replace(/^(-?)0\./, '$1.'); };
/** relative path steps rounded to a tenth of a unit, which keeps the file small */
function toPath(pts, close) {
  let s = '', px = 0, py = 0, n = 0;
  for (const [x, y] of pts) {
    const ix = r1(x), iy = r1(y);
    if (!s) s = 'M' + tenth(ix) + ' ' + tenth(iy);
    else { const dx = ix - px, dy = iy - py; if (!dx && !dy) continue; const b = tenth(dy); s += 'l' + tenth(dx) + (b.startsWith('-') ? '' : ' ') + b; }
    px = ix; py = iy; n++;
  }
  return n > (close ? 2 : 1) ? s + (close ? 'z' : '') : '';
}
function shapes(list, tol, close, minSize) {
  let d = '';
  for (const r of list) {
    if (!r.some(inB)) continue;
    const pts = r.map((ll) => P(...(close ? clampLL(ll) : ll)));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    // islets smaller than this are dropped
    if (Math.max(...xs) - Math.min(...xs) < minSize && Math.max(...ys) - Math.min(...ys) < minSize) continue;
    // a closed ring starts and ends on one point: simplify its two halves, split at the point farthest from the start
    let k = 0, kd = -1;
    if (close) for (let i = 1; i < pts.length; i++) { const q = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]); if (q > kd) { kd = q; k = i; } }
    const simple = close && k > 0 ? [...dp(pts.slice(0, k + 1), tol).slice(0, -1), ...dp(pts.slice(k), tol)] : dp(pts, tol);
    d += toPath(simple, close);
  }
  return d;
}

const land = read('ne_10m_land'), lakes = read('ne_10m_lakes'), rivers = read('ne_10m_rivers_lake_centerlines');
const LAND = shapes(land.features.flatMap((f) => rings(f.geometry)), 0.4, true, 1.3);
// lakes the ancients knew (the Caspian is already a hole in the land)
const LAKE_NAMES = /^(Lake Van|Van Gölü|Lake Urmia|Daryacheh-ye Orumieh|Orumieh|Dead Sea|Lake Tiberias|Sea of Galilee|Lake Geneva|Lac Léman|Lake Constance|Bodensee|Lake Balaton|Balaton|Lake Ohrid|Lake Prespa|Lago di Garda|Lake Garda|Lago Maggiore|Lake Trasimeno|Lago Trasimeno|Lake Tana|Lake Neusiedl|Neusiedler See)$/;
const LAKES = shapes(lakes.features.filter((f) => LAKE_NAMES.test(f.properties.name ?? '') || LAKE_NAMES.test(f.properties.name_en ?? '')).flatMap((f) => rings(f.geometry)), 0.5, true, 1.2);
const RIVER_LATIN = { Rhein: 'Rhenus', Rhine: 'Rhenus', Rhin: 'Rhenus', Danube: 'Danuvius', Donau: 'Danuvius', Euphrates: 'Euphrates', Firat: 'Euphrates', Tigris: 'Tigris', Dicle: 'Tigris', Nile: 'Nilus', 'Rhône': 'Rhodanus', Po: 'Padus', Elbe: 'Albis', Dnieper: 'Borysthenes', Dnipro: 'Borysthenes', Don: 'Tanais', Volga: 'Rha', 'Amu  Darya': 'Oxus' };
const byName = {};
for (const f of rivers.features) {
  const n = RIVER_LATIN[f.properties.name] ?? RIVER_LATIN[f.properties.name_en];
  if (!n) continue;
  for (const l of lines(f.geometry)) {
    if (!l.some(inB)) continue;
    const pts = l.filter(inB).map((ll) => P(...ll));
    const d = toPath(dp(pts, 0.8), false);
    if (d) byName[n] = (byName[n] ?? '') + d;
  }
}
const RIVERS = Object.entries(byName).map(([n, d]) => ({ n, d }));
const f1 = (v) => +v.toFixed(1);
const out = `// Generated by scripts/build-map-path.cjs from Natural Earth 1:10m (public domain). Do not edit by hand.
// Equirectangular projection scaled by cos(38°), the same coordinates as the province maps (data/mapDetail.ts),
// so LON0, LAT1, KX and SCALE must never change. y is negative north of 50°N.
/** The Mediterranean frame (the Republic tab's map): 0 0 MAP_W MAP_H. */
export const MAP_W = ${MAP_W};
export const MAP_H = ${MAP_H};
const LON0 = ${LON0};
const LAT1 = ${LAT1};
const KX = ${KX};
const SCALE = ${SCALE};
export function project(lon: number, lat: number): [number, number] {
  return [(lon - LON0) * KX * SCALE, (LAT1 - lat) * SCALE];
}
/** The known world, ${B[0]}°…${B[2]}°E and ${B[1]}°…${B[3]}°N (the World tab's map), as an SVG viewBox. */
export const KNOWN_VIEW = { x: ${f1(kx0)}, y: ${f1(ky0)}, w: ${f1(kx1 - kx0)}, h: ${f1(ky1 - ky0)} };
/** The land, cropped to the known world. */
export const LAND_PATH = '${LAND}';
/** Lakes the ancients knew (the Caspian is a hole in the land). */
export const LAKES_PATH = '${LAKES}';
/** The great rivers, by their Latin names. */
export const RIVERS: { n: string; d: string }[] = ${JSON.stringify(RIVERS)};
`;
fs.writeFileSync(path.join(__dirname, '../src/data/mapPath.ts'), out);
console.log('land', LAND.length, 'lakes', LAKES.length, 'rivers', RIVERS.map((r) => r.n + ':' + r.d.length).join(' '), 'total', out.length);
