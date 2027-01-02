// The engraved strip at the head of each page (drawn by ui/pageArt.ts), chosen from where the man of the house stands.
import type { GameState } from '../engine/types';
import { hasHeld, isPrinceps, player, rankOf } from '../engine/util';
import { pagePlate, type PageScene, type PageView, type Season } from './pageArt';
import { INDOORS, placePlate, type PlaceView } from './placeArt';
import { awayScene, churchScene } from './places';
import type { Tab } from './store';

// the Republic page has the Forum itself, drawn large, and no strip over it
const SCENE: Record<Tab, PageScene | undefined> = {
  overview: 'house', actions: 'street', decisions: 'altar', career: 'honours', senate: 'senate', family: 'hearth', estates: 'farm',
  business: 'street', people: 'doors', republic: undefined, world: 'sea', gods: 'altar', chronicle: 'tombs', annals: 'scrolls', help: undefined,
};
const SEASONS: Season[] = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];

export function pageView(s: GameState, tab: Tab): PageView | undefined {
  const scene = tab === 'decisions' ? 'hearth' : SCENE[tab];
  if (!scene) return undefined;
  const pc = player(s), r = rankOf(s, pc), away = !!(s.player.command || s.player.staffPost || s.player.aide || pc.exiled);
  const office = away ? undefined : pc.currentOffice;
  return {
    scene, season: SEASONS[s.month], home: isPrinceps(s) ? 3 : r >= 3 ? 2 : r >= 1 ? 1 : 0,
    border: !!pc.senator || hasHeld(pc, 'quaestor'), lictors: isPrinceps(s) || office === 'consul' ? 4 : office === 'praetor' ? 2 : 0,
    war: s.world.wars.some((w) => w.severity >= 2), year: Math.floor(s.year / 10) * 10,
  };
}

/** The pages that open on the place he is in: abroad they show the province, the camp, the road or the place of exile. */
const WHERE_HE_IS: ReadonlySet<Tab> = new Set<Tab>(['overview', 'actions']);
export const bandAway = (s: GameState, tab: Tab): PlaceView | undefined => (WHERE_HE_IS.has(tab) ? awayScene(s) : undefined);

export function PageBand({ s, tab }: { s: GameState; tab: Tab }) {
  // the altars are cold: from 391 no beast is killed for anybody, and the page shows where the city goes now
  const far = bandAway(s, tab) ?? (tab === 'gods' && s.year >= 391 ? churchScene(s) : undefined);
  if (far) return <div class={`page-band ${far.night && !INDOORS.has(far.place) ? 'pl-night' : ''}`} data-scene={`away-${far.place}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: placePlate(far) }} />;
  const v = pageView(s, tab);
  return v ? <div class="page-band" data-scene={v.scene} aria-hidden="true" dangerouslySetInnerHTML={{ __html: pagePlate(v) }} /> : null;
}

/** What the turn of a month shows: the place he is in, or the country and the city by the season. */
const OF_MONTH: PageScene[] = ['senate', 'street', 'farm', 'city', 'house', 'farm', 'sea', 'city', 'farm', 'street', 'tombs', 'house'];
export function seasonPlate(s: GameState): string {
  const far = awayScene(s); if (far) return placePlate(far);
  const v = pageView(s, 'overview'); return v ? pagePlate({ ...v, scene: OF_MONTH[s.month] }) : '';
}
