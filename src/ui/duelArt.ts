// The picture of a single combat (R786): the country and the two armies of the front rank's picture (rankArt.ts), and before them
// two men, drawn large, as they stand: what he shows, and, for a moment after each turn, what the two of them did.
import type { Certamen, His, Mine, Sign } from '../engine/conquest/duel';
import type { StageView } from '../engine/stage';
import { dye } from './rankArt';
import * as F from './stageFigures';
import { Cast } from './stageKit';
import { DEFS, drawn, line, n } from './titleScene';

interface Stand { arm: 'sword' | 'low' | 'none'; stride: number; lean: number; x: number; near?: true; squat?: number }
const SHOWS: Record<Sign, Stand> = { arm: { arm: 'sword', stride: 1.15, lean: -3, x: 0 }, crouch: { arm: 'low', stride: 1.4, lean: 6, x: 8, squat: 0.86 }, forward: { arm: 'low', stride: 1.6, lean: 13, x: 20 }, hidden: { arm: 'none', stride: 0.6, lean: 0, x: -4, near: true, squat: 0.94 }, slack: { arm: 'none', stride: 0.5, lean: -7, x: -12 } };
const DOES: Record<His, Stand> = { high: { arm: 'sword', stride: 1.6, lean: 12, x: 30 }, low: { arm: 'low', stride: 1.7, lean: 14, x: 34, squat: 0.86 }, rush: { arm: 'low', stride: 1.8, lean: 16, x: 52, near: true }, cover: { arm: 'none', stride: 0.6, lean: -3, x: -10, near: true, squat: 0.92 }, rest: { arm: 'none', stride: 0.5, lean: -8, x: -26 } };
const MINE_AS: Record<Mine, Stand> = { guard: { arm: 'low', stride: 0.7, lean: -2, x: 0, near: true, squat: 0.94 }, high: DOES.high, low: DOES.low, shove: { arm: 'none', stride: 1.7, lean: 15, x: 48, near: true }, back: { arm: 'low', stride: 0.9, lean: -8, x: -56 } };
const READY: Stand = { arm: 'low', stride: 0.9, lean: 2, x: 0 };
const HOME = 676, HIS_AT = 924, Y = 602, K = 2.95;
const blade = drawn('M -9 -55 L 31 -48.4 L 39 -45.4 L 31 -44 L -10 -50 Z', 'marble', 1) + line('M -8 -59 L -10 -46', 2.6) + F.limb([[-12, -62], [-9, -52]], 5, 'skin');

/** where the two heads are, for their names: of the one who leans, before his feet */
export function duelHeads(d: Certamen, beat?: Mine): { me: { x: number; y: number }; he: { x: number; y: number } } {
  const [m, h] = stands(d, beat), at = (st: Stand, me: boolean, down: boolean, low: boolean) => { const k = low ? 0.72 : st.squat ?? 1, high = down ? 70 : 96 * K * k; return { x: me ? HOME + st.x - (d.over ? 0 : (3 - d.room) * 16) + (low ? -16 : st.lean) * 3.6 : HIS_AT - st.x - (low ? -16 : st.lean) * 3.6, y: Y - high }; };
  return { me: at(m, true, d.me.hp <= 0, !!d.me.off && !beat), he: at(h, false, d.he.hp <= 0, !!d.he.off && !beat) };
}
/** how each of them stands: what he shows before it, and what he did while it is held */
function stands(d: Certamen, beat?: Mine): [Stand, Stand] {
  const back = d.over === 'fled' ? { ...READY, x: -150, lean: -4 } : READY, m = beat ? MINE_AS[beat] : d.over && d.over !== 'won' ? back : READY, h = beat && d.did ? DOES[d.did] : d.over ? { ...READY, arm: d.over === 'lost' ? 'sword' as const : 'low' as const } : SHOWS[d.sign]; return [m, h];
}
export function duelArt(v: StageView, d: Certamen, key: string, beat?: Mine): string {
  const l = v.look, c = new Cast(`${key}f`, v.me), us = l.us && l.us !== 'romans' ? F.foesOf(l.us, l.age, l.year, l.usFolk) : F.romansOf(l.age, l.year), all = F.againstOf(l), foot = all.filter((x) => x.arm !== 'pike' && x.arm !== 'bow'), them = foot.length ? foot : all;
  const roman = !l.us || l.us === 'romans', mine: F.Look = { ...us[0], cloak: dye(l), plume: dye(l), ...(roman ? { helm: us[0].helm === 'ridge' ? 'ridge' as const : 'crested' as const } : {}) }, his: F.Look = { ...them[0], cloak: 'gold', plume: 'gold', ...(l.foe === 'romans' ? { helm: them[0].helm === 'ridge' ? 'ridge' as const : 'crested' as const } : {}) };
  /** `way`: which way he looks. He is drawn standing where his feet are, and leans over them. */
  const man = (who: 'me' | 'he', st: Stand): string => {
    const me = who === 'me', x = (me ? HOME : HIS_AT) + (me ? st.x : -st.x) - (me && !d.over ? (3 - d.room) * 16 : 0), look = me ? mine : his, f = d[who], hit = beat && d.hit[who], q = f.off && !beat ? { ...st, squat: 0.72, lean: -16, arm: 'none' as const } : st;
    if (f.hp <= 0) return c.put(`${who}down`, () => F.fallen(look.tunic ?? 'red', look.shield, look.paint ?? 'red'), x, Y, K, !me);
    const id = `${q.arm}${q.near ? 1 : 0}${q.stride}`, draw = (own: Partial<F.Look> = {}): string => F.warrior({ ...look, ...own, arm: q.arm === 'sword' ? 'sword' : 'none', stride: q.stride, shieldNear: !!q.near }) + (q.arm === 'low' && !q.near ? blade : '');
    const body = me ? c.mine(`d${id}`, (own) => draw(own), x, Y, K) : c.put(`h${id}`, () => draw(), x, Y, K, true);
    return `<g transform="rotate(${me ? q.lean : -q.lean} ${n(x)} ${Y}) translate(0 ${n(Y * (1 - (q.squat ?? 1)))}) scale(1 ${q.squat ?? 1})"><g${hit ? ' class="fg-hit"' : ''}>${body}</g></g>`;
  };
  const [m, h] = stands(d, beat);
  // whoever strikes stands before the other
  const front = beat === 'high' || beat === 'low' || beat === 'shove', out = front ? man('he', h) + man('me', m) : man('me', m) + man('he', h);
  return `<svg class="st-plate" viewBox="0 0 1600 620" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${DEFS}${c.defs()}${out}</svg>`;
}
