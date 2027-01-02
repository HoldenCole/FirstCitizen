// The people who bring him up, on his own page (R889; the rules are engine/alumnus.ts): each with a face, how near he is, and what he will do for
// him next; a day with one of them in one press, and what he may ask for in another. The day itself is played in a window of its own:
// three moments, and in each he says how he will be, while he finds out what the man likes.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { MANNER, MANNERS, TUTORS, type TutorKind } from '../data/alumnus';
import { among, askHim, asksOf, askShut, be, bondOf, canHire, closeDay, dayCost, dayOf, dayShut, doubted, goWith, hire, houseNear, howSays, learnt, leaveTutor, meetBoy, meetShut, momentOf, personIn, roomFor, seemOdds, stepSays, STEPS, sync, takeTutor, tasteOf, tasteSays, teachers, textOf, WAGE, whoIs, type Ask, type Slot } from '../engine/alumnus';
import { alOf, SLOTS, type Bond } from '../engine/alumnusState';
import * as fx from '../engine/effects';
import { MOST_PUSH, nPoints, PUSH } from '../engine/puncta';
import type { GameState } from '../engine/types';
import { Face, facesShown, Modal, oddsClass, pct, Portrait } from './common';
import { typing } from './keys';
import { got, stranger } from './noti';
import type { PlaceId } from './placeArt';
import { inPlace } from './places';
import { tallPlate } from './placeTall';
import { play } from './sound';
import { store } from './store';

const cap = (t: string): string => t.replace(/^./, (c) => c.toUpperCase());
const sitterOf = (s: GameState, b: Bond) => personIn(s, b) ?? stranger(s, `al:${b.k}:${b.n}`, b.n, b.k === 'veteran' || b.k === 'people' ? 50 : b.k === 'steward' ? 34 : 40);
function Likeness({ s, b, w }: { s: GameState; b: Bond; w: number }) {
  const p = personIn(s, b); if (!facesShown()) return p ? <Portrait p={p} s={s} tiny /> : null;
  return p ? <button class="vn-face" aria-label={b.n} onClick={() => store.showPerson(p.id)}><Face p={p} s={s} w={w} close /></button> : <span class="vn-face" aria-hidden="true"><Face p={sitterOf(s, b)} s={s} w={w} close /></span>;
}
/** How near he is: a line with its three marks. */
const Near = ({ b }: { b: Bond }) => <span class="al-near" role="img" aria-label={`${b.b} of 100`}><i style={{ width: `${b.b}%` }} />{STEPS.map((n) => <b key={n} class={b.b >= n ? 'on' : ''} style={{ left: `${n}%` }} />)}</span>;
const nearSays = (n: number): string => (n >= 90 ? 'he would do anything for you' : n >= 60 ? 'you are dear to him' : n >= 30 ? 'he likes you' : n >= 12 ? 'he is getting to know you' : 'he hardly knows you');

/** Is there something to ask of them that may be refused? */
export const mayAsk = (s: GameState): boolean => !!alOf(s) && among(s) && asksOf(s).some((x) => x.p !== undefined && !askShut(s, x));
/** `by` and `done`: how hard he tries, where the page says it once for everything on it (the street); alone, it is asked here. */
export function Folk({ s, by: theirs, done: tried }: { s: GameState; by?: number; done?: () => void }) {
  const a = alOf(s), [push, setMine] = useState(0), first = !a && among(s), setPush = (n: number) => { setMine(n); tried?.(); };
  useEffect(() => { if (first) { sync(s); store.commit(); } }, [first]);
  if (!a || !among(s)) return null;
  const most = Math.min(MOST_PUSH, Math.floor(s.player.actionsLeft - 0.5)), by = theirs ?? Math.max(0, Math.min(push, most)), asks = fx.withPush(by * PUSH, () => asksOf(s)), risky = most > 0 && asks.some((x) => x.p !== undefined && !askShut(s, x));
  const done = () => { play('choose'); store.commit(); }, hires = canHire(s), near = houseNear(s), room = roomFor(s), shut = meetShut(s), here = SLOTS.filter((k) => a.b[k]);
  const row = (k: Slot) => { const b = bondOf(s, k)!, why = dayShut(s, k), next = stepSays(s, k), taste = tasteSays(s, b); return (
    <article key={k} class="vn-one"><Likeness s={s} b={b} w={78} /><div class="vn-what">
      <h4>{cap(b.n)}<span>{whoIs(s, k)}</span></h4>
      <Near b={b} /><p>{cap(nearSays(b.b))}{taste.length ? <>. He {taste.join(', and ')}</> : ''}.{k === 'g' && doubted(s) ? ` He thinks that you took the cup. ${doubted(s)!.b >= STEPS[0] ? `${doubted(s)!.n} likes you, and will own up before long` : `Get ${doubted(s)!.n} to 30, and he will own up`}.` : ''}</p>
      {next && <p class="al-next">At {STEPS[b.step]} he {next}. Now {b.b}.</p>}
      {b.said && <p class="vn-came" role="status">{b.said}{b.f?.length ? <span class="vn-got">{b.f.map(got)}</span> : null}</p>}
      <div class="vn-ways"><button class="al-go" aria-disabled={!!why} data-tip={why ?? 'Three moments, and in each you choose how to be with him.'} onClick={() => { if (why) return; if (goWith(s, k)) done(); }}>{k === 't' ? 'Have a lesson' : `A day with ${b.n}`}<b>{nPoints(dayCost(s, k))}</b></button>
        {k === 'g' && asks.map((x: Ask) => { const no = askShut(s, x); return <button key={x.id} aria-disabled={!!no} data-tip={no ?? `${cap(x.gives)}.${x.id === 'leave' ? '' : ' 1 point.'}`} onClick={() => { if (no) return; askHim(s, x.id, x.p === undefined ? 0 : by); setPush(0); done(); }}>{x.say}{x.p !== undefined && <b class={oddsClass(x.p)}>{pct(x.p)}</b>}</button>; })}
        {k === 't' && <button onClick={() => { leaveTutor(s); done(); }} data-tip="Then you may have another.">Say goodbye to him</button>}</div>
    </div></article>); };
  const more = <div class="al-more">
      {a.pick && <div class="al-pick"><b>Whom will you have?</b><div class="vn-ways">{teachers().map((k: TutorKind) => <button key={k} onClick={() => { takeTutor(s, k); done(); }}>{TUTORS[k].say}<b>{cap(TUTORS[k].k)}</b></button>)}</div></div>}
      {room && <p><b>A boy of your own age.</b> <button class="linkish" aria-disabled={!!shut} data-tip={shut ?? 'Somebody from one of the houses. 1 point.'} onClick={() => { if (shut) return; if (!meetBoy(s)) store.toast('There is nobody of your age about just now.'); done(); }}>Go and find one</button></p>}
      {hires && <p><b>A teacher of your own.</b> {hires.work ? <button class="linkish" data-tip="It costs no money. Each lesson takes a point more." onClick={() => { hire(s, 'work'); done(); }}>Sweep for your lessons</button> : null}<button class="linkish" aria-disabled={!!hires.self} data-tip={hires.self ?? `${WAGE} denarii a month.`} onClick={() => { if (hires.self) return; hire(s, 'self'); done(); }}>Pay him yourself</button></p>}
      {!a.b.w && <p><b>A man to take you under his wing.</b> <span>{a.not ? 'Somebody will ask again.' : 'Somebody is watching you. He will say so.'}</span></p>}
      {near && <p><b>A great house may take you in.</b> <span>{cap(near.says)}.</span></p>}
    </div>;
  return <section class="vn al" aria-label="The people who bring you up">
    <h3>The people who bring you up</h3>
    {risky && theirs === undefined && <p class="act-push vn-push" role="group" aria-label="How hard you ask"><span>How hard you ask:</span>{Array.from({ length: most + 1 }, (_, i) => <button key={i} aria-pressed={by === i} class={by === i ? 'on' : ''} onClick={() => setPush(i)}>{i ? nPoints(i) : 'as you are'}</button>)}</p>}
    {here.length % 2 ? <div class="vn-row">{here.map(row)}{more}</div> : <>{here.length > 0 && <div class="vn-row">{here.map(row)}</div>}{more}</>}
  </section>;
}

// ——— the day ———
/** Where each of the days is spent. */
const AT: Record<string, PlaceId> = { g_forum: 'forum', g_books: 'desk', g_farm: 'farm', g_sick: 'sickroom', g_speak: 'dinner', g_late: 'doorstep', d_table: 'dinner', d_doors: 'atrium', d_son: 'garden', d_library: 'library', d_client: 'porch', d_ill: 'kitchen', p_river: 'river', p_fight: 'street', p_dinner: 'dinner', p_hunt: 'field', p_lessons: 'school', p_theatre: 'circus',
  t_greek1: 'garden', t_greek2: 'library', t_speak1: 'yard', t_speak2: 'study', t_vet1: 'yard', t_vet2: 'road', t_stew1: 'street', t_stew2: 'kitchen', a_camp: 'campus', a_horse: 'field', f_court: 'basilica', f_case: 'study', m_ship: 'harbour', m_deal: 'docks', o_temple: 'temple', o_signs: 'field', c_bread: 'doorstep', c_read: 'church', v_street: 'street', v_crowd: 'forum' };
export const onDay = (s: GameState): boolean => !!alOf(s)?.day && !s.pending.length;
export function DayWindow({ s }: { s: GameState }) {
  const a = alOf(s)!, p = a.day!, b = bondOf(s, p.slot)!, m = momentOf(p), d = dayOf(p), [push, setPush] = useState(0);
  const most = Math.min(MOST_PUSH, Math.floor(s.player.actionsLeft)), by = Math.min(push, most), did = learnt(s, b), t = tasteOf(s, b), phone = innerWidth < 721, art = useMemo(() => tallPlate(inPlace(s, AT[p.id] ?? 'street'), { empty: facesShown(), ...(phone ? { low: true } : {}) }), [p.id, phone]);
  const go = (i: number) => { be(s, i, by); setPush(0); play(p.over ? (p.score >= 3 ? 'victory' : 'choose') : 'choose'); store.commit(); }, home = () => { closeDay(s); store.commit(); };
  const keys = useRef<{ go: (i: number) => void; home: () => void; over: boolean }>(undefined); keys.current = { go, home, over: !!p.over };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || document.querySelectorAll('.modal').length > 1) return;
      const k = keys.current!; if (k.over) { if (e.key === 'Escape' || (e.key === 'Enter' && !(e.target as HTMLElement).closest('button'))) { e.preventDefault(); e.stopPropagation(); k.home(); } } else if (/^[1-3]$/.test(e.key)) { e.preventDefault(); k.go(Number(e.key) - 1); }
    };
    document.addEventListener('keydown', key, true); return () => document.removeEventListener('keydown', key, true);
  }, []);
  return <Modal size="stage"><div class="vg">
    <div class="vg-head"><h2>{textOf(s, p, d.title)}</h2><span class="vg-what">{cap(b.n)}, {whoIs(s, p.slot)}</span>{!p.over && <span class="vg-turn">{p.i + 1} of 3</span>}</div>
    <div class="al-scene"><div class="al-pic" aria-hidden="true"><div class="al-ground" dangerouslySetInnerHTML={{ __html: art }} />{facesShown() && <div class="al-bust"><Face p={sitterOf(s, b)} s={s} w={phone ? 130 : 300} bare /></div>}</div>
      <div class="al-told">
        {p.said && <p class="al-came" role="status"><b class={p.good ? 'won' : 'lost'}>{p.good ? 'It went well.' : 'It did not go well.'}</b> {p.said}</p>}
        {p.over ? <><p class="al-text">{cap(howSays(p.score))}.</p><p class="vn-got">{p.f?.map(got)}</p></> : <p class="al-text">{textOf(s, p, m.text)}</p>}
        <p class="al-know"><b>What you know of him</b>{MANNERS.map((x) => <span key={x} class={!did.includes(x) ? '' : t.likes.includes(x) ? 'yes' : t.not === x ? 'no' : 'so'}>{MANNER[x].name}: {!did.includes(x) ? 'not tried' : t.likes.includes(x) ? 'he likes it' : t.not === x ? 'he cannot bear it' : 'he does not mind it'}</span>)}</p>
      </div></div>
    {!p.over && most > 0 && <p class="act-push al-push" role="group" aria-label="How hard you try"><span>How hard you try:</span>{Array.from({ length: most + 1 }, (_, i) => <button key={i} aria-pressed={by === i} class={by === i ? 'on' : ''} onClick={() => setPush(i)}>{i ? nPoints(i) : 'as you are'}</button>)}</p>}
    {!p.over && <div class="vg-do">{m.ways.map((w, i) => { const o = fx.withPush(by * PUSH, () => seemOdds(s, b, w)); return <button key={w.say} class="vg-stroke" onClick={() => go(i)}><kbd class="key">{i + 1}</kbd><b>{textOf(s, p, w.say)}</b><span class={`vg-odds ${oddsClass(o.p)}`}>{o.sure ? '' : 'about '}{pct(o.p)}</span><span class="vg-note">{MANNER[w.m].name}{w.bold ? '. Harder, and worth two' : ''}{o.sure ? '' : '. You do not know yet how he takes it'}</span></button>; })}</div>}
    <div class="vg-foot">{p.over ? <button class="btn primary" data-first onClick={home}>Home again</button> : <span>Each of the three that goes well brings you nearer.</span>}</div>
  </div></Modal>;
}
