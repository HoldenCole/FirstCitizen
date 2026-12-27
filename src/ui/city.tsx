// The city as the page he spends his month on: places and people to be pressed (ui/cityArt.ts draws them, ui/ring.tsx says
// what can be done), and under it in a line each what is new. Away from Rome it is the place he is in.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { cityNews, whoIsWhere } from '../engine/occasio';
import { citySpots, liveSpots, openHere, withHim, type Spot } from '../engine/ring';
import type { GameState, Person } from '../engine/types';
import { age, player, rankOf, shortName } from '../engine/util';
import { cityPlate, farPlate, type CityMark } from './cityArt';
import { movers, type CityWork } from './cityHills';
import { needOf } from '../engine/opus';
import { opusOf } from '../engine/opusState';
import { yearLabel } from '../engine/util';
import type { Season } from './pageArt';
import { enterWorksIt, lastBy } from './keys';
import { guest } from './hall';
import type { Guest } from './hallArt';
import { INDOORS, placePlate, type PlaceView } from './placeArt';
import { awayScene } from './places';
import { forumIn, MARBLE } from './scenes';
import { spotName } from './spotNames';
import { deedMonth, store } from './store';

export const markOf = (s: GameState, id: string): 'good' | 'bad' | undefined => { const m = store.marks[id]; return m?.mk === deedMonth(s) ? (m.good ? 'good' : 'bad') : undefined; };
const drawnAs = (s: GameState, p: Person, tie = '', me = false): Guest | undefined => { const g = guest(s, p, tie, me); return g && { ...g, mark: markOf(s, p.id) }; };

/** What was pressed in a picture: a person, or a place. */
export function pressed(e: Event): boolean {
  const at = e.target as Element, hit = at.closest?.('[data-who], [data-spot]'); if (!hit) return false;
  const who = hit.getAttribute('data-who'), spot = hit.getAttribute('data-spot') as Spot | null;
  if (who) store.showPerson(who); else if (spot) store.openRing({ spot });
  return true;
}
/** the same for the keyboard and the controller, which press what holds the focus */
export const byKey = (go: (e: Event) => boolean) => (e: KeyboardEvent): void => { if ((e.key === 'Enter' || e.key === ' ') && enterWorksIt(true, lastBy()) && go(e)) { e.preventDefault(); e.stopPropagation(); } };

/** On a phone the picture is wider than the window: it opens on its middle, and is drawn along with the finger. */
export function useMiddle(on: unknown) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const b = box.current; if (b && b.scrollWidth > b.clientWidth) b.scrollLeft = (b.scrollWidth - b.clientWidth) / 2; }, [on]);
  return box;
}

export function Afield({ s, far }: { s: GameState; far: PlaceView }) {
  const pc = player(s), live = liveSpots(s), marks = (['staff', 'desk', 'men', 'altar', 'ground', 'gate'] as Spot[]).filter((x) => live.has(x)).map((spot): CityMark => ({ spot, name: spotName(s, spot) }));
  const people = [drawnAs(s, pc, '', true), ...withHim(s).map((p) => drawnAs(s, p))].filter((g): g is Guest => !!g);
  const key = `${JSON.stringify(far)}|${marks.map((m) => m.spot)}|${people.map((g) => g.id + (g.mark ?? ''))}|${age(s, pc)}|${rankOf(s, pc)}`;
  const html = useMemo(() => farPlate(placePlate({ ...far, bare: 1 }), marks, people, s.year), [key]), box = useMiddle(far.place);
  return <div class={`ov-hall ${far.night && !INDOORS.has(far.place) ? 'pl-night' : ''}`} ref={box} data-scene={`away-${far.place}`} onClick={pressed} onKeyDown={byKey(pressed)} dangerouslySetInnerHTML={{ __html: html }} />;
}

const SEASON: Season[] = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
/** what his house has raised in Rome, and last what it is raising */
function worksOf(s: GameState): CityWork[] {
  const o = opusOf(s);
  return [...(s.player.works ?? []).map((w): CityWork => ({ kind: w.name.startsWith('Theatre of') ? 'theatre' : w.kind, site: w.site, name: w.name, year: w.year, bare: !!w.bare })), ...(o?.site ? [{ kind: o.kind, site: o.site, name: o.name, year: s.year, done: o.parts.map((p, i) => p.done / needOf(o, i)) }] : [])];
}

export function City({ s }: { s: GameState }) {
  const far = awayScene(s), here = !far, news = useMemo(() => (here ? cityNews(s) : []), [s.stats.monthsPlayed, s.player.actionsLeft, s.player.candidacy, s.player.trial, here]);
  const works = here ? worksOf(s) : [], season = SEASON[s.month], [told, setTold] = useState<number>();
  const press = (e: Event): boolean => { const i = (e.target as Element).closest?.('[data-work]')?.getAttribute('data-work'); if (i == null) { setTold(undefined); return pressed(e); } if (works[+i]?.done) { store.opus = true; store.emit(); } else setTold(+i); return true; };
  const html = useMemo(() => {
    if (!here) return '';
    const who = whoIsWhere(s), new_ = new Map(news.map((x) => [x.spot, x]));
    const marks = citySpots(s).map((spot): CityMark => { const p = who[spot], x = new_.get(spot); return { spot, name: spotName(s, spot), news: x?.line, sign: x?.sign, quiet: !openHere(s, spot), who: p && drawnAs(s, p) }; });
    return cityPlate({ year: s.year, marble: s.year >= MARBLE, land: forumIn(s.year), marks, season, works });
  }, [here, s.playerId, store.gameNo, s.stats.monthsPlayed, s.player.actionsLeft, s.player.money, s.pending.length, JSON.stringify(works), season, news, JSON.stringify(store.marks)]), moving = useMemo(() => (here ? movers(s.year, season) : ''), [here, s.year, season]), box = useMiddle(here);
  if (far) return <div class="ct"><Afield s={s} far={far} /></div>;
  const met = Object.entries(whoIsWhere(s)).filter(([k]) => k !== 'rival');
  return (
    <div class="ct">
      <div class="ct-view" ref={box} onClick={press} onKeyDown={byKey(press)}><div class="ct-both"><div dangerouslySetInnerHTML={{ __html: html }} /><div class="ct-over" dangerouslySetInnerHTML={{ __html: moving }} /></div></div>
      <div class="ct-news">
        {told !== undefined && works[told] && <p role="status"><b>{works[told].name}</b>: your house built it in {yearLabel(works[told].year)}{works[told].bare ? ', and never finished it' : ''}.</p>}
        {news.slice(0, 3).map((x) => <button class="ct-line" key={x.spot} onClick={() => store.openRing({ spot: x.spot })}>{x.line}</button>)}
        {met.length > 0 && <p>In the city: {met.map(([k, p], i) => <span key={k}>{i ? ', ' : ''}<button class="as-name" onClick={() => store.showPerson(p!.id)}>{shortName(p!)}</button></span>)}.</p>}
      </div>
    </div>
  );
}
