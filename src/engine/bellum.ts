// War by the vote of the Roman people (R402): the consul in office, or Caesar, moves war on a power beyond the frontier,
// or moves to renew a friendship with one. In the Republic the people declared war: the consul asked the centuries
// whether they willed and ordered war on King Philip and the Macedonians, and in 200 BC, weary of Hannibal's war, they
// first voted it down, until the consul shamed them into it (Livy 31.6–8). Then a fetial priest hurled a spear over the
// column of war before the temple of Bellona, into a plot of ground that stood for the enemy's land (Ovid, Fasti
// 6.205–208). Under the emperors Caesar's will declared war and the Senate applauded. A friendship was renewed with the
// gifts the Senate sent friendly kings: an ivory curule chair, an ivory sceptre, an embroidered toga (Livy 27.4.8–10,
// 30.17.13, 31.11.11–12).
// R418: neither motion is offered for a people Rome has not yet met (data/firstContact.ts metRome); the first embassy
// to a people Rome has never befriended seeks a friendship, later ones renew it (flags amicitia_<power> = the year it
// was first sought; a friendly footing in data/powers*.ts, or an older friendship in data/firstContact.ts, counts as one
// made already); and the gifts suit the court: a king's or a queen's for a kingdom, its council's and envoys' for a
// city or a league, torques and horses only for the chiefs of a tribe (Livy 43.5.8–9, 43.6.10, 44.14.1–4).
// A war carried here is pushed as a raid is (engine/foreign.ts frontierRaids), and foreign.ts watchWars follows it under
// the power's name to its peace; the consul who moved it draws its province at the end of his year (sflags.bellumProv,
// read by engine/military.ts assignCommand).
import { dictatorCaesar } from './rulerWords';
import type { ForeignPower, GameState, War } from './types';
import { ACTIONS } from './actions';
import { rulerStyle } from './abroad';
import { MAX_WARS, raidTargets } from './foreign';
import { atWarWithRome, attitudeWord, foreignOf, foreignView, mightWord, powersNow, rulerNow } from './foreignState';
import { atSeat, bordersIn, footingIn, POWER_DEFS, rulerIn, seatIn, type PowerDef } from '../data/powers';
import { FIRST_CONTACT, metRome } from '../data/firstContact';
import { PROVINCES, provinceNameIn, type ProvinceDef } from '../data/world';
import { provinceActive } from './provstate';
import { chance, clamp, pick, randInt } from './rng';
import { log, newId, player, stat } from './util';
import { factionName } from './factionNames';
import * as fx from './effects';

/** What a war carried does: their attitude to Rome falls to this at most, their regard for you, your dignitas, the
 *  Optimates against a hostile court and against a friend of Rome (an unjust war), stability lost for each degree. */
export const WAR = { att: -60, you: -20, dignitas: 3, just: 2, unjust: -5, stability: 2 } as const;
/** What a motion for war voted down does: your dignitas, and the court hears that Rome debated war on it. */
export const REFUSED = { dignitas: -2, att: -10, you: -10 } as const;
/** What a friendship renewed does: their attitude to Rome (at most 100), their regard for you, and the Optimates'
 *  favour in the Republic or Caesar's own glory (dignitas) under the emperors. */
export const AMICITIA = { att: 15, you: 10, optimates: 1, dignitas: 1 } as const;
/** What a first friendship sought does (Rome's first envoys to a people it has met but never befriended): a smaller
 *  warming of the court, with the same word in Rome. */
export const SEEK = { att: 8, you: 5, optimates: 1, dignitas: 1 } as const;

const sg = (n: number): string => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number): string => (n < 0 ? `−${-n}` : `${n}`);
const pct = (p: number): string => `${Math.round(p * 100)}%`;
/** A share of the odds as a signed percentage: "+15%", "−20%". */
const sp = (p: number): string => sg(Math.round(p * 100)) + '%';
const den = (n: number): string => `${n < 0 ? '−' : ''}${Math.abs(Math.round(n)).toLocaleString('en-US')} denarii`;
const cap1 = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const list = (xs: string[]): string => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);

/** The player is the Princeps: his will declares war, and no vote is taken. */
export const asCaesar = (s: GameState): boolean => s.princepsId === s.playerId;
/** What the texts call him: Caesar, or the First Citizen before there was an Augustus. */
const lord = (s: GameState): string => (s.year >= -27 || dictatorCaesar(s) ? 'Caesar' : 'the First Citizen');

/** Who may move war or a friendship now: in the Republic the consul in office, in Rome; under the emperors Caesar. */
export function canMove(s: GameState): boolean {
  const pc = player(s);
  if (!pc.alive || pc.exiled) return false;
  if (asCaesar(s)) return true;
  return (s.era === 'republic' || s.era === 'crisis') && pc.currentOffice === 'consul' && s.player.inRome;
}

/** A friend, ally or client of Rome by its footing in this age: a war on it is an unjust war. */
const friendOfRome = (s: GameState, def: PowerDef): boolean => ['ally', 'client', 'friend'].includes(footingIn(def, s.year));
/** A hostile, wary or warring people by its footing: a war on it is a just war. */
const foeOfRome = (s: GameState, def: PowerDef): boolean => ['hostile', 'wary', 'war'].includes(footingIn(def, s.year));
/** The Roman provinces on the power's border that stand this year (ids). */
const neighbours = (s: GameState, def: PowerDef): string[] => bordersIn(def, s.year).filter((id) => !!PROVINCES[id] && provinceActive(s, PROVINCES[id]));

/** Change a power's attitude within its bounds; returns the change that really happened. */
function bumpAtt(f: ForeignPower, d: number): number {
  const before = f.attitude;
  f.attitude = clamp(Math.round(before + d), -100, 100);
  return f.attitude - before;
}
/** Change the court's regard for you (unknown counts as 0); returns the change that really happened. */
function bumpYou(f: ForeignPower, d: number): number {
  const before = f.you ?? 0;
  f.you = clamp(Math.round(before + d), -100, 100);
  return f.you - before;
}
/** "their regard for you −20", or that it can move no further. */
function said(what: string, real: number, asked: number): string {
  if (real === 0 && asked !== 0) return `${what} can ${asked > 0 ? 'rise no higher' : 'fall no lower'}`;
  return `${what} ${sg(real)}`;
}

// ————— the motion for war —————

/** The powers on a Roman frontier that Rome could fight under their own name: they stand this year, their armies carry
 *  a name in Rome's wars, Rome has met them (data/firstContact.ts), and they border a Roman province. */
export function warFronts(s: GameState): PowerDef[] {
  return powersNow(s).filter((d) => !!d.warName && metRome(s, d.id) && neighbours(s, d).length > 0);
}

/** The Roman provinces where a war moved on the power would be fought: those it could raid now (foreign.ts
 *  raidTargets: on its border, at peace, its warriors a danger this year by data/world.ts ENEMY_YEARS). Caesar's own
 *  will needs no danger (R500): emperors made war out of quiet frontiers too (Claudius in Britain in 43, Trajan in
 *  Dacia in 101 and against Parthia in 114; Suetonius, Claudius 17; Cassius Dio 68.6, 68.17), so for him any province
 *  on its border that stands and is at peace is open, if its warriors have crossed into it in some age (its enemies
 *  in data/world.ts, whatever their years). A consul's motion keeps to the raid's frontiers. */
export function warTargets(s: GameState, def: PowerDef): ProvinceDef[] {
  if (!asCaesar(s)) return raidTargets(s, def);
  const name = def.warName;
  if (!name) return [];
  return neighbours(s, def).map((id) => PROVINCES[id]).filter((p) => !s.world.wars.some((w) => w.province === p.id) && p.enemies.includes(name));
}

/** Why war cannot be moved on this power now, or undefined. */
export function warBar(s: GameState, def: PowerDef): string | undefined {
  if (atWarWithRome(s, def.id)) return `Rome is at war with ${def.people} already.`;
  if (warTargets(s, def).length) return undefined;
  const fronts = neighbours(s, def);
  if (fronts.length && fronts.every((id) => s.world.wars.some((w) => w.province === id))) {
    return `Every Roman province on their border is at war already (${fronts.map((id) => provinceNameIn(id, s.year)).join(', ')}): there is no field left where the legions could meet them.`;
  }
  return `No Roman province on their border lies open to a war with them this year: there is no frontier where the legions could meet them.`;
}

/** The parts of the chance that the Senate and the centuries carry a war on the power (the Republic): 30% to start;
 *  +1% for every 2 points of their hostility to Rome (−1% for every 2 of goodwill); +5% for every 3 points of your
 *  oratory; −10% for each war Rome already fights; −30% against a friend, ally or client of Rome; −10% while
 *  stability is below 40. Without a power: a people with no quarrel with Rome and no friendship (attitude 0). */
export function warParts(s: GameState, id?: string): { base: number; hate: number; oratory: number; wars: number; friend: number; unrest: number } {
  const def = id ? POWER_DEFS[id] : undefined;
  const att = def ? foreignView(s, def.id)?.attitude ?? 0 : 0;
  return {
    base: 0.3,
    hate: -att / 200,
    oratory: stat(player(s), 'oratory') / 60,
    wars: -0.1 * s.world.wars.length,
    friend: def && friendOfRome(s, def) ? -0.3 : 0,
    unrest: s.world.stability < 40 ? -0.1 : 0,
  };
}

/** The chance a motion for war on the power is carried: 5–90% in the Republic; Caesar's will is certain. */
export function warOdds(s: GameState, id?: string): number {
  if (asCaesar(s)) return 1;
  const p = warParts(s, id);
  return clamp(p.base + p.hate + p.oratory + p.wars + p.friend + p.unrest, 0.05, 0.9);
}

/** How bad a war on the power is: 3 at might 70 or more, 2 at 45 or more, else 1 (as a raid's, foreign.ts). */
export const warSeverity = (might: number): number => (might >= 70 ? 3 : might >= 45 ? 2 : 1);

/** The Optimates' word on a war on the power: +2 against a hostile, wary or warring people, −5 against a friend, ally
 *  or client of Rome (an unjust war), nothing against a neutral one. */
export const warStanding = (s: GameState, def: PowerDef): number => (friendOfRome(s, def) ? WAR.unjust : foeOfRome(s, def) ? WAR.just : 0);

function partsText(s: GameState, def: PowerDef): string {
  const p = warParts(s, def.id);
  const n = s.world.wars.length;
  const bits = ['30% to start'];
  if (Math.round(p.hate * 100)) bits.push(`${p.hate > 0 ? 'their hostility to Rome' : 'their goodwill to Rome'} ${sp(p.hate)}`);
  bits.push(`your oratory ${sp(p.oratory)}`);
  if (n) bits.push(`${n} war${n === 1 ? '' : 's'} Rome already fights ${sp(p.wars)}`);
  if (p.friend) bits.push(`a friend of Rome ${sp(p.friend)}`);
  if (p.unrest) bits.push(`stability below 40 ${sp(p.unrest)}`);
  return bits.join(', ');
}

function warDetail(s: GameState, def: PowerDef): string {
  const f = foreignView(s, def.id)!;
  const provs = warTargets(s, def).map((p) => provinceNameIn(p.id, s.year));
  const sev = warSeverity(f.might);
  const you = f.you ?? 0;
  const st = warStanding(s, def);
  const odds = asCaesar(s) ? `${cap1(lord(s))}'s will is certain` : `Odds ${pct(warOdds(s, def.id))}: ${partsText(s, def)}`;
  const where = provs.length ? `War in ${list(provs)} (severity ${sev}: stability ${sg(-WAR.stability * sev)})` : 'No province open to a war with them';
  const stand = st ? `, ${sg(st)} standing with the ${factionName(s, 'optimates')}${st < 0 ? ' (an unjust war on a friend of Rome)' : ''}` : '';
  const att = f.attitude <= WAR.att ? `their attitude to Rome stays ${num(f.attitude)}` : `their attitude to Rome ${num(f.attitude)} → ${num(WAR.att)}`;
  const out = `${odds}. ${where}; ${att}, their regard for you ${num(you)} → ${num(clamp(you + WAR.you, -100, 100))}, dignitas ${sg(WAR.dignitas)}${stand}.`;
  if (asCaesar(s)) return out;
  return `${out} Voted down: dignitas ${sg(REFUSED.dignitas)}, their attitude to Rome ${sg(REFUSED.att)}, their regard for you ${sg(REFUSED.you)}.`;
}

const CARRIED: ((s: GameState, def: PowerDef, where: string) => string)[] = [
  (_s, def, where) => `You move in the Senate that war be declared on ${def.people}, and the House votes it. On the Campus Martius you put the question to the centuries, whether they will and order war on ${def.people}, and century after century votes yes. Before the temple of Bellona a fetial priest hurls a spear over the column of war into the plot of ground that stands for the enemy's land. The war will be fought in ${where}.`,
  (_s, def, where) => `The fathers hear you out and vote for war on ${def.people}; the centuries, called to the Campus Martius at dawn, will and order it before noon. A fetial priest carries a spear to the temple of Bellona and hurls it over the little column of war into the ground that stands for their country. The war will be fought in ${where}.`,
];
const CAESAR_CARRIED: ((s: GameState, def: PowerDef, where: string) => string)[] = [
  (s, def, where) => `You tell the Senate that ${def.people} have earned the anger of Rome, and the fathers rise as one to applaud the will of ${lord(s)}. You go down to the temple of Bellona yourself, as the fetial priests did of old, and hurl a spear dipped in blood over the column of war. The war will be fought in ${where}.`,
  (s, def, where) => `${cap1(lord(s))}'s letter to the Senate is read out: ${def.people} have broken faith, and Rome will make war on them. The House applauds for a long time. Before the temple of Bellona you hurl the spear over the column of war with your own hand. The war will be fought in ${where}.`,
];
const VOTED_DOWN: ((s: GameState, def: PowerDef) => string)[] = [
  (s, def) => `The House votes for war on ${def.people}, but on the Campus Martius the centuries are weary of levies and of graves, and nearly every century votes no${s.year > -200 ? ', as the centuries once refused war on Philip of Macedon' : ''}. You go home with your lictors and nothing else.`,
  (_s, def) => `You move for war on ${def.people}, but the House will not follow you: one consular after another rises to say that Rome has wars enough, and the motion fails.`,
];

/** War carried (or willed by Caesar): a war under the power's name in a province on its border, pushed as foreign.ts
 *  frontierRaids pushes one, with its effects on the court, your name, the Optimates and the state. */
export function declareWar(s: GameState, def: PowerDef): string {
  const targets = warTargets(s, def);
  if (!targets.length) return warBar(s, def) ?? 'There is no field where the legions could meet them.';
  const prov = pick(s, targets);
  const f = foreignOf(s, def.id);
  const severity = warSeverity(f.might);
  const war: War = {
    id: newId(s, 'w'), name: def.warName!, province: prov.id, enemyStrength: clamp(Math.round(25 + f.might * 0.7 + randInt(s, -5, 5)), 20, 95),
    startedYear: s.year, progress: 0, severity,
  };
  s.world.wars.push(war);
  const where = provinceNameIn(prov.id, s.year);
  const before = f.attitude;
  f.attitude = Math.min(f.attitude, WAR.att);
  const dy = bumpYou(f, WAR.you);
  const st0 = s.world.stability;
  s.world.stability = clamp(st0 - WAR.stability * severity, 0, 100);
  const dst = Math.round(s.world.stability - st0);
  const caesar = asCaesar(s);
  if (!caesar) s.sflags.bellumProv = `${prov.id}|${s.year}`;
  const r = rulerNow(s, def.id);
  log(s, caesar
    ? `WAR: at your word a spear dipped in blood is hurled over the column of war before the temple of Bellona, and Rome is at war with ${def.people}${r ? ` under ${r}` : ''} in ${where}.`
    : `WAR: the centuries vote for war on ${def.people}${r ? ` under ${r}` : ''}, and a fetial priest hurls the spear over the column of war before the temple of Bellona. The legions will meet them in ${where}.`, 'war');
  const head = pick(s, caesar ? CAESAR_CARRIED : CARRIED)(s, def, where);
  const att = f.attitude < before ? `their attitude to Rome ${num(before)} → ${num(f.attitude)}` : `their attitude to Rome stays ${num(f.attitude)}`;
  const st = warStanding(s, def);
  return fx.join(head, `${cap1(def.people)} hear of it (${att}, ${said('their regard for you', dy, WAR.you)})`, fx.dignitas(s, WAR.dignitas),
    st ? fx.standing(s, 'optimates', st) : '', st < 0 ? '(an unjust war on a friend of Rome)' : '',
    dst ? `stability ${sg(dst)}` : 'stability can fall no lower', `(a war of severity ${severity})`);
}

/** A motion for war voted down (the Republic): your dignitas, and the court hears that Rome debated war on it. */
export function refuseWar(s: GameState, def: PowerDef): string {
  const f = foreignOf(s, def.id);
  const da = bumpAtt(f, REFUSED.att);
  const dy = bumpYou(f, REFUSED.you);
  const head = pick(s, VOTED_DOWN)(s, def);
  return fx.join(head, fx.dignitas(s, REFUSED.dignitas), `${cap1(def.people)} hear that Rome debated war on them (${said('their attitude to Rome', da, REFUSED.att)}, ${said('their regard for you', dy, REFUSED.you)})`);
}

ACTIONS.push({
  id: 'bellum_indicere', name: 'Move for War', category: 'office',
  desc: 'Move that Rome declare war on a power beyond the frontier. A consul puts it to the Senate and then to the centuries; the First Citizen\'s will is enough. If war is declared, a spear is hurled over the column of war before the temple of Bellona.',
  visible: (s) => canMove(s),
  blocked: (s) => {
    if (s.flags.bellumYear === s.year) return 'You have moved war once this year already: no motion for war again before next January.';
    const n = s.world.wars.length;
    if (n >= MAX_WARS) return `Rome fights ${n} wars already (no more than ${MAX_WARS} at once): the legions can take on no more.`;
    return null;
  },
  odds: (s, arg) => warOdds(s, arg),
  gain: (s) => {
    const opt = factionName(s, 'optimates');
    const carried = `war on them in a Roman province on their border (severity 3 at their might 70 or more, 2 at 45 or more, else 1; stability −${WAR.stability} for each degree), their attitude to Rome falls to ${num(WAR.att)} or lower, their regard for you ${sg(WAR.you)}, dignitas ${sg(WAR.dignitas)}, ${sg(WAR.just)} standing with the ${opt} against a hostile, wary or warring people or ${sg(WAR.unjust)} against a friend, ally or client of Rome (an unjust war; none against a neutral people)`;
    if (asCaesar(s)) return `${cap1(lord(s))}'s will is certain: the Senate applauds, and there is ${carried}. Once a year.`;
    const o = stat(player(s), 'oratory'), n = s.world.wars.length;
    return `Odds: 30% to start, +1% for every 2 points of their hostility to Rome (−1% for every 2 of goodwill), +5% for every 3 points of your oratory (yours ${o}: ${sp(o / 60)}), −10% for each war Rome already fights (now ${n}), −30% against a friend, ally or client of Rome, −10% while stability is below 40 (now ${Math.round(s.world.stability)}); between 5% and 90%. Carried: ${carried}. Voted down: dignitas ${sg(REFUSED.dignitas)}, their attitude to Rome ${sg(REFUSED.att)}, their regard for you ${sg(REFUSED.you)}. Once a year.`;
  },
  arg: {
    kind: 'route', label: 'War on which people?',
    options: (s) => warFronts(s).map((d) => {
      const f = foreignView(s, d.id)!;
      return { value: d.id, label: `${cap1(d.people)} (${attitudeWord(f.attitude)}, ${mightWord(f.might)}; ${asCaesar(s) ? 'certain' : pct(warOdds(s, d.id))})`, detail: warDetail(s, d), disabled: warBar(s, d) };
    }),
  },
  run: (s, arg) => {
    const def = arg ? POWER_DEFS[arg] : undefined;
    if (!def || !warFronts(s).some((d) => d.id === def.id)) return 'That people is not on a Roman frontier now.';
    const bar = warBar(s, def);
    if (bar) return bar;
    s.flags.bellumYear = s.year;
    if (asCaesar(s)) return declareWar(s, def);
    const p = warOdds(s, def.id); // the odds the player was shown, before the motion changes anything
    return chance(s, p) ? declareWar(s, def) : refuseWar(s, def);
  },
});

// ————— the embassy of friendship: sought, then renewed —————

/** The gifts an embassy of friendship carries, paid by the treasury: 4,000 denarii to a broken court, 16,000 to one at
 *  the height of its power (10,000 at might 50). */
export const amicitiaGifts = (s: GameState, id: string): number => Math.round((4000 + 120 * (foreignView(s, id)?.might ?? 50)) / 1000) * 1000;

/** Has Rome made a friendship with this power by now: one sought by an embassy of the game (flags amicitia_<power>),
 *  a friendly footing in any year so far (data/powers*.ts: friend, ally or client), or an older friendship the footing
 *  leaves out (data/firstContact.ts: Carthage's first treaty, the Aedui, the peace of Apamea). */
export function friendshipMade(s: GameState, def: PowerDef): boolean {
  if (s.flags[`amicitia_${def.id}`] !== undefined) return true;
  if (def.footing.some(([y, st], i) => (i === 0 || y <= s.year) && ['ally', 'client', 'friend'].includes(st))) return true;
  const old = FIRST_CONTACT[def.id]?.friend;
  return !!old && old.year <= s.year;
}

/** Why no embassy of friendship can go to this power now, or undefined. */
export function amicitiaBar(s: GameState, def: PowerDef): string | undefined {
  if (!metRome(s, def.id)) return `Rome has had no dealings with ${def.people} yet: the Senate has no road to them and no envoys who know their tongue.`;
  if (atWarWithRome(s, def.id)) return `Rome is at war with ${def.people}: there is no friendship to seek or renew while the legions are in the field.`;
  const g = amicitiaGifts(s, def.id);
  if (s.world.treasury < g) return `The treasury cannot pay the gifts (${den(g)}; it holds ${den(s.world.treasury)}).`;
  return undefined;
}

/** What the embassy carries, by the kind of court and not by whether its ruler's name is known: for a kingdom or an
 *  empire (or a city ruled by a king or a queen, as Palmyra was) the gifts the Senate gave friendly kings, an ivory
 *  curule chair, an ivory sceptre and an embroidered toga (Livy 27.4.8–10, 30.17.13, 31.11.11–12), or a queen's robe
 *  and purple cloak (Livy 27.4.10) when a queen reigns in her own right (the Candace of Meroë, Strabo 17.1.54); for a
 *  city or a league, the decree for its council and the two thousand asses a man the Senate gave the envoys of friendly
 *  cities, as to the Pamphylians who came to renew their friendship (Livy 43.6.10, 44.14.3–4); for a people of tribes,
 *  the golden torques, silver vessels and horses in their trappings the Senate gave Gallic chiefs (Livy 43.5.8–9,
 *  44.14.1–2). */
export function giftsFor(s: GameState, def: PowerDef): string {
  if (def.kind === 'tribes') return 'golden torques, silver cups and horses in their trappings for the chiefs, the gifts the Senate gives the chiefs of a free people';
  const name = rulerNow(s, def.id);
  const royal = def.kind === 'kingdom' || def.kind === 'empire' || (!!name && /\b(king|queen)\b/i.test(def.title));
  if (!royal) return 'the decree of friendship for their council and two thousand asses for each of their envoys, the gift the Senate gives the envoys of a friendly city';
  const h = rulerIn(def, s.year, s.month);
  if (name && h?.queen && h.name === name) return 'an embroidered robe and a purple cloak, the gifts the Senate sends a friendly queen';
  return 'an ivory curule chair, an ivory sceptre and an embroidered toga, the gifts the Senate sends a friendly king';
}

/** "the Britons", or the ruler by his style in the middle of a sentence ("King Micipsa of Numidia"). */
const whom = (s: GameState, def: PowerDef): string => (rulerNow(s, def.id) ? rulerStyle(s, def.id) : def.people);

function amicitiaDetail(s: GameState, def: PowerDef): string {
  if (!metRome(s, def.id)) return `Rome has had no dealings with ${def.people} yet.`;
  const f = foreignView(s, def.id)!;
  const you = f.you ?? 0;
  const k = friendshipMade(s, def) ? AMICITIA : SEEK;
  const glory = asCaesar(s) ? `dignitas ${sg(k.dignitas)}` : `${sg(k.optimates)} standing with the ${factionName(s, 'optimates')}`;
  const head = k === AMICITIA ? 'Renew an old friendship.' : 'Seek a first friendship: the first envoys Rome has ever sent them.';
  return `${head} Gifts from the treasury ${den(amicitiaGifts(s, def.id))} (it holds ${den(s.world.treasury)}): ${giftsFor(s, def)}. Their attitude to Rome ${num(f.attitude)} → ${num(Math.min(100, f.attitude + k.att))} (${attitudeWord(f.attitude)}), their regard for you ${num(you)} → ${num(clamp(you + k.you, -100, 100))}, ${glory}.`;
}

/** The friendship renewed: the treasury pays, and the court and the Optimates (or Caesar's glory) answer. */
export function renewFriendship(s: GameState, def: PowerDef): string {
  const g = amicitiaGifts(s, def.id);
  const f = foreignOf(s, def.id);
  s.world.treasury -= g;
  const da = bumpAtt(f, AMICITIA.att);
  const dy = bumpYou(f, AMICITIA.you);
  const to = rulerStyle(s, def.id);
  const gifts = giftsFor(s, def);
  const head = asCaesar(s)
    ? `At your word an embassy sets out for ${to}${def.kind === 'tribes' ? '' : ` ${atSeat(seatIn(def, s.year).name)}`} to renew the friendship of the Roman people, carrying ${gifts}. The Senate applauds the generosity of ${lord(s)}.`
    : `You move that the friendship of the Roman people with ${to} be renewed, and the House votes an embassy to ${def.kind === 'tribes' ? 'their country' : seatIn(def, s.year).name}, carrying ${gifts}.`;
  return fx.join(head, `The treasury pays ${den(g)} for the gifts`, `${cap1(def.people)} are pleased (${said('their attitude to Rome', da, AMICITIA.att)}, ${said('their regard for you', dy, AMICITIA.you)})`,
    asCaesar(s) ? fx.dignitas(s, AMICITIA.dignitas) : fx.standing(s, 'optimates', AMICITIA.optimates));
}

/** A first friendship sought: the Senate's first envoys to a people Rome has met but never befriended. The treasury
 *  pays the same gifts; the court warms a little (SEEK), and the friendship stands from this year (flags amicitia_<power>),
 *  so the next embassy renews it. */
export function seekFriendship(s: GameState, def: PowerDef): string {
  const g = amicitiaGifts(s, def.id);
  const f = foreignOf(s, def.id);
  s.world.treasury -= g;
  const da = bumpAtt(f, SEEK.att);
  const dy = bumpYou(f, SEEK.you);
  s.flags[`amicitia_${def.id}`] = s.year;
  const to = rulerStyle(s, def.id);
  const gifts = giftsFor(s, def);
  const where = def.kind === 'tribes' ? 'their country' : seatIn(def, s.year).name;
  const head = asCaesar(s)
    ? `At your word the first embassy Rome has ever sent to ${to} sets out for ${where} to seek the friendship of the Roman people, carrying ${gifts}. The Senate applauds ${lord(s)}, whose name reaches so far.`
    : `You move that the Senate send envoys to ${to} to seek the friendship of the Roman people, the first Rome has ever sent them, and the House votes an embassy to ${where}, carrying ${gifts}.`;
  return fx.join(head, `The treasury pays ${den(g)} for the gifts`, `${cap1(def.people)} receive Rome's first envoys with courtesy (${said('their attitude to Rome', da, SEEK.att)}, ${said('their regard for you', dy, SEEK.you)}), and the friendship of the Roman people with them dates from this year`,
    asCaesar(s) ? fx.dignitas(s, SEEK.dignitas) : fx.standing(s, 'optimates', SEEK.optimates));
}

ACTIONS.push({
  id: 'amicitia_renew', name: 'An Embassy of Friendship', category: 'office',
  desc: 'Send an embassy beyond the frontier, to seek the friendship of the Roman people with a people Rome has met but never befriended, or to renew an old one, with gifts that suit the court: an ivory chair, a sceptre and an embroidered toga for a king, a robe and a purple cloak for a queen, a decree and gifts of money for a city\'s council and envoys, golden torques and horses for the chiefs of a tribe. The treasury pays for them.',
  visible: (s) => canMove(s),
  blocked: (s) => {
    if (s.flags.amicitiaYear === s.year) return 'You have sent one embassy of friendship this year already: another must wait for next January.';
    const open = powersNow(s).filter((d) => metRome(s, d.id) && !atWarWithRome(s, d.id));
    if (!open.length) return null;
    const least = Math.min(...open.map((d) => amicitiaGifts(s, d.id)));
    if (s.world.treasury < least) return `The treasury cannot pay for an embassy's gifts (at least ${den(least)}; it holds ${den(s.world.treasury)}).`;
    return null;
  },
  gain: (s) => {
    const glory = (n: number) => (asCaesar(s) ? `dignitas ${sg(n)} (${lord(s)}'s own glory)` : `${sg(n)} standing with the ${factionName(s, 'optimates')}`);
    return `The treasury pays the gifts: 4,000 to 16,000 denarii by the court's might. A first embassy to a people Rome has met but never befriended seeks their friendship: their attitude to Rome ${sg(SEEK.att)}, their regard for you ${sg(SEEK.you)}, ${glory(SEEK.optimates)}. An embassy to an old friend renews it: their attitude to Rome ${sg(AMICITIA.att)}, their regard for you ${sg(AMICITIA.you)}, ${glory(AMICITIA.optimates)}. Attitude rises to 100 at most. Not for a people at war with Rome, nor one Rome has had no dealings with. Once a year.`;
  },
  arg: {
    kind: 'route', label: 'Friendship with which people?',
    options: (s) => {
      const all = powersNow(s);
      const met = all.filter((d) => metRome(s, d.id));
      const unmet = all.filter((d) => !metRome(s, d.id));
      return [
        ...met.map((d) => ({ value: d.id, label: `${friendshipMade(s, d) ? 'Renew friendship with' : 'Seek friendship with'} ${whom(s, d)} (gifts ${den(amicitiaGifts(s, d.id))})`, detail: amicitiaDetail(s, d), disabled: amicitiaBar(s, d) })),
        ...unmet.map((d) => ({ value: d.id, label: `${cap1(d.people)} (no dealings with Rome yet)`, detail: amicitiaDetail(s, d), disabled: amicitiaBar(s, d) })),
      ];
    },
  },
  run: (s, arg) => {
    const def = arg ? POWER_DEFS[arg] : undefined;
    if (!def || !powersNow(s).some((d) => d.id === def.id)) return 'That people does not stand as a power of its own now.';
    const bar = amicitiaBar(s, def);
    if (bar) return bar;
    s.flags.amicitiaYear = s.year;
    return friendshipMade(s, def) ? renewFriendship(s, def) : seekFriendship(s, def);
  },
});
