// The small world of a man who is out of affairs (R555): the exile in his town or on his island, the man who has withdrawn
// from Rome, and the old man who has retired to his villa. Four people next door, who grow older as he does; a quarrel
// about a wall, a school, a garden. Played by engine/parvusOrbis.ts, a scene every eight months or so, in this order.
import type { Pick } from '../engine/scenae';
import { inWords } from '../engine/house';

const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
/** A man's age in words. */
export const ageWords = (n: number): string => (n <= 20 || n >= 100 ? inWords(n) : `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${inWords(n % 10)}` : ''}`);

export interface Orbis {
  /** the town ("Smyrna"), or '' for a man at his own villa */
  town: string;
  /** they speak Greek there, and have Greek names */
  gr: boolean;
  isl: boolean;
  /** the town of a king who took him in */
  court: boolean;
  /** condemned, and not merely gone to the country */
  exile: boolean;
  /** the old man next door, the woman at the oven, the boy, the schoolmaster */
  a: string; w: string; b: string; m: string;
  /** the boy's age now, and the whole years since the first scene */
  boy: number; years: number;
  me: string;
  age: number;
  did: (scene: string) => string;
  /** his chance before the bench of the place, by his oratory; and at a thing done quietly */
  talk: number; sly: number;
}
export interface OrbisScene { id: string; image: string; title: string; beat: (t: Orbis) => { text: string; opts: Pick[] } }
const at = (t: Orbis): string => (t.town ? `${t.isl ? 'on' : 'at'} ${t.town}` : 'here');
const bench = (t: Orbis): string => (t.gr ? 'the council' : t.isl ? 'the officer who has the island' : 'the magistrates of the town');

/** The first three again, for a second town, or for a son of the house who comes to the same pass as his father. */
export const ITERUM: Record<string, OrbisScene['beat']> = {
  ficus: (t) => ({
    text: `There is a hole in the wall between your yard and the next, at about the height of a man's knee. A hen comes through it in the morning, walks round your yard once, as if she were thinking of taking it, and goes home. On the ninth day there is an egg under the bench.\n\nThe wall belongs to a man called ${t.a}. He is sixty-four, and is looking over it. "That is my hen," he says. He looks at the egg for a long time. "I do not know whose that is," says ${t.a}.`,
    opts: [
      { say: 'Hand it to him over the wall.', then: 'He takes it, and holds it up to the sun with one eye shut. It is good. He goes in without a word; and at noon there is a knock, and a boy with half of an omelette on a tile', g: { stress: -4, bent: 'kind' }, k: 'gave' },
      { say: 'Boil it, and invite him.', then: `It is a small egg. You sit there on both sides of it. ${t.a} takes the top off with his thumbnail, like a man who has done it for a living, and pushes the salt across to you`, g: { stress: -4, bent: 'kind' }, k: 'ate' },
      { say: 'Say that it was laid on your land.', then: 'His whole face lights up. He asks you to wait. He comes back with a stool, and a cousin, and a case about a swarm of bees that his grandfather lost', g: { stress: -3, bent: 'hard' }, k: 'law' },
    ] }),
  furnus: (t) => ({
    text: `You have been sending for your bread. It comes hard. Today you have found out why: ${t.w}, who has the oven, has two shelves, and the lower one is for strangers. She tells you so herself, when you ask. She is past forty, and floured to the elbow. She is not ashamed of it.\n\n"It is not dear," says ${t.w}. "It is only from yesterday." Everybody in the shop is looking at the upper shelf, so as not to look at you.`,
    opts: [
      { say: 'Ask how long one is a stranger.', then: `She has to think. She asks the others. There is a man there who came from two villages off, when he was four, and he says that it depends. ${t.w} reaches up. "You can have that one," she says, "since you asked"`, g: { stress: -5 }, k: 'truth' },
      { say: 'Say that you like it hard.', then: 'It is a lie, and it is a handsome one, and she knows both. You have hard bread for a month. After that you find a soft one at the bottom of the basket, underneath, where one might think that it had got by mistake', g: { stress: -2, dignitas: 1 }, k: 'nothing' },
      { say: 'Put down twice the money.', then: 'She gives you what you have paid for: two loaves, from the lower shelf', g: { money: -1, stress: 1 }, k: 'paid' },
    ] }),
  murus: (t) => ({
    text: `Somebody has been at your letters. Nothing has gone. They have been put back in a pile, very straight, and there is a thumb on the third one, in honey. On the fourth day you come home early, and there he is, under the table: ${t.b}, who belongs to ${t.w}, and is ${ageWords(t.boy)}.\n\n"I was not reading them," says ${t.b}. That is quite true. He cannot read. He had been looking to see if there was one with a picture.`,
    opts: [
      { say: 'Draw him one, and write under it what it is.', then: `It is a ship, you say. He says that it is a shoe. You write SHIP under it, and he goes over the letters with his finger, and asks you to do a shoe. By the winter you have got as far as ELEPHANT, and ${t.b} is writing them himself`, g: { stress: -6 }, k: 'taught' },
      { say: 'Take him home by the ear.', then: `${t.w} takes over the other ear. She says that she is sorry. There is a loaf at the door in the morning, and your letters, after that, are never so straight again`, g: { stress: 1, bent: 'hard' }, k: 'sent' },
      { say: 'Read him the one with the honey on it.', then: 'He listens to the end. It is about a lease. "Is it always that?" he asks you', g: { stress: -2, bent: 'kind' }, k: 'none' },
    ] }),
};

export const ORBIS: OrbisScene[] = [
  { id: 'ficus', image: '🍇', title: 'The Fig Over the Wall', beat: (t) => ({
    text: `The house next to yours belongs to ${t.a}, and so does the fig tree, but a third of the tree is on your side. He is sixty-four. He comes out in the mornings and counts. He counts what is on the branches, and then he stands on a stone, looks over the wall, and counts what is on the ground.\n\n"Eleven," says ${t.a} this morning. It is the first thing that anybody ${at(t)} has said to you without being paid for it. ${t.gr ? 'He says it in Greek, and holds up his fingers for you as well.' : 'He holds up his fingers as well, as one does for people from Rome.'}`,
    opts: [
      { say: 'Pick them up, and hand him the eleven.', then: `He counts them again on his own side. "Twelve," says ${t.a}. He thinks about that for some time. In the evening there is a fig on the top of the wall, by itself, on a leaf`, g: { stress: -4, bent: 'kind' }, k: 'gave' },
      { say: 'Eat one, looking at him.', then: `He watches it go down. "Well?" he says. You say that it wants another week. He is so angry that he brings you, a week later, one that is ripe`, g: { stress: -3, bent: 'hard' }, k: 'ate' },
      { say: 'Ask him what the law is here about branches.', then: `He knows what it is. He knows all of it, with the names of the cases. You are there until noon. You understand by then that he has not had anybody to talk to about it since his brother died`, g: { stress: -2 }, k: 'law' },
    ] }) },
  { id: 'furnus', image: '🌾', title: 'At the Oven', beat: (t) => ({
    text: `The oven is ${t.w}'s. She is past forty, with forearms like a rower's, and she sells the bread by weight, with her thumb nowhere near the scale, so that you can see it. You have sent a slave for it until today. Today you have come yourself.\n\nThe talk stops. There are five women and a man with a goose. ${t.w} looks you up and down. ${t.exile ? '"Is it you that they sent away?" she says. "What did you do?"' : '"Is it you that used to be somebody?" she says. "What was it?"'} She wants to know. The goose wants to know.`,
    opts: [
      { say: 'Tell her the truth, in one sentence.', then: `It turns out that it can be done in one. You had never tried. ${t.w} thinks it over. "I knew a man who did that," she says, "at Corinth." She gives you the loaf from the back, where they are not burned`, g: { stress: -5, bent: 'frank' }, k: 'truth' },
      { say: 'Tell her that you did nothing at all.', then: `"That is what they all say," says ${t.w}. It is not unfriendly. It appears that you are not the first. The one before you had kept bees`, g: { stress: -2 }, k: 'nothing' },
      { say: 'Pay for the bread, and wish them good day.', then: 'You shut the door behind you. It is a thin door. You learn from it that you are proud, that you are ill, that you poisoned someone, and that you will be back tomorrow, because of the crust', g: { stress: 1, dignitas: 1 }, k: 'paid' },
    ] }) },
  { id: 'murus', image: '📜', title: 'The Boy on the Wall', beat: (t) => ({
    text: `There is a boy on the wall. He belongs to ${t.w}, he is ${ageWords(t.boy)}, and he has been there since you sat down to write. You have done a page. He has watched all of it, with his mouth open, as other boys watch a man shoe a horse.\n\n"What does it say?" asks ${t.b}. You look at it. It says that you are bearing everything with a level mind. "Which bit is my name?" he says.`,
    opts: [
      { say: 'Show him his name, and give him the pen.', then: `He gets it wrong five times, and the sixth time he gets it right, and then there is no stopping it. He writes it on the wall, on the step, and on the goose. He is back in the morning before you are up. "What else is there?" says ${t.b}`, g: { stress: -6, bent: 'kind' }, k: 'taught' },
      { say: 'Tell him that he must ask the schoolmaster.', then: `"He costs money," says ${t.b}. He gets down on his own side. You go on with the page. You find that you have written "level" twice`, g: { stress: 1, bent: 'hard' }, k: 'sent' },
      { say: 'Tell him that his name is not in it.', then: 'He looks sorry for you. "Then who is going to read it?" he says', g: { stress: 2, bent: 'frank' }, k: 'none' },
    ] }) },
  { id: 'terminus', image: '⚖', title: 'One Foot', beat: (t) => ({
    text: `The boundary stone has moved. It was in line with the well, and now it is in line with the bucket. It is a foot, along the whole length of the garden, and ${t.a} was seen to go out on Tuesday night with a lamp and a crowbar.`.replace('on Tuesday night', 'on a night with no moon') + `\n\nIt is known at the oven before you have finished measuring. By noon there are two parties. ${t.w} says that it was always by the bucket. The man with the goose says that his father had told him that it was by the well. Nobody has been so happy ${at(t)} for years, and they all look at you, to see what a man from Rome does about a foot.`,
    opts: [
      { say: `Bring it before ${bench(t)}, and speak yourself.`, p: t.talk, then: `You speak for an hour about a foot of ground. You have been listened to by worse men about provinces. They find for you, and ${t.a} is made to move it back in front of everybody. He does it very well. He says that it was the frost`, g: { stress: -4, dignitas: 2 }, bad: `You speak for an hour, and it is a great deal too good. They look at one another. A man who can talk like that, they say, could make anything sound like a foot. They find for ${t.a}`, bg: { stress: 4, dignitas: -1 }, k: 'court' },
      { say: 'Let him have the foot.', then: `Nobody knows what to make of it. ${t.a} least of all. He walks up and down on it for a day. He does not plant anything there. He asks you over the wall, in the end, if you are ill`, g: { stress: -3, popularity: 1 }, k: 'gave' },
      { say: 'Go out with a crowbar, on the next night with no moon.', p: t.sly, then: `In the morning it is in line with the well. ${t.a} stands and looks at it for a long while. "Frost," says he. He looks at your hands. After that he always nods to you`, g: { stress: -8 }, bad: `He is sitting on it. He has brought a cushion. "I thought that it might be tonight," says ${t.a}. He moves over. You sit there, the two of you, until it is light, and neither of you gives an inch`, bg: { stress: -1 }, k: 'night' },
    ] }) },
  { id: 'hortus', image: '🌿', title: 'What to Put In', beat: (t) => ({
    text: `There is a bed along the south wall with nothing in it. ${t.a} says that it is a sin. He says that nobody has put anything there since the tenant before the last, and that the soil is good, and that he will watch.\n\nIt has come to the time of year when one must decide. If you put in leeks you will eat them this winter. If you put in roses you will have them the summer after next. ${t.a} would put in an olive. "They say fifteen years," he tells you, "before it is anything." He looks from the bed to you, working it out.`,
    opts: [
      { say: 'Leeks.', then: 'You have never in your life eaten a thing that you had put into the ground. They are thin and rather bitter. You send some to everybody', g: { stress: -4, health: 1 }, k: 'leeks' },
      { say: 'Roses.', then: `${t.w} comes to look when they are in, and says that one cannot eat them. She comes again to look when they are out, and does not say it`, g: { stress: -5, money: -12 }, k: 'roses' },
      { say: 'The olive.', then: `It is a stick. You put it in with your own hands, and ${t.a} treads it down for you. "Fifteen years," he says again. Neither of you says any more about it. You water it at dusk, when nobody is looking`, g: { stress: -6, money: -4 }, k: 'olive' },
    ] }) },
  { id: 'ludus', image: '📚', title: 'The Roof of the School', beat: (t) => ({
    text: `The roof of the school has come down. It came down at night, so that nobody was hurt but Hector, whose bust was under it. ${t.m} has the school, and thirty boys, and one good cloak. He is standing in your doorway in the cloak. He has practised what he is going to say, and has forgotten it.\n\nHe has nowhere to put them. The bath will not have them. The temple would, but there is the priest. You have a porch on the shady side. "They would be very quiet," says ${t.m}. He is an honest man, and he goes red.`,
    opts: [
      { say: 'Pay for the roof.', then: `It costs what a dinner used to cost you, one of the middling ones. They put up a stone about it, with your name, and two mistakes. ${t.m} is in despair about the mistakes. You would not have them touched`, g: { money: -300, dignitas: 3, stress: -3 }, k: 'roof' },
      { say: 'Lend him the porch.', then: 'They are not quiet. They are there for a year and two months. You learn Homer again, from the beginning, in thirty voices, through a door, and some of it has been altered since you were at school', g: { stress: -4, bent: 'kind' }, k: 'porch' },
      { say: 'Tell him that you need the porch.', then: '"Naturally," says he. "Of course." He thanks you for having heard him. They have it in the fish-market until the spring, and you may hear them from your porch when the wind is that way', g: { stress: 3, bent: 'hard' }, k: 'refused' },
    ] }) },
  { id: 'quaestio', image: '🪨', title: 'What the Boy Wants to Know', beat: (t) => ({
    text: `${t.b} is ${ageWords(t.boy)}. ${t.did('murus') === 'taught' ? 'He writes a better hand than you do now, and he comes in by the door.' : 'He has had two winters at the school, and he comes in by the door now.'} He is sorting your letters for you by who they are from. There is one heap which is much smaller than it was, and he has noticed that.\n\n"When you were there," he says, "and you went out into the street, did everybody know who you were?" You say that a good many did. "And did you know who they were?" says ${t.b}.`,
    opts: [
      { say: 'Say that you had a man to tell you.', then: `He thinks that this is the finest thing that he has ever heard. He goes behind you to the oven the whole of the next week, a step to the left, and says into your ear: "The man with the goose"`, g: { stress: -7, bent: 'frank' }, k: 'man' },
      { say: 'Say no.', then: `He nods. He puts the letter in the smaller heap. "I know everybody," says ${t.b}. He is quite right; he does. It takes you some days to be rid of it`, g: { stress: 1, dignitas: 1 }, k: 'no' },
      { say: 'Tell him to mind the order of the months.', then: 'He minds it. They are very well sorted. He does not ask you anything until the summer', g: { stress: 2, bent: 'frank' }, k: 'mind' },
    ] }) },
  { id: 'febris', image: '🤒', title: 'The Shutters', beat: (t) => ({
    text: `There is a fever ${at(t)}. The shutters are up all along the street, and for two days there has been no smoke from the oven. ${t.a} has shouted it to you over the wall, with a cloth on his mouth: it is ${t.w}. ${t.b} has gone for water three times this morning. Nobody has gone in.\n\nIn Rome you would have sent a doctor, and asked after her on the third day. There is no doctor. There is a man who does mules.`,
    opts: [
      { say: 'Go in, and sit up with her.', p: 0.75, then: `She is not grateful at all. She tells you that you wring out a cloth like a senator. On the fifth night she sleeps. ${t.b} is asleep too, on the flour. In the morning you light the oven, under her orders, given from the bed, and burn everything`, g: { stress: -4, popularity: 2 }, bad: `On the fifth night she sleeps. On the sixth it is you who are lying there. You remember very little of it. There was a cloth, and somebody said a number of times that you were as heavy as a door`, bg: { health: -12, popularity: 3 }, k: 'sat' },
      { say: 'Send the mule-doctor, and pay him.', then: `He gives her what he gives to mules, a third part of it. She is up in nine days. She has never forgiven it. "He looked at my teeth," says ${t.w}`, g: { money: -25, stress: 1 }, k: 'mules' },
      { say: 'Put up your own shutters.', then: `She lives. It has nothing to do with you. When the oven is lit again you stand and wait for your turn, and she gives you your loaf, and it weighs what it ought to, and it is from the front`, g: { stress: 6 }, k: 'shut' },
    ] }) },
  { id: 'heredes', image: '⚱', title: 'The Other Side of the Wall', beat: (t) => ({
    text: `Nobody has counted the figs for three days. On the fourth you got up on the stone yourself and looked over. ${t.a} was sitting against the trunk with his hat on. He was ${ageWords(64 + t.years)}, and there was nothing the matter with him.\n\nHe has left a will. It is mostly about law. There is a nephew, from ${t.gr ? 'Ephesus' : 'Tibur'}, who reads it out in the garden with his foot on the stone. ${t.did('terminus') === 'gave' ? '"The foot along the wall," it says, "I leave to my neighbour, to whom it belongs. I took it to see what he would do."' : t.did('terminus') === 'night' ? '"To my neighbour," it says, "my crowbar."' : '"To my neighbour," it says, "the third part of the figs, being those on his side; and he is to count them."'}`,
    opts: [
      { say: 'Walk behind the bier.', then: `You are the only one there who can say what he was like, so that they turn to you for it. You say that he had known the law about branches. It is thought to be very well put. You find that you cannot go on`, g: { stress: 3, popularity: 2 }, k: 'walked' },
      { say: 'Offer the nephew a price for the tree.', then: `He had been going to cut it down, for the light. He takes fifteen denarii. You have the gate made in the wall the same week. In the mornings now it is you who comes out`, g: { money: -15, stress: -2 }, k: 'tree' },
      { say: 'Say nothing, and count what is on the ground.', then: 'Eleven. You count them again. You leave them where they are till the evening, in case anybody should look over', g: { stress: 4 }, k: 'counted' },
    ] }) },
  { id: 'ephebus', image: '⛵', title: 'Somewhere Else', beat: (t) => ({
    text: `${t.b} is ${ageWords(t.boy)}, and has a beard, or says so. He has shut the door behind him, which he never does. There is a ship. That is to say, there are always ships; but he has asked, and it would take him.\n\nHe wants to see it. He means Rome. He has had it from you for ten years, a street at a time, and he could find his way from the Capena Gate to your house in the dark. "I have not told her," says ${t.b}. He means the oven. "Is it like what you said?"`.replace('There is a ship. That is to say, there are always ships; but he has asked, and it would take him.', t.town ? 'There is a ship. That is to say, there are always ships; but he has asked, and it would take him.' : 'There is a cart. That is to say, there are always carts; but he has asked, and it would take him.'),
    opts: [
      { say: 'Write him a letter to a friend there, and tell him to go.', then: `He carries it next to his skin. ${t.w} does not speak to you for a month. Then she comes with a loaf, and sits down on your step, where she has never sat, and says: "Was there a wind, do you think?"`, g: { stress: 3, bent: 'kind' }, k: 'letter' },
      { say: 'Tell him that it is not like what you said.', then: `He listens to all of it: the noise, the rents, who gets on and how. You have never been so exact. He goes on nodding. "But I should like to see that," says ${t.b}. He goes in the spring, without a letter, and does not tell you the day`, g: { stress: 5, bent: 'frank' }, k: 'warned' },
      { say: 'Send him to tell his mother first.', then: `One can hear it from your porch. It lasts until dark. In the morning she has sewn eleven denarii into his belt, and he goes with everybody looking on, and the goose. He has a clean neck. She had seen to that`, g: { stress: -1 }, k: 'mother' },
    ] }) },
  { id: 'corona', image: '🏆', title: 'The Prize', beat: (t) => ({
    text: `${t.m} gives a prize once in the year, for speaking. It is a wreath, and a cheese. He has asked you to be the judge, since ${t.exile ? 'you have been condemned by the best speakers in the world' : 'you have heard the best speakers in the world'}; he said it in all innocence, and did not know where to look afterwards.\n\nThere are nine boys. Eight of them say what Achilles might have said. The ninth is the son of the man with the goose. He gets as far as "O", and stops, and stands there with the tears running into his collar, and does not go away. The whole town is on benches.`,
    opts: [
      { say: 'Give it to the boy who spoke best.', then: 'He is the son of the councillor, and he had been certain of it. He takes the wreath, and gives the cheese to his slave to carry. You think that he will go far, and you are sorry about it', g: { dignitas: 1, stress: 1 }, k: 'best' },
      { say: 'Give it to the ninth.', then: 'There is an outcry. You stand up, and tell them that you have seen three consuls do the same thing, and that only one of them stayed till the end. It is not quite true. The man with the goose brings you an egg every market-day until you die, or he does', g: { popularity: 3, stress: -6 }, k: 'ninth' },
      { say: 'Divide the cheese in nine.', then: `It is a hard cheese, and it takes some time. ${t.m} says that it was a judgment like Solon's. He looks as if he might cry himself. He had been hoping, you find out, for a slice`, g: { stress: -4, bent: 'kind' }, k: 'nine' },
    ] }) },
  { id: 'spectaculum', image: '🏺', title: 'One of the Sights', beat: (t) => ({
    text: `A young man with a guide has stopped at your gate. He is on his way to see ${t.court ? 'the tombs of the old kings' : t.gr ? 'a tomb of Homer; there is one in every town along here' : 'the cave of the Sibyl'}, and he had an hour. ${t.exile ? 'The guide is telling him, in a low voice, who lives here, and what for.' : 'The guide is telling him, in a low voice, who lives here, and what he used to be.'} He has got the year wrong.\n\nThe young man has a good Roman face; you think that you knew the grandfather. He looks at your garden, and at your hat, and at you, with great respect, and you see him getting it ready to tell. "Does he talk?" he asks the guide.`,
    opts: [
      { say: 'Talk.', then: 'You ask him in. You are very good that afternoon; you are better than you have been for years. He writes it down on the ship, and it is all over Rome in the winter, and three of the sayings are by somebody else', g: { influence: 2, dignitas: 1, stress: -4 }, k: 'talked' },
      { say: 'Go on hoeing.', then: 'He stays for a while. It is a well-kept row, and there is something in the back of an old man hoeing. He will tell them that he had seen you, and that you did not say anything, and that it was the finest thing that you had ever said', g: { dignitas: 3 }, k: 'hoed' },
      { say: t.gr ? 'Charge him an obol.' : 'Charge him an as.', then: `He pays it. You give it to the guide, and tell him what year it was. The guide has never been so happy. It is right from now on, and he says it to everybody, and points`, g: { stress: -7, bent: 'hard' }, k: 'obol' },
    ] }) },
  { id: 'nuptiae', image: '💍', title: 'A Witness', beat: (t) => ({
    text: `${t.w} has shut the oven, in the middle of a morning, and has washed, and has come to see you in her other dress. She is ${ageWords(41 + t.years)}. The schoolmaster has asked her. She says it as if it were a thing which the schoolmaster had broken.\n\n${t.m} is ten years younger than she is, and has never in his life been warm enough. "He says that he can help with the accounts," says ${t.w}. "I do not have accounts." She looks at her hands, which are very clean. They need somebody to be a witness, and to stand where her father would. She has thought of everybody else first, and she tells you who they were.`,
    opts: [
      { say: 'Stand where her father would.', then: `You give her hand into his. It is about twice the size of it. She has a wreath on, and flour behind one ear, which everybody has seen but nobody likes to say. You have given away a daughter in your time to a man with nine ancestors, and were not half so nervous`, g: { stress: -8, bent: 'kind' }, k: 'stood' },
      { say: 'Ask her if she wants to.', then: `She has to think. Nobody had put it to her. "He reads to me," says ${t.w} at last, "when I do the kneading. It is about a man who cannot get home." She goes scarlet. "I should like to know if he does," she says`, g: { stress: -6, bent: 'kind' }, k: 'asked' },
      { say: 'Send a present, and stay away.', then: 'You send a silver spoon. It was one of twelve. It hangs over the oven, on a nail, and is shown to people, and has never been put into anything', g: { money: -20, stress: 1 }, k: 'spoon' },
    ] }) },
  { id: 'reditus', image: '🚪', title: `Who Has Been There`, beat: (t) => ({
    text: `There is a man at the gate in a Roman cloak. It is ${t.b}. He is ${ageWords(t.boy)}, and has lost a tooth, and got a trade, and he shakes your hand as they do there now. It is different from how they did it. ${t.did('ephebus') === 'letter' ? 'Your friend had kept him waiting for nine days, and then had been very good.' : 'He had found the house by himself, in the dark, from the Capena Gate. There was somebody else\'s name on it.'}\n\nHe has been everywhere that you told him to go. He sits down on the wall, where he used to, and his feet touch the ground. "They have pulled that down," says ${t.b}. "That is a bath now. Nobody had heard of him." He goes through it all with you, a street at a time. He is as gentle about it as he can be.`,
    opts: [
      { say: 'Ask him if anybody spoke of you.', then: `"Oh, yes," says ${t.b}, too soon. Then he looks at you. "One old man did," he says, "by the fish-market. He said that you had once held up a whole street to let a blind man over." You do not remember it. You think about it a good deal`, g: { stress: -5 }, k: 'spoke' },
      { say: 'Tell him that he has been to the wrong city.', then: `"I think that I must have," he says. He has brought you a thing in his cloak. It is a bit of brick, from the corner of your own street. He had thought that you might like to have it. You have it by you when you write; it keeps the papers down`, g: { stress: -6 }, k: 'brick' },
      { say: 'Ask him what he is going to do now.', then: `He is going to have the oven. He has ideas about it. ${t.w} has heard one or two of them, and one can hear her from here. "It is a very good place, this," says ${t.b}, looking round at it. He has been to see, you understand, so as to be able to say so`, g: { stress: -4 }, k: 'oven' },
    ] }) },
  { id: 'fructus', image: '🧺', title: 'The South Wall', beat: (t) => ({
    text: `${({
      olive: 'It is as high as your shoulder now, and has eleven olives on it. You have counted them. It is years too soon, and they are no larger than beans, and no one but you would call it a crop.',
      roses: 'The roses along the south wall have got into the roof. Everybody who passes breaks one off, and you have given up minding. They have a kind of name for the house because of it.',
      leeks: 'It is leeks again. It has been leeks every year. They are quite good now. People come to you about leeks.',
    } as Record<string, string>)[t.did('hortus')] ?? 'Something has come up along the south wall by itself. Nobody knows what it is. You have not let anybody pull it out.'} You are ${ageWords(t.age)}. Your knees tell you what the weather will be, and they are usually right.\n\nYou were going to do so much, when you had the time. There had been a history. It lies in the box, up to the second book, and ${t.b} has asked you if he may have the backs of it, for the accounts of the oven.`,
    opts: [
      { say: 'Let him have them.', then: 'Your second book goes round the town in the course of a year, wrapped about loaves. More people have read it than read your friends\'. The man with the goose stops you to ask how it ends', g: { stress: -7, popularity: 1 }, k: 'backs' },
      { say: 'Take it out, and go on with it.', then: 'You read what you had written. There is a man in it with your name who is always right. You sit for a time. Then you take a clean sheet, and begin with the wall, and the figs, and it goes quite quickly', g: { stress: -4, dignitas: 1 }, k: 'wrote' },
      { say: 'Tell him that he may have it when you are dead.', then: '"How long do you think?" says he. He sees what he has said. You are the first to laugh. It is as good a question as anyone has asked you', g: { stress: -5, bent: 'kind' }, k: 'dead' },
    ] }) },
  { id: 'arbiter', image: '⚖', title: 'The Old Man Next Door', beat: (t) => ({
    text: `Two of them are standing at your gate, and both of them are talking. One has a goat. It is the other one's hedge that is inside the goat. They have been to ${bench(t)}, who told them to come back after the vintage; and then somebody at the oven said: "Ask him."\n\nIt takes you a moment to see who is meant. They have taken their hats off. There is a boy with them, on the wall, whom you do not know. He is looking at you with his mouth open. You are, it seems, what there is ${at(t)} in the way of an old man who knows the law.`,
    opts: [
      { say: 'Hear them both to the end.', then: 'It takes until dark. It goes back to a grandmother. You give the goat to the one and the hedge to the other, and they are both of them furious, and shake hands on it. "He would have said the same," says somebody at the gate. They mean the one with the figs', g: { dignitas: 2, stress: -6 }, k: 'heard' },
      { say: 'Ask to see the hedge.', then: 'You walk out there, with the two of them, and the goat, and eleven other people. You get down on your knees and look at it. You have decided the affairs of a province in less time, and with less care', g: { popularity: 2, stress: -7 }, k: 'hedge' },
      { say: 'Tell them about the foot.', then: 'You tell them about the stone, the crowbar and the cushion. By the end they have both sat down. Nobody has mentioned the goat for some time. It has got at the south wall', g: { stress: -9, bent: 'frank' }, k: 'foot' },
    ] }) },
];

// —— what comes to him from Rome —————
/** The great days as they reach a man who is not there. `home`: it opens a road back for a condemned man. */
export interface UpheavalPick extends Pick { home?: 1 }
export interface Upheaval { id: string; image: string; title: string; beat: (t: Orbis & { ruler: string; odds: number }) => { text: string; opts: UpheavalPick[] } }
const by = (t: Orbis, sea: string, land: string): string => (t.town ? sea : land);
export const UPHEAVALS: Record<string, Upheaval> = {
  cannae: { id: 'cannae', image: '⚱', title: 'A Number', beat: (t) => ({
    text: `${by(t, 'The skipper has it from a skipper who had it at Tarentum.', 'The carter has it from a man on the road.')} There has been a battle in Apulia. He says a number. Everybody ${at(t)} looks at him as one looks at a drunken man, and he says it again: eighty senators; a consul; the rings off their fingers, by the bushel.\n\nYou know what a legion looks like when it is drawn up. You try to see eight of them, and then the place where they had been. ${t.w} has put a hand on your sleeve. They have all stopped talking, and are waiting for you to be a Roman.`,
    opts: [
      { say: 'Ask for the names.', then: 'He has none. He has only the number. You sit down that night and write out all of those who would have been there, by families, as far as you can remember. It covers both sides of the sheet. In the course of the year you cross out most of it', g: { stress: 10 }, k: 'names' },
      { say: 'Say that Rome has more.', then: 'You say it quite quietly, and go on with what you were doing. They tell it about the place for years. You had to look at your hands, to see what it was that you had been doing', g: { dignitas: 3, stress: 8 }, k: 'more' },
      { say: 'Send the ransom of one man, whoever he may be.', then: 'The Senate has decided that nobody is to be ransomed. It is sent back to you, with a polite letter. You had not thought that you could be so angry, and so proud, about the same sheet of paper', g: { stress: 6, dignitas: 2 }, k: 'ransom' },
    ] }) },
  zama: { id: 'zama', image: '🌿', title: 'It Is Over', beat: (t) => ({
    text: `They have hung something green on the mast. It is over. Hannibal was beaten in Africa, on his own ground, by young Scipio, and Carthage has asked what she must pay. The war is as old as ${t.b} is, or older. There are grown men ${at(t)} who have never known what bread costs when there is no war.\n\nEverybody shakes you by the hand. You find that they take it to be your doing.`.replace('They have hung something green on the mast.', by(t, 'They have hung something green on the mast.', 'The carter has something green on his whip.')),
    opts: [
      { say: 'Let them.', then: 'You are carried to the oven, and given something to drink. You did nothing whatever. You had been a good many years learning how to do that', g: { popularity: 2, stress: -8 }, k: 'let' },
      { say: 'Go up where one can see the road, or the sea, and stay there by yourself.', then: 'You say some names aloud. It does not take as long as you had thought. There are always a few that one forgets, and they come to you at night', g: { stress: -3, dignitas: 1 }, k: 'names' },
      { say: 'Write to Rome, that there will be room for mercy now.', then: 'It is a good letter. It is read by a man who has a great deal to do. He has put on the back of it: "Which one is this?"', g: { influence: 1, stress: 3 }, k: 'mercy' },
    ] }) },
  tiberius: { id: 'tiberius', image: '🪵', title: 'With the Legs of Benches', beat: () => ({
    text: `It is a young man with a law-book who tells you, and he does not know whom he is telling. There was a tribune, a Gracchus, who wanted the public land given out to the poor. On the day of the vote the senators came down from the temple of Good Faith with the legs of broken benches in their hands, and killed him on the Capitol, and three hundred with him, and put them in the river by night. There was not an iron blade in the whole business. He thinks that this is a point in law.\n\nYou had known the benches.`,
    opts: [
      { say: 'Ask him who it was that struck first.', then: 'He tells you. It was a colleague of his, another tribune, with a bit of a chair. You had dined with the man. He had been so careful, always, about the salt', g: { stress: 5, bent: 'frank' }, k: 'first' },
      { say: 'Say that he had it coming to him.', then: 'You say it as one says these things. The young man writes it down. It comes back to you, years after, in somebody\'s history, and by then it does not look so well', g: { stress: 1, influence: 1 }, k: 'coming' },
      { say: 'Say that from today it can be done.', then: 'He does not follow you. "What can?" he says. You tell him that he will see. He has kind eyes, and will be a senator in ten years', g: { stress: 6, dignitas: 2 }, k: 'done' },
    ] }) },
  gaius: { id: 'gaius', image: '🪙', title: 'By Weight', beat: (t) => ({
    text: `The consul Opimius had promised to pay for the head of Gaius Gracchus what it weighed, in gold. A man called Septimuleius brought it to him. It came to seventeen pounds and two-thirds, and there was some surprise. He had taken out the brain, says the letter, and run in lead.\n\nYou read it to ${t.a === '' ? 'nobody' : 'the wall'}, there being nobody else at that hour. They killed three thousand, and the consul has built a temple with what was theirs. It is to Concord.`,
    opts: [
      { say: 'Keep the letter.', then: 'You put it with the one about his brother. There are twelve years between them, and it is the same hand. You think that the hand has got steadier', g: { stress: 4 }, k: 'kept' },
      { say: 'Write to his mother.', then: 'She is living at Misenum. She writes back to you: that they had been good boys, both of them, about their lessons. She speaks of them, they say, as though they were men in the old books', g: { stress: 3, dignitas: 2 }, k: 'mother' },
      { say: 'Burn it, and go and look at the garden.', then: 'Something has got at the lettuces. You are quite glad of it', g: { stress: 1 }, k: 'burned' },
    ] }) },
  social: { id: 'social', image: '🗡', title: 'Italy', beat: (t) => ({
    text: `${by(t, 'No ship has come from Ostia for a month, and then one comes from Brundisium.', 'There are men with spears on the road, and the carter has gone home by the hills.')} The allies have risen. It began at Asculum, in the theatre. They have killed every Roman in the town, and there is a senate now at Corfinium, with consuls of its own, and they have called the place Italica. They have struck a coin. The skipper has one. There is a bull on it, treading down a wolf.\n\nYou turn it over. The oath on the other side is taken by eight men, as you took it. They have the same swords; you had shared a tent with some of them. ${t.gr ? `"Who is it that has rebelled?" asks ${t.w}. She wants to be told slowly. "Were they not Romans?"` : `"But we are allies, here," says ${t.w}. She says it as if she had only now heard the word.`}`.replace('The skipper has one.', by(t, 'The skipper has one.', 'The carter has one.')),
    opts: [
      { say: 'Say: "They had asked to be."', then: 'It is a short answer, and it takes the rest of the evening to explain it. When you have finished it is quite dark, and you have persuaded yourself', g: { stress: 4, dignitas: 1 }, k: 'asked' },
      { say: 'Write to the men you know on the other side.', then: 'You know four. One of them answers. He writes in Oscan, for the principle of the thing, and you cannot read it; and at the bottom, in Latin, he has asked after your knee', g: { stress: 2, influence: -1 }, k: 'wrote' },
      { say: 'Keep the coin.', then: 'You give him the weight of it, and a half more. You are told, afterwards, that it is treason to have one. It is in the box with the brick and the spoon. The bull is very well done', g: { money: -2, stress: 3 }, k: 'coin' },
    ] }) },
  vesperae: { id: 'vesperae', image: '🌑', title: 'The Thirtieth Day', beat: (t) => ({
    text: `King Mithridates sent the same letter to every city in Asia, under seal, to be opened on the thirtieth day. On that day they were to kill whoever spoke Latin: men, women and children, slaves too; and leave them where they fell. They say eighty thousand. At Pergamum it was in the temple, with arrows, while they held on to the god. At Tralles they paid a man to do it, for decency.\n\nThe ones who lived had put off the toga that same night and got into Greek cloaks. ${t.gr ? `You look down at what you are wearing. It is Greek; you have worn it for years, because of the heat. ${t.w} says, not looking at you, that you speak it very well now.` : 'It is a great way off. You say to yourself how far it is. You had a banker at Ephesus.'}`,
    opts: [
      { say: 'Put on the toga, and go out in it.', then: t.gr ? 'It smells of the chest. You go to the oven in it, and back. Nobody does anything. They make room for you. A child asks what it is, and is told, in a whisper, that it is a Roman' : 'It smells of the chest. You go as far as the well in it. You could not have said what it was for; but you noticed that people stood up', g: { dignitas: 4, stress: 4 }, k: 'toga' },
      { say: 'Write down the names of those you knew there.', then: 'There are thirty-one. You had not known that you had so many friends in Asia. You had thought of them as people to whom one wrote about money', g: { stress: 7 }, k: 'names' },
      { say: 'Say nothing in any language for some days.', then: 'It is remarked on. On the fourth day there is a loaf on the step, and nobody has knocked', g: { stress: 3 }, k: 'silent' },
    ] }) },
  sulla: { id: 'sulla', image: '🪖', title: 'Inside the Walls', beat: (t) => ({
    text: `You make him tell it to you again, from the gate. Sulla had the war in the East from the Senate, and a tribune took it away and gave it to old Marius. And Sulla went to his army, at Nola, and told them so. They stoned the officers who had come to take them over. Then he led six legions up the Appian Way, and in at the Esquiline Gate, with torches; and when people threw tiles at them from the roofs he called for fire-arrows, for the roofs.\n\nNo Roman had ever done it. One had thought that there must be a law against it, and there is, but it had not been supposed that one would have to read it out to anybody.`,
    opts: [
      { say: 'Ask which streets.', then: 'He tells you which. You go along them in your mind, and at each of the corners there is a soldier. By the end of the evening you have him outside your own door. He is quite a young man. He is sitting on the step, eating something', g: { stress: 8 }, k: 'streets' },
      { say: 'Ask who had stood up to him in the House.', then: 'One man; old Scaevola, the augur. He said that nobody would get him to call Marius an enemy for the sake of what little and old blood he had. You say it over to yourself, the whole sentence. One out of so many. You try to think which you would have been', g: { stress: 5, dignitas: 2 }, k: 'house' },
      { say: 'Say that the next one will find it easier.', then: `"What next one?" says ${t.m}, who has been listening. You had not meant to say it before the schoolmaster. He tells it to the top class, in the past tense, as a piece of history`, g: { stress: 4, influence: 1 }, k: 'next' },
    ] }) },
  marius: { id: 'marius', image: '🗡', title: 'Whom He Did Not Greet', beat: (t) => ({
    text: `Old Marius is back, with Cinna, and they have shut the gates. He goes through the streets with four thousand slaves whom he has freed, and it is arranged like this: if a man greets him, and he does not return it, they kill the man. He is seventy. He has got very absent-minded, says the letter.\n\nThere are heads on the Rostra. There is Antonius, the orator, who had talked to the soldiers so well that they put down their swords and wept, until the officer came up to see what was keeping them. The letter is not signed. It asks if there is a small house to be had ${at(t)}.`,
    opts: [
      { say: 'Answer that there is yours.', then: 'Nobody comes. You have a bed made up, and it stays made up all the winter. In the spring you get the letter back, with the seal whole. The man at the gate had written on it, very neatly, that there was no such person', g: { stress: 9, dignitas: 2 }, k: 'yours' },
      { say: 'Count up which of your friends would have been greeted.', then: 'You do it on your fingers. He had always had a bad memory for faces, even in the old days; one had to tell him your name. You find that you would very likely be dead. You have your sentence to thank for that, or your bad knees', g: { stress: 3 }, k: 'count' },
      { say: 'Drink to him, once, for the Teutones.', then: 'You can remember the day that he came home from that war. One could not hear oneself speak. You drink it, and turn the cup over', g: { stress: 2, dignitas: 1 }, k: 'drank' },
    ] }) },
  tabulae: { id: 'tabulae', image: '📋', title: 'Eighty the First Day', beat: (t) => ({
    text: `Somebody has made a copy, and it has come ${by(t, 'by sea, with the pepper', 'by the road, with the oil')}. Sulla has won at the Colline Gate, and he is dictator. He puts up a list. On the first day it was eighty names; there was a day's rest, and then two hundred and twenty; and then as many again. Whoever kills one of them has twelve thousand denarii, and a slave who does it has his freedom, and it is death to have taken a man in, though he should be your son.\n\nHe has told the people that he has put up the ones that he can remember. As others come back to him he will add them. You carry it to the light. It is in the order of the alphabet as far as C.`,
    opts: [
      { say: 'Look for your own name.', then: `It is not there. You go through it twice more to be certain. There had been a moment, before you were certain, that you do not tell to anyone: you had been put out. ${t.exile ? 'It seems that one can be too far away even for that' : 'It seems that they have forgotten you, and that you have a face to pull about it'}`, g: { stress: 6 }, k: 'own' },
      { say: 'Read it aloud, all of it, to nobody.', then: 'You give each of them his three names. It takes the best part of an hour. For some of them, you suppose, it will be the last time that it is done by anyone who is not being paid', g: { stress: 7, dignitas: 3 }, k: 'aloud' },
      { say: 'Write to Sulla that you congratulate him.', p: t.odds, home: 1, then: 'He has it answered by a secretary. He remembers you, it says, as a man of good family who had bad luck with a jury; and as he is now remaking the juries, he does not see what should keep you', g: { influence: 3, dignitas: -4, stress: -5 }, bad: 'He has it answered by a secretary. "He asks me to say that he had forgotten you, and thanks you for reminding him." You sleep badly for a year', bg: { stress: 14, dignitas: -4 }, k: 'sulla' },
    ] }) },
  cicero: { id: 'cicero', image: '✉', title: 'Another One', beat: () => ({
    text: `It is Cicero this time. Clodius had a law passed, and he went before they could vote on it, by night, with a little Minerva that he set down in the temple on the Capitol on his way out. He is at Thessalonica. He writes to everyone. He has now written to you.\n\nIt is a long letter, and there are the marks of tears on it, or of something. He cannot eat. He cannot look at the sea. He ought to have died; why had his friends not let him die? He does not know how a man bears it. You have borne it for some time, he understands, and he would be glad to know what one does in the mornings.`,
    opts: [
      { say: 'Tell him about the figs.', then: 'You tell him: one gets up; there is a man who counts. You give him two pages of it. He does not answer. But you are told that at Thessalonica he had read it out to Plancius, and stopped, and said: "It must be very terrible to be able to write like that"', g: { stress: -5, bent: 'frank' }, k: 'figs' },
      { say: 'Tell him that he will be back within two years.', then: 'It is sixteen months. All Italy carried him home on its shoulders, he says, and he says it often. He has never referred to your letter. He never forgave anyone who had seen him in those months', g: { influence: 3, stress: 3 }, k: 'back' },
      { say: 'Tell him to be a man.', then: 'Everybody has told him so. He puts it with the others. It is in the published letters, a hundred years later, that a certain friend had written to him harshly', g: { dignitas: 1, stress: 1 }, k: 'man' },
    ] }) },
  caesar: { id: 'caesar', image: '🌊', title: 'A Small River', beat: (t) => ({
    text: `There is a river on the way to Ariminum which nobody can ever find. One goes over it in the summer without getting one's feet wet. Caesar has gone over it, with one legion, at night. Pompey has left Rome, and the consuls after him, and they had left in such a hurry that they forgot the treasury.\n\nYou ask for the date, and count back. On that evening you had been ${t.did('hortus') === 'roses' ? 'tying up a rose' : 'mending a hoe'}. ${t.exile ? `He is bringing the exiles home. It is given out as a kindness. All of them, it says: whoever was condemned under Pompey's law, or anybody else's, need only write and say whose man he is.` : 'He has written to everyone who has a name, wherever they are. He asks only that a man should not be against him.'}`,
    opts: [
      { say: 'Write, and say that you are his.', p: Math.min(0.9, t.odds + 0.3), home: 1, then: 'It takes four words, and one of them is the date. You have an answer in the same month, in his own hand, and he has spelled your name right. That is how he does it', g: { stress: -6, dignitas: -2, influence: 2 }, bad: 'There is no answer. You learn that Antony has the list, and that there was a question of what each of them had brought with him. It had not come into your head to bring anything', bg: { stress: 6, dignitas: -2 }, k: 'his' },
      { say: 'Write to Pompey, that you are too old to be of use to him.', then: 'It is a true letter. It finds him in Greece. He says to somebody, over it, that he had fifty like that by every post, and that he only wished that those who came had stayed at home as well', g: { dignitas: 3, stress: 3 }, k: 'pompey' },
      { say: 'Write to nobody.', then: `You go out and see to the wall. ${t.b} comes to look for you. "Which of them is right?" he says. You put in a stone, and look at it, and take it out again`, g: { stress: 4, dignitas: 1 }, k: 'nobody' },
    ] }) },
  idus: { id: 'idus', image: '🎭', title: 'Twenty-Three', beat: (t) => ({
    text: `"In the theatre?" you say. In Pompey's; in the hall behind it, where the Senate was to sit. There were more than sixty of them in it, and twenty-three wounds, and of these, says the doctor, only the second was of any account. The others were from people who wished to be able to say so. Then they all ran out into the street to tell everybody that they were free, and the street was empty.\n\n${t.m} has let the school go home. He has not told them why. He walks up and down before your gate; he had been going to do the death of Hipparchus with them that very week.`,
    opts: [
      { say: 'Say who will be glad of it.', then: 'You go through them. You have the first ten very quickly. It is when you try to say for how long that you slow down. "And then?" says the schoolmaster. That had been the whole trouble, you tell him. Nobody had thought about the afternoon', g: { stress: 4, dignitas: 1 }, k: 'glad' },
      { say: 'Say that he once spelled your name right.', then: 'It is all that you can find to say of him, and it is a great deal. You find that you are not going to have your dinner', g: { stress: 5, bent: 'hard' }, k: 'name' },
      { say: 'Write to Brutus, and praise him.', then: 'He answers at length. He writes very well. You look all through it for what he is going to do next, and it is about virtue', g: { influence: 2, stress: 5 }, k: 'brutus' },
    ] }) },
  tresviri: { id: 'tresviri', image: '📋', title: 'Three of Them, on an Island', beat: (t) => ({
    text: `They met on an island in a river, near Bononia: Antony, Lepidus, and the boy. They searched each other first for knives. They were three days at it, and what they did was to give each other people. Antony gave up his uncle. Lepidus gave up his brother. The boy held out for two days for Cicero, and then gave him.\n\nThey cut off the hands as well as the head, since it was those that had written the speeches. There are lists again, in white, on boards. ${t.did('tabulae') || t.age >= 50 ? 'You have seen this done before, and you notice, as a craftsman might, that it is done better now.' : 'Your grandfather could have told you what they looked like. It was Sulla\'s time, and he had never got over it.'}`,
    opts: [
      { say: 'Take somebody in, if he should come.', p: 0.6, then: 'One comes. He is very well dressed, and has a false beard, and says that he deals in sponges. You put him in the back, with the hoes. He is with you for eleven months, and never thanks you, and he becomes a consul', g: { dignitas: 4, stress: 5, influence: 4 }, bad: 'One comes. He is with you for nine days. On the tenth there are four soldiers at the gate. They are civil to you. He had looked round for his shoes', bg: { stress: 16, dignitas: 3 }, k: 'took' },
      { say: 'Read the second Philippic once more.', then: 'You have a copy, a bad one. You read it out in the garden, at the top of your voice, to the end. It is a thing that nobody can do now in Rome. There is some applause from the other side of the wall', g: { stress: -2, dignitas: 2 }, k: 'read' },
      { say: 'Bar the gate at night.', then: 'You had never had a bar. It has to be made. When it is up you lie and listen to it. It keeps out nothing, as far as you can tell, but the goose', g: { stress: 5 }, k: 'bar' },
    ] }) },
  actium: { id: 'actium', image: '⛵', title: 'There Is Only One Now', beat: (t) => ({
    text: `It was a sea-fight, off a cape in Epirus, and it seems that nobody quite saw it. The queen put up her sails in the middle, and Antony went after her. The army stood on the shore for a week, waiting for him to come back and tell them what to do. ${t.town === 'Alexandria' ? 'They are both dead now, up at the palace, and you have stood in the street and watched the carts go by with what was in it.' : 'They are both dead now, in Egypt.'} There are a great many verses about it already.\n\nSo there is only one. You work it out on the gatepost: there has been a war among Romans, off and on, for ${t.age > 60 ? 'the whole of your life' : 'as long as you have been a man'}. ${t.b} asks what it will be like now. "Quiet," you say. You had meant it to sound like praise.`,
    opts: [
      { say: 'Drink to him.', then: 'It is quite good wine. You find it easier than you had expected. That will be how it is done, you think, everywhere, on this same evening', g: { stress: -5 }, k: 'drank' },
      { say: 'Say what it was like before.', then: 'They listen: that one voted; that one stood in a white toga and held out one\'s hand to butchers. You can see them trying to make out what it was for. You have heard old men tell about elephants in the same voice', g: { stress: 2, dignitas: 2 }, k: 'before' },
      { say: 'Write to Caesar\'s heir, and ask for nothing.', then: 'He answers. He says that he had been struck by it: that it was the only one of that week which did not', g: { influence: 3, stress: 1 }, k: 'wrote' },
    ] }) },
  princeps: { id: 'princeps', image: '👑', title: 'A New Face on the Money', beat: (t) => ({
    text: `You learn it from the change. ${t.w} has given you a denarius that you do not know. It is quite new, and there is a man on it, looking to the right, who was nobody in particular when you last had news. You take it to the door. It says that he is Caesar, and all the rest of it. ${t.ruler} is his name.\n\n"Is it good?" says ${t.w}. She means the silver. You say that one will have to see.`,
    opts: accession(t, 'Write to him, as everyone will.', `It is one of eleven hundred, that month. A freedman reads it. He has been told to look out for ${t.exile ? 'men who were hurt by the last one' : 'men of the old sort'}`, 'It is one of eleven hundred, that month. A freedman puts it with the rest. They are tied up by provinces', 'Bite it.', 'It is good. It is a little lighter than the last. You give it to the boy, to look at, and he says that the nose is like the baker\'s') }) },
  princeps2: { id: 'princeps2', image: '👑', title: 'The Head Is Changed', beat: (t) => ({
    text: `There is a statue of the emperor in the square ${at(t)}, in a cuirass, with his arm out. This morning a man was up there on a ladder. He has taken off the head. It unscrews. He has another one with him in a basket, in straw, and he is having a good deal of trouble with the thread.\n\n"${t.ruler}," he calls down, when you ask him. The arm is the same, and the cuirass. ${t.m} has brought out the whole of the lower class to see it, and then has thought better of it, and is taking them in again.`,
    opts: accession(t, 'Go home and write to the new head.', 'You begin it: "To whom the world had been looking." You had used the same words to the last one, and could not find a better. It is read by someone who had not had to read the other', 'You begin it: "To whom the world had been looking." You had used the same words to the last one. It appears that they keep them', 'Hold the ladder.', 'He comes down with the old head under his arm. He asks you if you want it. They are good for keeping a door open') }) },
  princeps3: { id: 'princeps3', image: '👑', title: 'The Oath', beat: (t) => ({
    text: `They are swearing it in the square ${at(t)}, and they have sent to ask whether you would come, since it looks better with a Roman. It is the oath to ${t.ruler}: that one will have the same friends and the same enemies, and hold nothing dearer than his safety, not one's children. It is the usual one. They have only had to change a line.\n\nThe man with the goose has a hand up already. You were in the city for one of these, once, and there was somebody there who moved his lips and did not say it. You had seen him. He had seen you see.`,
    opts: accession(t, 'Swear it, and write to tell him so.', 'It is noted. Somebody at that end has a book, and in it there is a line for you, and against the line he has put a small mark. You hear afterwards that it was the right sort of mark', 'It is noted. Somebody at that end has a book, and in it there is a line for you, and it says there how many you have sworn to', 'Move your lips.', 'You do it well. There is a young man opposite you, by the fountain. You see him see') }) },
  princeps4: { id: 'princeps4', image: '👑', title: 'And Now This One', beat: (t) => ({
    text: `"What was the matter with the last one?" says ${t.w}. You tell her what is said to have been the matter with him. She goes on shaping loaves. "And this one?" There is nothing the matter with him yet. He is called ${t.ruler}. He has remitted something, and has promised something, and he was seen to walk behind a coffin.\n\nYou have got into the way of cutting them on the gatepost, one stroke for each, as other people do with a tally of oil. ${t.b} counts them. You had not thought that there would be so many. One had supposed, each time, that it was a thing that happened to other people's grandfathers.`,
    opts: accession(t, 'Write to him, before he has got used to it.', 'There are about nine days in which they still open them. You had learned that much. It is opened', 'There are about nine days in which they still open them. It takes eleven to get there', 'Cut the stroke, and go in.', 'It is a soft post, and the knife is good. You leave room for the next one') }) },
  bellum: { id: 'bellum', image: '🔥', title: 'Which One Do You Say?', beat: (t) => ({
    text: `There is war between Romans again. You know it because of the prayers: the priest ${at(t)} has stopped, in the middle, where one says the name. He has two letters from two men, and each says that he is the one. He has come to ask you which. He is a careful man, and he has the smoke in his eyes.\n\n"The nearest," says ${t.w}, who has come about the cakes. She has never been to a school.`,
    opts: [
      { say: 'Tell him to say: for him whom the gods have chosen.', then: 'He is so relieved that he gives you the liver. It is said in that form until the whole thing is over, and it is right on every single day', g: { stress: -4, popularity: 1 }, k: 'gods' },
      { say: 'Tell him which of the two you would have.', then: 'You tell him. He goes pale, and thanks you. He does not say it aloud; but it is known, and there are some who lift a hand to you now, and there is one who has stopped', g: { dignitas: 2, stress: 3 }, k: 'which' },
      { say: 'Count your corn.', then: 'You have enough until March. You had been in Rome for the last one, and there it was speeches that they had enough of', g: { stress: 2 }, k: 'corn' },
    ] }) },
};
function accession(t: Orbis & { odds: number }, say: string, then: string, bad: string, other: string, otherThen: string): UpheavalPick[] {
  return [
    t.exile ? { say: `${say} Ask to come home.`, p: t.odds, home: 1, then, g: { stress: -4, dignitas: -1 }, bad, bg: { stress: 5, dignitas: -1 }, k: 'wrote' }
      : { say, then, g: { influence: 2, dignitas: -1 }, k: 'wrote' },
    { say: other, then: otherThen, g: { stress: -2 }, k: 'other' },
    { say: 'Say that it will make no difference here.', then: `"No," says ${t.w}. And then, after a time: "It never does, does it? One would only like to be told."`, g: { stress: 1, dignitas: 1 }, k: 'none' },
  ];
}
