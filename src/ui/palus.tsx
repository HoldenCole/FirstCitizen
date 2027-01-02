// Wooden swords (R892; the rules are engine/palus.ts): the next man on his own page, in one press, and the bout in a window of its own.
import { useEffect, useMemo, useRef } from 'preact/hooks';
import { DID, HABIT_IS, RIVALS, SIGNS, STROKES, STROKE_SAYS, type Stroke } from '../data/palus';
import { atPalus, beats, boutCost, boutShut, cross, endBout, mayFight, palusTally, rivalAt, rivalNow, slip, startBout, truth } from '../engine/palus';
import { nPoints } from '../engine/puncta';
import type { GameState } from '../engine/types';
import { age, player, stat } from '../engine/util';
import { Modal } from './common';
import { Facts } from './factList';
import { readResult } from './facts';
import { typing } from './keys';
import { play } from './sound';
import { store } from './store';
import { boy, GW, plate, THEIRS, TURF, wide, YOU, type Pose } from './vicusArt';

const cap = (t: string): string => t.replace(/^./, (c) => c.toUpperCase());
/** The next man, and the button: on a boy's street, in the camp, and in the general's tent. */
/** `brief`: one line on a page that has much else (the street, R904); what it is worth is said over the button. */
export function Bouts({ s, brief }: { s: GameState; brief?: boolean }) {
  if (!mayFight(s)) return null;
  const r = rivalNow(s), why = boutShut(s), tally = palusTally(s), go = () => { if (why) return; if (startBout(s)) { play('choose'); store.commit(); } };
  const worth = tally ?? 'Each man you beat makes you better in a real fight, for life, and every second one is a point of Martial.';
  return <section class={`palus${brief ? ' brief' : ''}`} aria-label="Wooden swords"><h3>Practise fighting</h3>
    {r ? <p><b>{cap(r.n)}.</b> {r.who}{brief ? '' : ` ${worth}`}</p> : <p>You have beaten all {RIVALS.length} of them. {tally}</p>}
    {r && <button class="btn" aria-disabled={!!why} data-tip={why ?? (brief ? worth : 'A short fight that you play: read what he shows, and answer it.')} onClick={go}>Fight him{s.sflags.ward === s.playerId ? <em>{nPoints(boutCost(s))}</em> : null}</button>}{r && why && <span class="palus-why">{why}</span>}</section>;
}

const SWORD = (x: number, y: number, a: number, k: number): string => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M0 2 L0 -34" stroke="var(--ink, #2b2018)" stroke-width="5.4" stroke-linecap="round"/><path d="M0 2 L0 -34" stroke="#c49a5b" stroke-width="3" stroke-linecap="round"/><path d="M-5 -4 L5 -4" stroke="var(--ink, #2b2018)" stroke-width="3.4" stroke-linecap="round"/></g>`;
const SHIELD = (x: number, y: number, k: number): string => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse rx="9" ry="15" fill="#a8824c" stroke="var(--ink, #2b2018)" stroke-width="1.8"/><path d="M-8 -5 H8 M-9 2 H9 M-7 9 H7 M0 -15 V15" stroke="var(--ink, #2b2018)" stroke-width="0.9" fill="none"/></g>`;
/** One of the two, with what he holds: the pose says what he shows, or what he did. */
function fighter(x: number, k: number, cloth: string, hair: string, what: Stroke | 'down' | 'up' | 'idle', flip: boolean): string {
  const pose: Pose = what === 'strike' ? 'lean' : what === 'feint' ? 'run2' : what === 'guard' ? 'wall' : what === 'down' ? 'down' : what === 'up' ? 'cheer' : 'stand';
  const y = TURF + 84, d = flip ? -1 : 1, tools = what === 'down' ? '' : what === 'up' ? SWORD(x + d * 11 * k, y - 66 * k, 0, k) : SWORD(x + d * (what === 'strike' ? 27 : what === 'feint' ? 16 : 5) * k, y - (what === 'strike' ? 37 : 32) * k, d * (what === 'strike' ? 78 : what === 'feint' ? 32 : 10), k) + SHIELD(x + d * (what === 'guard' ? 17 : 9) * k, y - (what === 'guard' ? 41 : 30) * k, k * (what === 'guard' ? 1.15 : 0.9));
  return boy(pose, cloth, hair, k, x, y, flip) + tools;
}
const Marks = ({ n, of, his }: { n: number; of: number; his?: boolean }) => <span class={`vc-dots${his ? ' his' : ''}`} role="img" aria-label={`${n} of ${of}`}>{Array.from({ length: of }, (_, i) => <i key={i} class={i < n ? 'on' : ''} />)}</span>;

export function PalusWindow({ s }: { s: GameState }) {
  const g = atPalus(s)!, before = (s.player.palus?.n ?? 0) - (g.over === 'won' ? 1 : 0), r = rivalAt(s, before)!, grown = age(s, player(s)) >= 16, k = slip(s), likes = STROKES[r.habit.indexOf(Math.max(...r.habit))], narrow = innerWidth < 721, back = useMemo(() => wide(s.player.soldier || s.player.aide || before >= 5 ? 'campus' : 'yard'), [before]);
  const go = (w: Stroke, all: boolean) => { cross(s, w, all); play(g.over === 'won' ? 'victory' : g.over ? 'bad' : 'choose'); store.commit(); }, home = () => { endBout(s); store.commit(); };
  const keys = useRef<{ go: typeof go; home: () => void; over: boolean }>(undefined); keys.current = { go, home, over: !!g.over };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || document.querySelectorAll('.modal').length > 1) return;
      const c = keys.current!, n = Number(e.key);
      if (c.over) { if (e.key === 'Escape' || (e.key === 'Enter' && !(e.target as HTMLElement).closest('button'))) { e.preventDefault(); e.stopPropagation(); c.home(); } } else if (n >= 1 && n <= 3) { e.preventDefault(); c.go(STROKES[n - 1], false); }
    };
    document.addEventListener('keydown', key, true); return () => document.removeEventListener('keydown', key, true);
  }, []);
  const mid = GW / 2, box = plate('', narrow).match(/viewBox="([^"]+)"/)![1], gap = narrow ? 62 : 78, big = narrow ? 1.9 : 2.2, mine = g.over === 'won' ? 'up' : g.over ? 'down' : g.last?.[0] ?? 'idle', his = g.over === 'won' ? 'down' : g.over ? 'up' : g.sign;
  return <Modal size="stage"><div class="vg vg-palus">
    <div class="vg-head"><h2>Wooden swords</h2><span class="vg-what">Against {r.n}</span>{!g.over && <span class="vg-turn">First to {r.need}</span>}</div>
    <div class="vc-ground" aria-hidden="true"><svg viewBox={box} preserveAspectRatio="xMidYMax slice"><g dangerouslySetInnerHTML={{ __html: back }} /><g dangerouslySetInnerHTML={{ __html: fighter(mid - gap, big, YOU, 'hair', mine, false) + fighter(mid + gap, big * (1 + Math.min(0.12, r.m * 0.008)), THEIRS, 'edge', his, true) }} /></svg></div>
    <div class="vg-state"><p><b>You</b> <Marks n={Math.min(r.need, g.me)} of={r.need} /></p><p><b>{cap(r.n)}</b> <Marks n={Math.min(r.need, g.him)} of={r.need} his /></p>
      <p class="vg-how">{r.who} {grown && !g.last ? 'Twice as heavy as the real thing, and it does not cut.' : ''}</p></div>
    <div class="vg-said" role="status">{g.over ? <><b class={g.over}>{g.over === 'won' ? 'You won.' : 'You lost.'}</b> {g.said} <span class="vg-came">{readResult(g.came ?? '').prose}</span> <Facts facts={readResult(g.came ?? '').facts} /></>
      : <>{g.last && <>You {DID[g.last[0]]}, he {DID[g.last[1]]}. {beats(g.last[0], g.last[1]) || beats(g.last[1], g.last[0]) ? '' : 'Even. '}{g.said} </>}<b>{SIGNS[g.sign]}</b> <em>He means what he shows about {Math.round(truth(s) * 10)} times in 10. {HABIT_IS[likes]}{k >= 0.06 ? ` You are the quicker (Martial ${stat(player(s), 'martial')}): ${Math.round(k * 100)}% of his hits miss you.` : k <= -0.06 ? ` He is the quicker: ${Math.round(-k * 100)}% of your hits miss him.` : ''}</em></>}</div>
    {!g.over && <div class="vg-do">{STROKES.map((w, i) => <button key={w} class="vg-stroke" onClick={() => go(w, false)}><kbd class="key">{i + 1}</kbd><b>{STROKE_SAYS[w][0]}</b><span class="vg-note">{STROKE_SAYS[w][1]}</span></button>)}</div>}
    {!g.over && !g.all && <div class="vg-calls"><b>With all your strength</b>{STROKES.map((w) => <button key={w} onClick={() => go(w, true)}>{STROKE_SAYS[w][0]}<span>counts for two</span></button>)}<em>Once in a bout. If he has read you, it counts for two for him.</em></div>}
    <div class="vg-foot">{g.over ? <button class="btn primary" data-first onClick={home}>{s.player.soldier || s.player.aide ? 'Back to the camp' : 'Home again'}</button> : <span>{r.n === 'the one-eyed soldier' ? 'He has done this before.' : 'Nobody walks away in the middle.'}</span>}</div>
  </div></Modal>;
}
