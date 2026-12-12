// The great wars of the late Republic, told in chapters. Each war breaks out somewhere inside a window
// of years (so no two games are alike) and moves through its chapters: a disaster, a turning point, a
// siege, a decisive battle. If you command, each chapter is your decision, with the odds shown. If an
// NPC general commands, Fortuna and his talent decide, and you read the news. If you serve in the ranks
// there, you live the chapter from the line. History can also go another way: a war can be lost.
import type { StatKey } from '../engine/types';
import type { WorldNum } from './laws';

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
  /** a commander who pushes the war this far brings the chapter on early */
  gate?: number;
  /** base chance that Roman arms do well when an NPC general leads */
  odds: number;
  /** war progress when it goes well / badly */
  swing: [number, number];
  /** the news from the front; {gov} is the Roman general */
  news: [string, string];
  /** what the ranks see */
  scene: string;
  /** a siege: the first man over the wall wins the mural crown */
  wall?: boolean;
  /** effects on the Republic when it goes well / badly */
  world?: [Partial<Record<WorldNum, number>>, Partial<Record<WorldNum, number>>];
  /** the commander's dilemma */
  orders: string;
  choices: [HistChoice, HistChoice];
  /** winning this chapter wins the war */
  final?: boolean;
}

export interface HistWarDef {
  id: string;
  /** the enemy, as wars are named in the game ("war with …") */
  name: string;
  title: string;
  province: string;
  /** the war breaks out in a year between from and to (BC negative) */
  from: number;
  to: number;
  /** chance per year inside the window (the last year is certain) */
  chance: number;
  strength: number;
  severity: number;
  intro: string;
  chapters: HistChapter[];
}

export const HIST_WARS: HistWarDef[] = [
  {
    id: 'numantia', name: 'the Numantines', title: 'The Numantine War', province: 'hispania_citerior', from: -140, to: -140, chance: 1, strength: 62, severity: 2,
    intro: 'Numantia, a hill town of the Celtiberians above the river Durius, has broken two Roman armies and the careers of the men who led them. Young nobles find excuses not to serve in Spain. The levy is hated. Someone will have to take the town.',
    chapters: [
      {
        id: 'treaty', title: 'Trapped in the Fog', at: 2, odds: 0.35, swing: [8, -20],
        news: ['{gov} slips the army out of a Numantine trap before the snows.', 'Trapped and starving, the army of {gov} buys its life with a treaty of equals. The Senate repudiates it in shame.'],
        scene: 'Fog fills the valley. The enemy is on every ridge, and the rumour in the tents is that the general is talking terms.',
        world: [{}, { stability: -3, militaryStrength: -4 }],
        orders: 'Your army is caught in broken country, short of food, with the Numantines on every ridge. Their envoys offer to let you march out under a treaty of equals. The Senate will hate it.',
        choices: [
          { label: 'Break out by night.', stat: 'martial', diff: 10, good: 'You march through the dark and the snow and bring the army out whole.', bad: 'The breakout is caught in the ravines. You lose men and the baggage train.' },
          { label: 'Negotiate the best terms you can.', stat: 'oratory', diff: 9, good: 'You talk your way to a truce that saves the army without shaming Rome.', bad: 'You sign. In Rome, the Senate calls your treaty a disgrace and repudiates it.' },
        ],
      },
      {
        id: 'discipline', title: 'A General Who Means It', at: 5, odds: 0.7, swing: [15, -5],
        news: ['{gov} throws the traders and soothsayers out of the camp and drills the army until it is an army again.', '{gov} cannot rebuild the broken army in Spain. Desertions mount.'],
        scene: 'The new general has thrown the traders out of camp. You dig, march and dig again until your hands bleed.',
        orders: 'The army you inherit is a rabble: two thousand camp followers, soft beds and soldiers who run at the sight of a Numantine.',
        choices: [
          { label: 'Purge the camp and drill them without mercy.', stat: 'martial', diff: 8, good: 'Within a season they march like Romans again.', bad: 'They hate you, and they still run.' },
          { label: 'Win them over with pay and plunder.', stat: 'stewardship', diff: 8, good: 'Paid and fed, they fight for you.', bad: 'The money disappears and so does the discipline.' },
        ],
      },
      {
        id: 'wall', title: 'The Wall Around Numantia', at: 6, gate: 50, odds: 0.65, swing: [20, -10], wall: true,
        news: ['{gov} rings Numantia with a wall and seven forts. The town begins to starve.', 'A sortie from Numantia burns a stretch of the siege works of {gov}.'],
        scene: 'You dig ditches and raise towers around the town. At night the Numantines try the line.',
        orders: 'Storming Numantia would cost a legion. You could starve it instead, if you can hold a wall around the whole town.',
        choices: [
          { label: 'Build the wall and wait.', stat: 'stewardship', diff: 9, good: 'The ring closes. Nothing goes in or out.', bad: 'The works are too long to hold; the Numantines break through and resupply.' },
          { label: 'Storm the town.', stat: 'martial', diff: 12, good: 'Your men take a gate and hold it.', bad: 'The assault breaks on the walls.' },
        ],
      },
      {
        id: 'fall', title: 'The Fall of Numantia', at: 7, gate: 75, odds: 0.75, swing: [100, -15], final: true,
        news: ['Numantia falls. Many of its people burn the town and themselves rather than surrender; {gov} sells the rest and razes it.', 'Numantia holds out another winter. In Rome they ask whether any general can take it.'],
        scene: 'The gates open. What comes out is barely human: the starving survivors of Numantia.',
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
    id: 'servile', name: 'the slave army of Eunus', title: 'The Slave War in Sicily', province: 'sicilia', from: -137, to: -134, chance: 0.45, strength: 55, severity: 2,
    intro: 'In Enna, a Syrian slave who breathes fire and speaks with the goddess has been crowned king. Tens of thousands of slaves from the great estates of Sicily have joined him. The praetor\'s militia has been cut to pieces.',
    chapters: [
      {
        id: 'king', title: 'King of the Slaves', at: 0, odds: 0.4, swing: [6, -15],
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
        id: 'tauromenium', title: 'The Siege of Tauromenium', at: 1, gate: 45, odds: 0.6, swing: [20, -10], wall: true,
        news: ['{gov} starves Tauromenium into surrender.', 'The rebels in Tauromenium hold out against {gov}.'],
        scene: 'Ladders against the walls of a hill town. Above you, slaves with nothing to lose.',
        orders: 'Tauromenium is starving. A rebel captain offers to open a gate if you spare his life.',
        choices: [
          { label: 'Take the traitor\'s offer.', stat: 'intrigue', diff: 8, good: 'The gate opens at midnight.', bad: 'It was a trap; the gate opens onto a killing ground.' },
          { label: 'Starve them out.', stat: 'stewardship', diff: 9, good: 'They break before you do.', bad: 'Your own supplies run out first.' },
        ],
      },
      {
        id: 'enna', title: 'The Fall of Enna', at: 2, gate: 70, odds: 0.7, swing: [100, -12], final: true, wall: true,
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
    id: 'jugurtha', name: 'Jugurtha of Numidia', title: 'The War with Jugurtha', province: 'africa', from: -113, to: -110, chance: 0.5, strength: 55, severity: 2,
    intro: 'Jugurtha has murdered his cousins for the throne of Numidia, and his men have massacred the Italian traders of Cirta. Yet half the Senate hesitates. Jugurtha\'s agents walk the Forum with heavy purses. "A city for sale," he is said to have called Rome, "and doomed to perish once it finds a buyer."',
    chapters: [
      {
        id: 'gold', title: 'A Bought Peace', at: 0, odds: 0.45, swing: [10, -12],
        news: ['{gov} refuses the king\'s gold and presses the war.', '{gov} accepts a peace that smells of Numidian silver. The tribunes demand an inquiry.'],
        scene: 'Numidian horsemen circle the column all day, just out of javelin range.',
        world: [{}, { corruption: 4, plebUnrest: 3 }],
        orders: 'Jugurtha\'s envoys come to your tent with a peace treaty and a chest of silver for you personally.',
        choices: [
          { label: 'Refuse the gold and fight.', stat: 'martial', diff: 8, good: 'Your refusal is the talk of Rome, and the war goes on in earnest.', bad: 'The king melts away into the desert, and your soldiers grumble about the silver you refused.' },
          { label: 'Take the gold, and the peace.', stat: 'intrigue', diff: 9, money: 60_000, good: 'Nobody can prove anything.', bad: 'A tribune can prove everything.' },
        ],
      },
      {
        id: 'yoke', title: 'Under the Yoke', at: 1, odds: 0.4, swing: [8, -20],
        news: ['{gov} beats off a night attack at Suthul.', 'At Suthul the army of {gov} is surprised by night and sent under the yoke. Rome boils.'],
        scene: 'A night attack on the camp: torches, screaming, half the sentries bribed.',
        world: [{}, { stability: -4, plebUnrest: 4 }],
        orders: 'You learn that some of your officers have taken Numidian money to leave the gates unguarded tonight.',
        choices: [
          { label: 'Arrest them quietly and double the watch.', stat: 'intrigue', diff: 9, good: 'The attack comes and breaks on a waiting camp.', bad: 'You arrest the wrong men; the attack comes anyway.' },
          { label: 'Break camp and march at once.', stat: 'martial', diff: 9, good: 'Jugurtha finds an empty camp.', bad: 'He catches the column on the march.' },
        ],
      },
      {
        id: 'muthul', title: 'The Battle of the Muthul', at: 2, gate: 40, odds: 0.6, swing: [20, -10],
        news: ['By the river Muthul, {gov} beats Jugurtha in a long day of dust and thirst.', 'By the river Muthul, the Numidians cut the army of {gov} off from water.'],
        scene: 'Dust and thirst. The Numidian horse attacks, falls back and attacks again until sunset.',
        orders: 'Jugurtha holds the hills between you and the river. Your men have had no water since dawn.',
        choices: [
          { label: 'Fight your way to the river.', stat: 'martial', diff: 10, good: 'You reach the water and the king flees.', bad: 'You reach the river at night, having lost hundreds.' },
          { label: 'Send the cavalry around the hills.', stat: 'learning', diff: 9, good: 'Taken in the flank, the Numidians break.', bad: 'The cavalry is lost in the hills.' },
        ],
      },
      {
        id: 'thala', title: 'The Desert Fortresses', at: 3, gate: 60, odds: 0.6, swing: [15, -8], wall: true,
        news: ['{gov} crosses the desert and takes Thala, where the king kept his treasure.', 'The desert defeats {gov}; the march on Thala is abandoned.'],
        scene: 'Days across the desert with water in skins, then the walls of a town where the king keeps his treasure.',
        orders: 'Thala, where the king keeps his treasure, lies across fifty miles of waterless desert.',
        choices: [
          { label: 'Carry water and march.', stat: 'stewardship', diff: 9, money: 15_000, good: 'Thala falls, and the treasure with it.', bad: 'The water runs out; the army turns back.' },
          { label: 'Bribe a desert guide.', stat: 'intrigue', diff: 8, good: 'He finds the wells and the army arrives fresh.', bad: 'The guide leads you to Jugurtha\'s ambush.' },
        ],
      },
      {
        id: 'bocchus', title: 'The Betrayal of Bocchus', at: 5, gate: 80, odds: 0.65, swing: [100, -12], final: true,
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
    id: 'cimbri', name: 'the Cimbri and Teutones', title: 'The Cimbric War', province: 'gallia_transalpina', from: -113, to: -109, chance: 0.4, strength: 78, severity: 3,
    intro: 'A whole people is on the move: the Cimbri and the Teutones, with their wagons, their women and their cattle, out of the cold north. They are huge, fair-haired, fearless. They have asked for land. Rome has answered with legions.',
    chapters: [
      {
        id: 'noreia', title: 'Ambush at Noreia', at: 0, odds: 0.35, swing: [8, -15],
        news: ['{gov} turns the barbarians back from the Alps.', 'At Noreia, the army of {gov} attacks the barbarians by treachery and is cut to pieces.'],
        scene: 'Giants in the forest, howling, with swords as long as a man.',
        world: [{}, { militaryStrength: -4 }],
        orders: 'The barbarians have offered to withdraw if Rome gives them guides out of the Alps. You could use the guides to lead them into an ambush.',
        choices: [
          { label: 'Give them honest guides.', stat: 'oratory', diff: 8, good: 'The barbarians leave Roman land in peace, for now.', bad: 'They wander into Roman land anyway.' },
          { label: 'Lead them into an ambush.', stat: 'intrigue', diff: 12, good: 'The trap closes on them.', bad: 'They smell the trap and fall upon you.' },
        ],
      },
      {
        id: 'arausio', title: 'Arausio', at: 3, odds: 0.3, swing: [15, -35],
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
        id: 'respite', title: 'The Barbarians Turn to Spain', at: 4, odds: 0.8, swing: [10, 0],
        news: ['The barbarians wander off into Spain. {gov} uses the respite to rebuild the legions.', 'The barbarians wander off into Spain, but the legions are slow to recover.'],
        scene: 'Endless drill and long marches with your kit on your back: the general wants mules, not soldiers.',
        world: [{ militaryStrength: 6 }, {}],
        orders: 'The barbarians have gone west. You have perhaps two years. How will you rebuild the army?',
        choices: [
          { label: 'Drill them like gladiators.', stat: 'martial', diff: 8, good: 'Your recruits become veterans without a battle.', bad: 'The drill is brutal and the desertions many.' },
          { label: 'Harden them with roads and canals.', stat: 'stewardship', diff: 8, good: 'They dig a canal to the sea and come out of it tough as leather.', bad: 'They dig, and complain, and learn nothing.' },
        ],
      },
      {
        id: 'aquae', title: 'Aquae Sextiae', at: 6, gate: 60, odds: 0.65, swing: [30, -15],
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
        id: 'vercellae', title: 'The Raudine Plain', at: 7, gate: 80, odds: 0.7, swing: [100, -15], final: true,
        news: ['On the Raudine Plain near Vercellae, the Cimbri are annihilated. Their women kill their children and themselves rather than be taken. Italy is saved.', 'The Cimbri pour into the plain of the Padus. Italy trembles.'],
        scene: 'A burning July plain, dust in the eyes of the barbarians, and the sun behind you.',
        world: [{ stability: 5, militaryStrength: 5 }, { stability: -4, plebUnrest: 4 }],
        orders: 'The Cimbri have crossed the Alps and ask for land "for themselves and their brothers the Teutones". The Teutones are already dead. Their king asks you to name the day and place of battle.',
        choices: [
          { label: 'Name the day, with the sun at your back.', stat: 'martial', diff: 10, good: 'The barbarians fight blinded and are destroyed.', bad: 'The battle is a bloody draw.' },
          { label: 'Wait for reinforcements.', stat: 'stewardship', diff: 10, good: 'With twice their numbers, you crush them.', bad: 'They ravage the plain while you wait.' },
        ],
      },
    ],
  },
  {
    id: 'mithridates', name: 'Mithridates of Pontus', title: 'The War with Mithridates', province: 'asia', from: -90, to: -87, chance: 0.45, strength: 78, severity: 3,
    intro: 'Mithridates Eupator, king of Pontus, who is said to take a little poison every day so that no poison can kill him, has overrun Bithynia and Cappadocia. The Greek cities of Asia, bled white by the tax-farmers, are opening their gates to him as a liberator.',
    chapters: [
      {
        id: 'vespers', title: 'The Asian Vespers', at: 0, odds: 0.2, swing: [0, -20],
        news: ['Warned in time, {gov} gets the Italians of Asia into the fortified towns. Thousands are saved.', 'On one day, on the king\'s secret orders, every Roman and Italian in Asia is massacred: men, women, children, slaves. Eighty thousand dead. The publicani are ruined.'],
        scene: 'Refugees on the road, telling of a single day on which every Italian in Asia was killed.',
        world: [{}, { stability: -6, treasury: -1_500_000, corruption: -4 }],
        orders: 'Your spies report that the king has sent sealed letters to every city in Asia, to be opened on the same day.',
        choices: [
          { label: 'Warn every Roman in the province.', stat: 'stewardship', diff: 10, good: 'Most get away in time.', bad: 'Your warnings arrive too late.' },
          { label: 'Seize the letters.', stat: 'intrigue', diff: 11, good: 'You learn the day, and empty the towns.', bad: 'You seize the wrong letters.' },
        ],
      },
      {
        id: 'athens', title: 'The Siege of Athens', at: 2, gate: 40, odds: 0.6, swing: [20, -10], wall: true,
        news: ['{gov} storms Athens at midnight. The groves of the Academy are cut down for siege engines.', 'Athens holds out against {gov}, fed by the king\'s fleet.'],
        scene: 'The walls of Athens, the Acropolis above, the king\'s garrison on the battlements.',
        orders: 'Athens has gone over to the king. Its walls are old, but the king\'s fleet feeds it from the sea.',
        choices: [
          { label: 'Storm it.', stat: 'martial', diff: 11, good: 'You take the city by night.', bad: 'The storm fails at the walls.' },
          { label: 'Cut the port and starve it.', stat: 'stewardship', diff: 10, good: 'Starving, Athens opens its gates.', bad: 'The fleet keeps the city fed.' },
        ],
      },
      {
        id: 'chaeronea', title: 'Chaeronea', at: 3, gate: 55, odds: 0.6, swing: [25, -12],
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
        id: 'dardanus', title: 'The Peace of Dardanus', at: 4, gate: 75, odds: 0.7, swing: [100, -12], final: true,
        news: ['At Dardanus, Mithridates gives up all his conquests and pays for the war. He keeps his throne, and everyone knows he will be back.', 'The king rebuilds his armies faster than Rome can destroy them.'],
        scene: 'A peace parley on the shore, and an army that wants to go home rich.',
        world: [{ stability: 3, treasury: 1_000_000 }, { stability: -2 }],
        orders: 'The king offers peace: he will give up his conquests and pay. He keeps his throne. Rome is calling you home.',
        choices: [
          { label: 'Take the peace and the money.', stat: 'oratory', diff: 9, money: 40_000, good: 'The war is over, for now.', bad: 'The talks drag on, and the king slips back into Asia.' },
          { label: 'Destroy him once and for all.', stat: 'martial', diff: 14, good: 'Mithridates flees to the Crimea with a handful of horsemen.', bad: 'He retreats into Pontus and the war goes on.' },
        ],
      },
    ],
  },
  {
    id: 'gaul', name: 'the Gallic tribes', title: 'The Conquest of Gaul', province: 'gallia_transalpina', from: -60, to: -56, chance: 0.4, strength: 72, severity: 3,
    intro: 'The Helvetii have burned their own towns and are marching west, a whole people looking for new land, and Gaul is in turmoil. To an ambitious governor with legions, all Gaul lies open: rich, divided and unconquered.',
    chapters: [
      {
        id: 'helvetii', title: 'The Helvetii', at: 0, odds: 0.6, swing: [15, -10],
        news: ['{gov} wrecks the migrating Helvetii at Bibracte and sends the survivors home.', 'The Helvetii break through the Roman lines and pour into Gaul.'],
        scene: 'A whole people on the march: wagons, cattle and warriors as far as you can see.',
        orders: 'The Helvetii ask permission to cross Roman land. You have one legion and a river.',
        choices: [
          { label: 'Wall the river and refuse them.', stat: 'stewardship', diff: 9, good: 'Nineteen miles of wall, and they cannot cross.', bad: 'They find a ford.' },
          { label: 'Let them cross and catch them on the march.', stat: 'martial', diff: 11, good: 'You catch them at Bibracte.', bad: 'They turn on you at Bibracte.' },
        ],
      },
      {
        id: 'sambre', title: 'The Sambre', at: 2, odds: 0.55, swing: [20, -15],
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
        id: 'britannia', title: 'Beyond the Ocean', at: 3, odds: 0.5, swing: [10, -5],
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
        id: 'revolt', title: 'The Great Revolt', at: 5, odds: 0.45, swing: [10, -20],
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
        id: 'alesia', title: 'Alesia', at: 6, gate: 70, odds: 0.6, swing: [100, -15], wall: true, final: true,
        news: ['At Alesia, {gov} besieges the Gallic king inside a double ring of walls and breaks the relieving army outside. The king rides out and lays his arms at the general\'s feet. Gaul is Roman.', 'The relieving army breaks the lines at Alesia; Gaul is still free.'],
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

export const HIST_BY_ID: Record<string, HistWarDef> = Object.fromEntries(HIST_WARS.map((w) => [w.id, w]));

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
