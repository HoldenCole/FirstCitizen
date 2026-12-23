// The first morning of an heir (R710). The toga scene opens the first life of a house; this opens every other. Who he is,
// what he made of the man whom he follows, the people at his door who want to know what sort of man he will be, one of his
// own who asks him for something, and a want that is his and not his father's. Four mornings, so that no two heirs of one
// house wake to the same one. What he keeps and what he promises comes back (POST; the first years, data/heres.ts).
import type { Beat, Pick } from '../engine/scenae';

export interface Mane {
  /** what they call him at home; his name in full */ me: string; full: string; age: number; year: number;
  /** "your father", or his name; "Your father" */ old: string; Old: string; son: boolean; /** he came into the house by adoption, a grown boy */ adopted?: boolean; /** and was a boy in this house */ raised?: boolean;
  steward: string; /** how many, in words */ callers: string;
  /** who asks him (rel: mater, noverca, sib, steward), and the name */ rel: AskRel; name: string; f: boolean;
  /** what the old man had wanted, as others say it, or nothing */ his: string;
}
export type AskRel = 'mater' | 'noverca' | 'sib' | 'steward';
const o = (k: string, say: string, then: string, g: Pick['g'], also?: string): Pick => ({ say, then, g, k, ...(also ? { also } : {}) });
/** The two last answers are the same question each time: whether he misses him, and whether he can say so. */
export const WAKE: ((t: Mane) => Beat)[] = [
  (t) => ({
    text: `You wake up, and for as long as it takes to turn over it is an ordinary day. Then there is a cough outside the door. It is ${t.steward}, with the water. He has always taken it to the other room first.\n\nYou are ${t.full}. You are ${t.age}. It is not long since they carried ${t.old} out of this house, and since then they have all been in black, and nobody asked you for anything. "They are here," says ${t.steward}. He does not say how many. He has brought ${t.old}'s towel, from habit, and he sees it at the same moment as you do, and neither of you knows where to put it.`,
    opts: [
      o('loved', 'Take the towel, and use it.', `It is a rough old thing; he would never have the soft ones. It smells of him, or it smells of cedar. You stay in there with it over your face for longer than it takes to dry one`, { stress: -3 }),
      o('feared', 'Say that you will have a new one.', `"Yes, master." It is the first time that he has called you that. You had both been waiting to see who would jump. You find that your heart is going, as it used to when ${t.old} called you by all three names`, { dignitas: 1, stress: 1 }),
      o('unknown', 'Ask him what the old man used to think about, at this hour.', `${t.steward} looks into the water. "I never asked him," he says. "He used to look at the wall. He asked me the same thing about you, once." So there were two of you`, { stress: 2, influence: 1 }),
    ],
  }),
  (t) => ({
    text: `The barber has cut you. He has shaved ${t.old} for longer than you have been alive, and his hand went down and round where the other chin used to go. "It is a different face," he says. He is nearly in tears. He holds the cobweb to it, and says that one gets used to a face.\n\nIt is yours: ${t.full}, ${t.age} years old, and since last month the head of the house. In the mirror there is something about the eyebrows. You had never seen it until people began to stop in the street. The barber has seen it too. He is waiting to hear whether he is to do the hair as he always did it, or as you like it.`,
    opts: [
      o('loved', '"As he had it."', 'He does it without looking, quite fast, and hums. When you come out into the passage a kitchen girl drops a whole tray of cups. She was fond of him as well', { stress: -1, money: -8, dignitas: 1 }),
      o('feared', '"Shorter. A great deal shorter."', 'It comes off on to the floor in handfuls. The barber looks at each one. Your neck is cold for a week, and you keep putting your hand up to it, and you like it more than you can say', { stress: -4 }),
      o('unknown', 'Ask him what the two of them used to talk about.', '"Me," says the barber. "He used to ask how my girl was. He never told me one thing about himself in thirty years. I said to my wife that he must be happy, or else he was not." He thinks that he had better not say any more', { stress: 1, popularity: 1 }),
    ],
  }),
  (t) => ({
    text: `You have slept in the wrong bed. They have moved you, with the greatest respect: your things have been carried across the passage to ${t.old}'s room, your comb is where his comb was, and there is a hollow in the mattress that belongs to somebody longer. You lay on the edge of it all night like a man beside a ditch.\n\nNow it is light. You are ${t.full}, you are ${t.age}, and it is all yours, the hollow and the crack in the ceiling. From here one hears everything. One hears the kitchen, and the street, and someone going by your door on his toes. He must have lain here and heard you, all those years, coming in.`,
    opts: [
      o('loved', 'Move over into the middle.', 'It fits, if you bend your knees. You look at the crack. It is a rabbit; it is quite plainly a rabbit. You wonder if he ever told anybody', { stress: -4 }),
      o('feared', 'Have the bed taken out, and yours brought in.', `It takes four men, and it sticks in the door. Everyone in the house hears it go. ${t.steward} has it stood in the attic, with a sheet over it, and does not tell you`, { stress: -2, dignitas: 1, money: -20 }),
      o('unknown', 'Lie still, and listen, as he did.', 'You learn that the cook sings, and that the porter is a widower, and that somebody waters the milk. He knew all of it, then. He had never said a word', { influence: 2 }),
    ],
  }),
  (t) => ({
    text: `There is an argument going on in the passage, in whispers, about you. ${t.steward} says that you are to be let sleep. Somebody says that the old master never slept later than the first hour. "He is not the old master," says ${t.steward}; and then nobody says anything, for they have all heard it.\n\nYou are ${t.full}. You are ${t.age}, and you have been lying awake since it was dark. It is a month now. You have learned to sign the letters. You have found out which key it is. What you had not known is that there would be so much whispering. You get up, and it stops. They are standing in a row, with their hands down, nine of them, and all of them look at you as people look at the sky before a journey.`,
    opts: [
      o('loved', 'Say: "He would have been up for an hour, and shouting."', 'One of them laughs, and is shocked at himself. Then it goes along the row. He used to stand just there, in one shoe. They all know the one that he used to shout for, and somebody says it', { stress: -5 }),
      o('feared', 'Say that in this house you will get up when you please.', 'They bow. It was quite well said, and you have been wanting to say it since you were nine years old. The man whom you wanted to hear it is on the Appian Way', { dignitas: 2, stress: 1 }),
      o('unknown', 'Ask each of them his name, and what he does.', 'You ought to know. It is taken in very good part. There is one called Hermes who turns out to have been here for eleven years, and whose whole work is lamps', { popularity: 1, clients: 1, stress: -1 }),
    ],
  }),
];
/** Without a hall there is no row of callers: a room, and the few things in it. */
export const WAKE_POOR: ((t: Mane) => Beat)[] = [
  (t) => ({
    text: `There is a nail on the back of the door, and there are two cloaks on it. One of them has nobody. You have been looking at that for a month, every morning, when you put your hand out in the dark and get the wrong one.\n\nYou are ${t.full}, and you are ${t.age}. There was a will, of a sort: a man read it out on the stairs. You have the room, and the bed, and the pot, and the money that he owed to the baker. People have started to come to you about things. They used to say, "Is ${t.old} in?" Now they stand there, and one sees them think, and they say, "Are you in?"`,
    opts: [
      o('loved', 'Wear his.', 'It is too long in the arm. There are crumbs in the hem. You meet a man on the stairs, in the dark, and he says "Evening," quite easily, and then you hear him stop on the next landing', { stress: -2 }),
      o('feared', 'Take it to the man who buys old clothes.', 'He gives you nine for it. He goes over the elbows with his thumb. "He was careful," he says. Yes, he was careful. You buy a sausage, and eat all of it, in the street, with your mouth open', { money: 9, stress: -2 }),
      o('unknown', 'Go through the pockets of his life: ask the neighbours what he was like.', 'You get it on five floors, with five different men in it. One of them sang. On the fourth floor there is a woman who asks you in, and gives you his spoon, and does not say why she has it', { stress: 1, popularity: 2 }),
    ],
  }),
  (t) => ({
    text: `The landlord's man was the first. Then it was the brotherhood, for the burial money, and then a boy who had been told to say something, and forgot it. You have had your bread standing up. It is a month today, and you are the one who opens the door.\n\nYou are ${t.full}, ${t.age} years old, and there is nobody behind you any more. That is how it feels: as though there had always been a wall there, and one had leaned on it, or kicked it. ${t.Old}'s stool is in its place by the window. Nobody has sat on it. In a room of this size one has to walk round it.`,
    opts: [
      o('loved', 'Sit on it.', 'From there one sees a bit of the river. You had not known that. You had thought that he sat there for the light', { stress: -4 }),
      o('feared', 'Move it to the other wall.', 'There. It is a stool. But you go on walking round where it was for quite some time, and so does everybody else who comes in', { stress: -1, dignitas: 1 }),
      o('unknown', 'Give it to the boy to sit on, until he remembers.', 'He sits, and swings his feet. "It was this," he says at last. "The old man paid my mother\'s rent, in the winter, and she says to say that nobody else knew." Then he asks if there is any more of the bread', { popularity: 1, stress: -2, money: -2 }),
    ],
  }),
];
/** A boy is the head of a house too, on a morning like any other. */
export const WAKE_BOY: ((t: Mane) => Beat)[] = [
  (t) => ({
    text: `They have put a cushion on the big chair, and you on the cushion. Your feet do not touch the ground. The men come in one by one, and they bow, to you, and then they go and talk to your guardian by the window. One of them has a wart. It has been a month, and you have been very good for all of it; everybody has said so.\n\nYou are ${t.full}, and you are ${t.age}. "Is there anything that you would like, sir?" says ${t.steward}, bending down. Nobody ever called you that before. They used to say it to ${t.old}.`,
    opts: [
      o('loved', '"I should like him to come back."', `${t.steward} was not ready for that. He goes down on his knees, which crack, and is about as high as you are now. He does not say anything clever. He smells of ink. You hold on to his ear`, { stress: -5 }),
      o('feared', '"I should like to get down."', 'So you are lifted down, and all the men make way for you, right to the garden door. You had not known that they would. You try it again after dinner, and it works on the cook', { dignitas: 1, stress: -2 }),
      o('unknown', 'Ask the one with the wart what he wants.', '"Me, sir?" He looks at the window. Then he tells you, quite properly, about a mule and a bridge. You say that he should have another mule. He goes about saying that the house has a head on it still', { clients: 2, popularity: 1 }),
    ],
  }),
  (t) => ({
    text: `You are not to run in the atrium now. You are not to go down to the stables by yourself, or say "What?" You are ${t.full}, and you are ${t.age}, and you are the head of the house, and it seems to be mostly things that you are not to do. ${t.Old}'s ring is on a string round your neck, under your tunic, because it falls off everything else. It bumps when you walk.\n\n${t.steward} has a letter. It has to have the ring on it, he says; nobody else can do it; it is the law. He has the wax ready. He has lit the small lamp, that you were never allowed to touch.`,
    opts: [
      o('loved', 'Do it as he did: press, and count to three.', 'One. Two. You had forgotten that he used to look at you, on "two", over the top of it. It comes out very clean, with the little chip and all', { stress: -4, dignitas: 1 }),
      o('feared', 'Ask what is in the letter first.', `${t.steward} looks at you, with the wax going hard in the spoon. Then he pulls up a stool, and reads it to you, all of it, and says what the long words are. "Quite right," he says. "Always do that"`, { influence: 2 }),
      o('unknown', 'Ask if one may do it on something else as well.', 'You do it on the bread, and the table, and the dog\'s collar, and ' + 'the back of your own hand, where it stays red until bedtime. He lets you. He is an old man, and he has had a bad month too', { stress: -6 }),
    ],
  }),
];

/** The hall fills: what the old man did every morning, and whether you will do it. */
export const DOOR: ((t: Mane) => Beat)[] = [
  (t) => ({
    text: `There are ${t.callers} of them, and they get up when you come in. ${t.Old} had a way of doing this. He used to go down the left side first, where the poor ones stand, and end at the brazier with the senators, so that his hands were warm for them. They all know it. They have arranged themselves for it.\n\nThere is a new face at the end: a fat man called Plancus, who has been a friend of this house for exactly as long as it takes to hear that there is ${t.age < 40 ? 'somebody young' : 'somebody new'} in it. He has a basket. By the wall stands old Dossus, whom ${t.old} gave a coin to every day for nothing, and who has never asked for it. He is not looking at your hands. He is taking care not to.`,
    opts: [
      o('keep', 'Go down the left side, as it has always been done.', 'It goes through them like a warm wind. Dossus has his coin. By the time that you get to the brazier your hands are cold, and Plancus has eaten something out of his own basket', { clients: 2, stress: 1, money: -5 }),
      o('change', 'Begin with whoever has waited longest.', `"Who was first?" you say. There is confusion. It was a woman, about a drain, and she has been there since it was dark. The senators at the brazier look at one another. "Well!" says one. But it is all round the quarter by noon`, { popularity: 3, clients: -1, dignitas: 1 }),
      o('wait', 'Tell them that you will be ready for them on the Kalends.', `They go out by the left side. They had it all arranged. ${t.steward} gives Dossus his coin, at the door, out of his own purse, and you see him do it`, { stress: -4, clients: -1 }),
    ],
  }),
  (t) => ({
    text: `They have come to see what you are like. One can hear it stop when you come in, ${t.callers} men all breathing in. Then one of them comes out of the row, and it is Mancia the contractor, who has a paper with him. "It is only to renew it, sir," he says. "${t.Old} always renewed it. He never read it, he said: he knew my face." It is said so that everybody should hear.\n\nHe does have an honest face. He has had the grain for this house for twenty years. ${t.steward}, behind you, has begun to breathe through his nose; and that might mean anything.`,
    opts: [
      o('keep', '"Then I know your face too." Seal it.', 'There is a sort of murmur. That is how it ought to be done, it says. Mancia bows to the ground. He sends a ham. It is a very large ham, and you do wonder about it', { clients: 2, money: -120 }),
      o('change', 'Read it.', `You read it standing up, all of it, down to the seal. It takes a long time, and nobody sits. There is a five in the middle that ought to be a three. "Is there?" says Mancia. He is as red as his tunic. "Then it has been there for some time"`, { money: 180, clients: -1, dignitas: 1 }),
      o('wait', 'Ask him to leave it with you.', '"Of course," he says; and he goes on holding it. In the end it comes away from him. Two others, who had papers as well, put them back in their sleeves', { influence: 1, stress: 1 }),
    ],
  }),
  (t) => ({
    text: `On the first morning a new master has to say something. Nobody told you. There are ${t.callers} of them, in their best, and they have stopped talking and are looking up at you with their mouths a little open, like a nest. ${t.Old} used to say the same six words each day of his life: "Well, my friends, who is ill?" And then somebody always was, and he would send soup.\n\nYou never liked it. When you were fifteen you used to do it for your friends, with the voice. You have a horrible feeling now that you are going to laugh.`,
    opts: [
      o('keep', '"Well, my friends, who is ill?"', 'It comes out in your own voice, and rather high. There is a dreadful pause. "I am, sir," says a cobbler at the back, who has never had a day\'s illness; and he gets soup, and drinks it, and so does everybody', { clients: 3, money: -15, stress: -2 }),
      o('change', '"Good morning. I shall want your help."', 'It is not what one says. They look at each other. Nobody in that hall was ever asked for anything but to stand up. Then a big tanner says, "What with?" and it is on that morning that you find out what they can all do', { influence: 2, popularity: 2, clients: -1 }),
      o('wait', 'Bow, and go round, and say nothing at all.', 'You shake hands with every one of them. It is remarked how like him you are. He would never have done it. But they are pleased; and you have got away with it for today', { dignitas: 1, stress: 2 }),
    ],
  }),
  (t) => ({
    text: `There were always two chairs in the hall: his, and a low one beside it, for you. You sat there from the time that you put on the toga, and learned to keep your face still. This morning there are ${t.callers} men in the room, and they are all watching to see where you will sit.\n\nSomebody has polished the big one. There is a worn place on the right arm, where he used to knock with his ring when he had heard enough. In the front row stand the two Sestii, who have been in dispute about a pig since you were a child. He never settled it. He said that it was the only thing that got them out of the house.`,
    opts: [
      o('keep', 'Take the big chair, and hear about the pig.', 'You put your hand on the arm, and it is there in the wood, just where your hand comes down. You let them go on until the sun is on the third tile, and then you knock. "Next month," you say; and they go off as happy as larks', { clients: 2, dignitas: 1 }),
      o('change', 'Take the big chair, and settle it.', 'You give one the pig, and the other the price of it. It is quite fair. They stand there. They shake hands, and go out by the same door, and walk off in different directions, and neither of them has come again', { influence: 2, clients: -2, dignitas: 1 }),
      o('wait', 'Sit down in the low one, and leave the other empty.', 'They like it extremely. Two old men blow their noses. It is only when you want to get up that you see that it will be harder tomorrow', { popularity: 2, stress: 3 }),
    ],
  }),
];

/** One of his own asks him for something, on the same day. */
export const ASK: Record<AskRel, ((t: Mane) => Beat)[]> = {
  mater: [
    (t) => ({
      text: `Your mother has been turning out a cupboard. It is evening, and there is a heap on the floor of things that nobody would want. "I do not know what I am now," says ${t.name}. "I was the mistress here, yesterday. Today the cook asked me what you would like for dinner. He asked me what you would like." She has a sandal in her hand, a man's. "They tell me that a mother goes and lives with her brother, or she stays, and is in the way. Which am I to do? I would rather be told. I am too old to be left to guess."`,
      opts: [
        o('stay', '"You are the mistress here."', 'She sits down on the floor, among the shoes. She does not make a scene of it. "Then I shall have a word with that cook," says she; and you hear her having it', { op: 14, stress: -2 }, 'she keeps the keys, and will use them'),
        o('own', 'Offer her the small house, with a girl and a gardener of her own.', '"With a door?" says your mother. "My own door?" She went from her father\'s house to this one, and never had the key of either. You had thought that it would hurt her', { op: 8, money: -300 }, 'she will have a house of her own'),
        o('brother', 'Say that perhaps her brother would be glad of her.', '"Perhaps he would," she says. She goes on with the cupboard. She does it very thoroughly, down to the paper at the bottom', { op: -14, stress: 3, influence: 1 }, 'she will go to her brother'),
      ],
    }),
    (t) => ({
      text: `${t.name} is waiting for you in the room where the loom is. She has not lit the lamp. "You did that well, this morning," she says. "I was behind the curtain. I used to stand there for him." Your mother is somebody who comes to a thing from the side. "He used to come in here afterwards, and tell me who had lied. I never said much. I would say, 'Not that one,' or, 'I should ask his wife.'" A shuttle goes across, and stops. "I suppose that you will have somebody else for that," says ${t.name}.`,
      opts: [
        o('stay', 'Sit down on the stool, and tell her who lied.', 'You get to the third of them. "Not that one," says she. You look up. She is quite right; you had it wrong. It is about the fifth hour of the night before you think of dinner', { op: 14, influence: 2 }, 'she will go on listening, and saying'),
        o('own', 'Say that you must learn to do it by yourself, first.', '"Yes," she says. "So he said, too. It took him a year and a half." She lights the lamp', { op: 3, dignitas: 1 }, 'she will wait to be asked'),
        o('brother', 'Say that it is not quite a woman\'s business.', 'The shuttle goes across. "No," says your mother. It goes across, and across. You are at the door by the time that she says, in the friendliest way, that you were lied to four times', { op: -12, stress: 3 }, 'she will say nothing more'),
      ],
    }),
  ],
  noverca: [
    (t) => ({
      text: `${t.name} was ${t.old}'s wife, and is nothing to you that has a name. She has sent to ask when it would be convenient. She has never sent to ask before. When you go in she is sitting quite straight, with a small box on her knees. "It is the dowry papers," she says. "I have had them out. I am owed it back, and I may take it, and go. I know that you will want to be correct." She opens the box, and shuts it. "I only wondered," says ${t.name}, "since one gets used to a place. I have some beans in."`,
      opts: [
        o('stay', 'Ask what sort of beans.', 'It takes her a moment. They are the climbing sort, against the south wall. You go out with a lamp and look at them, the two of you, with a cloak over your heads. There is nothing to see. The box goes back on its shelf', { op: 16, stress: -2 }, 'she will stay, and the dowry with her'),
        o('own', 'Pay her what she is owed, and say that the door is open.', 'It is all counted out next day, with a receipt. She goes as far as the next street. She comes in on most mornings, about the beans', { op: 8, money: -250 }, 'she will live near by'),
        o('brother', 'Agree that that would be the correct thing.', '"I thought that you would," she says. She is so relieved at not having cried that she smiles at you. It is the first time, and you see what he saw', { op: -10, money: -150, stress: 2 }, 'she will go home to her people'),
      ],
    }),
  ],
  sib: [
    (t) => ({
      text: `${t.name} has come in without knocking, and sat down on your desk, on top of the letters, as nobody else does. "So what am I?" ${t.f ? 'she' : 'he'} says. "You are the head of the house. ${t.steward} is ${t.steward}. The cook is the cook. There were two of us, and somebody had to be first, and I have looked it up, and there is no word for the other one." It is said as a joke. It has the shape of a joke. A foot is swinging against the wood, on the exact place where ${t.old} had it mended.`,
      opts: [
        o('stay', '"You are the one who tells me when I am being a fool."', '"What, all the time?" It is taken very seriously. It is quite a lot of work, as it turns out; but nobody else in the city has one', { op: 14, stress: -3 }, 'you will be told'),
        o('own', 'Give the farm accounts over, and mean it.', `"To do what I like with?" ${t.name} is off the desk. You are asked eleven questions, one after another, and cannot answer four of them`, { op: 10, influence: -1, money: 100 }, `${t.f ? 'she' : 'he'} will have the farm to run`),
        o('brother', '"Get off the letters."', `${t.f ? 'She' : 'He'} gets off the letters. "Yes, Father," says ${t.name}. It is still a joke. It is a very good one, and neither of you can find the end of it`, { op: -10, dignitas: 1, stress: 2 }, 'it will not be forgotten'),
      ],
    }),
    (t) => ({
      text: `${t.adopted ? 'You have had a signal, the two of you, since your first winter in this house' : 'You used to have a signal, the two of you, when you were small'}: three knocks on the wall, for "Are you awake?" It is long after dark, and you have only just lain down. There are three knocks.\n\nYou find ${t.name} on the back steps, with a blanket and what is left of the wine. "I cannot sleep in there," ${t.f ? 'she' : 'he'} says. "It is all so tidy. I went to put a thing back where he would not see that I had had it, and I stood there." There is a place on the step for you. "What are we going to do about everything?" says ${t.name}.`,
      opts: [
        o('stay', 'Sit down. Say that you do not know.', 'It is cold, and the stars are out, a great many of them. You do not decide anything at all. When it begins to get light you see that somebody has put a second blanket round the pair of you, and has gone away again', { op: 14, stress: -5 }, 'you will do it between you'),
        o('own', 'Say what you mean to do, one thing after another.', `You have it in your head, in order. ${t.name} listens. "You have forgotten the roof," ${t.f ? 'she' : 'he'} says, at the end; and then: "I could see to the roof"`, { op: 8, influence: 1, stress: -1 }, `${t.f ? 'she' : 'he'} will see to the roof`),
        o('brother', 'Say that you have to be up at dawn.', '"Of course," you are told. You go in. You lie there, and after a time you knock on the wall, three times. There is nobody in that room', { op: -8, stress: 4 }, 'you will hear no more of it for a while'),
      ],
    }),
  ],
  steward: [
    (t) => ({
      text: `When they have all gone ${t.steward} does not go. He has the keys with him, the whole ring, and puts them down before you on the desk, in a neat circle. "It is the custom," he says. "When there is a new master one gives them back. Then the master says." He has carried them for so long that there is a green mark on his hip that does not wash off. "I am not as quick as I was," says ${t.steward}. "I would sooner tell you so than have you see it. The boy who does the lamps can read." He looks at the keys, and not at you.`,
      opts: [
        o('stay', 'Give them back to him.', 'He counts them. "There are twenty-six," he says; he has to do it twice, for his eyes. He hangs them on his belt, and they pull it down on the one side, and he goes out to lock up, and one can hear him all over the house', { stress: -3, dignitas: 1 }, 'he will go on, as long as he can'),
        o('own', 'Give him half of them; and the boy the other half.', 'It is thirteen each. For the first year the boy has to go and ask him which is which. That was what you had meant', { influence: 1, stress: -1 }, 'the boy will learn it from him'),
        o('brother', 'Keep them; and give him a pension, and a room with some sun.', 'It is generous. He says so. It is a good room. He sits there in the sun, and whenever a door is locked, anywhere in the house, he lifts his head', { money: -80, stress: 2, bent: 'hard' }, 'he will do no more work here'),
      ],
    }),
    (t) => ({
      text: `"There is one thing that he did," says ${t.steward}, "that nobody knows of but me." He has shut the door behind him. "On the first of the month I take ten denarii to a woman in the Subura, over a dyer's. I have done it for nineteen years. I do not know who she is. He told me not to ask, and I did not ask. She counts it, and she says, 'Is he well?' And I say yes." He has it with him, in a cloth. It is the first of the month tomorrow. "I do not know what I should say to her," says ${t.steward}.`,
      opts: [
        o('stay', 'Tell him to go as he always goes, and to tell her.', 'He is away for a long time. "She said that he had a cold once, when they were nine," he tells you. "She was the porter\'s girl, and got the whipping for a thing that he had done." He puts the cloth away. "She asked if you were well"', { money: -10, stress: -3 }, 'ten denarii will go there each month'),
        o('own', 'Go yourself.', 'It is up four pairs of stairs. She is small, with blue hands, and she looks at you, and puts her hand over her mouth. You are there until dark. You are told about a boy who broke a window, and let someone else be whipped for it, and never got over it', { stress: -2, popularity: 1, money: -10 }, 'you will know her'),
        o('brother', 'Say that it has gone on for long enough.', `He folds up the cloth. "Yes, master," says ${t.steward}. He goes there all the same, once more, on his own feet and with his own money, since somebody has to say it to her`, { money: 10, stress: 4 }, 'it will stop'),
      ],
    }),
  ],
};

/** What he wants, who has never been asked. The answers are his own (data/proposita.ts), and none of them is the old man's. */
export const WANT: ((t: Mane) => string)[] = [
  (t) => `You go up on the roof, at the end of it, by the ladder. It is the only place in the house where nobody ever comes. The tiles are warm still. You have said yes today, by your own count, sixty-one times.\n\n${t.his ? `They say that ${t.old} was asked once what he wanted, and he said ${t.his}. Everybody has been looking at you, this month, as if it had come to you with the furniture.` : `Nobody knows what ${t.old} wanted. He was always too busy to be asked.`} You have his house, and his name, and his friends, and his indigestion. It comes to you, up there, that there must be something of your own. You say it aloud, to see what it sounds like.`,
  (t) => `You have found a pair of your old shoes at the bottom of ${t.raised ? 'the chest' : 'the chest that you brought here from your first father\'s house'}. They are about as long as your hand. You remember them; you were going to go to India in them. You had it all worked out, with a sack, and got as far as the fish market.\n\n${t.his ? `${t.Old} always said that he had wanted ${t.his}. He used to say it at dinner. You had heard it so often that you thought it was yours.` : t.raised ? `${t.Old} came and brought you home from there, on his shoulders, and never asked where you had been going.` : 'Somebody brought you home from there by the ear, and never asked where you had been going.'} It is late, and there is no one about. Suppose that somebody were to stop you now, by the fish, and ask you where you were off to.`,
  (t) => `The last to come today was a child. It is the porter's; it had been told to stay in the kitchen. It has looked at you for some time from behind the door. "What do you do?" it says. You say that you are the master. "I know," says the child. "But what do you do?"\n\n${t.his ? `${t.Old} would have had an answer to that. He wanted ${t.his}; he told everybody.` : `${t.Old} would have laughed, and given it an apple.`} You give it an apple. It sits down on the floor to eat it, and it is in no hurry whatever; it is going to wait until you have thought. And it seems that you do have an answer.`,
  (t) => `You cannot sleep, and so you do what ${t.old} did: you walk up and down the colonnade, eleven pillars and back. There is a groove. You had thought that it was in the stone, and it is; it is where he turned.\n\n${t.his ? `He wanted ${t.his}. You know, because he told the pillars. He thought that nobody was awake.` : `You never knew what it was that he walked up and down about. ${t.raised ? 'You used to lie there and count.' : 'Nobody did.'}`} You go up and down in his groove. Then, about the fourth time, you turn one pillar too soon, for no reason, and your feet are on smooth stone. And you know quite well what you would like. It is not that at all.`,
];
export const WANT_POOR: ((t: Mane) => string)[] = [
  (t) => `At night you sit on the stairs, since there is a draught there and in the room there is none. People step over you. "Not going up?" they say. You say that you are thinking. It makes a stir: nobody on that staircase has thought since the fire.\n\n${t.his ? `${t.Old} wanted ${t.his}. He said so when he had had a drink. It used to make you feel sorry for him, and then it used to make you angry.` : `${t.Old} never said what he wanted. He said what things cost.`} You have been handed his bed and his debts. Nobody has handed you that. You will have to find one of your own; and you find that you have had it with you for years.`,
];
export const MANE_TITLES = ['The First Morning', 'The People at the Door', 'Somebody Asks You', 'Something of Your Own'];

/** How it turned out, some months later: k is what he answered (stay, own, brother). */
export const POST: Record<AskRel, (t: Mane & { k: string }) => Beat> = {
  mater: (t) => ({
    text: t.k === 'stay' ? `There are two mistresses in the kitchen, your mother says, and one of them is the cook. You had told ${t.name} that this was her house, and she took you at your word. She has had the garden dug up. She has sent away a client whom she did not like the look of. This morning she has moved your desk.\n\n"It was in the dark," she says. "You will ruin your eyes." It is a good deal better where it is now. You are sitting at it. That is what is so annoying.`
      : t.k === 'own' ? `You go to see your mother in her own small house, and have to knock. There is a girl who asks what name she is to say. ${t.name} is on a ladder. She has painted the wall yellow, by herself, and some of it is on her nose. "Do not come in on that floor!" she calls out.\n\nThere are two people whom you do not know, drinking her wine. One of them is a man of about sixty, with a flute. She does not explain him. She looks ten years younger, and is waiting, with the brush in her hand, to see what you will say.`
        : `Your mother's brother has written. He is a man of few words. "She does not eat," he writes. "She says that she is very comfortable. She has unpacked nothing. She asks the carters if they come from your way." He supposes that you are busy.\n\nIt was a month before anybody told you that ${t.name} had taken the old sandal with her. You remember that you had thought, that evening, how sensible she was being about it.`,
    opts: t.k === 'stay' ? [
      { say: 'Leave the desk where it is.', then: 'You say nothing about it. Nor does she. At noon there is a cushion on the chair', g: { op: 8, stress: -3 }, k: 'desk' },
      { say: 'Say that the house is hers, and the callers are yours.', then: '"All of them?" You will take back the one that she sent away. "He steals," says your mother. He does, as a matter of fact; it is found out by the summer', g: { op: -2, clients: 1, dignitas: 1 }, k: 'line' },
      { say: 'Move it back.', then: 'You do it yourself, at night, with one end of it on a mat. It is dark there. Your eyes water. You sit there for a year', g: { op: -6, stress: 3 }, k: 'back' },
    ] : t.k === 'own' ? [
      { say: 'Ask if there is another brush.', then: 'There is. You do the part near the ceiling. The man with the flute plays something, not well. You go home with yellow hair, and three people cut you in the Forum', g: { op: 14, stress: -7, dignitas: -1 }, k: 'brush' },
      { say: 'Ask the man, politely, who his people are.', then: 'They are dyers, from Nola. He is not in the least ashamed of it. "I have buried two wives," he tells you, "and I play the flute." It is hard to know what to add. Your mother has gone back to her wall', g: { op: 0, influence: 1 }, k: 'people' },
      { say: 'Say that people will talk.', then: '"I do hope so," says your mother. "It is years since they did"', g: { op: -10, stress: 3 }, k: 'talk' },
    ] : [
      { say: 'Go and fetch her yourself.', then: 'It is two days. She is on the bench at the gate, with her box beside her. She has been sitting there every afternoon, says your uncle, in case. "I had only come out for the air," says she', g: { op: 25, stress: -4, money: -60 }, k: 'fetch' },
      { say: 'Write to her, every week.', then: 'The first is hard. She writes back, and it is about soup. By the tenth letter you are telling her who lied; by the twentieth you do not decide anything before the post comes', g: { op: 14, influence: 1 }, k: 'write' },
      { say: 'Send money for whatever she needs.', then: '"She has put it in a drawer," your uncle writes. "She says to thank you, and that you are to buy yourself a cloak"', g: { op: -2, money: -100, stress: 3 }, k: 'money' },
    ],
  }),
  noverca: (t) => ({
    text: `${t.k === 'stay' ? 'The beans are up. They are up to the roof, and have gone along the gutter, and one has come in at your window and taken hold of the lamp.' : t.k === 'own' ? `${t.name} is at the back door, with a basket, at the hour when she always comes. She has brought you beans. There are so many this year that the whole street has had them.` : `A sack has come, by a carter, from a town which you had to look for on a map. There is no letter. It is beans.`}\n\n${t.k === 'brother' ? `You had told ${t.name} that it would be the correct thing to go, and she went. At the bottom of the sack there is a paper after all, a small one. It says how long they want to be soaked. "He never would wait," it says.` : `There is something else. ${t.name} has gone rather pink. A man has asked for her, a widower, with a quarry; a decent sort of man. She is still a handsome woman, and has nobody to ask about it. "I know that it is not your affair," she says to you.`}`,
    opts: t.k === 'brother' ? [
      { say: 'Soak them all night, and write to tell her that you waited.', then: 'It is the start of quite a long correspondence. It is all about vegetables. She writes a very good letter, in a dry sort of way; and you wonder that you never once talked to her', g: { op: 14, stress: -3 }, k: 'soak' },
      { say: 'Plant some of them, against the south wall.', then: 'They come up like anything. At midsummer a bean comes in at the window and takes hold of your lamp', g: { op: 8, stress: -4 }, k: 'plant' },
      { say: 'Give them to the kitchen.', then: 'They are boiled for an hour, and they are like stones. "Somebody ought to have told us," says the cook', g: { stress: 2, op: -3 }, k: 'cook' },
    ] : [
      { say: 'Go and have a look at him, and his quarry.', then: 'He is as square as his own stone, and he has built a wall for her beans already, facing south, in case. You come home, and tell her so. She laughs, and cannot stop, and then she asks if you would walk with her to the door on the day', g: { op: 18, stress: -3, clients: 1 }, k: 'look' },
      { say: '"What would you say to me, if I asked you?"', then: '"I should say, is he kind to his mule," says she at once. She thinks. "He is," she says. It is all settled by the new moon, and you are left with a great many beans', g: { op: 14, stress: -1 }, k: 'mule' },
      { say: 'Say that you had thought that she would keep faith with the dead.', then: 'She looks at you as she used to when you were in the way, and she was new, and nobody had told her what to do with you. "I have kept it for a year," she says. "He never kept anything so long himself." She does not marry him. The beans are not put in again', g: { op: -16, dignitas: 1, stress: 3 }, k: 'faith' },
    ],
  }),
  sib: (t) => ({
    text: t.k === 'stay' ? `"You are being a fool," says ${t.name}. You had asked for it: you had said that it was to be told to you, and it has been, at dinner, on the stairs, and once through the door of the baths. This time it is about the lease.\n\n"He is flattering you, and you like it. You go like this." ${t.f ? 'She' : 'He'} does your face. There is somebody at the table, a guest, a consular; he is looking down into his soup with an expression of the purest joy.`
      : t.k === 'own' ? `${t.name} has brought you the figures. They have been done in red and black, and with little drawings. You had handed it over: the farm, the roof, whatever it was that nobody else wanted to see to. It is up by a fifth.\n\n"There is one thing," ${t.f ? 'she' : 'he'} says. "I did something in the spring that I did not tell you about. I sold the lower field. You would have said no. I got half as much again for it as it is worth, from a man who wanted the view." ${t.f ? 'She' : 'He'} has got hold of the edge of the desk.`
        : `You have not quarrelled, ${t.name} and you. You are both extremely polite. "After you." "No, please." It has been so since that night, and it has got into the servants, and they have begun to lay the two places at the two ends of the table.\n\nToday you came round a corner in the Forum, and there was ${t.name}, doing you, for some friends: the chin, and the hand, and "Get off the letters." It was very like. They all saw you at the same time.`,
    opts: t.k === 'stay' ? [
      { say: 'Do the face yourself.', then: 'The consular has to be hit on the back. You do not sign the lease. It comes out in the autumn that the man had sold the same shop to three other people, and had flattered them all', g: { op: 8, money: 150, stress: -5 }, k: 'face' },
      { say: 'Say: "Not in front of people."', then: `"You did not say that," says ${t.name}. "When we made the bargain." No, you did not. It is done in private after that. It is much worse in private`, g: { op: 2, dignitas: 1 }, k: 'private' },
      { say: 'Sign the lease.', then: 'You do it that very evening. It is quite the most expensive thing that you have ever done to show that you were not a fool', g: { op: -4, money: -250, stress: 3 }, k: 'sign' },
    ] : t.k === 'own' ? [
      { say: '"Good. What will you do with the money?"', then: `${t.name} lets go of the desk. It has been spent. It is a mill. You go out to look at it, and it goes round, and ${t.f ? 'she' : 'he'} shouts to you over the noise what every wheel is for`, g: { op: 14, money: 220, stress: -2 }, k: 'mill' },
      { say: 'Say that you must be told such things before.', then: '"Then you would have said no." You would have. You are told, from now on. You say no to four things, and by the end of the year you are sorry about three of them', g: { op: 0, money: 150, influence: 1 }, k: 'before' },
      { say: 'Take it back into your own hands.', then: 'You are given the tablets, all of them, in order, with the little drawings. They are quite easy to follow. By the next year there is nobody drawing anything', g: { op: -16, stress: 3, dignitas: 1 }, k: 'took' },
    ] : [
      { say: 'Say: "The hand is higher than that."', then: 'You show them. Nobody breathes. Then you do him: the desk, and the foot swinging. It is not kind, and it is dead right; and he, or she, or you, begins it, and you go home with your arms round each other\'s necks'.replace('he, or she, or you, begins it', `${t.f ? 'she' : 'he'} goes off like a kettle`).replace('Then you do him:', `Then you do ${t.f ? 'her' : 'him'}:`), g: { op: 20, stress: -6 }, k: 'hand' },
      { say: 'Walk past, as if you had not seen.', then: 'The places stay at the two ends of the table. It is a long one. It was made for fourteen', g: { op: -4, dignitas: 1, stress: 3 }, k: 'past' },
      { say: `Ask ${t.name} to come home, now, and have it out.`, then: 'It takes until midnight, and there is some crockery in it. It goes back a very long way; there is a wooden horse. In the morning somebody has laid the two places side by side', g: { op: 12, stress: 1, money: -12 }, k: 'out' },
    ],
  }),
  steward: (t) => ({
    text: t.k === 'stay' ? `${t.steward} has come to say that something is finished. He is dressed for it. He has put on the good tunic, and has combed what there is. "I have done it for as long as I was able," he says. "You said that I might." It is a strange thing to hear oneself thanked by a man who used to lift one on to a horse.\n\nHe only wants to know what he ought to do with his hands. He holds them out. "They get up in the morning," says ${t.steward}, "and they do not know that there is nothing to do."`
      : t.k === 'own' ? `The boy who does the lamps comes to you with a great secret. It is that ${t.steward} cannot see. "He has not been able to since the spring, sir. He knows it all by the feel. I read him the letters, and then he comes in and tells you what is in them." He has not slept over it, that is clear. "He said that he would box my ears if I told you. But he put the salt in the lamps last night."`
        : `You came home early, and found ${t.steward} in the passage with a cloth. He has a pension, and a room with some sun, and there is no reason for him to be polishing a door-handle. He put the cloth behind him. "It was just that I was passing," said the old man.\n\nIt seems that he has been passing since the winter. The maids knew of it. They leave the handles for him, and the bottom two steps, and nobody has liked to tell you.`,
    opts: [
      { say: 'Ask him to teach you how he remembers everybody\'s name.', then: 'It is done with the ears, he says. Nobody changes his ears. You sit in the sun, morning after morning, and he tells you the whole city, ear by ear, going back to the war', g: { influence: 3, stress: -3 }, k: 'ears' },
      { say: 'Tell him that a house needs somebody who is only there.', then: 'He turns it over. "To do what?" says he. To be asked. He has a chair by the door from then on; and there is a good deal that people will not say to you, and will say to a chair by the door', g: { clients: 2, stress: -2 }, k: 'chair' },
      { say: 'Send him down to the farm, to end his days in peace.', then: 'He thanks you. They write that he is very quiet. He goes round at night, they write, and tries all of the doors', g: { money: -30, stress: 4 }, k: 'farm' },
    ],
  }),
};
