// The contests of a grown man's life (R724): what each is called, what is wanted, and the words on its board. The rules are
// engine/certamen.ts and the picture ui/certamen.tsx. One line each; nothing here is a story to be read.
import type { VowKey } from './proposita';
import type { StatKey } from '../engine/types';

export type CertKey = 'ruin' | 'avenge' | 'throne' | 'command' | 'college' | 'ear' | 'recall' | 'citizen' | 'match' | 'fortune' | 'street' | 'army' | 'debt' | 'law';
export type BoardKind = 'props' | 'stair' | 'scales' | 'market' | 'crowd' | 'doors' | 'count';
export interface CertDef {
  board: BoardKind; months: number;
  /** f: the other man; x: what or whom it is about */
  name: (f: string, x: string) => string;
  /** what has to be done, in one line; `by` is the last month of it */
  goal: (by: string) => string;
  won: (f: string, x: string) => string; lost: (f: string, x: string) => string;
  /** what the winner has */
  prize: string;
  /** what it is called when it runs beside something else */
  stat?: StatKey;
  /** deeds in the city that move it, once a month (ids of actions), and what they are called on the page */
  deeds: string[]; city: string;
  serves: VowKey[];
}
const FEUD = ['feud_dirt', 'prosecute', 'cultivate_informants', 'plead_case', 'speech_rostra', 'rouse_plebs', 'banquet'];
export const CERTAMINA: Record<CertKey, CertDef> = {
  ruin: { board: 'props', months: 7, name: (f) => `Ruin ${f}`, goal: (by) => `Bring down three of his five columns by the end of ${by}.`, prize: 'he leaves Rome; dignitas +8, influence +8',
    won: (f) => `${f} has sold his house, and left Rome by night.`, lost: (f) => `${f} still stands, and all Rome has watched you push.`, deeds: FEUD, city: 'dig for dirt, plead in court, speak from the Rostra, give a dinner', serves: ['mask', 'first', 'own'] },
  avenge: { board: 'props', months: 7, name: (f) => `Settle your father's score with ${f}`, goal: (by) => `Bring down three of his five columns by the end of ${by}.`, prize: 'he leaves Rome; dignitas +12, stress −10',
    won: (f) => `${f} has gone. You tell your father so, at the tomb.`, lost: (f) => `${f} still stands, and your father still waits.`, deeds: FEUD, city: 'dig for dirt, plead in court, speak from the Rostra, give a dinner', serves: ['mask', 'first', 'own', 'child'] },
  throne: { board: 'props', months: 7, name: (f) => `Break ${f} before he wears purple`, goal: (by) => `Bring down three of his five columns by the end of ${by}.`, prize: 'he goes to an island; unrest −8, stability +4',
    won: (f) => `${f} has been put on a ship, to an island.`, lost: (f) => `${f} is safe, and men have seen that he is.`, deeds: ['donative', 'flatter_senate', 'cultivate_informants', 'appoint_prefect', 'appoint_guard_captain', 'imperial_grain', 'banquet'], city: 'pay the legions, defer to the Senate, listen to informants', serves: ['mask', 'own', 'safe'] },
  command: { board: 'stair', months: 6, name: (_f, x) => `Win the command against ${x}`, goal: (by) => `Be first at the door of the House, or the nearer when ${by} ends.`, prize: 'the war and its army are yours', stat: 'oratory',
    won: (_f, x) => `The House gives you the war against ${x}.`, lost: (f) => `${f} has the war, and is choosing his horses.`, deeds: ['befriend', 'banquet', 'speech_rostra', 'train_arms', 'court_salutatio', 'ask_favour'], city: 'pay a call, give a dinner, speak from the Rostra, train at arms', serves: ['mask', 'own', 'first'] },
  college: { board: 'stair', months: 6, name: (_f, x) => `Take the empty seat among the ${x}`, goal: (by) => `Be first at the door of the temple, or the nearer when ${by} ends.`, prize: 'a priesthood for life; dignitas +15', stat: 'learning',
    won: (_f, x) => `The ${x} have chosen you.`, lost: (f) => `The priests have chosen ${f}.`, deeds: ['sacrifice', 'consult_haruspex', 'raise_temple', 'befriend', 'banquet', 'study_philosophy'], city: 'sacrifice, consult a haruspex, pay a call, read philosophy', serves: ['mask', 'first'] },
  ear: { board: 'stair', months: 6, name: (_f, x) => `Win the ear of ${x}`, goal: (by) => `Be first at the door of his private room, or the nearer when ${by} ends.`, prize: 'his opinion +25, influence +10', stat: 'oratory',
    won: (_f, x) => `${x} asks for you by name now.`, lost: (f, x) => `It is ${f} who sits beside ${x}.`, deeds: ['court_salutatio', 'lib_salutat', 'tirocinium', 'befriend', 'banquet', 'post_duty', 'study_rhetoric'], city: 'wait on him, pay a call, give a dinner, study rhetoric', serves: ['mask', 'first', 'bronze', 'child'] },
  recall: { board: 'stair', months: 7, name: () => 'Open the road home', goal: (by) => `Be first at the gate of Rome with your letters, or the nearer when ${by} ends.`, prize: 'two years off your exile', stat: 'oratory',
    won: () => 'Your letters are in, and two years are off.', lost: (f) => `${f} had the gate shut before your letters came.`, deeds: ['exs_recall_letter', 'exs_foe_letter', 'study_rhetoric', 'write_memoirs', 'near_letter'], city: 'write to a friend in Rome, or to the man who condemned you', serves: ['mask', 'home', 'first', 'own'] },
  citizen: { board: 'stair', months: 7, name: () => 'Be made a citizen of Rome', goal: (by) => `Be first at the desk where the roll is kept, or the nearer when ${by} ends.`, prize: 'you and your house are Romans', stat: 'oratory',
    won: () => 'Your name is on the roll of the citizens.', lost: (f) => `The place on the roll has gone to ${f}.`, deeds: ['befriend', 'practise_calling', 'study_rhetoric', 'near_letter', 'banquet'], city: 'pay a call, work at your calling, study rhetoric', serves: ['bronze', 'cap', 'child', 'first'] },
  match: { board: 'scales', months: 4, name: (_f, x) => x, goal: (by) => `Your pan must be the heavier when ${by} ends.`, prize: 'the wedding, and their house for yours', stat: 'oratory',
    won: (_f, x) => `They have chosen you: ${x}.`, lost: (f) => `The wedding torches are for ${f}.`, deeds: ['banquet', 'befriend', 'spouse_salon', 'near_gift', 'near_talk'], city: 'give a dinner, pay a call, take a present home', serves: ['home', 'child', 'cap'] },
  fortune: { board: 'market', months: 6, name: (f) => `Beat ${f} in the market`, goal: (by) => `Have gained more than he has when ${by} ends.`, prize: 'what you gain is yours, and influence +6', stat: 'stewardship',
    won: (f) => `${f} is selling his mules.`, lost: (f) => `${f} has bought the warehouse next to yours.`, deeds: ['practise_calling', 'manage_estates', 'estate_orders', 'finance_venture', 'market_day', 'institor_send'], city: 'manage your affairs, go down on market day, work at your calling', serves: ['safe', 'land', 'cap', 'child'] },
  street: { board: 'crowd', months: 6, name: (f) => `Take the street from ${f}`, goal: (by) => `Have fifty voices sure, or more than he has when ${by} ends.`, prize: 'popularity +12, clients +10', stat: 'oratory',
    won: (f) => `They shout your name now, and only yours. ${f} goes home by the back streets.`, lost: (f) => `They have carried ${f} round the Forum.`, deeds: ['speech_rostra', 'rouse_plebs', 'largitio', 'private_games', 'market_day', 'receive_callers', 'go_races', 'patronage', 'imperial_grain'], city: 'give largesse, speak from the Rostra, hear the morning callers', serves: ['named', 'own', 'cap'] },
  army: { board: 'crowd', months: 6, name: (f) => `Have the men, and not ${f}`, goal: (by) => `Have fifty voices sure, or more than he has when ${by} ends.`, prize: 'loyalty +10, dignitas +4', stat: 'martial',
    won: (f) => `The men sing about you. ${f} hears it through his tent.`, lost: (f) => `The men look at ${f} before they look at you.`, deeds: ['drill', 'winter_quarters', 'staff_duty', 'ride_frontier', 'give_battle', 'take_auspices'], city: 'drill the men, ride the frontier, take the auspices', serves: ['named', 'own', 'mask'] },
  debt: { board: 'doors', months: 7, name: (f) => `Clear your debts before ${f} buys them`, goal: (by) => `Your notes are with three men. Come to terms with all by the end of ${by}.`, prize: 'half of what you owe is struck off', stat: 'stewardship',
    won: () => 'The three have signed. Half of it is struck off.', lost: (f) => `${f} holds your paper, and has sent for the furniture.`, deeds: ['manage_estates', 'practise_calling', 'plead_case', 'market_day', 'call_loan'], city: 'manage your affairs, work at your calling, plead a case', serves: ['safe', 'land', 'cap', 'child'] },
  law: { board: 'count', months: 3, name: (_f, x) => `Carry ${x}`, goal: () => 'Find eighteen of the thirty-five.', prize: 'your name on a law; dignitas +6, popularity +6',
    won: () => '', lost: () => '', deeds: [], city: '', serves: ['mask', 'own', 'first', 'named'] },
};
/** What he stands on: the name of each column, and what you need to work at it. */
export const COLUMNS: Record<'great' | 'small' | 'throne', [string, StatKey][]> = {
  great: [['His money', 'stewardship'], ['His clients', 'oratory'], ['His kin', 'intrigue'], ['His friends', 'oratory'], ['His name', 'intrigue']],
  small: [['His shop', 'stewardship'], ['His street', 'oratory'], ['His brothers', 'intrigue'], ['His patron', 'oratory'], ['His name', 'intrigue']],
  throne: [['His gold', 'stewardship'], ['His legion', 'martial'], ['His kin', 'intrigue'], ['The Senate', 'oratory'], ['His omens', 'learning']],
};
export const BLOWS: Record<'name' | 'purse' | 'crowd' | 'mend', string> = { mend: 'He will send his mason to the marked column', name: 'He will blacken your name', purse: 'He will go for your purse', crowd: 'He will turn the street on you' };
export const WARES = ['Grain', 'Oil', 'Wine', 'Wool'] as const;
export const STONES = ['money', 'honour', 'kindness'] as const;
/** The street's own rivals, for a man whose enemies are in no list: a name for the hand of cards, by the year. */
export const STREET_NAMES = ['Vibius', 'Pupius', 'Titinius', 'Septicius', 'Mamilius', 'Hostilius', 'Numisius', 'Oppius', 'Turpilius', 'Rubrius'];
/** Three who are owed. */
export const CREDITORS = ['The banker', 'The wine-dealer', 'The old widow'] as const;

/** What the month brings to a contest, beside the other man's move (R821): the same three ways month after month were the same month. One at most, and never the
 *  same twice running. `{f}` is the other man. */
export type MonthTurn = 'ill' | 'fair' | 'cheap' | 'friend' | 'haste';
export const MONTH_TURNS: Record<MonthTurn, string[]> = {
  ill: ['{f} is in bed with a fever, and does nothing this month.', '{f} is burying an uncle, and does nothing this month.', 'A roof has come in at {f}’s farm. He is there, and does nothing this month.'],
  fair: ['It is a month of feasts, and people are in a good temper: each try +15.', 'Bread is cheap this month, and people have time to listen: each try +15.'],
  cheap: ['Money is short this month, and men come cheap: whatever you buy is half price.', 'Everybody owes somebody this month: whatever you buy is half price.'],
  friend: ['A man who owes you a kindness offers his help: your first try costs no action.', 'A neighbour of {f} has been talking to you: your first try costs no action.'],
  haste: ['{f} is in a hurry: whatever he means to do this month, he does twice.', '{f} has borrowed money for this: whatever he means to do this month, he does twice.'],
};
/** Which of them mean anything on which board. */
export const TURNS_ON: Record<string, MonthTurn[]> = {
  props: ['ill', 'fair', 'cheap', 'friend', 'haste'], stair: ['ill', 'fair', 'cheap', 'friend', 'haste'], scales: ['ill', 'fair', 'friend', 'haste'], market: ['ill', 'friend', 'haste'], crowd: ['ill', 'cheap', 'friend', 'haste'], doors: ['ill', 'fair', 'friend', 'haste'],
};
