// The plain cards of the political life, told by the people who are in them (R711): who brought the news of a purse, who
// painted the wall, what the witness did with his hands. The numbers and the choices are where they were
// (engine/rivalCands.ts, engine/events.ts). Every man named here is invented.

/** n: your rival; h: "the Cornelii"; v: who casts the votes; again: that house has backed him before; e: its head */
export interface Backing { n: string; h: string; v: string; again: boolean; e: string }
export const HOUSE_BACKS: ((b: Backing) => string)[] = [
  ({ n, h, v, again, e }) => `Your freedman Pinarius has run all the way up the hill, and has to sit down. "They have come out for him," he says. "${e} has. I saw it." He saw ${n} come down the Sacred Way with the head of ${h}, arm in arm, at the hour when everybody is there to see.${again ? ' It is the second time. They walked like that at his last canvass too.' : ''} The old man stopped at the fish stalls, bought a mullet, and gave it to ${n} to carry.\n\n"To carry," says Pinarius. "Like his own boy." The clients of ${h} in ${v} will know what to do about that.`,
  ({ n, h, v, again, e }) => `${e} is standing in the middle of the Forum with a slave who knows names. He is the head of ${h}, and he does not as a rule stand anywhere. Beside him is ${n}. Each man of ${v} who goes by has his hand taken by the one and put into the hand of the other.${again ? ' He did this for him once before, and it worked.' : ''}\n\nHe sees you. "Ah," he says. "You will not want to be introduced." He says it quite kindly.`,
  ({ n, h, v, again, e }) => `A butcher called Sulmo is a client of ${h}, and buys you a drink because he is ashamed. "We were all told this morning," he says. "In his hall. ${e} came out in his slippers and said the name, and said it again for the deaf ones." The name was ${n}.${again ? ' "Same as last time," says Sulmo. "He doesn\'t change, that one."' : ''}\n\nThere are two hundred of them in ${v}. "I'd sooner it was you," says Sulmo. "But he pays for my boy's school."`,
  ({ n, h, v, again, e }) => `${e} gave a dinner last night for the leading men of ${v}. You know, because the cook's brother works for you. There were peacocks. ${n} lay beside the host.${again ? ' He has lain there before.' : ''} When the lamps were lit ${e} put his own wreath on him, and nobody said anything about elections at all.\n\n"They all went home and told their wives," says the cook's brother. "So that's ${h} gone."`,
  ({ n, h, v, again, e }) => `They have carried down old ${e} in a chair. The head of ${h} is supposed to be dying, and has not been seen since the winter. He has them put him down at the foot of the Rostra beside ${n}, and he talks to anybody who will bend down.${again ? ' He got up from his bed for him last time as well.' : ''}\n\n"I knew his grandfather," he says. "A dreadful man. But he paid." It goes round ${v} in an hour, and people laugh, and they will vote for it.`,
];
/** w: the First Citizen as he is named, with his court */
export interface Word { n: string; v: string; again: boolean; name: string; of: string; door: string; favour: string; at: string; letters: string }
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
export const PALACE_BACKS: ((w: Word) => string)[] = [
  ({ n, v, again, of, door, favour }) => `There is a litter outside the house of ${n}, with eight men in yellow to carry it, and the whole street has come out to look. It belongs to a freedman of ${of}, the one who keeps ${door}. He has stayed for two hours. He ate an egg, they say.${again ? ' He came at the last canvass too, and ate nothing.' : ''}\n\nBy noon ${v} have heard about the egg. It means that ${favour} looks kindly on him.`,
  ({ n, v, again, name }) => `Somebody asked about ${n}, in passing, at the end of an audience. ${name} said that he had served well, and that he had known the father. Then he asked for his shoes.${again ? ` It is not the first time that ${name} has said it.` : ''}\n\nThat was all. The man who tells you has gone pale with the importance of it. "He need not have mentioned the father," he says. ${cap(v)} are repeating it to one another, and are arguing about the shoes.`,
  ({ n, v, again, of, at, letters }) => `${n} is in very good spirits this morning, and wants to tell you about the oysters. He dined ${at} last night.${again ? ' It was not for the first time.' : ''} There were eleven sorts of oyster. And who should be on the next cushion but the man who answers ${letters}, one of ${of} oldest people! "We talked about bees," says ${n}.\n\nBehind him ${v} have already begun to stand a little closer to him than they did.`,
  ({ n, v, again, name, of }) => `They are reading a letter aloud in the Forum, and there is no pushing. It is in ${of} name. It commends ${n} to ${v}, for his industry and his loyalty.${again ? ` ${cap(name)} has commended him once before, in the same words.` : ''} The herald is hoarse, and reads "industry" twice.\n\nAn old senator beside you listens with his hand behind his ear. "My son wants a province," he says to you when it is over, as if you had asked him.`,
];

/** Money in the canvass. `n`: your rival. The first is the plain one, for a scene queued without a line. */
export const PURSES: ((n: string) => string)[] = [
  (n) => `Your freedman Philo has been out all night, and smells of it. He was bought five dinners. "It is ${n}'s people," he says. "They're going tribe by tribe. A dinner here, a cloak there. And then they leave the rest with the divisores, the men who hand it round." He has kept count on his fingers, and holds them up.\n\nIt is against the law. Philo knows that it is. "It was good beef, though," he says.`,
  (n) => `A baker in the Subura has sent for you. He is frightened, and has shut up the shop to talk. There is a chest under his flour. ${n}'s man left it here on market day. It is for the baker's tribe, so much a head after the vote is counted, and he is to be the one who counts it out.\n\n"I never asked for it," he says. "What if they look in the flour?" He would like you to tell him what to do. He would like most of all to keep his share.`,
  (n) => `Two divisores are quarrelling in the street outside your door, at the tops of their voices, and one of them has the other by the ear. These are the men who pay out the money for a vote. ${n} has given the same tribe to both of them.\n\n"Forty a head!" shouts the one with the ear. "He told me forty!" The other was told thirty-five. People are coming out of the shops to hear, and to find out which tribe it is.`,
];
/** …and once the senators themselves choose. */
export const PURSES_HOUSE: ((n: string) => string)[] = [
  (n) => `Your freedman Philo has followed ${n}'s man since the lamps were lit. He went from one senator's house to the next, with a boy behind him carrying the bag. "He was in at the first for as long as it takes to say good evening," says Philo. "He was in at the fourth for an hour. That one wanted more."\n\nThe bag was full on the hill, and at the bottom of it the boy was swinging it round his head.`,
  (n) => `An old senator has asked you to sit with him in the sun. He is in some distress. "He has sent me a loan," he says. "${n} has. I never asked him for a loan. The man said that there was no hurry about paying it. He said that there was no hurry at all." He looks at his hands. "I have had the roof mended," he says.\n\nHe tells you who else has had a roof mended. It is a long list.`,
];

/** What he says of you, and who tells you. `st` begins with "that". */
export const STORIES: ((n: string, st: string) => string)[] = [
  (n, st) => `The barber stops with the razor under your chin. "It's nothing to do with me," he says. "I only shave people." Then he tells you. ${n} is going round saying ${st}. He says how sorry he is about it. He says that he never believed it himself.\n\nThe man on the next stool has stopped talking. He is looking at you sideways, to see if it could be true.`,
  (n, st) => `Two boys are sitting on the wall opposite your door, and they are singing. The tune is an old one. The words are new, and they say ${st}. When you come out they sing louder.\n\n"A man gave us an as each," says the bigger one, when you ask him. "He's with ${n}. We've got to do it till dinner." He is an honest boy. He asks if you would like the second verse.`,
  (n, st) => `Your client Blaesius has been fighting on your account. He has one sandal, and he is so angry that he begins in the middle. "So I said to him, you say that again! And he said it again!" It takes some time. He was in the cookshop. A man there was telling everybody ${st}. The man had it from ${n}, who tells it at dinners, and does your voice.\n\n"I hit him," says Blaesius. "But there were four others who'd heard it already."`,
  (n, st) => `The wife of a man you hardly know crosses the street to you, and takes both your hands. "I want you to know," she says, "that I do not believe it." You ask her what. She is very much upset. She had thought that you knew. ${n} told her husband, and her husband told the whole table, ${st}.\n\n"And I said, he has such a nice face," she says. People have begun to slow down as they pass.`,
];

/** The wall: G is "the Sempronii". */
export const WALLS: ((G: string) => string)[] = [
  (G) => `It is on the wall of the fish market, in red letters a foot high, and it rhymes. It begins with your grandfather. By the third line it has got to you, and what it says you do with your evenings would take a much younger man. There is a drawing.\n\nThe ${G} have paid for it. The painter has told everybody so, because they have not paid him all of it yet.`,
  (G) => `Your doorkeeper is on his knees in the street with a bucket. He has been scrubbing since before it was light, and has only made it bigger. It is a verse about you, and it is on your own front wall. "I can't read, sir," he says. "I didn't know which bits to do first."\n\nThere are nine more like it between here and the Forum. A slave of the ${G} was seen with red paint in his hair.`,
  (G) => `Everybody seems to be going to look at the back of the temple of Castor, so you go too. Somebody has written there what your family did in the last war, and where it was standing at the time. It is long. A schoolmaster is reading it out for those behind, and he stops to praise the metre.\n\nThen he sees you, and goes on in a smaller voice. It is the ${G} who had it done: they have not even troubled to say that it was not.`,
  (G) => `"Who is Tertulla?" says your cook. She has seen the name on a wall by the bakery, next to yours. You do not know any Tertulla. All Rome does, by now: there are verses about her, and you, and a mule. They are up in eleven streets. The ${G} bought the paint, and a poet.\n\nThe cook waits, with her arms folded. She has been with this house for a long time, and she would like to be told.`,
];
/** The man with the purse; m: the motion before the House. */
export const VOTE_PRICE: ((m: string) => string)[] = [
  (m) => `A freedman in a very clean tunic sits down across the table from you, and puts a purse on it, and moves the purse until it is quite straight. There are eight thousand denarii in it. He represents a senator, a friend, who would rather not be named. It concerns "${m}". The friend would be happier if you were to speak against it, and vote against it.\n\n"I counted it twice," he says. "I always do. I once left a man ten short, and I have never forgotten it."`,
  (m) => `The man has come in with the oil jars, by the kitchen, and he is sweating. He is somebody's freedman. He has never done this before. "It's eight thousand," he says, and he puts it into your hands, because he does not know where one puts it. "It's about '${m}'. You're to say you're against it. And vote against it." He thinks. "I wasn't to tell you who."\n\nHe looks at the door. He says that there was a dog.`,
  (m) => `"Let us not be children," says the freedman. He is richer than you are, and his rings click when he puts the purse down. "Eight thousand. My patron does not care for '${m}'. You get up, you say so, you vote so, and we never met." He has three more of these calls to make before dinner, and says so.\n\nHe has noticed the damp on your wall. He gives you the name of a good man for it.`,
];

/** What happens in court: b is whoever decides ("the judge", "a juror"). */
interface Side { won: ((b: string) => string)[]; lost: ((b: string) => string)[] }
export const COURT: Record<'own' | 'cross' | 'law' | 'heart', Side> = {
  own: {
    won: [
      (b) => `You call Attius, who makes tiles. He has washed. He tells it from the beginning, and leaves out nothing, and when they shout at him he waits for them to finish and goes on from the same word. You see ${b} lean forward to hear`,
      (b) => `Old Numisius cannot hear the questions, and has decided to answer them all the same. He tells what he saw, twice, very loud. Nobody can shake him, because he does not know that they are trying to. You see ${b} smile, and then write something down`,
      (b) => `Your witness is a small dealer in rope called Vibidius, and he is so frightened that he holds on to the rail. But he says it. "I was there," he says. "I wish I had not been." You see ${b} nod`,
    ],
    lost: [
      () => 'Attius the tile-maker was very good last night, in your study. Now he looks at all those faces, and says that it was raining. Then he says that it was dry. "Which was it?" says the other side. "Both," says Attius',
      () => 'Your best witness is called Numisius. He starts well. Then they ask him who bought him his new cloak, and he looks at you. He looks at you for a long time',
      () => 'Vibidius takes hold of the rail and opens his mouth, and nothing comes out. They give him water. He drinks all of it. "I don\'t remember," he says, and he bursts into tears',
    ],
  },
  cross: {
    won: [
      () => 'Their chief witness is a man called Canuleius, very sure of himself. You ask him where he was standing. You ask him which way he was looking. You ask him, in a friendly manner, how he saw it through the wall. "It is a low wall," he says, and the whole court laughs at him',
      () => 'You let Canuleius talk. He likes to talk. He says that he hardly knows the people who asked him to come, and then he tells a story about their dog. You wait until he has quite finished the story. "What is the dog\'s name?" you say. He tells you',
      () => 'He has learned it by heart, and you have noticed. You make him begin again from the middle. He cannot. He goes back to "On the third day before the Ides", like a boy at school, and somebody at the back says it with him',
    ],
    lost: [
      () => 'He is an old soldier called Canuleius, with one eye, and he takes everything that you throw at him. "I am only a plain man, sir," he says. "I don\'t know about long words." You hear yourself use another. There is hissing',
      () => 'You ask Canuleius if he was drunk. "Yes, sir," he says. "It was my daughter\'s wedding." He tells the court about the wedding. They like it very much. You sit down as soon as you can',
      () => 'You shout at him, and he starts to shake. He is about sixty, and he keeps a stall. "Leave the man alone!" says a woman in the crowd, and then a good many people say it',
    ],
  },
  law: {
    won: [
      (b) => `You give them the statute, and the case of the two brothers at Reate, and what was held in it. It takes a while. When you look up, ${b} is listening like a man who has been given a drink of water`,
      (b) => `There is one word in the law that everybody has read past. You read it out, and you stop. You see ${b} send for the text, and find the place with his finger, and look across at the other side`,
    ],
    lost: [
      (b) => `You are at the fourth precedent when you notice ${b}. He is asleep. He sleeps sitting quite upright, as people do who have had practice`,
      (b) => `"Yes," says somebody, when you come to the second clause. "Yes, yes." It is hot. You see ${b} look at the shadow on the pavement, and move his foot out of the sun`,
    ],
  },
  heart: {
    won: [
      () => 'You put down the notes. You tell them about the morning when it began, and what was on the table. You do not raise your voice until the end, and then you do. A big man with a porter\'s pad on his shoulder is crying, and does not know it, and the shout that goes up brings people out of the shops',
      () => 'There is a moment when you have them, and you feel it, like a boat when the rope is let go. You can make them laugh now, or stop breathing. You do both. A woman whom you have never seen holds on to your sleeve afterwards and will not give it back',
    ],
    lost: [
      () => 'You lift both your arms to heaven, and a fold of the toga comes down over your face. "Peekaboo!" says a voice. You go on. But for the rest of the speech they are waiting for it to happen again',
      () => 'You stop, so that they may weep. It is a long stop. "Is he ill?" somebody says. It is meant kindly, and it is worse than a jeer. You lose your place, and you find another one, further on',
    ],
  },
};
