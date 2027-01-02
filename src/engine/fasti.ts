// The fasti. Romans did not number their years: they named them after the two consuls ("in the consulship of
// Messalla and Piso"), and a man's highest hope was that a year would carry his name for ever.
import { imperialNames } from './factionNames';
import type { Faction, Family, GameState, Person } from './types';
import { addYears, log, newId, shortName, yearsBetween } from './util';
import { AFTER_CONSULS, FASTI, fastiIn, readFasti, type FastiName, type FastiPrince } from '../data/fasti';
import { DEATHS } from '../data/historyLock';
import { MAGISTRATUS } from '../data/magistratus';
import { prepareMagistrates } from './magistratus';
import { figureOf, figuresNamed, sameMan } from '../data/contemporaries';
import { gensOf } from '../data/names';
import { randInt } from './rng';
import { makePerson, seatFigure } from './newgame';
import { idesCame, offScriptRuler, ruler } from './timeline';
import { notePassed, passedIn } from './fastiPassed';
import { HIST_GENERALS } from '../data/histwars';

/** "the consulship of X and Y", with the player first if he is one of them. Under the emperors, while history runs on
 *  its rails, a year an emperor opened as consul keeps his name (the men of the game's college are its suffects). */
export function consulship(s: GameState, plain = false, year = s.year): string {
  const ids = (s.magistrates.consul ?? []).filter((id) => s.people[id]);
  if (!ids.length && year < 284) return '';
  const mine = !plain && ids.includes(s.playerId);
  if (!mine && AFTER_CONSULS[year] && imperialNames(s) && fastiOnRails(s)) return AFTER_CONSULS[year]; // no one was named that year
  const one = soleConsul(s, year);
  if (one) return mine && one !== shortName(s.people[s.playerId]) ? `your consulship, with ${one}` : mine ? 'your consulship' : `the consulship of ${one}`;
  if (!plain && ids.includes(s.playerId)) {
    const other = ids.find((id) => id !== s.playerId);
    const pr = openingPrinces(s, year) ?? [];
    if (pr.length === 1) return `your consulship, with ${pr[0]}`; // the emperor sits beside you
    return other ? `your consulship, with ${shortName(s.people[other])}` : 'your consulship';
  }
  const named = eponyms(s, year);
  if (named) return `the consulship of ${named.join(' and ')}`;
  // the year keeps both its names when one of the two has fallen (Paullus at Cannae, R846)
  const both = ids.length === 1 && year < 284 ? Object.values(s.people).filter((p) => p.offices.some((o) => o.office === 'consul' && o.year === year)).map((p) => p.id) : [];
  return `the consulship of ${(both.length === 2 && both.includes(ids[0]) ? both : ids).map((id) => shortName(s.people[id])).join(' and ')}`;
}

/** A late year that Rome dated by one man, because it did not own the other court's consul (394, 399, 400): his name, or
 *  the name of the man who holds his chair in this game. */
function soleConsul(s: GameState, year: number): string | undefined {
  if (year < 284 || FASTI[year]?.length !== 1 || !imperialNames(s) || !fastiOnRails(s)) return undefined;
  const { man } = readFasti(FASTI[year][0]);
  if (!man) return undefined;
  const sitting = s.people[(s.sflags[`fasti_${year}`] ?? '').split(',')[0]];
  const holder = passedIn(s, year).find((x) => x.name === nameKey(man))?.holder;
  return shortName(s.people[holder ?? ''] ?? sitting ?? ({ ...man, gender: 'm' } as unknown as Person));
}
/** Who gives this year its name, and which of the game's sitting consuls do not: the men who sit in the chairs at Rome as
 *  suffects, since the year is another's (an emperor's, or a man's the other court named). One source for the header, the Senate
 *  page and the Career page (R556). */
export function yearConsuls(s: GameState): { named: string; suffects: Person[] } {
  const named = consulship(s);
  const sitting = (s.magistrates.consul ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p);
  return { named, suffects: named ? sitting.filter((p) => p.id !== s.playerId && !named.includes(shortName(p))) : [] };
}

// ————— The fasti on history's rails (data/fasti.ts) —————
// sflags.fasti_<year>: the year's seats, comma-joined: a man's id, '' (not yet found: asked again before the
// elections) or '-' (an emperor's seat, or a man history gave it who was gone before his year).
// sflags.fastiMan_<id>: a real consul the fasti seated, not a namesake of a famous man (data/contemporaries.ts).
// sflags.fastiOut_<year>: the man of history whose chair another holds that year (engine/fastiPassed.ts). One chair lost
// breaks nothing: the next year goes back to its recorded men (R545d).
// flags.fasti_drift: the game's own history has left the fasti for good, and the elections run free from now on: the
// player has worn the purple, or the Republic still stands when Augustus should have held it.

/** Is the game's history still history's? Not once the player has ruled Rome, nor while the Republic outlives its years,
 *  nor while a man history never put there holds the throne (engine/timeline.ts offScriptRuler). */
export function fastiOnRails(s: GameState): boolean {
  if (s.flags.fasti_drift) return false;
  if (s.year >= -26 && !imperialNames(s)) return false; // a Republic that never fell
  // the years of Caesar's heirs, in a game where Caesar did not die on the Ides (beaten in his war, or never master of Rome):
  // no Octavian is consul in 43, and nobody shares out the world (R584)
  if (s.year > -44 && s.year < -27 && !ruler(s) && !idesCame(s)) return false;
  // a throne off history's course ends the rails; one man's exile or early death does not (the seating brings a living
  // consul forward or makes one of his house), nor does the timeline's bookkeeping (tl_init) or the player's sides
  if (offScriptRuler(s)) return false;
  return true;
}

export const isFastiMan = (s: GameState, id: string): boolean => !!s.sflags[`fastiMan_${id}`];
/** A real consul of a year still to come, while history runs on its rails: the courts and the Senate do not drive him out first. */
export const fastiAwaits = (s: GameState, id: string): boolean => fastiOnRails(s) && Number(s.sflags[`fastiMan_${id}`] ?? -9999) >= s.year;

const seatsOf = (s: GameState, year: number): string[] | undefined => s.sflags[`fasti_${year}`]?.split(',');

/** The men history gave the consulship of `year` (an election held the year before), living and free to take it. */
export function fastiMen(s: GameState, year: number): Person[] {
  if (!fastiOnRails(s)) return [];
  return (seatsOf(s, year) ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p && p.alive && !p.exiled && p.id !== s.playerId);
}

/** History gave this man the consulship that the elections of `electionYear` fill. */
export function fastiSeat(s: GameState, id: string, office: string, electionYear: number): boolean {
  return office === 'consul' && fastiOnRails(s) && !!seatsOf(s, addYears(electionYear, 1))?.includes(id);
}

const nameKey = (x: { praenomen: string; nomen: string; cognomen?: string }) => `${x.praenomen}|${x.nomen}|${x.cognomen ?? ''}`;
const ageIn = (p: Person, year: number) => yearsBetween(p.birthYear, year);

/** A man the game made who already goes by a real man's full name gives it up when the real man comes: another praenomen
 *  of his house. No dice. */
export function freeName(s: GameState, n: { praenomen: string; nomen: string; cognomen?: string }): void {
  const kin = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.nomen === n.nomen && (p.cognomen ?? '') === (n.cognomen ?? ''));
  for (const p of kin) {
    if (p.praenomen !== n.praenomen || p.hist || isFastiMan(s, p.id) || p.id === s.playerId || s.families[p.familyId]?.isPlayer) continue;
    const free = ['Gaius', 'Lucius', 'Publius', 'Quintus', 'Marcus', 'Gnaeus', 'Titus', 'Aulus', 'Sextus'].find((x) => x !== n.praenomen && !kin.some((k) => k.praenomen === x) && !figuresNamed(x, p.nomen, p.cognomen, s.sflags.scenario).length);
    if (free) p.praenomen = free;
  }
}
/** Find the real consul of `year` among the living, or make him. '' when a famous man of that name is still to be
 *  seated (data/interludes.ts brings him forward in January), so he is asked for again before the elections. */
function findConsul(s: GameState, n: FastiName, year: number): string {
  const key = nameKey(n);
  const living = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && nameKey(p) === key && !s.families[p.familyId]?.isPlayer && p.id !== s.playerId);
  if (!n.other) {
    // the famous man himself, his own consulship first (Africanus in 205, not his dead father)
    const fame = living.filter((p) => p.hist).sort((a, b) => Number(careerHas(b, year)) - Number(careerHas(a, year)));
    if (fame.length) return fame[0].id;
    const again = living.find((p) => isFastiMan(s, p.id) && (ageIn(p, year) <= 75 || DEATHS.some((d) => d.name === key && d.dies >= year && p.offices.some((o) => o.office === 'consul' && o.year === d.of)))); // Servianus was consul again at eighty-five
    if (again) return again.id;
    // a famous man of that name not yet in Rome is brought forward now (Crassus for 70 BC in a game begun in 91); one who
    // has already died in this game leaves the seat to the elections
    const famed = figuresNamed(n.praenomen, n.nomen, n.cognomen, s.sflags.scenario).filter((f) => !f.ruler && f.born <= year - 25 && (f.dies ?? f.born + 80) >= year)
      .sort((a, b) => Number([...(b.held ?? []), ...(b.fate ?? [])].some(([o, y]) => o === 'consul' && y === year)) - Number([...(a.held ?? []), ...(a.fate ?? [])].some(([o, y]) => o === 'consul' && y === year)));
    if (famed.length) {
      if (Object.values(s.people).some((p) => p.hist && sameMan(figureOf(p), famed[0]))) return '';
      const p = seatFigure(s, famed[0]);
      s.flags.figGen = (s.flags.figGen ?? 0) + 1; // the elections' list of famous men is read afresh
      return p.id;
    }
    // the consul's age: forty-two by the law on offices of 180 BC, less before it and under the emperors
    const least = year > -180 && year < -27 ? 42 : year <= -180 ? 30 : 33;
    const plain = living.find((p) => !p.hist && !p.exiled && ageIn(p, year) >= least && ageIn(p, year) <= 75);
    if (plain) return plain.id;
    freeName(s, n); // an exile or a boy of his house who goes by his name is not he
  }
  return mintConsul(s, n, year).id;
}

const careerHas = (p: Person, year: number) => !!figureOf(p) && [...(figureOf(p)!.held ?? []), ...(figureOf(p)!.fate ?? [])].some(([o, y]) => o === 'consul' && y === year);

/** A real consul the game has not met: a senator of his house at the top of his career, an ex-praetor of three years. */
export function mintConsul(s: GameState, n: Omit<FastiName, 'other'>, year: number): Person {
  const word = n.cognomen?.split(' ')[0];
  const houses = Object.values(s.families).filter((f) => !f.isPlayer && f.nomen === n.nomen);
  let fam: Family | undefined = houses.find((f) => f.cognomen === word) ?? houses.find((f) => !f.cognomen) ?? (word ? undefined : houses[0]);
  if (!fam) {
    const g = gensOf(n.nomen, year);
    fam = { id: newId(s, 'f'), nomen: n.nomen, cognomen: word, patrician: g?.patrician ?? false, prestige: g?.prestige ?? 35, wealth: g?.wealth ?? 400_000, faction: (g?.faction ?? 'moderates') as Faction, relation: randInt(s, -10, 10) };
    s.families[fam.id] = fam;
  }
  const r = () => randInt(s, 6, 12);
  const p = makePerson(s, {
    familyId: fam.id, gender: 'm', birthYear: addYears(year, -randInt(s, 42, 48)), praenomen: n.praenomen, nomen: n.nomen, cognomen: n.cognomen,
    faction: fam.faction, stats: { oratory: r(), martial: r(), intrigue: r(), stewardship: r(), learning: r() }, ambition: 0.85, keepName: true,
  });
  p.opinion = fam.relation + randInt(s, -10, 10);
  p.offices.push({ office: 'quaestor', year: addYears(year, -12) }, { office: 'praetor', year: addYears(year, -3) });
  p.senator = true;
  p.dignitas = 170;
  if (!fam.headId || !s.people[fam.headId]?.alive) fam.headId = p.id;
  return p;
}

/** Find (or make) the real consuls of `year`, ahead of the elections that fill it. Asked again before the elections for
 *  a seat not yet found; a man found and then lost (dead, exiled) is not replaced: history has moved. */
export function prepareFasti(s: GameState, year: number): void {
  const list = fastiIn(s, year);
  if (!fastiOnRails(s)) return;
  if (list) aside(s, year, () => prepareInner(s, year, list));
  if (MAGISTRATUS[year]) aside(s, year + 5000, () => prepareMagistrates(s, year));
}

/** The fasti's dice and ids come from a stream of their own, derived from the game's seed and the year, and the game's
 *  own dice and id counter are put back afterwards: meeting the consuls changes nothing else in a seeded game. */
export function aside(s: GameState, year: number, fn: () => void): void {
  const rng = s.rng, next = s.nextId;
  s.rng = (Math.imul(s.seed ^ 0x5f3759df, 2654435761) + year * 7919) | 0;
  s.nextId = s.flags.fastiNextId ?? 1_000_000;
  try { fn(); } finally {
    s.flags.fastiNextId = s.nextId;
    s.rng = rng; s.nextId = next;
  }
}

function prepareInner(s: GameState, year: number, list: string[]): void {
  const had = seatsOf(s, year);
  const seats = list.map((entry, i) => {
    const prev = had?.[i];
    if (prev !== undefined && prev !== '') return prev;
    const { man } = readFasti(entry);
    if (!man) return '-';
    const id = findConsul(s, man, year);
    if (id && !s.people[id].hist) s.sflags[`fastiMan_${id}`] = String(year);
    return id;
  });
  s.sflags[`fasti_${year}`] = seats.join(',');
}

/** January: the year's consuls take office. Where one of them is not the man history gave it (the player, or a man of the
 *  game's making in the chair of one who is dead or gone), that one chair is noted, the man passed over is told of, and
 *  the years after keep to their recorded men (R545d). An emperor's seat is a suffect's: no matter. Only a player who has
 *  worn the purple sets the elections free for good. */
export function fastiInaugurated(s: GameState): void {
  if (s.princepsId === s.playerId && s.people[s.playerId]?.alive && !s.flags.fasti_drift) {
    s.flags.fasti_drift = 1;
    s.sflags.fasti_driftWhy = `${s.year}: the player rules Rome`;
  }
  const list = fastiIn(s, s.year);
  if (!list || !fastiOnRails(s)) return;
  const seats = seatsOf(s, s.year) ?? [];
  const sitting = s.magistrates.consul ?? [];
  const men = list.map((e, i) => ({ man: readFasti(e).man, id: seats[i] })).filter((x) => x.man);
  // a famous man history let die about his year (Marius in 86, Verginius Rufus in 97) leaves it as history did
  const diedOnTime = (id: string) => { const f = figureOf(s.people[id]); return !!f && f.dies !== undefined && Math.abs(f.dies - s.year) <= 1 && !s.people[id].alive; };
  const missing = men.filter((x) => !x.id || x.id === '-' || (!sitting.includes(x.id) && !diedOnTime(x.id)));
  // a famous man history made suffect that year (Hadrian in 108) is no stranger to the fasti; the year the emperors opened
  // themselves has no man of history's to lose: the player sits as their suffect
  const strangers = sitting.filter((id) => !seats.includes(id) && (id === s.playerId || !(s.people[id] && careerHas(s.people[id], s.year))));
  notePassed(s, s.year, missing.slice(0, strangers.length).map((x, i) => ({ lost: x.id && x.id !== '-' ? x.id : '', name: nameKey(x.man!), holder: strangers[i] })));
  const mine = passedIn(s, s.year).find((x) => x.holder === s.playerId);
  const lost = mine && s.people[mine.lost];
  if (lost?.alive && !lost.exiled) log(s, `${shortName(lost)}, whom most of Rome had down for the consulship you hold, has been passed over. His friends give out that he will wait for the next empty chair.`, 'politics');
}

/** The men who lost a consulship to another in the last ten years and have not had one since, living and free: an empty
 *  chair is theirs before it is a stranger's. The first passed over comes first. */
export function passedOver(s: GameState, year: number): Person[] {
  const out: Person[] = [];
  for (let i = 10; i >= 1; i--) for (const x of passedIn(s, addYears(year, -i))) {
    const p = s.people[x.lost];
    if (p?.alive && !p.exiled && !out.includes(p) && !p.offices.some((o) => o.office === 'consul' && o.year > addYears(year, -i)) && ageIn(p, year) <= 75) out.push(p);
  }
  return out;
}

/** The men whose consulship the wars and the great scenes of the age are hung on: beside a player who has won a chair, the
 *  other is theirs before any other man's. */
const PIVOTS: ReadonlySet<string> = new Set([...Object.values(HIST_GENERALS).flat(), 'cicero']);
/** The player has won a chair of `year`: the colleague history leaves him, and so the man who loses his. The man the age is
 *  hung on is kept, then a famous man, then the better placed in the poll; no two of one gens, and before 172 BC a plebeian
 *  beside a patrician (Livy 42.9.8: the first two plebeians). undefined: none of history's men is there to sit. */
export function colleagueFor(s: GameState, year: number, winners: string[]): Person | undefined {
  const pc = s.people[s.playerId], patrician = (p: Person) => !!s.families[p.familyId]?.patrician;
  const poll = (p: Person) => { const i = winners.indexOf(p.id); return i < 0 ? 99 : i; };
  const worth = (p: Person) => (p.hist && PIVOTS.has(p.hist) ? 8 : 0) + (p.nomen !== pc.nomen ? 4 : 0) + (year < -172 && patrician(p) !== patrician(pc) ? 2 : 0) + (p.hist ? 1 : 0);
  return fastiMen(s, year).sort((a, b) => worth(b) - worth(a) || poll(a) - poll(b))[0];
}

/** An emperor's seat: the prince, if he lives, or died in the year that bears his name (Galba in 69, Decius in 251: the
 *  year kept the names of the men who opened it). */
function prince(s: GameState, pr: FastiPrince, year: number): Person | undefined {
  const opened = (p: Person) => p.alive || (p.deathYear !== undefined && p.deathYear >= year);
  if (pr.key) return Object.values(s.people).find((p) => opened(p) && p.hist === pr.key);
  const key = pr.name && nameKey(pr.name);
  return Object.values(s.people).find((p) => opened(p) && p.gender === 'm' && nameKey(p) === key);
}

/** The prince has been in this game, alive or dead. */
const known = (s: GameState, pr: FastiPrince): boolean => { const key = pr.name && nameKey(pr.name); return Object.values(s.people).some((p) => (pr.key ? p.hist === pr.key : p.gender === 'm' && nameKey(p) === key)); };

/** The emperors who open `year` as consuls, as history dates it: living, or never met in this game, and none of them while
 *  a man sits on the throne whom history never put there. It outlives the rails: a consulship of the player's changes who
 *  sits beside the emperors, not the emperors. */
export function openingPrinces(s: GameState, year: number): string[] | undefined {
  const list = fastiIn(s, year);
  if (!list || !imperialNames(s) || (!fastiOnRails(s) && offScriptRuler(s))) return undefined;
  const read = list.map(readFasti).filter((r) => r.prince);
  // a prince the game has never had in Rome (Volusianus in 253) names his year all the same; one it had, and who is dead, does not
  if (!read.length || !read.every((r) => prince(s, r.prince!, year) || !known(s, r.prince!))) return undefined;
  return read.map((r) => labelNow(s, r.prince!));
}
/** The name the prince goes by today: next year's consuls are read out in 28 BC, and nobody is called Augustus until the
 *  January after. */
const labelNow = (s: GameState, pr: FastiPrince): string => (pr.label === 'Augustus' && s.year < -27 ? 'Caesar' : pr.label);

/** The names a year under the emperors bears, when one of its princes opened it. Off the rails the other seat is the
 *  game's own man's: `others`, or the first of the sitting college. */
export function eponyms(s: GameState, year = s.year, others?: string[]): string[] | undefined {
  const princes = openingPrinces(s, year);
  if (!princes) return undefined;
  const read = fastiIn(s, year)!.map(readFasti);
  const seats = seatsOf(s, year) ?? [];
  const rails = fastiOnRails(s);
  const own = others ?? (s.magistrates.consul ?? []).filter((id) => s.people[id]).map((id) => shortName(s.people[id]));
  return read.map((r, i) => (r.prince ? labelNow(s, r.prince) : !rails ? own.find((n) => !princes.includes(n)) ?? ''
    : passedIn(s, year).some((x) => x.name === nameKey(r.man!) && s.people[x.holder]) ? shortName(s.people[passedIn(s, year).find((x) => x.name === nameKey(r.man!))!.holder])
    : s.people[seats[i]] ? shortName(s.people[seats[i]]) : shortName({ ...r.man!, gender: 'm' } as unknown as Person))).filter(Boolean);
}

/** From 1 September 312 the late empire also counted its years in fifteen-year tax cycles, the indictions: 1 to 15, then again. 0 before. */
export function indiction(s: Pick<GameState, 'year' | 'month'>): number {
  if (s.year < 312 || (s.year === 312 && s.month < 8)) return 0;
  const cycles = s.year - 312 + (s.month >= 8 ? 1 : 0);
  return ((cycles - 1) % 15) + 1;
}

const SNAP = ['electionsWon', 'electionsLost', 'lawsPassed', 'battlesWon', 'trialsWon'] as const;

/** At the turn of the year, before the new consuls take office: a line in the annalist's voice for the year just ended. */
export function annalYearly(s: GameState): void {
  const st = s.stats; const pc = s.people[s.playerId];
  const had = s.flags.annSnap === 1;
  const d = (k: typeof SNAP[number]) => st[k] - (s.flags[`ann_${k}`] ?? st[k]);
  const dig = Math.round(pc.dignitas - (s.flags.annDig ?? pc.dignitas));
  const done: string[] = [];
  if (had) {
    const n = (x: number, one: string, many: string) => (x === 1 ? one : `${x} ${many}`);
    if (d('electionsWon')) done.push(`was elected ${n(d('electionsWon'), 'once', 'times')}`);
    if (d('electionsLost')) done.push(`lost ${n(d('electionsLost'), 'an election', 'elections')}`);
    if (d('lawsPassed')) done.push(`carried ${n(d('lawsPassed'), 'a law', 'laws')}`);
    if (d('battlesWon')) done.push(`won ${n(d('battlesWon'), 'a battle', 'battles')}`);
    if (d('trialsWon')) done.push(`won ${n(d('trialsWon'), 'a case', 'cases')} in the courts`);
    if (dig >= 25) done.push('rose in the city\'s esteem');
    else if (dig <= -25) done.push('fell in the city\'s esteem');
  }
  if (done.length && pc.alive) {
    const last = done.length > 1 ? `${done.slice(0, -1).join(', ')} and ${done[done.length - 1]}` : done[0];
    const yr = addYears(s.year, -1); // the turn of the year has come, but the consuls are still the closed year's
    const cos = consulship(s, true, yr);
    log(s, `The annals for ${yr < 0 ? -yr + ' BC' : 'AD ' + yr}: ${cos ? `in ${cos}, ` : ''}${shortName(pc)} ${last}.`, 'info');
  }
  s.flags.annSnap = 1; s.flags.annDig = Math.round(pc.dignitas);
  for (const k of SNAP) s.flags[`ann_${k}`] = st[k];
  // the men history will make consul at this summer's elections, met now so the polls can show them
  prepareFasti(s, addYears(s.year, 1));
}
