// Fortuna (R726): what happens to a man by chance. Many events (data/fortuna), each with a small chance of its own, so that the
// next is never guessed: a common stock open in every life, and sets of five to eight that belong together, of which each life
// draws a third. About six come in a year, never two in a month and never one twice in a life; the longer nothing has
// happened, the likelier each becomes. They have their own room beside engine/quies.ts and stand back when anything else is
// before him. In Rome some are not a window but a sight in the city (ui/city.tsx), to be pressed or let go.
// In every game the page opens (ui/store.ts beginFortuna); the engine alone, its tests and its bots play without it unless
// they ask. Drawing throws none of the game's dice: it is read from the seed, the man and the month. An answer throws one.
import type { GameState } from './types';
import { cleanPending, EVENTS, type EventOption } from './events';
import { FILES, FORS, FORTUNA } from '../data/fortuna/index';
import { MEMINIT } from '../data/fortuna/meminit';
import { ALL_MEN, den, inRome, lot, remembering, scale, type Ctx, type Fors, type ForsOpt, type Odds } from '../data/fortuna/types';
import { isCaptive } from './captiveState';
import * as fx from './effects';
import { chance } from './rng';
import { ruleScale } from './rules';
import { player, STAT_NAMES } from './util';
import { withTheEight } from './place';
import { HIST_WARS } from '../data/histwars';
import { whoNow } from './whoNow';

type State = NonNullable<GameState['fortuna']>;
/** the part of each file's sets that a life draws, the months between two that turn a life, and how many it may have */
const SHARE = 1 / 3, GREAT_GAP = 60, GREATS = 2;
/** The chance of a month by how long no window has opened: a month after one, and from the second on it is certain (R895). */
const DRY = [0, 0.85, 1, 1, 1];
/** and of its coming beside another window, once it has kept away for so many months */
const BESIDE = 0.2, AWAY = 2;
/** Every life leans to its own part of the common things, so that two are not alike: the others come seldom in it. */
const LEANS = 0.35, SELDOM = 0.04;
/** all the small chances that are open, added up: under this (in hundredths) the month's chance is less */
const FULL = 1.5;

/** days that suffer nothing beside them */
const GREAT_DAY = /^(polling_|election_|hg_|clades_|staff_battle|succession|day_court|race_|cat_|gr_|honos|birth|nuptiae|exile)/;

const setsOf = (l: Fors[]): string[] => [...new Set(l.map((f) => f.set).filter((x): x is string => !!x))];
/** The sets of a new life: a third of each file's, first those that neither his father nor the player's earlier lives met. */
function drawSets(s: GameState, old: ReadonlySet<string>): string[] {
  return Object.entries(FILES).flatMap(([file, l]) => {
    const all = setsOf(l), n = Math.min(all.length, Math.max(1, Math.round(all.length * SHARE)));
    const at = (x: string): number => ofLife(s, file, x) + (old.has(`set:${x}`) ? 2 : 0) + Math.min(1, (s.heard?.[`fs:${x}`] ?? 0) * 0.5);
    return all.sort((a, b) => at(a) - at(b)).slice(0, n);
  });
}
/** A long life uses up what it drew: when little is left that could come, one more set is opened to him, of those that he has met least (R895). */
function openMore(s: GameState, st: State): void {
  const role = whoNow(s).role, all = Object.values(FILES).flat().filter((f) => f.set && !st.sets.includes(f.set) && !SEQUELS.has(f.id) && fits(s, f, role));
  const at = (x: string): number => ofLife(s, 'more', x) + (st.old?.includes(`set:${x}`) ? 2 : 0) + Math.min(1, (s.heard?.[`fs:${x}`] ?? 0) * 0.5);
  const next = setsOf(all).sort((a, b) => at(a) - at(b))[0]; if (next) st.sets.push(next);
}
function begin(s: GameState, old: string[]): State {
  const sets = drawSets(s, new Set(old));
  return { man: s.playerId, from: s.stats.monthsPlayed, sets, had: {}, ...(old.length ? { old } : {}) };
}
/** From now on chance finds him: a new life, or an old save opened. */
export function beginFortuna(s: GameState): void { s.fortuna ??= begin(s, []); mine(s); }
/** His own, not his father's: an heir draws afresh, and first what his father never met. */
function mine(s: GameState): State | undefined {
  const f = s.fortuna;
  if (!f || f.man === s.playerId) return f;
  return (s.fortuna = begin(s, [...new Set([...(f.old ?? []), ...Object.keys(f.had), ...f.sets.map((x) => `set:${x}`)])].slice(-500)));
}

/** May it happen to him today? */
export function fits(s: GameState, f: Fors, role = whoNow(s).role): boolean { return (f.who ?? ALL_MEN).includes(role) && (f.place !== 'farm' || s.player.inRome) && !(AT_HOME.has(f.place ?? '') && away(s) && !OF_THE_ROAD.has(f.id) && !OF_THE_CAMP.has(f.id)) && (!f.when || f.when(s)); }
const heardBefore = (s: GameState, id: string): number => [1, 0.3, 0.15][Math.min(2, s.heard?.[`fo:${id}`] ?? 0)];
/** a number of this life's own, the same in every month of it */
const ofLife = (s: GameState, ...what: string[]): number => lot({ seed: s.seed, playerId: s.playerId, stats: { monthsPlayed: 0 } } as GameState, ...what);
const leans = (s: GameState, id: string): boolean => ofLife(s, 'lean', id) < LEANS;
/** He has a war on his hands (R812): what comes to him then is of the road and the camp, seldom a tooth or a barber, and less of it. */
const atWar = (s: GameState): boolean => !!s.vita || !!s.player.command?.war || (!!s.player.staffPost && s.world.wars.some((w) => w.province === s.player.staffPost!.province));
/** The three years when Hannibal broke four armies: a soldier or a rider with the legions has the war to think of (R846). */
const darkYears = (s: GameState): boolean => s.year >= -218 && s.year <= -216 && (withTheEight(s) || s.player.soldier?.province === 'italia') && s.world.wars.some((w) => w.hist === 'hannibal');
/** The month in which a great defeat is told in Rome, and the month after it (R852): in the week of Cannae a bull stood in the neighbour's dining room. */
const inGrief = (s: GameState): boolean => HIST_WARS.some((w) => w.chapters.some((ch) => ch.year !== undefined && ch.month !== undefined && s.sflags[`hwc_${w.id}_${ch.id}`] === 'lost' && [0, 1].includes((s.year - ch.year) * 12 + s.month - ch.month)));
/** What happens on his own step, or in his own kitchen, waits while he lies in a tent: a dog growled at the shutters of a camp. */
const AT_HOME = new Set(['doorstep', 'kitchen', 'garden', 'loom', 'library', 'cloakroom', 'chamber', 'dinner', 'hall', 'curia', 'circus']), away = (s: GameState): boolean => !s.player.inRome && (atWar(s) || !!s.player.staffPost);
const OF_THE_CAMP = new Set([...FILES.soldier, ...FILES.ripa].map((f) => f.id));
const OF_THE_ROAD = new Set([...FILES.dux, ...FILES.province, ...FILES.viator].map((f) => f.id)), IN_WAR = 0.15, WAR_DRY = 0.8;
/** The second half of a story: it speaks of a statue, a lender, an ape or a cub as of one that he knows, and waits until the first half has come (R837). */
export const SEQUELS: ReadonlySet<string> = new Set('sr_offer sl_price sl_read sl_hand st_nose st_beard st_melt ms_man mi_crack mi_top mi_rent mn_ledger mn_heir dn_dinner dw_boy dw_cub dw_man dg_win dl_cousin dl_parrot du_known du_men us_again us_bet ur_boat ur_after ur_grain up_read up_moves up_good up_fame uh_thief uh_race uk_king uk_find uk_sick uw_first uw_second uw_third ursa_bread ursa_dance ursa_pole ursa_night fur_servant fur_dream simia_ring simia_dinner simia_lesson simia_roof barbarus_duel barbarus_mother'.split(' ').map((x) => `fo_${x}`));
/** Two that tell the same thing: whoever has had the one is spared the other ("You are not him" came two months running, R846). */
const TWIN: Record<string, string> = { fo_wrong_man: 'fo_imus_wrong', fo_imus_wrong: 'fo_wrong_man' };
/** Everything that could come this month, with its chance in hundredths. */
export function openNow(s: GameState): [Fors, number][] {
  const st = mine(s); if (!st || isCaptive(s)) return [];
  const role = whoNow(s).role, sets = new Set(st.sets), old = new Set(st.old), m = s.stats.monthsPlayed;
  const near = new Set(Object.keys(st.had).flatMap((id) => FORS[id]?.after ?? []));
  const great = (st.greats?.length ?? 0) < GREATS && !(st.greats ?? []).some((x) => m - x < GREAT_GAP) && m - st.from >= 12, war = atWar(s), dark = darkYears(s), grief = inGrief(s);
  return FORTUNA.filter((f) => f.p > 0 && (!f.set || sets.has(f.set)) && st.had[f.id] === undefined && !(TWIN[f.id] && st.had[TWIN[f.id]] !== undefined) && (near.has(f.id) || !SEQUELS.has(f.id)) && (!f.great || great) && fits(s, f, role) && (!grief || !!f.great || f.set === 'punica' || OF_THE_CAMP.has(f.id)))
    .map((f): [Fors, number] => [f, f.p * (near.has(f.id) ? 10 : 1) * heardBefore(s, f.id) * (old.has(f.id) ? 0.2 : 1) * (f.set || leans(s, f.id) ? 1 : SELDOM) * (war && !OF_THE_ROAD.has(f.id) && !f.great ? IN_WAR : dark && !OF_THE_CAMP.has(f.id) && f.set !== 'punica' && !f.great ? IN_WAR : 1)]);
}

/** It comes: a window, or a sight in the city. */
function come(s: GameState, st: State, f: Fors, c: Ctx): void {
  const m = s.stats.monthsPlayed;
  if (s.heard && f.set && !Object.keys(st.had).some((id) => FORS[id]?.set === f.set)) s.heard[`fs:${f.set}`] = (s.heard[`fs:${f.set}`] ?? 0) + 1; // a set counts as told once something of it has come
  st.at = m; st.had[f.id] = '';
  if (f.great) (st.greats ??= []).push(m);
  if (s.heard) s.heard[`fo:${f.id}`] = (s.heard[`fo:${f.id}`] ?? 0) + 1;
  if (f.mark && inRome(s) && !s.player.soldier) { st.mark = { id: f.id, c }; return; }
  s.pending.push({ eventId: f.id, ctx: c });
  st.win = m;
  s.quies?.at.push(s.year * 12 + s.month); // the small old scenes rest after it, as after one of their own
}
export const castFor = (s: GameState, f: Fors, more: Ctx = {}): Ctx | undefined => {
  const c = f.cast ? f.cast(s) : {}; if (!c) return undefined;
  return { w: Math.round(scale(s) * 100) / 100, ...c, ...more };
};
const peopleThere = (s: GameState, c: Ctx): boolean => Object.values(c).every((v) => typeof v !== 'string' || !s.people[v] || s.people[v].alive);

/** At the turn of the month, when everything else has had its turn. */
export function fortunaMonthly(s: GameState): void {
  const st = mine(s);
  if (!st || s.gameOver || !player(s).alive) return;
  const m = s.stats.monthsPlayed, passing = !!s.quies?.passing || s.player.quietUntil !== undefined;
  delete st.mark;
  cleanPending(s); // what is no longer so is no window
  if (s.pending.length) st.win = m;
  if (isCaptive(s) || s.pending.length > 1 || (s.pending.length && (passing || m - (st.at ?? st.from) < AWAY || GREAT_DAY.test(s.pending[0].eventId)))) return;
  // what an earlier answer set going
  st.due = st.due?.filter((d) => FORS[d.id] && st.had[d.id] === undefined && m - d.at < 18 && peopleThere(s, d.c ?? {}));
  if (!st.due?.length) delete st.due;
  for (const d of [...(st.due ?? [])].sort((a, b) => a.at - b.at)) {
    const f = FORS[d.id]; if (d.at > m || (passing && !f.great) || !fits(s, f)) continue;
    const c = castFor(s, f, d.c); if (!c) continue;
    st.due = st.due!.filter((x) => x !== d); if (!st.due.length) delete st.due;
    come(s, st, f, c); return;
  }
  const none = m - Math.max(st.win ?? st.from, st.at ?? st.from);
  const dry = (none ? DRY[Math.min(4, none)] : BESIDE) * (atWar(s) ? WAR_DRY : 1) * (none >= 4 ? 1 : ruleScale(s, 'chance')), throwIt = lot(s, 'fors');
  if (!passing && throwIt >= dry) return;
  let open = openNow(s);
  if (!passing && none && open.reduce((a, [, p]) => a + p, 0) < 2 * FULL) { openMore(s, st); open = openNow(s); }
  if (passing) open = open.filter(([f]) => f.great);
  const all = open.reduce((a, [, p]) => a + p, 0);
  if (throwIt >= (passing ? all / 100 : dry * (none >= 1 ? 1 : Math.min(1, all / FULL)))) return;
  let left = open;
  for (let k = 0; k < 12 && left.length; k++) {
    let x = lot(s, 'which', k) * left.reduce((a, [, p]) => a + p, 0); const [f] = left.find(([, p]) => (x -= p) < 0) ?? left[left.length - 1], c = castFor(s, f);
    if (c) { come(s, st, f, c); return; }
    left = left.filter(([g]) => g !== f);
  }
}

// ————————————————— the sight in the city —————————————————
export const markNow = (s: GameState): { f: Fors; spot: string; line: string } | undefined => { const k = s.fortuna?.man === s.playerId ? s.fortuna.mark : undefined, f = k && FORS[k.id]; return k && f?.mark && peopleThere(s, k.c) ? { f, spot: f.mark[0], line: f.mark[1] } : undefined; };
/** He goes to see what it is. */
export function takeMark(s: GameState): boolean {
  const k = s.fortuna?.mark; if (!markNow(s) || !k || s.pending.length) return false;
  delete s.fortuna!.mark; s.pending.push({ eventId: k.id, ctx: k.c }); s.fortuna!.win = s.stats.monthsPlayed;
  return true;
}

// ————————————————— as events of the game —————————————————
const costOf = (s: GameState, o: ForsOpt, c: Ctx): number => (typeof o.cost === 'function' ? o.cost(s, c) : o.cost ?? 0);
const oddsOf = (s: GameState, o: ForsOpt, c: Ctx): number => Math.max(0.02, Math.min(0.98, o.p!(s, c)));
/** A copy of the state deep enough to try an answer on: people and houses are copied when they are touched. */
function shadow(s: GameState): GameState {
  const copy = <T>(x: T): T => (x === undefined ? x : JSON.parse(JSON.stringify(x)));
  const lazy = <T extends object>(of: Record<string, T>): Record<string, T> => { const had = new Map<string, T>(); return new Proxy({ ...of }, { get: (t, k) => { if (typeof k !== 'string' || !t[k]) return t[k as string]; if (!had.has(k)) had.set(k, copy(t[k])); return had.get(k)!; } }); };
  return { ...s, player: copy(s.player), flags: { ...s.flags }, sflags: { ...s.sflags }, world: copy(s.world), religion: copy(s.religion), rivals: copy(s.rivals), senate: copy(s.senate), fortuna: copy(s.fortuna), provinces: copy(s.provinces), quies: undefined, heard: undefined, pending: [], log: [], people: lazy(s.people), families: lazy(s.families) };
}
/** The figures of a line, which a choice shows beforehand; what else it says is told when it comes. */
const figures = (t: string): string => fx.tidy(t).split(/[,;] |[.!?] |[.!?]$/).map((x) => x.trim()).map((x) => (/^Influence is at its limit/.test(x) ? 'influence +0' : x === 'It is yours no longer' ? 'you lose the building' : x === 'It is yours' ? 'it is yours to keep' : x)).filter((x) => /[+−]\d|^you lose the building$|^it is yours to keep$|you owe /.test(x) && x.split(' ').length <= 9).join(', ');
const ahead = new WeakMap<Ctx, string[]>();
function hintsOf(s: GameState, f: Fors, c: Ctx): string[] {
  const had = ahead.get(c); if (had) return had;
  const out = f.opts.map((o) => {
    const cost = costOf(s, o, c), way = (g?: ForsOpt['good']): string => { if (!g) return ''; const t = shadow(s), due = t.fortuna?.due?.length ?? 0; t.player.money -= cost; const said = figures(g(t, c)); return (t.fortuna?.due?.length ?? 0) > due ? `${said ? `${said}, and ` : ''}it does not end there` : said; }; // something is set going by it (R831)
    const pay = cost ? `−${den(cost)}` : '';
    if (!o.p) return [pay, way(o.good)].filter(Boolean).join('; ');
    const k = (o.p as Odds).k, a = way(o.good), b = way(o.bad);
    return `${pay ? `${pay}; ` : ''}${k ? `${STAT_NAMES[k]} check ` : ''}${Math.round(oddsOf(s, o, c) * 100)}%: ${a || 'it goes well'}; otherwise ${b || 'it does not'}`;
  });
  ahead.set(c, out);
  return out;
}
/** The man of the Senate a scene is about: whoever stands in it who is not of his own house. */
function manIn(s: GameState, c: Ctx): string | undefined { return [c.him, c.foe, c.who].map(String).find((id) => { const p = s.people[id]; return !!p?.senator && p.familyId !== s.playerFamilyId; }); }
/** What he last did to this man, and when: "Two years ago you sold him a temple ceiling." */
export function lastTime(s: GameState, id: string, c: Ctx): string {
  if (!MEMINIT[id] || id === 'fo_name_forgotten') return ''; // there he does not know who it is
  const [was, i, at] = s.fortuna?.met?.[manIn(s, c) ?? '']?.split('|') ?? [], say = was === id ? undefined : MEMINIT[was]?.[Number(i)]; if (!say) return '';
  const n = Math.floor((s.year * 12 + s.month - Number(at)) / 12);
  return `${s.year * 12 + s.month - Number(at) < 3 ? 'Not long ago' : n < 1 ? 'Not a year ago' : n === 1 ? 'A year ago' : n === 2 ? 'Two years ago' : n === 3 ? 'Three years ago' : 'Years ago'} ${say}.`;
}
function asOption(f: Fors, o: ForsOpt, i: number): EventOption {
  return {
    label: typeof o.say === 'string' ? o.say : '',
    ...(typeof o.say === 'function' ? { labelFn: o.say } : {}),
    hint: (s, c) => hintsOf(s, f, c)[i],
    blocked: (s, c) => { const n = costOf(s, o, c); return n > 0 && s.player.money < n ? `You have not the ${den(n)} it costs` : o.block?.(s, c) ?? null; },
    effect: (s, c) => {
      const paid = costOf(s, o, c), well = !o.p || !o.bad || chance(s, oddsOf(s, o, c));
      if (s.fortuna) s.fortuna.had[f.id] = `${i}${well ? '+' : '-'}@${s.stats.monthsPlayed}`;
      s.player.money -= paid;
      const him = manIn(s, c), say = MEMINIT[f.id]?.[i];
      const t = remembering(him, say, () => (well ? o.good : o.bad!)(s, c));
      if (s.fortuna && him && say && well) (s.fortuna.met ??= {})[him] = `${f.id}|${i}|${s.year * 12 + s.month}`;
      return paid ? fx.join(t, `−${den(paid)}`) : t;
    },
  };
}
for (const f of FORTUNA) EVENTS[f.id] = {
  id: f.id, image: f.image, title: () => f.title, text: (s, c) => { const t = f.text(s, c), m = lastTime(s, f.id, c); return m ? `${t} ${m}` : t; }, options: f.opts.map((o, i) => asOption(f, o, i)),
  valid: (s, c) => peopleThere(s, c) && fits(s, f),
};
/** What chance has left him, for his own page. */
export const keptThings = (s: GameState): string[] => (s.fortuna?.man === s.playerId ? s.fortuna.kept ?? [] : []);
