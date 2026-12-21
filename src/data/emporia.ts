// The trading cities abroad where a house could set up one of its freedmen as its man (engine/institor.ts, R477), and
// the dated disasters that fell on the Italians living in them. A senator could own no sea-going ship of more than
// three hundred amphorae (the lex Claudia of 218 BC: Livy 21.63.3–4), and the old way round it was a freedman's name
// on the contracts: Cato the Elder lent on sea loans through his freedman Quintio (Plutarch, Cato the Elder 21.6). The
// Italians of the East and the West were mostly such men, freedmen and agents of houses at home (Cicero, For the
// Manilian Law 18; Sallust, Jugurtha 26).
import type { GameState } from '../engine/types';

/** A line of the place for his letters, true in the years given (both ends inclusive; open when absent). */
export interface Colour { text: string; from?: number; to?: number }

export interface Emporium {
  id: string;
  name: string;
  /** where it stands, as a letter names it */
  region: string;
  /** whose land it lies in, from each year (the first entry holds before its own year too): a power of data/powers.ts,
   *  a province of data/world.ts, or 'free' (a free city in no one's realm) */
  lies: [number, string][];
  /** the province that holds it when its power is gone or in one of the power's gaps (Rhodes, AD 45–52) */
  prov?: string;
  lon: number;
  lat: number;
  /** the years a house could set a man up there, [first, last] inclusive */
  open: [number, number][];
  /** …and only while this holds (Cenabum: while Caesar's war in Gaul burns) */
  when?: (s: GameState) => boolean;
  goods: string[];
  /** the stake the house puts up, denarii */
  stake: number;
  /** a good year's profit in peace, as a share of the stake */
  yield: number;
  /** the share from a year on (Rhodes after Delos was made a free port) */
  yieldFrom?: [number, number];
  /** provinces (data/world.ts) and powers whose wars touch his trade */
  touch: string[];
  /** raiders at sea whose war (by its name in data/world.ts) empties his harbour */
  pirates?: string[];
  /** ventures of data/trades.ts a man here helps (engine/institorState.ts ventureEdge) */
  ventures?: string[];
  /** the powers whose news reaches him first */
  near: string[];
  /** the tongue of the market, for his letters only (engine/linguae.ts TONGUES) */
  tongue?: string;
  /** what the picker says of the place */
  line: string;
  colour: Colour[];
}

export const EMPORIA: Emporium[] = [
  // Rome gave Delos to Athens and made it a free port in 166 BC, to ruin Rhodes (Polybius 30.31.10–12); after Corinth
  // fell (146) the merchants moved there (Strabo 10.5.4); its market could take in and send off ten thousand slaves in
  // a day (Strabo 14.5.2). After the pirates' raid of 69 BC it never recovered (Strabo 10.5.4; Phlegon, fragment 12).
  // The Agora of the Italians was built late in the second century BC. No one might be born or die on the island
  // (Thucydides 3.104).
  { id: 'delos', name: 'Delos', region: 'the Cyclades', lies: [[-166, 'free']], prov: 'asia', lon: 25.27, lat: 37.4, open: [[-166, -70]],
    goods: ['slaves', 'wine and oil', 'perfumes', 'bronze couches'], stake: 30_000, yield: 0.18,
    touch: ['asia', 'macedonia', 'pontus', 'macedon'], pirates: ['Cilician pirates'],
    near: ['macedon', 'pontus', 'ptolemies', 'seleucids', 'rhodes', 'pergamon', 'bithynia', 'cretans', 'achaeans', 'aetolians'], tongue: 'greek',
    line: 'The free port of the Aegean, under Athens: the great slave market of the age, and every god of the sea with a temple on it.',
    colour: [
      { text: 'The market here takes in ten thousand slaves in a morning and has them sold by night, and the dealers say there is room for more.' },
      { text: 'The Italians here have built themselves a hall with colonnades round a court, and we argue there about prices and gods.', from: -120 },
      { text: 'The island is so holy that no one may be born or die on it: the dying are rowed across to Rheneia, and so are the women near their time.' },
    ] },
  // Rome's friends for generations without a treaty (Polybius 30.5.6–8); their harbour dues fell from a million drachmas
  // a year to 150,000 once Delos was free (Polybius 30.31.12). The Colossus lay where the earthquake of 226 BC threw it,
  // for an oracle forbade raising it (Strabo 14.2.5). The Rhodian sea law of jettison (Digest 14.2.1). Rhodes still had
  // three thousand statues in Pliny's day (Natural History 34.36).
  { id: 'rhodes', name: 'Rhodes', region: 'the island of the Sun', lies: [[-218, 'rhodes']], prov: 'asia', lon: 28.22, lat: 36.44, open: [[-218, 400]],
    goods: ['wine', 'grain from Egypt', 'dried figs', 'bronze statues'], stake: 25_000, yield: 0.16, yieldFrom: [-166, 0.12],
    touch: ['asia', 'rhodes'], pirates: ['Cilician pirates'],
    near: ['rhodes', 'ptolemies', 'seleucids', 'pergamon', 'pontus', 'cretans'], tongue: 'greek',
    line: 'The island republic of shipmasters, Rome\'s old friend: the grain of Egypt passes through its harbour, and every captain swears by its sea law.',
    colour: [
      { text: 'The great bronze Sun still lies where the earthquake threw it, and the Rhodians will not raise it again: an oracle forbids it.' },
      { text: 'Their sea law is the one every captain from here to Gades swears by: what is thrown overboard to save a ship, all the cargo pays for.' },
      { text: 'The schools here are full of young Romans learning to speak: they come for the rhetoricians and stay for the wine.', from: -120 },
    ] },
  // The chief city of the province of Asia (from 129 BC); the temple of Artemis was the bank of Asia (Dio Chrysostom,
  // Orations 31.54–55); the harbour silted up after Attalus' mole (Strabo 14.1.24). On the day of Mithridates' order
  // the Ephesians dragged the Italians from the goddess's statue (Appian, Mithridatic Wars 23). The silversmiths made
  // silver shrines of Artemis for her pilgrims (Acts 19.24).
  { id: 'ephesus', name: 'Ephesus', region: 'Asia', lies: [[-129, 'asia']], lon: 27.34, lat: 37.94, open: [[-129, 400]],
    goods: ['wool and dyed cloth', 'marble', 'slaves', 'silver images of the goddess'], stake: 30_000, yield: 0.16,
    touch: ['asia', 'pontus'], pirates: ['Cilician pirates', 'Gothic sea-raiders'], ventures: ['asia_taxes'],
    near: ['pergamon', 'pontus', 'bithynia', 'galatians', 'cappadocia', 'rhodes'], tongue: 'greek',
    line: 'The first city of the province of Asia, where the tax companies keep their offices and the temple of Artemis keeps everyone\'s money.',
    colour: [
      { text: 'The temple of Artemis is the bank of half of Asia: kings and cities leave their money with the goddess, and no one dares touch it.' },
      { text: 'The harbour silts up a little more every year, and the men who dredge it are paid better than the tax-farmers.' },
      { text: 'The tax companies keep their offices here, and every Greek in the city owes one of them money.', from: -123, to: -30 },
    ] },
  // The Pharos (Strabo 17.1.6); the Museum's scholars fed at the king's cost, "birds in a cage" (Timon of Phlius in
  // Athenaeus 1.22d); the Roman killed by the crowd for killing a cat, which Diodorus saw himself (Diodorus 1.83.8,
  // about 60–56 BC); the Red Sea trade under the prefects (Strabo 2.5.12, 17.1.13).
  { id: 'alexandria', name: 'Alexandria', region: 'Egypt', lies: [[-218, 'ptolemies'], [-30, 'aegyptus']], prov: 'aegyptus', lon: 29.92, lat: 31.2, open: [[-200, 400]],
    goods: ['papyrus', 'linen', 'glass', 'grain', 'the spices of the south'], stake: 40_000, yield: 0.16,
    touch: ['aegyptus', 'ptolemies'], ventures: ['grain_egypt', 'east_luxuries'],
    near: ['ptolemies', 'seleucids', 'kush', 'nabataeans', 'arabia_felix', 'judaea', 'india'], tongue: 'greek',
    line: 'The greatest market of the world, at the mouth of the Nile: papyrus, linen and glass go out, and the spices of the south come in.',
    colour: [
      { text: 'The lighthouse burns all night on the island at the harbour mouth: you see it from the sea long before you see the land.' },
      { text: 'The Museum feeds its scholars at the royal table, and they quarrel over Homer like birds in a cage.', to: -31 },
      { text: 'A Roman here killed a cat by accident last month, and the crowd dragged him from his house; the king\'s own officers could not save him.', from: -60, to: -59 },
    ] },
  // Syria a province from 64 BC; the grove of Daphne (Strabo 16.2.6); the Antiochenes' mockery of their rulers
  // (Herodian 2.7.9–10; Julian, Misopogon).
  { id: 'antioch', name: 'Antioch', region: 'Syria', lies: [[-64, 'syria']], lon: 36.16, lat: 36.2, open: [[-64, 400]],
    goods: ['silk and pepper from the caravans', 'glass', 'wine', 'Syrian cloth'], stake: 35_000, yield: 0.15,
    touch: ['syria', 'parthia', 'persia', 'palmyra'],
    near: ['seleucids', 'parthia', 'persia', 'armenia', 'commagene', 'judaea', 'nabataeans', 'palmyra'], tongue: 'greek',
    line: 'The great city of Syria, where the caravans from the Euphrates end: silk, pepper and the gossip of the whole East.',
    colour: [
      { text: 'The grove of Daphne outside the city is the pleasure garden of the whole East, and its springs never fail.' },
      { text: 'The Antiochenes mock everyone, governors most of all, and give them nicknames that reach Rome before the governors do.' },
    ] },
  // Italians traded at Cirta under the Numidian kings, held its walls for Adherbal and died there (Sallust, Jugurtha
  // 21.2, 26.1–3); the town on its rock, ringed by the river (Strabo 17.3.13; Sallust, Jugurtha 21–23); the Numidians
  // ride without bridles (Strabo 17.3.7; Livy 35.11.7). Jugurtha held Cirta from 112 to Marius' war.
  { id: 'cirta', name: 'Cirta', region: 'Numidia', lies: [[-206, 'numidia'], [-46, 'africa']], prov: 'africa', lon: 6.61, lat: 36.37, open: [[-146, -113], [-104, 400]],
    goods: ['grain', 'horses', 'yellow marble', 'beasts for the games'], stake: 20_000, yield: 0.16,
    touch: ['africa', 'numidia', 'mauri'],
    near: ['numidia', 'carthage', 'mauri'], tongue: 'punic',
    line: 'The royal town of the Numidian kings, on its rock above the gorge: grain, horses and marble, and Italians enough to fill a street.',
    colour: [
      { text: 'The town stands on a rock the river goes round on three sides: they say it has never been taken by storm.' },
      { text: 'The king\'s horsemen ride without bridles, with a stick and a rope, and their horses follow them like dogs.', to: -46 },
    ] },
  // Gades, allied to Rome since 206 BC (Livy 28.37; Cicero, For Balbus 34); the temple of Hercules, closed to women and
  // pigs (Silius Italicus 3.21–23); its fish sauce (Pliny, Natural History 31.94); five hundred equestrian fortunes in
  // Augustus' census, more than any city but Rome and Patavium (Strabo 3.5.3).
  { id: 'gades', name: 'Gades', region: 'Further Spain', lies: [[-206, 'hispania_ulterior']], lon: -6.29, lat: 36.53, open: [[-197, 400]],
    goods: ['salt fish and fish sauce', 'Baetican oil', 'silver', 'tin from the Ocean'], stake: 30_000, yield: 0.15,
    touch: ['hispania_ulterior', 'mauri'], ventures: ['oil_spain', 'tin_britain'],
    near: ['mauri', 'iberians'], tongue: 'punic',
    line: 'The old Phoenician city at the edge of the Ocean, Rome\'s ally since the Hannibalic war: fish sauce, oil and silver, and the sea road to the tin.',
    colour: [
      { text: 'They say the temple of Hercules here keeps the oldest fire in the world, and no woman and no pig may come in.' },
      { text: 'The fish-sauce works stink from a mile out at sea, and the sauce sells for its weight in silver in Rome.' },
      { text: 'Gades has more men of equestrian fortune than any town but Rome itself, and half of them are at sea at any time.', from: -27 },
    ] },
  // Rome's oldest friend in the West (Justin 43.5); its women drank no wine (Aelian, Historical Miscellany 2.38;
  // Athenaeus 10.429a); Gauls and Romans came to its schools (Strabo 4.1.5). Taken by Caesar after the siege of 49 BC,
  // it kept its laws but lost its ships and its lands (Caesar, Civil War 2.22; Strabo 4.1.5).
  { id: 'massilia', name: 'Massilia', region: 'the Gallic coast', lies: [[-218, 'massilia'], [-49, 'gallia_transalpina']], prov: 'gallia_transalpina', lon: 5.37, lat: 43.3, open: [[-218, 400]],
    goods: ['wine for the Gauls', 'coral', 'slaves from the north', 'tin overland'], stake: 20_000, yield: 0.14,
    touch: ['gallia_transalpina', 'gauls', 'massilia'], ventures: ['wine_gaul'],
    near: ['massilia', 'gauls', 'iberians'], tongue: 'greek',
    line: 'The Greek city at the mouth of the Rhône, Rome\'s oldest friend in the West: the wine for the Gallic chiefs goes up the river from here.',
    colour: [
      { text: 'The Massiliots still keep their old laws and their Greek manners; their women may drink no wine.', to: -50 },
      { text: 'Every Gaul who wants Greek letters comes here, and young Romans too, who find it cheaper than Athens.' },
      { text: 'Since Caesar took the city, the Massiliots have lost their ships and their country, and they talk of nothing else.', from: -48, to: -20 },
    ] },
  // A Latin colony from 181 BC (Livy 40.34.2); the Illyrians' and Noricans' market (Strabo 5.1.8); the amber of the
  // northern sea came down to it overland from Carnuntum (Pliny, Natural History 37.43–45).
  { id: 'aquileia', name: 'Aquileia', region: 'the head of the Adriatic', lies: [[-181, 'gallia_cisalpina']], lon: 13.37, lat: 45.77, open: [[-180, 400]],
    goods: ['iron from Noricum', 'slaves', 'wine and oil for the Danube', 'amber'], stake: 15_000, yield: 0.14,
    touch: ['gallia_cisalpina', 'pannonia', 'illyrians'], ventures: ['amber'],
    near: ['illyrians', 'germans', 'dacians', 'sarmatians'],
    line: 'The colony at the head of the Adriatic, where the roads from the Danube and the amber road from the northern sea come down to the ships.',
    colour: [
      { text: 'The Illyrians and the Noricans bring their iron and their slaves to the market here and take away wine and oil in casks.' },
      { text: 'The amber comes down from the northern sea by the old road, and the craftsmen here carve it into rings and little figures for the ladies of Rome.', from: 14 },
    ] },
  // A Roman colony from 118 BC (Velleius 1.15.5; Cicero, Brutus 160); the greatest market of the province (Strabo
  // 4.1.12); British tin carried thirty days through Gaul on horseback to the Rhône and Narbo (Diodorus 5.22.4, 5.38.5).
  { id: 'narbo', name: 'Narbo', region: 'the Province beyond the Alps', lies: [[-118, 'gallia_transalpina']], lon: 3.0, lat: 43.18, open: [[-118, 400]],
    goods: ['wine', 'British tin overland', 'wool', 'salt fish'], stake: 15_000, yield: 0.14,
    touch: ['gallia_transalpina', 'gauls', 'iberians'], ventures: ['wine_gaul', 'tin_britain'],
    near: ['gauls', 'iberians'], tongue: 'celtic',
    line: 'The colony on the road to Spain, the greatest market of the Province, where the tin from Britain comes down overland to the sea.',
    colour: [
      { text: 'Narbo is the greatest market of the Province: the road to Spain and the road up the Rhône meet here.' },
      { text: 'The British tin comes overland through Gaul on horseback, thirty days, and goes on from here by sea.' },
    ] },
  // Founded by Munatius Plancus in 43 BC (Dio 46.50.4–5); the altar of Rome and Augustus where the delegates of the
  // Gauls met each year, from 12 BC (Suetonius, Claudius 2.1; Dio 54.32.1). The hub of Agrippa's roads to the Rhine and
  // the Ocean (Strabo 4.6.11).
  { id: 'lugdunum', name: 'Lugdunum', region: 'Gaul', lies: [[-43, 'gallia_transalpina']], lon: 4.83, lat: 45.76, open: [[-43, 400]],
    goods: ['wine up the Saône', 'Gallic cloaks and hams', 'pottery', 'grain for the Rhine armies'], stake: 20_000, yield: 0.15,
    touch: ['gallia_transalpina', 'gauls', 'germans'], ventures: ['wine_gaul'],
    near: ['gauls', 'germans'], tongue: 'celtic',
    line: 'The new colony where the Saône meets the Rhône, at the heart of the roads of Gaul.',
    colour: [
      { text: 'Where the two rivers meet, the delegates of all the Gauls gather every year at the altar of Rome and Augustus.', from: -12 },
      { text: 'The Saône brings the wine up and the Rhône takes it down, and every boatman on both rivers owes me money or I owe him.' },
    ] },
  // The town grew up by the bridge after the conquest of AD 43 and was full of traders by 60 (Tacitus, Annals 14.33);
  // the Britons' trade in hides, slaves and hunting dogs, and the dues they paid on it (Strabo 4.5.2–3).
  { id: 'londinium', name: 'Londinium', region: 'Britain', lies: [[43, 'britannia']], lon: -0.09, lat: 51.51, open: [[47, 400]],
    goods: ['tin', 'hides', 'hunting dogs', 'slaves', 'grain for the army'], stake: 20_000, yield: 0.18,
    touch: ['britannia', 'britons', 'caledonians'], pirates: ['Saxon pirates'], ventures: ['tin_britain'],
    near: ['britons', 'caledonians'], tongue: 'celtic',
    line: 'The new town by the bridge over the Tamesis, all timber and traders: the army buys everything, and the Britons sell everything.',
    colour: [
      { text: 'The town is new and all of timber, and full of traders who came with the army: no one here was born here.', to: 75 },
      { text: 'The Britons pay for wine in hunting dogs, hides and slaves, and grumble at the dues.' },
    ] },
  // Refounded by Caesar as a colony in 44 BC (Strabo 8.6.23; Pausanias 2.1.2); ships hauled over the Isthmus (Strabo
  // 8.2.1); the colonists dug the old graves for bronzes and sold them in Rome (Strabo 8.6.23). Corinthian bronze was
  // prized above silver (Pliny, Natural History 34.6–8), and Corinth's lamp-makers sold all over Greece.
  { id: 'corinth', name: 'Corinth', region: 'the Isthmus', lies: [[-44, 'macedonia']], lon: 22.88, lat: 37.91, open: [[-44, 400]],
    goods: ['Corinthian bronze', 'lamps', 'pottery', 'wine'], stake: 25_000, yield: 0.15,
    touch: ['macedonia', 'macedon'], pirates: ['Gothic sea-raiders'],
    near: ['macedon', 'achaeans', 'thracians', 'goths'], tongue: 'greek',
    line: 'Caesar\'s new colony on the old site, between two seas: cargoes are hauled across the Isthmus on rollers, and the market never sleeps.',
    colour: [
      { text: 'Ships are hauled over the Isthmus on the stone road on rollers, cargo and all, to spare them the voyage round Malea.' },
      { text: 'The colonists dig in the old graves for bronze vases and sell them in Rome as Corinthian work.', to: 0 },
    ] },
  // Tyre under Rome from Pompey's settlement, a free city; the purple works and the tall houses of the island town
  // (Strabo 16.2.23).
  { id: 'tyre', name: 'Tyre', region: 'Phoenicia', lies: [[-64, 'syria']], lon: 35.2, lat: 33.27, open: [[-64, 400]],
    goods: ['purple dye', 'glass', 'cedar', 'Syrian cloth'], stake: 30_000, yield: 0.15,
    touch: ['syria', 'judaea', 'parthia', 'persia'],
    near: ['judaea', 'nabataeans', 'parthia', 'persia', 'palmyra', 'ptolemies'], tongue: 'greek',
    line: 'The old Phoenician city on its island, rich on the purple that dyes a senator\'s stripe.',
    colour: [
      { text: 'The dye-works make the whole town stink of rotting shellfish, and the purple sells for more than silver.' },
      { text: 'The houses here are built taller than in Rome, storey on storey, for want of room on the island.' },
    ] },
  // Palmyra under Rome from Tiberius (Germanicus' visit, AD 17–19); its caravans to the Euphrates, honoured by its
  // council; the tariff of AD 137 on a stone in its market. Aurelian took it in 272, and when it rose again and killed
  // his garrison he came back and destroyed it in 273 (Zosimus 1.60–61; Historia Augusta, Aurelian 31).
  { id: 'palmyra', name: 'Palmyra', region: 'the Syrian desert', lies: [[19, 'syria'], [260, 'palmyra'], [274, 'syria']], prov: 'syria', lon: 38.27, lat: 34.55, open: [[19, 272]],
    goods: ['silk', 'pepper', 'pearls from the Gulf', 'camels'], stake: 35_000, yield: 0.2,
    touch: ['syria', 'parthia', 'persia', 'palmyra'], ventures: ['palmyra_caravan'], // the caravans (data/trades.ts, R493)
    near: ['palmyra', 'parthia', 'persia', 'armenia', 'nabataeans'], tongue: 'aramaic',
    line: 'The caravan city in the desert between Rome and Parthia: silk and pepper come in from the Euphrates, and every load pays the tax at the gate.',
    colour: [
      { text: 'The caravans come in from the Euphrates with silk and pepper, and the council puts up a statue to every caravan-leader who brings one home safe.' },
      { text: 'The town lives on the tax at the gate: every camel-load, every slave, every jar of oil has its rate, written on a stone in the market.', from: 137 },
    ] },
  // Petra, where Athenodorus found many Romans and other foreigners living, always at law with each other while the
  // Nabataeans never were (Strabo 16.4.21, 16.4.26); Rome dealt with the Nabataeans from 65 BC, and Trajan annexed the
  // kingdom in 106 (Dio 68.14.5).
  { id: 'petra', name: 'Petra', region: 'the Nabataean kingdom', lies: [[-218, 'nabataeans'], [106, 'syria']], prov: 'syria', lon: 35.44, lat: 30.33, open: [[-62, 105]],
    goods: ['frankincense and myrrh', 'bitumen from the Dead Sea', 'spices', 'camels'], stake: 35_000, yield: 0.2,
    touch: ['nabataeans', 'judaea', 'syria'],
    near: ['nabataeans', 'judaea', 'arabia_felix', 'ptolemies'], tongue: 'aramaic',
    line: 'The Nabataean kings\' city cut in the rock, where the incense road from the south comes in.',
    colour: [
      { text: 'There are more Romans and other foreigners in the market here than Nabataeans; we are forever at law with each other, and the Nabataeans never are.' },
      { text: 'The incense comes up from the south on camels, and the king\'s men count every bag.' },
    ] },
  // The Red Sea port under the prefects of Egypt (Pliny, Natural History 6.102–104: the summer wind carries the ships
  // across to India in forty days; Strabo 2.5.12: 120 ships a year from Myos Hormos).
  { id: 'berenice', name: 'Berenice', region: 'the Red Sea', lies: [[-30, 'aegyptus']], lon: 35.48, lat: 23.91, open: [[-25, 400]],
    goods: ['pepper', 'pearls', 'Indian cotton', 'ivory'], stake: 40_000, yield: 0.2,
    touch: ['aegyptus', 'kush', 'arabia_felix'], ventures: ['east_luxuries'],
    near: ['india', 'arabia_felix', 'kush', 'nabataeans'], tongue: 'greek',
    line: 'The Red Sea port where the India ships wait for the summer wind: pepper, pearls and ivory come in.',
    colour: [
      { text: 'The ships wait here for the wind, which turns in the summer and carries them across the open sea to India in forty days.' },
      { text: 'The pepper comes in by the shipload, and the agents of every house in Alexandria fight over it on the quay.' },
    ] },
  // The Bosporan kingdom, Rome's friend from 63 BC (Appian, Mithridatic Wars 113); its grain trade (Strabo 7.4.6); the
  // strait froze so hard that Mithridates' general beat the barbarians on the ice (Strabo 7.3.18).
  { id: 'panticapaeum', name: 'Panticapaeum', region: 'the Bosporus', lies: [[-63, 'bosporus']], prov: 'asia', lon: 36.47, lat: 45.35, open: [[-63, 330]],
    goods: ['grain from the steppe', 'salt fish', 'hides', 'slaves'], stake: 25_000, yield: 0.16,
    touch: ['bosporus', 'sarmatians', 'goths'], pirates: ['Gothic sea-raiders'], ventures: ['grain_euxine'], // Bosporan grain (data/trades.ts, R493)
    near: ['bosporus', 'sarmatians', 'goths', 'caucasus', 'pontus'], tongue: 'greek',
    line: 'The Bosporan kings\' city on the strait, where the grain of the steppe goes to sea.',
    colour: [
      { text: 'The grain comes down the rivers from the steppe, and the royal ships carry it to every city of the Euxine and beyond.' },
      { text: 'In winter the strait freezes so hard that wagons cross it, and they tell of a cavalry fight once fought on the ice.' },
    ] },
  // The Carnutes' town on the Liger, where Roman citizens had settled to trade under Caesar's war, Fufius Cita his grain
  // officer among them (Caesar, Gallic War 7.3); the druids met each year in the Carnutes' country (6.13.10).
  { id: 'cenabum', name: 'Cenabum', region: 'the country of the Carnutes', lies: [[-58, 'gallia_transalpina']], lon: 1.9, lat: 47.9, open: [[-57, -53]],
    when: (s) => s.world.wars.some((w) => w.hist === 'gaul'),
    goods: ['grain for the legions', 'hides', 'slaves taken in the war'], stake: 15_000, yield: 0.16,
    // he lives off Caesar's war, so the war itself does not cut his trade: its danger is the day of the Carnutes
    touch: [],
    near: ['gauls', 'germans', 'britons'], tongue: 'celtic',
    line: 'The Carnutes\' town on the Liger, deep in Gaul, where traders follow Caesar\'s legions to buy grain and sell what the war takes.',
    colour: [
      { text: 'The druids of all Gaul meet in the Carnutes\' forests once a year, and the Carnutes look at us as if we were already in the ground.' },
      { text: 'The army buys every sack of grain we can find, and pays in silver; Caesar\'s grain officer has us all on his books.' },
    ] },
  // Trapezus, Roman since Nero took in the kingdom of Polemon (AD 64), the port of the Euxine fleet and the start of the
  // road to Armenia (Arrian, Periplus 1–2, 16); where Xenophon's Ten Thousand came down to the sea (Anabasis 4.8.22).
  { id: 'trapezus', name: 'Trapezus', region: 'the Euxine coast', lies: [[64, 'asia']], lon: 39.72, lat: 41.0, open: [[64, 400]],
    goods: ['Pontic timber', 'nuts and salt fish', 'supplies for the frontier', 'Armenian horses'], stake: 20_000, yield: 0.14,
    touch: ['armenia', 'goths', 'caucasus'], pirates: ['Gothic sea-raiders'],
    near: ['armenia', 'caucasus', 'albania', 'goths', 'bosporus', 'parthia', 'persia'], tongue: 'greek',
    line: 'The port of the Euxine fleet, where the road to Armenia begins: timber, salt fish and the frontier\'s supplies.',
    colour: [
      { text: 'The harbour is the fleet\'s, and the road to Armenia starts here: every soldier on the frontier passes through.' },
      { text: 'They tell the story here of how Xenophon\'s Ten Thousand came down from the mountains and saw the sea.' },
    ] },
];

export const EMPORIUM_BY_ID: Record<string, Emporium> = Object.fromEntries(EMPORIA.map((e) => [e.id, e]));

/** How the Italians of a city died or were carried off: killed on a day fixed beforehand, a sack with captives for the
 *  slave market, a pirates' raid, an earthquake, a people driven off into a king's country. */
export type CladesKind = 'massacre' | 'sack' | 'pirates' | 'quake' | 'deport';

/** A disaster on a dated day in a city where Italians traded. Only a man of the house who is there that day is in it. */
export interface Clades {
  id: string;
  city: string;
  year: number;
  /** 0 January … 11 December */
  month: number;
  kind: CladesKind;
  /** who did it, for the petition afterwards: a king or people, pirates, the earth, or Rome's own soldiers */
  by: 'king' | 'pirates' | 'nature' | 'rome';
  /** a great war's chapter it follows (data/histwars.ts): it comes when that chapter is fought (and `lag` months after),
   *  and never if the war passes without it */
  after?: { war: string; chapter: string };
  lag?: number;
  /** a dated line of data/foreignNews.ts that must have been heard first (Rome's own news of the same day) */
  heard?: string;
  /** it happens only while this holds (no sack of Palmyra by Caesar's soldiers when the player is Caesar) */
  ok?: (s: GameState) => boolean;
  title: string;
  text: (s: GameState) => string;
  /** his chance to come out of it alive if no one helps */
  base: (s: GameState) => number;
}

const vespersWon = (s: GameState): boolean => s.sflags.hwc_mithridates_vespers === 'won';

export const CLADES: Clades[] = [
  // Sallust, Jugurtha 26.1–3: the Italians who defended the walls persuaded Adherbal to surrender on terms; Jugurtha had
  // him tortured to death and killed all the grown Numidians and the traders, as each was found armed. The month is
  // engine/jugurtha.ts's (its stage g112).
  { id: 'cirta', city: 'cirta', year: -112, month: 9, kind: 'massacre', by: 'king',
    title: 'Cirta has fallen',
    text: () => 'A ship from Utica brings the news. Cirta has surrendered to Jugurtha: the Italians who held its walls for Adherbal talked him into giving up the town on the promise of his life. Jugurtha had Adherbal tortured to death, and his soldiers killed every grown Numidian in the town and every Italian trader they could find.',
    base: () => 0.15 },
  // Appian, Mithridatic Wars 22–23 (the secret letters, the one day, the Ephesians dragging the Italians from the statue of
  // Artemis); Plutarch, Sulla 24.4 (150,000 dead); Valerius Maximus 9.2 ext. 3 (80,000). The day is the chapter's
  // (data/histwars.ts mithridates 'vespers'): where the governor warned the Italians in time, more of them lived.
  { id: 'ephesus', city: 'ephesus', year: -88, month: 0, kind: 'massacre', by: 'king', after: { war: 'mithridates', chapter: 'vespers' },
    title: 'One day in Asia',
    text: (s) => (vespersWon(s)
      ? 'Word comes from Asia. King Mithridates sent secret letters to every city of the province: on one day, every Roman and Italian among them was to be killed. Warned in time, many got into the fortified towns; but Ephesus opened its gates to the king, and the Ephesians dragged the Italians who had fled to Artemis from the goddess\'s own statue.'
      : 'Word comes from Asia, and it is the worst word in living memory. On one day, on King Mithridates\' secret orders, the cities of the province fell on every Roman and Italian among them: men, women and children, freedmen and slaves. At Ephesus they dragged those who had fled to Artemis from the goddess\'s own statue and killed them there.'),
    base: (s) => (vespersWon(s) ? 0.55 : 0.15) },
  // Appian, Mithridatic Wars 28 (Archelaus took Delos and killed 20,000 men, most of them Italians); Pausanias 3.23.3–5
  // (Menophanes, the king's general, killed the foreigners and the Delians, carried off the women and children and razed
  // the town). After the day in Asia, a season later.
  { id: 'delos', city: 'delos', year: -88, month: 8, kind: 'sack', by: 'king', after: { war: 'mithridates', chapter: 'vespers' }, lag: 3,
    title: 'Delos burns',
    text: () => 'The king\'s fleet has fallen on Delos. The island had no walls and no garrison: the Italians were killed where they stood, twenty thousand men they say, and the women and children carried off to be sold. The temples have been stripped and the town burned.',
    base: () => 0.25 },
  // Phlegon of Tralles, fragment 12 (Jacoby 257 F 12): in 69 BC the pirate Athenodorus took Delos, sold its people as
  // slaves and despoiled the shrines. The sources give the year: the month is the sailing season's.
  { id: 'delos_pirates', city: 'delos', year: -69, month: 5, kind: 'pirates', by: 'pirates',
    title: 'Pirates at Delos',
    text: () => 'Pirates have raided Delos. A squadron under one Athenodorus came in at dawn, burned the warehouses, stripped the shrines and carried off everyone they could catch, to sell or to ransom.',
    base: () => 0.45 },
  // Caesar, Gallic War 7.3: on a day fixed beforehand the Carnutes, under Gutruatus and Conconnetodumnus, came into
  // Cenabum and killed the Roman citizens who had settled there to trade, Gaius Fufius Cita among them; the news was
  // shouted across the fields and reached the Arverni by nightfall. The day is the chapter's (gaul 'revolt').
  { id: 'cenabum', city: 'cenabum', year: -52, month: 0, kind: 'massacre', by: 'king', after: { war: 'gaul', chapter: 'revolt' },
    title: 'Dawn at Cenabum',
    text: () => 'On a day fixed beforehand, at dawn, the Carnutes came into Cenabum and killed every Roman citizen there who had settled in the town to trade, Caesar\'s own grain officer among them. By nightfall the news had been shouted from field to field across Gaul.',
    base: () => 0.15 },
  // Tacitus, Annals 14.33: Suetonius Paulinus marched through Londinium and left it, taking those who could keep up;
  // those who stayed were killed, for the Britons took no prisoners and sold none, but hanged, burned and crucified;
  // 70,000 citizens and allies died in the three towns. The month follows engine/britannia.ts (the revolt in AD 60).
  { id: 'londinium', city: 'londinium', year: 60, month: 5, kind: 'massacre', by: 'king',
    title: 'Londinium abandoned',
    text: () => 'Britain has risen under Boudica, queen of the Iceni. The governor marched his army through Londinium and left it to her, for he had too few men to hold it; those who could keep up went with the column. The Britons take no prisoners and sell none, they say: they hang, burn and crucify.',
    base: () => 0.3 },
  // Dio 68.24–25: the earthquake at Antioch while Trajan wintered there for his war, the city full of soldiers and
  // petitioners; the consul Pedo killed; survivors dug out alive for days. Malalas 11.8 gives 13 December 115.
  { id: 'antioch_quake', city: 'antioch', year: 115, month: 11, kind: 'quake', by: 'nature',
    title: 'The earth at Antioch',
    text: (s) => `In the winter dark, Antioch has been shaken down. The earth heaved for days; whole streets fell into their cellars${s.world.wars.some((w) => w.hist === 'parthia2') ? ', and the city was full of soldiers wintering for the war, and of men come to petition Caesar' : ''}. Survivors are still being dug out of the ruins alive.`,
    base: () => 0.5 },
  // Res Gestae Divi Saporis (Antioch taken and burned, its people carried off into Persia); Ammianus 23.5.3 (the
  // theatre). Rome's news of it is data/foreignNews.ts antioch_sacked, heard in the same month.
  { id: 'antioch_persians', city: 'antioch', year: 253, month: 4, kind: 'deport', by: 'king', heard: 'antioch_sacked',
    title: 'The Persians at Antioch',
    text: () => 'The Persians have taken Antioch. They came on the city while the people were at the theatre, burned it, and drove its people away eastward in long columns, to be settled in the King of Kings\' own country.',
    base: () => 0.35 },
  // Zosimus 1.33: the Goths came over the sea in boats and took Trapezus, though its walls were double and its garrison
  // large, for the soldiers were drunk and careless; they climbed in by night, killed and carried off. The year with
  // most accounts; the month is the sailing season's.
  { id: 'trapezus', city: 'trapezus', year: 257, month: 7, kind: 'sack', by: 'king',
    title: 'Boats on the Euxine',
    text: () => 'The Goths have come over the sea in boats and taken Trapezus. The walls were double and the garrison large, but the soldiers were drunk and asleep; the raiders climbed in by night, and have carried off the ships, the treasure and every man they could catch.',
    base: () => 0.3 },
  // Zosimus 1.61; Historia Augusta, Aurelian 31: the Palmyrenes rose again and killed the garrison of six hundred
  // archers; Aurelian came back and gave the city to his soldiers. Only after the legions' first taking of it is heard
  // (data/foreignNews.ts palmyra_falls), and never while the player himself is Caesar.
  { id: 'palmyra', city: 'palmyra', year: 273, month: 3, kind: 'sack', by: 'rome', heard: 'palmyra_falls',
    ok: (s) => s.princepsId !== s.playerId,
    title: 'Palmyra given to the soldiers',
    text: () => 'Palmyra has risen again and killed the garrison Rome left there, and the legions have come back. This time Caesar has given the city to his soldiers: the caravan-leaders\' statues are pulled down in the colonnades, and the soldiers are selling what they take in the street.',
    base: () => 0.35 },
];

export const CLADES_BY_ID: Record<string, Clades> = Object.fromEntries(CLADES.map((c) => [c.id, c]));

/** The freedmen's own names, Greek and eastern, as slaves of the house were called before they were freed. */
export const FREEDMAN_NAMES = ['Eros', 'Philargyrus', 'Hermias', 'Diodotus', 'Philodamus', 'Nicephorus', 'Apollonius', 'Dionysius', 'Heracleides', 'Menophilus', 'Antiochus', 'Hilarus', 'Pamphilus', 'Demetrius', 'Zosimus', 'Onesimus', 'Theophilus', 'Alexander'];
/** A freedman's son was born free and took a Latin name (Horace's father was a freedman; Horace was Quintus Horatius
 *  Flaccus). */
export const SON_NAMES = ['Felix', 'Rufus', 'Secundus', 'Celer', 'Severus', 'Primus', 'Saturninus', 'Fortunatus', 'Proculus', 'Faustus'];
/** A wife of the place, by the tongue of its market: Greek names from the inscriptions; Punic Arishat and Batbaal
 *  (Carthaginian stelae); Celtic Tancorix and Senovara (inscriptions of Britain and Gaul); Palmyrene Aqmat and Hagar
 *  (the funerary busts of Palmyra). */
export const WIFE_NAMES: Record<string, string[]> = {
  greek: ['Myrrhine', 'Tryphaena', 'Apollonia', 'Chrysis', 'Melissa', 'Philaenis'],
  punic: ['Arishat', 'Batbaal'],
  celtic: ['Tancorix', 'Senovara'],
  aramaic: ['Aqmat', 'Hagar'],
  latin: ['Tertia', 'Rufina', 'Paulla'],
};
/** Italian traders abroad: the Granii and Avianii of Puteoli, the Seii, the Cossutii (names of the inscriptions of
 *  Delos and of Cicero's letters). */
export const ITALIAN_NAMES = ['Gaius Seius of Puteoli', 'Lucius Aufidius of Brundisium', 'Numerius Granius of Puteoli', 'Marcus Minatius of Ostia', 'Gnaeus Vibius of Capua', 'Publius Annius of Puteoli', 'Quintus Avianius of Puteoli', 'Decimus Cossutius of Puteoli'];
