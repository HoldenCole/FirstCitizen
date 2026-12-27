// Chance in the camp (R727): the ranks, their officers, the march and the river frontier.
// Theft in camp was punished with the cudgels (Polybius 6.37); a centurion was nicknamed "Bring Another" for the vine-staffs he
// broke on men's backs, and sold days off from work (Tacitus, Annals 1.17, 1.23); men wrote insults on sling bullets; the
// standard-bearers kept the men's savings (Vegetius 2.20); trade over the rivers was allowed at set places only (Tacitus,
// Germania 41); single combat before the lines: Claudius Quadrigarius on Torquatus (Gellius 9.13), Marcellus, Scipio Aemilianus.
import type { GameState } from '../../engine/types';
import { been, check, chose, keep, later, lose, luck, winter, type Fors } from './types';
import { J, at, atWar, body, coin, dig, dog, dogless, full, general, joins, loseMate, low, mate, meet, men, nerves, Nick, officer, oldGods, pay, ranks, regard, renown, roomFor, servus, skill, tent, vir, wound } from './manus';

type S = GameState;
const where = (s: S): string => s.player.soldier?.province ?? s.player.staffPost?.province ?? s.player.command?.province ?? '';
/** bears live in the hills there */
const bears = (s: S): boolean => ranks(s) && !['africa', 'aegyptus', 'sicilia', 'sardinia'].includes(where(s));
const kept = (s: S): boolean => ranks(s) && chose(s, 'fo_ursa_cub', 0) && !been(s, 'fo_ursa_grown');
/** a great river is the edge of the Empire: the Rhine, or the Danube */
const river = (s: S): boolean => ranks(s) && s.year >= 14 && (['pannonia', 'moesia'].includes(where(s)) || (where(s) === 'gallia_transalpina'));
const staffman = (s: S): string => vir(s, 'vitis');
const camp = (s: S): boolean => ranks(s) && !!s.player.soldier!.comrades.length;

const CAMP: Fors[] = [
  // ————— a bear cub in the tent —————
  {
    id: 'fo_ursa_cub', set: 'ursa', p: 1.6, image: '⛺', title: 'What Is in Your Cloak?', place: 'tent', when: bears, cast: mate,
    text: (_s, c) => `Dogs have killed a she-bear above the camp. ${Nick(c)} has her cub under his cloak. It has already bitten him, and he wants to keep it.`,
    opts: [
      { say: 'Keep it in the tent.', good: (s) => J('It sleeps on your feet', tent(s, 4), keep(s, 'a bear cub in your tent'), later(s, 'fo_ursa_grown', 14)) },
      { say: 'Sell it to the first showman.', good: (s) => J('He carries it off in a hen-basket', coin(s, 25), tent(s, -2)) },
      { say: 'Offer it to the commander.', p: check('oratory', 8), good: (s) => J('He is delighted, and asks your name', regard(s, 5)), bad: (s) => J('It bites him too', regard(s, -4)) },
    ],
    after: ['fo_ursa_bread', 'fo_ursa_dance', 'fo_ursa_pole', 'fo_ursa_night'],
  },
  {
    id: 'fo_ursa_bread', set: 'ursa', p: 1, image: '🧺', title: 'Seven Loaves', place: 'mess', when: (s) => kept(s) && camp(s), cast: mate,
    text: () => 'The cub got into the bread. Seven loaves, the whole tent\'s ration until pay day. It is lying on its back, very round.',
    opts: [
      { say: 'Hunt a boar for the tent.', p: check('martial', 9), good: (s) => J('You eat pork for four days', tent(s, 5), body(s, 2)), bad: (s) => J('The boar sees you first', wound(s, 7)) },
      { say: 'Buy bread from the next tent.', cost: 12, good: (s) => J('They charge you double, and laugh', tent(s, 3)) },
      { say: 'Rob the store at night.', p: check('intrigue', 9), good: (s) => J('Nobody counts the sacks', tent(s, 6), skill(s, 'intrigue')), bad: (s) => J('The sentry counts them. Double drill', regard(s, -6), body(s, -2)) },
    ],
  },
  {
    id: 'fo_ursa_dance', set: 'ursa', p: 1, image: '🎶', title: 'It Dances', place: 'camp', when: kept,
    text: () => 'The cub gets up on its hind legs when somebody plays a pipe. Tonight there are two hundred men outside your tent, waiting.',
    opts: [
      { say: 'Two coins a man.', p: luck(0.65), good: (s) => J('Your helmet is full', coin(s, 45), tent(s, 2)), bad: (s) => J('A centurion ends it, and takes the helmet', regard(s, -3)) },
      { say: 'Play, and take nothing.', good: (s) => J('They sing until the second watch', tent(s, 5), nerves(s, -5)) },
      { say: 'Dance with it yourself.', p: check('martial', 8), good: (s) => J('The whole camp knows you now', renown(s, 3), tent(s, 3)), bad: (s) => J('It hugs back', wound(s, 4), tent(s, 3)) },
    ],
  },
  {
    id: 'fo_ursa_pole', set: 'ursa', p: 0.9, image: '🛡', title: 'The Centurion Is Up a Pole', place: 'camp', when: (s) => kept(s) && low(s),
    text: (s) => `Centurion ${staffman(s)} came to inspect your tent. He is now at the top of the tent pole. The bear is at the bottom, and pleased.`,
    opts: [
      { say: 'Pull it off by the ears.', p: check('martial', 8), good: (s) => J('He climbs down and says nothing at all', regard(s, 5)), bad: (s) => J('It thinks you are playing', wound(s, 5), regard(s, -3)) },
      { say: 'Fetch the whole century to look.', good: (s) => J('They will tell it for twenty years', tent(s, 7), regard(s, -7)) },
    ],
  },
  {
    id: 'fo_ursa_night', set: 'ursa', p: 0.9, image: '🌙', title: 'It Smells Something', place: 'watchfires', when: kept,
    text: () => 'The bear stands at the rampart, in the dark, with all its hair up. You can see nothing out there. The sentry says it is a fox.',
    opts: [
      { say: 'Go over the wall with it.', p: check('martial', 9), good: (s) => J('Two men with cut horse-ropes. You bring in both', renown(s, 7), regard(s, 4)), bad: (s) => J('Three men, and one has a spear', wound(s, 10), renown(s, 2)) },
      { say: 'Wake the camp.', p: luck(0.5), good: (s) => J('Horse-thieves. They run', regard(s, 5)), bad: (s) => J('Five thousand men get up for a fox', regard(s, -5), tent(s, -2)) },
    ],
  },
  {
    id: 'fo_ursa_grown', set: 'ursa', p: 0, image: '🏔', title: 'Too Big for the Tent', place: 'tent', when: (s) => ranks(s) && chose(s, 'fo_ursa_cub', 0),
    text: () => 'The bear weighs more than you. Last night it turned over in its sleep, and the tent came down. The tribune wants it gone today.',
    opts: [
      { say: 'Walk it into the hills.', good: (s) => J('It looks back twice', nerves(s, 3), tent(s, 5), lose(s, 'a bear cub in your tent'), keep(s, 'a bear\'s tooth on a cord')) },
      { say: 'Sell it for the shows.', good: (s) => J('Nobody in the tent speaks to you', coin(s, 140), tent(s, -10), lose(s, 'a bear cub in your tent')) },
      { say: 'Paint it on the standard, and keep it.', p: check('oratory', 11), good: (s) => J('The commander laughs, and signs', renown(s, 8), tent(s, 6)), bad: (s) => J('He has it shot', lose(s, 'a bear cub in your tent'), nerves(s, 6), tent(s, -3)) },
    ],
  },

  // ————— a thief in the tent —————
  {
    id: 'fo_fur_gone', set: 'fur', p: 1.4, image: '👛', title: 'The Hole Is Empty', place: 'tent', when: (s) => camp(s) && s.player.money >= 40, cast: mate,
    text: () => 'You kept your savings in a hole under your blanket. The hole is still there. Only the men of this tent knew of it.',
    opts: [
      { say: 'Turn out every pack.', p: check('intrigue', 9), good: (s) => J('It is in a boot, and nobody\'s boot', tent(s, -3)), bad: (s) => J('Nothing, and they will remember it', coin(s, -40), tent(s, -7)) },
      { say: 'Say nothing. Lie awake and watch.', good: (s, c) => J('You will know him', coin(s, -40), nerves(s, 4), later(s, 'fo_fur_hand', 2, c)) },
      { say: 'Report it.', good: (s) => J('The whole tent goes on barley', coin(s, -40), regard(s, 2), tent(s, -5)) },
    ],
    after: ['fo_fur_servant', 'fo_fur_chest', 'fo_fur_dream'],
  },
  {
    id: 'fo_fur_hand', set: 'fur', p: 0.6, image: '🗡', title: 'A Hand in the Dark', place: 'tent', when: (s) => camp(s) && been(s, 'fo_fur_gone'), cast: mate,
    text: (_s, c) => `You catch a wrist in the dark. It is ${full(c)} and he is crying. For theft in camp, a man is cudgelled by his own century.`,
    opts: [
      { say: 'Let go of the wrist.', good: (s, c) => J('He pays you back in work', coin(s, 20), tent(s, 4), meet(s, 'centurion', 'the tentmate you saved from the cudgels', 2, String(c.mate))) },
      { say: 'Call the guard.', good: (s, c) => J('He does not live through it', regard(s, 5), tent(s, -6), nerves(s, 7), loseMate(s, c)) },
      { say: 'Beat him yourself, and tell nobody.', p: check('martial', 7), good: (s) => J('It is settled by morning', coin(s, 40), tent(s, 2)), bad: (s) => J('He had a knife', wound(s, 9), regard(s, -2)) },
    ],
  },
  {
    id: 'fo_fur_servant', set: 'fur', p: 1, image: '🪙', title: 'He Is Wearing Your Belt', place: 'camp', when: (s) => camp(s) && been(s, 'fo_fur_gone'),
    text: (s) => `${servus(s, 'fur')}, who drives a baggage mule, lends money to half your century. He is wearing a belt that was in the hole with your savings.`,
    opts: [
      { say: 'Take the belt, and him with it.', p: check('martial', 7), good: (s) => J('It is heavier than when you lost it', coin(s, 70), renown(s, 2)), bad: (s) => J('He has six friends among the drivers', wound(s, 8)) },
      { say: 'Ask for a share every month.', p: check('intrigue', 9), good: (s) => J('He pays, and keeps paying', coin(s, 110), skill(s, 'intrigue')), bad: (s) => J('He goes to the tribune first', regard(s, -8)) },
    ],
  },
  {
    id: 'fo_fur_chest', set: 'fur', p: 0.9, image: '🌊', title: 'The Savings Chest Is in the River', place: 'river', when: (s) => camp(s) && s.year >= -60, cast: mate,
    text: () => 'The mule fell at the ford. The chest with the whole century\'s savings is under brown water, and the standard-bearer cannot swim.',
    opts: [
      { say: 'Tie a rope on, and dive.', p: check('martial', 9), good: (s) => J('You come up with a handle, then the chest', coin(s, 50), renown(s, 6), tent(s, 4)), bad: (s) => J('They pull you out by the rope', wound(s, 8), renown(s, 2)) },
      { say: 'Dam the ford, all of you.', good: (s) => J('It takes two days, on the general\'s time', tent(s, 6), regard(s, -4)) },
    ],
  },

  {
    id: 'fo_fur_dream', set: 'fur', p: 1, image: '👁', title: 'Swear It on the Donkey', place: 'tent', when: (s) => camp(s) && been(s, 'fo_fur_gone'),
    text: () => 'A soothsayer has shut a donkey in a dark tent. Each man must pull its tail. It brays for a thief, he says. He has put soot on the tail.',
    opts: [
      { say: 'Go in, and pull.', p: luck(0.8), good: (s) => J('One man comes out with clean hands. He pays everybody', coin(s, 60), tent(s, 5)), bad: (s) => J('It kicks. It brays, too', wound(s, 5), tent(s, -2)) },
      { say: 'Tell the others about the soot.', p: check('oratory', 7), good: (s) => J('They laugh, and share out what you lost', coin(s, 30), tent(s, 4)), bad: (s) => J('How did you know, they ask', tent(s, -6), nerves(s, 4)) },
      { say: 'Buy the donkey.', cost: 40, good: (s) => J('Every century on the river hires it from you', coin(s, 95), skill(s, 'intrigue')) },
    ],
  },

  // ————— a centurion with a vine-staff —————
  {
    id: 'fo_vitis_broken', set: 'vitis', p: 1.4, image: '🌿', title: 'He Calls for Another', place: 'camp', when: low,
    text: (s) => `Centurion ${staffman(s)} has broken his vine-staff across your back, for a loose strap. He holds out his hand for another staff.`,
    opts: [
      { say: 'Stand still.', good: (s) => J('He breaks that one too', wound(s, 5), regard(s, 3)) },
      { say: 'Pick up the pieces, and salute.', p: check('oratory', 9), good: (s) => J('The whole rank laughs, and then he does', tent(s, 6), regard(s, 2)), bad: (s) => J('He does not laugh', wound(s, 7), tent(s, 3)) },
      { say: 'Catch the second one.', p: check('martial', 11), good: (s) => J('He looks at your hand, and lets go', tent(s, 9), renown(s, 4), regard(s, -3)), bad: (s) => J('Ten days on barley, in your tunic', wound(s, 8), regard(s, -9)) },
    ],
    after: ['fo_vitis_leave', 'fo_vitis_ditch', 'fo_vitis_bullet', 'fo_vitis_last'],
  },
  {
    id: 'fo_vitis_leave', set: 'vitis', p: 1, image: '💰', title: 'The Price of a Day Off', place: 'field', when: low,
    text: (s) => `${staffman(s)} sells days off from the ditch, fifteen denarii each. The men who cannot pay dig for the men who can. Today it is raining.`,
    opts: [
      { say: 'Pay him.', cost: 15, good: (s) => J('You lie dry, and hear them digging', body(s, 2), tent(s, -4)) },
      { say: 'Dig.', good: (s) => J('Your hands are open by noon', body(s, -3), tent(s, 3)) },
      { say: 'Take it to the tribune, with forty names.', p: check('oratory', 10), good: (s) => J('He has to give it back', coin(s, 30), tent(s, 8), regard(s, 2)), bad: (s) => J('The tribune shows him the list', regard(s, -8), wound(s, 4)) },
    ],
  },
  {
    id: 'fo_vitis_ditch', set: 'vitis', p: 0.8, image: '🌙', title: 'Outside the Rampart', place: 'field', when: (s) => low(s) && been(s, 'fo_vitis_broken'),
    text: (s) => `${staffman(s)} is lying in the far ditch with a broken leg. There are enemy horsemen in the wood. He has seen you, and nobody has seen you both.`,
    opts: [
      { say: 'Carry him in.', p: check('martial', 9), good: (s) => J('He weighs more than he should', renown(s, 9), regard(s, 8), meet(s, 'centurion', 'the centurion you carried out of the ditch', 2, staffman(s))), bad: (s) => J('A javelin finds you. He lives', wound(s, 13), renown(s, 6), regard(s, 5)) },
      { say: 'Call for help from the wall.', p: luck(0.5), good: (s) => J('Six men bring him in', regard(s, 3)), bad: (s) => J('The horsemen hear you first', nerves(s, 8), tent(s, 2)) },
      { say: 'Look at him, and walk on.', good: (s) => J('He crawls back by himself. He says nothing, for now', nerves(s, 5), later(s, 'fo_vitis_front', 4)) },
    ],
  },
  {
    id: 'fo_vitis_front', set: 'vitis', p: 0, image: '⚔', title: 'You, at the Front', place: 'field', when: (s) => low(s) && chose(s, 'fo_vitis_ditch', 2),
    text: (s) => `${staffman(s)} walks with a stick now. A gate must be rushed at dawn. He goes along the line, reads out nine names, and yours is first.`,
    opts: [
      { say: 'Go first, then.', p: check('martial', 11), good: (s) => J('You are through it before he has finished counting', renown(s, 12), regard(s, 6)), bad: (s) => J('You are carried back', wound(s, 18), renown(s, 4)) },
      { say: 'Tell the tribune why.', p: check('oratory', 9), good: (s) => J('He is posted to another cohort', nerves(s, -6), regard(s, -2)), bad: (s) => J('You were seen that night, too', regard(s, -12)) },
    ],
  },
  {
    id: 'fo_vitis_bullet', set: 'vitis', p: 1, image: '🏹', title: 'Something Written on Lead', place: 'camp', when: camp, cast: mate,
    text: (s, c) => `Somebody has cast fifty sling bullets with ${staffman(s)}'s name and a very rude word. ${Nick(c)} still has lead on his fingers. You are asked who did it.`,
    opts: [
      { say: '"The enemy."', p: check('intrigue', 8), good: (s) => J('It is written down as a fact', tent(s, 7), regard(s, 2)), bad: (s) => J('You both dig latrines until spring', tent(s, 5), regard(s, -5)) },
      { say: '"I did."', good: (s) => J('The century carries you to the wine-seller', wound(s, 4), tent(s, 10), regard(s, -4)) },
      { say: 'Look at his fingers.', good: (s, c) => J('He is beaten, and moved', regard(s, 5), tent(s, -9), loseMate(s, c)) },
    ],
  },
  {
    id: 'fo_vitis_last', set: 'vitis', p: 0.8, image: '🍷', title: 'He Has His Discharge', place: 'tavern', when: (s) => low(s) && been(s, 'fo_vitis_broken'),
    text: (s) => `${staffman(s)} has served his time. He has no wife, no farm and no friends. He sits alone outside the gate with two cups on the table.`,
    opts: [
      { say: 'Sit down.', good: (s) => J('He tells you how to stay alive', skill(s, 'martial'), meet(s, 'centurion', 'the centurion you drank with on his last night', 1, staffman(s))) },
      { say: 'Break his staff over your knee.', good: (s) => J('He watches you do it', tent(s, 7), nerves(s, -5)) },
      { say: 'Dice him for his savings.', p: luck(0.45), good: (s) => J('He was never lucky', coin(s, 90)), bad: (s) => J('He was always lucky', coin(s, -45)) },
    ],
  },

  // ————— the far bank —————
  {
    id: 'fo_ripa_boat', set: 'ripa', p: 1.5, image: '⚓', title: 'A Boat With a Child in It', place: 'river', when: river,
    text: () => 'A hollowed log comes down from the far bank with a boy asleep in it. He has a gold ring on a string. He is six, perhaps.',
    opts: [
      { say: 'Row him home yourself.', p: luck(0.7), good: (s) => J('A hundred spears watch you land, and go', renown(s, 5), later(s, 'fo_ripa_horse', 3)), bad: (s) => J('They take the boy, and stone the boat', wound(s, 9), renown(s, 3)) },
      { say: 'Send to ask what he is worth.', good: (s) => J('He is a chief\'s son. They pay in cattle', coin(s, 90), later(s, 'fo_ripa_raid', 4)) },
      { say: 'Take him to the commander.', good: (s) => J('He becomes a hostage, and learns Latin', regard(s, 5)) },
    ],
    after: ['fo_ripa_honey', 'fo_ripa_dare', 'fo_ripa_ice'],
  },
  {
    id: 'fo_ripa_horse', set: 'ripa', p: 0, image: '🐎', title: 'There Is a Horse at the Gate', place: 'camp', when: (s) => ranks(s) && chose(s, 'fo_ripa_boat', 0, true),
    text: () => 'A grey horse stands at the river gate with a gold torque round its neck. The boy\'s father has sent it for the man who rowed.',
    opts: [
      { say: 'Keep both.', good: (s) => J('No footsoldier ever had such a horse', coin(s, 60), renown(s, 4), regard(s, -2), keep(s, 'a gold torque from beyond the river')) },
      { say: 'Give the horse to your commander.', good: (s) => J('He rides it past every tent', regard(s, 9), keep(s, 'a gold torque from beyond the river')) },
    ],
  },
  {
    id: 'fo_ripa_raid', set: 'ripa', p: 0, image: '🔥', title: 'They Have Come for the Man Who Sold Him', place: 'watchfires', when: (s) => ranks(s) && chose(s, 'fo_ripa_boat', 1),
    text: () => 'The watchtower is burning. Forty men are across, and they are shouting one word over and over. The interpreter says it is your name.',
    opts: [
      { say: 'Go out and meet them.', p: check('martial', 11), good: (s) => J('The boy\'s uncle falls to you', renown(s, 12), regard(s, 5)), bad: (s) => J('They leave you for dead in the shallows', wound(s, 20), renown(s, 5)) },
      { say: 'Throw them the cattle money.', cost: 90, good: (s) => J('They count it, spit, and go', regard(s, -4), nerves(s, 4)) },
      { say: 'Change helmets with a friend.', p: check('intrigue', 8), good: (s) => J('They hunt for you until dawn', nerves(s, 4)), bad: (s) => J('They find your friend', tent(s, -14), nerves(s, 9)) },
    ],
  },
  {
    id: 'fo_ripa_honey', set: 'ripa', p: 1, image: '🏺', title: 'Honey for the Other Side', place: 'river', when: river,
    text: (s) => `${servus(s, 'mel')} the trader is crossing with forty jars of honey. You lift one. Honey is heavy, but it does not clink.`,
    opts: [
      { say: 'Put your arm in the jar.', good: (s) => J('Sword blades, in honey', regard(s, 7), renown(s, 3)) },
      { say: 'Name your price.', p: luck(0.7), good: (s) => J('He was ready for the question', coin(s, 80)), bad: (s) => J('The next man on watch is honest', regard(s, -12), coin(s, 40)) },
      { say: 'Let him go, and follow him.', p: check('intrigue', 10), good: (s) => J('You find the smith, the smithy and his Roman friend', renown(s, 10), regard(s, 6)), bad: (s) => J('He knows the paths, and you do not', nerves(s, 7)) },
    ],
  },
  {
    id: 'fo_ripa_dare', set: 'ripa', p: 1.1, image: '🛡', title: 'Six Cups of Wine and a Shield', place: 'river', when: (s) => river(s) && camp(s) && !winter(s), cast: mate,
    text: (_s, c) => `They have hung a painted shield on a pole across the river, to annoy you. ${Nick(c)} bets fifty denarii that you will not swim over for it.`,
    opts: [
      { say: 'Take off your boots.', p: check('martial', 9), good: (s) => J('You swim back on it', coin(s, 50), renown(s, 6), tent(s, 5), keep(s, 'a painted shield from the far bank')), bad: (s) => J('Somebody was sitting under the pole', wound(s, 9), coin(s, -30)) },
      { say: 'Shoot the cord with a bow.', p: luck(0.3), good: (s) => J('It drops, and floats across to you', coin(s, 50), tent(s, 6)), bad: (s) => J('Eleven arrows, and they send them back', coin(s, -30), tent(s, 2)) },
      { say: 'Pay him.', good: (s) => J('He hangs your cloak beside it', coin(s, -30), tent(s, -3)) },
    ],
  },
  {
    id: 'fo_ripa_ice', set: 'ripa', p: 1.6, image: '🌑', title: 'The River Is Hard', place: 'river', when: (s) => river(s) && winter(s),
    text: () => 'The river froze in the night. There are footprints in the snow, many, coming over. There are none going back.',
    opts: [
      { say: 'Follow them.', p: check('martial', 10), good: (s) => J('You find them asleep in a barn', renown(s, 9), regard(s, 5)), bad: (s) => J('They hear the snow under your boots', wound(s, 12), renown(s, 3)) },
      { say: 'Cut the ice behind them, and wait.', p: check('intrigue', 8), good: (s) => J('They come back to open water', renown(s, 7)), bad: (s) => J('You go in yourself', body(s, -8), tent(s, 3)) },
    ],
  },

  // ————— the officer —————
  {
    id: 'fo_dux_word', set: 'dux', p: 1.3, image: '🌙', title: 'Give the Word', place: 'watchfires', when: officer,
    text: () => 'You went out by the back gate, and it is raining. A recruit with his spear at your chest asks for the watchword. You have forgotten it.',
    opts: [
      { say: 'Stand in the rain until dawn.', good: (s) => J('He gets a crown, and you a fever', body(s, -4), men(s, 5)) },
      { say: 'Guess.', p: luck(0.3), good: (s) => J('"Victory." It is always Victory', nerves(s, -4), men(s, 2)), bad: (s) => J('He is new, and he does his duty', wound(s, 5), men(s, 2)) },
      { say: 'Knock him down.', good: (s) => J('The whole camp hears whose fist it was', men(s, -7), nerves(s, -2)) },
    ],
  },
  {
    id: 'fo_dux_race', set: 'dux', p: 1.2, image: '🐎', title: 'Twice Round the Camp', place: 'field', when: (s) => officer(s) && s.player.money >= 300,
    text: (s) => `${vir(s, 'dux')}, of the other legion, says your grey is a baker's horse. He has a black from Spain, and four hundred men listening.`,
    opts: [
      { say: 'Ride against him yourself.', p: check('martial', 10), good: (s, c) => J('Half a length, and you have his horse', men(s, 6), pay(s, c, 300)), bad: (s, c) => J('You come home behind the black, and on foot', wound(s, 5), pay(s, c, -300)) },
      { say: 'Put up the lightest lad in the lines.', p: luck(0.55), good: (s, c) => J('He weighs nothing', men(s, 3), pay(s, c, 300)), bad: (s, c) => J('He weighs nothing, and falls off', pay(s, c, -300)) },
      { say: '"It is a baker\'s horse. Bring bread."', p: check('oratory', 9), good: (s) => J('Both legions take it up', men(s, 5)), bad: (s) => J('It sounds like fear', men(s, -4)) },
    ],
    after: ['fo_dux_champion'],
  },
  {
    id: 'fo_dux_well', set: 'dux', p: 1.1, image: '🚰', title: 'The Well Smells', place: 'camp', when: officer,
    text: () => 'There is a dead goat in the only well. The next water is a day off. The men have had none since morning, and they are looking at you.',
    opts: [
      { say: 'Drink first, in front of them.', p: luck(0.55), good: (s) => J('It is only water with goat in it', men(s, 10)), bad: (s) => J('You are ill for nine days', body(s, -11), men(s, 7)) },
      { say: 'Dig another, in the noon heat.', p: check('stewardship', 8), good: (s) => J('Clean water at four fathoms', men(s, 5), skill(s, 'stewardship')), bad: (s) => J('Dry sand at nine', men(s, -6)) },
      { say: 'March in the dark.', good: (s) => J('Eleven men are missing by morning', men(s, -4)) },
    ],
  },
  {
    id: 'fo_dux_champion', set: 'dux', p: 1, great: true, image: '⚔', title: 'He Is Calling You by Name', place: 'field', when: (s) => officer(s) && s.year < 300,
    text: () => 'A horseman with gold on his arms rides up to your ditch each morning. He calls you by name, and then a dog, and waits. The army is watching.',
    opts: [
      { say: 'Go out to him alone.', p: check('martial', 12), good: (s) => J('You bring back his gold and his horse', men(s, 18), dig(s, 8), keep(s, 'a dead champion\'s gold'), later(s, 'fo_dux_brother', 7)), bad: (s) => J('Your own men drag you in', wound(s, 24), men(s, 6)) },
      { say: 'Have forty archers wait for him.', good: (s) => J('He falls, and nobody cheers', men(s, -8), dig(s, -2)) },
      { say: 'Send him a dog, in a cloak.', p: check('oratory', 11), good: (s) => J('Both armies laugh. He does not come again', men(s, 8), dig(s, 2)), bad: (s) => J('He sends back its head', men(s, -5)) },
    ],
  },
  {
    id: 'fo_dux_brother', set: 'dux', p: 0, image: '🗡', title: 'The Champion\'s Brother', place: 'tent', when: (s) => officer(s) && chose(s, 'fo_dux_champion', 0, true),
    text: () => 'A young man has walked in unarmed. He is the dead champion\'s brother. He wants the arm-rings for the grave, or a fight, whichever you like.',
    opts: [
      { say: 'Give him the rings.', good: (s) => J('He kneels, and tells you where they camp', men(s, 6), dig(s, 3), lose(s, 'a dead champion\'s gold')) },
      { say: 'Fight him.', p: check('martial', 10), good: (s) => J('He was better than his brother', men(s, 7), dig(s, 2)), bad: (s) => J('He was much better than his brother', wound(s, 18), lose(s, 'a dead champion\'s gold')) },
      { say: 'Put him in chains.', good: (s) => J('He is worth something', coin(s, 400), men(s, -5)) },
    ],
  },
  {
    id: 'fo_dux_bread', set: 'dux', p: 1, image: '🧺', title: 'Stones on Your Tent', place: 'tent', when: officer,
    text: () => 'The bread is half sand, for the third day. Stones are falling on the roof of your tent, and one came through. There are perhaps three hundred of them.',
    opts: [
      { say: 'Go out and eat a loaf.', p: check('oratory', 9), good: (s) => J('You break a tooth, and they cheer you', body(s, -1), men(s, 9)), bad: (s) => J('A stone takes you over the eye', wound(s, 6), men(s, -3)) },
      { say: 'Give them the contractor.', good: (s) => J('They make him eat it. All of it', men(s, 7), s.player.command ? dig(s, -2) : nerves(s, 2)) },
      { say: 'Arrest the front row.', p: check('martial', 10), good: (s) => J('The rest are in bed when you turn round', men(s, 2)), bad: (s) => J('The front row will not be arrested', men(s, -12), nerves(s, 8)) },
    ],
  },

  // ————— no set: any soldier, any year —————
  {
    id: 'fo_miles_hoard', p: 0.7, image: '🏺', title: 'Your Pick Hits a Pot', place: 'field', when: camp, cast: mate,
    text: (_s, c) => `Digging the ditch, you break a pot. Silver runs out over your boots. Only ${full(c)} has seen it. The centurion is forty paces off.`,
    opts: [
      { say: 'Stand on it until dark.', p: check('intrigue', 8), good: (s) => J('You halve it by feel', coin(s, 120), tent(s, 3)), bad: (s) => J('The centurion asks why you have stopped digging', coin(s, 15), regard(s, -5)) },
      { say: 'Shout.', good: (s) => J('The general takes it, and shakes your hand', regard(s, 7), coin(s, 25)) },
      { say: 'Share it with the whole tent.', good: (s) => J('Nobody asks you for money again. They give', coin(s, 25), tent(s, 11)) },
    ],
  },
  {
    id: 'fo_miles_snake', p: 0.8, image: '🐍', title: 'In the Helmet', place: 'tent', when: camp, cast: mate,
    text: (_s, c) => `The trumpet is sounding, and there is a snake asleep in your helmet. ${Nick(c)} says it is a lucky one. He says it from across the tent.`,
    opts: [
      { say: 'Tip it out.', p: luck(0.7), good: (s) => J('It goes into the centurion\'s tent', tent(s, 5)), bad: (s) => J('It goes up your arm', wound(s, 8)) },
      { say: 'Go bareheaded.', good: (s) => J('You are the only head on parade', regard(s, -5), nerves(s, -1)) },
      { say: 'Wear it to parade, round your neck.', p: check('martial', 9), good: (s) => J('They call you Snake from today', renown(s, 5), regard(s, 2)), bad: (s) => J('It wakes during the general\'s speech', wound(s, 6), renown(s, 3)) },
    ],
  },
  {
    id: 'fo_miles_boar', p: 0.8, image: '🌾', title: 'Boar!', place: 'camp', when: ranks,
    text: () => 'A wild boar has got into the camp and is coming down the main street through the cook-fires. It has a shirt on one tusk. You have a ladle.',
    opts: [
      { say: 'Stand in its way.', p: check('martial', 10), good: (s) => J('The century eats meat for two days', renown(s, 5), tent(s, 5)), bad: (s) => J('It does not go round you', wound(s, 11), tent(s, 3)) },
      { say: 'Open the general\'s kitchen door.', p: check('intrigue', 7), good: (s) => J('It goes in. The general comes out', tent(s, 8)), bad: (s) => J('You are seen holding the door', regard(s, -7)) },
      { say: 'Climb.', good: (s) => J('A good view, and a new nickname', nerves(s, -4), renown(s, -2)) },
    ],
  },
  {
    id: 'fo_miles_parcel', p: 0.7, image: '✉', title: 'A Parcel for Your Name', place: 'mess', when: ranks,
    text: () => 'Socks, a cheese, thirty denarii and a letter: "To my darling son." Your name is on it. You have never heard of this woman.',
    opts: [
      { say: 'Find the other man.', p: luck(0.6), good: (s) => J('He is in the ninth cohort. Now you are brothers', coin(s, 10), tent(s, 4), meet(s, 'centurion', 'the soldier of your own name', 1, vir(s, 'idem'))), bad: (s) => J('He fell in the spring. You write to her', nerves(s, 6), coin(s, 30)) },
      { say: 'Eat the cheese.', good: (s) => J('The socks fit, too', coin(s, 30), body(s, 2), later(s, 'fo_miles_mother', 6)) },
    ],
  },
  {
    id: 'fo_miles_mother', p: 0, image: '🚪', title: 'She Has Walked from Italy', place: 'camp', when: ranks,
    text: () => 'There is an old woman at the camp gate with another cheese. She asks for her son by your name. She looks at your feet: her socks.',
    opts: [
      { say: 'Tell her the truth.', good: (s) => J('She hits you with the cheese, before everyone', coin(s, -30), tent(s, 3), nerves(s, 5)) },
      { say: '"Mother!"', p: check('oratory', 11), good: (s) => J('Her eyes are bad, or she is kind', nerves(s, -8), coin(s, 20)), bad: (s) => J('"You are not even his height"', regard(s, -4), nerves(s, 8)) },
    ],
  },
  {
    id: 'fo_miles_dog', p: 0.7, image: '🐕', title: 'She Will Not Leave the Body', place: 'field', when: (s) => ranks(s) && dogless(s) && atWar(s),
    text: () => 'A big yellow bitch lies across a dead enemy on the edge of the field. She has let nobody near him for two days. She has not eaten.',
    opts: [
      { say: 'Bury him, and sit down beside her.', p: luck(0.75), good: (s) => J('At dark she gets up and follows you. She is Theria now', nerves(s, -5), dog(s, 'Theria')), bad: (s) => J('She goes off across the plain', wound(s, 4), nerves(s, 2)) },
      { say: 'Take his rings anyway.', p: check('martial', 8), good: (s) => J('They are gold', coin(s, 55), nerves(s, 4)), bad: (s) => J('She has your hand to the bone', wound(s, 9)) },
    ],
  },
  {
    id: 'fo_miles_boots', p: 0.9, image: '🚪', title: 'Somebody Has Your Boots', place: 'baths', when: ranks,
    text: () => 'You come out of the bath-house, and your boots are gone. There is one other pair on the bench, new, red, and an officer\'s.',
    opts: [
      { say: 'Wear the red ones.', p: luck(0.5), good: (s) => J('You are saluted all the way home', coin(s, 25), nerves(s, -3)), bad: (s) => J('They belong to the legate', regard(s, -9), body(s, -2)) },
      { say: 'Go barefoot, and look at feet.', p: check('intrigue', 8), good: (s) => J('He gives you the boots and a jug', renown(s, 1), tent(s, 3)), bad: (s) => J('A nail, and a week lame', wound(s, 4)) },
    ],
  },
  {
    id: 'fo_miles_captive', p: 0.6, image: '⛓', title: 'He Speaks Better Latin Than You', place: 'field', when: (s) => (general(s) || (ranks(s) && s.player.soldier!.rank >= 3)) && atWar(s) && roomFor(s, 'medicus'),
    text: (s) => `You have taken a man in a ditch. ${servus(s, 'medicus')} is a doctor. He was taken by the enemy last year, and now by you. He asks to be let go.`,
    opts: [
      { say: 'Keep him. A doctor!', good: (s) => J('He dresses your blisters without a word', body(s, 3), joins(s, 'medicus', servus(s, 'medicus'), 6, 30)) },
      { say: 'Sell him tonight.', good: (s) => J('The dealer does not haggle', coin(s, 300), nerves(s, 4)) },
      { say: 'Point him to the road.', good: (s) => J('He gives you his jar of salve', body(s, 5), meet(s, 'client', 'the doctor you let go', 2, servus(s, 'medicus'))) },
    ],
  },
  {
    id: 'fo_miles_bolt', p: 0.5, image: '⚡', title: 'The Standard Is Struck', place: 'camp', when: (s) => ranks(s) && oldGods(s),
    text: () => 'Lightning has hit the standard. The bearer is sitting down, smoking a little. The men say Jupiter has spoken, and that nobody should march tomorrow.',
    opts: [
      { say: 'Pick it up yourself.', p: luck(0.8), good: (s) => J('It is warm. They fall in behind you', renown(s, 7), regard(s, 4)), bad: (s) => J('There was a second one', wound(s, 14), renown(s, 5)) },
      { say: 'Agree with them.', good: (s) => J('It pours all day, and you are dry', tent(s, 6), regard(s, -5)) },
    ],
  },
  {
    id: 'fo_miles_wrong', p: 0.6, image: '⛺', title: 'This Is Not Your Camp', place: 'watchfires', when: (s) => low(s) && at(s, 'camp'),
    text: () => 'You lost the column in the fog. You find the fires, sit down and hold out your cup. Nobody at this fire is speaking Latin.',
    opts: [
      { say: 'Drink up, belch, and walk away.', p: check('intrigue', 9), good: (s) => J('You counted their tents on the way', renown(s, 8), regard(s, 6)), bad: (s) => J('They wonder about your boots', wound(s, 11)) },
      { say: 'Throw the cup and run.', p: check('martial', 8), good: (s) => J('You have never run like that', nerves(s, 4), renown(s, 2)), bad: (s) => J('A dart in the back of the leg', wound(s, 9), nerves(s, 5)) },
    ],
  },
];

/** Three draws: what the ranks meet, the river frontier for those who serve on it, and what comes to men who lead them. */
export const SOLDIER = CAMP.filter((f) => !['dux', 'ripa'].includes(f.set ?? '')), RIPA = CAMP.filter((f) => f.set === 'ripa'), DUX = CAMP.filter((f) => f.set === 'dux');
