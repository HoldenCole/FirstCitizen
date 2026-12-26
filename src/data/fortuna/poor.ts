// Chance for the small man (R727): the stair of a tenement, the moneylender, the dice, the freedman and the men who come
// from outside Rome. What is thrown from a window is paid for (Digest 9.3; Juvenal 3.268-277); a landlord could nail up a
// tenant's door for the rent (Digest 19.2.56, 20.2.9); an ox climbed to a third storey in the cattle market in 218 BC (Livy
// 21.62); the watch and its buckets are of AD 6; gaming for money was against the law outside the Saturnalia (Plautus, Miles
// 164; Digest 11.5; Martial 5.84); a runaway might not be hidden (Digest 11.4) and was tracked for a fee; aliens were put out
// of Rome in 126, 122 (allies) and 65 BC.
import type { GameState } from '../../engine/types';
import { isCitizen } from '../../engine/citizenState';
import { been, check, chose, gainProperty, inRome, keep, later, luck, owns, townsman, years, type Fors } from './types';
import { J, atHome, body, coin, dig, dog, dogless, femina, folk, freed, joins, meet, nerves, poor, pop, roomFor, servus, skill, stranger, vir, wound } from './manus';

type S = GameState;
/** any man of the street: no knight's ring, no broad stripe */
const street = (s: S): boolean => poor(s) || freed(s) || (stranger(s) && inRome(s));
const outsider = (s: S): boolean => stranger(s) && inRome(s);
const town = (s: S): boolean => atHome(s) && townsman(s);
const lender = (s: S): string => vir(s, 'fenus');
const old = (s: S): string => vir(s, 'senex');
const mateOf = (s: S): string => servus(s, 'conservus');

const HUMBLE: Fors[] = [
  // ————— the stair —————
  {
    id: 'fo_scala_pot', set: 'scala', p: 1.4, image: '🏺', title: 'From the Fifth Floor', place: 'street', when: poor,
    text: (s) => `Something wet, and then the pot it was in, come down on your head from the fifth floor. ${femina(s, 'scala')} looks out, sees you, and shuts the shutter.`,
    opts: [
      { say: 'Go up.', p: check('oratory', 6), good: (s) => J('She washes your tunic, and feeds you for a week', body(s, 2), nerves(s, -4), meet(s, 'client', 'the neighbour whose pot you forgave', 1, vir(s, 'scala'))), bad: (s) => J('She has a second pot', wound(s, 3)) },
      { say: 'Take the pot to the judge.', p: check('learning', 7), good: (s) => J('Thrown things are paid double', coin(s, 40)), bad: (s) => J('Four floors swear it was a pigeon', pop(s, -2)) },
      { say: 'Throw it back.', p: luck(0.35), good: (s) => J('Through the shutter. The street cheers', pop(s, 2), nerves(s, -5)), bad: (s) => J('Through the baker\'s awning', coin(s, -20)) },
    ],
    after: ['fo_scala_crack', 'fo_scala_door', 'fo_scala_fire', 'fo_scala_ox'],
  },
  {
    id: 'fo_scala_crack', set: 'scala', p: 1.1, image: '🚪', title: 'You Can See His Supper', place: 'chamber', when: poor,
    text: (s) => `The wall has opened in the night. Through the crack you can see ${old(s)}, next door, eating beans. The agent says that it has always been like that.`,
    opts: [
      { say: 'Prop it with the bed.', p: luck(0.6), good: (s) => J('It holds. You sleep on the floor', body(s, -1), nerves(s, 1)), bad: (s) => J('The bed goes through into the street', wound(s, 5), coin(s, -15)) },
      { say: 'Hang a cloth on it, and move out.', cost: 30, good: (s) => J('Two weeks later there is no wall', nerves(s, -3)) },
      { say: 'Share the beans.', good: (s) => J('He was a pilot once. He knows everybody', skill(s, 'intrigue'), nerves(s, -3)) },
    ],
  },
  {
    id: 'fo_scala_door', set: 'scala', p: 1.1, image: '🔑', title: 'Nailed Up', place: 'doorstep', when: poor,
    text: () => 'You owe a month. The agent has nailed your door shut with everything you own behind it. He is sitting on the stair, eating your cheese.',
    opts: [
      { say: 'Pay, and buy back the cheese.', cost: 35, good: (s) => J('He pulls the nails out with your own knife', nerves(s, 2)) },
      { say: 'Go in over the roofs.', p: check('martial', 8), good: (s) => J('You move house by the window', nerves(s, -4), skill(s, 'martial')), bad: (s) => J('The tiles are older than you thought', wound(s, 9)) },
      { say: 'Fetch every tenant he has done this to.', p: check('oratory', 9), good: (s) => J('Thirty people. He finds his hammer', pop(s, 3), folk(s, 2)), bad: (s) => J('They all owe him, too', coin(s, -45), nerves(s, 4)) },
    ],
  },
  {
    id: 'fo_scala_fire', set: 'scala', p: 0.9, great: true, image: '🔥', title: 'Smoke on the Stair', place: 'roofs', when: poor,
    text: (s) => `The second floor is burning. You are on the fourth, and there is still a stair. Above you ${old(s)} is knocking on his floor with a stick.`,
    opts: [
      { say: 'Go up for him.', p: check('martial', 8), good: (s) => J('You come out with him on your back', pop(s, 5), body(s, -4), later(s, 'fo_scala_chest', 9)), bad: (s) => J('The stair goes. You both jump', wound(s, 16), pop(s, 4), later(s, 'fo_scala_chest', 9)) },
      { say: 'Get your chest down.', good: (s) => J('You save the chest. The stick stops', nerves(s, 12), pop(s, -3)) },
      { say: 'Make a chain of buckets.', p: check('stewardship', 9), good: (s) => J('It stops at the third floor', pop(s, 6), folk(s, 3)), bad: (s) => J('The well is dry by the tenth bucket', coin(s, -60), body(s, -3)) },
    ],
  },
  {
    id: 'fo_scala_chest', set: 'scala', p: 0, image: '🔑', title: 'What the Old Man Left You', place: 'chamber', when: (s) => atHome(s) && been(s, 'fo_scala_fire') && !chose(s, 'fo_scala_fire', 1),
    text: (s) => `${old(s)} has died in his bed. He has left you an iron box and no key. A man at the door says that the old man owed him money.`,
    opts: [
      { say: 'Break it open in front of him.', p: luck(0.6), good: (s) => J('Forty years of a pilot\'s pay', coin(s, 420)), bad: (s) => J('One sandal, and a bill', coin(s, -70)) },
      { say: 'Sell him the box, shut.', p: check('stewardship', 8), good: (s) => J('He pays, and never tells you what was in it', coin(s, 160)), bad: (s) => J('He walks off laughing with it', coin(s, 30), nerves(s, 4)) },
    ],
  },
  {
    id: 'fo_scala_ox', set: 'scala', p: 0.8, image: '🐂', title: 'There Is an Ox on the Third Floor', place: 'chamber', when: poor,
    text: () => 'It got away from the cattle market, came up two flights of stairs, and is looking out of your window. Oxen can go up stairs. They cannot go down.',
    opts: [
      { say: 'Lead it down backwards, by the tail.', p: check('martial', 9), good: (s) => J('The butcher pays, and the street sings', coin(s, 35), pop(s, 4)), bad: (s) => J('It comes down the quick way, and so do you', wound(s, 10)) },
      { say: 'Charge people to come and see it.', p: luck(0.6), good: (s) => J('By noon they are queueing in the street', coin(s, 60), pop(s, 2)), bad: (s) => J('The floor gives way with thirty of them', coin(s, -50), pop(s, -3)) },
      { say: 'Tell the priests.', good: (s) => J('A great omen. They eat it, on your floor', pop(s, 2), body(s, 1)) },
    ],
  },

  // ————— the moneylender —————
  {
    id: 'fo_fenus_offer', set: 'fenus', p: 1.5, image: '💰', title: 'He Knows Your Name', place: 'tavern', when: street,
    text: (s) => `${lender(s)} lends money from the end table. He has heard about your rent. Eighty now, he says, and a hundred and twenty at the end of the season.`,
    opts: [
      { say: 'Take it.', good: (s) => J('He does not write it down. He never does', coin(s, 80), later(s, 'fo_fenus_due', 3)) },
      { say: 'Offer to collect for him instead.', p: check('martial', 7), good: (s) => J('You start tomorrow', coin(s, 40), pop(s, -3), later(s, 'fo_fenus_loom', 2)), bad: (s) => J('He has you tried out by his two men', wound(s, 5)) },
      { say: 'Tell the whole tavern his terms.', p: check('oratory', 9), good: (s) => J('Nine men get up and leave him', pop(s, 4)), bad: (s) => J('Nobody looks up. He does', nerves(s, 6)) },
    ],
    after: ['fo_fenus_book', 'fo_fenus_drowned'],
  },
  {
    id: 'fo_fenus_due', set: 'fenus', p: 0, image: '🗡', title: 'Two Men on the Stair', place: 'doorstep', when: (s) => !been(s, 'fo_fenus_drowned') && atHome(s) && chose(s, 'fo_fenus_offer', 0),
    text: (s) => `One is large, and the other is looking at your hands. ${lender(s)} sends his good wishes. It is a hundred and fifty now. There was a holiday.`,
    opts: [
      { say: 'Pay the hundred and fifty.', cost: 150, good: (s) => J('They wish you good day', nerves(s, -2)) },
      { say: 'Fight on the stair, where it is narrow.', p: check('martial', 9), good: (s) => J('They go down it together. It is a hundred now', coin(s, -100), pop(s, 2)), bad: (s) => J('They leave two of your fingers bent', wound(s, 12), coin(s, -60)) },
      { say: 'Work it off, carrying for him.', good: (s) => J('Three months of sacks, before dawn', body(s, -6), nerves(s, 5)) },
    ],
  },
  {
    id: 'fo_fenus_loom', set: 'fenus', p: 0, image: '🧺', title: 'She Has a Loom', place: 'loom', when: (s) => !been(s, 'fo_fenus_drowned') && atHome(s) && chose(s, 'fo_fenus_offer', 1, true),
    text: (s) => `Your first call is on ${femina(s, 'vidua')}, a widow, with three children on one mat. She owes sixty. There is a loom. He told you to bring the loom.`,
    opts: [
      { say: 'Take the loom.', good: (s) => J('It is lighter than you thought', coin(s, 30), nerves(s, 9), pop(s, -4)) },
      { say: 'Pay it for her.', cost: 60, good: (s) => J('She has a brother on the docks. He finds you', pop(s, 3), meet(s, 'client', 'the docker whose sister\'s loom you saved', 2, vir(s, 'vidua'))) },
      { say: 'Say that nobody lives there.', p: check('intrigue', 8), good: (s) => J('He crosses her out', nerves(s, -4)), bad: (s) => J('He sends his two men. To her, and then to you', wound(s, 8), nerves(s, 6)) },
    ],
  },
  {
    id: 'fo_fenus_book', set: 'fenus', p: 1, image: '🧾', title: 'It Fell Out of His Cloak', place: 'street', when: (s) => !been(s, 'fo_fenus_drowned') && street(s) && been(s, 'fo_fenus_offer'),
    text: (s) => `${lender(s)} has dropped something, getting into his litter. It is his book: two hundred names, and what they owe.`,
    opts: [
      { say: 'Burn it in the street.', p: luck(0.6), good: (s) => J('They are dancing on the third floor', pop(s, 8), folk(s, 3)), bad: (s) => J('He had a second one. They saw who did it', pop(s, 6), wound(s, 9)) },
      { say: 'Sell it back to him.', p: check('intrigue', 9), good: (s) => J('He counts it out with his lips moving', coin(s, 220)), bad: (s) => J('His men collect it for nothing', wound(s, 7)) },
      { say: 'Learn it by heart, and return it.', good: (s) => J('You know who owes what, all down the hill', skill(s, 'intrigue'), coin(s, 20)) },
    ],
  },
  {
    id: 'fo_fenus_drowned', set: 'fenus', p: 0.7, image: '⚱', title: 'They Have Pulled Him Out of the River', place: 'river', when: (s) => street(s) && been(s, 'fo_fenus_offer'),
    text: (s) => `${lender(s)} was found under the bridge with a millstone round his neck. Two hundred people had a reason. An officer is asking each of them where he was.`,
    opts: [
      { say: '"At home. Ask the old man next door."', p: luck(0.75), good: (s) => J('He swears to it, and to anything else', nerves(s, -6)), bad: (s) => J('He tells the truth: you were out', coin(s, -50), nerves(s, 9)) },
      { say: 'Point at his two men.', p: check('oratory', 8), good: (s) => J('It was them, as it happens', pop(s, 3), dig(s, 1)), bad: (s) => J('They hear about it by evening', wound(s, 10)) },
      { say: 'Go to the funeral.', good: (s) => J('His widow, alone. She needs a man who can count', coin(s, 60), later(s, 'fo_fenus_widow', 3)) },
    ],
  },
  {
    id: 'fo_fenus_widow', set: 'fenus', p: 0, image: '👁', title: 'His Widow Has a Proposal', place: 'study', when: (s) => atHome(s) && chose(s, 'fo_fenus_drowned', 2),
    text: (s) => `${femina(s, 'fenus')} has her husband's table, his strongbox and his trade. She wants a partner whom the street likes. A quarter of it, she says.`,
    opts: [
      { say: 'Take the quarter.', good: (s) => J('You are at the end table now', coin(s, 300), pop(s, -8), nerves(s, 4)) },
      { say: 'Talk her into fair terms first.', p: check('oratory', 10), good: (s) => J('One in a hundred, and nobody is thrown in the river', coin(s, 180), pop(s, 4)), bad: (s) => J('She finds a harder man', nerves(s, 3)) },
      { say: 'Buy your friends\' names out of the book.', cost: 80, good: (s) => J('They do not know how to look at you', folk(s, 4), pop(s, 3)) },
    ],
  },

  // ————— the dice —————
  {
    id: 'fo_talus_run', set: 'talus', p: 1.4, image: '🎲', title: 'Six Times Running', place: 'tavern', when: street,
    text: () => 'You sat down with four coins. You have thrown the Venus six times running, and the whole tavern is standing behind you. There are ninety on the table.',
    opts: [
      { say: 'Once more, for all of it.', p: luck(0.48), good: (s) => J('Seven', coin(s, 180), pop(s, 2)), bad: (s) => J('Four ones: the Dog', nerves(s, 5)) },
      { say: 'Stand up with it.', p: luck(0.7), good: (s) => J('They let you through', coin(s, 90)), bad: (s) => J('A man goes out just before you', coin(s, 90), later(s, 'fo_talus_alley', 0)) },
      { say: 'Wine for the house.', good: (s) => J('They carry you home, and get the wrong house', coin(s, 25), pop(s, 5)) },
    ],
    after: ['fo_talus_loaded', 'fo_talus_raid', 'fo_talus_deed'],
  },
  {
    id: 'fo_talus_alley', set: 'talus', p: 0.7, image: '🌑', title: 'The Man Who Lost', place: 'street', when: (s) => street(s) && been(s, 'fo_talus_run'),
    text: () => 'He is waiting in the dark by the fountain. He has a stone in his hand and he is crying. It was the rent, he says. She does not know.',
    opts: [
      { say: 'Give it back to him.', cost: 40, good: (s) => J('He never plays again. He tells everybody', pop(s, 3), meet(s, 'client', 'the gambler whose rent you gave back', 2, vir(s, 'talus'))) },
      { say: 'Take the stone away from him.', p: check('martial', 7), good: (s) => J('He sits down on the kerb. You go home', nerves(s, 3)), bad: (s) => J('He was not alone', wound(s, 9), coin(s, -60)) },
      { say: 'Toss him for it.', p: luck(0.5), good: (s) => J('He loses that, too', coin(s, 20), nerves(s, 4)), bad: (s) => J('He runs all the way', coin(s, -40), nerves(s, -3)) },
    ],
  },
  {
    id: 'fo_talus_loaded', set: 'talus', p: 1, image: '🎲', title: 'It Always Falls on the One', place: 'tavern', when: (s) => street(s) && been(s, 'fo_talus_run'),
    text: (s) => `A die rolled under the bench. You throw it nine times down there: nine ones. It belongs to ${servus(s, 'caupo')}, who keeps the house and is pouring your wine.`,
    opts: [
      { say: 'Shout it.', p: luck(0.6), good: (s) => J('They pull the bar down. You all get paid', coin(s, 70), pop(s, 3)), bad: (s) => J('It is not in your hand when they look', wound(s, 6), pop(s, -2)) },
      { say: 'Show him the die, and wink.', p: check('intrigue', 8), good: (s) => J('You drink free, and win on market days', coin(s, 90)), bad: (s) => J('He has a cousin with a cudgel', wound(s, 7)) },
      { say: 'Keep it, and play elsewhere.', p: check('intrigue', 10), good: (s) => J('Three taverns in one night', coin(s, 150), keep(s, 'a loaded die')), bad: (s) => J('The third tavern knows that trick', wound(s, 10)) },
    ],
  },
  {
    id: 'fo_talus_raid', set: 'talus', p: 1, image: '🏛', title: 'Nobody Move', place: 'tavern', when: (s) => street(s) && s.month !== 11,
    text: () => 'The officer is in the door with six men, and gaming for money is against the law. There are dice, coins and forty guilty faces. You are nearest the lamp.',
    opts: [
      { say: 'Knock over the lamp.', p: luck(0.65), good: (s) => J('In the dark, everybody\'s money is yours', coin(s, 45), pop(s, 3)), bad: (s) => J('The straw catches. You are the one they caught', coin(s, -50), pop(s, -2)) },
      { say: 'Swallow the dice.', good: (s) => J('No dice, no game', body(s, -2), pop(s, 5)) },
      { say: '"We were praying."', p: check('oratory', 9), good: (s) => J('Forty men kneel down', pop(s, 4)), bad: (s) => J('He asks you for the prayer', coin(s, -30)) },
    ],
  },
  {
    id: 'fo_talus_deed', set: 'talus', p: 0.6, great: true, image: '📜', title: 'He Puts a Shop on the Table', place: 'tavern', when: (s) => street(s) && s.player.money >= 60 && !owns(s, 'workshop'),
    text: (s) => `${vir(s, 'deed')} is drunk, and has lost everything but his fuller's shop. He lays the deed beside the dice. Against it he wants three hundred, or your word for it.`,
    opts: [
      { say: 'Throw.', p: luck(0.46), good: (s) => J('He signs. His hand does not shake at all', gainProperty(s, 'workshop', 45)), bad: (s) => J('You owe more than you have ever seen', coin(s, -300), nerves(s, 12)) },
      { say: 'Lend him his fare, and take him home.', cost: 10, good: (s) => J('He wakes up, and remembers who did it', meet(s, 'client', 'the fuller whose shop you would not play for', 2, vir(s, 'deed')), pop(s, 2)) },
      { say: 'Switch the dice.', p: check('intrigue', 11), good: (s) => J('A shop, and looking behind you', gainProperty(s, 'workshop', 45), nerves(s, 6)), bad: (s) => J('They break the hand that did it', wound(s, 17), pop(s, -5)) },
    ],
  },

  // ————— the freedman and the runaway —————
  {
    id: 'fo_catena_door', set: 'catena', p: 1.5, image: '🚪', title: 'You Know That Knock', place: 'doorstep', when: freed,
    text: (s) => `Two, and then one: the slaves' knock, from your old house. ${mateOf(s)} is on the step with a fetter on one ankle. You shared a blanket for nine years.`,
    opts: [
      { say: 'Pull him inside.', good: (s) => J('He eats standing up', nerves(s, 6), later(s, 'fo_catena_dogs', 1)) },
      { say: 'Give him your cloak and a loaf.', cost: 15, good: (s) => J('He knocks on the wall as he goes: two, and one', nerves(s, 5), later(s, 'fo_catena_letter', 30)) },
      { say: 'Take him back, and speak for him.', p: check('oratory', 9), good: (s) => J('He is not branded. He nods to you, once', dig(s, 1), nerves(s, 4)), bad: (s) => J('They brand him while you are still talking', nerves(s, 14)) },
    ],
  },
  {
    id: 'fo_catena_dogs', set: 'catena', p: 0, image: '⛓', title: 'The Slave-Catcher', place: 'doorstep', when: (s) => atHome(s) && chose(s, 'fo_catena_door', 0),
    text: (s) => `${vir(s, 'venator')} hunts runaways at so much a head. His dogs have sat down at your door. He is very polite. He asks what is in the big jar.`,
    opts: [
      { say: '"Oil. Break it, and pay for it."', p: check('intrigue', 8), good: (s) => J('He looks at the jar, and at you, and whistles the dogs', nerves(s, 5), later(s, 'fo_catena_ship', 1)), bad: (s) => J('He breaks it. There is no oil in it', coin(s, -120), nerves(s, 12)) },
      { say: 'Buy the dogs a bone.', cost: 60, good: (s) => J('He never saw this street', later(s, 'fo_catena_ship', 1)) },
      { say: 'Let him in.', good: (s) => J('He pays you a third', coin(s, 40), nerves(s, 16)) },
    ],
  },
  {
    id: 'fo_catena_ship', set: 'catena', p: 0, image: '⚓', title: 'A Berth for a Cook', place: 'docks', when: (s) => atHome(s) && been(s, 'fo_catena_dogs') && !chose(s, 'fo_catena_dogs', 2),
    text: (s) => `A captain will take ${mateOf(s)} to Massilia as his cook, and ask nothing, for forty denarii. The fetter is still on. It has your old master's name on it.`,
    opts: [
      { say: 'Pay, and file it off yourself.', cost: 40, good: (s) => J('He keeps half of the iron, and you keep half', keep(s, 'half of a fetter'), nerves(s, -8), later(s, 'fo_catena_letter', 26)) },
      { say: 'File it off, and let him swim out.', p: luck(0.6), good: (s) => J('An arm comes over the side for him', nerves(s, -3), later(s, 'fo_catena_letter', 26)), bad: (s) => J('You watch until it is too dark', nerves(s, 12)) },
    ],
  },
  {
    id: 'fo_catena_letter', set: 'catena', p: 0, image: '✉', title: 'Two Knocks, and Then One', place: 'doorstep', when: (s) => atHome(s) && been(s, 'fo_catena_door'),
    text: (s) => `It is a sailor with a jar and a bag. ${mateOf(s)} has two boats at Massilia now, and a wife. Would you like a third of a third one?`,
    opts: [
      { say: 'Take the bag.', good: (s) => J('It is what a man costs, to the coin', coin(s, 500)) },
      { say: 'Put it into the boat.', p: luck(0.65), good: (s) => J('Corn, wine, and three good seasons', coin(s, 950)), bad: (s) => J('A rock off Corsica. Everyone swam', nerves(s, 4)) },
      { say: 'Ask him for his best cook.', good: (s) => J('He sends his wife\'s brother, who can keep accounts', coin(s, 120), roomFor(s, 'dispensator') ? joins(s, 'dispensator', servus(s, 'cocus'), 6, 75, true) : folk(s, 1)) },
    ],
  },
  {
    id: 'fo_catena_claim', set: 'catena', p: 1, image: '⚖', title: '"That One Is Mine"', place: 'street', when: freed, mark: ['market', 'A stranger has you by the arm.'],
    text: () => 'A stranger takes you by the arm in the market and says that you ran away from him at Capua. He has two witnesses, and they have practised.',
    opts: [
      { say: 'Shout for everyone who knows you.', p: check('oratory', 7), good: (s) => J('The whole fish market walks to the praetor with you', pop(s, 5), folk(s, 2)), bad: (s) => J('A night in his cellar, until your patron comes', wound(s, 5), nerves(s, 11)) },
      { say: 'Ask him which ear is notched.', p: check('intrigue', 8), good: (s) => J('He says the left. You have no notch', dig(s, 3), coin(s, 60)), bad: (s) => J('One of the witnesses knows your ears', nerves(s, 9), coin(s, -40)) },
      { say: 'Break his grip, and his nose.', p: check('martial', 7), good: (s) => J('He is not seen again', nerves(s, -6), pop(s, 2)), bad: (s) => J('You struck a citizen, before witnesses', coin(s, -70)) },
    ],
  },
  {
    id: 'fo_catena_block', set: 'catena', p: 0.9, image: '⛓', title: 'Number Eleven', place: 'steps', when: freed,
    text: (s) => `The dealers have forty on the platform with chalk on their feet. Number eleven has your own hands, exactly. He says that his name is ${servus(s, 'frater')}. That was your brother's.`,
    opts: [
      { say: 'Buy him, whatever he costs.', cost: 350, good: (s) => J('He does not let go of your sleeve', nerves(s, -14), folk(s, 1), roomFor(s, 'vilicus') ? joins(s, 'vilicus', servus(s, 'frater'), 5, 100, true) : '') },
      { say: 'Say that he has the falling sickness.', p: check('oratory', 9), good: (s) => J('Nobody bids. You get him for ninety', coin(s, -90), nerves(s, -12), folk(s, 1)), bad: (s) => J('A mine buys him, because it does not matter there', nerves(s, 18)) },
      { say: 'Ask who bought him, and follow.', good: (s) => J('A villa at Tibur. You know where he is now', nerves(s, 8), skill(s, 'intrigue')) },
    ],
  },

  // ————— from outside: an ally's or a provincial's life in Rome —————
  {
    id: 'fo_patria_word', set: 'patria', p: 1.4, image: '🗣', title: 'Say "Onion"', place: 'street', when: outsider,
    text: () => 'The greengrocer makes you say "onion" again. He calls his wife out to hear it, and then the barber. There are thirty people now. They all want an onion.',
    opts: [
      { say: 'Say it louder, and sell them onions.', p: check('oratory', 7), good: (s) => J('You sell his whole stall', pop(s, 4), coin(s, 15)), bad: (s) => J('They throw them', pop(s, -2), nerves(s, 4)) },
      { say: 'Hit him with one.', p: check('martial', 6), good: (s) => J('A good throw, and a bad onion', nerves(s, -5), pop(s, 1)), bad: (s) => J('The barber has brothers', wound(s, 6)) },
      { say: 'Pay a schoolboy to teach you.', cost: 25, good: (s) => J('By winter you sound like the Subura', skill(s, 'oratory')) },
    ],
    after: ['fo_patria_envoys', 'fo_patria_god', 'fo_patria_ashes'],
  },
  {
    id: 'fo_patria_envoys', set: 'patria', p: 1, image: '👥', title: 'Six Men From Home', place: 'doorstep', when: outsider,
    text: () => 'Your home town has sent envoys to Rome about its water. For three weeks nobody has let them in. They have eaten their mule. They are on your step.',
    opts: [
      { say: 'Speak for them yourself.', p: check('oratory', 10), good: (s) => J('They get the water, and put your name on it', dig(s, 5), folk(s, 5)), bad: (s) => J('The clerk tells you to come back in spring', dig(s, -1), folk(s, 1)) },
      { say: 'Tell them whom to pay.', p: check('intrigue', 7), good: (s) => J('It costs them a silver cup, and you get one too', coin(s, 60), folk(s, 2)), bad: (s) => J('It was the wrong man', coin(s, -40)) },
      { say: 'Six beds on the floor.', cost: 30, good: (s) => J('They sing at night. You know all the songs', nerves(s, -6), folk(s, 2)) },
    ],
  },
  {
    id: 'fo_patria_god', set: 'patria', p: 0.9, image: '🗿', title: 'Your God Is for Sale', place: 'yard', when: (s) => outsider(s) && s.year < 330, mark: ['market', 'A stone god, with a price on it.'],
    text: () => 'There is a stone god at the dealer\'s, with a price on his knee. You know the chipped nose. He stood in the temple at home, and you broke it.',
    opts: [
      { say: 'Buy him, and send him home.', cost: 120, good: (s) => J('They meet the cart with flutes', dig(s, 3), folk(s, 4)) },
      { say: 'Steal him tonight.', p: check('intrigue', 10), good: (s) => J('He is heavier than a god should be', nerves(s, -6), folk(s, 5)), bad: (s) => J('He falls off the cart, onto you', wound(s, 11)) },
      { say: 'Tell buyers what happened to the thief.', p: check('oratory', 8), good: (s) => J('He gives you the god to be rid of him', dig(s, 2), folk(s, 4)), bad: (s) => J('It doubles the price', nerves(s, 3)) },
    ],
  },
  {
    id: 'fo_patria_ashes', set: 'patria', p: 1, image: '⚱', title: 'He Is in the Jar', place: 'doorstep', when: outsider,
    text: (s) => `A carter unloads a jar with your name on it. It is ${vir(s, 'cinis')}, from your street at home. He died in the next room to yours. You never knew.`,
    opts: [
      { say: 'Take him home to his mother.', good: (s) => J('She has kept his bed made', body(s, -2), nerves(s, -3), folk(s, 3)) },
      { say: 'Find out what he died of.', p: check('intrigue', 8), good: (s) => J('Of a lodger, who had his money. You get it back', coin(s, 130), dig(s, 1)), bad: (s) => J('You find the lodger. He finds you first', wound(s, 9)) },
    ],
  },
  {
    id: 'fo_patria_gate', set: 'patria', p: 2, image: '📜', title: 'All Strangers Out by the Kalends', place: 'rostra', when: (s) => outsider(s) && !isCitizen(s) && (years(s, -126, -122) || years(s, -65, -64)),
    text: () => 'It is on a white board: every man who is not a citizen must leave the city. Your neighbour is reading it aloud slowly. He looks up when he comes to you.',
    opts: [
      { say: 'Live in the cellar for a month.', p: luck(0.7), good: (s) => J('Nobody counts cellars', body(s, -3), nerves(s, 6)), bad: (s) => J('He was not a good neighbour', coin(s, -50), dig(s, -2)) },
      { say: 'Buy a grandfather.', cost: 90, good: (s) => J('He was born at Tusculum, and he has your ears', skill(s, 'intrigue'), keep(s, 'a bought grandfather')) },
      { say: 'Sing on the way out, all of you.', p: check('oratory', 8), good: (s) => J('Half the city lines the road', pop(s, 6)), bad: (s) => J('It rains, and nobody comes', nerves(s, 7), pop(s, 2)) },
    ],
  },

  // ————— at home in the small town —————
  {
    id: 'fo_vicus_well', set: 'vicus', p: 1.4, image: '🚰', title: 'The Next Village Has a Longer Rope', place: 'town', when: town,
    text: () => 'The well between the two villages is nearly dry. The men of the next one come at night with a longer rope. Yours are sharpening things.',
    opts: [
      { say: 'Lead them.', p: check('martial', 8), good: (s) => J('The well is yours, and three heads are broken', dig(s, 3), pop(s, 3)), bad: (s) => J('One of the heads is yours', wound(s, 10)) },
      { say: 'Propose a match for it: eleven a side.', p: check('oratory', 7), good: (s) => J('They lose, and they keep their word', dig(s, 4), nerves(s, -4)), bad: (s) => J('You lose, and you keep your word', dig(s, -2)) },
      { say: 'Dig it deeper, both villages.', cost: 60, good: (s) => J('Water at nineteen feet, and two weddings', folk(s, 4)) },
    ],
    after: ['fo_vicus_mule', 'fo_vicus_bandit', 'fo_vicus_wolf'],
  },
  {
    id: 'fo_vicus_mule', set: 'vicus', p: 1.1, image: '🐎', title: 'The Army Needs a Mule', place: 'town', when: town,
    text: () => 'A soldier has hold of your mule. The army needs it, he says, and shows you a paper, upside down. He holds his sword the right way up.',
    opts: [
      { say: 'Read him his own paper.', p: check('learning', 6), good: (s) => J('It is a laundry list. He goes red, and goes', pop(s, 3), nerves(s, -4)), bad: (s) => J('It is a real one. He takes the cart, too', coin(s, -60)) },
      { say: 'Let the mule decide.', p: luck(0.6), good: (s) => J('He is thrown at the second gate', pop(s, 2)), bad: (s) => J('It likes him', coin(s, -45), nerves(s, 3)) },
      { say: 'Give him dinner, and a worse mule.', cost: 12, good: (s) => J('He will come here first next year', nerves(s, 1), skill(s, 'intrigue')) },
    ],
  },
  {
    id: 'fo_vicus_bandit', set: 'vicus', p: 0.9, image: '🔥', title: 'The Man in Your Barn', place: 'farm', when: town,
    text: (s) => `He has an arrow in his thigh, and takes off his cap. He is ${vir(s, 'latro')}, who robs the coast road. There are five hundred denarii on his head.`,
    opts: [
      { say: 'Pull out the arrow.', p: check('learning', 7), good: (s) => J('He is gone in three nights. Your sheep are never touched', body(s, 1), meet(s, 'centurion', 'the bandit you pulled an arrow out of', 2, vir(s, 'latro'))), bad: (s) => J('He dies polite. You bury him in the dark', nerves(s, 9)) },
      { say: 'Send for the soldiers.', p: luck(0.7), good: (s) => J('They pay, less the clerk\'s share', coin(s, 420), pop(s, -4)), bad: (s) => J('The barn is empty, and then it is on fire', coin(s, -120), nerves(s, 6)) },
    ],
  },
  {
    id: 'fo_vicus_wolf', set: 'vicus', p: 1, image: '🐺', title: 'Nine Sheep in One Night', place: 'farm', when: (s) => town(s),
    text: () => 'Nine sheep dead, and none eaten. The shepherd says that it was a man in a wolf\'s skin. He says he can tell you which man, for a sheep.',
    opts: [
      { say: 'Sit up with a spear.', p: check('martial', 8), good: (s) => J('A she-wolf, and very real. You have the skin', pop(s, 3), keep(s, 'a wolf\'s skin')), bad: (s) => J('It comes in behind you', wound(s, 11)) },
      { say: 'Watch the shepherd.', p: check('intrigue', 7), good: (s) => J('He sells the meat at the next market', coin(s, 50), skill(s, 'intrigue')), bad: (s) => J('He watches you watching', coin(s, -30)) },
      { say: 'Give him the sheep.', good: (s) => J('He names your neighbour. The village believes it', nerves(s, 5), pop(s, -2)) },
    ],
  },
  {
    id: 'fo_vicus_stage', set: 'vicus', p: 0.9, image: '🎭', title: 'The Ghost Is Drunk', place: 'theatre', when: town,
    text: () => 'The players have come, all four, and the whole district is on the grass. Their ghost is too drunk to stand. They need a man who can moan.',
    opts: [
      { say: 'Moan.', p: check('oratory', 7), good: (s) => J('Two women faint. You are famous as far as the river', pop(s, 5), nerves(s, -6)), bad: (s) => J('You fall off the stage, into the flutes', pop(s, 2), wound(s, 3)) },
      { say: 'Prop him up from behind.', good: (s) => J('He weighs you down for two hours. He is excellent', coin(s, 10), nerves(s, -3)) },
      { say: 'Tell them it is a comedy now.', p: luck(0.5), good: (s) => J('It is much better', pop(s, 4)), bad: (s) => J('The elders wanted the ghost', pop(s, -3)) },
    ],
  },

  // ————— no set: anybody poor, any year —————
  {
    id: 'fo_imus_wrong', p: 0.8, image: '🗡', title: 'So Good to See You, Cousin', place: 'street', when: street,
    text: (s) => `Three men push you against a wall. "This is from the husband, ${vir(s, 'alius')}." You are not ${vir(s, 'alius')}. They have heard that one before.`,
    opts: [
      { say: 'Prove it.', p: check('oratory', 7), good: (s) => J('They apologise, and buy you a drink', nerves(s, -2), skill(s, 'intrigue')), bad: (s) => J('You talk just like him', wound(s, 9)) },
      { say: 'Hit the middle one.', p: check('martial', 9), good: (s) => J('The other two were hired by the day', nerves(s, -5), pop(s, 1)), bad: (s) => J('It was the wrong one to hit', wound(s, 12)) },
      { say: 'Tell them where he lives.', p: luck(0.5), good: (s) => J('You guessed well', nerves(s, 4)), bad: (s) => J('That is where their mother lives', wound(s, 10)) },
    ],
  },
  {
    id: 'fo_imus_drain', p: 0.7, image: '💍', title: 'Something Shines in the Drain', place: 'street', when: street,
    text: () => 'There is a ring in the street drain, an arm\'s length down, with a red stone. A slave woman is looking along the kerb, white as plaster.',
    opts: [
      { say: 'Put your arm in, and call her.', good: (s) => J('She will not be beaten tonight. She says whose house', nerves(s, -5), meet(s, 'informer', 'the maid whose mistress\'s ring you found', 1, femina(s, 'anulus'))) },
      { say: 'Wait until she has gone.', p: luck(0.6), good: (s) => J('Gold, and a real garnet', coin(s, 140), nerves(s, 5)), bad: (s) => J('It is glass, and something bites you', wound(s, 5)) },
    ],
  },
  {
    id: 'fo_imus_mourner', p: 0.8, image: '🕯', title: 'Wanted: Men Who Can Cry', place: 'tomb', when: (s) => street(s) && s.year < 380,
    text: () => 'The undertaker is short of mourners for a rich man nobody liked. Ten denarii to weep as far as the gate. Twenty if you tear something.',
    opts: [
      { say: 'Tear your tunic.', p: check('oratory', 6), good: (s) => J('The widow asks if you knew him', coin(s, 25), nerves(s, -2)), bad: (s) => J('You start laughing, and cannot stop', pop(s, 3), nerves(s, -5)) },
      { say: 'Cry about the money he owed you.', p: check('intrigue', 9), good: (s) => J('The heir pays you to be quiet', coin(s, 90)), bad: (s) => J('He owed it to eleven others, too', wound(s, 4), pop(s, 2)) },
      { say: 'Follow him for nothing.', good: (s) => J('You are the only one. The heir sees it', dig(s, 1), meet(s, 'client', 'the heir whose father you followed to the tomb', 1, vir(s, 'heres'))) },
    ],
  },
  {
    id: 'fo_imus_flood', p: 1, image: '🌊', title: 'The Tiber Is in the Street', place: 'river', when: (s) => street(s) && (s.month >= 10 || s.month <= 3),
    text: () => 'The river is up to the first floor. Down the middle of the street come a wine jar, a door and a pig. The pig is standing on the door.',
    opts: [
      { say: 'Swim for the pig.', p: check('martial', 7), good: (s) => J('It pulls you in, in the end', coin(s, 30), body(s, 3)), bad: (s) => J('The door hits you. The pig does well', wound(s, 7)) },
      { say: 'Pole a raft to the roofs.', p: check('stewardship', 8), good: (s) => J('Nineteen people and a grandmother', pop(s, 6), folk(s, 2)), bad: (s) => J('It turns over at the corner', body(s, -6), pop(s, 2)) },
      { say: 'Fish for wine jars.', p: luck(0.7), good: (s) => J('Falernian! Some merchant is crying', coin(s, 55)), bad: (s) => J('Vinegar, and a cold on the chest', body(s, -4)) },
    ],
  },
  {
    id: 'fo_imus_horse', p: 0.7, image: '🐎', title: 'Coming Down the Hill', place: 'street', when: street, mark: ['subura', 'A cart is coming down the hill alone.'],
    text: () => 'A wagon has lost its driver at the top of the slope. The mules are running, with half a column behind them. A child is sitting in the road.',
    opts: [
      { say: 'Go for the child.', p: check('martial', 8), good: (s) => J('You have the child and it has the hoop', pop(s, 6), meet(s, 'client', 'the mason whose child you pulled from under a cart', 2, vir(s, 'plaustrum'))), bad: (s) => J('The child is safe. Your leg is not', wound(s, 16), pop(s, 6)) },
      { say: 'Go for the mules.', p: check('martial', 10), good: (s) => J('They stop a yard short. The contractor pays you', coin(s, 60), pop(s, 4)), bad: (s) => J('They stop on the baker', wound(s, 9), pop(s, -2)) },
    ],
  },
  {
    id: 'fo_imus_sausage', p: 0.8, image: '🐕', title: 'She Has Eleven Sausages', place: 'street', when: (s) => street(s) && dogless(s),
    text: () => 'A thin brindled bitch comes round the corner with a string of sausages, and hides behind your legs. The butcher comes round the corner with a cleaver.',
    opts: [
      { say: 'Point the wrong way.', p: check('intrigue', 6), good: (s) => J('She gives you four of them, and her name is Lycisca', body(s, 1), dog(s, 'Lycisca')), bad: (s) => J('There is one hanging from your belt', coin(s, -12), pop(s, 2)) },
      { say: 'Pay for them, and for her.', cost: 15, good: (s) => J('Lycisca sleeps on your feet', nerves(s, -5), dog(s, 'Lycisca')) },
      { say: 'Give her up.', good: (s) => J('He gives you a sausage. You do not eat it', nerves(s, 5)) },
    ],
  },
  {
    id: 'fo_imus_litter', p: 0.8, image: '👑', title: 'His Litter Will Not Go Round', place: 'street', when: street,
    text: () => 'Eight bearers, two runners and a fat man, and a very narrow street. A runner tells you to lie down, so that they can step over you.',
    opts: [
      { say: 'Lie down, and get up half way.', p: luck(0.5), good: (s) => J('He goes into the fuller\'s vat. The street eats free', pop(s, 7)), bad: (s) => J('They were ready for it', wound(s, 8), pop(s, 2)) },
      { say: 'Take a pole, and help them turn.', p: check('stewardship', 6), good: (s) => J('He remembers a useful face', coin(s, 30), folk(s, 1)), bad: (s) => J('It sticks fast. You are there until dark', nerves(s, 5)) },
      { say: '"After you, Father!"', p: check('oratory', 9), good: (s) => J('The whole street wants to see his face', pop(s, 5), coin(s, 25)), bad: (s) => J('He does have a son. He is one of the runners', wound(s, 5)) },
    ],
  },
  {
    id: 'fo_imus_baby', p: 0.6, image: '👦', title: 'He Will Not Let Go of Your Thumb', place: 'tavern', when: street,
    text: () => 'A woman asked you to hold her baby for a moment, at the fountain. That was before noon. It is dark now. He has two teeth, and he likes you.',
    opts: [
      { say: 'Carry him down every street, calling.', p: luck(0.7), good: (s) => J('She was run down by a mule. She kisses your feet', pop(s, 4), meet(s, 'client', 'the porter whose baby you carried about all night', 2, vir(s, 'infans'))), bad: (s) => J('A childless potter takes him. You go by sometimes', nerves(s, 5), pop(s, 2)) },
      { say: 'Leave him at a rich man\'s door.', p: luck(0.5), good: (s) => J('A light, and a voice, and the door shuts', nerves(s, 4)), bad: (s) => J('The porter runs after you with him', pop(s, -3), nerves(s, 6)) },
    ],
  },
];

/** Each draws its own: the poor man of the tenement, the freedman, the man born outside Rome, and the man of a country town. */
export const POOR = HUMBLE.filter((f) => !['catena', 'patria', 'vicus'].includes(f.set ?? '')), LIBERTUS = HUMBLE.filter((f) => f.set === 'catena'), SOCIUS = HUMBLE.filter((f) => f.set === 'patria'), MUNICEPS = HUMBLE.filter((f) => f.set === 'vicus');
