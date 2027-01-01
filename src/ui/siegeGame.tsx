// A siege as it is played (R732): the picture of ui/siegeArt.ts, a button on every place of the wall, and the orders for it.
// The rules are engine/obsidio.ts. Nothing here knows of a life: ui/fieldGame.tsx puts it in a window of the game, and the
// Conquest can do the same with a siege of its own.
import { SignAsk } from './signAsk';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { BREACH, cornFor, FEW, giveMove, isReady, movesFor, movesLeft, nameOf, readyIn, ringFull, rounds, same, SPARED, seesMine, tide, treatOdds, watched, yieldOdds, type InAct, type Move, type Obsidio, type OutAct, type Way, type Work } from '../engine/obsidio';
import type { Pugna } from '../engine/pugna';
import type { Went } from './howWent';
import { Mark, SumLine, useSum } from './readMark';
import { Counsel } from './askOfficers';
import { marks, TipLine, useTip } from './coach';
import type { Tip } from '../engine/conquest/school';
import { Board, covered, givesWord, Notes, place, pressed, useTall, type OwnWords } from './fieldGame';
import { planOf } from './fieldArt';
import { readWall } from './drawnOrder';
import { Ink } from './ink';
import { groundOf, isCamp } from './siegeArt';
import type { Horizon } from './warField';
import { moves, useShow } from './warPlay';
import { gone, useBed, useHeard, type WarCue } from './warSound';
import { layOf, siegeBefore, SiegePicture, type SiegeBefore } from './warSiege';
import { whole } from '../engine/conquest/read';
import { byOdds, meansWall, sawWall, seenWall, temperLine, told, whyLine } from './foeSigns';
import { useNews } from './steady';
import { goodFor } from '../engine/signa';
import { Orders, Whom, type Route } from './orders';
import { abide, abideSays, canAbide } from '../engine/conquest/abide';
import { inPlace, wallSlots } from './orderSlots';
import { typing } from './keys';
import { play } from './sound';

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const WAY: Record<Way, string> = {
  bold: 'A proud people, and small doors in the wall.', stubborn: 'Masons and old soldiers, and time to spare.', cunning: 'Pitch, engines, and clever men behind the wall.', many: 'The wall is full of men, and they eat.',
  romans: 'They have spades, engines and patience.', host: 'More men than anybody has counted.', punic: 'Hired men, and engineers from Sicily.',
};
const DOES: Record<OutAct | InAct, string> = { ram: 'bringing up a ram', tower: 'building a tower', mine: 'digging', shoot: 'shooting here', guard: 'on guard', storm: 'coming over', ring: 'digging the ring', herald: '', sally: 'coming out', fire: 'throwing fire', counter: 'digging back', mend: 'building it up', man: 'crowding here', ration: 'cutting the bread', treat: '', scout: '', own: '' };
export const VERB: Record<OutAct | InAct, string> = { ram: 'Bring up a ram', tower: 'Build a tower', mine: 'Dig a mine', shoot: 'Shoot at the wall', guard: 'Stand guard', storm: 'Storm it', ring: 'Dig the ring', herald: 'Offer terms', sally: 'Sally out', fire: 'Throw fire', counter: 'Dig to the mine', mend: 'Mend the wall', man: 'Send men here', ration: 'Cut the bread', treat: 'Ask for a truce', scout: 'Send a spy', own: '' };
const WORK: Record<Work, string> = { ram: 'ram', tower: 'tower', mine: 'mine' };

/** What it is good for, and what is certain about it: the rest hangs on what they do. */
export function costOf(o: Obsidio, m: Move): string {
  const good = goodFor('siege', m.act);
  switch (m.act) {
    case 'ram': return `at the wall in ${rounds(readyIn(o, 'ram'))}`;
    case 'tower': return `men cross in ${rounds(readyIn(o, 'tower'))}`;
    case 'mine': return `wall down in ${rounds(readyIn(o, 'mine'))}`;
    case 'storm': return o.posts[m.at].wall <= BREACH ? 'open, if few stand in it' : good!;
    case 'ring': { const less = cornFor(o) - cornFor(o, o.ring + 1); return less > 0 ? `their corn −${rounds(less)}` : 'less corn gets in to them'; }
    case 'herald': return `they open the gate ${pct(yieldOdds(o))}`;
    case 'sally': return o.posts[m.at].men < FEW ? 'too few men are there' : 'good if nobody guards';
    case 'fire': return o.posts[m.at].men < FEW ? 'too few men are there' : 'good if nobody shoots';
    case 'ration': { const more = cornFor({ ...o, food: o.food + SPARED }) - cornFor(o); return `${more > 0 ? `corn +${rounds(more)}` : 'little more corn'}, heart −4`; }
    case 'treat': return `${pct(treatOdds(o))}: a round of peace`;
    default: return good ?? '';
  }
}
/** The three ways into a town, and what keeps your men alive on each (R796). The numbers are of the place that is chosen. */
const waysIn = (o: Obsidio, at: number): Route[] => { const p = o.posts[at], h = Math.round(p.wall); return [
  { head: at === 1 ? 'Break the gate' : 'Break the wall', now: h <= BREACH ? 'open' : `${h}, open at ${BREACH}`, acts: ['ram', 'mine'] }, { head: 'Climb it', now: `${Math.min(100, Math.round(p.men))} men on it`, acts: ['tower', 'storm'] },
  { head: 'Starve them', now: o.food <= 0 ? 'their corn is gone' : undefined, acts: ['ring', 'herald'] }, { head: 'Cover your men', acts: ['shoot', 'guard'] }]; };
/** how it stands, when nothing has happened that is worth a line */
const standing = (o: Obsidio, odds?: number): string => { if (odds !== undefined) return byOdds(odds); const t = tide(o); return t > 0.66 ? 'You have the better of it.' : t > 0.55 ? 'It goes your way, slowly.' : t >= 0.45 ? 'It could go either way.' : t >= 0.34 ? 'They are a little ahead.' : 'They have the better of it.'; };
/** By which way they came: in Conquest a gate is a gate, and a breach a breach (R744). */
const wayIn = (o: Obsidio): string => { const i = o.from ? o.posts.findIndex((p) => p.men <= 0 && p.wall <= BREACH) : -1; return i < 0 ? 'over the wall' : i === 1 ? 'in, through the gate' : `in at ${nameOf(o, i)}, over the fallen stones`; };
export const endLine = (o: Obsidio): string => {
  const won = o.over === 'won', out = o.side === 'out';
  switch (o.how) {
    case 'stormed': return `${won ? 'Your men' : 'They'} are ${wayIn(o)}.`;
    case 'terms': return 'The gate is opened to your herald.';
    case 'yielded': return won ? 'They have no heart left, and open the gate.' : 'Your men have no heart left, and open the gate.';
    case 'broke': return won ? 'They burn their camp and go.' : 'Your army has had enough, and marches away.';
    default: return out ? 'Your corn is gone, and you must march.' : 'Help is in sight. They strike their tents.';
  }
};

/** One siege. `turn` carries the orders out (engine/obsidio.ts takeTurn) and saves; `done` is what comes after it. */
export function Siege({ o, look, turn, done, down, name, far, own, him, lied, said, waits, odds, open = told(), went, moved, tips }: { /** in Practice: one good order after another, and why (coach.tsx) */ tips?: readonly Tip[];  /** what was done on both sides in the turn that is over (howWent.tsx) */ went?: Went; /** how far the chance went in the turn that is over */ moved?: string; /** the chance that "Settle it" tells of */ odds?: number; /** he has shown what was not so, and was caught at it */ lied?: string; /** the line of the last turn, where it has a cause worth saying (engine/conquest/tale.ts) */ said?: string; /** one press waits on until something happens (engine/conquest/abide.ts) */ waits?: boolean; /** their next move is shown */ open?: boolean; /** the name of the man on the other side */ him?: string; /** Conquest: the general goes there himself, where he can */ down?: (at: number) => (() => void) | undefined; o: Obsidio; look: Pugna['look']; turn: (moves: Move[]) => void; done: () => void; /** the town's name, by which its walls are known */ name?: string; far?: Horizon; own?: OwnWords }) {
  const sum = useSum(went);
  const tall = useTall(), out = o.side === 'out', p = useMemo(() => planOf(3, tall), [tall]), g = useMemo(() => groundOf(p, tall), [p]);
  const [pick, setPick] = useState(1), [given, setGiven] = useState<Move[]>([]), [beat, setBeat] = useState(0), camp = isCamp(o, look), box = useRef<HTMLDivElement>(null);
  const b = beat ? o.last : undefined, show = useShow<SiegeBefore>(), L = layOf(g, out);
  const did = (...acts: Move['act'][]) => !!show.was && [...show.was.given, ...show.was.o.plan].some((m) => acts.includes(m.act)), fell = () => !!show.was && o.posts.some((x, i) => x.wall < BREACH && show.was!.o.posts[i].wall >= BREACH);
  useBed('siege', look.us ?? 'romans', gone(o));
  useHeard(show, { close: () => (did('storm', 'sally') ? ['march', 'call'] : ['march']), fight: () => [...(did('storm', 'sally') ? ['clash'] : did('shoot') ? ['shoot'] : []), ...(did('ram') ? ['ram'] : []), ...(did('fire') ? ['fire'] : [])] as WarCue[], bleed: () => (fell() ? ['wall'] : []) }, look.us ?? 'romans', o.over);
  const can = movesFor(o, pick), slots = wallSlots(o, !!own?.verb, !!down), left = movesLeft(given) - (own?.one ? 1 : 0);
  /** an order that another one put out, or that he took back himself with a second press: it used to go without a word (R788) */
  const [undone, setUndone] = useState<string>();
  const tip = useTip(o.over ? undefined : tips, given, o.turn, left, setPick);
  const give = (m: Move) => { if (o.over) return; const l = given.some((x) => same(x, m)) ? given.filter((x) => !same(x, m)) : own?.one ? [m] : giveMove(given, m), out = given.find((x) => !l.some((y) => same(x, y))); setUndone(out && orderName(out)); setGiven(l); play('click'); };
  const sound = () => { if (show.skip()) return; if (o.over) { done(); return; } const was = siegeBefore(whole(o), given); turn(given); setGiven([]); setUndone(undefined); setBeat(beat + 1); show.begin(was); if (!moves()) play(o.over ? (o.over === 'won' ? 'victory' : 'defeat') : 'battle'); };
  const [waited, setWaited] = useState<{ on: number; t: string }>(), waitOn = () => { if (show.skip()) return; let was = siegeBefore(whole(o), []); const x = abide(o, (m) => { was = siegeBefore(whole(o), m); turn(m); }); setWaited({ on: o.turn, t: abideSays(x) }); setGiven([]); setBeat(beat + 1); show.begin(was); if (!moves()) play(o.over ? (o.over === 'won' ? 'victory' : 'defeat') : 'battle'); };
  const act = useRef({ give, sound, can: inPlace(slots, can), pick }); act.current = { give, sound, can: inPlace(slots, can), pick };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || covered(box.current)) return;
      const c = act.current;
      if (/^[1-9]$/.test(e.key) && c.can[Number(e.key) - 1]) { e.preventDefault(); c.give(c.can[Number(e.key) - 1]!); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); const to = Math.max(0, Math.min(2, c.pick + (e.key === 'ArrowLeft' ? -1 : 1))); setPick(to); box.current?.querySelector<HTMLElement>(`[data-lane="${to}"]`)?.focus({ preventScroll: true }); } else if (givesWord(e, c.pick)) { e.preventDefault(); c.sound(); }
    };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [o]);
  const theirs = (i: number): string => o.over ? '' : !open ? [own?.does?.(i), seenWall(o, i)].filter(Boolean).join(', ') : [own?.does?.(i), ...o.plan.filter((m) => m.at === i).map((m) => (m.act === 'mine' && !o.eye ? 'carrying earth away' : DOES[m.act]))].filter(Boolean).join(', ');
  const all = o.over || !open ? '' : o.plan.filter((m) => m.at < 0).map((m) => DOES[m.act]).filter(Boolean).join(', ');
  const wall = (i: number): string => { const x = o.posts[i], q = i === 1 ? x.wall / 0.7 : x.wall; return x.wall <= BREACH ? 'open' : q > 85 ? 'whole' : q > 55 ? 'cracked' : 'crumbling'; };
  const work = (i: number): string => { const w = o.posts[i].work; if (!w || !seesMine(o, i)) return ''; return `${WORK[w.kind]}${isReady(o, i) ? ' at the wall' : `, ${rounds(readyIn(o, w.kind) - w.done)}`}${w.hp < 70 ? w.kind === 'mine' ? ', half fallen in' : ', charred' : ''}${watched(o, i) ? ', on the watch' : ''}`; };
  const names = own?.names ?? (camp ? ['Left', 'Gate', 'Right'] : ['Left wall', 'Gate', 'Right wall']), mw = (g.half * 1.8 / p.W) * 100;
  const men = (k: number) => <i class="fg-heart" style={out ? undefined : { '--b': 'var(--fg-us)' }}><i style={{ width: `${Math.min(100, k)}%`, background: out ? 'var(--fg-foe)' : 'var(--fg-us)' }} /></i>;
  const art = <SiegePicture g={g} o={o} look={look} given={given} show={show} beat={beat} name={name} far={far} own={own} open={open} />;
  const orderName = (m: Move) => `${own?.verb?.(m.act, m.at) ?? VERB[m.act]}${m.at >= 0 ? `, ${nameOf(o, m.at)}` : ''}`;
  const stands = useNews(o.turn, standing(o, odds), odds !== undefined && !o.over && !!beat && said === undefined && !b?.says.length && waited?.on !== o.turn);
  const says = b?.says ?? [], /** a work of yours that is gone is told before anything else (R744) */ burnt = out ? says.filter((x) => / is burnt$|and flooded$/.test(x)) : [], line = o.over ? `${says.filter((x) => !/thrown back/.test(x)).slice(-1).map((x) => `${x}. `).join('')}${own?.end ?? endLine(o)}` : !beat && o.turn === 1 ? o.fate === 'lost' ? out ? 'This town cannot be taken now. Bring your men off.' : 'This place cannot be held. Save the men.' : `${own || o.rule ? '' : out ? `To win: break the wall with a ram, and storm it. You have ${o.of} rounds. ` : `To win: keep them off the wall for ${o.of} rounds, until help comes. `}${temperLine(o.mind, him)} ${own?.line ?? WAY[o.way]}`.trim() : waited?.on === o.turn ? waited.t : burnt.length ? `${[...burnt, ...says.filter((x) => !burnt.includes(x))].slice(0, 2).join('. ')}.` : said ?? (says.length ? `${says.slice(0, 2).join('. ')}.` : stands);
  return (
    <div class="fg-play fg-siege" ref={box}>
      <Board w={p.W} h={p.H} core={L.core} art={art} label="The town">
        {o.posts.map((x, i) => { const y = out ? g.wy - g.h / 2 : L.S - g.wy + g.h / 2; return (
          <button class={`fg-at ours fg-post ${pick === i ? 'on' : ''}`} key={i} data-lane={i} data-first={pick === i ? true : undefined} disabled={!!o.over} aria-pressed={pick === i} onClick={() => pressed(i, pick, given.length, setPick, sound)} style={{ ...place(p.cx(i), (y + L.camp) / 2, p.W, p.H), width: `${mw}%`, height: `${((Math.abs(L.camp - y) + g.h + 40) / p.H) * 100}%` }}
            aria-label={`${cap(nameOf(o, i))}: the wall ${wall(i)}, men ${Math.max(0, Math.round(x.men))}${work(i) ? `, a ${work(i)}` : ''}${theirs(i) ? `. ${open ? 'They are ' : 'To be seen: '}${theirs(i)}` : ''}`}>
            <span class="fg-tag up">{out && men(x.men)}{theirs(i) && <b class="does">{theirs(i)}</b>}</span>
            <span class="fg-tag">{!out && men(x.men)}<b>{names[i]}</b><Mark sum={sum} at={i} /> <em class={x.wall <= BREACH || wall(i) === 'crumbling' ? '' : 'sound'}>{wall(i)}</em>{work(i) && <small>{work(i)}</small>}</span>
          </button>); })}
        <Ink p={p} up={() => true} over={!!o.over} grabs={[]} read={(_from, l) => readWall(p, o, L, l, (at) => movesFor(o, at))} busy={!!show.now} first={o.turn > 1 ? '' : out ? 'Drag from your men to draw an order' : 'Drag from the wall to draw an order'} start={(i) => { show.skip(); setPick(i); }}
          drawn={({ now }) => { if (o.over || !now) return; const { lane, m } = now; setPick(lane); setGiven(own?.one ? [m] : given.some((x) => same(x, m)) ? given : giveMove(given, m)); play('click'); }} words={({ lane, m }) => { const c = own?.cost?.(m.act, m.at) ?? costOf(o, m); return <>{own?.verb?.(m.act, m.at) ?? VERB[m.act]}{m.at >= 0 && <>, {(own?.names?.[lane] ?? nameOf(o, lane)).toLowerCase()}</>}{c && !tall && <small> {c}</small>}</>; }} />
      </Board>
      <div class="fg-foot">
        <p class="fg-line" aria-live="polite">{o.over && !own?.after && <b class="fg-won">{o.over === 'won' ? 'Victory.' : 'Defeat.'} </b>}{line}{o.over && whyLine(o.mind) && <small class="fg-why"> {whyLine(o.mind)}</small>}{moved && !o.over && <small class="fg-reads"> {moved}</small>}{!o.over && <SumLine sum={sum} went={went} names={names} />}{all && !o.over ? <small> They are {all}.</small> : null}</p>
        <div class="fg-verbs" role="group" aria-label={`Orders for ${nameOf(o, pick)}`}>
          <div class="fg-me"><span>{out ? 'Your army' : 'Their army'} <b class={out && o.out.men < 55 ? 'bad' : ''}>{Math.round(o.out.men)}</b>, heart <b class={out && o.out.heart < 35 ? 'bad' : ''}>{Math.round(o.out.heart)}</b></span><span>{out ? 'The town\'s heart' : 'Your heart'} <b class={!out && o.in.heart < 35 ? 'bad' : ''}>{Math.round(o.in.heart)}</b></span>{!own?.bare && !(o.over && o.from) && <><span>{out ? 'Their' : 'Your'} corn <b class={!out && cornFor(o) < 3 ? 'bad' : ''}>{o.food <= 0 ? 'gone' : rounds(cornFor(o))}</b></span>{(!out || o.of - o.turn < 3) && <span>{out ? 'Your corn is gone' : 'Help comes'} in <b>{rounds(o.of - o.turn + 1)}</b></span>}{waits && canAbide(o) && !given.length && <button class="linkish fg-wait" onClick={waitOn}>{out ? 'Wait until it is gone' : 'Hold on until then'}</button>}</>}{o.ring > 0 && <span>The ring <b>{o.ring >= ringFull(o) ? 'closed' : 'half dug'}</b></span>}</div>
          <TipLine on={!!tips && !o.over && !own?.one} tip={tip} say={tip ? VERB[tip.act as Move['act']] : ''} place={tip ? nameOf(o, tip.at) : ''} horn="Give the word" />
          {own?.note && !o.over && <Notes own={own} />}{o.over && own?.after?.note}
          {!o.over && <Whom name={cap(nameOf(o, pick))} did={open ? '' : sawWall(o, pick)} means={open ? '' : meansWall(o, pick)} lied={lied} ask={<SignAsk k={o.side} sign={o.mind?.sign[pick]} />} />}
          {!o.over && <Orders slots={slots} can={can} tip={(m) => marks(tip, m)} bare={!!own?.one} ways={out ? waysIn(o, pick) : undefined} on={(m) => given.some((x) => same(x, m))} give={give} say={(m) => ({ v: own?.verb?.(m.act, m.at) ?? VERB[m.act], n: own?.cost?.(m.act, m.at) ?? costOf(o, m) })}
            down={down?.(pick) ? { v: out ? 'Go in yourself' : 'Stand there yourself', n: <>fight there, <i>and be hurt</i></>, go: down(pick)! } : undefined} />}
        </div>
        <div class="fg-go">
          <button class="btn primary fg-trumpet" onClick={sound}>{o.over ? own?.after?.next ?? 'See what it cost' : own?.horn ?? 'Give the word'}</button>
          {!o.over && !own?.one && !own?.horn && <Counsel k="siege" x={o} set={(l) => { setGiven(l); setUndone(undefined); const m = l.find((q) => q.at >= 0); if (m) setPick(m.at); play('click'); }} say={orderName} />}
          {!o.over && <span class="fg-left">{undone && <b class="fg-undone">Taken back: {undone}. </b>}{left > 0 ? `${left} order${left > 1 ? 's' : ''} left${left === 1 && !o.fate ? '. Or the officers give it' : ''}` : <>No orders left<span class="fg-next">. One more undoes {orderName(given[0])}</span></>}</span>}
        </div>
      </div>
    </div>
  );
}
