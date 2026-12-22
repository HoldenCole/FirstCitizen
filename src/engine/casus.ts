// One case out of the month's cases, one client out of the morning's: a name, a trouble and a decision. engine/casusState.ts
// says when one comes (the second time an action is taken in a month, at most every five months, in place of a chance
// event). Each list goes round whole before a case comes back, and then they come years apart (CASUS_REST).
import type { GameState, StatKey } from './types';
import { EVENTS, type EventDef } from './events';
import { sgn, STAT_NAMES } from './util';
import { CASES } from './casusState';
import * as fx from './effects';

interface Gain { money?: number; dignitas?: number; popularity?: number; clients?: number; influence?: number; stress?: number }
/** A sure answer (d), or a test of a stat (k, at difficulty n): d and say if it goes well, bad and sad if not. */
interface Reply { label: string; k?: StatKey; n?: number; d: Gain; say: string; bad?: Gain; sad?: string }
export interface Casus { id: string; title: string; text: string; from?: number; to?: number; replies: Reply[] }

const ORDER = ['money', 'dignitas', 'popularity', 'clients', 'influence', 'stress'] as const;
const WORD = { money: 'denarii', dignitas: 'dignitas', popularity: 'popularity', clients: 'clients', influence: 'influence', stress: 'stress' };
const told = (g: Gain): string => ORDER.filter((k) => g[k]).map((k) => (k === 'money' ? `${g.money! > 0 ? '+' : '−'}${Math.abs(g.money!).toLocaleString('en-US')} denarii` : `${WORD[k]} ${sgn(g[k]!)}`)).join(', ') || 'nothing changes';
const give = (s: GameState, g: Gain): string[] => ORDER.filter((k) => g[k]).map((k) => fx[k](s, g[k]!));
const upper = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export const CAUSA: Casus[] = [
  { id: 'cloak', title: 'The Cloak at the Baths', text: 'Your client is Sextus Mevius, a dyer, and he is charged with walking out of the baths in another man\'s cloak. The other man is a banker named Titinius, with a good advocate and a cold. Mevius tells you, an hour before the hearing, that he took it. It was raining, he says.',
    replies: [
      { label: 'Say nothing of what he told you, and plead mistake.', k: 'oratory', n: 8, d: { money: 200, influence: 2 }, say: 'You ask how many men in the room could swear to their own cloak in the dark. The judge, it turns out, could not', bad: { dignitas: -2 }, sad: 'Titinius\' slave turns back the hem and shows the judge a name sewn into it' },
      { label: 'Make him give it back in the street, and call it settled.', d: { popularity: 1 }, say: 'Titinius puts it on, sneezes, and shakes hands. Nobody is paid, you least of all' },
      { label: 'Give up the case.', d: { dignitas: 1, clients: -1 }, say: 'You will not say to a judge what you know to be false. Mevius finds somebody who will' },
    ] },
  { id: 'well', title: 'Two Farms and a Well', text: 'You speak for Oppia, a widow with six acres near Gabii. Her neighbour Lollius has dug a well, and hers has gone dry. He may dig on his own land: that is the law, and his advocate means to say so and sit down.',
    replies: [
      { label: 'Argue that he dug it out of spite.', k: 'oratory', n: 9, d: { dignitas: 2, influence: 2 }, say: 'You bring in two of his own ploughmen, who heard him say it. The well is to be stopped', bad: { dignitas: -1, stress: 2 }, sad: 'His ploughmen heard nothing. His ploughmen, it appears, have never heard anything in their lives' },
      { label: 'Go out to Gabii and talk to him.', k: 'stewardship', n: 7, d: { clients: 2, stress: 1 }, say: 'You walk the boundary with him in the heat. By evening she has the water on alternate days, and he has her figs', bad: { stress: 3 }, sad: 'He shows you the well, and is proud of it, and you go home' },
      { label: 'Tell her that she will lose, and take no fee.', d: { popularity: 1 }, say: 'She thanks you and sells the six acres to Lollius in the spring' },
    ] },
  { id: 'tablets', title: 'The Witness Who Can Be Had', text: 'It is a matter of a debt, three thousand denarii, and it hangs on one witness: Naevius, a clerk, who saw the money counted. He says that he remembers it quite well. He says that for eighty denarii he could remember it better.',
    replies: [
      { label: 'Pay him.', d: { money: -80, influence: 2, stress: 2 }, say: 'He remembers the colour of the bag. You win, and he bows to you in the street from now on, which you could do without' },
      { label: 'Put him in front of the judge and tell the judge what he asked.', k: 'oratory', n: 8, d: { dignitas: 3 }, say: 'Naevius goes a bad colour. The judge asks the other side what they paid him, and they tell him', bad: { dignitas: -2, stress: 2 }, sad: 'Naevius weeps. He weeps very well. The judge looks at you as if you had done it' },
      { label: 'Do without him.', d: { stress: 2, dignitas: 1 }, say: 'You win half of it, on the tablets alone. Your client says half as if it were a bad smell' },
    ] },
  { id: 'dog', title: 'The Dog of Vibius', text: 'A dog has bitten a boy in the Vicus Tuscus. You are for the owner, Vibius, a leather-seller, who has brought the dog. The boy\'s mother has brought the boy. The dog has gone to sleep on the boy\'s feet.',
    replies: [
      { label: 'Let the judge look at them, and say very little.', k: 'intrigue', n: 6, d: { popularity: 2, influence: 1 }, say: 'He looks at them for some time. Vibius pays for the bandage, and the boy asks if he may come and see the dog', bad: { dignitas: -1 }, sad: 'The dog wakes up' },
      { label: 'Have Vibius pay what the law asks, today.', d: { dignitas: 1 }, say: 'It is not much. Vibius would rather have had a speech, and tells you so' },
      { label: 'Say that the boy provoked it.', k: 'oratory', n: 7, d: { money: 150, popularity: -1 }, say: 'You win. The mother takes the boy home by the hand and does not look round', bad: { popularity: -2 }, sad: 'Somebody shouts at you to try it on a grown man. The judge does not call for silence' },
    ] },
  { id: 'freedom', title: 'Whether She Is Free', text: 'A woman called Hilara keeps a cookshop by the river. A man from Capua says that she is his slave and ran from him nine years ago. She says that he freed her. There is no paper, and no witness but a brother of his who is drunk at the second hour of the day.',
    replies: [
      { label: 'Speak for her.', k: 'oratory', n: 9, d: { popularity: 4, dignitas: 2 }, say: 'Where there is doubt the law leans to freedom, and you make it lean. The cookshop does not charge you again', bad: { stress: 4, popularity: 1 }, sad: 'They take her out by the side door. The street remembers that you tried' },
      { label: 'Buy her claim from him before the hearing.', d: { money: -350, popularity: 3, clients: 2 }, say: 'He takes it, and counts it twice. She pays you back in eleven years, to the last coin' },
      { label: 'Speak for the man from Capua, who can pay.', k: 'oratory', n: 6, d: { money: 500, popularity: -3 }, say: 'You win, and are paid at once, in new money. You go home the long way round, not to pass the river', bad: { popularity: -3 }, sad: 'You lose, in front of the whole riverside, and they cheer when you do' },
    ] },
  { id: 'friend', title: 'The Man on the Other Bench', text: 'You are half-way through your case against a builder, Aulus Seius, when you see who has come to sit beside him: a friend of your own house, who has eaten at your table. He lifts a hand to you. Your client has seen it too.',
    replies: [
      { label: 'Go on, and spare nobody.', k: 'oratory', n: 8, d: { dignitas: 2, influence: -1 }, say: 'You win. Your friend says that it was very fine, and does not come to dinner until the winter', bad: { dignitas: -1, influence: -1 }, sad: 'You lose the case and the friend on one morning' },
      { label: 'Go on, but leave out the worst of it.', d: { influence: 1, dignitas: -1 }, say: 'You win less than you might have. Your client counts it, and counts what he thinks it should have been' },
      { label: 'Hand the case to a colleague there and then.', d: { influence: 2, clients: -2 }, say: 'Your friend sends a boar. Your client sends nothing, and says a good deal' },
    ] },
  { id: 'will', title: 'A Will Under a Lamp', text: 'An old man named Trebonius has died, and left everything to his cook. You are for the nephew. The night before, his steward brings you a second will, later than the first, all to the nephew. The seals are right. The wax is rather soft.',
    replies: [
      { label: 'Read it out.', k: 'intrigue', n: 9, d: { money: 700, stress: 3 }, say: 'Nobody touches the wax. The nephew is generous, and gives you to understand that he will always be generous', bad: { dignitas: -5, stress: 4 }, sad: 'The cook\'s advocate asks to hold it, and leaves his thumb in it' },
      { label: 'Send it back, and plead on the first will.', k: 'oratory', n: 10, d: { dignitas: 3, influence: 2 }, say: 'You say that a man may love his cook, but that he had been ill, and that she had kept the door. It is enough', bad: { stress: 2 }, sad: 'The judge has met the nephew. The cook inherits' },
      { label: 'Send it to the magistrate with a note.', d: { dignitas: 2, clients: -2 }, say: 'The steward is not in Rome the next day. Neither, for a year or so, is the nephew' },
    ] },
  { id: 'boy', title: 'The Other Advocate', text: 'The man against you is nineteen, and it is his first case. He has his speech written on his palm, and he is sweating, so that it is coming off. It is a matter of a leaking roof. His mother is on the front bench.',
    replies: [
      { label: 'Take him apart.', k: 'oratory', n: 5, d: { influence: 2, popularity: -1 }, say: 'It does not take long. An old senator at the back gets up and leaves, and the boy\'s mother goes on looking at you', bad: { dignitas: -3 }, sad: 'He throws up both his hands and tells the judge simply what happened to the roof, and you have no answer to it' },
      { label: 'Ask the judge for a short delay.', d: { dignitas: 2, clients: 1 }, say: 'He comes back with dry hands and pleads quite well. You win by a little. He writes to you when his first son is born' },
      { label: 'Settle over the roof.', d: { popularity: 1 }, say: 'They split the tiles between them. The boy shakes your hand, and leaves some of his speech on it' },
    ] },
];

export const CLIENS: Casus[] = [
  { id: 'debt', title: 'A Man Who Will Not Sit Down', text: 'A rope-maker named Pupius has come every morning for a month and has asked for nothing. Today, when the others have gone, he is still there. He owes a hundred and fifty denarii, and the man he owes it to has said something about his daughter.',
    replies: [
      { label: 'Pay it.', d: { money: -150, clients: 4 }, say: 'He cannot say anything. He mends every rope and strap in your house, for years, at night, when he thinks nobody is looking' },
      { label: 'Go with him to the lender.', k: 'intrigue', n: 7, d: { clients: 3, influence: 1 }, say: 'You ask after the lender\'s licence, and his weights, and his brother. The debt is found to be smaller than was thought, and in no hurry', bad: { money: -150, clients: 2, stress: 2 }, sad: 'He has been threatened by better men. You pay it in the end, and both of you know it' },
      { label: 'Tell him that you are not a bank.', d: { clients: -2 }, say: 'He nods, as if he had come to hear it. He is not there the next morning, and neither are two others' },
    ] },
  { id: 'twobrothers', title: 'Both of Them Yours', text: 'Two of your clients, Herennius the tinker and Herennius his brother, have had a fight about a cart. Each has come to ask you to stand by him before the magistrate. Each has come by a different door. They have just met in your atrium.',
    replies: [
      { label: 'Judge it yourself, here and now.', k: 'stewardship', n: 7, d: { clients: 3, dignitas: 1 }, say: 'One has it on the odd days and one on the even, and you keep the pole of the cart until they thank each other', bad: { clients: -3 }, sad: 'They are both insulted, and go off to the magistrate together, on the cart' },
      { label: 'Buy the cart.', d: { money: -120, clients: 2 }, say: 'You now have a cart. They come to borrow it, together' },
      { label: 'Send them both away until they can be quiet.', d: { clients: -1, stress: -1 }, say: 'They are quiet by the next market day. The tinker has a black eye, and will not say who gave it to him' },
    ] },
  { id: 'letter', title: 'A Letter for Moesia', text: 'Tuccia sells herbs. Her son is with the army on the Danube, and she has had no word since the autumn. She has brought you four eggs, and she wants you to find out. She has got it into her head that you know everybody.', from: 6,
    replies: [
      { label: 'Write to his legion.', d: { stress: 1, popularity: 2, clients: 1 }, say: 'It takes until the summer. He has been well all the time, and had not thought of it. She carries his letter about with her and makes people read it' },
      { label: 'Ask the men who bring the post.', k: 'intrigue', n: 6, d: { influence: 1, clients: 2 }, say: 'One of them knows the boy, and owes him money. She kisses you on both hands', bad: { stress: 2 }, sad: 'One of them knows. You eat the eggs, because she asks you if you did, and then you have to tell her' },
      { label: 'Take the eggs, and promise to look into it.', d: { stress: 1 }, say: 'She asks you again at every market until the spring. After that she does not ask' },
    ] },
  { id: 'sportula', title: 'The Same Man Twice', text: 'Your doorkeeper has been counting. A man named Naevius has been taking his basket in the morning, going out by the garden, changing his cloak and coming in again. He has done it for a year. He has five children, and one of the cloaks is quite good.',
    replies: [
      { label: 'Give him the third basket yourself.', d: { popularity: 2, money: -20 }, say: 'You hold it out before he can ask. The whole line laughs, and then he does. He comes once a day after that' },
      { label: 'Strike him off.', d: { clients: -1, dignitas: 1 }, say: 'The line is a good deal straighter the next day' },
      { label: 'Ask him how many others do it.', k: 'intrigue', n: 6, d: { money: 60, influence: 1 }, say: 'Eleven. He is hurt that you should think him the only one. He keeps your door for you now, and nobody gets past him', bad: { clients: -2 }, sad: 'He says none, and then warns all of them, and they go to another house' },
    ] },
  { id: 'vote', title: 'A Vote for Sale', text: 'Titinius the fuller brings in eighteen men every election, and he has always brought them in for you. He is sorry to say that another house has made him an offer. He is not a greedy man, he says. He says it to the ceiling.', to: 13,
    replies: [
      { label: 'Match it.', d: { money: -200, clients: 3 }, say: 'He is ashamed of himself, he says, and puts it away in his belt' },
      { label: 'Remind him who got his son off.', k: 'oratory', n: 7, d: { clients: 2, influence: 1 }, say: 'You do not raise your voice. He cries a little, and stays, and brings twenty', bad: { clients: -3 }, sad: 'He says that he was wondering when you would come to that. He takes the eighteen with him' },
      { label: 'Let him go.', d: { clients: -3, dignitas: 1 }, say: 'You wish him joy of it. By the next year the other house has found out what he is like' },
    ] },
  { id: 'poetaster', title: 'A Client with a Poem', text: 'Seius, who has never asked for anything but dinner, has written four hundred lines on your ancestors. He proposes to read them now. There is one ancestor in it whom you have never heard of, and he takes up most of the third part.',
    replies: [
      { label: 'Hear all of it.', d: { stress: 3, clients: 1, dignitas: 1 }, say: 'He does all the voices. The next day your doorkeeper is saying a piece of it, and two days later so is the baker' },
      { label: 'Pay him to stop.', d: { money: -50 }, say: 'He is a professional, and stops in the middle of a word' },
      { label: 'Ask him where he found the ancestor.', k: 'learning', n: 6, d: { popularity: 1, stress: -2 }, say: 'He says that he was afraid there were not enough of them. You laugh until you have to sit down, and so in the end does he', bad: { clients: -1 }, sad: 'He is wounded. He says that he found him where the others came from' },
    ] },
  { id: 'eviction', title: 'The Furniture in the Street', text: 'A family is sitting in the road outside your door on their own beds. The landlord put them out at dawn, and he is within his rights, and he is also a client of yours. The grandmother has been set down facing your door.',
    replies: [
      { label: 'Pay their quarter.', d: { money: -90, popularity: 3 }, say: 'The beds go up again. They get stuck at the same corner of the stairs' },
      { label: 'Lean on the landlord.', k: 'intrigue', n: 7, d: { popularity: 3, influence: 1 }, say: 'You speak of his other tenants, and of the state of his beams, and of the aediles. He had not understood, he says, that they were friends of yours', bad: { clients: -2, popularity: 1 }, sad: 'He says that if he wanted to be ruined he could do it without a patron, and stops coming' },
      { label: 'Go out by the garden.', d: { popularity: -2, stress: 1 }, say: 'They have gone by the evening. The grandmother\'s stool is still there, and nobody seems to want to move it' },
    ] },
  { id: 'apprentice', title: 'The Boy Who Can Count', text: 'A porter named Numisius has brought his son, who is nine. You are to ask him a sum, he says, any sum. You ask him one. The boy does it, and tells you what is wrong with the way you put it.',
    replies: [
      { label: 'Pay for a schoolmaster.', d: { money: -100, clients: 3, dignitas: 1 }, say: 'In six years he is keeping your accounts. In eight he has found out about your last steward' },
      { label: 'Find him a stool with a banker you know.', k: 'intrigue', n: 5, d: { influence: 2, clients: 1 }, say: 'The banker tries him on interest at a third of one per cent, and sends you a ham', bad: { clients: 1, stress: 1 }, sad: 'The banker says that he has boys. The porter thanks you all the same, and the child looks at you as if you had got it wrong' },
      { label: 'Give him a coin and tell him to be good.', d: { money: -1, popularity: 1 }, say: 'He tells you how many it would take to buy the house' },
    ] },
];

export const CONTIO: Casus[] = [
  { id: 'heckler', title: 'A Voice from the Steps', text: 'You are well into it when a man on the steps of Castor calls out, quite pleasantly: "What did you pay for your bread this morning?" You do not know. He can see that you do not know, and he has folded his arms to wait.',
    replies: [
      { label: 'Say that you do not know, and ask him.', d: { popularity: 3, dignitas: -1 }, say: 'He tells you. So do forty others. You find that you are making a speech about bread, and that it is better than the one you had' },
      { label: 'Guess.', k: 'stewardship', n: 7, d: { popularity: 4 }, say: 'You are out by one copper. "He buys it at Tuccius\'s," somebody shouts, "he\'s being robbed like the rest of us"', bad: { popularity: -4 }, sad: 'You name a price that has not been seen since your grandfather. They laugh for a long time' },
      { label: 'Go on as if he had not spoken.', d: { popularity: -1, dignitas: 1 }, say: 'He goes on standing there. After a time people begin to look at him instead of you' },
    ] },
  { id: 'stone', title: 'Somebody Throws Something', text: 'It is only half a cabbage, but it is well thrown. Your slaves have seen who it was, a boy on a statue\'s plinth, and they have started towards him. The crowd is making room, to see what you will do.',
    replies: [
      { label: 'Call them back, and thank him for the vegetables.', k: 'oratory', n: 6, d: { popularity: 4 }, say: 'You hold it up, and ask who has the other half. After that you could sell them anything', bad: { popularity: -2 }, sad: 'It would have been a good joke if your voice had held' },
      { label: 'Have him brought down.', d: { dignitas: 1, popularity: -3 }, say: 'He is about ten. Nobody says anything, and it is a bad sort of quiet' },
      { label: 'Wipe your face and go on.', d: { dignitas: 2, stress: 2 }, say: 'You get to the end. An old soldier in the front says that he has seen men do worse under less' },
    ] },
  { id: 'rival', title: 'Another Man on the Platform', text: 'You have come down, and a man you do not much like is going up. As he passes he says in your ear that he agrees with every word, and means to say so, if you will stand beside him while he does it. He has a bad name with the moneylenders, and they are here.',
    replies: [
      { label: 'Stand beside him.', d: { popularity: 3, influence: -2 }, say: 'He holds up your hand. It is a hot hand. The moneylenders write something down' },
      { label: 'Say that you have a dinner.', d: { influence: 1 }, say: 'He tells the crowd that you have a dinner. They seem to think it very funny' },
      { label: 'Go up again and answer him.', k: 'oratory', n: 9, d: { popularity: 3, dignitas: 3 }, say: 'You take him to pieces so gently that he thanks you for it at the end', bad: { popularity: -3, stress: 3 }, sad: 'He has been answering people since he was a boy, and has done very little else' },
    ] },
  { id: 'cripple', title: 'The Man in Front', text: 'There is a man in the front row on a board with wheels. He lost his legs in the war, he says, when you stop for breath, and what he wants to know is where the land is that they promised him. He is not shouting. It is so quiet that everybody hears it.',
    replies: [
      { label: 'Come down and ask him his name.', d: { popularity: 3, stress: 2, clients: 1 }, say: 'He tells you, and his century, and his centurion, and the day. You never do get back to your speech, and nobody asks for it' },
      { label: 'Promise him his land.', k: 'oratory', n: 7, d: { popularity: 6, stress: 3 }, say: 'They roar. He is the only one who does not. You see him every time you speak after that, and he always nods to you', bad: { popularity: -3 }, sad: '"That is what the last one said," he says' },
      { label: 'Tell him that it is a matter for the Senate.', d: { popularity: -2, dignitas: 1 }, say: 'He thanks you. He turns his board round. It takes him some time, on those stones, and everybody watches him do it' },
    ] },
  { id: 'note', title: 'A Note Passed Up', text: 'A folded piece of papyrus comes up to you over the heads of the crowd, from hand to hand. Your steward is in debt to half the Forum, it says, and he is standing on your left. He is. He is smiling at you.',
    replies: [
      { label: 'Go on, and look at the books tonight.', k: 'stewardship', n: 6, d: { money: 250, stress: 1 }, say: 'It is all there, in the column for lamp oil. You have never burned so much lamp oil. He pays most of it back', bad: { money: -100, stress: 3 }, sad: 'He has been to the books before you. The page is very clean' },
      { label: 'Read it out.', d: { popularity: 2, dignitas: -1 }, say: 'He is across the Forum before you have got to the end. They cheer him on, some of them with bets' },
      { label: 'Put it in your belt, and burn it.', d: { stress: 2, influence: 1 }, say: 'He works like three men for the rest of the year. You never say a word, and neither does he' },
    ] },
  { id: 'rain', title: 'Four People', text: 'It has rained since dawn, and there are four of them: two women under one cloak, a drunk, and a man who is, you think, waiting for somebody. You have an hour\'s speech. Your friends are looking at the sky and then at you.',
    replies: [
      { label: 'Give them the hour.', d: { stress: 2, dignitas: 2 }, say: 'You are never so good again. The women argue about it all the way home, and the drunk has it by heart' },
      { label: 'Take all four of them to a cookshop.', d: { money: -5, popularity: 2, clients: 1 }, say: 'The man was waiting for you. He had walked in from Bovillae to hear it, and he hears it, over the lentils' },
      { label: 'Go home.', d: { stress: -1 }, say: 'By the time you reach your door it has stopped raining' },
    ] },
];

export const OPUS: Casus[] = [
  { id: 'short', title: 'Eleven for a Dozen', text: 'Lollius has done business with your house for years. Today, going over it, you find that he has been giving you eleven for a dozen, not always, about one time in four. He has asked after your family every time.',
    replies: [
      { label: 'Show him the tally.', k: 'stewardship', n: 6, d: { money: 220 }, say: 'He goes over it with his finger, and comes to the same figure. He pays, and asks after your family', bad: { stress: 2, money: -60 }, sad: 'He goes over it with his finger, and shows you that it is you who owe him, and you cannot find the mistake' },
      { label: 'Say nothing, and count from now on.', d: { money: 80, stress: 1 }, say: 'He sees you counting. It is twelve every time after that. He is more polite than ever' },
      { label: 'Take your business elsewhere.', d: { dignitas: 1, money: -40 }, say: 'The next man gives you twelve, and never asks after anybody' },
    ] },
  { id: 'rush', title: 'Wanted by Tomorrow', text: 'A slave from a great house is in the doorway with an order. It would be a week\'s work, and his master wants it done by tomorrow night. He will pay double. You have already promised tomorrow to an old woman named Mevia, who will pay late, and in small coins.',
    replies: [
      { label: 'Do both, and do not sleep.', k: 'martial', n: 6, d: { money: 300, stress: 4 }, say: 'It is done as the lamps are being lit. The great house does not look at it until the Ides', bad: { money: 60, stress: 6 }, sad: 'You do both of them badly. The slave holds his up to the light, and takes off half' },
      { label: 'Take the double money.', d: { money: 300, popularity: -2 }, say: 'Mevia says that she quite understands. She tells everybody how well she understood' },
      { label: 'Send him to somebody else.', d: { popularity: 2 }, say: 'Mevia pays you late, in small coins, and with a cheese' },
    ] },
  { id: 'inspector', title: 'A Man from the Aediles', text: 'He has a tablet and a measuring-stick. Something of yours sticks out into the street further than it should, by a hand. The fine is forty denarii. He has a sore throat, he says, and it is thirsty work, and he looks about for somewhere to sit.', to: 239,
    replies: [
      { label: 'Give him a drink, and ten denarii under the cup.', k: 'intrigue', n: 5, d: { money: -10, influence: 1 }, say: 'He measures it again. It is remarkable what heat does to a stick', bad: { money: -60, dignitas: -1 }, sad: 'He writes that down as well' },
      { label: 'Pay the fine.', d: { money: -40, dignitas: 1 }, say: 'He is so surprised that he forgets to look at the back' },
      { label: 'Saw off the hand\'s breadth while he waits.', d: { stress: 1, popularity: 1 }, say: 'The street comes out to see. He measures it, and it is right, and he goes away with nothing at all' },
    ] },
  { id: 'rivaltrade', title: 'Across the Way', text: 'A man named Vibius has opened across the street from you, in the same line, at two thirds of your price. He waves to you in the mornings. You have been over at night to look at what he sells, and it is rubbish.',
    replies: [
      { label: 'Cut your price below his.', d: { money: -150, popularity: 2 }, say: 'You both lose money until the winter. He goes first' },
      { label: 'Put his work and yours side by side in the street.', k: 'oratory', n: 7, d: { money: 200, dignitas: 1 }, say: 'You let people pull at them. By noon his has come apart in a child\'s hands', bad: { money: -80 }, sad: 'It rains on both, and his happens to dry the better' },
      { label: 'Ask him to dinner.', d: { money: -20, influence: 1 }, say: 'He has the cheap end of the street and you the good end, and you have thought of putting up both your prices' },
    ] },
  { id: 'thiefhand', title: 'The Hand in the Box', text: 'You come back for your cloak and find your helper with his hand in the money-box. He is fifteen, and he has been with the house since he was eight. He has taken nine denarii. He puts them back one at a time, and he does not look up until the last.',
    replies: [
      { label: 'Ask him what it was for.', d: { money: -9, stress: 1, clients: 1 }, say: 'It was for a doctor. You go with him to see, and it is true. He is with you for thirty years' },
      { label: 'Turn him out.', d: { stress: 2, dignitas: 1 }, say: 'You do everything yourself for a month. You had forgotten how much of it there was' },
      { label: 'Give him the key.', k: 'intrigue', n: 6, d: { money: 150 }, say: 'You tell him that he will keep the box from now on, and count it every night. It has never been so right', bad: { money: -140, stress: 2 }, sad: 'It is right for eleven days. On the twelfth you have no box' },
    ] },
  { id: 'badcoin', title: 'Bad Silver', text: 'You drop the last customer\'s money on the counter, and one piece does not ring. You cut it, and it is copper under a skin of silver. Then you try the others. There are thirty, and he is only just round the corner.',
    replies: [
      { label: 'Run after him.', k: 'martial', n: 6, d: { money: 60, popularity: 1 }, say: 'You catch him by the fountain. He is as shocked as you are, he says, and pays you out of the other purse', bad: { money: -30, stress: 2 }, sad: 'He hears you and turns into the crowd by the market. He is quite used to it' },
      { label: 'Pass them on, one at a time.', d: { money: 30, stress: 2 }, say: 'It takes a month. One of them comes back to you' },
      { label: 'Nail one to the counter and melt down the rest.', d: { money: -30, dignitas: 1, popularity: 1 }, say: 'People come in to look at it. They count their change more carefully afterwards, and trust yours' },
    ] },
];

const fits = (s: GameState, x: Casus): boolean => (x.from === undefined || s.year >= x.from) && (x.to === undefined || s.year <= x.to);
/** The case of this window: the list as it stands in this year, in its order. */
export const caseOf = (s: GameState, list: Casus[], v: unknown): Casus => { const open = list.filter((x) => fits(s, x)); return open[Math.abs(Math.trunc(Number(v) || 0)) % open.length]; };

function answer(s: GameState, r: Reply): string {
  if (r.k && !fx.roll(s, fx.checkChance(s, r.k, r.n ?? 7))) return fx.join(r.sad ?? 'It goes badly', ...give(s, r.bad ?? {}));
  return fx.join(r.say, ...give(s, r.d));
}
function scene(id: string, image: string, list: Casus[]): EventDef {
  const of = (s: GameState, c: Record<string, unknown>) => caseOf(s, list, c.v);
  return {
    id, image, title: (s, c) => of(s, c).title, text: (s, c) => of(s, c).text, valid: (s) => s.player.inRome,
    options: [0, 1, 2].map((i) => ({
      label: list[0].replies[i].label,
      labelFn: (s, c) => of(s, c).replies[i].label,
      hint: (s, c) => { const r = of(s, c).replies[i]; return r.k ? `${STAT_NAMES[r.k]} check ${Math.round(fx.checkChance(s, r.k, r.n ?? 7) * 100)}%: ${told(r.d)}; otherwise ${told(r.bad ?? {})}` : upper(told(r.d)); },
      blocked: (s, c) => { const cost = -(of(s, c).replies[i].d.money ?? 0); return cost > 0 && s.player.money < cost ? `You need ${cost.toLocaleString('en-US')} denarii.` : null; },
      effect: (s, c) => answer(s, of(s, c).replies[i]),
    })),
  };
}
const EV: Record<string, EventDef> = {
  casus_causa: scene('casus_causa', '⚖', CAUSA),
  casus_cliens: scene('casus_cliens', '🚪', CLIENS),
  casus_contio: scene('casus_contio', '🗣', CONTIO),
  casus_opus: scene('casus_opus', '🧾', OPUS),
};
Object.assign(EVENTS, EV);
Object.assign(CASES, { casus_causa: CAUSA, casus_cliens: CLIENS, casus_contio: CONTIO, casus_opus: OPUS });
