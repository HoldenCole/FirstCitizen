// A man with minus forty-seven denarii was asked whether he would give fifteen hundred to old soldiers, and could (R545e).
// Gifts, stakes and treats that a scene offers at a fixed sum are closed to a man who has not got it, with the sum named.
// Losses, fines, ransoms and the cost of a law case are not here: those are taken from a man whether he has them or not.
// The gate never shuts the last door: if nothing else in the scene is open to him, he may go into debt for it.
import type { GameState } from './types';
import { EVENTS, type EventOption } from './events';
import { landCost } from './creditCrisis';

type Ctx = Record<string, string | number>;
/** where the plain words would be wrong */
const WHY: Record<string, (n: string) => string> = { servus_widow: (n) => `You need that rent yourself: you have not ${n} denarii in the house.` };
/** scene: [answer, sum] ... */
type Sum = number | ((s: GameState, c: Ctx) => number);
const COSTS: Record<string, [number, Sum][]> = {
  birth: [[0, 1000]], client_in_trouble: [[1, 800]], omen: [[0, 400]], street_gang: [[1, 200]], philosopher: [[0, 600]], merchant_venture: [[0, 10_000]],
  poet: [[0, 2000]], veterans: [[1, 1500]], friend_loan: [[0, 20_000]], chariot_races: [[0, 1000]], slave_unrest: [[1, 3000]], assassination_plot: [[0, 4000]],
  pestilence: [[1, 3000]], imperial_vows: [[0, 1000]], acq_back_informer: [[0, 1000]], prov_bandits: [[1, 15_000]], conviva_gold: [[2, 2000]], comes_ctesiphon: [[1, 1000]],
  rr_juba: [[1, 1000]], rr_vonones: [[2, 5000]], rr_parthamaspates: [[0, 5000]], rr_pharasmanes: [[1, 3000]], rr_tiridates: [[0, 5000]], rr_aoric: [[0, 3000]],
  hostage_toga: [[0, 1000]], hostage_plea: [[0, 2000]], parentalia_friends: [[0, 300], [1, 200]], officium_son: [[0, 1000]], old_friend: [[2, 300]], walls_mock: [[1, 100]],
  sumptuary_lictor: [[0, 2000]], foster_freedom: [[0, 250]], civitas_granted: [[1, 30]], matrons_appeal: [[0, 3000], [1, 500]], kin_loan: [[0, 500], [1, 500]],
  mig_refugium: [[0, 3000], [1, 1500]], inst_letter: [[1, 300]], inst_wife: [[0, 1000]], inst_home: [[1, 3000]], inst_mors: [[0, 500]], han_mourning: [[2, 3000]],
  han_relief: [[0, 2000]], han_varro: [[2, 3000]], fe_table: [[1, 5000]], post_ambush: [[1, 1500]], kin_stands: [[0, 3000]], kin_brother_share: [[0, 2000]],
  kin_brother_turns: [[0, 2000]], nuptiae_dies: [[2, 1000]], uxor_pit: [[0, 300]], contub_home: [[0, 150]],
  // cycle 6: the same, where nobody had looked
  servus_widow: [[0, 300]], salutatio: [[1, 20]], hwc_lucullus_mutiny: [[0, 20_000]], colq_bridge: [[2, 2000]], comes_isthmus: [[1, 1500]],
  comes_invitatio: [[0, (s) => (s.player.command || s.player.post || s.player.staffPost ? 0 : 1000)]], slave_runs: [[0, 800]], christian_denounced: [[1, 5000]],
  fire_insula: [[0, 3000]], mors_lectus: [[2, 400]], senex_querela: [[0, (_s, c) => Number(c.sum) || 0]], credit_crisis: [[0, landCost]],
};

for (const [id, list] of Object.entries(COSTS)) {
  const ev = EVENTS[id];
  if (!ev) continue;
  const cost = (n: Sum, s: GameState, c: Ctx): number => (typeof n === 'function' ? n(s, c) : n);
  const shut = new Map(list), old = ev.options.map((o) => o.blocked);
  const openElse = (s: GameState, c: Ctx, i: number): boolean => ev.options.some((o, k) => k !== i && !o.last && !o.hidden?.(s, c) && !old[k]?.(s, c) && !(shut.has(k) && s.player.money < cost(shut.get(k)!, s, c)));
  // with every door shut only the cheapest is opened again: a man with 381 may owe for the least of it, not for the most
  const cheapest = (s: GameState, c: Ctx): number => [...shut].filter(([k]) => !ev.options[k]?.hidden?.(s, c) && !old[k]?.(s, c)).sort((a, b) => cost(a[1], s, c) - cost(b[1], s, c))[0]?.[0] ?? -1;
  ev.options = ev.options.map((o, i): EventOption => {
    const sum = shut.get(i);
    if (sum === undefined) return o;
    return { ...o, blocked: (s, c) => {
      const n = cost(sum, s, c), say = n.toLocaleString('en-US');
      return old[i]?.(s, c) ?? (n > 0 && s.player.money < n && (openElse(s, c, i) || cheapest(s, c) !== i) ? WHY[id]?.(say) ?? `You need ${say} denarii.` : null);
    } };
  });
}
