// The morning of a battle in Conquest (R736): the field from a height, his men on it as he has drawn them up, and yours, band
// by band, where you put them. A band is taken up with a press and set down with another; six common ways of standing are
// buttons. What a line is good against stands on its button; what it is worth today nobody says before the first blow (R745), for
// whoever sees the odds follow every man he moves has only to look for the highest number. What stands here is what fights.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { setField } from '../engine/conquest/proelium';
import { byNight, canNight, evenly, lineWorth, playStrat, weigh } from '../engine/conquest/rules';
import { arrange, drawFor, helper, kinOf, menOf, moveBand, REAR, SHAPE, shapeLine, SHAPES, siteOf, type FoeLine, type Shape } from '../engine/conquest/line';
import { usable, garrisonMen } from '../engine/conquest/proelium';
import { other, type Conquest, type Fight, type Unit } from '../engine/conquest/state';
import type { Kin } from '../engine/consilia';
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
export const KIN: Record<Kin, string> = { steady: 'loses heart slowly', drill: 'gets its breath back quickly', wild: 'strong in the first rush', pike: 'strong on open ground, weak in the side', swift: 'slips away, and rides round', mailed: 'breaks a line on open ground, and tires' };
const kindSay = (u: Unit, kin?: Kin): string => (u.k === 'light' ? 'one volley, from where they stand' : u.k === 'beasts' ? 'one charge, and horses fear them' : kin ? KIN[kin] : u.k === 'horse' ? 'at home on the ends of the line' : 'holds where it stands');

/** What can be seen of his line from your side of the field (R743): how it stands, and never what it is for. Each of these ways of standing fits two or three things that he may mean to do. */
const CLUES: Record<Shape, ((at: string) => string)[]> = {
  even: [() => 'An even line from end to end, and men behind it.', () => 'No part of his line is deeper than the rest.', () => 'He stands as he always stands.'],
  left: [() => 'The most of his men face your left.', () => 'His left is thin. Your left has the crowd before it.', () => 'His weight is on the side that faces your left.'],
  right: [() => 'The most of his men face your right.', () => 'His right is thin. Your right has the crowd before it.', () => 'His weight is on the side that faces your right.'],
  wings: [() => 'Few men in his middle, many at both ends.', () => 'His horse stands thick at both ends.', () => 'His middle is thin. It may be all he has for it.'],
  deep: [(at) => `He stands deepest against ${at}.`, (at) => `Rank behind rank against ${at}.`, (at) => `More standards against ${at} than anywhere.`],
  back: [() => 'A thin line, and many men behind it.', () => 'Half of his army sits behind the other half.', () => 'He keeps more men back than he shows.'],
};
const EARTH = ['Fresh earth and stakes before his line, none at the ends.', 'He has dug a ditch before his line, but not at the ends.', 'A ditch in front of him, and open ground beside it.'], DUST = ['Dust over all his line. Nobody can count him.', 'Too much dust to see how he stands.', 'Too few riders of yours to look behind the dust.'];
export function clueOf(c: Conquest, f: Fight, h: FoeLine): string {
  const i = ((c.seed + c.turn * 5 + f.mine) >>> 0) % 3; if (h.dust || h.or) return DUST[c.two ? i % 2 : i]; if (h.d === 'ditch') return EARTH[i];
  const as = h.as ?? 'even', n = [0, 1, 2, 3, 4].map((x) => h.at.filter((y) => y === x).length), l = as === 'deep' ? [1, 2, 3].sort((x, y) => n[y] - n[x] || Math.abs(x - 2) - Math.abs(y - 2))[0] : 2; return CLUES[as][i](LANES[l]);
}

export function Lineup({ c, f, look, far, commit, fight, settle, back, say, open }: { /** what every line is worth is shown, as his next move is: the setting (R743) */ open?: boolean; /** two at one battle: what the button of settling says */ say?: string; c: Conquest; f: Fight; look: Pugna['look']; /** the town on the horizon, as it will stand there in the battle */ far?: Horizon; commit: () => void; fight: () => void; settle: () => void; back: () => void }) {
  const tall = useTall(), p = useMemo(() => planOf(5, tall), [tall]), [hand, setHand] = useState<number>(), top = useRef<HTMLDivElement>(null), he = other(c.me);
  const units = menOf(c, f), him = c.armies.find((a) => a.id === f.foe), his = him?.units ?? garrisonMen(f.garr ?? 1), line = f.line!, foe = f.his!, dust = !!(foe.dust || foe.or), key = line.at.join() + f.night;
  const a = useMemo(() => { const x = JSON.parse(JSON.stringify(c)) as Conquest, g = x.fight!; if (g.his?.or) g.his = drawFor(x, g, 'line'); return setField(x, g); }, [key]);
  const land = useMemo(() => { const l = fieldLand(p, a.land, sceneOf(look, far)); return { back: l.back + groundMore(p, a.land, siteOf(c, f.at, f.attack).prize), front: l.front }; }, [p, look, dust]), prize = a.prize;
  const said = open ? f.p : evenly(c, f).p, own = !open && line.shape !== 'even';
  // what each way of standing could cost and bring, by what is seen of him: the staff's number is for an even line, and does not move (R789b)
  const worth = useMemo(() => ({ of: Object.fromEntries(SHAPES.map((s) => [s, lineWorth(c, f, arrange(units, s))])) as Record<Shape, [number, number] | undefined>, own: lineWorth(c, f, line.at) }), [key, f.used.length]), signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0'), span = (w?: [number, number]) => (!w || (!w[0] && !w[1]) ? '' : w[0] === w[1] ? signed(w[0]) : `${signed(w[0])} to ${signed(w[1])}`);
  const y = (foes: boolean) => (foes ? p.fy : p.my);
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
  // a band is dragged to its place as well (R781): it goes along with the hand, and stands where it is let go
  const [over, setOver] = useState<number>(), sheet = useRef<{ p: typeof p; rear: number; set: typeof set; line: typeof line }>({ p, rear: 0, set, line }); sheet.current = { p, rear: (p.my + p.bh / 2 + (tall ? 740 : p.ry)) / 2, set, line };
  useEffect(() => {
    const el = top.current; if (!el) return; let off: (() => void) | undefined;
    const down = (e: PointerEvent) => {
      const b = (e.target as Element).closest<HTMLElement>('.cq-tok'), board = b?.closest<HTMLElement>('.fg-sheet'); if (!b || !board || off || e.button !== 0 || document.documentElement.hasAttribute('data-asking')) return;
      const k = Number(b.dataset.band), x0 = e.clientX, y0 = e.clientY; let on = false, to: number | undefined;
      const go = (m: PointerEvent) => {
        if (m.pointerId !== e.pointerId || (!on && Math.hypot(m.clientX - x0, m.clientY - y0) < 10)) return;
        if (!on) { on = true; setHand(k); b.dataset.held = '1' /* no class: the page writes those anew */; }
        b.style.transform = `translate(${m.clientX - x0}px, ${m.clientY - y0}px)`;
        const { p: q, rear } = sheet.current, box = board.getBoundingClientRect(), x = ((m.clientX - box.left) / box.width) * q.W, y = ((m.clientY - box.top) / box.height) * q.H;
        let l = 0; for (let i = 1; i < 5; i++) if (Math.abs(q.cx(i) - x) < Math.abs(q.cx(l) - x)) l = i;
        to = y > rear ? REAR : l; setOver(to);
      };
      const stop = (done: boolean) => { off?.(); off = undefined; if (!on) return; b.style.transform = ''; delete b.dataset.held; setOver(undefined); setHand(undefined); const eat = (c: Event) => { c.stopPropagation(); c.preventDefault(); }; window.addEventListener('click', eat, true); setTimeout(() => window.removeEventListener('click', eat, true)); if (done && to !== undefined && to !== sheet.current.line.at[k]) sheet.current.set(k, to); };
      const up = (m: PointerEvent) => { if (m.pointerId === e.pointerId) stop(true); }, no = (m: PointerEvent) => { if (m.pointerId === e.pointerId) stop(false); }, key = (q: KeyboardEvent) => { if (q.key === 'Escape' && on) { q.preventDefault(); q.stopPropagation(); stop(false); } }, left = () => stop(false);
      window.addEventListener('pointermove', go); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', no); window.addEventListener('keydown', key, true); window.addEventListener('blur', left);
      off = () => { window.removeEventListener('pointermove', go); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', no); window.removeEventListener('keydown', key, true); window.removeEventListener('blur', left); };
    };
    const still = (e: Event) => { if (off) e.preventDefault(); };
    el.addEventListener('pointerdown', down); for (const k of ['dragstart', 'selectstart', 'contextmenu']) document.addEventListener(k, still);
    return () => { off?.(); el.removeEventListener('pointerdown', down); for (const k of ['dragstart', 'selectstart', 'contextmenu']) document.removeEventListener(k, still); };
  }, []);
  const sides = [stood(units.map((u) => ({ ...u, name: '' })), line.at), stood(his.map((u) => ({ ...u, name: '' })), foe.at)];
  const art = (
    <svg class="fg-svg" viewBox={`0 0 ${p.W} ${p.H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <g dangerouslySetInnerHTML={{ __html: land.back }} />
      {!dust && a.foe.map((b, i) => <g class="fg-body" key={`f${i}`} style={{ transform: `translate(${p.cx(i, true)}px, ${y(true)}px)` }} dangerouslySetInnerHTML={{ __html: bodyOf(p, look, b, i, true, { bands: sides[1].lanes[i] }) }} />)}
      {dust && <g dangerouslySetInnerHTML={{ __html: dustBank(p) }} />}
      {a.mine.map((b, i) => <g class="fg-body" key={`m${i}`} style={{ transform: `translate(${p.cx(i)}px, ${y(false)}px)` }} dangerouslySetInnerHTML={{ __html: bodyOf(p, look, b, i, false, { bands: sides[0].lanes[i] }) }} />)}
      <g dangerouslySetInnerHTML={{ __html: land.front }} />
    </svg>
  );
  const hold = hand !== undefined ? units[hand] : undefined, mh = helper(c, c.me, f.at, f.mine), fh = him && helper(c, he, f.at, him.id), trick = c.strat[c.me];
  const line1 = hold ? `${bandName(c, c.me, hold)}: ${kindSay(hold, kinOf(c, c.me, hold))}. Where to?` : clueOf(c, f, foe);
  const row = (i: number, foes: boolean) => (foes ? his : units).map((u, k) => ({ u, k })).filter(({ k }) => (foes ? foe.at : line.at)[k] === i);
  const rows = tall ? { mine: p.my + p.bh / 2 + 10, rear: p.ry + 34, his: p.fy + p.bh / 2 + 6 } : { mine: p.my + p.bh / 2 + 8, rear: p.ry + 12, his: p.fy + p.bh / 2 + 4 };
  const bands = (i: number) => row(i, false).map(({ u, k }) => <button class={`cq-tok ${hand === k ? 'on' : ''}`} key={k} data-band={k} aria-pressed={hand === k} aria-label={`${bandName(c, c.me, u)}, ${u.men} men in a hundred, ${LANES[i]}`} data-tip={hold ? undefined : `${bandName(c, c.me, u)}: ${kindSay(u, kinOf(c, c.me, u))}`} onClick={() => { setHand(hand === k ? undefined : k); play('click'); }}><Man c={c} side={c.me} u={u} /><i class="cq-men"><i style={{ width: `${u.men}%` }} /></i></button>);
  return (
    <div class="fg-play cq-line-up" ref={top}>
      <Board w={p.W} h={p.H} core={[p.core[0], tall ? 176 : 118, p.core[2], tall ? 740 : 632]} art={art} label="The field, before the battle">
        {[0, 1, 2, 3, 4].map((i) => <button class={`fg-at cq-spot ${hold ? 'can' : ''} ${over === i ? 'over' : ''}`} key={`s${i}`} disabled={!hold} tabIndex={hold ? 0 : -1} style={{ ...place(p.cx(i), p.my, p.W, p.H), width: `${(p.bw * 1.16 / p.W) * 100}%`, height: `${((p.bh + 26) / p.H) * 100}%` }} aria-label={`To ${LANES[i]}`} onClick={() => lane(i)} />)}
        <button class={`fg-at cq-spot ${hold ? 'can' : ''} ${over === REAR ? 'over' : ''}`} disabled={!hold} tabIndex={hold ? 0 : -1} style={{ ...place(p.W / 2, rows.rear + (tall ? 40 : 34), p.W, p.H), width: `${((tall ? 330 : 700) / p.W) * 100}%`, height: `${((tall ? 92 : 80) / p.H) * 100}%` }} aria-label="Behind the line" onClick={() => lane(REAR)} />
        {!dust && [0, 1, 2, 3, 4].map((i) => <span class="cq-toks his" key={`h${i}`} aria-hidden="true" style={{ ...place(p.cx(i, true), rows.his, p.W, p.H), width: `${(p.cx(1) - p.cx(0)) / p.W * 100}%` }}>{row(i, true).map(({ u, k }) => <Man key={k} c={c} side={f.foe === undefined ? c.me : he} u={f.foe === undefined ? { k: 'foot' } : u} />)}</span>)}
        {[0, 1, 2, 3, 4].map((i) => <span class="cq-toks" key={`t${i}`} style={{ ...place(p.cx(i), rows.mine, p.W, p.H), width: `${(p.cx(1) - p.cx(0)) / p.W * 100}%` }}>{bands(i)}</span>)}
        <span class="cq-toks" style={{ ...place(p.W / 2, rows.rear, p.W, p.H), width: `${((tall ? 330 : 700) / p.W) * 100}%` }}>{bands(REAR)}{!row(REAR, false).length && <em class="cq-none">nobody is kept back</em>}</span>
        {prize && <span class="fg-tag fg-prize" onClick={() => lane(prize.lane)} data-tip={PRIZE[prize.k][1]} style={place(...prizeAt(p, prize), p.W, p.H)}><b>{PRIZE[prize.k][0]}</b></span>}
      </Board>
      <div class="fg-foot">
        <div class="cq-odds-foot" role="status"><p class="cq-odds"><b>{pct(said)}</b> <span>{open ? 'your chance' : 'in an even line'}{own && span(worth.own) && <>; as you stand <b class="cq-worth">{span(worth.own)}</b></>}</span></p><p class="fg-line">{line1}</p>{/* a phone has no room for it on six buttons: it stands here for the one that is chosen */ tall && <p class="cq-good">{line.shape === 'own' ? 'A line of your own.' : `${SHAPE[line.shape][0]}: ${SHAPE[line.shape][1]}.`}</p>}</div>
        <div class="cq-verbs">
          {SHAPES.map((s) => <Verb key={s} on={line.shape === s} name={<>{SHAPE[s][0]}{span(worth.of[s]) && <i class="cq-worth"> {span(worth.of[s])}</i>}</>} say={SHAPE[s][1]} onClick={() => { shapeLine(c, f, s); weigh(c, f); setHand(undefined); play('click'); commit(); }} />)}
          {canNight(c) && <Verb on={f.night} name="Go in by night" say="no arrows, no plan, nobody sees" onClick={() => { byNight(c); play('click'); commit(); }} />}
          {trick && usable(trick, 'field', f.attack) && <Verb on={f.used.length > 0} name={`Use ${TRICKS[trick][0].toLowerCase()}`} say={TRICKS[trick][1]} onClick={() => { playStrat(c); play('click'); commit(); }} />}
          {(mh || fh) && <p class="cq-hint">{[mh && `${mh.chief.name} comes to you on the fourth turn.`, fh && `${fh.chief.name} comes to him on the fourth turn.`].filter(Boolean).join(' ')}</p>}
        </div>
        <div class="fg-go"><button class="btn primary fg-trumpet" data-first onClick={fight}>Sound the advance</button><button class="linkish" onClick={settle}>{say ?? <>Settle it{own ? ' as they stand' : `, ${pct(f.p)}`}</>}</button><button class="linkish cq-back" onClick={back}>Back</button></div>
      </div>
    </div>
  );
}
