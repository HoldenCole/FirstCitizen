// The ways of a plot (R729; the rules are engine/machinae.ts): each is a deed at a place, with a few words for how it went.
// $N is the man, $F the friend who is sent, $I the informer, $R the man his house is tied to. Twelve words at most.
import type { StatKey } from '../engine/types';

export type Aim = 'ruin' | 'client' | 'tie' | 'stand' | 'friend';
/** what he can have watched: his own door, his money, what is said of him, those he dines with */
export type Side = 'door' | 'money' | 'talk' | 'table';
export type Loud = 'quiet' | 'plain' | 'bold';
export interface Way {
  id: string; aims: Aim[]; name: string; place: string; stat: StatKey; side: Side; loud: Loud; cost?: number;
  /** his traits that help, and those that stand in the way */
  soft?: string[]; hard?: string[];
  yes: string; no: string;
}
const FOE: Aim[] = ['ruin', 'client', 'tie', 'stand'];
export const WAYS: Way[] = [
  // ——— against him ———
  { id: 'porter', aims: FOE, name: 'Pay his porter', place: 'doorstep', stat: 'intrigue', side: 'door', loud: 'quiet', cost: 300, yes: 'You know now who comes to $N by night.', no: 'The porter takes your silver and has seen nobody.' },
  { id: 'barber', aims: FOE, name: 'Sit down at his barber\'s', place: 'street', stat: 'oratory', side: 'talk', loud: 'quiet', yes: 'The barber tells you what $N is afraid of.', no: 'The barber talks for an hour, about his own knees.' },
  { id: 'steward', aims: FOE, name: 'Read his accounts', place: 'desk', stat: 'stewardship', side: 'money', loud: 'quiet', cost: 400, yes: 'Two of his sums do not meet. You copy both.', no: 'The accounts are clean, or cleaned.' },
  { id: 'freedman', aims: FOE, name: 'Drink with his freedman', place: 'tavern', stat: 'intrigue', side: 'door', loud: 'plain', cost: 200, soft: ['wrathful', 'lazy'], yes: 'He has not been thanked in nine years. He talks.', no: 'He drinks your wine and goes home loyal.' },
  { id: 'lender', aims: FOE, name: 'Buy up what he owes', place: 'basilica', stat: 'stewardship', side: 'money', loud: 'plain', cost: 2500, soft: ['greedy', 'generous'], yes: 'His debts are in your chest. He owes you now.', no: 'The lender sells you the bad ones only.' },
  { id: 'cousin', aims: FOE, name: 'Dine with his cousin', place: 'dinner', stat: 'oratory', side: 'table', loud: 'plain', cost: 500, yes: 'By the nuts the cousin has said too much.', no: 'The cousin eats well and praises $N.' },
  { id: 'story', aims: ['ruin', 'stand'], name: 'Tell a story in the Forum', place: 'forum', stat: 'oratory', side: 'talk', loud: 'bold', soft: ['deceitful', 'greedy', 'drunkard'], hard: ['honest'], yes: 'By the ninth hour it has reached the fish stalls.', no: 'They laugh, and ask who told you.' },
  { id: 'wronged', aims: ['ruin'], name: 'Bring the wronged men in', place: 'basilica', stat: 'learning', side: 'talk', loud: 'bold', soft: ['greedy', 'wrathful'], hard: ['honest', 'generous'], yes: 'Four men swear before the same advocate.', no: 'Three stay at home, and the fourth is drunk.' },
  { id: 'wall', aims: ['ruin', 'stand'], name: 'Paint his name on walls', place: 'street', stat: 'intrigue', side: 'talk', loud: 'bold', cost: 100, yes: 'People stop to read, and then to add to it.', no: 'His men are out with whitewash before dawn.' },
  { id: 'dole', aims: ['client'], name: 'Double what he gives them', place: 'atrium', stat: 'stewardship', side: 'money', loud: 'bold', cost: 1500, soft: ['greedy'], hard: ['generous'], yes: 'Twenty of his men are at your door by morning.', no: 'They take the double, and go to him after.' },
  { id: 'case', aims: ['client'], name: 'Win a case for his client', place: 'court', stat: 'learning', side: 'table', loud: 'bold', soft: ['lazy'], yes: 'The man kisses your hand on the open steps.', no: 'The case is lost, and the client with it.' },
  { id: 'benches', aims: ['client'], name: 'Feast his whole street', place: 'yard', stat: 'oratory', side: 'talk', loud: 'bold', cost: 1000, hard: ['generous'], yes: 'They drink your health, and mean it by the third cup.', no: 'They drink your wine to his health.' },
  { id: 'readout', aims: ['tie'], name: 'Read them his own words', place: 'porch', stat: 'learning', side: 'table', loud: 'bold', soft: ['deceitful', 'wrathful'], hard: ['honest'], yes: 'Nobody at the table picks up his cup.', no: 'They say that he told them so himself.' },
  { id: 'dowry', aims: ['tie'], name: 'Ask aloud about the money', place: 'portico', stat: 'stewardship', side: 'money', loud: 'bold', soft: ['greedy'], yes: 'They have begun to count what he brings them.', no: 'They answer that they have counted already.' },
  { id: 'whisper', aims: ['tie'], name: 'Tell them what he says', place: 'garden', stat: 'intrigue', side: 'table', loud: 'bold', soft: ['deceitful', 'wrathful'], hard: ['honest', 'calm'], yes: 'They did not know that he had called them that.', no: 'They ask him, and he laughs.' },
  { id: 'voters', aims: ['stand'], name: 'Walk his own tribe first', place: 'campus', stat: 'oratory', side: 'table', loud: 'bold', yes: 'His own tribe gives you its hand.', no: 'His tribe is polite, and stays his.' },
  // ——— to win him ———
  { id: 'bath', aims: ['friend'], name: 'Meet him at the baths', place: 'baths', stat: 'oratory', side: 'talk', loud: 'quiet', soft: ['epicurean', 'lazy'], yes: 'He laughs, and moves up on the bench.', no: 'He shuts his eyes until you have gone.' },
  { id: 'book', aims: ['friend'], name: 'Lend him a book', place: 'library', stat: 'learning', side: 'door', loud: 'quiet', soft: ['scholarly', 'stoic'], yes: 'It comes back with his notes in the margin.', no: 'It comes back unopened, with thanks.' },
  { id: 'steps', aims: ['friend'], name: 'Walk down with him', place: 'steps', stat: 'intrigue', side: 'table', loud: 'quiet', yes: 'You happen to agree with him, all the way down.', no: 'He remembers that he is wanted elsewhere.' },
  { id: 'feast', aims: ['friend'], name: 'Have him to dinner', place: 'dinner', stat: 'oratory', side: 'table', loud: 'plain', cost: 800, soft: ['epicurean', 'drunkard', 'charismatic'], hard: ['stoic', 'gouty'], yes: 'He stays until the lamps are refilled.', no: 'He leaves before the second table.' },
  { id: 'spear', aims: ['friend'], name: 'Fence with him on the Field', place: 'campus', stat: 'martial', side: 'door', loud: 'plain', soft: ['brave', 'veteran', 'robust'], hard: ['craven', 'sickly'], yes: 'You let him see that you did not let him win.', no: 'You hit him harder than you meant to.' },
  { id: 'loan', aims: ['friend'], name: 'Pay a debt of his', place: 'basilica', stat: 'stewardship', side: 'money', loud: 'plain', cost: 2000, soft: ['greedy', 'generous'], hard: ['honest'], yes: 'He finds out who paid it. You had hoped so.', no: 'He pays you back the same day, to the coin.' },
  { id: 'praise', aims: ['friend'], name: 'Praise him before everybody', place: 'curia', stat: 'oratory', side: 'talk', loud: 'bold', soft: ['ambitious', 'famed_orator'], hard: ['honest', 'cynical'], yes: 'He looks at the floor, very pleased.', no: 'Somebody coughs. $N does not look at you.' },
  { id: 'gift', aims: ['friend'], name: 'Send him something rare', place: 'atrium', stat: 'stewardship', side: 'money', loud: 'bold', cost: 1500, soft: ['greedy'], hard: ['honest', 'stoic'], yes: 'It stands in his hall, where all can see it.', no: 'It comes back, with the wrapping folded.' },
  { id: 'secret', aims: ['friend'], name: 'Tell him a secret of yours', place: 'garden', stat: 'intrigue', side: 'talk', loud: 'bold', soft: ['calm', 'honest'], hard: ['deceitful'], yes: 'He is silent, and then he tells you his.', no: 'He wishes that you had not told him.' },
];
/** Doors that only you have. */
export type Own = 'hold' | 'informer' | 'send' | 'forge' | 'face' | 'charm';
export const OWN: Record<Own, { name: string; place: string; side: Side; yes: string; no: string }> = {
  hold: { name: 'Let him see what you hold', place: 'study', side: 'talk', yes: '$N reads it twice, and sits down.', no: '$N hands it back. His hand is steady.' },
  informer: { name: 'Ask $I, who hears things', place: 'tavern', side: 'door', yes: '$I was in the next room. He often is.', no: '$I heard nothing, and is ashamed of it.' },
  send: { name: 'Send $F to him', place: 'porch', side: 'table', yes: '$F comes back late, and smiling.', no: '$F comes back early, and is short with you.' },
  forge: { name: 'Write it in his hand', place: 'desk', side: 'talk', yes: 'It is a good letter. He might have written it.', no: 'He never learnt to spell like that.' },
  face: { name: 'Say it to his face', place: 'forum', side: 'talk', yes: 'You say it plainly, and he believes you.', no: 'You say it plainly. He walks on.' },
  charm: { name: 'Make him laugh', place: 'dinner', side: 'table', yes: 'He laughs until he has to hold the table.', no: 'He has heard that one, and told better.' },
};
/** What he does about it, seen before it falls. */
export const MOVES = {
  advocate: { see: 'He is asking an advocate what can be proved', hit: 'His advocate has shut two mouths' },
  tongue: { see: 'He is collecting stories about you', hit: 'His stories about you are all over the Forum' },
  friends: { see: 'He is calling in his friends', hit: 'His friends stand round him now' },
} as const;
export type Move = keyof typeof MOVES;
export const WATCH: Record<Side, [string, string]> = {
  door: ['He has a new porter', 'He is tired of callers'],
  money: ['His steward counts everything twice', 'He sends presents back this month'],
  talk: ['His men stand about, listening', 'He has had enough of fine words'],
  table: ['He looks hard at whoever dines with him', 'He keeps to his old circle this month'],
};
