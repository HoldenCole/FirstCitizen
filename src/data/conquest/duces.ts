// Who led them (R806). In a war of a life on the small maps the enemy used to be "the war leader" and "the old chief", even where
// the books name him. A row holds for a people and for the years in which these men led it; where nobody wrote a name down, the
// Roman officers go on calling them what they called them. Nobody here dies on the map: a beaten chief gets away.
//
// Appian, Iberica 45-46 (Carus of Segeda, then Ambo and Leuco), 50 (Litenno), 56-57 (Punicus, Caesarus), 57 (Caucaenus), 61-75
// (Viriathus; Audax, Ditalco and Minurus were his friends, and killed him; Tautalus after him), 94-95 (Rhetogenes, Avarus);
// Florus 1.34.4 (Megaravicus). Dio 56.43 (Corocotta). Livy, Per. 61, and Florus 1.37 (Bituitus); Dio 37.47-48 (Catugnatus).
// Sallust, Jugurtha (Bomilcar, Nabdalsa). Tacitus, Annals 2.52, 4.24 (Tacfarinas, Mazippa), 1.55-68, 2.9-21 (Arminius, Inguiomerus,
// Segimerus), 2.7 (Arpus of the Chatti), 4.46-50 (Dinis, Tarsa, Turesis); Histories 3.45 (Venutius); Agricola 29 (Calgacus).
// Diodorus 34/35.2 (Eunus, Cleon, Achaeus), 36.3-10 (Salvius, Athenion). Strabo 14.5.7 (Zenicetes). Dio 72.3 (Ballomarius).
// Josephus, Jewish War 4.84-120, 4.225, 4.503-544, 5.5-12 (John, Eleazar son of Simon, Simon bar Giora, James son of Sosas).
// Jordanes, Getica 91, 101-103 (Cniva; Argaithus and Gunthericus, who had led them two years before).
import type { Chief, Gift } from './shape';

export interface Duces { foe: RegExp; province?: string; from: number; to: number; first: [string, Gift]; then?: [string, Gift][] }
export const DUCES: readonly Duces[] = [
  { foe: /celtiber|numantin/i, from: -154, to: -152, first: ['Ambo', 'foot'], then: [['Leuco', 'march'], ['Litenno', 'voice']] },
  { foe: /celtiber|numantin/i, from: -143, to: -137, first: ['Megaravicus', 'voice'], then: [['Rhetogenes', 'march'], ['Avarus', 'store']] },
  { foe: /celtiber|numantin/i, from: -136, to: -133, first: ['Rhetogenes', 'march'], then: [['Avarus', 'voice']] },
  { foe: /lusitan/i, from: -155, to: -154, first: ['Punicus', 'march'], then: [['Caesarus', 'horse']] },
  { foe: /lusitan/i, from: -153, to: -151, first: ['Caesarus', 'horse'], then: [['Caucaenus', 'march']] },
  { foe: /lusitan/i, from: -147, to: -139, first: ['Viriathus', 'march'], then: [['Audax', 'horse'], ['Ditalco', 'store'], ['Minurus', 'foot']] },
  { foe: /lusitan/i, from: -138, to: -138, first: ['Tautalus', 'foot'] },
  { foe: /cantabri/i, from: -26, to: -19, first: ['Corocotta', 'march'] },
  { foe: /arvern/i, from: -125, to: -121, first: ['Bituitus', 'voice'] },
  { foe: /allobrog/i, from: -62, to: -61, first: ['Catugnatus', 'foot'] },
  { foe: /slave/i, province: 'sicilia', from: -135, to: -132, first: ['Eunus', 'voice'], then: [['Cleon', 'foot'], ['Achaeus', 'store']] },
  { foe: /slave/i, province: 'sicilia', from: -104, to: -100, first: ['Salvius', 'horse'], then: [['Athenion', 'foot']] },
  { foe: /jugurth|numid/i, from: -112, to: -108, first: ['Jugurtha', 'march'], then: [['Bomilcar', 'horse'], ['Nabdalsa', 'store']] },
  { foe: /jugurth|numid/i, from: -107, to: -105, first: ['Jugurtha', 'march'] },
  { foe: /pirate|isaur/i, province: 'cilicia', from: -78, to: -75, first: ['Zenicetes', 'store'] },
  { foe: /german|cherusc/i, from: 9, to: 16, first: ['Arminius', 'voice'], then: [['Inguiomerus', 'foot'], ['Segimerus', 'march']] },
  { foe: /chatti/i, from: 14, to: 19, first: ['Arpus', 'foot'] },
  { foe: /tacfarin|numid|gaetul/i, from: 17, to: 24, first: ['Tacfarinas', 'march'], then: [['Mazippa', 'horse']] },
  { foe: /thrac/i, from: 26, to: 26, first: ['Dinis', 'store'], then: [['Tarsa', 'foot'], ['Turesis', 'march']] },
  { foe: /jewish/i, from: 68, to: 70, first: ['Simon bar Giora', 'march'], then: [['John of Gischala', 'store'], ['Eleazar', 'walls'], ['James the Idumaean', 'foot']] },
  { foe: /brigant/i, from: 69, to: 74, first: ['Venutius', 'voice'] },
  { foe: /caledon/i, from: 83, to: 84, first: ['Calgacus', 'voice'] },
  { foe: /goth/i, from: 249, to: 253, first: ['Cniva', 'march'], then: [['Argaithus', 'horse'], ['Gunthericus', 'foot']] },
  { foe: /marcoman/i, from: 166, to: 172, first: ['Ballomarius', 'foot'] },
];
/** The men who led this enemy in this year, the first of them his general; nothing, where nobody is named. */
export function ducesOf(foe: string, province: string, year: number): Chief[] | undefined {
  const d = DUCES.find((x) => x.foe.test(foe) && (!x.province || x.province === province) && year >= x.from && year <= x.to);
  return d && [d.first, ...(d.then ?? [])].map(([name, gift]) => ({ name, gift }));
}
