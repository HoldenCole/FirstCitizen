// The one whom the freedman left in slavery, from the second year until it is settled (R555): she is put to work, her
// price moves, she is given away or sold, she writes, she is met in the street; and she is bought, or freed by somebody
// else, or lost. The words are in data/libertusKin.ts. Her price and the buying of her are engine/libertus.ts, and the
// first three years of the woman he calls his wife are engine/libertusUxor.ts.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { freeKin, kinName, kinPrice, kinWhere, setUxor, stillSlave } from './libertus';
import { uxorDue, UXOR_FROM } from './libertusUxor';
import { freedHouse, isFreedman, isFreedSon, patronOf } from './libertusState';
import { AFTER, AT_GRAVE, JUG, KIN_SCENES, SONS_TURN, sonsPicks, type Fate, type KinPick, type KinScene, type KinTold, type LostKin } from '../data/libertusKin';
import { told, type Ctx, type Pick } from './scenae';
import { absMonth } from './courts';
import { atDeath } from './atDeath';
import { age, player, shortName, yearLabel } from './util';
import { clamp } from './rng';

const kinOf = (s: GameState): LostKin | undefined => { const k = s.sflags.libKin; return k && k in KIN_SCENES ? (k as LostKin) : undefined; };
const sceneOf = (s: GameState, id: string): KinScene | undefined => KIN_SCENES[kinOf(s) ?? 'filia'].find((x) => x.id === id);
const did = (s: GameState, id: string): string => (s.sflags.libKinDid ?? '').split('|').find((x) => x.startsWith(`${id}:`))?.slice(id.length + 1) ?? '';
/** Months between a dinner at the patron's and the scene before it; and before she says what freedom is like. */
export const JUG_GAP = 12, AFTER_GAP = 28;

export function kinTold(s: GameState): KinTold {
  const p = patronOf(s), k = kinOf(s), pc = player(s), a = age(s, pc), months = s.stats.monthsPlayed ?? 0;
  return {
    n: kinName(s), P: p ? shortName(p) : 'the old house', price: kinPrice(s), year: s.year, high: !!s.flags.equestrian,
    her: k === 'mater' ? a + 17 : k === 'uxor' ? Math.max(18, a - 3) : 5 + Math.floor(months / 12),
    did: (id) => did(s, id), mercy: p ? clamp(0.4 + p.opinion / 100, 0.15, 0.9) : 0.35,
  };
}
/** The scene that is due, in a quiet month (libertus.ts calls it by the wife's hook). */
export function kinDue(s: GameState, now: number): { id: string; ctx: Ctx } | undefined {
  const k = kinOf(s);
  if (!k) return undefined;
  if (isFreedSon(s)) return !s.sflags.libKinId && !s.sflags.libKinEnd && !did(s, 'son') && !!s.sflags.libKinLeft && age(s, player(s)) >= 17 && (s.player.money >= sonsPrice(s) || now % 24 === 0) ? { id: 'lib_kin_son', ctx: { k: 'son' } } : undefined;
  if (!isFreedman(s)) return undefined;
  if (s.sflags.libKinId) {
    const her = s.people[s.sflags.libKinId];
    if (!her?.alive || did(s, 'after') || now - (s.flags.libKinFree ?? now) < AFTER_GAP || (k === 'uxor' && player(s).spouseId !== her.id)) return undefined;
    return { id: 'lib_kin_after', ctx: { k: 'after' } };
  }
  if (!stillSlave(s) || s.flags.lib_pretium === undefined) return undefined;
  const from = s.flags.libKinAt ?? s.flags.lib_pretium + (k === 'uxor' ? UXOR_FROM[2] : 0), n = s.flags.libKinN ?? 0, next = KIN_SCENES[k][n];
  if (s.flags.equestrian && patronOf(s) && !patronOf(s)!.exiled && !s.sflags.libOwner && !did(s, 'jug') && now - from >= JUG_GAP) return { id: 'lib_kin_jug', ctx: { k: 'jug' } };
  if (!next || now - from < next.gap) return undefined;
  // Praeneste stood a siege for the younger Marius in 82 BC, and Sulla killed its men
  if ((s.year === -82 || s.year === -81) && k !== 'mater' && n >= (k === 'filia' ? 3 : 1)) return undefined;
  return { id: `lib_kin_${next.id}`, ctx: { k: next.id } };
}
/** What her owner asked on the day the freedman died, and where she was: kept as "price|where|his name". */
const left = (s: GameState): string[] => (s.sflags.libKinLeft ?? '300|in another man\'s house|your father').split('|');
const sonsPrice = (s: GameState): number => Number(left(s)[0]) || 300;
setUxor((s, now) => uxorDue(s, now) ?? kinDue(s, now));

const beatOf = (s: GameState, c: Ctx): { title: string; text: string; opts: KinPick[] } | undefined => {
  const k = kinOf(s), id = String(c.k);
  if (!k) return undefined;
  if (id === 'son') { const a = { n: kinName(s), father: left(s)[2], price: sonsPrice(s), where: left(s)[1] }; return { title: 'One More of the House', text: SONS_TURN[k](a).text, opts: sonsPicks(k, a) }; }
  const t = kinTold(s);
  if (id === 'after') return { ...AFTER[k]({ ...t, her: age(s, s.people[s.sflags.libKinId ?? ''] ?? player(s)) }) };
  if (id === 'jug') return { title: 'At His Table', ...JUG[k](t) };
  const x = sceneOf(s, id);
  return x && { title: x.title, ...x.beat(t) };
};
const FATE_HINT: Partial<Record<Fate, string>> = { buy: 'she is free, and lives under your roof', fetched: 'she is free, and lives under your roof', freed: 'she is free, and nobody\'s', dead: 'she dies a slave', lost: 'she is sold out of your reach', keep: 'her price stays as it was' };
/** What he does, by its own word (a thing done to her). */
function fate(s: GameState, f: Fate | undefined, x: KinPick): string {
  if (f === 'buy' || f === 'fetched') { s.flags.libKinPaid = Math.max(0, -(x.g?.money ?? 0)); freeKin(s); return 'She is free, and lives under your roof.'; }
  if (f === 'freed' || f === 'dead' || f === 'lost') { s.sflags.libKinEnd = f; s.flags.libKinEndAt = s.year; s.player.houseHistory.push(`${yearLabel(s.year)}: ${kinLine(s)}`); }
  return '';
}
const make = (sceneId: string, image: string): EventDef => { const def = told({
  id: `lib_kin_${sceneId}`, image, title: (s, c) => beatOf(s, c)?.title ?? 'One of Your Own',
  valid: (s, c) => String(c.k) === 'son' ? isFreedSon(s) && !s.sflags.libKinEnd && !s.sflags.libKinId : isFreedman(s) && (String(c.k) === 'after' ? !!s.sflags.libKinId : stillSlave(s) && s.sflags.libKinEnd === undefined),
}, {
  beat: beatOf, acts: 1,
  then: (s, c, _i, x, out, ok) => {
    const id = String(c.k), p = x as KinPick, sc = sceneOf(s, id), f = ok ? p.fate : p.badFate;
    s.sflags.libKinDid = [s.sflags.libKinDid, `${id}:${p.k ?? ''}`].filter(Boolean).join('|');
    if (id !== 'after') s.flags.libKinAt = absMonth(s);
    if (sc) s.flags.libKinN = KIN_SCENES[kinOf(s)!].indexOf(sc) + 1;
    if (id === 'son') {
      if (f === 'buy') { s.sflags.libKinEnd = 'filius'; s.flags.libKinPaid = sonsPrice(s); s.player.houseHistory.push(`${yearLabel(s.year)}: ${kinLine(s)}`); }
      return out;
    }
    const more = fate(s, f, p);
    if (sc && stillSlave(s)) {
      if (sc.goes) s.sflags.libOwner = sc.goes;
      if (sc.price && f !== 'keep') { s.flags.libKinPct = Math.round((s.flags.libKinPct ?? 100) * sc.price); return `${out} Her price is ${kinPrice(s).toLocaleString('en-US')} denarii now.`; }
    }
    return more ? `${out} ${more}` : out;
  },
});
for (const [i, o] of def.options.entries()) {
  const plain = o.hint!;
  o.hint = (s, c) => {
    const x: (Pick & KinPick) | undefined = beatOf(s, c)?.opts[i], good = x?.fate && FATE_HINT[x.fate], bad = x?.badFate && FATE_HINT[x.badFate];
    const t = plain(s, c);
    if (!good && !bad) return t;
    const [a, b] = t.split('; otherwise ');
    if (b === undefined) return `${t}: ${good}`;
    return `${a}${good ? ` (${good})` : ''}; otherwise ${b}${bad ? ` (${bad})` : ''}`;
  };
}
return def; };
const SCENES: [string, string][] = [...Object.values(KIN_SCENES).flat().map((x): [string, string] => [x.id, x.image]), ['jug', '🍷'], ['after', '🏠'], ['son', '⚱']];
Object.assign(EVENTS, Object.fromEntries(SCENES.map(([id, image]) => [`lib_kin_${id}`, make(id, image)])) satisfies Record<string, EventDef>);

/** He is dead, and she has not been bought: the chronicle says so. */
atDeath.push((s) => {
  if (!isFreedman(s) || !stillSlave(s)) return;
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${kinLine(s)}`);
  s.sflags.libKinLeft = `${kinPrice(s)}|${kinWhere(s)}|${shortName(player(s))}`;
});
// at his funeral she is there, or the want of her is
const succ = EVENTS.succession, base = succ.text;
succ.text = (s, c) => {
  const k = kinOf(s), t = base(s, c);
  if (!k || !freedHouse(s) || s.player.generation !== 2) return t;
  const end = s.sflags.libKinId ? (s.people[s.sflags.libKinId]?.alive || k === 'mater' ? 'bought' : undefined) : (s.sflags.libKinEnd as 'freed' | undefined) ?? '';
  return end === undefined ? t : `${t}\n\n${AT_GRAVE[k][end]}`;
};
/** What became of her, in one line: for the chronicle, for the day of his death, and for the last screen. */
export function kinLine(s: GameState): string {
  const k = kinOf(s);
  if (!k) return '';
  const w = `${kinName(s)}, ${{ filia: 'his daughter', mater: 'his mother', uxor: 'the woman he called his wife' }[k]}`, end = s.sflags.libKinEnd;
  if (s.sflags.libKinId) {
    const her = s.people[s.sflags.libKinId], paid = s.flags.libKinPaid ?? 0;
    return `${w}, was a slave until he bought her${paid ? `, for ${paid.toLocaleString('en-US')} denarii` : ''}. She ${her?.alive ? 'is alive, and free' : 'died free'}.`;
  }
  if (end === 'filius') return `${w}, was a slave until he was dead. His son bought her, for ${(s.flags.libKinPaid ?? 0).toLocaleString('en-US')} denarii, and set her free.`;
  if (end === 'freed') return `${w}, was freed, and not by him. ${k === 'uxor' ? 'She had bought herself, a piece at a time.' : 'It was in another woman\'s will.'}`;
  if (end === 'dead') return `${w}, died a slave. He had never bought her.`;
  if (end === 'lost') return `${w}, was sold to a dealer for the East. He had never bought her, and he never heard where.`;
  return `${w}, was still a slave ${isFreedman(s) || !s.sflags.libKinLeft ? s.sflags.libOwner ?? (patronOf(s) ? kinWhere(s) : 'in the house where he left her') : left(s)[1]}. He had never bought her.`;
}
