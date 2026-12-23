// The words of a man's first polling day (engine/primaComitia.ts): the one who comes for him, the one who speaks against
// him, each because of something he did, the visitor at noon, and the last men in the lane. A `D` is the deed as the
// speaker tells it, a whole sentence; `N` is his name.
import type { Nature } from '../engine/natura';

type Says = (n: string, d: string) => string;
/** Before the ballot law of 139 BC a man gave his vote aloud to the teller at the bridge; after it he scratched a name on wax. */
export const how = (tablets: boolean): string => (tablets ? 'how to write your name' : 'what to say to the teller');

/** The one who comes for him. */
const FOR: Partial<Record<Nature, Says>> & { plain: Says[] } = {
  hot: (n, d) => `Somebody is shouting your name in the middle of the line. It is ${n}. “Do you know what he did? ${d} Nobody else did! Not one of you!” The men on both sides of him have moved a little away.`,
  timid: (n, d) => `${n} is in the line. He has gone red, because people are listening to him, but he goes on. “I only say what happened. ${d} That is all. I do not like crowds. I came because of that.”`,
  proud: (n, d) => `${n} has come with his people behind him, and the line makes room. He does not lower his voice. “${d} I do not forget such things. My people have been told that they do not forget them either.”`,
  warm: (n, d) => `${n} has been talking since sunrise. “You must understand how it was. No, let me begin before that. Well. ${d} So I said, the day that man asks for anything, I shall be there.” The men round him have heard it twice already.`,
  greedy: (n, d) => `${n} has brought nine men and has counted them. “${d} I put a price on that at the time,” he says to the line, “and I pay what I owe. Nine votes and my own. Then we are level.”`,
  learned: (n, d) => `${n} is explaining you to a farmer. “There are two questions. Can he speak? You will hear him. Does he stand by a man? I can answer that one. ${d}” The farmer thinks about it. “That will do,” he says.`,
  plain: [
    (n, d) => `${n} is in the line, with a dozen men who came because he asked them. A stranger wants to know why. “${d.replace(/\.$/, ',')}” says ${n}. “That is why.”`,
    (n, d) => `You had not asked ${n} to come. He is there at the rope with his neighbours, and he tells anybody who will listen. “${d} I was glad of it then. Today I can do something about it.”`,
  ],
};
/** The one who speaks against him. */
const AGAINST: Partial<Record<Nature, Says>> & { plain: Says[] } = {
  hot: (n, d) => `Further down there is another voice, and it is louder. ${n} has climbed on a mounting block. “Ask him! ${d} Ask him about that, and then vote for him if you can!” Men are leaving their places to hear the rest.`,
  timid: (n, d) => `Further down stands ${n}. He will not look at you. He speaks low, to one man at a time, and each of them turns round to stare. “${d} I should not be telling you. Do not say that you had it from me.”`,
  proud: (n, d) => `${n} has come to the field too, and stands where the whole line must pass him. “${d}” He says it once to every ten men, in the same words, and adds nothing. He has a face that people believe.`,
  sly: (n, d) => `Further down, ${n} is being fair to you. “A gifted man. I say it freely. I have only the one thing against him. ${d} But you must judge for yourselves.” They are judging.`,
  warm: (n, d) => `Further down, ${n} has tears in his eyes. “I liked him. And then, well, I will tell you what then. ${d} You think that you know a man.” An old farmer pats him on the shoulder.`,
  greedy: (n, d) => `Further down, ${n} is telling the line what you cost him. “${d} I have the figures at home. Do you want a man like that near the public money?”`,
  plain: [
    (n, d) => `Further down the same line stands ${n}, and he has a story too. “${d.replace(/\.$/, ',')}” he says. “I thought that you should hear it before you vote. Not after.”`,
    (n, d) => `${n} is here as well, forty paces on. He tells it without raising his voice. “${d} I was there. I am the man it was done to.” Nobody near him laughs.`,
  ],
};
const pickSays = (t: typeof FOR, k: Nature, i: number): Says => t[k] ?? t.plain[i % t.plain.length];
export const forHim = (k: Nature, i: number, n: string, d: string): string => pickSays(FOR, k, i)(n, d);
export const againstHim = (k: Nature, i: number, n: string, d: string): string => pickSays(AGAINST, k, i)(n, d);

export const LINE_OPEN: ((unit: string) => string)[] = [
  (u) => `The first ${u} are called, and you go down the line from the back, as every candidate does. You have never been the man in the white toga before.`,
  (u) => `The ${u} go into the pens. Your nomenclator walks half a step behind you and says names, and you say them after him. You have never done this before.`,
  (u) => `It takes the ${u} a long time to form up. You start at the end of the nearest line, and hold out your hand for the first time to people who can give you something.`,
];

/** What the great man says when he is asked to stand at the bridge. */
export const GREAT_SAYS: Partial<Record<Nature, string>> = {
  hot: '“Of course I will! Why did you not ask me yesterday? Out of the way, there!”',
  timid: '“Here? In front of everybody? Well. If you think that it will help.”',
  proud: '“You may tell people that I offered,” he says.',
  sly: '“Gladly,” he says. “You will remember it. I shall, too.”',
  greedy: '“That is worth something,” he says pleasantly. “We can settle what, another time.”',
  warm: '“My dear boy, I thought that you would never ask. My feet hurt, let us go now.”',
  learned: '“There is a precedent for it,” he says, and tells you the precedent all the way to the bridge.',
};
export const GREAT_PLAIN = '“Yes,” he says, and gives you his arm.';

/** How the last hour looks, by how the count stands. */
export const LAST: Record<'ahead' | 'level' | 'behind', string> = {
  ahead: 'Your friends have stopped counting, and have begun to be polite to each other. You have not stopped. One lane is still full, of men from the hills who set out before midnight. Nobody has spoken to them all day.',
  level: 'Your friends have counted it three times and have three answers. It will be settled by the lane that is still full: men from the hills, who set out before midnight and are tired, and have been promised things by everybody.',
  behind: 'Your friends have gone quiet. One of them says that it is only the city, and that the country is always late. There is one lane still full, men from the hills who set out before midnight. They are all that is left to win.',
};
