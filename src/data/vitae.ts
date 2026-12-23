// The shape of a life, as scenes (R545): the look back at forty, the fall, and what is said at the grave. The people in
// them are his own, and what they say is what he did to them (engine/forma.ts finds it; engine/vitae.ts plays it).
import type { Beat, Pick } from '../engine/scenae';

/** What the scenes are told: who is about him, and the heaviest things he has done, already in words. */
export interface Told0 {
  k: string;            // which fall
  v: number;            // which of the wordings
  age: number;
  wife: string; child: string; childF: boolean; mother: string; friend: string; steward: string; he: string;
  /** the one he did most for, and the one he did most against: "you forgave him his debt", "he forgave me my debt" */
  best: string; bestT: string; bestSaid: string; bestF: boolean;
  worst: string; worstT: string; worstSaid: string; worstF: boolean;
  masks: boolean; senator: boolean; year: number;
  /** what he chose in the beat before */
  did: string;
  name: string;
  /** born a slave: his father had no standing to stand higher than */
  freed: boolean;
}
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const NUM: Record<number, string> = { 38: 'thirty-eight', 39: 'thirty-nine', 40: 'forty', 41: 'forty-one', 42: 'forty-two', 43: 'forty-three', 44: 'forty-four', 45: 'forty-five', 46: 'forty-six' };
const some = (...xs: (Pick | false | '' | undefined)[]): Pick[] => xs.filter((x): x is Pick => !!x);

// —— near forty ——
export const WANTS: Record<string, string> = { honor: 'to stand higher than his father stood', cap: 'to have them forget that he had ever worn the cap', house: 'to see his table full', money: 'never to be afraid of a bill', quiet: 'a wall with the sun on it, and to be let alone' };

export const MEDIUM: ((t: Told0) => Beat)[] = [
  (t) => {
    const n = NUM[t.age] ?? 'forty';
    const text = [
      `You are ${n}. The barber has stopped behind your left ear, and he has been there for some time. "Shall I say it," he asks, "or shall I only take them out?" You ask him how many. "Three," he says. "No. I am a liar. Hold still."\n\nHe is as old as you are. He began on you with a blunt razor, when you both had spots. He knows more about you than most of your family does, and he goes on with his work and waits to hear which part of it you are thinking about.`,
      `You are ${n}. ${t.steward} has been turning out the chest in the back room, for the moths, and he has come upon the tunic that you wore when you put on the toga of manhood. He brings it to you over his arm. It would go round you if somebody cut it up the back.\n\n"You said that you would be great in it," he says. "I was holding the pins." He does not say anything more. He looks from the tunic to you, as a man looks from the bill to the fish.`,
      `You are ${n}, and there is a step in your house that has got higher. You mention it to ${t.steward}. "It is the one your father used to complain of," he says.\n\nYou sit down on it. From here you can see the whole length of the house, and the door, and the piece of street outside where you used to stand and decide what you would do to the world. A boy is standing there now. He is picking his nose.`,
    ][t.v % 3];
    return { text, opts: some(
      t.best && { say: 'Think about the best thing that you have done.', then: 'It takes you longer to find than you would have said', k: 'best' },
      t.worst && { say: 'Think about the other thing.', then: 'You do not have to look for it. It has been sitting there all the time, like a creditor', k: 'worst' },
      !t.best && !t.worst && { say: 'Say that you are as old as you are.', then: 'That is agreed to. It seems to have been agreed to for some time, in every room of the house but this one', k: 'none' },
      { say: 'Do not think. There is work to do.', then: 'You go to your work, and read one letter four times', k: 'none' },
    ) };
  },
  (t) => {
    if (t.did === 'best') return {
      text: `${cap(t.bestT)}. You did not think much of it on the day. You remember what you had for dinner better. But ${t.best} has never let it go: you are told of it by people whom you hardly know, and it has got larger on the way.\n\nYou have made speeches that you worked on for a month, and no one could say now what they were about.`,
      opts: [
        { say: `Go and see ${t.best}, for no reason.`, then: `${t.bestF ? 'She' : 'He'} thinks that somebody has died. When it turns out that nobody has, there is wine, and you are both a little shy, and you stay until the lamps`, g: { op: 4, stress: -4 }, k: 'went' },
        { say: 'Be glad of it, and say nothing.', then: 'You are glad of it as far as the corner of the street, and then somebody wants something', g: { stress: -3, bent: 'close' }, k: 'glad' },
        { say: 'Ask yourself why there are not more of them.', then: 'You begin to count, on your fingers. You have a hand left over', g: { stress: 1 }, k: 'counted' },
      ],
    };
    if (t.did === 'worst') return {
      text: `${cap(t.worstT)}. You had your reasons. You gave them at the time, to several people, and they were good ones; you gave them so well that you have never been able to believe them since.\n\n${t.worst} is alive, and lives in this city, and buys fish. You have crossed the street, more than once, on account of a cloak that turned out to be on somebody else.`,
      opts: [
        { say: `Write to ${t.worst}. Say that it was wrong.`, then: 'It is four lines, and it takes you all the morning. The answer is one line. "I have your letter." You keep it, all the same', g: { op: 8, stress: -2 }, k: 'wrote' },
        { say: 'You would do it again.', then: 'You say it aloud, in an empty room. Somebody in the next one drops a dish', g: { stress: 3 }, k: 'again' },
        { say: 'Do a kindness to somebody else instead.', then: 'You send a jar of oil to a widow by the river, whom you have never met. She sends to ask what you want for it', g: { money: -30, stress: -1 }, k: 'instead' },
      ],
    };
    return {
      text: `By noon you have been short with two clients and a carpenter. ${t.wife ? `${t.wife} comes in and moves a lamp that did not need it. "Is it the hair," she says, "or is it the step?"` : t.mother ? `${t.mother} comes in and looks at you as she did when you were six and said that you had not broken anything. "Your father was the same at your age," she says. "He bought a horse."` : `${t.steward} puts his head in, and takes it out again. You hear him telling somebody, in the passage, that it is the age, and that his last master bought a horse.`}`,
      opts: [
        { say: 'Laugh.', then: 'It comes out rusty, but it is a laugh. The carpenter is given his money, and a cup of wine that he had not expected', g: { stress: -4, bent: 'kind' }, k: 'laughed' },
        { say: 'Say that it is the accounts.', then: '"Of course it is," you are told. It is so kindly said that you would rather have been hit', g: { stress: 1, bent: 'close' }, k: 'lied' },
        { say: 'Ask what the horse cost.', then: 'It cost four thousand, and it bit. He kept it until it died', g: { stress: -3 }, k: 'horse' },
      ],
    };
  },
  (t) => {
    const asker = t.wife || t.friend || t.steward;
    return {
      text: `${t.wife ? `In the evening it is too warm to go in. ${t.wife} has her sandals off.` : t.friend ? `In the evening ${t.friend} comes round, eats most of the olives, and hears about it.` : `In the evening ${t.steward} brings the lamp, and does not go.`} "You are half-way," ${asker === t.wife ? 'she' : 'he'} says. "If you are lucky. What is it that you still want? I do not mean what you ought to want. I have heard that one."\n\nNobody has asked you that for years. You find that there is an answer.`,
      opts: [
        t.freed ? { say: '"To have them forget that I ever wore the cap."', then: '"They will not," you are told. "But your son will. He will be quite unbearable." You think about that, and find that it would do', g: { stress: 1, influence: 1 }, k: 'cap' }
          : { say: '"To stand higher than my father stood."', then: t.wife ? '"And then?" she says. You had not got as far as that. "Well," she says, "I shall need another dress"' : '"And then?" You had not got as far as that. The olives go round again', g: { stress: 1, influence: 1 }, k: 'honor' },
        { say: '"This. The table full, and everybody shouting."', then: `You hear yourself say it. ${t.child ? `${t.child}, who was supposed to be asleep, says from behind the door that ${t.childF ? 'she' : 'he'} is hungry` : 'Nobody laughs. A plate is pushed across to you, as if it might be a beginning'}`, g: { stress: -4 }, k: 'house' },
        { say: '"Never to be afraid of a bill again."', then: '"You do not want much," you are told. "Only what nobody has"', g: { stress: -1 }, k: 'money' },
        { say: '"A wall with the sun on it, and to be let alone."', then: '"You would be back in a month," you are told, "to see who had come to the door." It may be true. You think about the wall for the rest of the evening', g: { stress: -4 }, k: 'quiet' },
      ],
    };
  },
];

// —— the fall ——
export const RUIN_TITLES: Record<string, string[]> = {
  bankrupt: ['Bankrupt', 'The Empty Rooms', 'Who Came'],
  soldAway: ['Bankrupt'],
  nota: ['The Shoes', 'A Day for the Senate', 'Who Came'],
  exile: ['What to Take', 'The Last Dinner', 'The Gate'],
  war: ['The Count', 'The Door'],
  ranks: ['The Bundles', 'The Father'],
};

/** One who comes to look: the man he wronged most. */
const gloats = (t: Told0): string => t.worst
  ? `${t.worst} is standing across the street. ${t.worstF ? 'She' : 'He'} has not come to laugh; it would be easier. ${cap(t.worstT)}, and ${t.worstF ? 'she' : 'he'} has come to see what it looks like from the other side.`
  : 'There is a man across the street whom you have never seen in your life, and he is eating a pear, and watching. You have become something that people stop for.';
/** One who comes to help: the one he did most for. */
const comes = (t: Told0): string => t.best
  ? `It is ${t.best}. ${t.bestF ? 'She' : 'He'} has a basket, and does not know where to put it. "I did not know what one brings," ${t.bestF ? 'she' : 'he'} says. ${cap(t.bestT)}; it is a long time since you thought of that. "I did not forget it," ${t.bestF ? 'she' : 'he'} says. "I only never found a day to say so."`
  : t.friend ? `It is ${t.friend}. He has a basket, and does not know where to put it. "I did not know what one brings," he says. "There is a ham in it."`
  : `It is the baker, whom you have owed since the spring. You have your mouth open to explain. He puts two loaves down on the step. "They are yesterday's," he says, very angrily, so that nobody should think it was a kindness, and he goes.`;
const helper = (t: Told0): string => t.best || t.friend || '';

const AUCTION = (t: Told0): Beat => ({
  text: `They do it in the Forum, from the second hour, by lots. The auctioneer is a cheerful man with a cold. He sells your farms in the time that it takes to eat an egg. He sells the beds, and the lamps, and the big dish with the crack turned to the back, and he makes a joke about the dish, and they like it, so he makes it again.\n\nYour creditors stand together under the awning, like a family at a wedding.${t.senator ? '\n\nA man without the senatorial census cannot sit in the Senate. The clerk has brought the roll with him, to save himself a journey; he finds your name, and draws a line through it with a ruler, and blows on it. You will have to win office again to return.' : ''}`,
  opts: [
    { say: 'Stand there and see it out.', then: 'You stand there until the last lot, which is a sieve. A few people begin not to look at you. That, from them, is a good deal', g: { stress: 20 }, k: 'stood' },
    { say: 'Go home, and sit in the garden.', then: 'You sit on the ground, since the bench is lot forty. You can hear the crowd from here, when the wind is right. You learn what the big dish fetched before the auctioneer\'s clerk does', g: { stress: 20 }, k: 'home' },
    { say: 'Walk up to the creditors, and give them good morning.', then: 'They give you good morning back. One of them takes off his ring, looks at it, and puts it on again. It has not occurred to any of them until now that you would have a face', g: { stress: 20 }, k: 'faced' },
  ],
});
/** The same day, for a man who was not at Rome: in exile, at a post, with the legions. */
const SOLD_AWAY = (t: Told0): Beat => ({
  text: `It is a letter from ${t.steward}, and it has been a long time on the road. He has numbered the sheets.\n\nThey did it in the Forum, from the second hour, by lots. The farms went first. The beds went, and the lamps, and the big dish with the crack turned to the back. He had stood there until the end, he writes, since he thought that somebody should. The last lot was a sieve. He has put down what each thing fetched, in two columns, and who had it.${t.senator ? '\n\nA man without the senatorial census cannot sit in the Senate. The clerk had brought the roll with him, to save himself a journey, and drew a line through your name with a ruler. You will have to win office again to return.' : ''}`,
  opts: [
    { say: 'Read the two columns through to the end.', then: 'You had not known that there were so many lamps. By the second sheet you are walking through the rooms, one after another, and picking the things up. It takes until dark', g: { stress: 20 }, k: 'read' },
    { say: 'Put the letter away, and go out.', then: 'You walk as far as there is anywhere to walk. Nobody here knows of it yet. You find that you are being very careful of your cloak', g: { stress: 20 }, k: 'out' },
    { say: `Write to ${t.steward}, and ask what he is living on.`, then: 'The answer takes as long as the letter did. "I had three offers," he writes. "I have told them that I am suited"', g: { stress: 20, bent: 'kind' }, k: 'wrote' },
  ],
});
const EMPTY = (t: Told0): Beat => ({
  text: `There are pale squares on the walls where things were. It is surprising how loud you all are. ${t.wife ? `${t.wife} has gone through the rooms with a broom, although there is nothing to sweep round, and now she is sitting on an upturned pail with her hands in her lap.` : `${t.steward} has swept every room, although there is nothing to sweep round.`} ${t.child ? `${t.child} has found that the dining room has an echo.` : 'You say something, to nobody, and the dining room says it back.'}\n\n${gloats(t)}`,
  opts: some(
    { say: 'Open the door, and stand in it.', then: 'You stand in it. Nobody says a word, on your side of the street or on the other. In the end it is not you who goes away', g: { stress: -2 }, k: 'door' },
    { say: 'Close the shutters.', then: 'They were not in the sale. They were nailed on. You sit behind them, in the stripes of light, and count what is left: eleven things, if you count the nails', g: { stress: 1 }, k: 'shut' },
    t.wife ? { say: `Tell ${t.wife} that you are sorry.`, then: '"I know," she says. "I saw the accounts in March. I was waiting for you to tell me." She moves over on the pail. It is a very small pail', g: { stress: -4, bent: 'frank' }, k: 'sorry' }
      : { say: `Tell ${t.steward} that he may go, if he has a better place.`, then: '"I had three," he says. "I have told them no." He takes the broom out of your hand, for you seem to have been holding it', g: { stress: -4, bent: 'kind' }, k: 'sorry' },
  ),
});
const WHO = (t: Told0): Beat => ({
  text: `Before the lamps somebody knocks. In the old days there were forty at that door every morning, and you have been thinking about it: which of them it would be. ${comes(t)}`,
  opts: some(
    { say: 'Ask them in. There is nowhere to sit.', then: 'So you all sit on the floor, with your backs to the wall and the basket in the middle. After a time somebody says something about the big dish, and it starts at one end of the row and goes along it, and you laugh until your ribs hurt', g: { stress: -5, ...(helper(t) ? { op: 3 } : {}) }, k: 'in' },
    { say: 'Take it, and say that you will pay for it.', then: '"No doubt," you are told. You write it down. It is the first line of the new accounts: one basket, and what was in it', g: { stress: -2, dignitas: 1 }, k: 'pay' },
    { say: 'Say that you have all that you need.', then: 'You are left alone with the whole of it. In the morning the basket is on the step, and something has had the best of it in the night', g: { stress: 3, bent: 'close' }, k: 'proud' },
  ),
});
const STILL = (t: Told0): Beat => ({
  text: `You used to have forty at your door in the morning. Today there are nine, and four of them have come to see if it is true. ${t.steward} gives them each their basket, and counts what is left over, and says that it will do for the pig.\n\nWhen they have gone there is one more knock. ${comes(t)}`,
  opts: [
    { say: 'Ask them in to breakfast.', then: 'You eat what was in the basket, all of it, at the wrong time of day. Nobody mentions the censors until the figs, and then it is to say that one of them dyes his hair', g: { stress: -5, ...(helper(t) ? { op: 3 } : {}) }, k: 'in' },
    { say: 'Say that you mean to stand again.', then: '"I thought you would," you are told. "I have told my brother-in-law so already." That is one vote. You did not think, a week ago, that you would ever be so glad of one', g: { stress: -2, dignitas: 1 }, k: 'stand' },
    { say: 'Say that it is no great matter.', then: 'You say it very well. You see it believed, and the basket put down, and a person who had come to be some use to you going away down the hill', g: { stress: 3, bent: 'close' }, k: 'proud' },
  ],
});
const SHOES = (t: Told0): Beat => ({
  text: `The list was read from the platform, in order of rank, as it always is. There is a man who comes before you and a man who comes after. The herald read the one, and took a breath, and read the other. That was all. It was about as long as it takes to swallow.\n\nThis morning ${t.steward} is standing in the bedroom with a pair of shoes in each hand: the red ones with the ivory moon, which are a senator's, and the brown. "I did not like to choose," he says.`,
  opts: [
    { say: 'Take the brown.', then: 'They are perfectly good shoes. You had forgotten how quiet they are. You go the length of the Sacred Way, and nobody turns round', g: { stress: 2 }, k: 'brown' },
    { say: 'Have the red ones oiled and put away.', then: '"For how long?" he says. You tell him to use the good oil. He writes it down as an answer', g: { stress: -1 }, k: 'oil' },
    { say: 'Give the red ones to him.', then: 'He looks at them for a long time. "I have the wrong feet," he says. He sells them to an actor, and you see them once more, on a tyrant, in the third act', g: { stress: 1, bent: 'kind' }, k: 'gave' },
  ],
});
const SITTING = (t: Told0): Beat => ({
  text: `Your feet have taken you there by themselves. It is a day for the Senate, and here you are, outside the doors with your arm already half out of your toga for the speech you made up in the night. It was about the grain. It was good.\n\nThe doorkeeper has known you for years. He looks at your shoes. Then he looks up at the sky, as if it had asked him something. ${t.worst ? `${t.worst} is going in, and sees you, and holds the door open a moment longer than is polite, and then lets it go.` : 'The last ones are going in. One of them holds the door for you, from habit, and then he remembers, and does not know what to do with his hand.'}`,
  opts: [
    { say: 'Stand with the crowd at the doors, and listen.', then: 'The sons of senators stand here to learn. You are the only one of them with a bad knee. Someone inside says what you would have said about the grain, and says it badly, and it is carried', g: { stress: 1, influence: 1 }, k: 'listened' },
    { say: 'Go and see to the grain yourself.', then: 'You walk to the river. You ask a man how much there is in the barge, and he tells you. It has never crossed anybody\'s mind in there to ask him', g: { popularity: 1 }, k: 'grain' },
    { say: 'Go home by the back streets.', then: 'There are a great many back streets. You had no idea. You see a shop that sells nothing but lids', g: { stress: 2 }, k: 'back' },
  ],
});
const PACKING = (t: Told0): Beat => ({
  text: `They have given you three days. It was a very civil voice that said it.\n\nThe house is full of people carrying things from one room to another. ${t.steward} has a tablet, and stands in the middle. "One cart," he says. "I have asked for two, and it is one. The bed is on it, and the money that they left you, and a ham. There is room for one more thing that size." He holds out his arms to show you.`,
  opts: some(
    t.masks && { say: 'Take the ancestors.', then: 'They go in straw, with their faces up. Your grandfather has been in many places, but he has never been in a cart with a ham', g: { stress: 2 }, k: 'masks' },
    { say: 'Take the books.', then: 'You choose for so long that it gets dark, and in the end he shuts the lid with you still holding one', g: { stress: 1 }, k: 'books' },
    { say: 'Take the chair from the study.', then: '"The chair," he says. He writes it down. It is an ugly chair, and one leg is short, and you have never sat well in any other', g: { stress: -1 }, k: 'chair' },
    !t.masks && { say: 'Take nothing. Leave the room for the driver\'s dog.', then: 'The driver is so much struck by it that he does not swear for the whole of the first day', g: { stress: -1 }, k: 'dog' },
  ),
});
const DINNER = (t: Told0): Beat => ({
  text: `You had it laid for nine. It is the custom, before a journey, and you would not have it said that you did not. At the tenth hour there were some notes: a cold, a sick aunt, two colds. By the eleventh there is a great deal of fish.\n\n${gloats(t)}\n\nThen there is a knock after all. ${comes(t)}`,
  opts: [
    { say: 'Eat it. All of it. Send for the porter and the cook.', then: 'They come in very stiffly and lie down on the couches with their shoes on. By the third cup the cook has told you what she thinks of your fish-kettle, your cousin, and the court', g: { stress: -5, bent: 'kind' }, k: 'ate' },
    { say: 'Ask what they are saying in the Forum.', then: 'You are told, a little at a time. It is not so bad as you thought. They have got on to somebody else', g: { stress: 1 }, k: 'asked' },
    { say: 'Send a dish across the street.', then: 'It goes over on the good silver, with a napkin. Nobody over there knows what to do with it. In the morning the plate is on your step, wiped, and there is not a crumb', g: { stress: -2, dignitas: 1 }, k: 'dish' },
  ],
});
const GATE = (t: Told0): Beat => ({
  text: `It is hardly light. The cart has gone ahead. At the gate the drain drips on everybody who goes out, as it always has, and the guard asks you your name, and then is sorry.\n\n${t.wife ? `${t.wife} has walked with you so far. Somebody has to keep the house, and answer letters, and be seen; that is how it is done. "I shall write on the Kalends," she says. "You will answer what I ask you, and not what I do not ask."` : t.mother ? `${t.mother} has walked with you so far. She has given you a cloak that was your father's, and has told you twice that it is for the wet.` : `${t.steward} has walked with you so far. He goes through the keys, one after another, and says what each of them is for, as if you had never lived there.`}${t.child ? `\n\n${t.child} wants to know how many days it is.` : ''}`,
  opts: some(
    { say: t.child ? 'Tell the truth about how long.' : 'Say that you do not know if you will come back.', then: t.child ? `There is a silence while it is worked out on fingers. "I shall be old," ${t.childF ? 'she' : 'he'} says. ${t.childF ? 'She' : 'He'} shakes hands with you, as ${t.childF ? 'she' : 'he'} has seen men do` : '"No," you are told. "But you will want to know about the roof, so I shall write to you about the roof"', g: { stress: 3, bent: 'frank' }, k: 'truth' },
    { say: 'Say that it is not long, and go quickly.', then: 'You go quickly. At the first milestone you look round, and you can still see them, quite small, and somebody has been lifted up to see better', g: { stress: 4, bent: 'close' }, k: 'quick' },
    { say: 'Do not say anything about it. Talk about the roof.', then: 'So you talk about the roof, all of you, with great energy, until the driver coughs. It will need new tiles on the north side. You are past the tombs before you have to stop', g: { stress: 1, bent: 'close' }, k: 'roof' },
  ),
});
const COUNT = (t: Told0): Beat => ({
  text: `They call the names at sundown. The senior centurion does it, from the tablets, cohort after cohort, and when nobody answers he waits as long as he would for a man who had gone to the latrine, and then he goes on. It takes a third of the time that it used to.\n\nHe brings you the tablets afterwards. He has served under nine generals. "Do you want the number," he says, "or do you want them?" He means the names.`,
  opts: [
    { say: 'Read them. All of them.', then: 'It is morning before you have done. There are eleven called Felix. The centurion has stood there the whole night, and he takes back the last tablet and salutes you, which he had not done the evening before', g: { stress: 6, dignitas: 1 }, k: 'read' },
    { say: 'Ask for the number.', then: 'He tells you the number. It is quite a short word', g: { stress: 4 }, k: 'number' },
    { say: `Ask him what he would have done against ${t.name || 'them'}.`, then: '"Gone round by the ford," he says at once; and then, because he is not a cruel man: "It is easy to say it now." You had been told about the ford. You had written it down', g: { stress: 5, bent: 'hard' }, k: 'ford' },
  ],
});
const DOOR = (t: Told0): Beat => ({
  text: `You are at Rome, on the business of explaining it. Somebody has been sitting on your step since before it was light, an old woman from the hills, with her shoes in her lap to save them. She stands up when she sees the stripe.\n\n"I had two with you," she says. She tells you what they were called. "They say that you have it all written down." ${t.did === 'read' ? 'You know the names. The second of them came near the end, when the lamp was going.' : 'You have it written down. You have not looked.'} ${t.steward} has taken hold of your elbow, to help you past her.`,
  opts: [
    { say: 'Sit down on the step beside her.', then: 'She does not weep. She asks what they were given to eat. You tell her about the bread, and the beans, and she nods; it is the first thing about it that she has been able to see', g: { stress: 3, popularity: 1 }, k: 'sat' },
    { say: 'Tell her that they died well.', then: '"Did they?" she says. "They never did anything well. They were terrible boys." She puts on her shoes. She thanks you, and that is what you hear, afterwards, in the Senate, while you are on your feet', g: { stress: 6, bent: 'kind' }, k: 'well' },
    { say: 'Have her given their pay, and something over.', then: 'She counts out what was theirs, and gives you back the rest. "That was not in it," she says', g: { money: -200, stress: 4 }, k: 'pay' },
  ],
});
const BUNDLES = (): Beat => ({
  text: 'There are more bundles than men. They have been put in a row on the grass, each with its tag, and somebody who can read has to go along it and say what is to be sent home. That is you, this morning. Most of them are the same: a razor, a spoon, a second pair of socks, dice.\n\nIn one there is a child\'s shoe. In one there is a list of all the men in the century who owe him money, and you are on it, for six asses.',
  opts: [
    { say: 'Put the six asses in, and tie it up again.', then: 'It is the only debt from this war that anybody is going to pay', g: { stress: 2, bent: 'kind' }, k: 'paid' },
    { say: 'Take the loaded dice out, before they go to anybody\'s mother.', then: 'There are nine pairs. You throw them in the river, all together. They come up sixes, no doubt', g: { stress: -1 }, k: 'dice' },
    { say: 'Ask for somebody else to do the rest.', then: '"There is nobody else," says the clerk. It is not a reproach. He is telling you the strength of the century', g: { stress: 5, bent: 'close' }, k: 'else' },
  ],
});
const FATHER = (): Beat => ({
  text: 'An old man has come up the road with a mule. He has been eleven days, and he has his son\'s letters inside his shirt, and he has asked for the century by its number all the way along the line. He finds your fire. He is very polite. He looks round it from one face to the next, and you see him come to the end, and begin again.\n\nThen he says that he has brought cheeses, and it would be foolish to take them back.',
  opts: [
    { say: 'Tell him how it was.', then: 'You tell him as it was: that it was quick, or quite quick, and that it was for nothing. "He would have liked the mule," says the old man. "He never saw her. I got her in the spring"', g: { stress: 3, bent: 'frank' }, k: 'told' },
    { say: 'Tell him something that the boy did that made you all laugh.', then: 'It is about a goose and a tribune\'s bath. You are half through it before you see that the others have moved in to listen. The old man laughs till he has to hold on to the mule', g: { stress: -4, bent: 'kind' }, k: 'goose' },
    { say: 'Eat the cheese.', then: 'It is a good cheese. You all say so, one after another, right round the fire. He sits up very straight, and he watches every mouthful', g: { stress: -1 }, k: 'cheese' },
  ],
});
/** The beats of each fall, in order. */
export const RUINS: Record<string, ((t: Told0) => Beat)[]> = {
  bankrupt: [AUCTION, EMPTY, WHO], soldAway: [SOLD_AWAY], nota: [SHOES, SITTING, STILL], exile: [PACKING, DINNER, GATE], war: [COUNT, DOOR], ranks: [BUNDLES, FATHER],
};

// —— the grave ——
export interface Grave {
  dead: string; heir: string; son: boolean; young: boolean;
  /** he died a boy: there are no speeches to burn */
  boy?: boolean;
  /** buried by night: a public enemy, or a Christian condemned */
  quiet: boolean;
  /** burning or the coffin: the custom of the time */
  pyre: boolean;
  steward: string; wants: string;
  /** what he had wanted all his life, and how it went (engine/propositum.ts) */
  vow?: { want: string; score: 0 | 1 | 2; line: string; way: string };
  /** those who speak: name, sex, "he forgave me my debt", kin or not */
  /** the field on which he won the throne, and what he did with the dead there (engine/throneRoad.ts) */
  field?: { did: string; at: string };
  a?: Voice; b?: Voice; w?: Voice;
  /** the first to speak tells how the day was; how the rest of them stand about */
  first?: boolean; at?: number;
  did: string;
}
export interface Voice { name: string; f: boolean; said: string; kin: boolean }
const place = (g: Grave): string => (g.quiet ? 'by the ditch outside the walls, with one lantern' : g.pyre ? 'at the pyre, outside the gate' : 'at the tomb, outside the gate');
export const GRAVE_TITLES: Record<string, string> = { a: 'What They Put on the Pyre', b: 'The Next One', w: 'Somebody Has Not Come to Weep', s: 'A Man With a Shield Number', end: 'The Ninth Day' };

export const GRAVE: Record<string, (g: Grave) => Beat> = {
  a: (g) => ({
    text: `${g.quiet ? 'There are six of you' : 'The crowd has gone back to its dinner, and those who are left are the ones who knew him'}, ${place(g)}. ${g.quiet ? 'Nobody has said that one may speak, and nobody has said that one may not.' : g.pyre ? 'People come up one by one and put things on: a cloak, a wreath, ' + (g.boy ? 'a top, a wooden horse' : 'a roll of his speeches') + ', a honey cake.' : 'People come up one by one and lay things down: a wreath, a lamp, ' + (g.boy ? 'a top' : 'a roll of his speeches') + ', a honey cake.'}\n\n${g.a!.name} comes up with empty hands. "I have nothing to put there," ${g.a!.f ? 'she' : 'he'} says, "so I shall say it. ${cap(g.a!.said)}. He never spoke of it afterwards, not once, and I kept thinking that he would. That is all."`,
    opts: [
      { say: 'Say that he never spoke of it at home either.', then: `"No," ${g.a!.f ? 'she' : 'he'} says. "He would not." It seems to be the best thing that you could have said`, g: { op: 6, stress: -2 }, k: 'home' },
      { say: 'Ask to hear the whole of it.', then: `You are told the whole of it, standing up, in the ${g.pyre && !g.quiet ? 'smoke' : 'cold'}. He was younger than you had ever thought of him as being. He had made a joke`, g: { op: 4, stress: -3 }, k: 'whole' },
      { say: 'Give your hand, and say nothing.', then: 'It is held for longer than you expected', g: { op: 3 }, k: 'hand' },
    ],
  }),
  b: (g) => ({
    text: `${g.b!.name} is next, and has been getting ready for it; one can see the lips move. "${cap(g.b!.said)}," ${g.b!.f ? 'she' : 'he'} says, all in one breath. There was going to be more. It has gone. ${g.b!.f ? 'She' : 'He'} looks at the ${g.pyre ? 'fire' : 'stone'} for help.\n\n"And he could not sing," ${g.b!.f ? 'she' : 'he'} says at last, "and he always sang." There is a sound from the whole row, and it takes you a moment to know that people are laughing.`,
    opts: [
      { say: 'Laugh with them.', then: g.quiet ? 'It is not loud. The man with the lantern looks round, all the same, and then he moves a little nearer' : 'An undertaker\'s man, who is paid to look sad, looks shocked, and then he looks away, and his shoulders go', g: { op: 4, stress: -4 }, k: 'laughed' },
      { say: 'Say what it was that he sang.', then: 'You give them the first line. Somebody knows the second. It is a song about a miller\'s wife, and quite unsuitable, and every person there can hear exactly where he used to go flat', g: { op: 4, stress: -4 }, k: 'song' },
      { say: 'Wait for it to be quiet again.', then: 'It is quiet again. You are the head of the house, and they have remembered it, and so have you', g: { stress: 1, dignitas: 1 }, k: 'quiet' },
    ],
  }),
  w: (g) => ({
    text: `You had thought that that was the last. Then they move apart, without anybody asking them to, and there is ${g.w!.name}${g.w!.kin ? ', who has stood at the back the whole time' : ', in ordinary clothes, not in mourning'}.\n\n"${cap(g.w!.said)}," ${g.w!.f ? 'she' : 'he'} says. It is not loud. "I have listened to all of this, and it was very nice, and some of it I dare say is true. I only want somebody to have said that too, while he could still hear it." Then ${g.w!.f ? 'she' : 'he'} looks at you, as they all do. ${g.young ? 'You are the smallest person there, and they are waiting for you to speak.' : 'You are the one who answers for him now.'}`,
    opts: [
      { say: '"It is true. He did that, and it was wrong."', then: `${g.pyre && !g.quiet ? 'For a moment only the fire has anything to say.' : 'For a moment nobody has anything to say.'} Then ${g.w!.name} nods, once, as one does when a sum comes out. "You are not like him," ${g.w!.f ? 'she' : 'he'} says; and stays, after all, till the end`, g: { op: 14, stress: 2 }, k: 'true' },
      { say: '"It is true. And he was sorry for it, and could not say so."', then: `"Did he tell you that?" You say that he did. ${g.w!.f ? 'She' : 'He'} looks at you for some time. "No," ${g.w!.f ? 'she' : 'he'} says. "But I see that you would have liked it." You would. ${g.w!.f ? 'She' : 'He'} goes away more gently than ${g.w!.f ? 'she' : 'he'} came`, g: { op: 7, stress: 3 }, k: 'sorry' },
      { say: '"He had his reasons. This is not the place."', then: `"It was never the place," says ${g.w!.name}. They make way again. You have kept ${g.son ? 'your father\'s' : 'the dead man\'s'} name clean, and you can feel how many people are not looking at you`, g: { op: -6, dignitas: 1, stress: 2 }, k: 'reasons' },
      { say: '"Get out."', then: `${g.w!.f ? 'She' : 'He'} goes. ${g.w!.f ? 'She' : 'He'} does not hurry. An old aunt says, in the silence, in the clear voice of the deaf: "Well, but he did"`, g: { op: -12, stress: 4 }, k: 'out' },
    ],
  }),
  s: (g) => ({
    text: `There is a man here whom nobody knows. He is about sixty, and stands as they do who have been taught to stand, and he has a tattoo on the back of his hand: the number of a legion.${g.field?.at ? ` It was at ${g.field.at},` : ' It was on the day'} when ${g.dead} took the empire, and it was not one of his. It was one of the others.\n\n${g.field?.did === 'one' ? '"He burnt us all together," the man says. "Us and his. My brother is in there with some fellow from the Seventh. I have often wondered how they get on."' : g.field?.did === 'lamp' ? '"He gave me water," the man says. "He did not know which side I was. I knew which side he was. I thought about it, and I drank it."' : '"He left us lying," the man says. "His own he took up by name, and I lay there and heard them called. I had been lying there for a day when a farmer came for my boots." He has not raised his voice. "I wanted to see it done to him," he says. "And it is a very good fire. I have nothing against it."'}`.replace('a very good fire', g.pyre ? 'a very good fire' : 'a very good tomb').replace('burnt us all', g.pyre ? 'burnt us all' : 'put us all in'),
    opts: [
      { say: 'Ask him his brother\'s name, or his own, and have it said aloud.', then: 'He has to say it twice, because of the wind. Then it is called out, once, by the same man who called out all the titles, and in the same voice. It is a very short name', g: { stress: -2, popularity: 2 }, k: 'named' },
      { say: 'Give him a place at the dinner.', then: 'He eats like a soldier, with one arm round the plate. The old men of the other side have found him by the second cup, and are showing him with bread and salt cellars where they had stood', g: { stress: -3, bent: 'kind' }, k: 'dinner' },
      { say: 'Thank him for coming.', then: '"It was on my way," he says. It cannot have been on anyone\'s way. He looks a little longer, and then turns about, as they are taught to, on the heel', g: { dignitas: 1 }, k: 'thanked' },
    ],
  }),
  end: (g) => ({
    text: `On the ninth day you eat at the tomb, as one does: eggs, lentils and salt. ${g.steward} has brought the folding stools. The stone is not cut yet, and the mason has come about the words. He charges by the letter, and he says so.\n\n${g.vow ? `"He was asked once what he wanted," says ${g.steward}. "He was young. He said ${g.vow.want}.${g.wants ? ` And when he was forty he was asked again, and that time he said ${g.wants}.` : ''}" He peels an egg, and goes on looking at the egg. "${g.vow.line}.${g.vow.way ? ` ${g.vow.way}.` : ''}"` : g.wants ? `"There was a thing he said when he was forty or so," says ${g.steward}. "He was asked what he still wanted. He said ${g.wants}." He peels an egg. "I have wondered if he got it," he says. "I was there the whole time, and I could not tell you."` : `"What was he like?" says the mason. "Two words will do. It is dear, after that." You all think about it. ${g.steward} peels an egg, and gives it to you, and says that he has nothing under forty.`}${g.did === 'true' ? '\n\nThere is one name that has sent bread to the meal, and nobody had expected it.' : g.did === 'out' ? '\n\nTwo of the stools are empty. Nobody says whose they were.' : ''}`,
    opts: [
      g.vow ? (g.vow.score === 2 ? { say: '"Then he had what he wanted."', then: `"He did," says ${g.steward}. He seems surprised at it. "You do not meet many," he says; and he takes the salt, and forgets what he had wanted it for`, g: { stress: -4 }, k: 'had' }
        : g.vow.score === 1 ? { say: '"He got some of it."', then: `"Most people do not," says ${g.steward}. He gives the egg to you. The mason has written nothing down, and he is not charging for it`, g: { stress: -3 }, k: 'some' }
          : { say: '"He had us."', then: `${g.steward} thinks about it, for longer than is quite polite. "Yes," he says. "He did have us." Somebody has begun to cry, and it is the mason`, g: { stress: -3 }, k: 'us' })
        : g.wants ? { say: '"He got some of it."', then: `"Most people do not," says ${g.steward}. He gives the egg to you. The mason has written nothing down, and he is not charging for it`, g: { stress: -3 }, k: 'some' }
        : { say: '"He was here."', then: '"That is two and a half," says the mason, who has counted on his fingers. But he likes it. He says that he has cut much worse for a great deal more', g: { stress: -3 }, k: 'here' },
      { say: 'Put his name, and leave a space beside it.', then: 'The mason asks who the space is for. You look at him until he sees. "Ah," he says. He does not charge for the space', g: { stress: 1 }, k: 'space' },
      { say: 'Have it cut long. Every office, and every word in full.', then: 'It comes to more than the stool, the lentils and the mason put together. People stop to read it. By the time that they get to the end, the cart has gone on without them', g: { money: -300, dignitas: 1 }, k: 'long' },
    ],
  }),
};
