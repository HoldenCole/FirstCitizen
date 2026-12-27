// The first year of a man who begins in office (R716): what he meets, by office and age. The year is played on the count of
// votes (engine/honos.ts, ui/honos.tsx); these are the few windows between. Short: 45 words at most.
//
// The people are invented; the offices are not. A tribune's door stood open day and night (Plutarch, Roman Questions 81); the
// aedile judged weights in the market and gave the Roman Games in September; the praetor of the city gave the games of Apollo
// in July; under Diocletian the praetor kept the freeing of slaves, and the cost of his games.
import type { Pick } from '../engine/scenae';

export type HonKind = 'tribunus' | 'aedilis' | 'caesaris' | 'praetor' | 'ludi';
export interface HonT { /** the year of the office is over, and the matter goes on */ out?: boolean; f: string; F: string; a: string; odds: (st: 'oratory' | 'martial' | 'intrigue' | 'stewardship' | 'learning', dc: number) => number; fee: (n: number) => number }
/** What a choice moves on the page of the matter: what speaks for him, what speaks against him, and the enemy's standing.
 *  `drop`: the chance that the enemy lets it fall. */
export interface Moves { pro?: number; con?: number; foe?: number; drop?: 1 }
export interface HonPick extends Pick { m?: Moves; bm?: Moves }
export interface HonBeat { title: string; image: string; text: (t: HonT) => string; opts: (t: HonT) => HonPick[] }
export interface HonStory {
  /** the first window: what he is, and who is against him */
  intro: (t: HonT) => string;
  first: HonBeat; second: HonBeat;
  /** the second may not come before this month of the year (0 = January) */
  from?: number;
  /** the suit: "a civil suit over ..." */
  claim: string;
  /** when it is over: won, lost */
  vici: (t: HonT) => string; victus: (t: HonT) => string;
}

export const HON: Record<HonKind, HonStory> = {
  tribunus: {
    intro: (t) => `You are tribune. You can put a law before the people yourself, and lose it with all Rome watching. ${t.F} has sworn that you will. The vote is in three months. Which law?`,
    first: { title: 'The Man on the Bench', image: '🚪', text: (t) => `${t.out ? 'Your year is over, but the callers were used to an open door, and it still stands open.' : 'By law a tribune\'s door stands open.'} Every morning now a man of ${t.f}'s sits inside it and writes down who comes. You had sixty callers a day. Today there are fourteen.`,
      opts: (t) => [
        { say: 'Put him out in the street.', then: 'Two of your people carry him out, still sitting', g: { clients: 4, popularity: -3 }, m: { con: 1 } },
        { say: 'Bring him soup, and read his list.', p: t.odds('intrigue', 6), then: 'He turns the list round for you himself. It names the witnesses against you', bad: 'He eats it, and writes: "Soup. A bribe?"', bg: { stress: 3 }, m: { pro: 1 }, bm: { con: 1 } },
        { say: `Have ${t.a} sit beside him, with friends.`, then: 'They play dice by the door from first light, and greet everybody by name. The callers come back', g: { influence: -6, clients: 6 }, m: { foe: -8 } },
      ] },
    second: { title: 'The Garden Wall', image: '🧱', text: (t) => `Your men nailed the bill to ${t.f}'s garden wall, and in the night the wall fell down. He wants the price of a palace for it. He has a builder who will swear to anything.`,
      opts: (t) => [
        { say: 'Send a builder of your own.', p: t.odds('stewardship', 6), then: 'There is no lime in the footing. He signs to that', bad: 'He finds four of your nails, and says so to everybody', g: { money: -t.fee(150) }, bg: { money: -t.fee(150) }, m: { pro: 2 }, bm: { con: 1 } },
        { say: 'Offer to build it up again.', p: 0.4, then: 'He looks at the plan, and then at you, and takes it', bad: 'He takes the bricks, and sues you all the same', g: { money: -t.fee(900) }, bg: { money: -t.fee(300) }, m: { drop: 1 } },
        { say: 'Tell the Forum what sort of wall it was.', then: 'They laugh for a week. He hears it wherever he goes', g: { popularity: 5 }, m: { foe: -12, con: 1 } },
      ] },
    claim: 'over a garden wall that he says your men pulled down when they nailed your bill to it',
    vici: (t) => `The wall is still down. ${t.F} has sold the garden to pay what he owed. He meets you at the corner, and for the first time it is he who steps aside.`,
    victus: (t) => `You have paid for the wall. ${t.F} is having it built higher than before, and he asks you, before a good many people, whether you like the colour.`,
  },
  aedilis: {
    intro: (t) => `You are aedile: the markets, the streets, and in September the games. You want your name on a law as well, and a tribune will carry it for you. ${t.F} means to stop it. The vote is in three months. Which law?`,
    first: { title: 'Short Weight', image: '⚖', text: (t) => `A blind bean-seller holds out a bag. "I paid for a peck," he says. "It isn't one." The stall belongs to ${t.f}'s freedman. Half the market is watching you.`,
      opts: (t) => [
        { say: 'Pour it out and measure it, before them all.', p: t.odds('stewardship', 6), then: 'It is short by a finger. You break the measure under your heel, and they roar', bad: 'It is full. He had changed the measures that morning', g: { popularity: 6, dignitas: 3 }, bg: { popularity: -4, dignitas: -3 }, m: { foe: -15 }, bm: { con: 1 } },
        { say: 'Seal the measures, and say nothing yet.', then: 'Your clerks lock up nine of them, with your ring on the box', m: { pro: 2 }, g: { stress: 2 } },
        { say: 'Let it go, and let him know that you did.', then: 'The old man waits a little, and then is led away', g: { influence: 6, popularity: -4 }, m: { con: -1 } },
      ] },
    second: { title: 'The Third Stand', image: '🪵', text: (t) => `Your games are close. Under the third stand your carpenter shows you a post sawn half through, and painted over. The timber came from a yard of ${t.f}'s.`,
      opts: (t) => [
        { say: 'Lock the post away, and prop up the stand.', then: 'You have it in your strongbox, with two names under it', g: { money: -t.fee(300) }, m: { pro: 2 } },
        { say: 'Search every post tonight, with lamps.', p: t.odds('martial', 5), then: 'You find eleven. The stands hold, and nobody ever knows', bad: 'You miss one. A bench goes down, and there are broken legs', g: { popularity: 5, dignitas: 3 }, bg: { popularity: -7 }, m: { pro: 1 }, bm: { con: 1 } },
        { say: `Put it on ${t.f}'s dinner table.`, p: 0.4, then: 'He goes the colour of wax. He had asked for a bad day, not for this', bad: '"What is it?" he says. "Firewood?"', g: { stress: 2 }, bg: { stress: 3 }, m: { drop: 1 }, bm: { foe: 5 } },
      ] },
    from: 7,
    claim: 'over forty jars of oil that your men poured into the drain, and which he says were good measure',
    vici: (t) => `${t.F}'s stalls stand empty, and the measures in the market are full. He used to dine out four nights in the week. You hear that nobody asks him now.`,
    victus: (t) => `You have paid for forty jars of oil. ${t.F} sends you one more as a present, and has it carried through the market with your name on it.`,
  },
  caesaris: {
    intro: (t) => `You are tribune. Few tribunes put anything to the Senate now that Caesar has not asked for. You mean to. ${t.F} has told the House that you will not dare. The vote is in three months. What will you ask for?`,
    first: { title: 'Nine at Table', image: '🍷', text: (t) => `${t.a} is doing his imitation of Caesar, and everybody howls. One guest is not laughing. His lips move: he is learning it by heart. He came with a friend of ${t.f}'s.`,
      opts: (t) => [
        { say: 'Knock over the mixing bowl.', then: `There is wine everywhere, and ${t.a} forgets where he was`, g: { money: -t.fee(100), stress: 2 } },
        { say: 'Take the man outside, and outbid them.', p: t.odds('intrigue', 6), then: 'It takes very little. He tells you what he was told to listen for', bad: 'He is deeply offended. Now he has two stories to tell', g: { money: -t.fee(300) }, bg: { influence: -3 }, m: { pro: 2 }, bm: { con: 2 } },
        { say: 'Let him finish. It is very good.', then: 'They talk of that dinner for a month, all over Rome', g: { influence: 6, popularity: 3 }, m: { con: 1 } },
      ] },
    second: { title: 'A Gap in the File', image: '🌰', text: (t) => `One of Caesar's clerks is cracking nuts by your stove. "There's a gap in your file," he says. "Why did you speak in the House? ${t.f} has sent us a reason. It's a long one."`,
      opts: (t) => [
        { say: '"Because a tribune may."', p: t.odds('oratory', 7), then: '"That is short," he says, and he seems pleased with it', bad: '"May he?" says the clerk, and writes for some time', g: { dignitas: 5 }, bg: { stress: 5 }, m: { foe: -15 }, bm: { con: 1 } },
        { say: `"Ask who owes ${t.f} money."`, then: 'He stops cracking. Nobody had thought of that', m: { pro: 2 }, g: { dignitas: -2 } },
        { say: '"I was wrong. Put that down."', p: 0.45, then: 'It goes into the file. The next day the suit is taken back', bad: 'It goes into the file. The suit goes on', g: { dignitas: -5 }, bg: { dignitas: -5 }, m: { drop: 1 } },
      ] },
    claim: 'over a slave of his who he says was trampled in the crowd at your door',
    vici: (t) => `Nobody sits near ${t.F} in the House any more. He has taught two young men his trade, and he has begun to be afraid of them. He asks if he may walk home with you.`,
    victus: (t) => `Half the House uses the other side of the street now. ${t.F} does not. He takes your arm, and is so glad, he says, that it was only money.`,
  },
  praetor: {
    intro: (t) => `You are praetor, and men with rods walk before you. You mean to ask something of the Senate in your own name, and ${t.F} has begun to speak against it. The vote is in three months. What will you ask for?`,
    first: { title: 'Item, Six Silver Cups', image: '📜', text: (t) => `A boy of eleven unrolls a list before your chair: what was in the house when his father died, and is not there now. "Who is your guardian?" asks your clerk. It is ${t.f}.`,
      opts: (t) => [
        { say: 'Have the guardian\'s accounts read out.', p: t.odds('stewardship', 6), then: 'The boy has paid for a roof, and it is not his roof. You take him out of those hands', bad: 'It is all in beautiful order. He had three days', g: { dignitas: 6, popularity: 5 }, bg: { dignitas: -4 }, m: { foe: -15 }, bm: { con: 1 } },
        { say: 'Take down what the boy saw, before seven witnesses.', then: 'He knows the weight of every cup. He was allowed to dry them', m: { pro: 2 }, g: { stress: 2 } },
        { say: 'Let the guardian give it up for his health.', then: 'The boy goes to an aunt. The cups stay where they are', g: { influence: 6, popularity: -3 }, m: { con: -1 } },
      ] },
    second: { title: 'The White Cloth', image: '🏇', text: (t) => `Your games. When you drop the cloth, they race. ${t.F} sits down beside you, before all the Circus. "I have paid the drivers to walk," he says. "Embrace me, and they'll run."`,
      opts: (t) => [
        { say: 'Drop the cloth.', p: 0.5, then: 'Two teams walk. The Reds, whom nobody troubled to bribe, go like the wind, and the others cannot bear it', bad: 'They walk. The cushions begin to fly', g: { popularity: 9, dignitas: 3 }, bg: { popularity: -7 }, m: { foe: -12 }, bm: { con: 1 } },
        { say: 'Stand up, and tell the Circus what he said.', p: t.odds('oratory', 7), then: 'It is a long way to the stairs for him, with so many people looking', bad: 'The wind takes it. They think it is a prize, and cheer him', g: { popularity: 6, dignitas: 4 }, bg: { popularity: -3 }, m: { foe: -20 }, bm: { foe: 8 } },
        { say: 'Embrace him.', p: 0.45, then: 'The horses run, and he keeps his word about the lawsuit too', bad: 'The horses run. The lawsuit runs as well', g: { popularity: 4, dignitas: -4 }, bg: { popularity: 4, dignitas: -4 }, m: { drop: 1 } },
      ] },
    from: 6,
    claim: 'over a wine shop that he says your men with the rods broke up without cause',
    vici: (t) => `${t.F} has gone to live in the country. He writes to say that he bears no grudge, and that the roof lets in water.`,
    victus: (t) => `You have paid for a wine shop that you never saw. When you speak of the law now, somebody changes the subject for you. It is usually ${t.f}.`,
  },
  ludi: {
    intro: (t) => `You are praetor. Once a praetor led armies. Now he gives games, and pays for them, and the city remembers him by that day. ${t.F} wants it remembered as a disaster. The games are in three months. What will you show them?`,
    first: { title: 'Eleven Years, Four Months', image: '🧮', text: (t) => `Restituta keeps ${t.f}'s books. His father freed her by will, she says, and lays the page before you. "Eleven years, four months, six days," she says. You hold the rod that makes a slave free.`,
      opts: (t) => [
        { say: 'Lay the rod on her shoulder.', p: t.odds('learning', 6), then: 'You say the words, and turn her round, and let go. She is free, and she remembers all his figures', bad: 'His lawyer finds that the page has no seal. She is led away', g: { popularity: 6, dignitas: 3 }, bg: { dignitas: -4 }, m: { pro: 2 }, bm: { con: 1 } },
        { say: 'Buy her from him, and free her yourself.', then: 'He names a sum. She gives you a receipt', g: { money: -t.fee(900), popularity: 3 }, m: { pro: 1 } },
        { say: 'Send her back to him.', then: 'She folds the page along the old crease', g: { influence: 6, popularity: -5 }, m: { con: -1 } },
      ] },
    second: { title: 'A Revised Account', image: '🧾', text: (t) => `The board has looked again at what your games ought to have cost, and the sum is doubled. There are eleven names under it. The seventh, written in a hurry, is ${t.f}'s.`,
      opts: (t) => [
        { say: 'Ask to see the figures.', p: t.odds('stewardship', 6), then: 'They have charged you for an estate in Numidia that is under sand', bad: 'They show you a very large book, and shut it again', g: { dignitas: 3 }, bg: { money: -t.fee(1200) }, m: { pro: 2 } },
        { say: 'Pay it in full, in public, in silver.', then: 'It takes four men to carry it in. The street talks of nothing else', g: { money: -t.fee(2000), dignitas: 5, popularity: 4 }, m: { foe: -12 } },
        { say: 'Walk with him between two appointments.', p: 0.45, then: '"You made me stand about on a roof," he says. Then he laughs, and strikes out his name', bad: '"No time," he says. "No time." He almost runs', g: { stress: -2 }, bg: { stress: 3 }, m: { drop: 1 } },
      ] },
    claim: 'over eight bears that he says you hired of him for your games and never paid for',
    vici: (t) => `${t.F} has been struck off the prefect's council. He sits at home now. His sons say that they never saw him sit before, and do not know what to do with him.`,
    victus: (t) => `You have paid for eight bears that you never saw. ${t.F} hurries past you with two secretaries, and calls over his shoulder to ask how they are.`,
  },
};

/** The twelve parts of the count, thirty-five in all, and what moves each: a speech, money, or a favour. */
export type Want = 'word' | 'purse' | 'favour';
export const TRIBES: [string, number][] = [['The city', 4], ['Latium', 4], ['Reate', 3], ['Veii', 3], ['Campania', 3], ['Picenum', 2], ['Antium', 3], ['Tusculum', 3], ['Ostia', 2], ['Capena', 2], ['Privernum', 3], ['Lanuvium', 3]];
export const BENCHES: [string, number][] = [['Old consuls', 4], ['Old praetors', 4], ['Old aediles', 3], ['Old tribunes', 3], ['The quaestors', 3], ['Caesar\'s friends', 3], ['The provincials', 3], ['The Etruscans', 3], ['The lawyers', 2], ['The soldiers', 3], ['The rich men', 2], ['Back benches', 2]];
export const ROWS: [string, number][] = [['The Greens', 4], ['The Blues', 4], ['The Reds', 2], ['The Whites', 2], ['The Subura', 3], ['Over the river', 3], ['The bakers', 3], ['The boatmen', 3], ['The soldiers', 3], ['The students', 2], ['The builders', 3], ['The freedmen', 3]];
/** What he may show them at his games: what it costs, and how the count begins. */
export const SHOWS: { say: string; cost: number; start: number; then: string }[] = [
  { say: 'Bears from Dalmatia.', cost: 2_000, start: 5, then: 'They are ordered, and paid for' },
  { say: 'Twenty-four races, and nothing else.', cost: 900, start: 3, then: 'It is what they come for' },
  { say: 'Actors and rope-dancers. They are cheap.', cost: 250, start: 1, then: 'The actors ask if there will be a dinner' },
];
export const CENTURIO = {
  text: (unit: string, second: string) => `You have eighty men, a tent of your own, and a stick of vine wood. Twelve years ago you hated the man who held it. The ${unit} moves soon. "They're waiting to see what you are," says ${second}, your second.`,
};
