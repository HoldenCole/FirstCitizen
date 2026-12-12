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
  consular: boolean; // traditionally a consular (greater) command
  /** a theatre of war, not a governed province: it appears only while a war is fought there (Italy) */
  theatre?: boolean;
  /** map position (approximate centre) */
  lon: number;
  lat: number;
}

export const ROME_LONLAT: [number, number] = [12.5, 41.9];

export const PROVINCES: Record<string, ProvinceDef> = {
  sicilia: { id: 'sicilia', name: 'Sicilia', wealth: 9000, warRisk: 0.04, enemies: ['Rebel slaves'], from: -241, consular: false, lon: 14.2, lat: 37.5 },
  sardinia: { id: 'sardinia', name: 'Sardinia et Corsica', wealth: 4000, warRisk: 0.06, enemies: ['Sardinian hill tribes'], from: -238, consular: false, lon: 9.0, lat: 40.4 },
  hispania_citerior: { id: 'hispania_citerior', name: 'Hispania Citerior', wealth: 8000, warRisk: 0.22, enemies: ['the Celtiberians', 'the Vaccaei'], from: -197, consular: true, lon: -0.5, lat: 40.8 },
  hispania_ulterior: { id: 'hispania_ulterior', name: 'Hispania Ulterior', wealth: 9000, warRisk: 0.2, enemies: ['the Lusitanians'], from: -197, consular: false, lon: -5.6, lat: 37.6 },
  gallia_cisalpina: { id: 'gallia_cisalpina', name: 'Gallia Cisalpina', wealth: 7000, warRisk: 0.08, enemies: ['the Ligurians', 'Alpine tribes'], from: -200, consular: true, lon: 10.2, lat: 45.2 },
  macedonia: { id: 'macedonia', name: 'Macedonia', wealth: 11000, warRisk: 0.18, enemies: ['the Scordisci', 'the Thracians', 'the Dardani'], from: -146, consular: true, lon: 22.5, lat: 40.9 },
  africa: { id: 'africa', name: 'Africa', wealth: 10000, warRisk: 0.08, enemies: ['Numidian raiders', 'the Gaetuli'], from: -146, consular: false, lon: 9.7, lat: 35.8 },
  asia: { id: 'asia', name: 'Asia', wealth: 18000, warRisk: 0.1, enemies: ['Pontic armies', 'Aristonicus’ rebels'], from: -129, consular: true, lon: 28.4, lat: 38.6 },
  gallia_transalpina: { id: 'gallia_transalpina', name: 'Gallia Transalpina', wealth: 8000, warRisk: 0.2, enemies: ['the Arverni', 'the Allobroges', 'the Cimbri'], from: -121, consular: true, lon: 4.6, lat: 43.9 },
  italia: { id: 'italia', name: 'Italia', wealth: 6000, warRisk: 0, enemies: [], from: -500, consular: true, theatre: true, lon: 15.2, lat: 41.2 },
  syria: { id: 'syria', name: 'Syria', wealth: 16000, warRisk: 0.12, enemies: ['Parthian raiders', 'Arab sheikhs', 'Ituraean brigands'], from: -64, consular: true, lon: 37.2, lat: 35.2 },
  aegyptus: { id: 'aegyptus', name: 'Aegyptus', wealth: 22000, warRisk: 0.04, enemies: ['Alexandrian rioters', 'the Blemmyes'], from: -30, consular: false, lon: 30.8, lat: 30.2 },
  pannonia: { id: 'pannonia', name: 'Pannonia', wealth: 6000, warRisk: 0.15, enemies: ['the Marcomanni', 'the Iazyges', 'the Quadi'], from: 9, consular: true, lon: 18.2, lat: 46.4 },
  britannia: { id: 'britannia', name: 'Britannia', wealth: 7000, warRisk: 0.18, enemies: ['the Brigantes', 'the Caledonians', 'the Silures'], from: 43, consular: true, lon: -2.2, lat: 49.4 },
  dacia: { id: 'dacia', name: 'Dacia', wealth: 9000, warRisk: 0.14, enemies: ['the free Dacians', 'the Roxolani', 'the Costoboci'], from: 106, consular: true, lon: 24.2, lat: 45.9 },
  cilicia: { id: 'cilicia', name: 'Cilicia', wealth: 9000, warRisk: 0.25, enemies: ['Cilician pirates', 'Isaurian brigands'], from: -102, consular: false, lon: 34.6, lat: 37.0 },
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
}

export const PROPERTY_TYPES: Record<string, PropertyType> = {
  farm: { id: 'farm', name: 'Farmstead', desc: 'A modest farm in Latium worked by tenants. Steady and safe.', cost: 15_000, income: 170, variance: 0.3, upkeep: 20, risk: 0.003, dignitas: 1 },
  insula: { id: 'insula', name: 'Insula', desc: 'A tenement block in the Subura. Good rents — and a fire risk.', cost: 30_000, income: 420, variance: 0.15, upkeep: 60, risk: 0.012, dignitas: 0 },
  workshop: { id: 'workshop', name: 'Workshop', desc: 'Potters and fullers run by a shrewd freedman.', cost: 22_000, income: 290, variance: 0.4, upkeep: 30, risk: 0.005, dignitas: 0 },
  vineyard: { id: 'vineyard', name: 'Vineyard', desc: 'Campanian vines. Lucrative in a good year, ruinous in a bad one.', cost: 50_000, income: 700, variance: 0.7, upkeep: 90, risk: 0.006, dignitas: 2 },
  ship: { id: 'ship', name: 'Trading Venture', desc: 'Shares in a merchant ship. Senators are forbidden such trade — officially.', cost: 40_000, income: 650, variance: 1.0, upkeep: 40, risk: 0.02, dignitas: -1 },
  villa: { id: 'villa', name: 'Seaside Villa', desc: 'A luxurious retreat on the Bay of Naples. Costly; restful; impressive.', cost: 120_000, income: 0, variance: 0, upkeep: 250, risk: 0.002, dignitas: 8, max: 2 },
  domus: { id: 'domus', name: 'Domus on the Palatine', desc: 'A grand townhouse near the Forum, full of ancestor masks. Receive clients in style.', cost: 250_000, income: 0, variance: 0, upkeep: 400, risk: 0.003, dignitas: 15, max: 1 },
  latifundium: { id: 'latifundium', name: 'Latifundium', desc: 'A vast slave-worked estate in the south. Enormous profits; restless slaves.', cost: 180_000, income: 2400, variance: 0.35, upkeep: 300, risk: 0.008, dignitas: 4, requiresRank: 1 },
  mine: { id: 'mine', name: 'Mining Contract', desc: 'A share in the Spanish silver mines, through a company of publicani.', cost: 300_000, income: 4200, variance: 0.5, upkeep: 400, risk: 0.01, dignitas: 2, requiresRank: 1 },
};

export const MONTHS = ['Ianuarius', 'Februarius', 'Martius', 'Aprilis', 'Maius', 'Iunius', 'Quintilis', 'Sextilis', 'September', 'October', 'November', 'December'];
export const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const START_YEAR = -140;
