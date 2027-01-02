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
  /** opened by study: a course that must be finished first (any one of them, if `anyOf`) (R897) */
  needs?: string[];
  anyOf?: boolean;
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
    desc: 'Ride round your estates, look into every jar, sell the old oxen and the sick slaves. The most respectable money there is.',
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
    desc: 'Buy, ship and sell: wine and oil out, grain and luxuries in. A senator who trades is talked about; men who are none get rich.',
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
  // the callings that a course opens (R897; the sources are in data/professio.ts)
  medicus: {
    id: 'medicus', name: 'Physician', latin: 'Medicus', stat: 'learning', minStat: 7, senatorial: false, personal: true, variance: 0.35, needs: ['medicine'],
    desc: 'Fevers, broken bones and rich men who cannot sleep. Romans say that it is a trade for Greeks, and send for you at night.',
    pay: [50, 160, 360, 700, 1300], ranks: ['Surgeon\'s assistant', 'Doctor of the quarter', 'Physician', 'Renowned physician', 'Physician to the great'],
    perk: 'You choose your patients each month. Each rank makes illness in your own house 5% rarer.',
  },
  architectus: {
    id: 'architectus', name: 'Architect', latin: 'Architectus', stat: 'learning', minStat: 7, senatorial: false, personal: true, variance: 0.4, needs: ['geometry'],
    desc: 'Houses, roofs, bridges and water. You draw it, you measure it, and you stand under it when the props come out.',
    pay: [50, 170, 380, 750, 1400], ranks: ['Draughtsman', 'Master of works', 'Architect', 'Renowned architect', 'Architect to the great'],
    perk: 'You choose your commissions each month. Buildings that you endow cost 5% less for each rank.',
  },
  philosophus: {
    id: 'philosophus', name: 'Philosopher', latin: 'Philosophus', stat: 'learning', minStat: 9, senatorial: true, personal: true, variance: 0.3, needs: ['philosophy_stoa', 'philosophy_garden', 'philosophy_academy', 'philosophy_lyceum'], anyOf: true,
    desc: 'Teach the young, dispute with the clever and sit at the tables of the rich. It is paid in dinners at first, and in salaries later.',
    pay: [30, 90, 220, 450, 800], ranks: ['Student in a cloak', 'Teacher in the portico', 'Philosopher', 'Head of a circle', 'Founder of a school'],
    perk: 'You choose whom to teach and whom to dispute with each month. From the third rank, stress −2 a month and +1 dignitas a year for each rank above the second.',
  },
  scriptor: {
    id: 'scriptor', name: 'Man of Letters', latin: 'Scriptor', stat: 'learning', minStat: 8, senatorial: true, personal: true, variance: 0.45, needs: ['rhetoric'],
    desc: 'Histories, verses, tombstones and speeches for other men. Little money in it, except from those who wish to be in it.',
    pay: [20, 70, 180, 380, 700], ranks: ['Writer of epitaphs', 'Author', 'Man of letters', 'Celebrated author', 'Author whom schoolboys learn'],
    perk: 'You choose what to write each month. From the third rank, +2 dignitas a year for each rank above the second.',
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
  /** the trade road it travels (data/tradeRoads.ts id), for a venture no road names as its own: the pirates on that road
   *  trouble it too (engine/commerce.ts piratesOn) (R493) */
  road?: string;
}

export const VENTURES: Record<string, VentureDef> = {
  grain_sicily: { id: 'grain_sicily', name: 'Sicilian grain', desc: 'A cargo of wheat from Syracuse for the Roman market. Short, safe, and only as good as the price of bread.', stake: 25_000, months: 3, odds: 0.88, mult: 1.25, commodity: 'grain', sea: true },
  wine_gaul: { id: 'wine_gaul', name: 'Wine for Gaul', desc: 'Campanian wine up the Rhône to Gallic chiefs who will pay almost anything for it.', stake: 20_000, months: 4, odds: 0.8, mult: 1.55, commodity: 'wine', sea: true, until: 100 /* by then Gaul grows its own, and sells it to us */, route: 'gauls' },
  oil_spain: { id: 'oil_spain', name: 'Spanish oil', desc: 'Amphorae of Baetican olive oil for the city\'s lamps and kitchens.', stake: 30_000, months: 5, odds: 0.82, mult: 1.4, commodity: 'oil', sea: true, until: 260 /* the last dated jars of Monte Testaccio are of the 250s */ },
  tin_britain: { id: 'tin_britain', name: 'British tin', desc: 'Round Spain and up the Atlantic coast to the tin islands. Long, cold and dangerous; bronze-makers pay double.', stake: 40_000, months: 8, odds: 0.62, mult: 2.1, sea: true, route: 'britons' },
  grain_egypt: { id: 'grain_egypt', name: 'Egyptian grain', desc: 'The great grain ships from Alexandria, the size of temples. Rome eats Egypt\'s harvest.', stake: 60_000, months: 6, odds: 0.8, mult: 1.45, commodity: 'grain', sea: true, from: -30, until: 330 /* then Constantinople's: Socrates 2.13 */ },
  east_luxuries: { id: 'east_luxuries', name: 'Pepper and silk', desc: 'Up the Nile, across the desert to the Red Sea, and on the monsoon to India. A year away, and a fortune if it comes home.', stake: 150_000, months: 14, odds: 0.6, mult: 2.6, sea: true, from: -25, route: 'india' },
  amber: { id: 'amber', name: 'Baltic amber', desc: 'Overland from Carnuntum to the northern sea, where the Germans gather amber on the beaches.', stake: 30_000, months: 10, odds: 0.6, mult: 2.2, from: 50, until: 250, route: 'germans' },
  army_supply: { id: 'army_supply', name: 'Army supply', desc: 'Grain, boots and mules for a legion in the field. The quartermasters pay late, but they pay well.', stake: 50_000, months: 6, odds: 0.86, mult: 1.45, war: true, until: 283 /* then the army is fed by the tax in kind */ },
  // the trade of the later empire (R613): Africa's oil and corn, and the cloaks of Gaul that the edict of prices lists by the town
  oil_africa: { id: 'oil_africa', name: 'African oil', desc: 'Oil from Leptis and Byzacena in tall narrow jars. The lamps of Rome used to burn Spanish oil. Nobody noticed the change but the lampmakers.', stake: 30_000, months: 4, odds: 0.82, mult: 1.4, commodity: 'oil', sea: true, from: 200 },
  grain_africa: { id: 'grain_africa', name: 'African corn', desc: 'A private cargo from Carthage, in a ship that sails with the City\'s corn fleet. The state\'s sacks are unloaded first, and you wait your turn at the quay.', stake: 45_000, months: 4, odds: 0.84, mult: 1.35, commodity: 'grain', sea: true, from: 200 },
  cloaks_gaul: { id: 'cloaks_gaul', name: 'Hooded cloaks from Gaul', desc: 'Thick wool from the Nervii and the Bituriges, with a hood. Every carter in Italy wants one, and so does every officer\'s wife, dyed. They come over the Alps on mules, and the moth travels with them.', stake: 40_000, months: 6, odds: 0.78, mult: 1.5, from: 230 },
  asia_taxes: { id: 'asia_taxes', name: 'A share of Asia\'s taxes', desc: 'Buy into the company that farms the taxes of Asia, richest of the provinces. Returns in a year, if the province is quiet.', stake: 100_000, months: 12, odds: 0.84, mult: 1.4, from: -123, until: -47 },
  // R493: the caravans of Palmyra and the grain of the Bosporus, two of the merchant's roads (MERCHANT_ROADS, below)
  palmyra_caravan: { id: 'palmyra_caravan', name: 'Silk by Palmyra', desc: 'Silver for a caravan of Palmyra: across the desert to the Euphrates and down to Vologesias, for silk, pearls and the goods of India that come up from the Gulf.', stake: 60_000, months: 10, odds: 0.66, mult: 1.95, from: 19, until: 272, route: 'parthia' },
  grain_euxine: { id: 'grain_euxine', name: 'Bosporan grain', desc: 'Wheat and salt fish from Panticapaeum on the Cimmerian Bosporus, across the Black Sea and down through the straits.', stake: 35_000, months: 7, odds: 0.78, mult: 1.4, commodity: 'grain', sea: true, from: -63, until: 330, route: 'bosporus', road: 'bosporus' },
};

export const MARKET_NAMES: Record<Commodity, string> = { grain: 'Grain', wine: 'Wine', oil: 'Oil' };

// ————— The merchant's roads (R493) —————
// A man who is not a senator may go abroad with a cargo of his own and trade it himself (engine/mercator.ts): five
// roads, each only in its own years, and shut while Rome or the kingdom at its end is at war with a people on the way,
// or two peoples on the way are at war with each other (engine/mercatorState.ts roadClosed). The sources for each road
// are given with it; the scenes' words are in engine/mercator.ts.
export interface MerchantRoad {
  id: string;
  /** the venture whose cargo he goes with (VENTURES) */
  venture: string;
  /** the road on the picker: "To Muziris with the pepper ships" */
  name: string;
  /** the way it goes, for the picker and the day he sets out */
  way: string;
  /** where the map of a life marks it (engine/iterVitae.ts placeAt), and what it says he did there ("spent a season at …") */
  town: string;
  note: string;
  /** the market where the trade is done, for the scenes */
  market: string;
  /** its years (BC negative), both included */
  from: number;
  until: number;
  /** months away, door to door */
  months: number;
  /** the sea crossed on the way out (an engine/praedones.ts region: its pirates and sea-raiders), and where he lands;
   *  none for a road by land */
  sea?: string;
  port: string;
  /** the peoples whose lands or waters it crosses, in the years given: a war of theirs with Rome shuts it, and so does a
   *  war between two of them */
  through: { id: string; from?: number; until?: number }[];
  /** the kingdom or city at its end, Rome's friend: any war it fights shuts the road */
  client?: string;
  /** Rome's wars on the way (data/world.ts enemy names) that shut it while they burn */
  foes: string[];
  /** the partner's people (data/powers.ts), for the house's list of people abroad (engine/exteri.ts) */
  people: string;
  /** what the partner is, after his name ("a pepper merchant of Muziris") */
  trade: string;
  /** the partners the house may deal with, and the son each may send home with you (same order) */
  partners: string[];
  sons: string[];
  /** cargoes he was not sent for, offered at the market: what (and in short, for the homecoming), cost (× the stake),
   *  worth at home (× its cost) and odds */
  extras: { what: string; short: string; cost: number; mult: number; odds: number }[];
  /** the customs on the way home: the share of the cargo it takes, its name, and where it is taken */
  duty: { share: number; name: string; where: string };
}

export const MERCHANT_ROADS: Record<string, MerchantRoad> = {
  // The pepper road. A loan for a voyage to Muziris, with the cargo of the ship Hermapollon valued on its back, names
  // the camel road from the Red Sea to Coptos, the river down to Alexandria, and the warehouse there that takes the
  // quarter, the tetarte, in kind (the Muziris papyrus, P. Vindob. G 40822). The tariff of Coptos (AD 90, OGIS 674)
  // prices every man and beast who goes up into the desert, a Red Sea helmsman at eight drachmas. Periplus 49 and 56:
  // what goes out and what comes back (pepper, Gangetic nard, fine pearls, ivory). Pliny, Natural History 6.101–106:
  // twelve days by camel from Coptos to Berenice, forty days on the summer wind from the mouth of the Red Sea to
  // Muziris, ships anchored far out and the cargo carried in boats, home in December or January, and India draining
  // fifty million sesterces a year. Strabo 2.5.12: 120 ships a year sailed from Myos Hormos in Gallus' prefecture. From
  // Augustus (the venture's own years) to the troubles of the mid-third century. Muziris lies beyond the World map, so
  // the map of a life marks Berenice, where the India ships sail from.
  muziris: {
    id: 'muziris', venture: 'east_luxuries', name: 'To Muziris with the pepper ships',
    way: 'by Alexandria, up the Nile to Coptos, twelve days by camel to Berenice, and on the summer wind across the open sea',
    town: 'Berenice', note: 'the India ships\' harbour, and on the summer wind to the pepper market of Muziris', market: 'Muziris',
    from: -25, until: 250, months: 14, sea: 'aegyptus', port: 'Alexandria',
    through: [{ id: 'arabia_felix' }, { id: 'india' }], foes: ['the Blemmyes', 'Alexandrian rioters', 'the Bucoli'],
    people: 'india', trade: 'a pepper merchant of Muziris',
    // Tamil names of the kind written in Tamil-Brahmi letters on the jars found at Berenice and Myos Hormos
    partners: ['Cattan', 'Kannan', 'Korran', 'Nakan'], sons: ['Atan', 'Elan', 'Kuttan', 'Pittan'],
    extras: [
      { what: 'a lot of Gangetic nard, brought down the coast from the north', short: 'nard', cost: 0.2, mult: 2.4, odds: 0.75 },
      { what: 'a parcel of pearls from the fisheries of the south', short: 'pearls', cost: 0.15, mult: 2.6, odds: 0.7 },
      { what: 'a load of ivory tusks', short: 'ivory', cost: 0.25, mult: 2.0, odds: 0.8 },
    ],
    duty: { share: 0.25, name: 'the quarter', where: 'the customs warehouse at Alexandria' },
  },
  // The caravans of Palmyra: the city's caravans went to the Euphrates, Vologesias and Spasinou Charax at the head of the
  // Gulf, and the council and people honoured the caravan leaders who brought them home safe with statues in the
  // colonnades, in Greek and Palmyrene (the caravan inscriptions, from AD 19). In AD 137 the council had its customs law
  // cut in stone, because merchants and tax-farmers kept quarrelling over dues that custom, not the law, had fixed (the
  // Palmyrene tariff). Silk from China has been found in the city's tombs. Until Aurelian took the city in AD 272.
  // Palmyrenes name their sons after their grandfathers, so each partner's son bears his grandfather's name.
  palmyra: {
    id: 'palmyra', venture: 'palmyra_caravan', name: 'With a caravan of Palmyra',
    way: 'by sea to Antioch, over the hills to Emesa and across the desert to Palmyra, then with the caravan to the Euphrates and Vologesias',
    town: 'Palmyra', note: 'the caravan yards', market: 'Palmyra',
    from: 19, until: 272, months: 10, sea: 'syria', port: 'Antioch',
    through: [{ id: 'parthia', until: 224 }, { id: 'persia', from: 224 }], client: 'palmyra',
    foes: ['Parthian raiders', 'the Persians', 'the Palmyrenes', 'Saracen raiders', 'Arab sheikhs'],
    people: 'palmyra', trade: 'a caravan leader of Palmyra',
    partners: ['Malku son of Yarhai', 'Zabdibol son of Moqimu', 'Taimarsu son of Nurbel', 'Bolbarak son of Haddudan'],
    sons: ['Yarhai son of Malku', 'Moqimu son of Zabdibol', 'Nurbel son of Taimarsu', 'Haddudan son of Bolbarak'],
    extras: [
      { what: 'a bale of silk from the land of the Seres', short: 'silk', cost: 0.25, mult: 2.2, odds: 0.75 },
      { what: 'a string of pearls from the Gulf, brought up from Charax', short: 'pearls', cost: 0.2, mult: 2.3, odds: 0.75 },
      { what: 'a load of pepper that came up the Gulf from India', short: 'pepper', cost: 0.15, mult: 1.9, odds: 0.8 },
    ],
    duty: { share: 0.1, name: 'the city\'s dues', where: 'the gate of Palmyra' },
  },
  // The amber road: "about 600 miles from Carnuntum in Pannonia to the coast of Germany from which amber is brought,
  // lately found out"; the Roman knight sent to buy it by Julianus, who managed Nero's gladiatorial show, brought back
  // so much that the nets before the podium were knotted with amber, and his largest lump weighed 13 pounds (Pliny,
  // Natural History 37.45: the 13 is that one lump, in pounds, not the whole load). Amber with ants, gnats and lizards
  // inside it (37.46). The Aestii gather it in the shallows and on the beach, have no use for it, and take the price
  // with wonder (Tacitus, Germania 45). Beyond the Danube the Suebian kings took tolls: Vannius grew rich on plunder
  // and tolls (Tacitus, Annals 12.29). From Nero's reign to the troubles of the mid-third century.
  amber: {
    id: 'amber', venture: 'amber', name: 'North on the amber road',
    way: 'by Aquileia over the Alps to Carnuntum on the Danube, then north through the forests to the northern sea',
    town: 'the shore of the Aestii', note: 'the amber beaches', market: 'the shore of the Aestii',
    from: 54, until: 250, months: 10, port: 'Carnuntum',
    through: [{ id: 'germans' }], foes: ['the Marcomanni', 'the Quadi', 'the Iazyges', 'the Sarmatians', 'the Vandals'],
    people: 'germans', trade: 'who brings the amber down from the Aestii',
    partners: ['Gaiso', 'Hariso', 'Albio', 'Thiudo'], sons: ['Liubo', 'Ermo', 'Vido', 'Rando'],
    extras: [
      { what: 'sealskins and furs from the northern shore', short: 'furs', cost: 0.2, mult: 2.0, odds: 0.75 },
      { what: 'lumps of amber with insects caught inside them, the kind the rich pay most for', short: 'amber with insects in it', cost: 0.15, mult: 2.6, odds: 0.7 },
    ],
    duty: { share: 0.1, name: 'the king\'s toll', where: 'the king\'s toll-house beyond the Danube' },
  },
  // Bosporan grain: Panticapaeum on its hill above the strait, with a harbour and docks for about thirty ships; King
  // Leucon once sent 2,100,000 medimni of grain from Theodosia to Athens (Strabo 7.4.4–6), and let the Athenians off the
  // thirtieth, his duty on grain going out (Demosthenes 20.31–33). The nomads bring hides to the market at Tanais
  // (Strabo 11.2.3). From Pompey's settlement of the kingdom in 63 BC (data/emporia.ts keeps the same years).
  euxine: {
    id: 'euxine', venture: 'grain_euxine', name: 'Across the Black Sea for Bosporan grain',
    way: 'by sea round Greece, through the Hellespont and the Bosporus and across the Black Sea',
    town: 'Panticapaeum', note: 'the grain wharves', market: 'Panticapaeum',
    from: -63, until: 330, months: 7, sea: 'bosporus', port: 'Panticapaeum',
    through: [{ id: 'goths' }], client: 'bosporus', foes: ['Gothic sea-raiders', 'the Goths'],
    people: 'bosporus', trade: 'a grain merchant of Panticapaeum',
    partners: ['Herakleides', 'Stratonikos', 'Dadas', 'Phannes'], sons: ['Menestratos', 'Glaukias', 'Sauagas', 'Apollonios'],
    extras: [
      { what: 'jars of salt fish from the Maeotis', short: 'salt fish', cost: 0.2, mult: 1.9, odds: 0.8 },
      { what: 'hides the nomads bring down to the market at Tanais', short: 'hides', cost: 0.2, mult: 1.8, odds: 0.85 },
    ],
    duty: { share: 0.033, name: 'the king\'s thirtieth', where: 'the king\'s harbour at Panticapaeum' },
  },
  // Wine for the Gauls before Caesar's war: Italian merchants carry wine by boat on the rivers and by wagon over the
  // plains, and get a slave for a jar, a servant for a drink (Diodorus 5.26.3, from Posidonius); the broken jars lie in
  // thousands at Bibracte. The Aedui farmed out their river tolls (Dumnorix bought them cheap for years: Caesar, Gallic
  // War 1.18) and quarrelled with the Sequani over the tolls on the Arar, and the best salted pork that comes to Rome
  // comes from the Sequani (Strabo 4.3.2). Until Caesar's war began in 58 BC.
  gallia: {
    id: 'gallia', venture: 'wine_gaul', name: 'Up the Rhône with the wine for the Gauls',
    way: 'by sea to Massilia, then up the Rhône and the Arar by boat and over the plains by wagon',
    town: 'Bibracte', note: 'the wine market of the Aedui', market: 'Bibracte',
    from: -180, until: -59, months: 5, sea: 'massilia', port: 'Massilia',
    through: [{ id: 'gauls' }, { id: 'germans', from: -71, until: -58 }], client: 'massilia',
    foes: ['the Arverni', 'the Allobroges', 'the Cimbri', 'the Germans across the Rhine'],
    people: 'gauls', trade: 'a noble of the Aedui who buys wine for his feasts',
    partners: ['Cintugnatos', 'Litumaros', 'Ollognatos', 'Andecombos'], sons: ['Ategnatos', 'Cingetos', 'Uxellos', 'Eposognatos'],
    extras: [
      { what: 'salted hams of the Sequani', short: 'hams', cost: 0.2, mult: 1.8, odds: 0.85 },
      { what: 'a load of Gallic cloaks', short: 'cloaks', cost: 0.2, mult: 1.7, odds: 0.85 },
    ],
    duty: { share: 0.1, name: 'the river toll', where: 'the toll-house of the Aedui on the Arar' },
  },
};
