// What a man brings up again, in other words (R728). data/talk.ts MATTERS holds the first way of saying each of the eight
// things that can be left standing between two men; here are three more of each, so that no speech is used by two people in
// one life (engine/sermo.ts gives each away once). The same gives and the same worth as the first.
import type { MATTERS } from './talk';

type Matter = (typeof MATTERS)[string];
export const MATTERS_MORE: Record<string, Matter[]> = {
  'vow:word': [
    { open: () => '"I told my brother-in-law that it was as good as done," he says, "because you had said so." He turns his ring round. "He asks me every market day. Is it done?"',
      ans: () => [
        ['"I am on my way to do it now."', 'You do it that afternoon, in three houses, and pay for it with favours of your own. His brother-in-law sends a goose.', 5, 'speak'],
        ['"No. I forgot, and I am ashamed of it."', '"I forget things too," he says. "I had not told anybody that you did." He will have to, now.', -3],
        ['"Tell him that he is too impatient."', '"He is," says he. "He is also right." He puts the ring back as it was.', -6, 'mocked'],
      ] },
    { open: () => 'He has your promise written down. He does not hide the tablet. "I write down everything that I am promised," he says. "It is a short list, with a long line under each. What am I to put on yours?"',
      ans: () => [
        ['"Put: done, before the Nones."', 'You see to it, and it costs you some credit. He shows you the line afterwards. He has written it very small, as if it might fly away.', 5, 'speak'],
        ['"Put: he did not do it."', 'He writes that. He blows on the wax. "You are the first who has dictated it," he says.', -3],
        ['"Put the tablet away. We are friends."', '"That is what the others say," says he, and draws the line himself.', -6, 'mocked'],
      ] },
    { open: () => '"You need not explain," he says at once, before you have sat down. "I only want to know if I should go on waiting for what you promised me, or ask another man. Either will do. It is the not knowing."',
      ans: () => [
        ['"Wait until tomorrow evening."', 'You spend the next day on it, and a good part of your credit. At sunset you send a boy with one word. He gives the boy a silver piece.', 5, 'speak'],
        ['"Ask another man."', '"Thank you," he says, and means it, more or less. He has slept badly since the last time.', -3],
        ['"Go on waiting."', '"For how long?" You do not say. He nods, like a man who has been told by a doctor that it is nothing.', -6, 'mocked'],
      ] },
  ],
  'vow:coin': [
    { open: (f) => `He has begun to have the roof mended. The tiles are off, and there is nobody on it. "They stopped," he says, looking up, and not at you. "They wanted the ${f.money} first." It is the sum that you had promised him.`,
      ans: (f) => [
        [`You count out the ${f.money} there, under the hole.`, 'He calls up to the men before you have finished. "You shall have the first dry evening," he says to you.', 7, 'pay'],
        ['"I cannot find it. I am sorry."', '"It has not rained yet," he says. He moves a chair a little to one side.', -5],
        ['"What a fine view of the sky you have."', '"Yes," he says. "One gets it for nothing."', -7, 'mocked'],
      ] },
    { open: (f) => `"My wife has a question," he says, "and I said that I should not ask it." He looks wretched. "It is about the ${f.money}. She says that you promised it. I said that you had only been kind."`,
      ans: (f) => [
        [`You send your slave home for the ${f.money}, and talk until it comes.`, 'He takes it in to her himself. You can hear that he is being very dignified about it.', 7, 'pay'],
        ['"She is right, and I have not got it."', '"She is generally right," he says. "I shall tell her that you said so. It may help."', -5],
        ['"Tell her that you were right."', 'He goes on smiling for a moment, since he has not understood it. Then he has.', -7, 'mocked'],
      ] },
    { open: (f) => `There is a man in the hall whom he does not introduce. "He is waiting for ${f.money}," he says to you, low. "I told him that I was waiting for it too. So there are two of us. Have you brought what you promised?"`,
      ans: (f) => [
        [`You give the ${f.money} to the man in the hall yourself.`, 'He bites one of the coins, bows to all three of you, the statue included, and is gone. Your host sits down as if his knees had been cut.', 7, 'pay'],
        ['"No. Nor shall I be able to."', 'He goes out to tell him. It takes some time, and one of them raises his voice, and it is not your host.', -5],
        ['"Then you will be company for each other."', '"We are," he says. "We have been talking about you."', -7, 'mocked'],
      ] },
  ],
  'vow:youth': [
    { open: () => 'There are eleven boxes in the passage, corded and labelled, and you have to climb over them. "My uncle\'s papers," he says. "You said that you would help me put them in order. I have not opened any. I thought that we should begin together."',
      ans: () => [
        ['You sit down on the floor and open the first.', 'It is all receipts for hay. So is the second. By the end of the month you know what hay has cost since your grandfather was a boy, and he will hear nothing against you.', 6, 'youth'],
        ['"I spoke too soon. I have not the time."', '"No," he says. "Nobody has. He had not, either." He pushes a box straight with his foot.', -4],
        ['"After the holidays."', '"Which?" he asks. He would really like to know.', -2, 'vow:youth'],
      ] },
    { open: () => '"I told the boy that you would hear him read," he says. "You offered. He has learned a hundred lines. He says them to the dog. I said that you were busy, and he said that he could wait."',
      ans: () => [
        ['"Call him. And the dog."', 'It is a hundred and forty lines by now, and it is not the last time. He stops being afraid of you at about the ninetieth.', 6, 'youth'],
        ['"I am no judge of verses. I should not have offered."', '"I shall say that you have a cold," says he. The boy had been behind the curtain.', -4],
        ['"Soon. Let him learn some more."', '"He will," says his father. "That is what I am afraid of."', -2, 'vow:youth'],
      ] },
    { open: () => '"Do you remember what you offered me?" he asks. "You said: leave it to me, I like that sort of work. I have never met a man who likes that sort of work. I have left it to you. It is the accounts of the burial club."',
      ans: () => [
        ['"Give me the book, and a lamp."', 'There are sixty members, and nine of them have been dead for years and are still paying. It takes you a good many evenings. They elect you to something.', 6, 'youth'],
        ['"I do not like it at all. I was showing off."', 'He laughs, but he takes the book back under his arm. "Everyone does," he says, "at dinner."', -4],
        ['"I have not forgotten it."', '"I did not say that you had forgotten it," says he.', -2, 'vow:youth'],
      ] },
  ],
  'vow:quiet': [
    { open: () => '"Nobody has congratulated me," he says. "Nobody has asked after my health in that particular voice. So you have told no one." He looks quite put out. "I had got ready for it. I had a face prepared."',
      ans: () => [
        ['"You will not need the face."', '"I shall keep it for somebody else," he says, and does something that he hardly ever does, and fills your cup himself.', 4],
        ['"Then tell me something that I may use."', 'He thinks, and tells you a thing about a third man. It is worth having, and it is not kind.', 0, 'know'],
        ['You have been offered a good deal for it, and you take the offer.', 'By the next market day he is congratulated from nine till noon. He does not use the face. He walks home through them, looking for you.', -14, 'sell'],
      ] },
    { open: () => 'He sends the slaves out, and then he sends out the old one who is deaf. "What I told you," he says. "Who has it?" You say that you have. "Only you?" He goes on looking at you as one looks at a dog that has not barked.',
      ans: () => [
        ['"Only I. And I have a bad memory."', 'It is the right answer. He calls them all back, and the deaf one first.', 4],
        ['"Only I. What is it worth to you that it stays so?"', '"Ah," he says. He is easier at once: he knows this road. He gives you the name of a man, and a date.', 0, 'know'],
        ['It is true today. You sell it tomorrow.', 'It goes through four men in two days, and each of them says from whom he had it. That is how it gets back.', -14, 'sell'],
      ] },
    { open: () => '"I had a bad week after I told you that," he says. "I thought of having you poisoned. Not seriously. I got as far as asking the price." He is half laughing. "And you had said nothing to anybody, all that time?"',
      ans: () => [
        ['"To nobody. What was the price?"', 'He tells you. You are a little hurt, and say so, and he laughs until he has to put down his cup.', 4],
        ['"To nobody. But I listen, too. What have you heard?"', '"That is fair, for a man whom I nearly poisoned," he says, and it is a good one.', 0, 'know'],
        ['You say so, and sell it that same week.', 'He does not send poison. He sends you a cup, quite empty, and has the whole street see it delivered.', -14, 'sell'],
      ] },
  ],
  owe: [
    { open: () => 'His steward has shown you to the better couch, and there is a cushion on it which has never been sat on. "It is because of what I owe you," he says. "I do not know what else to do about it. Ask me for something, and we can all go back to the old cushion."',
      ans: () => [
        ['"Say a word for me where it counts."', 'He says a good many, in the right porticoes, for a month. You find the old cushion there when you next come.', 0, 'claim'],
        ['"You owe me nothing. It is a very good cushion."', 'He has it sent to your house in the evening. There is no talking to him.', 4],
        ['"I shall think of something."', '"Do," he says. "Do think." The steward plumps it up again behind you.', 0, 'owe'],
      ] },
    { open: () => '"I keep a list," he says, "of men who have done me a service, and what I did for them. There is one name with nothing after it. It is quite spoiling the page. What may I write there?"',
      ans: () => [
        ['"Write that you spoke for me to your friends."', 'He does it first, and writes it afterwards. He is that kind of man.', 0, 'claim'],
        ['"Write that he would not take anything."', '"Nobody will believe it," he says. But he writes it, and reads it over with great pleasure.', 4],
        ['"Leave it open."', 'He does. He turns the tablet over, though, so as not to see it.', 0, 'owe'],
      ] },
    { open: () => '"My father died in debt to nobody," he says, "and he told us so every day. Now I owe you a good turn, and I dream about him." He leans forward. "Ask me for it. I should take it as a kindness."',
      ans: () => [
        ['"Then stand by me this month, with everyone whom you know."', 'He comes with eleven of them, all clean. He sleeps well after that, he tells you.', 0, 'claim'],
        ['"Tell your father that I have been paid."', '"What with?" he asks. "With that," you say. He has to go and look at the garden for a moment.', 4],
        ['"Dream a little longer."', 'He laughs, but not very much. He had hoped that you were a nicer man, or a greedier one.', 0, 'owe'],
      ] },
  ],
  blunt: [
    { open: () => '"What you said to me the last time," he says. "I repeated it to my brother, to show him how rude you were. He said that he had been trying to tell me that since we were boys. He is not coming to dinner any more. Is there more of it?"',
      ans: () => [
        ['"No. You have had all of it."', '"Then I can begin to be angry with him, instead," he says, and is much more cheerful.', 4],
        ['"I am sorry about your brother."', '"I am not," he says. "He eats a great deal."', 3],
        ['"A little."', 'He sits down for it. He does not get up again for some time after you have finished.', -1, 'blunt'],
      ] },
    { open: () => '"I have done it," he says, as soon as he sees you. "The thing that you were so plain about. I have stopped. It is nine days." It is clear that nobody else has noticed. "I wished somebody to know."',
      ans: () => [
        ['"I can see it from here."', 'He looks down at himself, to see where. He is happier than you have ever known him.', 4],
        ['"I had no right to say it as I did."', '"No," says he. "But the others had a right, and never did."', 3],
        ['"Good. Now there is the other thing."', '"What other thing?" he says, in quite a small voice.', -1, 'blunt'],
      ] },
    { open: () => 'He does not give you his hand at once. "They tell me that I should not receive you," he says, "after the way you spoke to me. I said that I have forty people who tell me I am right, and it is tiring." Then he does. "Well? What have I done wrong today?"',
      ans: () => [
        ['"Nothing, today. I only came to see you."', '"Oh," he says. He seems almost sorry, and then he is very glad.', 4],
        ['"I could have found a softer word for it."', '"There were forty of them in the hall, with softer words," he says.', 3],
        ['You tell him.', 'It takes him rather longer to give you his hand when you go.', -1, 'blunt'],
      ] },
  ],
  refused: [
    { open: () => '"I asked nine people for that favour," he says. "Eight of them have been avoiding me since, because they said yes. You are the one who said no, and here you sit." He shakes his head. "I do not know what I am to make of it."',
      ans: () => [
        ['"Is there anything that I can do for you now?"', '"You could stay a little," he says. "It is quiet, with the eight of them gone."', 3],
        ['"Make of it that I say no when I mean no."', '"That had occurred to me," he says.', 1],
        ['"Make of it that you asked for too much."', 'He had been in a fair way to forgive you. One can see it stop.', -2],
      ] },
    { open: () => 'He has the thing done. He shows it to you, every part of it, and tells you what each cost, and who helped. It takes half the morning. He does not once say that you had refused. He leaves a space for it, after each name.',
      ans: () => [
        ['"I ought to have been one of those names."', '"There is room at the end," he says. It is quite a small job, and you do it there and then.', 3],
        ['"It was done better without me."', '"It was," he says. He had not expected you to say it first.', 1],
        ['"You overpaid for the marble."', 'He had. He had been hoping that nobody could tell.', -2],
      ] },
    { open: () => '"I have been trying to say no," he tells you. "As you did to me. I tried it on the butcher, and then on my sister. How do you do it? You just said it, and went on eating."',
      ans: () => [
        ['"Badly. I have thought about it since."', '"Have you?" he says. That seems to please him more than the favour would have.', 3],
        ['"You say it, and you do not say why."', 'He tries it over under his breath. He says it to you when you ask for more wine, and laughs, and pours it.', 1],
        ['"It depends on who asks."', '"I see," he says, after a moment. He does not want any more lessons.', -2],
      ] },
  ],
  mocked: [
    { open: () => '"They still say it to me, you know," he says. "That joke of yours. The bath-man does, and he was not even there. It is a good joke. I laughed myself. I should like you to know that I went home afterwards, and did not come out for two days."',
      ans: () => [
        ['"I will tell the bath-man myself that it was a poor joke."', 'You do, in front of eleven wet people, and it is not a pleasant quarter of an hour. When you next see him he has been out every day that week.', 7, 'sorry'],
        ['"Then tell one about me. I will stand still for it."', 'He has had one ready for months. It is cruel, and quite true, and you both feel better for it, he more than you.', 3],
        ['"People like a joke."', '"They do," he says. He says it to the wall.', -5, 'mocked'],
      ] },
    { open: () => 'He is very polite. He has had the wine warmed. He asks after everyone in your house by name. "I have learned them all," he says, "so that you should have nothing to laugh at this time." Then he is sorry that he said it.',
      ans: () => [
        ['"It is I who ought to be laughed at. I beg your pardon."', 'You say it before the boy with the wine, so that it will be all over the kitchen. He gets one of the names wrong after that, and does not mind.', 7, 'sorry'],
        ['"What do they say of me in your kitchen?"', 'He tells you. They have a voice for you, and a walk. He does the walk.', 3],
        ['"You have left out the dog."', 'He had not known that there was a dog. He looks as he did the last time.', -5, 'mocked'],
      ] },
    { open: () => '"My son does you," he says. "He does the way you put your head on one side, and what you said to me, and then he does my face. He is very good." There is a pause. "He is seven. I should have liked him to be good at something else."',
      ans: () => [
        ['"Call him. I will tell him that I was wrong, and that you were right."', 'You tell the boy, on one knee, with his father standing by. He listens with his head on one side. He does not do it again.', 7, 'sorry'],
        ['"Let him do me. I should like to see it."', 'It is so like that neither of you can keep his face, and in the end the father has to hold on to a pillar.', 3],
        ['"He will go far."', '"Yes," he says. "I had hoped, not in that direction."', -5, 'mocked'],
      ] },
  ],
};
