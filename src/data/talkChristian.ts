// What men talk of in the age of Constantine and after (R541c): the bishop's court, a new Rome on the Bosporus, tax in
// gold, sons who take the new faith and fathers who keep the old. Lent to data/talk.ts.
import type { Ask, TableScene, Topic } from './talk';

export const TALK_CHRISTIAN: Topic[] = [
  { id: 'cn_son', like: 'son', from: 313, open: (f) => ({ all: `"${f.son} has given his good cloak to a beggar," he says. "I asked him where it was, and he said that it was in heaven. I said that it had a silver clasp on it. He is quite calm about these things. He fasts on two days in the week, he gets up in the night, he is kinder to the slaves than I have ever been, and I cannot find one thing to whip him for."` }),
    ans: () => [
      ['wry', '"Give him a worse cloak."', '"I did," says the father. "He was so pleased. He said that now he would not be proud of it." He throws up his hands, and has to laugh.', '"Do not make a joke of him," he says. "I have not got one that he would not forgive."'],
      ['frank', '"There are worse things for a boy to come home without."', '"I came home without my teeth, at his age," he says. "Yes. I know it. I only wish that he would lie to me now and then."', '"You have it from the bishop\'s sermon," he says. "He told me that one, too."'],
      ['kind', '"Ask him to take you with him one night."', '"Me?" he says. He thinks about it. "He would hold my arm on the steps." He says no more about the clasp.', '"I am a priest of Hercules," he says. "My father was. I know where I spend my nights."'],
    ] },
  { id: 'cn_daughter', like: 'daughter', from: 330, open: (f) => ({ all: `"${f.daughter} will not marry," he says. "It is not that she does not like him. She does not like anyone. She has read a book about a girl named Thecla. She wishes to live in two rooms at the back, in brown, with her nurse, and pray. She has done my accounts since she could count! I said: and who will have the house? And she said, sweetly, whoever needs a roof."` }),
    ans: () => [
      ['frank', '"You will have her at home, at any rate."', 'He had not thought of it in that way. "And the accounts," he says after a moment. "She did not say anything against accounts."', '"That is not what one has a daughter for," he says.'],
      ['firm', '"You are her father. She can be told."', '"I told her. She said, yes, father, and went on doing it. What do you do with somebody who says yes?"', '"With the bishop on the stairs?" he says. "You have not tried it lately."'],
      ['kind', '"She sounds happy."', '"She sings," he says. He is almost ashamed of it. "My wife never sang. I stand in the passage." He does not ask you what to do.', '"I was happy at her age," he says. "I wanted to be a pirate."'],
    ] },
  { id: 'cn_office', like: 'office', from: 313, open: (f) => ({ all: `He is ${f.office} this year. "I shall tell you what is in it," he says. "There are the games to be given, and those I pay for. There is the sacrifice before the games, and that I do not know if I may give. I have written to the court. They wrote back that I was to follow custom, and to offend nobody. It took them eleven lines. I have a white ox downstairs that is getting fatter every day."` }),
    ans: () => [
      ['wry', '"Give the ox to the bishop for the poor, in the name of custom."', '"And get up very early and burn a little incense by myself," he says. "Yes. The ox will have offended nobody." He is really grateful to you.', '"I am the eleventh of my name to stand at that altar," he says. He is not in the mood.'],
      ['firm', '"The gods had it from your fathers. Give it to them."', '"At dawn, then," he says, "with the gate shut. My father did it at noon, with flutes." But he stands up straighter.', '"And if the prefect of the city has a letter by evening?" he asks. "You will visit me on my island?"'],
      ['frank', '"Which of the two frightens you more?"', 'He considers it honestly. "The mob in the circus," he says. "They want their bears." It turns out that he has been frightened of the wrong thing for a month.', '"I had not said that I was frightened," he says.'],
    ] },
  { id: 'cn_newcity', from: 325, open: () => ({ all: `"They have written to me from the new city," he says. "He is giving away houses there. If a man moves to the Bosporus and takes his seat in the senate, there is a house for him, with a colonnade, and corn from Egypt. The corn from Egypt! That was ours. My cousin has gone. He says that the walls are still wet, there is a statue from every town in Greece on every corner, and that one cannot get a decent fig."` }),
    ans: () => [
      ['frank', '"Shall you go?"', '"My grandfathers are here," he says. "I went down to ask them." He means the masks. "They looked just as usual. One cannot move people like that by ship."', '"I have been asked that by three people," he says, "and every one of them wanted my house."'],
      ['wry', '"Wait until the walls are dry."', '"I am in no hurry," he says. "I shall tell the emperor that I am waiting for the walls." He writes it, too, in better Latin.', '"It is not only plaster," he says. "It is where the power has gone. You can hear it, at night. It is so quiet."'],
      ['firm', '"There is one Rome."', '"So we say here. He says that there are two. He has the money." But he fills your cup as he says it, and drinks to the one.', '"You will find that they say that in Trier as well," he answers.'],
    ] },
  { id: 'cn_bishop', from: 318, open: () => ({ all: `"I have lost a suit," he says, "to my own tenant, and before the bishop. He asked for it, and I could not refuse, and one cannot appeal. I had two advocates, and a precedent of Ulpian. The bishop had a cold. He listened to all of it. Then he asked me across the table if I had slept well since I put the man's mother out. I had an answer ready to everything but that."` }),
    ans: () => [
      ['frank', '"Had you?"', '"No," he says. "I have since." He seems surprised to hear himself. He has let her have the cottage by the bridge.', '"That is not a point of law," he says with great dignity.'],
      ['wry', '"Ulpian never thought of it."', '"He would have written two books on it," he says. He is laughing now. "Whether a man sleeps, how a man sleeps, and what if he denies it."', '"He was a jurist," he says. "He did not go about looking into people."'],
      ['firm', '"You had the better case."', '"I had. Everybody tells me so. I had thought that it would feel better than this."', '"I know it," he says. "Pray do not go and say so to the bishop. I have another suit in March."'],
    ] },
  { id: 'cn_tax', from: 314, open: () => ({ all: `"Gold," he says. "They used to take corn, and beans, and a pig. One could see it. A pig is a thing that one has. Now I must turn the pig into gold, and there is a man at the corner who does it, and he keeps half of the pig. And in the fifth year there is the present to the emperor as well, which I give of my own free will, and there is a list at the prefect's of how free it was last time."` }),
    ans: () => [
      ['wry', '"What did your free will come to?"', 'He tells you. You whistle. "Yes," he says. "I have been told that it did me credit."', '"More than yours, I hear," he says, and you wish that you had not begun it.'],
      ['frank', '"At any rate the gold is good."', '"It is very good. I dreamed about it," he says. "It is the same size every time. My father never in his life had two coins of the same size. If I could only keep one!"', '"So is the man at the corner," he says. "He has bought my cousin\'s house."'],
      ['kind', '"We might send our pigs together. He will give more for forty."', 'You both do the sum on the wall. It comes out at eleven pieces better. "Pigs," he says, much cheered. "My great-grandfather sat for his portrait in a toga."', '"I did not know that you had come about pigs," he says.', 'vow:word'],
    ] },
  { id: 'cn_temple', like: 'old', from: 320, to: 380, open: () => ({ all: `He is a very old man, and holds a key as long as your hand. "I have the temple of Ops," he says. "I am the last of the college. We were nine. There used to be a dinner. I go every month and open it, and I sweep, and I tell her who is dead. The young priest from the church across the way came in last week. I thought that there would be trouble. He held the ladder for me. He wanted to know if I had a spare lamp."` }),
    ans: () => [
      ['frank', '"Did you give him one?"', '"I gave him two," he says. "She has eleven, and nobody but me to see by them. I asked her first."', '"To them?" he says. "I told him that they were all promised."'],
      ['kind', '"I will come next month, and take the other end of the broom."', '"It wants two," he says, "for the high places." He shows you where the key is kept, in case. He has not shown his sons.', '"You are thinking that I am a poor old man," he says. "I have given games. I like to sweep."', 'vow:youth'],
      ['wry', '"What does she say to the news?"', '"She takes it very well," he says. "She was old when Jupiter was a boy." You are never quite sure how much of it is a joke, and you see that he likes it so.', '"One does not talk about it in that way," he says. He puts the key inside his robe.'],
    ] },
  { id: 'cn_convert', from: 313, to: 380, open: () => ({ all: `"Three men in the House have been to see the bishop since the new year," he says, "and two of them have got provinces. I do not say that there is a connection. One of them told me about it with tears in his eyes. He had been in darkness. He had been in darkness when I lent him the money, too. What I want to know is how one tells. If a man goes up to that altar with a good heart, and also with a petition, what do they do about the petition?"` }),
    ans: () => [
      ['wry', '"They are said to have seen it before."', '"I asked that of a deacon," he says. "He told me that the first of them had been a tax-collector." He is very much struck by it.', '"You laugh at them, and then you go home and do sums," he says. "I have seen your face on feast days."'],
      ['frank', '"I suppose that it is not for us to tell."', 'He does not answer at once. "My wife says that," he says. "I had thought that it was only a thing that wives say."', '"Somebody has to," he says. "They are governing Africa."'],
      ['firm', '"Watch what he does when it stops paying."', '"That will be some time," he says. "But yes. I had an uncle who was that sort of a pagan."', '"By then," he says, "I shall have had to salute him for thirty years."', 'know'],
    ] },
  { id: 'cn_spoils', from: 315, to: 337, open: () => ({ all: `"I have been to look at his arch," he says. "Have you stood close to it? Half of it is off other people. There is a hunt of Hadrian's, and prisoners of Trajan's, and they have given them all the new face. I asked the mason why. He told me that nobody can do a horse any more. He was not ashamed of it. He said: we do people from the front now, sir, all the same height, and then you can see who is in the middle."` }),
    ans: () => [
      ['wry', '"It is certainly quicker."', '"He did a whole army between two feast days," he says. "They have one pair of legs between them. But you do see who is in the middle."', '"It took a thousand years to learn how to do that horse," he says.'],
      ['frank', '"I liked it. I had never seen them all together before."', 'This is not what he had expected. "Trajan, Hadrian, Marcus and himself," he says. "Like a man who has bought a house, and hangs up the old family with his own." He is silent. "Well, somebody had to."', '"Then you have not looked at the horse," he says.'],
      ['kind', '"There must be an old man somewhere who can do one."', 'He looks as if you had told him about a treasure. He sends to three quarries. There was one, at Luna, half blind. He has a boy with him now.', '"He is dead," he says. "I asked. They put him in the wall as well."'],
    ] },
  // ————— at his side —————
  { id: 'cn_f_steps', follow: 1, from: 325, open: (f) => ({ all: `${f.he} has been to look at the great church on the Vatican hill, where the workmen are clearing a cemetery. He stands for a long time with his hands behind him, reading the tombstones as they go by. One of them has his name on it. "That is a great-aunt," he says. "I did not know that she was here. Stop that cart." The foreman explains very politely that it is for the emperor, and for the saint.` }),
    ans: () => [
      ['bold', 'You take hold of the bridle.', 'There is a great deal of shouting. Your patron goes home with a great-aunt across his knees in the litter. He talks to her a little.', '"Let go of it," he says. "The mule has done nothing." He walks away faster than you have ever seen him walk.'],
      ['kind', '"Let me copy out what it says, at least."', 'He dictates it to you, letter by letter, walking beside the wheel. "Lived twenty-six years, four months. Never quarrelled with her husband." He has it cut again, at home.', '"She knew what it said," he says. "Leave it."'],
      ['frank', '"She will be under a church. There are worse places."', '"She was afraid of the dark," he says. "My father told me that. There will be a great many lamps, I believe." He lets the cart go.', '"She was not asked," he says.'],
    ] },
  { id: 'cn_f_sunday', follow: 1, from: 321, open: (f) => ({ all: `The courts are shut. It is the day of the Sun, and by the emperor's law nobody pleads on it. ${f.he} had forgotten, and you have come all the way down with the documents. The basilica is quite empty, and there is a cat on the judge's chair. "All these years," he says, "and I have never once heard this place." He says something aloud, not very much, and listens to it going up.` }),
    ans: () => [
      ['wry', '"The cat is with the plaintiff."', '"She has not heard the other side," says your patron. He argues it before her for a quarter of an hour, and it was the best speech that you ever heard from him. She found against him.', '"We have lost a day," he says. "It is a day in seven! I have worked it out. It comes to a year in seven."'],
      ['kind', '"Sit down for a little. There is nobody waiting."', 'He sits down on the public benches, where he has never sat. "One sees very badly from here," he says. "Nobody ever told me." He asks you about yourself.', '"There is always someone waiting," he says. He looks for them.'],
      ['firm', '"We can still free the slave. That is allowed on the day of the Sun."', '"So it is," he says. "They thought of that." So you did one thing that day, and there was a man in the street afterwards with his cap in his hand, who did not know which way to go.', '"The clerk is at church," he says shortly.'],
    ] },
  { id: 'cn_f_rank', follow: 1, from: 330, open: (f) => ({ all: `There is a new order of going in. A man is now Most Renowned, or Most Perfect, or merely Egregious, and it says on a list who walks before whom. ${f.he} has been held up at a door for the whole morning by a person who guards the emperor's sofa and is a Count. "He has a belt," your patron says to you. "Did you see it? He undid the belt, so as to be able to eat with me as a private man, and then he did it up again."` }),
    ans: () => [
      ['wry', '"Which was he when he asked you for the loan?"', '"The belt was off," says your patron. "I did not think of that. By the gods, it was off." He has it put in writing the same day.', '"He is a Count of the first class," says your patron. "I should keep my voice down until we are past the fountain."'],
      ['frank', '"What are we?"', '"I am Most Renowned," he says. "You are with me." He counts on his fingers. "There were two who were Most Renowned when I was a boy, and now there are two thousand. We are getting on."', '"You are a young man with somebody else\'s papers," he says.'],
      ['firm', '"Your name was old when his belt was a cow."', 'He walks nearly as far as the bridge before he permits himself to laugh.', '"That is what everybody says who is standing outside the door," he answers.'],
    ] },
];

export const ASKS_CHRISTIAN: Ask[] = [
  { id: 'cq_lamp', from: 313, warm: 0, say: () => `He stops in the passage before the little cupboard where the household gods are. There is a lamp in it, burning, and next to that there is a second lamp with two Greek letters scratched on it. "Mine, and my wife's," he says. "We used to have words. Now we have two lamps. Which would you say gives the better light? Take care. She is behind the curtain."`,
    ans: () => [
      ['"I should not like to go down this passage with only one."', 'The curtain laughs. He gives you his hand, and it is quite a time before he lets it go.', 4],
      ['"Yours, sir. It has been burning longer."', '"She has more oil in hers," he says. "You will be told so when you come next."', 1],
      ['"Hers. It is for the living."', 'He looks at it for a while. "That is what she says," he says. "I say, who is to look after the others?"', 0],
    ] },
  { id: 'cq_exempt', from: 319, warm: 0, say: () => `"My youngest brother wants to be a priest," he says. "I should be glad of it. But I asked him what he had read, and he said, the law of exemption. A priest does not sit on the town council. He does not pay for the baths. There were eleven of our order at the last ordination, and one of them asked me which was Peter. What do I say to the bishop, when he asks me for my brother's character?"`,
    ans: () => [
      ['"The truth. The bishop will have met the other ten."', '"He laughed," your host reports to you afterwards. "He told me that he would take him, and give him the lepers. My brother has gone back to the council."', 3, 'dig'],
      ['"That he is good with money. It is true, and they will need it."', '"They will," he says. "It is what everybody says of the bishop\'s own brother."', 1, 'know'],
      ['"That he has a call. Who is to say that he has not?"', 'He thinks about it all the way to the gate. "He was a very truthful child," he says, "until he was five."', 0],
    ] },
  { id: 'cq_guest', from: 325, warm: 10, say: () => `"I shall be asked to the court," he says, "at the new city, when the ships go. One has to kiss the purple. I know how it is done. My brother-in-law says that one goes down on both knees. My father saw Aurelian, and gave him his hand. I have not told anybody that I have been practising. Would you do it, if you were I?"`,
    ans: () => [
      ['"With both knees. It is a very fine floor, they say."', '"Then I shall look at the floor," he says. He tells you later that it was mosaic, with ducks, and that he will never forget the ducks.', 3],
      ['"No."', '"No," he says. "I thought that you would say so. You have no sons, or you have forgotten them." He goes, and he kneels. But he tells the story of your answer at his own table.', 0, 'dig'],
      ['"Practise getting up. That is what they watch."', '"Now that is of some use," he says. He gets down at once, in the porch, and you help him.', 4],
    ] },
  { id: 'cq_w_sanct', where: 'follow', from: 320, say: (f) => `There is a man sitting on the steps of the church with one hand flat upon the door. He has been there since yesterday. He owes money, and it is thought that nobody may touch him while he holds on. The creditor sits on the step below, eating an onion. "He has to sleep some time, sir," he tells ${f.he}. The debtor looks at your patron, and does not move his hand.`,
    ans: () => [
      ['"How much is it?"', 'It is eleven pieces. Your patron looks at you, sighs, and pays half, and the creditor strikes off the other. He gives the man on the step what is left of the onion.', 4, 'dig'],
      ['You go in and fetch the priest.', 'He brings a stool and a blanket. "I have told both of them," he says to your patron, "that it is only a door. But they are doing very well with it."', 2],
      ['"The creditor is within his rights."', '"He is," says your patron. You go on down the hill. "I looked back," he says at the bottom. "I wish that I had not."', -1],
    ] },
  { id: 'cq_w_old', where: 'follow', from: 313, to: 390, say: () => `"When I was your age," he says, "there was one thing that a man was at the end of the day, and it was a Roman. He might believe in a cat. Now they ask me which, and I say, a senator, and they ask me again. You will be here when I am not. What do you suppose they will ask of you?"`,
    ans: () => [
      ['"What I did, I hope, and for whom."', '"Both sides claim to ask that," he says. "It would be interesting if one of them did." He takes your arm for the steps, which he does not usually do.', 4],
      ['"Which. And I shall say, a senator, too."', '"Then I have taught you something," he says. "It will not help you."', 3, 'dig'],
      ['"Whatever the emperor asks."', '"Yes," he says. "That is what they will ask. That is just what I mean."', -1],
    ] },
];

export const TABLE_CHRISTIAN: TableScene[] = [
  { id: 'ct_grace', by: 'guest', from: 313, open: (n) => `The first dish is in, and nobody has touched it. ${n.guest} has his palms turned up and his eyes shut. ${n.other}, across the table, has a drop of wine ready to pour out for the Lares, and is holding his cup in the air until the other has finished. The sauce is getting a skin. They have each noticed what the other is doing. Both of them are waiting for you.`,
    ans: (n) => [
      ['You wait, with your hands in your lap, until both have done.', `It takes about as long as it takes to tell. ${n.other} pours his drop, ${n.guest} says his amen, and both of them say at once that the sauce is excellent.`, { guest: 3, house: 3, stress: -1 }],
      ['"My mother used to say that the cook ought to be thanked as well."', `Someone laughs, and the cup comes down. The cook is sent for, and is thanked, by both. He says that it has never happened to him before, and spoils the second course with joy.`, { guest: 2, house: 2, popularity: 1 }],
      ['You begin to eat.', `Your spoon makes a very loud noise. ${n.guest} opens one eye. They have at last found something to agree about.`, { guest: -2, house: -2 }],
    ] },
  { id: 'ct_eunuch', by: 'wife', from: 325, open: (n) => `"Do you see how he holds his cup?" says ${n.wife} under the music. She means the smooth young man from the court, whom ${n.guest} has brought with him. "He has asked me what you paid for the farm. He has asked ${n.other} what you say about the new city. He asked the boy with the bread how many of us go to church. He is so charming that they all told him. What do you want done?"`,
    ans: (n) => [
      ['"Ask him about himself. He will not have been asked for years."', `She does. His name is Hesychius, and he had a sister, and does not know where. In an hour he has asked nothing more. He writes to the court that yours is a quiet house, and that the pears were good.`, { wife: 5, influence: 2 }],
      ['"Give him something to write down."', `She tells him, in confidence, how much you admire the harbour there. It is thought well of. ${n.guest} says that he had no idea that you cared about harbours.`, { influence: 3, wife: 1 }],
      ['You have the lamps brought closer, and speak up.', `You say what you think of the new city, and of figs. He listens with his head on one side. ${n.other} goes home early.`, { dignitas: 2, influence: -2, stress: 2 }],
    ] },
];
