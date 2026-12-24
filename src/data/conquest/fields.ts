// Where men fight near each place of the maps (R736): the ground before the line, from the left wing to the right, as the man
// sees it who holds the place; and what on it is worth having. o open, r a slope of ours, c a slope of theirs, w wood, f the
// river, m marsh, b a bridge. A place that is not here gets a field from its ground on the map (engine/conquest/line.ts).
import type { Field } from './shape';

/** five letters, and the thing worth having: h a hill, f a crossing, c the camp behind them, with its place in the line */
export type Lay = readonly [string, string?];
export const LAYS: Record<string, Lay> = {
  // Italy and Sicily
  roma: ['foooo', 'c2'], capua: ['oorco', 'h3'], cannae: ['foooo', 'c2'], tarentum: ['ooomm', 'c1'], arretium: ['frooc', 'h1'], placentia: ['wfffo', 'f2'], taurini: ['wrofc', 'h1'], ravenna: ['mofom', 'f2'],
  mediolanum: ['ofooo', 'c3'], aquileia: ['ofofm', 'f2'], brundisium: ['moooo', 'c2'], syracusae: ['mmorc', 'h3'], carales: ['mroco', 'h2'],
  // Gaul and the north
  massilia: ['corow', 'h2'], narbo: ['mofoo', 'f2'], tolosa: ['foooo', 'c2'], vienna: ['rfbfc', 'f2'], genava: ['ffbff', 'f2'], bibracte: ['wrocw', 'h2'], vesontio: ['ffbfc', 'f2'], alesia: ['cooor', 'h2'], gergovia: ['worcw', 'h2'],
  avaricum: ['mmomf', 'f2'], cenabum: ['ffbff', 'f2'], lutetia: ['mooff', 'f3'], remi: ['mofoo', 'f2'], nervii: ['wfffw', 'c2'], samarobriva: ['mmfow', 'f2'], veneti: ['mroco', 'h2'], burdigala: ['mooff', 'c1'], lugdunum: ['rfbfc', 'f2'], treveri: ['cfbfr', 'f2'],
  // Spain and Africa
  saguntum: ['rcooo', 'h1'], carthago_nova: ['mooro', 'h3'], gades: ['mmooo', 'c2'], ilerda: ['offbr', 'f3'], corduba: ['fbfoo', 'f1'], carthago: ['moooo', 'c2'], utica: ['moofo', 'c2'], cirta: ['coroo', 'h2'],
  // Greece and the East
  dyrrachium: ['mrcro', 'h2'], pharsalus: ['foooo', 'c2'], thessalonica: ['ooomm', 'c2'], delphi: ['crocr', 'h1'], corinthus: ['orcoo', 'h1'], chaeronea: ['foorc', 'h3'], athenae: ['orooc', 'h1'], byzantium: ['oroco', 'h2'],
  pergamum: ['forco', 'h2'], ephesus: ['mooro', 'h3'], nicomedia: ['woroc', 'h2'], ancyra: ['oroco', 'h2'], mazaca: ['ooooc', 'c2'], sinope: ['corow', 'h2'], amaseia: ['cfbfr', 'f2'], tyana: ['oroco', 'h2'], antiochia: ['fooom', 'c2'], alexandria: ['moofm', 'c2'],
  // the desert
  emesa: ['ooooo', 'c2'], palmyra: ['cooor', 'h0'], bostra: ['cocoo', 'h2'], sirmium: ['mfoom', 'c3'], serdica: ['woroc', 'h2'],
};
/** For the rest: three fields for each kind of ground. */
export const ANY: Record<Field, readonly Lay[]> = {
  plain: [['ooooo', 'c2'], ['ofooo', 'c3'], ['oomoo', 'c1']], hills: [['oroco', 'h2'], ['corow', 'h2'], ['rcooo', 'h1']],
  river: [['ffbff', 'f2'], ['wfffo', 'f2'], ['mofoo', 'f2']], forest: [['wwoww', 'c2'], ['wwowo', 'h2'], ['wowow', 'c2']],
};
