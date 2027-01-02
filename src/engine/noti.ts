// The people of a boyhood (R887): every month two or three of them, or the street itself, are up to something (data/notiDies.ts), and he
// answers each where it stands, with one press. None of it takes one of his actions. They remember what he did: who likes him does
// something for him now and then, in the street or out of it, and who would do anything for him leaves him something when he is a man.
// Who has been told of in a house is kept in s.sflags.notiTold, so that a grandson hears others first.
import { BOON_SAYS, BOND_SAYS, DEAR, FAVOURS, NAMES, MOST_UPS, PARTING, REST, WARM, type Boon, type Dies, type Favour, type Gain, type Role, type Way } from '../data/noti';
import { DIES } from '../data/notiDies';
import { friendsOf, guardianOf, TOGA_AGE } from './childState';
import { friendForLife, playmates } from './childhood';
import * as fx from './effects';
import { hasAtrium } from './house';
import { isChristian } from './religionState';
import { pick, rand } from './rng';
import { orphanBoy } from './solusState';
import type { GameState, Person } from './types';
import { addOpinion, age, log, player, shortName } from './util';
import { gain, newBoy, region, streetOpen } from './vicus';
import { MOST_PUSH, PUSH } from './puncta';
import { leanTo } from './vocatio';
import { griefNow, type Agenda, type Noti, type Vicus } from './vicusState';

const BY_ID = new Map(DIES.map((d) => [d.id, d]));
const ROLES: readonly Role[] = ['mater', 'tutor', 'puer', 'puella', 'miles', 'copa', 'magister', 'faber', 'hospes', 'hostis', 'comes'];
const seasonOf = (month: number): number => (month >= 10 || month < 2 ? 2 : month >= 6 ? 1 : 0);
const keyOf = (s: GameState): number => s.year * 12 + s.month;
const MOST = 9;
export const dayOf = (id: string): Dies => BY_ID.get(id)!;

/** His street, whether he lives by it or by the month. */
export const hisStreet = (s: GameState): Vicus | undefined => (s.vicus?.who === s.playerId && streetOpen(s) ? s.vicus : undefined);

// ——— who they are ———
/** The one of them who is a person of the game, if he is. */
export function personOf(s: GameState, v: Vicus, r: Role): Person | undefined {
  const id = r === 'mater' ? player(s).motherId : r === 'tutor' ? (orphanBoy(s) ? undefined : guardianOf(s)?.id) : r === 'puer' ? v.noti?.boy : r === 'hostis' ? v.foe.id : r === 'comes' ? v.band.find((m) => m.n === v.noti?.names.comes)?.id : undefined;
  const p = s.people[id ?? '']; return p?.alive && !p.exiled ? p : undefined;
}
export function nameOf(s: GameState, v: Vicus, r: Role): string {
  if (r === 'hostis') return v.foe.n;
  const p = personOf(s, v, r); if (r === 'mater') return p?.nomen ?? 'your mother';
  return p && r !== 'comes' ? shortName(p) : v.noti?.names[r] ?? '';
}
const there = (s: GameState, v: Vicus, r: Role): boolean => (r === 'via' || r === 'hostis' ? true : r === 'mater' || r === 'puer' ? !!personOf(s, v, r) : r === 'tutor' ? personOf(s, v, r)?.gender === 'm' : !!v.noti?.names[r]);
/** Who can be named in the words: {g}, {boy}, {pal} and the rest by their part. */
const TOKEN: Record<string, Role> = { g: 'tutor', boy: 'puer', pal: 'comes', foe: 'hostis', copa: 'copa', miles: 'miles', magister: 'magister', hospes: 'hospes', puella: 'puella', faber: 'faber' };
export const fill = (s: GameState, v: Vicus, t: string): string => t.replace(/\{(\w+)\}/g, (_, k: string) => (k === 'me' ? player(s).praenomen : nameOf(s, v, TOKEN[k])));
const named = (d: Dies): Role[] => [...new Set((d.text + d.ways.map((w) => w.say + w.then + (w.bad ?? '')).join()).match(/\{(\w+)\}/g) ?? [])].map((x) => TOKEN[x.slice(1, -1)]).filter(Boolean);

function begin(s: GameState, v: Vicus): Noti {
  const n: Noti = { n: 0, key: NaN, names: {}, bond: {}, now: [], told: [], did: {}, rest: {} };
  for (const r of ROLES) { const l = NAMES[r]; if (l) n.names[r] = pick(s, l.filter((x) => x !== v.foe.n)); }
  return n;
}
/** The boy of a good house and the one of his band stay the same as long as they are there; the boy who leads the others is another in
 *  each part of the city, and owes him nothing. */
function settle(s: GameState, v: Vicus, n: Noti): void {
  if (!v.band.some((m) => m.n === n.names.comes)) { const m = v.band.find((x) => !x.id) ?? v.band[0]; if (n.names.comes) delete n.bond.comes; n.names.comes = m?.n; }
  if (n.names.hostis !== v.foe.n) { n.names.hostis = v.foe.n; delete n.bond.hostis; for (const k of Object.keys(n.did)) if (BY_ID.get(k)?.who === 'hostis') delete n.did[k]; } // what was between him and the last one is not this one's
  const b = s.people[n.boy ?? ''];
  if (!b?.alive || b.exiled || b.id === v.foe.id) { const a = age(s, player(s)), f = friendsOf(s).filter((p) => !p.exiled && p.id !== v.foe.id && p.gender === 'm' && Math.abs(age(s, p) - a) <= 4), old = n.boy; n.boy = (f[0] ?? playmates(s).find((p) => p.id !== v.foe.id))?.id; if (old) delete n.bond.puer; if (f[0]) n.bond.puer = Math.max(n.bond.puer ?? 0, WARM); }
}

// ——— what is going on ———
const toldHere = (s: GameState): string[] => (s.sflags.notiTold ?? '').split(' ').filter(Boolean);
function open(s: GameState, v: Vicus, n: Noti, d: Dies): boolean {
  const a = age(s, player(s));
  if (a < d.ages[0] || a > d.ages[1] || n.told.includes(d.id) || (d.in && !d.in.includes(seasonOf(s.month)))) return false;
  if (d.home && (d.home === 'hall') !== hasAtrium(s)) return false;
  if (d.old && isChristian(s)) return false;
  if (d.after) { const [id, k] = d.after.split(':'); if (!(id in n.did) || (k && n.did[id] !== k)) return false; }
  return there(s, v, d.who) && named(d).every((r) => there(s, v, r));
}
/** How many this month: so many that they last him until he is a man, two or three for a boy who begins at seven. */
function aMonth(s: GameState, n: Noti, a: number): number {
  const left = (TOGA_AGE - a) * 12 - 6, still = DIES.filter((d) => d.ages[1] >= a && !n.told.includes(d.id) && (!d.after || d.after.split(':')[0] in n.did)).length * 0.85;
  return Math.floor(Math.max(1, Math.min(3, still / Math.max(1, left))) + rand(s));
}
/** What this month has for him: one each from so many of them, and the street itself now and then. Asked again, it is the same. */
export function dealDays(s: GameState): boolean {
  const v = hisStreet(s); if (!v || v.noti?.key === keyOf(s)) return false;
  const n = (v.noti ??= begin(s, v)); settle(s, v, n); n.key = keyOf(s); n.n++;
  const heard = toldHere(s), a = age(s, player(s)), all = DIES.filter((d) => open(s, v, n, d)), fresh = all.filter((d) => !heard.includes(d.id)), last = new Set<Role>();
  const draw = (from: Dies[]): Dies | undefined => {
    // what comes back to him comes first, then what he will soon be too old for
    const w = from.map((d) => (d.after ? 6 : 1) / (d.ages[1] - a + 1)), sum = w.reduce((x, y) => x + y, 0); let r = rand(s) * sum;
    return from.find((_, i) => (r -= w[i]) < 0) ?? from[from.length - 1];
  };
  const before = new Set(n.now.map((x) => dayOf(x.id)?.who)); n.now = [];
  for (let i = griefNow(s) ? 0 : aMonth(s, n, a); i > 0; i--) { // the month of Cannae has no errands and no jokes in it (R902)
    const pool = (l: Dies[]) => { const o = l.filter((d) => !last.has(d.who)), p = o.filter((d) => !before.has(d.who)); return p.length ? p : o; }; // not the same man two months running
    const d = draw(pool(fresh)) ?? draw(pool(all)); if (!d) continue;
    last.add(d.who); n.now.push({ id: d.id }); n.told.push(d.id);
  }
  n.now.sort((x, y) => +(dayOf(x.id).who === 'via') - +(dayOf(y.id).who === 'via')); // the street itself comes last
  return true;
}

// ——— what he does about it ———
export const waysOdds = (s: GameState, w: Way): number | undefined => (w.p === undefined ? undefined : typeof w.p === 'number' ? Math.min(0.95, w.p + fx.pushed()) : fx.checkChance(s, w.p[0], w.p[1]));
/** What a skill draws him to (engine/vocatio.ts). */
const UP_ROAD = { martial: 'arms', oratory: 'forum', stewardship: 'trade', learning: 'gods', intrigue: 'people' } as const;
const signed = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;
function bonded(s: GameState, v: Vicus, r: Role, d: number): string {
  const n = v.noti!, was = n.bond[r] ?? 0, now = Math.max(-5, Math.min(MOST, was + d)); n.bond[r] = now;
  const p = personOf(s, v, r), name = nameOf(s, v, r); if (p) addOpinion(p, d * 2);
  if (r === 'puer' && p && now >= WARM && friendForLife(s, p)) return `${name} ${signed(d)}: your friend for life`;
  return `${name.replace(/^your /, 'Your ')} ${signed(d)}`;
}
/** Something of it goes to the game in the street. */
function boon(s: GameState, v: Vicus, x: Boon): string {
  if (x === 'heal') for (const m of v.band) delete m.hurt;
  else if (x === 'mate') v.offer ??= [newBoy(s, v)];
  else if (x === 'out') v.more = (v.more ?? 0) + 1;
  else if (x === 'luck') v.luck = 1;
  else if (x === 'calm') { v.calm = 1; }
  else { const at = [1, 2, 3, 4].find((i) => v.own[i] === 0) ?? [1, 2, 3, 4].find((i) => v.own[i] < 0); if (at === undefined) return fx.popularity(s, 2); v.own[at] = 1; if (v.raid === at) delete v.raid; const g = gain(s, v, at); return `${region(v).places[at].name} is yours${g ? `; ${g}` : ''}`; }
  return BOON_SAYS[x].replace(/^./, (c) => c.toUpperCase());
}
/** A skill comes of the street only so often in a boyhood; after that it is only good fun. */
export const worthNow = (v: Vicus, g: Gain | undefined): Gain | undefined => { if (!g?.up || (v.noti?.ups?.[g.up] ?? 0) < MOST_UPS) return g; const { up: _, ...x } = g; return { ...x, stress: (x.stress ?? 0) - 2 }; };
/** `whole`: what he worked for is his, however often the skill has come of the street before (R891). */
export function give(s: GameState, v: Vicus, r: Role | undefined, g0: Gain | undefined, whole = false): string[] {
  const out: string[] = [], g = whole ? g0 : worthNow(v, g0); if (!g) return out;
  if (g.gone) { const at = v.band.findIndex((m) => m.n === v.noti!.names.comes); if (at >= 0) out.push(`${v.band.splice(at, 1)[0].n} has left your band`); }
  if (r && g.b) out.push(bonded(s, v, r, g.b));
  for (const [k, d] of Object.entries(g.o ?? {}) as [Role, number][]) if (there(s, v, k)) out.push(bonded(s, v, k, d));
  const to = g.up && UP_ROAD[g.up]; if (to) leanTo(s, to, 0.5);
  if (g.up) { const u = (v.noti!.ups ??= {}); if (!whole) u[g.up] = (u[g.up] ?? 0) + 1; out.push(fx.improve(s, g.up)); }
  if (g.money) { const m = Math.max(g.money, -Math.max(0, Math.floor(s.player.money))); if (m) out.push(fx.money(s, m)); }
  for (const k of ['health', 'popularity', 'dignitas', 'influence', 'stress'] as const) if (g[k]) out.push(fx[k](s, g[k]!));
  if (g.x) out.push(boon(s, v, g.x));
  return out.filter(Boolean);
}
/** Why he cannot choose it, or nothing. */
export const wayShut = (s: GameState, w: Way): string | undefined => (s.pending.length ? 'Something waits for your answer first.' : (w.g?.money ?? 0) < 0 && s.player.money < -w.g!.money! ? `You need ${-w.g!.money!} coins for it.` : undefined);
/** `by`: how many times two action points are put into a thing that can go wrong (engine/puncta.ts, R888). */
export function answerDay(s: GameState, id: string, i: number, by = 0): Agenda | undefined {
  const v = hisStreet(s), a = v?.noti?.now.find((x) => x.id === id), d = BY_ID.get(id), w = d?.ways[i]; if (!v || !a || a.r || !d || !w || wayShut(s, w)) return undefined;
  const push = w.p === undefined ? 0 : Math.max(0, Math.min(by, MOST_PUSH, Math.floor(s.player.actionsLeft))); s.player.actionsLeft -= push;
  const p = fx.withPush(push * PUSH, () => waysOdds(s, w)), ok = p === undefined || rand(s) < p, name = d.who === 'via' ? '' : nameOf(s, v, d.who);
  a.r = fill(s, v, ok ? w.then : w.bad ?? w.then); if (!ok) a.bad = 1;
  v.noti!.did[id] = (ok ? w.k : w.kBad ?? w.k) ?? String(i);
  s.sflags.notiTold = [...new Set([...toldHere(s), id])].join(' ');
  a.f = give(s, v, d.who === 'via' ? undefined : d.who, ok ? w.g : w.bg);
  log(s, `${name ? `${name.replace(/^./, (c) => c.toUpperCase())}. ` : ''}${fill(s, v, w.say)}. ${a.r}${a.f.length ? ` ${a.f.join('; ')}.` : ''}`, 'info');
  return a;
}

// ——— what they think of him, and what they do for him ———
export const bondOf = (v: Vicus, r: Role): number => v.noti?.bond[r] ?? 0;
export const bondSays = (n: number): string => BOND_SAYS.find(([at]) => n >= at)![1];
/** Those he has had anything to do with, the warmest first. */
export const known = (s: GameState, v: Vicus): Role[] => ROLES.filter((r) => there(s, v, r) && v.noti?.bond[r] !== undefined).sort((a, b) => bondOf(v, b) - bondOf(v, a));
export const favourOf = (v: Vicus, r: Role): Favour | undefined => (bondOf(v, r) >= WARM ? FAVOURS[r] : undefined);
export function favourShut(s: GameState, v: Vicus, r: Role): string | undefined {
  const left = REST - ((v.noti?.n ?? 0) - (v.noti?.rest[r] ?? -REST));
  return s.pending.length ? 'Something waits for your answer first.' : left > 0 ? (left === 1 ? 'Not before next month.' : 'Not for a while: you have just asked.') : r === 'comes' && !v.gone ? 'You have not been out yet this month.' : undefined;
}
export function askFavour(s: GameState, r: Role): string | undefined {
  const v = hisStreet(s), f = v && favourOf(v, r); if (!v || !f || favourShut(s, v, r)) return undefined;
  const n = v.noti!, k = (n.asked ??= {}); n.rest[r] = n.n; n.bond[r] = bondOf(v, r) - 1; k[r] = (k[r] ?? 0) + 1; const ok = f.p === undefined || rand(s) < f.p, got = ok ? give(s, v, undefined, f.g) : [];
  const t = `${ok || !f.bad ? f.then[(k[r]! - 1) % f.then.length] : f.bad}${got.length ? ` ${got.join('; ')}.` : ''}`; log(s, `${nameOf(s, v, r)}. ${t}`, 'info'); return t;
}
/** He is a man: three at most of those who would do anything for him have something for him. */
export function partings(s: GameState, n: Noti): string[] {
  const v = s.vicus!, out: string[] = [];
  for (const r of (Object.keys(PARTING) as Role[]).filter((x) => (n.bond[x] ?? 0) >= DEAR).sort((a, b) => n.bond[b]! - n.bond[a]!).slice(0, 3)) { const x = PARTING[r]!; n.ups = {}; out.push(`${x.then.replace(/\{\w+\}/, n.names[r] ?? '')}: ${give(s, v, undefined, x.g).join('; ')}.`); }
  return out;
}
