// The matter that each rival and each friend has with you (engine/res.ts; the great men's are data/resPatroni.ts). A
// rival's is something that stands between two houses besides the votes; a friend's is what he is like. They come to you
// with it: in the Forum, at the baths, on your doorstep. A rival does not become a friend by it, and a friend is not
// always right.
import type { Res } from './resPatroni';

export const RES_AEMULI: Res[] = [
  { id: 'ladder', stages: [
    { open: (w) => `${w.he} stops you on the steps of the temple of Castor, with six people behind him. "There is a matter that I have not raised," he says. "I thought that you would raise it. Your father borrowed a ladder from mine." You wait. "It was a good ladder," he says. "He was asked for it twice."`,
    ans: () => [
      ['"I never heard of it."', '"No," he says. "He would not have told you." He goes down the steps, and all six of them look back at you.', -1],
      ['"What was it for?"', '"I do not know," he says. It is plain that he has always wondered. "He said that it was for one afternoon."', 3],
      ['"He told me that yours was a thief, and that it had been our ladder."', 'You have made it up on the spot. He goes white. It takes four of the six to get him down to the street.', -4],
    ] },
    { open: () => 'You have moved a chest at the farm, or somebody has, and behind it there is a ladder. It is a very old one, of ash, with eleven rungs, and on the side of it there is a mark burned in the wood, which is not your family\'s mark. The bailiff says that it was always there. They use it for the pears. That evening you find that he has already heard about it. He has sent a slave, with a tablet. The tablet says: WELL?',
    ans: () => [
      ['Send it back to him, with a new rung.', 'He has it carried through the Forum at the busiest hour. But you hear from his cook that it is in his bedroom, against the wall, and that he had it in both his hands for some time.', 7],
      ['Send back the tablet, with: WHAT LADDER?', 'He reads it to his friends. He keeps it. He is one of those men whom it does good to have been right.', -4],
      ['Send him a basket of the pears.', 'There is no answer for eight days. Then the basket comes back, empty and washed, and there is a line on a scrap of bark: THEY ARE FROM MY FATHER\'S TREE, TOO. ASK YOUR BAILIFF WHERE THE GRAFT CAME FROM.', 5],
    ] },
    { open: (w) => `He is at the door himself, at night, and with nobody behind him. "I have found something out," he says, and will not sit. "I asked my mother's old nurse. It was not for the pears. ${w.d(1) === 0 ? 'You sent it back, so I will tell you. ' : ''}Your father's brother wanted to see my aunt. There was a wall. My father lent the ladder, and your father held it. The two of them, in the dark. They would have been eighteen. And in the end she married a man from Capua, and they were ashamed, I suppose, and nobody had anything left to say to anybody but: where is that ladder?" He looks at the wall of your court as if he were judging the height. "I have hated you for it since I was seven," he says.`,
    ans: () => [
      ['"So have I. Is she alive?"', 'She is. You go and see her, the two of you, on the same day and by different roads. She is seventy, and deaf, and she looks from the one to the other. "You are too late," she says. "And he held it crooked." You vote against each other again within the month.', 9],
      ['"It changes nothing about the election."', '"Of course it does not," he says. "I should be sorry to think so." He seems relieved. He gives you his hand before he remembers, and then he looks at his hand.', 4],
      ['"Then you still owe us for the pears."', 'He opens his mouth to shout. What comes out is a kind of bark, and he puts his sleeve over it, and goes off down the street with his shoulders shaking. You could not swear that it was rage.', 6],
    ] }],
    aside: ['"My father was a trusting man," he adds.'] },

  { id: 'echo', stages: [
    { open: (w) => `You are to speak tenth. ${w.he} speaks ninth. He gets up, arranges his toga, and says what you were going to say. It is not only the sense of it. It is the bit about the two oxen. You had thought of the two oxen in your bath, and had told nobody but the man who scrapes your back. When he sits down he looks across at you, very friendly.`,
    ans: () => [
      ['Get up, and say it all again, word for word.', 'They think at first that you have gone mad, and then they begin to look at him. By the oxen the whole bench is laughing. He laughs as well, a little behind the others.', -2, 'dig'],
      ['Get up, and say the opposite.', 'It turns out that there is a good deal to be said for the opposite. It is the best speech that you have made this year, and you find when you sit down that you believe it.', 1],
      ['Change your back-scraper.', 'You do it that night. The man goes straight to his house and is taken on there. You think of a number of things to say aloud in the bath before he leaves.', -1],
    ] },
    { open: () => 'He has you to his table, among thirty others, and in the second course he tells a story. It is about a man who goes to buy a donkey. It happened to you. It happened to you last month, at Aricia, and you had not thought that there was anything funny in it. "And who do you think it was?" he says at the end, and lets them wait, and does not look at you at all. "Myself," he says.',
    ans: () => [
      ['"What became of the donkey?"', 'He does not know. You see him look for it. "It died," he says. "It is in my stable," you say, "and it is very well." It goes on being told for years, and in every version it is your donkey.', 1, 'dig'],
      ['Laugh with the rest.', 'He looks at you then. He was ready for anything else. After dinner he comes over, and asks you, in quite another voice, how one does know if a donkey is sound.', 5],
      ['Say, to the man beside you, whose story it was.', 'The man beside you says that he had heard it from you already, and thought that he told it better.', -3],
    ] },
    { open: () => 'It is raining, and there is only the one arch, and he is under it already. For some time neither of you says anything. "You will have noticed," he says to the rain. "I am not a stupid man. I can see at once if a thing is good. It is only that it does not come to me. I sit there with the tablet, and it does not come. And there you are across the floor, half asleep, and it falls out of you, and you do not so much as bend down for it." The water runs down inside his collar, and he lets it. "I have been told that I do it very well," he says. "When I do it."',
    ans: () => [
      ['"You do. I could never have got that laugh with the oxen."', '"It is the pause," he says at once. "You do not leave a pause." He shows you how. You stand under an arch in the rain, saying "oxen" to each other. You use it all your life; and he votes against you in the morning.', 9],
      ['"Pay me, and I will bend down for it."', 'He thinks that you mean it, and then he sees that you do not, and then he wonders. A purse comes the next day. You send it back, with one good sentence in it, about bridges. He has never used it. He is waiting for the right occasion.', 5],
      ['"It must be very tiring."', '"It is," he says. The rain does not stop, but he walks out into it.', -1],
    ] }],
    aside: ['"As I always say," he says; and it is what you always say.'] },

  { id: 'steps', stages: [
    { open: (w) => `Somebody has told you that ${w.he} counts. You did not believe it. This morning you have watched him, and it is so. He sits in his hall at the first hour, and his slave has a bag of beans; and as each man comes in to bid him good morning, a bean goes into a pot. When it is over the slave comes round by the back streets to your own door, and looks at who is coming out, with another pot.`,
    ans: () => [
      ['Ask the slave in, and give him something to sit on.', 'He is very grateful; it is his knees. He tells you both the figures. Yours is the smaller by nine. You find that you had not wanted to know, and that you will want to know tomorrow.', 1, 'know'],
      ['Send forty men round by the back, and in at the front again.', 'It takes three pots. His own hall is as quiet as a tomb for two days, and it is given out that he has a cold.', -3],
      ['Send him a sack of beans.', 'He never says a word about it. But the slave does not come any more. You hear that he does it now by the noise.', -2],
    ] },
    { open: () => 'There has been a fever in the street of the harness-makers. You go down there, since a man of yours has lost a son, and when you come out of the door he is going in at the next one, by himself, with a jar of soup. He goes the colour of brick. "One of mine," he says. "I know him by his cough." He tries to put the jar behind him, and it spills. "This is not counted," he says.',
    ans: () => [
      ['"Nor is this."', 'You do both sides of the street together, one door each. Neither of you says a word to the other. At the end of it he looks at you as if he were about to speak, and then he goes round by the back way, and you by the front.', 7],
      ['"What is in it?"', '"Leeks," he says stiffly. "My mother\'s." He looks into the jar. "There is not enough," he says. You have some sent from your own kitchen, and it is understood between you that this never happened.', 6],
      ['"I shall see that people hear of it."', '"You would, too," he says. He is really angry. "You would say a good thing of a man, only to have him know that you had it to say."', -4],
    ] },
    { open: () => 'He has you sent for, and you nearly do not go. He is in bed. There is nobody in the hall, and the pot is on the table by him, and it has one bean in it. "That is the doctor," he says. "They go to my nephew now. They can smell it." He has shrunk. He looks at you with his old dislike, and it seems to do him good. "You were always nine behind me," he says. "Do you know who the nine were? They were mine twice. They went round the house and came in again. I found it out in the third year. I never told anyone. I had them counted."',
    ans: () => [
      ['Take a bean out of the bag, and put it in the pot.', '"Two," he says. He shuts his eyes. You go again the next day, and the day after, and each time you put one in; and on the fifth day he is sitting up, and there is a crowd in the hall, and you have to wait your turn. When you look into the pot there are six. You had put in five. He sees you count, and says nothing.', 9, 'calm'],
      ['"I went round twice myself, now and then. To make up yours."', 'He looks at you with real horror. "You did not," he says. He lies there and goes over all the mornings of his life, and by the time that you leave he is almost certain of it, and he is laughing so much that they have to hold him.', 8],
      ['"Then I won."', '"By one doctor," he says. "I dare say that he comes to you as well."', 3],
    ] }],
    aside: ['His lips are moving. He is counting the people behind you.'] },

  { id: 'dog', stages: [
    { open: (w) => `${w.he} has a dog, a white one, from Molossia, and it is said to have killed a wolf. He goes nowhere without it. In the Forum he stops to tell you, before a good many people, what he thinks of your last speech; and the dog comes out from behind him, puts both its feet on your chest, and licks your face from the chin to the hair. "Down," he says. It does not go down. "It has never done that," he says, in a dreadful voice.`,
    ans: () => [
      ['"At least there is one in your house who can judge a speech."', 'It is all over the city by the evening. The dog is not seen out for a month.', -4, 'dig'],
      ['Scratch it behind the ears, and ask him to go on.', 'He goes on. But it is not easy to call a man an enemy of the state while your dog has its eyes shut and is groaning.', 3],
      ['Push it off.', 'It sits down and looks up at you. You go home, and all that evening you feel that you have behaved badly to somebody.', 0],
    ] },
    { open: () => 'It is past midnight, and something is scratching at your street door. The porter will not open. You open it yourself. The white dog walks in with a length of rope round its neck, goes through the hall as if it had lived there all its life, and lies down across the threshold of the room where you sleep. It has a cut over the eye. Two streets away you can hear him. He is walking up and down in the dark, calling, and trying not to be heard.',
    ans: () => [
      ['Take the dog out to him.', 'You meet under the lamp at the crossroads. He is in his shirt, with one shoe. He takes the rope. "I threw a cup," he says. "Not at him." He has forgotten who you are. He is only telling somebody.', 7],
      ['Send word that it is here, and let it sleep.', 'It snores. In the morning he sends the porter, and a cutlet, which is for the dog. You look at the cutlet for some time, to see whether there is any insult in it.', 4],
      ['Keep it for a day, and let him look.', 'It eats a chicken and a sandal. You had thought that you would enjoy it more. When it goes home it looks back at the corner, and he sees it look.', -4],
    ] },
    { open: () => 'He comes with the dog. It walks badly now, and its muzzle has gone grey. "I am to go abroad," he says. "The doctors say a dry place. It is six weeks by sea, and he is fourteen." He is looking at the ceiling, at the floor, at everything in the room but you. "I have a brother," he says, "and I have some friends. I have thought about all of them, one after another. I know what they would do. They would be kind to him while I was in the harbour." The dog has already lain down across the threshold.',
    ans: () => [
      ['"What does he eat?"', 'He has written it down. It is two columns. He goes through it with you, and through it again, and at the door he bends down and says something into its ear; and then he straightens up and tells you that your bill on the grain dole is a disgrace. It lives for a year and a half. You write to him every month, and it is only about the dog.', 10],
      ['"Leave him. And if you do not come back?"', '"Then he will be yours," he says, "and I shall be sorry for it, as I do not like you." He puts out his hand and you take it. It is the only time.', 8],
      ['"I am the last man you should ask."', '"I know it," he says. "That is why I have asked you last." He waits. Then he goes, and the dog gets up, one leg after another, and goes after him, and looks back at the corner.', -5],
    ] }],
    aside: ['There are white hairs on your cloak, and he is looking at them.'] },

  { id: 'boy_admires', stages: [
    { open: (w) => `There is a boy of about eleven at your door, very clean, with a slave behind him who looks wretched. He asks if you would mind saying the end of your last speech. He has it all but the end; he could not hear, there was a man with a cough. You ask him whose son he is, and he says that he is the nephew of ${w.he}, and lives in his house. "He does not know that I have come," the boy says. "He says that you are a wind-bag. I think that it is the best thing I have ever heard."`,
    ans: () => [
      ['Give the boy the end of your last speech.', 'He says it back to you with his eyes shut, and gets it right, with your hands and all. You had not known that you did that with your hands. He thanks you, and shakes hands like a consul.', 4],
      ['"Your uncle is a better speaker than I am. Watch his feet."', 'The boy goes away frowning. You learn afterwards that he told his uncle, at dinner, what you had said; that his uncle put down his knife; and that nobody said any more until the fruit.', 7],
      ['Send him home, and a note after him.', 'You see him go down the street with his head up. He is whipped for it, they say. He looks at you the next time as one looks at a statue that has turned out to be plaster.', -3],
    ] },
    { open: () => 'The boy is sixteen, and is to speak in public for the first time, a small thing, over a neighbour\'s will. You are passing. You stop at the back. He is very bad for a while. Then he looks up, sees you, and does the thing with his hands; and it goes well, and people begin to come across from the shops. On the other side of the crowd his uncle is standing. He is not looking at the boy. He is looking at the boy\'s hands, and then he looks at yours.',
    ans: () => [
      ['Fold your arms, and look at nobody.', 'He sees that, too. As the crowd breaks up he passes you quite close. "He has my voice," he says, not to you particularly. You say that you had noticed it.', 6],
      ['Clap.', 'It is a mistake. The boy goes scarlet with joy, in front of everyone, and his uncle takes him by the elbow, and they are a long time getting home.', -4],
      ['Go before the end.', 'You hear the clapping from two streets off. You had wanted to see it. The boy sends you a copy, with a note to say that he looked for you.', 3],
    ] },
    { open: () => '"He wants to go to the wars," his uncle says to you. He has come up beside you in the portico as if by chance, and he talks out of the side of his mouth. "He is eighteen, and he is a fool. I have forbidden it. I have shouted. He listens to it all with his head on one side, and I can see him learning how I do it." He watches the pigeons. "I have nobody else," he says. "I would not ask you for a cup of water. But he would listen to you. If you told him to stay he would stay." It has cost him so much to say it that he has to hold on to the pillar.',
    ans: () => [
      ['Tell the boy to stay.', 'He stays. He does what you tell him, and he is never quite so bright again when he looks at you. He marries, and gets fat, and speaks well. His uncle sends you a boar every winter, without a name on it.', 8],
      ['Tell the boy to do what he likes, and to write to his uncle every week.', 'He goes, and he writes. His uncle reads you the letters, in the portico, out of the side of his mouth. He comes back brown, with a finger missing. You are standing at the gate, and so is the uncle, thirty feet away; and the boy looks from the one to the other, and does not know which way to run.', 9],
      ['"Forbid him your own house, not mine. I am not his uncle."', '"No," he says. "I had only noticed that he had two." He goes away along the wall. The boy went that spring. You did hear what became of him, and you would rather not have done.', -6],
    ] }],
    aside: ['"My nephew sends you his greetings," he says, as another man might bring up a bone.'] },

  { id: 'cough', stages: [
    { open: (w) => `You are listening to ${w.he} take your last year to pieces, and he does it very well. Then he coughs, and puts his cloth to his mouth, and goes on. He puts the cloth away in his sleeve. It is quick, and he has turned his back to the benches, and there is only one place in the whole building from which it could have been seen. You are in it. The cloth was red. He knows where you were sitting.`,
    ans: () => [
      ['Move that the House adjourn, on account of the heat.', 'It is a cold day. They stare at you. But they are always glad to go to dinner. He goes past you with his eyes on the floor, and does not cough until he has reached the street.', 7],
      ['Answer his speech, and be hard on it.', 'He sits up straighter and straighter. When you have done he gets up again, and he is better than he was the first time. It is the best afternoon that either of you has had for a year.', 5],
      ['Mention to a friend, that night, what you saw.', 'By the Kalends there are two men asking for his place among the augurs. He looks across the floor at you, only once.', -9, 'know'],
    ] },
    { open: () => 'He has gone thin, and puts it about that he is taking exercise. This morning he falls in beside you on the way up to the Capitol, on the steep part, and he talks without stopping, about water-rents. After forty steps you understand it. He cannot breathe. He is talking so that you shall do the listening, and will not notice where he stops. "And so," he says, and stops, "it comes to eleven," and stops, "thousand."',
    ans: () => [
      ['Stop, and find a stone in your shoe.', 'It takes you a long time to find it. You have to sit down on the wall, and he sits down as well. "They do get in," he says. By the top of the hill you have had four stones, and he has thanked you for none of them.', 9],
      ['Ask him questions, so that you do the talking.', 'You talk about water-rents all the way to the top. You had not known that you had views. He nods. At the temple steps he says, quite clearly, "You are wrong about the lead."', 7],
      ['Walk faster.', 'He keeps up. He keeps up with you all the way, and at the top he is grey, and smiling, and you do not feel that you have won anything.', -5],
    ] },
    { open: () => 'You have a letter from him. He writes that the doctors had given him until the vintage; that it is now the new wine, and he is still here, and has had to pay them. He writes: "You knew first, and I waited for you to use it. I made my will upon it. I had the speech written which I should have made when you did. I shall never need it now. It is very good, and I am sending it to you, as there is nobody else who will see how good it is." It is with the letter. It is eleven columns, and it is all about what sort of man you are. It is wrong in every line, and it is wonderful.',
    ans: () => [
      ['Write the answer to it, as well as you can, and send it.', 'You sit up two nights. He has it read to him twice, they tell you, and he makes the boy stop at one place and go back. He sends you one word. It is the name for a certain fault in the use of clauses. He is quite right.', 9],
      ['Go to him.', 'He looks at you over the blanket. "I hope that you have not come to be nice," he says. You tell him that the third column drags. The two of you are at it until they bring the lamps, and he takes out a whole paragraph.', 9, 'calm'],
      ['Keep it, and say nothing.', 'You read it once a year or so. After a time you begin to see where he may have had a point.', 4],
    ] }],
    aside: ['He clears his throat, and looks to see who has heard.'] },

  { id: 'name', need: 'peer', stages: [
    { open: (w) => `Your new dining room has a floor with a hunt on it. ${w.he} dines with a friend of yours, hears about it, and sends for the same man. In a month he has a floor with a hunt on it, and one more boar. You build a wall for the peaches. He builds a wall. This morning your cook tells you that his cook has been asked to find out what you will have on the Ides.`,
    ans: () => [
      ['Give out that you have taken to sleeping on boards.', 'He does it for eleven nights. He comes into the Senate walking like a crab, and looks at you, and you ask him kindly how he has slept.', -2],
      ['"Tell him turnips."', 'He serves turnips to a consular and two ambassadors. It is thought to be a gesture. It is thought, in fact, to be rather fine. Within the month everyone has turnips.', 1],
      ['Ask him to dinner on the Ides, and let him see.', 'He comes. He looks at everything as a man looks at a map. He eats very little. When he goes he says that it was nice, and that he had always supposed there was more to it.', 5],
    ] },
    { open: () => 'His wife has had a boy. It is the talk of the baths, since they had given up hoping, and she is not young. On the ninth day they name him; and in the evening a man of yours comes in with his mouth open. He has not called the boy after himself, nor after his father, nor after any of the old men in his cupboard. It is a name that no one in his house has ever had. It is yours.',
    ans: () => [
      ['Send the child a present, as one does to a namesake.', 'It is a small gold charm. He sends it back, and an hour afterwards he sends to ask for it again. "The fact is that he had hold of it," says the slave.', 7],
      ['Ask him, in the Forum, what he means by it.', '"It is a common name," he says. He is sweating. "One hears it everywhere." He walks a few steps, and comes back. "I wanted him to have a start," he says.', 5],
      ['Laugh about it at the baths.', 'Everyone laughs. Somebody tells him, of course. He goes on calling the boy by it; but he does it now with his chin out.', -6],
    ] },
    { open: () => 'He has asked you to come by yourself. He has your floor, and your wall, and there are peaches on it, better than yours. He shows you round it all like a man who is giving himself up. "I will tell you when it began," he says. "We were nine, or ten. There was a race, at the Lupercal, only boys. I won it. And I looked round to see my father, and he was looking at you. You had fallen over, and got up, and you were laughing. He was laughing too. He never looked at me like that. I have been trying to find out since then what it was that you had." He picks a peach, and turns it over. "I have got everything now," he says. "I have checked."',
    ans: () => [
      ['"I do not remember it. I only remember that I lost."', '"You did," he says. "By twenty paces." He says it twice. It seems that he had never before thought of it from that side; and he gives you the peach.', 9],
      ['"It is no use looking at me. I was watching you, to see how you ran."', 'He sits down on the wall. His boy comes round the corner, the one with your name, falls over a bucket, gets up, and laughs. Neither of you says anything at all.', 10, 'calm'],
      ['"Then stop."', '"I shall," he says; and he means it. In the spring you put up a new porch, and he holds out until June.', 4],
    ] }],
    aside: ['He is wearing his toga as you wear yours, over the wrong shoulder, which you do only on account of an old hurt.'] },
];

export const RES_AMICI: Res[] = [
  { id: 'asses', to: 270, stages: [
    { open: (w) => `${w.he} puts his feet up on your couch. "You owe me four asses," he says. He has said it for as long as you have known him. It was for a bet, about a snail. "I do not press you," he says. "I only mention it, for my heirs." Today he has a hole in his shoe, and has turned that foot to the wall.`,
    ans: () => [
      ['Pay him the four asses.', 'He looks at the coins on the table as if you had put a dead mouse there. "What is that?" he says. He pushes them back with one finger. "Do not be stupid. What should we talk about?"', 5],
      ['"It was three, and the snail was yours."', '"Four! And you had greased it!" It takes up the whole evening. He goes home content, and as he goes down the steps you see the hole in the other shoe.', 6],
      ['"Are you short of money?"', '"I?" he says. He laughs, and puts down his feet, and talks fast about something else. He does not come again for three weeks. Friends can be too quick.', -1],
    ] },
    { open: () => 'You do not hear it from him. You hear it at the barber\'s. He has gone surety for a cousin, and the cousin has gone to Massilia, and his house is to be sold on the Kalends, with the beds. He dined with you last night. He told the one about the priest and the goose. When he went he stopped at the door, as always, and said that there was still the matter of the four asses.',
    ans: () => [
      ['Buy the house, through another man, and let it to him for four asses a year.', 'It costs you nothing that you will miss for long. He finds out in a week. He comes round and stands in your hall and cannot say it. Then he says, "Payable in advance?"', 10, 'owe'],
      ['Go round to him, and say that you know.', 'He is sitting on a box. "I was going to tell you," he says. "I had got as far as the goose." You help him carry the beds. He takes two rooms over a fuller\'s, and has you to dinner in them, and it smells, and he tells everyone that it is the sea.', 8],
      ['Wait until he speaks of it himself.', 'He does not. They sell it on the Kalends. He tells you a month later, with a great many jokes in it, and you laugh at each of them, and it is the worst dinner of the year.', -4],
    ] },
    { open: () => 'He has been ill, and for nine days they would not let you in. Today his steward stands back from the door. He is sitting up, with a rug round him, and he has no more flesh on him than a rake. He has a very small purse in his hand, and he holds it out to you. "I had them get this ready," he says, "when it was at the worst. You were to have it before the will was read. Now I feel a fool with it." There are four asses in it. They are old ones, worn quite flat, and somebody has kept them polished; and there is a snail-shell.',
    ans: () => [
      ['"You have got it the wrong way round. It was I who owed you."', '"I know that," he says. "But I lay here, and I thought: suppose that you had been right. And I did grease it, a little. Everybody did." He has carried it for all those years. He takes a sip of broth, like a man who has come up out of the water.', 9, 'calm'],
      ['Give him back three, and keep one.', '"What is that for?" he says. "That is what I am still owed," you say. He works it out on his fingers, twice, and it is clear to him that it will need many more years to settle.', 9],
      ['Put the shell on the table between you, and wait.', 'You both sit and look at it. It takes about as long as it did the first time. "Mine moved," he says.', 9],
    ] }],
    aside: ['"Four asses," he says at the door.'] },

  { id: 'farm', stages: [
    { open: (w) => `"I am giving it all up," says ${w.he}. "The city. I have seen a farm." He draws it for you in the wine on the table: the house, the spring, two oaks. "You get up. You look at the hill. You have an egg. Nobody comes to the door and wants to be recommended to anybody." He looks at his drawing. It has begun to run into the bread. "In the autumn," he says.`,
    ans: () => [
      ['"I give you a month there."', '"You do not know me," he says. "I am a very simple man." He sends the fish back to the kitchen twice.', 3],
      ['"Is there a room for me?"', 'He draws it at once, on the south side, with a window. He asks which way you like to have your bed. Whatever comes of it, you know that it is there.', 7],
      ['"What does it cost?"', 'He tells you. He has not got it. You both go on looking at the oaks.', 2],
    ] },
    { open: (w) => `"The man would not come down," he says. It is the third farm. The first had no water, and the second had a brother-in-law. "But this one! I walked over it. I picked up some earth." He has it with him, in a cloth. He makes you smell it. ${w.d(0) === 1 ? '"Your room is on the east side now," he says. "I am sorry. It is the lie of the land."' : '"In the spring," he says.'} There is a man waiting for him in the hall, about a lawsuit, and another behind him.`,
    ans: () => [
      ['"Go now. Today. I will talk to the men in the hall."', 'He gets up. He gets as far as the door. "I had better just see what he wants," he says. It is dark when he comes back, and he has taken on the case, and the other man\'s as well.', 5],
      ['"You do not want a farm. You want to have one coming."', 'He is angry for as long as it takes to fold up the cloth. "Well, what is wrong with that?" he says. "It is more than most people have."', 5],
      ['Put the earth in a pot, and give him a bean to plant in it.', 'He keeps it on the sill, in the office. It comes up. He brings people in to look at it, in the middle of business. "That is from my land," he says to them.', 8],
    ] },
    { open: (w) => `He has bought it. ${(w.age ?? 60) >= 50 ? 'He is nearly bald, and has a bad hip, and he has bought it, and you go' : 'He is not much past the middle of his life, and he has bought it, and you go'} out to see him. It is just as he drew it. There are two oaks. He is standing in front of the door with his hands hanging down. "I get up," he says. "I look at the hill. I have an egg. It is then about the first hour." He takes you all over it, and it does not take long. In your room, on the south side, the bed is the wrong way round, and he sees it, and starts to pull it straight by himself. "They tell me," he says with his back to you, "that somebody has brought an action about the aqueduct."`,
    ans: () => [
      ['"They have. Shall I tell you about it?"', 'You talk until the owls come out. He walks up and down on his own land, waving a stick, and cross-examines an oak. In the winter he comes back to Rome. He goes out to the farm for ten days every year, and is happy for all ten of them.', 9, 'calm'],
      ['"Give it a year."', 'He does. There is a letter each month, and they get shorter, and the last is about a cow. You cannot tell from it whether he has gone mad or become wise. When you go out there he is brown, and quite silent, and has an egg ready for you.', 8],
      ['Help him with the bed, and say nothing.', 'You get it round. You sit on it, the two of you. "It is a very good hill," you say. "Yes," he says. "It is an excellent hill."', 8],
    ] }],
    aside: ['"In the autumn," he says, "you will not find me here."'] },

  { id: 'verses', stages: [
    { open: (w) => `"I have written something," says ${w.he}, and bolts the door. It is the voyage of the Argo. It is in the metre of Homer, more or less. He reads with one hand in the air, and at the end of each line he looks at you, quickly, to see where it has hit you. Jason has been on the beach for two hundred lines. You have to say something; he has stopped, and has lowered the hand.`,
    ans: () => [
      ['"What is the dog called?"', 'There is a dog, in line ninety, for half a line. It is the only thing in it that is alive. "I do not know," he says, astonished. "I put it in because I could not think what else there would be on a beach." He looks for it, and reads the line over to himself.', 7],
      ['"It is very long."', '"It is an epic," he says. He is hurt. He unbolts the door.', -4],
      ['"Go on."', 'He goes on. They get into the ship. It is well after midnight when they lose sight of land, and he falls on your neck.', 5],
    ] },
    { open: (w) => `He has hired a hall. There is room for sixty, and there are nine people, and two of them are his slaves. He has seen it from behind the curtain, and he has come out to you by the side door as white as cheese. ${w.d(0) === 0 ? '"I have cut the ship," he says. "It is mostly the dog, now. But nobody has come."' : '"I have got them as far as Lemnos," he says. "But nobody has come."'} In the front row a deaf senator is already asleep.`,
    ans: () => [
      ['Go out into the street, and bring in whoever is there.', 'You get two porters, a woman with ducks, some boys, and a wedding. It is raining, which helps. They do not know that one does not talk. "Look out!" shouts the woman with the ducks, when the snake comes up behind him. He has never been so happy in his life.', 9],
      ['"Then read it to nine."', 'He reads it to nine. He stops looking at them after a while, and just reads, and in the middle there are about ten lines that make the hair stand up on your arms. He does not know which ones they were. You tell him.', 8],
      ['"Send them home. Say that you are ill."', 'He does as you say. He puts away the benches himself, one by one. "You are quite right," he says. He does not bolt your door again for a long time.', -3],
    ] },
    { open: () => 'You are in a cookshop by the river, out of the rain, a place where neither of you is known. At the next table there is a carter with a boy on his knee, and the boy is grizzling, and to keep him quiet the carter is saying him some verses. They are about a dog on a beach that waits for a ship. He has them a little wrong. Your friend has stopped with the spoon half way. The boy says, "Does it come back?" "Next time," says the carter. "Go to sleep." You look at your friend. He has put down the spoon with very great care, as if it might wake somebody.',
    ans: () => [
      ['"Ask him who wrote it."', 'He does. "Nobody wrote it," says the carter. "It is just a thing one says." You walk home in the rain. He does not put up his hood. "Nobody wrote it," he says, at every corner, like a man who has been made a god.', 10, 'calm'],
      ['Say nothing. Pay for the carter\'s soup.', 'He sees you do it. He never speaks of it to anybody, and nor do you. But he gives up the Argo that week, and writes short things, for children, and does not sign them.', 9],
      ['"He has the third line wrong."', '"No," he says, when he can speak. "No, that is better. I tried for a month to get that."', 9],
    ] }],
    aside: ['"There is no word in Latin for a mast that will go into a line," he says. "I have tried them both."'] },

  { id: 'widow', stages: [
    { open: (w) => `"I saw her again," says ${w.he}. You ask whom. There is a widow in the street of the lamp-makers, it seems, with a green door. He has been walking past it. He does not live near there, and has no business near there. "She was watering a pot," he says. "She said that it was warm. I said yes." He thinks it over. "Do you think that yes was right?" he asks you.`,
    ans: () => [
      ['"Go back tomorrow, and say that it is warmer."', 'He does. She says that it is, and that it will not last. He tells you all this in a voice that you have heard him use of treaties.', 6],
      ['"Send her brother a letter. That is how it is done."', '"She has no brother," he says. "She does it all herself. That is what is so frightening."', 3],
      ['"You are a grown man."', '"I know that," he says. "I did not have this when I was a boy. I had a horse."', 2],
    ] },
    { open: () => 'You meet him in the street of the lamp-makers, by the green door, with a lamp under each arm. "I have bought eleven," he says. "The shop is opposite." He has had his hair cut. He looks up at a window, and drops one of the lamps. "I had it ready," he says. "I had it by heart. She came out, and she asked was I looking for somebody, and I said no, I was looking for a lamp."',
    ans: () => [
      ['Knock on the green door.', 'He tries to stop you. She opens it, a woman of forty with flour on her hands, and looks at the two of you, and at the lamps. "I had begun to think that you were going to open a shop," she says to him. You remember that you are wanted somewhere else.', 9],
      ['Write down for him, on a tablet, what he is to say.', 'He gives it to her, tablet and all, without a word, and runs. She has kept it. It is in your handwriting, and she has never let either of you forget it.', 7],
      ['"Come and have a drink."', 'You have several. He tells you what she is like, and it is a remarkable woman; you doubt whether anyone could live up to her. You see him home by another street.', 3],
    ] },
    { open: (w) => (w.d(1) === 2
      ? '"She has married the lamp-maker," he says. He says it at your table, quite steadily, peeling a nut. "He was opposite. He had been there the whole time. I sold him back the lamps; he was very decent about it." He has got the nut out in one piece, and does not know what to do with it. "She said good morning to me. She said that she had wondered, once, whether I was going to say something. I said no. I said that I had been looking for a lamp."'
      : '"Come and look," he says. They have been married for some time now, and you have not seen him in public with his toga straight since the wedding. He takes you through to the back. There are eleven lamps, on a shelf, and none of them has ever been lit. "She will not have them used," he says. "She says that they cost too much." From the kitchen she says that she can hear him. He is fat, and has flour on his ear. "I go past it sometimes," he says in a low voice. "The street. I go round that way, and I look at the door, and then I think, I can go in!"'),
    ans: (w) => (w.d(1) === 2 ? [
      ['Take the other half of the nut.', 'He laughs, and you eat it. After that he dines with you on the Nones and the Ides, for the rest of his life, and brings a nut with him each time, and it is never mentioned.', 8],
      ['"There are other doors."', '"There are," he says. "I have looked at some of them. They are only doors."', 4],
      ['"I should have made you knock. I am sorry."', '"You had bought the wine," he says. "It was good wine." He has never held it against you. You hold it against yourself, now and then, in the street of the lamp-makers.', 7],
    ] : [
      ['"What did you say to her in the end?"', '"I never did," he says. "She asked me if I was going to stand there, and I said no, and I went in." It seems to be all that there is to it.', 8, 'calm'],
      ['Light one of the lamps.', 'There is a shout from the kitchen. She comes in with a spoon, and looks at it burning, and does not say anything; and then she lights the others from it, all eleven, one after another, and you eat your dinner by them.', 9],
      ['"I ought to go home."', '"Yes," he says. "It has that effect on people." You go home, and you look at your own door for some time before you knock.', 6],
    ]) }],
    aside: ['He is late. He came round by the street of the lamp-makers, which is not on the way.'] },

  { id: 'greece', from: -145, to: 300, stages: [
    { open: (w) => `"This summer," says ${w.he}, "we are going to Greece, you and I." He has a list. Athens, and Olympia, and the place where one can hear a coin drop from the top row. You are to go in May, when the wind is right. He has asked a captain. "We have said it every year since we were twenty," he says. "It is a disgrace. A man could die without having heard that coin."`,
    ans: () => [
      ['"May. I swear it."', 'You shake hands on it, standing, before the household gods. In April his mother breaks her leg. He writes from her bedside to ask if you have ever considered June.', 6],
      ['"You get sick on the Tiber."', '"It is a different sort of water," he says. He has thought about it, and he is going to lie down.', 4],
      ['"I am too busy this year."', '"Everybody is busy," he says. "They are busy in Greece." He folds up the list, and does not lose it.', -1],
    ] },
    { open: () => 'You did set out. You had three days in Brundisium, waiting for a wind, in an inn with a pig in it. This morning the wind has come, and the captain is shouting, and your friend is sitting on his trunk at the end of the mole, and has not moved. "Give me a moment," he says. His knuckles are white. "It is only that my father went from here," he says. "I was six. I stood about there. He turned round and waved, and then he was quite small, and then somebody took me to have something to eat."',
    ans: () => [
      ['Sit down on the trunk.', 'The ship goes without you. You watch until it is quite small. Then you take him to have something to eat. "Next year," he says, with his mouth full, and he looks ten years younger, and you do not say anything at all about the money.', 9],
      ['Take one end of the trunk, and tell him to take the other.', 'He gets up. He walks up the plank with his eyes shut, holding on to the trunk. He is sick for four days, and on the fifth he stands in the bows and shouts something in Greek to a dolphin. He tells everybody afterwards that it was his idea.', 10],
      ['"I shall go by myself, then."', 'You go. It is all very fine. In the top row at Epidaurus you hear a coin drop, a long way down, perfectly clearly; and you find that you have turned round to say so.', -3],
    ] },
    { open: (w) => (w.d(1) === 1
      ? '"Do you remember the coin?" he says. He is not well, and you have come every evening this week. You had climbed up to the top, and he had stayed below on the stage, being tired, and he was to drop it. "I never told you," he says. "I could not find one. I had spent my last at the gate. I stood there, and I felt in my purse, and there you were, up in the sky, waving. So I said it." You ask what he said. "I said, clink," he says. "Quite softly. And you put up your arms and cheered."'
      : '"We never went," he says. He is not well, and you have come every evening this week. "I was thinking, last night, that I know it better than people who have. I know every inn on that road. I have changed the inns, some years." He has the list there, under the cup. It has been written out new so many times that it is quite a good hand. "You climb up to the top," he says, "and I stay down on the stage. I am tired, by then. And I hold it up so that you can see it."'),
    ans: () => [
      ['Drop a coin on the floor.', 'It rolls all the way to the wall, and goes round, and lies down. The two of you listen to it. "There," he says. "From the top row."', 9, 'calm'],
      ['"This May. When you are up."', '"May," he says. "The wind is right in May." You go through it once more from the beginning, and it is Athens before he is asleep.', 8],
      ['"It was a good clink."', '"It was, was it not?" he says. He is pleased with it all evening. You hear him, when you are already in the passage, trying it over.', 9],
    ] }],
    aside: ['"I have been reading about Corinth," he says. "There is an inn."'] },

  { id: 'rung', need: 'old', stages: [
    { open: (w) => `${w.he} has had some wine. "I will tell you a thing," he says. "When they gave you that place, the first one, when we had both asked for it, I came to your door with a wreath. You remember. I cried, and you said what a good fellow I was." He turns his cup upside down. "I was not crying for you," he says. "I had been sick in the gutter outside. I had wanted it so much that my teeth hurt."`,
    ans: () => [
      ['"I know. I could smell it."', 'He stares at you. "And you said that I was a good fellow!" "You had come," you say. He puts his head down on the table, and you cannot see what he is doing.', 8],
      ['"I would have done the same."', '"You would not have told me, though," he says. "That is what I cannot forgive you. You would have been so nice about it."', 5],
      ['"Why tell me now?"', '"Because I still do," he says simply. "On and off. I thought that you should know who it is that you have to dinner."', 3],
    ] },
    { open: () => 'He has got something at last. It is not a great thing: a seat on the board for the roads. He is as happy as a boy with a hoop, and he has forgotten to be ashamed of it. And at your own table a clever young man says, laughing, that of course it was you who had a word with somebody. You did not. You see your friend hear it. He goes on smiling. He looks across at you, and it is not a question; he is only hoping.',
    ans: () => [
      ['"I spoke against him. I wanted it for a cousin."', 'It is a lie, and it goes round the table like a warm dish. His whole face opens. "You swine!" he cries. He tells it for years: how he got the roads in the teeth of his best friend.', 10],
      ['"I had nothing to do with it."', 'It is the truth, and you say it so that nobody could doubt it, and everybody does. He walks home by himself. He does the roads very well.', 1],
      ['Say nothing, and pass the bread.', 'He takes some. "Thank you," he says after a while; and it is a dreadful thing to be thanked for what you did not do.', -4],
    ] },
    { open: () => 'You are both old enough now to be tired by stairs. He has come to sit with you, as he does, and there is a boy reading aloud to you, and neither of you is listening. "Do you know when it stopped?" he says. "I had a tooth out. I was lying there, and I thought, now he has got such and such; and I waited for it, as you wait for your foot to hurt. And it did not come. I got quite frightened. I thought that I had stopped being fond of you." The boy has stopped reading. "Go on," he says to the boy. "It is only that I had thought for forty years it was the same thing."',
    ans: () => [
      ['"I envied you, all that time."', '"What for?" he says. You tell him. You had never told anyone. He is so astonished that he makes you say it again, slowly, and the boy, who is no fool, has shut the book.', 10, 'calm'],
      ['"Which tooth?"', 'He opens his mouth and shows you. You look. It is right at the back. "That one," you say, "I never cared for." He laughs so that the boy brings water.', 9],
      ['"You are the only one who ever told me."', '"There were others?" he says; and then, "Oh. Well, there would be." You go through the list together. It is a long list, and it passes the whole evening.', 8],
    ] }],
    aside: ['"I am delighted for you," he says; and then, "Mostly."'] },
];
