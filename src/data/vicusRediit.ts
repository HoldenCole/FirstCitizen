// The boys and the girl of the street when they are grown (R903; the rules are engine/vicusRediit.ts). He who led the others, the
// friend who ran with him, the girl from the next stair, and the son of a house whom he fought for the Forum steps: each may come
// back about twenty, and again about thirty, as a friend, a client or an enemy, and the second time goes by what he did the first.
// The dice say at the end of a boyhood who will come (not all of them, and not in every life). All of it is invented.
import type { Scene } from './pueritia';

export interface Old {
  /** the one it is about */ n: string; /** he had the boy's last place from him */ won: boolean;
  /** how he chose before, where he did */ did: (id: string) => string | undefined; /** a number from 0 to 1 that belongs to this life and this word */ lot: (word: string) => number;
}
export type Part = 'foe' | 'pal' | 'girl' | 'lord';
export interface Rediens { id: string; who: Part; /** the first age, and over how many years */ ages: [number, number]; after?: string; image: string; place: string; beat: (o: Old) => Scene }

const LUCK = 0.6;
export const thrives = (o: Old): boolean => o.lot('shop') < LUCK;

const foeFriend = (o: Old): Scene => ({
  text: `${o.n} has forty men now, and nine carts, and he has come on foot. He is holding his own hands.\n\n"A wall of mine fell," he says. "There was a man under it. I built it right. The owner saved on the lime, and now he says it was me, and he has somebody to say it for him, with a voice." He looks about for somewhere to put his eyes. "I've only got mine."`,
  opts: [
    { say: 'Speak for him in court.', p: ['oratory', 9], then: 'You ask for a piece of the wall, and you break it in your hand in front of everybody. It is mostly sand. Then you ask who bought the sand. Forty men are waiting outside, with their caps off, and they all want to shake your arm.', g: { popularity: 4, clients: 4 }, k: 'spoke', bad: 'The other man has a voice. By noon it is raining, and the wall is your friend\'s fault, and so is the rain. He pays the fine. "You stood up," he says. "I saw who else did."', bg: { clients: 2, dignitas: -1 } },
    { say: 'Give him 400 denarii for the dead man\'s house.', then: 'He takes it there himself, and stands at the door with it until they let him in. The case is dropped before the month is out. He never speaks of it. But there is a cart at your gate whenever you need one.', g: { money: -400, clients: 3, dignitas: 2 }, k: 'paid' },
    { say: 'Say that you cannot be seen in it.', then: '"No," he says. "No, I see that." He is very polite. He had once stood in a yard with a stone in each hand, and you had thought then that he had no manners.', g: { clients: -2, popularity: -3 }, k: 'shut' },
  ] });
const foeEnemy = (o: Old): Scene => ({
  text: `The corner house burned last night. ${o.n} was there before the water was. He had a purse in one hand, and he bought the ground from the owner while it was still hot.\n\nIt is the third this year. He has men with buckets who do not move until somebody has signed. "I know you," he says across the ashes. "The boy from the ${o.won ? 'yard' : 'fountain'}. Does yours have anybody to look after it? You want to think about that."`,
  opts: [
    { say: 'Call up whoever is left of your old band, and bring your own buckets.', p: ['martial', 9], then: 'You have eleven men, two ladders and a pump that leaks. When the bakery catches, you are there first. He stands at the end of the street with his purse open, and nobody goes to him. He does not come back to this quarter.', g: { popularity: 7, health: -3 }, k: 'buckets', bad: 'You are there first. So are his men, and they have sticks. The bakery burns to the ground with both of you watching. He sends you a bucket next day, with a ribbon on it.', bg: { health: -8, popularity: 1, stress: 4 } },
    { say: 'Take him to court for the three houses.', p: ['oratory', 10], then: 'You have all three of the men who signed, and you let each of them say what the time was, and where the buckets were. It takes an hour. He has to sell back the ground at what he gave for it.', g: { dignitas: 4, popularity: 4 }, k: 'court', bad: 'They signed. He has the tablets with him, and the seals are good. He reads them out himself, slowly, and he bows to you when he has done.', bg: { dignitas: -2, stress: 4 } },
    { say: 'Pay him 300 denarii to leave your street alone.', then: 'He counts it in front of you. "See?" he says. "We could have been friends." Your street does not burn. The next one does.', g: { money: -300, popularity: -3, stress: 3 }, k: 'paid' },
  ] });

const palDone = (o: Old): Scene => {
  const k = o.did('pue_v_pal1');
  if (k === 'lent') return thrives(o) ? {
    text: `There is a shop on the corner with three doors, and ${o.n} is standing in the middle one. He is fat. He sees you, and he goes in, and he comes out with a bag in both arms.\n\n"Two hundred," he says. "And what two hundred has been doing while you were away. I did not want to send it. I wanted to see you hold it."`,
    opts: [
      { say: 'Take the bag.', then: 'It is heavier than you thought. He has had every coin of it changed for new ones. "Now I can sleep," he says, and he gives you a cheese as well.', g: { money: 700 }, k: 'bag' },
      { say: 'Leave it with him, and ask what his street says about you.', then: 'They say what he tells them to. He has been telling them for years, it turns out. On the day that you need it there are two hundred people in the road who have never met you, and they know your name.', g: { popularity: 6, clients: 2 }, k: 'street' },
      { say: 'Have him to dinner.', then: 'He has never lain down to eat before, and he is afraid of the cushions. By the second cup he is telling your other guests about the fig wall. One of them has ships, and wants cheese. They are partners by the time the lamps are lit.', g: { influence: 4, clients: 2, stress: -4 }, k: 'dinner' },
    ] } : {
    text: `The shop on the corner is shut. ${o.n} is sitting on the step of it. They have taken the sign, and the shelves, and then they took the door.\n\n"It went well for four years," he says. "Then the ship did not come in. I had it all on the one ship." He holds out a cloth with a knot in it. "There's sixty. I kept it back from them. It's yours."`,
    opts: [
      { say: 'Give him back the sixty, and 300 with it.', then: 'He does not say anything for so long that you think he has not understood. He has the door back on by the end of the month. He sells rope now. "Nobody ever drowned for want of a cheese," he says.', g: { money: -300, clients: 3, popularity: 3 }, k: 'again' },
      { say: 'Tell him that he works for you from today.', then: 'He keeps your accounts. He is very careful of them. He has a horror of ships.', g: { clients: 2, influence: 2 }, k: 'mine' },
      { say: 'Take the sixty.', then: 'It is yours. He said so himself. He folds up the cloth, and puts it away, and wishes you good day.', g: { money: 60, stress: 6, popularity: -2 }, k: 'took' },
    ] };
  if (k === 'placed') return {
    text: `${o.n} still has the place that you found him. He keeps the door of a great house now, and nobody gets by him.\n\nHe has come round by the back. "They had eight to dinner," he says. "I don't listen. But I have to stand somewhere." He tells you who the eight were. "And they were talking about you from the eggs to the fruit."`,
    opts: [
      { say: 'Ask him what they said.', then: 'He does all of the voices. He was always good at it: he used to do the schoolmaster. By the time he has finished you know which of the eight you can talk to, and which of them you had better talk to first.', g: { influence: 6 }, k: 'voices' },
      { say: 'Tell him not to risk his place for you.', then: '"You found me it," he says. But you can see that he is glad. He would have gone on doing it for ever. He sends his boy to you the next spring, to learn how a house is run.', g: { clients: 2, dignitas: 2, stress: -4 }, k: 'safe' },
      { say: 'Send him back with something for them to hear.', p: ['intrigue', 9], then: 'He drops it while he is taking a cloak. By the next market day it has come back to you from three sides, a little bigger each time. Two men who had been against you are not.', g: { influence: 9 }, k: 'dropped', bad: 'He was always good at voices, and never at keeping his face still. He has lost the place. He says that he was tired of it.', bg: { influence: -3, clients: 1, stress: 5 } },
    ] };
  return {
    text: `You know the walk before you know the man. It is ${o.n}, on the other side of the road, with a child on his shoulders. You had told him once that you had not got two hundred denarii.\n\nHe has seen you. He puts the child down on the side away from you, and he looks into a shop that sells nothing but nails.`,
    opts: [
      { say: 'Go across.', p: ['oratory', 8], then: '"I had it," you say. "I had the two hundred." He goes on looking at the nails. "I know," he says. "I could hear it in your belt." Then he laughs, and there he is, the boy from the long lane. The child is called after you. He had not meant to tell you that.', g: { stress: -8, clients: 2, popularity: 2 }, k: 'across', bad: 'You say that it is good to see him, and what a fine boy, and that he must come to the house. "Yes," he says. "Thank you." He buys a nail.', bg: { stress: 5 } },
      { say: 'Send the child something, and no name with it.', then: 'A wooden horse, on wheels. You pass that way a week later, and it is going down the long lane with four of them after it.', g: { money: -15, stress: -2 }, k: 'horse' },
      { say: 'Walk on.', then: 'So you both know how it is. It is a wide road.', g: { stress: 4 }, k: 'on' },
    ] };
};

export const REDEUNT: readonly Rediens[] = [
  { id: 'pue_v_foe1', who: 'foe', ages: [19, 5], image: '🧱', place: 'tavern', beat: (o) => ({
    text: `There is a man in your seat at the cook-shop. You would know that neck anywhere.\n\n"${o.won ? 'You had my yard off me' : 'I had the fountain off you'}," says ${o.n}. "${o.won ? 'I told them at home that I was crying with my tooth.' : 'You never said thank you.'}" He has four men who carry for the builders, and some nights they carry other things. "I can work for you, or I can work for the man who was asking about you yesterday. I thought that I would come to you first. For old times."`,
    opts: [
      { say: 'Hire him.', then: 'He spits on his hand, and you have to take it. After that there are four wide men who happen to be wherever you are going, and nobody at all is asking about you.', g: { money: -120, clients: 2, influence: 2 }, k: 'hired', note: 'he will remember it' },
      { say: 'Ask him who was asking.', p: ['intrigue', 8], then: 'You do not ask it. You say a name, the wrong one, and watch his face, and then the right one. "You always did that," he says. "You always looked at my feet, to see which way I would go." He drinks up. "He pays badly, in any case. I\'ll be about."', g: { influence: 4 }, k: 'named', bad: '"That is what I sell," he says, and gets up. He leaves the money for his own soup on the table, all of it, so that you will see that he can.', bg: { influence: -2, stress: 3 }, kBad: 'sold' },
      { say: 'Tell him to get out of your seat.', p: ['martial', 9], then: 'The bench goes over, and then the table, and then both of you. It is over quite soon. The whole cook-shop saw it, and it is all down the street before you have washed. He goes off with his nose in a cloth. He does not look back, and that is what you remember.', g: { popularity: 4, health: -2 }, k: 'beat', note: 'he will remember it', bad: 'The bench goes over, and then you do. He has put on weight since the brickyard, and all of it is in the right place. He finishes your soup.', bg: { health: -7, popularity: -1 }, kBad: 'enemy' },
    ] }) },
  { id: 'pue_v_foe2', who: 'foe', ages: [28, 6], after: 'pue_v_foe1', image: '🔥', place: 'street', beat: (o) => (['hired', 'named'].includes(o.did('pue_v_foe1') ?? '') ? foeFriend(o) : foeEnemy(o)) },

  { id: 'pue_v_pal1', who: 'pal', ages: [20, 4], image: '🍞', place: 'doorstep', beat: (o) => ({
    text: `It is ${o.n}, who ran with you. He has washed, and he has somebody else's belt on.\n\n"I have found a shop," he says. "It is really a cupboard, with a door. But it is on the corner, and there are four roads." He shows you the four roads, with his arms. "I want two hundred for the first year. I have asked everybody, and now I am asking you, and I ought to have asked you first."`,
    opts: [
      { say: 'Lend him 200 denarii.', then: 'You make no tablet of it. He says that you should, and you say no, and he goes away walking backwards. By the evening there is a cheese in the window of the cupboard. Only the one. He has put a lamp behind it.', g: { money: -200, popularity: 1 }, k: 'lent', note: '60% that he does well by it, and pays you back in some years' },
      { say: 'Find him a place in somebody\'s house instead.', then: 'You ask a man who owes you something, and now he does not. It is a door to keep, with a room behind it, and two tunics a year. "It is safe," says your friend. He says it several times.', g: { influence: -1, clients: 1 }, k: 'placed', note: 'he will not forget it' },
      { say: 'Say that you have not got it.', then: '"No, of course," he says at once. "Of course. I only thought." He is looking at your belt. He gives the other one back to whoever it belongs to, and you do not see him after that.', g: { stress: 3 }, k: 'no', note: 'nor will he forget that' },
    ] }) },
  { id: 'pue_v_pal2', who: 'pal', ages: [28, 6], after: 'pue_v_pal1', image: '🍞', place: 'street', beat: palDone },

  { id: 'pue_v_girl1', who: 'girl', ages: [20, 5], image: '🍲', place: 'tavern', beat: (o) => ({
    text: `${o.n} from the next stair has the cook-shop now. She took it over with the debts and the cat. She puts a bowl in front of you before you have sat down.\n\n"He has doubled the rent," she says. "He doesn't want the rent. He wants me out, so that his brother can have it. I've got until the end of the month." She throws a fig at you, without looking. She never used to miss either.`,
    opts: [
      { say: 'Go and see the landlord with her.', p: ['oratory', 8], then: 'You tell him how many people eat there, and how many of them rent from him, and that they will be hungry, and in what temper. He had not thought of it in that way. The rent goes back to what it was. There is a bowl with your name scratched on it.', g: { popularity: 5 }, k: 'rent', bad: 'He hears you out, and then he says it is his house. It is. She pays the double, and puts a copper on the price of soup, and everybody knows whose friend you are and what came of it.', bg: { popularity: -1, stress: 2 } },
      { say: 'Ask her what she knows about him.', p: ['intrigue', 8], then: '"About him?" she says. "I feed his slaves." It turns out that she knows a great deal. You only had to ask. She goes up there by herself, with a pie. She is back before the soup is cold, and she has five years at the old rent, sealed.', g: { influence: 3, popularity: 2 }, k: 'pie', bad: 'She knows that he is mean, and has a bad stomach. So does everybody. You eat your soup.', bg: { stress: 2 } },
      { say: 'Pay the difference, 100 denarii.', then: 'She does not want to take it. She writes it on the wall behind the jars, where she can see it. "That is not a present," she says. "I do not take presents."', g: { money: -100, popularity: 2, clients: 1 }, k: 'wall' },
    ] }) },
  { id: 'pue_v_girl2', who: 'girl', ages: [29, 6], after: 'pue_v_girl1', image: '👂', place: 'tavern', beat: (o) => ({
    text: `"Don't turn round," says ${o.n}, and she wipes the table. "The thin one by the jars. He has been here four days. He eats nothing, and he asks everybody about you. Who comes to you, and what you owe. ${o.did('pue_v_girl1') === 'wall' ? 'I told him that I owe you a hundred, and that it is none of his business.' : 'I told him that you still owe me for a bowl.'}"\n\nShe has watched roofs for you since she was nine. "He writes it down," she says. "He's left the tablets on the bench."`,
    opts: [
      { say: 'Have her spill something on him, and read them.', p: ['intrigue', 9], then: 'It is the whole pot. While he is jumping about you have time for both pages, and there at the top is the name of the man who sent him. You had dined with that man on the Ides. You dine with him again, and you tell him a story about a thin man and a pot.', g: { influence: 7 }, k: 'pot', bad: 'It is the whole pot, and he never lets go of the tablets. He holds them over his head like a man in a river. He pays for his soup, and goes, and now they know that you know.', bg: { influence: -2, stress: 5 } },
      { say: 'Sit down with him, and tell him all of it yourself.', then: 'What you owe, and who comes, and what you had for breakfast. He stops writing after a while. "Nobody has ever done that," he says. There was not much in it, once it was said aloud. He sends you his bill, in the end, as a joke, and you pay it.', g: { dignitas: 3, popularity: 2, money: -20 }, k: 'told' },
      { say: 'Give her something for him to hear.', then: 'She tells it to the cat, in a low voice, with her back to him. She has always been able to lie to anybody. He goes off without his cloak. Somebody spends a great deal of money that month on stopping a thing that you were never going to do.', g: { influence: 4 }, k: 'cat' },
    ] }) },

  { id: 'pue_v_lord', who: 'lord', ages: [24, 8], image: '🏛', place: 'steps', beat: (o) => ({
    text: `${o.n} is coming down the Forum steps with a crowd about him. He was always one for a crowd. He stops on the third step.\n\n"Here," he says. "Just here. I had forty boys, and ${o.won ? 'he came up at me with the lid of a jar' : 'he would not go down. I had to sit on him'}." They laugh, and they look at you to see who you are. He is smiling too, but he has gone a little red. He is asking you something, and he cannot ask it in front of them.`,
    opts: [
      { say: 'Say that he was the best that you ever fought.', then: 'It is true, and you say it loudly. He puts his arm through yours. You go the whole length of the Forum like that, with forty people behind you, and a good many of them had never thought of bowing to you before.', g: { lord: 20, influence: 3 }, k: 'best' },
      { say: 'Tell them how it really went.', p: ['oratory', 8], then: 'You do his voice, and the way he called for his tutor. They are holding on to each other. He laughs longest, because he has to. He will never forgive you. Neither will they ever forget you.', g: { popularity: 6, lord: -18 }, k: 'tale', bad: 'You had it by heart when you were fourteen. It does not seem so funny now, on the steps, with his people round him. "Well," he says kindly. "We were boys."', bg: { popularity: -2, lord: -6 } },
      { say: 'Say, "I shall want something from you, one day."', p: ['intrigue', 7], then: '"I know," he says, very low. "I have been waiting for it." He had thought that you would ask for more, and sooner. He sends round in the morning, and it is done before noon.', g: { influence: 6, lord: 4 }, k: 'owed', bad: 'He hears it, and so does the man next to him. The smile stays where it is. "You haven\'t changed," he says, and the crowd goes on down.', bg: { lord: -8, stress: 2 } },
    ] }) },
];
