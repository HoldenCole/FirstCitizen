// The head of a man's own page: his hall, with his people round him, and his face large before it (ui/hallArt.ts).
import { useMemo } from 'preact/hooks';
import type { GameState, Person } from '../engine/types';
import { houseKind } from '../engine/house';
import { age, houseHasMasks, isPrinceps, player, rankOf, shortName, stat } from '../engine/util';
import { Portrait } from './common';
import { hallPlate, type Guest } from './hallArt';
import { bandAway, pageView } from './pageBand';
import { Afield, byKey, markOf, useMiddle } from './city';
import { liveSpots, type Spot } from '../engine/ring';
import { circle, warmth } from './rail';
import { colours } from './stageKit';
import * as F from './stageFigures';
import { meOf } from './stageMe';
import { store } from './store';
import { newDecisions } from './decisions';

const SHORT: Record<string, string> = { 'friend from boyhood': 'friend', 'your great man': 'great man', 'your enemy': 'enemy' };
const FOES = new Set(['rival', 'your enemy']);
/** how large somebody of this age stands beside a grown man */
export const tall = (years: number): number => (years >= 16 ? 1 : 0.46 + (Math.max(0, years) / 16) * 0.5);

export function guest(s: GameState, p: Person, tie: string, me = false): Guest | undefined {
  const years = age(s, p); if (years < 2) return undefined;
  const look = meOf(s, p), own = { hair: look.hair, beard: look.beard }, r = rankOf(s, p);
  const camp = me && (s.player.soldier || ((s.player.staffPost || s.player.aide) && !s.player.inRome && age(s, s.people[s.playerId]) >= 16)); // among the legions nobody goes about in a toga
  const draw = camp ? F.warrior({ own, helm: 'hair', shield: 'none', tunic: 'red', coat: 'mail', arm: 'none', stride: 0.4 }) : p.gender === 'f' ? F.woman({ cloth: tie === 'wife' ? 'red' : 'toga2', head: years < 16 ? 'hair' : tie === 'mother' ? 'veil' : 'hair', arm: 'fold' })
    : F.citizen({ own, border: r >= 3 || years < 15, stripe: !!p.senator && r < 3, arm: me ? 'out' : FOES.has(tie) ? 'fold' : 'down', gold: look.rank === 'picta' });
  return { id: p.id, tie: SHORT[tie] ?? tie, draw, tint: colours(look), k: tall(years), foe: FOES.has(tie), me, name: shortName(p) };
}

/** the things in the hall, and what they are the place of; the street door leads out into the city */
const OF: Record<string, Spot> = { decisions: 'desk', career: 'books', family: 'masks', estates: 'chest', gods: 'altar', people: 'couch', door: 'door' };
/** What is pointed at in the hall is opened: what can be done with the person, or at the thing (ui/ring.tsx). */
function enter(e: Event): boolean {
  const at = e.target as Element, who = at.closest?.('[data-who]')?.getAttribute('data-who'), go = at.closest?.('[data-go]')?.getAttribute('data-go');
  if (who) store.showPerson(who); else if (go === 'world') store.setTab('world'); else if (go) { if (OF[go]) store.openRing({ spot: OF[go] }); else store.setTab('actions'); }
  return !!(who || go);
}

export function Hall({ s }: { s: GameState }) {
  const pc = player(s), far = bandAway(s, 'overview'), near = circle(s, 6);
  const waiting = newDecisions(s), actions = s.player.actionsLeft;
  const callers = useMemo(() => !far && liveSpots(s).has('door'), [s.stats.monthsPlayed, actions, !!far]);
  const key = `${callers}|${near.map((x) => markOf(s, x.p.id) ?? '')}|${waiting}|${actions}|${pc.id}|${s.year}|${s.month}|${store.gameNo}|${near.map((x) => x.p.id + x.tie).join()}|${rankOf(s, pc)}|${houseKind(s)}|${s.player.triumphs}`;
  const html = useMemo(() => {
    if (far) return '';
    const v = pageView(s, 'overview')!, kind = isPrinceps(s) ? 'palace' : houseKind(s);
    return hallPlate({ kind, big: v.home >= 2, masks: houseHasMasks(s), trophy: s.player.triumphs > 0, lictors: v.lictors, season: v.season, year: v.year, books: stat(pc, 'learning') >= 10, cradle: pc.childrenIds.some((id) => s.people[id]?.alive && age(s, s.people[id]) < 2), waiting, actions, callers },
      [guest(s, pc, '', true), ...near.map(({ p, tie }) => { const g = guest(s, p, tie); return g && { ...g, mark: markOf(s, p.id) }; })].filter((g): g is Guest => !!g));
  }, [key, far && JSON.stringify(far)]);
  const box = useMiddle(key.length > 0 && !far);
  return (
    <div class="ov-top">
      {far ? <Afield s={s} far={far} /> : <div class="ov-hall" ref={box} data-scene="hall" dangerouslySetInnerHTML={{ __html: html }} onClick={enter} onKeyDown={byKey(enter)} />}
      {far && <button class="ov-out linkish" onClick={() => store.setTab('world')}>The country round you: the World</button>}
    </div>
  );
}
/** His face, large, before the hall. */
export const HallFace = ({ s }: { s: GameState }) => <div class="ov-face"><Portrait p={player(s)} s={s} big wide={228} /></div>;

/** Who stands round him, in words: for a narrow window, where the column at the side is not there to say it. */
export function RoundHim({ s }: { s: GameState }) {
  const near = circle(s, 6);
  if (!near.length) return null;
  return <p class="ov-round">{near.map(({ p, tie }, i) => <span key={p.id}>{i ? ', ' : ''}<button class="as-name" data-tip={age(s, p) >= 7 ? `He or she is ${warmth(p.opinion)}.`.replace('He or she', p.gender === 'f' ? 'She' : 'He') : undefined} onClick={() => store.showPerson(p.id)}>{shortName(p)}</button> <i>({tie})</i></span>)}</p>;
}
