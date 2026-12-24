// Conquest (R740): what a commander of the player's own may be called. The names are of his people and his age, and belong to
// nobody who led an army in one of the ten wars; and what a Roman was called after a place that he took: only the forms that
// Latin has. Nobody took such a name from Romans, nor from slaves, and under the emperors it was the emperor's.
import type { FoeLook } from '../stage';

export const PRAENOMEN = ['Marcus', 'Gaius', 'Lucius', 'Publius', 'Quintus', 'Titus', 'Aulus', 'Gnaeus', 'Sextus', 'Manius'];
export const NOMEN = ['Vibius', 'Titinius', 'Numisius', 'Ogulnius', 'Plaetorius', 'Trebius', 'Cominius', 'Herennius', 'Oppius', 'Laetorius', 'Minatius', 'Volcacius', 'Rutilius', 'Sestius', 'Novius'];
export const COGNOMEN = ['Celer', 'Macer', 'Pansa', 'Silo', 'Asper', 'Buteo', 'Capito', 'Falto', 'Natta', 'Dento', 'Corvus', 'Bibulus', 'Crispus', 'Firmus', 'Habitus', 'Labeo', 'Musca', 'Tappo'];
/** One name each, as those peoples have; the father's name stands beside it where there is room. */
export const FOREIGN: Record<Exclude<FoeLook, 'romans'>, string[]> = {
  punic: ['Adherbal', 'Bomilcar', 'Carthalo', 'Gisco', 'Muttines', 'Abdmelqart', 'Bodostor', 'Arish', 'Eshmunazar', 'Zakar'],
  pikes: ['Nikanor', 'Menophilos', 'Diophantos', 'Kallistratos', 'Hermaios', 'Papias', 'Apollonides', 'Pythokles', 'Zenodotos', 'Aristippos'],
  slaves: ['Bithus', 'Sitalkes', 'Dizala', 'Mucatra', 'Kotys', 'Tarulas', 'Seuthes', 'Brinno', 'Diza', 'Drenis'],
  tribes: ['Segomaros', 'Nertomaros', 'Adbogios', 'Cintugnatos', 'Toutissas', 'Andecamulos', 'Esunertos', 'Matugenos', 'Sedatos', 'Vindoros'],
  dacians: ['Moskon', 'Natoporos', 'Tarbos', 'Pieporos', 'Brasos', 'Dizas', 'Komakizas', 'Mukapios', 'Thiaper', 'Degis'],
  mailed: ['Malku', 'Yarhai', 'Hairan', 'Taimarsu', 'Yaddai', 'Ogeilu', 'Barates', 'Moqimu', 'Nesha', 'Worod'],
  riders: ['Gauda', 'Misagenes', 'Oxynta', 'Dabar', 'Nabdalsa', 'Capussa', 'Lacumazes', 'Naravas', 'Gulussa', 'Mastanabal'],
  hillmen: ['Bagocus', 'Laro', 'Corocotta', 'Reburrus', 'Turaius', 'Vironus', 'Allucius', 'Tantalus', 'Calaetus', 'Ambatus'],
};
/** After which places a Roman of the Republic was called, and what. */
export const AGNOMEN: Record<string, string> = {
  Panormus: 'Panormitanus', Lilybaeum: 'Lilybaetanus', Melite: 'Melitensis', Lipara: 'Liparaeus', Aleria: 'Aleriensis', Carales: 'Caralitanus', Carthage: 'Africanus', Syracuse: 'Syracusanus', Sicca: 'Numidicus',
  Saguntum: 'Saguntinus', 'New Carthage': 'Hispanus', Gades: 'Gaditanus', Cirta: 'Numidicus', Taurini: 'Taurinus',
  Athens: 'Atticus', Corinth: 'Achaicus', Pergamum: 'Pergamenus', Ephesus: 'Ephesius', Sinope: 'Ponticus', Amaseia: 'Ponticus', Rhodes: 'Rhodius', Nicomedia: 'Bithynicus', Ancyra: 'Galaticus', Mazaca: 'Cappadocicus', Chaeronea: 'Boeotius',
  Vesontio: 'Sequanicus', Alesia: 'Gallicus', Gergovia: 'Gallicus', Avaricum: 'Gallicus', Lutetia: 'Parisiacus', 'The Nervii': 'Nervicus', 'The Veneti': 'Veneticus', Burdigala: 'Aquitanicus', Durocortorum: 'Remensis',
};
