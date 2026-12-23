// The later years (R594): scenes that only a man past his middle age is given, each once in a life, in an order that is not the
// same from one life to the next (engine/serus.ts). They do not all end alike: some stop plainly, some badly, one in a shout.
import type { Beat, Pick } from '../engine/scenae';

export interface Late {
  name: string; age: number; wife: string; child: string; childF: boolean; childAge: number; friend: string; steward: string;
  /** his rival: a man of about his own age, alive */
  rival: string; /** the choice he made in another of these scenes (0 to 2), or -1 */
  did: (id: string) => number; /** he has or had a child, of any age */ parent?: boolean; /** born somewhere else than Rome */ incomer?: boolean; senator: boolean; soldier: boolean; rich: boolean; pagan: boolean; emperor: boolean; year: number;
  /** what these scenes may not get wrong about him: once a slave; no house with a hall, no office, no knight; up a tenement
   *  stair; lost his father as a boy; his father living; any child living; years married to the wife he has (-1: no wife);
   *  ever married; reads Greek; his learning; the house he was born in is another man's now; his stone is cut */
  /** he came into the house a grown man, by adoption */ taken?: boolean; /** there were no slaves in the house he was a boy in */ bare?: boolean;
  freed?: boolean; plain?: boolean; tenement?: boolean; orphan?: boolean; dad?: boolean; kids?: boolean; wedYears?: number; wed?: boolean; greek?: boolean; learning?: number; moved?: boolean; carved?: boolean;
}
export interface LateScene { id: string; title: string; image: string; /** where it is played: ui/places.ts reads it */ place: string; from: number; to?: number; /** the months it can be told in, January being 0, where its words name a season */ months?: number[]; ok?: (l: Late) => boolean; rival?: true; child?: true; /** it comes back to a man who has lived another of them, so many months after it */ after?: [id: string, months: number]; beat: (l: Late) => Beat }
const o = (say: string, then: string, g: Pick['g']): Pick => ({ say, then, g });
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/** the first of them (R594); the rest are data/anniSeri.ts */
export const SERUS: LateScene[] = [
  { id: 'schoolfellow', title: 'You Sat Behind Me', image: '📜', place: 'street', from: 44, ok: (l) => !l.freed, beat: () => ({
    text: 'A stout man with no hair has stopped in the middle of the road and is pointing at you. "Flaccus!" he shouts. You are not Flaccus. "You sat behind me! You put the lizard in his lunch!"\n\nYou did put the lizard in his lunch. It was you; Flaccus was beaten for it. And now you know the man, under all that: he is Rufus, who could run. He used to go past you as if you had been a tree. He is holding out both his arms.',
    opts: [
      o('Tell him who you are, and about the lizard.', 'He sits down on a mounting-block and laughs until he has to be thumped. Flaccus is dead, he tells you, wiping his eyes; eleven years. He was a decent fellow. He always said that it was not him.', { stress: -5 }),
      o('Be Flaccus.', 'You ask after his mother. You have a cup of wine as Flaccus, and are thanked for something that Flaccus did in the war, and he presses your hand for a long time. You go home by another street.', { stress: 2, popularity: 1 }),
      o('Say that he has made a mistake.', '"Oh," he says. His arms come down. "It is the way that you stand." You can feel him looking after you, and you try to walk like somebody else.', { stress: 3 }),
    ] }) },
  { id: 'seat', title: 'He Gets Up for You', image: '🪑', place: 'forum', from: 46, months: [5, 6, 7, 8], beat: () => ({
    text: 'It is hot, and there is one bench in the shade, and it is full. You are not tired. You have just walked in from the third milestone, and could walk back.\n\nA young man looks up. He is about twenty, with an ink-stain. You see his eyes go to your hair. And he gets up. He gets up as one does for a stranger\'s grandfather, and dusts the place with the end of his own cloak.',
    opts: [
      o('Thank him, and sit down.', 'It is a good bench. After a time you find that your feet had been hurting since the second milestone.', { stress: -4, health: 1 }),
      o('"Sit down, boy," you say. "I am not dead."', 'Everybody on the bench has heard it. They all look at the young man, and he turns red, and nobody sits in the place at all. You stand there next to it for as long as you can bear to.', { stress: 3, dignitas: -1 }),
      o('Ask him what he is writing.', 'It is a poem. He reads it to you. It has got a sunset in it, and a girl called Chloe, and there are a hundred and forty lines. By the end he is sitting down, and you are standing, and neither of you has noticed.', { stress: -3, influence: 1 }),
    ] }) },
  { id: 'rivalbench', title: 'The Same Doctor', image: '🌿', place: 'sickroom', from: 47, rival: true, beat: (l) => ({
    text: `It is a doctor\'s front room, with a bench along one wall. He is a Greek and very dear, and he has a way of making everybody wait. You have been sitting there with your sleeve rolled up for some time before you see who the other one is.\n\nIt is ${l.rival}. You have fought him for twenty years. He has a cloth held to his jaw. Neither of you can leave without losing his place. He looks at your arm. You look at his jaw. Somewhere in the back a man screams, not very loud, and stops.`,
    opts: [
      o('"After you," you say.', '"No, no," says he. "After you." It is the first thing that either of you has ever offered the other. You are both still there, being polite, when a woman comes in with a child and goes in front of the two of you.', { stress: -4, op: 8, said: 'let him go first at the doctor\'s' }),
      o('Ask what he pays.', 'He tells you. You tell him. It is not the same. There is a short silence, and then you both get up, and it is quite like old times, only that this time you are on the same side.', { money: 40, stress: -3, op: 6, said: 'found out with him what the doctor was charging' }),
      o('Say nothing. Look at the wall.', 'There is a painting of a leg on it. You both study the leg. When he is called he gets up, and goes in, and you listen as hard as you can. He does not make a sound. So that when it is your turn you cannot either.', { stress: 3, dignitas: 1 }),
    ] }) },
  { id: 'book', title: 'It Says Here', image: '📖', place: 'library', from: 45, ok: (l) => l.senator, beat: () => ({
    text: 'A Greek with bad eyes is writing a history of the times. He has reached the year when you were in all that trouble, and he has been good enough to bring it round. He reads it out. It is about a man of your name who is brave, and rather stupid, and is always riding up.\n\n"You never rode up," you say. "It was raining. You sent a note." He looks at the page with great tenderness. "It wants somebody to ride up," he tells you, "just there."',
    opts: [
      o('Tell him how it was.', 'He takes it all down. It is very dull. He thanks you. When the book comes out there is a footnote: "Others say that he sent a note." You are the others.', { stress: -1 }),
      o('Let him ride up.', 'By the time that you are seventy there will be a painting of it. The horse is grey. You will have begun to remember the mud.', { dignitas: 5, popularity: 2, stress: 1 }),
      o('Pay him to leave you out.', 'He does it beautifully. There is only a small gap, where the year goes over from one side of something to the other, and nobody can tell how it got across.', { money: -150, stress: -3, dignitas: -1 }),
    ] }) },
  { id: 'names', title: 'What Is He Called?', image: '🗣', place: 'forum', from: 50, beat: (l) => ({
    text: `He is coming across to you with his hand out, and a great smile. You know him as well as you know your own foot. You got his brother off. You have been to his house: there is a step down into the dining room, and everybody falls over it.\n\nYou know the step. You know the brother. You have the whole of him there, except for what he is called; and where that ought to be there is something smooth, like the place where a tooth was. ${l.steward} is not with you. He is six paces away.`,
    opts: [
      o('Fall on his neck, and call him "my dear fellow".', 'He is moved. You had always seemed to him rather cold. "How is your brother?" you say into his shoulder. You find it next morning, at four, lying in the dark. Cotta. It was Cotta! You wake the whole house.', { stress: 1, popularity: 1 }),
      o('Tell him that you have lost his name.', '"So have I yours," he says, with the greatest relief. "I was going to call you my dear fellow." You stand there and look at each other, two old men, holding hands.', { stress: -5 }),
      o('See somebody on the other side of the road.', 'You get away with it. It is only that he had stopped, and that the hand was still out.', { stress: 3, influence: -1 }),
    ] }) },
  { id: 'pupil', title: 'Better Than You', image: '⚖', place: 'basilica', from: 45, ok: (l) => l.senator, beat: () => ({
    text: 'You taught him. He used to carry your books. He held his hands wrong, and you tied them to his sides for a month. And today he is on his feet in the big hall, for the other man, and you are listening with your chin in your hand to see where he will go wrong.\n\nHe does not go wrong. He gets to the hard place. You know the way over it, it is your own, you showed it to him; you lean forward. And he does not take it. He goes round by a road that you have never seen in your life, and it is shorter.',
    opts: [
      o('Get up when he has done, and say so before everybody.', '"I taught him that," you say. "No, I did not. I never thought of it." There is a roar. He has gone white. He comes over to you across the whole of that floor, and he does not know what to do with his hands.', { dignitas: 3, popularity: 3, stress: -5 }),
      o('Send him a note: "Hands."', 'He has it still. He shows it to people. It is in a frame.', { stress: -3, influence: 2 }),
      o('Go before the end.', 'It is a long way down the steps. You try the road for yourself that night, by the lamp, over and over. It goes. It is not even difficult.', { stress: 5 }),
    ] }) },
  { id: 'daughterinlaw', title: 'Where Do You Keep the Salt?', image: '🧂', place: 'kitchen', from: 44, child: true, ok: (l) => l.childAge >= 18, beat: (l) => ({
    text: `You came down for a drink of water, and ${l.child} is there, in the middle of the night, in your kitchen, eating cold beans with ${l.childF ? 'her' : 'his'} fingers. You had not known that ${l.childF ? 'she' : 'he'} did it too.\n\n${cap(l.childF ? 'she' : 'he')} moves along the bench. You eat beans. "Where do you keep the salt?" says ${l.child}; and you do not know. You have lived in this house all these years. The two of you go round with the lamp, opening jars.`,
    opts: [
      o('Say the thing that you have been meaning to say.', `You say it to a jar. It is quiet for so long that you think you were not heard. "I know," says ${l.child}. "You talk in your sleep." And then: "Here it is."`, { stress: -8, op: 10, said: `told ${l.childF ? 'her' : 'him'} something, one night, with your head in a jar` }),
      o('Talk about the beans.', 'They are good beans. You both say so. You talk about beans for an hour, and go up to bed, and each of you holds the lamp for the other.', { stress: -5, op: 5, said: `sat up with ${l.childF ? 'her' : 'him'} and talked about beans` }),
      o(`Ask ${l.childF ? 'her' : 'him'} about the money.`, `There is a matter of some money. ${cap(l.childF ? 'she' : 'he')} puts down the beans. It is dealt with, it is all quite clear by the time that you have done; you can hear a door shut, upstairs, with great care.`, { money: 120, stress: 2, op: -6, said: 'asked for the money, at that hour of the night' }),
    ] }) },
  { id: 'tooth', title: 'The Last One on That Side', image: '🦷', place: 'baths', from: 47, beat: () => ({
    text: 'The barber has his knee on your chest. He has a thing like a pair of fire-tongs, and he has asked you to think about something pleasant. There is a crowd. People have come over from the hot room.\n\n"It is the last one on that side," he tells everybody.',
    opts: [
      o('Think of something pleasant.', 'NO! No, no, no! By all the gods and their mothers! When you can see again he is holding it up, and they are clapping.', { health: 2, stress: 2, popularity: 1 }),
      o('Get up, and go home with it.', 'You keep it for another two years. It wakes you every night at the same hour, and you come to know that hour rather well: there is a baker, and a cart, and then a bird.', { health: -3, stress: 3 }),
      o('Drink the whole jug first.', 'You are told that you sang. You are told that you made a speech to the tongs. You have no memory of it at all, or of how you came by the hat.', { money: -5, health: 1, stress: -3, dignitas: -1 }),
    ] }) },
  { id: 'letters', title: 'Burn These', image: '🔥', place: 'study', from: 45, beat: (l) => ({
    text: `She was a friend of yours for one summer, before you were married. That is all that anybody ever knew about it. She is dead; there is a freedwoman in the hall with a box. "She said that I was to give it into your own hand," she says, "or burn it. She said that you would know which."\n\nThey are yours. There are sixty of them. You had no idea that you had written so many, or that anybody could be so sure of so much. ${l.wife ? `You can hear ${l.wife} on the stairs.` : 'It is raining, as it always seems to have been that year.'}`,
    opts: [
      o('Read one, and burn them all.', 'You read one. He is an ass, whoever he is. He has a great deal to say about the moon. You feed them in one at a time, and you are sorry to see him go.', { stress: -4 }),
      ...(l.wife ? [o(`Show them to ${l.wife}.`, `She reads them all, right through, sitting on the floor, and it takes her until dark. "You never wrote to me like this," says ${l.wife}. You say that you were never away. She thinks about it. "Go away, then," she says.`, { stress: -3 })] : []),
      o('Put the box at the back of the cupboard.', 'It will be found. You know that quite well. Somebody will sit on this floor and be surprised.', { stress: 1 }),
    ] }) },
  { id: 'field', title: 'Where the Battle Was', image: '🌾', place: 'field', from: 45, ok: (l) => l.soldier, beat: () => ({
    text: 'The road goes past it, and you have told the driver to stop. You had it by heart: the hill was there, with the horse on it, and the river on the left. It was the biggest thing that ever happened. It went on all day.\n\nIt is a field. It is not even a large one. There is a man ploughing, and he comes to the end, and turns, and he sees you looking. The hill is about as high as a house.',
    opts: [
      o('Ask him whether he ever finds anything.', 'He goes to the hedge, and brings you a helmet with a bird\'s nest in it. "You can have it," he says. "When she has done." You wait two days at the inn. They fly on the second morning, all but one.', { stress: -6 }),
      o('Walk over it.', 'You walk to where you stood. You are certain of the place. There is nothing whatever there. You had thought that there would be something, a sort of dent. You stand in it until the driver calls.', { stress: -2, health: 1 }),
      o('Tell the driver to go on.', 'You look back once, at the bend. He is ploughing.', { stress: 2 }),
    ] }) },
  { id: 'eclipse', title: 'The Last of Them', image: '⚱', place: 'tomb', from: 58, beat: () => ({
    text: 'There were nine of you. You used to dine together on the day after the Ides, and you had a joke about it, that the last one left would have to drink the good jar by himself. Somebody bought a good jar. It has been in your cellar for thirty years, since you had the driest cellar.\n\nYou have come home from the eighth funeral, and they have put a clean cloth on the table; and there it is, with the dust still on it, and one cup. Somebody in the house has a long memory.',
    opts: [
      o('Drink it.', 'It has gone off. It is vinegar. You are sitting there with your face screwed up, and you would give anything in the world for one of them to have seen it.', { stress: -4 }),
      o('Have nine cups brought.', 'You fill them all. You go round. You do the voices. It is late when they come to see about the lamps, and you are telling Lucius that he is wrong, and that he was always wrong, about the boat.', { stress: -7, health: -1 }),
      o('Send it to the oldest man in the street.', 'He sends to ask if there was some mistake. There is no mistake, you say. He is ninety. He had nine too, it turns out. You take to going over there, on the day after the Ides.', { popularity: 2, stress: -4 }),
    ] }) },
  { id: 'recipe', title: 'Your Father\'s Cough', image: '🌙', place: 'chamber', from: 44, ok: (l) => !l.freed && !l.dad, beat: () => ({
    text: `You are awake, and your father is in the house. You can hear him. He is in the passage, he has got his bad chest, and he is trying not to wake anybody. It is a cough with two parts to it, and then a sort of growl, as if somebody had contradicted him.\n\nHe has been dead for a long time. You lie and listen to him with your eyes open. Then it comes again; and you have your hand on your own chest, and can feel it.`,
    opts: [
      o('Do it again, on purpose.', 'You do it again. You do the growl. It is so good that you frighten the cat.', { stress: -4 }),
      o('Get up, and go and look in the passage, all the same.', 'There is nobody there. There is the lamp, and a door that wants oil. "It is only me," you say.', { stress: -2 }),
      o('Send for a doctor.', 'He listens to it. He tells you to give up cheese. Your father was told the same. He said the same thing about it, too, and you hear yourself say it.', { money: -30, health: 2 }),
    ] }) },
  { id: 'enemyson', title: 'He Has His Nose', image: '🚪', place: 'doorstep', from: 52, beat: () => ({
    text: 'There is a young man on your step, and you hate him. It takes you a moment to see why. It is the nose. You last saw that nose across a courtroom, forty years ago, and its owner was telling the whole of Rome what you were.\n\n"My father is dead, sir," says the young man. "I am going round to everyone who knew him. I never did, much. He was always busy." He has a tablet, and a pen. "What was he like?"',
    opts: [
      o('Tell him the truth.', 'You tell him. It takes an hour, and you do not leave out anything. He writes it all down. At the door he says, "You are the first person who has not said that he was a good man." He is smiling. It is not the father\'s smile. "Thank you. I can nearly see him."', { stress: -5, dignitas: 1 }),
      o('Say that he was a good man.', 'He writes it down. He has a whole page of that already. You see him look at it, and rule a line.', { stress: 1, influence: 1 }),
      o('Tell him about the speech. Do the voice.', 'You do the voice. You had not known that you remembered every word of it. It is a wonderful speech. You are on your feet, you are pointing at your own chair; and it is quite a time since you were so well insulted, or so young.', { stress: -7 }),
    ] }) },
  { id: 'tree', title: 'Who Will Eat Them?', image: '🌳', place: 'garden', from: 55, beat: () => ({
    text: 'You are planting walnuts. You are doing it yourself, on your knees, on a sack. The gardener has been standing behind you for some time.\n\n"They take fifteen years," he says at last. He looks at the sky. "Before you would get one. If it did well." He is a kind man, and he does not want to say the rest of it, and it is very plain on his face.',
    opts: [
      o('"Then there is no time to lose. Give me the can."', 'He gives you the can. They come up, all but one. A pig gets in among them the next spring. You have him chased from one end of the valley to the other, and you lead the chase.', { stress: -5, health: 1 }),
      o('Ask him who planted the one that you are leaning on.', 'He does not know. Nobody does. You both look up into it. There must be three hundred. One comes down, and hits him on the head.', { stress: -6 }),
      o('Have him put in lettuces.', 'You have lettuces in six weeks. They are very nice.', { stress: 1, health: 1 }),
    ] }) },
];
