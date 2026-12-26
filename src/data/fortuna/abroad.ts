// Chance away from home (R727): the governor in his province, the exile by the sea, the student, the traveller on the road and
// on the water. New heads were put on old statues; the robber who paid his calls in disguise and sent the soldiers home with a
// message is Bulla (Cassius Dio 77.10); the house at Athens with a ghost in chains is Pliny's (Letters 7.27); lots were cast
// for the man who had angered the sea, and nobody might cut his hair on board in fair weather (Petronius 104-105); rival
// schools carried off new pupils from the harbour (Libanius, Oration 1.16-20; Eunapius, Lives 485); locusts were fought by
// law, by the measure (Pliny, Natural History 11.105).
import type { GameState } from '../../engine/types';
import { been, check, chose, keep, later, luck, years, type Fors } from './types';
import { J, at, body, coin, dig, dog, dogless, exile, extortion, folk, general, governor, joins, meet, men, nerves, officer, pay, price, provincials, roomFor, servus, shore, skill, student, traveller, unrest, vir, wound } from './manus';

type S = GameState;
const robber = (s: S): string => vir(s, 'latro2').split(' ').pop()!;
const friendOf = (s: S): string => vir(s, 'vicinus');
/** on a ship between two ports: a man on a journey of his own */
const sea = (s: S): boolean => at(s, 'season', 'embassy', 'wedding');

export const PROVINCE: Fors[] = [
  // ————— the governor's house —————
  {
    id: 'fo_praeses_statue', set: 'praeses', p: 1.5, image: '🗿', title: 'Your Head, on Someone', place: 'town', when: governor,
    text: () => 'The town unveils your statue. The head is new and very like you. The body is older, and it is a goddess with a small owl. Nobody dares to laugh.',
    opts: [
      { say: 'Laugh.', p: check('oratory', 7), good: (s) => J('The whole square goes up with you', provincials(s, 6), nerves(s, -5)), bad: (s) => J('They think that you are angry. An elder faints', provincials(s, -2)) },
      { say: 'Thank them, and ask who she was.', good: (s) => J('Your predecessor\'s wife. They hated him', provincials(s, 3), skill(s, 'intrigue')) },
      { say: 'Make them pay for a whole one.', good: (s, c) => J('Marble, on a horse', dig(s, 3), pay(s, c, 250), extortion(s, 6), provincials(s, -6)) },
    ],
    after: ['fo_praeses_seal', 'fo_praeses_dish', 'fo_praeses_pearls'],
  },
  {
    id: 'fo_praeses_seal', set: 'praeses', p: 1.2, image: '🧾', title: 'You Never Sealed This', place: 'desk', when: governor,
    text: (s) => `A farmer shows you his permit to sell his own oxen. It cost him twenty denarii. It has your seal on it. Your clerk ${servus(s, 'scriba')} has gone pale.`,
    opts: [
      { say: 'Have him pay back every farmer, in the square.', good: (s) => J('It takes three days', provincials(s, 9), dig(s, 2)) },
      { say: 'Say nothing. He works for you now.', p: check('intrigue', 8), good: (s, c) => J('He sells men, and tells you everything', skill(s, 'intrigue'), pay(s, c, 300), extortion(s, 9)), bad: (s) => J('He sells you, too', extortion(s, 14), provincials(s, -4)) },
      { say: 'Break the seal, and cut another.', cost: price(60), good: (s) => J('Eleven more permits turn up by morning', provincials(s, 3), nerves(s, 3)) },
    ],
  },
  {
    id: 'fo_praeses_dish', set: 'praeses', p: 0.8, great: true, image: '🍷', title: 'The Taster Sits Down', place: 'dinner', when: governor,
    text: () => 'The mushrooms are on the table. The boy who tastes for you sits down on the floor. His mouth is cold, he says. One of nine guests has stopped eating.',
    opts: [
      { say: 'Watch who will not drink.', p: check('intrigue', 10), good: (s) => J('A tax-farmer. He had a letter for the next governor ready', dig(s, 4), extortion(s, -8), nerves(s, 4)), bad: (s) => J('You arrest the wrong man, and he has cousins', unrest(s, 8), provincials(s, -8)) },
      { say: 'Oil and salt water, down the boy\'s throat!', p: check('learning', 8), good: (s) => J('He lives, and he heard the cook talking', men(s, 5), later(s, 'fo_praeses_cook', 1)), bad: (s) => J('You were too late for the boy', nerves(s, 11)) },
      { say: 'Offer the dish round.', p: check('intrigue', 7), good: (s) => J('One man runs for the door, onto a spear', dig(s, 2), nerves(s, 5)), bad: (s) => J('They all refuse', nerves(s, 9)) },
    ],
  },
  {
    id: 'fo_praeses_cook', set: 'praeses', p: 0, image: '🗡', title: 'The Cook Has Children', place: 'kitchen', when: (s) => governor(s) && chose(s, 'fo_praeses_dish', 1, true),
    text: () => 'The cook does not deny it. Somebody holds his two girls in a house across the river, and told him what to cook. He will show you the house.',
    opts: [
      { say: 'Go tonight, with twenty men.', p: check('martial', 8), good: (s) => J('Both girls, and a box of letters', dig(s, 5), men(s, 6), nerves(s, -6)), bad: (s) => J('A knife behind the door. You get one girl out', wound(s, 13), men(s, 5)) },
      { say: 'Hang the cook.', good: (s) => J('The house across the river is empty by morning', nerves(s, 10), provincials(s, -5)) },
    ],
  },
  {
    id: 'fo_praeses_pearls', set: 'praeses', p: 1.1, image: '💍', title: 'Under Your Pillow', place: 'chamber', when: governor,
    text: (s) => `There is a string of pearls under your pillow. The city's richest man, ${servus(s, 'dives')}, has a lawsuit before you tomorrow. It is against a widow with a goat.`,
    opts: [
      { say: 'Keep them, and find for him.', good: (s, c) => J('She keeps the goat', pay(s, c, 700), extortion(s, 16), provincials(s, -7)) },
      { say: 'Give them to the widow, in open court.', p: check('oratory', 7), good: (s) => J('They will name children after you', provincials(s, 12), dig(s, 4)), bad: (s) => J('He says they are stolen, and points at you', extortion(s, 6), dig(s, 1)) },
      { say: 'Keep them, and find for her.', p: luck(0.5), good: (s, c) => J('He cannot very well complain', pay(s, c, 700), nerves(s, -3)), bad: (s) => J('He complains to Rome', extortion(s, 20), dig(s, -3)) },
    ],
  },
  {
    id: 'fo_praeses_locusts', set: 'praeses', p: 1, image: '🌾', title: 'The Noon Goes Dark', place: 'field', when: (s) => governor(s) && s.month >= 3 && s.month <= 8 && ['africa', 'aegyptus', 'syria', 'cilicia', 'asia', 'sardinia', 'sicilia', 'macedonia'].includes(s.player.command!.province),
    text: () => 'The sky hums. The locusts come down on the wheat, and the wheat moves. In ten days there will be nothing green from here to the sea.',
    opts: [
      { say: 'Pay by the bushel: dead ones only.', cost: price(400), good: (s) => J('Children catch them. Half the crop lives', provincials(s, 9), unrest(s, -5)) },
      { say: 'Burn the fields in front of them.', p: check('stewardship', 9), good: (s) => J('They fall into it like rain', provincials(s, 6), dig(s, 2)), bad: (s) => J('The wind turns, and takes four villages', provincials(s, -14), unrest(s, 10)) },
      { say: 'Buy up the old corn today.', good: (s, c) => J('It trebles by the Ides', pay(s, c, 900), provincials(s, -12), extortion(s, 9)) },
    ],
  },

  // ————— the robber who pays his calls —————
  {
    id: 'fo_latro_receipt', set: 'latro', p: 1.4, image: '🧾', title: 'He Has Left a Receipt', place: 'highway', when: governor,
    text: (s) => `The tax convoy came in with no taxes, and nobody hurt. The robber ${robber(s)} has signed for it. He says that you should feed your slaves better.`,
    opts: [
      { say: 'Hunt him with everything you have.', p: check('martial', 11), good: (s, c) => J('You get the chests, and his hat', pay(s, c, 500), men(s, 4)), bad: (s) => J('He robs your baggage while you look', men(s, -4), dig(s, -2)) },
      { say: 'Answer on the same tablet.', good: (s) => J('You leave it at the milestone. It is gone by morning', provincials(s, 4), later(s, 'fo_latro_offer', 5)) },
      { say: 'Make the villages pay it again.', good: (s, c) => J('They do. Forty sons go to join him', pay(s, c, 500), unrest(s, 9), provincials(s, -8)) },
    ],
    after: ['fo_latro_guest', 'fo_latro_offer', 'fo_latro_woman'],
  },
  {
    id: 'fo_latro_guest', set: 'latro', p: 1.1, image: '🎭', title: 'He Sat on Your Left', place: 'dinner', when: (s) => governor(s) && been(s, 'fo_latro_receipt'),
    text: (s) => `The charming corn-dealer at dinner last night, who knew so much about horses: it was ${robber(s)}. He has sent back your spoon this morning, with his compliments.`,
    opts: [
      { say: 'Send him the other eleven.', good: (s) => J('The whole province hears of it', provincials(s, 6), dig(s, 2), keep(s, 'one spoon of a set of twelve')) },
      { say: 'Arrest everybody who laughed with him.', good: (s) => J('The magistrates are on the list', provincials(s, -9), unrest(s, 5)) },
      { say: 'Announce another dinner.', p: check('intrigue', 10), good: (s) => J('He comes. He puts out his own wrists, smiling', dig(s, 7), later(s, 'fo_latro_square', 1)), bad: (s) => J('He sends a pig, dressed as you', dig(s, -3), nerves(s, 4)) },
    ],
  },
  {
    id: 'fo_latro_offer', set: 'latro', p: 0.9, image: '🤝', title: 'Two Hundred Men and a Pardon', place: 'road', when: (s) => governor(s) && been(s, 'fo_latro_receipt') && !been(s, 'fo_latro_square'),
    text: (s) => `${robber(s)} will meet you at the bridge, alone. He wants a pardon for two hundred men and land for the old ones. He says they are mostly shepherds, and tired.`,
    opts: [
      { say: 'Give him your hand on it.', p: luck(0.75), good: (s) => J('They come down singing', unrest(s, -14), provincials(s, 8), later(s, 'fo_latro_guide', 6)), bad: (s) => J('A hundred and forty come. Sixty liked it up there', unrest(s, -5), dig(s, -1)) },
      { say: 'Seize him at the bridge.', good: (s) => J('He looks at your hand, not at you', dig(s, 3), provincials(s, -11), later(s, 'fo_latro_square', 1)) },
    ],
  },
  {
    id: 'fo_latro_guide', set: 'latro', p: 0, image: '🏔', title: 'He Knows Every Goat Path', place: 'camp', when: (s) => general(s) && chose(s, 'fo_latro_offer', 0, true),
    text: (s) => `${robber(s)} is fat now, and bored. There are raiders on the coast road, amateurs, he says. He could show your men how it ought to be done.`,
    opts: [
      { say: 'Give him a cohort for a week.', p: luck(0.75), good: (s, c) => J('He brings back the raiders, and mules', men(s, 7), pay(s, c, 450), unrest(s, -5)), bad: (s) => J('He brings back the cohort. It drinks now', men(s, -5), unrest(s, 3)) },
      { say: 'Go with him yourself.', p: check('martial', 8), good: (s) => J('A week of cold ham and mountains', nerves(s, -12), skill(s, 'martial')), bad: (s) => J('You fall off the goat path', wound(s, 9), nerves(s, -5)) },
    ],
  },
  {
    id: 'fo_latro_woman', set: 'latro', p: 0.8, image: '🤫', title: 'She Will Sell Him', place: 'desk', when: (s) => governor(s) && been(s, 'fo_latro_receipt') && !been(s, 'fo_latro_square') && !chose(s, 'fo_latro_offer', 0),
    text: (s) => `A woman with a veil and a black eye knows where ${robber(s)} sleeps. She asks for two hundred denarii, and that he should not see her face.`,
    opts: [
      { say: 'Pay her.', cost: 200, good: (s) => J('He is taken asleep, in a cave with curtains', dig(s, 5), men(s, 3), later(s, 'fo_latro_square', 1)) },
      { say: 'Have her followed.', p: check('intrigue', 9), good: (s) => J('She goes straight to him. It was his joke', skill(s, 'intrigue'), nerves(s, -3)), bad: (s) => J('Your two men come home without their boots', men(s, -2), dig(s, -1)) },
    ],
  },
  {
    id: 'fo_latro_square', set: 'latro', p: 0, image: '⚖', title: 'The Square Is Full, and Quiet', place: 'town', when: governor,
    text: (s) => `Today ${robber(s)} dies. Ten thousand people have come in from the hills, and not one is selling anything. He asks what you would have done in his place.`,
    opts: [
      { say: 'Go through with it.', good: (s) => J('They kneel, and not to you', dig(s, 4), unrest(s, 10), provincials(s, -10)) },
      { say: '"Rob me. But not twice." Free him.', p: check('oratory', 9), good: (s) => J('They hear it in the next province', provincials(s, 15), unrest(s, -8)), bad: (s) => J('He robs again within a week', provincials(s, 6), unrest(s, 5), dig(s, -4)) },
      { say: 'Let the chains be badly locked.', p: check('intrigue', 8), good: (s) => J('An old set of irons, says the report', provincials(s, 7), meet(s, 'centurion', 'the robber you let out of his chains', 2, robber(s))), bad: (s) => J('The gaoler tells Rome who asked him', dig(s, -5), extortion(s, 5)) },
    ],
  },
  {
    id: 'fo_provincia_quake', p: 0.5, image: '🌋', title: 'The Bed Is Walking', place: 'chamber', when: (s) => governor(s) && ['asia', 'syria', 'macedonia', 'cilicia', 'sicilia', 'italia'].includes(s.player.command!.province),
    text: () => 'You wake up because your bed is crossing the room. Then the roof comes in. There is a boy under a beam, and he is talking to you.',
    opts: [
      { say: 'Lift the beam.', p: check('martial', 8), good: (s) => J('He will not let go of your neck', provincials(s, 7), wound(s, 3), nerves(s, -2)), bad: (s) => J('It rolls. Your men dig out both of you', wound(s, 14), provincials(s, 5)) },
      { say: 'Get out, and take charge.', p: check('stewardship', 8), good: (s) => J('There are tents and bread by dawn', provincials(s, 8), unrest(s, -5)), bad: (s) => J('Three hundred people, and nobody has a spade', unrest(s, 6), nerves(s, 8)) },
    ],
  },
  {
    id: 'fo_provincia_chair', p: 0.8, image: '⚖', title: 'Somebody Is Sitting in Your Chair', place: 'court', when: governor,
    text: () => 'You come into court late. A madman in a blanket is already in your chair. He has settled four cases since dawn. The crowd asks you to wait your turn.',
    opts: [
      { say: 'Wait your turn.', good: (s) => J('He finds against you, for lateness', provincials(s, 9), nerves(s, -7), coin(s, -30)) },
      { say: 'Hear all four cases again.', p: check('learning', 9), good: (s) => J('You uphold three', provincials(s, 5), skill(s, 'learning')), bad: (s) => J('They liked his better', provincials(s, -5)) },
      { say: 'Throw him out.', good: (s) => J('He prophesies at you, all down the street', provincials(s, -3), nerves(s, 5)) },
    ],
  },
  {
    id: 'fo_provincia_dog', p: 0.6, image: '🐕', title: 'It Came With the House', place: 'garden', when: (s) => officer(s) && dogless(s) && !s.player.soldier,
    text: () => 'The last man here left a hunting bitch behind, all ribs, chained behind the stable. She has not made a sound for a month. Today she looks at you.',
    opts: [
      { say: 'Unchain her.', p: luck(0.8), good: (s) => J('She is Nebris, and she outruns hares', dog(s, 'Nebris'), nerves(s, -6)), bad: (s) => J('She outruns everything, over the hill', nerves(s, 2)) },
      { say: 'Find out who chained her.', good: (s) => J('The steward, who also sells your oats', skill(s, 'stewardship'), coin(s, 80)) },
    ],
  },
];

export const EXILE: Fors[] = [
  // ————— the exile by the sea —————
  {
    id: 'fo_exsul_pardon', set: 'exsul', p: 1.6, image: '✉', title: 'He Says It Is Your Pardon', place: 'harbour', when: shore,
    text: (s) => `The first ship for forty days. ${vir(s, 'nuntius')} steps off, kisses your hand and shows you a sealed letter. You are recalled! He asks only for his fare.`,
    opts: [
      { say: 'Pay him.', cost: price(120), good: (s) => J('It is a bill for lamp oil, and the ship has sailed', nerves(s, 12)) },
      { say: 'Look at the seal first.', p: check('intrigue', 8), good: (s, c) => J('A cheese stamp. He pays you to say nothing', pay(s, c, 60), nerves(s, 4)), bad: (s) => J('You snatch it, and it goes into the harbour', nerves(s, 9)) },
      { say: 'Ask him to dinner, and get him drunk.', p: check('oratory', 8), good: (s) => J('He has done it on five islands, and names them', skill(s, 'intrigue'), folk(s, 2)), bad: (s) => J('He leaves with your spoons', coin(s, -60), nerves(s, 5)) },
    ],
    after: ['fo_exsul_net', 'fo_exsul_board', 'fo_exsul_wreck', 'fo_exsul_guard'],
  },
  {
    id: 'fo_exsul_net', set: 'exsul', p: 1.2, image: '🏺', title: 'It Is Not a Fish', place: 'harbour', when: shore,
    text: () => 'You were bored, so you took an oar. The net is stuck on something green, with fingers. It takes six of you to lift the arm. It is bronze.',
    opts: [
      { say: 'Dive for the rest of him.', p: check('martial', 9), good: (s, c) => J('A bronze boy, older than Rome. The dealers fight', pay(s, c, 700), nerves(s, -8)), bad: (s) => J('You come up with blood in your ears', wound(s, 11), nerves(s, -2)) },
      { say: 'Give the arm to the village.', good: (s) => J('It points out to sea, from their roof', folk(s, 3), nerves(s, -5)) },
      { say: 'Buy it from them cheaply.', cost: price(40), good: (s, c) => J('They learn the price afterwards', pay(s, c, 260), nerves(s, 4)) },
    ],
  },
  {
    id: 'fo_exsul_board', set: 'exsul', p: 1.1, image: '🎲', title: 'Nineteen Years on the Next Hill', place: 'garden', when: shore,
    text: (s) => `${friendOf(s)} has been an exile here for nineteen years. He plays robbers on a stone board, and has not lost since his wife died. He sets out the pieces.`,
    opts: [
      { say: 'Beat him.', p: check('intrigue', 11), good: (s) => J('He weeps, and gives you his board', skill(s, 'intrigue'), keep(s, 'a stone gaming board'), later(s, 'fo_exsul_neighbour', 6)), bad: (s) => J('Eleven moves. He is delighted', nerves(s, -6), later(s, 'fo_exsul_neighbour', 6)) },
      { say: 'Lose, and let him talk.', good: (s) => J('He knows who condemned you, and why', skill(s, 'intrigue'), nerves(s, 3), later(s, 'fo_exsul_neighbour', 6)) },
      { say: 'Ask how he has stood it.', good: (s) => J('"I have not," he says', nerves(s, 8), body(s, -1)) },
    ],
  },
  {
    id: 'fo_exsul_neighbour', set: 'exsul', p: 0, image: '⚱', title: 'It Is Your Move', place: 'chamber', when: (s) => exile(s) && been(s, 'fo_exsul_board'),
    text: (s) => `${friendOf(s)} is dying, in the middle of a game. He gives you a letter to a man in Rome who, he says, still owes him his life.`,
    opts: [
      { say: 'Finish the game with him.', good: (s) => J('He wins, and lets go of your hand', nerves(s, 4), folk(s, 1), keep(s, 'a letter to a man in Rome')) },
      { say: 'Read the letter, and use it.', p: check('intrigue', 9), good: (s) => J('The man in Rome remembers. He speaks for you', dig(s, 6), folk(s, 4)), bad: (s) => J('The man in Rome has been dead ten years', nerves(s, 9)) },
    ],
  },
  {
    id: 'fo_exsul_wreck', set: 'exsul', p: 1, image: '🌊', title: 'She Is on the Rocks', place: 'harbour', when: shore,
    text: () => 'A corn ship is breaking up below your window. There are men in the water, still holding lamps. The villagers are standing there with hooks, for the cargo.',
    opts: [
      { say: 'Go in with a rope.', p: check('martial', 9), good: (s) => J('Eleven men. One of them owns ships', folk(s, 3), nerves(s, -9), meet(s, 'client', 'the shipowner you pulled out of the sea', 2, vir(s, 'naufragus'))), bad: (s) => J('Four men, and they have to go back for you', wound(s, 14), nerves(s, -3)) },
      { say: 'Shame the men with the hooks.', p: check('oratory', 9), good: (s) => J('They put them down, and swim', folk(s, 4), dig(s, 2)), bad: (s) => J('They have done this for two hundred years', nerves(s, 8)) },
      { say: 'Take a hook.', good: (s, c) => J('It washes in all night', pay(s, c, 300), nerves(s, 12)) },
    ],
  },
  {
    id: 'fo_exsul_guard', set: 'exsul', p: 1.1, image: '🛡', title: 'The Man Who Watches You Cannot Read', place: 'doorstep', when: (s) => shore(s) && s.year >= -27,
    text: () => 'He has guarded your door for a year. Tonight he has a letter from his mother, upside down. He asks you if she is well. She is not.',
    opts: [
      { say: 'Read him what it says.', good: (s) => J('He sits on your step until morning. He forgets to lock it', nerves(s, 3), later(s, 'fo_exsul_boat', 2)) },
      { say: 'Read him something kinder.', p: check('oratory', 7), good: (s) => J('He brings you fish', body(s, 3), nerves(s, 4)), bad: (s) => J('His cousin arrives, and tells him', nerves(s, 9), body(s, -4)) },
      { say: 'Teach him to read it.', good: (s) => J('It takes all winter. He is good at it', skill(s, 'learning'), meet(s, 'centurion', 'the guard you taught to read', 2, vir(s, 'custos'))) },
    ],
  },
  {
    id: 'fo_exsul_boat', set: 'exsul', p: 0, great: true, image: '🌙', title: 'A Boat, and Four Nights', place: 'harbour', when: (s) => exile(s) && chose(s, 'fo_exsul_guard', 0),
    text: () => 'The guard has a cousin with a boat. In four nights you could be at your own door, and here again before the count. If you are seen, you die.',
    opts: [
      { say: 'Go.', p: luck(0.7), good: (s) => J('One night under your own roof', nerves(s, -30), dig(s, 2), keep(s, 'the key of your own back door')), bad: (s) => J('A patrol. You swim for it, and say nothing', wound(s, 18), nerves(s, 10)) },
      { say: 'Send a letter in the boat instead.', good: (s) => J('An answer comes, in all their hands', nerves(s, -12), folk(s, 2)) },
    ],
  },
  {
    id: 'fo_exsul_school', p: 0.9, image: '👦', title: 'Eleven Children on Your Wall', place: 'garden', when: exile,
    text: () => 'The children here have found out that you know stories. There are eleven of them on your garden wall. One has brought an egg, to pay with.',
    opts: [
      { say: 'Tell them how Troy fell.', p: check('oratory', 6), good: (s) => J('Tomorrow there are thirty', nerves(s, -9), folk(s, 2)), bad: (s) => J('They wanted the one with the one-eyed giant', nerves(s, -3)) },
      { say: 'Teach them their letters.', good: (s) => J('Eleven eggs a week', nerves(s, -5), body(s, 3)) },
      { say: 'Set them to watch the harbour.', p: check('intrigue', 7), good: (s) => J('You know every sail before the guard does', skill(s, 'intrigue')), bad: (s) => J('One falls off the harbour wall. You are blamed', nerves(s, 7), dig(s, -1)) },
    ],
  },
  {
    id: 'fo_exsul_neighbours', p: 0.8, image: '🗣', title: 'They Want You to Judge', place: 'town', when: exile,
    text: () => 'Two brothers have not spoken for ten years, over a boat. The town has agreed that a Roman must know what is right. They have brought both halves of it.',
    opts: [
      { say: 'Give each the other\'s half.', p: check('oratory', 8), good: (s) => J('It takes them an hour to see it', dig(s, 2), folk(s, 3)), bad: (s) => J('They hit you with the halves', wound(s, 5)) },
      { say: 'Buy both halves.', cost: price(50), good: (s) => J('They build you a boat out of them, together', nerves(s, -8), folk(s, 2)) },
      { say: '"I was condemned by judges. Ask the priest."', good: (s) => J('They like that better than a verdict', nerves(s, -3), dig(s, 1)) },
    ],
  },
];

export const STUDENT: Fors[] = [
  // ————— the student —————
  {
    id: 'fo_schola_beard', set: 'schola', p: 2, image: '🗡', title: 'Half a Beard', place: 'school', when: student,
    text: () => 'The master fell asleep in the portico. Somebody has shaved off half his beard, the left half. The razor has been put into your hand. He is waking up.',
    opts: [
      { say: 'Say that it was you.', good: (s) => J('He sends you out for a month. The benches adore you', dig(s, 1), nerves(s, -7)) },
      { say: 'Shave the other half, quickly.', p: luck(0.5), good: (s) => J('He wakes up looking twenty years younger, and pleased', nerves(s, -9), skill(s, 'learning')), bad: (s) => J('You take a piece of the chin', nerves(s, 6), coin(s, -30)) },
      { say: 'Prove by logic who did it.', p: check('learning', 9), good: (s) => J('He forgets the beard, and follows the proof', skill(s, 'learning'), dig(s, 1)), bad: (s) => J('You prove that it was you', nerves(s, 6)) },
    ],
    after: ['fo_schola_wager', 'fo_schola_ghost', 'fo_schola_scroll'],
  },
  {
    id: 'fo_schola_wager', set: 'schola', p: 1.6, image: '🗣', title: 'Speak in Praise of a Fly', place: 'school', when: student,
    text: (s) => `${servus(s, 'aemulus')} of Smyrna can speak for an hour on anything. He has bet his silver lamp that no Roman can. The subject is drawn from a jar: a fly.`,
    opts: [
      { say: 'Praise it.', p: check('oratory', 10), good: (s, c) => J('He holds the lamp for you himself', pay(s, c, 120), skill(s, 'oratory'), keep(s, 'a silver lamp from Smyrna')), bad: (s) => J('You last as far as the wings', nerves(s, 6), coin(s, -30)) },
      { say: 'Prosecute it.', p: check('oratory', 8), good: (s) => J('The fly gets death. The benches rise', nerves(s, -6), dig(s, 2)), bad: (s) => J('He defends it, and it gets off', nerves(s, 5)) },
      { say: 'Kill it, and sit down.', good: (s) => J('The shortest speech of the year', nerves(s, -5), dig(s, 1)) },
    ],
  },
  {
    id: 'fo_schola_ghost', set: 'schola', p: 1.4, image: '🌙', title: 'Why the House Is So Cheap', place: 'chamber', when: student,
    text: () => 'Your lodging costs almost nothing, and now you know why. Chains, dragging, at midnight. An old man with a filthy beard stands in the door and beckons with one finger.',
    opts: [
      { say: 'Take the lamp, and follow him.', p: check('learning', 7), good: (s, c) => J('Under a paving stone lie bones, in chains. You bury them', skill(s, 'learning'), pay(s, c, 150)), bad: (s) => J('It is the landlord\'s last lodger, alive, and he has a stick', wound(s, 7)) },
      { say: 'Go on writing.', good: (s) => J('He rattles over your head until dawn. You finish the chapter', skill(s, 'learning'), nerves(s, 8)) },
      { say: 'Rent the room to rich friends, by the night.', p: check('intrigue', 7), good: (s, c) => J('He is very punctual', pay(s, c, 90), nerves(s, -4)), bad: (s) => J('He does not come, and they want their money', nerves(s, 4), coin(s, -40)) },
    ],
  },
  {
    id: 'fo_schola_scroll', set: 'schola', p: 1.3, image: '🔥', title: 'The Only Copy', place: 'library', when: student,
    text: () => 'The master lent you his own book, thirty years\' work, the only copy. You left it by the brazier. One corner is left. He is coming up the stair.',
    opts: [
      { say: 'Write it again tonight, from memory.', p: check('learning', 10), good: (s) => J('He finds it improved in places', skill(s, 'learning'), nerves(s, 3)), bad: (s) => J('He reads three lines, and sits down very slowly', nerves(s, 12), dig(s, -2)) },
      { say: 'Tell him.', good: (s) => J('"The best part," he says. You copy for him all year', nerves(s, 5), skill(s, 'learning')) },
      { say: 'Set fire to the curtain, too.', p: check('intrigue', 8), good: (s) => J('He thanks you for saving the corner', nerves(s, 8), dig(s, 1)), bad: (s) => J('The curtain, the shelf and the ceiling', coin(s, -150), nerves(s, 9)) },
    ],
  },
  {
    id: 'fo_schola_quay', set: 'schola', p: 1.4, image: '👥', title: 'Forty Students on the Quay', place: 'harbour', when: (s) => student(s) && years(s, 150, 400),
    text: () => 'A new boy is coming off the ship. Your school has sworn to get him, and so has the other. They have brought oars. The boy is reading.',
    opts: [
      { say: 'Carry him off yourself.', p: check('martial', 8), good: (s) => J('He reads all the way', nerves(s, -7), dig(s, 2)), bad: (s) => J('An oar, behind the ear', wound(s, 9)) },
      { say: 'Tell the other side he has a fever.', p: check('intrigue', 7), good: (s) => J('You walk off arm in arm with him', skill(s, 'intrigue')), bad: (s) => J('Now nobody will have him, and he has your room', nerves(s, 5)) },
      { say: 'Ask him which he wants.', good: (s) => J('Neither. He becomes your friend for life', folk(s, 1), nerves(s, -5)) },
    ],
  },
  {
    id: 'fo_schola_cloak', set: 'schola', p: 1.4, image: '🧺', title: 'The Cynic Has Your Cloak', place: 'steps', when: student,
    text: () => 'A barefoot philosopher is asleep in your good cloak on the temple steps. He opens one eye. "Prove that it is yours," he says, "without using the word mine."',
    opts: [
      { say: 'Prove it.', p: check('learning', 9), good: (s) => J('He gives it back, and his stick as well', skill(s, 'learning'), keep(s, 'a Cynic\'s stick')), bad: (s) => J('A crowd gathers. You go home cold', nerves(s, 5), body(s, -2)) },
      { say: 'Take his bowl, and ask the same.', p: luck(0.7), good: (s) => J('He laughs so much that he lets go of the cloak', nerves(s, -8)), bad: (s) => J('He had finished with it', body(s, -2)) },
      { say: 'Let him have it.', good: (s) => J('You are cold all winter, and oddly cheerful', body(s, -3), nerves(s, -11)) },
    ],
  },
];

export const VIATOR: Fors[] = [
  // ————— the road —————
  {
    id: 'fo_via_bag', set: 'via', p: 1.8, image: '🧺', title: 'This Is Not Your Bag', place: 'road', when: traveller,
    text: () => 'You left the inn before light, and took the wrong bag. In this one there are four silver cups, a woman\'s wig and a knife that somebody has wiped badly.',
    opts: [
      { say: 'Go back with it.', p: luck(0.6), good: (s) => J('The owner, an actor, buys your dinner', nerves(s, -4), meet(s, 'poet', 'the actor whose bag you brought back', 1, vir(s, 'histrio'))), bad: (s) => J('The landlord is dead, and you have the knife', nerves(s, 12), coin(s, -150)) },
      { say: 'Keep the cups, and bury the rest.', p: luck(0.65), good: (s, c) => J('Good silver', pay(s, c, 260), nerves(s, 4)), bad: (s) => J('A man on a fast horse, at noon', wound(s, 11)) },
      { say: 'Hand it to the next magistrate.', good: (s) => J('You are kept four days, answering questions', nerves(s, 5), dig(s, 2)) },
    ],
    after: ['fo_via_boots', 'fo_via_companion', 'fo_via_inspector'],
  },
  {
    id: 'fo_via_boots', set: 'via', p: 1.2, image: '🚪', title: 'Four Pairs of Boots', place: 'tavern', when: traveller,
    text: () => 'You are the only guest. There are four pairs of travelling boots under the stair. The landlord has given you the room with a trap in the floor.',
    opts: [
      { say: 'Lie awake, dressed, with a stool.', p: check('martial', 8), good: (s) => J('He comes. You are kind to him, too', dig(s, 2), coin(s, 90)), bad: (s) => J('There were two of them', wound(s, 13)) },
      { say: 'Sleep in the stable, on the mule\'s side.', good: (s) => J('You hear the bed go through the floor', nerves(s, 6)) },
      { say: 'Say that your forty friends arrive at midnight.', p: check('intrigue', 7), good: (s) => J('He cooks for forty. You eat what you can', nerves(s, -5), body(s, 2)), bad: (s) => J('He has heard of the forty friends before', wound(s, 9), coin(s, -70)) },
    ],
  },
  {
    id: 'fo_via_companion', set: 'via', p: 1.2, image: '👁', title: 'He Knows a Great Deal About You', place: 'highway', when: traveller,
    text: () => 'A pleasant man has walked beside you for three days. He knows good inns. This morning he asked after your mother, by name. You never told him her name.',
    opts: [
      { say: 'Feed him a lie, and see where it goes.', p: check('intrigue', 9), good: (s) => J('It reaches Rome before you do. Now you know his master', skill(s, 'intrigue'), nerves(s, -3)), bad: (s) => J('He writes that you lie', nerves(s, 7)) },
      { say: 'Ask him, at the edge of a bridge.', p: check('martial', 7), good: (s, c) => J('He was paid to count your visitors. You take the pay', pay(s, c, 110)), bad: (s) => J('He swims better than you do', body(s, -5)) },
      { say: 'Offer him double.', cost: price(100), good: (s) => J('He is yours now, or says so', meet(s, 'informer', 'the spy you bought on the road', 1, vir(s, 'comes'))) },
    ],
  },
  {
    id: 'fo_via_inspector', set: 'via', p: 1.1, image: '👑', title: 'They Think You Have Come About the Money', place: 'town', when: traveller,
    text: () => 'The whole council is at the gate in white, sweating. They take you for the inspector from Rome. The treasurer has already offered you his horse, and he is crying.',
    opts: [
      { say: 'Inspect.', p: check('oratory', 8), good: (s, c) => J('Nobody has ever eaten so well', pay(s, c, 350), body(s, 2), later(s, 'fo_via_real', 1)), bad: (s) => J('You ask for the wrong ledger, and they count the spoons', coin(s, -120), dig(s, -2)) },
      { say: 'Tell them who you are.', good: (s) => J('They laugh until the treasurer falls off the wall', nerves(s, -8), folk(s, 2)) },
      { say: 'Find out what the treasurer did.', p: check('intrigue', 8), good: (s) => J('A bath-house with no water. They vote you their thanks', dig(s, 4), folk(s, 2)), bad: (s) => J('He leaves in the night, with your mule', coin(s, -50)) },
    ],
  },
  {
    id: 'fo_via_real', set: 'via', p: 0, image: '🏃', title: 'The Real One Is at the Gate', place: 'town', when: (s) => traveller(s) && chose(s, 'fo_via_inspector', 0, true),
    text: () => 'You are at the high table when a small tired man comes in. He is the inspector from Rome, he says. The council looks at him, and then at you.',
    opts: [
      { say: '"Arrest that man."', p: check('oratory', 10), good: (s) => J('They do. You are at the coast by morning', nerves(s, 4), skill(s, 'oratory')), bad: (s) => J('He has a paper. You have a chicken leg', coin(s, -250), dig(s, -4)) },
      { say: 'Embrace him: "At last, my colleague!"', p: check('intrigue', 8), good: (s) => J('He is lonely, and he goes halves', coin(s, 120), folk(s, 1)), bad: (s) => J('He has no colleagues. They all died of dinners', dig(s, -3), nerves(s, 6)) },
      { say: 'The window.', good: (s) => J('The horse is still saddled', wound(s, 3), coin(s, 60)) },
    ],
  },
  {
    id: 'fo_via_log', set: 'via', p: 1.2, image: '🪓', title: 'There Is a Tree Across the Road', place: 'highway', when: traveller,
    text: () => 'Five men step out of the wood. The one with the axe wants your purse. The youngest is only a boy, and holds his spear the wrong way round.',
    opts: [
      { say: 'Talk to the youngest.', p: check('oratory', 8), good: (s) => J('He puts the spear down. Then another one does', nerves(s, -4), meet(s, 'client', 'the boy you talked out of the woods', 2, vir(s, 'puer'))), bad: (s) => J('The one with the axe is his father', wound(s, 10), coin(s, -80)) },
      { say: 'Whip up the horses, and jump it.', p: check('martial', 9), good: (s) => J('The baggage does not. You do', coin(s, -30), nerves(s, -6)), bad: (s) => J('Neither does', wound(s, 13), coin(s, -60)) },
      { say: 'Hand it over.', good: (s, c) => J('He gives you back two coins for the ferry', pay(s, c, -150)) },
    ],
  },
  {
    id: 'fo_via_ferry', set: 'via', p: 1.3, image: '⚓', title: 'In the Middle of the River', place: 'river', when: traveller,
    text: () => 'The ferryman has stopped rowing. It was two coins from the bank. From the middle it is forty, and it goes up when it rains. It is beginning to rain.',
    opts: [
      { say: 'Take the oars from him.', p: check('martial', 7), good: (s) => J('He rows very well with one arm', nerves(s, -5)), bad: (s) => J('He knows how to tip it', body(s, -6), coin(s, -40)) },
      { say: 'Sing.', p: luck(0.6), good: (s) => J('By the fourth verse he is rowing fast', nerves(s, -7)), bad: (s) => J('He joins in. It is dark when you land', body(s, -3)) },
      { say: 'Pay the forty.', cost: 40, good: (s) => J('He has six daughters, he says. He names them all', folk(s, 1)) },
    ],
  },
  {
    id: 'fo_via_ferula', p: 1, image: '🔱', title: 'They Have Taken You for the God', place: 'temple', when: (s) => traveller(s) && s.year < 300,
    text: () => 'You sat down in the shade behind the altar. A village has arrived with flutes, for the god who comes once in fifty years. An old man touches your sandal.',
    opts: [
      { say: 'Bless the goat.', p: check('oratory', 7), good: (s) => J('It is let off. They fill your cart with figs', body(s, 3), nerves(s, -8)), bad: (s) => J('The priest has met the god, and he was taller', wound(s, 4)) },
      { say: 'Judge their quarrels, all day, as a god.', p: check('learning', 8), good: (s) => J('They are still keeping those laws', dig(s, 2), skill(s, 'learning')), bad: (s) => J('You give one cow to three men', nerves(s, 5)) },
      { say: 'Stand up, and say your name.', good: (s) => J('It is taken as a very modest god\'s answer', nerves(s, -5), dig(s, 1)) },
    ],
  },
  {
    id: 'fo_via_slave', p: 0.8, image: '⛓', title: 'He Asks You to Buy Him', place: 'road', when: (s) => traveller(s) && roomFor(s, 'paedagogus'),
    text: (s) => `A slave-dealer's file goes by. One man is reciting Homer as he walks, and he looks at you. ${servus(s, 'magister')} never stops, says the dealer.`,
    opts: [
      { say: 'Buy him.', cost: price(350), good: (s) => J('He stops, at last. Then he begins the next book', joins(s, 'paedagogus', servus(s, 'magister'), 8, 70), nerves(s, -3)) },
      { say: 'Recite the next line.', p: check('learning', 7), good: (s) => J('He weeps. The dealer lets you have him for a song', coin(s, -60), joins(s, 'paedagogus', servus(s, 'magister'), 8, 85)), bad: (s) => J('You get it wrong. He corrects you, walking away', nerves(s, 5)) },
      { say: 'Walk with him as far as the crossroads.', good: (s) => J('You have four hundred lines you did not have', skill(s, 'learning'), nerves(s, 3)) },
    ],
  },

  // ————— the ship —————
  {
    id: 'fo_navis_chest', set: 'navis', p: 1.8, image: '⚓', title: 'Your Clothes Chest Sneezes', place: 'ship', when: sea,
    text: () => 'Two days out, your clothes chest sneezes. There is a boy in it, eleven perhaps, with your best tunic for a pillow. He says that his master throws hammers.',
    opts: [
      { say: 'Shut the lid, and feed him at night.', p: check('intrigue', 7), good: (s) => J('He goes ashore as your nephew', nerves(s, -5), later(s, 'fo_navis_boy', 24)), bad: (s) => J('He sneezes again at dinner. You pay his fare, twice', coin(s, -60), later(s, 'fo_navis_boy', 24)) },
      { say: 'Tell the captain.', good: (s) => J('He bails until you land', nerves(s, 5)) },
      { say: 'Buy him from the hammers, by letter.', cost: price(150), good: (s) => J('He holds onto your cloak the whole way', nerves(s, -7), folk(s, 1), later(s, 'fo_navis_boy', 24)) },
    ],
    after: ['fo_navis_lots', 'fo_navis_sail', 'fo_navis_drunk'],
  },
  {
    id: 'fo_navis_boy', set: 'navis', p: 0, image: '🔨', title: 'He Has Grown Out of the Chest', place: 'doorstep', when: (s) => !!s.player.inRome && been(s, 'fo_navis_chest') && !chose(s, 'fo_navis_chest', 1),
    text: () => 'A long boy with burnt fingers is at your door: the one from the chest. He is a smith\'s man now. He has made you a lock nobody can open.',
    opts: [
      { say: 'Lock up your money with it.', p: luck(0.8), good: (s, c) => J('Thieves come in the spring, and break three tools on it', pay(s, c, 200), nerves(s, -6)), bad: (s) => J('Neither can you', coin(s, -90), nerves(s, 4)) },
      { say: 'Set him up in a forge.', cost: price(200), good: (s, c) => J('He pays you back in a year, and then some', pay(s, c, 330), folk(s, 2)) },
    ],
  },
  {
    id: 'fo_navis_lots', set: 'navis', p: 1.1, great: true, image: '🎲', title: 'One of Us Has Angered the Sea', place: 'ship', when: (s) => sea(s) && s.year < 380,
    text: () => 'Four days of storm. You cut your nails on the first, and somebody saw. The sailors are drawing lots for who goes over the side, and looking at your hands.',
    opts: [
      { say: 'Draw.', p: luck(0.7), good: (s) => J('The short straw is the captain\'s. They think again', nerves(s, 4)), bad: (s) => J('You go in, on a rope, until it clears', wound(s, 15), nerves(s, 9)) },
      { say: 'Offer the sea your chest instead.', good: (s, c) => J('It goes down slowly. The wind drops', pay(s, c, -300), nerves(s, -4)) },
      { say: 'Take the steering oar.', p: check('stewardship', 10), good: (s) => J('You bring her round behind an island', dig(s, 3), folk(s, 3), nerves(s, -5)), bad: (s) => J('It breaks your ribs, but she turns', wound(s, 13), dig(s, 2)) },
    ],
  },
  {
    id: 'fo_navis_sail', set: 'navis', p: 1.2, image: '🌅', title: 'A Black Hull, and Faster', place: 'ship', when: (s) => sea(s) && (s.year < -67 || years(s, 250, 285)),
    text: () => 'A long black hull has been behind you since dawn, and she is gaining. The captain has gone below to hide his rings. The passengers are looking at you.',
    opts: [
      { say: 'Stand them all up in helmets: cooking pots.', p: check('intrigue', 8), good: (s) => J('She looks at your sixty soldiers, and turns away', dig(s, 3), nerves(s, -6)), bad: (s) => J('A pot falls off. They laugh as they board', coin(s, -200), wound(s, 6)) },
      { say: 'Throw the oil jars overboard, lit.', p: check('martial', 9), good: (s) => J('She burns to the water', dig(s, 4), folk(s, 2)), bad: (s) => J('So does your own sail', wound(s, 12), coin(s, -100)) },
      { say: 'Pay the toll. They are businessmen.', good: (s, c) => J('They give you a pass for the return journey', pay(s, c, -250), keep(s, 'a pirates\' safe conduct')) },
    ],
  },
  {
    id: 'fo_navis_drunk', set: 'navis', p: 1.3, image: '🍷', title: 'Nobody Is Steering', place: 'ship', when: sea,
    text: () => 'It is a lovely night. The captain is asleep, the helmsman is asleep, there is an empty jar between them, and in front there are rocks.',
    opts: [
      { say: 'Lean on the oar.', p: check('martial', 7), good: (s) => J('She goes by close enough to pick the mussels', nerves(s, -3), coin(s, 80)), bad: (s) => J('She takes the rock with her side. Everybody bails', body(s, -5), coin(s, -80)) },
      { say: 'Pour the sea over them.', p: luck(0.65), good: (s) => J('He turns her without opening his eyes', nerves(s, 2), folk(s, 1)), bad: (s) => J('He turns her the wrong way', wound(s, 9)) },
    ],
  },
  {
    id: 'fo_navis_over', set: 'navis', p: 1.2, image: '🌊', title: 'The Man at the Rail Is Gone', place: 'ship', when: sea,
    text: (s) => `${servus(s, 'mango')}, the wool merchant, was at the rail a moment ago. His cup is still there. There is a head in the wake, a long way back.`,
    opts: [
      { say: 'Jump, with a line round you.', p: check('martial', 9), good: (s, c) => J('He is very heavy and very grateful', pay(s, c, 300), folk(s, 1)), bad: (s) => J('They pull you in half drowned, without him', wound(s, 10), nerves(s, 8)) },
      { say: 'Throw him everything that floats.', p: luck(0.55), good: (s) => J('He comes home on a hen-coop', nerves(s, -4), folk(s, 1)), bad: (s) => J('The hens come home', nerves(s, 7)) },
      { say: 'Ask who was standing beside him.', p: check('intrigue', 9), good: (s) => J('His partner, who has his ring already', dig(s, 2), coin(s, 60)), bad: (s) => J('Everybody looks at you', nerves(s, 9)) },
    ],
  },
];
