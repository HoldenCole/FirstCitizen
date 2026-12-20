// The great trade roads of the Roman world, for the map's Trade view (ui/map.tsx): by sea, by river and by caravan,
// each with the peoples whose lands or waters it crosses (their temper towards Rome opens or closes it:
// engine/tradeRoads.ts) and, where there is one, the venture a Roman can send along it (data/trades.ts VENTURES).
// Points are [longitude, latitude], in order along the road: the way the venture's ship or caravan goes.
type LonLat = [number, number];

export interface TradeRoad {
  id: string;
  name: string;
  /** what goes along it, and from where to where */
  desc: string;
  pts: LonLat[];
  /** a sea road (drawn dashed; closed in winter like a sea venture), or by land and river */
  sea: boolean;
  /** the peoples it crosses while they stand (a power's own years, or the part of them given here) */
  through?: { id: string; from?: number; until?: number }[];
  /** the venture that travels it (data/trades.ts) */
  venture?: string;
  from?: number;
  until?: number;
  /** where along the road its name is written (0–1 of its length) */
  at?: number;
  /** a shorter name to write along it, where the full one would not fit */
  label?: string;
  /** how the road runs from a later year: what it carries then, and where it ends (the first `end` points) */
  later?: { from: number; desc: string; end?: number };
}

export const TRADE_ROADS: TradeRoad[] = [
  { id: 'sicily', name: 'The grain road from Sicily', label: 'Sicilian grain', venture: 'grain_sicily', sea: true, at: 0.5,
    desc: 'Wheat from Syracuse through the Strait of Messina to Ostia, the old granary of the Republic',
    pts: [[15.29, 37.07], [15.62, 38.2], [15.3, 38.7], [14.5, 39.8], [13.3, 40.7], [12.6, 41.3], [12.29, 41.73]] },
  // Campanian wine for the Gallic chiefs, "a slave for a jar" (Diodorus 5.26), by Massilia and up the Rhône and Saône
  { id: 'wine', name: 'The wine road to Gaul', venture: 'wine_gaul', sea: true, through: [{ id: 'gauls' }], at: 0.3,
    desc: 'Campanian wine by sea to Massilia, then up the Rhône and the Saône to the chiefs of the Aedui at Bibracte',
    later: { from: -50, desc: 'Italian wine by sea to Massilia, then up the Rhône to Lugdunum, the capital of the Three Gauls', end: 12 },
    pts: [[12.29, 41.73], [11.4, 42.3], [10.0, 43.3], [8.6, 43.9], [7.3, 43.5], [6.0, 43.05], [5.37, 43.3], [4.63, 43.68], [4.81, 43.95], [4.89, 44.93], [4.87, 45.52], [4.83, 45.76], [4.85, 46.78], [4.03, 46.92]] },
  { id: 'oil', name: 'The oil road from Baetica', venture: 'oil_spain', sea: true, at: 0.6,
    desc: 'Olive oil down the Baetis from Hispalis, through the Pillars of Hercules and across to Ostia',
    pts: [[-5.98, 37.39], [-6.35, 36.8], [-5.6, 35.95], [-4.4, 36.4], [-2.2, 36.6], [0.3, 38.5], [3.0, 39.2], [8.2, 38.7], [10.5, 40.3], [12.29, 41.73]] },
  // round Spain to the tin islands; Pytheas' Ictis (Diodorus 5.22)
  { id: 'tin', name: 'The tin road', venture: 'tin_britain', sea: true, through: [{ id: 'britons' }], at: 0.78,
    desc: 'From Gades round Spain, across the Bay of Biscay and past Armorica to the tin of Ictis',
    pts: [[-6.29, 36.53], [-7.0, 36.6], [-9.2, 37.0], [-9.7, 38.7], [-9.4, 40.5], [-9.6, 42.5], [-9.6, 43.0], [-8.0, 44.2], [-6.0, 46.0], [-5.2, 48.3], [-5.48, 50.12]] },
  { id: 'egypt', name: 'The grain fleet from Alexandria', venture: 'grain_egypt', sea: true, from: -30, at: 0.45,
    desc: 'The great grain ships, the size of temples, from Alexandria past Crete to Puteoli',
    pts: [[29.92, 31.2], [27.0, 33.0], [24.5, 34.6], [22.0, 35.5], [19.0, 37.3], [15.65, 38.2], [14.6, 39.8], [14.12, 40.82]] },
  // up the Nile to Coptos, across the desert to Myos Hormos, and on the monsoon (Strabo 2.5.12; the Periplus)
  { id: 'india', name: 'The monsoon road to India', venture: 'east_luxuries', sea: true, through: [{ id: 'india' }], from: -25, at: 0.42,
    desc: 'Up the Nile to Coptos, across the desert to Myos Hormos, down the Red Sea and on the monsoon to the pepper coast',
    pts: [[29.92, 31.2], [30.4, 30.0], [31.0, 28.5], [31.2, 27.2], [32.83, 26.0], [34.24, 26.15], [35.5, 24.0], [37.5, 20.5], [40.0, 16.5], [42.6, 13.5], [43.4, 12.7], [45.0, 12.9], [48.4, 14.1], [52.2, 15.4], [56.5, 16.6], [60.3, 18.7]] },
  // from Carnuntum to the amber coast (Pliny, Natural History 37.45)
  { id: 'amber', name: 'The amber road', venture: 'amber', sea: false, through: [{ id: 'germans' }], from: 50, at: 0.55,
    desc: 'From Carnuntum on the Danube north through the Moravian Gate to the amber beaches of the northern sea',
    pts: [[16.86, 48.11], [17.7, 49.4], [18.09, 51.76], [18.4, 53.1], [18.95, 54.35]] },
  // frankincense and myrrh from Saba by Najran and Hegra to Petra and Gaza (Pliny, Natural History 12.63–65)
  { id: 'incense', name: 'The incense road', sea: false, through: [{ id: 'arabia_felix' }, { id: 'nabataeans' }], at: 0.45,
    desc: 'Frankincense and myrrh by camel from Saba through Najran and Hegra to Petra and the sea at Gaza',
    pts: [[45.33, 15.43], [44.13, 17.49], [41.5, 21.0], [39.6, 24.5], [37.95, 26.79], [36.6, 28.6], [35.44, 30.33], [34.45, 31.5]] },
  // silk by the Euphrates and the Royal Road (Isidore of Charax, Parthian Stations); Mesopotamia is Parthian after 129 BC
  { id: 'silk', name: 'The silk road', sea: false, through: [{ id: 'seleucids', until: -130 }, { id: 'parthia' }, { id: 'persia' }], at: 0.62,
    desc: 'Silk and spices by the Euphrates to Ctesiphon, then by Ecbatana and the Caspian Gates into the east',
    pts: [[36.16, 36.2], [37.88, 37.06], [39.0, 36.4], [40.73, 34.75], [43.2, 33.4], [44.58, 33.09], [46.4, 34.2], [48.52, 34.8], [51.43, 35.6], [54.3, 36.2], [58.5, 37.0], [62.6, 37.5]] },
  // Bosporan wheat for the Aegean (Demosthenes 20.31–33; Strabo 7.4.6)
  { id: 'bosporus', name: 'The grain road from the Bosporus', sea: true, through: [{ id: 'bosporus' }], from: -63, at: 0.6,
    desc: 'Wheat and salt fish from Panticapaeum across the Black Sea, through the Bosporus and the Hellespont to the Aegean',
    pts: [[36.47, 45.35], [35.2, 44.4], [33.0, 43.4], [30.4, 42.2], [29.1, 41.25], [28.98, 41.01], [27.5, 40.6], [26.4, 40.1], [25.4, 39.2], [24.4, 38.3], [23.6, 37.94]] },
];

/** The sea roads each band of pirates or sea-raiders troubles while their war burns (data/world.ts war names): the
 *  Cilicians took ships off Ostia itself in 68 BC (Cicero, On Pompey's Command 33); the Goths sailed Bosporan ships to
 *  Crete and Rhodes (Zosimus 1.46); the Franks raided the Ocean coasts and once sailed the length of the sea, sacking
 *  Syracuse (Zosimus 1.71); the Saxons raided the Channel. */
export const PIRATE_WATERS: Record<string, string[]> = {
  'Cilician pirates': ['sicily', 'wine', 'oil'],
  'Gothic sea-raiders': ['bosporus', 'egypt'],
  'Frankish sea-raiders': ['tin', 'oil', 'sicily'],
  'Saxon pirates': ['tin'],
};
/** What a sea venture loses while pirates are out on its road (engine/commerce.ts ventureOdds). */
export const PIRATE_ODDS = 0.08;

export const roadOfVenture = (kind: string): TradeRoad | undefined => TRADE_ROADS.find((r) => r.venture === kind);
