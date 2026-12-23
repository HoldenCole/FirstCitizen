// Midsummer at each post of a soldier's season (R608): two further things that may happen to a man there, beside the one
// scene each post had (engine/season.ts `moments`), so that a second and a third year with the scouts is not the first one
// over again. All of it is invented; the work itself is in the books on the army (Vegetius 1.21–25 and 3.6–8, Polybius 6.33–39).
import type { Beat } from '../engine/scenae';

export interface Midsummer extends Beat { role: 'line' | 'scouts' | 'engineers' | 'guard' | 'supply'; title: string; image: string }

export const MIDSUMMER: Record<string, Midsummer> = {
  moment_ditch: {
    role: 'line', title: 'A Foot Short', image: '🏕',
    text: 'Every night you dig a ditch round a camp, and every morning you fill it in and walk away from it. Tonight the measuring rod has come round, and your ten feet of ditch are a foot too shallow. It is dark. The rest of the tent has already got its boots off.\n\n"Whose is this?" says the man with the rod.\n\nIt was your neighbour\'s end. He has had a fever for three days, and has told nobody but you.',
    opts: [
      { say: '"Mine."', then: 'You dig till the second watch, by yourself, with the man holding the lamp and yawning. A while after midnight there is another spade beside yours, and then three. Nobody says anything about it, then or later. The ditch is a foot too deep.', g: { bond: 9, health: -2 } },
      { say: 'Say that the rod is wrong.', then: 'He lays it against your own spear, which you have cut a hand short yourself to make it lighter, and so it seems that he is wrong. He scratches his head. He goes away to measure his rod.', p: 0.5, g: { bond: 5, regard: 1 }, bad: 'He lays it against your spear, and your spear is a hand too short. Now he has two things to write down.', bg: { regard: -5, stress: 3 } },
      { say: 'Tell him who dug it, and that he is ill.', then: 'They take him to the hospital tent, which is where he did not want to go. He is well again in nine days. He thanks you for it, in a way: he says that you were quite right.', g: { regard: 4, bond: -4 } },
    ],
  },
  moment_water: {
    role: 'line', title: 'The Well at Noon', image: '💧',
    text: 'Four hours of marching without a stop, and at noon there is a farm with a well. The order is to keep the ranks. Every head in the column has turned to look at it, like corn in a wind.\n\nThere is a woman at the well. She is drawing up a bucket, and she takes a long time about it, and she sets it down at the side of the road and goes in and shuts her door.',
    opts: [
      { say: 'Fall out and drink.', then: 'It is so cold that it hurts your teeth. You get the vine stick across your back for it, twice, and you would do it again. You carry a helmet of it back to the others.', g: { health: 1, bond: 5, regard: -5 } },
      { say: 'Keep your place, and look at the neck of the man in front.', then: 'You know that neck by now better than you know your brother\'s face. In the evening the tribune says that yours was the only century that did not break. It had not occurred to you that anyone was counting.', g: { regard: 5, health: -1 } },
      { say: 'Ask the centurion, out loud, for leave to pay the woman for her bucket.', then: 'He looks at you, and at the bucket. It is a matter of the army\'s good name, you tell him. "One man," he says, "with all the flasks." It takes you two journeys, and you leave a coin on the step.', p: 0.6, g: { money: -1, bond: 8, regard: 2 }, bad: '"Is it a market day?" says the centurion. You carry his pack as well until sunset, to think about commerce.', bg: { stress: 4, health: -1, bond: 2 } },
    ],
  },
  moment_boy: {
    role: 'scouts', title: 'The Boy in the Thorn Bush', image: '🌿',
    text: 'You are lying on your stomach above a ford, and you have been there since before it was light. So has somebody else. He is in a thorn bush, about four paces off. He is ten or eleven, with a sling, and he is watching the same ford for the other side.\n\nHe has seen you too. He must have been there longer than you, because he has a scratch on his face that has had time to dry.\n\nNeither of you can move without being seen from the ford.',
    opts: [
      { say: 'Push your bread across to him.', then: 'He looks at it for a long time, and eats it. At noon he holds up four fingers, twice, and points to the wood, and that is forty horsemen that nobody knew about. Then he slides away backwards down the bank. He has left you the crust.', p: 0.55, g: { regard: 6, stress: -2 }, bad: 'He eats it. Then he puts two fingers in his mouth and whistles, and the whole wood gets up. You had not known that a man could ride so fast lying down.', bg: { regard: -2, stress: 6 } },
      { say: 'Lie still all day.', then: 'So does he. It is the longest day of your life, and by the end of it you know each other rather well. When it is dark you go your way, and you hear him going his. He sneezes. You had been wanting to since the morning.', g: { regard: 2, health: -1 } },
      { say: 'Take him with you when it is dark.', then: 'He bites. In the camp they ask him questions, and he tells them a great deal, and all of it is lies, as they find out in the course of the week. Someone gives him a pony to look after. In the autumn he and the pony are gone.', g: { regard: 4, stress: 4 } },
    ],
  },
  moment_track: {
    role: 'scouts', title: 'Which of the Two', image: '🐎',
    text: 'The track divides. The officer wants to know which of the two they took, and he is asking you, because yesterday you said something clever about dung.\n\nTo the left the grass is trodden flat, broad and plain, like a road to market. To the right there is one hoof print, and a snapped twig, and a place where somebody has taken the trouble to put the leaves back.\n\nThere are six thousand men behind you, and they will go where you point.',
    opts: [
      { say: 'Point to the right.', then: 'Nobody puts leaves back for the sake of the leaves. You come on their camp in the evening, with the pots still on the fire. The officer tells the general that he had a feeling about it.', p: 0.65, g: { regard: 8 }, bad: 'They had put the leaves back so well because they were hoping for somebody clever. Six thousand men walk nine miles up a valley, and then they walk nine miles down it.', bg: { regard: -6, stress: 5 } },
      { say: 'Point to the left.', then: 'It is a road to market. The market is very pleased with six thousand customers. But you have not lost a man, and there were cherries, and the officer has forgotten by the morning whose idea it was.', g: { bond: 4, regard: -1 } },
      { say: 'Say that you do not know, and ask for an hour.', then: 'You go up the one on foot, and your friend goes up the other. In an hour you know. It is a smaller thing than being clever, and the officer begins to send for you by name.', g: { regard: 4, health: -1 } },
    ],
  },
  moment_bridge: {
    role: 'engineers', title: 'The Bridge at Dusk', image: '🏗',
    text: 'The bridge is finished. It is made of boats and doors and somebody\'s barn, and it looks it. The general has asked whether it will carry the baggage tonight, and the chief engineer has said yes, and then he has gone behind a cart to be sick.\n\nHe comes back wiping his mouth. "It wants another night for the ropes to take up," he says to you quietly. "But I have said it now."',
    opts: [
      { say: 'Walk across it first yourself, with the heaviest mule.', then: 'It gives under you like a bed. In the middle the mule stops, and thinks. You talk to it about its mother. Then it walks off the other end as if it had been a street, and the whole army behind you lets out its breath.', p: 0.7, g: { regard: 8, bond: 4 }, bad: 'The third boat goes, and the mule and you go with it. It turns out that the mule can swim, and that you can hold on to a mule. The bridge will need another night.', bg: { health: -6, regard: 3 } },
      { say: 'Tell the general that it wants another night.', then: '"Then why did he say yes?" says the general. You say that it is a hard thing to say to a general. He looks at you, and then he orders supper. The chief engineer does not speak to you for a week. After that he teaches you everything he knows about ropes.', g: { regard: 3, stress: 3 } },
      { say: 'Wet the ropes, and say nothing.', then: 'You learned it from a ferryman: wet rope is short rope. You are at it with buckets till the first wagon comes. It holds. Nobody ever knows that there was anything to hold.', g: { health: -1, stress: 2, bond: 3 } },
    ],
  },
  moment_shot: {
    role: 'engineers', title: 'Something Written on the Stones', image: '🪨',
    text: 'You are casting lead for the slingers, and the man next to you has cut a word into the mould, so that every bullet will have it on. It is what armies do. The word is a rude one, and it is about the enemy\'s general.\n\nHe is very proud of it. He asks what you are going to put on yours. You have a new mould, and a sharp point, and room for about six letters.',
    opts: [
      { say: '"Catch."', then: 'It goes round the whole line in an evening. The next day one comes back over the wall, one of yours, and somebody on the other side has scratched on it: "Again." You keep that one.', g: { bond: 6, stress: -4 } },
      { say: 'The number of the legion.', then: 'It is correct, and the tribune says so. For a hundred years afterwards farmers will turn them up with the plough and know who was here. Nobody will ever know who wrote the other one, but they will laugh.', g: { regard: 4 } },
      { say: 'Your own name.', then: 'Your name goes over a wall four hundred times. It is a strange thing to think about at night. Somewhere in there it has hit somebody.', g: { stress: 3, popularity: 1 } },
    ],
  },
  moment_dream: {
    role: 'guard', title: 'The General\'s Dream', image: '🌙',
    text: 'He has called out in his sleep, and you have gone in with your sword drawn. There is nobody there. He is sitting on the edge of the bed in his shirt, with his feet on the ground, and he looks like somebody\'s uncle.\n\n"I dreamed that I had the watchword wrong," says the general. "I gave it to them, and they did not know it, and they would not let me in."\n\nHe asks you not to mention it. Then he asks you what tomorrow\'s word ought to be.',
    opts: [
      { say: 'Give him the name of his little daughter.', then: 'He told you it once himself, and has forgotten that he did. He says nothing. But it is the word in the morning, and all day long eight thousand men say it to each other at the gates.', g: { regard: 7, stress: -2 } },
      { say: '"Victory", as usual.', then: '"As usual," says the general. He seems relieved. He goes back to sleep at once, and you stand outside till it is light, wondering who else had it wrong.', g: { regard: 2 } },
      { say: 'Tell him that you have the same dream.', then: 'You have not, but you do from that night on. "Really?" he says. He moves up, and you sit down on the edge of the bed. You talk till it is light, two men who are not going to be let in.', p: 0.65, g: { regard: 10, stress: 2 }, bad: 'He looks at you, and he is a general again. "Then heaven help the camp," he says. "Get out."', bg: { regard: -3, stress: 4 } },
    ],
  },
  moment_gift: {
    role: 'guard', title: 'The Basket', image: '🧺',
    text: 'A deputation from the town has come and gone, and they have left the general a basket: honey, a cheese, figs, a small pot of something. He has eaten nothing since the morning. He is looking at the figs.\n\nIt may be that they are grateful. Last week you burned their mill.\n\n"Well?" says the general. "You are the guard." It is a joke, more or less. He is waiting, and so are the tribunes.',
    opts: [
      { say: 'Eat a fig.', then: 'It is the best fig that you have ever had. Everybody watches you for the time it takes to walk round the camp. Nothing happens, except that you now want another. The general gives you the basket. "You paid for it," he says.', p: 0.85, g: { regard: 8, health: 1 }, bad: 'It is only that the figs were old. But you are extremely ill, for two days, and the whole camp believes that you have saved the general\'s life. You do not feel able to put them right.', bg: { regard: 12, health: -8 } },
      { say: 'Give the first one to the man who brought it.', then: 'You run after him. He is an old man, and he eats a fig, and a piece of the cheese, and tastes the honey, and asks whether there is any bread. He stays for supper. It was gratitude, or at any rate it was hunger.', g: { regard: 5, popularity: 1 } },
      { say: 'Bury the whole of it behind the tents.', then: 'It is quite right, and the general says so, rather shortly. The dogs dig it up in the night. They are all perfectly well in the morning. Everybody has seen them.', g: { regard: 1, stress: 3 } },
    ],
  },
  moment_mules: {
    role: 'supply', title: 'Two Hundred and Eleven Mules', image: '🧾',
    text: 'The book says two hundred and eleven mules. You have counted them three times, up the lines and down again, and there are a hundred and ninety-four.\n\nThe man who had the book before you signed for them. So did the man before him. It seems that for some years now the army has been buying barley for seventeen mules that do not exist, and that somebody has been eating very well.\n\nAt the foot of the page there is a space for your name.',
    opts: [
      { say: 'Write a hundred and ninety-four, and sign it.', then: 'There is a great deal of trouble. Four people come to see you, one after another, each of them friendlier than the last. But the number stands. You sleep with the book under your head until the autumn.', g: { regard: 8, bond: -3, stress: 5 } },
      { say: 'Sign for two hundred and eleven.', then: 'You are the third man to do it, and you find that it gets easier towards the end of your name. There is a purse in your blanket that night. It smells of barley.', g: { money: 90, stress: 5 } },
      { say: 'Lose seventeen mules in the river, on paper.', then: 'It is a bad crossing, and it is a pity about the mules. Now the book is right, and nobody has been called a thief. The quartermaster reads it through and looks at you with a kind of awe.', p: 0.7, g: { regard: 5, influence: 2 }, bad: 'The auditor asks which river. There has been no river since the spring.', bg: { regard: -8, stress: 6 } },
    ],
  },
  moment_boots: {
    role: 'supply', title: 'All for the Left Foot', image: '📦',
    text: 'The boots have come. You have been writing for them since the winter, and there are six hundred, new and well nailed, smelling of the tannery. You open the first sack, and the second, and then you open all of them.\n\nThey are all for the left foot.\n\nThe carter has a paper, and the paper says: six hundred boots. Somewhere there is another legion, and another man like you, and he has just opened his last sack.',
    opts: [
      { say: 'Find the other legion.', then: 'It takes you eleven days, three letters and a mule, and it is two rivers away. The other man comes out to meet you with a right boot in his hand. He has been crying, he says, or laughing, he could not tell which. You are friends for life.', g: { regard: 6, influence: 2, health: -1 } },
      { say: 'Give them out as they are.', then: 'For a month the whole legion walks a little to the right. It gets into the songs. The enemy, who have been watching your tracks, are said to be extremely puzzled.', g: { popularity: 2, bond: 4, regard: -5 } },
      { say: 'Have the cobblers turn three hundred of them.', then: 'It can be done, with steam and bad language. They are not good boots, but there are two of them to each man. The cobblers send you their account.', g: { money: -40, regard: 5, bond: 2 } },
    ],
  },
};
