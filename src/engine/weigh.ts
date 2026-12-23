// What an answer weighs, written once: the hint before it and the figures after it come from the same few numbers, so that
// they cannot part company. Used by the scenes of the throne (engine/acclamatio.ts), of the boy on it (puerAugustus.ts) and
// of the emperor's days (voxPrincipis.ts). A state module: it registers nothing.
import type { GameState, Person } from './types';
import type { EventOption } from './events';
import { clamp } from './rng';
import { addOpinion, player, sgn } from './util';
import * as fx from './effects';

export type Ctx = Record<string, string | number>;
export interface Weight {
  /** the Senate's favour, the soldiers' loyalty, the treasury */
  sen?: number; gd?: number; tre?: number;
  dig?: number; pop?: number; str?: number; inf?: number; health?: number; money?: number; stab?: number; unrest?: number;
  /** the boy on the throne: how much he rules himself, and how near the danger stands (engine/puerAugustus.ts) */
  grip?: number; danger?: number;
  /** what this one person thinks of you, and who */
  op?: number;
}
const num = (d: number): string => `${d < 0 ? '−' : '+'}${Math.abs(d).toLocaleString('en-US')}`;
const NAMES: [keyof Weight, string][] = [['sen', 'the Senate\'s favour'], ['gd', 'the soldiers\' loyalty'], ['tre', 'treasury'], ['money', 'denarii'], ['dig', 'dignitas'], ['pop', 'popularity'], ['inf', 'influence'], ['grip', 'your own hand on affairs'], ['danger', 'the danger at court'], ['stab', 'stability'], ['unrest', 'unrest'], ['str', 'stress'], ['health', 'health']];
const say = (w: Weight, who: string): string[] => [
  ...NAMES.filter(([k]) => w[k]).map(([k, n]) => (k === 'money' ? `${num(w[k]!)} denarii` : `${n} ${num(w[k]!)}`)),
  ...(w.op ? [`${who} opinion ${num(w.op)}`] : []),
];
/** The same words before and after. `who`: whose opinion moves, as "his" or "her". */
export const hintOf = (w: Weight, who = 'his'): string => { const t = say(w, who).join(', '); return t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Nothing changes'; };

export const senate = (s: GameState, d: number): string => { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + d, 0, 100); return `The Senate's favour ${sgn(d)}`; };
export const guard = (s: GameState, d: number): string => { s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + d, 0, 100); return `The soldiers' loyalty ${sgn(d)}`; };
export function weigh(s: GameState, w: Weight, p?: Person, who = 'his'): string {
  const out: string[] = [];
  if (w.sen) out.push(senate(s, w.sen));
  if (w.gd) out.push(guard(s, w.gd));
  if (w.tre) { s.world.treasury += w.tre; out.push(`Treasury ${num(w.tre)}`); }
  if (w.money) out.push(fx.money(s, w.money));
  if (w.dig) out.push(fx.dignitas(s, w.dig));
  if (w.pop) out.push(fx.popularity(s, w.pop));
  if (w.inf) out.push(fx.influence(s, w.inf));
  if (w.grip) { s.flags.puer_grip = clamp((s.flags.puer_grip ?? 10) + w.grip, 0, 100); out.push(`Your own hand on affairs ${sgn(w.grip)}`); }
  if (w.danger) { s.flags.puer_danger = clamp((s.flags.puer_danger ?? 20) + w.danger, 0, 100); out.push(`The danger at court ${sgn(w.danger)}`); }
  if (w.stab) { s.world.stability = clamp(s.world.stability + w.stab, 0, 100); out.push(`Stability ${sgn(w.stab)}`); }
  if (w.unrest) { s.world.plebUnrest = clamp(s.world.plebUnrest + w.unrest, 0, 100); out.push(`Unrest ${sgn(w.unrest)}`); }
  if (w.str) out.push(fx.stress(s, w.str));
  if (w.health) out.push(fx.health(s, w.health));
  if (w.op && p?.alive) { addOpinion(p, w.op); out.push(`${who.charAt(0).toUpperCase()}${who.slice(1)} opinion ${sgn(w.op)}`); }
  return fx.join(...out);
}

type Words = string | ((s: GameState, c: Ctx) => string);
const read = (t: Words, s: GameState, c: Ctx): string => (typeof t === 'string' ? t : t(s, c));
/** What is told ends its sentence before the figures begin. */
const stop = (t: string): string => (!t || /[.!?…]["”']?$/.test(t) ? t : `${t}.`);
export interface More {
  who?: (s: GameState, c: Ctx) => Person | undefined;
  /** what else the hint says */ note?: Words;
  /** what else is done, after the figures; what it returns is told */ then?: (s: GameState, c: Ctx, won: boolean) => string | void;
  hidden?: EventOption['hidden']; blocked?: EventOption['blocked'];
}
/** Whose regard is in it: the one the answer names, or the one the scene is about. */
const about = (m: More | undefined, s: GameState, c: Ctx): Person | undefined => (m?.who ? m.who(s, c) : s.people[String(c.pid ?? '')]);
/** Nobody's opinion moves where there is nobody (a council in the regent's place). */
const felt = (w: Weight, m: More | undefined, s: GameState, c: Ctx): Weight => (w.op && !about(m, s, c)?.alive ? { ...w, op: undefined } : w);
const his = (m: More | undefined, s: GameState, c: Ctx): string => (about(m, s, c)?.gender === 'f' ? 'her' : 'his');
const label = (l: Words): Pick<EventOption, 'label' | 'labelFn'> => (typeof l === 'string' ? { label: l } : { label: '', labelFn: l });
const pct = (p: number): string => `${Math.round(p * 100)}%`;

/** An answer that does what it says. */
export const sure = (l: Words, w: Weight | ((s: GameState, c: Ctx) => Weight), text: Words, m?: More): EventOption => {
  const of = (s: GameState, c: Ctx): Weight => (typeof w === 'function' ? w(s, c) : w);
  // a gift out of a purse that has not got it (cycle 6)
  const pays = typeof w === 'function' || (w.money ?? 0) < 0;
  const poor = (s: GameState, c: Ctx): string | null => { const n = -(of(s, c).money ?? 0); return n > 0 && s.player.money < n ? `You need ${n.toLocaleString('en-US')} denarii.` : null; };
  return {
    ...label(l), hidden: m?.hidden, blocked: pays ? (s, c) => m?.blocked?.(s, c) ?? poor(s, c) : m?.blocked,
    hint: (s, c) => { const x = felt(of(s, c), m, s, c), n = m?.note && read(m.note, s, c), h = hintOf(x, his(m, s, c)); return n ? (Object.keys(x).length ? `${h}; ${n}` : n.charAt(0).toUpperCase() + n.slice(1)) : h; },
    effect: (s, c) => {
      const x = of(s, c), t = stop(read(text, s, c)), who = his(m, s, c), p = about(m, s, c);
      const did = weigh(s, x, p, who);
      return s.gameOver ? t : fx.join(t, did, m?.then?.(s, c, true) || '');
    },
  };
};
/** An answer that may go either way: the odds are shown, and are the ones rolled. */
export const risk = (l: Words, p: (s: GameState, c: Ctx) => number, good: [Weight, Words, Words?], bad: [Weight, Words, Words?], m?: More): EventOption => ({
  ...label(l), hidden: m?.hidden, blocked: m?.blocked,
  hint: (s, c) => {
    const side = ([w, , n]: [Weight, Words, Words?]): string => { const h = say(felt(w, m, s, c), his(m, s, c)).join(', '), x = n ? read(n, s, c) : ''; return [x, h].filter(Boolean).join(': ') || 'nothing changes'; };
    return `${pct(p(s, c))}: ${side(good)}; otherwise ${side(bad)}`;
  },
  effect: (s, c) => {
    const won = fx.roll(s, p(s, c)), [w, t] = won ? good : bad, who = his(m, s, c), x = about(m, s, c);
    const words = stop(read(t, s, c)), did = weigh(s, w, x, who);
    return fx.join(words, did, m?.then?.(s, c, won) || '');
  },
});
/** Those of the house who are about him: their regard, moved together. */
export function home(s: GameState, d: number): string {
  const pc = player(s), l = [pc.spouseId, pc.motherId, ...pc.childrenIds].map((id) => s.people[id ?? '']).filter((p): p is Person => !!p?.alive);
  for (const p of l) addOpinion(p, d);
  return l.length ? `Your family's opinion ${sgn(d)}` : '';
}
