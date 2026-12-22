// What men who are not famous say when you call on them, walk with them or have them at your table (R537e). A matter is
// picked because something in the game makes it true today (his office, a war, a law just voted, what you once did to him);
// how he puts it depends on his manner, and how he takes your answer on his nature (engine/sermo.ts).
import type { Grant } from './voices';
import { ASKS_HANNIBAL, TABLE_HANNIBAL, TALK_HANNIBAL } from './talkHannibal';
import { ASKS_EMPIRE, TABLE_EMPIRE, TALK_EMPIRE } from './talkEmpire';
import { ASKS_THIRD, TABLE_THIRD, TALK_THIRD } from './talkThird';
import { ASKS_CHRISTIAN, TABLE_CHRISTIAN, TALK_CHRISTIAN } from './talkChristian';

export type Manner = 'blunt' | 'smooth' | 'kind' | 'grave';
export type Tone = 'frank' | 'kind' | 'bold' | 'sly' | 'firm' | 'wry';
/** What the talk may name. Empty when it is not so. */
export interface Facts {
  he: string; his: string; mine: string; office: string; war: string; law: string; lawPassed: boolean;
  count: string; deed: string; deedYear: string; next: string; son: string; daughter: string; wife: string; /** "His son Gaius", and the name alone */
  dead: string; to: string; myOffice: string; money: string; /** his age, for the years he can have known a man */ age?: number;
}
/** Your tone, your words, his answer if he likes that tone or does not mind it, his answer if he does not, and what follows. */
export type Ans = [tone: Tone, you: string, good: string, bad: string, grant?: Grant];
export interface Topic {
  id: string;
  /** the years in which he could say it */
  from?: number; to?: number;
  /** the older topic whose conditions it shares: his son, his office, his wife who receives you (R541c) */
  like?: string;
  /** for a walk at his side, and not for a call */
  follow?: 1;
  /** said by the man on the throne */
  caesar?: 1;
  /** how he begins: by manner, or the same for all */
  open: (f: Facts) => Partial<Record<Manner, string>> & { all?: string };
  ans: (f: Facts) => Ans[];
}

/** "twenty" years, or as many as he can have been a grown man. */
const yrs = (f: Facts, want: number): string => { const n = Math.max(3, Math.min(want, (f.age ?? 70) - 18)); return n >= 30 ? 'thirty' : n >= 20 ? 'twenty' : n >= 15 ? 'fifteen' : n >= 10 ? 'ten' : ['three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n - 3]; };

export const TOPICS: Topic[] = [
  // ————— what is between the two of you —————
  { id: 'deed_good', open: (f) => ({
      blunt: `"I have not forgotten what you did ${f.deedYear}," he says before you have sat down. "${f.deed} There. Now I have said it, and we need not go on about it."`,
      smooth: `He has the good cups brought. "People ask me why I speak well of you," he says. "I tell them what happened ${f.deedYear}. ${f.deed} Then they stop asking, and begin to wonder what I did for you."`,
      kind: `He takes both your hands. "I told my household about it only last night," he says. "${f.deed} It was ${f.deedYear}, and they know the story better than I do by now."`,
      grave: `"There is an account open between us," he says. "${f.deed} That was ${f.deedYear}. I do not like to owe, and I do not mind owing you."` }),
    ans: () => [
      ['kind', '"You would have done it for me."', '"I should like to think so. It is easier to think so when you say it."', '"Would I? Do not be so sure of me. I am not."'],
      ['wry', '"Then you may pour."', 'He pours, and pours well.', 'He signs to a slave to pour. It was not a thing he found amusing.'],
      ['frank', '"I may ask you for something, one day."', '"Good. Ask. A debt goes sour if it is kept too long."', '"I supposed that you would," he says, and some of the warmth goes out of the room.', 'owe'],
    ] },
  { id: 'deed_bad', open: (f) => ({
      blunt: `He does not ask you to sit. "${f.deed}" he says. "It was ${f.deedYear}. You remember it. Or was it such a small thing that you do not?"`,
      smooth: `"You look well," he says. "You looked well ${f.deedYear}, too. ${f.deed} But why speak of that? I never do. I only think of it."`,
      kind: `He is unhappy to see you, and unhappy at being so. "I have tried to put it away," he says. "${f.deed} It was ${f.deedYear}, and I still do not know why you did it."`,
      grave: `"I receive you, because it is right to receive a man who comes to the door," he says. "But let us have it in the room with us. ${f.deed} That was ${f.deedYear}."` }),
    ans: () => [
      ['frank', '"I did, and I was wrong."', 'He looks away first. "Well," he says. "I had a long speech ready for you, and you have spoiled it."', '"That is easily said, in a room with no one in it."'],
      ['firm', '"I did, and I had my reasons."', '"I dare say. At least you do not tell me that it was somebody else."', '"I am sure they were excellent," he says. "Mine will be, too."', 'mocked'],
      ['bold', '"Then what will you take for it?"', 'It is so rude that he laughs. "I will think of something," he says. "You will not like it."', '"You think that it has a price," he says, in quite a low voice. "You would."'],
    ] },
  { id: 'feud', open: (f) => ({
      blunt: `"Do you know what the door-keeper said?" he asks. "He said: one of the ${f.mine} is here, shall I fetch the dogs? I have not told him no yet."`,
      smooth: `"One of the ${f.mine} in my house," he says. "My grandfather's mask is hanging in that cupboard. I do hope that you did not hear anything fall."`,
      kind: `"I wish that our houses were not as they are," he says at once. "I never started it. I do not think you did. Do you even know what it was about?"`,
      grave: `"The ${f.his} and the ${f.mine} do not visit," he says. "I had to ask my steward which door you ought to come in by. Say what you came to say."` }),
    ans: () => [
      ['frank', '"I came to see if it could be mended."', '"It will not be mended by one man on one afternoon. But I notice which house sent him."', '"Things that are mended leak," he says.'],
      ['wry', '"By the front door, I hope. I wiped my feet."', 'His mouth moves. He puts it back. "Sit there," he says, "where I can see you."', '"You find it funny. My father did not."'],
      ['bold', '"I am not afraid of you, and I am tired of it."', '"No more am I of you. Well. That is something for us to have in common."', '"You might have written that," he says, and looks at the door.'],
    ] },
  { id: 'debt', open: () => ({ all: '"You owe me something," he says, "and I have been told that I should not speak of it. So I speak of it. A man who owes me a kindness and crosses the street makes me feel that I have robbed him. You did not cross the street."' }),
    ans: () => [
      ['frank', '"I have not forgotten. Name the day."', '"Not today. But I shall sleep better for hearing it said in that voice."', '"It is not a loan at a counter," he says. "You need not ask me for the date."'],
      ['kind', '"I am in no hurry to be out of your debt."', 'He thinks this over, and finds he likes it. "No," he says. "It keeps us acquainted."', '"I am sure you are not," he says drily.'],
      ['firm', '"You will be paid, and in full."', '"Yes," he says. "I believe that. It is why I did it for you, and not for your neighbour."', '"Paid!" he says. "I did not know that I kept a shop."'],
    ] },

  // ————— his own affairs —————
  { id: 'office', open: (f) => ({
      blunt: `He is ${f.office} this year, and it has not improved him. "Sit where that man was sitting," he says. "He had been there since dawn. He wanted a decision. They all want a decision, and then they want a different one."`,
      smooth: `He is ${f.office} this year, and lets you walk past the people who are waiting. "You see how it is," he says. "I have not had so many friends since I was a boy with a ball. How many of them shall I have when I go out of office, do you think?"`,
      kind: `He is ${f.office} this year, and looks as if he had slept in the chair. "Nobody tells you about the petitions," he says. "They tell you about the honour. I had a week of honour. Since then I have had petitions."`,
      grave: `He is ${f.office} this year, and gives you the hour he gives everybody, no more. "My father held it before me," he says, "or his father did. I find that I hear them, when I am about to do something easy."` }),
    ans: () => [
      ['kind', '"Let me take one matter off your hands."', '"Would you? There is a widow, and a wall. No, truly. Take the whole basket." He looks ten years younger.', '"I can do my own work," he says stiffly. "I hope I do not look as if I could not."', 'vow:youth'],
      ['frank', '"You will be judged by the hard ones. The rest nobody will remember."', '"I know it. I have two of them on that table, and I have been moving them about since morning."', '"I shall be judged by whoever is speaking when I go out of office," he says.'],
      ['wry', '"When you go out you will have the ones who came to see you, and not the chair."', '"Six, then," he says. He counts on his fingers. "Five." He is laughing.', '"I had hoped for more than that," he says, and it is plain that he had.'],
    ] },
  { id: 'wants', open: (f) => ({
      blunt: `"I am going to stand for ${f.next}," he says. "Not this year perhaps. I am telling people now so that they can start being for me or against me. Which are you?"`,
      smooth: `"Somebody said to me that I should think of standing for ${f.next}," he says. "I was astonished. I had really never considered it. I have only a short list. You are on it, as it happens."`,
      kind: `"You will laugh at me," he says. "I should like to be ${f.next}. My wife says that I am too soft for it. I practise a hard face in the morning. What do you think? No, this is the face."`,
      grave: `"I shall offer myself for ${f.next}, when the year is right," he says. "If they will not have me I shall bear it. I should like to know beforehand who thinks me unfit, and why. It is a thing one cannot ask, and I am asking."` }),
    ans: () => [
      ['bold', '"For you, and in the open, if you will say the same of me."', '"Done," he says, and gives you his hand on it. "Now I can count to two."', '"That is a bargain. I had asked you for an opinion."', 'vow:word'],
      ['frank', '"You are too quick to be offended. They will use it."', 'He begins to be offended, and stops, and sees that you have seen it. "Yes," he says. "That. Very well."', '"I see," he says. "Is there anything else that you would like to improve?"', 'blunt'],
      ['sly', '"Whoever wins, I shall have been for him."', `"That is what everyone means, and nobody says it." He seems to feel better about the whole business.`, '"Then I know what your vote is worth," he says. "It is worth what everybody else will pay for it."'],
    ] },
  { id: 'son', open: (f) => ({
      blunt: `"My son ${f.son} is of an age to be some use, and he is none," he says. "He writes verses. I found them. I want him under a man who will make him carry things."`,
      smooth: `A boy comes in, says a sentence of greeting, and is dismissed with one finger. "That was ${f.son}," he says. "He asked if he might see you. He admires you. I cannot think who has been talking to him."`,
      kind: `"${f.son} grows out of his shoes while one looks at him," he says. "I want so much for him that I cannot say a word to him without its turning into a speech. Did your father do that?"`,
      grave: `"I have a son, ${f.son}," he says. "I have taught him what I know. What I do not know he must learn from other men, and I am making a list of them. I should be sorry to put a name on it by mistake."` }),
    ans: () => [
      ['kind', '"Send him to me for a month. He can carry my tablets."', '"I shall send him tomorrow, before you think better of it. Feed him. He eats like a cohort."', '"I did not say that he was to be a servant," he says.', 'vow:youth'],
      ['frank', '"He will learn most from watching you be wrong, and say so."', 'There is a silence. "Then he has had some excellent lessons," he says, "all but the last part."', '"Is it your habit," he says, "to tell men how to bring up their sons?"', 'blunt'],
      ['wry', '"I also wrote verses."', '"And you stopped." You say nothing. "You did stop?" he says.', '"I am sorry to hear it," he says, and strikes something off a list in his head.'],
    ] },
  { id: 'daughter', open: (f) => ({
      all: `"${f.daughter} is of an age to be married," he says. "I have had three offers for her. One was from a man older than I am, one was from a man who owes me money, and I have forgotten the third, which tells you what he was like. She has an opinion on all of them. I did not ask her for it."` }),
    ans: () => [
      ['wry', '"Then ask her. It will save you the cost of the wrong one."', 'From behind the curtain somebody laughs. He looks at the curtain. "You see what I live with," he says, not at all displeased.', '"In my house," he says, "she is told." Behind the curtain something is set down rather hard.'],
      ['frank', '"What does she want?"', '"She says: a man who comes home. That is all. I do not know where she gets such ideas." He goes on thinking about it.', '"What she wants?" he says. "I am speaking of an alliance."'],
      ['sly', '"Which of them needs you most? Take him."', '"The one who owes me money. Yes. I had come round to that myself."', '"You speak of it as if she were a mule," he says.'],
    ] },
  { id: 'wife_first', open: (f) => ({
      all: `He has been called away to the door, and it is his wife ${f.wife} who receives you. She does not sit down to a loom for it, either. "He will come back and tell you that all is well," she says. "It is not. He has lent money to his brother again, and he is ashamed of it, and shouts at the slaves. He listens to you. I want you to tell him to stop."` }),
    ans: () => [
      ['kind', '"I will say it as if I had thought of it."', '"That is the only way that he hears anything." When he comes back you say it, about some other man\'s brother, and he goes quite quiet. His wife brings the good oil.', 'You say it badly. He looks at his wife, and then at you. "I see that I have been discussed," he says.'],
      ['frank', '"It is his brother. I have no right to."', '"No," she says. "Nobody has. That is why I asked you." But she tells him you were discreet, and he thinks well of that.', '"Then you are a guest, and no more than that," she says, and gives you over to him with a smile that he must have noticed.'],
      ['wry', '"Does shouting at the slaves get him his money back?"', 'She laughs in spite of herself. He comes in upon it, and is pleased to have a house in which people laugh.', 'She does not laugh. When he comes in she tells him what you said, word for word.'],
    ] },
  { id: 'mourning', open: (f) => ({
      all: `There is a cypress branch at the door, and he has not been shaved. ${f.dead} is dead. "People come," he says, "and tell me that everyone must die. I knew that. I was asking about one."` }),
    ans: (f) => [
      ['kind', `"Tell me about ${f.to}."`, 'He does. It takes most of the afternoon, and once he laughs. At the door he holds on to your arm rather longer than is usual.', 'He tries, and cannot, and is angry with you for having seen it.', 'calm'],
      ['firm', 'You say nothing, and sit with him.', 'It grows dark. Somebody brings a lamp. "You are the only one who has not explained it to me," he says.', 'After some time he asks if you wanted something.'],
      ['frank', '"There is nothing to be said. I came so that you should know I had come."', '"I do know it," he says. "I have been keeping count. One does. It is shameful."', '"Yes," he says. "I shall have it written down."'],
    ] },
  { id: 'old', open: (f) => ({
      all: `He gets up to greet you in three movements, like a camel. "I went past the Curia yesterday," he says, "and a boy asked me if I was looking for someone. I have sat in that building longer than he has been alive. I said that I was looking for the ${f.his} of my own age. He offered to help me look."` }),
    ans: () => [
      ['wry', '"Did you find any?"', '"One. He owes me money, and he saw me first." He laughs until he coughs.', '"They are on the Appian Way," he says, "on both sides of it."'],
      ['kind', '"There are things that only you remember. I wish you would tell them."', 'He begins with the price of figs in his boyhood, and by evening he has reached a scandal you had never heard, with the names.', '"You would like me to talk, and not to vote," he says. "I know that tone. I have used it on others."', 'know'],
      ['frank', '"Why do you still go?"', '"To see who has stopped," he says at once. It appears to be the plain truth.', '"Because I am a senator," he says. "Is there some other reason?"'],
    ] },

  // ————— the state of things —————
  { id: 'law', open: (f) => ({
      blunt: `"You were in the House for ${f.law}?" he asks. "${f.count}. ${f.lawPassed ? 'It passed, and half the men who passed it had not read it' : 'It fell, and half the men who threw it out had not read it'}. I asked the one next to me what it said. He told me to ask the one next to him."`,
      smooth: `"${f.count}, for ${f.law}," he says. "${f.lawPassed ? 'So it is a law' : 'So it is dead'}. I had put it at rather closer. Somebody has been very busy at dinner. I do not suppose that it was you?"`,
      kind: `"I did not know what to do about ${f.law}," he says. "I voted, and then I went home and thought of what I ought to have said. ${f.count}, was it not? ${f.lawPassed ? 'It is done now, and they will all live with it' : 'It is dead now'}. How do you make up your mind?"`,
      grave: `"${f.law}: ${f.count}," he says. "${f.lawPassed ? 'It is the law, and I shall keep it, whatever I thought of it' : 'It is thrown out, and it will come back in another coat'}. What troubles me is that nobody in the debate said the thing we were all thinking."` }),
    ans: () => [
      ['frank', '"I was thinking of whom it would cost."', '"Exactly. And it was not said." He taps the table. "Next time one of us must say it."', '"That is a small way to look at a law," he says.'],
      ['sly', '"I watched who looked at whom before he voted."', '"And?" You tell him. He adds two that you missed. You are both a little better informed than you were.', '"I was looking at the law," he says.', 'know'],
      ['firm', '"The House has voted. That is enough for me."', '"It ought to be enough for all of us," he says, "and I wish it were."', '"Then you will have a quiet life," he says, "and no one will know that you were there."'],
    ] },
  { id: 'war', open: (f) => ({
      blunt: `"What do you hear of ${f.war}?" he asks. "Not the dispatch. I have read the dispatch. I mean from anyone who has been there and has mud on him."`,
      smooth: `"Everybody I meet knows how ${f.war} should be won," he says. "It is remarkable how the best generals all stay in Rome. I collect them. I have a dozen. What would you do?"`,
      kind: `"I have a nephew out in ${f.war}," he says. "He writes that it is all very dull. He writes it every time, and each time the letters are shorter. Would you tell me if you had heard something?"`,
      grave: `"I read the list of the dead when there is one," he says. "For ${f.war} there has been one, and a man came in while I was reading it to talk to me about his aqueduct. I have been wondering ever since if he was right."` }),
    ans: () => [
      ['frank', '"It will take longer than they say. It always does."', '"Thank you. I have asked nine men that, and you are the first who did not look at the ceiling."', '"I had hoped for something better than that," he says. "Everybody has that."'],
      ['kind', '"I will ask among the men who have come back, and send to you."', '"You need not." He sees you to the door himself. "But do."', '"If you like," he says. He does not expect it. He has been promised that before.', 'vow:word'],
      ['bold', '"Go and see it. I would."', '"By Hercules," he says, "I believe that I might." He sits up straighter for the rest of the hour.', '"At my age?" he says. "Or did you mean that I was not to have an opinion until I had?"'],
    ] },
  { id: 'unrest', open: () => ({
      blunt: '"They threw a cabbage at my litter," he says. "A good one. You see that it cannot be hunger. A hungry man would not throw it. So what do they want?"',
      smooth: '"The crowd was at the corner again as I came home," he says. "I bowed to it. One should. Half of them bowed back out of habit, and the others did not know what to do. It will not work twice."',
      kind: '"I had the steward put out bread at the back door," he says, "and by noon the street was full. I could not feed them all, and I could not very well shut the door. What do you do, at your house?"',
      grave: '"When I was a boy they stood aside for the purple stripe," he says. "Now they look to see who is wearing it. I do not say that they are wrong to look. I do say that I have noticed it."' }),
    ans: () => [
      ['frank', '"They want bread, and to be asked."', '"Asked," he says. "Yes. The bread is the easy half."', '"Asked! And then we should have to listen to the answer."'],
      ['firm', '"They want order, like everybody else."', '"Until they are hungry. But I agree with you. It is a comfort to find somebody who will say it."', '"You did not see their faces," he says.'],
      ['wry', '"Did you know any of them?"', '"Two," he says. "One was my barber. He was extremely embarrassed."', '"Know them?" he says. "They knew me."'],
    ] },
  { id: 'grain', open: () => ({ all: '"My steward gave me the price of wheat this morning," he says, "and I told him that he had made a mistake. He took me down to the river to see it. I have never been shouted at by a baker before. He wanted to know if I had any hidden. The fact is that I have. Not much. My wife bought it in the summer. She has a nose."' }),
    ans: () => [
      ['firm', '"Sell it now, at the old price, and be seen to."', '"It will cost me," he says. He is thinking of the baker. "It will cost me less than a new front door. Very well."', '"I did not ask you for a sermon," he says. "I should have kept quiet about it."', 'dig'],
      ['sly', '"Hold it a month longer. It will double."', '"That is what she says." He looks at you with new respect, and slight unease.', '"I should not care to be the man who had said that," he says, "if the baker were to hear of it."', 'know'],
      ['kind', '"You might lend it to the street, by the measure."', '"Lend!" He tries the word. "They would bring it back, too. Most of them. That is rather good."', '"One does not lend wheat to Romans," he says. "One gives it to them, or one hides."'],
    ] },
  { id: 'my_office', open: (f) => ({
      blunt: `"So you are ${f.myOffice}," he says. "I voted for the other man. I tell you now, so that you do not have to hear it from him."`,
      smooth: `"Our new ${f.myOffice}!" he says, and has the couch turned so that you have the light behind you. "I always said so. If anyone should tell you that I said something else, I should be obliged if you would let me know his name."`,
      kind: `"Is it heavy?" he asks. "Being ${f.myOffice}. You look just the same. I told them that you would look just the same, and here you are."`,
      grave: `"You are ${f.myOffice}," he says. "I wish you joy of it. I do not wish you an easy year, because I have seen what men become who have had one."` }),
    ans: () => [
      ['frank', '"I should like to be told when I am wrong. Will you?"', '"With pleasure," he says, and you see that it will be. "Shall I begin?"', '"You say so now," he says. "Come and say so in the autumn."'],
      ['wry', '"The other man would have looked well in the chair."', '"He would have broken it," he says, and is rather sorry now that he voted for him.', '"He would have filled it," he says.'],
      ['bold', '"Then vote for me the next time."', '"We shall see what you do with this time." But he likes a man who asks.', '"You have hardly sat down," he says.'],
    ] },
  { id: 'lost', open: () => ({ all: '"I was sorry about the voting," he says. "One says that. I will say something else. I lost once, and I could not walk through the Forum for a month: I thought that they were all looking. Then I found out that not one of them had noticed I was gone. That was worse. After that it was a great deal better."' }),
    ans: () => [
      ['frank', '"It hurts."', '"Of course it does. Do not tell anybody else. Eat something, and go down there tomorrow in a clean toga."', '"Yes, well," he says. He would rather that you had not told him.', 'calm'],
      ['bold', '"I shall stand again."', '"Good. Then begin with the ones who did not vote for you. The others think that they have done their part."', '"So soon?" he says. "They have only just finished counting."'],
      ['wry', '"Did it help, that nobody had noticed?"', '"Not for a year," he says. "Then I won."', '"I was trying to be kind to you," he says.'],
    ] },

  // ————— the talk of the age —————
  { id: 'h_rings', from: -216, to: -202, open: () => ({ all: '"Three rings came back from Cannae in one bag," he says. "They had been a father\'s, a son\'s, and I never learned whose the third was. My mother wears it. She says that somebody ought to. They tell me not to talk of it. The Senate said that nobody was to weep for more than thirty days. Well: I am not weeping."' }),
    ans: () => [
      ['kind', '"Somebody may know the stone. Let me ask."', '"I should like that," he says. "I should not like to find him. But I should like that you had looked."', '"No," he says. "It is ours now." You ought not to have touched it.'],
      ['firm', '"Rome did not send to ask for terms. That is for the third man too."', '"That is what I say to her," he says. "You say it better."', '"Rome!" he says. "I was speaking of a ring."'],
      ['frank', '"I still count who is missing, when I walk through the Forum."', '"Do you? I thought that it was only me." He looks at you as one looks at a man from one\'s own village.', '"We are not to count them," he says. "It is not permitted. And it does no good."'],
    ] },
  { id: 'h_tax', from: -214, to: -202, open: () => ({ all: '"They have taken my slaves for the oars," he says. "All that I was assessed for, with thirty days\' bread that I had to bake for them. I do not complain. I only mention that I am carrying in my own water, and that I have found out how far it is."' }),
    ans: () => [
      ['wry', '"How far is it?"', '"Two hundred and twelve steps. The cook used to say that it was a long way. I had him beaten for it once." He looks at his hands.', '"You may go and see," he says. "The bucket is behind you."'],
      ['kind', '"I will send you a man on the days when I can spare one."', '"No. No, we must all do it, or it is no use. But you may stay and help me with the next one." You do.', '"I can carry water," he says.'],
      ['firm', '"It will build the ship that ends it."', '"It had better," he says. "They are good slaves. I want them back, and I want them to have seen it."', '"You have been reading the notices," he says.'],
    ] },
  { id: 'h_mourn', from: -212, to: -203, open: () => ({ all: '"The women are out again with wet hair, sweeping the temple steps," he says. "They have a new prophet in the Forum every market day, and he sells little books. A respectable woman told my wife that she sacrifices now in a way that her mother never heard of. When men are afraid they build walls. What do we do about the other half of the city?"' }),
    ans: () => [
      ['frank', '"They are burying their sons. Let them sweep."', '"I suppose that no wall was ever hurt by being swept," he says. He is ashamed of having asked.', '"That is how it begins," he says. "Somebody is kind about it."'],
      ['firm', '"The praetor had the books in once. He can do it again."', '"I hope so. It is not our gods that I am afraid of. It is running out of them."', '"And what will he give them in place of the books?" he says. You had not thought of that.'],
      ['wry', '"What do the little books cost?"', '"Two asses. My wife has four of them," he says heavily.', '"You would make a joke in a temple," he says.'],
    ] },
  { id: 'm_greek', from: -200, to: -134, open: () => ({ all: '"I bought a cook," he says. "A Sicilian. He cost me more than the horse, and when I was a boy the cook was the slave one had for nothing, because he was no good at anything else. My father ate porridge. I was sick for a day, after the first dinner. And now I cannot go back to the porridge. That is what frightens me."' }),
    ans: () => [
      ['wry', '"What did he make?"', '"A fish, that was not a fish," he says with awe. You must come and see it.', '"That is what everybody asks me," he says sadly. "Nobody asks about my father."'],
      ['firm', '"Sell him while the price is up."', '"I ought to." He listens to something that is going on in the kitchen. "After the Kalends," he says.', '"You have not eaten his fish," he says.'],
      ['frank', '"We beat them, and they are teaching us how to live. It happens."', '"That is just what I was trying to say, and you have made it sound quite respectable."', '"They are teaching us how to eat," he says. "How to live I knew."'],
    ] },
  { id: 'm_farm', from: -200, to: -120, open: () => ({ all: '"There were nine farms round the place where I was born," he says. "I rode past it in the autumn. There is one now. It is very handsome. I asked a man in the field whose it was, and he did not understand me. He was chained. I looked for the road to my old nurse\'s house, and it had been ploughed. It is my cousin\'s farm, you know. He showed it to me himself. He was proud of it."' }),
    ans: () => [
      ['frank', '"And where are the nine?"', '"Here," he says. "In the Subura. They sell their votes. I have bought some of them."', '"Not on my doorstep, if that is what you mean," he says.'],
      ['sly', '"What does it bring in, your cousin\'s?"', '"Twice what the nine did." He tells you the sum. It is a good sum, and for some time neither of you says anything.', '"I tell you about my nurse," he says, "and you ask me that."'],
      ['kind', '"Did you find your nurse?"', '"She lives over a fuller\'s now. I took her a cheese. She said that it was not as good as ours." He has to stop for a moment.', '"No," he says, "and I did not look for long. You need not look at me like that."'],
    ] },
  { id: 'r_streets', from: -100, to: -45, open: () => ({ all: '"I do not go out in the evening now without two men and a torch," he says. "My father went out with a torch. It was so as not to fall over things. I had to ask the price of a man who can use a club, and do you know, there is a price. There is a street for them. They wanted to know if I needed them for a day, or for an election."' }),
    ans: () => [
      ['firm', '"When every man has two, somebody will have two hundred."', '"Somebody has," he says. "I looked at the queue. It was not all people like me."', '"I have two," he says, "and I sleep. You must do as you think best."'],
      ['wry', '"Is there a rate for the whole year?"', '"There is! And you feed them." He tells you what they eat. It becomes quite a cheerful conversation.', '"You will laugh until you meet them," he says.'],
      ['frank', '"I have thought of it too. I have not liked the thought."', '"No. That is it. One ought not to be able to get used to it." He sends them to walk home with you all the same.', '"Liking has nothing to do with it," he says.'],
    ] },
  { id: 'r_debt', from: -88, to: -45, open: () => ({ all: '"Half the men who came to my last dinner have pledged the plate that they gave me dinner on the month before," he says. "I worked it out. I lent to one of them, he paid another, the other paid a third, and he had borrowed it from me. If any one of us sneezes we shall all be out in the road."' }),
    ans: () => [
      ['wry', '"Then we must keep warm."', 'He laughs. He has had a cold since the Ides, and nobody has let him forget it.', '"I had hoped that you would see it," he says. "You have not lent enough."'],
      ['sly', '"Which of them would you call in first?"', 'He thinks, and tells you a name, and then looks as though he would like to have it back.', '"So you can be there before me?" he says.', 'know'],
      ['frank', '"I should want it written down, all of it, and read aloud."', '"There was a praetor once who took the debtors\' part. They cut his throat at the altar. But you are quite right."', '"Read aloud!" he says. He has turned a bad colour.'],
    ] },
  { id: 'r_books', from: -80, to: -30, open: () => ({ all: '"I have had a man in to put my books in order," he says. "He asked me which I wanted at the front. I said the ones that I had read. He put them there. It took him no time at all. Now I sit and look at the others. What are you reading?"' }),
    ans: () => [
      ['frank', '"Accounts."', '"Thank the gods. Everybody else says Plato."', '"Ah," he says. "Yes. I believe there is a great deal of that about."'],
      ['kind', '"Lend me one that you have not read, and I will tell you what is in it."', '"Would you?" It is the best offer he has had this year. You go home with a philosopher under each arm.', '"I should have got to them in time," he says.'],
      ['wry', '"The backs of other people\'s."', '"They are the most reliable part," he says, delighted.', '"You ought to read something," he says. "It shows, you know, when a man does not."'],
    ] },
  { id: 'e_quiet', from: -20, to: 60, open: () => ({ all: '"I found my grandfather\'s speeches," he says. "Seven rolls. He called the consul a robber to his face, and went home to dinner. I read it standing up. I had to go and see that the door was shut. Then I asked myself why I had gone to see to the door. There is nothing in it against anybody living."' }),
    ans: () => [
      ['frank', '"Everybody looks at the door. I did when you began."', '"So you did," he says. "I saw you." After that you talk of other things, as men do who know something of each other.', '"I should not repeat that," he says at once. "I shall not."', 'vow:quiet'],
      ['firm', '"Your grandfather\'s freedom cost a good many people their heads."', '"So it did. His, for one," he says. "I always leave that out."', '"That is what one says," he answers politely, and rolls up the speech.'],
      ['wry', '"Was it a good speech?"', '"It was shocking. The grammar!" He reads you the best part. You both keep your voices down.', '"I do not know that one ought to call it good," he says, looking at the slave.'],
    ] },
  { id: 'e_legacy', from: 14, to: 180, open: () => ({ all: '"I have been ill," he says, "and it was most interesting. Fourteen people sent me soup. There is a man who has sent me a peacock every winter since my wife died: he has a cough, but he came through the snow. I got well. You should have seen their faces. I had to give one of them a chair. Now I cough whenever I want a peacock."' }),
    ans: () => [
      ['wry', '"I ought to have brought soup."', '"You brought nothing at all. I noticed that. Sit down, sit down." He is enjoying himself enormously.', '"No doubt you will the next time," he says.'],
      ['frank', '"Leave it all to somebody who has not asked."', '"There is nobody! I have looked. There is one old slave who tells me that I drink too much. I may do it, to see their faces."', '"I had not asked for advice about my will," he says. "People do begin like that."'],
      ['kind', '"Are you lonely?"', 'He stops smiling. "Well," he says. "That is a question that comes without soup." He asks you to come back on the Nones.', '"With fourteen people on the stairs?" he says shortly.'],
    ] },
  { id: 'e_province', from: 70, to: 235, open: () => ({ all: '"The man beside me in the House comes from Spain," he says, "and the one behind him from Africa, and there is a Greek. I listened to them for an hour. They were quoting Cato to each other. I looked round at the old families to see what they thought of it. There were four of us. One was asleep."' }),
    ans: () => [
      ['frank', '"They want it. That is why they know it by heart."', '"Yes," he says slowly. "We only had it. That is well put. I shall say that I thought of it."', '"I also know it by heart," he says. "I was not aware that it counted."'],
      ['wry', '"Did they wake him?"', '"The Spaniard put a cloak over him," he says. "It was so gently done that I nearly wept."', '"You may smile. Your grandson will have to learn Punic," he says.'],
      ['firm', '"Rome took them in. It is what Rome is for."', '"So my father used to say. He said it in rather a louder voice than he needed to."', '"It was for us, too," he says, "at one time."'],
    ] },
  { id: 't_coin', from: 235, to: 300, open: () => ({ all: '"Look at this," he says, and rubs a coin with his thumb. The silver comes off, and there is copper under it. "My rents are paid to me in these. I pay the tax in them, and the taxman will not take them; he wants wheat. It has Caesar\'s own head on it, and Caesar\'s own man bites it, and gives it back to me."' }),
    ans: () => [
      ['sly', '"Pay your debts today, then, and take your rents in oil."', '"I had got as far as the oil," he says. "Today. Yes. Would you excuse me for one moment?" He goes out to speak to his steward.', '"I dare say that is clever," he says. "I was thinking of the man I should be paying."', 'know'],
      ['frank', '"I keep the old ones. I look at them sometimes."', 'He goes to a box, and shows you: Trajan, Antoninus, white and heavy. Neither of you says anything for some time.', '"There is a word for a man who keeps those," he says. "I should not tell people."'],
      ['wry', '"Which Caesar is it?"', '"I do not know!" he says. "It is worn. I think he was the one in the spring."', '"Lower your voice," he says.'],
    ] },
  { id: 't_wall', from: 250, to: 300, open: () => ({ all: '"My farm at the seventh milestone had a letter from the governor\'s office," he says. "They advise me to build a tower. At the seventh milestone! I went to look at my grandfather\'s house, and it has colonnades and forty windows, and I thought: he never once looked out of them for smoke."' }),
    ans: () => [
      ['firm', '"Build the tower."', '"I have ordered the stone. It is from the colonnade." He says it quite steadily.', '"One could say that of everything," he says. "One could wall up all of Italy."'],
      ['kind', '"Bring your people up here to mine, if it comes to that."', 'He is unable to answer for a moment. "Forty of them?" he says. "And the goats?" All forty, you say. The goats you will discuss.', '"It has not come to that," he says sharply. He would rather that you had not said it.', 'vow:youth'],
      ['frank', '"I dream of smoke."', '"We all do," he says. "I ask people. You would be surprised. We all do, and we talk about colonnades."', '"I wish you had not told me," he says.'],
    ] },
  { id: 't_office', from: 297, to: 305, open: () => ({ all: '"There are four Caesars\' courts to write to now," he says, "and a vicar over the governor, and a prefect over the vicar. I wrote to ask for a bridge to be mended. I have had nine letters. They are beautifully written. The last one asks me which bridge."' }),
    ans: () => [
      ['wry', '"What did you answer?"', '"That it was the one that is no longer there," he says. "I am expecting a tenth."', '"The truth, of course," he says. "It is on the file."'],
      ['sly', '"Send the clerk a ham."', '"A ham! I sent him Virgil." He is much struck. "I see. I see. Which cut?"', '"One should not have to," he says. It is quite true.', 'know'],
      ['firm', '"Mend it yourself, and put your name on it."', '"It is not permitted without leave." He thinks. "It would be mended, though. By the time they had asked who did it." He begins to smile.', '"With what?" he says. "Have you seen the tax?"'],
    ] },
  { id: 't_faith', from: 250, to: 337, open: () => ({ all: '"My wife\'s maid is one of the Christians," he says. "I have known it for years. I asked her once, what do you do there? She said that they eat bread, and that they take up a collection for widows. I had been expecting something else. I have gone about ever since feeling that I had been cheated of something."' }),
    ans: () => [
      ['frank', '"There are more of them than anyone says."', '"She says so too. She says it to comfort me," he says, bewildered.', '"I should not go about counting them," he says. "People would ask you why."'],
      ['kind', '"You kept quiet about her."', '"She does my wife\'s hair," he says gruffly. "One cannot replace a woman like that." He has gone rather red.', '"I have told you that in confidence," he says. "I see I should not have."', 'vow:quiet'],
      ['firm', '"The gods were here first."', '"Yes," he says. "I go to them. I burn what I should. I only thought that they might take up a collection, too."', '"I said nothing against the gods," he says quickly.'],
    ] },

  // ————— the talk of any age —————
  { id: 'a_tomb', open: () => ({
      blunt: '"I have been to see my tomb," he says. "It is crooked. I told the mason so. He said that I should not notice it."',
      smooth: '"I am having the tomb finished," he says. "One should see to it oneself. My brother left it to his heirs, and he has a very small stone, and they have a new boat."',
      kind: '"They have asked me what I want on the stone," he says. "I have written nine lines. My wife says that it reads like a man who is asking for something. She crossed out seven."',
      grave: '"I have chosen the words for my tomb," he says. "My name, my father\'s, and what I held. There was room for one thing more, and I have sat over it since the Nones. It is a very small space. It turns out to be large enough."' }),
    ans: () => [
      ['frank', '"What did you leave out?"', 'He looks at you for some time. "My brother," he says. "Yes. He should be on it." He calls for the tablet.', '"Nothing that concerns a visitor," he says.'],
      ['wry', '"Leave a space. You may do something yet."', '"At my age! What?" But you see him begin to consider it.', '"You are in good spirits," he says. "I was speaking of my death."'],
      ['kind', '"Put that you were good company. It is true, and nobody ever says it."', '"Can one put that?" he says. He is so pleased that he forgets to offer you anything.', '"I should not care to be remembered for my dinners," he says.'],
    ] },
  { id: 'a_portrait', open: () => ({ all: 'There is a clay head on the table, with a wet cloth over it. He takes off the cloth. It has his nose. It has rather more of his chin than he has. "He says that he can take it down," he tells you, "or he can leave it, and I can grow into it. He was not joking. What do you see? Do not look at me first. Look at that."' }),
    ans: () => [
      ['frank', '"I see a man who has not been told something."', 'He puts the cloth back slowly. "That is my father," he says. "He has made my father. I thought I knew it from somewhere."', '"I asked about the chin," he says.'],
      ['wry', '"I see that he charges by the pound."', '"He does!" he says. "He weighed it in front of me." The chin comes off that same week.', '"It is a likeness," he says stiffly. "Everybody else has said so."'],
      ['firm', '"Leave it as it is. They will want to know who you were, and not how you looked."', '"That is well said." He turns it to the light. He is already getting used to the chin.', '"They will not have anything else to go by," he says.'],
    ] },
  { id: 'a_noise', open: (f) => ({ all: `You can hardly hear him. On the other side of the wall somebody is breaking stone. "He is adding a storey," he shouts. "The new man. He wishes to have a view. I have lived beside that wall for ${yrs(f, 30)} years, and nobody ever told me that there was a view. Now I lie awake at night and think that there is a view."` }),
    ans: () => [
      ['wry', '"Then go up and look at it. Ask him to dinner, on his own roof."', 'It has truly never occurred to him. A week later he sends to tell you that one can see the Alban Mount, and that the new man is from Reate, and is not at all a bad fellow.', '"I have not been introduced to him," he shouts.'],
      ['bold', '"Take him to court. He is stealing your light."', '"My light!" he shouts. "Of course! It is mine!" He is a happy man for the rest of the year.', '"I should have to stand up and say so," he shouts, "in front of people."'],
      ['frank', '"You could add one, too."', '"With what?" he shouts. The noise stops just at that moment, and the whole street hears it. He begins to laugh.', '"And then he will add another," he shouts, "and we shall both fall down."'],
    ] },
  { id: 'a_doctor', open: (f) => ({ all: `The doctor is going out as you come in, a Greek with very clean hands. "I am not to eat figs," says ${f.he}, "and I am to walk, and to be cheerful. The last one said that I was to eat figs, and lie down. He took the same fee. I asked this one what became of the last one's patients. He said that they were cheerful."` }),
    ans: () => [
      ['wry', '"Alternate days, then."', '"Figs today, and philosophy tomorrow." He sends after the doctor to ask if that will do.', '"It is my stomach that you are talking about," he says.'],
      ['kind', '"Are you ill? Truly?"', 'He waits until the slave has gone. "I do not know," he says. "It is here. It comes in the night." He is relieved to have said it, and you talk of something else.', '"I am perfectly well," he says, a good deal too quickly.'],
      ['firm', '"Walk. My father did, and he buried three doctors."', '"Come with me, then," he says, and he makes you go round the whole Campus with him, at a pace that surprises you both.', '"I dare say that he had a stronger stomach," he says.'],
    ] },
  { id: 'a_slave', open: () => ({
      blunt: '"My cook has run off," he says. "Nine years. I never laid a hand on him. He left the kitchen clean. That is what I cannot get over. He washed the pans, and then he went."',
      smooth: '"Somebody has told my secretary what he would fetch in the market," he says. "He now writes my letters with a kind of pity. I wonder if you would know who it was."',
      kind: '"My old nurse has died," he says. "She was a slave of my father\'s. I have sat with ambassadors, and I could not get through my dinner. My son looked at me as if I had done something in the street."',
      grave: '"I freed a man today," he says. "He was born in this house on the same day that I was. He thanked me very correctly. Then he asked leave to go and look at the river. I have been thinking that in all this time I never knew he wanted to look at the river."' }),
    ans: () => [
      ['frank', '"What was his name? Or hers. You did not say."', 'He tells you, at once, and then is quiet. "No," he says. "I did not, did I?"', '"Is that of interest?" he says.'],
      ['kind', '"You had them a long time. One feels it."', '"One does," he says. "One is not supposed to say so. Have some wine."', '"They are not one\'s cousins," he says. He is annoyed at having spoken of it.'],
      ['firm', '"It is the way of a house. There will be another."', '"Yes. Of course." You have given him something to hold on to, and he is glad of it.', '"I see," he says. "Yes. So I have been told all day."'],
    ] },
  { id: 'a_dream', open: () => ({ all: '"I had a dream," he says. "I was speaking in the Forum, and I had no toga on. You have had it too. Everyone has had it. But in mine nobody minded. They went on listening to me. It was the best speech I have ever made. I woke up furious, because I could not remember one word."' }),
    ans: () => [
      ['wry', '"Did you try it without the toga?"', '"In the garden," he says, lowering his voice. "The gardener has asked for a different post."', '"I ought to have known better than to tell it," he says.'],
      ['frank', '"I had it with the toga, and no Forum."', '"Oh, that is much worse," he says with great sympathy. You compare the details. It is an odd way to come to know a man, and quite a quick one.', '"That is a different dream," he says.'],
      ['sly', '"Tell people that you remember it. They will be afraid to ask."', '"One could say that it was a warning," he says thoughtfully. By the Ides three people have asked him what he dreamed, and changed their minds about something.', '"I do not make use of the gods in that way," he says.'],
    ] },
  { id: 'a_brother', open: () => ({ all: '"My brother and I have not spoken for four years," he says. "It was over a dinner service. Our mother left it to us both. He has the plates, and I have the dishes. When I give a dinner I have to buy plates. I know that he has to buy dishes, since I have asked the man who sells them to him. He asks after me, I am told."' }),
    ans: () => [
      ['kind', '"Ask him to dinner, and tell him to bring the plates."', 'He stands quite still. "He would come," he says. "That is what I am afraid of." You hear a month later that he did, and that they broke one.', '"It is a question of what is right," he says.'],
      ['wry', '"I should ask that man for a share of his profits."', '"He has bought a house on us," he says, and begins to laugh, and then does not know where to look.', '"It was our mother\'s," he says.'],
      ['firm', '"Send him the dishes."', '"All of them?" You say all of them. "Then I should have won," he says slowly. "By Hercules, I should have won."', '"I will not be the first," he says. "I am the elder."'],
    ] },
  { id: 'a_wine', open: () => ({
      blunt: 'He puts a cup into your hand before you have your cloak off. "Drink that," he says. "Do not say anything. Look at my face, and drink it, and then tell me what I paid for it."',
      smooth: 'He gives you wine from a jar with a very old label. "I should like your opinion," he says. "I gave a great deal for it. I have asked four people, and they all said that it was remarkable, and they all put down the cup."',
      kind: '"I made it myself," he says, and gives you a cup. "From my own vines. It is the first year. I should like you to be quite honest with me, and I should like you to be careful."',
      grave: 'He pours you wine with water in it, three parts to one, as his grandfather did. "It is not good," he says. "My grandfather planted it. I have been told to root it up. I give it to people, and see what they do with their faces."' }),
    ans: () => [
      ['frank', '"It is vinegar."', '"It is, is it not?" he cries. "Thank you! I had begun to think it was I." He pours it on the garden, and something there dies.', '"It is an unusual wine," he says, and takes the cup away from you.'],
      ['kind', 'You drink it all, and hold out the cup.', 'He looks at you with deep respect. "Nobody has ever done that," he says. "You must have been a soldier."', '"You need not suffer for my sake," he says, seeing your eyes.'],
      ['wry', '"It would be very good with a salad."', 'He shouts for a salad. He has a cousin to dinner on it that same night, and he writes to tell you what the cousin said.', '"One does not pour this on lettuce," he says.'],
    ] },

  // ————— at a great man's side —————
  { id: 'f_look', follow: 1, open: (f) => ({ all: `You have walked behind ${f.he} from his door to the Rostra with his documents under your arm. He stops where the crowd is thick. "What did you see?" he says without turning round. "Between the house and here. I saw nine things. Give me one of them."` }),
    ans: () => [
      ['frank', '"A man who saw you coming, and went into a shop."', '"A barber\'s. He was bald. You did see." He begins to walk again, and this time you are beside him.', '"You might have given me one that was not about me," he says.'],
      ['sly', '"Two senators who stopped talking until we had passed."', '"Which two?" You tell him. "Those two," he says. "Now that was worth having you for."', '"And you suppose it was about us," he says. "At your age one does."', 'know'],
      ['wry', '"Your left shoe is undone."', 'He looks down. He looks at the whole Forum. Then he puts his foot on the step, and you tie it. "Ten," he says.', '"I asked you what you saw," he says, and walks on with it undone.'],
    ] },
  { id: 'f_wait', follow: 1, open: (f) => ({ all: `The court sits late, and ${f.he} has been waiting since the second hour to be heard. The other young men have gone off to the ball-court. He looks round and finds you still there. "You could be playing," he says. "What are you getting from this, precisely?"` }),
    ans: () => [
      ['frank', '"I am learning how you wait."', 'It takes him by surprise. "It is most of it," he says. "Nobody ever comes to learn that part. I was as bad at it as you are."', '"That is a pretty answer," he says. He has heard pretty answers.'],
      ['wry', '"Sore feet, sir."', '"So am I." He moves up, and gives you half of the bench. It is not a thing one does.', '"Then go home and sit down," he says.'],
      ['bold', '"I am here so that you will remember I was."', '"Ah! Well. I shall," he says. "I did just the same, to a better man than I am."', '"You had better have let me find that out," he says.'],
    ] },
  { id: 'f_lie', follow: 1, open: (f) => ({ all: `All morning ${f.he} has told people that he will see to it. On the steps he sends the slave ahead, and you are alone. "I told ten people yes today," he says. "I can do four of them. You were standing behind me. You must have been counting. What did you think?"` }),
    ans: () => [
      ['frank', '"I thought that I should have said no to six."', '"And you would have made six enemies before noon. But you are right that I ought to have, and I am glad you are not used to it yet."', '"You would never have been elected to anything," he says.'],
      ['sly', '"I wondered how you chose the four."', '"The ones who will come back." He looks at you sidelong. "Remember that. Do not tell it to anybody whom I said yes to."', '"I had hoped for a better question from you than that," he says.', 'vow:quiet'],
      ['kind', '"I thought that they went away happier."', '"They did," he says. "Until about the Ides. Somebody has to be fond of them until the Ides."', '"That is the excuse," he says. "I know the excuse. I asked you what you thought."'],
    ] },
  { id: 'f_name', follow: 1, open: (f) => ({ all: `${f.he} stops a fat man on the Sacred Way, asks after his mule and his knee, and has his hand wrung for it. When the man has gone he lets out his breath. "Who was that?" he asks you.` }),
    ans: () => [
      ['frank', '"I do not know."', '"Nor do I! He has a mule, and he limps. The rest I left to him. Find out by tomorrow, will you?" You do. He is a baker, and has two brothers.', '"Then what am I bringing you for?" he says.'],
      ['wry', '"The mule\'s friend."', 'He laughs out loud in the middle of the Forum, and people turn to see what is so good, and for a moment you are part of it.', '"He votes," he says. "The mule does not."'],
      ['bold', '"Tell him that you have forgotten. He would like you for it."', '"Would he?" He is actually considering it. He tries it on the next one, and it works, and he is quite put out.', '"You would not say that if you had ever forgotten a man\'s name to his face," he says.'],
    ] },
  { id: 'f_speech', follow: 1, open: (f) => ({ all: `${f.he} has spoken for an hour, and it was not one of his good days. In the shade behind the temple he wipes his neck. The friends say what friends say. Then they have gone. "And you?" he says. "You stood at the back. What did it look like from there?"` }),
    ans: () => [
      ['frank', '"They were with you until you began to count off your reasons on your fingers."', '"How many were there?" "Seven." "Gods," he says. "Three. Never more than three. Hit me, if I do it again."', '"There were seven reasons," he says coldly. "I counted them because there were seven."', 'blunt'],
      ['kind', '"The end was good. They were quiet at the end."', '"They were, were they not?" He folds up the cloth. "One can live on an end, for a day or so."', '"They were asleep," he says. "I am not a child."'],
      ['sly', '"Your opponent was sweating when you sat down."', '"Was he? How much?" You show him. He walks home a good deal faster than he came.', '"It was the noon sun. We were all sweating," he says.'],
    ] },
  { id: 'f_house', follow: 1, open: (f) => ({ all: `${f.he} has kept you to supper, which he does not do for the others. There is bread and an egg. "You have been carrying my things for some time now," he says, "and I have never asked what you want. Everyone else has told me what he wants before he has sat down. I began to think that you were deep."` }),
    ans: () => [
      ['bold', '"I want to stand where you stand."', '"Good. I was afraid that it would be something small." He gives you half the egg.', '"I am still standing there," he says.'],
      ['frank', '"I do not know yet. That is why I come."', '"Hm," he says. "That may be the first true thing that anyone has said in this room since the Saturnalia."', '"Then I hope you will find out," he says, "while I can still be of use to you."'],
      ['wry', '"The egg, sir."', 'He pushes the dish across to you. He is still laughing when the lamps are lit.', '"Eat it, then," he says, and calls for his secretary.'],
    ] },
  { id: 'f_enemy', follow: 1, open: (f) => ({ all: `A man bows to ${f.he} from the steps of a temple, very low, and ${f.he} bows back lower. "That one would dance at my funeral," he tells you when you are round the corner. "I have dined with him for ${yrs(f, 20)} years. Do you think that is false of me?"` }),
    ans: () => [
      ['frank', '"Yes."', '"Yes," he says. "It is. I used to mind it. Go on minding it for as long as you can."', '"You are young," he says. It is not a compliment.'],
      ['firm', '"I think that it keeps the peace."', '"It does. If we said what we meant there would not be a whole window in the city. You will do well."', '"It keeps me in dinners," he says. "Let us not make it too noble."'],
      ['sly', '"I think he wondered who I was."', '"He did. He will have found out by tonight." He looks pleased. "You had better start to have some enemies of your own. I will lend you that one."', '"I was talking about him, not you," he says.', 'dig'],
    ] },

  // ————— Caesar, when he is not one of the famous —————
  { id: 'c_wait', caesar: 1, open: () => ({ all: 'You are passed from one door to the next, and searched at two of them. Caesar is tired, and does not get up. "They tell me that you have asked for nothing," he says. "It has been a cause of some alarm. My secretary has a list of the men who ask, and a second list, quite a short one, of those who do not. Which would you say that I ought to read first?"' }),
    ans: () => [
      ['frank', '"The second, Caesar. We are only slow."', '"That is what I thought," he says. "Well. When you have made up your mind, come yourself. Do not send a cousin."', '"So you are on your way to the other," he says.'],
      ['firm', '"Neither. I came to pay my respects."', '"Did you?" He is so little used to it that he does not know what to do with his hands.', '"They are paid," says Caesar, and looks at the next name.'],
      ['wry', '"I should burn both, and see who comes to ask about it."', 'He smiles, for the first time in the interview and possibly in the week. The secretary does not.', '"You are humorous," he says. In this room it is not a thing one wishes to be told.'],
    ] },
  { id: 'c_truth', caesar: 1, open: () => ({ all: 'Caesar sends out everybody but the guard. "I hear that there is no complaint in the city about anything," he says. "I hear it every morning. I drove through it yesterday, and I noticed that the street had been washed. Not the next one. I could see it down the side. Tell me about the next one."' }),
    ans: () => [
      ['frank', 'You tell him.', 'He listens to all of it with his chin on his fist. "Thank you," he says. "Go out by the side. You will be asked what we talked of. It was horses."', 'He listens, and you see his face close like a shutter. "I asked for one street," he says.', 'vow:quiet'],
      ['sly', '"I would sooner that Caesar saw it for himself. At noon, and with no notice."', '"With no notice," he says to himself. He begins to look like a boy who means to climb out of a window.', '"You mean that you will not say," he says.'],
      ['kind', '"They washed it because they wanted you to be pleased."', '"I know," he says. "It is the most tiring thing about them." But he says it more gently than he had begun.', '"They washed it because they were told to," says Caesar.'],
    ] },
  { id: 'c_small', caesar: 1, open: () => ({ all: 'Caesar is eating, alone, with nine people to watch him do it. A slave tastes each dish and is looked at for a while. "I should like to have one thing hot," he says to you. "One. You dine at home, I believe. What did you have last night?"' }),
    ans: () => [
      ['wry', '"Beans, Caesar. They were burnt."', '"Burnt!" he says with real longing. "And nobody was executed for it?"', '"I see," says Caesar. He does not ask you anything else.'],
      ['kind', '"My house would be honoured. It would be hot."', '"It would come with two hundred men, and be cold by the time they had looked under the couches. But I shall remember that somebody asked me."', '"There it is," he says. "Everybody asks me to dinner in the end."', 'dig'],
      ['frank', '"I was not hungry. I was coming here."', '"That is honest," he says. "I do that to people. I have never got used to it."', '"Is it so bad?" says Caesar, and you see too late that it was the wrong thing.'],
    ] },
  // ————— the talk of each age (new ones go after these: the memory counts by place) —————
  ...TALK_HANNIBAL, ...TALK_EMPIRE, ...TALK_THIRD, ...TALK_CHRISTIAN,
];

/** What he asks of you, or offers, when the first matter is done. */
export interface Ask {
  id: string; from?: number; to?: number;
  /** what must be so */
  need?: 'you_senator' | 'child' | 'optimates' | 'moderates' | 'populares' | 'old';
  /** he would ask it only of a man he thinks this well of */
  warm?: number;
  /** asked on a walk at his side, or by the man on the throne */
  where?: 'follow' | 'caesar';
  say: (f: Facts) => string;
  ans: (f: Facts) => [you: string, he: string, op: number, grant?: Grant][];
}
export const ASKS: Ask[] = [
  { id: 'loan', warm: 10, say: (f) => `He walks as far as the pool with you, and stops there. "I am going to ask you for ${f.money} denarii," he says to the fish in it. "I shall be laughed at if I ask my brother. You had better answer before I think of a joke."`,
    ans: (f) => [
      [`"You shall have it from me the next time I come."`, '"Then I shall have to be at home." He goes red, and is rude to a slave to cover it.', 4, 'vow:coin'],
      ['"I cannot. I would sooner tell you so."', '"Well," he says. "That was quick, at least. My brother takes a week."', -1, 'refused'],
      [`"What do you want ${f.money} for?"`, '"To lend to somebody else," he says miserably. It is a long story, and by the end you have both forgotten the money.', 1],
    ] },
  { id: 'speak', need: 'you_senator', warm: 0, say: () => '"There is a thing I want said in the House," he tells you at the door. "It is about the tenants on the public land. If I say it, they will say that I have tenants. If you say it, they will only wonder. Would you?"',
    ans: () => [
      ['"I will say it."', '"You will want to know what the thing is, first," he says. But he is pleased that you did not ask.', 4, 'vow:word'],
      ['"Say it yourself. I will get up after you."', 'He turns it over. "Both of us," he says. "It would look like a party. Good."', 2, 'dig'],
      ['"No. I have tenants too."', '"Ah," he says. "Yes. We all do. That is why no one ever says it."', -1, 'refused'],
    ] },
  { id: 'secret', warm: 0, say: () => 'He lowers his voice, though there is only an old dog in the court. "I should not tell you this," he says, and tells you. It concerns a will, and a senator you both know, and it would make a very good story. "You will not repeat it," he says. "I have repeated it, so I know how it is done."',
    ans: () => [
      ['"It stops with me."', 'He nods. You notice that he will remember having told you, and wait to hear it again.', 3, 'vow:quiet'],
      ['"Then why tell me?"', '"Because I was going to burst," he says simply. It is hard not to like him.', 2],
      ['"I had heard it. I heard that it was a daughter, not a niece."', '"A daughter!" He has to sit down upon the edge of the pool. You have each given the other something.', 1, 'know'],
    ] },
  { id: 'judge', warm: -20, say: () => '"Settle something for me," he says. "My neighbour\'s tree leans over my wall. The figs fall on my side. He says that they are his figs. I say that it is my floor. We have not spoken since the vintage. We were at school together."',
    ans: () => [
      ['"Send him a basket of his own figs."', 'He looks at you in dismay. "But that would end it," he says. Then he shouts for a basket.', 4],
      ['"By law, you have to let him in every other day to pick them up."', '"Every other day?" he says. "Is that so? I should have to look at him." You see that this would not be altogether unwelcome.', 3],
      ['"Cut the branch."', '"I like the figs," he says.', 0],
    ] },
  { id: 'slave', say: () => 'As you go the door-keeper, an old man, steps in front of his master. He has never done it before; you can see that by both of their faces. "Ask the gentleman, master," he says. "You said that you would. He has seen other houses. Ask him if thirty years is long."',
    ans: () => [
      ['"It is long."', 'His master looks at the old man, and at the chain of the door, which he has been holding for thirty years. "You had better come in tomorrow, Dama, and bring the praetor\'s man," he says at last. The old man cannot find the latch.', 3, 'dig'],
      ['"That is between him and you."', '"There," says his master, relieved. "You see, Dama." The old man opens the door for you, and he does not look at you as you go through it.', 1],
      ['"What would he do, if he were free?"', '"Sit down," says the old man, before anyone can stop him. It is so quiet for a moment that you hear the pool. Then his master begins to laugh, and has to wipe his eyes.', 3],
    ] },
  { id: 'advice', warm: 0, say: () => '"I shall give you some advice," he says, with his hand on your shoulder. "You did not ask for it, so it is worth what you paid. You are too easily found. When I want to know what you think, I have only to ask one of your friends. I did it yesterday."',
    ans: () => [
      ['"Which one?"', '"There," he says. "That is much better. No, I shall not tell you. Look for the one who asks how your visit went."', 2, 'know'],
      ['"I do not mind it being known."', '"Then you are very strong, or you have not been hurt yet. I hope that it is the first."', 1],
      ['"What did he say I thought?"', '"That I was an old gossip," he says. "It hurt me, rather. It was so well put."', 3],
    ] },
  { id: 'dinner', warm: 25, say: () => '"There is nobody coming tonight," he says. "I told the cook nobody, and he has killed the goose. He does it to spite me. Stay. We need not say anything clever."',
    ans: () => [
      ['You stay.', 'You say nothing clever at all, and are there until the lamps want filling. It is an excellent goose.', 4, 'calm'],
      ['"I am expected at home."', '"Of course you are. Somebody ought to be." He sends half of the goose after you in a cloth.', 0],
      ['"Only if the cook sits down with us."', 'The cook sits on the very edge of the couch, with his hands in his lap, and by the end is telling you both what is wrong with the State. He is not far out.', 3],
    ] },
  { id: 'opt', need: 'optimates', say: () => '"I shall ask you what my father asked everybody," he says. "Suppose that the crowd wants a thing, and it is a good thing. And suppose that the Senate has not been asked. Do you do it?"',
    ans: () => [
      ['"No. Next time it will be a bad thing, and they will know the way."', '"I wish that my father had met you," he says. He could not say more than that.', 4],
      ['"I do it, and ask the Senate to agree afterwards."', '"They would. They always do. That is what is wrong with them," he says gloomily.', 1],
      ['"If it is good, I do it."', '"Everybody\'s is good," he says. "I have never met a man whose was not." You have not lost him, but you have been moved down a couch or two.', -2, 'blunt'],
    ] },
  { id: 'pop', need: 'populares', say: () => '"Let me see your hands," he says, and turns one over as if to buy it. "When did you last talk to somebody who carries things? I do not mean gave him something. What did he say to you?"',
    ans: () => [
      ['"That his roof lets in the rain, and the landlord is a friend of mine."', '"And is he?" "He was." He gives you your hand back. "All right," he says. "You will do."', 4],
      ['"He asked me to move. I was standing on his rope."', 'He laughs so much that they hear it in the street. "That is the People for you! That is the whole of it!"', 3],
      ['"I have a steward for that."', '"So have they," he says. "It is you."', -2],
    ] },
  { id: 'mod', need: 'moderates', say: () => '"I am asked whose man I am," he says. "I say that I have two eyes. They look at me as if it were an illness. They are all so certain, on both sides. Are you certain?"',
    ans: () => [
      ['"On some days. I try not to vote on those."', '"I shall have that carved over the door," he says, and you think he may.', 4],
      ['"Yes. Someone has to be."', '"I envy you," he says. "I do, you know. One must sleep so well."', 0],
      ['"I am certain that I would sooner dine with you than with either of them."', '"That is not an answer," he says, and has another place laid.', 3],
    ] },
  { id: 'nothing', warm: -10, say: () => 'He goes with you as far as the street. It has begun to rain, and neither of you has a hood. "What was it that you came about?" he asks. "I have been waiting for it. You drank the wine and you were agreeable, and I thought: now it is coming. And then you got up."',
    ans: () => [
      ['"I came to see you."', 'He stands there in the rain with his mouth a little open. "Well, I am," he says. "I mean: thank you."', 4],
      ['"I shall think of something, and write to you."', '"Do. I shall not be able to rest until you have," he says, and he means it.', 2],
      ['"I wanted to see if you would ask."', '"Oh, that is good," he says after a moment. "That is quite horrible. I must use that."', 1],
    ] },
  { id: 'boy', need: 'child', warm: -10, say: (f) => `His boy ${f.son} has been sitting on the stairs the whole time. "Ask him," the father says. "He has a question for you. He has been practising it." The boy goes scarlet. "Were you ever afraid?" he says. "In a battle, or in front of people?"`,
    ans: () => [
      ['"Every time. One gets used to being afraid. That is all it is."', 'The boy breathes out. So, you notice, does his father.', 4],
      ['"Never."', '"There," says his father, "you see?" The boy says thank you. He looks at you, and you can see that he knows.', 0],
      ['"Once. I will tell you about it when you are older."', '"I am older than I was," says the boy, and his father is so proud that he has to cough.', 3],
    ] },
  { id: 'gods', to: 312, say: () => '"I had the haruspex in this morning," he says. "He looked at the liver, he looked at me, and then he said that the price would be the same. I have been trying to work it out ever since. Do you believe in all that?"',
    ans: () => [
      ['"I believe in paying him."', '"That is exactly what he said that you would say! Not you. Somebody." He is a good deal comforted.', 3],
      ['"I do. I would put off the journey."', '"What journey?" he says. "I never told you there was a journey." You leave him quite pale, and strangely grateful.', 1, 'dig'],
      ['"I believe the liver was bad. You should change your butcher."', '"One of these days," he says, "something will fall on you." But he does change the butcher.', 1],
    ] },
  { id: 'w_letter', where: 'follow', say: (f) => `He stops at his own door, and takes a sealed tablet from his bosom. "This goes to a house in the Carinae," says ${f.he}. "You are to give it to nobody but the lady herself. You will want to know what is in it. Everybody would. I am interested to see what you do about that."`,
    ans: () => [
      ['"I give it to the lady."', 'You do. She reads it, and laughs, and gives it to you to read. It says: "This boy did not open it."', 4, 'dig'],
      ['"I ask you what is in it."', '"A question," he says. "Good. Better than steam. It is a recipe for the cough." It very likely is.', 2],
      ['"I tell you that somebody has opened it before me. Look at the thread."', 'He looks at the thread for a long time. "Go and get me my secretary," he says in a new voice.', 3, 'know'],
    ] },
  { id: 'w_turn', where: 'follow', say: () => '"Tomorrow there is a small case," he says. "A wall, a drain, and two brothers. I ought to speak in it. I have a cold. I can feel it coming on. You know the papers better than I do, since you have been carrying them."',
    ans: () => [
      ['"I will speak."', 'You speak. Your knees are not your own, and you leave out the drain. But the younger brother weeps, and you win half of the wall. His cold is quite gone by noon.', 4, 'dig'],
      ['"I am not ready, sir."', '"Nobody is," he says. "Well. I shall have the cold again in the spring."', -1],
      ['"I will write it for you, and you will read it."', 'He reads it, and leaves out the best part, and wins. "It was too good," he tells you. "They would have known it was not mine."', 3],
    ] },
  { id: 'w_price', where: 'follow', say: () => '"I shall not always be here," he says in the street, for no reason that you can see. "There will be another man, and you will be at his heels, and he will ask what I was like. They do ask. They are not being kind. What are you going to say?"',
    ans: () => [
      ['"That you tied your own shoes."', '"Is that all?" he says. Then: "No. That will do. That will do very well."', 4],
      ['"That I learned it from you, and he may go and ask you himself."', '"You will go far," he says, "if you do not get knocked down first."', 3],
      ['"I shall say nothing."', '"Then he will think it was bad," he says. "Say something. Say that I was tall."', 2, 'vow:quiet'],
    ] },
  { id: 'w_street', from: -133, to: -31, where: 'follow', say: () => 'A woman takes hold of his toga in the open street. She has flour up to the elbows. "You told me the Ides," she says to him. "It is past the Ides. My son is still in the lock-up, and my husband has stood at your door every morning for two years." He looks at you across her head. It is the look of a man in deep water.',
    ans: () => [
      ['"I have his name, mother. I shall go there now."', 'You go there now. It takes until dark, and one of his seals, and he is out, and he is not at all grateful; but she is. Bread comes to the house every morning for a month.', 4, 'calm'],
      ['"The senator is expected in court."', 'It gets him away. Neither of you speaks until the Rostra. "Which Ides did I say?" he asks at last.', 1],
      ['You say nothing, and wait to see what he does.', 'He goes red. Then he takes her by her floury arm and walks her to the lock-up himself. "You might have helped me," he says afterwards. "But I see why you did not."', 2, 'dig'],
    ] },
  { id: 'k_alone', where: 'caesar', say: () => '"They will ask you outside how I look," says Caesar. "The doctors tell me one thing, and the secretaries give out another. I should like to know what a man thinks who is not paid by either."',
    ans: () => [
      ['"Tired, Caesar. I should say that you were tired."', '"Tired," he says. "Nobody is allowed to say it. Do you know, I feel better."', 4],
      ['"I shall say that you were well, and asked after them."', '"You have lived in this city a long time," says Caesar.', 2, 'vow:quiet'],
      ['"As a god looks."', '"I have seen them," he says. "They are marble." You are shown out by the long way.', -3],
    ] },
  { id: 'k_want', where: 'caesar', say: () => '"I can give you almost anything," says Caesar. "That is what is so dull about it. I look at a man, and I see him choosing. What I should like is for somebody, once, to give me something, and I do not mean a crown, or a horse."',
    ans: () => [
      ['You give him the pear that you had in your fold for the walk home.', 'He looks at it. He looks at the taster, and shakes his head at him, and bites. It is the most dangerous thing that anyone has done in that room this year.', 5],
      ['"My opinion, when you ask for it. It will not always be polite."', '"We shall see," he says. "It is like the pickled fish. One says that one likes it."', 2, 'vow:word'],
      ['"My life, Caesar."', '"I have that," says Caesar.', -2],
    ] },
  { id: 'fame', need: 'old', warm: 10, say: () => '"When they burn me," he says, "my cousin will make the speech. I have heard him practising. He has given me a battle that I was not at, and left out my drains. I built nine miles of drains. Will you see that somebody says it?"',
    ans: () => [
      ['"I will say it myself. Nine miles."', '"Nine and a half," he says at once. And then, quite simply, "Thank you."', 5, 'vow:word'],
      ['"Tell me about the battle, too."', '"I was in the baggage," he says. "It rained. But it was a very good battle. I have often thought so."', 3],
      ['"You have years yet."', '"That is what my cousin says," he answers. "He looks at the ceiling when he says it, too."', -1],
    ] },
];
/** What each age asks for, kept as a list of its own (its memory is a second number). */
export const ASKS_AGE: Ask[] = [...ASKS_HANNIBAL, ...ASKS_EMPIRE, ...ASKS_THIRD, ...ASKS_CHRISTIAN];

/** What follows from a table matter, each number shown under the answer. `who` is the speaker's own opinion of you. */
export interface TableGain { who?: number; wife?: number; guest?: number; house?: number; money?: number; influence?: number; dignitas?: number; popularity?: number; stress?: number }
export interface TableScene {
  id: string; from?: number; to?: number;
  /** who speaks: your wife, a man or woman of the household, the guest of honour */
  by: 'wife' | 'steward' | 'freedman' | 'cook' | 'girl' | 'guest';
  open: (n: TableNames) => string;
  ans: (n: TableNames) => [you: string, he: string, gain: TableGain][];
}
export interface TableNames { wife: string; steward: string; guest: string; other: string }
export const TABLE: TableScene[] = [
  { id: 'w_brother', by: 'wife', open: (n) => `Between the fish and the boar ${n.wife} leans across to you, still smiling at the guests. "My brother is sitting at the end of the third couch," she says, "and you have not said a word to him since the eggs. He wants a post. He will not ask, because he is my brother; and you will not notice, because you are my husband. I am asking."`,
    ans: (n) => [
      [`You raise your cup to him, and ask ${n.guest} what posts are going.`, 'By the fruit it is as good as arranged. She does not thank you. She takes the best pear from her own plate and puts it on yours.', { wife: 5, influence: -2 }],
      ['"Let him ask me himself."', '"He would sooner starve," she says. "So would you. It is why I do the asking." She goes back to her guests, and does not lean over again.', { wife: -3 }],
      ['"What can he do?"', 'She thinks about it honestly. "He is kind to horses," she says. You both look at him. You both begin to laugh, and the whole table wants to know why.', { wife: 2, stress: -2 }],
    ] },
  { id: 'w_word', by: 'wife', open: (n) => `${n.guest} has been explaining the corn supply to the lady beside him, who owns two granaries. That lady is your wife. "How very interesting," says ${n.wife}. She turns her head, and gives you a look. It asks if she may.`,
    ans: (n) => [
      ['You nod.', `She asks him three questions, in a gentle voice. There is nothing left of him by the third. Everybody has a delightful time but ${n.guest}, and next morning the story is in every house that matters.`, { wife: 5, influence: 2, guest: -4 }],
      ['You shake your head.', `She lets ${n.guest} finish. It is a long time before he finishes. "You owe me for that," she says when the slaves are clearing, "and I shall choose what."`, { wife: -2, guest: 3 }],
      ['"My wife keeps our accounts, you know. Ask her."', `${n.guest} looks at her, and goes back in his mind over the last half hour, and turns red to the ears. Then, to his credit, he asks. They talk until the lamps are changed.`, { wife: 3, guest: 1 }],
    ] },
  { id: 'w_maid', by: 'wife', open: (n) => `A girl spills sauce on the best couch, and goes white. ${n.wife} has the stain covered with a napkin before anyone has turned round. "She was up all night with the cook's baby," she says to you behind her hand. "I know that you saw. I should like you not to have seen. And I should like her to have a day to sleep."`,
    ans: (n) => [
      ['"Seen what?"', `"Thank you," says ${n.wife}. The girl brings you your wine for the rest of the evening as if it were made of glass.`, { wife: 4, stress: -1 }],
      ['"Give her two days, and send the baby to somebody who sleeps."', `She puts her hand over yours for a moment, on the couch, where the guests can see it. It costs you a hired girl for the two days, and it is noticed.`, { wife: 5, money: -10, dignitas: 1 }],
      ['"There must be some order in the house."', '"There is," she says. "I keep it." She takes the napkin off the stain and leaves it there for you to look at.', { wife: -5 }],
    ] },
  { id: 'w_her', by: 'wife', open: (n) => `Somebody has asked what a man should look for in a wife, and the answers have gone round the couches, getting worse. ${n.wife} has been peeling an apple. "No one has asked what we look for," she says. "I had one question, before I married. Nobody would tell me the answer, and I had to find it out." The table is quiet. They are all looking at you.`,
    ans: (n) => [
      ['"What was the question?"', `"If you would ask me what it was," says ${n.wife}. There is a shout, and the women clap, and she gives you a piece of the apple on the point of the knife.`, { wife: 6, stress: -3 }],
      ['"And how did I do?"', '"You are still under examination," she says. The table roars. You have the feeling that it was a joke only on the top.', { wife: 2, influence: 1 }],
      ['You change the subject.', 'The talk goes to horses. She finishes the apple. She has peeled it all in one piece, and she drops it on her plate, and does not eat it.', { wife: -4 }],
    ] },
  { id: 'w_mother', by: 'wife', open: (n) => `"I had a letter from my mother," says ${n.wife}, when the musicians are loud enough to cover it. "Her roof is coming in. She does not say so. She writes that she has moved her bed, and then that she has moved it again. She has never asked you for a thing. She says that you are a careful man."`,
    ans: (n) => [
      ['"Send the builder tomorrow, and tell her he was in the street with nothing to do."', `"She will not believe it," says ${n.wife}. "She will be so pleased." It is not much of a lie, and it costs you 150 denarii.`, { wife: 7, money: -150 }],
      ['"Let her come here."', `${n.wife} considers it. You see her walk her mother in her mind through every room. "I will tell her that you offered," she says. "That will be nearly as good as a roof."`, { wife: 3 }],
      ['"I am a careful man."', '"Yes," she says. "I shall write and tell her that she was right."', { wife: -5 }],
    ] },
  { id: 's_wine', by: 'steward', open: (n) => `${n.steward} bends down to you to fill a cup that is already full. "Master, the good Falernian is gone," he says. "There were nine jars. I have found four. I know where the others went, and I should like to tell you, and I should like it not to be me who told you. He has a hard hand, and I sleep in the next bed."`,
    ans: (n) => [
      ['"I shall count them myself tomorrow, and be surprised."', `${n.steward} lets out his breath. You are very surprised next morning. Two of the jars are found to have been mislaid, and nobody in the kitchen looks at ${n.steward} at all.`, { money: 80, stress: 1 }],
      ['"Tell me now. You will not sleep there tonight."', `He tells you. He sleeps from that night by the door of your own room, on a new mattress, and in the morning he has brought you the accounts of the whole cellar without being asked.`, { influence: 1, money: 60 }],
      ['"Serve them the other, in the good jars."', '"I have been doing it for an hour, master," he says. Two senators have praised it. You find that you would have to be a far worse man than you are not to laugh.', { stress: -3 }],
    ] },
  { id: 's_free', by: 'steward', open: (n) => `When the third course is in, ${n.steward} does not go away. He has worked something out on a tablet, and he holds it where only you can see. It is a price, in his neat hand, and it is his own. "I have the half of it saved," he says. "I should like to know if the other half is long. I should not ask in front of company, only you are never by yourself."`,
    ans: (n) => [
      ['"Strike out the second half."', `He looks at the tablet for a time. Then he does it, with the blunt end, and has to do it twice. ${n.guest} has seen it all from the next couch, and will tell it better than it happened.`, { money: -200, dignitas: 2, popularity: 1 }],
      ['"Three years, and I will put it in writing."', '"In writing," he repeats. He takes round the fruit as if the floor were a good deal higher than it was before.', { dignitas: 1 }],
      ['"Not now."', '"No, master," he says, and turns the tablet over. Everything he brings you for the rest of the evening is exactly right, and you would give something for a spilt cup.', { stress: 2 }],
    ] },
  { id: 'c_boar', by: 'cook', open: () => `There is a noise behind the curtain, and the cook comes in, which cooks do not. He is very large, and he is weeping. "The boar is raw," he says to the whole company. "In the middle. I have been thirty years a cook. I would not let the boy carry it in and tell you so. I would sooner that it was I."`,
    ans: (n) => [
      ['"Then we shall eat the outside, and drink your health until the middle is done."', `They cheer him. He carves it himself, standing up, and explains it, and ${n.guest} is heard to say that it is the best dinner he has had this year. It is the first one anybody will remember.`, { influence: 2, stress: -2 }],
      ['"Take it away, and bring the cheese."', 'It is good cheese. The dinner ends early. From the kitchen, for some time, comes the noise of a man who breaks one plate and then another.', { money: -20 }],
      [`"Ask ${n.guest}. He is the guest."`, `${n.guest} looks at the boar, and at the cook. "I have eaten worse in camp, and thanked the gods for it," he says, and holds out his plate. He is rather a hero for the rest of the night, and he knows who gave him the chance.`, { guest: 4 }],
    ] },
  { id: 'g_flute', by: 'girl', open: (n) => `The flute-girl has stopped in the middle of the tune. ${n.other} has hold of her wrist. "I am hired to play until the lamps are out, sir," she says to you, not to him. She says it quite loudly, and in good Latin. "I am not hired for anything else. My mistress will want to know who broke the hand, if it is broken."`,
    ans: (n) => [
      [`"Let go of the lady's hand. We want the end of the tune."`, `It is "lady" that does it. ${n.other} lets go as though it were hot. She plays the end of the tune, and there is something in the way she plays it that makes one or two people sit up.`, { dignitas: 2, house: -3 }],
      ['You drop a cup.', `It breaks beautifully. In the running about she has changed her place, and is behind your own couch, and ${n.other} has forgotten what he was doing. "Thank you, sir," says the flute-girl under her breath, and begins again from the beginning.`, { money: -15, stress: -1 }],
      ['You look at the wall.', `After a while the tune begins again. It is not well played. ${n.other} finds you an excellent host.`, { house: 3, dignitas: -1, stress: 2 }],
    ] },
  { id: 'f_couch', by: 'freedman', open: () => `Your father's old freedman has been placed at the bottom of the third couch, where the draught is. He is a rich man now, richer than some of the men above him. "They have given me the small bread," he remarks to nobody. "And the wine in this jug is not the wine in that jug. I do not mind it. I used to carry them both. I only like to be told."`,
    ans: (n) => [
      ['You send your own cup down to him, and your own bread.', `He gets up, at his age, to drink it. ${n.guest} raises his eyebrows, and then, being a man of sense, raises his cup. The old man goes about for a month telling people what sort of house it is.`, { popularity: 2, influence: 1, guest: -1 }],
      ['"Next time there will be one wine for everyone."', '"That will cost you," says the freedman, who always knew what everything cost. He is much moved. "I can get it for you at a price."', { money: 40, dignitas: 1 }],
      ['"It is only the custom."', '"So was the whip," he says, quite cheerfully, and eats the small bread. The men near him have become very interested in their fish.', { popularity: -1, stress: 1 }],
    ] },
  { id: 'f_ship', by: 'freedman', open: () => `One of your freedmen, who has done well in oil, waits until you go out for air. "You gave me the money for my first ten jars," he says, "and you never asked for it back, and I never thanked you. I have a ship now. I called her after the house. I ought to have asked. She goes to Spain on the Nones, and there is room in her."`,
    ans: () => [
      ['"Then put my oil next to yours."', '"I have kept the place," he says. He has kept it for three voyages, it comes out, and not liked to say.', { money: 120 }],
      ['"I am glad that you called her that."', 'He cannot answer. He goes in again before you, and you hear him telling the whole of the third couch about his ship.', { popularity: 1, stress: -3 }],
      ['"You ought to have asked."', '"Yes," he says. "I shall have it painted out." It is not until you are back on your couch that you find you mind it.', { stress: 2, dignitas: 1 }],
    ] },
  { id: 'h_poem', by: 'guest', open: (n) => `"I have been turning something over," says ${n.guest}, when the tables have been taken out, "and it has come out in verses." There is a kind of silence. He takes a roll from his sleeve. It is as thick as a wrist. All down the couches men are looking at you, as sailors look at the captain.`,
    ans: (n) => [
      ['"Read us the best twenty lines, and leave us hungry."', `He is so taken by "hungry" that he does exactly that. They are not bad. He is applauded, and it is over, and three men press your hand as they go home.`, { guest: 4, influence: 1 }],
      ['"All of it!"', `It lasts until the second watch. ${n.guest} has never been so happy. No one else who was there will ever speak of it, or altogether forgive you.`, { guest: 8, influence: -2, stress: 2 }],
      ['"The lamps are low, alas."', `"I know it by heart," says ${n.guest}. But you have already risen, and all the others with you.`, { guest: -4, stress: -2 }],
    ] },
  { id: 'h_ask', by: 'guest', open: (n) => `${n.guest} has moved up the couch until his mouth is by your ear. "You have fed me very well," he says. "I have been asking myself what for. When I have a man to dinner I want something of him by the cheese. We are at the cheese. I shall begin to be anxious."`,
    ans: (n) => [
      ['"I want you to come again."', `"Is that all?" says ${n.guest}. He looks at the cheese as if there might be something under it. You can see that he will go home and think about it until morning.`, { guest: 5 }],
      ['"Your friends, on the day when I need them."', '"There! Now I can enjoy the cheese." He names four he will speak to, and takes a second piece.', { influence: 3, guest: -1 }],
      ['"I wanted to see how long you could go without asking."', `He is not quite sure that he likes that. "You are a dangerous host," says ${n.guest}. But he says it to several people afterwards, as if it did him some credit to have been there.`, { guest: 1, dignitas: 1 }],
    ] },
  { id: 'h_son', by: 'guest', open: (n) => `The wine has reached ${n.guest}, and it has not made him merry. "I quarrelled with my boy today," he says to his cup. "I told him that I was ashamed of him. I am not. I had a stone in my shoe. He went out, and I have come here to dinner, and I have been telling funny stories."`,
    ans: (n) => [
      ['"Go home. We shall say that you were taken ill."', `He looks at you, and gets up, and gives you his hand rather hard. His slave runs in front with the torch. ${n.other} asks if it was the oysters.`, { guest: 7 }],
      ['"Write him two lines now. I will send my man with it."', `He writes it on the back of the list of dishes. The answer comes before the fruit. He reads it, and puts it in his bosom, and asks the flute-player for something quick.`, { guest: 6 }],
      ['"They get over it."', '"I did not," says the guest of honour. "With mine." After that he tells another funny story.', { guest: -2 }],
    ] },
  { id: 's_taster', by: 'steward', from: 14, to: 284, open: (n) => `"There is a man in the kitchen, master," ${n.steward} says into your ear. "He says that he is the cook's cousin. The cook says so too. He has asked the boy who said what, on which couch, and he has a very good memory for a cook's cousin. I have given him some of the lentils. What shall I do with him?"`,
    ans: () => [
      ['"Give him the good wine. All that he can drink."', 'He goes home over the shoulder of the real cousin. Whatever he had to report about your dinner, it is not going to be clear.', { stress: -1, money: -20 }],
      ['You raise your voice, and propose the health of Caesar.', 'Everybody drinks it, standing. Everybody has understood. The talk is of racing from there on, and not one of them can have come to harm by you, and they know it.', { influence: 2, stress: 2 }],
      ['"Bring him in, and give him a place."', 'He is made to recline next to a senator, and he is given a napkin. He has never been so wretched. He goes before the fruit, and does not come again; but there will be a line about you somewhere.', { dignitas: 2, stress: 3 }],
    ] },
  ...TABLE_HANNIBAL, ...TABLE_EMPIRE, ...TABLE_THIRD, ...TABLE_CHRISTIAN,
];

/** What a man brings up again, from what passed between you before: said when he sees you next. */
export const MATTERS: Record<string, { open: (f: Facts) => string; ans: (f: Facts) => [you: string, he: string, op: number, grant?: Grant | 'pay' | 'speak' | 'youth' | 'sell' | 'claim' | 'sorry'][] }> = {
  'vow:word': {
    open: () => '"You gave me your word on something, the last time," he says. He does not say what. He is watching to see if you will. "I have not heard that anything was done. I thought that I would ask you before I asked somebody else."',
    ans: () => [
      ['"It will be done this week. I am going from here to do it."', 'You go from there, and do it. It takes four calls and a good deal of the credit you have. He hears of it before evening.', 5, 'speak'],
      ['"It has not been done, and I should have told you."', '"Yes," he says. "You should. But you have told me now." He does not mention it again. You both notice that.', -3],
      ['"These things take time."', '"They do," he says. "I am learning how much." He will not ask you a second time.', -6, 'mocked'],
    ] },
  'vow:coin': {
    open: (f) => `He talks of the weather, the games and somebody's gout, and at each pause there is a little more pause. You promised him ${f.money} denarii. He will clearly die before he mentions it.`,
    ans: (f) => [
      [`You put the ${f.money} on the table between you.`, '"Oh, that!" he says, as if he had truly forgotten, and puts a dish over it. His hand is not quite steady.', 7, 'pay'],
      ['"I cannot do it after all."', '"No, no. Do not think of it," he says. You can see that he had already spent it.', -5],
      ['You talk about the weather too.', 'He sees you to the door, and says that it may rain. He says it in a voice that you will hear again.', -7, 'mocked'],
    ] },
  'vow:youth': {
    open: () => '"You offered to take something off my hands," he says. "I have been keeping it ready. I did not like to send, in case you had only been polite. People are."',
    ans: () => [
      ['"Send it all over tonight."', 'It comes in three baskets and takes you half the month. When it is done he comes in person to thank you, and looks into the baskets as if he could not believe that they were empty.', 6, 'youth'],
      ['"I was only being polite, I am afraid."', '"Yes. I thought so," he says. "It was very polite."', -4],
      ['"Next month, when I am clear."', '"Of course," he says. He has written it down somewhere, you think: not the thing, but the answer.', -2, 'vow:youth'],
    ] },
  'vow:quiet': {
    open: () => '"I have been listening," he says. "For what I told you, or for what you saw. I tried two dinners and a barber. It has not come back to me from anywhere. I am not used to that."',
    ans: () => [
      ['"I said that it would not."', '"People do say so." He thinks of something, and decides to say it. "If you should ever have a thing of your own that must not come back, you know where the door is."', 4],
      ['"There is something I should like to know, in return."', '"That is fair," he says, and tells you. It is worth having.', 0, 'know'],
      ['You have in fact a buyer for it, and this is the time to sell.', 'You say something pleasant, and that evening you tell it to the man who wanted it. By the Nones it has come back to him from everywhere, and it has your name on it.', -14, 'sell'],
    ] },
  owe: {
    open: () => '"I told you to ask me for something," he says. "You have not. It has begun to prey on me. I do not like to be in debt to a patient man. Is there nothing that you want?"',
    ans: () => [
      ['"Your voice with your friends, this month."', '"Is that all?" He does it that same day, thoroughly, and is a lighter man for it.', 0, 'claim'],
      ['"Forget it. I had."', '"I cannot, now," he says. "Now I shall have to think well of you. It is a great nuisance."', 4],
      ['"Not yet."', '"I was afraid of that," he says, and pours you some more, with the look of a man feeding something.', 0, 'owe'],
    ] },
  blunt: {
    open: () => '"You were rude to me the last time," he says. "I was angry until about the ninth hour. Then I asked my wife if it was true, and she was so long in answering that I went to bed. Have you anything else?"',
    ans: () => [
      ['"No. That was the only thing."', '"Good. I could not do with two." He has had the best chair put out for you. You had not noticed it until now.', 4],
      ['"I ought to have said it better."', '"You ought not to have said it better. I should have missed it," he says.', 3],
      ['"Yes, one."', '"Gods," he says. He shuts his eyes. "Go on." You tell him. It is quite a small one, but it does not feel small to him.', -1, 'blunt'],
    ] },
  refused: {
    open: () => '"You said no to me," he says. "I have thought about it. Everybody else said that he would see. I am still waiting to hear what they saw. I did it without you, in the end, and it cost me something, and I do not know if I am angry with you or not."',
    ans: () => [
      ['"What did it cost you? Let me carry some of it."', '"It is done." But it was handsomely asked, and he lets that show.', 3],
      ['"I should say no again."', '"Yes, I think that you would," he says. "All right. I know where that wall is, then. It is something to know where a wall is."', 1],
      ['"You should be angry. It would do you good."', '"That," he says after a while, "is the most irritating thing that anybody has said to me this year."', -2],
    ] },
  mocked: {
    open: () => '"I should like to go back to something," he says. He has it ready; he has had it ready since you were last here. "You said a thing to me, and you smiled. I have been answering you in my bath ever since. I have thought of eleven answers. I find now that I do not want to use any of them. I only want you to know that I heard."',
    ans: () => [
      ['"I am sorry for it, and I will say so before your household."', 'He calls them in. You say it in front of the cook and four others. It is not pleasant. When they have gone he gives you his hand. "I should never have dared to," he says.', 7, 'sorry'],
      ['"Let me hear the best of the eleven."', 'He gives it to you. It is very good, and it goes in up to the hilt. He feels much better.', 3],
      ['"I do not remember it."', '"No," he says. "That is number twelve."', -5, 'mocked'],
    ] },
};
