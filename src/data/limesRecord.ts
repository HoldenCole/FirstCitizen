// History's wars, not the dice's (Round 500, consultant review 37, defect L1 and proposal 2). Under the emperors, from
// 27 BC, the wars on the Wars view come from this record of attested wars, one entry per war: its years (and months,
// where the sources give them), its province, the people Rome fought, their leader and Rome's commander where the
// sources name them, how grave it was, and how it ended. engine/military.ts starts each war in its month and ends it
// by its date, with history's outcome (or, in a war the player commands, with how his war stands). A province under the
// emperors no longer rolls a war of its own: what it rolls is a local incident for the man on the spot
// (engine/tumultus.ts), never a war on the map.
//
// Rules of the record:
// - Severity 3 ("a grave threat to the Empire") only for the wars history counts as grave: the Pannonian revolt,
//   Varus' disaster and the German war that followed, Boudica, Domitian's Dacian war, Bar Kokhba, Vologaeses' war,
//   Marcus' wars, Shapur's invasions of 252 and 260, the Alamanni and the Iuthungi in Italy, the Goths of Naissus,
//   Palmyra, the barbarian conspiracy in Britain, Julian's Persian war and the Gothic war of Adrianople.
// - A war that data/histwars.ts runs (the Jewish war of 66, the Batavians, Trajan's Dacian and Parthian wars, Cniva's
//   Goths) is not here, and nothing here burns in its province in its years.
// - One war at a time in a province. A war due while its province burns with a great war waits for it to end, and is
//   missed if its own end comes first.
// - Names are those data/world.ts gives the province's enemies (so the powers, the hostages and the kinds of enemy read
//   them), with a few new ones of their own years only. The months are 0 for January to 11 for December.
// - The sources are given by each entry, never in what the player reads.
// - A day is told once. Where another of the game's dated tellers tells a day of a war here (a line of the world's news
//   in data/foreignNews.ts, a scene in the House, on Caesar's road or at the Temple), the war's date is set to that
//   teller's month and the entry names it (newsBy, endBy, blow.by): then the record keeps only the day's effects, and
//   tells the day itself only if that teller did not. A line that names the emperor of the day is told as written
//   only while he reigns (reigns, endReigns), and plainly otherwise; the deaths of emperors are their own lines
//   (data/interludes.ts), never the record's.
import type { GameState } from '../engine/types';
import { END_MONTH } from './peaces';

/** How a war of the record ended: Rome won; Rome was beaten, or paid for its peace; or it ended in terms, or died down,
 *  with neither side broken. */
export type AnnalOutcome = 'won' | 'lost' | 'peace';

/** Another of the game's dated tellers that tells a day of a war of the record. A string is the id of a line of
 *  data/foreignNews.ts (engine/foreign.ts tells it later in the month than the record's wars run, so the record waits
 *  to the month's end to see whether it was told, flags fn_<id>, and tells the day itself a month late if it was not);
 *  a function says, in the record's own month, whether another teller has told the day or will tell it (a scene that
 *  comes to some men only: the Temple's echoes after Aelia was founded, a British debtor's letters, the House). */
export type Teller = string | ((s: GameState) => boolean);

/** A dated blow in the middle of a war run by Rome's generals (not by the player): a lost battle history tells. */
export interface AnnalBlow { year: number; month: number; text: string; stability: number; military: number; by?: Teller }

export interface AnnalWar {
  id: string;
  /** the enemy's name on the Wars view: one of the province's enemies in data/world.ts */
  name: string;
  province: string;
  /** the first year and month (0 = January) */
  from: number;
  month: number;
  /** the year and month it ends by: END_MONTH (October) unless the sources give another */
  to: number;
  endMonth?: number;
  /** the enemy's leader and Rome's commander, where the sources name them */
  leader?: string;
  commander?: string;
  severity: 1 | 2 | 3;
  /** its lines speak of "the emperor" or of a prince the game does not keep (Valens, Constans, the Caesar Julian): told
   *  plainly when the player wears the purple himself */
  prince?: boolean;
  /** the emperors (hist keys of data/interludes.ts and data/contemporaries.ts) its opening and its blow name: told as
   *  written only while one of them holds the throne and is not the player, plainly otherwise (and the blow, which is
   *  history's and not his, does not fall) */
  reigns?: string[];
  /** the emperor marched on them himself (`reigns`): while another man holds the throne there is no such war at all */
  invades?: boolean;
  /** the war of the record this one grew out of: if the player won that one himself, its leader is gone and this war
   *  never comes (Allectus murders a Carausius who is still master of Britain) */
  after?: string;
  /** the same for its end; without it, a war whose opening was told plainly (`reigns` failed) ends plainly too */
  endReigns?: string[];
  /** the enemy's strength, 0–100 (by default 30 + 15 for each step of severity) */
  strength?: number;
  outcome: AnnalOutcome;
  /** the news when it begins, after "WAR: " */
  news: string;
  /** the news when it ends: a full sentence that says how; '' when, told as written, another teller always tells it
   *  (the House hears the Goths beaten in 332) */
  end: string;
  blow?: AnnalBlow;
  /** another teller that tells its opening, or its end (Teller) */
  newsBy?: Teller;
  endBy?: Teller;
  /** lines of data/foreignNews.ts that tell days of this war the record does not tell (Tapae): not told to a player who
   *  commands the war himself when they fall due, for his war has its own days */
  days?: string[];
}

export const LIMES_RECORD: AnnalWar[] = [
  // ——————————————— Augustus ———————————————
  // Augustus goes to Spain himself, falls ill at Tarraco and leaves the war to Antistius and Carisius; Janus is shut in
  // 25 BC (Dio 53.25.5–8, 53.26.5; Florus 2.33.46–53; Orosius 6.21.1–11; Suetonius, Augustus 20).
  { id: 'cantabri26', name: 'the Cantabri', province: 'hispania_citerior', from: -26, month: 4, to: -25, commander: 'Augustus, then Antistius and Carisius', severity: 2, reigns: ['octavian'], outcome: 'won',
    news: 'Augustus marches against the Cantabri, who raid the lowlands from their mountains.',
    end: 'The Cantabri are driven back into their mountains, and the doors of the temple of Janus are shut.' },
  // Terentius Varro Murena sells the Salassi, 36,000 of them, and Augusta Praetoria is founded in their valley (Strabo
  // 4.6.7; Dio 53.25.3–5).
  { id: 'salassi25', name: 'Alpine tribes', province: 'gallia_cisalpina', from: -25, month: 3, to: -25, commander: 'Terentius Varro Murena', severity: 1, outcome: 'won',
    news: 'The Salassi of the Alpine valleys hold the passes and rob all who use them.',
    end: 'Terentius Varro sells the Salassi into slavery, thirty-six thousand of them, and a colony of veterans is planted in their valley.' },
  // Gaius Petronius, prefect of Egypt, takes Napata and garrisons Primis, and relieves Primis when Candace attacks it
  // in 22 BC; her envoys go on to Augustus at Samos, who remits the tribute (Strabo 17.1.54; Dio 54.5.4–6; Res Gestae
  // 26.5). The raid on Syene is the world's line kandake_syene (data/foreignNews.ts), the envoys at Samos its
  // kandake_samos and engine/extremaOrbis.ts edge_samos.
  { id: 'meroe25', name: 'the Ethiopians of Meroë', province: 'aegyptus', from: -25, month: 6, to: -22, leader: 'the one-eyed Candace', commander: 'Gaius Petronius, prefect of Egypt', severity: 2, reigns: ['octavian'], outcome: 'won',
    newsBy: 'kandake_syene',
    news: 'The Ethiopians of Meroë come down the Nile, take Syene, Elephantine and Philae, and throw down the statues of Augustus.',
    end: 'Petronius has razed Napata, the royal city of the Candace, and beaten her back from the Roman fort at Primis, and she asks for peace.' },
  // The revolts against Lucius Aemilius (24 BC) and against Carisius and Furnius (22 BC); the Astures are brought down to
  // the plains (Dio 53.29.1–2, 54.5.1–3; Florus 2.33.59–60).
  { id: 'astures24', name: 'the Astures', province: 'hispania_citerior', from: -24, month: 2, to: -22, commander: 'Carisius and Furnius', severity: 1, outcome: 'won',
    news: 'The Cantabri and the Astures rise again: they ask a Roman officer to send men for grain, and kill the men he sends.',
    end: 'Carisius and Furnius break the last risings, and the Astures are brought down from their mountains to live in the plain.' },
  // Lucius Cornelius Balbus, proconsul of Africa, takes Garama; the last triumph of a man outside the emperor's house,
  // 19 BC (Pliny, Natural History 5.35–37).
  { id: 'garamantes20', name: 'the Garamantes', province: 'africa', from: -20, month: 2, to: -20, commander: 'Cornelius Balbus', severity: 1, outcome: 'won',
    news: 'The Garamantes of the deep desert raid the farms of Africa, and Rome means to march to their oases.',
    end: 'Balbus takes Garama and the oasis towns, and he will be the last man outside the emperor\'s house to ride in triumph.' },
  // Agrippa ends the Cantabrian war (Dio 54.11.1–6).
  { id: 'cantabri19', name: 'the Cantabri', province: 'hispania_citerior', from: -19, month: 2, to: -19, commander: 'Agrippa', severity: 2, outcome: 'won',
    news: 'The Cantabri sold as slaves kill their masters, go home to their mountains and raise the tribes again.',
    end: 'Agrippa takes the Cantabrian strongholds one by one, kills all the men of fighting age and brings the rest down to the plain.' },
  // The clades Lolliana: the Sugambri, Usipetes and Tencteri take the eagle of the Fifth; Augustus goes to Gaul and they
  // give hostages (Dio 54.20.4–6; Velleius 2.97.1; Suetonius, Augustus 23.1).
  { id: 'lollius16', name: 'the Germans across the Rhine', province: 'gallia_transalpina', from: -16, month: 3, to: -16, commander: 'Marcus Lollius', severity: 1, endReigns: ['octavian'], outcome: 'peace',
    news: 'The Sugambri, Usipetes and Tencteri cross the Rhine, ambush the Roman cavalry and take the eagle of the Fifth Legion.',
    end: 'Augustus comes to Gaul himself, and the Germans give hostages and go back over the Rhine.' },
  // Drusus and Tiberius conquer the Raeti and Vindelici in one summer (Dio 54.22; Strabo 4.6.9; Velleius 2.95; Horace,
  // Odes 4.4, 4.14).
  { id: 'raeti15', name: 'Alpine tribes', province: 'gallia_cisalpina', from: -15, month: 4, to: -15, commander: 'Drusus and Tiberius', severity: 2, outcome: 'won',
    news: 'The Raeti come down from the Alps to raid the farms of northern Italy and Gaul.',
    end: 'Drusus and Tiberius break the Raeti and the Vindelici in one summer, and the Alpine passes are Rome\'s.' },
  // The Bessi under Vologaeses, a priest of Dionysus; Lucius Piso's three years of war (Dio 54.34.5–7; Velleius 2.98).
  { id: 'bessi13', name: 'the Thracians', province: 'macedonia', from: -13, month: 2, to: -11, leader: 'Vologaeses, a priest of Dionysus', commander: 'Lucius Calpurnius Piso', severity: 2, outcome: 'won',
    news: 'Vologaeses, a priest of Dionysus among the Bessi, raises the Thracians, kills their king and raids into Macedonia.',
    end: 'After three years of fighting Lucius Piso breaks the Bessi, and the Thracian kingdom goes back to Rome\'s friend Rhoemetalces.' },
  // Drusus' German wars, to the Elbe; he dies in September 9 BC after a fall from his horse (Dio 54.32–33, 55.1–2; Livy,
  // Periochae 140–142; Suetonius, Claudius 1).
  { id: 'drusus12', name: 'the Germans across the Rhine', province: 'gallia_transalpina', from: -12, month: 2, to: -9, endMonth: 8, commander: 'Drusus', severity: 2, outcome: 'won',
    news: 'The Sugambri and their allies cross the Rhine to raid Gaul, and Rome carries the war into Germany.',
    end: 'Drusus has reached the Elbe, but he dies on the march home after a fall from his horse; the Germans between the Rhine and the Elbe are beaten.' },
  // Tiberius moves forty thousand Sugambri across the Rhine and triumphs, 7 BC (Suetonius, Tiberius 9.2; Dio 55.6.1–5).
  { id: 'tiberius8', name: 'the Germans across the Rhine', province: 'gallia_transalpina', from: -8, month: 2, to: -7, commander: 'Tiberius', severity: 1, outcome: 'won',
    news: 'The war goes on across the Rhine: the German tribes send envoys, but the Sugambri will not.',
    end: 'Forty thousand Sugambri are moved across the Rhine and settled in Gaul, and Tiberius rides in triumph.' },
  // Tiberius back in Germany; his fleet and army meet on the Elbe (Velleius 2.104–107; Dio 55.13.1a, 55.28.5).
  { id: 'tiberius4', name: 'the Germans across the Rhine', province: 'gallia_transalpina', from: 4, month: 4, to: 5, commander: 'Tiberius', severity: 2, outcome: 'won',
    news: 'The German tribes are restless again, and the legions march across the Rhine.',
    end: 'Tiberius\' fleet and army meet on the Elbe, and the tribes between the Rhine and the Elbe submit.' },
  // ——————————————— AD 6–16 ———————————————
  // The Gaetuli rise against Juba; Cossus Cornelius Lentulus is named Gaetulicus (Dio 55.28.3–4; Velleius 2.116.2;
  // Florus 2.31).
  { id: 'gaetuli6', name: 'the Gaetuli', province: 'africa', from: 6, month: 1, to: 6, commander: 'Cossus Cornelius Lentulus', severity: 2, outcome: 'won',
    news: 'The Gaetuli of the desert\'s edge rise against King Juba and raid Roman Africa.',
    end: 'Cossus Cornelius Lentulus beats the Gaetuli and is given the name Gaetulicus for it.' },
  // Sardinia overrun by bandits, put under soldiers instead of a proconsul (Dio 55.28.1).
  { id: 'sardinia6', name: 'Sardinian hill tribes', province: 'sardinia', from: 6, month: 2, to: 7, severity: 1, outcome: 'won',
    news: 'Bandits from the hills overrun Sardinia: no proconsul can govern it, and the island is put under a soldier.',
    end: 'The bandits of the hills are hunted down, and the farms of the plain are worked again.' },
  // The Isaurians begin with raids and go on to war, until they are subdued (Dio 55.28.3).
  { id: 'isauria6', name: 'Isaurian brigands', province: 'cilicia', from: 6, month: 2, to: 6, severity: 1, outcome: 'won',
    news: 'The Isaurians come down from their mountains, first to raid, then to make war.',
    end: 'The Isaurians are beaten and driven back into their mountains.' },
  // The Pannonian and Dalmatian revolt, "the most serious of all foreign wars since the Punic wars" (Suetonius, Tiberius
  // 16.1); Augustus tells the Senate the enemy could be in sight of Rome in ten days (Velleius 2.110–111); Caecina
  // Severus marches from Moesia (Dio 55.29.3); Bato the Daesitiate surrenders in AD 9, five days before the news of Varus
  // (Velleius 2.114–117; Dio 55.29–34, 56.11–17).
  { id: 'illyricum6', name: 'the Pannonians and Dalmatians', province: 'moesia', from: 6, month: 2, to: 9, endMonth: 7, leader: 'the two Batos', commander: 'Tiberius', severity: 3, reigns: ['octavian'], strength: 78, outcome: 'won',
    news: 'Pannonia and Dalmatia rise behind Tiberius\' back: the levies raised for his German war turn on Rome, and Augustus tells the Senate they could be in sight of the city in ten days.',
    end: 'Bato the Daesitiate surrenders to Tiberius, and the great revolt of Pannonia and Dalmatia is over after three years.' },
  // Varus' three legions destroyed in the Teutoburg forest, September AD 9; Germanicus buries the dead, wins back two
  // eagles, beats Arminius at Idistaviso and is recalled to a triumph (Velleius 2.117–120; Dio 56.18–24; Suetonius,
  // Augustus 23.2; Tacitus, Annals 1.3, 1.49–71, 2.5–26, 2.41). The disaster itself is the world's line teutoburg.
  { id: 'varus9', name: 'the Germans across the Rhine', province: 'gallia_transalpina', from: 9, month: 8, to: 16, leader: 'Arminius of the Cherusci', commander: 'Quinctilius Varus, then Tiberius and Germanicus', severity: 3, endReigns: ['tiberius_c'], strength: 76, outcome: 'won',
    newsBy: 'teutoburg',
    news: 'Arminius of the Cherusci has destroyed three legions under Quinctilius Varus in the forest of Teutoburg, and their eagles are lost.',
    end: 'Germanicus has buried Varus\' dead, won back two of the lost eagles and beaten Arminius; Tiberius calls him home to a triumph, and the Rhine is the frontier.' },
  // ——————————————— Tiberius ———————————————
  // Tacfarinas, once of the Roman auxiliaries, and the Musulamii and Moors, AD 17–24; killed at Auzea by Dolabella
  // (Tacitus, Annals 2.52, 3.20–21, 3.32, 3.73–74, 4.23–26).
  { id: 'tacfarinas17', name: 'Numidian raiders', province: 'africa', from: 17, month: 2, to: 24, leader: 'Tacfarinas', commander: 'Furius Camillus, Junius Blaesus, Cornelius Dolabella', severity: 2, outcome: 'won',
    news: 'Tacfarinas, a deserter from the Roman auxiliaries, leads the Musulamii and the Moors against the province of Africa.',
    end: 'Cornelius Dolabella surprises Tacfarinas at Auzea, and he dies fighting; the war that has dragged on for eight years is over.' },
  // The Odrusae and Coelaletae besiege King Rhoemetalces in Philippopolis; Publius Vellaeus (Tacitus, Annals 3.38–39).
  { id: 'thrace21', name: 'the Thracians', province: 'moesia', from: 21, month: 2, to: 21, commander: 'Publius Vellaeus', severity: 1, outcome: 'won',
    news: 'The Odrusae and the Coelaletae of Thrace rise against their king and besiege him in Philippopolis.',
    end: 'Publius Vellaeus breaks the Thracian bands, which never stand against the legions in the open.' },
  // Julius Florus and Julius Sacrovir; Augustodunum taken; Silius' victory and Sacrovir's death (Tacitus, Annals
  // 3.40–46; Velleius 2.129.3).
  { id: 'sacrovir21', name: 'the rebels of Sacrovir', province: 'gallia_transalpina', from: 21, month: 2, to: 21, leader: 'Julius Sacrovir and Julius Florus', commander: 'Gaius Silius', severity: 1, outcome: 'won',
    news: 'Julius Sacrovir of the Aedui and Julius Florus of the Treveri raise the debtors of Gaul against Rome, and Sacrovir takes Augustodunum.',
    end: 'Gaius Silius routs Sacrovir\'s levies before Augustodunum, and Sacrovir kills himself in a farmhouse.' },
  // Four thousand freedmen sent to Sardinia "to put down brigandage there" (Tacitus, Annals 2.85.4; Suetonius, Tiberius 36).
  { id: 'sardinia19', name: 'Sardinian hill tribes', province: 'sardinia', from: 19, month: 2, to: 20, severity: 1, outcome: 'won',
    news: 'The hill bandits of Sardinia are out again, and four thousand freedmen are shipped from Rome to fight them.',
    end: 'The bandits are hunted out of the hills; of the freedmen sent against them, the fever has killed many.' },
  // Poppaeus Sabinus starves the Thracian hill forts into surrender and wins the triumphal ornaments (Tacitus, Annals
  // 4.46–51).
  { id: 'thrace26', name: 'the Thracians', province: 'moesia', from: 26, month: 2, to: 26, commander: 'Poppaeus Sabinus', severity: 1, outcome: 'won',
    news: 'The Thracian hill tribes refuse to send their young men to the Roman levies, and take to their mountain forts.',
    end: 'Poppaeus Sabinus starves the last Thracian fort into surrender and wins the triumphal ornaments.' },
  // The Frisii and the ox-hide tribute; nine hundred Romans killed in the wood of Baduhenna; Tiberius hides the loss
  // (Tacitus, Annals 4.72–74).
  { id: 'frisii28', name: 'the Germans across the Rhine', province: 'gallia_transalpina', from: 28, month: 3, to: 28, commander: 'Lucius Apronius', severity: 1, endReigns: ['tiberius_c'], outcome: 'lost',
    news: 'The Frisii, squeezed for a tribute of ox-hides, hang the soldiers who collect it and besiege the fort of Flevum.',
    end: 'Nine hundred Romans are cut down in the wood of Baduhenna, and the Frisii keep their freedom; Tiberius hides the loss.' },
  // The Cietae refuse a census and take to Mount Taurus; Marcus Trebellius rings their hills with earthworks (Tacitus,
  // Annals 6.41).
  { id: 'cietae36', name: 'the Cietae hill tribes', province: 'cilicia', from: 36, month: 2, to: 36, commander: 'Marcus Trebellius', severity: 1, outcome: 'won',
    news: 'The Cietae, told to give in their names for a census and pay tribute as Romans do, take to the heights of Mount Taurus.',
    end: 'Marcus Trebellius rings their hills with earthworks, and the Cietae come down to surrender.' },
  // ——————————————— Gaius and Claudius ———————————————
  // King Ptolemy put to death; his freedman Aedemon; Suetonius Paulinus crosses the Atlas, Hosidius Geta beats the Moors,
  // and Mauretania is made two provinces (Pliny, Natural History 5.11–14; Dio 60.8.6, 60.9.1–5).
  { id: 'mauretania40', name: 'the Moorish tribes', province: 'africa', from: 40, month: 6, to: 42, leader: 'Aedemon', commander: 'Suetonius Paulinus and Hosidius Geta', severity: 2, outcome: 'won',
    news: 'King Ptolemy of Mauretania is put to death in Rome, and his freedman Aedemon raises the Moors to avenge him.',
    end: 'Suetonius Paulinus crosses the Atlas, Hosidius Geta beats the Moors in the desert, and Mauretania becomes two Roman provinces.' },
  // Galba beats the Chatti; Gabinius beats the Chauci and brings back the last eagle of Varus (Dio 60.8.7).
  { id: 'chatti41', name: 'the Germans across the Rhine', province: 'gallia_transalpina', from: 41, month: 2, to: 41, commander: 'Servius Galba and Publius Gabinius', severity: 1, outcome: 'won',
    news: 'The Chatti and the Chauci raid across the Rhine.',
    end: 'Galba beats the Chatti, and Gabinius brings back the last eagle lost with Varus.' },
  // Aulus Plautius' invasion; Caratacus and Togodumnus; Claudius' triumph of 44 (Dio 60.19–23; Suetonius, Claudius 17;
  // Tacitus, Agricola 13–14, Annals 12.33).
  { id: 'britain43', name: 'the Catuvellauni', province: 'britannia', from: 43, month: 4, to: 46, leader: 'Caratacus and Togodumnus', commander: 'Aulus Plautius', severity: 2, endReigns: ['claudius_e'], outcome: 'won',
    news: 'Four legions land in Britain, and the sons of Cunobelinus, Caratacus and Togodumnus, gather the Britons to meet them.',
    end: 'Plautius holds the south of the island, Claudius has ridden in triumph, and Caratacus has fled to the tribes of the west.' },
  // Ostorius disarms the tribes, and the Iceni fight (Tacitus, Annals 12.31).
  { id: 'iceni47', name: 'the Iceni', province: 'britannia', from: 47, month: 3, to: 47, commander: 'Ostorius Scapula', severity: 1, outcome: 'won',
    news: 'Rome orders the British tribes to give up their arms, and the Iceni fight rather than obey.',
    end: 'Ostorius storms the Iceni\'s earthwork, and the tribes are quiet again.' },
  // Gannascus and the Chauci's pirate boats; Corbulo recalled: "happy were the Roman generals of old" (Tacitus, Annals
  // 11.18–20).
  { id: 'chauci47', name: 'the Germans across the Rhine', province: 'gallia_transalpina', from: 47, month: 2, to: 47, leader: 'Gannascus', commander: 'Domitius Corbulo', severity: 1, endReigns: ['claudius_e'], outcome: 'peace',
    news: 'Gannascus, a deserter from the auxiliaries, leads the Chauci\'s pirate boats along the coast of Gaul.',
    end: 'Corbulo has Gannascus killed and is about to cross the Rhine when Claudius orders him back. "Happy were the Roman generals of old," he says.' },
  // Caratacus among the Silures and the Ordovices; his last battle and Cartimandua's betrayal (Tacitus, Annals 12.32–36),
  // which the world's line caratacus tells in its month.
  { id: 'caratacus48', name: 'the Silures', province: 'britannia', from: 48, month: 2, to: 51, endMonth: 3, leader: 'Caratacus', commander: 'Ostorius Scapula', severity: 2, outcome: 'won',
    endBy: 'caratacus',
    news: 'Caratacus has gone to the Silures of the western hills, and leads them against the forts of the new province.',
    end: 'Caratacus loses his last battle, flees to Queen Cartimandua of the Brigantes, and is handed over to Rome in chains.' },
  // The Chatti raid Upper Germany; the auxiliaries free men taken with Varus forty years before (Tacitus, Annals
  // 12.27–28).
  { id: 'chatti50', name: 'the Germans across the Rhine', province: 'gallia_transalpina', from: 50, month: 3, to: 50, commander: 'Pomponius Secundus', severity: 1, outcome: 'won',
    news: 'The Chatti raid Upper Germany.',
    end: 'Pomponius\' auxiliaries catch the raiders laden with plunder, and among the captives they free are men taken with Varus forty years before.' },
  // The Silures beat a legion under Manlius Valens; Didius Gallus holds the line (Tacitus, Annals 12.38–40, 14.29).
  { id: 'silures52', name: 'the Silures', province: 'britannia', from: 52, month: 2, to: 54, commander: 'Didius Gallus', severity: 1, outcome: 'peace',
    news: 'The Silures cut up the legionaries building forts in their country and beat a legion under Manlius Valens.',
    end: 'Didius Gallus holds the Silures behind a line of forts, and the war in the hills dies down without a victory.' },
  // Troxoborus and the Cietae besiege Anemurium; Antiochus of Commagene (Tacitus, Annals 12.55).
  { id: 'cietae52', name: 'the Cietae hill tribes', province: 'cilicia', from: 52, month: 3, to: 52, leader: 'Troxoborus', commander: 'King Antiochus of Commagene', severity: 1, outcome: 'won',
    news: 'The Cietae come down from their mountains under Troxoborus, raid the coast and besiege Anemurium.',
    end: 'King Antiochus of Commagene splits the tribesmen with promises and puts Troxoborus to death.' },
  // ——————————————— Nero ———————————————
  // Corbulo in Armenia, Artaxata and Tigranocerta; Paetus at Rhandeia; Tiridates to take his crown from Nero's hand
  // (Tacitus, Annals 13.34–41, 14.23–26, 15.1–17, 15.24–31; Dio 62.19–23).
  { id: 'corbulo58', name: 'Parthian raiders', province: 'syria', from: 58, month: 2, to: 63, leader: 'King Vologaeses and his brother Tiridates', commander: 'Domitius Corbulo', severity: 2, endReigns: ['nero_f'], outcome: 'peace',
    news: 'Tiridates, brother of the Parthian King of Kings, holds Armenia, and the legions of the East march to drive him out.',
    end: 'At Rhandeia Corbulo and Tiridates agree: the king will lay his diadem before Nero\'s statue, and take Armenia back from Nero\'s own hand in Rome.' },
  // Boudica; Camulodunum burned and the Ninth cut up; Paulinus' victory and her death. Tacitus puts the rising in the
  // consular year AD 61 (Annals 14.29), after Paulinus' summer on Mona (14.29–30); it is dated here from the autumn of 60
  // (Tacitus, Annals 14.29–39; Agricola 15–16; Dio 62.1–12), in May, as engine/britannia.ts has it: a man with money
  // lent to the British kings (flags britLoan) hears of the rising in its own scene, brit_revolt.
  { id: 'boudica60', name: 'the Iceni', province: 'britannia', from: 60, month: 4, to: 61, leader: 'Queen Boudica', commander: 'Suetonius Paulinus', severity: 3, strength: 72, outcome: 'won',
    newsBy: (s) => !!s.flags.britLoan,
    news: 'Queen Boudica of the Iceni, flogged by the Roman officers who took her husband\'s kingdom, raises Britain: Camulodunum is burned and the Ninth Legion cut up on the road.',
    end: 'Suetonius Paulinus destroys Boudica\'s host between the woods and the open plain, and the queen dies by poison.' },
  // ——————————————— AD 69–96 ———————————————
  // Nine thousand Roxolani horse cross the ice in the winter of 69; the Sarmatians kill Fonteius Agrippa, and Rubrius
  // Gallus drives them out (Tacitus, Histories 1.79, 3.46; Josephus, Jewish War 7.89–95).
  { id: 'roxolani69', name: 'the Roxolani', province: 'moesia', from: 69, month: 0, to: 70, commander: 'Marcus Aponius, then Rubrius Gallus', severity: 2, outcome: 'won',
    news: 'Nine thousand Roxolani horsemen cross the frozen Danube into Moesia while the legions fight each other for the empire.',
    end: 'Rubrius Gallus drives the Sarmatians back over the Danube and builds more forts along the river.' },
  // Venutius drives out Cartimandua; Cerialis' many battles (Tacitus, Histories 3.45; Agricola 17.1).
  { id: 'brigantes69', name: 'the Brigantes', province: 'britannia', from: 69, month: 5, to: 73, leader: 'Venutius', commander: 'Vettius Bolanus, then Petillius Cerialis', severity: 1, outcome: 'won',
    news: 'Venutius drives out his former wife, Queen Cartimandua, and turns the Brigantes against Rome.',
    end: 'Petillius Cerialis beats the Brigantes in battle after battle, and their country is Rome\'s.' },
  // The people of Oea call in the Garamantes against Lepcis; Valerius Festus routs them and finds a road shorter by four
  // days (Tacitus, Histories 4.50).
  { id: 'garamantes69', name: 'the Garamantes', province: 'africa', from: 69, month: 9, to: 70, endMonth: 5, commander: 'Valerius Festus', severity: 1, outcome: 'won',
    news: 'The people of Oea, quarrelling with Lepcis over land, call in the Garamantes, who ravage the fields of Lepcis.',
    end: 'Valerius Festus routs the Garamantes and finds a road across the desert to their country shorter by four days.' },
  // Frontinus subdues the Silures (Tacitus, Agricola 17.2); the fortress of the Second at Isca.
  { id: 'silures74', name: 'the Silures', province: 'britannia', from: 74, month: 2, to: 76, commander: 'Julius Frontinus', severity: 1, outcome: 'won',
    news: 'The Silures still hold their hills, and the legions march in to finish them.',
    end: 'Frontinus has beaten the Silures, and the fortress of the Second Legion stands on the Usk.' },
  // The Ordovices wipe out a wing of cavalry; Agricola, come at midsummer, crushes them and takes Mona (Tacitus,
  // Agricola 18).
  { id: 'ordovices77', name: 'the Ordovices', province: 'britannia', from: 77, month: 5, to: 77, endMonth: 10, commander: 'Gnaeus Julius Agricola', severity: 1, outcome: 'won',
    news: 'The Ordovices wipe out a wing of cavalry quartered in their country, and the British tribes wait to see what the new governor will do.',
    end: 'Agricola cuts the Ordovices to pieces and takes the island of Mona.' },
  // The Caledonians attack the forts and the Ninth's camp; Mons Graupius (Tacitus, Agricola 25–38). The fleet round
  // Britain is engine/extremaOrbis.ts edge_thule.
  { id: 'caledonia82', name: 'the Caledonians', province: 'britannia', from: 82, month: 2, to: 83, leader: 'Calgacus', commander: 'Gnaeus Julius Agricola', severity: 2, outcome: 'won',
    news: 'The Caledonians rise in arms beyond the Forth, attack the Roman forts and fall by night on the Ninth Legion\'s camp.',
    end: 'Agricola beats the Caledonians under Calgacus at Mons Graupius.' },
  // Domitian feigns a census of the Gauls and falls on the Chatti; roads cut 120 miles into their forests (Frontinus,
  // Stratagems 1.1.8, 1.3.10, 2.3.23; Suetonius, Domitian 6.1; Dio 67.3.5, 67.4.1). His journey is engine/comitatus.ts
  // it_domitianus, the roads the world's line chatti_census, the triumph the House's engine/curiaGentium.ts cg_chatti.
  { id: 'chatti83', name: 'the Germans across the Rhine', province: 'gallia_transalpina', from: 83, month: 4, to: 83, commander: 'Domitian', severity: 2, reigns: ['domitian'], endReigns: ['domitian'], outcome: 'won',
    newsBy: 'chatti_census',
    news: 'Domitian comes to the Rhine as if to take a census of the Gauls, and falls on the Chatti.',
    end: 'The Chatti sue for peace, and Domitian leaves the Rhine for Rome.' },
  // Oppius Sabinus killed; Cornelius Fuscus killed beyond the Danube, with the standard Trajan took back in 102; Tettius
  // Julianus at Tapae; peace with Decebalus, whose brother Diegis takes a diadem from Domitian (Suetonius, Domitian 6.1;
  // Dio 67.6–7, 68.9.3; Jordanes, Getica 76–78; Tacitus, Agricola 41). Its days are the world's lines sabinus_killed,
  // fuscus_killed and tapae_julianus, in their months (Domitian's camp on the Danube, engine/comitatus.ts comes_sabinus
  // and comes_fuscus, has them too); the crown is engine/romeVisitors.ts vis_diegis.
  { id: 'dacia85', name: 'the Dacians', province: 'moesia', from: 85, month: 5, to: 89, endMonth: 5, leader: 'Decebalus', commander: 'Cornelius Fuscus, then Tettius Julianus', severity: 3, prince: true, endReigns: ['domitian'], strength: 74, outcome: 'peace',
    newsBy: 'sabinus_killed', days: ['tapae_julianus'],
    news: 'The Dacians cross the Danube, cut down the garrisons and lay Moesia waste.',
    end: 'With the Marcomanni and the Quadi unbeaten at his back, Domitian makes peace with Decebalus, and promises him a yearly sum.',
    blow: { year: 86, month: 5, by: 'fuscus_killed', text: 'DISASTER: Cornelius Fuscus, prefect of the Praetorians, crosses the Danube into Dacia and is killed with his army; a standard is lost.', stability: 6, military: 8 } },
  // The Nasamones kill the tax-gatherers and take Flaccus' camp; drunk on his wine, they are cut down; "I have forbidden
  // the Nasamones to exist" (Dio 67.4.6).
  { id: 'nasamones86', name: 'the Nasamones', province: 'africa', from: 86, month: 2, to: 86, commander: 'Suellius Flaccus', severity: 1, endReigns: ['domitian'], outcome: 'won',
    news: 'The Nasamones of the desert kill the tax-gatherers sent to them and overrun a Roman camp.',
    end: 'Drunk on the wine they found in his camp, the Nasamones are cut down by Flaccus; Domitian tells the Senate he has forbidden the Nasamones to exist.' },
  // Domitian beaten by the Marcomanni and Quadi, who sent him no help against the Dacians (Dio 67.7.1–2).
  { id: 'marcomanni89', name: 'the Marcomanni', province: 'pannonia', from: 89, month: 2, to: 89, endMonth: 4, commander: 'Domitian', severity: 2, reigns: ['domitian'], endReigns: ['domitian'], outcome: 'lost',
    news: 'Domitian marches against the Marcomanni and the Quadi, who sent him no help against the Dacians.',
    end: 'The Marcomanni and the Quadi beat Domitian\'s army.' },
  // A legion destroyed with its legate by the Sarmatians; Domitian's laurel to Jupiter, January 93 (Suetonius, Domitian
  // 6.1; Tacitus, Histories 1.2; Martial 7.2, 7.5–8; Dio 67.5.2). The legion lost is the world's line iazyges_legion; a
  // man in Caesar's company sees the laurel on the road home (engine/comitatus.ts comes_laurea).
  { id: 'sarmatians92', name: 'the Iazyges', province: 'pannonia', from: 92, month: 4, to: 93, endMonth: 0, commander: 'Domitian', severity: 2, endReigns: ['domitian'], outcome: 'won',
    newsBy: 'iazyges_legion', endBy: (s) => s.flags.comes_laurea !== undefined,
    news: 'The Iazyges and the Suebi cross the Danube together and destroy a legion with its legate.',
    end: 'Domitian beats the Iazyges and the Suebi, and comes home in January to lay a laurel wreath on the Capitol instead of riding in triumph.' },
  // ——————————————— Trajan and Hadrian ———————————————
  // The Jews of Egypt and Cyrene; Marcius Turbo (Eusebius, Church History 4.2; Dio 68.32).
  { id: 'diaspora115', name: 'Jewish rebels', province: 'aegyptus', from: 115, month: 5, to: 117, commander: 'Marcius Turbo', severity: 2, outcome: 'won',
    news: 'The Jews of Egypt and Cyrene rise against their Greek neighbours, and the country districts of Egypt burn.',
    end: 'Marcius Turbo crushes the rising in Egypt and Cyrene after a long war and many battles.' },
  // The Moors attack, Lusius Quietus having been dismissed; Marcius Turbo (Historia Augusta, Hadrian 5.2, 5.8, 6.7).
  // Dated from January 118, when Hadrian reigns in every game (Trajan's death comes in 117 by December).
  { id: 'moors118', name: 'the Moorish tribes', province: 'africa', from: 118, month: 0, to: 118, commander: 'Marcius Turbo', severity: 1, reigns: ['hadrian'], outcome: 'won',
    news: 'The Moors attack the province, angry that Hadrian has dismissed their countryman Lusius Quietus.',
    end: 'Marcius Turbo puts down the Moors, and is sent on to the Danube.' },
  // "The Britons could not be kept under Roman control" (Historia Augusta, Hadrian 5.2); the soldiers killed by the
  // Britons under Hadrian (Fronto, On the Parthian War 2); Britannia on the coins of 119.
  { id: 'britons117', name: 'the Brigantes', province: 'britannia', from: 117, month: 9, to: 119, commander: 'Pompeius Falco', severity: 2, endReigns: ['hadrian'], outcome: 'won',
    news: 'The Britons will not be held down: the tribes of the north rise, and many Roman soldiers are killed.',
    end: 'Pompeius Falco puts down the Britons, and Hadrian has coins struck with Britannia on them.' },
  // The king of the Roxolani complains that his subsidy has been cut; Hadrian settles with him (Historia Augusta, Hadrian
  // 6.6–8).
  { id: 'roxolani117', name: 'the Roxolani', province: 'moesia', from: 117, month: 9, to: 118, leader: 'the king of the Roxolani', commander: 'Hadrian', severity: 1, endReigns: ['hadrian'], outcome: 'peace',
    news: 'The Roxolani and the Iazyges stir on the Danube; the king of the Roxolani complains that his yearly subsidy has been cut.',
    end: 'Hadrian comes to Moesia himself and settles with the king of the Roxolani: his subsidy is paid again.' },
  // The rising of the Moors put down, and a thanksgiving (Historia Augusta, Hadrian 12.7).
  { id: 'moors122', name: 'the Moorish tribes', province: 'africa', from: 122, month: 2, to: 122, severity: 1, outcome: 'won',
    news: 'The Moors are raiding again along the African frontier.',
    end: 'The Moorish rising is put down, and the Senate votes a thanksgiving to the gods.' },
  // Bar Kokhba, the Son of the Star, against Aelia Capitolina; Julius Severus; Bethar (Dio 69.12–14; Eusebius, Church
  // History 4.6). Once Aelia has been founded in a game (flags hierAeliaFounded), engine/hierosolyma.ts tells the rising
  // and its end to everyone (hierEchoRising, hierEchoSeverus), in these months.
  { id: 'barkokhba132', name: 'Jewish rebels', province: 'syria', from: 132, month: 6, to: 135, endMonth: 10, leader: 'Simon bar Kosiba', commander: 'Julius Severus', severity: 3, reigns: ['hadrian'], strength: 72, outcome: 'won',
    newsBy: (s) => !!s.flags.hierAeliaFounded, endBy: (s) => !!s.flags.hierAeliaFounded,
    news: 'Judaea rises under Simon bar Kosiba, whom his followers call the Son of the Star, because Hadrian means to build a Roman colony on the ruins of Jerusalem.',
    end: 'Julius Severus takes the rebels\' strongholds one by one; Bethar falls, and Judaea is laid waste.' },
  // The Alans, stirred up by Pharasmanes of Iberia, ride into Media, Armenia and Cappadocia, and turn back, bought off by
  // Vologaeses and afraid of Flavius Arrianus, governor of Cappadocia (Dio 69.15.1; Arrian, Order of Battle against the
  // Alans). The game has no Cappadocia: Cilicia, its neighbour across the Taurus, stands for it.
  { id: 'alans135', name: 'the Alans', province: 'cilicia', from: 135, month: 3, to: 135, commander: 'Flavius Arrianus, governor of Cappadocia', severity: 2, outcome: 'won',
    news: 'The Alans, horsemen from beyond the Caucasus, ride through Armenia towards Cappadocia, stirred up by the king of the Iberians.',
    end: 'Bought off by the Parthian king and afraid of the legions Arrian, governor of Cappadocia, draws up against them, the Alans turn back without a battle.' },
  // ——————————————— Antoninus and Marcus ———————————————
  // Lollius Urbicus and the turf wall (Historia Augusta, Antoninus Pius 5.4; Pausanias 8.43.4).
  { id: 'urbicus139', name: 'the Brigantes', province: 'britannia', from: 139, month: 2, to: 142, commander: 'Lollius Urbicus', severity: 1, outcome: 'won',
    news: 'The Britons beyond Hadrian\'s Wall are raiding, and the legions march north to win back the lowlands.',
    end: 'Urbicus has beaten the Britons, and a new wall of turf is built across the island between the firths.' },
  // The Moors forced to sue for peace and driven to Mount Atlas (Historia Augusta, Antoninus Pius 5.4; Pausanias 8.43.3).
  { id: 'moors145', name: 'the Moorish tribes', province: 'africa', from: 145, month: 2, to: 147, severity: 2, outcome: 'won',
    news: 'The Moors begin a war in Mauretania and raid the province.',
    end: 'The Moors are driven back to the edge of the desert and the foot of Mount Atlas, and sue for peace.' },
  // The Dacians crushed by his governors (Historia Augusta, Antoninus Pius 5.4); Dacia divided in three.
  { id: 'dacia157', name: 'the free Dacians', province: 'dacia', from: 157, month: 2, to: 158, severity: 1, outcome: 'won',
    news: 'The free Dacians beyond the province come down on the Roman settlements in the hills.',
    end: 'The governors beat back the free Dacians, and the province is divided in three for its defence.' },
  // Vologaeses destroys a legion at Elegeia and puts the governor of Syria to flight; Avidius Cassius burns Ctesiphon
  // and Seleucia (Historia Augusta, Marcus 8.6, 9.1; Verus 6.9–8.2; Dio 71.1–3; Lucian, How to Write History 21, 25).
  // The plague the legions brought home is engine/antoninePlague.ts.
  { id: 'parthia161', name: 'Parthian raiders', province: 'syria', from: 161, month: 5, to: 166, endMonth: 5, leader: 'King Vologaeses', commander: 'Lucius Verus, with Statius Priscus and Avidius Cassius', severity: 3, strength: 78, outcome: 'won',
    news: 'King Vologaeses of Parthia invades Armenia, destroys a Roman legion at Elegeia and pours into Syria.',
    end: 'Avidius Cassius burns Ctesiphon and Seleucia, and the legions come home from Parthia.' },
  // The Chatti invade Germany and Raetia; Aufidius Victorinus (Historia Augusta, Marcus 8.7–8).
  { id: 'chatti162', name: 'the Germans across the Rhine', province: 'gallia_transalpina', from: 162, month: 2, to: 162, commander: 'Aufidius Victorinus', severity: 1, outcome: 'won',
    news: 'The Chatti cross into Upper Germany and Raetia.',
    end: 'Aufidius Victorinus drives the Chatti back across the frontier.' },
  // Marcus' first war with the Marcomanni, the Quadi and the Iazyges; King Ballomar; the captives given back and the
  // titles of 172 and 175; the peace forced by Avidius Cassius' rising (Dio 72.3–17; Historia Augusta, Marcus 12.13–14,
  // 14, 17, 21–22, 24–25). Marcus' journey to the Danube is engine/comitatus.ts it_marcus, and Zanticus' captives given
  // back engine/colloquia.ts colq_zanticus.
  { id: 'marcomanni167', name: 'the Marcomanni', province: 'pannonia', from: 167, month: 1, to: 175, endMonth: 5, leader: 'King Ballomar and the chiefs of the Quadi and the Iazyges', commander: 'Marcus Aurelius', severity: 3, endReigns: ['marcus'], strength: 78, outcome: 'won',
    news: 'The Marcomanni, the Quadi and the Iazyges break across the Danube in their thousands.',
    end: 'The Marcomanni and the Quadi are bound by treaty, and Marcus takes the titles of conqueror of the Germans and the Sarmatians.' },
  // Aquileia besieged and Opitergium burned; the Germans caught going home (Ammianus 29.6.1; Lucian, Alexander 48;
  // Historia Augusta, Marcus 14, Pertinax 2.4).
  { id: 'aquileia170', name: 'the Marcomanni', province: 'gallia_cisalpina', from: 170, month: 3, to: 171, endMonth: 5, leader: 'King Ballomar', commander: 'Claudius Pompeianus and Pertinax', severity: 3, strength: 74, outcome: 'won',
    news: 'The Marcomanni and the Quadi break through the Alps into Italy, besiege Aquileia and burn Opitergium.',
    end: 'The Germans are driven out of Italy and caught at the Danube as they go home with their plunder.' },
  // The Costoboci as far as Elatea, where Mnesibulus fell (Pausanias 10.34.5).
  { id: 'costoboci170', name: 'the Costoboci', province: 'macedonia', from: 170, month: 3, to: 171, severity: 2, outcome: 'won',
    news: 'The Costoboci sweep down through Thrace and Macedonia into Greece, as far as Elatea in Phocis.',
    end: 'The Costoboci are beaten and driven home; at Elatea the townsmen\'s champion Mnesibulus fell fighting them.' },
  // The Moors lay waste almost all Spain; Severus' quaestorship moved from Baetica to Sardinia (Historia Augusta, Marcus
  // 21.1, Severus 2.3–4).
  { id: 'moors171', name: 'Moorish raiders', province: 'hispania_ulterior', from: 171, month: 2, to: 173, severity: 2, endReigns: ['marcus'], outcome: 'won',
    news: 'Moors cross the strait from Africa and lay waste the towns of Baetica.',
    end: 'Marcus\' legates drive the Moors out of Spain.' },
  // The Chauci raid Belgica; Didius Julianus beats them with troops raised on the spot (Historia Augusta, Didius
  // Julianus 1.7–8).
  { id: 'chauci172', name: 'the Germans across the Rhine', province: 'gallia_transalpina', from: 172, month: 2, to: 173, commander: 'Didius Julianus', severity: 1, outcome: 'won',
    news: 'The Chauci raid the coasts and the fields of Belgica.',
    end: 'Didius Julianus, governor of Belgica, beats back the Chauci with troops raised on the spot.' },
  // The Bucoli under the priest Isidorus; Avidius Cassius sets them against each other (Dio 72.4).
  { id: 'bucoli172', name: 'the Bucoli', province: 'aegyptus', from: 172, month: 2, to: 172, endMonth: 10, leader: 'Isidorus, a priest', commander: 'Avidius Cassius', severity: 2, outcome: 'won',
    news: 'The Bucoli, the herdsmen of the Nile marshes, rise under the priest Isidorus, beat the Roman troops sent against them and come close to taking Alexandria.',
    end: 'Avidius Cassius sets the rebels quarrelling among themselves, and crushes them one band at a time.' },
  // Singilia Barba relieved and Baetica cleared by the procurator Gaius Vallius Maximianus (ILS 1354a; CIL II 2015).
  { id: 'moors177', name: 'Moorish raiders', province: 'hispania_ulterior', from: 177, month: 2, to: 177, commander: 'Vallius Maximianus', severity: 1, outcome: 'won',
    news: 'The Moors are back in Baetica and lay siege to Singilia Barba.',
    end: 'The procurator Vallius Maximianus relieves Singilia Barba and clears Baetica of the Moors.' },
  // Marcus' second war; his death; Commodus' peace (Dio 72.33, 73.2.1–4; Historia Augusta, Marcus 27.8–10; Herodian
  // 1.6.8–9). His journey is engine/comitatus.ts it_marcus2, his death his own line (data/interludes.ts).
  { id: 'marcomanni177', name: 'the Marcomanni', province: 'pannonia', from: 177, month: 7, to: 180, endMonth: 5, commander: 'Marcus Aurelius, then Commodus', severity: 2, outcome: 'peace',
    news: 'The Marcomanni and the Quadi break the peace and are at war with Rome again.',
    end: 'The Marcomanni and the Quadi give back captives and deserters and promise grain and young men each year, and the war on the Danube is over.' },
  // ——————————————— Commodus to the Severans ———————————————
  // The tribes cross the wall and kill a general; Ulpius Marcellus (Dio 73.8).
  { id: 'caledonia182', name: 'the Caledonians', province: 'britannia', from: 182, month: 2, to: 184, commander: 'Ulpius Marcellus', severity: 2, endReigns: ['commodus'], outcome: 'won',
    news: 'The tribes of the north cross the wall, kill a general and the troops with him, and plunder the province.',
    end: 'Ulpius Marcellus beats the northern tribes, and Commodus takes the title of conqueror of Britain.' },
  // Maternus' war of the deserters, and his plot at the festival of the Great Mother (Herodian 1.10; Historia Augusta,
  // Commodus 16.2, Pescennius Niger 3.4).
  { id: 'maternus186', name: 'the brigands of Maternus', province: 'gallia_transalpina', from: 186, month: 0, to: 187, endMonth: 2, leader: 'Maternus, a deserter', commander: 'Pescennius Niger', severity: 1, endReigns: ['commodus'], outcome: 'won',
    news: 'Maternus, a deserter, has gathered a band of deserters and runaways that plunders Gaul and Spain and breaks open the prisons.',
    end: 'Maternus\' band is broken; he slips into Rome to murder Commodus at the festival of the Great Mother, and is betrayed and beheaded.' },
  // Nisibis besieged while Severus fights Albinus; Ctesiphon sacked and Mesopotamia made a province (Dio 76.9–12;
  // Historia Augusta, Severus 15–16). His journey east is engine/comitatus.ts it_severus; a man in his company sees
  // Ctesiphon fall (comes_ctesiphon).
  { id: 'parthia197', name: 'Parthian raiders', province: 'syria', from: 197, month: 2, to: 198, leader: 'King Vologaeses', commander: 'Septimius Severus', severity: 2, reigns: ['severus'], endReigns: ['severus'], outcome: 'won',
    endBy: (s) => s.flags.comes_ctesiphon !== undefined,
    news: 'The Parthians besiege Nisibis, while Severus is still busy with Albinus in Gaul.',
    end: 'Severus sails down the Euphrates and sacks Ctesiphon, and Mesopotamia becomes a province.' },
  // Severus in Britain with his sons; his death at Eboracum and Caracalla's peace (Dio 77.11–15, 78.1.1; Herodian
  // 3.14–15). The governor's letter is Herodian 3.14.1; the journey engine/comitatus.ts it_severus2, the death Severus'
  // own line.
  { id: 'caledonia208', name: 'the Caledonians', province: 'britannia', from: 208, month: 2, to: 211, endMonth: 1, commander: 'Septimius Severus and his sons', severity: 2, prince: true, outcome: 'peace',
    news: 'The Caledonians and the Maeatae overrun the province, and the governor of Britain writes for more troops, or for the emperor himself.',
    end: 'The Caledonians make peace, and the emperor\'s army leaves Britain.' },
  // Caracalla beats the Alamanni by the Main (Dio 78.13.4–6; Aurelius Victor 21.2; the Arval Brothers' acts of 11 August
  // 213). Their new name is the world's line alamanni, in its month.
  { id: 'alamanni213', name: 'the Alamanni', province: 'gallia_transalpina', from: 213, month: 3, to: 213, commander: 'Caracalla', severity: 1, reigns: ['caracalla'], endReigns: ['caracalla'], outcome: 'won',
    newsBy: 'alamanni',
    news: 'Caracalla marches against the Alamanni on the upper Rhine.',
    end: 'Caracalla beats the Alamanni by the river Main and calls himself conqueror of the Germans.' },
  // Caracalla refused the king's daughter; Macrinus buys peace after Nisibis for 200 million sesterces (Dio 79.1, 79.26–27;
  // Herodian 4.10–11, 4.15).
  { id: 'parthia216', name: 'Parthian raiders', province: 'syria', from: 216, month: 2, to: 217, leader: 'King Artabanus', commander: 'Caracalla, then Macrinus', severity: 2, reigns: ['caracalla'], invades: true, outcome: 'lost',
    news: 'Caracalla, refused the hand of the Parthian king\'s daughter, invades Parthia and sacks the towns of Media.',
    end: 'After a drawn battle at Nisibis, Rome buys peace from King Artabanus for fifty million denarii.' },
  // Ardashir in Mesopotamia; Severus Alexander's three armies (Herodian 6.2–6; Dio 80.3–4). His claim to the lands of
  // Darius is the world's line ardashir_demand.
  { id: 'persia230', name: 'the Persians', province: 'syria', from: 230, month: 3, to: 233, leader: 'King Ardashir', commander: 'Severus Alexander', severity: 2, endReigns: ['severus_a'], outcome: 'peace',
    news: 'King Ardashir of Persia, who has overthrown the Parthian kings, overruns Mesopotamia and threatens Syria.',
    end: 'Severus Alexander\'s armies are badly mauled, but so is Ardashir\'s, and the war ends without a victory.' },
  // The Germans across the Rhine and the Danube; Alexander murdered at Mogontiacum; Maximinus' battle in the marsh
  // (Herodian 6.7.2–10, 7.2.1–8).
  { id: 'alamanni233', name: 'the Alamanni', province: 'gallia_transalpina', from: 233, month: 8, to: 236, endMonth: 2, commander: 'Severus Alexander, then Maximinus', severity: 2, reigns: ['severus_a'], endReigns: ['maximinus'], outcome: 'won',
    news: 'The Germans cross the Rhine and the Danube and ravage the frontier provinces, and Severus Alexander hurries west from the Persian war.',
    end: 'Maximinus leads the army deep into Germany, wins a battle in a marsh, and calls himself conqueror of the Germans.' },
  // ——————————————— The third century ———————————————
  // Maximinus at Sirmium against the Sarmatians and Dacians, 236–237 (Herodian 7.2.9; his titles on the inscriptions).
  { id: 'sarmatians236', name: 'the Sarmatians', province: 'pannonia', from: 236, month: 2, to: 237, commander: 'Maximinus', severity: 1, reigns: ['maximinus'], endReigns: ['maximinus'], outcome: 'won',
    news: 'Maximinus winters at Sirmium and leads the army against the Sarmatians beyond the Danube.',
    end: 'Maximinus beats the Sarmatians and the Dacians and takes their names among his titles.' },
  // Histria destroyed and the Scythian war begun; Tullius Menophilus and the Carpi (Historia Augusta, Maximus and
  // Balbinus 16.3; Peter the Patrician, fragment 8). Histria's fall is the world's line histria, in its month.
  { id: 'histria238', name: 'the Goths', province: 'moesia', from: 238, month: 8, to: 239, commander: 'Tullius Menophilus', severity: 1, outcome: 'peace',
    newsBy: 'histria',
    news: 'The Goths cross the lower Danube and sack the town of Histria: it is the beginning of the Scythian war.',
    end: 'Tullius Menophilus buys the Goths off and holds the Carpi at the river.' },
  // Nisibis and Carrhae lost; Gordian's campaign, Misiche and Philip's peace for 500,000 denarii (Zonaras 12.18; Historia
  // Augusta, Gordians 26.5–27.8; Zosimus 1.18–19; Res Gestae Divi Saporis).
  { id: 'persia238', name: 'the Persians', province: 'syria', from: 238, month: 3, to: 244, endMonth: 1, leader: 'King Ardashir, then King Shapur', commander: 'Timesitheus, Gordian and Philip', severity: 2, outcome: 'lost',
    news: 'The Persians take Nisibis and Carrhae and push into Roman Mesopotamia.',
    end: 'After the battle at Misiche, Rome buys peace from Shapur for half a million denarii.' },
  // Philip against the Carpi (Zosimus 1.20.1–2; Carpicus on his titles, 247).
  { id: 'carpi245', name: 'the Carpi', province: 'moesia', from: 245, month: 5, to: 247, commander: 'Philip', severity: 1, prince: true, outcome: 'won',
    news: 'The Carpi cross the Danube and raid the towns of Moesia.',
    end: 'The emperor comes to the Danube himself, beats the Carpi and makes them sue for peace.' },
  // Ostrogotha's Goths and the siege of Marcianopolis; Decius sent to the Danube and hailed emperor there (Jordanes,
  // Getica 89–92; Zosimus 1.21.1–2).
  { id: 'goths248', name: 'the Goths', province: 'moesia', from: 248, month: 2, to: 249, endMonth: 5, leader: 'King Ostrogotha', commander: 'Decius', severity: 2, prince: true, outcome: 'peace',
    news: 'Angry that their yearly payment has been stopped, the Goths under Ostrogotha cross the Danube and besiege Marcianopolis.',
    end: 'Marcianopolis buys the Goths off, and Decius restores order on the Danube.' },
  // Shapur's second campaign: Barbalissos and Antioch taken while its people sit in the theatre (Res Gestae Divi Saporis;
  // Zosimus 1.27.2; Ammianus 23.5.3). Antioch's fall is the world's line antioch_sacked, in its month.
  { id: 'persia252', name: 'the Persians', province: 'syria', from: 252, month: 2, to: 253, endMonth: 4, leader: 'King Shapur', severity: 3, strength: 80, outcome: 'lost',
    endBy: 'antioch_sacked',
    news: 'King Shapur destroys a Roman army at Barbalissos on the Euphrates and marches on Syria.',
    end: 'Shapur takes Antioch by surprise while its people sit in the theatre, and carries thousands of them into Persia.' },
  // The Goths and Boranoi in Bosporan boats: Trapezus, then Chalcedon, Nicomedia, Nicaea and Prusa (Zosimus 1.31–35).
  { id: 'gothsea256', name: 'Gothic sea-raiders', province: 'asia', from: 256, month: 3, to: 257, leader: 'the Goths and the Boranoi', severity: 2, outcome: 'lost',
    news: 'Goths and Boranoi sail along the Black Sea coast in boats lent by the Bosporans, and take Trapezus.',
    end: 'The Goths burn Nicomedia, Nicaea and Prusa and sail home laden with plunder; no Roman army has met them.' },
  // Valerian, his army wasting from plague, taken at a parley near Edessa, and dead a captive (Res Gestae Divi Saporis;
  // Zosimus 1.36; Aurelius Victor 32.5; Lactantius, On the Deaths of the Persecutors 5; Eutropius 9.7). The capture is
  // the world's line valerian_taken, in its month; his death a captive his own line.
  { id: 'persia259', name: 'the Persians', province: 'syria', from: 259, month: 2, to: 260, endMonth: 5, leader: 'King Shapur', commander: 'Valerian', severity: 3, reigns: ['valerian'], endReigns: ['valerian'], strength: 82, outcome: 'lost',
    endBy: 'valerian_taken',
    news: 'Shapur invades Mesopotamia again, and the emperor Valerian marches to meet him with an army wasting from plague.',
    end: 'Valerian, come to parley under a truce, is taken prisoner by Shapur near Edessa.' },
  // The Bavares and the Quinquegentanei beaten by Macrinius Decianus, legate of Numidia (CIL VIII 2615).
  { id: 'quinq259', name: 'the Quinquegentanei', province: 'africa', from: 259, month: 2, to: 260, commander: 'Macrinius Decianus, legate of Numidia', severity: 1, outcome: 'won',
    news: 'The Bavares and the Five Peoples of the African mountains raid Numidia and Mauretania.',
    end: 'Macrinius Decianus, legate of Numidia, beats the Bavares and the Five Peoples and drives them back into the mountains.' },
  // The Alamanni in Italy; the Senate arms the people of Rome; Gallienus' victory near Mediolanum; the governor of Raetia's
  // victory over the Semnones or Iouthungi going home, April 260, and the Italian captives freed (Zosimus 1.37.2;
  // Zonaras 12.24; the victory altar of Augsburg).
  { id: 'alamanni260', name: 'the Alamanni', province: 'gallia_cisalpina', from: 260, month: 0, to: 260, endMonth: 6, commander: 'Gallienus', severity: 3, endReigns: ['valerian', 'gallienus'], strength: 75, outcome: 'won',
    news: 'The Alamanni cross the Alps and pour into Italy, and the Senate arms the people of Rome.',
    end: 'Gallienus beats the Alamanni near Mediolanum, and the governor of Raetia catches another band going home and frees thousands of Italian captives.' },
  // The Franks ravage Gaul, take Spain and almost destroy Tarraco; some take ships for Africa (Aurelius Victor 33.3;
  // Eutropius 9.8.2; Orosius 7.22.7–8, 7.41.2).
  { id: 'franks260', name: 'Frankish sea-raiders', province: 'hispania_citerior', from: 260, month: 2, to: 262, severity: 2, outcome: 'lost',
    news: 'Frankish war-bands that have ravaged Gaul cross into Spain and sack Tarraco.',
    end: 'The Franks seize ships and sail on to raid Africa, leaving Tarraco half in ruins.' },
  // "A kind of slave war" in Sicily, with brigands roaming, put down with difficulty (Historia Augusta, Gallienus 4.9).
  { id: 'sicily261', name: 'Sicilian brigands', province: 'sicilia', from: 261, month: 2, to: 261, endMonth: 10, severity: 1, outcome: 'won',
    news: 'Bands of runaway slaves and brigands roam Sicily, and the island is close to a slave war.',
    end: 'The bands are hunted down, with difficulty, and Sicily is quiet.' },
  // The temple of Artemis at Ephesus burned by the Goths (Jordanes, Getica 107; Historia Augusta, Gallienus 6.2).
  { id: 'ephesus262', name: 'Gothic sea-raiders', province: 'asia', from: 262, month: 3, to: 262, severity: 1, outcome: 'lost',
    news: 'Gothic raiders land on the coast of Asia and burn the temple of Artemis at Ephesus.',
    end: 'The raiders sail home with their plunder, and the temple of Artemis lies in ashes.' },
  // The Heruli and Goths at Byzantium, the islands and Athens; Gallienus at the Nestus, and Naulobatus goes over
  // (Zosimus 1.39.1, 1.42–43; Historia Augusta, Gallienus 13.6–9; Syncellus). Athens, where Dexippus led the citizens,
  // is the world's line athens_heruli. Odaenathus' war beyond the Euphrates (262) is a war between powers
  // (engine/foreignWars.ts) and the world's line odaenathus, not Rome's.
  { id: 'heruli267', name: 'Gothic sea-raiders', province: 'macedonia', from: 267, month: 5, to: 268, endMonth: 3, commander: 'Gallienus', severity: 2, endReigns: ['gallienus'], outcome: 'won',
    news: 'Heruli and Goths sail out of the Black Sea in hundreds of boats and raid Byzantium and the islands of the Aegean.',
    end: 'Gallienus beats the Heruli at the river Nestus, and their king Naulobatus goes over to Rome.' },
  // The great Gothic host by land and sea; Thessalonica besieged; Naissus; hunger and plague (Zosimus 1.42–46; Historia
  // Augusta, Claudius 6–12; Ammianus 31.5.15–17). Claudius' death of the plague is his own line.
  { id: 'naissus268', name: 'the Goths', province: 'moesia', from: 268, month: 5, to: 269, leader: 'the Goths and the Heruli', commander: 'Claudius', severity: 3, endReigns: ['claudius_g'], strength: 78, outcome: 'won',
    news: 'A great host of Goths comes by land and sea out of the Black Sea: they besiege Thessalonica and spread through Moesia and Macedonia.',
    end: 'Claudius destroys the Goths at Naissus, and hunger and plague finish the rest.' },
  // Claudius routs the Alamanni near Lake Benacus, scarcely half escaping (Epitome de Caesaribus 34.2).
  { id: 'benacus268', name: 'the Alamanni', province: 'gallia_cisalpina', from: 268, month: 9, to: 268, endMonth: 10, endReigns: ['claudius_g'], commander: 'Claudius', severity: 2, outcome: 'won',
    news: 'The Alamanni come over the Alps into northern Italy again.',
    end: 'The Alamanni are routed near Lake Benacus, and scarcely half of them get away.' },
  // The Iuthungi in Italy in 271, while Aurelian dealt with the Vandals; Aurelian beaten near Placentia, then victorious
  // at Fanum Fortunae and Ticinum; the walls of Rome (Dexippus, fragments 6–7; Historia Augusta, Aurelian 18.3–21.9;
  // Epitome de Caesaribus 35.2; Zosimus 1.49). Their envoys after the defeat on the Danube in 270 are engine/colloquia.ts
  // colq_juthungi.
  { id: 'iuthungi271', name: 'the Iuthungi', province: 'gallia_cisalpina', from: 271, month: 0, to: 271, endMonth: 6, commander: 'Aurelian', severity: 3, reigns: ['aurelian'], endReigns: ['aurelian'], strength: 75, outcome: 'won',
    news: 'The Iuthungi cross the Alps into Italy again, while Aurelian is busy with the Vandals in Pannonia.',
    end: 'Aurelian beats the Iuthungi at Fanum Fortunae and at Ticinum, and begins a great wall round Rome.',
    blow: { year: 271, month: 1, text: 'DISASTER: The Iuthungi ambush Aurelian\'s army in the woods near Placentia, and Rome itself is afraid.', stability: 6, military: 6 } },
  // Aurelian beats the Vandals; their kings' sons as hostages, two thousand horsemen as allies (Dexippus, fragment 7).
  { id: 'vandals270', name: 'the Vandals', province: 'pannonia', from: 270, month: 8, to: 271, endMonth: 2, commander: 'Aurelian', severity: 1, endReigns: ['aurelian'], outcome: 'peace',
    news: 'Vandal horsemen cross the Danube into Pannonia.',
    end: 'Aurelian beats the Vandals; their kings give their sons as hostages and two thousand horsemen as allies, and the rest go home.' },
  // Zenobia; Immae and Emesa; Palmyra taken, and razed when it rises again (Zosimus 1.50–61; Historia Augusta, Aurelian
  // 22–34). Aurelian's march east is engine/comitatus.ts it_aurelianus, the queen taken engine/colloquia.ts colq_emesa
  // and the world's line palmyra_falls.
  { id: 'palmyra272', name: 'the Palmyrenes', province: 'syria', from: 272, month: 1, to: 273, endMonth: 5, leader: 'Queen Zenobia', commander: 'Aurelian', severity: 3, strength: 76, outcome: 'won',
    news: 'Queen Zenobia of Palmyra, who has taken Egypt and Asia Minor for her son, calls herself Augusta and breaks with Rome.',
    end: 'The legions hold the East again, from Egypt to the Euphrates, and the war with Palmyra is over.' },
  // Probus wins back the cities of Gaul from the Franks and the other Germans (Zosimus 1.67–68; Historia Augusta, Probus
  // 13.5–15.7), before his letter of the nine kings is read in the House (engine/curiaGentium.ts cg_probus).
  { id: 'franks276', name: 'the Franks', province: 'gallia_transalpina', from: 276, month: 2, to: 278, endMonth: 2, commander: 'Probus', severity: 2, endReigns: ['probus'], outcome: 'won',
    news: 'Since Aurelian\'s murder the Germans have broken through the Rhine frontier and taken the cities of Gaul.',
    end: 'Probus drives the Franks and the other Germans out of Gaul and wins back the cities they had taken.' },
  // Lydius the Isaurian at Cremna, shot by an archer he had wronged (Zosimus 1.69–70; Historia Augusta, Probus 16.4–6).
  { id: 'lydius278', name: 'Isaurian brigands', province: 'cilicia', from: 278, month: 2, to: 280, leader: 'Lydius', severity: 1, outcome: 'won',
    news: 'Lydius, an Isaurian brigand chief, plunders Lycia and Pamphylia and holds out in the hill town of Cremna.',
    end: 'Lydius is shot dead at a gap in the wall by an archer he had wronged, who had gone over to the Romans, and Cremna surrenders.' },
  // The Blemmyes and the rebel towns of Coptos and Ptolemais (Historia Augusta, Probus 17.2–3; Zosimus 1.71.1).
  { id: 'blemmyes279', name: 'the Blemmyes', province: 'aegyptus', from: 279, month: 2, to: 280, endMonth: 5, commander: 'Probus\' generals', severity: 1, endReigns: ['probus'], outcome: 'won',
    news: 'The Blemmyes of the desert join the rebel towns of Coptos and Ptolemais in Upper Egypt.',
    end: 'Probus\' generals take back Coptos and Ptolemais, and the Blemmyes are driven into the desert.' },
  // Carus takes Ctesiphon and dies in his tent (Historia Augusta, Carus 8.1–9.3; Eutropius 9.18.1; Aurelius Victor 38.3);
  // his death is his own line.
  { id: 'persia283', name: 'the Persians', province: 'syria', from: 283, month: 1, to: 283, commander: 'Carus', severity: 2, reigns: ['carus'], invades: true, outcome: 'won',
    news: 'The emperor Carus marches against the Persians, who are at war among themselves.',
    end: 'The army turns back from Persia, and the war is over.' },
  // ——————————————— Diocletian and the tetrarchs ———————————————
  // Amandus and Aelianus and the Bagaudae (Eutropius 9.20.3; Aurelius Victor 39.17–19; Panegyrici Latini 10(2).4.3).
  { id: 'bagaudae285', name: 'the Bagaudae', province: 'gallia_transalpina', from: 285, month: 5, to: 286, endMonth: 5, leader: 'Amandus and Aelianus', commander: 'Maximian', severity: 2, prince: true, outcome: 'won',
    news: 'The peasants of Gaul rise under Amandus and Aelianus, call themselves the Bagaudae, and plunder the towns.',
    end: 'Maximian puts down the Bagaudae in a few battles, and the countryside is quiet again.' },
  // Carausius, sent to clear the sea of Franks and Saxons, keeps the plunder and takes Britain; after wars tried in vain,
  // peace is made (Eutropius 9.21–22; Aurelius Victor 39.20–21, 39.39; Panegyrici Latini 10(2).12).
  { id: 'carausius286', name: 'Carausius’ rebel fleet', province: 'britannia', from: 286, month: 8, to: 290, leader: 'Carausius', commander: 'Maximian', severity: 2, prince: true, outcome: 'peace',
    news: 'Carausius, sent to clear the Channel of Frankish and Saxon pirates, has kept their plunder for himself, taken the fleet and made himself emperor in Britain.',
    end: 'Maximian\'s fleet comes to nothing, and peace is made with Carausius, who keeps Britain.' },
  // Diocletian against the Saracens (Panegyrici Latini 11(3).5.4, 11(3).7.1).
  { id: 'saracens290', name: 'Saracen raiders', province: 'syria', from: 290, month: 2, to: 290, commander: 'Diocletian', severity: 1, reigns: ['diocletian', 'diocletian_r'], endReigns: ['diocletian', 'diocletian_r'], outcome: 'won',
    news: 'Saracen tribes from the desert raid the frontier of Syria, and Diocletian comes to deal with them himself.',
    end: 'Diocletian beats the Saracens, and the desert frontier of Syria is quiet.' },
  // Allectus murders Carausius; Constantius takes Bononia; Asclepiodotus lands in the fog and Allectus falls (Eutropius
  // 9.22.2; Aurelius Victor 39.40–42; Panegyrici Latini 8(5).6–19).
  { id: 'allectus293', name: 'Allectus’ rebels', province: 'britannia', from: 293, month: 4, to: 296, leader: 'Allectus', after: 'carausius286', commander: 'Constantius', severity: 2, prince: true, outcome: 'won',
    news: 'Allectus murders Carausius and rules Britain in his place; the Caesar Constantius takes Bononia from his men and builds a fleet.',
    end: 'Asclepiodotus lands in Britain under cover of fog, Allectus is killed in the battle, and Constantius enters Londinium as its rescuer.' },
  // Sarmatian campaigns of the tetrarchs (Consularia Constantinopolitana, 294).
  { id: 'sarmatians294', name: 'the Sarmatians', province: 'pannonia', from: 294, month: 2, to: 294, commander: 'Diocletian', severity: 1, reigns: ['diocletian', 'diocletian_r'], endReigns: ['diocletian', 'diocletian_r'], outcome: 'won',
    news: 'The Sarmatians raid across the Danube, and Diocletian builds forts on their side of the river.',
    end: 'Diocletian beats the Sarmatians, and new Roman forts stand across the Danube facing Aquincum and Bononia.' },
  // The Carpi beaten and moved into Roman land (Aurelius Victor 39.43; Eutropius 9.25.2).
  { id: 'carpi295', name: 'the Carpi', province: 'moesia', from: 295, month: 2, to: 296, commander: 'Galerius', severity: 1, outcome: 'won',
    news: 'The Carpi cross the Danube into Moesia.',
    end: 'The Carpi are beaten, and the whole people is moved across the river and settled on Roman land.' },
  // Narseh beats Galerius between Callinicum and Carrhae; Galerius takes his camp and family in Armenia; five provinces
  // beyond the Tigris (Eutropius 9.24–25; Festus 25; Lactantius, On the Deaths of the Persecutors 9.5–8; Aurelius Victor
  // 39.33–36). While Diocletian reigns, the peace of Nisibis is engine/colloquia.ts colq_nisibis (held only once the war
  // is off the map, so it ends the month before) and Galerius' victory the world's line narseh: the record tells
  // neither.
  { id: 'persia296', name: 'the Persians', province: 'syria', from: 296, month: 5, to: 298, endMonth: 8, leader: 'King Narseh', commander: 'Galerius', severity: 2, prince: true, endReigns: ['diocletian', 'diocletian_r'], outcome: 'won',
    news: 'King Narseh of Persia invades Armenia and Mesopotamia and beats the Caesar Galerius between Callinicum and Carrhae.',
    end: '' },
  // The Five Peoples; Maximian crosses from Spain and enters Carthage, March 298 (Aurelius Victor 39.22, 39.39;
  // Panegyrici Latini 8(5).5.2, 9(4).21.2).
  { id: 'quinq296', name: 'the Quinquegentanei', province: 'africa', from: 296, month: 8, to: 298, endMonth: 2, commander: 'Maximian', severity: 2, prince: true, outcome: 'won',
    news: 'The Five Peoples of the African mountains raid the province, and Maximian crosses from Spain to make war on them.',
    end: 'Maximian drives the Five Peoples back into their mountains and beyond, and enters Carthage in triumph.' },
  // Achilleus in Alexandria; the eight months' siege (Eutropius 9.22–23; Aurelius Victor 39.23, 39.38).
  { id: 'achilleus297', name: 'the rebels of Achilleus', province: 'aegyptus', from: 297, month: 5, to: 298, endMonth: 2, leader: 'Achilleus', commander: 'Diocletian', severity: 2, reigns: ['diocletian', 'diocletian_r'], endReigns: ['diocletian', 'diocletian_r'], outcome: 'won',
    news: 'Achilleus has risen in Egypt and holds Alexandria, and Diocletian comes to besiege it.',
    end: 'After eight months Alexandria falls, Achilleus is put to death, and the cities of Egypt that followed him are harshly punished.' },
  // Constantius at Lingones, hauled up the wall by ropes, then victorious; Vindonissa (Eutropius 9.23; Panegyrici Latini
  // 6(7).6.3–4).
  { id: 'alamanni298', name: 'the Alamanni', province: 'gallia_transalpina', from: 298, month: 0, to: 298, commander: 'Constantius', severity: 2, prince: true, outcome: 'won',
    news: 'The Alamanni cross the Rhine and come deep into Gaul, almost catching the Caesar Constantius outside the walls of Lingones.',
    end: 'Constantius turns on the Alamanni the same day and cuts them down in their thousands; the rest are beaten again at Vindonissa.' },
  // ——————————————— Constantine and his sons ———————————————
  // Constantius against the Caledonians and other Picts (Panegyrici Latini 6(7).7–8; Anonymus Valesianus 1.2.4); his
  // death at Eboracum is his own line.
  { id: 'picts305', name: 'the Picts', province: 'britannia', from: 305, month: 5, to: 306, endMonth: 5, commander: 'Constantius', severity: 1, prince: true, outcome: 'won',
    news: 'The Caledonians and the other Picts raid across the northern frontier, and Constantius, who rules the West, crosses to Britain with his son Constantine.',
    end: 'Constantius beats the Picts in the far north of the island.' },
  // Ascaric and Merogais thrown to the beasts at Trier (Panegyrici Latini 6(7).10.2–11.6; Eutropius 10.3.2).
  { id: 'franks306', name: 'the Franks', province: 'gallia_transalpina', from: 306, month: 7, to: 307, endMonth: 2, leader: 'the kings Ascaric and Merogais', commander: 'Constantine', severity: 1, prince: true, outcome: 'won',
    news: 'The Franks break their treaty and cross the Rhine, and Constantine marches against them.',
    end: 'Constantine captures the Frankish kings Ascaric and Merogais and throws them to the beasts in the arena at Augusta Treverorum.' },
  // Rausimod's Sarmatians; Sarmatia devicta on the coins (Zosimus 2.21).
  { id: 'sarmatians322', name: 'the Sarmatians', province: 'pannonia', from: 322, month: 3, to: 322, leader: 'King Rausimod', commander: 'Constantine', severity: 1, prince: true, outcome: 'won',
    news: 'Sarmatians under King Rausimod cross the Danube and besiege a Roman town.',
    end: 'Constantine catches the Sarmatians as they retreat and Rausimod is killed; the coins proclaim Sarmatia conquered.' },
  // The war of 332: nearly a hundred thousand Goths dead of hunger and cold; Ariaric's son a hostage (Origo Constantini
  // 6.31; Eusebius, Life of Constantine 4.5; Consularia Constantinopolitana, 332). While Constantine reigns the House
  // hears its end (engine/curiaGentium.ts cg_goths), in its month.
  { id: 'goths332', name: 'the Goths', province: 'moesia', from: 332, month: 0, to: 332, endMonth: 4, leader: 'King Ariaric', commander: 'the young Constantine, the emperor\'s son', severity: 2, prince: true, endReigns: ['constantine'], outcome: 'won',
    news: 'The Goths attack the Sarmatians, Rome\'s allies, and the emperor sends his son Constantine across the Danube against them.',
    end: '' },
  // The Sarmatians' slaves drive out their masters, and Constantine takes in more than 300,000 of them (Origo Constantini
  // 6.32; Eusebius, Life of Constantine 4.6). While Constantine reigns the House hears it (engine/curiaGentium.ts
  // cg_sarmatians), from its month.
  { id: 'sarmatians334', name: 'the Sarmatians', province: 'pannonia', from: 334, month: 2, to: 334, endMonth: 5, commander: 'Constantine', severity: 1, endReigns: ['constantine'], outcome: 'peace',
    news: 'Fighting breaks out among the Sarmatians beyond the Danube, and their war bands spill over the river.',
    end: '' },
  // Shapur's first siege of Nisibis, about two months, after Constantine's death on the eve of his Persian war (Julian,
  // Orations 1.18–22; Jerome, Chronicle, 338); the death is his own line.
  { id: 'persia337', name: 'the Persians', province: 'syria', from: 337, month: 5, to: 338, leader: 'King Shapur', commander: 'Constantius', severity: 2, outcome: 'won',
    news: 'King Shapur crosses the Tigris and lays siege to Nisibis.',
    end: 'Nisibis holds out against Shapur for two months, and he goes home.' },
  // Constans' war with the Franks (Libanius, Orations 59.127–136; Jerome, Chronicle, 342).
  { id: 'franks341', name: 'the Franks', province: 'gallia_transalpina', from: 341, month: 2, to: 342, commander: 'Constans', severity: 1, prince: true, outcome: 'won',
    news: 'The Franks cross the Rhine into Gaul.',
    end: 'Constans, who rules the West, beats the Franks in two summers of fighting and makes them keep a treaty.' },
  // The night battle near Singara (Festus 27; Julian, Orations 1.23–25; Libanius, Orations 59.99–120).
  { id: 'persia344', name: 'the Persians', province: 'syria', from: 344, month: 3, to: 344, leader: 'King Shapur', commander: 'Constantius', severity: 2, reigns: ['constans', 'constantius_ii'], outcome: 'peace',
    news: 'Shapur\'s army crosses into Mesopotamia and meets Constantius near Singara.',
    end: 'The battle near Singara is fought on into the night, the Romans throw the victory away, and the war goes on without one.' },
  // The third siege of Nisibis, the river dammed against its walls (Julian, Orations 1.27–30, 2.62–67; Zonaras 13.7),
  // which the world's line nisibis_flood tells in its month.
  { id: 'persia350', name: 'the Persians', province: 'syria', from: 350, month: 2, to: 350, endMonth: 6, leader: 'King Shapur', severity: 2, outcome: 'won',
    endBy: 'nisibis_flood',
    news: 'Shapur\'s army crosses the Tigris into Roman Mesopotamia.',
    end: 'Shapur besieges Nisibis for the third time and floods its walls, but the defenders hold the breach, and he gives up the siege.' },
  // The Isaurians, some of their people thrown to the beasts at Iconium, besiege Seleucia (Ammianus 14.2).
  { id: 'isauria353', name: 'Isaurian brigands', province: 'cilicia', from: 353, month: 2, to: 354, severity: 2, outcome: 'won',
    news: 'The Isaurians come down from their mountains, angry that some of their people were thrown to the beasts at Iconium, and lay siege to Seleucia.',
    end: 'Relieved by troops sent from the east, Seleucia holds, and the Isaurians go back to their mountains.' },
  // Julian in Gaul: forty-five cities lost; Argentoratum and Chnodomar taken (Ammianus 15.8, 16.12; Julian, Letter to the
  // Athenians 278d–280). He was made Caesar on 6 November 355 and left Milan on 1 December (Ammianus 15.8.17-18).
  { id: 'alamanni355', name: 'the Alamanni', province: 'gallia_transalpina', from: 355, month: 11, to: 357, leader: 'King Chnodomar', commander: 'the Caesar Julian', severity: 2, prince: true, outcome: 'won',
    news: 'The Franks and the Alamanni have taken forty-five cities of Gaul, and Julian, who has been a Caesar for a month, leaves Milan with three hundred and sixty men to win them back.',
    end: 'Julian beats King Chnodomar and the Alamanni at Argentoratum, and Chnodomar is taken alive.' },
  // Julian and the Salian Franks and the Chamavi (Ammianus 17.8).
  { id: 'franks358', name: 'the Franks', province: 'gallia_transalpina', from: 358, month: 4, to: 358, commander: 'the Caesar Julian', severity: 1, prince: true, outcome: 'won',
    news: 'The Salian Franks have settled inside the frontier, and the Chamavi raid across the Rhine.',
    end: 'Julian takes the surrender of the Salian Franks and drives the Chamavi back over the Rhine.' },
  // The Sarmatians and Quadi raid Pannonia and Upper Moesia; Constantius at Sirmium, hailed Sarmaticus (Ammianus 16.10.20,
  // 17.12–13, 19.11).
  { id: 'sarmatians358', name: 'the Sarmatians', province: 'pannonia', from: 358, month: 2, to: 359, endMonth: 5, commander: 'Constantius', severity: 2, reigns: ['constantius_ii'], endReigns: ['constantius_ii'], outcome: 'won',
    news: 'The Sarmatians and the Quadi raid Pannonia and Upper Moesia in small bands, and Constantius brings the army to Sirmium.',
    end: 'Constantius makes the Sarmatians and the Quadi give hostages and return their captives, and the army hails him conqueror of the Sarmatians.' },
  // Amida, Singara and Bezabde taken; Constantius' failed siege of Bezabde (Ammianus 18.4–19.9, 20.6–7, 20.11).
  { id: 'persia359', name: 'the Persians', province: 'syria', from: 359, month: 3, to: 361, leader: 'King Shapur', commander: 'Constantius', severity: 2, outcome: 'lost',
    news: 'Shapur crosses the Tigris with his army and his allies the Chionitae, and lays siege to Amida.',
    end: 'Amida, Singara and Bezabde have fallen to Shapur, and the legions have failed to take Bezabde back.' },
  // Lauricius and the Isaurians (Ammianus 19.13.1–2).
  { id: 'isauria359', name: 'Isaurian brigands', province: 'cilicia', from: 359, month: 2, to: 359, commander: 'Lauricius', severity: 1, outcome: 'won',
    news: 'The Isaurians raid again from their mountains.',
    end: 'Lauricius, sent to govern Isauria, checks the raiders more by threats than by force.' },
  // The Scots and Picts break the peace; Lupicinus sent (Ammianus 20.1.1–3).
  { id: 'picts360', name: 'the Picts', province: 'britannia', from: 360, month: 0, to: 360, commander: 'Lupicinus', severity: 1, outcome: 'peace',
    news: 'The Scots and the Picts break the peace and raid the lands near the frontier of Britain.',
    end: 'The raids die down, and Lupicinus is called back to Gaul.' },
  // Julian's Persian war; his death and Jovian's peace (Ammianus 23.2–25.7; Zosimus 3.12–31; Festus 28–29). His death
  // is his own line; a man who saw his temples opened hears of it and of the peace in engine/constantinopolis.ts
  // julian_dead (flags julianTemples).
  { id: 'persia363', name: 'the Persians', province: 'syria', from: 363, month: 2, to: 363, endMonth: 6, leader: 'King Shapur', commander: 'Julian, then Jovian', severity: 3, reigns: ['julian'], invades: true, strength: 80, outcome: 'lost',
    endBy: (s) => !!s.flags.julianTemples,
    news: 'The emperor Julian leads a great army down the Euphrates towards Ctesiphon.',
    end: 'The army comes back from Persia, and Nisibis and the provinces beyond the Tigris are given up to Shapur to buy its way home.' },
  // ——————————————— Valentinian and Valens ———————————————
  // Charietto and Severianus beaten; Jovinus' victories; Solicinium (Ammianus 27.1–2, 27.10).
  { id: 'alamanni365', name: 'the Alamanni', province: 'gallia_transalpina', from: 365, month: 8, to: 368, commander: 'Valentinian and Jovinus', severity: 2, endReigns: ['valentinian'], outcome: 'won',
    news: 'The Alamanni cross the Rhine in force and beat the Roman commanders Charietto and Severianus.',
    end: 'Valentinian beats the Alamanni at Solicinium, and Jovinus\' victories have cleared Gaul.' },
  // The barbarian conspiracy: Nectaridus killed, Fullofaudes ambushed; Count Theodosius at Rutupiae (Ammianus 27.8, 28.3).
  { id: 'picts367', name: 'the Picts', province: 'britannia', from: 367, month: 2, to: 368, leader: 'the Picts, the Scots and the Attacotti', commander: 'Count Theodosius', severity: 3, strength: 72, outcome: 'won',
    news: 'Picts, Scots and Attacotti fall on Britain together and kill the count of the coast, while Saxon pirates raid the shores of Gaul.',
    end: 'Count Theodosius lands at Rutupiae, takes back Londinium and drives the raiders out of the province.' },
  // Valens' three campaigns; peace on a boat in the Danube (Ammianus 26.10.3, 27.5; Themistius, Oration 10).
  { id: 'goths367', name: 'the Goths', province: 'moesia', from: 367, month: 2, to: 369, leader: 'King Athanaric', commander: 'Valens', severity: 2, prince: true, outcome: 'peace',
    news: 'The Goths sent men to the usurper Procopius, and Valens crosses the Danube to punish them.',
    end: 'After three summers Valens and King Athanaric make peace on a boat in the middle of the Danube, for Athanaric has sworn never to set foot on Roman soil.' },
  // Isaurians plunder Pamphylia and Cilicia, kill the vicar Musonius, then give hostages (Ammianus 27.9.6–7).
  { id: 'isauria368', name: 'Isaurian brigands', province: 'cilicia', from: 368, month: 2, to: 368, severity: 1, outcome: 'peace',
    news: 'The Isaurians plunder Pamphylia and Cilicia and kill the vicar Musonius, who came out against them.',
    end: 'Hunted through their own mountains, the Isaurians sue for peace and give hostages.' },
  // The Saxons beaten in Gaul and ambushed on the road home (Ammianus 28.5.1–7).
  { id: 'saxons370', name: 'Saxon pirates', province: 'gallia_transalpina', from: 370, month: 2, to: 370, commander: 'Severus', severity: 1, outcome: 'won',
    news: 'Saxon pirates land on the coast of Gaul and plunder far inland.',
    end: 'Severus surrounds the Saxons, promises them a safe way home, and ambushes them on the road.' },
  // Bagavan (Ammianus 29.1.1–3).
  { id: 'persia371', name: 'the Persians', province: 'syria', from: 371, month: 2, to: 371, leader: 'King Shapur', commander: 'Traianus and Vadomarius', severity: 1, prince: true, outcome: 'peace',
    news: 'Shapur sends an army into Armenia, and Valens\' generals go to meet it.',
    end: 'At Bagavan the Romans drive the Persians back, and a truce is made for the summer.' },
  // Firmus and Count Theodosius (Ammianus 29.5).
  { id: 'firmus372', name: 'the Moorish tribes', province: 'africa', from: 372, month: 5, to: 375, endMonth: 2, leader: 'Firmus', commander: 'Count Theodosius', severity: 2, outcome: 'won',
    news: 'Firmus, a Moorish prince at odds with the Roman authorities over his brother\'s murder, rises in revolt, and the tribes follow him.',
    end: 'Count Theodosius hunts Firmus from tribe to tribe, until he hangs himself rather than be handed over.' },
  // King Gabinius murdered at a Roman banquet; the Quadi and Sarmatians in Pannonia; their envoys in Valentinian's camp
  // (Ammianus 29.6.1–16, 30.5–6). His death shouting at them is his own line.
  { id: 'quadi374', name: 'the Quadi', province: 'pannonia', from: 374, month: 4, to: 375, commander: 'Valentinian', severity: 2, prince: true, outcome: 'peace',
    news: 'The Quadi, whose king was murdered at a Roman banquet, cross the Danube with the Sarmatians and lay Pannonia waste.',
    end: 'The legions lay waste the Quadi\'s country, and their envoys come to the emperor\'s camp to beg for peace.' },
  // The Goths let in across the Danube, starved and cheated, rise; Adrianople; Theodosius' treaty of October 382
  // (Ammianus 31.4–13; Themistius, Oration 16; Consularia Constantinopolitana, 382). A senator under a reigning emperor
  // hears of Adrianople in the House a month later (engine/constantinopolis.ts adrianople).
  { id: 'goths377', name: 'the Goths', province: 'moesia', from: 377, month: 1, to: 382, endMonth: 9, leader: 'Fritigern', commander: 'Valens, then Theodosius', severity: 3, prince: true, strength: 80, outcome: 'peace',
    news: 'The Goths let into the empire across the Danube, starved and cheated by Roman officials, rise in arms in Thrace.',
    end: 'Theodosius makes a treaty with the Goths: they will live inside the empire under their own chiefs, and fight for Rome.',
    blow: { year: 378, month: 7, by: (s) => s.era === 'principate' && !!s.people[s.playerId]?.senator && !!s.princepsId && s.princepsId !== s.playerId && !!s.people[s.princepsId]?.alive,
      text: 'DISASTER: At Adrianople the Goths destroy the army of the East, and the emperor Valens is never found.', stability: 10, military: 15 } },
  // Queen Mavia's Saracens; peace once the hermit Moses is their bishop (Sozomen 6.38; Socrates 4.36, 5.1; Rufinus 11.6).
  { id: 'mavia377', name: 'Saracen raiders', province: 'syria', from: 377, month: 2, to: 378, endMonth: 5, leader: 'Queen Mavia', severity: 2, outcome: 'peace',
    news: 'Queen Mavia leads the Saracens against the Roman towns of Palestine and Phoenicia, and beats the generals sent against her.',
    end: 'Mavia makes peace once the hermit Moses is made bishop of her people, and her horsemen will fight for Rome.' },
  // The Lentienses at Argentaria (Ammianus 31.10).
  { id: 'alamanni378', name: 'the Alamanni', province: 'gallia_transalpina', from: 378, month: 1, to: 378, endMonth: 5, commander: 'Gratian', severity: 1, prince: true, outcome: 'won',
    news: 'The Lentienses, a people of the Alamanni, cross the frozen Rhine, having heard that Gratian is going east to help Valens.',
    end: 'Gratian\'s generals destroy the Lentienses at Argentaria; scarcely five thousand of them escape.' },
  // Maximus beats the Picts and Scots (Gallic Chronicle of 452, 382).
  { id: 'picts382', name: 'the Picts', province: 'britannia', from: 382, month: 2, to: 382, commander: 'Magnus Maximus', severity: 1, outcome: 'won',
    news: 'The Picts and the Scots raid Britain again.',
    end: 'Magnus Maximus beats the raiders, and the army in Britain thinks highly of him.' },
  // Odotheus' Greuthungi destroyed crossing the Danube (Zosimus 4.38–39; Claudian, On the Fourth Consulship of Honorius
  // 623–636).
  { id: 'goths386', name: 'the Goths', province: 'moesia', from: 386, month: 5, to: 386, leader: 'Odotheus', commander: 'Promotus', severity: 1, outcome: 'won',
    news: 'Odotheus leads the Greuthungi to the Danube and tries to cross it in boats by night.',
    end: 'The Roman river fleet runs down the Greuthungi\'s boats in the middle of the Danube, and few reach either bank.' },
  // Gildo holds back Africa's grain; his brother Mascezel beats him at the Ardalio (Claudian, On the War against Gildo;
  // Orosius 7.36).
  { id: 'gildo397', name: 'the rebels of Gildo', province: 'africa', from: 397, month: 7, to: 398, endMonth: 3, leader: 'Count Gildo', commander: 'Mascezel, his brother', severity: 2, outcome: 'won',
    news: 'Gildo, the Moorish prince who rules Africa for Rome, holds back the grain ships bound for Rome and goes over to the eastern court.',
    end: 'Gildo\'s own brother Mascezel beats him at the river Ardalio, and Gildo dies in prison.' },
  // Stilicho's war with the Picts (Claudian, On the Consulship of Stilicho 2.247–255).
  { id: 'picts398', name: 'the Picts', province: 'britannia', from: 398, month: 2, to: 398, commander: 'Stilicho', severity: 1, outcome: 'won',
    news: 'The Picts and the Scots raid Britain across the sea and the northern frontier.',
    end: 'Stilicho sends a legion to Britain, and the Picts are beaten back.' },
];

export const RECORD_BY_ID: Record<string, AnnalWar> = Object.fromEntries(LIMES_RECORD.map((r) => [r.id, r]));

/** The absolute months (year × 12 + month, as engine/courts.ts absMonth counts) a war of the record begins and ends. */
export const recordStart = (r: AnnalWar): number => r.from * 12 + r.month;
export const recordEnd = (r: AnnalWar): number => r.to * 12 + (r.endMonth ?? END_MONTH);
/** Its enemy's strength: its own, or 30 + 15 for each step of severity. */
export const recordStrength = (r: AnnalWar): number => r.strength ?? 30 + r.severity * 15;
/** The record's wars in a province in a year. */
export const recordIn = (province: string, year: number): AnnalWar[] => LIMES_RECORD.filter((r) => r.province === province && year >= r.from && year <= r.to);
