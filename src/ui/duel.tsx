// Single combat (R786, engine/conquest/duel.ts): two men between two armies. Each turn he shows something, and you choose;
// both move at once, and for a moment the picture holds what came of it. What a sign mostly is can be asked; what this man is
// like cannot. Used before a battle in Conquest (conquestFight.tsx) and by itself in Practice (practice.tsx).
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { ANSWER, MINE, nearEnd, odds, OFTEN, SEEN, SIGNS, tipFor, verdict, WAS, type Certamen, type Mine } from '../engine/conquest/duel';
import type { StageView } from '../engine/stage';
import { duelArt, duelHeads } from './duelArt';
import { pct } from './conquestKit';
import { covered, Board, place, useTall } from './fieldGame';
import { typing } from './keys';
import { rankBack, RANK } from './rankArt';
import { play } from './sound';
import './duel.css';

const DO: Record<Mine, string> = { guard: 'Shield up', high: 'Strike high', low: 'Strike low', shove: 'Shove', back: 'Step back' };
/** what he did, before what the other one did: the line began with the other man, and nobody could tell which of them was meant (R883) */
const DID: Record<Mine, string> = { guard: 'You keep your shield up', high: 'You strike high', low: 'You strike low', shove: 'You shove him', back: 'You step back' };
const tell = (d: Certamen): string => { const [his = '', ...rest] = d.says; return d.over === 'fled' || !d.last ? `${his}.` : `${DID[d.last]}, and ${his.replace(/^He/, 'he')}${rest.length ? `: ${rest.join(', ')}` : ''}.`; };
const BREATH = ['none', 'short', 'fair', 'good', 'full'];
const Wounds = ({ n, who }: { n: number; who: string }) => <span class="vv-hp" aria-label={`${who}: ${n} of 3 left`}>{[0, 1, 2].map((i) => <i key={i} class={i < n ? 'has' : ''} />)}</span>;

/** the strokes beside a name are the wounds that he can still take */
const stands = (n: number, me = false): string => (n > 0 ? `${me ? 'you fall' : 'he falls'} at ${n === 1 ? 'the next wound' : `${n === 2 ? 'two' : 'three'} wounds`}, ` : '');

export function Duel({ d, v, me = 'You', send, end, asks = true, tips }: { /** in Practice: one good thing to do, each turn, and why */ tips?: boolean; d: Certamen; v: StageView; me?: string; send: (m: Mine) => void; /** what stands there when it is over */ end: ComponentChildren; asks?: boolean }) {
  const [beat, setBeat] = useState<Mine>(), [help, setHelp] = useState(false), tall = useTall('(max-aspect-ratio: 1/1), (max-height: 520px)'), box = useRef<HTMLDivElement>(null), wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const back = useMemo(() => rankBack(v, 'dl'), [v]), front = duelArt(v, d, 'dl', beat);
  const act = (m: Mine) => { if (d.over) return; clearTimeout(wait.current); send(m); play(d.over === 'won' ? 'victory' : d.over === 'lost' ? 'defeat' : d.hit.me ? 'bad' : d.hit.he ? 'battle' : 'click'); setBeat(m); wait.current = setTimeout(() => setBeat(undefined), 1300); };
  useEffect(() => () => clearTimeout(wait.current), []);
  const ref = useRef(act); ref.current = act;
  useEffect(() => { const key = (e: KeyboardEvent) => { if (typing(e) || e.repeat || covered(box.current)) return; const m = /^[1-5]$/.test(e.key) ? MINE[Number(e.key) - 1] : undefined; if (m) { e.preventDefault(); ref.current(m); } }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, []);
  useEffect(() => { if (d.over) box.current?.querySelector<HTMLElement>('.vv-end [data-first], .vv-end button')?.focus({ preventScroll: true }); }, [d.over]);
  const said = d.says.length ? tell(d) : `To win: wound him three times, before he does it to you. He shows something before he moves, and mostly it is true.`;
  const tip = tips && !beat ? tipFor(d) : undefined, at = duelHeads(d, beat), /* breast to breast: his name stands over yours */ hisY = at.he.x - at.me.x < 190 ? Math.min(at.he.y, at.me.y - 62) : at.he.y, took = (n?: number): string => (n ? n > 1 ? 'hit hard' : 'hit' : ''), struck = beat === 'high' || beat === 'low', threw = d.did === 'high' || d.did === 'low' || d.did === 'rush';
  const mine = !beat ? '' : d.hit.me ? took(d.hit.me) : d.me.off ? 'off your feet' : threw ? beat === 'guard' ? 'blow stopped' : 'he misses' : '', his = !beat ? '' : d.hit.he ? took(d.hit.he) : d.he.off ? 'off his feet' : struck ? d.did === 'cover' ? 'blow stopped' : 'you miss' : '';
  const names = <><b class="fg-who you" style={place(at.me.x, at.me.y, RANK.W, RANK.H)}>{me}{mine && <i class={d.hit.me ? 'bad' : ''}>{mine}</i>}</b><b class="fg-who vv-his" style={place(at.he.x, hisY, RANK.W, RANK.H)}>{!d.over && !beat && <span class="vv-sign">{SEEN[d.sign]}</span>}{d.name}{his && <i class={d.hit.he || d.he.off ? 'bad' : ''}>{his}</i>}</b></>;
  return <div class="fg-play fg-rank vv" ref={box} data-over={d.over} data-beat={beat ? 'yes' : undefined}>
    <Board w={RANK.W} h={RANK.H} core={tall ? [560, 210, 480, 400] : [430, 190, 740, 430]} label="The two of you, between the armies" art={<><div class="fg-back" dangerouslySetInnerHTML={{ __html: back }} /><div class="fg-front" key={`${d.turn}${beat ?? ''}${d.over ?? ''}`} dangerouslySetInnerHTML={{ __html: front }} /></>}>{names}</Board>
    <div class="fg-foot">
      <div class="vv-two"><p><b>{me}</b><Wounds n={d.me.hp} who={me} /><span>{stands(d.me.hp, true)}breath <b class={d.me.breath < 2 ? 'bad' : ''}>{BREATH[d.me.breath]}</b>{d.me.off && !d.over && <em>, off your feet</em>}</span></p><p><b>{d.name}</b><Wounds n={d.he.hp} who={d.name} /><span>{stands(d.he.hp)}breath <b>{BREATH[d.he.breath]}</b>{d.he.off && !d.over && <em>, off his feet</em>}</span></p></div>
      <p class="fg-line" aria-live="polite">{said}{d.over ? <b class="vv-who"> {verdict(d).join(' ')}</b> : nearEnd(d) && <span class="vv-was"> {nearEnd(d)}</span>}{d.over && d.over !== 'fled' && <span class="vv-was"> {WAS[d.nature]}.</span>}</p>
      {tips && !d.over && <p class="fg-tip" role="status">{tip ? <><b>Do this now: {DO[tip.act].toLowerCase()}.</b> {tip.line}.</> : '\u00a0'}</p>}
      {d.over ? <div class="vv-end">{end}</div> : <div class="fg-verbs" role="group" aria-label="What you can do">{MINE.map((m, i) => { const o = odds(d, m), out = m === 'back' && d.room <= 0; return <button key={m} class={`fg-verb ${tip?.act === m ? 'tip' : ''}`} data-act={m} data-first={i ? undefined : true} onClick={() => act(m)}><span class="v"><kbd class="key">{i + 1}</kbd>{out ? 'Back to your men' : DO[m]}</span><span class="n">{out ? 'it is over, and they all see it' : <>{m === 'back' ? `${d.room} ${d.room === 1 ? 'step' : 'steps'} left, ` : m === 'guard' ? 'gives you breath, ' : <><b>{pct(o.hit || o.push)}</b>{m === 'shove' ? ' he falls, ' : d.he.off && m === 'high' ? ' to wound him twice, ' : ' to hit, '}</>}{`you are hit ${pct(o.hurt)}`}</>}</span></button>; })}</div>}
      {asks && !d.over && <button class="linkish vv-ask" aria-expanded={help} onClick={() => setHelp((x) => !x)}>What do his signs mean?</button>}
      {help && !d.over && <p class="vv-help">{SIGNS.map((s) => <span key={s}><b>{SEEN[s]}</b>: {OFTEN[s]}. {DO[ANSWER[s]]}.</span>)}<span>Some men lie more than others. Whatever you do over and over, he learns.</span></p>}
    </div>
  </div>;
}
