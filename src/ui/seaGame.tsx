// A battle at sea as it is played (R732): the picture of ui/seaArt.ts, a button on every squadron, and the signals to it. The
// rules are engine/navalia.ts. Nothing here knows of a life: ui/fieldGame.tsx puts it in a window of the game, and the
// Conquest can do the same with a battle of its own.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { foresee, FRESH, giveSignal, gripOf, laneName, same, signalsFor, signalsLeft, tide, type Navalia, type ShipAct, type Signal, type Squad, type Way, type Wind } from '../engine/navalia';
import { Board, covered, Notes, place, useTall, type OwnWords } from './fieldGame';
import { blowArt, planOf } from './fieldArt';
import { allLanes, grappleArt, seaY, secondArt, signalsArt, squadArt, waterArt, windArt } from './seaArt';
import { typing } from './keys';
import { play } from './sound';

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const WAY: Record<Way, string> = { tall: 'Tall ships. Break their oars, and they cannot turn.', raiders: 'Light ships. They break oars, and throw fire.', rowers: 'They row better than you, and they ram.', romans: 'They come to grapple and board.' };
const DOES: Record<ShipAct, string> = { stand: '', ram: 'ramming', shear: 'at your oars', board: 'boarding', fire: 'throwing fire', back: 'backing', round: 'coming round', cut: 'cutting loose', own: '' };
const WIND: Record<Wind, string> = { ours: 'behind you', theirs: 'in your face', still: 'none' };
const SHORT = ['Shore', 'Left', 'Middle', 'Right', 'Seaward'], LANDLESS = ['Far left', 'Left', 'Middle', 'Right', 'Far right'];
const verbOf = (n: Navalia, o: Signal): string => o.act === 'ram' ? 'Ram' : o.act === 'shear' ? 'Shear their oars' : o.act === 'board' ? (n.locked[o.lane] ? 'Over the side' : 'Grapple and board') : o.act === 'fire' ? 'Throw fire' : o.act === 'back' ? 'Back water' : o.act === 'cut' ? 'Cut loose' : o.act === 'round' ? (o.to! < o.lane ? 'Fall on the left' : 'Fall on the right') : n.mine[o.lane].up ? 'Second line here' : 'Close the gap';
const stateOf = (n: Navalia, i: number, b: Squad): string => !b.up ? (b.taken ? 'taken' : 'sunk') : n.locked[i] ? 'grappled' : b.oars < 35 ? 'oars broken' : b.hull < 40 ? 'sinking' : b.men < 35 ? 'few men' : b.burning ? 'burning' : '';
function costOf(n: Navalia, given: readonly Signal[], o: Signal): string {
  const x = foresee(n, given, o), both = `they −${x.foe}, you −${x.mine}`;
  switch (o.act) {
    case 'shear': return `their oars −${x.oars}, you −${x.mine}`;
    case 'board': return n.locked[o.lane] ? `their men −${x.men}, you −${x.mine}` : `${gripOf(n, o.lane) >= 0.5 || n.crow ? 'the hooks hold' : 'they slip away'}, their men −${x.men}`;
    case 'fire': return n.wind === 'theirs' ? `it blows back: ${both}` : `${both}; ${n.pots} left`;
    case 'back': return n.shallows && o.lane === 0 && n.mine[0].kind === 'heavy' ? `on to the rocks: you −${x.mine}` : `out of reach: you −${x.mine}`;
    case 'cut': return `you −${x.mine}`;
    case 'reserve': return `+${FRESH.hull} hulls, +${FRESH.men} men, once`;
    default: return both;
  }
}
/** how it stands, when nothing is lost */
const standing = (n: Navalia): string => { const t = tide(n); return t > 0.6 ? 'You have the better of it.' : t > 0.53 ? 'You are a little ahead.' : t >= 0.47 ? 'It is even.' : t >= 0.4 ? 'They are a little ahead.' : 'They have the better of it.'; };
export const seaEndLine = (n: Navalia): string => n.how === 'dusk' ? (n.over === 'won' ? 'It grows dark, and they row for home.' : 'It grows dark, and the water is theirs.') : n.over === 'won' ? 'What is left of them turns and rows.' : 'What is left of yours turns and rows.';

/** One battle at sea. `turn` carries the signals out (engine/navalia.ts takeTurn) and saves; `done` is what comes after it. */
export function Sea({ n, turn, done, down, own }: { /** Conquest: the general goes over himself, where he can */ down?: (lane: number) => (() => void) | undefined; n: Navalia; turn: (signals: Signal[]) => void; done: () => void; own?: OwnWords }) {
  const tall = useTall(), p = useMemo(() => { const q = planOf(5, tall); return tall ? { ...q, fy: 340, my: 610, sy: 196, ry: 790 } : { ...q, fy: 264, my: 508, sy: 126, ry: 664 }; }, [tall]);
  const [pick, setPick] = useState(2), [given, setGiven] = useState<Signal[]>([]), [beat, setBeat] = useState(0), box = useRef<HTMLDivElement>(null);
  const water = useMemo(() => waterArt(p, n.shallows, n.of), [p, n.shallows]), b = beat ? n.last : undefined, can = signalsFor(n, pick), left = signalsLeft(given), names = own?.names ?? (n.shallows ? SHORT : LANDLESS);
  const give = (o: Signal) => { if (n.over) return; setGiven(given.some((x) => same(x, o)) ? given.filter((x) => !same(x, o)) : giveSignal(given, o)); play('click'); };
  const sound = () => { if (n.over) { done(); return; } turn(given); setGiven([]); setBeat(beat + 1); play(n.over ? (n.over === 'won' ? 'victory' : 'defeat') : 'battle'); };
  const act = useRef({ give, sound, can, pick }); act.current = { give, sound, can, pick };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || covered()) return;
      const c = act.current;
      if (/^[1-9]$/.test(e.key) && c.can[Number(e.key) - 1]) { e.preventDefault(); c.give(c.can[Number(e.key) - 1]); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); const to = Math.max(0, Math.min(4, c.pick + (e.key === 'ArrowLeft' ? -1 : 1))); setPick(to); box.current?.querySelector<HTMLElement>(`[data-lane="${to}"]`)?.focus({ preventScroll: true }); } else if (e.key === 'Enter' && !(e.target as HTMLElement | null)?.closest?.('button')) { e.preventDefault(); c.sound(); }
    };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [n]);
  const foeDoes = (i: number): string => { const o = n.plan.find((x) => x.lane === i); return n.over ? '' : own?.does?.(i) ?? (o ? DOES[o.act as ShipAct] : ''); };
  /** a click on one of theirs is a signal to the squadron that is chosen */
  const at = (i: number) => { const o = i === pick ? can.find((x) => x.act === 'ram' || (x.act === 'board' && n.locked[i])) : can.find((x) => x.act === 'round' && x.to === i); if (o) give(o); else setPick(i); };
  const tagH = tall ? 118 : 150;
  const hit = (i: number, foe: boolean) => ({ ...place(p.cx(i, foe), seaY(p, n, i, foe), p.W, p.H), width: `${(p.bw / p.W) * 100}%`, height: `${((n.locked[i] ? 74 : tagH) / p.H) * 100}%` });
  const art = (
    <svg class="fg-svg" viewBox={`0 0 ${p.W} ${p.H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <g dangerouslySetInnerHTML={{ __html: water + (own?.under?.(p) ?? '') + windArt(p, n.wind) + (n.foeReserve ? secondArt(p, true) : '') + (n.reserve ? secondArt(p, false) : '') }} />
      {allLanes.map((i) => <g class="fg-body" key={`f${i}`} style={{ transform: `translate(${p.cx(i, true)}px, ${seaY(p, n, i, true)}px)` }} dangerouslySetInnerHTML={{ __html: squadArt(p, n, i, true) }} />)}
      {allLanes.map((i) => <g class="fg-body" key={`m${i}`} style={{ transform: `translate(${p.cx(i)}px, ${seaY(p, n, i, false)}px)` }} dangerouslySetInnerHTML={{ __html: squadArt(p, n, i, false) }} />)}
      <g dangerouslySetInnerHTML={{ __html: grappleArt(p, n) + (n.over ? '' : signalsArt(p, n, n.plan, 'foe') + signalsArt(p, n, given, 'us')) }} />
      {own?.over && <g dangerouslySetInnerHTML={{ __html: own.over(p, given) }} />}
      {b && <g class="fg-blows" key={beat} dangerouslySetInnerHTML={{ __html: b.mine.map((k, i) => blowArt(p.cx(i), seaY(p, n, i, false) + 12, k, false)).join('') + b.foe.map((k, i) => blowArt(p.cx(i, true), seaY(p, n, i, true) + 12, k, true)).join('') }} />}
    </svg>
  );
  const says = b?.says ?? [], q = (x: Squad) => (x.up ? <><b>{Math.round(x.hull)}</b> hulls, <b>{Math.round(x.men)}</b> men, <b class={x.oars < 35 ? 'bad' : ''}>{Math.round(x.oars)}</b> oars</> : <b>gone</b>);
  const line = n.over ? own?.end ?? seaEndLine(n) : !beat && n.turn === 1 ? (n.fate === 'lost' ? 'This day cannot be won. Bring your ships off.' : own?.line ? own.line : n.crow ? 'Your ships carry the spiked bridge. Close, and board.' : n.foeCrow ? 'They carry a spiked bridge. Do not let them close.' : WAY[n.way]) : says.length ? `${says.slice(0, 2).join('. ')}.` : standing(n);
  return (
    <div class="fg-play fg-sea" ref={box}>
      <Board w={p.W} h={p.H} core={[p.core[0], tall ? 130 : 84, p.core[2], tall ? 740 : 650]} art={art} label="The sea">
        {n.foe.map((x, i) => <button class="fg-at" key={`f${i}`} style={hit(i, true)} disabled={!x.up || !!n.over} onClick={() => at(i)} aria-label={`Theirs, against ${laneName(n, i)}, ${x.kind === 'heavy' ? 'big' : 'light'} ships: ${foeDoes(i) || 'standing'}. Hulls ${Math.round(x.hull)}, men ${Math.round(x.men)}, oars ${Math.round(x.oars)}`}>
          <span class="fg-tag up">{x.up && <i class="fg-heart"><i style={{ width: `${Math.min(100, x.hull)}%` }} /></i>}<b class="does">{foeDoes(i)}</b>{stateOf(n, i, x) && !n.locked[i] && <em> {stateOf(n, i, x)}</em>}</span></button>)}
        {n.mine.map((x, i) => <button class={`fg-at ours ${pick === i ? 'on' : ''}`} key={`m${i}`} data-lane={i} data-first={pick === i ? true : undefined} style={hit(i, false)} disabled={!!n.over} aria-pressed={pick === i} onClick={() => setPick(i)} aria-label={`${cap(laneName(n, i))}, ${x.kind === 'heavy' ? 'big' : 'light'} ships${x.who ? `, under ${x.who}` : ''}: hulls ${Math.round(x.hull)}, men ${Math.round(x.men)}, oars ${Math.round(x.oars)}${stateOf(n, i, x) ? `, ${stateOf(n, i, x)}` : ''}`}>
          <span class="fg-tag"><i class="fg-heart"><i style={{ width: `${Math.min(100, x.hull)}%` }} /></i><b>{names[i]}</b>{stateOf(n, i, x) && <em> {stateOf(n, i, x)}</em>}{x.who && !tall && <small>{x.who}</small>}</span></button>)}
      </Board>
      <div class="fg-foot">
        <p class="fg-line" aria-live="polite">{line}</p>
        <div class="fg-verbs" role="group" aria-label={`Signals for ${laneName(n, pick)}`}>
          <div class="fg-me"><span>Wind <b>{WIND[n.wind]}</b>{!n.over && n.next !== n.wind && <>, next turn <b>{WIND[n.next]}</b></>}</span><span>{names[pick]}: {q(n.mine[pick])}</span><span>Theirs: {q(n.foe[pick])}</span></div>
          {own?.note && !n.over && <Notes own={own} />}
          {!n.over && can.map((o, k) => { const on = given.some((x) => same(x, o)); return <button class={`fg-verb ${on ? 'on' : ''} ${o.act === 'own' ? 'fg-own' : ''}`} key={`${o.act}${o.to ?? ''}`} aria-pressed={on} onClick={() => give(o)}><span class="v"><kbd class="key">{k + 1}</kbd>{own?.verb?.(o.act, o.lane) ?? verbOf(n, o)}</span><span class="n">{own?.cost?.(o.act, o.lane) ?? costOf(n, given, o)}</span></button>; })}
          {!n.over && down?.(pick) && <button class="fg-verb" onClick={down(pick)}><span class="v">Over the side yourself</span><span class="n">fight there, <i>and be hurt</i></span></button>}
          {!n.over && !can.length && <span class="muted">Nobody is left there, and there is no second line.</span>}
        </div>
        <div class="fg-go">
          <button class="btn primary fg-trumpet" onClick={sound}>{n.over ? 'See what it cost' : 'Make the signals'}</button>
          {!n.over && <span class="fg-left">{left > 0 ? `${left} signal${left > 1 ? 's' : ''} left` : <>No signals left<span class="fg-next">. One more undoes {own?.verb?.(given[0].act, given[0].lane) ?? verbOf(n, given[0])}, {laneName(n, given[0].lane)}</span></>}</span>}
        </div>
      </div>
    </div>
  );
}
