// The months of a prisoner (R593): the man at the other end of the chain, the boy with the spear, and what they were to him.
// Seven scenes over his first two years and more, and one when he has been home a while (engine/captivi.ts plays them).
import type { Beat, Pick } from '../engine/scenae';

export interface Held {
  name: string; /** what the captors are called */ who: string; staff: boolean;
  /** what he did: with the man on his chain, with the boy, with the wall */
  pansa: string; colt: string; wall: string; sick: string;
  wife: string; steward: string; escape: number;
  /** held beyond the Tigris or in the oasis of Merv: no road home of a few nights, and no man fresh from Rome */ far?: boolean;
}
export const LIFE = ['chain', 'colt', 'dead', 'wall', 'sick', 'feast', 'gate'] as const;
export type LifeKey = (typeof LIFE)[number];
/** The months after he was taken when each may come. */
export const LIFE_AT: Record<LifeKey, number> = { chain: 1, colt: 3, dead: 7, wall: 10, sick: 13, feast: 17, gate: 21 };
export const LIFE_TITLE: Record<LifeKey, string> = { chain: 'The Other End of It', colt: 'A Spear Too Big for Him', dead: 'News of Your Funeral', wall: 'A Stone That Moves', sick: 'Half a Ration', feast: 'They Want a Song', gate: 'The Boy Looks the Other Way' };
const o = (k: string, say: string, then: string, g: Pick['g']): Pick => ({ k, say, then, g });

export const LIFE_SCENES: Record<LifeKey, (h: Held) => Beat> = {
  chain: (h) => ({
    text: `There is about a yard and a half of it. One end is on your left ankle, and the other is on the right ankle of a man called Pansa, who drove mules for the Sixth. You did not choose each other. When one of you turns over in the night the other one wakes, and if you want to go to the ditch you have to ask.\n\n"Left first," says Pansa. He has thought about it. "If you go with your left when I go with my right, it stays off the ground, and it does not rub. You have to count, though." ${h.staff ? 'He has seen what sort of cloak you had on when they brought you in. He is waiting to see if you count.' : 'He has a flat, patient sort of face. He looks at your ankle, and not at you.'}`,
    opts: [
      o('step', 'Count.', '"One," you say. By evening you can do it without saying it. After a month you do it in your sleep, when neither of you is going anywhere. You will find yourself doing it when you are an old man, on stairs', { stress: -4 }),
      o('talk', 'Ask him about the mules.', 'There were four, and he takes you through them. You have never been so bored, and it is a wonderful thing to be. The one called Senator bit. "Nothing in it," says Pansa. "It was only his face"', { stress: -5 }),
      o('own', 'Tell him that you mean to be gone in a week, and that he had better see to himself.', '"That is right," says Pansa. He says nothing more that day, and goes to the ditch when you go. In a week you are still there. He does not mention it. He starts to count aloud, by himself, for the two of you', { stress: 4 }),
    ],
  }),
  colt: (h) => ({
    text: `They have set a boy to watch you. He is sixteen, perhaps. They have given him a spear that was made for his father, and he has to hold it in the middle or it goes over. Pansa calls him the Colt. When the others are about, he shouts at you. He has practised it.\n\nToday there is nobody about. He squats down on his heels, a good way off, and picks up a stone, and holds it up. He says the word for it. Then he points at you with his chin.`,
    opts: [
      o('word', '"Lapis," you tell him.', 'He says it. He says it to the stone, as if it had been keeping it from him. Next day he has brought a feather, a boot, and a frog. By the winter he can say "The frog is in the boot", and falls about', { stress: -5 }),
      o('wrong', 'Teach him something else, with a straight face.', `Pansa has to look at the wall. For a month ${h.who === 'Hannibal' ? 'every Numidian' : 'every man'} who comes by is told by the Colt, very politely, in Latin, what he can do with himself. Then somebody comes by who understands it. The boy has a black eye. He does not look at you, and he does not bring any more frogs`, { stress: -7 }),
      o('none', 'Look over his head.', 'He goes on holding it up a while. Then he throws it, not hard, and not at you. He shouts at you that evening, and he does it much better', { stress: 2, dignitas: 1 }),
    ],
  }),
  dead: (h) => ({
    text: `There is a new man, with a bandage. ${h.far ? 'He was taken on the Euphrates some weeks after you, with a letter from Rome in his belt' : 'He was in Rome at the new year'}, and they all sit round him as if he were a fire. He has news for nearly everyone. When he hears your name he stops, with his mouth open.\n\n"But you are dead," he says. "${h.far ? 'It was in the letter' : 'I walked behind you'}. There was a very good attendance." There was a stone, he says, with nothing under it; there was a speech. ${h.wife ? `Your wife wore grey, and stood up very straight. ` : ''}Somebody had asked for your books back.\n\nThey are all looking at you, with great respect. It is not everyone who gets to hear.`,
    opts: [
      o('laugh', 'Ask him what was said in the speech.', 'He does it for you, with the hands. You were honest, it seems. You were a loss. You had a way with you, that people did not always understand. "Is that all?" says Pansa. By the end you are all of you crying with laughter, and it is a good while before you notice that you have not stopped', { stress: -6 }),
      o('proof', 'Send something home that they will know, by any hand that is going.', 'It is the tooth. You had been keeping it. It goes off with a man who sells combs, along with a word that only the house would know. You hear nothing. But you sleep, now, like a man who has knocked, and is waiting on the step', { stress: -3 }),
      o('let', 'Say nothing. Think of the house, getting used to it.', 'They will have got to the end of the grey by now. They will have moved your chair. You try to think of it out of its place, and where it would go', { stress: 5 }),
    ],
  }),
  wall: (h) => ({
    text: `Pansa has something to show you. He makes you lie down as if you were going to sleep. Behind his head, low down, there is a stone in the wall, and he puts two fingers against it, and it moves. It has taken him since the spring. He has eaten the mortar.\n\n"It only wants one more night," he says. "But I went out along it as far as my shoulders. There is a drop. There are the dogs." It is dark, and he is whispering, and you can feel him counting. "It is a bit narrow for two. If somebody was to stay, and rattle, they would think that there were two of us here. Till morning, anyway." He has not said which.`,
    opts: [
      { k: 'both', say: 'Go together. Left first.', p: h.escape, then: `It takes off most of the skin. You go down the drop holding the chain between you like a rope, and through the dogs, who are asleep, and ${h.far ? 'it is months to a Roman fire, by night at first and afterwards behind other people\'s camels' : 'it is four nights to a Roman fire'}; and you walk up to it in step`, g: { stress: -6 }, bad: 'You do go together. It is at the second dog. They bring you both back before it is light, and they are not even angry, and they give each of you the same number. The stone has been put back in the wall with a great deal of mortar', bg: { health: -8, stress: 6 } },
      o('him', 'File him loose, and rattle.', 'It takes until midnight. He tries to say something, and gets as far as your name. Then there are his feet, and then there is a hole, with stars in it. You rattle until morning. You do him turning over; you do him going to the ditch. They beat you for it. All the time that they are doing it you can hear him getting farther off', { health: -6, stress: -2, dignitas: 3 }),
      o('stay', 'Tell him that it is too narrow, and that there are the dogs.', '"That is right," says Pansa, after a time. He puts the stone back, and fits it. He sleeps with his head against it. Sometimes in the night you hear him moving it, a little out and a little in, like a man rocking something', { stress: 4 }),
    ],
  }),
  sick: (h) => ({
    text: `${h.wall === 'him' ? 'They have put another man on the other end. He is called Trebius, he is nineteen, and he has begun to cough' : 'Pansa has begun to cough'}. There is a pail for the two of you, once a day, and he has pushed it across with his foot. "I had mine," he says. He has not had his. You can see the line on the side where it comes to.\n\nThey do not keep people who cannot work. Nobody has said so. There was a man at the end, by the door, who coughed, and there is now a space by the door.`,
    opts: [
      o('gave', 'Feed him. Say that you are not hungry.', 'It goes in, a finger at a time. You do his work as well as yours, on the inside of the line, where they do not count so well. It is a month. One morning he sits up and says that the stuff tastes of goat. You have lost two teeth, and have never been so pleased with anything in your life', { health: -6, stress: -4 }),
      o('half', 'Divide it, to the line.', 'You divide it to the line, exactly. You do it every day, and he watches you do it, and it is a thing that you can both look at. He gets no better, and he gets no worse, and then he gets better', { health: -2, stress: 1 }),
      o('ate', 'Eat it.', 'He is glad that you do. That is the worst of it, he watches you eat as if you were doing him a kindness. He lives. He was going to, very likely. For a long time after that you cannot look at a pail', { stress: 6, health: 1 }),
    ],
  }),
  feast: () => ({
    text: `There is a feast, and you have been sent for. There is a great fire, and a great many of them, and they are at the stage of being fond of everybody. They want to know what a Roman sings. They have an idea that you must have something very grand. A place has been cleared for you, about the size of a grave.\n\nYou look round it, all those faces, red down one side. They are somebody's fathers. One has a child asleep on him, with its mouth open. You go through every song that you know, and there is only one, and it is what the nurse sang, about the duck.`,
    opts: [
      o('duck', 'Sing them the one about the duck.', 'Nobody laughs. By the third verse some of the old ones are doing the duck. It turns out that they have it too, only there it is a goose, and she does not come home. You are given a piece of meat as long as your arm, and you carry it back down inside your shirt, to divide', { stress: -7, health: 2 }),
      o('stand', 'Say that Romans do not sing for their supper.', 'It is put into their language for them. There is a silence, and then a sort of growl, and it is a good while before you understand that it is approval. You go back to the straw with your head up and nothing in your stomach. "You might have thought of me," says the man on your chain', { dignitas: 3, stress: 2, health: -2 }),
      o('march', 'Give them a marching song, with all the verses.', 'You leave nothing out. It is put into their language, a line at a time, by a man who has to keep stopping. They want the fourth one again. A very old chief wipes his eyes, and says that he had always thought Romans were born in their helmets', { stress: -5, popularity: 1 }),
    ],
  }),
  gate: (h) => ({
    text: `The Colt is on the gate tonight. He has grown; the spear is the right size for him now. ${h.colt === 'word' ? 'He has not brought anything to be named for a long time. He is to be married, somebody said.\n\nHe is standing with his back to you, looking hard at the dark, where there is nothing. "It is cold," he says, in Latin. He has got every letter of it right. "I go to make water. It is a long time that I go." He does not turn round. The bar of the gate is leaning up against the wall beside him, where it has no business to be.' : h.colt === 'wrong' ? 'You have not had a word out of him since the black eye.\n\nHe comes over, and stands above you, and says, slowly, in Latin, the whole of what you taught him. He has kept it perfectly. He waits. Then his mouth goes, and he has to put his hand over it; and he sits down on the ground, and holds up a stone, and raises his eyebrows, to have the right one.' : 'He has a proper beard coming. He walks up and down.\n\nHe stops where you are, and looks, the way that you looked once, over the top of your head. You had forgotten that. He has not. Then he goes on, to the end, and turns, and comes back.'}`,
    opts: h.colt === 'word' ? [
      { k: 'free', say: 'Go. Now.', p: 0.75, then: `You have the end of the chain wound round your arm, to keep it quiet, and you go past him so near that you could touch him. He is saying something under his breath. It is "The frog is in the boot". You are a mile off before you find that you are saying it too`, g: { stress: -6 }, bad: 'There was another one, that is all, behind the wall, making water in earnest. They take you back. You say that you had done something to the bar. You say it several times. They do not believe that you could have, and they look at the boy; but they write down that it was you', bg: { health: -6, stress: 4 } },
      o('kind', 'Stay where you are. It would be his neck.', '"It is cold," you agree. He stands there for a long time. When he turns round he is crying, and he is furious with you, and he puts up the bar as if he would like to break it. There is meat in the pail every day after that, under the other stuff, where you would not see it', { stress: 2, health: 4, dignitas: 2 }),
    ] : h.colt === 'wrong' ? [
      o('mend', '"Lapis," you say.', '"Lapis," says the Colt. You go through the lot, the feather and the boot. It is late; he has been wanting it for two years. He puts his own blanket down when he goes, as if he had forgotten it', { stress: -6, health: 2 }),
      o('more', 'Teach him the second verse.', 'He laughs till he has to lean on the spear. He goes off along the wall saying it over. There is no harm in it. You lie there, and you would give a year of your life to know what they are laughing at now, at home', { stress: -4 }),
    ] : [
      o('late', 'Hold up a stone.', 'It is about two years too late. He looks at it. He shakes his head, not rudely, and goes on up the line; but at the end of it, before he turns, he says a word. It might be the word for stone. You never find out', { stress: -1 }),
      o('nod', 'Nod to him, as one soldier to another.', 'He has begun to nod before he remembers. He is very stern for the rest of the night', { stress: -2 }),
    ],
  }),
};
/** He has been home for a while, and there is somebody at the door. */
export const DOOR = (h: Held): Beat => ({
  text: h.wall === 'him'
    ? `There is a man at the door who will not say what he wants. ${h.steward} has offered him bread, and he has said no; he has offered him money, and he has said no to that. He has a mule with him. He is standing in the street, quite still, with his right foot a little forward.\n\nYou come out to see. You go down the step, left first; and you see his face. "They told me at the gate you were alive," says Pansa. "I said, that is right." He looks at your ankle. He holds the rope of the mule out to you. "This is Senator," he says. "He is the son of the other one. He bites."`
    : `You have been home for half a year, and it is a wet night, and the porter has turned somebody away and then come to say so. An old soldier, he says. A bit simple. He would not give a name. He had stood on the step, and moved his feet about, and said, "Tell him, left first."\n\n${h.steward} has never seen you run before. You catch up with him at the corner, in the rain. It is Pansa. He came home with the rest of them, and walked the last two hundred miles by himself. He had not liked to ask for you by name, he says. You might have wanted to forget it.`,
  opts: [
    o('keep', 'Bring him in. Tell them that he lives here.', `He will not have a room. He has the place by the stable door, and sees to the mules, and everybody is a little afraid of him. On bad nights you go down there. You do not talk. You hear him turn over, and then you can sleep`, { money: -80, stress: -8 }),
    o('mule', 'Buy him four mules, and a cart to go with them.', `He looks into the mouth of each one. "That is right," he says, at the last. He comes through twice a year, on the way to somewhere else, and always leaves the cart in the wrong place, and nobody is allowed to say anything`, { money: -600, stress: -7, popularity: 2 }),
    o('coin', 'Give him some money, and wish him well.', 'He takes it, and thanks you. He goes off down the street, and you stand and listen. He is still doing it; you can hear it on the stones. He is leaving out every other step, for you', { money: -50, stress: 5 }),
  ],
});
