// A siege as it is played (R732): the picture of ui/siegeArt.ts, a button on every place of the wall, and the orders for it.
// The rules are engine/obsidio.ts. Nothing here knows of a life: ui/fieldGame.tsx puts it in a window of the game, and the
// Conquest can do the same with a siege of its own.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { BREACH, cornFor, foresee, giveMove, isReady, movesFor, movesLeft, nameOf, readyIn, ringFull, same, seesMine, tide, treatOdds, watched, yieldOdds, type InAct, type Move, type Obsidio, type OutAct, type Way, type Work } from '../engine/obsidio';
import type { Pugna } from '../engine/pugna';
import { Board, covered, Notes, place, useTall, type OwnWords } from './fieldGame';
import { blowArt, planOf } from './fieldArt';
import { armyArt, groundOf, isCamp, movesArt, ringArt, smokeArt, towersArt, townArt, wallArt, workArt } from './siegeArt';
import { typing } from './keys';
import { play } from './sound';

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const turns = (k: number): string => `${k} turn${k === 1 ? '' : 's'}`;
const WAY: Record<Way, string> = {
  bold: 'They come out at night and burn the works.', stubborn: 'They build behind every breach.', cunning: 'They listen for mines, and throw fire.', many: 'The wall is full of men, and they eat.',
  romans: 'They dig a ring, and guard what they build.', host: 'They come with ladders, all at once.', punic: 'They dig under the wall.',
};
const DOES: Record<OutAct | InAct, string> = { ram: 'bringing up a ram', tower: 'building a tower', mine: 'digging', shoot: 'shooting here', guard: 'on guard', storm: 'coming over', ring: 'digging the ring', herald: '', sally: 'coming out', fire: 'throwing fire', counter: 'digging back', mend: 'building it up', man: 'crowding here', ration: 'cutting the bread', treat: '', own: '' };
const VERB: Record<OutAct | InAct, string> = { ram: 'Bring up a ram', tower: 'Build a tower', mine: 'Dig a mine', shoot: 'Shoot at the wall', guard: 'Stand guard', storm: 'Storm it', ring: 'Dig the ring', herald: 'Offer terms', sally: 'Sally out', fire: 'Throw fire', counter: 'Dig to the mine', mend: 'Mend the wall', man: 'Send men here', ration: 'Cut the bread', treat: 'Ask for a truce', own: '' };
const WORK: Record<Work, string> = { ram: 'ram', tower: 'tower', mine: 'mine' };

function costOf(o: Obsidio, given: readonly Move[], m: Move): string {
  const x = m.act === 'storm' || m.act === 'shoot' || m.act === 'sally' || m.act === 'fire' || m.act === 'counter' || m.act === 'mend' ? foresee(o, given, m) : undefined, w = o.posts[m.at]?.work;
  switch (m.act) {
    case 'ram': return `at the wall in ${turns(readyIn(o, 'ram'))}`;
    case 'tower': return `ready in ${turns(readyIn(o, 'tower'))}: men walk over`;
    case 'mine': return `the wall falls in ${turns(readyIn(o, 'mine'))}`;
    case 'storm': return `they −${x!.them}, you −${x!.you}`;
    case 'shoot': return `they −${Math.max(1, x!.them)}, and no fire on the works`;
    case 'guard': return o.plan.some((q) => q.at === m.at && q.act === 'sally') ? 'they are coming here' : 'against a sally or fire';
    case 'ring': return `their corn: ${turns(cornFor(o))}, then ${cornFor(o, o.ring + 1)}`;
    case 'herald': return `they open the gate ${pct(yieldOdds(o))}`;
    case 'sally': return `${w ? `the ${WORK[w.kind]} −${x!.work}, ` : ''}they −${x!.them}, you −${Math.max(1, x!.you)}`;
    case 'fire': return `the ${WORK[w!.kind]} −${x!.work}`;
    case 'counter': return `the mine −${x!.work}`;
    case 'mend': return `the wall +${Math.max(0, x!.wall)}`;
    case 'man': return 'men from the other two';
    case 'ration': return 'corn +1 turn, heart −4';
    default: return `${pct(treatOdds(o))}: they do nothing for a turn`;
  }
}
/** how it stands, when nothing has happened that is worth a line */
const standing = (o: Obsidio): string => { const t = tide(o); return t > 0.66 ? 'You have the better of it.' : t > 0.55 ? 'It goes your way, slowly.' : t >= 0.45 ? 'It could go either way.' : t >= 0.34 ? 'They are a little ahead.' : 'They have the better of it.'; };
export const endLine = (o: Obsidio): string => {
  const won = o.over === 'won', out = o.side === 'out';
  switch (o.how) {
    case 'stormed': return won ? 'Your men are over the wall.' : 'They are over the wall.';
    case 'terms': return 'The gate is opened to your herald.';
    case 'yielded': return won ? 'They have no heart left, and open the gate.' : 'Your men have no heart left, and open the gate.';
    case 'broke': return won ? 'They burn their camp and go.' : 'Your army has had enough, and marches away.';
    default: return out ? 'Your corn is gone, and you must march.' : 'Help is in sight. They strike their tents.';
  }
};

/** One siege. `turn` carries the orders out (engine/obsidio.ts takeTurn) and saves; `done` is what comes after it. */
export function Siege({ o, look, turn, done, down, own }: { /** Conquest: the general goes there himself, where he can */ down?: (at: number) => (() => void) | undefined; o: Obsidio; look: Pugna['look']; turn: (moves: Move[]) => void; done: () => void; own?: OwnWords }) {
  const tall = useTall(), out = o.side === 'out', p = useMemo(() => planOf(3, tall), [tall]), g = useMemo(() => groundOf(p, tall), [p]);
  const [pick, setPick] = useState(1), [given, setGiven] = useState<Move[]>([]), [beat, setBeat] = useState(0), camp = isCamp(o, look), box = useRef<HTMLDivElement>(null);
  const back = useMemo(() => townArt(g, o, look), [g, o.site]), b = beat ? o.last : undefined;
  const can = movesFor(o, pick), left = movesLeft(given);
  const give = (m: Move) => { if (o.over) return; setGiven(given.some((x) => same(x, m)) ? given.filter((x) => !same(x, m)) : giveMove(given, m)); play('click'); };
  const sound = () => { if (o.over) { done(); return; } turn(given); setGiven([]); setBeat(beat + 1); play(o.over ? (o.over === 'won' ? 'victory' : 'defeat') : 'battle'); };
  const act = useRef({ give, sound, can, pick }); act.current = { give, sound, can, pick };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || covered()) return;
      const c = act.current;
      if (/^[1-9]$/.test(e.key) && c.can[Number(e.key) - 1]) { e.preventDefault(); c.give(c.can[Number(e.key) - 1]); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); const to = Math.max(0, Math.min(2, c.pick + (e.key === 'ArrowLeft' ? -1 : 1))); setPick(to); box.current?.querySelector<HTMLElement>(`[data-lane="${to}"]`)?.focus({ preventScroll: true }); } else if (e.key === 'Enter' && !(e.target as HTMLElement | null)?.closest?.('button')) { e.preventDefault(); c.sound(); }
    };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [o]);
  const theirs = (i: number): string => o.over ? '' : [own?.does?.(i), ...o.plan.filter((m) => m.at === i).map((m) => (m.act === 'mine' && !o.eye ? 'carrying earth away' : DOES[m.act]))].filter(Boolean).join(', ');
  const all = o.over ? '' : o.plan.filter((m) => m.at < 0).map((m) => DOES[m.act]).filter(Boolean).join(', ');
  const wall = (i: number): string => { const x = o.posts[i], q = i === 1 ? x.wall / 0.7 : x.wall; return x.wall <= BREACH ? 'open' : q > 85 ? 'whole' : q > 55 ? 'cracked' : 'crumbling'; };
  const work = (i: number): string => { const w = o.posts[i].work; if (!w || !seesMine(o, i)) return ''; return `${WORK[w.kind]}${isReady(o, i) ? ' at the wall' : `, ${turns(readyIn(o, w.kind) - w.done)}`}${w.hp < 70 ? ', charred' : ''}${watched(o, i) ? ', on the watch' : ''}`; };
  const names = own?.names ?? (camp ? ['Left', 'Gate', 'Right'] : ['Left wall', 'Gate', 'Right wall']), mw = (g.half * 1.8 / p.W) * 100;
  const art = (
    <svg class="fg-svg" viewBox={`0 0 ${p.W} ${p.H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <g dangerouslySetInnerHTML={{ __html: back + (own?.under?.(p) ?? '') + ringArt(g, o) }} />
      <g class={camp ? 'fg-turf' : undefined} dangerouslySetInnerHTML={{ __html: [0, 1, 2].map((i) => wallArt(g, o, i)).join('') + towersArt(g) + smokeArt(g, o) }} />
      <g dangerouslySetInnerHTML={{ __html: o.over ? '' : movesArt(g, o, o.plan.filter((m) => m.act !== 'mine' || o.eye || out), 'foe') + movesArt(g, o, given, 'us') }} />
      {[0, 1, 2].map((i) => <g key={`w${i}`} dangerouslySetInnerHTML={{ __html: workArt(g, o, i) }} />)}
      {[0, 1, 2].map((i) => <g key={`a${i}`} transform={`translate(${p.cx(i)} ${g.camp})`} dangerouslySetInnerHTML={{ __html: armyArt(g, o, i, look) }} />)}
      {own?.over && <g dangerouslySetInnerHTML={{ __html: own.over(p, given) }} />}
      {b && <g class="fg-blows" key={beat} dangerouslySetInnerHTML={{ __html: b.posts.map((k, i) => blowArt(p.cx(i), g.wy - g.h * 0.4, k, out)).join('') + blowArt(p.cx(1), g.camp - 30, b.army, !out) }} />}
    </svg>
  );
  const orderName = (m: Move) => `${own?.verb?.(m.act, m.at) ?? VERB[m.act]}${m.at >= 0 ? `, ${nameOf(o, m.at)}` : ''}`;
  const says = b?.says ?? [], line = o.over ? `${says.filter((x) => !/thrown back/.test(x)).slice(-1).map((x) => `${x}. `).join('')}${own?.end ?? endLine(o)}` : !beat && o.turn === 1 ? o.fate === 'lost' ? out ? 'This town cannot be taken now. Bring your men off.' : 'This place cannot be held. Save the men.' : own?.line ?? WAY[o.way] : says.length ? `${says.slice(0, 2).join('. ')}.` : standing(o);
  return (
    <div class="fg-play fg-siege" ref={box}>
      <Board w={p.W} h={p.H} core={[p.core[0] - 10, g.wy - g.h - (tall ? 130 : 128), p.core[2] + 20, g.camp + (tall ? 150 : 130) - (g.wy - g.h - 128)]} art={art} label="The town">
        {o.posts.map((x, i) => { const y = g.wy - g.h / 2; return (
          <button class={`fg-at ours fg-post ${pick === i ? 'on' : ''}`} key={i} data-lane={i} data-first={pick === i ? true : undefined} disabled={!!o.over} aria-pressed={pick === i} onClick={() => setPick(i)} style={{ ...place(p.cx(i), (y + g.camp) / 2, p.W, p.H), width: `${mw}%`, height: `${((g.camp - y + g.h + 40) / p.H) * 100}%` }}
            aria-label={`${cap(nameOf(o, i))}: the wall ${wall(i)}, men ${Math.round(x.men)}${work(i) ? `, a ${work(i)}` : ''}${theirs(i) ? `. They are ${theirs(i)}` : ''}`}>
            <span class="fg-tag up"><i class="fg-heart" style={out ? undefined : { '--b': 'var(--fg-us)' }}><i style={{ width: `${Math.min(100, x.men)}%`, background: out ? 'var(--fg-foe)' : 'var(--fg-us)' }} /></i>{theirs(i) && <b class="does">{theirs(i)}</b>}</span>
            <span class="fg-tag"><b>{names[i]}</b> <em class={x.wall <= BREACH || wall(i) === 'crumbling' ? '' : 'sound'}>{wall(i)}</em>{work(i) && <small>{work(i)}</small>}</span>
          </button>); })}
      </Board>
      <div class="fg-foot">
        <p class="fg-line" aria-live="polite">{line}{all && !o.over ? <small> They are {all}.</small> : null}</p>
        <div class="fg-verbs" role="group" aria-label={`Orders for ${nameOf(o, pick)}`}>
          <div class="fg-me"><span>{out ? 'Your army' : 'Their army'} <b class={out && o.out.men < 55 ? 'bad' : ''}>{Math.round(o.out.men)}</b>, heart <b class={out && o.out.heart < 35 ? 'bad' : ''}>{Math.round(o.out.heart)}</b></span><span>{out ? 'The town\'s heart' : 'Your heart'} <b class={!out && o.in.heart < 35 ? 'bad' : ''}>{Math.round(o.in.heart)}</b></span>{!own?.bare && <><span>{out ? 'Their' : 'Your'} corn <b class={!out && cornFor(o) < 3 ? 'bad' : ''}>{o.food <= 0 ? 'gone' : turns(cornFor(o))}</b></span><span>{out ? 'You must go' : 'Help comes'} in <b>{turns(o.of - o.turn + 1)}</b></span></>}{o.ring > 0 && <span>The ring <b>{o.ring >= ringFull(o) ? 'closed' : 'half dug'}</b></span>}</div>
          {own?.note && !o.over && <Notes own={own} />}
          {!o.over && can.map((m, k) => { const on = given.some((x) => same(x, m)); return <button class={`fg-verb ${on ? 'on' : ''} ${m.act === 'own' ? 'fg-own' : ''}`} key={`${m.act}${m.at}`} aria-pressed={on} onClick={() => give(m)}><span class="v"><kbd class="key">{k + 1}</kbd>{own?.verb?.(m.act, m.at) ?? VERB[m.act]}</span><span class="n">{own?.cost?.(m.act, m.at) ?? costOf(o, given, m)}</span></button>; })}
          {!o.over && down?.(pick) && <button class="fg-verb" onClick={down(pick)}><span class="v">{out ? 'Up the ladder yourself' : 'Onto the wall yourself'}</span><span class="n">fight there, <i>and be hurt</i></span></button>}
        </div>
        <div class="fg-go">
          <button class="btn primary fg-trumpet" onClick={sound}>{o.over ? 'See what it cost' : 'Give the word'}</button>
          {!o.over && <span class="fg-left">{left > 0 ? `${left} order${left > 1 ? 's' : ''} left` : <>No orders left<span class="fg-next">. One more undoes {orderName(given[0])}</span></>}</span>}
        </div>
      </div>
    </div>
  );
}
