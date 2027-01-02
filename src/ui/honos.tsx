// The count (R716): the first year of a man who begins in office, played on his own page. Twelve parts of the people, of the
// House or of the Circus stand there as men: with a hand up for you, unmoved, or with their backs turned. He goes to three
// of them a month. Whom the enemy means to see is shown beforehand. After the vote the same place holds the lawsuit.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../engine/types';
import { honosMine, honosOf, type HonosState } from '../engine/honosState';
import { billName, chanceNow, errandsAtFoe, errandsFor, honosAuto, MOST, partsOf, runErrand, suitChance, suitRuns, tally, type Errand } from '../engine/honos';
import { player, shortName } from '../engine/util';
import { Face, facesShown } from './common';
import { store } from './store';

const MAN = 'M6 1.2a2.3 2.3 0 1 1 0 4.6a2.3 2.3 0 0 1 0-4.6M2.4 8.4q3.6-3 7.2 0l1.1 11.4H1.3z', UP = 'M8.6 8.6L11.4 2.2l-1.6-.6L7 7z';
function Men({ n, side }: { n: number; side: 1 | 0 | -1 }) {
  return <svg class="hc-men" viewBox={`0 0 ${n * 13} 21`} aria-hidden="true">{Array.from({ length: n }, (_x, i) => <path key={i} transform={`translate(${i * 13} 0)`} d={side === 1 ? `${MAN}${UP}` : MAN} />)}</svg>;
}
const pct = (p: number) => `${Math.round(p * 100)}%`;
const WANT = { word: 'They like a man who can speak.', purse: 'They like money.', favour: 'They like to be owed something.' } as const;
const SIDE = { 1: 'yours', 0: 'open', [-1]: 'his' } as Record<number, string>;

function Ways({ list, run }: { list: Errand[]; run: (e: Errand) => void }) {
  // that there are none left is said once, above
  return <div class="hc-ways">{list.map((e) => <button key={e.way} class="hc-way" disabled={!!e.why} onClick={() => run(e)}><b>{e.name}</b><span class="hc-p">{e.p >= 1 ? 'certain' : pct(e.p)}</span><span class="hc-cost">{(e.why?.startsWith('No errands') ? undefined : e.why) ?? e.cost}</span></button>)}</div>;
}
function Standing({ h, name }: { h: HonosState; name: string }) {
  return <div class="hc-power" data-tip="The higher he stands, the more parts he can work on in a month, and the better the judge hears him."><span>{`The standing of ${name}`}</span><i><u style={{ width: `${h.power}%` }} /></i><b>{h.power}</b></div>;
}

export function HonosCount({ s }: { s: GameState }) {
  const [at, setAt] = useState(-1), [open1, setOpen1] = useState(false), ways = useRef<HTMLDivElement>(null);
  // on a phone what can be done there lies under the edge of the screen
  useEffect(() => { if (at >= 0) ways.current?.scrollIntoView({ block: 'nearest', behavior: document.documentElement.dataset.still !== undefined ? 'auto' : 'smooth' }); }, [at]);
  const h = honosOf(s), foe = h && s.people[h.foe];
  if (!h || !foe || !foe.alive || foe.exiled || h.phase === 'over' || !honosMine(s, h) || (h.phase === 'court' && !suitRuns(s, h)) || (h.phase === 'count' && !h.bill)) return null;
  const f = shortName(foe), me = player(s), faces = facesShown();
  const done = (go: () => void) => { go(); store.commit(); };
  const left = `${['No errands', 'One errand', 'Two errands', 'Three errands'][h.left]} left in this contest this month`;
  const months = Math.max(0, h.day - s.stats.monthsPlayed);
  // the wait for the judge is one line, and another contest may be fought beside it (R724)
  if (h.phase !== 'count' && !open1) return (
    <section class="hc hc-shut" aria-label="The lawsuit">
      <button class="hc-line" aria-expanded={false} onClick={() => setOpen1(true)}>{faces && <Face p={foe} s={s} w={32} close />}<b>{h.phase === 'court' ? `${f} is suing you` : `${f} means to go to law with you`}</b><span>{pct(suitChance(s, h))} before a judge today</span><i>{h.left ? 'One errand left' : 'Done for this month'}</i></button>
    </section>
  );
  if (h.phase !== 'count') return (
    <section class="hc" aria-label="The lawsuit">
      <div class="hc-head"><div class="hc-me">{faces && <Face p={me} s={s} w={52} close />}</div>
        <div class="hc-what"><p class="hc-was">{h.won ? 'You carried' : 'You lost'} {billName(h)}.</p><h3>{h.phase === 'court' ? `${f} is suing you` : `${f} means to go to law with you`}</h3><p>{player(s).exiled ? 'If it came to a judge now, with you away, you would have' : 'Before a judge today you would have'} <b>{pct(suitChance(s, h))}</b>.</p></div>
        <button class="hc-foe" onClick={() => store.showPerson(foe.id)} aria-label={f}>{faces && <Face p={foe} s={s} w={52} close />}</button></div>
      <div class="hc-scales"><div><Tablets n={h.pro} /><span>speak for you: {h.pro}</span></div><div class="hc-his"><Tablets n={h.con} /><span>speak against you: {h.con}</span></div></div>
      <Standing h={h} name={f} />
      <p class="hc-left">{left}.</p>
      <Ways list={errandsAtFoe(s, h)} run={(e) => done(() => runErrand(s, e.way))} />
      <p class="hc-last" aria-live="polite">{h.last}</p>
      <button class="linkish" onClick={() => setOpen1(false)}>Put it away</button>
    </section>
  );
  const list = partsOf(h), mine = tally(h, 1), his = tally(h, -1), open = tally(h, 0), sel = at >= 0 ? list[at] : undefined;
  return (
    <section class="hc hc-run" aria-label="The count">
      <div class="hc-head"><div class="hc-me">{faces && <Face p={me} s={s} w={52} close />}<b>{mine}</b></div>
        <div class="hc-what"><h3>{billName(h).replace(/^the /, 'The ')}</h3>
          <div class="hc-tally" aria-hidden="true"><u class="a" style={{ flexGrow: mine }} /><u class="o" style={{ flexGrow: open }} /><u class="z" style={{ flexGrow: his }} /><em /></div>
          <p>{h.kind === 'ludi' ? `${MOST} of 35 rows make the day yours. ` : h.kind === 'caesaris' || h.kind === 'praetor' ? `${MOST} of the 35 benches carry it. ` : `${MOST} of 35 carry it. `}{months ? `You have ${['', '', 'two', 'three'][months + 1] ?? months + 1} months.` : h.kind === 'ludi' ? 'The day is at the end of this month.' : 'The vote is at the end of this month.'} If {f} makes his round: <b>{pct(chanceNow(s, h, true))}</b>.</p></div>
        <button class="hc-foe" onClick={() => store.showPerson(foe.id)} aria-label={f}><b>{his}</b>{faces && <Face p={foe} s={s} w={52} close />}</button></div>
      <div class="hc-parts">{list.map(([name, n], i) => {
        const side = h.side[i], coming = h.marks.includes(i) && !h.held.includes(i) && side !== -1;
        return <button key={name} class={`hc-part s${side + 1}${at === i ? ' on' : ''}${coming ? ' coming' : ''}`} aria-pressed={at === i} onClick={() => setAt(at === i ? -1 : i)} aria-label={`${name}, ${n}, ${SIDE[side]}${coming ? `, ${f} is coming` : ''}`}>
          <Men n={n} side={side} /><span>{name}</span><small>{h.held.includes(i) ? 'held by you' : coming ? 'he is coming' : SIDE[side]}</small></button>;
      })}</div>
      <p class="hc-left">{left}. {h.last ? <span class="hc-last" aria-live="polite">{h.last}</span> : h.left ? <span class="hc-last">{sel ? '' : `Choose where to go. ${f} will see the ones marked.`}</span> : null}</p>
      {sel && <div class="hc-sel" ref={ways}><h4>{sel[0]}: {sel[1]} votes, {SIDE[h.side[at]]}</h4>{h.side[at] !== 1 && <p>{WANT[h.want[at]]}</p>}<Ways list={errandsFor(s, h, at)} run={(e) => done(() => runErrand(s, e.way, at))} /></div>}
      <Standing h={h} name={f} />
      <div class="hc-foot"><Ways list={errandsAtFoe(s, h)} run={(e) => done(() => runErrand(s, e.way))} />
        {h.left > 0 && <button class="linkish" onClick={() => done(() => honosAuto(s))}>Let your friends go round</button>}</div>
    </section>
  );
}
function Tablets({ n }: { n: number }) {
  const k = Math.min(n, 10);
  return <svg class="hc-tabs" viewBox={`0 0 ${Math.max(1, k) * 15} 20`} style={{ width: `${Math.max(1, k) * 15}px` }} aria-hidden="true">{Array.from({ length: k }, (_x, i) => <g key={i} transform={`translate(${i * 15} 0)`}><path d="M1 2h11v16H1z" /><path class="l" d="M3 6h7M3 10h7M3 14h4" /></g>)}</svg>;
}
