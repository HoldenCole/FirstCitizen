// Chance in the palace (R727): the emperor in Rome. A slave gave himself out for Agrippa Postumus in AD 16, another man for
// Drusus in 31, and three for Nero (Tacitus, Annals 2.39-40, 5.10; Histories 2.8); Nero and Verus walked the streets by night in
// cloaks and came home bruised (Suetonius, Nero 26; Augustan History, Verus 4); a guest of Claudius who stole a gold cup was
// given an earthen one next day (Suetonius, Claudius 32); Vedius Pollio would have fed a boy to his eels for a broken glass
// (Seneca, On Anger 3.40); the crow that greeted Caesar (Macrobius 2.4.29); the old woman who told Hadrian to stop being
// emperor (Cassius Dio 69.6.3), and the veteran who rubbed his back on the wall (Augustan History, Hadrian 17); the great fish
// (Juvenal 4). Kings sent elephants, tigers and apes.
import { been, check, chose, keep, later, luck, type Fors } from './types';
import { J, body, dig, dog, dogless, femina, folk, inf, joins, loyalHouse, nerves, palace, pay, pop, price, roomFor, senate, servus, skill, state, vir, wound } from './manus';

const CAESAR = ['caesar'] as const;

export const THRONE: Fors[] = [
  // ————— the man who says he is dead —————
  {
    id: 'fo_larva_news', set: 'larva', p: 1.5, who: CAESAR, image: '👑', title: 'A Dead Prince Has Landed', place: 'palace', when: (s) => palace(s) && s.year >= 15,
    text: () => 'A man has come ashore in Asia and says that he is a dead emperor\'s lost son. He has the hair, and the scar. Four cities have opened their gates.',
    opts: [
      { say: 'Send for him, as an honoured guest.', p: check('intrigue', 9), good: (s) => J('He believes it, and he sails', skill(s, 'intrigue'), later(s, 'fo_larva_face', 4)), bad: (s) => J('He sends you a pardon', state(s, 'stability', -4), later(s, 'fo_larva_face', 10)) },
      { say: 'Send two men, and no letter.', p: luck(0.6), good: (s) => J('A slave, says the body\'s ear', state(s, 'stability', 2), nerves(s, 5)), bad: (s) => J('They kill the wrong passenger', state(s, 'stability', -5), pop(s, -3)) },
      { say: 'Have him acted on the stage.', p: check('oratory', 9), good: (s) => J('All Rome is laughing by the Nones', pop(s, 6), state(s, 'stability', 2)), bad: (s) => J('They cheer the actor', pop(s, -5), nerves(s, 6)) },
    ],
    after: ['fo_larva_nurse', 'fo_larva_cup'],
  },
  {
    id: 'fo_larva_nurse', set: 'larva', p: 1.1, who: CAESAR, image: '👁', title: 'His Nurse Is Still Alive', place: 'hall', when: (s) => palace(s) && been(s, 'fo_larva_news'),
    text: (s) => `Old ${femina(s, 'nutrix')} bathed the real prince as a child. There was a mark, she says, and she will not say what. She would like a farm first.`,
    opts: [
      { say: 'Give her the farm.', cost: price(200), good: (s) => J('"Six toes," she says. You are the only two who know', skill(s, 'intrigue'), nerves(s, -5), keep(s, 'what a dead prince\'s nurse knew')) },
      { say: 'Show her to the crowd.', p: check('oratory', 8), good: (s) => J('She weeps for the dead boy. So do they', pop(s, 4), state(s, 'stability', 3)), bad: (s) => J('She looks at you, and says nothing at all', state(s, 'stability', -4)) },
    ],
  },
  {
    id: 'fo_larva_face', set: 'larva', p: 0, who: CAESAR, great: true, image: '🎭', title: 'He Looks More Like Him Than He Did', place: 'hall', when: (s) => palace(s) && been(s, 'fo_larva_news'),
    text: () => 'He stands in your hall in irons and uses your first name. He knows where the loose tile is, in the blue room. Your guards are looking at their feet.',
    opts: [
      { say: 'Lift the tile.', p: luck(0.75), good: (s) => J('A slave\'s hoard, and his own name on it', state(s, 'stability', 5), dig(s, 5), later(s, 'fo_larva_double', 3)), bad: (s) => J('A child\'s toy sword', nerves(s, 18), state(s, 'stability', -4)) },
      { say: 'Have him killed tonight.', good: (s) => J('He laughs at you, and nobody ever finds out why', nerves(s, 14), state(s, 'stability', 1)) },
      { say: 'Ask how he became a prince.', p: check('oratory', 8), good: (s) => J('"As you became Caesar." You keep him for the wit', skill(s, 'oratory'), later(s, 'fo_larva_double', 3)), bad: (s) => J('"As you became Caesar." The guards heard it', state(s, 'stability', -6)) },
    ],
  },
  {
    id: 'fo_larva_double', set: 'larva', p: 0, who: CAESAR, image: '👥', title: 'A Use for Him', place: 'chamber', when: (s) => palace(s) && been(s, 'fo_larva_face'),
    text: () => 'The false prince can also do you: voice, walk, the way you hold a cup. He offers to sit through the races in your place, in the sun.',
    opts: [
      { say: 'Let him.', p: luck(0.7), good: (s) => J('He is better at it. They love you', pop(s, 7), nerves(s, -9)), bad: (s) => J('He makes a speech', pop(s, -8), state(s, 'stability', -3)) },
      { say: 'Put him in your litter instead.', p: luck(0.5), good: (s) => J('Nothing happens, for a whole year', nerves(s, -5)), bad: (s) => J('A knife goes through the curtain, and into him', nerves(s, 8), skill(s, 'intrigue')) },
      { say: 'Send him to an island.', good: (s) => J('He governs it well', nerves(s, 2), state(s, 'stability', 1)) },
    ],
  },
  {
    id: 'fo_larva_cup', set: 'larva', p: 1, who: CAESAR, image: '✉', title: 'Fifty Letters to the Dead Prince', place: 'desk', when: (s) => palace(s) && been(s, 'fo_larva_news'),
    text: () => 'They have captured the false prince\'s letter-box. There are fifty letters in it from Rome. Some are on very good paper, and you know several of the hands.',
    opts: [
      { say: 'Burn them unread, before the Senate.', good: (s) => J('Thirty men breathe out', senate(s, 6), dig(s, 4), nerves(s, 5)) },
      { say: 'Read them. Say nothing.', good: (s) => J('You sleep worse, and know more', skill(s, 'intrigue'), inf(s, 6), nerves(s, 11)) },
      { say: 'Read them out.', p: check('oratory', 9), good: (s) => J('By the ninth one they are all denouncing each other', senate(s, -8), state(s, 'stability', 4)), bad: (s) => J('The seventh is from your own secretary', senate(s, -10), state(s, 'stability', -5)) },
    ],
  },

  // ————— the emperor walks at night —————
  {
    id: 'fo_nox_cloak', set: 'nox', p: 1.7, who: CAESAR, image: '🌙', title: 'A Borrowed Cloak', place: 'street', when: palace,
    text: () => 'You have on a muleteer\'s cloak and a cap. There is a little door behind the kitchens. Nobody has told you anything true for a year. It is raining.',
    opts: [
      { say: 'Go down to the taverns.', p: luck(0.7), good: (s) => J('You lose at dice to a baker, who swears at you', nerves(s, -14), pop(s, 2)), bad: (s) => J('A senator\'s servants throw you in a fountain', nerves(s, -4), wound(s, 5)) },
      { say: 'Walk by your enemies\' windows.', p: check('intrigue', 8), good: (s) => J('One of them is talking, and the shutter is open', skill(s, 'intrigue'), inf(s, 4)), bad: (s) => J('A dog that does not know Caesar', wound(s, 7)) },
      { say: 'Give the cloak back.', good: (s) => J('The muleteer sells it, dear, as the cloak you tried on', nerves(s, 4)) },
    ],
    after: ['fo_nox_bruise', 'fo_nox_joke', 'fo_nox_house', 'fo_nox_tavern'],
  },
  {
    id: 'fo_nox_bruise', set: 'nox', p: 1.1, who: CAESAR, image: '🗡', title: 'He Did Not Know Who You Were', place: 'street', when: (s) => palace(s) && been(s, 'fo_nox_cloak'),
    text: (s) => `In the dark, you jostled a man's wife, and he knocked you down. Now he knows whom he hit. ${vir(s, 'pugnus')} is outside, kneeling, with his will made.`,
    opts: [
      { say: 'Show him the eye, and laugh.', good: (s) => J('He goes home and tells everybody', pop(s, 8), nerves(s, -4), dig(s, -2)) },
      { say: 'Put him in your guard.', p: luck(0.8), good: (s) => J('Nobody has ever hit you so honestly', body(s, 2), state(s, 'stability', 2), keep(s, 'a guard who once knocked you down')), bad: (s) => J('He does it again', wound(s, 5), pop(s, 3)) },
      { say: 'Accept the will.', good: (s, c) => J('Nobody walks near you now', pay(s, c, 200), pop(s, -9), senate(s, -4)) },
    ],
  },
  {
    id: 'fo_nox_tavern', set: 'nox', p: 1.1, who: CAESAR, image: '🍷', title: 'What Would You Do, If You Were Caesar?', place: 'tavern', when: (s) => palace(s) && been(s, 'fo_nox_cloak'),
    text: () => 'The table is arguing about what each man would do if he were Caesar. It is your turn, in your cap. The oil-seller says you look a bit like him.',
    opts: [
      { say: '"I would mend that drain."', good: (s) => J('It is mended by noon. They never stop talking about it', pop(s, 7), pay(s, { w: 1 }, -300)) },
      { say: 'Do an imitation of yourself.', p: check('oratory', 9), good: (s) => J('They fall off the bench', nerves(s, -12), pop(s, 2)), bad: (s) => J('They say that the voice is all wrong', nerves(s, 5)) },
      { say: 'Ask the oil-seller what he would do.', good: (s) => J('He knows who is hoarding the corn', state(s, 'plebUnrest', -6), skill(s, 'stewardship')) },
    ],
  },
  {
    id: 'fo_nox_joke', set: 'nox', p: 1, who: CAESAR, image: '🎭', title: 'Everybody Knows It but You', place: 'dinner', when: palace,
    text: () => 'Your cupbearer laughed. There is a joke about you, he says, and all Rome knows it. He has gone the colour of milk. The whole table is studying its fish.',
    opts: [
      { say: 'Make him tell it.', p: luck(0.65), good: (s) => J('It is very good. You tell it yourself from now on', pop(s, 6), nerves(s, -6)), bad: (s) => J('It is about your wife', nerves(s, 11), dig(s, -2)) },
      { say: 'Offer a prize for a better one.', cost: price(80), good: (s) => J('Four hundred come in. Six cannot be read out', pop(s, 5), nerves(s, -5)) },
      { say: 'Find who made it.', good: (s) => J('The city starts writing instead', state(s, 'plebUnrest', 5), senate(s, -5), skill(s, 'intrigue')) },
    ],
  },
  {
    id: 'fo_nox_house', set: 'nox', p: 1, who: CAESAR, image: '🚪', title: 'A Light on the Fourth Floor', place: 'chamber', when: (s) => palace(s) && been(s, 'fo_nox_cloak'),
    text: (s) => `You came in out of the rain. ${vir(s, 'sutor')}, a cobbler, gives you half his soup. Your portrait is on his wall. He uses it for the flies.`,
    opts: [
      { say: 'Go back every month, as Gaius the muleteer.', p: luck(0.75), good: (s) => J('It is the only house in Rome where you are contradicted', nerves(s, -16), skill(s, 'learning')), bad: (s) => J('A guard follows you in, and kneels. He never speaks again', nerves(s, 8), pop(s, 2)) },
      { say: 'Buy him the building.', cost: price(400), good: (s) => J('He raises the rents', pop(s, 2), nerves(s, 3), folk(s, 1)) },
      { say: 'Swat the flies.', good: (s) => J('He says that you have the arm for it', nerves(s, -7)) },
    ],
  },
];

export const AULA: Fors[] = [
  // ————— what is missing from the table —————
  {
    id: 'fo_calix_gone', set: 'calix', p: 1.6, who: CAESAR, image: '🏺', title: 'Eleven Gold Cups', place: 'dinner', when: palace,
    text: (s) => `There were twelve gold cups when dinner began. ${vir(s, 'calix')}, whose grandfather was consul three times, left early, walking stiffly, and he clinked.`,
    opts: [
      { say: 'Ask him again tomorrow. Set him a clay cup.', good: (s) => J('Everyone sees it. He never dines out again', pop(s, 4), dig(s, 2), later(s, 'fo_calix_back', 3)) },
      { say: 'Send the other eleven after him.', p: check('intrigue', 8), good: (s) => J('He brings back all twelve, weeping', senate(s, 5), nerves(s, -5)), bad: (s, c) => J('He keeps them', pay(s, c, -400), pop(s, 2)) },
      { say: 'Have him searched at the door.', good: (s) => J('The cup, a spoon, and your wife\'s ring', senate(s, -5), nerves(s, 6), skill(s, 'intrigue')) },
    ],
    after: ['fo_calix_glass', 'fo_calix_barber', 'fo_calix_bed'],
  },
  {
    id: 'fo_calix_back', set: 'calix', p: 0, who: CAESAR, image: '🚪', title: 'The Cup Has Come Back', place: 'hall', when: (s) => palace(s) && been(s, 'fo_calix_gone'),
    text: (s) => `It is on your desk, with a letter. ${vir(s, 'calix')} pawned his grandfather's masks last winter, and has nothing left to be ashamed with. He asks leave to die.`,
    opts: [
      { say: 'Refuse it. Pay his debts.', cost: price(500), good: (s) => J('He would walk into fire for you', senate(s, 7), dig(s, 3)) },
      { say: 'Make him keeper of the plate.', p: luck(0.8), good: (s) => J('Nothing is ever missing again', loyalHouse(s, 5), pop(s, 3)), bad: (s) => J('Everything is missing', pay(s, { w: 6 }, -200), pop(s, 2)) },
      { say: 'Grant it.', good: (s) => J('He does it neatly', nerves(s, 9), senate(s, -6)) },
    ],
  },
  {
    id: 'fo_calix_glass', set: 'calix', p: 1.1, who: CAESAR, image: '🍷', title: 'He Has Eels', place: 'dinner', when: palace,
    text: (s) => `At ${vir(s, 'muraena')}'s house a boy drops a crystal cup. "To the eels!" says your host. He keeps large ones. The boy has got hold of your foot.`,
    opts: [
      { say: 'Have all his crystal brought, and smash it.', good: (s) => J('The boy sweeps up', pop(s, 9), dig(s, 3), senate(s, -3)) },
      { say: 'Drop your own.', p: check('oratory', 7), good: (s) => J('"Am I to go in too?" He turns white', dig(s, 4), nerves(s, -5)), bad: (s) => J('He thinks that it is an accident. You have to shout', nerves(s, 5), pop(s, 3)) },
      { say: 'Buy the boy on the spot.', cost: price(120), good: (s) => J('He never drops anything again', roomFor(s, 'nomenclator') ? joins(s, 'nomenclator', servus(s, 'eel'), 5, 100) : loyalHouse(s, 4), pop(s, 2)) },
    ],
  },
  {
    id: 'fo_calix_barber', set: 'calix', p: 1, who: CAESAR, image: '🗡', title: 'The Razor Has Stopped', place: 'morning', when: palace,
    text: (s) => `${servus(s, 'tonsor')} has shaved you for six years. This morning the razor has stopped, at your throat. His hand is shaking. "They have my son, Caesar," he says.`,
    opts: [
      { say: 'Keep still. "Tell me who."', p: check('oratory', 8), good: (s) => J('He tells you four names, and finishes the shave', skill(s, 'intrigue'), state(s, 'stability', 4), loyalHouse(s, 6)), bad: (s) => J('He cuts his own throat, and nicks yours', wound(s, 9), nerves(s, 14)) },
      { say: 'Take his wrist.', p: check('martial', 9), good: (s) => J('You have the razor. They get the boy out alive', nerves(s, 4), state(s, 'stability', 3)), bad: (s) => J('A long thin scar, and a beard from now on', wound(s, 16), keep(s, 'a razor scar on your throat')) },
    ],
  },
  {
    id: 'fo_calix_bed', set: 'calix', p: 1, who: CAESAR, image: '👦', title: 'There Is Somebody Under the Bed', place: 'chamber', when: palace,
    text: () => 'The guards have pulled a boy of seven from under your bed. He is the laundress\'s. He bet the kitchen boys that Caesar snores. He says that you do.',
    opts: [
      { say: 'Go and pay up, in the kitchen.', good: (s) => J('They stand on the tables', loyalHouse(s, 8), nerves(s, -8)) },
      { say: 'Ask him what else he has heard.', p: check('intrigue', 6), good: (s) => J('A great deal, under a great many beds', skill(s, 'intrigue'), inf(s, 4)), bad: (s) => J('You talk in your sleep, too, and he knows the names', nerves(s, 10)) },
      { say: 'Change the guard.', good: (s) => J('They walked past him four times', state(s, 'stability', 2), loyalHouse(s, -3)) },
    ],
  },

  // ————— the king's present —————
  {
    id: 'fo_belua_gift', set: 'belua', p: 1.6, who: CAESAR, image: '🐘', title: 'A King Sends an Elephant', place: 'palace', when: palace,
    text: () => 'It is young, grey and not trained. It has already drunk the fountain. Her name means Little Sister of the Rain. She has hold of your sleeve.',
    opts: [
      { say: 'Keep her in the palace garden.', good: (s, c) => J('She eats the garden', pay(s, c, -120), nerves(s, -9), later(s, 'fo_belua_senate', 5)) },
      { say: 'Show her to the people.', p: luck(0.75), good: (s) => J('She takes a loaf from a child, and gives it back', pop(s, 9)), bad: (s) => J('She sits on the seats of the knights', pop(s, 3), pay(s, { w: 6 }, -100)) },
      { say: 'Send back something worse.', p: check('intrigue', 7), good: (s) => J('A philosopher. The king gets the point', skill(s, 'intrigue'), dig(s, 3)), bad: (s) => J('He writes a book about you', dig(s, -3)) },
    ],
    after: ['fo_belua_lion', 'fo_belua_keeper', 'fo_belua_fish'],
  },
  {
    id: 'fo_belua_senate', set: 'belua', p: 0, who: CAESAR, image: '🏛', title: 'She Has Gone to the Senate', place: 'curia', when: (s) => palace(s) && chose(s, 'fo_belua_gift', 0),
    text: () => 'The elephant followed your litter down the hill. She is standing in the door of the Senate House, and nobody can get out. The motion was on economy.',
    opts: [
      { say: 'Ask for her opinion first.', p: check('oratory', 8), good: (s) => J('She trumpets. They vote with her, laughing', senate(s, 6), nerves(s, -8)), bad: (s) => J('Two old men think that you mean it', senate(s, -6)) },
      { say: 'Lead her out with a cabbage.', p: luck(0.7), good: (s) => J('The whole Forum walks home with you both', pop(s, 7)), bad: (s) => J('She brings the door', pay(s, { w: 6 }, -150), pop(s, 3)) },
      { say: 'Leave them in there until they vote.', good: (s) => J('It passes', inf(s, 6), senate(s, -7)) },
    ],
  },
  {
    id: 'fo_belua_lion', set: 'belua', p: 1, who: CAESAR, image: '🦁', title: 'There Is a Lion on the Mat', place: 'garden', when: palace,
    text: () => 'The lion for the games got out in the night. The guards are on the roof. It is lying across your bedroom door, with a thorn in its paw.',
    opts: [
      { say: 'Take out the thorn.', p: check('martial', 9), good: (s) => J('It licks your hand, and all Rome knows it by noon', pop(s, 10), dig(s, 5), keep(s, 'a lion that knows you')), bad: (s) => J('It was a deep one', wound(s, 19), pop(s, 6)) },
      { say: 'Throw it your breakfast.', p: luck(0.7), good: (s) => J('It carries the goose to its cage', nerves(s, -3), body(s, -1)), bad: (s) => J('It wants the cook as well. He is quick', nerves(s, 7), loyalHouse(s, -4)) },
      { say: 'Shut the door, and wait for archers.', good: (s) => J('A very good rug', nerves(s, 5), pop(s, -2)) },
    ],
  },
  {
    id: 'fo_belua_keeper', set: 'belua', p: 1, who: CAESAR, image: '👁', title: 'The Envoy Cannot Sleep Either', place: 'garden', when: (s) => palace(s) && been(s, 'fo_belua_gift'),
    text: () => 'The king\'s envoy is in the garden at midnight, talking to the beasts. He must stay until he has seen the size of your army. He misses his wife.',
    opts: [
      { say: 'Show him all of it, twice round the hill.', p: check('intrigue', 8), good: (s) => J('He writes down double. The king keeps the peace', state(s, 'stability', 5), dig(s, 3)), bad: (s) => J('He recognises a man with a red beard, the third time', dig(s, -4)) },
      { say: 'Send him home with a dress for her.', cost: price(90), good: (s) => J('She is the king\'s sister, and Rome\'s friend now', state(s, 'stability', 3), nerves(s, -4)) },
    ],
  },
  {
    id: 'fo_belua_fish', set: 'belua', p: 1.1, who: CAESAR, image: '🌊', title: 'No Dish Will Hold It', place: 'kitchen', when: palace,
    text: () => 'A fisherman has walked for three days with a turbot as long as a table. He would not sell it. It is for Caesar. It has begun to be noticeable.',
    opts: [
      { say: 'Call the council to discuss it.', p: check('oratory', 8), good: (s) => J('Eleven consulars debate it. You learn who will say anything', skill(s, 'intrigue'), senate(s, -3)), bad: (s) => J('Somebody writes a poem about it', dig(s, -4), pop(s, 2)) },
      { say: 'Eat it with him, now, in the kitchen.', p: luck(0.7), good: (s) => J('He tells you the price of bread at Ancona', pop(s, 5), nerves(s, -7)), bad: (s) => J('Three days was too long', body(s, -9), pop(s, 4)) },
      { say: 'Give him its weight in silver.', cost: price(200), good: (s) => J('By the Ides there are ninety men with fish', pop(s, 5), nerves(s, 3)) },
    ],
  },

  // ————— no set: any emperor in Rome —————
  {
    id: 'fo_caesar_crow', p: 0.9, who: CAESAR, image: '🎭', title: '"Hail, Caesar!" Says the Crow', place: 'street', when: palace, mark: ['palace', 'A cobbler is waiting with a crow.'],
    text: () => 'A cobbler holds up a crow. "Hail, Caesar, victorious!" it says. Then it says, in the same voice, what he said to it every day while it would not learn.',
    opts: [
      { say: 'Buy it for the second sentence.', cost: price(60), good: (s) => J('It says it to ambassadors', nerves(s, -10), pop(s, 4)) },
      { say: 'Ask how many others he has taught.', p: check('intrigue', 6), good: (s) => J('One more, at home. It hails your rival', skill(s, 'intrigue'), nerves(s, 3)), bad: (s) => J('Every cobbler in Rome buys a crow', nerves(s, 6), pop(s, 2)) },
    ],
  },
  {
    id: 'fo_caesar_woman', p: 0.9, who: CAESAR, image: '🗣', title: '"Then Stop Being Caesar"', place: 'street', when: palace, mark: ['palace', 'An old woman is shouting at the guards.'],
    text: () => 'An old woman has hold of your bridle, with a petition. You say that you have no time. "Then stop being Caesar," she says. The whole street hears it.',
    opts: [
      { say: 'Get down, and read it.', good: (s) => J('It is about a wall. She is right about the wall', pop(s, 8), nerves(s, 3)) },
      { say: 'Offer her the job.', p: check('oratory', 8), good: (s) => J('She gives you three orders. You carry out two', pop(s, 7), nerves(s, -6)), bad: (s) => J('She takes it, and sits down in your litter', pop(s, 3), dig(s, -3)) },
      { say: 'Ride on.', good: (s) => J('It is on every wall by evening', pop(s, -7), state(s, 'plebUnrest', 3)) },
    ],
  },
  {
    id: 'fo_caesar_bath', p: 0.8, who: CAESAR, image: '🚰', title: 'He Is Using the Wall', place: 'baths', when: palace, mark: ['baths', 'An old soldier, rubbing himself on the wall.'],
    text: () => 'An old man in the baths is scraping his back on the marble like a bear. You know him from the front rank. He has no slave to do it.',
    opts: [
      { say: 'Take the scraper, and do his back.', p: luck(0.8), good: (s) => J('"Lower," he says, to Caesar', pop(s, 8), state(s, 'militaryStrength', 2)), bad: (s) => J('Tomorrow there are forty backs on that wall', pop(s, 5), nerves(s, 4)) },
      { say: 'Give him slaves, and their keep.', cost: price(150), good: (s) => J('The barracks drink your health', state(s, 'militaryStrength', 3), pop(s, 4)) },
      { say: 'Ask what became of the rest of them.', good: (s) => J('He tells you, name by name', nerves(s, 7), dig(s, 2), skill(s, 'martial')) },
    ],
  },
  {
    id: 'fo_caesar_coin', p: 0.8, who: CAESAR, image: '🪙', title: 'That Is Not Your Nose', place: 'desk', when: palace,
    text: () => 'The new coins are out, two hundred thousand of them. The engraver had a cold, or a grudge. You look like a pig in a wreath.',
    opts: [
      { say: 'Let them go.', p: luck(0.6), good: (s) => J('They call them piglets, and hoard them for luck', pop(s, 6)), bad: (s) => J('They pin them up on tavern doors', dig(s, -4)) },
      { say: 'Melt them, and strike them again.', cost: price(300), good: (s) => J('Now you look like Apollo. Nobody knows who it is', dig(s, 2)) },
      { say: 'Meet the engraver.', p: check('oratory', 7), good: (s) => J('His brother died in your prison. You let out six others', pop(s, 5), nerves(s, 4)), bad: (s) => J('He looks at you, and says that he has seen worse', nerves(s, 5)) },
    ],
  },
  {
    id: 'fo_caesar_statue', p: 0.7, who: CAESAR, image: '🗿', title: 'A Sack on Your Head', place: 'rostra', when: palace, mark: ['rostra', 'There is a sack over a statue of you.'],
    text: () => 'Somebody has put a sack over the head of your statue, and a sign: "Thrown Out." The crowd is waiting to see who dares to take it off.',
    opts: [
      { say: 'Go down, and lift it off yourself.', p: check('oratory', 7), good: (s) => J('"You were looking for me?"', pop(s, 6), dig(s, 3)), bad: (s) => J('There is a second sack', dig(s, -4), pop(s, 2)) },
      { say: 'Leave it there for a week.', p: luck(0.6), good: (s) => J('It gets cold. Somebody gives the statue a scarf', pop(s, 5), nerves(s, -3)), bad: (s) => J('By then there are thirty', state(s, 'stability', -5)) },
      { say: 'Question the quarter.', good: (s) => J('You get eleven names, all of them wrong', state(s, 'plebUnrest', 6), skill(s, 'intrigue')) },
    ],
  },
  {
    id: 'fo_caesar_dog', p: 0.6, who: CAESAR, image: '🐕', title: 'She Got Past Four Cohorts', place: 'hall', when: (s) => palace(s) && dogless(s),
    text: () => 'There is a dog on the throne. She came past four cohorts, two secretaries and a eunuch. She has burrs in her ears. She moves over, a little, for you.',
    opts: [
      { say: 'Sit down beside her.', p: luck(0.85), good: (s) => J('She is Myia. She bites one ambassador, the right one', dog(s, 'Myia'), nerves(s, -9)), bad: (s) => J('She has fleas, and now so has the State', dog(s, 'Myia'), body(s, -2)) },
      { say: 'Dismiss the officer of the guard.', good: (s) => J('She goes out with him', state(s, 'stability', 2), nerves(s, 4)) },
    ],
  },
  {
    id: 'fo_caesar_game', p: 0.8, who: CAESAR, image: '🏟', title: 'The Net-Man Is Looking at You', place: 'arena', when: (s) => palace(s) && s.year < 325,
    text: () => 'He is beaten, and on one knee. The crowd is split down the middle, and hoarse. He looks up, and it is somebody you played ball with as a boy.',
    opts: [
      { say: 'Spare him.', p: luck(0.55), good: (s) => J('They were hoping that you would', pop(s, 6), nerves(s, -5)), bad: (s) => J('Half of them had money on it', pop(s, -6), nerves(s, -5)) },
      { say: 'Let the children in the front row vote.', p: check('oratory', 8), good: (s) => J('They all put up both hands. He lives', pop(s, 10)), bad: (s) => J('The children are worse', pop(s, 2), nerves(s, 8)) },
      { say: 'Turn your eyes away.', good: (s) => J('It is taken as a sign', pop(s, 3), nerves(s, 15)) },
    ],
  },
];
