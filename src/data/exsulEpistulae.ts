// Letters to a man who is not in Rome (R555), each by somebody whom this save knows: his wife, his child, a friend, the
// man who had him condemned, or the freedman who keeps the house. A letter comes once. The news in it (elections, wars,
// births, deaths) is read from the save by engine/exsulEpistulae.ts and set between the greeting and the letter.
export type Writer = 'wife' | 'child' | 'friend' | 'foe' | 'steward';
export interface LetterT { w: string; me: string; f: boolean; town: string; exile: boolean }

export const LETTERS: Record<Writer, ((t: LetterT) => string)[]> = {
  wife: [
    (t) => `"I have had the bed moved to the other wall. I tell you now, so that you should not walk into it when you come. ${t.exile ? 'People are very kind. They ask me how you are, and look over my shoulder while I tell them.' : 'People ask me when you are coming back, and I tell them, after the vintage.'} I have put your winter cloak out in the sun twice. It has the moth in the hood, and I have cut the hood off. It makes a good cloak without it."`,
    () => '"You write that I am not to be lonely. I am not lonely; I have forty people to feed. It is only that I put things aside to tell you, during the day, and then in the evening I have them all in a heap. The pears were good. The cook has married the wrong one. I have dismissed the man who was so rude about you, and taken him back, because he was the only one who could do the drains."',
    () => '"I went to the theatre. I sat where I always sit. A man on the stage said a line about friends who are far away, and there were people who looked round at me, and I did not know what to do with my face, so I dropped my fan. It was picked up for me by a person whom I will not name, who has not spoken to us for a year. I thought that you would like to know that he picked it up."',
    (t) => `"I dreamed that you had a beard. Have you a beard? You do not say. You tell me about the constitution of ${t.town || 'the vineyard'}, which I am sure is excellent. I should rather know what you have on your feet."`,
    () => '"I have sold the pearls. You are not to be angry; you never liked them. They went to the wife of a man who sells pickled fish, and she had them on at the games, and they looked very well on her. We are straight with everybody until the Kalends of July."',
    () => '"It is raining, and I have nothing to say, and there is a man going. So I say that it is raining. It has come through over your desk, in the same place as before. I have put the blue bowl under it. When I hear it in the night I think, for a moment, that you are up."',
    () => '"I am sending you the lamp, since you say that you cannot see to read. It is the one from my own table. You will say that it is too good. It wants the wick to be cut straight. Nobody there will know that, so I have cut you thirty."',
    () => '"I looked at myself this morning in the good mirror, by the window, as one looks over a house that one is going to let. I thought that you had better be prepared. I have also got rather sharp in my way of speaking. My mother had the same at my age. You used to say that you were sorry for my father."',
  ],
  child: [
    (t) => `"I hope that you are well. I am well. I have been told to write to you in Greek, and I have begun three times. ${t.f ? 'I have the keys on market-days now.' : 'They read out the names of the fathers, when we give in our names for things; and I have got into the way of saying yours before they can ask me.'} It is easier, if one says it first."`,
    () => '"There was a man at dinner who told a story about you. He did not know who I was, and nobody told him. It was not true, I think; it was about a horse. I laughed with the others. I have wished ever since to ask you if there had been a horse."',
    (t) => `"I have grown into your grey tunic. I did not ask. It was on the hook, and I was late. ${t.f ? 'I wear it for the garden.' : 'It is not even long on me.'} I tell you because everybody at home looked at me when I came down in it, and then they went on eating."`,
    () => '"You ask what I am reading. I am reading your speeches. I found them behind the oil. I had not known that you were so angry, when you were young. There is one where somebody has written \'pause here\' in the margin, and it is Mother\'s hand."',
    () => '"I have had to decide about the lower farm by myself, as there was no time to write. I have let it to the brother and not to the cousin. If that was wrong, do not tell me before the harvest."',
    () => '"I went past the place where you used to stand, at the corner by the Black Stone, and there was a man standing there and doing just what you did with your hand. I went up quite close to him. He asked me what I wanted."',
    () => '"Somebody has asked me what you are like. I began to say it, and it was all things from before I was ten: that you could crack a nut in your elbow, and that you were not to be spoken to until you had read your letters. I should like to have something more recent."',
  ],
  friend: [
    () => '"I said a word for you in the House. That is to say, I said your name, in the middle of a sentence about aqueducts, and nobody coughed. Two years ago they would have coughed. I put it down to the aqueducts."',
    () => '"You are well out of it. I tell everybody so. I say, he has got his garden and his books, and sleeps at night; and they all say, how I envy him; and then they look at the water-clock, and run. I ran as well."',
    () => '"My knee is worse, and my son has been elected to something. I had thought that I should enjoy it more. He has a way of holding his papers that I could not place, for a long time; and then I saw that he had it from you."',
    () => '"We were seven at dinner, and we worked out that of the nine of us who used to go down to Baiae together there were four left, with you. So we drank to you among the living. You had very nearly been put with the others. There was some discussion."',
    () => '"I am sending you a book, which everybody has read. You will not like it. He says in it that your whole generation talked too much. I have put a line beside the place where he means you, and another where he means me."',
    () => '"They have a new way of doing the seating at the games, and I am a row further back. I wrote you four sheets about it last night, and this morning I have torn them up. I had thought, all the time that I was writing, that you were the one person who would mind."',
    () => '"You ask me what they say of you. I might tell you that they speak of you every day. It would be a kindness, and you would see through it, so I tell you how it is. They speak of you when there is a hard frost. There had been one, it appears, in your year."',
    () => '"I went to look at your house, as you asked. I walked up and down in front of it like a creditor. The door has been painted, and somebody has put a pot of basil on the step. I had meant to go in. But there was somebody singing in there, at the back, quite badly, and I thought that I had seen what you wanted to know."',
  ],
  foe: [
    () => '"You will be surprised at the hand. I write because I have been ill, and they read to me, and they had got to the place in the old speeches where you call me a thing which I will not repeat. It is very well done. I had not heard it properly at the time. I had been too angry."',
    () => '"I am told that you say I had no case. I had a case. I had eleven witnesses, and I should have had twelve, if you had not dined with him. I mention it since there is nobody left here who remembers it at all. I said your name to a young man yesterday, and he asked me how it was spelled."',
    () => '"I do not ask how you are. I hear it. It is said that you keep a garden. I have one also. I should not have thought it of you. What do you do about slugs?"',
    () => '"I have had your indictment out again, and it gives your age. I had thought that you were older; I suppose that one has to. You might care to know that my eyes have gone. Somebody else has to write this, and I can hear that he is putting in the commas where he likes. I would do it all again. I only find that there are days when I should like to do it with somebody who knew how."',
  ],
  steward: [
    () => '"Your freedman to his patron, greeting. The roof is done. It cost what I had said, and then as much again. The dog looks for you still at the hour of the bath. I have had to tell the new boy who the chair belongs to."',
    () => '"To his patron, greeting. There was a man here to count the spoons. He said that it was on account of a tax. I gave him wine, and he counted the same twelve twice. We are well."',
    () => '"To his patron, greeting. You asked how many come in the morning. I have been putting off the answer. It was nine, and it is four, but the four are the same four. One of them is quite deaf, and I think that he has not been told."',
    () => '"To his patron, greeting. I have the honour to say that the old mule is dead. She lay down on the Kalends in the middle of the street of the harness-makers, and would not be spoken to. They have asked for something for the harness-makers. I thought that you would wish to be told by me, and not by others."',
    () => '"To his patron, greeting. I found your spectator\'s ticket in the lining of the bench, for the games of the year when you went. I have put it with the deeds. I do not know what else one does with it."',
    () => '"To his patron, greeting. A tile fell, and it missed your bust by a hand. Everybody ran in to see, and then they stood about. I had not known that they all of them came to dust it."',
    () => '"To his patron, greeting. I am old, and have trained the boy to write these. This is his writing. He has been told that you like to have the numbers first, and the weather last. It is fine."',
  ],
};
/** What is said when all that they had to say has been said. */
export const LAST_LETTERS: Record<Writer, (t: LetterT) => string> = {
  wife: () => '"I have written you everything there is. I send you the news with this, and you will know the rest: that it is evening, and that I have the lamp."',
  child: () => '"I have only the news today. I wrote it out fair, as you used to make me."',
  friend: () => '"I am too old for letters, and I send you a list. You were always the one who liked a list."',
  foe: () => '"Here is what has happened. I send it so that you should not have it from someone who is sorry for you."',
  steward: () => '"To his patron, greeting. The house stands. The news is as follows."',
};
/** What he does with it. By the writer, one after another. */
export const REPLIES: Record<Writer, string[]> = {
  wife: ['You write to her about your feet. It takes two sheets, and you find that there is a good deal to be said', 'You tell her the whole of a day, from the shutters on. You had thought that it was an empty one', 'You write that she is right, about the thing in the third line. You put it in the third line, so that she should find it', 'You write until the lamp goes. At the bottom you have drawn her the garden, with an arrow for where you sit'],
  child: ['You answer the question which was asked, and then the one which was not. The second takes longer', 'You write that there had been a horse, or that there had not; you say which, and whose fault it was', 'You write three words and your name. You had wanted to do it well. You hear that it is kept in a book'],
  friend: ['You write to him, and, while you have the pen wet, to five others. Two of them will answer', 'You tell him that he has got it wrong about the year, and give him the right one, and four reasons. It is the best morning that you have had since the winter', 'You ask him to say your name again in the House, if there should be anything more about aqueducts', 'You send him a jar of what they have here. He will not know what it is. He will have to write and ask'],
  foe: ['You ask him which word it was. You had used several. He answers with a list, and has put a mark against the one that he thinks was the best', 'You write to him how it is spelled. You put nothing else in it. You had never before written to him without wanting somebody else to read it', 'You send him the answer about the slugs, which is ash. It is a good answer. You had been keeping it to yourself, from the man next door', 'You write four sheets, and they are very good, and you send him the last line of them only'],
  steward: ['You tell him what is to be done about the roof, the dog and the chair, and in what order. He will have done it already', 'You write: "Thank them." You leave it to him to say whom', 'You go through his figures. They are right. You put a mark at the foot, as you used to, and send them back to him, so that he can see that it was looked at'],
};
export const STUDY: string[] = [
  'They say that a wise man is at home wherever he is. You read it out to the harbour, or to where a harbour would be. There is a dog there who listens to most of it',
  'You read Plato on the laws. It is about three old men who go for a walk. You had forgotten that; you had only remembered the laws',
  'You read what a Stoic says about pain, with your bad tooth. You get as far as the second roll, on the one side of your mouth',
  'You read the whole of a man who says that nothing can be known. It was copied by somebody who could not spell, so that he has a point',
  'You read Thucydides, on how it all began. He had been sent away too. He says so, in half a line, in the fifth book, and does not come back to it',
  'You begin the astronomers. At night you go out and look for what they say is there. You find two of them, and a third which is very likely a lantern',
  'You read Epicurus, that one should live and not be noticed. You note it down, and show it to three people',
  'You read Xenophon, on how to keep a house. He has a wife in it who agrees with him about the pots. You send it to yours',
  'You read again what you had read at twenty. There is a line down the margin against the best place in it, and you cannot now see why',
  'You read about the deaths of philosophers. Most of them had said something. It is a trade like another, and they had time to think of it',
];
