// R389: the map of the known world drawn as a cartographer would: inland borders on the rivers and crests (the
// Rhine, the Danube, the Euphrates, the Nile, the Atlas, the Zagros, the Caucasus), the great ranges (data/mapRelief.ts)
// on their real crests, and every power's capital inside the land it rules.
import { describe, expect, it } from 'vitest';
import { CAPITALS, REGIONS, type MapRegion } from '../src/data/mapRegions';
import { RANGES } from '../src/data/mapRelief';
import { POWER_DEFS } from '../src/data/powers';

type P = [number, number];
const region = (id: string): MapRegion => REGIONS.find((r) => r.id === id)!;
const inside = (p: P, poly: P[]): boolean => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const crosses = (a: P, b: P, c: P, d: P): boolean => {
  const o = (p: P, q: P, r: P) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
};
const hasVertex = (r: MapRegion, p: P) => r.poly.some((q) => Math.abs(q[0] - p[0]) < 1e-9 && Math.abs(q[1] - p[1]) < 1e-9);

describe('R389: borders that follow the land', () => {
  it('every outline is a simple ring, and its labels and its capital lie inside it', () => {
    for (const r of REGIONS) {
      const P = r.poly;
      expect(P.length, r.id).toBeGreaterThanOrEqual(4);
      for (let i = 0; i < P.length; i++) for (let j = i + 2; j < P.length; j++) {
        if (i === 0 && j === P.length - 1) continue;
        expect(crosses(P[i], P[(i + 1) % P.length], P[j], P[(j + 1) % P.length]), `${r.id}: edge ${i} crosses edge ${j}`).toBe(false);
      }
      if (r.label) expect(inside(r.label, P), `${r.id} label`).toBe(true);
      if (r.wide) expect(inside(r.wide, P), `${r.id} wide label`).toBe(true);
      const cap = CAPITALS[r.id];
      if (cap) expect(inside([cap[1], cap[2]], P), `${r.id} capital ${cap[0]}`).toBe(true);
    }
  });

  it('neighbours share their rivers: the Rhine, the Danube, the Tisza, the Euphrates, the Moulouya', () => {
    const shared: [string, string, P[]][] = [
      ['gaul_n', 'germania', [[6.96, 50.94], [7.6, 50.36], [8.27, 50.0], [7.8, 48.58], [7.59, 47.58]]], // Cologne, Koblenz, Mainz, Strasbourg, Basel
      ['germania', 'raetia', [[9.99, 48.4], [12.1, 49.02], [13.45, 48.57]]], // Ulm, Regensburg, Passau on the Danube
      ['germania', 'pannonia', [[16.92, 48.12], [18.74, 47.79]]], // Carnuntum, Esztergom
      ['pannonia', 'iazyges', [[19.05, 47.5], [18.68, 45.99]]], // Aquincum, Mohács
      ['iazyges', 'dacia', [[20.2, 47.17], [20.15, 46.25]]], // the Tisza at Szolnok and Szeged
      ['moesia', 'dacia', [[22.66, 44.63], [23.96, 43.73]]], // Drobeta, Oescus
      ['moesia', 'sarmatia', [[25.95, 43.85], [28.05, 45.43]]], // Durostorum's reach, Galați
      ['moesia', 'thracia', [[24.9, 42.72], [26.7, 42.75]]], // the crest of the Haemus
      ['syria', 'mesopotamia', [[38.05, 36.0], [40.14, 35.33], [40.73, 34.75]]], // Barbalissus, Deir ez-Zor, Dura-Europos
      ['mesopotamia', 'iran', [[45.5, 34.4], [46.9, 32.4]]], // the foot of the Zagros
      ['caucasus', 'sarmatia', [[42.44, 43.3], [44.52, 42.7]]], // Elbrus, Kazbek
      ['numidia', 'mauretania', [[-3.35, 34.23], [-3.7, 33.35]]], // the Mulucha (Sallust, Jugurtha 19, 92)
      ['aegyptus', 'kush', [[32.95, 23.0], [32.3, 23.0]]], // Hiera Sycaminos, the frontier of Augustus' treaty (Strabo 17.1.54)
    ];
    for (const [a, b, pts] of shared) for (const p of pts) {
      expect(hasVertex(region(a), p), `${a} at ${p}`).toBe(true);
      expect(hasVertex(region(b), p), `${b} at ${p}`).toBe(true);
    }
  });

  it('no straight cut across the desert or the steppe: the inland edges run in short steps', () => {
    for (const id of ['numidia', 'mauretania', 'tripolitania', 'cyrenaica', 'kush', 'aegyptus', 'arabia', 'sarmatia', 'germania', 'dacia', 'mesopotamia', 'syria']) {
      const P = region(id).poly;
      for (let i = 0; i < P.length; i++) {
        const [a, b] = [P[i], P[(i + 1) % P.length]];
        const len = Math.hypot(a[0] - b[0], a[1] - b[1]);
        // long edges are allowed only beyond the frame (north of 58°N, south of 13°N, east of 63°E)
        const beyond = (a[1] > 58 && b[1] > 58) || (a[1] < 13 && b[1] < 13) || (a[0] > 63 && b[0] > 63);
        if (!beyond && id !== 'sarmatia') expect(len, `${id} edge ${i}: ${a} → ${b}`).toBeLessThan(4.2);
      }
    }
    // Sarmatia's east is the Rha (the Volga) and the Kama, not a meridian (Ptolemy 5.9)
    const s = region('sarmatia').poly;
    for (const p of [[46.03, 51.53], [44.5, 48.7], [48.03, 46.35]] as P[]) expect(hasVertex(region('sarmatia'), p), `${p}`).toBe(true);
    expect(s.filter((p) => p[1] < 58).every((p) => p[0] < 57)).toBe(true);
  });

  it('Kush is the Nile below the First Cataract, from Lower Nubia to Meroë, not the Red Sea hills', () => {
    const kush = region('kush').poly;
    for (const p of [[31.35, 21.8], [30.4, 19.6], [31.83, 18.54], [33.75, 16.94], [32.53, 15.6]] as P[]) expect(inside(p, kush), `${p}`).toBe(true); // Wadi Halfa, Kerma, Napata, Meroë, the confluence
    for (const p of [[37.2, 19.1], [36.5, 21.0], [28.0, 20.0]] as P[]) expect(inside(p, kush), `${p}`).toBe(false); // Suakin, the Red Sea hills, the Libyan desert
    const eg = region('aegyptus').poly;
    for (const p of [[29.92, 31.2], [31.25, 29.85], [32.64, 25.7], [32.89, 24.09]] as P[]) expect(inside(p, eg), `${p}`).toBe(true); // Alexandria, Memphis, Thebes, Syene
    expect(inside([28.0, 27.0], eg)).toBe(false); // the Western Desert is no one's
  });
});

describe('R389: capitals in their lands', () => {
  it('each power\'s seat lies inside the land the map gives it', () => {
    const seat: [string, string][] = [
      ['carthage', 'africa'], ['numidia', 'numidia'], ['ptolemies', 'aegyptus'], ['seleucids', 'syria'], ['parthia', 'mesopotamia'], ['persia', 'mesopotamia'],
      ['armenia', 'armenia'], ['kush', 'kush'], ['nabataeans', 'arabia'], ['judaea', 'judaea'], ['palmyra', 'palmyrene'], ['dacians', 'dacia'],
      ['caucasus', 'caucasus'], ['albania', 'albania'], ['bosporus', 'bosporus'], ['arabia_felix', 'arabia_felix'], ['macedon', 'macedonia'], ['gauls', 'gaul_n'], ['pontus', 'pontus'],
      ['cappadocia', 'cappadocia'], ['galatians', 'galatia'], ['bithynia', 'bithynia'], ['cretans', 'crete'], ['britons', 'britannia'], ['iberians', 'hispania_citerior'],
    ];
    for (const [pw, rid] of seat) {
      const c = POWER_DEFS[pw].capital;
      expect(inside([c.lon, c.lat], region(rid).poly), `${pw}: ${c.name} in ${rid}`).toBe(true);
    }
  });
});

describe('R389: the great ranges', () => {
  it('every range the brief names is drawn, inside the known world', () => {
    const ids = RANGES.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ['alpes', 'pyrenaei', 'apenninus', 'atlas', 'dinarici', 'haemus', 'pindus', 'carpates', 'taurus', 'antitaurus', 'zagrus', 'caucasus', 'libanus', 'elburz', 'aethiopia']) expect(ids, id).toContain(id);
    for (const g of RANGES) {
      expect(g.crest.length, g.id).toBeGreaterThanOrEqual(3);
      for (const [lo, la] of [...g.crest, ...(g.at ? [g.at] : [])]) expect(lo >= -11 && lo <= 63 && la >= 12.5 && la <= 58, `${g.id} ${lo},${la}`).toBe(true);
    }
  });

  it('the crests pass over the peaks that mark them', () => {
    const peaks: [string, P][] = [
      ['alpes', [6.86, 45.83]], // Mont Blanc
      ['alpes', [8.57, 46.56]], // the St Gotthard
      ['pyrenaei', [0.66, 42.63]], // Aneto
      ['apenninus', [13.56, 42.45]], // the Gran Sasso
      ['atlas', [-7.9, 31.06]], // Toubkal
      ['haemus', [24.92, 42.72]], // Botev
      ['dinarici', [19.03, 43.13]], // Durmitor
      ['caucasus', [42.44, 43.35]], // Elbrus
      ['caucasus', [44.52, 42.7]], // Kazbek
      ['elburz', [52.11, 35.95]], // Damavand
      ['antilibanus', [35.86, 33.42]], // Hermon
    ];
    for (const [id, p] of peaks) {
      const g = RANGES.find((r) => r.id === id)!;
      expect(g.crest.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.2), `${id} over ${p}`).toBe(true);
    }
  });
});
