// In the middle of it (R587): great days as they came to a man who was there and had no part in them. A prisoner in
// Hannibal's camp on the day of Cannae, a prisoner in Numantia behind Scipio's wall, at Osca on the night of the dinner, in
// Jerusalem on the last morning, on the wrong end of the rope at the Danube ferry; and a student or a visitor at Athens when
// Mithridates' philosopher came home, at Athens when the Heruli came, at Alexandria when Caracalla had been laughed at. Who is
// there is engine/adest.ts. The sources are in data/sources.ts; the men without a name in the histories are the game's.
import type { GameState } from './types';
import { chain, day, scene, thereAs, type Choice } from './hingeDays';
import { CAPT, comeHome, type CaptEnd } from './captivitas';
import { absMonth } from './courts';
import { fastiOnRails } from './fasti';
import { heard } from './comitatus';
import { sgn } from './util';

/** He is free, and home, by what he did. */
const free = (how: CaptEnd): NonNullable<Choice['also']> => ({
  hint: () => `you are free, and go home (${how === 'escape' ? `Dignitas ${sgn(CAPT.escapeDig)}, Popularity ${sgn(CAPT.escapePop)}, ` : ''}Stress ${sgn(CAPT.homeStress)})`,
  act: (s) => comeHome(s, how),
});
/** A prisoner of this war's enemy, taken before the month `before` and not sold away. */
const heldBy = (hw: string) => (s: GameState): boolean => s.sflags.capt === hw && s.sflags.captId === s.playerId && s.flags.captSold === undefined && !!s.people[s.playerId]?.alive && s.princepsId !== s.playerId;
const takenBefore = (s: GameState, n: number): boolean => (s.flags.captFrom ?? n) < n;

// ————— Hannibal's camp, 2 August 216 BC —————
chain('in_cannae', 'In Hannibal\'s Camp', 'hg_med_cannae');
scene({
  id: 'hg_med_cannae', key: 'in_cannae', n: [1, 1], image: '⛺', title: 'The Wrong Side of the Bank', who: heldBy('hannibal'),
  text: 'August, by the river Aufidus. They went out at sunrise, everyone who could stand, and left you in the camp with the mules, the sick and a guard. The wind is from the south, and full of dust. You can hear it, two miles off. It does not sound like men. It sounds like carts being unloaded.\n\nIn the third hour there is shouting at the bank, and it is in Latin. A consul has sent ten thousand men to take the camp while its owner is busy, and they are very nearly doing it. Every guard is up on the bank. There is one old Libyan to look after forty of you, and he is watching the ditch. You are tied to a wagon with a rope that you have been working at since the spring.',
  choices: [
    { label: 'Go over the bank while they are all looking at the gate.', check: { stat: 'martial', dc: 11, say: 'You get as far as the top. The old Libyan does not shout. He puts the butt of his spear on your foot and leans on it, and you both watch the rest from there', gain: { health: -8, stress: 6 } },
      say: 'You go down the far side on your back, and stand up in front of a Roman who has his sword out, and tell him your father\'s name, very fast. By evening the attack has failed and Hannibal is home with his army, and two thousand of the ten are dead in the ditch. You are eleven miles away by then, in somebody\'s vineyard, eating it', also: free('escape'), record: 'went over the bank of Hannibal\'s camp on the day of Cannae.' },
    { label: 'Call out to them where the bank is low.', risk: { p: 0.35, what: 'a guard hears you first', say: 'It is a stone, and it is well thrown. Somebody ties your mouth with your own belt', gain: { health: -5, stress: 4 } }, say: 'A helmet comes up, and a face under it, quite young. "How many?" it says. You tell it. It goes down again to tell somebody else. Then horns blow from the wrong direction, and it does not come back', gain: { dig: 3, stress: 5 } },
    { label: 'Sit under the wagon, and listen to which way it goes.', say: 'About the tenth hour the sound changes, and you know. They come in after dark, not singing, too tired to be glad. A boy goes from man to man with a corn measure. What they are putting into it is rings', gain: { stress: 8, up: 'learning' } },
  ],
});
day({ id: 'med_cannae', at: [-216, 7], ready: (s) => s.sflags.hwc_hannibal_cannae === 'lost', scenes: (s) => (heldBy('hannibal')(s) && takenBefore(s, absMonth(s)) ? ['hg_med_cannae'] : []), tells: /Cannae/ });

// ————— inside Numantia, 133 BC —————
chain('in_numantia', 'Behind Scipio\'s Wall', 'hg_med_numantia');
scene({
  id: 'hg_med_numantia', key: 'in_numantia', n: [1, 1], image: '🧱', title: 'Six Miles of Wall', who: heldBy('numantia'),
  text: 'There is a wall round the town now. It is ours: Scipio built it, six miles of it, ten feet high, with a tower at every hundred feet. From the roof where they keep you, you can see the men on it eating their breakfast.\n\nIn here they have finished the corn, and the cattle, and the horses. Now they boil hides. Your share comes up the ladder on the arm of a woman of seventy, and it is the same size as hers. She has the end of your chain round her waist, since her son is on the wall. This morning a man called Avarus went out with five others under a green branch, to ask Scipio what he wanted. They came back and told the people: everything. The people thought that they must have made some bargain for themselves, and have killed all six. She tells you this as if it had happened in another town.\n\n"You know him," she says. "Is it true?"',
  choices: [
    { label: 'Tell her that it is true.', say: 'She thinks about it. "Then there was no need to do that to Avarus," she says. She goes down the ladder. In the evening the hide comes up as before, and it is still the same size', gain: { stress: 5, dig: 2, up: 'intrigue' } },
    { label: 'Give her back your share.', say: 'She does not thank you. She cuts it in two with great care, holding it up to the light, and eats her half facing the other way. The next day the chain is not locked. Neither of you speaks of it. There is nowhere to go', gain: { health: -5, stress: -4, pop: 1 }, record: 'was a prisoner in Numantia through the hunger.' },
    { label: 'Go down over the roofs tonight, and across to our ditch.', die: { p: 0.06, how: 'shot by a Roman sentry under the wall of Numantia, with his hands up' }, check: { stat: 'intrigue', dc: 11, say: 'There are stakes in the marsh, and dogs. You lie in it until the moon is up, and then you go back, because it is warmer. She has left the ladder down for you', gain: { health: -10, stress: 6 } },
      say: 'You sit in our ditch and sing. It is the only thing you can think of that no Numantine would do: the one about the baker\'s wife, all nine verses. At the sixth somebody on the wall joins in. Scipio has you given bread and water, and then asks you, for an hour, about the hides', also: free('escape'), record: 'came out of Numantia by night, over Scipio\'s wall.' },
  ],
});
day({ id: 'med_numantia', at: [-133, 1], late: 8, ready: (s) => s.sflags.hwc_numantia_wall === 'won' && s.sflags.hwc_numantia_fall === undefined, scenes: (s) => (heldBy('numantia')(s) ? ['hg_med_numantia'] : []) });

// ————— Osca, 73 or 72 BC —————
chain('in_osca', 'A Prisoner at Osca', 'hg_med_osca');
scene({
  id: 'hg_med_osca', key: 'in_osca', n: [1, 1], image: '🍷', title: 'Lent for the Evening', who: heldBy('sertorius'),
  text: 'Perperna is giving a dinner at Osca. A letter has come about a victory, and he has pressed Sertorius to come and be glad about it. You can carve, and carry a dish without rattling it, and so you have been lent to the kitchen for the evening with the chain left off.\n\nIt used to be the best-behaved table in Spain. Nobody would tell a dirty story in front of him. Tonight they are all telling them, and pretending to be drunk, and he has turned over on his couch with his back to them so as not to hear. You are in the doorway with a kid in parsley. Perperna lifts his cup, and looks at the man on the next couch, and opens his fingers.\n\nYou have seen the letter. The clerk who wrote it was shown to you yesterday. There was no victory.',
  choices: [
    { label: 'Shout to him.', check: { stat: 'oratory', dc: 9, say: 'It is drowned by the cup. When it is over somebody asks who let a Roman in here with a knife, and it takes you a long time to explain about the kid', gain: { stress: 6, health: -4 } }, say: 'He hears. He tries to get up. By then Antonius has struck him, and is sitting on his chest with both his hands held down. He looks round for who it was that shouted. He had one eye, and it found you', gain: { dig: 3, stress: 7 }, record: 'was in the room at Osca when Sertorius was murdered.' },
    { label: 'Drop the dish, and put out the lamp as you go down.', say: 'It gives him about as long as it takes to say it. There are eight of them, and they know where he is. But two of his Spaniards get out by the kitchen in the dark, over your legs, and one says something as he goes that you take for thanks', gain: { stress: 5, clients: 1, up: 'intrigue' } },
    { label: 'Stand still, and hold the dish straight.', say: 'You go on holding it. Afterwards Perperna sees you there and says that they will have it now. Nobody eats. The next week they open Sertorius\' will, and Perperna is in it, near the top', gain: { stress: 9 } },
  ],
});
day({ id: 'med_osca', at: [-73, 0], late: 24, ready: (s) => s.sflags.hwc_sertorius_perperna === 'won', scenes: (s) => (heldBy('sertorius')(s) ? ['hg_med_osca'] : []), before: () => 'capt_home', tells: /Osca|Sertorius|Perperna/ });

// ————— Jerusalem, September AD 70 —————
chain('in_jerusalem', 'A Prisoner in Jerusalem', 'hg_med_jerusalem');
scene({
  id: 'hg_med_jerusalem', key: 'in_jerusalem', n: [1, 1], image: '🔥', title: 'Something to Tell Simon', who: heldBy('jewish'),
  text: 'September. The Temple has been ash for a month. They hold the upper city still, and hold you in it, at the bottom of a dry cistern with a trooper who was taken last week. Nobody has eaten today, on either side of the grating. A mother and two children were here in the summer. They used to look down at you, and once they let down a fig.\n\nThis morning they have the ladder down. The rams are at the wall of Herod\'s palace, and Simon\'s officers mean to cut a Roman\'s throat up on the top of it, where Titus can see. They take the trooper first. A captain called Ardalas is tying your eyes. He has done it before, and he is in a hurry, and it is not a good knot.',
  choices: [
    { label: 'Say that you have something to tell Simon that will save the city.', die: { p: 0.12, how: 'killed on the wall of Jerusalem in the sight of the Roman army' }, check: { stat: 'martial', dc: 10, say: 'You run when he draws, and something takes you across the shoulder, and you go off the wall like a sack. It is our side of the wall. You find that out by the swearing', gain: { health: -14, stress: 6 }, note: 'free all the same' }, then: (s) => { if (s.sflags.capt === 'jewish' && !s.gameOver) comeHome(s, 'escape'); return undefined; },
      say: 'They take you to the edge while they send to ask him. You have nothing at all to tell Simon. When Ardalas draws his sword, you go: down the slope of the breach on your heels and into the front rank. Titus looks at you for some time. No soldier of his ought to have been taken alive, he says, and he does not have you put to death for it', also: free('escape'), record: 'jumped from the wall of Jerusalem in the last days of the siege.' },
    { label: 'Pull the ladder down on to your side.', risk: { p: 0.3, what: 'they come down for it', say: 'There are four of them, and they are so weak that it takes all four. Then the trumpets go, much too near, and they look at each other, and leave you lying there', gain: { health: -12, stress: 6 } }, say: 'They shout down for a while. Then they look at the wall, and you hear them running. You sit in the dark with the ladder across your knees for two nights and a day. The first face at the grating has a Fifteenth Legion helmet on it, and wants to know what you are worth', also: free('dated') },
    { label: 'Ask Ardalas what became of the woman and the two children.', say: 'His hands stop. After a time he says that there were three. He goes up the ladder, and does not send anyone else down it. When our men come through the streets with torches there is no one in that house to tell them where you are, and you have to shout', gain: { up: 'learning' }, also: free('dated') },
  ],
});
// (a prisoner in Jerusalem used to sit in it, after it had fallen, until Masada fell too: whatever he does, this month ends it)
day({ id: 'med_jerusalem', at: [70, 8], late: 6, ready: (s) => s.sflags.hwc_jewish_jerusalem === 'won', scenes: (s) => (heldBy('jewish')(s) ? ['hg_med_jerusalem'] : []), tells: /Jerusalem/ });

// ————— the ferry on the Danube, July AD 251 —————
chain('in_vado', 'On the Rope', 'hg_med_ferry');
scene({
  id: 'hg_med_ferry', key: 'in_vado', n: [1, 1], image: '⛵', title: 'The Other End of the Rope', who: heldBy('goths'),
  text: 'July, on the river. You were taken at the marsh, with some hundreds of others who had stuck in it, and for a month you have walked north on a rope behind the cart with the gold of Philippopolis. There are nineteen of you on it. The man in front is a baker. You know the back of his neck better than your brother\'s face.\n\nGallus is emperor, and has made his peace, and the peace is that you go across. At the ferry there are Roman soldiers, in clean belts, with their backs to you, to see that nobody cuts anything. An officer is walking up and down with a tablet. He is about your age. He is looking at the water, and at the raft, and at the sky.',
  choices: [
    { label: 'Call out your name to him, and your father\'s.', say: 'He stops. He asks you how it is spelled, and writes it down. After that they all call out to him, the whole length of the bank. It is the last Latin you hear for some time, but your house has a letter by the autumn, and the Goth has been told what a fair price is', gain: { stress: -3, dig: 1 }, also: { hint: (s) => `your ransom comes down by a third (now ${Math.round(s.flags.captPrice ?? 0).toLocaleString('en-US')} denarii)`, act: (s) => { s.flags.captPrice = Math.round((s.flags.captPrice ?? 0) * 2 / 3 / 10) * 10; return ''; } } },
    { label: 'Go in between the raft and the bank.', die: { p: 0.1, how: 'drowned in the Danube on the rope of the Goths' }, check: { stat: 'martial', dc: 13, say: 'The baker goes in with you, since he is tied to you. They haul you out together. He never says a word about it, then or afterwards', gain: { health: -8, stress: 5 } },
      say: 'The rope has been wet and dry for a month, and it goes. You come up under the willows, among the clean belts. A soldier looks at you, and looks at the raft, and moves over a little so that he is standing in front of you', also: free('escape'), record: 'slipped the Goths\' rope at the ferry on the Danube.' },
    { label: 'Help the baker on to the raft.', say: 'He cannot swim, and has been thinking of nothing else since the hills. You tell him that you grew up on boats. You have never been on one. Halfway over he asks you what the ropes are called, and you give them names', gain: { stress: -2, pop: 1 } },
  ],
});
day({ id: 'med_ferry', at: [251, 6], late: 2, ready: (s) => s.sflags.hwc_goths_abritus === 'lost' && s.flags.hg_dec_news !== undefined, scenes: (s) => (heldBy('goths')(s) && !takenBefore(s, 251 * 12 + 4) ? ['hg_med_ferry'] : []) });

// ————— Athens, the spring of 88 BC —————
const visits = (at: string) => thereAs({ at }, 'guest', 'student');
const studies = thereAs({ at: 'Athens' }, 'student');
/** His season ends with the month; a student's course is closed by the city itself (engine/education.ts cityShut). */
const leaves = (s: GameState): string => { if (s.sflags.seasonAt === 'athens') s.flags.seasonMonths = 0; return ''; };
chain('in_athens', 'Athens and the King', 'hg_med_athens');
scene({
  id: 'hg_med_athens', key: 'in_athens', n: [1, 1], image: '👑', title: 'A Couch with Silver Feet', who: visits('Athens'),
  text: (s) => `Last year Athenion taught philosophy, and owned one cloak. The city sent him to King Mithridates as its envoy, and now he has come home, on a couch with silver feet, under a purple cover, with the King's face on his finger. All Athens went out to walk beside it. ${studies(s) ? 'Your own lecture was put off so that the lecturer could go.' : 'The man who lets you your room shut the house to go, and you had to follow him to get at the key.'}\n\nHe got up on the platform in front of the portico and was silent for a time, looking about him, like a man who sees that they need him. Then he told them. The Romans in Asia are lying on their faces before the altars. The rest have put on Greek cloaks and remembered what country their grandfathers came from.\n\nToday there are guards at the gates, and nobody leaves. Philo, who is seventy and has Plato's school, sends his boy to ask whether you own a rope.`,
  choices: [
    { label: 'Go over the wall with Philo tonight.', risk: { p: 0.2, what: 'Athenion\'s horsemen catch you on the road', say: 'They are quite polite. They take the mule, and the money, and your boots, and tell Philo that they enjoyed his lectures. You walk to Megara', gain: { money: -400, health: -5, stress: 5 } }, say: 'He comes down the rope with his eyes shut, reciting. By the winter he is lecturing at Rome, in Greek, to a room that is always full, and there is a boy of eighteen from Arpinum in the front who never misses one. You are let in without paying', gain: { up: 'learning', inf: 2, stress: 3 }, also: { hint: 'you go home', act: leaves }, record: 'left Athens over the wall, with Philo of the Academy.' },
    { label: 'Buy a Greek cloak, and stay as long as you can.', risk: { p: 0.35, what: 'somebody tells the guards what you are', say: 'It is the man who let you the room. You settle with the guards, and then with him, and then with the man who brought them', gain: { money: -800, stress: 7 } }, say: 'You are a man of Tarentum, it seems, and always were. You hear the last lectures that anyone gives. The books of Aristotle are in a house by the gate, with worms in them, and for a drachma the porter lets you hold one', gain: { money: -40, up: 'learning', stress: 5 } },
    { label: 'Stand in the crowd, and learn how he does it.', say: 'He never says that they will win. He says what will be done with the winnings. In a month there are lists, and in two there is no oil. You leave on the last ship that takes Romans, and keep his pauses', gain: { up: 'oratory', stress: 4 }, also: { hint: 'you go home', act: leaves } },
  ],
});
day({ id: 'med_athens', at: [-88, 4], ready: (s) => fastiOnRails(s) && s.sflags.hw_mithridates !== 'missed', scenes: (s) => (visits('Athens')(s) ? ['hg_med_athens'] : []) });

// ————— Alexandria, the winter of AD 215 —————
chain('in_alexandria', 'Caracalla at Alexandria', 'hg_med_alexandria');
scene({
  id: 'hg_med_alexandria', key: 'in_alexandria', n: [1, 1], image: '🗡', title: 'What They Had Said About Him', who: visits('Alexandria'),
  text: 'They met him with torches and flutes, and roses on the road. For some years they had also been making jokes. They are the wittiest people in the world, as they tell you, and it is hard for them to leave alone a man who is short, and has killed his brother, and thinks that he is Alexander.\n\nYesterday he asked for the young men of the city. He was going to choose a phalanx, he said, in honour of the founder. They went out to the plain by thousands, washed, with their mothers walking behind. He went down the ranks and said something pleasant to nearly everyone. Then he walked off, and the soldiers who had been standing round them came in.\n\nThis morning it is the streets, and after the streets the houses. Five students lodged on your floor. One is back. He is in your room, behind the chest, and he has had his hair cut for the army.',
  choices: [
    { label: 'Stand in the street door, and talk Latin at them.', check: { stat: 'oratory', dc: 10, say: 'They are Germans, and have no more Latin than the wall has. They push past. They do not find the chest, for they stop at the wine', gain: { health: -5, stress: 8, money: -100 } }, say: 'You ask for the centurion\'s name, and his legion, and write them down, and ask him to spell it. It is a street of forty houses. They go round by the next one', gain: { dig: 3, stress: 6, clients: 2 }, record: 'stood in the door of a lodging-house at Alexandria while Caracalla\'s soldiers were in the street.' },
    { label: 'Take him down to the harbour as your slave.', risk: { p: 0.3, what: 'the picket at the harbour wants to see his hands', say: 'They are a scholar\'s hands, with ink on them. You have a purse, and they are nearly at the end of their watch', gain: { money: -500, stress: 9 } }, say: 'He carries your box. He has never carried anything, and does it so badly that the sentry tells you to beat him. You say that you will. On the ship he is sick, and then he begins to make up a verse about the Emperor, and you put your hand over his mouth', gain: { stress: 5, clients: 3, pop: 1 } },
    { label: 'Keep the shutters closed, and give him something to eat.', say: 'On the fourth day a letter is read out from the temple of Serapis, where the Emperor is staying. He has written to the Senate that it does not matter how many have been killed, or who they were, since they had all deserved it. The boy says that it does not scan', gain: { stress: 8, up: 'learning' } },
  ],
});
day({ id: 'med_alexandria', at: [215, 11], late: 2, ready: (s) => fastiOnRails(s) && s.people[s.princepsId ?? '']?.hist === 'caracalla', scenes: (s) => (visits('Alexandria')(s) ? ['hg_med_alexandria'] : []) });

// ————— Athens, the autumn of AD 267 —————
chain('in_dexippo', 'Athens and the Heruli', 'hg_med_dexippus');
scene({
  id: 'hg_med_dexippus', key: 'in_dexippo', n: [1, 1], image: '⚔', title: 'Two Thousand in the Hills', who: visits('Athens'),
  text: (s) => `Autumn. The Heruli came down out of the Black Sea in five hundred ships, and were in Athens before most of it had finished dinner. You got out by the north road with a cheese, ${studies(s) ? 'and your notes on Plato' : 'and somebody else\'s hat'}. You can see it from up here, at night. It is mostly the market.\n\nThere are about two thousand men in the woods. The one in charge is called Dexippus. He is past fifty, and he is a historian. He has written the history of the world as far as last year. He has got up on a rock, and is telling them that wars are won by courage and not by numbers, and that the Emperor's fleet is not far off. It is very well put together. You can hear where he has polished it. He does not know where the fleet is at all.\n\nHe asks those who have ever held a spear to stand on the left.`,
  choices: [
    { label: 'Stand on the left.', die: { p: 0.04, how: 'killed under the trees with Dexippus\' Athenians, falling on the Heruli as they left' }, check: { stat: 'martial', dc: 10, say: 'You throw what you have been given, and it goes into a tree. A Herulian with a sack over his shoulder hits you with the sack. There is a bronze foot in it', gain: { health: -10, stress: 3, dig: 1 } }, say: 'They come up the road on the third day, loaded like a removal. You wait until the carts are in the narrow part. When it is over Dexippus goes round asking each man what he saw, and writing it down, and no two of you saw the same thing', gain: { dig: 4, stress: -3, pop: 2 }, record: 'fought under Dexippus the historian when the Heruli took Athens.' },
    { label: 'Offer to hold his tablets.', say: 'He gives them to you, and then takes them back to change a word. The fleet does come, in the end, and he puts that in too, before the speech, so that it will be true when he says it', gain: { up: 'learning', inf: 2, stress: 2 } },
    { label: 'Go down in the dark, and see if the books are burning.', risk: { p: 0.3, what: 'you are seen in the street', say: 'You run very well, for a man with a cheese. You leave the cheese', gain: { health: -5, stress: 6 } }, say: 'They had them all in a heap in the square. One of their old men has stopped it, a woman tells you from a cellar. Leave the Greeks their books, he said: as long as they are reading they will never be any good at this. You bring back what you can carry', gain: { stress: 3, up: 'learning', dig: 2 } },
  ],
});
day({ id: 'med_dexippus', at: [267, 9], ready: fastiOnRails, scenes: (s) => (visits('Athens')(s) ? ['hg_med_dexippus'] : []), after: (s, seen) => { if (seen) heard(s, 'athens_heruli'); } });
