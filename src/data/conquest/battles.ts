// The great battles of Conquest (R738): one battle by itself, at once, with no map round it. Each is set out as it stood on the
// day: the ground, the bodies from left to right as their own side saw them, the men who led them, and what it cost. The one
// thing that made each battle what it was is a rule of its own in engine/conquest/pugnae.ts, under the battle's name and side.
// `edge`, `odds` and `wear` are measured (tests/r738.test.ts), not guessed. Numbers in the tellings are those that have come
// down to us, with "about" where they differ, and none where there are none.
import type { Land, Style } from '../../engine/acies';
import type { Way as SeaWay } from '../../engine/navalia';
import type { Way as WallWay } from '../../engine/obsidio';
import type { FoeLook } from '../../engine/stage';
import type { Folk } from '../../engine/stageField';
import type { Field } from './shape';

export type BattleId = 'mylae' | 'lilybaeum' | 'cannae' | 'syracusae' | 'metaurus' | 'zama' | 'cynoscephalae' | 'aquae' | 'carrhae' | 'alesia' | 'pharsalus' | 'actium' | 'teutoburg' | 'cremona' | 'immae' | 'milvius' | LifeDay;
/** Days that a life stands in and Conquest does not offer (R843, engine/locus.ts). */
export type LifeDay = 'bedriacum';
/** One body of the line: its short name on the field, its long one in what is said, what it is worth, who leads it. */
export interface Line { tag: string; long: string; q: number; horse?: true; who?: string }
export interface Host {
  name: string; /** the man whose place the player takes */ chief: string; /** what he brought */ men: string;
  colour: string; dark: string; look: FoeLook; folk?: Folk; style: Style; wall?: WallWay; sea?: SeaWay;
  /** five bodies on a field, from his own left; three places on a wall, five squadrons at sea: the names only */
  line: Line[];
  /** the ground and the men, as they are seen from this side that morning: true, and no advice */ say: string; /** what the man who led it did on the day (R743): it is behind a press */ did: string;
  /** men (or ships) that the day cost him, and the line about it */ lost?: number; /** what he had, where he won then: a beaten army loses as beaten armies do */ army?: number; cost: string;
  voice?: number;
}
export interface Battle {
  id: BattleId; name: string; year: number; /** where the year alone does not say it */ when?: string; place: string; kind: 'field' | 'siege' | 'sea';
  ground: Field; /** the ground under each lane, as the first side sees it */ lands?: Land[]; dry?: true | 'vines'; winter?: true; age: 'manipular' | 'cohort' | 'late';
  winner: 0 | 1; hosts: [Host, Host]; unit: 'men' | 'ships'; /** the war of Conquest that it belongs to */ war?: string; first?: true;
  /** what came of it, in one sober line */ then: string; /** who tells of it, and where: under the page after the battle */ from: string;
  /** measured: what the other side's men are worth against a sound general, the staff's odds, and what the day costs him as a rule */
  edge: [number, number]; odds: [number, number]; wear: [number, number];
}

const b = (tag: string, long: string, q = 1, who?: string): Line => ({ tag, long, q, ...(who ? { who } : {}) });
const h = (tag: string, long: string, q = 1, who?: string): Line => ({ ...b(tag, long, q, who), horse: true });
const RED = { colour: '#a3301f', dark: '#c4442f' }, PURPLE = { colour: '#5c3f86', dark: '#9d7fd0' }, GREEN = { colour: '#33643c', dark: '#6fa860' }, BLUE = { colour: '#27466f', dark: '#8eabd6' }, OCHRE = { colour: '#6d5614', dark: '#c9a052' };
const romans = { ...RED, look: 'romans' as const, style: 'romans' as const, name: 'Rome' }, punic = { ...PURPLE, look: 'punic' as const, style: 'punic' as const, name: 'Carthage' };
const WINGS: [Line, Line] = [h('Left horse', 'the horse on the left'), h('Right horse', 'the horse on the right')];

export const BATTLES: Battle[] = [
  {
    id: 'mylae', name: 'Mylae', year: -260, place: 'off the north coast of Sicily', kind: 'sea', ground: 'plain', age: 'manipular', winner: 0, unit: 'ships', from: 'Polybius, book 1',
    hosts: [
      { ...romans, chief: 'Gaius Duilius', men: 'about 100 ships', sea: 'romans', line: [], say: 'Your rowers are bad, but every bow has a spiked bridge.', did: 'Duilius let them close, dropped the bridges, and boarded.', cost: 'What it cost Duilius is not known.' },
      { ...punic, chief: 'Hannibal Gisco', men: '130 ships', sea: 'rowers', line: [], say: 'Your ships and crews are better. Their bows carry something odd.', did: 'Gisco rowed straight at them, and lost his flagship first.', lost: 50, cost: 'Carthage lost about 50 ships.' },
    ],
    then: 'It was the first victory of Rome at sea.', edge: [1.055, 0.974], odds: [0.62, 0.34], wear: [0.46, 0.69] },
  {
    id: 'lilybaeum', name: 'Lilybaeum', year: -250, place: 'the western end of Sicily', kind: 'siege', ground: 'plain', age: 'manipular', winner: 1, unit: 'men', from: 'Polybius, book 1',
    hosts: [
      { ...romans, chief: 'Atilius Regulus', men: 'two consuls and four legions', wall: 'romans', line: [], say: 'Your rams, towers and roofs are timber, on a windy coast.', did: 'The gale caught Regulus off his guard, and everything burnt.', cost: 'What it cost Rome is not known.' },
      { ...punic, chief: 'Himilco', men: 'about 10,000 hired men', wall: 'bold', line: [], say: 'You have a good wall, hired men, and sudden winds.', did: 'Himilco waited for a gale, then burnt every engine.', cost: 'What it cost Himilco is not known.' },
    ],
    then: 'A gale burnt every engine. The town held for nine years, until the peace.', edge: [1.06, 1.20], odds: [0.34, 0.62], wear: [0.41, 0.57] },
  {
    id: 'cannae', name: 'Cannae', year: -216, place: 'by the Aufidus, in Apulia', kind: 'field', ground: 'plain', age: 'manipular', winner: 1, unit: 'men', war: 'hannibal', first: true, dry: 'vines', from: 'Polybius, book 3; Livy, book 22',
    hosts: [
      { ...romans, chief: 'Terentius Varro', men: 'about 86,000 men', line: [h('Allied horse', 'the allied horse', 0.95, 'Varro'), b('Left', 'the left', 1.08), b('Middle', 'the middle', 1.3, 'Servilius'), b('Right', 'the right', 1.08), h('Roman horse', 'the Roman horse', 0.78, 'Paullus')], say: 'You have far more foot, weaker horse, and a narrow plain.', did: 'Varro pressed the middle until he was closed in.', lost: 48_000, cost: 'Rome lost about 48,000 men.' },
      { ...punic, chief: 'Hannibal', men: 'about 50,000 men', line: [h('Spanish horse', 'the Spanish horse', 1.3, 'Hasdrubal'), b('Libyans', 'the Libyans on the left', 1.12), b('Gauls', 'the Gauls in the middle', 0.82, 'Hannibal'), b('Libyans', 'the Libyans on the right', 1.12), h('Numidians', 'the Numidian horse', 1.1, 'Hanno')], say: 'Your foot is fewer, your horse better, the Gauls in the middle.', did: 'Hannibal let the Gauls give way, and wheeled the Libyans in.', lost: 6000, army: 50_000, cost: 'Hannibal lost about 6,000 men.', voice: 15 },
    ],
    then: 'Rome raised new legions, and did not ask for peace.', edge: [1.03, 1.075], odds: [0.34, 0.62], wear: [0.53, 0.27] },
  {
    id: 'syracusae', name: 'Syracuse', year: -213, when: '213 to 212 BC', place: 'on the east coast of Sicily', kind: 'siege', ground: 'hills', age: 'manipular', winner: 0, unit: 'men', war: 'hannibal', from: 'Polybius, book 8; Livy, books 24 and 25; Plutarch, Marcellus',
    hosts: [
      { ...romans, chief: 'Claudius Marcellus', men: 'legions and sixty great ships', wall: 'romans', line: [], say: 'Their walls are strong, their engines aimed. A feast is coming.', did: 'Marcellus waited two years, and climbed in on a feast night.', cost: 'What it cost Marcellus is not known.' },
      { name: 'Syracuse', ...BLUE, look: 'pikes', style: 'pikes', chief: 'Epicydes', men: 'the town, and the engines of Archimedes', wall: 'cunning', line: [], say: 'Your engines throw where you like. A feast is coming.', did: 'Archimedes broke every assault. Then the town kept its feast.', cost: 'What it cost the town is not known.' },
    ],
    then: 'The town fell after two years. Archimedes was killed in it, against orders.', edge: [1.61, 1.27], odds: [0.62, 0.34], wear: [0.40, 0.64] },
  {
    id: 'metaurus', name: 'The Metaurus', year: -207, place: 'in Umbria, near the Adriatic', kind: 'field', ground: 'hills', lands: ['open', 'open', 'open', 'open', 'open'], age: 'manipular', winner: 0, unit: 'men', war: 'hannibal', from: 'Livy, book 27; Polybius, book 11',
    hosts: [
      { ...romans, chief: 'Claudius Nero', men: 'about 40,000 men', line: [h('Horse', 'the horse', 1), b('Left', 'the left', 1, 'Livius'), b('Middle', 'the middle', 1, 'Porcius'), b('Right', 'the right', 1), b('Nero', 'Nero\'s wing', 1.2, 'Claudius Nero')], say: 'Between you and the Gauls lies a ravine nobody can cross.', did: 'Nero left his place, marched round, and struck their flank.', lost: 2000, army: 40_000, cost: 'Rome lost about 2,000 men.' },
      { ...punic, chief: 'Hasdrubal Barca', men: 'about 30,000 men and ten elephants', line: [b('Gauls', 'the Gauls on the hill', 1), b('Ligurians', 'the Ligurians on the left', 0.98), b('Ligurians', 'the Ligurians in the middle', 1), b('Spaniards', 'the Spaniards', 1.25, 'Hasdrubal'), h('Horse', 'the horse', 0.95)], say: 'Your Gauls sleep on a hill, your Spaniards at the other end.', did: 'Hasdrubal attacked with his right. Nero came from behind.', lost: 10_000, cost: 'Carthage lost about 10,000 men.' },
    ],
    then: 'Hasdrubal rode into the enemy and was killed. Hannibal waited for him in vain.', edge: [1.0804, 1.3233], odds: [0.62, 0.34], wear: [0.36, 0.52] },
  {
    id: 'zama', name: 'Zama', year: -202, place: 'five days inland from Carthage', kind: 'field', ground: 'plain', age: 'manipular', winner: 0, unit: 'men', war: 'hannibal', dry: true, from: 'Polybius, book 15; Livy, book 30',
    hosts: [
      { ...romans, chief: 'Scipio', men: 'about 35,000 men', line: [h('Italian horse', 'the Italian horse', 1.15, 'Laelius'), b('Left', 'the left'), b('Middle', 'the middle', 1, 'Scipio'), b('Right', 'the right'), h('Numidians', 'the Numidian horse', 1.2, 'Masinissa')], say: 'Eighty elephants face you, and your horse is the better.', did: 'Scipio left lanes in his line, and the elephants ran through.', lost: 1500, army: 35_000, cost: 'Scipio lost about 1,500 men.', voice: 14 },
      { ...punic, chief: 'Hannibal', men: 'about 40,000 men and 80 elephants', style: 'romans', line: [h('Numidians', 'the Numidian horse', 0.86, 'Tychaeus'), b('Left', 'the left', 1), b('Middle', 'the middle', 1.05, 'Hannibal'), b('Right', 'the right', 1), h('Punic horse', 'the Punic horse', 0.84)], say: 'Your eighty elephants are half trained, your horse poor at both ends.', did: 'Hannibal sent the elephants first, and kept his veterans back.', lost: 20_000, cost: 'Carthage lost about 20,000 men.', voice: 15 },
    ],
    then: 'Carthage gave up its fleet and elephants, and paid for fifty years.', edge: [1.0586, 1.1175], odds: [0.64, 0.34], wear: [0.28, 0.50] },
  {
    id: 'cynoscephalae', name: 'Cynoscephalae', year: -197, place: 'on a ridge in Thessaly', kind: 'field', ground: 'hills', lands: ['open', 'open', 'crag', 'crag', 'open'], age: 'manipular', winner: 0, unit: 'men', from: 'Polybius, book 18; Livy, book 33',
    hosts: [
      { ...romans, chief: 'Quinctius Flamininus', men: 'about 26,000 men', line: [h('Aetolian horse', 'the Aetolian horse', 1.08), b('Left', 'the left', 1), b('Middle', 'the middle', 1), b('Right', 'the right', 1.05), h('Right horse', 'the horse on the right', 1)], say: 'A rough ridge, and his left is still climbing it.', did: 'A tribune took twenty maniples into the backs of the pikes.', lost: 700, army: 26_000, cost: 'Rome lost about 700 men.' },
      { name: 'Macedon', ...OCHRE, look: 'pikes', style: 'pikes', chief: 'Philip the Fifth', men: 'about 25,000 men', line: [h('Left horse', 'the horse on the left', 0.95), b('Left pikes', 'the pikes on the left', 0.95, 'Nicanor'), b('Middle pikes', 'the pikes in the middle', 1), b('Right pikes', 'the pikes on the right', 1.36, 'Philip'), h('Right horse', 'the horse on the right', 1)], say: 'Your right has formed. Your left is still climbing.', did: 'Philip charged with the right before the left had formed.', lost: 8000, cost: 'Philip lost about 8,000 men.' },
    ],
    then: 'Philip gave up Greece. Nobody wrote down which tribune had won it.', edge: [1.1206, 1.125], odds: [0.62, 0.34], wear: [0.31, 0.54] },
  {
    id: 'aquae', name: 'Aquae Sextiae', year: -102, place: 'in the south of Gaul', kind: 'field', ground: 'hills', lands: ['open', 'rise', 'rise', 'rise', 'open'], age: 'cohort', winner: 0, unit: 'men', from: 'Plutarch, Marius',
    hosts: [
      { ...romans, chief: 'Gaius Marius', men: 'about 35,000 men', line: [WINGS[0], b('Left', 'the left'), b('Middle', 'the middle', 1, 'Marius'), b('Right', 'the right'), WINGS[1]], say: 'You have the slope, and 3,000 men in a wood.', did: 'Marius held the slope, and Marcellus came out behind them.', cost: 'What it cost Marius is not known.', voice: 14 },
      { name: 'The Teutones', ...GREEN, look: 'tribes', folk: 'germans', style: 'host', chief: 'Teutobod', men: 'a whole people on the march', line: [WINGS[0], b('Left', 'the left', 1.05), b('Middle', 'the middle', 1.1, 'Teutobod'), b('Right', 'the right', 1.05), WINGS[1]], say: 'They have the slope. Nobody has searched the wood.', did: 'Teutobod ran uphill, was held, and was struck from behind.', lost: 100_000, cost: 'About 100,000 Teutones were killed or taken.' },
    ],
    then: 'Teutobod was taken alive. The Cimbri were still to come.', edge: [1.055, 1.127], odds: [0.62, 0.34], wear: [0.28, 0.50] },
  {
    id: 'carrhae', name: 'Carrhae', year: -53, place: 'in the plain of Mesopotamia', kind: 'field', ground: 'plain', lands: ['open', 'open', 'open', 'open', 'open'], age: 'cohort', winner: 1, unit: 'men', dry: true, from: 'Plutarch, Crassus; Cassius Dio, book 40',
    hosts: [
      { ...romans, chief: 'Licinius Crassus', men: 'about 40,000 men', line: [h('Gallic horse', 'Publius and the Gauls', 1.1, 'Publius'), b('Left', 'the left'), b('Middle', 'the middle', 1, 'Crassus'), b('Right', 'the right', 1, 'Cassius'), h('Right horse', 'the horse on the right', 0.9)], say: 'You stand on an open plain, without water, riders all round.', did: 'Crassus stood in a square, and sent Publius out to his death.', lost: 20_000, cost: 'Rome lost 20,000 dead and 10,000 taken.', voice: 7 },
      { name: 'Parthia', ...PURPLE, look: 'riders', folk: 'parthians', style: 'riders', chief: 'Surena', men: 'about 10,000 riders', line: [h('Archers', 'the archers on the left', 0.9), h('Archers', 'the archers left of you', 0.9), h('Lancers', 'the mailed lancers', 1.35, 'Surena'), h('Archers', 'the archers right of you', 0.9), h('Archers', 'the archers on the right', 0.9)], say: 'All of yours ride. A thousand camels carry the arrows.', did: 'Surena shot all day, and drew Publius away from the rest.', cost: 'What it cost Surena is not known.', voice: 14 },
    ],
    then: 'Crassus was killed at a parley. The eagles stayed in Parthia for thirty-three years.', edge: [0.8987, 1.0488], odds: [0.32, 0.64], wear: [0.48, 0.29] },
  {
    id: 'alesia', name: 'Alesia', year: -52, place: 'on a hill in Gaul', kind: 'siege', ground: 'plain', age: 'cohort', winner: 0, unit: 'men', war: 'gaul', from: 'Caesar himself, The Gallic War, book 7',
    hosts: [
      { ...romans, chief: 'Julius Caesar', men: 'ten legions between two walls', wall: 'romans', line: [b('The plain', 'the plain'), b('Under the hill', 'the camp under the hill'), b('The heights', 'the heights')], say: 'You have two walls against two armies, with horse between them.', did: 'Caesar sent his horse out behind the men who stormed.', cost: 'What it cost Caesar is not known.', voice: 16 },
      { name: 'The Gauls', ...GREEN, look: 'tribes', folk: 'gauls', style: 'host', chief: 'Vercassivellaunus', men: 'the host outside, and 80,000 in the town', wall: 'host', line: [b('The plain', 'the plain'), b('Under the hill', 'the camp under the hill'), b('The heights', 'the heights')], say: 'You are outside their wall. The town is inside it.', did: 'The Gauls stormed the camp under the hill, and nearly had it.', cost: 'What it cost the Gauls is not known.' },
    ],
    then: 'Vercingetorix laid down his arms at Caesar\'s feet.', edge: [1.26, 1.224], odds: [0.62, 0.34], wear: [0.67, 0.69] },
  {
    id: 'pharsalus', name: 'Pharsalus', year: -48, place: 'by the Enipeus, in Thessaly', kind: 'field', ground: 'plain', lands: ['open', 'open', 'open', 'open', 'open'], age: 'cohort', winner: 0, unit: 'men', war: 'pharsalus', from: 'Caesar himself, The Civil War, book 3; Plutarch, Pompey',
    hosts: [
      { ...romans, name: 'Caesar', chief: 'Julius Caesar', men: '22,000 foot and 1,000 horse', line: [b('River', 'the men by the river', 1.12), b('Left', 'the left', 1.14, 'Antony'), b('Middle', 'the middle', 1.14, 'Domitius'), b('Right', 'the right', 1.18, 'Sulla'), h('Horse', 'the horse', 0.8)], say: 'You have half his men, little horse, and six hidden cohorts.', did: 'Caesar kept the six cohorts hidden until the horse rode round.', lost: 230, army: 23_000, cost: 'Caesar lost 230 men, by his own count.', voice: 16 },
      { name: 'Pompey', ...BLUE, look: 'romans', style: 'romans', chief: 'Pompey the Great', men: '45,000 foot and 7,000 horse', line: [h('Horse', 'the horse', 1.75, 'Labienus'), b('Left', 'the left', 1.04), b('Middle', 'the middle', 1, 'Scipio'), b('Right', 'the right', 0.98), b('River', 'the men by the river', 0.95)], say: 'You have seven times his horse. Something stands behind his.', did: 'Labienus rode round, met the hidden line, and fled.', lost: 15_000, cost: 'Pompey lost about 15,000 men.', voice: 11 },
    ],
    then: 'Pompey fled to Egypt, and was killed as he stepped ashore.', edge: [0.9704, 1.0586], odds: [0.62, 0.34], wear: [0.26, 0.51] },
  {
    id: 'actium', name: 'Actium', year: -31, place: 'off the west coast of Greece', kind: 'sea', ground: 'plain', age: 'cohort', winner: 0, unit: 'men', from: 'Plutarch, Antony; Cassius Dio, book 50',
    hosts: [
      { ...romans, name: 'Octavian', chief: 'Agrippa', men: 'about 400 light ships', sea: 'raiders', line: [], say: 'Your ships are light, his tall. At noon the wind rises.', did: 'Agrippa drew his line out wide, and gaps opened in theirs.', cost: 'What it cost Octavian is not known.', voice: 14 },
      { name: 'Antony', ...PURPLE, look: 'romans', style: 'romans', chief: 'Mark Antony', men: 'about 230 tall ships, 60 of them Cleopatra\'s', sea: 'tall', line: [], say: 'Your ships are tall, your crews sick. At noon it blows south.', did: 'Cleopatra sailed through a gap at noon, and Antony followed.', lost: 5000, cost: 'Antony lost about 5,000 men.', voice: 12 },
    ],
    then: 'Cleopatra got away with sixty ships, and Antony after her.', edge: [1.488, 0.912], odds: [0.62, 0.34], wear: [0.52, 0.69] },
  {
    id: 'teutoburg', name: 'The Teutoburg Forest', year: 9, place: 'between the Ems and the Weser', kind: 'field', ground: 'forest', lands: ['wood', 'wood', 'wood', 'wood', 'wood'], age: 'cohort', winner: 1, unit: 'men', from: 'Cassius Dio, book 56; Velleius, who served in Germany',
    hosts: [
      { ...romans, chief: 'Quinctilius Varus', men: 'three legions, strung out on the march', line: [h('Horse', 'the horse', 0.8, 'Vala'), b('XVII', 'the Seventeenth'), b('XVIII', 'the Eighteenth', 1, 'Varus'), b('XIX', 'the Nineteenth'), b('Rear', 'the rear', 0.9)], say: 'You march a wet road through a wood, without room to form.', did: 'Varus marched on for three days, and never got out.', lost: 15_000, cost: 'Varus lost about 15,000 men, and three eagles.', voice: 7 },
      { name: 'The Germans', ...GREEN, look: 'tribes', folk: 'germans', style: 'hillmen', chief: 'Arminius', men: 'four peoples in the trees', line: [b('Bructeri', 'the Bructeri'), b('Marsi', 'the Marsi'), b('Cherusci', 'the Cherusci', 1.1, 'Arminius'), b('Cherusci', 'the men of Segimer', 1, 'Segimer'), b('Chatti', 'the Chatti')], say: 'They are strung out on a road that you chose.', did: 'Arminius struck from the trees, and never let them form.', cost: 'What it cost Arminius is not known.', voice: 14 },
    ],
    then: 'Varus fell on his sword. Those three legion numbers were never used again.', edge: [0.9322, 2.5486], odds: [0.32, 0.64], wear: [0.47, 0.25] },
  {
    id: 'cremona', name: 'Cremona by night', year: 69, place: 'on the road from Bedriacum', kind: 'field', ground: 'plain', lands: ['open', 'open', 'open', 'open', 'open'], age: 'cohort', winner: 0, unit: 'men', from: 'Tacitus, Histories, book 3',
    hosts: [
      { ...romans, name: 'Vespasian', chief: 'Antonius Primus', men: 'five legions', line: [WINGS[0], b('VII', 'the Seventh'), b('XIII', 'the Thirteenth on the road', 1.02, 'Antonius'), b('VIII', 'the Eighth'), WINGS[1]], say: 'It is dark. The moon will rise behind you.', did: 'Antonius held until moonrise. Two men cut the engine\'s ropes.', lost: 4500, army: 25_000, cost: 'Antonius lost about 4,500 men.', voice: 14 },
      { name: 'Vitellius', ...BLUE, look: 'romans', style: 'romans', chief: 'nobody in command', men: 'eight legions or parts of them', line: [WINGS[0], b('XVI', 'the Sixteenth', 1.03), b('XV', 'the Fifteenth', 1.05), b('IV', 'the Fourth', 1.03), WINGS[1]], say: 'It is dark. The moon will rise in your eyes.', did: 'They came tired from the road, and fought without a commander.', lost: 30_000, cost: 'Vitellius lost about 30,000 men.', voice: 0 },
    ],
    then: 'Cremona burnt for four days. Vespasian was emperor before the year was out.', edge: [0.9802, 0.8626], odds: [0.62, 0.34], wear: [0.29, 0.43] },
  {
    id: 'immae', name: 'Immae', year: 272, place: 'on the road to Antioch', kind: 'field', ground: 'plain', lands: ['open', 'open', 'open', 'open', 'open'], age: 'late', winner: 0, unit: 'men', war: 'aurelian', dry: true, from: 'Zosimus, book 1, two centuries later',
    hosts: [
      { ...romans, name: 'Aurelian', chief: 'Aurelian', men: 'the army of the Danube', line: [h('Dalmatians', 'the Dalmatian horse', 0.92), b('Left', 'the left', 1.03), b('Middle', 'the middle', 1.05, 'Aurelian'), b('Right', 'the right', 1.03), h('Moors', 'the Moorish horse', 0.92)], say: 'Their horse wears mail, and the day is hot.', did: 'Aurelian\'s horse ran before theirs until the mail wore it out.', cost: 'What it cost Aurelian is not known.', voice: 14 },
      { name: 'Palmyra', ...PURPLE, look: 'mailed', style: 'mailed', chief: 'Zabdas', men: 'the army of Queen Zenobia', line: [h('Mailed horse', 'the mailed horse on the left', 1.5), b('Archers', 'the archers on the left', 0.96), b('Foot', 'the foot', 0.96, 'Zabdas'), b('Archers', 'the archers on the right', 0.96), h('Mailed horse', 'the mailed horse on the right', 1.5)], say: 'Your horse wears mail, and the day is hot.', did: 'Zabdas chased them for miles, until his horses failed.', cost: 'What it cost Zabdas is not known.' },
    ],
    then: 'Zabdas told Antioch that he had won, and left by night.', edge: [0.830, 1.245], odds: [0.62, 0.34], wear: [0.23, 0.47] },
  {
    id: 'milvius', name: 'The Milvian Bridge', year: 312, place: 'on the Tiber, north of Rome', kind: 'field', ground: 'plain', lands: ['open', 'open', 'open', 'open', 'open'], age: 'late', winner: 0, unit: 'men', from: 'Lactantius, On the Deaths of the Persecutors; Zosimus, book 2',
    hosts: [
      { ...romans, name: 'Constantine', chief: 'Constantine', men: 'under 40,000 men', line: [h('Left horse', 'the horse on the left', 1.08), b('Left', 'the left', 1.03), b('Middle', 'the middle', 1.03), b('Right', 'the right', 1.03), h('Right horse', 'the horse on the right', 1.12, 'Constantine')], say: 'The river runs close behind their line.', did: 'Constantine led his own horse at theirs, and broke it.', cost: 'What it cost Constantine is not known.', voice: 15 },
      { name: 'Maxentius', ...BLUE, look: 'romans', style: 'romans', chief: 'Maxentius', men: 'many more than that', line: [h('Left horse', 'the horse on the left', 0.96), b('Left', 'the left', 0.98), b('Praetorians', 'the Praetorians', 1.25), b('Right', 'the right', 0.98), h('Right horse', 'the horse on the right', 0.96, 'Maxentius')], say: 'The river runs close behind you, with one bridge of boats.', did: 'Maxentius fought with the river at his back, and drowned in it.', cost: 'What it cost Maxentius is not known.' },
    ],
    then: 'Maxentius was drowned with his men, by the bridge of boats.', edge: [1.019, 0.964], odds: [0.62, 0.34], wear: [0.28, 0.49] },
];
/** The days of a life: set out like the others, and not on Conquest's page. The edge is set for an officer with one body, whose day is settled. */
export const LIFE_DAYS: Battle[] = [
  {
    id: 'bedriacum', name: 'Bedriacum', year: 69, when: 'April AD 69', place: 'on the Postumian Way, by the Po', kind: 'field', ground: 'plain', lands: ['open', 'open', 'open', 'wood', 'wood'], age: 'cohort', winner: 1, unit: 'men', from: 'Tacitus, Histories, book 2',
    hosts: [
      { ...romans, name: 'Otho', chief: 'Salvius Titianus', men: 'the Guard, and the legions he could reach', line: [b('Gladiators', 'the gladiators by the Po', 0.86), b('First', 'the First, out of the fleet', 1.06), b('Guard', 'the Guard on the road', 1, 'Titianus'), b('Thirteenth', 'the Thirteenth in the vines', 0.95), b('Fourteenth', 'what has come of the Fourteenth', 0.92)], say: 'They have marched sixteen miles, and the carts are among them.', did: 'Otho\'s men fought as they stood, and broke in the afternoon.', cost: 'What it cost Otho is not known.', voice: 8 },
      { ...romans, name: 'Vitellius', ...BLUE, chief: 'Caecina and Valens', men: 'the legions of the Rhine', line: [b('Rhine men', 'men of the Rhine', 1.05), b('Fifth', 'the Fifth', 1.1), b('First Italian', 'the First Italian', 1.05, 'Valens'), b('Twenty-First', 'the Twenty-First', 1.06), b('Batavians', 'the Batavians', 1.15)], say: 'They are coming up the road in column.', did: 'The Batavians took the flank, and the middle broke.', cost: 'What it cost Vitellius is not known.', voice: 12 },
    ],
    then: 'Otho heard of it at Brixellum, and killed himself before the next morning was old.', edge: [1, 1], odds: [0.3, 0.7], wear: [0.5, 0.28] },
];
export const battleOf = (id: string): Battle | undefined => BATTLES.find((x) => x.id === id) ?? LIFE_DAYS.find((x) => x.id === id);
/** The day that a newcomer is sent to: Cannae, from Hannibal's side, with his plan told. It was Zama until two buyers of three asked for the battle that they knew (R770). */
export const FIRST_DAY: Battle = BATTLES.find((x) => x.first)!;
