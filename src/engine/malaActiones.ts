// What a man could still do in the worst months (R709): find bread, hide somebody, bury the plate, get a child out. The words
// are data/malaTempora.ts; when it is such a month is engine/malaTempora.ts.
import type { GameState, Person } from './types';
import { BAD, BURY, CINNA, DUG, FIND, HIDE, HOME_AGAIN, SEND, TAKEN } from '../data/malaTempora';
import { ACTIONS, type ActionDef } from './actions';
import * as fx from './effects';
import { notNow, shutIn } from './malaTempora';
import { chance } from './rng';
import { addRelation, age, gentes, log, player, sgn } from './util';

const pct = (p: number): string => `${Math.round(p * 100)}%`;
/** Few and small, beside what the great days themselves do. */
export const MALA = { bread: { cost: 300, health: 3, stress: -5, fail: 4 }, hide: { rel: 12, dig: 2, fail: 8, fine: 1500 }, bury: { stress: -4 }, child: { cost: 200, stress: -8, fail: 6, op: 12 }, loot: { p: 0.35, share: 0.08, most: 6000, stress: 6 } } as const;
const HIDE_AT: Record<string, number> = { siege: 5, sack: 5, lists: 7, soldiers: 6 };

/** A house that has a man to hide: the one whose turn it is, never his own. */
function hunted(s: GameState): { id: string; name: string } | undefined {
  const fams = Object.values(s.families).filter((f) => !f.isPlayer).sort((a, b) => a.id.localeCompare(b.id));
  const f = fams[Math.abs(s.seed + s.year * 5 + s.month) % Math.max(1, fams.length)];
  return f && { id: f.id, name: `the ${gentes(f.nomen)}` };
}
/** His youngest at home who is too big to be carried and too small to fight. */
const small = (s: GameState): Person | undefined => player(s).childrenIds.map((id) => s.people[id]).filter((p) => p?.alive && age(s, p) >= 2 && age(s, p) < 16).sort((a, b) => b.birthYear - a.birthYear)[0];
const childName = (p: Person): string => (p.gender === 'f' ? p.nomen : p.praenomen);
const sent = (s: GameState): Person | undefined => s.people[s.sflags.malaChild ?? ''];

const four = (a: Omit<ActionDef, 'category' | 'visible'> & { ok?: (s: GameState) => boolean }): ActionDef => ({ ...a, category: 'self', visible: (s) => !!shutIn(s) && (a.ok?.(s) ?? true) });
const once = (s: GameState, k: string): boolean => s.flags[k] === s.stats.monthsPlayed;
ACTIONS.push(
  four({
    id: 'mala_bread', name: 'Find Bread', desc: 'There is a price for everything, and nobody will say where it is sold.',
    cost: () => MALA.bread.cost, blocked: (s) => (once(s, 'malaBread') ? 'You have been out for it this month.' : null),
    odds: (s) => fx.checkChance(s, 'stewardship', 5),
    gain: () => `Health +${MALA.bread.health}, stress ${sgn(MALA.bread.stress)}; if there is none, stress +${MALA.bread.fail} and the money stays in your purse.`,
    run: (s) => {
      const b = shutIn(s)!, find = b.id === 'cinna' ? CINNA.find : FIND[b.kind]; s.flags.malaBread = s.stats.monthsPlayed;
      return fx.roll(s, fx.checkChance(s, 'stewardship', 5)) ? fx.join(find[0], fx.money(s, -MALA.bread.cost), fx.health(s, MALA.bread.health), fx.stress(s, MALA.bread.stress)) : fx.join(find[1], fx.stress(s, MALA.bread.fail));
    },
  }),
  four({
    id: 'mala_hide', name: 'Hide a Man', ok: (s) => !!hunted(s), desc: 'Somebody is at the garden door, and somebody else will be at the front one before long.',
    blocked: (s) => (once(s, 'malaHide') ? 'There is somebody under your stairs already.' : null),
    odds: (s) => fx.checkChance(s, 'intrigue', HIDE_AT[shutIn(s)?.kind ?? 'siege']),
    gain: (s) => `One of ${hunted(s)?.name}. ${pct(fx.checkChance(s, 'intrigue', HIDE_AT[shutIn(s)?.kind ?? 'siege']))}: he lives, and his house's regard for yours +${MALA.hide.rel}, dignitas +${MALA.hide.dig}. If he is found: up to ${MALA.hide.fine.toLocaleString('en-US')} denarii, stress +${MALA.hide.fail}, and his house still knows that you tried (regard +${MALA.hide.rel / 2}).`,
    run: (s) => {
      const k = shutIn(s)!.kind, hide = shutIn(s)!.id === 'cinna' ? CINNA.hide : HIDE[k], h = hunted(s)!; s.flags.malaHide = s.stats.monthsPlayed;
      const ok = fx.roll(s, fx.checkChance(s, 'intrigue', HIDE_AT[k])), t = hide[ok ? 0 : 1].replaceAll('HOUSE', h.name), d = ok ? MALA.hide.rel : MALA.hide.rel / 2;
      addRelation(s, h.id, d);
      const rel = `Regard of ${h.name} +${d}`;
      return ok ? fx.join(t, rel, fx.dignitas(s, MALA.hide.dig)) : fx.join(t, fx.money(s, -Math.min(MALA.hide.fine, Math.max(0, Math.round(s.player.money)))), fx.stress(s, MALA.hide.fail), rel);
    },
  }),
  four({
    id: 'mala_bury', name: 'Bury the Plate', desc: 'What is in the ground cannot be carried off, if you remember where it is.',
    blocked: (s) => (s.flags.malaBuried ? 'It is buried.' : null),
    gain: () => `Stress ${sgn(MALA.bury.stress)}. Whoever breaks in while this lasts finds nothing worth carrying.`,
    run: (s) => { s.flags.malaBuried = 1; return fx.join(BURY[shutIn(s)!.kind], fx.stress(s, MALA.bury.stress)); },
  }),
  four({
    id: 'mala_child', name: 'Get a Child Out', ok: (s) => !!small(s) || !!sent(s), desc: 'Somebody goes out of the gate today who has room for one more, if it is a small one.',
    cost: () => MALA.child.cost, blocked: (s) => (sent(s) ? `${childName(sent(s)!)} is out of it already.` : once(s, 'malaTry') ? 'Not twice in a month.' : null),
    odds: (s) => fx.checkChance(s, 'intrigue', 5),
    gain: (s) => `${small(s) ? childName(small(s)!) : 'The child'} is safe until it is over: stress ${sgn(MALA.child.stress)}, and a child who does not forget it. If it fails, stress +${MALA.child.fail}.`,
    run: (s) => {
      const p = small(s), k = shutIn(s)!.kind; s.flags.malaTry = s.stats.monthsPlayed;
      if (!p) return 'There is nobody to send.';
      const ok = fx.roll(s, fx.checkChance(s, 'intrigue', 5)), t = SEND[k][ok ? 0 : 1].replaceAll('CHILD', childName(p));
      if (ok) s.sflags.malaChild = p.id;
      return fx.join(t, fx.money(s, -MALA.child.cost), fx.stress(s, ok ? MALA.child.stress : MALA.child.fail));
    },
  }),
);

/** Monthly, after everything else has been asked: what belongs to a quiet year is not asked, the looters come, and when it is
 *  over the plate is dug up and the child comes home. */
export function malaMonthly(s: GameState): void {
  if (s.gameOver || !player(s)?.alive) return;
  s.pending = s.pending.filter((e) => !notNow(s, e.eventId));
  const w = shutIn(s);
  if (w) {
    if (w.kind === 'lists' || once(s, 'malaLoot') || !chance(s, MALA.loot.p)) return;
    s.flags.malaLoot = s.stats.monthsPlayed;
    const hid = !!s.flags.malaBuried, lost = hid ? 0 : Math.min(MALA.loot.most, Math.max(0, Math.round((s.player.money * MALA.loot.share) / 10) * 10));
    log(s, fx.join(TAKEN[w.kind][hid || !lost ? 1 : 0], lost ? fx.money(s, -lost) : '', fx.stress(s, hid ? 1 : MALA.loot.stress)), 'bad');
    return;
  }
  if (BAD.every((b) => s.year * 12 + s.month > b.shut[1][0] * 12 + b.shut[1][1] || s.year * 12 + s.month < b.shut[0][0] * 12 + b.shut[0][1])) {
    if (s.flags.malaBuried) { delete s.flags.malaBuried; log(s, DUG, 'good'); }
    const p = sent(s);
    if (p) { delete s.sflags.malaChild; if (p.alive) { p.opinion = Math.min(100, p.opinion + MALA.child.op); log(s, `${HOME_AGAIN.replace('CHILD', childName(p))} (${childName(p)}'s opinion of you +${MALA.child.op})`, 'family'); } }
  }
}
