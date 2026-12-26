// What a man wants (R591): the question of a life. In his first year somebody asks him, and he answers in his own words;
// what he said stands at the head of his page, is tried three times in his life, and is answered at his grave
// (engine/propositum.ts plays it). A choice's `k` says what it does to the wish: kept, let (go), or half.
import type { Beat, Pick } from '../engine/scenae';
import type { Background } from '../engine/types';

/** What the scenes are told about him. */
export interface Wish {
  name: string; age: number; year: number;
  wife: string; child: string; childF: boolean; mother: string; friend: string; steward: string;
  masks: boolean; /** he is the second of his house or later */ later: boolean;
  /** born with money in the house */ rich: boolean;
  /** the greatest thing a general could be given in his day */ honour?: string;
}
export type VowKey = 'mask' | 'land' | 'own' | 'home' | 'safe' | 'first' | 'named' | 'bronze' | 'cap' | 'child';
export interface Vow {
  /** as he says it, when he is asked */
  say: (w: Wish) => string;
  /** the head of his page */
  head: (w: Wish) => string;
  /** in another man's mouth: "He said that he wanted …" */
  want: string;
  /** what would settle it, plainly, for the reader of the page */
  means: (w: Wish) => string;
  tests: ((w: Wish) => Beat)[];
  done: (w: Wish) => string;
  /** what the steward says at the ninth-day meal: he had it, he had part of it, he had none of it */
  grave: [yes: string, part: string, no: string];
}
const o = (k: 'kept' | 'half' | 'let', say: string, then: string, g: Pick['g']): Pick => ({ say, then, g, k });

export const VOWS: Record<VowKey, Vow> = {
  mask: {
    say: () => '"A place on that wall. I want somebody to have to dust me."',
    head: () => 'A place of my own on that wall.',
    want: 'a place of his own on the wall, among the masks',
    means: () => 'the consulship; a lesser curule office is half of it',
    tests: [
      () => ({
        text: 'Your mother\'s cousin has come up from Campania with a proposal, and a ham. He is sixty and has no sons. He has eleven farms, and nobody whom he can trust with the books. You would live down there. There would be a third of the profit in it for you, and the sea at the end of the road.\n\n"What do you do up here all day?" he asks. "I mean it kindly. You stand about in white and hope that people look at you." He cuts you some of the ham, and it is very good ham.',
        opts: [
          o('kept', 'Tell him no. You have a wall to think of.', 'He looks at the wall. He counts the cupboards, with the knife. "Well," he says, "they do not eat much." He leaves you the ham', { dignitas: 2, stress: 1 }),
          o('half', 'Offer to do his books from Rome.', 'So every month a boy comes with a basket of tablets, and every month they are wrong. You are paid for it. You do them at night, when nobody is looking at you', { money: 300, stress: 2 }),
          o('let', 'Say that you will come down for the summer, and see.', 'You go down in June. In August you notice that you have not thought about the wall for a month. The money is real, and so is the sea', { money: 900, stress: -4, dignitas: -3 }),
        ],
      }),
      (w) => ({
        text: `The man has come about the masks. It was a hot summer, and your great-grandfather has lost an ear. He works at the table by the window with a small lamp and a knife, and he talks to the masks while he works, as a barber does.\n\nWhen he has done he washes his hands and looks at you, with his head on one side. "I could take the mould now," he says. "People leave it. They leave it till they are ill, and then I am sent for, and I have to do what I can. It is a good face now. I would keep it by me." It is a straw up each nostril and an hour of lying still. ${w.steward} is trying hard to have no opinion.`,
        opts: [
          o('kept', 'Lie down, and let him take it.', 'It is cold, and then it is warm. You cannot see, and you can hear the whole house walking about on its toes. He carries you off in a box, under his arm, to wait', { money: -200, stress: -3, dignitas: 1 }),
          o('half', 'Say that he may ask you again in ten years.', '"I may," he says. He is about seventy', { stress: 1 }),
          o('let', 'Pay him for the ear, and see him out.', 'He goes. You find that you have put your hand up to your own ear, and take it down again', { money: -60, stress: 2 }),
        ],
      }),
      (w) => ({
        text: `A small boy has been brought to the house, a cousin's boy, and has been left in the atrium with a cake. He has walked along the wall and looked into every cupboard that he could reach. When you come through he asks you which one is you.\n\n"Those are dead men," ${w.steward} tells him.\n\n"I know," says the boy. "But which one is he going to be?" There is a space, as it happens, at the end, beside the door, where the plaster is a better colour than the rest.`,
        opts: [
          o('kept', 'Lift him up, and show him the space.', 'He puts his hand flat on it, with the cake still on the hand. The mark will not come out. You tell them to leave it', { stress: -4 }),
          o('half', 'Tell him that one has to be asked.', '"Who asks you?" You tell him: everybody. He thinks about everybody. "All of them?" he says. "At the same time?"', { stress: 1, influence: 1 }),
          o('let', 'Say that there are enough of them already.', 'He nods; he had thought so too. You both finish the cake, sitting on the edge of the pool, and it is the best hour of the week', { stress: -6, dignitas: -2 }),
        ],
      }),
    ],
    done: () => 'They have moved the cupboards along. It took four men and most of the morning, and a good deal of language, and now there is a place at the end that has your name painted over it and nothing in it yet.\n\nYou go in after supper with a lamp, when nobody is about. They all look at you, as they always have. It used to be that you looked down first.',
    grave: ['He is on the wall now, between the door and his grandfather. I hung him myself. I had to go back in, afterwards, because I had hung him crooked', 'They gave him the chair with the ivory feet, one year. It counts. I have asked a man who knows, and it counts. He never thought that it did', 'There is a space by the door. He kept them from putting a table there, all his life. I suppose that they can have the table now'],
  },
  land: {
    say: (w) => (w.rich ? '"My grandfather\'s land. All of it, back to the river."' : '"A piece of ground, and nobody\'s leave to ask when I plough it."'),
    head: (w) => (w.rich ? 'My grandfather\'s land, all of it, back to the river.' : 'A piece of ground, and nobody\'s leave to ask.'),
    want: 'land, and to stand on it and see no one else\'s',
    means: (w) => (w.rich ? 'four country estates; two are half of it' : 'one farm of your own; the price of it saved is half'),
    tests: [
      () => ({
        text: 'A man has a field to sell. He has a drawing of it on a piece of board, and he turns the board round for you so that you may have it the right way up. There is a stream. There is a pear tree, and he has put pears on it. He has done the pears one by one.\n\n"There is another party," he says, "but I do not care for him." He would take something now to hold it, and the rest when it can be found. He is a liar, very likely. But he has been careful over those pears.',
        opts: [
          o('kept', 'Give him something to hold it.', 'You hear nothing for a year, and call yourself a fool. Then in the autumn a boy brings a basket. They are small and hard, and there is a leaf left on every one. The field is still with the lawyers', { money: -120, stress: -3 }),
          o('half', 'Ask whether you may keep the board.', 'He lets you have it for a cup of wine. You put it up over the bed. People ask if a child did it', { money: -2, stress: -1 }),
          o('let', 'Tell him that you have no time for fields.', '"No more have I," he says, "that is why I am selling it." He turns the board round again and puts it under his arm. For some days you see pears', { stress: 2 }),
        ],
      }),
      () => ({
        text: `It has rained for nine days, and the price of bread has gone up, and people talk of nothing else. You are at a table with some men who own land. They talk about mud. They have mud in the lower field; they have lost a cow in it. They have to get back, they say, they cannot stay, there is a wall down.\n\nThey are complaining. You listen to them as a man with no children listens to people complain that they have been up all night. "You are well out of it," one of them says to you. "What would you do with a wall?"`,
        opts: [
          o('kept', 'Tell him what you would do with a wall.', 'You did not know that you knew so much about it. You tell him about the footings. When you stop they are all looking at you, and one of them moves up, so that you may sit nearer to the fire', { stress: -3, influence: 1 }),
          o('half', 'Ask about the cow.', 'Her name was Daphne. It takes some time', { stress: -1 }),
          o('let', 'Laugh, and agree with him.', 'You are well out of it. You say so again on the way home, to the rain', { stress: 2, popularity: 1 }),
        ],
      }),
      (w) => ({
        text: `Your knees have begun to tell you the weather. ${w.steward} brings it up when you are being helped with your shoes. "Were you still thinking about the land?" he asks the shoe. "Only that it is a good way to walk, land. I have seen it. It goes up and down." There is a house in the town that could be had, with a bench and an awning, two streets from the baths.\n\n"A man can look at a vine in a pot," he says. "I have known it done."`,
        opts: [
          o('kept', 'Have yourself carried out to look at some.', 'It is a cold day, and the bearers sink in it to the ankle. You make them stop in the middle. There is nothing to see. A crow walks about. You stay until your hands have gone blue, and nobody has ever seen you in such a temper of happiness', { money: -40, stress: -6, health: -1 }),
          o('half', 'Get the pot.', 'It is a vine, no doubt about it. The second year it has nine grapes on it. You count them more often than they need', { money: -15, stress: -3 }),
          o('let', 'Take the bench and the awning.', 'It is two streets from the baths. It is dry. There are other old men there, and by the spring you have quarrelled with two of them and are very comfortable', { stress: -5 }),
        ],
      }),
    ],
    done: () => 'It is early, and nobody else is up. You have walked round it. It takes less time than you would like, and you have done it twice. There is a stone at the corner with somebody\'s mark on it, and your own mark has been cut under that, and the edges are still white.\n\nYou take up a handful. It is only earth. You look round, to see if anybody is watching, and then you tie it up in the corner of your cloak.',
    grave: ['He used to walk round it every morning before anyone was up. He thought that we did not know. We had to be quiet until he had finished', 'He had some of it. He would stand at the end of what he had and look at the next man\'s, over the wall, and tell me what he would do with the ditch', 'He had a map of it that he had made himself. There was a tree on it. I do not know where it was; I do not think that it was anywhere'],
  },
  own: {
    say: (w) => (w.rich ? '"That they remember something I did. I have been remembered for my name since I was born."' : '"To do one thing that people have to talk about when I am not in the room."'),
    head: () => 'One thing that I did, and that they remember.',
    want: 'to be remembered for one thing that he had done',
    means: (w) => `two of these: a public building, fifteen cases won, ${w.honour ?? 'a triumph'}, a book of your own life; one is half of it`,
    tests: [
      () => ({
        text: 'It is somebody\'s dinner, and there is a man of about fifty on the middle couch who has been talking since the eggs. He knows everybody. He has met every person of whom you have ever heard, and he was standing next to them when it happened. He was so near that he could have touched it.\n\n"And what are you going to do?" he says to you, quite kindly, with his mouth full. You begin to tell him. But he has remembered something about somebody else.',
        opts: [
          o('kept', 'Go home early, and work.', 'Your lamp is the only one in the street. By the third watch you have written two pages, and one of them is not bad', { stress: 2, dignitas: 2 }),
          o('half', 'Stay, and hear the rest.', 'It is a good story. He tells it well. He is in the doorway, all the way through it, holding someone\'s cloak', { stress: -2 }),
          o('let', 'Ask him to introduce you to somebody.', 'He is delighted. He has you by the elbow before you have got your shoes on. By midnight you know eleven people, and have been told that you are charming', { influence: 3, stress: -1, dignitas: -1 }),
        ],
      }),
      () => ({
        text: `There is a schoolmaster in the arcade by the shoemakers, and you have stopped to listen, as one does. He is making them do lives. A boy stands up and says who someone was, and what he did, and the rest say it after him, all on one note, like frogs.\n\nIt is one line for each man. You wait, and hear nine lives, and it does not take as long as it takes to put on a cloak. Then the master sees you, and thinks that you are a father, and asks if there is anything that you would like them to say.`,
        opts: [
          o('kept', 'Say no. Not yet.', 'You are half-way home before you hear that you said it aloud, the last part. You walk rather fast after that', { stress: 1, dignitas: 2 }),
          o('half', 'Give him the name of a man who ought to be in it.', 'It is a man who once did you a great kindness, and did nothing else that anybody knows of. The boys say it after you. It sounds as good as the rest', { popularity: 1, stress: -3 }),
          o('let', 'Give him some money for the boys, and go on.', 'They are given nuts. They say your name for it, all together, on the one note, and have forgotten it before you are round the corner', { money: -10, popularity: 2, stress: 1 }),
        ],
      }),
      (w) => ({
        text: `You are clearing out a chest, you and ${w.steward}, and it is slow, because he reads everything. There are speeches. There is a plan of something with a dome. There is a letter that begins, "I have decided to", and that is all there is of it.\n\n"What is to be done with these?" he asks. He has made two heaps. One of them is a good deal bigger, and he has put himself in front of it, so that you shall not mind.`,
        opts: [
          o('kept', 'Take one thing out of the big heap, and finish it.', 'You are at it all winter. It is not what you had meant it to be, thirty years ago, but the man who had meant it would never have got it done', { stress: -3, dignitas: 3, health: -1 }),
          o('half', 'Put it all back in the chest.', '"Very good," he says. He has done this before, you see. He knows exactly how it all goes in', { stress: 1 }),
          o('let', 'Burn the big heap.', 'It burns beautifully; it was dry. You stand and warm your hands at it. You had been told all your life that you were a man of promise, and it is astonishing how light one feels', { stress: -7, dignitas: -2 }),
        ],
      }),
    ],
    done: () => 'You are waiting to cross the street, behind two men with a ladder. They are talking about it. They have most of it wrong: the year is wrong, and they have given you a brother. The one in front says that it was a fine thing, all the same, whoever he was.\n\n"He is dead now, I think," says the other one.\n\nYou could speak. You help them with the end of the ladder.',
    grave: ['There were people here this morning who had never met him, and they knew what he had done. One of them told me about it. He told it to me from the beginning, and I let him', 'There is a thing or two with his name to it. I went to look, on the way here. There was a boy sitting on it, eating an onion', 'He was going to. I had the pens cut for him every morning for years. They are all still sharp'],
  },
  home: {
    say: () => '"To come in at my own door, and be glad that I did."',
    head: () => 'To come in at my own door, and be glad of it.',
    want: 'to come in at his own door and be glad that he did',
    means: () => 'a wife who is fond of you, and a child who is; one of them is half of it',
    tests: [
      (w) => ({
        text: `You have come home, and nobody has heard you. The door was on the latch. There is a light at the back, and they are all in there, ${w.wife ? `${w.wife} and ` : w.mother ? `${w.mother} and ` : ''}the cook and the girl and ${w.steward}, and somebody is telling a story and doing the voices. Everybody is laughing. You know the story. It is about you.\n\nIt is not an unkind story. You stand in the passage in your wet cloak. As soon as you go in they will all get up.`,
        opts: [
          o('kept', 'Go in, and tell the end of it yourself.', 'They do get up. But you have already begun, and you do the voice, and it seems that you have been doing your own voice wrong. By the end of it the cook has had to sit down on the flour', { stress: -6 }),
          o('half', 'Go out again, and come in with more noise.', 'You drop your stick, and say something to the dog that you have not got. When you go in they are all on their feet and there is a hot dish, and somebody\'s eyes are still wet', { stress: -2 }),
          o('let', 'Go to your room. There are letters.', 'You can hear it through the wall, and then you cannot. There were eleven letters. You answer them all', { influence: 2, stress: 2 }),
        ],
      }),
      (w) => ({
        text: `You have been asked to a dinner by a man who matters. He does not ask twice. It is the same evening that ${w.child ? `${w.child} has a thing to show you: it has been talked about for a month, behind doors, and there is a curtain` : w.wife ? `${w.wife} has had the couches moved out under the tree, for the two of you, and has said nothing about it, except to ask what time you thought that you might be back` : `${w.steward} and the whole house have been getting something ready, very badly in secret, for your birthday`}.\n\nThe man's boy is at the front door with the lantern. Behind you the house has gone so quiet that you can hear it listening.`,
        opts: [
          o('kept', 'Send the boy back. Say that you are wanted at home.', 'You hear afterwards that the great man said, "By whom?" and that he did not say it nastily. He seemed to want to know', { influence: -3, stress: -6 }),
          o('half', 'Go for an hour.', 'It is never an hour. When you come in they have waited, and the candles have not. They do it for you by one lamp, and it goes very well, considering', { influence: 1, stress: 1 }),
          o('let', 'Go. There will be other evenings.', 'It is an excellent dinner. You are put next to somebody. Coming home you make the bearers go quietly, and there is no need, because everybody has gone to bed', { influence: 4, stress: 3 }),
        ],
      }),
      (w) => ({
        text: `You are not well: it is nothing, it is your chest. You have been told to stay in bed. You had forgotten what the house sounds like in the middle of the morning. There is a broom. There is a long quarrel about an egg. Somebody goes up the stairs two at a time, and somebody else says, "He is asleep!" in a whisper that would wake a legion.\n\n${w.wife ? `${w.wife} puts her head in. "Are you?" she says.` : w.child ? `${w.child} puts ${w.childF ? 'her' : 'his'} head in. "Are you?"` : `${w.steward} puts his head in. "Are you?" he says.`}`,
        opts: [
          o('kept', 'Say that you are, and leave the door open.', 'The door is left open. You are asleep for three days in this way, and miss a number of things that turn out not to have needed you', { stress: -8, health: 2, influence: -2 }),
          o('half', 'Ask what happened about the egg.', 'It is brought to you, as evidence. Both parties are heard. You find for the hen', { stress: -4 }),
          o('let', 'Get up. This is no time to be lying down.', 'You are down in the street by noon, coughing, and three people tell you that you look dreadful', { influence: 2, health: -3, stress: 2 }),
        ],
      }),
    ],
    done: (w) => `It is an ordinary day, and nothing has happened in it. You come in and hang up your cloak. ${w.child ? `${w.child} is` : 'They are'} in the next room, and somebody calls out to ask if that is you, and you say that it is.\n\nYou stand there a moment with your hand on the cloak. "What is it?" they call. "Nothing," you say. "I am coming."`,
    grave: ['He used to call out when he came in. Every day. We all knew that it was him, nobody else had the key; but he called out, and then somebody had to call back, or he would do it again', 'He was glad of us when he remembered it. And then he would be sorry that he had forgotten, and bring everybody something', 'He was not often in. I used to keep a lamp for him. I think that I shall go on doing it, for a bit; one gets into the way of things'],
  },
  safe: {
    say: (w) => (w.mother ? '"Never to lie in bed and hear my mother counting."' : '"Never to be afraid of a knock at the door."'),
    head: () => 'Never to be afraid of a knock at the door.',
    want: 'never again to be afraid of a knock at the door',
    means: (w) => (w.rich ? 'a fortune of 400,000 denarii; 100,000 is half of it' : 'a fortune of 50,000 denarii; 5,000 is half of it'),
    tests: [
      () => ({
        text: 'Somebody is knocking. It is not yet light. You lie quite still, and your heart goes like a mill, and you count: the rent is paid, the baker is paid, and you owe nothing to anybody until the end of the month. You count it again. The knocking stops, and then it goes on.\n\nIt is the man from the next house. His wife has begun, and it is too early, and the woman wants paying before she will come out. He has a cloak on over nothing. He says a sum. It is most of what you have put by where nobody knows of it.',
        opts: [
          o('let', 'Give it to him.', 'You go back to bed poorer than you got out of it. In the evening there is a noise through the wall like a very small gate. He pays you back in shoes. He is a shoemaker. It takes four years, and you have never been so well shod', { money: -50, popularity: 2, stress: -3 }),
          o('half', 'Give him half of it, and go for the woman yourself.', 'You tell her that there is more where that came from. She looks at your feet, and does not believe you, and comes', { money: -25, stress: -1, popularity: 1 }),
          o('kept', 'Say through the door that you have nothing.', 'You hear him try the next door. You lie there. It is all still under the board, every coin; you put your hand down and feel it. She came for nothing in the end, somebody told you, when she saw his face', { stress: 4, popularity: -1 }),
        ],
      }),
      (w) => ({
        text: `Your friends have found something. It is a ship, or a share in one, and it cannot lose. They have it all worked out on the back of a bill. If you had come in last year you would be rich by now, and they are only telling you because they like you.\n\nThey are nice men, and they are flushed, and one of them has already bought a ring. You look at the bill. The adding is right. You learned to add from ${w.mother || 'a woman who did it aloud, at night'}, and she used to say that it is not the adding.`,
        opts: [
          o('kept', 'Say no, and have it thought that you are afraid.', 'You are afraid. In November two of them stop coming to the baths, and the one with the ring has a paler place where it used to be. You never say a word about it. It costs you something not to', { stress: -2, popularity: -1 }),
          o('half', 'Put in what you could lose, and forget it.', 'You do not forget it for one hour. It comes home, as it happens, with a hole in it, and pays you what you gave and a jar of figs', { stress: 2 }),
          { say: 'Go in with them.', then: 'It comes up the river in April with flags on. You all get very drunk. "What did we tell you?" they say. You go home and count it, twice, and you are still awake', g: { money: 600, stress: 2 }, p: 0.4, bad: 'Nobody ever finds out what happened to it. There is a wife, at Ostia, who still goes down and looks. When the knock comes you know quite well who it is', bg: { money: -400, stress: 6 }, k: 'let' },
        ],
      }),
      (w) => ({
        text: `${w.steward} says that he would like a word. He has the books with him, and he puts them down in front of you and opens them at the end, and then he does a thing that he has never done, and sits.\n\n"There is enough," he says. "I have done it three ways. If you lived to be ninety, and had a fire in every room, and it was a bad year every year, there is enough." You look at the figure. "I thought that you would be pleased," he says. It is evening. It comes to you that you have been listening to the door the whole time that he was speaking.`,
        opts: [
          o('kept', 'Tell him to put a little more by, all the same.', '"How much more?" he asks. You tell him: a little. He writes it down. He has written it down every year since he came', { stress: 1, money: 100 }),
          o('half', 'Ask him to go through it again. Slowly.', 'He does. He does it with beans. At the end there is a heap of beans on the table and the two of you look at it, and he puts one in your hand', { stress: -5 }),
          o('let', 'Have a fire lit in every room.', 'People come in from the street, to ask if anything is wrong. You walk through the house with your cloak off. It is the most foolish thing that you ever did, and you do it again the next night', { money: -80, stress: -8, popularity: 1 }),
        ],
      }),
    ],
    done: () => 'There was a knock, at supper. Nobody looked up. The girl went, and it was a man with a message for the house over the way, and she put him right and came back and sat down.\n\nYou had gone on eating. You had said something, in the middle of it, about the fish. It is only afterwards, on the stairs, that you think: I did not count.',
    grave: ['There was enough. There had been enough for years. He used to get me to read him the figure, some nights, and then he would say, "Again," and then he slept', 'He was never short, after the first years. He had a purse under a board by the bed. We found three others last night, and I do not think that we have them all', 'You will hear a knock, one of these days. It will be about money. He asked me to tell you that he was sorry about it'],
  },
  first: {
    say: () => '"I want one of us to sit down in that House. I do not mind much if it is a bad seat."',
    head: () => 'The first of us to sit down in that House.',
    want: 'to be the first of his people who sat in the Senate',
    means: () => 'the consulship or the praetorship; a seat in the Senate is half of it',
    tests: [
      () => ({
        text: `You have been asked to carry something for a senator: it is a box, and it has his papers in it, and you go behind him. At the door of the House he puts out his hand for it, without turning round. The doors are open. You can see the benches. There is a boy in there with a wet cloth, wiping them down, and he is whistling.\n\nThen somebody inside says a name, and it is not yours, and the doors are shut. You have been left with the string.`,
        opts: [
          o('kept', 'Wait. You will carry it back as well.', 'It is six hours, and it rains. He is surprised to see you. "Have you been there the whole time?" he says; and he looks at you, for the first time, as if you might have a name', { influence: 3, stress: 2 }),
          o('half', 'Ask the boy with the cloth what it is like in there.', '"Cold," he says. "They bring cushions." He tells you who snores. You have never enjoyed anything so much', { stress: -3 }),
          o('let', 'Go home. You have your own work.', 'You have a good day at it. You make a good bargain, and you wind the string round your finger, and unwind it', { money: 150, stress: 1 }),
        ],
      }),
      () => ({
        text: 'There is a dinner, with good people at it, and you have got through the fish. Then the talk turns to where everybody comes from. It is done charmingly. One man\'s people have had the same house since the kings. Another\'s great-aunt was a Vestal. They come to you, and there is a very small pause, of the kind that has been brought up not to be one.\n\n"And your people?" says your hostess. She is really trying to help. Your grandfather sold mules.',
        opts: [
          o('kept', '"Mules," you say. "I am the first."', 'Somebody laughs, and then sees that nobody else has. "Somebody had to be," an old man says, from the far couch. "It was mine who burnt the porridge, in the war with the Gauls. We do not mention it." He drinks to you', { dignitas: 3, stress: -2 }),
          o('half', '"In the country," you say. "You would not know it."', 'She says that she adores the country. It passes. You have saved everybody a moment, and no one will ever thank you for it', { stress: 2 }),
          o('let', 'Give yourself an ancestor. There was one of the name at Veii.', 'It goes down very well. A week later a man writes to you about him. He is making a list. He would be so grateful for the dates', { influence: 2, stress: 4 }),
        ],
      }),
      () => ({
        text: `You go home to the town where you were born, about a drain. They have hung things out of the windows. There is a boy with a speech. He has got it by heart, and is so frightened that he says it to the horse.\n\nIt says that you are an example. It says that there is nothing that a boy from here cannot do. When it is over he looks up at you, quite white. "Is it true?" he asks. "Only my father says that it is what they always say."`,
        opts: [
          o('kept', 'Tell him that it is true, and that it is very hard.', '"How hard?" he says. So you sit down on the step with him, and tell him how hard. They wait with the drain', { stress: -4, popularity: 2 }),
          o('half', 'Say that his father sounds like a clever man.', 'He has gone red with pleasure. "He is," he says. "He is a dyer." He shows you his own hands. One of them is blue', { stress: -2, popularity: 1 }),
          o('let', 'Tell him to be a dyer.', 'He goes back and tells them that you said so. You see his father look at you, over the heads: a long look, and not an angry one', { stress: 3 }),
        ],
      }),
    ],
    done: () => 'You had been told where to sit. You had practised it, the walk, at home, between the table and the door, with your household looking at the ceiling. And then you do it, and it is eleven steps, and there is the bench, and it has been wiped.\n\nIt is cold. He was quite right about that. You sit down. On either side of you men move their knees, to make room, and go on with what they were saying.',
    grave: ['His cushion is still there. They sent to ask if we wanted it. I said, leave it. I said, one of ours will be wanting it', 'He sat at the back. He could not see, and he could not hear, and he went every single day that it met. He said that somebody might not come', 'He had a way of walking past it. He would have his boots cleaned first. It was not on the way to anything'],
  },
  named: {
    say: () => '"To go down this street, and have them know who it is."',
    head: () => 'To go down the street, and have them know who it is.',
    want: 'to go down a street and have them know who it was',
    means: () => 'popularity of 60, or 150 clients; half of either is half of it',
    tests: [
      () => ({
        text: 'There is a fight at the corner, by the fountain: two carters, and one of them has a whip. Nobody is stopping it, because everyone has a good view. You know the smaller one. He once carried your bed up four flights of stairs and would not take anything for it.\n\nSomebody ought to do something. You notice that several people have looked round, to see who it will be, and that some of them have looked at you, and gone on looking for somebody else.',
        opts: [
          { say: 'Walk in between them.', then: 'It is the big one\'s surprise that does it. He has stopped to look at you. By the time that he has made up his mind, there are eight men holding him, who had only been waiting for somebody to go first. All that evening people come up to you and tell you what you did', g: { popularity: 6, stress: 1 }, p: 0.7, bad: 'You get the whip across the ear, and it was not even meant for you. They stop, though. They are both very sorry. The small one carries you up the stairs', bg: { popularity: 4, health: -4 }, k: 'kept' },
          o('half', 'Shout that the magistrate is coming.', 'He is not, but it does very well. Everyone goes in a different direction. Nobody saw who shouted', { stress: 1, popularity: 1 }),
          o('let', 'Go round by the other street.', 'You hear how it ended from the barber. He tells you all about it. He tells you that you ought to have been there', { stress: 3 }),
        ],
      }),
      () => ({
        text: 'They have got up a list, for the feast of the crossroads, of the people who are to walk in front. You are on it. You have been told so by three different people. Then the man who has the list comes to see you, turning it round and round in his hands. There has been a mistake, he says. It was another man of the same name. He deals in oil.\n\n"I could say that you were ill," he offers. He is very unhappy about it.',
        opts: [
          o('kept', 'Walk behind, where everyone can see you, and cheer.', 'You cheer the oil dealer until you are hoarse. It gets about. Next year there is no mistake, and he walks behind you, and cheers, and you can hear that he means it', { popularity: 5, stress: 2 }),
          o('half', 'Give the money for the cakes, and stay at home.', 'They are good cakes. It is announced who gave them. They give the wrong name', { money: -60, popularity: 2, stress: 1 }),
          o('let', 'Be ill.', 'You lie in bed with the shutters closed, and it goes by underneath, with the drums. Someone holds up a child to see. "Who is that?" says the child. You never hear the answer', { stress: 3 }),
        ],
      }),
      () => ({
        text: `It takes you an hour, now, to get from your door to the end of the street, and it is not your legs. Everybody has a thing to tell you. It has been so for years. You know whose daughter it is, and which tooth.\n\nThis morning there is a new man at the cookshop, a young one, from somewhere else. He looks you up and down. "What do you want, granddad?" he says. And the whole street has stopped, with its mouth open, to hear what you will do.`,
        opts: [
          o('kept', 'Tell him your name, and ask for his.', 'It is Hermes. He has a mother at Capua. By noon he has been told about you by thirty people, and in the evening he comes to your door himself, with a dish of tripe, and cannot speak', { popularity: 3, stress: -4 }),
          o('half', '"Beans," you say.', 'He gives you beans. You eat them, and pay, and say good day. The whole street breathes out. It is told for years, and always ends in the one word', { popularity: 2, stress: -3 }),
          o('let', 'Find that you rather like it.', 'You go back the next day, and he calls you granddad, and swears at you about the change. You have had to walk a long way to find somebody who did not know who you were. You do not tell him. He finds out in a month, of course, and it is never the same', { stress: -6 }),
        ],
      }),
    ],
    done: () => 'You had only gone out for a lamp-wick. A woman whom you have never seen in your life called down to you from the third floor, by your name, to tell you that it was going to rain and you had come out without a cloak.\n\nYou stood in the middle of the street and bowed to her, as one bows to a consul\'s wife. It was all over the ward by evening.',
    grave: ['They shut the shops, did you see? Nobody told them to. The man from the cookshop walked the whole way, on that leg', 'They knew him from the fountain as far as the bridge. Past the bridge he was anybody. He used to stop on the bridge, sometimes, and think about it', 'I said his name to the man at the gate, and he asked me to spell it'],
  },
  bronze: {
    say: () => '"I want my name in the bronze. I want to be able to put my finger on it."',
    head: () => 'My name in the bronze, where I can put my finger on it.',
    want: 'his name cut in bronze, with the citizens',
    means: () => 'the citizenship of Rome',
    tests: [
      () => ({
        text: 'You have been hit by a Roman. He is a clerk, and he comes up to your chin. You had put your hand down on his table, that was all, on the edge of it. He did it with a ruler, and has already gone back to his list.\n\nThe others in the line are looking at the ground. There is a man behind you who says, very low, in your own language, "He is not worth it." It is what everybody\'s father says.',
        opts: [
          o('kept', 'Take your hand off the table, and wait your turn.', 'You wait your turn. When you come to it you give your name, and spell it for him, and then you ask him to read it back. He has to look up to do that', { stress: 3, dignitas: 1 }),
          o('half', 'Tell him what your people do to a man who does that.', 'You say it in your own language, and smile. He says that it is good to see one of you cheerful. The entire line behind you is weeping with laughter by the time you get out', { stress: -4 }),
          o('let', 'Break the ruler.', 'You put the two halves down in front of him, side by side, quite straight. It costs you a week\'s pay. An old man from the hills whom you do not know comes up to you and gives you an apple', { money: -8, stress: -3, popularity: 1 }),
        ],
      }),
      () => ({
        text: 'There is a wall at the back of a temple where the tablets are put up. You had heard about it. It is covered, as high as a man can reach with a ladder, and it goes on round the corner. They are quite small. It is names; it is only names, and whose son.\n\nA man is there with his whole family. He is lifting them up one after the other, and each of them puts a finger on the place. The youngest one licks it.',
        opts: [
          o('kept', 'Find where the bare part begins, and stand in front of it.', 'It is about as wide as two hands. You stand there so long that the keeper comes and asks if you have lost something. "No," you tell him. "I am early"', { stress: -4 }),
          o('half', 'Look for names from your own country.', 'There are eleven. You learn them by heart, going home. You had an uncle who knew one of them. He owed your uncle a goat', { stress: -2 }),
          o('let', 'Think of what they all did for it.', 'Twenty-five years, most of them. You do the sum, all along the wall, and it comes to more years than there have been. Then you want to be out in the air', { stress: 3 }),
        ],
      }),
      () => ({
        text: `You have been asked, by some men of your own people, to come and eat with them. It is a long time since you ate this kind of bread. They are polite, and there is something that they want to say, and at last the oldest of them says it.\n\n"What will you be called?" he asks. "When they have written you down. Will it be your name?" They tell you that a man takes a Roman's name, and puts his own on the end of it, like a tail. They have heard that after a time the tail drops off.`,
        opts: [
          o('kept', '"It will be my name. They will have to learn to say it."', 'They like that. They make you say it, all together, with the sound in the middle that no Roman has ever got right, and they bang on the table', { stress: -3, popularity: 1 }),
          o('half', '"It is for the children," you say.', '"It is always for the children," says the old man. "I have four. I cannot understand a word they say." He passes you the bread', { stress: 1 }),
          o('let', 'Say that you have wondered about it yourself.', 'Nobody says anything. Then the old man begins to sing. It is a thing that your grandmother used to sing, about a horse, and it appears that you know all of it', { stress: -6 }),
        ],
      }),
    ],
    done: () => 'It is where they said that it would be, in the fourth row, a little to the left. The man who cut it was in a hurry, and he has given you one letter that you never had. It does not matter. It is quite cold to the finger, and it has edges.\n\nYou say it over, the whole of it, in a low voice, the way that it is written. It sounds like somebody whom you would step aside for. A man waiting behind you coughs, and you see that he has got his children with him.',
    grave: ['It is still on the wall. I go by it on market days, and I do what he did. It is getting quite bright just there', 'He had the promise of it. He had it in writing, and he kept it in a box. He would show it to people', 'He could tell you the names of all eleven who had it from his own country, and what each of them had done to get it. He never said that it was hard. He said that it was a queue'],
  },
  cap: {
    say: () => '"I want them to forget that I ever wore it. I want to forget it."',
    head: () => 'That they forget I ever wore the cap.',
    want: 'to have them forget that he had ever worn the cap',
    means: () => 'a grown child, born free, and a place of honour among the freedmen or a fortune of 50,000 denarii; one of them is half of it',
    tests: [
      () => ({
        text: 'You are in good company, and doing well. You have on a new cloak. Somebody behind you snaps his fingers, twice, for a slave; and you have turned round. You had turned round before you knew it. You were already bringing up your hands.\n\nYou look at your hands. The boy with the jug has seen it, and has looked away at once, as you used to. And one of the guests has seen it too.',
        opts: [
          o('kept', 'Go on with your sentence.', 'You get to the end of it. You could not say, afterwards, what it was about. The guest who saw is very pleasant to you all evening, and it is a great deal worse than if he had laughed', { stress: 4, dignitas: 1 }),
          o('half', 'Take the jug, and pour, and make a joke of it.', 'It is a good joke, and they roar. "Best I ever had!" shouts your host. You have poured very neatly. You did not spill a drop; one does not forget how', { popularity: 2, stress: 3 }),
          o('let', 'Say to the boy, quietly, "It takes years."', 'He does not smile, he is too well trained. But when you go he brings you your cloak himself, and he has warmed it', { stress: -3 }),
        ],
      }),
      () => ({
        text: 'There is a man at the baths whom you know. It takes you a moment, without clothes; and then you see the ear, with the piece out of it, and you know how he got it, because you were there. You slept in the same cupboard for six years. He used to do the master\'s voice, in the dark, until you had to bite the blanket.\n\nHe has seen you too. He is with some friends and you are with some of yours. He waits, with his eyebrows up, to be told who you both are.',
        opts: [
          o('kept', 'Nod to him, as one does to a man one has done business with.', 'He nods. He has understood it at once; he was always quick. He goes past you into the hot room. After a time you hear a voice from in there that you had thought was dead, calling for its slippers, and somebody laughing', { stress: 5 }),
          o('half', 'Say, "We were in the same house once."', '"So we were," he says. "He was the clever one." He leaves it at that, and so do your friends. He puts his hand on your shoulder as he goes by, and he presses, once, hard', { stress: -1 }),
          o('let', 'Shout his name, and put your arms round him.', 'You both weigh twice what you did. You talk till they put the lamps out. Your friends have gone home long ago, and you will hear about it, and you do not mind that nearly as much as you had thought you would', { stress: -8, dignitas: -2, popularity: 1 }),
        ],
      }),
      (w) => ({
        text: `You are asleep, and dreaming, and you have not swept the yard. You have to get it done before he comes down. There are leaves, and as soon as you turn your back there are more. You wake up standing in the middle of the room, with your arms out.\n\nIt is quite dark. You own the bed, and the room, and the house that it is in, and the yard. ${w.wife ? `"Was it the leaves?" asks ${w.wife}, from the pillow.` : 'Somewhere in the house a servant has turned over, and is lying awake too, listening to hear if you want anything.'}`,
        opts: [
          o('kept', 'Go back to bed, and say nothing about it.', 'You lie on your back. It gets light. Down in the yard somebody has begun to sweep', { stress: 3 }),
          o('half', 'Go down to the yard, and look at it.', 'It has been swept. There is a moon. You stand there in your bare feet, and one leaf comes down, taking its time, and you watch it all the way', { stress: -2 }),
          o('let', 'Fetch the broom.', 'You do the whole yard, by moonlight, corner to corner, as you were taught. You do it well. You had been the best at it. In the morning there is not a leaf, and nobody in the house says one word, and you eat an enormous breakfast', { stress: -8 }),
        ],
      }),
    ],
    done: (w) => `It was a small thing. A man was making a list, for the ward, and had to put down against each name what the father was. He wrote yours, and put a line, and went on to the next. "Are you not going to ask me?" you said. He looked up. He was quite a young man.\n\n"Ask you what?" he said.${w.child ? `\n\nYou told it to ${w.child}. ${w.childF ? 'She' : 'He'} did not see what there was to tell.` : ''}`,
    grave: ['There was a man here this morning who asked me what family he came from. I said, "This one." He wrote it down', 'Most of them had forgotten it. He had not. He would never sit down until everybody else had, and I do not think that he ever knew that he did it', 'He kept it. Did you know? It was in the chest, under everything, in a clean cloth. It had been washed. I did not know what I ought to do with it, so I have put it in with him'],
  },
  child: {
    say: () => '"That nobody ever asks a child of mine whose he is."',
    head: () => 'That nobody asks a child of mine whose he is.',
    want: 'that nobody should ever ask a child of his whose he was',
    means: (w) => (w.rich ? 'a child of yours grown up, in a house of high standing (dignitas 100); one of the two is half of it' : 'a child of yours grown up, with a fortune of 20,000 denarii behind him; one of the two is half of it'),
    tests: [
      (w) => ({
        text: `There is a schoolmaster who takes only six. He has had the sons of a consul. He receives you standing, and lets you talk, and looks at your shoes. ${w.child ? `It would be too late for ${w.child}, very nearly, he says; he does not say what for.` : 'You have no child to send him yet. You have come, you explain, to find out what one would have to do.'}\n\n"I am bound to say," he tells you, "that the others have been read to since they could sit up." He names a sum. It is quite a small sum, for the consul.`,
        opts: [
          o('kept', 'Pay him now, to keep a place.', 'He has never been asked for that before. He writes it down, and what he writes is your name, and then he has to ask you what he should put after it. "Put: father of," you say', { money: -150, stress: -1 }),
          o('half', 'Buy the book that they all begin with, and learn it yourself.', 'It is about a fox. You have it by heart before the end of the month. You read it aloud, in an empty room, doing the voices', { money: -12, stress: -3 }),
          o('let', 'Tell him what you think of his six.', 'It is a fine speech. A slave in the passage stops to hear the end of it. When you are out in the street you remember that you had wanted something', { stress: 2, popularity: 1 }),
        ],
      }),
      (w) => ({
        text: `${w.child ? `Something has happened to ${w.child}. ${w.childF ? 'She' : 'He'} has come home with a torn sleeve, and will not say. It is got out of ${w.childF ? 'her' : 'him'} in the end, by the cook. It was some boys. It was about you: it was what your father did, and what he smelled of.` : 'Some boys have been singing something in the street, under your window. It has your name in it. It is about what your father did, and what he smelled of, and it rhymes.'}\n\nYou know whose boys they are. The father is a man to whom you say good morning.`,
        opts: [
          o('kept', 'Go and see the father, and tell him.', 'He goes a dark red. He had not known. He had said it himself, that is the trouble, at his own table. The next morning there are three boys at your door, in a row, scrubbed. The smallest has brought a frog, to make up for it', { stress: 2, dignitas: 2, influence: 1 }),
          o('half', 'Say what your father did, and how he did it.', 'You had never told it before. How early he got up. What he could lift. You find that you are showing how he stood. There is no more talk of sleeves', { stress: -5 }),
          o('let', 'Say that it is better to take no notice.', 'It is what your father used to say. You can hear it, as you say it, in his voice', { stress: 3 }),
        ],
      }),
      (w) => ({
        text: `${w.child ? `You have come out to look for ${w.child}, and find ${w.childF ? 'her' : 'him'} in the middle of a group of people, talking. They are the kind of people who used to make your hands sweat. ${w.childF ? 'She' : 'He'} is telling them something, and they are bending down to hear it. ${w.childF ? 'Her' : 'His'} hands do not sweat at all.\n\nThen ${w.childF ? 'she' : 'he'} sees you, at the edge of it, in your good cloak. For the space of one breath, before ${w.childF ? 'her' : 'his'} face lights up, there is something else in it. You know it very well. It is how you used to look when your own father came to fetch you.` : 'A young man has come to see you, about a place. He is nobody\'s son; he says so at once, to get it over. He has walked from Nola. He has a letter from a priest, and a clean tunic in a bag, for the interview, and he has not had anywhere to put it on.\n\nHe is very much what you were. He has even got the same way of standing, with one foot behind the other, to hide the boot.'}`,
        opts: [
          o('kept', w.child ? 'Bow, as a stranger would, and go on by.' : 'Give him the place. Ask him nothing.', w.child ? 'You are caught up before the corner. You are held by both arms and pulled back, and stood in the middle of them all. "This is my father," they are told, and it is not said quickly' : 'He stands there. "Do you not want to know who I am?" he says. "No," you say. "When you do, you can tell me"', { stress: -4, dignitas: 1 }),
          o('half', w.child ? 'Wait at the edge until it is over.' : 'Show him where he can change his tunic.', w.child ? 'It is a long time. You are not bored. You could have listened to it until dark; you did not understand one word in five' : 'He comes out in it, with the folds still sharp, as if he had come in by a different door. You both behave as if you had never met', { stress: -3 }),
          o('let', w.child ? 'Go up and tell them all about the day that the pig got in.' : 'Tell him to go back to Nola.', w.child ? 'You tell it well. They laugh till they cry, and one of them asks you to dinner. You are not looked at all the way home. "It was a good pig," is said to you at last, at the door, and you are forgiven' : 'He thanks you. He folds the tunic up again, along the same folds. You send somebody after him with money, and they come back with it', w.child ? { popularity: 2, stress: 1 } : { stress: 5 }),
        ],
      }),
    ],
    done: (w) => `You had to give in a paper, at an office.${w.child ? ` ${w.child} had come with you, to carry it.` : ''} The clerk took it and began to write. He asked the name, and was told. And he stopped, and got up, and brought out a chair.\n\n"For your father," he said. He had not looked at you at all. You sat down. It was a hard little chair with a short leg, and you would have liked to buy it.`,
    grave: ['Nobody asked. Did you notice that? The whole morning, all those people, and they came up to you and gave you their hands and they all knew whose you were', 'He would stand at the back of things, when you were young, so as not to be seen. He was not hard to see. He used to stand on his toes', 'He used to say it. "Nobody is going to ask." I do not know who had asked him. It must have been a long time ago'],
  },
};

/** Which wishes come to a man of each birth, in the order they are thought of. */
export const BY_BIRTH: Record<Background, VowKey[]> = {
  patrician: ['mask', 'land', 'own', 'home'], nobilis: ['mask', 'own', 'home', 'land'], heir: ['own', 'mask', 'home'], novus: ['first', 'child', 'own', 'named'],
  plebs: ['safe', 'named', 'first', 'child'], miles: ['land', 'named', 'safe', 'own'], socius: ['bronze', 'land', 'safe'], provincial: ['bronze', 'land', 'home'], libertus: ['cap', 'child', 'safe', 'home'],
};

/** Who asks him, and where. `his`: what the man before him wanted, and did not have. */
export function asked(w: Wish, birth: Background, camp: boolean, his: string, hot = true): string {
  if (his) return `It is ${w.steward} who asks. The two of you have been going through a dead man's things since the morning, and it has got dark, and neither of you has got up to light anything. He has a sandal in his hand. He has been holding it for some time.\n\n"He told me once what he wanted," he says. "He said ${his}." He puts the sandal down beside the other one, and makes them straight. "I dare say it is not my business. But I have to know what I am getting up for in the morning. What is it that you want?"`;
  if (camp) return 'It is the third watch, and nothing has moved out there for an hour except a fox. The man beside you on the rampart is called Tubero, for some reason to do with his head. He has a piece of cheese, and he breaks it and gives you the bigger half; and it is that, probably, that makes you answer him.\n\n"What do you want?" he asks. "After. If there is one." He wants a boat himself. He has never seen the sea. He goes on looking out at the dark, so that you need not be looked at.';
  if (birth === 'libertus') return 'The felt-maker keeps a pile of them by the door: caps of liberty, plain felt, all one size. You have come back with yours. You only had it on for the one morning, you tell him, and it is as good as new.\n\nHe turns it over, and feels the edge with his thumb. "I do not take them back," he says. "I could. Nobody ever asks me to; they keep them, or else they burn them. It is one or the other." He looks at you with some interest. "What was it you wanted?" he says. He means the cap. You find that you are telling him.';
  if (birth === 'plebs') return `${hot ? `It is too hot to sleep, and half the building is up on the roof, lying about on the tiles in rows like fish. ${w.mother ? `${w.mother} is up there too, with her feet in a bucket.` : 'Somebody has brought up a bucket, and it goes round.'}` : `There is a fire three streets off, and half the building is up on the roof to see which way it goes, in blankets, in rows like fish. ${w.mother ? `${w.mother} is up there too, with the good pan under her arm.` : 'Somebody has brought up a jug, and it goes round.'} It goes the other way.`} From here you can see right over the river. You can see the lights on the big houses, on the hill, where they have gardens${hot ? ' to be hot in' : ', and nobody on the roof'}.\n\nThe old man from the second floor has been a gladiator, or says so. He has been telling everybody what he would have done if he had been given the money instead of the wooden sword. "And you?" he asks you. "Go on. It is too dark to laugh at anybody."`;
  if (birth === 'novus') return 'You have got into conversation with a man on the steps outside the courts, while it rains. He is somebody: one can tell by how old his cloak is. He asks where you come from, and has heard of it; he had a mule from there.\n\n"May I ask you something?" he says. "I have always wanted to. One sees you people come up, every year. You are cleverer than we are. You get up earlier. You have a perfectly good house at home, and somebody who loves you there, I expect. What is it that you want?" He is not being rude. He is really looking at you, and it has not stopped raining.';
  if (!w.masks) return `${w.steward} is packing a box, and there is something in the way of the lid. It is a clay horse with three legs. You had thought it was lost.\n\n"You used to talk to it," he says. "I would hear you through the wall. You told it what you were going to have when you were a man." He holds the horse up to the light, and looks it in the face, as if it might still be asked. "I never heard what it was," he says. "I am a bit deaf on that side. What was it that you wanted?"`;
  return `It is the day for doing the masks. ${w.steward} has them down on the long table, out of their cupboards, and he goes over each one with a feather and then with a piece of silk. ${w.age >= 28 ? 'You said that you would help, and you still do the ears wrong.' : 'You have been sent to help, as you always were, and you still do the ears wrong.'}\n\n"When you were six," he says, "you asked me which of them was the best. I said, that one, with the nose. You cried." He blows some dust off the nose. "I have been in this house for forty years," he says, "and I have never known one of you to be asked what he wanted. They were all told. So I am asking."`;
}
/** He was asked before, and did not know. */
export const againAsked = (w: Wish): string => `"You said that you would tell me when you knew," says ${w.steward}. It is some years ago now. You had forgotten that you said it, and it is clear that he had not. He is mending a lamp. He does not stop.\n\n"I only thought that I would ask again," he says, "because you have been walking up and down."`;
