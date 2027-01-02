// A boyhood told once (R609): the scenes of data/pueritia.ts for a ward, and the three that come back to him as a man
// (data/pueritiaRediit.ts). Every scene is told once in a house, a thread goes on in its order with months between, and a
// year of a boy's life is brought up to seven scenes or so, whatever else it held. What he chose is kept in
// s.sflags.pue_did ("id:choice:month|…"); what a house has heard before, in s.sflags.pueritiaTold, so that a grandson has
// others. No dice, but for the risk that a choice names.
import { orphanBoy, tookOf } from './solusState';
import type { GameState, Person, StatKey } from './types';
import { EVENTS, type EventDef, type EventOption } from './events';
import { FOES, GREEKS, MEN, PALS_HALL, PALS_STAIR, PUERITIA, type Boy, type Cho, type Day, type G, type Scene } from '../data/pueritia';
import { ANTE_BELLUM } from '../data/anteBellum';
import { CLADES } from '../data/cladesPueri';
import { REDIIT } from '../data/pueritiaRediit';
import { didAsBoy, dids, friendsOf, guardianOf, isWard } from './childState';
export { didAsBoy } from './childState';
import { studied } from './education';
import { hasAtrium } from './house';
import { isChristian } from './religionState';
import { ruleScale } from './rules';
import { addOpinion, age, player, shortName, yearsBetween } from './util';
import { onThrone } from './whoNow';
import { onStreet } from './vicusState';
import * as fx from './effects';

const now = (s: GameState): number => s.stats.monthsPlayed;
/** A number from 0 to 1 that belongs to this boy and this word. */
export function lot(s: GameState, word: string): number {
  let h = s.seed >>> 0;
  for (const ch of `${s.sflags.pue_who ?? s.playerId}/${word}`) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const one = (s: GameState, list: readonly string[], word: string): string => list[Math.floor(lot(s, word) * list.length)];

// ——— what he has chosen ———
const toldBefore = (s: GameState): string[] => (s.sflags.pueritiaTold ?? '').split(' ').filter(Boolean);

function keepAsBoy(s: GameState, id: string, k: string): void {
  s.sflags.pue_did = [...dids(s).filter((x) => x.id !== id), { id, k, at: now(s) }].map((x) => `${x.id}:${x.k}:${x.at}`).join('|');
  s.sflags.pueritiaTold = [...new Set([...toldBefore(s), id])].join(' ');
}

// ——— his people ———
const living = (s: GameState, id?: string): Person | undefined => { const p = s.people[id ?? '']; return p?.alive && !p.exiled ? p : undefined; };
const mother = (s: GameState): Person | undefined => living(s, player(s).motherId);
const kin = (s: GameState, p?: Person): boolean => !!p && p.familyId === s.playerFamilyId;
const foePerson = (s: GameState): Person | undefined => s.people[s.sflags.pue_foe ?? ''];
/** The home he had as a boy, whatever he has now. */
const hallOf = (s: GameState): boolean => (s.sflags.pue_home ? s.sflags.pue_home === 'hall' : hasAtrium(s));

/** The enemy of a boy of good house is a boy of another, his own age or a little over; he may be met again in the Senate. */
function findFoe(s: GameState): Person | undefined {
  const a = age(s, player(s)), mine = new Set(friendsOf(s).map((p) => p.id));
  return Object.values(s.people)
    .filter((p) => p.alive && !p.exiled && !p.hist && p.gender === 'm' && !kin(s, p) && !!s.families[p.familyId] && !mine.has(p.id) && !s.flags[`fr_${p.id}`] && age(s, p) >= a && age(s, p) <= a + 2 && (p.cognomen || p.nomen))
    .sort((x, y) => Number(!!living(s, y.fatherId)) - Number(!!living(s, x.fatherId)) || lot(s, x.id) - lot(s, y.id))[0];
}

/** Who is there to look at a loose tooth, for the boy who has nobody. */
const WHO_LOOKS = { friend: 'the cook', house: 'the old woman who cooks', shop: 'the coppersmith\'s wife', street: 'the woman from the cook-shop' } as const;
export function boyOf(s: GameState): Boy {
  const pc = player(s), hall = hallOf(s), g = guardianOf(s), f = foePerson(s), mo = !!mother(s);
  return {
    n: pc.praenomen, y: s.year, a: age(s, pc), hall, xn: isChristian(s), mo,
    home: orphanBoy(s) ? WHO_LOOKS[tookOf(s)] : mo ? 'your mother' : hall ? 'the cook' : 'the woman next door',
    foe: hall ? (f ? f.cognomen ?? f.nomen : 'Varenus') : one(s, FOES, 'foe'),
    pal: one(s, hall ? PALS_HALL : PALS_STAIR, 'pal'), bro: s.sflags.fosterName ?? 'the nurse\'s son',
    man: one(s, MEN, 'man'), greek: one(s, GREEKS, 'greek'),
    g: g ? [g.nomen, g.cognomen].filter(Boolean).join(' ') : 'your guardian', honest: (s.flags.guardianHonesty ?? 60) >= 50,
    did: (id) => didAsBoy(s, id), regard: s.flags.pue_regard ?? 0,
  };
}

// ——— what a choice does ———
const SKILL: Record<StatKey, string> = { oratory: 'oratory', martial: 'martial', intrigue: 'intrigue', stewardship: 'stewardship', learning: 'learning' };
const NUMBERS = ['money', 'dignitas', 'popularity', 'influence', 'clients', 'health', 'stress'] as const;
const signed = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n).toLocaleString('en-US')}`;
/** What of it there is anybody to feel: a dead mother has no opinion. */
const felt = (s: GameState, g: G): [string, number, Person | undefined][] => {
  const out: [string, number, Person | undefined][] = [], m = mother(s), t = living(s, guardianOf(s)?.id), f = living(s, s.sflags.pue_foe);
  if (g.mother && m) out.push(['your mother\'s opinion', g.mother, m]);
  if (g.tutor && t) out.push(['your guardian\'s opinion', g.tutor, t]);
  const l = living(s, s.sflags.pue_lord);
  if (g.lord && l) out.push([`${shortName(l)}'s opinion`, g.lord, l]);
  if (g.foe) out.push([hallOf(s) && f ? `${boyOf(s).foe}'s opinion` : `${boyOf(s).foe}'s regard`, g.foe, f]);
  return out;
};
const words = (s: GameState, g: G | undefined): string => (g ? [
  g.up ? `${SKILL[g.up]} +1` : '', ...NUMBERS.filter((k) => g[k]).map((k) => (k === 'money' ? `${signed(g[k]!)} denarii` : `${k} ${signed(g[k]!)}`)),
  ...felt(s, g).map(([w, n]) => `${w} ${signed(n)}`), g.proof ? 'whatever he has taken so far can be proved when you come of age' : '',
].filter(Boolean).join(', ') : '');
const chanceOf = (s: GameState, x: Cho): number => (x.p === undefined ? 1 : typeof x.p === 'number' ? x.p : fx.checkChance(s, x.p[0], x.p[1]));
const capital = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const hintOf = (s: GameState, x: Cho): string => (x.p === undefined ? capital([words(s, x.g) || (x.note ? '' : 'Costs nothing'), x.note].filter(Boolean).join('; '))
  : `${typeof x.p === 'number' ? '' : `${capital(SKILL[x.p[0]])} check `}${Math.round(chanceOf(s, x) * 100)}%: ${words(s, x.g) || 'it goes well'}; otherwise ${words(s, x.bg) || 'it does not'}${x.note ? `; ${x.note}` : ''}`);

function give(s: GameState, g: G | undefined): string {
  if (!g) return '';
  const out: string[] = [];
  if (g.up) out.push(fx.improve(s, g.up));
  // what a mishap costs is taken from what there is
  for (const k of NUMBERS) { const n = k === 'money' ? Math.max(g[k] ?? 0, -Math.max(0, s.player.money)) : g[k] ?? 0; if (n) out.push(fx[k](s, n)); }
  for (const [w, n, p] of felt(s, g)) { if (p) addOpinion(p, n, 'What passed between you when you were a boy'); out.push(`${w} ${signed(n)}`); }
  if (g.foe) s.flags.pue_regard = (s.flags.pue_regard ?? 0) + g.foe;
  if (g.proof && (s.flags.guardianSkim ?? 0) > 0) { s.flags.guardianFound = s.flags.guardianSkim!; out.push(`you can prove ${s.flags.guardianFound.toLocaleString('en-US')} denarii`); }
  return out.filter(Boolean).join('; ');
}
/** What must be in the purse to choose it: a mishap takes only what is there. */
const costOf = (x: Cho): number => Math.max(0, -(x.g?.money ?? 0));

export function scene(id: string, def: Omit<EventDef, 'id' | 'text' | 'options'>, beat: (s: GameState) => Scene | undefined, keep: (s: GameState, k: string) => void): EventDef {
  const at = (s: GameState, i: number): Cho | undefined => beat(s)?.opts[i];
  return {
    ...def, id, text: (s) => beat(s)?.text ?? '',
    options: [0, 1, 2].map((i): EventOption => ({
      label: `Choice ${i + 1}`, labelFn: (s) => at(s, i)?.say ?? '', hint: (s) => { const x = at(s, i); return x ? hintOf(s, x) : ''; },
      hidden: (s) => !at(s, i),
      blocked: (s) => { const x = at(s, i); return !x ? 'There is no such choice now.' : costOf(x) > Math.max(0, s.player.money) ? `You need ${costOf(x).toLocaleString('en-US')} ${costOf(x) === 1 ? 'denarius' : 'denarii'}.` : null; },
      effect: (s) => {
        const x = at(s, i)!, ok = x.p === undefined || fx.roll(s, chanceOf(s, x));
        const nums = give(s, ok ? x.g : x.bg);
        keep(s, ok ? x.k ?? String(i) : x.kBad ?? x.k ?? String(i));
        return `${(ok ? x.then : x.bad ?? x.then).replace(/([\w])$/, '$1.')}${nums ? `\n\n${capital(nums)}.` : ''}`;
      },
    })),
  };
}

// ——— the days ———
const byId = new Map<string, Day>([...PUERITIA, ...ANTE_BELLUM, ...CLADES].map((d) => [d.id, d]));
/** Whether the people of a scene are there. */
/** Days with a cousin, an aunt, a tomb with letters on it or a father's cloak in them: not for the boy who has nobody. */
const NEEDS_KIN = ['tomb', 'song', 'cloak', 'post', 'measure', 'bride'];
/** A honey jar and a clothes chest: not under a bridge. And the days that have a schoolmaster in them (R878). */
const NEEDS_DOOR = ['cat'], AT_SCHOOL = ['master', 'last', 'books', 'poem'];
function holds(s: GameState, d: Day): boolean {
  if (d.home && (d.home === 'hall') !== hallOf(s)) return false;
  if (d.xn && (!isChristian(s) || s.year < 60)) return false;
  if (orphanBoy(s) && (d.th === 'shop' || d.th === 'tutor' || NEEDS_KIN.includes(d.id) || (tookOf(s) === 'street' && NEEDS_DOOR.includes(d.id)))) return false; // (R875)
  if (AT_SCHOOL.includes(d.id) && !s.player.schooling && !studied(s, 'letters')) return false;
  const bg = s.sflags.background, g = living(s, guardianOf(s)?.id), first = s.player.generation <= 1;
  if (d.th === 'tutor') return !!g && g.gender === 'm' && !s.sflags.heirElder && !(d.id === 'tut3' && kin(s, g)) &&
    // an honest man sells the carriage for a debt, and there is none to fear in a full house (R834)
    !(d.id === 'tut2' && (s.flags.guardianHonesty ?? 60) >= 50 && s.player.money > 20_000);
  if (d.th === 'shop') return bg === 'plebs' && first;
  if (d.th === 'soil') return !first && ['miles', 'socius', 'provincial'].includes(bg);
  if (d.th === 'bro') return s.flags.fosterMet === 2;
  // a mother who has married again keeps another man's house, not his dead father's (childhood.ts child_stepfather)
  if (d.th === 'mother') { const m = mother(s); return !!m && !(s.sflags.materNupta === m.id && (d.id === 'mat1' || d.id === 'mat2')) && !(m.spouseId && living(s, m.spouseId)); }
  if (d.th === 'foe' && s.sflags.pue_foe) return !!living(s, s.sflags.pue_foe);
  return true;
}
/** Threads that mean nothing without their first scene; a boy who begins later may still have it at twelve. */
const FIRST: Partial<Record<Day['th'], [number, number]>> = { foe: [6, 12], pal: [6, 12], shop: [6, 12], greek: [6, 10] };
const GAP = 7;
function open(s: GameState, early = 0, upTo = 12): Day[] {
  const a = age(s, player(s)), did = dids(s), told = new Set([...did.map((x) => x.id), ...toldBefore(s)]), have = new Set(did.map((x) => x.id));
  return PUERITIA.filter((d) => {
    if (told.has(d.id) || !holds(s, d) || (d.months && !d.months.includes(s.month))) return false;
    const row = d.th === 'day' ? [] : PUERITIA.filter((x) => x.th === d.th && (!x.home || (x.home === 'hall') === hallOf(s)));
    const need = FIRST[d.th], start = row[0] === d && !!need;
    if (a < d.ages[0] - (d.th === 'day' && d.ages[0] <= upTo ? early : 0) || a > (start ? need![1] : d.ages[1])) return false;
    if (d.id === 'greek1' && studied(s, 'letters')) return false;
    if (d.th === 'day') return true;
    if (need && !start && !have.has(row[0].id)) return false;
    if ((d.id === 'foe4' && !have.has('foe3'))) return false;
    // in its order: nothing earlier of the thread is still to come
    if (row.slice(0, row.indexOf(d)).some((x) => !told.has(x.id) && a <= x.ages[1] && holds(s, x))) return false;
    const last = Math.max(-99, ...did.filter((x) => byId.get(x.id)?.th === d.th).map((x) => x.at));
    return now(s) - last >= GAP;
  });
}
/** The one whose time runs out first; a thread is not taken up twice running, and what other games of this player told waits. */
function next(s: GameState): Day | undefined {
  const a = age(s, player(s)), last = dids(s).sort((x, y) => y.at - x.at)[0], lastTh = last && byId.get(last.id)?.th;
  const at = (d: Day): number => (d.ages[1] - a) * 0.8 + lot(s, d.id) * 2 + (d.th !== 'day' && d.th === lastTh ? 3 : 0) + Math.min(2, s.heard?.[`ev:pue_${d.id}`] ?? 0) - (d.months ? 1.5 : 0);
  const days = open(s); // a year with nothing left of its own borrows a day of the next one
  const soon = days.length ? days : open(s, 1);
  return (soon.length ? soon : open(s, 1, 13)).sort((x, y) => at(x) - at(y))[0];
}
/** Scenes of any kind in a year of his life, from six on. */
export const A_YEAR = 6.5;
/** And for a boy who has his street to play on (engine/vicus.ts, R886): four in a year, and the people about him besides. */
const ON_STREET = 4;

function begin(s: GameState): void {
  s.sflags.pue_who = s.playerId;
  s.sflags.pue_home = hasAtrium(s) ? 'hall' : 'stair';
}
export function pueritiaMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || !pc.alive || pc.exiled || onThrone(s) || !s.player.inRome) return;
  if (!isWard(s)) { returns(s); return; }
  if (s.sflags.pue_who !== s.playerId) begin(s);
  const a = age(s, pc);
  if (s.flags.pue_age !== a) { s.flags.pue_age = a; s.flags.pue_from = now(s); s.flags.pue_n = 0; }
  // the news from the field comes in whatever else is going on, and that month nobody plays (R902)
  const field = CLADES.find((d) => d.field.year === s.year && s.month >= d.field.from && s.month <= d.field.to && a >= d.ages[0] && a <= d.ages[1] && s.sflags[`hwc_hannibal_${d.field.at}`] === d.field.went && !didAsBoy(s, d.id) && s.flags.pue_grief !== now(s) - 1);
  if (field) {
    if (field.field.went === 'lost') { s.flags.pue_grief = now(s); const v = onStreet(s); if (v) v.calm = 1; }
    s.flags.pue_n = (s.flags.pue_n ?? 0) + 1; keepAsBoy(s, field.id, 'let'); s.pending.push({ eventId: `pue_${field.id}`, ctx: {} }); return;
  }
  if (s.pending.length) { s.flags.pue_n = (s.flags.pue_n ?? 0) + 1; return; }
  // a day that history dates does not wait for its turn (R879)
  const dated = ANTE_BELLUM.find((d) => d.on.year === s.year && s.month >= d.on.from && s.month <= d.on.to && a >= d.ages[0] && a <= d.ages[1] && !didAsBoy(s, d.id));
  if (dated) { s.flags.pue_n = (s.flags.pue_n ?? 0) + 1; keepAsBoy(s, dated.id, 'let'); s.pending.push({ eventId: `pue_${dated.id}`, ctx: {} }); return; }
  if (a < 6) return;
  const due = (onStreet(s) ? ON_STREET : A_YEAR) * Math.min(1, ruleScale(s, 'pace')) * (now(s) - (s.flags.pue_from ?? now(s)) + 1) / 12, behind = due - (s.flags.pue_n ?? 0);
  // a quiet month after a scene, unless the year has been a thin one
  if (behind <= 0 || (behind < 1 && s.flags.sceneMonth === now(s) - 1)) return;
  const d = next(s);
  if (!d) return;
  if (d.th === 'foe' && hallOf(s) && !s.sflags.pue_foe) { const f = findFoe(s); if (f) { s.sflags.pue_foe = f.id; s.sflags.boyRival = f.id; } }
  s.flags.pue_n = (s.flags.pue_n ?? 0) + 1;
  if (s.heard) s.heard[`ev:pue_${d.id}`] = (s.heard[`ev:pue_${d.id}`] ?? 0) + 1;
  keepAsBoy(s, d.id, 'let'); // it has come to him, whatever he makes of it
  s.pending.push({ eventId: `pue_${d.id}`, ctx: {} });
}
for (const d of [...PUERITIA, ...ANTE_BELLUM, ...CLADES]) {
  const id = `pue_${d.id}`;
  EVENTS[id] = scene(id, { image: d.image, title: (s) => (typeof d.title === 'string' ? d.title : d.title(boyOf(s))), valid: (s) => isWard(s) && holds(s, d) }, (s) => d.beat(boyOf(s)), (s, k) => keepAsBoy(s, d.id, k));
}

// ——— what comes back ———
/** The age from which each may come, and the years over which the lot spreads it. */
const BACK: Record<string, [number, number]> = { pue_r_foe: [25, 6], pue_r_pal: [29, 7], pue_r_mat: [34, 8] };
const LATEST = 50, BETWEEN = 24;
export function owed(s: GameState, id: string): boolean {
  if (s.sflags.pue_who !== s.playerId || didAsBoy(s, id)) return false;
  if (id === 'pue_r_mat') { const m = s.people[player(s).motherId ?? '']; return !!didAsBoy(s, 'mat2') && (!m || m.alive || m.deathYear === undefined || yearsBetween(m.deathYear, s.year) >= 3); } // 'it is years since she died'
  if (id === 'pue_r_pal') return !!didAsBoy(s, hallOf(s) ? 'pal5' : 'pal5s');
  if (s.sflags.pue_foe && !living(s, s.sflags.pue_foe)) return false;
  return !!didAsBoy(s, hallOf(s) ? 'foe3' : 'foe3s');
}
const atLarge = (s: GameState): boolean => !player(s).exiled && !onThrone(s) && !isWard(s);
function returns(s: GameState): void {
  if (!s.sflags.pue_did || s.pending.length || s.player.soldier || s.player.command || s.player.staffPost) return;
  const a = age(s, player(s));
  if (a < 25 || a > LATEST || now(s) - (s.flags.pue_back ?? -99) < BETWEEN) return;
  const id = Object.keys(BACK).find((k) => a >= BACK[k][0] + Math.floor(lot(s, k) * BACK[k][1]) && owed(s, k));
  if (!id) return;
  s.flags.pue_back = now(s);
  s.pending.push({ eventId: id, ctx: {} });
}
for (const [id, r] of Object.entries(REDIIT)) {
  EVENTS[id] = scene(id, { image: r.image, title: (s) => r.title(boyOf(s)), valid: (s) => atLarge(s) && owed(s, id) }, (s) => r.beat(boyOf(s)), (s, k) => {
    s.sflags.pue_did = `${s.sflags.pue_did ?? ''}|${id}:${k}:${now(s)}`;
  });
}
