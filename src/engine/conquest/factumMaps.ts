// The countries and the ages that a war of the player's own making can have (R741). Every one is a map that the game has
// already, with the years in which it can be used: a town that was not founded yet, or lay in ruins, has another real one in its
// place, and a town that changed its name bears the one that it had. The order of the two lists is a part of every code that
// was ever sent to a friend: new ones go to the end.
import { warOf, type Chief, type Field, type Kind, type Place, type Rank, type War, type WarId } from '../../data/conquest';
import { THEATRES } from '../../data/conquest/theatres';
import type { Style } from '../acies';
import type { FoeLook } from '../stage';

/** Whose war it is: the people and its men as one of the great wars has them, in the year of that age. */
export interface People { from: WarId; side: 0 | 1; /** the man by whom the war is called */ man: string; /** he leads, where the war of his people is told at another time */ general?: string; /** of the officers only those who were there in that year */ only?: string[]; roman?: true; /** in what order his men come together */ mix: Kind[] }
export interface Age { year: number; season: number; of: 'manipular' | 'cohort' | 'late'; peoples: People[] }

const F: Kind = 'foot', G: Kind = 'guard', H: Kind = 'horse', L: Kind = 'light', B: Kind = 'beasts';
const LEGION: Kind[] = [G, F, F, H, F, L, F, F], PUNIC: Kind[] = [G, F, H, F, B, H, F, F, F], PONTIC: Kind[] = [F, F, H, L, F, H, F, F, F], GALLIC: Kind[] = [F, F, H, F, G, F, F, F], EASTERN: Kind[] = [H, F, L, H, F, G, H, F, F];
const POMPEY = (y: number): People => ({ from: 'pharsalus', side: 1, man: 'Pompey', roman: true, mix: LEGION, ...(y < -49 ? { only: ['Lucius Afranius', 'Marcus Petreius', 'Metellus Scipio', 'Domitius Ahenobarbus', 'Attius Varus'] } : {}) });
export const MADE_AGES: readonly Age[] = [
  { year: -260, season: 0, of: 'manipular', peoples: [{ from: 'sicily', side: 0, man: 'Duilius', roman: true, mix: LEGION }, { from: 'sicily', side: 1, man: 'Hamilcar', mix: PUNIC }] },
  { year: -218, season: 1, of: 'manipular', peoples: [{ from: 'hannibal', side: 0, man: 'Scipio', roman: true, mix: LEGION }, { from: 'hannibal', side: 1, man: 'Hannibal', mix: PUNIC }] },
  { year: -87, season: 0, of: 'manipular', peoples: [{ from: 'mithridates', side: 0, man: 'Sulla', roman: true, mix: LEGION }, { from: 'mithridates', side: 1, man: 'Mithridates', mix: PONTIC }] },
  { year: -72, season: 0, of: 'cohort', peoples: [{ from: 'spartacus', side: 0, man: 'Crassus', roman: true, mix: LEGION }, { from: 'spartacus', side: 1, man: 'Spartacus', mix: [G, F, G, F, H, F, F, F] }, { from: 'mithridates', side: 1, man: 'Mithridates', only: ['Taxiles', 'Dorylaus', 'Metrophanes'], mix: PONTIC }] },
  { year: -52, season: 0, of: 'cohort', peoples: [{ from: 'gaul', side: 0, man: 'Caesar', roman: true, only: ['Labienus', 'Decimus Brutus', 'Quintus Cicero', 'Gaius Trebonius', 'Gaius Fabius', 'Mark Antony'], mix: LEGION }, { from: 'gaul', side: 1, man: 'Vercingetorix', general: 'Vercingetorix', only: ['Commius', 'Lucterius', 'Ambiorix', 'Viridovix'], mix: GALLIC }, POMPEY(-52)] },
  { year: -49, season: 0, of: 'cohort', peoples: [{ from: 'pharsalus', side: 0, man: 'Caesar', roman: true, mix: LEGION }, POMPEY(-49)] },
  { year: -32, season: 1, of: 'cohort', peoples: [{ from: 'actium', side: 0, man: 'Octavian', roman: true, mix: LEGION }, { from: 'actium', side: 1, man: 'Antony', roman: true, mix: [G, F, H, F, H, L, F, F] }] },
  { year: 69, season: 1, of: 'cohort', peoples: [{ from: 'four', side: 0, man: 'Vespasian', roman: true, mix: LEGION }, { from: 'four', side: 1, man: 'Vitellius', roman: true, mix: LEGION }] },
  { year: 101, season: 0, of: 'cohort', peoples: [{ from: 'dacia', side: 0, man: 'Trajan', roman: true, mix: LEGION }, { from: 'dacia', side: 1, man: 'Decebalus', mix: [G, F, L, F, F, H, F, F] }] },
  { year: 270, season: 0, of: 'late', peoples: [{ from: 'aurelian', side: 0, man: 'Aurelian', roman: true, mix: LEGION }, { from: 'aurelian', side: 1, man: 'Zenobia', mix: EASTERN }] },
];

export interface Land { /** on the row of maps */ name: string; /** Hannibal ... */ where: string; /** a map of a great war, or a small one by its number */ of: WarId | number; /** the ages in which it stood, first and last */ from: number; to: number; /** the age in which the war was fought there, as the game tells it */ real?: number }
export const LANDS: readonly Land[] = [
  { name: 'Sicily', where: 'in Sicily', of: 'sicily', from: 0, to: 9, real: 0 },
  { name: 'The West', where: 'in the West', of: 'hannibal', from: 1, to: 9, real: 1 },
  { name: 'Italy', where: 'in Italy', of: 'spartacus', from: 1, to: 9 },
  { name: 'Spain', where: 'in Spain', of: 'scipio', from: 1, to: 9 },
  { name: 'Greece and Asia', where: 'in Greece', of: 'mithridates', from: 0, to: 9, real: 2 },
  { name: 'Gaul', where: 'in Gaul', of: 'gaul', from: 2, to: 9 },
  { name: 'The whole sea', where: 'on every sea', of: 'pharsalus', from: 0, to: 9, real: 5 },
  { name: 'Italy and Egypt', where: 'in the East', of: 'actium', from: 2, to: 9, real: 6 },
  { name: 'Rhine and Danube', where: 'on two rivers', of: 'four', from: 7, to: 9, real: 7 },
  { name: 'Dacia', where: 'in Dacia', of: 'dacia', from: 8, to: 8, real: 8 },
  { name: 'The empire', where: 'across the empire', of: 'aurelian', from: 7, to: 9, real: 9 },
  { name: 'Lusitania', where: 'in Lusitania', of: 2, from: 2, to: 3 },
  { name: 'The Rhone', where: 'on the Rhone', of: 3, from: 2, to: 3 },
  { name: 'The Rhine', where: 'on the Rhine', of: 4, from: 7, to: 9 },
  { name: 'Thrace', where: 'in Thrace', of: 5, from: 2, to: 6 },
  { name: 'Numidia', where: 'in Numidia', of: 6, from: 2, to: 6 },
  { name: 'Syria', where: 'in Syria', of: 7, from: 4, to: 9 },
  { name: 'Cilicia', where: 'in Cilicia', of: 8, from: 2, to: 9 },
  { name: 'Britain', where: 'in Britain', of: 10, from: 8, to: 9 },
  { name: 'The Danube', where: 'on the Danube', of: 11, from: 7, to: 9 },
  { name: 'Moesia', where: 'in Moesia', of: 12, from: 7, to: 9 },
  { name: 'The Nile', where: 'on the Nile', of: 13, from: 7, to: 9 },
];
export const landsOf = (age: number): number[] => LANDS.flatMap((l, i) => (age >= l.from && age <= l.to ? [i] : []));

/** What stands on a map in another year than its own: from, to, and what is different. */
type Change = readonly [from: number, to: number, what: Partial<Place>];
const EVER = 9999, UTICA: Change = [-146, -30, { name: 'Utica', at: [10.06, 37.06] }];
const CHANGES: Record<string, Change[]> = {
  'sicily.carthago': [UTICA], 'hannibal.carthago': [UTICA], 'sicily.aspis': [[-146, EVER, { name: 'Clupea' }]],
  'hannibal.cannae': [[-200, EVER, { name: 'Canusium', at: [16.07, 41.22] }]], 'hannibal.taurini': [[-27, EVER, { name: 'Augusta Taurinorum' }]],
  // the camp under Vesuvius is a town in every other war
  'spartacus.vesuvius': [[-EVER, EVER, { name: 'Nola', at: [14.53, 40.93], rank: 'walls', worth: 1, ground: 'plain' }]],
  'mithridates.corinthus': [[-EVER, -147, { name: 'Corinth', at: [22.6, 37.8] }], [-44, EVER, { name: 'Corinth', at: [22.6, 37.8] }]], 'mithridates.mazaca': [[-12, EVER, { name: 'Caesarea' }]],
  'gaul.bibracte': [[-14, EVER, { name: 'Augustodunum', at: [4.3, 46.95] }]], 'gaul.gergovia': [[-19, EVER, { name: 'Augustonemetum', at: [3.08, 45.78] }]], 'gaul.nervii': [[-19, EVER, { name: 'Bagacum', at: [3.79, 50.3] }]], 'gaul.veneti': [[-19, EVER, { name: 'Darioritum' }]],
  'pharsalus.corduba': [[-EVER, -170, { name: 'Gades', at: [-6.1, 36.6] }]],
  'actium.actium': [[-EVER, -40, { name: 'Ambracia', at: [20.98, 39.16] }], [-29, EVER, { name: 'Nicopolis', at: [20.73, 39.01] }]], 'actium.hierosolyma': [[60, EVER, { name: 'Caesarea', at: [34.89, 32.5], port: true, ground: 'plain' }]],
  'four.vetera': [[260, EVER, { name: 'The Franks' }]],
  // Germanicus burnt Mattium and gave Aliso up; the altar of the Ubii became a colony
  'small.araubiorum': [[50, EVER, { name: 'Agrippina' }]], 'small.aliso': [[17, EVER, { name: 'The Bructeri', folk: 'The Bructeri' }]], 'small.mattium': [[15, EVER, { name: 'The Chatti', folk: 'The Chatti' }]],
};
/** ...and who lives there, where the map tells of men of one year. */
const FOLK: Record<string, readonly [from: number, to: number, folk: string, sends: [Kind, string], look: FoeLook, style: Style][]> = {
  'sicily.syracusae': [[-211, EVER, 'Syracuse', [L, 'Syracusan archers'], 'pikes', 'pikes']],
  'hannibal.syracusae': [[-211, EVER, 'Syracuse', [L, 'Syracusan archers'], 'pikes', 'pikes']],
  'pharsalus.alexandria': [[-EVER, -56, 'Egypt', [F, 'The guard of Egypt'], 'pikes', 'pikes'], [-46, EVER, 'Egypt', [F, 'Egyptian foot'], 'pikes', 'pikes']],
  'pharsalus.athenae': [[-EVER, -147, 'Athens', [F, 'Athenian foot'], 'pikes', 'pikes']], 'pharsalus.ephesus': [[-EVER, -134, 'Ephesus', [L, 'Ionian slingers'], 'pikes', 'pikes']],
  'actium.ancyra': [[-EVER, -38, 'The Galatians', [H, 'Galatian horse'], 'tribes', 'host'], [-25, EVER, 'Galatia', [H, 'Galatian horse'], 'tribes', 'host']],
  'actium.hierosolyma': [[-EVER, -38, 'Judaea', [F, 'Judaean foot'], 'pikes', 'pikes'], [-3, EVER, 'Judaea', [F, 'Foot of Caesarea'], 'pikes', 'pikes']],
  'actium.cyrene': [[-EVER, -33, 'Cyrene', [H, 'Cyrenaean horse'], 'pikes', 'pikes'], [-29, EVER, 'Cyrene', [H, 'Cyrenaean horse'], 'pikes', 'pikes']],
  'four.salonae': [[70, EVER, 'Dalmatia', [F, 'Dalmatian foot'], 'romans', 'romans']], 'four.forum_iulii': [[70, EVER, 'Southern Gaul', [F, 'Foot of southern Gaul'], 'romans', 'romans']],
  'four.vetera': [[70, 259, 'The Batavians', [H, 'Batavian horse'], 'tribes', 'host'], [260, EVER, 'The Franks', [F, 'Frankish foot'], 'tribes', 'host']],
  'aurelian.lugdunum': [[-EVER, 259, 'The cities of Gaul', [F, 'Gallic foot'], 'romans', 'romans']],
};
/** The other half of Italy has a city of its own to fight for. */
const HALVES: Partial<Record<WarId, Record<string, 0 | 1 | 2>>> = { spartacus: { roma: 0, arretium: 0, asculum: 0, ariminum: 0, mutina: 0, placentia: 0, capua: 0, lucania: 2, brundisium: 1, vesuvius: 1, venusia: 1, sipontum: 1, thurii: 1, rhegium: 1 } };
const SEATS: Partial<Record<WarId, Record<string, number>>> = { spartacus: { brundisium: 3 } };

/** Who lives in a country, by where it lies and when: for the towns that are nobody's in a war that is dealt anew. */
export function folkOf(p: Place, year: number): Pick<Place, 'folk' | 'sends' | 'look' | 'style'> {
  const [x, y] = p.at, rome = year > 0, x0 = p.name.replace(/^The /, 'the ');
  const look: FoeLook = y < 37.3 && x < 13 && x > -2 ? 'riders' : x >= 19.2 && y < 42.6 ? (rome ? 'romans' : 'pikes') : x > 12 && x < 15.8 && y < 38.4 ? 'pikes' : x > 7.5 && x < 18.6 && y < 45.6 && y > 37.9 ? 'romans' : rome && y < 50.2 && x < 26 ? 'romans' : 'tribes';
  const style: Style = look === 'tribes' ? 'host' : look === 'riders' ? 'riders' : look === 'pikes' ? 'pikes' : 'romans';
  const sends: [Kind, string] = p.gives === 'stud' || look === 'riders' ? [H, `Horse of ${x0}`] : p.gives === 'archers' ? [L, `Archers of ${x0}`] : p.ground === 'hills' ? [L, `Slingers of ${x0}`] : [F, `Foot of ${x0}`];
  return { folk: /^The /.test(p.name) ? p.name : `The people of ${x0}`, sends, look, style };
}

export type Bare = Pick<War, 'places' | 'roads' | 'lanes' | 'bare' | 'frame'> & { passes?: War['passes']; crossings?: War['crossings'] };
const slug = (t: string): string => t.toLowerCase().replace(/[^a-z]/g, '');
/** A country as it stood in a year: its towns with their names, and the people of those that are nobody's. */
export function countryAt(land: number, year: number, passes: (w: War) => readonly [string, string][]): Bare {
  const l = LANDS[land], m = typeof l.of === 'number' ? small(l.of) : great(warOf(l.of), l.of, passes);
  for (const [k, p] of Object.entries(m.places)) {
    const key = `${typeof l.of === 'number' ? 'small' : l.of}.${k}`, x = CHANGES[key]?.find(([a, b]) => year >= a && year <= b), f = FOLK[key]?.find(([a, b]) => year >= a && year <= b);
    if (x) Object.assign(p, structuredClone(x[2])); if (p.camp) delete p.camp;
    if (f) Object.assign(p, { folk: f[2], sends: [...f[3]], look: f[4], style: f[5] });
    else if (p.of === 2 && !p.sends) Object.assign(p, { ...folkOf(p, year), ...(p.folk ? { folk: p.folk } : {}) });
  }
  return m;
}
function great(w: War, id: WarId, passes: (w: War) => readonly [string, string][]): Bare {
  const m: Bare = structuredClone({ places: w.places, roads: w.roads, lanes: w.lanes, bare: w.bare, frame: w.frame, passes: [...passes(w)] as [string, string][], ...(w.crossings ? { crossings: w.crossings } : {}) });
  const h = HALVES[id], s = SEATS[id]; if (h) for (const k of Object.keys(m.places)) { m.places[k].of = h[k]; if (m.places[k].rank === 'seat' && k !== 'roma') m.places[k].rank = 'walls'; delete m.places[k].feeds; }
  if (s) for (const [k, n] of Object.entries(s)) { m.places[k].rank = 'seat'; m.places[k].worth = n; }
  return m;
}
function small(n: number): Bare {
  const t = THEATRES[n], keys = t.spots.map((q) => slug(q[0])), places: Record<string, Place> = {}, x = t.spots.map((q) => q[1]), y = t.spots.map((q) => q[2]);
  t.spots.forEach(([name, lon, lat, of, rank, worth, ground, more = '', folk]: readonly [string, number, number, 0 | 1 | 2, Rank, number, Field, string?, string?], i) => { const tag = more.match(/[lrtb]/)?.[0] as Place['tag']; places[keys[i]] = { name, at: [lon, lat], of, rank, worth, ground, ...(more.includes('p') ? { port: true as const } : {}), ...(more.includes('d') ? { dry: true as const } : {}), ...(tag ? { tag } : {}), ...(folk ? { folk } : {}) }; });
  const w = Math.max(...x) - Math.min(...x), h = Math.max(...y) - Math.min(...y), mx = Math.max(0.9, w * 0.16), my = Math.max(0.5, h * 0.16), pair = ([a, b]: [number, number]): [string, string] => [keys[a], keys[b]];
  return { places, roads: t.roads.map(pair), lanes: (t.lanes ?? []).map(pair), bare: structuredClone(t.bare), frame: [Math.min(...x) - mx, Math.min(...y) - my, Math.max(...x) + mx, Math.max(...y) + my] };
}
/** The officers of a people in the year of an age: its general first. */
export function menOf(p: People, year: number): { general: Chief; chiefs: Chief[] } {
  const s = warOf(p.from).sides[p.side], all = [s.general, ...s.chiefs], g = all.find((x) => x.name === p.general) ?? s.general;
  return { general: { name: g.name, gift: g.gift }, chiefs: s.chiefs.filter((x) => x !== g && (!p.only || p.only.includes(x.name)) && (x.from === undefined || x.from <= year + 8)).map((x) => ({ ...x })) };
}
