// Your own plot, played (engine/machinae.ts, R729): the man, how far you have him and how much he knows; under him the places
// where something can be done this month, drawn, each with its odds; and at the foot the one throw for all of it.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../engine/types';
import { MOVES, WATCH, type Aim } from '../data/machinae';
import { AMENDS, answerHim, denyOdds, doneNow, dropPlot, lastMonth, lieLow, MONTHS, plotName, plotNow, putAway, QUIET, quickOdds, settlePlot, strike, strikeName, strikeOdds, waysNow, workOn, type Open } from '../engine/machinae';
import { capital } from '../engine/indicia';
import { shortName } from '../engine/util';
import { coins } from './coins';
import { Face, facesShown, Modal, oddsClass, pct, Portrait } from './common';
import { Facts } from './factList';
import { readResult } from './facts';
import { typing } from './keys';
import type { PlaceId } from './placeArt';
import { plateIn } from './ring';
import { trySample } from './sample';
import { play } from './sound';
import { store } from './store';

export const atPlot = (s: GameState): boolean => { if (store.plot && (!plotNow(s) || s.gameOver)) store.plot = false; return !!store.plot && !s.pending.length; };

/** One of the two measures: a drawn line that fills, with the figure at its end. */
function Measure({ name, value, was, red }: { name: string; value: number; was: number; red?: boolean }) {
  const d = value - was;
  return <div class={`pl-measure${red ? ' red' : ''}`} role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={name}><span>{name}</span><i><b style={{ width: `${value}%` }} /></i><em>{value}{d ? <small class={(d > 0) === !red ? 'up' : 'down'}>{d > 0 ? '+' : '−'}{Math.abs(d)}</small> : null}</em></div>;
}

const END_AT: Record<Aim, PlaceId> = { client: 'morning', tie: 'portico', stand: 'campus', friend: 'garden' };

export function PlotWindow({ s }: { s: GameState }) {
  const m = plotNow(s)!, p = s.people[m.who], start = useRef({ grip: m.grip, eye: m.eye }), [chosen, setChosen] = useState<Open>(), [sure, setSure] = useState(false);
  const over = !!m.end, done = doneNow(s, m), last = lastMonth(m), acts = s.player.actionsLeft, foe = m.aim !== 'friend', ways = over || done || last || m.found ? [] : waysNow(s, m), so = strikeOdds(s, m), none = acts < 1 ? 'Not enough action points' : null;
  const mark = () => { start.current = { grip: m.grip, eye: m.eye }; setSure(false); };
  const tell = () => { play(m.end ? (m.end.ok ? 'victory' : 'defeat') : m.says?.yes ? 'good' : 'choose'); store.commit(); };
  const go = (o: Open) => { if (o.why || none) return; mark(); if (workOn(s, o.id)) { setChosen(o); tell(); } };
  const hit = () => { mark(); if (strike(s)) tell(); };
  const home = () => { store.plot = false; store.setGame(undefined); }; // a scene by itself has no life behind it to fall back into
  const leave = () => {
    if (store.sample) { // by itself, from the title: the months pass at once
      if (m.end || !done || m.found) { home(); return; }
      if (done) { s.month = (s.month + 1) % 12; if (!s.month) s.year++; s.player.actionsLeft = 3; mark(); setChosen(undefined); store.commit(); return; }
    }
    if (m.end) putAway(s); store.plot = false; store.commit();
  };
  const rows: { id: string; name: string; terms: string; odds?: number; why?: string | null; go: () => void }[] = over ? [] : m.found ? [
    { id: 'deny', name: 'Swear it was not you', terms: 'If not believed, you lose it all', odds: denyOdds(s, m), go: () => { mark(); if (answerHim(s, 'deny')) tell(); } },
    { id: 'hit', name: strikeName(m), terms: 'Now, with what you have', odds: so, why: none, go: hit },
    { id: 'amends', name: 'Give him your hand', terms: `Influence −${AMENDS}, and it is over`, why: s.player.influence < AMENDS ? `Costs ${AMENDS} influence` : null, go: () => { mark(); if (answerHim(s, 'amends')) tell(); } },
  ] : [
    ...(m.step ? [{ id: 'hit', name: strikeName(m), terms: 'All of it on one throw', odds: so, why: none, go: hit }] : []),
    ...(!done && !last ? [{ id: 'lie', name: 'Lie low this month', terms: `He forgets ${QUIET.eye}, your grip −${QUIET.grip}`, go: () => { mark(); setChosen(undefined); if (lieLow(s)) tell(); } }] : []),
    { id: 'drop', name: sure ? 'Yes, let it go' : 'Let it go', terms: 'He will never know', go: () => { if (!sure) { setSure(true); return; } if (store.sample) { home(); return; } dropPlot(s); store.plot = false; store.commit(); } },
  ];
  const keys = useRef({ ways, rows, go, leave, shut: false }); keys.current = { ways, rows, go, leave, shut: !!m.found && !over };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || document.querySelectorAll('.modal').length > 1) return;
      const k = keys.current; if (e.key === 'Escape' && !k.shut) { e.preventDefault(); k.leave(); return; }
      if (!/^[1-9]$/.test(e.key)) return;
      const i = Number(e.key) - 1, r = k.rows[i - k.ways.length]; e.preventDefault();
      if (k.ways[i]) k.go(k.ways[i]); else if (r && !r.why) r.go();
    };
    document.addEventListener('keydown', key, true); return () => document.removeEventListener('keydown', key, true); // before the page's own keys: Escape leaves this window, and opens no menu over it
  }, []);
  const left = MONTHS - m.step, said = m.end?.line ?? m.says?.line, watch = m.watch && !m.found && !over && !last ? WATCH[m.watch][foe ? 0 : 1] : undefined, answer = done || last || m.found ? m.says?.his : undefined;
  const big = rows.find((r) => r.id === 'hit'), shown = over ? END_AT[m.aim] : chosen?.place, note = over ? m.end!.text.split(/[;.] ?/).filter((x) => x && !/\d|can fall no lower/.test(x)).map((x) => `${capital(x.trim())}.`).join(' ') : '';
  return (
    <Modal size="stage">
      <div class={`pl${over ? (m.end!.ok ? ' won' : ' lost') : ''}`}>
        <div class="pl-head">
          <h2>{plotName(s, m)}</h2>
          <span class="pl-when">{over ? '' : m.found ? 'He has found you out' : last ? 'The last month' : `Month ${Math.min(MONTHS, done ? m.step : m.step + 1)} of ${MONTHS}`}</span>
          {!over && !m.found && !done && !none && <button class="linkish pl-quick" onClick={() => { mark(); if (settlePlot(s)) tell(); }}>Settle it quickly <b class={oddsClass(quickOdds(s, m))}>{pct(quickOdds(s, m))}</b></button>}
        </div>
        <div class="pl-man">
          <div class={`pl-face${over ? (m.end!.ok === foe ? ' cold' : ' glad') : ''}`} key={`${m.step}${over}`}>{facesShown() ? <Face p={p} s={s} w={150} close /> : <Portrait p={p} s={s} />}</div>
          <div class="pl-state">
            <Measure name="Your grip on him" value={m.grip} was={start.current.grip} />
            <Measure name={foe ? 'What he knows' : 'What he sees through'} value={m.eye} was={start.current.eye} red />
            <p class="pl-his">{over ? '' : m.found ? 'He is at your door, and he is not alone.' : answer ?? (watch ? `${watch}.` : foe ? `${shortName(p)} ${m.eye >= 15 ? 'does not like you, and wonders' : 'suspects nothing'}.` : `${shortName(p)} is civil to you.`)}</p>
            {over && note && <p class="pl-his">{note}</p>}
            {m.move && !over && <p class="pl-move">{MOVES[m.move].see}. It falls next month if he still knows 50.</p>}
          </div>
          {big && <button class="pl-strike" disabled={!!big.why} onClick={big.go}><b class={oddsClass(so)}>{pct(so)}</b><span><kbd class="key">{ways.length + rows.indexOf(big) + 1}</kbd>{big.name}</span><small>{big.why ?? big.terms}</small></button>}
        </div>
        {ways.length > 0 ? (
          <div class={`pl-ways n${ways.length}`} role="group" aria-label="What you can do this month">
            {ways.map((o, i) => (
              <button class={`pl-way${o.watched ? ' watched' : ''}${o.own ? ' own' : ''}`} key={o.id} disabled={!!o.why || !!none} onClick={() => go(o)}>
                <span class="pl-plate" aria-hidden="true" dangerouslySetInnerHTML={{ __html: plateIn(s, o.place as PlaceId) }} />
                <span class="pl-name"><kbd class="key">{i + 1}</kbd>{o.name}</span>
                <span class="pl-terms"><b class={oddsClass(o.odds)}>{pct(o.odds)}</b> grip +{o.grip}<br />he learns {o.eye}{o.cost ? `, costs ${coins(o.cost)}` : ''}</span>
                <span class="pl-note">{o.why ?? (o.watched ? 'He is watching here' : o.note ?? '')}</span>
              </button>))}
          </div>
        ) : (
          <div class="pl-told" role="status" key={`t${m.step}${over}`}>
            {shown && <div class="pl-plate" aria-hidden="true" dangerouslySetInnerHTML={{ __html: plateIn(s, shown as PlaceId) }} />}
            <div class="pl-say">{said && <p class={over ? (m.end!.ok ? 'yes' : 'no') : m.says?.yes ? 'yes' : 'no'}>{said}</p>}{over && <Facts facts={readResult(`${m.end!.text}.`).facts} />}</div>
          </div>
        )}
        <div class="pl-foot">
          {over ? <><button class="btn primary" data-first onClick={leave}>{store.sample ? 'Back to the title' : 'Go home'}</button>{store.sample && <button class="btn" onClick={() => trySample(store.sample!)}>Once more</button>}</> : <>
            {rows.map((r, i) => r === big ? null : <button class="pl-do" key={r.id} disabled={!!r.why} onClick={r.go}><span><kbd class="key">{ways.length + i + 1}</kbd>{r.name}{r.odds !== undefined && <b class={oddsClass(r.odds)}>{pct(r.odds)}</b>}</span><small>{r.why ?? r.terms}</small></button>)}
            {!m.found && <button class="btn pl-leave" onClick={leave}>{done ? store.sample ? 'The next month' : 'Wait for next month' : store.sample ? 'Back to the title' : 'Later'}</button>}</>}
          {!over && !m.found && !done && !last && <span class="pl-left">{none ?? `${left} month${left > 1 ? 's' : ''} left; a deed takes 2 action points`}</span>}
        </div>
      </div>
    </Modal>
  );
}
