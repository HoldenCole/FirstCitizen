// The morning of a battle in Conquest (R736): the field from a height, his men on it as he has drawn them up, and yours, band
// by band, where you put them. A band is taken up with a press and set down with another; six common ways of standing are
// buttons. The staff's odds follow every man that is moved (engine/conquest/line.ts), and what stands here is what fights.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { setField } from '../engine/conquest/proelium';
import { byNight, canNight, playStrat, weigh } from '../engine/conquest/rules';
import { drawFor, helper, kinOf, menOf, moveBand, REAR, shapeLine, SHAPES, siteOf, type Shape } from '../engine/conquest/line';
import { usable, garrisonMen } from '../engine/conquest/proelium';
import { other, type Conquest, type Fight, type Unit } from '../engine/conquest/state';
import type { Design, Kin } from '../engine/consilia';
import type { Pugna } from '../engine/pugna';
import { bandName, Man, pct, TRICKS, Verb } from './conquestKit';
import { groundMore, PRIZE, prizeAt } from './conquestGround';
import { Board, place, useTall } from './fieldGame';
import { planOf } from './fieldArt';
import { bodyOf, sceneOf, stood, type Horizon } from './warField';
import { dustBank, fieldLand } from './warLand';
import { typing } from './keys';
import { play } from './sound';
import './conquestLineup.css';

export const LANES = ['the left wing', 'the left', 'the middle', 'the right', 'the right wing', 'behind the line'];
const SHAPE: Record<Shape, [string, string]> = {
  even: ['An even line', 'a little of everything'], left: ['Lean left', 'deep on the left, thin on the right'], right: ['Lean right', 'deep on the right, thin on the left'],
  wings: ['Strong ends', 'a thin middle, and few get away'], deep: ['A deep middle', 'through him, or not at all'], back: ['Keep men back', 'a thin line, and fewer dead'],
};
export const KIN: Record<Kin, string> = { steady: 'loses heart slowly', drill: 'gets its breath back quickly', wild: 'strong in the first rush', pike: 'strong on open ground, weak in the side', swift: 'slips away, and rides round', mailed: 'breaks a line on open ground, and tires' };
const kindSay = (u: Unit, kin?: Kin): string => (u.k === 'light' ? 'one volley, from where they stand' : u.k === 'beasts' ? 'one charge, and horses fear them' : kin ? KIN[kin] : u.k === 'horse' ? 'at home on the ends of the line' : 'holds where it stands');

/** What can be seen of his design from your side of the field. Never what to do about it. */
const CLUES: Record<Design, ((l: string, r: string) => string)[]> = {
  line: [() => 'An even line, and men behind it. No trick to be seen.', () => 'He stands as he always stands.', () => 'He is waiting for you to do something.'],
  envelop: [() => 'His middle stands forward, and it is thin.', () => 'Few men in the middle, many at both ends.', () => 'He shows you his middle. Look at his ends.'],
  oblique: [(l, r) => `His best men face your ${l}. His ${r} hangs back.`, (l) => `He leans on your ${l} with all he has.`, (_l, r) => `Nobody of note stands against your ${r}.`],
  wedge: [(l) => `One deep column, against ${l}.`, (l) => `Forty ranks against ${l}, and little beside them.`, (l) => `He points at ${l}, like a spear.`],
  feign: [() => 'They fidget, and the road behind them is clear.', () => 'A loose line, with room behind it to run.', () => 'His riders wait beside men who look ready to go.'],
  ditch: [() => 'Fresh earth and stakes before his line, none at the ends.', () => 'He has dug himself in. Dusk is enough for him.', () => 'A ditch in front, and he sits behind it.'],
  rush: [() => 'All of them in front, shouting. Nobody behind.', () => 'No order at all, and a great deal of noise.', () => 'They have eaten already. They mean to be quick.'],
  harass: [() => 'More arrows than swords. They will not close.', () => 'Loose riders, far apart, with full quivers.', () => 'They have come to shoot, and to go away again.'],
};
const side = (lane: number): string => (lane === 0 ? 'left' : 'right');
export function clueOf(c: Conquest, f: Fight, h: { d: Design; lane: number }): string { const l = CLUES[h.d], i = (c.seed + c.turn * 5 + f.mine) % l.length; return h.d === 'wedge' ? l[i](LANES[h.lane], '') : l[i](side(h.lane), side(4 - h.lane)); }

export function Lineup({ c, f, look, far, commit, fight, settle, back }: { c: Conquest; f: Fight; look: Pugna['look']; /** the town on the horizon, as it will stand there in the battle */ far?: Horizon; commit: () => void; fight: () => void; settle: () => void; back: () => void }) {
  const tall = useTall(), p = useMemo(() => planOf(5, tall), [tall]), [hand, setHand] = useState<number>(), top = useRef<HTMLDivElement>(null), he = other(c.me);
  const units = menOf(c, f), him = c.armies.find((a) => a.id === f.foe), his = him?.units ?? garrisonMen(f.garr ?? 1), line = f.line!, foe = f.his!, dust = !!foe.or, key = line.at.join() + f.night;
  const a = useMemo(() => { const x = JSON.parse(JSON.stringify(c)) as Conquest, g = x.fight!; if (g.his?.or) g.his = drawFor(x, g, 'line'); return setField(x, g); }, [key]);
  const land = useMemo(() => { const l = fieldLand(p, a.land, sceneOf(look, far)); return { back: l.back + groundMore(p, a.land, siteOf(c, f.at, f.attack).prize), front: l.front }; }, [p, look, dust]), prize = a.prize;
  const y = (i: number, foes: boolean) => (foes ? p.fy + (foe.d === 'envelop' && !dust && i === 2 ? 1 : foe.d === 'oblique' && !dust && Math.abs(i - foe.lane) > 2 ? -1.6 : foe.d === 'wedge' && !dust && i === foe.lane ? 1.4 : 0) * p.step : p.my);
  const set = (i: number, to: number) => { moveBand(c, f, i, to); weigh(c, f); play('click'); commit(); };
  const lane = (i: number) => { if (hand === undefined) return; if (line.at[hand] !== i) set(hand, i); else play('click'); setHand(undefined); };
  const act = useRef({ hand, line }); act.current = { hand, line };
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.defaultPrevented || typing(e) || document.querySelector('.modal')) return; const { hand: h, line: l } = act.current;
      if (h === undefined) return;
      if (e.key === 'Escape') { e.preventDefault(); setHand(undefined); return; }
      const at = l.at[h], to = e.key === 'ArrowLeft' ? (at === REAR ? 1 : at - 1) : e.key === 'ArrowRight' ? (at === REAR ? 3 : at + 1) : e.key === 'ArrowDown' ? REAR : e.key === 'ArrowUp' ? (at === REAR ? 2 : at) : undefined;
      if (to !== undefined) { e.preventDefault(); e.stopPropagation(); if (to >= 0 && to <= REAR && to !== at && !(at !== REAR && to === REAR && e.key !== 'ArrowDown')) { set(h, to); requestAnimationFrame(() => top.current?.querySelector<HTMLElement>(`[data-band="${h}"]`)?.focus({ preventScroll: true })); } }
    };
    document.addEventListener('keydown', on, true); return () => document.removeEventListener('keydown', on, true);
  }, []);
  const sides = [stood(units.map((u) => ({ ...u, name: '' })), line.at), stood(his.map((u) => ({ ...u, name: '' })), foe.at)];
  const art = (
    <svg class="fg-svg" viewBox={`0 0 ${p.W} ${p.H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <g dangerouslySetInnerHTML={{ __html: land.back }} />
      {!dust && a.foe.map((b, i) => <g class="fg-body" key={`f${i}`} style={{ transform: `translate(${p.cx(i, true)}px, ${y(i, true)}px)` }} dangerouslySetInnerHTML={{ __html: bodyOf(p, look, b, i, true, { bands: sides[1].lanes[i] }) }} />)}
      {dust && <g dangerouslySetInnerHTML={{ __html: dustBank(p) }} />}
      {a.mine.map((b, i) => <g class="fg-body" key={`m${i}`} style={{ transform: `translate(${p.cx(i)}px, ${y(i, false)}px)` }} dangerouslySetInnerHTML={{ __html: bodyOf(p, look, b, i, false, { bands: sides[0].lanes[i] }) }} />)}
      <g dangerouslySetInnerHTML={{ __html: land.front }} />
    </svg>
  );
  const hold = hand !== undefined ? units[hand] : undefined, mh = helper(c, c.me, f.at, f.mine), fh = him && helper(c, he, f.at, him.id), trick = c.strat[c.me];
  const line1 = hold ? `${bandName(c, c.me, hold)}: ${kindSay(hold, kinOf(c, c.me, hold))}. Where to?` : `${foe.knows ? 'He has seen you stand like this before. ' : ''}${clueOf(c, f, foe)}${foe.or ? ` Or is it this: ${clueOf(c, f, foe.or).toLowerCase()}` : ''}`;
  const row = (i: number, foes: boolean) => (foes ? his : units).map((u, k) => ({ u, k })).filter(({ k }) => (foes ? foe.at : line.at)[k] === i);
  const rows = tall ? { mine: p.my + p.bh / 2 + 10, rear: p.ry + 34, his: p.fy + p.bh / 2 + 6 } : { mine: p.my + p.bh / 2 + 8, rear: p.ry + 12, his: p.fy + p.bh / 2 + 4 };
  const bands = (i: number) => row(i, false).map(({ u, k }) => <button class={`cq-tok ${hand === k ? 'on' : ''}`} key={k} data-band={k} aria-pressed={hand === k} aria-label={`${bandName(c, c.me, u)}, ${u.men} men in a hundred, ${LANES[i]}`} data-tip={hold ? undefined : `${bandName(c, c.me, u)}: ${kindSay(u, kinOf(c, c.me, u))}`} onClick={() => { setHand(hand === k ? undefined : k); play('click'); }}><Man c={c} side={c.me} u={u} /><i class="cq-men"><i style={{ width: `${u.men}%` }} /></i></button>);
  return (
    <div class="fg-play cq-line-up" ref={top}>
      <Board w={p.W} h={p.H} core={[p.core[0], tall ? 176 : 118, p.core[2], tall ? 740 : 632]} art={art} label="The field, before the battle">
        {[0, 1, 2, 3, 4].map((i) => <button class={`fg-at cq-spot ${hold ? 'can' : ''}`} key={`s${i}`} disabled={!hold} tabIndex={hold ? 0 : -1} style={{ ...place(p.cx(i), p.my, p.W, p.H), width: `${(p.bw * 1.16 / p.W) * 100}%`, height: `${((p.bh + 26) / p.H) * 100}%` }} aria-label={`To ${LANES[i]}`} onClick={() => lane(i)} />)}
        <button class={`fg-at cq-spot ${hold ? 'can' : ''}`} disabled={!hold} tabIndex={hold ? 0 : -1} style={{ ...place(p.W / 2, rows.rear + (tall ? 40 : 34), p.W, p.H), width: `${((tall ? 330 : 700) / p.W) * 100}%`, height: `${((tall ? 92 : 80) / p.H) * 100}%` }} aria-label="Behind the line" onClick={() => lane(REAR)} />
        {!dust && [0, 1, 2, 3, 4].map((i) => <span class="cq-toks his" key={`h${i}`} aria-hidden="true" style={{ ...place(p.cx(i, true), rows.his + (y(i, true) - p.fy), p.W, p.H), width: `${(p.cx(1) - p.cx(0)) / p.W * 100}%` }}>{row(i, true).map(({ u, k }) => <Man key={k} c={c} side={f.foe === undefined ? c.me : he} u={f.foe === undefined ? { k: 'foot' } : u} />)}</span>)}
        {[0, 1, 2, 3, 4].map((i) => <span class="cq-toks" key={`t${i}`} style={{ ...place(p.cx(i), rows.mine, p.W, p.H), width: `${(p.cx(1) - p.cx(0)) / p.W * 100}%` }}>{bands(i)}</span>)}
        <span class="cq-toks" style={{ ...place(p.W / 2, rows.rear, p.W, p.H), width: `${((tall ? 330 : 700) / p.W) * 100}%` }}>{bands(REAR)}{!row(REAR, false).length && <em class="cq-none">nobody is kept back</em>}</span>
        {prize && <span class="fg-tag fg-prize" data-tip={PRIZE[prize.k][1]} style={place(...prizeAt(p, prize), p.W, p.H)}><b>{PRIZE[prize.k][0]}</b></span>}
      </Board>
      <div class="fg-foot">
        <div class="cq-odds-foot" role="status"><p class="cq-odds"><b>{pct(f.p)}</b> <span>{dust ? 'your chance, half in the dark' : 'your chance'}</span></p><p class="fg-line">{line1}</p></div>
        <div class="cq-verbs">
          {SHAPES.map((s) => <Verb key={s} on={line.shape === s} name={SHAPE[s][0]} say={SHAPE[s][1]} onClick={() => { shapeLine(c, f, s); weigh(c, f); setHand(undefined); play('click'); commit(); }} />)}
          {canNight(c) && <Verb on={f.night} name="Go in by night" say="no arrows, no plan, nobody sees" onClick={() => { byNight(c); play('click'); commit(); }} />}
          {trick && usable(trick, 'field', f.attack) && <Verb on={f.used.length > 0} name={`Use ${TRICKS[trick][0].toLowerCase()}`} say={TRICKS[trick][1]} onClick={() => { playStrat(c); play('click'); commit(); }} />}
          {(mh || fh) && <p class="cq-hint">{[mh && `${mh.chief.name} comes to you on the fourth turn.`, fh && `${fh.chief.name} comes to him on the fourth turn.`].filter(Boolean).join(' ')}</p>}
        </div>
        <div class="fg-go"><button class="btn primary fg-trumpet" data-first onClick={fight}>Sound the advance</button><button class="linkish" onClick={settle}>Settle it, {pct(f.p)}</button><button class="linkish cq-back" onClick={back}>Back</button></div>
      </div>
    </div>
  );
}
