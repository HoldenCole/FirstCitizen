// The contents list of a newcomer (R824): four pages to begin with, and one more each month, or sooner if it is needed. Whoever has
// played before, or asks for them, has them all. The keys of the pages never change, and a page that is opened by its key or by a link
// is in the list from then on.
import type { GameState } from '../engine/types';
import type { Prefs, Tab } from './store';
import { TAB_GROUPS, TAB_ORDER } from './keys';

/** the man, the city, his house, and the book that explains the rest */
export const FIRST: readonly Tab[] = ['overview', 'actions', 'family', 'help'];
/** the others, one for each month that has gone by, those that he needs first at the head */
export const BY_MONTH: readonly Tab[] = ['chronicle', 'career', 'estates', 'decisions', 'people', 'senate', 'republic', 'gods', 'world', 'business', 'annals'];
/** what a page is for, said once at its head, the first time that it is opened */
export const WHAT_FOR: Partial<Record<Tab, string>> = {
  chronicle: 'What happened to you, month by month.',
  career: 'The offices, one above the other. You stand for them here, once a year.',
  estates: 'Your money: what comes in, what goes out, what you own and what you owe.',
  business: 'The firms of your house: open them, fill them with your people, choose their work.',
  decisions: 'The big steps of a life. Most of them wait until you can take them.',
  people: 'The other houses, and what each of them thinks of yours.',
  senate: 'What the Senate is talking about, and who stands with whom.',
  republic: 'The city itself: its laws, its wars and its temper.',
  gods: 'The gods, their days, and what you have promised them.',
  world: 'The map: the provinces, the kings beyond them, and the wars.',
  annals: 'The book of your house. It goes on after you.',
};

type Chosen = Pick<Prefs, 'pages' | 'opened' | 'called'>;
/** Those that stand in the list now. `asks`: what has a number beside it, or is on the screen. */
export function pagesShown(s: Pick<GameState, 'stats'>, p: Chosen, asks: readonly Tab[] = []): readonly Tab[] {
  if (p.pages !== 'few' || s.stats.monthsPlayed >= BY_MONTH.length) return TAB_ORDER;
  const open = new Set<Tab>([...FIRST, ...BY_MONTH.slice(0, s.stats.monthsPlayed), ...(p.opened ?? []), ...(p.called ?? []), ...asks]);
  return TAB_ORDER.filter((t) => open.has(t));
}
/** Those that something called for, which were not in the list by themselves: they stay in it when the matter is over. */
export const calledFor = (s: Pick<GameState, 'stats'>, p: Chosen, asks: readonly Tab[]): Tab[] => { const had = pagesShown(s, p); return asks.filter((t) => !had.includes(t)); };
/** a page that came into the list by itself and has not been looked at */
export const isNew = (p: Chosen, t: Tab): boolean => p.pages === 'few' && !FIRST.includes(t) && !(p.opened ?? []).includes(t);
/** the first of its group in a list with gaps in it */
export const headsGroup = (list: readonly Tab[], t: Tab): boolean => TAB_GROUPS.some((g, i) => i > 0 && g.find((x) => list.includes(x)) === t);
/** the page before or after, passing over those that are not in the list */
export function stepPage(list: readonly Tab[], at: Tab, by: 1 | -1): Tab { const i = list.indexOf(at); return i < 0 ? list[0] : list[(i + by + list.length) % list.length]; }
