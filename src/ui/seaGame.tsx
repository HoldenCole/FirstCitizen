// A battle at sea as it is played (R732): the picture of ui/seaArt.ts, a button on every squadron, and the signals to it. The
// rules are engine/navalia.ts. Nothing here knows of a life: ui/fieldGame.tsx puts it in a window of the game, and the
// Conquest can do the same with a battle of its own.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { FRESH, giveSignal, laneName, same, signalsFor, signalsLeft, tide, type Navalia, type ShipAct, type Signal, type Squad, type Way, type Wind } from '../engine/navalia';
import { Board, covered, givesWord, Notes, ownLast, place, pressed, useTall, type OwnWords } from './fieldGame';
import { seaY } from './seaArt';
import { moves, useShow } from './warPlay';
import { useHeard, type WarCue } from './warSound';
import { seaBefore, seaPlan, SeaPicture, type Coast, type SeaBefore } from './warSea';
import { whole } from '../engine/conquest/read';
import { sawSea, seenSea, temperLine, told, whyLine } from './foeSigns';
import { typing } from './keys';
import { play } from './sound';

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const WAY: Record<Way, string> = { tall: 'Tall ships, full of men, and slow to turn.', raiders: 'Light ships, quick, with pots of fire in some.', rowers: 'Rowers who have done this since they were boys.', romans: 'Soldiers on every deck, and landsmen at the oars.' };
const DOES: Record<ShipAct, string> = { stand: '', ram: 'ramming', shear: 'at your oars', board: 'boarding', fire: 'throwing fire', back: 'backing', round: 'coming round', cut: 'cutting loose', own: '' };
const WIND: Record<Wind, string> = { ours: 'behind you', theirs: 'in your face', still: 'none' };
const SHORT = ['Shore', 'Left', 'Middle', 'Right', 'Seaward'], LANDLESS = ['Far left', 'Left', 'Middle', 'Right', 'Far right'];
const verbOf = (n: Navalia, o: Signal): string => o.act === 'ram' ? 'Ram' : o.act === 'shear' ? 'Shear their oars' : o.act === 'board' ? (n.locked[o.lane] ? 'Over the side' : 'Grapple and board') : o.act === 'fire' ? 'Throw fire' : o.act === 'back' ? 'Back water' : o.act === 'cut' ? 'Cut loose' : o.act === 'scout' ? 'Send a light boat to look' : o.act === 'round' ? (o.to! < o.lane ? 'Fall on the left' : 'Fall on the right') : n.mine[o.lane].up ? 'Second line here' : 'Close the gap';
const stateOf = (n: Navalia, i: number, b: Squad): string => !b.up ? (b.taken ? 'taken' : 'sunk') : n.locked[i] ? 'grappled' : b.oars < 35 ? 'oars broken' : b.hull < 40 ? 'sinking' : b.men < 35 ? 'few men' : b.burning ? 'burning' : '';
/** What it is good for, and what is certain about it: the rest hangs on what they do. */
function costOf(n: Navalia, o: Signal): string {
  switch (o.act) {
    case 'ram': return 'good if they turn or lie still';
    case 'shear': return 'good if slow, bad against a ram';
    case 'board': return n.locked[o.lane] ? `your ${Math.round(n.mine[o.lane].men)} men against their ${Math.round(n.foe[o.lane].men)}` : n.crow ? 'the bridge holds whoever does not back' : 'good if few men, or broken oars';
    case 'fire': return n.wind === 'theirs' ? 'it blows back on you' : `${n.wind === 'ours' ? 'the wind carries it' : 'no wind to carry it'}, ${n.pots} left`;
    case 'back': return n.shallows && o.lane === 0 && n.mine[0].kind === 'heavy' ? 'good against a ram, but on to the rocks' : 'good against a ram';
    case 'round': return 'good if they are busy, front open';
    case 'scout': return 'their signs plain for two turns';
    case 'cut': return 'the hooks are off, and they shoot after you';
    case 'reserve': return `+${FRESH.hull} hulls, +${FRESH.men} men, once`;
    default: return '';
  }
}
/** how it stands, when nothing is lost */
const standing = (n: Navalia): string => { const t = tide(n); return t > 0.6 ? 'You have the better of it.' : t > 0.53 ? 'You are a little ahead.' : t >= 0.47 ? 'It is even.' : t >= 0.4 ? 'They are a little ahead.' : 'They have the better of it.'; };
export const seaEndLine = (n: Navalia): string => n.how === 'dusk' ? (n.over === 'won' ? 'It grows dark, and they row for home.' : 'It grows dark, and the water is theirs.') : n.over === 'won' ? 'What is left of them turns and rows.' : 'What is left of yours turns and rows.';

/** One battle at sea. `turn` carries the signals out (engine/navalia.ts takeTurn) and saves; `done` is what comes after it. */
export function Sea({ n, turn, done, down, coast, own, him, open = told() }: { /** their next move is shown */ open?: boolean; /** the name of the man on the other side */ him?: string; /** Conquest: the general goes over himself, where he can */ down?: (lane: number) => (() => void) | undefined; n: Navalia; turn: (signals: Signal[]) => void; done: () => void; /** the shore it is fought off */ coast?: Coast; own?: OwnWords }) {
  const tall = useTall(), p = useMemo(() => seaPlan(tall), [tall]);
  const [pick, setPick] = useState(2), [given, setGiven] = useState<Signal[]>([]), [beat, setBeat] = useState(0), box = useRef<HTMLDivElement>(null);
  const show = useShow<SeaBefore>(), did = (...acts: Signal['act'][]) => !!show.was && [...show.was.orders, ...show.was.plan].some((o) => acts.includes(o.act)), b = beat ? n.last : undefined, can = ownLast(signalsFor(n, pick)), left = signalsLeft(given), names = own?.names ?? (n.shallows ? SHORT : LANDLESS);
  useHeard(show, { close: () => ['oars'], fight: () => [did('ram', 'round', 'shear') ? 'ram' : 'shoot', ...(did('board') || show.was?.locked.some(Boolean) ? ['clash'] : []), ...(did('fire') ? ['fire'] : [])] as WarCue[] }, coast?.us ?? 'romans', n.over);
  const give = (o: Signal) => { if (n.over) return; setGiven(given.some((x) => same(x, o)) ? given.filter((x) => !same(x, o)) : giveSignal(given, o)); play('click'); };
  const sound = () => { if (show.skip()) return; if (n.over) { done(); return; } const was = seaBefore(whole(n), given); turn(given); show.begin(was); setGiven([]); setBeat(beat + 1); if (!moves()) play(n.over ? (n.over === 'won' ? 'victory' : 'defeat') : 'battle'); };
  const act = useRef({ give, sound, can, pick }); act.current = { give, sound, can, pick };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || covered()) return;
      const c = act.current;
      if (/^[1-9]$/.test(e.key) && c.can[Number(e.key) - 1]) { e.preventDefault(); c.give(c.can[Number(e.key) - 1]); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); const to = Math.max(0, Math.min(4, c.pick + (e.key === 'ArrowLeft' ? -1 : 1))); setPick(to); box.current?.querySelector<HTMLElement>(`[data-lane="${to}"]`)?.focus({ preventScroll: true }); } else if (givesWord(e, c.pick)) { e.preventDefault(); c.sound(); }
    };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [n]);
  const foeDoes = (i: number): string => { const o = n.plan.find((x) => x.lane === i); return n.over ? '' : own?.does?.(i) ?? (!open ? seenSea(n, i) : o ? DOES[o.act as ShipAct] : ''); };
  /** a click on one of theirs is a signal to the squadron that is chosen */
  const at = (i: number) => { const o = i === pick ? can.find((x) => x.act === 'ram' || (x.act === 'board' && n.locked[i])) : can.find((x) => x.act === 'round' && x.to === i); if (o) give(o); else setPick(i); };
  const tagH = tall ? 118 : 158;
  const hit = (i: number, foe: boolean) => ({ ...place(p.cx(i, foe), seaY(p, n, i, foe), p.W, p.H), width: `${(p.bw / p.W) * 100}%`, height: `${((n.locked[i] ? 74 : tagH) / p.H) * 100}%` });
  const art = <SeaPicture p={p} n={n} given={given} show={show} beat={beat} coast={coast} own={own} open={open} />;
  const says = b?.says ?? [], q = (x: Squad) => (x.up ? <><b>{Math.round(x.hull)}</b> hulls, <b>{Math.round(x.men)}</b> men, <b class={x.oars < 35 ? 'bad' : ''}>{Math.round(x.oars)}</b> oars</> : <b>gone</b>);
  const line = n.over ? own?.end ?? seaEndLine(n) : !beat && n.turn === 1 ? (n.fate === 'lost' ? 'This day cannot be won. Bring your ships off.' : `${temperLine(n.mind, him)} ${own?.line ?? (n.crow ? 'Your ships carry the spiked bridge.' : n.foeCrow ? 'Their ships carry a spiked bridge.' : WAY[n.way])}`.trim()) : says.length ? `${says.slice(0, 2).join('. ')}.` : standing(n);
  return (
    <div class="fg-play fg-sea" ref={box}>
      <Board w={p.W} h={p.H} core={[p.core[0], tall ? 130 : 62, p.core[2], tall ? 740 : 712]} art={art} label="The sea">
        {n.foe.map((x, i) => <button class="fg-at" key={`f${i}`} style={hit(i, true)} disabled={!x.up || !!n.over} onClick={() => at(i)} aria-label={`Theirs, against ${laneName(n, i)}, ${x.kind === 'heavy' ? 'big' : 'light'} ships: ${foeDoes(i) || 'standing'}. Hulls ${Math.round(x.hull)}, men ${Math.round(x.men)}, oars ${Math.round(x.oars)}`}>
          <span class="fg-tag up">{x.up && <i class="fg-heart"><i style={{ width: `${Math.min(100, x.hull)}%` }} /></i>}<b class="does">{foeDoes(i)}</b>{stateOf(n, i, x) && !n.locked[i] && <em> {stateOf(n, i, x)}</em>}</span></button>)}
        {n.mine.map((x, i) => <button class={`fg-at ours ${pick === i ? 'on' : ''}`} key={`m${i}`} data-lane={i} data-first={pick === i ? true : undefined} style={hit(i, false)} disabled={!!n.over} aria-pressed={pick === i} onClick={() => pressed(i, pick, given.length, setPick, sound)} aria-label={`${cap(laneName(n, i))}, ${x.kind === 'heavy' ? 'big' : 'light'} ships${x.who ? `, under ${x.who}` : ''}: hulls ${Math.round(x.hull)}, men ${Math.round(x.men)}, oars ${Math.round(x.oars)}${stateOf(n, i, x) ? `, ${stateOf(n, i, x)}` : ''}`}>
          <span class="fg-tag"><i class="fg-heart"><i style={{ width: `${Math.min(100, x.hull)}%` }} /></i><b>{names[i]}</b>{stateOf(n, i, x) && <em> {stateOf(n, i, x)}</em>}{x.who && !tall && <small>{x.who}</small>}</span></button>)}
      </Board>
      <div class="fg-foot">
        <p class="fg-line" aria-live="polite">{line}{n.over && whyLine(n.mind) && <small class="fg-why"> {whyLine(n.mind)}</small>}</p>
        <div class="fg-verbs" role="group" aria-label={`Signals for ${laneName(n, pick)}`}>
          <div class="fg-me"><span>Wind <b>{WIND[n.wind]}</b>{!n.over && n.next !== n.wind && <>, next turn <b>{WIND[n.next]}</b></>}</span><span>{names[pick]}: {q(n.mine[pick])}</span><span>Theirs: {q(n.foe[pick])}</span></div>
          {own?.note && !n.over && <Notes own={own} />}
          {!n.over && !open && sawSea(n, pick) && <b class="fg-whom">{cap(laneName(n, pick))}<small> {sawSea(n, pick)}</small></b>}
          {!n.over && can.map((o, k) => { const on = given.some((x) => same(x, o)); return <button class={`fg-verb ${on ? 'on' : ''} ${o.act === 'own' ? 'fg-own' : ''}`} key={`${o.act}${o.to ?? ''}`} aria-pressed={on} onClick={() => give(o)}><span class="v"><kbd class="key">{k + 1}</kbd>{own?.verb?.(o.act, o.lane) ?? verbOf(n, o)}</span><span class="n">{own?.cost?.(o.act, o.lane) ?? costOf(n, o)}</span></button>; })}
          {!n.over && down?.(pick) && <button class="fg-verb" onClick={down(pick)}><span class="v">Over the side yourself</span><span class="n">fight there, <i>and be hurt</i></span></button>}
          {!n.over && !can.length && <span class="muted">Nobody is left there, and there is no second line.</span>}
        </div>
        <div class="fg-go">
          <button class="btn primary fg-trumpet" onClick={sound}>{n.over ? 'See what it cost' : own?.horn ?? 'Make the signals'}</button>
          {!n.over && <span class="fg-left">{left > 0 ? `${left} signal${left > 1 ? 's' : ''} left` : <>No signals left<span class="fg-next">. One more undoes {own?.verb?.(given[0].act, given[0].lane) ?? verbOf(n, given[0])}, {laneName(n, given[0].lane)}</span></>}</span>}
        </div>
      </div>
    </div>
  );
}
