// Raising the one who will have the house (R592): six scenes between four and fifteen, about two years apart. Each leaves a
// mark on the child, which is told in a line on the child's page, and comes back to mind when the house changes hands
// (engine/educatio.ts plays them). `k` of a choice names the mark.
import type { Beat, Pick } from '../engine/scenae';
import type { StatKey } from '../engine/types';

export interface Raised {
  n: string; age: number; f: boolean; he: string; him: string; his: string; tie: string;
  mother: string; steward: string; poor: boolean;
}
export type RaiseKey = 'dark' | 'lie' | 'race' | 'came' | 'ask' | 'last';
/** The ages at which each may come. */
export const RAISE: Record<RaiseKey, { from: number; to: number; title: string; image: string; beat: (r: Raised) => Beat }> = {
  dark: {
    from: 4, to: 6, title: 'Something in the Corner', image: '🕯',
    beat: (r) => ({
      text: `It is the middle of the night, and somebody is standing beside your bed, breathing. It is ${r.n}. There is something in the corner, ${r.he} says. It has been there since the lamp went out. It has got a lot of legs, and it has asked for ${r.him} by name.\n\nThe nurse is asleep; the nurse, ${r.n} tells you, was the first person it ate. ${cap(r.he)} has walked here by ${r.him}self, all the way along the passage in the dark, with one hand on the wall. The other hand has got hold of your blanket.`,
      opts: [
        p('went', 'Get up, and go and see what it wants.', `You take the lamp and a stick. You have a word with it. It is a cloak on a peg, but you do not say so; you say that it was sorry, and that it had got the wrong house. ${r.n} listens from behind your knees. ${cap(r.he)} is asleep before you have found the bed`, { stress: -3, op: 6 }),
        p('bed', 'Lift up the blanket.', `${cap(r.he)} is all elbows, and very cold in the feet. You do not sleep again. Towards morning ${r.he} says, without waking up, "Not this one. This one is mine"`, { stress: 1, op: 8 }),
        p('back', `Tell ${r.him} that there is nothing there, and send ${r.him} back.`, `${cap(r.he)} looks at you. Then ${r.he} goes. You hear the hand going along the wall the whole way, and stopping, and going on. ${cap(r.he)} never comes again. In the morning ${r.he} says that it was a cloak`, { stress: 2, op: -3 }),
      ],
    }),
  },
  lie: {
    from: 6, to: 8, title: 'The Honey Jar', image: '🍯',
    beat: (r) => ({
      text: `There was a whole jar of honey in the store, and now there is half of one. The girl who does the lamps is to be whipped for it. She is about nine. She stands in the yard with her chin up, and says that it was not her, and then does not say anything else.\n\n${r.n} is standing beside you, holding your hand. The hand is sticky. ${cap(r.he)} has seen you look down at it. ${cap(r.he)} looks at the girl, and up at you, and the whole of what ${r.he} is going to be goes across ${r.his} face, one after the other, like people passing a window.`,
      opts: [
        p('waited', 'Wait. Say nothing, and do not let go of the hand.', `It is a long time. The cook has picked up the strap. "It was me," says ${r.n}, so quietly that ${r.he} has to say it again, and the second time it is a shout. The girl is let go. She walks past ${r.him} without looking. That evening there is a dead beetle on ${r.his} pillow, a very good one, and nobody knows who put it there`, { stress: 2, op: 3 }),
        p('told', 'Hold up the hand, so that everybody can see it.', `${cap(r.he)} goes red to the neck. Nobody laughs. The girl does not even look pleased. ${cap(r.he)} is set to clean lamps for a month, with her, and by the end of the month ${r.he} can do it with ${r.his} eyes shut, and has learnt eleven words that ${r.he} is not to say at table`, { op: -2, dignitas: 1 }),
        p('shield', 'Say that you ate it yourself.', `The strap is put away. Nobody believes you, and nobody can say so. ${r.n} looks up at you as people look at a statue that has moved. ${cap(r.he)} is very good for four days. It is not until years later that you wonder what it was, exactly, that you taught ${r.him}`, { stress: -1, op: 7, popularity: 1 }),
      ],
    }),
  },
  race: {
    from: 8, to: 10, title: 'Last but One', image: '🏃',
    beat: (r) => ({
      text: `${r.f ? `They are all to say a piece before the mothers, at the house of the woman who teaches them, and ${r.n} has the third one. ${cap(r.he)} gets as far as the swans. Then ${r.he} stops. ${cap(r.he)} looks at the swans, wherever they are, and they have nothing more to say to ${r.him}. A girl with a ribbon says it for ${r.him}, all through to the end, and is given the cake.` : `The boys are to race on the Field, twice round the post, and the fathers have come out to watch and pretend that they are talking about something else. ${r.n} starts well. ${cap(r.he)} looks round, to see if you are looking, and that is the end of it. ${cap(r.he)} comes in last but one. The last one has a bad leg.`}\n\n${cap(r.he)} is walking towards you now. ${cap(r.he)} is taking a very long time to do it. All the other people are very busy with their sandals.`,
      opts: [
        p('again', `"Again," you say. "Just the two of us."`, `${r.f ? 'You say it together, behind the stable, until you both know it, and you are never able afterwards to hear the word "swan" with a straight face' : `You run it with ${r.him}, in your good shoes, when everybody has gone. You lose. You really do lose. You have to lie down on the grass, and ${r.he} stands over you, blowing, and tells you where you went wrong`}. ${cap(r.he)} practises every morning for a year`, { stress: -3, op: 7, health: -1 }),
        p('talked', 'Talk about something else, all the way home.', `You talk about bridges. You had not known that you knew so much about them. As you come to the door ${r.he} puts a hand into yours and says, "I know what you are doing"`, { stress: -1, op: 4 }),
        p('hard', 'Say what your father would have said.', `It takes about as long to say as it did when he said it. ${r.n} does not cry. ${cap(r.he)} says "Yes," and "No," in the right places, and looks at a point on your belt. You know the point. ${cap(r.he)} is never last again, at anything, and never again looks round to see if you are there`, { stress: 3, op: -6 }),
      ],
    }),
  },
  came: {
    from: 10, to: 12, title: 'The Day You Said You Would', image: '🐴',
    beat: (r) => ({
      text: `You promised it weeks ago, at breakfast, with your mouth full. You were to go up the river today, you and ${r.n}, and find the place where the kingfisher is. There is a basket. It was packed last night, and it has been unpacked and packed again, to make sure.\n\nAnd there is a man in the hall. He has come about the other thing. It cannot wait, he says, and he is quite right, it cannot. ${r.n} is sitting on the bottom step with ${r.his} boots on. ${cap(r.he)} has heard. ${cap(r.he)} has begun, very slowly, so that nobody shall have to ask, to undo one of them.`,
      opts: [
        p('came', 'Send the man away. Go up the river.', `You do not find the kingfisher. You find a dead sheep, which is a great success, and it rains, and the bread gets into the wine. The other thing goes wrong, as you had been told that it would. "Was it very important?" ${r.he} asks you, about a week after. You say no`, { influence: -3, money: -60, stress: -6, op: 10 }),
        p('late', '"An hour," you say. "Keep your boots on."', `It is four hours. ${cap(r.he)} has kept them on. There is time to get as far as the second bridge, and you both agree that a second bridge is a fine thing. ${cap(r.he)} has eaten the whole basket, and is sick over the side of it`, { stress: 1, op: 2 }),
        p('never', 'Tell the boy to put the horse back, and take the man into your study.', `It goes very well. It is worth all the trouble. When you come out the basket is on its shelf, and ${r.he} is doing sums. "It does not matter," says ${r.n}. "It is probably dead anyway"`, { influence: 4, money: 80, stress: 2, op: -7 }),
      ],
    }),
  },
  ask: {
    from: 12, to: 14, title: 'A Question at Table', image: '🍲',
    beat: (r) => ({
      text: `There are people to dinner. ${r.n} is allowed to sit at the end, now, if ${r.he} does not talk. There has been a story, and everybody has laughed at it, about a man whom you got the better of, years ago: how he had to sell up, and what he looked like when he did it.\n\n"What happened to him?" says ${r.n}.\n\nNobody had wondered. "After," ${r.he} says. "Did he have anybody?" It is a clear voice, and it carries. The guests look into their cups. They are waiting to hear what you will say, and so is ${r.he}.`,
      opts: [
        p('truth', '"He had two daughters," you say. "I do not know. I never asked."', `It is not a good end for a dinner. They go home early. ${r.n} stays, and helps to put out the lamps, and does not say anything until the last one. "You could ask now," ${r.he} says. You do ask. One of them keeps a shop in Capua. You buy a great many combs`, { stress: 2, dignitas: -1, op: 6, money: -20 }),
        p('law', '"He lost," you say. "Somebody does. Remember it."', `${cap(r.he)} does remember it. You can see ${r.him} put it away, as one puts away a knife. The talk goes on. A guest tells you, going out, that you have a sharp one there, and you say that you know it`, { influence: 2, op: 1 }),
        p('hush', `Tell ${r.him} that children at table do not speak.`, `"No, father," says ${r.n}. ${cap(r.he)} goes on eating ${r.his} fish, quite neatly, and takes out the bones, and lays them all in a row along the edge of the dish, facing you`, { dignitas: 1, stress: 1, op: -4 }),
      ],
    }),
  },
  last: {
    from: 14, to: 16, title: 'Up on the Roof', image: '🌙',
    beat: (r) => ({
      text: `You have gone up to see about a tile, and ${r.n} is there already. ${cap(r.he)} is lying on ${r.his} back with ${r.his} heels up on the ridge. You did not know that people went up here. There is a cushion, and a good many plum stones. It has been going on for years.\n\n"You can see the whole of it," ${r.he} says. ${cap(r.he)} moves over. In a few weeks ${r.f ? 'they will begin to ask you whom she is to marry' : 'he will put on a man\'s toga, and you will have to shake hands'}. After a time ${r.he} says, to the sky, "What is it like? Being you?"`,
      opts: [
        p('honest', `Tell ${r.him}.`, `You begin with the good parts, and find that you have gone on. It gets dark. You tell ${r.him} about the thing that you did at twenty, and you have never told that to anyone. "Oh," says ${r.n}. And then: "I should have done that too." You had forgotten the tile`, { stress: -8, op: 10 }),
        p('joke', '"It is mostly tiles," you say.', `${cap(r.he)} laughs so much that ${r.he} has to hold on. It is said in the house for ever after: when anything is dull, or hard, or there is a death, somebody will say that it is mostly tiles`, { stress: -5, op: 6 }),
        p('duty', '"You will find out," you say. "Come down. You will break your neck."', `${cap(r.he)} comes down. ${cap(r.he)} brings the cushion. You put your hand under ${r.his} elbow at the ladder, and it is not needed; it is a good, hard elbow. The next time you go up there is nothing there but the plum stones`, { stress: 1, op: -1 }),
      ],
    }),
  },
};
function cap(t: string): string { return t.charAt(0).toUpperCase() + t.slice(1); }
function p(k: string, say: string, then: string, g: Pick['g']): Pick { return { k, say, then, g }; }

/** What each leaves in the child: a gift that grows, or shrinks. */
export const LEAVES: Record<string, [StatKey, number]> = {
  went: ['martial', 1], bed: ['learning', 1], back: ['martial', 2], waited: ['learning', 2], told: ['stewardship', 1], shield: ['intrigue', 2],
  again: ['oratory', 2], talked: ['learning', 1], hard: ['martial', 2], came: ['learning', 1], late: ['stewardship', 1], never: ['stewardship', 2],
  truth: ['oratory', 2], law: ['intrigue', 2], hush: ['intrigue', 1], honest: ['oratory', 2], joke: ['oratory', 1], duty: ['stewardship', 1],
};
/** How it is told on the child's page: "At five …" */
export const KEPT: Record<string, (r: { n: string; he: string; him: string; his: string }) => string> = {
  went: () => 'you got up in the night, and spoke to the thing in the corner', bed: () => 'you lifted up the blanket', back: (r) => `you sent ${r.him} back alone in the dark`,
  waited: (r) => `${r.he} owned up to the honey, and you had waited for it`, told: () => 'you held up the sticky hand for everybody to see', shield: (r) => `you told a lie for ${r.him}, about the honey`,
  again: (r) => `${r.he} came in last but one, and you said "Again"`, talked: () => 'you talked about bridges, all the way home', hard: (r) => `you told ${r.him} what your father would have said`,
  came: () => 'you went up the river, and found a dead sheep', late: (r) => `you were four hours late, and ${r.he} had kept ${r.his} boots on`, never: () => 'you did not go up the river',
  truth: () => 'you said at table that you had never asked', law: () => 'you said, "He lost. Somebody does"', hush: (r) => `you told ${r.him} that children do not speak`,
  honest: (r) => `you told ${r.him} what it is like to be you`, joke: () => 'you said that it was mostly tiles', duty: () => 'you said, "You will find out"',
};
/** How it comes back, when the child has the house: he is the one who remembers, and the man who did it is dead. */
export const BACK: Record<string, string> = {
  went: 'There is a cloak on a peg in the corner, and it has a great many legs. "We have spoken about this," you tell it. You have said it aloud, in his voice.',
  bed: 'You wake in the night, and you have moved over to the edge, to leave room. You are a grown man, and it is his bed.',
  back: 'The passage is as long as it ever was. You have a lamp, and you put your hand on the wall all the same, and there is a place worn in it, at the height of a child\'s shoulder.',
  waited: 'There is honey at breakfast. You look at your hand. He had stood there and held it, and had never said a word, and it was the longest that anyone had ever waited for you.',
  told: 'You have cleaned a lamp. You did it without thinking, with your eyes shut, sitting at his desk, and then you had to look for somewhere to wipe your fingers.',
  shield: 'You find the steward\'s book for that year, and it is written down. "Honey, half a jar. The master says it was him." The steward has put a very small mark after it.',
  again: 'You run up the steps. You always do. At the top you hear yourself say it, "Again," and there is nobody behind you, blowing, and holding his side.',
  talked: 'You have to cross a bridge to get there. There are eleven arches. You were told how it was done, once, every stone of it, by a man who was making it up.',
  hard: 'Somebody does well, and looks round at you to see if you saw. You feel your face begin to do what his used to do. You had not known that you had it. It fits.',
  came: 'There is a cushion-cover in the chest with a brown stain, bread and wine and river. They ask you if it is to go. You take it away from them.',
  late: 'His boots are by the door. They have been cleaned. You sit down on the bottom step across from them, and wait; you find that you have no idea how long.',
  never: 'You go up the river by yourself. It takes no time at all. It was there the whole while, on a post, as blue as anything, and it looks at you, and goes.',
  truth: 'A box has come from Capua, with a very civil note. It is combs. There is an account with her that nobody in the house can explain, and you say that it is to go on.',
  law: 'A man is ruined by something that you have signed. It was quite fair. You wait to be sorry, and what comes to you is a dish of fish, and his voice, and people laughing.',
  hush: 'You sit in his place, at dinner. It is a good dinner. Nobody at the table says anything at all until you have, and you wonder how he stood it.',
  honest: 'You go up on the roof. It is all still there. You know now what it is like, being him, and he had it right, all but the part about sleeping.',
  joke: 'The lawyer reads it to you for an hour. He asks if there is anything that you would like to say. "It is mostly tiles," says somebody at the back, one of the old slaves; and the whole room goes.',
  duty: 'You are signing something, late, with a bad pen. It is quite an ordinary evening. So that is what it is like, you think. He might have said.',
};
