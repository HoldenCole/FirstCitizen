// The great work he has in hand, played (engine/opus.ts, R844): the site in a picture, and under it its four parts from the roof
// down, each with the gangs on it, how much of it has not set, and the chance that it gives way; beside them what he may do
// himself this month, and the man across the street. The month can be ended from here, so that a work may be followed through.
import { nPoints } from '../engine/puncta';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { GameState } from '../engine/types';
import { KINDS, SIGNS, SITES, type OpusSite } from '../data/opera';
import { allNeed, canOpen, canWork, chooseSite, crackOdds, feastCost, foeOf, frost, gone, groundCost, hisPart, idle, ironCost, laid, leaveOpus, mendCrack, monthCost, needOf, openOpus, openRisk, opusStrike, opusStrokes, opusTurn, partDone, setCrew, setGang, wage, worthOf, type OpusName } from '../engine/opus';
import { opusOf, type Opus } from '../engine/opusState';
import { monthsFor } from '../data/world';
import { shortName } from '../engine/util';
import { coins } from './coins';
import { Modal, oddsClass, pct } from './common';
import { Facts } from './factList';
import { readResult } from './facts';
import { typing } from './keys';
import { opusPlate, type SiteView } from './opusArt';
import { trySample } from './sample';
import { play } from './sound';
import { store } from './store';

/** what the page shows after the doors have opened, or come down */
export interface OpusEnd { o: Opus; text: string; ok: boolean }
export const atOpus = (s: GameState): boolean => { if (store.opus && ((!opusOf(s) && !store.opusEnd) || s.gameOver)) { store.opus = false; store.opusEnd = undefined; } return store.opus && !s.pending.length; };
/** The line about it on the Overview. */
export function opusLine(s: GameState): { text: string; warn: boolean } | undefined {
  const o = opusOf(s); if (!o) return undefined;
  const q = Math.round((laid(o) / allNeed(o)) * 100);
  return { warn: o.crack !== undefined && !o.auto, text: !o.site ? `The ${o.name}: choose the ground.` : o.crack !== undefined ? `The ${o.name}: the ${KINDS[o.kind].parts[o.crack][0].toLowerCase()} cracked. They wait for your word.` : partDone(o, 3) ? `The ${o.name} is finished. Open it.` : `The ${o.name}: ${q}% built${canOpen(o) ? ', and could be opened' : ''}${o.auto ? '. The builder sees to it' : ''}.` };
}
const viewOf = (s: GameState, o: Opus, site: OpusSite, open?: boolean): SiteView => ({ kind: o.kind, site, winter: frost(s), done: o.parts.map((p, i) => p.done / needOf(o, i)), green: o.parts.map((p, i) => p.green / needOf(o, i)), gangs: o.at, idle: open ? 0 : o.site ? idle(o) : 0, stone: o.stone, crack: o.crack, his: o.his && { done: o.his.done / allNeed(o), crew: o.his.crew, open: o.his.open !== undefined }, open });
const Plate = ({ v }: { v: SiteView }) => { const narrow = innerWidth < 720, key = JSON.stringify([v, narrow]), art = useMemo(() => opusPlate(v, narrow), [key]); return <div class="op-plate" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />; };
const NAMES: { id: OpusName; name: string }[] = [{ id: 'own', name: 'Your own name on it' }, { id: 'father', name: 'Your father\'s name on it' }, { id: 'people', name: '"The People built this"' }];

export function OpusWindow({ s }: { s: GameState }) {
  const o = store.opusEnd?.o ?? opusOf(s)!, end = store.opusEnd, [spot, setSpot] = useState<OpusSite>('forum'), [on, setOn] = useState<number>(), [naming, setNaming] = useState(false), [feast, setFeast] = useState(false), [good, setGood] = useState<boolean>();
  const f = foeOf(s, o), high = [3, 2, 1, 0].find((i) => canWork(o, i)) ?? 0, part = on ?? high, strokes = end || naming || !o.site ? [] : opusStrokes(s, part), away = hisPart(s), ready = canOpen(o), risk = openRisk(o), cost = o.site ? monthCost(s, o) : 0;
  const tell = (ok?: boolean) => { setGood(ok); play(ok === false ? 'bad' : ok ? 'good' : 'choose'); store.commit(); };
  const home = () => { store.opus = false; store.opusEnd = undefined; if (store.sample) store.setGame(undefined); else store.commit(); };
  const month = () => { if (o.crack !== undefined && !o.auto) return; setGood(undefined); setOn(undefined); const was = laid(o); if (store.sample) { opusTurn(s); s.month = (s.month + 1) % 12; if (!s.month) s.year++; s.stats.monthsPlayed++; s.player.actionsLeft = 3; store.commit(); } else store.endNow?.(); const now = opusOf(s); play(now?.crack !== undefined ? 'bad' : now && laid(now) > was ? 'good' : 'turn'); };
  const doors = (who: OpusName) => { const was: Opus = structuredClone(o), r = openOpus(s, who, feast); if (!r) return; setNaming(false); if (r.fell) { tell(false); return; } store.opusEnd = { o: { ...was, his: was.his }, text: r.text, ok: true }; play('victory'); store.commit(); };
  const keys = useRef<{ strokes: typeof strokes; month: () => void; home: () => void; move: (d: number) => void; gang: (d: 1 | -1) => void; hit: (id: string) => void }>(undefined); keys.current = { strokes, month: () => { if (!naming && o.site && !end) month(); }, home, move: (d) => setOn(Math.max(0, Math.min(3, part + d))), gang: (d) => { if (o.site && !end && !naming) { setGang(s, part, d); store.commit(); } }, hit: (id) => tell(opusStrike(s, id, part)) };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || document.querySelectorAll('.modal').length > 1) return;
      const k = keys.current!, at = Number(e.key) - 1;
      if (e.key === 'Escape') { e.preventDefault(); k.home(); } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); k.move(e.key === 'ArrowUp' ? 1 : -1); } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); k.gang(e.key === 'ArrowRight' ? 1 : -1); }
      else if (e.key === 'Enter' && !(e.target as HTMLElement).closest('button')) { e.preventDefault(); k.month(); } else if (k.strokes[at] && !k.strokes[at].why) { e.preventDefault(); k.hit(k.strokes[at].id); }
    };
    document.addEventListener('keydown', key, true); return () => document.removeEventListener('keydown', key, true); // before the page's own keys: Escape leaves this window, and opens no menu over it
  }, []);

  if (end) { // the day itself
    return <Modal size="stage"><div class="op">
      <div class="op-head"><h2>{o.name}</h2><span class="op-when">{SITES[o.site!].name}</span></div>
      <Plate v={viewOf(s, { ...o, his: opusOf(s)?.his ?? o.his }, o.site!, true)} />
      <div class="op-end" role="status"><p>{end.text.split(/(?<=\.) /).filter((x) => !/\d/.test(x)).join(' ')}</p><Facts facts={readResult(end.text).facts} /></div>
      <div class="op-foot"><button class="btn primary" data-first onClick={home}>{store.sample ? 'Back to the title' : 'Go home'}</button>{store.sample && <button class="btn" onClick={() => { store.opusEnd = undefined; trySample(store.sample!); }}>Once more</button>}</div>
    </div></Modal>;
  }
  if (!o.site) { // the ground
    const c = groundCost(s, o.kind, spot), d = SITES[spot];
    return <Modal size="stage"><div class="op">
      <div class="op-head"><h2>{KINDS[o.kind].name}: where?</h2></div>
      <Plate v={viewOf(s, o, spot)} />
      <div class="op-sites" role="group" aria-label="The ground">{(Object.keys(SITES) as OpusSite[]).map((w) => { const g = SITES[w], n = groundCost(s, o.kind, w); return (
        <button key={w} class={`op-site${w === spot ? ' on' : ''}`} aria-pressed={w === spot} onClick={() => setSpot(w)}><b>{g.name}</b><span>{coins(n)}</span><span>{g.ground === 'wet' ? 'Soft, wet ground' : g.ground === 'rock' ? 'Rock' : 'Firm ground'}; {g.seen}</span></button>); })}</div>
      <p class="op-said">{d.ground === 'wet' ? 'On wet ground a part that has not set gives way more easily.' : d.ground === 'rock' ? 'On rock a part that has not set is safer.' : d.clear ? 'Forty families live there. The people will not forget who moved them.' : 'Whatever stands here is seen by everyone who matters.'}</p>
      <div class="op-foot"><button class="btn primary" data-first disabled={s.player.money < c} onClick={() => { chooseSite(s, spot); tell(); }}>Buy this ground: {coins(c)}</button><button class="btn" onClick={() => { leaveOpus(s); home(); }}>{store.sample ? 'Back to the title' : 'Leave it for now'}</button></div>
    </div></Modal>;
  }
  const names = KINDS[o.kind].parts;
  return <Modal size="stage"><div class="op">
    <div class="op-head"><h2>{o.name}</h2><span class="op-when">{monthsFor(s.year)[s.month]}{frost(s) ? ': the lime is slow to set' : ''}. You have {coins(s.player.money)}</span>
      {!naming && <label class="op-auto"><input type="checkbox" checked={!!o.auto} onChange={() => { if (o.auto) delete o.auto; else o.auto = 1; store.commit(); }} /> Let the builder see to it</label>}</div>
    <Plate v={viewOf(s, o, o.site)} />
    {naming ? <div class="op-day">
      <p class="op-said">{risk > 0.005 ? <>The chance that it comes down on the crowd: <b class={oddsClass(1 - risk)}>{pct(risk)}</b></> : 'It will stand.'}{!partDone(o, 3) && ` The ${names[3][0].toLowerCase()} ${/s$/.test(names[3][0]) ? 'are' : 'is'} not finished, and it counts for less.`}</p>
      <label class="op-feast"><input type="checkbox" checked={feast} disabled={s.player.money < feastCost(s, o)} onChange={() => setFeast(!feast)} /> A dinner for the people that day: {coins(feastCost(s, o))}, popularity +6</label>
      <div class="op-names">{NAMES.map((x) => { const w = worthOf(o, x.id, feast); return <button key={x.id} class="op-site" onClick={() => doors(x.id)}><b>{x.name}</b><span>Dignitas +{w.dig}, popularity +{w.pop}, prestige +{w.prestige}</span></button>; })}</div>
      <div class="op-foot"><button class="btn" onClick={() => setNaming(false)}>Not yet</button></div>
    </div> : <>
      {o.last && <p class={`op-last${good === false ? ' no' : ''}`} role="status">{o.last}</p>}
      <div class="op-under">
        <div role="group" aria-label="The parts of it, from the top">{[3, 2, 1, 0].map((i) => { const p = o.parts[i], need = needOf(o, i), odds = i < 3 ? crackOdds(o, i) : 0, can = canWork(o, i), fin = partDone(o, i); return (
          <div key={i} class={`op-part${i === part ? ' on' : ''}${o.crack === i ? ' broke' : ''}`}>
            <button class="op-pick" aria-pressed={i === part} onClick={() => setOn(i)}><b>{names[i][0]}{p.flaw ? ', clamped' : ''}</b><i role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((p.done / need) * 100)} aria-label={`${names[i][0]} built`}><u style={{ width: `${(p.done / need) * 100}%` }} /><s style={{ left: `${((p.done - p.green) / need) * 100}%`, width: `${(p.green / need) * 100}%` }} /></i>
              <span>{o.crack === i ? 'Cracked' : fin ? (p.green >= 0.2 ? 'Up, but not set' : 'Up, and set') : p.done > 0 ? `${Math.round((p.done / need) * 100)}% up${p.green > 0.1 ? `, ${p.green > p.done * 0.6 ? 'all still wet' : p.green > p.done * 0.25 ? 'half of it wet' : 'nearly set'}` : ', and set'}` : can ? 'Can be begun' : `Waits for the ${names[Math.max(0, i - 1)][0].toLowerCase()}`}</span></button>
            <span class="op-gangs">{!fin && <><button aria-label={`A gang fewer on the ${names[i][0]}`} disabled={!!away || !!o.auto || o.at[i] < 1} onClick={() => { setGang(s, i, -1); setOn(i); store.commit(); }}>−</button><b>{o.at[i]}</b><button aria-label={`A gang more on the ${names[i][0]}`} disabled={!!away || !!o.auto || idle(o) < 1 || !can} onClick={() => { setGang(s, i, 1); setOn(i); store.commit(); }}>+</button></>}</span>
            <span class="op-odds">{odds >= 0.005 ? <><b class={oddsClass(1 - odds * 1.6)}>{pct(odds)}</b> may crack</> : ''}</span>
          </div>); })}
          <div class="op-part op-crew"><span class="op-yard"><b>Gangs</b> <span>{idle(o) ? `${idle(o)} in the yard cutting stone, ` : ''}{Math.round(o.stone)} load{Math.round(o.stone) === 1 ? '' : 's'} ready</span></span>
            <span class="op-gangs"><button aria-label="Pay off a gang" disabled={!!away || !!o.auto || o.crew < 2} onClick={() => { setCrew(s, -1); store.commit(); }}>−</button><b>{o.crew}</b><button aria-label="Hire a gang" disabled={!!away || !!o.auto || o.crew > 5} onClick={() => { setCrew(s, 1); store.commit(); }}>+</button></span><span class="op-odds">{o.crew < 6 ? `one more: ${coins(wage(s, o, o.crew + 1))}` : ''}</span></div>
        </div>
        <div class="op-do">
          {o.crack !== undefined && !o.auto ? <div class="op-strokes">
            <button class="op-stroke" onClick={() => { mendCrack(s, 'lay'); tell(true); }}><b>Take it down and lay it again</b><span>All that stood on it is half lost. It will be sound.</span></button>
            <button class="op-stroke" disabled={s.player.money < ironCost(s, o)} onClick={() => { mendCrack(s, 'iron'); tell(); }}><b>Clamp it with iron</b><span>{coins(ironCost(s, o))}, and nothing is lost. It may fall on the day you open it (15%).</span></button></div>
          : <div class="op-strokes">{strokes.map((x, i) => <button key={x.id} class="op-stroke" disabled={!!x.why} onClick={() => tell(opusStrike(s, x.id, part))}><b><kbd class="key">{i + 1}</kbd>{x.name}{x.p < 1 && !x.why && <em class={oddsClass(x.p)}>{pct(x.p)}</em>}</b><span>{x.why ?? x.does}</span></button>)}</div>}
          {f && o.his && <p class="op-his"><b>{shortName(f)}</b> {o.his.open !== undefined ? 'has opened his, and is thanked for it in the street.' : `has ${Math.round((o.his.done / allNeed(o)) * 100)}% of his up${gone(f) ? '' : `, with ${o.his.crew} gang${o.his.crew > 1 ? 's' : ''}`}. ${o.his.last ?? ''}`}{o.his.open === undefined && !gone(f) && <em> {SIGNS[o.his.sign].say}. {SIGNS[o.his.sign].may}.</em>}</p>}
        </div>
      </div>
      <div class="op-foot">
        <button class={`btn${ready && partDone(o, 3) ? '' : ' primary'}`} disabled={o.crack !== undefined && !o.auto} onClick={month}>{s.player.money < cost ? 'End the month: no pay for the gangs' : <>End the month: {coins(cost)}</>}</button>
        <button class={`btn op-open${ready && partDone(o, 3) ? ' primary' : ''}`} disabled={!ready} title={ready ? undefined : o.crack !== undefined ? 'When the crack is seen to' : `When the ${names[2][0].toLowerCase()} ${/s$/.test(names[2][0]) ? 'are' : 'is'} up`} onClick={() => { setNaming(true); setFeast(false); }}>Open it</button>
        <span class="op-left">{away ?? `You have ${nPoints(s.player.actionsLeft)}; each of these takes 2. `}</span>
        <button class="btn op-home" onClick={home}>{store.sample ? 'Back to the title' : 'Go home'}</button>
      </div></>}
  </div></Modal>;
}
