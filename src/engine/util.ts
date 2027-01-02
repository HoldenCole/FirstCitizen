import { companyWorth } from './societasState';
import { imperialNames } from './factionNames';
import type { Family, GameState, LogEntry, Person, StatKey } from './types';
import { TRAITS } from '../data/traits';
import { FEMALE_ORDINALS, PRAENOMEN_ABBR } from '../data/names';
import { OFFICES, SEATS } from '../data/offices';
import { clamp } from './rng';
import { thisMove } from './memo';
import type { WorldNum } from '../data/laws';
import { rulerWords } from './rulerWords';
import { pollYear } from './romanYear';

export const STAT_KEYS: StatKey[] = ['oratory', 'martial', 'intrigue', 'stewardship', 'learning'];
export const STAT_NAMES: Record<StatKey, string> = {
  oratory: 'Oratory', martial: 'Martial', intrigue: 'Intrigue', stewardship: 'Stewardship', learning: 'Learning',
};
export const STAT_LATIN: Record<StatKey, string> = {
  oratory: 'Eloquentia', martial: 'Virtus', intrigue: 'Calliditas', stewardship: 'Industria', learning: 'Doctrina',
};

export function newId(s: GameState, prefix = 'p'): string {
  return `${prefix}${s.nextId++}`;
}

export function player(s: GameState): Person {
  return s.people[s.playerId];
}

/** Nobody younger is offered, wooed or married in this game, bride or groom, whatever the age allowed. */
export const WED_AGE = 18;

export function age(s: GameState, p: Person): number {
  let a = s.year - p.birthYear;
  // Year 0 does not exist: 1 BC is followed by AD 1.
  if (p.birthYear < 0 && s.year > 0) a -= 1;
  if (s.month < p.birthMonth) a -= 1;
  return a;
}

export function yearsBetween(from: number, to: number): number {
  let d = to - from;
  if (from < 0 && to > 0) d -= 1;
  return d;
}

/** Months since a man died; with no month kept, by his year. */
export const monthsDead = (s: GameState, p: Person): number =>
  (p.deathYear === undefined ? 0 : yearsBetween(p.deathYear, s.year) * 12 + (p.diedMonth === undefined ? 0 : s.month - p.diedMonth));
/** He died this month or the last: his funeral is still to come. */
export const freshlyDead = (s: GameState, p: Person | undefined): boolean => !!p && !p.alive && monthsDead(s, p) <= 1;

export function addYears(y: number, n: number): number {
  let r = y + n;
  if (y < 0 && r >= 0) r += 1;
  if (y > 0 && r <= 0) r -= 1;
  return r;
}

export function stat(p: Person, k: StatKey): number {
  let v = p.stats[k];
  for (const t of p.traits) v += TRAITS[t]?.stats?.[k] ?? 0;
  if (p.health < 30) v -= 2;
  return Math.max(0, v);
}

/** Two famous men of one name, told apart as Rome told them: Vespasian's son was Titus to everyone. */
const CALLED: Record<string, string> = { titus: 'Titus Flavius' };
const calledBy = (p: Person): string | undefined => p.styled ?? (p.hist ? CALLED[p.hist] : undefined);

export function fullName(p: Person): string {
  if (p.gender === 'f') return p.cognomen ? `${p.nomen} ${p.cognomen}` : p.nomen;
  return calledBy(p) ?? [p.praenomen, p.nomen, p.cognomen].filter(Boolean).join(' ');
}

export function shortName(p: Person): string {
  if (p.gender === 'f') return p.cognomen ? `${p.nomen} ${p.cognomen}` : p.nomen;
  const called = calledBy(p);
  if (called) return called;
  const abbr = PRAENOMEN_ABBR[p.praenomen] ?? p.praenomen;
  return [abbr, p.nomen, p.cognomen].filter(Boolean).join(' ');
}

export function hasHeld(p: Person, office: string): boolean {
  return p.offices.some((o) => o.office === office);
}

export function lastHeld(p: Person, office: string): number | undefined {
  let y: number | undefined;
  for (const o of p.offices) if (o.office === office && (y === undefined || o.year > y)) y = o.year;
  return y;
}

export function highestOffice(p: Person): string | undefined {
  let best: string | undefined;
  for (const o of p.offices) {
    if (o.office === 'military_tribune') continue;
    if (!best || OFFICES[o.office].rank > OFFICES[best].rank) best = o.office;
  }
  return best;
}

/** This man's own triumphs (s.player.triumphs counts the whole house's: a boy heir has ridden in none of them). */
/** The honours a man is given in place of a triumph: the thanksgiving, the triumphal ornaments, the statue in Trajan's Forum (R613). */
export const honours = (s: GameState): number => s.flags[`honours_${s.playerId}`] ?? 0;
export const addHonour = (s: GameState): void => { s.flags[`honours_${s.playerId}`] = honours(s) + 1; };
export function ownTriumphs(s: GameState, p: Person = player(s)): number {
  const kept = s.flags[`triumphs_${p.id}`];
  if (kept !== undefined) return kept;
  // a save from before the count was kept per man: the house chronicle remembers who rode, and when
  const who = `${p.praenomen ? p.praenomen.charAt(0) : ''}`;
  return s.player.houseHistory.filter((h) => {
    const m = /^(?:(\d+) BC|AD (\d+)): (.+) celebrated a triumph\./.exec(h);
    if (!m) return false;
    const y = m[1] ? -Number(m[1]) : Number(m[2]);
    return y - p.birthYear >= 17 && m[3].includes(p.nomen) && (!who || m[3].startsWith(who));
  }).length;
}

/** Social rank index (see RANKS) */
/** Dignitas your offices and triumphs guarantee: above it, fame fades by a hundredth of the excess a month. */
export function dignitasFloor(s: GameState): number {
  return player(s).offices.reduce((a, o) => a + (OFFICES[o.office]?.dignitas ?? 0), 0) + ownTriumphs(s) * 40;
}
/** Where popularity drifts back to, a twenty-fifth of the gap a month. */
export function popularityRest(s: GameState): number {
  return 10 + rankOf(s, player(s)) * 3;
}

/** The most influence a man can hold: it rises with his rank and his dignitas. */
export function influenceCap(s: GameState): number {
  const pc = player(s);
  return 30 + rankOf(s, pc) * 25 + Math.round(pc.dignitas / 10);
}

export function rankOf(s: GameState, p: Person): number {
  if (s.princepsId === p.id) return 7;
  if (s.senate.princepsSenatus === p.id) return 6;
  if (hasHeld(p, 'censor')) return 5;
  if (hasHeld(p, 'consul') || hasHeld(p, 'dictator')) return 4;
  if (hasHeld(p, 'praetor')) return 3;
  if (p.senator) return 2;
  const fam = s.families[p.familyId];
  if (p.id === s.playerId) {
    if (netWorth(s) >= 100_000 || s.flags.equestrian) return 1;
    return 0;
  }
  return fam && fam.wealth >= 100_000 ? 1 : 0;
}

/** Every debt in Rome is cancelled: what he had lent (by name, and in the old loan book), and what he owed. Returns both sums. */
export function wipeDebts(s: GameState): [number, number] {
  const sum = (l?: { amount: number }[]) => (l ?? []).reduce((a, x) => a + x.amount, 0);
  const out: [number, number] = [Math.round(sum(s.player.loans) + (s.flags.loanBook ?? 0)), Math.round(sum(s.player.debts))];
  s.player.loans = []; s.player.debts = []; if (s.flags.loanBook) s.flags.loanBook = 0;
  return out;
}
export function netWorth(s: GameState): number {
  let w = s.player.money;
  for (const pr of s.player.properties) w += estateValue(pr);
  for (const v of s.player.ventures ?? []) w += v.stake; // money at sea is still yours, at cost
  w += companyWorth(s); // his firms (engine/societas.ts, R899)
  for (const d of s.player.debts ?? []) w -= d.amount; // and money borrowed never was
  return w;
}

import { PROPERTY_TYPES } from '../data/world';
/** The gang on an estate costs this share of its price (engine/fortune.ts estate orders). */
export const SLAVE_SHARE = 0.15;
/** What an estate you own would fetch. A latifundium is priced with its slaves: sold without them, it goes for less. */
export function estateValue(pr: { type: string; condition: number; labour?: string }): number {
  return propertyValue(pr.type, pr.condition) - (strippedOf(pr) ? Math.round(PROPERTY_TYPES[pr.type].cost * SLAVE_SHARE) : 0);
}
/** Its slaves, which came with the price, have been sold or lost. */
export const strippedOf = (pr: { type: string; labour?: string }): boolean => pr.type === 'latifundium' && pr.labour === 'tenants';
export function propertyValue(type: string, condition: number): number {
  const t = PROPERTY_TYPES[type];
  return Math.round(t.cost * (0.5 + condition / 200));
}

export function log(s: GameState, text: string, kind: LogEntry['kind'] = 'info'): void {
  s.log.push({ year: s.year, month: s.month, text: rulerWords(s, text), kind });
  if (s.log.length > 1200) trimLog(s); // never in a real month
}
/** The day-book has told his death already, this month or the last: whatever comes of it does not announce it again (R846). */
export function deathTold(s: GameState, p: Person | undefined): boolean {
  if (!p || p.alive) return false; const n = shortName(p), m = s.year * 12 + s.month;
  for (let i = s.log.length - 1; i >= 0 && m - (s.log[i].year * 12 + s.log[i].month) <= 1; i--) if (s.log[i].text.startsWith(n) && /^(?:, your [\w' -]+,)? has died/.test(s.log[i].text.slice(n.length))) return true;
  return false;
}
/** What a vote brought him, on the line that told the vote this month and not on another (R841); a line of its own when there is none. */
export function logWithVote(s: GameState, title: string, text: string, kind: LogEntry['kind'], alone = text): void {
  for (let i = s.log.length - 1; i >= 0 && s.log[i].year === s.year && s.log[i].month === s.month; i--) if (/^(PASSED|REJECTED)\b/.test(s.log[i].text) && s.log[i].text.includes(title)) { s.log[i] = { ...s.log[i], text: `${s.log[i].text} ${rulerWords(s, text)}`, kind }; return; }
  log(s, alone, kind);
}
/** The day-book keeps its last 600 lines. It is cut as a month begins and never in the middle of a scene: who writes a scene counts
 *  the lines from where it began, and in a full book found none (a passed scene told at length, a death told twice). The line that
 *  names the year in which the game began stays: the annals have those consuls from nowhere else (engine/annals.ts consulNames). */
export function trimLog(s: GameState): void {
  if (s.log.length <= 600) return;
  const named = s.log.splice(0, s.log.length - 600).find((e) => e.text.startsWith('The year bears the names of its consuls, '));
  if (named) s.log.unshift(named);
}

export function adjustWorld(s: GameState, key: WorldNum, delta: number): void {
  const w = s.world as unknown as Record<string, number>;
  if (key === 'treasury') {
    w.treasury = Math.round(w.treasury + delta);
    return;
  }
  w[key] = clamp(w[key] + delta, 0, 100);
}

export function applyWorldDeltas(s: GameState, deltas: Partial<Record<WorldNum, number>>, scale = 1): void {
  for (const [k, v] of Object.entries(deltas)) adjustWorld(s, k as WorldNum, (v as number) * scale);
}

/** Honorius closed the shows of gladiators at Rome in AD 404, after the monk Telemachus was killed in the arena (Theodoret 5.26). */
export const LAST_MUNUS = 404;
/** Whose it is: "Metellus'", "Cato's". */
export const whoseName = (n: string): string => (n.endsWith('s') ? `${n}'` : `${n}'s`);
/** The name of a man called after another: "Megabates the Younger", and his heir in turn "Megabates the Third" (R835). */
export const calledAfter = (name: string): string => { const m = / the (Younger|Third|Fourth|Fifth)$/.exec(name); return m ? name.replace(/ the \w+$/, ` the ${{ Younger: 'Third', Third: 'Fourth', Fourth: 'Fifth', Fifth: 'Sixth' }[m[1]]}`) : `${name} the Younger`; };
export function yearLabel(y: number): string {
  return y < 0 ? `${-y} BC` : `AD ${y}`;
}

export function auc(y: number): number {
  return y < 0 ? 754 + y : 753 + y;
}

export function fmtMoney(n: number): string {
  const sign = n < 0 ? '−' : '';
  n = Math.abs(Math.round(n));
  if (n >= 10_000_000) return `${sign}${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000_000) return `${sign}${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 100_000) return `${sign}${Math.round(n / 1000)}k`;
  return sign + n.toLocaleString('en-US');
}

export function living(s: GameState): Person[] {
  return Object.values(s.people).filter((p) => p.alive);
}


/** Living members of the player's house. Cached: the key changes whenever someone is born or created
 *  (nextId), changes house (flags.famEpoch, bumped in family.ts), or the player's house changes. */
const pfmCache = new WeakMap<object, { key: string; list: Person[] }>();
export function playerFamilyMembers(s: GameState): Person[] {
  return playerHouseAll(s).filter((p) => p.alive);
}

/** Everyone of the player's house, living and dead (cached). */
export function playerHouseAll(s: GameState): Person[] {
  const key = `${thisMove()}:${s.playerFamilyId}:${s.nextId}:${s.flags.famEpoch ?? 0}`;
  const hit = pfmCache.get(s.people);
  const all = hit && hit.key === key ? hit.list : Object.values(s.people).filter((p) => p.familyId === s.playerFamilyId);
  if (!hit || hit.key !== key) pfmCache.set(s.people, { key, list: all });
  return all.filter((p) => p.familyId === s.playerFamilyId);
}

/** People grouped by house, cached for the current month (rebuilt when the month or the head count changes).
 *  Callers must still check alive/familyId: a death or adoption inside the month is not reindexed. */
const famIndex = new WeakMap<object, { key: string; map: Record<string, Person[]> }>();
export function byFamily(s: GameState): Record<string, Person[]> {
  const key = `${thisMove()}:${s.year}:${s.month}`;
  const hit = famIndex.get(s.people);
  if (hit && hit.key === key) return hit.map;
  const map: Record<string, Person[]> = {};
  for (const p of Object.values(s.people)) (map[p.familyId] ??= []).push(p);
  famIndex.set(s.people, { key, map });
  return map;
}

// What is being resolved right now (an action, event or decision): the reason an opinion change is remembered under.
// Transient and never saved; set only for the length of one synchronous call.
let cause: string | undefined;
export function withCause<T>(why: string, f: () => T): T {
  const prev = cause;
  cause = why;
  try { return f(); } finally { cause = prev; }
}

/** Change a person's opinion of the player, remembering why (the explicit reason, or what is happening now). */
export function addOpinion(p: Person, d: number, why?: string): void {
  const before = p.opinion;
  p.opinion = clamp(Math.round(p.opinion + d), -100, 100); // whole numbers: it is shown everywhere as it stands
  const got = p.opinion - before;
  const r = why ?? cause;
  if (got && r) noteOpinion(p, r, got);
}

const MAX_MODS = 8;
/** Record a reason for an opinion already changed (for code that sets opinion directly). */
export function noteOpinion(p: Person, r: string, v: number): void {
  const mods = p.opMods ?? [];
  const m = mods.find((x) => x.r === r);
  if (m) m.v += v;
  else mods.push({ r, v });
  const kept = mods.filter((x) => Math.round(x.v) !== 0).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, MAX_MODS);
  if (kept.length) p.opMods = kept;
  else delete p.opMods;
}

/** His opinion of you, explained: remembered reasons, and the rest (his house's feeling and older dealings). */
export function opinionBreakdown(p: Person): { r: string; v: number }[] {
  const mods = (p.opMods ?? []).map((m) => ({ r: m.r.replace(/^\p{Ll}/u, (c) => c.toUpperCase()), v: Math.round(m.v) })).filter((m) => m.v !== 0);
  const rest = p.opinion - mods.reduce((a, m) => a + m.v, 0);
  if (rest) mods.push({ r: `${p.gender === 'f' ? 'Her' : 'His'} house's feeling for yours, and older dealings`, v: rest });
  return mods;
}

/** The breakdown as a one-line tip, for any place an opinion is shown. */
export function opinionTip(p: Person): string {
  const b = opinionBreakdown(p);
  if (!b.length) return 'No particular feeling about you.';
  return `${b.map((m) => `${m.r}: ${signed(m.v)}`).join(' · ')}. What you did fades with the years, by ${p.gender === 'f' ? 'her' : 'his'} nature.`;
}

export function addStanding(s: GameState, f: keyof GameState['player']['standing'], d: number): void {
  s.player.standing[f] = clamp(s.player.standing[f] + d, -100, 100);
}

export function addRelation(s: GameState, familyId: string, d: number): void {
  const f = s.families[familyId];
  if (!f || f.isPlayer) return;
  // a house in blood feud with yours is not won back by dinners and gifts: only terms end it (engine/houses.ts)
  const cap = d > 0 && s.sflags.nemesis === familyId ? Math.max(f.relation, FEUD_CAP) : 100;
  f.relation = clamp(f.relation + d, -100, cap);
}
/** The warmest a house in feud with yours can feel before it accepts terms. */
export const FEUD_CAP = -20;


export function currentOfficeHolders(s: GameState, office: string): Person[] {
  return (s.magistrates[office] ?? []).map((id) => s.people[id]).filter(Boolean);
}


/** Number of seats an office has under current laws */
/** How many are chosen for a term (the one the next vote fills, unless told). */
export function seatsFor(s: GameState, office: string, term = addYears(pollYear(s), 1)): number {
  const list = SEATS[office];
  if (!list) return OFFICES[office].seats;
  // the men now being chosen, or in office, are counted by the year they serve in; Caesar's numbers and the emperors' are
  // history's, and hold while the game keeps to it. The law on the magistracies makes Sulla's numbers in any game.
  const at = (y: number) => list.reduce((n, [from, k]) => (y >= from ? k : n), list[0][1]);
  const law = s.laws.some((l) => l.id === 'lex_cornelia_magistratibus');
  if (imperialNames(s) ? !!s.flags.fasti_drift && term < -29 : !!s.flags.fasti_drift || term >= -29) return at(law ? -80 : Math.min(-81, term));
  return term >= -80 && term < -46 && !law ? at(-81) : term < -80 && law ? at(-80) : at(term);
}

export function lawEnacted(s: GameState, id: string): boolean {
  return s.laws.some((l) => l.id === id);
}

export function signed(n: number): string {
  const r = Math.round(n);
  return r > 0 ? `+${r}` : r < 0 ? `−${-r}` : '0';
}
/** "+3" / "−3" / "+0", with a true minus sign to match money ("−300 denarii"). */
/** A number as print has it: a true minus sign, no plus. */
export const minus = (n: number): string => (n < 0 ? `−${-n}` : `${n}`);
export function sgn(n: number): string {
  return n < 0 ? `−${-n}` : `+${n}`;
}

/** Senators in the player's debt (Crassus-style): they vote as their creditor wishes. */
export function debtorSenators(s: GameState): number {
  const book = s.flags.loanBook ?? 0;
  const fromBook = book <= 0 ? 0 : Math.floor(Math.sqrt(book / 20_000) * 4);
  // and the named men you lent to (engine/fortune.ts)
  const named = (s.player.loans ?? []).filter((l) => { const p = s.people[l.personId]; return p?.alive && p.senator && !p.exiled; }).length;
  return Math.min(90, fromBook + named);
}

/** Senators of houses bound to the player by marriage who still think well of him. */
export function kinSenators(s: GameState): Person[] {
  return Object.values(s.people).filter((p) => p.alive && p.senator && !p.exiled && p.id !== s.playerId && p.gender === 'm' && s.families[p.familyId]?.alliance && p.opinion > -10);
}

/** Allied houses (by marriage). */
export function alliedFamilies(s: GameState): Family[] {
  return Object.values(s.families).filter((f) => !f.isPlayer && f.alliance);
}

/** A house named in the plural, as Romans did: the Cornelii, the Vibii, the Aurelii Valerii. */
/** Short names in a list, two men of one name told apart by their age ("P. Appuleius the elder and P. Appuleius the younger"). */
export function namesApart(s: GameState, ps: Person[]): string[] {
  return ps.map((p) => {
    const same = ps.filter((q) => shortName(q) === shortName(p));
    if (same.length < 2) return shortName(p);
    if (same.length > 2) return `${shortName(p)} (aged ${age(s, p)})`;
    const other = same.find((q) => q !== p)!;
    const elder = p.birthYear < other.birthYear || (p.birthYear === other.birthYear && ps.indexOf(p) < ps.indexOf(other));
    return `${shortName(p)} the ${elder ? 'elder' : 'younger'}`;
  });
}
/** The generals this head of the house has served under. */
export const servedUnder = (s: GameState, id: string): boolean => (s.sflags[`served_${s.playerId}`] ?? '').split(',').includes(id);
export function noteServed(s: GameState, id: string): void {
  if (!servedUnder(s, id)) s.sflags[`served_${s.playerId}`] = [...(s.sflags[`served_${s.playerId}`] ?? '').split(',').filter(Boolean), id].join(',');
}

export function gentes(nomen: string): string {
  return nomen.split(' ').map((w) => (w.endsWith('ius') ? w.slice(0, -3) + 'ii' : w.endsWith('us') ? w.slice(0, -2) + 'i' : w.endsWith('a') ? w + 'e' : w.endsWith('o') ? w + 'nes' : w)).join(' ');
}

/** An office held, and not one that is only spoken of: "Messenger to the Consuls", "struck from the Senate by the censors". */
const MAGISTRATE = /(?<!\b(?:the|a|an|every|by|to|with|under|of|for|against|before|from) )\b(?:consul|praetor|aedile|censor)\b(?! [A-Z])/i;
/** The words of a place say that it is Rome, and not "away from Rome" (engine/place.ts: a man withdrawn into exile). */
export const inRomeWords = (where: unknown): boolean => /\bRome\b/.test(String(where)) && !/\b(?:from|outside|near|out of) Rome\b/i.test(String(where));
/** Has anyone of the player's house held a curule office (and so earned a wax mask in the atrium)? */
/** He began with nobody and nothing (engine/solusState.ts, R875), and has not yet made anything of it: no hall, no masks and
 *  no slave, whatever his name is. */
export const ruined = (s: GameState): boolean => !!s.flags.solus && s.player.generation === 1 && s.player.money < 30_000 && !s.people[s.playerId]?.senator && !s.player.properties.some((p) => ['domus', 'villa', 'latifundium'].includes(p.type));
export function houseHasMasks(s: GameState): boolean {
  if (ruined(s)) return false;
  // a freedman's house has no dead magistrate to make a mask of until his son is dead
  if (s.sflags.background === 'libertus' && (s.player.generation ?? 1) <= 2) return false;
  const curule = ['aedile', 'praetor', 'consul', 'censor', 'dictator'];
  return s.families[s.playerFamilyId].patrician || s.families[s.playerFamilyId].prestige >= 25 || Object.values(s.people).some((p) => p.familyId === s.playerFamilyId && p.offices.some((o) => curule.includes(o.office)))
    || !!s.player.houseHistory.some((h) => MAGISTRATE.test(h));
}

/** One of several wordings, chosen by the date (not the RNG, so a text can be shown twice and read the same). */
export function vary<T>(s: GameState, list: readonly T[], salt = 0): T {
  let h = Math.imul((s.year + 1000) | 0, 2654435761) ^ Math.imul(s.month + 1, 40503) ^ Math.imul(salt + 1, 97);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return list[((h ^ (h >>> 13)) >>> 0) % list.length];
}

/** "a" or "an" before a word ("an advocate", "a banker"). */
export const aOrAn = (word: string): string => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;

/** The player has a living wife at home (scenes that mention her check this first). */
export const hasWife = (s: GameState): boolean => { const pc = s.people[s.playerId]; const w = pc?.spouseId ? s.people[pc.spouseId] : undefined; return !!w?.alive && w.gender === 'f'; };

/** You hold the throne under the Principate: no one sues you, lends to you, or sells you a trade (engine/courts.ts,
 *  creditors.ts, commerce.ts), and a line that says "Caesar" did a thing means you. */
/** Elected, and not yet in office: a magistrate-designate stays in Rome until his year begins. */
export const designate = (s: GameState): boolean => Object.values(s.electedNext ?? {}).some((ids) => ids.includes(s.playerId));
export const designateBar = (s: GameState): string | null => (designate(s) ? 'You are elected to office for next year: a magistrate-designate stays in Rome.' : null);
export const isPrinceps = (s: GameState): boolean => imperialNames(s) && s.princepsId === s.playerId;
/** The colleagues of the tetrarchy, Caesars and Augusti beside the man the game seats as Princeps, and the year from
 *  which each wore the purple (by data/contemporaries.ts key). */
const COLLEAGUES: Record<string, number> = { galerius: 293, constantius: 293, constantine_y: 306, licinius: 308 };
/** He wears the purple, or has worn it: no private senator, so not a man to prosecute, to hire, to borrow from, or to
 *  meet in the Forum as one great man among others. Every pool of "a great man" asks this. */
export function wearsPurple(s: GameState, p: Person): boolean {
  if (p.id === s.princepsId || p.id === s.sflags.retiredPrinceps || p.offices.some((o) => o.office === 'princeps')) return true;
  return imperialNames(s) && !!p.hist && s.year >= (COLLEAGUES[p.hist] ?? Infinity);
}

/** The name of a daughter born now: the ordinal after the highest any living woman born to the house bears, so an elder is
 *  never named after a younger ("Minor" at ten beside "Minima" at twelve). A daughter who bears no ordinal is the first. */
export function nextOrdinal(s: GameState, familyId: string, nomen: string): string {
  let top = -1;
  for (const p of Object.values(s.people)) {
    if (!p.alive || p.gender !== 'f' || p.nomen !== nomen || (p.familyId !== familyId && !(p.fatherId && s.people[p.fatherId]?.familyId === familyId))) continue;
    if (p.cognomen === undefined && p.spouseId && !p.fatherId) continue; // a bride who came in, of the same name
    const i = p.cognomen === 'Minima' ? 1 : p.cognomen === undefined ? 0 : FEMALE_ORDINALS.indexOf(p.cognomen);
    top = Math.max(top, i);
  }
  return FEMALE_ORDINALS[Math.min(top + 1, FEMALE_ORDINALS.length - 1)];
}
/** No mother has two children within ten months, unless they are twins: whoever comes too soon after another was born a year earlier (the
 *  world's creation). The player's own birth stands. */
export function spaceBirths(kids: Person[], fixed: string): void {
  const at = (p: Person): number => p.birthYear * 12 + (p.birthMonth ?? 0), close = (a: Person, b: Person): boolean => { const d = Math.abs(at(a) - at(b)); return d > 0 && d < 10; };
  for (let go = 0; go < 12; go++) {
    const pair = kids.flatMap((a, i) => kids.slice(i + 1).map((b): [Person, Person] => [a, b])).find(([a, b]) => close(a, b));
    if (!pair) return;
    const [a, b] = pair, p = a.id === fixed ? b : b.id === fixed ? a : at(a) < at(b) ? a : b;
    p.birthYear = addYears(p.birthYear, -1);
  }
}
/** Name the daughters born to a house by the order of their births (the world's creation, engine/newgame.ts). */
export function orderDaughters(girls: Person[]): void {
  [...girls].sort((a, b) => a.birthYear - b.birthYear || (a.birthMonth ?? 0) - (b.birthMonth ?? 0)).forEach((g, i) => { g.cognomen = FEMALE_ORDINALS[Math.min(i, FEMALE_ORDINALS.length - 1)]; });
}
const BY_FORCE = 'killed|executed|cut down|drowned|clubbed|beheaded|murdered|stabbed|trampled|caught|betrayed|found in hiding|poisoned|crushed|struck|burned|crucified';
const byForce = new RegExp(`^(?:${BY_FORCE})\\b`);
/** How a man's end is put: he "dies in his bed", but he "is killed at Cannae" (never "dies killed"). */
export const diesHow = (cause: string, past = false): string => `${byForce.test(cause) ? (past ? 'was' : 'is') : past ? 'died' : 'dies'} ${cause}`;
/** the line of the log in which the head of the house dies: [name, how, age] (written by family.ts, read by the annals) */
export const HEAD_DIES = new RegExp(`^(.+?) (?:dies|is(?= (?:${BY_FORCE})\\b)) (.+), aged (\\d+)\\.$`);

/** Leading his legions against Rome in a civil war of his own (engine/era.ts): he has crossed the boundary of his province,
 *  and is nobody's governor until it is over. No assizes, no petitions, no roads built, no friend's letter about the
 *  seats in the Senate (R570). */
export const onTheMarch = (s: GameState): boolean => s.era === 'civil_war' && s.sflags.cwRebel === s.playerId && !!s.player.command;

/** What a purse holds, as a sentence says it after "you" or "your house": a debt is told as a debt, and never as nothing. */
export const inHand = (s: GameState, have: 'have' | 'has' = 'have'): string => (s.player.money < 0
  ? `${have === 'has' ? 'is' : 'are'} ${Math.ceil(-s.player.money).toLocaleString('en-US')} denarii in debt`
  : `${have} ${Math.floor(s.player.money).toLocaleString('en-US')} denarii`);

/** The dictator of these months, for the lists of magistrates and for who leads in Italy (engine/dictator.ts names him). */
export const dictatorNow = (s: GameState): Person | undefined => { const d = s.sflags.dictator ? s.people[s.sflags.dictator] : undefined; return d?.alive && s.year * 12 + s.month < (s.flags.dictatorUntil ?? 0) ? d : undefined; };

/** Whether `year` fell in your late father's time at the head of the house, so that what "you" did then, he did: the
 *  house chronicle records the death of each head (family.ts playerDies). A first head, or an heir whose father never
 *  held the house, did it himself. */
export function fathersTime(s: GameState, year: number): boolean {
  const f = s.people[player(s).fatherId ?? ''];
  return !!f && !f.alive && f.deathYear !== undefined && year <= f.deathYear && s.player.houseHistory.some((h) => h.includes(`: death of ${fullName(f)},`));
}
