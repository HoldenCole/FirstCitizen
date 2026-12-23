// What a man is thought to be (R618). A great many of the small things he does move nothing but his own peace of mind: they
// are done at his own table, to people who will never vote. But they are seen, and they add up. Four words are kept for
// him: kind and hard, frank and close. When one of them has been earned often enough it comes back to him, from a stranger;
// and years later once more, from nearer home. What he is called stands on his own page, and is said of him when he is dead.
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import { told, type Pick } from './scenae';
import { BENTS, bentOf, type Bent } from './moresState';
import { isWard } from './childState';
import { isCaptive } from './captiveState';
import { age, player } from './util';

const FIRST = 4, AGAIN = 9, LEAD = 2, APART = 14;
const OTHER: Record<Bent, Bent> = { kind: 'hard', hard: 'kind', frank: 'close', close: 'frank' };
interface Beat { image: string; title: string; text: (s: GameState) => string; opts: (s: GameState) => (Pick & { less?: number })[] }
const wife = (s: GameState): Person | undefined => { const w = s.people[player(s).spouseId ?? '']; return w?.alive ? w : undefined; };
const small = (s: GameState): boolean => player(s).childrenIds.some((c) => { const p = s.people[c]; return p?.alive && age(s, p) >= 3 && age(s, p) < 14; });

const SCENES: Record<Bent, [Beat, Beat]> = {
  kind: [
    { image: '🚪', title: 'The Bench in the Passage', text: () => 'There are more people on the bench in the passage than there were last year, and they are not clients. One has a letter that she cannot read. One has a brother in the cells. One has come about the goat, and will not be told that there is no goat. Your doorkeeper used to send such people away. He says that it is no use now. Somebody has been telling them that the man in this house is soft.\n\nHe says "soft" as one says it of a floor.',
      opts: () => [
        { say: 'Have them in, for an hour every morning.', then: 'It is an hour, and then it is two. You learn what a goat costs. By the summer there is hardly a street on this side of the hill where somebody does not get up when you go past', g: { clients: 6, popularity: 3, stress: 3 } },
        { say: 'Let the steward see to them, and pay what is fair.', then: 'He pays, and writes it down under "Weather". Nobody complains of him. The bench is empty by noon, and most of them go home with something', g: { money: -400, popularity: 4 } },
        { say: 'Have the door kept shut for a month.', then: 'It is very quiet. On the fourth day you catch yourself listening for the goat', g: { stress: -4, popularity: -1 }, less: 2 },
      ] },
    { image: '🧺', title: 'He Says That You Will Not Remember', text: () => 'There is a man in the hall with a basket, about thirty, in a clean tunic. He says that you will not remember. You do not. He says that he had been on that bench, with his mother, when he was so high; it was about a letter; and you had read it to them yourself, and then you had read it again, more slowly, and left something out.\n\nHe has a shop now, by the river, and two men under him. He puts the basket on the table. It is full of eels. "She knew what it said," he tells you. "She only wanted to see if you would."',
      opts: () => [
        { say: 'Ask him what you had left out.', then: 'He tells you. It is not very much, to have been carried about for so long by two people. He has brought it to give back to you, it seems, along with the eels', g: { stress: -9, popularity: 2 } },
        { say: 'Ask after his mother.', then: 'She is outside. She would not come in, he says; she did not want to be a trouble. She is sitting on the bench', g: { stress: -6, clients: 3 } },
        { say: 'Ask him whether he votes in your tribe.', then: 'He laughs, and then he sees that you meant it, and says that he does. So do both of his men. He goes home with the basket under his arm. You had thought that it was a present, too', g: { influence: 6, clients: 4, stress: 4 }, less: 1 },
      ] },
  ],
  hard: [
    { image: '💰', title: 'Nobody Is Late', text: (s) => `The man who owes you for the mules has paid. He was not due until the autumn. He counted it out on the table, twice, and asked you to look it over while he was still there.\n\nYou had not said anything to him. You think about that, afterwards. The cook did not look up when you came through the kitchen. ${small(s) ? 'There had been children on the stairs, making a noise, and then there were not.' : 'There had been somebody singing, behind the storeroom, and then there was not.'}`,
      opts: (s) => [
        { say: 'Let it stand. A house runs the better for it.', then: 'It does. The accounts are right to the last coin that month, and the month after. Dinner is on the table when you sit down', g: { influence: 6, money: 300, stress: 3 } },
        { say: 'Give him back a tenth, for being early.', then: 'He thanks you, and does not believe it. He is seen in the street holding the coins up to the light, one after another. But he tells people, and for once it is a story with your name in it that they can laugh at', g: { money: -60, popularity: 3, dignitas: 1 }, less: 2 },
        small(s) ? { say: 'Go up to the children, and ask what the game was.', then: 'They tell you, standing in a row. It had rules. By the time that you have been told them all it is not a game any more, and they are looking at you to see if they may go', g: { stress: 4 }, less: 2 }
          : { say: 'Ask the cook what there is for dinner.', then: 'He tells you everything that is in it, and what he gave for it, and where. He has got as far as the onions before you understand that he is defending himself', g: { stress: 4 }, less: 2 },
      ] },
    { image: '🏠', title: 'Home Before You Were Expected', text: (s) => `You have come home a day early, and by the garden, because of the mud. Somebody is playing a pipe in there, and not well. There is a smell of sausages. You can hear ${wife(s) ? 'your wife laughing, and' : 'your steward laughing, and'} a voice that you know doing an imitation of another voice that you know. It is very like. It is asking who has moved the lamp.\n\nYou are standing in the dark with your hand on the gate.`,
      opts: (s) => [
        { say: 'Go in.', then: 'The pipe stops first. They all stand up. There is a place laid for you before you have got your cloak off, and the sausages have been taken away, and somebody has moved the lamp back', g: { dignitas: 2, stress: 8 } },
        { say: 'Go round to the front, and make a noise on the step.', then: `It takes them about as long as it takes to say a prayer. When the door is opened there is a grave face behind it, and nothing in the air but a little smoke. ${wife(s) ? 'Your wife' : 'Your steward'} asks if the road was bad. You say that it was`, g: { stress: 3 }, less: 1 },
        { say: 'Do the voice yourself, through the gate.', then: 'There is a dreadful silence. Then there is one person laughing, who cannot stop, and has plainly tried to; and then it is all of them. You are given a sausage. Nobody does the voice again; but in the morning somebody is singing behind the storeroom', g: { stress: -12 }, less: 4 },
      ] },
  ],
  frank: [
    { image: '🗣', title: 'Two Men at the Corner', text: () => 'Two men have stopped you at the corner by the basilica. They are partners, in hides, and you know them a little. One of them says that the other has had more than his half. They have been to a lawyer and to an uncle.\n\n"We agreed to ask somebody who would tell us," says the fat one. "It was the only thing that we did agree on. And then we both said the same name." Neither of them looks as if he had enjoyed it.',
      opts: () => [
        { say: 'Hear them both, and say which of them it is.', then: 'It is the fat one. You say so. He goes a dark red, and opens his mouth, and the other man takes him by the sleeve. They go off angry with you, but they go off together, and the whole street of the tanners knows it by the evening', g: { dignitas: 3, influence: 4, stress: 2 } },
        { say: 'Ask which of the two of them wants to know.', then: 'Neither of them does. They had wanted it to be over, and had thought that this would be the way. You walk down to the river with them, and nobody mentions the money', g: { influence: 2, stress: -4 } },
        { say: 'Say that you would sooner not.', then: '"There," says the thin one. "He could have said that he was busy." They thank you quite warmly', g: { stress: -1 }, less: 1 },
      ] },
    { image: '🍷', title: 'The Dinner You Were Not Asked To', text: () => 'There was a dinner last night, on the other side of the hill. There were nine people at it, and you have dined with every one of them. You hear of it from a tenth, who is embarrassed, and drops things.\n\nIt was for the poem. Their host has finished it at last; it is in eleven books. He had wanted you there more than anybody, it appears. He had gone so far as to have the letter written. And then he had said: "But he will tell me."',
      opts: () => [
        { say: 'Send for the poem, and read it.', then: 'You read it in four nights. The ninth book is good. You write and tell him so, and what you think of the others, and for a month there is no answer. Then there is a parcel. It is the ninth book, by itself, and on the outside he has written your name', g: { influence: 4, dignitas: 2, stress: 2 } },
        { say: 'Write that you have heard it was a great success.', then: 'He writes back that it was. You have both been very polite. You are asked to the next one', g: { influence: 5, stress: 4 }, less: 3 },
        { say: 'Dine at home.', then: 'There is a cold fowl, and it is quite good, and you say so to the cook, who believes you', g: { stress: -5 } },
      ] },
  ],
  close: [
    { image: '🤫', title: 'The Price of Fish', text: () => 'A man has come to see you whom you have met three times. He is somebody\'s secretary. He does not say whose, and he sees that you have not asked. He talks about the price of fish. Then he tells you something, quite shortly, in the same voice: who is to be accused next month, and by whom, and what it is really about.\n\n"They told me that you were a wall," he says. "A man can lean on one."',
      opts: () => [
        { say: 'Thank him for what he said about the fish.', then: 'He is pleased with that. He comes again before the winter, and once in the spring, and there is always something about fish', g: { influence: 8 } },
        { say: 'Warn the man who is to be accused.', then: 'You put nothing in writing. He leaves for the country that same night, and nobody can think how he knew. The secretary can. He does not come again', g: { influence: 3, dignitas: 2, stress: 3 }, less: 1 },
        { say: 'Ask what he will tell the next man about you.', then: 'He considers it. "That you asked," he says. There is no reproach in it. He finishes his wine, and he pays you a compliment on the wine, and that is the last that you see of him', g: { stress: 4 }, less: 2 },
      ] },
    { image: '🕯', title: 'What Do You Think of Them?', text: (s) => `${wife(s) ? 'Your wife' : 'Your steward'} has been going through the names for a dinner, and you have said yes to some of them and no to the others. It is late. The list is finished. ${wife(s) ? 'She' : 'He'} does not get up.\n\n"I have lived in this house with you all this time," ${wife(s) ? 'she' : 'he'} says, "and I know whom you will have to dinner. But I do not know what you think of any of them. I do not know if you like the soup." It is not a complaint. ${wife(s) ? 'She' : 'He'} seems really to be asking.`,
      opts: (s) => [
        { say: 'Go down the list, and say.', then: `You take them one by one. It is like drawing nails. Somewhere about the fifth name ${wife(s) ? 'she' : 'he'} begins to laugh, and has to put a hand on the table. When you have come to the end of it the lamp wants oil, and you find that you have no opinion of the soup`, g: { stress: -11, ...(wife(s) ? { op: 10, said: 'You told her what you really thought of them all' } : {}) }, less: 3 },
        { say: 'Say that you like the soup.', then: `"Well," says ${wife(s) ? 'she' : 'he'}, "that is something." There is soup on the next day, and on the day after, and you cannot now see any way of stopping it`, g: { stress: -3 } },
        { say: 'Ask why it should matter.', then: `${wife(s) ? 'She' : 'He'} looks at you, and rolls up the list. It is a good list. The dinner is a great success, and everybody says afterwards how well you had seated them`, g: { influence: 5, stress: 4 } },
      ] },
  ],
};
const step = (s: GameState, b: Bent): 0 | 1 | undefined => { const n = Number((s.sflags.mosTold ?? '').split(',').filter((x) => x.startsWith(b)).length); return n > 1 ? undefined : (n as 0 | 1); };
const at = (s: GameState): boolean => { const pc = player(s); return pc.alive && !pc.exiled && s.player.inRome && !isWard(s) && !isCaptive(s) && age(s, pc) >= 18 && !s.player.soldier && !s.player.command && !s.player.staffPost && s.princepsId !== pc.id; };
/** The word that has been earned, and has not been said to him yet. */
export function dueBent(s: GameState): Bent | undefined {
  return BENTS.filter((b) => { const k = step(s, b), n = bentOf(s, b); return k !== undefined && n >= (k ? AGAIN : FIRST) && n - bentOf(s, OTHER[b]) >= LEAD; }).sort((a, b) => bentOf(s, b) - bentOf(s, a))[0];
}
for (const b of BENTS) for (const k of [0, 1] as const) {
  const x = SCENES[b][k], id = `mores_${b}${k ? '_2' : ''}`;
  EVENTS[id] = told({ id, image: x.image, title: () => x.title, valid: at }, {
    beat: (s) => ({ text: x.text(s), opts: x.opts(s).map(({ less, ...p }) => (less ? { ...p, g: { ...p.g, unbent: [b, less] as [Bent, number] } } : p)) }), acts: 1, who: b === 'close' && k ? wife : undefined,
    then: (s) => {
      s.sflags.mosTold = [...(s.sflags.mosTold ?? '').split(',').filter(Boolean), id.slice(6)].join(',');
    },
  });
}
/** Each month (turn.ts): in a quiet one, and not often. No dice. */
export function moresMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || !at(s) || s.stats.monthsPlayed - (s.flags.mosAt ?? -99) < APART) return;
  const b = dueBent(s); if (!b) return;
  s.flags.mosAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: `mores_${b}${step(s, b) ? '_2' : ''}`, ctx: {} });
}
