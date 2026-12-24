// The roads of Conquest that lie under snow in winter (R735). A war may name its own in War.passes; these are the old five.
import type { War, WarId } from './shape';

const PASSES: Partial<Record<WarId, [string, string][]>> = {
  // the Alps; and the Apennines, where a winter storm drove Hannibal back
  hannibal: [['taurini', 'massilia'], ['arretium', 'placentia']],
  // the Jura; and the Cevennes, which Caesar alone crossed in the snow
  gaul: [['genava', 'vesontio'], ['vienna', 'gergovia']],
  // the Ligurian Alps, the Pyrenees, the Pindus
  pharsalus: [['ravenna', 'massilia'], ['narbo', 'ilerda'], ['dyrrachium', 'pharsalus']],
  // the Pontic mountains, and the high country of Cappadocia
  mithridates: [['amaseia', 'sinope'], ['ancyra', 'mazaca']],
  // the Alps, the Julian Alps, the Cilician Gates
  aurelian: [['mediolanum', 'lugdunum'], ['aquileia', 'sirmium'], ['tyana', 'antiochia']],
};
export const passesOf = (w: War): readonly [string, string][] => w.passes ?? PASSES[w.id] ?? [];
export const isPass = (w: War, a: string, b: string): boolean => passesOf(w).some(([x, y]) => (x === a && y === b) || (x === b && y === a));
