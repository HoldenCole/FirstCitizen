// The world beyond the frontier, alive. Each January the powers move: a king dies and his heir takes the throne (and
// does not owe you his father's friendship), every court drifts back towards its footing with Rome, the strong grow
// stronger and the broken weaker, and a power that hates Rome and borders one of its provinces may cross the frontier
// (the frontiers dial on the new-game screen moves how often). The news of the world is heard in its year
// (data/foreignNews.ts). Envoys come to Rome, where a senator may speak for them, against them, or take their gifts;
// and the courts remember the Roman who led legions against them, or governed in peace beside them.
// Wars between two foreign powers, and an ally begging Rome's help against a neighbour, are engine/foreignWars.ts.
import { darkTime } from './malaTempora';
import { namesHold } from './historyNames';
import type { Exterus, Faction, ForeignPower, GameState, LogEntry, Person, War } from './types';
import { EVENTS, fitting, openingText, rollOpening, type EventDef, type Opening } from './events';
import { bordersIn, civicPower, footingIn, POWER_DEFS, powerExists, rulerIn, seatIn, strengthIn, type PowerDef } from '../data/powers';
import { asSeated } from './fastiPassed';
import { FOREIGN_NEWS, reignsNow, type ForeignNews } from '../data/foreignNews';
import { beatDue, warOpen } from './histwars';
import { STANCE_TARGET, atWarWithRome, attitudeWord, foreignOf, foreignView, powersNow, regardWord, rulerNow } from './foreignState';
import { ruleScale } from './rules';
import { PROVINCES, enemiesFor, provinceNameIn, type ProvinceDef } from '../data/world';
import { provinceActive } from './provstate';
import { chance, clamp, gauss, pick, randInt } from './rng';
import { addOpinion, hasHeld, isPrinceps, log, newId, player, sgn, shortName, yearLabel } from './util';
import { reigningPrinceps } from './court';
import { caesarInRome, LATE_COURT, REGARD } from './convivaCaesar';
import { isAmicus } from './amicusCaesaris';
import { factionName, imperialNames, taxFarmers } from './factionNames';
import * as fx from './effects';
import { VISITS } from './romeVisitors';
import { REGII } from './regii';
import { hostNames, plainOf } from './hospites';
import { FIRST_CONTACT, knownToRome, metRome } from '../data/firstContact';
import { peaceWith } from '../data/peaces';
import { retell } from '../data/histwars';
import { RIVALRIES } from '../data/rivalries';
import { exteriOf, exterus, isHouseFriend, knowExterus, plainName, recordsNamed } from './exteri';
import { paxHolds } from './paxSenatus';
import { bornOf, diesOf } from './senectus';
import { awayInYear, caesarAway as onTheRoad } from '../data/itinera';
import { actsAsHistory, caesarsWar, heirsHistory, ruler } from './timeline';
import { fastiOnRails } from './fasti';
import { accessionRegard } from './regisMors'; // what a new reign does to the court's regard for your house (R462)
import { caesarAbroad as roadWhere, onCaesarsRoad } from './comitatus';
import { regardNote, tongueRegard } from './linguae'; // envoys answered in their own tongue (R472)
// last: by now './court' above has loaded battle.ts, which cannot import this module itself (a cycle through actions.ts)
import { campTerms } from './battle';

/** Rome fights at most this many wars at once before a hostile power will cross the frontier as well. */
export const MAX_WARS = 5;
/** A month's chance that some power's envoys come to Rome: about one embassy in two years. */
export const ENVOY_CHANCE = 1 / 24;
/** What a senator's words do at a foreign court (attitude to Rome, regard for him), and what its gifts cost him. */
export const ENVOY = { att: 10, forYou: 15, againstYou: -15, giftYou: 20, giftRisk: 10, defiance: 2, rival: 5 } as const;

const absMonth = (s: GameState): number => s.year * 12 + s.month;
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** 'Parthians' from 'the Parthians' */
const stem = (people: string): string => people.replace(/^the /, '');
/** 'Parthian' from 'the Parthians' */
const adjOf = (people: string): string => stem(people).replace(/s$/, '');
const escape = (t: string): string => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The power stands this year and has not been absorbed or broken. */
const stands = (s: GameState, def: PowerDef): boolean => powerExists(def, s.year) && !s.foreign?.[def.id]?.gone;
const queenly = (title: string): string => title.replace(/King/g, 'Queen').replace(/king/g, 'queen');

/** The ruler's title this year ('King of Kings'; a queen reigning in her own right is a queen). */
function titleOf(s: GameState, def: PowerDef): string {
  const r = rulerIn(def, s.year, s.month);
  const mine = !!r && r.name === rulerNow(s, def.id);
  const title = (mine && r.title) || def.title;
  return mine && r.queen ? queenly(title) : title;
}

/** 'Juba of Numidia', or 'the Germans' for a people with no single ruler this year. */
function sender(s: GameState, def: PowerDef): string {
  const r = rulerNow(s, def.id);
  // a Greek city or league sends its envoys in its people's name, not its year's general's (R471)
  return r && !civicPower(def) ? `${r} of ${def.name}` : def.people;
}

/** The same envoys at the year's end: a king who has died since he sent them, or whose kingdom is a province now, is not named. */
function senderNow(s: GameState, who: string): string {
  const def = Object.values(POWER_DEFS).find((d) => d.rulers.some((r) => `${r.name} of ${d.name}` === who));
  return def && (rulerNow(s, def.id) !== who.slice(0, -` of ${def.name}`.length) || !powersNow(s).some((d) => d.id === def.id)) ? def.people : who;
}

/** Is Rome fighting the power: a war under its name, or a great war of history fought against it (Jugurtha, Carrhae)? */
function fighting(s: GameState, def: PowerDef): boolean {
  const words = [def.name, stem(def.people), adjOf(def.people)];
  return s.world.wars.some((w) => (!!def.warName && w.name === def.warName) || (!!w.hist && words.some((x) => w.name.includes(x))));
}

/** The Roman provinces the power borders that stand this year. */
const romanNeighbours = (s: GameState, def: PowerDef): ProvinceDef[] => bordersIn(def, s.year).map((id) => PROVINCES[id]).filter((p): p is ProvinceDef => !!p && provinceActive(s, p));

/** Change a power's attitude or might, within its bounds; returns the change that really happened. */
function bump(f: ForeignPower, k: 'attitude' | 'might', d: number): number {
  const before = f[k];
  f[k] = clamp(Math.round(before + d), k === 'attitude' ? -100 : 0, 100);
  return f[k] - before;
}
/** Change the court's regard for you (unknown counts as 0 the first time); returns the change that really happened. */
function bumpYou(f: ForeignPower, d: number): number {
  const before = f.you ?? 0;
  f.you = clamp(Math.round(before + d), -100, 100);
  return f.you - before;
}
/** "their attitude to Rome +10", or that it can move no further when it is already at its limit. */
function said(what: string, real: number, asked: number): string {
  if (real === 0 && asked !== 0) return `${what} can ${asked > 0 ? 'rise no higher' : 'fall no lower'}`;
  return `${what} ${sgn(real)}`;
}

// ————— the year's turn —————

function successionLine(s: GameState, def: PowerDef, name: string): string {
  const title = titleOf(s, def);
  // a king who comes back (Ptolemy XII, restored by Gabinius in 55 BC after Berenice's three years; Demetrius II home from
  // his Parthian captivity) is restored, not new; a namesake a lifetime later (Cotys, Arsaces) is a new man
  const back = def.rulers.some((r) => r.name === name && r.to < s.year && s.year - r.to <= 20);
  if (def.kind === 'tribes') return back ? `Among ${def.people}, ${name} leads again as ${title}.` : `Among ${def.people}, ${name} now leads as ${title}.`;
  // a kingdom named for its people ('the Nabataeans') is "among" them, not "in" them
  const where = def.name === def.people ? `Among ${def.people}` : `In ${def.name}`;
  const verb = def.kind === 'city' || def.kind === 'league' ? 'rules' : 'reigns';
  // a city's or a league's magistrate of the year leads it, and a man elected again leads it once more (R471)
  if (civicPower(def)) return back ? `${where}, ${name} now leads as ${title} once more.` : `${where}, ${name} now leads as ${title}.`;
  return back ? `${where}, ${name} is restored, and ${verb} again as ${title}.` : `${where}, ${name} now ${verb} as ${title}.`;
}

export function goneLine(def: PowerDef): string {
  const last = def.rulers[def.rulers.length - 1];
  const lastOne = last && def.to !== undefined && last.to >= def.to - 1 ? last : undefined;
  if (def.kind === 'kingdom' || def.kind === 'empire') {
    const what = def.kind === 'empire' ? 'an empire' : 'a kingdom';
    const title = lastOne ? (lastOne.queen ? queenly(lastOne.title ?? def.title) : lastOne.title ?? def.title) : def.title;
    // a kingdom named for its people ('the Nabataeans') has no king of its own any longer; a named one is a kingdom no longer
    if (def.name === def.people) {
      return lastOne
        ? `${cap(def.people)} have no ${def.title} of their own any longer: ${lastOne.name} was the last to reign over them as ${title}, and their lands obey other masters now.`
        : `${cap(def.people)} have no ${def.title} of their own any longer: the house of their kings has fallen, and their lands obey other masters.`;
    }
    return lastOne
      ? `${cap(def.name)} is ${what} no longer: ${lastOne.name} was the last to reign there as ${title}, and its lands obey other masters now.`
      : `${cap(def.name)} is ${what} no longer: the house of its kings has fallen, and its lands obey other masters.`;
  }
  if (def.kind === 'tribes') return `${cap(def.people)} are a free people no longer: their chiefs are dead or bound, and their lands obey other masters.`;
  if (def.kind === 'city') return `${cap(def.name)} stands no longer as a power of its own: its walls are down, or its gates are open to a master.`;
  return `${cap(def.name)} holds together no longer: its cities go their own ways, or Rome's.`;
}

/** A new power's rise is told only once Rome knows it (R461: Commagene stood a century before Rome dealt with it, and
 *  Persia six years), and not in the year Rome first meets it, when the line telling the meeting stands in for it
 *  (Armenia's kings went over to Rome in the year they made themselves kings: Strabo 11.14.5, 11.14.15). */
function riseTold(s: GameState, def: PowerDef): boolean {
  return knownToRome(s, def.id) && FIRST_CONTACT[def.id]?.year !== s.year;
}

function riseLine(s: GameState, def: PowerDef): string {
  const r = rulerNow(s, def.id);
  if (def.kind === 'tribes') return `A new name is heard beyond the frontier: ${def.people}${r ? `, led by ${r}` : ''}.`;
  return `News from beyond the frontier: ${def.name} stands as a power of its own${r ? `, under ${r}, its ${titleOf(s, def)}` : ''}.`;
}

/** The year's turn for every power (January): ends, successions, the drift of attitude and might, a quiet border's
 *  goodwill towards its Roman governor, and then the raids that become wars. A power's end waits for the great war
 *  fought against it while that still burns (Dacia is not "a kingdom no longer" before Sarmizegetusa falls), and for a
 *  dated line telling its end that waits on a war's beat; the January after, it is told. */
export function foreignYearly(s: GameState): void {
  s.foreign ??= {};
  const cmd = s.player.command;
  for (const def of Object.values(POWER_DEFS)) {
    const rec = s.foreign[def.id];
    if (!powerExists(def, s.year)) {
      if (rec && !rec.gone && def.to !== undefined && s.year > def.to) {
        if (warOpen(s, def.id) || FOREIGN_NEWS.some((n) => n.power === def.id && n.ends && s.flags[`fnWait_${n.id}`] !== undefined)) continue;
        rec.gone = true;
        // a dated line that told the end already (Nicomedes' will, the fall of Palmyra) is enough; and Rome hears nothing
        // of the end of a power it never knew (R461)
        if (!FOREIGN_NEWS.some((n) => n.power === def.id && n.ends && s.flags[newsKey(n)] !== undefined) && knownToRome(s, def.id)) log(s, goneLine(def), 'world');
      }
      continue;
    }
    if (rec?.gone) continue;
    const f = foreignOf(s, def.id);
    const now = rulerNow(s, def.id);
    if (!rec) {
      f.rulerSeen = now;
      if (s.year - def.from <= 1 && !FOREIGN_NEWS.some((n) => n.power === def.id && n.year === s.year) && riseTold(s, def)) log(s, riseLine(s, def), 'world');
    }
    const footing = STANCE_TARGET[footingIn(def, s.year)];
    const target = fighting(s, def) ? Math.min(footing, STANCE_TARGET.hostile) : footing;
    f.attitude = clamp(Math.round(f.attitude + (target - f.attitude) / 4 + gauss(s) * 4), -100, 100);
    f.might = clamp(Math.round(f.might + (strengthIn(def, s.year) - f.might) / 3 + gauss(s) * 2), 0, 100);
    // a Roman who governs next door and keeps the peace is known, and liked a little, at their court
    if (cmd && bordersIn(def, s.year).includes(cmd.province) && !s.world.wars.some((w) => w.province === cmd.province && w.name === def.warName)) bumpYou(f, 3);
  }
  frontierRaids(s);
}

/** A new ruler is told in the month his house's dated news has all been heard: the old king's death first, then the
 *  heir (the deaths in data/foreignNews.ts fall in their own months, the successions in data/powers*.ts by the year). */
/** This month's line that has already told a new king's accession (kings.ts: "... reigns no longer. Eumenes II holds
 *  his throne"), if any: the entries of this month are the last in the log. */
function toldThisMonth(s: GameState, now: string): LogEntry | undefined {
  for (let i = s.log.length - 1; i >= 0; i--) {
    const e = s.log[i];
    if (e.year !== s.year || e.month !== s.month) return undefined;
    if (e.text.includes(now) && /holds his throne|reigns no longer|It has chosen/.test(e.text)) return e;
  }
  return undefined;
}

export function successions(s: GameState): void {
  for (const def of Object.values(POWER_DEFS)) {
    const f = s.foreign?.[def.id];
    if (!f || f.gone || !powerExists(def, s.year)) continue;
    const now = rulerNow(s, def.id);
    if (!now || now === f.rulerSeen) continue;
    // a court Rome has not met: its kings come and go unheard in Rome (no "In Parthia, Arsaces II now reigns" in 217 BC)
    if (!metRome(s, def.id)) { f.rulerSeen = now; continue; }
    // wait for news still to come this year (a line whose month is past and still untold cannot be told: its man is dead)
    if (FOREIGN_NEWS.some((n) => n.power === def.id && n.year === s.year && newsMonth(n) > s.month && s.flags[newsKey(n)] === undefined)) continue;
    let line = successionLine(s, def, now);
    const before = f.you ?? 0;
    // a new king your house knows himself (the prince it raised, its guest-friend: engine/exteri.ts) owes it his own
    // friendship, not the last reign's: his court's regard is not halved (regii.ts has told what he remembers)
    const known = !!exterus(s, def.id, now) || isHouseFriend(s, def.id, now);
    // the end of your client king's reign (kings.ts endedReign) or your friend's letter (abroad.ts) has told the new
    // reign this month: what it does to the court's regard joins that line
    const told = toldThisMonth(s, now);
    // half the court's regard (above 20) goes with the old reign; a quarter with a guest-friend at court to speak for your
    // house; none for an heir won over before the old king died, or a king your house helped in his exile, and the line
    // says why (engine/regisMors.ts, R462)
    const r = accessionRegard(s, def, now, f.rulerSeen, before, known);
    if (r) {
      f.you = r.you;
      if (told) told.text += ` ${r.told}`;
      else line += ` ${r.line}`;
    }
    f.rulerSeen = now;
    if (!told) log(s, line, 'world');
  }
}

// ————— raids that become wars —————

/** The Roman provinces the power could raid now: its own neighbours, at peace, where its warriors are a danger this year. */
export function raidTargets(s: GameState, def: PowerDef): ProvinceDef[] {
  const name = def.warName;
  if (!name) return [];
  return romanNeighbours(s, def).filter((p) => !s.world.wars.some((w) => w.province === p.id) && enemiesFor(p, s.year).includes(name));
}

/** A hostile power's chance this year to cross into a Roman province it borders (0 when it would not or could not):
 *  8% at attitude −60 and might 55, more as it hates and grows, times the frontiers dial; at most 50%. 0 while a dated
 *  peace holds with it (data/peaces.ts), however it feels: the hints that read this (raidNote) say nothing then. */
export function raidChance(s: GameState, id: string, attitude?: number): number {
  const def = POWER_DEFS[id];
  const f = foreignView(s, id);
  const att = attitude ?? f?.attitude ?? 0;
  // a people Rome has not met yet (data/firstContact.ts) does not cross its frontier: the first meeting comes first
  // while history runs on its rails the frontier wars are the ones it records (data/historyLock.ts PROVINCE_WARS under the
  // Republic, data/limesRecord.ts under the emperors): no people makes one of its own (R541)
  if (!def || !f || fastiOnRails(s) || att > -35 || peaceWith(s, id) || !metRome(s, id) || !stands(s, def) || fighting(s, def) || s.world.wars.length >= MAX_WARS || !raidTargets(s, def).length) return 0;
  return Math.min(0.5, 0.08 * (-att / 60) * (f.might / 55) * ruleScale(s, 'frontiers'));
}
/** For a hint: how a change in the power's attitude moves its chance to cross the frontier next January ('' if none). */
function raidNote(s: GameState, id: string, d: number): string {
  const f = foreignView(s, id);
  if (!f) return '';
  const now = raidChance(s, id), then = raidChance(s, id, clamp(f.attitude + d, -100, 100));
  return now || then ? `their chance to cross the frontier next January ${Math.round(now * 100)}% → ${Math.round(then * 100)}%` : '';
}

function frontierRaids(s: GameState): void {
  for (const def of powersNow(s)) {
    if (s.world.wars.length >= MAX_WARS) return;
    const p = raidChance(s, def.id);
    if (p <= 0 || !chance(s, p)) continue;
    const prov = pick(s, raidTargets(s, def));
    const f = foreignOf(s, def.id);
    // under the emperors only the record's wars are grave (data/limesRecord.ts names 17): a raid is at most serious (R513, on R500's hook)
    const imperial = s.year >= -27 && (s.era === 'principate' || (s.era === 'civil_war' && s.sflags.cwFromPrincipate === '1'));
    const severity = f.might >= 70 && !imperial ? 3 : f.might >= 45 ? 2 : 1;
    const war: War = {
      id: newId(s, 'w'), name: def.warName!, province: prov.id, enemyStrength: clamp(Math.round(25 + f.might * 0.7 + randInt(s, -5, 5)), 20, 95),
      startedYear: s.year, progress: 0, severity,
    };
    s.world.wars.push(war);
    track(s, def, war);
    const r = rulerNow(s, def.id);
    log(s, `WAR: ${def.people}${r ? ` under ${r}` : ''} cross into ${provinceNameIn(prov.id, s.year)}!${severity === 3 ? ` A grave threat to ${imperialNames(s) ? 'the Empire' : 'the Republic'}.` : ''}`, 'war');
    s.world.stability = clamp(s.world.stability - severity * 2, 0, 100);
  }
}

// ————— a war under a power's name: its start (your name abroad) and its end (peace) —————

/** A war under the power's name, followed until it ends: sflags fw_<id> = "war id|province", flags fw_<id> = its last
 *  progress (to tell a Roman victory from a defeat once the war is gone). */
function track(s: GameState, def: PowerDef, war: War): void {
  s.sflags[`fw_${def.id}`] = `${war.id}|${war.province}|${war.severity}`;
  s.flags[`fw_${def.id}`] = Math.round(war.progress);
}

/** The Roman who commands against them: once a war, their regard for him falls by 15. */
function yourNameAbroad(s: GameState, def: PowerDef, war: War): void {
  const cmd = s.player.command;
  const key = `fwy_${def.id}`;
  if (!cmd || cmd.province !== war.province || s.sflags[key] === war.id) return;
  s.sflags[key] = war.id;
  const d = bumpYou(foreignOf(s, def.id), -15);
  log(s, `${cap(def.people)} learn the name of the Roman who leads the legions against them (${said('their regard for you', d, -15)}).`, 'war');
}

function makePeace(s: GameState, def: PowerDef, prov: string, won: boolean, mine: boolean, terms = false): void {
  const f = foreignOf(s, def.id);
  const where = provinceNameIn(prov, s.year);
  const a = bump(f, 'attitude', 15);
  const m = bump(f, 'might', won ? -10 : 5);
  // the war you commanded has told its own end (your victory, their envoys): only what it did to them is new
  if (mine) {
    log(s, won
      ? terms ? `Beaten in ${where}, ${def.people} send their chief men to your tent to ask for terms (${said('their attitude to Rome', a, 15)}, ${said('their might', m, -10)}).`
        : `Beaten in ${where}, ${def.people} keep the peace you gave them (${said('their attitude to Rome', a, 15)}, ${said('their might', m, -10)}).`
      : `${cap(def.people)} go home from ${where} as victors, and every court beyond the frontier hears of it (${said('their attitude to Rome', a, 15)}, ${said('their might', m, 5)}).`, 'war');
    return;
  }
  // the war's one telling: its old name (military.ts leaves the end to this line) and the people who make the peace
  const wn = def.warName ?? def.people;
  const nums = `(${said('their attitude to Rome', a, 15)}, ${said('their might', m, won ? -10 : 5)})`;
  const lines = won
    ? [`PEACE: the war against ${wn} in ${where} ends in Roman victory, and ${def.people} send envoys to sue for peace ${nums}.`,
      `PEACE: beaten in ${where}, ${def.people} send envoys with gifts and hostages, and the war against ${wn} is over ${nums}.`,
      `PEACE: after a hard season in ${where}, ${def.people} ask for terms; the war against ${wn} ends in Roman victory ${nums}.`]
    : [`DISASTER: Roman arms are defeated by ${wn} in ${where}, and ${def.people} make peace as victors; their envoys do not bow ${nums}.`,
      `DISASTER: the war against ${wn} in ${where} is lost. ${cap(def.people)} dictate the peace, and every court beyond the frontier hears of it ${nums}.`];
  log(s, pick(s, lines), won ? 'war' : 'bad');
}

function watchWars(s: GameState): void {
  const held = new Set(Object.values(POWER_DEFS).map((d) => s.sflags[`fw_${d.id}`]?.split('|')[0]).filter(Boolean));
  for (const def of Object.values(POWER_DEFS)) {
    if (!def.warName) continue;
    const key = `fw_${def.id}`;
    const mark = s.sflags[key];
    if (mark) {
      const [wid, prov, sev] = mark.split('|');
      const war = s.world.wars.find((w) => w.id === wid);
      if (war && !war.hist) {
        s.flags[key] = Math.round(war.progress);
        yourNameAbroad(s, def, war);
        continue;
      }
      const won = (s.flags[key] ?? 0) >= 0;
      delete s.sflags[key];
      delete s.flags[key];
      // a great war of history has taken it over (it tells its own end)
      if (war) continue;
      // yours if you led against them and still command there: military.ts told your victory or defeat itself
      const mine = s.sflags[`fwy_${def.id}`] === wid && s.player.command?.province === prov;
      if (stands(s, def)) {
        // beaten by your own legions, they send to your tent for terms (a scene, when your month has room for one)
        const terms = mine && won && s.pending.length <= 1;
        makePeace(s, def, prov, won, mine, terms);
        if (terms) queueTerms(s, def, prov, Number(sev) || 1);
      }
      else if (!mine) log(s, won ? `The war against ${def.warName} in ${provinceNameIn(prov, s.year)} ends in Roman victory.` : `DISASTER: Roman arms are defeated by ${def.warName} in ${provinceNameIn(prov, s.year)}.`, won ? 'war' : 'bad');
      continue;
    }
    if (!stands(s, def)) continue;
    const war = s.world.wars.find((w) => w.name === def.warName && !w.hist && !held.has(w.id));
    if (!war) continue;
    track(s, def, war);
    held.add(war.id);
    yourNameAbroad(s, def, war);
  }
  // a great war of history fought against a power (Jugurtha, Carrhae) tells its own end, but its court learns the name
  // of the Roman who commands against it all the same
  const cmd = s.player.command;
  if (!cmd) return;
  for (const war of s.world.wars) {
    if (!war.hist || war.province !== cmd.province) continue;
    const def = powersNow(s).find((d) => [d.name, stem(d.people), adjOf(d.people)].some((x) => war.name.includes(x)));
    if (def) yourNameAbroad(s, def, war);
  }
}

// ————— the news of the world —————

const newsKey = (n: ForeignNews): string => `fn_${n.id}`;
/** The month a line is heard: its own, or one fixed by its id. */
export function newsMonth(n: ForeignNews): number {
  if (n.month !== undefined) return n.month;
  let h = 0;
  for (let i = 0; i < n.id.length; i++) h = (h * 31 + n.id.charCodeAt(i)) >>> 0;
  return h % 12;
}

/** A line that tells a battle of a war between two powers (`war`, Round 452) whose war is not being fought: the wars
 *  beyond the frontier have been run this year or last (flags fwYear, engine/foreignWars.ts), and that quarrel has no
 *  war now and made no peace this year. A game that has not run them yet (a fresh start) tells the line as dated. */
function warAbsent(s: GameState, n: ForeignNews): boolean {
  if (!n.war) return false;
  const y = s.flags.fwYear;
  if (y !== s.year && y !== s.year - 1) return false;
  return !(s.foreignWars ?? []).some((w) => w.id === n.war) && s.flags[`fwRest_${n.war}`] !== s.year;
}

/** The world's dated news, each line in its month while its power stands. A line that follows a great war's beat
 *  (`after`) waits for it while the war burns (flags fnWait_<id> = the year it fell due), and is told unchanged in the
 *  month the beat comes, unless its premise has gone by then; a war that ends without that beat takes the line with it.
 *  A line that tells a battle of a war between two powers waits while that war is not being fought (warAbsent). */
function worldNews(s: GameState): void {
  for (const n of FOREIGN_NEWS) {
    const key = newsKey(n), wait = `fnWait_${n.id}`;
    if (s.flags[key] !== undefined) continue;
    const held = s.flags[wait] !== undefined;
    if (!held && (n.year !== s.year || s.month < newsMonth(n))) continue;
    const def = POWER_DEFS[n.power];
    if (!def) continue;
    // a held line fell due while its power stood: now only its fall, once the game has marked it, stops the line
    const ok = (held ? !s.foreign?.[def.id]?.gone : stands(s, def))
      && (!n.needs || (Object.values(s.people).some((p) => p.alive && p.hist === n.needs) && actsAsHistory(s, n.needs)))
      && !(n.caesarsWar && !caesarsWar(s))
      && !(n.heirs && !heirsHistory(s))
      && reignsNow(s, n) // news of a reigning man's fate (Valerian at Edessa) only while he reigns
      && !(n.notPrinceps && s.princepsId === s.playerId)
      // a line in which Caesar acts needs a Caesar: none while the Republic stands, nor before Augustus' settlement (R526)
      && !(n.notPrinceps && (!ruler(s) || s.year < -27))
      && namesHold(s, n.text) // the men and the battles it names are as history had them here (R542)
      && !warAbsent(s, n) // no battle of a war that is not being fought (Round 452)
      && !(n.notIn && s.player.command?.province === n.notIn); // nor another man's fate as governor of your own province
    if (!ok) { if (held) delete s.flags[wait]; continue; }
    const beat = beatDue(s, n.after);
    if (beat === 'wait') { s.flags[wait] ??= s.year; continue; }
    delete s.flags[wait];
    if (beat === 'never') continue;
    s.flags[key] = s.year;
    const f = foreignOf(s, def.id);
    if (n.attitude) bump(f, 'attitude', n.attitude);
    if (n.might) bump(f, 'might', n.might);
    // what Rome knew of it, filed by whether Rome was a party (R461)
    const text = asSeated(s, newsText(s, n) ?? '', true); // the commander there is, not one passed over (R545d)
    if (text && !(LIVED[n.id] ?? []).some((k) => s.flags[k])) log(s, text, newsKind(s, n));
  }
}

/** Days a man may have lived himself: the news of them is not told to him again (engine/syracusae.ts, antiochiaCapta.ts; the
 *  men of Cannae have Archimedes in engine/cannenses.ts). R543b. */
const LIVED: Record<string, string[]> = { syracuse_falls: ['hgx_syracuse', 'cd_archimedes'], antioch_sacked: ['hgx_antioch'] };

/** The log kind a dated line is filed under (R461): Rome's own war is war news; every other line, the wars of kings
 *  among themselves included (Panium, Babylon taken, Pharasmanes in Armenia), is world news, which the World tab's
 *  strip of the year's news shows. A war line with no party set is Rome's while Rome is at war with its power. */
export function newsKind(s: GameState, n: ForeignNews): 'war' | 'world' {
  if (n.kind !== 'war') return 'world';
  const party = n.party ?? (atWarWithRome(s, n.power) ? 'rome' : 'kings');
  return party === 'rome' ? 'war' : 'world';
}

/** A dated line as Rome hears it now (R461): as written once Rome knows every power it tells of (data/firstContact.ts
 *  knownToRome), as its rumour while it does not (the Parthians who took Babylon in 141 BC were a people of horsemen
 *  whose name Rome hardly knew), and not at all ('') when it has none. A line that tells Rome's first meeting with its
 *  power is told as written. Pure. */
export function newsText(s: GameState, n: ForeignNews): string {
  // a day of a dated great war the line names, as it went in this game (Round 495; data/histwars.ts retell)
  const text = retell(s, n.text, n.retold) ?? n.text;
  if (FIRST_CONTACT[n.power]?.told?.includes(n.id)) return text;
  if ([n.power, ...(n.also ?? [])].every((id) => knownToRome(s, id))) return text;
  return n.rumour ?? '';
}

// ————— envoys at Rome —————

export type EnvoyKind = 'friendship' | 'complaint' | 'demand' | 'grievance' | 'offer';

/** A power bound to Rome by a treaty that holds this year (R461): a dated peace (data/peaces.ts), or a peace of this
 *  game on record that no later war has broken (engine/paxSenatus.ts paxHolds: Carthage after Zama, Philip after
 *  Cynoscephalae, Antiochus after Apamea). */
export function boundByTreaty(s: GameState, id: string): boolean {
  const def = POWER_DEFS[id];
  return !!def && (!!peaceWith(s, id) || !!paxHolds(s, def));
}

/** How far from one of its quarrel's windows of war (data/rivalries.ts) a neighbour is still the one a court complains of. */
export const RIVAL_YEARS = 30;
/** The neighbour a power complains of (R461): the other side of its quarrel whose years of war lie nearest this one,
 *  within RIVAL_YEARS, if that power stands and Rome knows it (Masinissa for Carthage, Eumenes for Philip and Perseus,
 *  Egypt for the Seleucid kings). Pure. */
export function rivalOf(s: GameState, id: string): string | undefined {
  let best: string | undefined, gap = Infinity;
  for (const r of RIVALRIES) {
    if (r.a !== id && r.b !== id) continue;
    const other = r.a === id ? r.b : r.a;
    const d = POWER_DEFS[other];
    if (!d || !stands(s, d) || !knownToRome(s, other)) continue;
    for (const w of r.windows) {
      const g = s.year < w.from ? w.from - s.year : s.year > w.to ? s.year - w.to : 0;
      if (g < gap) { gap = g; best = other; }
    }
  }
  return gap <= RIVAL_YEARS ? best : undefined;
}

/** What a power's envoys come for, by its attitude: hostile envoys defy or demand; a client (or a cool neighbour)
 *  complains of a Roman who wrongs it; a friend comes to renew the friendship and alliance. A power bound by a treaty
 *  that holds sends no demand, however it feels (R461): it complains of the neighbour the treaty leaves free to wrong it
 *  (Carthage of Masinissa: Livy 34.62, 40.17, 42.23–24), or offers what shows it keeps faith (Carthage, Philip and
 *  Masinissa in 191 BC: Livy 36.4), one or the other by the year; with no neighbour to name, an offer. Pure. */
export function envoyKind(s: GameState, id: string): EnvoyKind {
  const def = POWER_DEFS[id];
  const f = foreignView(s, id);
  if (!def || !f) return 'complaint';
  if (f.attitude <= -20) {
    if (!boundByTreaty(s, id)) return 'demand';
    return rivalOf(s, id) && Math.abs(s.year) % 2 === 0 ? 'grievance' : 'offer';
  }
  if (footingIn(def, s.year) === 'client' && f.attitude < 55) return 'complaint';
  return f.attitude >= 20 ? 'friendship' : 'complaint';
}

/** The gifts a power's envoys bring a senator who will speak as they ask: more from a stronger court. */
export function envoyGift(s: GameState, id: string): number {
  const m = foreignView(s, id)?.might ?? 40;
  return Math.round((4000 + m * 250) / 1000) * 1000;
}

/** A kingdom made a Roman province in the middle of a year sends no embassy for the rest of it (R461): Armenia once
 *  Trajan has kept Parthamasiris' diadem at Elegeia and declared it a province (engine/romeVisitors.ts
 *  vis_parthamasiris; Dio 68.19–20; Eutropius 8.3.2). data/powersEast.ts counts it no power from AD 115 until Hadrian
 *  let the Armenians have a king again (Historia Augusta, Hadrian 21.11). */
const ANNEXED: { power: string; year: number; told: string }[] = [{ power: 'armenia', year: 114, told: 'vis_parthamasiris' }];
export const annexedNow = (s: GameState, id: string): boolean => ANNEXED.some((a) => a.power === id && a.year === s.year && s.flags[a.told] !== undefined);

/** The powers that send envoys: those that border a Roman province, and Rome's allies and clients, at peace with Rome,
 *  once Rome has met them (data/firstContact.ts): no embassy comes from a people Rome has had no dealings with, nor from
 *  a kingdom just made a province (annexedNow). None is recorded from beyond the wall in Britain after Severus' sons made
 *  their peace there in AD 211 (Dio 78.1), and none could have followed Valerian to Antioch. */
export function envoyPowers(s: GameState): PowerDef[] {
  return powersNow(s).filter((d) => metRome(s, d.id) && !(d.id === 'caledonians' && s.year > 211) && !inArms(s, d) && !annexedNow(s, d.id) && (romanNeighbours(s, d).length > 0 || ['ally', 'client'].includes(footingIn(d, s.year))));
}
/** At war with Rome: in a war of the game's, or in the years the dated footing makes war though no war of the game's names
 *  them. No Caledonian embassy waited on Caesar in AD 80 and 81, while Agricola was marching into their country
 *  (Tacitus, Agricola 22–25) (consultant review 37). */
const inArms = (s: GameState, d: PowerDef): boolean => fighting(s, d) || footingIn(d, s.year) === 'war';

/** Caesars who sent embassies on to the Senate: Tiberius let the House hear the Greek cities plead their rights of
 *  sanctuary (Tacitus, Annals 3.60–63), and Claudius stood before it with the Parthian envoys who asked for Meherdates
 *  (Annals 12.10–11). Under them half of all embassies come to the House. */
const REFERS = ['tiberius_c', 'claudius_e'];
type Hearing = 'senate' | 'referred' | 'council';

/** Where you would hear envoys now, if anywhere: in the Senate (before AD 14, or when Tiberius or Claudius sends them on
 *  to it: ref), or in Caesar's council; undefined when you would not be there. */
function hearing(s: GameState, ref: boolean): Hearing | undefined {
  const pc = player(s);
  const sits = pc.alive && pc.senator && s.player.inRome && !pc.exiled && !s.player.command && s.princepsId !== s.playerId;
  if (s.year < 14) return sits ? 'senate' : undefined;
  if (councilCaesar(s)) return 'council';
  return sits && ref ? 'referred' : undefined;
}

function queueEnvoys(s: GameState, def: PowerDef, how: Hearing): void {
  s.flags.fenvYear = s.year;
  const kind = envoyKind(s, def.id);
  const rival = kind === 'grievance' ? rivalOf(s, def.id) : undefined;
  const pr = how === 'council' ? councilCaesar(s) : undefined;
  if (pr) {
    const c: Ctx = { power: def.id, kind, pr: pr.id, lean: leanOf(pr) };
    if (rival) c.rival = rival;
    if (onRoad(s)) c.where = roadWhere(s) ?? '';
    c.open = rollOpening(s, 'fcon', COUNCIL_OPEN, c);
    s.pending.push({ eventId: 'foreign_consilium', ctx: c });
    return;
  }
  const c: Ctx = how === 'referred' ? { power: def.id, kind, ref: 1 } : { power: def.id, kind };
  if (rival) c.rival = rival;
  s.pending.push({ eventId: 'foreign_envoys', ctx: { ...c, open: envoyOpening(s, kind, c) } });
}
/** How an embassy opens: a way this people has not opened before in this life where one fits, so the same envoys never
 *  bring the same words twice (consultant 37, L9: Crete's moneylenders in 118 and 106 BC), and never the words the last
 *  embassy of that kind brought, whoever sent it; once all are used, any but the last. The ones used are kept by people
 *  and kind in s.sflags. */
function envoyOpening(s: GameState, kind: EnvoyKind, c: Ctx): number {
  const key = `fenvUsed:${c.power}:${kind}`;
  const used = (s.sflags[key] ?? '').split(',').filter(Boolean).map(Number);
  const last = s.flags[`open_fenv_${kind}`];
  const fresh = fitting(OPENINGS[kind], s, c).filter((i) => !used.includes(i) && i !== last);
  const v = fresh.length ? pick(s, fresh) : rollOpening(s, `fenv_${kind}`, OPENINGS[kind], c);
  s.flags[`open_fenv_${kind}`] = v;
  s.sflags[key] = [...new Set([...used, v])].join(',');
  return v;
}

/** Envoys heard while you were elsewhere. Before AD 14 the Senate's audience is one line, said a few ways. Under the
 *  emperors embassies came to Caesar the year round, even from peoples Rome knew only by hearsay (Suetonius, Augustus
 *  21.3), and he heard them among the day's business: the year's embassies heard without you are kept (sflags.fenvHeard,
 *  and fenvRef for those he sent on to the Senate) and told together in one line in December (envoyYear), not one line
 *  each. Nothing else changes with them. */
export function heardWithout(s: GameState, def: PowerDef, ref: boolean): void {
  if (darkTime(s)) return; // nobody hears envoys in such a month (R709)
  const who = sender(s, def);
  if (s.year < 14 || !caesarReigns(s)) { // where the Republic still stands, the Senate hears them in any year
    log(s, pick(s, [`Envoys of ${who} are heard by the Senate.`, `The Senate gives audience to envoys of ${who}, and sends them home with its answer.`, `Envoys of ${who} wait their turn at the public guest-house, and are heard by the Senate at last.`]), 'world');
    return;
  }
  const key = ref ? 'fenvRef' : 'fenvHeard';
  const list = (s.sflags[key] ?? '').split('|').filter(Boolean);
  if (!list.includes(who)) list.push(who);
  s.sflags[key] = list.join('|');
  s.flags.fenvHeardYear ??= s.year;
}

/** Rome has a Caesar for embassies to come to (you, perhaps). */
const caesarReigns = (s: GameState): boolean => s.era !== 'republic' && s.era !== 'crisis' && !!ruler(s);

/** 'the Iberians, the Bosporans and Vologases of Parthia' */
const listed = (xs: string[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** Where the reigning Caesar spent the year (default this one) if not in Rome ("at Antioch"), else undefined: the year
 *  list of data/itinera.ts (CAESAR_YEARS, R461; moved there in R470), then its dated journeys (R460) for a year the list
 *  leaves out, read in December (Augustus on Samos in 21 and 20 BC, Marcus on the road to the Danube in 169). After the
 *  court left Rome for good (convivaCaesar.ts LATE_COURT) only Maxentius kept it there. Pure. */
export function caesarAbroad(s: GameState, year = s.year): string | undefined {
  const pr = reigningPrinceps(s);
  if (!pr) return undefined;
  const h = pr.hist ?? '';
  const row = awayInYear(year, h);
  if (row) return row;
  const road = onTheRoad(year, 11, h);
  if (road) return road;
  return year >= LATE_COURT && h !== 'maxentius' ? 'at his court far from Rome' : undefined;
}

/** The ways the year's embassies are told (R461: kept in a life's memory, flags.fenvLines, and not used again until
 *  every one that fits has had its turn). `late`: told after the year has turned (no "this year"); `where`: Caesar was
 *  away from Rome, and the lines set in the palace do not fit (at 'rome'), those that follow him do (at 'away'). */
interface YearLine { at?: 'rome' | 'away'; text: (who: string, many: boolean, late: boolean, where: string) => string }
const YEAR_LINES: YearLine[] = [
  { text: (who, _m, late) => `${late ? 'Caesar' : 'This year Caesar'} heard envoys of ${who}.` },
  { text: (who, many, late) => `${many ? 'Embassies' : 'An embassy'} came to Caesar${late ? '' : ' this year'} from ${who}, and went home with ${many ? 'his answers' : 'his answer'}.` },
  { text: (who, many) => `Caesar's ${many ? 'answers' : 'answer'} went home under his seal with the envoys of ${who}.` },
  { text: (who, many, late) => `The secretaries of Caesar's letters were kept busy${late ? '' : ' this year'} by the envoys of ${who}, whose ${many ? 'petitions' : 'petition'} he answered in writing.` },
  { at: 'rome', text: (who, many, late) => `In the palace${late ? '' : ' this year'} Caesar gave audience to envoys of ${who}${many ? ', one embassy after another, between the petitions and the letters' : ', between the petitions and the letters'}.` },
  { at: 'rome', text: (who, many) => `The envoys of ${who} came and went at the palace, and Caesar answered ${many ? 'each of them' : 'them'} as the business of the day.` },
  // envoys seated among the senators at the games (Suetonius, Claudius 25.4; Tacitus, Annals 13.54)
  { at: 'rome', text: (who, _m, late) => `Envoys of ${who} sat among the senators at the games${late ? '' : ' this year'}, as Caesar's guests, before he gave them his answer.` },
  { at: 'rome', text: (who, many, late) => `${many ? 'Embassies' : 'An embassy'} from ${who} waited${late ? '' : ' this year'} among the morning callers on the Palatine until Caesar had time for ${many ? 'them' : 'it'}.` },
  // heard walking in the gardens (Philo, Embassy to Gaius 181, 351–367)
  { at: 'rome', text: (who, _m, late) => `Caesar heard the envoys of ${who} in his gardens${late ? '' : ' this year'}, walking between the fountains while they spoke.` },
  { at: 'away', text: (who, _m, late, where) => `${cap(where)}, far from the Senate house, Caesar received envoys of ${who}${late ? '' : ' this year'}.` },
  { at: 'away', text: (who, _m, late, where) => `The envoys of ${who} found Caesar ${where}${late ? '' : ' this year'}, not in Rome, and were heard there.` },
  { at: 'away', text: (who, many, late, where) => `${many ? 'Embassies' : 'An embassy'} from ${who} made the long journey to Caesar ${where}${late ? '' : ' this year'}, for he was not in Rome to hear ${many ? 'them' : 'it'}.` },
  { at: 'away', text: (who, _m, late, where) => `${cap(where)}${late ? '' : ' this year'} Caesar gave audience to envoys of ${who}, between the letters that followed him from Rome.` },
];

/** The same year told to the man they came to, when you are Caesar yourself. */
const YOUR_LINES: YearLine['text'][] = [
  (who, _m, late) => `${late ? 'You' : 'This year you'} heard envoys of ${who}, between the petitions and the letters.`,
  (who, many, late) => `${many ? 'Embassies' : 'An embassy'} came to you${late ? '' : ' this year'} from ${who}, and went home with your ${many ? 'answers' : 'answer'}.`,
  (who, many) => `Your ${many ? 'answers' : 'answer'} went home under your own seal with the envoys of ${who}.`,
  (who, many, late) => `Your secretaries were kept busy${late ? '' : ' this year'} by the envoys of ${who}, whose ${many ? 'petitions' : 'petition'} you answered in writing.`,
];
/** And told of the Senate, if there is no Caesar by the year's end. */
const HOUSE_LINE = (who: string, late: boolean): string => `${late ? 'The Senate' : 'This year the Senate'} gave audience to envoys of ${who}, and sent them home with its answer.`;

/** December (or the first month of a year that finds last year's untold): the year's embassies heard without you, in
 *  one line, said where Caesar heard them. Returns the line, or ''. */
export function envoyYear(s: GameState): string {
  const heard = (s.sflags.fenvHeard ?? '').split('|').filter(Boolean).map((w) => senderNow(s, w));
  const sent = (s.sflags.fenvRef ?? '').split('|').filter(Boolean).map((w) => senderNow(s, w));
  const at = s.flags.fenvHeardYear;
  if (!heard.length && !sent.length) { delete s.flags.fenvHeardYear; return ''; }
  const late = at !== undefined && at !== s.year;
  if (!late && s.month !== 11) return '';
  delete s.sflags.fenvHeard; delete s.sflags.fenvRef; delete s.flags.fenvHeardYear;
  if (!caesarReigns(s) || isPrinceps(s)) {
    const mine = isPrinceps(s);
    const v = mine ? pick(s, YOUR_LINES.map((_l, i) => i).filter((i) => i !== s.flags.fenvYours)) : 0;
    if (mine) s.flags.fenvYours = v;
    const told = !mine ? HOUSE_LINE(listed([...heard, ...sent]), late)
      : [heard.length ? YOUR_LINES[v](listed(heard), heard.length > 1, late, '') : '',
        sent.length ? `${heard.length ? 'Envoys' : late ? 'You sent envoys' : 'This year you sent envoys'} of ${listed(sent)}${heard.length ? ' you sent on to the Senate, which heard them' : ' on to the Senate, and the House heard them'} as in the old days.` : ''].filter(Boolean).join(' ');
    log(s, told, 'world');
    return told;
  }
  const where = caesarAbroad(s, late && at !== undefined ? at : s.year);
  const fits = YEAR_LINES.map((_l, i) => i).filter((i) => !YEAR_LINES[i].at || YEAR_LINES[i].at === (where ? 'away' : 'rome'));
  let used = s.flags.fenvLines ?? 0;
  let pool = fits.filter((i) => !(used & (1 << i)));
  if (!pool.length) { used = 0; pool = fits.filter((i) => i !== s.flags.fenvLine); }
  const i = pick(s, pool);
  s.flags.fenvLine = i;
  s.flags.fenvLines = used | (1 << i);
  const one = heard.length ? YEAR_LINES[i].text(listed(heard), heard.length > 1, late, where ?? '') : '';
  const two = sent.length ? `${heard.length ? 'Envoys' : late ? 'Caesar sent envoys' : 'This year Caesar sent envoys'} of ${listed(sent)}${heard.length ? ' he sent on to the Senate, which heard them' : ' on to the Senate, and the House heard them'} as in the old days.` : '';
  const line = [one, two].filter(Boolean).join(' ');
  log(s, line, 'world');
  return line;
}

/** The month a dated visit comes, reckoned as engine/romeVisitors.ts reckons it: its own month, or the month after the
 *  world's news of it. */
function visitMonth(v: (typeof VISITS)[number]): number {
  if (typeof v.month === 'number') return v.month;
  const n = FOREIGN_NEWS.find((x) => x.id === v.month);
  return n ? Math.min(11, newsMonth(n) + 1) : 6;
}
/** Is the power already in Rome this month: its ruler or its envoys on a dated visit (engine/romeVisitors.ts, which runs
 *  after this file each month and marks a visit told in flags[visit id], so a visit not yet told whose month has come, or
 *  that waits on its war's turn in flags.visWait_<id>, is this month's), or its ruler living there
 *  (a king's son lodged in your house whose reign has begun before he leaves: engine/regii.ts, sflags.regius)? Then its
 *  embassy is that visit, and no other is heard, or told in December, beside it: Eumenes came to the Senate himself in
 *  189 BC (Livy 37.52–56), and the Senate did not hear his envoys that month as well. */
export function inRomeAlready(s: GameState, id: string): boolean {
  if (VISITS.some((v) => v.power === id && s.flags[v.id] === undefined && ((v.year === s.year && s.month >= visitMonth(v)) || s.flags[`visWait_${v.id}`] !== undefined))) return true;
  const prince = REGII.find((r) => r.id === s.sflags.regius);
  return !!prince && prince.power === id && rulerNow(s, id) === prince.ruler;
}

/** Envoys come to Rome every two years or so (at most one embassy in six months). A senator who would hear them, in the
 *  Senate or in Caesar's council, has them as a scene once a year; when other business fills his month they wait at the
 *  public guest-house, up to three months, to be heard. A power whose king or envoys are in Rome already this month
 *  sends no other (inRomeAlready): one waiting for that month waits on, or goes home with the king's own business. */
function envoys(s: GameState): void {
  doorDebt(s);
  const wait = s.sflags.fenvWait;
  if (wait) {
    const [id, r] = wait.split('|');
    const def = POWER_DEFS[id];
    if (def && inRomeAlready(s, def.id)) {
      if (absMonth(s) - (s.flags.fenvWaitAt ?? 0) >= 3) { delete s.sflags.fenvWait; delete s.flags.fenvWaitAt; }
      return;
    }
    const how = def && stands(s, def) && !inArms(s, def) && !annexedNow(s, def.id) ? hearing(s, r === '1') : undefined;
    if (def && how && s.flags.fenvYear !== s.year && s.pending.length <= 1) {
      delete s.sflags.fenvWait;
      delete s.flags.fenvWaitAt;
      queueEnvoys(s, def, how);
    } else if (!how || absMonth(s) - (s.flags.fenvWaitAt ?? 0) >= 3) {
      delete s.sflags.fenvWait;
      delete s.flags.fenvWaitAt;
      if (def && stands(s, def) && !annexedNow(s, def.id)) unheard(s, def, r === '1');
    }
    return;
  }
  if (absMonth(s) - (s.flags.fenvAt ?? -1e6) < 6 || !chance(s, ENVOY_CHANCE)) return;
  const list = envoyPowers(s).filter((d) => !inRomeAlready(s, d.id));
  if (!list.length) return;
  const def = pick(s, list);
  s.flags.fenvAt = absMonth(s);
  foreignOf(s, def.id).lastAt = absMonth(s);
  const ref = s.year >= 14 && REFERS.includes(reigningPrinceps(s)?.hist ?? '') && chance(s, 0.5);
  const how = hearing(s, ref);
  if (how && s.flags.fenvYear !== s.year) {
    if (s.pending.length <= 1) queueEnvoys(s, def, how);
    else {
      s.sflags.fenvWait = `${def.id}|${ref ? 1 : 0}`;
      s.flags.fenvWaitAt = absMonth(s);
    }
    return;
  }
  unheard(s, def, ref);
}

type Ctx = Record<string, string | number>;
const defOf = (c: Ctx): PowerDef | undefined => POWER_DEFS[String(c.power)];
const envoysOf = (s: GameState, c: Ctx): string => { const d = defOf(c); return d ? `the envoys of ${sender(s, d)}` : 'the envoys'; };
/** 'their king', 'their King of Kings', or 'their chiefs' for a people with no single ruler; 'their League' or 'their
 *  city' for a Greek league or city, whatever magistrate leads it this year (R471). */
const master = (s: GameState, c: Ctx): string => { const d = defOf(c); return d && civicPower(d) ? (d.kind === 'league' ? 'their League' : 'their city') : d && rulerNow(s, d.id) ? `their ${titleOf(s, d)}` : 'their chiefs'; };

/** Three ways each kind of embassy can open; the one shown is chosen when the scene is queued (ctx.open). */
const OPENINGS: Record<EnvoyKind, Opening[]> = {
  friendship: [
    { text: (s, c) => `${cap(envoysOf(s, c))} stand at the doors of the Senate house in their own dress, holding out a golden crown for Jupiter on the Capitol. They have come to renew the friendship and alliance between ${master(s, c)} and the Roman people.` },
    { text: (s, c) => `${cap(envoysOf(s, c))} have waited a month at the public guest-house for the Senate to hear them. Today the consul calls their old men in. They ask that the treaty of friendship be renewed, and its bronze tablet set up again on the Capitol.` },
    { text: (s, c) => `${cap(envoysOf(s, c))} have brought presents for the fathers and a single request: that the Senate name ${master(s, c)} again among the friends and allies of the Roman people, loudly enough for the neighbours to hear.` },
  ],
  // Roman abuses: a governor's requisitions; tax-farmers selling free men for debt (Nicomedes of Bithynia told Marius
  // that the publicani had carried off most of his subjects as slaves: Diodorus 36.3.1); and Brutus' loan to Salamis at
  // forty-eight in the hundred, collected by a prefect with a troop of horse (Cicero, Letters to Atticus 5.21, 6.1)
  complaint: [
    { ok: (s, c) => besideRome(s, c), text: (s, c) => `${cap(envoysOf(s, c))} come before the Senate in mourning clothes. A Roman governor across their border, they say, quarters his soldiers in their towns, takes their grain at his own price, and has had one of their magistrates flogged for refusing him. They name him in the Senate house, and his friends shift on their benches.` },
    { ok: (s) => taxFarmers(s) !== 'tax-collectors', text: (s, c) => `${cap(envoysOf(s, c))} have come about the ${taxFarmers(s)}. The agents of a Roman company have come into their country to collect what they say is owed, driven off the cattle and sold free men for debt, and ${master(s, c)} would have the Senate call them back.` },
    // the loans of Roman men of rank to allied cities and kings, in the last generations of the Republic (Brutus' to
    // Salamis was made about 56 BC and collected in 51–50; Lucullus had capped the Asian cities' interest in 71–70 BC,
    // Plutarch, Lucullus 20): not before 70 BC, nor once Caesar rules the provinces (consultant 37, L9)
    { ok: (s) => s.year >= -70 && s.year <= -28, text: (s, c) => `${cap(envoysOf(s, c))} bring a long complaint, read out by an interpreter. Roman moneylenders lent ${master(s, c)} silver at forty-eight in the hundred, and now an officer with a troop of horse sits in their council house until it is paid.` },
  // complaints that fit one court: Rabirius Postumus, the Roman banker made the king's treasurer in Alexandria in 55 BC
  // to squeeze out the loans Ptolemy XII had raised in Rome to buy his throne back (Cicero, For Rabirius Postumus 22,
  // 28); Crassus, proconsul of Syria, carrying off the Temple's gold in 54 BC (Josephus, Antiquities 14.105–109)
    { ok: (s, c) => c.power === 'ptolemies' && s.year >= -55 && s.year <= -51, text: (s, c) => `${cap(envoysOf(s, c))} come about a Roman banker. He lent ${master(s, c)}'s house the gold that bought its throne back from the Senate's friends, and now sits in Alexandria in a Greek cloak as the king's own treasurer, squeezing the debt out of the granaries; the city has begun to riot.` },
    { ok: (s, c) => c.power === 'judaea' && s.year >= -54 && s.year <= -50, text: (s, c) => `${cap(envoysOf(s, c))} are priests, and they weep before the Senate. A Roman proconsul of Syria came up to Jerusalem with his soldiers and carried off the gold of the Temple, two thousand talents and the beam of gold that hung before the holy place, though he swore an oath to take nothing more.` },
  ],
  // R461: a court bound by treaty brings a grievance against its neighbour instead of a demand: Carthage's envoys over
  // the Emporia and the seventy towns Masinissa took while the treaty forbade Carthage any war (Livy 34.62, 40.17,
  // 42.23–24); the embassies of Antiochus IV and Ptolemy VI racing each other to the Senate over Coele-Syria in 169 BC
  // (Polybius 28.1)
  grievance: [
    { text: (s, c) => `${cap(envoysOf(s, c))} come before the Senate with a map of their frontier painted on a board. ${cap(rivalWho(s, c))} ${rivalDef(c) && rulerNow(s, String(c.rival)) ? 'has' : 'have'} taken land the treaty with Rome left them, town by town, and the same treaty forbids ${master(s, c)} to take it back by force. They ask the Senate to send men to judge between them.` },
    { text: (s, c) => `${cap(envoysOf(s, c))} have come in mourning clothes, bound by their treaty with Rome and bitter about it: ${rivalPeople(c)} raid their country at will, they say, knowing that ${master(s, c)} may not strike back without the Senate's leave. Is Rome's treaty a shield for their neighbour and a chain for them?` },
    { text: (s, c) => `${cap(envoysOf(s, c))} have hurried to put their case before the Senate before the envoys of ${rivalWho(s, c)} can put theirs. The old quarrel over ${rivalOver(c)} is open again, and ${master(s, c)} will keep the peace Rome made only if Rome makes the other side keep it too.` },
  ],
  // and an offer that shows it keeps faith: Carthage's to pay the whole indemnity at once, and its grain; Philip's help in
  // Rome's war with Antiochus (Livy 36.4.1–9); a king's sons sent to be raised in Rome as pledges (Res Gestae 32.2)
  offer: [
    { ok: (s, c) => owesRome(s, c), text: (s, c) => `${cap(envoysOf(s, c))} come with an offer no one in the House expected: ${master(s, c)} will pay at once, in one sum, all that is still owed to Rome under the treaty, and be done with the yearly payments.` },
    { text: (s, c) => `${cap(envoysOf(s, c))} have come to offer grain for the legions, as much as the Senate needs, carried at their own cost to wherever Rome's armies are: ${master(s, c)} wants the fathers to know that the treaty is kept, and kept gladly.` },
    { text: (s, c) => `${cap(envoysOf(s, c))} come with an offer of help in Rome's wars: soldiers, money, grain, whatever the Senate asks, as a friend bound by treaty should. The older senators remember a time when that country was Rome's enemy, and wonder aloud what the gift is meant to buy.` },
    { ok: (s, c) => !!rulerNow(s, String(c.power)) && !(defOf(c) && civicPower(defOf(c)!)), text: (s, c) => `${cap(envoysOf(s, c))} bring an offer in place of a quarrel: princes of ${master(s, c)}'s own house, to be raised in Rome as pledges of the peace, as kings of their country have sent their sons before.` },
  ],
  demand: [
    // only a people with a Roman province beside it has a frontier Roman soldiers can cross (consultant 37, L9)
    { ok: (s, c) => besideRome(s, c), text: (s, c) => `${cap(envoysOf(s, c))} do not bow. They tell the Senate that Roman traders and Roman soldiers have crossed the frontier their fathers set, and that ${master(s, c)} will not ask twice.` },
    { text: (s, c) => `${cap(envoysOf(s, c))} bring gifts, and an insult wrapped in them: Rome is to stop meddling in the quarrels of their neighbours and to accept the lands taken from them by ${master(s, c)}, or the rest will be taken too.` },
    // only a people with a Roman province beside it by land has Roman posts to pull back: Britain had none before AD 43 (R480)
    { ok: (s, c) => landBeside(s, c), text: (s, c) => `${cap(envoysOf(s, c))} are hard men in strange dress, and their spokesman talks through an interpreter, plainly: the hostages Rome holds are to be sent home and the Roman posts on the border pulled back, or ${master(s, c)} will come for them.` },
  ],
};

/** The envoys' openings by kind, for the tests (R480). */
export const ENVOY_OPENINGS = OPENINGS;

/** Whether the envoys' country borders a Roman province now (a governor across the border can wrong them). */
const besideRome = (s: GameState, c: Ctx): boolean => { const d = defOf(c); return !!d && romanNeighbours(s, d).length > 0; };
/** The borders in data/powers*.ts that are a sea: the Channel between the Britons and Gaul, the straits between Carthage
 *  and Sicily or Sardinia and between the Moors and Spain, the Black Sea the Goths crossed to Asia. */
const ACROSS_SEA: Record<string, string[]> = { britons: ['gallia_transalpina'], carthage: ['sicilia', 'sardinia'], mauri: ['hispania_ulterior'], goths: ['asia'] };
/** Whether a Roman province lies beside the envoys' country by land, with posts a people could ask to see pulled back. */
const landBeside = (s: GameState, c: Ctx): boolean => { const d = defOf(c); return !!d && romanNeighbours(s, d).some((p) => !ACROSS_SEA[d.id]?.includes(p.id)); };
const KINDS: EnvoyKind[] = ['friendship', 'complaint', 'demand', 'grievance', 'offer'];
const kindOf = (c: Ctx): EnvoyKind => KINDS.find((k) => k === c.kind) ?? 'complaint';
/** The neighbour a grievance names (ctx.rival): "Masinissa of Numidia", or the people; its people; their quarrel. */
const rivalDef = (c: Ctx): PowerDef | undefined => POWER_DEFS[String(c.rival)];
const rivalWho = (s: GameState, c: Ctx): string => { const d = rivalDef(c); return d ? sender(s, d) : 'their neighbour'; };
const rivalPeople = (c: Ctx): string => rivalDef(c)?.people ?? 'their neighbours';
const rivalOver = (c: Ctx): string => RIVALRIES.find((r) => (r.a === c.power && r.b === c.rival) || (r.b === c.power && r.a === c.rival))?.over ?? 'their borderlands';
/** The treaty on record still owes Rome an indemnity in talents (Carthage, Philip, Antiochus). */
const owesRome = (s: GameState, c: Ctx): boolean => { const d = defOf(c); return !!d && /talents/.test(paxHolds(s, d)?.terms ?? ''); };
/** A grievance's neighbour, while it stands: the court whose regard a senator's words move as well. */
const rivalStands = (s: GameState, c: Ctx): PowerDef | undefined => { const d = kindOf(c) === 'grievance' ? rivalDef(c) : undefined; return d && stands(s, d) ? d : undefined; };
/** The hint's word for that: "Numidia's regard for you −5". */
const rivalHint = (s: GameState, c: Ctx, d: number): string => { const r = rivalStands(s, c); return r ? `${r.name}${r.name.endsWith('s') ? '\'' : '\'s'} regard for you ${sgn(d)}` : ''; };
/** And the effect: the neighbour's court hears who spoke. */
const rivalMove = (s: GameState, c: Ctx, d: number): string => { const r = rivalStands(s, c); return r ? said(`${r.name}${r.name.endsWith('s') ? '\'' : '\'s'} regard for you`, bumpYou(foreignOf(s, r.id), d), d) : ''; };
/** Whose standing a speech for the envoys moves: the old houses like Rome's friends kept and its tax-farmers curbed;
 *  the people's men like a governor or a usurer called to account; no one likes a senator who yields to threats. */
function sideFor(c: Ctx): [Faction, number] {
  const k = kindOf(c);
  if (k === 'friendship') return ['optimates', 3];
  if (k === 'demand') return ['optimates', -3];
  // a fair hearing for a beaten enemy's grievance pleases the moderate men; taking what a treaty-bound court offers,
  // grain and help in Rome's wars, pleases the people (R461)
  if (k === 'grievance') return ['moderates', 2];
  if (k === 'offer') return ['populares', 2];
  return Number(c.open) === 1 ? ['optimates', 2] : ['populares', 3];
}
/** And a speech against them: the people's men distrust kings who buy friends; the old houses defend a Roman governor
 *  and a Roman creditor; the tax-farmers' friends are the people's men. Defying a hostile power pleases the crowd instead. */
function sideAgainst(c: Ctx): [Faction, number] | undefined {
  const k = kindOf(c);
  if (k === 'friendship') return ['populares', 2];
  if (k === 'demand') return undefined;
  // the old houses stand by Rome's friend against the beaten, and hold a treaty to its sworn terms (R461)
  if (k === 'grievance' || k === 'offer') return ['optimates', 2];
  return Number(c.open) === 1 ? ['populares', 2] : ['optimates', 2];
}
const sideText = (s: GameState, side: [Faction, number] | undefined): string => (side ? `${sgn(side[1])} standing with the ${factionName(s, side[0])}` : '');

const SPEAK_FOR: Record<EnvoyKind, string> = {
  friendship: 'You speak for the friendship, and the House renews the treaty. The envoys bow to you on the steps',
  complaint: 'You take up their complaint in the House and name the Roman who wronged them. The envoys go home with a decree, and the man you named has a new enemy',
  demand: 'You argue that Rome has no quarrel here worth a war, and that a little ground given is cheap. The envoys hear of it before nightfall; so does the Forum',
  grievance: 'You take up their grievance and move that three envoys go out to walk the frontier and judge between them and their neighbour. The motion passes, and the envoys thank you in the portico of the Senate house',
  offer: 'You move that the House accept what they offer, with the thanks of the Roman people. The envoys bow to you on the steps',
};
const SPEAK_AGAINST: Record<EnvoyKind, string> = {
  friendship: 'You remind the House what kings cost and what they buy. The treaty is renewed all the same, but the envoys know who spoke',
  complaint: 'You defend the Roman they accuse: a governor must govern, and a debt is a debt. The envoys go home with nothing',
  demand: 'You answer them as old Appius answered Pyrrhus: Rome does not treat with men who threaten it. The benches roar, and the crowd outside takes up the cry',
  grievance: 'You remind the House that their neighbour is Rome\'s friend, and that a treaty binds the side that lost the war, not the side that helped win it. The envoys go home with nothing',
  offer: 'You argue that the treaty is to be kept as it was sworn, no sooner and no other way: Rome takes nothing as a favour from those it beat. The House agrees, and the envoys carry their offer home',
};

/** What the House is asked, by the kind of embassy. */
const ENVOY_ASK: Record<EnvoyKind, (s: GameState, c: Ctx) => string> = {
  friendship: () => 'If the friendship is renewed, Rome keeps a friend on its frontier.',
  complaint: () => 'If the House takes up their complaint, a Roman will be called to account.',
  demand: () => 'To grant any of it would be to bow; to refuse it may mean war.',
  grievance: (_s, c) => `If the House takes up their grievance, Roman envoys will go out to judge between them and ${rivalPeople(c)}, who will hear who spoke for it.`,
  offer: () => 'If the House accepts, Rome takes what they bring; if it refuses, the treaty stands as it was sworn, and they are no worse friends for having offered.',
};
/** And what Caesar's council hears they come for. */
const COUNCIL_ASK: Record<EnvoyKind, (s: GameState, c: Ctx) => string> = {
  // their king, their King of Kings, their chiefs or their city, whoever leads them this year; a kingdom whose throne
  // stands empty, their kingdom (R482)
  friendship: (s, c) => { const d = defOf(c); const empty = !!d && (d.kind === 'kingdom' || d.kind === 'empire') && !rulerNow(s, d.id); return `They come to renew their friendship with the Roman people, and ask Caesar to confirm ${empty ? 'their kingdom' : master(s, c)} in it.`; },
  complaint: (s, c) => (besideRome(s, c) ? 'They come with a complaint against a Roman across their border, and ask Caesar to call him to account.' : 'They come with a complaint against the Roman traders and lenders in their country, and ask Caesar to call them to account.'),
  demand: () => 'They come with demands, and their spokesman does not lower his eyes.',
  grievance: (s, c) => `They come bound by their treaty with Rome, with a grievance against ${rivalWho(s, c)}, and ask Caesar to judge between them.`,
  offer: () => 'They come bound by their treaty with Rome, with an offer that shows they keep it, and ask Caesar to accept it.',
};

const EV: Record<string, EventDef> = {
  foreign_envoys: {
    id: 'foreign_envoys', image: '🏛',
    title: (_s, c) => `Envoys from ${defOf(c)?.name ?? 'abroad'}`,
    valid: (s, c) => { const d = defOf(c); return !!d && stands(s, d) && (c.kind === 'demand' || !fighting(s, d)) && s.player.inRome && !s.player.command; },
    text: (s, c) => {
      const d = defOf(c);
      const list = OPENINGS[kindOf(c)];
      const open = list[Number(c.open)] ?? list[0];
      const f = d ? foreignView(s, d.id) : undefined;
      const ask = ENVOY_ASK[kindOf(c)](s, c);
      const court = d && f ? `\n\n${cap(d.people)} are ${attitudeWord(f.attitude)}. ${regardWord(f.you)}` : '';
      const ref = c.ref ? 'Caesar has sent these envoys on to the Senate, to be heard as in the old days, and sits among the senators while they speak. ' : '';
      return `${ref}${open.text(s, c)}\n\n${ask} The House will hear them and vote, and a senator who speaks is remembered at their court.${court}`;
    },
    options: [
      { label: 'Speak for their request.',
        hint: (s, c) => fx.join(`Their attitude to Rome +${ENVOY.att}, their regard for you +${ENVOY.forYou + tongueRegard(s, String(c.power))}${regardNote(s, String(c.power))}`, rivalHint(s, c, -ENVOY.rival), sideText(s, sideFor(c)), raidNote(s, String(c.power), ENVOY.att)),
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const a = bump(f, 'attitude', ENVOY.att);
          const yt = ENVOY.forYou + tongueRegard(s, String(c.power)); // answered in their own tongue (engine/linguae.ts, R472)
          const y = bumpYou(f, yt);
          const [fac, d] = sideFor(c);
          return fx.join(SPEAK_FOR[kindOf(c)], fx.standing(s, fac, d), said('their attitude to Rome', a, ENVOY.att), said('their regard for you', y, yt), rivalMove(s, c, -ENVOY.rival));
        } },
      { label: 'Speak against them.',
        hint: (s, c) => fx.join(`Their attitude to Rome −${ENVOY.att}, their regard for you ${sgn(ENVOY.againstYou)}`, rivalHint(s, c, ENVOY.rival), kindOf(c) === 'demand' ? `popularity +${ENVOY.defiance}` : sideText(s, sideAgainst(c)), raidNote(s, String(c.power), -ENVOY.att)),
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const a = bump(f, 'attitude', -ENVOY.att);
          const y = bumpYou(f, ENVOY.againstYou);
          const side = sideAgainst(c);
          const more = kindOf(c) === 'demand' ? fx.popularity(s, ENVOY.defiance) : side ? fx.standing(s, side[0], side[1]) : '';
          return fx.join(SPEAK_AGAINST[kindOf(c)], more, said('their attitude to Rome', a, -ENVOY.att), said('their regard for you', y, ENVOY.againstYou), rivalMove(s, c, ENVOY.rival));
        } },
      { label: 'Take their gifts, and speak as they ask.',
        hint: (s, c) => fx.join(`+${envoyGift(s, String(c.power)).toLocaleString('en-US')} denarii, bribery exposure +${ENVOY.giftRisk}; their attitude to Rome +${ENVOY.att}, their regard for you +${ENVOY.giftYou}`, rivalHint(s, c, -ENVOY.rival), sideText(s, sideFor(c)), raidNote(s, String(c.power), ENVOY.att)),
        effect: (s, c) => {
          const gift = envoyGift(s, String(c.power));
          const f = foreignOf(s, String(c.power));
          const a = bump(f, 'attitude', ENVOY.att);
          const y = bumpYou(f, ENVOY.giftYou);
          const [fac, d] = sideFor(c);
          s.player.bribeRisk += ENVOY.giftRisk;
          return fx.join('A chest is carried to your house after dark. Next day you speak as they ask, warmly, and no one asks you why', fx.money(s, gift), `bribery exposure +${ENVOY.giftRisk}`, fx.standing(s, fac, d), said('their attitude to Rome', a, ENVOY.att), said('their regard for you', y, ENVOY.giftYou), rivalMove(s, c, -ENVOY.rival));
        } },
      { label: 'Stay silent.', hint: () => 'Nothing changes: the House votes without your voice', effect: () => 'You keep your seat and your counsel. The House decides without you' },
    ],
  },
  foreign_consilium: {
    id: 'foreign_consilium', image: '🏛',
    title: (_s, c) => `Caesar's Council: Envoys from ${defOf(c)?.name ?? 'abroad'}`,
    valid: (s, c) => {
      const d = defOf(c);
      const pr = councilCaesar(s);
      // heard on the road or in the palace, as it was queued: the scene's opening says which
      return !!d && stands(s, d) && (c.kind === 'demand' || !fighting(s, d)) && !!pr && pr.id === String(c.pr) && !!c.where === onRoad(s);
    },
    text: (s, c) => {
      const d = defOf(c);
      const open = COUNCIL_OPEN[Number(c.open)] ?? COUNCIL_OPEN[0];
      const f = d ? foreignView(s, d.id) : undefined;
      const ask = COUNCIL_ASK[kindOf(c)](s, c);
      const court = d && f ? `\n\n${cap(d.people)} are ${attitudeWord(f.attitude)}. ${regardWord(f.you)}` : '';
      return `${open.text(s, c)}\n\n${ask} ${leanText(s, c)}${court}`;
    },
    options: [
      { label: 'Counsel peace: grant what they ask.',
        hint: (s, c) => fx.join(`Their attitude to Rome +${COUNCIL.att}, their regard for you +${COUNCIL.forYou}`, rivalHint(s, c, -ENVOY.rival), `Caesar's opinion ${sgn(leanOfCtx(c) === 'peace' ? COUNCIL.agree : -COUNCIL.agree)} (${LEAN_SHORT[leanOfCtx(c)]})`, raidNote(s, String(c.power), COUNCIL.att)),
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const a = bump(f, 'attitude', COUNCIL.att);
          const y = bumpYou(f, COUNCIL.forYou);
          return fx.join(leanOfCtx(c) === 'peace' ? 'Caesar nods as you speak, and gives the answer you gave' : 'Caesar hears you out with a face like a shut door, and grants it all the same', caesarOp(s, c, leanOfCtx(c) === 'peace' ? COUNCIL.agree : -COUNCIL.agree), said('their attitude to Rome', a, COUNCIL.att), said('their regard for you', y, COUNCIL.forYou), rivalMove(s, c, -ENVOY.rival));
        } },
      { label: 'Counsel firmness: send them home with nothing.',
        hint: (s, c) => fx.join(`Their attitude to Rome −${COUNCIL.att}, their regard for you −${COUNCIL.forYou}`, rivalHint(s, c, ENVOY.rival), `Caesar's opinion ${sgn(leanOfCtx(c) === 'war' ? COUNCIL.agree : -COUNCIL.agree)} (${LEAN_SHORT[leanOfCtx(c)]})`, raidNote(s, String(c.power), -COUNCIL.att)),
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const a = bump(f, 'attitude', -COUNCIL.att);
          const y = bumpYou(f, -COUNCIL.forYou);
          return fx.join(leanOfCtx(c) === 'war' ? 'Caesar strikes the arm of his chair: that is the answer of Rome. The envoys go home with it' : 'Caesar lets you finish, then softens your answer into something the envoys can carry home', caesarOp(s, c, leanOfCtx(c) === 'war' ? COUNCIL.agree : -COUNCIL.agree), said('their attitude to Rome', a, -COUNCIL.att), said('their regard for you', y, -COUNCIL.forYou), rivalMove(s, c, ENVOY.rival));
        } },
      { label: 'Say what Caesar wants to hear, and no more.',
        hint: (_s, c) => fx.join(`Caesar's opinion +${COUNCIL.echo}, −${COUNCIL.echoDig} Dignitas`, `their attitude to Rome ${sgn(leanOfCtx(c) === 'peace' ? COUNCIL.att / 2 : -COUNCIL.att / 2)} (Caesar's answer)`),
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const want = leanOfCtx(c) === 'peace' ? COUNCIL.att / 2 : -COUNCIL.att / 2;
          const a = bump(f, 'attitude', want);
          return fx.join(`You find out which way Caesar leans before he has finished leaning, and lean with him. ${c.where ? 'The older companions of his journey look at their boots' : 'The older men by the wall look at their shoes'}`, caesarOp(s, c, COUNCIL.echo), fx.dignitas(s, -COUNCIL.echoDig), said('their attitude to Rome', a, want));
        } },
      { label: 'Hold your tongue: let the others speak.', hint: () => 'Nothing changes: Caesar answers them without your voice', effect: (_s, c) => (c.where ? 'You stand among the companions with your hands in your cloak. Caesar answers them without you' : 'You stand by the wall with your hands in your toga. Caesar answers them without you') },
    ],
  },
};
Object.assign(EVENTS, EV);

// ————— a person at the door (from AD 14) —————
// Under the emperors an embassy could wait on Caesar for months, and its envoys went round the houses of the men who
// might help them while they waited. Philo's embassy for the Jews of Alexandria was waved off in the Campus by the Tiber
// and heard at last while Gaius walked through the gardens of Maecenas and Lamia giving orders about the windows (Philo,
// Embassy to Gaius 181, 351–367); Candace's envoys did not know who Caesar was or where to find him, and were given
// guides (Strabo 17.1.54); kings sent their sons and grandsons to Rome as pledges, and the Parthians' chief men came to
// ask Caesar for kings (Res Gestae 32–33; Tacitus, Annals 12.10–11); a king who had paid Caesar too little court was
// called to Rome to answer for it (Archelaus of Cappadocia, AD 17: Annals 2.42); embassies came even from peoples Rome
// knew only by hearsay (Suetonius, Augustus 21.3); and the companies that farmed the customs were complained of to the
// Senate (Annals 13.50–51). A senator in Rome, or a man of standing there (an equestrian who has served Caesar as
// procurator or prefect, a jurist, a guest-friend at a client king's court), meets about half of the embassies heard
// without him as one of their envoys at his morning salutation, at most once a year (flags.fdoorYear), asking for
// something he can do; the December line (envoyYear) tells only the rest.

/** What the door does: the share of unheard embassies that come to it (`chance`), and what each answer moves. A guest-
 *  friend is made when their regard for you reaches `friendAt` (engine/abroad.ts HOSPES_REGARD), one to a court. */
export const DOOR = { chance: 0.5, grant: 15, hear: 5, away: -5, awayCaesar: 2, wordInf: 5, letterInf: 3, publicanInf: 4, att: 3, lodge: 2_000, lodgeDig: 2, loanPay: 0.75, loanMonths: 6, loanRate: 0.12, friendAt: 40 } as const;
/** What an embassy asks to borrow: 3,000 denarii for a broken court's, 8,000 for one at the height of its power. */
export const doorLoan = (s: GameState, id: string): number => Math.round((3000 + (foreignView(s, id)?.might ?? 40) * 50) / 500) * 500;
/** What comes back for it: twelve in the hundred, the legal rate (Cicero allowed no more in Cilicia: Letters to Atticus
 *  5.21.13), to the hundred denarii. */
export const loanBack = (n: number): number => Math.round((n * (1 + DOOR.loanRate)) / 100) * 100;
const pctOf = (p: number): string => `${Math.round(p * 100)}%`;
const plain = (n: number): string => (n < 0 ? `−${-n}` : `${n}`);
/** An equestrian who has served Caesar in one of these posts is a man of standing in Rome. */
const STANDING_POSTS = ['procurator', 'praef_annonae', 'praef_classis', 'praef_aegypti', 'praef_praetorio'];

/** Would an envoy call on you now: from AD 14, Caesar in Rome (the embassies come where he is: not in a year the December
 *  line finds him abroad, caesarAbroad, R461) and you at home there, a senator or a man of standing (an equestrian who
 *  has served as procurator or prefect, a jurist, a guest-friend at a client or allied king's court), not exiled, not in
 *  command, not Caesar. */
export function doorOpen(s: GameState): boolean {
  const pc = player(s);
  const pr = reigningPrinceps(s);
  if (s.year < 14 || !pr || !caesarInRome(s, pr) || caesarAbroad(s) || !pc.alive || pc.exiled || !s.player.inRome || s.player.command || s.player.soldier) return false;
  if (pc.senator || s.player.calling?.id === 'jurist') return true;
  if ([...(s.player.postsHeld ?? []), s.player.post?.id ?? ''].some((p) => STANDING_POSTS.includes(p))) return true;
  return powersNow(s).some((d) => !!s.foreign?.[d.id]?.friend && (d.kind === 'kingdom' || d.kind === 'empire') && ['client', 'ally'].includes(footingIn(d, s.year)));
}

/** An embassy heard without you: from AD 14 a man of standing in Rome meets about half of them as one of their envoys at
 *  his door (at most once a year, and when his month has room); the rest are told together in December (heardWithout). */
export function unheard(s: GameState, def: PowerDef, ref: boolean): void {
  if (s.flags.fdoorYear !== s.year && s.pending.length <= 2 && doorOpen(s) && chance(s, DOOR.chance)) {
    queueDoor(s, def);
    return;
  }
  heardWithout(s, def, ref);
}

/** The envoy's name: a plain name of his people (engine/hospites.ts), never a noble history knows (Segestes was no envoy
 *  of Arminius) nor the man who reigns over them, nor (R461) a man your house knows already, who would come as himself. */
function envoyName(s: GameState, id: string): string {
  const king = (rulerNow(s, id) ?? '').split(' ')[0];
  // a plain name of his people in this year (engine/hospites.ts plainOf: not a Picts' name in AD 80)
  const names = plainOf(s, id).filter((n) => n !== king);
  const list = names.length ? names : hostNames(s, id);
  const fresh = list.filter((n) => !recordsNamed(s, id, n).length);
  return pick(s, fresh.length ? fresh : list) ?? 'One of the envoys';
}

/** The oldest age at which a court still sends a man to Rome. */
const ENVOY_AGE = 70;
/** An envoy of this court your house helped at its door before (R461: engine/exteri.ts, role 'envoy'), living, not past
 *  the age to travel, and not its ruler now: his court sends him back, as Jonathan and Simon sent Numenius to Rome again
 *  and again (1 Maccabees 12.16, 14.22–24, 15.15–24), and he comes to the house he knows. The latest met, if several. */
export function oldEnvoy(s: GameState, id: string): Exterus | undefined {
  const king = plainName(rulerNow(s, id) ?? '');
  return exteriOf(s, id).filter((x) => x.role === 'envoy' && x.since < s.year && diesOf(x) > s.year && s.year - bornOf(x) <= ENVOY_AGE && x.name !== king
    && !/turned away/.test(x.notes[x.notes.length - 1]?.t ?? '')).pop();
}
/** What he remembers of your house, from the last thing his record says passed at your door ("you lent him what he
 *  asked"), as a clause. */
function doorMemory(x: Exterus): string {
  const n = [...x.notes].reverse().find((v) => /your door|your word|lent him|your house with his embassy|your letter|Caesar's accounts/.test(v.t))?.t;
  if (!n) return 'your house did what it could for him';
  return /^you\b/.test(n) ? n : `he ${n}`;
}

function queueDoor(s: GameState, def: PowerDef): void {
  s.flags.fdoorYear = s.year;
  const back = oldEnvoy(s, def.id);
  const c: Ctx = { power: def.id, name: back ? back.name : envoyName(s, def.id) };
  if (back) { c.back = 1; c.since = back.since; c.memory = doorMemory(back); }
  if (s.sflags.fdoorLoan) c.owed = 1; // one loan at a time
  c.o = rollOpening(s, 'fdoor', DOOR_OPEN, c);
  c.ask = rollOpening(s, 'fdoorAsk', ASKS, c);
  if (askOf(c) === 'loan') c.loan = doorLoan(s, def.id);
  s.pending.push({ eventId: 'foreign_door', ctx: c });
}

/** A loan made at your door comes due (sflags.fdoorLoan: "power|denarii|absolute month due"): repaid with twelve in the
 *  hundred at the odds the scene gave, else lost; lost as well if their court has fallen or is at war with Rome. */
function doorDebt(s: GameState): void {
  const v = s.sflags.fdoorLoan;
  if (!v) return;
  const [id, amt, due] = v.split('|');
  if (absMonth(s) < Number(due)) return;
  delete s.sflags.fdoorLoan;
  const def = POWER_DEFS[id];
  const n = Number(amt) || 0;
  const open = !!def && stands(s, def) && !fighting(s, def);
  if (open && chance(s, DOOR.loanPay)) {
    log(s, `${cap(def.people)} keep faith: a ship brings back the ${fmt(n)} denarii your house lent their envoys in Rome, with twelve in the hundred for the use of it (${fx.money(s, loanBack(n))}).`, 'good');
    return;
  }
  const why = open ? 'their treasury, they write, has other debts to pay first' : def && stands(s, def) ? 'their people are at war with Rome' : 'their court has fallen';
  log(s, `The ${fmt(n)} denarii your house lent the envoys of ${def ? def.people : 'a foreign court'} in Rome will not come back: ${why}.`, 'bad');
}

type Ask = 'word' | 'loan' | 'lodge' | 'letter' | 'publican';
const ASK_KEYS: Ask[] = ['word', 'loan', 'lodge', 'letter', 'publican'];
const askOf = (c: Ctx): Ask => ASK_KEYS[Number(c.ask)] ?? 'word';
const envoyOf = (c: Ctx): string => String(c.name ?? 'The envoy');
const courtKind = (c: Ctx): string => defOf(c)?.kind ?? 'kingdom';
const whoSent = (s: GameState, c: Ctx): string => { const d = defOf(c); return d ? sender(s, d) : 'a foreign court'; };
const loanOf = (s: GameState, c: Ctx): number => Number(c.loan) || doorLoan(s, String(c.power));
/** Influence a request costs to grant, and the attitude to Rome it wins (Caesar's answer the kinder for it). */
const ASK_INF: Partial<Record<Ask, number>> = { word: DOOR.wordInf, letter: DOOR.letterInf, publican: DOOR.publicanInf };
const ASK_ATT: Partial<Record<Ask, number>> = { word: DOOR.att, publican: DOOR.att };

/** A court Rome first dealt with no more than this many years ago still knows Rome only by hearsay, and Rome it (R461). */
export const HEARSAY_YEARS = 30;
const newToRome = (s: GameState, c: Ctx): boolean => { const fc = FIRST_CONTACT[String(c.power)]; return !!fc && s.year - fc.year <= HEARSAY_YEARS; };
const sinceOf = (c: Ctx): string => yearLabel(Number(c.since));
const memoryOf = (c: Ctx): string => String(c.memory ?? 'your house did what it could for him');

/** How the envoy comes to your door, by the kind of court that sent him (rolled when he comes, never the last one): a
 *  stranger's way only for a stranger, a known man's for one your house has helped before (ctx.back, R461). */
const DOOR_FIRST: Opening[] = [
  // the King of Kings' envoys
  { ok: (_s, c) => courtKind(c) === 'empire', text: (s, c) => `Among the clients in your atrium at first light stands a man in trousers and a long-sleeved coat, with a gold ring on every finger: ${envoyOf(c)}, one of the envoys of ${whoSent(s, c)}. His embassy has waited on Caesar since the spring, and he has learned that in Rome nothing moves without a Roman of rank behind it.` },
  { ok: (_s, c) => courtKind(c) === 'empire', text: (s, c) => `Your porter wakes you early: there are ${adjOf(defOf(c)?.people ?? 'strangers')} horses in the street, and their riders will not wait among the clients. ${envoyOf(c)}, of the embassy of ${whoSent(s, c)}, comes to your door before anyone else, as the men of his country call on a friend, with a basket of dates and a request.` },
  // a far kingdom that knows Rome only by hearsay (Strabo 17.1.54): in its first generation of dealings with Rome
  { ok: (s, c) => courtKind(c) === 'kingdom' && newToRome(s, c), text: (s, c) => `${envoyOf(c)}, one of the envoys of ${whoSent(s, c)}, knows Rome only by hearsay. When the embassy landed at Puteoli it did not know where Caesar lived or whom to ask, and a freedman of yours who was there on your business brought them up the road and gave them your name. Now ${envoyOf(c)} stands among your morning callers with a gift wrapped in a cloth.` },
  // a client king afraid he has paid Caesar too little court (Archelaus, AD 17: Tacitus, Annals 2.42)
  // only where a king is named this year: a kingdom whose king the sources do not name has no "king" to call to Rome
  // (consultant 37, L10: the Armenians in AD 107, Meroë in AD 282)
  { ok: (s, c) => courtKind(c) === 'kingdom' && s.year >= 18 && !!rulerNow(s, String(c.power)), text: (s, c) => `${envoyOf(c)}, the envoy of ${whoSent(s, c)}, comes to your salutation grey from a bad night. Word has come from home that Caesar thinks ${master(s, c)} slow to pay ${hisOf(s, c).his} respects, and a king who has displeased Caesar can be called to Rome to answer for it, as the old king of Cappadocia was. He is here to see that his own is not.` },
  { ok: (_s, c) => courtKind(c) === 'kingdom' || courtKind(c) === 'empire', text: (s, c) => `Among the clients in your atrium at first light is a man in the dress of his own country, with a royal seal on a cord round his neck: ${envoyOf(c)}, of the embassy of ${whoSent(s, c)}. He waits his turn like any client, and when it comes he asks to speak with you alone.` },
  // a people Rome knows only by hearsay (Suetonius, Augustus 21.3): in their first generation of dealings with Rome
  { ok: (s, c) => courtKind(c) === 'tribes' && newToRome(s, c), text: (s, c) => `Your porter comes in uneasy: two men at the door in trousers and fur cloaks, with an interpreter, asking for you by name. They are envoys of ${whoSent(s, c)}, whom most of Rome knows only by hearsay, and ${envoyOf(c)}, the elder, had your name from a trader on the frontier.` },
  { ok: (_s, c) => courtKind(c) === 'tribes', text: (s, c) => `${envoyOf(c)} has been in Rome a month with the embassy of ${whoSent(s, c)}: long enough to find the baths and lose his money at dice, not long enough to be heard by Caesar twice. He comes to your salutation with the other clients, a head taller than any of them, and waits his turn.` },
  { ok: (_s, c) => courtKind(c) === 'tribes', text: (s, c) => `The envoys of ${whoSent(s, c)} have been shown the sights of Rome while they wait on Caesar, and ${envoyOf(c)} has decided that the only sight worth the journey is a Roman who can get things done. He comes to your door at dawn with an interpreter and a bale of furs.` },
  // a city that lives by its trade
  { ok: (_s, c) => courtKind(c) === 'city' || courtKind(c) === 'league', text: (_s, c) => `${envoyOf(c)}, a merchant of ${defOf(c)?.name ?? 'a free city'} who has come with its embassy to Caesar, is at your morning salutation in a cloak of good purple. His city lives by its trade and its friends, and he has come to make one.` },
  { ok: (_s, c) => courtKind(c) === 'city' || courtKind(c) === 'league', text: (s, c) => `The envoys of ${whoSent(s, c)} are men of business, and ${envoyOf(c)}, the youngest of them, does his business early: he is at your door before your clients, with letters from his city's council and a list of what it needs.` },
  // any court: waiting on Caesar (Philo, Embassy to Gaius 181, 351–367)
  { text: (s, c) => `${envoyOf(c)}, of the embassy of ${whoSent(s, c)}, has followed Caesar's household for a month, from the Palatine to the gardens and back, and had one hearing and a wave of the hand for his pains. This morning he tries a different door, and it is yours.` },
];
/** The envoy your house helped before, sent back to Rome by his court (Numenius: 1 Maccabees 12.16, 14.22–24, 15.15). */
const DOOR_BACK: Opening[] = [
  { text: (s, c) => `${envoyOf(c)} is back in Rome with a new embassy from ${whoSent(s, c)}, greyer than when he first came to your door in ${sinceOf(c)} and better dressed. He has not forgotten that ${memoryOf(c)}, and he comes to your salutation before he goes to any other house.` },
  { text: (s, c) => `Your porter knows the man at the door before he gives his name: ${envoyOf(c)}, of the embassy of ${whoSent(s, c)}, who first came to this house in ${sinceOf(c)}. His court has sent him to Rome again because he knows the way to a Roman door, and yours is the first he knocks on.` },
  { text: (_s, c) => `${envoyOf(c)} has come back. He was here in ${sinceOf(c)} with another embassy from ${defOf(c)?.people ?? 'his people'}, and ${memoryOf(c)}; now he waits among your clients with a gift from home and a new request, as a man who knows the house.` },
];
/** All the ways, the stranger's first (their places kept for scenes already queued), then the known man's. */
const DOOR_OPEN: Opening[] = [
  ...DOOR_FIRST.map((o): Opening => ({ ok: (s, c) => !c.back && (!o.ok || o.ok(s, c)), text: o.text })),
  ...DOOR_BACK.map((o): Opening => ({ ok: (s, c) => !!c.back && (!o.ok || o.ok(s, c)), text: o.text })),
];

/** What he asks of you (ctx.ask, rolled when he comes, never the last thing asked in a life when another fits). */
const ASKS: Opening[] = [
  { text: (_s, c) => `The embassy has been heard once and told to wait. What ${envoyOf(c)} asks is a word from you to a friend who sits in Caesar's council, so that when their business comes up again someone in the room will speak for it.` },
  { ok: (_s, c) => !c.owed, text: (s, c) => `The embassy has been in Rome longer than anyone at home expected, the presents for Caesar's freedmen have cost more than the presents for Caesar, and the money is gone. ${envoyOf(c)} asks for a loan of ${fmt(loanOf(s, c))} denarii until the revenues of ${master(s, c)} are counted and a ship can bring the silver, and offers twelve in the hundred.` },
  { text: (s, c) => `They were lodged at first with a Greek freedman near the Forum, who has since let their rooms to a richer embassy. ${envoyOf(c)} asks for a house to lodge in until Caesar sends them home: a roof, a kitchen, and a door that ${envoysOf(s, c)} need not be ashamed to come out of.` },
  { text: (_s, c) => `${envoyOf(c)} asks for a letter of introduction, in your hand and under your seal, to the men about Caesar who decide whose petition is read first. A Roman name on the outside of a letter opens doors that gifts do not.` },
  // the frontier's customs, farmed by companies (Tacitus, Annals 13.50–51)
  { ok: (s, c) => besideRome(s, c), text: (_s, c) => `${envoyOf(c)} has come about the toll-collectors. The company that farms the customs on the frontier stops their merchants at the river and the passes, opens every bale and takes its toll twice over, and he asks you to carry their complaint where a stranger's never reaches: to the men who keep Caesar's accounts.` },
];

const GRANT_TEXT: Record<Ask, (s: GameState, c: Ctx) => string> = {
  word: () => 'You write a note to a friend who sits in Caesar\'s council, and at the next hearing a voice by the wall speaks up for the embassy',
  loan: (_s, c) => `Your steward counts out the silver, and ${envoyOf(c)} puts his mark to the tablet`,
  lodge: () => 'The embassy moves into your house with its baggage, its interpreter and a cook of its own, and half Rome hears where it lodges',
  letter: (_s, c) => `You write the letter yourself and seal it with your ring. ${envoyOf(c)} reads the outside twice, as if it were the inside`,
  publican: () => 'You carry their complaint to the men who keep Caesar\'s accounts, and the company\'s agents on the frontier are told to read their contract again',
};

/** For the hint: the guest-friend a granted request would bring (the envoy himself, when their regard for you reaches
 *  DOOR.friendAt and you have no guest-friend at their court), or how far off it is. */
function tieNote(s: GameState, c: Ctx): string {
  const f = foreignView(s, String(c.power));
  if (!f || f.friend) return '';
  const y = f.you ?? 0, to = clamp(Math.round(y + DOOR.grant), -100, 100);
  return to >= DOOR.friendAt ? `${envoyOf(c)} your guest-friend (their regard for you reaches ${plain(to)})` : `at ${DOOR.friendAt} he would offer you guest-friendship (now ${plain(y)} → ${plain(to)})`;
}
/** The envoy becomes your guest-friend, as abroad_hospes makes one: one to a court. */
function befriendEnvoy(s: GameState, c: Ctx): string {
  const id = String(c.power), def = POWER_DEFS[id];
  const f = foreignOf(s, id);
  if (!def || f.friend || (f.you ?? 0) < DOOR.friendAt) return '';
  f.friend = envoyOf(c);
  knowExterus(s, id, f.friend, 'envoy', { token: true, note: 'broke a guest-token with you at your door in Rome' });
  s.sflags[`abroadNews_${id}`] = rulerNow(s, id) ?? '';
  s.player.houseHistory.push(`${yearLabel(s.year)}: guest-friendship was sworn with ${f.friend}, a noble of ${def.people}.`);
  return `Before he goes he breaks a little bronze token in two and gives you half: ${f.friend} of ${def.people} is your guest-friend, and his house is yours`;
}
function grantBar(s: GameState, c: Ctx): string | null {
  const a = askOf(c);
  const inf = ASK_INF[a];
  if (inf !== undefined && s.player.influence < inf) return `You have too little influence to spend on it (${inf} needed).`;
  const cost = a === 'loan' ? loanOf(s, c) : a === 'lodge' ? DOOR.lodge : 0;
  return cost && s.player.money < cost ? `You need ${fmt(cost)} denarii.` : null;
}
function grantHint(s: GameState, c: Ctx): string {
  const a = askOf(c);
  const cost = a === 'loan' ? `−${fmt(loanOf(s, c))} denarii now; in ${DOOR.loanMonths} months, ${pctOf(DOOR.loanPay)} they repay ${fmt(loanBack(loanOf(s, c)))} denarii, else nothing`
    : a === 'lodge' ? `−${fmt(DOOR.lodge)} denarii for their keep, dignitas +${DOOR.lodgeDig}`
      : `Influence −${ASK_INF[a] ?? 0}`;
  const att = ASK_ATT[a];
  return fx.join(cost, `their regard for you +${DOOR.grant}`, att ? `their attitude to Rome +${att}` : '', tieNote(s, c));
}
function grant(s: GameState, c: Ctx): string {
  const a = askOf(c);
  const id = String(c.power);
  const f = foreignOf(s, id);
  const parts = [GRANT_TEXT[a](s, c)];
  if (a === 'loan') {
    const n = loanOf(s, c);
    parts.push(fx.money(s, -n));
    s.sflags.fdoorLoan = `${id}|${n}|${absMonth(s) + DOOR.loanMonths}`;
  } else if (a === 'lodge') parts.push(fx.money(s, -DOOR.lodge), fx.dignitas(s, DOOR.lodgeDig));
  else parts.push(fx.influence(s, -(ASK_INF[a] ?? 0)));
  parts.push(said('their regard for you', bumpYou(f, DOOR.grant), DOOR.grant));
  const att = ASK_ATT[a];
  if (att) parts.push(said('their attitude to Rome', bump(f, 'attitude', att), att));
  // your house knows him now, and he it: if his court sends him again, he comes back to this door (R461)
  knowExterus(s, id, envoyOf(c), 'envoy', { note: GRANT_NOTE[a] });
  return fx.join(...parts, befriendEnvoy(s, c));
}
/** What his record keeps of a granted request (each read by engine/exteri.ts for his own regard for your house). */
const GRANT_NOTE: Record<Ask, string> = {
  word: 'had his people heard in Caesar\'s council on your word',
  loan: 'you lent him what he asked at your door in Rome',
  lodge: 'lodged in your house with his embassy',
  letter: 'asked for your letter to the men about Caesar, and had it',
  publican: 'had his people heard by the men who keep Caesar\'s accounts',
};

/** Who sent the envoy, for what Caesar keeps to himself when you send him away (R482): a king (a kingdom, the King of
 *  Kings, or a people led this year by a ruler with a king's or a queen's title), the chiefs of a people of cantons, or
 *  a city or league that governs itself (data/powers.ts civicPower). Under the emperors Caesar gave kings their crowns
 *  and his friendship (Res Gestae 33; Tacitus, Annals 2.42), heard the chiefs of peoples beyond the frontier himself, as
 *  Nero heard the Frisian chiefs Verritus and Malorix (Annals 13.54), and gave a city its freedom or took it away, as
 *  Claudius took the Rhodians' and gave it back (Dio 60.24.4; Annals 12.58). */
type Rule = 'king' | 'chiefs' | 'city';
function ruleOf(s: GameState, c: Ctx): Rule {
  const d = defOf(c);
  if (!d) return 'king';
  if (civicPower(d)) return 'city';
  if (d.kind === 'kingdom' || d.kind === 'empire') return 'king';
  return rulerNow(s, d.id) && /king|queen/i.test(titleOf(s, d)) ? 'king' : 'chiefs';
}
const AWAY: Record<Rule, { label: string; caesar: string; said: string }> = {
  king: { label: 'Send him away: the friendship of kings is Caesar\'s to give.', caesar: 'he keeps the friendship of kings for himself',
    said: 'the friendship of kings is Caesar\'s to give, and no private man\'s' },
  chiefs: { label: 'Send him away: what his chiefs want of Rome, they must ask of Caesar.', caesar: 'he keeps Rome\'s dealings with the chiefs beyond the frontier for himself',
    said: 'what the chiefs of his people want of Rome they must ask of Caesar, and of no private man' },
  city: { label: 'Send him away: a free city\'s privileges are Caesar\'s to grant.', caesar: 'he keeps the privileges of the free cities for himself',
    said: 'a free city\'s privileges are Caesar\'s to grant, and no private man\'s' },
};

const DOOR_EV: Record<string, EventDef> = {
  foreign_door: {
    id: 'foreign_door', image: '🚪',
    title: (_s, c) => `An Envoy from ${defOf(c)?.name ?? 'Abroad'} at Your Door`,
    valid: (s, c) => { const d = defOf(c); return !!d && stands(s, d) && !fighting(s, d) && !!reigningPrinceps(s) && s.player.inRome && !player(s).exiled && !s.player.command; },
    text: (s, c) => {
      const d = defOf(c);
      const f = d ? foreignView(s, d.id) : undefined;
      const ask = (ASKS[Number(c.ask)] ?? ASKS[0]).text(s, c);
      const court = d && f ? `\n\n${cap(d.people)} are ${attitudeWord(f.attitude)}. ${regardWord(f.you)}${f.friend ? ` Your guest-friend ${f.friend} is one of them.` : ''}` : '';
      return `${openingText(DOOR_OPEN, s, c)}\n\n${ask}${court}`;
    },
    options: [
      { label: 'Do what he asks.', hint: (s, c) => grantHint(s, c), blocked: (s, c) => grantBar(s, c), effect: (s, c) => grant(s, c) },
      { label: 'Hear him out kindly, and promise nothing.',
        hint: (s, c) => `Their regard for you +${DOOR.hear + tongueRegard(s, String(c.power))}${regardNote(s, String(c.power))}`,
        effect: (s, c) => { const h = DOOR.hear + tongueRegard(s, String(c.power)); return fx.join(`You hear ${envoyOf(c)} out, give him wine and good advice, and promise nothing. He has been in Rome long enough to know what that is worth, and thanks you all the same`, said('their regard for you', bumpYou(foreignOf(s, String(c.power)), h), h)); } },
      // what Caesar keeps for himself, by who sent the envoy: a king, a people's chiefs, a free city (R482)
      { label: 'Send him away: the friendship of kings is Caesar\'s to give.', labelFn: (s, c) => AWAY[ruleOf(s, c)].label,
        hint: (s, c) => fx.join(`Their regard for you ${sgn(DOOR.away)}`, reigningPrinceps(s) ? `Caesar's opinion +${DOOR.awayCaesar} (${AWAY[ruleOf(s, c)].caesar})` : ''),
        effect: (s, c) => {
          const y = bumpYou(foreignOf(s, String(c.power)), DOOR.away);
          const pr = reigningPrinceps(s);
          if (pr) addOpinion(pr, DOOR.awayCaesar);
          // a man your house helped before remembers the door that shut on him (R461)
          if (c.back) knowExterus(s, String(c.power), envoyOf(c), 'envoy', { note: 'was turned away from your door in Rome' });
          return fx.join(`You tell ${envoyOf(c)} that ${AWAY[ruleOf(s, c)].said}. He bows and goes to try another door${pr ? '; Caesar, when he hears of it, approves' : ''}`, said('their regard for you', y, DOOR.away), pr ? `Caesar's opinion +${DOOR.awayCaesar}` : '');
        } },
    ],
  },
};
Object.assign(EVENTS, DOOR_EV);

// ————— terms in the field —————
// A war won by your own legions ends at your tent: the beaten send their chief men to ask on what terms Rome will give
// them peace. The general shaped the peace, though the Senate (or Caesar) had to confirm it: Scipio dictated Carthage's
// terms after Zama (Livy 30.37), Caesar took hostages from the Helvetii and sent them home (Gallic War 1.27–28), Pompey
// gave Tigranes back his crown (Plutarch, Pompey 33), and Corbulo sent Tiridates on to Nero (Tacitus, Annals 15.29).
// The terms fit the foe. A people of chiefs and cantons has no crown to give back: Rome took hostages from it, built a
// fort on its river and a market under the fort's walls (Gallic War 1.27–28; Tacitus, Agricola 21). A king who keeps
// his crown keeps it as a gift of the Roman people (Plutarch, Pompey 33). A city keeps its walls, its laws and its own
// magistrates, or loses its fleet and pays by the year (Livy 30.37: Carthage, ten ships left and fifty years of silver).
export const TERMS = { easyAtt: 15, easyYou: 20, easyOpt: 2, hardAtt: 15, hardYou: 15, hardMight: 5, hardDig: 4, hardPop: 3, hardGold: 250_000, sendOpt: 3, sendCaesar: 4, sendYou: 5 };
const hardGold = (c: Ctx): number => TERMS.hardGold * Math.max(1, Math.min(3, Number(c.sev) || 1));
const fmt = (n: number): string => n.toLocaleString('en-US');

/** Who makes the peace: a people of chiefs and cantons, a king who wears his crown this year, a kingdom whose throne
 *  stands empty, or a city or league that lives by its walls and its laws. Fixed when the scene is queued (ctx.foe). */
export type Foe = 'tribes' | 'king' | 'throne' | 'city';
export function foeOf(s: GameState, def: PowerDef): Foe {
  if (def.kind === 'tribes') return 'tribes';
  if (def.kind === 'city' || def.kind === 'league') return 'city';
  return rulerNow(s, def.id) ? 'king' : 'throne';
}
const FOES: Foe[] = ['tribes', 'king', 'throne', 'city'];
const foeCtx = (s: GameState, c: Ctx): Foe => { const f = FOES.find((x) => x === c.foe); if (f) return f; const d = defOf(c); return d ? foeOf(s, d) : 'tribes'; };
/** The man who leads them, as he stood when they came (ctx.ruler), or who stands now. */
const rulerOfTerms = (s: GameState, c: Ctx): string | undefined => (c.ruler ? String(c.ruler) : (defOf(c) ? rulerNow(s, String(c.power)) : undefined));
const peopleOf = (c: Ctx): string => defOf(c)?.people ?? 'the beaten';
const whereOf = (s: GameState, c: Ctx): string => provinceNameIn(String(c.prov), s.year);
/** ', with word from Jugurtha, their king': the ruler who sent them, if one stands. */
const fromWord = (s: GameState, c: Ctx): string => { const d = defOf(c), r = rulerOfTerms(s, c); return d && r ? `, with word from ${r}, their ${titleOf(s, d)}` : ''; };

/** The peace your house made with a people, kept for the World tab and the map (sflags.peace_<power>: "year|easy or
 *  hard|the general's person id"): a house's peace outlives the man who made it. The id, not his name, is kept, so a
 *  cognomen won later does not turn your own peace into a stranger's; an older save's name is read as it was. */
export function markPeace(s: GameState, c: Ctx, kind: 'easy' | 'hard'): void {
  s.sflags[`peace_${String(c.power)}`] = `${s.year}|${kind}|${s.playerId}`;
}
export function peaceOf(s: GameState, id: string): { year: number; kind: 'easy' | 'hard'; by: string; mine: boolean } | undefined {
  const v = s.sflags[`peace_${id}`];
  if (!v) return undefined;
  const [y, k, who = ''] = v.split('|');
  const p = s.people[who];
  const by = p ? shortName(p) : who;
  const mine = p ? who === s.playerId : who === shortName(player(s));
  return { year: Number(y), kind: k === 'hard' ? 'hard' : 'easy', by, mine };
}

/** How many ways a people of cantons tells its peace (termsBody, easyWords, hardWords), and the frame of every terms
 *  scene (TERMS_FRAME). */
const TRIBE_TELLINGS = 5;
/** Beaten in the field, the beaten send to your tent (a scene). A king, a throne or a city: an opening rolled among those
 *  that fit, never the last one. A people of cantons: its openings and its tellings of the terms go round in turn
 *  (flags.ftermsTribes counts its peaces in a life; the openings start from a point rolled once, ftermsTribesAt), so
 *  five peaces with such peoples never repeat a word of each other. The frame goes round for every foe (ftermsN). */
export function queueTerms(s: GameState, def: PowerDef, prov: string, sev: number, camp?: CampEnd): void {
  const c: Ctx = { power: def.id, prov, sev, foe: foeOf(s, def) };
  const r = rulerNow(s, def.id);
  if (r) c.ruler = r;
  const k = s.flags.ftermsN ?? 0;
  s.flags.ftermsN = k + 1;
  c.f = k % TERMS_FRAME.length;
  if (c.foe === 'tribes') {
    const n = s.flags.ftermsTribes ?? 0;
    s.flags.ftermsTribes = n + 1;
    s.flags.ftermsTribesAt ??= randInt(s, 0, 59);
    c.v = n % TRIBE_TELLINGS;
    const fits = fitting(TERMS_OPEN, s, c);
    c.o = fits[(n + s.flags.ftermsTribesAt) % fits.length] ?? 0;
    s.flags.open_fterms = c.o;
  } else c.o = rollOpening(s, 'fterms', TERMS_OPEN, c);
  // the beaten are at your tent already (a treaty or a surrender, battle.ts enemy_envoys): their terms come next (R482)
  if (camp) { c.camp = camp; s.pending.unshift({ eventId: 'foreign_terms', ctx: c }); }
  else s.pending.push({ eventId: 'foreign_terms', ctx: c });
}

/** How a war under a power's name ended at your own tent (battle.ts enemy_envoys): a treaty granted to their envoys, or
 *  their surrender into the faith of the Roman people taken (ctx.camp). */
export type CampEnd = 'treaty' | 'deditio';

/** The power whose war under its own name this is (watchWars follows it: sflags fw_<power>), if its beaten could come to
 *  your tent for terms the moment it ends: the power stands, Rome fights it nowhere else, and you command the war's
 *  province (R482). */
export function campTermsFor(s: GameState, war: War): PowerDef | undefined {
  const def = Object.values(POWER_DEFS).find((d) => s.sflags[`fw_${d.id}`]?.split('|')[0] === war.id);
  if (!def || !stands(s, def) || s.player.command?.province !== war.province) return undefined;
  const words = [def.name, stem(def.people), adjOf(def.people)];
  const elsewhere = s.world.wars.some((w) => w.id !== war.id && ((!!def.warName && w.name === def.warName) || (!!w.hist && words.some((x) => w.name.includes(x)))));
  return elsewhere ? undefined : def;
}

/** One war, one peace (R482). Your war under a power's name ends at your tent (battle.ts enemy_envoys: a treaty granted,
 *  or their surrender taken), so its peace is told now, and their terms are the next scene, the war's one settlement.
 *  The tracker is cleared either way, so watchWars does not find the war gone next month and send them to your tent
 *  again with a second set of terms. True if the terms scene comes; false if the war was no power's, or no terms can be
 *  made here (campTermsFor): then the treaty or the surrender settles it alone. Call it after military.ts endWar, in the
 *  same effect. */
export function termsAtCamp(s: GameState, war: War, how: CampEnd): boolean {
  const def = Object.values(POWER_DEFS).find((d) => s.sflags[`fw_${d.id}`]?.split('|')[0] === war.id);
  if (!def) return false;
  const terms = !!campTermsFor(s, war);
  const key = `fw_${def.id}`;
  const [, prov = war.province, sev] = (s.sflags[key] ?? '').split('|');
  delete s.sflags[key];
  delete s.flags[key];
  if (!stands(s, def)) return false;
  makePeace(s, def, prov, true, true, terms);
  if (terms) queueTerms(s, def, prov, Number(sev) || war.severity || 1, how);
  return terms;
}

/** What the terms at your tent would give, for the choice that opens them (battle.ts enemy_envoys): the main numbers of
 *  each, as the terms scene's own choices show them in full. */
export function campTermsHint(s: GameState, war: War): string {
  const def = campTermsFor(s, war);
  const sev = Number((def ? s.sflags[`fw_${def.id}`] ?? '' : '').split('|')[2]) || war.severity || 1;
  return `easy terms (their attitude to Rome +${TERMS.easyAtt}, their regard for you +${TERMS.easyYou}) or hard terms (the treasury +${fmt(hardGold({ sev }))} denarii, dignitas +${TERMS.hardDig}, popularity +${TERMS.hardPop})`;
}
// the envoys' scene in battle.ts reads these through its campTerms (it cannot import this module: see the imports)
Object.assign(campTerms, { power: (s: GameState, w: War) => campTermsFor(s, w)?.id, hint: campTermsHint, open: termsAtCamp });

/** How the envoys come: three ways for any foe (one under olive branches wound with wool: Livy 30.36.4), one only from
 *  a king, and two only from a people of cantons. */
const TERMS_OPEN: Opening[] = [
  { text: (s, c) => `The war in ${whereOf(s, c)} is over. ${cap(peopleOf(c))} send their chief men to your tent${fromWord(s, c)}. They come bareheaded, with gifts they hope you will not call tribute, and ask on what terms the Roman people will give them peace.` },
  { text: (s, c) => `Your pickets bring in a little column under olive branches wound with wool: envoys of ${peopleOf(c)}${fromWord(s, c)}, come to ask the price of peace. They lay their gifts at the foot of your tribunal and wait for you to speak first.` },
  { text: (s, c) => `Three days after the last fight in ${whereOf(s, c)}, envoys of ${peopleOf(c)} are at your camp gate before the dew is off the grass${fromWord(s, c)}. The soldiers who beat them make a lane to your tent and say nothing, and the envoys keep their eyes on the ground.` },
  { ok: (s, c) => foeCtx(s, c) === 'king' && !!defOf(c), text: (s, c) => `A herald rides into your camp under truce with a letter sealed with the royal ring of ${defOf(c)!.name}, and two boys of the royal house behind him as a pledge. ${rulerOfTerms(s, c) ?? 'Their ruler'} asks for peace, and asks it of you, not of Rome.` },
  { ok: (s, c) => foeCtx(s, c) === 'tribes', text: (s, c) => `The envoys of ${peopleOf(c)} come to your camp on foot${fromWord(s, c)}, leading their horses by the bridle and driving a few head of cattle before them as a gift. Their spokesman asks through your interpreter what Rome will take for peace, and the others watch your face, not his.` },
  { ok: (s, c) => foeCtx(s, c) === 'tribes', text: (s, c) => `A dozen men of ${peopleOf(c)} are brought to your tribunal unarmed${fromWord(s, c)}, in cloaks pinned with bronze and with gold at their necks. Their spokesman does not kneel and does not beg: he asks what the Roman people want of them, and says that his people will hear it.` },
];

/** The beaten at your tent already (ctx.camp, R482): your answer to their envoys, or the surrender they made, opens
 *  their terms in place of an opening, three ways each in turn (ctx.f). A people that surrendered into the faith of the
 *  Roman people gave it their towns, fields, water, boundaries and shrines, all things divine and human, and what Rome
 *  then gave back was its terms (Livy 1.38.2; Polybius 36.4.1–3). */
const CAMP_OPEN: Record<CampEnd, ((s: GameState, c: Ctx) => string)[]> = {
  treaty: [
    (s, c) => `You tell the envoys of ${peopleOf(c)} that the Roman people will give them peace, and they ask its price. The war in ${whereOf(s, c)} is over, and the articles are yours to dictate, here in your own tent.`,
    (s, c) => `Peace, you tell them, and the oldest of the envoys of ${peopleOf(c)} covers his face with his cloak. Then they sit down in your tent to hear what it will cost them: the war in ${whereOf(s, c)} is over, and the price is yours to name.`,
    (s, c) => `The envoys of ${peopleOf(c)} have their answer, and it is peace. They stay in your tent to learn its price, while the word goes round your camp that the war in ${whereOf(s, c)} is over and the general will dictate the terms himself.`,
  ],
  deditio: [
    (_s, c) => `${cap(peopleOf(c))} have given themselves into the faith of the Roman people: their persons, their fields, their towns and their gods are Rome's to dispose of. Their chief men wait in your tent to hear what Rome will give back to them.`,
    (_s, c) => `The surrender is made in the old words: ${peopleOf(c)} give the Roman people their towns, their fields, their water, their boundary stones and their shrines, and themselves. Their chief men stand in your tent now, to learn what Rome will hand back.`,
    (_s, c) => `By the law of surrender all that ${peopleOf(c)} have is Rome's now, down to their gods. Their chief men wait in your tent with their heads bare, to hear how much of it you will give back to them, and on what terms.`,
  ],
};
/** How the terms scene opens: at your tent already (ctx.camp), or the envoys' coming (TERMS_OPEN). */
function termsOpening(s: GameState, c: Ctx): string {
  const camp = c.camp === 'treaty' || c.camp === 'deditio' ? CAMP_OPEN[c.camp] : undefined;
  return camp ? camp[(Number(c.f) || 0) % camp.length](s, c) : openingText(TERMS_OPEN, s, c);
}

/** What a peace at the tent means, said five ways in turn (ctx.f): `who` confirms it; `friend` is the friend it makes. */
const TERMS_FRAME: ((who: string, friend: string) => string)[] = [
  (who, friend) => `A peace made in the field is the general's to shape, though ${who} must confirm it. Easy terms make a grateful neighbour and ${friend}; hard terms fill the treasury and the Forum's mouth, and leave a grudge across the frontier.`,
  (who, friend) => `The peace is yours to shape here, and ${who} will be asked only to confirm it. Be generous, and you have ${friend} and a quiet border; be hard, and the treasury and the crowd will thank you while the beaten nurse their grudge.`,
  (who, friend) => `${cap(who)} must confirm whatever you decide, but it is you they will remember. Terms that spare them make ${friend} and a quiet frontier; terms that strip them fill the treasury and please the Forum, and leave men across the border waiting for their day.`,
  (who, friend) => `It is the general's peace until ${who} confirms it, and the general's name it carries afterwards. Mild terms win a grateful neighbour and ${friend}; hard terms win silver, glory in the Forum, and a grudge across the frontier.`,
  (who, friend) => `Whatever you dictate today, ${who} will be asked to confirm, and the beaten will remember who dictated it. Spare them, and you gain ${friend}; break them, and the treasury gains, the Forum cheers, and the frontier waits.`,
];

/** A people of cantons, told a different way at each peace in a life (ctx.v): who speaks for them (no one man; a king
 *  who leads chiefs; a war leader with no crown), then Rome's way with such a people. The first telling is the old one. */
function tribesBody(s: GameState, c: Ctx): string {
  const d = defOf(c);
  const r = rulerOfTerms(s, c) ?? '';
  const title = d ? titleOf(s, d) : 'chief';
  const P = peopleOf(c), town = d ? seatIn(d, s.year).name : 'their country';
  const v = (Number(c.v) || 0) % TRIBE_TELLINGS;
  const { his, he } = hisOf(s, c);
  const him = his === 'her' ? 'her' : 'him';
  const none = [
    `No one man rules ${P}: the envoys are the old men of a dozen cantons, each anxious that you know his own warriors fought least, and what one swears the next may not keep.`,
    `${cap(P)} have no one man to speak for all of them, so every canton has sent its own envoy, and the interpreter is kept busy: each names his own valley, his own oath and his own price, and looks sideways at the others while he does it.`,
    `The envoys argue among themselves before your tribunal before they remember to argue with you. ${cap(P)} follow no single chief this year, and each canton will keep the peace its own men swear to, and no other.`,
    `Every canton of ${P} has sent its own men, and the oldest speaks first only because the others let him. What he swears binds his own people, he says; for the rest, you must ask the rest.`,
    `${cap(P)} came to the war together and come to the peace one canton at a time: a chief's brother, a priest, a grey old man with gold on his arms who says he speaks for three valleys and is contradicted by the man beside him.`,
  ];
  const royal = [
    `${r} led them in the war, but among ${P} a ${title} leads chiefs who may go home when they please: the old men of ${town} who came with the royal word speak for their own cantons first.`,
    `${r} sends ${his} word by the old men of ${town}, but among ${P} a ${title} is followed while it pleases the chiefs, and each envoy thinks of his own canton's price before their ${title}'s.`,
    `The ${title}'s word comes with them, and they hand it over as though it settled nothing: ${r} leads ${P} in war, but the chiefs who fought for ${him} will judge the peace by their own share of it.`,
    `They come in ${r}'s name, but they talk of their own valleys: among ${P} a ${title} is followed while ${he} wins, and every man in this embassy is thinking of what happens when ${he} stops.`,
    `${r} has stayed in ${town} and sent the men ${he} trusts least, so that they will be the ones to bow. They speak for their ${title} in public and for their cantons in private, and want both kinds of answer.`,
  ];
  const chosen = [
    `${r} led them in the war, but he wears no crown: the old men of ${town} who came with his word say the cantons chose him for the fighting and may choose another.`,
    `${r} commanded them in the war because the cantons chose ${him} to, and the envoys say so twice: what ${he} promises they will keep while ${he} leads, and ${he} leads while they let ${him}.`,
    `The envoys bring ${r}'s greeting and very little of ${his} authority. Among ${P} a ${title} is chosen for a war and judged by its end, and this end has not gone well for ${him}.`,
    `${r} sent them, but it is the old men of ${town} who will swear, and they make it plain that a ${title} who has lost a war may not be ${title} at the next feast.`,
    `They speak of ${r} as a man they followed, not one they obey: the cantons raised ${him} for the fighting, and now that it is over each canton wants its own terms.`,
  ];
  const way = [
    'Rome\'s way with such a people is hostages, a fort on their river and a market under its walls, where they will learn to want what Rome sells.',
    'From a people of cantons Rome takes three things, each worth more than tribute: the sons of their chief men, a hill above their crossing for a fort, and a market under it where they will come to want Roman wine and Roman silver.',
    'A people with no treasury pays in other coin: hostages for its good faith, a fort to watch its river, and a market under the walls, where peace becomes a habit sooner than an oath.',
    'Such peoples are held with hostages in Roman hands, a garrison on their river and a market at the garrison\'s gate; the market does the most work, and costs the least.',
    'What binds a people of cantons is not a bronze tablet on the Capitol but hostages they love, a fort they can see from their fields, and a market they will not want to lose.',
  ];
  return `${(!r ? none : /king|queen/i.test(title) ? royal : chosen)[v]} ${way[v]}`;
}
/** Easy terms for a people of cantons, five ways (each gives what the label promises: hostages, a fort and a market, and
 *  their own chiefs). */
const TRIBE_EASY: string[] = [
  'You take fifty hostages, the sons of their first men, to be raised in Rome\'s ways; you mark out a fort above their river crossing and a market under its walls where they may sell their cattle and buy wine. The rest is theirs: their cantons, their chiefs and their gods. They swear the peace on their own altars, and look at you as men look at a patron',
  'Fifty boys of their best families go to Rome as hostages, to learn Latin and Roman manners; a cohort will hold a fort on the hill above their ford, and a market under its walls will buy their hides and sell them wine and bronze. Their chiefs keep their cantons and their councils. The old men swear by their own gods, and the youngest of them asks your name, to remember it',
  'You ask for the sons of their chiefs as hostages, ground for a fort where their river can be watched, and a market at its gate open to Roman traders; their chiefs, their land and their gods you leave as you found them. The envoys swear, surprised to be let off so lightly, and their surprise will travel home faster than they do',
  'The terms are short: hostages from every canton, a fort above the crossing, a market below it, and their own chiefs to rule them under Rome\'s eye. They swear by their own gods, and go home to tell their cantons that the Roman general can be dealt with',
  'You fix the hostages at fifty and let the cantons choose them; you set the fort where your engineers want it and the market where their traders do; their chiefs keep their halls and their feasts. It is the kind of peace a people remembers, and they will remember who gave it',
];
/** Hard terms for a people of cantons, five ways (each takes what the label says: their arms, their best land, and the
 *  sons of their chiefs; `who` sends the colony). */
const TRIBE_HARD: ((who: string) => string)[] = [
  (who) => `You have their arms piled before your tribunal and take the sons of their chiefs as hostages; their best land goes to the colony ${who} will send, and their tribute is fixed in cattle and silver by the year. They agree to all of it, because they must`,
  (who) => `Their arms are carried out and heaped before your tribunal until the pile is taller than a man; the sons of their chiefs go to Rome under guard, their best land goes to the colony ${who} will plant, and every canton will pay its tribute in cattle and silver each year. The envoys say yes to each article without looking up`,
  (who) => `You take the sons of their chiefs, every one, and order all their arms brought in and broken; their best land is measured out for the colony ${who} will send, and a tribute in cattle and silver is laid on what is left. Nobody argues. They have nothing left to argue with`,
  (who) => `Arms first: by the next market day every spear among them is to be in your camp. Then hostages, the sons of their chiefs; then their best land, for the colony ${who} will found; then tribute, in cattle and silver, by the year. The envoys hear it out in silence, and swear to every word`,
  (who) => `You give them a day to bring in their arms and a list of the boys you want, the sons of their chiefs by name; the river meadows, their best land, are marked out for the colony ${who} will plant, and their tribute in cattle and silver will come by the year. By evening the heap of weapons outside your tent is guarded like a treasury`,
];

/** 'his' or 'her': a queen reigning in her own right makes her own peace. */
const hisOf = (s: GameState, c: Ctx): { his: string; he: string } => { const d = defOf(c); return d && /queen/i.test(titleOf(s, d)) ? { his: 'her', he: 'she' } : { his: 'his', he: 'he' }; };

/** The foe's own case, after the opening. */
function termsBody(s: GameState, c: Ctx): string {
  const d = defOf(c);
  const title = d ? titleOf(s, d) : 'king';
  switch (foeCtx(s, c)) {
    case 'tribes':
      return tribesBody(s, c);
    case 'king': {
      const { his, he } = hisOf(s, c);
      return `The ${title} has lost ${his} army but not ${his} crown, and above everything ${his} envoys ask that ${he} keep it. A crown given back is a gift of the Roman people, and a ${title} who owes ${his} diadem to a Roman general owes the general too.`;
    }
    case 'throne':
      return `The throne of ${d?.name ?? 'their kingdom'} stands empty this year, and the men who speak for it are regents and ministers who fear their own nobles more than they fear you. Whatever you leave them, they will hold in Rome's name until a ${title} is found.`;
    default:
      return d?.kind === 'league'
        ? `The cities of ${d.name} have never agreed on anything but this embassy. They ask to keep their walls, their laws and their own magistrates, and offer silver for it, each city its share, all of it late.`
        : `${cap(d?.name ?? 'The city')} lives by its walls, its harbour and its own laws, and its council has sent its leading men to keep all three. They have silver, and they know what a city's walls are worth to the men inside them.`;
  }
}

const EASY_LABEL: Record<Foe, string> = {
  tribes: 'Easy terms: hostages, a fort and a market, and their own chiefs.',
  king: 'Easy terms: the crown given back, as a gift of the Roman people.',
  throne: 'Easy terms: their kingdom left whole, and owed to you.',
  city: 'Easy terms: their walls, their laws and their magistrates left to them.',
};
const HARD_LABEL: Record<Foe, string> = {
  tribes: 'Hard terms: their arms, their best land, and the sons of their chiefs.',
  king: 'Hard terms: hostages, tribute, and the best of the kingdom.',
  throne: 'Hard terms: hostages, tribute, and their best land.',
  city: 'Hard terms: their warships, their landward walls, and silver by the year.',
};
function easyWords(s: GameState, c: Ctx): string {
  const r = rulerOfTerms(s, c);
  switch (foeCtx(s, c)) {
    case 'tribes': return TRIBE_EASY[(Number(c.v) || 0) % TRIBE_TELLINGS];
    case 'king': { const { his, he } = hisOf(s, c); return `You send ${r ?? 'their king'} ${his} diadem back by your own legate: ${his} crown, ${his} kingdom and ${his} gods are ${his === 'her' ? 'hers' : 'his'} again, as a gift of the Roman people. ${cap(he)} swears the peace on ${his} own altars, and ${his} whole court learns whose gift the crown is`; }
    case 'throne': return 'You leave them their land, their gods and their empty throne, and tell the regents that the Roman people will remember who kept the peace. They swear it on their own altars, and look at you as men look at a patron';
    default: return 'You leave them their walls, their laws and their own magistrates, and ask only that their harbour be open to Roman ships and their friends be Rome\'s friends. Their council votes you a statue in the marketplace, and their envoys go home with their heads up';
  }
}
function hardWords(s: GameState, c: Ctx): string {
  const r = rulerOfTerms(s, c);
  switch (foeCtx(s, c)) {
    case 'tribes': return TRIBE_HARD[(Number(c.v) || 0) % TRIBE_TELLINGS](imperialNames(s) ? 'Caesar' : 'the Senate');
    case 'king': { const { his } = hisOf(s, c); return `You name the hostages yourself, ${r ? `${r}'s` : 'the king\'s'} own sons among them, fix the tribute in silver by the year, and draw the new frontier through ${his} kingdom with your own stylus. ${cap(his)} envoys agree to all of it, because they must`; }
    case 'throne': return 'You name the hostages yourself, the sons of their first men, and the tribute in silver by the year, and draw the new frontier on a map with your own stylus. The regents agree to all of it, because they must';
    default: return 'You have their warships burned in the harbour, all but ten, and the walls on the landward side pulled down, and fix the indemnity in silver by the year for a generation. Their council agrees to all of it, because it must';
  }
}

const TERMS_EV: Record<string, EventDef> = {
  foreign_terms: {
    id: 'foreign_terms', image: '⛺',
    title: (_s, c) => `Terms for ${defOf(c)?.name ?? 'the Beaten'}`,
    valid: (s, c) => { const d = defOf(c); return !!d && stands(s, d) && !fighting(s, d) && !!s.player.command; },
    text: (s, c) => {
      const who = imperialNames(s) ? 'Caesar' : 'the Senate';
      const foe = foeCtx(s, c);
      const friend = foe === 'tribes' ? 'a friend in their councils' : foe === 'city' ? 'a friend in their council house' : 'a friend at their court';
      return `${termsOpening(s, c)} ${termsBody(s, c)}\n\n${(TERMS_FRAME[Number(c.f)] ?? TERMS_FRAME[0])(who, friend)}`;
    },
    options: [
      { label: 'Easy terms: they keep what is theirs, and owe it to you.', labelFn: (s, c) => EASY_LABEL[foeCtx(s, c)],
        hint: (s) => fx.join(`Their attitude to Rome +${TERMS.easyAtt}, their regard for you +${TERMS.easyYou}`, imperialNames(s) ? '' : `−${TERMS.easyOpt} standing with the ${factionName(s, 'optimates')} (a victory sold cheap)`),
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const a = bump(f, 'attitude', TERMS.easyAtt);
          const y = bumpYou(f, TERMS.easyYou);
          markPeace(s, c, 'easy');
          return fx.join(easyWords(s, c), imperialNames(s) ? '' : fx.standing(s, 'optimates', -TERMS.easyOpt), said('their attitude to Rome', a, TERMS.easyAtt), said('their regard for you', y, TERMS.easyYou));
        } },
      { label: 'Hard terms: hostages, tribute, and their best land.', labelFn: (s, c) => HARD_LABEL[foeCtx(s, c)],
        hint: (_s, c) => fx.join(`The treasury +${fmt(hardGold(c))} denarii, dignitas +${TERMS.hardDig}, popularity +${TERMS.hardPop}`, `their attitude to Rome −${TERMS.hardAtt}, their regard for you −${TERMS.hardYou}, their might −${TERMS.hardMight}`),
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const gold = hardGold(c);
          s.world.treasury += gold;
          const a = bump(f, 'attitude', -TERMS.hardAtt);
          const y = bumpYou(f, -TERMS.hardYou);
          const m = bump(f, 'might', -TERMS.hardMight);
          markPeace(s, c, 'hard');
          return fx.join(hardWords(s, c), `the treasury +${fmt(gold)} denarii`, fx.dignitas(s, TERMS.hardDig), fx.popularity(s, TERMS.hardPop), said('their attitude to Rome', a, -TERMS.hardAtt), said('their regard for you', y, -TERMS.hardYou), said('their might', m, -TERMS.hardMight));
        } },
      { label: 'Send them on: the peace is Rome\'s to make, not yours.',
        hint: (s) => fx.join(imperialNames(s) ? (reigningPrinceps(s) ? `Caesar's opinion +${TERMS.sendCaesar} (the peace is his)` : '') : `+${TERMS.sendOpt} standing with the ${factionName(s, 'optimates')} (the Senate's right respected)`, `their regard for you −${TERMS.sendYou}`),
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const y = bumpYou(f, -TERMS.sendYou);
          const pr = imperialNames(s) ? reigningPrinceps(s) : undefined;
          if (pr) addOpinion(pr, TERMS.sendCaesar);
          const rome = pr ? `Caesar's opinion +${TERMS.sendCaesar}` : imperialNames(s) ? '' : fx.standing(s, 'optimates', TERMS.sendOpt);
          return fx.join(pr ? 'You give them an escort and a letter to Caesar: the peace of the world is his to grant. They had hoped to deal with the man who beat them' : 'You give them an escort to Rome and a letter to the Senate: the fathers make the peace of the Roman people, not its generals. They had hoped to deal with the man who beat them', rome, said('their regard for you', y, -TERMS.sendYou));
        } },
    ],
  },
};
Object.assign(EVENTS, TERMS_EV);

// ————— Caesar's council (from AD 14) —————
// Under the emperors embassies came to Caesar, who heard them, as he heard everything, with the friends he called to
// his council: Tiberius asked twenty of the leading men to advise him on public business (Suetonius, Tiberius 55),
// and Pliny sat three days on Trajan's council at Centumcellae (Pliny, Letters 6.31). A senator in Rome is called when
// Caesar is in Rome and counts him a friend (amicusCaesaris.ts), or regards him well (opinion REGARD or more) and he has
// held the praetorship. Each Caesar leans one way when envoys come; the scene says which, so the counsel is a choice.

/** The reigning Caesar, in Rome, if he would call you to his council now; or, while you ride with him on a dated journey
 *  (engine/comitatus.ts), wherever he is: his council sat where he was (Pliny, Letters 6.31), and the friends who rode
 *  with him were in it (R470). */
function councilCaesar(s: GameState): Person | undefined {
  const pc = player(s);
  const pr = reigningPrinceps(s);
  if (!pr || !pc.alive || !pc.senator || pc.exiled || s.player.command || s.player.post || s.player.staffPost) return undefined;
  // the council of friends on the city's petitions (consilium.ts) has called him this year already: once is enough
  if (s.flags.consiliumYear === s.year) return undefined;
  if (onRoad(s)) return pr;
  // Caesar abroad hears embassies where he is, not in the palace with his friends in Rome (caesarAbroad, R461)
  if (!s.player.inRome || !caesarInRome(s, pr) || caesarAbroad(s)) return undefined;
  return isAmicus(s) || (pr.opinion >= REGARD && (hasHeld(pc, 'praetor') || hasHeld(pc, 'consul'))) ? pr : undefined;
}
/** On the road in Caesar's company, with Caesar somewhere the dated journey names. */
const onRoad = (s: GameState): boolean => onCaesarsRoad(s) && !!roadWhere(s);

export type Lean = 'war' | 'peace';
/** Caesars who wanted a war: Claudius wanted a true triumph and chose Britain (Suetonius, Claudius 17); Trajan's
 *  Parthian war was for glory (Dio 68.17.1); and the men of the camp: Domitian, Severus, Caracalla, Maximinus, Decius,
 *  Valerian, Claudius Gothicus, Aurelian, Probus, Galerius, Constantine, and Marcus, by the Danube's necessity. */
const WAR_MINDED = ['claudius_e', 'trajan_f', 'domitian', 'severus', 'caracalla', 'maximinus', 'decius', 'valerian', 'claudius_g', 'aurelian', 'probus', 'galerius', 'constantine', 'marcus'];
/** Caesars who wanted none: Tiberius, who had done more by policy than by force (Tacitus, Annals 2.26); Hadrian, who
 *  gave up Trajan's conquests beyond the Euphrates (Historia Augusta, Hadrian 5.3); Vespasian and Titus after the civil
 *  war, Nero after Armenia, Antoninus, Commodus, who made peace on the Danube, Severus Alexander and Philip, who bought
 *  peace from Persia. Others are read by their natures. */
const PEACE_MINDED = ['tiberius_c', 'hadrian', 'vespasian', 'titus', 'nero_f', 'antoninus', 'commodus', 'severus_a', 'philip_e', 'macrinus'];
export function leanOf(pr: Person): Lean {
  const h = pr.hist ?? '';
  if (WAR_MINDED.includes(h)) return 'war';
  if (PEACE_MINDED.includes(h)) return 'peace';
  return pr.traits.some((t) => t === 'brave' || t === 'wrathful' || t === 'ambitious') ? 'war' : 'peace';
}
const leanOfCtx = (c: Ctx): Lean => (c.lean === 'war' ? 'war' : 'peace');
/** The frontier a war with the envoys' people would be fought on, for Caesar's lean in his council (R482). The Germans'
 *  is the Rhine, but the Danube in Marcus' wars with the Marcomanni and the Quadi (AD 166–180: Dio 72.3–20) or while
 *  Caesar is on the Danube himself; the Britons' lies across the Ocean until Claudius crossed it (AD 43); the
 *  Caledonians' is the north of Britain until Hadrian built his wall (from AD 122: Historia Augusta, Hadrian 11.2), then
 *  beyond it; the Parthians' is the Euphrates until Severus made Mesopotamia a province (AD 198), and the Persians'
 *  Mesopotamia. None for a people with no frontier with Rome (India, a free city). */
const FRONTIERS: Record<string, string | ((y: number, where: string) => string)> = {
  germans: (y, where) => ((y >= 166 && y <= 180) || /Danube|Quadi|Carnuntum|Vindobona|Sirmium/.test(where) ? 'on the Danube' : 'on the Rhine'),
  dacians: 'on the Danube', sarmatians: 'on the Danube', goths: 'on the Danube', thracians: 'in Thrace',
  britons: (y) => (y < 43 ? 'across the Ocean' : 'in Britain'),
  caledonians: (y) => (y < 122 ? 'in the north of Britain' : 'beyond the Wall'),
  parthia: (y) => (y < 198 ? 'on the Euphrates' : 'in Mesopotamia'), persia: 'in Mesopotamia', commagene: 'on the Euphrates',
  armenia: 'in Armenia', cappadocia: 'in Cappadocia', caucasus: 'in the Caucasus', albania: 'by the Caspian Sea', bosporus: 'on the Black Sea', judaea: 'in Judaea',
  nabataeans: 'on the desert frontier', palmyra: 'on the desert frontier', arabia_felix: 'in Arabia', kush: 'on the Nile frontier', mauri: 'in Africa',
};
const frontierOf = (s: GameState, c: Ctx): string | undefined => { const f = FRONTIERS[String(c.power)]; return typeof f === 'function' ? f(s.year, String(c.where ?? '')) : f; };
/** Which way Caesar leans, in the palace among the friends along the wall, or on the road among the friends who ride
 *  with him (ctx.where, R470), and on what frontier (R482). */
function leanText(s: GameState, c: Ctx): string {
  const front = frontierOf(s, c);
  const on = front ? ` ${front}` : '';
  if (leanOfCtx(c) === 'war') {
    return c.where
      ? `Caesar wants a war${on}, or wants to be seen not to fear one: he hears them out in his travelling cloak, and the companions who ride closest to him are already frowning at the envoys.`
      : `Caesar wants a war${on}, or wants to be seen not to fear one: he listens with his chin on his fist, and the friends who know him best are already frowning at the envoys.`;
  }
  return c.where ? `Caesar wants no new war ${front ?? 'on this journey'}, and every man who rides with him knows it.` : `Caesar wants no new war${on}, and everyone along the wall knows it.`;
}
const LEAN_SHORT: Record<Lean, string> = { war: 'he leans to war', peace: 'he leans to peace' };
export const COUNCIL = { att: 10, forYou: 15, agree: 5, echo: 2, echoDig: 1 } as const;
const caesarOp = (s: GameState, c: Ctx, d: number): string => {
  const pr = s.people[String(c.pr)];
  if (!pr?.alive) return '';
  addOpinion(pr, d);
  return `Caesar's opinion ${sgn(d)} (now ${pr.opinion})`;
};
const inPalace = (_s: GameState, c: Ctx): boolean => !c.where;
const onTheRoadCtx = (_s: GameState, c: Ctx): boolean => !!c.where;
const COUNCIL_OPEN: Opening[] = [
  { ok: inPalace, text: (s, c) => `Caesar receives ${envoysOf(s, c)} in the palace, and you are among the friends he has called to stand along the wall while they speak.` },
  { ok: inPalace, text: (s, c) => `A summons from the palace at first light: Caesar is to hear ${envoysOf(s, c)} and wants his council about him. You find the others already in the hall, men who have held the fasces and men who keep Caesar's accounts.` },
  { ok: inPalace, text: (s, c) => `${cap(envoysOf(s, c))} are led down the long hall to where Caesar sits among his friends. When their interpreter has finished, Caesar turns to his council and asks what Rome should answer, and his eye falls on you first.` },
  // on Caesar's road (R470): the friends who ride with him are his council (Pliny, Letters 6.31)
  { ok: onTheRoadCtx, text: (s, c) => `${cap(String(c.where))}, ${envoysOf(s, c)} are brought to Caesar's quarters, and the friends who ride with him are called to stand about him while they speak. You are among them, still in the dust of the road.` },
  { ok: onTheRoadCtx, text: (s, c) => `${cap(envoysOf(s, c))} have followed Caesar's road for weeks to find him ${String(c.where)}. He hears them at once, with the companions of his journey about him for his council, and when their interpreter has finished he asks you first what Rome should answer.` },
];
// a king's plea against his invader, heard in this council (engine/foreignWars.ts fw_plea_caesar, R473)
export { councilCaesar, onRoad, COUNCIL_OPEN, LEAN_SHORT, caesarOp };

// ————— read helpers for the World tab —————

/** The last n lines of the log that name the power or its people, newest first. */
export function foreignNewsFor(s: GameState, id: string, n = 5): LogEntry[] {
  const def = POWER_DEFS[id];
  if (!def) return [];
  const words = [...new Set([def.name, stem(def.people), adjOf(def.people)])].filter((w) => w.length > 2);
  const re = new RegExp(`\\b(?:${words.map(escape).join('|')})\\b`);
  const out: LogEntry[] = [];
  for (let i = s.log.length - 1; i >= 0 && out.length < n; i--) if (re.test(s.log[i].text)) out.push(s.log[i]);
  return out;
}

/** The world beyond the frontier, each month: the year's turn in January, the wars under the powers' names, the dated
 *  news, and the envoys. */
export function foreignMonthly(s: GameState): void {
  if (s.gameOver) return;
  if (s.flags.foreignYear !== s.year) {
    s.flags.foreignYear = s.year;
    foreignYearly(s);
  }
  watchWars(s);
  worldNews(s);
  successions(s);
  envoys(s);
  envoyYear(s); // under the emperors, the year's embassies heard without you, told once in December
}
