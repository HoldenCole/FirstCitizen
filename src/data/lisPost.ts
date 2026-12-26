// What is left of the one long matter (R703, data/lis.ts) when it has been decided: the first weeks after it, the first time
// that he stands for an office, the enemy's funeral, a child who asks, and, where it ended in peace, a woman of that house.
import type { LisKey, LisPick, LisT } from './lis';

export type LisEnd = 'vici' | 'victus' | 'pax';
export interface PostT extends LisT { key: LisKey; end: LisEnd; mark: string; was: string; child: string; cHe: string; chis: string; chim: string; bride: string; bAge: number; ago: string; odds: number; dowry: number }
/** `rel`: what his house thinks of it. `votes`: at the poll that is coming, and `badVotes` if it goes wrong. */
export interface PostPick extends LisPick { rel?: number; votes?: number; badVotes?: number }
export interface PostScene { image: string; title: string; beat: (t: PostT) => { text: string; opts: PostPick[] } }

/** What he had to sell, and what there was of it that anybody would want back. */
const LOT: Record<LisKey, [string, string]> = {
  test: ['a child\'s bed, a very small one, that he had kept in his own room', 'the bed'],
  limes: ['the old red bull with the crooked horn, who will not go up the ramp', 'the bull'],
  nomen: ['the counting board, worn white in the middle', 'the board'],
  fama: ['a comb, and a pot for rouge, and a mirror that somebody has wrapped in a shawl', 'the shawl and what is in it'],
  servus: ['the lists themselves, eleven chests of them, for the parchment', 'the chests'],
};
/** What was lost, as one goes past it afterwards. */
const LOST: Record<LisKey, (t: PostT) => string> = {
  test: (t) => `The road to the coast goes past the farm at ${t.town}. There is new thatch on the byre. Old Dama is at the gate, and lifts his hand, and then looks behind him and puts it down.`,
  limes: (t) => `One can see it from the road at ${t.town}: a new wall, twice as long as it need be, with the oak on the other side of it. Somebody has whitewashed the stone.`,
  nomen: (t) => (t.poor ? 'You have a corner of somebody else\'s room now, with a curtain. The people who have your old one have put a pot of basil in the window.' : 'You hear them crying the things from your hall in the Forum for two days. A man goes past you in the street with the bronze stove on a barrow, whistling.'),
  fama: () => 'They have a way of saying your name now. They say it, and there is a small rest after it, about as long as it takes to lift an eyebrow. Boys do it. A man did it yesterday who was trying to be kind.',
  servus: () => 'You were his for as long as it takes to count out money. The whole street had emptied its jars and its shoes on to the clerk\'s table, and he counted it, and it was right to the coin, and he freed you in the proper form. You owe a little to two hundred people. They are very good about it. They ask you to carry things.',
};

export const POST: Record<LisEnd, PostScene> = {
  vici: { image: '🪙', title: 'Going, for the Third Time', beat: (t) => ({
    text: `It was not only the judgment. When it was known that ${t.f} could be beaten, everybody came who had been waiting, and there were a good many. Now there is a red flag at ${t.his} door, and a crier on a box, and what was in the house is standing in the street.\n\n${t.He} is there. ${t.He} has been told that there was no need. They have come to ${LOT[t.key][0]}, and nobody wants to begin, and the crier makes a joke about it. ${t.f} looks at the ground.\n\nThen somebody sees you, and says so, and they make a way for you to the front.`,
    opts: [
      { say: `Buy ${LOT[t.key][1]}, and send ${LOT[t.key][1].endsWith('s') ? 'them' : 'it'} back into the house.`, then: `You say a sum, and nobody says another. The two porters do not understand which way they are to go, and you have to point. ${t.f} does not thank you. ${t.He} goes in after them and shuts the door. In the winter somebody tells you that ${t.he} speaks of you quite often, and always gets your name right`, g: { money: -t.fee(300), popularity: 3, dignitas: 2, op: 35, said: 'You bought back one thing for me at the sale' }, rel: 10, k: 'clemens' },
      { say: 'Stand in the front, with your arms folded, until the last pot is sold.', then: `It takes till sunset. Nobody jokes any more after you have come. People will say for years that they saw it: how young you were, and that you did not once look away. ${t.f} has a nephew, about your own age. He stood on the other side the whole time with his arms folded too`, g: { dignitas: 6, influence: 4, stress: 4, op: -15, said: 'You stood and watched my house sold', bent: 'hard' }, rel: -12, k: 'durus' },
      { say: 'Turn round, and go home.', then: 'They are disappointed, one can see it. They had wanted to be there when you did something. You hear the crier begin again behind you before you get to the corner', g: { stress: -4 }, k: 'domum' },
    ] }) },
  victus: { image: '🚪', title: 'The Morning After', beat: (t) => ({
    text: `${LOST[t.key](t)}\n\nAs for ${t.f}, ${t.he} has gone up in the world. People who had never asked ${t.him} to dinner ask ${t.him} now, and ${t.he} is stopped in the street by men with petitions. It does a person good to have won something. ${t.His} nephew is going to stand for office, as soon as he is old enough, and that will be in the same years as you.\n\nToday you turn a corner, and there ${t.he} is, with a dozen people behind ${t.him}. The street is not wide. Everybody has stopped talking.`,
    opts: [
      { say: 'Say good morning first, by name.', then: `"Good morning, ${t.f}," you say, as one would say it to anybody. It costs you more than the judgment did. ${t.He} had not been ready for it, and ${t.he} says good morning too. It is told all over Rome that evening, and it is not told against you`, g: { dignitas: 5, stress: 5, op: 12, said: 'You greeted me in the street after you had lost' }, rel: 5, k: 'nod' },
      { say: `Tell ${t.him} that you have a long life in front of you, and ${t.he} has not.`, then: `You say it quite quietly. Nobody laughs. A man at the back of ${t.his} people thinks it over, and that same week he comes to your door in the morning, by himself, and says that he should like to be there when it happens`, g: { influence: 4, clients: 2, stress: 3, op: -12, said: 'You threatened me in the street' }, rel: -8, k: 'swore' },
      { say: 'Go round by the other street.', then: 'It is not far. You find that there is a wine-shop there that you had not known about, and a short way through to the river. You go that way for about a year, and then one morning you forget', g: { stress: -3, dignitas: -2 }, k: 'round' },
    ] }) },
  pax: { image: '🍷', title: 'Dinner With the Enemy', beat: (t) => ({
    text: `You have been asked to dinner. ${t.noble ? 'Nobody of your name has eaten in that house since your grandfather, and he had said that the fish was off.' : `You had not known that one could be asked to dinner by the ${t.G}.`} There are far too many lamps, and too much food, and everybody is being careful with their elbows.\n\n${t.f} has put you in the best place, and does not know what to say to you there. The nephew, on the next couch, has not said anything at all. He is about your own age, and he is looking at you over his cup. Somebody drops a spoon, and four people say at once that it does not matter.\n\n"Well," says ${t.f}, at last. "It's cheaper than lawyers."`,
    opts: [
      { say: 'Laugh, and ask them all back to yours.', then: `They come. ${t.f} walks about with ${t.his} hands behind ${t.him}, looking at everything, and stops in front of your chair, and says "Hm." It is never quite easy. But the servants of the two houses are nodding to one another in the market, and one of your cooks has gone off with one of theirs`, g: { money: -t.fee(120), influence: 5, stress: -3, op: 15, said: 'You asked me to dinner, after everything' }, rel: 12, k: 'friend' },
      { say: `Ask ${t.him} to say a word for you, on the day when you first stand for something.`, then: `${t.He} thinks it over with a fig in ${t.his} hand. "They'd fall off their chairs," says ${t.f}. The idea pleases ${t.him} more and more. "If I'm alive," ${t.he} says. "If I'm not, he'll do it." The nephew chokes on his wine`, g: { influence: 2, op: 6, said: 'You asked for my voice when you stand for office' }, rel: 4, k: 'promise' },
      { say: 'Eat what you are given, thank them, and go home early.', then: 'That is correct, and everybody is relieved. You have paid what you had to pay, and so have they. From now on you will greet one another in the street, and nobody will have to cross it', g: { dignitas: 3 }, k: 'cool' },
    ] }) },
};

/** Peace, where the matter was another one (R827): every feud of every age used to end at the same table. What is staked is the same; short enough to need no shorter telling. */
const VOICE = 'You asked for my voice when you stand for office';
const made = (rel: string, then: [friend: string, promise: string, cool: string], say: [friend: string, promise: string, cool: string]) => (t: PostT): PostPick[] => [
  { say: say[0], then: then[0], g: { money: -t.fee(120), influence: 5, stress: -3, op: 15, said: rel }, rel: 12, k: 'friend' },
  { say: say[1], then: then[1], g: { influence: 2, op: 6, said: VOICE }, rel: 4, k: 'promise' },
  { say: say[2], then: then[2], g: { dignitas: 3 }, k: 'cool' },
];
export const PAX: Record<LisKey, PostScene> = {
  test: POST.pax,
  limes: { image: '🍷', title: 'Eleven Paces of Lead', beat: (t) => ({
    text: `${t.f} has sent for you to come and look at the pipe, and the whole village has come too. The water runs in at ${t.his} end, thinks about it, and comes out at yours, brown and then clear. "Eleven paces of lead," ${t.he} says. "Don't tell anyone at home what it cost."`,
    opts: made('You sent for wine for all of them, when the water came', [
      `They drink to the water in your wine. ${t.f} tries the water as well, makes a face, and swears that it was always better on ${t.his} side. After that there is a cheese at your door every market day, and nobody ever says who left it`,
      `${t.He} thinks, with one foot on the pipe. "I'd have to wash again," says ${t.f}. But ${t.he} has told the whole village before dark, so that there is no taking it back`,
      `It shuts. From now on you lift a hand to one another over the wall, and for two farms that is enough`,
    ], ['Send for your own wine, a cup for everybody.', `Ask ${t.him} to say a word for you, on the day when you first stand for something.`, 'See that the tap shuts, thank them, and ride home.'])(t) }) },
  nomen: { image: '🍷', title: 'Nineteen Times Paid', beat: (t) => ({
    text: `${t.f} is at your door in the evening, with a boy and a pan of coals. The boy has nineteen papers in a basket, and "paid" is written across each. "They ought to be filed," says ${t.f}. "I thought that we might burn them. It's a cold night."`,
    opts: made('You sent for wine and chestnuts, and we burned the papers', [
      `It takes until midnight, because ${t.he} will read each of them out first. "Eleven, for a mule. I remember that mule." By the twelfth you are both laughing. After the last ${t.he} falls asleep in your best chair, and you put a blanket over ${t.him}`,
      `${t.He} feeds the coals for a while. "They'd think that I had lent you the money for it," says ${t.f}. ${t.He} likes that. ${t.He} writes it down, with the date, and has you sign it`,
      'They make a great light, and then none at all. From now on you will greet one another in the street, and nobody will have to cross it',
    ], ['Send out for wine and chestnuts, and burn them one by one.', `Ask ${t.him} to say a word for you, on the day when you first stand for something.`, 'Tip in the whole basket, and say good night.'])(t) }) },
  fama: { image: '🍷', title: 'A Third Cup', beat: (t) => ({
    text: `It is her day, and ${t.f} has asked you out to the second milestone. ${t.He} has brought a stool, a wreath and three cups, and pours the first one on the stone. "She'd be getting fat by now," ${t.he} says. "She'd have us both to dinner, and tell us to stop it."`,
    opts: made('You had dinner brought out to her stone, for three', [
      `You eat at the side of the road, with the carts going past, and nobody takes the third place. ${t.f} tells you what she was like. There had been nobody left to tell. When it gets dark you walk home together, slowly, because of the knees`,
      `${t.He} looks at the letters on the stone. "I told all Rome one thing about you," says ${t.f}. "I could tell them another." ${t.He} has the voice for it, and knows it`,
      `That is what one does. You will meet here once a year, and in the street on the other days, and nobody will have to cross it`,
    ], ['Send for a proper dinner, for three.', `Ask ${t.him} to say a word for you, on the day when you first stand for something.`, 'Pour out your cup for her, and go home.'])(t) }) },
  servus: { image: '🍷', title: 'What There Will Be, in Order', beat: (t) => ({
    text: `${t.f} has asked you to ${t.his} house, by the front door. There is one lamp, and one couch each, and beside your place lies a list: what there will be to eat, in order. Your name is at the top of it. "I have put you down as a guest," ${t.he} says. "It is correct."`,
    opts: made('You had me to dinner in your street', [
      `${t.He} comes to the minute. There is one table, with thirty people round it, and no order in anything. ${t.f} sits very straight. Towards the end somebody hands ${t.him} a small child to hold. ${t.He} looks for the place where it belongs, and then keeps it`,
      `${t.He} moves the salt a little to the left. "I should have to say that I had made an error," says ${t.f}. "It would have to be entered." ${t.He} enters it, the same evening, under your name`,
      `You reach the last line together, and ${t.he} ticks it. From now on ${t.he} greets you in the street by your name, the whole of it, in the right order`,
    ], [`Ask ${t.him} to dinner in your street, where there is no list.`, `Ask ${t.him} to speak for you, if you ever need a voice in the street.`, 'Eat it in the order in which it is written, and thank them.'])(t) }) },
};

export const COMITIA: PostScene = { image: '🗳', title: 'Your Name on a Wall', beat: (t) => {
  if (t.end === 'pax') return {
    text: `It is the first time that you have asked anybody for their vote. You have a toga whitened with chalk, and your mouth is dry, and you have called a butcher by the wrong name twice.\n\nThere is a stir at the end of the street, and here comes ${t.f}, with forty of the ${t.G}'s people behind ${t.him}. The whole street goes quiet. They all know about ${t.was}.\n\n"This is the one," ${t.he} tells the butcher. "We were at law for a year and a half, and I'd have had the shirt off his back. ${t.mark === 'promise' ? 'And I gave my word that I would come.' : 'So I suppose that I know him better than you do.'}"`,
    opts: [
      { say: `Take ${t.his} arm, and go down the street with ${t.him}.`, then: 'People come out of the shops to look. Nobody is listening to a word that either of you says. They only want to be able to tell their wives that they saw the two of you side by side', g: { popularity: 2 }, votes: t.mark === 'promise' ? 5 : 3, k: 'arm' },
      { say: `Ask ${t.him} to tell them the whole story, from the beginning.`, p: 0.65, then: `${t.He} tells it very well. ${t.He} does all the voices. It is rather hard on you, and by the end of it the whole street is on your side, and so is ${t.he}`, g: { popularity: 4 }, votes: 6, bad: `${t.He} tells it very well, and halfway through ${t.he} begins to remember how it was. ${t.He} gets quieter. By the end ${t.he} is not looking at you, and the butcher has gone in`, bg: { stress: 4 }, badVotes: 0, k: 'story' },
      { say: `Thank ${t.him}, and say that you would rather win it alone.`, then: `"He would, too," says ${t.f} to the butcher. ${t.He} is not offended. It is told about you afterwards, and people repeat it with some respect, chiefly those who had not been going to vote for you`, g: { dignitas: 5, stress: 1 }, votes: 0, k: 'alone' },
    ] };
  const lost = t.end === 'victus', soft = t.mark === 'clemens';
  if (soft) return {
    text: `It is the first time that you have asked anybody for their vote. You have a toga whitened with chalk, and your mouth is dry, and you have called a butcher by the wrong name twice.\n\nThere is somebody standing at the corner in an old cloak, and it takes you a moment to see who it is. ${t.f} has grown thin. ${t.He} has walked here, because the litter was sold.\n\n"I've been telling them," ${t.he} says. ${t.He} means the butcher, and the people round him. "They wanted to know what you're like when you've won. I'm the one to ask, I said."`,
    opts: [
      { say: `Ask ${t.him} to stand beside you.`, then: `${t.He} stands there all day. ${t.He} does not say much. Whenever anyone brings up ${t.was}, they look at ${t.him}, and ${t.he} nods, and that seems to settle it`, g: { popularity: 2, op: 10, said: 'You asked me to stand beside you at the poll' }, votes: 4, k: 'stand' },
      { say: `Have a chair brought, and send ${t.him} home in it.`, then: `"I can walk," says ${t.f}. But ${t.he} gets in. You see the hand come out of the curtain and wave to the butcher, as people used to do who had been somebody`, g: { money: -t.fee(20), dignitas: 2, op: 5, said: 'You sent me home in a chair' }, votes: 2, k: 'chair' },
    ] };
  return {
    text: `It is the first time that you have asked anybody for their vote. You have a toga whitened with chalk, and your mouth is dry, and you have called a butcher by the wrong name twice.\n\nThe butcher does not mind. He is looking over your shoulder. "Is it true, what they say about you?" he asks. ${lost
      ? `They are ${t.f}'s people, eleven of them, one to every corner, and they have been there since it was light. They are telling it to anyone who stops: ${t.was}, and what the judge had said, and how you looked.`
      : `It is ${t.f}'s nephew, with some friends. He has been there since it was light. He tells anyone who stops about ${t.was}, and how an old man's house was sold in the street, and who stood in front with his arms folded.`} ${lost ? `${t.f} ${t.he === 'she' ? 'herself' : 'himself'} is sitting across the way with a cup of something hot. ${t.He} lifts it to you.` : 'He is good at it. Some of the women are crying.'}`,
    opts: [
      { say: 'Get up on the butcher\'s block, and tell it yourself.', p: t.odds, then: 'You tell them all of it, and you leave in the parts that do not suit you. That is what does it. When the others start again, somebody throws a sausage', g: { popularity: 5, dignitas: 2 }, votes: 2, bad: 'You begin too far back, and have to explain who everybody was. The people at the edge go home. The others wait politely until you have finished, and then ask them if it was like that', bg: { stress: 5 }, badVotes: lost ? -6 : -4, k: 'block' },
      { say: `Pay ${lost ? 'the eleven' : 'his friends'} to go and stand somewhere else.`, then: 'They are quite reasonable about it. They would sooner be sitting down. Two of them take your money and stay where they are, but they tell it without any heart', g: { money: -t.fee(1500) }, votes: lost ? -2 : -1, k: 'paid' },
      { say: 'Go on shaking hands, and let them talk.', then: 'It is a long day. You can hear them behind you in every street, always the same words in the same order, so that by the evening you could have joined in', g: { dignitas: 2, stress: 3 }, votes: lost ? -5 : -3, k: 'on' },
    ] };
} };

export const FUNUS: PostScene = { image: '⚱', title: 'The Last of That', beat: (t) => {
  const how = t.end === 'pax' ? `You had been to dinner there last month. ${t.He} had told the story of ${t.was} again, and had got the end wrong.` : t.end === 'vici' ? `It was in a hired room, on the third floor. ${t.He} had never got ${t.his} feet under ${t.him} again, after ${t.was}.` : `It was in ${t.his} own bed, with the doctor there and a great many people in the hall. ${t.He} had done well out of life, after ${t.was}, and it had all begun with you.`;
  return {
    text: `${t.f} is dead. ${how}\n\nThe nephew has come to tell you himself. He need not have; one sends a slave with that. He is ${t.end === 'victus' ? 'a man of some weight now, and people give way to him in doors' : 'grey at the temples already'}, and he stands in front of you with his hands hanging. "${t.He} said something about you," he says. "Near the end. I thought that I had better bring it."\n\n"${t.He} said, 'Tell him that I'd have ${t.end === 'vici' ? 'done the same' : t.end === 'victus' ? 'given it back, if he\'d asked me again' : 'missed it'}.'"`,
    opts: [
      { say: 'Put on your dark cloak, and walk behind the bier.', then: `They make room for you, quite near the front. You think that you will feel something about ${t.was}, and what you think of all the way is that ${t.he} was the first person in the world who ever took you seriously`, g: { dignitas: 3, stress: 2 }, rel: 15, k: 'went' },
      { say: 'Give the nephew your hand, and send something for the pyre.', then: `He holds it a little longer than is usual. Neither of you says that it is over, but he looks round your ${t.hall} as he goes out, at all the things that he had been told about as a boy`, g: { money: -t.fee(200) }, rel: 8, k: 'sent' },
      { say: 'Say that you have nothing to say.', then: `He nods. He had thought as much, he says, and so had ${t.f}. When he has gone you find that you are still standing in the middle of the ${t.hall}. There had been a good deal to say, after all`, g: { stress: 6, bent: 'close' }, rel: -5, k: 'none' },
    ] };
} };

export const LIBERI: PostScene = { image: '👦', title: 'The Children Ask', beat: (t) => ({
  text: `${t.child} has heard it from somebody. It is always from somebody. ${t.cHe} comes in when you are busy and stands on one leg until you look up.\n\n"Is it true about ${t.was}?"\n\nYou were not much more than a child yourself. ${t.end === 'vici' ? `You won it, and ${t.f} was sold up in the street, and it was in all the talk of the town for a winter.` : t.end === 'victus' ? `You lost it, before a great many people, and you can still tell which stone you were looking at.` : `You made it up between you in the end, you and ${t.f}, and it cost you something, and you have never been quite sure which of you was the more surprised.`} "Were you frightened?" ${t.child} asks. ${t.cHe} has put the other foot down.`,
  opts: [
    { say: `Say yes, and tell it as it was, with what ${t.pa} did.`, then: `It takes until bedtime. ${t.cHe} does not interrupt once. "So ${t.he} was right, a bit," says ${t.child} at last. "The bad one." You say that ${t.he} was, a bit. In the night you hear ${t.chim} telling it to somebody through the wall, and ${t.cHe.toLowerCase()} has not left that out`, g: { op: 14, said: 'You told me the truth about the old quarrel', stress: -3 }, k: 'true' },
    { say: 'Tell it as it ought to have been, with a storm in it.', then: `The storm is a great success. So is the wolf. ${t.child} goes off to be you, with a stick, in the garden, and beats ${t.f} three times before supper. You wonder whether you should have said anything about the nephew, whose boys go to the same school`, g: { op: 8, said: 'You told me the story with the wolf in it', stress: -5 }, k: 'wolf' },
    { say: 'Send for the nephew, and let the two of you tell it together.', then: `He comes. He has it quite differently. In his, you were seven feet tall and had been to Greece. The pair of you go at it across the table until the lamps smoke, and ${t.child} looks from one to the other of you as if it were a ball game`, g: { op: 10, said: 'You and their nephew told me both sides', influence: 2 }, rel: 10, k: 'both' },
  ] }) };

export const ADFINIS: PostScene = { image: '💍', title: 'It Would Finish It Off', beat: (t) => ({
  text: `${t.f} has come to see you, and has walked twice round the table. "There's my niece," ${t.he} says. "${t.bride}. She's ${t.bAge}. She has turned down three, and she's told me why, each time, and she was right." ${t.He} picks up your inkpot and puts it down. "It would finish it off, you see. ${t.was.charAt(0).toUpperCase()}${t.was.slice(1)}, and all that. Nobody could start it again if we had the same grandchildren."\n\nShe is not supposed to be there, but she is; she has come in behind ${t.him}, and is reading the labels on your books. "${t.He}'s asked me to say that I don't mind," says ${t.bride}. "I said that I would come and look first."`,
  opts: [
    { say: 'Ask her what she has seen so far.', then: `"You've read these," she says. "Most people haven't." It is settled before the wine comes. At the wedding the two houses sit on two sides of the room, and by midnight one cannot tell which is which, and ${t.f} is asleep on your mother's cousin`, k: 'wed' },
    { say: 'Tell them both, honestly, that you had not thought of marrying yet.', then: `"There," says ${t.bride}. "I said so." She does not seem hurt. She takes a book with her, and brings it back within the month, with a note in it about a mistake on the ninth page. She marries a man from Naples that autumn, and is happy, as far as anybody hears`, g: { stress: 1, op: -4, said: 'You would not have my niece' }, k: 'no' },
  ] }) };
