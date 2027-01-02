// The boy's own page (R886; the rules are engine/vicus.ts and engine/ludi.ts): his street in six pieces at the top of the Overview,
// each to be gone to; how he spends his days; and, over the whole window, the game itself.
import { BANK, MOST_PUSH, nPoints, points, wouldLose } from '../engine/puncta';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { CALLS, CALL_WORTH, GIFT_SAYS, HOW, HURDLES, KIND_SAYS, REGIONS, TO_DEN, type Prize } from '../data/vicus';
import { canLeave, closeGame, goOut, holds, kingOf, letThem, MOST_MATES, MOST_OUT, nextAt, openStreet, OUT, passMonth, region, settleGame, shutWhy, streetEnds, streetOpen, takeIn } from '../engine/vicus';
import { beats, BLOWS, breathOf, breathWord, callOn, callsOf, canCall, climbOdds, countOf, GOES, goDare, goFight, goRace, HABIT_SAYS, handOf, HOLDS, isVenus, keepBone, letStand, ROUNDS, shortOdds, SIGN_SAYS, signTruth, STRETCHES, throwAgain, type Pace } from '../engine/ludi';
import { dealDays } from '../engine/noti';
import { dealWorks } from '../engine/incepta';
import { monthsFor } from '../data/world';
import { griefNow, onStreet, type Blow, type Ludus, type Mate, type Vicus } from '../engine/vicusState';
import { FOCUS_BY_ID, fociOf, focusDesc } from '../engine/focus';
import type { GameState } from '../engine/types';
import { age, player, signed, STAT_NAMES } from '../engine/util';
import { COURSES } from '../data/schools';
import { feeOf } from '../engine/education';
import { coins } from './coins';
import { About, Known, risky, Trying } from './noti';
import { Works } from './incepta';
import { Folk, mayAsk } from './alumnus';
import { Bouts } from './palus';
import { Modal, oddsClass, pct } from './common';
import { Facts } from './factList';
import { readResult } from './facts';
import { typing } from './keys';
import { play } from './sound';
import { store } from './store';
import { boneArt, boy, cliff, gang, GW, HOLD, HURDLE_ART, placePlate, plate, THEIRS, TURF, wide, YOU, type Pose } from './vicusArt';

export const atStreet = (s: GameState): boolean => !!onStreet(s)?.game && !s.pending.length;
/** The button in the bar says which month comes next (R891). */
export const monthWord = (s: GameState): string | undefined => (onStreet(s) ? `On to ${monthsFor(s.year)[(s.month + 1) % 12]}` : undefined);
export function monthOn(s: GameState): void {
  store.toasts = []; store.monthGot = passMonth(s).got; store.tab = 'overview'; play(s.gameOver ? 'death' : 'turn'); store.commit();
}
/** Called with every draw of the page: the street is there when it can be, and is over when he is a man. */
export function useStreet(s: GameState, busy: boolean): void {
  useEffect(() => {
    if (busy || s.gameOver) return;
    if (s.vicus && !onStreet(s) && !streetOpen(s)) { const t = streetEnds(s); if (t) { store.report('The streets are behind you', t); store.commit(); } return; }
    if ((!s.vicus || s.vicus.off) && streetOpen(s) && openStreet(s)) { dealDays(s); dealWorks(s); store.commit(); return; }
    if (!s.pending.length) { const days = dealDays(s), works = dealWorks(s); if (days || works) store.commit(); }
  });
}
const prizeSays = (p: Prize): string => [p.up && `+1 ${STAT_NAMES[p.up]}`, p.money && `+${p.money} denarii`, p.health && `+${p.health} health`, p.popularity && `+${p.popularity} popularity`, p.dignitas && `+${p.dignitas} dignitas`].filter(Boolean).join(', ');
const Art = ({ html, cls }: { html: string; cls: string }) => <span class={cls} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
const TIMES = ['', 'once', 'twice', 'three times', 'four times'];
const mate = (m: Mate): string => `${m.n}, ${GIFT_SAYS[m.gift]}`;

/** The street, at the head of his page. */
export function Street({ s }: { s: GameState }) {
  const v = onStreet(s), [push, setPush] = useState(0); if (!v) return null;
  const most = Math.min(MOST_PUSH, Math.floor(s.player.actionsLeft)), by = Math.min(push, most), tried = () => setPush(0), left = MOST_OUT - (v.gone ?? 0), next = nextAt(v), lost = Math.round(points(wouldLose(s)));
  const r = region(v), have = holds(v), king = kingOf(v), raid = v.raid, cur = s.player.focus ?? '', got = Object.entries(store.monthGot).filter(([, d]) => d).map(([k, d]) => `${signed(d)} ${k}`), years = age(s, player(s));
  const at = s.player.schooling, c = at && COURSES[at.course], fee = c ? feeOf(s, c) : 0, lesson = at && c && `${c.name}: ${at.months} of ${c.months} months done${fee ? `, ${coins(fee)} a month` : ''}.`; // what the lessons cost, and how far he is
  const go = (at: number) => { if (goOut(s, at)) { play('choose'); store.commit(); } };
  return (
    <section class="vc" aria-label={r.name}>
      <div class="vc-top"><h2>{r.name}</h2><span class="vc-when">{monthsFor(s.year)[s.month]}. You are {years}</span>
        <p class="vc-goal">{king ? <>You are <b>{r.crown}</b>. {next === undefined ? 'Keep it.' : years >= next ? 'Next month there is a bigger one.' : `When you are ${next}, there is a bigger one.`}</> : have >= TO_DEN ? <>You hold {have} of 5. <b>Now go to where {v.foe.n} lives.</b></> : <>You hold <b>{have}</b> of 5. Hold {TO_DEN}, and you can take the last one from {v.foe.n}.</>}</p></div>
      <div class="vc-row">{r.places.map((p, i) => {
        const why = raid === i ? undefined : shutWhy(s, v, i), mine = v.own[i] === 1, had = v.had.includes(v.region * 10 + i), prize = prizeSays(p.prize);
        return (
          <button key={`${v.region}${i}`} class={`vc-place${mine ? ' mine' : v.own[i] < 0 ? ' his' : ''}${raid === i ? ' raid' : ''}`} aria-disabled={!!why} data-tip={why} onClick={() => { if (!why) go(i); }}>
            <Art cls="vc-pic" html={placePlate({ spot: p.id, own: v.own[i], raid: raid === i, me: i === v.own.indexOf(1), ours: v.band.filter((m) => !m.hurt).length + 1 })} />
            <b>{p.name}</b><span class="vc-own">{raid === i ? `${v.foe.n} is here` : mine ? 'Yours' : v.own[i] < 0 ? `${v.foe.n}'s` : 'Nobody\'s'}</span>
            {!mine || raid === i ? <span class="vc-kind">{raid === i ? `Defend it: ${KIND_SAYS[p.kind].toLowerCase()}` : i === 5 && have < TO_DEN ? `Needs ${TO_DEN} places` : KIND_SAYS[p.kind]}</span> : null}{!mine && !had && prize && <span class="vc-prize">{prize}</span>}
          </button>); })}</div>
      {v.said && <p class="vc-said" role="status">{readResult(v.said).prose} <Facts facts={readResult(v.said).facts} /></p>}
      {raid !== undefined && <div class="vc-ask"><button class="btn primary" onClick={() => go(raid)}>Go and stop them</button><button class="btn" onClick={() => { letThem(s); store.commit(); }}>Let them have it</button></div>}
      {raid === undefined && !king && <p class="vc-out">{griefNow(s) ? 'The city is in mourning. Nobody is out playing this month.' : v.more ? `You can go out ${TIMES[Math.min(4, v.more)]}, and it costs nothing.` : left > 0 ? `You can go out ${TIMES[left]}${left < MOST_OUT ? ' more' : ''} this month. It takes ${nPoints(OUT)} each time.` : 'You have been out enough for this month.'}</p>}
      {v.offer && <Offer s={s} v={v} />}
      {most > 0 && (risky(s) || mayAsk(s)) && <Trying by={by} most={most} set={setPush} />}
      <About s={s} by={by} done={tried} />
      <Works s={s} by={by} done={tried} />
      <Folk s={s} by={by} done={tried} />
      <Bouts s={s} brief />
      <Known s={s} />
      <div class="vc-low">
        <p class="vc-band"><b>Your band</b> {v.band.map((m, i) => <span key={m.n} class={m.hurt ? 'hurt' : ''} data-tip={`${m.n} can help once in a game. In a fight he ${CALLS.fight[m.gift]}; in a race he ${CALLS.race[m.gift]}.`}>{i ? '; ' : ''}{mate(m)}{m.hurt ? ' (hurt)' : ''}</span>)}. <em data-tip={HABIT_SAYS[v.foe.gift]}>{v.foe.n} leads the others.{s.stats.monthsPlayed < 3 ? ' You will meet some of these again when you are a man.' : ''}</em></p>
        <div class="vc-days" role="group" aria-label="How you spend your days"><b>Your days</b>{fociOf(s).map((f) => <button key={f.id} aria-pressed={cur === f.id} class={cur === f.id ? 'on' : ''} onClick={() => { s.player.focus = f.id; store.commit(); }}>{f.name}</button>)}<span>{cur === 'boy_school' && lesson ? lesson : FOCUS_BY_ID[cur] ? focusDesc(s, FOCUS_BY_ID[cur]) : 'Choose one.'}</span></div>
        {got.length > 0 && <p class="vc-got"><b>Last month</b> {got.join(', ')}</p>}
      </div>
      <div class="vc-foot"><span>{raid !== undefined ? 'They are at one of yours.' : lost > 0 ? `You can keep ${points(BANK)}: ${lost} will be lost.` : ''}</span>
        {s.player.actionsLeft >= 0.5 && <button class="linkish vc-spend" onClick={() => store.setTab('actions')}>More to do with your {nPoints(s.player.actionsLeft)}</button>}</div>
    </section>
  );
}
function Offer({ s, v }: { s: GameState; v: Vicus }) {
  const full = v.band.length >= MOST_MATES, at = store.newMate, set = (i?: number) => { store.newMate = i; store.commit(); }, take = (i?: number, out?: number) => { takeIn(s, i, out); store.newMate = undefined; play('choose'); store.commit(); };
  return <div class="vc-ask"><span>{at !== undefined && full ? `Who makes room for ${v.offer![at].n}?` : v.offer!.length > 1 ? 'Two boys saw it. One of them can run with you.' : 'Somebody new wants to run with you.'}</span>
    {at !== undefined && full ? <>{v.band.map((m, i) => <button key={m.n} class="btn" onClick={() => take(at, i)}>{mate(m)}</button>)}<button class="btn" onClick={() => set()}>Back</button></>
      : <>{v.offer!.map((m, i) => <button key={m.n} class="btn" data-tip={`In a fight he ${CALLS.fight[m.gift]}; in a race he ${CALLS.race[m.gift]}.`} onClick={() => (full ? set(i) : take(i))}>{mate(m)}</button>)}<button class="btn" onClick={() => take()}>{v.offer!.length > 1 ? 'Neither' : 'No'}</button></>}</div>;
}

// ————— the game —————
interface Stroke { id: string; name: string; /** what it does, or the chance of it */ note?: string; p?: number; off?: string; go: () => void }
const PACES: [Pace, string, string][] = [['easy', 'Go easy', 'You get your breath back'], ['run', 'Run', 'A good pace'], ['sprint', 'Flat out', 'The fastest you can go']];
const BLOW_SAYS: Record<Blow, [string, string]> = { rush: ['Rush them', 'Beats stones. Breaks on a line.'], throw: ['Throw stones', 'Beats a line. Too slow for a rush.'], stand: ['Stand together', 'Beats a rush. Stones hurt it.'] };
const THEY: Record<Blow, string> = { rush: 'rushed', throw: 'threw stones', stand: 'stood together' };
const roman = (n: number): string => ['', 'I', '', 'III', 'IIII', '', 'VI'][n];
const Mover = ({ x, y = TURF + 58, html }: { x: number; y?: number; html: string }) => <g class="vc-move" style={{ transform: `translate(${x}px, ${y}px)` }} dangerouslySetInnerHTML={{ __html: html }} />;

function Ground({ v, g }: { v: Vicus; g: Ludus }) {
  const narrow = innerWidth < 720, spot = region(v).places[g.at].id, mid = GW / 2, /* so much of the plate is to be seen in this window */ span = Math.min(GW, (440 * innerWidth) / (narrow ? 230 : Math.max(200, innerHeight - 235))) - (narrow ? 170 : 260), x0 = mid - span / 2;
  const back = useMemo(() => (g.kind === 'dare' ? cliff(spot) : wide(spot)), [spot, narrow, g.kind]);
  let men: ComponentChildren = null;
  if (g.kind === 'race') {
    const a = g.me!, b = g.him!, lead = Math.max(a.x, b.x, 0.1), at = (x: number) => x0 + (span * g.round) / STRETCHES - ((lead - x) * (narrow ? 70 : 92)), pose = (d: string | undefined): Pose => (!g.round ? 'lean' : g.over ? 'stoop' : d === 'easy' ? 'run2' : 'run'), goal = x0 + span + (narrow ? 30 : 46);
    men = <>{<g dangerouslySetInnerHTML={{ __html: `<path d="M ${goal} ${TURF + 90} V ${TURF - 60}" stroke="var(--ts-ink)" stroke-width="5"/><path d="M ${goal} ${TURF - 60} h 46 l -12 16 l 12 16 h -46 Z" fill="var(--ts-red)" stroke="var(--ts-ink)" stroke-width="2"/>` }} />}
      {!g.over && <Mover x={Math.min(goal - 70, Math.max(at(a.x), at(b.x)) + (narrow ? 96 : 130))} y={TURF + 66} html={`<g transform="scale(1.35)">${HURDLE_ART[g.way![g.round]]()}</g>`} />}
      <Mover x={at(b.x)} y={TURF + 34} html={boy(g.over === 'lost' ? 'cheer' : pose(b.did), THEIRS, 'edge', 1.55)} /><Mover x={at(a.x)} y={TURF + 88} html={boy(g.over === 'won' ? 'cheer' : pose(a.did), YOU, 'hair', 1.75)} /></>;
  } else if (g.kind === 'dare') {
    const put = (c: { h: number; out?: string }, x: number, cloth: string, k: number) => <Mover x={x} y={c.h >= HOLDS ? HOLD(HOLDS) + 16 : c.h ? HOLD(c.h) + 40 : TURF + 62} html={boy(c.out === 'fell' ? 'down' : c.h >= HOLDS ? 'cheer' : c.h ? 'climb' : 'stand', cloth, cloth === YOU ? 'hair' : 'edge', k)} />;
    men = <><g dangerouslySetInnerHTML={{ __html: gang(mid - 330, TURF + 84, 1.1, v.band.filter((m) => !m.hurt).length, 1, false, ['stand', 'cheer', 'stand']) + gang(mid + 330, TURF + 84, 1.1, 4, -1, false, ['stand', 'stand', 'cheer']) }} />{put(g.a!, mid - 190, YOU, 1.3)}{put(g.b!, mid + 190, THEIRS, 1.3)}</>;
  } else if (g.kind === 'fight') {
    const [a, b] = g.hp!, near = g.last ? 104 : 150, mine: Pose[] = g.over === 'lost' ? ['run'] : g.over ? ['cheer', 'cheer', 'stand'] : g.last ? { rush: ['run', 'lean', 'run2'] as Pose[], throw: ['throw', 'stand', 'throw'] as Pose[], stand: ['wall'] as Pose[] }[g.last[0]] : ['stand', 'wall', 'stand'];
    const his: Pose[] = g.over === 'won' ? ['run', 'run2'] : g.over ? ['cheer', 'stand'] : { rush: ['lean', 'lean', 'run2'] as Pose[], throw: ['stoop', 'stoop', 'throw'] as Pose[], stand: ['wall'] as Pose[] }[g.sign!], wideK = g.sign === 'stand' ? 21 : 30;
    men = <g dangerouslySetInnerHTML={{ __html: gang(mid - near, TURF + 84, 1.6, a, g.over === 'lost' ? -1 : 1, true, mine, narrow ? 20 : 30) + gang(mid + near, TURF + 84, 1.6, b, -1, false, his, narrow ? 20 : wideK) }} />;
  }
  const svg = plate('', narrow).match(/viewBox="([^"]+)"/)![1];
  return <div class="vc-ground" aria-hidden="true"><svg viewBox={svg} preserveAspectRatio="xMidYMax slice"><g dangerouslySetInnerHTML={{ __html: back }} />{men}</svg></div>;
}
const Bones = ({ b, keep, onKeep, lively }: { b: number[]; keep?: boolean[]; onKeep?: (i: number) => void; lively?: boolean }) => <span class="vc-bones">{b.map((x, i) => (
  onKeep ? <button key={i} class={`vc-bone${keep?.[i] ? ' kept' : ''}`} aria-pressed={!!keep?.[i]} disabled={!lively} onClick={() => onKeep(i)}><Art cls="vc-bart" html={boneArt(x)} /><b>{roman(x)}</b><span>{keep?.[i] ? 'Kept' : lively ? 'Keep' : ''}</span></button>
    : <span key={i} class="vc-bone"><Art cls="vc-bart" html={boneArt(x)} /><b>{roman(x)}</b></span>))}</span>;
const Dots = ({ n, of, his }: { n: number; of: number; his?: boolean }) => <span class={`vc-dots${his ? ' his' : ''}`} role="img" aria-label={`${n} of ${of}`}>{Array.from({ length: of }, (_, i) => <i key={i} class={i < n ? 'on' : ''} />)}</span>;

export function LudusWindow({ s }: { s: GameState }) {
  const v = s.vicus!, g = v.game!, h = handOf(s, v), r = region(v), place = r.places[g.at], foe = v.foe.n;
  const after = () => { const over = v.game?.over; if (over) { settleGame(s); play(over === 'won' ? 'victory' : 'bad'); } else play('choose'); store.commit(); };
  const home = () => { closeGame(s); store.commit(); };
  const strokes: Stroke[] = g.over ? [] : g.kind === 'race' ? [
    ...PACES.map(([id, name, note]): Stroke => { const b = breathOf(id), short = b < 0 && g.me!.wind < -b; return { id, name, note: short ? 'You have not the breath for it: a stitch' : `${note}. Breath ${b > 0 ? '+' : '−'}${Math.abs(b)}`, go: () => goRace(s, v, id) }; }),
    { id: 'short', name: HURDLES[g.way![g.round]][1], p: shortOdds(g, h), note: 'The quickest of all. Miss, and you lose two lengths.', go: () => goRace(s, v, 'short') }]
    : g.kind === 'dare' ? [{ id: 'care', name: 'One hold up', p: climbOdds(g, h, 'care'), go: () => goDare(s, v, 'care') }, { id: 'bold', name: 'Two at once', p: climbOdds(g, h, 'bold'), go: () => goDare(s, v, 'bold') }, { id: 'stay', name: 'Stay where you are', note: `${g.a!.h} of ${HOLDS}, and safe`, off: g.a!.h ? undefined : 'You are still on the ground.', go: () => goDare(s, v, 'stay') }]
    : g.kind === 'fight' ? BLOWS.map((b): Stroke => ({ id: b, name: BLOW_SAYS[b][0], note: BLOW_SAYS[b][1], go: () => goFight(s, v, b) }))
    : [{ id: 'again', name: `Throw ${g.keep!.filter((k) => !k).length === 4 ? 'all four' : 'the others'} again`, note: `${g.throws} throw${g.throws === 1 ? '' : 's'} left`, off: !g.throws ? 'No throws left.' : g.keep!.every(Boolean) ? 'You have kept all four.' : undefined, go: () => throwAgain(s, v) }, { id: 'stand', name: `Let it stand: ${isVenus(g.mine!) ? 'Venus' : countOf(g.mine!)}`, note: `${foe} has ${isVenus(g.his!) ? 'Venus' : countOf(g.his!)}`, go: () => letStand(s, v) }];
  const keys = useRef<{ strokes: Stroke[]; home: () => void; leave: boolean; over: boolean; after: () => void }>(undefined); keys.current = { strokes, home, leave: canLeave(g), over: !!g.over, after };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || document.querySelectorAll('.modal').length > 1) return;
      const k = keys.current!, t = k.strokes[Number(e.key) - 1];
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (k.leave) k.home(); } else if (e.key === 'Enter' && !(e.target as HTMLElement).closest('button')) { e.preventDefault(); if (k.over) k.home(); } else if (t && !t.off) { e.preventDefault(); t.go(); k.after(); }
    };
    document.addEventListener('keydown', key, true); return () => document.removeEventListener('keydown', key, true);
  }, []);
  const gap = g.me ? Math.max(1, Math.round(Math.abs(g.me.x - g.him!.x) * 2)) : 0, fit = v.band.filter((m) => !m.hurt), calls = g.over ? [] : fit;
  return <Modal size="stage"><div class={`vg vg-${g.kind}`}>
    <div class="vg-head"><h2>{place.name}</h2><span class="vg-what">{KIND_SAYS[g.kind]} against {foe}{g.raid ? ', who has come for it' : ''}</span>{!g.over && <span class="vg-turn">{g.kind === 'race' ? `Stretch ${g.round + 1} of ${STRETCHES}` : g.kind === 'dare' ? `Go ${g.round + 1} of ${GOES}` : g.kind === 'bones' ? `Round ${g.round}${g.round > ROUNDS ? '' : ` of ${ROUNDS}`}: you ${g.score![0]}, ${foe} ${g.score![1]}` : g.round ? `Round ${g.round + 1}` : ''}</span>}</div>
    {g.kind === 'bones' ? <div class="vg-table"><div><span class="vg-who">You: <b>{isVenus(g.mine!) ? 'Venus' : countOf(g.mine!)}</b></span><Bones b={g.mine!} keep={g.keep} lively={!g.over && !!g.throws} onKeep={(i) => { keepBone(g, i); store.commit(); }} /></div><div><span class="vg-who">{foe}: <b>{isVenus(g.his!) ? 'Venus' : countOf(g.his!)}</b></span><Bones b={g.his!} /></div></div> : <Ground v={v} g={g} />}
    <div class="vg-state">
      {g.kind === 'race' && <><p><b>Your breath</b> <Dots n={g.me!.wind} of={10} /></p><p><b>{foe}</b> {breathWord(g.him!.wind)} {g.round > 0 && !g.over && <>{Math.abs(g.me!.x - g.him!.x) < 0.25 ? 'You are level.' : `${g.me!.x > g.him!.x ? 'You lead' : 'He leads'} by ${gap === 1 ? 'a length' : `${gap} lengths`}.`}</>}</p></>}
      {g.kind === 'dare' && <><p><b>You</b> <Dots n={g.a!.h} of={HOLDS} /></p><p><b>{foe}</b> <Dots n={g.b!.h} of={HOLDS} his /> {g.b!.out === 'stays' ? 'stays there' : g.b!.out ? 'fell' : ''}</p></>}
      {g.kind === 'fight' && <><p><b>Your side</b> <Dots n={g.hp![0]} of={g.most![0]} /></p><p><b>{`${foe}'s`}</b> <Dots n={g.hp![1]} of={g.most![1]} his /></p></>}
      <p class="vg-how">{HOW[g.kind].replace('{foe}', foe)}</p>
    </div>
    <div class="vg-said" role="status">{g.over ? <><b class={g.over}>{g.over === 'won' ? 'You won.' : 'You lost.'}</b> {g.said} <span class="vg-came">{readResult(g.came ?? '').prose}</span> <Facts facts={readResult(g.came ?? '').facts} /></>
      : g.kind === 'fight' ? <>{g.last && <>You {THEY[g.last[0]]}, they {THEY[g.last[1]]}. {beats(g.last[0], g.last[1]) ? 'Yours. ' : beats(g.last[1], g.last[0]) ? 'Theirs. ' : 'Even. '}</>}<b>{SIGN_SAYS[g.sign!]}</b> <em>He means what he shows about {Math.round(signTruth(g, h) * 10)} times in 10. {HABIT_SAYS[v.foe.gift]}</em></>
      : g.kind === 'race' ? <>{g.said && `${g.said} `}<b>{HURDLES[g.way![g.round]][0]}.</b></> : g.said ?? (g.kind === 'bones' ? 'Keep the good ones, and throw the rest again. The sides count I, III, IIII and VI.' : 'You go first.')}</div>
    {!g.over && <div class="vg-do">{strokes.map((t, i) => <button key={t.id} class="vg-stroke" disabled={!!t.off} onClick={() => { t.go(); after(); }}><kbd class="key">{i + 1}</kbd><b>{t.name}</b>{t.p !== undefined && <span class={`vg-odds ${oddsClass(t.p)}`}>{pct(t.p)}</span>}<span class="vg-note">{t.off ?? t.note ?? ''}</span></button>)}</div>}
    {!g.over && <div class="vg-calls"><b>Call on</b>{calls.length ? calls.map((m) => { const used = g.used.includes(m.n); return <button key={m.n} disabled={!canCall(g, m.n) || (g.kind !== 'race' && !!g.now?.includes(m.gift))} class={used ? 'used' : ''} onClick={() => { callOn(s, v, g, m.n); play('choose'); store.commit(); }}>{m.n} {CALLS[g.kind][m.gift]}<span>{used ? 'done' : CALL_WORTH[g.kind][m.gift]}</span></button>; }) : <span>Nobody is fit.</span>}<em>{callsOf(g) - g.used.length > 0 ? `${callsOf(g) - g.used.length} more in this game` : 'No more in this game'}</em></div>}
    <div class="vg-foot">{g.over ? <button class="btn primary" data-first onClick={home}>Back to the street</button> : canLeave(g) ? <button class="btn" onClick={home}>Go home again</button> : <span>Nobody walks away in the middle.</span>}</div>
  </div></Modal>;
}
/** What he can become, for the page of goals. */
export const streetGoal = (s: GameState): string | undefined => { const v = onStreet(s); return v && !kingOf(v) ? `Be ${REGIONS[v.region].crown}: hold ${TO_DEN} places, then take the last from ${v.foe.n}.` : undefined; };
