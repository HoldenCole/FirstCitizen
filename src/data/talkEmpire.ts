// What men talk of under the Caesars, from Augustus to the Severi (R541c): who is listening, whose friend one is, who may
// dine with whom, what a legacy costs, and what is left for a senator to do. Lent to data/talk.ts.
import type { Ask, TableScene, Topic } from './talk';

export const TALK_EMPIRE: Topic[] = [
  { id: 'en_son', like: 'son', from: -20, to: 235, open: (f) => ({ all: `"I asked ${f.son} what he wants to be," he says. "At his age my grandfather's father wanted to be consul. The boy said: a friend of the freedman who keeps the emperor's petitions. I told him that it was not an office. He told me, quite kindly, that it was the only one."` }),
    ans: () => [
      ['wry', '"Has he said which freedman?"', '"He has a list," says the father. "He has put their birthdays on it." He does not know if he should whip the boy or go into partnership with him.', '"He is a child," he says. "He heard it from somebody, and I have been wondering at which house."'],
      ['frank', '"He is right, and he had better not say so."', '"That is what I told him. I have never before had to teach a boy manners by telling him that he was right."', '"So you think that as well," he says, and sits looking at his hands.'],
      ['kind', '"Send him to the army for a year. A river is a river there."', '"On the Rhine," he says. "Yes. The cold would do him good. They have not many petitions there." You see that it has cheered him.', '"I had only the one," he says. "The others are in the tomb. I will not send him to a river."'],
    ] },
  { id: 'en_daughter', like: 'daughter', from: 9, to: 235, open: (f) => ({ all: `"There are three men asking for ${f.daughter}," he says. "One is rich, and his father sold sponges. One is a Claudius, and sleeps in the afternoon. The third is nobody, but he is quartered beside the Palace, and they say good morning to him by name. My wife has drawn up columns. The law wants her married. The law does not say how one goes to sleep afterwards."` }),
    ans: () => [
      ['frank', '"What does she say?"', '"Do you know," he says after some time, "there is no column for that." He calls through the curtain to have one put in.', '"She says what girls say," he answers. "It is a matter of houses."'],
      ['wry', '"Take the sponges. They will always be wanted."', '"And they are clean," he says. He begins to laugh. "I could put a sponge in the family tomb. My ancestors have had worse beside them."', '"You may joke. You have not been bowed to by the man. He bows from the hips."'],
      ['sly', '"The one beside the Palace. This year."', '"This year. And in five years?" But he makes a mark in the column.', '"Men who are greeted by name there," he says, "are also asked for by name." He draws a line through it.'],
    ] },
  { id: 'en_office', like: 'office', from: -20, to: 235, open: (f) => ({ all: `He is ${f.office} this year. There is a wreath on the door, and he is asleep under it. "I gave my speech of thanks," he says when he has been woken. "Three hours, to Caesar, for having been chosen by the Senate. My father canvassed for a year for this, and lost his voice, and two farms. I had a letter. It said that I had been elected with enthusiasm."` }),
    ans: () => [
      ['wry', '"Whose?"', '"Mine, I think," he says. "I was asked to show some." He feels better. He has not been able to say that to anyone.', '"One does not ask that," he says. His eyes go to the door.'],
      ['kind', '"There is still the work. The roads do not know who chose you."', '"No. There is a bridge," he says. "It has wanted mending for eleven years. I thought that I might just do that, and then go home." He gets out the drawing of it.', '"You are very good," he says wearily. "They read me out what the roads are to cost. It was a letter, too."'],
      ['firm', '"It is an honour all the same."', '"So it is. My mother cried," he says. "She had kept my father\'s chair in the attic."', '"Everybody says so in just that voice," he says.'],
    ] },
  { id: 'en_wife', like: 'wife_first', from: -10, to: 235, open: (f) => ({ all: `${f.wife} is at home, and he is not. "He is at the baths," she says, "being seen not to mind something. I shall tell you, since you will be told. At the last dinner on the Palatine we were put at the fourth table. Last year it was the second. Nobody has said a word. But the fishmonger has asked to be paid."` }),
    ans: () => [
      ['kind', '"I shall dine with you tomorrow, and leave late, by the front door."', 'She holds out her hand to you. "With torches," she says. "A good many torches. The fishmonger lives opposite."', '"To be sorry for us?" she says. "I would rather have the fishmonger."'],
      ['wry', '"The fourth table has the better wine. The second has to watch what it says."', '"That is what I told him," she says. "He says that it was the same wine, and that he was sober." But she is smiling.', '"You were not there," she says. It is quite true.'],
      ['frank', '"What did he say, at the second?"', 'She looks over her shoulder. "That it had been a cold spring," she says. "We have gone through it word by word. We think now that it must have been the spring."', '"If we knew that," she says, "do you suppose that he would be at the baths?"', 'know'],
    ] },
  { id: 'en_informer', from: 14, to: 96, open: () => ({ all: `He takes you out into the garden, and then to the end of the garden, and there he puts you beside the fountain, which is making a great deal of noise. "I want to ask you about my doorkeeper," he says into your ear. "He has bought himself a cloak. It is a better cloak than mine. I have been awake for three nights thinking what I have said in front of that man since the new year."` }),
    ans: () => [
      ['frank', '"What have you said?"', 'He counts it on his fingers. It comes to four remarks about the weather and one about a horse. "The horse," you both say.', '"You ask that very quickly," he says. He moves round to the other side of the fountain.'],
      ['wry', '"Give him a dull winter. They are paid by results."', '"I have never been so dull," he says. "I have told him about my drains. He came back and asked to hear more about them. What does it mean?"', '"You laugh," he says. "They laughed at the house of my cousin."'],
      ['kind', '"Perhaps he has had an aunt die."', '"An aunt," he says. He had not thought of that. You see him try it on, like the cloak. "I could ask after her."', '"There are no aunts," he says. "Not since the spring."', 'calm'],
    ] },
  { id: 'en_dinner_rank', from: 40, to: 235, open: () => ({ all: `"I dined out last night," he says, "with a man whom I will not name. There were three kinds of wine. One for him and for me, one for his smaller friends, and one for his freedmen and ours. The man next to me had mushrooms that you would not give to a pig. We had been at school together. He told me how good they were. I said that mine were good, too. What ought I to have done?"` }),
    ans: () => [
      ['frank', '"Changed plates with him."', 'He goes red. "It was what I thought of," he says, "about the time that they brought the pears." Next week, you hear, he gave a dinner with one wine at it, and drank his freedmen\'s.', '"In another man\'s house? You have a very simple idea of dinners," he says.'],
      ['firm', '"Not gone. And not go again."', '"Then who would sit by him?" he says. "But yes. I have sent to say that I have a stomach. It is true."', '"He has the ear of the Prefect," he says. "It is not only mushrooms."'],
      ['wry', '"Asked for some of the pig\'s."', '"They would have brought it," he says sadly. "It would have come on silver, with a verse." And then he does laugh.', '"I am ashamed of it," he says, "and I was hoping that you would be."'],
    ] },
  { id: 'en_statue', from: 41, to: 235, open: () => ({ all: `There is a bust in his hall with a cloth round its neck, and a man on a stool is working at the face. "That was the last one," says your host. "Marble of that quality is not to be thrown away. If one takes the hair back from the forehead and does something about the mouth, he will make a very fair likeness of the present one. The ears will always be a little large. We say nothing about the ears."` }),
    ans: () => [
      ['wry', '"You might have the next one made with a screw at the neck."', 'The man on the stool says, without turning round, that he has had orders for those. Your host gives him some wine.', '"The next one!" he says. He says it three times on your way to the door, more quietly each time.'],
      ['kind', '"What was he like? You had met him."', 'The chisel stops. "He asked me about my bees," says your host. "He had really read about them. And then he did what he did." He looks at the ears.', '"I do not remember him at all," says your host, very clearly, for the man on the stool.'],
      ['firm', '"He was Caesar. You owe the stone that much."', '"He did owe me some money as well," he says. But he has the shavings swept up, and not thrown in the road.', '"There has been a decree of the House," he says, "and I see that you were not there to hear it."'],
    ] },
  { id: 'en_freedman', from: 20, to: 130, open: () => ({ all: `"I was kept waiting this morning for two hours," he says, "in the anteroom of a man whom my uncle sold. I remember the day. He had a ticket on him. He was quite charming about it. He asked after my uncle, he had read my petition, and he had found the one mistake in it. He has a table of citrus wood that you could sail to Egypt on."` }),
    ans: () => [
      ['frank', '"Was it a bad mistake?"', '"It would have cost me the farm," he says. "He put it right with his own pen. That is what I cannot forgive." He starts to laugh in spite of himself.', '"I did not come to you to have it corrected twice," he says.'],
      ['wry', '"What did your uncle get for him?"', '"Eight hundred. With a Greek grammar thrown in." He thinks. "It was the grammar that did it. We should have kept the grammar."', '"I should not repeat that figure," he says, "if you want anything from Caesar."'],
      ['kind', '"He might have kept you waiting for a week."', '"He might," he says. "He had some cushions brought." After a while he says: "I never brought him a cushion. I was nine. But I never did."', '"So I am to be thankful," he says, "for two hours."'],
    ] },
  { id: 'en_nothing', from: -10, to: 235, open: () => ({ all: `"The House sat for five hours today," he says. "We talked about whether the people of a town in Asia may hold their market on the Nones. There was real passion. Two consulars were not on speaking terms by noon. And at the end the consul read out a letter from Caesar, in which he had settled it the day before."` }),
    ans: () => [
      ['wry', '"Which way did he settle it?"', '"On the Nones," he says. "I spoke for the Nones. You cannot think how pleased I was. I came home and told my wife that I had carried it."', '"Does it matter?" he says. "That is what I am telling you."'],
      ['firm', '"Then speak on something that he has not settled."', '"One did," says your host. "He lives on an island now. It has a very small market." But he sits up straighter while he is saying it.', '"You are young," he says. It is not a compliment.'],
      ['kind', '"The town had five hours of consulars. They will put up a stone."', '"They have. They sent a drawing of it. My name is spelled with a P." He shows you. He is having it hung up.', '"You are being kind," he says, "and I was being serious."'],
    ] },
  // ————— at his side —————
  { id: 'en_f_bow', follow: 1, from: -10, to: 235, open: (f) => ({ all: `A litter comes along the Sacred Way with eight bearers, and the whole street stands against the walls. ${f.he} bows with the rest. So do you. Nothing looks out from the curtains. When it has gone round the corner he is still a little bent. "It was empty," he says. "He sends it round every day at this hour, so that people shall not get out of the habit."` }),
    ans: () => [
      ['wry', '"Did it bow back?"', '"It dipped," says your patron. "I am almost sure that it dipped. Write down that it dipped." He walks better after that.', '"Not in the street," he says between his teeth.'],
      ['frank', '"Then why did you bow?"', '"Because I was not sure until it had gone by," he says. "There, you have the whole of the art of government in one lesson."', '"Because I have a son," he says. "When you have one, ask me again."'],
      ['firm', '"You did it very well. One would have thought that you meant it."', '"I was thinking of my father," he says. "He taught me to do it to temples."', '"I did mean it," he says, rather loudly, and looks to see who is walking behind.'],
    ] },
  { id: 'en_f_recitation', follow: 1, from: -5, to: 180, open: (f) => ({ all: `It is April, and there is a reading every day. You sat for three hours behind ${f.he} while a young man of family read an epic about Theseus. Your patron clapped at the right places. He did it with only two fingers, on the palm. "He is going to ask me what I liked best," he says on the way home. "I was thinking about a drain. What was there?"` }),
    ans: () => [
      ['frank', '"There was a storm. There is always a storm."', '"The storm!" he says. "Excellent." The next day the young man sends him the storm, copied out in purple ink, with six more lines.', '"There were two," he says bitterly. "I did hear that much. Which?"'],
      ['wry', '"The Minotaur. He had so little to say."', 'He has to stop, and hold on to a pillar. "I shall tell him that it was brief," he says at last. "He will be up all night with the word."', '"His uncle has the water-supply," says your patron. "I cannot afford the Minotaur."'],
      ['kind', '"The line about the oar. That was good, really."', '"Was there one?" He makes you say it. He says it over himself. "But that is good," he says. "Poor boy. I wish I had heard it."', '"One line," he says. "In three hours. One could tell him that, I suppose, if one hated him."'],
    ] },
  { id: 'en_f_will', follow: 1, from: 10, to: 235, open: (f) => ({ all: `${f.he} has called on a widow who has no children, as he does on every fifth day. There were eleven others there, all with fruit. She coughed twice, and you could have heard a pin fall. In the street your patron says: "She has buried nine of those who used to come when I began. I believe that it is what keeps her well. Did you see her count us?"` }),
    ans: () => [
      ['frank', '"I saw. She was laughing at us."', '"Of course she was. It is the best house in Rome for conversation. I should go there if she had not an as." He thinks. "Well. I should go on every tenth day."', '"She has four hundred thousand lent out in Asia," he says. "She may laugh."'],
      ['wry', '"What will you do if she leaves it to the fruiterer?"', '"Congratulate him," says your patron. "He has worked harder for it than any of us." He is in good spirits until dinner.', '"Do you know something?" he says, and stands still in the road.'],
      ['kind', '"She was pleased that you remembered her sister."', '"Nobody else had one to remember," he says. "We were all children in the same street, you see. They think that I was being clever."', '"She said so? In front of the others? Good," he says, and you wish that you had not told him.'],
    ] },
];

export const ASKS_EMPIRE: Ask[] = [
  { id: 'eq_letter', from: -20, to: 235, warm: 5, say: () => `"You have a good hand," he says at the door. "I have to thank Caesar for a present. It was a dish of figs. If I write three lines, I am cold. If I write a page, I want something. My secretary has been at it since the Ides, and he has now got in the word 'nectar'. How long would you make it?"`,
    ans: () => [
      ['"As long as it takes to eat one fig."', 'He goes in and measures it. It comes to five lines, and he sends that. He hears later that it was read aloud, and that there was a smile.', 4],
      ['"A page. Everybody else will write a page."', '"Then it will be the eleventh page of the morning," he says. "Yes. That is safest." He looks rather sad about it.', 1],
      ['"I should send him some of your own."', '"As if his were not good?" he says, turning pale. You can see that he will not sleep.', -2, 'mocked'],
    ] },
  { id: 'eq_witness', from: 14, to: 96, say: () => `He has his hand on the bolt, and does not draw it. "A man will come to see you," he says. "Very polite. He will ask if you were here on the evening of my birthday, and whether there was a toast. There was a toast. You will remember what the toast was." He has gone quite grey. "Will you?"`,
    ans: () => [
      ['"It was to your health. I proposed it."', 'He lets the bolt go. "So you did," he says. "I had forgotten that it was you." It was not. He sends you, at the Saturnalia, the best knife that you have ever owned, and no letter.', 6, 'vow:quiet'],
      ['"I left before the wine came in."', '"Did you?" he says. "Yes. I believe that you did. I hope that you had a good walk home."', -3, 'refused'],
      ['"What was the toast?"', '"That is better not said a second time," he says. He tells you, all the same. It was a small joke about a horse.', 1, 'know'],
    ] },
  { id: 'eq_order', from: 0, to: 235, warm: 0, say: () => `"There is a man I want to have to dinner," he says, "and I do not know if I can. He is my own freedman. He is worth three of me. He knows more about Homer than anyone at my table, and he once sat up with me for eleven nights. But there will be a consular there. Where do I put him?"`,
    ans: () => [
      ['"Beside you."', '"Beside me," he says, and breathes out. The consular talked to nobody else the whole evening. It was about Homer, and he has asked for the man\'s address.', 4],
      ['"Give two dinners."', '"That is what everybody does," he says. "I did it last year. He thanked me for the second one so very nicely."', 0],
      ['"At the bottom of the third couch, and send him the good wine."', '"So that he knows, and the others do not have to," he says. "You ought to be in the Palace." You are not certain how he meant it.', 1],
    ] },
  { id: 'eq_w_poor', where: 'follow', from: 60, to: 235, say: (f) => `A man in a toga that has been turned twice has been trotting beside the litter since the Carinae. "Your dole is the best in the street, sir," he says to ${f.he}. "I tell everybody so. I have four houses to do before the second hour, and I do yours first. But the steward counts it out in the dark, sir. It was nineteen yesterday, and not twenty-five." ${f.he} looks at you. You were there yesterday.`,
    ans: () => [
      ['"It was nineteen. I counted, too."', 'The steward is sent to the country. The trotting man tells all four houses about it, and in three of them there is some counting done.', 3, 'dig'],
      ['"Bring a lamp tomorrow," you tell the man.', '"A lamp!" says your patron. "They would all bring one. I should have to look at them." But the next day there is a lamp there.', 2],
      ['You say nothing.', '"You saw that I looked at you," your patron says at his own door. "I do not mind the six coins. I mind that I had to ask him."', -2, 'blunt'],
    ] },
  { id: 'eq_w_silence', where: 'follow', from: 14, to: 200, say: () => `"One more thing," he says. "Tomorrow a man will be accused in the House, and I shall have to vote. They will all look at Caesar, and Caesar will look at his nails. I knew his father. You have been carrying my tablets for a good while now. What do you suppose is the shortest speech that a man can make, and still shave himself afterwards?"`,
    ans: () => [
      ['"That you knew his father."', '"Four words," he says. "Yes. It is not a crime yet." He said it, too. There was a silence after it that he told his grandchildren about.', 4, 'dig'],
      ['"That you agree with the consul."', '"That is a word more," he says. "And there are ways of saying it. I used to know a man who could make it sound like a curse." He goes in without wishing you good night.', 0],
      ['"Be ill. Nobody shaves when he is ill."', 'He laughs for the first time that day. "I was ill for the last two," he says. "There is a limit to what a constitution can bear."', 2, 'know'],
    ] },
];

export const TABLE_EMPIRE: TableScene[] = [
  { id: 'et_name', by: 'guest', from: 14, to: 235, open: (n) => `Somebody has said a name. It was only said in passing, the name of a man who used to come here. It has gone round the couches like a draught. ${n.other} has become interested in an olive. ${n.guest} looks at you. You are the host, and it is your table, and three slaves are standing by the wall with their hands folded.`,
    ans: (n) => [
      ['"He was fond of that dish. He always had it twice."', `You hear people start to breathe again. ${n.guest} asks for some. It is a very small thing to have done, and by the morning it is known who did it.`, { guest: 4, dignitas: 2, stress: 3 }],
      ['You send for the musicians.', `They play very loudly. ${n.other} presses your hand at the door as if you had pulled him out of a well.`, { house: 4, stress: 1 }],
      ['"Who?"', `"Nobody," says ${n.guest} after a moment. "I was thinking of someone else." The dinner is over quite early.`, { guest: -3, influence: 1 }],
    ] },
  { id: 'et_place', by: 'wife', from: -10, to: 235, open: (n) => `${n.wife} bends to you while the hands are being washed. "You have put ${n.other} below ${n.guest}," she says. "${n.other} had a letter from the Palace on the Kalends. Everybody knows it but you. He has said nothing. He has not touched his fish, and he is counting the cushions."`,
    ans: (n) => [
      ['You ask him loudly, across them all, to read out his letter.', `It is about a drain. But it is from Caesar, and it says "my dear". He reads it twice. ${n.wife} says afterwards that she could have kissed you.`, { house: 5, wife: 3 }],
      ['"It is my table. He may count them."', `He does. He tells three houses the number. ${n.guest}, who has never had a letter, will do anything for you.`, { house: -3, guest: 4, dignitas: 1 }],
      ['"Change places with me," you say to her, "and let him have you to talk to."', `She does it without anyone's seeing how. In a quarter of an hour he has eaten the fish. "He is a widower," she tells you later. "It was not the cushions."`, { house: 4, wife: 2, stress: -1 }],
    ] },
];
