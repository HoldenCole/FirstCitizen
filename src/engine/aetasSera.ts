// The late empire as the street has it (R613), AD 302 to 337: a price that is a crime, a pot of coins that shrinks, a town
// councillor under the stairs, the traders' gold every fifth year, the news of 325 and 326 as a sailor and a mason bring it,
// the new city, a tenant who belongs to a farm, and the day the baths were shut for Constantine. The people are invented,
// and what they want; the days and the laws are not. The governor's side of the same troubles is data/casesLate.ts.
// Sources:
// - the edict of prices, late in 301, death for the seller who asks more, and a barber two denarii a man: the edict,
//   preface and chapter 7.22; blood shed over trifles, and goods that vanished: Lactantius, Deaths of the Persecutors 7.6-7.
// - the coin that was cut lighter in 307 and again after: the coins themselves; prices in Egypt: P. Oxy. 54.3773 and others.
// - councillors in hiding, in the army and among the clergy: Theodosian Code 12.1.10-13 and 16.2.3.
// - the gold and silver of the traders, every fifth year, and children sold for it: Zosimus 2.38; Libanius, Oration 46.22-23.
// - Licinius strangled at Thessalonica after a sworn pardon: Eutropius 10.6; Zosimus 2.28; Socrates 1.4 (who gives a plot).
//   Arius' songs for sailors, millers and travellers: Philostorgius 2.2. The council's 318 fathers and the banquet:
//   Eusebius, Life of Constantine 3.15.
// - Crispus killed at Pola, and Fausta: Ammianus 14.11.20; Zosimus 2.29; Epitome 41.11-12. Their names cut out of the
//   stones: Dessau 708, 710. No reason was given out, and none is given here.
// - 11 May 330: Chronicon Paschale 527-529. The cities stripped for it: Jerome, Chronicle, 330. Bread for those who built there: the same.
// - 337: the baptism in a suburb of Nicomedia, in white, and the death at noon on Pentecost, 22 May: Eusebius, Life of
//   Constantine 4.61-64; at Rome the baths and markets shut, and the people asking for the body: 4.69.
// - gilded statues in Trajan's Forum for senators, asked by the Senate and granted by the emperor: Dessau 1222, 1240, 1257.
import * as fx from './effects';
import { captive } from './captivitas';
import { EVENTS, type EventDef } from './events';
import { fastiOnRails } from './fasti';
import { chain, day, inCity, scene } from './hingeDays';
import { marked } from './hingeMarks';
import { reigningPrinceps } from './court';
import { isChristian } from './religionState';
import { figure, onThrone } from './timeline';
import type { GameState } from './types';
import { addHonour, addOpinion, age, hasHeld, honours, player, rankOf, shortName, yearLabel } from './util';

const rails = (s: GameState) => fastiOnRails(s) && s.era === 'principate';
const constantine = (s: GameState) => rails(s) && ['constantine', 'constantine_y'].some((k) => !!figure(s, k) && onThrone(s, k));
const city = (s: GameState) => rails(s) && inCity(s);
/** A grown man wherever he is, so long as he is free: the camp has a tavern and a market too. */
const anywhere = (s: GameState) => { const pc = player(s); return !!pc?.alive && !pc.exiled && age(s, pc) >= 14 && !captive(s) && s.princepsId !== s.playerId; };
/** The great get letters from the court that summer (engine/annus337.ts); this is for everyone else. */
const smaller = (s: GameState) => !(player(s).senator || rankOf(s, player(s)) >= 3 || (s.player.postsHeld ?? []).length >= 2);

chain('sera', 'The Price of Things', 'hg_as_prices');
scene({
  id: 'hg_as_prices', key: 'sera', n: [1, 6], image: '🧺', title: 'Two Denarii a Man', who: city,
  text: 'Your barber is called Epaphra, and he talks. This morning he has half your chin done, and he has put down the razor in order to have both hands.\n\n"Two denarii! It\'s on the list. Lions are on it, I\'m told, and I\'m on it, barber, two denarii a man, and if I ask for three they cut off my head. My head! For a beard! And do you know what they want for oil? It\'s on the list as well, and there\'s none to be had at that, not in this street, not in the next, you may go and look, you\'d have to go with half a beard. The man who sells it has gone to his sister\'s. So I buy it from the man at the back of the baths, for what he asks, and I put it on your face for two denarii. How many faces is that?"\n\nYou have always paid him four. He knows that you have, and he looks at the door, and he waits for you to say something.',
  choices: [
    { label: 'Pay him two. It is the law.', say: 'He takes it. He finishes the chin without a word, which has not happened before. On the Kalends the shop is shut, and there is a barber two streets off who does not talk, and cuts you', gain: { stress: 3, inf: 1 } },
    { label: 'Leave him four, under the towel.', risk: { p: 0.15, what: 'the next man in the chair has seen it, and wants something to forget it', say: 'The next man in the chair has a long look at the towel. He walks with you as far as your door, and tells you what forgetting costs this year', gain: { money: -250, stress: 5 } }, say: 'He lifts the corner of the towel, and puts it down again, and goes on talking. He tells everyone who sits there that you are a gentleman. He does not say why, and they all work it out', gain: { pop: 2, clients: 1, money: -4 } },
    { label: '"Shut the shop, and come to my house as a friend."', check: { stat: 'intrigue', dc: 8, say: 'He is delighted. He tells the whole street that he is giving up barbering and has a great many friends. A man comes from the prefect\'s office to ask how many', gain: { stress: 4, inf: -2 } }, say: 'A man may give a friend a jar of oil. By the spring he has thirty friends, and shaves them all, and nobody pays him anything, and he has put on weight', gain: { inf: 3, stress: -2 } },
  ],
});
scene({
  id: 'hg_as_nummi', key: 'sera', n: [2, 6], image: '🏺', title: 'The Pot of Fortunatus', who: city,
  text: 'Fortunatus kept the door of the granary for thirty years. He is seventy now, and deaf, and he shouts. He has carried a pot across the city in his arms, and he sits down on your step with it between his feet.\n\n"IT\'S FOR MY GRAVE," he says.\n\nHe has been putting by for a place in a vault on the Appian Way, with a lid and his name. When he began, it cost what a cow costs. Every year he has had nearly enough. In the spring he had it, to the last coin, and he took the pot there, and the man said that these were the new ones, and he would want half as many again. In the summer it was double. He has turned out a few on the step, for you to see. The old ones are as big as an eye. The new ones would go through the ring on your finger.\n\n"YOU KNOW ABOUT MONEY," says Fortunatus. "WHAT DO I DO?"',
  choices: [
    { label: 'Give him silver for the pot, at what it was worth when he began.', say: 'He counts it into his hat, and goes off to the Appian Way as fast as he can walk. You have a pot of small brown coins. He comes back in the evening to tell you that the name is spelled right. All your neighbours hear him', gain: { money: -300, pop: 3, clients: 1 } },
    { label: 'Tell him to buy cloaks with it today, and sell them for the grave.', check: { stat: 'stewardship', dc: 9, say: 'He buys cloaks. So has everyone, and there is moth in his. He gives one of them to you, because you tried', gain: { stress: 6 } }, say: 'He does not see what a grave has to do with cloaks, and you have to shout it, twice. He sells the last of them in December. He has the vault, and the lid, and there is enough left for a good dinner, and he wants you to come', gain: { pop: 2, up: 'stewardship' } },
    { label: 'Tell him to put it back under the bed and wait for better times.', say: 'He thanks you. He carries the whole pot home again. In two years it will buy the lid', gain: { stress: 5 } },
  ],
});
scene({
  id: 'hg_as_runaway', key: 'sera', n: [3, 6], image: '🚪', title: 'The Man Under the Stairs', who: city,
  text: 'The boy went for the broom, and there was a man behind it. He says that his name is Vindicianus. He says that he will go. He does not go. He has a gold ring, and somebody else\'s boots.\n\n"I\'m on the council. At Beneventum. I was. They put the names in a jar, for the tax, and it\'s always the same names. Last year they took the house. This year it\'s my wife\'s house. They hold you to it, do you understand? You can\'t sell. You can\'t leave. My son\'s eight, and they have him on the roll." He stops. He is listening to the street. "There are two of them, with a warrant. They\'ve been to the inn."\n\nHe has thought of the army. He has thought of the Church. He has never held a spear, and he does not know the Lord\'s Prayer. He would like to know which is quicker.',
  choices: [
    { label: 'Leave him there, and send the two men to the Ostian gate.', risk: { p: 0.3, what: 'they come back, with the warrant', say: 'They come back at supper. Whoever hides a councillor owes what he owed, and they have the sum with them. Vindicianus walks out from under the stairs by himself, so that they should not break anything', gain: { money: -900, stress: 8 } }, say: 'They thank you, and go. He is under your stairs for eleven days. In the end he shaves off his beard and walks to Portus, to ask for a ship', gain: { stress: 3, pop: 2 }, mark: ['asRunaway', 1] },
    { label: 'Teach him the prayer, and give him a letter to a priest.', check: { stat: 'learning', dc: 7, say: 'He gets as far as the bread. The priest has had six councillors since the new year, and there is a law about it now. He is civil. He sends for the two men himself', gain: { stress: 5 } }, say: 'He has it by midnight. He says it to the wall, and to the boy, and to the broom. The priest looks at the ring, and at the boots, and asks him if he can keep accounts', gain: { inf: 2, stress: 1 }, mark: ['asRunaway', 2] },
    { label: 'Call the two men in.', say: 'He does not run. He gives the boy the ring, for some reason. One of the men knows his son, it turns out, and tells him all the way down the street how the boy is', gain: { inf: 3, by: [['optimates', 2]], stress: 4 } },
  ],
});
scene({
  id: 'hg_as_gold', key: 'sera', n: [4, 6], image: '🪙', title: 'The Scales in the Market', who: city,
  text: 'Anyone who sells must pay the emperor this year, in gold and silver, and again in five years, and five years after that. They have put up the scales by the fish market. Potamia sells herbs, off a tray. She has been told a gold piece.\n\n"I have never seen one," she says. "What does it look like?" The clerk thinks that she is being funny. She is not. She turns the tray round to show him: rue, mint, a little dill. She sleeps under it when it rains.\n\nThe clerk is tired. He has been hit with a fish already. He has a list, and she is on it, and if she is not there on the Ides they will take her brother, who is nine and can carry things. He says that somebody could stand surety for her, if there was somebody. She looks along the row of people. She has sold you mint, once or twice.',
  choices: [
    { label: 'Pay it.', say: 'You have to show it to her before he puts it in the box. She holds it for a moment by the edges. Then she fills your arms with everything on the tray, and you cannot refuse, and you go through the whole market like that', gain: { money: -100, pop: 3 }, mark: ['asGold', 1] },
    { label: 'Stand surety, and let her pay it off.', risk: { p: 0.4, what: 'she cannot, and they come to you for double', say: 'She pays every week, in small coins, until it freezes in December and nothing grows. They come to you. It is double by then. She had walked to Tibur, to look for thyme under the snow', gain: { money: -200, stress: 5 } }, say: 'She pays every week, in small coins. The clerk begins to put them down before she has reached the table. On the last day he gives her a receipt, and she cannot read it, and has it read to her three times', gain: { pop: 2, clients: 1, dig: 1 }, mark: ['asGold', 1] },
    { label: 'Tell the clerk that the herb-seller on his list died in the spring.', check: { stat: 'intrigue', dc: 10, say: 'He looks at her. She is standing in front of him. "She looks well on it," he says, and writes you down as well, for the trouble', gain: { money: -300, dig: -2 } }, say: 'He looks at her for some time. He is very tired. He takes the pen and draws a line. "The next one," he says', gain: { inf: 2, stress: 1 }, mark: ['asGold', 1] },
    { label: 'It is not your tax.', say: 'You walk on. On the Ides you go another way, by the river, and tell yourself that it is shorter', gain: { stress: 7 } },
  ],
});
const herbs = (s: GameState) => city(s) && !!marked(s, 'asGold');
scene({
  id: 'hg_as_gold_again', key: 'sera', n: [5, 6], image: '🪙', title: 'The Woman With the Shop', who: herbs,
  text: 'The scales are out again by the fish market. A stout woman takes you by the elbow. It is Potamia, who used to have the tray. She has a shop now, with a door, and nine sorts of ointment, and her brother is as tall as a post. She has you sitting on her best stool before you have remembered her name.\n\n"They\'ve got me down for six," she says. "Six! I laughed. I\'ve got it, too, it\'s in the flour." She has not brought you here for that. There is a boy at the back of the shop, folding papers. He is the coppersmith\'s, from across the way, and the coppersmith has been told two, and has none. The boy is for sale from tomorrow. "You did it for me," says Potamia. "I can do one of the two."',
  choices: [
    { label: 'Do the other.', say: 'She has the flour jar down before you have finished speaking. The coppersmith comes over with his apron on, and cannot say anything, and hits the doorpost with his hand several times', gain: { money: -100, pop: 3, dig: 2 } },
    { label: 'Go to the collector, and have the coppersmith\'s two made one.', check: { stat: 'oratory', dc: 9, say: 'The collector has heard eleven speeches since the morning, and two of them were better. Potamia pays the second one herself, and she says that it does not matter, and she does not ask you to sit down again', gain: { dig: -1, stress: 4 } }, say: 'You tell him that a man who has sold his boy will be no use to the emperor in five years\' time. He has not thought of it in that way. He writes a one', gain: { inf: 3, pop: 2, up: 'oratory' } },
    { label: 'Tell her that you can\'t do it every time.', say: '"No," she says. "Nobody can." She means it. She gives you a jar of something for your knees, and goes across to the dealer that evening to see what he would take', gain: { stress: 5 } },
  ],
});

chain('nomina', 'Names on a Stone', 'hg_as_sailor');
const pagan = (s: GameState) => constantine(s) && anywhere(s) && !isChristian(s);
scene({
  id: 'hg_as_sailor', key: 'nomina', n: [1, 3], image: '🍷', title: 'What They Sing at Nicomedia', who: pagan,
  text: (s) => `There is a man in the tavern${s.player.soldier ? ' outside the camp gate' : ''} who has come straight from Nicomedia, and he has not paid for a drink yet. His name is Zosimus. He does not stop for breath.\n\nLicinius is dead! No, listen. Licinius, who had half the world last summer. His wife went out to Constantine's tent, she is Constantine's own sister, and got him his life. On oath! He was to live at Thessalonica and grow fat. So they have strangled him. Why? He was plotting. With whom? With the Goths. Who says so? "Well," says Zosimus, "they do."\n\nThat's not all. The emperor has had three hundred bishops to stay. They came by the post, there's not a mule left in Asia. Some of them have one eye. They have been shut up all summer in a lake town called Nicaea, to settle if the Son is as old as the Father, and nobody in the harbour talks of anything else. You ask the man for a loaf, and he tells you that there was a time when He was not! "There's a song about it," says Zosimus. He gets up on the bench. The whole tavern is looking at you, because you are the one who asked.`,
  choices: [
    { label: 'Get up beside him, and learn the song.', say: 'It has a very good tune. By the tenth cup the whole house has it, and not one of you knows what it means. It is some weeks before a man takes you aside, and tells you that the bishops voted against it', gain: { pop: 2, stress: -4 } },
    { label: 'Ask him about the oath.', risk: { p: 0.2, what: 'someone at the next table is listening', say: 'He begins to tell you. He has it from a groom who was at the door. Then he sees who is at the next table, and says that he must be getting on, and leaves you there with your question', gain: { stress: 7, inf: -2 } }, say: 'He sits down. He is a different man, sitting down. He had carried horses for Licinius, he says, and been paid. "She had it in writing," he says. "The sister. I expect she\'s got it still."', gain: { up: 'intrigue', stress: 1 }, mark: ['asOath', 1] },
    { label: 'Ask him what wheat costs at Nicomedia.', say: 'It is the only thing that he has not got ready. But he knows, and it is dear, with three hundred bishops. There is a corn dealer in the corner. He stands you both a jug, and asks you quietly to go on asking', gain: { money: 60, inf: 1 } },
  ],
});
scene({
  id: 'hg_as_chisel', key: 'nomina', n: [2, 3], image: '🧱', title: 'The Mason Who Could Not Read', who: (s) => constantine(s) && anywhere(s),
  text: (s) => `${s.player.soldier ? 'The stone stands by the headquarters steps' : 'The stone stands at the corner of the market'}, and you have gone by it for years. To our lord Crispus, most noble Caesar, son of Constantine: he won the sea fight, and everybody liked him. In the spring his father had him killed, at Pola. No one was told why. Now the empress Fausta is dead too, in a bath that was made too hot, and no one is told why that was either. The order is that the names come off.\n\nThe mason is up a ladder, with a lantern. He is called Restitutus. "You," he says. "Can you read? I can't. I do leaves. I do leaves and dolphins. They've given me a paper, and I've got it wrong way up for all I know. If I take off the wrong one, that's the emperor's, and then it's me." He puts his thumb on the stone. "Is it this one? It's this long one, isn't it? Only tell me where he starts."\n\n${marked(s, 'asOath') ? 'You think of the sister of Constantine, who had it in writing. ' : ''}He has a boy with him, to sweep up. He has been calling the boy Crispus.`,
  choices: [
    { label: 'Show him where it starts and where it stops.', say: 'It takes him an hour. It is six letters and a title. He asks you what the next word is, and you tell him that it says "son", and he takes that off too, to be safe. In the morning there is a white hollow, with a name on each side of it', gain: { stress: 5, inf: 2 }, mark: ['asName', 1] },
    { label: 'Tell him to cut it shallow.', risk: { p: 0.25, what: 'the overseer runs his hand over it', say: 'The overseer comes with a lamp of his own, and runs his hand over the place, and has it done again, a finger deep. He asks who was holding the paper', gain: { stress: 8, inf: -4 } }, say: 'He looks down at you. He goes at it very gently, as if it were a leaf. From the road there is nothing there. If you come close, in the evening, with the sun along it, there is', gain: { dig: 3, stress: 3 }, mark: ['asName', 2] },
    { label: '"I can\'t read either."', check: { stat: 'intrigue', dc: 7, say: 'He looks at the ink on your fingers. He does not say anything. He goes to work at the wrong end, and you have to call out to him', gain: { stress: 7, dig: -1 } }, say: '"No," he says. "Nor can anyone, tonight. I\'ve asked nine people." He sits down on the ladder to wait for the light', gain: { stress: 2 } },
  ],
});
scene({
  id: 'hg_as_baths', key: 'nomina', n: [3, 3], image: '⚱', title: 'The Baths Are Shut', who: (s) => rails(s) && inCity(s) && smaller(s),
  text: (s) => `The baths are shut. So is the meat market, and people are standing about in the road with their towels, very angry, and some of them crying. Constantine is dead. He was at Nicomedia, on his way to fight the Persians, and it was his stomach. He had himself baptised at the end of it, by a bishop, in a house in the suburbs. When he had been put into white he would not have the purple on him again. He died on the day of Pentecost, about noon.\n\n"Five and twenty years," says a woman with a goose. "I was in short frocks." He had been here three times, and the last time they threw stones at his statue; but he is theirs, it now appears, and they want him. He is to be buried in that other city, the new one. A crowd is making up to go to the prefect and ask for the body. ${marked(s, 'asName') === 2 ? 'Restitutus the mason is in it. He nods to you across the heads, and draws a letter in the air with one finger. You can still read it, he says, when he is near enough. He goes and looks at it.' : marked(s, 'asName') === 1 ? 'Restitutus the mason is in it. "They\'ll want names taken off again," he says to you. "They always do, after. I had better find someone who reads."' : 'Somebody has made a picture of him, sitting up in heaven, and they are carrying it upside down.'}`,
  choices: [
    { label: 'Go with them, and shout.', say: 'You shout for an hour under the prefect\'s window. A clerk writes it all down. It is sent, and it is read out, too, at Constantinople, before the coffin. They bury him there', gain: { pop: 3, stress: -2 } },
    { label: 'Ask what is to become of the three boys, and the nephews.', check: { stat: 'intrigue', dc: 8, say: 'You ask it too loudly. The woman with the goose says that there will be time for that. People move a little away from you', gain: { pop: -2, stress: 3 } }, say: 'A groom of the post tells you, behind the bakery. Three sons and two nephews have been given a piece each. He has carried letters between all five of them. He is selling his horse, he says, and going to live with his mother until it is over', gain: { inf: 3, up: 'intrigue' } },
    { label: 'Pay the bath-man to open the small door.', say: 'You have the hot room all to yourself. You can hear them going by outside for a long time. The water has not been changed', gain: { money: -20, health: 1, pop: -2, stress: -5 } },
  ],
});

chain('via_nova', 'The New City', 'hg_as_leaving');
const small = (s: GameState) => constantine(s) && inCity(s) && !player(s).senator;
scene({
  id: 'hg_as_leaving', key: 'via_nova', n: [1, 1], image: '⛵', title: 'Vibia Sells Her Bed', who: small,
  text: (s) => `The people upstairs across the street are going to live in the new city. Everything they have is on the pavement: a bed, a loom, five children, a hen.\n\nIt was opened on the eleventh of May, with games in the hippodrome, and a gold Constantine driven round in a chariot, holding a little gold Fortune. There are statues from everywhere, whole cities have been left with nothing but feet. Vibia has all this from her husband, who has it from a man at the harbour. He is a plasterer. "They can't build it fast enough," she says. "And they give you bread if you have a house there. For nothing! For ever! As they do here, and the walls are new, and nobody has ever died in them." She has said it so often that she has begun to believe it. Then she says, not so loud, that her mother is staying.${marked(s, 'asRunaway') ? `\n\nA man with a grey beard is helping to lift the loom. He has the passage money for all of them in a belt, and he keeps his head down when the watch goes by. ${marked(s, 'asRunaway') === 2 ? 'He is a deacon now, and keeps the ship\'s accounts. He was once under your stairs, and could not get past the bread.' : 'He is a ship\'s clerk now. He was once under your stairs, for eleven days.'} "They've no council there yet," says Vindicianus. "I asked."` : ''}\n\nShe wants a hundred for the bed. She wants someone to look in on the mother.`,
  choices: [
    { label: 'Buy the bed, and look in on the mother.', say: 'She is on the fourth floor, and she is eighty, and has opinions. You go up on market days. Vibia sends a letter in the second year, written by somebody else. The walls have cracked, and it is cold, and they get the bread. The old woman makes you read it until she has it by heart', gain: { money: -100, pop: 2, clients: 1 } },
    { label: 'Tell her what a new city is like in its first winter.', check: { stat: 'oratory', dc: 9, say: 'You tell her about the mud, and the wind off the Black Sea. She hears you out. Then she calls the children, and counts them, and goes', gain: { stress: 3 } }, say: 'She sits down on the bed, there in the road. She asks her husband if there is a roof on it. He says that he is going there in order to put the roof on it. It is a long evening, and people lean out of the windows, and at the end of it the hen is carried back upstairs. He goes by himself. He sends money', gain: { pop: 2, up: 'oratory' } },
    { label: 'Put money into the ship, and what the plasterer can carry.', risk: { p: 0.35, what: 'the cargo is lost in the straits', say: 'They all get there. The marble dust went over the side off Abydos, to keep the ship up, and your money with it', gain: { money: -400, stress: 5 } }, need: (s2) => (s2.player.money < 400 ? 'You need 400 denarii.' : null), say: 'There is nothing in that city that does not have to be plastered. He sells it all on the quay, by the bucket, and sends you your share before he has found somewhere to sleep', gain: { money: 450 } },
  ],
});
scene({
  id: 'hg_as_bound', key: 'sera', n: [6, 6], image: '⛓', title: 'She Will Not Go Back', who: small,
  text: 'A girl is standing in your doorway with a child on her hip and her chin up. She does not ask to come in. She says that you had better hear it from her.\n\n"I\'m Quieta. I\'m off Volusius\' land, at Fundi. I was born there. So was my mother. It was all right, you paid your third, and if you didn\'t like it you went to the next man. Now there\'s a law. We\'re written down with the cows. My husband said that he would sooner be dead, he said it in front of the steward, and so they put irons on him, because he was thinking of it." She moves the child to the other side. "So he can\'t run. So I have. I can weave. I can cook, a bit. I\'m not asking for anything for nothing. And if you take me in and he finds out, you have to give me back and pay for me, I\'ll tell you that now, because the last people said that I had tricked them."',
  choices: [
    { label: 'Take her in.', risk: { p: 0.35, what: 'the steward finds her: she goes back, and you pay her tax', say: 'It is the child who is seen, at the fountain. The steward has a cart with him. She does not make a sound. She has left the loom with the cloth on it, a hand\'s breadth from the end', gain: { money: -300, stress: 8 } }, say: 'She cannot cook. She weaves like an angel. After a year she tells you her real name, and after two a man comes to the door at night, walking oddly, with the marks still on his ankles', gain: { pop: 1, clients: 2, stress: 3 } },
    { label: 'Buy the husband out of his irons.', check: { stat: 'oratory', dc: 9, say: 'Volusius takes the money. He says that it will do for what they owe already. He does not say anything about irons', gain: { money: -500, stress: 5 } }, need: (s) => (s.player.money < 500 ? 'You need 500 denarii.' : null), say: 'Volusius does not want to sell. He says that if he begins he will have nobody. But he has a bad harvest behind him, and he takes it. They go to a farm near Capua, and are written down there, with different cows. She says that the third is a quarter', gain: { money: -500, pop: 3, dig: 3 } },
    { label: 'Give her bread, and tell her where the ships are.', say: 'She takes it. "Ships," she says, and thinks about it. She has never seen one. She goes off down the hill, asking people the way, much too loudly', gain: { stress: 3, money: -5 } },
    { label: 'Send word to Fundi.', say: 'They are two days coming. She has guessed on the first, and she sits on the step and waits for them, and looks at you each time you go in and out. The steward leaves you a ham', gain: { stress: 9, by: [['optimates', 3]] } },
  ],
});

const month = (id: string, at: [number, number], ids: (s: GameState) => string[], news?: string, ready = rails): void => day({ id, at, late: 2, ready: (s) => ready(s) && !s.pending.length, scenes: ids, ...(news ? { news: () => news } : {}) });
const when = (id: string, who: (s: GameState) => boolean) => (s: GameState) => (who(s) ? [id] : []);
month('as_prices', [302, 1], when('hg_as_prices', city));
month('as_nummi', [309, 9], when('hg_as_nummi', city));
month('as_runaway', [319, 2], when('hg_as_runaway', city));
month('as_gold', [321, 9], when('hg_as_gold', city), 'It is the first of the fifth years. Everyone who buys and sells, down to the cobblers and the women on the corners, has to bring the emperor gold and silver, and there is a good deal of weeping in the markets.');
month('as_gold_again', [331, 9], when('hg_as_gold_again', herbs));
month('as_bound', [333, 3], when('hg_as_bound', small), 'The emperor has made a law about tenants. They belong to the farm that they are written down with. A man who has another man\'s tenant must send him home, and a tenant who thinks of running may be put in irons.', constantine);
// the news of 325 to 337 reaches everyone, whatever he believes. It does not wait for the desk to be clear.
day({ id: 'as_sailor', at: [325, 7], late: 1, ready: constantine, scenes: when('hg_as_sailor', pagan),
  news: () => 'Licinius, who had the East until last year, has been strangled at Thessalonica. Constantine had promised him his life, on oath, for his sister\'s sake. It is given out that he was plotting. Three hundred bishops have been at Nicaea all the summer, at the emperor\'s expense, to settle if the Son is as old as the Father. He is.' });
day({ id: 'as_crispus', at: [326, 4], ready: constantine, scenes: () => [],
  news: () => 'Crispus Caesar, the emperor\'s eldest son, who beat the fleet of Licinius in the straits two years ago, has been put to death at Pola by his father\'s order. No reason has been given. People have stopped saying his name in the middle of sentences.' });
day({ id: 'as_chisel', at: [326, 8], late: 1, ready: constantine, scenes: when('hg_as_chisel', anywhere),
  news: () => 'The empress Fausta is dead, in a bath that was made too hot. Her name is to come off the stones, with that of Crispus. No reason has been given for that either.' });
day({ id: 'as_leaving', at: [330, 5], late: 1, ready: constantine, scenes: when('hg_as_leaving', small),
  news: (s) => (s.flags.novaRoma ? undefined : 'On the eleventh of May the emperor opened his new city on the Bosporus, with games, and called it by his own name. It has seven hills, if you count carefully, and a palace, and a circus, and statues from everywhere. Those who build a house there are to have bread for nothing.') });
day({ id: 'as_baths', at: [337, 5], late: 1, ready: (s) => rails(s) && figure(s, 'constantine')?.alive !== true && figure(s, 'constantine_y')?.alive !== true, scenes: when('hg_as_baths', (s) => inCity(s) && smaller(s)) });

// —— the gilded statue in Trajan's Forum: the highest thing that a private man can have, now that only emperors triumph ——
export const FORUM_STATUE = { from: 262, to: 410, opinion: 45, dignitas: 150, gilt: 8000 } as const;
/** Senators have no armies after Gallienus: it is the consul and the prefect of the City who are set up there. */
export function forumStatueMonthly(s: GameState): void {
  const pc = player(s), pr = reigningPrinceps(s);
  if (s.year < FORUM_STATUE.from || s.year > FORUM_STATUE.to || s.gameOver || s.pending.length || !pr || pr.id === s.playerId || pr.opinion < FORUM_STATUE.opinion) return;
  if (!pc.senator || !inCity(s) || pc.dignitas < FORUM_STATUE.dignitas || honours(s) || s.flags[`statueAsked_${s.playerId}`]) return;
  if (!hasHeld(pc, 'consul') && !(s.player.postsHeld ?? []).includes('praef_urbi')) return;
  s.flags[`statueAsked_${s.playerId}`] = 1;
  s.pending.push({ eventId: 'forum_statue', ctx: {} });
}
const put = (s: GameState, how: string): void => { addHonour(s); s.families[s.playerFamilyId].prestige += 4; s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} was given a ${how} statue in the Forum of Trajan.`); };
const forumStatue: EventDef = {
  id: 'forum_statue', image: '🏛', title: () => 'A Place in Trajan’s Forum',
  valid: (s) => !!player(s).senator && !!reigningPrinceps(s),
  text: () => 'The Senate has asked the emperor if you may have a statue, and the emperor has said yes. It is to stand in the Forum of Trajan, among the generals and the men who wrote books, and it is to be gilded.\n\nLampadius, who has charge of the statues, takes you to see the place. He is an exact man, and he has walked round it with a string. There is not much room. On your left you will have a prefect of the City who wrote verses. On your right is a general of Marcus\' time, whose family has died out, and whose head comes off. "It is done a good deal," says Lampadius. He lifts it down, to show you. It leaves a very neat hole. "The body is excellent. One would save the bronze. One would have more for the gold."\n\nThe Senate pays for the statue. It does not pay for the gilding, and he mentions this last.',
  options: [
    { label: 'A new one, and gild it yourself.', hint: () => `−${FORUM_STATUE.gilt.toLocaleString('en-US')} denarii; dignitas +25, popularity +4; house prestige +4`, blocked: (s) => (s.player.money < FORUM_STATUE.gilt ? `You need ${FORUM_STATUE.gilt.toLocaleString('en-US')} denarii.` : null),
      effect: (s) => { put(s, 'gilded'); return fx.join('They unveil it in the morning, when the sun gets over the library roof, and for some time nobody can look at it. Your name is on the base, and all your offices, and the emperor\'s consent. Your nose is not like that. Everybody who knows you says that it is', fx.money(s, -FORUM_STATUE.gilt), fx.dignitas(s, 25), fx.popularity(s, 4)); } },
    { label: 'Your head, on the general.', hint: () => 'Dignitas +18; house prestige +4; 30%: someone remembers the general (popularity −4)',
      effect: (s) => { put(s, 'gilded'); const seen = fx.roll(s, 0.3); return fx.join(seen ? 'You have never had such shoulders. At the unveiling an old schoolmaster asks, in a carrying voice, what has been done with Pontius Laelianus, and tells the whole Forum who he was' : 'You have never had such shoulders. Lampadius puts the general\'s head on a shelf, with the others, and writes a number on it', fx.dignitas(s, 18), seen ? fx.popularity(s, -4) : ''); } },
    { label: 'Ask that it be bronze, and the gold go to the poor.', hint: () => 'Dignitas +15, popularity +10; house prestige +4; the emperor\'s opinion −4 (he had said gold)',
      effect: (s) => { put(s, 'bronze'); const p = reigningPrinceps(s); if (p) addOpinion(p, -4, 'You sent back his gold'); return fx.join('They queue for it from the basilica to the column, and hardly anybody looks up. The emperor had said gold. He is told that you know better', fx.dignitas(s, 15), fx.popularity(s, 10), 'the emperor\'s opinion −4'); } },
  ],
};
Object.assign(EVENTS, { forum_statue: forumStatue });
