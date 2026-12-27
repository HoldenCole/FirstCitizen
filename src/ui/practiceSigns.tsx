// The table of signs (R749): what can be seen of the other side in a battle, drawn as it is drawn there, with its name, what it turned
// out to be in ten times, and what is good against it on the whole. The numbers are the engine's (signa.ts by way of drill.ts), and
// so is the answer: it is weighed over all that the sign can mean.
import { FIGURES } from '../engine/ductus';
import { DOES, NAMES, Shape } from './lineMoves';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { bestFor, meansOf, SAID, showsLine, SIGNS, specimen, tenths, type Signed, type Subject } from '../engine/conquest/drill';
import { goodFor, type Meaning } from '../engine/signa';
import { covered } from './fieldGame';
import { AFLOAT, BEFORE, COMES, FOOT, WALL, WATER } from './foeSigns';
import { moveFocus, typing } from './keys';
import { COLOURS, SignsArt } from './practiceArt';
import type { Move, Obsidio } from '../engine/obsidio';
import { costOf, VERB } from './siegeGame';
import './practice.css';

/** the names of the signs, as they stand over the men */
export const SHORT: Record<Signed, Record<string, string>> = { field: FOOT, out: WALL, in: WALL, sea: WATER };
const WHAT = (k: Signed): Record<string, string> => (k === 'field' ? COMES : k === 'sea' ? AFLOAT : BEFORE);
const FIELD: Record<string, string> = { hold: 'Hold', press: 'Press', give: 'Give ground', wheel: 'Wheel' }, SEA: Record<string, string> = { ram: 'Ram', shear: 'Shear their oars', board: 'Grapple and board', fire: 'Throw fire', back: 'Back water', round: 'Fall on the next' };
export const verbFor = (k: Signed, act: string): string => (k === 'field' ? FIELD[act] : k === 'sea' ? SEA[act] : VERB[act as keyof typeof VERB]) ?? act;
/** a leaf of the wreath: green for a sign well read, bare for one that fooled him */
export { Leaf } from './readMark';
const Shield = () => <svg viewBox="-8 -11 16 22" aria-hidden="true"><path d="M-6.500 -9.500Q0 -11.500 6.500 -9.500V9.500Q0 11.500 -6.500 9.500Z" /><circle r="2.200" /></svg>;
/** Ten men who showed this sign, and what they were about. */
export function Ten({ k, sign, means, now }: { k: Signed; sign: string; means: readonly Meaning[]; now?: string }) {
  const l = tenths(means), w = WHAT(k);
  return <p class="pr-ten" role="img" aria-label={`Of ten times, ${sign}: ${l.map(([a, n]) => `${n} ${w[a]}`).join(', ')}`}><span class="pr-of">Ten times <b>{sign}</b>:</span>{l.map(([a, n]) => <span class={`pr-grp ${now === a ? 'now' : ''}`} key={a}><i>{Array.from({ length: n }, (_, i) => <Shield key={i} />)}</i><small><b>{n}</b> {w[a]}</small></span>)}</p>;
}
const PLACES: [Signed, string][] = [['field', 'On the field'], ['out', 'On their wall'], ['in', 'Before your wall'], ['sea', 'On the water']];
const rows = (k: Signed): string[][] => { const l = [...SIGNS[k]] as string[], n = k === 'sea' ? 5 : 3; const out: string[][] = []; for (let i = 0; i < l.length; i += n) out.push(l.slice(i, i + n)); return out; };
export function Best({ k, sign }: { k: Signed; sign: string }) {
  const [best, good, fits] = useMemo(() => { const o = bestFor(k, sign); /* "good if they wait" stood under a sign that is a wait twice in ten (R848) */ const act = SAID[k][o.act], l = meansOf(k, specimen(k, (k === 'sea' ? [0, 1, 2, 3, 4] : [0, 1, 2]).map((i) => (i === (k === 'sea' ? 2 : 1) ? sign : ''))), k === 'sea' ? 2 : 1), fit = !act || l.reduce((n, [x, v]) => n + (act.includes(x) ? v : 0), 0) >= 0.4; return [o.act, k === 'field' || k === 'sea' ? goodFor(k, o.act) : costOf(specimen(k, ['', sign, '']) as Obsidio, o as Move), fit] as const; }, [k, sign]); return <p class="pr-best"><b>{verbFor(k, best)}</b>{good && fits && <>, {good}</>}</p>;
}
/** the one sign to work on, as it looks */
export const WorkOn = ({ k, sign }: { k: Signed; sign: string }) => { const n = k === 'sea' ? 5 : 3, at = k === 'sea' ? 2 : 1; return <div class="pr-see"><SignsArt k={k} signs={Array.from({ length: n }, (_, i) => (i === at ? sign : ''))} only={at} near /></div>; };
function One({ k, sign, now }: { k: Signed; sign: string; /** it is the one that he asked about */ now?: boolean }) {
  const at = k === 'sea' ? 2 : 1, means = useMemo(() => meansOf(k, specimen(k, (k === 'sea' ? [0, 1, 2, 3, 4] : [0, 1, 2]).map((i) => (i === at ? sign : ''))), at), [k, sign]);
  return <div class={`pr-one ${now ? 'now' : ''}`}><h3>{SHORT[k][sign]}</h3><Ten k={k} sign={SHORT[k][sign]} means={means} /><Best k={k} sign={sign} /></div>;
}
export function SignTable({ first, back, sign, here, moves }: { /** the moves of the whole line stand under the signs of a battle (R783): a life has none */ moves?: boolean; /** what that one can be today */ here?: string; first?: Subject; /** the one that he stands before, in a battle (signAsk.tsx) */ sign?: string; back: () => void }) {
  const [k, setK] = useState<Signed>(first && first !== 'rank' ? first : 'field'), top = useRef<HTMLDivElement>(null), go = useRef(back); go.current = back;
  useEffect(() => { top.current?.querySelector<HTMLElement>('.sel')?.focus({ preventScroll: true }); if (sign) top.current?.querySelector('.pr-one.now')?.scrollIntoView({ block: 'nearest' }); }, []);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (typing(e) || !top.current || covered(top.current)) return; if (e.key !== 'Tab') e.stopImmediatePropagation(); /* what lies under the page hears nothing */ if (e.repeat) return; if (e.key === 'Escape') { e.preventDefault(); go.current(); } else if (e.key.startsWith('Arrow')) { e.preventDefault(); moveFocus(e.key.slice(5).toLowerCase() as 'up'); } else if (/^[1-9]$/.test(e.key)) { e.preventDefault(); const q = PLACES[Number(e.key) - 1]; if (q) setK(q[0]); } }; document.addEventListener('keydown', key, true); return () => document.removeEventListener('keydown', key, true); }, []);
  return <div class="cq cq-choose pr pr-table" style={COLOURS} ref={top}>
    <div class="cq-top"><h1>The signs</h1><span class="pr-places" role="group" aria-label="Where">{PLACES.map(([q, name]) => <button key={q} class={`linkish ${q === k ? 'sel' : ''}`} aria-pressed={q === k} onClick={() => setK(q)}>{name}</button>)}</span><button class="linkish pb-out" data-back onClick={back}>Back</button></div>
    <div class="pr-sheets" key={k}><p class="pr-say">Each sign, and what they did in ten times. <b>In red</b>, the order that is mostly good. {showsLine()}{here && k === first && <span class="pr-here"> <b>{here.split(':')[0]} here:</b>{here.slice(here.indexOf(':') + 1)}</span>}</p>
      {rows(k).map((l) => <section class="pr-sheet" style={{ '--n': k === 'sea' ? 5 : 3 }} key={l.join()}><SignsArt k={k} signs={[...l, ...Array<string>((k === 'sea' ? 5 : 3) - l.length).fill('')]} /><div class="pr-under3">{l.map((q) => <One k={k} sign={q} key={q} now={k === first && q === sign} />)}</div></section>)}
      {moves && k === 'field' && <section class="pr-moves"><h2>Moves of the whole line</h2><p>In a battle of five bodies. Draw one across your men, or press M.</p><ul>{FIGURES.map((f) => <li key={f}><Shape k={f} /><b>{NAMES[f]}</b><span>{DOES[f][0]}. {DOES[f][1]}</span></li>)}</ul></section>}
    </div></div>;
}
