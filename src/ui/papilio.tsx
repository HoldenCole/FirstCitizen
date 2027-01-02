// The season of a man in the ranks (R725), on his own page: the road to the standard with the two of them on it, the seven of
// the tent beside one or the other, and what can be done with three free days of the month. All the rules are engine/papilio.ts.
import { nPoints } from '../engine/puncta';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameState, Person } from '../engine/types';
import { giftOf, tentOf, type Tent } from '../engine/papilioState';
import { choosePrize, doAbove, doAgainst, doDuty, dutiesNow, dutyName, endQuiet, gainsText, heOf, judgeWord, monthEndChance, NEED, prizeName, quietNow, seasonWord, setCare, standBeside, waysAbove, waysAgainst, waysWith, withMan, type Way } from '../engine/papilio';
import { marchOn } from '../engine/agmen';
import { nickOf } from '../engine/soldierState';
import { GIFT } from '../data/papilio';
import { passBlocked } from '../engine/passtime';
import { player, STAT_NAMES, STAT_KEYS, stat } from '../engine/util';
import { steady } from '../engine/intima';
import { Face, facesShown } from './common';
import { play } from './sound';
import { Always } from './mos';
import { store } from './store';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const times = (n: number) => (n === 0 ? 'never' : n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
const count = (n: number, one: string, many = `${one}s`) => `${['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'][n] ?? n} ${n === 1 ? one : many}`;
/** A man who is only a name in the roll has a face all the same: always the one that goes with the name. */
export function faceOf(s: GameState, name: string, k = 50): Person {
  const [praenomen, nomen = ''] = name.split(',')[0].split(' '), h = steady(s.seed, name, 'face');
  return { id: `tent:${name}`, praenomen, nomen, gender: 'm', birthYear: s.year - 19 - Math.floor(h * 15), birthMonth: 0, familyId: '', alive: true, stats: { oratory: 5, martial: 8, intrigue: 5, stewardship: 5, learning: 4 }, traits: [], faction: 'none', dignitas: 0, health: 80, childrenIds: [], opinion: k > 55 ? 40 : k < 25 ? -20 : 0, offices: [], senator: false, ambition: 0 } as unknown as Person;
}

/** The standard over the end of the road, and the ground it stands on. */
const EAGLE = 'M20 60V21M13 21h14M12 26h16l-2 8H14zM20 8c-2-4-8-5-13-3 2 5 7 8 11 8l-3 6h10l-3-6c4 0 9-3 11-8-5-2-11-1-13 3z';
const PRINT = 'M3 1c2 0 3 3 3 6S5 12 3.5 12 1 10 1 7s0-6 2-6zM2 14h3v2.5a1.5 1.5 0 0 1-3 0z';
function Steps({ n }: { n: number }) { return <svg class="pp-steps" viewBox={`0 0 ${n * 9} 19`} style={{ width: `${n * 9}px` }} aria-hidden="true">{Array.from({ length: n }, (_x, i) => <path key={i} d={PRINT} transform={`translate(${i * 9} ${i % 2 ? 0 : 1.5})`} />)}</svg>; }

/** `of`: the action that these are the choices of, where a man may always do one of them (ui/mos.tsx, R895) */
export function Ways({ list, run, of }: { list: Way[]; run: (w: Way) => void; of?: string }) {
  return <div class="pp-ways">{list.map((w) => { const b = <button key={w.id} class="pp-way" disabled={!!w.why} onClick={() => run(w)}>
    <b>{w.name}{w.n ? <Steps n={w.n} /> : null}</b><span class="pp-p">{w.why ? '' : w.p >= 1 ? 'certain' : pct(w.p)}</span>
    <span class="pp-cost">{w.why ? <i>{w.why}</i> : <>{cap([w.stat && STAT_NAMES[w.stat], w.gives].filter(Boolean).join('; '))}{(w.stat || w.gives) && w.cost ? '. ' : ''}{w.cost && <em>{cap(w.cost)}</em>}</>}</span></button>; return of ? <div class="pp-line" key={w.id}>{b}<Always s={store.game!} id={of} arg={w.id} plain /></div> : b; })}</div>;
}
/** The parts of the next point, for the skills he is at work on. */
function Skills({ s, t }: { s: GameState; t: Tent }) {
  const pc = player(s);
  return <div class="pp-skills">{STAT_KEYS.map((k) => <span key={k} data-tip={`${STAT_NAMES[k]} ${stat(pc, k)}. The bar is the way to ${stat(pc, k) + 1}: it fills each time you use it.`}><small>{STAT_NAMES[k]} {stat(pc, k)}</small><i><u style={{ width: `${Math.round((t.learn[k] ?? 0) * 100)}%` }} /></i></span>)}
    <span data-tip={`What ${judgeWord(s)} thinks of you.`}><small>Regard {Math.round(s.player.soldier!.regard)}</small><i><u class="r" style={{ width: `${s.player.soldier!.regard}%` }} /></i></span></div>;
}
function March({ s, t }: { s: GameState; t: Tent }) {
  const why = passBlocked(s);
  const go = () => { const m = marchOn(s); play(s.gameOver ? 'death' : m.months ? 'turn' : 'click'); store.commit(); };
  return <div class="pp-march"><button class="btn primary" disabled={!!why || !t.c} data-tip={why ?? 'Months go by, and you do each month what you have set here. It stops at a fight, a choice, a wound, or the day.'} onClick={go}>March on until something happens</button>
    <span class="pp-care" role="group" aria-label="What you do meanwhile">{([['work', 'work hard'], ['men', 'keep the men'], ['self', 'spare yourself']] as const).map(([id, name]) => <button key={id} aria-pressed={t.care === id} class={t.care === id ? 'on' : ''} onClick={() => { setCare(s, id); store.commit(); }}>{name}</button>)}</span></div>;
}

export function TentBoard({ s }: { s: GameState }) {
  const t = tentOf(s), sol = s.player.soldier, [at, setAt] = useState<number | 'up' | 'foe' | undefined>(undefined), ways = useRef<HTMLDivElement>(null);
  useEffect(() => { if (at !== undefined) ways.current?.scrollIntoView({ block: 'nearest', behavior: document.documentElement.dataset.still !== undefined ? 'auto' : 'smooth' }); }, [at]);
  if (!t || !sol) return null;
  const c = t.c, faces = facesShown(), me = player(s), he = heOf(t), judge = judgeWord(s), done = (go: () => void, close = false) => { go(); const e = tentOf(s); play(e?.end ? (e.end.won ? 'victory' : 'bad') : e?.ok === 0 ? 'bad' : 'click'); if (close) setAt(undefined); store.commit(); };
  const foe = faceOf(s, t.rival.n, 20), quiet = quietNow(t);
  const score = t.rival.won + t.rival.lost > 0 ? `You have beaten him ${times(t.rival.lost)}, he you ${times(t.rival.won)}.` : 'He is from the next tent.';
  const news = t.news.length ? <ul class="pp-news">{t.news.slice(-6).map((x, i) => <li key={i}>{x}.</li>)}</ul> : null;
  if (!c) return (
    <section class="pp" aria-label="Your tent">
      {t.end ? <div class="pp-end" data-won={t.end.won ? '' : undefined}>{faces && (t.end.won ? <Face p={me} s={s} w={72} close /> : <Face p={foe} s={s} w={72} close />)}
        <div><h3>{t.end.prize}: {t.end.won ? 'yours' : `it goes to ${he.replace(/^The /, 'the ')}`}</h3><p>{t.end.by === 'steps' ? (t.end.won ? 'You were first to the standard' : 'He was first to the standard') : `${cap(judge)} decided; you had ${pct(t.end.p ?? 0)}`}. {cap(t.end.gave)}.</p></div></div>
        : <h3>{seasonWord(s)}</h3>}
      {news}
      {t.offer.length > 0 && <><p class="pp-ask">What do you go after now? {he} wants it too. {score}</p>
        <div class="pp-prizes">{t.offer.map((id, i) => <button key={id} class={`pp-prize${id === 'quiet' ? ' q' : ''}`} data-first={i === 0 ? true : undefined} onClick={() => done(() => choosePrize(s, id))}><b>{prizeName(s, id)}</b><span>{cap(gainsText(s, id))}</span></button>)}</div></>}
      <Skills s={s} t={t} />
    </section>
  );
  const mine = t.men.map((m, i) => ({ m, i })).filter((x) => x.m.side === 1), his = t.men.map((m, i) => ({ m, i })).filter((x) => x.m.side === -1), open = t.men.map((m, i) => ({ m, i })).filter((x) => x.m.side === 0);
  // the seven in one line: yours at your end, his at his, the rest by the fire between them
  const slot = new Map<number, number>(); mine.forEach((x, k) => slot.set(x.i, k)); his.forEach((x, k) => slot.set(x.i, 6 - k)); open.forEach((x, k) => slot.set(x.i, mine.length + k));
  const goes = (n: string) => c.plans.some((p) => p.what === 'man' && p.at === n && !p.off), sel = typeof at === 'number' ? t.men[at] : undefined, months = c.day;
  const plans = c.plans.map((p) => ({ off: p.off, t: p.what === 'duty' ? dutyName(p.at).toLowerCase() : p.what === 'man' ? `win ${nickOf(p.at)} over` : 'tell tales of you' }));
  return (
    <section class={`pp${quiet ? ' pp-q' : ''}`} aria-label="Your season in the ranks">
      <div class="pp-head"><h3>{quiet ? 'A quiet half year' : prizeName(s, c.prize)}</h3><p>{seasonWord(s)}. {cap(count(months, 'month'))} left{quiet ? '.' : <>. {months > 1 ? 'As it goes now' : 'It is decided when the month ends'}: <b>{pct(monthEndChance(s))}</b> for you. {NEED} steps take it at once.</>}</p></div>
      {!quiet && <div class="pp-road" role="img" aria-label={`You have ${c.me} steps of ${NEED}, ${he} ${c.him}`}>
        <svg class="pp-ground" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 22Q250 10 500 14T1000 22" /></svg>
        <div class="pp-marks" aria-hidden="true">{Array.from({ length: NEED }, (_x, i) => <i key={`a${i}`} class={i < c.me ? 'a' : ''} style={{ left: `${2 + (i + 1) * 4.05}%` }} />)}{Array.from({ length: NEED }, (_x, i) => <i key={`b${i}`} class={i < c.him ? 'z' : ''} style={{ left: `${98 - (i + 1) * 4.05}%` }} />)}</div>
        <svg class="pp-eagle" viewBox="0 0 40 62" aria-hidden="true"><path d={EAGLE} /></svg>
        <div class="pp-me" style={{ left: `${2 + Math.min(NEED, c.me) * 4.05}%` }}>{faces && <Face p={me} s={s} w={54} close />}<b>{c.me}</b></div>
        <button class="pp-him" style={{ left: `${98 - Math.min(NEED, c.him) * 4.05}%` }} aria-pressed={at === 'foe'} aria-label={`${t.rival.n}: ${c.him} steps`} data-tip={`${t.rival.n}. ${score}`} onClick={() => setAt(at === 'foe' ? undefined : 'foe')}>{faces && <Face p={foe} s={s} w={54} close />}<b>{c.him}</b></button>
      </div>}
      {!quiet && <p class="pp-plan"><b>{he}</b> means to {plans.map((p, i) => <span key={i}>{i ? ', and to ' : ''}<span class={p.off ? 'off' : 'on'}>{p.t}</span></span>)}.</p>}
      <div class="pp-men">{t.men.map((m, i) => { const nick = nickOf(m.n), side = m.side === 1 ? 'with you' : m.side === -1 ? `with ${he}` : 'undecided', hurt = m.hurt !== undefined, by = t.beside[0] === m.n ? 'on your left' : t.beside[1] === m.n ? 'on your right' : '';
        return <button key={m.n} class={`pp-man s${m.side + 1}${at === i ? ' on' : ''}${hurt ? ' hurt' : ''}`} style={{ left: `${(slot.get(i) ?? i) * (100 / 7)}%` }} aria-pressed={at === i} onClick={() => setAt(at === i ? undefined : i)} aria-label={`${m.n}: ${quiet ? '' : `${side}, `}trust ${Math.round(m.k)}${hurt ? ', with the surgeon' : ''}${goes(m.n) ? `, ${he} means to win him` : ''}`}>
          {faces && <Face p={faceOf(s, m.n, m.k)} s={s} w={46} close />}<span>{cap(nick)}</span><i class="pp-trust"><u style={{ width: `${m.k}%` }} /></i>
          <small class={goes(m.n) ? 'pp-goes' : ''}>{hurt ? 'wounded' : goes(m.n) ? 'he goes to him' : m.want ? 'wants something' : by}</small></button>; })}</div>
      {!quiet && <div class="pp-sides" aria-hidden="true"><span>with you: {mine.length}</span><span>by the fire: {open.length}</span><span>with him: {his.length}</span></div>}
      <p class="pp-left" aria-live="polite"><b>You have {nPoints(s.player.actionsLeft)}; each thing takes 2.</b> {t.last && <span class={t.ok === 0 ? 'bad' : ''}>{t.last}.</span>}</p>
      {news}
      {sel && typeof at === 'number' && <div class="pp-sel" ref={ways}><h4>{sel.n}, {GIFT[giftOf(sel.n)].is}. In the rank he {GIFT[giftOf(sel.n)].line}.</h4>
        <Ways list={waysWith(s, at)} run={(w) => done(() => withMan(s, at, w.id))} />
        <p class="pp-beside">Beside you in a fight: {([0, 1] as const).map((k) => <button key={k} class={`linkish${t.beside[k] === sel.n ? ' on' : ''}`} aria-pressed={t.beside[k] === sel.n} disabled={sel.hurt !== undefined} onClick={() => done(() => standBeside(s, at, k))}>{k ? 'on the right' : 'on the left'}</button>)}</p></div>}
      <div class="pp-cols"><div><h4>Work</h4><Ways list={dutiesNow(s)} run={(w) => done(() => doDuty(s, w.id))} /></div>
        <div ref={at === 'foe' ? ways : undefined}><h4>{cap(judge)}</h4><Ways list={waysAbove(s)} run={(w) => done(() => doAbove(s, w.id))} />
          {!quiet && <><h4>{he}</h4><Ways list={waysAgainst(s)} run={(w) => done(() => doAgainst(s, w.id))} /></>}</div></div>
      <Skills s={s} t={t} />
      <March s={s} t={t} />
      {quiet && <button class="linkish" onClick={() => done(() => endQuiet(s))}>Go after something again</button>}
    </section>
  );
}
