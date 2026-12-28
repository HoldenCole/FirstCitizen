// A season in the ranks, played on the soldier's own page (R725). One thing is to be had, and the man in the next tent wants it
// too. Three things a month: a duty (odds, steps on the road, a price), one of the seven in the tent, the centurion, or the
// other man. What he means to do is seen beforehand, and can be stopped. Who comes first to the standard has it; else the
// centurion decides on the day, and the chance is always shown. No text of its own beyond labels and single lines.
import type { GameState, StatKey } from './types';
import { DUTIES, GIFT, PRIZES, QUIET, WANTS, type Duty, type Prize, type Season } from '../data/papilio';
import { PRAENOMINA_M } from '../data/names';
import * as fx from './effects';
import { growthChance, learnPart, mastered } from './actions';
import { chance, clamp, pick, rand, randInt } from './rng';
import { fortAge } from './castellumState';
import { enemyHere, makeComrade, nickOf } from './soldierState';
import { CAMPAIGNS_FOR, RENOWN_FOR, promotionBlock, rankIn } from './soldier';
import { giftOf, RANK_SHORT, tentOf, type Contest, type Plan, type Rival, type Tent, type TentMan, type Want } from './papilioState';
import { log, player, stat } from './util';
import { STAT_NAMES } from './util';
import { absMonth } from './courts';

export const NEED = 10, TENT = 7;
const TIRED = 0.1, WANT_ALL = Object.keys(WANTS) as Want[];
const RIVAL_NOMINA = ['Fannius', 'Caesius', 'Oppius', 'Saufeius', 'Vettienus', 'Rubrius', 'Magius', 'Arrius', 'Decius', 'Laberius', 'Novius', 'Tillius'];
const RIVAL_NICKS = ['the Fox', 'Redbeard', 'the Heron', 'Stork', 'Long Tooth', 'the Fuller', 'Gallus', 'Hook', 'Pockmark', 'the Rake'];
const now = (s: GameState) => s.stats.monthsPlayed;
export const seasonIn = (s: GameState): Season => {
  const sol = s.player.soldier!, war = s.world.wars.some((w) => w.province === sol.province && enemyHere(s, w));
  return war && s.month >= 3 && s.month <= 8 ? 'summer' : fortAge(s) || (s.month >= 3 && s.month <= 8) ? 'fort' : 'winter';
};
export const seasonWord = (s: GameState): string => ({ summer: 'On campaign', winter: 'In winter quarters', fort: fortAge(s) ? 'In the fort' : 'In garrison' })[seasonIn(s)];
/** Who gives the prizes: a man's centurion, or over a centurion the first spear, or over him the general. */
export const judgeWord = (s: GameState): string => { const r = s.player.soldier?.rank ?? 0; return r >= 5 ? 'the general' : r >= 3 ? 'the first spear' : 'the centurion'; };

// ——— the tent ———
function newRival(s: GameState, old?: string): Rival {
  const own = player(s).nomen, nick = pick(s, RIVAL_NICKS.filter((n) => !old?.endsWith(n)));
  return { n: `${pick(s, PRAENOMINA_M)} ${pick(s, RIVAL_NOMINA.filter((n) => n !== own))}, called ${nick}`, seed: randInt(s, 1, 99999), won: 0, lost: 0 };
}
const fresh = (s: GameState, n: string): TentMan => ({ n, k: clamp(Math.round((s.player.soldier?.bond ?? 20) * 0.7) + randInt(s, 0, 14), 5, 70), side: 0 });
/** The page is open on a man in the ranks: his tent is made, seven men and the other man (ui/store.ts), and only then. */
export function tentBegin(s: GameState): void {
  const sol = s.player.soldier;
  if (!sol || sol.tent || !player(s).alive) return;
  sol.tent = { men: [], beside: ['', ''], rival: { n: '', seed: 0, won: 0, lost: 0 }, offer: [], learn: {}, last: '', news: [], care: 'work' };
  sol.tent.rival = newRival(s);
  if (s.flags.fightDetail === undefined) s.flags.fightDetail = 1; // his fights are played, until he says otherwise
  sync(s);
  sol.tent!.offer = prizesFor(s);
}
/** The seven are the men of the roll: who is gone from it is gone, and who came has a bed. */
function sync(s: GameState): string[] {
  const sol = s.player.soldier!, t = sol.tent!, gone: string[] = [];
  while (sol.comrades.length < TENT) sol.comrades.push(makeComrade(s));
  t.men = t.men.filter((m) => sol.comrades.includes(m.n) || (gone.push(m.n), false));
  for (const n of sol.comrades) if (!t.men.some((m) => m.n === n)) t.men.push(fresh(s, n));
  for (const m of t.men) if (m.hurt !== undefined && m.hurt <= now(s)) delete m.hurt;
  const fit = t.men.filter((m) => m.hurt === undefined), names = fit.map((m) => m.n);
  const best = [...fit].sort((a, b) => b.k - a.k).map((m) => m.n);
  t.beside = t.beside.map((n) => (names.includes(n) ? n : '')) as [string, string];
  t.beside = t.beside.map((n, i) => n || best.find((x) => !t.beside.includes(x) && (i === 0 || x !== t.beside[0])) || '') as [string, string];
  if (t.beside[0] && t.beside[0] === t.beside[1]) t.beside[1] = best.find((x) => x !== t.beside[0]) ?? '';
  return gone;
}
/** He sets who stands on his left (0) or on his right (1) when it comes to a fight. */
export function standBeside(s: GameState, i: number, at: 0 | 1): void {
  const t = tentOf(s), m = t?.men[i];
  if (!t || !m || m.hurt !== undefined) return;
  const other = (1 - at) as 0 | 1;
  if (t.beside[other] === m.n) t.beside[other] = t.beside[at];
  t.beside[at] = m.n;
}
/** Who can stand in the rank, the two beside him first (engine/pugna.ts). */
export function inTheRank(s: GameState): { names: string[]; gifts: Record<string, ReturnType<typeof giftOf>> } | undefined {
  const t = tentOf(s); if (!t) return undefined;
  sync(s);
  const fit = t.men.filter((m) => m.hurt === undefined).map((m) => m.n), names = [...t.beside.filter((n) => fit.includes(n)), ...fit.filter((n) => !t.beside.includes(n))];
  return { names: names.map(nickOf), gifts: Object.fromEntries(names.map((n) => [nickOf(n), giftOf(n)])) };
}
/** After the fight: those who came back hurt lie with the surgeon for a month or three. */
export function tentHurt(s: GameState, nicks: string[]): void {
  const t = tentOf(s); if (!t) return;
  for (const m of t.men) if (nicks.includes(nickOf(m.n))) m.hurt = now(s) + randInt(s, 1, 3);
  sync(s);
}

/** Who was not reached is dead, and his bed is another man's. The first of them has his own scene (contubernium.ts); the rest are written down. */
export function tentFallen(s: GameState, nicks: string[]): string[] {
  const sol = s.player.soldier!, out: string[] = [];
  for (const k of nicks) { const i = sol.comrades.findIndex((x) => nickOf(x) === k); if (i < 0) continue; const [n] = sol.comrades.splice(i, 1); sol.comrades.push(makeComrade(s)); sol.bond = clamp(sol.bond - 3, 0, 100); log(s, `${n}, of your tent, is dead.`, 'war'); out.push(k); }
  return out;
}

// ——— what is to be had ———
/** The next rank is open to him, or would be with a little more renown. */
export function rankNear(s: GameState): boolean {
  const sol = s.player.soldier!, up = sol.rank + 1;
  if (sol.rank >= 5 || sol.campaigns < CAMPAIGNS_FOR[up] || absMonth(s) - (s.flags.promoDeclined ?? -1e6) < 12 || absMonth(s) - (s.flags.lastPromo ?? -1e6) < 7) return false;
  const was = sol.renown; sol.renown = Math.max(was, Math.min(RENOWN_FOR[up], was + RANK_SHORT));
  const free = !promotionBlock(s); sol.renown = was;
  return free;
}
function prizesFor(s: GameState): string[] {
  const sol = s.player.soldier!, at = seasonIn(s), last = tentOf(s)?.end?.prize, pool = PRIZES.filter((p) => sol.rank >= p.r[0] && sol.rank <= p.r[1] && (!p.at || p.at.includes(at)) && p.id !== last && !(p.gains.learn && mastered(s, p.gains.learn[0])));
  const out: string[] = rankNear(s) ? ['rank'] : [];
  while (out.length < 3 && pool.length) out.push(pool.splice(randInt(s, 0, pool.length - 1), 1)[0].id);
  return [...out, QUIET.id];
}
const RANK_PRIZE: Prize = { id: 'rank', name: '', r: [0, 4], months: 3, gains: {} };
export const prizeOf = (id: string): Prize => (id === 'rank' ? RANK_PRIZE : PRIZES.find((p) => p.id === id) ?? QUIET);
export const prizeName = (s: GameState, id: string): string => { const sol = s.player.soldier!; return id === 'rank' ? `The rank of ${rankIn(sol, sol.rank + 1).name.toLowerCase()}` : prizeOf(id).name; };
const sign = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;
export function gainsText(s: GameState, id: string): string {
  if (id === 'rank') { const sol = s.player.soldier!; return `${rankIn(sol, sol.rank + 1).pay} denarii a month, not ${rankIn(sol).pay}`; }
  const g = prizeOf(id).gains, out = [g.renown && `renown ${sign(g.renown)}`, g.regard && `regard ${sign(g.regard)}`, g.money && `${g.money * (1 + (s.player.soldier?.rank ?? 0))} denarii`, g.corn && `health +2 a month for ${g.corn} months`, g.health && `health ${sign(g.health)}`, g.stress && `stress ${sign(g.stress)}`, g.bond && `bond ${sign(g.bond)}`, g.trust && `every man's trust ${sign(g.trust)}`, g.learn && `${STAT_NAMES[g.learn[0]].toLowerCase()} ${Math.round(g.learn[1] * 100)}% of a point`].filter(Boolean) as string[];
  return out.join(', ') || 'the months pass, and nobody bothers you';
}
export function choosePrize(s: GameState, id: string): void {
  const t = tentOf(s); if (!t || t.c || !t.offer.includes(id)) return;
  const p = prizeOf(id);
  t.c = { prize: id, me: 0, him: id === 'quiet' ? 0 : 1, day: p.months, duties: [], plans: [], done: [], tired: 0, wine: 0, aid: 0 };
  t.offer = []; delete t.end; delete t.ok; t.last = ''; t.news = [];
  for (const m of t.men) { delete m.used; m.side = m.k >= 60 ? 1 : 0; }
  if (id !== 'quiet') { const his = t.men.filter((m) => m.side === 0).sort((a, b) => a.k - b.k).slice(0, 2); for (const m of his) if (chance(s, 0.6)) m.side = -1; }
  openMonth(s, t, t.c);
}
export const quietNow = (t: Tent): boolean => t.c?.prize === 'quiet';
/** He has had enough of quiet. */
export function endQuiet(s: GameState): void { const t = tentOf(s); if (t && quietNow(t)) { delete t.c; t.offer = prizesFor(s); t.last = ''; delete t.ok; } }

const dutyOf = (id: string): Duty => DUTIES.find((d) => d.id === id) ?? DUTIES[0];
export const dutyName = (id: string): string => dutyOf(id).name;
function openMonth(s: GameState, t: Tent, c: Contest): void {
  const sol = s.player.soldier!, at = seasonIn(s), had = c.duties, pool = DUTIES.filter((d) => d.at.includes(at) && sol.rank >= d.r[0] && sol.rank <= d.r[1] && !(d.id === 'complaint' && sol.rank > 1));
  c.done = []; c.tired = 0; c.duties = []; c.plans = [];
  const free = pool.filter((d) => !had.includes(d.id)), from = free.length >= 3 ? free : pool;
  // three of them, and never three of one skill or one size
  while (c.duties.length < 3 && from.length) { const left = from.filter((d) => !c.duties.includes(d.id)), other = left.filter((d) => !c.duties.some((x) => dutyOf(x).stat === d.stat || dutyOf(x).n === d.n)), alike = left.filter((d) => !c.duties.some((x) => dutyOf(x).stat === d.stat)); const l = other.length ? other : alike.length ? alike : left; if (!l.length) break; c.duties.push(l[randInt(s, 0, l.length - 1)].id); }
  for (const m of t.men) delete m.want;
  const fit = t.men.filter((m) => m.hurt === undefined);
  for (let k = 0; k < 2 && fit.length; k++) { const m = fit.splice(randInt(s, 0, fit.length - 1), 1)[0]; m.want = pick(s, WANT_ALL.filter((w) => !t.men.some((x) => x.want === w))); }
  if (quietNow(t)) return;
  // what the other man means to do: a duty he can be beaten to, a man he can be kept from, a tale that can be answered
  const kinds: Plan['what'][] = ['duty', 'man', 'tale'], a = pick(s, kinds), b = pick(s, kinds.filter((x) => x !== a));
  for (const what of [a, b]) {
    if (what === 'duty') c.plans.push({ what, at: [...c.duties].sort((x, y) => dutyOf(y).n - dutyOf(x).n)[0] });
    else if (what === 'tale') c.plans.push({ what, at: '' });
    else { const m = pick(s, t.men.filter((x) => x.side >= 0 && x.hurt === undefined)); if (m) c.plans.push({ what, at: m.n }); }
  }
}

// ——— the skill, learnt by parts ———
/** What a man learns by doing is as much, by and by, as the dice used to give him (engine/actions.ts learnPart). */
export const learn = (s: GameState, _t: Tent, k: StatKey, by = growthChance(s, k)): string => { s.player.lastStudy[k] = s.stats.monthsPlayed; return mastered(s, k) ? '' : learnPart(s, k, by); };

// ——— what he can do ———
export interface Way { id: string; name: string; /** 1 is certain */ p: number; gives: string; cost: string; why?: string; /** his skill for it */ stat?: StatKey; n?: number }
const left = (s: GameState): string | undefined => (s.pending.length ? 'Something is waiting for you' : s.player.actionsLeft <= 0 ? 'No time left this month' : undefined);
const costText = (c: { health?: number; stress?: number; money?: number }): string => [c.health && `health −${c.health}`, c.stress && `stress +${c.stress}`, c.money && `${c.money} denarii`].filter(Boolean).join(', ');
export function dutyOdds(s: GameState, id: string): number {
  const c = tentOf(s)!.c!, d = dutyOf(id), his = c.plans.some((p) => p.what === 'duty' && p.at === id && !p.off);
  return clamp(fx.checkChance(s, d.stat, 2 + d.n * 2) + c.aid - c.tired * TIRED - (his ? 0.1 : 0), 0.08, 0.95);
}
export function dutiesNow(s: GameState): Way[] {
  const t = tentOf(s), c = t?.c; if (!t || !c) return [];
  return c.duties.map((id) => { const d = dutyOf(id), his = c.plans.some((p) => p.what === 'duty' && p.at === id && !p.off), why = c.done.includes(id) ? 'done' : left(s) ?? (!c.spare && d.cost.money && s.player.money < d.cost.money ? 'not enough money' : undefined);
    return { id, name: d.name, p: dutyOdds(s, id), stat: d.stat, n: d.n, gives: quietNow(t) ? '' : his ? 'he will be there' : '', cost: c.spare ? 'he carries it for you' : costText(d.cost), ...(why ? { why } : {}) }; });
}
const say = (t: Tent, ok: boolean | undefined, ...parts: string[]): void => { t.last = fx.join(...parts.filter(Boolean)); if (ok === undefined) delete t.ok; else t.ok = ok ? 1 : 0; };
const spend = (s: GameState): void => { s.player.actionsLeft--; };
const regard = (s: GameState, n: number): string => { const sol = s.player.soldier!, was = sol.regard; sol.regard = clamp(was + n, 0, 100); return sol.regard === was ? '' : `regard ${sign(Math.round(sol.regard - was))}`; };
export function doDuty(s: GameState, id: string): void {
  const t = tentOf(s), c = t?.c, w = dutiesNow(s).find((x) => x.id === id);
  if (!t || !c || !w || w.why) return;
  const d = dutyOf(id), ok = rand(s) < w.p, paid = c.spare ? [] : [d.cost.health ? fx.health(s, -Math.min(d.cost.health, Math.max(0, player(s).health - 10))) : '', d.cost.stress ? fx.stress(s, d.cost.stress) : '', d.cost.money ? fx.money(s, -d.cost.money) : ''];
  spend(s); c.done.push(id); c.tired++; c.aid = 0; delete c.spare;
  const plan = c.plans.find((p) => p.what === 'duty' && p.at === id && !p.off);
  if (ok && !quietNow(t)) c.me += d.n;
  if (ok && plan) plan.off = 1;
  say(t, ok, quietNow(t) ? (ok ? 'Well done' : 'It could have gone better') : ok ? `${d.n} step${d.n > 1 ? 's' : ''} forward${plan ? ', and he gets nothing by it' : ''}` : 'It goes badly, and you stay where you are', learn(s, t, d.stat), regard(s, ok ? 2 : 1), ...paid);
  goal(s);
}
/** What can be done with a man of the tent. */
export function waysWith(s: GameState, i: number): Way[] {
  const t = tentOf(s), c = t?.c, m = t?.men[i]; if (!t || !c || !m) return [];
  const none = left(s), out: Way[] = [], busy = c.done.includes(m.n) ? 'you have been with him this month' : undefined, he = c.plans.some((p) => p.what === 'man' && p.at === m.n && !p.off), wonBy = (n: number) => (quietNow(t) ? '' : m.side === 1 ? (he ? ', and he stays yours' : '') : n === 1 ? (m.side === 0 ? ', and he is with you' : ', and he leaves the other man') : '');
  if (m.want) { const w = WANTS[m.want], why = none ?? busy ?? (m.want === 'coin' && s.player.money < 6 ? 'not enough money' : m.want === 'wine' && s.player.money < 3 ? 'not enough money' : m.want === 'letter' && stat(player(s), 'learning') < 4 ? 'you cannot write well enough' : undefined); out.push({ id: 'want', name: w.name, p: 1, gives: `trust +16${wonBy(1)}`, cost: w.cost, ...(why ? { why } : {}) }); }
  { const why = none ?? busy ?? (m.hurt !== undefined ? 'he is with the surgeon' : undefined); out.push({ id: 'talk', name: 'Sit with him', p: talkOdds(s, m), gives: `trust +6${m.side === 1 ? (he ? ', and he stays yours' : '') : ''}${m.side < 1 ? wonBy(1) : ''}`, cost: 'the evening', ...(why ? { why } : {}) }); }
  { const g = giftOf(m.n), why = m.used ? 'he has done it this season' : m.hurt !== undefined ? 'he is with the surgeon' : quietNow(t) && !['heart', 'blade', 'mule', 'luck'].includes(g) ? 'nothing to do it for' : m.k < 40 ? `he does not trust you enough (${Math.round(m.k)} of 40)` : s.pending.length ? 'Something is waiting for you' : giftBlock(t, c, g); out.push({ id: 'gift', name: 'Ask him for a favour', p: 1, gives: GIFT[g].camp, cost: 'trust −12; takes none of your time', ...(why ? { why } : {}) }); }
  return out;
}
const giftBlock = (t: Tent, c: Contest, g: string): string | undefined => (g === 'shield' && !c.plans.some((p) => p.what === 'tale' && !p.off) ? 'nobody is telling tales' : g === 'eyes' && !c.plans.some((p) => p.what === 'duty' && !p.off) ? 'the other man has no duty in hand' : g === 'tongue' && !t.men.some((m) => m.side < 1) ? 'they are all yours' : g === 'ram' && c.him < 1 ? 'he has nowhere to go back to' : undefined);
export const talkOdds = (s: GameState, m: TentMan): number => clamp(fx.checkChance(s, 'oratory', 6) + m.k / 250 - (m.side < 0 ? 0.15 : 0), 0.1, 0.95);
export function withMan(s: GameState, i: number, way: string): void {
  const t = tentOf(s), c = t?.c, m = t?.men[i], w = waysWith(s, i).find((x) => x.id === way), sol = s.player.soldier;
  if (!t || !c || !m || !sol || !w || w.why) return;
  const N = nickOf(m.n).replace(/^the /, 'The '), plan = c.plans.find((p) => p.what === 'man' && p.at === m.n && !p.off);
  if (way === 'gift') {
    const g = giftOf(m.n); m.used = 1; m.k = clamp(m.k - 12, 0, 100);
    let more = '';
    if (g === 'shield') { const p = c.plans.find((x) => x.what === 'tale'); if (p) p.off = 1; } else if (g === 'mule') c.spare = 1; else if (g === 'eyes') { const p = c.plans.find((x) => x.what === 'duty'); if (p) p.off = 1; } else if (g === 'luck') c.aid += 0.25; else if (g === 'ram') c.him = Math.max(0, c.him - 1);
    else if (g === 'tongue') { const o = t.men.filter((x) => x.side < 1 && x !== m).sort((a, b) => b.k - a.k)[0] ?? m; o.side = 1; more = `${nickOf(o.n).replace(/^the /, 'The ')} is with you`; } else if (g === 'heart') more = fx.join(fx.health(s, 4), fx.stress(s, -8)); else more = learn(s, t, 'martial', 0.5);
    say(t, true, `${N} ${GIFT[g].camp.split(':')[0]}`, more); return;
  }
  spend(s); c.done.push(m.n);
  const wins = () => { if (plan) plan.off = 1; if (!quietNow(t)) m.side = 1; };
  sol.bond = clamp(sol.bond + 2, 0, 100);
  if (way === 'want') {
    const k = m.want!, paid = k === 'watch' ? fx.stress(s, 4) : k === 'coin' ? fx.money(s, -6) : k === 'word' ? regard(s, -2) : k === 'wine' ? fx.join(fx.money(s, -3), fx.health(s, -1)) : '';
    m.k = clamp(m.k + 16, 0, 100); delete m.want; wins();
    say(t, true, `${N} will not forget it: trust ${Math.round(m.k)}`, k === 'letter' ? learn(s, t, 'learning', growthChance(s, 'learning') / 2) : '', paid);
  } else {
    const ok = rand(s) < w.p; m.k = clamp(m.k + 6, 0, 100);
    if (ok) wins();
    say(t, ok, ok ? (quietNow(t) ? `${N} talks till the fire is out` : `${N} is with you`) : `${N} listens, and stays where he is`, `trust ${Math.round(m.k)}`, learn(s, t, 'oratory', growthChance(s, 'oratory') * 0.4), fx.stress(s, -3));
  }
}
/** With the centurion, and with the man himself. */
export function waysAbove(s: GameState): Way[] {
  const t = tentOf(s), c = t?.c, sol = s.player.soldier; if (!t || !c || !sol) return [];
  const none = left(s), price = 8 * (1 + c.wine) * (1 + Math.floor(sol.rank / 2)), once = (id: string) => (c.done.includes(id) ? 'done this month' : undefined), tale = c.plans.some((p) => p.what === 'tale' && !p.off), quiet = quietNow(t);
  const add = (w: Way, why?: string): Way => ({ ...w, ...(none ?? why ? { why: none ?? why } : {}) });
  return [
    ...(quiet ? [] : [add({ id: 'wine', name: 'Send him a jar of wine', p: 1, gives: '1 step', cost: `${price} denarii; dearer each time` }, once('wine') ?? (s.player.money < price ? 'not enough money' : undefined))]),
    ...(tale ? [add({ id: 'answer', name: 'Get your word in first', p: clamp(fx.checkChance(s, 'oratory', 5) + sol.regard / 300, 0.1, 0.95), gives: 'the tale is not believed', cost: 'stress +2' }, once('answer'))] : []),
    add({ id: 'ask', name: 'Ask him how it is done', p: 1, gives: 'your next duty +20%, regard +1', cost: 'nothing else' }, once('ask') ?? (c.aid > 0 ? 'you know already' : undefined)),
  ];
}
export function waysAgainst(s: GameState): Way[] {
  const t = tentOf(s), c = t?.c; if (!t || !c || quietNow(t)) return [];
  const none = left(s), pc = player(s), once = c.done.includes('foe') ? 'you have dealt with him this month' : undefined, on = (w: Way, why?: string): Way => ({ ...w, ...(none ?? once ?? why ? { why: none ?? once ?? why } : {}) });
  return [
    on({ id: 'wrestle', name: 'Wrestle him before the men', p: clamp(fx.checkChance(s, 'martial', 8) + (pc.health - 60) / 300, 0.08, 0.92), stat: 'martial', gives: 'you 1 step forward, he 1 back', cost: 'or he 1 forward, and health −5' }, pc.health < 35 ? 'you are too badly hurt' : undefined),
    on({ id: 'catch', name: 'Catch him out at the gate', p: clamp(fx.checkChance(s, 'intrigue', 8), 0.08, 0.92), stat: 'intrigue', gives: 'he goes 2 back', cost: 'or regard −4' }, c.him < 1 ? 'he has nowhere to go back to' : undefined),
  ];
}
export function doAbove(s: GameState, way: string): void {
  const t = tentOf(s), c = t?.c, w = waysAbove(s).find((x) => x.id === way), sol = s.player.soldier;
  if (!t || !c || !sol || !w || w.why) return;
  spend(s); c.done.push(way);
  if (way === 'wine') { const price = 8 * (1 + c.wine) * (1 + Math.floor(sol.rank / 2)); c.wine++; c.me++; say(t, true, '1 step forward', fx.money(s, -price)); } else if (way === 'ask') { c.aid = 0.2; say(t, true, 'He shows you, once: your next duty +20%', regard(s, 1)); } else {
    const ok = rand(s) < w.p; if (ok) { const p = c.plans.find((x) => x.what === 'tale'); if (p) p.off = 1; }
    say(t, ok, ok ? 'Nobody will believe the tale now' : 'He has heard another story already', learn(s, t, 'oratory', growthChance(s, 'oratory') * 0.4), fx.stress(s, 2));
  }
  goal(s);
}
export function doAgainst(s: GameState, way: string): void {
  const t = tentOf(s), c = t?.c, w = waysAgainst(s).find((x) => x.id === way);
  if (!t || !c || !w || w.why) return;
  spend(s); c.done.push('foe');
  const ok = rand(s) < w.p, his = heOf(t);
  if (way === 'wrestle') { if (ok) { c.me++; c.him = Math.max(0, c.him - 1); } else c.him++; say(t, ok, ok ? `You put ${his} on his back` : `${his} puts you on your back`, learn(s, t, 'martial', growthChance(s, 'martial') * 0.6), ok ? '' : fx.health(s, -5)); } else { if (ok) c.him = Math.max(0, c.him - 2); say(t, ok, ok ? `${his} was not where he should have been` : 'He was where he should be, and you were not', learn(s, t, 'intrigue', growthChance(s, 'intrigue') * 0.6), ok ? '' : regard(s, -4)); }
  goal(s);
}
export const heOf = (t: Tent): string => nickOf(t.rival.n).replace(/^the /, 'The ');

// ——— the day ———
/** The chance if it were decided today. */
export function contestChance(t: Tent, more = 0): number {
  const c = t.c; if (!c) return 0;
  const men = t.men.filter((m) => m.side === 1).length - t.men.filter((m) => m.side === -1).length;
  return clamp(0.5 + (c.me - c.him) * 0.08 + (men + more) * 0.05, 0.05, 0.95);
}
/** ...and when the other man has done what he means to this month, which is how it is judged (R852): the page said "decided
 *  today: 66%", and then he took his steps, and it was decided at less. */
export function monthEndChance(s: GameState): number {
  const t = tentOf(s)!, c = t.c!, q = 0.62 + s.player.soldier!.rank * 0.02;
  let ways: { p: number; me: number; him: number; men: number }[] = [{ p: 1, me: c.me, him: c.him + 1, men: 0 }];
  for (const x of c.plans) {
    if (x.off) continue;
    if (x.what === 'duty') { const n = dutyOf(x.at).n; ways = ways.flatMap((w) => [{ ...w, p: w.p * q, him: w.him + n }, { ...w, p: w.p * (1 - q) }]); }
    else if (x.what === 'tale') for (const w of ways) { w.him++; w.me = Math.max(0, w.me - 1); }
    else { const m = t.men.find((y) => y.n === x.at); if (m && m.k < 85 && m.side > -1) for (const w of ways) w.men--; }
  }
  return ways.reduce((sum, w) => sum + w.p * (w.him >= NEED && w.him > w.me ? 0 : contestChance({ ...t, c: { ...c, me: w.me, him: w.him } }, w.men)), 0);
}
function goal(s: GameState): void { const t = tentOf(s)!, c = t.c!; if (!quietNow(t) && c.me >= NEED) finish(s, true, 'steps'); }
function finish(s: GameState, won: boolean, by: 'steps' | 'day', p?: number): void {
  const t = tentOf(s)!, c = t.c!, sol = s.player.soldier!, id = c.prize, g = prizeOf(id).gains, gave: string[] = [];
  delete t.c;
  if (won) {
    t.rival.lost++;
    if (id === 'rank') { sol.renown = Math.max(sol.renown, RENOWN_FOR[sol.rank + 1]); delete t.rankLost; if (!s.pending.some((x) => x.eventId === 'soldier_promotion')) s.pending.push({ eventId: 'soldier_promotion', ctx: {} }); gave.push('The rank is yours'); } else {
      if (g.renown) { sol.renown += g.renown; gave.push(`renown ${sign(g.renown)}`); }
      if (g.regard) gave.push(regard(s, g.regard));
      if (g.money) gave.push(fx.money(s, g.money * (1 + sol.rank)));
      if (g.corn) { t.corn = now(s) + g.corn; gave.push(`health +2 a month for ${g.corn} months`); }
      if (g.health) gave.push(fx.health(s, g.health));
      if (g.stress) gave.push(fx.stress(s, g.stress));
      if (g.bond) { sol.bond = clamp(sol.bond + g.bond, 0, 100); gave.push(`bond ${sign(g.bond)}`); }
      if (g.trust) { for (const m of t.men) m.k = clamp(m.k + g.trust, 0, 100); gave.push(`every man's trust ${sign(g.trust)}`); }
      if (g.learn) gave.push(learn(s, t, g.learn[0], g.learn[1]));
    }
  } else {
    t.rival.won++;
    // the place is his for this half year; the next one that falls free goes by the roll, as it always did
    if (id === 'rank') { t.rankLost = 1; s.flags.lastPromo = absMonth(s) - 1; gave.push('The next place is not before half a year'); } else { sol.renown += 1; gave.push('renown +1 for the trying'); }
  }
  t.end = { prize: prizeName(s, id), won, by, ...(p === undefined ? {} : { p }), gave: fx.join(...gave.filter(Boolean)) };
  log(s, `${t.end.prize}: ${won ? 'yours' : `it goes to ${t.rival.n}`}. ${t.end.gave.charAt(0).toUpperCase()}${t.end.gave.slice(1)}.`, won ? 'good' : 'info');
  // he is passed over, or passes on: another man comes to the next fire
  if (t.rival.lost >= 3 || t.rival.won >= 4 || (id === 'rank' && !won)) { const old = t.rival.n; t.news.push(`${heOf(t)} is moved to another cohort`); t.rival = newRival(s, old); }
  t.offer = id === 'rank' && won ? [] : prizesFor(s);
}
/** At the turn of the month (engine/soldier.ts soldierMonthly): the other man does what he meant to, and the day comes nearer. */
export function tentMonthly(s: GameState): void {
  const sol = s.player.soldier;
  if (!sol?.tent || !player(s).alive) return;
  const t = sol.tent, gone = sync(s), news: string[] = [];
  t.last = ''; delete t.ok; delete t.end;
  for (const n of gone) news.push(`${nickOf(n).replace(/^the /, 'The ')} is gone from the tent`);
  if (t.corn !== undefined) { if (t.corn > now(s)) fx.health(s, 2); else delete t.corn; }
  const c = t.c, he = heOf(t);
  if (!c) { if (!t.offer.length || t.offer.includes('rank') !== rankNear(s)) t.offer = prizesFor(s); t.news = news; return; }
  if (quietNow(t)) { fx.stress(s, -2); fx.health(s, 1); }
  else {
    for (const p of c.plans) {
      if (p.off) continue;
      if (p.what === 'duty') { const n = dutyOf(p.at).n; if (chance(s, 0.62 + sol.rank * 0.02)) { c.him += n; news.push(`${he}, ${n} step${n > 1 ? 's' : ''}: ${dutyOf(p.at).name.toLowerCase()}`); } else news.push(`${he} makes a mess of his duty`); } else if (p.what === 'tale') { c.him++; c.me = Math.max(0, c.me - 1); news.push(`The tale is believed: he 1 step forward, you 1 back`); } else { const m = t.men.find((x) => x.n === p.at); if (m && m.k < 85) { m.side = (m.side - 1) as 0 | -1; news.push(m.side < 0 ? `${nickOf(m.n).replace(/^the /, 'The ')} goes over to ${he}` : `${nickOf(m.n).replace(/^the /, 'The ')} is not so sure of you`); } else if (m) news.push(`${nickOf(m.n).replace(/^the /, 'The ')} laughs in his face`); }
    }
    c.him++;
  }
  t.news = news;
  if (c.prize === 'rank' && !rankNear(s) && !s.pending.some((x) => x.eventId === 'soldier_promotion')) { delete t.c; t.news.push('No place is free any more'); t.offer = prizesFor(s); return; }
  c.day--;
  if (quietNow(t)) { if (c.day <= 0) { delete t.c; t.offer = prizesFor(s); } else openMonth(s, t, c); return; }
  if (c.him >= NEED && c.him > c.me) finish(s, false, 'steps');
  else if (c.day <= 0) { const p = contestChance(t); finish(s, rand(s) < p, 'day', p); } else openMonth(s, t, c);
}

// ——— the months go by ———
/** What he would do himself with what is left of the month, by the care he has given. */
export function tentAuto(s: GameState): string[] {
  const out: string[] = [];
  for (let k = 0; k < 6; k++) {
    const t = tentOf(s), c = t?.c; if (!t || !c || s.player.actionsLeft <= 0 || s.pending.length) break;
    const hurt = player(s).health < 45 || s.player.stress > 65;
    if (t.care === 'self' || hurt) { s.player.actionsLeft--; fx.stress(s, -4); fx.health(s, 1); continue; }
    const men = t.men.map((m, i) => ({ m, i, w: waysWith(s, i) })).filter((x) => x.w.some((w) => !w.why && w.id !== 'gift')), cheap = (x: typeof men[number]) => x.w.find((w) => w.id === 'want' && !w.why && x.m.want !== 'word');
    const his = men.find((x) => x.m.side >= 0 && c.plans.some((p) => p.what === 'man' && p.at === x.m.n && !p.off)), was = t.last;
    if (t.care === 'men' && men.length) { const x = his ?? men.find((y) => cheap(y) && y.m.side < 1) ?? [...men].sort((a, b) => a.m.side - b.m.side || b.m.k - a.m.k)[0]; withMan(s, x.i, cheap(x) ? 'want' : 'talk'); } else {
      const tale = waysAbove(s).find((w) => w.id === 'answer' && !w.why), duties = dutiesNow(s).filter((d) => !d.why).sort((a, b) => b.p * b.n! - a.p * a.n!), d = duties[0];
      if (tale && k === 0 && t.care === 'work') doAbove(s, 'answer'); else if (d) doDuty(s, d.id); else if (men.length) withMan(s, men[0].i, 'talk'); else break;
    }
    if (tentOf(s)?.last && tentOf(s)!.last !== was) out.push(tentOf(s)!.last);
  }
  return out;
}
export const setCare = (s: GameState, care: Tent['care']): void => { const t = tentOf(s); if (t) t.care = care; };
