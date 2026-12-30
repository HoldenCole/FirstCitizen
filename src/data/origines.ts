// Where a man was born (R870): the towns he may choose from, what is thought of their people in Rome, the first time that
// somebody asks him where he is from, and what history did to the place. The rules are engine/origo.ts, the page ui/patria.tsx,
// and the days that came to each town data/patriaDays.ts.
//
// - A man had two homelands, Cicero says, the town of his birth and the city that made him a citizen: On the Laws 2.5.
// - Accents were laughed at: Livy's Patavinity (Quintilian 1.5.56), Hadrian reading in the Senate (Historia Augusta, Hadrian 3.1),
//   the something foreign about the poets of Corduba (Cicero, For Archias 26). Cicero himself was called a lodger in the city
//   (Sallust, Catiline 31.7).
// - A man gave his town a library, a schoolmaster, baths (Pliny, Letters 1.8, 4.13, 5.7); towns voted bronze tablets to patrons.
import type { Pick as Choice } from '../engine/scenae';
import type { Background, StatKey } from '../engine/types';

/** A choice that also moves what his own town thinks of him. */
export type HomePick = Choice & { home?: number; up?: StatKey };
export interface HomeBeat { text: string; opts: HomePick[] }

export interface Patria {
  id: string;
  name: string;
  /** one line for the map */
  where: string;
  /** 'city' for Rome itself, else in Italy or over the sea */
  kind: 'city' | 'italy' | 'province';
  prov: string;
  lon: number; lat: number;
  /** the starting years in which a man may have been born there */
  years: [number, number][];
  /** the town's citizens were allies and no Romans until 89 BC: before that only an ally or a slave comes from there */
  allied?: true;
  say: string;
  /** what the place teaches: two abilities; the first counts double from over the sea */
  up: [StatKey, StatKey];
  /** what Rome says of its people, after "They say that " */
  known: string;
  /** what he finds when he goes back, in turn */
  visits: [string, string, string];
  /** the first time it comes up in Rome */
  first: { title: string; beat: HomeBeat };
  /** before this year the scene is that of another town, which would have gone the same way here */
  before?: [number, string];
}

const NOW = 476;
export const PATRIAE: Patria[] = [
  { id: 'roma', name: 'Rome', where: 'The city itself, and the farms you can see from its walls', kind: 'city', prov: 'italia', lon: 12.48, lat: 41.89, years: [[-300, NOW]], up: ['oratory', 'intrigue'],
    say: 'You were born inside the walls, or near enough to hear the noise. Nobody will ever ask you where you are from. Nobody from anywhere else will come and vote for you because of it.',
    known: 'a man of Rome is from Rome', visits: ['', '', ''], first: { title: '', beat: { text: '', opts: [] } } },
  { id: 'arpinum', name: 'Arpinum', where: 'A hill town, three days down the road', kind: 'italy', prov: 'italia', lon: 13.61, lat: 41.65, years: [[-300, NOW]], up: ['oratory', 'martial'],
    say: 'Walls that giants built, two cold rivers and a great many stubborn people. They send Rome soldiers and talkers, and are surprised each time that Rome wants more.',
    known: 'men from Arpinum are stubborn, and count their change',
    visits: ['The road goes up for the last hour, and you had forgotten how much. Everybody has a question, and nobody waits for the answer', 'The cold river is as cold as it was. You stay in for a count of ten, with nine old men looking on', 'They have kept your seat in the council, with your cushion on it. A cat has had the use of it'],
    first: { title: 'A Lodger in the City', beat: { text: 'It is a very good dinner. The man across from you has eleven generations in the wall behind him, and he has asked where your people are from. You tell him.\n\n"Ah," says he. "Then you are staying in Rome." He says it kindly. He asks if you have found somewhere to stay.', opts: [
      { say: 'Say that Rome sends to Arpinum when it is frightened.', then: 'There is a short silence. Then an old soldier at the far end begins to beat on the table with his cup, slowly, and goes on for rather a long time', g: { dignitas: 2, popularity: 2, influence: -1 }, home: 4 },
      { say: 'Say yes, on the Esquiline, and that the roof leaks.', then: 'He laughs until he has to be thumped. You are asked again, and a third time. He tells everybody about the roof', g: { influence: 3, stress: 2 } },
      { say: 'Eat your fish.', then: 'It is excellent fish. You go home and walk about your room until the lamp is out', g: { stress: 4 }, up: 'oratory' }] } } },
  { id: 'capua', name: 'Capua', where: 'The second city of Italy, and it knows it', kind: 'italy', prov: 'italia', lon: 14.21, lat: 41.11, years: [[-300, -211]], up: ['stewardship', 'oratory'],
    say: 'Black soil, three harvests a year, and a street that sells nothing but perfume. Capua is as big as Rome and much more comfortable. Half of its great families have Roman wives.',
    known: 'a Capuan puts on scent to go to war',
    visits: ['There is a new street, and it sells sandals. Nobody here can understand how you bear it in Rome, with the food', 'You are given a dinner of nineteen dishes. A cousin asks you, over the sixteenth, what Rome really thinks of them', 'The whole town smells of roses, and of what is in the gutter under the roses. You had missed both'],
    first: { title: 'Perfume', beat: { text: 'The barber near the Forum holds the towel under his nose, and then holds it out to the next man. "Capua," says he. They all lean in. "Seplasia Street. The third shop."\n\nIt is the fourth. The whole bench is waiting to see what you will do.', opts: [
      { say: 'Tell them that it is the fourth shop, and what the third puts in it.', then: 'It is lard. Two of them get up and go home. By evening you are the man to ask about such things, and a senator\'s wife has sent a slave', g: { influence: 2, money: 60 }, home: 3 },
      { say: 'Have it washed off, there and then, in cold water.', then: 'He does it with a bucket. They cheer. You smell of nothing at all for a week, and your mother asks if you are ill', g: { popularity: 2, stress: 2 } }] } } },
  { id: 'puteoli', name: 'Puteoli', where: 'The harbour where the East comes ashore', kind: 'italy', prov: 'italia', lon: 14.12, lat: 40.83, years: [[-194, 476]], up: ['stewardship', 'intrigue'],
    say: 'The corn ships put in here, and everything else that floats. By six you could swear in five languages, and knew the price of a sack in all of them. The ground is hot, and sometimes it moves.',
    known: 'a man from Puteoli has something to sell you',
    visits: ['The mole has been mended, and there is a new god in a new temple at the end of it, with a dog\'s head', 'You stand on the quay and guess what is in the ships by the smell. You are right eleven times out of twelve. The twelfth is an elephant', 'The ground has come up by a foot since you were here. They have moved the fish market, and nobody speaks of it'],
    first: { title: 'What It Really Costs', beat: { text: 'A friend has bought a carpet. It is from Babylon, he says, and he tells you what he gave for it. Everybody says how fine it is.\n\nYou grew up on the quay where they come in. It is from Tarentum, and the last man who tried to sell it to you wanted a ninth of that.', opts: [
      { say: 'Tell him, quietly, afterwards.', then: 'He goes back with four friends and a lawyer. He sends you half of what he recovers, and after that he does not buy so much as an onion without you', g: { money: 250, influence: 2 } },
      { say: 'Say that you have never seen one like it.', then: 'It is true, in its way. He is so pleased that he has it carried to your house, to live with for a month. The dog will not lie on it', g: { influence: 1, stress: -2 }, up: 'intrigue' }] } } },
  { id: 'pompeii', name: 'Pompeii', where: 'A wine town under a green mountain', kind: 'italy', prov: 'italia', lon: 14.49, lat: 40.75, years: [[-80, 78]], up: ['stewardship', 'oratory'],
    say: 'Vines right up to the top of the mountain, a theatre and a half, and something written on every wall. In an election they paint the whole town. You learned to read from it.',
    known: 'in Pompeii even the laundrymen have a candidate',
    visits: ['Your name is on a wall by the Stabian Gate. Somebody has written under it. Somebody else has answered him', 'The vintage is in. You are given a cup from every vineyard on the south side of the mountain, and are helped home', 'They are painting the wall of the big hall again. The painter wants to put you in it, as a satyr'],
    first: { title: 'The Writing on the Wall', beat: { text: 'You are standing in front of a wall in the Subura, reading it. You always do. It says that somebody loves somebody, that the wine is bad next door, and that the bath-keepers want Holconius.\n\nA man has stopped beside you. He is standing for aedile, he says, and he cannot make people look at his notices.', opts: [
      { say: 'Tell him: higher, redder, and leave out the adjectives.', then: 'He has forty of them up by morning, red as a butcher. He gets in, by nine votes, and is quite sure which nine', g: { influence: 3 }, home: 2 },
      { say: 'Offer to write them yourself, for a price.', then: 'You are up on a ladder half the night, with a boy to hold the lamp. You have not been so happy since you came to Rome', g: { money: 120, stress: -4 }, up: 'oratory' }] } } },
  { id: 'bovianum', name: 'Bovianum', where: 'High in the Samnite mountains', kind: 'italy', prov: 'italia', lon: 14.47, lat: 41.48, years: [[-300, NOW]], allied: true, up: ['martial', 'intrigue'],
    say: 'Snow until April, sheep, wolves, and a long memory. Your people fought Rome for fifty years and beat it more than once. They still tell it as if it had been last week.',
    known: 'a Samnite never forgives, and never washes',
    visits: ['It has snowed. They have killed a sheep for you, and your great-uncle is telling the one about the Caudine Forks. He does all the voices', 'You are taken to see the wolf that they caught. It is a very old wolf. It looks at you as your great-uncle does', 'You had thought that you had lost your accent. By the second evening nobody could tell you from the shepherd'],
    first: { title: 'The Caudine Forks', beat: { text: 'It is a schoolmaster\'s party. He has got on to old wars, and the Samnites, who once caught a Roman army in a valley and made every man of it creep out under a spear. "Of course," says he, "such people have no history of their own."\n\nThe man who thought of the spear had your mother\'s family name.', opts: [
      { say: 'Tell them how your people tell it.', then: 'You do all the voices. When you have done, nobody has touched the nuts. The schoolmaster asks if you would come and say it again, slowly, while he writes', g: { dignitas: 2, popularity: 1 }, home: 5 },
      { say: 'Ask him to show how low the spear was.', then: 'He bends down, to be obliging. He has got quite a long way before he understands. It is told against him for ten years', g: { popularity: 3, influence: -2 } },
      { say: 'Say nothing, and remember his name.', then: 'You are a Samnite, after all', g: { stress: 1 }, up: 'intrigue' }] } } },
  { id: 'arretium', name: 'Arretium', where: 'Etruscan country: potters, smiths, old gods', kind: 'italy', prov: 'italia', lon: 11.88, lat: 43.46, years: [[-300, NOW]], allied: true, up: ['learning', 'stewardship'],
    say: 'Your people were reading the sky when Rome was a ford with some huts. They cast bronze and turn pots for half of Italy, and a few of the old men can still talk to the lightning.',
    known: 'an Etruscan is fat, and can see how you will die',
    visits: ['The kilns are lit, forty of them, and the evening is red on one side. They give you a cup with your own name on the bottom', 'The old man who reads the lightning is still alive. He looks at you, and then he looks at the sky, and says that it will keep', 'You go down with a lamp to see the family. They are lying on their stone couches, holding their stone cups, and seem pleased about something'],
    first: { title: 'Can You Really Tell?', beat: { text: 'Somebody has found out where you are from. She is a senator\'s wife, and she has brought a liver. It is in a napkin. "You people can tell," says she. "Is he going to change his will?"\n\nYou were taught a little, by your grandfather, on wet afternoons. It is a perfectly ordinary liver.', opts: [
      { say: 'Turn it round twice, and say "Not before the figs."', then: 'He changes it in September. You could not walk down that street for a year without somebody opening a napkin', g: { influence: 4, stress: 3 }, home: 2 },
      { say: 'Tell her that it is a sheep\'s, and that it was a healthy one.', then: 'She is not quite sure that it is not a prophecy. She sends you a very fine cup, made in Arretium', g: { dignitas: 1, stress: -2 } }] } } },
  { id: 'tarentum', name: 'Tarentum', where: 'Greeks in the heel of Italy', kind: 'italy', prov: 'italia', lon: 17.24, lat: 40.47, years: [[-272, NOW]], allied: true, up: ['learning', 'intrigue'],
    say: 'A Greek city with a Greek theatre and more holidays in the year than days. They once laughed at a Roman envoy\'s Greek, and one of them spoiled his toga. It cost them a war. They still think that it was funny.',
    known: 'a Tarentine is always at the theatre, whatever is on fire',
    visits: ['They have a holiday. You ask what it is for, and are taken to see a man who may know', 'You are asked to say something in Greek. They listen with their heads on one side, and are very kind about it', 'The oysters are what they were. So is your uncle, who has been about to begin work since you were four'],
    first: { title: 'The Envoy\'s Toga', beat: { text: 'You have been introduced to an old senator, and he has heard the word Tarentum. He looks at you, and then he takes two careful steps back and gathers up his toga in both hands.\n\nIt was a very long time ago. He has waited all of his life to do it.', opts: [
      { say: 'Look about for a bucket.', then: 'He is enchanted. He presents you to everybody that morning as "the Tarentine, but quite dry", and it is worth more to you than a letter from the consul', g: { influence: 4 } },
      { say: 'Correct his Greek.', then: 'He had not said anything in Greek. You make him say something. He goes home and tells his wife that they have not changed at all', g: { dignitas: 1, stress: -4, influence: -1 }, home: 4 }] } } },
  { id: 'mediolanum', name: 'Mediolanum', where: 'The great plain under the Alps', kind: 'italy', prov: 'gallia_cisalpina', lon: 9.19, lat: 45.46, years: [[-89, NOW]], before: [-46, 'narbo'], up: ['stewardship', 'martial'],
    say: 'Fog, pigs, and wool, and the snow at the end of every street. Your grandfather\'s father spoke Gaulish and wore trousers. Your father wore a toga, to the end, in all that mud.',
    known: 'they still wear trousers up there, when nobody is looking',
    visits: ['There is fog. You find the house by the smell of the pigs, and are kissed by several people whom you never do see', 'They have a new gate, and it is higher than the one at Comum. You are walked through it twice', 'It clears in the night. In the morning the mountains are standing at the end of the street, all of them, as if they had come to see you'],
    first: { title: 'Trousers', beat: { text: 'There is a song about it. It is sung in the baths, by six young men with their feet in the water, and it is about Gauls who come to Rome, and take off their trousers, and put on the broad stripe, and cannot find the Senate House.\n\nThey have got to the second verse before one of them sees you.', opts: [
      { say: 'Join in. You know the third verse.', then: 'There is no third verse. You make one up, and it is about them. It is all over the city by the Kalends, and yours is the one that lasts', g: { popularity: 4, stress: -3 } },
      { say: 'Ask them the way to the Senate House.', then: 'They show you, all six, pointing six ways. "Thank you," you say. "I shall be needing it"', g: { dignitas: 2 }, home: 3 }] } } },
  { id: 'syracusae', name: 'Syracuse', where: 'The old queen of Sicily', kind: 'province', prov: 'sicilia', lon: 15.29, lat: 37.07, years: [[-210, NOW]], up: ['learning', 'stewardship'],
    say: 'It was the greatest city of the Greeks, and Rome has most of its statues. You swam in the harbour where the Athenians drowned, and did sums in the sand, because in Syracuse everybody\'s child does.',
    known: 'a Sicilian will joke while you are robbing him',
    visits: ['They show you the empty places on the walls, one after another, and tell you which house in Rome has what was there', 'You find the tomb of Archimedes under the brambles. Then you find another one. They show it to every visitor, says your cousin, and there are four', 'You swim out to the island, as you used to. It is farther than it was'],
    first: { title: 'Your Own Statue', beat: { text: 'You know her. She is in the garden of a man who has asked you to dinner: marble, a little under life, with her hand up to her hair. She stood in the square at Syracuse, by the fountain. Your nurse used to say good morning to her.\n\n"Greek," says your host. "My grandfather picked it up."', opts: [
      { say: 'Say good morning to her.', then: 'You say it in Greek, as your nurse did. He asks what that was, and you tell him. He is quiet through the eggs. There is a cloth over her the next time, and he has begun to talk of sending her back', g: { dignitas: 1, stress: -3 }, home: 6 },
      { say: 'Tell him what she would fetch.', then: 'He had no idea. He has her moved indoors, and gives you a commission on the next three', g: { money: 400, stress: 3 }, home: -4 }] } } },
  { id: 'utica', name: 'Utica', where: 'Rome\'s own harbour in Africa', kind: 'province', prov: 'africa', lon: 10.06, lat: 37.06, years: [[-146, -14]], up: ['stewardship', 'intrigue'],
    say: 'You could see where Carthage had been from the roof. Utica had chosen the right side in time, and got the land for it. There were three hundred Roman bankers in the town, and all of them were careful.',
    known: 'a man from Utica changed sides once, and looks as if he could again',
    visits: ['The three hundred are at breakfast. It is explained to you, in low voices, which way they think that things will go', 'You go up on the roof. There is grass where Carthage was, and a man with goats. He charges to look at it', 'The figs are ripe. It takes three days by sea to get one to Rome, as Cato showed the Senate, and they do not travel well'],
    first: { title: 'Three Days From Here', beat: { text: 'An old man stops you on the Capitol steps. His father was at the siege, he says, and he hears that you are from over there. "Is it still flat?" says he.\n\nHe does not mean the country. In that house nothing else was ever talked about at dinner.', opts: [
      { say: 'Tell him about the grass, and the goats.', then: '"Goats," he says. He thinks that he would have liked to see the goats. He asks you to come again, and he has many friends', g: { influence: 3, stress: -2 } },
      { say: 'Tell him that you could still smell it, after rain.', then: 'It is not true. He nods. "I said so," says he. "I said so to my wife"', g: { stress: 2 }, up: 'intrigue' }] } } },
  { id: 'carthago', name: 'Carthage', where: 'The loudest city of the West', kind: 'province', prov: 'africa', lon: 10.32, lat: 36.85, years: [[-28, 430]], up: ['oratory', 'stewardship'],
    say: 'Rome pulled it down, and then was sorry, and built it again twice the size. Corn, purple, lawyers and heat. Your grandmother talked to you in Punic, and only when nobody was there.',
    known: 'Africa is the nurse of advocates, and it is why they shout',
    visits: ['It is so hot that the lawyers have moved into the sea. They are up to their necks, and still at it', 'Your grandmother\'s house has been sold. The new people have kept the sign of the hand over the door. They ask you what it means, and you say that you have no idea', 'You go to the theatre, and the whole house talks, all through. In Rome they are silent at the good parts. You had forgotten that you hated that'],
    first: { title: 'S and Sh', beat: { text: 'You have said "Senate". Two boys behind you have said it as well, with a good deal of sh in it, and somebody has laughed. You have been careful with that letter for four years.\n\nThe man whom you were talking to looks at his feet. He is waiting for you to go on.', opts: [
      { say: 'Go on, and put in all of them.', then: 'You give them the shentence again, and the Shenate, and shix hundred shenators. By the end the boys have run out of breath, and the man is wiping his eyes. He asks you to speak for him on the Ides', g: { popularity: 3, influence: 1 }, home: 3 },
      { say: 'Find words that have none.', then: 'It is surprising how much can be done. You get to the end of the matter without one, like a man crossing a river on stones, and nobody but you has seen it', g: { stress: 4 }, up: 'oratory' }] } } },
  { id: 'italica', name: 'Italica', where: 'Scipio\'s old soldiers, in the far West', kind: 'province', prov: 'hispania_ulterior', lon: -6.04, lat: 37.44, years: [[-206, NOW]], up: ['martial', 'stewardship'],
    say: 'Scipio left his wounded here, by the slow brown river, and they married. That was your family. They have oil, horses and very old-fashioned Latin, and they stand up when a soldier goes by.',
    known: 'a Spaniard speaks Latin as if he had it from his great-grandfather, and he has',
    visits: ['They still have the review on the old man\'s birthday, on horses, with the names read out. You answer for yours', 'It has not rained since you left. The oil is very good for it, says your uncle, and there has never been a year in which he did not say so', 'A boy has walked in from the hills to ask you if there is really a sea in Rome that they fill and empty'],
    first: { title: 'A Word of Your Grandfather\'s', beat: { text: 'You have used a word. It is what your father called a bucket, and his father, and the whole of the river country. In Rome, it seems, nobody has called it that since the war with Hannibal.\n\nThey are asking you to say some more. One of them has got out his tablets.', opts: [
      { say: 'Say some more.', then: 'He is writing a book about old words. You are in it eleven times, as "a man from Spain". He takes you about with him all winter to houses where they serve things in jelly', g: { influence: 3 }, home: 3 },
      { say: 'Say that it was good enough for Scipio.', then: 'Nobody can find anything to say to that, in any kind of Latin', g: { dignitas: 2, stress: -2 } }] } } },
  { id: 'tarraco', name: 'Tarraco', where: 'The rock where the legions land', kind: 'province', prov: 'hispania_citerior', lon: 1.25, lat: 41.12, years: [[-197, NOW]], up: ['martial', 'oratory'],
    say: 'Every army that ever went to Spain came up from that harbour, under your window. You could tell a legion by its songs before you could read. Some of the songs you ought not to have known.',
    known: 'at Tarraco the wind has blown all the sense out of them',
    visits: ['The wind is up. It is always up. You hold your hat on with one hand and are embraced with the other', 'They have a new crane on the harbour, and stand about and advise it. You are asked for your opinion, as a man from Rome', 'A legion is landing. You stand on the wall with the small boys, and find that you still know all the words'],
    first: { title: 'All the Words', beat: { text: 'Some veterans are drinking under the arches. They have got to the ninth verse of a song, and cannot remember how it goes on. There is a tenth. It is about a general, his mule and the general\'s wife.\n\nYou are in a clean toga, with two men of good family. You learned it when you were five.', opts: [
      { say: 'Give them the tenth.', then: 'There is a roar that stops the traffic. The two men of good family have gone on ahead. There are forty others who will not forget your face', g: { popularity: 4, influence: -1, clients: 2 } },
      { say: 'Hum it, going by.', then: 'Every head comes round. You do not look back. "He knows," you hear, behind you. "Did you see? He knows"', g: { popularity: 1, stress: -3 }, home: 2 }] } } },
  { id: 'narbo', name: 'Narbo', where: 'Rome\'s first colony beyond the Alps', kind: 'province', prov: 'gallia_transalpina', lon: 3.0, lat: 43.18, years: [[-118, -30]], up: ['stewardship', 'martial'],
    say: 'A watch-tower, Cicero calls it, set up against the Gauls. It was more of a wine shop. You grew up behind the counter of a war, selling to both sides, and one jar bought a slave.',
    known: 'at Narbo they would sell you your own horse',
    visits: ['Prices are up. It is the first thing that anybody says to you, and the second', 'Some Gauls have come in for wine, very tall, with a great deal of gold on them. They shake your hand, and ask after your mother by name', 'The new wall is not finished. There was a discussion about who should pay for it. That was six years ago'],
    first: { title: 'What Are They Like?', beat: { text: 'It is Gauls that they want to hear about. Is it so that they burn people in baskets? Is it so that they are eight feet high? Have you seen one?\n\nYou have sold wine to them since you could lift the jar. The tallest had a wife who hit him, and he cried at songs.', opts: [
      { say: 'Tell them about the one who cried.', then: 'Nobody is much pleased. But an officer who is going out there takes you aside, and asks you a great many questions, and writes down all of the answers', g: { influence: 3 }, home: 2 },
      { say: 'Tell them nine feet.', then: 'You are asked to dinner on the strength of it until the spring. By then it is ten feet, and he has eaten a tribune', g: { popularity: 3, dignitas: -1 } }] } } },
  { id: 'lugdunum', name: 'Lugdunum', where: 'Where the two rivers of Gaul meet', kind: 'province', prov: 'gallia_transalpina', lon: 4.83, lat: 45.76, years: [[-43, NOW]], before: [40, 'narbo'], up: ['stewardship', 'oratory'],
    say: 'Sixty peoples of Gaul send a priest here every August, to Caesar\'s altar, and every one of them makes a speech. You learned to talk by shouting across two rivers.',
    known: 'a Gaul can do two things, fight and talk, and will not leave off either',
    visits: ['It is August, and all of Gaul is here, and nobody has slept. You are asked to settle who shall speak first. It takes until the evening', 'You stand where the rivers meet. One of them is quick and one is slow, and you can see the line between them, quite a long way down', 'The hill is all scaffolding. They are putting water on the top of it, up a pipe, from the far side of a valley. Nobody can tell you how'],
    first: { title: 'In the River', beat: { text: 'There is a contest of speaking, at a rich man\'s house, with a silver cup for it. You have come third. The master of the house comes over to say that it was very good, really, for a man from Gaul.\n\nCaesar Gaius set up a contest at Lugdunum. There, by this time, the third man would have been in the river.', opts: [
      { say: 'Tell them how it is done at Lugdunum.', then: 'There is a fish pond. By midnight four of them have been in it, and one is a praetor. You are asked for every contest in the city after that, to see that it is done properly', g: { popularity: 3, stress: -4 }, home: 3 },
      { say: 'Come first next time.', then: 'You are up before light, all that winter, shouting at the river. It is only the Tiber, but it does', g: { stress: 4 }, up: 'oratory' }] } } },
  { id: 'colonia', name: 'Colonia Agrippina', where: 'On the Rhine, with Germany across the water', kind: 'province', prov: 'gallia_transalpina', lon: 6.96, lat: 50.94, years: [[50, 400]], up: ['martial', 'intrigue'],
    say: 'An empress was born here and gave the town her name. On your side there were baths. On the other there were trees, and people in them. Your mother\'s cousins came over on market days with amber and feathers.',
    known: 'on the Rhine they are half German, and nobody will say which half',
    visits: ['The river is frozen. Everybody stands on the wall and looks across. On the other side they are doing the same', 'Your cousins have come over for the market. They have a tooth for you, from something large', 'They are putting up a new wall on the river side. The old men say that it will not last twenty years. There are four other walls under it that they said it of'],
    first: { title: 'Which Half', beat: { text: 'The lady has heard where you are from. It is about hair. She wants the yellow kind, from across the river; they cut it off the prisoners up there, she says, and she has had two heads of it made up, but it does not keep.\n\nShe asks if you know anybody.', opts: [
      { say: 'Write to your cousins.', then: 'It comes in a sack. It is your cousins\' own, they were glad of the money, and it will grow. You see all three of them at the theatre, on her', g: { money: 500, dignitas: -1 } },
      { say: 'Tell her whose it was, the last one.', then: 'You make him up, down to his dog. She wears her own hair now, and it has come to be the fashion', g: { dignitas: 1, popularity: 1 }, home: 2 }] } } },
  { id: 'londinium', name: 'Londinium', where: 'The last port on the map', kind: 'province', prov: 'britannia', lon: -0.09, lat: 51.51, years: [[80, 400]], up: ['stewardship', 'martial'],
    say: 'Rain, oysters, and a river that runs both ways. A queen burned the town to the ground, before you were born, and it was open for business again within the year. It is that sort of place.',
    known: 'in Britain they are blue, and it is not all paint',
    visits: ['It is raining. "You have brought the good weather," says everybody, and they mean it', 'You dig in the yard for a drain, and an arm down there is a layer of something red. That is her, says your uncle. That is the queen. He puts the earth back quite gently', 'The river is going the wrong way, as it does twice a day. You had tried to explain that to people in Rome, and had given up'],
    first: { title: 'The Tide', beat: { text: 'You have told them that at home the river turns round and runs uphill, twice every day. There are nine people in the room, and one is a philosopher. Nobody has said that you are lying.\n\n"And it is the moon that does it?" says the philosopher, very politely.', opts: [
      { say: 'Offer to bet him on it.', then: 'He takes it. A tribune is found who has been there, and is stood on a chair. The philosopher pays up, and spends a year on the matter, and has a theory', g: { money: 300, influence: 1 }, home: 2 },
      { say: 'Say that the people there are also blue.', then: 'That, they believe', g: { stress: -4, popularity: 1 } }] } } },
  { id: 'athenae', name: 'Athens', where: 'The school of the whole world', kind: 'province', prov: 'macedonia', lon: 23.72, lat: 37.98, years: [[-146, NOW]], up: ['learning', 'oratory'],
    say: 'Your father had settled there, as Romans do who can afford to. You were taught your letters by a man who had been taught by a man who had been taught by somebody. You played at knucklebones on the steps of the Parthenon.',
    known: 'a man brought up at Athens can prove that he does not owe you money',
    visits: ['There are nine philosophers in the square, and eleven people listening. You sit down. Somebody has changed his mind since last time, and there is great excitement', 'You are up on the rock when the light goes. You had meant to do some business', 'They have given you a crown of olive for being from here, and a bill for the crown'],
    first: { title: 'The Little Greek', beat: { text: '"Graeculus," somebody has said. Little Greek. It is not quite said to you. You had only asked what he meant by justice.\n\nIn Rome it is a thing that you say of a cook, or a tutor, or a man who has been to Athens and brought it back with him.', opts: [
      { say: 'Ask him what he means by little.', then: 'It takes you about as long as it takes to walk to the Forum. At the end he has agreed that he himself is one', g: { dignitas: 1, influence: 1, stress: -3 }, home: 2 },
      { say: 'Talk about drains for a month.', then: 'It is a good deal more interesting than you had thought. By the end of it you are known for a sound man', g: { popularity: 3, stress: 3 }, up: 'stewardship' }] } } },
  { id: 'ephesus', name: 'Ephesus', where: 'The richest harbour of Asia', kind: 'province', prov: 'asia', lon: 27.34, lat: 37.94, years: [[-128, NOW]], up: ['stewardship', 'learning'],
    say: 'The temple of Artemis is one of the seven wonders, and it is also the bank. There was a Roman in every street, lending money. You were taught to be polite, and to know where the door was.',
    known: 'anybody from Asia is soft, and has more money than he says',
    visits: ['The harbour is silting up. They are going to do something about it. They were going to do something about it when your father was a boy', 'You go to pay your respects to the goddess, and your interest', 'A silversmith has a little temple for you, and will not hear of your paying. Then he tells you what it costs'],
    first: { title: 'The Banker\'s Son', beat: { text: 'A man of very good family has walked you round the portico twice. He admires Asia. He has always admired it. He comes to the thing by the third time round: he is a little short, until the Ides, and he had thought that somebody from out there might know of somebody.\n\nEverybody from out there is supposed to be made of money.', opts: [
      { say: 'Lend him three hundred, and write it down.', then: 'He is back on the Ides, to the hour, very stiff. He had not supposed that you would write it down. After that he tells everybody that you are a man of business', g: { influence: 3, money: 20 } },
      { say: 'Say that you had been about to ask him.', then: 'He laughs, and it is real. He takes you to the baths, and knows everybody there, and owes most of them something', g: { influence: 2, stress: -2 } }] } } },
  { id: 'antiochia', name: 'Antioch', where: 'The capital of the East, and of gossip', kind: 'province', prov: 'syria', lon: 36.16, lat: 36.2, years: [[-20, NOW]], up: ['intrigue', 'learning'],
    say: 'Two miles of colonnade, and half a million people awake under it all night. They give every emperor a nickname within a week, and it is always the right one. They are not to be told a thing if it is secret.',
    known: 'the river of Antioch runs into the Tiber, and brings the flute-girls with it',
    visits: ['You have been in the city for an hour, and everybody has heard what you are here for. It is news to you', 'They have a nickname for you as well. Your cousin will not tell you what it is. He has to go out of the room', 'You drive out to the laurel groves, with the whole of the town, and nobody comes home till it is light'],
    first: { title: 'The Nickname', beat: { text: 'They have been trying for an hour to find a name for the new prefect. "The Goose," says one. "The Pillar." It is painful to hear. He is a long, sad man who walks with his hands held out from his sides.\n\nAt Antioch he would have had one before he was off the ship.', opts: [
      { say: 'Say it.', then: 'It is "the Laundry". There is a moment of perfect silence, and then somebody has to be helped off his couch. It is on the walls by morning. He never does find out who it was', g: { popularity: 4, influence: 1, stress: 1 }, home: 2 },
      { say: 'Say it to him.', then: 'He looks down at his hands for some time. "Yes," he says. "I see it." Nobody has told him the truth since he was made prefect, and he asks for you by name after that', g: { influence: 4 }, up: 'intrigue' }] } } },
  { id: 'alexandria', name: 'Alexandria', where: 'The lighthouse, the library and the mob', kind: 'province', prov: 'aegyptus', lon: 29.9, lat: 31.2, years: [[-30, NOW]], up: ['learning', 'intrigue'],
    say: 'Nobody there is from there, and everybody is proud of it. You could see the light from your bed. Every book in the world was at the end of your street, and every kind of riot at the other end.',
    known: 'an Alexandrian will start a riot over a cat',
    visits: ['There has been a riot. It was about a horse, or God, says your aunt. She has kept you some of the fish', 'The light is burning. You see it a whole night before you see the land, and you sit on the deck and watch it, like all of the others', 'You ask at the library for the book that you had been in the middle of. They have it. They have your place marked'],
    first: { title: 'The Book', beat: { text: 'A great man has shown you his library. There are four hundred rolls in it, in cedar boxes, and he waits for you to say something. You have grown up at the other end of a street from all the rest.\n\nAnd there is one in his third box, the Sappho, that has a stamp on it, with a ship. That means that somebody has never brought it back.', opts: [
      { say: 'Say that you have never seen the like.', then: 'It is true of the boxes. You are told to come and read whenever you please, and the porter knows your name', g: { influence: 3 }, up: 'learning' },
      { say: 'Ask him how much he thinks that the fine is.', then: 'He goes the colour of the box. You work it out for him on a tablet, for pleasure. It is about the price of the house. He is very attentive to you after that', g: { influence: 4, stress: -2 }, home: 3 }] } } },
  { id: 'sirmium', name: 'Sirmium', where: 'On the Sava, among the legions', kind: 'province', prov: 'pannonia', lon: 19.61, lat: 44.97, years: [[60, 480]], up: ['martial', 'stewardship'],
    say: 'Mud, plum trees, marsh, and the army. There is nothing there to be but a soldier or a pig-dealer, and the pig-dealers have been soldiers. When they are angry with an emperor they make another one.',
    known: 'a man from the Danube can sign his name, if you give him time',
    visits: ['Your cousin has nine silver discs on his chest and has never read a book. He asks you if it is a good life, in Rome, with your hands so clean', 'It is plum time, and everybody is drunk, and very serious about it. They sing one about the river that has forty verses and no jokes', 'The bog behind the house is still there. They are always going to drain it. A cow has gone in, and there is some discussion of whose'],
    first: { title: 'Take Your Time', beat: { text: 'It is a contract for hides. There are three of them at the table, and a clerk, and the clerk has put his finger on the place for you. "Here," says he, slowly and rather loud. "You make your mark, here."\n\nHe has heard where you are from. He has a very encouraging face.', opts: [
      { say: 'Make a mark. Then read them clause nine.', then: 'You read it without moving your lips. There is a mistake in it, of eleven hundred, and it is not in your favour. The clerk goes away to look for another pen', g: { money: 350, dignitas: 1 } },
      { say: 'Sign with your whole name, all four parts, and your cohort.', then: 'It takes up most of the page. One of the three was on the Danube himself. He gets up, and he comes round the table, and he shakes your hand', g: { influence: 2, popularity: 2 }, home: 3 }] } } },
];
export const PATRIA_BY_ID: Record<string, Patria> = Object.fromEntries(PATRIAE.map((p) => [p.id, p]));

const HOUSES: readonly Background[] = ['heir', 'patrician', 'nobilis'];
/** May a man of this birth come from there, in a life that opens in this year? */
export function bornThere(p: Patria, bg: Background, year: number): boolean {
  if (!p.years.some(([a, b]) => year >= a && year <= b)) return false;
  if (bg === 'socius') return !!p.allied && year < -89;
  if (bg === 'provincial') return p.kind === 'province';
  if (p.allied && year < -89) return bg === 'libertus';
  return true;
}
export const patriaeIn = (year: number): Patria[] => PATRIAE.filter((p) => p.years.some(([a, b]) => year >= a && year <= b));
/** Where he is from if nobody says: Rome; an ally's mountains; and for a provincial a town of the province that raised him. */
export function usualPatria(bg: Background, year: number, auxLevy?: string): string {
  if (bg === 'socius') return 'bovianum';
  if (bg === 'provincial') return PATRIAE.find((p) => p.prov === auxLevy && bornThere(p, bg, year))?.id ?? PATRIAE.find((p) => bornThere(p, bg, year))!.id;
  return 'roma';
}
/** How a family of his kind comes to be there, for the page of the family. */
export function familyThere(p: Patria, bg: Background, year: number): string {
  const at = `at ${p.name}`;
  if (p.kind === 'city') return '';
  if (bg === 'libertus') return `You were born ${at}, and were sold there, and that is how you came to Rome.`;
  if (bg === 'socius') return `Your father's farm is in the hills outside ${p.name}.`;
  if (bg === 'provincial') return `Your village is a day's walk from ${p.name}.`;
  if (bg === 'miles') return p.kind === 'italy' ? `Your father's farm is outside ${p.name}, and stony.` : `Your people are Roman settlers ${at}, who were given land there and told that it was good land.`;
  if (bg === 'plebs') return `Your father shut the shop ${at} when you were small, and came to Rome with you on the cart.`;
  if (bg === 'novus') return `Yours is the first family ${at}. That is worth a great deal, ${at}.`;
  if (p.kind === 'italy') return `The family's estate is ${at}, and you were born there, in a vintage. Your mother had not meant to be.`;
  return HOUSES.includes(bg) && year < 60 ? `Your father was serving the state ${at} when you were born. He had been told that it would be for one year.` : `Your people have been ${at} for generations. The Senate has men from there now, and has nearly got used to it.`;
}

// ————————————————— The family —————————————————
export type Kin = 'house' | 'street' | 'farm' | 'slave';
export const KIN_OF: Record<Background, Kin> = { heir: 'house', patrician: 'house', nobilis: 'house', novus: 'house', plebs: 'street', miles: 'farm', socius: 'farm', provincial: 'farm', libertus: 'slave' };
/** What his father was (or what he himself was, in another man's house), by the ability that he had of it: the answer, and what is said of him later. */
export const FATHERS: Record<Kin, Record<StatKey, { say: string; more: string; was: string }>> = {
  house: {
    oratory: { say: 'He spoke', more: 'People who had no business in the courts came in to hear him.', was: 'had the best voice in the courts' },
    martial: { say: 'He fought', more: 'He had one scar that he would tell you about, and two that he would not.', was: 'was first over a wall once, and walked with a stick for it' },
    stewardship: { say: 'He understood money', more: 'He could look at a field and tell you what it owed.', was: 'could tell you what any man in the street was worth, to the nearest hundred' },
    learning: { say: 'He read', more: 'He had to be told that dinner was ready, and then that it was cold.', was: 'read at table, and once at a funeral' },
    intrigue: { say: 'Nobody could say quite what he did', more: 'Men came late, by the garden, and went away looking easier.', was: 'knew something about everybody, and hardly ever said so' },
  },
  street: {
    oratory: { say: 'He cried the auctions', more: 'You could hear him from the other end of the street, and sell by him.', was: 'cried the auctions, and could have sold you your own feet' },
    martial: { say: 'He carried', more: 'Sacks, beams, drunks. Nobody ever quarrelled with him twice.', was: 'could carry two sacks up four flights, and a man on top' },
    stewardship: { say: 'He baked', more: 'He was up at the second hour of the night, every night of his life, and the weight was always right.', was: 'baked, and gave the right weight, and was thought a little odd for it' },
    learning: { say: 'He wrote letters for people', more: 'Two asses a page, and he put in the feelings for nothing.', was: 'wrote letters for the whole street, and put in the feelings' },
    intrigue: { say: 'He knew people', more: 'If a thing had been lost he could generally find it, for a third.', was: 'could find anything that had been lost, for a third of it' },
  },
  farm: {
    oratory: { say: 'He told the stories', more: 'On winter nights they walked over from the next valley.', was: 'told a story so that you came in from the next valley to hear it' },
    martial: { say: 'He had been a soldier', more: 'He sharpened the hoe every evening, sitting down, with his back to the wall.', was: 'had been a soldier, and never did sit with his back to a door' },
    stewardship: { say: 'He farmed, and he was good at it', more: 'Eleven acres of stones, and there was always something put by.', was: 'got a crop out of stones' },
    learning: { say: 'He knew the weather', more: 'He knew the stars too, and which herb. They sent for him, for cows and for people.', was: 'knew the stars, and what to give a cow' },
    intrigue: { say: 'He poached', more: 'There was meat. Nobody asked, and he smiled when it was praised.', was: 'could take a hare from under a magistrate' },
  },
  slave: {
    oratory: { say: 'You read to him at dinner', more: 'You did the voices. The guests would ask for you.', was: '' },
    martial: { say: 'You kept the door', more: 'You were large, and you did not need to say much.', was: '' },
    stewardship: { say: 'You kept the accounts', more: 'He never looked at them. You could have robbed him, and you both knew it.', was: '' },
    learning: { say: 'You wrote his letters', more: 'By the end he only told you whom to, and you knew the rest.', was: '' },
    intrigue: { say: 'You carried his messages', more: 'Not the ones that were written down.', was: '' },
  },
};
/** What kind of boy he was. */
export const BOYS: Record<StatKey, { say: string; more: string }> = {
  oratory: { say: 'The one who talked', more: 'Your brother broke the jar. By the end your aunt had apologised to you both.' },
  martial: { say: 'The one who fought', more: 'You did not win them all. You did not mind that as much as the others did.' },
  stewardship: { say: 'The one who had the nuts', more: 'Everybody else began the week with twenty. By the market day they were borrowing from you.' },
  learning: { say: 'The one who asked why', more: 'You were sent out to play. You came back, and asked why.' },
  intrigue: { say: 'The one who listened at doors', more: 'You never told. You only let them see that you knew.' },
};
export type Left = 'sword' | 'note' | 'letter' | 'key' | 'friend';
/** The one thing left to him that was not money. Each of them comes back. */
export const LEFT: Record<Left, { say: string; more: string }> = {
  sword: { say: 'A sword', more: 'It is an old one, and not made here. He never would say where he got it.' },
  note: { say: 'A debt', more: 'Somebody owed him money, and still does. It is on a tablet, with a seal and a name.' },
  letter: { say: 'A letter, sealed', more: 'On the outside it says: when you are somebody.' },
  key: { say: 'A key', more: 'You have tried it in every door in the house.' },
  friend: { say: 'A friend', more: 'A man whom he once pulled out of a river. "If you are ever in trouble," the man said to you, at the grave.' },
};
export const STAT_ORDER: StatKey[] = ['oratory', 'martial', 'stewardship', 'learning', 'intrigue'];
