// A great day comes back (R555). What a common soldier did on a dated day (data/dayChoices.ts) is kept in s.sflags.dies
// ("hannibal.trebia:1:0:0:-26197": the day, which of the three ways (3: it failed him), won, hurt, the month), and a year or more afterwards it
// is asked about once. The Trebia, Lake Trasimene and Cannae each have a scene of their own, by what he did there; any
// other day comes back in somebody else's question. No dice but those of a choice.
import type { GameState } from './types';
import { EVENTS } from './events';
import { DAYS } from '../data/dayChoices';
import { told, type Beat, type Ctx } from './scenae';
import { absMonth } from './courts';
import { isCaptive } from './captiveState';
import { nickOf } from './soldierState';
import { player } from './util';
import * as fx from './effects';

interface Stood { key: string; i: number; won: boolean; hurt: boolean; at: number }
export const daysStood = (s: GameState): Stood[] => (s.sflags.dies ?? '').split('|').filter(Boolean).map((x) => { const [key, i, w, h, at] = x.split(':'); return { key, i: Number(i), won: w === '1', hurt: h === '1', at: Number(at) }; }).filter((d) => DAYS[d.key]);
const asked = (s: GameState, k: string): boolean => (s.sflags.diesAsked ?? '').split('|').includes(k);
/** "kept hold of his shield" said to him: "kept hold of your shield". */
export const toHim = (t: string): string => t.replace(/\bhis\b/g, 'your').replace(/\bhim\b/g, 'you').replace(/\bhe\b/g, 'you').replace(/^was\b/, 'were').replace(/\byou was\b/g, 'you were');

/** What he did there; or, if it went against him, what was done to him. */
const was = (d: Stood): string => (d.i < 3 ? toHim(DAYS[d.key][d.i].mark) : 'went forward, and somebody hit you, and you looked at the sky for a time');
const mate = (s: GameState): string => nickOf(s.player.soldier?.comrades[0] ?? s.player.mates?.[0]?.n ?? '');
const camp = (s: GameState): boolean => !!s.player.soldier;

const TREBIA = (s: GameState, d: Stood): Beat => {
  const n = mate(s), here = camp(s) ? 'You are on a river bank with the rest of them, waiting for a bridge of boats' : 'You are at the ferry, with a load of tiles, waiting for the man';
  return [
    { text: `${here}, and there is sleet in the wind. You have been stamping your feet for some time before you notice it. Then you notice that you are opening and shutting your right hand.\n\n"You always do that," somebody says. "${here.includes('rest of them') ? 'All this winter' : 'Every winter'}. What is it that you are counting?"`, opts: [
      { say: 'Tell him that it is to see whether the hand still shuts.', then: '"And if it does not?" he says. You tell him about the men who had their fingers shut for them. After a time he puts his own hand under his arm', g: { stress: -4, bent: 'frank' as const }, k: 'told' },
      { say: 'Say that you are cold.', then: 'It is a perfectly good answer. You put the hand in your cloak, where it goes on by itself', g: { stress: 1 }, k: 'cold' },
      { say: 'Make them all do it.', then: 'They think that you are mad. They do it all the same, a whole row of them, stamp and shut, stamp and shut, like men treading grapes. Nobody has a bad hand that day', g: { dignitas: 1, bond: 3 }, k: 'all' },
    ] },
    { text: `There is a heel of bread in your cloak. There is always one; you put it there every morning, and you eat it at night when it is as hard as a hoof, and you have never told anybody why.\n\nToday it has fallen out in front of people. "He is afraid of starving," says one of them, and they laugh, and it is not badly meant. ${n ? `${n.charAt(0).toUpperCase()}${n.slice(1)} is not there to be asked about it.` : 'There is nobody there who could be asked about it.'}`, opts: [
      { say: d.hurt || !d.won ? 'Say: "I was on the Trebia."' : 'Say: "We had bread on the Trebia."', then: 'It takes a moment to go round. An old man at the back, whom you had not noticed, gets up without a word and shows you what is in his own cloak', g: { stress: -5, dignitas: 1 }, k: 'said' },
      { say: 'Pick it up, and break it, and give it round.', then: 'It has to be broken with a stone. There is about a mouthful for each. They eat it, because of your face', g: { stress: -3, popularity: 1 }, k: 'round' },
      { say: 'Laugh with them.', then: 'You laugh with them. Afterwards you go back for it, when they have gone, and a dog has been there before you', g: { stress: 3, bent: 'close' as const }, k: 'laughed' },
    ] },
    { text: `A man stops in front of you in the road. He is short; he comes up to your collar-bone. He looks at you with his head back, as one looks at a house. "Say something," he says.\n\nYou ask him what he wants you to say. "That is it," he says. "That is the voice. You had me by the shield-strap, and you said: Next." He has a wife with him, and a boy who is already taller than he is. "This is the one," he tells them.`, opts: [
      { say: 'Say that you do not remember him.', then: '"No," he says. "There were a great many of us." He does not seem to mind. He pays for your dinner. He had wanted for a long time to pay for something', g: { stress: -4, clients: 1 }, k: 'honest' },
      { say: 'Say that you remember him very well.', then: 'He turns round to his wife. "You see?" he says. You had thought that it would be a small lie, but it does not look small on him', g: { stress: -1, clients: 1, popularity: 1 }, k: 'kind' },
      { say: 'Ask him who came after him.', then: 'He considers it honestly. "A fair lad," he says. "I looked back, and you had only the strap." You had not known until then that it was a thing that you had been going to ask', g: { stress: 3, dignitas: 1 }, k: 'after' },
    ] },
    { text: `${here}, and there is sleet in the wind, and the water is brown. It is not even a large river. You have told yourself so since the morning.\n\nA boy goes by you, down to the edge, with a bucket, whistling. His cloak is much too long for him; it is trailing in the wet. You have him by the hood before you know it. He looks up at you, with the bucket. "What have I done?" he says.`, opts: [
      { say: 'Tuck up his cloak for him, into the belt.', then: 'You tuck it up all round, as one does for a small child. He stands still for it. He is too much astonished to do anything else. "Now you can go," you say', g: { stress: -5, bent: 'kind' as const }, k: 'tucked' },
      { say: 'Tell him what the water does to a cloak.', then: 'You tell him. You had not told anyone, and it is no longer than that: it fills, and then it is heavy. He listens with great attention. He goes down to the river with his arms held out from his sides', g: { stress: -3, dignitas: 1 }, k: 'told' },
      { say: 'Fill the bucket for him.', then: 'You go in as far as the knee. It is only a river. You give him back his bucket, and he says that he had been going to do that', g: { stress: -4, health: -1 }, k: 'filled' },
    ] },
  ][d.i];
};
const TRASIMENE = (s: GameState, d: Stood): Beat => {
  const at = camp(s) ? 'There is a mist this morning, up from the low ground, and the pickets have come in out of it one by one, saying who they are' : 'There is a mist this morning, right up to the door, and people go by in it whom one hears and does not see';
  return [
    { text: `${at}.\n\nYou are standing with your back against a wall. You had not decided to. A shape comes up, quite fast, with something long in its hand, and stops a yard from you. You have hold of it by the wrist before it can speak. It is a boy with a loaf.`, opts: [
      { say: 'Let him go, and give him something for the loaf.', then: 'He takes it, and rubs his wrist. "Who did you think I was?" he says. You tell him that that was the whole of the difficulty', g: { money: -2, stress: -3 }, k: 'paid' },
      { say: 'Hold on until you have seen his face.', then: 'You hold on until you have seen his face. It is a perfectly ordinary face. He tells everybody about it, and for some time you are the man who does that', g: { stress: -1, popularity: -1 }, k: 'face' },
      { say: 'Go indoors till it has lifted.', then: 'It lifts about the third hour. You sit with your back to the hearth, and count what you can hear: a cart, a hen, two women. There is no more in it than that', g: { stress: -4 }, k: 'indoors' },
    ] },
    { text: `${at}. You have walked up out of it. You do that. There is a hill, and at the top of it one comes out through the lid into the sun, and it lies there below, all white, as level as a table.\n\nThere is another man up there already, with one arm. He does not turn his head. "I listen for it," he says. "There is never anything. I come every time." He moves over, to make room for you.`, opts: [
      { say: 'Stand beside him till it lifts.', then: 'You stand there. It goes off in rags, and there are fields, and somebody ploughing. "There," he says, as if you had both been asked to put it back', g: { stress: -6, bent: 'kind' as const }, k: 'stood' },
      { say: 'Ask him where he was.', then: '"Down there," he says. "You were up here. I heard you all go by." It is not said as a reproach. You go down by different ways', g: { stress: 4, dignitas: 1 }, k: 'asked' },
      { say: 'Tell him that nobody could have gone back down.', then: '"No," he says. "We used to say so to each other, that you could not." He has a very quiet voice for such a big man', g: { stress: 2, bent: 'kind' as const }, k: 'could' },
    ] },
    { text: `You have a small knife. It has gone thin with sharpening. ${camp(s) ? 'It is no use for anything in camp, and you have been asked more than once' : 'It is of no use for anything in the house, and you have been asked more than once'} why you keep such an edge on it.\n\nToday a man comes up who has bought a string of old army gear, and wants to know what a thing is worth. It is a shoulder-strap, off a mail shirt, cut through. It has been in water. "They get them out with rakes, up there by the lake," he says. "Who would want to cut a good strap?"`, opts: [
      { say: 'Buy it from him.', then: 'He would have let you have it for less. You have it in the box with the knife. They do not take up much room', g: { money: -3, stress: -4 }, k: 'bought' },
      { say: 'Show him how it was done, on the strap of his bag.', then: 'It takes you about as long as it takes to say it, and you do it with your eyes shut. His bag falls on his foot. He looks at the knife, and packs up his things, and goes to find another customer', g: { stress: -2, dignitas: 1 }, k: 'showed' },
      { say: 'Tell him that it is worth nothing.', then: '"That is what I thought," he says. He drops it in the road. You leave it there till it is dark', g: { stress: 3, bent: 'frank' as const }, k: 'nothing' },
    ] },
    { text: `${at}.\n\nThere is a place in your side that knows it before you do. It knew it last night. You put your hand there and wait for the noise to begin, and nothing begins. ${camp(s) ? 'The cooks are up' : 'Somebody is opening a shop'}. You would give a good deal, on such mornings, to be able to see as far as a tree.`, opts: [
      { say: 'Walk out to a tree.', then: 'You choose it from memory, and go, with your hand out. It takes a hundred and twelve paces. It is wet, and rough, and exactly where it was. You stand and hold on to it till you can see the next', g: { stress: -6 }, k: 'tree' },
      { say: 'Go and stand by whoever is making the noise.', then: 'You are given an onion to cut up. It is a great thing, an onion. Nobody asks you what you have come for; you had thought that they did not know', g: { stress: -4, bond: 2 }, k: 'onion' },
      { say: 'Lie down, and pull the blanket over your head.', then: 'It is white in there as well', g: { stress: 3 }, k: 'blanket' },
    ] },
  ][d.i];
};
const CANNAE = (_s: GameState, d: Stood): Beat => ({
  text: `Someone has asked about Cannae. They always do, in the end, when there has been wine; and since Rome won it there are a very great number of men who were there. This one is telling it with cups. Here is Hannibal, and here are the two consuls, and here, he says, putting down a fig, was he.\n\n${d.i < 3 ? `You ${toHim(DAYS['hannibal.cannae'][d.i].mark).replace(' at Cannae', '')}` : 'You were in the middle of it, with your arms held to your sides by other men'}. The fig is nowhere near it.`,
  opts: [
    { say: 'Move the fig.', then: 'You move it about an inch. "There was no room there for a man to lift his arm," you say. He looks at you, and at the inch. After that he lets you have the cups', g: { dignitas: 2, stress: -2 }, k: 'moved' },
    { say: 'Eat the fig.', then: 'It is a moment before they laugh, and he laughs last, but he does laugh. The battle has to be broken off', g: { stress: -4, popularity: 1 }, k: 'eaten' },
    { say: 'Let him tell it.', then: 'He tells it very well. You learn that it was on the whole a splendid thing to have been at. On the way home you try to find it like that, and for as far as the corner you very nearly can', g: { stress: 1, bent: 'kind' as const }, k: 'let' },
  ],
});
/** Any other day, in three voices: a recruit, a child, a man who says that he was there. */
const OTHER: ((s: GameState, d: Stood) => Beat)[] = [
  (s, d) => ({ text: `"They say that you were there," says ${camp(s) ? 'the new man. He has been getting ready to say it since supper' : 'the baker\'s boy. He has brought the bread himself today, on purpose'}. He wants to know what it was like. He has heard that there were trumpets.\n\nYou ${was(d)}. ${d.hurt ? 'You still have the place where they sewed you.' : 'You had not a scratch on you from it.'} It is not very easy to get trumpets into that.`, opts: [
    { say: 'Tell him just that.', then: 'He waits for the rest. "And then?" he says. You tell him that then it was evening. He goes off thinking about it, and he does not ask the next man', g: { dignitas: 1, stress: -3 }, k: 'just' },
    { say: 'Give him the trumpets.', p: fx.checkChance(s, 'oratory', 5), then: 'You give him the trumpets, and an eagle, and a general on a white horse. He goes away walking differently. It gets back to you at the end of the month, with an elephant in it', g: { popularity: 2, bond: 3 }, bad: 'You give him the trumpets. "My uncle was there as well," he says, slowly. "He never said that there was a horse"', bg: { dignitas: -1, stress: 2 }, k: 'trumpets' },
    { say: 'Ask him what he would have done.', then: 'He tells you, at some length, and with gestures. There are four of him by the end. You say that you wish that he had been there, and it is quite true', g: { stress: -4 }, k: 'what' },
  ] }),
  (s, d) => ({ text: `A little girl has got you by the thumb. She belongs to ${camp(s) ? 'the woman who sells sausage at the gate' : 'the people across the way'}, and she has been told that you were in a battle. She would like to know if it was a big one. She has one eye shut, to see you better.\n\nYou think about it. You ${was(d)}. You had not thought about its size.`, opts: [
    { say: 'Say that it was about as big as this street.', then: 'She looks down the street, all the way, to where the dog is. "That is big," she says', g: { stress: -4 }, k: 'street' },
    { say: 'Say that you could only see the man in front.', then: '"Was he big?" she says. You say that he was. She is entirely satisfied, and gives you back your thumb', g: { stress: -3, bent: 'frank' as const }, k: 'front' },
    { say: 'Say that you have forgotten.', then: '"You can not have," she says, with the one eye. It is the only time that you are ever caught out in it', g: { stress: 1, bent: 'close' as const }, k: 'forgot' },
  ] }),
  (_s, d) => ({ text: `There is a man at the baths with a scar right down him, and he is telling a circle of people how he got it. He got it, he says, at the very place where you got ${d.hurt ? 'yours' : 'nothing at all'}. He has the general's name right. He has the river on the wrong side.\n\nYou ${was(d)}. You would have been about ten paces from him. He sees you looking.`, opts: [
    { say: 'Nod to him, as to a man whom you know.', then: 'He goes on, but he goes on a little more quietly. Afterwards he comes up to you, dripping. "It was a boar," he says. "At my cousin\'s. I had to say something." You have him to dinner; he is very good company', g: { clients: 1, stress: -3 }, k: 'nod' },
    { say: 'Tell him which side the river was.', then: 'He thinks about it with his mouth open. Then he turns round, scar and all, and tells them the whole thing again from the other bank', g: { dignitas: 1, stress: -2 }, k: 'river' },
    { say: 'Get dressed.', then: 'You hear them laugh as you go down the steps, at the good part. You had not remembered that there was a good part', g: { stress: 1 }, k: 'dressed' },
  ] }),
];
const OWN: Record<string, (s: GameState, d: Stood) => Beat> = { 'hannibal.trebia': TREBIA, 'hannibal.trasimene': TRASIMENE, 'hannibal.cannae': CANNAE };
const TITLES: Record<string, string> = { 'hannibal.trebia': 'The River Again', 'hannibal.trasimene': 'Mist', 'hannibal.cannae': 'The Battle of the Cups' };
const VOICES = ['Were There Trumpets?', 'How Big Was It?', 'The Man with the Scar'];

EVENTS.dies_redit = told({
  id: 'dies_redit', image: '🌫', title: (_s, c) => TITLES[String(c.k)] ?? VOICES[Number(c.v ?? 0)] ?? VOICES[0],
  valid: (s, c) => !isCaptive(s) && daysStood(s).some((d) => d.key === c.k),
}, { beat: (s, c) => { const d = daysStood(s).find((x) => x.key === c.k); return d && (OWN[d.key] ?? OTHER[Number(c.v ?? 0)] ?? OTHER[0])(s, d); } });

/** How long a day lies before anybody asks. */
const SINCE: Record<string, number> = { 'hannibal.trebia': 11, 'hannibal.trasimene': 13, 'hannibal.cannae': 18 };
const WINTER = (m: number): boolean => m >= 10 || m <= 1;
/** One of his days comes back, in a month with nothing else in it: at most one in eight months, and each once. */
export function diesScene(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  if (!s.sflags.dies || isCaptive(s) || !player(s)?.alive || player(s).exiled) return undefined;
  if (absMonth(s) - (s.flags.diesAt ?? -1e6) < 8) return undefined;
  const others = (s.sflags.diesAsked ?? '').split('|').filter((k) => k && !OWN[k]).length;
  const d = daysStood(s).find((x) => !asked(s, x.key) && absMonth(s) - x.at >= (SINCE[x.key] ?? 16) && (x.key !== 'hannibal.trebia' || WINTER(s.month)) && (x.key !== 'hannibal.cannae' || x.won) && (OWN[x.key] || others < OTHER.length));
  if (!d) return undefined;
  s.flags.diesAt = absMonth(s);
  s.sflags.diesAsked = [...(s.sflags.diesAsked ?? '').split('|').filter(Boolean), d.key].join('|');
  return { eventId: 'dies_redit', ctx: { k: d.key, ...(OWN[d.key] ? {} : { v: others }) } };
}
