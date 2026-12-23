// Somebody means him harm before he is anybody (R597). In the first year of a first life one man of about his own age sets out
// to do him an injury, and has a year for it: a thing noticed, a thing done, and the day it falls. What he does in the first
// two scenes is what he has in hand on the third, and the odds there say so. What is lost is really lost.
// Three ways of it; engine/insidiae.ts plays them.
import type { Beat, Pick } from '../engine/scenae';

export interface Plot {
  /** the man; and what he says of the house */ foe: string; tale: string;
  name: string; steward: string; mother: string; friend: string;
  /** the odds on the day, with all that has been done; what a paper of his would cost; a third of the odds of finding things out */
  odds: number; sum: number; find: number;
  /** what he did before: '' if nothing */ did: (n: number) => string;
  /** the door that is shut if it falls on him, as the hint says it */ door: string;
  rome: string;
  /** he was a slave at sixteen */ freed?: boolean;
}
export type PlotId = 'fama' | 'tabula' | 'castra';
/** What each answer is worth on the day. */
export const WORTH: Record<string, number> = { look: 2, lookNo: 0, ask: 1, laugh: 0, man: 2, buy: 2, stay: 0, out: 1, burn: 1, save: 2, warn: 1, friend: 2, friendNo: 1 };
const o = (k: string, say: string, then: string, g: Pick['g']): Pick => ({ k, say, then, g });

export const PLOT_TITLES: Record<PlotId, [string, string, string]> = {
  fama: ['Something They Have Heard', 'On the Wall by the Fountain', 'Say It to My Face'],
  tabula: ['A Man Asking About You', 'Your Own Handwriting', 'The Whole of It, Today'],
  castra: ['Two Places at Once', 'Under Your Blanket', 'In Front of the Tent'],
};
/** What is told of the house, by the birth. */
export const TALES: Record<string, string> = {
  patrician: 'that your grandfather threw away his shield, and bought another on the way home', nobilis: 'that your grandfather threw away his shield, and bought another on the way home',
  heir: 'that the old man never meant you to have it, and that there was another will', novus: 'that your father sold fish, and by the short measure',
  socius: 'that your name was put on the census by a clerk who owed your uncle money', provincial: 'that your name was put on the census by a clerk who owed your uncle money',
};
export const PLOTS: Record<PlotId, (p: Plot) => [Beat, Beat, Beat]> = {
  fama: (p) => [
    {
      text: `It is only that they stop talking. You come up to the group by the steps, where you have stood every morning since you put on the toga, and there is a small gap, and then somebody says that it looks like rain. It is a clear blue day.\n\n${p.friend} walks away with you, and looks at the sky, and at last has to tell you. Somebody has been saying ${p.tale}. He says it very sorrowfully. He says that he does not believe it. ${p.friend} thinks that it is ${p.foe}. You have hardly spoken to him in your life.`,
      opts: [
        { k: 'look', say: 'Find out where he had it from, and whom he has told.', p: p.find, then: `It takes a month of dinners. He had it from nobody, he made it. He told it first to a barber. You have the barber's name now, and the day, and a man who was in the next chair with his face covered in oil, and heard it all`, g: { stress: 2 }, bad: `You ask too many people, and in the wrong order. By the end of the month everybody who had not heard it has heard it from you`, bg: { stress: 4, popularity: -2 } },
        o('ask', 'Go up to him, in front of them all, and ask him.', `"I?" says ${p.foe}. He puts his hand on your arm. "My dear fellow, I have been telling people that it is not true." He has. It is just what he has been doing. But he looks at you a little longer than he need, and you see that he had not thought you would come`, { dignitas: 1, stress: 2 }),
        o('laugh', 'Laugh. It will go away.', `You do it quite well. They laugh too. ${p.friend} does not. It does not go away; it goes to the baths, and to the theatre, and it is looking better every day`, { stress: -1 }),
      ],
    },
    {
      text: `It is in charcoal, in letters a foot high, on the wall by the fountain where your street comes out. Somebody has taken trouble over it. There is a drawing. The women with the jars have been reading it aloud to those who cannot.\n\n${p.steward} has come out with a bucket and a brush, and is standing with his back against as much of it as he can cover. "It is the whole street, ${p.name}," he says. "All the way down. They must have had a ladder."`,
      opts: [
        o('out', 'Take the brush from him, and do it yourself, in daylight.', 'It takes all morning, and most of the street comes to look. You have never washed a wall. By the end a baker is telling you how to hold the brush, and an old woman has gone for another bucket. There is a grey place there for years, and people who meet at it say, "By the clean bit"', { popularity: 4, dignitas: -1 }),
        { k: 'man', say: 'Pay for the name of the man with the ladder.', then: `He is a sign-painter, and he is rather proud of it. He had eight denarii for the street and two for the drawing. He will say who gave them to him, for twenty more, and he will say it in front of anybody you like. He asks if you noticed the shading`, g: { money: -150, stress: -1 } },
        o('stay', 'Go in, and shut the door.', `${p.mother} says that it is beneath you, and she is quite right. You sit there being above it. Through the shutter you can hear the women getting to the end, and then beginning again for somebody who has just come`, { stress: 4 }),
      ],
    },
    {
      text: `There is a dinner tonight at a house where you have never been asked before. It is the sort of house that settles what is true. ${p.foe} is on the middle couch. He has been waiting for the nuts; and now, in a pause, not loudly, he says how sorry everybody was to hear about it. It must be so very hard for you. He says what it was. He says it all.\n\nNobody drinks. The master of the house has turned his head, and is looking at you with great interest, to see what you are.`,
      opts: [
        { k: 'tell', say: p.did(0) === 'look' || p.did(1) === 'man' ? 'Tell them where it began, and who paid for it.' : 'Tell them that it is a lie, and that he made it.', p: p.odds, then: `${p.did(1) === 'man' ? 'You ask the master of the house if a sign-painter may come in. He has been in the kitchen. He stands there in his good tunic, and says it, and mentions the shading' : p.did(0) === 'look' ? 'You tell them about the barber, and the day of the month, and the man in the next chair; who, as it happens, is lying on the third couch, and puts up his hand' : 'You say it with nothing whatever to show for it, and something in how you do it is enough'}. ${p.foe} says that it was a joke. Nobody has ever been so alone on a couch with two other people on it. You are asked again; he is not`, g: { dignitas: 6, influence: 4, stress: -6 },
          bad: `It is the truth, and it sounds like a man who has been caught. "Of course," everybody says. "Of course." They are very kind. They talk to you, for the rest of the evening, about gardens. In the morning there is one ${p.door === '' ? 'door less that you can knock at' : 'door less in ' + p.rome}`, bg: { dignitas: -8, popularity: -4, influence: -5, stress: 8 } },
        o('own', 'Say that it is quite true, and tell it better than he did.', 'It is not true at all, but you give it to them: the shield, the fish, the clerk, whatever they like, with the voices. They are weeping by the end. It is a great success. It is also, from now on, what you are; you will be asked for it at dinners when you are sixty', { popularity: 3, dignitas: -5, stress: -2 }),
        o('go', 'Get up, thank your host, and go home.', `You do it with great dignity. It is a long way to the door. Behind you, before it has quite shut, somebody says something, and there is the laugh. ${p.foe} goes on to have the pears`, { dignitas: -3, influence: -4, stress: 5 }),
      ],
    },
  ],
  tabula: (p) => [
    {
      text: `The man at the oil shop tells you first. Then the man who does the shoes. Somebody has been in, a very civil young man, asking what you owe. It is not much. It is what everybody owes, a little here and there until the autumn. He did not only ask. He paid it. He took away the tablets.\n\n"I thought that it was a friend of yours," says the man at the oil shop. ${p.steward} has gone round to the others. It is the same everywhere. "It is ${p.foe}'s freedman, ${p.name}," he says. "He has got the lot. What does he want with it?"`,
      opts: [
        { k: 'look', say: 'Find out how much he has, and what he means to do.', p: p.find, then: `It comes to ${p.sum.toLocaleString('en-US')} denarii, in eleven tablets. He means to ask for all of it on one day, in public, with a witness, and he has asked somebody which day of the month you are lowest. The one he asked was your own cook. The cook is very sorry. He tells you the day`, g: { stress: 1 }, bad: `You send a boy to ask his doorkeeper. The doorkeeper gives the boy a cake, and finds out from him what you have in the house`, bg: { stress: 4 } },
        o('ask', 'Go round to his house and ask him for them.', `"But I was glad to do it," says ${p.foe}. He is charming. He has them there, on a shelf, in a row, with your name on the edges. "There is no hurry at all." He walks with you as far as the door. You notice that he is walking you round the edge of the room, as one does with a piece of furniture that one is having valued`, { stress: 2, influence: 1 }),
        o('laugh', 'Good. It is one man to pay instead of eleven.', `You feel quite cheerful about it. ${p.steward} looks at you for some time. That night you hear him going round the house with a lamp, very quietly, counting the spoons`, { stress: -1 }),
      ],
    },
    {
      text: `There is a twelfth. ${p.friend} has seen it. It is for four times the rest, it has ${p.freed ? 'a seal' : 'your seal'} on it, and it is in your handwriting. You did write it; that is what is so odd, you know the crooked M. Then you have it. ${p.freed ? 'You were sixteen, and the young men of the house had had you in after dinner, to hold the lamp. There was a game. They made you write too, and lent you a seal' : 'It was at a dinner, when you were sixteen. There was a game. Each of you wrote out what he would give for a kingdom'}.\n\n"He has kept it," says ${p.friend}. "All this time. I do not think that he knew what for."`,
      opts: [
        o('save', 'Sell what can be sold, quietly, and have the money in the house.', `It goes out by the back: the good lamps, a carpet, a horse that you were fond of. ${p.mother} takes the rings off her own hands, and says that she had been meaning to. Nobody knows. ${p.foe} asks after the horse`, { money: 120, stress: 4 }),
        { k: 'friend', say: 'Find the others who were at that dinner.', p: Math.min(0.85, p.find + 0.2), then: 'There were five of you. One is dead, and one is with the legions. The other two remember it perfectly. One of them had offered eleven elephants. He still has it somewhere. He brings it round himself, in the rain, signed and sealed, with a drawing of an elephant', g: { stress: -3, influence: 1 }, bad: 'One is dead, and one is with the legions. The third remembers the dinner, and the fish. He does not remember any writing. He says so with his eyes on the floor; and on the way out you see whose freedman is waiting for him', bg: { stress: 3 } },
        o('stay', 'It was a game. No judge in the world would hear it.', '"No," says ' + p.friend + '. "But it is not a judge that he is going to show it to"', { stress: 1 }),
      ],
    },
    {
      text: `It is the busiest hour of the day, and he has brought a table. It has been set up at the foot of the steps, with the twelve tablets on it in a row, and there is a witness, and two friends of his, and by now a good many other people. ${p.foe} is sitting behind it with his hands folded. He looks grieved.\n\n"I hate to do this," he says, so that it carries. "But I hear such things. It is ${(p.sum * 5).toLocaleString('en-US')} denarii altogether. I am afraid that it will have to be today."`,
      opts: [
        { k: 'tell', say: p.did(1) === 'friend' ? 'Send for the elephants.' : p.did(1) === 'save' ? 'Put it on the table, for the eleven, and ask him to read out the twelfth.' : 'Ask him to read out the twelfth, from the beginning.', p: p.odds, then: `He has to read it. "I, ${p.name}, being king of Egypt," he begins; and stops. "Go on," says somebody. ${p.did(1) === 'friend' ? 'Then the elephants come, and are handed round.' : ''} He has to go on to the end, with a table in front of him. They are standing on the steps by now to hear. He never does get the other eleven off the table; a boy brings them round to your house in the evening, in a bag, marked paid`, g: { popularity: 6, dignitas: 4, stress: -7 },
          bad: `He does not read it. He turns it to the people, with his thumb over the beginning, and lets them see the seal. It is a very good thumb. You pay. You sign for what you cannot pay. Going home, you find that you are walking close to the wall`, bg: { money: -p.sum, dignitas: -7, influence: -4, stress: 8 } },
        { k: 'pay', say: 'Pay the eleven, today, to the last coin, and the twelfth in instalments.', then: `It is done in front of everybody, and it takes two hours, for you make him count it. He has to take the copper. "I am sorry about this," he says, under his breath, and you see that it is so, he had wanted something else, he had wanted you to ask him`, g: { money: -Math.round(p.sum * 0.6), dignitas: -1, stress: 3 } },
        o('ask2', 'Ask him, quietly, what he really wants.', `He tells you. It is a small thing. You are to say something for him, now and then, when he asks for it, and stand near him at the theatre. He gives you back one tablet, to be going on with. Eleven are left. You stand near him at the theatre for years`, { influence: -7, dignitas: -4, stress: 4 }),
      ],
    },
  ],
  castra: (p) => [
    {
      text: `The centurion has asked you where you were on the ninth. You were asleep. "That is not what I have," he says. He has got it written down. He does not say who wrote it. On the seventh, it seems, you were late on the wall, and on the fourth there was a strap missing. You have never been late on the wall.\n\n"There is a fellow called Afer," says ${p.friend}, afterwards, scraping a pot. "In the next lot along. He had his name down for the place that they gave to you."`,
      opts: [
        { k: 'look', say: 'Find out who saw you, on each of the nights.', p: p.find, then: 'It is the dullest work in the world. But there is always somebody awake: a man with a tooth, a man with a goat. By the end of the month you have the ninth, the seventh and the fourth, with a name against each, and a mark, for two of them cannot write', g: { stress: 1 }, bad: 'You go from fire to fire asking who saw you asleep. It does you no good. By the end of it there are men who did not know that you had been anywhere, and now wonder where it was', bg: { stress: 3, regard: -3 } },
        o('ask', 'Go along and ask Afer.', 'He is oiling something. "Me?" he says. He is a big fair man with a soft voice. "I never said a thing, mate. I only told him that I was worried about you." He goes on oiling. His hands are quite steady. But he has moved round to have the fire between you', { stress: 1, bond: 2 }),
        o('laugh', 'Leave it. They will see for themselves how you do your work.', 'You do it very well, and somebody sees it, and writes it down as something else', { stress: 1 }),
      ],
    },
    {
      text: `It is a silver cup. It belongs to the centurion; it is the one that he was given at the siege, and he will drink out of nothing else. You know it by the dent. You have just found it with your foot, at the bottom of your own blankets.\n\n${p.friend} is looking at it over your shoulder. Neither of you says anything. It is an hour until they call the watch. Somewhere along the row a man has begun to say, rather loudly, that he hopes nobody has lost anything.`,
      opts: [
        o('burn', 'Bury it, now, under the fire.', 'You move the fire, and dig, and put it back, and are sitting there stirring a pot when they come. They have everything out. They have the blankets out, the boots, the meal. Afer is with them. He goes straight to the blankets, and that is noticed, by one man at least. You eat over that cup for a month', { stress: 5 }),
        { k: 'save', say: 'Take it to the centurion yourself, and tell him where it was.', then: 'He is in bed. He looks at it, and at you, for some time. "In whose blankets?" he says. "Mine." "Then either you are a great fool," he says, "or somebody is." He drinks some water out of it. "Go to bed." He has not said which', g: { stress: 2, regard: 4 } },
        o('warn', `Tell ${p.friend} to say that he put it there, for a joke.`, `He does it. He does it very badly, and they give him ten days of the ditch. He says that he does not mind, it was a good joke. He is a long time forgiving you the ditch, and you are a long time forgiving yourself`, { bond: -8, stress: 2 }),
      ],
    },
    {
      text: `They have you out in front of the tent, in the wind, with your belt off. The whole century is there. The tribune has ridden over for it. He has the paper: the ninth, the seventh, the fourth, the cup. ${p.did(1) === 'save' ? 'The centurion stands beside him, with a wooden face.' : 'The centurion is looking at you as if he had lost something else.'}\n\nAfer has been called, and speaks, in that soft voice. It gives him no pleasure. He says it all without a slip. "Well?" says the tribune. He would like his dinner. "What have you got to say to that?"`,
      opts: [
        { k: 'tell', say: p.did(0) === 'look' ? 'Call the man with the tooth, and the man with the goat.' : 'Ask Afer how he knew which blankets.', p: p.odds, then: `${p.did(0) === 'look' ? 'They come out, one after the other, with their marks. The goat comes too' : '"Which blankets?" you say. "There were eight of us." He opens his mouth. It is the first time that he has had to think'}. It is so quiet that you can hear the ropes. The tribune is not a stupid man, only a hungry one. He folds up the paper. It is Afer who has his belt taken off; and somebody hands you yours, and it is the centurion`, g: { regard: 12, bond: 8, dignitas: 2, stress: -6 },
          bad: 'He has an answer. He has had a year to think of it. They do not hit you very hard, as these things go. It is the pay, after that, and barley instead of wheat, and standing outside the tent all day in your tunic without a belt, where everybody goes by. Afer goes by. He nods', bg: { regard: -14, health: -6, money: -Math.min(60, Math.round(p.sum / 10)), stress: 8 } },
        o('own', 'Say that you did it.', 'It is the quickest way. The tribune is relieved. You get the vine-stick, and a month of ditches, and it is over; and it is only at night, sometimes, that you hear yourself saying it. Afer cannot look at you. That is something that you had not expected', { regard: -7, health: -3, stress: 2 }),
        o('fight', 'Hit him.', 'It is a very good one. He sits down. It has proved nothing at all, and it takes four men to hold you. You are told what that costs, and it does. But the century gives you half its bread that night, and nobody ever does learn who has let down the ropes of Afer\'s tent', { regard: -9, bond: 10, health: -4, stress: -4 }),
      ],
    },
  ],
};
