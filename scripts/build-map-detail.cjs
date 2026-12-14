// Builds src/data/mapDetail.ts, the detailed geography for the province maps, from Natural Earth 1:10m
// (public domain). Usage: node scripts/build-map-detail.cjs <folder with the Natural Earth geojson files>
// Needs ne_10m_land, ne_10m_lakes, ne_10m_rivers_lake_centerlines and ne_10m_geography_regions_polys.
// Coordinates are in the world map's space (data/mapPath.ts), so one projection serves every view.
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('usage: node scripts/build-map-detail.cjs <natural-earth-folder>'); process.exit(1); }
const read = (n) => JSON.parse(fs.readFileSync(path.join(dir, n + '.geojson'), 'utf8'));
// the projection of data/mapPath.ts
const LON0 = -11, LAT1 = 50, KX = 0.788010753606722, SCALE = 23.500337316158866;
const P = (lon, lat) => [(lon - LON0) * KX * SCALE, (LAT1 - lat) * SCALE];
// the area the province maps can show (Britannia runs north of the world map's frame)
const B = [-11, 27, 44, 56.5];
const clampLL = ([lo, la]) => [Math.max(B[0], Math.min(B[2], lo)), Math.max(B[1], Math.min(B[3], la))];
const inB = ([lo, la]) => lo > B[0] - 1 && lo < B[2] + 1 && la > B[1] - 1 && la < B[3] + 1;
const rings = (g) => (g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : []);
const lines = (g) => (g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []);
const r1 = (n) => Math.round(n * 10);
const tenth = (q) => { const s = (q / 10).toFixed(1).replace(/\.0$/, ''); return s.replace(/^(-?)0\./, '$1.'); };
// paths use relative steps rounded to a tenth of a unit, which keeps the file small
function simplify(list, tol, close, clamp) {
  let d = '';
  for (const r of list) {
    if (!r.some(inB)) continue;
    let last = null, s = '', n = 0, px = 0, py = 0, lastOut = false;
    for (const ll of r) {
      const c = clamp ? clampLL(ll) : ll;
      const out = c[0] !== ll[0] || c[1] !== ll[1];
      const [x, y] = P(...c);
      // points pushed onto the edge of the area only trace that edge: keep few of them
      if (last && Math.hypot(x - last[0], y - last[1]) < (out && lastOut ? 25 : tol)) continue;
      lastOut = out;
      const ix = r1(x), iy = r1(y);
      if (!s) s = 'M' + tenth(ix) + ' ' + tenth(iy);
      else { const dx = ix - px, dy = iy - py; if (!dx && !dy) continue; const b = tenth(dy); s += 'l' + tenth(dx) + (b.startsWith('-') ? '' : ' ') + b; }
      px = ix; py = iy; last = [x, y]; n++;
    }
    if (n > (close ? 2 : 1)) d += s + (close ? 'z' : '');
  }
  return d;
}
const RIVER_LATIN = { Haliacmon: 'Haliacmon', Strymnas: 'Strymon', Evros: 'Hebrus', Drin: 'Drilon', Morava: 'Margus', 'Rhône': 'Rhodanus', Durance: 'Druentia', Garonne: 'Garumna', Tarn: 'Tarnis', Loire: 'Liger', 'Saône': 'Arar', Sane: 'Arar', Doubs: 'Dubis', Rhein: 'Rhenus', Rhine: 'Rhenus', Po: 'Padus', Dordogne: 'Duranius', Tevere: 'Tiberis', Ofanto: 'Aufidus', Ebro: 'Iberus', Tajo: 'Tagus', Tejo: 'Tagus', Guadalquivir: 'Baetis', Guadiana: 'Anas', Duero: 'Durius', Douro: 'Durius', Nile: 'Nilus', Orontes: 'Orontes', 'Asi': 'Orontes', Euphrates: 'Euphrates', Firat: 'Euphrates', Tigris: 'Tigris', Dicle: 'Tigris', Jordan: 'Iordanes', Danube: 'Danuvius', Donau: 'Danuvius', Dunav: 'Danuvius', 'Dunărea': 'Danuvius', Duna: 'Danuvius', Drava: 'Dravus', Sava: 'Savus', Tisza: 'Tisia', Mures: 'Marisus', 'Mureș': 'Marisus', Olt: 'Alutus', Thames: 'Tamesis', Severn: 'Sabrina', Medjerda: 'Bagradas', Kizilirmak: 'Halys', 'Byk Menderes': 'Maeander', Seyhan: 'Sarus', Ceyhan: 'Pyramus', Sakarya: 'Sangarius', Seine: 'Sequana', Ticino: 'Ticinus', Adige: 'Athesis', Arno: 'Arnus', Simeto: 'Symaethus', Tirso: 'Thyrsus', Inn: 'Aenus', Prut: 'Pyretus', Dniester: 'Tyras', Siret: 'Hierasus', Isère: 'Isara', Ariège: '', Segre: 'Sicoris', Moselle: 'Mosella', Maas: 'Mosa', Meuse: 'Mosa', Marne: 'Matrona', Vienne: 'Vigenna', Charente: 'Carantonus', Lot: 'Oltis', Allier: 'Elaver', Cher: 'Caris' };
const MTN_LATIN = { 'Pindus Mts.': 'Pindus Mons', 'Balkan Mts.': 'Haemus Mons', 'Rhodope Mts.': 'Rhodope', ALPS: 'Alpes', Alps: 'Alpes', Pyrenees: 'Pyrenaei Montes', PYRENEES: 'Pyrenaei Montes', 'Massif Central': 'Cebenna', Apennines: 'Apenninus', APPENNINI: 'Apenninus', Jura: 'Iura', 'Jura Mts.': 'Iura', 'Dinaric Alps': 'Montes Dalmatici', 'Taurus Mts.': 'Taurus', 'TAURUS MTS.': 'Taurus', 'CARPATHIAN MTS.': 'Carpates', 'Carpathian Mts.': 'Carpates', 'ATLAS MTS.': 'Atlas', 'Atlas Mts.': 'Atlas', 'Lebanon Mts.': 'Libanus', 'Pontic Mts.': 'Montes Pontici', 'Sierra Nevada': 'Mons Solorius', 'Cantabrian Mts.': 'Montes Cantabri', 'CAUCASUS': 'Caucasus', 'Caucasus Mts.': 'Caucasus', 'Zagros Mts.': 'Zagros', 'Sistema Central': 'Montes Carpetani', 'Sistema Ibérico': 'Idubeda', 'Black Forest': 'Silva Marciana', 'Vosges': 'Vosegus', 'Ardennes': 'Arduenna' };

const land = read('ne_10m_land'), lakes = read('ne_10m_lakes'), rivers = read('ne_10m_rivers_lake_centerlines'), regions = read('ne_10m_geography_regions_polys');
const LAND = simplify(land.features.flatMap((f) => rings(f.geometry)), 0.11, true, true);
const LAKES = simplify(lakes.features.filter((f) => (f.properties.scalerank ?? 9) <= 6).flatMap((f) => rings(f.geometry)), 0.15, true, false);
const RIVERS = [];
for (const f of rivers.features) {
  const n = RIVER_LATIN[f.properties.name] ?? RIVER_LATIN[f.properties.name_en];
  // the lesser streams only if they have a Latin name we know
  if ((f.properties.scalerank ?? 10) > (n ? 9 : 7)) continue;
  const ls = lines(f.geometry);
  const d = simplify(ls, 0.22, false, false);
  if (!d) continue;
  const pts = ls.flat().filter(inB);
  const at = n && pts.length ? P(...pts[Math.floor(pts.length * 0.45)]).map((v) => +v.toFixed(1)) : undefined;
  RIVERS.push({ ...(n ? { n, at } : {}), d, w: f.properties.scalerank <= 6 ? 2 : 1 });
}
const RANGES = [];
for (const f of regions.features) {
  if (!/Range|mtn/i.test(f.properties.FEATURECLA ?? '')) continue;
  const n = MTN_LATIN[f.properties.NAME] ?? MTN_LATIN[f.properties.NAME_EN];
  for (const r of rings(f.geometry)) {
    if (!r.some(inB)) continue;
    const p = []; let last = null;
    for (const ll of r) { const q = P(...ll); if (last && Math.hypot(q[0] - last[0], q[1] - last[1]) < 0.35) continue; p.push(+q[0].toFixed(1), +q[1].toFixed(1)); last = q; }
    if (p.length >= 6) RANGES.push(n ? { n, p } : { p });
  }
}
const out = `// Generated by scripts/build-map-detail.cjs from Natural Earth 1:10m (public domain). Do not edit by hand.
// Detailed coast, lakes, rivers and mountain ranges for the province maps, in the world map's coordinates.
export const DETAIL_LAND = '${LAND}';
export const DETAIL_LAKES = '${LAKES}';
/** n: Latin name (if it has one we use), at: where to write it, w: 2 for a great river */
export const RIVERS: { n?: string; at?: [number, number]; d: string; w: number }[] = ${JSON.stringify(RIVERS)};
/** mountain ranges: p is a flat list of x, y */
export const RANGES: { n?: string; p: number[] }[] = ${JSON.stringify(RANGES)};
`;
fs.writeFileSync(path.join(__dirname, '../src/data/mapDetail.ts'), out);
console.log('land', LAND.length, 'lakes', LAKES.length, 'rivers', RIVERS.length, JSON.stringify(RIVERS).length, 'ranges', RANGES.length, JSON.stringify(RANGES).length, 'total', out.length);
