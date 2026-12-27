// His own place in the line of a great battle, on the screen (R843): the field of Conquest with its own ground and its own words
// (conquestBattlesArt.ts), of which one body is his; and the button in the window of the scene that takes him there.
import { battleOf } from '../data/conquest/battles';
import type { Great } from '../engine/conquest/pugnae';
import { HEADS, postFor, RUN, stoodAt } from '../engine/locus';
import { beginPost, whoseDay, type Pugna } from '../engine/pugna';
import type { GameState } from '../engine/types';
import { wordsOf } from './conquestBattlesArt';
import type { OwnWords } from './fieldGame';
import { store } from './store';

const pct = (p: number): string => `${Math.round(p * 100)}%`;
export const begunPost = (g: Pugna): boolean => { const x = g.a ?? g.o; return !!x && (x.turn > 1 || !!x.over); };
/** What the field says where one place in it is his. */
export function ownPost(g: Pugna): OwnWords | undefined {
  const at = g.post, a = g.a; if (!at || !a) return undefined;
  const w = wordsOf({ v: 1, id: at.id, me: at.me, level: 'even', seed: 0, rng: 0, p: 0.5, t0: 0.5, health: 100, a } as Great, g.look), names = battleOf(at.id)!.hosts[at.me].line.map((l) => l.tag);
  return { ...w, at: at.lane, line: at.line, names: names.map((x, i) => (i === at.lane ? 'You' : x)),
    ...(a.over ? { end: `${HEADS[stoodAt(a)]}. ${whoseDay(at, a)}.` } : {}),
    none: (i) => (i !== at.lane ? 'These are not yours. Other officers have them.' : 'There is nobody left here to order.'),
    verb: (q, i) => (q === 'reserve' ? 'Ask for the reserve' : q === 'ride' ? 'Lead them yourself' : w.verb?.(q, i)),
    cost: (q, i) => (q === 'reserve' ? `the general sends it ${pct(a.post!.ask)}` : w.cost?.(q, i)) };
}
/** Of the answers to a scene it is the first: he goes there, and does it. */
export function PostButton({ s }: { s: GameState }) {
  const at = postFor(s); if (!at?.place) return null;
  return (
    <button class="btn opt opt-post" data-post={at.id ?? 'rank'} onClick={() => { if (beginPost(s)) store.commit(); }}>
      <span class="opt-say"><kbd class="key">F</kbd><span>{at.place}.</span></span>
      <span class="hint">{at.rank ? 'You see each man before you, and what every blow may cost you.' : <>On the field: one order a turn, for your own men. If they run, you die {pct(RUN[at.fate])}.</>}</span>
    </button>);
}
