// The nobles of each court beyond the frontier who could be a Roman's guest-friend, and the towns they write from
// (moved here from engine/abroad.ts so that engine/tieAbroad.ts can name an inherited guest-friend at the start of a
// game without loading the scenes). Pure: no events, no dice.
import type { GameState } from './types';
import { POWER_DEFS, rulerIn, type PowerDef } from '../data/powers';
import { rulerNow } from './foreignState';

// Names for a noble of each court: [name, first year, last year] marks a man history knows, offered only in his own
// years; plain names are names of that people, for any year. A court not listed borrows its region's names. A noble is
// never the man who reigns over his people that year (hostNames), and a man history makes their ruler in his own years
// is not listed at all: Diviciacus the Aeduan, Cicero's guest, is the Gauls' chief of 61–57 BC (data/powersWest.ts).
type Host = string | [name: string, from: number, to: number];
const HOSPITES: Record<string, Host[]> = {
  carthage: ['Hanno', 'Bomilcar', 'Himilco', 'Gisgo', 'Bostar'],
  // Masgaba, Masinissa's son, came to Rome as his father's envoy in 168 BC (Livy 45.13); Nabdalsa was a Numidian
  // noble of great wealth and much loved by his people (Sallust, Jugurtha 70)
  numidia: [['Masgaba', -172, -150], ['Nabdalsa', -112, -106], 'Gulussa', 'Mastanabal', 'Massiva'],
  // Eporedorix and Cotus, Aedui (Caesar, Gallic War 7.32–33, 7.38–40); Moritasgus, who had been king of the Senones (5.54)
  gauls: ['Eporedorix', 'Cotus', 'Moritasgus'],
  // Segestes, the Cheruscan noble who warned Varus and was rescued by Germanicus (Tacitus, Annals 1.55–58)
  germans: [['Segestes', 1, 15], 'Segimer', 'Catumerus', 'Mallovendus'],
  // Allucius, the Celtiberian prince whose bride Scipio gave back untouched, and who brought him horsemen (Livy 26.50)
  iberians: [['Allucius', -210, -205], 'Corbis', 'Orsua', 'Moericus'],
  // Dabar, of Masinissa's blood, dear to King Bocchus and a friend to the Romans (Sallust, Jugurtha 108)
  mauri: [['Dabar', -107, -104], 'Massugrada', 'Volux', 'Mastanesosus'],
  macedon: ['Philotas', 'Pantauchus', 'Nicanor', 'Hippias'],
  illyrians: ['Epicadus', 'Bato', 'Plator'],
  thracians: ['Seuthes', 'Teres', 'Bithys'],
  dacians: ['Vezinas', 'Diegis', 'Comosicus'],
  // Mandubracius of the Trinovantes, who came to Caesar in Gaul for protection (Caesar, Gallic War 5.20)
  britons: [['Mandubracius', -54, -50], 'Adminius', 'Dubnovellaunus'],
  caledonians: ['Argentocoxus', 'Vepogenus', 'Calgacus'],
  celts: ['Cincibilus', 'Voccio', 'Critasirus'],
  sarmatians: ['Zanticus', 'Banadaspus', 'Inismeus'],
  goths: ['Argaithus', 'Guntheric', 'Respa'],
  pergamon: ['Athenaeus', 'Menogenes', 'Craterus'],
  seleucids: ['Menippus', 'Hegesianax', 'Apollophanes'],
  // Ammonius, the envoy of Ptolemy XII in Rome (Cicero, Letters to Friends 1.1)
  ptolemies: [['Ammonius', -57, -55], 'Dioscurides', 'Sosibius'],
  // Archelaus, Mithridates' general, who made the peace with Sulla and became his friend (Plutarch, Sulla 22–23)
  pontus: [['Archelaus', -86, -84], 'Dorylaus', 'Menophanes', 'Neoptolemus'],
  bithynia: ['Ziaelas', 'Boteiras', 'Dydalsus'],
  // Eposognatus, the one Galatian chief who kept faith with Eumenes and Rome in 189 BC (Livy 38.18)
  galatians: [['Eposognatus', -190, -186], 'Ortiagon', 'Brogitarus'],
  cappadocia: ['Ariaramnes', 'Mithrobuzanes', 'Gordius'],
  commagene: ['Mithradates', 'Samos', 'Epiphanes'],
  armenia: ['Megabates', 'Bagadates', 'Mithrobarzanes'],
  caucasus: ['Cosis', 'Pharasmanes', 'Artaces'],
  bosporus: ['Satyrus', 'Leucon', 'Aspurgus'],
  // Eupolemus, the envoy Judas Maccabaeus sent to Rome in 161 BC (1 Maccabees 8.17)
  judaea: [['Eupolemus', -162, -158], 'Numenius', 'Antipater'],
  nabataeans: ['Syllaeus', 'Malichus', 'Obodas'],
  arabia_felix: ['Charibael', 'Ilasaros', 'Shamir'],
  kush: ['Akinidad', 'Arkamani', 'Teriteqas'],
  cretans: ['Lasthenes', 'Panares', 'Polyclitus'],
  palmyra: ['Zabdas', 'Worod', 'Malku'],
  persia: ['Papak', 'Narseh', 'Abursam'],
  india: ['Abisares', 'Sophytes', 'Phegeus'],
  parthia: ['Monaeses', 'Silaces', 'Sinnaces', 'Abdagaeses'],
};
/** Where a noble lives when it is not his court's capital, which may be another people's town: the Gauls' seat in this
 *  game is the Arvernian Gergovia, but the Aedui lived at Bibracte (Caesar, Gallic War 1.23) and the Senones at
 *  Agedincum (6.44); the Iberians of the Caucasus ruled from Harmozica, but the Albanians from Cabalaca (Pliny, Natural
 *  History 6.29); Ancyra was the Tectosages' town and Pessinus the Tolistobogii's (Strabo 12.5.2–3). */
const HOST_TOWNS: Record<string, Record<string, string>> = {
  gauls: { Eporedorix: 'Bibracte', Cotus: 'Bibracte', Moritasgus: 'Agedincum' },
  caucasus: { Cosis: 'Cabalaca' },
  // Eposognatus and Ortiagon, chiefs of the Tolistobogii (Livy 38.18–19); Brogitarus, whom Clodius' law made priest of
  // the Great Mother at Pessinus (Cicero, On the Responses of the Haruspices 28)
  galatians: { Eposognatus: 'Pessinus', Ortiagon: 'Pessinus', Brogitarus: 'Pessinus' },
};
/** The town a noble of this court writes from: his own people's, else the court's capital. */
export const hostTown = (id: string, name?: string): string => (name && HOST_TOWNS[id]?.[name]) || POWER_DEFS[id]?.capital.name || 'his country';
/** A name as a ruler's list and a noble's might spell it, for telling one man from another: no regnal number, no
 *  "of the Breuci", no vowels ("Sames" and "Samos", "Artoces" and "Artaces" are one name). */
const nameKey = (n: string) => n.replace(/ of .*$/, '').replace(/\s+[IVXL]+$/, '').toLowerCase().replace(/[^a-z]|[aeiouy]/g, '');
/** The men who reign over the power this year, by the dated list and by the game's own succession. */
const reigning = (s: GameState, id: string): Set<string> => {
  const d = POWER_DEFS[id];
  return new Set([rulerNow(s, id), d ? rulerIn(d, s.year)?.name : undefined].filter((n): n is string => !!n).map(nameKey));
};
/** Names by region for a court with no list of its own: Celtic in the north, Greek (the court tongue of the East)
 *  in the east, Punic in Africa and the west. */
const REGION_NAMES: Record<'north' | 'east' | 'south', string[]> = {
  north: ['Cotuatus', 'Segovax', 'Boduognatus'],
  east: ['Apollonius', 'Dionysius', 'Menippus'],
  south: ['Hanno', 'Bomilcar', 'Mago'],
};
const regionOf = (d: PowerDef | undefined): 'north' | 'east' | 'south' => (!d ? 'east' : d.capital.lat >= 43 ? 'north' : d.capital.lon >= 20 ? 'east' : 'south');
/** The names a noble of this court could bear this year: a man history knows, in his years, before any other; never
 *  the name of the man who reigns over them now. */
export function hostNames(s: GameState, id: string): string[] {
  const king = reigning(s, id);
  const free = (n: string) => !king.has(nameKey(n));
  const list = HOSPITES[id] ?? REGION_NAMES[regionOf(POWER_DEFS[id])];
  const known = list.filter((h): h is [string, number, number] => typeof h !== 'string' && s.year >= h[1] && s.year <= h[2]).map((h) => h[0]).filter(free);
  if (known.length) return known;
  const plain = list.filter((h): h is string => typeof h === 'string' && free(h));
  return plain.length ? plain : REGION_NAMES[regionOf(POWER_DEFS[id])].filter(free);
}
/** Every guest-friend list, for the tests: the court's id and its nobles as [name, from, to] (a plain name: the whole age). */
export const HOST_LISTS: Record<string, [string, number, number][]> = Object.fromEntries(Object.entries(HOSPITES).map(([id, l]) => [id, l.map((h) => (typeof h === 'string' ? [h, -9999, 9999] : h))]));
