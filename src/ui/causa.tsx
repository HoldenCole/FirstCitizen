// The court on the screen (engine/causa.ts, R730): the jurors with their tablets, the table between the two of you with what
// has been laid on it, what you still hold in a row underneath, and what he holds beside him.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { GameState, Oratio, Person, Proof, ProofAct } from '../engine/types';
import { close, foeOf, sitDown, type Ended } from '../engine/oratio';
import { held, hisBlow, laid, lookAt, plead, refused, sumOf, BREAKS } from '../engine/causa';
import { benchName } from '../engine/oratioNames';
import { BREAKS_WORD, DEED, DEED_FOR, didDo, GOES_BY, HELP, PROOF, willDo, youDid } from '../data/causaWords';
import { leaning, SETTLE } from '../data/oratioWords';
import { menFor } from '../engine/oratio';
import { player, shortName } from '../engine/util';
import { proofArt, roomOf, shutArt } from './oratioArt';
import { DEFS } from './titleScene';
import { Modal, Portrait } from './common';
import { Clock, gain, Hall, pc100, still, Strokes, Tally, usePhone } from './oratio';
import { lastBy, moveFocus, setBy, typing } from './keys';
import { play } from './sound';
import { store } from './store';

const pct = (x: number) => `${Math.round(x * 100)}%`;
interface Sel { c?: number; on?: number; act?: 'object' | 'listen' }
const Pic = ({ x, shut }: { x?: Proof; shut?: boolean }) => <svg class="cz-pic" viewBox="0 0 60 70" aria-hidden="true" dangerouslySetInnerHTML={{ __html: shut || !x ? shutArt() : proofArt(x.k, x.of) }} />;
/** so many men, or a part of the court where only a few judge */
const men = (o: Oratio, part: number): string => { const n = o.benches.reduce((a, b) => a + b.n, 0), v = n > 10 ? Math.round(part * n) : Math.round(part * 100); return `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}${n > 10 ? (Math.abs(v) === 1 ? ' man' : ' men') : '%'}`; };

export function CourtFloor({ s, o, settle, finish }: { s: GameState; o: Oratio; settle: () => void; finish: (s: GameState, e: Ended | undefined, o?: Oratio, foe?: Person) => void }) {
  const phone = usePhone(), room = useMemo(() => roomOf(o, s.year, phone), [phone, s.year]), foe = foeOf(s, o)!, pc = player(s), mine = o.mine!, his = o.his!;
  const side = s.player.trial?.playerRole === 'prosecutor' ? 'prosecutor' as const : 'defendant' as const;
  const [sel, setSel] = useState<Sel>({}), top = useRef<HTMLDivElement>(null);
  // first what you did is seen, and then what he did
  const [beat, setBeat] = useState<{ at: number; step: 0 | 1 | 2 }>({ at: o.turn, step: 2 }), said = o.said, step = beat.at === o.turn ? beat.step : 2, busy = step < 2;
  useEffect(() => { if (!busy) return; const t = setTimeout(() => setBeat({ at: o.turn, step: (step + 1) as 1 | 2 }), step ? 1250 : 60); return () => clearTimeout(t); }, [step, o.turn]);
  const sank = (i: number) => (said?.sank ?? []).reduce((a, [b, v]) => a + (b === i ? v : 0), 0), late = (i: number) => (said?.hd?.[i] ?? 0) + sank(i);
  const shown: Oratio = { ...o, benches: o.benches.map((b, i) => ({ ...b, x: !said || step === 2 ? b.x : step === 1 ? b.x - late(i) : b.x - late(i) - said.d[i] })) };
  const it = busy ? undefined : o.it, act = (a: Sel): ProofAct | undefined => (a.act ? { do: a.act } : a.c !== undefined ? { do: 'lay', c: a.c } : a.on !== undefined ? { do: 'question', on: a.on } : undefined);
  const now = act(sel), l = now && !refused(s, o, now) ? lookAt(s, o, now) : undefined, blow = it ? hisBlow(s, o) : [];

  const lead = (to: string) => { if (lastBy() !== 'pointer') setTimeout(() => top.current?.querySelector<HTMLElement>(to)?.focus({ preventScroll: true }), 30); };
  const done = (a: ProofAct | undefined) => {
    if (busy || !a || !plead(s, a)) return;
    setSel({}); setBeat({ at: o.turn, step: still() ? 2 : 0 });
    lead('.cz-card:not(:disabled), .cz-deed:not(:disabled)');
    play(s.oratio!.said!.ok ? 'choose' : 'fail'); store.commit();
  };
  const take = (c: number) => { if (busy || mine[c].st) return; if (sel.c === c) { setSel({}); return; } setSel({ c }); lead('.or-next .primary'); };
  /** his proof on the table: broken with what is in your hand, or questioned */
  const touch = (on: number) => { if (busy) return; if (sel.c !== undefined && !refused(s, o, { do: 'answer', c: sel.c, on })) { done({ do: 'answer', c: sel.c, on }); return; } setSel(sel.on === on ? {} : { on }); lead('.or-next .primary'); };
  const deed = (k: 'object' | 'listen') => { if (busy || refused(s, o, { do: k })) return; setSel(sel.act === k ? {} : { act: k }); lead('.or-next .primary'); };
  const leave = () => { const was = structuredClone(o), e = close(s); finish(s, e, was, foe); };
  const live = useRef({ take, deed, touch, leave, hand: held(mine), on: laid(his) }); live.current = { take, deed, touch, leave, hand: held(mine), on: laid(his) };
  useEffect(() => {
    top.current?.closest<HTMLElement>('.modal')?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || document.querySelectorAll('.modal').length > 1) return;
      const a = live.current, i = '123456'.indexOf(e.key);
      if (e.key === 'Escape') { setSel({}); return; }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); moveFocus(e.key === 'ArrowLeft' ? 'left' : 'right'); return; }
      if (e.key.length !== 1) return;
      if (i >= 0) { setBy('keys'); a.take(i); } else if (e.key === '7') { setBy('keys'); a.deed('object'); } else if (e.key === '8') { setBy('keys'); a.deed('listen'); } else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, []);
  // the last word has been said: the benches are seen as they stand, and then they vote
  useEffect(() => { if (!o.over || busy) return; const t = setTimeout(() => live.current.leave(), still() ? 0 : 1100); return () => clearTimeout(t); }, [o.over, busy]);

  const you = said?.me, him = said?.him;
  /** what lies on the table at this moment of the turn; a thing just broken is seen once more, broken */
  const table = (list: Proof[], theirs: boolean) => list.map((x, i) => ({ x, i })).filter(({ x, i }) => {
    const fresh = busy && (theirs ? him : you)?.do === 'lay' && (theirs ? him : you)?.c === i && x.at === o.turn - 1;
    if (x.st === 'laid') return !(theirs ? fresh : fresh && step === 0);
    return x.st === 'broken' && x.at !== undefined && (theirs ? you?.on === i : him?.on === i && !!said?.hok);
  });
  const gone = (x: Proof, theirs: boolean) => x.st === 'broken' && (theirs ? step >= 1 : step === 2);
  const c = you?.c === undefined ? undefined : mine[you.c], line1 = said && you && youDid(you, said.ok, c, you.on === undefined ? undefined : his[you.on], side);
  const line2 = said && him && step === 2 ? didDo(him, said.hok, him.c === undefined ? undefined : his[him.c], him.on === undefined ? undefined : mine[him.on], !!said.stopped) : '';
  const believed = step === 2 && (said?.sank ?? []).some(([, v]) => Math.abs(v) > 0.001);
  const it1 = it && willDo(it, it.c === undefined ? undefined : his[it.c], it.on === undefined ? undefined : mine[it.on]);
  const on = (x: Proof, i: number, theirs: boolean) => {
    const can = theirs && sel.c !== undefined && !refused(s, o, { do: 'answer', c: sel.c, on: i }), dead = gone(x, theirs), worth = Math.abs(sumOf(o, x.d ?? []));
    const body = <><Pic x={x} /><b>{men(o, worth).replace('+', '')}</b><small>{dead ? 'broken' : x.firm ? 'believed' : x.of === 'paper' ? 'writing' : x.of === 'oath' ? 'witness' : 'tears'}</small>{can && <em>{`break: ${men(o, sumOf(o, lookAt(s, o, { do: 'answer', c: sel.c, on: i }).win))}`}</em>}</>;
    const cls = `cz-laid ${dead ? 'dead' : ''} ${x.firm ? 'firm' : ''} ${can ? 'can' : ''} ${theirs && sel.on === i ? 'on' : ''} ${!theirs && it?.on === i ? 'aimed' : ''}`;
    return theirs ? <button key={i} type="button" class={cls} disabled={!!o.over || dead || !!x.firm || busy} aria-label={`His ${PROOF[x.k].short.toLowerCase()}, worth ${men(o, worth).replace('+', '')}`} onClick={() => touch(i)}>{body}</button> : <span key={i} class={cls}>{body}</span>;
  };
  return (
    <Modal size="stage">
      <div class="or cz" ref={top} data-step={step}>
        <svg width="0" height="0" class="cz-defs" aria-hidden="true" dangerouslySetInnerHTML={{ __html: DEFS }} />
        <Tally s={s} o={shown} />
        <Hall s={s} o={shown} room={room} foe={foe} step={2}>
          {o.benches.map((b, i) => {
            const q = room.blocks[i], see = l ? l.win[i] : 0, hit = !l && it ? blow[i] ?? 0 : 0, f = !said || step === 0 ? 0 : step === 1 ? said.d[i] : late(i);
            return (
              <div key={i} class={`or-bench cz-bench ${b.weighs && now?.do === 'lay' && mine[sel.c!]?.of === b.weighs ? 'on' : ''}`} style={{ left: pc100((q.x - q.w / 2) / room.w), width: pc100(q.w / room.w), top: pc100((q.y - q.h) / room.h), height: pc100((q.h + 70) / room.h), paddingTop: pc100((q.h + 6) / room.w) }}>
                <span class="or-lab"><b>{benchName(s, b)}</b><span class="or-n">{q.one ? leaning(shown.benches[i].x) : `${menFor(shown.benches[i])} of ${b.n}`}<i>, {GOES_BY[b.weighs ?? 'oath'].replace(/^go /, q.one ? 'goes ' : 'go ')}</i></span></span>
                {Math.abs(see) > 0.004 && <span class={`cz-see ${see > 0 ? 'up' : 'down'}`}>{gain(b.n, see, q.one)}</span>}
                {hit < -0.004 && <span class="cz-see down">{gain(b.n, hit, q.one)}</span>}
                {Math.abs(f) > 0.004 && <span key={`${o.turn}${step}`} class={`or-fly ${f > 0 ? 'up' : 'down'}`} aria-hidden="true">{gain(b.n, f, q.one)}</span>}
              </div>
            );
          })}
          <div class="cz-table"><div class="cz-half yours" aria-label="Your proofs on the table">{table(mine, false).map(({ x, i }) => on(x, i, false))}</div><div class="cz-half theirs" aria-label="His proofs on the table">{table(his, true).map(({ x, i }) => on(x, i, true))}</div></div>
        </Hall>
        <div class="or-foot cz-foot">
          <div class="or-side">
            <Portrait p={o.advocate && s.people[o.advocate] ? s.people[o.advocate] : pc} s={s} />
            <div><b>{o.advocate && s.people[o.advocate] ? `${shortName(s.people[o.advocate])}, for you` : 'You'}</b>
              <div class="or-voice" role="img" aria-label={`Voice ${o.voice} of ${o.full}`}><span>Voice</span><Strokes n={o.voice} of={o.full} /></div>
              <div class="or-clock"><Clock left={(o.of - o.turn + 1) / o.of} /><span>{o.turn > o.of ? 'The water is out' : o.turn === o.of ? 'Last turn' : `Turn ${o.turn} of ${o.of}`}</span></div>
            </div>
          </div>
          <div class="or-mid">
            <p class="or-tell" aria-live="polite">{said && step >= 1 ? <><span class={said.ok ? 'good' : 'bad'}>{line1}.</span> {line2 && <span>{line2}.</span>}{believed && <i> What has stood is believed.</i>}</> : HELP.map((h) => <span key={h}>{h} </span>)}</p>
            <div class="cz-hand">
              {mine.map((x, i) => { const why = x.st ? '' : refused(s, o, { do: 'lay', c: i }), cost = x.k === 'purse' || x.k === 'advocate' ? lookAt(s, o, { do: 'lay', c: i }).money : x.k === 'calls' ? lookAt(s, o, { do: 'lay', c: i }).influence : 0; return (
                <button key={i} type="button" class={`cz-card ${sel.c === i ? 'on' : ''} ${x.st ? 'used' : ''}`} disabled={!!x.st || !!o.over} aria-pressed={sel.c === i} onClick={() => take(i)}>
                  <kbd class="key">{i + 1}</kbd><Pic x={x} />
                  <span class="cz-name">{PROOF[x.k].name[side]}</span>
                  <span class="cz-use">{x.st ? (x.st === 'broken' && x.at === undefined ? 'came to nothing' : x.st === 'laid' ? 'on the table' : x.st === 'broken' ? 'broken' : 'used') : why || (cost ? `${Math.abs(cost).toLocaleString('en-US')} ${x.k === 'calls' ? 'influence' : 'denarii'}` : BREAKS_WORD[x.of])}</span>
                  {!x.st && x.k !== 'advocate' && <span class="cz-force">{men(o, x.f / 50).replace('+', '').replace(/^(?=.*%$)/, 'worth ')}{x.p < 1 && <>, <i>{pct(x.p)} sure</i></>}</span>}
                </button>); })}
            </div>
            <div class="cz-deeds">
              {(['object', 'listen'] as const).map((k, i) => { const why = refused(s, o, { do: k }), p = k === 'object' && !why && !busy ? ` ${pct(lookAt(s, o, { do: k }).p)}` : ''; return <button key={k} type="button" class={`btn cz-deed ${sel.act === k ? 'on' : ''}`} disabled={!!why || !!o.over} aria-pressed={sel.act === k} onClick={() => deed(k)}><kbd class="key">{i + 7}</kbd><b>{DEED[k]}<em>{p}</em></b><small>{why ?? DEED_FOR[k]}</small></button>; })}
            </div>
            <p class="or-next">
              {now && l ? <><button type="button" class="btn primary" onClick={() => done(now)}>{now.do === 'lay' ? 'Lay it before them' : DEED[now.do as 'object']}</button>
                <span>{now.do === 'object' ? `${pct(l.p)}: he is stopped (${men(o, sumOf(o, blow))})` : now.do === 'listen' ? DEED_FOR.listen : now.do === 'lay' && mine[now.c!].k === 'advocate' ? 'He speaks for you now, voice +2' : `${l.p < 1 ? `${pct(l.p)}: ` : ''}${men(o, sumOf(o, l.win))}${l.p < 1 ? `; else ${men(o, sumOf(o, l.lose))}` : ''}`}{now.do === 'lay' && laid(his).some((j) => !his[j].firm && BREAKS[mine[now.c!].of] === his[j].of) ? ', or press his to break it' : ''}</span></>
                : !o.over && <button type="button" class="linkish" onClick={() => { if (busy) return; if (o.turn === 1) settle(); else { sitDown(s); store.commit(); } }}>{o.turn === 1 ? SETTLE : 'Sit down: let them vote now'}</button>}
            </p>
          </div>
          <div class="or-side or-him">
            <Portrait p={foe} s={s} />
            <div><b>{shortName(foe)}</b>
              {it1 && <p class="or-will">{it1}</p>}
              <div class="cz-holds" role="img" aria-label={`He holds ${held(his).length} more`}><span>He holds</span>{held(his).map((i) => <span key={i} title={his[i].seen ? `${PROOF[his[i].k].short}, ${his[i].f}` : 'You do not know what this is'}><Pic x={his[i]} shut={!his[i].seen} /></span>)}</div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
