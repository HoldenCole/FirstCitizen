// Rome as judge between kings (Round 464): the quarrels two powers at peace with Rome brought to the Senate, or to
// Caesar, over a strip of land, a will or a pretender's throne, each in the year the sources give it. Both sides' envoys
// call at a senator's door with gifts; the Senate hears them in the Curia, or sends men to judge on the ground; and
// whatever a Roman rules, history's outcome follows (engine/arbitri.ts). Source citations stay in these comments, never
// in the scenes. Pure data: no dice, no state.
//
// - Masinissa and Carthage, five times. 193 BC: Masinissa ravages the Emporia, the coast of the Lesser Syrtis, and
//   makes its towns pay him; Leptis alone paid Carthage a talent a day. Carthage pleads Scipio's boundaries and the
//   leave Masinissa once asked to cross the land after the rebel Aphthir; the Numidians answer with the ox-hide and the
//   right of the stronger. Scipio Africanus, Gaius Cornelius Cethegus and Marcus Minucius Rufus judge on the spot and
//   leave everything undecided, inclining to neither; Scipio alone could have settled it with a nod (Livy 34.62).
//   182 BC: on the spot again, over the land Gala took from Carthage, which Syphax drove him from and gave back to
//   Carthage for his father-in-law Hasdrubal, and from which Masinissa drove the Carthaginians that year; Masinissa
//   fears only the Romans' scruple; the envoys change nothing and refer it undecided to the Senate (Livy 40.17.1–6),
//   which next year has Masinissa keep the peace while he holds the land with a garrison (Livy 40.34.14). 172 BC:
//   seventy towns and forts taken in two years; the Carthaginians lie weeping in the Curia; Gulussa has no
//   instructions and tells of night councils in the temple of Aesculapius; the Senate sends him home to fetch envoys,
//   honours Masinissa but gives no justice as a favour, and keeps the old boundaries (Livy 42.23–24). About 161 BC:
//   the Emporia, the open country taken, Carthage always losing at Rome; it gives up the land and towns and pays five
//   hundred talents for the revenues (Polybius 31.21). 153 BC: the Great Plains and the fifty towns of Tusca; Cato's
//   embassy asks both to submit everything, Masinissa agrees, Carthage will not have Scipio's treaty corrected, and the
//   envoys will not judge in part; they find the country rich and the city full of young men, money and arms (Appian,
//   Punica 68–69; Plutarch, Cato the Elder 26–27), and timber for a fleet (Livy, Periochae 47). Cato's figs and "Carthage
//   must be destroyed" are engine/patresGentes.ts (151 BC), not told here.
// - Prusias II and Attalus II, 156 BC: Prusias sacrifices at the Asclepieum of Pergamon and next day strips the
//   Nicephorium of its statues, Phyromachus' Asclepius among them; Athenaeus, Attalus' brother, comes to Rome, where
//   Antiphilus and Nicomedes deny it (Polybius 32.15–16); Gaius Claudius Centho, Lucius Hortensius and Gaius
//   Aurunculeius go out with Athenaeus (Polybius 33.1); asked to meet Attalus on the border with a thousand horse,
//   Prusias brings his whole army, seizes the envoys' baggage animals and shuts them up in Pergamon (Appian,
//   Mithridatic Wars 3; Polybius 33.7); ten envoys follow, the Senate renounces his friendship, and the peace of 154 BC
//   makes him pay: twenty decked ships and five hundred talents in twenty years (Polybius 33.7, 33.12–13).
// - The Ptolemies and Cyprus. 162 BC: after the division of 163 (Egypt and Cyprus to the elder, Cyrene to the
//   younger), the younger comes to Rome for Cyprus; Canuleius and Quintus, who made the division, speak for the elder's
//   envoy Menyllus of Alabanda; the Senate gives the younger Cyprus and sends Titus Torquatus and Gnaeus Merula to put
//   him in it without war, and the elder promises and refuses (Polybius 31.10, 31.17–20). 154 BC: the younger shows
//   the Senate his scars; the elder's envoys Neolaides and Andromachus are ordered out; five envoys under Merula and
//   Lucius Thermus, each with a quinquereme, go to restore him (Polybius 33.11); the elder takes him at Lapethus, spares
//   him, gives him gifts beyond the treaty, grain every year and the promise of his daughter (Polybius 39.7; Diodorus
//   31.33), and keeps Cyprus.
// - The false Ariarathes, about 96 BC: Nicomedes III finds a handsome boy and sends Queen Laodice to swear that
//   Ariarathes had three sons; Mithridates sends Gordius to swear that his boy is the son of the Ariarathes who fell for
//   Rome against Aristonicus; the Senate takes Cappadocia from Mithridates and Paphlagonia from Nicomedes and declares
//   both peoples free, and the Cappadocians, who want a king, are let have Ariobarzanes (Justin 38.1–2; Strabo 12.2.11).
// - Herod and Syllaeus before Augustus, 9–8 BC: robbers of Trachonitis sheltered by Syllaeus, the sixty talents lent
//   to Obodas, the hearing before the governors Saturninus and Volumnius, Herod's march on the fort of Raepta with
//   their leave; Syllaeus in black tells Augustus that two thousand five hundred Arabs were killed, Augustus asks only
//   whether Herod led an army and writes that he will use him as a subject now; Nicolaus of Damascus accuses Syllaeus
//   (the death of Obodas, debts, adulteries), answers for Herod (twenty-five dead), and Syllaeus, asked how many,
//   falters; he is condemned, sent home first to pay, Augustus is reconciled with Herod and confirms Aretas (Josephus,
//   Antiquities 16.271–299, 16.335–355). Syllaeus was later beheaded at Rome (Strabo 16.4.24).
// Rome's legates between kings at war (engine/legatiRegum.ts: Libyssa 183 BC, Pharnaces 182 BC, Petra AD 37) are not
// told again here.

/** Where the quarrel is heard: men sent to the ground, the Senate in the Curia, or Caesar among his friends. */
export type Venue = 'ground' | 'senate' | 'caesar';
/** What a Roman can rule: for one side, divide it, or leave it undecided. */
export type Ruling = 'a' | 'b' | 'split' | 'none';
export const RULINGS: Ruling[] = ['a', 'b', 'split', 'none'];

export interface ArbSide {
  /** the power whose quarrel it is (data/powers.ts) */
  power: string;
  /** the ruler its list must show that year, or none for a city without one (Carthage) */
  king?: string;
  /** a man of the royal house with no court of his own in the lists (the younger Ptolemy, Syllaeus): his own regard
   *  moves (engine/exteri.ts), not a court's, and the side's people have no attitude to move */
  person?: boolean;
  /** how the scenes name the side: 'King Masinissa', 'the Carthaginians' */
  who: string;
  /** the envoy at the door, as the record of people known abroad keeps him */
  envoy: string;
  /** his role in that record (an envoy unless said) */
  role?: 'envoy' | 'king';
  she?: boolean;
  /** the court the envoy's record belongs to, when it is not the side's own (Gordius was a Cappadocian) */
  recordPower?: string;
  /** the gift he leaves, and what it is worth in denarii */
  gift: string;
  worth: number;
}

export interface Hearing {
  id: string;
  year: number;
  /** the month the envoys come to the door (0 January … 11 December) */
  month: number;
  venue: Venue;
  /** what the quarrel is over, for the hints and the lines */
  over: string;
  a: ArbSide;
  b: ArbSide;
  /** the side in possession: a quarrel left undecided leaves it what it holds */
  holder: 'a' | 'b';
  /** the war of data/rivalries.ts that must be fought for the hearing to come (Prusias' war on Attalus) */
  needsWar?: string;
  /** a hearing on the ground: where the envoys go, how they say they were there, the months to get there, and the
   *  months away from Rome in all */
  groundTo?: string;
  at?: string;
  reach?: number;
  away?: number;
  /** the scenes' titles; '{Caesar}' is the reigning Caesar's name */
  titles: { door: string; seat?: string; rule: string };
  /** the scenes. In them and in the labels and results, '{Scipio}' and '{Scipio's}' are the man who set Carthage's terms
   *  after Zama: Scipio, as history has it, or you if you won Zama in his place (engine/arbitri.ts fill, Round 481) */
  door: string;
  seat?: string;
  rule: string;
  /** a man of history among the envoys (data/contemporaries.ts): while he lives, the seat and the ruling add a
   *  sentence about him, and the line for everyone else names him. `won`: the lines name him for a day of a great war
   *  (data/histwars.ts) and hold only while this game kept it as history did: Scipio, called Africanus for Zama, is not
   *  named so where you won Zama in his place (Round 481; data/histwars.ts asHistory) */
  npc?: { hist: string; seat?: string; rule?: string; told?: string; won?: { war: string; chapter: string } };
  labels: Record<Ruling, string>;
  /** what you do, in the result */
  results: Record<Ruling, string>;
  /** what you did, for the chronicle, the kings' records and the later lines ("judged the Emporia for the Senate and
   *  found them King Masinissa's") */
  deeds: Record<Ruling, string>;
  /** history's own ruling */
  history: Ruling;
  /** what follows, whatever you rule: history's outcome */
  follows: string;
  /** the line for a man who was not there, or not chosen */
  told: string;
  /** the kings the envoys meet on the ground, for the record of people known abroad */
  met?: { power: string; name: string }[];
  /** a court that is not a side but is touched by the ruling (King Aretas, whose envoys accuse Syllaeus): its regard */
  also?: { power: string; d: Record<Ruling, number> };
  /** Caesar's opinion of you, for each ruling given before him */
  caesar?: Record<Ruling, number>;
  /** the sides' regard and attitude where they differ from the usual rule (engine/arbitri.ts ARBITRI) */
  deltas?: Partial<Record<Ruling, { ra?: number; rb?: number; aa?: number; ab?: number }>>;
}

const NUMIDIA = (envoy: string, gift: string, worth: number): ArbSide => ({ power: 'numidia', king: 'Masinissa', who: 'King Masinissa', envoy, gift, worth });
const CARTHAGE = (envoy: string, gift: string, worth: number): ArbSide => ({ power: 'carthage', who: 'the Carthaginians', envoy, gift, worth });

export const ARBITRIA: Hearing[] = [
  // Livy 34.62 (193 BC)
  {
    id: 'emporia_193', year: -193, month: 3, venue: 'ground', over: 'the Emporia', holder: 'a',
    groundTo: 'Africa', at: 'in the Emporia', reach: 2, away: 6,
    // the Numidian and Carthaginian envoys of 193 BC are not named: names of their peoples (engine/hospites.ts)
    a: NUMIDIA('Zelalsan', 'two Numidian horses with silver trappings', 4000),
    b: CARTHAGE('Hanno', 'a cloak of Tyrian purple and a silver dish of Carthaginian work', 4000),
    titles: { door: 'Two Embassies from Africa', seat: 'Judges for Africa', rule: 'Judging the Emporia' },
    door: `Carthage has sent envoys to complain of King Masinissa. His horsemen have ridden into the Emporia, the rich coast of the Lesser Syrtis, laid waste the open country and made its towns pay him tribute; Leptis alone pays Carthage a talent a day. The king's envoys answer that the land was never Carthage's to begin with. Both embassies are going round the houses of the senators before the House hears them, and this morning both came to yours.\n\nNaravas, of the king's household, left two Numidian horses with silver trappings in your stable yard. Hanno, for Carthage, left a cloak of Tyrian purple and a silver dish of Carthaginian work on the table in your atrium. Neither asked for anything in so many words.`,
    seat: `The House has heard both embassies. The Carthaginians spoke of the boundaries {Scipio} set after the war, and of the time Masinissa, chasing the rebel Aphthir across this very country, sent to ask their leave to cross it. The Numidians said the Carthaginians came to Africa as strangers and were given as much land as an ox-hide would cover, that everything beyond their citadel they hold by force, and that land belongs to whoever is strong enough to hold it. The Senate has resolved to send three men to Africa to look at the land and judge on the spot.`,
    rule: `You land at Carthage and ride south along the shore of the Lesser Syrtis: wheat to the horizon, olive groves, and towns that have paid Carthage for a hundred years and now pay a Numidian prince as well. Masinissa receives you in his camp, a hard horseman in his forties who rides without a bridle like all his people. He will not hear of the land being Carthage's. The Carthaginians bring their copy of {Scipio's} treaty, and an old man who swears he carried Masinissa's request to cross this country after Aphthir. You have heard both sides. Your colleagues want your opinion.`,
    npc: {
      hist: 'africanus', won: { war: 'hannibal', chapter: 'zama' },
      seat: ' Scipio Africanus, who beat Hannibal at Zama and set those boundaries himself, is to be one of them.',
      rule: ' Scipio, who could settle it with a nod, says nothing that leans either way.',
      told: 'Publius Scipio Africanus, Gaius Cornelius Cethegus and Marcus Minucius Rufus have come back from Africa, where King Masinissa\'s horsemen have overrun the Emporia, the rich coast of the Lesser Syrtis that Carthage calls its own. They heard both sides on the ground and left everything as they found it, inclining to neither. Africanus, men say, could have settled it with a nod.',
    },
    labels: {
      a: 'Rule for Masinissa: the land is his by right of arms.',
      b: 'Rule for Carthage: {Scipio\'s} boundaries stand.',
      split: 'Divide it: the walled towns to Carthage, the open country to the king.',
      none: 'Rule nothing, and leave everything as you found it.',
    },
    results: {
      a: 'You tell the king that the Senate\'s envoys find the open country his. Masinissa thanks you as one horseman to another, and the Carthaginians walk out of the tent.',
      b: 'You tell Masinissa that {Scipio\'s} boundaries stand and the Emporia are Carthage\'s. The king hears it without a word and rides back to his camp.',
      split: 'You and your colleagues draw the line on the ground: the walled towns and their tribute for Carthage, the open country for the king. Each side says the other has the better half.',
      none: 'You hear both sides out, walk the land, and leave everything as it is, inclining to neither.',
    },
    deeds: {
      a: 'judged the Emporia for the Senate and found them King Masinissa\'s',
      b: 'judged the Emporia for the Senate and found them Carthage\'s',
      split: 'judged the Emporia for the Senate and divided them between King Masinissa and Carthage',
      none: 'judged the Emporia for the Senate and left the quarrel undecided',
    },
    history: 'none',
    follows: 'Nothing changes on the ground: the king\'s horsemen stay in the open country of the Emporia, and the quarrel will come back to the Senate.',
    told: 'The Senate\'s three envoys have come back from Africa, where King Masinissa\'s horsemen have overrun the Emporia, the rich coast of the Lesser Syrtis that Carthage calls its own. They heard both sides on the ground and left everything as they found it, inclining to neither.',
    met: [{ power: 'numidia', name: 'Masinissa' }],
  },
  // Livy 40.17.1–6, 40.34.14 (182–181 BC)
  {
    id: 'gala_182', year: -182, month: 2, venue: 'ground', over: 'King Gala\'s old lands', holder: 'a',
    groundTo: 'Africa', at: 'in Africa', reach: 2, away: 5,
    a: NUMIDIA('Bomilcar', 'a lion skin and an elephant\'s tusk', 3500),
    b: CARTHAGE('Himilco', 'a chest of silver coin', 5000),
    titles: { door: 'King Gala\'s Land', seat: 'Envoys to Africa', rule: 'Judging King Gala\'s Land' },
    door: `The quarrel in Africa is back. This spring King Masinissa drove the Carthaginians out of a stretch of country that his father Gala once took from them. When Syphax drove Gala out, he gave it back to Carthage as a favour to his father-in-law Hasdrubal, and Carthage has held it ever since. The House will send men to look at it. Before it does, both sides have been to see you.\n\nBomilcar, the king's envoy, has left a lion skin and an elephant's tusk in your atrium. Himilco, for Carthage, has left a chest of silver coin, which your steward has not yet dared to open.`,
    seat: `The Senate is sending envoys to Africa to look at the land Masinissa has taken and judge between him and Carthage on the spot. The Carthaginians will argue that it was their fathers' land and came back to them by Syphax' gift; Masinissa, that it was his father's kingdom, won back by the law of nations.`,
    rule: `The land is good wheat country, with Numidian horsemen camped in its villages, and its Carthaginian farmers sit in the walled towns with their families, waiting. The arguments go on for days and grow hot. The Carthaginians say their ancestors held it and Syphax only gave back what was theirs. Masinissa says it was his father's kingdom, that he holds it by the law of nations, and that he fears nothing in this quarrel but the Romans' scruple. Your colleagues ask what you would report.`,
    labels: {
      a: 'Report that the land is Masinissa\'s, his father\'s kingdom.',
      b: 'Report that the land is Carthage\'s, held for a generation.',
      split: 'Divide it, and draw the line yourselves.',
      none: 'Change nothing on the ground, and leave the case to the Senate.',
    },
    results: {
      a: 'Your report finds for the king: the land was Gala\'s, and now it is Gala\'s son\'s. Masinissa\'s horsemen stay in the villages.',
      b: 'Your report finds for Carthage: Syphax gave the land back to its owners a generation ago. Masinissa says nothing, and his horsemen stay where they are.',
      split: 'You and your colleagues draw a line across the plain and leave each side half. Both say the line is wrong.',
      none: 'You leave possession as it stands, and refer the whole case to the Senate undecided.',
    },
    deeds: {
      a: 'judged King Gala\'s old lands for the Senate and found them Masinissa\'s',
      b: 'judged King Gala\'s old lands for the Senate and found them Carthage\'s',
      split: 'judged King Gala\'s old lands for the Senate and divided them',
      none: 'judged King Gala\'s old lands for the Senate and left them as they were',
    },
    history: 'none',
    follows: 'The king keeps the land with a garrison, and next year the Senate has him promise to keep the peace.',
    told: 'The Senate\'s envoys have come back from Africa with the quarrel over the land King Gala once took from Carthage still open. King Masinissa drove the Carthaginians out of it this spring; the envoys heard both sides on the ground, changed nothing, and have left the case to the Senate.',
    met: [{ power: 'numidia', name: 'Masinissa' }],
  },
  // Livy 42.23–24 (172 BC). Gulussa was his father's envoy to the Senate in 172 and 171 BC (Livy 42.23–24, 43.3) and
  // went to Carthage for him in 150 (Appian, Punica 70): he speaks for him again in 161 and 153 below.
  {
    id: 'seventy_172', year: -172, month: 1, venue: 'senate', over: 'the seventy towns', holder: 'a',
    a: NUMIDIA('Gulussa', 'a leopard skin and two tusks of ivory', 4000),
    b: CARTHAGE('Gisgo', 'a cloak of Tyrian purple', 4000),
    titles: { door: 'Seventy Towns', rule: 'Carthage Before the Senate' },
    door: `The Carthaginian envoys are in Rome again with a list of more than seventy towns and forts that King Masinissa has taken from them in the last two years. The peace forbids Carthage to make war on any friend of Rome, so they cannot fight for them. Masinissa's son Gulussa is here to answer them. Both have been calling on the senators whose words count.\n\nGulussa left a leopard skin and two tusks of ivory with your steward. Gisgo, of the Carthaginian embassy, left a cloak of Tyrian purple folded on your table.`,
    rule: `In the Curia the Carthaginians make their speech and then lie down on the floor of the House, weeping. Let the Senate judge fairly between them and the king, they say, or let them defend themselves by arms, or tell them once and for all how much of their land it means to give Masinissa, so that they know where they stand. Gulussa answers that his father gave him no instructions, and that the Carthaginians have been holding councils by night in the temple of Aesculapius. The consul calls on you for your opinion.`,
    labels: {
      a: 'Speak for Masinissa: Rome\'s friend keeps what he has taken.',
      b: 'Speak for Carthage: the king must give back the towns.',
      split: 'Move that the old boundaries stand, and that no new ones be drawn.',
      none: 'Move to send Gulussa home without an answer until his father sends envoys.',
    },
    results: {
      a: 'You speak for the king who has stood by Rome since Zama. The Carthaginians get up off the floor and do not look at you.',
      b: 'You tell the House that a treaty which forbids Carthage to fight must bind its neighbour too, and that the towns should go back. Gulussa writes it all down for his father.',
      split: 'You move that each side hold what is its own by right, and that the old boundaries stand with no new ones drawn. The House honours Masinissa, you say, but it does not give justice as a favour.',
      none: 'You move that the House send Gulussa home without an answer, and hear the king\'s proper envoys before it decides anything.',
    },
    deeds: {
      a: 'spoke in the Senate for King Masinissa\'s right to the seventy towns he took from Carthage',
      b: 'spoke in the Senate for giving Carthage back its seventy towns',
      split: 'moved in the Senate that the old boundaries between Carthage and King Masinissa stand',
      none: 'moved in the Senate to send King Masinissa\'s son home unanswered',
    },
    history: 'split',
    follows: 'The Senate sends Gulussa home to fetch envoys who can answer, rules that the old boundaries stand and no new ones be drawn, and gives both embassies the usual gifts.',
    told: 'The Carthaginian envoys have lain weeping on the floor of the Curia, begging the Senate to judge between them and King Masinissa, who has taken more than seventy of their towns and forts in two years. The Senate has sent his son Gulussa home to fetch envoys who can answer, and ruled that the old boundaries stand.',
  },
  // Polybius 31.10, 31.17–20 (162–161 BC). The younger Ptolemy came himself; his record keeps the name he reigns by
  // in Egypt from 145 BC (data/powersEast.ts), so the house knows the king when he comes to the throne.
  {
    id: 'cyprus_162', year: -162, month: 2, venue: 'senate', over: 'Cyprus', holder: 'b',
    a: { power: 'ptolemies', person: true, who: 'the younger Ptolemy', envoy: 'Ptolemy VIII', role: 'king', gift: 'a gold cup and a jar of silphium from Cyrene', worth: 6000 },
    b: { power: 'ptolemies', king: 'Ptolemy VI', who: 'King Ptolemy', envoy: 'Menyllus', gift: 'Alexandrian glass and a bolt of fine linen', worth: 5000 },
    titles: { door: 'The Younger Ptolemy', rule: 'Cyprus Before the Senate' },
    door: `Last year the two Ptolemies divided their father's kingdom, with Roman envoys to hold the scales: the elder kept Egypt and Cyprus, and the younger got Cyrene. The younger has come to Rome in person to say that the share was forced on him, and to ask for Cyprus as well. His brother's envoy, Menyllus of Alabanda, has come to answer him, and the two Roman envoys who made the division will speak for it.\n\nThe younger Ptolemy came to your house himself, with a gold cup and a jar of silphium from Cyrene, the plant that is worth its weight in silver. Menyllus came an hour later with Alexandrian glass and a bolt of fine linen.`,
    rule: `The younger Ptolemy tells the House that he agreed to the division under compulsion, and that Cyrene alone is no kingdom for a son of Ptolemy. Menyllus answers that the division was made by Rome's own envoys, and the two of them rise to say so. The younger brother has friends in the House who think two weak Ptolemies better for Rome than one strong one. The consul asks your opinion.`,
    labels: {
      a: 'Give the younger Ptolemy Cyprus, and send envoys to put him in it without a war.',
      b: 'Hold to the division Rome\'s own envoys made: Cyprus stays with the elder.',
      split: 'Let the elder keep Cyprus, and pay his brother a yearly sum for it.',
      none: 'Put it off, and let the brothers settle it themselves.',
    },
    results: {
      a: 'You speak for the younger brother: Rome is not bound by a division made under duress. He thanks you at the door of the Curia with tears in his eyes.',
      b: 'You remind the House that two Roman senators made the division and are sitting here to say so; Rome cannot unmake its own envoys\' work. Menyllus bows to you as the House rises.',
      split: 'You propose that the elder keep Cyprus and pay his brother a yearly sum in grain and silver for it. Each brother\'s friends say the other has been bought.',
      none: 'You move that the brothers settle their own quarrel, and that the House hear them again if they cannot.',
    },
    deeds: {
      a: 'spoke in the Senate for giving Cyprus to the younger Ptolemy',
      b: 'spoke in the Senate for leaving Cyprus to King Ptolemy',
      split: 'proposed in the Senate that King Ptolemy keep Cyprus and pay his brother for it',
      none: 'moved in the Senate to leave the Ptolemies to settle Cyprus themselves',
    },
    history: 'a',
    follows: 'The Senate gives Cyprus to the younger brother and sends Titus Manlius Torquatus and Gnaeus Cornelius Merula to put him in possession without a war. The elder will promise and refuse, and keep Cyprus.',
    told: 'The Senate has heard the younger Ptolemy, who came to Rome to claim Cyprus from his brother, King Ptolemy of Egypt. It has given him the island and sent Titus Manlius Torquatus and Gnaeus Cornelius Merula to put him in possession without a war.',
  },
  // Polybius 31.21 (162–161 BC)
  {
    id: 'emporia_161', year: -161, month: 4, venue: 'senate', over: 'the Emporia', holder: 'a',
    a: NUMIDIA('Gulussa', 'a team of four Numidian horses', 6000),
    b: CARTHAGE('Bostar', 'a purse of Carthaginian gold', 6000),
    titles: { door: 'The Emporia Again', rule: 'The Emporia Before the Senate' },
    door: `King Masinissa wants the Emporia, the towns on the Lesser Syrtis and their rich country. He has taken the open country, though not the walled towns, which Carthage still holds. Embassy after embassy has come to Rome about it, and the Carthaginians always lose here, they say, not because they are in the wrong but because the judges think it in Rome's interest that they lose. Both embassies are in the city again.\n\nGulussa, the king's son, has sent a team of four Numidian horses to your stable. Bostar, for Carthage, came himself with a purse of Carthaginian gold, and told you the story of the rebel Aphthir again.`,
    rule: `Bostar tells the House the story the Carthaginians always tell: when Masinissa chased the rebel Aphthir into this country years ago, he sent to Carthage to ask leave to cross it, which no man asks of land that is his own. Gulussa answers that the land was always his father's, and that Carthage holds nothing in Africa but by the leave of others. The House is tired of this quarrel. The consul asks your opinion.`,
    labels: {
      a: 'Speak for Masinissa: the Emporia are his, and Carthage owes him their revenues.',
      b: 'Speak for Carthage: the king who asked leave to cross the land knew whose it was.',
      split: 'Divide it: the walled towns to Carthage, the open country to the king.',
      none: 'Move to send both embassies home with no answer.',
    },
    results: {
      a: 'You speak for the king: the open country is his already, and the towns cannot live without it. Bostar walks out before the vote.',
      b: 'You tell the House that the story of Aphthir settles it: a man does not ask leave to cross his own land. The House hears you politely and looks at the benches where Masinissa\'s friends sit.',
      split: 'You propose that each keep what it holds, the towns to Carthage and the open country to the king. Nobody thinks it will last.',
      none: 'You move that both embassies go home without an answer, and the quarrel goes on.',
    },
    deeds: {
      a: 'spoke in the Senate for giving the Emporia to King Masinissa',
      b: 'spoke in the Senate for leaving the Emporia to Carthage',
      split: 'proposed in the Senate dividing the Emporia between Carthage and King Masinissa',
      none: 'moved in the Senate to send the embassies over the Emporia home unanswered',
    },
    history: 'a',
    follows: 'Carthage loses the open country and the towns of the Emporia, and pays Masinissa five hundred talents for the revenues it has had since the quarrel began.',
    told: 'The Senate has given King Masinissa the Emporia, the towns on the Lesser Syrtis and their country, after years of embassies. Carthage gives up the land and pays him five hundred talents for the revenues it has had since the quarrel began.',
  },
  // Polybius 32.15–16, 33.1, 33.7, 33.12–13; Appian, Mithridatic Wars 3 (156–154 BC)
  {
    id: 'prusias_156', year: -156, month: 3, venue: 'ground', over: 'King Prusias\' war on Pergamon', holder: 'b',
    needsWar: 'pergamon_bithynia', groundTo: 'Asia', at: 'at Pergamon', reach: 2, away: 8,
    a: { power: 'pergamon', king: 'Attalus II', who: 'King Attalus', envoy: 'Athenaeus', gift: 'a cloak of Attalic cloth woven with gold thread', worth: 6000 },
    b: { power: 'bithynia', king: 'Prusias II', who: 'King Prusias', envoy: 'Antiphilus', gift: 'a gold cup from the king\'s own table', worth: 6000 },
    titles: { door: 'Two Kings\' Envoys', seat: 'Envoys to Prusias', rule: 'Shut Up in Pergamon' },
    door: `King Prusias of Bithynia has beaten King Attalus in the field and marched to the walls of Pergamon. He sacrificed in the sanctuary of Asclepius outside the city, and the next day his men stripped the temples of the Nicephorium and carried off the statue of Asclepius that Phyromachus made. Attalus' brother Athenaeus has come to Rome to tell the Senate so. Prusias' envoy Antiphilus, with the king's son Nicomedes, says that none of it happened. Both have called at your house.\n\nAthenaeus left a cloak of Attalic cloth, woven with gold thread. Antiphilus left a gold cup, which he said came from the king's own table.`,
    seat: `The Senate has heard enough to believe Athenaeus. It is sending three envoys back with him to stop the war: they are to tell Prusias to keep his hands off a friend of the Roman people, and to settle the quarrel between the kings at a meeting on the border.`,
    rule: `You meet Attalus on the border and send to Prusias to come and treat with him, each king with a thousand horse. Prusias comes with his whole army. Attalus and the envoys ride for their lives to Pergamon; the king's men seize your baggage animals on the road, and that night you watch from the walls as the Bithynians burn what is left of the Nicephorium. For weeks you are shut up in the city with Attalus while Prusias' army camps outside. When the road is open you must send the Senate your report.`,
    labels: {
      a: 'Report that Prusias scorns the Senate: let Attalus\' friends loose on him, and make him pay.',
      b: 'Report that Attalus gave cause, and Prusias only answered.',
      split: 'Report that both kings should go back to their old borders, and neither pay.',
      none: 'Report only what you saw, and leave the Senate to judge.',
    },
    results: {
      a: 'Your report tells the Senate plainly that Prusias has insulted its envoys, robbed its friend\'s temples and laid siege to its friend\'s city.',
      b: 'Your report says that Attalus gave Prusias cause, and that the affair at the border was a misunderstanding. Athenaeus reads a copy and goes white.',
      split: 'Your report proposes that both kings go back to their old borders and neither pay the other anything. Attalus\' friends in Rome are furious.',
      none: 'Your report says what happened at the border and in Pergamon, and draws no conclusion.',
    },
    deeds: {
      a: 'came back from the siege of Pergamon and reported that King Prusias should be made to pay',
      b: 'came back from the siege of Pergamon and reported for King Prusias all the same',
      split: 'came back from the siege of Pergamon and reported that neither king should pay',
      none: 'came back from the siege of Pergamon and reported what he saw without judging',
    },
    history: 'a',
    follows: 'The Senate sends ten envoys and renounces Prusias\' friendship; with Attalus\' allies in his country, Prusias makes peace, gives Attalus twenty decked ships and pays him five hundred talents over twenty years.',
    told: 'The Senate\'s envoys Gaius Claudius Centho, Lucius Hortensius and Gaius Aurunculeius, sent to stop King Prusias\' war on King Attalus, have come back with a story Rome has not heard before: asked to meet Attalus on the border with a thousand horse, Prusias came with his whole army, seized the envoys\' baggage and shut them up in Pergamon with Attalus. The Senate is sending ten envoys more to make him pay.',
    met: [{ power: 'pergamon', name: 'Attalus II' }, { power: 'bithynia', name: 'Prusias II' }],
  },
  // Polybius 33.11, 39.7; Diodorus 31.33 (154 BC)
  {
    id: 'cyprus_154', year: -154, month: 2, venue: 'ground', over: 'Cyprus', holder: 'b',
    groundTo: 'Cyprus', at: 'on Cyprus', reach: 3, away: 8,
    a: { power: 'ptolemies', person: true, who: 'the younger Ptolemy', envoy: 'Ptolemy VIII', role: 'king', gift: 'two Cyrenaic chariot horses', worth: 6000 },
    b: { power: 'ptolemies', king: 'Ptolemy VI', who: 'King Ptolemy', envoy: 'Neolaides', gift: 'a necklace of Egyptian gold', worth: 7000 },
    titles: { door: 'The Younger Ptolemy\'s Scars', seat: 'Five Envoys for Cyprus', rule: 'The Brothers at Lapethus' },
    door: `The younger Ptolemy is back in Rome, and this time he shows the Senate his scars. Men set on him in Cyrene and left him for dead, and he says his brother sent them. Eight years after the Senate gave him Cyprus, he still has not got it. King Ptolemy's envoys, Neolaides and Andromachus, have come to answer him.\n\nHe came to your house with two Cyrenaic chariot horses, the best in the world, he said. Neolaides came the next day with a necklace of Egyptian gold.`,
    seat: `The Senate has had enough of King Ptolemy's promises. It has ordered his envoys out of Rome and is sending five envoys, each with a warship of five banks of oars, to put the younger brother in possession of Cyprus, and it has told Rome's friends in Greece and Asia that they may help him.`,
    rule: `By the time your ships reach Cyprus the war is over. King Ptolemy has shut his brother up in Lapethus, on the north coast, and taken him. He has not killed him. He has spared him, and offers him gifts beyond anything in the treaty, and his own daughter in marriage. The two brothers sit at the same table while you and your colleagues decide what Rome will say.`,
    labels: {
      a: 'Hold the elder to the Senate\'s decree: Cyprus is his brother\'s.',
      b: 'Let the war decide it: Cyprus stays with the elder.',
      split: 'Bless the settlement: Cyprus to the elder; Cyrene, a yearly gift of grain and a royal bride to the younger.',
      none: 'Say nothing, and let the brothers make their own peace.',
    },
    results: {
      a: 'You tell King Ptolemy that the Senate gave Cyprus to his brother eight years ago and has not changed its mind. He hears you with perfect courtesy.',
      b: 'You tell the brothers that Rome accepts what the war has decided. The younger Ptolemy leaves the table.',
      split: 'You and your colleagues set Rome\'s seal on the brothers\' peace: the elder keeps Cyprus, and the younger goes home to Cyrene with a yearly gift of grain and the promise of his niece\'s hand.',
      none: 'You let the brothers make their own peace, and write to the Senate only that it is made.',
    },
    deeds: {
      a: 'held King Ptolemy to the Senate\'s decree on Cyprus at Lapethus',
      b: 'let King Ptolemy keep Cyprus by right of war at Lapethus',
      split: 'set Rome\'s seal on the peace of the Ptolemies at Lapethus',
      none: 'left the Ptolemies to make their own peace at Lapethus',
    },
    history: 'split',
    follows: 'The brothers are reconciled: the younger goes home to Cyrene with his grain and his promise, and never gets Cyprus.',
    told: 'King Ptolemy of Egypt has beaten his younger brother on Cyprus, shut him up in Lapethus and taken him, and spared him. The Senate\'s envoys, Gnaeus Merula and Lucius Thermus among them, have seen the brothers reconciled: the younger goes home to Cyrene with a yearly gift of grain and the promise of his brother\'s daughter, and the elder keeps Cyprus.',
    met: [{ power: 'ptolemies', name: 'Ptolemy VI' }, { power: 'ptolemies', name: 'Ptolemy VIII' }],
  },
  // Appian, Punica 68–69; Plutarch, Cato the Elder 26–27; Livy, Periochae 47 (153 BC)
  {
    id: 'cato_153', year: -153, month: 1, venue: 'ground', over: 'the Great Plains', holder: 'a',
    groundTo: 'Africa', at: 'on the Great Plains', reach: 2, away: 5,
    a: NUMIDIA('Gulussa', 'an elephant\'s tusk carved with a lion hunt', 5000),
    b: CARTHAGE('Mago', 'cushions and coverlets of Punic work, dyed purple', 5000),
    titles: { door: 'The Great Plains', seat: 'Envoys to Carthage', rule: 'On the Great Plains' },
    door: `King Masinissa is past eighty, and he still wants land. Now it is the Great Plains, and the country of fifty towns that the Carthaginians call Tusca. The envoys of both sides are in Rome, and the Senate is going to send men to the ground again.\n\nGulussa, the king's son, has sent you an elephant's tusk carved with a lion hunt. Mago, of the Carthaginian embassy, brought cushions and coverlets of Punic work, dyed purple, the kind the Carthaginians are famous for.`,
    seat: `The Senate is sending envoys to Africa to judge between King Masinissa and Carthage over the Great Plains and the towns of Tusca, and to take a look at Carthage while they are there.`,
    rule: `On the Great Plains you ask both sides to put every difference between them in your hands. Masinissa agrees at once. The Carthaginians will not: they will talk about the treaty and how the king has broken it, but they will not have {Scipio's} treaty corrected, or anything else judged. Afterwards you ride on to Carthage. The country is rich and farmed to the last furrow, the city is full of people, young men and money, there are arms in the workshops, and ship timber is stacked in the yards. Your colleagues ask what you would report.`,
    npc: {
      hist: 'cato_e',
      seat: ' Old Marcus Porcius Cato, who fought Hannibal as a young man, is to be one of them.',
      rule: ' Cato walks the streets with you, counting, and says almost nothing.',
      told: 'Marcus Porcius Cato and the Senate\'s other envoys have come back from Africa without a ruling. King Masinissa agreed to let them judge his whole quarrel with Carthage over the Great Plains and the towns of Tusca; the Carthaginians would not, and the envoys would not judge it in part. They found Carthage rich and full of young men, with timber for ships in its yards, and Cato says Rome will never be safe while Carthage stands.',
    },
    labels: {
      a: 'Report that the Great Plains and Tusca are Masinissa\'s.',
      b: 'Report that {Scipio\'s} treaty stands and the land is Carthage\'s.',
      split: 'Report a division: the Plains to the king, the towns of Tusca to Carthage.',
      none: 'Refuse to judge part of the quarrel: report nothing, and go home.',
    },
    results: {
      a: 'Your report finds for the king, who agreed to be judged, and against the Carthaginians, who would not.',
      b: 'Your report finds for Carthage on the treaty, whatever Carthage would or would not submit to. Masinissa\'s friends in the House call it a betrayal.',
      split: 'Your report proposes a line between the Plains and the towns of Tusca. Neither side will draw it.',
      none: 'You and your colleagues will not judge one part of a quarrel when one side refuses the whole, and you come home with no ruling, only what you saw.',
    },
    deeds: {
      a: 'judged the Great Plains for the Senate and found them King Masinissa\'s',
      b: 'judged the Great Plains for the Senate and found them Carthage\'s',
      split: 'judged the Great Plains for the Senate and divided them between King Masinissa and Carthage',
      none: 'went out to judge the Great Plains for the Senate and came home without a ruling',
    },
    history: 'none',
    follows: 'The envoys come home without a ruling, saying that Rome will never be safe while Carthage stands. Within two years Carthage is at war with Masinissa.',
    told: 'The Senate\'s envoys have come back from Africa without a ruling. King Masinissa agreed to let them judge his whole quarrel with Carthage over the Great Plains and the towns of Tusca; the Carthaginians would not, and the envoys would not judge it in part. They found Carthage rich and full of young men, with timber for ships in its yards.',
    met: [{ power: 'numidia', name: 'Masinissa' }],
  },
  // Justin 38.1–2; Strabo 12.2.11 (about 96 BC). Gordius was a Cappadocian, his record kept with the Cappadocians'
  // nobles (engine/hospites.ts)
  {
    id: 'ariarathes_96', year: -96, month: 2, venue: 'senate', over: 'the throne of Cappadocia', holder: 'b',
    a: { power: 'bithynia', king: 'Nicomedes III', who: 'King Nicomedes', envoy: 'Laodice', she: true, gift: 'a necklace of gold and garnets', worth: 7000 },
    b: { power: 'pontus', king: 'Mithridates VI', who: 'King Mithridates', envoy: 'Gordius', recordPower: 'cappadocia', gift: 'a chest of Pontic silver', worth: 8000 },
    titles: { door: 'Two Boys for One Throne', rule: 'Cappadocia Before the Senate' },
    door: `The throne of Cappadocia has two claimants, and neither is old enough to sit on it unaided. King Nicomedes of Bithynia has sent his queen, Laodice, to swear that her late husband King Ariarathes had three sons, and that the handsome boy she has brought with her is one of them. King Mithridates of Pontus has sent Gordius to swear that the boy who sits on the throne now is the son of the Ariarathes who died fighting for Rome against Aristonicus. Both have been calling on senators.\n\nLaodice received you herself, and gave you a necklace of gold and garnets for the women of your house. Gordius left a chest of Pontic silver.`,
    rule: `In the Curia the queen swears to her three sons, and the boy stands beside her and says nothing. Gordius swears to his. Half the House knows that Mithridates murdered one king of Cappadocia and put his own son on the throne under another man's name, and the other half knows that Nicomedes' boy was found for the purpose. Neither king has any right to the country at all. The consul asks your opinion.`,
    labels: {
      a: 'Speak for the queen\'s boy: give Cappadocia to Ariarathes\' son.',
      b: 'Speak for Gordius\' boy: he has the throne, so let him keep it.',
      split: 'Both are false: take Cappadocia from Mithridates and Paphlagonia from Nicomedes, and set both peoples free.',
      none: 'Move to put the question off for a year.',
    },
    results: {
      a: 'You speak for the queen\'s boy, and the queen thanks you with her eyes. Gordius writes something down.',
      b: 'You speak for the boy already on the throne: a known king is better than a new one. Laodice leaves the Curia before the vote.',
      split: 'You tell the House what everyone knows, that both boys were found for the purpose. Let neither king have what is not his, and let the Cappadocians and the Paphlagonians be free.',
      none: 'You move that the House wait a year and see which claim stands. Nobody believes that either will.',
    },
    deeds: {
      a: 'spoke in the Senate for Queen Laodice\'s boy as heir to Cappadocia',
      b: 'spoke in the Senate for King Mithridates\' boy on the throne of Cappadocia',
      split: 'spoke in the Senate against both false heirs of Cappadocia',
      none: 'moved in the Senate to put off the question of Cappadocia',
    },
    history: 'split',
    follows: 'The Senate takes Cappadocia from Mithridates and Paphlagonia from Nicomedes and declares both peoples free; the Cappadocians, who want a king, are allowed to choose Ariobarzanes.',
    told: 'The Senate has seen through two false heirs to the throne of Cappadocia, Queen Laodice\'s boy for King Nicomedes and Gordius\' for King Mithridates. It has taken Cappadocia from Mithridates and Paphlagonia from Nicomedes and declared both peoples free; the Cappadocians, who would rather have a king, are to choose one.',
  },
  // Josephus, Antiquities 16.271–299, 16.335–355; Strabo 16.4.24 (9–8 BC). Syllaeus speaks for himself, not for his
  // king: Aretas' envoys accuse him too, so the Nabataeans' court is touched by the ruling (`also`) but is not his side.
  {
    id: 'syllaeus_8', year: -8, month: 2, venue: 'caesar', over: 'King Herod\'s march into Arabia', holder: 'b',
    a: { power: 'judaea', king: 'Herod', who: 'King Herod', envoy: 'Nicolaus', gift: 'a gold cup and a jar of balsam from the gardens of Jericho', worth: 10000 },
    b: { power: 'nabataeans', person: true, who: 'Syllaeus', envoy: 'Syllaeus', gift: 'a purse of Arabian gold and a chest of frankincense', worth: 10000 },
    titles: { door: 'Herod\'s Friend and Syllaeus', rule: 'Syllaeus Before {Caesar}' },
    door: `{Caesar} is angry with King Herod. Syllaeus, the minister of the late King Obodas of the Nabataeans, came to Rome dressed in black and told him that Herod had marched an army into Arabia and killed two thousand five hundred of the Arabs' leading men. {Caesar} asked only whether Herod had led an army there, and wrote to him that he had used him as a friend and would now use him as a subject. Herod has sent Nicolaus of Damascus to answer, and {Caesar} will hear the two of them with his friends about him.\n\nNicolaus called on you with a gold cup and a jar of balsam from the king's gardens at Jericho. Syllaeus, who has been giving money to everyone near {Caesar}, sent a purse of Arabian gold and a chest of frankincense.`,
    rule: `{Caesar} hears them in his house, with his friends around him and the envoys of the new Nabataean king, Aretas, standing by. Nicolaus begins by accusing Syllaeus: he caused King Obodas' death, he owes Herod sixty talents, and he has been carrying on with other men's wives. Then he answers for Herod: the money was a loan with a bond to prove it, the governors of Syria gave Herod leave to march, and the robbers' fort at Raepta was the only place he touched. Twenty-five men fell there, not two thousand five hundred. {Caesar} turns to Syllaeus and asks him how many were killed, and Syllaeus stumbles. The governors' letters and the bond are read out. Then {Caesar} looks round the room for his friends' opinions.`,
    labels: {
      a: 'Herod marched lawfully, and Syllaeus has lied to {Caesar}.',
      b: 'Herod made war without {Caesar\'s} leave, whatever his excuse.',
      split: 'Herod should not have marched, but Syllaeus must pay his debt and give up the robbers.',
      none: 'Say that {Caesar} should hear more witnesses before he decides.',
    },
    results: {
      a: 'You say it plainly: Herod had the governors\' leave, and Syllaeus has made {Caesar} angry with a friend on the strength of a lie. Nicolaus inclines his head to you.',
      b: 'You say that no king who rules by Rome\'s favour may lead an army across a frontier without {Caesar\'s} leave, governors or no governors. Syllaeus thanks you with his eyes.',
      split: 'You say that Herod was wrong to march and Syllaeus wrong to lie, and that the money and the robbers must be given up.',
      none: 'You say that a matter of this weight needs more witnesses, and {Caesar} looks at you a moment longer than you like.',
    },
    deeds: {
      a: 'spoke before {Caesar} for King Herod against Syllaeus',
      b: 'spoke before {Caesar} for Syllaeus against King Herod',
      split: 'told {Caesar} that King Herod and Syllaeus were both in the wrong',
      none: 'asked {Caesar} to hear more witnesses on King Herod\'s march into Arabia',
    },
    history: 'a',
    follows: '{Caesar} condemns Syllaeus to die, but sends him home first to pay what he owes; he makes his peace with Herod, regrets his letter, and confirms Aretas as king of the Nabataeans.',
    told: '{Caesar} has heard Herod\'s friend Nicolaus of Damascus against Syllaeus, the minister of the late King Obodas of the Nabataeans. Asked how many Arabs Herod had really killed, Syllaeus could not answer. He is condemned to die, but sent home first to pay his debts; {Caesar} has made his peace with Herod and confirmed Aretas as king of the Nabataeans.',
    also: { power: 'nabataeans', d: { a: 2, b: -4, split: 0, none: -1 } },
    caesar: { a: 3, b: -3, split: 0, none: -1 },
    deltas: { split: { ra: 2, rb: -2 } },
  },
];

/** The hearing of an id, if there is one. */
export const hearingOf = (id: string | number | undefined): Hearing | undefined => ARBITRIA.find((h) => h.id === id);
