// How Rome's enemies fought, and on what ground: a battle's odds turn on the enemy's way of war, the
// ground you choose, and the tactic you set against both (engine/military.ts battleOdds).
import type { Tactic } from '../engine/military';

export type EnemyKind = 'host' | 'horse' | 'phalanx' | 'raiders';
export type Ground = 'plain' | 'hills' | 'river' | 'forest';

export interface KindDef {
  name: string;
  /** what the scouts say of them */
  desc: string;
  /** your bonus on each ground, against this enemy */
  ground: Record<Ground, number>;
  /** your bonus with each tactic, against this enemy */
  tactic: Record<Tactic, number>;
  /** the crisis of the day: what goes wrong in the middle of the battle */
  crisis: string;
  /** how they come at you, for the deployment scene */
  deploy: string;
}

export const KINDS: Record<EnemyKind, KindDef> = {
  host: {
    name: 'a war-host',
    desc: 'A great host of tribal warriors: brave, numerous and terrible in the first rush, but without the discipline to survive a long fight. They break on a fortified line, and they are deadly in the woods they know.',
    ground: { plain: 2, hills: 4, river: 4, forest: -8 },
    tactic: { aggressive: -6, steady: 2, cautious: 9 },
    crisis: 'The first rush has struck your centre like a wave. The front ranks are bending, and the war-cries are so loud the trumpets cannot be heard.',
    deploy: 'They mass in one enormous wedge, chanting, beating their shields, their chiefs in front.',
  },
  horse: {
    name: 'a cavalry people',
    desc: 'Horsemen who will not stand and fight: they ride in, throw their javelins and ride away, and they wait for a slow column on open ground. On rough ground and in woods their horses are no use.',
    ground: { plain: -9, hills: 6, river: 2, forest: 7 },
    tactic: { aggressive: 3, steady: -6, cautious: 4 },
    crisis: 'Their horsemen have found the end of your line and are riding round it. Javelins are falling on the rear ranks, and the baggage is behind them.',
    deploy: 'They do not form a line at all. Swarms of riders circle at a distance, waiting for you to move.',
  },
  phalanx: {
    name: 'a royal army',
    desc: 'A king\'s army in the Hellenistic manner: a phalanx of long pikes, unbeatable from the front on level ground, with mercenaries and chariots on its wings. Rough ground opens gaps in the pikes, and a legion lives in gaps.',
    ground: { plain: -8, hills: 9, river: 3, forest: 5 },
    tactic: { aggressive: 5, steady: -3, cautious: 1 },
    crisis: 'The phalanx is pushing your line back step by step. No sword can reach past the pikes, and your centre is giving ground.',
    deploy: 'The phalanx levels its pikes, sixteen ranks deep, a hedge of iron as wide as your whole army.',
  },
  raiders: {
    name: 'raiders and rebels',
    desc: 'Bands that live by raiding: they know every path, will not meet a legion in the open if they can help it, and vanish into the hills. Catch them in the open and they are finished.',
    ground: { plain: 8, hills: -7, river: 1, forest: -6 },
    tactic: { aggressive: 6, steady: 0, cautious: -8 },
    crisis: 'They are melting away into the rocks and gullies, drawing your cohorts after them into ground where your line cannot hold together.',
    deploy: 'They hold the high ground in loose bands, ready to fight or to scatter.',
  },
};

export const GROUNDS: Record<Ground, { name: string; desc: string; tactic: Record<Tactic, number> }> = {
  plain: { name: 'Open plain', desc: 'Flat, dry ground with room for every cohort.', tactic: { aggressive: 3, steady: 1, cautious: -2 } },
  hills: { name: 'Broken hills', desc: 'Slopes and ridges: a camp on the high ground, and no room for horse or pike.', tactic: { aggressive: -2, steady: 0, cautious: 4 } },
  river: { name: 'A river crossing', desc: 'Make them cross under your javelins, or cross under theirs.', tactic: { aggressive: -6, steady: 2, cautious: 4 } },
  forest: { name: 'Wooded country', desc: 'Trees, marsh and ambush: no line survives long here.', tactic: { aggressive: -4, steady: -2, cautious: 2 } },
};
export const GROUND_IDS = Object.keys(GROUNDS) as Ground[];

/** Each enemy's way of war, from its name (data/world.ts enemies). */
export function enemyKind(name: string): EnemyKind {
  const n = name.toLowerCase();
  if (/numidian|moor|gaetul|parthian|sarmatian|scyth|iazyg|roxolan|alan|arab|saracen|nomad|horse/.test(n)) return 'horse';
  if (/pontic|royal|macedonian|seleuc|king|armenian|phalanx|pergam/.test(n)) return 'phalanx';
  if (/pirate|brigand|bandit|slave|rebel|hill|raider|isaurian|bagaud|aristonic|sea-/.test(n)) return 'raiders';
  return 'host';
}

/** Armies the kinds above misdescribe: the way they fight is the same to the odds, but they are no tribesmen and carry
 *  no pikes. Each says what the scouts would say of it, and the lines of its battle. */
const FACES: { foe: RegExp; face: Pick<KindDef, 'name' | 'desc' | 'crisis' | 'deploy'> }[] = [
  { foe: /persian|palmyren/i, face: {
    name: 'an army of the East',
    desc: 'Mailed horsemen, man and horse cased in iron, and archers behind them in their thousands. Their charge is terrible, but it breaks on a fortified line, and slopes and river banks take the weight out of it. Wooded country does not help you: your line cannot hold together in it, and the archers can.',
    crisis: 'Behind a storm of arrows their mailed horsemen have ridden into your centre. The front ranks are bending under the lances, and the arrows do not stop.',
    deploy: 'Their line is a wall of mailed horsemen, with archers behind them in their thousands.' } },
  { foe: /hannibal|carthag/i, face: {
    name: 'an army of Carthage',
    desc: 'Africans in captured Roman mail, Spaniards, Gauls and Numidian horse, hired or bound by treaty, and officers who have done nothing else since they were boys. Their first shock is terrible, and they lay ambushes in woods and river mist. They wear themselves out on a fortified line.',
    crisis: 'The Gauls in their centre gave way, your men went in after them, and now the Africans are closing on both sides. The front ranks have no room to use their arms.',
    deploy: 'The Gauls and the Spaniards stand in the centre, the Africans beside them in good order, and the horse on both wings.' } },
  { foe: /mithridat|pontic/i, face: {
    name: 'the army of a great king',
    desc: 'Foot from every people round the Black Sea, armed and paid by the king, with horsemen in their thousands and Greek officers to put them in line. There are always more of them than you were told. The first rush is dangerous. They have not been drilled for a long day, and they break on a fortified line.',
    crisis: 'The king has sent in his second line behind the first, and his third behind that. The front ranks of your centre are bending under the weight of them.',
    deploy: 'The king\'s foot fill the field from one side to the other, nation beside nation, with the horse on the wings and his officers riding up and down in front.' } },
  { foe: /italian allies|civilis/i, face: {
    name: 'an army trained by Rome',
    desc: 'Men who served beside your own for years: the same mail, the same swords, the same drill, and officers who know how a Roman general thinks. They come on hard at the first shock. They break on a fortified line, and in wooded country they know the ground better than you do.',
    crisis: 'They have struck your centre as one cohort strikes another. The front ranks are bending, and the trumpets on both sides are sounding the same calls.',
    deploy: 'They draw up in cohorts as you do, with their standards in front.' } },
  { foe: /decebalus|cniva/i, face: {
    name: 'a king\'s war-host',
    desc: 'A king with his nobles about him and his whole people in arms, and a head for war: he keeps men back, fortifies his ground and knows what Romans do. On level ground his numbers tell. On broken ground the host comes apart, and a legion does its best work in the gaps.',
    crisis: 'The king kept half his army out of sight, and now it is coming over the rise behind your left. Your centre is giving ground.',
    deploy: 'The king\'s own warriors hold the centre around him, and the rest of his people fill the field on either side.' } },
];
/** An enemy as the scouts describe him: his kind's numbers, and his own face where the kind's words would be wrong. */
export function warFace(name: string): KindDef {
  const kind = KINDS[enemyKind(name)];
  const own = FACES.find((x) => x.foe.test(name));
  return own ? { ...kind, ...own.face } : kind;
}

/** The enemy's favourite ground: where your bonus is lowest. */
export function enemyGround(kind: EnemyKind): Ground {
  return GROUND_IDS.reduce((a, g) => (KINDS[kind].ground[g] < KINDS[kind].ground[a] ? g : a), GROUND_IDS[0]);
}
