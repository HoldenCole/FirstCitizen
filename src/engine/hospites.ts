// The nobles of each court beyond the frontier who could be a Roman's guest-friend, and the towns they write from
// (moved here from engine/abroad.ts so that engine/tieAbroad.ts can name an inherited guest-friend at the start of a
// game without loading the scenes). Pure: no events, no dice.
import type { GameState } from './types';
import { POWER_DEFS, rulerIn, seatIn, type PowerDef } from '../data/powers';
import { rulerNow } from './foreignState';

// Names for a noble of each court: [name, first year, last year] marks a man history knows, offered only in his own
// years, and in them before any other (hostNames); plain names are names of that people, for any year. A court not
// listed borrows its region's names. A noble is never the man who reigns over his people that year (hostNames), and a
// man history makes their ruler in his own years is not listed at all: Diviciacus the Aeduan, Cicero's guest, is the
// Gauls' chief of 61–57 BC (data/powersWest.ts).
// R468: six centuries need more than three names a court. Every court has at least three plain names, most four or
// more: names of commoners and of nobles who never reigned, from the inscriptions where the histories name only kings.
// A famous man is dated to his own years, never plain; a king is not listed; the men history names stand with their
// contemporaries where the sources allow, so that a court seldom offers one man alone. The sources are in the comment
// above each list, never in what the player reads.
// A plain name may also carry the years its people bore such names, [name, from, to, 'plain']: the Rhine Germans' names of
// Tiberius' day are not the Franks' and the Alamanni's, and the Picts' names Adomnán gives belong to the Picts' centuries
// (consultant review 37). It is offered as a plain name, but only in those years.
type Host = string | [name: string, from: number, to: number] | [name: string, from: number, to: number, plain: 'plain'];
const hostName = (h: Host): string => (typeof h === 'string' ? h : h[0]);
/** A plain name this year: an undated one, or one whose years these are. */
const plainIn = (h: Host, year: number): boolean => typeof h === 'string' || (h.length === 4 && year >= h[1] && year <= h[2]);
/** A man history knows, offered in his own years before any other. */
const knownIn = (h: Host, year: number): boolean => typeof h !== 'string' && h.length === 3 && year >= h[1] && year <= h[2];
const HOSPITES: Record<string, Host[]> = {
  // the commonest Punic names, borne by men of the great houses in every generation (Polybius and Livy name several
  // Carthaginians called Hanno, Himilco, Gisgo, Bostar and Bomilcar)
  carthage: ['Hanno', 'Bomilcar', 'Himilco', 'Gisgo', 'Bostar'],
  // Misagenes, Masinissa's son, who led his father's horse and elephants to the Romans in Greece in 171 BC and was
  // driven to Brundisium by a storm on his way home (Livy 42.29.8, 45.14.8), and Masgaba, another son, his father's
  // envoy at Rome in 168 BC (Livy 45.13.12–17); Nabdalsa, a noble of great wealth, much loved by his people (Sallust,
  // Jugurtha 70), and Bomilcar, Jugurtha's confidant, from the Muthul to his death (Sallust, Jugurtha 49–52, 61, 70–72);
  // Masintha, the young noble Caesar defended against King Hiempsal and hid in his house (Suetonius, Julius 71); and
  // Saburra, King Juba's general against Curio (Caesar, Civil War 2.38–42; African War 95), all in their own years. For
  // any year: Naravas, the name of the Massylian noble who rode over to Hamilcar with two thousand horse a generation
  // before the kingdom (Polybius 1.78); Ateban, of the Libyan and Punic inscription of the mausoleum at Thugga (RIL 1);
  // and Abdeshmun and Baalyaton, Punic names of the stelae of El Hofra at Cirta, which date themselves by the Numidian
  // kings' years. Not Gulussa or Mastanabal, who shared the kingdom with Micipsa from 148 BC (Sallust, Jugurtha 5.6), nor
  // Massiva, a claimant murdered in Rome in 110 BC (35)
  numidia: [['Misagenes', -171, -168], ['Masgaba', -170, -166], ['Nabdalsa', -112, -106], ['Bomilcar', -109, -107], ['Masintha', -63, -60], ['Saburra', -50, -46], 'Naravas', 'Ateban', 'Abdeshmun', 'Baalyaton'],
  // Dabar, of Masinissa's blood, dear to King Bocchus and a friend to the Romans (Sallust, Jugurtha 108), and Volux, the
  // king's son, who brought Sulla through Jugurtha's country (Sallust, Jugurtha 101, 105–107), in their own years. Few
  // Moorish names survive beside the kings': Mazippa, who led the Moors in Tacfarinas' war (Tacitus, Annals 2.52); Bostar,
  // father of Marcus Valerius Severus of Volubilis, who led the auxiliaries against Aedemon (the Volubilis decree, IAM II
  // 448); Izelta, father of Severus' wife Fabia Bira (her dedication at Volubilis); and Arish, a Punic name of the African
  // towns. Not Mastanesosus, king about 62 BC (Cicero, Against Vatinius 12)
  mauri: [['Dabar', -107, -104], ['Volux', -106, -105], 'Mazippa', 'Bostar', 'Izelta', 'Arish'],
  // Moritasgus, king of the Senones when Caesar came (Gallic War 5.54), Eporedorix, Cotus and Viridomarus, Aedui of
  // Caesar's war (7.32–33, 7.38–40, 7.54–55), and Epasnactus the Arvernian, "the Roman people's great friend", who gave
  // up Lucterius in 51 BC (8.44), only in their own years; for any year, Segomarus, a citizen of Nemausus who gave a
  // sacred grove to Belesama, Cassitalus son of Versicnos, who made a vow at Nemausus (two Gallo-Greek dedications, of
  // Vaison and Nîmes), Dannotalus, father of the Martialis who gave a building to Ucuetis at Alesia (the Gallo-Latin
  // inscription of Alise-Sainte-Reine), and Togirix, a Sequanian whose name is on his people's coins
  gauls: [['Moritasgus', -60, -55], ['Eporedorix', -58, -51], ['Cotus', -53, -51], ['Viridomarus', -54, -51], ['Epasnactus', -52, -51], 'Segomarus', 'Cassitalus', 'Dannotalus', 'Togirix'],
  // Segestes, the Cheruscan noble who warned Varus, was rescued by Germanicus and watched his triumph (Tacitus, Annals
  // 1.55–58; Strabo 7.1.4); Segimer, Arminius' father (Velleius 2.118.2), whose name Segestes' brother also bore when he
  // gave himself up in AD 15 (Annals 1.71); and Inguiomerus, Arminius' uncle, a man of old standing with the Romans
  // (Annals 1.60, 2.45), in their own years. Semno, leader of the Lugii, taken with his son, and Igillus, who led the
  // Vandals and Burgundians against Probus (Zosimus 1.67–68); Rando, an Alamannic prince who fell on Mogontiacum while
  // its people were in church (Ammianus 27.10.1); Bitheridus, a chief of the Bucinobantes whom Valentinian set over
  // soldiers (29.4.7); and Marcomer and Sunno, the Franks' leaders who crossed the Rhine in 388 (Sulpicius Alexander in
  // Gregory of Tours, History of the Franks 2.9), in their own years. Plain names, in the years such names were borne:
  // until the Franks and the Alamanni, Catumerus, a chief of the Chatti (Annals 11.16), Mallovendus, a leader of the
  // Marsi (Annals 2.25), Deudorix son of Baetorix, a Sugambrian led in Germanicus' triumph (Strabo 7.1.4), and Cruptorix,
  // a Frisian who had once served in Rome's pay (Annals 4.73); from the third century Hnaudifridus, whose Frisians kept
  // the wall at Housesteads (RIB 1576); and from the Franks' and Alamanni's day Hariulfus, of the Burgundians' royal
  // house, buried at Trier as a guardsman of Caesar's, and his father Hanhavaldus (CIL XIII 3682)
  germans: [['Segestes', 7, 17], ['Segimer', 5, 16], ['Inguiomerus', 9, 17], ['Semno', 276, 280], ['Igillus', 276, 280], ['Rando', 360, 370], ['Bitheridus', 365, 372], ['Marcomer', 385, 395], ['Sunno', 385, 395],
    ['Catumerus', -218, 260, 'plain'], ['Mallovendus', -218, 260, 'plain'], ['Deudorix', -218, 260, 'plain'], ['Cruptorix', -218, 260, 'plain'],
    ['Hnaudifridus', 200, 400, 'plain'], ['Hariulfus', 261, 400, 'plain'], ['Hanhavaldus', 261, 400, 'plain']],
  // Allucius, the Celtiberian prince whose bride Scipio gave back untouched, and who brought him horsemen (Livy 26.50),
  // and Corbis and Orsua, the cousins who fought for the chieftainship of Ibes at Scipio's games for his father and
  // uncle (Livy 28.21.6–10), in their own years; for any year, Iberian horsemen of the Ebro valley whom Pompeius Strabo
  // made citizens at Asculum in 89 BC (the bronze of the Turma Salluitana, CIL I² 709): Sosimilus, Urgidar, Illurtibas,
  // Estopeles and Turtumelis. Not Moericus, the Spanish captain of Syracuse's mercenaries, who lived out his days in
  // Sicily (Livy 26.21)
  iberians: [['Allucius', -210, -205], ['Corbis', -208, -205], ['Orsua', -208, -206], 'Sosimilus', 'Urgidar', 'Illurtibas', 'Estopeles', 'Turtumelis'],
  // Harpalus, the chief of Perseus' envoys to the Senate in 172 BC (Livy 42.14.2–4), and Hippias and Pantauchus, his
  // generals and envoys in the war with Rome (Livy 42.51, 44.2–7, 44.23, 44.27; Polybius 29.3–4), in their own years;
  // for any year, Philotas, Nicanor, Machatas and Adaeus, old names of the Macedonian nobility
  macedon: [['Harpalus', -173, -171], ['Hippias', -171, -168], ['Pantauchus', -170, -168], 'Philotas', 'Nicanor', 'Machatas', 'Adaeus'],
  // not Bato, who led the Pannonian rising and ruled the Breuci (Dio 55.29): Dazas, Plator, Verzo and Scenobarbus are
  // among the commonest names on the Illyrian and Delmataean stones, and Epicadus another name of the Illyrians
  illyrians: ['Epicadus', 'Dazas', 'Plator', 'Verzo', 'Scenobarbus'],
  // Seuthes, Teres and Bithys are old Thracian names, borne by kings in their day but by many men besides (Bithys, the
  // son King Cotys gave as a hostage in 168 BC, never reigned: Livy 45.42); Dizalas and Auluzanus are names of the
  // Thracian stones
  thracians: ['Seuthes', 'Teres', 'Bithys', 'Dizalas', 'Auluzanus'],
  // Vezinas, second to Decebalus, who saved himself at Tapae by lying among the dead (Dio 67.10.2), and Diegis,
  // Decebalus' brother, sent to Domitian for the peace (Dio 67.7.2–4; Martial 5.3), in their own years; Bicilis,
  // Decebalus' confidant, who showed the Romans where the king's treasure lay under the river (Dio 68.14.4), in his. Not
  // Comosicus, king and high priest after Deceneus (Jordanes, Getica 73). For any year: Tiatus and Natoporus, Dacians
  // named on the gravestone set up at Rome for Ziais, wife of a king of the Costoboci (CIL VI 1801), and Susagus, the
  // chief who took captives in Moesia for Decebalus (Pliny, Letters 10.74)
  dacians: [['Vezinas', 85, 89], ['Diegis', 85, 92], ['Bicilis', 101, 106], 'Tiatus', 'Natoporus', 'Susagus'],
  // Mandubracius of the Trinovantes, who came to Caesar in Gaul for protection (Caesar, Gallic War 5.20), and Lugotorix,
  // a noble taken in Caesar's second crossing (5.22), in their own years; Adminius, Cunobelinus' son, who fled to Gaius
  // with a few followers (Suetonius, Caligula 44.2), in his. Not Dubnovellaunus, a king who fled to Augustus (Res Gestae
  // 32). For any year: Brucetus, father of Sulinus the sculptor of Bath and Corinium (RIB 105, 151), Sulinus himself,
  // Uricalus, who swore an oath at the spring of Sulis with all his household (the Bath tablets, 94), and Catuarus, the
  // British noble whose gold ring was found at Fishbourne
  britons: [['Mandubracius', -54, -50], ['Lugotorix', -54, -53], ['Adminius', 35, 40], 'Brucetus', 'Sulinus', 'Uricalus', 'Catuarus'],
  // Lossio Veda, "grandson of Vepogenus, a Caledonian", set up his dedication at Colchester to Severus Alexander, so in
  // AD 222–235 (RIB 191), and is offered in those years. His grandfather Vepogenus stood two generations (some fifty or
  // sixty years) before him, in his prime about AD 160–190: offered 155–195, ending before the years of Argentocoxus,
  // whose wife traded words with Julia Domna about AD 210 (Cassius Dio 77.16.5; R458, R482). Plain names in their own
  // ages (consultant review 37: a Pict's name on an envoy of AD 80): Nectovelius, a Briton of the north buried on the
  // Antonine Wall in the second century (RIB 2142), until the Picts are named in AD 297 (Panegyrici Latini 8(4).11.4);
  // after it the Picts' own names, Emchath, his son Virolec and Tarain, whom Adomnán names (Life of Columba 2.23, 3.14),
  // and Drest, Talorc and Nechtan, the names of the Pictish king lists. The Caledonians' own names are known only from
  // the few men above. Not Calgacus, who led them at Mons Graupius (Tacitus, Agricola 29)
  caledonians: [['Argentocoxus', 200, 215], ['Vepogenus', 155, 195], ['Lossio', 222, 235], ['Nectovelius', -218, 296, 'plain'],
    ['Emchath', 297, 800, 'plain'], ['Virolec', 297, 800, 'plain'], ['Tarain', 297, 800, 'plain'], ['Drest', 297, 800, 'plain'], ['Talorc', 297, 800, 'plain'], ['Nechtan', 297, 800, 'plain']],
  // Cincibilus, the Gallic king beyond the Alps whose brother brought the Senate his complaint against the consul Cassius
  // in 170 BC and took home its gifts, two gold torques and horses with their trappings (Livy 43.5), in his own years;
  // for any year, Adnamatus, Iantumarus, Atpomarus and Excingus, common names on the stones of Noricum. Not Voccio, who
  // was king of Noricum in Caesar's day (Gallic War 1.53), nor Critasirus, king of the Boii (Strabo 7.3.11)
  celts: [['Cincibilus', -175, -165], 'Adnamatus', 'Iantumarus', 'Atpomarus', 'Excingus'],
  // not Zanticus or Banadaspus, kings of the Iazyges (Dio 72.16): Sarmatian names from the stones of Tanais
  sarmatians: ['Ardarus', 'Phurtas', 'Sandarzius'],
  // Argaithus and Guntheric, "the noblest leaders of their people", who crossed the Danube and laid Moesia waste about
  // AD 248 (Jordanes, Getica 91), and Respa, Veduco and Thuruar, who led the Goths over the sea into Asia in Gallienus'
  // years (Getica 107), in their own years; for any year, Munderic and Lagarimanus, nobles King Athanaric sent to watch
  // the river (Ammianus 31.3.5), and Sueridus and Colias, Gothic nobles long since received into the empire with their
  // people (31.6.1)
  goths: [['Argaithus', 246, 250], ['Guntheric', 246, 250], ['Respa', 256, 263], ['Veduco', 256, 263], ['Thuruar', 256, 263], 'Munderic', 'Lagarimanus', 'Sueridus', 'Colias'],
  // Athenaeus, the king's youngest brother, who came with Eumenes and his troops to the consul in 171 BC (Livy 42.55.7),
  // and Stratius, the physician Eumenes sent to Rome in 167 BC to keep Attalus from asking the Senate for his brother's
  // throne (Polybius 30.2), in their own years; for any year, Menogenes, Menophantus, Craterus and Sosander, names of
  // the Attalid court in the inscriptions of Pergamon
  pergamon: [['Athenaeus', -171, -167], ['Stratius', -168, -166], 'Menogenes', 'Menophantus', 'Craterus', 'Sosander'],
  // Apollophanes, Antiochus III's physician, who warned him against his minister Hermeias and urged him to take back
  // Seleucia (Polybius 5.56, 5.58), and Theodotus the Aetolian, who brought him Coele-Syria and stole into Ptolemy's tent
  // at Raphia (Polybius 5.40, 5.61–62, 5.81); Hegesianax and Menippus, the king's envoys at Lysimachia and at Rome
  // (Polybius 18.47–50; Livy 34.57–59, 35.32), and Zeuxis, his general at Magnesia, who asked the Scipios for peace (Livy
  // 37.41, 37.45; Polybius 21.16), all in their own years; for any year, Apollodorus, Hermogenes, Menecrates and
  // Isidorus, Greek names of the Seleucid cities
  seleucids: [['Apollophanes', -218, -217], ['Theodotus', -218, -217], ['Hegesianax', -197, -192], ['Menippus', -196, -191], ['Zeuxis', -191, -189], 'Apollodorus', 'Hermogenes', 'Menecrates', 'Isidorus'],
  // Sosibius, Ptolemy IV's minister (Polybius 5.35–36, 15.25), and Agathocles, the king's favourite who ruled after him
  // until the Alexandrians tore him apart (Polybius 14.11, 15.25–33); Andromachus of Aspendus, Echecrates the Thessalian
  // and Polycrates of Argos, who drilled and led the king's army at Raphia (Polybius 5.64–65, 5.82–85), Polycrates
  // governing Cyprus after (18.55); Tlepolemus, who raised Pelusium against Agathocles (15.25–16.21), and Aristomenes the
  // Acarnanian, regent for the boy Ptolemy V until the king made him drink hemlock (15.31, 18.53–54; Diodorus 28.14);
  // and Ammonius, the envoy of Ptolemy XII in Rome (Cicero, Letters to Friends 1.1), all in their own years (R458: two
  // names served six centuries). For any year: Dioscurides, Apollonius, Lysimachus and Theon, names of the Alexandrian
  // papyri
  ptolemies: [['Sosibius', -218, -204], ['Agathocles', -218, -203], ['Andromachus', -218, -216], ['Echecrates', -218, -217], ['Polycrates', -218, -196], ['Tlepolemus', -204, -201], ['Aristomenes', -203, -192], ['Ammonius', -57, -55], 'Dioscurides', 'Apollonius', 'Lysimachus', 'Theon'],
  // Diophantus, Mithridates' general in the Crimea (the Chersonesus decree, IOSPE I² 352; Strabo 7.4.3), and
  // Neoptolemus, who beat the barbarians on the ice of the strait in winter and at sea in summer (Strabo 7.3.18);
  // Pelopidas, the king's envoy to the Roman legates in 89 BC (Appian, Mithridatic Wars 12–16, 27); and the generals of
  // his first war with Rome, Menophanes, who sacked Delos (Pausanias 3.23.3–5), Metrophanes (Appian, Mithridatic Wars 29;
  // Plutarch, Sulla 11), Taxiles (Plutarch, Sulla 15–19) and Dorylaus, the king's foster-brother (Plutarch, Sulla 20;
  // Appian, Mithridatic Wars 49), all in their own years; not Archelaus, whose name his grandson bore as king of
  // Cappadocia. For any year: Lagetas and Stratarchas, names of Strabo's forebears at the Pontic court (Strabo 10.4.10),
  // and Menemachus and Myron, the king's officers at Cabira (Plutarch, Lucullus 17)
  pontus: [['Diophantus', -112, -106], ['Neoptolemus', -110, -107], ['Pelopidas', -90, -88], ['Menophanes', -88, -87], ['Metrophanes', -88, -86], ['Taxiles', -87, -85], ['Dorylaus', -88, -85], 'Lagetas', 'Stratarchas', 'Menemachus', 'Myron'],
  // Menas, the envoy King Prusias sent to Rome, who went over to the king's son Nicomedes (Appian, Mithridatic Wars
  // 4–6), in his own years; for any year, Boteiras and Dydalsus, names of the old Thracian lords of Bithynia (Memnon of
  // Heraclea, fragment 12), and Mucatralis and Eptacentus, Thracian names, as the Bithynians were Thracians who had
  // crossed into Asia (Herodotus 7.75). Not Ziaelas, king until about 228 BC
  bithynia: [['Menas', -150, -149], 'Boteiras', 'Dydalsus', 'Mucatralis', 'Eptacentus'],
  // Eposognatus, the one Galatian chief who kept faith with Eumenes and Rome in 189 BC (Livy 38.18); Ortiagon, the
  // Tolistobogian chief of the 180s whose wife Chiomara Polybius met at Sardis (Polybius 21.38, 22.21); Brogitarus of the
  // Trocmi, Deiotarus' son-in-law, whom Clodius' law of 58 BC made priest at Pessinus (Cicero, On the Responses of the
  // Haruspices 28–29); and Blesamius, Deiotarus' envoy at Rome in 45 BC (Cicero, For King Deiotarus 38), in their own
  // years. For any year: Ateporix, a name of the Galatian lords (Strabo 12.3.37); Albiorix and Gaezatodiastes, names in
  // the list of the priests of Augustus at Ancyra (the Ancyra temple inscription); and Hieras, one of Deiotarus' friends
  // (For King Deiotarus 41–42). Not Sinorix, a tetrarch (Plutarch, Virtues of Women 20)
  galatians: [['Eposognatus', -190, -186], ['Ortiagon', -190, -183], ['Brogitarus', -60, -47], ['Blesamius', -60, -45], 'Ateporix', 'Albiorix', 'Gaezatodiastes', 'Hieras'],
  // Gordius, the Cappadocian who served Mithridates against the kings Rome set up (Justin 38.1–3; Plutarch, Sulla 5;
  // Appian, Mithridatic Wars 66), only in his own years (R458); Metras, the king's faithful friend whom the queen mother
  // had driven from court when Cicero came in 51 BC (Letters to Friends 15.4.6), in his. For any year: Datames and
  // Arsames, Cappadocian names of the old satraps, and Sagarius son of Maipharnes, a governor of the kingdom, by his
  // inscription at Farasa (Rhodandos). Not Ariaramnes or Mithrobuzanes, who reigned
  cappadocia: [['Gordius', -96, -89], ['Metras', -51, -50], 'Datames', 'Arsames', 'Sagarius', 'Maipharnes'],
  // Epiphanes, King Antiochus' son, who fought for Otho at Bedriacum, came to Titus at Jerusalem with his Macedonians and
  // fled to Parthia with his brother Callinicus when the kingdom was taken (Tacitus, Histories 2.25; Josephus, Jewish War
  // 5.460–465, 7.232–243), in their own years; for any year, Theodorus, Apollas, Diogenes and Nicias, Greek names of the
  // Syrian cities, as the court at Samosata spoke Greek. Not Mithradates or Samos, the kings' own names
  commagene: [['Epiphanes', 69, 72], ['Callinicus', 72, 72], 'Theodorus', 'Apollas', 'Diogenes', 'Nicias'],
  // Mithrobarzanes, Tigranes' general, sent against Lucullus with three thousand horse (Plutarch, Lucullus 25), and
  // Mancaeus, who held Tigranocerta for him (Appian, Mithridatic Wars 84–86), in their own years; Cylaces and Artabannes,
  // the Armenian lords who served Shapur and then King Pap (Ammianus 27.12.5–14), in theirs. For any year: Megabates and
  // Bagadates, Iranian names of the Armenian nobility, and Hamazasp and Garegin, names of the Armenian houses in the
  // histories of Faustus and Moses
  armenia: [['Mithrobarzanes', -70, -69], ['Mancaeus', -70, -69], ['Cylaces', 367, 370], ['Artabannes', 367, 370], 'Megabates', 'Bagadates', 'Hamazasp', 'Garegin'],
  // Olthaces, a Colchian chief Pompey led in his triumph (Appian, Mithridatic Wars 117), in his own years; for any year,
  // Zewakh and Iodmangan, pitiaxae of the Iberian kings named on the Greek and Aramaic gravestone of Serapitis at
  // Armazi, and Asparukh, a pitiaxes whose name is on a silver dish of the Armazi tombs. Not Pharasmanes or Artoces,
  // kings of Iberia. (Cosis the Albanian is Albania's since Round 508.)
  caucasus: [['Olthaces', -66, -61], 'Zewakh', 'Iodmangan', 'Asparukh'],
  // Cosis, brother of the Albanian king Oroeses, who led their army by the Abas and fell to Pompey's spear (Plutarch,
  // Pompey 35), in his own years. The sources name no other Albanian below the kings, so in every other year the court
  // bears the Greek names of the East that a court with no list of its own borrows (REGION_NAMES below). Not Oroeses
  // or Zober, kings of the Albanians
  albania: [['Cosis', -66, -65], 'Apollonius', 'Dionysius', 'Menippus'],
  // Satyrus, Leucon and Aspurgus were kings of the Bosporus: its nobles here bear the names on the grave-stones of
  // Panticapaeum (Corpus Inscriptionum Regni Bosporani) instead
  bosporus: ['Stratonicus', 'Heracleides', 'Sosipater', 'Theagenes', 'Menestratus', 'Tryphon'],
  // Numenius son of Antiochus and Antipater son of Jason, the envoys Jonathan and Simon sent to Rome and Sparta to renew
  // the friendship (1 Maccabees 12.16, 14.22–24, 15.15), in their own years; for any year, Eleazar, Joseph, Matthias and
  // Ananias, the commonest names of the priestly and the lay families. Not Eupolemus, the envoy of Judas in 161 BC
  // (1 Maccabees 8.17), before this court's years
  judaea: [['Numenius', -140, -138], ['Antipater', -140, -138], 'Eleazar', 'Joseph', 'Matthias', 'Ananias'],
  // Syllaeus, King Obodas' minister, who sued for Herod's sister and was put to death at Rome (Strabo 16.4.23–24;
  // Josephus, Antiquities 16.220–228, 16.275–355, 17.54–57), in his own years; for any year, Taimus and Wailus (Taimu and
  // Wa'ilu), the commonest names in Nabataean inscriptions, Abdobodas ('Abd-'Obodat, servant of the god Obodas) and
  // Hanius (Hani'u); not Malichus or Obodas, who were kings
  nabataeans: [['Syllaeus', -12, -6], 'Taimus', 'Wailus', 'Abdobodas', 'Hanius'],
  // Zaydil, the Minaean who sold myrrh and calamus to the temples of Egypt and was buried there (his coffin from Giza,
  // 264/263 BC), and Abdathtar, Rabbshams and Saadil, names of the Sabaean inscriptions ("servant of Athtar", "Shams is
  // lord", "fortune of Il"). Not Charibael, king of the Homerites and Sabaeans (Periplus of the Erythraean Sea 23), nor
  // Ilasarus, who ruled when Aelius Gallus came (Strabo 16.4.24)
  arabia_felix: ['Zaydil', 'Abdathtar', 'Rabbshams', 'Saadil'],
  // Akinidad, the prince who led Meroë's war with Rome (the Hamadab stela; Strabo 17.1.54 names only the queen), in his
  // own years; for any year, Wayekiye, Sasan and Abratoye, Meroitic names of the envoys and priests who cut their
  // prayers at Philae. Not Arkamani or Teriteqas, kings' names
  kush: [['Akinidad', -25, -20], 'Wayekiye', 'Sasan', 'Abratoye'],
  // Cydas of Gortyn, who led five hundred Cretans for Flamininus (Livy 33.3.10), in his own years; for any year,
  // Antiphatas, a name of the Gortynians (Polybius 33.16), Cnopias, a Cretan of Allaria who led mercenaries at Raphia
  // (Polybius 5.65), Eumaridas, the Cydonian whom Athens honoured for ransoming her captives (IG II² 844), and
  // Polyclitus; not Lasthenes or Panares, who led Crete against Metellus (Dio 36.19)
  cretans: [['Cydas', -198, -196], 'Antiphatas', 'Polyclitus', 'Eumaridas', 'Cnopias'],
  // Worod, procurator in Odaenathus' day (the Palmyrene inscriptions of the 260s), and Zabdas and Zabbai, Queen
  // Zenobia's generals (Zosimus 1.44–51; the Palmyrene inscription of AD 271), in their own years; for any year, Malku,
  // Yarhai, Moqimu and Ogeilu, common names of the Palmyrene tombs
  palmyra: [['Worod', 260, 264], ['Zabdas', 268, 272], ['Zabbai', 270, 272], 'Malku', 'Yarhai', 'Moqimu', 'Ogeilu'],
  // Abursam, Ardashir's first minister (Tabari; Shapur's inscription at the Ka'ba of Zoroaster), Apharban, Narseh's envoy
  // who begged Galerius for the king's wives and children (Peter the Patrician, fr. 13), and Shapur II's marshals
  // Nohodares (Ammianus 14.3.1, 18.6.16, 25.3.13), Tamsapor (16.9.3, 17.5.1, 18.5.3) and Merena (25.1.11), in their own
  // years; for any year, Mamersides, who held Pirisabora against Julian (Ammianus 24.2.21), Nabdates, who held
  // Maozamalcha (24.4.26), and Farrokh and Mihran, Persian names; not Papak or Narseh, who were kings
  persia: [['Abursam', 228, 236], ['Apharban', 297, 303], ['Nohodares', 354, 363], ['Tamsapor', 355, 360], ['Merena', 362, 363], 'Mamersides', 'Nabdates', 'Farrokh', 'Mihran'],
  // Abisares, Sophytes and Phegeus were Indian kings of Alexander's day (Arrian, Anabasis 5.8; Diodorus 17.93): a
  // merchant of the pepper coast bears a merchant's name instead, Sophon the Indian, who cut his name on the desert road
  // to Coptos (the Paneion of El-Kanais), and Kanan, Catan and Korran, Tamil names on jars at Myos Hormos and Berenike
  india: ['Sophon', 'Kanan', 'Catan', 'Korran'],
  // Silaces, the satrap who fought Crassus at Ichnae and threw his head down before King Orodes (Dio 40.12; Plutarch,
  // Crassus 33), Osaces, who led the Parthians into Syria and died of his wounds (Dio 40.28–29), Barzapharnes and
  // Pharnapates, Pacorus' generals in Syria (Dio 48.26, 48.41; Plutarch, Antony 33), Monaeses, the noble who fled to
  // Antony and went home again (Plutarch, Antony 37), and Sinnaces and Abdagaeses, who raised the Parthians against
  // Artabanus (Tacitus, Annals 6.31–37), all in their own years; for any year, Ornospades, a Parthian who had served
  // Tiberius in Dalmatia (Annals 6.37), Vasaces, Vologaeses' officer before Paetus (Annals 15.14), and Carenes, of the
  // great house of Karen (Annals 12.12–14)
  parthia: [['Silaces', -54, -53], ['Osaces', -52, -51], ['Barzapharnes', -41, -39], ['Pharnapates', -40, -39], ['Monaeses', -38, -35], ['Sinnaces', 34, 37], ['Abdagaeses', 34, 37], 'Ornospades', 'Vasaces', 'Carenes'],
  // R471, the Greek cities and leagues. The histories name Massilia's founders, its explorers and its council of six
  // hundred (Strabo 4.1.5), but hardly a man of the city in its free years: for any year, Zenothemis and Hegestratus,
  // Massiliot shippers in a lawsuit at Athens (Demosthenes 32.4–8), and Crinas, who spent a fortune on his city's
  // walls, and Charmis, who put the Romans into cold baths in winter, Massiliot physicians (Pliny, Natural History
  // 29.9–10). Not Pytheas or Euthymenes, the explorers
  massilia: ['Zenothemis', 'Hegestratus', 'Crinas', 'Charmis'],
  // Thraso, the friend of Hiero who held the city to Rome, put to death in 215 BC on the word of Theodotus under
  // torture (Livy 24.5); Zoippus, Hiero's son-in-law and one of the boy king's guardians, who went as his envoy to
  // Ptolemy and stayed in Egypt (Livy 24.4, 24.26.1–2); Dinomenes, the guardsman who stopped in the lane at Leontini so
  // that the king walked on alone, and Theodotus and Sosis, who rode to Syracuse with the news (Livy 24.7, 24.21);
  // Apollonides, who begged the assembly to choose one course, and Rome's friendship (Livy 24.28); and Sosis again,
  // whom Rome rewarded when the city fell (Livy 26.21.9–11), all in their own years. For any year of the city's last
  // seven, which are their own: Polyaenus, who asked the assembly for patience after the murder (Livy 24.22), Sopater,
  // a magistrate of that year (Livy 24.23–25), Aristo, the actor of good family who gave away a plot (Livy 24.24.2–3),
  // and Leptines, the name of Hiero's father-in-law (Polybius 1.9.2). Not Gelo, Hiero's son, who reigned beside him,
  // nor Hippocrates, who held the city with his brother Epicydes
  syracuse: [['Thraso', -218, -215], ['Zoippus', -218, -214], ['Theodotus', -215, -214], ['Dinomenes', -214, -214], ['Sosis', -214, -212], ['Apollonides', -214, -213], 'Polyaenus', 'Sopater', 'Aristo', 'Leptines'],
  // Euripidas, whom the League sent to lead the Eleans' war, and Phylidas, who held Triphylia for them until its towns
  // went over to Philip (Polybius 4.59, 4.68–72, 4.77–80); Chlaeneas, the League's envoy at Sparta, who reminded the
  // Spartans what the kings of Macedon had done to Greece (Polybius 9.28–31); Alexander Isius, who accused Philip at
  // Nicaea (Polybius 18.3; Livy 32.33), and Archedamus, who fought at Cynoscephalae and spoke for Antiochus before the
  // Achaeans (Polybius 18.21; Livy 35.48); and Tisippus, who with Lyciscus had the League's leading men killed in
  // Rome's name after Pydna (Livy 45.28, 45.31), all in their own years. For any year: Timaeus and Pharycus, whose
  // raids on Taenarum and on Hera's precinct at Argos an Acarnanian threw in the League's face (Polybius 9.34.9–10),
  // and Nicolaus, an Aetolian who was one of King Ptolemy's generals (Polybius 5.61, 5.66–69)
  aetolians: [['Euripidas', -218, -218], ['Phylidas', -218, -218], ['Chlaeneas', -211, -210], ['Alexander Isius', -198, -197], ['Archedamus', -197, -192], ['Tisippus', -169, -167], 'Timaeus', 'Pharycus', 'Nicolaus'],
  // Apollonidas of Sicyon, who persuaded the League to refuse King Eumenes' hundred and twenty talents to pay its
  // councillors (Polybius 22.8); Eureas, Anaxidamus and Satyrus, its envoys to the Senate for the thousand held in
  // Italy (Polybius 30.32), and Xenon and Telecles, sent on the same errand in the year the praetor put the question
  // three ways (Polybius 33.1.3–8), all in their own years. For any year: Miccus of Dyme, a sub-general beaten by the
  // Eleans (Polybius 4.59.2), Lycus of Pharae, another, and Demodocus, master of the League's horse, who drove off the
  // Elean raiders (Polybius 5.94–95), and Nicophanes of Megalopolis, Aratus' guest-friend, who carried his city's plea
  // to King Antigonus (Polybius 2.48). Not Polybius, who stays in Rome (engine/graecia.ts)
  achaeans: [['Apollonidas', -185, -185], ['Eureas', -165, -164], ['Anaxidamus', -165, -164], ['Satyrus', -165, -164], ['Xenon', -155, -155], ['Telecles', -155, -155], 'Miccus', 'Lycus', 'Demodocus', 'Nicophanes'],
  // Pausistratus, the admiral the exile Polyxenidas lured to his death at Panormus, and Eudamus and Pamphilidas, who
  // beat Hannibal's fleet off Side (Livy 37.9–11, 37.22–24); Hegesilochus, the prytanis who had forty ships readied
  // for Rome's war on Perseus (Polybius 27.3; Livy 42.45); Theaetetus, the admiral who asked Rome for the city's first
  // treaty (Polybius 30.5), and Astymedes, its envoy to the angry Senate after Pydna, who counted up before it what
  // Delos had cost Rhodes (Polybius 30.4, 30.31); and Damagoras, the Rhodian admiral who sailed with Lucullus
  // (Plutarch, Lucullus 3), all in their own years. For any year: Agesander, Polydorus and Athenodorus, the Rhodians
  // who carved the Laocoön (Pliny, Natural History 36.37), and Stratocles and Leonides, whom Strabo counts among the
  // island's philosophers (Strabo 14.2.13). Not Molon or Posidonius, who teach in its schools (engine/abroad.ts)
  rhodes: [['Pausistratus', -191, -190], ['Eudamus', -190, -189], ['Pamphilidas', -190, -190], ['Hegesilochus', -171, -169], ['Theaetetus', -168, -167], ['Astymedes', -168, -164], ['Damagoras', -86, -85], 'Agesander', 'Polydorus', 'Athenodorus', 'Stratocles', 'Leonides'],
};
/** Where a noble lives when it is not his court's capital, which may be another people's town: the Gauls' seat in this
 *  game is the Arvernian Gergovia, but the Aedui lived at Bibracte (Caesar, Gallic War 1.23) and the Senones at
 *  Agedincum (6.44); the Iberians' kings ruled from Harmozica, but the Colchian chief Olthaces writes from Phasis, the
 *  Colchians' town (Strabo 11.2.17), and Cabalaca is the Albanians' own seat since Round 508 (data/powersEast.ts);
 *  Ancyra was the Tectosages' town and Pessinus the Tolistobogii's (Strabo 12.5.2–3). */
const AMBER = 'the shore of the Aestii';
const HOST_TOWNS: Record<string, Record<string, string>> = {
  gauls: { Eporedorix: 'Bibracte', Cotus: 'Bibracte', Viridomarus: 'Bibracte', Moritasgus: 'Agedincum',
    // the wine merchants of the Aedui and their sons (data/trades.ts wine_gaul), met at Bibracte
    Cintugnatos: 'Bibracte', Litumaros: 'Bibracte', Ollognatos: 'Bibracte', Andecombos: 'Bibracte', Ategnatos: 'Bibracte', Cingetos: 'Bibracte', Uxellos: 'Bibracte', Eposognatos: 'Bibracte' },
  // the pepper merchants of the Malabar coast and the amber merchants of the Aestii, met at their own markets
  india: { Cattan: 'Muziris', Kannan: 'Muziris', Korran: 'Muziris', Nakan: 'Muziris', Atan: 'Muziris', Elan: 'Muziris', Kuttan: 'Muziris', Pittan: 'Muziris' },
  germans: { Gaiso: AMBER, Hariso: AMBER, Albio: AMBER, Thiudo: AMBER, Liubo: AMBER, Ermo: AMBER, Vido: AMBER, Rando: AMBER },
  caucasus: { Olthaces: 'Phasis' },
  // Eposognatus and Ortiagon, chiefs of the Tolistobogii (Livy 38.18–19); Brogitarus, whom Clodius' law made priest of
  // the Great Mother at Pessinus (Cicero, On the Responses of the Haruspices 28)
  galatians: { Eposognatus: 'Pessinus', Ortiagon: 'Pessinus', Brogitarus: 'Pessinus', Blesamius: 'Ancyra' },
  // the League's men in their own cities, not at Aegium (Polybius 2.48, 4.59.2, 5.94, 22.8)
  achaeans: { Apollonidas: 'Sicyon', Miccus: 'Dyme', Lycus: 'Pharae', Nicophanes: 'Megalopolis' },
};
/** The town a noble of this court writes from: his own people's, else the court's seat in the year given (data/powers.ts
 *  seatIn: Hecatompylos before 141 BC, not Ctesiphon), else its capital. */
export const hostTown = (id: string, name?: string, year?: number): string => {
  const d = POWER_DEFS[id];
  // the young Antiochus, before Lucullus gave him Antioch in 69 BC: with his mother Selene, whose city still shut its
  // gates on Tigranes (Josephus, Antiquities 13.419-420)
  if (id === 'seleucids' && name === 'Antiochus XIII' && year !== undefined && year < -69) return 'Ptolemais';
  // Rando the Alaman of AD 368 is not the amber merchant's son
  if (id === 'germans' && name === 'Rando' && year !== undefined && year > 300) return seatIn(d, year).name;
  return (name && HOST_TOWNS[id]?.[name]) || (d && (year === undefined ? d.capital : seatIn(d, year)).name) || 'his country';
};
/** A name as a ruler's list and a noble's might spell it, for telling one man from another: no regnal number, no
 *  "of the Breuci", no vowels ("Sames" and "Samos", "Artoces" and "Artaces" are one name). */
const nameKey = (n: string) => n.replace(/ of .*$/, '').replace(/\s+[IVXL]+$/, '').toLowerCase().replace(/[^a-z]|[aeiouy]/g, '');
/** The men who reign over the power this year, by the dated list and by the game's own succession. */
const reigning = (s: GameState, id: string): Set<string> => {
  const d = POWER_DEFS[id];
  return new Set([rulerNow(s, id), d ? rulerIn(d, s.year, s.month)?.name : undefined].filter((n): n is string => !!n).map(nameKey));
};
/** Names by region for a court with no list of its own: Celtic in the north (names of the Gallic dedications, not the
 *  chiefs Caesar fought), Greek (the court tongue of the East) in the east, Punic in Africa and the west. */
const REGION_NAMES: Record<'north' | 'east' | 'south', string[]> = {
  north: ['Segomarus', 'Dannotalus', 'Togirix'],
  east: ['Apollonius', 'Dionysius', 'Menippus'],
  south: ['Hanno', 'Bomilcar', 'Mago'],
};
const regionOf = (d: PowerDef | undefined): 'north' | 'east' | 'south' => (!d ? 'east' : d.capital.lat >= 43 ? 'north' : d.capital.lon >= 20 ? 'east' : 'south');
/** The plain names of a court's people that are free this year (not the reigning man's, and in their years if they
 *  carry any), or none. */
export function plainOf(s: GameState, id: string): string[] {
  const king = reigning(s, id);
  return (HOSPITES[id] ?? []).filter((h) => plainIn(h, s.year)).map(hostName).filter((h) => !king.has(nameKey(h)));
}
/** The names a noble of this court could bear this year: a man history knows, in his years, before any other; never
 *  the name of the man who reigns over them now. */
export function hostNames(s: GameState, id: string): string[] {
  const king = reigning(s, id);
  const free = (n: string) => !king.has(nameKey(n));
  const list: Host[] = HOSPITES[id] ?? REGION_NAMES[regionOf(POWER_DEFS[id])];
  const known = list.filter((h) => knownIn(h, s.year)).map(hostName).filter(free);
  if (known.length) return known;
  const plain = list.filter((h) => plainIn(h, s.year)).map(hostName).filter(free);
  return plain.length ? plain : REGION_NAMES[regionOf(POWER_DEFS[id])].filter(free);
}
/** A private man of that people, not a noble of its court (R468): a merchant, a soldier's comrade, a kinsman. He bears
 *  one of the people's plain names, never a man history names in his years, who is the court's own; nor the name of
 *  the man who reigns. A court with no plain name free gives its nobles (hostNames). */
export function plainHosts(s: GameState, id: string): string[] {
  const plain = plainOf(s, id);
  return plain.length ? plain : hostNames(s, id);
}
/** Every guest-friend list, for the tests: the court's id and its nobles as [name, from, to] (a plain name: the whole age). */
export const HOST_LISTS: Record<string, [string, number, number][]> = Object.fromEntries(Object.entries(HOSPITES).map(([id, l]) => [id, l.map((h): [string, number, number] => (typeof h === 'string' || h.length === 4 ? [hostName(h), -9999, 9999] : h))]));
/** The plain names that carry years of their own, for the tests: court -> [name, from, to]. */
export const PLAIN_YEARS: Record<string, [string, number, number][]> = Object.fromEntries(Object.entries(HOSPITES).map(([id, l]) => [id, l.filter((h): h is [string, number, number, 'plain'] => typeof h !== 'string' && h.length === 4).map((h): [string, number, number] => [h[0], h[1], h[2]])]).filter(([, l]) => l.length));
