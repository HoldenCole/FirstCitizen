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
}
export const HEIR_ORDER = ['foe', 'desk', 'knew', 'sib'] as const;
export type HeirScene = (typeof HEIR_ORDER)[number];
export const HEIR_TITLES: Record<HeirScene, string> = { foe: 'A Man Comes to See What You Are', desk: 'The Bottom Drawer', knew: 'That Is Not How He Did It', sib: 'The Other One' };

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
    ][t.v % 3]}`,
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
