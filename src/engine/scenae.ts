// A small language for scenes told in beats (R545): what is said, what you may answer, what it does in numbers. The scenes
// of the house's secrets, the look back at forty, the fall, the funeral, the first years of an heir, the men of the tent
// and the first talks are written in it (src/data/arcana.ts and the rest); this file turns a beat into an event's options.
// Nothing is rolled unless the choice says so, and then the hint gives the odds.
import { bend, bentWord, unbend, type Bent } from './moresState';
import type { GameState, Person } from './types';
import type { EventDef, EventOption } from './events';
import { keepInMind } from './intima';
import { addOpinion } from './util';
import * as fx from './effects';

export type Ctx = Record<string, string | number>;
/** What a choice does. `op` is what the person of the scene thinks of you for it, and `said` how they will remember it. */
export interface Gain { op?: number; said?: string; money?: number; stress?: number; dignitas?: number; popularity?: number; influence?: number; clients?: number; health?: number; bond?: number; regard?: number; /** what the army has seen of him (soldiers only) */ renown?: number;
  /** what he will be called for it (engine/moresState.ts) */ bent?: Bent; /** …and a word that he sheds by it, so many times over */ unbent?: [Bent, number]; /** how Caesar's people judge his work in the post he holds (R612) */ merit?: number }
export interface Beat {
  text: string;
  opts: Pick[];
}
export interface Pick {
  say: string;
  then: string;
  g?: Gain;
  /** a risk: the chance that it goes well, and what happens if it does not */
  p?: number; bad?: string; bg?: Gain;
  /** what else is lost if it goes badly, as the hint says it; the scene's `then` does it */
  alsoBad?: string;
  /** …and what else comes of it if it goes well (or in any case, where there is no risk) */
  also?: string;
  /** why he cannot choose it, though he sees it: what he has not studied (R897) */ shut?: string;
  /** what is remembered of it by the thread (default: its place) */
  k?: string;
}
const ORDER = ['money', 'dignitas', 'popularity', 'influence', 'clients', 'health', 'stress', 'renown', 'bond', 'regard', 'merit'] as const;
const NAME: Record<(typeof ORDER)[number], string> = { money: 'denarii', dignitas: 'dignitas', popularity: 'popularity', influence: 'influence', clients: 'clients', health: 'health', stress: 'stress', renown: 'renown', bond: 'bond with your tent', regard: 'officers\' regard', merit: 'merit in your post' };
const signed = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n).toLocaleString('en-US')}`;
const their = (p?: Person): string => (p?.gender === 'f' ? 'her' : 'his');
const gainWords = (g: Gain | undefined): string => ORDER.filter((k) => g?.[k]).map((k) => (k === 'money' ? `${signed(g![k]!)} denarii` : `${NAME[k]} ${signed(g![k]!)}`)).join(', ');
const capital = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

export function hintFor(x: Pick, talk = true, who?: Person): string {
  const op = (g?: Gain) => (g?.op && !talk ? `${their(who)} opinion ${signed(g.op)}` : '');
  const all = (g?: Gain) => [gainWords(g), op(g), g?.bent ? `you are thought ${bentWord(g.bent)}` : '', g?.unbent ? `you are thought less ${bentWord(g.unbent[0])}` : ''].filter(Boolean).join(', ');
  if (x.p !== undefined) return `${Math.round(x.p * 100)}%: ${[all(x.g), x.also].filter(Boolean).join(', ') || 'it goes well'}; otherwise ${[all(x.bg), x.alsoBad].filter(Boolean).join(', ') || 'it does not'}`;
  return capital([all(x.g), x.also].filter(Boolean).join(', ') || 'Costs nothing');
}
export function give(s: GameState, g: Gain | undefined, who?: Person): string[] {
  if (!g) return [];
  const out: string[] = [];
  for (const k of ORDER) {
    const n = g[k];
    if (!n) continue;
    if (k === 'merit') {
      const post = s.player.post;
      if (!post) continue;
      post.merit = Math.max(0, Math.min(100, post.merit + n));
      out.push(`${NAME.merit} ${signed(n)}`);
    } else if (k === 'renown') {
      if (!s.player.soldier) continue;
      s.player.soldier.renown = Math.max(0, s.player.soldier.renown + n);
      out.push(`${NAME.renown} ${signed(n)}`);
    } else if (k === 'bond' || k === 'regard') {
      const sol = s.player.soldier;
      if (!sol) continue;
      sol[k] = Math.max(0, Math.min(100, sol[k] + n));
      out.push(`${NAME[k]} ${signed(n)}`);
    } else out.push(fx[k](s, n));
  }
  if (g.op && who?.alive) {
    if (g.said) keepInMind(s, who, g.said, g.op); else addOpinion(who, g.op, 'What you said, and how');
    out.push(`${their(who)} opinion ${signed(g.op)}`);
  }
  if (g.unbent) { unbend(s, ...g.unbent); out.push(`you are thought less ${bentWord(g.unbent[0])}`); }
  if (g.bent) { bend(s, g.bent); out.push(`you are thought ${bentWord(g.bent)}`); }
  return out.filter(Boolean);
}
/** With a full stop at the end, inside the inverted commas if it ends in them. */
export const stopped = (t: string): string => (/[.!?]"?$/.test(t) ? t : t.endsWith('"') ? `${t.slice(0, -1)}."` : `${t}.`);
/** The choice is made: the words, and then the numbers. `after` hears which way it went. */
export function choose(s: GameState, x: Pick, who?: Person, after?: (ok: boolean) => void): string {
  const ok = x.p === undefined || fx.roll(s, x.p), g = ok ? x.g : x.bg;
  const nums = give(s, g, who);
  after?.(ok);
  return `${stopped(ok ? x.then : x.bad ?? x.then)}${nums.length ? `\n\n${capital(nums.join('; '))}.` : ''}`;
}
export const costOf = (x: Pick): number => Math.max(0, -(x.g?.money ?? 0), -(x.bg?.money ?? 0));

export interface Told {
  beat: (s: GameState, c: Ctx) => Beat | undefined;
  who?: (s: GameState, c: Ctx) => Person | undefined;
  /** what follows, when a choice has been made: the text to show in place of the result, or nothing */
  then?: (s: GameState, c: Ctx, i: number, x: Pick, out: string, ok: boolean) => string | void;
  /** choices of the most crowded beat */
  most?: number;
  /** a scene of acts, not of talk: the hint says what is thought of it */
  acts?: 1;
}
/** An event whose every beat comes from a table. The slots a beat does not fill are hidden. */
export function told(def: Omit<EventDef, 'text' | 'options'>, t: Told): EventDef {
  const at = (s: GameState, c: Ctx, i: number): Pick | undefined => t.beat(s, c)?.opts[i];
  const options = Array.from({ length: t.most ?? 3 }, (_x, i): EventOption => ({
    label: `Choice ${i + 1}`,
    labelFn: (s, c) => at(s, c, i)?.say ?? '',
    hint: (s, c) => { const x = at(s, c, i); return x ? hintFor(x, !t.acts && !s.flags.talkShown, t.who?.(s, c)) : ''; },
    details: (s, c) => { const x = at(s, c, i); return x ? hintFor(x, false, t.who?.(s, c)) : ''; },
    hidden: (s, c) => !at(s, c, i),
    blocked: (s, c) => { const x = at(s, c, i); return !x ? 'There is no such choice now.' : x.shut ? x.shut : costOf(x) > Math.max(0, s.player.money) ? `You need ${costOf(x).toLocaleString('en-US')} ${costOf(x) === 1 ? 'denarius' : 'denarii'}.` : null; },
    effect: (s, c) => {
      const x = at(s, c, i)!;
      let went = true;
      const out = choose(s, x, t.who?.(s, c), (ok) => { went = ok; });
      return t.then?.(s, c, i, x, out, went) ?? out;
    },
  }));
  return { ...def, text: (s, c) => t.beat(s, c)?.text ?? '', options, valid: (s, c) => (def.valid?.(s, c) ?? true) && !!t.beat(s, c) };
}
