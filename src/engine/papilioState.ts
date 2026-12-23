// The tent of a man in the ranks, as it is played (R725): seven men who last, a rival in the next tent, and what the two of
// them are after this season. Kept free of event imports. The game itself is engine/papilio.ts; the state is there only
// where the page is open (tentBegin), so that bots and the old scenes never meet it.
import type { GameState, StatKey } from './types';

/** What a man is good for: once a season in camp, and always beside you in the front rank. His nickname tells it. */
export type Gift = 'shield' | 'mule' | 'eyes' | 'luck' | 'ram' | 'tongue' | 'heart' | 'blade';
export const NICKS: Record<Gift, string[]> = {
  shield: ['Old Shield', 'the Wall', 'the Door', 'Barrel', 'Tortoise', 'the Gatepost', 'Oak', 'Doorstep'],
  mule: ['the Mule', 'the Ox', 'Donkey', 'the Porter', 'Stump', 'Big Hands', 'Packsaddle', 'Yoke'],
  eyes: ['Squint', 'Sparrow', 'the Hawk', 'Magpie', 'the Cat', 'Owl', 'Weasel', 'Whisper'],
  luck: ['Lucky', 'Venus', 'Seven', 'Whitefoot', 'Beans', 'Knucklebone', 'Last Coin'],
  ram: ['Bigfoot', 'the Ram', 'the Boar', 'Thunder', 'Hammer', 'Bull-Neck', 'Timber', 'the Bear'],
  tongue: ['the Greek', 'Bald', 'the Actor', 'Rooster', 'Frog', 'the Advocate', 'Cicada', 'Trumpet'],
  heart: ['the Priest', 'Sour Wine', 'Grandfather', 'Uncle', 'Honey', 'Onion', 'Porridge', 'Hearthstone'],
  blade: ['the Butcher', 'Needle', 'the Barber', 'Wasp', 'Nettle', 'Thorn', 'Quickhand', 'Bramble'],
};
const OF = new Map<string, Gift>(Object.entries(NICKS).flatMap(([g, l]) => l.map((n) => [n, g as Gift] as [string, Gift])));
export const ALL_NICKS = [...OF.keys()];
const GIFTS = Object.keys(NICKS) as Gift[];
/** by the name the tent calls him; a man with no nickname of ours has one all the same */
export const giftOf = (name: string): Gift => {
  const nick = (name.split(', called ')[1] ?? name).replace(/^Little (?!$)/, '');
  const at = OF.get(nick) ?? OF.get(`the ${nick}`) ?? OF.get(nick.replace(/^The /, 'the ')); if (at) return at;
  let h = 7; for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return GIFTS[h % GIFTS.length];
};

export interface TentMan { n: string; /** how far he trusts you, 0 to 100 */ k: number; /** with you, by the fire, with the other man */ side: 1 | 0 | -1; /** in the surgeon's tent until this month (monthsPlayed) */ hurt?: number; /** he has done his one thing for you this season */ used?: 1; /** what he wants this month */ want?: Want }
export type Want = 'watch' | 'coin' | 'letter' | 'word' | 'wine';
export interface Plan { what: 'duty' | 'man' | 'tale'; at: string; /** it has been stopped */ off?: 1 }
export interface Contest {
  prize: string; me: number; him: number; /** the month it is decided (monthsPlayed) */ day: number;
  duties: string[]; plans: Plan[]; done: string[]; /** duties done this month: each makes the next harder */ tired: number; wine: number;
  /** what waits for your next duty: a hint from the centurion, a man who carries, a man with luck */
  aid: number; spare?: 1; vouch?: 1;
}
export interface Rival { n: string; seed: number; /** the seasons he has taken, and you */ won: number; lost: number }
export interface Tent {
  men: TentMan[]; beside: [string, string]; rival: Rival; c?: Contest; /** the prizes he may choose between */ offer: string[];
  /** how the last one ended */ end?: { prize: string; won: boolean; by: 'steps' | 'day'; p?: number; gave: string };
  /** the part of the next point that is learnt already */ learn: Partial<Record<StatKey, number>>;
  /** what came of the last thing done, and what the turn of the month brought */ last: string; ok?: 0 | 1; news: string[];
  /** the next rank was lost to the other man: the one after it goes by the roll, as it always did */ rankLost?: 1;
  care: 'work' | 'men' | 'self'; /** double corn: until this month */ corn?: number;
}
export const tentOf = (s: GameState): Tent | undefined => s.player.soldier?.tent;
/** The next rank is what he and the other man are after: it is given on the day, and not before. */
export const rankAtStake = (s: GameState): boolean => tentOf(s)?.c?.prize === 'rank';
/** Won: the renown that he may still be short of. */
export const RANK_SHORT = 6;
