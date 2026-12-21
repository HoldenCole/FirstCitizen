// The ways of the courts beyond the frontier, as a Roman exile would meet them at the king's table (engine/abroad.ts,
// the chapter of a refuge in exile, R440). Each line says what the sources say of that court's table, its customs or
// its king, and holds only in the years, or under the ruler, its source describes; a court with no line of its own is
// described by its kind. Their gods come from data/powers.ts, cut to the words that hold in any year.
import { POWER_DEFS } from './powers';
import type { GameState } from '../engine/types';

/** A custom of a court: `ok` says when it holds (the year, and the ruler reigning now by the game's own count). */
export interface CourtWay { ok?: (s: GameState, ruler: string) => boolean; t: string }

export const COURT_WAYS: Record<string, CourtWay[]> = {
  // from Athenodorus, Strabo's friend, who lived at Petra (Strabo 16.4.21, 16.4.26)
  nabataeans: [{ t: 'At Petra the king dines his companions in companies of thirteen, with two singing girls to each company; no man drinks more than eleven cups, each from a different golden cup, and the king serves his guests with his own hand. He gives account of his reign before the assembly of his people, and the minister who runs his kingdom he calls his brother.' }],
  // Posidonius in Athenaeus 4.152f–153a; what the nobles despised in a king raised in Rome (Tacitus, Annals 2.2)
  parthia: [{ t: 'The men the King of Kings calls his friends do not recline beside him: they sit on the ground below his high couch and eat what he hands down to them, and a friend who displeases him is beaten with rods and then bows to the man who beat him. The nobles live on horseback, and a king who would rather be carried in a litter, or keep Greek companions about him, is despised for it.' }],
  // Ammianus 23.6.81
  persia: [{ t: 'The magi keep the sacred fires and the law, and the law of the Persians is feared above everything: it is harshest on the ungrateful and the deserter, and under some of its rules a whole family dies for one man\'s crime.' }],
  armenia: [
    // Plutarch, Lucullus 21 (Tigranes called himself King of Kings: Lucullus 14)
    { ok: (_s, r) => r === 'Tigranes II', t: 'Kings wait on Tigranes, who calls himself King of Kings: four of them run beside his horse in short tunics when he rides, and stand by his throne with their hands clasped when he gives audience, the posture of slaves.' },
    // Plutarch, Crassus 33
    { ok: (_s, r) => r === 'Artavasdes II', t: 'The king writes tragedies and histories in Greek, and Greek actors play Euripides at his feasts.' },
  ],
  ptolemies: [
    // Strabo 17.1.8
    { t: 'The palaces take up a quarter of Alexandria, and within their walls the Museum keeps its scholars at the royal cost, dining together in a common hall. The court is Greek in its speech and in its quarrels.' },
    // Strabo 17.1.11
    { ok: (_s, r) => r === 'Ptolemy XII', t: 'The king plays the pipes for the choruses at his own feasts and holds contests in the palace, and Alexandria calls him the Piper for it.' },
  ],
  seleucids: [
    // Strabo 16.2.6
    { t: 'The court takes its pleasure in the grove of Daphne outside Antioch, among laurels and springs, around the temple of Apollo.' },
    // Polybius 26.1.5–6
    { ok: (_s, r) => r === 'Antiochus IV', t: 'The king, who spent years in Rome as a hostage, goes about the market in a toga as he saw candidates do there, shaking hands and asking for votes for offices that do not exist in Antioch.' },
  ],
  pontus: [
    // Polybius 5.43.2
    { t: 'Its kings claim descent from one of the seven Persians who put Darius on his throne, and the court is Persian in its blood and Greek in its speech.' },
    // Pliny, Natural History 7.88, 25.6
    { ok: (_s, r) => r === 'Mithridates VI', t: 'The king speaks the tongues of all the twenty-two peoples he rules and hears each without an interpreter, and he takes a little poison every day against the day someone gives him a great deal.' },
  ],
  bithynia: [
    // Hannibal at Prusias' court, 187–183 BC: his house had seven ways out (Livy 39.51), and he fought the king's war at
    // sea against Eumenes (Nepos, Hannibal 10–11); the years he came are a guess from Livy's order of events
    { ok: (s) => s.year >= -187 && s.year <= -184, t: 'Another exile already lives at this court: Hannibal of Carthage, who commands the king\'s ships against Eumenes and keeps seven ways out of his house, some of them hidden.' },
    // 167 BC (Polybius 30.18; Livy 45.44)
    { ok: (s, r) => r === 'Prusias II' && s.year >= -167, t: 'The king once met Roman envoys with his head shaved and a freedman\'s cap on it, and called himself the freedman of the Roman people.' },
  ],
  galatians: [
    // Strabo 12.5.1
    { ok: (_s, r) => r !== 'Deiotarus' && r !== 'Amyntas', t: 'The twelve tetrarchs of the three tribes and their council of three hundred meet at the oak sanctuary to judge cases of murder, and the tetrarchs judge everything else themselves.' },
    // Cicero, On Divination 1.26
    { ok: (_s, r) => r === 'Deiotarus', t: 'The king does nothing and goes nowhere without first watching the birds: he once turned back from a journey at the flight of an eagle, and the room he would have slept in fell in that night.' },
  ],
  // Cicero, Letters to Atticus 6.1.3, of Ariobarzanes III in 50 BC
  cappadocia: [{ ok: (s) => s.year >= -56 && s.year <= -48, t: 'The court is poor and in debt to Romans: Pompey\'s agents take thirty-three talents a month from the king\'s revenues, and it does not cover the interest.' }],
  // the law Antiochus I cut on his mountain tomb (OGIS 383)
  commagene: [{ ok: (_s, r) => r === 'Antiochus I', t: 'Every month, on the king\'s birthday and on the day he took the throne, the priests on his mountain put on Persian dress and the people are feasted with wine at the king\'s cost.' }],
  // Tacitus, Histories 5.4–5
  judaea: [{ t: 'The table keeps the Law of the Jews: no pork, nothing offered to idols, no work on the seventh day, and they eat apart from strangers.' }],
  numidia: [
    // Polybius 36.16
    { ok: (_s, r) => r === 'Masinissa', t: 'The king lives like one of his horsemen: he can sit a horse a day and a night, and stand a whole day without moving.' },
    // Sallust, Jugurtha 6
    { ok: (_s, r) => r !== 'Masinissa', t: 'The nobles hunt lions and throw the javelin from horseback, and a prince is judged by how he rides.' },
  ],
  // Pliny, Natural History 5.16, 5.20
  mauri: [{ ok: (_s, r) => r === 'Juba II', t: 'The king is a scholar who writes books in Greek on Libya, Arabia and the theatre, more famous for his learning than for his kingdom, and he has renamed his capital Caesarea.' }],
  // the dinner of Seuthes (Xenophon, Anabasis 7.3.21–33)
  thracians: [{ t: 'At the king\'s dinner the guests sit in a ring at low tables heaped with bread and meat; each guest brings the king a gift, the wine goes round in horns, and there is dancing between the cups.' }],
  dacians: [
    // Strabo 7.3.5
    { t: 'The king\'s first counsellor is a priest, and the god Zalmoxis is honoured on a holy mountain where the priest lives apart.' },
    // Decaeneus, in Burebista's years (Strabo 7.3.11)
    { ok: (s) => s.year >= -60, t: 'At a priest\'s word the Dacians once cut down their vines.' },
  ],
  // Livy 40.6
  macedon: [{ t: 'Each spring the army is purified by marching between the two halves of a dog cut in two, and the king\'s companions hunt with him in the royal forests.' }],
  // Eumenes II's library (Strabo 13.4.2; Pliny, Natural History 13.70)
  pergamon: [{ ok: (s) => s.year >= -190, t: 'The kings collect books as other kings collect horses, and their library rivals the one at Alexandria.' }],
  // Aristotle, Politics 2.11 (1272b); Livy 30.7.5
  carthage: [{ t: 'The city is governed by its council of elders and two magistrates chosen each year, the sufetes, who are as consuls to them, and its citizens dine at the common tables of their clubs.' }],
  // Strabo 10.4.16, 10.4.20
  cretans: [{ t: 'The men eat together at the common messes the cities pay for, and the boys sit on the ground beside them and serve their elders.' }],
  // R471, the Greek cities and leagues of data/powersGraecia.ts. Massilia's six hundred, its fifteen and its three, and
  // its laws set up in public (Strabo 4.1.5); the weapons left at the gate and the hemlock kept for those who can show the
  // council cause to die (Valerius Maximus 2.6.7)
  massilia: [
    { t: 'The city is governed by a council of six hundred who sit for life, with fifteen of them to manage its business and three to preside, and its laws are set up in the marketplace for anyone to read.' },
    { t: 'A stranger leaves his weapons with the guards at the gate until he goes, and the council keeps a cup of hemlock for any citizen who can show the six hundred good reason to be allowed to die.' },
  ],
  // Hiero's plain ways and his grandson's purple, diadem, guards and four white horses (Livy 24.5.3–5); the palace on
  // Ortygia, the island within the walls (Cicero, Verrines 2.4.117–118; Strabo 6.2.4)
  syracuse: [
    { ok: (_s, r) => r === 'Hiero II', t: 'The old king dresses like any citizen and goes about without a guard, as he has for fifty years.' },
    { ok: (_s, r) => r === 'Hieronymus', t: 'The boy king wears the purple and the diadem, goes nowhere without his armed guards, and sometimes drives out of the palace behind four white horses, as the tyrant Dionysius once did.' },
    { t: 'Whoever rules Syracuse lives on Ortygia, the island at the heart of the city, behind a wall of its own.' },
  ],
  // the autumn meeting at Thermum (Polybius 5.8; Strabo 10.3.2); "spoil from spoil" (Polybius 18.4.8–5.2)
  aetolians: [
    { t: 'The League meets every autumn at Thermum, with a fair and a feast around Apollo\'s temple, to choose its general and vote for war or peace.' },
    { t: 'An Aetolian may take spoil from spoil, they say: wherever two others are at war, his ships and his horsemen may plunder both.' },
  ],
  // Polybius 2.37.10–11
  achaeans: [{ t: 'The League has one law, one coinage, one set of weights and measures, and the same magistrates, council and judges in every city, so that the whole Peloponnese lacks only a wall round it to be one city.' }],
  // Strabo 14.2.5
  rhodes: [{ t: 'The rich here feed the poor by an old custom, though the city is no democracy, and the dockyards are so closely guarded that a stranger found inside them without leave is put to death.' }],
  // Zosimus 1.56; Historia Augusta, Thirty Tyrants 30
  palmyra: [{ ok: (_s, r) => r === 'Zenobia', t: 'The queen keeps the Greek philosopher Longinus at her side as a counsellor, and hunts and drinks with her generals like a man.' }],
  // the Iberians of the Caucasus (Strabo 11.3.6)
  caucasus: [{ t: 'The people are divided into four orders: the royal kin, from whom the king and his chief judge are chosen; the priests; the soldiers and farmers; and the common folk, who are the king\'s slaves.' }],
  // the Albanians, east of them down to the Caspian (Strabo 11.4.8)
  albania: [{ t: 'Old age is honoured here above everything, and not only in a man\'s own parents. The dead are never spoken of, and a man\'s silver goes into the grave with him, so that no son is the richer for his father.' }],
  // Strabo 16.4.19
  arabia_felix: [{ t: 'The king may not leave his palace: an old oracle bids the people stone him if he does.' }],
  // Strabo 17.1.54
  kush: [{ ok: (_s, r) => r === 'Amanirenas', t: 'The queen is a woman of a man\'s courage, blind in one eye.' }],
  // Strabo 7.4.4–6
  bosporus: [{ t: 'The court at Panticapaeum rules Greek cities and Scythian horsemen alike, and the grain of its plains feeds the cities of Greece.' }],
  // Posidonius in Athenaeus 4.151e–152d; Diodorus 5.28
  gauls: [{ t: 'In the hall the men sit on skins on the ground before low tables; the bravest claims the thigh of the roast and will fight for it if another does, and bards sing the praises of the house.' }],
  // Tacitus, Germania 22–23
  germans: [{ t: 'Every man eats at his own table; they wash on rising, drink day and night without shame, and settle war, peace and marriages at the feast, to weigh them again sober the next day.' }],
  // Diodorus 5.21.5; Strabo 4.5.2
  britons: [{ t: 'They live in poor houses of reeds and logs, and though they have milk in plenty, some of them do not know how to make cheese.' }],
  // Strabo 3.3.7
  iberians: [{ t: 'The men eat on benches built along the walls, seated by age and rank, while the food is passed round, and between the cups they dance in rings to pipe and horn.' }],
};

/** The customs of a court this year, under this ruler: every line that holds, in order, joined; '' when none does. */
export function courtWays(s: GameState, id: string, ruler: string): string {
  return (COURT_WAYS[id] ?? []).filter((w) => !w.ok || w.ok(s, ruler)).map((w) => w.t).join(' ');
}

/** Words in a power's gods that would tell a man of an earlier year what had not yet happened (Rome fetched the Great
 *  Mother's stone in 204 BC: Livy 29.11; Caesar heard of the druids' British teaching in the 50s BC: Gallic War 6.13;
 *  Antiochus I's statues on his mountain date from after 62 BC), cut before that year; and an author's name, cut always. */
const GODS_CUT: Record<string, [RegExp, number][]> = {
  galatians: [[/, whose sacred stone.*$/, -204]],
  britons: [[/, whose teaching Caesar heard began in Britain/, -54]],
  commagene: [[/, whose colossal statues.*$/, -62]],
  caledonians: [[/, Tacitus believed/, 9999]],
};

/** A power's gods in a phrase for a scene: the first clause of data/powers.ts `gods` (before any semicolon), without
 *  its sources in brackets ("(Strabo 16.4.26)", "(their own inscriptions)"), and without the words that belong to a
 *  later year. */
export function godsIn(id: string, year: number): string {
  let g = (POWER_DEFS[id]?.gods ?? '').split(';')[0].replace(/\s*\([^)]*\)/g, '').trim();
  for (const [re, before] of GODS_CUT[id] ?? []) if (year < before) g = g.replace(re, '');
  return g;
}

/** A power's goods in a phrase: the first clause of one of data/powers.ts `goods`, without its source in brackets
 *  (taken out first: a source has commas of its own, "(Pliny, Natural History 5.76)"). */
export function goodsIn(id: string, i: number): string {
  const list = POWER_DEFS[id]?.goods ?? [];
  if (!list.length) return 'the goods of the country';
  return list[((i % list.length) + list.length) % list.length].replace(/\s*\([^)]*\)/g, '').split(',')[0].trim();
}
