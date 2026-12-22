// What men talk of between the last Severi and the Tetrarchs (R541c): emperors made in camps, silver in the ground, coin
// that rubs off, corn and beasts taken for the army, walls, and the soldier at the next table. Lent to data/talk.ts.
import type { Ask, TableScene, Topic } from './talk';

export const TALK_THIRD: Topic[] = [
  { id: 'tn_son', like: 'son', from: 236, to: 312, open: (f) => ({ all: `"${f.son} does not want to be a senator," he says. "He told me so at breakfast, with his mouth full. He says that a senator is a man who pays. He has seen a centurion ride through our gate, eat our ham, choose himself a horse, and be thanked. He wishes to be that. My father read Plato with me in this room."` }),
    ans: () => [
      ['frank', '"He has good eyes, that boy."', '"He has. I should have liked him to use them on Plato." But he is a little proud, and tells you what the boy said about the ham.', '"He has my eyes," the father says. "I have learned not to say what I see."'],
      ['wry', '"Tell him that emperors begin as centurions, and what they end as."', '"I did. I went through the last six. He asked if any of them had been hungry." He shakes his head, laughing.', '"Do you want him to be overheard?" he says. He gets up and looks down the passage.'],
      ['kind', '"Read him the fighting first. There is a good deal of it in Homer."', '"I had begun at the wrong end," he says slowly. He takes down the roll. You leave the two of them with the ships.', '"He knows Homer," he says. "He says that Achilles was not paid either."'],
    ] },
  { id: 'tn_wife', like: 'wife_first', from: 236, to: 312, open: (f) => ({ all: `${f.wife} has earth on her hands when she receives you, and does not explain it. After a time she laughs and gives it up. "It is the dinner service," she says. "He buried it by the pear tree, and then he could not sleep because the gardener had seen him. So I have moved it. Now he cannot sleep because I shall not tell him where. If I should die, somebody ought to know. Shall I tell you?"` }),
    ans: () => [
      ['kind', '"Tell your daughter, or your priest. Not a guest."', '"That was the right answer," she says. "I should have told you that it was under the well." She washes her hands, and has you to dinner off the clay.', '"I see," she says. "You would rather not be asked." It had not been a joke after all.'],
      ['wry', '"I shall send my gardener to look for it."', '"He would need a long spade," she says. She is in high spirits for the rest of your visit, and looks once out of the window, and then you both know.', '"That is what the last one said," she says. "He came back with nine others and a warrant."'],
      ['frank', '"Eat off it. It is safest in use."', '"My mother would have said that," she says. "Then we would have had it for a year, and they would have had it for ever." But two spoons came back to the table that week.', '"You have not had soldiers in your house, I think," she says.'],
    ] },
  { id: 'tn_office', like: 'office', from: 236, to: 300, open: (f) => ({ all: `He is ${f.office} this year. The letter of appointment is on the table, with a seal on it as big as an egg. "It is from the one before," he says. "I wrote to ask if it still holds. By the time my letter had got there he was dead as well. I have the robe. I have the attendants. I go on, and nobody has told me not to. I sometimes think that that is all that any of them did."` }),
    ans: () => [
      ['wry', '"I would not write again."', '"No," he says. "They might answer." He turns the letter over, so that the seal is underneath, and seems easier.', '"You find it amusing," he says. "I signed for a province\'s corn this morning. With what right?"'],
      ['firm', '"The corn still has to come in. Somebody has to sign."', '"That is what I say to myself at about the fourth hour of the night," he says. "It sounds much better when you say it."', '"So said the governor of Africa," he answers. "They made him sign for a purple cloak."'],
      ['kind', '"Your people are lucky that you go on."', 'He is not used to it. He fusses with the seal. "They bring me eggs," he says. "It is the one thing that they never brought to the last man."', '"I should like to be thanked for something else than for not running away."'],
    ] },
  { id: 'tn_silver', from: 238, to: 285, open: () => ({ all: `"I have dug up my father," he says. You must have shown something, because he holds up his hands. "His money! He told me when he was dying: the third vine from the wall. There were four hundred pieces with Severus on them, and there is silver in them. You can hear it. I sat in the dirt dropping them on a stone. I did not want to spend one. I put them all back, and mine on top, for my own boy to find."` }),
    ans: () => [
      ['frank', '"And if he does not know which vine?"', '"I have told him," he says. Then he says: "I told him that it was the third." He goes rather quickly to the door, and calls for the boy.', '"Then some ploughman will hear it," he says, "in a thousand years." He is offended.'],
      ['wry', '"Do not tell me which wall."', '"There are four," he says, delighted. "And a good many vines." He pours you the better wine.', '"I have told you too much already," he says. He laughs at it, but afterwards you see his bailiff walk you all the way to the road.'],
      ['kind', '"He will drop them on a stone as well."', '"Yes," he says. "That was what I thought of, sitting there. That it would be the same sound."', '"If he is let live here," he says. "If there is a here."'],
    ] },
  { id: 'tn_requisition', from: 245, to: 312, open: () => ({ all: `"They have been," he says. His courtyard looks as though a flood had gone through it. "Forty mules for the army, and the carts, and a receipt. I have a drawer full of receipts. I am owed by five emperors. The officer was perfectly civil. He told me that he had been a farmer himself, near Sirmium, and that they had come to him one day for forty mules."` }),
    ans: () => [
      ['wry', '"Keep the receipts. It is a better collection than most."', '"My wife has lined the hen-house with them," he says. "The hens are laying under Gordian." He is quite himself again.', '"I have nothing to plough with," he says. "I do not find that I can laugh in a straight line."'],
      ['kind', '"I have four mules eating their heads off. Take two."', 'He does not say anything. He goes out, and you hear him telling somebody to clean the stable. "Two," he says when he comes back. "I will give you a receipt."', '"I could not feed them," he says. "They had the hay as well."', 'owe'],
      ['firm', '"The army cannot walk to the Danube carrying its own bread."', '"No," he says. "I looked at their boots. I gave him the ham without being asked. I have not told anyone that."', '"They were not going to the Danube," he says. "They were going to Milan to make somebody emperor."'],
    ] },
  { id: 'tn_portrait', from: 236, to: 284, open: () => ({ all: `He is standing before a painting of a family. There is a man in the middle, in armour, and no face. "The sculptors cannot keep up," he says, "so we have gone over to paint. The painter leaves the face until it is needed. He has a man in the prefect's office who tells him. He came running on the Ides with his pots, and got the beard done, and then a boy put his head in at the window and said: it is the other one."` }),
    ans: () => [
      ['wry', '"Is the beard still right?"', '"They all have the beard," he says. "It is short, and rather worried. He says that he could not make a living otherwise."', '"The beard," he says, "is what the last man to laugh in this room was asked about."'],
      ['frank', '"I could not tell you the name of the present one."', 'He looks at you with real affection. "Nor I," he says. "I thought that it was only me. I had to look at a coin, and I could not read it."', '"Then go and learn it," he says sharply, "before you go down that street."'],
      ['firm', '"Leave it blank, and bow to the armour."', '"You know," he says, "I believe that is what we have been doing." He puts the cloth back over it with some respect.', '"That would be noticed," he says. "They notice what is not there."'],
    ] },
  { id: 'tn_soldier', from: 236, to: 312, open: () => ({ all: `There is a soldier asleep in his dining room. He has his boots on, and they are on the couch. "He was sent to me by the billeting officer in the spring," says your host in a low voice. "He is from the Danube. He speaks to nobody. He has eaten the peacocks. But a week ago there were men in the lane with clubs, and he went out to them in his shirt. I have been wondering since then if I should have had him painted."` }),
    ans: () => [
      ['kind', '"What is his name?"', '"I do not know," says your host. It upsets him. The next time that you call the soldier has a name, and a cushion under his boots.', '"One does not ask," he says. "They think that it is for a complaint."'],
      ['wry', '"How were the peacocks?"', '"He said that they were dry." It turns out that he had thought so, too, for years, and had never dared to say it.', '"They were my wife\'s," he says. She has come in behind you.'],
      ['frank', '"I should be afraid of the day when his pay does not come."', '"So am I. I have put a year of it by, in the wall." He looks round. "It is much cheaper than peacocks," he says.', '"It is not him that I am afraid of," he says. "It is that I have begun to sleep well."', 'know'],
    ] },
  { id: 'tn_empty', from: 251, to: 275, open: () => ({ all: `You notice the shutters on your way up the hill. Half of them are closed. "The Valerii went in the summer," he says. "It began with a servant. The house next to that has been standing open since April, and the lamp in the passage was burning for two nights after. I saw it from here. I ought to have gone over. The doctors say that one should not breathe near the door."` }),
    ans: () => [
      ['frank', '"I should not have gone either."', '"Thank you," he says. After that neither of you speaks for a time. You both look at the shutters.', '"Perhaps not," he says, "but you did not see the lamp."'],
      ['kind', '"Come with me now. We can at least shut the door."', 'He fetches his cloak. It does not take long. There was a cat inside, very thin, and he carries it home under his arm and does not discuss it.', '"There is nothing in there now that minds a draught," he says.'],
      ['firm', '"The city has been emptier than this, and filled again."', '"Has it?" he says. "When?" You tell him about the Gauls. He listens like a child who is being told that it was only the wind.', '"With whom?" he says. He is looking at the hill.'],
    ] },
  { id: 'tn_wall', like: 'old', from: 271, to: 282, open: () => ({ all: `He is very old, and he has had his chair carried up to the roof. From there you see it, brick-red, with the scaffolding on it, going round everything. "I was in my prime when we had the thousand years," he says. "There were elephants, and nobody had ever thought of a wall. What for? The wall was on the Danube. They have run it straight through my nephew's vineyard. I come up here every day and watch it coming toward me."` }),
    ans: () => [
      ['kind', '"Tell me about the elephants."', 'He tells you. He tells you about the lions, too, and a pie that he had. He turns the chair, after a while, with its back to the wall.', '"You are humouring me," he says. "But there were thirty-two."'],
      ['frank', '"I am glad of it. I sleep inside it."', '"So do I," he says. "That is what I hold against it. I sleep better."', '"You never knew what it was not to need one," he says.'],
      ['wry', '"They might have gone round the vineyard."', '"They took a tomb, an aqueduct and a pyramid, and built them all in," he says. "They seem to have been in a hurry. My nephew says that one tower has his gatepost in it."', '"They might have gone round the Goths," he says.'],
    ] },
  // ————— at his side —————
  { id: 'tn_f_acclaim', follow: 1, from: 236, to: 284, open: (f) => ({ all: `The House has acclaimed the new emperor. There is a form for it. ${f.he} had to call out with the others, "You are our father and our brother!" twenty times, and "May the gods keep you!" thirty, and a clerk counted. He has lost his voice. On the steps he beckons to you to bend down. "Who was he?" he whispers.` }),
    ans: () => [
      ['frank', '"A general. From the Danube. They say that he can read."', '"Good," whispers your patron. "That will save time."', '"I know that he is from the Danube," he whispers. "They are all from the Danube."'],
      ['wry', '"Our father and our brother."', 'What comes out of him is less a laugh than a sort of creak. He has to sit down on the plinth of somebody who is no longer there.', 'He shakes his head at you, and points with his thumb. The clerk with the tablets is just behind you.'],
      ['kind', 'You give him your scarf, and some honey.', 'He sucks at it all the way home. At the door he can speak again. "I did the other one on the Kalends," he says. "It was the same clerk."', 'He waves it away. He wants the answer, and there is no sweetness in it.'],
    ] },
  { id: 'tn_f_change', follow: 1, from: 252, to: 293, open: (f) => ({ all: `The money-changers have shut. They closed the tables together at the third hour, all along the street, since they will not take the new coin and it is death to refuse it. ${f.he} knocks at a shutter with his stick. "I have known you since you were a boy, Theon," he says to the wood. The wood says that Theon has gone to Ostia. It is Theon's voice.` }),
    ans: () => [
      ['sly', '"Tell him that you have brought old silver."', 'The shutter opens by the width of a nose. By noon three tables in the street are doing business, very quietly, by weight.', '"And if I have not?" he says. "He would never open to me again."'],
      ['firm', '"The prefect ought to open them."', '"With an axe. He has been thinking of it. I should like it to be done with a stick." He goes on knocking, quite patiently, on all of them.', '"The prefect is paid in it," says your patron. "He understands Theon very well."'],
      ['wry', '"Ask what the fare is to Ostia."', '"Theon," says your patron to the wood, "what do they ask now to Ostia?" There is a silence. "It is dreadful," says the wood. The shutter opens.', '"There are women in the street with nothing to buy bread with," he says. He does not find it funny, and he goes on knocking.'],
    ] },
  { id: 'tn_f_road', follow: 1, from: 236, to: 312, open: (f) => ({ all: `People have come in from the country, about forty, with a petition. They sit on the kerb by the temple with their feet in the gutter. The soldiers leave the high road, they say, and come up to the village, because it has warm water. They have asked for help of three governors. If nothing is done they will leave the graves and go. ${f.he} reads it to the end, standing. "It is very well written," he says to you. "What do I say to them?"` }),
    ans: () => [
      ['frank', '"That you will send it on, and that it will do no good."', 'He says just that to them. An old woman gets up and pats him on the arm. They stay two days in his courtyard, and then go home by the back roads.', '"They walked nine days," he says. "I will not tell them that on a kerb."'],
      ['bold', '"Have it cut in stone, and set up where the road turns."', '"In the emperor\'s name," he says. "With his answer. He has not given an answer." He thinks about it. "Most of them cannot read. They would only see that there was one."', '"Every stone on that road is broken," he says.'],
      ['kind', '"Ask them in. They have not eaten."', '"Of course," he says. "Of course. That first." His cook gives notice, and takes it back when he sees them eat.', '"And tomorrow there will be forty others," says your patron. But he has them in.'],
    ] },
];

export const ASKS_THIRD: Ask[] = [
  { id: 'tq_side', from: 236, to: 284, say: () => `"There are two of them now," he says at the door. "One is at Carthage, or it may be Cologne, and one is on his way. I have to send a present to somebody. I have one present. It is a very good cloak-pin. What would you do?"`,
    ans: () => [
      ['"Wait. Pins do not go bad."', '"That is what the pin-maker said," he answers. By the next month there was only one of them, and he sent it. By the month after he wished that he had it back.', 3],
      ['"Send it to the one who is nearer."', '"That is how it is done, I know," he says. "I had been hoping that there was some other way."', 0, 'know'],
      ['"Send it to the troops."', 'He stares at you, and then he begins to nod. It goes to a tribune, for the regiment\'s chest. "I have never had such a letter of thanks," he tells you later. "It had forty marks on it, for forty names."', 2],
    ] },
  { id: 'tq_price', from: 256, to: 301, warm: 0, say: () => `"My father sold your father a horse," he says, "or it was somebody very like him. It was two hundred. I have just given two hundred for a pair of hens. I said to the woman: do you know what that would have bought? She said, yes, sir, a horse. She had had it from her mother. Do you think that it will ever stop?"`,
    ans: () => [
      ['"When they put silver in it again."', '"With whose silver?" he says. Both of you look, without meaning to, at the pear tree.', 2],
      ['"No."', '"Thank you," he says. "Everyone tells me something about the Danube."', 1, 'calm'],
      ['"Keep the hens."', '"I have," he says. "I have put a man to guard them. He wants his wages in eggs."', 3],
    ] },
  { id: 'tq_council', from: 236, to: 312, warm: 5, say: () => `"They have put my brother-in-law on the town council," he says. "At home, in Umbria. They did it while he was in the bath. He has to make good what the town cannot pay, out of his own pocket, and he cannot resign. He has written to ask if I can have him declared a donkey-driver, since they are exempt. Who does one see about that?"`,
    ans: () => [
      ['"I know a man in the prefect\'s office. I will ask him."', '"Would you? He would need a donkey, I suppose," says your host. "He has always been afraid of them."', 4, 'vow:word'],
      ['"Somebody must pay for the town."', '"He has paid for it four times," he says. "He has paid for the same roof." He is not angry. But he does not walk down to the street with you.', -2, 'refused'],
      ['"Tell him to have five children."', '"He has four, and a wife who has read the law as well," he says. "She says that she is not a baker\'s oven."', 2],
    ] },
  { id: 'tq_w_deserter', where: 'follow', from: 236, to: 312, say: (f) => `A young man steps out from behind the fountain as you go by. He has a soldier's hair, and a slave's tunic that is too short for him. "They took me at the vintage, sir," he says to ${f.he}. "I am your tenant's boy, from the mill. I have only come to see my mother." He has a brand on his forearm, not yet healed. There is a patrol at the end of the street.`,
    ans: () => [
      ['You take off your cloak, and give it to him.', 'Your patron goes to meet the patrol, and asks them in some detail the way to a place that he has known all his life. When you look round there is nobody at the fountain.', 4, 'vow:quiet'],
      ['"Go back tonight, before they count. I will write to your tribune."', '"He can write, sir," the boy says doubtfully. "I do not know if he can read." But he goes. In the spring there is a message from the mill that he is alive.', 1],
      ['You look at your patron.', '"I looked at you," says your patron afterwards. "It is a poor business when two grown men stand in the road and look at each other." The boy had already gone.', -2],
    ] },
  { id: 'tq_w_study', where: 'follow', from: 236, to: 312, say: () => `"You read law," he says in the street. "You read it well. And I lie in bed and I think, I am teaching him to sail on a lake, and they are letting out the water. The judge will be a man in a cuirass who wants his lunch. Do you wish to go on? You can say no. I should not take it ill."`,
    ans: () => [
      ['"I will go on. He may want somebody to tell him what the law was."', 'He does not answer until you are at his gate. "Papinian went on, too," he says, "and they killed him. Come at dawn."', 5, 'vow:youth'],
      ['"I should like to learn what the man in the cuirass knows."', '"So you ought," he says. He sends you with a letter to a friend who has a regiment. It says that you are not to be spared.', 2, 'know'],
      ['"I had begun to wonder."', '"Yes," he says. "So had I. We need not decide it today." He walks more slowly than he did.', 0],
    ] },
];

export const TABLE_THIRD: TableScene[] = [
  { id: 'tt_knock', by: 'steward', from: 236, to: 312, open: (n) => `There is a knock at the street door, of the kind that is made with the end of a spear. Nobody at the table moves. ${n.guest} has got his ring off and put it in the fish. "It is an officer and eleven men, master," ${n.steward} tells you. "They have a paper. They say that they are to sleep here, and that something smells good."`,
    ans: (n) => [
      ['You have them brought in to the table.', `They sit on the edges of the couches as if they might break them. The officer turns out to have a voice, and by midnight ${n.other} is teaching him the second part. The ring was found by one of the eleven, who gave it back.`, { popularity: 1, guest: 3, house: 3, money: -60 }],
      ['You have them fed in the kitchen, and well.', `It goes off quietly. They take a ham and one spoon. ${n.guest} says that it was the longest dinner of his life.`, { guest: 1, money: -40 }],
      ['You go out to them, and read the paper through.', `It is for the house across the road. The officer salutes you. You hear the same knock, a little farther off, and nobody at your table can look at the window.`, { dignitas: 1, stress: 3 }],
    ] },
  { id: 'tt_clay', by: 'wife', from: 240, to: 300, open: (n) => `${n.wife} has put the clay plates on the table, for eight, and has set by each of them, very straight, a silver spoon that does not match the next. "The rest is at the menders," she says in a clear voice. ${n.other} looks into his spoon. "Ours is at the menders, too," he says. "It has been there since the Goths."`,
    ans: (n) => [
      ['"I hear that they are very slow this year."', `It goes all round the table. Everybody has something at the menders. ${n.guest} says that his man has a garden. ${n.wife} has not laughed so much for months.`, { wife: 4, guest: 2, stress: -2 }],
      ['"I would sooner have the company than the plate."', `${n.guest} raises his clay cup to you. It is what people say; but they had all rather forgotten that people said it.`, { guest: 3, dignitas: 1 }],
      ['You tell them where it really is.', `There is a pause in which you can hear eight people trying not to have heard. That night ${n.wife} moves it.`, { wife: -4, house: 1 }],
    ] },
];
