// The nobles of each court beyond the frontier who could be a Roman's guest-friend, and the towns they write from
// (moved here from engine/abroad.ts so that engine/tieAbroad.ts can name an inherited guest-friend at the start of a
// game without loading the scenes). Pure: no events, no dice.
import type { GameState } from './types';
import { POWER_DEFS, rulerIn, seatIn, type PowerDef } from '../data/powers';
import { rulerNow } from './foreignState';

// Names for a noble of each court: [name, first year, last year] marks a man history knows, offered only in his own
// years; plain names are names of that people, for any year. A court not listed borrows its region's names. A noble is
// never the man who reigns over his people that year (hostNames), and a man history makes their ruler in his own years
// is not listed at all: Diviciacus the Aeduan, Cicero's guest, is the Gauls' chief of 61–57 BC (data/powersWest.ts).
type Host = string | [name: string, from: number, to: number];
const HOSPITES: Record<string, Host[]> = {
  carthage: ['Hanno', 'Bomilcar', 'Himilco', 'Gisgo', 'Bostar'],
  // Masgaba, Masinissa's son, came to Rome as his father's envoy in 168 BC (Livy 45.13); Nabdalsa was a Numidian
  // noble of great wealth and much loved by his people (Sallust, Jugurtha 70). The plain names are Numidians who never
  // reigned: Naravas, the young noble who rode over to Hamilcar with two thousand horse (Polybius 1.78), and Bomilcar,
  // Jugurtha's confidant (Sallust, Jugurtha 35). Not Gulussa or Mastanabal, who shared the kingdom with Micipsa from
  // 148 BC (Sallust, Jugurtha 5.6), nor Massiva, murdered in Rome in 110 BC (35)
  numidia: [['Masgaba', -172, -150], ['Nabdalsa', -112, -106], 'Naravas', 'Bomilcar'],
  // Eporedorix and Cotus, Aedui of Caesar's war (Caesar, Gallic War 7.32–33, 7.38–40), and Moritasgus, king of the
  // Senones when Caesar came (5.54), only in their own years; for any year, Segomarus, a citizen of Nemausus who gave
  // a sacred grove to Belesama, and Cassitalus son of Versicnos, who made a vow at Nemausus (two Gallo-Greek
  // dedications, of Vaison and Nîmes)
  gauls: [['Eporedorix', -58, -51], ['Cotus', -53, -51], ['Moritasgus', -60, -55], 'Segomarus', 'Cassitalus'],
  // Segestes, the Cheruscan noble who warned Varus and was rescued by Germanicus (Tacitus, Annals 1.55–58)
  germans: [['Segestes', 1, 15], 'Segimer', 'Catumerus', 'Mallovendus'],
  // Allucius, the Celtiberian prince whose bride Scipio gave back untouched, and who brought him horsemen (Livy 26.50)
  iberians: [['Allucius', -210, -205], 'Corbis', 'Orsua', 'Moericus'],
  // Dabar, of Masinissa's blood, dear to King Bocchus and a friend to the Romans (Sallust, Jugurtha 108)
  mauri: [['Dabar', -107, -104], 'Massugrada', 'Volux', 'Mastanesosus'],
  macedon: ['Philotas', 'Pantauchus', 'Nicanor', 'Hippias'],
  // not Bato, who led the Pannonian rising and ruled the Breuci (Dio 55.29); Dazas is the commonest name on Illyrian stones
  illyrians: ['Epicadus', 'Dazas', 'Plator'],
  thracians: ['Seuthes', 'Teres', 'Bithys'],
  // not Comosicus, king and high priest after Deceneus (Jordanes, Getica 73); Bicilis was Decebalus' confidant (Dio 68.14.4)
  dacians: ['Vezinas', 'Diegis', 'Bicilis'],
  // Mandubracius of the Trinovantes, who came to Caesar in Gaul for protection (Caesar, Gallic War 5.20)
  britons: [['Mandubracius', -54, -50], 'Adminius', 'Dubnovellaunus'],
  // Lossio Veda, "grandson of Vepogenus, a Caledonian", who set up a dedication at Colchester (RIB 191); not Calgacus,
  // who led them at Mons Graupius (Tacitus, Agricola 29). Argentocoxus, whose wife traded words with Julia Domna about
  // AD 210 (Cassius Dio 77.16.5), only in his own years (R458)
  caledonians: [['Argentocoxus', 200, 215], 'Vepogenus', 'Lossio'],
  // Cincibilus, the Gallic king beyond the Alps whose brother brought the Senate his complaint against the consul Cassius
  // in 170 BC and took home its gifts, two gold torques and horses with their trappings (Livy 43.5), in his own years;
  // for any year, Adnamatus, Iantumarus and Atpomarus, common names on the stones of Noricum. Not Voccio, who was king
  // of Noricum in Caesar's day (Gallic War 1.53), nor Critasirus, king of the Boii (Strabo 7.3.11)
  celts: [['Cincibilus', -175, -165], 'Adnamatus', 'Iantumarus', 'Atpomarus'],
  // not Zanticus or Banadaspus, kings of the Iazyges (Dio 72.16): Sarmatian names from the stones of Tanais
  sarmatians: ['Ardarus', 'Phurtas', 'Sandarzius'],
  goths: ['Argaithus', 'Guntheric', 'Respa'],
  pergamon: ['Athenaeus', 'Menogenes', 'Craterus'],
  seleucids: ['Menippus', 'Hegesianax', 'Apollophanes'],
  // Ammonius, the envoy of Ptolemy XII in Rome (Cicero, Letters to Friends 1.1); Sosibius, Ptolemy IV's minister, only in
  // his own years (Polybius 15.25); Apollonius, Lysimachus and Theon are names of the Alexandrian papyri (R458: two names
  // served six centuries)
  ptolemies: [['Ammonius', -57, -55], ['Sosibius', -225, -200], 'Dioscurides', 'Apollonius', 'Lysimachus', 'Theon'],
  // Dorylaus and Neoptolemus, Mithridates' generals (Strabo 10.4.10; Appian, Mithridatic Wars 17), Diophantus, his
  // general in the Crimea (the Chersonesus decree, IOSPE I² 352); not Archelaus, whose name his grandson bore as king of
  // Cappadocia
  pontus: ['Dorylaus', 'Menophanes', 'Neoptolemus', 'Diophantus'],
  bithynia: ['Ziaelas', 'Boteiras', 'Dydalsus'],
  // Eposognatus, the one Galatian chief who kept faith with Eumenes and Rome in 189 BC (Livy 38.18); Ortiagon, the
  // Tolistobogian chief of the 180s whose wife Chiomara Polybius met at Sardis (Polybius 21.38, 22.21); Brogitarus of the
  // Trocmi, Deiotarus' son-in-law, whom Clodius' law of 58 BC made priest at Pessinus (Cicero, On the Responses of the
  // Haruspices 28–29); Blesamius, Deiotarus' envoy at Rome in 45 BC (Cicero, For King Deiotarus 38); Ateporix and Sinorix
  // are Galatian names of the stones and of Plutarch's Camma (Plutarch, Virtues of Women 20)
  galatians: [['Eposognatus', -190, -186], ['Ortiagon', -190, -170], ['Brogitarus', -70, -47], ['Blesamius', -60, -40], 'Ateporix', 'Sinorix'],
  // Gordius, the Cappadocian who served Mithridates against the kings Rome set up (Justin 38.1–3; Plutarch, Sulla 5), only
  // in his own years (R458); Datames and Arsames, Cappadocian names of the old satraps
  cappadocia: ['Ariaramnes', 'Mithrobuzanes', ['Gordius', -105, -63], 'Datames', 'Arsames'],
  commagene: ['Mithradates', 'Samos', 'Epiphanes'],
  armenia: ['Megabates', 'Bagadates', 'Mithrobarzanes'],
  // Cosis, brother of the Albanian king Oroeses (Plutarch, Pompey 35), and Olthaces, a Colchian chief Pompey led in his
  // triumph (Appian, Mithridatic Wars 117); not Pharasmanes or Artoces, kings of Iberia
  caucasus: ['Cosis', 'Olthaces'],
  // Satyrus, Leucon and Aspurgus were kings of the Bosporus: its nobles here bear the names on the grave-stones of
  // Panticapaeum (Corpus Inscriptionum Regni Bosporani) instead
  bosporus: ['Stratonicus', 'Heracleides', 'Sosipater', 'Theagenes', 'Menestratus', 'Tryphon'],
  // Eupolemus, the envoy Judas Maccabaeus sent to Rome in 161 BC (1 Maccabees 8.17)
  judaea: [['Eupolemus', -162, -158], 'Numenius', 'Antipater'],
  // Syllaeus, King Obodas' minister (Strabo 16.4.23), and Taimu and Wa'ilu, the commonest names in Nabataean inscriptions;
  // not Malichus or Obodas, who were kings
  nabataeans: ['Syllaeus', 'Taimus', 'Wailus'],
  arabia_felix: ['Charibael', 'Ilasaros', 'Shamir'],
  kush: ['Akinidad', 'Arkamani', 'Teriteqas'],
  // Cydas of Gortyn, who led the Cretans with Flamininus (Livy 33.3); not Lasthenes or Panares, who led Crete against
  // Metellus (Dio 36.19)
  cretans: ['Cydas', 'Antiphatas', 'Polyclitus'],
  palmyra: ['Zabdas', 'Worod', 'Malku'],
  // Apharban, Narseh's envoy who begged Galerius for the king's wives and children (Peter the Patrician, fr. 13); Abursam,
  // Ardashir's general (Tabari), and Nohodares and Tamsapor, Shapur II's marshals (Ammianus 14.3.1, 16.9.3); not Papak or
  // Narseh, who were kings
  persia: [['Apharban', 297, 310], 'Abursam', 'Nohodares', 'Tamsapor'],
  // Abisares, Sophytes and Phegeus were Indian kings of Alexander's day (Arrian, Anabasis 5.8; Diodorus 17.93): a
  // merchant of the pepper coast bears a merchant's name instead, Sophon the Indian, who cut his name on the desert road
  // to Coptos (the Paneion of El-Kanais), and Kanan and Catan, Tamil names on jars at Myos Hormos and Berenike
  india: ['Sophon', 'Kanan', 'Catan'],
  parthia: ['Monaeses', 'Silaces', 'Sinnaces', 'Abdagaeses'],
};
/** Where a noble lives when it is not his court's capital, which may be another people's town: the Gauls' seat in this
 *  game is the Arvernian Gergovia, but the Aedui lived at Bibracte (Caesar, Gallic War 1.23) and the Senones at
 *  Agedincum (6.44); the Iberians of the Caucasus ruled from Harmozica, but the Albanians from Cabalaca (Pliny, Natural
 *  History 6.29); Ancyra was the Tectosages' town and Pessinus the Tolistobogii's (Strabo 12.5.2–3). */
const HOST_TOWNS: Record<string, Record<string, string>> = {
  gauls: { Eporedorix: 'Bibracte', Cotus: 'Bibracte', Moritasgus: 'Agedincum' },
  caucasus: { Cosis: 'Cabalaca', Olthaces: 'Phasis' },
  // Eposognatus and Ortiagon, chiefs of the Tolistobogii (Livy 38.18–19); Brogitarus, whom Clodius' law made priest of
  // the Great Mother at Pessinus (Cicero, On the Responses of the Haruspices 28)
  galatians: { Eposognatus: 'Pessinus', Ortiagon: 'Pessinus', Brogitarus: 'Pessinus', Blesamius: 'Ancyra' },
};
/** The town a noble of this court writes from: his own people's, else the court's seat in the year given (data/powers.ts
 *  seatIn: Hecatompylos before 141 BC, not Ctesiphon), else its capital. */
export const hostTown = (id: string, name?: string, year?: number): string => {
  const d = POWER_DEFS[id];
  return (name && HOST_TOWNS[id]?.[name]) || (d && (year === undefined ? d.capital : seatIn(d, year)).name) || 'his country';
};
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
