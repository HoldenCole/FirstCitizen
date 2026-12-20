// Ways to earn a living beyond land: callings (a trade or profession you practise month by month, rising
// through five ranks), ventures (a cargo or contract you finance and wait on), and the market prices both answer to.
// Run by engine/commerce.ts.
import type { StatKey } from '../engine/types';

export type Commodity = 'grain' | 'wine' | 'oil';

export interface CallingDef {
  id: string;
  name: string;
  latin: string;
  desc: string;
  stat: StatKey;
  /** least skill to take it up */
  minStat: number;
  /** monthly pay at each rank, before skill */
  pay: [number, number, number, number, number];
  /** each reads in a sentence as "you are now a careful farmer" (commerce.ts, rankPhrase): a rank that carries its own
   *  article keeps it ("A second Cato"), and names keep their capitals ("Builder of Rome") */
  ranks: [string, string, string, string, string];
  /** how much the pay swings month to month (0 = a salary) */
  variance: number;
  /** a senator may practise it himself; otherwise a freedman runs it for him at 40% */
  senatorial: boolean;
  /** the work is the man: away from Rome it pays nothing (otherwise a freedman keeps it going at 40%) */
  personal?: boolean;
  /** money to set up (a banker's table, a contractor's gangs, a share in a company) */
  capital?: number;
  /** least rank (engine/util.ts rankOf) to take it up */
  minRank?: number;
  /** what it does besides the pay, for the UI */
  perk: string;
}

/** Experience needed for each rank (a month's work earns about 1 + skill/6). */
export const CALLING_XP = [0, 24, 72, 160, 300];

export const CALLINGS: Record<string, CallingDef> = {
  advocate: {
    id: 'advocate', name: 'Advocate', latin: 'Patronus causarum', stat: 'oratory', minStat: 6, senatorial: true, personal: true, variance: 0.6,
    desc: 'Speak for men in the courts. The lex Cincia forbids fees, so the grateful send gifts, and remember you in their wills.',
    pay: [20, 70, 160, 320, 600], ranks: ['Novice pleader', 'Pleader', 'Patron of causes', 'Renowned advocate', 'Prince of the bar'],
    perk: 'From the third rank, +1 influence twice a year; now and then a client leaves you a legacy.',
  },
  jurist: {
    id: 'jurist', name: 'Jurist', latin: 'Iuris consultus', stat: 'learning', minStat: 9, senatorial: true, personal: true, variance: 0.2,
    desc: 'Sit in your atrium at dawn and give opinions on the law to anyone who asks. Unpaid in name; in practice, it brings clients and respect.',
    pay: [10, 50, 150, 300, 600], ranks: ['Student of the law', 'Counsel', 'Jurist', 'Learned jurist', 'Oracle of the law'],
    perk: 'From the third rank, +2 dignitas a year per rank above the second, and a client or two each year.',
  },
  agricola: {
    id: 'agricola', name: 'Gentleman Farmer', latin: 'Agricola', stat: 'stewardship', minStat: 5, senatorial: true, variance: 0,
    desc: 'Cato\'s way: ride round your estates, read the agronomists, sell the old oxen and the sick slaves. The most respectable money there is.',
    pay: [0, 0, 0, 0, 0], ranks: ['Landowner', 'Careful farmer', 'Improver', 'Agronomist', 'A second Cato'],
    perk: 'Your farms, vineyards, olive groves and estates earn 5% more for each rank. Needs a rural property.',
  },
  scriba: {
    id: 'scriba', name: 'Clerk of the Treasury', latin: 'Scriba', stat: 'learning', minStat: 4, senatorial: false, personal: true, variance: 0,
    desc: 'Buy a place in the guild of clerks who keep the Treasury\'s books for the quaestors. A salary, a seat at the games, and you see every account in Rome.',
    pay: [60, 110, 180, 260, 350], ranks: ['Junior clerk', 'Clerk', 'Senior clerk', 'Chief clerk of a decury', 'Scriba quaestorius'],
    perk: 'A steady salary. From the third rank, +1 influence a year: you know where the money goes.',
  },
  teacher: {
    id: 'teacher', name: 'Teacher', latin: 'Grammaticus', stat: 'learning', minStat: 7, senatorial: false, personal: true, variance: 0.15,
    desc: 'Teach the sons of the rich to read Homer and Ennius and to declaim. Greeks do it better, say the parents, but they pay you anyway.',
    pay: [40, 90, 170, 300, 500], ranks: ['Schoolmaster', 'Grammarian', 'Rhetor', 'Famous rhetor', 'Master of a school'],
    perk: 'Your own children study as if with a good tutor (+1 to their yearly progress from the second rank).',
  },
  negotiator: {
    id: 'negotiator', name: 'Merchant', latin: 'Negotiator', stat: 'stewardship', minStat: 5, senatorial: false, variance: 0.5,
    desc: 'Buy, ship and sell: wine and oil out, grain and luxuries in. Senators are barred from trade by the lex Claudia; men who are not, get rich.',
    pay: [50, 150, 350, 700, 1300], ranks: ['Pedlar', 'Trader', 'Merchant', 'Shipowner', 'Merchant prince'],
    perk: 'Ventures you finance are 3% likelier to come home for each rank, and return 5% more.',
  },
  argentarius: {
    id: 'argentarius', name: 'Banker', latin: 'Argentarius', stat: 'stewardship', minStat: 7, senatorial: false, variance: 0.35, capital: 20_000,
    desc: 'Keep a table in the Forum: change coin, hold deposits, lend at interest, run the auctions. Some borrowers never pay.',
    pay: [60, 180, 400, 800, 1500], ranks: ['Money-changer', 'Banker', 'Auction banker', 'Great banker', 'Banker to kings'],
    perk: 'Now and then a borrower defaults: 3% a month that a bad debt costs you a month\'s pay or more.',
  },
  redemptor: {
    id: 'redemptor', name: 'Contractor', latin: 'Redemptor', stat: 'stewardship', minStat: 6, senatorial: false, variance: 0.4, capital: 15_000,
    desc: 'Bid for the state\'s contracts: roads, aqueducts, temple repairs, army supply. Win the lowest bid, then build for less.',
    pay: [40, 160, 380, 750, 1400], ranks: ['Foreman', 'Builder', 'Contractor', 'Great contractor', 'Builder of Rome'],
    perk: 'Buildings you endow cost 4% less for each rank.',
  },
  publicanus: {
    id: 'publicanus', name: 'Tax-farmer', latin: 'Publicanus', stat: 'stewardship', minStat: 8, senatorial: false, variance: 0.45, capital: 100_000, minRank: 1,
    desc: 'Take a share in a company that buys the right to collect a province\'s taxes, then collects rather more. Equestrian business, and very good business.',
    pay: [0, 400, 900, 1800, 3200], ranks: ['Partner', 'Senior partner', 'Director', 'Company magister', 'Prince of the publicani'],
    perk: 'Large returns that grow with the company. The provinces hate you: corruption rises a little each year.',
  },
};

export interface VentureDef {
  id: string;
  name: string;
  desc: string;
  stake: number;
  months: number;
  /** base odds of coming home */
  odds: number;
  /** what the stake becomes if it does */
  mult: number;
  /** the price that moves its return */
  commodity?: Commodity;
  /** a sea voyage: none sail in winter (November to March) */
  sea?: boolean;
  from?: number;
  until?: number;
  /** only while Rome has a war on */
  war?: boolean;
  /** the people whose lands it crosses (data/powers.ts): while they stand, their temper towards Rome, a war with Rome
   *  and your friends at their court move its odds (engine/commerce.ts, routeOdds) */
  route?: string;
}

export const VENTURES: Record<string, VentureDef> = {
  grain_sicily: { id: 'grain_sicily', name: 'Sicilian grain', desc: 'A cargo of wheat from Syracuse for the Roman market. Short, safe, and only as good as the price of bread.', stake: 25_000, months: 3, odds: 0.88, mult: 1.25, commodity: 'grain', sea: true },
  wine_gaul: { id: 'wine_gaul', name: 'Wine for Gaul', desc: 'Campanian wine up the Rhône to Gallic chiefs who will pay almost anything for it.', stake: 20_000, months: 4, odds: 0.8, mult: 1.55, commodity: 'wine', sea: true, route: 'gauls' },
  oil_spain: { id: 'oil_spain', name: 'Spanish oil', desc: 'Amphorae of Baetican olive oil for the city\'s lamps and kitchens.', stake: 30_000, months: 5, odds: 0.82, mult: 1.4, commodity: 'oil', sea: true },
  tin_britain: { id: 'tin_britain', name: 'British tin', desc: 'Round Spain and up the Atlantic coast to the tin islands. Long, cold and dangerous; bronze-makers pay double.', stake: 40_000, months: 8, odds: 0.62, mult: 2.1, sea: true, route: 'britons' },
  grain_egypt: { id: 'grain_egypt', name: 'Egyptian grain', desc: 'The great grain ships from Alexandria, the size of temples. Rome eats Egypt\'s harvest.', stake: 60_000, months: 6, odds: 0.8, mult: 1.45, commodity: 'grain', sea: true, from: -30 },
  east_luxuries: { id: 'east_luxuries', name: 'Pepper and silk', desc: 'Up the Nile, across the desert to the Red Sea, and on the monsoon to India. A year away, and a fortune if it comes home.', stake: 150_000, months: 14, odds: 0.6, mult: 2.6, sea: true, from: -25, route: 'india' },
  amber: { id: 'amber', name: 'Baltic amber', desc: 'Overland from Carnuntum to the northern sea, where the Germans gather amber on the beaches.', stake: 30_000, months: 10, odds: 0.6, mult: 2.2, from: 50, route: 'germans' },
  army_supply: { id: 'army_supply', name: 'Army supply', desc: 'Grain, boots and mules for a legion in the field. The quartermasters pay late, but they pay well.', stake: 50_000, months: 6, odds: 0.86, mult: 1.45, war: true },
  asia_taxes: { id: 'asia_taxes', name: 'A share of Asia\'s taxes', desc: 'Buy into the company that farms the taxes of Asia, richest of the provinces. Returns in a year, if the province is quiet.', stake: 100_000, months: 12, odds: 0.84, mult: 1.4, from: -123, until: -47 },
};

export const MARKET_NAMES: Record<Commodity, string> = { grain: 'Grain', wine: 'Wine', oil: 'Oil' };
