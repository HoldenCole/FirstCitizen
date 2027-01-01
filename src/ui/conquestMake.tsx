// Conquest: the page where a war of one's own is made (R741). Dice first: one press deals all of it. Then the ages in a row, the
// countries in a row, the two who fight, and the rest in four lines of plain words, of which any that is underlined can be
// pressed for another. The map follows every press. Under it lies the code, by which a friend has the same war.
import { atPace } from '../engine/conquest/usus';
import { GROWTHS, type Growth } from '../engine/usus';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { warOf } from '../data/conquest';
import { beginMade, change, codeOf, dealOne, idOf, isReal, pairsOf, readCode, titleOf, type Factum } from '../engine/conquest/factum';
import { LANDS, landsOf, MADE_AGES } from '../engine/conquest/factumMaps';
import { newConquest, seatOf, toWin } from '../engine/conquest/rules';
import { unpack } from '../engine/conquest/save';
import { other, placeOf, sideOf, type Conquest, type Level, type Who } from '../engine/conquest/state';
import { twistOf } from '../engine/conquest/twists';
import { yearLabel } from '../engine/util';
import { chiefArt } from './conquestArt';
import { colours, Fig, still } from './conquestKit';
import { WarMap } from './conquestMap';
import { moveFocus, typing } from './keys';
import { play } from './sound';
import './conquestMake.css';

/** how fast you learn from them, in the order of GROWTHS */
const TEACH = ['nothing', 'slowly (×½)', 'at the usual pace (×1)', 'fast (×2)', 'very fast (×3)'];
/** the war on the table: it is still there when one comes back to the page */
let table: { f: Factum; me: Who; level: Level; pace?: Growth } | undefined;
const fresh = (): number => Math.floor(Math.random() * 2 ** 31);
const PIPS: Record<number, [number, number][]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
/** Two dice of bone, with rings for eyes, as the Romans had them. */
function Dice({ n }: { n: number }) {
  const one = (v: number, x: number, y: number, r: number) => <g transform={`translate(${x} ${y}) rotate(${r})`}><rect x="-13" y="-13" width="26" height="26" rx="4" fill="var(--cq-wall)" stroke="var(--ink)" stroke-width="1.6" />{PIPS[v].map(([a, b]) => <circle key={`${a}${b}`} cx={a * 7} cy={b * 7} r="2.3" fill="none" stroke="#4a3527" stroke-width="1.7" />)}</g>;
  return <svg class="mk-dice" viewBox="0 0 74 44" aria-hidden="true" focusable="false" key={n}>{one(1 + (n % 6), 19, 23, -9 + (n % 5) * 3)}{one(1 + (Math.floor(n / 7) % 6), 52, 20, 14 - (n % 4) * 5)}</svg>;
}

export function Make({ back, go, two, open }: { back: () => void; go: (c: Conquest) => void; /** the same war for two on this screen (ui/conquestDuo.tsx) */ two?: (f: Factum, me: Who, letter?: boolean) => void; /** a letter: a whole war, as a friend has sent it */ open?: (c: Conquest) => string | undefined }) {
  const [now, setNow] = useState(() => (table ??= { f: dealOne(fresh()), me: 0, level: 'even' })), { f, me, level, pace = 1 } = now, [cast, setCast] = useState(() => f.seed), [typed, setTyped] = useState(''), [said, setSaid] = useState('');
  const put = (x: Partial<typeof now>) => { table = { ...now, ...x }; setNow(table); setSaid(''); play('click'); }, turn = (x: Partial<Factum>) => put({ f: change(f, { ...x, seed: Math.floor(Math.random() * 2 ** 18) }) });
  const w = warOf(idOf(f)), sample = useMemo(() => newConquest(w.id, me, 'even', 1), [w.id, me]), top = useRef<HTMLDivElement>(null), real = isReal(f) && !f.dealt, code = codeOf(f), own = twistOf(sample)?.say;
  useEffect(() => { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }, []);
  useEffect(() => { for (const x of top.current?.querySelectorAll<HTMLElement>('.mk-row .on') ?? []) { const r = x.parentElement!; r.scrollTo?.({ left: x.offsetLeft - r.offsetLeft - r.clientWidth / 2 + x.offsetWidth / 2, behavior: still() ? 'auto' : 'smooth' }); } }, [f.age, f.land]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.defaultPrevented || document.querySelector('.modal') || typing(e)) return; if (e.key === 'Escape') { e.preventDefault(); back(); } else if (e.key.startsWith('Arrow')) { e.preventDefault(); moveFocus(e.key.slice(5).toLowerCase() as 'up'); } else if ((e.key === 'd' || e.key === 'D') && !e.repeat) { e.preventDefault(); live.current(); } }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, []);
  const deal = () => { const n = fresh(); setCast(n); put({ f: dealOne(n) }); }, live = useRef(deal); live.current = deal;
  /** a word that can be pressed for another one */
  const W = ({ of, t, x, name }: { of: readonly string[]; t: number; x: (n: number) => void; name: string }) => <button class="mk-w" aria-label={`${name}: ${of[t]}. Press for ${of[(t + 1) % of.length]}`} onClick={() => x((t + 1) % of.length)}>{of[t]}</button>;
  const read = (t: string) => { setTyped(t); if (t.trim().length > 40) { const c = unpack(t); if (c && open) setSaid(open(c) ?? ''); else setSaid('No war can be read in that letter.'); return; } const n = t.replace(/[^0-9a-z]/gi, '').length; if (n < 11) { setSaid(''); return; } const g = readCode(t); if (g) { put({ f: g }); setCast(g.seed); setTyped(''); setSaid('Your friend\'s war lies on the table.'); play('coin'); } else setSaid('No war has that code. Look at its letters again.'); };
  const copy = () => { const ok = () => setSaid('The code is copied. Send it to a friend.'); if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code).then(ok, () => setSaid(`Write it down: ${code}`)); else setSaid(`Write it down: ${code}`); };
  const he = sideOf(sample, other(me)), goal = placeOf(sample, seatOf(sample, other(me))).name, first = sideOf(sample, f.first as Who).name, many = /^The /.test(first), many2 = pairsOf(f.age) > 1;
  return <div class="cq cq-choose mk" style={colours(w, me)} ref={top} data-code={code}>
    <div class="cq-top"><h1>A war of your own</h1><button class="linkish pb-out" data-back onClick={back}>Back to the wars</button></div>
    <div class="mk-top"><button class="mk-deal" data-first onClick={deal}><Dice n={cast} /><b>Deal me one</b></button>
      <div class="mk-row mk-ages" role="group" aria-label="The age">{MADE_AGES.map((a, i) => <button key={a.year} class={i === f.age ? 'on' : ''} aria-pressed={i === f.age} onClick={() => turn({ age: i, pair: 0 })}><b>{yearLabel(a.year)}</b><span>{a.peoples[a.peoples.length > 2 ? 1 : a.peoples.length - 1].man}</span></button>)}</div></div>
    <div class="mk-map"><WarMap c={sample} quiet /><div class="mk-title" key={code}><h2>{titleOf(f)}</h2><p>{real ? 'As it was' : 'What if'}, {yearLabel(w.year)}</p></div></div>
    <div class="mk-row mk-lands" role="group" aria-label="The country">{landsOf(f.age).map((i) => <button key={i} class={i === f.land ? 'on' : ''} aria-pressed={i === f.land} onClick={() => turn({ land: i })}>{LANDS[i].name}</button>)}</div>
    <div class="mk-foot">
      <div class="mk-sides" role="group" aria-label="Your side">{([0, 1] as const).map((k) => { const s = sideOf(sample, k); return <button key={k} class={`mk-side ${me === k ? 'on' : ''}`} style={{ '--mk': s.colour, '--mk-dark': s.dark }} aria-pressed={me === k} onClick={() => put({ me: k })}><Fig art={chiefArt(sample, k)} w={118} h={150} x={-58} y={-144} /><span><b>{s.name}</b>{!s.general.name.includes(s.name) && <i>{s.general.name}</i>}<em>{me === k ? 'You' : 'The other'}</em></span></button>; })}
        <span class="mk-turn"><button class="mk-w" onClick={() => turn({ flip: 1 - f.flip })}>Change countries</button>{many2 && <button class="mk-w" onClick={() => turn({ pair: (f.pair + 1) % 3 })}>Others of that year</button>}</span></div>
      <div class="mk-say">
        <p><W name="Who begins" of={[sideOf(sample, 0).name, sideOf(sample, 1).name]} t={f.first} x={(n) => turn({ first: n })} /> {many ? 'move' : 'moves'} first. The chests are <W name="The silver" of={['thin', 'fair', 'full']} t={f.silver} x={(n) => turn({ silver: n })} />.</p>
        <p>The towns are <W name="The towns" of={['poor', 'sound', 'rich']} t={f.towns} x={(n) => turn({ towns: n })} />, and <W name="How they stand" of={[LANDS[f.land].real === f.age && !f.flip && !f.pair ? 'stand as they stood' : 'fairly halved', 'dealt by chance']} t={f.dealt} x={(n) => turn({ dealt: n })} />.</p>
        <p><W name="How long" of={['Twelve', 'Eighteen', 'Twenty-four']} t={f.long} x={(n) => turn({ long: n })} /> turns. To win: <W name="What wins" of={[`take ${goal}`, `take ${goal}, and hold ${toWin(sample)} of the ${Object.keys(sample.towns).length} places`, 'take every town']} t={f.win} x={(n) => turn({ win: n })} />.</p>
        <p>You see <W name="What is seen" of={['only what is near', 'everything']} t={f.clear} x={(n) => turn({ clear: n })} />. {he.name} {/^The /.test(he.name) ? 'play' : 'plays'} a <W name="The enemy" of={['weak', 'fair', 'hard']} t={['easy', 'even', 'hard'].indexOf(level)} x={(n) => put({ level: (['easy', 'even', 'hard'] as const)[n] })} /> game. Your battles teach you <W name="Battle experience" of={TEACH} t={Math.max(0, GROWTHS.indexOf(pace))} x={(n) => put({ pace: GROWTHS[n] })} />.</p>
        {own && <p class="mk-own">{own}</p>}
      </div>
      <div class="mk-go"><button class="btn primary cq-go" onClick={() => go(atPace(beginMade(f, me, level), pace))}>To war</button>{two && <span class="mk-two"><button class="btn" onClick={() => two(f, me)}>Two on this screen</button><button class="btn" onClick={() => two(f, me, true)}>Two by letter</button></span>}
        <p class="mk-code"><span>Code</span><b>{code}</b><button class="linkish" onClick={copy}>Copy</button></p>
        <label class="mk-in"><span>From a friend</span><input value={typed} autocomplete="off" spellcheck={false} onInput={(e) => read((e.target as HTMLInputElement).value)} /></label>
        <p class="mk-said" role="status">{said}</p></div>
    </div>
  </div>;
}

