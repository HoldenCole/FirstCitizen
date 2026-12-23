// More of what is said at a grave (R710). The first words of each speech are data/vitae.ts GRAVE; these are the others, so
// that no two heads of one house are buried in the same ones. Each is spoken by somebody of his own sort about a thing of
// its own sort: a man whose debt was forgiven does not talk like the woman who was spoken for in court. Which one is told
// is chosen by engine/vitaeState.ts, and remembered by the house (engine/domusMemoria.ts).
import type { Beat } from '../engine/scenae';
import type { Grave, Voice } from './vitae';

export type DeedKind = 'money' | 'court' | 'war' | 'taught' | 'spared' | 'office' | '';
const KINDS: [Exclude<DeedKind, ''>, RegExp][] = [
  ['court', /\bcourt|\btrial|\bspoke for|\bdefend|\bjury|\bwitness|\bprosecut|\badvocate/i],
  ['money', /\bdebt|\bmoney|\blent|\bloan|\bpaid|\bdowry|\bportion|\bsum\b|\bgrain|\bbread|\brent/i],
  ['war', /\bwar\b|\blegion|\bbattle|\bcamp\b|\bransom|\bcaptiv|\btent\b|\bshield|\bfought/i],
  ['taught', /\btaught|\btook (?:me|my)|\bpupil|\bfollowing|\bmen\b|\braised|\bbrought me up|\bletters? for/i],
  ['spared', /\bspare|\bforgave|\bpardon|\bmercy|\blet (?:me|my)|\bfreed/i],
  ['office', /\bconsul|\bpraetor|\baedile|\bquaestor|\btribune|\bcensor|\belect|\bvote|\bcanvass|\bSenate/i],
];
/** What sort of thing he did, read from the words in which it is remembered. */
export const kindOf = (said: string): DeedKind => KINDS.find(([, re]) => re.test(said))?.[0] ?? '';

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const h = (v: Voice): string => (v.f ? 'she' : 'he');
const H = (v: Voice): string => (v.f ? 'She' : 'He');
const his = (v: Voice): string => (v.f ? 'her' : 'his');
const him = (v: Voice): string => (v.f ? 'her' : 'him');
const fire = (g: Grave): string => (g.pyre && !g.quiet ? 'fire' : 'stone');
/** Who is still there, and where they stand: the first words of the scene, whoever speaks first. */
const OPEN: ((g: Grave) => string)[] = [
  (g) => (g.pyre ? 'The pyre is well alight, and the hired people have been paid and are gone.' : 'The slab is down, and the hired people have been paid and are gone.'),
  (g) => (g.pyre ? 'It is a slow fire. The wood was wet, and the undertaker says so to everybody, in case somebody should blame him.' : 'The masons are still wiping their hands. It was a tight fit, and nobody has cared to say so.'),
  (g) => `The people who had to be seen have been seen, and have gone home. About a dozen are left, and they move in closer to the ${fire(g)}, since the wind is cold.`,
  () => 'The musicians go first. One can hear them a long way down the road, and as soon as they think that they are far enough away they begin to play something else.',
];
export const OPENS = OPEN.length;
export const firstWords = (g: Grave): string => (g.first ?? true ? `${g.quiet ? 'It is done quickly, outside the walls, with one lantern. There are six of you, and nobody has told the others to come.' : OPEN[(g.at ?? 0) % OPEN.length](g)}\n\n` : '');

export interface Speech {
  kind?: DeedKind;
  /** it can be said by a lantern, among six people */ q?: 1;
  /** not said by one who lived in his house */ out?: 1;
  /** only of a man, or only of a woman, who speaks */ f?: boolean;
  beat: (g: Grave) => Beat;
}

/** The one he did most for. Place 0 is the speech that data/vitae.ts has always had. */
export const FIRST: Speech[] = [
  {
    kind: 'money', q: 1, beat: (g) => ({
      text: `${firstWords(g)}${g.a!.name} has brought a tablet, an ordinary one, with the wax gone grey. "${cap(g.a!.said)}," ${h(g.a!)} says. "I had it written down the same day, with the sum, so that nobody could tell me afterwards that I had dreamed it. I asked him every new year what he thought was fair, and he always said that he was just going out." ${H(g.a!)} turns the tablet over, and looks at the back of it. "I do not like it. I like to be straight with people. What am I supposed to do with this now?"`,
      opts: [
        { say: 'Take it, and rub out the wax with your thumb.', then: `${H(g.a!)} watches the thumb go to and fro. It is hard old wax, and it takes some time. "Well," ${h(g.a!)} says, and holds out ${his(g.a!)} hand for the wood, since the wood is still good`, g: { op: 6, stress: -2 }, k: 'rubbed' },
        { say: 'Tell the truth: that he never said a word about it at home.', then: `"Not one?" ${H(g.a!)} is quite put out. For all those years ${h(g.a!)} had taken it for granted that you all knew, and had crossed the road on account of it`, g: { op: 4, stress: -3 }, k: 'never' },
        { say: 'Say that a place at your table on the Kalends would make it straight.', then: `"Every month?" ${H(g.a!)} works it out on the spot, in dinners, and then says that ${h(g.a!)} will bring the wine`, g: { op: 3, clients: 1, money: -40 }, k: 'table' },
      ],
    }),
  },
  {
    kind: 'money', beat: (g) => ({
      text: `${firstWords(g)}${g.a!.name} is a person who starts in the middle. "So I had the roof off, and it was raining, and the man would not come back till he had seen some silver, he was from Praeneste, they are all like that. And I met him in the street. ${g.dead}, I mean, not the man. And he asked me how I was, and I was so tired that I told him." ${H(g.a!)} stops for breath. "${cap(g.a!.said)}. That is what I wanted to say. I have gone about it the wrong way. My sister told me to write it down."`,
      opts: [
        { say: 'Ask what became of the roof.', then: 'It has never let in a drop. You are told what sort of tiles they are, and who laid them, and that you may come and look at it whenever you like, from underneath', g: { op: 6, stress: -3 }, k: 'roof' },
        { say: 'Say that it was the right way.', then: `"Was it?" ${H(g.a!)} looks round at the others, very red. An old man at the back claps, twice, and then puts his hands behind him`, g: { op: 5, stress: -1, bent: 'kind' }, k: 'right' },
        { say: 'Thank the speaker, and look for the next.', then: `${H(g.a!)} steps back into the row at once, and is heard asking somebody whether it was too long`, g: { op: 1, dignitas: 1 }, k: 'next' },
      ],
    }),
  },
  {
    kind: 'court', beat: (g) => ({
      text: `${firstWords(g)}${g.a!.name} speaks as people do who have once had to answer to a judge. The hands stay down, and the words come one at a time. "${cap(g.a!.said)}. I was not worth it. I had no money. The other side had two orators and a man who did nothing except shake his head. When it was over I went to thank him, and he was asleep on a bench outside with his shoes off."\n\n${H(g.a!)} thinks. "He told me to go home and get rid of that lawyer," ${h(g.a!)} says.`,
      opts: [
        { say: '"And did you?"', then: `"No," says ${g.a!.name}. "I married ${g.a!.f ? 'him' : 'his sister'}." There is a silence, and then there is a good deal of noise, for a funeral`, g: { op: 6, stress: -4 }, k: 'did' },
        { say: 'Ask what the case was about.', then: 'It was about a wall, and then about a letter, and then about who had said what on a staircase. You have the whole of it by heart before you get home, and you see how close it was', g: { op: 4, stress: -1, influence: 1 }, k: 'case' },
        { say: 'Say, so that all can hear, that this house will still speak for its friends.', then: 'It is heard. Three people come to you on the way back to the gate, one after another, and each of them has a small matter that he would not have mentioned today', g: { op: 3, clients: 2, stress: 3 }, k: 'speak' },
      ],
    }),
  },
  {
    kind: 'court', q: 1, beat: (g) => ({
      text: `${firstWords(g)}"I am going to be angry," says ${g.a!.name}. "I had better tell you before I start." ${H(g.a!)} is angry already. "${cap(g.a!.said)}. Eleven people had told me that they would do it. I had their names. I had eaten with them. On the day there was him, and he had a cold. Where were they all? I looked for them this morning as well, and I have seen four, with their long faces on. They stood nearer the front than I did."`,
      opts: [
        { say: 'Ask for the names.', then: `You are given all eleven, with the streets. ${g.a!.name} has them in alphabetical order. You will know now what a promise from any of those houses weighs`, g: { op: 5, influence: 2, stress: 1 }, k: 'names' },
        { say: '"He used to say that a cold was good for the voice."', then: `${H(g.a!)} opens ${his(g.a!)} mouth to go on, and cannot find the place. "He sounded like a duck," says ${g.a!.name}, and blows ${his(g.a!)} nose`, g: { op: 5, stress: -4 }, k: 'cold' },
        { say: 'Say that this is not the day for it.', then: '"It never is," you are told; but the voice comes down, and the four in the front row can breathe again', g: { op: -2, dignitas: 1 }, k: 'day' },
      ],
    }),
  },
  {
    kind: 'war', q: 1, beat: (g) => ({
      text: `${firstWords(g)}${g.a!.name} has walked here, by the look of the boots. "I do not speak," ${h(g.a!)} says. "I have not the trick of it. ${cap(g.a!.said)}." Then nothing. People look at their feet. ${g.a!.name} stays where ${h(g.a!)} is, with ${his(g.a!)} arms at ${his(g.a!)} sides, and one sees by degrees that ${h(g.a!)} has not finished. "It was in November," says ${g.a!.name}.`,
      opts: [
        { say: 'Wait.', then: `You wait. "There was snow," ${h(g.a!)} says, a good while after that. Then ${h(g.a!)} nods to you as if you had been a great help, and goes to stand with the others`, g: { op: 7, stress: 1, bent: 'kind' }, k: 'waited' },
        { say: 'Ask the boots how far they have come.', then: '"Ariminum," you are told. That is nine days. You tell the steward to find a bed, and the bed is refused, and a corner of the stable is taken instead, because of the mule', g: { op: 6, money: -20, stress: -1 }, k: 'far' },
        { say: 'Thank a soldier in a soldier\'s words.', then: '"Well done," you say. "Fall out." It could have gone wrong. The heels come together, all the same, and it is the only time today that anybody has stood up straight', g: { op: 3, dignitas: 1, bent: 'hard' }, k: 'fallout' },
      ],
    }),
  },
  {
    kind: 'war', beat: (g) => ({
      text: `${firstWords(g)}"Can everybody hear me?" shouts ${g.a!.name}, who has been a little deaf since a certain wall came down. Everybody can. They can hear it at the other tombs. "${cap(g.a!.said).toUpperCase()}! I say so to all the young men, and they think that I am making it up! He was frightened the whole time! He told me so! He said, you hold that end and do not look at me!" ${H(g.a!)} looks round, pleased with the size of the silence. "That is what I call brave," ${h(g.a!)} says, in what ${h(g.a!)} thinks is a whisper.`,
      opts: [
        { say: 'Shout back that he was afraid of geese, too.', then: '"GEESE?" It has to be said three times. By the third time a funeral party two tombs along has stopped to listen, and their priest is laughing', g: { op: 6, stress: -5 }, k: 'geese' },
        { say: 'Be sorry that it was said so loudly.', then: `You take ${his(g.a!)} arm, and thank ${him(g.a!)}, and steer. Somebody will have it all over the city that he was afraid. Somebody else, you find out later, has begun to tell it to his sons`, g: { op: 1, dignitas: -1, stress: 2 }, k: 'steer' },
        { say: 'Ask which end he was holding.', then: 'It was the end with the fire in it. You had seen the mark on his arm every day of your life, and he had told you that it was from a stove', g: { op: 5, stress: -2, popularity: 1 }, k: 'end' },
      ],
    }),
  },
  {
    kind: 'taught', q: 1, beat: (g) => ({
      text: `${firstWords(g)}"I shall be brief," says ${g.a!.name}, "because he taught me to be. I used to say everything three times. He held up his fingers, at the back, where only I could see: one, two. When the third went up I had to sit down." ${H(g.a!)} clears ${his(g.a!)} throat. "${cap(g.a!.said)}. What I am is what he left standing when he had crossed out the rest. I mean that he took trouble. I mean that nobody else ever has."\n\nAt the back of the row an old man, who must have seen it done, is holding up three fingers.`,
      opts: [
        { say: 'Hold up three fingers too.', then: `${g.a!.name} sees yours, and stops, and has to be given somebody's sleeve`, g: { op: 6, stress: -3 }, k: 'fingers' },
        { say: '"Go on. He is not counting today."', then: `${H(g.a!)} goes on. It gets worse, and longer, and it is about a good many things. Nobody would have missed it, and nobody leaves`, g: { op: 7, stress: 1, bent: 'kind' }, k: 'on' },
        { say: 'Ask to be told what he crossed out.', then: 'You are sent the rolls next morning, seven of them, with all his marks. "Why?" he has written, against the best sentence in the whole thing; and he was right', g: { op: 4, influence: 1 }, k: 'marks' },
      ],
    }),
  },
  {
    kind: 'taught', beat: (g) => ({
      text: `${firstWords(g)}${g.a!.name} has a speech, and it is a proper one, with a beginning. It begins with Aeneas. It has come down as far as the kings when the wind takes the first page and puts it ${g.pyre ? 'into the fire' : 'over the wall'}.\n\n${H(g.a!)} looks after it. The hand that has the other pages goes slowly down. "${cap(g.a!.said)}," says ${g.a!.name}, in quite another voice. "He would have liked that, just now. He never could stand Aeneas."`,
      opts: [
        { say: 'Hold out your hand for the rest of the pages.', then: `${g.pyre ? 'They go in after the first. They burn very well, and somebody says that it is the best thing that has ever been done with Aeneas' : 'You read them that night. There is a good line about him on the last one, and you have the mason in to ask what it would cost'}`, g: { op: 5, stress: -3 }, k: 'pages' },
        { say: 'Ask for the kings, at least.', then: 'So everybody has the kings, all seven, from memory, in the cold. You did not know that one could feel so much affection for a person and want so badly to go home', g: { op: 7, stress: 2, dignitas: 1 }, k: 'kings' },
        { say: 'Say that he once walked out in the middle of Troy.', then: '"With the horse just at the gate!" says somebody. "I was there! He trod on me!" There are five of them, it turns out, who were trodden on', g: { op: 4, stress: -4 }, k: 'troy' },
      ],
    }),
  },
  {
    kind: 'spared', q: 1, beat: (g) => ({
      text: `${firstWords(g)}${g.a!.name} will not come any nearer than the edge of the light. "${cap(g.a!.said)}," ${h(g.a!)} says from there. "I went on hating him for a year or two. It is not easy, you know, when somebody has been good to you and you had it all ready the other way. I would see him coming and go round by the fish market." ${H(g.a!)} has a wreath, a cheap one, and has been holding it so tightly that it has come undone. "I never told him that I had stopped," ${h(g.a!)} says.`,
      opts: [
        { say: '"He knew. He saw that you had stopped going round by the fish."', then: `Perhaps he did. ${g.a!.name} puts ${his(g.a!)} hand over ${his(g.a!)} eyes, and gives you the wreath, and you do what you can with it`, g: { op: 7, stress: 1 }, k: 'knew' },
        { say: 'Say nothing, and make room beside you.', then: `It takes some time. In the end there is somebody at your side who smells a little of fish, and you both watch the ${fire(g)}`, g: { op: 6, stress: -2 }, k: 'room' },
        { say: '"You might have told him. He asked about you."', then: `It is true, and you see it go in. ${H(g.a!)} will be at your door on the first morning that you open it, before anybody else, and will not say why`, g: { op: 2, clients: 1, stress: 2, bent: 'hard' }, k: 'asked' },
      ],
    }),
  },
  {
    kind: 'spared', beat: (g) => ({
      text: `${firstWords(g)}"You will all have heard that he was a hard man," says ${g.a!.name}. "I heard it. I was told it on the way up his stairs. I had a speech ready, with my children in it, and I got as far as the eldest." ${H(g.a!)} holds up a hand, flat, at the height of a child of six. "${cap(g.a!.said)}. He did it quite crossly. He said that he had a headache, and would I please go down quietly."\n\nPeople wait for the rest. "I have told that to everybody for years, and they say yes, but what did he want? He wanted me to go down quietly. I took my shoes off."`,
      opts: [
        { say: 'Take off your own shoes, and stand so.', then: `The ground is like iron. One after another they all do it, and there is a row of shoes along the wall, and at the end nobody can find ${g.young ? 'yours' : 'the right ones'}`, g: { op: 6, popularity: 1, health: -1 }, k: 'shoes' },
        { say: 'Ask how old the eldest is now.', then: `He is there. He is pushed forward by the neck: he is thirty, with a beard, and has never been told until this moment how near a thing it was`, g: { op: 7, stress: -2 }, k: 'eldest' },
        { say: 'Say that he had those headaches all his life.', then: '"Then I am sorry about the stairs," says the speaker. "They creak." They do. You go up them that night, and stand still on the fourth', g: { op: 4, stress: -1 }, k: 'headache' },
      ],
    }),
  },
  {
    kind: 'office', beat: (g) => ({
      text: `${firstWords(g)}${g.a!.name} has the voice for it, and knows it, and lets them have it to the last row. "${cap(g.a!.said)}! And I ask you, citizens," and then ${h(g.a!)} sees how few citizens there are, and that two of them are washing out a bucket. ${H(g.a!)} coughs.\n\n"We used to go home the same way," ${h(g.a!)} says, a good deal lower, "when it was over. There was a man on the corner who sold hot chickpeas. He never had any money on him. In all those years I do not think that he once paid for a chickpea."`,
      opts: [
        { say: 'Send a boy to the corner for chickpeas.', then: `They come in a cloth, too hot to hold, and are handed round. You pay for them. ${g.a!.name} says that that is ${g.dead}'s debt settled, and has another`, g: { op: 6, money: -5, stress: -4 }, k: 'peas' },
        { say: 'Ask for the speech, all the same.', then: 'You get the whole of it. The two men put down their bucket. It is a very fine speech, and there is not one true thing in it about him, and he would have enjoyed it from beginning to end', g: { op: 5, dignitas: 1, stress: 1 }, k: 'speech' },
        { say: '"Will you go home that way with me?"', then: `You go round by the corner. On the road ${g.a!.name} tells you who can be asked for what in this city, and who must never be, and it is worth more than the speech`, g: { op: 6, influence: 2 }, k: 'way' },
      ],
    }),
  },
  {
    kind: 'office', q: 1, beat: (g) => ({
      text: `${firstWords(g)}"I am not sure that I ought to tell this," says ${g.a!.name}, and looks behind ${him(g.a!)}. "${cap(g.a!.said)}. That is well known. What is not known is that he was sick first. In a flower-pot. I held his toga for him, and he said, if you ever tell anybody. And then he went out and did it, and you would have thought that he was made of bronze." ${H(g.a!)} looks at you in alarm. "I have told somebody now," says ${g.a!.name}.`,
      opts: [
        { say: 'Promise that it will go no further.', then: 'It has been heard by everybody there, of course. They all promise. It is a strange thing to have eleven people keep for you, and as far as you know they do keep it', g: { op: 6, stress: -2 }, k: 'secret' },
        { say: 'Ask which flower-pot.', then: 'The one by the side door. It has a laurel in it, which has always done better than the other, and nobody has ever known why', g: { op: 5, stress: -5 }, k: 'pot' },
        { say: 'Say that you are sick before such things yourself.', then: `"Are you?" says ${g.a!.name}, with the greatest interest. The others have heard that as well. One or two of them look at you, for the first time today, as if you were somebody in particular`, g: { op: 5, stress: -2, dignitas: -1, clients: 1, bent: 'frank' }, k: 'too' },
      ],
    }),
  },
  // whatever it was that he did
  {
    q: 1, beat: (g) => ({
      text: `${firstWords(g)}"There is something that I want to know," says ${g.a!.name}, "and nobody will tell me. ${cap(g.a!.said)}. Why? I was nobody to him. I have gone over it and over it. There was no profit in it. I had no votes. I went so far as to ask him, once, and he said that it had been raining." ${H(g.a!)} looks from one face to the next. "What did he mean?" says ${g.a!.name}. "It was June."`,
      opts: [
        { say: 'Say that he meant that there was no reason.', then: `"None?" ${H(g.a!)} turns it over for some time. "That is worse," says ${g.a!.name}; but ${h(g.a!)} is standing more easily, like somebody who has put down a box`, g: { op: 6, stress: -2 }, k: 'none' },
        { say: 'Say that he once told you why, and make something up.', p: 0.6, then: `You say that ${h(g.a!)} had reminded him of a brother. It is received in silence, with wet eyes. You will have to remember that there was a brother`, g: { op: 9, stress: 2 }, bad: `You say that ${h(g.a!)} had reminded him of a brother. "He had no brother," says somebody. ${g.a!.name} looks at you quite kindly. "You do not know either," ${h(g.a!)} says`, bg: { op: 2, stress: 4 }, k: 'made' },
        { say: '"I had hoped that you could tell me."', then: 'So you are two who do not know. You find that you like it better than the speeches', g: { op: 5, stress: -3, bent: 'frank' }, k: 'hoped' },
      ],
    }),
  },
  {
    beat: (g) => ({
      text: `${firstWords(g)}${g.a!.name} has brought the whole family. They are put in order of size, and the smallest is asleep. "This is because of him," ${h(g.a!)} says, and lays a hand on each head in turn, as if they might be counted wrong. "And this. And her. ${cap(g.a!.said)}, and if he had not, I should have gone to my cousin in Sicily, and I should never have been in that street. So there would be no Quintus." The one who must be Quintus looks shocked.`,
      opts: [
        { say: 'Go along the row, and give your hand to each of them.', then: 'The hands are all sticky, down to the last. Quintus holds on to yours, and wants to know whether there would have been a different boy instead of him, and what he would have been called', g: { op: 6, stress: -3, popularity: 1 }, k: 'row' },
        { say: 'Ask Quintus what he means to do about it.', then: '"I am going to have a boat," says Quintus. It is not an answer, and it is thought by all of them to be a very good one', g: { op: 5, stress: -4 }, k: 'quintus' },
        { say: 'Have something found for each of them from the baskets.', then: 'There are honey cakes left, and there was going to be trouble about who should take them home. There is no trouble now', g: { op: 5, money: -10, clients: 1 }, k: 'cakes' },
      ],
    }),
  },
  {
    f: false, q: 1, beat: (g) => ({
      text: `${firstWords(g)}"${cap(g.a!.said)}," says ${g.a!.name}. "I said thank you. He said, do not mention it. So I did not." He has a square sort of face, and it does not move. "That was some time ago. I have thought since that he may not have meant it so exactly." He puts his hand inside his cloak and takes out a small jar, and sets it down as one sets down a thing that has been carried for a long way. "Honey," he says. "From my own hives. I had one ready every year, and every year I thought, no: he said not to."`,
      opts: [
        { say: 'Ask how many jars there are.', then: 'There are fourteen. They come next day on a barrow. The oldest has gone as hard as amber, and you eat it with a knife, all winter, and think about the two of them', g: { op: 7, stress: -4 }, k: 'jars' },
        { say: 'Open it now, and pass it round.', then: 'It is thyme. It goes from hand to hand, with one spoon. He stands and watches every one of them, and if he were another man you would say that he was smiling', g: { op: 6, stress: -3, popularity: 1 }, k: 'round' },
        { say: '"He would have liked you to mention it."', then: '"Yes," he says. "I see that." He goes on standing there. You wish that you had asked about the bees', g: { op: 3, stress: 2, bent: 'frank' }, k: 'mention' },
      ],
    }),
  },
  {
    f: true, q: 1, beat: (g) => ({
      text: `${firstWords(g)}${g.a!.name} does not wait to be given room. "I shall say it, since the men are all looking at each other," she says. "${cap(g.a!.said)}. He did not make a story of it. He did it standing up, with his hat on, and then he asked me where I had bought the fish. I have known kinder men. I have known two or three who told me how kind they were being the whole time that it was going on." She looks along the row. One of the two or three, it is clear, is here.`,
      opts: [
        { say: 'Ask where she had bought the fish.', then: 'By the bridge, from a man with one eye. He is dead too. You talk about the fish, and you both know what you are talking about', g: { op: 6, stress: -3 }, k: 'fish' },
        { say: 'Look along the row with her.', then: 'He is the third from the left. He goes home early. You will have some trouble from that house over a drain, and you will not mind it', g: { op: 7, influence: -1, stress: -2 }, k: 'look' },
        { say: 'Thank her, and say that he had been fond of fish.', then: '"He hated it," says a voice from the kitchen side. "He ate it because she sold it to him with such a face on." So that is how it had been', g: { op: 4, stress: -1 }, k: 'fond' },
      ],
    }),
  },
];

/** The second to speak. */
export const SECOND: Speech[] = [
  {
    q: 1, beat: (g) => ({
      text: `${g.b!.name} has been going to be next for some time. "I had something prepared," ${h(g.b!)} says, "and that was it. They have said it." ${H(g.b!)} is really annoyed. "${cap(g.b!.said)}. That is all that is left of it. The rest was about his good judgement, and I was going to leave that out in any case, because of the horse."\n\nEverybody there remembers the horse.`,
      opts: [
        { say: 'Tell the story of the horse.', then: 'You tell it, with the auctioneer\'s voice. When you come to the part where it lay down, you have to stop, because of the noise that they are making', g: { op: 4, stress: -5 }, k: 'horse' },
        { say: '"It was not a bad horse."', then: 'There is a pause, out of respect. "It was a mule," says somebody gently', g: { op: 4, stress: -3 }, k: 'notbad' },
        { say: 'Ask for the part about his judgement.', then: `You are given it. It is short. It is about a night when ${g.b!.name} would have signed something, and he would not let go of the pen`, g: { op: 6, influence: 1 }, k: 'pen' },
      ],
    }),
  },
  {
    q: 1, beat: (g) => ({
      text: `Then it is ${g.b!.name}. "${cap(g.b!.said)}," ${h(g.b!)} says. "I know that he had his faults. I lent him a ladder." People wait. "It was a good ladder," says ${g.b!.name}, "and I shall not ask for it now. I should only like it to be known that I did ask, twice, while he was alive, and that he said it was behind the shed."`,
      opts: [
        { say: 'Send somebody to look behind the shed.', then: `It is there. It has a vine growing up it, and grapes on the vine. ${g.b!.name} comes and looks at it, and says that it had better stay where it is`, g: { op: 6, stress: -4 }, k: 'shed' },
        { say: 'Offer the price of a ladder.', then: `"I do not want the price," says ${g.b!.name}, a little stiffly; and takes it; and has put it on the ${fire(g)} before you can say a word`, g: { op: 3, money: -6, stress: -1 }, k: 'price' },
        { say: 'Ask what else he borrowed.', then: 'It is a mistake. Hands go up. There is a pruning-hook, and a cloak, and the second roll of somebody\'s Homer, and the steward writes it all down with a face like death', g: { op: 4, stress: 1, money: -30, clients: 1 }, k: 'else' },
      ],
    }),
  },
  {
    q: 1, beat: (g) => ({
      text: `"I will tell you what he was like," says ${g.b!.name}, "and he will not thank me. ${cap(g.b!.said)}. Good. And the next day he had forgotten that he had done it, and was as rude to me as ever. That was him. He could not keep a good deed in his head. You had to remember them for him." ${H(g.b!)} says this to the ${fire(g)}, not to you, and wags a finger at it.`,
      opts: [
        { say: 'Ask for another that he forgot.', then: 'There are more of them than you would have thought. People begin to say, "And there was the time," and some of them did not know each other an hour ago', g: { op: 5, stress: -4, clients: 1 }, k: 'another' },
        { say: '"He did not forget. He was ashamed of them."', then: `${g.b!.name} stops wagging. "Of the good ones?" You say yes, of those. There were things that he was proud of, and he had them the wrong way round`, g: { op: 6, stress: 1, bent: 'frank' }, k: 'ashamed' },
        { say: 'Wag your own finger.', then: 'It is how he did it, exactly; you did not know that you could. Somebody behind you draws in a breath', g: { op: 4, dignitas: 1, stress: -1 }, k: 'wag' },
      ],
    }),
  },
  {
    beat: (g) => ({
      text: `${g.b!.name} gets as far as his name. "${cap(g.dead)}," ${h(g.b!)} says, and that is the end of that. ${H(g.b!)} cries as some large people do, with a great deal of water and no sound, and makes no attempt to hide it. After some time ${h(g.b!)} holds up a hand to show that there is more. "${cap(g.b!.said)}," says ${g.b!.name}, all on one note, and is off again.\n\nThe undertaker's man asks you, behind his hand, whether this is one of his.`,
      opts: [
        { say: 'Go over, and put your arms round as much as you can reach.', then: 'It is like holding on to a wet horse. You had not cried until then, and you do it now, where nobody can see your face', g: { op: 7, stress: -6 }, k: 'arms' },
        { say: '"No. That one is real."', then: 'The undertaker\'s man looks for some time, as a craftsman would. "You cannot teach it," he says', g: { op: 3, stress: -1 }, k: 'real' },
        { say: 'Begin the dirge, to cover it.', then: 'You pitch it too high. They all have to go up after you, and in the second verse it breaks in the middle like a plate. But they have something to do with their mouths', g: { op: 4, dignitas: 1 }, k: 'hymn' },
      ],
    }),
  },
  {
    q: 1, beat: (g) => ({
      text: `${g.b!.name} is one of those who tell you what they are not going to say. "I am not going to say that he was perfect. I am not going to bring up that business with the olives. ${cap(g.b!.said)}, and I shall not tell you what it cost him, since he asked me not to, and since I have been asked it to my face by his own banker." ${H(g.b!)} looks at the sky. "I have said nothing," says ${g.b!.name}, "and I shall say no more."`,
      opts: [
        { say: 'Ask, quietly, what it cost him.', then: 'You are told in your ear. It was a farm. You remember the farm. There was a swing in the big tree, and he had told you that he was tired of the drive', g: { op: 5, stress: 3 }, k: 'cost' },
        { say: 'Leave it so.', then: `"There," says ${g.b!.name}, with approval. "You can keep your mouth shut. He could not. That was what it was about, with the olives"`, g: { op: 4, influence: 1, bent: 'close' }, k: 'leave' },
        { say: '"What business with the olives?"', then: 'It takes three of them to tell it. It is not to anybody\'s credit, and it does you more good than all the music', g: { op: 3, stress: -4 }, k: 'olives' },
      ],
    }),
  },
  {
    q: 1, beat: (g) => ({
      text: `Nobody moves, and then ${g.b!.name} is pushed, and turns round to see who did it. "I was told that I should only have to stand here," ${h(g.b!)} says. It is quite a small voice. "${cap(g.b!.said)}. Is that enough? I do not know how one says it. I was so frightened, and then he came, and I was not. That is all it was. I am frightened now." ${H(g.b!)} looks at you.`,
      opts: [
        { say: '"So am I."', then: `"Are you?" says ${g.b!.name}, and comes and stands next to you. Neither of you is any use to the other, and you stay like that until it is over`, g: { op: 7, stress: -4, bent: 'frank' }, k: 'soami' },
        { say: 'Say that it was the best thing that has been said today.', then: `It is. ${H(g.b!)} does not believe you, but one of the others says it too, and then ${h(g.b!)} nearly does`, g: { op: 5, stress: -2, bent: 'kind' }, k: 'best' },
        { say: 'Nod, and let the next one come.', then: `${H(g.b!)} is back in the row before you have finished nodding`, g: { op: 2, dignitas: 1 }, k: 'nod' },
      ],
    }),
  },
  {
    beat: (g) => ({
      text: `There is some argument about who is next. "I had it from him first," says ${g.b!.name}, and has the elbow of a neighbour out of the way. "${cap(g.b!.said)}! And before he ever did anything for you, Fuscus!" Fuscus says that that is a lie. He was helped in the year of the flood. "Before the flood!" cries ${g.b!.name}. They are both past sixty. It is a quarrel over which of them he had liked better, and they have come to a funeral to have it out.`,
      opts: [
        { say: 'Say that he spoke of them both every day.', then: 'They look at each other. It would be a dreadful thing to have to share him; but they are cold, and they go down to the inn, and share a jug', g: { op: 4, stress: -2 }, k: 'both' },
        { say: 'Give it to the one who is speaking.', then: `"HA," says ${g.b!.name}. Fuscus takes back his wreath. He will tell people that the new man in that house is no judge of anything`, g: { op: 9, clients: -1 }, k: 'ha' },
        { say: '"He owed Fuscus money."', then: 'It is true, and it finishes the matter at once. Fuscus had not meant to say so. They go off together, and you can hear that it has begun again, at the milestone, about the money', g: { op: 2, stress: -4, money: -40 }, k: 'fuscus' },
      ],
    }),
  },
  {
    q: 1, beat: (g) => ({
      text: `"This will only take a moment," says ${g.b!.name}, who is a busy person, and has kept the litter waiting. "${cap(g.b!.said)}. He never sent me a bill for it. I made a note." The note is looked for, and found, and read. It has on it: funeral, fish, the man about the well. ${H(g.b!)} turns it over, and there is nothing on the back. "How odd," ${h(g.b!)} says. "I was sure that there was something else." The litter has been waved away. ${g.b!.name} stays till it is dark.`,
      opts: [
        { say: 'Do not remark on it.', then: `Nor does ${h(g.b!)}. You walk back to the gate together, and talk about the well`, g: { op: 6, stress: -2, bent: 'close' }, k: 'silent' },
        { say: 'Ask to keep the note.', then: `You have it still. "Funeral" has been crossed out, so hard that it has gone through`, g: { op: 5, stress: -1 }, k: 'note' },
        { say: 'Say that the litter could be sent for.', then: '"What litter?" you are asked, rather sharply', g: { op: 2, stress: 1 }, k: 'litter' },
      ],
    }),
  },
];

/** What is answered to a wrong, in four ways that mean the same each time (engine/vitae.ts keeps `k`). */
const answers = (a: [string, string], b: [string, string], c: [string, string], d: [string, string]): Beat['opts'] => [
  { say: a[0], then: a[1], g: { op: 14, stress: 2 }, k: 'true' },
  { say: b[0], then: b[1], g: { op: 7, stress: 3 }, k: 'sorry' },
  { say: c[0], then: c[1], g: { op: -6, dignitas: 1, stress: 2 }, k: 'reasons' },
  { say: d[0], then: d[1], g: { op: -12, stress: 4 }, k: 'out' },
];
/** The one he wronged most. */
export const WRONGED: Speech[] = [
  {
    beat: (g) => ({
      text: `"May I?" says somebody. It is ${g.w!.name}${g.w!.kin ? ', in the family mourning, like the rest of you' : ', who has not been asked'}. ${H(g.w!)} is perfectly polite. "I have a wreath, like everybody else. I had some trouble about the ribbon. They wanted to know what should go on it." ${H(g.w!)} holds it up, so that the row can read it. It says: ${g.dead.toUpperCase()}. ${cap(g.w!.said).toUpperCase()}. "I paid by the letter," says ${g.w!.name}. "Where may I put it?"${g.young ? ' It is you who are asked, since the house is yours.' : ''}`,
      opts: answers(
        ['Take it, and put it with the others, the right way up.', `The writing is quite easy to read, there. ${g.w!.name} had been ready for anything but that, and has to look for something to do with ${his(g.w!)} hands. "I did not think that you would," ${h(g.w!)} says`],
        ['Say that he had tried to write to you about it, and had torn it up.', `"How many times?" You say that you found four. ${H(g.w!)} folds the ribbon in, so that only the leaves show, and puts it down ${his(g.w!)} own way`],
        ['"Not here. He had his reasons, and he cannot give them now."', `"No," says ${g.w!.name}. "He never could." The wreath is hung on the next tomb, which belongs to some people called Vettius, and they are not pleased`],
        ['"Take that rubbish and get out."', `${H(g.w!)} goes, with the wreath over ${his(g.w!)} arm. It is a long straight road, and for a quarter of a mile everybody who comes the other way can be seen to stop and read it`],
      ),
    }),
  },
  {
    q: 1, beat: (g) => ({
      text: `You notice ${g.w!.name} because ${h(g.w!)} is eating. ${H(g.w!)} has bread and an onion, and has sat down on somebody's grandfather to have it. "Do not mind me," ${h(g.w!)} says. "I said to myself: the day that they bury that man I shall eat my dinner there. I have had to wait a good while for it." The jaw goes round. "${cap(g.w!.said)}. Did nobody tell you? No. They would not." Then ${h(g.w!)} looks at the onion. "I thought that it would taste better," says ${g.w!.name}.`,
      opts: answers(
        ['Sit down beside the onion, and say that you know, and that it was wrong.', `There is not much room on somebody's grandfather. After some time you are given half of the bread. "It is not you," says ${g.w!.name}. "I had to be angry with somebody, and he was always out"`],
        ['Say that he could not hear the name without leaving the room.', `"Good," ${h(g.w!)} says, and then: "Which room?" You tell ${him(g.w!)}. ${H(g.w!)} seems to want to have it exactly`],
        ['"Whatever he did, he had a reason for it."', `"Oh, he had," says ${g.w!.name}, and gets up, and brushes off the crumbs, on to the grave. "I was in the way"`],
        ['Have the servants put the onion, and its owner, in the road.', `${H(g.w!)} goes quite willingly. "I had finished," ${h(g.w!)} calls back. The servants stand about and do not look at you`],
      ),
    }),
  },
  {
    q: 1, beat: (g) => ({
      text: `${g.w!.name} comes straight up to you${g.w!.kin ? '' : ', past all of them,'} and is shaking. "I have practised this for years," ${h(g.w!)} says, "and it was to him. I had it all in order. First what he did, and then what it cost, and then what I think of him. ${cap(g.w!.said)}. That is the first. The second." ${H(g.w!)} stops. The mouth goes on for a little without anything in it. "He was supposed to be here," says ${g.w!.name}.`,
      opts: answers(
        ['"Say it to me. I will stand where he would have stood."', `You stand there. It takes as long as it takes, and there are things in it that you would have paid not to know. At the end ${g.w!.name} is quite hoarse. "Thank you," ${h(g.w!)} says; and somebody finds ${him(g.w!)} some water`],
        ['Say that he had been practising an answer.', `"He had not." You say that he had: you had heard it through a door, with a new beginning every time. ${H(g.w!)} thinks about the two of them, in two houses, doing that`],
        ['"He is dead. Leave him his side of it."', `"That was what I wanted," says ${g.w!.name}. "His side of it. I have waited nine years to hear his side of it." There is nothing that you can say to that, and you do not`],
        ['"You should have come while he was alive. Go home."', `It is perfectly true, and ${g.w!.name} knows it better than you do. ${H(g.w!)} walks into the wall of a tomb on the way out, and feels along it for the end`],
      ),
    }),
  },
  {
    beat: (g) => ({
      text: `Someone laughs. It is not a loud laugh, but it comes just after the word "generous". It is ${g.w!.name}. "I beg your pardon," ${h(g.w!)} says. "It was the word. Go on. Do go on. ${cap(g.w!.said)}, and I was only wondering whether that would come under generous, or whether you had another heading for it." ${H(g.w!)} looks round, bright and friendly, as people look round at a dinner. "No?" says ${g.w!.name}. "Shall we ask the ${g.young ? 'little master' : 'new master'}?"`,
      opts: answers(
        ['"You may put it under the things that he should not have done."', `The brightness goes out like a lamp. What is under it is tired, and a good deal older. "There is no such heading at funerals," says ${g.w!.name}. "You will have to keep it going by yourself"`],
        ['"He had a heading for it. He called it the worst thing he ever did."', `"In those words?" Nearly in those. ${g.w!.name} does not laugh, and does not say that ${h(g.w!)} believes you, and stays to the end, at the side`],
        ['"I do not know what he meant by it, and nor do you."', `"I know what it came to," says ${g.w!.name}, and names the sum. It is a matter of arithmetic after that, and people begin to look for their cloaks`],
        ['"Nobody laughs here. Go."', `${H(g.w!)} makes you a bow. The next speaker had been going to say "upright", and one sees him change his mind`],
      ),
    }),
  },
  {
    q: 1, out: 1, beat: (g) => ({
      text: `When all of them have done, ${g.w!.name} is still there. ${H(g.w!)} has not said anything, and has not wept, and is not going home. "I should like to see it closed," ${h(g.w!)} says, when somebody asks. It is said without any heat. "${cap(g.w!.said)}. I used to lie awake and hear him on the stairs. He was never on my stairs in his life. I should like to see it closed, and to hear that it is, and then I shall go to bed."`,
      opts: answers(
        ['Say that you know what he did; and take the speaker close, to see.', `You go up to it together. ${g.w!.name} puts out a hand and knocks, twice, on the ${g.pyre ? 'jar' : 'slab'}, as one knocks to find out whether a cask is full. "Yes," ${h(g.w!)} says. ${H(g.w!)} holds on to your arm on the way back`],
        ['"He did not sleep either."', `"Did he not?" You say that he used to walk about, at night, on the stairs. ${g.w!.name} looks at you as if you had opened a door in a wall. "On the stairs," ${h(g.w!)} says`],
        ['"It will be closed when the family has gone, as is the custom."', `So you all go. You look back from the bend in the road, and ${h(g.w!)} is still sitting there by ${his(g.w!)} own lamp, and it is the only one`],
        ['Have the lights taken away.', `They take the lights away. You had thought that that would do it. Later, from the gate, you hear ${g.w!.name} in the dark, asking quite politely if there is anybody there`],
      ),
    }),
  },
  {
    beat: (g) => ({
      text: `It is a servant who has come, in good livery, with a tablet, and he says that he is to read it out. He is about seventeen, and would give anything not to. "From ${g.w!.name}," he reads, "who is not well enough to be glad in person." He looks up in terror, and goes on, very fast. "${cap(g.w!.said)}. I send no flowers. I send this boy. Let ${g.heir} look at him, and give him an answer, for I have never had one from that house." He turns the tablet over. "That is the end," the boy says.`,
      opts: answers(
        ['Write: "It is true. I am ashamed of it." And put your name.', `You do it on your knee, on the back of the same wax. The boy reads it, since he cannot help it, and looks at you, and runs. A basket of quinces comes in the evening, without any message`],
        ['Tell him to say that the dead man had been sorry.', 'He says it over under his breath, twice, so as to have it right. "Was he?" he asks you then, not as a messenger. It would be easier to lie to the tablet'],
        ['Say that there is no answer.', 'He writes that down. "No answer," he says. "That is what they thought." He looks for somewhere to leave the tablet, and in the end he takes it home with him'],
        ['Break the tablet, and send him off.', 'He picks up the pieces. They will want to see the pieces, he says. He does it on his knees, among all the shoes, and it takes him a long time'],
      ),
    }),
  },
];
const byLetter = WRONGED.length - 1;
/** A speech which only one who is really there can give (kin stand in the row). */
export const WRONG_KIN = WRONGED.map((_x, i) => i).filter((i) => i !== byLetter && !WRONGED[i].out);

/** What the steward knows of what he wanted, in a few words, whatever the evening. */
const WINDOW: ((who: string) => string)[] = [
  (w) => `"I was with him all those years," says ${w}, "and people ask me what he was like, and I tell them that he liked the window open."`,
  (w) => `"He would have the window open," says ${w}. "In January. That is what comes back to me. Not the speeches. I used to have two pairs of socks on."`,
  (w) => `"I got up every night of the winter and shut that window," says ${w}, to nobody. "And he got up and opened it. We never spoke of it. I went to shut it last night, and it was shut."`,
  (w) => `"You will all remember different things," says ${w}. "I dare say that they are finer ones. He could not sleep with a window shut. That is what I have got."`,
  (w) => `The mason asks if there was anything that he was particularly fond of. "Air," says ${w}. "He wanted the window open. If there was ice in the jug he wanted it open."`,
];
const wanted = (g: Grave, i: number): string => (g.vow ? `"When he was young they asked him what he wanted," says ${g.steward}. "He said ${g.vow.want}.${g.wants ? ` When he was forty he was asked again, and it was ${g.wants}.` : ''} ${g.vow.line}.${g.vow.way ? ` ${g.vow.way}.` : ''}"`
  : g.wants ? `"He was asked once what he still wanted," says ${g.steward}. "He was forty. He said ${g.wants}. I have often wondered if he got it."` : WINDOW[i](g.steward));
const rest = (g: Grave, had: string, some: string, us: string, here: string): Beat['opts'][number] => (g.vow?.score === 2 ? { say: '"Then he had what he wanted."', then: had, g: { stress: -4 }, k: 'had' }
  : g.vow?.score === 1 || (!g.vow && g.wants) ? { say: '"He got some of it."', then: some, g: { stress: -3 }, k: 'some' }
    : g.vow ? { say: '"He had us."', then: us, g: { stress: -3 }, k: 'us' } : { say: '"Leave it open, then."', then: here, g: { stress: -3 }, k: 'here' });
/** The ninth day. */
export const LAST: ((g: Grave) => Beat)[] = [
  (g) => ({
    text: `It rains on the ninth day. You eat at the tomb all the same, under a sail that ${g.steward} has had from a bargeman, and which smells of the barge. Every so often the middle of it fills, and somebody has to push it up with a pole. There are lentils. There is a chair for him, as is right, and his cup, and rain in the cup.\n\n${wanted(g, 0)}`,
    opts: [
      rest(g, `"He did," says ${g.steward}, and pushes up the sail. A whole bucketful goes down the neck of an uncle whom nobody likes. It is agreed that that was from him`, `"Some," says ${g.steward}. He pushes up the sail. "I used to think that some was not much," he says. "I am sixty-one"`, `${g.steward} holds the pole and looks at you all, wet to the knees, and passing the salt. "He did," he says. "It is not what he asked for. I do not know that he ever noticed"`, `So you take one side of the sail down. You all get wet. It smells of rain now, and grass, and not of the barge`),
      { say: 'Drink what is in his cup.', then: 'It is mostly rain. You are the head of the house, and it was his cup, and somebody had to. They watch you do it, and then they all begin to talk', g: { dignitas: 1, stress: -1 }, k: 'cup' },
      { say: 'Have the food carried down to the people on the road.', then: 'There are always some, by the tombs, on a ninth day. They eat it standing, under the trees. One of them asks who it was, and takes some trouble to get the name right', g: { popularity: 2, money: -40 }, k: 'road' },
    ],
  }),
  (g) => ({
    text: `On the ninth day the letters come out. It is not the custom, but there are three baskets of them, and ${g.steward} has carried them to the tomb with the eggs, because he does not know what else to do with them. They go round with the salt. An aunt has one about a drain. A cousin reads out a line with his own name in it, and stops, and eats something.\n\n${wanted(g, 1)}`,
    opts: [
      rest(g, `"Yes," says ${g.steward}. He looks through the basket for the one that says so. There is not one. "He would not have written that down," he says. "He would have thought that it was bad luck"`, `"That is what most of these say," says ${g.steward}, with his hand in the second basket. "Some of it, and the rest to follow"`, `Nobody has an answer to that. Then the aunt finds that on the back of the drain he has written all your birthdays, and got two of them wrong`, `So the baskets are left open, and people take what they like. By the end there is hardly anybody there who has not got a little of him, in his sleeve`),
      { say: 'Keep them all, and read them by yourself.', then: 'It takes you until the spring. You know a great deal by then, and there are four people whom you cannot look at in quite the same way', g: { influence: 2, stress: 3 }, k: 'keep' },
      { say: 'Let them be burned, unread.', then: `"All?" says ${g.steward}. All. There is one that he keeps back, and he sees that you have seen. You say nothing, and he says nothing`, g: { stress: -2, bent: 'close' }, k: 'burn' },
    ],
  }),
  (g) => ({
    text: `There are eleven of you on the ninth day, and food for thirty, because ${g.steward} cooked for the dead man's appetite. A dog has come. Nobody knows whose it is. It has gone round all the stools in turn, and has sat down by the empty one, and they are looking at one another over the lentils, and not one of them will be the first to say it.\n\n"It is only a dog," says ${g.steward}. ${wanted(g, 2)}`,
    opts: [
      rest(g, 'The dog yawns. "He used to do that," says somebody. "When he had had enough"', `"More than I shall," says ${g.steward}. He holds out an egg, on the flat of his hand, not looking at it, and it is taken very politely`, 'The dog gets up, and goes round again, and puts its chin on each knee, one after another. Nobody can stand it. They all begin to laugh, with their hands over their faces', 'It comes home with you. It is a very ordinary dog. It likes the window open'),
      { say: 'Let the dog have his plate.', then: 'It eats everything except the lentils. He never ate the lentils. Your aunt gets up and goes behind the tomb for a time', g: { stress: -4 }, k: 'plate' },
      { say: 'Have it chased off. This is a holy day.', then: 'It goes a little way, and sits down in the road. You have done it properly, with the salt and the words. It is still there when the stools are being folded', g: { dignitas: 1, stress: 1 }, k: 'chased' },
    ],
  }),
  (g) => ({
    text: `It is the ninth day, and the mourning comes off tonight. Everyone has been very good for nine days, and by the eggs it is wearing thin. Somebody asks who is to have the grey cloak. Somebody else says that it is hardly the moment. A third says that it had been promised to him, at a bath-house, before witnesses.\n\n${g.steward} takes no notice of any of them. He is laying out the salt in a small heap. ${wanted(g, 3)}`,
    opts: [
      rest(g, 'That stops them for as long as it takes to peel an egg. Then somebody says that in that case he surely would not have minded about the cloak', `"He never got the grey cloak clean," says ${g.steward}. "He was always going to." After that nobody seems to want it`, 'They look at each other round the salt, eight or nine people with egg on their chins. "Heaven help him," says an uncle, and passes the wine', `"Who is to have it?" they say. You say that it can hang where it is, by the door, for the present. It hangs there for seven years`),
      { say: 'Give the cloak to the one who has no claim.', then: `So ${g.steward} has it. He puts it on over his own, there and then, and it comes down to the ground. Nobody can find anything to say, and he is warm`, g: { stress: -3, bent: 'kind' }, k: 'cloak' },
      { say: 'Put it on yourself.', then: g.young ? 'It could go round you three times. There is a dried fig in the lining. But they have stopped talking' : 'It is too wide, and there is a dried fig in the lining. But they have stopped talking', g: { dignitas: 1, influence: 1, stress: 1 }, k: 'wear' },
    ],
  }),
  (g) => ({
    text: `On the ninth day the mason has got ahead of himself. The stone is up. It is a handsome stone, and he has put flowers on it for nothing, and he stands beside it with his cap in his hands and beams. You all look at it for some time, over the lentils, before anybody can bring himself to say it. He has spelled the name wrong.\n\n${wanted(g, 4)} He has not looked at the stone. He cannot read.`,
    opts: [
      rest(g, `"And flowers," says ${g.steward}. "He would have said that he could do without the flowers." The mason looks from one to another, and his smile begins to go`, 'The mason says that he can get some of it out, if he goes deep. It will leave a hollow. It does; you can find it with your finger', `"Nearly all of us, too," says ${g.steward}, looking round. The mason has seen it by now. He sits down on his tools and puts the cap over his face`, 'He cuts the right letter over the wrong one. When the sun is low you can see them both, and it looks like two people who are trying to go through one door'),
      { say: 'Tell the mason, and pay for another.', then: 'He does it in four days and four nights, and will not take the money for the second. The first is the doorstep of his own workshop, with the writing down', g: { money: -120, dignitas: 1 }, k: 'another' },
      { say: 'Say that it is beautiful.', then: 'It is. He goes home happy. There is one man on that road for ever whose name was something else, and only the family stops and laughs', g: { stress: -4, bent: 'kind' }, k: 'beautiful' },
    ],
  }),
];
