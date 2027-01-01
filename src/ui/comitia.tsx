// The election that is played (engine/comitia.ts, R722). For the months before it, a board on your page: the men round the last
// place, and the twelve parts of the voters, where you go round and see where they are going. On the day, the vote itself: the
// parts are called one after another, go up over the bridges, and the points rise on the tablets.
import { nPoints } from '../engine/puncta';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { GameState } from '../engine/types';
import { dirtW, holdName } from '../engine/indicia';
import { DAY, HIS, LIKES, PLACE, SAID, UNIT, WAYS, type DayKind } from '../data/comitia';
import { petitio, ROUND, type Petitio, type Way } from '../engine/comitiaState';
import { heldIn, askPact, blacken, blackenBar, blackenChance, callNext, canvassChance, closeDay, dayChance, dayDue, dayOf, dayStands, errand, field, foremost, goRound, halfOf, leavePetitio, openDay, openPetitio, pactBar, pactChance, partsOf, pursesRisk, rivalsNear, roomOf, runOut, seatsOn, settleDay, stands, strike, stroke, strokes, SURE, turned, unitsOf } from '../engine/comitia';
import { OFFICES } from '../data/offices';
import { cleanPending, resolveEvent } from '../engine/events';
import { toPolls } from '../engine/romanYear';
import { player, shortName } from '../engine/util';
import { fieldOf, placeOf, tabletOf } from './comitiaArt';
import { PEOPLE } from './oratioArt';
import { Someone, still, Strokes, usePhone } from './oratio';
import { Face, facesShown, Modal, Portrait } from './common';
import { Facts } from './factList';
import { readResult } from './facts';
import { lastBy, moveFocus, setBy, typing } from './keys';
import { trySample } from './sample';
import { play } from './sound';
import { store } from './store';
import { plays } from './playing';

const pct = (x: number) => `${Math.round(x * 100)}%`;
const SMALL = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const num = (n: number): string => SMALL[n] ?? String(n);
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const nth = (n: number) => ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'][n] ?? `number ${n}`;
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const low = (t: string) => t.replace(/^The /, 'the ');

/** The canvass is on the board while elections are played; whoever has them settled has the old windows. */
export function usePetitio(s: GameState): void {
  useEffect(() => {
    const c = s.player.candidacy;
    if (!c || s.gameOver) return;
    if (!plays('election')) { if (c.play && !c.play.day) { leavePetitio(s); store.commit(); } }
    else if (!c.play && openPetitio(s)) store.commit();
  });
}

// ————— the months before —————
const MAN = 'M6 1.2a2.3 2.3 0 1 1 0 4.6a2.3 2.3 0 0 1 0-4.6M2.4 8.4q3.6-3 7.2 0l1.1 11.4H1.3z', UP = 'M8.6 8.6L11.4 2.2l-1.6-.6L7 7z';
/** ten men or fewer for a part, so many of them with a hand up for you */
function Men({ n, yes }: { n: number; yes: number }) {
  const k = Math.min(n, 6), up = Math.round((yes / n) * k);
  return <svg class="hc-men" viewBox={`0 0 ${k * 13} 21`} aria-hidden="true">{Array.from({ length: k }, (_x, i) => <path key={i} class={i < up ? 'up' : ''} transform={`translate(${i * 13} 0)`} d={i < up ? `${MAN}${UP}` : MAN} />)}</svg>;
}
export function PetitioBoard({ s }: { s: GameState }) {
  const [at, setAt] = useState(-1), [who, setWho] = useState(''), ways = useRef<HTMLDivElement>(null);
  useEffect(() => { if (at >= 0 || who) ways.current?.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' }); }, [at, who]);
  const g = petitio(s), c = s.player.candidacy;
  if (!g || !c || g.day) return null;
  const f = field(s), men = foremost(s, f), st = stands(s, f), list = partsOf(g), seats = seatsOn(s), room = roomOf(g), faces = facesShown(), left = s.player.actionsLeft, months = toPolls(s);
  const place = f.findIndex((r) => r.me) + 1, line = [...men, f[place - 1]].filter(Boolean).sort((a, b) => b.score - a.score), man = men.find((m) => m.id === who)?.person;
  const done = (ok: boolean) => { if (!ok) return; play(g.ok ? 'choose' : 'fail'); store.commit(); };
  const sel = at >= 0 ? list[at] : undefined;
  return (
    <section class="hc pt" aria-label="Your candidacy">
      <div class="pt-head"><h3>You stand for {OFFICES[c.office].name.toLowerCase()}</h3>
        <p>{cap(num(seats))} {seats > 1 ? 'places' : 'place'}. {months > 1 ? `The vote is in ${num(months)} months.` : months === 1 ? 'The vote is next month.' : 'The vote is this month.'} Your chance today: <b>{pct(canvassChance(s))}</b>.</p></div>
      <div class="pt-line">{line.map((r) => { const i = f.indexOf(r), inn = i < seats, last = line.filter((x) => f.indexOf(x) < seats).pop() === r; const face = r.person && faces ? <Face p={r.person} s={s} w={58} close /> : null;
        const under = <><b>{r.me ? 'You' : shortName(r.person!)}</b><small>{g.ally === r.id ? 'with you' : g.down[r.id] ? 'blackened' : inn ? `${nth(i + 1)}, in` : `${nth(i + 1)}, out`}</small></>;
        return r.me ? <div key={r.id} class={`pt-man me${last ? ' last' : ''}`}>{face}{under}</div> : <button key={r.id} type="button" class={`pt-man${last ? ' last' : ''}${who === r.id ? ' on' : ''}`} aria-pressed={who === r.id} onClick={() => { setWho(who === r.id ? '' : r.id); setAt(-1); }}>{face}{under}</button>; })}</div>
      {man && <div class="hc-sel" ref={ways}><div class="hc-ways">
        <button type="button" class="hc-way" disabled={!!pactBar(s, who) || left < 1} onClick={() => done(askPact(s, who))}><b>Join your votes to his</b><span class="hc-p">{pactBar(s, who) ? '' : pct(pactChance(s, who))}</span><span class="hc-cost">{pactBar(s, who) ?? 'an action; his men name you too, and yours him'}</span></button>
        <button type="button" class="hc-way" disabled={!!blackenBar(s, who) || left < 1} onClick={() => done(blacken(s, who))}><b>{dirtW(s, man) ? `Tell them of ${holdName(s, man)}` : 'Tell a story about him'}</b><span class="hc-p">{blackenBar(s, who) ? '' : pct(blackenChance(s, who))}</span><span class="hc-cost">{blackenBar(s, who) ?? (dirtW(s, man) ? 'an action; he sinks twice as far, and it is spent' : 'an action; he sinks everywhere, or you lose 3 popularity')}</span></button>
        <button type="button" class="linkish" onClick={() => store.showPerson(who)}>Who is he?</button></div></div>}
      <div class="hc-parts">{list.map((p, i) => {
        const x = st[i], marks = g.marks.filter((m) => m.at === i && !g.went.includes(i)).map((m) => bare(shortName(s.people[m.id]), true)), been = g.went.includes(i), first = g.asm === 'centuries' && !i;
        const says = been ? 'you were there' : marks.length ? `${marks.join(' and ')} ${marks.length > 1 ? 'come' : 'comes'}` : first ? 'the lot decides who' : `${x.like} of ${p.n}`;
        return <button key={p.name} type="button" class={`hc-part${at === i ? ' on' : ''}${marks.length ? ' coming' : ''}`} aria-pressed={at === i} disabled={first} onClick={() => { setAt(at === i ? -1 : i); setWho(''); }} aria-label={`${p.name}, ${x.like} of ${p.n} would name you${marks.length ? `, ${marks.join(' and ')} will come` : ''}`}>
          <Men n={p.n} yes={x.like} /><span>{p.name}</span><small>{says}</small></button>;
      })}</div>
      <p class="hc-left">{left >= 1 ? `You have ${nPoints(left)}; each step takes 2. ` : 'Your action points are spent. '}<span class="hc-last" aria-live="polite">{g.last || (sel ? '' : 'Choose where to go. Where you go yourself, a rival wins nothing.')}</span></p>
      {sel && <div class="hc-sel" ref={ways}><h4>{sel.name}: {st[at].like} of {sel.n} would name you</h4><p>{LIKES[g.like[at]]} {st[at].who && (st[at].by >= 0 ? `You are ${Math.round(st[at].by)} ahead of ${st[at].who!.person ? shortName(st[at].who!.person!) : 'the next man'} here.` : `You are ${Math.round(-st[at].by)} behind ${st[at].who!.person ? shortName(st[at].who!.person!) : 'the last man in'} here.`)}</p>
        <div class="hc-ways">{(['hand', 'purse', 'favour'] as Way[]).map((w) => { const e = errand(s, w, at); return <button key={w} type="button" class="hc-way" disabled={!!e.why} onClick={() => done(goRound(s, w, at))}><b>{WAYS[w][room]}</b><span class="hc-p">{e.p >= 1 ? 'certain' : pct(e.p)}</span><span class="hc-cost">{e.why ?? `+${e.gain} here${g.seen[at] ? '' : `, +${ROUND} everywhere`}${e.money ? `; ${den(e.money)}, bribery risk +${pursesRisk(s, e.money)}` : e.influence ? `; ${e.influence} influence` : '; stress +4'}`}</span></button>; })}</div></div>}
      <div class="hc-foot"><button type="button" class="linkish" onClick={() => { leavePetitio(s); store.commit(); }}>Leave it to your friends: settle it quickly</button></div>
    </section>
  );
}

// ————— the day —————
/** What is still to be read of a day that is over. */
export interface ComitiaEnd { game: GameState; won: boolean; office: string; year: number; g: Petitio; text: string; place: number; names: string[]; seats: number }
/** Whether the vote is on the table: being held, about to be, or just over. */
export function atPoll(s: GameState): boolean {
  if (store.comitiaEnd && store.comitiaEnd.game !== s) store.comitiaEnd = undefined;
  if (store.comitiaEnd) return true;
  if (s.gameOver) return false;
  const g = petitio(s);
  return !!g && (!!g.day || (plays('election') && dayDue(s) && !s.pending.length));
}
function finish(s: GameState, quick: boolean): void {
  // settled quickly, it is told as it always was
  if (quick) { if (settleDay(s)) { cleanPending(s); store.commit(); } return; }
  const g = structuredClone(petitio(s)!), office = s.player.candidacy!.office, year = s.year, seats = seatsOn(s);
  if (!store.toldHere(s, () => closeDay(s))) return;
  cleanPending(s);
  const l = s.player.lastElection, inn = l?.rows.slice(0, seats).map((r) => r.id) ?? [], won = (s.electedNext?.[office] ?? []).includes(s.playerId), top = s.pending[0];
  // a victory has one answer: it is given, and told here
  const text = won && top?.eventId === 'election_won' ? store.toldHere(s, () => resolveEvent(s, 0)) : '';
  store.comitiaEnd = { game: s, won, office, year, g, text, seats, place: (l?.rows.findIndex((r) => r.id === s.playerId) ?? -1) + 1, names: (g.day?.over ? g.day.in : inn).filter((id) => id !== s.playerId && s.people[id]).map((id) => shortName(s.people[id])) };
  play(won ? 'good' : 'bad');
  store.commit();
}
export function ComitiaWindow({ s }: { s: GameState }) {
  useEffect(() => { if (store.comitiaEnd || dayOf(s)) return; if (!openDay(s)) leavePetitio(s);
    else play('event');
    store.commit();
  });
  const end = store.comitiaEnd;
  if (end) return <Over s={s} end={end} />;
  return dayOf(s) ? <Poll s={s} g={petitio(s)!} /> : null;
}

/** on a phone there is no room for the first name */
/** what stands under a man on the platform: on a phone, and where the whole of it has no room, without his first name */
const bare = (name: string, phone: boolean): string => (phone || name.length > 19 ? name.replace(/^\S+\. /, '') : name);
const pc100 = (x: number) => `${(x * 100).toFixed(2)}%`;
/** a story-teller's order for the tablets: the strongest at the ends, you in the middle */
function shownOf(s: GameState, g: Petitio, phone: boolean): number[] { let r = rivalsNear(s, g.day!, phone ? 4 : 7).filter((i) => i < g.day!.ids.length); const mine = heldIn(s, g).filter((i) => !r.includes(i)).slice(0, 2); r = [...r.slice(0, r.length - mine.length), ...mine]; const m = Math.ceil(r.length / 2); return [...r.slice(0, m), 0, ...r.slice(m)]; }

function Poll({ s, g }: { s: GameState; g: Petitio }) {
  const d = g.day!, phone = usePhone(), list = partsOf(g), room = roomOf(g), seats = seatsOn(s), half = halfOf(g), top = useRef<HTMLDivElement>(null);
  const [k, setK] = useState<DayKind>(), [beat, setBeat] = useState({ at: d.at, step: d.over && !still() ? 1 : 2 }), step = beat.at === d.at ? beat.step : 2, busy = step < 2;
  // they walk up to the bridges; then the points are pricked on the tablets
  useEffect(() => { if (step >= 2) return; const t = setTimeout(() => setBeat({ at: d.at, step: step + 1 }), step ? 1150 : 1050); return () => clearTimeout(t); }, [step, d.at]);
  const next = d.over ? -1 : d.order[d.at], names = (i: number) => (i ? shortName(s.people[d.ids[i]]) : 'you'), chance = useMemo(() => dayChance(s), [d.at, d.left, g.ally, d.order]);
  const seen = d.last && step === 0 ? d.n.map((x, i) => x - d.last!.got[i]) : d.n, said = d.said, l = k ? stroke(s, k) : undefined, st = useMemo(() => dayStands(s), [d.at, d.left, d.order]);
  const cands = useMemo(() => shownOf(s, g, phone), [phone, g.ally, d.ids]);
  /** for the keys and the pad: the light goes to what comes next */
  const lead = (to: string) => { if (lastBy() !== 'pointer') setTimeout(() => top.current?.querySelector<HTMLElement>(to)?.focus({ preventScroll: true }), 30); };
  const call = () => { if (busy || d.over) return; setK(undefined); if (!callNext(s)) return; setBeat({ at: d.at, step: still() ? 2 : 0 }); play('choose'); store.commit(); lead('.cm-call'); };
  const sure = !d.over && (chance >= SURE || d.in.includes(s.playerId));
  const all = () => { if (busy) return; setK(undefined); runOut(s); setBeat({ at: d.at, step: 2 }); store.commit(); };
  const doIt = (kind: DayKind, at?: number) => { if (busy || !strike(s, kind, at)) return; setK(undefined); play(d.said!.ok ? 'choose' : 'fail'); setBeat({ at: d.at, step: 2 }); store.commit(); lead('.cm-call'); };
  const pick = (kind: DayKind) => { if (busy || stroke(s, kind).why) return; if (k === kind) { setK(undefined); return; } setK(kind); const a = stroke(s, kind).aim; lead(a === 'part' ? '.cm-part.can' : a === 'man' ? '.cm-cand.can' : '.or-next .primary'); };
  const acts = strokes(g, s), live = useRef({ pick, acts, call, finish: () => {} });
  live.current = { pick, acts, call, finish: () => finish(s, false) };
  useEffect(() => {
    top.current?.closest<HTMLElement>('.modal')?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || document.querySelectorAll('.modal').length > 1) return;
      const i = '123456789'.indexOf(e.key), a = live.current;
      if (e.key === 'Escape') { setK(undefined); return; }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); moveFocus(e.key === 'ArrowLeft' ? 'left' : 'right'); return; }
      if (e.key.length === 1 && i >= 0 && a.acts[i]) { e.preventDefault(); setBy('keys'); a.pick(a.acts[i]); }
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);
  // once he is in, the rest is only counted
  useEffect(() => { if (busy || d.over || !d.in.includes(s.playerId)) return; const t = setTimeout(() => { runOut(s); setBeat({ at: d.at, step: 2 }); store.commit(); }, still() ? 0 : 1000); return () => clearTimeout(t); }, [d.at, busy]);
  useEffect(() => { if (!d.over || busy) return; const t = setTimeout(() => live.current.finish(), still() ? 0 : 1300); return () => clearTimeout(t); }, [d.over, busy]);

  const h = d.last?.his, part = (i: number) => low(list[i].name);
  const tell = busy && step === 0 && d.last ? <span>{list[d.last.at].name} {room === 'people' ? (list[d.last.at].n === 1 ? 'goes up over the bridge' : 'go up over the bridges') : 'give their votes'}.</span>
    : said ? <span class={said.ok ? 'good' : 'bad'}>{said.who ? `${shortName(s.people[said.who])} ${SAID[said.k][said.ok ? 0 : 1]}` : SAID[said.k][said.ok ? 0 : 1]}.</span>
      : d.last ? <><span>{d.last.sway ? firstSaid(g, d.last.got, names) : `${list[d.last.at].name}: ${d.last.got[0]} of ${list[d.last.at].n} for you.`}</span> {h && <span class={d.last.stopped ? 'good' : 'bad'}>{d.last.stopped ? `Your friends kept ${names(h.who)} out.` : `${names(h.who)} ${HIS[h.k].did}.`}</span>} {d.last.in.length > 0 && <b>{d.last.in.length > 3 ? `${cap(num(d.last.in.length))} men are in.` : `${cap(d.last.in.map((id) => names(d.ids.indexOf(id))).join(' and '))} ${d.last.in.length > 1 || d.last.in[0] === s.playerId ? 'are' : 'is'} in.`}</b>}</>
        : <span>{room === 'people' ? 'They are called one part after another.' : 'They are asked one after another.'} Half of the {UNIT[g.asm]} and a man is in.</span>;
  const foe = d.next && s.people[d.ids[d.next.who]], hidden = d.in.filter((id) => !cands.some((i) => d.ids[i] === id)).length;
  return (
    <Modal size="stage">
      <div class="or cm" ref={top} data-step={step}>
        <div class="or-tally cm-tally"><span>{PLACE[g.asm]}. For {OFFICES[s.player.candidacy!.office].name.toLowerCase()}: {num(seats)} {seats > 1 ? 'places' : 'place'}</span><span>{d.in.length} filled{hidden && d.in.length ? `, ${hidden} by ${hidden > 1 ? 'men' : 'a man'} not shown` : ''}. Half is {half} of {unitsOf(g)}</span></div>
        <Ground s={s} g={g} phone={phone} cands={cands} seen={seen} step={step} arm={busy && step === 0}>
          {(f) => <>
            {cands.map((i, q) => { const c = l?.aim === 'man' && i ? stroke(s, k!, i) : undefined, inn = d.in.includes(d.ids[i]) && !(step === 0 && d.last?.in.includes(d.ids[i]));
              return <button key={d.ids[i]} type="button" class={`cm-cand${i ? '' : ' me'}${inn ? ' in' : ''}${c ? (c.why ? ' no' : ' can') : ''}`} disabled={!c || !!c.why || busy} onClick={() => doIt(k!, i)} style={{ left: pc100((f.cands[q] - f.slot / 2) / f.w), width: pc100(f.slot / f.w), top: pc100((f.deck - (c ? 100 * f.k : 0)) / f.h), height: pc100(((c ? 100 * f.k : 0) + (phone ? 40 : 46)) / f.h) }}>
                <span class="cm-name"><b>{i ? bare(names(i), phone) : 'You'}</b><span>{seen[i]}{inn ? ', in' : g.ally === d.ids[i] ? ', with you' : ''}</span>{c && !(k === 'dirt' && c.why) && <em>{c.why ?? `${pct(c.p)}${k === 'dirt' ? ` −${c.gain}` : ''}`}</em>}</span></button>; })}
            {f.parts.map((p, i) => { const pos = d.order.indexOf(i), gone = pos < d.at, now = pos === d.at - 1, aim = l?.aim === 'part' ? stroke(s, k!, i) : undefined, his = !busy && d.next?.at === i ? d.next : undefined, was = d.v?.[i] ?? 0, n = list[i].n;
              return <button key={i} type="button" class={`cm-part${aim ? (aim.why ? ' no' : ' can') : ''}${gone ? ' gone' : ''}${i === next && !busy ? ' next' : ''}`} disabled={!aim || !!aim.why || busy} onClick={() => doIt(k!, i)} style={{ left: pc100((p.x - p.w / 2) / f.w), width: pc100(p.w / f.w), top: pc100((p.y - (phone ? 66 : 96)) / f.h), height: pc100((phone ? 146 : 232) / f.h), paddingTop: pc100((phone ? 70 : 104) / f.w) }}>
                <span class="or-lab"><b>{list[i].name}</b>{gone && !(now && step === 0) ? <span class={`cm-was${was * 2 > n ? ' good' : ''}`}>{n === 1 ? (was ? 'named you' : 'not you') : `${was} of ${n}`}</span> : <span class="or-n">{n === 1 ? 'an omen' : gone ? 'voting' : lean(st[i], n)}</span>}
                  {aim && !aim.why ? <span class="or-see">{pct(aim.p)} <em>+{aim.gain}</em></span> : null}
                  {his ? <span class="or-hit cm-hit"><span class="cm-his">{bare(names(his.who), true)}{his.k === 'jeer' ? ' ' : ': '}</span>{his.k === 'jeer' ? 'will jeer' : his.k === 'silver' ? 'a purse' : 'his friends'}</span> : i === next && !busy && !aim ? <i>next</i> : null}</span></button>; })}
          </>}
        </Ground>
        <div class="or-foot">
          <div class="or-side"><Portrait p={player(s)} s={s} /><div><b>You</b><div class="cm-odds">{busy ? '…' : d.in.includes(s.playerId) ? 'You are in' : `${pct(chance)} to win`}</div>
            <div class="or-voice" role="img" aria-label={`${d.left} of 3 moves left`}><Strokes n={d.left} of={3} /><span>{d.left ? `${num(d.left)} left` : 'none left'}</span></div></div></div>
          <div class="or-mid">
            <p class="or-tell" aria-live="polite">{tell}</p>
            <div class={`opts or-does cm-does n${acts.length}`}>{acts.map((a, i) => { const x = stroke(s, a); return (
              <button key={a} type="button" class={`btn opt or-do ${k === a ? 'on' : ''}`} aria-pressed={k === a} disabled={!!x.why || busy} onClick={() => pick(a)}><kbd class="key">{i + 1}</kbd><span class="or-name">{DAY[a].name[room]}{x.aim === 'all' && !x.why ? <em> {pct(x.p)}</em> : null}</span><span class="or-use">{x.why ?? DAY[a].use}</span></button>); })}</div>
            <p class="or-next">
              {k && l ? <>{l.aim === 'all' ? <button type="button" class="btn primary" onClick={() => doIt(k)}>{DAY[k].name[room]}</button> : null}<span>{promise(k, l)}</span></>
                : d.over ? <span>The herald is reading out the names.</span>
                  : sure ? <><button type="button" class="btn primary cm-call" data-first aria-disabled={busy} onClick={call}>Call {part(next < 0 ? 0 : next)}</button><button type="button" class="linkish" disabled={busy} onClick={all}>It looks won: let them all vote</button></>
                  : <><button type="button" class="btn primary cm-call" data-first aria-disabled={busy} onClick={call}>Call {part(next < 0 ? 0 : next)}</button>
                    {d.at === 0 && !said ? <button type="button" class="linkish" onClick={() => finish(s, true)}>Settle it quickly</button> : <button type="button" class="linkish" disabled={busy} onClick={all}>Let them all vote</button>}</>}
            </p>
          </div>
          <div class="or-side or-him">{foe && !busy && d.next ? <><Portrait p={foe} s={s} /><div><b>{shortName(foe)}</b><p class="or-will">{HIS[d.next.k].will} {part(d.next.at)}</p></div></> : null}</div>
        </div>
      </div>
    </Modal>
  );
}
function firstSaid(g: Petitio, got: number[], names: (i: number) => string): string {
  const d = g.day!, n = partsOf(g)[d.last!.at].n, to = got.map((x, i) => ({ x, i })).filter((x) => x.x * 2 > n).slice(0, 2).map((x) => names(x.i));
  const who = g.asm === 'centuries' ? `The young men of ${d.first} vote first` : `${partsOf(g)[d.last!.at].name} first`;
  return `${who}: ${to.length ? to.join(' and ') : 'nobody'}. The rest take it as a sign.`;
}
const lean = (by: number, n: number): string => `about ${Math.round(n * Math.max(0, Math.min(1, 0.5 + by / 26)))} of ${n}`;
function promise(k: DayKind, l: ReturnType<typeof stroke>): string {
  switch (k) {
    case 'friends': return 'To which part?';
    case 'silver': return `To which part? About ${den(l.money!)}. If it is seen: dignitas −4.`;
    case 'pact': return 'With which man? Above, on the platform.';
    case 'dirt': return 'Against which man? If they laugh: −2 for you. It is spent.';
    case 'word': return `${pct(l.p)}: +${l.gain} in every part to come; else −${l.gain / 2}.`;
    case 'omen': return `${pct(l.p)}: all is voted again; else dignitas −5. ${l.influence} influence.`;
    case 'nod': return `${pct(l.p)}: +${l.gain} with every man to come. ${l.influence} influence.`;
  }
}

/** The place: what keeps still on one sheet, the people on another. */
function Ground({ s, g, phone, cands, seen, step, arm, children }: { s: GameState; g: Petitio; phone: boolean; cands: number[]; seen: number[]; step: number; arm?: boolean; children?: (f: ReturnType<typeof fieldOf>) => preact.ComponentChildren }) {
  const d = g.day!, room = roomOf(g), list = partsOf(g), f = useMemo(() => fieldOf(list.map((p) => p.n), cands.length, phone), [g.asm, cands.length, phone]), half = halfOf(g);
  const back = useMemo(() => placeOf(g.asm, f, s.year) + f.cands.map((x) => tabletOf(f, x)).join(''), [f]), view = `0 0 ${f.w} ${f.h}`, [y0, y1] = f.tab, line = y0 + (y1 - y0) * 0.16, b = f.slot * 0.2;
  const st = useMemo(() => dayStands(s), [d.at, d.left]);
  return (
    <div class="or-hall cm-hall" style={{ '--or-w': f.w, '--or-h': f.h }}>
      <div class="or-sheet">
        <svg viewBox={view} aria-hidden="true" dangerouslySetInnerHTML={{ __html: back }} />
        <svg viewBox={view} class="or-people" aria-hidden="true">
          <g dangerouslySetInnerHTML={{ __html: PEOPLE }} />
          {cands.map((i, q) => { const tall = Math.min(1, seen[i] / half) * (y1 - line); return <g key={d.ids[i]} class={`cm-tab${i ? '' : ' me'}${d.in.includes(d.ids[i]) && step ? ' in' : ''}`}>
            <rect class="cm-fill" x={f.cands[q] - b + 3} y={line} width={b * 2 - 6} height={y1 - line} style={{ transform: `translateY(${y1}px) scaleY(${(tall / (y1 - line)).toFixed(3)}) translateY(${-y1}px)` }} />
            <path class="cm-half" d={`M ${f.cands[q] - b - 9} ${line} H ${f.cands[q] + b + 9}`} /></g>; })}
          {cands.map((i, q) => s.people[d.ids[i]] && <Someone key={d.ids[i]} s={s} p={s.people[d.ids[i]]} x={f.cands[q]} y={f.deck - 5} k={f.k} flip={i > 0 && q > cands.indexOf(0)} arm={(!i && arm) || (d.in.includes(d.ids[i]) && step > 0) ? 'up' : 'fold'} cls={i ? 'cm-rival' : 'or-you'} />)}
          {f.parts.map((p, i) => { const pos = d.order.indexOf(i), called = pos === d.at - 1 && d.last, gone = pos < d.at && !(called && step === 0), share = called ? d.last!.got[0] / list[i].n : 0.5 + st[i] / 26, yes = Math.round(p.men.length * Math.max(0, Math.min(1, share)));
            const go = called ? `translate(${f.w / 2}px, ${f.pens + 24}px)` : gone ? `translate(${f.w / 2}px, ${f.deck}px)` : `translate(${p.x}px, ${p.y}px)`;
            return <g key={i} class={`cm-band${gone ? ' gone' : ''}`} style={{ transform: go }}>{p.men.map((m, j) => <use key={j} class={`or-man ${j < yes ? 'with' : 'off'}`} href={`#or-c${room === 'house' ? (m.look % 2 ? 4 : 0) : m.look}${j < yes ? 'u' : 'd'}`} transform={`translate(${m.x.toFixed(1)} ${m.y.toFixed(1)}) scale(${m.k})`} />).reverse()}</g>; })}
        </svg>
        {children?.(f)}
      </div>
    </div>
  );
}

/** What came of it. */
function Over({ s, end }: { s: GameState; end: ComitiaEnd }) {
  const { g, won } = end, d = g.day, phone = usePhone(), read = readResult(end.text), drawnDay = d?.over;
  const go = () => { store.comitiaEnd = undefined; if (store.sample) store.setGame(undefined); else store.emit(); };
  useEffect(() => { document.querySelector('.modal-stage')?.scrollTo(0, 0); document.querySelector<HTMLElement>('.or-on')?.focus({ preventScroll: true }); }, []);
  const t = d?.over ? turned(s, g) : undefined, at = t && partsOf(g)[t.at].name, him = t && (s.people[t.who] ? shortName(s.people[t.who]) : 'A rival');
  // why, in one line: what he did, or what was done to him
  const why = !t ? '' : won ? `${at}: ${t.got} of ${t.n} for you, after ${t.k === 'silver' ? 'your silver' : 'your friends went there'}.` : `${at}: only ${t.got} of ${t.n}. ${him} ${HIS[t.k as keyof typeof HIS].did}.`;
  const office = OFFICES[end.office].name.toLowerCase(), i = d?.in.indexOf(s.playerId) ?? -1;
  return (
    <Modal size={drawnDay ? 'stage' : undefined}>
      <div class="or cm or-over">
        {drawnDay && <Still s={s} end={end} phone={phone} />}
        <div class="or-end">
          <h2 class={won ? 'good' : 'bad'}>{won ? `You are elected ${office}` : 'You are not elected'}</h2>
          <p class="or-count">{drawnDay ? `${d.n[0]} of ${unitsOf(g)} ${UNIT[g.asm]} named you. ` : ''}{won ? `You are ${nth(i >= 0 ? i + 1 : end.place)} of ${num(end.seats)}.` : `You came ${nth(end.place)}, and there ${end.seats > 1 ? `were ${num(end.seats)} places` : 'was one place'}.`}</p>
          {why && <p>{why}</p>}
          {end.names.length > 0 && <p>{won ? 'With you' : 'Elected'}: {end.names.slice(0, 6).join(', ')}{end.names.length > 6 ? ` and ${num(end.names.length - 6)} more` : ''}.</p>}
          {read.facts.length > 0 && <Facts facts={read.facts} />}
          <button type="button" class="btn primary or-on" data-first onClick={go}>{store.sample ? 'Back to the title' : 'Continue'}</button>
          {store.sample && <button type="button" class="btn" onClick={() => trySample(store.sample!)}>Once more</button>}
        </div>
      </div>
    </Modal>
  );
}
/** the empty field after it, with the tablets as they stood */
function Still({ s, end, phone }: { s: GameState; end: ComitiaEnd; phone: boolean }) {
  const { g } = end, d = g.day!, [x] = useState(() => ({ ...s, year: end.year, player: { ...s.player, candidacy: { office: end.office, year: end.year, effort: 0, spent: 0, endorsements: [], play: g } } }) as GameState);
  const cands = useMemo(() => shownOf(x, g, phone), [phone]);
  return <Ground s={x} g={g} phone={phone} cands={cands} seen={d.n} step={2}>{(f) => cands.map((i, q) => <div key={i} class={`cm-cand${i ? '' : ' me'}`} style={{ left: pc100((f.cands[q] - f.slot / 2) / f.w), width: pc100(f.slot / f.w), top: pc100(f.deck / f.h) }}><span class="cm-name"><b>{i && s.people[d.ids[i]] ? bare(shortName(s.people[d.ids[i]]), phone) : 'You'}</b><span>{d.n[i]}{d.in.includes(d.ids[i]) ? ', in' : ''}</span></span></div>)}</Ground>;
}
