// The shape of a life (R545). Near forty he looks back, and is asked what he still wants. When he falls (sold up, struck
// from the Senate, driven out, beaten in a war) it is a scene of several beats, with the man he wronged across the street
// and the one he did most for at the door. And at his grave those people say what he did to them, and his heir answers for
// him; what was said goes into the chronicle of the house, and so onto the last screen. The words are data/vitae.ts, the
// memory is engine/forma.ts.
import { exileStage, noteLeft } from './exReditus';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { GRAVE, GRAVE_TITLES, MEDIUM, RUIN_TITLES, RUINS, WANTS, type Grave, type Told0 } from '../data/vitae';
import { about, saidBy } from './forma';
import { vowEnd } from './propositumState';
import { bestFriend } from './intima';
import * as fx from './effects';
import { isWard } from './childState';
import { isFreedman } from './libertusState';
import { ORDER, has, heard, nextAt, quoted, unpack } from './vitaeState';
import { told, type Beat, type Ctx, type Pick } from './scenae';
import { age, houseHasMasks, player, shortName, yearLabel } from './util';
import { isCaptive } from './captiveState';

import { FIRST, LAST, SECOND, WRONGED, firstWords } from '../data/exsequiae';
import { SUI, titleOf } from '../data/exsequiaeSui';
import { kinTold, readKin } from './funus';

/** A scene of several beats in one window: each answer opens the next, which begins with what came of it. */
export function chain(def: { id: string; image: string; title: (s: GameState, c: Ctx) => string; valid?: EventDef['valid'] }, t: {
  beat: (s: GameState, c: Ctx) => Beat | undefined; who?: (s: GameState, c: Ctx) => Person | undefined;
  more: (s: GameState, c: Ctx, x: Pick) => string | number | undefined; picked?: (s: GameState, c: Ctx, x: Pick) => void; most?: number;
  /** a scene already waiting that belongs between this beat and the next */
  between?: (s: GameState, c: Ctx) => string | undefined;
  /** it is played on the stage */
  wide?: (c: Ctx) => boolean;
}): EventDef {
  return told({ ...def, goesOn: true }, {
    beat: (s, c) => { const b = t.beat(s, c); return b && { ...b, text: `${c.o ? `${c.o}\n\n` : ''}${b.text}` }; },
    who: t.who, most: t.most ?? 4,
    then: (s, c, i, x, out) => {
      const did = x.k ?? String(i);
      t.picked?.(s, c, x);
      const n = t.more(s, c, x);
      if (n === undefined) return out;
      const mid = t.between?.(s, c), at = mid ? s.pending.findIndex((e) => e.eventId === mid) : -1;
      if (at >= 0) {
        const [pe] = s.pending.splice(at, 1);
        s.pending.unshift(pe, { eventId: def.id, ctx: { ...c, n, did, turn: 2, o: '', of: 4 } });
        return out;
      }
      // the great window says itself what came of the last answer (ui/stage.tsx)
      const wide = !!t.wide?.(c);
      s.pending.unshift({ eventId: def.id, ctx: { ...c, n, did, turn: 2, o: wide ? '' : out } });
      return wide ? out : '';
    },
  });
}

/** What the scenes are told. The two people are chosen when the scene begins, and stay the same to its end. */
function told0(s: GameState, c: Ctx): Told0 {
  const a = about(s), b = unpack(c.b), w = unpack(c.w), pc = player(s);
  return {
    ...a, k: String(c.k ?? ''), v: Number(c.v ?? 0), age: age(s, pc),
    best: b?.name ?? '', bestT: b?.t ?? '', bestSaid: b ? saidBy(b) : '', bestF: !!b?.f,
    worst: w?.name ?? '', worstT: w?.t ?? '', worstSaid: w ? saidBy(w) : '', worstF: !!w?.f,
    masks: houseHasMasks(s), senator: !!Number(c.senator ?? 0), year: s.year, did: String(c.did ?? ''), name: String(c.name ?? ''), freed: isFreedman(s),
  };
}
const byId = (s: GameState, x: unknown): Person | undefined => { const p = unpack(x); return p ? s.people[p.pid] : undefined; };

// —— near forty ——
Object.assign(EVENTS, {
  vitae_medium: chain({
    id: 'vitae_medium', image: '🕯', title: (_s, c) => ['Half-Way', 'What You Have Done', 'What You Still Want'][Number(c.n ?? 0)] ?? 'Half-Way',
    valid: (s, c) => !!Number(c.n ?? 0) || (age(s, player(s)) >= 38 && age(s, player(s)) <= 46),
  }, {
    beat: (s, c) => MEDIUM[Number(c.n ?? 0)]?.(told0(s, c)),
    who: (s, c) => (c.did === 'best' ? byId(s, c.b) : c.did === 'worst' ? byId(s, c.w) : undefined),
    more: (_s, c) => (Number(c.n ?? 0) < 2 ? Number(c.n ?? 0) + 1 : undefined),
    picked: (s, c, x) => { if (Number(c.n ?? 0) === 2 && x.k && WANTS[x.k]) s.sflags.wants = x.k; },
  }),
});
// —— the fall ——
/** What the house writes down of it. */
const FELL: Record<string, string> = { bankrupt: 'was sold up in the Forum', soldAway: 'was sold up in the Forum, far from Rome himself', nota: 'went home in brown shoes', exile: 'left Rome by the gate, before it was light' };
const ruinBeat = (s: GameState, c: Ctx): Beat | undefined => RUINS[String(c.k)]?.[Number(c.n ?? 0)]?.(told0(s, c));
const ruined = (id: string): EventDef => ({ ...(id === 'ruina' ? { stage: exileStage } : {}), ...chain({
  id, image: id === 'bankruptcy' ? '📉' : '🚪', title: (_s, c) => RUIN_TITLES[String(c.k)]?.[Number(c.n ?? 0)] ?? 'The Fall',
  // the night fire after a lost war is his own army's: a prisoner has none
  // ...and nobody explains at Rome a war that was lost two years ago
  valid: (s, c) => !(String(c.k) === 'ranks' || String(c.k) === 'war') || (!isCaptive(s) && !(c.at !== undefined && s.stats.monthsPlayed - Number(c.at) > 9)),
}, {
  beat: (s, c) => ruinBeat(s, c),
  who: (s, c) => (byId(s, c.b) ?? bestFriend(s)),
  more: (_s, c) => (Number(c.n ?? 0) + 1 < (RUINS[String(c.k)]?.length ?? 0) ? Number(c.n ?? 0) + 1 : undefined),
  wide: (c) => id === 'ruina' && c.k === 'exile',
  // a condemned man's last night (engine/versurae.ts) comes after the last dinner and before the gate (R547)
  between: (_s, c) => (String(c.k) === 'exile' && Number(c.n ?? 0) === (RUINS.exile?.length ?? 0) - 2 ? 'ver_damno' : undefined),
  picked: (s, c, x) => {
    if (c.k === 'exile') noteLeft(s, c, x.k ?? '');
    const k = String(c.k), last = (RUINS[k]?.length ?? 0) - 1;
    if (Number(c.n ?? 0) !== last || !FELL[k]) return;
    const b = unpack(c.b), f = b?.name ?? (bestFriend(s) ? shortName(bestFriend(s)!) : '');
    s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} ${FELL[k]}${f && k !== 'soldAway' ? `. ${f} came with a basket` : ''}.`);
  },
}) });
const plain = ruined('ruina'), sold = ruined('bankruptcy');
/** The creditors' sale says itself which fall it is; saves from before this had only its first scene. */
const soldCtx = (c: Ctx): Ctx => ({ k: 'bankrupt', ...c });
Object.assign(EVENTS, {
  ruina: plain,
  bankruptcy: {
    ...sold, title: (s: GameState, c: Ctx) => sold.title(s, soldCtx(c)), text: (s: GameState, c: Ctx) => sold.text(s, soldCtx(c)), valid: (s: GameState, c: Ctx) => sold.valid!(s, soldCtx(c)),
    options: sold.options.map((o) => ({
      ...o, labelFn: (s: GameState, c: Ctx) => o.labelFn!(s, soldCtx(c)), hint: (s: GameState, c: Ctx) => o.hint!(s, soldCtx(c)), details: (s: GameState, c: Ctx) => o.details!(s, soldCtx(c)),
      hidden: (s: GameState, c: Ctx) => o.hidden!(s, soldCtx(c)), blocked: (s: GameState, c: Ctx) => o.blocked!(s, soldCtx(c)), effect: (s: GameState, c: Ctx) => o.effect(s, soldCtx(c)),
    })),
  } satisfies EventDef,
  // a boy's estate, or a man with a bed and a lamp: there is no fall in that, only the carts
  sold_small: {
    id: 'sold_small', image: '📉', title: () => 'Bankrupt',
    text: (s: GameState) => isWard(s) ? 'Your guardian comes to the schoolroom himself. He does not sit down. There were debts, he says, and he had thought that there would be time. The house, the farm, your father\'s couches: men have been round with a tablet, and it is all written down. He looks at you as if you were the one who might shout.'
      : 'They come at the second hour, four men and a cart, and it does not take long. A bed, a lamp, a chair. One of them carries out your pot with the soup in it, and stops, and pours it into a bowl, and leaves you the bowl.',
    options: [{ label: 'Start again from nothing.', hint: () => 'Stress +20', effect: (s: GameState) => fx.join('You sleep that night on somebody else\'s floor, and you sleep very well. It is in the morning that you know it', fx.stress(s, 20)) }],
  },
});
// —— the grave ——
const graveOf = (s: GameState, c: Ctx): Grave => {
  const h = player(s);
  return {
    dead: String(c.dead ?? ''), heir: shortName(h), son: h.fatherId === c.deadId || h.motherId === c.deadId, young: age(s, h) < 14, boy: !!s.people[String(c.deadId)] && age(s, s.people[String(c.deadId)]) < 16, quiet: !!Number(c.quiet ?? 0), pyre: s.year < 150,
    steward: String(c.gst ?? 'The steward'), wants: String(c.gwants ?? ''), vow: vowEnd(c.gvow), a: heard(c.ga), b: heard(c.gb), w: heard(c.gw), ...(c.gs ? { field: { did: String(c.gs).split('|')[0], at: String(c.gs).split('|')[1] ?? '' } } : {}), did: String(c.did ?? ''),
    first: ORDER.find((k) => has(c, k)) === String(c.n), at: Number(c.vo ?? 0),
  };
};
/** The speech that was chosen for him (engine/vitaeState.ts), or the first that was ever written. */
function graveBeat(s: GameState, c: Ctx): Beat | undefined {
  const n = String(c.n), g = graveOf(s, c), i = Number(c[`v${n === 'end' ? 'e' : n}`] ?? 0) - 1;
  if (!has(c, n)) return undefined;
  const v = n === 'k' || n === 'm' ? readKin(c[`g${n}`]) : undefined;
  if (v) { const b = SUI[v.rel][v.v].beat(kinTold(v, g)); return g.first ? { ...b, text: `${firstWords(g)}${b.text}` } : b; }
  return ({ a: FIRST, b: SECOND, w: WRONGED } as Record<string, typeof FIRST>)[n]?.[i]?.beat(g) ?? (n === 'end' ? LAST[i]?.(g) : undefined) ?? GRAVE[n]?.(g);
}
const kinTitle = (c: Ctx): string | undefined => { const v = c.n === 'k' || c.n === 'm' ? readKin(c[`g${c.n}`]) : undefined; return v && titleOf(v.rel, !!v.own); };
const ANSWER: Record<string, string> = { true: '"It is true, and it was wrong."', sorry: '"It is true, and he was sorry for it."', reasons: '"He had his reasons."', out: '"Get out."' };
Object.assign(EVENTS, {
  exsequiae: chain({
    id: 'exsequiae', image: '⚱', title: (_s, c) => (c.n === 'a' && (Number(c.quiet ?? 0) || Number(c.py ?? 1) === 0) ? 'At the Grave' : kinTitle(c) ?? GRAVE_TITLES[String(c.n)] ?? 'At the Grave'),
  }, {
    beat: graveBeat,
    who: (s, c) => { const v = c.n === 'k' || c.n === 'm' ? readKin(c[`g${c.n}`]) : heard(c[`g${c.n}`]); return v ? s.people[v.pid] : undefined; },
    more: (_s, c) => nextAt(c, String(c.n)),
    picked: (s, c, x) => {
      const y = yearLabel(s.year), v = heard(c[`g${c.n}`]);
      // what the heir said to his own is thought of again (engine/heresMane.ts)
      const own = c.n === 'k' || c.n === 'm' ? readKin(c[`g${c.n}`]) : undefined;
      if (own) s.sflags.exqAnswer = [s.sflags.exqAnswer, `${own.pid}|${own.rel}|${x.k ?? ''}|${own.name}`].filter(Boolean).slice(-2).join(';');
      if (c.n === 'a' && v) s.player.houseHistory.push(`${y}: Said at the grave of ${c.dead}, by ${v.name}: ${quoted(v)}`);
      if (c.n === 'w' && v) {
        s.player.houseHistory.push(`${y}: Said at the grave of ${c.dead}, by ${v.name}: ${quoted(v)} ${shortName(player(s))} answered: ${ANSWER[x.k ?? ''] ?? '"He had his reasons."'}`);
        // the house remembers whom it answered, and how (engine/heres.ts: the first years of an heir)
        s.sflags.graveWord = `${v.pid}|${x.k ?? ''}`;
      }
      const vow = c.n === 'end' ? vowEnd(c.gvow) : undefined;
      if (vow) s.player.houseHistory.push(`${y}: ${c.dead} had wanted ${vow.want.replace(/^that /, '')}. ${['He never had it.', 'He had some of it.', 'He had it.'][vow.score]}`);
      if (c.n === 'end' && c.gwants) s.player.houseHistory.push(`${y}: At forty ${c.dead} had been asked what he still wanted. He had said ${c.gwants}.${x.k === 'some' ? ' He got some of it.' : ''}`);
    },
  }),
});
