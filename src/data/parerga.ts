// Side projects (R898): what a man does beside everything else, for months, because he wants to. A book, a question that he
// cannot leave alone, work for a man who can pay or remember it, something made with his own hands. What each asks, what it
// leaves him for the rest of his life, and its two turning points. The rules are engine/parergon.ts.
import type { Gain } from '../engine/scenae';
import type { StatKey } from '../engine/types';

export type SideGroup = 'write' | 'seek' | 'serve' | 'make';
/** What a finished one is worth for good. Shares of one, but for `month` (denarii) and `year` (each January). */
export interface SideEdge { trial?: number; speech?: number; battle?: number; trade?: number; land?: number; ill?: number; build?: number; /** strength in an election */ vote?: number; month?: number; year?: Gain; pay?: { of: string[]; n: number } }
/** `q`: better or worse work, five in a hundred at the end for each; `w`: days' work saved (or lost, below nought). */
export interface SidePick { say: string; then: string; g?: Gain; q?: number; w?: number; k?: StatKey; d?: number; bad?: string; bg?: Gain; bq?: number; bw?: number }
export interface SideScene { title: string; image: string; text: string; opts: SidePick[] }
export interface Side {
  id: string; group: SideGroup; name: string; /** "You are writing …" */ doing: string; desc: string;
  k: StatKey; d: number; /** days' work */ need: number; /** courses that help */ helps?: string[];
  from: number; cost?: number; ask?: 'war' | 'land' | 'law' | 'votes' | 'born';
  fame?: Gain; /** what it fetches, or what he is paid, in denarii */ pay: number; edge: SideEdge;
  scenes: (n: string) => [SideScene, SideScene];
  won: string; lost: string;
}
export const GROUPS: Record<SideGroup, string> = { write: 'Write a book', seek: 'Find something out', serve: 'Work for somebody', make: 'Make something' };

export const SIDES: readonly Side[] = [
  // ——— books ———
  { id: 'history', group: 'write', name: 'The Story of Your Own Times', doing: 'the story of your own times', desc: 'What happened, who did it, and who says now that he did not.', k: 'learning', d: 10, need: 14, helps: ['rhetoric', 'rhodes'], from: 20,
    fame: { dignitas: 6, influence: 4 }, pay: 500, edge: { speech: 0.03, year: { dignitas: 1 } },
    won: 'People who were there say that it was like that. Two of them say it in tears', lost: 'It is very full. It is so full that nobody has got past the first winter',
    scenes: () => [
      { title: 'The Man Who Was There', image: '📜', text: 'You have found a man who was there. He is eighty, he lives over a dyer\'s, and he remembers all of it. He also remembers it quite differently from the general, whose grandson is a neighbour of yours.', opts: [
        { say: 'Write what the old man says.', then: 'You write it down as he says it, with the swearing. The neighbour does not greet you at the fountain any more', q: 3, g: { influence: -3 } },
        { say: 'Write both, and let them read and choose.', then: 'It makes a strange chapter. It makes a good one', k: 'learning', d: 9, q: 2, bad: 'You have been so fair to both of them that nobody can tell who won', bq: -1 },
        { say: 'Write it the general\'s way.', then: 'The grandson sends a jar of honey. The old man asks you to read it to him, and then he asks you to stop', q: -2, g: { influence: 4 } },
      ] },
      { title: 'The Year With Nothing in It', image: '🖋', text: 'There is a year in the middle with nothing in it. You have asked everybody. In the whole of that year, it seems, nobody did anything, or else nobody wishes to say what.', opts: [
        { say: 'Go through the public records until you find it.', then: 'It was in the accounts of the water board. It always is. You have a chapter now that no one else has', q: 3, w: -2 },
        { say: 'Make a good speech for somebody, and put it there.', then: 'It is the best thing in the book. You have begun to believe that he said it', k: 'oratory', d: 8, q: 2, bad: 'You read it to a friend, and he asks you which play it is from', bq: -2 },
        { say: 'Write: "In this year nothing worth telling was done."', then: 'It is honest, and short, and you go on to the next', w: 2, q: -1 },
      ] },
    ] },
  { id: 'war', group: 'write', name: 'A Book on War', doing: 'a book on war', desc: 'How it is really done, by one who has slept in it.', k: 'martial', d: 9, need: 12, helps: ['war'], from: 20, ask: 'war',
    fame: { dignitas: 5, popularity: 2 }, pay: 400, edge: { battle: 0.03 },
    won: 'A tribune has been seen reading it on a horse', lost: 'The soldiers say that it is all true, and that they knew it',
    scenes: () => [
      { title: 'The Chapter on Running Away', image: '🛡', text: 'You have come to the chapter on running away. You know a good deal about it. Everyone who was ever in a line knows a good deal about it, and there is not one book that has it in.', opts: [
        { say: 'Put it in, with yourself in it.', then: 'You write down which way you were looking, and for how long. It is four lines. It is the truest thing you have ever set down', q: 4, g: { dignitas: -2 } },
        { say: 'Put it in, and say that it was another man.', then: 'Nobody is deceived, and everybody is grateful', q: 2 },
        { say: 'Leave it out.', then: 'The line in your book never breaks. It reads very well in the country', q: -1, w: 1 },
      ] },
      { title: 'Beans on the Table', image: '⚔', text: 'You cannot get the battle right. You have it laid out on the table in beans. The black beans ought to have lost, and however you move them, they win.', opts: [
        { say: 'Send for your old centurion, and ask him.', then: 'He looks for some time. Then he moves one bean. "Mud," he says', k: 'martial', d: 7, q: 3, bad: 'He looks for some time. Then he eats one, and says that he was on the other wing', bq: 0 },
        { say: 'Walk the ground yourself.', then: 'It is a week there and back. There is a ditch. Nobody had ever told you that there was a ditch', q: 3, w: -2, g: { money: -60 } },
        { say: 'Write that it was the gods.', then: 'It usually is', q: -1, w: 1 },
      ] },
    ] },
  { id: 'farm', group: 'write', name: 'A Book on Farming', doing: 'a book on farming', desc: 'Dung, oxen, and what the bailiff is not telling you.', k: 'stewardship', d: 9, need: 12, helps: ['agronomy'], from: 20, ask: 'land',
    fame: { dignitas: 3, popularity: 3 }, pay: 450, edge: { land: 0.06, pay: { of: ['agricola'], n: 0.1 } },
    won: 'It has dung on every page within a month, which is what you wrote it for', lost: 'It is read by men in town who mean to have a farm one day',
    scenes: () => [
      { title: 'The Bailiff Reads It', image: '🌾', text: 'You have given your bailiff the chapter on pigs to look at. He brings it back with great care, in both hands. He says that it is very fine. He says it twice. He does not look at you.', opts: [
        { say: 'Ask him what is wrong with it.', then: 'It takes until dark. You have never kept a pig right in your life, it seems. It is all in the book now', q: 3, w: -1 },
        { say: 'Make him keep the pigs by the book for a month.', then: 'The pigs do well. He stands and looks at them as if they had gone over to the enemy', k: 'stewardship', d: 9, q: 3, bad: 'Two of them die. He brings you the page that they died of', bg: { money: -80 }, bq: -1 },
        { say: 'Thank him, and go on to sheep.', then: 'He goes away with a light step', w: 1 },
      ] },
      { title: 'What Your Neighbour Does', image: '🌾', text: 'The old man over the wall gets half as much again from the same hill. He will not say how. He has never said how. He leans on the wall, and watches you look.', opts: [
        { say: 'Get up before him, and see.', then: 'He waters at night. That is all it is. You lie in the wet grass and could laugh', k: 'intrigue', d: 7, q: 3, bad: 'He finds you lying in his beans at four in the morning, and there is no good way to explain it', bg: { dignitas: -2 } },
        { say: 'Buy him a dinner, and ask.', then: 'He tells you over the pears. He had only wanted to be asked, he says, and nobody had for thirty years', q: 2, g: { money: -50 } },
        { say: 'Write that it is the soil.', then: 'He buys the book, when it is out. He is very pleased with that page', q: -1, w: 1 },
      ] },
    ] },
  { id: 'lawbook', group: 'write', name: 'Questions of Law', doing: 'a book of questions of law', desc: 'The cases that everybody argues about, and the answer, which is yours.', k: 'learning', d: 11, need: 14, helps: ['law', 'edict', 'sacred_law'], from: 20, ask: 'law',
    fame: { dignitas: 5, influence: 6 }, pay: 700, edge: { trial: 0.04, pay: { of: ['advocate', 'jurist'], n: 0.1 } },
    won: 'A judge has given judgment out of it, and did not say where he got it', lost: 'It is correct. It lies on a great many shelves, being correct',
    scenes: () => [
      { title: 'The Ox That Was Sold Twice', image: '⚖', text: 'An ox was sold in the morning to one man and in the evening to another. Each of them paid. Then it was struck by lightning. You have been on this ox for eleven days.', opts: [
        { say: 'Follow the old masters.', then: 'They agree with each other, and now you agree with them. It is a comfortable page', q: 1, w: 1 },
        { say: 'Say what you think yourself.', then: 'It comes to you in the bath. The evening man has no ox, but he has an action. You write it down wet', k: 'learning', d: 11, q: 4, bad: 'You send it to an old jurist, who sends it back. He has written one word on it, and it is "Why?"', bq: -2 },
        { say: 'Put it to the whole table at dinner.', then: 'They shout until midnight. In the morning there are three new arguments, and one broken cup', q: 2, g: { money: -60, influence: 2 } },
      ] },
      { title: 'A Case That Is Still Warm', image: '⚖', text: 'You have the perfect case for the chapter on guardians. It is real, and it is from last year. The guardian is alive and well known, and he comes out of it very badly.', opts: [
        { say: 'Put it in with the names.', then: 'It is a brave page. He sends a man to say that he has read it', q: 3, g: { influence: -5, dignitas: 2 } },
        { say: 'Call them all Titius.', then: 'Everybody knows which Titius. He cannot say that he minds without saying that it is he', k: 'intrigue', d: 7, q: 3, bad: 'There are four Titiuses in the case by the end of it, and nobody can tell who was robbed', bq: -1 },
        { say: 'Ask him first.', then: 'He says that he would be so grateful if you did not. He is quite grateful', q: -1, g: { money: 250 } },
      ] },
    ] },
  { id: 'comedy', group: 'write', name: 'A Comedy', doing: 'a comedy', desc: 'Two old men, one clever slave and a door.', k: 'oratory', d: 10, need: 12, helps: ['rhetoric', 'actio'], from: 16,
    fame: { popularity: 9 }, pay: 700, edge: { year: { popularity: 1 }, pay: { of: ['scriptor'], n: 0.1 } },
    won: 'They laugh at the door. They laugh whenever anybody so much as looks at the door', lost: 'In the third act there is a rope-walker down the street, and then there is nobody',
    scenes: () => [
      { title: 'The Miser', image: '🎭', text: 'You have read the first act to some friends, and they laughed until one of them had to lie down. It is the miser. It is the man across the street, to the life. He is coming to dinner on the ninth, and he means to ask how it goes.', opts: [
        { say: 'Keep him as he is.', then: 'He hears it read. He laughs more than anybody. "I know a man just like that," he says', k: 'oratory', d: 9, q: 4, bad: 'He hears it read. He goes on cutting up his meat, smaller and smaller', bg: { stress: 4, influence: -2 }, bq: 1 },
        { say: 'Give him a limp and a parrot.', then: 'Nobody will know him now. The parrot turns out to be the best part', q: 2 },
        { say: 'Make him a pimp instead. There is always a pimp.', then: 'It gets its laugh. It is the laugh that it always gets', q: -1, w: 1 },
      ] },
      { title: 'The Manager', image: '🎭', text: 'The manager likes it. He likes all of it. There is just one thing. He has a bear, he says. He has only had it since the spring, and it is eating its head off.', opts: [
        { say: 'There will be no bear.', then: '"No bear," he says sadly. He goes and tells it', q: 2, g: { popularity: -1 } },
        { say: 'Write in a bear.', then: 'It comes on in the fourth act, sits down, and looks at the old man. You could not have written that look', k: 'oratory', d: 10, q: 3, g: { popularity: 2 }, bad: 'It comes on in the first act, and will not go off', bq: -2 },
        { say: 'Buy him a cheaper bear: a man in a skin.', then: 'The man in the skin has views about his part. He is not bad', q: 1, g: { money: -60 } },
      ] },
    ] },
  { id: 'verses', group: 'write', name: 'A Book of Verses', doing: 'a book of verses', desc: 'Small ones. Nobody need know that it took a year.', k: 'learning', d: 9, need: 10, helps: ['rhetoric', 'philosophy_academy'], from: 14,
    fame: { influence: 6, popularity: 3 }, pay: 200, edge: { year: { influence: 1 }, pay: { of: ['scriptor'], n: 0.1 } },
    won: 'You hear two lines of it from a litter that is going the other way', lost: 'Your friends say that it is very short, and that they liked that',
    scenes: () => [
      { title: 'One Word', image: '🖋', text: 'It is one word. Everything else in the poem is right, and has been since the spring. It should be a bird, and it should have three syllables, and it should not be funny.', opts: [
        { say: 'Wait for it.', then: 'It comes in the middle of a funeral. You have to stand there with it until they have finished', q: 3, w: -2 },
        { say: 'Steal one from a Greek.', then: 'Nobody has noticed. One old man looked up', k: 'learning', d: 8, q: 2, bad: 'Three people send you the poem that it is from', bq: -1, bg: { dignitas: -1 } },
        { say: 'Make it a sparrow.', then: 'It is always a sparrow', w: 1, q: -1 },
      ] },
      { title: 'To Whom?', image: '🖋', text: 'There are nine poems in it to somebody, and you have not put a name. Everybody who has read them has come to you, quite privately, to say who it is. So far it is six different people.', opts: [
        { say: 'Say nothing at all.', then: 'You smile. You have never been so much talked about for anything that you did', q: 2, g: { influence: 2 } },
        { say: 'Say that it is nobody: it is about grammar.', then: 'Nobody believes it, but the grammarians are pleased, and there are a great many of them', k: 'oratory', d: 7, q: 2, g: { popularity: 2 }, bad: 'They believe you. They read it again, to look at the grammar', bq: -2 },
        { say: 'Take the nine out.', then: 'It is a more respectable book. It is about trees now, mostly', q: -2, g: { dignitas: 2 } },
      ] },
    ] },
  // ——— questions ———
  { id: 'roads', group: 'seek', name: 'A Map of the Roads', doing: 'a map of the roads', desc: 'How far it is to everywhere, and where there is water.', k: 'stewardship', d: 9, need: 14, helps: ['geometry'], from: 16,
    fame: { dignitas: 3, popularity: 3 }, pay: 900, edge: { trade: 0.05, pay: { of: ['negotiator'], n: 0.1 } },
    won: 'A muleteer has put his finger on it, and told you that there is a better inn', lost: 'There are two towns on it that turn out to be the same town',
    scenes: () => [
      { title: 'Two Muleteers', image: '🐎', text: 'The first muleteer says that it is four days over the pass. The second says that it is nine. Both have done it all their lives. By now they are both standing up.', opts: [
        { say: 'Ask each of them where he sleeps.', then: 'The first does not sleep. It is four days if you hate your mules. You write down both', k: 'stewardship', d: 8, q: 3, bad: 'It comes out that the second has a wife on the way, and after that there is no more to be learnt tonight', bq: 0 },
        { say: 'Pay a man to walk it and count.', then: 'He comes back with a string of knots and no soles to his shoes. It is six', q: 3, g: { money: -90 } },
        { say: 'Write six and a half.', then: 'It is between them, and so, somewhere, is the truth', w: 1, q: -1 },
      ] },
      { title: 'The Edge', image: '📜', text: 'You have come to the edge. Beyond this there is only what people say: dog-headed men, a sea made of mud, and a king who is always asleep. There is a good deal of empty parchment.', opts: [
        { say: 'Leave it empty.', then: 'It is the bravest thing on the map. People look at that part the longest', q: 2, g: { popularity: -1 } },
        { say: 'Find somebody who has been.', then: 'There is a sailor. There is no mud. There is a great deal of amber, and he draws you where', k: 'intrigue', d: 8, q: 4, bad: 'There is a sailor, and he has been everywhere, for as long as you go on buying the wine', bg: { money: -60 }, bq: 0 },
        { say: 'Draw the dog-headed men.', then: 'Nobody asks about the distances any more. They all want to see the dog-headed men', q: -2, g: { popularity: 4 } },
      ] },
    ] },
  { id: 'stars', group: 'seek', name: 'What the Stars Do', doing: 'a long watch on the stars', desc: 'A roof, a stick, a bowl of water, and a year of cold feet.', k: 'learning', d: 9, need: 12, helps: ['philosophy_academy', 'geometry'], from: 12,
    fame: { dignitas: 2, influence: 3 }, pay: 300, edge: { trade: 0.02, pay: { of: ['philosophus', 'teacher'], n: 0.1 } },
    won: 'You said that the moon would go dark on that night, and it did, and your neighbours have been very polite since', lost: 'You said that the moon would go dark, and half the street sat up for it. It was a beautiful full moon',
    scenes: () => [
      { title: 'One That Moves', image: '🌙', text: 'There is a small red one, and it has gone backwards. You have it written down, night after night, with a stick and a bowl of water. It went forward, it stopped, and for forty nights it has gone back.', opts: [
        { say: 'Watch it until it turns again.', then: 'It turns. You are the only one on the roof, and there is nobody to tell, so you tell the cat', q: 4, w: -2 },
        { say: 'Look for it in the Greeks.', then: 'They knew. They drew a little wheel on a big one, and it goes round and it fits. You could weep for the neatness of it', k: 'learning', d: 9, q: 3, bad: 'They knew. There are five of them who knew, and no two agree', bq: 0 },
        { say: 'You made a mistake with the stick.', then: 'You move the stick. It is easier on the mind', q: -2, w: 1 },
      ] },
      { title: 'A Lady at the Foot of the Ladder', image: '🌙', text: 'It has got about that you know the stars. There is a lady at the foot of the ladder, with a maid and a purse. She would like to know when her husband will die. She does not say whether she hopes that it is soon.', opts: [
        { say: 'Tell her that the stars do not know.', then: 'She looks at you with real pity. All those nights, and nobody had told you', q: 2 },
        { say: 'Tell her that he will bury her.', then: 'She is good to him after that, out of spite, they say. He sends you a ham', k: 'intrigue', d: 7, g: { money: 120, influence: 2 }, bad: 'She tells everybody, and now there are nine of them at the foot of the ladder', bq: -1 },
        { say: 'Take the purse, and say the spring.', then: 'You do not look at the sky that night. It is there, though', q: -2, g: { money: 200, stress: 3 } },
      ] },
    ] },
  { id: 'herbs', group: 'seek', name: 'Which Remedies Work', doing: 'a trial of old remedies', desc: 'Two hundred cures. You mean to find out which of them are only soup.', k: 'learning', d: 10, need: 14, helps: ['medicine', 'surgery'], from: 16,
    fame: { popularity: 6, influence: 2 }, pay: 600, edge: { ill: 0.9, pay: { of: ['medicus'], n: 0.1 } },
    won: 'There are eleven. Out of two hundred, there are eleven that do something, and now people know which', lost: 'They all work, if you ask the people who sell them. They nearly all work, if you ask the sick',
    scenes: () => [
      { title: 'The Cabbage', image: '🌿', text: 'The old people cured everything with cabbage. You gave it to ten people with the cough, and nothing to ten more. The ten with the cabbage are no better. They are very sure that they are.', opts: [
        { say: 'Do it all again with twenty.', then: 'It is not the cabbage. You have it in two columns. It gives you a feeling that you cannot put a name to', q: 4, w: -2 },
        { say: 'Give the others something that only looks like cabbage.', then: 'They get better too! They all get better! You have to sit down', k: 'learning', d: 10, q: 4, bad: 'One of them was a cook, and he says what it was, and then they all know', bq: -1 },
        { say: 'Write that cabbage is good.', then: 'You have never had so many letters agreeing with you', q: -2, g: { popularity: 2 } },
      ] },
      { title: 'The Blue Flower', image: '🌿', text: 'The old woman on the marsh road has a blue flower that brings a fever down. You have seen it bring one down. Of six goats that you gave it to, though, one is dead.', opts: [
        { say: 'Take some yourself, and write down what happens.', then: 'Your lips go cold, and then your hands. You write "hands". In the morning you are well, and you know how much', k: 'stewardship', d: 8, q: 4, bad: 'The writing stops in the middle of a word. They find you in time', bg: { health: -6 }, bq: 1 },
        { say: 'Go on with goats.', then: 'You get through a good many goats. The dose is what one can hold on the nail of the thumb', q: 3, w: -1, g: { money: -80 } },
        { say: 'Leave it out. Somebody would die of it.', then: 'The old woman goes on giving it. She has always known about the thumb', q: -1, g: { stress: -2 } },
      ] },
    ] },
  { id: 'stones', group: 'seek', name: 'The Old Stones', doing: 'the history of your own family', desc: 'Who your people were. There are stones, if you can find them, and read them.', k: 'learning', d: 8, need: 10, helps: ['sacred_law'], from: 12, ask: 'born',
    fame: { dignitas: 5 }, pay: 250, edge: { year: { dignitas: 1 }, vote: 1 },
    won: 'You have them all, back to a man who owed somebody for a cow', lost: 'You have four generations, and a gap, and then, you say, Aeneas',
    scenes: () => [
      { title: 'Under the Ivy', image: '⚱', text: 'It is your name. You have the ivy off it with your hands, and it is your name, on a stone by a road that nobody uses. Under the name it says what he did. He was hanged.', opts: [
        { say: 'Find out for what.', then: 'He had spoken for some people who could not pay, and he would not take it back. You stand there for some time', k: 'learning', d: 8, q: 4, g: { dignitas: 2 }, bad: 'It was sheep. It was a great many sheep', bq: 1 },
        { say: 'Write it all down as it is.', then: 'Three cousins that you did not know you had come to ask you to take it out', q: 3, g: { stress: 2 } },
        { say: 'Put the ivy back.', then: 'It goes back quite easily. Somebody has done it before', q: -1 },
      ] },
      { title: 'The Man Who Sells Ancestors', image: '⚱', text: 'There is a man by the theatre who does this for people. He can have you come down from a king of Alba by Thursday. He has a very good hand, and old parchment, and he only wants to know which king.', opts: [
        { say: 'Show him the door.', then: 'He stops in it. "Everybody does, you know," he says. "You would be surprised who." You would not', q: 2 },
        { say: 'Buy the king, and say nothing about it.', then: 'Nobody can tell which part of it is his. He was worth the money', k: 'intrigue', d: 8, g: { money: -200, dignitas: 4 }, q: 1, bad: 'He has sold the same king to a man in the next street, and you meet', bg: { money: -200, dignitas: -4 } },
        { say: 'Pay him to help you read the real ones.', then: 'He can read anything. He is happier than you have ever seen a man be', q: 3, g: { money: -80 } },
      ] },
    ] },
  { id: 'engine', group: 'seek', name: 'A Better Crane', doing: 'a better crane', desc: 'Two wheels, one rope and a drawing that ought to work.', k: 'stewardship', d: 10, need: 14, helps: ['geometry', 'war'], from: 16, cost: 200,
    fame: { dignitas: 3, popularity: 4 }, pay: 1400, edge: { build: 0.05, month: 40, pay: { of: ['architectus', 'redemptor'], n: 0.1 } },
    won: 'One boy turns it with his hand, and eight hundredweight of marble goes up as if it had thought of it', lost: 'It does work. It needs eleven men, and the old one needed ten',
    scenes: () => [
      { title: 'It Breaks Here', image: '🧱', text: 'It breaks, and it breaks always in the same place. You have made the beam thicker three times. Now the beam is so thick that it is most of what the crane lifts.', opts: [
        { say: 'Make it thinner.', then: 'It bends. It does not break. It was never meant to stand still, and nobody had asked it', k: 'stewardship', d: 10, q: 4, bad: 'It goes through the roof of the shed, and the shed was not yours', bg: { money: -120 }, bq: 0 },
        { say: 'Ask a shipwright.', then: 'He looks at it with his head on one side, and says: "It wants to be a mast." So you make it a mast', q: 3, g: { money: -60 } },
        { say: 'Put iron round it.', then: 'It holds. It weighs as much as a house', q: 0, w: 1 },
      ] },
      { title: 'The Porters', image: '🧱', text: 'The porters have come to look. There are forty of them, and they stand in the yard with their arms folded. It lifts what nine men lift. They can count as well as you.', opts: [
        { say: 'Promise that nobody shall lose his place by it.', then: 'You will have to keep to that. They go away, and one of them says over his shoulder that the rope is wrong', q: 2, g: { popularity: 3, money: -100 } },
        { say: 'Let them try it.', then: 'In an hour it is their crane. They show you four things that are wrong with it, and hit one of them with a mallet', k: 'oratory', d: 8, q: 4, bad: 'One of them gets his hand in it. It is very quiet in the yard', bg: { money: -150, popularity: -3 }, bq: 1 },
        { say: 'Lock the gate.', then: 'They are there in the morning, too', q: -1, g: { popularity: -3 } },
      ] },
    ] },
  { id: 'baker', group: 'seek', name: 'Who Killed the Baker?', doing: 'the matter of the baker', desc: 'He was found in his own trough. His brother has the shop. Nobody has asked anybody anything.', k: 'intrigue', d: 9, need: 10, helps: ['law'], from: 14,
    fame: { popularity: 7, dignitas: 2 }, pay: 400, edge: { trial: 0.03, pay: { of: ['advocate'], n: 0.05 } },
    won: 'It was not the brother. It was the man who sold him the sand that he had been putting in the bread', lost: 'You stand up, and name the brother, and the brother was at Ostia. Forty people saw him there',
    scenes: () => [
      { title: 'Flour on the Stairs', image: '👁', text: 'There is flour on the stairs, and there are feet in it. They go up. You have looked three times, and there are none that come down. The brother says that it was always like that.', opts: [
        { say: 'Go up.', then: 'There is a window over the lane, and a thread of blue wool on the nail of it. Nobody in that house wears blue', k: 'intrigue', d: 8, q: 4, bad: 'The brother comes up behind you, and asks if you have seen enough. He has the long shovel', bg: { stress: 4 }, bq: 1 },
        { say: 'Ask the girl who sweeps.', then: 'Nobody had asked her. She had been waiting since the day it happened for somebody to ask her', q: 3, g: { money: -20 } },
        { say: 'Measure the brother\'s foot.', then: 'It is his foot. It is also half the street\'s', q: -1, w: 1 },
      ] },
      { title: 'A Present', image: '🗡', text: 'Somebody has left a loaf at your door. It is a good one, still warm. There is a knife in it, up to the handle, and no message. You suppose that that is the message.', opts: [
        { say: 'Find out who baked it.', then: 'Every baker stamps his bread. Whoever sent it did not think of that, and so he was not a baker', k: 'learning', d: 8, q: 4, bad: 'The stamp is the dead man\'s. You do not sleep very well', bg: { stress: 5 }, bq: 1 },
        { say: 'Carry it through the whole market, knife and all.', then: 'You ask at every stall whose it is. One man does not look up', q: 2, g: { popularity: 3, stress: 2 } },
        { say: 'Keep indoors for a while.', then: 'You eat the loaf. It seems a pity not to', q: -2, g: { stress: -2 } },
      ] },
    ] },
  // ——— work for somebody ———
  { id: 'letters', group: 'serve', name: 'Write His Letters', doing: 'letters in another man\'s name', desc: 'He has a great deal to say, and no idea how to say it.', k: 'oratory', d: 9, need: 10, helps: ['rhetoric', 'rhodes'], from: 16,
    pay: 700, edge: { speech: 0.02, pay: { of: ['scriba', 'scriptor'], n: 0.1 } },
    won: 'People have begun to say how well he writes. He has begun to believe it', lost: 'He has changed a word here and there, he says. He shows you. They are the verbs',
    scenes: (n) => [
      { title: 'The Letter He Should Not Send', image: '📜', text: `${n} is angry, and he has been walking up and down for an hour. You have it all. It is magnificent, and if he sends it he will have an enemy for the rest of his life. "Read me that last part again," he says.`, opts: [
        { say: 'Read it, and say that it will go in the morning.', then: 'In the morning he asks if it has gone. You say that the boy was ill. He breathes out', k: 'intrigue', d: 7, q: 4, bad: 'He gets up in the night, and sends it himself', bq: -2 },
        { say: 'Tell him that it is a mistake.', then: 'Nobody has told him that anything was a mistake since he was nine. He sits down', k: 'oratory', d: 9, q: 4, bad: 'He asks you what you are paid for', bq: -1, bg: { stress: 3 } },
        { say: 'Seal it, and send it.', then: 'It is what he wanted. It is also the best thing that you have written', q: -1, w: 1 },
      ] },
      { title: 'Something You Were Not Meant to See', image: '📜', text: `There is another man's letter in with the ones you are to answer. It is about money, and a judge. ${n} has gone to the baths. He did not mean you to see it, and he will wonder, later, whether you did.`, opts: [
        { say: 'Tell him that you have read it.', then: 'He looks at you for a long time. Then he moves the lamp nearer to you, and goes on dictating', q: 4, g: { stress: 2 } },
        { say: 'Put it back just as it was.', then: 'You put it back. You are not quite sure which way up it was', q: 1 },
        { say: 'Make a copy.', then: 'It is a small letter, and you write small. It is in your shoe when he comes in', k: 'intrigue', d: 9, g: { influence: 8 }, bad: 'He comes in for his oil flask', bq: -5, bg: { dignitas: -2 } },
      ] },
    ] },
  { id: 'accounts', group: 'serve', name: 'Untangle His Accounts', doing: 'another man\'s accounts', desc: 'Nine years of them, in three hands, in a fish basket.', k: 'stewardship', d: 9, need: 12, helps: ['agronomy'], from: 16,
    pay: 1000, edge: { month: 15, pay: { of: ['argentarius', 'scriba', 'publicanus'], n: 0.1 } },
    won: 'It comes out. It comes out to the last copper, and he has you do it again, only to watch', lost: 'It comes out a farm short. You are almost certain that there was a farm',
    scenes: (n) => [
      { title: 'The Steward\'s Mother', image: '🪙', text: `There is a payment every month to a Chrestilla. She is down as "fish". In nine years she has had more fish than the whole house of ${n}. She is the steward's mother, it turns out, and she is blind, and he has been here for thirty years.`, opts: [
        { say: 'Put it in the report.', then: 'The steward is gone by the evening. He leaves the keys in a row, in order', q: 3, g: { stress: 3 } },
        { say: 'Tell the steward that it stops today, and say no more.', then: 'He does not say anything. The next morning every book that you could not find is on your table', k: 'stewardship', d: 8, q: 4, bad: 'It stops. It begins again in the spring as "wicks", and somebody else finds it', bq: -2 },
        { say: 'Let it stand as fish.', then: 'You write "fish". It is a very small lie, and it is written very neatly', q: -2, g: { stress: -1 } },
      ] },
      { title: 'He Is Ruined', image: '🪙', text: `You have added it up four times, by daylight. ${n} has not got any money. He has a great deal of everything else, and he owes for all of it, and he is giving a dinner tonight for sixty.`, opts: [
        { say: 'Tell him before the dinner.', then: 'He listens to the end. "Well," he says, "they are on the way now." After the dinner he comes back, and the two of you begin to sell things', q: 4, g: { stress: 2 } },
        { say: 'Find him a way out first.', then: 'There is a lease, and there is a cousin, and if the one is set against the other he can stand until the vintage. You take him that', k: 'stewardship', d: 10, q: 5, bad: 'By the time that you have found it the creditors have found him', bq: -2 },
        { say: 'Ask for your pay today.', then: 'He pays you, out of the dinner', q: -2, g: { money: 400 } },
      ] },
    ] },
  { id: 'books', group: 'serve', name: 'Put His Books in Order', doing: 'the ordering of another man\'s books', desc: 'Four thousand rolls, and the mice have been choosing.', k: 'learning', d: 8, need: 10, helps: ['philosophy_academy', 'rhetoric'], from: 14,
    pay: 500, edge: { pay: { of: ['teacher', 'philosophus', 'scriptor', 'jurist'], n: 0.08 } },
    won: 'He can put out his hand now, in the dark, and have Euripides', lost: 'It is in a very good order. Only you know what it is',
    scenes: (n) => [
      { title: 'The One That Is Not Lost', image: '📚', text: `Everybody knows that it is lost. It has been lost for a hundred years. It is in your hand, behind the cookery, with a mouse's nest in the third act. ${n} has no idea that he owns it.`, opts: [
        { say: 'Run and tell him.', then: 'He cries. He really does. He has it read at dinner for a month, and the mouse\'s part as well', q: 4 },
        { say: 'Copy it first, at night, and then tell him.', then: 'You have all of it but the third act. He never asks why you look so tired', k: 'learning', d: 7, q: 3, g: { influence: 4 }, bad: 'You fall asleep on it, with the lamp', bq: -3, bg: { stress: 4 } },
        { say: 'It would fetch a great deal.', then: 'It does. It is lost again now. It was lost before', q: -3, g: { money: 600, stress: 4 } },
      ] },
      { title: 'What He Never Read', image: '📚', text: `Three in four have never been opened. You can tell by the glue. ${n} speaks of them at dinner, often, and warmly. Tonight you are asked to dine, and a real scholar is coming.`, opts: [
        { say: 'Tell him before dinner what is in them.', then: 'You give him one good line from each of nine. He uses seven, and he is splendid, and under the table he presses your foot', k: 'oratory', d: 7, q: 4, bad: 'He uses all nine, and every one of them about the wrong book', bq: -2 },
        { say: 'Sit by him, and help when he sticks.', then: 'He sticks four times. The scholar has noticed by the second. He is kind about it', q: 2 },
        { say: 'Talk to the scholar yourself.', then: 'It is the best evening of your life. It is not the best of his', q: -2, g: { influence: 5 } },
      ] },
    ] },
  { id: 'runaway', group: 'serve', name: 'Find a Man Who Ran', doing: 'the search for a man who ran', desc: 'A partner has gone, and so has the strongbox. Somebody wants both of them back, and quietly.', k: 'intrigue', d: 9, need: 10, from: 16,
    pay: 900, edge: { trial: 0.02, trade: 0.02 },
    won: 'He is selling cushions at the circus in a false beard. He seems glad that it is over', lost: 'You find the strongbox. It is under the bed it was always under, and it is empty',
    scenes: (n) => [
      { title: 'His Wife Has a New Cloak', image: '👁', text: `He has been gone for two months, and left his wife without a copper. That is what she says. She says it in a new cloak. ${n} would like you to be firm with her.`, opts: [
        { say: 'Admire the cloak.', then: 'She tells you where it was made. It is made only in one place. You thank her', k: 'intrigue', d: 7, q: 4, bad: 'She tells you that it was her mother\'s, and shows you the moth', bq: 0 },
        { say: 'Be firm with her.', then: 'She is a good deal firmer with you. But the boy at the door has heard it all, and wants a coin', q: 1, g: { money: -30, stress: 2 } },
        { say: 'Have the house watched.', then: 'On the ninth night somebody throws a pebble at the window', q: 3, w: -1, g: { money: -50 } },
      ] },
      { title: 'His Side of It', image: '🚪', text: `You have him. He is in a room over a stable, with one candle, and he does not run. He asks if he may tell you why. It is not a long story. If it is true, it is ${n} who ought to have run.`, opts: [
        { say: 'Bring him back, and say what he told you.', then: 'You say it standing up, in front of both of them. It is very quiet. They settle it that night, and each of them is ashamed', k: 'oratory', d: 9, q: 4, bad: 'You say it, and they both turn on you', bq: -2 },
        { say: 'Bring him back.', then: 'It is what you were asked to do. He goes in front of you down the stairs, holding the candle', q: 2, g: { stress: 3 } },
        { say: 'You found the room empty.', then: 'You give him until dark. In the spring somebody sends you a cheese, with no name on it', q: -4, g: { stress: -4, money: 200 } },
      ] },
    ] },
  { id: 'canvass', group: 'serve', name: 'Run His Election', doing: 'another man\'s election', desc: 'He wishes to be loved by eighteen thousand people before the vote.', k: 'intrigue', d: 9, need: 10, helps: ['rhetoric'], from: 17, ask: 'votes',
    pay: 800, edge: { vote: 3 },
    won: 'He is in, and he says that he could not have done it without you, and for once it is true', lost: 'He came in sixth. There were six',
    scenes: (n) => [
      { title: 'The Nomenclator Has a Cold', image: '🗳', text: `The slave who knows everybody's name has lost his voice. ${n} is standing in the middle of the Forum with his hand out. A man is coming towards him and beaming, and he has no idea who it is. He looks at you.`, opts: [
        { say: 'Say a name, loudly. Any name.', then: '"Rufus!" he says. It is Rufus. You have no notion how you knew', k: 'intrigue', d: 8, q: 4, bad: '"Rufus!" he says. Rufus is dead. This is the man who got his house', bq: -2 },
        { say: 'Walk up to the man first, and ask after his family.', then: 'You have his name and three of his children out of him before he gets there', q: 3, g: { stress: 1 } },
        { say: 'Have him embrace everybody, and say no names.', then: 'He embraces two hundred people. By noon it is being talked of, and not as you meant', q: 0, g: { popularity: 1 } },
      ] },
      { title: 'The Man With the Bags', image: '🗳', text: `A man has come who does tribes. He can do you four of them by the end of the month, he says. He puts his price on the table in small bags, so that you can see what it will look like. ${n} has left the room, so that he need not know.`, opts: [
        { say: 'Send him away.', then: 'He goes across the street, to the other man. You were afraid of that. You sleep, though', q: -1, g: { dignitas: 2, stress: -2 } },
        { say: 'Buy two tribes.', then: 'They vote as they were paid to, and one of them cheers', k: 'intrigue', d: 8, q: 4, bad: 'They take the money, and they vote as they please. They have been doing it since before you were born', bq: -1, bg: { dignitas: -1 } },
        { say: 'Follow him, and see who else he calls on.', then: 'You have a list. You show it to the other side, and the other side becomes very mild', q: 3, g: { influence: 3, stress: 2 } },
      ] },
    ] },
  { id: 'hisson', group: 'serve', name: 'Teach His Son', doing: 'the schooling of another man\'s son', desc: 'He is twelve. There have been four before you.', k: 'learning', d: 8, need: 12, helps: ['rhetoric', 'philosophy_academy', 'law'], from: 18,
    pay: 700, edge: { year: { influence: 1 }, pay: { of: ['teacher', 'philosophus'], n: 0.1 } },
    won: 'He stands up at his father\'s table, and says forty lines, and then says what is wrong with them', lost: 'He can do your voice. It is very like. It is all he can do',
    scenes: (n) => [
      { title: 'The Frog', image: '🐍', text: `There is a frog in your shoe. You have put your foot in it. The boy is looking at his tablet with enormous attention. The four before you all went to ${n} about the frog, and where are they now?`, opts: [
        { say: 'Ask him what kind it is.', then: 'He tells you. He tells you for an hour. He knows more about frogs than Aristotle does, so you give him Aristotle, to correct', k: 'learning', d: 7, q: 5, bad: '"A wet one," he says', bq: -1 },
        { say: 'Put it in his.', then: 'He puts his foot in it. There is a silence. Then he laughs until he is ill, and after that he is yours', k: 'oratory', d: 7, q: 4, bad: 'It is his father\'s shoe', bq: -3 },
        { say: 'Go to his father.', then: 'He is beaten. He learns what you set him, word for word, and he never looks at you', q: 0, g: { stress: 2 } },
      ] },
      { title: 'He Cannot Do It', image: '📚', text: `He cannot do it. You have seen it for some time. He is a good boy, and he works, and he will never be a speaker. ${n} tells everyone that the boy will be consul, and looks at you to hear you say so.`, opts: [
        { say: 'Say what he can do.', then: 'You say that he can draw a ship so that a shipwright would build it. His father looks at the drawing for a long time. He had not been shown it', k: 'oratory', d: 9, q: 5, bad: 'His father hears only the first half', bq: -3 },
        { say: 'Say that he is coming on.', then: 'He is. He is coming on slowly, in another direction', q: -1, w: 1 },
        { say: 'Work him harder.', then: 'He gets forty lines by heart, and he walks in his sleep', q: 2, g: { stress: 3 } },
      ] },
    ] },
  // ——— things made ———
  { id: 'vines', group: 'make', name: 'Plant a Vineyard', doing: 'a new vineyard', desc: 'One south slope, four thousand cuttings, and some years of looking at the sky.', k: 'stewardship', d: 9, need: 14, helps: ['agronomy'], from: 18, cost: 600, ask: 'land',
    fame: { influence: 3, popularity: 2 }, pay: 2200, edge: { month: 60, pay: { of: ['agricola'], n: 0.08 } },
    won: 'You hold it up to the light, and then there is no more talking', lost: 'It will do for the men. The men say that it will do for the mules',
    scenes: () => [
      { title: 'The Top of the Slope', image: '🍷', text: 'The cheap half of the slope is at the bottom. The good half is at the top, and there is a very old olive in the middle of it. It was there before Rome was. It gives nothing. Your men have brought the axe, and they are not looking at it.', opts: [
        { say: 'Plant round it.', then: 'You lose four rows. The men plant the rest as if somebody had given them something', q: 3 },
        { say: 'Cut it down.', then: 'It takes three days. There is a horseshoe inside it, right in the middle, grown in', q: 2, w: 1, g: { stress: 3 } },
        { say: 'Graft it.', then: 'You are told that it cannot be done at that age. In the spring there is one green leaf, like a hand', k: 'stewardship', d: 10, q: 5, bad: 'It had stood since the kings, and it dies in a month. Nobody says anything', bq: 0, bg: { stress: 4 } },
      ] },
      { title: 'Four Nights of Frost', image: '🍷', text: 'It is clear, and there is no wind, and the stars are very large. It is the end of April. There will be frost by morning on everything that you have planted.', opts: [
        { say: 'Get everybody up, and light fires between the rows.', then: 'There are forty of you, black to the eyes, walking up and down with wet straw until the sun comes. You lose nine vines', q: 4, g: { stress: 3, money: -40 } },
        { say: 'Go by the old men: they say that it will turn.', then: 'At the worst hour the wind gets up from the sea. They do not even look pleased', k: 'learning', d: 9, q: 3, bad: 'They have never seen it not turn, they say, in the morning, looking at it', bq: -4 },
        { say: 'Pray, and go to bed.', then: 'Half of it is black. Half of it is not. You cannot see that there is any system in it', q: -1 },
      ] },
    ] },
  { id: 'horse', group: 'make', name: 'Bring On a Racing Horse', doing: 'a racing horse', desc: 'He is two, he is black, and he has already bitten the man who sold him.', k: 'stewardship', d: 9, need: 12, from: 16, cost: 500,
    fame: { popularity: 8 }, pay: 2400, edge: { month: 30, year: { popularity: 1 } },
    won: 'He goes round the last turn on the inside, where there was no room, and then he does not want to stop', lost: 'He runs beautifully, for as long as nobody is running next to him',
    scenes: () => [
      { title: 'Nobody Can Hold Him', image: '🐎', text: 'He has put three grooms over the fence. The fourth is a girl of eleven who brings the water. She is standing under his neck, and she has hold of his ear, and she is telling him something.', opts: [
        { say: 'Give him to her.', then: 'She sleeps in the straw. He will go for nobody else, but for her he will go through a wall', q: 4, g: { money: -30 } },
        { say: 'Learn it from her.', then: 'It is not what you say to him, she tells you. It is that you have to mean it. You are on your back in the mud only twice', k: 'martial', d: 8, q: 5, bad: 'You mean it. He can tell that you also mean to be obeyed', bg: { health: -4 }, bq: 1 },
        { say: 'Send for a hard man with a whip.', then: 'He goes round when he is told to now. He used to look about him', q: -2, w: 2 },
      ] },
      { title: 'A Man at the Fence', image: '🐎', text: 'A man has been leaning on the fence every morning for a week. Today he has a purse with him. He says what is in it. It is a good deal, for a horse who has never run. "He will be lame by the summer," he says. "They often are."', opts: [
        { say: 'Sleep in the stable yourself.', then: 'On the third night somebody comes over the wall, and meets the horse', q: 3, g: { stress: 3 } },
        { say: 'Ask him how he knows that.', then: 'You ask it in front of eleven people, and by name. He is not seen at the fence again', k: 'oratory', d: 8, q: 4, bad: 'He only smiles. In the morning the water has something in it, and the girl is crying', bq: -3 },
        { say: 'Let him have half of the horse.', then: 'Nobody will lame him now. He is half theirs', q: 0, g: { money: 700 } },
      ] },
    ] },
  { id: 'body', group: 'make', name: 'Make Yourself Strong', doing: 'your own body', desc: 'Up before light. The river, the weights, and no honey cakes.', k: 'martial', d: 8, need: 10, helps: ['war'], from: 12,
    fame: { popularity: 4 }, pay: 0, edge: { ill: 0.92, battle: 0.02 },
    won: 'You swim it twice in March with your clothes on your head, and come out, and are hungry', lost: 'You are stronger. You are also very tired, and everybody has heard about it',
    scenes: () => [
      { title: 'The Fourth Week', image: '🌊', text: 'It is the fourth week. It is raining, and it is dark, and it is the river. Nobody would know. Your bed is warm, and it is on your side in this.', opts: [
        { say: 'Get up.', then: 'It is as bad as you thought. Afterwards you walk home through the rain as if the whole street were yours', q: 4, g: { stress: -2 } },
        { say: 'Bet a friend that you will, every day, until the Saturnalia.', then: 'It is his money that gets you up. He comes down to the bank to watch, hoping', k: 'martial', d: 7, q: 3, g: { money: 60 }, bad: 'You miss one day, and it is the day that he comes', bg: { money: -60 }, bq: 0 },
        { say: 'Tomorrow.', then: 'It is a very good sleep', q: -2, g: { stress: -3 } },
      ] },
      { title: 'The Old Gladiator', image: '⚔', text: 'There is an old gladiator at the exercise ground who has never said a word to anybody. He has been watching you. Today he comes over, takes hold of your elbow, and moves it in by the width of a hand.', opts: [
        { say: 'Ask him to do it again.', then: 'He does it again every day for two months. You have learnt more from one thumb than from all your masters', q: 4, g: { money: -50 } },
        { say: 'Ask him to fight you.', then: 'You are on the ground. You do not remember the part in between. He helps you up, and he is smiling, and there are two teeth in it', k: 'martial', d: 9, q: 5, bad: 'You are on the ground. It is some weeks before you can lift that arm', bg: { health: -6 }, bq: 1 },
        { say: 'Thank him. You have a master already.', then: 'He nods, and goes back to his wall', q: 0 },
      ] },
    ] },
  { id: 'bronzes', group: 'make', name: 'Collect Old Bronzes', doing: 'a collection of old bronzes', desc: 'Small ones, Greek, and not from the man who says that they are Greek.', k: 'learning', d: 9, need: 12, helps: ['philosophy_academy'], from: 20, cost: 800,
    fame: { influence: 6, dignitas: 2 }, pay: 2600, edge: { year: { influence: 2 } },
    won: 'People who know stop in front of the third one, and do not say anything, and that is how you can tell', lost: 'The third one has a maker\'s mark on the foot. He has a shop behind the cattle market',
    scenes: () => [
      { title: 'In a Cabbage Cart', image: '🏺', text: 'The man has it in a cart, under cabbages. It is a boy, as long as your arm, pulling a thorn out of his foot. It is either the best thing you have ever seen or it was made in March. He wants to be gone by dark.', opts: [
        { say: 'Look at the back of it, where nobody looks.', then: 'Whoever made it had finished the back as well. Nobody does that in March', k: 'learning', d: 9, q: 5, bad: 'The back is very fine, and the man watches you find that out, and the price goes up', bg: { money: -250 }, bq: 2 },
        { say: 'Buy it, and do not ask.', then: 'It is yours. You wake up in the night, and go down to look at it with a lamp', q: 3, g: { money: -250, stress: 2 } },
        { say: 'Ask him whose it was last week.', then: 'He has whipped up the mule before you have finished. There are cabbages all down the street', q: -1, g: { dignitas: 1 } },
      ] },
      { title: 'The Priest From Sicily', image: '🏺', text: 'An old priest has come from Sicily, with a stick and a boy. He has heard that you have the goddess. They used to wash her every spring, he says. He does not ask for her. He asks whether he may wash her.', opts: [
        { say: 'Give her back to him.', then: 'He cannot carry her, so your men do, down to the ship. He holds her hand the whole way. It is talked of for years', q: 2, g: { dignitas: 5, popularity: 3 } },
        { say: 'Let him wash her.', then: 'It takes all day. He sings under his breath. She does look better', q: 2, g: { stress: -2 } },
        { say: 'Have him shown out.', then: 'He bows to her, and not to you', q: 1, g: { stress: 3 } },
      ] },
    ] },
];
export const SIDE: Record<string, Side> = Object.fromEntries(SIDES.map((x) => [x.id, x]));
