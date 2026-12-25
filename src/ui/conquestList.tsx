// Conquest: the ten wars to choose from (R734), one line each, by age: the name, the year, and a wreath for each side
// it was won with. On a narrow screen the list is one line, the war that is chosen, and opens over the page when it is pressed.
import { useState } from 'preact/hooks';
import { AGES, FIRST, WARS, warOf, warsOf, type War } from '../data/conquest';
import { best } from '../engine/conquest/save';
import { FIRM, firmOf, masters, seatOf, toWin } from '../engine/conquest/rules';
import { held, other, placeOf, sideOf, type Conquest, type Who } from '../engine/conquest/state';
import { TWISTS } from '../engine/conquest/twists';
import { yearLabel } from '../engine/util';
import type { laurels } from './conquestKeep';
import './conquestList.css';
import { FIRST_DAY } from '../data/conquest/battles';

type Won = ReturnType<typeof laurels>;
/** a wreath of laurel, open at the top: where each leaf grows, and which way it points */
const LEAF = [[13.5, 19.8, -46], [13.5, 19.8, 22], [17.1, 17.9, -78], [17.1, 17.9, -10], [19.2, 14.4, -110], [19.2, 14.4, -42], [19.0, 10.3, -142], [19.0, 10.3, -74], [16.8, 6.9, -140], [10.5, 19.8, -202], [10.5, 19.8, -134], [6.9, 17.9, -170], [6.9, 17.9, -102], [4.8, 14.4, -138], [4.8, 14.4, -70], [5.0, 10.3, -106], [5.0, 10.3, -38], [7.2, 6.9, -40]];
/** in the colour of the side that won */
const Wreath = ({ w, k }: { w: War; k: Who }) => <svg class="cq-sprig" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style={{ '--sp': w.sides[k].colour, '--sp-dark': w.sides[k].dark }}>
  <path d="M7.6 5.6A8 8 0 0 0 9 19.8L15 21.4M16.4 5.6A8 8 0 0 1 15 19.8L9 21.4" fill="none" />{LEAF.map(([x, y, r]) => <path key={`${x} ${y} ${r}`} d="M0 0C1 -1.7 3.6 -1.9 5.2 0C3.6 1.7 1 1.5 0 0Z" transform={`translate(${x} ${y}) rotate(${r})`} />)}
</svg>;
const wins = (won: Won, w: War): Who[] => ([0, 1] as const).filter((k) => best(won, w.id, k));

export function WarList({ id, won, pick, old, go, day, doors }: { /** the other ways to play, each with a word of what it is */ doors?: [name: string, say: string, go: () => void][]; /** one battle and no war, for him who came to fight and has fought nothing yet (R768) */ day?: () => void; id: War['id']; won: Won; pick: (id: War['id']) => void; old?: Conquest; go: () => void }) {
  const [open, setOpen] = useState(false), w = warOf(id), choose = (x: War['id']) => { pick(x); setOpen(false); };
  // the small war that teaches (R733): over all the others until a war is won, and under them afterwards
  const first = <button class={`cq-1st ${id === FIRST.id ? 'sel' : ''}`} aria-pressed={id === FIRST.id} data-war={FIRST.id} data-first={id === FIRST.id ? true : undefined} onClick={() => choose(FIRST.id)}><b>First command</b><span>{won.length ? yearLabel(FIRST.year) : <em>begin here</em>}</span></button>;
  return <div class={`cq-wars ${open ? 'open' : ''}`} role="group" aria-label="The war">
    {old && <button class="cq-old" data-first onClick={go}><b>Go on with your war</b><span>{sideOf(old, old.me).name}, turn {old.turn}</span></button>}
    <button class="cq-now" aria-expanded={open} data-first={old ? undefined : true} onClick={() => setOpen(!open)}><b>{w === FIRST ? 'First command' : w.name}</b><span>{w === FIRST && !won.length ? <em>begin here</em> : yearLabel(w.year)}</span><u>{open ? 'Close' : `All ${WARS.length} wars`}</u></button>
    {!won.length && first}
    {!won.length && day && <button class="cq-1st cq-day" onClick={day}><b>One battle, now</b><span>{FIRST_DAY.name}, {yearLabel(FIRST_DAY.year)}</span></button>}
    {/* the two that a buyer would open first stood among the small words at the top (R785) */doors?.map(([name, say, go]) => <button key={name} class="cq-1st cq-day cq-mode" onClick={go}><b>{name}</b><span>{say}</span></button>)}
    {AGES.map((g, i) => <div class="cq-age" key={g.name}><h2>{g.name}</h2>{warsOf(i).map((x) => { const l = wins(won, x); return (
      <button key={x.id} class={x.id === id ? 'sel' : ''} aria-pressed={x.id === id} data-war={x.id} data-first={x.id === id ? true : undefined} onClick={() => choose(x.id)}
        aria-label={`${x.name}, ${yearLabel(x.year)}${l.length ? `, won as ${l.map((k) => x.sides[k].name).join(' and as ')}` : ''}`}>
        <b>{x.name}</b>{l.length > 0 && <i>{l.map((k) => <Wreath key={k} w={x} k={k} />)}</i>}<span>{yearLabel(x.year)}</span></button>); })}</div>)}
    {won.length > 0 && first}
  </div>;
}
/** What must be done to win, over the page; and the rule that only this war has, over its sides. */
/** what wins it: how many places, and which of them by name */
export const goalOf = (c: Conquest): string => `${TWISTS[c.war]?.goal?.(c, c.me) ?? `Hold ${toWin(c)} of the ${Object.keys(c.towns).length} places, with ${placeOf(c, seatOf(c, other(c.me))).name}${c.turn < firmOf(c) ? `, on turn ${FIRM} or later` : ''}`}.`;
/** ...and once he has all of it before that turn, what is still wanted */
export const almost = (c: Conquest): string | undefined => (c.turn < firmOf(c) && masters(c, c.me) ? `You have it. Hold it until turn ${FIRM}` : !TWISTS[c.war]?.goal && !TWISTS[c.war]?.last && c.turn > c.of * 0.6 ? `Most places on turn ${c.of} wins, ${held(c, c.me).length} to ${held(c, other(c.me)).length}; or ${toWin(c)}${c.towns[seatOf(c, other(c.me))].owner !== c.me ? `, with ${placeOf(c, seatOf(c, other(c.me))).name}` : ''}` : undefined);
export const OwnRule = ({ c, goal }: { c: Conquest; /** what wins it */ goal: string }) => { const t = TWISTS[c.war]?.say; return <p class="cq-own">{t && <>{t} </>}<span>{goal}</span></p>; };
