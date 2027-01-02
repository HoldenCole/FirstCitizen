// The contest of the season on his own page (R724; the rules are engine/certamen.ts). When nothing is being fought for, two or
// three things to fight for, each with the man against you. When one is chosen, its board: five columns, a stair, a pair of
// scales, a market, a crowd, or three doors, with what can be done beside it, and what the other man will do under it.
import { useMemo, useState } from 'preact/hooks';
import type { GameState, Person } from '../engine/types';
import { certamenOf, certFoe, weigh, type Certamen as Contest, type Crowd, type Doors, type Market, type Props, type Scales, type Stair } from '../engine/certamenState';
import { begin, busy, certamenAuto, certTitle, columnsOf, giveUp, mayStrive, nextVoices, offers, offerTitle, refuse, strike, strokes, turnWords, untilName, watchOdds, type Stroke } from '../engine/certamen';
import { BLOWS, CERTAMINA, CREDITORS, STONES, WARES } from '../data/certamina';
import { VOWS } from '../data/proposita';
import { askable, hisWish, notYet, offered, vowMarks, vowOf, wish } from '../engine/propositumState';
import { swear } from '../engine/propositum';
import { honosOf } from '../engine/honosState';
import { billName } from '../engine/honos';
import { doneNow, plotName, plotNow } from '../engine/machinae';
import { nPoints } from '../engine/puncta';
import { player, shortName } from '../engine/util';
import { Face, facesShown, Fold } from './common';
import { crowd, door, mended, roof, scales, stair, stall, weight } from './certamenArt';
import { store } from './store';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const Drawn = ({ box, html, cls = '', label }: { box: string; html: string; cls?: string; label?: string }) => <svg class={`ce-art ${cls}`} viewBox={box} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'} dangerouslySetInnerHTML={{ __html: html }} />;
const done = (go: () => void) => { go(); store.commit(); };

/** Ten marks: how much he has of what he wants. */
export function Wish({ s }: { s: GameState }) {
  const n = vowMarks(s);
  return vowOf(s) ? <svg class="ce-marks" viewBox="0 0 200 18" role="img" aria-label={`${n} of 10`}>{Array.from({ length: 10 }, (_x, i) => <path key={i} class={i < n ? 'on' : ''} d={`M${i * 20 + 2} 15 L${i * 20 + 9} 2 L${i * 20 + 16} 15Z`} />)}</svg> : null;
}
function FaceOf({ s, p, w }: { s: GameState; p?: Person; w: number }) { return p && facesShown() ? <Face p={p} s={s} w={w} close /> : null; }

/** The months for which the first question stands alone. */
const WAITS = 3;
export function Certamen({ s }: { s: GameState }) {
  const c = certamenOf(s), now = s.stats.monthsPlayed;
  if (c) return <Running s={s} c={c} />;
  const plot = plotNow(s);
  if (plot && !plot.end) return (
    <section class="ce" aria-label="Your own plot"><h3>{plotName(s, plot)}</h3><p>Your grip on him is {plot.grip}%. {doneNow(s, plot) ? 'This month\'s deed is done.' : 'This month\'s deed is not done.'} Until it is over you take up no other fight.</p>
      <button class="btn small" onClick={() => { store.plot = true; store.emit(); }}>{doneNow(s, plot) ? 'See how it stands' : 'Go on with it'}</button></section>
  );
  if (!mayStrive(s) || busy(s)) return null;
  const past = s.player.certPast, h = honosOf(s), law = h?.got && h.gotAt === now ? h : undefined, foe = s.people[h?.foe ?? ''];
  const w = wish(s), his = hisWish(s), asks = askable(s), first = s.stats.monthsPlayed < WAITS, all = asks && (
    <section class="ce" aria-label="What you want">
      {first && <><h3>What do you want of your life?</h3><p>Say it, or put it off: then you see what there is to fight for.</p></>}
      <div class="ce-list">{offered(s).map((k) => <button key={k} class="ce-offer" onClick={() => done(() => store.toldHere(s, () => swear(s, k)))}><b>{VOWS[k].head(w)}</b><span>{k === his ? 'He wanted it before you. ' : ''}{cap(VOWS[k].means(w))}.</span></button>)}</div>
      <button class="linkish" onClick={() => done(() => notYet(s))}>I shall say when I know</button>
    </section>), ask = all && (first ? all : <Fold id="vow" name="What do you want of your life?" note="not said yet">{all}</Fold>); // open at first, and after that one line (R904)
  // the question may stay where it is; what there is to fight for does not wait for the answer for ever (R850)
  if (ask && first) return ask;
  const list = offers(s), end = past?.at === now && past.line ? past : undefined;
  if (!list.length && !end && !law) return ask || null;
  return (<>
    <section class="ce" aria-label="What to fight for">
      {law && foe && <div class={`ce-end ${law.won ? 'won' : 'lost'}`} aria-live="polite"><FaceOf s={s} p={foe} w={44} /><p><b>{law.won ? 'Won.' : 'Lost.'}</b> You {law.won ? 'carried' : 'lost'} {billName(law)} against {shortName(foe)}. {cap(law.got!)}.</p></div>}
      {end && <div class={`ce-end ${end.won === 1 ? 'won' : end.won === 0 ? 'lost' : ''}`} aria-live="polite"><FaceOf s={s} p={certFoe(s, end)} w={44} /><p>{end.won !== undefined && <b>{end.won ? 'Won.' : 'Lost.'} </b>}{end.line}</p></div>}
      {list.length > 0 && <><h3>What will you fight for?</h3>
        <div class="ce-list">{list.map((o) => { const d = CERTAMINA[o.key], p = o.foeP ?? s.people[o.foe]; return (
          <button key={o.key} class="ce-offer ce-with" onClick={() => done(() => begin(s, o))}>
            <FaceOf s={s} p={p} w={46} />
            <span class="ce-of"><b>{offerTitle(s, o)}</b><span>{d.goal(untilName(s, o.until))}{offerTitle(s, o).includes(shortName(p)) ? '' : ` Against ${shortName(p)}.`} <i>To win: {d.prize}{o.serves ? '; a step to what you want' : ''}.</i></span></span></button>); })}</div>
        <button class="linkish" onClick={() => done(() => refuse(s))}>None of them this month</button></>}
    </section>{ask}</>
  );
}

function Running({ s, c }: { s: GameState; c: Contest }) {
  const [sel, setSel] = useState(0), [sure, setSure] = useState(false);
  const d = CERTAMINA[c.key], p = certFoe(s, c)!, f = shortName(p), b = c.b, parts = b.t === 'props' ? 5 : b.t === 'market' ? 4 : b.t === 'doors' ? 3 : 0, i = parts ? Math.min(sel, parts - 1) : -1, list = strokes(s, i);
  const idle = c.turn === 'ill', still: Contest['b'] = !idle ? b : b.t === 'props' ? { ...b, hold: 1 } : b.t === 'stair' ? { ...b, bar: 1 } : b.t === 'market' ? { ...b, plan: { ...b.plan, i: -1 } } : b.t === 'doors' ? { ...b, mark: -1 } : b; // nothing on the board says that he will move
  const part = b.t === 'props' ? columnsOf(s, c)[i][0] : b.t === 'doors' ? CREDITORS[i] : '';
  const left = c.until - s.stats.monthsPlayed + 1, acts = s.player.actionsLeft;
  // what helps in the city does not help a man who is not in it
  const helps = c.key === 'army' ? 'In the camp' : c.key === 'recall' ? 'From here' : s.player.inRome && !player(s).exiled ? 'In the city' : '';
  return (
    <section class={`ce ce-run ce-${b.t}`} aria-label={certTitle(s, c)}>
      <div class="ce-head"><FaceOf s={s} p={player(s)} w={50} />
        <div class="ce-what"><h3>{certTitle(s, c)}</h3><p>{d.goal(untilName(s, c.until))} {left <= 1 ? 'This is the last month.' : `${left} months.`}</p></div>
        {c.foeP ? <FaceOf s={s} p={p} w={50} /> : <button class="ce-foe" onClick={() => store.showPerson(p.id)} aria-label={f}><FaceOf s={s} p={p} w={50} /></button>}</div>
      <div class="ce-two">
        <div class="ce-board">
          {still.t === 'props' && <PropsBoard s={s} c={c} b={still} sel={i} pick={setSel} f={f} />}
          {still.t === 'stair' && <StairBoard c={c} b={still} f={f} />}
          {b.t === 'scales' && <ScalesBoard b={b} f={f} />}
          {still.t === 'market' && <MarketBoard b={still} sel={i} pick={setSel} f={f} />}
          {b.t === 'crowd' && <CrowdBoard s={s} c={c} b={b} f={f} />}
          {still.t === 'doors' && <DoorsBoard b={still} sel={i} pick={setSel} f={f} />}
        </div>
        <div class="ce-side">
          {c.turn && <p class="ce-turn">{turnWords(s, c)}</p>}
          {c.turn !== 'ill' && <p class="ce-plan">{planWords(b, f)}</p>}
          {part && <h4>{part}</h4>}
          <Ways list={list} run={(x) => { done(() => strike(s, x.id, i)); }} />
          <p class={`ce-last ${c.ok === 1 ? 'ok' : c.ok === 0 ? 'no' : ''}`} aria-live="polite">{c.last || c.his || `${nPoints(acts)} to spend.`}</p>
        </div>
      </div>
      <p class="ce-foot">{c.deed === s.stats.monthsPlayed ? 'The city has done its part this month.' : helps ? `${helps}, once a month, this helps too: ${d.city}.` : ''}{' '}
        {acts > 0 && <button class="linkish" onClick={() => done(() => certamenAuto(s))}>Let your friends see to it</button>}{' '}
        {sure ? <button class="linkish" onClick={() => done(() => giveUp(s))}>Yes, give it up, and lose</button> : <button class="linkish" onClick={() => setSure(true)}>Give it up</button>}</p>
    </section>
  );
}
function planWords(b: Contest['b'], f: string): string {
  switch (b.t) {
    case 'props': return `${BLOWS[b.blow].replace(/^He/, f)}.`;
    case 'stair': return `${f} ${b.bar ? 'is stopped this month' : b.plan === -1 ? 'means to trip you: one step back' : `will go up ${b.plan === 1 ? 'one step' : 'two steps'}`}.`;
    case 'scales': return `${f} will lay in ${STONES[b.plan.k]}, ${b.plan.w}.`;
    case 'market': return b.plan.sell ? `${f} will sell his ${WARES[b.plan.i].toLowerCase()}: the price falls.` : `${f} will buy ${WARES[b.plan.i].toLowerCase()}: the price rises.`;
    case 'crowd': return b.stand ? `${f} will find you in his street, and draw nobody away.` : b.safe < 1 ? `${f} will go round his street, and find four more.` : `${f} will draw ${Math.min(b.safe, b.plan)} of your sure ones away, and find four more.`;
    case 'doors': return b.need[b.mark] > 0 ? `${f} will go to ${CREDITORS[b.mark].toLowerCase()}: one seal broken.` : `${f} will go to ${CREDITORS[b.mark].toLowerCase()}, who has signed.`;
  }
}
function Ways({ list, run }: { list: Stroke[]; run: (x: Stroke) => void }) {
  return <div class="ce-ways">{list.map((x) => <button key={x.id} class="ce-way" disabled={!!x.why} onClick={() => run(x)}><b>{x.name}</b><span class="ce-p">{x.p >= 1 ? 'certain' : pct(x.p)}</span><span class="ce-does">{x.why ?? x.does}</span></button>)}</div>;
}

// ——— five columns ———
function PropsBoard({ s, c, b, sel, pick, f }: { s: GameState; c: Contest; b: Props; sel: number; pick: (i: number) => void; f: string }) {
  const down = b.hp.filter((x) => !x).length, tilt = b.hp.reduce((n, h, i) => n + (h ? 0 : (i - 2) * 1.1), 0);
  return <>
    <Drawn box="0 0 500 52" cls="ce-roof" html={roof(down, tilt)} />
    <div class="ce-cols">{columnsOf(s, c).map(([name], i) => <button key={i} class={`ce-col${sel === i ? ' on' : ''}`} aria-pressed={sel === i} disabled={!b.hp[i]} onClick={() => pick(i)} aria-label={`${name}, ${['down', 'falling', 'cracked', 'sound'][b.hp[i]]}`}>
      <Drawn box="0 12 92 124" html={mended(b.hp[i], b.blow === 'mend' && i === b.mend && b.hp[i] > 0 && !b.hold)} />
      <span>{name}</span><small>{!b.hp[i] ? 'down' : b.blow === 'mend' && i === b.mend && !b.hold ? 'he will mend it' : ['', 'falling', 'cracked', 'sound'][b.hp[i]]}</small></button>)}</div>
    <p class="ce-count">{down} of 3 down.{b.err ? ` Blunders: ${b.err} of 3, and then ${f} has you.` : ''}</p>
  </>;
}
// ——— the stair ———
function StairBoard({ c, b, f }: { c: Contest; b: Stair; f: string }) {
  const html = useMemo(() => stair(b), [b.me, b.him, b.plan, b.bar, b.open.length]);
  return <><Drawn box="0 0 500 222" cls="ce-stair-art" html={html} label={`You are on step ${b.me} of ${b.n}, ${f} on step ${b.him}`} /><p class="ce-count">You {b.me}, {f} {b.him}, of {b.n} steps. {c.key === 'recall' ? 'The gate' : 'The door'} is at the top.</p></>;
}
// ——— the scales ———
function ScalesBoard({ b, f }: { b: Scales; f: string }) {
  const me = weigh(b, b.mine), him = weigh(b, b.his), a = Math.max(-26, Math.min(26, (him - me) * 3));
  const L = 78 + (-a), R = 78 + a;
  const html = scales(L, R, b.mine, b.his, b.plan);
  return <><Drawn box="0 0 510 216" cls="ce-scales-art" html={html} label={`Your pan ${me}, his ${him}`} />
    <p class="ce-count">Yours <b>{me}</b>, {f}’s <b>{him}</b>{b.know ? `. ${cap(STONES[b.love])} counts double.` : ', if nothing counts double.'}</p>
    <p class="ce-key"><Key k={0} /> money <Key k={1} /> honour <Key k={2} /> kindness</p></>;
}
const Key = ({ k }: { k: 0 | 1 | 2 }) => <Drawn box="0 0 20 20" cls="ce-keyart" html={weight(k)} />;
// ——— the market ———
function MarketBoard({ b, sel, pick, f }: { b: Market; sel: number; pick: (i: number) => void; f: string }) {
  const coin = (n: number) => `${n < 0 ? '−' : ''}${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
  return <>
    <div class="ce-stalls">{WARES.map((w, i) => { const t = b.know.includes(i) ? b.tide[i] + (b.price[i] > 6 ? -1 : b.price[i] < 4 ? 1 : 0) : undefined, his = b.plan.i === i; return (
      <button key={w} class={`ce-stall${sel === i ? ' on' : ''}`} aria-pressed={sel === i} onClick={() => pick(i)}>
        <Drawn box="0 0 100 118" html={stall(b, i)} />
        <span>{w}</span><small>{t === undefined ? (his ? `${b.plan.sell ? 'he sells' : 'he buys'}` : `${coin(b.price[i] * b.unit)} a load`) : t > 0 ? 'going up' : t < 0 ? 'going down' : 'will stand'}</small>
        <Loads n={b.mine[i]} his={b.his[i]} /></button>); })}</div>
    <p class="ce-count">{b.gain < 0 ? 'You have laid out' : 'You have made'} <b>{coin(Math.abs(b.gain))}</b>, {f} {b.hisGain < 0 ? 'has laid out' : 'has made'} <b>{coin(Math.abs(b.hisGain))}</b>. What is unsold at the end goes for half.</p></>;
}
const Loads = ({ n, his }: { n: number; his: number }) => <svg class="ce-loads" viewBox="0 0 100 12" aria-label={`You have ${n}, he has ${his}`} role="img">{Array.from({ length: Math.min(6, n) }, (_x, i) => <path key={i} class="me" d={`M${i * 8 + 1} 2h6v8h-6z`} />)}{Array.from({ length: Math.min(6, his) }, (_x, i) => <path key={`h${i}`} class="him" d={`M${93 - i * 8} 2h6v8h-6z`} />)}</svg>;
// ——— the crowd ———
function CrowdBoard({ s, c, b, f }: { s: GameState; c: Contest; b: Crowd; f: string }) {
  const nt = b.night, risk = nt ? watchOdds(s, c, nt.n) : 0;
  const html = crowd(b);
  return <><Drawn box="0 0 500 184" cls="ce-crowd-art" html={html} label={`${b.safe} voices sure for you, ${b.his} for ${f}`} />
    <p class="ce-count">Sure: <b>{b.safe}</b> for you, <b>{b.his}</b> for {f}, of {b.goal}.{nt ? <> Behind you tonight: <b>{nt.crowd}</b>. {c.key === 'army' ? 'At the next fire' : 'In the next street'}: {nextVoices(nt.n)} more, or all of tonight’s gone, <b>{pct(risk)}</b>.</> : null}</p></>;
}
// ——— three doors ———
function DoorsBoard({ b, sel, pick, f }: { b: Doors; sel: number; pick: (i: number) => void; f: string }) {
  return <>
    <div class="ce-doors3">{CREDITORS.map((w, i) => { const n = b.need[i], full = [3, 4, 4][i]; return (
      <button key={w} class={`ce-door${sel === i ? ' on' : ''}`} aria-pressed={sel === i} disabled={!n} onClick={() => pick(i)}>
        <Drawn box="0 0 112 134" html={door(n, full, b.sand[i], i)} />
        <span>{w}</span><small>{!n ? 'signed' : `${b.sum[i].toLocaleString('en-US')} denarii`}</small><small class={b.sand[i] <= 1 && n ? 'hot' : ''}>{!n ? '' : `${b.sand[i] === 1 ? 'last month' : `${b.sand[i]} months`}${b.mark === i ? '; he is coming' : ''}`}</small></button>); })}</div>
    <p class="ce-count">{b.need.filter((x) => !x).length} of 3 signed. If two clocks run out, {f} has your paper{b.seized ? '; one has' : ''}.</p></>;
}
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
