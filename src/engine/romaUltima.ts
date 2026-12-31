// The last days of the emperors' Rome (R556): what a man of the street, a senator or a soldier saw of the years from
// Adrianople (378) to the ships of Gaiseric (455). The senators' own scenes of 378, 384, 393 and 394 are engine/
// constantinopolis.ts, and these keep clear of them. Told only while history runs on its rails (engine/fasti.ts).
// Sources:
// - Adrianople, 9 August 378: the noon heat, the grass set alight, the men packed so close that they could not draw, the horse
//   coming down "like a thunderbolt", Valens never found: Ammianus 31.12-13. The young Goths taken as hostages into the cities of
//   Asia, called together for their pay and killed on one day: Ammianus 31.16.8; Zosimus 4.26.
// - the altar of Victory taken out, 382: Symmachus, Relatio 3; Ambrose, Letters 17-18. The foreigners put out in the hunger of 383: Ammianus
//   14.6.19; Symmachus, Letters 2.7; Ambrose, On Duties 3.45-51. Praetextatus dead before his consulship, December 384, the people leaving the
//   theatre: Symmachus, Relatio 10-12; Jerome, Letters 23.
// - Theodosius at Rome from 13 June to 30 August 389, with his small son, walking about without a guard and trading jokes, the money
//   thrown: Pacatus, Latin Panegyrics 2(12).47; Claudian, On the Sixth Consulship of Honorius 53-72; Consularia Constantinopolitana.
// - the law of 24 February 391 to Albinus, prefect of the city: Codex Theodosianus 16.10.10.
// - the Frigidus, 5 and 6 September 394: Rufinus 11.33; Orosius 7.35; Zosimus 4.58; Augustine, City of God 5.26 (what the soldiers told him).
//   Serena, the necklace of the Great Mother and the last of the Vestals: Zosimus 5.38.
// - Alaric before Rome, autumn 408: the ration halved and then cut to a third, Laeta's kitchens, the dead lying in the city, the envoys' talk ("thick
//   grass is easier mown"), five thousand pounds of gold, thirty thousand of silver, four thousand silk tunics, three thousand skins, three
//   thousand pounds of pepper, the statue of Courage melted, the slaves who went over: Zosimus 5.39-42. The hunger of 409-410 and the cry in
//   the Circus: Zosimus 6.11; Olympiodorus fr. 7; Procopius, Wars 3.2.
// - 24 August 410: the Salarian Gate opened by night (by slaves, or by Proba's servants, who pitied the starving: Procopius 3.2.7-27), the house of Sallust
//   burned; the churches of Peter and Paul spared; the old woman with Peter's vessels, and the procession: Orosius 7.39; Marcella beaten: Jerome,
//   Letters 127.13; three days: Orosius 7.39.15. "The city that had taken the whole world is taken": Jerome, Letters 127.12.
// - 455: Prosper; Procopius, Wars 3.4-5; Theophanes; the pope at the gate, fourteen days, the half of the gilded roof of Jupiter's temple, the
//   ship with the statues lost at sea: Procopius 3.5.4-5.
import { leaveTent } from './tabernaculumState';
import type { GameState } from './types';
import { fastiOnRails } from './fasti';
import { chain, commonerHere, day, inCity, inRanks, noteDay, scene, withArmy } from './hingeDays';
import { endCommand } from './military';
import { noteJourney } from './iterVitae';
import { provinceNameIn } from '../data/world';
import { isChristian } from './religionState';
import { legacyScore } from './family';
import { fullName, log, player, rankOf } from './util';
import { LOST_WEST, WEST_PROVS, westHolder } from './galliae';
import { HELD, heldAt } from '../data/occidens';

const on = (s: GameState): boolean => fastiOnRails(s) && s.era === 'principate' && s.princepsId !== s.playerId;
const rules = (key: string) => (s: GameState): boolean => on(s) && s.people[s.princepsId ?? '']?.hist === key;

// ————— Adrianople, 378 —————
chain('adr', 'Adrianople', 'hg_adr_field');
const thrace = inRanks('moesia', 'macedonia');
scene({
  id: 'hg_adr_field', date: [378, 7], key: 'adr', n: [1, 1], image: '🔥', title: 'The Ninth of August', who: thrace,
  text: 'You left the baggage at Adrianople before it was light and marched eight miles over stones, with the sun coming up. At the eighth hour you see the wagons. They are drawn up in a ring on a rise, a perfect ring, as if somebody had turned it on a wheel. The Goths are inside it, singing.\n\nThen nothing happens for a long time. Envoys go across. The Goths have set fire to the dry grass, and the smoke comes down on you, and there has been no water since the town. Somebody says that their horse is away foraging. Somebody else says that the emperor of the West is only a few days off, and that ours did not care to wait and share it.\n\nThe archers on the right go in without being told. And then the horse that was away comes back, down out of the hills, all at once.',
  choices: [
    { label: 'Hold your place in the line.', die: { p: 0.3, how: 'killed at Adrianople, in the press, on the ninth of August 378' }, say: 'You are packed so close that you cannot lift your arm. The dead stay standing. When it loosens you are at the edge of it by no act of your own, and it is dark, and there is no moon', gain: { health: -18, stress: 12, renown: 5, bond: 4 }, record: 'stood in the line at Adrianople, and came out of it.' },
    { label: 'Get out to the left while there is a left.', die: { p: 0.15, how: 'ridden down in the rout from Adrianople' }, say: 'You throw your shield into a ditch, and a mile on you go back for another man\'s. There are generals on this road, on foot. Nobody salutes', gain: { health: -8, stress: 10, regard: -4 } },
    { label: 'Make for the emperor\'s standard.', die: { p: 0.35, how: 'killed at Adrianople beside the emperor\'s guard' }, say: 'The guard he had kept in reserve is not where it was. He is standing with two old regiments that have not moved, and there is an arrow in him, or there is not. Some men are carrying someone to a farmhouse. Later you see it burning, and think nothing of it. In a week, when they are asking, you remember', gain: { health: -20, stress: 14, dig: 4, renown: 8 }, record: 'saw the emperor Valens for the last time, at Adrianople.' },
  ],
});
chain('tribute', 'The Boys From the Danube', 'hg_tribute_boy');
scene({
  id: 'hg_tribute_boy', key: 'tribute', n: [1, 1], image: '👦', title: 'The Boy From the Danube', who: commonerHere,
  text: 'Half the slaves sold in Rome these two years have been Goths. Their fathers were let over the Danube to be soldiers, and the officers who were to feed them sold them dogs, at the price of a child for a dog. There is one in the fuller\'s shop below you. He is eleven or so. He can say good morning.\n\nNow there is no army of the East. The emperor is dead, and no one has found him. From Asia there is a letter going round, which is praised for its good sense: the general there had the young Goths of every town called into the squares on one day to be paid, and had archers on the roofs.\n\nThis evening there are men at the fuller\'s door. They would like to see the boy.',
  choices: [
    { label: 'Say that he is yours, and take him up to your room.', risk: { p: 0.25, what: 'they do not take your word for it', say: 'They take him down again. He says good morning to them. You have two teeth fewer, and hear nothing of what was done', gain: { health: -8, stress: 8, pop: -2 } }, say: 'He sits on the bed with his hands on his knees until morning. The fuller comes for him then, and does not thank you, and sends up a clean cloak on the first of every month', gain: { dig: 2, clients: 1, stress: 4 }, record: 'hid a Gothic boy the week the news came from Adrianople.' },
    { label: 'Tell them that the prefect counts heads, and that the fuller pays the tax on this one.', check: { stat: 'oratory', dc: 12, say: 'They say that the prefect is not here. That is so', gain: { stress: 6 } }, say: 'It is not true, but it has a number in it. They go away to talk it over, and it begins to rain', gain: { pop: 1, inf: 1 } },
    { label: 'Shut your window.', say: 'It is hot with it shut. In the morning the fuller is treading the cloth himself', gain: { stress: 5 } },
  ],
});
day({ id: 'adr_field', at: [378, 8], ready: rules('gratian'), scenes: (s) => (thrace(s) ? ['hg_adr_field'] : []) });
day({ id: 'tribute_boy', at: [378, 10], ready: rules('gratian'), scenes: (s) => (commonerHere(s) ? ['hg_tribute_boy'] : []) });

// ————— the altar and the hunger, 382 to 384 —————
chain('alt', 'The Altar of Victory', 'hg_alt_out');
scene({
  id: 'hg_alt_out', key: 'alt', n: [1, 3], image: '🗽', title: 'Through the Bronze Doors', who: inCity,
  text: (s) => `It has gone out once before, and come back. This time they have brought the low cart that is used for obelisks. The altar of Victory comes down the ramp from the Senate house on rollers, a foot at a time, with an official from the prefect\'s office walking backwards in front of it. The goddess herself has been left inside, with her wings and her palm, standing on one toe, on nothing in particular.\n\nThere is a fair crowd. ${player(s).senator ? 'Every man who ever sat in that house swore his oath on this, you too. The oldest of your colleagues are on the steps in their togas, and have turned their backs.' : 'You have never been through those doors, but it had always been in there. It was one of the things that was in there.'} There are ashes on the top still. The wind takes them.`,
  choices: [
    { label: 'Take your hat off as it passes.', say: 'A few others do. A deacon who is writing something down looks up, and you find that he is not writing names, he is adding up a bill', gain: { dig: 1, stress: 1 }, need: (s) => (isChristian(s) ? 'You are a Christian.' : null) },
    { label: 'Give the carters a hand at the bottom of the ramp.', say: 'It is much heavier than it looks. "They all are," says the foreman. He has done four temples since the spring', gain: { pop: 1, money: 5 } },
    { label: 'Ask the official where it is going.', say: 'He looks at his paper. It does not say', gain: { up: 'learning' } },
  ],
});
/** He lives on a floor of somebody's block, and not in a house of his own. */
const flat = (s: GameState): boolean => !player(s).senator && rankOf(s, player(s)) < 1;
scene({
  id: 'hg_alt_out_of_rome', key: 'alt', n: [2, 3], image: '📜', title: 'All Foreigners', who: inCity,
  text: (s) => `There is no corn. The fleet from Africa brought half, and the old people say that nothing has grown since the Vestals lost their stipend. The prefect has done what prefects do. A notice is up at the Porticus Minucia: all foreigners are to be out of Rome by tomorrow night.\n\nYour neighbour across the ${flat(s) ? 'landing' : 'street'} is a Syrian. He has taught grammar in this street for thirty years, and has corrected everyone\'s Latin in it. He has come over to ask you what the word means exactly, whether it means birth or residence. He knows what it means. Behind him his wife is trying to decide between two pots.\n\nThree thousand dancing girls are staying. It is thought that the city could not do without them.`,
  choices: [
    { label: 'Swear before the clerk that he was born in the Subura.', risk: { p: 0.3, what: 'the clerk has a list', say: 'The clerk has a list, and he is on it, and now so are you. The fine is not large. They leave by the Appian Gate at noon, with one pot', gain: { money: -200, stress: 5, dig: 1 } }, say: 'The clerk looks at him, and asks him to say something. He says eleven lines of the fourth Georgic. The clerk had him for a master, it turns out', gain: { dig: 2, clients: 2, stress: 3 }, record: 'swore a Syrian schoolmaster a Roman in the year of the hunger.' },
    { label: 'Give them bread and money for the road.', say: 'He writes to you in the spring from a farm near Nola. There is not one mistake in it', gain: { money: -120, clients: 1, stress: 2 } },
    { label: 'Offer to keep an eye on their rooms.', say: 'He gives you the key. He gives you also, after some thought, his Virgil. The rooms are let by the Ides', gain: { up: 'learning', stress: 3 } },
  ],
});
scene({
  id: 'hg_alt_praetextatus', key: 'alt', n: [3, 3], image: '🕯', title: 'The Consul Elect', who: inCity,
  text: (s) => `Symmachus has lost, and the altar stays in its warehouse. But the pagans were to have a consul for January at least: Praetextatus, a priest of everything, whose learning even his enemies went to. He used to tell the pope that he would turn Christian at once, if they would make him bishop of Rome.\n\nThis afternoon he died. It got to the theatre in the middle of the second act. Nobody gave an order. They stood up and went out, some thousands of them, and are standing in the street before his door, saying what a good prefect he was.\n\nHis widow has told people that he is in the Milky Way, in a palace. ${isChristian(s) ? 'A priest called Jerome is telling the ladies on the Aventine that he is naked in the dark.' : 'You heard from a Christian lady\'s cook where a priest called Jerome says that he is, and it is not there.'}`,
  choices: [
    { label: 'Stand with the crowd.', say: 'No one makes a speech. A man near you has been to all the mysteries with him, and says that it was very dull, mostly, and that he would give his arm to do it again', gain: { pop: 2, stress: -1 } },
    { label: 'Go in, and give your name at the door.', say: 'You are written down after a prefect and before a baker. The slave does the letters slowly. He has been crying on the book', gain: { dig: 1, by: [['optimates', 2]] } },
    { label: 'Go back and see if they will play the third act.', say: 'The actors are sitting on the front of the stage, eating. They ask you how it ended', gain: { stress: -2, up: 'intrigue' } },
  ],
});
day({ id: 'alt_out', at: [382, 11], ready: rules('gratian'), scenes: (s) => (inCity(s) ? ['hg_alt_out'] : []) });
day({ id: 'alt_foreigners', at: [383, 9], ready: rules('valentinian_ii'), scenes: (s) => (inCity(s) ? ['hg_alt_out_of_rome'] : []),
  news: () => 'The harvest has failed, and all foreigners have been put out of Rome at a day\'s notice. The professors of the liberal arts went with the rest. Three thousand dancing girls were allowed to stay, with their choruses.' });
day({ id: 'alt_praetextatus', at: [384, 11], ready: rules('valentinian_ii'), scenes: (s) => (inCity(s) ? ['hg_alt_praetextatus'] : []) });

// ————— Theodosius at Rome, June 389 —————
chain('theo', 'An Emperor in the Street', 'hg_theo_entry');
scene({
  id: 'hg_theo_entry', key: 'theo', n: [1, 1], image: '👑', title: 'An Emperor in the Street', who: inCity,
  text: (s) => `The thirteenth of June. An emperor has come to Rome. The last that people like to talk of was Constantius, thirty-two years ago, and he looked straight ahead of him. This is Theodosius, who beat Maximus. The young Valentinian, whose city it is, has been sent to Gaul for his education.\n\nHe has a small boy beside him in the carriage, his second son, who is four and has been told to wave. There is money thrown, and there are envoys from Persia to look at. ${player(s).senator ? 'In the House a Gaul called Pacatus makes a speech to him that lasts all the morning. Symmachus, who is sitting very still, had made one to Maximus.' : 'And in the days after, this is what no one can get over: he walks about. He goes into people\'s shops. He was in the street of the harness-makers yesterday, with two men behind him, being told what is wrong with the drains.'}\n\nThis morning he is standing in front of you. He has a look of the Trajan on the column. He asks you what the city needs.`,
  choices: [
    { label: '"Bread, lord. In February."', say: 'He laughs, and then he looks at the man behind him, who writes it down. In February there is bread. You will never know if it was that', gain: { pop: 3, inf: 1, like: [['theodosius', 6, 'you told him about the bread']] } },
    { label: '"To be let alone, lord."', check: { stat: 'oratory', dc: 13, say: 'He does not laugh. He asks whether you are for the old gods, quite politely, and goes on to the next shop', gain: { stress: 6, like: [['theodosius', -5, 'you asked him to let the city alone']] } }, say: 'He says that he would like that too. For a moment you are two men in a doorway', gain: { dig: 3, stress: -2, like: [['theodosius', 8, 'you made him laugh in Rome']] } },
    { label: 'Give the boy a cake.', say: 'The boy looks to see if it is allowed. It is. His name is Honorius. He gets honey on the purple, and is worried about it, and hides his hand', gain: { stress: -3, pop: 1, like: [['honorius', 8, 'you gave him a honey cake']] } },
  ],
});
day({ id: 'theo_entry', at: [389, 5], ready: rules('valentinian_ii'), scenes: (s) => (inCity(s) ? ['hg_theo_entry'] : []),
  news: () => 'Theodosius entered Rome on the thirteenth of June, with his small son Honorius, and stayed until the end of August. He walked in the streets without a guard and went into private houses. The last that people talk of was Constantius, thirty-two years ago.' });

// ————— no one is to go to the temples, 391 —————
chain('sacr', 'The Cold Altars', 'hg_sacr_law');
scene({
  id: 'hg_sacr_law', key: 'sacr', n: [1, 1], image: '🕯', title: 'No One Is to Look Up', who: inCity,
  text: (s) => `It came from Milan, and the prefect has had it posted, though he is a pagan himself. No one is to defile himself with sacrifices. No one is to kill an innocent beast. No one is to go to the shrines, or walk round the temples, or look up at images made by men's hands. For a governor it is fifteen pounds of gold.\n\nThe old man who sweeps the little temple of Portunus by the river has had it read to him twice. He would like to know about the walking round. He has to walk round it, to sweep it. The door is to be locked at sundown. There is a goose in there, that was bought for today.${isChristian(s) ? ' He asks you, since you are one of them.' : ' He asks you, since you can read.'}`,
  choices: [
    { label: 'Go in with him, and do it properly, once more.', need: (s) => (isChristian(s) ? 'You are a Christian.' : null), risk: { p: 0.2, what: 'you are seen', say: 'There is a man on the bridge. It is settled at the prefect\'s office, for a sum, by a clerk who does not look at you', gain: { money: -250, stress: 5, dig: 1 } }, say: 'He knows the words, but he has to be told when to stop. The goose makes a good deal of noise. Afterwards you both wash at the river, and he locks the door, and stands there with the key', gain: { stress: -3, dig: 2 }, record: 'stood at the last sacrifice in the temple of Portunus.' },
    { label: 'Buy the goose from him.', say: 'He gets twice what the god paid. It lives in your yard for eleven years, and bites everyone', gain: { money: -8, stress: -2, clients: 1 } },
    { label: 'Tell him that he may sweep, if he looks at the ground.', say: 'He thinks that over. He says that he always has', gain: { up: 'learning', stress: 1 } },
  ],
});
day({ id: 'sacr_law', at: [391, 2], ready: rules('valentinian_ii'), scenes: (s) => (inCity(s) ? ['hg_sacr_law'] : []),
  news: () => 'A law has gone to the prefect of the city, and copies everywhere: no one is to sacrifice, or go to the temples, or walk round them, or look up at the images. Governors who do it are to pay fifteen pounds of gold.' });

// ————— the Frigidus, 394 —————
chain('frig', 'The Wind at the Frigidus', 'hg_frig_wind');
const west = withArmy('gallia_transalpina', 'gallia_cisalpina', 'britannia', 'pannonia', 'dalmatia');
const east = inRanks('moesia', 'macedonia', 'asia', 'syria', 'cilicia', 'aegyptus');
scene({
  id: 'hg_frig_wind', date: [394, 8], key: 'frig', n: [1, 2], image: '🌬', title: 'The Wind', who: west,
  text: 'You had won. Yesterday they came down the pass in a column, as people do who have never fought here, and Theodosius put his Goths in front, and you killed them until you were tired. Ten thousand, the clerks said. Eugenius gave out rewards by torchlight, and there was singing, and a statue of Jupiter with gilded thunderbolts was looking down at you from the slope. Hercules is on the flags.\n\nThis morning it is still, and hot. Then something comes over the mountains behind them. There is no cloud. It is only wind. It picks up the dust and the straw, and then it picks up the javelins. You see your own come back. You cannot hold your shield in front of you, for it is trying to fold you in half. Somewhere beyond the dust they are shouting that God has come.',
  choices: [
    { label: 'Get your back to it and hold the rank.', die: { p: 0.15, how: 'killed at the Frigidus, in Eugenius\' line, with the wind in his eyes' }, say: 'You hold for an hour with your eyes shut. When you open them the man across from you is a Roman, with his hand out for your sword. He says that the emperor is taking everybody', gain: { health: -8, renown: 4, stress: 5 } },
    { label: 'Lie down.', die: { p: 0.05, how: 'trampled at the Frigidus' }, say: 'A great many have thought of it. You lie on your face and hear it all go over you, like a cart. In the afternoon you are sworn to Theodosius with eighty others, without having got the dust out of your teeth', gain: { stress: 4, regard: -2 } },
    { label: 'Look for Jupiter.', say: 'He is still up there, facing the wrong way. The next day Theodosius\' runners joke that they would not mind being struck by those thunderbolts, seeing that they are gold, and he laughs, and gives them out', gain: { up: 'learning', stress: 3 } },
  ],
});
scene({
  id: 'hg_frig_east', date: [394, 8], key: 'frig', n: [1, 2], image: '🌬', title: 'The Wind', who: east,
  text: 'Yesterday was a disaster, and everyone knows it. The Goths went in first. They were told to go on, and they went on, and there are ten thousand of them lying down there. The generals wanted to go back over the pass. Theodosius lay on the floor of a hut all night, and at cock-crow he came out and said that John the Evangelist and Philip had been to see him, on white horses.\n\nThat is as may be. You are going down again in a column, on foot, with the other side awake now and forming up. He has got off his horse. He is walking in front. "Where," he says, loudly, "is the God of Theodosius?" Behind you, up on the pass, something begins to roar.',
  choices: [
    { label: 'Run with it.', die: { p: 0.08, how: 'killed at the Frigidus, with the wind behind him' }, say: 'It is like being thrown. Your javelin goes twice as far as you have ever thrown one. They have their arms over their faces. You do not remember afterwards that you hit anyone, only that they were sitting down', gain: { renown: 5, dig: 3, health: -4, like: [['theodosius', 4, 'you were in the first line at the Frigidus']] } },
    { label: 'Hold on to the man in front.', die: { p: 0.03, how: 'killed at the Frigidus' }, say: 'The whole file goes down the hill like that, each with a fist in the next man\'s belt. It is agreed in the evening that this was a formation', gain: { bond: 5, stress: -2 } },
    { label: 'Ask the man beside you what he thinks it is.', say: 'He is from these parts. He says it is the bora, and that it comes every September. Later you hear him tell a bishop something else', gain: { up: 'intrigue', bond: 1 } },
  ],
});
scene({
  id: 'hg_frig_vesta', key: 'frig', n: [2, 2], image: '🔥', title: 'The Fire', who: inCity,
  text: (s) => `It is over, and nobody has been punished. Theodosius has told the senators that he would be glad if they became Christians, and that in any case he cannot afford the old rites, as he has an army to pay. ${player(s).senator ? 'A good many of the benches have remembered that their wives have been Christians for years.' : 'The great houses have sent out for deacons.'} The temples are open to anyone who wants to walk through them. So people do.\n\nYou are in the house of the Great Mother with some sightseers when a lady of the court comes in with her women. It is Serena, the emperor\'s niece, who is married to Stilicho. The goddess has a necklace on. Serena looks at it, and lifts it off, and puts it round her own neck.\n\nThere is one old woman there in white. ${s.sflags.primigenia ? `It is Primigenia, who came to you when the fire went out. ${s.sflags.primigenia === 'housed' ? 'She has walked here from the Porta Capena by herself.' : 'You had supposed that she was asleep at this hour, since she never is at the other.'}` : 'She was a Vestal. The fire is out that had burned since Numa, and nobody has told her where she is to live.'} She says what she thinks. She wishes it on Serena, and her husband, and her children, in a clear voice. The attendants are putting her out into the road.`,
  choices: [
    { label: 'Give the old woman your arm down the steps.', say: 'She weighs nothing. She asks if you have a lamp at home, and when you say that you have, she nods several times', gain: { dig: 2, stress: 2, by: [['optimates', 2]] }, record: 'gave his arm to the last of the Vestals.' },
    { label: 'Make the lady of the court a deep bow.', say: 'She inclines her head. It suits her. Fourteen years later they will strangle her in this city, and you will think of that neck', gain: { inf: 3, stress: 1 } },
    { label: 'Go down to the round temple, and see.', say: 'The door is open. It is a small place. There is a hearth, with some wet ash in it, and a cat', gain: { up: 'learning', stress: 3 } },
  ],
});
day({ id: 'frig_day', at: [394, 9], late: 1, ready: rules('theodosius'), before: () => 'imperial_succession', tells: /Frigidus|Eugenius|Theodosius/,
  scenes: (s) => (west(s) ? ['hg_frig_wind'] : east(s) ? ['hg_frig_east'] : []) });
day({ id: 'frig_vesta', at: [394, 11], ready: rules('theodosius'), scenes: (s) => (inCity(s) ? ['hg_frig_vesta'] : []) });

// ————— Alaric before the walls, 408 to 410 —————
chain('ala', 'Alaric Before the Walls', 'hg_ala_ration');
scene({
  id: 'hg_ala_ration', key: 'ala', n: [1, 3], image: '🌾', title: 'A Third', who: inCity,
  text: (s) => `They came down the Flaminian road in October without hurrying, and sat down at every gate, and on the river. Nobody could believe it was Alaric. At first it was put about that it was some survivor of Stilicho\'s, for no one could think that the Goth himself would come here.\n\nThe bread was halved, and when nothing came from Ravenna it was cut to a third. The Tiber is shut. Laeta, who was the wife of the emperor Gratian, and lives here on a pension from the treasury, has thrown her kitchens open, and there are people at her gate who used to be asked there to dinner. ${player(s).senator ? 'The House has put Serena to death, Stilicho\'s widow, in case she was thinking of opening a gate. It did not lift the siege.' : 'The cemeteries are outside the walls. The dead are inside, therefore, in the porches, and one goes round.'}\n\nThe two old sisters ${flat(s) ? 'on the floor above you' : 'who rent the rooms over your stable'} have not been down since Tuesday.`,
  choices: [
    { label: 'Take them your bread.', say: 'They have been keeping theirs for you. They thought that you looked thin. There is some confusion on the stairs', gain: { health: -4, stress: -2, clients: 1, dig: 1 } },
    { label: 'Go and stand at Laeta\'s gate for them.', say: 'It takes six hours. The man in front of you has a gold ring, and turns it round so that it cannot be seen. You get a jug of soup home under your cloak and lose very little', gain: { health: -2, stress: 3, pop: 2 } },
    { label: 'Buy flour from a man who knows a man.', say: 'It is mostly flour. The price is a ring, or what a ring used to cost', gain: { money: -400, stress: -3, health: 2 } },
  ],
});
scene({
  id: 'hg_ala_pepper', key: 'ala', n: [2, 3], image: '⚖', title: 'Three Thousand Pounds of Pepper', who: inCity,
  text: (s) => `Two envoys went out, and told Alaric that the people of Rome were under arms and very numerous. "Thick grass," he said, "is easier mown," and laughed for some time. He wanted everything: the gold, the silver, the furniture, and the foreign slaves. "Then what do you leave us?" they asked. He said, "Your lives."\n\nIt has come down since. It is five thousand pounds of gold and thirty thousand of silver, four thousand silk tunics, three thousand scarlet skins, and three thousand pounds of pepper. The assessors have been through the houses, and people have not been candid. So they are at the temples now, taking the ornaments off the gods, and what is solid is going into the pot. ${player(s).senator ? 'You are one of those who stand and watch it weighed.' : 'You have been taken on for the day to work the bellows.'}\n\nThe next is the statue of Courage. It takes three of them to tip her in.`,
  choices: [
    { label: 'Say aloud what is being melted.', say: 'The foreman says that he had noticed. An old man behind you says that that is that, then. It is repeated all over the city by night, and everyone claims to have said it', gain: { dig: 2, stress: 3, by: [['optimates', 2]] } },
    { label: 'Keep back a finger of her.', risk: { p: 0.25, what: 'you are searched', say: 'They find it in your shoe. You are allowed to go, as they are short of men, but not to forget it', gain: { dig: -4, stress: 5 } }, say: 'It is the first finger, pointing. It is worth more than your rooms. You never find out how to sell it', gain: { money: 900, stress: 4 } },
    { label: 'Ask what he wants with the pepper.', say: 'Nobody knows. It is thought that he likes it. In December the gates are opened for three days, for a market, and forty thousand slaves walk out through them and do not come back', gain: { up: 'learning', clients: -1 } },
  ],
});
scene({
  id: 'hg_ala_price', key: 'ala', n: [3, 3], image: '🏟', title: 'Fix the Price', who: inCity,
  text: 'Rome has an emperor of its own, whom Alaric gave it, a cultivated man. He has made some excellent appointments. He was advised to send Goths to Africa for the corn, and would not, as it did not seem to him Roman. So Africa is shut. The dealers have shut also, and are waiting for it to get worse.\n\nThere is bread of chestnuts, and then of something that is not asked about. It is said that some have begun on one another.\n\nBut there is racing today. The Circus is full, for it passes the time and it is out of the wind. The emperor comes into his box, and they get up, and he lifts his hand to thank them. And from the top seats they call down to him, all together, quite cheerfully: "Fix the price of human flesh!"',
  choices: [
    { label: 'Shout it with them.', say: 'It has a good rhythm. Everyone laughs, and then no one can stop. You see the emperor turn to ask the man beside him what it was they said', gain: { pop: 2, stress: -2, health: -2 } },
    { label: 'Get out, and take your household to the country tonight.', risk: { p: 0.3, what: 'Alaric\'s outriders are on the road', say: 'They are not unfriendly. They take the mule, the money and the good boots, and advise you to go back', gain: { money: -500, health: -5, stress: 6 } }, say: 'There is a farm beyond Tibur, with a cousin on it. You eat an onion sitting on his wall, and cry like a child. In a month you come back, for you have a house here', gain: { health: 6, stress: -4, money: -60 } },
    { label: 'Sell your seat to the man behind you.', say: 'He gives you half a chestnut loaf. He has seen Alaric, he says. He is quite a small man', gain: { health: 3 } },
  ],
});
day({ id: 'ala_ration', at: [408, 10], ready: rules('honorius'), scenes: (s) => (inCity(s) ? ['hg_ala_ration'] : []),
  news: () => 'Alaric is before the walls of Rome with every Goth who had a grievance, and that is most of them. He holds the river, so that there is no corn. No army has come from Ravenna.' });
day({ id: 'ala_pepper', at: [408, 11], ready: rules('honorius'), scenes: (s) => (inCity(s) ? ['hg_ala_pepper'] : []),
  news: () => 'Rome has bought Alaric off: five thousand pounds of gold, thirty thousand of silver, four thousand silk tunics, three thousand scarlet skins and three thousand pounds of pepper. The statues were melted to make up the weight.' });
day({ id: 'ala_price', at: [410, 3], ready: rules('honorius'), scenes: (s) => (inCity(s) ? ['hg_ala_price'] : []) });

// ————— the twenty-fourth of August 410 —————
chain('capta', 'The City Is Taken', 'hg_capta_gate');
scene({
  id: 'hg_capta_gate', date: [410, 7], key: 'capta', n: [1, 4], image: '🚪', title: 'The Salarian Gate', who: inCity,
  text: (s) => `The twenty-fourth of August, before it is light. It is a trumpet, and it is not one of ours. It is inside.\n\nBy the time you have your shoes on, everybody knows how. It was slaves. Or it was old Proba, of the Anicii, who could not bear to see the people starving in the street and told her servants to let them in. There was no fight. Somebody lifted a bar at the Salarian Gate. The gardens of Sallust are alight, and by that light you can see that there are men in the road, in no particular order, looking up at the houses as though they were choosing one.\n\n${player(s).senator ? 'Your doorkeeper asks if he should open, if they knock. It is a good door. Your grandfather had it made in Alexandria.' : 'It has not happened for eight hundred years. The last time, there were geese.'} A boy goes by below, running, and shouting something over and over. Alaric has given an order. Whoever is in the churches of Peter and Paul is not to be touched.`,
  choices: [
    { label: 'Get everyone to Saint Peter\'s, now, by the back streets.', risk: { p: 0.15, what: 'you meet some of them on the way', say: 'There are five of them, with a cart. They have your purse and your ring, and one hits you, without anger, to see if there is more. Then they show you the way. They have been to Saint Peter\'s already, to pray', gain: { health: -10, stress: 8, money: -400 } }, say: 'You go along the river wall with a hand on the child in front. There are thousands on the bridge. It is quite silent, except for the feet', gain: { stress: 7, clients: 1 }, then: 'hg_capta_vessels' },
    { label: 'Bar the door, and sit behind it.', risk: { p: 0.4, what: 'they choose your house', say: 'It is a good door, and takes them a quarter of an hour. They want the gold. You tell them that there is none, and they have heard that in every house since midnight', gain: { health: -14, stress: 12, money: -1500 } }, say: 'They take the house on the left and the house on the right. You will wonder about that for the rest of your life. In the morning there is a chalk mark on your step, and you never find out what it says', gain: { stress: 10 }, then: 'hg_capta_marcella' },
    { label: 'Go down with whatever you have in your hand.', die: { p: 0.3, how: 'killed in the street before his own door, the night the Goths came into Rome' }, say: 'What you have in your hand is a spit. You stand in the doorway with it. A very tall man with a grey moustache looks at it, and at you, and says something to the others, and they go on down the hill', gain: { dig: 6, health: -6, stress: 8 }, record: 'stood in his own door the night the Goths came into Rome.', then: 'hg_capta_marcella' },
  ],
});
scene({
  id: 'hg_capta_vessels', date: [410, 7], key: 'capta', n: [2, 4], image: '🏺', title: 'The Vessels of Peter', who: inCity,
  text: 'The second day. You are sitting against the wall of Saint Peter\'s, and there are more people here than were at the races. There is singing coming across the bridge.\n\nIt appears that a Goth, a man of some rank, found an old woman alone in a house, and asked her for gold, and she said that she had a great deal, and brought it out. He had never seen so much. "It belongs to the apostle Peter," she said. "Take it if you dare. I cannot keep it, so I shall not try." He sent to Alaric. Alaric sent back that it was to be carried to Saint Peter\'s, all of it, and she with it.\n\nSo here it is. They are carrying the plates on their heads, one man to each, through the whole length of a city that is being sacked, with drawn swords on either side of them, and Goths and Romans singing the same psalm. People are running out of the houses to walk between the swords. Some of them, you notice, are not Christians, and are singing quite loudly.',
  choices: [
    { label: 'Go out to them, and take a dish.', say: 'It is much heavier than you had thought. The Goth beside you has a cut over his eye. He knows it in his own language, and you know it in yours, and it comes out even', gain: { dig: 3, stress: -8, pop: 2 }, record: 'carried a dish of Saint Peter\'s through Rome on the second day of the sack.' },
    { label: 'Go back along the line, and pull in whoever you can.', risk: { p: 0.1, what: 'you go too far from the swords', say: 'You go one street too far. It costs you two fingers, and you come back with a girl of six who will not say her name', gain: { health: -12, dig: 3, clients: 2 } }, say: 'It is only a matter of taking them by the sleeve. You get eleven. One of them is the man who sold you the flour', gain: { clients: 3, dig: 2, health: -2 } },
    { label: 'Watch it come in.', say: 'They set it all down before the altar in rows. The old woman counts it. There is one cup missing. An hour later somebody brings it', gain: { stress: -5 } },
  ],
});
scene({
  id: 'hg_capta_marcella', date: [410, 7], key: 'capta', n: [3, 4], image: '🕯', title: 'On the Aventine', who: inCity,
  text: 'The second day. The Aventine is the worst, for that is where the rich live. You have gone up because it is no use sitting still.\n\nThe door of the lady Marcella\'s house is open. She was a great heiress, and gave it all away forty years ago, and has worn one brown dress since. They would not believe that. They have beaten her with sticks and with their belts to make her say where it is. When you come in she is on her knees to them. She is not asking them to stop. She is asking them not to take the girl away from her.\n\nThere are three of them. One is quite young. He has the belt in his hand, and has begun to look at the wall.',
  choices: [
    { label: 'Tell the young one that Saint Paul\'s is safe, and that he could take them there.', check: { stat: 'oratory', dc: 11, say: 'He understands. The other two understand as well, and explain it to you with the belt. But they go, after that, and you are able to get her as far as the church on a shutter', gain: { health: -10, stress: 6, dig: 2 } }, say: 'He asks which road. He walks in front of them all the way with his sword out, and at the church door he takes his helmet off. She thanks God that the city has not made her poor, but found her so. She dies in a few days', gain: { dig: 4, stress: 4 }, record: 'brought the lady Marcella to Saint Paul\'s in the sack.' },
    { label: 'Give them your ring, and say that it is hers.', say: 'They hold it up to the light. It is enough, or they are tired. "There, now," says one of them to her, in Latin, as one speaks to a child', gain: { money: -600, dig: 3, stress: 3 } },
    { label: 'Go away again quietly.', say: 'You get down to the river without meeting anyone. For years afterwards ladies tell you about the holy Marcella, and you say that you had heard', gain: { stress: 10 } },
  ],
});
scene({
  id: 'hg_capta_third', date: [410, 7], key: 'capta', n: [4, 4], image: '🌅', title: 'The Third Day', who: inCity,
  text: (s) => `They are gone. They went out by the Appian Gate on the third day, with the wagons so full that things fell off, and they did not turn round for them. The emperor\'s sister was on one of the wagons. It is thought that they were hungry too.\n\nYou go down to look. The house of Sallust is burned out, and a good part of the hill. There are dead people, not as many as you had been told, and more than you can go on looking at. The Forum is there. Everything is there. A man has put up his stall at the corner by the Black Stone, and is selling cups, and you recognise one of them.\n\nA great many are leaving. They are at the river with their bundles, asking for Africa. ${player(s).senator ? 'The House meets, and is not a quorum, and passes a vote of thanks to God.' : 'The clerk of the bread is at his table under the porch, with his list. He is asking each person if he is alive, and then writing it down.'} At Bethlehem an old priest who had lived in this street will hear of it, and for days not be able to dictate. The city that took the whole world, he will write, has been taken.\n\nPeople are asking already when there will be races.`,
  choices: [
    { label: 'Stay, and clear your doorstep.', say: 'It takes until dark. Your neighbour is doing his. You find that you are both sweeping toward the middle of the street, and you meet there', gain: { stress: -6, dig: 2, clients: 1 }, record: 'was in Rome when it was taken, and stayed.' },
    { label: 'Buy back your own cup.', say: 'He wants four times what it cost. You tell him whose it is, and he says that he is very sorry, and that it is still four times', gain: { money: -12, stress: -3 } },
    { label: 'Go up on the Capitol, and look at all of it.', say: 'There is smoke in one place. It is not a large place. Beyond the walls the road goes off to the south, with dust on it, and after an hour there is no dust', gain: { stress: -4, up: 'learning' } },
  ],
});
day({ id: 'capta_day', at: [410, 8], ready: rules('honorius'),
  scenes: (s) => (inCity(s) ? ['hg_capta_gate', 'hg_capta_third'] : []),
  news: () => 'Rome is taken. On the night of the twenty-fourth of August somebody opened the Salarian Gate, and Alaric\'s Goths were in the city for three days. The house of Sallust is burned. They spared the churches of Peter and Paul, and whoever was in them, and went off to the south with wagons, and with the emperor\'s sister. Honorius, at Ravenna, is said to have taken it at first for bad news about a hen that he calls Rome.',
  after: (s, seen) => { if (seen) noteDay(s, 'On the night of the twenty-fourth of August the Goths of Alaric came into Rome by the Salarian Gate. They were in the city for three days.'); } });

// ————— the ships of Gaiseric, June 455 —————
chain('van', 'The Ships of Gaiseric', 'hg_van_leo');
scene({
  id: 'hg_van_leo', key: 'van', n: [1, 1], image: '⚓', title: 'Fourteen Days', who: inCity,
  text: (s) => `The second of June. There is no emperor. Maximus tried to ride out of the city two days ago, when the sails were seen, and somebody threw a roof tile, and then everybody did, and what was left of him went into the river in pieces.\n\nSo it is the pope who goes to meet them. The gate on the Portus road is opened, and out comes Leo with his clergy, on foot, in the heat. On the road is Gaiseric, who fell from a horse once and limps. They talk. He agrees to something: no fires, no killing, no torture. In return he may take his time.\n\nHe takes fourteen days. It is not like the other time, the old people say. They have lists. The palace goes down to the river on carts, to the last copper pot. They are taking the roof off Jupiter on the Capitol, the gilded tiles, one half of it, and then the days run out. ${player(s).senator ? 'The empress who is supposed to have sent for him is on the second ship, with both her daughters, and all her jewels have been taken from her.' : 'There are people on the carts as well. They are chosen by trades.'}\n\nThey have come to your street. A Vandal with a tablet asks you, in good African Latin, what you do.`,
  choices: [
    { label: '"I am a beggar."', risk: { p: 0.3, what: 'he looks at your hands', say: 'He looks at your hands, and sighs, and you are two days in a warehouse at Portus before a deacon finds the money to buy you out', gain: { stress: 12, health: -8 } }, say: 'He writes it down. He has forty beggars from this street already', gain: { stress: 6, money: -300 } },
    { label: 'Tell him the truth, and show him what there is.', say: 'He is thorough, and gives you a receipt. You keep it all your life. It is a very fair list', gain: { money: -900, stress: 4 } },
    { label: 'Ask him what they want with half a roof.', say: 'He says that it was to have been the whole. Later you hear that one ship of all that fleet went down on the way home, and that it was the one with the statues', gain: { up: 'learning', money: -300, stress: 3 } },
  ],
});
day({ id: 'van_day', at: [455, 5], ready: on, scenes: (s) => (inCity(s) ? ['hg_van_leo'] : []),
  news: () => 'Gaiseric has brought his ships from Carthage to Portus, and has been in Rome for fourteen days. Pope Leo went out to ask him not to burn it or kill anyone, and he did not. He has taken everything else. The emperor Maximus was stoned by the people while he was trying to leave.' });

// ————— the provinces that did not come back —————
/** A man of Rome in a province that is let go gets away: the soldier to Gaul, where the army of Britain went, or to Italy's troops; the rest home. */
const letGo = (prov: string, sol: string) => (s: GameState): void => {
  s.flags[`westLost_${prov}`] = s.year;
  const p = s.player, x = p.soldier;
  if (x?.province === prov) { x.province = sol; noteJourney(s, sol, 'ranks'); log(s, `The ships take off what is left of your unit. You are written into another, in ${provinceNameIn(sol, s.year)}.`, 'war'); }
  if (p.command?.province === prov) endCommand(s);
  if (p.staffPost?.province === prov) { delete p.staffPost; p.inRome = true; log(s, 'You are home from a province that Rome no longer has.', 'info'); }
  if (p.aide?.province === prov) { leaveTent(s); log(s, 'You are home from a province that Rome no longer has.', 'info'); }
  if (p.post?.province === prov) { delete p.post; p.inRome = true; log(s, 'You are home from a province that Rome no longer has.', 'info'); }
};
/** Where a soldier goes when his province is let go, or handed back to someone else's care. */
const NEXT: Record<string, string> = { britannia: 'gallia_transalpina', africa: 'gallia_cisalpina', pannonia: 'gallia_cisalpina', hispania_ulterior: 'hispania_citerior' };
/** The table of the West (data/occidens.ts), read once a month and only on history's rails: Britain from November 410, Baetica more
 *  than once, Pannonia from 434, Africa from the autumn of 439. */
export function westMonthly(s: GameState): void {
  if (s.gameOver || s.year < 376 || !on(s)) return;
  const t = s.year * 12 + s.month;
  s.flags.westAt = t;
  for (const p of WEST_PROVS) {
    const h = westHolder(s, p), gone = s.flags[`westOut_${p}`] !== undefined;
    if (h !== undefined && !gone) { s.flags[`westOut_${p}`] = s.year; letGo(p, NEXT[p] ?? 'gallia_cisalpina')(s); if (!LOST_WEST.includes(p)) delete s.flags[`westLost_${p}`]; }
    else if (h === undefined && gone) delete s.flags[`westOut_${p}`];
  }
  for (const h of HELD) if (h.by && heldAt(h.region, t) === h.by) s.flags[`fc_${h.by}`] ??= s.year; // Rome knows them (data/firstContact.ts knownToRome)
}

// ————— the end of the book —————
// The game has no emperors, consuls or wars after the summer of 455, so a life on history's rails ends there, told; after the
// taking of the city in 410 the player may close it himself. A game that has left the rails goes on as it did.
const close = (s: GameState, title: string, reason: string): string => { s.gameOver = { title, reason, score: legacyScore(s) }; return ''; };
const houseOf = (s: GameState): string => fullName(player(s));
chain('liber', 'The Book of the House', 'hg_liber_august');
const alive = (s: GameState): boolean => on(s) && !!player(s)?.alive;
scene({
  id: 'hg_liber_august', key: 'liber', n: [1, 2], image: '📜', title: 'The Next Page', who: alive,
  text: (s) => `You keep a book, as your father did: who was born, who held what, what was paid for the roof. ${s.player.inRome ? 'It has been open on the table at the same page since the news.' : 'You had this year\'s sheets sent after you, and they have been open at the same page since the news.'} Nobody has known what to put.\n\nThere are pages left. The emperor is alive, at Ravenna. There are consuls, and rents, and somebody will have to be asked about the drains. It could go on from here, and people will. But if a man were looking for the place to stop, and to sand the ink, and give the book to somebody to keep, he would not find a better one.`,
  choices: [
    { label: 'Turn the page, and write September.', say: 'You write September. It looks like any other month' },
    { label: 'Ask the household what should be put for August.', say: (s) => (s.player.inRome ? 'The cook says bread, and what it cost. The doorkeeper gives the names of the two who did not come back. You put down both, and turn the page' : 'There are three of them with you here. One says bread, and what it is said to cost now at home. One has had a letter, and gives two names. You put down both, and turn the page'), gain: { stress: -2 } },
    { label: 'Close the book here.', say: '', also: { hint: 'The game ends here, with your house\'s story told to this day', act: (s) => close(s, 'The City Is Taken', `${houseOf(s)} wrote nothing after August 410. The book went into a chest with the wax faces of his family, and he lived on, as people did, and swept his step.\n\nThe man at Bethlehem finished his letter. In Africa a bishop who had been asked how God could allow it began a book of his own, about two cities, and it took him thirteen years. In Rome they put the roof back on what could be roofed. Seven years later a poet, going home to Gaul, stopped the boat at the river mouth, because he thought that he could still hear them cheering in the Circus.`) } },
  ],
});
scene({
  id: 'hg_liber_last', key: 'liber', n: [2, 2], image: '📜', title: 'The Last Page', who: alive,
  text: 'It is July. The ships are gone, and it is very quiet. A general in Gaul is said to be emperor, or to be about to be. After him there will be another, and people will learn the name, or not trouble to.\n\nThe book of your house is on the table. It is the last leaf. You turn it over, to be certain, and there is only the board.',
  choices: [
    { label: 'Write down who is in the house tonight.', say: '', also: { hint: 'The game ends here', act: (s) => close(s, 'The Last Page', `${houseOf(s)} wrote down the names of everyone who slept under his roof that night in the summer of 455, and what there was to eat, and that the gate was shut. He sanded it, and there was no more room.\n\nThere were eight emperors after that in twenty-one years. The last was a boy named after the first king and the first emperor, and a general of the guard sent him to live by the sea, on a pension. The consuls went on for longer. The Senate went on meeting. The aqueducts ran. One year somebody noticed that it had been over for some time.`) } },
    { label: 'Give the book to the youngest who can write.', say: '', also: { hint: 'The game ends here', act: (s) => close(s, 'The Last Page', `${houseOf(s)} gave the pen to a child of the house, who asked what to put. He said to put what there was. The child wrote its own name, large, and it took up the whole of the leaf.\n\nThere were eight emperors after that in twenty-one years. The last was a boy named after the first king and the first emperor, and a general of the guard sent him to live by the sea, on a pension. The consuls went on for longer. The Senate went on meeting. The aqueducts ran. One year somebody noticed that it had been over for some time.`) } },
    { label: 'Leave it blank.', say: '', also: { hint: 'The game ends here', act: (s) => close(s, 'The Last Page', `${houseOf(s)} left the last leaf as it was, and shut the book. It is not known who had it afterwards. Someone used the blank page to add up the price of a mule.\n\nThere were eight emperors after that in twenty-one years. The last was a boy named after the first king and the first emperor, and a general of the guard sent him to live by the sea, on a pension. The consuls went on for longer. The Senate went on meeting. The aqueducts ran. One year somebody noticed that it had been over for some time.`) } },
  ],
});
day({ id: 'liber_410', at: [410, 9], ready: alive, scenes: () => ['hg_liber_august'] });
day({ id: 'liber_455', at: [455, 6], late: 11, ready: (s) => alive(s) && (s.player.inRome || s.year > 455 || s.month >= 10) /* he is waited for, but not for ever */, scenes: () => ['hg_liber_last'] });
