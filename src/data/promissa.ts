// What the first pages of two lives had left lying (R555). The recruit's: "your father is dead and the farm will not feed
// another mouth", and then no word of the farm. The ward's: "guardians have been known to help themselves", and after the
// toga no word of the guardian. Played by engine/promissa.ts. The small farm bought up by the rich man next to it, while
// its men were with the standards: Sallust, Jugurtha 41.8; Horace, Odes 2.18.23-28; Pliny, Letters 3.19 for the other side
// of the hedge. A guardian condemned by the action on guardianship lost his good name (Gaius, Institutes 4.182).
import type { Beat } from '../engine/scenae';

export interface FarmT {
  /** a sum in the money of the year */
  sum: (n: number) => number;
  /** what he has done for the place, for and against */
  tally: number;
  /** his mother lives */
  mater: boolean;
  /** who has the farm: his brother, or a cousin when the brothers of the book live elsewhere */
  kin: string;
  /** the farm is in a province beyond the sea */
  far: boolean;
  talk: number;
}
export interface PromissumScene<T> { id: string; image: string; title: string; beat: (t: T) => Beat }

export const FARM: PromissumScene<FarmT>[] = [
  { id: 'bos', image: '🌾', title: 'The Yoke', beat: (t) => ({
    text: `Your ${t.kin} has the farm, since your father died. He cannot write, and he does not like the scribe, and so he has sent a man; and the man has been eleven days on the road to say it to you, and has it by heart.\n\n"The ox is dead. I have done the top field with the boy on the other side of the yoke. It can be done. It goes slowly. I am not asking you for anything. How are you?" The man shuts his eyes to be sure that this was all. "And then," he says, "I was to look at you, and see if you were fat."`,
    opts: [
      { say: 'Give him the price of a young ox.', then: 'You count it into his cloak, and sew it in yourself. He is to say that you won it at dice. He gets home with it, you hear in the spring. They have called the ox after you', g: { money: -t.sum(60), stress: -8 }, k: 'gave' },
      { say: 'Give him what you have on you.', then: 'It is not an ox. It is the front of one, says the man. He takes it. He says that it will be something to pull against', g: { money: -t.sum(15), stress: -2 }, k: 'some' },
      { say: 'Tell him to say that you are fat.', then: 'He looks at you. He says that he will say it. "But he will ask me twice," says the man', g: { stress: 6, bent: 'kind' }, k: 'none' },
    ] }) },
  { id: 'vicinus', image: '📜', title: 'The Man Next Door', beat: (t) => ({
    text: `There were six farms on that hill when you left it. There are two now. The other four belong to a gentleman from the city, who has never seen them, and he has a steward there who has; and he has thirty slaves on it, who sleep under the ground.\n\nThe steward has been very civil. He has said that he quite understands. He has put a fence round the spring. It had not belonged to anybody, the spring, that is what your ${t.kin} keeps saying; it was only there. They carry the water up from the river now. The man has let them know a price, and it is a poor one, and he has said that it will not be so good next year.`,
    opts: [
      { say: 'Have the best speaker in the century write to the magistrates, in the name of all of you.', p: t.talk, then: 'It is signed by eighty men, with their crosses, and the centurion has put his name at the top. Nobody at home had ever seen such a thing. The fence is moved back by a yard and a half, so that the spring is outside it. "In view of the service," says the magistrate', g: { stress: -8, bent: 'kind' }, bad: 'It is a very fine letter. It comes back with a note in the margin, that the matter of springs is one for the owner of the spring. Your brother would like to know what it was that you had said', bg: { stress: 6 }, k: 'gave' },
      { say: 'Send them the money for a well.', then: 'They dig for nine days, and come to rock, and go through it. It is brown for a month. The steward comes to look down it. He is perfectly civil. He goes home and writes to the city that they are digging', g: { money: -t.sum(50), stress: -6 }, k: 'gave' },
      { say: 'Write that they had better take the price.', then: 'It is what anybody would tell them. You had it all worked out, on the back of your shield, with a bit of chalk. It does not come off for weeks', g: { stress: 5, bent: 'hard' }, k: 'none' },
    ] }) },
  { id: 'mater', image: '🕯', title: 'What the Scribe Put In', beat: () => ({
    text: `It is from the scribe himself. He has not written to you before, on his own account, and he begins three times.\n\nYour mother had come to him with every one of your letters, and he had read them out to her. "But they were short," he says. "You write about the food. She used to sit there. So I put in a little. I put that you had asked after her knees; and I put that you had dreamed of the house. It was only at first. Then she would tell the others what you had said, and I had to remember it. She has gone blind now. She has them all in a jar. She says that nobody has such letters. I thought that you should know, in case you came home, and she were to thank you."`,
    opts: [
      { say: 'Write her a long one.', then: 'It takes you three nights. You ask after her knees. You had not dreamed of the house; but you do, on the second night, when you have got as far as the step. The scribe writes that he had not needed to put in anything. He has not taken his two asses', g: { stress: -10, bent: 'kind' }, k: 'gave' },
      { say: 'Send the scribe ten denarii, and tell him to go on.', then: 'He goes on. You get copies, now, so that you may know what you have said. You would not have thought it of yourself. It turns out that you are afraid of thunder, and that you miss the smell of the press', g: { money: -10, stress: -5 }, k: 'gave' },
      { say: 'Write that he is to stop it.', then: 'The next one is about the food, and he reads it to her as it stands. She is quiet for a time. "He is tired," she says to him', g: { stress: 8, bent: 'hard' }, k: 'none' },
    ] }) },
  { id: 'limen', image: '🚪', title: 'The Step', beat: (t) => (t.tally >= 0 ? {
    text: `You have been putting it off, and now you have gone; it is ${t.far ? 'a ship and three weeks' : 'three days'}, and the last ${t.far ? 'day' : 'of them'} is uphill. It is a good deal smaller. There is a dog, which does not know you. There are children, who do not either. They stand in a row, by size, and look at your boots.\n\nYour ${t.kin} comes round the end of the wall. He has a bucket. He puts it down, very carefully, as if it were the bucket that mattered. "We kept it," he says. You can see that they did. There is not a thing about the place that has not been mended with a piece of something else. ${t.mater ? 'Your mother has come with you, on the mule. She is feeling with her foot for the edge of the step.' : 'There is a stool against the south wall, by itself, which nobody has liked to move.'}`,
    opts: [
      { say: 'Stay for the ploughing.', then: 'You have forgotten how. The youngest shows you where to put your thumbs. You stay eleven days, and your hands bleed, and you sleep like a stone that somebody has dropped. When you go they are all of them at the wall. The one who is nine calls out to ask if you killed anybody, and is hit', g: { health: 4, stress: -14 }, k: 'tenet' },
      { say: 'Sign your share of it over to him.', then: 'He says no. He says it all through dinner. In the end he gets a piece of charcoal, and has the girl write on the wall that it is his, and that it is yours, and which of the olives is which', g: { dignitas: 2, stress: -10 }, k: 'tenet' },
      { say: 'Leave what you brought on the step, and go before it gets dark.', then: 'It was a cloak, and some money, and a knife for the boy. You are at the bend when you hear somebody running. It is only the dog. It comes with you as far as the river', g: { money: -t.sum(40), stress: -4 }, k: 'tenet' },
    ] } : {
    text: `You have been putting it off, and now you have gone; it is ${t.far ? 'a ship and three weeks' : 'three days'}, and the last ${t.far ? 'day' : 'of them'} is uphill. You go past it. You have to come back, and look for the bend in the road.\n\nThere is a vineyard there. It is a very good one. The house has been taken down for the stone, and there is a wall with the stone in it. You know some of them. Only the step is left, since it was too big to shift; it lies there by itself in the third row, with a vine on each side. There is a man in a chain, hoeing round it. He says that he does not know anything about it. He says that it is a nuisance.${t.mater ? ' Your mother would not come with you. You see now that she had known.' : ''}`,
    opts: [
      { say: 'Ask the steward what he wants for it.', then: 'He gets out a list. He is civil. He sells you the third row, and the fourth, and a strip on the south side with two olives, for about four times what they gave the family. You stand on the step with the paper in your hand. There is nothing behind it to go into. You have a hut there by the winter', g: { money: -t.sum(800), stress: -12 }, k: 'emptus' },
      { say: 'Sit down on it for a time.', then: 'It is warm. There is the hollow in it, on the left, where one put one\'s foot. Nobody tells you to go. The man in the chain hoes all round you, and says, as he comes by for the second time, that it is a good stone', g: { stress: 4, bent: 'close' }, k: 'perdit' },
      { say: `Go and find your ${t.kin}.`, then: 'He is a porter, on the river. He has got very strong, he tells you. He says that it was a fair price. You had said that it was; he had your letter in his hand when he signed', g: { money: -t.sum(20), stress: 8 }, k: 'perdit' },
    ] }) },
];

export interface TutorT { name: string; sum: string; how: string; honest: boolean; paid: boolean; won: boolean; sly: number; age: number; rich: number }
export const TUTOR: PromissumScene<TutorT>[] = [
  { id: 'lanx', image: '🏺', title: 'The Dish', beat: (t) => (t.honest ? {
    text: `Your old guardian ${t.name} has sent round a slave with a purse. There are three denarii in it. He has been over the accounts of your boyhood again, says the slave; he does it every year, in the week of the Saturnalia, when it is too cold to go out. There was a mule sold twice. That is to say, it had been sold once, and written down twice.\n\nYou had thought that all of this was over with the day when you put on the toga. It appears that he has not been sleeping. The slave has orders to wait for a receipt.`,
    opts: [
      { say: 'Write him one, with the date and the mule.', then: 'You are told that he has had it put up in his study, where other men have a treaty. He has started on the oil', g: { money: 3, stress: -4 }, k: 'bonus' },
      { say: 'Take it round yourself, and stay to dinner.', then: `${t.name} has the books out on the table, among the dishes. He takes you through the year in which you had the fever. You learn what the doctor cost, and that he had sat up with you for nine nights; he had put it under "lamps"`, g: { stress: -8, bent: 'kind' }, k: 'bonus' },
      { say: 'Send it back, and say that it does not matter.', then: 'You could not have said anything worse. He is ill for a week', g: { stress: 3, bent: 'close' }, k: 'malus' },
    ] } : t.won || t.paid ? {
    text: `It is raining, and there is only one dry place, in the porch of the shoemaker, and there is a man in it already. It is ${t.name}. You have not been so near to him since ${t.won ? 'the praetor read out the finding' : 'the day when he counted it out on your table'}.\n\n${t.won ? 'A man who has been condemned on that charge may not speak for others in a court, nor be a witness to a will. People have stopped asking him to hold things. He has grown very careful: he is standing right at the edge, so as not to take up room, and his left side is getting wet.' : 'He has told everybody that you had made a mistake in the adding, and that he had let it go. You have heard it from four people. He knows that you have. He looks at the rain as one looks at a play.'}`,
    opts: [
      { say: 'Tell him that there is room.', then: 'He comes in by about a hand. Neither of you says anything more. When it stops he goes off first, and at the corner he turns round, and lifts his hand up, and thinks better of it, and scratches his ear', g: { stress: -4, bent: 'kind' }, k: 'bonus' },
      { say: 'Ask him what became of the silver.', then: 'He tells you. He tells you the name of the street, and what they gave for each piece. There had been a daughter, with a cough. She had died in any case. "It was a bad price, too," he says', g: { stress: 3 }, k: 'nosse' },
      { say: 'Walk on, in the rain.', then: 'You are wet to the skin by the Argiletum. You feel, on the whole, that you have come out of it well. You have a cold for a fortnight', g: { dignitas: 1, health: -1 }, k: 'malus' },
    ] } : {
    text: `You are at dinner, in a house where you have not been before, and the fish is brought in. It is a good fish. It is on a silver dish with a Triton in the middle, and the Triton has a dent in his nose.\n\nYou know the nose. You had done it yourself, when you were four, with a wooden sword. It had stood on the second shelf, in your father's dining room; and then for some years it had not, and nobody had said why. "It is old work," says your host, who has seen you looking. "I had it from a dealer in the Velabrum. He had it from ${t.name}."`,
    opts: [
      { say: 'Ask him what he gave for it.', then: `He is delighted to tell you. You do it in your head, with the rest of the shelf, and the shelf under that. It comes to rather more than you had been able to prove. Your host is still talking. "One would like to know," he says, "whose it was"`, g: { stress: 4 }, k: 'nosse' },
      { say: 'Buy it back from him, there, at the table.', then: 'He thinks that you have had too much to drink. He sells it. You carry it home under your cloak, smelling of fish. It is on the second shelf now. You had got the shelf wrong; it had always been a little lower down', g: { money: -t.rich, stress: -7 }, k: 'emptum' },
      { say: `Go round to ${t.name} the next morning, and describe the dish to him.`, p: t.sly, then: 'You describe it very well. You do not say why. He says nothing at all until you get to the nose. That evening there is a box at your door with a lamp in it, and six spoons, and a good deal of money, and nothing to say who had sent it', g: { money: 400, stress: -6 }, bad: 'He listens to it with his head on one side. "Your father had one like that," he says. "I was always so sorry that it was sold." He sees you to the door himself', bg: { stress: 7 }, k: 'nosse' },
    ] }) },
  { id: 'testamentum', image: '🕯', title: 'From a Guardian', beat: (t) => (t.honest ? {
    text: `${t.name}, who was your guardian, is dead, and he has left you something. It takes two men to carry it. It is the ledgers of your boyhood, eleven of them, tied up with a cord, and there is a letter lying on the top.\n\n"I have nothing else that is yours," it says. "I went through it once more, and it is right." He has put a mark in the third one. It is a page like the others. At the foot of it, in a corner, small, where it could not be taken for a sum, he has written: "Today he laughed at the goose."`,
    opts: [
      { say: 'Walk behind him with your head covered, as a son does.', then: 'There are nephews, and they are not pleased. The man in front with the torch looks round to see who it is, and he moves you up', g: { dignitas: 3, stress: 2 }, k: 'filius' },
      { say: 'Read them. All eleven.', then: 'It takes you until the spring. There is not much in them. There is what you ate, and what you broke; and in each year, in the last week of December, there is a mule', g: { stress: -8, bent: 'kind' }, k: 'legit' },
      { say: 'Have them put with the family papers.', then: 'They go up on the shelf with the leases. Your grandson will want to know, one day, who it was that could make such sevens', g: { dignitas: 1 }, k: 'filius' },
    ] } : {
    text: `${t.name}, who was your guardian, is dead. His heir has come to you in person, with a small box, and he puts it on the table and does not sit down. He has been told to give it to you by yourself. He has clearly opened it.\n\nIt is a list, in the old man's hand. It has the dates. "Taken from the boy: two lamps. Taken from the boy: the dish with the Triton. Taken from the boy: the rent from the lower farm, half." It is all there. It goes on for four pages, and it comes to ${t.sum} denarii, and he had added it up correctly. There is a line at the end, and under the line it says: "He never asked me."${t.paid || t.won ? ' That has been struck out. Above it he has put: "He asked me once."' : ''}`,
    opts: [
      { say: 'Burn it at the lamp, with the heir looking on.', then: 'He had been holding his breath, it seems, since the door. He tells it everywhere. You are asked to be a guardian yourself after that, eleven times in two years, and you say no', g: { dignitas: 4, stress: -5 }, k: 'ussit' },
      { say: 'Ask the heir what he means to do about it.', then: 'He had been afraid that you would. He has brought a third of it with him, in his left sleeve. He takes it out. One sees that there had been something else in the right sleeve, for if you had been less polite', g: { money: 600, stress: 1 }, k: 'exegit' },
      { say: 'Keep it.', then: 'It is in the box with your own accounts. You have taken it out twice. He had begun with the lamps; and one can see from the hand that he had been a good deal frightened, over the lamps', g: { stress: 3, bent: 'close' }, k: 'servavit' },
    ] }) },
];
