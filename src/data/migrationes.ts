// The wandering peoples (R475): whole peoples on the move with their wagons, their women and their herds, whose roads
// Rome learned leg by leg. Each leg is a place and a plain sentence, dated as the sources date it, and shown on the map
// (ui/mapWander.tsx, the Wars view and Your life) only once Rome knew of it: from its own date, or from the day Rome heard
// (`heard`), and never before Rome had met the people (data/firstContact.ts knownToRome). A leg that a chapter of one of
// the great wars tells (data/histwars.ts) waits for that chapter while the war burns, and reads as the chapter went in
// this game (`won`, `lost`); a leg that only follows if the chapter went as history had it says so (`only`). The scenes
// (engine/migrantes.ts) never change these dates: the player's answers move his standing, his province, his command
// and the people's regard, not the road. Years are BC negative; months 0 January … 11 December.
//
// Dropped, with the reason: the Langobardi and Obii over the Danube (Dio 72.3.1a) and the Marcomanni at Aquileia
// (Ammianus 29.6.1), because their years are disputed (AD 166 or 167; 167, 169 or 170); the Gothic sea raids of the 250s
// on Pityus and Trapezus (Zosimus 1.32–35), because Zosimus gives no years and modern dates run from 253 to 258; and the
// sack of Histria in 238, a single raid already told by the world's news (data/foreignNews.ts histria).
import type { WarBeat } from './histwars';

export interface MigLeg {
  year: number;
  /** the month where the sources give it; without one the leg is placed in the middle of its year (MIG_MID) */
  month?: number;
  /** the year is the sources' reckoning, not their word ("about 71 BC"): the map writes it "c." */
  about?: boolean;
  lon: number;
  lat: number;
  /** where, as the hover names it */
  place: string;
  /** what happened there, in one plain sentence, as Rome heard it (history's version) */
  text: string;
  /** the sentence when Rome won the chapter that tells this leg, which history lost */
  won?: string;
  /** the sentence when Rome lost the chapter that tells this leg, which history won */
  lost?: string;
  /** Rome heard of it only later: the leg waits for this date */
  heard?: { year: number; month?: number };
  /** the chapter of a great war that tells this leg (data/histwars.ts): while the war burns the leg waits for it */
  after?: WarBeat;
  /** the leg follows only if that chapter went this way (or the war never began, and history stands) */
  only?: 'won' | 'lost';
  /** the sources (kept out of everything the player reads) */
  source: string;
}

export interface Wandering {
  id: string;
  /** the people, as the hover and the scenes name them ("the Cimbri") */
  people: string;
  /** the short name beside the road's mark on the map */
  label: string;
  /** the power of data/powers*.ts the people counts as, if any: its road waits until Rome knows it */
  power?: string;
  /** the great war of data/histwars.ts the wandering belongs to, if any */
  war?: string;
  /** the span of the wandering: the first leg's year and the last's */
  from: number;
  to: number;
  legs: MigLeg[];
}

/** The month a leg without one of its own is placed in. */
export const MIG_MID = 6;

export const MIGRATIONES: Wandering[] = [
  {
    // Rome knew nothing of them before Noreia (data/firstContact.ts germans): no leg comes before it
    id: 'cimbri', people: 'the Cimbri', label: 'Cimbri', power: 'germans', war: 'cimbri', from: -113, to: -101,
    legs: [
      // where Noreia stood is uncertain: in Noricum, north of the Carnic Alps (Strabo 5.1.8)
      { year: -113, lon: 14.4, lat: 46.9, place: 'Noreia', after: { war: 'cimbri', chapter: 'noreia' },
        text: 'A whole people out of the north comes down into Noricum, and at Noreia a consul\'s army that tried to trap them is cut to pieces.',
        won: 'A whole people out of the north comes down into Noricum, and at Noreia a Roman army turns them back from the Alps.',
        source: 'Appian, Celtica 13; Strabo 5.1.8; Livy, Periochae 63' },
      // the envoys went from the consul Silanus' camp to the Senate, which refused them (Florus 1.38.1–4; Livy,
      // Periochae 65); where Silanus was beaten is not known, so the sentence keeps to the embassy
      { year: -109, month: 5, lon: 4.9, lat: 46.0, place: 'Gaul',
        text: 'In Gaul they send envoys to ask Rome for land to settle on, and offer to fight Rome\'s wars in return; the Senate refuses them, and the war goes on.',
        source: 'Livy, Periochae 65; Florus 1.38.1–4' },
      // the Tigurini, a canton of the Helvetii, in the land of the Nitiobroges by the Garonne (Livy, Periochae 65)
      { year: -107, lon: 0.62, lat: 44.2, place: 'the Garonne',
        text: 'Their allies the Tigurini, a canton of the Helvetii, kill a consul in the land of the Nitiobroges and send his army under the yoke.',
        source: 'Caesar, Gallic War 1.7.4, 1.12.5–7; Livy, Periochae 65; Orosius 5.15.23–24' },
      // 6 October 105 BC, the day before the Nones of October (Plutarch, Lucullus 27.7)
      { year: -105, month: 9, lon: 4.81, lat: 44.14, place: 'Arausio', after: { war: 'cimbri', chapter: 'arausio' },
        text: 'At Arausio on the Rhône two Roman armies whose generals would not join their camps are destroyed one after the other.',
        won: 'At Arausio on the Rhône the two Roman armies stand together, and the barbarians turn away.',
        source: 'Livy, Periochae 67; Orosius 5.16.1–7; Plutarch, Lucullus 27.7' },
      { year: -104, lon: -1.9, lat: 41.6, place: 'Celtiberia', after: { war: 'cimbri', chapter: 'respite' },
        text: 'They waste the land between the Rhône and the Pyrenees and cross into Spain, until the Celtiberians drive them out again.',
        source: 'Livy, Periochae 67' },
      { year: -103, lon: 1.1, lat: 49.4, place: 'the Seine',
        text: 'Back in Gaul, they join the Teutones in the land of the Veliocasses, on the lower Seine.',
        source: 'Livy, Periochae 67' },
      // over the Brenner by Tridentum; Catulus fell back from the Adige (Plutarch, Marius 23)
      { year: -102, lon: 11.1, lat: 46.0, place: 'the Adige',
        text: 'They come over the Alps by the Brenner pass and drive the Roman army back from the Adige.',
        source: 'Plutarch, Marius 23; Livy, Periochae 68' },
      // 30 July 101 BC, the third day before the new moon of Sextilis (Plutarch, Marius 26.4)
      { year: -101, month: 6, lon: 8.42, lat: 45.32, place: 'Vercellae', after: { war: 'cimbri', chapter: 'vercellae' },
        text: 'On the Raudine Plain near Vercellae they are destroyed; their women kill their children and themselves rather than be taken.',
        lost: 'Near Vercellae they beat the Roman army and pour into the plain of the Po.',
        source: 'Plutarch, Marius 25–27; Livy, Periochae 68; Florus 1.38.14–18' },
    ],
  },
  {
    // they parted from the Cimbri to fall on Italy by the coast road while the Cimbri went round by Noricum (Plutarch,
    // Marius 15.5)
    id: 'teutones', people: 'the Teutones and the Ambrones', label: 'Teutones', power: 'germans', war: 'cimbri', from: -103, to: -102,
    legs: [
      { year: -103, lon: 1.1, lat: 49.4, place: 'the Seine',
        text: 'The Teutones join the Cimbri in the land of the Veliocasses, and the two hosts agree to fall on Italy by two roads.',
        source: 'Livy, Periochae 67; Plutarch, Marius 15.5' },
      { year: -102, lon: 5.45, lat: 43.53, place: 'Aquae Sextiae', after: { war: 'cimbri', chapter: 'aquae' },
        text: 'Marching on Italy by the coast road, they are caught and destroyed below Aquae Sextiae.',
        lost: 'They march past the Roman camp at Aquae Sextiae toward Italy, shouting to the soldiers to send messages to their wives.',
        source: 'Plutarch, Marius 15–21; Livy, Periochae 68; Florus 1.38.7–10' },
    ],
  },
  {
    // Philip's plan to settle them on the Dardani's land (Livy 40.5.10, 40.57.5–7); Rome heard the whole of it when the
    // Dardani's envoys came in 175 BC (Livy 41.19.4–6), so the road waits for them
    id: 'bastarnae', people: 'the Bastarnae', label: 'Bastarnae', from: -179, to: -175,
    legs: [
      { year: -179, lon: 28.2, lat: 45.1, place: 'the lower Danube', heard: { year: -175, month: 3 },
        text: 'Called by King Philip of Macedon to take the land of the Dardani, they cross the Danube with their wagons, and hear on the road that Philip is dead.',
        source: 'Livy 40.5.10, 40.57.2–9' },
      // Mount Donuca, most often taken for Rila
      { year: -179, lon: 23.6, lat: 42.2, place: 'Mount Donuca', heard: { year: -175, month: 3 },
        text: 'Pursuing the Thracians up Mount Donuca, they are broken by a storm of hail and thunder, and most of them turn for home.',
        source: 'Livy 40.58.1–8' },
      // thirty thousand under Clondicus went on to the Dardani (Livy 40.58.8–9); the month of the embassy is not given
      { year: -175, month: 3, lon: 21.2, lat: 42.6, place: 'Dardania',
        text: 'Thirty thousand of them have settled on the land of the Dardani, whose envoys come to Rome to say that King Perseus stands behind them.',
        source: 'Livy 40.58.8–9, 41.19.4–6' },
    ],
  },
  {
    // Rome heard of Ariovistus when the Aeduan Diviciacus came to the Senate for help, and the Senate decreed in 61 BC
    // that the governor of Gaul should protect the Aedui (Caesar, Gallic War 1.31.9, 1.35.4); the first two years are
    // reckoned, not given
    id: 'suebi', people: 'the Germans of Ariovistus', label: 'Ariovistus', power: 'germans', war: 'gaul', from: -71, to: -58,
    legs: [
      // fourteen years without a roof in 58 BC (Caesar, Gallic War 1.36.7)
      { year: -71, about: true, lon: 7.6, lat: 47.7, place: 'the upper Rhine', heard: { year: -61, month: 5 },
        text: 'Called in by the Sequani and the Arverni against the Aedui, the German king Ariovistus crosses the Rhine with fifteen thousand men, and more follow him every year.',
        source: 'Caesar, Gallic War 1.31.4–5, 1.36.7' },
      // the battle at Magetobriga is undated (63–61 BC) and its place unknown; Cicero writes in March 60 BC that the
      // Aedui have lately lost a battle (Letters to Atticus 1.19.2). Placed at the start of 61 BC, before Rome heard of it
      { year: -61, month: 0, about: true, lon: 6.0, lat: 47.2, place: 'the land of the Sequani', heard: { year: -61, month: 5 },
        text: 'He has beaten the Gauls in battle, taken hostages from the Aedui and settled his people on a third of the Sequani\'s land.',
        source: 'Caesar, Gallic War 1.31.10–12; Cicero, Letters to Atticus 1.19.2' },
      { year: -58, month: 8, lon: 7.3, lat: 47.8, place: 'the Rhine plain',
        text: 'A Roman army beats his host in the plain near the Rhine; Ariovistus escapes across the river in a small boat, and the Germans go home.',
        source: 'Caesar, Gallic War 1.50–54' },
    ],
  },
  {
    id: 'helvetii', people: 'the Helvetii', label: 'Helvetii', power: 'gauls', war: 'gaul', from: -58, to: -58,
    legs: [
      // the day fixed for the gathering, 28 March 58 BC (Caesar, Gallic War 1.6.4)
      { year: -58, month: 2, lon: 6.15, lat: 46.2, place: 'Genava',
        text: 'They burn their twelve towns and four hundred villages and gather on the Rhône by Genava, meaning to cross the Province to new land in the west.',
        source: 'Caesar, Gallic War 1.5–6' },
      { year: -58, month: 5, lon: 4.85, lat: 46.3, place: 'the Arar',
        text: 'They go round by the land of the Sequani, and a Roman army catches the last of their four cantons still crossing the Arar.',
        source: 'Caesar, Gallic War 1.9–12' },
      { year: -58, month: 6, lon: 4.03, lat: 46.92, place: 'Bibracte', after: { war: 'gaul', chapter: 'helvetii' },
        text: 'Near Bibracte, after a battle that lasts from noon until night, they are beaten, and the survivors are sent home to rebuild their burnt towns.',
        lost: 'Near Bibracte they break through the Roman lines and pour into Gaul.',
        source: 'Caesar, Gallic War 1.23–28' },
      // the lists in Greek letters found in their camp (Caesar, Gallic War 1.29)
      { year: -58, month: 7, lon: 7.45, lat: 46.95, place: 'the Helvetian plain', after: { war: 'gaul', chapter: 'helvetii' }, only: 'won',
        text: 'Of the 368,000 counted on the lists found in their camp, 110,000 come home.',
        source: 'Caesar, Gallic War 1.29' },
    ],
  },
  {
    // the winter at the start of 55 BC, when Pompey and Crassus were consuls (Caesar, Gallic War 4.1)
    id: 'usipetes', people: 'the Usipetes and the Tencteri', label: 'Usipetes', power: 'germans', war: 'gaul', from: -55, to: -55,
    legs: [
      { year: -55, month: 0, lon: 6.2, lat: 51.75, place: 'the lower Rhine',
        text: 'Driven from their land by the Suebi after three years of wandering, they cross the Rhine near the sea and fall on the Menapii.',
        source: 'Caesar, Gallic War 4.1, 4.4' },
      { year: -55, month: 4, lon: 5.7, lat: 50.7, place: 'the Meuse',
        text: 'They push on into the lands of the Eburones and the Condrusi, and send envoys to ask the Roman proconsul for land, or leave to keep what they have taken.',
        source: 'Caesar, Gallic War 4.6–8' },
      { year: -55, month: 5, lon: 5.3, lat: 51.8, place: 'where the Meuse meets the Rhine',
        text: 'While their chiefs are held in the Roman camp, the legions fall on theirs, and the host is destroyed where the Meuse meets the Rhine.',
        source: 'Caesar, Gallic War 4.11–15' },
    ],
  },
  {
    // the war's own chapters (data/histwars.ts goths: beroe, abritus)
    id: 'goths_cniva', people: 'the Goths of King Cniva', label: 'Cniva', power: 'goths', war: 'goths', from: 250, to: 251,
    legs: [
      // over the frozen river (the war's intro), so early in the year
      { year: 250, month: 1, lon: 25.4, lat: 43.6, place: 'Novae',
        text: 'King Cniva\'s Goths cross the Danube and fall on Novae, and are beaten off from its walls.',
        source: 'Jordanes, Getica 101–102' },
      { year: 250, lon: 25.63, lat: 42.43, place: 'Beroe', after: { war: 'goths', chapter: 'beroe' },
        text: 'At Beroe they fall on the Roman army while it rests from its march, cut it to pieces and drive what is left back over the mountains.',
        won: 'At Beroe they fall on the Roman army while it rests from its march, and are beaten off.',
        source: 'Jordanes, Getica 102–103' },
      { year: 250, lon: 24.75, lat: 42.15, place: 'Philippopolis', after: { war: 'goths', chapter: 'beroe' }, only: 'lost',
        heard: { year: 250, month: 11 }, // after a long siege: the staff hears of it in December (engine/comitatusDuces.ts comes_priscus)
        text: 'Philippopolis, the great city of Thrace, left without help, falls to them after a long siege and is sacked.',
        source: 'Ammianus 31.5.17; Jordanes, Getica 103; Dexippus, Scythica' },
      // June 251
      { year: 251, month: 5, lon: 26.52, lat: 43.53, place: 'Abritus', after: { war: 'goths', chapter: 'abritus' },
        text: 'At Abritus the legions follow them into a marsh and are cut to pieces; they go home with their plunder and a treaty that pays them every year.',
        won: 'They are caught at Abritus with their plunder and destroyed, and Cniva swims the Danube with a handful of riders.',
        source: 'Zosimus 1.23; Jordanes, Getica 103; Aurelius Victor 29.4–5' },
    ],
  },
  {
    // through the straits, Athens, and home through Thrace to the Nestus (Syncellus p. 717; Historia Augusta,
    // Gallienus 13.6–9; Zosimus 1.39); the game dates Athens to 267 (data/foreignNews.ts athens_heruli)
    id: 'heruli', people: 'the Heruli', label: 'Heruli', from: 267, to: 268,
    legs: [
      { year: 267, lon: 29.0, lat: 41.1, place: 'the Bosporus',
        text: 'A fleet of the Heruli, said to be five hundred ships, comes down the Black Sea and forces its way through the straits by Byzantium.',
        source: 'Syncellus p. 717; Historia Augusta, Gallienus 13.6' },
      { year: 267, lon: 23.73, lat: 37.98, place: 'Athens',
        text: 'They sack Athens, and the historian Dexippus gathers two thousand Athenians in the hills and falls on them as they leave.',
        source: 'Historia Augusta, Gallienus 13.8; Dexippus, Scythica; Zosimus 1.39.1' },
      { year: 268, lon: 24.7, lat: 41.1, place: 'the Nestus',
        text: 'Marching home through Thrace, they are beaten at the river Nestus, and their leader Naulobatus goes over to Rome.',
        source: 'Syncellus p. 717; Historia Augusta, Gallienus 13.9' },
    ],
  },
  {
    // the great host of the Goths, the Heruli and the Peuci, under Claudius (Zosimus 1.42–45; Historia Augusta,
    // Claudius 6–12); some put the start of it in 268, and the months are not given
    id: 'goths_naissus', people: 'the Goths and their allies', label: 'Goths', power: 'goths', from: 269, to: 269,
    legs: [
      { year: 269, lon: 30.3, lat: 46.2, place: 'the mouth of the Tyras',
        text: 'The Goths, the Heruli and the Peuci gather at the mouth of the Tyras with a host said to fill thousands of ships, and sail south along the coast.',
        source: 'Zosimus 1.42; Historia Augusta, Claudius 6.2–8.1' },
      { year: 269, lon: 22.95, lat: 40.64, place: 'Thessalonica',
        text: 'They force the straits, sail into the Aegean and lay siege to Thessalonica.',
        source: 'Zosimus 1.43' },
      { year: 269, lon: 21.9, lat: 43.32, place: 'Naissus',
        text: 'Marching north when the Roman army comes, they are destroyed at Naissus, and the remnant starves in the mountains of the Haemus.',
        source: 'Zosimus 1.45; Historia Augusta, Claudius 9' },
    ],
  },
  {
    // Ammianus 31.3–13; Rome heard of the Huns' attack when the Tervingi came to the river
    id: 'tervingi', people: 'the Tervingi', label: 'Tervingi', power: 'goths', from: 376, to: 378,
    legs: [
      { year: 376, lon: 29.4, lat: 47.3, place: 'the Dniester', heard: { year: 376, month: 7 },
        text: 'The Huns fall on the Gothic peoples beyond the Danube; the line the Tervingi held on the Dniester is turned, and they flee south.',
        source: 'Ammianus 31.3.4–8' },
      { year: 376, month: 7, lon: 27.27, lat: 44.12, place: 'Durostorum',
        text: 'Crowding the north bank of the Danube, they beg to be taken into the empire, and with the emperor\'s leave they are ferried across.',
        source: 'Ammianus 31.4.1–8' },
      // the winter of 376/7
      { year: 377, month: 0, lon: 27.64, lat: 43.22, place: 'Marcianopolis',
        text: 'Starved and cheated by the officers set over them, they rise at Marcianopolis and destroy the army of the count of Thrace.',
        source: 'Ammianus 31.5.1–9' },
      // 9 August 378, the fifth day before the Ides of August (Ammianus 31.12.10)
      { year: 378, month: 7, lon: 26.56, lat: 41.68, place: 'Adrianople',
        text: 'At Adrianople they destroy the army of the East, and two Roman soldiers in three are left on the field.',
        source: 'Ammianus 31.12.10–31.13.19' },
    ],
  },
  {
    // the Alans, counted among the Sarmatians; the king of the Hyrcanians let them through the gates Alexander shut,
    // whose place is disputed, so the road goes straight to Media (Josephus, Jewish War 7.244–251); Vologaeses asked
    // Vespasian for help against them (Suetonius, Domitian 2.2; Dio 66.15.3)
    id: 'alans', people: 'the Alans', label: 'Alans', power: 'sarmatians', from: 72, to: 72,
    legs: [
      { year: 72, lon: 41.0, lat: 46.5, place: 'the Maeotis',
        text: 'The Alans, horsemen who live about the Tanais and the Maeotis, set out to plunder the lands beyond the Caucasus.',
        source: 'Josephus, Jewish War 7.244–245' },
      { year: 72, lon: 47.2, lat: 37.0, place: 'Media',
        text: 'Let through the gates of the Caucasus by the king of the Hyrcanians, they plunder Media, and its king Pacorus flees into the hills and ransoms his wife and concubines for a hundred talents.',
        source: 'Josephus, Jewish War 7.245–249' },
      { year: 72, lon: 44.6, lat: 39.95, place: 'Armenia',
        text: 'They ride on into Armenia and rout its king Tiridates, who is nearly dragged from the field by a noose.',
        source: 'Josephus, Jewish War 7.249–251' },
    ],
  },
];

export const MIG_BY_ID: Record<string, Wandering> = Object.fromEntries(MIGRATIONES.map((w) => [w.id, w]));
