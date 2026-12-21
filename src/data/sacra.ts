// The gods of the known world (R497), for the World map's Gods view (ui/mapGods.tsx): the great sanctuaries Rome knew,
// each with what befell it in the game's years, and the roads by which foreign gods came to Rome, by vote of the Senate
// or by private devotion, and the years their rites were banned. The texts are fragments: a sanctuary's line follows
// its name ("Delphi, Apollo's oracle under Parnassus…"), a god's road follows the god's ("Asclepius came from…").
// Sources, by entry:
//  Delphi: Livy 22.57.5, 23.11.1–6 (Fabius Pictor after Cannae); Plutarch, Sulla 12.4–6 (the treasuries, the lyre);
//    Pausanias 10.7.1 (Nero's five hundred bronzes); Plutarch, On the Pythian Oracles (prose answers, his priesthood).
//  Delos: Thucydides 3.104.2 (no birth or death on the island); Polybius 30.31.10, Strabo 14.5.2 (free port, ten
//    thousand slaves a day); Appian, Mithridatic Wars 28, Pausanias 3.23.3–4 (88 BC, twenty thousand dead); Phlegon of
//    Tralles, FGrH 257 F 12.13 (the pirates' sack of 69 BC).
//  Ephesus: Appian, Mithridatic Wars 23 (the Romans dragged from the goddess); Dio 51.20.6 (Rome and Julius, 29 BC);
//    Jordanes, Getica 20.107, SHA Gallieni 6.2 (the Goths burn the temple).
//  Pessinus: Livy 29.10.4–11.8, 29.14.5–14 (the stone, 204 BC); Livy 38.18.9–10, Polybius 21.37.4–7 (the Galli meet
//    Manlius, 189 BC); Dionysius of Halicarnassus 2.19.4–5 (no Roman among her eunuch priests); Livy 36.36.3–4 (the
//    Palatine temple, 191 BC).
//  Epidaurus: Livy 10.47.6–7, Periochae 11; Valerius Maximus 1.8.2; Ovid, Metamorphoses 15.622–744 (the serpent, 291 BC);
//    Plutarch, Sulla 12.3 (Sulla sends for the offerings of Epidaurus and Olympia).
//  Olympia: Appian, Civil Wars 1.99 (the games of 80 BC held in Rome); Suetonius, Nero 24.2 (the ten-horse chariot).
//  Eleusis: Dio 51.4.1 (Augustus initiated, 31 BC); SHA Hadrian 13.1 (Hadrian, as Heracles and Philip); Pausanias
//    10.34.5, Aelius Aristides, Oration 22 (the Costoboci, AD 170); Dio 72.31.3, SHA Marcus 27.1 (Marcus initiated).
//  Ilium: Livy 37.37.2–3 (Lucius Scipio); Appian, Mithridatic Wars 53 (Fimbria's eleven days); Strabo 13.1.27, Lucan
//    9.964–999 (Caesar); Herodian 4.8.4–5 (Caracalla at Achilles' tomb).
//  Jerusalem: Josephus, Antiquities 14.72, Cicero, Pro Flacco 67 (Pompey, 63 BC); Antiquities 14.105–109 (Crassus);
//    15.380–425 (Herod's Temple, from 20/19 BC); 18.261–309 (Gaius' statue and Petronius); Jewish War 6.249–266 (the
//    burning, August AD 70); Dio 69.12.1 (Aelia Capitolina); Eusebius, Church History 4.6.3 (Jews barred); Eusebius,
//    Life of Constantine 3.25–40 (the church over the tomb).
//  Alexandria: Tacitus, Histories 4.83–84 (Serapis of the Ptolemies), 4.81, Suetonius, Vespasian 7.2 (the healings).
//  Emesa: Herodian 5.3.4–5 (the black stone), 5.5.3–9 (taken to Rome), 5.8.8 (the emperor murdered); SHA Aurelian
//    25.3–6 (Aurelian's thanks, 272).
//  Pergamon: Tacitus, Annals 4.37, Dio 51.20.7 (the temple of Rome and Augustus, 29 BC); Aelius Aristides, Sacred Tales.
//  Lugdunum: Livy, Periochae 139, Strabo 4.3.2, Suetonius, Claudius 2.1 (the altar, 1 August 10 BC; Dio 54.32.1 has
//    Drusus summon the Gauls in 12 BC); Eusebius, Church History 5.1 (the martyrs of AD 177).
//  Mona: Tacitus, Annals 14.29–30 (AD 60; 14.29.3 a refuge for fugitives). The Carnutes: Caesar, Gallic War 6.13.10; Suetonius, Claudius 25.5, Pliny,
//    Natural History 30.13 (the druids' religion abolished).
//  Eryx: Livy 22.9.10, 22.10.10, 23.31.9 (Venus Erycina vowed after Trasimene, dedicated on the Capitol, 215 BC).
//  Palmyra: the temple of Bel, dedicated AD 32 (its dedication inscription); SHA Aurelian 31.7–9 (the temple of the Sun
//    to be restored, 273).
//  Antioch: Acts 11:26. Smyrna: The Martyrdom of Polycarp 9.3. Carthage: Tertullian, Apology 50.13; The Passion of
//    Perpetua and Felicity; The Acts of Cyprian. Nicomedia: Lactantius, On the Deaths of the Persecutors 12 (the church,
//    23 February 303), 34–35 (Galerius' edict, April 311).
//  The roads: Bacchus, Livy 39.8.3–9.1 (a Greek brought the rites to Etruria), 39.13.8–9 (Paculla Annia of Campania
//    changed them), 39.17.6–18.9 and the Senate's decree on the Bacchanalia (186 BC); Isis,
//    Apuleius, Metamorphoses 11.30 (her college in Rome since Sulla's time), Dio 40.47.3–4, 42.26.2, Valerius Maximus
//    1.3.4 (the altars pulled down, 58–48 BC), Dio 47.15.4 (the temple voted, 43 BC), Josephus, Antiquities 18.65–80
//    (Tiberius, AD 19), Jewish War 7.123 (Vespasian and Titus in her temple, AD 71); Mithras, Plutarch, Pompey 24.5 (the
//    pirates' rites on Olympus), Statius, Thebaid 1.719–720 (Mithras in Rome by the 80s AD); Elagabal, Herodian 5.5–6,
//    Dio 80.11; the Unconquered Sun, Zosimus 1.61.2, SHA Aurelian 35.3, 39.6; Christ, Suetonius, Claudius 25.4,
//    Tacitus, Annals 15.44, Eusebius, Church History 6.41, 7.10–13, 8.2.4, Lactantius, On the Deaths of the Persecutors
//    13, 44.5, 48.
//  Beyond the frontier (R498): the Semnones' grove, Tacitus, Germania 39.1–2, Res Gestae 26.4 (their envoys, AD 5),
//    Dio 67.5.3 (Masyus and Ganna before Domitian); Tanfana, Tacitus, Annals 1.50.4–51.1 (AD 14); Baduhenna, Annals
//    4.72–73 (AD 28: the tribute of hides, nine hundred dead); the Altar of the Ubii, Annals 1.39.1, 1.57.2 (Segimundus,
//    its priest, in the year Germany rose); Sarmizegetusa, Herodotus 4.93–94 (Zalmoxis), Strabo 7.3.5, 7.3.11
//    (Decaeneus, the vines cut down), Dio 68.9.5–7 (the terms of 102, a garrison in the city), 68.14.3–5 (the city
//    taken, the treasure under the Sargetia); Ashtishat, Agathangelos, History of the Armenians (the temples of Vahagn,
//    the golden mother Anahit and Astghik pulled down, the first church built on their ground; 301 by the traditional
//    reckoning); Istakhr, Tabari, History of the Sasanians (Sasan the keeper of Anahita's fire temple at Istakhr,
//    Ardashir's heads of the slain hung in it), Kartir's inscription on the Ka'ba-ye Zardosht at Naqsh-e Rustam (Jews,
//    Christians, Manichaeans and others struck down); Petra, the Suda s.v. Theus Ares (Dushara, a black stone four feet
//    high and two wide), Dio 68.14.5 (Arabia made a province under Trajan); Ammon, Arrian, Anabasis 3.3–4 (Alexander),
//    Strabo 17.1.43 (the oracle almost abandoned, the Romans content with the Sibyl and the haruspices); Philae, the
//    trilingual stele of Cornelius Gallus (April 29 BC), Dio 53.23.5–7 (his fall and death, 26 BC), Procopius, Wars
//    1.19.29–37 (Diocletian, the Blemmyes and the Nobatae); Hierapolis, Lucian, On the Syrian Goddess 45, 49–51 (the
//    sacred fish, the spring festival), Plutarch, Crassus 17.9–10 (the treasure weighed, the stumble at the gate).
//  The faith goes out, and the old gods' end (R499): Armenia, Agathangelos, History of the Armenians (Gregory made bishop
//    at Caesarea, the king baptised), Eusebius, Church History 9.8.2 (Maximinus' war on the Armenians, Rome's Christian
//    friends and allies, 312); Iberia, Rufinus, Church History 10.11 (the captive woman, the king sends to Constantine
//    for priests); Aksum, Rufinus 10.9–10 (Frumentius, made bishop by Athanasius), Athanasius, Apology to Constantius 31
//    (Constantius' letter to Ezana and Saizana, 356); the Goths, Philostorgius 2.5 (Ulfilas made bishop by Eusebius, his
//    letters and Bible without the books of Kings), Auxentius' letter on Ulfilas and Jordanes, Getica 51.267 (the flock
//    led over the Danube and settled under the Haemus); the Himyarites, Philostorgius 3.4 (Theophilus the Indian, the
//    Cappadocian horses, the churches at Zafar and Aden); Seleucia, Eusebius, Life of Constantine 4.9–13 (the letter to
//    Shapur), Sozomen 2.9–14 (Shapur's persecution, Simeon and a hundred clergy; dated 341 or 344); the old gods,
//    Symmachus, Relatio 3 and Ambrose, Letters 17–18 (Gratian ends the state's payments and removes the altar of Victory,
//    382), Theodosian Code 16.10.10–12 (sacrifice forbidden, 391–392), 16.1.2 (the faith of Rome and Alexandria, 380).
//    Also: Philostorgius 2.5 (Ulfilas' Cappadocian grandparents), the Passion of Saint Saba (Athanaric's persecution,
//    369–372; Saba drowned in the Musaeus, 372), Socrates 4.33 (Fritigern takes Valens' faith), the Synod of Isaac (410,
//    the bishop of Seleucia-Ctesiphon made head of the Persian church). Frumentius is put at 333, while Athanasius sat at
//    Alexandria (328–335); Rufinus gives no year. The temples shut: Theodosian Code 16.10.10–12 (391–392); the Serapeum,
//    Rufinus 11.22–23, Socrates 5.16 (391); Eleusis, Eunapius, Lives of the Sophists 476 (Alaric, 396); Pessinus,
//    Ammianus 22.9.5–8 (Julian, 362); Ilium, Julian, Letter 19 (Pegasius); Petra, the letter on the rebuilding of the
//    Temple ascribed to Cyril of Jerusalem (the earthquake of 19 May 363); Philae, Procopius, Wars 1.19.34–37 and
//    Priscus fr. 27 (the Blemmyes still worship there in 453; Justinian shut it).
type LonLat = [number, number];

/** A dated line: from its year (and month, 0 = January), until its last year if it has one. The hover gives a line's year
 *  after it ("(86 BC)"), unless it is timeless, runs for a span (`to`), or its year is only a bound (`bare`). */
export interface SacrumLine { from: number; fromMonth?: number; to?: number; bare?: boolean; text: string }
export type SacrumKind = 'temple' | 'oracle' | 'mysteries' | 'altar' | 'grove' | 'church';
export interface Sacrum {
  id: string;
  /** the name written beside its mark: the town, so a capital the map names already is not named twice */
  name: string;
  at: LonLat;
  kind: SacrumKind;
  from: number;
  fromMonth?: number;
  to?: number;
  /** from when it lies burned, plundered past use or banned, and until when (drawn in ash) */
  ruin?: { from: number; fromMonth?: number; to?: number; word: string };
  /** R499: the year the old gods' sanctuary was shut (Theodosius' laws of 391–392, or the day it was pulled down or
   *  sacked), drawn in ash from then on */
  closed?: number;
  lines: SacrumLine[];
}
/** What the sanctuaries of the old gods say from 392 (Theodosian Code 16.10.10–12). */
const SHUT = 'Theodosius shut the temples of the old gods and forbade every sacrifice, even a lamp or incense at home';
export type RoadHow = 'vote' | 'devotion';
export interface GodRoad {
  id: string;
  /** the god, as the line begins: "Asclepius", "the Great Mother" */
  god: string;
  /** where the god came from, the road's start */
  from: LonLat;
  place: string;
  year: number;
  month?: number;
  /** the last year the road is drawn (a god whose worship ended, or whose road is long forgotten) */
  until?: number;
  /** by vote of the Senate (or an emperor's will), or by private devotion */
  how: RoadHow;
  /** a later vote (or an emperor's favour) that took a god of private devotion into Rome's public worship */
  votedFrom?: number;
  /** what the hover says of the god's public worship, where the plain words would mislead */
  voteLine?: string;
  /** the years the god's rites were banned in Rome (on a road out of the empire, in the land it reaches) */
  banned?: [number, number][];
  /** how far the road bows from the straight line, as a share of its length (negative: the other way) */
  bow: number;
  lines: SacrumLine[];
  /** R499: a road out of the empire, from `from` to here, and the land it reaches (absent: the road runs to Rome) */
  to?: LonLat;
  toPlace?: string;
  /** what the hover says of the god while worshipped privately there, or banned, where the plain words would mislead */
  devotionLine?: string;
  bannedLine?: string;
  /** one of the old gods: Rome stopped paying for their worship in 382 and forbade every sacrifice in 392 (R499) */
  oldGod?: true;
}
/** Gratian ended the state's payments to the old gods' priests and temples (382); Theodosius forbade every sacrifice to
 *  them, even at home (Theodosian Code 16.10.12, 392). */
export const OLD_GODS_UNPAID = 382;
export const OLD_GODS_BANNED = 392;

export const SACRA: Sacrum[] = [
  { id: 'delphi', name: 'Delphi', at: [22.5, 38.48], kind: 'oracle', from: -1000,
    closed: 392,
    lines: [
      { from: -1000, text: 'Apollo\'s oracle under Parnassus, where kings and cities send to ask the god what they should do' },
      { from: -216, fromMonth: 8, text: 'after Cannae the Senate sent Quintus Fabius Pictor here to ask how the gods might be appeased' },
      { from: -86, text: 'Sulla emptied its treasuries to pay his army; when his envoy heard the god\'s lyre sound in the shrine, Sulla wrote back that the god was glad to give' },
      { from: 50, bare: true, text: 'the god answers in plain prose now, and to fewer' },
      { from: 67, text: 'Nero carried off five hundred of its bronze statues' },
      { from: 95, to: 125, text: 'Plutarch of Chaeronea is one of its priests' },
      { from: 392, text: SHUT },
    ] },
  { id: 'delos', name: 'Delos', at: [25.27, 37.4], kind: 'temple', from: -1000,
    ruin: { from: -69, word: 'sacked' },
    lines: [
      { from: -1000, text: 'Apollo\'s birthplace, so holy that no one may be born or die on it' },
      { from: -166, to: -89, text: 'Rome made it a free port to ruin Rhodes in 166 BC, and its slave market can sell ten thousand in a day' },
      { from: -88, text: 'Mithridates\' men sacked it and killed twenty thousand, most of them Italians' },
      { from: -69, text: 'the pirates sacked it again, and it has never recovered' },
    ] },
  { id: 'ephesus', name: 'Ephesus', at: [27.36, 37.95], kind: 'temple', from: -1000,
    ruin: { from: 262, word: 'burned' },
    lines: [
      { from: -1000, text: 'the temple of Artemis, one of the seven wonders, whose altar gives sanctuary to all who reach it' },
      { from: -88, text: 'when Mithridates ordered every Roman in Asia killed, the Ephesians dragged those who had fled to the goddess from her very statues' },
      { from: -29, text: 'Augustus let the Romans of Asia build a temple here to Rome and the deified Julius' },
      { from: 262, text: 'the Goths burned the temple' },
    ] },
  { id: 'pessinus', name: 'Pessinus', at: [31.58, 39.33], kind: 'temple', from: -1000,
    closed: 392,
    lines: [
      { from: -1000, text: 'the sanctuary of the Mother of the Gods, whose priests, the Galli, are eunuchs' },
      { from: -204, text: 'Rome fetched her black stone from here to drive Hannibal out of Italy' },
      { from: -189, text: 'her priests came out in their robes to promise the consul Manlius victory over the Galatians' },
      { from: 362, text: 'the emperor Julian turned aside here on his way east to pray at the Mother\'s ancient shrine' },
      { from: 392, text: SHUT },
    ] },
  { id: 'epidaurus', name: 'Epidaurus', at: [23.08, 37.6], kind: 'temple', from: -1000,
    closed: 392,
    lines: [
      { from: -1000, text: 'the sanctuary of Asclepius, where the sick sleep in the god\'s hall and are healed in their dreams' },
      { from: -291, text: 'Rome sent here in a plague, and the god\'s serpent sailed to the Tiber and went ashore on the island, where his temple stands' },
      { from: -86, text: 'Sulla took its offerings to pay his army' },
      { from: 392, text: SHUT },
    ] },
  { id: 'olympia', name: 'Olympia', at: [21.63, 37.64], kind: 'temple', from: -1000,
    closed: 392,
    lines: [
      { from: -1000, text: 'Zeus\' sanctuary, where Phidias\' god of gold and ivory sits enthroned and the Greeks hold their games every four years' },
      { from: -86, text: 'Sulla took its offerings to pay his army' },
      { from: -80, text: 'Sulla called the athletes to Rome for his victory games, and only the boys\' sprint was run here' },
      { from: 67, text: 'Nero drove a ten-horse chariot in the games, fell out, and was crowned all the same' },
      { from: 392, text: SHUT },
    ] },
  { id: 'eleusis', name: 'Eleusis', at: [23.54, 38.04], kind: 'mysteries', from: -1000,
    closed: 392,
    ruin: { from: 170, to: 175, word: 'burned' },
    lines: [
      { from: -1000, text: 'the Mysteries of Demeter and her Daughter, which give those who have seen them a better hope in death' },
      { from: -31, text: 'Augustus was initiated here after Actium' },
      { from: 124, text: 'Hadrian was initiated here, as Heracles and Philip of Macedon had been' },
      { from: 170, text: 'the Costoboci, raiding down from beyond the Danube, burned the sanctuary' },
      { from: 176, text: 'Marcus Aurelius rebuilt the sanctuary and was initiated here' },
      { from: 392, text: SHUT },
      { from: 396, text: 'Alaric\'s Goths sacked the sanctuary, and the Mysteries were never held again' },
    ] },
  { id: 'ilium', name: 'Ilium', at: [26.24, 39.96], kind: 'temple', from: -1000,
    closed: 392,
    lines: [
      { from: -1000, text: 'Athena\'s temple on the citadel of Troy, the city of Aeneas, which Rome honours as its mother' },
      { from: -190, text: 'Lucius Scipio climbed to the citadel and sacrificed to Athena before crossing to fight Antiochus' },
      { from: -85, text: 'Fimbria sacked it, and boasted he had taken in eleven days what Agamemnon took ten years to take' },
      { from: -48, text: 'Caesar walked its ruins, freed it from tribute and gave it more land' },
      { from: 214, text: 'Caracalla came, sacrificed, and ran in armour round the tomb of Achilles' },
      { from: 354, text: 'the young Julian, passing through, found that its bishop kept Hector\'s shrine and Athena\'s temple unharmed, and the altars still warm' },
      { from: 392, text: SHUT },
    ] },
  { id: 'jerusalem', name: 'Jerusalem', at: [35.24, 31.78], kind: 'temple', from: -1000,
    ruin: { from: 70, fromMonth: 7, word: 'burned' },
    lines: [
      { from: -1000, text: 'the Temple of the God of the Jews, who has no image; only the high priest enters its inner room, once a year' },
      { from: -63, text: 'Pompey walked into its inner room and found no image of any god; he left the Temple\'s gold untouched' },
      { from: -54, text: 'Crassus took its treasure on his way to Parthia' },
      { from: -19, to: 63, text: 'Herod\'s masons are rebuilding it in white stone and gold, the greatest work in the East' },
      { from: 64, bare: true, text: 'Herod rebuilt it in white stone and gold, the greatest work in the East' },
      { from: 40, text: 'Gaius ordered his own statue set up inside; the legate Petronius delayed, and Gaius died first' },
      { from: 70, fromMonth: 7, text: 'Titus\' soldiers burned the Temple' },
      { from: 130, text: 'Hadrian founded a Roman colony, Aelia Capitolina, on its ruins' },
      { from: 135, text: 'after the last revolt no Jew may enter the city' },
      { from: 326, to: 335, text: 'Constantine is building a church over the tomb of Christ' },
      { from: 336, bare: true, text: 'Constantine built a church over the tomb of Christ' },
    ] },
  { id: 'serapeum', name: 'Alexandria', at: [29.9, 31.18], kind: 'temple', from: -246,
    closed: 391,
    lines: [
      { from: -246, bare: true, text: 'the Serapeum, the temple of Serapis, the god the Ptolemies made for Greeks and Egyptians alike' },
      { from: 70, text: 'Vespasian, newly hailed emperor, healed a blind man and a lame one here, as Serapis had told them he would in their dreams' },
      { from: 391, text: 'the Christians of Alexandria, led by their bishop Theophilus, pulled down the Serapeum; a soldier struck the god\'s statue with an axe, and the sky did not fall' },
    ] },
  { id: 'emesa', name: 'Emesa', at: [36.71, 34.73], kind: 'temple', from: -64,
    closed: 392,
    lines: [
      { from: -64, bare: true, text: 'the black stone of Elagabal, the sun-god, kept by the town\'s priest-kings' },
      { from: 218, to: 221, text: 'its young high priest is emperor, and has taken the god\'s stone to Rome' },
      { from: 222, text: 'its priest-emperor was murdered in Rome' },
      { from: 272, text: 'Aurelian came here after beating Zenobia, and said the god had fought for him' },
      { from: 392, text: SHUT },
    ] },
  { id: 'pergamon', name: 'Pergamon', at: [27.18, 39.13], kind: 'temple', from: -1000,
    closed: 392,
    lines: [
      { from: -1000, text: 'the sanctuary of Asclepius, where the sick come from all Asia to sleep and dream' },
      { from: -29, text: 'Augustus let the Greeks of Asia build a temple here to Rome and to himself, the first to a living emperor' },
      { from: 145, to: 170, text: 'the orator Aelius Aristides lives in the sanctuary, and writes down what the god tells him in his dreams' },
      { from: 392, text: SHUT },
    ] },
  { id: 'lugdunum', name: 'Lugdunum', at: [4.83, 45.77], kind: 'altar', from: -12,
    lines: [
      { from: -12, text: 'the altar of Rome and Augustus, where the chiefs of the sixty peoples of Gaul gather every first of August' },
      { from: 177, text: 'its Christians were tortured and thrown to the beasts in the amphitheatre' },
    ] },
  // Rome hears of the druids from Caesar's war in Gaul, and of Mona once Claudius' legions are in Britain
  { id: 'mona', name: 'Mona', at: [-4.35, 53.25], kind: 'grove', from: 43,
    ruin: { from: 60, word: 'cut down' },
    lines: [
      { from: 43, bare: true, text: 'the druids\' island, with its sacred groves, a refuge for the Britons who will not submit' },
      { from: 60, text: 'Suetonius Paulinus crossed the strait and cut down its groves, where the druids sacrificed captives' },
    ] },
  { id: 'carnutes', name: 'the Carnutes\' grove', at: [1.6, 48.1], kind: 'grove', from: -58,
    ruin: { from: 43, word: 'banned' },
    lines: [
      { from: -58, bare: true, text: 'where the druids of all Gaul meet once a year, on consecrated ground, to judge between men' },
      { from: 43, text: 'Claudius abolished the druids\' religion' },
    ] },
  { id: 'eryx', name: 'Eryx', at: [12.59, 38.04], kind: 'temple', from: -1000,
    closed: 392,
    lines: [
      { from: -1000, text: 'the mountain temple of Venus of Eryx, with its sacred doves' },
      { from: -215, text: 'Rome vowed her a temple after Trasimene, and Fabius Maximus dedicated it on the Capitol' },
      { from: 392, text: SHUT },
    ] },
  { id: 'palmyra', name: 'Palmyra', at: [38.27, 34.55], kind: 'temple', from: 32,
    closed: 392,
    lines: [
      { from: 32, text: 'the great temple of Bel, god of the caravan city' },
      { from: 273, text: 'Aurelian\'s soldiers sacked the city when it rose again, and he wrote that its temple of the Sun must be restored' },
      { from: 392, text: SHUT },
    ] },
  { id: 'antioch', name: 'Antioch', at: [36.16, 36.2], kind: 'church', from: 40,
    lines: [{ from: 40, bare: true, text: 'the city where the followers of Christ were first called Christians' }] },
  { id: 'smyrna', name: 'Smyrna', at: [27.14, 38.42], kind: 'church', from: 156,
    lines: [{ from: 156, text: 'its old bishop Polycarp was burned in the stadium, saying that he had served Christ for eighty-six years' }] },
  { id: 'carthage', name: 'Carthage', at: [10.32, 36.85], kind: 'church', from: 197,
    lines: [
      { from: 197, text: 'the Christian Tertullian wrote here that the blood of martyrs is seed' },
      { from: 203, text: 'Perpetua, a young mother of good family, and her slave Felicity were killed by the beasts in the amphitheatre' },
      { from: 258, text: 'its bishop Cyprian was beheaded outside the city' },
    ] },
  { id: 'nicomedia', name: 'Nicomedia', at: [29.92, 40.77], kind: 'church', from: 303, fromMonth: 1,
    ruin: { from: 303, fromMonth: 1, to: 310, word: 'pulled down' },
    lines: [
      { from: 303, fromMonth: 1, text: 'whose church the prefect\'s men broke into on the feast of the Terminalia; they burned its scriptures and pulled it down' },
      { from: 311, fromMonth: 3, text: 'the dying Galerius let the Christians meet again' },
    ] },
  // —— R499: the churches beyond the frontier ——
  { id: 'aksum', name: 'Aksum', at: [38.72, 14.13], kind: 'church', from: 333,
    lines: [{ from: 333, bare: true, text: 'the city of the Ethiopian kings, who raise great stelae of a single stone; King Ezana has taken the faith of the Christians' }] },
  { id: 'seleucia', name: 'Seleucia', at: [44.52, 33.1], kind: 'church', from: 300,
    ruin: { from: 341, to: 378, word: 'persecuted' },
    lines: [
      { from: 300, bare: true, text: 'the church of the Christians of Persia, whose bishop sits at the gates of the King of Kings\' capital' },
      { from: 324, text: 'Constantine wrote to King Shapur that he rejoiced to hear the finest provinces of Persia were full of Christians, and commended them to his care' },
      { from: 341, bare: true, text: 'at war with Rome, Shapur called the Christians the emperor\'s friends, doubled their taxes, and had Bishop Simeon beheaded with a hundred of his clergy; their churches were pulled down' },
      { from: 379, text: 'the persecution ended with Shapur\'s death, after forty years' },
      { from: 410, text: 'King Yazdegerd let the bishops of Persia meet in council here, and made the bishop of Seleucia head of all the Christians in his kingdom' },
    ] },
  // —— R498: the gods beyond the frontier, in the years Rome knew them ——
  { id: 'semnones', name: 'the Semnones\' grove', at: [13.0, 52.4], kind: 'grove', from: 5,
    lines: [
      { from: 5, bare: true, text: 'where every people of the Suebi sends envoys at a fixed season, and the rites begin with the killing of a man; no one enters it unless he is bound, to show that he is lesser than the god' },
      { from: 92, text: 'their king Masyus went to Rome with Ganna, the seer who speaks for the gods among the Germans since Veleda, and Domitian received them with honour' },
    ] },
  { id: 'tanfana', name: 'Tanfana', at: [8.0, 51.55], kind: 'temple', from: 14, fromMonth: 9,
    ruin: { from: 14, fromMonth: 9, word: 'levelled' },
    lines: [
      { from: 14, fromMonth: 9, text: 'the temple of the Marsi, most famous among the German peoples there; Germanicus\' men fell on the Marsi by night at a festival, laid waste fifty miles with sword and fire, and levelled it to the ground' },
    ] },
  { id: 'baduhenna', name: 'Baduhenna\'s grove', at: [5.8, 53.1], kind: 'grove', from: 28,
    lines: [
      { from: 28, text: 'where the Frisians, risen against a tribute of ox-hides that a Roman officer had raised past bearing, cut down nine hundred Roman soldiers' },
    ] },
  { id: 'ubii', name: 'the Altar of the Ubii', at: [6.96, 50.94], kind: 'altar', from: -2,
    lines: [
      { from: -2, bare: true, text: 'raised to Rome and Augustus by the Rhine, where the German peoples were to meet as the Gauls meet at Lugdunum' },
      { from: 9, text: 'Segimundus, son of Segestes, whom Rome had made its priest, tore off his priest\'s fillets and fled to the rebels when Germany rose' },
    ] },
  { id: 'sarmizegetusa', name: 'Sarmizegetusa', at: [23.31, 45.62], kind: 'temple', from: -60,
    ruin: { from: 106, fromMonth: 7, word: 'razed' },
    lines: [
      { from: -60, bare: true, text: 'the Dacians\' city in the mountains, sacred to Zalmoxis, the god who promises his own that they do not die but go to him' },
      { from: -60, to: -44, text: 'the high priest Decaeneus sits at King Burebista\'s side, and has persuaded the Dacians to cut down their vines and live without wine' },
      { from: 102, to: 104, text: 'Decebalus, beaten in his first war with Trajan, has had to give up his engines and his Roman deserters and pull down his forts, and a Roman garrison holds his city' },
      { from: 106, fromMonth: 7, text: 'Trajan\'s army took the city and pulled down its sanctuaries, and Decebalus\' treasure was found where he had buried it under the bed of the river Sargetia' },
    ] },
  { id: 'ashtishat', name: 'Ashtishat', at: [41.37, 38.93], kind: 'temple', from: -69,
    ruin: { from: 301, word: 'pulled down' },
    lines: [
      { from: -69, bare: true, text: 'the holy place of Armenia, with the temples of Vahagn the dragon-slayer, of Anahit the golden mother and of Astghik' },
      { from: 301, text: 'Gregory, whom King Tiridates had kept for years in a pit, converted the king and his court; the temples were pulled down, and the first church of Armenia was built on their ground' },
    ] },
  { id: 'istakhr', name: 'Istakhr', at: [52.91, 29.98], kind: 'temple', from: 224,
    lines: [
      { from: 224, text: 'the fire temple of Anahita, whose keepers were the forefathers of the new kings of Persia; Ardashir sent the heads of the enemies he had killed to be hung in it' },
      { from: 280, bare: true, text: 'the high priest Kartir has had it carved on the rock nearby that he struck down the Jews, the Christians, the Manichaeans and the followers of every other faith in the empire' },
    ] },
  { id: 'petra', name: 'Petra', at: [35.44, 30.33], kind: 'temple', from: -62,
    closed: 392,
    lines: [
      { from: -62, bare: true, text: 'the rock city of the Nabataeans, whose god Dushara stands in his temple as a black stone four feet high, without a face' },
      { from: 106, text: 'Trajan\'s legate made the Nabataeans\' kingdom the province of Arabia, and Dushara keeps his stone and his feast' },
      { from: 363, fromMonth: 4, text: 'an earthquake threw down much of the city' },
      { from: 392, text: SHUT },
    ] },
  { id: 'ammon', name: 'Ammon', at: [25.52, 29.2], kind: 'oracle', from: -1000,
    lines: [
      { from: -1000, text: 'the oracle of Zeus in its oasis in the desert, where the priest greeted Alexander as the god\'s son' },
      { from: -25, bare: true, text: 'the oracle has almost fallen silent, for the Romans are content with the Sibyl\'s verses and the signs their haruspices read' },
    ] },
  { id: 'philae', name: 'Philae', at: [32.88, 24.02], kind: 'temple', from: -1000,
    lines: [
      { from: -1000, text: 'the island of Isis at the first cataract, where the Nile comes into Egypt' },
      { from: -29, fromMonth: 3, text: 'Cornelius Gallus, the first prefect of Egypt, set up a stone here boasting that he had carried Roman arms beyond the cataract, where neither Rome nor the kings of Egypt had gone before' },
      { from: -26, text: 'Augustus renounced his friendship over his boasting, and Gallus took his own life' },
      { from: 298, text: 'Diocletian drew the frontier back to Philae, paid the Blemmyes and the Nobatae a yearly gold, and let them share its temples, hoping a shared worship would keep the peace' },
      { from: 392, bare: true, text: 'its temple of Isis stays open when the others are shut, for by Diocletian\'s treaty the Blemmyes and Nobatae worship here' },
    ] },
  { id: 'hierapolis', name: 'Hierapolis', at: [37.95, 36.52], kind: 'temple', from: -1000,
    closed: 392,
    lines: [
      { from: -1000, text: 'the temple of the Syrian Goddess, whose sacred fish swim in her lake, and whose priests geld themselves at her spring festival' },
      { from: -54, text: 'Crassus spent many days weighing the goddess\'s treasure on his way to war with Parthia, and as he left her temple his son stumbled at the gate and he fell over him' },
      { from: 392, text: SHUT },
    ] },
];

export const GOD_ROADS: GodRoad[] = [
  { id: 'asclepius', god: 'Asclepius', from: [23.08, 37.6], place: 'Epidaurus', year: -291, how: 'vote', bow: 0.08, oldGod: true,
    lines: [{ from: -291, text: 'came from Epidaurus in a plague, as a serpent on a Roman ship, and has his temple on the Tiber island' }] },
  { id: 'venus', god: 'Venus of Eryx', from: [12.59, 38.04], place: 'Eryx', year: -215, how: 'vote', bow: 0.24, oldGod: true,
    lines: [{ from: -215, text: 'was vowed a temple after Trasimene, at the Sibylline Books\' command, and has it on the Capitol' }] },
  { id: 'magna', god: 'the Great Mother', from: [31.58, 39.33], place: 'Pessinus', year: -204, month: 3, how: 'vote', bow: 0.15, oldGod: true,
    lines: [
      { from: -204, fromMonth: 3, text: 'came from Pessinus as a black stone while Hannibal was in Italy, and the best man in Rome received her at Ostia; no Roman may be one of her eunuch priests' },
      { from: -191, text: 'she has her temple on the Palatine, and her games every April' },
    ] },
  { id: 'bacchus', god: 'Bacchus', from: [14.25, 41.08], place: 'Campania', year: -190, until: -160, how: 'devotion', banned: [[-186, -160]], bow: 0.35,
    lines: [
      { from: -190, text: 'came secretly from Etruria and Campania, with initiations by night, and spread through Rome like a plague' },
      { from: -186, text: 'the Senate banned his rites: seven thousand were named, many were put to death, and no more than five may meet to worship him' },
    ] },
  { id: 'isis', god: 'Isis', from: [29.9, 31.18], place: 'Alexandria', year: -80, how: 'devotion', votedFrom: -43, banned: [[-58, -44], [19, 37]], bow: -0.1, oldGod: true,
    lines: [
      { from: -80, text: 'came from Egypt with the traders of Delos and Puteoli, and her priests have kept a college in Rome since Sulla\'s time' },
      { from: -58, text: 'the Senate pulled her altars down from the Capitol again and again, and the people put them back' },
      { from: -43, text: 'the triumvirs voted her and Serapis a temple' },
      { from: 19, text: 'Tiberius crucified her priests and threw her statue into the Tiber over a seduction in her temple' },
      { from: 71, text: 'Vespasian and Titus spent the night before their triumph in her temple on the Field of Mars' },
    ] },
  { id: 'mithras', god: 'Mithras', from: [30.55, 36.42], place: 'Olympus in Lycia', year: 80, how: 'devotion', bow: 0.05, oldGod: true,
    lines: [
      // Plutarch, Pompey 24.5: the pirates of Olympus "celebrated secret rites, among which those of Mithras continue to the
      // present time, having been first instituted by them". Statius, Thebaid 1.719-720 (c. AD 80-92), knows Mithras in Rome.
      { from: 80, text: 'came, men say, with the Cilician pirates, who kept his secret rites on Mount Olympus in Lycia in Pompey\'s day; men have begun to meet for them in caves under the streets of Rome' },
      { from: 140, bare: true, text: 'soldiers have carried his rites to every frontier, and his caves stand on the Rhine, the Danube and the Wall in Britain' },
    ] },
  { id: 'elagabal', god: 'Elagabal', from: [36.71, 34.73], place: 'Emesa', year: 219, until: 221, how: 'vote', bow: 0.2, voteLine: 'The emperor has set this god over all the gods of Rome.',
    lines: [{ from: 219, text: 'came from Emesa as a black stone with his high priest, the emperor, who has set him above Jupiter and dances before his altar in Syrian robes' }] },
  { id: 'sol', god: 'the Unconquered Sun', from: [38.27, 34.55], place: 'Palmyra', year: 274, how: 'vote', bow: 0.12, oldGod: true,
    lines: [{ from: 274, text: 'has a temple Aurelian built him from the spoils of Palmyra, and pontiffs of his own' }] },
  { id: 'christ', god: 'Christ', from: [35.24, 31.78], place: 'Jerusalem', year: 49, how: 'devotion', votedFrom: 313, voteLine: 'The emperor himself builds his churches and honours his bishops.', banned: [[64, 68], [250, 251], [257, 259], [303, 312]], bow: -0.04,
    lines: [
      { from: 49, text: 'came with the Jews of the East: Claudius expelled the Jews of Rome for rioting at the instigation of one Chrestus' },
      { from: 64, fromMonth: 7, text: 'after the great fire Nero had the Christians torn by dogs and burned as torches in his gardens' },
      { from: 250, text: 'Decius ordered every man in the empire to sacrifice before witnesses and carry a certificate that he had' },
      { from: 257, text: 'Valerian forbade their meetings and had their clergy killed' },
      { from: 260, text: 'Gallienus gave them back their churches and their burial grounds' },
      { from: 303, fromMonth: 1, text: 'Diocletian ordered their churches pulled down and their scriptures burned' },
      { from: 312, fromMonth: 9, text: 'Constantine conquered at the Milvian Bridge under the sign of Christ' },
      { from: 313, text: 'the emperors granted Christians and all others free choice of worship' },
      { from: 380, fromMonth: 1, text: 'Theodosius commanded every people he rules to keep the faith of the bishops of Rome and Alexandria' },
    ] },
  // —— R499: the faith goes out beyond the frontier ——
  { id: 'christ_armenia', god: 'Christ', from: [35.48, 38.72], place: 'Caesarea in Cappadocia', to: [41.37, 38.93], toPlace: 'Armenia', year: 301, how: 'vote', bow: 0.14,
    voteLine: 'Armenia is a Christian kingdom.',
    lines: [
      { from: 301, text: 'went out to Armenia with Gregory, whom the bishop of Caesarea made bishop of the Armenians; King Tiridates and his court were baptised, the first king to make Christ the god of his kingdom' },
      { from: 312, text: 'Maximinus made war on the Armenians, Rome\'s friends and allies of old, for they are Christians and would not sacrifice to his gods' },
    ] },
  { id: 'christ_iberia', god: 'Christ', from: [28.98, 41.01], place: 'Constantinople', to: [44.72, 41.84], toPlace: 'Iberia', year: 330, month: 4, how: 'vote', bow: 0.1,
    voteLine: 'The king of the Iberians has made Christ the god of his kingdom.',
    lines: [{ from: 330, bare: true, text: 'went out to the Iberians under the Caucasus, where a captive Christian woman healed the queen and won the king, who sent to Constantine for priests to teach his people' }] },
  { id: 'christ_aksum', god: 'Christ', from: [29.9, 31.18], place: 'Alexandria', to: [38.72, 14.13], toPlace: 'Aksum', year: 333, how: 'vote', bow: 0.06,
    voteLine: 'The king of Aksum strikes the cross on his coins.',
    lines: [
      { from: 333, bare: true, text: 'went out to Aksum with Frumentius, a Tyrian carried there a captive as a boy, whom Athanasius of Alexandria made bishop of the Aksumites' },
      { from: 356, text: 'Constantius wrote to the kings of Aksum, Ezana and Saizana, demanding that they send Frumentius to Alexandria to be examined by the emperor\'s own bishop' },
    ] },
  { id: 'christ_goths', god: 'Christ', from: [28.98, 41.01], place: 'Constantinople', to: [27.5, 46.8], toPlace: 'the Goths', year: 341, how: 'devotion', banned: [[348, 349], [369, 372]], bow: -0.12,
    devotionLine: 'Among the Goths the faith is a few men\'s, at their chiefs\' mercy.',
    bannedLine: 'The chiefs of the Goths are hunting down the Christians among them.',
    lines: [
      { from: 341, text: 'went out to the Goths beyond the Danube with Ulfilas, grandson of Cappadocians the Goths carried off, whom Eusebius of Nicomedia made their bishop' },
      { from: 348, text: 'a Gothic chief drove the Christians out, and Ulfilas led his flock across the Danube, where Constantius settled them at the foot of the Haemus' },
      { from: 350, bare: true, text: 'Ulfilas has made letters for the Goths\' tongue to write the scriptures in, leaving out the books of Kings, lest a warlike people grow more warlike' },
      { from: 369, text: 'after his war with Valens, Athanaric, judge of the Goths, set his men to make the Christians among them eat meat offered to the gods' },
      { from: 372, fromMonth: 3, text: 'Athanaric\'s men drowned a Christian, Saba, in a river for refusing it' },
      { from: 376, text: 'Fritigern\'s Goths, driven by the Huns, crossed the Danube into the empire; Fritigern had taken the emperor Valens\' faith, and his people with him' },
    ] },
  { id: 'christ_himyar', god: 'Christ', from: [29.9, 31.18], place: 'Alexandria', to: [44.4, 14.2], toPlace: 'the Himyarites', year: 354, how: 'devotion', bow: -0.08,
    devotionLine: 'It is the faith of a few among them, and of the empire\'s merchants.',
    lines: [{ from: 354, bare: true, text: 'went out to the Himyarites with Theophilus the Indian, whom Constantius sent with two hundred Cappadocian horses as a gift for their king; the king let him build churches at Zafar and at Aden, where the empire\'s merchants put in' }] },
];

const at = (y: number, m: number): number => y * 12 + m;
/** The sanctuary stands on the map in this year and month. Pure. */
export const sacrumShown = (x: Sacrum, year: number, month: number): boolean =>
  at(year, month) >= at(x.from, x.fromMonth ?? 0) && (x.to === undefined || year <= x.to);
/** It lies burned, sacked, banned or shut this year. Pure. */
export const inRuin = (x: Sacrum, year: number, month: number): boolean =>
  (x.closed !== undefined && year >= x.closed)
  || (!!x.ruin && at(year, month) >= at(x.ruin.from, x.ruin.fromMonth ?? 0) && (x.ruin.to === undefined || year <= x.ruin.to));
/** The god's road is drawn this year. Pure. */
export const roadShown = (r: GodRoad, year: number, month: number): boolean => at(year, month) >= at(r.year, r.month ?? 0) && (r.until === undefined || year <= r.until);
/** Its rites are banned in Rome this year. Pure. */
export const roadBanned = (r: GodRoad, year: number): boolean => !!r.banned?.some(([a, b]) => year >= a && year <= b);
/** How the god stands in Rome (or, on a road out of the empire, in the land it reaches) this year: banned, taken in by
 *  vote, or come by private devotion; the old gods lose Rome's payments in 382 and their rites in 392. Pure. */
export const roadState = (r: GodRoad, year: number): 'banned' | RoadHow => {
  if (roadBanned(r, year) || (r.oldGod && year >= OLD_GODS_BANNED)) return 'banned';
  if (r.oldGod && year >= OLD_GODS_UNPAID) return 'devotion';
  return r.how === 'vote' || (r.votedFrom !== undefined && year >= r.votedFrom) ? 'vote' : 'devotion';
};
/** The lines whose time has come and not passed, in order. Pure. */
export const sacrumLines = (lines: SacrumLine[], year: number, month: number): string[] =>
  lines.filter((l) => at(year, month) >= at(l.from, l.fromMonth ?? 0) && (l.to === undefined || year <= l.to)).map((l) => l.text);
