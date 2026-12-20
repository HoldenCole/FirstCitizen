// The world beyond the frontier, alive. Each January the powers move: a king dies and his heir takes the throne (and
// does not owe you his father's friendship), every court drifts back towards its footing with Rome, the strong grow
// stronger and the broken weaker, and a power that hates Rome and borders one of its provinces may cross the frontier
// (the frontiers dial on the new-game screen moves how often). The news of the world is heard in its year
// (data/foreignNews.ts). Envoys come to Rome, where a senator may speak for them, against them, or take their gifts;
// and the courts remember the Roman who led legions against them, or governed in peace beside them.
// Wars between two foreign powers, and an ally begging Rome's help against a neighbour, are engine/foreignWars.ts.
import type { Faction, ForeignPower, GameState, LogEntry, Person, War } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { POWER_DEFS, bordersIn, footingIn, powerExists, rulerIn, strengthIn, type PowerDef } from '../data/powers';
import { FOREIGN_NEWS, reignsNow, type ForeignNews } from '../data/foreignNews';
import { STANCE_TARGET, attitudeWord, foreignOf, foreignView, powersNow, regardWord, rulerNow } from './foreignState';
import { ruleScale } from './rules';
import { PROVINCES, enemiesFor, provinceNameIn, type ProvinceDef } from '../data/world';
import { provinceActive } from './provstate';
import { chance, clamp, gauss, pick, randInt } from './rng';
import { addOpinion, hasHeld, log, newId, player, sgn, shortName } from './util';
import { reigningPrinceps } from './court';
import { caesarInRome, REGARD } from './convivaCaesar';
import { isAmicus } from './amicusCaesaris';
import { factionName } from './factionNames';
import * as fx from './effects';

/** Rome fights at most this many wars at once before a hostile power will cross the frontier as well. */
export const MAX_WARS = 5;
/** A month's chance that some power's envoys come to Rome: about one embassy in two years. */
export const ENVOY_CHANCE = 1 / 24;
/** What a senator's words do at a foreign court (attitude to Rome, regard for him), and what its gifts cost him. */
export const ENVOY = { att: 10, forYou: 15, againstYou: -15, giftYou: 20, giftRisk: 10, defiance: 2 } as const;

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
  const r = rulerIn(def, s.year);
  const mine = !!r && r.name === rulerNow(s, def.id);
  const title = (mine && r.title) || def.title;
  return mine && r.queen ? queenly(title) : title;
}

/** 'Juba of Numidia', or 'the Germans' for a people with no single ruler this year. */
function sender(s: GameState, def: PowerDef): string {
  const r = rulerNow(s, def.id);
  return r ? `${r} of ${def.name}` : def.people;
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

function riseLine(s: GameState, def: PowerDef): string {
  const r = rulerNow(s, def.id);
  if (def.kind === 'tribes') return `A new name is heard beyond the frontier: ${def.people}${r ? `, led by ${r}` : ''}.`;
  return `News from beyond the frontier: ${def.name} stands as a power of its own${r ? `, under ${r}, its ${titleOf(s, def)}` : ''}.`;
}

/** The year's turn for every power (January): ends, successions, the drift of attitude and might, a quiet border's
 *  goodwill towards its Roman governor, and then the raids that become wars. */
export function foreignYearly(s: GameState): void {
  s.foreign ??= {};
  const cmd = s.player.command;
  for (const def of Object.values(POWER_DEFS)) {
    const rec = s.foreign[def.id];
    if (!powerExists(def, s.year)) {
      if (rec && !rec.gone && def.to !== undefined && s.year > def.to) {
        rec.gone = true;
        // a dated line that told the end already (Nicomedes' will, the fall of Palmyra) is enough
        if (!FOREIGN_NEWS.some((n) => n.power === def.id && n.ends && s.flags[newsKey(n)] !== undefined)) log(s, goneLine(def), 'world');
      }
      continue;
    }
    if (rec?.gone) continue;
    const f = foreignOf(s, def.id);
    const now = rulerNow(s, def.id);
    if (!rec) {
      f.rulerSeen = now;
      if (s.year - def.from <= 1 && !FOREIGN_NEWS.some((n) => n.power === def.id && n.year === s.year)) log(s, riseLine(s, def), 'world');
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
function successions(s: GameState): void {
  for (const def of Object.values(POWER_DEFS)) {
    const f = s.foreign?.[def.id];
    if (!f || f.gone || !powerExists(def, s.year)) continue;
    const now = rulerNow(s, def.id);
    if (!now || now === f.rulerSeen) continue;
    // wait for news still to come this year (a line whose month is past and still untold cannot be told: its man is dead)
    if (FOREIGN_NEWS.some((n) => n.power === def.id && n.year === s.year && newsMonth(n) > s.month && s.flags[newsKey(n)] === undefined)) continue;
    let line = successionLine(s, def, now);
    const before = f.you ?? 0;
    if (before > 20) {
      f.you = Math.round(before / 2);
      line += ` ${now} owes you nothing for the friendship of the last reign: their regard for you falls from ${before} to ${f.you}.`;
    }
    f.rulerSeen = now;
    log(s, line, 'world');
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
 *  8% at attitude −60 and might 55, more as it hates and grows, times the frontiers dial; at most 50%. */
export function raidChance(s: GameState, id: string, attitude?: number): number {
  const def = POWER_DEFS[id];
  const f = foreignView(s, id);
  const att = attitude ?? f?.attitude ?? 0;
  if (!def || !f || att > -35 || !stands(s, def) || fighting(s, def) || s.world.wars.length >= MAX_WARS || !raidTargets(s, def).length) return 0;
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
    const severity = f.might >= 70 ? 3 : f.might >= 45 ? 2 : 1;
    const war: War = {
      id: newId(s, 'w'), name: def.warName!, province: prov.id, enemyStrength: clamp(Math.round(25 + f.might * 0.7 + randInt(s, -5, 5)), 20, 95),
      startedYear: s.year, progress: 0, severity,
    };
    s.world.wars.push(war);
    track(s, def, war);
    const r = rulerNow(s, def.id);
    log(s, `WAR: ${def.people}${r ? ` under ${r}` : ''} cross into ${provinceNameIn(prov.id, s.year)}!${severity === 3 ? ` A grave threat to ${s.era === 'principate' ? 'the Empire' : 'the Republic'}.` : ''}`, 'war');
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

function worldNews(s: GameState): void {
  for (const n of FOREIGN_NEWS) {
    if (n.year !== s.year || s.month < newsMonth(n) || s.flags[newsKey(n)] !== undefined) continue;
    const def = POWER_DEFS[n.power];
    if (!def || !stands(s, def)) continue;
    if (n.needs && !Object.values(s.people).some((p) => p.alive && p.hist === n.needs)) continue;
    if (!reignsNow(s, n)) continue; // news of a reigning man's fate (Valerian at Edessa) only while he reigns
    if (n.notPrinceps && s.princepsId === s.playerId) continue;
    s.flags[newsKey(n)] = s.year;
    const f = foreignOf(s, def.id);
    if (n.attitude) bump(f, 'attitude', n.attitude);
    if (n.might) bump(f, 'might', n.might);
    log(s, n.text, n.kind === 'politics' ? 'world' : n.kind);
  }
}

// ————— envoys at Rome —————

export type EnvoyKind = 'friendship' | 'complaint' | 'demand';

/** What a power's envoys come for, by its attitude: hostile envoys defy or demand; a client (or a cool neighbour)
 *  complains of a Roman who wrongs it; a friend comes to renew the friendship and alliance. */
export function envoyKind(s: GameState, id: string): EnvoyKind {
  const def = POWER_DEFS[id];
  const f = foreignView(s, id);
  if (!def || !f) return 'complaint';
  if (f.attitude <= -20) return 'demand';
  if (footingIn(def, s.year) === 'client' && f.attitude < 55) return 'complaint';
  return f.attitude >= 20 ? 'friendship' : 'complaint';
}

/** The gifts a power's envoys bring a senator who will speak as they ask: more from a stronger court. */
export function envoyGift(s: GameState, id: string): number {
  const m = foreignView(s, id)?.might ?? 40;
  return Math.round((4000 + m * 250) / 1000) * 1000;
}

/** The powers that send envoys: those that border a Roman province, and Rome's allies and clients, at peace with Rome. */
function envoyPowers(s: GameState): PowerDef[] {
  return powersNow(s).filter((d) => !fighting(s, d) && (romanNeighbours(s, d).length > 0 || ['ally', 'client'].includes(footingIn(d, s.year))));
}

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
  const pr = how === 'council' ? councilCaesar(s) : undefined;
  if (pr) {
    const c: Ctx = { power: def.id, kind, pr: pr.id, lean: leanOf(pr) };
    c.open = rollOpening(s, 'fcon', COUNCIL_OPEN, c);
    s.pending.push({ eventId: 'foreign_consilium', ctx: c });
    return;
  }
  const c: Ctx = how === 'referred' ? { power: def.id, kind, ref: 1 } : { power: def.id, kind };
  s.pending.push({ eventId: 'foreign_envoys', ctx: { ...c, open: rollOpening(s, `fenv_${kind}`, OPENINGS[kind], c) } });
}

/** Envoys heard while you were elsewhere. Before AD 14 the Senate's audience is one line, said a few ways. Under the
 *  emperors embassies came to Caesar the year round, even from peoples Rome knew only by hearsay (Suetonius, Augustus
 *  21.3), and he heard them among the day's business: the year's embassies heard without you are kept (sflags.fenvHeard,
 *  and fenvRef for those he sent on to the Senate) and told together in one line in December (envoyYear), not one line
 *  each. Nothing else changes with them. */
export function heardWithout(s: GameState, def: PowerDef, ref: boolean): void {
  const who = sender(s, def);
  if (s.year < 14) {
    log(s, pick(s, [`Envoys of ${who} are heard by the Senate.`, `The Senate gives audience to envoys of ${who}, and sends them home with its answer.`, `Envoys of ${who} wait their turn at the public guest-house, and are heard by the Senate at last.`]), 'world');
    return;
  }
  const key = ref ? 'fenvRef' : 'fenvHeard';
  const list = (s.sflags[key] ?? '').split('|').filter(Boolean);
  if (!list.includes(who)) list.push(who);
  s.sflags[key] = list.join('|');
  s.flags.fenvHeardYear ??= s.year;
}

/** 'the Iberians, the Bosporans and Vologases of Parthia' */
const listed = (xs: string[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** The ways the year's embassies are told; `late`: told after the year has turned (no "this year"). */
const YEAR_LINES: ((who: string, many: boolean, late: boolean) => string)[] = [
  (who, _m, late) => `${late ? 'Caesar' : 'This year Caesar'} heard envoys of ${who}.`,
  (who, many, late) => `${many ? 'Embassies' : 'An embassy'} came to Caesar${late ? '' : ' this year'} from ${who}, and went home with ${many ? 'his answers' : 'his answer'}.`,
  (who, many, late) => `In the palace${late ? '' : ' this year'} Caesar gave audience to envoys of ${who}${many ? ', one embassy after another, between the petitions and the letters' : ', between the petitions and the letters'}.`,
  (who, many) => `The envoys of ${who} came and went at the palace, and Caesar answered ${many ? 'each of them' : 'them'} as the business of the day.`,
];

/** December (or the first month of a year that finds last year's untold): the year's embassies heard without you, in
 *  one line. Returns the line, or ''. */
export function envoyYear(s: GameState): string {
  const heard = (s.sflags.fenvHeard ?? '').split('|').filter(Boolean);
  const sent = (s.sflags.fenvRef ?? '').split('|').filter(Boolean);
  const at = s.flags.fenvHeardYear;
  if (!heard.length && !sent.length) { delete s.flags.fenvHeardYear; return ''; }
  const late = at !== undefined && at !== s.year;
  if (!late && s.month !== 11) return '';
  delete s.sflags.fenvHeard; delete s.sflags.fenvRef; delete s.flags.fenvHeardYear;
  const last = s.flags.fenvLine;
  const pool = YEAR_LINES.map((_f, i) => i).filter((i) => i !== last);
  const i = pick(s, pool);
  s.flags.fenvLine = i;
  const one = heard.length ? YEAR_LINES[i](listed(heard), heard.length > 1, late) : '';
  const two = sent.length ? `${heard.length ? 'Envoys' : late ? 'Caesar sent envoys' : 'This year Caesar sent envoys'} of ${listed(sent)}${heard.length ? ' he sent on to the Senate, which heard them' : ' on to the Senate, and the House heard them'} as in the old days.` : '';
  const line = [one, two].filter(Boolean).join(' ');
  log(s, line, 'world');
  return line;
}

/** Envoys come to Rome every two years or so (at most one embassy in six months). A senator who would hear them, in the
 *  Senate or in Caesar's council, has them as a scene once a year; when other business fills his month they wait at the
 *  public guest-house, up to three months, to be heard. */
function envoys(s: GameState): void {
  const wait = s.sflags.fenvWait;
  if (wait) {
    const [id, r] = wait.split('|');
    const def = POWER_DEFS[id];
    const how = def && stands(s, def) && !fighting(s, def) ? hearing(s, r === '1') : undefined;
    if (def && how && s.flags.fenvYear !== s.year && s.pending.length <= 1) {
      delete s.sflags.fenvWait;
      delete s.flags.fenvWaitAt;
      queueEnvoys(s, def, how);
    } else if (!how || absMonth(s) - (s.flags.fenvWaitAt ?? 0) >= 3) {
      delete s.sflags.fenvWait;
      delete s.flags.fenvWaitAt;
      if (def && stands(s, def)) heardWithout(s, def, r === '1');
    }
    return;
  }
  if (absMonth(s) - (s.flags.fenvAt ?? -1e6) < 6 || !chance(s, ENVOY_CHANCE)) return;
  const list = envoyPowers(s);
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
  heardWithout(s, def, ref);
}

type Ctx = Record<string, string | number>;
const defOf = (c: Ctx): PowerDef | undefined => POWER_DEFS[String(c.power)];
const envoysOf = (s: GameState, c: Ctx): string => { const d = defOf(c); return d ? `the envoys of ${sender(s, d)}` : 'the envoys'; };
/** 'their king', 'their King of Kings', or 'their chiefs' for a people with no single ruler. */
const master = (s: GameState, c: Ctx): string => { const d = defOf(c); return d && rulerNow(s, d.id) ? `their ${titleOf(s, d)}` : 'their chiefs'; };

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
    { text: (s, c) => `${cap(envoysOf(s, c))} have come about the tax-farmers. The agents of a Roman company have crossed into their country to collect what they say is owed, driven off the cattle and sold free men for debt, and ${master(s, c)} would have the Senate call them back.` },
    { text: (s, c) => `${cap(envoysOf(s, c))} bring a long complaint, read out by an interpreter. Roman moneylenders lent ${master(s, c)} silver at forty-eight in the hundred, and now an officer with a troop of horse sits in their council house until it is paid.` },
  // complaints that fit one court: Rabirius Postumus, the Roman banker made the king's treasurer in Alexandria in 55 BC
  // to squeeze out the loans Ptolemy XII had raised in Rome to buy his throne back (Cicero, For Rabirius Postumus 22,
  // 28); Crassus, proconsul of Syria, carrying off the Temple's gold in 54 BC (Josephus, Antiquities 14.105–109)
    { ok: (s, c) => c.power === 'ptolemies' && s.year >= -55 && s.year <= -51, text: (s, c) => `${cap(envoysOf(s, c))} come about a Roman banker. He lent ${master(s, c)}'s house the gold that bought its throne back from the Senate's friends, and now sits in Alexandria in a Greek cloak as the king's own treasurer, squeezing the debt out of the granaries; the city has begun to riot.` },
    { ok: (s, c) => c.power === 'judaea' && s.year >= -54 && s.year <= -50, text: (s, c) => `${cap(envoysOf(s, c))} are priests, and they weep before the Senate. A Roman proconsul of Syria came up to Jerusalem with his soldiers and carried off the gold of the Temple, two thousand talents and the beam of gold that hung before the holy place, though he swore an oath to take nothing more.` },
  ],
  demand: [
    { text: (s, c) => `${cap(envoysOf(s, c))} do not bow. They tell the Senate that Roman traders and Roman soldiers have crossed the frontier their fathers set, and that ${master(s, c)} will not ask twice.` },
    { text: (s, c) => `${cap(envoysOf(s, c))} bring gifts, and an insult wrapped in them: Rome is to stop meddling in the quarrels of their neighbours and to accept the lands taken from them by ${master(s, c)}, or the rest will be taken too.` },
    { text: (s, c) => `${cap(envoysOf(s, c))} are hard men in strange dress, and their spokesman talks through an interpreter, plainly: the hostages Rome holds are to be sent home and the Roman posts on the border pulled back, or ${master(s, c)} will come for them.` },
  ],
};

/** Whether the envoys' country borders a Roman province now (a governor across the border can wrong them). */
const besideRome = (s: GameState, c: Ctx): boolean => { const d = defOf(c); return !!d && romanNeighbours(s, d).length > 0; };
const kindOf = (c: Ctx): EnvoyKind => (c.kind === 'friendship' || c.kind === 'demand' ? c.kind : 'complaint');
/** Whose standing a speech for the envoys moves: the old houses like Rome's friends kept and its tax-farmers curbed;
 *  the people's men like a governor or a usurer called to account; no one likes a senator who yields to threats. */
function sideFor(c: Ctx): [Faction, number] {
  const k = kindOf(c);
  if (k === 'friendship') return ['optimates', 3];
  if (k === 'demand') return ['optimates', -3];
  return Number(c.open) === 1 ? ['optimates', 2] : ['populares', 3];
}
/** And a speech against them: the people's men distrust kings who buy friends; the old houses defend a Roman governor
 *  and a Roman creditor; the tax-farmers' friends are the people's men. Defying a hostile power pleases the crowd instead. */
function sideAgainst(c: Ctx): [Faction, number] | undefined {
  const k = kindOf(c);
  if (k === 'friendship') return ['populares', 2];
  if (k === 'demand') return undefined;
  return Number(c.open) === 1 ? ['populares', 2] : ['optimates', 2];
}
const sideText = (s: GameState, side: [Faction, number] | undefined): string => (side ? `${sgn(side[1])} standing with the ${factionName(s, side[0])}` : '');

const SPEAK_FOR: Record<EnvoyKind, string> = {
  friendship: 'You speak for the friendship, and the House renews the treaty. The envoys bow to you on the steps',
  complaint: 'You take up their complaint in the House and name the Roman who wronged them. The envoys go home with a decree, and the man you named has a new enemy',
  demand: 'You argue that Rome has no quarrel here worth a war, and that a little ground given is cheap. The envoys hear of it before nightfall; so does the Forum',
};
const SPEAK_AGAINST: Record<EnvoyKind, string> = {
  friendship: 'You remind the House what kings cost and what they buy. The treaty is renewed all the same, but the envoys know who spoke',
  complaint: 'You defend the Roman they accuse: a governor must govern, and a debt is a debt. The envoys go home with nothing',
  demand: 'You answer them as old Appius answered Pyrrhus: Rome does not treat with men who threaten it. The benches roar, and the crowd outside takes up the cry',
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
      const ask = kindOf(c) === 'friendship' ? 'If the friendship is renewed, Rome keeps a friend on its frontier.' : kindOf(c) === 'complaint' ? 'If the House takes up their complaint, a Roman will be called to account.' : 'To grant any of it would be to bow; to refuse it may mean war.';
      const court = d && f ? `\n\n${cap(d.people)} are ${attitudeWord(f.attitude)}. ${regardWord(f.you)}` : '';
      const ref = c.ref ? 'Caesar has sent these envoys on to the Senate, to be heard as in the old days, and sits among the senators while they speak. ' : '';
      return `${ref}${open.text(s, c)}\n\n${ask} The House will hear them and vote, and a senator who speaks is remembered at their court.${court}`;
    },
    options: [
      { label: 'Speak for their request.',
        hint: (s, c) => fx.join(`Their attitude to Rome +${ENVOY.att}, their regard for you +${ENVOY.forYou}`, sideText(s, sideFor(c)), raidNote(s, String(c.power), ENVOY.att)),
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const a = bump(f, 'attitude', ENVOY.att);
          const y = bumpYou(f, ENVOY.forYou);
          const [fac, d] = sideFor(c);
          return fx.join(SPEAK_FOR[kindOf(c)], fx.standing(s, fac, d), said('their attitude to Rome', a, ENVOY.att), said('their regard for you', y, ENVOY.forYou));
        } },
      { label: 'Speak against them.',
        hint: (s, c) => fx.join(`Their attitude to Rome −${ENVOY.att}, their regard for you ${sgn(ENVOY.againstYou)}`, kindOf(c) === 'demand' ? `popularity +${ENVOY.defiance}` : sideText(s, sideAgainst(c)), raidNote(s, String(c.power), -ENVOY.att)),
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const a = bump(f, 'attitude', -ENVOY.att);
          const y = bumpYou(f, ENVOY.againstYou);
          const side = sideAgainst(c);
          const more = kindOf(c) === 'demand' ? fx.popularity(s, ENVOY.defiance) : side ? fx.standing(s, side[0], side[1]) : '';
          return fx.join(SPEAK_AGAINST[kindOf(c)], more, said('their attitude to Rome', a, -ENVOY.att), said('their regard for you', y, ENVOY.againstYou));
        } },
      { label: 'Take their gifts, and speak as they ask.',
        hint: (s, c) => fx.join(`+${envoyGift(s, String(c.power)).toLocaleString('en-US')} denarii, bribery exposure +${ENVOY.giftRisk}; their attitude to Rome +${ENVOY.att}, their regard for you +${ENVOY.giftYou}`, sideText(s, sideFor(c)), raidNote(s, String(c.power), ENVOY.att)),
        effect: (s, c) => {
          const gift = envoyGift(s, String(c.power));
          const f = foreignOf(s, String(c.power));
          const a = bump(f, 'attitude', ENVOY.att);
          const y = bumpYou(f, ENVOY.giftYou);
          const [fac, d] = sideFor(c);
          s.player.bribeRisk += ENVOY.giftRisk;
          return fx.join('A chest is carried to your house after dark. Next day you speak as they ask, warmly, and no one asks you why', fx.money(s, gift), `bribery exposure +${ENVOY.giftRisk}`, fx.standing(s, fac, d), said('their attitude to Rome', a, ENVOY.att), said('their regard for you', y, ENVOY.giftYou));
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
      return !!d && stands(s, d) && (c.kind === 'demand' || !fighting(s, d)) && !!pr && pr.id === String(c.pr);
    },
    text: (s, c) => {
      const d = defOf(c);
      const open = COUNCIL_OPEN[Number(c.open)] ?? COUNCIL_OPEN[0];
      const f = d ? foreignView(s, d.id) : undefined;
      const ask = kindOf(c) === 'friendship' ? 'They come to renew their friendship with the Roman people, and ask Caesar to confirm their king in it.'
        : kindOf(c) === 'complaint' ? (besideRome(s, c) ? 'They come with a complaint against a Roman across their border, and ask Caesar to call him to account.' : 'They come with a complaint against the Roman traders and lenders in their country, and ask Caesar to call them to account.')
        : 'They come with demands, and their spokesman does not lower his eyes.';
      const court = d && f ? `\n\n${cap(d.people)} are ${attitudeWord(f.attitude)}. ${regardWord(f.you)}` : '';
      return `${open.text(s, c)}\n\n${ask} ${LEAN_TEXT[leanOfCtx(c)]}${court}`;
    },
    options: [
      { label: 'Counsel peace: grant what they ask.',
        hint: (s, c) => fx.join(`Their attitude to Rome +${COUNCIL.att}, their regard for you +${COUNCIL.forYou}`, `Caesar's opinion ${sgn(leanOfCtx(c) === 'peace' ? COUNCIL.agree : -COUNCIL.agree)} (${LEAN_SHORT[leanOfCtx(c)]})`, raidNote(s, String(c.power), COUNCIL.att)),
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const a = bump(f, 'attitude', COUNCIL.att);
          const y = bumpYou(f, COUNCIL.forYou);
          return fx.join(leanOfCtx(c) === 'peace' ? 'Caesar nods as you speak, and gives the answer you gave' : 'Caesar hears you out with a face like a shut door, and grants it all the same', caesarOp(s, c, leanOfCtx(c) === 'peace' ? COUNCIL.agree : -COUNCIL.agree), said('their attitude to Rome', a, COUNCIL.att), said('their regard for you', y, COUNCIL.forYou));
        } },
      { label: 'Counsel firmness: send them home with nothing.',
        hint: (s, c) => fx.join(`Their attitude to Rome −${COUNCIL.att}, their regard for you −${COUNCIL.forYou}`, `Caesar's opinion ${sgn(leanOfCtx(c) === 'war' ? COUNCIL.agree : -COUNCIL.agree)} (${LEAN_SHORT[leanOfCtx(c)]})`, raidNote(s, String(c.power), -COUNCIL.att)),
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const a = bump(f, 'attitude', -COUNCIL.att);
          const y = bumpYou(f, -COUNCIL.forYou);
          return fx.join(leanOfCtx(c) === 'war' ? 'Caesar strikes the arm of his chair: that is the answer of Rome. The envoys go home with it' : 'Caesar lets you finish, then softens your answer into something the envoys can carry home', caesarOp(s, c, leanOfCtx(c) === 'war' ? COUNCIL.agree : -COUNCIL.agree), said('their attitude to Rome', a, -COUNCIL.att), said('their regard for you', y, -COUNCIL.forYou));
        } },
      { label: 'Say what Caesar wants to hear, and no more.',
        hint: (_s, c) => fx.join(`Caesar's opinion +${COUNCIL.echo}, −${COUNCIL.echoDig} Dignitas`, `their attitude to Rome ${sgn(leanOfCtx(c) === 'peace' ? COUNCIL.att / 2 : -COUNCIL.att / 2)} (Caesar's answer)`),
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const want = leanOfCtx(c) === 'peace' ? COUNCIL.att / 2 : -COUNCIL.att / 2;
          const a = bump(f, 'attitude', want);
          return fx.join('You find out which way Caesar leans before he has finished leaning, and lean with him. The older men by the wall look at their shoes', caesarOp(s, c, COUNCIL.echo), fx.dignitas(s, -COUNCIL.echoDig), said('their attitude to Rome', a, want));
        } },
      { label: 'Hold your tongue: let the others speak.', hint: () => 'Nothing changes: Caesar answers them without your voice', effect: () => 'You stand by the wall with your hands in your toga. Caesar answers them without you' },
    ],
  },
};
Object.assign(EVENTS, EV);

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

/** Beaten in the field, the beaten send to your tent (a scene, rolled once among the openings that fit). */
export function queueTerms(s: GameState, def: PowerDef, prov: string, sev: number): void {
  const c: Ctx = { power: def.id, prov, sev, foe: foeOf(s, def) };
  const r = rulerNow(s, def.id);
  if (r) c.ruler = r;
  c.o = rollOpening(s, 'fterms', TERMS_OPEN, c);
  s.pending.push({ eventId: 'foreign_terms', ctx: c });
}

/** How the envoys come: four ways, the last only from a king (olive branches wound with wool: Livy 30.36.4). */
const TERMS_OPEN: Opening[] = [
  { text: (s, c) => `The war in ${whereOf(s, c)} is over. ${cap(peopleOf(c))} send their chief men to your tent${fromWord(s, c)}. They come bareheaded, with gifts they hope you will not call tribute, and ask on what terms the Roman people will give them peace.` },
  { text: (s, c) => `Your pickets bring in a little column under olive branches wound with wool: envoys of ${peopleOf(c)}${fromWord(s, c)}, come to ask the price of peace. They lay their gifts at the foot of your tribunal and wait for you to speak first.` },
  { text: (s, c) => `Three days after the last fight in ${whereOf(s, c)}, envoys of ${peopleOf(c)} are at your camp gate before the dew is off the grass${fromWord(s, c)}. The soldiers who beat them make a lane to your tent and say nothing, and the envoys keep their eyes on the ground.` },
  { ok: (s, c) => foeCtx(s, c) === 'king' && !!defOf(c), text: (s, c) => `A herald rides into your camp under truce with a letter sealed with the royal ring of ${defOf(c)!.name}, and two boys of the royal house behind him as a pledge. ${rulerOfTerms(s, c) ?? 'Their ruler'} asks for peace, and asks it of you, not of Rome.` },
];

/** 'his' or 'her': a queen reigning in her own right makes her own peace. */
const hisOf = (s: GameState, c: Ctx): { his: string; he: string } => { const d = defOf(c); return d && /queen/i.test(titleOf(s, d)) ? { his: 'her', he: 'she' } : { his: 'his', he: 'he' }; };

/** The foe's own case, after the opening. */
function termsBody(s: GameState, c: Ctx): string {
  const d = defOf(c);
  const r = rulerOfTerms(s, c);
  const title = d ? titleOf(s, d) : 'king';
  switch (foeCtx(s, c)) {
    case 'tribes':
      return `${!r ? `No one man rules ${peopleOf(c)}: the envoys are the old men of a dozen cantons, each anxious that you know his own warriors fought least, and what one swears the next may not keep.`
        : /king|queen/i.test(title) ? `${r} led them in the war, but among ${peopleOf(c)} a ${title} leads chiefs who may go home when they please: the old men of ${d?.capital.name ?? 'their country'} who came with the royal word speak for their own cantons first.`
        : `${r} led them in the war, but he wears no crown: the old men of ${d?.capital.name ?? 'their country'} who came with his word say the cantons chose him for the fighting and may choose another.`} Rome's way with such a people is hostages, a fort on their river and a market under its walls, where they will learn to want what Rome sells.`;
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
    case 'tribes': return 'You take fifty hostages, the sons of their first men, to be raised in Rome\'s ways; you mark out a fort above their river crossing and a market under its walls where they may sell their cattle and buy wine. The rest is theirs: their cantons, their chiefs and their gods. They swear the peace on their own altars, and look at you as men look at a patron';
    case 'king': { const { his, he } = hisOf(s, c); return `You send ${r ?? 'their king'} ${his} diadem back by your own legate: ${his} crown, ${his} kingdom and ${his} gods are ${his === 'her' ? 'hers' : 'his'} again, as a gift of the Roman people. ${cap(he)} swears the peace on ${his} own altars, and ${his} whole court learns whose gift the crown is`; }
    case 'throne': return 'You leave them their land, their gods and their empty throne, and tell the regents that the Roman people will remember who kept the peace. They swear it on their own altars, and look at you as men look at a patron';
    default: return 'You leave them their walls, their laws and their own magistrates, and ask only that their harbour be open to Roman ships and their friends be Rome\'s friends. Their council votes you a statue in the marketplace, and their envoys go home with their heads up';
  }
}
function hardWords(s: GameState, c: Ctx): string {
  const r = rulerOfTerms(s, c);
  switch (foeCtx(s, c)) {
    case 'tribes': return `You have their arms piled before your tribunal and take the sons of their chiefs as hostages; their best land goes to the colony ${s.era === 'principate' ? 'Caesar' : 'the Senate'} will send, and their tribute is fixed in cattle and silver by the year. They agree to all of it, because they must`;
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
      const who = s.era === 'principate' ? 'Caesar' : 'the Senate';
      const foe = foeCtx(s, c);
      const friend = foe === 'tribes' ? 'a friend in their councils' : foe === 'city' ? 'a friend in their council house' : 'a friend at their court';
      return `${openingText(TERMS_OPEN, s, c)} ${termsBody(s, c)}\n\nA peace made in the field is the general's to shape, though ${who} must confirm it. Easy terms make a grateful neighbour and ${friend}; hard terms fill the treasury and the Forum's mouth, and leave a grudge across the frontier.`;
    },
    options: [
      { label: 'Easy terms: they keep what is theirs, and owe it to you.', labelFn: (s, c) => EASY_LABEL[foeCtx(s, c)],
        hint: (s) => fx.join(`Their attitude to Rome +${TERMS.easyAtt}, their regard for you +${TERMS.easyYou}`, s.era === 'principate' ? '' : `−${TERMS.easyOpt} standing with the ${factionName(s, 'optimates')} (a victory sold cheap)`),
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const a = bump(f, 'attitude', TERMS.easyAtt);
          const y = bumpYou(f, TERMS.easyYou);
          markPeace(s, c, 'easy');
          return fx.join(easyWords(s, c), s.era === 'principate' ? '' : fx.standing(s, 'optimates', -TERMS.easyOpt), said('their attitude to Rome', a, TERMS.easyAtt), said('their regard for you', y, TERMS.easyYou));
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
        hint: (s) => fx.join(s.era === 'principate' ? (reigningPrinceps(s) ? `Caesar's opinion +${TERMS.sendCaesar} (the peace is his)` : '') : `+${TERMS.sendOpt} standing with the ${factionName(s, 'optimates')} (the Senate's right respected)`, `their regard for you −${TERMS.sendYou}`),
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const y = bumpYou(f, -TERMS.sendYou);
          const pr = s.era === 'principate' ? reigningPrinceps(s) : undefined;
          if (pr) addOpinion(pr, TERMS.sendCaesar);
          const rome = pr ? `Caesar's opinion +${TERMS.sendCaesar}` : s.era === 'principate' ? '' : fx.standing(s, 'optimates', TERMS.sendOpt);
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

/** The reigning Caesar, in Rome, if he would call you to his council now. */
function councilCaesar(s: GameState): Person | undefined {
  const pc = player(s);
  const pr = reigningPrinceps(s);
  if (!pr || !pc.alive || !pc.senator || pc.exiled || !s.player.inRome || s.player.command || s.player.post || s.player.staffPost) return undefined;
  // the council of friends on the city's petitions (consilium.ts) has called him this year already: once is enough
  if (!caesarInRome(s, pr) || s.flags.consiliumYear === s.year) return undefined;
  return isAmicus(s) || (pr.opinion >= REGARD && (hasHeld(pc, 'praetor') || hasHeld(pc, 'consul'))) ? pr : undefined;
}

export type Lean = 'war' | 'peace';
/** Caesars who wanted a war: Claudius wanted a true triumph and chose Britain (Suetonius, Claudius 17); Trajan's
 *  Parthian war was for glory (Dio 68.17.1); and the men of the camp: Domitian, Severus, Caracalla, Maximinus, Decius,
 *  Valerian, Claudius Gothicus, Aurelian, Probus, Galerius, Constantine, and Marcus, by the Danube's necessity. */
const WAR_MINDED = ['claudius_e', 'trajan_f', 'domitian', 'severus', 'caracalla', 'maximinus', 'decius', 'valerian', 'claudius_g', 'aurelian', 'probus', 'galerius', 'constantine', 'marcus'];
/** Caesars who wanted none: Tiberius, who had done more by policy than by force (Tacitus, Annals 2.26); Hadrian, who
 *  gave up Trajan's conquests beyond the Euphrates (Historia Augusta, Hadrian 5.3); Vespasian and Titus after the civil
 *  war, Nero after Armenia, Antoninus, Commodus, who made peace on the Danube, Severus Alexander and Philip, who bought
 *  peace from Persia. Others are read by their natures. */
const PEACE_MINDED = ['tiberius_c', 'hadrian', 'vespasian', 'titus', 'nero_f', 'antoninus', 'commodus', 'severus_a', 'philippus'];
export function leanOf(pr: Person): Lean {
  const h = pr.hist ?? '';
  if (WAR_MINDED.includes(h)) return 'war';
  if (PEACE_MINDED.includes(h)) return 'peace';
  return pr.traits.some((t) => t === 'Brave' || t === 'Wrathful' || t === 'Ambitious') ? 'war' : 'peace';
}
const leanOfCtx = (c: Ctx): Lean => (c.lean === 'war' ? 'war' : 'peace');
const LEAN_TEXT: Record<Lean, string> = {
  war: 'Caesar wants a war, or wants to be seen not to fear one: he listens with his chin on his fist, and the friends who know him best are already frowning at the envoys.',
  peace: 'Caesar wants no new war on that frontier, and everyone along the wall knows it.',
};
const LEAN_SHORT: Record<Lean, string> = { war: 'he leans to war', peace: 'he leans to peace' };
export const COUNCIL = { att: 10, forYou: 15, agree: 5, echo: 2, echoDig: 1 } as const;
const caesarOp = (s: GameState, c: Ctx, d: number): string => {
  const pr = s.people[String(c.pr)];
  if (!pr?.alive) return '';
  addOpinion(pr, d);
  return `Caesar's opinion ${sgn(d)} (now ${pr.opinion})`;
};
const COUNCIL_OPEN: Opening[] = [
  { text: (s, c) => `Caesar receives ${envoysOf(s, c)} in the palace, and you are among the friends he has called to stand along the wall while they speak.` },
  { text: (s, c) => `A summons from the palace at first light: Caesar is to hear ${envoysOf(s, c)} and wants his council about him. You find the others already in the hall, men who have held the fasces and men who keep Caesar's accounts.` },
  { text: (s, c) => `${cap(envoysOf(s, c))} are led down the long hall to where Caesar sits among his friends. When their interpreter has finished, Caesar turns to his council and asks what Rome should answer, and his eye falls on you first.` },
];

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
