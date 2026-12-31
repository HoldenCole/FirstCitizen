// The great wars of the late Republic, told in chapters. Each war breaks out in the year the sources give it (Round
// 503), or, where they leave the year loose, somewhere inside a window of years, and moves through its chapters: a
// disaster, a turning point, a siege, a decisive battle. If you command, each chapter is your decision, with the odds
// shown. If an NPC general commands, you read the news. If you serve in the ranks there, you live the chapter from the
// line. History can also go another way: a war can be lost.
import type { GameState, StatKey } from '../engine/types';
import type { WorldNum } from './laws';
import { actsAsHistory } from '../engine/timeline';

export interface HistChoice {
  label: string;
  stat: StatKey;
  diff: number;
  good: string;
  bad: string;
  /** money you take whatever happens (bribes, plunder) */
  money?: number;
}

export interface HistChapter {
  id: string;
  title: string;
  /** years after the war begins before this chapter can come */
  at: number;
  /** the battle's year in history: it never comes earlier, and a commander who drives the war on can bring it at most
   *  a year early (the Sambre is 57 BC, not 58; Vercingetorix rises in 52). The war itself does not break out before
   *  its first chapter's year. */
  year?: number;
  /** the month of `year` (0 = January) that the sources give the battle (Round 451): the war fights it in that month,
   *  never earlier, whatever the gap since its last chapter or the dice, and it fights any chapter still before it in
   *  time to keep that day, one a month (Cannae on 2 August 216 BC, Carrhae in June 53 BC; engine/histwars.ts) */
  month?: number;
  /** the month of `year` by which a general who is not you has fought it, where the sources give its season and no day
   *  (the Silarus, spring of 71 BC): October without one (engine/histwars.ts heldBy) */
  by?: number;
  /** a commander who pushes the war this far brings the chapter on early */
  gate?: number;
  /** how the day went for Rome in history (Round 481; sources in a comment above each war's chapters). An NPC general's
   *  chapter that the player has no hand in goes this way; one he has a hand in (his place in that army, a king's counsel
   *  he gave) is rolled at odds anchored on it (engine/histwars.ts npcChapterOdds). Never read from `odds`. */
  history: 'won' | 'lost';
  /** the scene in its place when this game's day goes against `history`, where `scene` tells how history's day ended */
  against?: string;
  /** how hard the day was thought, as the chance Roman arms did well under an NPC general: rolled until Round 481, and
   *  read by nothing now (an NPC general's chapter goes as `history` went, or at odds anchored on it); kept on record */
  odds: number;
  /** war progress when it goes well / badly */
  swing: [number, number];
  /** the news from the front; {gov} is the Roman general */
  news: [string, string];
  /** when no man history gave the battle is in the game, the news names these (the consuls of 207 BC at the Metaurus) */
  npcGeneral?: string;
  /** when an NPC leads, the news as history tells it, with its own names (the treaty of Mancinus, the fall of Vetera);
   *  a commanding player still gets `news` */
  npcNews?: [string, string];
  /** what the ranks see */
  scene: string;
  /** a siege: the first man over the wall wins the mural crown */
  wall?: boolean;
  /** effects on the Republic when it goes well / badly */
  world?: [Partial<Record<WorldNum, number>>, Partial<Record<WorldNum, number>>];
  /** the commander's dilemma */
  orders: string;
  choices: [HistChoice, HistChoice];
  /** a famous man (hist key) whom the enemy's own side kills on the day it goes well for Rome: he dies with the news
   *  (Sertorius at his lieutenant's table), and not a second time by his recorded year */
  kills?: string;
  /** winning this chapter wins the war */
  final?: boolean;
  /** a last battle in the field that history won, lost in this game and fought again (R524, consultant review 38 L9):
   *  the second battle's own name, place, orders, scene and news, so that no day is fought twice under one name
   *  (Zama was fought once, in 202 BC: Polybius 15.5–16, Livy 30.29–35). A siege fought again keeps its name. */
  again?: { title: string; orders: string; scene: string; news: [string, string]; npcNews?: [string, string]; choices?: [HistChoice, HistChoice] };
}

/** A great war's beat that a dated item tells (engine/romeVisitors.ts VISITS, data/foreignNews.ts): the item waits for
 *  it in a game where the war burns (engine/histwars.ts beatDue). */
export interface WarBeat {
  /** a war of HIST_WARS */
  war: string;
  /** one of its chapters: the item waits until it has been fought, or for the last chapter until the war is won */
  chapter: string;
}

/** A power that fights beside a great war's enemy for part of the war, dated by history (Round 427):
 *  engine/foreignState.ts atWarWithRome and warPower see it while it holds. */
export interface WarAlly {
  /** a key of POWER_DEFS */
  power: string;
  /** the first year it fights (BC negative) */
  from: number;
  /** ... the month of that year it comes in (0 = January), where history gives it */
  month?: number;
  /** ... and only once this chapter of the war has been fought (Tigranes takes in Mithridates after Cabira) */
  after?: string;
  /** the last year it fights; without one, to the war's end */
  to?: number;
  /** the world news when it comes in (engine/fidesRegum.ts tells it once); none when a bond's line or a dated item of
   *  data/foreignNews.ts already tells it in its year (the Gauls of the Po, Philip's oath) */
  how?: string;
  /** where history tells it */
  source: string;
}

/** A great war that history broke off with a peace and fought again (Round 479): Trajan's two Dacian wars. At the peace
 *  the first war ends, won, with the chapters up to `after` fought (any still waiting are fought then, as history fought
 *  them); in January of `again` the war breaks out again on the chapter after `after`, its chapters still counted from
 *  the year the first war broke out (engine/histwars.ts truceMonthly and resumeWars). */
export interface HistTruce {
  /** the last chapter of the first war */
  after: string;
  /** the peace: its year and month (0 = January) */
  year: number;
  month: number;
  /** the January the war breaks out again */
  again: number;
  /** the world's news of the peace */
  made: string;
  /** the second war's title, and what the player reads when it breaks out */
  title: string;
  broken: string;
  /** where history tells the peace and its breaking */
  source: string;
}

export interface HistWarDef {
  id: string;
  /** the enemy, as wars are named in the game ("war with …") */
  name: string;
  title: string;
  province: string;
  /** the years the war breaks out in (BC negative). A dated war (chance 1) breaks out in January of `from`, the year of
   *  its first chapter (Numantia's 140 BC, the year the game's 140 BC start finds it burning, before Mancinus' trap of
   *  137), or in its first chapter's month where that chapter is dated to the same year; one held back (a civil war at
   *  Rome, another great war in its province, `when`) breaks out in the first month it can, up to the end of `to`, and
   *  is missed after (Round 503; engine/histwars.ts outbreak). A war that keeps a roll breaks out in a year between
   *  from and to. */
  from: number;
  to: number;
  /** where everybody says that it will be fought, if that is not simply its province */
  where?: string;
  /** the month a dated war breaks out in, where that is not its first chapter's (Round 509: the Goths crossed the
   *  frozen Danube in the winter of 250, and Beroe was fought in the summer) */
  breaks?: number;
  /** 1: the war is dated, and breaks out in its year with no dice. Below 1: the sources leave its year loose, and it is
   *  rolled for each January inside its window at this chance, the last year certain: only Eunus' slave war and
   *  Sertorius' war, whose first chapters have no year (a war whose first chapter has a year is dated). */
  chance: number;
  strength: number;
  severity: number;
  /** the war can only break out while this holds */
  when?: (s: GameState) => boolean;
  intro: string;
  chapters: HistChapter[];
  /** the other powers Rome fights in this war, from their dated entry into it (Round 427) */
  allies?: WarAlly[];
  /** the peace that breaks the war in two (Round 479) */
  truce?: HistTruce;
}

// The chapters' `year`s, from: Appian Iber. 80-98 (Numantia); Diodorus 34/35.2.20-23 and Livy Per. 59 (Eunus);
// Sallust BJ 29, 38, 48-53, 75-76, 113 (Jugurtha); Plutarch Marius 15-27 and Livy Per. 63-68 (the Cimbri);
// Appian Mith. 22-58 and Plutarch Sulla 12-24 (Mithridates); Plutarch Lucullus 8-35 and Pompey 32-33 (Lucullus and Pompey); Caesar BG 1-7 (Gaul); Polybius 3, 11, 15 and Livy 21-30
// (Hannibal); Appian BC 1.38-49 (the allies); Plutarch Crassus 8-11 and Appian BC 1.116-120 (Spartacus); Plutarch
// Sertorius 18-26; Tacitus Hist. 4.21-5.26 (Civilis); Plutarch Crassus 17-31 and Dio 40.12-27 (Carrhae); Dio 68.8-14
// (Dacia) and 68.17-30 (Trajan in the East); Jordanes Getica 101-103 and Zosimus 1.23 (the Goths).
// The chapters' `month`s, where the sources give the day (Round 451): the Trebia about the winter solstice of 218 BC
// (Polybius 3.72.3; Livy 21.54.7); Trasimene in June 217 BC (Ovid, Fasti 6.763-768); Cannae on 2 August 216 BC
// (Quadrigarius in Gellius 5.17.5; Macrobius, Saturnalia 1.16.26); Arausio on 6 October 105 BC and Tigranocerta on the
// same black day in 69 BC (Plutarch, Lucullus 27); the consul Rutilius killed by the Tolenus on 11 June 90 BC (Ovid,
// Fasti 6.563-566; Appian, Civil Wars 1.43); Jerusalem taken in September AD 70, on the eighth of Gorpiaeus (Josephus,
// Jewish War 6.392-407); Athens stormed on the Kalends of March 86 BC, by Sulla's own memoirs (Plutarch, Sulla 14; R545d),
// and the Silarus in the spring of 71, before the elections that Crassus and Pompey won behind it (R545d); Carrhae in June 53 BC, on the day of the Vestalia (Ovid, Fasti 6.465-468); the Metaurus in the
// summer of 207 BC, set in June (Round 503: Hasdrubal crossed the Alps in the spring and was beaten in the summer, Livy
// 27.39-51; no day). Three more are set by their season, the sources giving no day (Round 509): Zama in October 202
// BC, the autumn of that year, since the truce broke down in the spring and Scipio spent the summer taking the towns
// of the Bagradas valley before Hannibal marched out to meet him (Polybius 15.1-5; Livy 30.24-29); Beroe in July 250,
// after Cniva's sieges of Novae and Nicopolis earlier that year (Jordanes, Getica 101-102); and Abritus in June 251,
// the summer that modern accounts give Decius' death (Jordanes, Getica 103, and Zosimus 1.23 tell the battle but give
// no month). Masada's year is disputed (73 or 74): it keeps only its year. Pydna (168 BC) is no chapter.
export const HIST_WARS: HistWarDef[] = [
  {
    id: 'numantia', name: 'the Numantines', title: 'The Numantine War', province: 'hispania_citerior', from: -140, to: -140, chance: 1, strength: 62, severity: 2,
    intro: 'Numantia, a hill town of the Celtiberians above the river Durius, has broken two Roman armies and the careers of the men who led them. Young nobles find excuses not to serve in Spain. The levy is hated. Someone will have to take the town.',
    // History's day for Rome, chapter by chapter (Round 481): the treaty of Mancinus, lost (Appian, Iberica 79–80;
    // Plutarch, Tiberius Gracchus 5); Scipio's discipline, the wall and the fall, won (Appian, Iberica 84–86, 90–92, 95–98).
    chapters: [
      {
        id: 'treaty', title: 'Trapped in the Fog', at: 3, year: -137, history: 'lost', odds: 0.35, swing: [8, -20],
        news: ['{gov} slips the army out of a Numantine trap before the snows.', 'Trapped and starving, the army of {gov} buys its life with a treaty of equals. The Senate repudiates it in shame.'],
        npcNews: ['The consul C. Hostilius Mancinus slips his army out of a Numantine trap before the snows.', 'Trapped and starving, the army of the consul C. Hostilius Mancinus buys its life with a treaty of equals, sworn on the word of his quaestor, the young Tiberius Gracchus. In the Senate they are already saying that Rome is not bound by it.'],
        scene: 'Fog fills the valley. The enemy is on every ridge, and the rumour in the tents is that the general is talking terms.',
        world: [{}, { stability: -3, militaryStrength: -4 }],
        orders: 'Your army is caught in broken country, short of food, with the Numantines on every ridge. Their envoys offer to let you march out under a treaty of equals. The Senate will hate it.',
        choices: [
          { label: 'Break out by night.', stat: 'martial', diff: 10, good: 'You march through the dark and the snow and bring the army out whole.', bad: 'The breakout is caught in the ravines. You lose men and the baggage train.' },
          { label: 'Negotiate the best terms you can.', stat: 'oratory', diff: 9, good: 'You talk your way to a truce that saves the army without shaming Rome.', bad: 'You sign. In Rome, the Senate calls your treaty a disgrace and repudiates it.' },
        ],
      },
      {
        id: 'discipline', title: 'A General Who Means It', at: 5, year: -134, history: 'won', odds: 0.7, swing: [15, -5],
        news: ['{gov} throws the traders and soothsayers out of the camp and drills the army until it is an army again.', '{gov} cannot rebuild the broken army in Spain. Desertions mount.'],
        scene: 'The new general has thrown the traders out of camp. You dig, march and dig again until your hands bleed.',
        orders: 'The army you inherit is a rabble: two thousand camp followers, soft beds and soldiers who run at the sight of a Numantine.',
        choices: [
          { label: 'Purge the camp and drill them without mercy.', stat: 'martial', diff: 8, good: 'Within a season they march like Romans again.', bad: 'They hate you, and they still run.' },
          { label: 'Win them over with pay and plunder.', stat: 'stewardship', diff: 8, good: 'Paid and fed, they fight for you.', bad: 'The money disappears and so does the discipline.' },
        ],
      },
      {
        id: 'wall', title: 'The Wall Around Numantia', at: 6, year: -134, gate: 50, history: 'won', odds: 0.65, swing: [20, -10], wall: true,
        news: ['{gov} rings Numantia with a wall and seven forts. The town begins to starve.', 'A sortie from Numantia burns a stretch of the siege works of {gov}.'],
        scene: 'You dig ditches and raise towers around the town. At night the Numantines try the line.',
        orders: 'Storming Numantia would cost a legion. You could starve it instead, if you can hold a wall around the whole town.',
        choices: [
          { label: 'Build the wall and wait.', stat: 'stewardship', diff: 9, good: 'The ring closes. Nothing goes in or out.', bad: 'The works are too long to hold; the Numantines break through and resupply.' },
          { label: 'Storm the town.', stat: 'martial', diff: 12, good: 'Your men take a gate and hold it.', bad: 'The assault breaks on the walls.' },
        ],
      },
      {
        id: 'fall', title: 'The Fall of Numantia', at: 7, year: -133, gate: 75, history: 'won', odds: 0.75, swing: [100, -15], final: true,
        news: ['Numantia falls. Many of its people burn the town and themselves rather than surrender; {gov} sells the rest and razes it.', 'Numantia holds out another winter. In Rome they ask whether any general can take it.'],
        scene: 'The gates open. What comes out is barely human: the starving survivors of Numantia.',
        against: 'The town will not die. At dusk the Numantines come out over the ditch, all bone and eyes, with whatever they have left, and fall on one tower of the wall.',
        world: [{ stability: 3 }, { stability: -2 }],
        orders: 'The Numantines send envoys asking for terms. Inside, they say, men are eating the dead.',
        choices: [
          { label: 'Demand unconditional surrender.', stat: 'martial', diff: 9, good: 'They surrender. Numantia is yours.', bad: 'They choose to fight on, and the siege drags into another year.' },
          { label: 'Offer terms to end it now.', stat: 'oratory', diff: 9, good: 'They accept, and the war is over.', bad: 'They take your terms for weakness.' },
        ],
      },
    ],
  },
  {
    id: 'servile', name: 'the slave army of Eunus', title: 'The Slave War in Sicily', province: 'sicilia', from: -135, to: -134, chance: 0.6, strength: 55, severity: 2,
    intro: 'In Enna, a Syrian slave who breathes fire and speaks with the goddess has been crowned king. Tens of thousands of slaves from the great estates of Sicily have joined him. The praetor\'s militia has been cut to pieces.',
    // History's day (Round 481): praetor after praetor beaten, lost (Diodorus 34/35.2.16–18); Tauromenium and Enna taken
    // by Rupilius, won (Diodorus 34/35.2.20–23; Orosius 5.9.7).
    chapters: [
      {
        id: 'king', title: 'King of the Slaves', at: 0, history: 'lost', odds: 0.4, swing: [6, -15],
        news: ['{gov} holds the coastal cities; the rising is penned into the hills.', 'Praetor after praetor is beaten. The slaves hold Enna and Tauromenium.'],
        scene: 'A mob of slaves with farm tools and stolen swords comes screaming across the field.',
        world: [{}, { slaveUnrest: 6, grain: -6 }],
        orders: 'The rebels hold the interior and the grain of Sicily is rotting in the fields. Rome is hungry.',
        choices: [
          { label: 'Hold the ports and the grain.', stat: 'stewardship', diff: 8, good: 'The grain ships sail. The rebels are cut off from the sea.', bad: 'A port falls, and with it the harvest.' },
          { label: 'Strike at Enna at once.', stat: 'martial', diff: 11, good: 'You drive them back into the mountains.', bad: 'Your column is cut up in the hills.' },
        ],
      },
      {
        id: 'tauromenium', title: 'The Siege of Tauromenium', at: 1, year: -132, gate: 45, history: 'won', odds: 0.6, swing: [20, -10], wall: true,
        news: ['{gov} starves Tauromenium into surrender.', 'The rebels in Tauromenium hold out against {gov}.'],
        npcNews: ['A consular army starves Tauromenium into surrender.', 'The rebels in Tauromenium hold out against a consular army.'],
        scene: 'Ladders against the walls of a hill town. Above you, slaves with nothing to lose.',
        orders: 'Tauromenium is starving. A rebel captain offers to open a gate if you spare his life.',
        choices: [
          { label: 'Take the traitor\'s offer.', stat: 'intrigue', diff: 8, good: 'The gate opens at midnight.', bad: 'It was a trap; the gate opens onto a killing ground.' },
          { label: 'Starve them out.', stat: 'stewardship', diff: 9, good: 'They break before you do.', bad: 'Your own supplies run out first.' },
        ],
      },
      {
        id: 'enna', title: 'The Fall of Enna', at: 2, year: -132, gate: 70, history: 'won', odds: 0.7, swing: [100, -12], final: true, wall: true,
        npcNews: ['The consul P. Rupilius has Enna, by treachery and not by storm. The slave king is found hiding in a cave with his cook, his baker, his bath attendant and his jester; the roads of Sicily are lined with crosses.', 'Enna stands. The slave king still holds his court in the mountains.'],
        news: ['Enna falls by treachery. The slave king is found hiding in a cave; the roads of Sicily are lined with crosses.', 'Enna stands. The slave king still holds his court in the mountains.'],
        scene: 'The last stronghold of the slave king, on its rock above the plain.',
        world: [{ slaveUnrest: -20, grain: 6 }, { slaveUnrest: 4 }],
        orders: 'Enna stands on a cliff. It cannot be stormed. It can be betrayed.',
        choices: [
          { label: 'Find the man who will open the gates.', stat: 'intrigue', diff: 9, good: 'Gold and a promise of freedom open Enna.', bad: 'Your agents are caught and crucified on the walls.' },
          { label: 'Blockade it until they eat each other.', stat: 'martial', diff: 10, good: 'Enna falls.', bad: 'The blockade leaks; the slaves hold on.' },
        ],
      },
    ],
  },
  {
    // The war of Aristonicus (R545d): Strabo 14.1.38; Livy, Summary 59; Justin 36.4-37.1; Florus 1.35; Velleius 2.4.1;
    // Orosius 5.10. The consul Crassus, chief priest of Rome, crossed in 131 BC and was taken near Leucae early in 130, on
    // his way home, and made a Thracian kill him; Perperna beat Aristonicus and starved him out of Stratonicea that year,
    // and died at Pergamum; M'. Aquillius took the last towns in 129 and is said to have poisoned their springs.
    id: 'aristonicus', name: 'Aristonicus of Pergamum', title: 'The War of Aristonicus', province: 'asia', from: -131, to: -131, chance: 1, strength: 52, severity: 2,
    intro: 'Attalus, the last king of Pergamum, left his kingdom to the Roman people two years ago. A man named Aristonicus, who says that he is a king\'s son by a harpist\'s daughter, has not accepted the will. He took the towns of the coast, was beaten at sea by the Ephesians, went up into the hills and called the poor and the slaves to him with a promise of freedom; he calls them the Citizens of the Sun. The five envoys whom the Senate sent have brought back nothing but advice. Now a consul is to go, with an army.',
    // History's day: Leucae, lost; Stratonicea and the last towns, won.
    chapters: [
      {
        id: 'leucae', title: 'The Road from Leucae', at: 1, year: -130, month: 0, history: 'lost', odds: 0.35, swing: [10, -18],
        npcGeneral: 'P. Licinius Crassus Mucianus',
        news: ['{gov} raises the siege of Leucae in good order and brings the army back to Pergamum before the winter is out.', 'Near Leucae the army of {gov} is caught strung out on the march with its plunder, and broken. The four allied kings who came to help have lost as many men as Rome.'],
        npcNews: ['The proconsul Crassus Mucianus raises the siege of Leucae in good order and brings his army away.', 'Near Leucae the proconsul P. Licinius Crassus Mucianus, chief priest of Rome, was caught on the march with a column heavy with plunder. The army is broken. He was taken alive, and struck a Thracian in the eye with his riding whip until the man killed him for it. King Ariarathes of Cappadocia, who came to help, is dead too.'],
        scene: 'The column has stretched to six miles, and half of the carts in it are full of statues. Then there are men on both sides of the road, some of them with nothing but reaping hooks, and all of them running at you.',
        world: [{}, { stability: -3, militaryStrength: -3 }],
        orders: 'The siege of Leucae has eaten the winter and the town has not fallen. Your year is up. The road back runs between the hills and the sea, and the carts are heavy with what the allied kings and your own officers have picked up on the way.',
        choices: [
          { label: 'Burn the carts, and march in close order.', stat: 'martial', diff: 9, good: 'The officers do not speak to you for a week. When the slingers show themselves on the hill they find nothing worth coming down for.', bad: 'The order is obeyed by the first legion and not by the second. That is where they come through.' },
          { label: 'Send the allied horse ahead to clear the road.', stat: 'stewardship', diff: 10, good: 'The kings\' horsemen find the ambush a mile before you do.', bad: 'The kings ride off after some sheep. The road is not cleared.' },
        ],
      },
      {
        id: 'stratonicea', title: 'The Siege of Stratonicea', at: 1, year: -130, gate: 45, history: 'won', odds: 0.7, swing: [25, -10], wall: true,
        npcGeneral: 'M. Perperna',
        news: ['{gov} beats Aristonicus in the field at the first meeting, shuts him up in Stratonicea and starves him out of it. The pretender is on his way to Rome in chains.', 'Aristonicus holds out in Stratonicea against {gov}.'],
        npcNews: ['The consul Perperna landed before anyone looked for him, beat Aristonicus in the field at the first meeting, shut him up in Stratonicea and starved him out of it. The pretender is on his way to Rome in chains, with the treasure of the kings of Pergamum in the same ship.', 'Aristonicus holds out in Stratonicea against a consul\'s army.'],
        scene: 'There is no assault. There is a ditch, and a palisade, and every day the smell of the town is a little worse. A philosopher from Cumae is in there with them, they say, and tells them that they will all be citizens of a city without masters.',
        orders: 'He is in Stratonicea with what is left of his army, and the town has bread for a month, or it had when he went in.',
        choices: [
          { label: 'Shut every road, and wait.', stat: 'stewardship', diff: 8, good: 'In the fifth week they send him out to you themselves.', bad: 'Somebody is feeding them over the hill at night. You find out who it was a month too late.' },
          { label: 'Go over the wall while he is still counting his men.', stat: 'martial', diff: 11, good: 'The wall is held by men who were shepherds in the spring. It is over in an hour.', bad: 'They were shepherds, and they are good with stones.' },
        ],
      },
      {
        id: 'springs', title: 'The Springs of Mysia', at: 2, year: -129, gate: 70, history: 'won', odds: 0.75, swing: [100, -10], final: true,
        npcGeneral: "M'. Aquillius",
        news: ['The last towns that held for Aristonicus have opened their gates to {gov}. The kingdom of Pergamum is the province of Asia, and there are already men in the Forum who want to farm its taxes.', 'The hill towns of Mysia still hold against {gov}.'],
        npcNews: ['The consul M\'. Aquillius has the last hill towns of Mysia. He put poison into their springs, and even in Rome there are men who say that it was no way to win. The kingdom of Pergamum is the province of Asia. Aristonicus has been strangled in the prison.', 'The hill towns of Mysia still hold against the consul Aquillius.'],
        scene: 'A town with its gates standing open. A woman sits by the public fountain with a jar beside her, and shakes her head when you come up with your helmet to drink.',
        against: 'A town with its gates shut. They have cisterns inside, and men on the wall who hold up a cup to you, and drink from it, and pour the rest out on the stones.',
        world: [{ stability: 2, treasury: 800_000 }, { stability: -1 }],
        orders: 'Aristonicus is taken, and it ought to be over. But a dozen towns in the hills have not heard, or do not care: they were promised something and are waiting for it. Each has its own spring.',
        choices: [
          { label: 'Offer them their lives and their walls.', stat: 'oratory', diff: 9, good: 'One comes in, and then four in a week, and then there is a queue.', bad: 'They were offered a good deal more than that by the other man.' },
          { label: 'Foul the springs.', stat: 'intrigue', diff: 8, good: 'It takes nine days. No one who was there tells the story afterwards, and it is told everywhere.', bad: 'They have cisterns. Now they also have something to fight about.' },
        ],
      },
    ],
  },
  {
    id: 'jugurtha', name: 'Jugurtha of Numidia', title: 'The War with Jugurtha', province: 'africa', from: -111, to: -110, chance: 1, strength: 55, severity: 2,
    // after Thala Jugurtha goes to his father-in-law Bocchus, who takes up his war (Sallust, Jugurtha 75–81); the Moors
    // fight Marius beside him at Cirta (97–101) until Bocchus hands him to Sulla (102–113), the war's last chapter
    allies: [{ power: 'mauri', from: -108, after: 'thala', how: 'King Bocchus of Mauretania has taken up the war of his son-in-law Jugurtha: the Moors ride with the Numidians against Rome.', source: 'Sallust, Jugurtha 80–81, 97–101, 113' }],
    // Sallust, Jugurtha 27 (war declared after Cirta, 111 BC) and 35–36 (Massiva murdered, the king ordered out of Italy,
    // Albinus sent, 110 BC): true whichever of the two years the war breaks out in; his farewell is engine/jugurtha.ts'.
    intro: 'Jugurtha has murdered his cousins for the throne of Numidia and put the Italian traders of Cirta to the sword, and his gold can buy him no more time in Rome. The Senate has declared war on him, and a consul\'s army is to cross to Africa.',
    // History's day (Round 481): Bestia's bought peace and Albinus under the yoke, lost (Sallust, Jugurtha 28–29, 37–38);
    // the Muthul, Thala and the betrayal by Bocchus, won (Sallust, Jugurtha 48–53, 75–76, 113).
    chapters: [
      {
        id: 'gold', title: 'A Bought Peace', at: 0, year: -111, history: 'lost', odds: 0.45, swing: [10, -12],
        news: ['{gov} refuses the king\'s gold and presses the war.', '{gov} accepts a peace that smells of Numidian silver. The tribunes demand an inquiry.'],
        npcGeneral: 'L. Calpurnius Bestia',
        scene: 'Numidian horsemen circle the column all day, just out of javelin range.',
        world: [{}, { corruption: 4, plebUnrest: 3 }],
        orders: 'Jugurtha\'s envoys come to your tent with a peace treaty and a chest of silver for you personally.',
        choices: [
          { label: 'Refuse the gold and fight.', stat: 'martial', diff: 8, good: 'Your refusal is the talk of Rome, and the war goes on in earnest.', bad: 'The king melts away into the desert, and your soldiers grumble about the silver you refused.' },
          { label: 'Take the gold, and the peace.', stat: 'intrigue', diff: 9, money: 60_000, good: 'Nobody can prove anything.', bad: 'A tribune can prove everything.' },
        ],
      },
      {
        id: 'yoke', title: 'Under the Yoke', at: 1, year: -110, history: 'lost', odds: 0.4, swing: [8, -20],
        news: ['{gov} beats off a night attack at Suthul.', 'At Suthul the army of {gov} is surprised by night and sent under the yoke. Rome boils.'],
        npcGeneral: 'Aulus Postumius Albinus',
        scene: 'A night attack on the camp: torches, screaming, half the sentries bribed.',
        world: [{}, { stability: -4, plebUnrest: 4 }],
        orders: 'You learn that some of your officers have taken Numidian money to leave the gates unguarded tonight.',
        choices: [
          { label: 'Arrest them quietly and double the watch.', stat: 'intrigue', diff: 9, good: 'The attack comes and breaks on a waiting camp.', bad: 'You arrest the wrong men; the attack comes anyway.' },
          { label: 'Break camp and march at once.', stat: 'martial', diff: 9, good: 'Jugurtha finds an empty camp.', bad: 'He catches the column on the march.' },
        ],
      },
      {
        id: 'muthul', title: 'The Battle of the Muthul', at: 2, year: -109, gate: 40, history: 'won', odds: 0.6, swing: [20, -10],
        news: ['By the river Muthul, {gov} beats Jugurtha in a long day of dust and thirst.', 'By the river Muthul, the Numidians cut the army of {gov} off from water.'],
        scene: 'Dust and thirst. The Numidian horse attacks, falls back and attacks again until sunset.',
        orders: 'Jugurtha holds the hills between you and the river. Your men have had no water since dawn.',
        choices: [
          { label: 'Fight your way to the river.', stat: 'martial', diff: 10, good: 'You reach the water and the king flees.', bad: 'You reach the river at night, having lost hundreds.' },
          { label: 'Send the cavalry around the hills.', stat: 'learning', diff: 9, good: 'Taken in the flank, the Numidians break.', bad: 'The cavalry is lost in the hills.' },
        ],
      },
      {
        id: 'thala', title: 'The Desert Fortresses', at: 3, year: -108, gate: 60, history: 'won', odds: 0.6, swing: [15, -8], wall: true,
        news: ['{gov} crosses the desert and takes Thala, where the king kept his treasure.', 'The desert defeats {gov}; the march on Thala is abandoned.'],
        scene: 'Days across the desert with water in skins, then the walls of a town where the king keeps his treasure.',
        orders: 'Thala, where the king keeps his treasure, lies across fifty miles of waterless desert.',
        choices: [
          { label: 'Carry water and march.', stat: 'stewardship', diff: 9, money: 15_000, good: 'Thala falls, and the treasure with it.', bad: 'The water runs out, and the army turns back with what plunder the villages gave it.' },
          { label: 'Bribe a desert guide.', stat: 'intrigue', diff: 8, good: 'He finds the wells and the army arrives fresh.', bad: 'The guide leads you to Jugurtha\'s ambush.' },
        ],
      },
      {
        id: 'bocchus', title: 'The Betrayal of Bocchus', at: 5, year: -105, gate: 80, history: 'won', odds: 0.65, swing: [100, -12], final: true,
        news: ['King Bocchus of Mauretania betrays his son-in-law. Jugurtha is handed over in chains, to walk in a triumph and die in the prison under the Capitol.', 'Jugurtha slips away into the desert again.'],
        scene: 'Endless marches after a king who is never where the scouts say.',
        world: [{ stability: 3 }, { stability: -2 }],
        orders: 'King Bocchus of Mauretania, Jugurtha\'s father-in-law, hints that he might hand the fugitive over, if a Roman officer will come to his court alone.',
        choices: [
          { label: 'Go to Bocchus in person.', stat: 'oratory', diff: 10, good: 'Bocchus chooses Rome. Jugurtha is yours.', bad: 'Bocchus wavers and warns Jugurtha.' },
          { label: 'Keep hunting him in the field.', stat: 'martial', diff: 12, good: 'You run the king down at last.', bad: 'He slips away again.' },
        ],
      },
    ],
  },
  {
    id: 'cimbri', name: 'the Cimbri and Teutones', title: 'The Cimbric War', province: 'gallia_transalpina', from: -113, to: -109, chance: 1, strength: 78, severity: 3,
    intro: 'A whole people is on the move: the Cimbri and the Teutones, with their wagons, their women and their cattle, out of the cold north. They are huge, fair-haired, fearless. They have asked for land. Rome has answered with legions.',
    // History's day (Round 481): Noreia and Arausio, lost (Appian, Celtica 13; Livy, Periochae 63, 67; Orosius 5.16); the
    // respite, Aquae Sextiae and the Raudine Plain, won (Plutarch, Marius 14–15, 18–21, 25–27).
    chapters: [
      {
        id: 'noreia', title: 'Ambush at Noreia', at: 0, year: -113, history: 'lost', odds: 0.35, swing: [8, -15],
        news: ['{gov} turns the barbarians back from the Alps.', 'At Noreia, the army of {gov} attacks the barbarians by treachery and is cut to pieces.'],
        npcGeneral: 'Cn. Papirius Carbo',
        scene: 'Giants in the forest, howling, with swords as long as a man.',
        world: [{}, { militaryStrength: -4 }],
        orders: 'The barbarians have offered to withdraw if Rome gives them guides out of the Alps. You could use the guides to lead them into an ambush.',
        choices: [
          { label: 'Give them honest guides.', stat: 'oratory', diff: 8, good: 'The barbarians leave Roman land in peace, for now.', bad: 'They wander into Roman land anyway.' },
          { label: 'Lead them into an ambush.', stat: 'intrigue', diff: 12, good: 'The trap closes on them.', bad: 'They smell the trap and fall upon you.' },
        ],
      },
      {
        id: 'arausio', title: 'Arausio', at: 3, year: -105, month: 9, history: 'lost', odds: 0.3, swing: [15, -35],
        npcGeneral: 'the consul Mallius Maximus',
        news: ['At Arausio on the Rhodanus, {gov} keeps the two Roman armies together, and the barbarians turn away.', 'At Arausio on the Rhodanus, two Roman armies whose generals would not speak to each other are destroyed one after the other. Eighty thousand dead. Not since Cannae has Rome known such a day.'],
        scene: 'Two Roman camps on the river, a mile apart, and between them nothing but pride.',
        world: [{ stability: 2 }, { stability: -8, militaryStrength: -12, plebUnrest: 6 }],
        orders: 'Your colleague, a proud noble, refuses to join his camp to yours and will not take orders from you. The barbarians are coming.',
        choices: [
          { label: 'Swallow your pride and go to him.', stat: 'oratory', diff: 11, good: 'The two armies stand together, and the barbarians turn away.', bad: 'He will not listen. You fight side by side but apart.' },
          { label: 'Fight them alone.', stat: 'martial', diff: 14, good: 'Against all odds your legions hold the river.', bad: 'Your army is overwhelmed.' },
        ],
      },
      {
        id: 'respite', title: 'The Barbarians Turn to Spain', at: 4, year: -104, history: 'won', odds: 0.8, swing: [10, 0],
        news: ['The barbarians go off into Spain. {gov} uses the respite to rebuild the legions.', 'The barbarians go off into Spain, but the legions are slow to recover.'],
        scene: 'Endless drill and long marches with your kit on your back: the general wants mules, not soldiers.',
        world: [{ militaryStrength: 6 }, {}],
        orders: 'The barbarians have gone west. You have perhaps two years. How will you rebuild the army?',
        choices: [
          { label: 'Drill them like gladiators.', stat: 'martial', diff: 8, good: 'Your recruits become veterans without a battle.', bad: 'The drill is brutal and the desertions many.' },
          { label: 'Harden them with roads and canals.', stat: 'stewardship', diff: 8, good: 'They dig a canal to the sea and come out of it tough as leather.', bad: 'They dig, and complain, and learn nothing.' },
        ],
      },
      {
        id: 'aquae', title: 'Aquae Sextiae', at: 6, year: -102, gate: 60, history: 'won', odds: 0.65, swing: [30, -15],
        news: ['At Aquae Sextiae, {gov} destroys the Teutones. The valley is fertilised with bones for a generation.', 'The Teutones march past the camp of {gov} toward Italy, mocking: "Any messages for your wives?"'],
        scene: 'The Teutones file past the camp for six days, shouting insults. Then the general opens the gates.',
        world: [{ stability: 3 }, { stability: -3 }],
        orders: 'The Teutones are marching past your camp toward Italy. You could fight them in the open, or shadow them and choose your ground.',
        choices: [
          { label: 'Shadow them and choose the ground.', stat: 'learning', diff: 9, good: 'You catch them in the valley, with a hidden force behind them.', bad: 'They reach the passes before you can bring them to battle.' },
          { label: 'Attack at once.', stat: 'martial', diff: 12, good: 'You break them on the march.', bad: 'The attack goes in piecemeal and is thrown back.' },
        ],
      },
      {
        id: 'vercellae', title: 'The Raudine Plain', at: 7, year: -101, gate: 80, history: 'won', odds: 0.7, swing: [100, -15], final: true,
        news: ['On the Raudine Plain near Vercellae, the Cimbri are annihilated. Their women kill their children and themselves rather than be taken. Italy is saved.', 'The Cimbri pour into the plain of the Padus. Italy trembles.'],
        scene: 'A burning July plain, dust in the eyes of the barbarians, and the sun behind you.',
        world: [{ stability: 5, militaryStrength: 5 }, { stability: -4, plebUnrest: 4 }],
        orders: 'The Cimbri have crossed the Alps and ask for land "for themselves and their brothers the Teutones". The Teutones are already dead. Their king asks you to name the day and place of battle.',
        again: {
          title: 'The Fords of the Padus',
          orders: 'The Cimbri beat you on the Raudine Plain and spread over the plain of the Padus, burning as they go. Now they are making for the fords by Placentia and the road south to Rome, and your legions and Catulus\' stand on the far bank. Their king sends again to ask you to name the day.',
          scene: 'The fords of the Padus in autumn, the river running high, the Cimbri\'s wagons lining the far bank.',
          news: ['At the fords of the Padus the Cimbri are annihilated. Their women kill their children and themselves rather than be taken. Italy is saved.', 'The Cimbri force the fords of the Padus and burn the towns beyond. Italy trembles.'],
        },
        choices: [
          { label: 'Name the day, with the sun at your back.', stat: 'martial', diff: 10, good: 'The barbarians fight blinded and are destroyed.', bad: 'The battle is a bloody draw.' },
          { label: 'Wait for reinforcements.', stat: 'stewardship', diff: 10, good: 'With twice their numbers, you crush them.', bad: 'They ravage the plain while you wait.' },
        ],
      },
    ],
  },
  {
    id: 'mithridates', name: 'Mithridates of Pontus', title: 'The War with Mithridates', province: 'asia', from: -88, to: -87, chance: 1, strength: 78, severity: 3,
    intro: 'Mithridates Eupator, king of Pontus, who is said to take a little poison every day so that no poison can kill him, has overrun Bithynia and Cappadocia. The Greek cities of Asia, bled white by the tax-farmers, are opening their gates to him as a liberator.',
    // History's day (Round 481): the Asian Vespers, lost (Appian, Mithridatic Wars 22–23); Athens, Chaeronea and Dardanus,
    // won (Plutarch, Sulla 12–24; Appian, Mithridatic Wars 30–58).
    chapters: [
      {
        id: 'vespers', title: 'The Asian Vespers', at: 0, year: -88, history: 'lost', odds: 0.2, swing: [0, -20],
        news: ['Warned in time, {gov} gets the Italians of Asia into the fortified towns. Thousands are saved.', 'On one day, on the king\'s secret orders, every Roman and Italian in Asia is massacred: men, women, children, slaves. Eighty thousand dead. The publicani are ruined.'],
        scene: 'Refugees on the road, telling of a single day on which every Italian in Asia was killed.',
        against: 'The road to the sea is full of Italians with their beds on carts. They have been warned of a day, and they mean to be gone before it. The king\'s horsemen are not far behind them.',
        world: [{}, { stability: -6, treasury: -1_500_000, corruption: -4 }],
        orders: 'Your spies report that the king has sent sealed letters to every city in Asia, to be opened on the same day.',
        choices: [
          { label: 'Warn every Roman in the province.', stat: 'stewardship', diff: 10, good: 'Most get away in time.', bad: 'Your warnings arrive too late.' },
          { label: 'Seize the letters.', stat: 'intrigue', diff: 11, good: 'You learn the day, and empty the towns.', bad: 'You seize the wrong letters.' },
        ],
      },
      {
        id: 'athens', title: 'The Siege of Athens', at: 2, year: -86, month: 2, gate: 40, history: 'won', odds: 0.6, swing: [20, -10], wall: true,
        news: ['{gov} storms Athens at midnight. The groves of the Academy are cut down for siege engines.', 'Athens holds out against {gov}, fed by the king\'s fleet.'],
        scene: 'The walls of Athens, the Acropolis above, the king\'s garrison on the battlements.',
        orders: 'Athens has gone over to the king. Its walls are old, but the king\'s fleet feeds it from the sea.',
        choices: [
          { label: 'Storm it.', stat: 'martial', diff: 11, good: 'You take the city by night.', bad: 'The storm fails at the walls.' },
          { label: 'Cut the port and starve it.', stat: 'stewardship', diff: 10, good: 'Starving, Athens opens its gates.', bad: 'The fleet keeps the city fed.' },
        ],
      },
      {
        id: 'chaeronea', title: 'Chaeronea', at: 3, year: -86, gate: 55, history: 'won', odds: 0.6, swing: [25, -12],
        news: ['At Chaeronea, {gov} breaks the king\'s great army; the scythed chariots are laughed off the field.', 'At Chaeronea, the king\'s scythed chariots carve through the ranks of {gov}.'],
        scene: 'Scythed chariots coming straight at the line. The centurions shout: open ranks!',
        world: [{ stability: 3 }, { stability: -3 }],
        orders: 'The king\'s army is three times yours, with scythed chariots and a phalanx of freed slaves.',
        choices: [
          { label: 'Dig trenches on the flanks and let them come.', stat: 'learning', diff: 9, good: 'The chariots die in the stakes, and the phalanx breaks.', bad: 'The trenches are not finished in time.' },
          { label: 'Charge before they can deploy.', stat: 'martial', diff: 12, good: 'You catch them half-formed.', bad: 'The charge stalls against the phalanx.' },
        ],
      },
      {
        id: 'dardanus', title: 'The Peace of Dardanus', at: 4, year: -85, gate: 75, history: 'won', odds: 0.7, swing: [100, -12], final: true,
        news: ['At Dardanus, Mithridates gives up all his conquests and pays for the war. He keeps his throne, and everyone knows he will be back.', 'The king rebuilds his armies faster than Rome can destroy them.'],
        scene: 'A peace parley on the shore, and an army that wants to go home rich.',
        against: 'A peace parley on the shore that ends with nothing signed. The king rides away among his guards, and before night there is fighting along the beach.',
        world: [{ stability: 3, treasury: 1_000_000 }, { stability: -2 }],
        orders: 'The king offers peace: he will give up his conquests and pay. He keeps his throne. Rome is calling you home.',
        choices: [
          { label: 'Take the peace and the money.', stat: 'oratory', diff: 9, money: 40_000, good: 'The war is over, for now.', bad: 'He pays a first sum, the talks drag on, and he slips back into Asia.' },
          { label: 'Destroy him once and for all.', stat: 'martial', diff: 14, good: 'Mithridates flees to the Crimea with a handful of horsemen.', bad: 'He retreats into Pontus and the war goes on.' },
        ],
      },
    ],
  },
  {
    // Lucullus' war and Pompey's (74–63 BC): Plutarch, Lucullus 7–35 and Pompey 30–33; Appian, Mithridatic Wars 69–101;
    // Dio 36.14–17, 36.42–52. The war follows the Bithynian will (data/foreignNews.ts 'nicomedes_will'; for a senator,
    // engine/testamenta.ts), and Mithridates' death at Panticapaeum in 63 is the world's dated line.
    id: 'lucullus', name: 'Mithridates and Tigranes', title: 'The War with Mithridates and Tigranes', province: 'asia', from: -74, to: -73, chance: 1, strength: 80, severity: 3,
    // after Cabira Mithridates flees to his son-in-law Tigranes; Appius Claudius demands him at Antioch and is refused
    // (71/70 BC), and Lucullus crosses into Armenia (69 BC) for Tigranocerta, until Tigranes yields to Pompey in 66 BC
    // (Plutarch, Lucullus 19, 21–29; Pompey 33)
    allies: [{ power: 'armenia', from: -70, after: 'cabira', how: 'Tigranes of Armenia will not give up his father-in-law Mithridates to the Roman envoy who came to demand him: Armenia is at war with Rome.', source: 'Plutarch, Lucullus 19, 21–29; Pompey 33' }],
    intro: 'King Nicomedes of Bithynia is dead and has left his kingdom to the Roman people, and Mithridates of Pontus will not let Rome have the straits. For ten years he has rebuilt his army in the Roman manner, with deserters to drill it and officers sent by Sertorius from Spain, and now he has marched into Bithynia with more than a hundred thousand men. His son-in-law Tigranes of Armenia, who calls himself King of Kings, watches from his mountains.',
    // History's day (Round 481): Chalcedon, lost (Appian, Mithridatic Wars 71; Plutarch, Lucullus 8); Cyzicus, Cabira and
    // Tigranocerta, won (Lucullus 9–17, 26–28); the mutiny, lost (Lucullus 33–35; Dio 36.14–17); the Lycus, won (Plutarch,
    // Pompey 32; Dio 36.48–49).
    chapters: [
      {
        id: 'chalcedon', title: 'Chalcedon', at: 0, year: -74, history: 'lost', odds: 0.25, swing: [0, -15], npcGeneral: 'Cotta',
        news: ['{gov} keeps the fleet behind the harbour chain at Chalcedon, and the king\'s ships find nothing to burn.', 'At Chalcedon {gov} fights before help can come and is beaten: the king breaks the harbour chain and burns the Roman fleet, and the consul is shut up in the town.'],
        scene: 'The walls of Chalcedon at dusk, and the king\'s ships rowing at the harbour chain.',
        world: [{}, { stability: -2, treasury: -500_000 }],
        orders: 'Your colleague is shut up in Chalcedon with the fleet, and the road into Pontus lies open behind the king. Your officers want Pontus: its towns are empty of soldiers and full of the king\'s gold.',
        choices: [
          { label: 'March to save your colleague.', stat: 'martial', diff: 10, good: 'You come up in time. One Roman saved from the enemy, you tell your officers, is worth more than all the enemy has. The king draws off.', bad: 'You come too late: the fleet is burning in the harbour.' },
          { label: 'March into Pontus while the king is away.', stat: 'learning', diff: 12, good: 'Pontus is taken by surprise, and the king turns back to save his kingdom.', bad: 'The king\'s garrisons hold the passes, and Chalcedon falls behind you.' },
        ],
      },
      {
        id: 'cyzicus', title: 'Cyzicus', at: 0, year: -73, gate: 30, history: 'won', odds: 0.6, swing: [30, -12], npcGeneral: 'Lucullus',
        news: ['Before Cyzicus {gov} sits on the hills behind the king\'s great army and lets the winter fight for him: hunger and plague break the besiegers, and the king escapes by sea.', 'The king\'s engines batter Cyzicus, and {gov} cannot get grain through to the town.'],
        scene: 'Snow on the hills above Cyzicus, and the smoke of a starving camp below.',
        world: [{ stability: 2 }, { stability: -2 }],
        orders: 'The king has a hundred thousand mouths before Cyzicus, and winter is coming. You hold the hills behind him and the roads his grain must come by.',
        choices: [
          { label: 'Hold the roads and starve him.', stat: 'stewardship', diff: 10, good: 'Hunger and plague do your work: his army melts away.', bad: 'His foragers break out through the passes.' },
          { label: 'Attack the siege lines.', stat: 'martial', diff: 13, good: 'The siege lines break, and the town is saved.', bad: 'The attack dies in the ditches before the lines.' },
        ],
      },
      {
        id: 'cabira', title: 'Cabira', at: 1, year: -72, gate: 45, history: 'won', odds: 0.55, swing: [25, -12], npcGeneral: 'Lucullus',
        news: ['At Cabira the king\'s camp panics at dawn and his army runs. Mithridates gets away only because the men chasing him stop to fight over a mule laden with gold, and he flees to his son-in-law Tigranes in Armenia.', 'At Cabira the king\'s horsemen cut up the foragers of {gov}, and the army goes hungry in the hills.'],
        scene: 'The king\'s camp in flight at dawn: tents, wagons, and a mule spilling gold on the road.',
        against: 'The king\'s camp at dawn. It was to have been in flight. The tents are standing, the trumpets have gone, and his horse are coming down the road at you.',
        world: [{ stability: 2 }, { stability: -2 }],
        orders: 'The king\'s cavalry is the best in Asia and your foragers die in the valleys, but his camp is restless and his generals quarrel.',
        choices: [
          { label: 'Strike the camp while it is in uproar.', stat: 'martial', diff: 11, good: 'His army breaks and runs.', bad: 'The camp stands to arms in time.' },
          { label: 'Let the men loot the king\'s baggage.', stat: 'martial', diff: 9, money: 30_000, good: 'The men come back rich and the king\'s army is scattered, but the king himself is gone.', bad: 'While your men fight over the gold, the king rallies his horse.' },
        ],
      },
      {
        id: 'tigranocerta', title: 'Tigranocerta', at: 3, year: -69, month: 9, gate: 60, history: 'won', odds: 0.55, swing: [30, -15], npcGeneral: 'Lucullus',
        news: ['Before Tigranocerta {gov}, with a tenth of the King of Kings\' numbers, takes a hill and falls on his armoured horsemen from the flank. "Too many for an embassy, too few for an army," Tigranes had laughed that morning; by evening he is in flight.', 'Before Tigranocerta the armoured horse of Tigranes rides down the cohorts of {gov}.'],
        scene: 'Armoured horsemen covered to the hooves, and a plain dark with men.',
        world: [{ stability: 3 }, { stability: -3 }],
        orders: 'Tigranes will not give up his father-in-law, and he has come with the whole East: armoured horsemen, archers, the hill peoples. You have a tenth of his numbers, and his half-built capital is behind you.',
        choices: [
          { label: 'Take the hill and fall on the armoured horse.', stat: 'martial', diff: 12, good: 'Their armour is too heavy to turn; the horsemen break and ride down their own foot.', bad: 'The armoured horse turns in time.' },
          { label: 'Hold your siege lines and let him attack.', stat: 'learning', diff: 11, good: 'He breaks his host on your ditches, and the city opens its gates.', bad: 'His archers shoot your lines to pieces.' },
        ],
      },
      {
        id: 'mutiny', title: 'The Mutiny at Nisibis', at: 4, year: -67, history: 'lost', odds: 0.35, swing: [10, -20], npcGeneral: 'Lucullus',
        news: ['The legions grumble in their winter quarters at Nisibis, but {gov} pays them from the king\'s treasure and they march again.', 'The legions of {gov} refuse to march: a young officer, Publius Clodius, has told them they bleed for their general\'s riches. Mithridates is back in Pontus, and at Zela his men kill seven thousand Romans.'],
        scene: 'Winter quarters at Nisibis, and men muttering round the fires.',
        world: [{}, { stability: -3 }],
        orders: 'The army has wintered two years at the end of the world, and an officer is telling the men that their general\'s mules carry the gold they bled for.',
        choices: [
          { label: 'Share the king\'s treasure with the men.', stat: 'stewardship', diff: 10, money: -20_000, good: 'Paid, they march.', bad: 'They take the money and still will not march.' },
          { label: 'Arrest the agitator.', stat: 'intrigue', diff: 11, good: 'Without him the mutiny dies.', bad: 'The men hide him, and hate you for trying.' },
        ],
      },
      {
        id: 'lycus', title: 'The Lycus', at: 5, year: -66, gate: 75, history: 'won', odds: 0.7, swing: [100, -12], final: true, npcGeneral: 'Pompey',
        news: ['By the Lycus {gov} falls on the king\'s camp by night with the moon behind him, and the king\'s archers shoot at shadows. Mithridates flees north to the Bosporus, and Tigranes comes on foot to the Roman camp to lay his diadem at the general\'s feet. It is given back to him.', 'The king slips away into the mountains of Lesser Armenia, and the war drags on.'],
        scene: 'A night march along the Lycus, the moon low behind the column.',
        world: [{ stability: 3, treasury: 2_000_000 }, { stability: -2 }],
        orders: 'The king is retreating east by night along the Lycus, and Tigranes\' son has come over to you. The old King of Kings wants terms.',
        // lost by the Lycus in this game, the king makes for Colchis by the mountain road he took in history after it
        // (Appian, Mithridatic Wars 101; Plutarch, Pompey 32), and is caught in its passes
        again: {
          title: 'The Road to Colchis',
          orders: 'The king beat off your attack by the Lycus and took the mountain road toward Colchis and the sea. You have caught his rearguard where the road climbs into the passes, with his baggage strung out on the slope above. The old King of Kings still wants terms.',
          scene: 'A mountain pass at first light, the king\'s baggage strung along the road above you.',
          choices: [
            { label: 'Storm the pass at first light.', stat: 'martial', diff: 12, good: 'The rearguard breaks on the slope, and the king escapes with a few horsemen.', bad: 'The pass holds, and the king\'s army climbs away into the mountains.' },
            { label: 'Treat with Tigranes and cut the king off from Armenia.', stat: 'oratory', diff: 10, good: 'Tigranes lays his diadem at your feet and you give it back: the king has nowhere left to run.', bad: 'Tigranes haggles, and the king slips away.' },
          ],
          news: ['In the passes on the road to Colchis {gov} falls on the king\'s rearguard and scatters his army. Mithridates flees north to the Bosporus with a few hundred horse, and Tigranes comes on foot to the Roman camp to lay his diadem at the general\'s feet. It is given back to him.', 'The king holds the passes on the road to Colchis and is gone into the mountains with his army whole.'],
        },
        choices: [
          { label: 'Attack by night, with the moon behind you.', stat: 'martial', diff: 12, good: 'His camp is taken in the dark, and the king escapes with a few horsemen.', bad: 'The night attack loses its way in the hills.' },
          { label: 'Treat with Tigranes and cut the king off from Armenia.', stat: 'oratory', diff: 10, good: 'Tigranes lays his diadem at your feet and you give it back: the king has nowhere left to run.', bad: 'Tigranes haggles, and the king slips away.' },
        ],
      },
    ],
  },
  {
    id: 'gaul', name: 'the Gallic tribes', title: 'The Conquest of Gaul', province: 'gallia_transalpina', from: -58, to: -56, chance: 1, strength: 72, severity: 3,
    // the Britons had sent help to Rome's enemies in almost every Gallic war, so Caesar crossed to them in 55 BC; they
    // fought him again in 54 BC until Cassivellaunus gave hostages and a tribute (Caesar, Gallic War 4.20–36, 5.8–23)
    allies: [{ power: 'britons', from: -55, month: 7, to: -54, after: 'sambre', how: 'The Britons have sent help to the Gauls in one war after another, and now they have put the Roman envoy in chains: Rome is at war with the Britons.', source: 'Caesar, Gallic War 4.20–36, 5.8–23' }],
    intro: 'The Helvetii have burned their own towns and are marching west, a whole people looking for new land, and Gaul is in turmoil. To an ambitious governor with legions, all Gaul lies open: rich, divided and unconquered.',
    // History's day (Round 481): the Helvetii, the Sambre and the crossing to Britain, won (Caesar, Gallic War 1.2–29,
    // 2.19–28, 4.20–38); the rising and Gergovia, lost (7.1–5, 7.36–53); Alesia, won (7.68–90).
    chapters: [
      {
        id: 'helvetii', title: 'The Helvetii', at: 0, year: -58, history: 'won', odds: 0.6, swing: [15, -10],
        news: ['{gov} wrecks the migrating Helvetii at Bibracte and sends the survivors home.', 'The Helvetii break through the Roman lines and pour into Gaul.'],
        scene: 'A whole people on the march: wagons, cattle and warriors as far as you can see.',
        orders: 'The Helvetii ask permission to cross Roman land. You have one legion and a river.',
        choices: [
          { label: 'Wall the river and refuse them.', stat: 'stewardship', diff: 9, good: 'Nineteen miles of wall, and they cannot cross.', bad: 'They find a ford.' },
          { label: 'Let them cross and catch them on the march.', stat: 'martial', diff: 11, good: 'You catch them at Bibracte.', bad: 'They turn on you at Bibracte.' },
        ],
      },
      {
        id: 'sambre', title: 'The Sambre', at: 2, year: -57, history: 'won', odds: 0.55, swing: [20, -15],
        news: ['On the Sambre, the Nervii surprise the army of {gov} while it is building camp. It is saved by the general himself, with a shield taken from a soldier.', 'On the Sambre, the Nervii catch the army of {gov} unprepared, and two legions are cut off and destroyed.'],
        scene: 'Building the camp when the Nervii burst out of the woods. No time to form up; fight where you stand.',
        world: [{}, { militaryStrength: -6 }],
        orders: 'The army is building its camp when the Nervii burst out of the woods.',
        choices: [
          { label: 'Grab a shield and go to the front rank.', stat: 'martial', diff: 10, good: 'Your presence steadies the line.', bad: 'You are nearly killed, and the line wavers.' },
          { label: 'Bring up the legion from the baggage.', stat: 'learning', diff: 10, good: 'The tenth legion arrives at the run.', bad: 'The reserves come too late.' },
        ],
      },
      {
        // he sailed at the end of August, after the envoys of July (data/firstContact.ts; Caesar, Gallic War 4.20-23, 4.28-29)
        id: 'britannia', title: 'Beyond the Ocean', at: 3, year: -55, month: 7, history: 'won', odds: 0.5, swing: [10, -5],
        news: ['{gov} crosses the Ocean to Britannia. Rome declares twenty days of thanksgiving.', 'The fleet of {gov} is wrecked by a storm in the Ocean.'],
        scene: 'Grey sea, cliffs, and painted warriors on the beach. The eagle-bearer jumps first.',
        world: [{ stability: 2 }, {}],
        orders: 'No Roman army has ever crossed the Ocean. The glory would be immortal; the risk is real.',
        choices: [
          { label: 'Cross to Britannia.', stat: 'martial', diff: 11, good: 'You land among the painted warriors. Rome is amazed.', bad: 'Storms wreck half the fleet.' },
          { label: 'Bridge the Rhine instead.', stat: 'learning', diff: 10, good: 'Ten days to bridge the Rhine. The Germans flee.', bad: 'The river takes the bridge.' },
        ],
      },
      {
        id: 'revolt', title: 'The Great Revolt', at: 5, year: -52, history: 'lost', odds: 0.45, swing: [10, -20],
        news: ['All Gaul rises under a young Arvernian king, but {gov} keeps the legions together through the winter.', 'All Gaul rises under a young Arvernian king. At Gergovia, the army of {gov} is thrown back from the walls.'],
        scene: 'Every tribe at once. Roman traders murdered at Cenabum; the legions scattered in winter quarters.',
        world: [{}, { stability: -3 }],
        orders: 'All Gaul has risen at once, and your legions are scattered in winter quarters.',
        choices: [
          { label: 'Cross the snowbound mountains to reach them.', stat: 'martial', diff: 10, good: 'You appear among your legions before the Gauls believe it possible.', bad: 'The snows cut you off for weeks.' },
          { label: 'Hold your allies with hostages and gold.', stat: 'intrigue', diff: 10, good: 'The tribes waver.', bad: 'Even your allies rise.' },
        ],
      },
      {
        id: 'alesia', title: 'Alesia', at: 6, year: -52, month: 8, gate: 70, history: 'won', odds: 0.6, swing: [100, -15], wall: true, final: true,
        news: ['At Alesia, {gov} besieges the Gallic king inside a double ring of walls and breaks the relieving army outside. The king rides out and lays his arms at the general\'s feet. Gaul is Roman.', 'The relieving army breaks the lines at Alesia; Gaul is still free.'],
        npcNews: ['At Alesia, Caesar has shut Vercingetorix up inside a double ring of walls and broken the great army that came to save him. The king of the Arverni has ridden out and laid his arms at Caesar\'s feet. Gaul is Roman.', 'The army of all Gaul has broken Caesar\'s lines at Alesia, and Vercingetorix has come out to meet it. Gaul is still free.'],
        scene: 'Two walls, one facing in and one facing out. A quarter of a million Gauls coming to break them.',
        world: [{ stability: 4, treasury: 2_000_000 }, { stability: -3 }],
        orders: 'The Gallic king is shut up in Alesia, and the whole of Gaul is marching to relieve him.',
        choices: [
          { label: 'Build a second wall facing outward.', stat: 'stewardship', diff: 10, good: 'Behind your double wall, you break both armies.', bad: 'The outer wall is not ready in time.' },
          { label: 'Lead the reserve yourself, in your scarlet cloak.', stat: 'martial', diff: 11, good: 'Your cloak is seen at the breach, and the line holds.', bad: 'The breach widens.' },
        ],
      },
    ],
  },
];


HIST_WARS.push(
  {
    id: 'hannibal', name: 'Hannibal of Carthage', title: 'The War with Hannibal', province: 'italia', from: -218, to: -218, breaks: 3, chance: 1, strength: 85, severity: 3,
    // the Boii and Insubres rise as Hannibal comes and fight Rome until Mago is recalled, 203 BC (Polybius 3.40, 3.67;
    // Livy 21.25, 23.24, 30.18–19); Philip V swears alliance with Hannibal in 215 BC and fights Rome until the peace of
    // Phoenice, 205 BC (Polybius 7.9; Livy 23.33–39, 29.12); Syracuse goes over to Carthage under Hieronymus and holds out
    // against Marcellus under Hippocrates and Epicydes until 212 BC (Polybius 7.2–5, 8.3–7; Livy 24.6–7, 24.21–39,
    // 25.23–31: R471, data/powersGraecia.ts; data/foreignNews.ts tells it in its year)
    allies: [
      { power: 'gauls', from: -218, to: -203, source: 'Polybius 3.40, 3.67; Livy 21.25, 23.24, 30.18–19' },
      { power: 'macedon', from: -215, to: -205, source: 'Polybius 7.9; Livy 23.33–39, 29.12' },
      { power: 'syracuse', from: -214, to: -212, source: 'Polybius 7.2–5, 8.3–7; Livy 24.6–7, 24.21–39, 25.23–31' },
    ],
    // read by those whose life began before it (R879): Livy 21.17-18 and Polybius 3.33, 3.40 (the toga of Fabius at
    // Carthage; one consul for Spain and one for Africa)
    intro: 'Saguntum is a heap of stones. An envoy stood up in the Senate at Carthage, took hold of his toga, and said that he had peace in it and war, and which would they like? "Whichever you please," they said. So he let go of it, and it was war.\n\nThe other side has one general, called Hannibal. He is twenty-nine years old, and a very long way off.',
    where: 'One consul has been given Spain, and the other Africa, and that is where the war will be fought. Everybody is quite sure of it.',
    // History's day (Round 481): the Trebia, Trasimene and Cannae, lost (Polybius 3.72–74, 3.82–84, 3.113–117; Livy
    // 21.54–56, 22.4–7, 22.44–50); the Delayer, the Metaurus and Zama, won (Polybius 3.89–90, 11.1–3, 15.9–16; Livy
    // 22.12–18, 27.43–51, 30.29–35).
    chapters: [
      {
        id: 'trebia', title: 'The Trebia', at: 0, year: -218, month: 11, history: 'lost', odds: 0.25, swing: [10, -20],
        news: ['On the Trebia Hannibal\'s trap closes on nothing: {gov} brings the army off whole.', 'On the Trebia, the army of {gov} wades a freezing river at dawn, unfed, into Hannibal\'s trap. Two thirds of it never come back.'],
        scene: 'Winter dawn. You are ordered across a freezing river without breakfast, toward an enemy who has eaten and oiled himself by his fires.',
        world: [{}, { stability: -4, militaryStrength: -6 }],
        orders: 'Hannibal\'s Numidians are taunting your camp across the freezing Trebia. Your officers are hot for battle. Your colleague wants to wait.',
        choices: [
          { label: 'Wait for spring, and for your colleague.', stat: 'learning', diff: 9, good: 'Hannibal\'s trap closes on nothing.', bad: 'Your men see it as cowardice; Hannibal ravages the countryside.' },
          { label: 'Cross and attack.', stat: 'martial', diff: 14, good: 'Against all expectation, you drive the Carthaginians from the field.', bad: 'His hidden cavalry falls on your rear.' },
        ],
      },
      {
        id: 'trasimene', title: 'Lake Trasimene', at: 1, year: -217, month: 5, history: 'lost', odds: 0.25, swing: [10, -25],
        news: ['At Lake Trasimene the scouts of {gov} find Hannibal in the mist, and his ambush fails.', 'In the mist on the shore of Lake Trasimene, Hannibal ambushes the army of {gov} on the march. The consul and fifteen thousand men die between the hills and the water.'],
        scene: 'A narrow road between hills and a lake, thick morning mist, and then the sound of an army coming down the slopes at once.',
        world: [{}, { stability: -6, militaryStrength: -8, plebUnrest: 5 }],
        orders: 'The road to Rome runs along Lake Trasimene between steep hills. The morning is thick with mist. Your scouts have seen nothing.',
        choices: [
          { label: 'Wait for the mist to lift and scout the hills.', stat: 'learning', diff: 9, good: 'Your scouts find his army hidden in the hills.', bad: 'Hannibal slips away and ravages Etruria.' },
          { label: 'March on through.', stat: 'martial', diff: 15, good: 'Your column is ready when the attack comes, and fights its way out.', bad: 'The mist hides an army.' },
        ],
      },
      {
        id: 'cannae', title: 'Cannae', at: 2, year: -216, month: 7, history: 'lost', odds: 0.25, swing: [20, -40],
        news: ['At Cannae Hannibal\'s wings never close, and {gov} brings the greatest army Rome ever raised away whole.', 'At Cannae, an army of eighty thousand is surrounded in an afternoon. Some forty-eight thousand are dead on the field, a consul and eighty senators among them, and thousands more are prisoners. Rome will never forget this day.'],
        scene: 'The biggest army Rome has ever sent out, deep in a hot plain. The enemy centre bends back before you; you push on, and the wings close.',
        world: [{ stability: 3 }, { stability: -12, militaryStrength: -15, plebUnrest: 8, treasury: -1_000_000 }],
        orders: 'You command the greatest army Rome has ever raised, eight legions and as many allies, on an open plain by Cannae. Hannibal\'s centre is thin and bulges toward you. It looks like an invitation.',
        choices: [
          { label: 'Refuse to attack the bulging centre; guard the wings.', stat: 'learning', diff: 12, good: 'You see the trap and do not walk into it.', bad: 'You hold back, and he outmanoeuvres you anyway.' },
          { label: 'Crush the centre with your mass.', stat: 'martial', diff: 18, good: 'Somehow, the centre breaks before the wings can close.', bad: 'The centre gives, the wings close, and the killing begins.' },
        ],
      },
      {
        // Fabius was consul again in 215 and 214 BC, before Capua (Livy 23.31, 23.39, 23.46, 24.9)
        id: 'delay', title: 'No Battle in Campania', at: 3, year: -215, history: 'won', odds: 0.7, swing: [15, -5],
        news: ['{gov} shadows Hannibal through the hills, never giving battle. Italy bleeds, but Rome endures, and the Latin towns stay loyal.', 'More of the allies of the south go over to Hannibal, and Rome has not the men to hold them.'],
        npcNews: ['Q. Fabius Maximus has the army again. He burns the farms of Campania around Hannibal\'s camp, keeps his own men on the hills and gives no battle, as he did before Cannae.', 'Q. Fabius Maximus has the army again and will not fight. Hannibal burns the farms of Campania under his eyes, and more of the towns of the south go over.'],
        scene: 'Endless marches in the hills, shadowing Hannibal\'s army and never fighting it. The men call the general "Hannibal\'s paedagogus": the slave who trails behind a schoolboy.',
        world: [{ alliesDiscontent: -4 }, { alliesDiscontent: 8 }],
        orders: 'After the disasters, the strategy is to shadow Hannibal and never fight him. The men hate it. The people hate it.',
        choices: [
          { label: 'Shadow him. Never give battle.', stat: 'stewardship', diff: 8, good: 'Hannibal starves while Rome rebuilds.', bad: 'He feeds his army on Italian farms all the same.' },
          { label: 'Strike at his foragers.', stat: 'martial', diff: 10, good: 'You bleed his army in a hundred small fights.', bad: 'He lures your detachments into ambushes.' },
        ],
      },
      {
        // Hasdrubal crossed the Alps in the spring of 207 BC and was beaten in the summer, after Nero's march north (Livy
        // 27.39, 27.43–51): the sources give the season, not the day, so the game fights it in June (Round 503). Before,
        // with only its year, it could come in March.
        id: 'metaurus', title: 'The Metaurus', at: 11, year: -207, month: 5, gate: 55, history: 'won', odds: 0.6, swing: [25, -10],
        npcGeneral: 'the consuls Claudius Nero and Livius Salinator',
        news: ['On the Metaurus, Hannibal\'s brother, marching to join him, is caught by {gov} and his army destroyed. Hannibal learns of it when his brother\'s head is thrown into his camp.', 'Hannibal\'s brother joins him in Italy with a fresh army.'],
        scene: 'A forced march of two hundred miles in six days, to fall on an army that does not know you are there.',
        world: [{ stability: 4 }, { stability: -4 }],
        orders: 'Hannibal\'s brother has crossed the Alps with a second army. A captured dispatch tells you where they plan to meet.',
        choices: [
          { label: 'Force-march north and catch the brother first.', stat: 'martial', diff: 10, good: 'You fall on him on the Metaurus.', bad: 'You arrive too late.' },
          { label: 'Hold Hannibal in the south.', stat: 'stewardship', diff: 10, good: 'Hannibal never learns his brother is coming.', bad: 'The two armies meet.' },
        ],
      },
      {
        id: 'zama', title: 'Zama', at: 16, year: -202, month: 9, gate: 75, history: 'won', odds: 0.65, swing: [100, -15], final: true,
        news: ['Rome carries the war to Africa. At Zama, Hannibal\'s elephants run down lanes left open in the Roman line, and his veterans die where they stand. Carthage sues for peace.', 'The invasion of Africa stalls; Hannibal is still undefeated.'],
        scene: 'Africa. Elephants coming at the line; the order to open lanes and let them through.',
        world: [{ stability: 8, treasury: 3_000_000, militaryStrength: 8 }, { stability: -3 }],
        orders: 'You have carried the war to Africa. Hannibal has been recalled to defend Carthage and faces you at Zama with eighty elephants.',
        // lost at Zama in this game, the army falls back on the winter camp by Utica, on the Bagradas (Castra Cornelia:
        // Livy 29.35, 30.3), and the last battle is fought there
        again: {
          title: 'The Bagradas',
          orders: 'Hannibal beat you on the plain by Zama, and you fell back down the valley of the Bagradas to the old camp by Utica, with the sea at your back. Masinissa\'s horsemen have found you again. Hannibal has followed with what is left of his elephants and the veterans of Italy, and offers battle under your rampart.',
          scene: 'Africa again: the valley of the Bagradas by the sea, the camp by Utica behind you and nowhere left to fall back to.',
          news: ['On the Bagradas below the camp by Utica, Hannibal\'s veterans break at last against the Roman line and Masinissa\'s horse. Carthage sues for peace.', 'Hannibal beats the Romans a second time on the Bagradas; the legions hold their camp by Utica and wait for the spring.'],
        },
        choices: [
          { label: 'Leave lanes in the line for the elephants.', stat: 'learning', diff: 9, good: 'The elephants run harmlessly through the lanes, and Hannibal\'s veterans are surrounded.', bad: 'The elephants smash the lanes closed.' },
          { label: 'Meet them head-on with javelins and trumpets.', stat: 'martial', diff: 12, good: 'The terrified beasts turn back on their own lines.', bad: 'The elephants break your first line.' },
        ],
      },
    ],
  },
  {
    // R526: the allies rose after Drusus was stabbed, in the autumn of 91 BC (Appian, Civil Wars 1.36–39; Velleius 2.14–15),
    // not in January: the war breaks out in October at the earliest, and only once Drusus is dead (it is not missed if he
    // lives into December: it waits for him into 90)
    id: 'social', name: 'the Italian allies', title: 'The Social War', province: 'italia', from: -91, to: -90, breaks: 9, chance: 1, strength: 75, severity: 3,
    when: (s) => !s.laws.some((l) => l.id === 'lex_civitate') && s.world.alliesDiscontent > 50 && !Object.values(s.people).some((p) => p.alive && p.hist === 'drusus'),
    intro: 'The tribune who promised the Italian allies Roman citizenship has been murdered in his own house. The allies who have fought Rome\'s wars for two hundred years without a vote have had enough. The Marsi, the Samnites and a dozen peoples have set up their own state, Italia, with its own senate and consuls. Rome\'s own allies, trained in Rome\'s own way of war, are marching on her.',
    // History's day (Round 481): Asculum and the consul killed by the Tolenus, lost (Appian, Civil Wars 1.38, 1.43); the
    // gift of citizenship and the last Samnites, won (Civil Wars 1.49, 1.53).
    chapters: [
      {
        id: 'asculum', title: 'The Massacre at Asculum', at: 0, year: -91, history: 'lost', odds: 0.3, swing: [6, -15],
        news: ['{gov} gets the Romans of Asculum out before the town rises.', 'At Asculum a praetor and every Roman in the town are massacred. The war has begun.'],
        scene: 'An enemy who wears the same armour, uses the same drill and shouts in Latin.',
        world: [{}, { stability: -5, alliesDiscontent: 8 }],
        orders: 'The allies are arming. The town of Asculum, full of Roman citizens, is about to rise.',
        choices: [
          { label: 'Negotiate with the Italian leaders.', stat: 'oratory', diff: 10, good: 'Some of the allies hold back to talk.', bad: 'They have heard Rome\'s promises before.' },
          { label: 'Strike first.', stat: 'martial', diff: 11, good: 'You crush the rising in its first towns.', bad: 'You drive the waverers into the revolt.' },
        ],
      },
      {
        id: 'consul_dead', title: 'A Consul Falls', at: 1, year: -90, month: 5, history: 'lost', odds: 0.45, swing: [12, -15],
        npcGeneral: 'The consul Rutilius Lupus',
        news: ['{gov} beats the Marsi in a hard fight on the river Tolenus.', 'On the river Tolenus a Roman consul is killed and his army routed. His body is carried back to Rome; the Senate orders that the dead be buried where they fell, so the people will not see how many.'],
        scene: 'A hard, bitter battle against men who were your comrades in the last war.',
        world: [{}, { stability: -5, militaryStrength: -5 }],
        orders: 'The Marsi hold the far bank of the river. Across the water are men who fought beside your legions in Spain and Africa.',
        choices: [
          { label: 'Fight.', stat: 'martial', diff: 11, good: 'The Marsi break.', bad: 'The river runs red with Romans.' },
          { label: 'Offer citizenship to any town that lays down its arms.', stat: 'oratory', diff: 10, good: 'Towns begin to come over.', bad: 'Only a few listen.' },
        ],
      },
      {
        id: 'citizenship', title: 'The Gift of Citizenship', at: 1, year: -90, gate: 40, history: 'won', odds: 0.75, swing: [30, -5],
        news: ['Rome gives way: citizenship is offered to every ally who has stayed loyal or lays down his arms. The revolt begins to fall apart.', 'The Senate refuses to bend, and the war spreads.'],
        scene: 'Heralds riding along the line shouting that any Italian who lays down his arms will be a Roman citizen.',
        against: 'The heralds have ridden along the line and shouted their offer. On the other side they beat on their shields until it cannot be heard, and then they come on.',
        world: [{ alliesDiscontent: -40, stability: 4 }, { alliesDiscontent: 10 }],
        orders: 'A law offering citizenship to the loyal allies, and to any who lay down their arms, is before the people. Your word could carry it.',
        choices: [
          { label: 'Back the law with all your authority.', stat: 'oratory', diff: 9, good: 'The law passes; the revolt splits.', bad: 'The diehards in the Senate block it for a year.' },
          { label: 'No concessions under arms.', stat: 'martial', diff: 13, good: 'You break them in the field first.', bad: 'The war becomes a war of extermination.' },
        ],
      },
      {
        id: 'samnium', title: 'The Last Samnites', at: 3, gate: 70, history: 'won', odds: 0.7, swing: [100, -10], final: true,
        news: ['The Samnite strongholds in the mountains fall, one after another. Only Nola still keeps its gates shut, with a Roman army in front of it. Italy is one nation of Roman citizens, at a terrible price.', 'The Samnites fight on in their mountains.'],
        scene: 'Mountain villages in Samnium, where the oldest enemies of Rome fight to the last man.',
        world: [{ stability: 3 }, { stability: -2 }],
        orders: 'Only the Samnites still fight, from the mountains where their ancestors sent a Roman army under the yoke at the Caudine Forks.',
        choices: [
          { label: 'Take the strongholds one by one.', stat: 'martial', diff: 10, good: 'The last Samnite town falls.', bad: 'The mountains swallow your columns.' },
          { label: 'Offer them the same terms as the others.', stat: 'oratory', diff: 10, good: 'Exhausted, they accept.', bad: 'They want nothing from Rome but her ruin.' },
        ],
      },
    ],
  },
  {
    id: 'spartacus', name: 'the slave army of Spartacus', title: 'The War of Spartacus', province: 'italia', from: -73, to: -72, chance: 1, strength: 70, severity: 3,
    intro: 'Seventy gladiators have broken out of a training school at Capua with kitchen knives and spits. Their leader is a Thracian named Spartacus. They are camped on the slopes of Vesuvius, and every runaway slave in Campania is joining them.',
    // History's day (Round 481): Vesuvius and the beaten consuls, lost (Plutarch, Crassus 9; Appian, Civil Wars
    // 1.116–117); the decimation and the Silarus, won (Crassus 10–11; Civil Wars 1.118–120).
    chapters: [
      {
        id: 'vesuvius', title: 'Down the Vines of Vesuvius', at: 0, year: -73, history: 'lost', odds: 0.35, swing: [8, -15],
        npcGeneral: 'The praetor Claudius Glaber',
        news: ['{gov} pens the gladiators on Vesuvius and starves them.', 'The gladiators climb down the cliffs of Vesuvius on ropes of wild vines and fall on the praetor\'s camp from behind. Half of Campania\'s slaves join them.'],
        scene: 'A camp at the foot of a mountain, the only path blocked. Then, at night, screaming from behind the camp.',
        world: [{}, { slaveUnrest: 10 }],
        orders: 'The slaves are trapped on Vesuvius. There is only one path down, and you hold it.',
        choices: [
          { label: 'Fortify the camp on every side.', stat: 'learning', diff: 9, good: 'When they come down the cliffs, you are waiting.', bad: 'They find the side you did not guard.' },
          { label: 'Wait for them to starve.', stat: 'stewardship', diff: 10, good: 'They come out to surrender.', bad: 'They do not starve. They climb.' },
        ],
      },
      {
        id: 'consuls_beaten', title: 'Consuls Beaten by Slaves', at: 1, year: -72, history: 'lost', odds: 0.35, swing: [10, -20],
        npcGeneral: 'The consul Gellius',
        news: ['{gov} beats a slave column in Picenum.', 'Both consuls are beaten by the slave army in Picenum. Spartacus makes Roman prisoners fight to the death as gladiators.'],
        scene: 'An army of slaves, better armed every month with Roman equipment, coming on in good order.',
        world: [{}, { stability: -6, slaveUnrest: 6 }],
        orders: 'Spartacus is marching north toward the Alps with seventy thousand people. He could leave Italy for good, or turn on Rome.',
        choices: [
          { label: 'Let him march north and out of Italy.', stat: 'intrigue', diff: 9, good: 'He leaves; the war is over without glory.', bad: 'He turns south again, laden with plunder.' },
          { label: 'Block the road north.', stat: 'martial', diff: 13, good: 'You hold the passes.', bad: 'He goes straight through you.' },
        ],
      },
      {
        id: 'decimation', title: 'The Decimation', at: 2, year: -72, history: 'won', odds: 0.65, swing: [15, -5],
        news: ['{gov} decimates the legions that ran from Spartacus, and the army fears its general more than the enemy.', 'The legions, terrified of the slave army, desert in hundreds.'],
        // Plutarch, Crassus 10; Appian, Civil Wars 1.118
        npcNews: ['The Senate has taken the war from the beaten consuls and given it to M. Licinius Crassus, praetor last year, with the power of a proconsul and six new legions. He begins with the cohorts that ran from Spartacus: one man in ten is clubbed to death by the others.', 'The Senate has taken the war from the beaten consuls and given it to M. Licinius Crassus with the power of a proconsul. His legions still run from the slave army and desert in hundreds.'],
        scene: 'The legion paraded unarmed. Every tenth man is pulled out to be clubbed to death by his comrades.',
        orders: 'Two of your legions ran from the slaves. The old punishment is decimation.',
        choices: [
          { label: 'Decimate them.', stat: 'martial', diff: 8, good: 'The army fears you more than Spartacus.', bad: 'The men hate you and fight badly.' },
          { label: 'Shame them: barley rations and tents outside the walls.', stat: 'oratory', diff: 9, good: 'They beg to wipe out their disgrace in battle.', bad: 'They slink off in the night.' },
        ],
      },
      {
        id: 'silarus', title: 'The Silarus', at: 2, year: -71, by: 3, gate: 70, history: 'won', odds: 0.7, swing: [100, -12], final: true,
        news: ['On the river Silarus, the slave army is destroyed. Spartacus dies cutting his way toward the Roman general. Six thousand prisoners are crucified along the Appian Way from Capua to Rome.', 'Spartacus breaks out of the trap in the toe of Italy.'],
        scene: 'The last battle of the slaves. Their leader kills his own horse before the fight, so he cannot run.',
        world: [{ slaveUnrest: -30, stability: 4 }, { slaveUnrest: 4 }],
        orders: 'Spartacus is trapped in the toe of Italy. Your ditch runs from sea to sea. He will try to break out.',
        // lost on the Silarus in this game, the slaves make for Brundisium and its ships as they meant to in history,
        // with Lucullus landing there and Pompey coming down from the north (Appian, Civil Wars 1.120; Plutarch, Crassus 11)
        again: {
          title: 'The Hills of Lucania',
          orders: 'Spartacus broke your line on the Silarus and went up into the hills of Lucania, making for Brundisium and its ships. Lucullus is landing at Brundisium ahead of him and Pompey is marching down from the north, and the slaves have turned to fight you before the net closes.',
          scene: 'A ridge in the hills of Lucania, the slaves\' fires on the crest above and their leader\'s horse killed before the line.',
          choices: [
            { label: 'Force the battle before Pompey comes to take the credit.', stat: 'martial', diff: 10, good: 'The slave army dies on the ridge.', bad: 'The slaves slip away along the ridges in the night.' },
            { label: 'Hold the passes and let Lucullus close the road to Brundisium.', stat: 'stewardship', diff: 10, good: 'With every road shut, Spartacus turns and fights where you chose.', bad: 'The passes are too many to hold, and he gets through.' },
          ],
          news: ['In the hills of Lucania the slave army is destroyed. Spartacus dies cutting his way toward the Roman general. Six thousand prisoners are crucified along the Appian Way from Capua to Rome.', 'Spartacus breaks away again into the hills of Lucania, and the slaves\' fires burn on another ridge.'],
        },
        choices: [
          { label: 'Hold the ditch and force a battle.', stat: 'martial', diff: 10, good: 'The slave army dies on the Silarus.', bad: 'He breaks through in a snowstorm.' },
          { label: 'Bribe the pirates not to ferry him to Sicily.', stat: 'intrigue', diff: 9, good: 'The pirates sail away, and he has nowhere to go.', bad: 'The pirates take his money and yours.' },
        ],
      },
    ],
  },
  {
    id: 'sertorius', name: 'Sertorius and the Spanish rebels', title: 'The Sertorian War', province: 'hispania_citerior', from: -80, to: -79, chance: 0.6, strength: 66, severity: 3,
    // R526: Sertorius' war is his: not while he is dead, in exile or fled, nor under a First Citizen (engine/timeline.ts)
    when: (s) => s.era !== 'principate' && actsAsHistory(s, 'sertorius'),
    intro: 'Quintus Sertorius, the last of Marius\' generals, has gone to Spain and will not lay down his arms to Sulla\'s Republic. The Lusitanians follow him like a king; he has a Senate of Roman exiles at Osca, a school for the sons of Spanish chiefs, and a white fawn that the tribesmen believe brings him messages from Diana.',
    // History's day (Round 481): the White Fawn's first victories and Lauro, lost (Plutarch, Sertorius 11–13, 18); the
    // Sucro and the dinner at Osca, won (Sertorius 19–21, 26–27; Appian, Civil Wars 1.110–115).
    chapters: [
      {
        id: 'fawn', title: 'The White Fawn', at: 0, history: 'lost', odds: 0.35, swing: [8, -15],
        news: ['{gov} holds the Ebro line against the rebels.', 'Sertorius beats a Roman army in the hills and vanishes before the next one arrives. The tribes flock to him.'],
        scene: 'A column in a narrow valley. No enemy in sight for a week, then javelins from every ridge at once.',
        world: [{}, { stability: -3 }],
        orders: 'Sertorius will not fight a pitched battle. He raids your supply columns and disappears into the hills.',
        choices: [
          { label: 'Guard the convoys and advance slowly.', stat: 'stewardship', diff: 9, good: 'Your army eats; his does not.', bad: 'The convoys are ambushed all the same.' },
          { label: 'Chase him into the mountains.', stat: 'martial', diff: 12, good: 'You catch his rearguard at a ford.', bad: 'He leads you a dance through the sierras and strikes when you are strung out.' },
        ],
      },
      {
        id: 'lauro', title: 'Lauro', at: 2, year: -76, history: 'lost', odds: 0.35, swing: [10, -20],
        news: ['{gov} relieves Lauro before Sertorius can take it.', 'Sertorius takes Lauro under the eyes of a Roman relief army, which can only watch the town burn. "Sulla\'s pupil," he says of its general, "needs a beating to teach him."'],
        scene: 'A town on a hill burning, and the legions drawn up on the plain, unable to move.',
        against: 'A town on a hill with the siege lines round it, and the legions going up the slope at them, between two woods that somebody has remembered to search.',
        world: [{}, { stability: -4 }],
        orders: 'Sertorius is besieging Lauro. You can march straight in to relieve it, or take the high ground first.',
        choices: [
          { label: 'Seize the hill above the town first.', stat: 'learning', diff: 10, good: 'You hold the hill and the siege is broken.', bad: 'He wanted you on the hill: you are surrounded.' },
          { label: 'March straight to the walls.', stat: 'martial', diff: 11, good: 'You break the siege lines.', bad: 'You walk into his ambush.' },
        ],
      },
      {
        id: 'sucro', title: 'The Sucro', at: 4, year: -75, gate: 40, history: 'won', odds: 0.55, swing: [20, -10],
        news: ['On the Sucro the rebels are fought to a standstill, and the Spanish tribes begin to tire of the war.', 'A drawn battle on the Sucro. Both armies limp away.'],
        scene: 'A battle at dusk on a river bank, both wings broken and both centres holding.',
        orders: 'Sertorius has accepted battle at last, on the river Sucro. Your colleague\'s army is a day away.',
        choices: [
          { label: 'Wait for your colleague.', stat: 'intrigue', diff: 9, good: 'Two armies against one: he gives ground.', bad: 'He attacks before your colleague arrives.' },
          { label: 'Fight now and take the glory.', stat: 'martial', diff: 12, good: 'You drive his wing into the river.', bad: 'You are wounded and your line breaks.' },
        ],
      },
      {
        id: 'perperna', title: 'A Dinner at Osca', kills: 'sertorius', at: 6, year: -73, gate: 70, history: 'won', odds: 0.75, swing: [100, -10], final: true,
        news: ['At a banquet in Osca, Sertorius is stabbed by his own lieutenant Perperna. Perperna is beaten in his first battle and executed; Spain submits.', 'The rebels hold out another year in the mountain towns.'],
        scene: 'Letters, secret meetings, and a rebel officer who has had enough of his general.',
        against: 'A rebel officer was to have come over tonight, with his men. Nobody comes. Toward morning something does, and it is Sertorius.',
        orders: 'Perperna, Sertorius\' second-in-command, sends word that he would welcome a pardon. He also offers you the letters of half the Senate who wrote to Sertorius.',
        choices: [
          { label: 'Promise him a pardon and wait.', stat: 'intrigue', diff: 9, good: 'Sertorius dies at a dinner. Perperna\'s army breaks at the first charge.', bad: 'Perperna loses his nerve.' },
          { label: 'Burn the letters unread, as Pompey did.', stat: 'oratory', diff: 8, good: 'Rome hears that you would not use them, and honours you for it.', bad: 'Your enemies say you read them first.' },
        ],
      },
    ],
  },
  {
    // Josephus, Jewish War 2.284–555 (Florus and the Temple treasury, the sacrifice for Caesar stopped, Cestius Gallus routed
    // at Beth Horon, AD 66), 3.1–8 (Vespasian given the war, 67), 3.141–408 (Jotapata), 4.1–83 (Gamala), 5–6 (Jerusalem,
    // April to September 70), 7.252–406 (Masada, 73); Tacitus, Histories 5.1–13. The province is Syria, whose legate
    // answers for Judaea. The Roman war begins with Vespasian's first campaign (67); the revolt of 66 is its intro.
    id: 'jewish', name: 'the Jewish rebels', when: (s) => s.era === 'principate', title: 'The Jewish War', province: 'syria', from: 67, to: 68, chance: 1, strength: 66, severity: 3,
    intro: 'Judaea has risen. The procurator Gessius Florus took seventeen talents from the Temple treasury, the priests stopped the daily sacrifice offered for Caesar, and when the legate of Syria, Cestius Gallus, marched on Jerusalem he was routed in the pass of Beth Horon and lost his siege train. Three legions are marching on Galilee.',
    // History's day (Round 481): the towns of Galilee, Jerusalem and Masada, all won (Josephus, Jewish War 3.141–4.83,
    // 6.392–407, 7.252–406).
    chapters: [
      {
        id: 'towns', title: 'The Rebel Towns', at: 0, year: 67, history: 'won', odds: 0.6, swing: [12, -10], wall: true,
        news: ['{gov} takes the rebel towns of Galilee one by one; only Jerusalem and the desert fortresses are left.', 'The rebel towns of Galilee hold out behind their walls, and {gov} loses a summer before them.'],
        npcGeneral: 'Vespasian',
        npcNews: ['Vespasian takes the rebel towns one by one: Jotapata after a siege of forty-seven days, where the rebel general Josephus is taken alive and tells him he will be emperor, then Gamala on its ridge. Jerusalem, the valley of the Jordan and the desert fortresses are left.', 'The rebel towns hold out. At Gamala the legions break in through a breach and are driven out again over their own dead, and Vespasian loses a summer before the walls.'],
        scene: 'A town on a hill, its walls black with the boiling oil poured on the ramp, and slingers on the towers who never miss.',
        world: [{}, { stability: -2 }],
        orders: 'The rebels of Galilee have shut themselves up in their walled hill towns. Your engineers say each will take a summer.',
        choices: [
          { label: 'Build ramps and storm them one by one.', stat: 'martial', diff: 10, good: 'The towns fall one after another.', bad: 'The defenders burn the ramps as fast as you build them.' },
          { label: 'Offer terms to any town that opens its gates.', stat: 'oratory', diff: 9, good: 'Sepphoris and Tiberias open their gates; the rest are taken by storm.', bad: 'Your heralds are shot down from the walls.' },
        ],
      },
      {
        id: 'jerusalem', title: 'The Siege of Jerusalem', at: 2, year: 70, month: 8, history: 'won', odds: 0.55, swing: [20, -15], wall: true,
        news: ['Jerusalem falls to {gov} after a siege of five months. The Temple burns, and its treasures are carried off for the triumph.', 'Jerusalem falls to {gov} at last, after five months of famine and slaughter, and the Temple burns; but the legions are bled white, and the last rebels hold out in the fortresses of the desert.'],
        npcGeneral: 'Titus',
        npcNews: ['Jerusalem falls to Titus after a siege of five months. The Temple burns. Its treasures will be carried in his triumph, and the spoils will build an amphitheatre in Rome.', 'Jerusalem falls to Titus at last, after five months of famine and slaughter, and the Temple burns; but the legions are bled white, and the last rebels hold out in the fortresses of the desert.'],
        scene: 'Three walls, one behind another, and beyond the last the Temple on its mount, white and gold. The deserters who reach the lines are skin and bone.',
        world: [{ stability: 3 }, { militaryStrength: -4 }],
        orders: 'The city is starving, but its defenders will not treat. Your engineers want to wall it in and wait; your officers want the assault.',
        choices: [
          { label: 'Wall the city in and let hunger fight for you.', stat: 'stewardship', diff: 9, good: 'Your wall rings the city in three days; it starves, and falls.', bad: 'The city falls in the end, but the summer is lost and the army sickens in the lines.' },
          { label: 'Storm the walls.', stat: 'martial', diff: 11, good: 'The rams break the walls one after another, and the city is yours.', bad: 'The city is yours at last, after assault upon assault, and the Temple burns before you can save it.' },
        ],
      },
      {
        id: 'masada', title: 'Masada', at: 5, year: 73, history: 'won', odds: 0.7, swing: [100, -10], final: true,
        news: ['{gov} builds a ramp against the rock of Masada and breaks the wall. Inside, the defenders have killed their wives, their children and themselves. The Jewish War is over.', 'The defenders of Masada burn the ramp of {gov}, and the rock holds out another season.'],
        npcGeneral: 'Flavius Silva',
        npcNews: ['Flavius Silva builds a ramp against the rock of Masada and breaks the wall. Inside, nine hundred and sixty men, women and children have died by their own hands rather than be taken. The Jewish War is over.', 'The defenders of Masada burn the ramp of Flavius Silva, and the rock holds out another season.'],
        scene: 'A rock in the desert above the Dead Sea, a camp on every side, and a ramp of earth and timber creeping up the western face.',
        world: [{ stability: 2 }, {}],
        orders: 'The last rebels hold Masada, a rock with a palace on top and food for years. Your engineers propose a ramp up the western spur.',
        choices: [
          { label: 'Build the ramp and bring up the ram.', stat: 'stewardship', diff: 9, good: 'The ramp reaches the wall, and the ram breaks it.', bad: 'The ramp slides in the winter rain.' },
          { label: 'Fire the inner wall of timber and earth.', stat: 'martial', diff: 10, good: 'The wind turns, and the wall burns to the ground.', bad: 'The wind turns back on your own engines.' },
        ],
      },
    ],
  },
  {
    id: 'batavi', name: 'Julius Civilis and the Batavians', when: (s) => s.era === 'principate', title: 'The Batavian Revolt', province: 'gallia_transalpina', from: 69, to: 69, breaks: 7, chance: 1, strength: 64, severity: 3,
    intro: 'While Romans fight Romans for the purple, Julius Civilis, a one-eyed Batavian prince who has served Rome for twenty-five years, has called his people to arms on the Rhine. He says he is fighting for Vespasian. Nobody believes him. The legions at Vetera are besieged, and the Gauls talk of an empire of their own.',
    // History's day (Round 481): Vetera, lost (Tacitus, Histories 4.59–60); Cerialis on the Rhine, won (Histories
    // 5.14–26).
    chapters: [
      {
        id: 'vetera', title: 'The Siege of Vetera', npcGeneral: 'Munius Lupercus', at: 0, year: 70, month: 2, history: 'lost', odds: 0.35, swing: [8, -20],
        npcNews: ['Under Munius Lupercus, the starving garrison of Vetera lasts the winter on its horses, its mules and then the grass between the stones, and surrenders in March. The long defence has bought Rome time to gather a relief army.', 'Vetera falls. Its starving garrison surrenders and is massacred on the march. Two legions swear allegiance to an "Empire of the Gauls".'],
        news: ['{gov} holds Vetera through the winter.', 'Vetera falls. Its starving garrison surrenders and is massacred on the march. Two legions swear allegiance to an "Empire of the Gauls".'],
        scene: 'A legionary fortress under siege, eating its horses, watching siege towers built by men Rome trained.',
        world: [{}, { stability: -6, militaryStrength: -5 }],
        orders: 'Vetera has a month of food left. The relief column is half-trained recruits.',
        choices: [
          { label: 'March to Vetera now with what you have.', stat: 'martial', diff: 12, good: 'You break through to the fortress.', bad: 'The recruits break at the first Batavian charge.' },
          { label: 'Send gold to the Germans across the Rhine to stay home.', stat: 'intrigue', diff: 10, good: 'Civilis\' allies melt away.', bad: 'They take the gold and come anyway.' },
        ],
      },
      {
        id: 'cerialis', title: 'Cerialis on the Rhine', npcGeneral: 'Petillius Cerialis', at: 1, year: 70, month: 7, gate: 50, history: 'won', odds: 0.65, swing: [100, -12], final: true,
        news: ['At Vetera, on ground flooded by the Batavians themselves, the legions of Petillius Cerialis win a two-day battle. Civilis asks for terms; the Batavians return to their old alliance.', 'Civilis slips away into the marshes of the Rhine delta.'],
        scene: 'A battle in water up to the knees, the Batavians tall and at home in it, the legions slowly giving ground — and then not.',
        world: [{ stability: 3 }, {}],
        orders: 'Civilis has flooded the plain before Vetera. A Batavian deserter offers to show you a ford.',
        choices: [
          { label: 'Trust the deserter and turn their flank.', stat: 'intrigue', diff: 9, good: 'Your cavalry splashes across the ford and takes them in the rear.', bad: 'The ford is a trap.' },
          { label: 'Fight it out in the water.', stat: 'martial', diff: 11, good: 'On the second day the Batavians break.', bad: 'The water drowns more Romans than Batavians.' },
        ],
      },
    ],
  },
  {
    // Crassus, consul in 55 BC, reached Syria in 54, crossed the Euphrates that summer, took the towns of Mesopotamia and
    // went back to winter in Syria; the next spring he marched again, and was destroyed near Carrhae in June 53 (Plutarch,
    // Crassus 16-17, 31; Dio 40.12-13, 40.27; Ovid, Fasti 6.465-468). The war begins in 54 BC in every game whose Republic
    // is not already at war with itself (engine/histwars.ts startHistWars), and Carrhae keeps its month. In a game where
    // it never breaks out, what history dates by the battle keeps the battle's date: the wedding at the Armenian court
    // after June 53 BC (data/alliances.ts pacorus_wedding `after`), Crassus' death in 53 BC (data/contemporaries.ts).
    id: 'carrhae', name: 'the Parthians', title: 'The Parthian War', province: 'syria', from: -54, to: -54, chance: 1, strength: 75, severity: 3,
    intro: 'The governor of Syria wants a war to match his rivals\' glory, and the Parthian empire beyond the Euphrates, with its gold and its horse archers, is the obvious target. There is no reason for this war except ambition.',
    // History's day (Round 481): the road into the desert and Carrhae, both lost (Plutarch, Crassus 21–31; Dio 40.20–27).
    chapters: [
      {
        id: 'desert', title: 'Into the Desert', at: 0, year: -54, history: 'lost', odds: 0.4, swing: [10, -10],
        news: ['{gov} follows the river and keeps his army supplied.', 'An Arab guide leads the army of {gov} away from the river into the open desert.'],
        // the first campaign, of 54 BC (Plutarch, Crassus 17; Dio 40.12-13): the guide and the desert are the next spring's
        npcNews: ['{gov} crosses the Euphrates, takes the towns on the far bank and keeps his army supplied from the river.', '{gov} crosses the Euphrates, leaves garrisons in a few Greek towns, and goes back to Syria to weigh the treasures of its temples. The Parthians have until the next spring to make ready.'],
        npcGeneral: 'Crassus',
        scene: 'Sand, heat and no water, and on the horizon, always, the horsemen.',
        orders: 'An Arab chieftain offers to guide you across the desert by the short road to the Parthian heartland. Your quaestor advises keeping to the river.',
        choices: [
          { label: 'Keep to the river.', stat: 'learning', diff: 8, good: 'Slow, but your army is fed and watered.', bad: 'The Parthians burn the crops along the river.' },
          { label: 'Take the short road.', stat: 'intrigue', diff: 12, good: 'The guide is honest.', bad: 'The guide is in Parthian pay.' },
        ],
      },
      {
        id: 'carrhae', title: 'Carrhae', at: 1, year: -53, month: 5, history: 'lost', odds: 0.25, swing: [100, -40], final: true,
        news: ['Near Carrhae, {gov} forms a hollow square and marches the army back to the river under the arrows. The Parthians, out of arrows, turn for home.', 'Near Carrhae, the Parthian horse archers, resupplied with arrows by a camel train, shoot the Roman army to pieces. {gov} brings a remnant back across the Euphrates; seven eagles are carried off to Parthia.'],
        npcNews: ['Near Carrhae, {gov} forms a hollow square and marches the army back to the river under the arrows. The Parthians, out of arrows, turn for home.', 'Near Carrhae, the Parthian horse archers, resupplied with arrows by a camel train, shoot the Roman army to pieces. The general is killed at a parley. Seven eagles are carried off to Parthia.'],
        scene: 'Arrows from every side, all day, from horsemen you can never catch. Then a camel train arrives with more arrows.',
        world: [{ stability: 3 }, { stability: -8, militaryStrength: -12 }],
        orders: 'The Parthian horse archers ride around your army, shooting. Your cavalry charges and is destroyed. Your men are dying where they stand.',
        choices: [
          { label: 'Form a hollow square and march for the river.', stat: 'martial', diff: 12, good: 'The square holds, all the way to the river.', bad: 'The square holds, and the arrows keep coming.' },
          { label: 'Accept their invitation to parley.', stat: 'intrigue', diff: 14, good: 'You smell the treachery and use the parley to slip away.', bad: 'The parley is a trap.' },
        ],
      },
    ],
  },
  {
    // fought from Moesia, where Trajan's army crossed the Danube and Apollodorus built the bridge at Drobeta (Dio 68.13)
    id: 'dacia', name: 'King Decebalus of Dacia', when: (s) => s.era === 'principate', title: 'The Dacian War', province: 'moesia', from: 101, to: 101, breaks: 0, chance: 1, strength: 72, severity: 3,
    intro: 'King Decebalus of Dacia has humiliated Rome once already: a Roman army destroyed, a Roman emperor paying him subsidies. His kingdom beyond the Danube is full of gold mines and mountain fortresses. The Princeps has decided that Dacia will be Roman.',
    // Dio's order is the clock, one chapter to a campaigning season as a war without you runs (engine/histwars.ts
    // chapterDue): Tapae in 101 (Dio 68.8); the winter raid over the frozen river into Moesia, the last fighting before
    // Decebalus begs for peace in 102 (Dio 68.9; his envoys before the Senate wait for it: engine/romeVisitors.ts); the
    // peace broken and the stone bridge in 105 (Dio 68.10.3–4, 68.13); Sarmizegetusa and his death in 106 (Dio 68.14),
    // the January before which Dacia is not yet "a kingdom no longer" (engine/foreign.ts foreignYearly).
    // Two wars, not one (Round 479): the first ends with the peace of autumn 102, when Decebalus came before Trajan,
    // threw away his arms and took his terms, and a garrison was left at Sarmizegetusa (Dio 68.9.4–7); Trajan was home
    // for his triumph that December. The Senate declared Decebalus an enemy again for breaking the terms (Dio 68.10.3–4),
    // and the second war breaks out in January 105, so that it burns before Trajan leaves Rome on 4 June (Fasti Ostienses;
    // data/itinera.ts it_dacicus2) and the legate of Moesia's offer of a tribune's place still finds it in the spring
    // (engine/bellumDacicum.ts). In between, Dacia is at peace with Rome (data/peaces.ts trajan_decebalus).
    truce: {
      after: 'winter_raid', year: 102, month: 8, again: 105,
      made: 'King Decebalus has come out to the Roman camp, thrown his arms away and bowed to the ground, and taken Rome\'s terms: he gives back the land he took, and a Roman garrison stays behind at Sarmizegetusa.',
      title: 'The Second Dacian War',
      broken: 'Decebalus has not kept the peace he knelt for. His forts are rising again on the mountains, his envoys ride round the neighbouring peoples looking for allies, and the men who stood by Rome in the last war are paying for it. The Senate has declared him an enemy of the Roman people once more, and this time the Princeps means to finish it.',
      source: 'Dio 68.9.4–7, 68.10.3–4',
    },
    // History's day (Round 481): Tapae, the winter raid, the bridge and Sarmizegetusa, all won (Dio 68.8–9, 68.13–14;
    // Trajan's Column, scenes 31–47, for the raid). Trajan left Rome on 25 March 101 and again on 4 June 105 (Acta fratrum
    // Arvalium; Fasti Ostienses), so his battles come after those days: Tapae at the end of the first summer, the raid
    // while the river is frozen, the bridge in the summer of the second war.
    chapters: [
      {
        id: 'tapae', title: 'Tapae', at: 0, year: 101, month: 8, gate: 30, history: 'won', odds: 0.55, swing: [20, -12],
        news: ['At Tapae, in a storm, the legions break the Dacian army. The Princeps tears up his own clothes for bandages.', 'At Tapae the Dacians hold the pass, and the legions fall back.'],
        scene: 'A mountain pass in a thunderstorm; Dacians with curved two-handed blades that can take off a shield arm.',
        world: [{ stability: 2 }, { stability: -2 }],
        orders: 'The legions have crossed the Danube on bridges of boats. Decebalus holds the pass at Tapae, the gate to his kingdom.',
        choices: [
          { label: 'Force the pass.', stat: 'martial', diff: 11, good: 'The pass is yours.', bad: 'The Dacian falxmen hold.' },
          { label: 'Send the auxiliaries round by the mountain tracks.', stat: 'learning', diff: 10, good: 'Outflanked, the Dacians break.', bad: 'The auxiliaries are lost in the forest.' },
        ],
      },
      {
        // the frozen river dates it: the winter of 101-102 (Dio 68.9; Pliny, Panegyric 12)
        id: 'winter_raid', title: 'The Winter Raid', at: 1, year: 102, month: 1, history: 'won', odds: 0.5, swing: [10, -12],
        news: ['A Dacian winter raid across the frozen Danube is caught and destroyed.', 'The Dacians cross the frozen Danube and ravage Moesia.'],
        scene: 'The Danube frozen solid, and Dacian and Sarmatian horsemen coming across the ice.',
        orders: 'The Danube has frozen. Decebalus\'s allies are massing on the far bank.',
        choices: [
          { label: 'Garrison every crossing.', stat: 'stewardship', diff: 9, good: 'They come, and find you waiting.', bad: 'Too many crossings, too few men.' },
          { label: 'Attack across the ice first.', stat: 'martial', diff: 12, good: 'You scatter them before they move.', bad: 'The ice gives way under your cavalry.' },
        ],
      },
      {
        id: 'bridge', title: 'The Bridge over the Danube', at: 4, year: 105, month: 7, history: 'won', odds: 0.7, swing: [12, -6],
        news: ['Decebalus has broken the peace, and the legions march into Dacia again over a bridge of twenty stone piers across the Danube.', 'Decebalus has broken the peace, and the Danube floods and sweeps away the works of the new bridge.'],
        scene: 'Twenty stone piers rising out of the Danube, and you hauling timber in the cold water.',
        orders: 'Decebalus has broken the peace: he is buying arms, taking in deserters and making war on his neighbours, and the Senate has declared him an enemy again. The Princeps wants a permanent stone bridge across the Danube. His architect says it can be done.',
        choices: [
          { label: 'Build the bridge.', stat: 'stewardship', diff: 9, good: 'A wonder of the world, and a road for the legions.', bad: 'The river wins this year.' },
          { label: 'Cross by boats now and build later.', stat: 'martial', diff: 10, good: 'The army is over before the Dacians are ready.', bad: 'Your bridgehead is cut off.' },
        ],
      },
      {
        id: 'sarmizegetusa', title: 'Sarmizegetusa', at: 5, year: 106, gate: 70, history: 'won', odds: 0.65, swing: [100, -12], final: true, wall: true,
        news: ['Sarmizegetusa, the mountain capital, falls. Decebalus cuts his own throat rather than be taken; his head is carried to Rome. Dacia becomes a province, and its gold pays for a new forum.', 'The walls of Sarmizegetusa hold, and the legions fall back down the mountain to try again.'],
        scene: 'Stone walls high in the mountains, the king\'s sacred capital, and the last Dacians on the walls.',
        world: [{ stability: 5, treasury: 4_000_000 }, { stability: -3 }],
        orders: 'Sarmizegetusa stands on its mountain. Decebalus is inside, with his treasure hidden under a river.',
        choices: [
          { label: 'Storm the walls.', stat: 'martial', diff: 11, good: 'The capital falls.', bad: 'The walls hold.' },
          { label: 'Find the king\'s treasure first.', stat: 'intrigue', diff: 10, money: 30_000, good: 'A captured noble shows you the river where the gold is hidden; without it, the king\'s allies desert.', bad: 'A captured noble gives up a few chests and lies about the rest.' },
        ],
      },
    ],
  },
  {
    id: 'parthia2', name: 'the Parthian King of Kings', when: (s) => s.era === 'principate', title: 'The War in the East', province: 'syria', from: 114, to: 114, chance: 1, strength: 75, severity: 3,
    intro: 'The Parthians have put their own man on the throne of Armenia. The Princeps, an old soldier, is going east himself, to finish what Alexander started.',
    // History's day (Round 481): Armenia and Ctesiphon, won (Dio 68.19–20, 68.28); the risings of 116 put down, won, as
    // the war's end has it (Dio 68.30; data/peaces.ts WAR_ENDS).
    chapters: [
      {
        id: 'armenia', title: 'Armenia', at: 0, year: 114, history: 'won', odds: 0.7, swing: [15, -8],
        news: ['Armenia submits without a battle and becomes a province.', 'The Armenian mountains swallow the legions\' supply columns.'],
        scene: 'Mountain roads in Armenia, snow in summer, and local kings coming in to bow.',
        orders: 'The Armenian king comes to your camp, offering to rule as Rome\'s client.',
        choices: [
          { label: 'Refuse: Armenia will be a province.', stat: 'martial', diff: 9, good: 'Armenia is annexed.', bad: 'The mountains rise against you.' },
          { label: 'Accept him as a client king.', stat: 'oratory', diff: 8, good: 'A loyal client guards your flank.', bad: 'He betrays you to Parthia.' },
        ],
      },
      {
        id: 'ctesiphon', title: 'Ctesiphon', at: 1, year: 116, gate: 50, history: 'won', odds: 0.6, swing: [25, -10],
        news: ['The legions take Ctesiphon, the Parthian capital, and march down to the shore of the Persian Gulf.', 'The march down the Tigris stalls in the marshes.'],
        scene: 'Down the Tigris by boat, to a capital of brick palaces where no Roman army has ever been.',
        against: 'The boats are aground in the marshes of the Tigris, and the towers of the king\'s capital are no nearer than yesterday. There are archers in the reeds.',
        world: [{ stability: 4, treasury: 2_000_000 }, {}],
        orders: 'The road to Ctesiphon lies open down the Tigris.',
        choices: [
          { label: 'March on Ctesiphon.', stat: 'martial', diff: 10, good: 'The Parthian capital falls.', bad: 'The marshes and the heat stop you.' },
          { label: 'Secure Mesopotamia first.', stat: 'stewardship', diff: 9, good: 'The new province is solid behind you.', bad: 'The cities resent the tax-farmers already.' },
        ],
      },
      {
        id: 'revolt', title: 'The East in Flames', at: 2, year: 116, history: 'won', odds: 0.45, swing: [100, -25], final: true,
        news: ['The revolts in the conquered cities are crushed and the eastern frontier is safe.', 'Behind the legions, the conquered cities rise and the Jews of the diaspora revolt from Cyrene to Cyprus. The new provinces are lost.'],
        scene: 'Cities that surrendered a year ago burning behind the army, and the heat killing more men than the enemy.',
        world: [{ stability: 3 }, { stability: -6, treasury: -1_000_000 }],
        orders: 'Behind your lines the conquered cities have risen. Your army is too far east.',
        choices: [
          { label: 'Turn back and crush the revolts.', stat: 'martial', diff: 11, good: 'The revolts are crushed.', bad: 'For every city retaken, another rises.' },
          { label: 'Withdraw to the Euphrates and keep what you can hold.', stat: 'learning', diff: 9, good: 'A frontier that can be held.', bad: 'The withdrawal turns into a rout.' },
        ],
      },
    ],
  },
  {
    // fought in Moesia, at Novae, Nicopolis and Abritus (Jordanes, Getica 101–103; Zosimus 1.23)
    // the Goths crossed the Danube on the ice: the war breaks out in January 250, half a year before Beroe (Round 509)
    id: 'goths', name: 'King Cniva of the Goths', when: (s) => s.era === 'principate', title: 'The Gothic War', province: 'moesia', from: 250, to: 250, breaks: 0, chance: 1, strength: 70, severity: 3,
    intro: 'The Goths, a people from beyond the Danube who were hardly a name a generation ago, have crossed the frozen river in their thousands under King Cniva. Moesia is burning, and the Danube legions, who have made and unmade emperors for twenty years, have forgotten how to fight anyone but each other.',
    // History's day (Round 481): Beroe and Abritus, both lost (Jordanes, Getica 101–103; Zosimus 1.23).
    chapters: [
      {
        id: 'beroe', title: 'Surprise at Beroe', at: 0, year: 250, month: 6, history: 'lost', odds: 0.4, swing: [10, -18],
        news: ['{gov} beats off a Gothic attack at Beroe and keeps the army together.', 'Cniva falls like a thunderbolt on the Roman camp at Beroe, where the horses are being rested. The army scatters into the mountains, and Philippopolis is left to stand its siege without help.'],
        npcGeneral: 'Decius',
        scene: 'A camp in the Thracian hills, the horses unsaddled, and then, out of the dark, shouting in a language no one knows.',
        world: [{}, { stability: -4, militaryStrength: -5 }],
        orders: 'The Goths are besieging Philippopolis, the great city of Thrace. Your scouts have lost them. A local guide says he knows the path over the mountains.',
        choices: [
          { label: 'Fortify the camp and wait for the scouts.', stat: 'martial', diff: 9, good: 'When Cniva comes at night, he finds a ditch and a wall and goes away.', bad: 'Cniva comes before the rampart is finished.' },
          { label: 'Trust the guide and march to relieve the city.', stat: 'learning', diff: 10, good: 'The guide is honest. You come down on the besiegers from the hills.', bad: 'The guide was the Goths\' man.' },
        ],
      },
      {
        id: 'abritus', title: 'The Marsh at Abritus', at: 1, year: 251, month: 5, gate: 40, history: 'lost', odds: 0.35, swing: [100, -30], final: true,
        news: ['The Goths are caught at Abritus with their plunder and destroyed. Cniva swims the Danube with a handful of riders.', 'At Abritus the legions follow the Goths into a marsh and are cut to pieces, and the bodies of the dead are never found. The Goths go home with their plunder and a treaty that pays them every year.'],
        scene: 'Reeds as high as a man, mud to the knee, and the enemy\'s arrows coming from three sides at once.',
        world: [{ stability: 6 }, { stability: -8, militaryStrength: -8, treasury: -1_000_000 }],
        orders: 'The Goths are heading home with their plunder and their captives, and you have caught them in the marshy country near Abritus. They have drawn up behind a swamp.',
        choices: [
          { label: 'Wait them out: they cannot stay in the marsh forever.', stat: 'stewardship', diff: 10, good: 'Hungry, the Goths come out onto dry ground, where the legions are waiting.', bad: 'They slip away by night through paths your scouts never found.' },
          { label: 'Attack now, before they escape.', stat: 'martial', diff: 12, good: 'You find the firm ground and break their line.', bad: 'The front ranks sink in the mud, and the Gothic archers do the rest.' },
        ],
      },
    ],
  },
);

let days: Set<string> | undefined;
/** A line of the day-book that tells a day of history ("Lake Trasimene: In the mist …"): a battle lost is as great as one won (R837). */
export const greatDay = (t: string): boolean => (days ??= new Set(HIST_WARS.flatMap((w) => w.chapters.flatMap((c) => [c.title, ...(c.again ? [c.again.title] : [])])))).has(t.slice(0, Math.max(0, t.indexOf(': '))));
export const HIST_BY_ID: Record<string, HistWarDef> = Object.fromEntries(HIST_WARS.map((w) => [w.id, w]));

/** The chapter stands as history tells it in this game (Round 481): its last fighting went history's way, and the man
 *  who fought it was not the player in place of the man history gave it (sflags hwc_/hwy_, engine/histwars.ts
 *  applyChapter). For the dated lines that name history's victor: Scipio Africanus, who beat Hannibal at Zama. A chapter
 *  this game never fought (its war missed its years, or the game began after it) stands as history has it. Read-only. */
export function asHistory(s: GameState, warId: string, chapterId: string): boolean {
  const ch = HIST_BY_ID[warId]?.chapters.find((c) => c.id === chapterId);
  const fought = s.sflags[`hwc_${warId}_${chapterId}`];
  return !!ch && (fought === undefined || fought === ch.history) && s.sflags[`hwy_${warId}_${chapterId}`] !== '1';
}

/** A line that names how a day of a dated great war went, told as it went in this game (Round 495): `yours` where you led
 *  the day in the place of history's general and it went history's way, `other` where it went the other way, whoever
 *  led it. A line given neither for a case is true in that case as written. In `yours`, {you} and {your} name the man
 *  who led it: you, or the forebear of your house who did, by name, once play has passed to his heir. */
export interface Retold { war: string; chapter: string; yours?: string; other?: string }

/** How the day stands in this game: as history has it (or never fought here), yours (you or a man of your house led it
 *  and it went history's way), or the other way. Read-only. */
export function dayStands(s: GameState, warId: string, chapterId: string): 'history' | 'yours' | 'other' {
  const ch = HIST_BY_ID[warId]?.chapters.find((c) => c.id === chapterId);
  if (!ch || asHistory(s, warId, chapterId)) return 'history';
  return s.sflags[`hwc_${warId}_${chapterId}`] === ch.history ? 'yours' : 'other';
}

/** The day has been told in this game: fought, or never to be fought here (its war missed its years, or the game began
 *  after it, or it ended without that day). While its war burns, or stands in its peace, or has still to break out in
 *  the years before the day, a line that names it waits, as data/foreignNews.ts lines wait on `after`
 *  (engine/histwars.ts beatDue). Read-only. */
export function dayCome(s: GameState, warId: string, chapterId: string): boolean {
  if (s.sflags[`hwc_${warId}_${chapterId}`] !== undefined) return true;
  const began = s.sflags[`hw_${warId}`];
  if (began === 'missed') return true;
  if (began === undefined) {
    const ch = HIST_BY_ID[warId]?.chapters.find((c) => c.id === chapterId);
    return ch?.year === undefined || s.year * 12 + s.month > ch.year * 12 + (ch.month ?? 11);
  }
  const truce = !!HIST_BY_ID[warId]?.truce && s.sflags[`hwt_${warId}`] !== undefined && s.sflags[`hwr_${warId}`] === undefined;
  return !truce && !s.world.wars.some((w) => w.hist === warId);
}

/** {you} and {your} in a `yours` line: you, or by name the man of your house who led the day (sflags hwp_<war>_<chapter>,
 *  kept by engine/histwars.ts applyChapter) once play has passed to his heir. */
function ledBy(s: GameState, warId: string, chapterId: string, text: string): string {
  const id = s.sflags[`hwp_${warId}_${chapterId}`];
  const p = id && id !== s.playerId ? s.people[id] : undefined;
  if (!p) return text.replace(/\{you\}/g, 'you').replace(/\{your\}/g, 'your');
  const name = `${p.praenomen} ${p.nomen}${p.cognomen ? ` ${p.cognomen}` : ''}`;
  return text.replace(/\{you\}/g, name).replace(/\{your\}/g, `${name}${name.endsWith('s') ? '\'' : '\'s'}`);
}

/** The line as this game tells it, or undefined while the day it names is still to come. Read-only. */
export function retell(s: GameState, text: string, r?: Retold): string | undefined {
  if (!r) return text;
  if (!dayCome(s, r.war, r.chapter)) return undefined;
  const st = dayStands(s, r.war, r.chapter);
  if (st === 'yours' && r.yours) return ledBy(s, r.war, r.chapter, r.yours);
  return (st === 'other' ? r.other : undefined) ?? text;
}

/** small engagements for a soldier's war outside the great chapters */
export const SKIRMISH_SCENES: string[] = [
  'A foraging party is jumped by enemy horsemen in a cornfield.',
  'The enemy tests the line at dawn, in thick mist.',
  'A night alarm: raiders have got over the rampart.',
  'Your cohort is sent to clear a wooded ridge.',
  'A convoy of grain wagons is ambushed in a defile.',
  'The legion forms up in the open; the enemy\'s champions run out to taunt the line.',
  'Storming a hill fort, its palisade lined with defenders.',
  'Holding a river ford against a sudden rush.',
];
/** which of the scenes are assaults on walls */
export const WALL_SCENES = new Set([6]);

export const DECORATIONS: Record<string, { name: string; latin: string; desc: string; dignitas: number }> = {
  civica: { name: 'Civic Crown', latin: 'corona civica', desc: 'Oak leaves, for saving a citizen\'s life in battle. The Senate rises when its wearer enters.', dignitas: 15 },
  muralis: { name: 'Mural Crown', latin: 'corona muralis', desc: 'A golden crown of battlements, for the first man over an enemy wall.', dignitas: 12 },
  phalerae: { name: 'Phalerae', latin: 'phalerae', desc: 'Silver discs worn on the chest harness, for valour in the field.', dignitas: 8 },
  armillae: { name: 'Armillae', latin: 'armillae', desc: 'Gold armbands, for courage in the line.', dignitas: 6 },
  graminea: { name: 'Grass Crown', latin: 'corona graminea', desc: 'Woven from the grass of the battlefield, given by an army to the man who saved it. The rarest honour of all.', dignitas: 30 },
};

/** The men history gave each battle (hist keys, first living one wins): when an NPC leads, the news names him, not a
 * generated governor. Flaminius dies at Trasimene in the histories, so he should be the man ambushed there. */
export const HIST_GENERALS: Record<string, string[]> = {
  'numantia.discipline': ['aemilianus'], 'numantia.wall': ['aemilianus'], 'numantia.fall': ['aemilianus'],
  'jugurtha.muthul': ['numidicus'], 'jugurtha.thala': ['numidicus', 'marius'], 'jugurtha.bocchus': ['marius'],
  'cimbri.respite': ['marius'], 'cimbri.aquae': ['marius'], 'cimbri.vercellae': ['marius', 'catulus'],
  'mithridates.athens': ['sulla'], 'mithridates.chaeronea': ['sulla'], 'mithridates.dardanus': ['sulla'],
  'lucullus.lycus': ['pompey', 'pompey_m'],
  'gaul.helvetii': ['caesar'], 'gaul.sambre': ['caesar'], 'gaul.britannia': ['caesar'], 'gaul.revolt': ['caesar'], 'gaul.alesia': ['caesar'],
  'hannibal.trebia': ['longus'], 'hannibal.trasimene': ['flaminius'], 'hannibal.cannae': ['varro', 'paullus'], 'hannibal.delay': ['fabius'], 'hannibal.zama': ['africanus'],
  'social.samnium': ['sulla'],
  'spartacus.decimation': ['crassus'], 'spartacus.silarus': ['crassus'],
  'sertorius.lauro': ['pompey', 'pompey_m'], 'sertorius.sucro': ['pompey', 'pompey_m'], 'sertorius.perperna': ['pompey', 'pompey_m'],
  'carrhae.desert': ['crassus'], 'carrhae.carrhae': ['crassus'],
  'dacia.bridge': ['trajan_f'], 'dacia.tapae': ['trajan_f'], 'dacia.sarmizegetusa': ['trajan_f'],
  'goths.beroe': ['decius'], 'goths.abritus': ['decius'],
  'jewish.towns': ['vespasian'], 'jewish.jerusalem': ['titus'],
};

/** The line in the log on the day it begins, at the start of 218 BC and in a life begun before it (R879). */
export const HANNIBAL_BEGINS = 'WAR: Hannibal has taken Saguntum in Spain, and Rome is at war with Carthage.';
