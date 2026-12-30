// Religion state and pure helpers (no event imports, so military, elections and turn can use them).
import { pollYear } from './romanYear';
import { PATRONS, christianStatus, patron, patronBattle } from './faithState';
import type { GameState, Person, Religion, War } from './types';
import { absMonth } from './courts';
import { chance, pick } from './rng';
import { age, log } from './util';
import { PROVINCES } from '../data/world';

export const COLLEGES = {
  pontifex: { name: 'College of Pontiffs', member: 'Pontifex', power: 'Rule on sacred law: wills, adoptions, consecrations. Once a year, oblige a great house.' },
  augur: { name: 'College of Augurs', member: 'Augur', power: 'Watch the skies (obnuntiatio): declare unfavourable omens and stop an assembly from voting on a law.' },
  xvvir: { name: 'The Fifteen (Quindecimviri sacris faciundis)', member: 'Quindecimvir', power: 'Keep and read the Sibylline Books. After a prodigy, an oracle can swing a debate.' },
  epulo: { name: 'College of Epulones', member: 'Epulo', power: 'Lay the sacred feast of Jupiter at the games. The people remember who fed them.' },
} as const;
export type College = keyof typeof COLLEGES;
/** Sulla raised the keepers of the Sibylline Books from ten to fifteen (about 81 BC) */
export const sibylKeepers = (year: number): { few: string; member: string; college: string } =>
  year < -81 ? { few: 'the Ten', member: 'Decemvir', college: 'The Ten (Decemviri sacris faciundis)' } : { few: 'the Fifteen', member: 'Quindecimvir', college: 'The Fifteen (Quindecimviri sacris faciundis)' };
/** a college's name and member title as they were in this year */
export function collegeTitle(year: number, c: College): { name: string; member: string } {
  if (c !== 'xvvir') return COLLEGES[c];
  const k = sibylKeepers(year);
  return { name: k.college, member: k.member };
}

export interface CultDef { id: string; name: string; from: number; to?: number; desc: string; risk: string; soldier?: boolean; empire?: boolean }
export const CULTS: Record<string, CultDef> = {
  bacchus: { id: 'bacchus', name: 'The Bacchic mysteries', from: -190, to: -187 /* men are let in only shortly before 186 BC (Livy 39.13) */, desc: 'Night rites of wine and frenzy, open to men and women, slaves and free. Stress falls; the fellowship brings friends among the people.', risk: 'It is done at night, and outside the law, and the old senators have begun to ask who goes.' },
  isis: { id: 'isis', name: 'The mysteries of Isis', from: -100, desc: 'The Egyptian mother of sorrows, who promises a life beyond death. Calm, health and a devoted community.', risk: 'Her altars on the Capitol are torn down more than once; conservative senators sneer.' },
  magna_mater: { id: 'magna_mater', name: 'The Great Mother (Cybele)', from: -204, desc: 'The goddess the Sibylline Books brought from Phrygia to save Rome from Hannibal. Her rites are a state cult, her festival the Megalesia.', risk: 'Roman citizens may honour her, but not join her eunuch priests.' },
  mithras: { id: 'mithras', name: 'The mysteries of Mithras', from: 70, desc: 'A soldiers\' god of the bull-slaying, worshipped in underground caves. Seven grades of initiation, from Raven to Father: a brotherhood that follows the army.', risk: 'Men only. Officers and men in the same cave: discipline cuts both ways.', soldier: true, empire: true },
  christ: { id: 'christ', name: 'The Christians', from: 40, desc: 'Followers of a Jew crucified under Tiberius, who meet before dawn to sing to Christ as to a god. They care for their poor and their dead. They will not sacrifice to any other god, or to the emperor.', risk: 'An exclusive faith: you can no longer sacrifice, hold a priesthood or honour the emperor\'s genius. Anyone may denounce you, and those who will not recant are executed.', empire: true },
};

export const FESTIVALS: Record<number, string> = {
  0: 'Compitalia', 1: 'Lupercalia and Parentalia', 3: 'Megalesia (the Great Mother)', 4: 'Floralia', 8: 'Ludi Romani', 9: 'October Horse', 10: 'Ludi Plebeii', 11: 'Saturnalia',
};
/** What the year still had in it once the temples were shut: the Lupercalia ran until 494 (Gelasius, Against Andromachus), the games of
 *  September and November are in Polemius Silvius' calendar of 448, and the rest are the martyrs' (Depositio Martyrum) and Easter. */
const FEASTS_LATE: Record<number, string> = {
  0: 'The new consuls\' games', 1: 'Lupercalia', 3: 'Easter', 5: 'Peter and Paul', 7: 'Laurence', 8: 'Roman Games, without the gods', 10: 'The games of the candidates', 11: 'Christmas',
};
/** The first April of the Great Mother's games: her stone reached Rome in the course of 204 BC. */
export const MEGALESIA_FROM = -203;
/** The festival of a month in a given year: the Great Mother's from 203 BC, the Floralia were yearly from 173, the Plebeian Games from about 220. */
export function festivalOf(year: number, month: number): string | undefined {
  if (month === 3 && year < MEGALESIA_FROM) return undefined;
  if (month === 4 && year < -173) return undefined;
  if (year > 391 || (year === 391 && month >= 2)) return FEASTS_LATE[month]; // the temples are shut (engine/riteLaw.ts, R709)
  if (month === 9 && year >= 390) return undefined; // as in engine/festa.ts and engine/calendar.ts
  if (month === 10 && year < -220) return undefined;
  return FESTIVALS[month];
}

/** The old calendar's day in a month that has no games yet, so that the festival year has no holes (R852): the feasts in the
 *  large letters of the painted calendar of Antium and of Ovid's Fasti. */
const FASTI_DAYS: Record<number, string> = { 2: 'Quinquatrus (Minerva)', 3: 'Cerealia and Parilia', 4: 'Lemuria (the restless dead)', 5: 'Vestalia', 6: 'Neptunalia', 7: 'Volcanalia', 10: 'The Feast of Jupiter' };
export const feastOf = (year: number, month: number): string | undefined => festivalOf(year, month) ?? (year < 390 ? FASTI_DAYS[month] : undefined);

// ——— The yearly rites ———
// The festivals come round every year, and a scene that comes every year reads the same every year. After a man has
// seen a rite once as a scene, it comes back as one only every few years, or sooner when something is at stake for him
// (an office that runs it, a death before the days of the dead, a new emperor's first vows); the other years it is one
// line in the month's log. Each scene opens one of several ways that turn on the age, his station, his household and
// the year's news. The way is chosen when the scene is queued (text never rolls dice), and never the way it opened
// the last time.

type Ctx = Record<string, string | number>;
/** One way a rite's scene can open. `ok`: when it fits (absent: always); `stake`: it tells why the scene came, and is
 *  chosen first when it fits; `ctx`: what it names (a person, a place), kept when the scene is queued so the text
 *  reads the same however long the scene waits. */
export interface Opening { ok?: (s: GameState) => boolean; stake?: boolean; ctx?: (s: GameState) => Ctx; text: (s: GameState, c: Ctx) => string }

/** the year as a running count: 1 BC is followed by AD 1, with no year 0 between */
const runYear = (y: number) => (y < 0 ? y + 1 : y);
/** Once the gap has passed, the odds that the rite is a scene again that year; RITE_SURE years later it is certain. */
export const RITE_LATE = 0.5;
export const RITE_SURE = 1;
/** Years since this man last saw the rite as a scene: Infinity if he never has (a new head of the house never has). */
export function riteYears(s: GameState, key: string): number {
  if (s.sflags[`riteWho_${key}`] !== s.playerId) return Infinity;
  return runYear(s.year) - (s.flags[`rite_${key}`] ?? -1e6);
}
/** Is this year's rite a scene? The first a man sees, or something at stake for him, or `gap` years since the last
 *  (even odds that year, certain the next). Otherwise it is a line in the log. Rolls dice: call it from a hook. */
export function riteDue(s: GameState, key: string, gap: number, stake = false): boolean {
  const y = riteYears(s, key);
  return y === Infinity || stake || y >= gap + RITE_SURE || (y >= gap && chance(s, RITE_LATE));
}
/** Queue a rite's scene, opening one of the ways that fit now: never the way it opened the last time, and not the
 *  time before either while another way fits (a way that tells what is at stake goes first). Returns the opening's
 *  index, which the scene keeps in its ctx as `v`. */
export function queueRite(s: GameState, key: string, eventId: string, openings: readonly Opening[], ctx: Ctx = {}): number {
  const last = s.flags[`riteV_${key}`], before = s.flags[`riteW_${key}`];
  const fits = openings.map((o, i) => ({ o, i })).filter(({ o, i }) => i !== last && (!o.ok || o.ok(s)));
  const fresh = fits.filter((f) => f.i !== before);
  const ways = fresh.length ? fresh : fits;
  const pool = ways.some((f) => f.o.stake) ? ways.filter((f) => f.o.stake) : fits.some((f) => f.o.stake) ? fits.filter((f) => f.o.stake) : ways;
  const v = pool.length ? pick(s, pool).i : Math.max(0, openings.findIndex((o, i) => i !== last && !o.ok));
  if (last !== undefined) s.flags[`riteW_${key}`] = last;
  s.flags[`riteV_${key}`] = v;
  s.flags[`rite_${key}`] = runYear(s.year);
  s.sflags[`riteWho_${key}`] = s.playerId;
  s.pending.push({ eventId, ctx: { ...ctx, ...(openings[v]?.ctx?.(s) ?? {}), v, away: s.player.inRome ? 0 : 1 } });
  return v;
}
/** One of a rite's log lines, not the one used the last time (null: a line that does not fit this year). */
export function riteLine(s: GameState, key: string, lines: readonly (string | null)[]): string {
  const last = s.flags[`riteL_${key}`];
  const open = lines.flatMap((t, i) => (t === null ? [] : [i]));
  const pool = open.length > 1 ? open.filter((i) => i !== last) : open;
  const i = pool.length ? pick(s, pool) : 0;
  s.flags[`riteL_${key}`] = i;
  return lines[i] ?? '';
}
/** The opening chosen when the scene was queued (the first, for a scene queued without one). */
export const riteOpening = (s: GameState, openings: readonly Opening[], c: Ctx): string => {
  const chosen = openings[Number(c.v)] ?? openings[0];
  // he came home, or went away, in the month between: an opening that no longer fits gives way to the first that does
  const moved = c.away !== undefined && Number(c.away) !== (s.player.inRome ? 0 : 1);
  const o = moved && chosen.ok && !chosen.ok(s) ? openings.find((x) => !x.stake && (!x.ok || x.ok(s))) ?? chosen : chosen;
  return o.text(s, c);
};
/** A rite told in one line of the log, dated to the month it falls in. The festivals in religion.ts are decided as the
 *  month before them closes (`ahead` 1): their line waits for its own month, so the log stays in order, and
 *  flushRites writes it then. */
export function riteLog(s: GameState, key: string, text: string, ahead = 0): void {
  if (ahead > 0) {
    s.sflags[`riteLater_${key}`] = text;
    s.flags[`riteLaterAt_${key}`] = absMonth(s) + ahead;
    if (s.player.inRome) s.flags[`riteHome_${key}`] = 1; else delete s.flags[`riteHome_${key}`];
    return;
  }
  said(s, key, text);
}
/** The feast goes by every year; the day-book says so once in three (R545e), or it stands beside a death in the house with
 *  the same weight. */
export const RITE_EVERY = 36;
function said(s: GameState, key: string, text: string): void {
  const k = `riteL_at_${key}`;
  if (s.flags[k] !== undefined && absMonth(s) - s.flags[k] < RITE_EVERY) return; // months before Christ are negative: no stand-in for "never"
  s.flags[k] = absMonth(s);
  log(s, text, 'info');
}
/** Write the rite lines whose month has come (each month, from religionMonthly). */
export function flushRites(s: GameState): void {
  for (const k of Object.keys(s.sflags)) {
    if (!k.startsWith('riteLater_')) continue;
    const key = k.slice('riteLater_'.length);
    if ((s.flags[`riteLaterAt_${key}`] ?? 0) > absMonth(s)) continue;
    const text = s.sflags[k];
    delete s.sflags[k];
    delete s.flags[`riteLaterAt_${key}`];
    // the line was written for a man at Rome: he has left since, and kept no feast on the Sacred Way
    const home = !!s.flags[`riteHome_${key}`];
    delete s.flags[`riteHome_${key}`];
    if (home && !s.player.inRome) continue;
    said(s, key, text);
  }
}

/** The Church favoured or established (the edict of Milan on): bishops preach against the old feasts. Not before
 *  AD 100 even in a history where an early ruler favours the Christians: there are too few of them to have bishops. */
export const churchAge = (s: GameState): boolean => s.year >= 100 && christianStatus(s) >= 3;
/** The player is standing for office this year. */
export const standing = (s: GameState): boolean => s.player.candidacy?.year === pollYear(s);
/** The gravest war Rome is fighting (severity 2 or more), and where. */
export function gravestWar(s: GameState): { war: War; where: string } | undefined {
  const w = s.world.wars.filter((x) => x.severity >= 2).sort((a, b) => b.severity - a.severity)[0];
  return w ? { war: w, where: PROVINCES[w.province]?.name ?? 'the provinces' } : undefined;
}
/** The player's youngest living child aged lo to hi. */
export function childAged(s: GameState, lo: number, hi: number): Person | undefined {
  const pc = s.people[s.playerId];
  return pc.childrenIds.map((id) => s.people[id]).filter((c): c is Person => !!c?.alive && age(s, c) >= lo && age(s, c) <= hi)
    .sort((a, b) => age(s, a) - age(s, b))[0];
}
/** How a child is called at home: a son by his first name, a daughter by her family's. */
export const homeName = (p: Person): string => (p.gender === 'f' ? p.nomen : p.praenomen);
/** How the dead (or living) stood to the player: "your father", "your wife"... */
export function kinWord(s: GameState, p: Person): string {
  const pc = s.people[s.playerId];
  const f = p.gender === 'f';
  if (p.spouseId === pc.id || pc.spouseId === p.id) return f ? 'your wife' : 'your husband';
  if (pc.childrenIds.includes(p.id)) return f ? 'your daughter' : 'your son';
  if (p.id === pc.fatherId || p.id === pc.adoptedBy) return 'your father';
  if (p.id === pc.motherId) return 'your mother';
  if ((pc.adoptedBy && (p.fatherId === pc.adoptedBy || p.adoptedBy === pc.adoptedBy)) || (p.fatherId && p.fatherId === pc.fatherId) || (p.motherId && p.motherId === pc.motherId)) return f ? 'your sister' : 'your brother';
  if ([pc.fatherId, pc.motherId].some((id) => id && (s.people[id]?.fatherId === p.id || s.people[id]?.motherId === p.id))) return f ? 'your grandmother' : 'your grandfather';
  if (pc.childrenIds.some((id) => s.people[id]?.childrenIds.includes(p.id))) return f ? 'your granddaughter' : 'your grandson';
  return f ? 'a kinswoman of your house' : 'a kinsman of your house';
}
const nearness = (w: string) => (/wife|husband|son|daughter|father|mother/.test(w) && !/grand/.test(w) ? 0 : /brother|sister|grand/.test(w) ? 1 : 2);
/** Someone of the house (or your wife) who died this year or last, the nearest kin first. An infant under a year is not
 *  mourned, as Romans did not mourn one. `except`: a death already mourned at a Parentalia. */
export function newlyDead(s: GameState, except?: string): Person | undefined {
  const pc = s.people[s.playerId];
  const kin = (p: Person) => p.familyId === s.playerFamilyId || p.spouseId === pc.id || p.id === pc.fatherId || p.id === pc.motherId || pc.childrenIds.includes(p.id);
  return Object.values(s.people)
    .filter((p) => !p.alive && p.id !== pc.id && p.id !== except && p.deathYear !== undefined && p.deathYear >= s.year - 1 && p.deathYear - p.birthYear >= 1 && kin(p))
    .sort((a, b) => nearness(kinWord(s, a)) - nearness(kinWord(s, b)) || (b.deathYear ?? 0) - (a.deathYear ?? 0))[0];
}

/** share of the Empire that is Christian (%) for a given year */
export function christianShare(year: number): number {
  if (year < 33) return 0;
  // about 40% growth a decade: some 7,500 believers in AD 100, a tenth of the Empire by 300
  return Math.min(60, 0.0126 * Math.pow(1.034, year - 100));
}

export function initReligion(s: GameState): Religion {
  const pc = s.people[s.playerId];
  const pious = pc?.traits.includes('pious') ? 15 : pc?.traits.includes('cynical') ? -10 : 0;
  return { pax: 62, pietas: 35 + pious, cults: [], christians: christianShare(s.year), prodigyAt: -1e6 };
}

export function rel(s: GameState): Religion {
  if (!s.religion) s.religion = initReligion(s);
  return s.religion;
}

export const isChristian = (s: GameState) => rel(s).cults.includes('christ');
export const collegeOf = (s: GameState): College | undefined => (['pontifex', 'augur', 'xvvir', 'epulo'] as College[]).find((c) => s.people[s.playerId]?.traits.includes(c));

/** +/− to a commander's battle odds from auspices and vows */
export function battleReligion(s: GameState): { total: number; parts: [string, number][] } {
  const r = rel(s);
  const parts: [string, number][] = [];
  const now = absMonth(s);
  if (r.auspices && now - r.auspices.at <= 2) {
    // a Christian general has the sign of Christ painted on the shields instead of asking the old gods
    const label = isChristian(s) ? (r.auspices.good ? 'The sign of Christ on the shields' : 'The sign forced on unwilling men') : r.auspices.good ? 'Favourable auspices' : 'You fought against the auspices';
    parts.push([label, r.auspices.good ? 0.06 : -0.05]);
  }
  if (r.vow && !r.vow.won && (!r.vow.war || r.vow.war === s.player.command?.war)) parts.push([`Your vow of a temple to ${r.vow.god}`, 0.04]);
  const pb = patronBattle(s);
  if (pb && r.patron) parts.push([`Your patron, ${PATRONS[r.patron].name}`, pb]);
  return { total: parts.reduce((a, p) => a + p[1], 0), parts };
}

/** election modifiers from piety and the haruspices */
export function electionReligion(s: GameState): [string, number][] {
  const r = rel(s);
  const out: [string, number][] = [];
  const pv = r.pietas < 20 ? (isChristian(s) ? 0 : -2) : r.pietas >= 50 ? Math.min(4, 1 + Math.floor((r.pietas - 50) / 15)) : 0;
  if (pv) out.push([pv > 0 ? 'Your reputation for piety' : 'Whispers that you neglect the gods', pv]);
  if (r.omen && r.omen.year === s.year && !r.omen.averted) out.push([r.omen.good ? 'The haruspices read favourable omens' : 'The haruspices found the omens dark', r.omen.good ? 3 : -3]);
  if (patron(s) === 'jupiter') out.push(['Jupiter, your patron', 2]);
  // when the Christians are many and the law lets them be seen, they vote for their friends
  const st = christianStatus(s), fav = r.favour ?? 0;
  if (r.christians >= 5 && st >= 2) {
    const w = Math.min(5, Math.round((r.christians / 10) * (isChristian(s) ? 1 : fav / 50) * (st >= 3 ? 1.5 : 1)));
    if (w) out.push([w > 0 ? 'The Christians are for you' : 'The Christians remember what you did', w]);
  }
  if (st >= 3 && isChristian(s) && r.christians < 30) out.push(['The old families distrust a Christian', -2]);
  return out;
}

export function paxLabel(p: number): string {
  return p >= 75 ? 'The gods are content' : p >= 55 ? 'At peace with the gods' : p >= 35 ? 'The gods are restless' : p >= 20 ? 'The gods are angry' : 'The gods have turned their faces from Rome';
}

/** Called when a war ends: a vow falls due on victory, lapses on defeat; drowned chickens are remembered. */
export function religionWarEnded(s: GameState, won: boolean): string {
  const r = rel(s);
  const parts: string[] = [];
  if (r.vow && !r.vow.won) {
    if (won && (!r.vow.war || !s.player.command?.war || r.vow.war === s.player.command.war)) { r.vow.won = true; r.vow.dueBy = absMonth(s) + 36; parts.push(`Your vow to ${r.vow.god} falls due, and you have three years to build the temple`); s.pending.push({ eventId: 'vow_due', ctx: {} }); }
    else { r.vow = undefined; parts.push('Your vow lapses with the war'); }
  }
  return parts.join('. ');
}

/** Called after a lost battle. */
export function religionBattleLost(s: GameState): string {
  if (s.flags.drownedChickens !== undefined && absMonth(s) - s.flags.drownedChickens <= 6) {
    const liver = !!s.flags.drownedLiver;
    delete s.flags.drownedChickens;
    delete s.flags.drownedLiver;
    s.people[s.playerId].dignitas -= 25;
    return liver ? 'The haruspex talks, and all Rome says it: he lied to the army about the liver. Dignitas −25' : 'All Rome says it: he drowned the sacred chickens. Dignitas −25';
  }
  return '';
}

