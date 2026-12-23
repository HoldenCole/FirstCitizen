// The first two years of an heir (R545): what nobody has to go through but a man who has just been left a house. An enemy
// of the old man tries him; there is a thing in the desk; the freedman who knew him better says so; and there is the one
// who had expected more. The house's own memory (what was said at the grave) is told to the scenes by engine/heres.ts.
import type { Beat } from '../engine/scenae';

export interface HeirTold {
  /** the dead man: "your father", or his name; the steward; the one the scene is about */
  old: string; steward: string;
  who: string; f: boolean; tie: string;
  /** what the enemy said at the grave, and how it was answered: true, sorry, reasons, out */
  answered: string;
  /** which of the things is in the drawer */
  v: number;
  /** on his first morning (data/heresMane.ts): what he made of the old man (loved, feared, unknown), and whether he keeps his ways (keep, change, wait) */
  thought?: string; way?: string;
}
export const HEIR_ORDER = ['foe', 'desk', 'knew', 'sib'] as const;
export type HeirScene = (typeof HEIR_ORDER)[number];
export const HEIR_TITLES: Record<HeirScene, string> = { foe: 'A Man Comes to See What You Are', desk: 'The Bottom Drawer', knew: 'That Is Not How He Did It', sib: 'The Other One' };

const by = (t: HeirTold): string => (t.way === 'change' ? 'You had told them all, on the first morning, that things were going to be done in another way.' : t.way === 'keep' ? 'You had told them all, on the first morning, that everything would go on as it was.' : 'You had never told them, one way or the other, how it was going to be.');
const he = (t: HeirTold): string => (t.f ? 'she' : 'he'), He = (t: HeirTold): string => (t.f ? 'She' : 'He'), cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
/** The same four matters, told to the heirs who come after: a house does not hear one of them twice (R710). The first of each is HEIR_SCENES. */
export const HEIR_MORE: Partial<Record<HeirScene, ((t: HeirTold) => Beat)[]>> = {
  foe: [
    (t) => ({
      text: `${t.who} has asked you to dinner. In all the years nobody of your house has been asked there. The lamps are silver. You are given the best place, and the best of the fish, and ${he(t)} is charming; and all the guests, one sees by and by, are people who had to do with ${t.old}, and lost by it.\n\n"We are all friends here," says ${t.who}, over the nuts. "I should so like you to tell us what he was really like." It goes quiet. Eleven people have put down their cups.`,
      opts: [
        { say: 'Tell them something that he did for a man who is at this table.', then: `You had it from ${t.steward}. The man at the end has gone red to the ears. "It is true," he says. "I never told anybody. I thought that he would." The dinner breaks up early, and in quite good order`, g: { influence: 2, op: -2, clients: 1 }, k: 'deed' },
        { say: 'Tell them that he snored.', p: 0.6, then: 'You do the snore. It has three parts. They are waiting for a knife, and it is a snore; and somebody begins to laugh who had not meant to. You are asked again, and you do not go', g: { popularity: 1, stress: -3, op: 3 }, bad: 'You do the snore. Nobody laughs. "How very natural," says your host. You hear it done all over the city for a month, and it is a snore no longer, it is you', bg: { dignitas: -2, stress: 3 }, k: 'snore' },
        { say: 'Get up, and thank your host for the fish.', then: 'You walk the whole length of the room. Behind you there is not a sound, until someone sets a cup down, and another gets to his feet as well, and goes out with you. You had never spoken to him before', g: { dignitas: 2, op: -5 }, k: 'left' },
      ],
    }),
    (t) => ({
      text: `It is a very small thing. ${cap(t.who)} has let it be known that ${he(t)} means to take your seat at the theatre; that is to say, the good place by the pillar, which this house has had since before anybody can remember, and which is not written down anywhere. "I took it that the young man would not be wanting it," ${he(t)} is supposed to have said.\n\nNow there is a cushion on it. It is a green cushion. You are standing there, before the play, with your own cushion under your arm, and four hundred people have left off eating.`,
      opts: [
        { say: 'Sit down on it.', then: 'It is a very comfortable cushion. You send it back the next day, with your thanks, washed. It is the washing that is talked about', g: { popularity: 2, op: -4, stress: 1 }, k: 'sat' },
        { say: 'Hand the cushion up to an old woman in the top row, and sit down.', then: 'It goes up from hand to hand, forty rows. One can follow it by the cheering. She has it still. She says that it was sent to her by a prince', g: { popularity: 3, op: -7, dignitas: 1 }, k: 'up' },
        { say: 'Sit somewhere else.', then: `The other place has a draught, and one sees only half of the stage. "That was well-bred of him," says ${t.who}, in a voice that is made to carry. By the winter ${he(t)} has your table at the baths as well`, g: { op: 3, influence: -2, stress: 2 }, k: 'moved' },
      ],
    }),
    (t) => ({
      text: `${t.who} has come to your door in person, and has brought back a spade. It is an old spade, with your house's mark on the handle. "I borrowed it from ${t.old}," ${he(t)} says, "nineteen years ago. We had words the week after, and one could not very well return it then." ${He(t)} is holding it out to you by the wrong end.\n\n"I did not like him," says ${t.who}. "I should be lying to you if I said that. I have got used to not liking him. One gets up in the morning, and it is something to go on with." There is clean earth on the blade. It has been in use.`,
      opts: [
        { say: 'Take the spade, and ask what the words were about.', then: `It was about whether a certain horse had been grey. "It was grey," says ${t.who}. You happen to know that horse. It was white. You say that it may very well have been grey`, g: { op: 14, stress: -2 }, k: 'horse' },
        { say: '"Keep it. You have been digging with it for longer than we did."', then: `${He(t)} looks at the spade. "That is so," ${he(t)} says. It goes home again over the shoulder. There is a basket of turnips on your step in the autumn, with no name on it`, g: { op: 10, popularity: 1 }, k: 'keep' },
        { say: 'Take it, and shut the door.', then: `So that is settled. You can see through the crack that ${he(t)} stands there for some time. Afterwards ${he(t)} has a new spade, and does not like you; one can tell that it is a help`, g: { op: -6, dignitas: 1, stress: 1 }, k: 'shut' },
      ],
    }),
  ],
  knew: [
    (t) => ({
      text: `${by(t)} Now the cook has given notice, as far as a cook can. He has put his ladle down upon your desk. "Every man to his own taste," says he. "The old master had his egg hard. I have done a hard egg every morning since the year of the floods. This morning it came back." He is a big man, and there is a tremble in him. "It was hard," says the cook. "I tried it."\n\nYou do not like a hard egg. You had never said so to a soul. You had only left it.`,
      opts: [
        { say: 'Eat the egg.', then: 'It is like eating a candle. He watches it go down. You eat a hard egg every day of your life from that morning; and long after he is dead you are asked why, and you find that you have come to like them', g: { stress: 2, bent: 'kind' }, k: 'egg' },
        { say: 'Tell him how you like yours.', then: '"Soft?" he says. "Soft. Well." He takes back the ladle. For a week it is raw; and then one morning it is right, and he is standing behind the door to see your face', g: { stress: -3, bent: 'frank' }, k: 'soft' },
        { say: 'Say that you would like no egg at all.', then: 'It has never been said in that kitchen. He goes about for days with nothing to do between the first hour and the second. Then he takes to baking, and the whole street puts on flesh', g: { popularity: 1, stress: -1 }, k: 'none' },
      ],
    }),
    (t) => ({
      text: `${t.steward} has been keeping a list. You find it by accident, under the lamp. It is headed "New", and it goes down by days. "Walks up the stairs two at a time. Does not say what the letter is about. Laughed in the study." There is a second column, and that is headed "Old", and there is much less in it. "Would have asked after my knee," it says.\n\n${by(t)} He comes in while you have it in your hand. He does not snatch at it. "It is so as to learn you," says ${t.steward}. "I had the other one by heart."`,
      opts: [
        { say: 'Ask after his knee.', then: 'It is bad when the wind is in the east. You are told a good deal about it. Next day there is a new line on the list, on the left-hand side, and he has left it where you will see it', g: { stress: -4, bent: 'kind' }, k: 'knee' },
        { say: 'Take the pen, and add to it yourself.', then: 'You put: "Is afraid of the big dog. Cannot do sums before noon. Is glad that you are here." He reads it, and folds it very small. You do not see the list again', g: { stress: -5, bent: 'frank' }, k: 'added' },
        { say: 'Tell him to burn it.', then: 'He does burn it. He knows it all by now. He never again hands you an account before noon', g: { dignitas: 1, stress: 1, bent: 'close' }, k: 'burn' },
      ],
    }),
    (t) => ({
      text: `The dog does not know. Every evening, at the hour when ${t.old} used to come home, he gets up from the mat, and goes and stands in front of the door. He is an old dog, and it takes him some time. When you come in he looks behind you, to see who else there is.\n\n"It would be a kindness to shut him in the yard," says ${t.steward}. "People see it. It puts them off." ${t.thought === 'feared' ? 'You had been afraid of that step on the stones yourself, and had known the hour as well as the dog does.' : t.thought === 'loved' ? 'You know how he feels. You have done it yourself, more or less, all this winter.' : 'He knew something about the man that you never got to know, it seems, and he cannot tell you what it was.'}`,
      opts: [
        { say: 'Go out by the back, each evening, and come in at that hour.', then: 'He looks behind you. There is nobody. He looks at you. It goes on so until the spring; and one evening he does not look behind you, and you have to sit down on the step', g: { stress: -6 }, k: 'hour' },
        { say: 'Let him stand there.', then: 'The callers walk round him. It does put them off. There is one of them, though, a hard man, a dealer in hides, who has never given a penny of credit; and he bends down every evening, when he thinks that it is not noticed, and tells the dog that he is late today', g: { clients: 1, stress: -1 }, k: 'stand' },
        { say: 'Shut him in the yard.', then: 'He does it from the yard. He stands there with his nose to the wall. One cannot see it from the hall, and everybody knows it', g: { influence: 1, stress: 3 }, k: 'yard' },
      ],
    }),
  ],
  sib: [
    (t) => ({
      text: `Your ${t.tie} has not been to the house since the ninth day. So you go. It is a pleasant place. And there on the wall of the dining-room, which one has to pass, is ${t.old}'s big hat, on a nail, that you have been looking for everywhere.\n\n"I was going to tell you," says ${t.who}. "I went out with it on. I was half-way home before I noticed. Then I thought: well, I shall keep it for one night." It has been dusted. "You have the house," ${he(t)} says. "You have the ring, and the chair, and the drains. I have a hat."`,
      opts: [
        { say: 'Try it on.', then: 'It comes down over your ears. It did not fit either of you. You take turns, and by the end of the evening it is on the dog, or on the lamp, and nobody can remember what was so hard about coming', g: { op: 12, stress: -5 }, k: 'tried' },
        { say: '"It is yours. He would have lost it by now."', then: `"He lost four," says ${t.who}. It is remembered on both sides which four, and where. You are given a good dinner, and see the hat again each time that you come, on its nail; and you come rather often`, g: { op: 10, stress: -2 }, k: 'yours' },
        { say: 'Say that it goes with the house.', then: `It is taken down from the nail. There is a round place where it was. "Of course," says ${t.who}. You carry it home through the streets, since one cannot very well put it on`, g: { op: -12, stress: 3 }, k: 'house' },
      ],
    }),
    (t) => ({
      text: `${t.who} has been telling people that it was a mistake. There was another will: that is the story. It was made in the last winter, and ${t.old} had read it out to somebody, and in it the two of you had been the other way about. "I do not say that anyone hid it," your ${t.tie} says, at dinners. "I only say that he could not find his own feet, that winter, let alone a seal."\n\nNow ${he(t)} is here, and says it to you. ${He(t)} is quite white. It has got larger in the telling; one can see that ${he(t)} did not mean it to have got as far as your door. "Is it true?" says ${t.who}. "I have said it so often that I no longer know."`,
      opts: [
        { say: 'Turn out the whole study, the two of you together.', then: 'It takes a night. You find eleven left-hand gloves, and a map. There is no other will. There is an old slate, though, with both of your heights on it, year by year, and in the last year somebody had stood on a book', g: { op: 14, stress: -2, money: -10 }, k: 'search' },
        { say: '"What did it say?"', then: `So you are told. It is a very good will. You had the farm in it, and the view. It is only when ${he(t)} comes to the end that ${he(t)} hears it. "I should have been no good at it," says your ${t.tie}. "I should have liked to be asked"`, g: { op: 10, stress: 1 }, k: 'told' },
        { say: '"It is not true, and you will stop saying it."', then: 'It stops. You had not raised your voice. It was his voice, in fact, and it came out quite ready; and you both heard it, and looked round', g: { op: -8, dignitas: 2, stress: 2 }, k: 'stop' },
      ],
    }),
    (t) => ({
      text: `There is one thing that the will had left out, and it is the grave. Somebody has to go, on the days, with the wine and the violets, and see that no one has been drying washing on it. You had each of you thought that the other was doing it. So you meet there, on a wet afternoon, five months late, from two sides; and there is somebody's washing.\n\n"I thought that you," says your ${t.tie}. "I thought that you," you say. ${t.who} has brought violets, and so have you. They are from the same stall. There is one shirt on ${t.old}, and a row of small socks.`,
      opts: [
        { say: 'Take the washing down, and fold it, together.', then: `You do it as you were both taught, corners first, walking towards each other. A woman comes running up, with her apron over her head, and stops. "He never minded," she tells you. "I ask him every time"`, g: { op: 12, stress: -4 }, k: 'fold' },
        { say: 'Agree upon who goes on which days.', then: `You draw it up on the back of the bill for the violets. You are to have the odd months. In the third of them you find that somebody has been there already; and in the fourth, which is not yours, you go`, g: { op: 8, stress: -1 }, k: 'days' },
        { say: 'Say that it should have been somebody\'s business to tell you.', then: `"Whose?" says ${t.who}. There are only the two of you. You stand there with your violets until it is really quite dark`, g: { op: -7, stress: 3 }, k: 'whose' },
      ],
    }),
  ],
};
export const HEIR_MORE_TITLES: Partial<Record<HeirScene, string[]>> = { foe: ['Asked to Dinner', 'The Green Cushion', 'A Spade Comes Home'], knew: ['The Egg', 'A List, With Two Columns', 'The Hour of the Dog'], sib: ['The Hat', 'The Other Will', 'Washing'] };

export const HEIR_SCENES: Record<HeirScene, (t: HeirTold) => Beat> = {
  foe: (t) => ({
    text: `${t.who} stops you in the Forum, where it is widest, and there are thirty people about before ${t.f ? 'she' : 'he'} has got to the end of saying how sorry ${t.f ? 'she' : 'he'} is. ${t.answered === 'true' ? 'You told the truth at the grave, before everybody, and it has been thought about since; one can see that.' : t.answered === 'out' ? 'The last thing that you said to each other was "Get out," and it was you who said it.' : `There was no love between that house and ${t.old}.`}\n\n"There was a small matter of a wall," ${t.f ? 'she' : 'he'} says. "${t.old.charAt(0).toUpperCase()}${t.old.slice(1)} had given me his word that it should come down. A yard or so. He was going to see to it this spring." It is said very easily. ${t.steward}, behind you, has stopped breathing. There was never any such word. Everyone there is looking at you, to see how much of a head the house has.`,
    opts: [
      { say: '"Then you will have it in his hand. Bring it to me tomorrow."', then: `There is a pause, about a yard long. "It was a word," ${t.f ? 'she' : 'he'} says, "between men." You say that you are sure it was, and that you will look for it too. Nobody ever does find it. The wall stands`, g: { influence: 1, op: -3, stress: 1 }, k: 'hand' },
      { say: 'Laugh, and take the arm that is held out to you.', p: t.answered === 'true' ? 0.75 : 0.5, then: `You say that ${t.old} gave away a yard of that wall every year at the Saturnalia, and took it back at the new year. It is not true either. The thirty people like it, and ${t.who} is obliged to like it too`, g: { popularity: 1, op: 4, stress: -2 }, bad: 'You laugh, and it comes out a good deal higher than you had meant, and it goes on by itself for a moment after you have stopped. They are very kind about it. It is all over the city by dinner', bg: { influence: -1, stress: 3 }, k: 'laughed' },
      { say: 'Give up the yard.', then: `It is a small matter, after all. The masons come on the Kalends. In the same month a cousin remembers that he was promised a mule, and a man whom you have never seen remembers a field`, g: { op: 6, money: -200, influence: -2 }, k: 'gave' },
    ],
  }),
  desk: (t) => ({
    text: `It is locked, and there is no key to it, and ${t.steward} says that there never was one: ${t.old} used to open it with a fruit-knife. So you open it with a fruit-knife. You are ready for debts. You are ready for letters from a woman.\n\n${[
      `There is a bundle of tablets, the cheap sort, such as boys have at school. They are yours. He has kept every one of them. On the top one you have written "Numa was a king" eleven times, getting worse, and he has put a line under the fourth, where it is best, very lightly, with his nail.`,
      `There is a letter with your name on it. It has been begun six times. "${t.tie === 'son' ? 'My son' : 'My dear boy'}," says the first, and stops. "You will have been told," says the next one. The last has got the farthest. It says: "There are three things that I should like to have said to you, and the first is that the drain on the north side". It ends there.`,
      `There is a list. It is in his own hand, and the ink is of many different years. "Things I was wrong about." It goes over on to the back. The price of the farm is there, and an election, and the horse. About half-way down it says your name, and there is a line through it, and beside it, in newer ink: "no; see above".`,
      `There is a tooth in it, a small one, in a twist of cloth; and a lock of somebody's hair, quite red, though nobody in the house has red hair; and a dog's collar; and the ticket for a seat at the games, in a year before you were born, with a bite out of it. He has not written on any of them what they are. He must have thought that he would remember.`,
      `There is a fair copy of a speech. You begin to read it standing. It is what he meant to say at your wedding, or your election, or your funeral; it might be any of them, for it has a gap where the occasion goes. "I was never so proud," it says. "I did not say so at the time, since one does not." It is dated, and the date is nine years old.`,
    ][t.v % 5]}`,
    opts: [
      { say: 'Read it again from the beginning.', then: 'The lamp goes down while you do it. You had wanted to ask him something for years, and you find that you have forgotten what it was, and that it has been answered', g: { stress: -6 }, k: 'read' },
      { say: 'Put it back, and lock it. Then remember that there is no key.', then: `You push it to with your knee, as he must have done. It sticks at the same place. The mark of his knee is there on the wood, lower down than yours`, g: { stress: -2 }, k: 'back' },
      { say: `Show it to ${t.steward}.`, then: `He looks at it for some time. "Oh yes," he says. "He used to have that out when it rained." He has known the whole time what was in there. He had thought that you ought to find the knife for yourself`, g: { stress: -4, bent: 'frank' }, k: 'steward' },
    ],
  }),
  knew: (t) => ({
    text: `${t.steward} served ${t.old} for as long as you have been alive, and he has been waiting beside the desk while you seal a letter. "He used to do it with the other hand," he says.\n\nIt is not the first time. You take the callers in the wrong order. You go down on the wrong side of the street. You have the wine too soon. He does not mean it unkindly; he is not even thinking of you. He looks at you, now and then, as one looks at a chair in which somebody else used to sit. This morning there are two clients in the room, and they have both heard it, and they are studying the ceiling.`,
    opts: [
      { say: '"Tell me how he did it, then. All of it."', then: `He tells you. It takes until noon. Some of it is wisdom, and a great deal of it is only a bad shoulder. "I never thought of that," says ${t.steward}, when you ask him about the shoulder. He sits down, in front of you, for the first time in his life`, g: { stress: -4, bent: 'kind' }, k: 'told' },
      { say: '"He is dead. This is how I do it."', then: 'Nobody has said it in this house until now, not in that word. He goes quite white. Then he turns the wax round to your side of the desk, a hand\'s breadth, and it stays there', g: { stress: 2, dignitas: 1 }, k: 'dead' },
      { say: 'Do it with the other hand.', then: 'It comes out crooked. The clients say that it is very handsome. For the rest of the day you go about the house doing everything with the other hand, and by evening you do not know whose it is', g: { stress: 4 }, k: 'other' },
    ],
  }),
  sib: (t) => ({
    text: `${t.who} has been through the inventory. ${t.f ? 'She' : 'He'} has it there, and has put a small neat dot beside some of the things. "I do not want anything," ${t.f ? 'she' : 'he'} says.\n\nThe will was quite in order. You had the house, and the name, and most of what goes with it; and ${t.f ? 'she' : 'he'} had a sum, and a farm with a view, and three lines, in which ${t.old} spoke of ${t.f ? 'her' : 'his'} good sense. "I sat with him every night of that last month," says your ${t.tie}. "You were busy. I am not saying anything. I read to him. He used to put out his hand, with his eyes shut, and say your name, and I said yes."`,
    opts: [
      { say: 'Ask what the dots are.', then: `They are the ugly blue jug, and the stool, and the dog. You had thought that they would be the silver. "Nobody else would know what they were," ${t.f ? 'she' : 'he'} says. The dog goes with a good deal of noise. You look, afterwards, at the place where the jug was`, g: { op: 8, stress: -2 }, k: 'dots' },
      { say: 'Offer half of what the house has laid by.', then: `"I said that I did not want anything," ${t.f ? 'she' : 'he'} says. It is taken, all the same, two days afterwards, by a clerk, with a receipt; and there is less said at dinners about good sense`, g: { op: 12, money: -500 }, k: 'half' },
      { say: '"You should have told me that he asked for me."', then: `"Yes," ${t.f ? 'she' : 'he'} says. "I should. I liked it, you see. Being you." You had both forgotten that one can say such things in this house. Neither of you says anything else for a long time, and nobody goes`, g: { op: 6, stress: 3 }, k: 'told' },
      { say: '"It was his will, and not mine."', then: `"No," says your ${t.tie}. "It never is." The inventory is left on the table. You find a dot, days later, beside your own name`, g: { op: -8, stress: 2 }, k: 'will' },
    ],
  }),
};
