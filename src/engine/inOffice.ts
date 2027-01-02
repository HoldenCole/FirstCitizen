// A life that begins at about thirty, with the first offices behind him and one in his hands (R716). Which office, and at
// what age, follows the ladder of the year (data/offices.ts): tribune or aedile under the Republic, tribune or praetor under
// the first emperors, praetor in the late empire. A soldier begins as a centurion. A leaf: the page of a new life asks it too.
import type { Background, GameState, Person } from './types';
import { addYears, age, log, player, shortName, yearLabel } from './util';
import { chance, pick, randInt } from './rng';
import { recordDowry } from './dowryState';
import { femaleName, PRAENOMINA_M } from '../data/names';

/** What the page of a new life sends for this start; the true age is the table's. */
export const IN_OFFICE = 30;
/** ...and for the start with an army (R799, engine/inCastris.ts). */
export const IN_COMMAND = 40;
/** ...and for the start on another man's staff, with a column of his own in his war (R802, engine/columna.ts). */
export const IN_STAFF = 31;
/** The starts at which a war is burning in which a legate can serve: the years with Hannibal have staff days of their own, and in AD 19
 *  Tacfarinas has been burning farms in Africa for two years (Tacitus, Annals 2.52, 3.20-21); in 68 Vespasian is closing in on Jerusalem. */
export const STAFFS: Readonly<Record<number, string>> = { [-140]: 'hispania_citerior', 19: 'africa', 68: 'syria', 250: 'moesia' };
/** The starts at which a war is burning that he could have been sent to, and the province in which it is. */
export const ARMIES: Readonly<Record<number, string>> = { [-218]: 'italia', [-140]: 'hispania_citerior', 250: 'moesia' };
/** Who hands him the army: engine/inCastris.ts says it when it is loaded, since a new game may not ask for the war's own files. */
export const army: { take?: (s: GameState) => void; /** engine/columna.ts */ join?: (s: GameState) => void } = {};
export interface OfficeStart { age: number; /** 'army': he was praetor last year, and has no magistracy now */ office: 'tribune_plebs' | 'aedile' | 'praetor' | 'centurion' | 'army' | /** a legate, with no magistracy */ 'staff'; /** held before, with the age at which */ past: [string, number][] }

const SOLDIERS = new Set<Background>(['miles', 'socius', 'provincial']);
/** The start in office of a birth in a year, or undefined where no such man could hold one. */
export function officeStart(year: number, bg: Background): OfficeStart | undefined {
  if (SOLDIERS.has(bg)) return { age: 30, office: 'centurion', past: [] };
  if (bg === 'libertus') return undefined;
  const patrician = bg === 'patrician';
  if (year < -180) return patrician || bg === 'heir' ? { age: 30, office: 'aedile', past: [['military_tribune', 22], ['quaestor', 27]] } : { age: 30, office: 'tribune_plebs', past: bg === 'plebs' ? [] : [['military_tribune', 22], ['quaestor', 27]] };
  if (year < -27) {
    if (patrician) return { age: 34, office: 'aedile', past: [['military_tribune', 23], ['quaestor', 28]] };
    return { age: 32, office: 'tribune_plebs', past: bg === 'plebs' ? [] : [['military_tribune', 23], ['quaestor', 30]] };
  }
  if (bg === 'plebs') return undefined; // the million sesterces of a senator
  if (year < 240) return patrician ? { age: 30, office: 'praetor', past: [['military_tribune', 20], ['quaestor', 25]] } : { age: 29, office: 'tribune_plebs', past: [['military_tribune', 20], ['quaestor', 26]] };
  if (year < 284) return { age: 31, office: 'praetor', past: patrician ? [['quaestor', 25]] : [['quaestor', 25], ['tribune_plebs', 28]] };
  return { age: 30, office: 'praetor', past: [['quaestor', 22]] };
}

/** The start with an army, for the births from which a man came to one. */
export const commandStart = (year: number, bg: Background): OfficeStart | undefined => (ARMIES[year] && !SOLDIERS.has(bg) && bg !== 'libertus' && bg !== 'plebs'
  ? { age: IN_COMMAND, office: 'army', past: [['military_tribune', 22], ['quaestor', 29], ...(bg === 'patrician' ? [['aedile', 36] as [string, number]] : [['tribune_plebs', 33] as [string, number]]), ['praetor', 39]] } : undefined);

/** The start as a legate: the same births, ten years younger. */
export const legateStart = (year: number, bg: Background): OfficeStart | undefined => (STAFFS[year] && !SOLDIERS.has(bg) && bg !== 'libertus' && bg !== 'plebs'
  ? { age: IN_STAFF, office: 'staff', past: [['military_tribune', 21], ['quaestor', year < -27 ? 30 : 25]] } : undefined);

type Make = (s: GameState, p: Partial<Person> & { familyId: string; gender: 'm' | 'f'; birthYear: number; nomen: string }) => Person;

/** A centurion of about thirty: twelve years and more under the standards. */
export function makeCenturion(s: GameState): void {
  const sol = s.player.soldier!, pc = player(s);
  Object.assign(sol, { rank: 3, renown: 34, regard: 48, bond: 45, campaigns: 6, enlistedYear: addYears(s.year, -12) });
  for (const [k, v] of [['martial', 5], ['stewardship', 2], ['oratory', 2]] as const) pc.stats[k] = Math.min(16, pc.stats[k] + v);
  s.player.money += 300;
  log(s, `${pc.praenomen} ${pc.nomen} is thirty, and a centurion: eighty men, and twelve years of service behind him.`, 'event');
}

/** The past of a man who begins in office: his ladder, his house, his money, and those who owe or hate him. */
export function seatOfficer(s: GameState, st: OfficeStart, make: Make): void {
  const pc = player(s), p = s.player, bg = s.sflags.background, poor = bg === 'plebs';
  const at = (a: number): number => addYears(s.year, a - st.age);
  for (const [office, a] of st.past) pc.offices.push({ office, year: at(a) });
  // he takes the seat of a man the new game made, never of one whom history names
  const seat = st.office === 'army' || st.office === 'staff' ? undefined : st.office, led = st.office === 'army';
  if (seat) {
    const seats = s.magistrates[seat] ?? [];
    const out = seats.find((id) => !s.people[id]?.hist && s.sflags[`fastiMan_${id}`] === undefined && !s.families[s.people[id]?.familyId]?.isPlayer);
    if (out) { const x = s.people[out]; delete x.currentOffice; x.offices = x.offices.filter((o) => !(o.office === seat && o.year === s.year)); }
    s.magistrates[seat] = [pc.id, ...seats.filter((id) => id !== out)];
    pc.offices.push({ office: seat, year: s.year });
    pc.currentOffice = seat;
  }
  pc.senator = st.past.some(([o]) => o === 'quaestor') || st.office !== 'tribune_plebs';
  if (pc.senator) s.flags.senateEnrolled = 1;
  pc.dignitas = Math.max(pc.dignitas, 0) + (poor ? 35 : 60) + (seat === 'praetor' || led ? 45 : 0);
  // what the years have taught him
  const add: Record<string, number> = { oratory: 4, stewardship: 3, intrigue: 3, learning: 2, martial: seat ? 2 : 5 };
  for (const [k, v] of Object.entries(add)) pc.stats[k as 'oratory'] = Math.min(15, pc.stats[k as 'oratory'] + v);
  p.diplomas = [...new Set([...(p.diplomas ?? []), 'letters', ...(poor ? [] : ['grammar', 'rhetoric'])])];
  p.influence = poor ? 24 : 36;
  p.popularity = Math.max(p.popularity, poor ? 38 : 28);
  p.clients += poor ? 12 : 10;
  if (poor) p.money += 9_000;
  const line = (y: number, t: string) => p.houseHistory.push(`${yearLabel(y)}: ${shortName(pc)} ${t}.`);
  const q = st.past.find(([o]) => o === 'quaestor');
  if (q) line(at(q[1]), 'was quaestor, and took his seat in the Senate');

  // a wife who was eighteen or more on the day, and perhaps a small child
  const others = Object.values(s.families).filter((f) => !f.isPlayer && f.id !== s.sflags.inheritedFoe && f.relation > -20 && f.prestige <= (poor ? 25 : 90) && f.id !== s.people[s.princepsId ?? '']?.familyId);
  const kin = others.length ? pick(s, others) : undefined;
  if (kin && chance(s, 0.75)) {
    const years = !led ? randInt(s, 2, 4) : randInt(s, 7, 12), was = randInt(s, 18, 21);
    const wife = make(s, { familyId: pc.familyId, gender: 'f', birthYear: addYears(s.year, -(was + years)), birthMonth: 0, nomen: femaleName(kin.nomen), cognomen: undefined, opinion: 45 });
    wife.bornIn = kin.id;
    wife.spouseId = pc.id; pc.spouseId = wife.id;
    recordDowry(s, wife.id, poor ? 800 : Math.max(4_000, Math.round(kin.wealth * 0.02)));
    s.flags[`wed_${wife.id}`] = addYears(s.year, -years) * 12 + s.month;
    kin.relation = Math.max(kin.relation, 20);
    s.flags[`alliance_${kin.id}`] = 1;
    line(addYears(s.year, -years), `married ${shortName(wife)}`);
    if (chance(s, 0.6)) {
      const boy = chance(s, 0.5), born = addYears(s.year, -(years - 1));
      const child = make(s, { familyId: pc.familyId, gender: boy ? 'm' : 'f', birthYear: born, birthMonth: 5, nomen: boy ? pc.nomen : femaleName(pc.nomen), cognomen: boy ? pc.cognomen : undefined, praenomen: boy ? pick(s, PRAENOMINA_M.filter((n) => n !== pc.praenomen)) : undefined, fatherId: pc.id, motherId: wife.id, opinion: 70 });
      pc.childrenIds.push(child.id); wife.childrenIds.push(child.id);
    }
  }
  // men of his own age who have sat, drunk and stood with him
  const mates = Object.values(s.people).filter((x) => x.alive && x.gender === 'm' && !x.hist && x.id !== s.princepsId && x.familyId !== pc.familyId && x.familyId !== s.sflags.inheritedFoe && !x.exiled && Math.abs(age(s, x) - st.age) <= 9 && age(s, x) >= 22);
  for (let i = 0; i < 2 && mates.length; i++) {
    const m = mates.splice(randInt(s, 0, mates.length - 1), 1)[0];
    m.opinion = Math.max(m.opinion, 45);
    (p.bonds ??= []).push({ kind: 'amicitia', pid: m.id, since: 0, why: i ? 'the winter you shared a tent' : 'the canvass he walked with you' });
    s.flags.bondSeen_amicitia = 1;
  }
  // an office is not had for nothing
  const lender = mates.length ? pick(s, mates) : undefined;
  if (lender && !poor) {
    const amount = Math.round(p.money * 0.25 / 100) * 100;
    p.money += Math.round(amount / 2);
    (p.debts ??= []).push({ personId: lender.id, amount, due: s.year * 12 + s.month + 20, seat: 1 });
    log(s, `Your canvass was not paid for out of your own chest: you owe ${shortName(lender)} ${amount.toLocaleString('en-US')} denarii, and he will want it in twenty months.`, 'info');
  }
  log(s, `${pc.praenomen} ${pc.nomen} is ${led ? 'forty, was praetor last year, and has an army' : !seat ? `${st.age}, and has asked for a place on a general's staff` : `${st.age}, and ${{ tribune_plebs: 'tribune of the plebs', aedile: 'aedile', praetor: 'praetor', centurion: '' }[seat]} this year`}.`, 'event');
}
