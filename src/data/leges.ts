// The emperors' laws on religion (R862), for the Princeps who makes them, the senator or bishop who asks for them, and the
// page that lists what is in force. Each has its place in the sources; its year is the year history made it, and the reigning
// emperor makes it then of himself (when: engine/legesSacrae.ts), unless the player is on the throne.
export interface LexSacra {
  id: string; name: string;
  /** what it orders, in one or two sentences */
  what: string;
  /** the law and its source, for the page */
  source: string;
  /** the first year a player on the throne may make it */
  from: number;
  /** history's own: [year, month 0-11, the emperor's key] */
  hist?: [number, number, string];
  /** the line of that month, when an emperor makes it */
  line?: string;
  /** the Christians' standing (0 persecuted … 4 the Church of the Empire) it can stand beside */
  need: [min: number, max: number];
  /** at once, for the man on the throne: treasury in denarii, and points */
  now: { treasury?: number; stability?: number; popularity?: number; favour?: number; pax?: number; senate?: number; legions?: number };
  /** while it stands: how fast the Church grows (×), and what it is worth to the peace of the Empire (points of the stability target) */
  grows?: number; peace?: number;
  /** the month history took it back, where nothing else ends it */
  until?: [number, number];
  /** what falls when this is made */
  ends?: string[];
  /** whose law it is: a Christian could not make the one, nor a man of the old gods be asked for the other */
  side: 'gods' | 'church' | 'all';
}
const L = (x: LexSacra): LexSacra => x;
export const LEGES: LexSacra[] = [
  L({ id: 'libelli', name: 'Certificates of sacrifice', side: 'gods', from: 249, need: [0, 0], hist: [250, 0, 'decius'],
    what: 'Every inhabitant is to sacrifice before a commission of his town and be given a paper to say so.',
    source: 'Decius, AD 250. Some of the papers have been found in Egypt; Cyprian, On the Lapsed',
    now: { pax: 6, stability: -4, favour: -10 }, grows: 0.75, peace: -1, until: [251, 2] }),
  L({ id: 'clergy', name: 'The clergy to die, and the churches\' goods', side: 'gods', from: 249, need: [0, 0], hist: [258, 7, 'valerian'],
    what: 'Bishops, priests and deacons are to be put to death, senators who are Christians lose their rank and property, and what the churches own goes to the treasury.',
    source: 'Valerian, AD 257 and 258. Cyprian, Letter 80',
    now: { treasury: 400_000, pax: 3, stability: -3, favour: -12 }, grows: 0.8, peace: -1 }),
  L({ id: 'books', name: 'The scriptures to be burned', side: 'gods', from: 249, need: [0, 0], hist: [303, 2, 'diocletian'],
    what: 'Churches are to be pulled down to the ground, their books given up and burned, and no Christian may bring a case in any court.',
    source: 'Diocletian, 24 February 303. Eusebius, Church History 8.2; Lactantius, On the Deaths of the Persecutors 13',
    now: { pax: 3, stability: -5, favour: -15 }, grows: 0.8, peace: -2 }),
  L({ id: 'restore', name: 'The churches to have their houses back', side: 'all', from: 249, need: [2, 4], hist: [260, 9, 'gallienus'],
    line: 'The emperor has written to the bishops themselves, which no emperor has done before. They are to have their meeting houses and their graveyards again, and nobody is to trouble them.',
    what: 'Meeting houses, graveyards and land that were seized go back to the bishops, and the treasury pays whoever bought them.',
    source: 'Gallienus, AD 260: Eusebius, Church History 7.13. Constantine and Licinius, AD 313: Lactantius 48',
    now: { treasury: -300_000, stability: 2, favour: 14, senate: -2 }, grows: 1.08, ends: ['libelli', 'clergy', 'books'] }),
  L({ id: 'exempt', name: 'The clergy free of the city\'s burdens', side: 'church', from: 249, need: [3, 4], hist: [319, 9, 'constantine'],
    line: 'Clergymen are to be free of every public service, by the emperor\'s law: no council, no tax-collecting, no mending of roads. The town councils have noticed how many of their richest men feel a call to be ordained.',
    what: 'A cleric cannot be made to sit on his town\'s council, collect its taxes or pay for its roads.',
    source: 'Constantine, AD 319. Codex Theodosianus 16.2.2',
    now: { favour: 10, treasury: -150_000, stability: -1, senate: -2 }, grows: 1.08 }),
  L({ id: 'court', name: 'The bishops\' courts', side: 'church', from: 249, need: [3, 4], hist: [318, 5, 'constantine'],
    line: 'By the emperor\'s law either party to a suit may take it before the bishop, and what the bishop decides is to stand.',
    what: 'A man may take his suit to the bishop in place of the judge, and there is no appeal.',
    source: 'Constantine, AD 318. Codex Theodosianus 1.27.1; Sirmondian Constitution 1',
    now: { favour: 8, popularity: 3, senate: -3 }, peace: 0.5 }),
  L({ id: 'cross', name: 'No man to be crucified, or branded on the face', side: 'all', from: 100, need: [2, 4], hist: [316, 2, 'constantine'],
    line: 'Criminals are no longer to be branded on the face, the emperor writes, because the face is made in the likeness of heaven. They may be branded on the hands and the calves.',
    what: 'The cross goes out of use as a punishment, and a convict is marked on the hand or the calf, not on the face.',
    source: 'Constantine, AD 316: Codex Theodosianus 9.40.2; the cross: Aurelius Victor 41.4, Sozomen 1.8',
    now: { favour: 8, popularity: 2 } }),
  L({ id: 'foundlings', name: 'Bread for the children of the poor', side: 'all', from: 100, need: [1, 4], hist: [322, 6, 'constantine'],
    line: 'If a father says that he is too poor to bring up a child, the treasury is to give him food and clothing for it at once, so that he does not sell it, or put it out of doors.',
    what: 'A parent too poor to rear a child has food and clothing for it from the treasury without delay.',
    source: 'Constantine, about AD 315 and in 322. Codex Theodosianus 11.27.1 and 2',
    now: { treasury: -250_000, popularity: 6, favour: 6 }, peace: 1 }),
  L({ id: 'soothsayers', name: 'No soothsayer in a private house', side: 'church', from: 249, need: [2, 4], hist: [319, 1, 'constantine'],
    line: 'No soothsayer may cross the threshold of a private house, by a new law, not even if he is an old friend. He will be burned if he does. Whoever wants one may go and find him at the public altars.',
    what: 'A haruspex who enters a private house is to be burned, and the man who asked him in loses his property. At the public altars they may go on.',
    source: 'Constantine, AD 319. Codex Theodosianus 9.16.1 and 2',
    now: { favour: 4, pax: -3, senate: -3 } }),
  L({ id: 'sunday', name: 'The day of the Sun to be a day of rest', side: 'all', from: 218, need: [2, 4], hist: [321, 2, 'constantine'],
    line: 'On the venerable day of the Sun the courts and the workshops are to be shut. Farmers may go on working, since the weather does not keep it.',
    what: 'Judges, townspeople and craftsmen rest on the day of the Sun. The countryside may work.',
    source: 'Constantine, 3 March 321. Codex Justinianus 3.12.2',
    now: { popularity: 4, favour: 6, treasury: -50_000 }, peace: 0.5 }),
  L({ id: 'altar_free', name: 'Slaves freed in church, and gifts to the churches', side: 'church', from: 249, need: [3, 4], hist: [321, 6, 'constantine'],
    line: 'Anyone may leave what he likes to the Church when he dies, the emperor has ruled. A dying man\'s wish is to be free. There are already some nephews who object.',
    what: 'A slave set free before the bishop is a citizen, and a man may leave the Church whatever he likes in his will.',
    source: 'Constantine, AD 321. Codex Theodosianus 4.7.1 and 16.2.4',
    now: { favour: 10, popularity: 2, senate: -2 }, grows: 1.05 }),
  L({ id: 'arena', name: 'No more gladiators', side: 'church', from: 249, need: [3, 4], hist: [325, 9, 'constantine'],
    line: 'Bloody shows do not please the emperor in a time of peace, he writes from Berytus. Men who would have been sentenced to fight are to go to the mines. Rome reads the law, and goes to the gladiators.',
    what: 'Nobody may be condemned to the arena, and there are to be no gladiators.',
    source: 'Constantine, AD 325: Codex Theodosianus 15.12.1. They fought on in Rome until about 404',
    now: { popularity: -8, favour: 10 }, peace: -0.5 }),
  L({ id: 'shut', name: 'The temples to be shut', side: 'church', from: 313, need: [3, 4], hist: [356, 11, 'constantius_ii'],
    line: 'The temples are to be shut everywhere, says the emperor\'s law, and anybody who sacrifices is to be struck down by the avenging sword. In Rome no one has yet found the man whose business it is to strike.',
    what: 'The doors of the temples are to be closed in every town, and sacrifice is death.',
    source: 'Constantius II, AD 356. Codex Theodosianus 16.10.4',
    now: { favour: 12, pax: -12, stability: -5, senate: -8, legions: -3 }, grows: 1.15, peace: -2, ends: ['open', 'priests'] }),
  L({ id: 'open', name: 'The temples to be opened again', side: 'gods', from: 313, need: [1, 3], hist: [361, 11, 'julian'],
    what: 'The temples open and have their land back, and whoever took a column out of one is to return it.',
    source: 'Julian, AD 361 to 362. Ammianus 22.5; Codex Theodosianus 10.3.1',
    now: { treasury: -200_000, pax: 12, favour: -14, senate: 6, stability: -2 }, grows: 0.75, peace: -1, ends: ['shut'], until: [391, 1] }),
  L({ id: 'teachers', name: 'No Christian to teach Homer', side: 'gods', from: 313, need: [1, 3], hist: [362, 5, 'julian'],
    line: 'A man who does not believe in the gods of Homer is not to be paid for teaching Homer, writes the emperor Julian: let him go to the churches of the Galileans and explain Matthew. The orator Victorinus has given up his chair in Rome.',
    what: 'No Christian may teach the old poets while he holds that their gods are false.',
    source: 'Julian, AD 362. Codex Theodosianus 13.3.5; Julian, Letter 36. "It should be buried in everlasting silence," says Ammianus, who was a pagan (22.10.7)',
    now: { favour: -12, pax: 3, senate: 1 }, grows: 0.9, peace: -0.5, until: [364, 0] }),
  L({ id: 'priests', name: 'The gods\' own guest-houses', side: 'gods', from: 313, need: [1, 3], hist: [362, 8, 'julian'],
    line: 'The emperor has written to the high priest of Galatia. The Galileans feed not only their own poor but ours as well, he says, and it is a disgrace. There is to be a guest-house of the gods in every city, with corn and wine from the treasury.',
    what: 'Each city is to have a house where priests of the gods feed strangers and the poor, with corn from the treasury.',
    source: 'Julian, AD 362. Letter 22, to Arsacius',
    now: { treasury: -250_000, popularity: 5, pax: 4 }, grows: 0.85, peace: 0.5, until: [363, 6] }),
  L({ id: 'easter', name: 'The prisons to be opened at Easter', side: 'church', from: 313, need: [3, 4], hist: [367, 4, 'valentinian'],
    line: 'For joy at Easter the prisons have been opened, by order of the emperors, for all but poisoners, coiners, murderers and a few more. It is hoped that it will be so every year.',
    what: 'Every Easter the prisons are opened, for all but the worst.',
    source: 'Valentinian, Valens and Gratian, AD 367. Codex Theodosianus 9.38.3; made a yearly rule in 385 (9.38.8)',
    now: { popularity: 4, favour: 6 } }),
  L({ id: 'heretics', name: 'Privileges for the Catholic church alone', side: 'church', from: 313, need: [3, 4], hist: [326, 8, 'constantine'],
    line: 'What the emperor has given to the churches he has given to the Catholic faith, he now says. Those who hold with other teachers are to have none of it, and are to do their share of the roads.',
    what: 'What the law gives the clergy it gives to those who keep the Catholic faith, and to no sect.',
    source: 'Constantine, AD 326. Codex Theodosianus 16.5.1',
    now: { favour: 6, stability: -2 }, grows: 1.03, peace: -0.5 }),
];
export const lexById = (id: string): LexSacra | undefined => LEGES.find((l) => l.id === id);
