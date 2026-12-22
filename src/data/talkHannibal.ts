// What men talk of while Hannibal is in Italy (R541c): sons at the front, farms burnt by order, slaves bought for the
// legions, the women's gold, the price of grain. Lent to data/talk.ts, which holds the talk of every age.
import type { Ask, TableScene, Topic } from './talk';

export const TALK_HANNIBAL: Topic[] = [
  { id: 'hn_son', like: 'son', from: -216, to: -202, open: (f) => ({ all: `There is a row of scratches on his door-post, one over the other. "That is ${f.son}," he says. "He measures himself every morning. They took boys of sixteen after Cannae, and some who were not that. He wants to know if standing on a brick is a lie, when it is for the Republic."` }),
    ans: () => [
      ['frank', '"It is a lie. Take away the brick."', '"I have taken away three," he says. "I shall go on taking them. Thank you. I wanted to hear it in another man\'s voice."', '"You have not had to look at his face," he says.'],
      ['wry', '"Tell him that Hannibal has elephants, and is not impressed by a brick."', 'He laughs, and stops, and listens for the boy on the stairs. "I shall tell him that. He may stay a boy until the autumn on the strength of it."', '"He has asked me already how one kills them," he says. "He has drawn a picture."'],
      ['kind', '"Let him carry your shield round the wall with you. It is something."', '"At night," he says. "Yes. He would like the password." He looks as if someone had moved a stone off him.', '"And then he will want the next thing," he says, "and I shall have shown him the way to it."'],
    ] },
  { id: 'hn_farm', from: -217, to: -203, open: () => ({ all: `"I have burned my own barn," he says. "It was the order. Nothing that he can eat, nothing that he can sleep in. My bailiff held the torch and cried, so I did it myself. It was a good year. You could smell the bread in it for two days."` }),
    ans: () => [
      ['firm', '"Then he went hungry past your gate."', '"They say he went another way," he says. "But he did not eat it. I hold on to that. He did not eat it."', '"He had beef that night," he says. "It was my neighbour\'s. My neighbour did not burn."'],
      ['frank', '"I do not know that I could have done it."', '"No more did I. One finds that the hand goes out by itself, if one looks at something else."', '"Let us hope that you are never asked," he says, rather coldly.'],
      ['kind', '"You will need seed when this is over. I will help you to it."', 'He has to go and look out of the window. "When it is over," he says. "You are the first who has said that to me this month."', '"I was not begging," he says. "I was telling you about a fire."', 'vow:word'],
    ] },
  { id: 'hn_volones', from: -215, to: -207, open: () => ({ all: `"The state has bought my groom," he says. "It buys them for the legions, eight thousand of them, and it will pay us when it can. They ask each man first if he is willing. I was there. He looked at me, and he said that he was willing, in quite a loud voice. Eleven years he has held my stirrup, and I had never heard him say what he wanted."` }),
    ans: () => [
      ['frank', '"I should have been willing, too, in his place."', '"To go to the war?" he says. He thinks about it. "No. That is not what he said yes to, is it?"', '"I treated him very well," he says.'],
      ['wry', '"If he wins you your farm back, you will have to stand up when he comes in."', '"I have been practising," he says. He half rises from the chair, and sits down again. "It is not so hard."', '"I do not find it a matter for jokes. There was no one else to ask. That is what it means."'],
      ['kind', '"Send him something. A good pair of boots."', 'He looks at you. "He has my old ones," he says. "I never thought of new ones." He calls for his writing tablets while you are still there.', '"The state has him now. The state may see to his boots."'],
    ] },
  { id: 'hn_dress', like: 'wife_first', from: -215, to: -202, open: (f) => ({ all: `It is ${f.wife} who receives you. She is in plain grey wool, and has one thin ring. "Half an ounce of gold," she says. "That is what a woman may have, by the law, and nothing with purple in it, and no carriage inside the walls. My husband is out. I walked home from the temple today, behind a mule. The mule had a red blanket. I suppose nobody has passed a law about the mule."` }),
    ans: () => [
      ['wry', '"I will speak to the tribunes about the mule."', '"Do," she says. "I should like to see her in grey." When her husband comes in, she tells him that you are a serious man.', '"It is easy for you to laugh. You are wearing your stripe."'],
      ['firm', '"The gold is paying the rowers."', '"I know what it is paying. I gave mine before there was a law. That is the part that I mind."', '"So I am told," she says, "by everybody who has kept his rings."'],
      ['kind', '"The grey suits you better than purple does the others."', 'It is not a clever thing to say, and she knows it, and she is pleased. "You have practised that," she says. "Do not stop."', '"There is a war," she says, "and I have a glass. Sit down."'],
    ] },
  { id: 'hn_field', from: -211, to: -209, open: () => ({ all: `"Do you know what I bought on the day that he was at the Colline Gate?" he says. "Land. The piece by the Anio, with his tents on it. It came up at auction in the Forum, and I gave what I should have given the year before, and not one as less. My brother-in-law thinks that I am mad. I was so frightened, you see, that I had to do something."` }),
    ans: () => [
      ['frank', '"I was frightened as well. I counted my knives."', '"How many?" he says at once. "I had four, and one was for cheese."', '"I did not hear that you were on the wall," he says.'],
      ['bold', '"I hope that you sent him a bill for the grazing."', 'He slaps the table. He tells it to three people before you have got out of the house, and in each of them it was his own idea.', '"He had ten thousand horse on it. Go and look at it, and then make jokes."'],
      ['firm', '"It did more good than a legion. They heard of it in his camp."', '"Did they?" He sits up. "They say that he put up our own bankers\' tables for auction in his turn, and nobody bid." He is a very happy man for a moment.', '"It is still only a field," he says. "There are holes all over it."'],
    ] },
  { id: 'hn_cannenses', from: -215, to: -204, open: () => ({ all: `"My nephew writes from Sicily," he says. "He got away at Cannae with four thousand others. So they have been sent there to stay until the last Carthaginian is out of Italy. They may not winter in a town. Nobody is to give them a decoration. He is nineteen. He asks me what they ought to have done, and I have had the letter for a month."` }),
    ans: () => [
      ['firm', '"Rome cannot have men think that there is a way back."', '"No," he says heavily. "I voted for it. That is what I shall have to write to him."', '"You have no nephew there," he says. "It is quite a different sentence when one has."'],
      ['frank', '"They ought to have been given a general who knew what he was doing."', '"The general got home," he says. "They thanked him for not despairing. I was one of those who went out to the gate." He folds the letter small.', '"Not so loud," he says. "The door is open."'],
      ['kind', '"Write to him about the dogs, and the harvest. He knows the rest."', '"Do you think so? He did have a dog," he says. He looks for a pen. He has just remembered its name.', '"He asked me a question," he says. "I will not send him a dog for an answer."'],
    ] },
  { id: 'hn_plate', from: -210, to: -204, open: () => ({ all: `The shelf where the silver used to stand is bare, and has been dusted. "The consuls gave theirs first," he says. "Then all of us. There was such a crowd at the table that the clerks could not write it down. I have kept one salt-cellar and the little dish for the gods. We eat off clay, and do you know, I had forgotten that it holds the heat."` }),
    ans: () => [
      ['wry', '"Shall you get it back?"', '"In three payments, they say, when we have won. I have not asked which war." But he is smiling.', '"You think that I ought to have asked?" he says stiffly.'],
      ['frank', '"I kept more than you did."', '"Everyone did," he says. "I have a jug under the bed. I have not told my wife." You are better friends than you were when you came in.', '"Then you had better go home and count it," he says.'],
      ['firm', '"The salt-cellar shines better by itself."', 'He turns it a little to the light. "My grandfather had only that," he says. "We have gone back to where we were rather comfortable."', '"It does look very lonely," he says.'],
    ] },
  { id: 'hn_old', like: 'old', from: -216, to: -203, open: () => ({ all: `He has a helmet on when you come in. It is of a kind that you have only seen on tombs. "They have called up everybody who can stand," he says. "I have the wall from the third tower to the fourth, from midnight. There are six of us, and one can hear. I have not been so well for years. I fell over a goat last night and challenged it."` }),
    ans: () => [
      ['wry', '"Did it have the password?"', '"It said nothing. I let it through. It was one of ours." He laughs until the helmet slips over his eyes.', '"It was a real alarm," he says. "It might have been anybody."'],
      ['kind', '"Let me take your watch one night in three."', '"One in four," he says. "And do not tell the others. We have a bet about who will die up there."', '"I am not to be sat by a fire yet," he says.', 'vow:youth'],
      ['firm', '"I sleep better for knowing who is up there."', 'He says nothing, and does up the strap, which takes him some time. "Third tower to fourth," he says. "He will not come in by there."', '"Then sleep less," he says. "I should not trust to me."'],
    ] },
  { id: 'hn_capua', from: -215, to: -211, open: () => ({ all: `"I had a guest-friend in Capua," he says. "My father had his father. We have the two halves of the same bronze ram. I had a letter from him by a pedlar. He says that it is very pleasant there with the Carthaginians, and that he always thought of me as a brother, and that if the worst comes I should send my girls to him. I do not know if it is treason or the kindest thing that anybody has said to me this year."` }),
    ans: () => [
      ['frank', '"Both. Show it to the praetor yourself."', '"Before the pedlar does. Yes." He takes up his cloak, and then he puts his half of the ram into his bosom, and you see him do it.', '"I showed it to you," he says, "and I begin to be sorry."'],
      ['sly', '"Ask him what the horses are being fed on."', '"In a letter about my girls?" But he is thinking about it. "He would answer that," he says slowly. "He never could hold his tongue about fodder."', '"I will not hang my father\'s friend by his own good nature," he says.', 'know'],
      ['kind', '"Keep the ram. The war will stop one day, and then you will want to know who he was."', 'He turns it over. It has been rubbed almost smooth. "He was afraid of the dark," he says. "We were seven."', '"If I meet him before then," he says, "I shall have to kill him. Have you thought of that?"'],
    ] },
  // ————— at his side —————
  { id: 'hn_f_gate', follow: 1, from: -217, to: -207, open: (f) => ({ all: `A courier has come in, and there are women all round the gate, as there are every day. They do not shout. Each of them has a name, and says it to every man who comes in from the road. ${f.he} goes through them slowly, with his head bare. When you are past, he says: "I could go round by the river. It takes no longer."` }),
    ans: () => [
      ['frank', '"Why do you not?"', '"I was consul\'s legate for some of those names," he says. He walks a little before he goes on. "Write that one down, the last. I shall ask."', '"If you must ask," he says, "you are too young for this work."'],
      ['kind', '"I will learn the names, and ask at the camp."', '"All of them? There are more tomorrow." But next day he gives you a place at the tablets, and a warrant with his seal.', '"And bring them what?" he says. "They have hope now. Be careful with it."', 'vow:word'],
      ['firm', '"They ought to be told to go home."', '"The Senate did tell them. Thirty days, and then no more mourning. They went home, and came back in white." He is not angry with you.', '"By you?" he says.'],
    ] },
  { id: 'hn_f_ships', follow: 1, from: -215, to: -206, open: (f) => ({ all: `${f.he} has a contractor from Ostia before him, very fat, who carries corn for the army in Spain. If a ship is lost in a storm the Treasury bears it, and this year the storms have been terrible. "Nine," says ${f.he} on the way home, "and all nine of them old, and not one sailor drowned. I have never known such a careful sea."` }),
    ans: () => [
      ['bold', '"Then charge him before the people."', '"The other contractors will not like it, and we need their boats." He goes on ten steps. "We shall do it all the same. You will count the planks for me."', '"With what?" he says. "The Senate has asked me already not to notice. The legions have to eat."'],
      ['sly', '"Ask the sailors what they were paid for swimming."', 'He stops dead. "Find me one," he says. "Find me one who is thirsty."', '"I should like once to win by the front door," he says.', 'know'],
      ['wry', '"Perhaps Neptune is a Carthaginian."', '"If he were, he would have wanted full ships," says your patron. It is the first joke that you have heard him make since the spring.', '"There are men in Spain without shoes," he says. You walk the rest of the way in silence.'],
    ] },
  { id: 'hn_f_credit', follow: 1, from: -215, to: -203, open: (f) => ({ all: `The Treasury is empty, and has said so. The praetor asked today who would clothe the army in Spain and be paid when the war is over. Three companies stood up. ${f.he} has gone surety for one of them, and he comes down the steps with an odd look on his face. "I have just lent the Roman people six thousand tunics," he says. "Did I look calm?"` }),
    ans: () => [
      ['kind', '"You looked as if you did it every week."', '"Good. My wife will ask you that. Say it to her just as you said it to me."', '"Every week!" he says faintly.'],
      ['frank', '"No. But nobody else did either."', '"That was what decided me," he says. "I looked along the bench, and I thought, if all of us are green it cannot be the light."', '"You might have told me so before I spoke," he says.'],
      ['wry', '"If we lose, at least nobody will send you the bill."', 'He thinks this through to the end, and his face clears. "It is the soundest investment that I have ever made," he says.', '"If we lose," he says, "do not say that aloud in the street."'],
    ] },
];

export const ASKS_HANNIBAL: Ask[] = [
  { id: 'hq_barn', from: -216, to: -203, warm: 0, say: () => `At the door he stops you with a hand. "The aediles want to know who has corn," he says. "I told them forty measures. It is nearer two hundred. I am not selling it! I have thirty people to feed, and who knows how long. If they ask you what you saw in my house, what did you see?"`,
    ans: () => [
      ['"A man who will take fifty of them to the aediles tomorrow, and say he miscounted."', 'He groans. He sends sixty. For the rest of the year he tells people that you are not to be trusted with a good dinner.', 2, 'dig'],
      ['"I saw your wife, and a very old dog."', '"The gods keep you," he says, and he fills your sleeve with walnuts.', 4, 'vow:quiet'],
      ['"Two hundred measures. I shall say it if I am asked."', '"Then I hope you are not asked," he says. "Mind the step."', -3, 'mocked'],
    ] },
  { id: 'hq_box', from: -216, to: -202, warm: 10, say: () => `He brings a box, no longer than a hand, tied twice over. "I go to the camp on the Ides," he says. "It is the deed of the house, and a letter, and my mother's ring. If you do not hear from me you are to open it. If you do hear from me you are to give it back and not say that I looked like this. Will you have it?"`,
    ans: () => [
      ['"I will have it, and I shall expect to be asked for it."', '"Yes," he says. "Say that again when I go out." You do.', 5, 'vow:word'],
      ['"Give it to the Vestals. They do not go to camp."', '"Four hundred have had the same idea," he says. "They keep a list. I would rather that it was a person."', 0],
      ['"You will be home before the olives."', '"I dare say," he says, and he puts the box back under his arm. He had not wanted to hear that.', -1],
    ] },
  { id: 'hq_ox', from: -217, to: -205, say: () => `"Tell me something," he says at the door. "They reported an ox in the cattle market that went up three pairs of stairs of its own accord and jumped out of the window. The priests have sacrificed for it. There was a rain of stones as well, and a wolf took a sentry's sword. I am an educated man. But I have been going about since then looking up. Do you?"`,
    ans: () => [
      ['"All the time."', 'He is very much relieved. The two of you look up at the lintel together, and then you go.', 2, 'calm'],
      ['"I should like to have heard the neighbours on the second floor."', '"Nobody asked them!" he says. "All that inquiry, and nobody asked them." He laughs, a little too long.', 2],
      ['"If an ox will do it, perhaps the ox had heard the news."', '"That," he says, "is exactly what I was afraid of."', 0, 'know'],
    ] },
  { id: 'hq_w_stone', where: 'follow', from: -216, to: -203, say: (f) => `An old man has been following you since the grain market. He has a mason's apprentice with him, who is carrying a slab. "My boy was in the third legion, at the river," he says to ${f.he}. "He was not among the prisoners. He has not come home. The mason charges by the letter. Do I put that he died, sir, or do I wait?" ${f.he} looks at the slab, and then, for some reason, at you.`,
    ans: () => [
      ['"Put his name. It is true in any case."', 'The old man counts it on his fingers. "Eleven letters," he says. "There is room for the other thing, later." Your patron pays the boy with the slab, and nobody speaks until the corner.', 4],
      ['"Wait until the prisoners are home."', '"That is what his mother says," says the old man. He goes off, and the boy with the slab goes after him. "They will not be ransomed," says your patron. "The House voted on it. You might have remembered."', -1],
      ['You ask him what his son was called.', 'He tells you. He tells you a good deal more. Your patron is late for the praetor, and stands there to the end with his head bare.', 3, 'dig'],
    ] },
  { id: 'hq_w_slow', where: 'follow', from: -217, to: -206, say: () => `"Now you shall tell me what you think," he says, "since you have been looking at my back all day as if you thought something. There are two sorts of men in Rome. One would fight him tomorrow, and the other would sit on a hill and watch him get thin. Which of them carries my papers?"`,
    ans: () => [
      ['"The one on the hill. But I do not like it there."', '"No one likes it there," he says. "That is how one knows that it is the right hill."', 3],
      ['"The one who would fight him."', '"I had two of those last year," says your patron. "They wrote a better hand than you." It takes you a moment to hear it.', 0, 'blunt'],
      ['"The one who carries the papers of whoever has the command."', '"Hm," he says. "You will be consul. I am not sure that I meant it kindly."', 1, 'know'],
    ] },
];

export const TABLE_HANNIBAL: TableScene[] = [
  { id: 'ht_glove', by: 'guest', from: -216, to: -201, open: (n) => `${n.guest} was at the river. He eats with his left hand, and has got quite quick at it. The boy with the dish does not know which side to come from, and has begun to shake. The whole couch is looking at its plates. "It is all right," ${n.guest} says to the boy. "The other one is in Apulia."`,
    ans: (n) => [
      ['You tell the boy to serve him first, from the left, always.', `It is done, and no more is said of it. When he goes ${n.guest} asks the boy's name, and remembers it the next time.`, { guest: 4, dignitas: 1 }],
      ['"What did you do with the ring?"', `There is a dreadful silence, and then ${n.guest} shouts with laughter. "I have been waiting a year for somebody to ask me that," he says. He had it off a dead man's hand, and it was his own.`, { guest: 6, stress: -2 }],
      ['You speak of the price of oil.', `Everyone is very grateful to you, and ${n.guest} looks at you for a moment as he must have looked at the hills when nobody came down from them.`, { guest: -3, house: 2 }],
    ] },
  { id: 'ht_bread', by: 'wife', from: -216, to: -203, open: (n) => `There are beans, and after the beans there is a cake of spelt with one spoonful of honey for nine people. ${n.wife} cuts it herself. She cuts ten. "That one is for Quintus," she says, and puts it on a dish by the lamp. No one asks who that is. Every house has somebody.`,
    ans: (n) => [
      ['You get up, and move the dish to the head of the table.', `${n.wife} does not look at you, but she puts her hand on your sleeve, before company, which she never does. All the others tell their names then, one after another.`, { wife: 6, guest: 2 }],
      ['You drink to him.', `They all drink. ${n.other} says that his was called Quintus as well.`, { wife: 3, house: 3 }],
      ['"The spelt is very good this year."', `"Is it?" says ${n.wife}. In the morning the cake is gone. It was the children, or the mice. She says that it was Quintus.`, { wife: -2 }],
    ] },
];
