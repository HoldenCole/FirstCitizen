export interface ProvinceDef {
  id: string;
  name: string;
  /** monthly plunder potential for a governor, denarii */
  wealth: number;
  /** base chance per year of war breaking out */
  warRisk: number;
  enemies: string[];
  /** year this province becomes Roman (BC negative) */
  from: number;
  /** last year it is Roman, if it was given up (Dacia, c. AD 271) */
  to?: number;
  consular: boolean; // traditionally a consular (greater) command
  /** a theatre of war, not a governed province: it appears only while a war is fought there (Italy) */
  theatre?: boolean;
  /** map position (approximate centre) */
  lon: number;
  lat: number;
}

/** The years an enemy could rise, [first, last] inclusive (BC negative). */
type Span = [number, number];
/** When each enemy was a danger to Rome (BC negative): one span of years, or several where the sources give only those;
 *  enemies not listed are timeless. */
const ENEMY_YEARS: Record<string, Span | Span[]> = {
  'Rebel slaves': [-140, -70], 'Sicilian brigands': [-70, 400],
  'the Celtiberians': [-200, -133], 'the Vaccaei': [-180, -133], 'Sertorius\' rebels': [-82, -72], 'the Cantabri': [-30, -19], 'the Astures': [-30, -19],
  'the Lusitanians': [-200, -60], 'Moorish raiders': [170, 400], 'Frankish sea-raiders': [260, 400],
  'the Ligurians': [-240, -14], 'Alpine tribes': [-150, -14], 'the Alamanni': [213, 400], 'the Iuthungi': [259, 400],
  'the Scordisci': [-140, -15], 'the Dardani': [-150, -28], 'the Costoboci': [150, 200], 'the Goths': [238, 400], 'the Carpi': [238, 320],
  // the Thracian kings' risings, the last in AD 26 (Tacitus, Annals 4.46–51), until Thrace became a province in AD 46; the
  // Dacians from Burebista's raids (Strabo 7.3.11) to Trajan's conquest (Dio 68.14); the Bastarnae from their defeat of
  // Antonius Hybrida at Histria, 62 BC (Dio 38.10.3; 51.23–24), until Probus settled 100,000 of them in Thrace, AD 280
  // (Historia Augusta, Probus 18.1)
  'the Thracians': [-200, 46], 'the Dacians': [-60, 106], 'the Bastarnae': [-62, 280],
  'Numidian raiders': [-150, -46], 'the Moorish tribes': [-40, 400], 'the Quinquegentanei': [253, 300],
  // Mithridates' wars end with his death in 63 BC (Appian, Mithridatic Wars 111); his son Pharnaces' war with Rome is its
  // own, 48–47 BC, ended at Zela (Alexandrian War 34–41, 65–77; Suetonius, Julius 35)
  'Pontic armies': [-89, -63], 'King Pharnaces’ armies': [-48, -47], 'Aristonicus’ rebels': [-133, -129], 'Cilician pirates': [-140, -67], 'Gothic sea-raiders': [255, 275], 'Isaurian brigands': [-80, 400],
  'the Arverni': [-125, -52], 'the Allobroges': [-125, -61], 'the Cimbri': [-113, -101], 'the Germans across the Rhine': [-58, 212], 'the Franks': [250, 400], 'the Bagaudae': [283, 400],
  // the Parthians came into Syria only in the years the sources give (R465): after Carrhae, when Cassius held Antioch and
  // Pacorus and Osaces crossed the Euphrates while Bibulus sat behind its walls (52–50 BC: Dio 40.28–30; Cicero, Letters
  // to Atticus 5.18–21); to help Caecilius Bassus besieged in Apamea (45 BC: Dio 47.27.5; Cicero, Letters to Atticus
  // 14.9.3); with Pacorus and Quintus Labienus, until Ventidius beat them at the Cilician Gates, on Mount Amanus and at
  // Gindarus (41–38 BC: Dio 48.24–27, 48.39–41, 49.19–20; Plutarch, Antony 33–34); and in the Parthian wars of the
  // Empire fought from Syria: Trajan's (AD 114–117: Dio 68.17–33), Vologaeses IV's invasion under Marcus and Verus, when
  // the governor of Syria was put to flight (161–166: Historia Augusta, Marcus 8.6; Dio 71.2), Severus' second war
  // (197–198: Dio 76.9–12) and Caracalla's, ended at Nisibis under Macrinus (216–217: Dio 79.1, 79.26–27). Crassus' war
  // is its own (data/histwars.ts carrhae).
  'Parthian raiders': [[-52, -50], [-45, -45], [-41, -38], [114, 117], [161, 166], [197, 198], [216, 217]], 'Ituraean brigands': [-100, -20], 'Jewish rebels': [66, 136], 'the Persians': [226, 400], 'the Palmyrenes': [270, 273], 'Saracen raiders': [280, 400],
  'the Blemmyes': [180, 400], 'the Bucoli': [170, 175],
  'the Marcomanni': [6, 300], 'the Iazyges': [50, 300], 'the Quadi': [20, 400], 'the Sarmatians': [100, 400], 'the Vandals': [170, 300],
  'the Brigantes': [43, 160], 'the Caledonians': [79, 300], 'the Silures': [43, 80], 'the Iceni': [47, 61], 'the Picts': [297, 400], 'Saxon pirates': [280, 400],
  'the free Dacians': [106, 271], 'the Roxolani': [60, 300],
};
/** An enemy's spans of years, one or several. */
const spansOf = (r: Span | Span[]): Span[] => (typeof r[0] === 'number' ? [r as Span] : (r as Span[]));
/** The enemies a province can face in a given year (none: it is at peace). */
export const enemiesFor = (p: ProvinceDef, year: number): string[] => p.enemies.filter((e) => { const r = ENEMY_YEARS[e]; return !r || spansOf(r).some(([a, b]) => year >= a && year <= b); });
/** Is the province Roman in this year? */
export const isRomanIn = (p: ProvinceDef, year: number): boolean => p.from <= year && (p.to === undefined || year <= p.to);

export const ROME_LONLAT: [number, number] = [12.5, 41.9];

export const PROVINCES: Record<string, ProvinceDef> = {
  sicilia: { id: 'sicilia', name: 'Sicilia', wealth: 9000, warRisk: 0.04, enemies: ['Rebel slaves', 'Sicilian brigands'], from: -241, consular: false, lon: 14.2, lat: 37.5 },
  sardinia: { id: 'sardinia', name: 'Sardinia et Corsica', wealth: 4000, warRisk: 0.06, enemies: ['Sardinian hill tribes'], from: -238, consular: false, lon: 9.0, lat: 40.4 },
  hispania_citerior: { id: 'hispania_citerior', name: 'Hispania Citerior', wealth: 8000, warRisk: 0.22, enemies: ['the Celtiberians', 'the Vaccaei', 'the Cantabri', 'the Astures', 'Moorish raiders', 'Frankish sea-raiders'], from: -197, consular: true, lon: -0.5, lat: 40.8 },
  hispania_ulterior: { id: 'hispania_ulterior', name: 'Hispania Ulterior', wealth: 9000, warRisk: 0.2, enemies: ['the Lusitanians', 'Moorish raiders'], from: -197, consular: false, lon: -5.6, lat: 37.6 },
  gallia_cisalpina: { id: 'gallia_cisalpina', name: 'Gallia Cisalpina', wealth: 7000, warRisk: 0.08, enemies: ['the Ligurians', 'Alpine tribes', 'the Alamanni', 'the Iuthungi'], from: -200, consular: true, lon: 10.2, lat: 45.2 },
  // From AD 6 Moesia stands between Macedonia and the Danube, and the Danube's peoples are Moesia's enemies (below).
  // Macedonia keeps the raids that reached it past Moesia: the Costoboci, who came as far as Elatea in AD 170
  // (Pausanias 10.34.5), and the Goths and Heruli who came by sea to Thessalonica and Athens in 267–268 (Zosimus 1.43;
  // Historia Augusta, Gallienus 13.8), the 'Gothic sea-raiders' of Asia's list.
  macedonia: { id: 'macedonia', name: 'Macedonia', wealth: 11000, warRisk: 0.18, enemies: ['the Scordisci', 'the Thracians', 'the Dardani', 'the Costoboci', 'Gothic sea-raiders'], from: -146, consular: true, lon: 22.5, lat: 40.9 },
  africa: { id: 'africa', name: 'Africa', wealth: 10000, warRisk: 0.08, enemies: ['Numidian raiders', 'the Gaetuli', 'the Moorish tribes', 'the Quinquegentanei'], from: -146, consular: false, lon: 9.7, lat: 35.8 },
  asia: { id: 'asia', name: 'Asia', wealth: 18000, warRisk: 0.1, enemies: ['Pontic armies', 'King Pharnaces’ armies', 'Aristonicus’ rebels', 'Cilician pirates', 'Gothic sea-raiders', 'Isaurian brigands'], from: -129, consular: true, lon: 28.4, lat: 38.6 },
  gallia_transalpina: { id: 'gallia_transalpina', name: 'Gallia Transalpina', wealth: 8000, warRisk: 0.2, enemies: ['the Arverni', 'the Allobroges', 'the Cimbri', 'the Germans across the Rhine', 'the Franks', 'the Alamanni', 'the Bagaudae'], from: -121, consular: true, lon: 4.6, lat: 43.9 },
  italia: { id: 'italia', name: 'Italia', wealth: 6000, warRisk: 0, enemies: [], from: -500, consular: true, theatre: true, lon: 15.2, lat: 41.2 },
  syria: { id: 'syria', name: 'Syria', wealth: 16000, warRisk: 0.12, enemies: ['Parthian raiders', 'Arab sheikhs', 'Ituraean brigands', 'Jewish rebels', 'the Persians', 'the Palmyrenes', 'Saracen raiders'], from: -64, consular: true, lon: 37.2, lat: 35.2 },
  aegyptus: { id: 'aegyptus', name: 'Aegyptus', wealth: 22000, warRisk: 0.04, enemies: ['Alexandrian rioters', 'the Blemmyes', 'the Bucoli'], from: -30, consular: false, lon: 30.8, lat: 30.2 },
  pannonia: { id: 'pannonia', name: 'Pannonia', wealth: 6000, warRisk: 0.15, enemies: ['the Marcomanni', 'the Iazyges', 'the Quadi', 'the Sarmatians', 'the Vandals'], from: 9, consular: true, lon: 18.2, lat: 46.4 },
  britannia: { id: 'britannia', name: 'Britannia', wealth: 7000, warRisk: 0.18, enemies: ['the Brigantes', 'the Caledonians', 'the Silures', 'the Iceni', 'the Picts', 'Saxon pirates'], from: 43, consular: true, lon: -2.2, lat: 49.4 },
  dacia: { id: 'dacia', name: 'Dacia', wealth: 9000, warRisk: 0.14, enemies: ['the free Dacians', 'the Roxolani', 'the Costoboci'], from: 106, to: 271, consular: true, lon: 24.2, lat: 45.9 },
  cilicia: { id: 'cilicia', name: 'Cilicia', wealth: 9000, warRisk: 0.25, enemies: ['Cilician pirates', 'Isaurian brigands', 'the Persians'], from: -102, consular: false, lon: 34.6, lat: 37.0 },
  // Moesia, the lower Danube from the Drina to the Black Sea, a command of its own from AD 6, when A. Caecina Severus
  // governed it (Dio 55.29.3); the emperor's province, under a consular legate with two legions (Tacitus, Annals 4.5).
  // From AD 15 to 44 its legate, Poppaeus Sabinus and then Memmius Regulus, held Macedonia and Achaea besides (Tacitus,
  // Annals 1.80, 5.10, 6.39; Dio 60.24.1): the Danube command never lapsed, so the game keeps it whole, and those years
  // show in Macedonia's lot instead (engine/military.ts publicProvince). Domitian split it into Upper and Lower Moesia
  // in AD 86; the game keeps one command for the whole river, as it keeps one Pannonia. Its enemies are the peoples
  // across the river in each age: the Thracian kings behind it until AD 46, the Dacians and Bastarnae, the Roxolani and
  // Iazyges (Tacitus, Histories 1.79; Historia Augusta, Hadrian 6.6–8), the Costoboci, the Carpi and the Goths
  // (Zosimus 1.20–24; Jordanes, Getica 101–103).
  moesia: { id: 'moesia', name: 'Moesia', wealth: 6000, warRisk: 0.15, enemies: ['the Thracians', 'the Dacians', 'the Bastarnae', 'the Roxolani', 'the Iazyges', 'the Sarmatians', 'the Costoboci', 'the Carpi', 'the Goths'], from: 6, consular: true, lon: 24.5, lat: 43.6 },
};

export interface PropertyType {
  id: string;
  name: string;
  desc: string;
  cost: number;
  income: number; // average monthly
  variance: number; // fraction of income that is random
  upkeep: number;
  /** risk of a disaster per month */
  risk: number;
  dignitas: number; // prestige from owning
  requiresRank?: number;
  max?: number;
  /** the market price its income follows (data/trades.ts); `inverse`: it buys that commodity, so dear is bad */
  commodity?: 'grain' | 'wine' | 'oil';
  inverse?: boolean;
  /** land a gentleman farmer improves (CALLINGS.agricola) */
  rural?: boolean;
  /** a senator is not supposed to own it (a ship, a gladiator school): dignitas falls a little each year */
  sordid?: boolean;
}

export const PROPERTY_TYPES: Record<string, PropertyType> = {
  farm: { id: 'farm', name: 'Farmstead', desc: 'A modest farm in Latium worked by tenants. Steady and safe.', cost: 15_000, income: 170, variance: 0.3, upkeep: 20, risk: 0.003, dignitas: 1, commodity: 'grain', rural: true },
  bakery: { id: 'bakery', name: 'Bakery', desc: 'Millstones turned by donkeys, ovens going before dawn. Bread sells whatever it costs, so cheap grain is your profit.', cost: 18_000, income: 230, variance: 0.25, upkeep: 30, risk: 0.006, dignitas: 0, commodity: 'grain', inverse: true },
  insula: { id: 'insula', name: 'Insula', desc: 'A tenement block in the Subura. Good rents — and a fire risk.', cost: 30_000, income: 420, variance: 0.15, upkeep: 60, risk: 0.012, dignitas: 0 },
  workshop: { id: 'workshop', name: 'Workshop', desc: 'Potters and fullers run by a shrewd freedman.', cost: 22_000, income: 290, variance: 0.4, upkeep: 30, risk: 0.005, dignitas: 0 },
  olive: { id: 'olive', name: 'Olive Grove', desc: 'Old trees in Sabine country. Oil for lamps, kitchens and the baths; the trees outlive you.', cost: 35_000, income: 430, variance: 0.35, upkeep: 50, risk: 0.003, dignitas: 2, commodity: 'oil', rural: true },
  vineyard: { id: 'vineyard', name: 'Vineyard', desc: 'Campanian vines. Lucrative in a good year, ruinous in a bad one.', cost: 50_000, income: 700, variance: 0.7, upkeep: 90, risk: 0.006, dignitas: 2, commodity: 'wine', rural: true },
  ship: { id: 'ship', name: 'Trading Venture', desc: 'Shares in a merchant ship. Senators are forbidden such trade — officially.', cost: 40_000, income: 650, variance: 1.0, upkeep: 40, risk: 0.02, dignitas: -1, sordid: true },
  horrea: { id: 'horrea', name: 'Warehouses', desc: 'Storehouses by the Tiber wharves. Merchants rent the space; you store your own cargoes for nothing.', cost: 70_000, income: 820, variance: 0.2, upkeep: 90, risk: 0.006, dignitas: 0 },
  baths: { id: 'baths', name: 'Bathhouse', desc: 'A neighbourhood bath with a hot room and a cold plunge. A quarter-as a visit, and all of Rome bathes every day.', cost: 60_000, income: 720, variance: 0.2, upkeep: 110, risk: 0.01, dignitas: 1 },
  brickworks: { id: 'brickworks', name: 'Brickworks', desc: 'Clay pits and kilns up the Tiber, stamping your name on every brick. Even senators own these.', cost: 90_000, income: 1050, variance: 0.3, upkeep: 120, risk: 0.004, dignitas: 1 },
  ludus: { id: 'ludus', name: 'Gladiator School', desc: 'Buy, train and hire out fighters for funeral games and shows. Huge profits, and a smell that never leaves you.', cost: 140_000, income: 1900, variance: 0.6, upkeep: 300, risk: 0.012, dignitas: -4, sordid: true, max: 1 },
  villa: { id: 'villa', name: 'Seaside Villa', desc: 'A luxurious retreat on the Bay of Naples. Costly; restful; impressive.', cost: 120_000, income: 0, variance: 0, upkeep: 250, risk: 0.002, dignitas: 8, max: 2 },
  domus: { id: 'domus', name: 'Domus on the Palatine', desc: 'A grand townhouse near the Forum, full of ancestor masks. Receive clients in style.', cost: 250_000, income: 0, variance: 0, upkeep: 400, risk: 0.003, dignitas: 15, max: 1 },
  latifundium: { id: 'latifundium', name: 'Latifundium', desc: 'A vast slave-worked estate in the south. Enormous profits; restless slaves.', cost: 180_000, income: 2400, variance: 0.35, upkeep: 300, risk: 0.008, dignitas: 4, requiresRank: 1, commodity: 'grain', rural: true },
  mine: { id: 'mine', name: 'Mining Contract', desc: 'A share in the Spanish silver mines, through a company of publicani.', cost: 300_000, income: 4200, variance: 0.5, upkeep: 400, risk: 0.01, dignitas: 2, requiresRank: 1 },
};

export const MONTHS = ['Ianuarius', 'Februarius', 'Martius', 'Aprilis', 'Maius', 'Iunius', 'Quintilis', 'Sextilis', 'September', 'October', 'November', 'December'];
/** Quintilis became Iulius in 44 BC, and Sextilis Augustus in 8 BC. */
const MONTHS_IUL = MONTHS.map((m) => (m === 'Quintilis' ? 'Iulius' : m));
const MONTHS_AUG = MONTHS_IUL.map((m) => (m === 'Sextilis' ? 'Augustus' : m));
export const monthsFor = (year: number): string[] => (year >= -8 ? MONTHS_AUG : year >= -44 ? MONTHS_IUL : MONTHS);
export const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const START_YEAR = -140;

/** A province's name as the news of its year would give it: Cisalpine Gaul was joined to Italy in 42 BC, and Augustus'
 *  settlement of 27 BC named Baetica and Tarraconensis; after Caesar's conquest the war news speaks of all Gaul
 *  (consultant review 28). The ids stay as they are. */
const LATER_NAMES: Record<string, [number, string][]> = {
  gallia_cisalpina: [[-42, 'northern Italy']],
  hispania_ulterior: [[-27, 'Baetica']],
  hispania_citerior: [[-27, 'Hispania Tarraconensis']],
  gallia_transalpina: [[-50, 'Gaul']],
};
export function provinceNameIn(id: string, year: number): string {
  const later = (LATER_NAMES[id] ?? []).filter(([from]) => year >= from).pop();
  return later ? later[1] : PROVINCES[id]?.name ?? id;
}
/** The name the map writes on a province in a year, where it differs from the war news: Augustus' settlement of 27 BC
 *  gave Spain Tarraconensis and Baetica and the old province beyond the Alps the name Narbonensis (Pliny, Natural
 *  History 3.6–7, 3.31; Strabo 3.4.20, 4.1.1), and Cisalpine Gaul, part of Italy from 42 BC (Dio 48.12.5), keeps no
 *  name of its own (''). */
const MAP_NAMES: Record<string, [number, string][]> = {
  gallia_cisalpina: [[-42, '']],
  hispania_ulterior: [[-27, 'Baetica']],
  hispania_citerior: [[-27, 'Tarraconensis']],
  gallia_transalpina: [[-27, 'Narbonensis']],
};
export function provinceMapName(id: string, year: number): string {
  const later = (MAP_NAMES[id] ?? []).filter(([from]) => year >= from).pop();
  return later ? later[1] : PROVINCES[id]?.name ?? id;
}

