// A place on a general's staff (R908). There was one thing a month to do there, and the rest was waiting. Now he has a place, one
// of eight, as an aide or as an officer, and may change it after three months; each has work of its own, two pieces a month; and every month the
// general has a trouble of his own, each once in a life, with three ways out of it, one of which may be his. Work well done brings
// him on in the place: at 4 he has a charge and pay, at 10 he is the man for it, and it leaves him something for good. The words
// are data/officium.ts; what he was there is remembered by the general when they are both at home (engine/dux.ts).
import { CHANGE_AFTER, KNOTS, KNOT_NAME, KNOT_OWN, ROLE, ROLES, STEP_AT, STEP_ODDS, STEP_PAY, WORK_NAME, type Knot, type Role, type RoleId, type Work } from '../data/officium';
import { ACTIONS } from './actions';
import { isCaptive } from './captiveState';
import { absMonth } from './courts';
import { studied } from './education';
import * as fx from './effects';
import { doneIn, staffOf, stepIn, type Officium } from './officiumState';
import { lot, NAMES } from './origoState';
import type { Way } from './papilio';
import { clamp } from './rng';
import { name } from './tabernaculum';
import { chargeOf, tentWar } from './tabernaculumState';
import { NAME_IS } from '../data/tabernaculum';
import type { GameState } from './types';
import { addOpinion, age, log, player, stat } from './util';

const now = absMonth;
const me = (s: GameState): number => age(s, player(s));
const upper = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const minus = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;

export const placeOf = (s: GameState): Officium | undefined => (staffOf(s) ? s.player.officium : undefined);
export const placeName = (r: Role, officer: boolean): string => (officer ? r.officer : r.name);
/** Why he cannot have it. */
export const placeShut = (s: GameState, r: Role): string | undefined => (r.read && !studied(s, 'letters') ? 'You cannot read' : r.from && me(s) < r.from ? `Not before you are ${r.from}` : undefined);

/** He has a place from the first day: the quaestor the stores, anybody else what he is best at. */
export function officiumSync(s: GameState): void {
  const st = staffOf(s); if (!st || !player(s).alive) return;
  const o = s.player.officium, at = now(s);
  if (!o) {
    const own = s.player.staffPost?.role === 'quaestor' ? ROLE.horrea : ROLES.filter((r) => !placeShut(s, r)).sort((a, b) => stepIn(s, b.id) - stepIn(s, a.id) || stat(player(s), b.k) - stat(player(s), a.k))[0];
    s.player.officium = { g: st.id, prov: st.prov, since: at, ...(st.officer ? { officer: 1 as const } : {}), role: own.id, from: at - CHANGE_AFTER, at, did: [] };
  } else {
    if (o.g !== st.id || o.prov !== st.prov) { o.g = st.id; o.prov = st.prov; o.since = at; }
    if (st.officer) o.officer = 1;
    if (o.at !== at) { o.at = at; o.did = []; delete o.knot; }
  }
  const p = s.player.officium!;
  if (!p.knot) {
    const seen = (s.sflags.tab_knots ?? '').split(','), war = tentWar(s);
    const k = KNOTS.filter((x) => !seen.includes(x.id) && (!x.when || (x.when === 'war') === war)).sort((a, b) => lot(s.seed, `kn${a.id}`) - lot(s.seed, `kn${b.id}`))[0];
    if (k) { p.knot = { id: k.id }; s.sflags.tab_knots = [...seen.filter(Boolean), k.id].join(','); }
  }
}
export function officiumMonthly(s: GameState): void {
  if (!staffOf(s) || s.gameOver || isCaptive(s)) return;
  officiumSync(s);
  const o = s.player.officium!, pay = STEP_PAY[stepIn(s, o.role)] - (chargeOf(s) ? NAME_IS.pay : 0);
  if (pay > 0) s.player.money += pay;
}

// ————————————————— The work of the month —————————————————
/** A boy is asked for less. */
const young = (s: GameState): number => Math.max(0, 17 - me(s)) * 0.35;
const oddsFor = (s: GameState, r: Role, k: Role['k'], d: number): number => clamp(fx.checkChance(s, k, d - young(s)) + stepIn(s, r.id) * STEP_ODDS, 0.05, 0.95);
/** Two of the six, and two others the month after. */
export function worksNow(s: GameState): Work[] {
  const o = placeOf(s); if (!o) return [];
  const l = [...ROLE[o.role].works].sort((a, b) => lot(s.seed, `wk${o.role}${a.id}`) - lot(s.seed, `wk${o.role}${b.id}`)), i = ((now(s) % 3) + 3) % 3;
  return l.slice(i * 2, i * 2 + 2);
}
export function workWays(s: GameState): Way[] {
  const o = placeOf(s); if (!o) return [];
  const r = ROLE[o.role];
  return worksNow(s).map((w) => ({ id: w.id, name: w.say, p: oddsFor(s, r, w.k ?? r.k, w.d), gives: `${NAMES[w.k ?? r.k]}: ${w.pay ? `${w.pay} denarii, ` : ''}your name in the army +${WORK_NAME}, and a step on in your place${w.hurt ? `; otherwise health −${w.hurt}` : ''}`, cost: '', why: o.did.includes(w.id) ? 'Done, this month' : undefined }));
}
export const knotNow = (s: GameState): Knot | undefined => KNOTS.find((k) => k.id === placeOf(s)?.knot?.id);
export function knotWays(s: GameState): Way[] {
  const o = placeOf(s), k = knotNow(s); if (!o || !k) return [];
  return k.ways.map((w, i) => { const r = ROLE[w.r], own = o.role === w.r; return { id: String(i), name: w.say, p: clamp(oddsFor(s, r, r.k, w.d) + (own ? KNOT_OWN : 0), 0.05, 0.95), gives: `${NAMES[r.k]}${own ? ', and it is your own work' : ''}: your name in the army +${KNOT_NAME}, his opinion +3; otherwise his opinion −1, stress +3`, cost: '', why: o.knot!.ok !== undefined ? 'It is over, for this month' : undefined }; });
}
const LEAVES: Record<RoleId, (s: GameState) => string[]> = {
  equi: (s) => [fx.improve(s, 'martial'), fx.dignitas(s, 3)], horrea: (s) => [fx.improve(s, 'stewardship'), fx.clients(s, 3)], fores: (s) => [fx.improve(s, 'intrigue'), fx.influence(s, 5)],
  litterae: (s) => [fx.improve(s, 'learning'), fx.influence(s, 4)], verba: (s) => [fx.improve(s, 'oratory'), fx.popularity(s, 5)], exploratio: (s) => [fx.improve(s, 'martial'), fx.popularity(s, 3), fx.dignitas(s, 2)],
  castra: (s) => [fx.improve(s, 'stewardship'), fx.clients(s, 3)], valetudo: (s) => [fx.improve(s, 'learning'), fx.health(s, 5)],
};
/** A piece of work well done in a place; what comes of it, if it is the one that was wanting. */
function onward(s: GameState, r: Role): string {
  const n = (s.flags[`tab_rn_${r.id}`] = doneIn(s, r.id) + 1), lv = stepIn(s, r.id), next = lv + 1;
  if (next > 2 || n < STEP_AT[next]) return '';
  s.flags[`tab_rl_${r.id}`] = next;
  const o = placeOf(s)!; log(s, `On the staff: ${placeName(r, !!o.officer).toLowerCase()}, and ${r.steps[next]}.`, 'war');
  return next === 1 ? ` It has been noticed: ${r.steps[1]}, for ${STEP_PAY[1]} denarii a month.` : ` He says it in front of everybody: from today ${r.steps[2]}, for ${STEP_PAY[2]} denarii a month. ${upper(LEAVES[r.id](s).filter(Boolean).join('; '))}.`;
}
/** The likeliest of them, if he has not said which. */
const best = (l: Way[], id?: string): Way | undefined => (id ? l.find((w) => w.id === id && !w.why) : l.filter((w) => !w.why).sort((a, b) => b.p - a.p)[0]);
const options = (l: Way[]) => l.map((w) => ({ value: w.id, label: w.name, detail: `${Math.round(w.p * 100)}%: ${w.gives}`, disabled: w.why }));

ACTIONS.push(
  {
    id: 'tent_work', name: 'Work in Your Place', category: 'camp', desc: 'You have a place on the staff, and there are two things in it to be done this month.',
    descNow: (s) => { const o = placeOf(s); if (!o) return 'You have a place on the staff, and there are two things in it to be done this month.'; const r = ROLE[o.role], n = doneIn(s, r.id), lv = stepIn(s, r.id); return `${placeName(r, !!o.officer)}: ${r.what} ${lv < 2 ? `${n} of ${STEP_AT[lv + 1]} done well; after that ${r.steps[lv + 1]}.` : 'You are the man for it.'}`; },
    visible: (s) => !!staffOf(s), blocked: (s) => (!placeOf(s) ? 'They have not given you a place yet.' : workWays(s).every((w) => w.why) ? 'You have done what there was to do this month.' : null),
    arg: { kind: 'route', label: 'What will you do?', options: (s) => options(workWays(s)) },
    odds: (s, id) => best(workWays(s), id)?.p,
    run: (s, id) => {
      const o = placeOf(s), w = best(workWays(s), id); if (!o || !w) return 'There is nothing to do.';
      const r = ROLE[o.role], x = r.works.find((y) => y.id === w.id)!, ok = fx.roll(s, w.p); o.did.push(x.id);
      if (!ok) return [x.no, x.hurt ? `${upper(fx.health(s, -x.hurt))}.` : ''].filter(Boolean).join(' ');
      const got = [name(s, WORK_NAME), x.pay ? fx.money(s, x.pay) : ''].filter(Boolean).join('; ');
      return `${x.yes} ${upper(got)}.${onward(s, r)}`;
    },
  },
  {
    id: 'tent_knot', name: 'Help Him with His Trouble', category: 'camp', desc: 'Something is the matter with the general this month.',
    descNow: (s) => knotNow(s)?.text ?? 'Nothing is the matter with the general this month.',
    visible: (s) => !!staffOf(s) && !!knotNow(s), blocked: (s) => (placeOf(s)?.knot?.ok !== undefined ? 'It is over, for this month.' : null),
    arg: { kind: 'route', label: 'How will you help him?', options: (s) => options(knotWays(s)) },
    odds: (s, id) => best(knotWays(s), id)?.p,
    run: (s, id) => {
      const o = placeOf(s), k = knotNow(s), w = best(knotWays(s), id), g = staffOf(s)?.g; if (!o || !k || !w) return 'It is over.';
      const x = k.ways[Number(w.id)], ok = fx.roll(s, w.p); o.knot!.ok = ok ? 1 : 0;
      if (g) addOpinion(g, ok ? 3 : -1);
      return ok ? `${x.yes} ${upper(name(s, KNOT_NAME))}${g ? '; his opinion +3' : ''}.${x.r === o.role ? onward(s, ROLE[x.r]) : ''}` : `${x.no} ${g ? `His opinion ${minus(-1)}; ` : ''}${fx.stress(s, 3)}.`;
    },
  },
  {
    id: 'tent_role', name: 'Take Another Place', category: 'camp', ap: 0, desc: 'There are eight places on the staff. You may have another, if you have had yours for three months.',
    visible: (s) => !!staffOf(s), blocked: (s) => { const o = placeOf(s); if (!o) return 'They have not given you a place yet.'; const left = CHANGE_AFTER - (now(s) - o.from); return left > 0 ? `You have only just got this one: not for another ${left} month${left === 1 ? '' : 's'}.` : null; },
    arg: { kind: 'route', label: 'Which place will you ask for?', options: (s) => roleWays(s).map((w) => ({ value: w.id, label: w.name, detail: w.gives, disabled: w.why })) },
    run: (s, id) => {
      const o = placeOf(s), r = ROLES.find((x) => x.id === id); if (!o || !r || r.id === o.role || placeShut(s, r)) return 'You stay where you are.';
      o.role = r.id; o.from = now(s); o.did = [];
      return `${placeName(r, !!o.officer)}: that is your place now, and ${r.steps[stepIn(s, r.id)]}.`;
    },
  },
);
export function roleWays(s: GameState): Way[] {
  const o = placeOf(s); if (!o) return [];
  return ROLES.map((r) => { const lv = stepIn(s, r.id); return { id: r.id, name: placeName(r, !!o.officer), p: 1, gives: `${r.what} ${NAMES[r.k]} ${Math.round(stat(player(s), r.k))}. ${lv < 2 ? `At the end of it: ${r.leaves}` : 'You have been the man for it'}`, cost: '', why: r.id === o.role ? 'You have it' : placeShut(s, r) }; });
}
