// The last day of a man who dies at once (R710). There are many ways to die, and each belongs to a life: the senator in his
// seat, the shopkeeper with the tool in his hand, the governor in the middle of somebody else's case. It is told to him, as
// his own day, in three steps: where he is, one matter that he does not finish, and the end of it. What he leaves unfinished
// comes to his heir some months later (REST below; engine/heresMane.ts). Which is told is engine/mortesState.ts.
import type { Beat, Pick } from '../engine/scenae';

export interface Last {
  /** the dying man: "you" */
  name: string; age: number; year: number;
  heir: string; heirRel: string; /** the heir's name as the book has it */ writer: string; /** the heir is a child */ child: boolean;
  wife: string; friend: string; foe: string; slave: string; steward: string;
  /** one sentence of the day-book: his name, how, his age */ line: string;
  /** the way the line is brought in */ book: number;
}
/** What has to be true of his life before he can die so. */
export type Need = 'home' | 'senator' | 'baths' | 'land' | 'games' | 'desk' | 'court' | 'trade' | 'horse' | 'friend' | 'road' | 'chair' | 'tent' | 'exile' | 'work';
export interface Death {
  id: string;
  cause: string;
  need: Need;
  /** not before this age */ from?: number;
  /** the words say where it was: not "in his house in Rome" as well */ out?: 1;
  /** the picture (ui/places.ts) */ pl: string;
  open: (t: Last) => Beat;
  end: (t: Last) => Beat;
}
const o = (say: string, then: string, g: Pick['g'], also?: string): Pick => ({ say, then, g, ...(also ? { also } : {}) });
/** The one line that the house will have of this day. */
const BOOK: ((t: Last) => string)[] = [
  (t) => `${t.writer} will write one line tonight in the book of the house. "${t.line}" It is a good plain line. You would have made him take out the comma.`,
  (t) => `There is a line for today in the book of the house, and it is in ${t.writer}'s hand, and it was written after dark. "${t.line}" You are the only one concerned who never read it.`,
  (t) => `"${t.line}" That is what the book of the house will say. ${t.writer} has to write it twice, since the first time he puts down yesterday.`,
  (t) => `You do not know that this is the last of your days. How should you? Nobody writes it down until the evening, and then it is ${t.writer} who does it. "${t.line}"`,
  (t) => `What ${t.writer} puts in the book of the house tonight will take up one line. "${t.line}" It leaves out the weather, and what you had on your mind.`,
];
export const BOOKS = BOOK.length;
export const bookLine = (t: Last): string => BOOK[t.book % BOOK.length](t);
const him = (t: Last): string => (t.child ? 'the boy' : t.heir);

export const DEATHS: Death[] = [
  {
    id: 'table', cause: 'suddenly, of a stroke at his own table', need: 'home', from: 45, pl: 'dinner',
    open: (t) => ({
      text: `It is an ordinary dinner. There are leeks. ${t.wife ? `${t.wife} is telling you about a cousin` : `${t.steward} is telling you about the price of leeks`}, and you have been saying yes in the right places. Your left hand has gone to sleep. You have been sitting on it, very likely.`,
      opts: [
        o('Say that the leeks are good.', 'They have been better. But it is said, and it gets as far as the kitchen, and somebody in there drops a lid', { popularity: 1 }),
        o('Send for the accounts, and eat while you read them.', 'You are forty denarii out, somewhere in the oil. You put a finger on the place so as not to lose it, and it is the wrong hand, and it does not stay there', { money: 40 }),
        o(`Ask ${him(t)} what he did today.`, `You get an answer. You get the whole of the day, with the donkey in it. You had not asked for a long time, and it seems that it had been saved up`, { stress: -4 }),
      ],
    }),
    end: (t) => ({
      text: `They have brought the apples. You pick one out, and look for the knife, and it is in your hand. You were going to say something. It was quite short. Everybody at the table has turned to look at you, very kindly, as if you had already begun.\n\nThe lamp seems to be on the wrong side.`,
      opts: [
        o(`Hold out the apple to ${him(t)}.`, 'It is taken. It is a red one, with a leaf on. There is a noise of couches being pushed back, a long way off, and you would like to tell them not to trouble', { stress: -3 }),
        o('Say it, whatever it was.', '"The door," you say. They all look at the door. They will go on looking at it, in that house, for years', { stress: 2, dignitas: 1 }),
        o('Put the knife down where nobody will be cut.', 'You are pleased that you thought of it. You lay it straight, beside the plate', { dignitas: 2 }),
      ],
    }),
  },
  {
    id: 'seat', cause: 'suddenly, in his seat in the Senate', need: 'senator', from: 45, out: 1, pl: 'curia',
    open: (t) => ({
      text: `The debate is about aqueducts, and it has been about aqueducts since the first hour. A man on the other side has a drawing. You are in your own place, with the crack in the marble that you have been putting your heel into for years, and your neighbour has begun to breathe like someone asleep.${t.foe ? ` ${t.foe} is across the floor, and yawns at you, and for one moment you quite like him.` : ''}`,
      opts: [
        o('Get up, and speak for the aqueduct.', 'You are short, and it makes them wake up. "Water runs down," you say. "We can agree on that, and go home." There is a laugh, a real one, and it goes all the way round', { influence: 2, popularity: 1 }),
        o('Get up, and speak against it.', 'You ask who owns the land that it is going to run through. There is a silence. Two men look at their shoes, and somebody will have to take that drawing away and do it again', { dignitas: 3 }),
        o('Let them talk.', 'You put your heel into the crack. The light comes in at the high window, and it is moving along the third bench, as it does. When it gets to the pillar it will be dinner time', { stress: -3 }),
      ],
    }),
    end: (t) => ({
      text: `They are going to divide. All about you there is the noise of old men getting up. You know which side you are for, and it is only six steps. You have your hand on the back of the bench in front.\n\nIt is a surprise how far off the floor is. Your neighbour has woken, and is saying your name as a question.`,
      opts: [
        o('Stay where you are, and let them count you.', `They count you. The clerk does it with his stick, and comes to you, and stops, and counts you in all the same. It is carried by one. "He is on our side," says somebody. "He is sitting on our side"`, { dignitas: 3 }),
        o('Tell your neighbour to go on without you.', 'He goes two steps. Then he looks round, and he shouts, in that place, where nobody has shouted for a hundred years', { stress: 1, influence: 2 }),
        o(`Ask him to tell ${him(t)} about the light on the pillar.`, 'He does tell it. He is an honest man, and does not know what it means, and he says so, and gives it word for word', { stress: -5 }),
      ],
    }),
  },
  {
    id: 'baths', cause: 'suddenly, in the hot room of the baths', need: 'baths', out: 1, pl: 'baths',
    open: () => ({
      text: `The hot room is full. You can see about a yard. Somewhere in the steam a man is singing, and a second man is telling him not to, and a third is having his back pulled about and saying "ah" at every pull. You have been cold since the morning, right in the middle, and you thought that this would do it.`,
      opts: [
        o('Sing with him.', 'He does not know who you are. He takes the low part, to make room. The man who had been telling him not to gives it up, and it turns out that he knows the third verse', { popularity: 2, stress: -3 }),
        o('Talk to the man beside you.', 'One cannot see his face. He tells you about his son, whom he has not spoken to since the vintage. One can say anything in here. You tell him to go round tonight, and not to take a present', { stress: -2, clients: 1 }),
        o('Move nearer to the furnace wall.', 'It is almost too hot to lean on. You lean on it. That is better, that is a good deal better, and it is getting in at last', { stress: -1 }),
      ],
    }),
    end: (t) => ({
      text: `The boy has come with the jug, to ask whether you want the cold water now. It is time for the cold water. He is about ten years old, and holds the jug with both hands. He is one of those who watch your face.\n\n"Master," says the boy, "you have gone a funny colour."`,
      opts: [
        o('Tell him that it is only the steam.', '"Is it?" says the boy. He sits down by you, all the same, on the wet floor, with the jug between his knees; so there was somebody there', { stress: -2 }),
        o('Tell him to run and fetch somebody.', 'He runs. He falls, and gets up, and one hears him running, small bare feet, all the way through the cold room and out. He was very quick. Nobody ever blamed the boy', { popularity: 1, stress: 1 }),
        o('Give him the coin that you have in your cheek.', `It is how everybody carries a bath-coin. "That is too much," he says. He has it still when ${t.heir} finds him out, and he is not made to give it back`, { money: -1, clients: 1 }),
      ],
    }),
  },
  {
    id: 'stairs', cause: 'suddenly, in a fall on his own stairs', need: 'home', pl: 'street',
    open: (t) => ({
      text: `You have gone up and down these stairs ten times a day since you came to live here. The ninth one is loose. ${t.steward} has told you so on every Kalends, and on every Kalends you have said that it should be seen to. Tonight there is a noise in the street, and you have got up without the lamp to see what it is.`,
      opts: [
        o('Open the shutter, and shout at them.', 'There are four of them, with a barrow and a goat. They are carrying somebody\'s furniture away from somebody\'s landlord. "Sorry, sir!" one calls up. The goat is not sorry. You find that you are smiling, in the dark, with cold feet', { popularity: 1, stress: -2 }),
        o('Listen, and do not open.', 'They go past. One of them is telling another that it is no good crying. You wonder about it. It would have been quite easy to ask', { stress: 2 }),
        o('Send somebody down to help them with it.', `${t.steward} goes, in his shirt. The man with the goat comes to the door the next morning to say thank you. He hears it from the porter, and sits down on the step`, { popularity: 2, clients: 1 }),
      ],
    }),
    end: (t) => ({
      text: `It is quiet again. You ought to go back to bed. But you are awake now, and there was some cold chicken. You know the way; there are eleven steps, and a turn. You put your hand out for the wall, and it is there, as it always is.\n\nSix. Seven. Eight.`,
      opts: [
        o('Remember about the ninth.', 'You do remember. You remember it with great clearness, and are quite pleased with yourself, and step over it. It is the tenth, then, that is wet', { stress: -2 }),
        o('Think about the chicken.', `You had been thinking of a leg. There was a whole one. ${t.heir} finds it there, under its cloth, at noon, and cannot make out why that should be what does it`, { stress: 1, dignitas: 1 }),
        o('Go quietly, so as not to wake the house.', 'You take off your slippers for it. They are found at the top, side by side, with the toes to the wall', { stress: -3 }),
      ],
    }),
  },
  {
    id: 'vines', cause: 'suddenly, among the vines on his own land', need: 'land', from: 40, out: 1, pl: 'farm',
    open: (t) => ({
      text: `You have come out to the farm to look at the vines, and the bailiff walks half a step behind you and tells you why everything is as it is. It has rained too much. Before that it did not rain. You have your old hat on. ${t.wife ? `${t.wife} says that you look like a scarecrow in it, and that is quite true.` : 'It is a hat that nobody would steal.'}`,
      opts: [
        o('Take the hook from him, and do a row yourself.', 'It takes you the length of the row to get back the trick of it. Then you have it. Down, and turn, and pull. Behind you the men have stopped to look, and you hear one of them say, "That was not bad"', { popularity: 1, stress: -4 }),
        o('Tell him that you would like to see the books.', 'He is honest, as it happens; there are eleven jars more than he had said, not fewer. He had been keeping it for a surprise, and is a little hurt', { money: 110 }),
        o('Ask him about his family.', 'He has worked for you for years, and you find out that there are five of them, and that one is blind, and sings. He tells it to the vines. It is much easier when both people are looking at something', { clients: 1, stress: -1 }),
      ],
    }),
    end: () => ({
      text: `You have sent him off to see about the water, and you have the hill to yourself. You sit down with your back against a post. The sun is on your knees. There is an ant going up the post with something five times as big as itself, and it falls off, and starts again from the bottom.\n\nThere is really no hurry about anything.`,
      opts: [
        o('Watch the ant.', 'It gets to the top. It gets there, in the end, just as the sun comes round the edge of the leaf and into your eyes, and you shut them for a moment', { stress: -6 }),
        o('Take some earth in your hand, and see how wet it is.', 'It is just right. It makes a ball, and it breaks when you push it. They have to open your fingers. The bailiff would not let them wash that hand', { dignitas: 1, stress: -2 }),
        o('Think of what is still to be done today.', 'There is the gate, and the letter, and the man about the mule. You go through them once more. You have got as far as the mule', { influence: 1, stress: 1 }),
      ],
    }),
  },
  {
    id: 'circus', cause: 'suddenly, on his bench at the Circus', need: 'games', out: 1, pl: 'circus',
    open: (t) => ({
      text: `It is the fourth race. You have a sausage in one hand, and you have backed a grey. You would not have said that you cared about horses. The woman in front keeps getting up, and she has a tall hat of hair on, and when she gets up you say, "Madam!" and she says that she has paid like everybody else.${t.friend ? ` ${t.friend} has backed the other one, and is already unbearable.` : ''}`,
      opts: [
        o('Put another twenty on the grey.', 'The man with the tablets writes it down. He has a very bad memory for faces, and has been fined for it. He will bring it to the house, though, nine days after, four hundred denarii, and stand there turning his cap round', { money: 400 }),
        o('Give the woman half of the sausage.', 'She looks at it, and at you, and takes it, and sits down. From then on she tells you what is happening. She knows every horse by its mother', { popularity: 1, stress: -3 }),
        o('Shout.', 'You had forgotten that you could. It comes from right down at the bottom, and it has no words in it. A whole row turns round, and somebody claps you on the back', { stress: -6 }),
      ],
    }),
    end: () => ({
      text: `They are in the last lap, and it is the grey, it is the grey on the inside, and everybody is on his feet. You get up too. It has gone wonderfully quiet. You can see all their mouths open, thousands of them, and the dust hanging, and the wheels going round without any noise at all.\n\nThe grey has only one more turn to make.`,
      opts: [
        o('Watch it go round.', 'It goes round like something poured out of a jug. The woman in front throws both arms round your neck. She is the first who notices', { stress: -5 }),
        o('Sit down for a moment.', 'So you never see it. It was the grey, by a length. They tell you, one after another, bending down to your ear, since it seemed to all of them that you ought to know', { stress: -1, popularity: 1 }),
        o('Take hold of the arm next to yours.', 'It is a stranger\'s, a big one, a butcher\'s. He holds on as if he had been asked to. He came to the funeral, and stood at the back, and when they asked him who he was he said, "Nobody. I was next to him"', { popularity: 2 }),
      ],
    }),
  },
  {
    id: 'letters', cause: 'suddenly, over a letter that he was writing', need: 'desk', from: 40, pl: 'study',
    open: (t) => ({
      text: `You are at the desk. It is the hour that you like, when the callers have gone and the lamp has just been brought, and there are nine letters. You do the stupid ones first. A man wants a place for his nephew. A man wants to know why his nephew has not got a place. ${t.steward} takes them from you one by one and blows on the ink.`,
      opts: [
        o('Give the nephew a place.', 'It costs you a line and a half. He is nineteen, and squints, and thirty years from now he will still be telling people that it was the last thing you did', { clients: 2, influence: -1 }),
        o('Tell the uncle the truth about the nephew.', 'It is a kind letter, and it is quite clear. The uncle is furious for a year. Then he reads it again', { dignitas: 2, clients: -1 }),
        o(`Let ${t.steward} go to bed.`, '"I shall wait," he says. You tell him again. So he goes; and he has never forgiven himself, and nobody has been able to talk him out of it', { stress: 1, popularity: 1 }),
      ],
    }),
    end: (t) => ({
      text: `There is one left, and it is to somebody whom you like. You sharpen the pen for it. You write the name. You write that it has been a mild winter, and that you have been meaning to say for some time that\n\nand you stop, to get it right. It is a thing that ought to be put properly. Your eyes are tired. The lamp has a ring round it.`,
      opts: [
        o('Write the next word, any word.', `The word is "you". It goes down to the edge of the sheet, and off it. ${t.heir} sends the letter as it is, and it is kept in that family with the silver`, { influence: 2, stress: 1 }),
        o('Lay your head down on your arm until it comes to you.', 'The wood is warm from the lamp. It was coming. You had it nearly, and it was quite simple', { stress: -5 }),
        o('Blow out the lamp, to rest your eyes.', 'It is a good habit, and it saves oil. They find you with the window open, and the pen put away in its case', { dignitas: 1, stress: -2 }),
      ],
    }),
  },
  {
    id: 'tile', cause: 'suddenly, under a tile that fell from a roof', need: 'home', out: 1, pl: 'street',
    open: (t) => ({
      text: `You are on foot, because it is not far. The street is as it always is: a cart that cannot turn, two women with one bucket, a dog on a doorstep who knows you. You have a loaf under your arm. There was nobody to send for it, and you wanted the walk. High up, five floors up, a man is mending a roof, and whistling, and he whistles very well.`,
      opts: [
        o('Help the carter to turn his cart.', 'You put your shoulder to it, with the loaf in your teeth. "Now!" he says; and round it comes. He tells you that you should have been a carter. You think about that for as far as the corner', { popularity: 2, stress: -2 }),
        o('Give the end of the loaf to the dog.', 'He takes it as if it had been owing to him. He walks behind you after that, to see whether there will be any more', { stress: -3 }),
        o('Go over the thing that you have to say this afternoon.', `It is to ${t.foe || 'the banker'}, and you have three points. You say them under your breath, and you count them off on the loaf. They are good. The third one is really very good`, { influence: 1 }),
      ],
    }),
    end: () => ({
      text: `The whistling has stopped. You notice that, as one does. You had been walking in time to it. He has come to the end of the tune, or he has dropped something, and you look up, with your hand over your eyes, because of the sun.\n\nIt is a very blue sky.`,
      opts: [
        o('Wonder how the tune went on.', 'You had it. It went up, and then', { stress: -2 }),
        o('Step aside, and let the women with the bucket go first.', 'So they went first. One of them had been going to be married in the spring, and she was married in the spring. She put out a hand to thank you, and she has never been able to say what she took hold of', { popularity: 3, dignitas: 1 }),
        o('Wave to him.', 'He was seventeen, and it was his second day. He had seen you wave. He told it to the judge, who asked him to say it again, and then sent him home', { stress: 1, popularity: 1 }),
      ],
    }),
  },
  {
    id: 'court', cause: 'suddenly, on his feet in court', need: 'court', from: 40, out: 1, pl: 'court',
    open: () => ({
      text: `It is a small case, about a wall. You would not have taken it, but he had walked in from Tibur, and you liked his hands. The other side has a clever young man. He has been clever for an hour, and the jury has begun to look at the clever young man as one looks at a dish that keeps coming round. You get up. You know this feeling. It begins in the knees.`,
      opts: [
        o('Do it in your old way, slowly.', 'You begin so low that they have to lean forward. You have done it for years, and it still works. You see their faces come up, one after another, like fish', { dignitas: 3, stress: -2 }),
        o('Throw away what you had written, and just talk.', 'You tell them about the wall. Whose father built it, and who carried the stones, and that there was a bird\'s nest in it. Your man from Tibur has begun to cry, and is wiping his face with his hat', { popularity: 2, stress: -3 }),
        o('Take the clever young man to pieces.', 'It takes you as long as it takes to peel an egg. He goes red, and then he goes white, and then, which you had not expected, he writes it down', { influence: 2 }),
      ],
    }),
    end: (t) => ({
      text: `There is only the end to do now. You always learn the end by heart. You have turned to the jury, and lifted your hand, the way that ${him(t)} does it when he thinks that you are not looking, and you have said: "And so I ask you."\n\nYou ask them. You are waiting for the rest of it. They are waiting for it too. It is the best silence that you have ever had in a court.`,
      opts: [
        o('Keep the hand up.', 'You keep it up for longer than anybody would have thought possible. They find for your man without leaving their seats. There is one who says that that was not the law. "No," say the others', { dignitas: 3 }),
        o('Look for the man from Tibur.', 'There he is. He has got up. He is coming to you across the open floor, where one may not walk, with both of those hands held out, and he gets to you in time', { clients: 1, stress: -3 }),
        o('Say it plainly: that you have forgotten.', '"I have forgotten," you say. Somebody laughs, because you were always good. The clever young man is the first who runs', { popularity: 1, stress: -1 }),
      ],
    }),
  },
  {
    id: 'quay', cause: 'suddenly, on the quay at Ostia', need: 'trade', out: 1, pl: 'docks',
    open: () => ({
      text: `She is eleven days late, and there she is. You have been told that it is she by a boy, and by a man with one ear who wants a coin for it, and now you can see for yourself. There is a patch in the sail that was not there before. You walked up and down here all yesterday, and told people that you were not worried.`,
      opts: [
        o('Give the man with one ear his coin.', 'He gives you a blessing in some language for it, a long one. It makes two hundred and six ships that he has seen before anybody else, he says, and not one of them has ever been his', { money: -2, popularity: 1, stress: -2 }),
        o('Count the men on deck.', 'You do it twice. Fourteen went out, and there are fourteen. You had not known that that was what you were counting for. You had thought that it was the jars', { stress: -6 }),
        o('Reckon up what she has in her.', 'If it is dry, you are a richer man than you were yesterday by a good deal. It is dry. You do the sum again on a bollard, with a bit of chalk, and nobody has ever washed it off', { money: 250 }),
      ],
    }),
    end: () => ({
      text: `They have thrown the rope. It comes over in a great slow loop against the light. The captain has his hands round his mouth and is shouting something to you, and the wind has it. There is the smell: tar, and onions, and something from very far away. You have come right to the edge. It is not a thing that you can explain to people who do not have ships.`,
      opts: [
        o('Catch the rope.', 'You have not done it since you were a boy. It is wet, and it is heavier than you thought, and you have it, you have got it, you put it over the post with your own hands', { dignitas: 1, stress: -4 }),
        o('Shout back.', '"What?" you shout. It was: "All well." He tells your people so that evening, holding his cap, and has to stop, and tells them again', { stress: -3 }),
        o('Sit down on a bale, and wait for her to come alongside.', 'She comes in as softly as a cow into a shed. There is a bump. You were always going to say something, when she bumped, and you always forgot what', { stress: -5 }),
      ],
    }),
  },
  {
    id: 'horse', cause: 'suddenly, in a fall from his horse on the Appian Way', need: 'horse', out: 1, pl: 'road',
    open: (t) => ({
      text: `It is the bay mare. She has not been out for four days, and she tells you so with her ears. There is nobody on the road yet except a man with lettuces. You could have sent a letter to say all that you are going to say; but it was that sort of morning, and ${t.steward} was coming up the passage with a list.`,
      opts: [
        o('Let her go.', 'She goes. The tombs run past on both sides like a fence. You have your mouth open, and a tear is being blown back into your ear, and you are, for about a mile, eleven years old', { stress: -8 }),
        o('Keep her to a walk, and think.', 'You think it through, from the beginning: what you will give, and what you will not, and in what order. You have it all quite straight by the third milestone. It is a pity about that; it was a good plan', { influence: 1, stress: -1 }),
        o('Stop, and buy a lettuce.', 'He will not take money from a man on a horse like that. So you talk about lettuces, and he tells you about a well, and you say that you will see to it. He has told a great many people since that you said so', { popularity: 2, clients: 1 }),
      ],
    }),
    end: () => ({
      text: `There is nothing in it. It is a cloth, a bit of white cloth that somebody has hung on a tomb to dry, and the wind gets under it. You see the mare's ear go. You have ridden all your life, and know just what she is going to do, and you have time to think that it is quite unnecessary.`,
      opts: [
        o('Talk to her.', '"Now then," you say. "Now then, you silly girl." It is a very ordinary voice. She came home by herself, at noon, walking, with the rein looped up, and would let no one near her until dark', { stress: -3 }),
        o('Let go of the reins, so as not to pull her mouth.', 'It is what your own father taught you, with a stick. She was not hurt at all. There is not a mark on her', { dignitas: 2 }),
        o('Look at the cloth.', 'It was a child\'s shirt. The woman had been washing at the spring. She stood there holding it when they came, and tried to explain, and they had to take her home as well', { popularity: 1, stress: 1 }),
      ],
    }),
  },
  {
    id: 'bone', cause: 'suddenly, of a fishbone at a friend\'s dinner', need: 'friend', out: 1, pl: 'dinner',
    open: (t) => ({
      text: `${t.friend || 'Your friend'} has a new cook, and you have all been told about him since the olives. There is a turbot. It is carried in by two men, with a wreath on, to a flute. "I shall not say what it cost," says your host, and says it. He is as happy as a child, and has sauce on his chin, and you have known him for longer than you have known almost anybody.`,
      opts: [
        o('Tell him that it is the best that you have ever eaten.', 'It is a little dry. "Truly?" he says. He is so pleased that he sends for the cook, and the cook bows to you, and you bow to the fish', { influence: 2, stress: -1 }),
        o('Tell him about the sauce.', '"Where?" You show him, on your own chin, and he wipes the wrong side. By the time that he has it off, the two of you can neither of you speak', { stress: -5 }),
        o('Tell the story of the two of you and the borrowed boat.', 'You have told it at every dinner for years. He puts in the part about the oar, just where he always does. The young ones look at each other; and they find, next month, that they have it by heart', { popularity: 1, stress: -3 }),
      ],
    }),
    end: () => ({
      text: `You were laughing. That was all that it was. Somebody had said something about the flute, and you had your mouth full, and you laughed. You hold up a hand, to say that it is nothing. They wait for you to go on. You are the one who is telling it.\n\nIt is not at all easy to be polite about.`,
      opts: [
        o('Get up, and go out, so as not to spoil the dinner.', 'You very nearly manage it. You were always well brought up. There was a boy in the passage with a dish, and he put the dish down', { dignitas: 2, stress: 1 }),
        o('Take hold of your host\'s hand.', 'He has it still, in a way. He never gave another dinner with fish. He can be told the boat story by anybody, and he puts in the part about the oar', { influence: 2, stress: -1 }),
        o('Point at the fish.', 'It is the best joke that you ever made, and it takes them about as long as it takes you to see that it is not one', { popularity: 1 }),
      ],
    }),
  },
  {
    id: 'road', cause: 'suddenly, of a fever caught on the road', need: 'road', out: 1, pl: 'tavern',
    open: () => ({
      text: `The inn has one good room, and you have it. There are fleas in it. You had a headache at the last change of horses, and now you have a cold back and a hot face, and the innkeeper's wife has looked at you, and gone away, and come back with a blanket that she does not want you to know is off her own bed.`,
      opts: [
        o('Thank her, and ask her to sit down for a little.', 'She will not sit. She stands by the door with her hands in her apron, and tells you about the bridge that was carried off, and who was on it. It is good to have a voice in the room', { stress: -2, popularity: 1 }),
        o('Write to the house that you will be two days late.', 'You make it light. "I have eaten something," you write. It gets there on the same day as the other letter, a little after', { stress: 2, influence: 1 }),
        o('Pay for the room, tonight, while you think of it.', 'You count it out, and something over for the blanket. "In the morning will do, sir," says the innkeeper. You say that you would rather', { money: -10, dignitas: 2 }),
      ],
    }),
    end: (t) => ({
      text: `It is the middle of the night, or it is noon. There is a mule in the yard which will not stop talking. You have explained to it several times that you are not going any farther. Somebody has put a wet cloth on you, and it is very good of them; it is your mother; no, it is the woman with the apron.\n\n"Is there anybody I should tell?" she is saying.`,
      opts: [
        o(`Say: "${t.heir}."`, `She has never heard it before. She goes about saying it, over the pots, so as to have it right for whoever comes; and when he comes she says it to him, at the door, before he has said a word`, { stress: -4 }),
        o('Say that it can wait until morning.', '"Of course it can," she says. She stays until morning. She had the bread to do, and let it go', { stress: -1, dignitas: 1 }),
        o('Ask her to let the mule out.', 'You hear it go, down the road, with its feet very neat and quick, on the way that you came', { stress: -3 }),
      ],
    }),
  },
  {
    id: 'chair', cause: 'suddenly, in his chair of judgement', need: 'chair', pl: 'court',
    open: () => ({
      text: `It is the eleventh case of the day, in a hot town, through an interpreter. Two brothers have one well. Each of them has brought his whole village, and the villages are standing in the sun and hating one another. The interpreter is tired. You ask a question of nine words, and it goes in, and there is a great deal of shouting, and what comes out is: "He says no."`,
      opts: [
        o('Have water brought for both of the villages, before anything else.', 'There is a kind of sigh. An old woman from the one side finds herself handing the cup to an old woman from the other. It does more than you did all morning', { popularity: 2, stress: -1 }),
        o('Ask the interpreter to tell you what they are really saying.', 'He looks at you. Nobody has asked him that. "They are saying that their father loved the other one better," he says. "It is not about the well"', { influence: 1, stress: 1 }),
        o('Read what the last man decided about it.', 'And the man before him, and the man before that. It goes back sixty years. They have all given it to the elder brother, whoever he was at the time. You turn it over and begin a clean sheet', { dignitas: 2 }),
      ],
    }),
    end: () => ({
      text: `You have it. It is so simple that you nearly laugh: the one shall have the well, and the other shall have the rope. You lift your hand for silence, and there is silence, right to the back, where the donkeys are. All those faces. The interpreter has turned to you with his mouth a little open, ready.\n\nThe shade has moved off your chair. Nobody has thought to move the chair.`,
      opts: [
        o('Say it.', '"The well, and the rope," you say. The interpreter does it in one breath. They think that you have stopped to let them take it in. They still draw their water there together, one of each, and there is a word for it, in that language, and it is your name', { dignitas: 4 }),
        o('Say it to the interpreter, quietly, first.', 'So he was the only one who ever knew. He gave it out as yours, in a loud voice, before he let them come near you. He was a slave of the province, and he might have kept it', { influence: 2, dignitas: 1 }),
        o('Tell them to go home, and come back when it is cooler.', 'They go. They hear about it on the way. The two brothers stop, on the road, not very far from each other, and send back a sheep', { popularity: 2, stress: -2 }),
      ],
    }),
  },
  {
    id: 'tent', cause: 'suddenly, in his tent, before the trumpet', need: 'tent', pl: 'tent',
    open: () => ({
      text: `Nothing is going to happen tomorrow. The scouts have said so. It has rained, and everybody's boots are drying, and they stink. Someone two rows off has got a tune wrong eleven times on a pipe. You have done the round of the pickets, and the third man had the password, but had to think. You ought to sleep.`,
      opts: [
        o('Go back to the man who had to think.', 'He goes stiff when he sees you. You ask him where he is from. It is a village that you once rode through, and you remember a big walnut, and it is his uncle\'s. He has the password so well for the rest of that night that he says it to a sheep', { popularity: 2, stress: -2 }),
        o('Shout to the piper that it goes up at the end.', 'There is an awful silence. Then it comes, quite softly, and it goes up at the end. A sort of cheer runs along the lines', { popularity: 1, stress: -4 }),
        o('Oil your sword. It has been a wet week.', 'You do it as you were taught, away from you, with the wool. It is the kind of thing that they saw, and they told the recruits about it for as long as there were any of them left', { dignitas: 2 }),
      ],
    }),
    end: () => ({
      text: `You are lying down. You have got your feet warm at last, and there is just enough of the lamp left to see the ridge-pole by, and the drops coming along it, one behind the other, like men on a road. You have slept in this bed on three rivers. There is an hour to the trumpet. You know it by the smell; the bakers have opened the ovens.`,
      opts: [
        o('Listen for the trumpet.', 'It goes, at its time, as it does, right through the whole camp. Everyone gets up', { stress: -3, dignitas: 1 }),
        o('Think of home, from the door inwards.', 'The step. The dog. The place where the plaster is off. You go in, and it is all there, and you get as far as the lamp on the shelf', { stress: -6 }),
        o('Count the drops.', 'It is an old trick for sleeping. The officer of the watch, who came in with the bread, stood there with it for some time, he said, because you looked as if you were just coming to the end of a sum', { stress: -4 }),
      ],
    }),
  },
  {
    id: 'exile', cause: 'suddenly, on the sea wall, looking towards Italy', need: 'exile', pl: 'harbour',
    open: () => ({
      text: `There is a place on the sea wall where the stone is warm in the evening, and you have been coming to it for so long that it is called yours. The children call you something, too; you have never found out what it means. The boat has been in. There was nothing for you. There is an old man who sells sponges, and he moves up.`,
      opts: [
        o('Ask him at last what it is that the children call you.', '"The gentleman with one shoe," he says. It was true, for one afternoon, in your first winter. You laugh until your side hurts. All that time you had thought that it was something about Rome', { stress: -6 }),
        o('Tell him about the Forum.', 'You do it with sponges. This is the Senate house; this is the temple with the steps. He moves one of them a little to the left, with a finger. He has heard it often enough to know', { stress: -3 }),
        o('Say nothing, and look at the water with him.', 'He is the best friend that you have here, and you do not know his name. When he leaves he puts a sponge down on the wall beside you. It is one of the good ones', { stress: -4, dignitas: 1 }),
      ],
    }),
    end: () => ({
      text: `It is one of those evenings when one can see farther than one can. There is a line there. It is cloud, and you know quite well that it is cloud; it is always there at this hour, and it goes pink. But if it were not cloud, then there would be a road coming down to the beach, and a boy on it with goats, and it would be Italy.`,
      opts: [
        o('Let it be Italy.', 'You go up from the beach. It is steeper than you remember. The boy with the goats says good evening to you, in Latin, as one does to anybody', { stress: -8 }),
        o('Stand up, to see it better.', 'You stand on the wall itself, with your hand up. A woman who was taking in her washing saw you there, quite black against the light, and thought how straight he stands, the gentleman with one shoe', { dignitas: 3 }),
        o('Turn your back on it.', 'You turn round. There is the town, with its smoke, and the children on the steps, and somebody\'s supper. You had not looked at it for some time from that side', { stress: -3, popularity: 1 }),
      ],
    }),
  },
  {
    id: 'sleep', cause: 'suddenly, in his sleep', need: 'home', from: 50, pl: 'sickroom',
    open: (t) => ({
      text: `It has been a day like the others. You were rude to a man about a drain. You ate too much cheese. ${t.wife ? `${t.wife} has said that you ate too much cheese.` : `${t.steward} has said, not looking at you, that there had been a good deal more of that cheese.`} You go round the house last thing, as you do, and try the door, and look at the water in the pot, and put your hand on the wall where the oven is.`,
      opts: [
        o(`Look in on ${him(t)}.`, t.child ? 'He is asleep on his face, with one foot out, and somebody\'s wooden sword in the bed. You put the foot in. It comes out again. You put it in' : `There is still a light there. You stand outside, and think of something to say, and "Do not sit up," you say, through the door. "No," he says. "Good night." It is not much. It gets to be a good deal`, { stress: -4 }),
        o('Send a note to the man about the drain.', '"You were right," you write. "It was my side." It is the only note of yours that he ever had, and he puts it up on the wall, in a frame, over the drain', { popularity: 1, influence: 1 }),
        o('Have some more of the cheese.', 'You have it standing up, in the dark, with your fingers. It is a very good cheese. You have never been sorry for anything that you ate standing up', { stress: -5 }),
      ],
    }),
    end: (t) => ({
      text: `The bed is cold for a moment, and then it is not. There is a board that ticks. There is a cart, a long way off, coming in with the vegetables. You turn on to your side, the left, which you were always told not to. ${t.wife ? `${t.wife} says something, asleep, quite crossly, and it is not to you.` : 'You are thinking of something, and it is turning into something else.'}`,
      opts: [
        o('Go over the day, as the philosophers say that one should.', 'You get as far as the drain', { stress: -3, dignitas: 1 }),
        o('Listen to the cart.', 'It comes down the hill, and past the fountain, and along the wall. It takes its time. It has got to just under the window', { stress: -5 }),
        o(t.wife ? 'Say good night, though she is asleep.' : 'Say good night to the house.', t.wife ? 'You always do it. She always hears it, she says; she has never told you' : 'You always do it. One feels a fool, and it would be worse not to', { stress: -4, dignitas: 1 }),
      ],
    }),
  },
  {
    id: 'work', cause: 'suddenly, at his work, with the tool in his hand', need: 'work', pl: 'street',
    open: () => ({
      text: `There is always one more to finish. You have been at it since before it was light, and your back has told you so. The shop is open to the street, and people go by and say what they always say, and you say it back without looking up. The boy has swept the same corner three times. He wants to ask you something.`,
      opts: [
        o('Ask him what it is.', 'He wants to know when he can do a whole one by himself. You look at him. You move along the bench. "That one," you say, and you give him the one that is paid for', { clients: 1, stress: -3 }),
        o('Let him wait until you have done this one.', 'He goes and sweeps. He does ask you, but he asks you at the wrong moment, and it is only his back that you see', { stress: 2, money: 20 }),
        o('Send him out for bread and an onion, for two.', 'You eat on the step, side by side, with your feet in the sun. A man stops and asks how much for the big one, and you say that you are at dinner. You have always wanted to say it', { stress: -5, money: -2 }),
      ],
    }),
    end: () => ({
      text: `It is a good one. One knows, sometimes, quite early on. The last bit has gone in as if it had been waiting there, and you turn it to the light, and there is nothing that you would do again. You had better put it down. You have the tool in the one hand and the thing in the other, and all at once there is nobody holding either of them.`,
      opts: [
        o('See that it does not break.', 'It does not break. The boy caught it. He was across the shop, and to this day he cannot tell you how; but it is on the shelf, and it is not for sale', { dignitas: 2, stress: -1 }),
        o('Look at the boy.', 'He is standing there with the broom. "Is it finished?" says the boy. You would like to say yes', { stress: -3 }),
        o('Lean on the bench. The bench is all right.', 'You made the bench, too. It is the first thing that you ever made here. It holds', { stress: -4 }),
      ],
    }),
  },
];
export const DEATH_OF = new Map(DEATHS.map((d) => [d.cause, d]));

/** Deaths that others bring: told from the evening before. Several of each, for a house of soldiers. */
export type Manner = 'battle' | 'murder' | 'taken';
export interface Fall { pl: string; open: (t: Last) => Beat; end: (t: Last) => Beat }
export const FALLS: Record<Manner, Fall[]> = {
  battle: [
    {
      pl: 'camp', open: () => ({
        text: `This is the evening before. The fires have been lit too early, and nobody has said anything about it. There is a man going along the line with a sack, taking letters, and he is making jokes, always the same one. Somebody has cooked beans. You have been hungry all day, and you look at them.`,
        opts: [
          o('Eat them.', 'They are good beans. You eat with your back against a wheel, and the man next to you gives you his bread, since he cannot. "You will want it tomorrow," you say. He laughs at that much more than it deserves', { stress: -2 }),
          o('Go along the fires, and say a word at each.', 'It is never anything much. How is the foot. Is that what you call a helmet. They go on talking about it when you have gone by; you can hear it start up again behind you, all along the row', { popularity: 2, dignitas: 1 }),
          o('Look at the ground again while there is light.', 'You walk out as far as they let you. It is a field. There has been barley on it. You find a place where the edge drops away, and you tell somebody about it, and that was of use, to some of them', { dignitas: 2 }),
        ],
      }),
      end: () => ({
        text: `It is a clear morning, and one can see everybody. That is the odd thing. On other days one cannot see for dust. There is a lark. The man beside you has begun to say something, and it is quite long, and has to do with a cousin; and then the noise comes, from the left, not like a noise, but like a wall being pushed over.\n\n"Tell me afterwards," you say.`,
        opts: [
          o('Stay with him.', 'You stay there. It is all very close, and there is not any room in it. He was going to say that the cousin had a farm, and that they should both go', { stress: -1, dignitas: 2 }),
          o('Go to where it is worst.', 'One can tell by the sound where that is. They saw you go. There were eleven who came back, and every one of them says that he was the nearest', { dignitas: 4 }),
          o('Look for the lark.', 'It is still up there. It must be a great deal of trouble to it, and it has not stopped once', { stress: -4 }),
        ],
      }),
    },
    {
      pl: 'tent', open: () => ({
        text: `Nobody sleeps on such a night, and everybody lies down. It is the quiet that one hears. A mule coughs. A long way off, on the other side, there are their fires, and you had not expected that they would look so much like your own. You have counted them, up to four hundred, and then you lost your place.`,
        opts: [
          o('Get up, and see who else is awake.', 'They all are. There is a boy with the hiccups, and four old men who are trying to cure him, each in his own way. They are being very serious about it. It stops when you come in', { popularity: 1, stress: -4 }),
          o('Shave, by feel, while there is time.', 'You do it by the bucket. Nobody had ever told you why your father did that. You know now: it is a thing that has an end', { dignitas: 2 }),
          o('Say over the names of those who are to be looked after.', 'You go through them from the oldest to the youngest, and the dog. You do it twice. Whoever it is that listens to such things, he has them all in order', { stress: -2 }),
        ],
      }),
      end: (t) => ({
        text: `You had thought that you would be afraid at the beginning; but it was in the middle, for no reason, and now it has gone, and it has left you with very good eyes. You can see the stitching on that man's strap. You can see that he is about as old as ${t.heir}, and does not want to be here.\n\nBehind you somebody is calling out that they are breaking. He does not say which.`,
        opts: [
          o('Go forward one more step.', 'It is only a step. It was the one that counted, they said; they put up a stone there, years after, in more or less the right place', { dignitas: 4 }),
          o('Hold where you are, until the rest have got away.', 'That is what they called it, when they told it. It seemed to you that you were just finishing something. There were a good many of them, and they did get away', { popularity: 3 }),
          o('Tell the boy to run.', 'You say it in Latin. He does not have any. But he looks at you; it is quite a long look, for that place; and then it is somebody else, from the side', { stress: -3, dignitas: 1 }),
        ],
      }),
    },
    {
      pl: 'watchfires', open: () => ({
        text: `They have given out wine tonight, a cup to each man, and no one has remarked that they do not do that as a rule. The old hands are sewing. That is how one tells. The young ones are talking about what they will do with the money. There is one who means to open a shop for hot sausages, and has the corner picked out; and an old hand, with a thread in his teeth, asks him what he would charge.`,
        opts: [
          o('Say that you will be his first customer.', '"Free," says the boy. "For you it is free." There is a shop on that corner. There is a mark on the doorpost, about so high, and he touches it when he comes in, and he will not say what it is', { popularity: 2, stress: -2 }),
          o('Ask the old hand to look at your strap.', 'He looks at it, and shakes his head, and does it. He uses three times the thread that it needs. "That will not go," he says. It did not', { stress: -1, dignitas: 1 }),
          o('Give your wine to somebody else.', 'It goes round four of them, and comes back to you with a finger\'s breadth left in it. "That is yours," they say', { popularity: 1, stress: -3 }),
        ],
      }),
      end: () => ({
        text: `It begins to rain in the middle of it. It is ridiculous. You are up to the ankles, and so are they, and there is a moment when both the lines have stopped, from being tired, with ten feet of wet grass in between; and you look at each other, and everybody is breathing; and a man over there wipes his nose on his arm.\n\nThen somebody blows something.`,
        opts: [
          o('Wipe yours.', 'He sees it. He very nearly smiles. He is the one who told it, long afterwards, in a market, to a Roman who had the language; so it did get home', { stress: -4 }),
          o('Shout the name of the house, as they did in the old days.', 'You feel a fool, and it carries well. There is a shout from the right, and another, further on, that you had thought was gone', { dignitas: 3 }),
          o('Get in front of the boy with the sausages.', 'It is not brave. There is no time for that. He was standing on your left, and then he was standing behind you', { popularity: 3 }),
        ],
      }),
    },
  ],
  murder: [
    {
      pl: 'street', open: (t) => ({
        text: `You have had a warning. It was on a bit of a broken pot, on the step, this morning, and there were four words on it and two of them were spelt wrong. ${t.steward} wants you to stay in. You have had such things before. They came to nothing, and there was one that was from a cook. You are looking for your other sandal.`,
        opts: [
          o('Go out, by the front.', 'You go out as you always go out, and say good morning to the porter. He told everybody about that: how you said good morning', { dignitas: 3 }),
          o('Go by the back, with two men.', 'It is a dark little street with a smell of cabbage. "There," you say to them, when you come out into the sun. "What did I tell you?" You send them home, as it is so near', { stress: 1, influence: 1 }),
          o('Put the piece of pot in the desk, and write the day on it.', `It is still there for ${t.heir}. There are four words, and a day. Quite a number of people have gone pale at the sight of that piece of pot`, { influence: 3 }),
        ],
      }),
      end: () => ({
        text: `There is a man coming towards you with a petition. He is holding it out, rolled up. He looks as they all look: he has not slept, and he has his good tunic on. You have put out your hand for it. It is quite automatic; you must have done it ten thousand times.\n\nHe does not let go of the roll. He says that he is sorry. You think that he means about the hour.`,
        opts: [
          o('Ask him what his trouble is.', 'He was not ready for that. He nearly told you. There were two others behind him, or there would have been a different end to it', { popularity: 2, dignitas: 1 }),
          o('Take hold of him.', 'You have a good grip. He had the mark of it on his arm when they caught him, all four fingers, and he kept pulling down his sleeve', { influence: 2 }),
          o('Cover your face with your toga.', 'There is a right way of doing even this, and you find that you know it. Those who were there could not stop talking about it. They had thought that it was only in books', { dignitas: 4 }),
        ],
      }),
    },
    {
      pl: 'porch', open: (t) => ({
        text: `${t.slave || 'The porter'} has let somebody in, and it is late, and you do not hear any voices. You had been going to bed. There is that sound that a house has when more people are standing in it than live there. You have the lamp in your hand. You know, and you do not know it, and you are thinking that you ought to have worn the other slippers.`,
        opts: [
          o('Put the lamp in the window, where the street can see it.', 'Somebody did see it. An old woman across the way, who does not sleep. She could say to an inch how long it had stood there, and at what time it was carried off, and by whom; and in the end somebody asked her', { influence: 3 }),
          o('Lock the door to the back rooms, and put the key down the well.', 'It makes a very small noise. They were in the back rooms, all of the others, with their hands over each other\'s mouths, and it was a good door', { popularity: 1, stress: -3, dignitas: 2 }),
          o('Call out, and ask who is there.', '"Friends," says somebody. It is the voice of a man who was at your table on the Ides. You are more surprised than anything', { stress: 2, dignitas: 1 }),
        ],
      }),
      end: () => ({
        text: `They had thought that you would be asleep. They have got their cloaks up over their mouths, like boys who are playing at it, and one of them is out of breath from the stairs. Nobody seems to want to be first. "Well?" you say. You had not meant to say it like that. It is what you say to clients.`,
        opts: [
          o('Tell them that they may still go home.', 'One of them did go home. He is the one who told it. He says that he dreams of it: that the rest had come away as well, and that you had held the lamp for them on the stairs', { dignitas: 3 }),
          o('Say all of their names.', 'You get to the end of the names. Cloaks are no use at all if one has dined with people. The whole house had heard it by then, through the door', { influence: 3 }),
          o('Blow out the lamp.', 'It is your own house, and you know it in the dark. They had a bad quarter of an hour. It was all over the furniture, and it was one of their own that they got first', { stress: -1, dignitas: 2 }),
        ],
      }),
    },
  ],
  taken: [
    {
      pl: 'garden', open: (t) => ({
        text: `They will come today, or it will be tomorrow. You have had it from two people who had it from somebody. It is a pity, because the figs are just ready. The house has been going about on its toes since dawn, and ${t.steward} has packed a bag for you, and unpacked it, and has packed it with other things.`,
        opts: [
          o('Eat the figs.', 'You sit in the tree to do it, more or less, as you did when you were small. The best are always at the top. Nobody comes. For a whole morning nobody comes', { stress: -5 }),
          o('Send the household out of the way, all of them.', 'They go off in twos, with bundles, as though to market. The last of them turns round at the corner, and you wave your hand at him: go on, go on', { popularity: 2, dignitas: 1 }),
          o('Burn the letters.', 'It takes longer than you would think. There are names in them, and every one that goes up is somebody who will sleep tonight and not know why he should not have', { influence: 2, dignitas: 1 }),
        ],
      }),
      end: () => ({
        text: `There are six of them, and an officer. He is a decent young man. He has got it by heart, and he looks at a point beside your ear, and says it. You have done such things yourself; one is always told that it will be quick, and it is always a wet day. You notice that he has forgotten to do up his chin-strap.`,
        opts: [
          o('Tell him about the strap.', 'He does it up. His hands are not good. "Thank you, sir," he says, before he can stop himself; and he never rose very high, that young man, after that; he said that he had not the head for it', { dignitas: 3 }),
          o('Ask for as long as it takes to put on a clean toga.', 'He looks at the sergeant. The sergeant looks at the wall. You do all of the folds. You have never done them so well by yourself', { dignitas: 3, stress: -1 }),
          o('Say what you think of the man who sent them.', 'It is two sentences. They were all over the city before night, with your name to them, and it could not be found out who had told; there had been only the seven of them there', { popularity: 3 }),
        ],
      }),
    },
    {
      pl: 'street', open: () => ({
        text: `You are in a stable, on the far side of the river, in another man's cloak. It has a hole in the elbow. You have been here for two nights. A small girl brings you bread, and has been told that you are a carter; she has looked at your hands, and has not said anything. There is a hen that lays in your hat.`,
        opts: [
          o('Tell the girl that she has a good pair of eyes.', '"You are not a carter," she says at once. No. "Is it a secret?" It is. She sits down against the door, with her back to it, and her feet stuck out, and she is still there when they come', { stress: -2, popularity: 1 }),
          o('Give back the cloak, and go home by daylight.', 'You had not liked the cloak. You walk through the middle of the city, with your own face on, and nobody lays a hand on you until you have got as far as your own door', { dignitas: 4 }),
          o('Leave the egg for whoever comes next.', 'There was somebody next. He was there for five weeks, and got away, and has never been able to eat an egg since without taking his hat off', { stress: -3, influence: 1 }),
        ],
      }),
      end: (t) => ({
        text: `It was not the girl. You would like that to be known. It was somebody who had had a good many dinners from you, and he is standing at the back there, behind the shields, on one foot and then on the other. They have a list with them. They ask you, for form's sake, if you are the man.\n\nYou think of saying no. You think of it with real interest.`,
        opts: [
          o('"I am."', 'It is what they put on the stone, when one could put up a stone. It is only two words. The mason did not charge', { dignitas: 4 }),
          o('Look at the one at the back.', 'You only look. He went to live at Capua afterwards, and then he went farther. It is said that he used to get up from table', { influence: 2, dignitas: 1 }),
          o(`Ask them to see that ${t.heir} gets the ring.`, 'It is not on the list. The sergeant turns it over, and puts it into his cheek. It comes by night, a month later, in a loaf', { stress: -3, dignitas: 1 }),
        ],
      }),
    },
  ],
};

/** What he has not finished: told on his last day, and met again by his heir. */
export type RestKey = 'letter' | 'loan' | 'words' | 'wish' | 'coins' | 'slave' | 'tree' | 'stranger' | 'ring' | 'home' | 'promise';
/** In camp, or far from home, there is less to leave undone, and it weighs more. */
export const REST_HOME: RestKey[] = ['letter', 'loan', 'words', 'wish', 'coins', 'slave', 'tree', 'stranger'];
export const REST_AWAY: RestKey[] = ['ring', 'home', 'promise'];
const later = 'your heir will meet it again';
const r = (k: string, say: string, then: string, g?: Pick['g']): Pick => ({ say, then, ...(g ? { g } : {}), also: later, k });
export const REST_TITLES: Record<RestKey, string> = {
  letter: 'A Letter to an Enemy', loan: 'The Man With the Barrow', words: 'What Was Said This Morning', wish: 'What She Asked For', coins: 'Under the Third Tile', slave: 'Tomorrow, You Said', tree: 'A Tree in a Sack', stranger: 'The Man on the Bench',
  ring: 'The Ring', home: 'Half a Letter', promise: 'If It Is You',
};
export const UNDONE: Record<RestKey, (t: Last) => Beat> = {
  letter: (t) => ({
    text: `You have been carrying a letter about since the morning. It is to ${t.foe}, and it has taken you years, and it has three lines. "We are both too old for this," it says. "I do not say that you were right. Come to dinner." You have had it in your hand at the door, twice. Now the boy who takes the letters is going, and he has his hand out.`,
    opts: [
      r('sent', 'Give it to him.', 'It goes into the bag with the others. You feel as if you had sold something, and had got too little for it, and were very glad to have it out of the house'),
      r('kept', 'Say that it can go tomorrow.', 'You put it back in the fold of your toga, where it has already made a mark. "Tomorrow, then," says the boy'),
      r('burnt', 'Tear it across.', 'You do it neatly, and the pieces go into the brazier, or most of them do. One has gone under the desk. It is the one with "dinner" on it', { stress: 1 }),
    ],
  }),
  loan: () => ({
    text: `There is a tablet for four hundred denarii with a potter's mark on it. He has a barrow, and a bad leg, and six children, and he has paid you something every month for nine years. It has never been the right sum. You did the reckoning last night, since you could not sleep, and he has paid it all; he paid it all off in the spring of last year, and nobody noticed, and he has gone on paying.`,
    opts: [
      r('told', 'Send to tell him at once.', 'Your man comes back out of breath. The potter was not at home. He has left word with a child, and he is not sure that the child was listening'),
      r('note', 'Write on the tablet: "Paid. Give him back the rest."', 'You put it on the top of the heap, where it will be seen in the morning. Then you put the lamp on it, so that it shall not blow away'),
      r('leave', 'Leave it. He has not complained.', 'You push it in with the rest. It is a small thing. You find that you have wiped your hand', { money: 60 }),
    ],
  }),
  words: (t) => ({
    text: `You had words with ${t.heir} this morning. It was about nothing; it was about a cart. But you said a thing that you had been saving up, and he said, "Yes, sir," and went out, and did not bang the door. You would have liked him to bang it. It has been going round in you all day like a stone in a wheel. He is somewhere about. You can hear him laughing at something, with the men.`,
    opts: [
      r('went', 'Go and find him.', 'He stops laughing. You stand there. "About that cart," you say; and he says that it is all right; and you say, well. You hold him by the back of the neck for a moment, as one holds a dog, and go in again'),
      r('sent', 'Send somebody to say that you want to see him after supper.', '"What about?" he asks the man. The man says that he does not know. It is then about the ninth hour'),
      r('left', 'Leave it for tonight. He was wrong about the cart.', 'He was, too. You go over it again, and there is no doubt of it. He was wrong about the cart', { dignitas: 1 }),
    ],
  }),
  wish: (t) => ({
    text: `${t.wife} asked you for something at breakfast. You were reading. You said "Hm," and it was some time before you saw that she had gone. You have been trying to think all day what it was. It was not money. She had her hand flat on the table, and she had said, "When you have a moment." You have asked the cook, by a roundabout way, and the cook does not know either.`,
    opts: [
      r('ask', 'Go in, and say that you had not been listening.', '"I know," she says. She looks at you for some time. "It will keep," says she. "Ask me tonight, when they have gone." She does not seem to be angry. She pulls your tunic straight', { stress: -1 }),
      r('gift', 'Send out for the blue glass that she stopped to look at.', 'It comes in straw. You hide it behind the big jar. You think that you will do it at supper, as if it were nothing', { money: -90 }),
      r('hm', 'Hope that she will say it again.', 'She does say things again, as a rule. You go back to what you were reading, and it is very dull, and you have to begin the page four times'),
    ],
  }),
  coins: () => ({
    text: `There is a good deal of silver under the third tile from the wall in the small store-room. You put it there in a bad year, and it seemed such a good idea that you have never stopped. Nobody knows of it. You are a man who tells other people to write things down. You have been thinking about that today, for no reason, with your foot on the tile.`,
    opts: [
      r('wrote', 'Write it down, and seal it, and put it with the will.', '"Third from the wall," you write. When it is sealed you wonder if you should have said which wall'),
      r('moved', 'Take it up, and put it in the strongbox like a sensible man.', 'You get half of it up. It is very heavy, and somebody is coming, and you kick the mat straight. The rest can wait for another day', { money: 500 }),
      r('silent', 'Tell nobody. That is what it is for.', 'You step on the tile, as you go out, with your heel. It rocks a little. One would have to know'),
    ],
  }),
  slave: (t) => ({
    text: `You told ${t.slave} that it would be this year. It was in the winter, and you had a fever, and he had not been to bed for three nights. "This year," you said. He has not mentioned it. He has been seen, though, looking at a cap in a shop. You have the day all but fixed. You need to have seven people here, and the magistrate, and something always comes up.`,
    opts: [
      r('named', 'Name the day, now, to his face.', '"The Kalends," you say. He puts down what he is carrying. "The Kalends," he says after you, carefully, as if it were a word in Greek. He goes out, and you hear him come back for the tray'),
      r('will', 'Put it into the will, to be safe.', 'You write it on the last leaf, by yourself, with no witnesses. You will have it done properly when there is time. It has a date, and your name, and a blot'),
      r('soon', 'Say "soon", when he looks at you.', '"Yes, master," he says. He has a way of saying it. You were going to do it. You really were going to do it'),
    ],
  }),
  tree: (t) => ({
    text: `Someone has sent you a tree. It is a walnut, from beyond the sea, and it is as long as your arm and has its feet in a wet sack. The man who brought it says that it will bear in fifteen years. You have made the joke that one makes. "You must be quick with it, though," he says. "It has been out of the ground for eleven days." ${t.child ? 'The boy wants to know whether one can climb it.' : `${t.heir} says that there is no room for it.`}`,
    opts: [
      r('planted', 'Plant it yourself, now, before dinner.', 'You do it on your knees, in your second-best tunic, and tread it in. It looks like a stick. You go out again with a lamp, later on, to see if it is still there', { stress: -3 }),
      r('told', `Tell ${him(t)} where it is to go, and when.`, 'You show him, with your heel. "Not nearer than that," you say. "They get big." He looks at the stick, and at you'),
      r('sack', 'Stand it in a bucket until tomorrow.', 'It stands in the yard, by the pump, in its sack. It has one leaf on it, quite small, and very green'),
    ],
  }),
  stranger: (t) => ({
    text: `There has been a man on the bench by your door since it opened. He is nobody's client, and he would not tell ${t.steward} what it was about. "I only want to give him something," he said. He has a flat parcel on his knees. You have seen him, each time you went by, and each time he got up. It is late now, and you have had a hundred people today, and your feet hurt.`,
    opts: [
      r('saw', 'Have him in.', 'He comes in, and looks at the floor, and at the ceiling. Then he looks at you. "No," he says slowly. "You are not so tall as I remembered." He says that he will come again, when you are not tired; and he takes his parcel away with him'),
      r('tomorrow', 'Tell him to come tomorrow, first of all.', '"First of all?" says the man. You promise it. He takes off his hat to you. You see that he has walked a long way, and that he is quite happy'),
      r('away', `Let ${t.steward} send him off.`, 'You hear it being done, politely. The bench is empty when you go by. There is a clean place on it where he sat', { stress: -1 }),
    ],
  }),
  ring: (t) => ({
    text: `It is loose. Everybody gets thin out here. You have wound a thread round it, on the inside, and it is loose again. It was your father's; there is a chip in the stone, from before you were born, and nobody would ever say how that came about. If it were to come off, in the mud, it would be gone for good. ${t.heir} used to be allowed to press it into the wax, when he was good.`,
    opts: [
      r('friend', 'Give it to the man next to you, to keep for you.', 'He does not want it. "What if it is me?" he says. You say that in that case you will want it back. He puts it on a string, next to his skin, and pats it'),
      r('sent', 'Send it home with the post.', 'You wrap it in a rag, and write on the outside that it is a button. The post-rider is a boy of about nineteen. He puts it in his boot'),
      r('wear', 'Wind another thread round it.', 'You use red, because there was only red. It holds. It looks as though the finger had been cut'),
    ],
  }),
  home: (t) => ({
    text: `You have been writing the same letter for four days. You wrote about the rain, and the bread. There is a piece about a goat. ${t.wife ? `Then you put: "${t.wife}, if I am not there in the spring"` : `Then you put: "${t.heir}, if I am not there in the spring"`}, and you looked at it, and did not know how one went on. It is under your hand now. The light is going, and the man with the sack has got as far as the next tent.`,
    opts: [
      r('sent', 'Send it as it is.', 'It goes off with no end to it, and no name. The man with the sack says that they are all like that this week'),
      r('goat', 'Cut off the end, and send them the goat.', 'You do it with your knife, straight, along the line. You put "All well" at the bottom. The strip that was left over you put into your belt'),
      r('kept', 'Keep it until you know how it goes on.', 'You fold it, and it goes into the place where you keep such things. You are quite near to it, you think. It wants a clear head'),
    ],
  }),
  promise: () => ({
    text: `He is from Reate, and his name is Fannius, and he cannot stand you; you have been quarrelling about a blanket since the autumn. But he has come over, and is standing there. "If it is me," he says, "there is a woman at Reate, by the bridge. She does not know that I am paid monthly. She thinks that I drink it." He looks very hard at the fire. "I would do the same by you," says Fannius.`,
    opts: [
      r('swore', 'Swear it, both of you, on the blanket.', 'It is done with great solemnity, each of them holding an end. "Well," he says, "now I suppose that we shall both be all right"'),
      r('told', 'Tell him the one thing that you would want done.', 'It is a very small thing. He thinks that you are joking. Then he sees that you are not, and says it over, moving his lips'),
      r('laughed', 'Say that nothing is going to happen to either of you.', '"No," he says. "That is right." He goes back to his side. He leaves the blanket', { stress: 1 }),
    ],
  }),
};

/** What the heir is told of it, months afterwards. */
export interface RestTold { k: string; old: string; Old: string; name: string; steward: string; wife: string; son: boolean; young: boolean }
export const REST: Record<RestKey, (t: RestTold) => Beat> = {
  letter: (t) => ({
    text: `${t.name} is at your door. He has never been inside it. He has his good cloak on, and he is holding a piece of ${t.k === 'burnt' ? 'burnt paper' : 'paper'} by the corner. ${t.k === 'sent' ? `"This came," he says. "It came on the same day. I read that he was dead, and then I broke the seal, and it asked me to dinner." He is quite pale.` : t.k === 'kept' ? `"Your man brought me this," he says. "It was in ${t.old}'s toga, when they went to wash it. It has my name on."` : `"A slave of mine had it from a slave of yours, who sweeps," he says. "It says 'dinner'. It is his hand. I know his hand; I have had enough of it in court. What was the rest?"`}\n\n"We had not spoken for longer than you have been grown," says ${t.name}. "I do not know what one does."`,
    opts: [
      { say: '"One comes to dinner."', then: `He sits in the guest's place, and is so stiff that he might be painted. Over the nuts he says, "He cheated at dice." You say that you know. By the end there are two houses that greet each other in the street, and people come to their doors to see it`, g: { op: 25, influence: 2, stress: -2, money: -40 }, k: 'dinner' },
      { say: t.k === 'burnt' ? 'Tell him what you think that it said.' : 'Ask to have the letter back.', then: t.k === 'burnt' ? '"Three lines," you say. "He always did it in three lines." You make them up. He listens with his head down, and at the end he says that that was exactly like him' : `He gives it up. "I had a line ready," he says. "In answer." He does not tell you what it was; and he does not go to law about the meadow, either, when he might have`, g: { op: 12, stress: 1 }, k: 'back' },
      { say: '"It was his letter, and he is dead. The quarrel is mine now."', then: `"Is it?" says ${t.name}. He looks at you with something like pity. "You will be very tired," he says`, g: { op: -10, dignitas: 2, stress: 2 }, k: 'mine' },
    ],
  }),
  loan: (t) => ({
    text: `A man with a bad leg has come up the hill with a barrow, and has got it as far as your step. There are pots in it. "It is the first of the month," he says. ${t.k === 'told' ? 'A child told him something, in the week of the funeral, that he did not owe anything; but it was a very small child, and she had also said that there was a wolf.' : t.k === 'note' ? `${t.steward} has a tablet with a ring on it from the foot of a lamp. "Paid," it says. "Give him back the rest." He has had it since the funeral, and did not like to trouble you.` : `${t.steward} has added it up, for the first time, and has gone away and added it up again. The man had paid it off long before ${t.old} died.`} He is counting out the money on the edge of the barrow. It is not the right sum.`,
    opts: [
      { say: 'Give him back all that he paid over, with the interest.', then: 'It is two hundred and thirty. He does not take it in. Then he does, and he looks for somewhere to sit, and there is only the barrow; and there he sits, among the pots, and laughs, and says, "Nine years!" He tells the whole of the hill', g: { money: -230, popularity: 4, clients: 2, stress: -2 }, k: 'all' },
      { say: 'Tell him that he is quits, and may keep his money today.', then: `"Quits?" It is honest, as far as it goes. ${t.steward} looks at you. The potter goes down the hill much faster than he came up, and the barrow runs away with him at the corner`, g: { popularity: 1, stress: 2 }, k: 'quits' },
      { say: 'Take the money. You will need it.', then: 'You say thank you, and he says that it is he who has to thank you; it had been very good of the old gentleman. He leaves a pot for the house. It is a good pot. It is there every time that you go through the kitchen', g: { money: 25, stress: 4 }, k: 'took' },
    ],
  }),
  words: (t) => ({
    text: `You are getting a cart mended. The wheelwright turns it over, and there, on the under side, where nobody would look, somebody has scratched a line with a nail. It is ${t.old}'s scratching; he made his sevens like that. It is a reckoning. He had gone down on his back in the yard, that day, after you had had words about it, and he had measured the thing himself, and it comes out as you said.\n\n${t.k === 'went' ? '"About that cart," he had said to you, and had taken you by the neck. That was all that he had said. He had known, then.' : t.k === 'sent' ? 'He had wanted to see you after supper. You had thought about it all these months: what it was going to be.' : 'He had not told you. He had gone about with it for the rest of that day, being in the wrong, and then there was no more of the day.'}`,
    opts: [
      { say: 'Have the board taken out, and keep it.', then: 'The wheelwright charges you for a new one. It is a dirty bit of ash, with numbers on. You have it up over the desk, and people think that it is a philosopher', g: { money: -15, stress: -7 }, k: 'board' },
      { say: 'Tell the wheelwright to leave it where it is.', then: 'So it goes about the streets, with the turnips on top of it. You hear it on the stones sometimes when you are in bed. Nobody else in Rome knows that a cart can be sorry', g: { stress: -5 }, k: 'leave' },
      { say: 'Laugh out loud.', then: '"Sir?" says the wheelwright. "He was wrong about the cart!" you say. You have to lean on it. You are not altogether laughing; but it is a good deal nearer to it than anything has been since', g: { stress: -6, popularity: 1 }, k: 'laughed' },
    ],
  }),
  wish: (t) => ({
    text: `${t.name} has the lamp in her hand, and has been going to bed for some time. "There was a thing that I asked him for," she says, "on the last morning. He said 'Hm.' ${t.k === 'ask' ? 'Then he came and told me that he had not been listening, and I said that he should ask me at night." She turns the lamp round. "So that was kind of him.' : t.k === 'gift' ? 'I found a blue glass behind the big jar. It was in straw. I suppose that he thought that it was that." She turns the lamp round. "I had only been looking at the light through it.' : 'I thought, I will say it again tomorrow." She turns the lamp round. "One should say it twice, on the same day.'} It was nothing. It was only that I wanted to go and see the sea."`,
    opts: [
      { say: '"We will go on the Nones."', then: 'You go. It is grey, and there is a wind that one can lean on, and she stands there with her veil straight out behind her, and says nothing whatever. "It is bigger than he said," she tells you, in the cart, half-way home', g: { op: 18, money: -120, stress: -3 }, k: 'sea' },
      { say: 'Send her, with a maid and a good driver.', then: 'She is back in five days, with a brown nose, and a bag of shells for the kitchen. She is quite chatty about it. It is a little time before she says that there had been a great many couples', g: { op: 10, money: -80 }, k: 'sent' },
      { say: 'Say that it can be thought about when things are quieter.', then: '"Hm," she says. She does it so well that you both hear it. Then she takes up the lamp', g: { op: -8, stress: 4 }, k: 'hm' },
    ],
  }),
  coins: (t) => ({
    text: `The plasterer has put his foot through the floor of the small store-room. ${t.k === 'wrote' ? `There was a slip of paper with the will, that nobody could make anything of. "Third from the wall," it said. ${t.steward} had been round the whole house with it, and had had up the best part of the dining-room.` : t.k === 'moved' ? `${t.Old} had put a bag of silver in the strongbox on his last day, with earth on it, and nobody had been able to say where it was from.` : 'Nobody had known that there was anything there to put a foot through.'} So now you are all standing round a hole. There are eleven jars in it. The plasterer has gone very quiet. Then he says, "I have not seen anything," and he says it to you, and to ${t.steward}, and to the cook, one after another.`,
    opts: [
      { say: 'Give the plasterer a jar, and the rest to the strongbox.', then: 'He has to be told twice. He finishes the floor, that same evening, alone, singing, and it is the best floor in the house. He never tells anyone; everybody knows it by the Ides', g: { money: 800, popularity: 1, stress: -2 }, k: 'jar' },
      { say: 'Take out half, and lay the tile again over the rest.', then: `You do it with your own hands. "Third from the wall," says ${t.steward}, when he thinks that you are not listening. You are the only two who know. You feel, for the first time, quite like ${t.old}`, g: { money: 500, stress: -4 }, k: 'half' },
      { say: 'Count it all, before witnesses, and put it into the books.', then: 'It is nine hundred and sixty. The tax is taken off it, and the priest, and a cousin has heard. But every coin of it is in the books, and nobody will be putting a foot through anything again', g: { money: 760, dignitas: 2, stress: 1 }, k: 'books' },
    ],
  }),
  slave: (t) => ({
    text: `It is ${t.name} who brings you the water, and he has not gone away. He has been in the house since before you were tall. "It is about the old master," he says. ${t.k === 'named' ? '"He said the Kalends. He said it to my face. There was nobody else there, only the tray." It was eleven days before the Kalends that they buried him.' : t.k === 'will' ? '"There was something written, on the last leaf. The lawyer says that it is no good. He says that there was no one who saw it." He knows it by heart, with the blot.' : '"He used to say \'soon\'." He is very careful to say it without any weight on it. "I do not ask for anything, master. I only thought that you should know that he used to say it."'} He is looking at the jug.`,
    opts: [
      { say: 'Have the seven people here tomorrow.', then: 'You do it in the hall, with the door open. You turn him round by the shoulder, as it is done, and let go; and he goes on turning, a little, before he stops. He has a cap already. He has had it for two years', g: { money: -40, clients: 2, popularity: 1, stress: -4 }, also: 'he goes free, and stays with the house', k: 'free' },
      { say: 'Say that you will do it, when he has taught another man his work.', then: 'He nods. It is quite reasonable. He teaches a boy, and he teaches him very fast indeed, at all hours; and the boy is good at it by the summer, and you are asked again', g: { stress: 1, influence: 1 }, k: 'taught' },
      { say: 'Say that you cannot be bound by what nobody heard.', then: '"No, master," says he. "Nobody heard it." He takes up the jug. The water is always cold, after that, and is always there, and he never spills any', g: { stress: 4, dignitas: 1 }, k: 'no' },
    ],
  }),
  tree: (t) => ({
    text: `${t.k === 'planted' ? `The stick has four leaves. Everybody had walked round it since the funeral, and somebody had put a broken pot over it in the cold, and has never owned up. ${t.Old} had planted it on his last afternoon, on his knees, in his second-best tunic.` : t.k === 'told' ? `You had put it where he showed you, with your own foot in the mark of his heel, in the week after the funeral, because it was a thing that one could do. It has four leaves.` : `It was in the yard in its bucket until the ninth day, and it was the cook who could not stand it any longer, and stuck it in by the wall, with a spoon. It has four leaves.`}\n\nNow the neighbour has called. He is very civil. It is a walnut, he understands. They get big. In fifteen years it will be all over his wall, and nothing grows under them, and he would like it to be moved, while it is still a stick.`,
    opts: [
      { say: '"It stays."', then: 'He says that he will have to take advice. He does take it, and it goes on for some years, and costs him more than the wall. The tree does not look up', g: { stress: 1, dignitas: 2, money: -30 }, k: 'stays' },
      { say: 'Offer him half of the nuts, for ever, in writing.', then: 'He laughs. Then he thinks. "In writing?" says he. It is drawn up, with seals: one walnut tree, four leaves. He comes and looks at it, after that, over the wall, with quite another face', g: { influence: 2, stress: -3 }, k: 'nuts' },
      { say: 'Move it to the farm road, where it can be as big as it likes.', then: 'It takes two men and a boy to carry a thing as long as your arm. It does well there. You do not see it from the house; but there is a bench, now, and people on it', g: { money: -20, popularity: 1, stress: -1 }, k: 'moved' },
    ],
  }),
  stranger: (t) => ({
    text: `There is a man on the bench by the door, with a flat parcel. ${t.k === 'saw' ? `"I saw him once," he says. "I said that I would come again when he was not tired."` : t.k === 'tomorrow' ? `"He told me first of all," says the man. "So I came. And there was the cypress over the door." He had gone away again, for as long as he thought was decent.` : `"I was sent away," he says, without any anger. "I heard why, later. I was sorry that I had troubled him."`}\n\nIn the parcel there is a boy's face, on a board, in wax and colour, not at all bad. It is ${t.old}. He is about twelve, with a scab on his chin, and one can see that he has been told to keep still. "My father did it," says the man, "when the family had that house by the lake, and then nobody came for it. He always said that the boy would want it some day."`,
    opts: [
      { say: 'Ask him what he is owed for it.', then: '"My father had put four denarii," says he. You pay him four denarii. He counts it, and says that that is right, and that now it is finished; and he goes home, wherever that is, on foot', g: { money: -4, stress: -4, dignitas: 1 }, k: 'four' },
      { say: 'Keep him for a week, and have him tell you about the lake.', then: 'He was ten, that summer. He had held the pots. There was a boat, and a dog that was called Consul. You learn more about it from him than you were ever told at home', g: { money: -30, stress: -6 }, k: 'week' },
      { say: 'Have it hung up with the others.', then: 'They are all so old, on that wall, and so careful. He hangs at the end of the row with his scab. The callers look at him, and then at you, and it does you good with them', g: { stress: -3, influence: 1, clients: 1 }, k: 'hung' },
    ],
  }),
  ring: (t) => ({
    text: `It is a soldier, by the way that he stands on your floor. ${t.k === 'friend' ? 'He has a string round his neck, and he takes it off over his head, and it has a ring on it. "He gave it to me to keep," he says. "I said, what if it is me."' : t.k === 'sent' ? 'He is about nineteen. He pulls off his boot, before anybody can stop him, and shakes it. "It says that it is a button," he says. "I was taken ill on the road. I have had it in there since the spring."' : 'He has a ring in his hand, with red thread on it. "It came to me in the sharing-out," he says. "They divide what there is. I had it by lot. I could not wear it."'} There is a chip in the stone. You used to press it into the wax, when you were good.`,
    opts: [
      { say: 'Put it on.', then: 'It is loose. You look at the finger, and at the ring. "He was winding thread round it," the soldier says. So you ask for some thread', g: { dignitas: 3, stress: -2 }, k: 'on' },
      { say: 'Ask him to stay, and tell you all of it.', then: 'He tells it to the wall. He is not a man for telling things. He says how it was, and how long, and what the weather did; and when he has done he eats everything that is put before him, and sleeps for a day and a half', g: { stress: 1, clients: 1, money: -30 }, k: 'all' },
      { say: 'Give him what it is worth.', then: '"I did not come for that," he says. He looks at the money, and then he takes it, since there is his mother. You find that you had wanted him to be offended', g: { money: -150, popularity: 1, stress: 1 }, k: 'worth' },
    ],
  }),
  home: (t) => ({
    text: `His kit has come. It has taken all this time, and it has been wet and dry again. There is a razor, and a spoon, and one sock. ${t.k === 'sent' ? 'You had the letter long ago, the one that stops: "if I am not there in the spring", and then nothing, not even a name. You had thought that a page was lost. Here is his pen, and it is quite dry.' : t.k === 'goat' ? 'You had the letter long ago, with the goat in it, and "All well". Now there is a strip of the same paper, in the belt, cut off quite straight. "If I am not there in the spring," it says.' : 'And there is a letter, folded very small. It is about the rain, and the bread, and there is a goat in it. "If I am not there in the spring," it says at the end, and you turn it over, and there is no more.'}\n\n${t.wife ? `${t.wife} has seen it in your hand.` : `${t.steward} has seen it in your hand.`} "What does it say?"`,
    opts: [
      { say: 'Read it aloud just as it is.', then: `So it is quite quiet for a time. "In the spring he always had the shutters painted," says ${t.wife || t.steward} at last. You have them painted. It is blue, and there is a good deal over, and you do the gate`, g: { stress: -4, money: -15 }, k: 'read' },
      { say: 'Make up an end for it.', then: `"Then you are to have the shutters painted," you read, "and not to sit in the draught." It is thought to be very like him. You go on hoping that nobody will ask to see it, and nobody asks`, g: { stress: 2, clients: 1 }, k: 'made' },
      { say: 'Say that it is about a goat.', then: '"A goat," you are told, after a time. "He never could pass one." It seems to be enough. You put away the letter in a place that you will know', g: { stress: 1, dignitas: 1 }, k: 'goat' },
    ],
  }),
  promise: (t) => ({
    text: `A big man is standing in your hall with a blanket over his arm. "Fannius," he says. "From Reate. I served with ${t.old}. I could not stand him." ${t.k === 'swore' ? 'He holds up the blanket, as if that explained it. "We swore on this. It was to be either way about. So I have come to see to you."' : t.k === 'told' ? '"He told me what he would want done," he says. "It is not much. He wanted somebody to come and see that the back door was shut. He said that you never do."' : '"I asked him to look after a thing for me, if it was me, and he laughed. And then it was him." He thinks. "So I thought that I had better come."'} He looks round your walls, and at the servants, and then at you, up and down. He has been nineteen days on the road, and it is plain that he has not thought at all about what comes next.`,
    opts: [
      { say: 'Show him the back door.', then: 'It is open. "Well, there you are," says Fannius. He shuts it. He tries it, twice, and then he is quite easy in his mind, and asks when dinner is', g: { stress: -6, clients: 1 }, k: 'door' },
      { say: 'Send something, by him, to the woman at Reate.', then: 'It is his own wife. He goes scarlet. "She thinks that I drink it," he says. You write her three lines, saying that he does not, and you put your seal on it', g: { money: -60, popularity: 2, stress: -2 }, k: 'reate' },
      { say: 'Thank him, and give him the price of the journey.', then: 'He puts it away without counting it. "That is all right, then," he says. He stops at the door. He lays the blanket down on the bench, and squares the corners', g: { money: -40, stress: 2 }, k: 'price' },
    ],
  }),
};
