// The people of a foreign court (R492). A court the house visits (a season as a guest there, an exile's refuge, an
// embassy) is more than its king and the house's guest-friend: these are the men and women the sources name around a
// king in the years they were there and alive, each with a stance toward Rome and a standing with the king, what each
// wanted, a letter one of them might ask a Roman to carry, and what became of each as history records it. The engine
// (engine/aula.ts) has the guest-friend name them when the house first comes, lets it back one of them, carry a letter
// or speak for a match between two courts, and tells the house of each one's end in its year; the man it backed is
// the friend who writes when the king is dying (engine/regisMors.ts). Sources in comments only, never in scene text.
// Years are inclusive and, where the sources give only a range, the years each one is attested at court.

/** What a courtier is at court (the scenes say it in `who`). */
export type AulaRole = 'queen' | 'sister' | 'brother' | 'son' | 'heir' | 'minister' | 'favourite' | 'general' | 'guard' | 'counsellor' | 'tutor' | 'physician' | 'noble' | 'governor';

export interface Aulicus {
  /** unique across all courts */
  key: string;
  /** how the scenes name him */
  name: string;
  /** his record's name (engine/exteri.ts keys a record by power and name), where another of his people bore his name
   *  in another age; the part before a comma is how a letter names him */
  rec?: string;
  power: string;
  role: AulaRole;
  /** who he is, after his name ("the king's sister, ..."); a function where it changes with the year */
  who: string | ((y: number) => string);
  /** a woman */
  she?: true;
  /** the years he is at this court (inclusive) */
  from: number;
  to: number;
  /** about when he was born, and the last year the sources show him alive (engine/senectus.ts must not bury him first) */
  born: number;
  till: number;
  /** toward Rome, −100…100 */
  stance: number;
  /** his standing with the king, 0…1: the odds the king takes it well when a Roman house backs him */
  sway: number;
  /** the men at court who would take it ill (the first one present counts) */
  rival?: readonly string[];
  /** what he wants, after "he wants" (the introduction and the scene that backs him say it) */
  wants: string;
  /** a letter he asks a guest to carry: to another courtier (his key) or to Rome, in the years given (all his years
   *  when absent); `t` is what it is, after "a letter" */
  letter?: { to: string; t: string; from?: number; till?: number };
  /** what became of him, told to a house that knew him in the year `y` (the year after his last at court when absent):
   *  dead, fallen, gone from the court, or still in his place after the king's death */
  end?: { how: 'dies' | 'falls' | 'leaves' | 'keeps'; t: string; y?: number; /** it came of Caesar's war at Alexandria: not told in a game that never had it */ caesar?: true };
}

/** A court with a cast: the power, the rulers it serves (by their names in the dated lists), the years it has three or
 *  more named people, its town, and its people. */
export interface Aula {
  id: string;
  power: string;
  kings: readonly string[];
  from: number;
  to: number;
  /** the town, as "at <town>" reads */
  at: string;
  men: readonly Aulicus[];
}

/** A match between two courts the house can speak for while it is at one of them: history makes or breaks it as it
 *  did (`holds`), whatever the house says; the dice decide only the house's part. `bond` is the kin bond it begins
 *  (data/alliances.ts, and its wedding in engine/nuptiaeRegum.ts). */
export interface AulaMatch {
  id: string;
  court: string;
  from: number;
  to: number;
  /** the other court */
  other: string;
  bond?: string;
  /** the courtier of this court whose match it is (his key), if he is one */
  who?: string;
  /** the bride or groom of the other court, and whether a woman */
  them: string;
  she?: true;
  /** what is proposed, a full sentence without its full stop */
  t: string;
  /** whether it was made */
  holds: boolean;
  /** what history did, told when the house has spoken (a full sentence without its full stop) */
  then: string;
  /** it served Rome's peace in the East: a house that helped is thanked at Rome */
  rome?: true;
}

const ALEXANDRIA: Aula = {
  id: 'alexandria', power: 'ptolemies', kings: ['Ptolemy IV', 'Ptolemy V'], from: -210, to: -196, at: 'Alexandria',
  men: [
    // Sosibius, Ptolemy IV's minister since the king's accession (Polybius 5.35–36, 15.25); after the king's death he
    // and Agathocles hid it and named themselves the boy's guardians (15.25.1–5), and he is not heard of again
    { key: 'sosibius', name: 'Sosibius', power: 'ptolemies', role: 'minister', who: 'the old minister, who has run the kingdom for the king since his first year', from: -210, to: -204, born: -270, till: -204, stance: 20, sway: 0.8, rival: ['tlepolemus'],
      wants: 'wants Rome kept friendly while Antiochus looks hungrily at Coele-Syria',
      letter: { to: 'rome', t: 'for the Senate in the king\'s name, keeping the old friendship of the two peoples warm' },
      end: { how: 'leaves', y: -203, t: 'Old Sosibius is heard of no more; Agathocles rules for the boy king alone' } },
    // Agathocles, the king's favourite (Polybius 14.11, 15.25); torn apart in the stadium with his sister Agathoclea and
    // their mother Oenanthe when the Alexandrians rose behind Tlepolemus (15.27–33), 203 or 202 BC
    { key: 'agathocles', name: 'Agathocles', power: 'ptolemies', role: 'favourite', who: 'the king\'s favourite and the brother of his mistress', from: -210, to: -203, born: -240, till: -203, stance: 0, sway: 0.9, rival: ['arsinoe3', 'tlepolemus'],
      wants: 'wants friends abroad who will not ask how he rose',
      end: { how: 'dies', y: -202, t: 'The Alexandrians have risen behind Tlepolemus and torn Agathocles apart in the stadium, with his sister Agathoclea and their mother Oenanthe' } },
    // Agathoclea, the king's mistress (Polybius 14.11, 15.25, 15.31–33)
    { key: 'agathoclea', name: 'Agathoclea', power: 'ptolemies', role: 'favourite', she: true, who: 'the king\'s mistress, Agathocles\' sister', from: -210, to: -203, born: -235, till: -203, stance: 0, sway: 0.7, rival: ['arsinoe3'],
      wants: 'wants the queen kept from the king\'s side, and Rome to look the other way',
      end: { how: 'dies', y: -202, t: 'Agathoclea has died with her brother in the stadium, at the hands of the Alexandrian crowd' } },
    // Arsinoe III, the king's sister and wife, mother of Ptolemy V (born 210 BC), put to death when the king died by
    // the men who hid his death; Philammon killed her (Polybius 15.25.2, 15.33.11–12)
    { key: 'arsinoe3', name: 'Arsinoe', rec: 'Arsinoe, wife of Ptolemy IV', power: 'ptolemies', role: 'queen', she: true, who: 'the queen, the king\'s sister and wife, the boy prince\'s mother, kept from her husband\'s side', from: -210, to: -205, born: -245, till: -205, stance: 10, sway: 0.2, rival: ['agathoclea', 'agathocles'],
      wants: 'wants a friend who will remember that she is the heir\'s mother',
      end: { how: 'dies', y: -204, t: 'Queen Arsinoe was put to death when the king died, on the orders of the men who hid his death' } },
    // Tlepolemus, commander at Pelusium, who raised the army and the city against Agathocles (Polybius 15.25–33) and held
    // the king's affairs until his own carelessness and gifts to his friends cost him them (16.21–22)
    { key: 'tlepolemus', name: 'Tlepolemus', power: 'ptolemies', role: 'general', who: (y) => (y <= -204 ? 'the young general who holds Pelusium, and no friend of Agathocles' : 'the general who holds the king\'s affairs since Agathocles fell'), from: -204, to: -201, born: -230, till: -201, stance: 10, sway: 0.5, rival: ['agathocles', 'sosibius2'],
      wants: 'wants Agathocles brought down, and the army behind him when it is done',
      end: { how: 'falls', y: -200, t: 'Tlepolemus has lost the charge of the king\'s affairs, spent, men say, on his friends; Aristomenes the Acarnanian has it now' } },
    // Sosibius son of Sosibius, of the bodyguard, who had the boy king's person and gave Agathocles up to the crowd
    // (Polybius 15.32.6–9, 16.22)
    { key: 'sosibius2', name: 'Sosibius the younger', power: 'ptolemies', role: 'guard', who: 'son of the old minister, captain of the guard, who keeps the boy king\'s person', from: -203, to: -201, born: -228, till: -201, stance: 20, sway: 0.5, rival: ['tlepolemus'],
      wants: 'wants the boy king\'s person in his own keeping, and no one else\'s' },
    // Aristomenes the Acarnanian, guardian and regent for Ptolemy V, who governed well until the king made him drink
    // hemlock (Polybius 15.31, 18.53–54; Diodorus 28.14); Egypt's envoys asked the Senate's help against Philip and
    // Antiochus, who meant to share the boy's empire (Polybius 15.20; Livy 31.2)
    { key: 'aristomenes', name: 'Aristomenes', power: 'ptolemies', role: 'minister', who: 'the Acarnanian, who will be the boy king\'s guardian', from: -203, to: -196, born: -240, till: -192, stance: 40, sway: 0.7, rival: ['scopas'],
      wants: 'wants Rome to stand between the boy king and the two kings who mean to share his empire',
      letter: { to: 'rome', t: 'for the Senate, asking Rome\'s friendship for the boy king against Philip and Antiochus', from: -202 },
      end: { how: 'dies', y: -192, t: 'Aristomenes the Acarnanian, who ruled well for the boy king, has been made to drink hemlock by the king he raised' } },
    // Polycrates of Argos, who drilled the phalanx for Raphia (Polybius 5.64–65), governed Cyprus and came home with
    // its revenues (18.55)
    { key: 'polycrates', name: 'Polycrates', power: 'ptolemies', role: 'general', who: 'of Argos, who drilled the phalanx for Raphia and has come home rich from governing Cyprus', from: -197, to: -196, born: -245, till: -185, stance: 20, sway: 0.5,
      wants: 'wants a hand in the boy king\'s counsels now that he is home' },
    // Scopas the Aetolian, the king's general beaten by Antiochus at Panium (Polybius 16.18–19), who plotted to seize
    // power and was put to death by Aristomenes in 196 BC (18.53–55)
    { key: 'scopas', name: 'Scopas', power: 'ptolemies', role: 'general', who: 'the Aetolian captain of the king\'s mercenaries, beaten by Antiochus at Panium', from: -200, to: -196, born: -250, till: -196, stance: -10, sway: 0.3, rival: ['aristomenes'],
      wants: 'wants more pay for his Aetolians, and the regency for himself',
      end: { how: 'dies', y: -195, t: 'Scopas the Aetolian plotted to seize the regency and has been put to death by Aristomenes' } },
  ],
};

const HEROD: Aula = {
  id: 'herod', power: 'judaea', kings: ['Herod'], from: -18, to: -5, at: 'Jerusalem',
  men: [
    // Salome, Herod's sister, enemy of Mariamne's sons (Josephus, Jewish Antiquities 16.1–4, 16.66–77), friend of Livia
    // (17.10, 18.31); she spoke for Antipas against Archelaus after the king's death (17.224)
    { key: 'salome', name: 'Salome', power: 'judaea', role: 'sister', she: true, who: 'the king\'s sister, who has his ear and the friendship of Livia, Caesar\'s wife', from: -18, to: -5, born: -57, till: 10, stance: 50, sway: 0.7, rival: ['alexander', 'pheroras'],
      wants: 'wants her brother to trust no one at court more than her',
      letter: { to: 'rome', t: 'to Livia, Caesar\'s wife, that she will not trust to the king\'s couriers' },
      // her brother's will left her Jamnia, Azotus, Phasaelis and 500,000 drachmae of coined silver, and Caesar gave her
      // a royal house at Ascalon (Antiquities 17.321–322)
      end: { how: 'keeps', y: -4, t: 'Salome comes out of her brother\'s death rich: his will leaves her Jamnia, Azotus and Phasaelis and half a million drachmae of silver, and Caesar gives her a royal house at Ascalon' } },
    // Pheroras, Herod's brother, tetrarch of Peraea, who refused the king's daughter for the slave girl he loved
    // (Antiquities 15.362, 16.194–200), Antipater's friend (17.32–35); sent from court to his tetrarchy, he died there
    // and the king buried him in Jerusalem (17.58–59)
    { key: 'pheroras', name: 'Pheroras', power: 'judaea', role: 'brother', who: 'the king\'s brother, tetrarch of Peraea, who married a slave girl against the king\'s will', from: -18, to: -6, born: -68, till: -5, stance: 0, sway: 0.4, rival: ['salome'],
      wants: 'wants to keep his wife, whom the king hates, and his tetrarchy',
      letter: { to: 'antipater', t: 'to his nephew Antipater, the king\'s son, which neither of them wants the king to read', from: -14 },
      end: { how: 'dies', y: -5, t: 'Pheroras, the king\'s brother, has died in his tetrarchy beyond the Jordan; the king came to his bedside and buried him in Jerusalem' } },
    // Alexander, son of Herod and Mariamne, brought up in Rome (Antiquities 15.342–343), brought home and married to
    // Glaphyra, daughter of Archelaus of Cappadocia (16.6–11); heard by Augustus at Aquileia (16.90–129); condemned
    // before a council at Berytus and strangled at Sebaste with his brother Aristobulus, 7 BC (16.356–394)
    { key: 'alexander', name: 'Alexander', rec: 'Alexander, son of Herod', power: 'judaea', role: 'son', who: (y) => (y <= -18 ? 'the king\'s son by Mariamne, home from his schooling in Rome' : 'the king\'s son by Mariamne, brought up in Rome, husband of Glaphyra of Cappadocia'), from: -18, to: -8, born: -36, till: -7, stance: 30, sway: 0.3, rival: ['antipater', 'salome'],
      wants: 'wants his dead mother\'s name cleared and his father\'s trust back',
      letter: { to: 'rome', t: 'for Caesar, who reconciled him with his father at Aquileia, asking to be heard again', from: -12 },
      end: { how: 'dies', y: -7, t: 'The king\'s sons by Mariamne, Alexander and Aristobulus, have been condemned before a council at Berytus and strangled at Sebaste on their father\'s order' } },
    // Antipater, Herod's eldest son by Doris, called back to court to check Mariamne's sons (Antiquities 16.78–86);
    // tried before Varus for a plot to poison his father and put in chains (17.89–133), killed five days before Herod
    // died (17.187)
    { key: 'antipater', name: 'Antipater', rec: 'Antipater, son of Herod', power: 'judaea', role: 'heir', who: 'the king\'s eldest son, by his first wife Doris, called back to court to check Mariamne\'s sons', from: -14, to: -6, born: -46, till: -4, stance: 40, sway: 0.8, rival: ['alexander', 'nicolaus'],
      wants: 'wants to be named his father\'s heir before anyone else',
      letter: { to: 'pheroras', t: 'to his uncle Pheroras, which neither of them wants the king to read' },
      end: { how: 'falls', y: -5, t: 'Antipater, the king\'s eldest son, came home from Rome to face his father: condemned before Varus, the governor of Syria, for a plot to poison the king, he lies in chains' } },
    // Nicolaus of Damascus, Herod's friend and historian (Antiquities 16.29–58, 16.183–186); envoy to Augustus against
    // Syllaeus (16.335–355), Antipater's accuser before Varus (17.99–120), Archelaus' advocate in Rome (17.240–248)
    { key: 'nicolaus', name: 'Nicolaus', power: 'judaea', role: 'counsellor', who: 'of Damascus, the king\'s friend, envoy and historian', from: -14, to: -5, born: -64, till: 4, stance: 70, sway: 0.6, rival: ['antipater'],
      wants: 'wants Rome to hear the king\'s side before his enemies reach Caesar',
      letter: { to: 'rome', t: 'for Caesar\'s own hands, the king\'s answer to the charges Syllaeus the Arab has laid against him', from: -8, till: -7 },
      end: { how: 'keeps', y: -4, t: 'Nicolaus of Damascus sails to Rome with Archelaus, to plead his cause before Caesar' } },
    // Antipas, Herod's son by Malthace, brought up in Rome (Antiquities 17.20–21), named heir in the will of 5/4 BC
    // before the last one named Archelaus (17.146, 17.188)
    { key: 'antipas', name: 'Antipas', power: 'judaea', role: 'son', who: 'the king\'s young son by Malthace, brought up in Rome, whom the king\'s will now names his heir', from: -5, to: -5, born: -20, till: 39, stance: 40, sway: 0.5,
      wants: 'wants the will that names him to be the king\'s last' },
  ],
};

const PERGAMON: Aula = {
  id: 'pergamon', power: 'pergamon', kings: ['Eumenes II'], from: -188, to: -167, at: 'Pergamon',
  men: [
    // Attalus, Eumenes' brother and general, often at Rome (Livy 35.23.10, 42.55.7), tempted there in 167 BC to ask
    // for part of his brother's kingdom (Polybius 30.1–3); king himself from 159 BC
    { key: 'attalus', name: 'Attalus', power: 'pergamon', role: 'brother', who: 'the king\'s brother and general, who knows the Senate well', from: -188, to: -167, born: -220, till: -138, stance: 70, sway: 0.7,
      wants: 'wants to be the king\'s voice at Rome',
      letter: { to: 'rome', t: 'for his friends in the Senate' } },
    // Athenaeus, the youngest brother, with Eumenes at Chalcis in 171 BC (Livy 42.55.7), his envoy after (Polybius 30)
    { key: 'athenaeus', name: 'Athenaeus', power: 'pergamon', role: 'brother', who: 'the king\'s youngest brother', from: -188, to: -167, born: -210, till: -167, stance: 60, sway: 0.5,
      wants: 'wants a command of his own in Rome\'s wars' },
    // Philetaerus, the brother left to guard Pergamon in 171 BC (Livy 42.55.7)
    { key: 'philetaerus', name: 'Philetaerus', power: 'pergamon', role: 'brother', who: 'the king\'s brother, who keeps Pergamon when the king goes to war', from: -188, to: -167, born: -215, till: -167, stance: 40, sway: 0.5,
      wants: 'wants the kingdom kept whole while his brothers fight Rome\'s wars' },
    // Stratonice, daughter of Ariarathes IV of Cappadocia, betrothed to Eumenes at the peace of 188 BC (Livy 38.39.6)
    { key: 'stratonice', name: 'Stratonice', power: 'pergamon', role: 'queen', she: true, who: 'the queen, daughter of King Ariarathes of Cappadocia', from: -188, to: -167, born: -205, till: -135, stance: 30, sway: 0.5,
      wants: 'wants peace kept between her husband and her father' },
    // Stratius, the physician Eumenes sent to Rome in 167 BC to keep Attalus from asking for his brother's throne
    // (Polybius 30.2)
    { key: 'stratius', name: 'Stratius', power: 'pergamon', role: 'physician', who: 'the king\'s physician, whom he trusts with more than his health', from: -168, to: -167, born: -215, till: -166, stance: 50, sway: 0.6,
      wants: 'wants Attalus kept loyal to his brother',
      letter: { to: 'attalus', t: 'from the king for his brother Attalus, which Stratius wants in Attalus\' hands before the Senate can tempt him' } },
  ],
};

const CIRTA: Aula = {
  id: 'cirta', power: 'numidia', kings: ['Masinissa'], from: -172, to: -149, at: 'Cirta',
  men: [
    // Micipsa, Masinissa's eldest son; Scipio Aemilianus divided the kingdom among the three sons on the king's death,
    // Micipsa taking Cirta and the treasury (Appian, Punic Wars 106; Sallust, Jugurtha 5.6)
    { key: 'micipsa', name: 'Micipsa', power: 'numidia', role: 'heir', who: 'the king\'s eldest son and heir', from: -172, to: -149, born: -210, till: -118, stance: 40, sway: 0.7,
      wants: 'wants the kingdom whole after his father, and Rome\'s word on it',
      end: { how: 'keeps', y: -148, t: 'With Masinissa dead, Scipio divides the kingdom among his three sons: Micipsa keeps Cirta and the treasury, Gulussa leads the armies, and Mastanabal judges' } },
    // Gulussa, his father's envoy at Rome in 172 BC against Carthage's charges (Livy 42.23–24)
    { key: 'gulussa', name: 'Gulussa', power: 'numidia', role: 'general', who: 'the king\'s son, his envoy at Rome and the captain of his horse', from: -172, to: -149, born: -205, till: -145, stance: 60, sway: 0.6,
      wants: 'wants Rome to take his father\'s side against Carthage',
      letter: { to: 'rome', t: 'for the Senate, his father\'s answer to the charges of the Carthaginian envoys', till: -150 } },
    // Mastanabal, learned in Greek letters (Livy, Periochae 50), who had the judging of the kingdom (Appian, Punic 106)
    { key: 'mastanabal', name: 'Mastanabal', power: 'numidia', role: 'son', who: 'the king\'s son, learned in Greek letters and the law', from: -172, to: -149, born: -200, till: -140, stance: 30, sway: 0.4,
      wants: 'wants Greek books and Greek teachers, and a Roman who can find them' },
    // Misagenes, who led his father's horse and elephants to the Romans in Greece in 171 BC (Livy 42.29.8, 45.14.8)
    { key: 'misagenes', name: 'Misagenes', power: 'numidia', role: 'general', who: 'the king\'s son, who leads his father\'s horse and elephants to Rome\'s war in Greece', from: -171, to: -168, born: -195, till: -168, stance: 60, sway: 0.5,
      wants: 'wants the glory of Rome\'s war in Greece for his father\'s house' },
    // Masgaba, his father's envoy at Rome in 168 BC (Livy 45.13.12–17)
    { key: 'masgaba', name: 'Masgaba', power: 'numidia', role: 'son', who: 'the king\'s son, his envoy to the Senate', from: -170, to: -166, born: -195, till: -166, stance: 60, sway: 0.4,
      wants: 'wants the Senate to remember what his father gave its wars' },
  ],
};

const POTHINUS: Aula = {
  id: 'pothinus', power: 'ptolemies', kings: ['Cleopatra VII', 'Ptolemy XIII'], from: -50, to: -48, at: 'Alexandria',
  men: [
    // Pothinus the eunuch, who ruled for the boy Ptolemy XIII (Plutarch, Pompey 77; Caesar 48), put to death on Caesar's
    // order (Plutarch, Caesar 49; Caesar, Civil War 3.112)
    { key: 'pothinus', name: 'Pothinus', power: 'ptolemies', role: 'minister', who: 'the eunuch who rules for the boy king Ptolemy', from: -51, to: -48, born: -90, till: -48, stance: -20, sway: 0.9, rival: ['ganymedes', 'arsinoe4'],
      wants: 'wants the boy king to rule alone, without his sister Cleopatra',
      letter: { to: 'rome', t: 'for the Senate, in the boy king\'s name, asking Rome to own him as sole king' },
      end: { how: 'dies', y: -47, t: 'Pothinus, the eunuch who ruled for the boy king, has been put to death on Caesar\'s order', caesar: true } },
    // Achillas, the king's general, who with Septimius killed Pompey (Plutarch, Pompey 77–79; Caesar, Civil War 3.104),
    // killed on Arsinoe's order by Ganymedes (Alexandrian War 4)
    { key: 'achillas', name: 'Achillas', power: 'ptolemies', role: 'general', who: 'the captain of the king\'s army', from: -49, to: -48, born: -90, till: -48, stance: -30, sway: 0.6, rival: ['ganymedes'],
      wants: 'wants the army paid, and no Roman legions in Egypt',
      end: { how: 'dies', y: -47, t: 'Achillas, the king\'s general, has been killed on Arsinoe\'s order, and her eunuch Ganymedes leads the army in his place', caesar: true } },
    // Theodotus of Chios, the boy king's teacher of rhetoric, who counselled the murder of Pompey and fled Egypt after
    // (Plutarch, Pompey 77, 80)
    { key: 'theodotus', name: 'Theodotus', power: 'ptolemies', role: 'tutor', who: 'of Chios, the rhetor who teaches the boy king', from: -50, to: -48, born: -95, till: -42, stance: -10, sway: 0.5,
      wants: 'wants to be the man the boy king listens to',
      end: { how: 'leaves', y: -47, t: 'Theodotus of Chios, who counselled the murder of Pompey, has fled Egypt', caesar: true } },
    // Arsinoe IV, the king's younger sister, who fled to the army and was hailed queen, taken by Caesar and led in his
    // triumph at Rome (Alexandrian War 4, 33; Dio 43.19)
    { key: 'arsinoe4', name: 'Arsinoe', rec: 'Arsinoe, sister of Ptolemy XIII', power: 'ptolemies', role: 'sister', she: true, who: 'the king\'s younger sister', from: -50, to: -48, born: -68, till: -41, stance: -20, sway: 0.3, rival: ['pothinus'],
      wants: 'wants a crown of her own',
      end: { how: 'leaves', y: -47, t: 'Princess Arsinoe fled the palace to the army and was hailed queen; when the war was lost Caesar took her, to walk in his triumph at Rome', caesar: true } },
    // Ganymedes, the eunuch who brought Arsinoe up (Alexandrian War 4)
    { key: 'ganymedes', name: 'Ganymedes', power: 'ptolemies', role: 'tutor', who: 'the eunuch who brought up the princess Arsinoe', from: -49, to: -48, born: -85, till: -47, stance: -40, sway: 0.4, rival: ['achillas', 'pothinus'],
      wants: 'wants the princess on a throne, and himself behind it' },
  ],
};

const CTESIPHON: Aula = {
  id: 'ctesiphon', power: 'parthia', kings: ['Artabanus II'], from: 34, to: 36, at: 'Ctesiphon',
  men: [
    // Sinnaces, of great family and wealth, who with Abdus moved the nobles to send secretly to Rome for Phraates, and
    // later went over to Tiridates with his father Abdagaeses (Tacitus, Annals 6.31, 6.36–37)
    { key: 'sinnaces', name: 'Sinnaces', power: 'parthia', role: 'noble', who: 'a noble of great family and greater wealth', from: 34, to: 36, born: -5, till: 37, stance: 60, sway: 0.3, rival: ['orodes', 'hiero'],
      wants: 'wants a king from Rome in place of Artabanus, though he says it only to friends',
      letter: { to: 'rome', t: 'from the Parthian nobles for Caesar, asking for Phraates, King Phraates\' son, who lives in Rome', till: 35 },
      end: { how: 'leaves', y: 37, t: 'Sinnaces has gone over to Tiridates, the prince Rome sent, and brought his horsemen to the Roman camp' } },
    // Abdus, a eunuch and no less powerful for it among the Parthians; the king feasted him and gave him a slow poison
    // (Annals 6.31–32)
    { key: 'abdus', name: 'Abdus', power: 'parthia', role: 'minister', who: 'a eunuch, and among the Parthians no less powerful for it', from: 34, to: 35, born: -15, till: 35, stance: 60, sway: 0.5, rival: ['orodes'],
      wants: 'wants the king\'s power in other hands, though he smiles at the king\'s table',
      end: { how: 'dies', y: 36, t: 'Abdus the eunuch is dead: the king feasted him as a friend and gave him a slow poison' } },
    // Orodes, Artabanus' son, given the Parthian army against the Iberians and wounded by Pharasmanes (Annals 6.33–35)
    { key: 'orodes', name: 'Orodes', power: 'parthia', role: 'son', who: 'the king\'s son, whom he trusts with his army', from: 34, to: 35, born: 10, till: 35, stance: -40, sway: 0.7, rival: ['sinnaces'],
      wants: 'wants his father\'s enemies, and Rome\'s, put down' },
    // Abdagaeses, Sinnaces' father, the mainstay of the revolt, who brought the royal treasure over and ruled Tiridates'
    // court (Annals 6.36–37, 6.43–44)
    { key: 'abdagaeses', name: 'Abdagaeses', power: 'parthia', role: 'noble', who: 'Sinnaces\' father, a power among the nobles', from: 35, to: 36, born: -30, till: 37, stance: 50, sway: 0.4,
      wants: 'wants his son\'s plans to succeed without his own name on them',
      end: { how: 'leaves', y: 37, t: 'Abdagaeses has brought the king\'s treasure over to Tiridates, the prince Rome sent, and rules his court' } },
    // Hiero, governor of a great province, who went back to Artabanus and mocked Tiridates' youth (Annals 6.42–43)
    { key: 'hiero', name: 'Hiero', power: 'parthia', role: 'governor', who: 'who governs a great province of the kingdom', from: 36, to: 36, born: -10, till: 36, stance: -20, sway: 0.5,
      wants: 'wants to be on the winning side, whichever it is' },
    // Ornospades, once an exile who fought for Tiberius in the Dalmatian war and was made a Roman citizen, governor of
    // Mesopotamia, the first to cross to Vitellius with thousands of horse (Annals 6.37)
    { key: 'ornospades', name: 'Ornospades', power: 'parthia', role: 'governor', who: 'the governor of Mesopotamia, once an exile who fought for Tiberius in Dalmatia and was made a Roman citizen', from: 36, to: 36, born: -20, till: 36, stance: 70, sway: 0.3, rival: ['hiero'],
      wants: 'wants Rome to remember the citizen it made of him',
      end: { how: 'leaves', y: 37, t: 'Ornospades has crossed the Euphrates to the Roman camp with thousands of horsemen' } },
  ],
};

const CAESAREA: Aula = {
  // the court in the years the king's son was a boy and the queen lived (her death is not dated by the sources)
  id: 'caesarea', power: 'mauri', kings: ['Juba II'], from: -9, to: -6, at: 'Caesarea',
  men: [
    // Cleopatra Selene, daughter of Antony and Cleopatra, brought up by Octavia and married to Juba, "the most
    // accomplished of kings" (Plutarch, Antony 87); mother of the king Ptolemy (Strabo 17.3.7)
    { key: 'selene', name: 'Cleopatra Selene', rec: 'Cleopatra Selene', power: 'mauri', role: 'queen', she: true, who: 'the queen, daughter of Antony and Cleopatra, brought up in Octavia\'s house', from: -9, to: -6, born: -40, till: -6, stance: 50, sway: 0.7,
      wants: 'wants her court a Greek court worthy of her mother\'s house, and Rome\'s goodwill kept' },
    // Ptolemy, son of Juba and Selene, who reigned after his father (Strabo 17.3.7); born about 13–9 BC
    { key: 'ptolemy_m', name: 'Ptolemy', power: 'mauri', role: 'heir', who: 'the king\'s young son and heir', from: -9, to: -6, born: -11, till: 40, stance: 40, sway: 0.5,
      wants: 'wants nothing yet but a Roman friend for later; his tutors do the asking' },
    // Euphorbus, the king's physician, brother of Antonius Musa who cured Augustus; Juba named the plant euphorbia for
    // him (Pliny, Natural History 25.77–78)
    { key: 'euphorbus', name: 'Euphorbus', power: 'mauri', role: 'physician', who: 'the king\'s physician, brother of Antonius Musa who cured Caesar', from: -9, to: -6, born: -55, till: -6, stance: 50, sway: 0.4,
      wants: 'wants Greek medicine to keep its place at court, and his brother in Rome to hear well of him',
      letter: { to: 'rome', t: 'for his brother Antonius Musa, Caesar\'s physician' } },
  ],
};

export const AULAE: readonly Aula[] = [ALEXANDRIA, HEROD, PERGAMON, CIRTA, POTHINUS, CTESIPHON, CAESAREA];
/** Every courtier by key. */
export const AULICI: Readonly<Record<string, Aulicus>> = Object.fromEntries(AULAE.flatMap((a) => a.men.map((m) => [m.key, m])));
/** The court a courtier belongs to. */
export const AULA_OF: Readonly<Record<string, Aula>> = Object.fromEntries(AULAE.flatMap((a) => a.men.map((m) => [m.key, a])));

export const MATCHES: readonly AulaMatch[] = [
  // Herod fetched his sons from Rome and married Alexander to Glaphyra, daughter of Archelaus of Cappadocia (Josephus,
  // Jewish Antiquities 16.6–11); the kin bond and its wedding: data/alliances.ts glaphyra, engine/nuptiaeRegum.ts
  { id: 'glaphyra', court: 'herod', from: -18, to: -18, other: 'cappadocia', bond: 'glaphyra', who: 'alexander', them: 'Glaphyra', she: true,
    t: 'The king seeks a bride for his son Alexander, and King Archelaus of Cappadocia has a daughter, Glaphyra', holds: true,
    then: 'Alexander is to marry Glaphyra, King Archelaus\' daughter, and the two kings are kin', rome: true },
  // Syllaeus, who ran the Nabataean kingdom for Obodas, saw the widowed Salome at Herod's table and asked for her; he
  // would not take up the Jewish law, and Herod later made his sister marry his friend Alexas (Antiquities 16.220–228,
  // 17.10), about 11 BC
  { id: 'syllaeus', court: 'herod', from: -11, to: -10, other: 'nabataeans', who: 'salome', them: 'Syllaeus',
    t: 'Syllaeus, who runs the Nabataean kingdom for King Obodas, saw the king\'s sister Salome at the king\'s table and has asked for her hand', holds: false,
    then: 'Syllaeus will not take up the Jewish law, as the king requires of him, and the match is off; in time the king makes his sister marry his friend Alexas' },
  // Antiochus III betrothed his daughter Cleopatra to the boy Ptolemy V at the end of the war for Coele-Syria (Polybius
  // 18.51.10; Appian, Syrian Wars 5); they married at Raphia (Livy 35.13.4); data/alliances.ts cleopatra_syra
  { id: 'cleopatra_syra', court: 'alexandria', from: -196, to: -196, other: 'seleucids', bond: 'cleopatra_syra', them: 'Cleopatra', she: true,
    t: 'King Antiochus offers the boy king his daughter Cleopatra, and with her an end to the war for Coele-Syria', holds: true,
    then: 'The boy king is betrothed to Cleopatra, Antiochus\' daughter, and they will marry at Raphia', rome: true },
];

/** The record name of a courtier. */
export const recOf = (m: Aulicus): string => m.rec ?? m.name;
/** His words after his name, in a year. */
export const whoOf = (m: Aulicus, y: number): string => (typeof m.who === 'function' ? m.who(y) : m.who);
/** The year his end is told. */
export const endYear = (m: Aulicus): number => m.end?.y ?? m.to + 1;
