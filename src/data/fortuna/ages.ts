// Chance that belongs to one age of Rome (R727). Every `when` bounds its years.
// The war with Hannibal: Livy 22.57 (eight thousand slaves armed), 26.9 (women sweeping the temples with their hair), 26.36
// (the Senate gives up its gold), 23.14 and 24.18 (the men who meant to leave Italy after Cannae). The late Republic: election
// money left with go-betweens, the divisores (Cicero, Verr. 1.22-23; Att. 1.18); gangs of the crossroads (Cicero, Sest. 34).
// The Principate: informers paid a quarter of the estate (Tacitus, Ann. 4.20); curse tablets against teams; dates of the coup.
// The third century: coins washed with silver, plague from about 250, certificates of sacrifice in 250 (the Libelli), walls in
// 271. The Christian empire: bishops' hearings from 318 (Cod. Theod. 1.27.1), trade in relics forbidden in 386 (9.17.7),
// statues buried by those who loved them, monks at Rome from the 340s (Jerome, Letters 127.5), rich men's old temples as quarries.
import type { GameState } from '../../engine/types';
import { been, check, chose, foe, keep, later, likes, luck, me, nm, pagan, senator, years, yrs, type Fors } from './types';
import { J, atHome, body, bribery, coin, dig, folk, hall, inf, isChristian, meet, nerves, pay, pietas, pop, price, servus, slaves, skill, state, vir, wound } from './manus';

type S = GameState;
const span = (from: number, to: number, also: (s: S) => boolean = atHome) => (s: S): boolean => years(s, from, to) && also(s);
const war = span(-218, -202), gold = span(-133, -44), gang = span(-80, -47), spy = span(15, 96), race = span(-27, 235), iron = span(235, 284), cross = span(318, 476);

const REPUBLIC: Fors[] = [
  // ————— Hannibal in Italy —————
  {
    id: 'fo_punica_farmers', set: 'punica', p: 1.6, image: '🔥', title: 'Everybody Who Lived Outside', place: 'street', when: (s) => span(-217, -207)(s) && (s.year > -217 || s.month >= 5), // Trasimene is in June 217
    text: () => 'The country has come into Rome, with its hens. A family of eleven is in your doorway. The grandmother asks very politely if the ox may come in first.',
    opts: [
      { say: 'All of them, and the ox.', good: (s) => J('She runs your kitchen by the evening', folk(s, 4), body(s, 3), later(s, 'fo_punica_ox', 8)) },
      { say: 'Buy the ox.', cost: price(60), good: (s) => J('They go on, to a temple porch. It looks back', body(s, 2), nerves(s, 6)) },
      { say: 'Find them an empty shop.', p: check('oratory', 6), good: (s) => J('The boys are your messengers now', folk(s, 5)), bad: (s) => J('It is full already, to the ceiling', nerves(s, 5), folk(s, 1)) },
    ],
    after: ['fo_punica_spy', 'fo_punica_hair', 'fo_punica_deserter', 'fo_punica_gold', 'fo_punica_slave'],
  },
  {
    id: 'fo_punica_ox', set: 'punica', p: 0, image: '🌾', title: 'They Are Going Home', place: 'highway', when: (s) => atHome(s) && chose(s, 'fo_punica_farmers', 0),
    text: () => 'They will not be talked out of it: they are going back to a farm with no roof. The grandmother has left you the ox. He will not go past your door.',
    opts: [
      { say: 'Lend them seed and a plough.', cost: price(120), good: (s, c) => J('They send you a tenth, for as long as you live', pay(s, c, 260), folk(s, 3)) },
      { say: 'Lead the ox out with an apple.', p: luck(0.6), good: (s) => J('He goes, if you come too. You go all the way', nerves(s, -10), folk(s, 2)), bad: (s) => J('He is still in your hall', nerves(s, 3), keep(s, 'an ox that will not leave')) },
    ],
  },
  {
    id: 'fo_punica_spy', set: 'punica', p: 1.3, image: '👁', title: 'He Has Been Counting the Gates', place: 'street', when: war,
    text: (s) => `${servus(s, 'spy')} sells sponges, and he has sold very few. He has walked round the walls four times. When he drops a coin, he swears in Punic.`,
    opts: [
      { say: 'Swear back at him.', p: check('learning', 7), good: (s) => J('He answers. The praetor thanks you by name', dig(s, 5), skill(s, 'learning')), bad: (s) => J('He runs. It is the wrong word, and a rude one', nerves(s, 3)) },
      { say: 'Tell him about the second army.', p: check('intrigue', 8), good: (s) => J('Hannibal waits a month for it', dig(s, 3), state(s, 'stability', 4), skill(s, 'intrigue')), bad: (s) => J('He sells you a sponge', nerves(s, 4), coin(s, -2)) },
      { say: 'Shout "Spy!"', p: luck(0.5), good: (s) => J('The street gets him', pop(s, 4)), bad: (s) => J('The street gets a man from Tarentum', nerves(s, 9)) },
    ],
  },
  {
    id: 'fo_punica_hair', set: 'punica', p: 2, image: '🕯', title: 'They Are Sweeping the Floor With Their Hair', place: 'temple', when: span(-211, -211),
    text: () => 'Hannibal is at the third milestone. The women are in the temples, sweeping the floors with their hair. There is nobody on the wall by your house.',
    opts: [
      { say: 'On the wall, with a pot on your head.', p: check('martial', 6), good: (s) => J('You see him. He rides up, looks, and rides away', dig(s, 4), skill(s, 'martial')), bad: (s) => J('You throw a spear at your own scouts', dig(s, -1), nerves(s, 5)) },
      { say: 'Stand on the steps, and sell his camp ground.', p: check('oratory', 7), good: (s, c) => J('It goes at the full price. People laugh again', pop(s, 7), pay(s, c, 90)), bad: (s) => J('Nobody bids', pop(s, -3)) },
      { say: 'Kneel down, too.', good: (s) => J('The stone is wet', pietas(s, 5), nerves(s, -5)) },
    ],
  },
  {
    id: 'fo_punica_deserter', set: 'punica', p: 1.1, image: '🚪', title: 'He Walked Home From Cannae', place: 'doorstep', when: (s) => span(-216, -210)(s) && (s.year > -216 || s.month >= 8) && s.sflags.hwc_hannibal_cannae !== 'won', // the battle is in August 216
    text: (s) => `${vir(s, 'cannae')}, whom you knew as a boy, is behind your woodpile. He got out from under the dead. The law sends such men to Sicily for the war.`,
    opts: [
      { say: 'Hide him.', p: check('intrigue', 7), good: (s) => J('He sleeps for nine days', folk(s, 1), nerves(s, 4), meet(s, 'client', 'the man of Cannae whom you hid behind the woodpile', 2, vir(s, 'cannae'))), bad: (s) => J('He shouts in his sleep, and the street hears him', dig(s, -4), nerves(s, 8)) },
      { say: 'Go with him to the praetor.', p: check('oratory', 9), good: (s) => J('He gets a shield, not Sicily', dig(s, 3), folk(s, 2)), bad: (s) => J('Sicily. He thanks you for the bread', nerves(s, 7), dig(s, 1)) },
      { say: 'Shut the door.', good: (s) => J('In the morning there is only the woodpile', nerves(s, 10)) },
    ],
  },
  {
    id: 'fo_punica_gold', set: 'punica', p: 2, image: '💍', title: 'Everybody Keeps One Ring', place: 'bank', when: span(-210, -210), // Livy 26.36
    text: () => 'The treasury is empty. A senator has just put all his gold on the table, and kept one ring for each child. You are next in the line.',
    opts: [
      { say: 'Put down all you can.', good: (s, c) => J('The clerk writes your name large', pay(s, c, -300), dig(s, 5), pop(s, 4)) },
      { say: 'Put down the brass ones.', p: check('intrigue', 7), good: (s) => J('He is writing too fast to bite them', dig(s, 2), nerves(s, 4)), bad: (s) => J('He bites one', dig(s, -6)) },
      { say: 'Lend it, at the end-of-war rate.', p: luck(0.6), good: (s, c) => J('They pay you in land outside the walls', pay(s, c, 350), pop(s, -3)), bad: (s, c) => J('They pay you in thanks', pay(s, c, -200), dig(s, 1)) },
    ],
  },
  {
    id: 'fo_punica_slave', set: 'punica', p: 1, image: '🛡', title: 'He Wants to Be Sold', place: 'hall', when: (s) => span(-216, -213)(s) && slaves(s),
    text: (s) => `The State is buying slaves to fight, eight thousand of them. Each one is asked if he is willing. ${servus(s, 'volo')}, who carries your water, is standing very straight.`,
    opts: [
      { say: 'Sell him to the legions.', good: (s, c) => J('He marches out without the yoke for the first time', pay(s, c, 100), later(s, 'fo_punica_free', 24)) },
      { say: 'Free him first, and let him choose.', p: luck(0.75), good: (s) => J('He goes all the same, under your name', folk(s, 2), dig(s, 2), later(s, 'fo_punica_free', 24)), bad: (s) => J('He chooses a bakery', folk(s, 1), nerves(s, -3)) },
      { say: 'Say no.', good: (s) => J('The water comes late from now on', nerves(s, 4), body(s, -2)) },
    ],
  },
  {
    id: 'fo_punica_free', set: 'punica', p: 0, image: '🎭', title: 'He Has a Cap, and One Ear', place: 'doorstep', when: (s) => atHome(s) && been(s, 'fo_punica_slave'),
    text: (s) => `${servus(s, 'volo')} has come back, with a freedman's cap on what is left of his head. The general promised it for one enemy head. He has brought you a Carthaginian helmet.`,
    opts: [
      { say: 'Give him your own chair.', good: (s) => J('He sits on the edge of it, and tells it all', folk(s, 3), nerves(s, -6), keep(s, 'a Carthaginian helmet')) },
      { say: 'Ask what it was like.', p: check('oratory', 6), good: (s) => J('He tells you where the general was wrong', skill(s, 'martial'), keep(s, 'a Carthaginian helmet')), bad: (s) => J('He looks at the water jars. "Heavier," he says', nerves(s, 4), keep(s, 'a Carthaginian helmet')) },
    ],
  },
  {
    id: 'fo_prisca_philosopher', p: 2, image: '📜', title: 'Three Greeks and a Large Crowd', place: 'street', when: span(-155, -155),
    text: () => 'A Greek spoke for justice yesterday, and the young men cheered. Today he is speaking against it, just as well. An old senator is looking for a stick.',
    opts: [
      { say: 'Ask the Greek which he believes.', p: check('oratory', 7), good: (s) => J('He bows. "The one I shall speak for tomorrow"', skill(s, 'oratory'), nerves(s, -4)), bad: (s) => J('He asks you what "believes" means. It takes all day', nerves(s, 4), skill(s, 'learning')) },
      { say: 'Find the old man a stick.', good: (s) => J('He never forgets a boy who respects Rome', inf(s, 6), dig(s, 1)) },
    ],
  },
  {
    id: 'fo_prisca_worms', p: 0.8, image: '🍷', title: 'Not Under This Roof', place: 'garden', when: span(-186, -181),
    text: (s) => `The consuls are hunting the followers of Bacchus. ${vir(s, 'bacchus')} has just come over your wall, with ivy in his hair. Torches are going from house to house.`,
    opts: [
      { say: 'Into the oil jar with him.', p: luck(0.65), good: (s) => J('They lift every lid but that one', folk(s, 2), nerves(s, 4), meet(s, 'client', 'the neighbour you hid in an oil jar', 2, vir(s, 'bacchus'))), bad: (s) => J('He sneezes. You are asked a great many questions', dig(s, -4), nerves(s, 8)) },
      { say: 'Hold him for the consuls.', good: (s) => J('There is a reward, and his wife knows', coin(s, 150), nerves(s, 8), dig(s, 1)) },
      { say: 'Comb out the ivy, and pour him wine.', p: check('oratory', 7), good: (s) => J('"We are discussing drains," you say. They believe you', nerves(s, -3), folk(s, 2)), bad: (s) => J('It is the wine that they notice', dig(s, -3)) },
    ],
  },
  {
    id: 'fo_prisca_coat', p: 0.8, image: '🗣', title: 'He Threw Down a Fig', place: 'curia', when: span(-153, -149),
    text: () => 'An old man in the Forum opens his toga, and a fresh fig falls out. "This was picked at Carthage three days ago," he says. The crowd gasps.',
    opts: [
      { say: 'Catch it, and eat it.', p: luck(0.6), good: (s) => J('"It was picked at Aricia." The Forum roars', pop(s, 6), dig(s, 2)), bad: (s) => J('He hits you with the toga', dig(s, -3), nerves(s, 3)) },
      { say: 'Buy up ship\'s timber this afternoon.', cost: price(250), p: luck(0.7), good: (s, c) => J('War. The price doubles', pay(s, c, 560)), bad: (s, c) => J('No war this year. It warps', pay(s, c, 130)) },
      { say: 'Plant the seeds.', p: luck(0.7), good: (s) => J('It comes up by your back wall', keep(s, 'a fig tree from Carthage'), nerves(s, -4)), bad: (s) => J('The hens get them', nerves(s, 1), body(s, 1)) },
    ],
  },

  // ————— the money for the tribes —————
  {
    id: 'fo_divisor_bags', set: 'divisor', p: 1.6, image: '💰', title: 'Ten Sacks Under Your Stair', place: 'cloakroom', when: gold,
    text: (s) => `${vir(s, 'divisor')} is in charge of the presents for three tribes. May he leave ten sacks under your stair for a week? You need not know what they are.`,
    opts: [
      { say: 'Let him.', p: luck(0.65), good: (s) => J('He leaves you one of them for the space', coin(s, 220), bribery(s, 4), later(s, 'fo_divisor_back', 1)), bad: (s) => J('The other side has heard. Two men come with a ladder', coin(s, -90), wound(s, 5), later(s, 'fo_divisor_back', 1)) },
      { say: 'Tell the other candidate.', p: check('intrigue', 7), good: (s) => J('He moves the sacks to his own stair', inf(s, 7), skill(s, 'intrigue')), bad: (s) => J('It was his money, too. He paid them both', nerves(s, 5), dig(s, -1)) },
      { say: 'Send him to your worst neighbour.', good: (s) => J('There is a fight there by nightfall', nerves(s, -5)) },
    ],
    after: ['fo_divisor_baker', 'fo_divisor_wrong', 'fo_divisor_dinner'],
  },
  {
    id: 'fo_divisor_back', set: 'divisor', p: 0, image: '🧾', title: 'There Were Ten', place: 'hall', when: (s) => gold(s) && chose(s, 'fo_divisor_bags', 0),
    text: () => 'There were ten sacks, he says, and here are nine. He is not angry, only sorry. He has brought along a very large cousin who is sorry, too.',
    opts: [
      { say: 'Open the ninth. Count it out for him.', p: check('stewardship', 7), good: (s) => J('He has packed them himself, and badly. He owes you', coin(s, 120), skill(s, 'stewardship')), bad: (s) => J('It is worse than he thought', coin(s, -180)) },
      { say: 'Ask for all this in writing.', p: check('oratory', 7), good: (s) => J('There were nine, he now remembers', nerves(s, -6)), bad: (s) => J('The cousin cannot write', wound(s, 9)) },
      { say: 'Pay him.', good: (s, c) => J('He kisses you. You are a man one can trust', pay(s, c, -250), inf(s, 5)) },
    ],
  },
  {
    id: 'fo_divisor_baker', set: 'divisor', p: 1.3, image: '🗳', title: 'What Is a Vote Worth?', place: 'street', when: (s) => gold(s) && !hall(s),
    text: () => 'The man on the corner has paid you for your vote. The next corner pays more. The third asks what you have been offered, and takes out a tablet.',
    opts: [
      { say: 'Take from all three.', p: luck(0.6), good: (s) => J('Three pay, and one of them is elected', coin(s, 45), nerves(s, -3)), bad: (s) => J('They compare lists', coin(s, 15), wound(s, 5)) },
      { say: 'Sell him the whole tenement.', p: check('oratory', 7), good: (s) => J('Sixty votes. You keep a tenth', coin(s, 130), skill(s, 'oratory')), bad: (s) => J('The tenement has already sold itself', nerves(s, 3), coin(s, 5)) },
      { say: 'Shout the prices aloud.', good: (s) => J('A praetor hears of it, and wants a witness', dig(s, 2), nerves(s, 5), coin(s, 60)) },
    ],
  },
  {
    id: 'fo_divisor_wrong', set: 'divisor', p: 1.1, image: '✉', title: 'This Letter Is for Your Rival', place: 'desk', when: (s) => gold(s) && hall(s) && !!foe(s), cast: (s) => { const f = foe(s); return f && { foe: f.id }; },
    text: (s, c) => `A sleepy boy has given you a letter for ${nm(s, c, 'foe')}. It says how much, to whom, and on which night. Is there an answer, he asks.`,
    opts: [
      { say: '"Yes: double it."', p: check('intrigue', 8), good: (s, c) => J('They do. He is ruined by the Ides', likes(s, s.people[c.foe], -12, 'You answered his letter'), dig(s, 2), nerves(s, -6)), bad: (s) => J('They know his hand', nerves(s, 5), dig(s, -2)) },
      { say: 'Copy it, seal it, and send it on.', p: check('intrigue', 6), good: (s) => J('You have him in your desk now', keep(s, 'a copy of your rival\'s letter'), inf(s, 6)), bad: (s, c) => J('The seal has a crack in it', likes(s, s.people[c.foe], -10, 'You opened his letter')) },
      { say: 'Carry it to him yourself.', good: (s, c) => J('He reads it, and then he reads your face', likes(s, s.people[c.foe], 14, 'You brought him his letter unopened, or said so'), dig(s, 2)) },
    ],
  },
  {
    id: 'fo_divisor_dinner', set: 'divisor', p: 1.1, image: '🌾', title: 'Lunch for a Whole Tribe', place: 'campus', when: (s) => gold(s) && (senator(s) || hall(s)), mark: ['campus', 'A whole tribe has sat down to lunch.'],
    text: () => 'Four hundred men have sat down at your tables on the Campus. You did not lay any tables. They are thanking you by name. Somebody has made a mistake.',
    opts: [
      { say: 'Take off your ring, and pour.', p: luck(0.6), good: (s) => J('The man who paid is watching from the portico, purple', pop(s, 9), bribery(s, 6)), bad: (s) => J('He sends you the bill', pop(s, 8), coin(s, -400)) },
      { say: 'Tell them whose lunch it is.', good: (s) => J('They drink to him, and then to you for saying it', dig(s, 3), pop(s, 2)) },
      { say: 'Make a speech against bought lunches.', p: check('oratory', 9), good: (s) => J('They cheer with their mouths full', dig(s, 5), pop(s, 3)), bad: (s) => J('A ham', wound(s, 3), pop(s, -3)) },
    ],
  },

  // ————— the gangs —————
  {
    id: 'fo_operae_chalk', set: 'operae', p: 1.6, image: '🗡', title: 'A White Mark on Your Door', place: 'doorstep', when: gang,
    text: () => 'Somebody has chalked a white cross on your door, and on nine in the street. Last week, says the porter, it was on the shop that burned.',
    opts: [
      { say: 'Chalk every door in the quarter.', good: (s) => J('They stand there at midnight with torches, scratching their heads', nerves(s, -7), pop(s, 4), later(s, 'fo_operae_chief', 1)) },
      { say: 'Wait up for them, with friends and clubs.', p: check('martial', 8), good: (s) => J('They leave a ladder, four teeth and a name', pop(s, 4), skill(s, 'martial'), later(s, 'fo_operae_chief', 1)), bad: (s) => J('There are sixty of them', wound(s, 12), nerves(s, 6), later(s, 'fo_operae_chief', 2)) },
      { say: 'Go and pay whoever one pays.', cost: price(100), good: (s) => J('He wipes the door with his own sleeve', nerves(s, 5), later(s, 'fo_operae_chief', 3)) },
    ],
    after: ['fo_operae_road', 'fo_operae_benches', 'fo_operae_funeral'],
  },
  {
    id: 'fo_operae_chief', set: 'operae', p: 0, image: '👥', title: 'The Man With the Chalk', place: 'tavern', when: (s) => gang(s) && been(s, 'fo_operae_chalk'),
    text: (s) => `${vir(s, 'gang')}, once a gladiator, has four streets and a sick daughter. He says that he picked your door because it was clean. He asks if you know a doctor.`,
    opts: [
      { say: 'Send her yours.', cost: price(80), p: luck(0.75), good: (s) => J('She lives. Nobody will touch your door again', folk(s, 8), nerves(s, -8)), bad: (s) => J('She dies holding his thumb. He does not blame you', folk(s, 4), nerves(s, 8)) },
      { say: 'Hire his streets.', cost: price(200), good: (s) => J('You have forty new friends, with clubs', folk(s, 7), pop(s, -3), dig(s, -2)) },
      { say: 'Tell the praetor where he sleeps.', p: check('intrigue', 7), good: (s) => J('The four streets are quiet, for a month', dig(s, 4), nerves(s, 5)), bad: (s) => J('The praetor hires him', nerves(s, 11)) },
    ],
  },
  {
    id: 'fo_operae_road', set: 'operae', p: 1.2, image: '🪓', title: 'Two Litters, One Street', place: 'highway', when: (s) => gang(s) && hall(s),
    text: () => 'Your litter meets another in a narrow street. He has thirty gladiators, and you have nine cooks. Neither can turn round. His bearers spit on their hands.',
    opts: [
      { say: 'Get out, and walk up to him, alone.', p: check('oratory', 8), good: (s) => J('You go past each other sideways, bowing', dig(s, 4), nerves(s, 3)), bad: (s) => J('A gladiator has no Latin', wound(s, 11), dig(s, 2)) },
      { say: 'Send the cooks in.', p: luck(0.35), good: (s) => J('It is the hot soup. All Rome sings about it', pop(s, 9), dig(s, 2)), bad: (s) => J('They were good cooks', wound(s, 8), nerves(s, 4)) },
      { say: 'Climb out on the far side, and run.', good: (s) => J('He keeps the litter', coin(s, -150), dig(s, -4)) },
    ],
  },
  {
    id: 'fo_operae_benches', set: 'operae', p: 1.1, image: '🔥', title: 'They Are Burning the Benches', place: 'court', when: gang, mark: ['courts', 'Smoke is coming out of the court.'],
    text: () => 'A mob is burning the judges\' benches, with the records on top. An old clerk is pulling out scrolls with his bare hands: forty years of other people\'s wills.',
    opts: [
      { say: 'Help him.', p: check('martial', 7), good: (s) => J('Two hundred wills. One is in your favour', skill(s, 'learning'), coin(s, 260), dig(s, 2)), bad: (s) => J('You get him out, but not the wills', wound(s, 9), dig(s, 3)) },
      { say: 'Put in the note of your own debt.', p: luck(0.7), good: (s) => J('It burns with a small blue flame', coin(s, 180), nerves(s, -3)), bad: (s) => J('Your creditor is warming his hands beside you', nerves(s, 6), dig(s, -3)) },
      { say: 'Make them a speech.', p: check('oratory', 10), good: (s) => J('They put it out with their cloaks', dig(s, 6), pop(s, 6)), bad: (s) => J('They need more benches. You are standing on one', wound(s, 7), pop(s, -2)) },
    ],
  },
  {
    id: 'fo_operae_funeral', set: 'operae', p: 1, image: '⚱', title: 'Whose Funeral Is This?', place: 'street', when: gang,
    text: () => 'You stood aside for a funeral. Now you notice that the mourners are all large men, and that the bier clanks. The dead man\'s arm has just scratched his nose.',
    opts: [
      { say: 'Join on at the back, weeping.', p: check('intrigue', 7), good: (s) => J('You learn whose house it is, in time to warn him', inf(s, 8), dig(s, 2)), bad: (s) => J('You are asked how you knew the deceased', wound(s, 8), nerves(s, 5)) },
      { say: 'Throw a coin for his ferry. Hard.', p: luck(0.5), good: (s) => J('"Ow," says the corpse. The street sees everything', pop(s, 6), nerves(s, -6)), bad: (s) => J('He sits up, with a sword', wound(s, 10)) },
      { say: 'Shut your door, and bar it.', good: (s) => J('It is your neighbour\'s house. You hear all of it', nerves(s, 9)) },
    ],
  },
];

const PRINCIPATE: Fors[] = [
  // ————— the informers —————
  {
    id: 'fo_delator_guest', set: 'delator', p: 1.5, image: '👁', title: 'He Agrees With Everything You Say', place: 'dinner', when: spy,
    text: (s) => `${vir(s, 'delator')} is the best company in Rome. He sighs over the old days, and fills your cup. He says a thing about Caesar that could kill him, and waits.`,
    opts: [
      { say: '"I shall pretend that I did not hear it."', good: (s) => J('He laughs, and looks up at the ceiling. So do you', nerves(s, 5), later(s, 'fo_delator_roof', 0)) },
      { say: 'Say something worse.', p: luck(0.3), good: (s) => J('He was only unhappy, after all. A friend', nerves(s, -12), folk(s, 2)), bad: (s, c) => J('A quarter goes to whoever tells', pay(s, c, -500), nerves(s, 15), dig(s, -3)) },
      { say: 'Praise Caesar for an hour.', p: check('oratory', 7), good: (s) => J('He falls asleep, and you go through his sleeve', skill(s, 'intrigue'), keep(s, 'an informer\'s list')), bad: (s) => J('He writes down your tone of voice', nerves(s, 8)) },
    ],
    after: ['fo_delator_ring', 'fo_delator_slave', 'fo_delator_dream'],
  },
  {
    id: 'fo_delator_roof', set: 'delator', p: 0, image: '🌑', title: 'There Are Three Men in Your Roof', place: 'chamber', when: (s) => spy(s) && been(s, 'fo_delator_guest'),
    text: () => 'Plaster falls in your soup. There is a hole in the ceiling, and an eye in it. Senators have lain between tiles before now, to hear a man talk.',
    opts: [
      { say: 'Light a smoky fire.', good: (s) => J('One of them is a former praetor', nerves(s, -8), dig(s, 3), skill(s, 'intrigue')) },
      { say: 'Read them your will aloud.', p: check('oratory', 8), good: (s) => J('You have left them each something. They creep away', dig(s, 4), nerves(s, -5)), bad: (s) => J('You have left Caesar too little, they write', nerves(s, 9), coin(s, -200)) },
      { say: 'Talk about them.', p: check('intrigue', 8), good: (s) => J('Two of them begin to fight, up there', nerves(s, -10), skill(s, 'intrigue')), bad: (s) => J('The beam gives way. They are heavy, and you are underneath', wound(s, 9)) },
    ],
  },
  {
    id: 'fo_delator_ring', set: 'delator', p: 1.1, image: '💍', title: 'You Had Caesar on Your Finger', place: 'baths', when: spy,
    text: () => 'You wore a ring with Caesar\'s head on it into the public latrine. The man on the next seat has seen it. He is getting up, smiling.',
    opts: [
      { say: 'Let it drop. "What ring?"', p: luck(0.75), good: (s) => J('It goes to the river. So does his case', coin(s, -60), nerves(s, -3)), bad: (s) => J('He goes in after it. He is that sort of man', nerves(s, 10), dig(s, -4)) },
      { say: 'Ask what he was wearing.', p: check('intrigue', 7), good: (s) => J('A coin, in his purse. Caesar on both sides', nerves(s, -7), skill(s, 'intrigue')), bad: (s) => J('Nothing at all. He is a careful man', nerves(s, 8), coin(s, -120)) },
      { say: 'Pay him.', good: (s, c) => J('He comes back in the spring', pay(s, c, -160), nerves(s, 5)) },
    ],
  },
  {
    id: 'fo_delator_slave', set: 'delator', p: 1, image: '🤫', title: 'What They Offered Your Cook', place: 'kitchen', when: (s) => spy(s) && slaves(s),
    text: (s) => `${servus(s, 'cocus')} has been offered his freedom, and a farm, to remember something that you said. He has come to ask what you would like him to remember.`,
    opts: [
      { say: 'Free him tonight.', p: luck(0.85), good: (s) => J('He stays, and he goes on cooking', folk(s, 3), nerves(s, -6)), bad: (s) => J('Now he can be a witness', nerves(s, 11), dig(s, -2)) },
      { say: 'Tell him something about your rival.', p: check('intrigue', 8), good: (s) => J('He remembers it beautifully', skill(s, 'intrigue'), inf(s, 7), nerves(s, 5)), bad: (s) => J('He gets the names the wrong way round', dig(s, -5), nerves(s, 8)) },
      { say: 'Give him a better farm.', cost: price(250), good: (s) => J('He names the man who asked, and the day that he will come', nerves(s, -5), keep(s, 'an informer\'s name')) },
    ],
  },
  {
    id: 'fo_delator_dream', set: 'delator', p: 1, image: '🌙', title: 'Somebody Dreamed About You', place: 'morning', when: spy,
    text: () => 'A knight dreamed that you were wearing purple. He has told his wife, his barber and a man in the Guard. Two old friends crossed the street this morning.',
    opts: [
      { say: 'Dream back: him, in a crown of corn.', p: check('intrigue', 7), good: (s) => J('He moves to Spain', nerves(s, -7), skill(s, 'intrigue')), bad: (s) => J('Now there are two dreams, and one inquiry', nerves(s, 11), dig(s, -2)) },
      { say: 'Tell Caesar\'s secretary first, laughing.', p: check('oratory', 8), good: (s) => J('He laughs, too, and he writes down the knight', nerves(s, 4), inf(s, 5)), bad: (s) => J('He does not laugh', nerves(s, 13)) },
      { say: 'Burn everything purple in the house.', good: (s, c) => J('The smoke is purple, too', pay(s, c, -120), nerves(s, -3)) },
    ],
  },

  // ————— the driver —————
  {
    id: 'fo_auriga_lead', set: 'auriga', p: 1.5, image: '🌑', title: 'A Curse, Folded in Four', place: 'tomb', when: race,
    text: (s) => `Your dog has dug up a lead sheet. "Bind the horses of ${servus(s, 'auriga')}. Let him not take the seventh turn." The race is tomorrow, and he is the favourite.`,
    opts: [
      { say: 'Take it to the driver.', p: luck(0.7), good: (s) => J('He changes horses, and he wins by a neck', keep(s, 'a charioteer\'s friendship'), nerves(s, -6), later(s, 'fo_auriga_fall', 10)), bad: (s) => J('He goes white, and drives like a cursed man', nerves(s, 7), later(s, 'fo_auriga_fall', 10)) },
      { say: 'Put it back, and bet against him.', p: luck(0.55), good: (s, c) => J('The seventh turn', pay(s, c, 380), nerves(s, 9)), bad: (s, c) => J('He takes it on one wheel', pay(s, c, -200)) },
      { say: 'Scratch in the other three teams.', p: check('learning', 5), good: (s) => J('Everybody crashes. The crowd is beside itself', nerves(s, -9), dig(s, -1)), bad: (s) => J('You cut yourself on it. It goes black', wound(s, 9), nerves(s, 6)) },
    ],
    after: ['fo_auriga_groom', 'fo_auriga_seat', 'fo_auriga_boy'],
  },
  {
    id: 'fo_auriga_fall', set: 'auriga', p: 0, image: '🏆', title: 'He Wants You to Hold the Reins', place: 'circus', when: (s) => race(s) && chose(s, 'fo_auriga_lead', 0),
    text: (s) => `${servus(s, 'auriga')} is twenty-four, with a thousand wins and a bad wrist. Before the gates open, he asks you to drive the lap of honour with him if he lives.`,
    opts: [
      { say: 'Say yes.', p: luck(0.7), good: (s) => J('Two hundred thousand people, and his belt to hold', pop(s, 9), nerves(s, -14), dig(s, -2)), bad: (s) => J('You help to carry him instead', nerves(s, 15), pop(s, 3)) },
      { say: 'Buy his freedom before the race.', cost: price(700), good: (s) => J('He gets down. The crowd howls', folk(s, 4), pop(s, -5), nerves(s, -10)) },
      { say: 'Put everything you have in your purse on him.', p: luck(0.6), good: (s, c) => J('By half a head', pay(s, c, 500), nerves(s, -6)), bad: (s, c) => J('By half a head', pay(s, c, -260), nerves(s, 6)) },
    ],
  },
  {
    id: 'fo_auriga_groom', set: 'auriga', p: 1.2, image: '🐎', title: 'The Horse Is Walking Oddly', place: 'circus', when: race,
    text: () => 'Behind the stables, a groom is feeding the best horse in Rome out of a very small bag. He puts a finger to his lips. The barley is green.',
    opts: [
      { say: 'Knock the bag out of his hand.', p: check('martial', 6), good: (s) => J('The horse sneezes, and wins. A whole faction kisses you', pop(s, 8)), bad: (s) => J('He has friends, with pitchforks', wound(s, 8), pop(s, 2)) },
      { say: 'Say nothing, and find somebody to bet with.', p: luck(0.7), good: (s, c) => J('It lies down at the third turn', pay(s, c, 320), nerves(s, 5)), bad: (s, c) => J('It has never run so fast', pay(s, c, -160)) },
      { say: 'Ask what he charges.', p: check('intrigue', 7), good: (s) => J('He tells you who pays him, too', skill(s, 'intrigue'), inf(s, 4)), bad: (s) => J('He charges you', coin(s, -70)) },
    ],
  },
  {
    id: 'fo_auriga_seat', set: 'auriga', p: 1.2, image: '🎭', title: 'You Sat Down With the Wrong Colour', place: 'circus', when: race,
    text: () => 'You sat down, and stood up, and shouted. There is silence for twenty rows. They all wear the other colour. A large woman is taking off her shoe.',
    opts: [
      { say: 'Shout for theirs, louder.', p: check('oratory', 6), good: (s) => J('They pass you a sausage', nerves(s, -7), pop(s, 2)), bad: (s) => J('The shoe', wound(s, 3), nerves(s, 2)) },
      { say: 'Offer a bet to the whole row.', p: luck(0.5), good: (s, c) => J('They pay up, and they carry you out like a coffin', pay(s, c, 140), pop(s, 2)), bad: (s, c) => J('You go home in your tunic', pay(s, c, -120), pop(s, 3)) },
      { say: 'Throw your arms round her.', p: luck(0.6), good: (s) => J('She has a fish-stall. You never pay for fish again', folk(s, 2), body(s, 3)), bad: (s) => J('She has a husband', wound(s, 5)) },
    ],
  },
  {
    id: 'fo_auriga_boy', set: 'auriga', p: 1, image: '👦', title: 'He Is Under the Wheels', place: 'circus', when: race,
    text: () => 'A boy has gone over the rail after his cap. He is kneeling on the sand, and the four-horse teams are coming round. Everybody is shouting. Nobody moves.',
    opts: [
      { say: 'Go over the rail.', p: check('martial', 9), good: (s) => J('You lie on him. They go by on both sides', pop(s, 12), dig(s, 5), keep(s, 'a boy\'s cap from the Circus')), bad: (s) => J('You get him clear. A wheel gets you', wound(s, 20), pop(s, 12), dig(s, 4)) },
      { say: 'Throw your cloak at the first team.', p: luck(0.6), good: (s) => J('They swerve. Half the Circus has lost its money', pop(s, 3), nerves(s, 4)), bad: (s) => J('It opens like a wing, and comes down on the boy', nerves(s, 16)) },
    ],
  },

  // ————— the bad years —————
  {
    id: 'fo_ferrea_coin', set: 'ferrea', p: 1.5, image: '🪙', title: 'The Silver Comes Off', place: 'street', when: iron,
    text: () => 'The butcher rubs your coin on his sleeve, and Caesar comes off. Underneath he is copper. The butcher wants eggs, he says, or an old coin, or nothing doing.',
    opts: [
      { say: 'Pay him in old silver.', good: (s, c) => J('He tells you where to change the rest', pay(s, c, -40), body(s, 3), skill(s, 'stewardship')) },
      { say: 'Buy old coins, from people who do not know.', p: check('stewardship', 8), good: (s, c) => J('A jar full, under the floor', pay(s, c, 380), nerves(s, 4)), bad: (s, c) => J('They know', pay(s, c, -140)) },
      { say: 'Wash some copper yourself.', p: check('intrigue', 8), good: (s, c) => J('Nobody can tell. Caesar\'s own are no better', pay(s, c, 300), nerves(s, 7)), bad: (s) => J('A mint-man can tell', dig(s, -6), coin(s, -300)) },
    ],
    after: ['fo_ferrea_billet', 'fo_ferrea_wall', 'fo_ferrea_face', 'fo_ferrea_plague'],
  },
  {
    id: 'fo_ferrea_billet', set: 'ferrea', p: 1.3, image: '🪖', title: 'Eight Soldiers for Supper', place: 'dinner', when: iron,
    text: (s) => `Eight soldiers have been billeted on you. They are from the Danube. ${vir(s, 'danuvius')}, their corporal, has taken your bed. One of them has never seen a stair.`,
    opts: [
      { say: 'Feed them until they cannot stand.', cost: price(60), good: (s) => J('They mend your roof, and weep at the door', folk(s, 3), nerves(s, -5), later(s, 'fo_ferrea_return', 9)) },
      { say: 'Ask for your bed back.', p: check('oratory', 8), good: (s) => J('He gives it up, and he sleeps across your door', nerves(s, -4), later(s, 'fo_ferrea_return', 9)), bad: (s) => J('You sleep in the stable, with a lump', wound(s, 5), nerves(s, 5)) },
      { say: 'Send them to a richer house.', p: check('intrigue', 7), good: (s) => J('You tell them where he keeps the ham', nerves(s, -3), skill(s, 'intrigue')), bad: (s) => J('They come back with the ham, and eat it here', coin(s, -80), nerves(s, 4)) },
    ],
  },
  {
    id: 'fo_ferrea_return', set: 'ferrea', p: 0, image: '👑', title: 'Your Corporal Has Been Made Emperor', place: 'desk', when: (s) => iron(s) && been(s, 'fo_ferrea_billet') && !!s.player.inRome,
    text: (s) => `Not of everything: of one legion, for nine days. ${vir(s, 'danuvius')} has written to you, because you are the only person he knows in Rome. He asks what emperors do.`,
    opts: [
      { say: '"Run."', good: (s) => J('He does. He sends you cheese from the Sava', body(s, 3), nerves(s, -6)) },
      { say: 'Send him a list, and a purple cloak.', p: luck(0.3), good: (s, c) => J('He lasts four months. He pays you back first', pay(s, c, 900), dig(s, 5)), bad: (s) => J('He lasts nine more days. They find your list', dig(s, -6), nerves(s, 14)) },
      { say: 'Take the letter to the Palace.', good: (s) => J('They thank you. His head goes by in spring', inf(s, 8), nerves(s, 11)) },
    ],
  },
  {
    id: 'fo_ferrea_plague', set: 'ferrea', p: 1.1, image: '🤒', title: 'Nobody Has Taken Her In', place: 'street', when: span(250, 270),
    text: () => 'The sickness is in the street. They have put a woman out on the step opposite. She has been asking for water since morning, and the shutters are all closed.',
    opts: [
      { say: 'Take her the water.', p: luck(0.7), good: (s) => J('She lives. She is a seamstress, with three sisters', folk(s, 3), nerves(s, -7)), bad: (s) => J('You have it, too, for nineteen days', wound(s, 17), folk(s, 3)) },
      { say: 'Pay the Christians to fetch her.', good: (s) => J('They fetch her. They will not take the money', nerves(s, 3), folk(s, 1), skill(s, 'learning')) },
      { say: 'Close the shutter.', good: (s) => J('She stops at about midnight', nerves(s, 15)) },
    ],
  },
  {
    id: 'fo_ferrea_wall', set: 'ferrea', p: 1.4, image: '🔨', title: 'The Wall Goes Through Your Garden', place: 'garden', when: span(271, 275),
    text: () => 'Rome is to have a wall again, after five hundred years. The surveyor\'s string goes through your garden, a tomb, and somebody\'s kitchen as well.',
    opts: [
      { say: 'Move the string in the night.', p: check('intrigue', 7), good: (s) => J('There is an odd bend in it for ever', nerves(s, -9), keep(s, 'a bend in the wall of Rome')), bad: (s) => J('It now goes through your bed', coin(s, -250), nerves(s, 5)) },
      { say: 'Give them the garden, and carry bricks.', good: (s) => J('You scratch your name on one', dig(s, 4), pop(s, 5), coin(s, -80)) },
      { say: 'Sell them the bricks.', p: check('stewardship', 8), good: (s, c) => J('They need twelve miles of it', pay(s, c, 600), skill(s, 'stewardship')), bad: (s, c) => J('They pay in the new coin', pay(s, c, 60), nerves(s, 5)) },
    ],
  },
  {
    id: 'fo_ferrea_face', set: 'ferrea', p: 1.2, image: '🗿', title: 'Which Emperor Is It Today?', place: 'steps', when: iron, mark: ['market', 'Two men are changing the head on a statue.'],
    text: () => 'Two masons are changing the head on a statue, the third this year. They have a box of old ones. "He is from the East, we hear," says one.',
    opts: [
      { say: 'Buy a used one, for the door.', cost: price(30), p: luck(0.7), good: (s) => J('It keeps the birds off', nerves(s, -5), keep(s, 'the head of an emperor nobody remembers')), bad: (s) => J('He comes back into power. You are a loyal man', dig(s, 4), keep(s, 'the head of an emperor nobody remembers')) },
      { say: 'Tell them to use a screw.', p: check('learning', 6), good: (s, c) => J('They do. The City pays you for it', pay(s, c, 150), nerves(s, -4)), bad: (s) => J('It turns in the wind, and looks backwards', dig(s, -2), nerves(s, -3)) },
      { say: 'Tell them to wait until tonight.', p: luck(0.5), good: (s) => J('There is a new one by the ninth hour', dig(s, 2), nerves(s, -3)), bad: (s) => J('It is reported that you said so', nerves(s, 9)) },
    ],
  },
  {
    id: 'fo_ferrea_libellus', p: 1.4, image: '🧾', title: 'A Certificate, in Two Copies', place: 'temple', when: span(250, 250),
    text: () => 'Everybody must sacrifice, and get a paper to say so. In front of you a baker\'s wife has dropped her incense, she is shaking so much. She looks at you.',
    opts: [
      { say: 'Pick it up, and burn it for her.', p: luck(0.8), good: (s) => J('The clerk is looking at his pen. She has her paper', nerves(s, -4), meet(s, 'client', 'the baker whose wife you saved at the altar', 2, vir(s, 'pistor'))), bad: (s) => J('He looks up. "Again," he says, "and she does it"', nerves(s, 12)) },
      { say: 'Buy her a paper from the clerk.', cost: price(60), good: (s) => J('He has a drawer full of them. Bread comes every morning', body(s, 3), folk(s, 2)) },
      { say: 'Push past.', good: (s) => J('You hear them take her out by the side door', nerves(s, 11)) },
    ],
  },
  {
    id: 'fo_princeps_poet', p: 0.8, image: '🗣', title: 'He Will Read You All of It', place: 'theatre', when: span(-20, 130, hall),
    text: (s) => `${vir(s, 'vates')} has hired a hall, and locked the doors. It is an epic about Thebes. Seven of you came. He has reached Book Two of twelve.`,
    opts: [
      { say: 'Faint.', p: check('intrigue', 6), good: (s) => J('Six friends carry you out. All six stay with you', folk(s, 3), nerves(s, -6)), bad: (s) => J('He reads on, to revive you', nerves(s, 9)) },
      { say: 'Listen to all of it.', p: luck(0.4), good: (s) => J('Book Nine is a masterpiece. You are the only one who knows', skill(s, 'learning'), meet(s, 'poet', 'the poet whose twelve books you sat through', 2, vir(s, 'vates'))), bad: (s) => J('It is not a masterpiece. He dedicates it to you', nerves(s, 11), dig(s, -1), keep(s, 'an epic on Thebes, dedicated to you')) },
      { say: 'The window.', p: luck(0.7), good: (s) => J('Two consulars are out there already, brushing their knees', inf(s, 4), nerves(s, -7)), bad: (s) => J('It is higher than it looks', wound(s, 8)) },
    ],
  },
  {
    id: 'fo_princeps_ash', p: 0.6, image: '🏺', title: 'He Digs Tunnels Into the Hill', place: 'harbour', when: span(81, 110),
    text: (s) => `${vir(s, 'fossor')} has a rope and a map of a town that is not there any more. His strongbox is sixty feet under the ash. He needs money for props.`,
    opts: [
      { say: 'Pay for the props.', cost: price(200), p: luck(0.55), good: (s, c) => J('The box, and a loaf in the oven, still whole', pay(s, c, 800), keep(s, 'a loaf of bread out of the ash')), bad: (s) => J('He finds the house, and his wife. He does not dig any more', nerves(s, 12)) },
      { say: 'Go down with him.', p: check('martial', 8), good: (s) => J('A dining room, blue and gold, still laid', skill(s, 'learning'), nerves(s, -6), coin(s, 150)), bad: (s) => J('The props were cheap', wound(s, 15)) },
      { say: 'Buy the map from him.', cost: price(50), good: (s, c) => J('You sell it to three others', pay(s, c, 170), nerves(s, 3)) },
    ],
  },
];

export const EMPIRE: Fors[] = [
  // ————— the Christian city —————
  {
    id: 'fo_crux_relic', set: 'crux', p: 1.4, image: '☧', title: 'The Third Finger This Year', place: 'street', when: cross,
    text: () => 'A man in a hood has a holy martyr\'s finger, in a glass bottle. It is only his third this year, he says. This one has cured a mule.',
    opts: [
      { say: 'Buy it.', cost: price(70), p: luck(0.5), good: (s) => J('The whole street comes. A lame boy runs', pop(s, 8), pietas(s, 4), keep(s, 'a finger in a bottle'), later(s, 'fo_crux_bishop', 4)), bad: (s) => J('It has a chicken\'s nail', nerves(s, -3), keep(s, 'a finger in a bottle'), later(s, 'fo_crux_bishop', 4)) },
      { say: 'Ask for the other seven.', p: check('oratory', 7), good: (s) => J('He goes red, and tells you who digs them up', skill(s, 'intrigue'), coin(s, 60)), bad: (s) => J('He has them. He has eleven', nerves(s, 5)) },
      { say: 'Call the deacon.', good: (s) => J('The deacon buys it', nerves(s, 3), inf(s, 3)) },
    ],
    after: ['fo_crux_floor', 'fo_crux_monk', 'fo_crux_court', 'fo_crux_stones'],
  },
  {
    id: 'fo_crux_bishop', set: 'crux', p: 0, image: '⚖', title: 'The Bishop Has Heard of Your Finger', place: 'basilica', when: (s) => cross(s) && chose(s, 'fo_crux_relic', 0) && atHome(s),
    text: () => 'The bishop has the rest of the saint, he says, and she had all ten fingers. He asks you, kindly, before forty people, where yours is from.',
    opts: [
      { say: 'Give it to him.', p: check('oratory', 7), good: (s) => J('"Then she has eleven," he says. Everybody kneels', inf(s, 9), pietas(s, 6)), bad: (s) => J('He holds it to the light for a long time', dig(s, -3), inf(s, 2)) },
      { say: 'Confess what you paid.', good: (s) => J('He laughs. He has bought four himself', nerves(s, -9), inf(s, 5)) },
      { say: 'Keep it. It has cured a mule.', p: luck(0.6), good: (s) => J('People walk from Ostia to see it', pop(s, 6), coin(s, 140), inf(s, -3)), bad: (s) => J('It is stolen on Sunday, by a deacon', nerves(s, 5), inf(s, -3)) },
    ],
  },
  {
    id: 'fo_crux_floor', set: 'crux', p: 1.2, image: '🗿', title: 'Venus Is Under the Floor', place: 'kitchen', when: span(341, 476),
    text: () => 'A tile was loose in the storeroom. Somebody has buried a Venus under it, in clean sand, with a blanket over her. There is paint on her mouth.',
    opts: [
      { say: 'Put the blanket back.', p: luck(0.8), good: (s) => J('You find that you go and look at the tile', nerves(s, -5), keep(s, 'a Venus under the storeroom floor')), bad: (s) => J('Your steward has told his priest. They come with hammers', nerves(s, 10), pop(s, -4)) },
      { say: 'Sell her to a man with a villa.', p: check('intrigue', 7), good: (s, c) => J('She goes out at night, in a cart of cabbages', pay(s, c, 700), nerves(s, 3)), bad: (s) => J('An arm sticks out of the cabbages', dig(s, -4), coin(s, -150)) },
      { say: 'Give her to the City, as art.', p: check('oratory', 8), good: (s) => J('She stands in the baths. Even the deacon goes in', dig(s, 4), pop(s, 4)), bad: (s) => J('They put a dress on her', nerves(s, -4), dig(s, -1)) },
    ],
  },
  {
    id: 'fo_crux_monk', set: 'crux', p: 1.2, image: '🚪', title: 'He Gave It All Away', place: 'doorstep', when: span(345, 476),
    text: (s) => `The filthy man on your step was ${vir(s, 'monachus')}, who owned half of Apulia. He gave it all to the poor. He asks for bread, and your left shoe.`,
    opts: [
      { say: 'Give him both.', good: (s) => J('He has one from each house', pietas(s, 5), nerves(s, -4), body(s, -1)) },
      { say: 'Ask him who has Apulia now.', p: check('stewardship', 7), good: (s, c) => J('His steward, for very little. You buy a corner of it', pay(s, c, 450), skill(s, 'stewardship')), bad: (s) => J('He looks at you, and prays for you, aloud', nerves(s, 7)) },
      { say: 'Ask him in, and argue.', p: check('learning', 8), good: (s) => J('It is morning. He has eaten nothing, and neither have you', skill(s, 'learning'), nerves(s, -6)), bad: (s) => J('By morning you have given him the other shoe', nerves(s, 5), coin(s, -100), pietas(s, 4)) },
    ],
  },
  {
    id: 'fo_crux_court', set: 'crux', p: 1.2, image: '⚖', title: 'He Has Taken It to the Bishop', place: 'basilica', when: cross,
    text: (s) => `Your neighbour ${vir(s, 'litis')} says that your fig tree is his. He has gone to the bishop, who judges for nothing, in one morning, and with no appeal.`,
    opts: [
      { say: 'Go, and bring figs.', p: luck(0.6), good: (s) => J('You are both to eat from it, daily, together', nerves(s, -5), folk(s, 2)), bad: (s) => J('He has read your deed. He can read', coin(s, -120), nerves(s, 4)) },
      { say: 'Argue it out of Scripture.', p: check('learning', 9), good: (s) => J('The bishop puts down his pen to listen', inf(s, 6), skill(s, 'learning')), bad: (s) => J('You quote the one about the withered fig', nerves(s, 6), dig(s, -1)) },
      { say: 'Cut it down in the night.', good: (s) => J('A stump, and two men who do not speak', nerves(s, 8), coin(s, 20)) },
    ],
  },
  {
    id: 'fo_crux_stones', set: 'crux', p: 1.1, image: '🏛', title: 'Marble, by the Cartload', place: 'temple', when: span(365, 476),
    text: () => 'A contractor is taking Saturn\'s back wall apart, for a bath-house. It is very good marble. There is a stone foot sticking out of his lime-kiln.',
    opts: [
      { say: 'Buy a cartload.', cost: price(120), p: luck(0.7), good: (s, c) => J('One block has a consul\'s name on the back: yours', pay(s, c, 260), keep(s, 'a stone with your family\'s name on it'), dig(s, 2)), bad: (s) => J('A new law. You have to bring it back', coin(s, -60), nerves(s, 5)) },
      { say: 'Stop him.', p: check('oratory', 9), good: (s) => J('He puts the wall back, crooked. They call it yours', dig(s, 6), pop(s, 2)), bad: (s) => J('He has a permit, and you are full of lime', dig(s, -1), nerves(s, 5)) },
      { say: 'Pull out the foot.', p: luck(0.6), good: (s) => J('It is the best foot you have ever seen', keep(s, 'a marble foot'), nerves(s, -5)), bad: (s) => J('It is hot', wound(s, 5), keep(s, 'a marble foot')) },
    ],
  },

  // ————— the general next door —————
  {
    id: 'fo_barbarus_wall', set: 'barbarus', p: 1.4, image: '🐺', title: 'Your New Neighbour Is a Goth', place: 'doorstep', when: span(376, 476),
    text: () => 'General Fravitta has bought the house next door. He wears trousers. He has eleven sons, with moustaches, and has sent you half an ox with the hair on.',
    opts: [
      { say: 'Eat it with them.', p: luck(0.8), good: (s) => J('You sing something at the end that you do not understand', nerves(s, -8), folk(s, 2), later(s, 'fo_barbarus_night', 14)), bad: (s) => J('You are carried home by the moustaches', body(s, -5), nerves(s, -7), later(s, 'fo_barbarus_night', 14)) },
      { say: 'Send back a toga.', p: check('intrigue', 6), good: (s) => J('He wears it to the Senate, over the trousers', inf(s, 5), later(s, 'fo_barbarus_night', 14)), bad: (s) => J('He makes it into a tent for the horses', dig(s, -2)) },
      { say: 'Build the wall higher.', cost: price(80), good: (s) => J('The sons sit on it', nerves(s, 5)) },
    ],
    after: ['fo_barbarus_word', 'fo_barbarus_duel', 'fo_barbarus_mother'],
  },
  {
    id: 'fo_barbarus_night', set: 'barbarus', p: 0, great: true, image: '🔥', title: 'They Have Come for Him', place: 'garden', when: (s) => span(377, 476)(s) && been(s, 'fo_barbarus_wall'),
    text: () => 'There is a mob in the street, with torches, shouting "Goths out!" Fravitta\'s youngest son has come over the wall into your garden, with a sword. He is nine.',
    opts: [
      { say: 'Hide them all.', p: check('intrigue', 8), good: (s) => J('Twelve Goths in your wine cellar, very quiet', folk(s, 6), nerves(s, 4), keep(s, 'a Gothic sword, from a boy of nine')), bad: (s) => J('They burn your gate. They do not get in', wound(s, 10), coin(s, -200), keep(s, 'a Gothic sword, from a boy of nine')) },
      { say: 'Go out to the mob, in your toga.', p: check('oratory', 10), good: (s) => J('You know a good many of them by name', dig(s, 8), pop(s, 4)), bad: (s) => J('They know you, too', wound(s, 14), dig(s, 5), pop(s, -4)) },
      { say: 'Hand him back over the wall.', good: (s) => J('He looks at you as he goes', nerves(s, 25), pop(s, 3)) },
    ],
  },
  {
    id: 'fo_barbarus_word', set: 'barbarus', p: 1.2, image: '🗣', title: 'How Do You Say "Thank You"?', place: 'garden', when: span(376, 476),
    text: () => 'A young Gothic officer is standing at your gate, sweating, with one flower. He wishes to learn some correct Latin by this evening. It is for somebody\'s mother.',
    opts: [
      { say: 'Teach him three good sentences.', p: check('oratory', 6), good: (s) => J('The mother is charmed. You are asked to the wedding', skill(s, 'oratory'), meet(s, 'centurion', 'the Gothic officer whom you taught to propose', 2, 'Gaina')), bad: (s) => J('He says them in the wrong order. She faints', nerves(s, -4), folk(s, 1)) },
      { say: 'Teach him three bad ones.', p: luck(0.5), good: (s) => J('She has not laughed so much since her husband died', nerves(s, -8), folk(s, 1)), bad: (s) => J('He looks them up. He comes back with his brothers', wound(s, 7)) },
      { say: 'Write it down for him to hold.', good: (s) => J('He holds it upside down. She turns it for him', nerves(s, -5), folk(s, 1)) },
    ],
  },
  {
    id: 'fo_barbarus_duel', set: 'barbarus', p: 1, image: '🏆', title: 'They Settle It by Wrestling', place: 'yard', when: span(376, 476, (s) => atHome(s) && been(s, 'fo_barbarus_wall') && yrs(s) < 60),
    text: () => 'The drain under both your houses has burst. In Fravitta\'s country men do not go to court. Their champions wrestle. He has eleven sons, and is looking at you.',
    opts: [
      { say: 'Take off your tunic.', p: check('martial', 11), good: (s) => J('They carry you round the drain on a shield', nerves(s, -12), dig(s, 2), pop(s, 3)), bad: (s) => J('You land in the matter under dispute', wound(s, 7), nerves(s, -3)) },
      { say: 'Name your cook as your champion.', p: luck(0.5), good: (s) => J('She has thrown bigger men than that', nerves(s, -10), folk(s, 1)), bad: (s) => J('He marries her. You lose the cook and the drain', body(s, -4), coin(s, -60)) },
      { say: 'Pay for half the drain.', cost: price(60), good: (s) => J('He is disappointed. He digs it himself', nerves(s, 2), folk(s, 1)) },
    ],
  },
  {
    id: 'fo_barbarus_mother', set: 'barbarus', p: 1, image: '🌿', title: 'His Mother Has a Remedy', place: 'sickroom', when: span(376, 476, (s) => atHome(s) && been(s, 'fo_barbarus_wall') && me(s).health < 75),
    text: () => 'You have been in bed for three days. Fravitta\'s old mother has walked in, with a pot, a goose and no Latin at all. She is pulling off your blanket.',
    opts: [
      { say: 'Lie still.', p: luck(0.7), good: (s) => J('Goose fat, onions and a slap. You are up by evening', body(s, 11), nerves(s, -5)), bad: (s) => J('It has gone to the lungs. She cries over you', body(s, -6), nerves(s, 4)) },
      { say: 'Call your own doctor.', cost: price(40), good: (s) => J('He smells the pot, and writes down everything in it', body(s, 6), skill(s, 'learning')) },
      { say: 'Save the goose.', good: (s) => J('It lives in the garden, and bites the sons', nerves(s, -8), keep(s, 'a Gothic goose')) },
    ],
  },
  {
    id: 'fo_crux_altar', p: 0.8, image: '🕊', title: 'Two Fires on One Hearth', place: 'kitchen', when: span(318, 391, (s) => atHome(s) && (pagan(s) || isChristian(s)) && slaves(s)),
    text: (s) => `Your steward ${servus(s, 'dispensator')} will not light the lamp before the household gods. Your cook will not cook until it is lit. It is the third hour, and nobody has eaten.`,
    opts: [
      { say: 'Light it yourself.', good: (s) => J('He looks at the wall. She cooks', body(s, 1), nerves(s, -3), isChristian(s) ? pietas(s, -2) : pietas(s, 3)) },
      { say: 'Set them to argue it out over a meal.', p: check('oratory', 7), good: (s) => J('They are still at it, happily, in the evening', nerves(s, -8), skill(s, 'learning')), bad: (s) => J('A pan, and then a psalm', nerves(s, 7), coin(s, -30)) },
      { say: 'Cook.', p: luck(0.45), good: (s) => J('They are both ashamed, and then hungry', nerves(s, -9), folk(s, 1)), bad: (s) => J('They agree about one thing at last', body(s, -4), nerves(s, -5)) },
    ],
  },
  {
    id: 'fo_crux_book', p: 0.8, image: '📚', title: 'He Is Burning a Library', place: 'library', when: span(364, 400),
    text: (s) => `Your neighbour ${vir(s, 'magus')} is burning his books. There is an inquiry about magic, and he can no longer remember which ones are safe. Livy is going in now.`,
    opts: [
      { say: 'Pull out what you can.', p: luck(0.7), good: (s) => J('Eleven rolls, a little brown. One exists nowhere else', skill(s, 'learning'), keep(s, 'a singed roll nobody else has')), bad: (s) => J('One of them is about magic', nerves(s, 12), dig(s, -3)) },
      { say: 'Sit down, and sort them with him.', p: check('learning', 7), good: (s) => J('Three to burn, out of nine hundred. He kisses your hands', skill(s, 'learning'), meet(s, 'poet', 'the neighbour whose library you saved', 2, vir(s, 'magus'))), bad: (s) => J('The inquiry comes in, and finds you both reading', nerves(s, 11), coin(s, -200)) },
      { say: 'Offer to buy the cases.', cost: price(40), good: (s, c) => J('Citron wood. He gives them away', pay(s, c, 180), nerves(s, 3)) },
    ],
  },
];

// An age that is over must not be drawn for a man of another: each draws its own (engine/fortuna.ts drawSets).
const of = (l: Fors[], ...sets: string[]): Fors[] => l.filter((f) => sets.includes(f.set ?? ''));
export const HANNIBAL = REPUBLIC.filter((f) => !['divisor', 'operae'].includes(f.set ?? '')), LATE_REPUBLIC = of(REPUBLIC, 'divisor', 'operae');
export const CAESARS = PRINCIPATE.filter((f) => f.set !== 'ferrea'), CRISIS = of(PRINCIPATE, 'ferrea');
