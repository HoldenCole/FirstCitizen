// The world beyond the frontier, alive. Each January the powers move: a king dies and his heir takes the throne (and
// does not owe you his father's friendship), every court drifts back towards its footing with Rome, the strong grow
// stronger and the broken weaker, and a power that hates Rome and borders one of its provinces may cross the frontier
// (the frontiers dial on the new-game screen moves how often). The news of the world is heard in its year
// (data/foreignNews.ts). Envoys come to Rome, where a senator may speak for them, against them, or take their gifts;
// and the courts remember the Roman who led legions against them, or governed in peace beside them.
// Wars between two foreign powers, and an ally begging Rome's help against a neighbour, are engine/foreignWars.ts.
import type { Faction, ForeignPower, GameState, LogEntry, War } from './types';
import { EVENTS, rollOpening, type EventDef, type Opening } from './events';
import { POWER_DEFS, footingIn, powerExists, rulerIn, strengthIn, type PowerDef } from '../data/powers';
import { FOREIGN_NEWS, type ForeignNews } from '../data/foreignNews';
import { STANCE_TARGET, attitudeWord, foreignOf, foreignView, powersNow, regardWord, rulerNow } from './foreignState';
import { ruleScale } from './rules';
import { PROVINCES, enemiesFor, provinceNameIn, type ProvinceDef } from '../data/world';
import { provinceActive } from './provstate';
import { chance, clamp, gauss, pick, randInt } from './rng';
import { log, newId, player, sgn } from './util';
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
  return r?.queen && r.name === rulerNow(s, def.id) ? queenly(def.title) : def.title;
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
const romanNeighbours = (s: GameState, def: PowerDef): ProvinceDef[] => def.borders.map((id) => PROVINCES[id]).filter((p): p is ProvinceDef => !!p && provinceActive(s, p));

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
  if (def.kind === 'tribes') return `Among ${def.people}, ${name} now leads as ${title}.`;
  return `In ${def.name}, ${name} now ${def.kind === 'city' || def.kind === 'league' ? 'rules' : 'reigns'} as ${title}.`;
}

function goneLine(def: PowerDef): string {
  const last = def.rulers[def.rulers.length - 1];
  const lastOne = last && def.to !== undefined && last.to >= def.to - 1 ? last : undefined;
  if (def.kind === 'kingdom' || def.kind === 'empire') {
    const what = def.kind === 'empire' ? 'an empire' : 'a kingdom';
    return lastOne
      ? `${def.name} is ${what} no longer: ${lastOne.name} was the last to reign there as ${lastOne.queen ? queenly(def.title) : def.title}, and its lands obey other masters now.`
      : `${def.name} is ${what} no longer: the house of its kings has fallen, and its lands obey other masters.`;
  }
  if (def.kind === 'tribes') return `${cap(def.people)} are a free people no longer: their chiefs are dead or bound, and their lands obey other masters.`;
  if (def.kind === 'city') return `${def.name} stands no longer as a power of its own: its walls are down, or its gates are open to a master.`;
  return `${def.name} holds together no longer: its cities go their own ways, or Rome's.`;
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
        if (!FOREIGN_NEWS.some((n) => n.power === def.id && n.ends && s.flags[newsKey(n)] !== undefined)) log(s, goneLine(def), 'politics');
      }
      continue;
    }
    if (rec?.gone) continue;
    const f = foreignOf(s, def.id);
    const now = rulerNow(s, def.id);
    if (!rec) {
      f.rulerSeen = now;
      if (s.year - def.from <= 1 && !FOREIGN_NEWS.some((n) => n.power === def.id && n.year === s.year)) log(s, riseLine(s, def), 'politics');
    } else if (now && now !== f.rulerSeen) {
      let line = successionLine(s, def, now);
      const before = f.you ?? 0;
      if (before > 20) {
        f.you = Math.round(before / 2);
        line += ` ${now} owes you nothing for the friendship of the last reign: their regard for you falls from ${before} to ${f.you}.`;
      }
      f.rulerSeen = now;
      log(s, line, 'politics');
    }
    const footing = STANCE_TARGET[footingIn(def, s.year)];
    const target = fighting(s, def) ? Math.min(footing, STANCE_TARGET.hostile) : footing;
    f.attitude = clamp(Math.round(f.attitude + (target - f.attitude) / 4 + gauss(s) * 4), -100, 100);
    f.might = clamp(Math.round(f.might + (strengthIn(def, s.year) - f.might) / 3 + gauss(s) * 2), 0, 100);
    // a Roman who governs next door and keeps the peace is known, and liked a little, at their court
    if (cmd && def.borders.includes(cmd.province) && !s.world.wars.some((w) => w.province === cmd.province && w.name === def.warName)) bumpYou(f, 3);
  }
  frontierRaids(s);
}

// ————— raids that become wars —————

/** The Roman provinces the power could raid now: its own neighbours, at peace, where its warriors are a danger this year. */
function raidTargets(s: GameState, def: PowerDef): ProvinceDef[] {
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
  s.sflags[`fw_${def.id}`] = `${war.id}|${war.province}`;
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

function makePeace(s: GameState, def: PowerDef, prov: string, won: boolean): void {
  const f = foreignOf(s, def.id);
  const where = provinceNameIn(prov, s.year);
  const a = bump(f, 'attitude', 15);
  const m = bump(f, 'might', won ? -10 : 5);
  log(s, won
    ? `PEACE: ${def.people} send envoys to sue for peace, and the frontier of ${where} is quiet again (${said('their attitude to Rome', a, 15)}, ${said('their might', m, -10)}).`
    : `PEACE: ${def.people} make peace as victors, and their envoys do not bow; the frontier of ${where} is quiet for now (${said('their attitude to Rome', a, 15)}, ${said('their might', m, 5)}).`, 'war');
}

function watchWars(s: GameState): void {
  const held = new Set(Object.values(POWER_DEFS).map((d) => s.sflags[`fw_${d.id}`]?.split('|')[0]).filter(Boolean));
  for (const def of Object.values(POWER_DEFS)) {
    if (!def.warName) continue;
    const key = `fw_${def.id}`;
    const mark = s.sflags[key];
    if (mark) {
      const [wid, prov] = mark.split('|');
      const war = s.world.wars.find((w) => w.id === wid);
      if (war && !war.hist) {
        s.flags[key] = Math.round(war.progress);
        yourNameAbroad(s, def, war);
        continue;
      }
      const won = (s.flags[key] ?? 0) >= 0;
      delete s.sflags[key];
      delete s.flags[key];
      // a great war of history has taken it over (it tells its own end), or the power itself is gone
      if (!war && stands(s, def)) makePeace(s, def, prov, won);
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
    if (n.notPrinceps && s.princepsId === s.playerId) continue;
    s.flags[newsKey(n)] = s.year;
    const f = foreignOf(s, def.id);
    if (n.attitude) bump(f, 'attitude', n.attitude);
    if (n.might) bump(f, 'might', n.might);
    log(s, n.text, n.kind);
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

function envoys(s: GameState): void {
  if (absMonth(s) - (s.flags.fenvAt ?? -1e6) < 6 || !chance(s, ENVOY_CHANCE)) return;
  const list = envoyPowers(s);
  if (!list.length) return;
  const def = pick(s, list);
  s.flags.fenvAt = absMonth(s);
  foreignOf(s, def.id).lastAt = absMonth(s);
  const pc = player(s);
  // before AD 14 the Senate hears embassies, and a senator in Rome is there to speak; from AD 14 Caesar receives them
  const hears = s.year < 14 && pc.senator && s.player.inRome && !pc.exiled && !s.player.command && s.princepsId !== s.playerId;
  if (hears && s.flags.fenvYear !== s.year && !s.pending.length) {
    s.flags.fenvYear = s.year;
    const kind = envoyKind(s, def.id);
    const c = { power: def.id, kind };
    s.pending.push({ eventId: 'foreign_envoys', ctx: { ...c, open: rollOpening(s, `fenv_${kind}`, OPENINGS[kind], c) } });
    return;
  }
  log(s, `Envoys of ${sender(s, def)} are ${s.year >= 14 ? 'received by Caesar' : 'heard by the Senate'}.`, 'politics');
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
    { text: (s, c) => `${cap(envoysOf(s, c))} come before the Senate in mourning clothes. A Roman governor across their border, they say, quarters his soldiers in their towns, takes their grain at his own price, and has had one of their magistrates flogged for refusing him. They name him in the Senate house, and his friends shift on their benches.` },
    { text: (s, c) => `${cap(envoysOf(s, c))} have come about the tax-farmers. The agents of a Roman company have crossed into their country to collect what they say is owed, driven off the cattle and sold free men for debt, and ${master(s, c)} would have the Senate call them back.` },
    { text: (s, c) => `${cap(envoysOf(s, c))} bring a long complaint, read out by an interpreter. Roman moneylenders lent ${master(s, c)} silver at forty-eight in the hundred, and now an officer with a troop of horse sits in their council house until it is paid.` },
  ],
  demand: [
    { text: (s, c) => `${cap(envoysOf(s, c))} do not bow. They tell the Senate that Roman traders and Roman soldiers have crossed the frontier their fathers set, and that ${master(s, c)} will not ask twice.` },
    { text: (s, c) => `${cap(envoysOf(s, c))} bring gifts, and an insult wrapped in them: Rome is to stop meddling in the quarrels of their neighbours and to accept the lands taken from them by ${master(s, c)}, or the rest will be taken too.` },
    { text: (s, c) => `${cap(envoysOf(s, c))} are hard men in strange dress, and their spokesman talks through an interpreter, plainly: the hostages Rome holds are to be sent home and the Roman posts on the border pulled back, or ${master(s, c)} will come for them.` },
  ],
};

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
      return `${open.text(s, c)}\n\n${ask} The House will hear them and vote, and a senator who speaks is remembered at their court.${court}`;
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
};
Object.assign(EVENTS, EV);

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
  envoys(s);
}
