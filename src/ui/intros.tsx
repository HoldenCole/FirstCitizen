// What each page is for. A new player reads it at the head of the page; after his first half-year the page opens with its
// matter, and the words are in the Guide.
import type { GameState } from '../engine/types';
import type { Tab } from './store';

const MONTHS_SHOWN = 6;
export const INTROS: Partial<Record<Tab, { page: string; text: string }>> = {
  actions: { page: 'Actions', text: 'Each month brings you six action points, and what you do not use is kept, up to 24. Small things take one, great ones up to six. The page puts first what matters now, with the reason; everything else you can do is under the headings below. Choose a line to see what it does, what it costs and its odds. A focus spends them for you, down to what you tell it to leave.' },
  decisions: { page: 'Decisions', text: 'The rare and weighty choices of a Roman life. They use no action points; choose one to see what it needs. What you can do now stands first; the rest says what it waits for. What you see depends on your career, rank, family and faith.' },
  annals: { page: 'Annals', text: 'As the chief priest wrote up each year on a whitened board before the Regia, so the house keeps its own annals: when a year ends, its milestones and turning points are written here for good, under the names of the year’s consuls.' },
};
/** the first months of play: afterwards the page says nothing of itself */
export const introShown = (s: GameState): boolean => s.stats.monthsPlayed < MONTHS_SHOWN;
export function Intro({ s, tab }: { s: GameState; tab: Tab }) {
  const x = INTROS[tab];
  return x && introShown(s) ? <p class="small muted page-intro">{x.text}</p> : null;
}
/** The same words in the Guide, for good. */
export const PageGuide = () => <dl class="page-guide">{Object.values(INTROS).map((x) => <><dt>{x.page}</dt><dd>{x.text}</dd></>)}</dl>;
