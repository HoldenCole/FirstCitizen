// A battle at sea as it is played (R732): the picture of ui/seaArt.ts, a button on every squadron, and the signals to it. The
// rules are engine/navalia.ts. Nothing here knows of a life: ui/fieldGame.tsx puts it in a window of the game, and the
// Conquest can do the same with a battle of its own.
import { SignAsk } from './signAsk';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { FRESH, giveSignal, laneName, same, signalsFor, signalsLeft, spare, tide, type Navalia, type ShipAct, type Signal, type Squad, type Way, type Wind } from '../engine/navalia';
import type { Went } from './howWent';
import { Mark, SumLine, useSum } from './readMark';
import { Counsel } from './askOfficers';
import { marks, TipLine, useTip } from './coach';
import type { Tip } from '../engine/conquest/school';
import { Board, covered, givesWord, Notes, place, pressed, useTall, type OwnWords } from './fieldGame';
import { seaY } from './seaArt';
import { moves, useShow } from './warPlay';
import { gone, useBed, useHeard, type WarCue } from './warSound';
import { seaBefore, seaPlan, SeaPicture, type Coast, type SeaBefore } from './warSea';
import { whole } from '../engine/conquest/read';
import { byOdds, meansSea, sawSea, seenSea, temperLine, told, whyLine } from './foeSigns';
import { useNews } from './steady';
import { goodFor } from '../engine/signa';
import { Orders, Whom } from './orders';
import { inPlace, seaSlots } from './orderSlots';
import { readSea } from './drawnOrder';
import { Ink } from './ink';
import { typing } from './keys';
import { play } from './sound';

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const WAY: Record<Way, string> = { tall: 'Tall ships, full of men, and slow to turn.', raiders: 'Light ships, quick, with pots of fire in some.', rowers: 'Rowers who have done this since they were boys.', romans: 'Soldiers on every deck, and landsmen at the oars.' };
const DOES: Record<ShipAct, string> = { stand: '', ram: 'ramming', shear: 'at your oars', board: 'boarding', fire: 'throwing fire', back: 'backing', round: 'coming round', cut: 'cutting loose', own: '' };
const WIND: Record<Wind, string> = { ours: 'behind you', theirs: 'in your face', still: 'none' };
const SHORT = ['Shore', 'Left', 'Middle', 'Right', 'Seaward'], LANDLESS = ['Far left', 'Left', 'Middle', 'Right', 'Far right'];
export const verbOf = (n: Navalia, o: Signal): string => o.act === 'ram' ? 'Ram' : o.act === 'shear' ? 'Shear their oars' : o.act === 'board' ? (n.locked[o.lane] ? 'Board them' : 'Grapple and board') : o.act === 'fire' ? 'Throw fire' : o.act === 'back' ? 'Back water' : o.act === 'cut' ? 'Cut loose' : o.act === 'scout' ? 'Send a boat to look' : o.act === 'round' ? (o.to! < o.lane ? 'Fall on the left' : 'Fall on the right') : n.mine[o.lane].up ? 'Second line here' : 'Close the gap';
const stateOf = (n: Navalia, i: number, b: Squad): string => !b.up ? (b.taken ? 'taken' : 'sunk') : n.locked[i] ? 'grappled' : b.oars < 35 ? 'oars broken' : b.hull < 40 ? 'sinking' : b.men < 35 ? 'few men' : b.burning ? 'burning' : '';
/** What it is good for, and what is certain about it: the rest hangs on what they do. */
function costOf(n: Navalia, o: Signal): string {
  const good = goodFor('sea', o.act);
  switch (o.act) {
    case 'board': return n.locked[o.lane] ? `men: your ${Math.round(n.mine[o.lane].men)}, their ${Math.round(n.foe[o.lane].men)}` : n.crow ? 'the bridge holds them' : good!;
    case 'fire': return n.wind === 'theirs' ? 'it blows back on you' : `${n.wind === 'ours' ? 'with the wind' : 'no wind'}, ${n.pots} left`;
    case 'back': return n.shallows && o.lane === 0 && n.mine[0].kind === 'heavy' ? 'rocks behind you' : good!;
    case 'cut': return 'loose, under arrows';
    case 'reserve': return `+${FRESH.hull} hulls, +${FRESH.men} men, once`;
    default: return good ?? '';
  }
}
/** how it stands, when nothing is lost */
const standing = (n: Navalia, odds?: number): string => { if (odds !== undefined) return byOdds(odds); const t = tide(n); return t > 0.6 ? 'You have the better of it.' : t > 0.53 ? 'You are a little ahead.' : t >= 0.47 ? 'It is even.' : t >= 0.4 ? 'They are a little ahead.' : 'They have the better of it.'; };
export const seaEndLine = (n: Navalia): string => n.how === 'dusk' ? (n.over === 'won' ? 'It grows dark, and they row for home.' : 'It grows dark, and the water is theirs.') : n.over === 'won' ? 'What is left of them turns and rows.' : 'What is left of yours turns and rows.';

/** One battle at sea. `turn` carries the signals out (engine/navalia.ts takeTurn) and saves; `done` is what comes after it. */
export function Sea({ n, turn, done, down, coast, own, him, lied, said, odds, open = told(), went, moved, tips }: { /** in Practice: one good order after another, and why (coach.tsx) */ tips?: readonly Tip[];  /** what was done on both sides in the turn that is over (howWent.tsx) */ went?: Went; /** how far the chance went in the turn that is over */ moved?: string; /** the chance that "Settle it" tells of */ odds?: number; /** he has shown what was not so, and was caught at it */ lied?: string; /** the line of the last turn, where it has a cause worth saying (engine/conquest/tale.ts) */ said?: string; /** their next move is shown */ open?: boolean; /** the name of the man on the other side */ him?: string; /** Conquest: the general goes over himself, where he can */ down?: (lane: number) => (() => void) | undefined; n: Navalia; turn: (signals: Signal[]) => void; done: () => void; /** the shore it is fought off */ coast?: Coast; own?: OwnWords }) {
  const sum = useSum(went);
  const tall = useTall(), [low, setLow] = useState(0), p = useMemo(() => seaPlan(tall, low), [tall, low]);
  const [pick, setPick] = useState(2), [given, setGiven] = useState<Signal[]>([]), [beat, setBeat] = useState(0), box = useRef<HTMLDivElement>(null);
  const show = useShow<SeaBefore>(), did = (...acts: Signal['act'][]) => !!show.was && [...show.was.orders, ...show.was.plan].some((o) => acts.includes(o.act)), b = beat ? n.last : undefined, ways = (lane: number) => signalsFor(n, lane).filter((o) => o.act !== 'fire' || given.some((x) => same(x, o)) || spare(n, given.filter((x) => x.lane !== o.lane))), can = ways(pick), slots = seaSlots(n, !!own?.verb, !!down), left = signalsLeft(given) - (own?.one ? 1 : 0), names = own?.names ?? (n.shallows ? SHORT : LANDLESS);
  useBed('sea', coast?.us ?? 'romans', gone(n));
  useHeard(show, { close: () => ['oars'], fight: () => [did('ram', 'round', 'shear') ? 'ram' : 'shoot', ...(did('board') || show.was?.locked.some(Boolean) ? ['clash'] : []), ...(did('fire') ? ['fire'] : [])] as WarCue[] }, coast?.us ?? 'romans', n.over);
  /** an order that another one put out, or that he took back himself with a second press: it used to go without a word (R788) */
  const [undone, setUndone] = useState<string>();
  const tip = useTip(n.over ? undefined : tips, given, n.turn, left, setPick);
  const give = (o: Signal) => { if (n.over) return; const l = given.some((x) => same(x, o)) ? given.filter((x) => !same(x, o)) : own?.one ? [o] : giveSignal(given, o), out = given.find((x) => !l.some((y) => same(x, y)) && (same(x, o) || x.lane !== o.lane)); setUndone(out && `${own?.verb?.(out.act, out.lane) ?? verbOf(n, out)}, ${laneName(n, out.lane)}`); setGiven(l); play('click'); };
  const sound = () => { if (show.skip()) return; if (n.over) { done(); return; } const was = seaBefore(whole(n), given); turn(given); show.begin(was); setGiven([]); setUndone(undefined); setBeat(beat + 1); if (!moves()) play(n.over ? (n.over === 'won' ? 'victory' : 'defeat') : 'battle'); };
  useLayoutEffect(() => { const el = box.current?.querySelector('.fg-board'); if (!el || typeof ResizeObserver === 'undefined') return; const ro = new ResizeObserver(() => { if (el.clientHeight > 40) { const k = el.clientWidth / el.clientHeight; setLow(k > 1 ? Math.round(k * 10) / 10 : 0); } }); ro.observe(el); return () => ro.disconnect(); }, []);
  const act = useRef({ give, sound, can: inPlace(slots, can), pick }); act.current = { give, sound, can: inPlace(slots, can), pick };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || covered(box.current)) return;
      const c = act.current;
      if (/^[1-9]$/.test(e.key) && c.can[Number(e.key) - 1]) { e.preventDefault(); c.give(c.can[Number(e.key) - 1]!); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); const to = Math.max(0, Math.min(4, c.pick + (e.key === 'ArrowLeft' ? -1 : 1))); setPick(to); box.current?.querySelector<HTMLElement>(`[data-lane="${to}"]`)?.focus({ preventScroll: true }); } else if (givesWord(e, c.pick)) { e.preventDefault(); c.sound(); }
    };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [n]);
  const foeDoes = (i: number): string => { const o = n.plan.find((x) => x.lane === i); return n.over ? '' : own?.does?.(i) ?? (!open ? seenSea(n, i) : o ? DOES[o.act as ShipAct] : ''); };
  /** a click on one of theirs asks what he is about: it chooses the squadron before him, and never gives a signal (R744) */
  const at = (i: number) => { if (i !== pick) play('click'); setPick(i); };
  const tagH = tall ? 118 : 158;
  const hit = (i: number, foe: boolean) => ({ ...place(p.cx(i, foe), seaY(p, n, i, foe), p.W, p.H), width: `${(p.bw / p.W) * 100}%`, height: `${((n.locked[i] ? 74 : tagH) / p.H) * 100}%` });
  const art = <SeaPicture p={p} n={n} given={given} show={show} beat={beat} coast={coast} own={own} open={open} />;
  const says = b?.says ?? [], q = (x: Squad) => (x.up ? <><b>{Math.round(x.hull)}</b> hulls, <b>{Math.round(x.men)}</b> men, <b class={x.oars < 35 ? 'bad' : ''}>{Math.round(x.oars)}</b> oars</> : <b>gone</b>);
  const stands = useNews(n.turn, standing(n, odds), odds !== undefined && !n.over && !!beat && said === undefined && !says.length);
  const line = n.over ? own?.end ?? seaEndLine(n) : !beat && n.turn === 1 ? (n.fate === 'lost' ? 'This day cannot be won. Bring your ships off.' : `${own || n.rule ? '' : 'To win: sink or take three of their five, or be the stronger at dark. '}${temperLine(n.mind, him)} ${own?.line ?? (n.crow ? 'Your ships carry the spiked bridge.' : n.foeCrow ? 'Their ships carry a spiked bridge.' : WAY[n.way])}`.trim()) : said ?? (says.length ? `${says.slice(0, 2).join('. ')}.` : stands);
  return (
    <div class="fg-play fg-sea" ref={box}>
      <Board w={p.W} h={p.H} core={tall && low ? p.core : [p.core[0], tall ? 130 : 62, p.core[2], tall ? 740 : 712]} art={art} label="The sea">
        {n.foe.map((x, i) => <button class="fg-at" key={`f${i}`} style={hit(i, true)} disabled={!x.up || !!n.over} onClick={() => at(i)} aria-label={`Theirs, against ${laneName(n, i)}, ${x.kind === 'heavy' ? 'big' : 'light'} ships: ${foeDoes(i) || 'standing'}. Hulls ${Math.round(x.hull)}, men ${Math.round(x.men)}, oars ${Math.round(x.oars)}`}>
          <span class="fg-tag up">{x.up && <i class="fg-heart"><i style={{ width: `${Math.min(100, x.hull)}%` }} /></i>}<b class="does">{foeDoes(i)}</b>{stateOf(n, i, x) && !n.locked[i] && <em> {stateOf(n, i, x)}</em>}</span></button>)}
        {n.mine.map((x, i) => <button class={`fg-at ours ${pick === i ? 'on' : ''}`} key={`m${i}`} data-lane={i} data-first={pick === i ? true : undefined} style={hit(i, false)} disabled={!!n.over} aria-pressed={pick === i} onClick={() => pressed(i, pick, given.length, setPick, sound)} aria-label={`${cap(laneName(n, i))}, ${x.kind === 'heavy' ? 'big' : 'light'} ships${x.who ? `, under ${x.who}` : ''}: hulls ${Math.round(x.hull)}, men ${Math.round(x.men)}, oars ${Math.round(x.oars)}${stateOf(n, i, x) ? `, ${stateOf(n, i, x)}` : ''}`}>
          <span class="fg-tag"><i class="fg-heart"><i style={{ width: `${Math.min(100, x.hull)}%` }} /></i><b>{names[i]}</b><Mark sum={sum} at={i} />{stateOf(n, i, x) && <em> {stateOf(n, i, x)}</em>}{x.who && !tall && <small>{x.who}</small>}</span></button>)}
        <Ink p={p} up={(i) => n.mine[i].up} over={!!n.over} grabs={n.reserve ? [['reserve', p.W / 2, p.ry + 16, 76 * 4, 80]] : []} read={(from, l) => readSea(p, n, from, l, ways, (i, foe) => seaY(p, n, i, foe))} busy={!!show.now} first={n.turn > 1 ? '' : 'Drag from your ships to draw a signal'} start={(i) => { show.skip(); setPick(i); }}
          drawn={({ now }) => { if (n.over || !now) return; setPick(now.lane); setGiven(own?.one ? [now] : giveSignal(given, now)); play('click'); }} words={(o: Signal) => { const c = own?.cost?.(o.act, o.lane) ?? costOf(n, o); return <>{own?.verb?.(o.act, o.lane) ?? verbOf(n, o)}{c && !tall && <small> {c}</small>}</>; }} />
      </Board>
      <div class="fg-foot">
        <p class="fg-line" aria-live="polite">{n.over && !own?.after && <b class="fg-won">{n.over === 'won' ? 'Victory.' : 'Defeat.'} </b>}{line}{n.over && whyLine(n.mind) && <small class="fg-why"> {whyLine(n.mind)}</small>}{moved && !n.over && <small class="fg-reads"> {moved}</small>}{!n.over && <SumLine sum={sum} went={went} names={names} />}</p>
        <div class="fg-verbs" role="group" aria-label={`Signals for ${laneName(n, pick)}`}>
          <div class="fg-me"><span>Wind <b>{WIND[n.wind]}</b>{!n.over && n.next !== n.wind && <>, next turn <b>{WIND[n.next]}</b></>}</span><span>{names[pick]}: {q(n.mine[pick])}</span><span>Theirs: {q(n.foe[pick])}</span></div>
          <TipLine on={!!tips && !n.over && !own?.one} tip={tip} say={tip ? verbOf(n, { lane: tip.at, act: tip.act, to: tip.to } as Signal) : ''} place={tip ? laneName(n, tip.at) : ''} horn="Make the signals" />
          {own?.note && !n.over && <Notes own={own} />}{n.over && own?.after?.note}
          {!n.over && <Whom name={cap(laneName(n, pick))} did={open ? '' : sawSea(n, pick)} means={open ? '' : meansSea(n, pick)} lied={lied} ask={<SignAsk k="sea" sign={n.mind?.sign[pick]} />} none={can.length ? undefined : 'Nobody is left there, and there is no second line.'} />}
          {!n.over && <Orders slots={slots} can={can} tip={(o) => marks(tip, o)} on={(o) => given.some((x) => same(x, o))} give={give} say={(o) => ({ v: own?.verb?.(o.act, o.lane) ?? verbOf(n, o), n: own?.cost?.(o.act, o.lane) ?? costOf(n, o) })}
            down={down?.(pick) ? { v: 'Over the side yourself', n: <>fight there, <i>and be hurt</i></>, go: down(pick)! } : undefined} />}
        </div>
        <div class="fg-go">
          <button class="btn primary fg-trumpet" onClick={sound}>{n.over ? own?.after?.next ?? 'See what it cost' : own?.horn ?? 'Make the signals'}</button>
          {!n.over && !own?.one && !own?.horn && <Counsel k="sea" x={n} set={(l) => { setGiven(l); setUndone(undefined); if (l[0]) setPick(l[0].lane); play('click'); }} say={(o) => `${own?.verb?.(o.act, o.lane) ?? verbOf(n, o)}, ${laneName(n, o.lane)}`} />}
          {!n.over && <span class="fg-left">{undone && <b class="fg-undone">Taken back: {undone}. </b>}{left > 0 ? `${left} signal${left > 1 ? 's' : ''} left` : <>No signals left<span class="fg-next">. One more undoes {own?.verb?.(given[0].act, given[0].lane) ?? verbOf(n, given[0])}, {laneName(n, given[0].lane)}</span></>}</span>}
        </div>
      </div>
    </div>
  );
}
