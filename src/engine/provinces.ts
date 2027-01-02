// The provinces: a second career beside the Forum. Serve on a governor's staff, keep a governor's
// accounts, govern a province yourself (edict, assizes, tax-farmers, works, security), campaign with
// named legions, win an extraordinary command — and come home a patron, or an accused man.
import { termEnd } from './romanYear';
import { imperialNames, taxFarmers } from './factionNames';
import { fieldBar, staffBar } from './oldAgeState';
import type { Command, GameState, Person, War } from './types';
import { enemyHere } from './soldierState';
import { EVENTS, type EventDef, type EventOption } from './events';
import { ACTIONS, notInRome } from './actions';
import { chance, clamp, gauss, pick, rand, randInt, weightedPick } from './rng';
import { edge, noteFight } from './manus'; // what fighting has taught him (R885)
import { addOpinion, addYears, age, deathTold, designateBar, hasHeld, log, newId, player, rankOf, sgn, shortName, stat, noteServed, namesApart, onTheMarch } from './util';
import { staffWord } from './station';
import { PROVINCES, isRomanIn, joinedToItaly } from '../data/world';
import { warFace } from '../data/warfare';
import { giveCommand, legionWord, legionsFor, recordOf, underEmperors, unarmed } from './military';
import { hisToGive, lateWest, senatorsShut } from './galliae';
import { capitalIn } from '../data/mapRegions';
import { civilTitle } from '../data/imperium';
import { SAT } from '../data/gubernator';
import { ARELATE_FROM, townOpen } from '../data/occidens';
import { absMonth, underCharge } from './courts';
import { sullaOutlawed } from './sullaAway';
import { isPrinceps, reigningPrinceps } from './court';
import { isWard } from './childState';
import { isCaptive } from './captiveState';
import { governorOf, heldByRising, inTheField, npcGovernors, provState, prosperityWord } from './provstate';
import { ensureRoster, inWinterQuarters, isWinter, raiseRoster, syncLegions, campaignMonthly, winterSeason } from './campaign';
import { POWER_DEFS, bordersIn, footingIn, rulerIn } from '../data/powers';
import { atWarWithRome, foreignOf, powersNow, rulerNow } from './foreignState';
import { hostNames } from './hospites';
import { rulerMid } from './abroad';
import { noteJourney } from './iterVitae';
import { crossingHint } from './praedones';
const upper = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
import { tellIndex, told, untold } from './told';
import { STAFF_CRISIS, STAFF_FIELD, STAFF_SIEGE } from '../data/toldTexts';
import { LATE_CASES } from '../data/casesLate';
import { chiefOf, staffDay } from './staffDay';
import { NOT_FOUGHT } from './lived';
import { HIST_BY_ID } from '../data/histwars';
import * as fx from './effects';
import { fastiOnRails } from './fasti';

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const cmdOf = (s: GameState) => s.player.command;
const provName = (id: string) => PROVINCES[id]?.name ?? id; // the page turns it to the name of its year (data/datedThings.ts)
/** The variant a scene was given when it was queued (ctx), read back without dice. */
const at = <T,>(xs: readonly T[], i: unknown): T => xs[Math.abs(Math.trunc(Number(i) || 0)) % xs.length];

/** A variant for a scene being queued, never one of the last `keep` it was given (they are kept in s.flags as
 *  `${key}_1`, `${key}_2`...): the same text does not come round twice running. `ok` leaves out variants that do not fit. */
export function freshVariant(s: GameState, key: string, n: number, keep = 2, ok: (i: number) => boolean = () => true): number {
  const recent: number[] = [];
  for (let k = 1; k <= keep; k++) { const v = s.flags[`${key}_${k}`]; if (v !== undefined) recent.push(v); }
  const all = Array.from({ length: n }, (_, i) => i).filter(ok);
  let pool = all.filter((i) => !recent.includes(i));
  // all told lately: the one told longest ago is the first to come round again
  for (let n = recent.length - 1; !pool.length && n > 0; n--) pool = all.filter((i) => !recent.slice(0, n).includes(i));
  if (!pool.length) pool = all.length ? all : [0];
  const v = pool[Math.floor(rand(s) * pool.length)];
  for (let k = keep; k > 1; k--) { const prev = s.flags[`${key}_${k - 1}`]; if (prev !== undefined) s.flags[`${key}_${k}`] = prev; }
  s.flags[`${key}_1`] = v;
  return v;
}

/** A man who would strip a province: greedy or deceitful (data/traits.ts), and not honest. */
export const corrupt = (p: Person): boolean => !p.traits.includes('honest') && (p.traits.includes('greedy') || p.traits.includes('deceitful'));

export const CITIES: Record<string, string[]> = {
  sicilia: ['Syracuse', 'Lilybaeum', 'Agrigentum', 'Panormus', 'Messana'],
  sardinia: ['Caralis', 'Nora', 'Olbia'],
  hispania_citerior: ['Carthago Nova', 'Tarraco', 'Saguntum'],
  hispania_ulterior: ['Corduba', 'Gades', 'Italica', 'Hispalis'],
  gallia_cisalpina: ['Mediolanum', 'Placentia', 'Cremona', 'Bononia'],
  macedonia: ['Thessalonica', 'Pella', 'Dyrrachium', 'Amphipolis'],
  africa: ['Utica', 'Hadrumetum', 'Thapsus'],
  asia: ['Pergamum', 'Ephesus', 'Smyrna', 'Miletus'],
  gallia_transalpina: ['Narbo', 'Massilia', 'Nemausus', 'Tolosa', 'Arelate'],
  cilicia: ['Tarsus', 'Soli', 'Mopsuestia'],
};
/** Cities a scene may name in the province this year (R485): Syracuse kept its own kings and its own treaty until
 *  Marcellus took it in 211 BC (Livy 25.31), Massilia was a free ally outside the governor's writ until Caesar took it in
 *  49 BC (Caesar, Civil War 2.22), and Narbo was founded in 118 BC (Velleius 1.15.5). */
const CITY_FROM: Record<string, number> = { Syracuse: -211, Massilia: -49, Narbo: -118, Arelate: ARELATE_FROM };
export const citiesIn = (prov: string, year: number): string[] | undefined => {
  const l = CITIES[prov]?.filter((c) => year >= (CITY_FROM[c] ?? -Infinity) && townOpen(c, year));
  return l && l.length ? l : undefined;
};
/** Cities of the later provinces, for this module's scenes only (conventus.ts and provinciaVerdict.ts keep their own). */
const MORE_CITIES: Record<string, string[]> = {
  syria: ['Antioch', 'Apamea', 'Laodicea', 'Damascus'],
  aegyptus: ['Alexandria', 'Memphis', 'Pelusium'],
  pannonia: ['Carnuntum', 'Siscia', 'Savaria', 'Poetovio'],
  britannia: ['Camulodunum', 'Londinium', 'Verulamium'],
  dacia: ['Sarmizegetusa', 'Apulum', 'Napoca'],
  moesia: ['Tomi', 'Odessus', 'Naissus', 'Ratiaria'],
};
const city = (s: GameState, prov: string) => pick(s, citiesIn(prov, s.year) ?? MORE_CITIES[prov] ?? ['the chief city']);

// ————————————————— Monthly and yearly —————————————————
/** The army is before a walled city: the war's next chapter (or the one of this year) is fought at a wall (data/histwars.ts). */
export function atWalls(s: GameState, war: War): boolean {
  const day = war.hist ? HIST_BY_ID[war.hist]?.chapters[war.chapter ?? 0] : undefined;
  return !!day?.wall && (day.year === undefined || day.year === s.year);
}

/** The day of data/staffDays.ts that this battle is: not where this game's day went against history's (the Metaurus lost). */
export const dayFor = (s: GameState, c: Record<string, string | number> = {}) => (c.fought && Number(c.good) === 0 ? undefined : staffDay(s));
const dayLine = (s: GameState, k: 'turned' | 'thrown' | 'held' | 'long', c: Record<string, string | number>): string | undefined => dayFor(s, c)?.[k].replace(/\bHE\b/g, (_m, at: number, all: string) => { const g = chiefOf(s, staffDay(s)!); return g ? shortName(g) : at === 0 || all[at - 2] === '.' ? 'The general' : 'the general'; });

/** The great war's own battle of this year has still to be fought: the officer's battle is that one (engine/histwars.ts fight, R610). */
function dayToCome(s: GameState, war: War): boolean {
  const ch = war.hist && s.player.command?.war !== war.id ? HIST_BY_ID[war.hist]?.chapters[war.chapter ?? 0] : undefined;
  return !!ch && ch.year === s.year && !NOT_FOUGHT.has(`${war.hist}.${ch.id}`);
}
/** An officer's battle that was played on the field (engine/pugna.ts): the same rewards that the scene's answers give. */
export function staffPlayed(s: GameState, how: 'turned' | 'held' | 'long' | 'thrown', hurt: number): string {
  const sp = s.player.staffPost!, g = s.people[sp.governorId], war = s.world.wars.find((w) => w.province === sp.province);
  const wound = fx.join(hurt > 0 ? fx.health(s, -hurt) : '', noteFight(s, how === 'turned' || how === 'held'));
  if (how === 'turned') { if (g) addOpinion(g, 10, 'You turned the battle for him'); if (war) war.progress += 6; return fx.join('Your counter-attack catches them in the flank, and the line goes forward.', fx.dignitas(s, 15), fx.improve(s, 'martial'), fx.addTrait(s, 'veteran'), '(the war +6)', wound); }
  if (how === 'held') { if (g) addOpinion(g, 4, 'Your line held'); return fx.join('Your cohorts hold where others give way. The general marks it.', fx.dignitas(s, 6), wound); }
  return how === 'long' ? fx.join('A long, bloody day of holding.', fx.dignitas(s, 2), fx.stress(s, 4), wound) : fx.join('Your part of the line is thrown back.', fx.dignitas(s, 1), fx.stress(s, 6), wound);
}
/** An officer's battle, put before him: his piece of the line, or of the works. */
export function staffBattle(s: GameState, war: War, ctx: Record<string, string | number>, at?: [number, number]): void {
  const walls = !!ctx.walls;
  s.pending.push({ eventId: 'staff_battle', ...(at ? { at } : {}), ctx: { ...ctx, war: war.id, say: tellIndex(s, walls ? 'staffSiege' : 'staffField', (walls ? STAFF_SIEGE : STAFF_FIELD).map((_l, i) => i)) } });
}

/** The rich man of the city, his silver, and his lawsuit: each telling once in a life. */
const NOTABLES = [
  'The richest man of CITY invites you to dinner, and afterwards his steward brings in a silver service "as a token of friendship". He has a lawsuit pending before you.',
  'A widow from CITY has been left forty ships, and a nephew who wants them. You are to judge between them in four days. Tonight a chest comes from her to your door, full of silver plate, and a dinner with it, still hot.',
  'Two brothers in CITY are at law over their father\'s olive presses. The elder asks you to dine with him. There is a place laid for you, and on it, where the bread should be, a silver dish with nine others under it.',
  'The man who farms the baths at CITY is accused of watering the oil. He gives a dinner for you, and talks of everything else. When you call for your litter there is a case of silver in it, and the bearers are looking at the sky.',
  'In CITY a mill has burned down, and the owner says that his neighbour did it. It is the neighbour who has you to dinner. He says nothing about mills. He only wonders, over the fruit, if a man who is so far from home has any plate of his own.',
  'The chief priest of the temple at CITY has a boundary in dispute, and a good cook. After the meal he shows you the treasury, and takes down from the shelf a silver service that the god, he says, has never once used.',
];
export function provincesMonthly(s: GameState): void {
  for (const def of Object.values(PROVINCES)) {
    if (!isRomanIn(def, s.year) || def.theatre) continue;
    const ps = provState(s, def.id);
    const war = s.world.wars.some((w) => w.province === def.id);
    const calming = ps.works.filter((w) => w.type === 'walls' || w.type === 'aqueduct').length * 3;
    const tP = 30 + def.wealth / 500 + ps.works.length * 5 - (war ? 12 : 0) - ps.unrest / 6;
    const tU = 18 + ps.publicani / 4 + (war ? 15 : 0) - calming;
    ps.prosperity = clamp(ps.prosperity + (tP - ps.prosperity) * 0.04, 0, 100);
    ps.unrest = clamp(ps.unrest + (tU - ps.unrest) * 0.04 + gauss(s) * 0.6, 0, 100);
    ps.publicani = clamp(ps.publicani + (45 - ps.publicani) * 0.01, 0, 100);
    if (!ps.patron) ps.rep *= 0.995;
    // (while history runs on its rails a province rises by itself only against you, its governor)
    if (ps.unrest > 80 && !war && s.world.wars.length < 5 && (s.player.command?.province === def.id || !fastiOnRails(s)) && chance(s, 0.04)) {
      s.world.wars.push({ id: newId(s, 'w'), name: `Rebels of ${def.name}`, province: def.id, enemyStrength: 40 + randInt(s, 0, 15), startedYear: s.year, progress: 0, severity: chance(s, 0.3) ? 2 : 1 });
      ps.unrest -= 20;
      log(s, `REVOLT: ${def.name} rises against Roman rule!`, 'war');
      // a governor without soldiers fights no war: the Republic lets him raise a legion for it, the emperors send a man of their own
      if (s.player.command?.province === def.id && !s.player.command.legions && !underEmperors(s)) { s.player.command.roster = raiseRoster(s, 1); syncLegions(s.player.command); }
      if (s.player.command?.province === def.id && s.player.command.legions) s.player.command.war = s.world.wars[s.world.wars.length - 1].id;
    }
  }
  const cmd = cmdOf(s);
  if (cmd) governingMonthly(s, cmd);
  handOverStaff(s);
  const sp = s.player.staffPost;
  if (sp && !s.pending.some((e) => e.eventId.startsWith('staff_')) && !heldByRising(s)) {
    const war = s.world.wars.find((w) => w.province === sp.province);
    // in the campaigning season a staff officer sees battle: a fair chance a month, and at least once a summer
    const season = s.month >= 3 && s.month <= 8;
    const own = war && staffDay(s)?.month; // a battle with a date is fought on it, or not at all
    const roll = season && s.flags.staffBattleYear !== s.year && (chance(s, 0.2) || s.month === 8);
    const due = own === undefined ? roll : s.flags.staffBattleYear !== s.year && s.month === own;
    if (war && !s.vita && sp.role !== 'quaestor' && due && enemyHere(s, war) && !warRests(s, sp.province) && !dayToCome(s, war)) { s.flags.staffBattleYear = s.year; staffBattle(s, war, { walls: atWalls(s, war) ? 1 : 0 }, own === undefined ? undefined : [s.year, s.month]); }
    else if (!s.flags.staffExtortionAsked && s.year - (s.flags.staffExtortionYear ?? -9999) >= EXTORTION_GAP && chance(s, 0.08)) {
      s.flags.staffExtortionAsked = 1;
      // only a man of that character strips a province: the governor if he is one, else a colleague who is, else no one
      const p = extortioner(s, s.people[sp.governorId]);
      if (p) {
        // the schemes come round in turn from a first one drawn by lot, so no two postings tell the same one running
        const v = s.flags.staffScheme === undefined ? randInt(s, 0, SCHEMES.length - 1) : (s.flags.staffScheme + 1) % SCHEMES.length;
        s.flags.staffScheme = v; s.flags.staffExtortionYear = s.year;
        s.pending.push({ eventId: 'staff_extortion', ctx: { pid: p.id, v } });
      }
    }
  }
  careerOffers(s);
}

/** The war in Judaea stood still from the news of Nero's death, in the summer of 68, until Titus led the army against
 *  Jerusalem in the spring of 70 (Josephus, Jewish War 4.497-502, 5.39-41; Tacitus, Histories 5.10). */
const warRests = (s: GameState, province: string): boolean => s.world.wars.some((w) => w.province === province && w.hist === 'jewish') && ((s.year === 68 && s.month >= 6) || s.year === 69 || (s.year === 70 && s.month < 3));
/** The governor you serve becomes emperor: he commands no province now, and another man takes it over with his staff.
 *  Vespasian left the war in Judaea to his son Titus (Tacitus, Histories 4.51; Josephus, Jewish War 4.658); any other
 *  hands it to this year's governor of the province, or to the senior former consul or praetor who is free. So it goes
 *  too when he dies in his province or is driven into exile. */
function handOverStaff(s: GameState): void {
  const sp = s.player.staffPost;
  if (!sp) return;
  const old = s.people[sp.governorId];
  const rose = !!s.princepsId && sp.governorId === s.princepsId && s.princepsId !== s.playerId;
  const lost = !!old && old.id !== s.playerId && (!old.alive || !!old.exiled);
  if (!rose && !lost) return;
  // after Carrhae his quaestor Cassius held Syria for two years, and Rome sent nobody (Dio 40.28-29); the dead man's staff goes home
  if (lost && sp.province === 'syria' && old.nomen === 'Licinius' && s.year >= -53 && s.year <= -51) {
    if (s.pending.length || isCaptive(s)) return;
    log(s, `${shortName(old)} is dead, and his quaestor Gaius Cassius holds Syria with what is left of the army. A dead man's staff has nobody to serve.`, 'politics');
    endStaffPost(s);
    return;
  }
  const could = (p: Person | undefined): boolean => !!p?.alive && !p.exiled && p.id !== old?.id && p.id !== s.playerId && p.gender === 'm';
  const free = (p: Person | undefined): p is Person => could(p) && !p!.currentOffice;
  // the consul of the year has the war for his province (M. Perperna took Asia over from the dead Crassus, 130 BC: Strabo 14.1.38)
  const here = governorOf(s, sp.province), sent = could(here) ? here : undefined;
  const next = [Object.values(s.people).find((p) => rose && old?.hist === 'vespasian' && p.hist === 'titus')].find(free) ?? sent ?? [
    ...Object.values(s.people).filter((p) => p.senator && p.familyId !== s.playerFamilyId && age(s, p) >= 32 && age(s, p) <= 65 && (hasHeld(p, 'consul') || hasHeld(p, 'praetor'))).sort((a, b) => Number(!!a.hist) - Number(!!b.hist) || b.dignitas - a.dignitas)].find(free);
  if (!next) return;
  sp.governorId = next.id;
  const what = next.hist === 'titus' && sp.province === 'syria' ? 'the war in Judaea' : provName(sp.province);
  log(s, deathTold(s, old) ? `${shortName(next)} takes over ${what} in the place of ${shortName(old!)}. You serve on his staff.` : `${old ? shortName(old) : 'Your governor'} is ${rose && !lost ? 'emperor now' : old?.alive ? 'condemned to exile' : 'dead'}, and ${shortName(next)} takes over ${what}. You serve on his staff.`, 'politics');
}

/** Years between two such offers in a house's story. */
export const EXTORTION_GAP = 5;
/** Who on a governor's staff offers you a share of the plunder: the governor himself if he is corrupt; otherwise a
 *  corrupt man of the right age to be one of his legates or tribunes; otherwise nobody, and the year passes clean. */
export function extortioner(s: GameState, gov: Person | undefined): Person | undefined {
  if (gov?.alive && corrupt(gov)) return gov;
  const pool = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && !p.hist && p.id !== s.playerId && p.id !== gov?.id && !s.magistrates.consul?.includes(p.id) && !inTheField(s, p.id)
    && p.familyId !== s.playerFamilyId && !p.currentOffice && age(s, p) >= 24 && age(s, p) <= 45 && corrupt(p));
  return pool.length ? pick(s, pool) : undefined;
}

function governingMonthly(s: GameState, cmd: Command): void {
  const ps = provState(s, cmd.province);
  const def = PROVINCES[cmd.province];
  cmd.months = (cmd.months ?? 0) + 1;
  if (onTheMarch(s) && !s.sflags.purple) return; // he governs nothing on the road to Rome, and its war is engine/era.ts
  cmd.docket = (cmd.docket ?? 0) + (chance(s, 0.7) ? 1 : 0) + (chance(s, 0.3) ? 1 : 0);
  if (cmd.docket > 6) { ps.unrest = clamp(ps.unrest + 1, 0, 100); ps.rep = clamp(ps.rep - 1, -100, 100); }
  if (cmd.edict === 'publicani') {
    s.player.money += Math.round(def.wealth * 0.12);
    ps.publicani = clamp(ps.publicani + 0.6, 0, 100);
    ps.rep = clamp(ps.rep - 0.4, -100, 100);
    s.player.standing.moderates = clamp(s.player.standing.moderates + 0.15, -100, 100);
  } else if (cmd.edict === 'provincials') {
    ps.publicani = clamp(ps.publicani - 0.6, 0, 100);
    ps.rep = clamp(ps.rep + 0.5, -100, 100);
    s.player.standing.moderates = clamp(s.player.standing.moderates - 0.15, -100, 100);
  }
  campaignMonthly(s, cmd);
  // in the West after 407 the dinners with silver and the good harvests are over: engine/gubernator.ts tells what there is (R709)
  if (!lateWest(s, cmd.province) && s.era !== 'civil_war' && !s.pending.some((e) => e.eventId.startsWith('prov_')) && chance(s, 0.07)) {
    // under the emperors the brigands on the roads are engine/tumultus.ts's local incident (R500), not told twice here
    // the rich man with a lawsuit comes as often as there is a new way to tell it, and not again in this life (R895)
    const rich = NOTABLES.map((_t, i) => i), opts = [...(untold(s, 'provNotable', rich).length ? ['prov_notable'] : []), ...(underEmperors(s) ? [] : ['prov_bandits'])];
    if (ps.prosperity < 40) opts.push('prov_famine');
    if (opts.length) {
      const eventId = pick(s, opts);
      s.pending.push({ eventId, ctx: { province: cmd.province, city: city(s, cmd.province), ...(eventId === 'prov_notable' ? { v: tellIndex(s, 'provNotable', rich) } : {}) } });
    }
  }
}

/** Offers that come to a man of standing: extraordinary commands, imperial legateships, acclamations. */
function careerOffers(s: GameState): void {
  const pc = player(s);
  const cmd = cmdOf(s);
  if (pc.exiled || s.pending.length > 2) return;
  // a man at his studies abroad is offered no command until the course is done (engine/education.ts, R483)
  const busy = !!cmd || !!s.player.staffPost || !!pc.currentOffice || !!s.player.candidacy || !!s.sflags.studyAt;
  // A tribune's bill: the people give a great command to a great man
  if (!busy && !fieldBar(s) && (s.era === 'republic' || s.era === 'crisis') && rankOf(s, pc) >= 4 && (s.flags.extraOfferYear ?? -999) < s.year - 5) {
    const war = s.world.wars.find((w) => w.severity >= 2 && (w.progress < -20 || s.year - w.startedYear >= 2));
    if (war && (s.player.popularity >= 40 || s.player.standing.populares >= 30) && chance(s, 0.04)) {
      s.flags.extraOfferYear = s.year;
      s.pending.push({ eventId: 'extraordinary_offer', ctx: { war: war.id } });
    }
  }
  // Under the Principate: the Princeps names his legates. A serious war of the record (engine/military.ts: under the
  // emperors the wars on the map are only those history records, so they are few) needs a general: while one burns he
  // looks sooner and oftener, and sends his man to it (R513, on R500's hook)
  if (!busy && !fieldBar(s) && s.era === 'principate' && s.princepsId && s.princepsId !== s.playerId) {
    const pr = s.people[s.princepsId];
    const gives = (id: string) => hisToGive(s, id) && !senatorsShut(s, id); // the war in Egypt is its prefect's
    const urgent = unarmed(s) ? undefined : urgentWar(s, gives);
    if (pr?.alive && pr.opinion > 25 && pc.senator && rankOf(s, pc) >= 3 && (s.flags.legateOfferYear ?? -999) < s.year - (urgent ? LEGATE_URGENT.gap : 3) && chance(s, urgent ? LEGATE_URGENT.chance : 0.03)) {
      s.flags.legateOfferYear = s.year;
      const war = unarmed(s) ? undefined : urgent ?? s.world.wars.find((w) => gives(w.province));
      const free = Object.values(PROVINCES).filter((p) => p.consular && isRomanIn(p, s.year) && gives(p.id) && !p.theatre && !joinedToItaly(p.id, s.year));
      const prov = war && gives(war.province) ? war.province : free.length ? pick(s, free).id : undefined;
      if (prov) s.pending.push({ eventId: 'imperial_legate_offer', ctx: { province: prov } });
    }
  }
  // Victorious legions may make their general emperor
  if (cmd?.legions && s.era === 'principate' && s.princepsId && s.princepsId !== s.playerId && cmd.loyalty >= 80 && cmd.imperatorSalute && s.sflags.acclaimYear !== String(s.year) && chance(s, 0.03)) {
    s.sflags.acclaimYear = String(s.year);
    s.pending.push({ eventId: 'troops_acclaim', ctx: {} });
  }
}

/** While a serious war of the record burns, the Princeps' search for a legate: years since his last offer, and the
 *  monthly chance (else 3 years and 3%). */
export const LEGATE_URGENT = { gap: 1, chance: 0.08 } as const;
/** The war the Princeps most needs a general for: one of the record (engine/military.ts recordOf), of severity 2 or
 *  more, in a province a legate can govern, the gravest first. */
export function urgentWar(s: GameState, gives: (prov: string) => boolean = () => true): War | undefined {
  return s.world.wars.filter((w) => gives(w.province) && w.severity >= 2 && !!recordOf(s, w) && !!PROVINCES[w.province] && !PROVINCES[w.province].theatre)
    .sort((a, b) => b.severity - a.severity)[0];
}

/** Months between embassies from any of your client provinces, months before the same province sends another, and
 *  the chance each January that one comes once both have passed. */
export const EMBASSY_GAP = 36;
export const PROVINCE_EMBASSY_GAP = 60;
export const EMBASSY_CHANCE = 0.4;

/** January: staff posts end, patron provinces send their embassies. */
export function provincesYearly(s: GameState): void {
  const sp = s.player.staffPost;
  if (sp && s.year > sp.untilYear) endStaffPost(s);
  // the master of the world is no province's patron (their petitions reach Caesar by other roads: imperator.ts);
  // nor is a boy, or a man in exile; and envoys wait in a patron's atrium in Rome, not on a man who is abroad
  if (isPrinceps(s) || isWard(s) || player(s).exiled || !s.player.inRome) return;
  const now = absMonth(s);
  if (now - (s.flags.embassyAt ?? -1e9) < EMBASSY_GAP) return;
  const due = patronProvinces(s).filter((id) => !yoursToRule(s, id) && !s.pending.some((e) => e.eventId === 'province_patron' && e.ctx.province === id) && now - (s.flags[`embassyAt_${id}`] ?? -1e9) >= PROVINCE_EMBASSY_GAP);
  if (!due.length || !chance(s, EMBASSY_CHANCE)) return;
  const province = pick(s, due);
  s.flags.embassyAt = now;
  s.flags[`embassyAt_${province}`] = now;
  const ask = EMBASSY_ASKS[freshVariant(s, 'embassyAsk', EMBASSY_ASKS.length, 2, (i) => EMBASSY_ASKS[i].can?.(s, province) ?? true)];
  s.pending.push({ eventId: 'provincial_embassy', ctx: { province, ask: ask.id, o: freshVariant(s, 'embassyOpen', EMBASSY_OPENINGS.length, 1), city: city(s, province), gid: governorOf(s, province)?.id ?? '' } });
}
/** A province you govern, make war in, or serve in: its people bring their troubles to you there, not to your door in Rome. */
export const yoursToRule = (s: GameState, prov: string): boolean => s.player.command?.province === prov || s.player.staffPost?.province === prov || s.player.post?.province === prov;

export function patronProvinces(s: GameState): string[] {
  return Object.entries(s.provinces ?? {}).filter(([, p]) => p.patron).map(([id]) => id);
}

function endStaffPost(s: GameState): void {
  const sp = s.player.staffPost!;
  const gov = s.people[sp.governorId];
  delete s.player.staffPost;
  delete s.flags.staffExtortionAsked;
  s.player.inRome = true;
  player(s).dignitas += 8;
  s.player.clients += 5;
  log(s, `You return to Rome from ${provName(sp.province)}${gov ? `, where you served ${shortName(gov)} as ${staffWord(s, sp.role)}` : ''}. (+8 Dignitas, +5 clients)`, 'info');
  // a province that has come to love you asks your house to be its patron
  const ps = provState(s, sp.province);
  if (ps.rep >= 45 && !ps.patron) { ps.patron = true; s.pending.push({ eventId: 'province_patron', ctx: { province: sp.province } }); }
  s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(player(s))} returned from service as ${staffWord(s, sp.role)} in ${provName(sp.province)}.`);
}

// ————————————————— Staff posts —————————————————
export function staffChance(s: GameState, gov: Person): number {
  const kin = gov.familyId === s.playerFamilyId || (s.families[gov.familyId]?.relation ?? 0) >= 40;
  return clamp(0.25 + gov.opinion / 150 + (kin ? 0.3 : 0) + player(s).dignitas / 2000 + stat(player(s), 'martial') * 0.02, 0.05, 0.95);
}

/** Start a staff post (used by the quaestor's lot as well). */

export function joinStaff(s: GameState, gov: Person, province: string, role: 'legate' | 'quaestor' | 'tribune'): string {
  s.player.staffPost = { governorId: gov.id, province, role, untilYear: s.month >= 8 ? addYears(s.year, 1) : s.year };
  noteJourney(s, province, 'staff', `${staffWord(s, role)} to ${shortName(gov)}`); // the map of a life (engine/iterVitae.ts, R463)
  s.player.inRome = false;
  addOpinion(gov, 5);
  noteServed(s, gov.id);
  // the annals of the year remember where he went, not only the cases he won before he sailed (engine/annals.ts)
  log(s, `You join the staff of ${shortName(gov)} in ${provName(province)}.`, 'war');
  return `${province === 'italia' ? 'You set out down the Appian Way for' : 'You sail for'} ${province === 'italia' ? 'your post in Italy' : provName(province)} as ${staffWord(s, role)} ${role === 'tribune' ? 'under' : 'to'} ${shortName(gov)}, until ${termEnd(s.player.staffPost.untilYear)}.`;
}

// ————————————————— Works —————————————————
export const WORKS: Record<string, { name: (nomen: string) => string; label: string; cost: number; desc: string; apply: (s: GameState, prov: string) => string }> = {
  road: { label: 'Build a road', name: (n) => `Via ${n.replace(/ius$/, 'ia')}`, cost: 120_000, desc: 'Prosperity +8; your name on the milestones.',
    apply: (s, p) => { provState(s, p).prosperity += 8; return fx.dignitas(s, 10); } },
  aqueduct: { label: 'Build an aqueduct', name: (n) => `Aqua ${n.replace(/ius$/, 'ia')}`, cost: 160_000, desc: 'Prosperity +6, unrest −6, for good.',
    apply: (s, p) => { const ps = provState(s, p); ps.prosperity += 6; ps.unrest -= 6; ps.rep += 6; return fx.dignitas(s, 12); } },
  harbour: { label: 'Improve a harbour', name: (n) => `Portus ${n}`, cost: 140_000, desc: 'Prosperity +10; the grain ships call more often.',
    apply: (s, p) => { provState(s, p).prosperity += 10; s.world.grain = clamp(s.world.grain + 3, 0, 100); return fx.join(fx.dignitas(s, 8), '(Grain +3)'); } },
  walls: { label: 'Fortify the frontier', name: (n) => `the forts of ${n}`, cost: 100_000, desc: 'Unrest −4; future wars here start weaker.',
    apply: (s, p) => { provState(s, p).unrest -= 4; const w = s.world.wars.find((x) => x.province === p); if (w) w.enemyStrength = Math.max(10, w.enemyStrength - 8); return fx.dignitas(s, 6); } },
};

const ORDINALS = ['second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
/** A work's name: your nomen's (Via Caecilia), unless a work of that name already stands in some province, when it is the
 *  second (third…) of the name, so no two works ever share one. Read-only. */
export function workName(s: GameState, id: string, nomen: string): string {
  const base = WORKS[id].name(nomen);
  const taken = new Set(Object.values(s.provinces ?? {}).flatMap((p) => (p.works ?? []).map((w) => w.name)));
  if (!taken.has(base)) return base;
  for (const o of ORDINALS) {
    const n = base.startsWith('the ') ? `the ${o} line of ${base.slice(4)}` : `the ${o} ${base}`;
    if (!taken.has(n)) return n;
  }
  return `the last ${base}`;
}

// ————————————————— Assize cases —————————————————
/** One telling of an assize case: its title and facts, the answers as this case puts them (`labels`, in the order of
 *  the case's answers), and how each lands (`lines`, in the order each case lists below). */
interface CaseVariant { /** the years it can be heard in (default: always) */ from?: number; to?: number; title: string; text: (city: string, s: GameState, c: Ctx) => string; labels: string[]; lines: string[]; gifts?: number }
interface CaseAnswer { hint: (s: GameState, v: CaseVariant, c: Ctx) => string; effect: (s: GameState, v: CaseVariant, c: Ctx) => string }
/** What the emperor hears of a judgement, from the men who write to him (the late cases, R613). */
const courtHears = (s: GameState, d: number): string => { const p = reigningPrinceps(s); if (!p) return ''; addOpinion(p, d, 'What he heard of your judgements'); return `the emperor's opinion of you ${sgn(d)}`; };
const inTime = (v: CaseVariant, year: number): boolean => year >= (v.from ?? -1e9) && year <= (v.to ?? 1e9);
interface Case { id: string; weight: (s: GameState) => number; variants: CaseVariant[]; answers: CaseAnswer[] }
/** Months before the same kind of matter comes before you again (and how many of its tellings are kept from coming back). */
export const CASE_COOLDOWN = 24;
const repOf = (s: GameState, d: number) => { const c = cmdOf(s); if (!c) return ''; const ps = provState(s, c.province); ps.rep = clamp(ps.rep + d, -100, 100); return `province's regard ${sgn(d)}`; };
const unrestOf = (s: GameState, d: number) => { const c = cmdOf(s); if (!c) return ''; const ps = provState(s, c.province); ps.unrest = clamp(ps.unrest + d, 0, 100); return `unrest ${sgn(d)}`; };
const gripName = (s: GameState): string => `${taxFarmers(s)}' grip`;
const publOf = (s: GameState, d: number) => { const c = cmdOf(s); if (!c) return ''; const ps = provState(s, c.province); ps.publicani = clamp(ps.publicani + d, 0, 100); return `${gripName(s)} ${sgn(d)}`; };
const paren = (...xs: string[]) => `(${xs.filter(Boolean).join(', ')})`;
/** under the emperors a client king's quarrel goes to Caesar, not to the Fathers */
const toCaesar = (s: GameState, x: string) => (imperialNames(s) ? x.replace('the Senate', 'Caesar').replace('the Fathers', 'Caesar') : x);

// —— the king next door, by name ——
/** What the 'king' case does to the real neighbour's court, when there is one (ctx.kp): the rightful claimant upheld,
 *  the payer recognised, the matter sent to Rome. */
export const KING_COURT = { rightYou: 5, rightAtt: 5, payYou: -5, payAtt: -5, referYou: -3 } as const;
/** The client or allied kingdom beside the province whose quarrel the 'king' case is, chosen when it is queued: a kingdom
 *  (or empire) at peace with Rome with a king this year (a queen's court is left to the old telling), and two men of its
 *  court for the rival claimants (never the king: engine/hospites.ts). Empty when the province has no such neighbour. */
export function kingNeighbour(s: GameState, prov: string): Ctx {
  const ids = powersNow(s).filter((d) => {
    const king = rulerNow(s, d.id), r = rulerIn(d, s.year, s.month);
    return (d.kind === 'kingdom' || d.kind === 'empire') && bordersIn(d, s.year).includes(prov) && ['client', 'ally'].includes(footingIn(d, s.year)) && !atWarWithRome(s, d.id) && !!king && !(r?.queen && r.name === king);
  }).map((d) => d.id);
  if (!ids.length) return {};
  const kp = pick(s, ids);
  const names = hostNames(s, kp);
  if (!names.length) return {};
  const k1 = pick(s, names);
  const rest = names.filter((n) => n !== k1);
  return rest.length ? { kp, k1, k2: pick(s, rest) } : { kp, k1 };
}
/** The neighbour's court is still there to hear the answer: standing, and at peace with Rome. */
const kingCourtLive = (s: GameState, c: Ctx): boolean => !!c.kp && !!POWER_DEFS[String(c.kp)] && powersNow(s).some((d) => d.id === String(c.kp)) && !atWarWithRome(s, String(c.kp));
/** The three tellings of the 'king' case with the real neighbour (in the order of the case's variants). */
function kingTelling(s: GameState, c: Ctx, i: number, cityName: string): string {
  const k = rulerMid(s, String(c.kp));
  const a = String(c.k1);
  const b = c.k2 ? String(c.k2) : '';
  if (i === 1) return `A letter comes from the court of ${k}: half the king's council write that he has lost his wits and must be set aside for his cousin ${a}, who would govern in his name. ${a}'s escort waits in your courtyard with chests of silver, to carry your answer home${b ? `; the king's chamberlain, ${b}, begs you to keep to the treaty` : ''}.`;
  if (i === 2) return `${a}, a chief who holds his lands under ${k}, has driven out his brother${b ? ` ${b}` : ''} and asks to be enrolled as a friend and ally of the Roman people. ${b || 'The brother'} has fled to ${cityName}, and begs you to put him back, with a great deal of gold.`;
  return `Envoys come from the court of ${k}. The succession is already in dispute: two princes of the royal house, ${a} and ${b || 'his younger brother'}, each ask Rome to recognise him as the heir. ${b ? `${b}, the younger,` : 'The younger'} has brought a great deal of gold.`;
}
const kingHint = (c: Ctx, you: number, att = 0): string => (c?.kp ? fx.join(`their regard for you ${sgn(you)}`, att ? `their attitude to Rome ${sgn(att)}` : '') : '');
/** Move the neighbour's regard for you and attitude to Rome (the change that really happened); '' without one. */
function kingCourt(s: GameState, c: Ctx, you: number, att = 0): string {
  if (!kingCourtLive(s, c)) return '';
  const f = foreignOf(s, String(c.kp));
  const y0 = f.you ?? 0, a0 = f.attitude;
  f.you = clamp(y0 + you, -100, 100);
  if (att) f.attitude = clamp(a0 + att, -100, 100);
  return fx.join(`their regard for you ${sgn(f.you - y0)}`, att ? `their attitude to Rome ${sgn(f.attitude - a0)}` : '');
}

export const CASES: Case[] = [
  {
    // lines: the cavalry, the cap, a fair jury, a bought jury
    // a scene of Cicero's day, and of the hundred years after him (R613)
    id: 'banker', weight: (s) => (s.year <= 211 ? 3 : 0),
    variants: [
      { title: 'The Banker’s Loan', text: (c) => `A Roman knight's agent presents a bond: the council of ${c} borrowed from his master at 48% a year and has stopped paying. He asks for a troop of cavalry to shut the councillors in their chamber until they pay.`,
        labels: ['Lend him the cavalry. A debt is a debt.', 'Cap the interest at 12%, as your edict says.', 'Send it to a jury of local Romans.'],
        lines: ['The cavalry ride, and the councillors pay: those who do not starve first.', 'The agent tears up his master\'s bond and writes a new one at twelve per cent, swearing.', 'A fair verdict that both sides can live with.', 'The jury is bought by the banker. Nobody thanks you.'] },
      { title: 'The Tribute Loan', text: (c) => `A company of Roman bankers lent ${c} the money for last year's tribute at four per cent a month, and the interest is now three times the loan. Their agent wants the city's common lands sold at auction to pay it, with soldiers to keep order at the sale.`,
        labels: ['Send the soldiers. A debt is a debt.', 'Cap the interest at 12% a year, as your edict says.', 'Send it to a jury of local Romans.'],
        lines: ['The common lands are sold under guard, mostly to the bankers\' own agents.', 'The bankers reckon again at twelve per cent, and discover they have been paid already.', 'A fair verdict that both sides can live with.', 'The jury is bought by the bankers. Nobody thanks you.'] },
      { title: 'The Seized Harvest', text: (c) => `A Roman moneylender has seized the harvest of half the farms around ${c} for debts their fathers signed, and the farmers have come to your tribunal with their wives and children. His freedman says the bonds are sealed and witnessed, and asks for soldiers to guard the granaries.`,
        labels: ['Give him his soldiers. A bond is a bond.', 'Cap the interest at 12%, as your edict says.', 'Send it to a jury of local Romans.'],
        lines: ['Soldiers guard the granaries while the farmers watch their harvest go.', 'The interest is cut to twelve per cent, and most of the harvest goes home.', 'A fair verdict that both sides can live with.', 'The jury is bought by the moneylender. Nobody thanks you.'] },
    ],
    answers: [
      { hint: () => 'Knights (Silent Benches) +4; +15,000 denarii; the province hates it (regard −12, unrest +4)', effect: (s, v) => fx.join(v.lines[0], fx.standing(s, 'moderates', 4), fx.money(s, 15_000), paren(repOf(s, -12), unrestOf(s, 4))) },
      { hint: () => 'The province is grateful (regard +8); the knights are not (Silent Benches −4); dignitas +3', effect: (s, v) => fx.join(v.lines[1], fx.standing(s, 'moderates', -4), fx.dignitas(s, 3), paren(repOf(s, 8))) },
      { hint: (s) => `Stewardship check ${pct(fx.checkChance(s, 'stewardship', 7))}: a fair verdict (Silent Benches +1, province's regard +4); otherwise the lender buys the jury and nothing changes`, effect: (s, v) => (fx.roll(s, fx.checkChance(s, 'stewardship', 7)) ? fx.join(v.lines[2], fx.standing(s, 'moderates', 1), paren(repOf(s, 4))) : v.lines[3]) },
    ],
  },
  {
    // lines: for the richer side, a true judgement, a muddled one, the difference split
    id: 'boundary', weight: () => 3,
    variants: [
      { title: 'A Quarrel Over Boundaries', gifts: 15_000, text: (c) => `${upper(c)} and its neighbour both claim a valley and the temple in it. Their embassies have been shouting in your antechamber for a week, and both have brought gifts.`,
        labels: ['Find for the richer city.', 'Study the ancient treaties and judge truly.', 'Divide the valley between them.'],
        lines: ['The richer city goes home with the valley, and leaves its gifts behind.', 'Your judgement is carved on a stone in the temple.', 'Your reading of the treaties satisfies no one.', 'Both cities grumble, which suggests it was fair.'] },
      { to: 283, title: 'The Wandering Boundary Stone', gifts: 12_000, text: (c) => `Between the estate of a Roman knight and the common land of ${c}, a boundary stone has walked forty paces in a night and taken an olive grove with it. The knight's steward swears it has always stood there; the town's oldest men swear it has not. The knight has sent a gift.`,
        labels: ['Find for the knight.', 'Send a surveyor with the old land maps, and judge by them.', 'Set the stone back halfway.'],
        lines: ['The stone stays where it walked to, and the knight is grateful.', 'The surveyor finds the old line on the bronze map in the town\'s record office, and the stone goes back with your decree cut into its side.', 'The maps disagree with one another, and so does everyone about your verdict.', 'The stone moves twenty paces back. Both sides call it robbery, which suggests it was fair.'] },
      { title: 'The River Moves', gifts: 8_000, text: (c) => `The spring floods moved the river below ${c} into a new bed: forty acres that lay on one man's bank now lie on his neighbour's side, and the neighbour has already ploughed them. The first says land does not change hands with the weather; the second says the river is the boundary, wherever it runs. Both have brought gifts.`,
        labels: ['Find for the man with the larger gifts.', 'Hear the jurists on land and running water, and judge by the law.', 'Let them share the forty acres.'],
        lines: ['The forty acres go to the more generous man.', 'The jurists are clear: a river that changes its bed does not carry the fields with it. You rule so, and the town has the ruling cut in stone.', 'The jurists contradict one another, and so, in the end, do you.', 'Twenty acres each. Both men say the river was fairer.'] },
      { title: 'The Drove Road', gifts: 10_000, text: (c) => `A rich landowner near ${c} has walled off the old drove road across his land, and the villagers' flocks can no longer reach the summer pastures in the hills. The village says the road is older than his family; he says no one ever granted it, and his gifts are larger than theirs.`,
        labels: ['Find for the landowner.', 'Search the town\'s records for the old right of way, and judge by them.', 'Order a gate in the wall, open in the droving months.'],
        lines: ['The wall stays. The village sells its sheep.', 'The right of way is in the records, granted by a magistrate two hundred years dead. The wall comes down, and the villagers set up a stone to you beside the road.', 'The records are lost, and the verdict you give without them pleases no one.', 'A gate in the wall, open in spring and autumn. Everyone complains about the gate.'] },
      { title: 'The Aqueduct and the Vineyard', gifts: 12_000, text: (c) => `${upper(c)} is building an aqueduct, and the channel must cross the estate of its richest citizen. He wants it carried round his vineyards at the town's cost, or paid for by the foot; the council says the water is for everyone. He has sent you a gift.`,
        labels: ['Find for the landowner.', 'Rule on the right of water by the old law.', 'Have the town pay him a fair price for the strip.'],
        lines: ['The channel goes the long way round his vines, and the town pays for every foot of it.', 'The law lets a town take its water across private land at a price fixed by assessors. You appoint them, and the council carves your ruling on the fountain-house.', 'The assessors you appoint cannot agree, and the work stops for a year.', 'The town pays and grumbles; he takes the money and grumbles.'] },
      { title: 'The Leaning Wall', gifts: 6_000, text: (c) => `In ${c} a rich man's house wall leans over his neighbour's courtyard, a little further every winter. The neighbour wants a bond against the day it falls on his children; the owner says it has leaned for fifty years and stood, and has brought a gift to say so.`,
        labels: ['Find for the rich man.', 'Send masons to measure it, and judge by what they find.', 'Make them share the cost of a buttress.'],
        lines: ['The wall leans on, and so does the neighbour, on everyone he meets.', 'The masons drop a plumb-line and find the wall a foot out of true. The owner gives his bond, as the praetor\'s edict requires, and the neighbour sleeps again.', 'The masons argue about the plumb-line, and both men say you took the other\'s side.', 'A buttress goes up, paid for by both. They will never speak to each other again.'] },
      { title: 'The Oak on the Line', gifts: 4_000, text: (c) => `Two farmers near ${c} have quarrelled for twenty years over an old oak on the line between their fields. Its branches shade one man's vines, its acorns fall on his land, and its owner climbs the wall to gather them. Now there has been a fight with pruning hooks, and the richer of the two has brought a gift.`,
        labels: ['Find for the richer farmer.', 'Judge by the Twelve Tables.', 'Order the branches cut back and the acorns shared.'],
        lines: ['The richer farmer keeps his oak, his shade and his acorns.', 'The Twelve Tables settled it centuries ago: branches over the line are cut back to fifteen feet, and a man may gather his own acorns from his neighbour\'s ground. You read the law aloud, and both men go home quoting it.', 'You misremember the Table, and the farmers\' advocates do not.', 'The branches come down and the acorns are shared. Only the oak seems satisfied.'] },
    ],
    answers: [
      { hint: (_s, v) => `+${(v.gifts ?? 15_000).toLocaleString()} denarii in gifts; province's regard −4`, effect: (s, v) => fx.join(v.lines[0], fx.money(s, v.gifts ?? 15_000), paren(repOf(s, -4))) },
      { hint: (s) => `Learning check ${pct(fx.checkChance(s, 'learning', 7))}: your ruling stands and is remembered (dignitas +4, province's regard +7); otherwise it satisfies no one (province's regard −2)`,
        effect: (s, v) => (fx.roll(s, fx.checkChance(s, 'learning', 7)) ? fx.join(v.lines[1], fx.dignitas(s, 4), paren(repOf(s, 7))) : fx.join(v.lines[2], paren(repOf(s, -2)))) },
      { hint: () => 'Province\'s regard +2', effect: (s, v) => fx.join(v.lines[3], paren(repOf(s, 2))) },
    ],
  },
  {
    // lines: an example made, the killers found, the trail cold, the fine
    // until everyone is a citizen (AD 212)
    id: 'citizen_killed', weight: (s) => (s.year <= 211 ? 2 : 0),
    variants: [
      { title: 'A Roman Citizen Killed', text: (c) => `A Roman trader has been beaten to death in a riot in the market of ${c}. The Roman community demands vengeance; the locals say he cheated half the town.`,
        labels: ['Make an example of the town.', 'Find the real killers.', 'Fine the town and close the matter.'],
        lines: ['The ringleaders are scourged in the market where he died.', 'The guilty men are found and punished; the town is spared.', 'The trail goes cold, and both sides feel cheated.', 'The town pays, and the matter is closed, at least on paper.'] },
      { title: 'A Tax-Gatherer in a Well', text: (c, s) => `${s.year < -47 ? 'A Roman tax-farmer\'s agent' : 'A collector of the tribute'} has been found at the bottom of a well outside ${c}, with his ledgers burned beside it. The Romans of the province want the village razed; the villagers say he took their seed-corn as well as their ${s.year < -47 ? 'tithe' : 'tribute'}.`,
        labels: ['Burn the village. Rome\'s agents must be safe.', 'Find out who killed him.', 'Fine the village and close the matter.'],
        lines: ['The village burns. The men who gather the taxes send their thanks, and the hill country its hatred.', 'The killers are found and hanged; the rest of the village is spared.', 'Nobody saw anything. The village keeps its secret, and the Romans their grudge.', 'The village pays its fine in coin it does not have, and the matter is closed.'] },
      { title: 'Murder on the Road', text: (c) => `A Roman knight on his way to ${c} was dragged from his litter and killed on the road, and his slaves say the killers spoke the local tongue. The Roman merchants have shut their shops in protest; the city council swears its people had nothing to do with it.`,
        labels: ['Make an example of the city.', 'Hunt down the real killers.', 'Fine the city for the roads it does not police.'],
        lines: ['Hostages are taken from the best families of the city, and two councillors are flogged.', 'The killers turn out to be brigands from the hills, and are crucified where the knight fell.', 'The trail goes cold in the hills, and both sides feel cheated.', 'The city pays for the roads it does not police, and the merchants open their shops.'] },
    ],
    answers: [
      { hint: (s) => `Romans cheer (${imperialNames(s) ? 'Traditionalists' : 'Optimates'} +3, dignitas +3); the province seethes (regard −8, unrest +6)`, effect: (s, v) => fx.join(v.lines[0], fx.standing(s, 'optimates', 3), fx.dignitas(s, 3), paren(repOf(s, -8), unrestOf(s, 6))) },
      { hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', 7))}: the guilty are punished and the rest spared (province's regard +6, unrest −3); otherwise the trail goes cold (unrest +3)`,
        effect: (s, v) => (fx.roll(s, fx.checkChance(s, 'intrigue', 7)) ? fx.join(v.lines[1], paren(repOf(s, 6), unrestOf(s, -3))) : fx.join(v.lines[2], paren(unrestOf(s, 3)))) },
      { hint: () => '+10,000 denarii; province\'s regard −3', effect: (s, v) => fx.join(v.lines[3], fx.money(s, 10_000), paren(repOf(s, -3))) },
    ],
  },
  {
    // lines: the company backed, the wronged party upheld
    // under Diocletian the town councils answer for the tax, and the companies are gone (the case 'curiales' takes its place)
    id: 'publicani', weight: (s) => (s.year > 283 ? 0 : provState(s, cmdOf(s)!.province).publicani > 45 ? 4 : 1),
    variants: [
      { title: 'The Tax-Farmers and the Temple', text: (c) => `The company of publicani that farms the province's taxes has seized the sacred lands of a temple near ${c}, claiming they were never exempt. The priests have come to you in mourning.`,
        labels: ['Back the publicani.', 'Restore the temple’s lands.'],
        lines: ['The company keeps the temple lands, and its directors in Rome remember who let them.', 'The lands go back to the god, and the priests sacrifice for your health.'] },
      { title: 'The Tax-Farmers and the Fishermen', text: (c) => `The tax-farmers' company has begun to take a tenth of every catch from the fishermen of ${c}, which the city's old treaty with Rome forbids, and has seized their boats when they would not pay. The fishermen have brought you the treaty, cut in bronze.`,
        labels: ['Back the publicani.', 'Uphold the treaty, and give back the boats.'],
        lines: ['The boats are sold at auction. The company\'s directors in Rome remember who let them.', 'The boats go back to the harbour, and the bronze treaty back to its temple wall.'] },
      { title: 'The Tax-Farmers and the Free City', text: (c) => `The tax-farmers have begun to collect customs at the gates of ${c}, which the Senate declared a free city long ago, and their men have beaten the city's own officers for objecting. The council has brought you its charter.`,
        labels: ['Back the publicani.', 'Uphold the city\'s charter.'],
        lines: ['The company\'s men stay at the gates. Its directors in Rome remember who let them.', 'The company\'s men are sent away from the gates, and the council writes your name into its prayers.'] },
    ],
    answers: [
      { hint: (s) => `${taxFarmers(s) === 'tax-collectors' ? 'The treasury\'s men' : 'The equestrian companies'} remember their friends: Silent Benches +3, +10,000 denarii; province's regard −8, ${gripName(s)} +8`, effect: (s, v) => fx.join(v.lines[0], fx.standing(s, 'moderates', 3), fx.money(s, 10_000), paren(repOf(s, -8), publOf(s, 8))) },
      { hint: (s) => `The province blesses you (regard +10, dignitas +4); the ${taxFarmers(s) === 'tax-collectors' ? 'treasury\'s men' : 'companies'} do not (Silent Benches −3); ${gripName(s)} −8`, effect: (s, v) => fx.join(v.lines[1], fx.standing(s, 'moderates', -3), fx.dignitas(s, 4), paren(repOf(s, 10), publOf(s, -8))) },
    ],
  },
  {
    // lines: recommended, refused
    id: 'citizenship', weight: (s) => (s.year <= 211 ? 2 : 0), // Caracalla made every free man a citizen in 212
    variants: [
      { title: 'A Petition for Citizenship', text: (c) => `The leading man of ${c}, who found the province its bread in a bad winter, asks you to recommend him for Roman citizenship.`,
        labels: ['Recommend him.', 'Refuse: citizenship is not a reward for grain.'],
        lines: ['When the grant comes he will take your family name, as new citizens do, and bring his town with him.', 'He bows, and goes home to tell his town what Roman gratitude is worth.'] },
      { title: 'The Doctor’s Petition', text: (c) => `A Greek doctor of ${c}, who pulled your quaestor through the fever last autumn, asks you to write to Rome for his citizenship, and his sons'.`,
        labels: ['Write to Rome for him.', 'Refuse: citizenship is not a fee for physic.'],
        lines: ['When the grant comes he will take your family name, and half the sick of the province will come to his door as your friends.', 'He bows, and goes home to tell his patients what Roman gratitude is worth.'] },
      { title: 'The Old Cavalryman', text: (c) => `The captain of the horsemen raised in ${c}, who has ridden for Rome for twenty years and has the scars to show it, asks you to recommend him and his troopers for citizenship, as other generals have done for men like them.`,
        labels: ['Recommend them.', 'Refuse: the citizenship is not a soldier\'s pay.'],
        lines: ['When the grant comes they will take your family name, and their sons will serve in the legions.', 'The old captain salutes, and rides home to tell his men what Roman gratitude is worth.'] },
    ],
    answers: [
      { hint: () => 'Clients +15, a friend in the province (province\'s regard +4); Optimates −1', effect: (s, v) => fx.join(v.lines[0], fx.clients(s, 15), fx.standing(s, 'optimates', -1), paren(repOf(s, 4))) },
      { hint: () => 'Optimates +2; province\'s regard −3', effect: (s, v) => fx.join(v.lines[1], fx.standing(s, 'optimates', 2), paren(repOf(s, -3))) },
    ],
  },
  {
    // lines: custom kept, the payer recognised, the matter referred
    // only where a kingdom lies on the frontier: Sardinia and Sicily have the sea
    id: 'king', weight: (s) => (s.player.command && powersNow(s).some((d) => (d.kind === 'kingdom' || d.kind === 'empire') && bordersIn(d, s.year).includes(s.player.command!.province)) ? 1 : 0),
    variants: [
      { title: 'Two Princes, One Throne', text: (c, s, x) => (kingCourtLive(s, x) ? kingTelling(s, x, 0, c) : 'Envoys of a neighbouring client kingdom arrive: the old king is dead, and his sons each ask Rome to recognise them. The younger has brought a great deal of gold.'),
        labels: ['Recognise the elder, as custom demands.', 'Recognise the one who pays.', 'Refer the matter to the Senate.'],
        lines: ['The border stays quiet.', 'There will be a war of brothers, and talk in Rome.', 'Let the Fathers decide, and take the blame.'] },
      { title: 'The Mad King', text: (c, s, x) => (kingCourtLive(s, x) ? kingTelling(s, x, 1, c) : 'The queen-mother of a neighbouring client kingdom writes that her son the king has gone mad and must be set aside for his cousin. The cousin\'s escort waits in your courtyard with chests of silver, to carry your answer home.'),
        labels: ['Stand by the king, as the treaty requires.', 'Recognise the cousin who pays.', 'Refer the matter to the Senate.'],
        lines: ['The king keeps his throne, mad or not, and the border stays quiet.', 'The king is shut up in a tower, and there is talk in Rome about who paid whom.', 'Let the Fathers decide, and take the blame.'] },
      { title: 'The Exiled Chief', text: (c, s, x) => (kingCourtLive(s, x) ? kingTelling(s, x, 2, c) : `A chieftain beyond the frontier has driven out his brother and asks to be enrolled as a friend and ally of the Roman people. The brother has fled to ${c}, and begs you to put him back, with a great deal of gold.`),
        labels: ['Recognise the chief who holds the land.', 'Restore the brother who pays.', 'Refer the matter to the Senate.'],
        lines: ['The new chief sends hostages and grain, and the border stays quiet.', 'The brother goes home behind Roman spears: there will be a war of brothers, and talk in Rome.', 'Let the Fathers decide, and take the blame.'] },
    ],
    answers: [
      { hint: (s, _v, x) => fx.join('Dignitas +4', kingCourtLive(s, x) ? kingHint(x, KING_COURT.rightYou, KING_COURT.rightAtt) : ''), effect: (s, v, x) => fx.join(fx.dignitas(s, 4), v.lines[0], kingCourt(s, x, KING_COURT.rightYou, KING_COURT.rightAtt)) },
      { hint: (s, _v, x) => `+40,000 denarii; extortion (repetundae) risk +8${kingCourtLive(s, x) ? `; ${kingHint(x, KING_COURT.payYou, KING_COURT.payAtt)}` : ''}`, effect: (s, v, x) => { s.player.repetundaeRisk += 8; return fx.join(fx.money(s, 40_000), v.lines[1], kingCourt(s, x, KING_COURT.payYou, KING_COURT.payAtt)); } },
      { hint: (s, _v, x) => fx.join('Influence +3', kingCourtLive(s, x) ? kingHint(x, KING_COURT.referYou) : ''), effect: (s, v, x) => fx.join(fx.influence(s, 3), toCaesar(s, v.lines[2]), kingCourt(s, x, KING_COURT.referYou)) },
    ],
  },
];
/** The cases of the later empire (data/casesLate.ts, R613): their answers, in the order of the table's labels. */
const LATE_ANSWERS: Record<string, { weight: number; when?: (s: GameState) => boolean; answers: CaseAnswer[] }> = {
  curiales: { weight: 5, answers: [
    { hint: () => 'The tax is in: the emperor\'s opinion +3; province\'s regard −8, unrest +4', effect: (s, v) => fx.join(v.lines[0], courtHears(s, 3), paren(repOf(s, -8), unrestOf(s, 4))) },
    { hint: () => 'The emperor\'s opinion −4; dignitas +2, province\'s regard +8', effect: (s, v) => fx.join(v.lines[1], courtHears(s, -4), fx.dignitas(s, 2), paren(repOf(s, 8))) },
    { hint: (s) => `Stewardship check ${pct(fx.checkChance(s, 'stewardship', 9))}: somebody else pays (dignitas +4, province's regard +7); otherwise they pay after all (province's regard −5, stress +4)`, effect: (s, v) => (fx.roll(s, fx.checkChance(s, 'stewardship', 9)) ? fx.join(v.lines[2], fx.dignitas(s, 4), paren(repOf(s, 7))) : fx.join(v.lines[3], fx.stress(s, 4), paren(repOf(s, -5)))) },
  ] },
  fugitive: { weight: 3, answers: [
    { hint: () => 'Province\'s regard +4; influence −4 (he had a friend who writes letters)', effect: (s, v) => fx.join(v.lines[0], fx.influence(s, -4), paren(repOf(s, 4))) },
    { hint: () => 'Influence +3; province\'s regard −5', effect: (s, v) => fx.join(v.lines[1], fx.influence(s, 3), paren(repOf(s, -5))) },
    { hint: () => 'Province\'s regard +2, dignitas +1; he loses everything he has', effect: (s, v) => fx.join(v.lines[2], fx.dignitas(s, 1), paren(repOf(s, 2))) },
  ] },
  colonus: { weight: 3, answers: [
    { hint: () => 'Traditionalists +3 (they own the farms); province\'s regard −4', effect: (s, v) => fx.join(v.lines[0], fx.standing(s, 'optimates', 3), paren(repOf(s, -4))) },
    { hint: () => 'Traditionalists −3; province\'s regard +5', effect: (s, v) => fx.join(v.lines[1], fx.standing(s, 'optimates', -3), paren(repOf(s, 5))) },
    { hint: (s) => `Learning check ${pct(fx.checkChance(s, 'learning', 8))}: there is something in it (dignitas +3, province's regard +5); otherwise nothing, and the owner has his way (province's regard −4, stress +3)`, effect: (s, v) => (fx.roll(s, fx.checkChance(s, 'learning', 8)) ? fx.join(v.lines[2], fx.dignitas(s, 3), paren(repOf(s, 5))) : fx.join(v.lines[3], fx.stress(s, 3), paren(repOf(s, -4)))) },
  ] },
  palatine: { weight: 3, answers: [
    { hint: () => '−5,000 denarii; the emperor\'s opinion +2; province\'s regard −1', effect: (s, v) => fx.join(v.lines[0], fx.money(s, -5000), courtHears(s, 2), paren(repOf(s, -1))) },
    { hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', 9))}: he had no right to it (dignitas +5, province's regard +10); otherwise he had, and the court hears of it (the emperor's opinion −10, stress +5)`, effect: (s, v) => (fx.roll(s, fx.checkChance(s, 'intrigue', 9)) ? fx.join(v.lines[1], fx.dignitas(s, 5), paren(repOf(s, 10))) : fx.join(v.lines[3], courtHears(s, -10), fx.stress(s, 5))) },
    { hint: () => 'The emperor\'s opinion +1; province\'s regard −8, unrest +3', effect: (s, v) => fx.join(v.lines[2], courtHears(s, 1), paren(repOf(s, -8), unrestOf(s, 3))) },
  ] },
  // the traders' levy falls every fifth year from 321, and the year after it is still being brought in
  lustral: { weight: 8, when: (s) => (s.year - 321) % 5 < 2, answers: [
    { hint: () => 'The emperor\'s opinion +4; province\'s regard −8, unrest +5', effect: (s, v) => fx.join(v.lines[0], courtHears(s, 4), paren(repOf(s, -8), unrestOf(s, 5))) },
    { hint: () => '−12,000 denarii; popularity +2, province\'s regard +10', effect: (s, v) => fx.join(v.lines[1], fx.money(s, -12_000), fx.popularity(s, 2), paren(repOf(s, 10))) },
    { hint: () => 'The emperor\'s opinion −6; province\'s regard +7, unrest −2', effect: (s, v) => fx.join(v.lines[2], courtHears(s, -6), paren(repOf(s, 7), unrestOf(s, -2))) },
  ] },
  prices: { weight: 6, answers: [
    { hint: () => 'The emperor\'s opinion +4; province\'s regard −10, unrest +5', effect: (s, v) => fx.join(v.lines[0], courtHears(s, 4), paren(repOf(s, -10), unrestOf(s, 5))) },
    { hint: () => 'The emperor\'s opinion −3; province\'s regard +3', effect: (s, v) => fx.join(v.lines[1], courtHears(s, -3), paren(repOf(s, 3))) },
    { hint: (s) => `Stewardship check ${pct(fx.checkChance(s, 'stewardship', 8))}: you have something to write to the court (dignitas +4, province's regard +5); otherwise they knew that you were coming (stress +3)`, effect: (s, v) => (fx.roll(s, fx.checkChance(s, 'stewardship', 8)) ? fx.join(v.lines[2], fx.dignitas(s, 4), paren(repOf(s, 5))) : fx.join(v.lines[3], fx.stress(s, 3))) },
  ] },
  nummi: { weight: 3, answers: [
    { hint: () => 'Silent Benches −3 (they are the men who lend); province\'s regard +2, unrest +2', effect: (s, v) => fx.join(v.lines[0], fx.standing(s, 'moderates', -3), paren(repOf(s, 2), unrestOf(s, 2))) },
    { hint: () => 'Province\'s regard −3; one case the fewer', effect: (s, v) => { const c = cmdOf(s); if (c) c.docket = Math.max(0, (c.docket ?? 0) - 1); return fx.join(v.lines[1], paren(repOf(s, -3))); } },
    { hint: (s) => `Stewardship check ${pct(fx.checkChance(s, 'stewardship', 8))}: you have something to go by (dignitas +4, province's regard +5); otherwise nobody is the wiser (province's regard −2, stress +3)`, effect: (s, v) => (fx.roll(s, fx.checkChance(s, 'stewardship', 8)) ? fx.join(v.lines[2], fx.dignitas(s, 4), paren(repOf(s, 5))) : fx.join(v.lines[3], fx.stress(s, 3), paren(repOf(s, -2)))) },
  ] },
};
for (const [id, a] of Object.entries(LATE_ANSWERS)) {
  const variants: CaseVariant[] = LATE_CASES[id];
  CASES.push({ id, variants, answers: a.answers, weight: (s) => ((a.when?.(s) ?? true) && variants.some((v) => inTime(v, s.year)) ? a.weight : 0) });
}
/** The tellings a kind of case still has in this year that no man of the house has judged. */
const heard = (s: GameState): string[] => (s.sflags.casesHeard ?? '').split(' ');
const unheard = (s: GameState, x: Case): number[] => { const h = heard(s); return x.variants.map((_, i) => i).filter((i) => inTime(x.variants[i], s.year) && !h.includes(`${x.id}:${i}`)); };
/** The cases that this man has judged himself. */
const own = (s: GameState): string[] => { const [who, list] = (s.sflags.casesMine ?? '').split('|'); return who === s.playerId ? (list ?? '').split(' ') : []; };
const rehear = (s: GameState, x: Case, mine = own(s)): number[] => x.variants.map((_, i) => i).filter((i) => inTime(x.variants[i], s.year) && !mine.includes(`${x.id}:${i}`));
/** The case that comes before you at the assizes, if any: never one heard within CASE_COOLDOWN months. */
function nextCase(s: GameState): Case | undefined {
  const fresh = CASES.filter((x) => { const t = s.flags[`case_${x.id}`]; return t === undefined || absMonth(s) - t >= CASE_COOLDOWN; });
  // the people in a case have names: while there are others to hear, nobody comes twice before this house (R701b)
  const news = fresh.filter((x) => x.weight(s) > 0 && unheard(s, x).length), any = CASES.some((x) => x.weight(s) > 0 && unheard(s, x).length);
  if (!news.length && any) return undefined; // the others wait their turn, and nobody comes back in their place
  // when all of them have been before this house, a man still hears none that he has judged himself
  const mine = own(s), again = fresh.filter((x) => rehear(s, x, mine).length);
  return weightedPick(s, news, (x) => x.weight(s)) ?? weightedPick(s, again, (x) => x.weight(s)) ?? again.find((x) => x.weight(s) > 0);
}

/** A staff officer's check: his martial skill, and a little from the general's. */
export function staffOdds(s: GameState, difficulty: number): number {
  const g = s.player.staffPost ? s.people[s.player.staffPost.governorId] : undefined;
  return clamp(fx.checkChance(s, 'martial', difficulty) + edge(s) + (g ? (stat(g, 'martial') - 8) * 0.01 : 0), 0.05, 0.95);
}

/** A month's service on a governor's staff teaches you something this often. */
const STAFF_LEARN = 0.4;
/** The chance of an ambush on each month's march into enemy country. */
const AMBUSH_CHANCE = 0.15;
/** A month's siege progress before the luck of the works (0 to 10 more). */
const siegeBase = (s: GameState) => 14 + stat(player(s), 'martial') * 1.5 + stat(player(s), 'stewardship');

/** A storm before the works are done: from how far on, its chance, and what it costs when it fails. */
export const STORM_FROM = 25;
const STORM_WORKS = 30, STORM_MEN = 12;
export const stormOdds = (s: GameState): number => clamp(0.12 + (s.player.command?.campaign?.siege?.progress ?? 0) * 0.006 + stat(player(s), 'martial') * 0.012 + edge(s), 0.1, 0.85);
/** What came of it: rolled, or played out at the wall (engine/pugna.ts). `spent` is the share of the men that it cost, when it was played. */
export function stormDone(s: GameState, won: boolean, spent?: number): string {
  const cmd = s.player.command, c = cmd?.campaign, sg = c?.siege;
  if (!cmd || !sg) return 'The siege is over.';
  const step = noteFight(s, won);
  const men = Math.round(spent === undefined ? (won ? 6 : STORM_MEN) : clamp(spent * 30, 2, 18));
  for (const l of ensureRoster(s, cmd)) l.strength = clamp(l.strength - men, 0, 100);
  if (won) { s.pending.push({ eventId: 'town_falls', ctx: { town: sg.town } }); return `They are over the wall of ${sg.town}. (Every legion's strength −${men})${step && ` ${step}`}`; }
  sg.progress = clamp(sg.progress - STORM_WORKS, 0, 100); cmd.loyalty = clamp(cmd.loyalty - 6, 0, 100);
  return fx.join(`${upper(sg.town)} has thrown you back.`, fx.dignitas(s, -3), `(every legion's strength −${men}, loyalty −6, the works −${STORM_WORKS} → ${Math.round(sg.progress)})`, step);
}

// ————————————————— Actions —————————————————
ACTIONS.push(
  {
    id: 'seek_staff_post', name: 'Join a Governor’s Staff', category: 'politics',
    desc: 'Ask one of this year’s governors to take you with him as a legate. Learn war and government at a great man’s side — and share his glory, or his guilt.',
    visible: (s) => !s.player.command && !s.player.staffPost && !s.player.soldier && !player(s).currentOffice && !player(s).exiled && age(s, player(s)) >= 22 && s.era !== 'civil_war',
    // a governor chose his legates in Rome before he sailed: not from a king's court, a commission or an enemy's camp
    blocked: (s) => notInRome(s) ?? staffBar(s) ?? designateBar(s) ?? (s.player.post ? 'You hold a post under the emperor: finish its term, or resign it, first.' : s.player.candidacy ? 'Not while you are standing for office.' : Object.keys(npcGovernors(s)).length === 0 ? 'No governors are going out this year.' : null),
    arg: {
      kind: 'person', label: 'Whose staff will you ask to join?',
      options: (s) => Object.entries(npcGovernors(s)).filter(([, g]) => !sullaOutlawed(s, g)).map(([prov, g]) => {
        const war = s.world.wars.find((w) => w.province === prov);
        // the raiders at sea that year, if the way to his province crosses their waters (engine/praedones.ts, R502)
        const sea = crossingHint(s, prov, 'the crossing').replace(/^; /, ' · ');
        return { value: g.id, label: `${shortName(g)} — ${provName(prov)}`, detail: `${war ? `at war with ${war.name}` : 'at peace'} · his opinion ${g.opinion} · ${pct(staffChance(s, g))} he says yes${sea}` };
      }),
    },
    // with no governor chosen yet, the best chance among this year's governors
    odds: (s, gid) => (gid && s.people[gid] ? staffChance(s, s.people[gid]) : Math.max(0, ...Object.values(npcGovernors(s)).filter((g) => !sullaOutlawed(s, g)).map((g) => staffChance(s, g)))),
    run: (s, gid) => {
      const prov = Object.entries(npcGovernors(s)).find(([, g]) => g.id === gid)?.[0];
      const g = s.people[gid!];
      if (!prov || !g) return 'He has already sailed.';
      if (fx.roll(s, staffChance(s, g))) return joinStaff(s, g, prov, 'legate');
      addOpinion(g, -2);
      return `${shortName(g)} has already chosen his ${player(s).senator ? 'legates' : 'companions'}. Ask again when a place falls empty.`;
    },
  },
  {
    id: 'staff_duty', name: 'Serve the Governor', category: 'command',
    desc: 'Command a detachment, hear petitions in his name, keep the accounts. Learn, and earn his friendship.',
    visible: (s) => !!s.player.staffPost,
    gain: (s) => `Dignitas +1, his opinion +2; ${pct(STAFF_LEARN)} to learn a point of ${s.player.staffPost?.role === 'quaestor' ? 'stewardship' : s.world.wars.some((w) => w.province === s.player.staffPost?.province) ? 'martial skill' : 'martial skill or stewardship'}.`,
    run: (s) => {
      const sp = s.player.staffPost!;
      const g = s.people[sp.governorId];
      const k = sp.role === 'quaestor' ? 'stewardship' : s.world.wars.some((w) => w.province === sp.province) ? 'martial' : pick(s, ['martial', 'stewardship'] as const);
      const learned = rand(s) < STAFF_LEARN ? fx.improve(s, k) : '';
      if (g?.alive) addOpinion(g, 2);
      return fx.join(`You serve ${g ? shortName(g) : 'the governor'} well.`, learned, fx.dignitas(s, 1), g ? `(his opinion ${g.opinion})` : '');
    },
  },
  {
    id: 'hold_assizes', name: 'Hold the Assizes', category: 'command',
    desc: 'Go on circuit (the conventus) to the cities of your province: settle the small cases (up to three; unrest −1), and judge one that matters.',
    descNow: (s) => (s.player.command && lateWest(s, s.player.command.province) ? 'Sit in judgement in the town where you live, for those who can pay to be let in and those who have the patience to wait: settle up to three cases (unrest −1).' : 'Go on circuit (the conventus) to the cities of your province: settle the small cases (up to three; unrest −1), and judge one that matters.'),
    visible: (s) => !!s.player.command && !onTheMarch(s) && !s.player.command.campaign?.siege,
    blocked: (s) => ((s.player.command?.docket ?? 0) <= 0 ? 'No cases are waiting.' : null),
    run: (s) => {
      const cmd = s.player.command!;
      const settled = Math.min(cmd.docket ?? 0, 3);
      cmd.docket = Math.max(0, (cmd.docket ?? 0) - settled);
      const ps = provState(s, cmd.province);
      ps.unrest = clamp(ps.unrest - 1, 0, 100);
      const done = `You hold court in the cities of ${provName(cmd.province)} and settle ${settled} case${settled === 1 ? '' : 's'}. (Unrest −1)`;
      if (lateWest(s, cmd.province)) {
        s.flags.gubSat = ((s.flags.gubSat ?? -1) + 1) % SAT.length;
        return `You sit in judgement in ${(capitalIn(cmd.province, s.year) ?? [city(s, cmd.province)])[0]}, and settle ${settled} case${settled === 1 ? '' : 's'}. ${SAT[s.flags.gubSat]} (Unrest −1)`;
      }
      // the same kind of matter does not come before you twice in two years, nor in the same telling twice running
      const c = nextCase(s);
      if (!c) return `${done} Nothing on this circuit needs more than a morning.`;
      s.flags[`case_${c.id}`] = absMonth(s);
      const news = unheard(s, c);
      const v = freshVariant(s, `case_${c.id}_v`, c.variants.length, c.variants.length > 4 ? 3 : 2, (i) => (news.length ? news : rehear(s, c)).includes(i));
      s.sflags.casesMine = `${s.playerId}|${[...own(s), `${c.id}:${v}`].join(' ').trim()}`;
      if (news.length) s.sflags.casesHeard = `${s.sflags.casesHeard ?? ''} ${c.id}:${v}`.trim();
      // the client king's quarrel names the real kingdom beside the province, when there is one
      s.pending.push({ eventId: `case_${c.id}`, ctx: { city: city(s, cmd.province), v, ...(c.id === 'king' ? kingNeighbour(s, cmd.province) : {}) } });
      return `${done} One matter needs your judgement.`;
    },
  },
  {
    id: 'provincial_works', name: 'Build in the Province', category: 'command',
    desc: 'Roads, aqueducts, harbours and forts raise the province for good — and carry your name.',
    visible: (s) => !!s.player.command && !onTheMarch(s),
    arg: {
      kind: 'route', label: 'What will you build?',
      options: (s) => Object.entries(WORKS).map(([id, w]) => ({
        value: id, label: `${w.label}: ${workName(s, id, s.families[s.playerFamilyId].nomen)}`, detail: `${w.cost.toLocaleString()} denarii · ${w.desc}`,
        disabled: s.player.command?.worksDone?.includes(id) ? 'Already built in this command' : s.player.money < w.cost ? 'Not enough money' : undefined,
      })),
    },
    run: (s, id) => {
      const cmd = s.player.command!;
      const w = WORKS[id!];
      const ps = provState(s, cmd.province);
      const nomen = s.families[s.playerFamilyId].nomen;
      const name = workName(s, id!, nomen);
      fx.money(s, -w.cost);
      const r = w.apply(s, cmd.province);
      ps.prosperity = clamp(ps.prosperity, 0, 100);
      ps.unrest = clamp(ps.unrest, 0, 100);
      ps.rep = clamp(ps.rep + 4, -100, 100);
      ps.works.push({ type: id!, name, year: s.year, by: nomen });
      (cmd.worksDone ??= []).push(id!);
      s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(player(s))} built ${name} in ${provName(cmd.province)}.`);
      return fx.join(`Work on ${name} is begun. −${w.cost.toLocaleString()} denarii.`, r, '(province\'s regard +4)');
    },
  },
  {
    id: 'seek_prorogation', name: 'Ask the Senate to Extend Your Command', category: 'command',
    desc: 'Write to your friends in the Senate: your work here is not finished. Another year of imperium — if your enemies allow it.',
    // an emperor's own command is nobody's to extend (senate.ts, senateCommand)
    visible: (s) => !!s.player.command && s.player.command.untilYear === s.year && !s.player.command.prorogued && !s.player.command.imperial && s.princepsId !== s.playerId && s.era !== 'civil_war',
    blocked: (s) => (s.player.influence < 15 ? 'You need 15 influence.' : null),
    odds: (s) => prorogueChance(s),
    run: (s) => {
      const cmd = s.player.command!;
      const p = prorogueChance(s);
      s.player.influence -= 15;
      if (fx.roll(s, p)) {
        cmd.untilYear = addYears(cmd.untilYear, 1);
        cmd.prorogued = true;
        return `The Senate prorogues your command for another year. (−15 influence)`;
      }
      cmd.prorogued = true;
      return `Your enemies in the Senate block it. Your successor is already choosing his staff. (−15 influence)`;
    },
  },
  // ——— Campaigning ———
  {
    id: 'campaign_march', name: 'Advance into Enemy Country', category: 'command',
    desc: 'March on the enemy’s heartland: force him to fight on your ground, reach his strongholds. Hungry work.',
    visible: (s) => !!s.player.command?.war,
    blocked: (s) => (s.player.command?.campaign?.siege ? 'You are conducting a siege.' : (s.player.command?.campaign?.supply ?? 0) < 10 ? 'Your army is starving. Forage first.' : null),
    gain: (s) => { const m = 12 + stat(player(s), 'martial'); return `Advance +${m} to +${m + 8}; supply −10${isWinter(s) ? ' and −8 more in winter, loyalty −4' : ' (−18 and loyalty −4 in winter)'}; ${pct(AMBUSH_CHANCE)} you are ambushed on the march.`; },
    run: (s) => {
      const cmd = s.player.command!;
      ensureRoster(s, cmd);
      const c = (cmd.campaign ??= { supply: 70, advance: 0 });
      const d = 12 + stat(player(s), 'martial') + randInt(s, 0, 8);
      c.advance = clamp(c.advance + d, 0, 100);
      c.supply = clamp(c.supply - 10 - (isWinter(s) ? 8 : 0), 0, 100);
      if (isWinter(s)) cmd.loyalty = clamp(cmd.loyalty - 4, 0, 100);
      if (chance(s, AMBUSH_CHANCE)) s.pending.push({ eventId: 'ambush', ctx: {} });
      return `The legions march. (Advance +${d} → ${Math.round(c.advance)}, supply → ${Math.round(c.supply)}${isWinter(s) ? '; winter marching costs loyalty −4' : ''})`;
    },
  },
  {
    id: 'campaign_forage', name: 'Forage and Requisition', category: 'command',
    desc: 'Send out foraging parties, or buy grain from the cities of the province.',
    visible: (s) => !!s.player.command?.war,
    arg: {
      kind: 'route', label: 'How will you feed the army?',
      options: (s) => [
        { value: 'forage', label: 'Forage the countryside', detail: 'Supply +25; the province\'s regard −3' },
        { value: 'buy', label: 'Buy grain from the cities', detail: `Supply +30; −${((s.player.command?.legions ?? 2) * 4000).toLocaleString()} denarii`, disabled: s.player.money < (s.player.command?.legions ?? 2) * 4000 ? 'Not enough money' : undefined },
      ],
    },
    run: (s, how) => {
      const cmd = s.player.command!;
      const c = (cmd.campaign ??= { supply: 70, advance: 0 });
      if (how === 'buy') {
        const cost = cmd.legions * 4000;
        c.supply = clamp(c.supply + 30, 0, 100);
        return fx.join(fx.money(s, -cost), `Supply → ${Math.round(c.supply)}.`);
      }
      c.supply = clamp(c.supply + 25, 0, 100);
      return fx.join(`The foragers come back laden. Supply → ${Math.round(c.supply)}.`, paren(repOf(s, -3)));
    },
  },
  {
    id: 'campaign_siege', name: 'Besiege a Stronghold', category: 'command',
    desc: 'Invest an enemy town with ditch and rampart, bring up the rams. Months of work. Battles alone cannot finish a war: it ends when a stronghold falls, or when they ask for terms.',
    visible: (s) => !!s.player.command?.war && (s.player.command.campaign?.advance ?? 0) >= 50,
    blocked: (s) => ((s.player.command?.campaign?.supply ?? 0) < 15 ? 'Your army is too hungry to sit before walls.' : null),
    gain: (s) => { if (!s.player.command?.campaign?.siege) return 'The first month invests the town; the works begin the month after.'; const m = Math.round(siegeBase(s)); return `Siege works +${m} to +${m + 10} a month towards 100 (now ${Math.round(s.player.command.campaign.siege.progress)}); supply −8.`; },
    run: (s) => {
      const cmd = s.player.command!;
      const c = cmd.campaign!;
      const war = s.world.wars.find((w) => w.id === cmd.war)!;
      if (!c.siege) {
        c.siege = { town: siegeTown(s, war.province), progress: 0 };
        return `You close round ${c.siege.town} with a ditch and a wall of your own. (Siege begun: keep at it month by month)`;
      }
      const d = siegeBase(s) + randInt(s, 0, 10);
      c.siege.progress = clamp(c.siege.progress + d, 0, 100);
      c.supply = clamp(c.supply - 8, 0, 100);
      if (c.siege.progress >= 100) {
        s.pending.push({ eventId: 'town_falls', ctx: { town: c.siege.town } });
        return `The walls of ${c.siege.town} are breached!`;
      }
      return `The siege works creep forward. (${c.siege.town}: ${Math.round(c.siege.progress)}/100; supply → ${Math.round(c.supply)})`;
    },
  },
  {
    // the works are not done, but a wall can be tried before they are (R732): the day is played (engine/pugna.ts)
    id: 'campaign_storm', name: 'Storm the Town Now', category: 'command',
    desc: 'Do not wait for the works: go at the wall with what you have. If it fails, the men and a good part of the works are gone.',
    visible: (s) => !!s.player.command?.war && !!s.player.command.campaign?.siege,
    blocked: (s) => ((s.player.command?.campaign?.siege?.progress ?? 0) < STORM_FROM ? `The works stand at ${Math.round(s.player.command?.campaign?.siege?.progress ?? 0)}: there is nothing to storm from before ${STORM_FROM}.` : s.pending.some((e) => e.eventId === 'siege_storm') ? 'The ladders are being handed out.' : null),
    odds: (s) => stormOdds(s),
    gain: () => `The town falls; otherwise the works −${STORM_WORKS}, every legion's strength −${STORM_MEN}, loyalty −6, dignitas −3.`,
    run: (s) => { s.pending.push({ eventId: 'siege_storm', ctx: { war: s.player.command!.war!, town: s.player.command!.campaign!.siege!.town } }); return 'You give the order for tomorrow.'; },
  },
  {
    id: 'winter_quarters', name: 'Go into Winter Quarters', category: 'command',
    desc: 'Build huts, gather stores, rest the men until spring. The enemy rests too.',
    visible: (s) => !!s.player.command?.war && isWinter(s),
    blocked: (s) => (inWinterQuarters(s, s.player.command!) ? 'You are already in winter quarters.' : null),
    run: (s) => {
      const cmd = s.player.command!;
      const c = (cmd.campaign ??= { supply: 70, advance: 0 });
      c.winterYear = winterSeason(s);
      c.supply = Math.max(c.supply, 80);
      cmd.loyalty = clamp(cmd.loyalty + 5, 0, 100);
      for (const l of ensureRoster(s, cmd)) l.strength = clamp(l.strength + 10, 0, 100);
      const war = s.world.wars.find((w) => w.id === cmd.war);
      if (war) war.progress -= 5;
      s.pending.push({ eventId: 'winter_where', ctx: {} });
      return 'The legions dig in for the winter. (Supply → 80, loyalty +5, ranks refilled +10; the enemy recovers a little)';
    },
  },
  {
    id: 'levy_auxiliaries', name: 'Raise Auxiliaries', category: 'command',
    desc: 'Recruit slingers, archers and horsemen from the province and its allies.',
    visible: (s) => !!s.player.command?.war, cost: () => 40_000,
    blocked: (s) => ((s.player.command?.roster?.length ?? 0) >= 8 ? 'Your army is as large as you can feed.' : null),
    run: (s) => {
      const cmd = s.player.command!;
      ensureRoster(s, cmd);
      fx.money(s, -40_000);
      const aux = raiseRoster(s, 1, 30)[0];
      aux.name = `Auxilia of ${provName(cmd.province)}`;
      aux.auxilia = true;
      aux.eagle = false;
      aux.strength = 80;
      cmd.roster!.push(aux);
      syncLegions(cmd);
      return fx.join(`${aux.name} join your army.`, paren(unrestOf(s, 4)));
    },
  },
);

export function prorogueChance(s: GameState): number {
  const st = s.player.standing;
  const war = s.player.command?.war ? 0.2 : 0;
  return clamp(0.3 + Math.max(st.optimates, st.moderates, st.populares) / 200 + s.player.influence / 400 + war, 0.05, 0.9);
}

const TOWN_PREFIX = ['the hill-fort of', 'the walled town of', 'the stronghold of', 'the citadel of'];
/** Enemy towns and hill-forts a Roman army could besiege in each province, as the histories name them (never the town of
 *  an ally: no Massilia, no Bibracte of the Aedui, no Durocortorum of the Remi). */
export const PROVINCE_TOWNS: Record<string, string[]> = {
  hispania_citerior: ['Numantia', 'Contrebia', 'Termes', 'Segeda', 'Calagurris', 'Intercatia'],
  hispania_ulterior: ['Talabriga', 'Erisane', 'Medobriga', 'Conistorgis'],
  gallia_transalpina: ['Tolosa', 'Solonium', 'Gergovia', 'Avaricum', 'Uxellodunum', 'Alesia'],
  gallia_cisalpina: ['Mediolanum', 'Clastidium', 'Acerrae', 'Comum'],
  italia: ['Asculum', 'Bovianum', 'Aeclanum', 'Nola', 'Pompeii', 'Capua'],
  sicilia: ['Enna', 'Tauromenium', 'Triocala'],
  sardinia: ['Cornus'],
  macedonia: ['Uscudama', 'Cabyle', 'Uscana', 'Apollonia Pontica'],
  africa: ['Thala', 'Capsa', 'Zama Regia', 'Suthul', 'Vaga', 'Thapsus'],
  asia: ['Stratonicea', 'Leucae', 'Mitylene', 'Thyatira'],
  cilicia: ['Coracesium', 'Olympus', 'Isaura', 'Pindenissum', 'Phaselis'],
  syria: ['Jerusalem', 'Machaerus', 'Alexandreion', 'Jotapata', 'Gamala'],
  aegyptus: ['Pelusium', 'Coptos', 'Heroonpolis', 'Diospolis Magna'],
  pannonia: ['Segestica', 'Metulum', 'Arduba', 'Andetrium'],
  britannia: ['Camulodunum', 'Mona'],
  dacia: ['Sarmizegetusa', 'Apulon', 'Piroboridava', 'Porolissum'],
};
/** Towns that only belong to part of the age: [from, to] years (BC negative). Caesar's towns of free Gaul are not besieged
 *  before his war; Numantia, razed in 133 BC, is not besieged again. */
const TOWN_YEARS: Record<string, [number, number]> = {
  Gergovia: [-58, 9999], Avaricum: [-58, 9999], Uxellodunum: [-58, 9999], Alesia: [-58, 9999],
  Numantia: [-9999, -133], Intercatia: [-9999, -133], Segeda: [-9999, -133],
};
/** The towns of a province that a Roman army could besiege this year. Read-only. */
export function provinceTowns(s: GameState, prov: string): string[] {
  return (PROVINCE_TOWNS[prov] ?? []).filter((t) => !TOWN_YEARS[t] || (s.year >= TOWN_YEARS[t][0] && s.year <= TOWN_YEARS[t][1]));
}
/** When the province has no list, or this command has taken every town on it: a nameless place, never a wrong name. */
const NAMELESS_TOWNS = ['the enemy\'s hill-fort', 'the enemy\'s walled town', 'the enemy\'s stronghold'];
/** One key for a whole command (prorogations included): its province and the month it began. */
const commandKey = (s: GameState): string => { const c = s.player.command; return c ? `${c.province}@${absMonth(s) - (c.months ?? 0)}` : ''; };
/** The town your army closes round: one of the province's own, never one already besieged in this command (the record in
 *  sflags.siegeTowns is keyed to the command and cleared when it ends). A province with no list, or none left, gets a
 *  nameless place. */
export function siegeTown(s: GameState, prov: string): string {
  const key = commandKey(s);
  const rec = (s.sflags.siegeTowns ?? '').split('|');
  const used = rec[0] === key ? rec.slice(1) : [];
  const free = provinceTowns(s, prov).filter((t) => !used.includes(t));
  if (!free.length) return pick(s, NAMELESS_TOWNS);
  const town = pick(s, free);
  s.sflags.siegeTowns = [key, ...used, town].join('|');
  return `${pick(s, TOWN_PREFIX)} ${town}`;
}

export function extraordinaryChance(s: GameState): number {
  return clamp(0.3 + s.player.popularity / 200 + s.player.standing.populares / 300 - Math.max(0, s.player.standing.optimates) / 600, 0.05, 0.9);
}

// ————————————————— What a client province's embassy asks of its patron —————————————————
interface EmbassyAnswer { label: string; hint: (s: GameState, c: Ctx) => string; blocked?: (s: GameState, c: Ctx) => string | null; effect: (s: GameState, c: Ctx) => string }
interface EmbassyAsk { id: string; title: string; can?: (s: GameState, prov: string) => boolean; text: (s: GameState, c: Ctx) => string; answers: [EmbassyAnswer, EmbassyAnswer, EmbassyAnswer] }
/** The province's regard for your house, which you are patron of while it stays at 10 or more. */
const theirRegard = (s: GameState, c: Ctx, d: number) => { const ps = provState(s, String(c.province)); ps.rep = clamp(ps.rep + d, -100, 100); return `their regard ${sgn(d)}`; };
const fathers = (s: GameState) => (imperialNames(s) ? 'the Senate and Caesar' : 'the Senate');
/** Who is at your door (the subject of every request's first sentence): chosen when the embassy is queued (ctx.o), never
 *  the same twice running; an old save's embassy has none and reads as the first. */
export const EMBASSY_OPENINGS: ((place: string) => string)[] = [
  (place) => `Envoys from ${place}, your clients,`,
  (place) => `Two grey-bearded councillors from ${place}, sent by its people to their patron in Rome,`,
  (place) => `The envoys of ${place}, tired from the journey and anxious to be heard before they lose their nerve,`,
  (place) => `Men from ${place}, who call your house their patron,`,
];
const envoysFrom = (c: Ctx) => at(EMBASSY_OPENINGS, c.o)(`${c.city ? `${c.city} in ` : ''}${provName(String(c.province))}`);
const theirCity = (c: Ctx) => String(c.city || 'their city');
const short = (s: GameState, n: number) => (s.player.money < n ? 'Not enough money' : null);
/** Sent away: below 10 they look for another patron. */
const dismissed = (s: GameState, c: Ctx, d: number, line: string) => {
  const ps = provState(s, String(c.province));
  const r = theirRegard(s, c, -d);
  if (ps.rep < 10) { ps.patron = false; return fx.join(line, 'They will find another patron.', paren(r)); }
  return fx.join(line, paren(r));
};
/** Where the earth shakes: the Greek East and Sicily. */
const QUAKES = new Set(['asia', 'sicilia', 'macedonia', 'cilicia', 'syria']);
/** Whom a client city builds its temple to: before AD 14 the living ruler is honoured beside Rome (Octavian as Caesar
 *  until 27 BC gave him the name Augustus); after it, Rome and the deified emperors. */
const templeGod = (s: GameState) => {
  if (s.year < -195) return 'Jupiter, for the victories of the Roman people';
  if (!imperialNames(s)) return 'the goddess Roma';
  if (s.year >= 14) return 'Rome and the deified emperors';
  const p = reigningPrinceps(s);
  if (p?.hist === 'octavian') return s.year < -27 ? 'Rome and Caesar' : 'Rome and Augustus';
  return p ? `Rome and ${shortName(p)}` : 'the goddess Roma';
};

export const EMBASSY_ASKS: EmbassyAsk[] = [
  {
    id: 'governor', title: 'A Complaint',
    // only a governor they can name, and only if he is that kind of man (never you: you are not asked while you govern it)
    can: (s, prov) => { const g = governorOf(s, prov); return !!g && g.alive && g.id !== s.playerId && !yoursToRule(s, prov) && corrupt(g); },
    text: (s, c) => { const g = s.people[String(c.gid ?? '')]; return `${envoysFrom(c)} wait in your atrium in mourning clothes. ${g?.alive ? `Their governor, ${shortName(g)},` : 'Their governor'} is stripping them bare: "gifts" from every city, verdicts for sale, grain bought cheap at harvest and sold back dear in spring. They beg you to speak for them before ${fathers(s)}.`; },
    answers: [
      { label: 'Champion their cause in the Senate.', hint: () => '−10 influence; dignitas +5, clients +10; their regard +10',
        effect: (s, c) => fx.join('You rise in the Curia with their petition in your hand and read out the list of what was taken', fx.influence(s, -10), fx.dignitas(s, 5), fx.clients(s, 10), paren(theirRegard(s, c, 10))) },
      { label: 'Accept their gifts and promise to help.', hint: () => '+30,000 denarii; their regard −4',
        effect: (s, c) => fx.join('The gifts go into your strongroom; the promise is kept as long as such promises are', fx.money(s, 30_000), paren(theirRegard(s, c, -4))) },
      { label: 'Send them away.', hint: () => 'Their regard −12; below 10 you are no longer their patron', effect: (s, c) => dismissed(s, c, 12, 'They leave disappointed.') },
    ],
  },
  {
    id: 'temple', title: 'A Temple', can: (s) => s.year < 312,
    text: (s, c) => `${envoysFrom(c)} have brought a model of a temple in painted wood. ${upper(theirCity(c))} has vowed it to ${templeGod(s)}, and the walls are up; the money for the roof is not. They ask their patron for a gift, and for his name on the front of it.`,
    answers: [
      { label: 'Pay for the roof, and put your name on it.', hint: () => '−15,000 denarii; dignitas +4; their regard +12', blocked: (s) => short(s, 15_000),
        effect: (s, c) => fx.join('Your name goes up across the front in letters a foot high', fx.money(s, -15_000), fx.dignitas(s, 4), paren(theirRegard(s, c, 12))) },
      { label: 'Ask the Senate to let them keep a year\'s harbour dues for it.', hint: () => '−6 influence; their regard +8',
        effect: (s, c) => fx.join('The Fathers grant it without a debate; the envoys sail home with the decree', fx.influence(s, -6), paren(theirRegard(s, c, 8))) },
      { label: 'Send your regrets: you have temples enough to pay for in Rome.', hint: () => 'Their regard −6', effect: (s, c) => dismissed(s, c, 6, 'They take the model home again.') },
    ],
  },
  {
    id: 'remission', title: 'A Bad Year',
    text: (s, c) => `${envoysFrom(c)} wait in your atrium. Locusts, then a summer without rain: ${theirCity(c)} cannot pay this year's tribute, and the tax-collectors' men are already taking the seed-corn. They beg you to win them a remission from ${fathers(s)}.`,
    answers: [
      { label: 'Move the remission in the Senate.', hint: (s) => `−8 influence; their regard +10; Silent Benches −3, for the ${taxFarmers(s)} lose their year`,
        effect: (s, c) => fx.join(`You carry the remission, and the ${taxFarmers(s)}' friends remember it`, fx.influence(s, -8), fx.standing(s, 'moderates', -3), paren(theirRegard(s, c, 10))) },
      { label: 'Pay part of their tribute from your own purse.', hint: () => '−15,000 denarii; clients +10; their regard +14', blocked: (s) => short(s, 15_000),
        effect: (s, c) => fx.join('Your steward pays the collectors, and the seed-corn stays in the ground', fx.money(s, -15_000), fx.clients(s, 10), paren(theirRegard(s, c, 14))) },
      { label: 'Tell them Rome must be paid.', hint: () => 'Their regard −8; Silent Benches +2', effect: (s, c) => fx.join(dismissed(s, c, 8, 'They go home to sell what the collectors have left.'), fx.standing(s, 'moderates', 2)) },
    ],
  },
  {
    id: 'boundary', title: 'A Boundary Quarrel',
    text: (s, c) => `${envoysFrom(c)} have brought a chest of old treaties and a map painted on linen. For three generations ${theirCity(c)} and its neighbour have quarrelled over a strip of hill pasture and the shrine on it; now ${fathers(s)} will send commissioners to settle it, and they want their patron to argue their side.`,
    answers: [
      { label: 'Argue their case before the commissioners.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 8))}: the pasture is theirs (dignitas +4, their regard +10); otherwise you lose it for them (stress +4, their regard −4)`,
        effect: (s, c) => (fx.roll(s, fx.checkChance(s, 'oratory', 8)) ? fx.join('You make the commissioners laugh at the other side\'s map, and they find for your clients', fx.dignitas(s, 4), paren(theirRegard(s, c, 10))) : fx.join('The other side has the better treaty and the better advocate', fx.stress(s, 4), paren(theirRegard(s, c, -4)))) },
      { label: 'Have a friend among the commissioners settle it quietly.', hint: () => '−5 influence; their regard +6',
        effect: (s, c) => fx.join('A word over dinner, and the line on the map moves a mile in their favour', fx.influence(s, -5), paren(theirRegard(s, c, 6))) },
      { label: 'Stay out of a quarrel between two cities.', hint: () => 'Their regard −5', effect: (s, c) => dismissed(s, c, 5, 'They find another advocate, and do not forget.') },
    ],
  },
  {
    id: 'statue', title: 'A Statue',
    text: (_s, c) => `${envoysFrom(c)} have come to tell you that ${theirCity(c)} has voted you a gilded statue in its forum, "to its patron and saviour", and to ask, with some delicacy, who is to pay for the games at the dedication.`,
    answers: [
      { label: 'Accept, and pay for the dedication games.', hint: () => '−10,000 denarii; dignitas +5; their regard +8', blocked: (s) => short(s, 10_000),
        effect: (s, c) => fx.join('Three days of games, and your statue unveiled in the middle of them', fx.money(s, -10_000), fx.dignitas(s, 5), paren(theirRegard(s, c, 8))) },
      { label: 'Accept with thanks, and let them pay.', hint: () => 'Dignitas +3; their regard +2',
        effect: (s, c) => fx.join('The statue goes up; the games are short', fx.dignitas(s, 3), paren(theirRegard(s, c, 2))) },
      { label: 'Decline: statues of the living are for kings.', hint: () => 'Optimates +2; their regard −3',
        effect: (s, c) => fx.join(dismissed(s, c, 3, 'They put up an altar to Concord instead.'), fx.standing(s, 'optimates', 2)) },
    ],
  },
  {
    id: 'earthquake', title: 'News of an Earthquake', can: (_s, prov) => QUAKES.has(prov),
    text: (s, c) => `${envoysFrom(c)} come in mourning, with dust still in the folds of their cloaks. An earthquake in the night has thrown down half of ${theirCity(c)}: the theatre, the baths, whole streets of houses with the families asleep inside. They ask their patron to win them five years free of tribute from ${fathers(s)}, and whatever he can give himself.`,
    answers: [
      { label: 'Send money for the rebuilding.', hint: () => '−20,000 denarii; dignitas +4; their regard +15', blocked: (s) => short(s, 20_000),
        effect: (s, c) => fx.join('Your money rebuilds the baths first, because that is what they ask for', fx.money(s, -20_000), fx.dignitas(s, 4), paren(theirRegard(s, c, 15))) },
      { label: 'Win them five years\' remission in the Senate.', hint: () => '−10 influence; Silent Benches −2; their regard +12',
        effect: (s, c) => fx.join(`Five years free of tribute${s.year > 17 ? ', as Tiberius gave the twelve cities of Asia after the great earthquake' : ', and the Fathers grant it'}`, fx.influence(s, -10), fx.standing(s, 'moderates', -2), paren(theirRegard(s, c, 12))) },
      { label: 'Send your condolences, in a letter to be read to their council.', hint: () => 'Their regard −6', effect: (s, c) => dismissed(s, c, 6, 'The letter is read in a council house with no roof.') },
    ],
  },
];
const askOf = (c: Ctx): EmbassyAsk => EMBASSY_ASKS.find((a) => a.id === c.ask) ?? EMBASSY_ASKS[0];

/** The man who offered you a share: the one named when the scene was queued (an old save's scene: the governor). */
const culprit = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid ?? s.player.staffPost?.governorId ?? '')];
const isGovernor = (s: GameState, c: Ctx) => !!s.player.staffPost && culprit(s, c)?.id === s.player.staffPost.governorId;
/** What a corrupt man on a governor's staff is doing (staff_extortion): the governor's own ways, and a colleague's. */
const SCHEMES = [
  { gov: 'is stripping the province: "gifts" from every city, and grain bought at harvest and sold back to the starving at ten times its price', aide: 'sells exemptions from the levy, and takes a tenth of every contract for the army\'s grain' },
  { gov: 'is selling his verdicts: at his assizes the richer man wins, and the poorer man\'s advocate is told to sail home', aide: 'lends the cities the money for their tribute at four per cent a month, and sends soldiers to collect it' },
  { gov: 'quarters the troops on every city that will not pay to be spared them, and the cities are paying', aide: 'signs the governor\'s name to requisitions the governor never sees, and keeps the difference' },
  { gov: 'has found that every town in the province owes him a crown of gold for a victory he has yet to win, and has fixed the weight of each', aide: 'sits with the contractors when the tithe is measured, and the measure he brings holds a fifth more than it should' },
  { gov: 'admires things: statues, silver, painted panels. What he admires at dinner is packed and sent to his ship before breakfast', aide: 'has the province\'s ships and carts requisitioned for the army, and hires them back to their owners' },
  { gov: 'lets the tax-farmers collect what they please, and takes his part of whatever they please to collect', aide: 'draws pay and grain for two hundred men who are dead, discharged or were never born' },
  { gov: 'hears that a rich man has died, finds that the will was not made in proper form, and becomes his heir', aide: 'takes money from fathers to leave their sons off the list of recruits, and then writes the names in' },
];

// ————————————————— Events —————————————————
const mutinySpeech = (s: GameState) => fx.checkChance(s, 'oratory', 9);
const PROV_EVENTS: Record<string, EventDef> = {
  governor_arrival: {
    id: 'governor_arrival', image: '📜', title: (_s, c) => `Arrival in ${provName(String(c.province))}`,
    valid: (s) => !!s.player.command,
    text: (s, c) => {
      const ps = provState(s, String(c.province));
      const cmd = cmdOf(s);
      const staff = namesApart(s, (cmd?.staff ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p));
      return `You enter the province behind your lictors and are met by the leading men of ${(citiesIn(String(c.province), s.year) ?? MORE_CITIES[String(c.province)] ?? ['the province'])[0]}. The province is ${prosperityWord(ps.prosperity)} (prosperity ${Math.round(ps.prosperity)}), its unrest ${Math.round(ps.unrest)}, and the ${gripName(s)} ${Math.round(ps.publicani)}.${staff.length ? `\n\nYour legates: ${staff.join(', ')}.` : ''}\n\nEvery governor publishes an edict: the rules by which he will govern. Yours will set the tone of your year.`;
    },
    options: [
      { label: 'An edict friendly to the publicani.', labelFn: (s) => `An edict friendly to the ${s.year < -47 ? 'publicani' : taxFarmers(s)}.`, hint: () => 'Gifts each month; the knights love you; the province suffers', effect: (s) => { s.player.command!.edict = 'publicani'; return `The ${taxFarmers(s)} will find you accommodating.`; } },
      { label: 'An edict that protects the provincials.', hint: () => 'The province’s regard rises each month; the knights are cool', effect: (s) => { s.player.command!.edict = 'provincials'; return `Interest capped, local courts respected, the ${s.year < -47 ? 'publicani' : taxFarmers(s)} watched.`; } },
      { label: 'Copy your predecessor’s edict.', hint: () => 'No change', effect: (s) => { s.player.command!.edict = 'balanced'; return 'Continuity. Nobody is surprised.'; } },
    ],
  },
  prov_notable: {
    id: 'prov_notable', image: '🏺', title: (_s, c) => `A Gift from ${c.city}`,
    text: (_s, c) => (NOTABLES[Number(c.v ?? 0)] ?? NOTABLES[0]).replace('CITY', String(c.city)),
    valid: (s) => !!cmdOf(s),
    options: [
      { label: 'Accept the gift. And the friendship.', hint: () => '+25,000; extortion (repetundae) risk +5; the province\'s regard +2', effect: (s) => { s.player.repetundaeRisk += 5; return fx.join(fx.money(s, 25_000), paren(repOf(s, 2))); } },
      { label: 'Accept dinner, return the silver.', hint: () => 'Dignitas +2; province\'s regard +4', effect: (s) => fx.join(fx.dignitas(s, 2), paren(repOf(s, 4))) },
    ],
  },
  prov_bandits: {
    id: 'prov_bandits', image: '🗡', title: () => 'Brigands on the Roads',
    text: (_s, c) => `Bands of brigands are robbing travellers on the roads to ${c.city}. Merchants will not move without an escort.`,
    valid: (s) => !!cmdOf(s),
    options: [
      { label: 'Hunt them down.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', 6))}: the brigands are crucified (dignitas +4, unrest −8, province's regard +3); otherwise they melt into the hills (unrest +2)`, effect: (s) => fx.roll(s, fx.checkChance(s, 'martial', 6)) ? fx.join('The brigands are crucified along the road they robbed.', fx.dignitas(s, 4), paren(unrestOf(s, -8), repOf(s, 3))) : fx.join('They melt into the hills.', paren(unrestOf(s, 2))) },
      { label: 'Pay a local chief to police the roads.', hint: () => '−15,000', effect: (s) => fx.join(fx.money(s, -15_000), paren(unrestOf(s, -5))) },
      { label: 'Ignore it.', hint: () => 'Unrest +6; prosperity −3', effect: (s) => { const c = cmdOf(s); if (c) provState(s, c.province).prosperity -= 3; return paren(unrestOf(s, 6), 'prosperity −3'); } },
    ],
  },
  prov_famine: {
    id: 'prov_famine', image: '🌾', title: () => 'The Harvest Fails',
    text: (s, c) => at([
      `The rains failed. In ${c.city} grain costs four times its price, and mothers are selling children.`,
      `Rust has taken the wheat a month before the harvest. In ${c.city} the bakers have shut their doors, and the council has come to you in a body to say that there is grain in the province, and who is hiding it.`,
      `A second bad year. The country people are walking into ${c.city} with what they can carry and lying down in the porticoes, and the magistrates want to know what Rome means to do.`,
      `Locusts came over the hills on the Kalends and were gone by the Nones, and nothing green is left behind them. In ${c.city} men are already eating the seed corn.`,
    ], s.year),
    valid: (s) => !!cmdOf(s),
    options: [
      { label: 'Buy grain from your own purse.', hint: () => '−30,000 denarii; dignitas +4, the province\'s regard +10, unrest −8', blocked: (s) => (s.player.money < 30_000 ? 'Not enough money' : null), effect: (s) => fx.join(fx.money(s, -30_000), fx.dignitas(s, 4), paren(repOf(s, 10), unrestOf(s, -8))) },
      { label: 'Requisition what is left for the legions.', hint: () => 'Your army eats; the province starves', effect: (s) => { const c = cmdOf(s)!; if (c.campaign) c.campaign.supply = clamp(c.campaign.supply + 20, 0, 100); return paren(repOf(s, -8), unrestOf(s, 6), 'supply +20'); } },
      { label: 'Write to Rome for relief.', hint: () => 'Influence −5; unrest +2; Rome sends nothing', effect: (s) => fx.join(fx.influence(s, -5), 'Rome sends nothing; the letter is read and filed', paren(unrestOf(s, 2))) },
    ],
  },
  province_patron: {
    id: 'province_patron', image: '🏛', title: (_s, c) => `Patron of ${provName(String(c.province))}`,
    text: (_s, c) => `The cities of ${provName(String(c.province))} have voted you their patron in Rome, for what you were to them: their advocate before the Senate and the courts, now and for your heirs. Their embassies will come to your door, with gifts and favours to ask.`,
    options: [{ label: 'Accept the honour.', effect: (s) => fx.join(fx.dignitas(s, 15), fx.clients(s, 30)) }],
  },
  provincial_embassy: {
    id: 'provincial_embassy', image: '🏺', title: (_s, c) => `Envoys from ${provName(String(c.province))}: ${askOf(c).title}`,
    valid: (s, c) => !isPrinceps(s) && !!s.provinces?.[String(c.province)]?.patron && s.player.inRome && !yoursToRule(s, String(c.province)),
    text: (s, c) => askOf(c).text(s, c),
    options: [0, 1, 2].map((i): EventOption => ({
      label: EMBASSY_ASKS[0].answers[i].label, labelFn: (_s, c) => askOf(c).answers[i].label,
      hint: (s, c) => askOf(c).answers[i].hint(s, c), blocked: (s, c) => askOf(c).answers[i].blocked?.(s, c) ?? null,
      effect: (s, c) => askOf(c).answers[i].effect(s, c),
    })),
  },
  // the battle as a tribune or legate sees it: your piece of the line, against this enemy's way of war
  staff_battle: {
    id: 'staff_battle', image: '⚔',
    title: (s, c) => dayFor(s, c)?.title ?? (s.player.staffPost?.role === 'tribune' ? 'Your Cohorts in the Line' : 'You Command a Wing'),
    valid: (s, c) => !!s.player.staffPost && (!!c.fought || s.world.wars.some((w) => w.province === s.player.staffPost!.province)),
    text: (s, c) => {
      const sp = s.player.staffPost!;
      const g = s.people[sp.governorId];
      const war = s.world.wars.find((w) => w.province === sp.province) ?? { name: String(c.wn ?? 'the enemy') };
      const put = (t: string) => { const x = t.replace(/\bHE\b/g, g ? shortName(g) : 'the general').replace(/\bWAR\b/g, war.name).replace(/\bMINE\b/g, sp.role === 'tribune' ? 'two cohorts of the left' : 'the whole left wing'); return x.replace(/(^|[.!?]["”]? |\n\n)([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase()); };
      const day = dayFor(s, c), chief = day && chiefOf(s, day);
      if (day) return `${chief && g && chief.id !== g.id ? `${shortName(g)} has lent you to ${shortName(chief)} for the season. ` : ''}${put(day.text.replace(/\bHE\b/g, chief ? shortName(chief) : 'HE'))}`;
      if (c.walls) return put(told('', STAFF_SIEGE, 1 + Number(c.say ?? 0)));
      const kind = warFace(war.name);
      return `${put(told('', STAFF_FIELD, 1 + Number(c.say ?? 0)))} ${kind.deploy}\n\n${STAFF_CRISIS[Number(c.say ?? 0)] ?? `${kind.crisis.split('.')[0]}, and it is happening in front of you.`}`; // one line for each enemy came back in every battle (R904)
    },
    options: [
      { label: 'Counter-attack before it spreads.', labelFn: (s, c) => dayFor(s, c)?.go ?? 'Counter-attack before it spreads.', hint: (s) => `Martial check ${pct(staffOdds(s, 9))}: the day turns on you (dignitas +15, martial +1, the veteran trait, the war +6, the general's opinion +10); otherwise you are carried from the field (health −12, dignitas +3)`, effect: (s, c) => {
        const g = s.people[s.player.staffPost!.governorId];
        const war = s.world.wars.find((w) => w.province === s.player.staffPost!.province);
        if (fx.roll(s, staffOdds(s, 9))) { if (g) addOpinion(g, 10, 'You turned the battle for him'); if (war) war.progress += 6; return fx.join(dayLine(s, 'turned', c) ?? 'Your counter-attack catches them in the flank, and the line steadies, then goes forward.', fx.dignitas(s, 15), fx.improve(s, 'martial'), fx.addTrait(s, 'veteran'), '(the war +6)', noteFight(s, true)); }
        return fx.join(dayLine(s, 'thrown', c) ?? 'The counter-attack is thrown back; you are carried from the field.', fx.health(s, -12), fx.dignitas(s, 3), noteFight(s, false));
      } },
      { label: 'Close up and hold, as ordered.', labelFn: (s, c) => dayFor(s, c)?.hold ?? 'Close up and hold, as ordered.', hint: (s) => `Steady: ${pct(staffOdds(s, 6))} your men hold and he notices (dignitas +6, his opinion +4); otherwise a hard day, no more (dignitas +2, stress +4)`, effect: (s, c) => {
        const g = s.people[s.player.staffPost!.governorId];
        if (fx.roll(s, staffOdds(s, 6))) { if (g) addOpinion(g, 4, 'Your line held'); return fx.join(dayLine(s, 'held', c) ?? 'Your cohorts hold where others give way. The general marks it.', fx.dignitas(s, 6), noteFight(s, true)); }
        return fx.join(dayLine(s, 'long', c) ?? 'A long, bloody day of holding; nobody will remember it but you.', fx.dignitas(s, 2), fx.stress(s, 4), noteFight(s, false));
      } },
      { label: 'Send to the general for orders, and wait.', labelFn: (s, c) => dayFor(s, c)?.wait ?? 'Send to the general for orders, and wait.', hint: () => 'Safe: dignitas +1; he may think you timid (his opinion −3)', effect: (s) => { const g = s.people[s.player.staffPost!.governorId]; if (g) addOpinion(g, -3, 'You waited for orders'); return fx.join('By the time the orders come, the crisis has passed without you.', fx.dignitas(s, 1)); } },
    ],
  },
  staff_extortion: {
    id: 'staff_extortion', image: '💰', title: (s, c) => (isGovernor(s, c) ? 'The Governor’s Bargain' : 'A Colleague’s Bargain'),
    text: (s, c) => {
      const p = culprit(s, c)!;
      const gov = s.people[s.player.staffPost!.governorId];
      const scheme = at(SCHEMES, c.v);
      if (isGovernor(s, c)) return `${shortName(p)} ${scheme.gov}. He offers you a share, and your silence.`;
      return `${shortName(p)}, ${p.senator ? 'one of the legates' : 'a tribune'} on ${gov ? `${shortName(gov)}'s` : 'the governor\'s'} staff, ${scheme.aide}, behind the governor's back. He offers you a share, and your silence.`;
    },
    valid: (s, c) => !!s.player.staffPost && !!culprit(s, c)?.alive,
    options: [
      { label: 'Take your share.', hint: (s) => { const sp = s.player.staffPost; return `+${(sp ? Math.round(PROVINCES[sp.province].wealth * 4) : 0).toLocaleString()} denarii; his opinion +15; extortion (repetundae) risk +12`; },
        effect: (s, c) => { const sp = s.player.staffPost!; addOpinion(culprit(s, c)!, 15); s.player.repetundaeRisk += 12; return fx.money(s, Math.round(PROVINCES[sp.province].wealth * 4)); } },
      { label: 'Refuse, quietly.', hint: () => 'His opinion −8; dignitas +3', effect: (s, c) => { addOpinion(culprit(s, c)!, -8); return fx.dignitas(s, 3); } },
      { label: 'Refuse — and keep copies of his accounts.', hint: () => 'His opinion −3; prosecute him later with +25 evidence',
        effect: (s, c) => { const p = culprit(s, c)!; s.sflags.witnessAgainst = p.id; addOpinion(p, -3); return 'When he comes home, you will be ready. (His opinion −3; prosecuting him: +25 evidence)'; } },
    ],
  },
  extraordinary_offer: {
    id: 'extraordinary_offer', image: '🦅', title: () => 'An Extraordinary Command',
    text: (s, c) => { const w = s.world.wars.find((x) => x.id === String(c.war)); return `The war against ${w?.name ?? 'the enemy'} in ${w ? provName(w.province) : 'the provinces'} goes badly. A tribune proposes to the people that you be given a great command: six legions and imperium for three years, over the heads of the Senate's men. The Optimates are appalled.`; },
    valid: (s, c) => s.world.wars.some((x) => x.id === String(c.war)) && !s.player.command,
    options: [
      { label: 'Let the bill go to the people.', hint: (s) => `Passes ${pct(extraordinaryChance(s))}: six legions for three years, dignitas +25, Populares +8; if it fails, dignitas −10. Optimates −12 either way`, effect: (s, c) => {
        const w = s.world.wars.find((x) => x.id === String(c.war))!;
        fx.standing(s, 'optimates', -12);
        if (fx.roll(s, extraordinaryChance(s))) {
          const t = giveCommand(s, 'consul', w.province, { legions: 6, years: 3, extraordinary: true });
          const dig = fx.dignitas(s, 25);
          s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: the people gave ${shortName(player(s))} an extraordinary command against ${w.name}.`);
          return fx.join('The tribes vote it with a roar.', dig, fx.standing(s, 'populares', 8), t);
        }
        return fx.join('The bill fails: the Optimates bought enough tribes.', fx.dignitas(s, -10));
      } },
      { label: 'Decline: the Republic has its magistrates.', hint: () => 'Dignitas +8; Optimates +5', effect: (s) => fx.join(fx.dignitas(s, 8), fx.standing(s, 'optimates', 5)) },
    ],
  },
  imperial_legate_offer: {
    id: 'imperial_legate_offer', image: '🦅', title: (s) => (s.year < 284 ? 'Legate of the Princeps' : 'The Emperor Has a Province for You'),
    text: (s, c) => { const war = s.world.wars.find((w) => w.province === String(c.province)), bare = !unarmed(s) && !legionsFor(s, String(c.province), 3); return `${s.princepsId ? shortName(s.people[s.princepsId]) : 'The Princeps'} names you ${unarmed(s) || bare ? 'to' : 'his legate, pro praetore, to'} ${joinedToItaly(String(c.province), s.year) ? 'take command of the legions in northern Italy' : `govern ${provName(String(c.province))}${unarmed(s) || bare ? '' : ' and its legions'}`} in his name, for as long as he pleases.${bare ? ' There are no legions in it that would be yours.' : ''}${unarmed(s) ? ' The soldiers there answer to a man of their own, who was never in the Senate and does not expect to be asked to dinner.' : ''}${lateWest(s, String(c.province)) ? ` You would go as ${civilTitle(String(c.province), s.year)}. The last man asked twice to be let go.` : ''}${war && !unarmed(s) ? (bare ? ` There is war there against ${war.name}, and another man has the soldiers and the finishing of it.` : ` There is war there against ${war.name}, and he wants it finished.`) : ''}`; },
    valid: (s) => !s.player.command && s.era === 'principate' && !fieldBar(s) && !underCharge(s),
    options: [
      { label: 'Accept with gratitude.', hint: (s, c) => `${joinedToItaly(String(c.province), s.year) ? 'Command in northern Italy' : `Govern ${provName(String(c.province))}`} with ${legionWord(legionsFor(s, String(c.province), 3))} for two years; the Princeps' opinion +5`, effect: (s, c) => { if (s.princepsId) addOpinion(s.people[s.princepsId], 5); return giveCommand(s, 'consul', String(c.province), { legions: legionsFor(s, String(c.province), 3), years: 2, imperial: true }); } },
      { label: 'Plead your health and stay in Rome.', labelFn: (s) => (s.player.inRome ? 'Plead your health and stay in Rome.' : 'Plead your health, and stay where you are.'), hint: () => 'His opinion −5', effect: (s) => { if (s.princepsId) addOpinion(s.people[s.princepsId], -5); return 'He does not insist. He does not forget.'; } },
    ],
  },
  ambush: {
    id: 'ambush', image: '🌲', title: () => 'Ambush on the March',
    text: () => 'The column is strung out in a wooded valley when the war-cries start on both slopes.',
    valid: (s) => !!s.player.command?.war,
    options: [
      { label: 'Form square and fight it out.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', 7))}: the ambushers are cut to pieces (dignitas +5, loyalty +4); otherwise you fight clear with thinned ranks (strength −8 in every legion)`, effect: (s) => {
        const cmd = s.player.command!;
        if (fx.roll(s, fx.checkChance(s, 'martial', 7))) { cmd.loyalty = clamp(cmd.loyalty + 4, 0, 100); return fx.join('The ambushers are cut to pieces.', fx.dignitas(s, 5), '(loyalty +4)'); }
        for (const l of ensureRoster(s, cmd)) l.strength = clamp(l.strength - 8, 0, 100);
        return 'You fight clear, but the ranks are thinned. (Strength −8 in every legion)';
      } },
      { label: 'Abandon the baggage and run for open ground.', hint: () => 'Supply −25', effect: (s) => { const c = s.player.command!.campaign; if (c) c.supply = clamp(c.supply - 25, 0, 100); return '(Supply −25)'; } },
    ],
  },
  siege_storm: {
    id: 'siege_storm', image: '🏰', title: (_s, c) => `The Storm of ${String(c.town).replace(/^the /, '')}`,
    text: (s, c) => `The ladders lie in rows behind the bank. ${upper(String(c.town))} has its men on the wall. The works stand at ${Math.round(s.player.command?.campaign?.siege?.progress ?? 0)} of 100.`,
    valid: (s) => !!s.player.command?.campaign?.siege,
    options: [
      { label: 'Give the word.', hint: (s) => `${pct(stormOdds(s))}: the town is yours; otherwise the works −${STORM_WORKS}, every legion's strength −${STORM_MEN}, loyalty −6, dignitas −3`, effect: (s) => stormDone(s, fx.roll(s, stormOdds(s))) },
      { label: 'Call it off, and dig.', hint: () => 'Nothing is lost but the day', effect: () => 'The ladders are stacked again behind the bank.' },
    ],
  },
  town_falls: {
    id: 'town_falls', image: '🔥', title: (_s, c) => `${String(c.town).replace(/^the /, 'The ')} Falls`,
    text: (_s, c) => `Your men are inside ${c.town}. The defenders throw down their arms. The soldiers look to you: they have earned the sack, by the custom of war.`,
    valid: (s) => !!s.player.command?.campaign?.siege,
    options: [
      { label: 'Give the town to the soldiers.', hint: () => 'Plunder and loyalty', effect: (s) => endSiege(s, true) },
      { label: 'Spare it: Roman clemency.', hint: () => 'Dignitas and a quicker peace', effect: (s) => endSiege(s, false) },
    ],
  },
  army_murmurs: {
    id: 'army_murmurs', image: '🗣️', title: () => 'Murmuring in the Camp',
    valid: (s) => !!s.player.command,
    text: (s) => `Your tribunes bring word: the men are talking. The war is long, the pay is late, and some say the oath they swore binds them to ${imperialNames(s) ? 'Caesar' : 'the Republic'}, not to a general who leads them into country like this. Wills are being written in the tents. Nobody has refused an order yet.`,
    options: [
      { label: 'Call the centurions to a council and speak to them.', hint: (s) => `Oratory check ${Math.round(mutinySpeech(s) * 100)}%: loyalty +12. If the words fall flat: loyalty −5`,
        effect: (s) => { const cmd = s.player.command!; if (chance(s, mutinySpeech(s))) { cmd.loyalty = clamp(cmd.loyalty + 12, 0, 100); return 'You ask the centurions whether they think so little of their general, or of themselves. The senior centurion of the first cohort answers for all of them (loyalty +12)'; } cmd.loyalty = clamp(cmd.loyalty - 5, 0, 100); return 'They listen in silence and go back to their men no surer than before (loyalty −5)'; } },
      { label: 'A donative from your own purse.', hint: (s) => `−${((s.player.command?.legions ?? 2) * 5_000).toLocaleString()} denarii; loyalty +10`, blocked: (s) => (s.player.money < (s.player.command?.legions ?? 2) * 5_000 ? 'Not enough money' : null),
        effect: (s) => { const cmd = s.player.command!; cmd.loyalty = clamp(cmd.loyalty + 10, 0, 100); return fx.join('Silver goes round the cohorts. The talk in the tents changes', fx.money(s, -cmd.legions * 5_000), 'loyalty +10'); } },
      { label: 'Find the ringleaders and flog them before the legion.', hint: () => 'Loyalty −5; no mutiny for a year', effect: (s) => { const cmd = s.player.command!; cmd.loyalty = clamp(cmd.loyalty - 5, 0, 100); s.flags.mutinyQuiet = s.stats.monthsPlayed + 12; return 'Six men are flogged in front of the standards. The talk stops, at least where you can hear it (loyalty −5; quiet for a year)'; } },
    ],
  },
  mutiny: {
    id: 'mutiny', image: '🔥', title: () => 'Mutiny!',
    text: (s) => at([
      'Unpaid, hungry and sick of the war, the legions refuse to march. Centurions have been beaten; the standards are surrounded by shouting men.',
      'The trumpet sounds for the march and nobody moves. The men are sitting on their packs, line after line of them, looking at the ground. Then someone at the back begins to shout about pay, and it runs down the lines like fire.',
      'They have thrown a tribune off the rampart, and the camp has chosen its own leaders. A deputation of old soldiers is walking up the street to your tent, bareheaded, showing the crowd the scars on their arms and the holes in their boots.',
    ], s.year),
    valid: (s) => !!s.player.command,
    options: [
      { label: 'Pay them from your own purse.', hint: (s) => `−${((s.player.command?.legions ?? 2) * 15_000).toLocaleString()} denarii; loyalty +20`, blocked: (s) => (s.player.money < (s.player.command?.legions ?? 2) * 15_000 ? 'Not enough money' : null), effect: (s) => { const cmd = s.player.command!; cmd.loyalty = clamp(cmd.loyalty + 20, 0, 100); return fx.join('The chests are opened on the tribunal, and the men file past until dark', fx.money(s, -cmd.legions * 15_000), 'loyalty +20'); } },
      { label: 'Stand on the tribunal and shame them: "I will march with one legion alone."', hint: (s) => `Oratory check ${Math.round(mutinySpeech(s) * 100)}%: loyalty rises to at least 60 and dignitas +4. If they jeer you down: loyalty −10, stress +10`,
        effect: (s) => { const cmd = s.player.command!; if (chance(s, mutinySpeech(s))) { const was = cmd.loyalty; cmd.loyalty = Math.max(cmd.loyalty, 60); return fx.join('You name one legion as the only men in the army you still trust, and say you will march with them alone. By nightfall the others send their centurions to beg your pardon', fx.dignitas(s, 4), cmd.loyalty > was ? `loyalty +${Math.round(cmd.loyalty - was)}` : ''); } cmd.loyalty = clamp(cmd.loyalty - 10, 0, 100); return fx.join('They shout you down. You leave the tribunal with your lictors closing ranks around you', fx.stress(s, 10), 'loyalty −10'); } },
      { label: 'Decimate the worst legion.', hint: () => 'Loyalty rises to at least 45; the worst legion −10 strength; stress +8; Optimates +3, popularity −3: discipline restored by terror', effect: (s) => { const cmd = s.player.command!; cmd.loyalty = Math.max(cmd.loyalty, 45); const r = ensureRoster(s, cmd); r[0].strength = clamp(r[0].strength - 10, 0, 100); return fx.join('Every tenth man is clubbed to death by his comrades. The rest obey.', fx.stress(s, 8), fx.standing(s, 'optimates', 3), fx.popularity(s, -3)); } },
      { label: 'Give in to their demands.', hint: () => 'Loyalty +15; the campaign stalls; dignitas −10', effect: (s) => { const cmd = s.player.command!; cmd.loyalty = clamp(cmd.loyalty + 15, 0, 100); if (cmd.campaign) { cmd.campaign.advance = 0; cmd.campaign.siege = undefined; } return fx.join('You promise them what they ask, and they go back to their tents. Every man in the army knows who commands it now', fx.dignitas(s, -10), 'loyalty +15'); } },
    ],
  },
};
/** The tax-farmers' cases as they stood after the great contracts were gone: the customs-farmers of the early Empire, and
 *  then Caesar's own collectors, in the order of the case's variants (factionNames.ts taxFarmers). */
function taxTelling(s: GameState, v: CaseVariant, i: number): CaseVariant {
  const who = taxFarmers(s);
  if (who === 'tax-farmers') return v;
  const farm = who === 'customs-farmers';
  const men = farm ? 'customs-farmers' : 'collectors';
  const back = `Back the ${men}.`;
  const friends = farm ? 'their partners in Rome remember who let them' : 'their superiors remember who let them';
  if (i === 0) return { ...v, title: farm ? 'The Customs-Farmers and the Temple' : 'The Collectors and the Temple',
    text: (c) => `The ${farm ? 'men who farm the customs of the province' : 'collectors of the province\'s taxes'} have seized the sacred lands of a temple near ${c} for dues they say were never paid. The temple says that it was always exempt, and the priests have come to you in mourning.`,
    labels: [back, v.labels[1]], lines: [`The ${men} keep the temple lands, and ${friends}.`, v.lines[1]] };
  if (i === 1) return { ...v, title: farm ? 'The Customs-Farmers and the Fishermen' : 'The Collectors and the Fishermen',
    text: (c) => `The ${men} have begun to take a tenth of every catch from the fishermen of ${c}, which no one has taken before, and have seized their boats when they would not pay. The fishermen have brought you an old ruling, cut in bronze, that lets them alone.`,
    labels: [back, 'Uphold the ruling, and give back the boats.'], lines: [`The boats are sold at auction, and ${friends}.`, 'The boats go back to the harbour, and the bronze tablet back to its wall.'] };
  return { ...v, title: farm ? 'The Customs-Farmers at the Gate' : 'The Collectors at the Gate',
    text: (c) => `The ${men} have begun to take their dues a second time at the gates of ${c}, on goods that have paid already, and their men have beaten the city's own officers for objecting. The council has brought you the receipts.`,
    labels: [back, 'Uphold the city.'], lines: [`The men stay at the gates, and ${friends}.`, 'The men are sent away from the gates, and the council writes your name into its prayers.'] };
}
for (const c of CASES) {
  const tell = (s: GameState, ctx: Ctx): CaseVariant => (c.id === 'publicani' ? taxTelling(s, at(c.variants, ctx.v), Math.abs(Math.trunc(Number(ctx.v) || 0)) % c.variants.length) : at(c.variants, ctx.v));
  PROV_EVENTS[`case_${c.id}`] = {
    id: `case_${c.id}`, image: '⚖', title: (s, ctx) => tell(s, ctx).title,
    text: (s, ctx) => tell(s, ctx).text(String(ctx.city ?? 'the chief city'), s, ctx ?? {}),
    valid: (s) => !!cmdOf(s) && !onTheMarch(s),
    options: c.answers.map((a, i): EventOption => ({
      label: c.variants[0].labels[i], labelFn: (s, ctx) => toCaesar(s, tell(s, ctx).labels[i]),
      hint: (s, ctx) => a.hint(s, tell(s, ctx), ctx ?? {}), effect: (s, ctx) => a.effect(s, tell(s, ctx), ctx ?? {}),
    })),
  };
}

function endSiege(s: GameState, sack: boolean): string {
  const cmd = s.player.command!;
  const war = s.world.wars.find((w) => w.id === cmd.war);
  const town = cmd.campaign!.siege!.town;
  cmd.campaign!.siege = undefined;
  // a fallen stronghold is what lets a war be finished (military.ts monthlyWars)
  if (war) { war.progress += sack ? 30 : 40; war.stronghold = true; }
  for (const l of ensureRoster(s, cmd)) l.veterans = clamp(l.veterans + 5, 0, 100);
  s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(player(s))} took ${town}.`);
  if (sack) {
    cmd.loyalty = clamp(cmd.loyalty + 10, 0, 100);
    return fx.join(`${upper(town)} is sacked.`, fx.money(s, Math.round(PROVINCES[cmd.province].wealth * 6)), fx.dignitas(s, 8), 'legion loyalty +10', 'the war +30');
  }
  return fx.join(`${upper(town)} is spared, and other towns open their gates.`, fx.dignitas(s, 18), fx.standing(s, 'optimates', 2), '(war +40)');
}

PROV_EVENTS.winter_where = {
  id: 'winter_where', image: '❄️', title: () => 'Where the Legions Winter',
  valid: (s) => !!s.player.command,
  text: (s) => `The marching season is over. ${s.player.command!.legions} legion${s.player.command!.legions === 1 ? '' : 's'} must be housed until spring, and how a general houses his men is something the provincials, the soldiers and his enemies in Rome all watch.`,
  options: [
    { label: 'Billet them on the allied towns.', hint: () => 'Legions\' loyalty +5 (warm beds, local wine); the towns pay for it: extortion on your record +4,000 denarii, which a prosecutor can use',
      effect: (s) => { const c = s.player.command!; c.loyalty = clamp(c.loyalty + 5, 0, 100); c.extorted += 4_000; return 'The men sleep under roofs and eat the towns\' bread. The town councils send you polite letters that are not polite (loyalty +5; extortion +4,000 denarii)'; } },
    { label: 'Build a hard camp and drill them all winter.', hint: () => 'Every legion\'s experience +5; loyalty −3, for soldiers hate digging in the snow',
      effect: (s) => { const c = s.player.command!; for (const l of ensureRoster(s, c)) l.veterans = clamp(l.veterans + 5, 0, 100); c.loyalty = clamp(c.loyalty - 3, 0, 100); return 'Ditches, ramparts, route marches in the sleet. By spring they move like one animal, and curse your name with affection (experience +5; loyalty −3)'; } },
    { label: 'Leave a legate in command and go south to meet your friends from Rome.', hint: () => 'Influence +6; dignitas +2; loyalty −2, for the men notice an absent general',
      effect: (s) => { const c = s.player.command!; c.loyalty = clamp(c.loyalty - 2, 0, 100); return fx.join('At a town on the edge of your province you hold court all winter: senators come north to dine with you, and leave with understandings', fx.influence(s, 6), fx.dignitas(s, 2), 'loyalty −2'); } },
  ],
};
Object.assign(EVENTS, PROV_EVENTS);

export { governorOf };
