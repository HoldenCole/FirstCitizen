// The first ballot, 139 BC (R582): the Gracchan start's first spring and summer lived in the city. The last vote that Rome
// ever took aloud on its magistrates' elections was the vote on whether to go on taking them aloud; then the first
// elections by tablet; then, twenty years later, the tribune Marius narrows the gangways, and what you did there comes back.
// Between them, the same autumn, the astrologers are given ten days to be gone.
// Sources:
// - Gabinius' law on elections by tablet, 139 BC, "a man unknown and of the lowest sort": Cicero, On the Laws 3.35; the
//   grandson of a slave: Livy, the Oxyrhynchus summary of book 54. The voters asked aloud and points pricked beside the names:
//   Cicero 3.33-34 and Pro Plancio 14 speak of the old way; Cicero would have the tablet, and have it shown to any good man
//   who asks (3.38-39).
// - Marius as tribune narrows the gangways, so that nobody can look at a tablet or ask for it (Cicero 3.38). The consul Cotta
//   had the Senate send for him to explain himself; he threatened Cotta with prison: Plutarch, Marius 4.
// - Cn. Cornelius Hispalus, praetor, orders the Chaldeans out of Rome and Italy within ten days, for "spreading by lies a
//   profitable darkness over light and foolish minds": Valerius Maximus 1.3.3; Livy, Oxyrhynchus summary 54.
// The men at the gangway, what was written on the tablets, and the astrologer of the street are invented.
import type { GameState } from './types';
import { isCitizen } from './citizenState';
import { fastiOnRails } from './fasti';
import { chain, day, inCity, scene } from './hingeDays';
import { marked } from './hingeMarks';
import { inWords } from './house';
import { republicStands } from './timeline';
import { player } from './util';

chain('tabella', 'The First Ballot', 'hg_tab_aloud');
const votes = (s: GameState): boolean => republicStands(s) && inCity(s) && isCitizen(s) && player(s).gender === 'm' && !s.player.candidacy;
/** He has men of his own who will vote as he does; otherwise he is somebody's man himself. */
const patron = (s: GameState): boolean => s.player.clients >= 2;
const lords = (s: GameState): string | null => (patron(s) ? null : 'You have no clients to bring.');
const plain = (s: GameState): string | null => (patron(s) ? 'You have clients of your own to think of.' : null);

scene({
  id: 'hg_tab_aloud', key: 'tabella', n: [1, 4], image: '🗣', title: 'The Last Vote Aloud', who: votes,
  text: (s) => `This is how Rome votes. A man walks up a plank. At the top a clerk asks him what he wants, and he says it, out loud, and the clerk pricks a point in the wax. The man he owes money to is generally standing at the bottom of the plank. He never says anything. He just likes to be near.\n\nA tribune called Gabinius wants the magistrates chosen another way: on a slip of wood, in writing, which nobody else may read. His grandfather was a slave. It is the first thing that anybody tells you about the law. The vote on it is today, and since it has not been passed yet, it will have to be taken aloud.\n\n${patron(s) ? `Your clients have come down with you, all ${inWords(s.player.clients)} of them. They are looking at you, to find out what they think.` : 'The man who owns your stairs has come down early, and has a good place, right at the foot of your plank. He nods to you.'}`,
  choices: [
    { label: 'Tell them to vote for it.', only: lords, say: 'They go up one behind the other and say yes, and each of them looks round to see whether you heard. About halfway along it comes to you that this is the last time they will ever do it, and that they are only doing it now because you told them to', gain: { pop: 3, by: [['populares', 4], ['optimates', -4]] } },
    { label: 'Tell them to vote against it.', only: lords, say: 'They say no, one after another. The last of them says yes, rather loudly, and comes down past you with his ears red. It is carried without you, by a good many tribes. He is at your door as usual in the morning, and neither of you mentions it', gain: { by: [['optimates', 5], ['populares', -3]] } },
    { label: 'Say yes, and look at him while you say it.', only: plain, say: '"Yes," you say, to the clerk; but you are looking down the plank. He looks at his sandals. It is the first time that you have ever seen him do that, and you have known him all your life', gain: { pop: 2, dig: 1, by: [['populares', 3]], stress: 2 } },
    { label: 'Say no. He is standing just there.', only: plain, say: 'He gives you another nod. The law is carried all the same, by men with longer planks or shorter memories. "Never mind," he says on the way home. "You did right." He seems to think that you minded', gain: { money: 40, by: [['optimates', 3]] } },
    { label: 'Tell the clerk that you would rather not say.', say: 'He looks up. He has done this for thirty years. "There isn\'t a mark for that," he says. Then he sees what you mean, and laughs so much that he has to be given the stylus back. They are still telling it in the baths a week later', gain: { up: 'oratory', dig: -1 } },
  ],
});

scene({
  id: 'hg_tab_wax', key: 'tabella', n: [2, 4], image: '🗳', title: 'What It Says on the Wax', who: votes,
  text: (s) => `The Field of Mars, an hour after dawn, and they are choosing the consuls. Every man has been given a slip of wood with wax on it, and something sharp. Half of them are holding it upside down. It is so quiet that you can hear the scratching.\n\n${patron(s) ? `You are standing where your father stood, at the end of the gangway. Your ${inWords(s.player.clients)} are coming along it in a row, and each of them has his tablet flat against his chest. The law says that nobody can make them show it. It does not say that nobody may stand here with his hand out.` : 'The man who owns your stairs is where he always is, at the end of the gangway. He will not be able to hear you today. He has thought about that. He has put out his hand, with the palm up, and he is smiling.'}`,
  choices: [
    { label: 'Hold out your hand.', only: lords, mark: ['tab', 1], then: 'hg_tab_count', risk: { p: 0.4, what: 'one of them keeps his shut', say: 'The third man stops. He looks at your hand, and at the tablet. Then he drops the tablet in the basket, and puts his own hand in yours, and shakes it, and wishes you good health. The ones behind him have been watching', gain: { dig: -2, stress: 4 } }, say: 'They show you, all of them. It is the right names every time, in four or five different spellings. Nobody looks at you while you read', gain: { inf: 4, by: [['optimates', 3]], stress: 1 } },
    { label: 'Turn your back until they have gone by.', only: lords, mark: ['tab', 2], then: 'hg_tab_count', say: 'You look at the trees on the Janiculum for as long as it takes. Nobody thanks you. But when you turn round there is a man at the end of the row whom you have never seen before, and he asks whether you are taking on any more', gain: { clients: 1, pop: 2, by: [['optimates', -2]] } },
    { label: 'Ask them what they wrote, and believe it.', only: lords, mark: ['tab', 3], then: 'hg_tab_count', say: 'They tell you, all at once, and very warmly. That evening you do the sum from the tally of the century, and it does not come out. One of them is a liar. You are never going to know which, and he is never going to be sure that you do not', gain: { up: 'intrigue', stress: 2 } },
    { label: 'Show him.', only: plain, mark: ['tab', 4], then: 'hg_tab_count', say: 'He reads it with his lips moving, and gives it back, and pats your arm. There is nothing about the rent until the winter. You find that you have rubbed the arm against your cloak the whole way home', gain: { money: 60, stress: 3 } },
    { label: 'Drop it in the basket, and shake his hand.', only: plain, mark: ['tab', 5], then: 'hg_tab_count', risk: { p: 0.35, what: 'the rent goes up', say: 'He looks at your hand in his as if somebody had left it there. The rent goes up on the first of the month. It is on account of the roof, he says. You are on the second floor', gain: { money: -40, dig: 1 } }, say: 'He is so surprised that he shakes it. There are nine men behind you in the row, and every one of them does the same, and by the end of it he has the look of a man who is standing for something', gain: { dig: 1, pop: 2, stress: -3 } },
    { label: 'Show him, with your thumb over the name.', only: plain, mark: ['tab', 6], then: 'hg_tab_count', check: { stat: 'intrigue', dc: 11, say: '"Thumb," he says. You move it. He reads what is under it, and then he reads you', gain: { stress: 4, money: -20 } }, say: 'He looks at the tablet, and he looks at the thumb. "Good lad," he says at last, a little too loudly, because the man who owns the next stairs is listening', gain: { inf: 2, stress: -1 } },
  ],
});

scene({
  id: 'hg_tab_count', key: 'tabella', n: [3, 4], image: '🗳', title: 'They Tip Out the Baskets', who: votes,
  text: () => 'They tip out the baskets after noon, and four clerks sort the tablets into heaps. It takes a long time. Nobody has ever had to read a vote before.\n\nOne of them says "Anybody." One is a drawing of a donkey, not a bad one. One is for a man who has been dead for four years, and two of the candidates\' friends want it counted. And all along the platform there are gentlemen adding something up on their fingers, and getting it wrong, and starting again.\n\n"I paid for that century," says the old senator beside you. He is not talking to you, particularly. "I paid for all of it. In my day a man took your money, and voted for you, and you heard him do it. You could trust people."',
  choices: [
    { label: 'Laugh.', say: 'You cannot help it. Two rows of people turn round to see what is funny, and it goes back through the crowd from mouth to mouth, and you hear it arrive at the river. The old senator beside you does not speak to you again for some years', gain: { pop: 3, by: [['optimates', -3]], stress: -4 } },
    { label: 'Tell the old senator beside you to try asking them.', say: '"Asking them what?" he says. He really wants to know. You tell him: what they would like. He thinks about it so long that you suppose he has gone to sleep. "Good gods," he says', gain: { dig: 1, by: [['populares', 4], ['optimates', -1]] } },
    { label: 'Say that it was better when you could hear them.', say: '"There," he says, and takes your arm, and does not let go of it until you have met everybody he knows. They are all of the same opinion. They would like to know who said "Anybody"', gain: { inf: 3, by: [['optimates', 4], ['populares', -2]] } },
    { label: 'Ask the clerk whether you may keep the donkey.', say: 'You may not; it is a vote. He holds it up to the light for you, though. It has been given very sad eyes. He says that it has gone down as spoiled, and he does not look happy about it', gain: { stress: -5 } },
  ],
});

/** What you did at the end of the plank, as you remember it twenty years on. */
const THEN: string[] = ['',
  'You have stood in that place yourself, with your hand out. You were very young, and they showed you, or most of them did. You have not thought about it for years. You think about it now.',
  'You stood in that place yourself once, and turned your back, and looked at some trees. At the time you had no idea whether it was the right thing. Here is a man making a law of it.',
  'You stood in that place yourself, the first summer, and asked your men what they had written. One of them lied to you. You have had twenty years to work out which, and have it down to three.',
  'You came along that gangway the first summer, and a man had his hand out at the end of it, and you showed him. You can still feel where he patted your arm.',
  'You came along that gangway the first summer, and a man had his hand out at the end of it, and you shook it. You still have hopes of that being what they say about you when you are dead.',
  'You came along that gangway the first summer with your thumb over a name. You would have been glad of a narrower one.'];
scene({
  id: 'hg_tab_narrow', key: 'tabella', n: [4, 4], image: '📣', title: 'Room for One', who: (s) => votes(s) && marked(s, 'tab') > 0,
  text: (s) => `A tribune wants the gangways made narrower. It does not sound like much. At present there is room at the end for a man to stand and put out his hand; and he has measured it, and when he has finished there will be room for a voter, and for nobody else.\n\nHis name is Marius. He is a soldier from Arpinum. The consul Cotta sent for him, to explain himself to the Senate, and he came, and explained that if they did not leave it alone he would have the consul put in prison. The carpenters are at work already.\n\n${THEN[marked(s, 'tab')] ?? THEN[1]}`,
  choices: [
    { label: 'Go and watch the carpenters.', say: 'They have a boy walking up and down the plank with his elbows out, to get the width. He has done it since breakfast. He is taking it very seriously. You stay longer than you had meant to', gain: { stress: -5, by: [['populares', 2]] } },
    { label: 'Speak for the law.', check: { stat: 'oratory', dc: 11, say: 'You say what you remember. It sounds smaller than it was. A man at the front wants to know why you did not say so then', gain: { by: [['populares', 2], ['optimates', -4]], stress: 2 } }, say: 'You tell them about the end of the gangway, and the hand, and leave out whose. A good many of them have gone quiet, and are looking at their own', gain: { pop: 4, dig: 3, by: [['populares', 5], ['optimates', -5]] } },
    { label: 'Say in the Forum that an honest man shows his vote.', say: '"So he does," says somebody, "when he\'s asked nicely"; and there is a laugh, of a kind. But some old men come up to you afterwards. They had thought that nobody of your age remembered', gain: { by: [['optimates', 6], ['populares', -4]], inf: 3 } },
  ],
});

chain('chaldaei', 'Ten Days', 'hg_stars_notice');
scene({
  id: 'hg_stars_notice', key: 'chaldaei', n: [1, 1], image: '✨', title: 'Ten Days', who: votes,
  text: () => 'The praetor Hispalus has put up a notice. All astrologers are to be out of Rome, and out of Italy, within ten days, since they make a living by telling lies about the stars to people who are not very bright. There is a crowd round it. Most of them are wondering whether they ought to have known.\n\nYou have one in your street. He has sat by the fountain for nine years under a piece of blue cloth. He says that he comes from Babylon, and his mother, who brings him his dinner, says that he comes from Puteoli. He is selling the stool, the cloth and a brass globe with a dent in it. He will do your stars for half price, he says, while he still has them.',
  choices: [
    { label: 'Have your stars done, at half price.', say: 'He takes a long time over it. "You are going to be asked for something," he says, "and you will give it; and afterwards you will always think that you offered." Then he asks you for the loan of a mule', gain: { money: -20, stress: -4 } },
    { label: 'Find him a cart as far as the harbour.', say: 'He goes on the ninth day with the globe in his lap, wrapped in a blanket. He tells you that he had seen it coming for months. You ask him why, in that case, he paid the rent up to the winter. He is still thinking about it when they turn the corner', gain: { money: -45, pop: 2, stress: -3 } },
    { label: 'Ask him how it is really done.', say: 'He looks up and down the street. Then he shows you: the twelve houses, and the tables, and the sums, which are real sums, and hard. "All that part is true," he says. "It\'s only when you get to the people"', gain: { up: 'learning' } },
    { label: 'Buy the globe.', say: 'It has all the stars on it, and the dent is in the Bear. He tells you that you can put a lamp behind it. His mother holds your hand for a moment, and says that he was always a clever boy', gain: { money: -90, dig: 1, stress: -5 } },
  ],
});

const law = /Gabinius carries his ballot law/;
day({ id: 'tab_aloud', at: [-139, 4], ready: fastiOnRails, scenes: (s) => (votes(s) ? ['hg_tab_aloud'] : []), tells: law });
day({ id: 'tab_wax', at: [-139, 6], ready: fastiOnRails, scenes: (s) => (votes(s) ? ['hg_tab_wax'] : []) });
day({ id: 'stars', at: [-139, 9], ready: fastiOnRails, scenes: (s) => (votes(s) ? ['hg_stars_notice'] : []),
  news: () => 'The praetor Hispalus gives the astrologers ten days to be out of Rome and out of Italy. Several of them say that they had expected it.' });
day({ id: 'tab_narrow', at: [-119, 4], ready: fastiOnRails, scenes: (s) => (votes(s) && marked(s, 'tab') ? ['hg_tab_narrow'] : []),
  news: () => 'The tribune C. Marius has the voting gangways made narrower, so that nobody at the end of one can see a man\'s tablet. The consul Cotta objected, and was threatened with prison.' });
