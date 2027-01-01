import { SENATORS_UNARMED, civilTitle, legionsThere } from '../data/imperium';
import { dictatorNow } from './util';
import { princeless } from './historyNames';
import { imperialNames } from './factionNames';
import { offerPatronage } from './patronCity';
import { battleBonus } from './education';
import { battleReligion, religionBattleLost, religionWarEnded } from './religionState';
import * as fx from './effects';
import type { GameState, War } from './types';
import { PROVINCES, enemiesFor, joinedToItaly, provinceNameIn } from '../data/world';
import { chance, clamp, gauss, pick, rand, randInt, weightedPick } from './rng';
import { grown, noteFight } from './manus'; // what fighting has taught him (R885)
import { addOpinion, addYears, age, hasHeld, lawEnacted, log, newId, player, sgn, shortName, stat, namesApart } from './util';
import { armyModifier, ensureRoster, LOST_LOSS, raiseRoster, rosterAfterBattle, WON_LOSS } from './campaign';
import { provinceActive, provState, recordHomecoming } from './provstate';
import { addTrait } from './effects';
import { absMonth, chargeable } from './courts';
import { enemyKind, GROUNDS, warFace, type EnemyKind, type Ground } from '../data/warfare';
import { followers } from './followingState';
import { foeName } from './foeName';
import { ruleScale } from './rules';
import { PER } from './usus';
import { foreignOf, powersNow, warOwner, warTemper } from './foreignState';
import { endure } from './paxSenatus';
import { apart, lateWest } from './galliae';
import { noteJourney } from './iterVitae';
import { LIMES_RECORD, RECORD_BY_ID, recordEnd, recordStart, recordStrength, type AnnalWar, type Teller } from '../data/limesRecord';
import { FOREIGN_NEWS } from '../data/foreignNews';
import { POWER_DEFS } from '../data/powers';
import { provinceFoe, provinceWarHeld } from './historyLock';
import { whose as poss } from '../data/whose';

export function activeProvinces(s: GameState) {
  return Object.values(PROVINCES).filter((p) => provinceActive(s, p));
}

export function yearlyWars(s: GameState): void {
  // under the emperors the wars on the map are history's (R500): no province rolls one of its own, and no slave war
  // rises; the record's wars begin in their months (startRecordWars), and a province's trouble is a local incident
  // for the man on the spot (engine/tumultus.ts)
  if (underEmperors(s)) { startRecordWars(s); return; }
  const w = s.world;
  // a great slave rising when the latifundia boil over
  // (on history's rails the slaves rise in the years they rose: data/histwars.ts)
  if (w.slaveUnrest > 80 && w.wars.length < 5 && provinceFoe(s, 'sicilia') === undefined && chance(s, 0.4)) {
    const prov = activeProvinces(s).find((p) => p.id === 'sicilia') ?? activeProvinces(s)[0];
    if (!w.wars.some((x) => x.province === prov.id)) {
      w.wars.push({ id: newId(s, 'w'), name: 'Rebel slaves', province: prov.id, enemyStrength: 55 + randInt(s, -5, 10), startedYear: s.year, progress: 0, severity: 2 });
      log(s, `SERVILE WAR: the slaves of ${prov.name} rise in their tens of thousands!`, 'war');
      w.slaveUnrest = clamp(w.slaveUnrest - 40, 0, 100);
      w.stability = clamp(w.stability - 4, 0, 100);
    }
  }
  for (const prov of activeProvinces(s)) {
    if (w.wars.length >= 4) break;
    if (w.wars.some((x) => x.province === prov.id)) continue;
    const foes = foesNow(s, prov);
    if (!foes.length) continue; // a province at peace in this age
    // its odds this year (frontierWarOdds, which the province map shows), drawn even when a peace makes them nil
    const risk = frontierWarOdds(s, prov.id);
    if (rand(s) < risk) {
      const severity = chance(s, 0.15) ? 3 : chance(s, 0.4) ? 2 : 1;
      const war: War = {
        id: newId(s, 'w'), name: weightedPick(s, foes, (f) => warTemper(s, f)) ?? pick(s, foes), province: prov.id, enemyStrength: 30 + severity * 15 + randInt(s, -10, 10),
        startedYear: s.year, progress: 0, severity,
      };
      w.wars.push(war);
      s.flags[`hl_war_${prov.id}`] = s.year;
      log(s, `WAR: ${war.name} rise in ${provinceNameIn(prov.id, s.year)}${severity === 3 ? ` — a grave threat to ${imperialNames(s) ? 'the Empire' : 'the Republic'}!` : '.'}`, 'war');
      w.stability = clamp(w.stability - severity * 2, 0, 100);
    }
  }
}

/** The chance a war breaks out in a province this year, as yearlyWars draws it (the province map shows it): none while
 *  four wars burn, a war burns there already, or the province has no enemies in this age; else its risk, lower as Rome's
 *  armies are stronger, scaled by the Frontiers dial (engine/rules.ts) and by the temper of the peoples beyond it
 *  (foreignState.ts warTemper: friends seldom rise, and none under a peace that holds, data/peaces.ts). */
export function frontierWarOdds(s: GameState, provId: string): number {
  const prov = PROVINCES[provId];
  const w = s.world;
  if (underEmperors(s)) return 0; // under the emperors no province rolls a war: they come from the record (R500)
  if (!prov || w.wars.length >= 4 || w.wars.some((x) => x.province === provId)) return 0;
  const foes = foesNow(s, prov);
  if (!foes.length) return 0;
  const temper = foes.reduce((t, f) => t + warTemper(s, f), 0) / foes.length;
  // a war history records in these years comes sooner than a common frontier's chance of one (data/historyLock.ts)
  const known = provinceFoe(s, provId) ? Math.max(prov.warRisk, KNOWN_WAR) : prov.warRisk;
  return clamp(known * (1.5 - w.militaryStrength / 100) * ruleScale(s, 'frontiers') * temper, 0, 1);
}
/** The yearly risk of a war in a province in the years history records one there, before the scales of the armies and the dials. */
const KNOWN_WAR = 0.6;
/** The peoples who may rise in a province this year: while history runs on its rails, the one it records there or none. */
function foesNow(s: GameState, prov: (typeof PROVINCES)[string]): string[] {
  const his = provinceFoe(s, prov.id);
  return his === undefined ? enemiesFor(prov, s.year) : his === null ? [] : [his];
}

export function monthlyWars(s: GameState): void {
  tellWaiting(s); // last month's days of the record's wars that the world's news did not tell (R500)
  startRecordWars(s); // the record's wars due this month begin (R500)
  forgetRecordWars(s);
  const w = s.world;
  const cmd = s.player.command;
  const now = absMonth(s);
  for (const war of [...w.wars]) {
    const playerHere = cmd && fightsIt(s, war);
    const rec = recordOf(s, war), onMap = s.vita?.war === war.id; // on the map the enemy presses there, and the war stands as the map says (conquest/vita.ts, R742)
    if (!playerHere && !(onMap && s.vita?.staff?.free)) {
      const drift = (w.militaryStrength - war.enemyStrength) / 12 + gauss(s) * 7 + 1.5;
      // a great war moves mostly through its chapters (histwars.ts)
      war.progress += war.hist ? drift * 0.5 : drift;
      // a war of the record leans toward the end history gave it (R500)
      if (rec) war.progress += (RECORD_LEAN[rec.outcome] - war.progress) * 0.08;
    } else if (playerHere && !onMap) {
      // enemy pressure if the player sits idle
      war.progress -= war.enemyStrength / 40;
    }
    // a great war can only be won in its last chapter
    if (war.hist) war.progress = Math.min(90, war.progress);
    // your own war is not over until a stronghold falls or they ask for terms: battles alone only bring it to that point
    else if (playerHere && cmd.war === war.id && !war.stronghold && !onMap) {
      war.progress = Math.min(80, war.progress);
      if (war.progress >= 60 && (cmd.campaign?.wins ?? 0) >= 2 && absMonth(s) - (war.envoysAt ?? -1e6) >= 6 && chance(s, 0.35) && !s.pending.some((e) => e.eventId === 'enemy_envoys')) {
        war.envoysAt = absMonth(s);
        s.pending.push({ eventId: 'enemy_envoys', ctx: { war: war.id } });
      }
    }
    if (rec) {
      // Rome's generals do not end a war of the record before its date; the player's own war is his to win or lose
      if (!(playerHere && cmd.war === war.id)) war.progress = clamp(war.progress, -RECORD_HOLD, RECORD_HOLD);
      if (playerHere) muteDays(s, rec);
      recordBlow(s, war, rec, !!playerHere);
      if (now >= recordEnd(rec)) { endRecordWar(s, war, rec); continue; }
    }
    endure(s, war); // a great war is not lost before its own end has come (engine/paxSenatus.ts, R459)
    const held = playerHere ? undefined : provinceWarHeld(s, war); // nor a province's war that history records (engine/historyLock.ts, R541)
    if (held) war.progress = Math.max(held.floor, war.progress + held.on);
    if (war.progress >= 100) endWar(s, war, true);
    else if (war.progress <= -100) endWar(s, war, false);
  }
  const strain = w.wars.reduce((a, x) => a + x.severity, 0);
  w.treasury -= strain * 25_000;
  if (strain > 4) w.stability = clamp(w.stability - 0.3, 0, 100);
  // under the emperors what a province rolls is a local incident for the man on the spot (engine/tumultus.ts), not a war
  if (underEmperors(s)) for (const roll of localRolls) roll(s);
}

/** The war is his to fight: he commands soldiers in its province. A governor without any has it fought round him by
 *  another man, and neither wins it nor loses it (R701b). */
export function fightsIt(s: GameState, war: War): boolean {
  const cmd = s.player.command;
  return !!cmd && cmd.province === war.province && (cmd.legions > 0 || cmd.war === war.id);
}

/** A war ends, won or lost: the treasury, the state and the commander feel it. `told`: its end has been told already
 *  (a war of the record, endRecordWar), so the plain line of its end is not written again. */
export function endWar(s: GameState, war: War, won: boolean, told = false): void {
  const w = s.world;
  const rec = recordOf(s, war) ?? LIMES_RECORD.find((r) => r.name === war.name && r.province === war.province && absMonth(s) >= recordStart(r) && absMonth(s) <= recordEnd(r));
  w.wars = w.wars.filter((x) => x !== war);
  if (s.sflags.cladesWar === war.id) s.flags.cladesWarWon = won ? 1 : 0; // for the man who was in it (engine/clades.ts)
  const prov = PROVINCES[war.province];
  const cmd = s.player.command;
  if (cmd && cmd.war === war.id && cmd.campaign) cmd.campaign.wins = 0; // a new war, if one comes, is counted afresh
  if (won) {
    w.treasury += war.severity * 800_000;
    w.stability = clamp(w.stability + war.severity * 2, 0, 100);
    if (cmd && fightsIt(s, war)) {
      log(s, `VICTORY: the war against ${war.name} in ${prov.name} is won under your command!`, 'good');
      s.flags.wonWarAsCommander = 1;
      if (rec) s.flags[`lrwon_${rec.id}`] = s.year;
      s.sflags.lastWonWar = war.province;
      cmd.war = undefined;
      const vow = religionWarEnded(s, true);
      if (vow) log(s, vow, 'event');
    } else {
      // a war under a power's name is told once, with that power's peace (foreign.ts watchWars)
      if (!told && !warOwner(s, war.id)) log(s, `The war against ${war.name} in ${prov.name} ends in Roman victory.`, 'war');
      // an NPC general petitions for a triumph
      // (none on history's rails: the men who triumphed are on record, and no other is made up)
      const generals = (provinceFoe(s, war.province) !== undefined ? [] : Object.values(s.people)).filter((p) => p.alive && p.gender === 'm' && p.senator && p.offices.some((o) => (o.office === 'consul' || o.office === 'praetor') && Math.abs(o.year - s.year) <= 2));
      // under the emperors only the Princeps' house triumphs (after 19 BC)
      if (generals.length && war.severity >= 2 && !imperialNames(s)) {
        const g = pick(s, generals);
        s.flags.triumphPetition = 1;
        s.sflags.triumphPetitionId = g.id;
      }
    }
  } else {
    w.stability = clamp(w.stability - war.severity * 6, 0, 100);
    w.militaryStrength = clamp(w.militaryStrength - war.severity * 6, 0, 100);
    w.plebUnrest = clamp(w.plebUnrest + war.severity * 4, 0, 100);
    const yours = !!cmd && fightsIt(s, war);
    if (!told && (yours || !warOwner(s, war.id))) log(s, `DISASTER: Roman arms are defeated by ${war.name} in ${prov.name}.`, 'bad');
    if (yours) {
      cmd.war = undefined;
      player(s).dignitas = Math.max(0, player(s).dignitas - 30);
      religionWarEnded(s, false);
    }
  }
}

// ————————————————— History's wars, not the dice's (R500, consultant review 37, L1) —————————————————
// Under the emperors the wars on the map come from the record of attested wars (data/limesRecord.ts): each begins in its
// month and ends by its date, with history's outcome, or, in a war the player commands, as his war stands. A province no
// longer rolls a war of its own (yearlyWars); its trouble is a local incident for the man on the spot (engine/tumultus.ts),
// never a war on the map. Each day of such a war is told once: where the world's news, the House or a scene tells it,
// the record keeps only its effects. Records: sflags lr_<record id> = the war's id while it burns, 'done' once it is over
// or missed; sflags lrw_<war id> = the record it came from; sflags lrb_<record id> once its dated blow has fallen;
// sflags lrt_<record id>_<n|b|e> = a day waiting to see whether the world's news tells it this month.

/** What a province rolls under the emperors instead of a war: a local incident for the man on the spot. engine/tumultus.ts
 *  registers its monthly roll here when engine/game.ts loads it (it imports the scenes, which import this file), and
 *  monthlyWars runs it. */
const localRolls: ((s: GameState) => void)[] = [];
export function onLocalRoll(roll: (s: GameState) => void): void {
  if (!localRolls.includes(roll)) localRolls.push(roll);
}

/** Rome under the emperors: from 27 BC, in the Principate and in the civil wars fought among its emperors. The Republic
 *  before 27 BC, and a Republic that never became the Principate, keep their rolls. */
export function underEmperors(s: GameState): boolean {
  return s.year >= -27 && (s.era === 'principate' || (s.era === 'civil_war' && s.sflags.cwFromPrincipate === '1'));
}

/** The record's entry a war on the map came from, if it came from one. */
export function recordOf(s: GameState, war: War): AnnalWar | undefined {
  const id = s.sflags[`lrw_${war.id}`];
  return id ? RECORD_BY_ID[id] : undefined;
}

/** Where a war of the record leans each month while Rome's generals fight it, by how history ended it; and how far its
 *  progress may run before its date (it never ends by the dice). */
const RECORD_LEAN: Record<AnnalWar['outcome'], number> = { won: 55, lost: -55, peace: 0 };
const RECORD_HOLD = 85;
/** In the player's own war, at its date: a victory from this far up, a defeat from this far down, terms between. */
const RECORD_WIN = 20, RECORD_LOSS = -40;

const cap1 = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/** One of the emperors a line names holds the throne: he reigns, alive, and is not the player (as data/foreignNews.ts
 *  reignsNow reads a line's `reigns`). */
function reignsOne(s: GameState, keys: string[]): boolean {
  const pr = s.princepsId ? s.people[s.princepsId] : undefined;
  return !!pr && pr.alive && pr.id !== s.playerId && !!pr.hist && keys.includes(pr.hist);
}
/** A line of the record is told as written: the emperor it names reigns (its `reigns` or `endReigns`), or, speaking
 *  only of "the emperor" or of a prince the game does not keep, the player does not wear the purple himself (`prince`). */
function asWritten(s: GameState, r: AnnalWar, keys: string[] | undefined): boolean {
  if (princeless(s, `${r.news} ${r.end} ${r.commander ?? ''}`)) return false;
  return keys ? reignsOne(s, keys) : !(r.prince && s.princepsId === s.playerId);
}
const plainNews = (s: GameState, r: AnnalWar): string =>
  `${cap1(r.name)} take up arms against Rome in ${provinceNameIn(r.province, s.year)}${r.leader ? `, led by ${r.leader}` : ''}.`;
const plainEnd = (s: GameState, r: AnnalWar): string => {
  const where = provinceNameIn(r.province, s.year);
  return r.outcome === 'won' ? `The war against ${r.name} in ${where} ends in Roman victory.`
    : r.outcome === 'lost' ? `Roman arms are beaten by ${r.name} in ${where}, and Rome makes peace on their terms.`
      : `The war against ${r.name} in ${where} ends in terms, with neither side broken.`;
};

/** When a line of the world's news (data/foreignNews.ts) falls due: its year, and its month as engine/foreign.ts
 *  newsMonth counts it (its own, or one fixed by its id; counted here, for foreign.ts reaches this file through
 *  court.ts and actions.ts). */
export function newsDue(id: string): { year: number; month: number } | undefined {
  const n = FOREIGN_NEWS.find((x) => x.id === id);
  if (!n) return undefined;
  if (n.month !== undefined) return { year: n.year, month: n.month };
  let h = 0;
  for (let i = 0; i < n.id.length; i++) h = (h * 31 + n.id.charCodeAt(i)) >>> 0;
  return { year: n.year, month: h % 12 };
}

/** A day of a war of the record is told once (R500). Told by another teller (`by`: data/limesRecord.ts Teller), the
 *  record keeps only its effects; a line of the world's news is told later in the month than the wars run, so the
 *  record's own line waits for next month (sflags lrt_<record id>_<beat>) and is told then only if the world's was not. */
function tellOnce(s: GameState, r: AnnalWar, beat: 'n' | 'b' | 'e', by: Teller | undefined, text: string, kind: 'war' | 'bad'): void {
  if (!text) return;
  if (typeof by === 'function') { if (!by(s)) log(s, text, kind); return; }
  if (by === undefined) { log(s, text, kind); return; }
  if (s.flags[`fn_${by}`] !== undefined) return;
  s.sflags[`lrt_${r.id}_${beat}`] = JSON.stringify({ by, text, kind });
}
/** Last month's waiting days of the record: each told now if the world's line did not tell it. */
function tellWaiting(s: GameState): void {
  for (const key of Object.keys(s.sflags)) {
    if (!key.startsWith('lrt_')) continue;
    let q: { by?: string; text?: string; kind?: 'war' | 'bad' } = {};
    try { q = JSON.parse(s.sflags[key]); } catch { /* a broken mark tells nothing */ }
    delete s.sflags[key];
    if (q.by && q.text && s.flags[`fn_${q.by}`] === undefined) log(s, q.text, q.kind ?? 'war');
  }
}
/** The world's lines that tell days of a war of the record (its opening, its blow, its end, its other days) are not told
 *  to the man who commands in its province when they fall due: his war has its own days. */
function muteDays(s: GameState, r: AnnalWar): void {
  for (const id of [r.newsBy, r.blow?.by, r.endBy, ...(r.days ?? [])]) {
    if (typeof id !== 'string') continue;
    const due = newsDue(id);
    if (due && due.year === s.year && s.month >= due.month && s.flags[`fn_${id}`] === undefined) s.flags[`fn_${id}`] = s.year;
  }
}

/** What a war of the record under a power's name does to that power's court as it ends won or lost, as engine/foreign.ts
 *  makePeace would do it (this end stands in for that telling, whose mark it takes away): their attitude to Rome +15,
 *  their might −10 beaten or +5 as victors, within their bounds. The words for the line, or '' (no standing power). */
function courtAfter(s: GameState, owner: string | undefined, won: boolean): string {
  if (!owner || !powersNow(s).some((d) => d.id === owner)) return '';
  const f = foreignOf(s, owner);
  const move = (k: 'attitude' | 'might', d: number): string => {
    const before = f[k];
    f[k] = clamp(Math.round(before + d), k === 'attitude' ? -100 : 0, 100);
    const what = k === 'attitude' ? 'attitude to Rome' : 'might';
    return f[k] === before ? `${what} can ${d > 0 ? 'rise no higher' : 'fall no lower'}` : `${what} ${sgn(f[k] - before)}`;
  };
  return `${poss(POWER_DEFS[owner]?.people ?? 'their')} ${move('attitude', 15)}, their ${move('might', won ? -10 : 5)}`;
}
/** A line with a note in brackets before its last stop. */
const noted = (text: string, note: string): string => (!note ? text : /[.!?]$/.test(text) ? `${text.slice(0, -1)} (${note})${text.slice(-1)}` : `${text} (${note})`);

/** The record's wars due this month begin (R500): each in its month, in a province Rome holds; one war at a time in a
 *  province, so a war due while a great war of history or another of the record burns there waits for it, and is
 *  missed if its own end comes first. A war already burning there under a power's name is taken over only if it is the
 *  same people's; any other war of the dice there is this one, under history's name. The player who commands the
 *  province takes the war as his own, and hears of it in the record's own words, not the world's. */
export function startRecordWars(s: GameState): void {
  if (!underEmperors(s)) return;
  const now = absMonth(s);
  for (const r of LIMES_RECORD) {
    if (now < recordStart(r) || now >= recordEnd(r) || s.sflags[`lr_${r.id}`]) continue;
    if (r.after && s.flags[`lrwon_${r.after}`]) continue; // the player broke its first leader himself
    if (r.invades && !asWritten(s, r, r.reigns)) continue; // his own march, and he is not there to make it
    const prov = PROVINCES[r.province];
    // a war against the people who hold the province themselves (Zenobia, 272) brings it back under Rome's orders
    const rebels = r.name === 'the Palmyrenes' && apart(s, r.province) === 'palmyra';
    if (r.name === 'the Palmyrenes' && s.flags.fn_palmyra_falls !== undefined) continue; // told as over: it does not begin after
    if (!prov || (!rebels && !provinceActive(s, prov))) continue;
    const there = s.world.wars.find((x) => x.province === r.province);
    if (there && (there.hist || recordOf(s, there) || (warOwner(s, there.id) && there.name !== r.name))) continue;
    let war: War;
    if (there) {
      there.name = r.name;
      there.severity = r.severity;
      there.enemyStrength = Math.max(there.enemyStrength, recordStrength(r));
      war = there;
    } else {
      war = { id: newId(s, 'w'), name: r.name, province: r.province, enemyStrength: recordStrength(r), startedYear: r.from, progress: 0, severity: r.severity };
      s.world.wars.push(war);
      s.world.stability = clamp(s.world.stability - r.severity * 2, 0, 100);
    }
    s.sflags[`lr_${r.id}`] = war.id;
    s.sflags[`lrw_${war.id}`] = r.id;
    const written = asWritten(s, r, r.reigns);
    if (!written) s.sflags[`lrp_${r.id}`] = '1';
    const news = written ? r.news : plainNews(s, r);
    // a war already on the map was told when it began: what history adds is told after it, without a second call to arms
    const line = there ? news : `WAR: ${news}${r.severity === 3 ? ' A grave threat to the Empire!' : ''}`;
    const cmd = s.player.command;
    if (cmd && cmd.province === r.province) {
      muteDays(s, r);
      log(s, line, 'war');
      if (!cmd.war && cmd.legions) { // a governor without soldiers has no part in it
        cmd.war = war.id;
        log(s, `This war is yours to fight: you hold the command in ${provinceNameIn(r.province, s.year)}.`, 'war');
      }
    } else tellOnce(s, r, 'n', r.newsBy, line, 'war');
  }
}

/** A war of the record that has left the map (the player won or lost it, or a great war of history took it over,
 *  engine/histwars.ts) is over for the record. */
function forgetRecordWars(s: GameState): void {
  for (const key of Object.keys(s.sflags)) {
    if (!key.startsWith('lrw_')) continue;
    const war = s.world.wars.find((x) => x.id === key.slice(4));
    if (war && !war.hist) continue;
    s.sflags[`lr_${s.sflags[key]}`] = 'done';
    delete s.sflags[key];
  }
}

/** A war of the record's dated blow (Fuscus' army lost beyond the Danube, Adrianople) falls in its month, if Rome's
 *  generals are fighting it: the player's own war has its own days. Where the world's news or a scene tells the day,
 *  only its effects fall here. */
function recordBlow(s: GameState, war: War, r: AnnalWar, playerHere: boolean): void {
  const b = r.blow;
  if (!b || s.sflags[`lrb_${r.id}`] || absMonth(s) < b.year * 12 + b.month) return;
  s.sflags[`lrb_${r.id}`] = '1';
  if (playerHere || !asWritten(s, r, r.reigns)) return;
  const w = s.world;
  const st0 = w.stability, mi0 = w.militaryStrength;
  w.stability = clamp(st0 - b.stability, 0, 100);
  w.militaryStrength = clamp(mi0 - b.military, 0, 100);
  war.progress = Math.max(-RECORD_HOLD, war.progress - 30);
  tellOnce(s, r, 'b', b.by, noted(b.text, `stability ${sgn(Math.round(w.stability - st0))}, military strength ${sgn(Math.round(w.militaryStrength - mi0))}`), 'bad');
}

/** A war of the record ends by its date. Fought by Rome's generals, it ends as history ended it, told once: by the
 *  record, with what it does to the court of the power whose war it was (engine/foreign.ts makePeace, which no longer
 *  tells it), or by the world's news or the House where they tell that day. Fought by the player, it ends as his war
 *  stands: a victory, a defeat, or terms between. */
export function endRecordWar(s: GameState, war: War, r: AnnalWar): void {
  const cmd = s.player.command;
  delete s.sflags[`lrw_${war.id}`];
  s.sflags[`lr_${r.id}`] = 'done';
  if (cmd && cmd.province === war.province && cmd.war === war.id) {
    if (war.progress >= RECORD_WIN) endWar(s, war, true);
    else if (war.progress <= RECORD_LOSS) endWar(s, war, false);
    else {
      s.world.wars = s.world.wars.filter((x) => x !== war);
      if (s.sflags.cladesWar === war.id) s.flags.cladesWarWon = 2;
      cmd.war = undefined;
      if (cmd.campaign) cmd.campaign.wins = 0;
      log(s, `PEACE: the war against ${war.name} in ${provinceNameIn(war.province, s.year)} ends in terms. Neither side has broken the other, and your legions go back to their camps.`, 'war');
    }
    return;
  }
  const owner = warOwner(s, war.id);
  // the power's watch on its war (foreign.ts watchWars) ends here: its peace is told once, by this line
  if (owner) { delete s.sflags[`fw_${owner}`]; delete s.flags[`fw_${owner}`]; }
  const text = asWritten(s, r, r.endReigns) && (r.endReigns || !s.sflags[`lrp_${r.id}`]) ? r.end : plainEnd(s, r);
  delete s.sflags[`lrp_${r.id}`];
  if (r.outcome === 'peace') {
    // neither a victory nor a defeat: the court keeps its mind as it was
    if (s.sflags.cladesWar === war.id) s.flags.cladesWarWon = 2;
    s.world.wars = s.world.wars.filter((x) => x !== war);
    tellOnce(s, r, 'e', r.endBy, text && `PEACE: ${text}`, 'war');
    return;
  }
  const won = r.outcome === 'won';
  const court = courtAfter(s, owner, won);
  tellOnce(s, r, 'e', r.endBy, text && noted(won ? text : `DISASTER: ${text}`, court), won ? 'war' : 'bad');
  endWar(s, war, won, true);
}

/** The Senate's provinces under the Principate (the settlement of 27 BC, Dio 53.12-14), still drawn by lot and every one governed by
 *  a proconsul: Sardinia passed to the emperor in AD 6 (Dio 55.28), Macedonia was his from AD 15 to 44 (Tacitus, Annals 1.76;
 *  Suetonius, Claudius 25), and Gallia Narbonensis came to the Senate in 22 BC (Dio 54.4). Egypt was the emperor's own from 30 BC,
 *  under an equestrian prefect and closed to senators (Tacitus, Annals 2.59); every other province with an army was his, under his
 *  legates. */
export function publicProvince(provId: string, year: number): boolean {
  switch (provId) {
    case 'asia': case 'africa': case 'sicilia': case 'hispania_ulterior': return true;
    case 'sardinia': return year < 6;
    case 'macedonia': return year < 15 || year > 44;
    case 'gallia_transalpina': return year >= -22;
    default: return false;
  }
}
/** Asia and Africa went to former consuls, the rest of the Senate's provinces to former praetors. */
const consularLot = (provId: string) => provId === 'asia' || provId === 'africa';
/** The title a man goes out with. The Republic's proconsul and propraetor; from 27 BC a proconsul in the Senate's provinces and in the
 *  emperor's his legate, pro praetore; from AD 284 the soldiers answer to a dux, or for a great command a comes, and only the
 *  proconsuls of Africa and Asia keep the old name. */
export function commandTitle(s: GameState, rank: 'praetor' | 'consul', provId: string, opts: CommandOpts = {}): string {
  const legate = "the Princeps' legate (legatus Augusti pro praetore)";
  if (s.year < -27) return opts.imperial ? 'Caesar\'s legate, pro praetore' : rank === 'consul' ? 'proconsul' : 'propraetor';
  if (unarmed(s) && s.year < 284) return !opts.imperial || publicProvince(provId, s.year) ? 'proconsul' : 'the emperor\'s governor';
  if (s.year < 284) return publicProvince(provId, s.year) ? 'proconsul' : legate; // whoever chose him: Blaesus was named for Africa by Tiberius' letter, and went as proconsul (Tacitus, Annals 3.35)
  if (unarmed(s)) return civilTitle(provId, s.year);
  if (!opts.imperial && !opts.extraordinary && consularLot(provId)) return 'proconsul';
  // the companions of the emperor (comites) are given armies from Constantine's day; the tetrarchs' generals were duces
  return s.year >= 313 && (rank === 'consul' || opts.imperial || opts.extraordinary) ? 'comes rei militaris' : 'dux';
}

/** After a year of praetorship/consulship the provinces are allotted. The lot draws one; you may
 * try to arrange a swap with a colleague, or decline a province altogether. Under the Principate the lot holds only the Senate's
 * provinces; the emperor draws no lot, and from AD 284 there is none: he names every governor, and no governor leads soldiers. */
export function assignCommand(s: GameState, rank: 'praetor' | 'consul'): void {
  if (s.princepsId === s.playerId || s.year >= 284) return;
  const provs = activeProvinces(s).filter((p) => p.id !== 'aegyptus' && !joinedToItaly(p.id, s.year) && (s.year < -27
    ? rank === 'consul' || !p.consular || chance(s, 0.3)
    : publicProvince(p.id, s.year) && consularLot(p.id) === (rank === 'consul')));
  if (!provs.length) return;
  const warProvs = provs.filter((p) => s.world.wars.some((w) => w.province === p.id));
  // a consul who carried a war in his year (engine/bellum.ts: "province|year") draws its province while it is fought
  const [movedProv, movedYear] = (s.sflags.bellumProv ?? '').split('|');
  delete s.sflags.bellumProv;
  const moved = rank === 'consul' && movedProv && addYears(Number(movedYear), 1) === s.year ? warProvs.find((p) => p.id === movedProv) : undefined;
  const drawn = moved ?? (rank === 'consul' && warProvs.length && chance(s, 0.8) ? pick(s, warProvs) : warProvs.length && chance(s, 0.4) ? pick(s, warProvs) : pick(s, provs));
  const drawnWar = warProvs.includes(drawn);
  // the colleague's province is of the other kind if possible
  const others = provs.filter((p) => p.id !== drawn.id && warProvs.includes(p) !== drawnWar);
  const alt = others.length ? pick(s, others) : provs.filter((p) => p.id !== drawn.id)[0];
  s.pending.push({ eventId: 'province_lots', ctx: { rank, drawn: drawn.id, alt: alt?.id ?? '' } });
}

export function provinceLabel(s: GameState, provId: string): string {
  const war = s.world.wars.find((w) => w.province === provId);
  return `${PROVINCES[provId]?.name ?? provId}${war ? ` (at war with ${war.name})` : ' (at peace)'}`;
}

export function swapChance(s: GameState): number {
  return fx.checkChance(s, 'intrigue', 9);
}

export interface CommandOpts { legions?: number; years?: number; extraordinary?: boolean; imperial?: boolean }

/** A senator from Gallienus' day on (data/imperium.ts SENATORS_UNARMED): he governs, and other men have the soldiers. */
export const unarmed = (s: GameState): boolean => s.year >= SENATORS_UNARMED && player(s).senator && s.princepsId !== s.playerId;
/** The legions a man is given with a province, of the number the game would give him (R545d): none where there were none, and
 *  none to a senator once they had been taken from senators. */
export function legionsFor(s: GameState, provId: string, usual: number, opts: CommandOpts = {}): number {
  if (unarmed(s)) return 0;
  const war = s.world.wars.some((w) => w.province === provId);
  // the emperor's own general, or the Senate's for a war, is sent with an army; the lot gives what stands there
  if (opts.extraordinary || (opts.imperial && war)) return usual;
  const n = legionsThere(provId, s.year, war);
  return n === undefined ? usual : Math.min(usual, n);
}
export const legionWord = (n: number): string => (n === 0 ? 'no legions' : `${n} legion${n === 1 ? '' : 's'}`);

export function giveCommand(s: GameState, rank: 'praetor' | 'consul', provId: string, opts: CommandOpts = {}): string {
  const legions = legionsFor(s, provId, opts.legions ?? (rank === 'consul' ? 4 : 2), opts);
  // a governor without soldiers has no part in the war: another man fights it
  const fought = s.world.wars.find((w) => w.province === provId);
  const war = legions ? fought : undefined;
  // kinsmen and allies go out as your legates
  const pc = player(s);
  const mine = new Set(followers(s).map((p) => p.id)); // your following asks to go with you (engine/following.ts)
  const staff = Object.values(s.people)
    .filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.id !== pc.id && age(s, p) >= 24 && age(s, p) <= 60 && !p.currentOffice
      // a consular of another house commands, he does not serve under you; history's own men are where history has them
      && (p.familyId === s.playerFamilyId || (!hasHeld(p, 'consul') && !p.hist))
      && (p.familyId === s.playerFamilyId || (s.families[p.familyId]?.relation ?? 0) >= 40 || mine.has(p.id)))
    .sort((a, b) => stat(b, 'martial') + (mine.has(b.id) ? 3 : 0) - stat(a, 'martial') - (mine.has(a.id) ? 3 : 0))
    .slice(0, opts.extraordinary ? 3 : 2);
  s.player.command = {
    province: provId, legions, rank, loyalty: 45 + (lawEnacted(s, 'lex_militaris') ? 10 : 0),
    untilYear: addYears(s.year, opts.years ?? (rank === 'consul' ? 1 : 0)), war: war?.id, extorted: 0,
    months: 0, docket: 2, staff: staff.map((p) => p.id), extraordinary: opts.extraordinary, imperial: opts.imperial,
    roster: raiseRoster(s, legions), campaign: war ? { supply: 70, advance: 0 } : undefined, worksDone: [],
  };
  for (const p of staff) addOpinion(p, 8, 'You took him onto your staff');
  const fromHome = s.player.inRome;
  s.player.inRome = false;
  // a great creditor may stop you at the gate (engine/creditors.ts; inline to avoid an import cycle)
  const bigDebt = (s.player.debts ?? []).filter((d) => s.people[d.personId]?.alive && d.amount >= 100_000).sort((a, b) => b.amount - a.amount)[0];
  if (bigDebt && fromHome && !s.pending.some((e) => e.eventId === 'debt_gate')) s.pending.push({ eventId: 'debt_gate', ctx: { pid: bigDebt.personId } });
  // a governor holds no other post at the same time
  if (s.player.post) { (s.player.postsHeld ??= []).push(s.player.post.id); delete s.player.post; }
  provState(s, provId).governed.push(s.year);
  const title = commandTitle(s, rank, provId, opts);
  noteJourney(s, provId, 'command', title); // the map of a life (engine/iterVitae.ts, R463)
  const name = s.year < 407 ? PROVINCES[provId].name : provinceNameIn(provId, s.year);
  const aloneThere = legions ? '' : fought ? ` The war with ${foeName(fought.name)} is another man's: the soldiers have their own commander.` : unarmed(s) ? ` You have ${s.year < 407 ? 'lictors, clerks' : 'clerks'} and a guard for the road. The soldiers answer to officers of their own.` : ' There is no army there: you have lictors, a staff, and a few hundred men to guard the roads.';
  const soldier = title === 'dux' || title.startsWith('comes');
  log(s, `You go out as ${title} ${soldier ? `to command the troops in ${name}` : `to govern ${name}`}.`, 'war');
  const arrival = !legions && lateWest(s, provId) ? 'gub_arrival' : 'governor_arrival'; // the West after 407 (engine/gubernator.ts)
  if (!s.pending.some((e) => e.eventId === arrival && e.ctx.province === provId)) s.pending.push({ eventId: arrival, ctx: { province: provId } });
  const aide = s.year >= 284 ? 'officer' : 'legate';
  return `You set out for ${name} as ${title} with ${legionWord(legions)}${staff.length ? `, taking ${namesApart(s, staff).join(' and ')} as your ${aide}${staff.length > 1 ? 's' : ''}` : ''}.${war ? ` War with ${foeName(war.name)} awaits.` : `${aloneThere}${fought ? '' : lateWest(s, provId) ? ' There is not much left of the province. What there is has been waiting for somebody.' : ' The province is quiet: there is money to be made, honestly or otherwise.'}`} While abroad you cannot attend the Senate or canvass in Rome.`;
}

export function endCommand(s: GameState): void {
  const cmd = s.player.command;
  if (!cmd) return;
  s.player.command = undefined;
  // this command's records: the towns besieged (provinces.ts siegeTown) and its one statue (governJustly)
  delete s.sflags.siegeTowns;
  delete s.flags.statueTerm;
  s.player.inRome = true;
  s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(player(s))} returned from governing ${PROVINCES[cmd.province].name}.`);
  log(s, `You return to Rome from ${PROVINCES[cmd.province].name}.`, 'info');
  if (s.flags.wonWarAsCommander) {
    delete s.flags.wonWarAsCommander;
    s.sflags.lastWarProv = cmd.province; // the land that may give him a name (engine/prodigy.ts)
    // after 19 BC only the Princeps' house triumphed; other generals received the triumphal ornaments
    s.pending.push({ eventId: !imperialNames(s) ? 'triumph_request' : s.princepsId === s.playerId ? 'triumph' : 'triumph_ornaments', ctx: {} });
  }
  offerPatronage(s, cmd.province, cmd.extorted); // a province well ruled may take you as its patron (engine/patronCity.ts)
  if (cmd.extorted > 0 && lawEnacted(s, 'lex_repetundae') && chance(s, Math.min(0.8, cmd.extorted / 400_000 + s.player.repetundaeRisk / 200)) && chargeable(s)) {
    s.pending.push({ eventId: 'prosecuted', ctx: { charge: 'repetundae' } });
  }
  s.flags.lastLoyalty = cmd.loyalty;
  recordHomecoming(s, cmd);
}

export type Tactic = 'aggressive' | 'steady' | 'cautious';
export const TACTICS: Record<Tactic, { name: string; desc: string; bonus: number; spread: number }> = {
  aggressive: { name: 'Charge', desc: 'Close fast and hard. Great victories — or great disasters.', bonus: 6, spread: 1.6 },
  steady: { name: 'Hold the line', desc: 'The triplex acies, as the drill-books teach.', bonus: 2, spread: 1 },
  cautious: { name: 'Fortified camp', desc: 'Entrench and let them break on your works. Small wins, small losses.', bonus: -3, spread: 0.55 },
};
/** A tactic as the age knew it: the three lines of the Republic and the early empire; the late empire fought in two lines with a
 *  reserve behind them (Vegetius 3.14-17). */
export function tacticDesc(s: GameState, t: Tactic): string {
  return t === 'steady' && s.year >= 284 ? 'Two lines and a reserve behind them, as the drill-books teach.' : TACTICS[t].desc;
}

/** How the crisis of the day was met (engine/battle.ts): what it costs or wins besides the odds. fightBattle applies it. */
export interface Conduct {
  /** the part of the plunder that is his: on the map of Conquest the rest pays the army (conquest/vita.ts, R742) */
  share?: number;
  /** strength every legion spends on the day, win or lose (a reserve thrown in) */
  spent?: number;
  /** the battle's own losses in every legion, multiplied (0.5: a line that holds and does not pursue) */
  lossMult?: number;
  /** on a victory, war progress beyond the usual (negative: the beaten enemy gets away); half as much again off his strength */
  pursuit?: number;
  /** on a victory, the glory multiplied */
  gloryMult?: number;
  /** legion loyalty beyond the usual, win or lose */
  loyalty?: number;
  /** the day was played out on the field, and this is how it ended (engine/pugna.ts): nothing is left to roll */
  won?: boolean;
}

/** war progress a victory wins and a defeat loses, before the tactic's spread (fightBattle) */
const WAR_GAIN = [16, 32] as const;
const WAR_LOSS = [15, 35] as const;
/** a general hailed Imperator on the field: once a command, after a charge or in a grave war */
export const SALUTE_ODDS = 0.6;
export const SALUTE_DIGNITAS = 15;
/** After Junius Blaesus in AD 22 no general but the emperor (or a prince of his house) was hailed Imperator: the legions'
 *  acclamation went to Caesar, whose legate had won it (Tacitus, Annals 3.74). */
export const privateSaluteOver = (s: GameState) => imperialNames(s) && s.year >= 23 && s.princepsId !== s.playerId;
export const saluteOpen = (s: GameState, tactic: Tactic) => {
  const cmd = s.player.command;
  return !!cmd && !cmd.imperatorSalute && !privateSaluteOver(s) && (tactic === 'aggressive' || (s.world.wars.find((w) => w.id === cmd.war)?.severity ?? 1) >= 2);
};

/** What a victory with this tactic wins and a defeat costs, with the crisis of the day met this way: the numbers fightBattle applies. */
export function battleStakes(s: GameState, tactic: Tactic, c: Conduct = {}) {
  const war = s.world.wars.find((w) => w.id === s.player.command?.war);
  const sp = TACTICS[tactic].spread;
  const pursuit = c.pursuit ?? 0;
  return {
    /** war progress on a victory, least and most */
    gain: [Math.max(0, Math.round(WAR_GAIN[0] * sp) + pursuit), Math.max(0, Math.round(WAR_GAIN[1] * sp) + pursuit)] as const,
    /** the enemy strength a victory takes off him (he cannot fall below 10) */
    broken: Math.max(0, Math.round(6 * sp) + Math.round(pursuit / 2)),
    glory: Math.round(10 * sp * (war?.severity ?? 1) * (c.gloryMult ?? 1)),
    /** war progress lost in a defeat, least and most */
    loss: [Math.round(WAR_LOSS[0] * sp), Math.round(WAR_LOSS[1] * sp)] as const,
    shame: Math.round(8 * sp),
    loyaltyWon: 6 + (c.loyalty ?? 0),
    loyaltyLost: -8 + (c.loyalty ?? 0),
  };
}

/** The multiplier rosterAfterBattle puts on its losses: a charge costs more men than a camp, win or lose (it already scales a lost
 *  battle by the spread), and the crisis of the day multiplies again. */
const lossMultFor = (won: boolean, spread: number, c: Conduct) => (won ? spread * (c.lossMult ?? 1) : c.lossMult ?? 1);
/** Strength each legion loses in a battle won or lost, least and most: the arithmetic of campaign.ts rosterAfterBattle. */
export function legionLosses(won: boolean, spread: number, c: Conduct = {}): [number, number] {
  const m = lossMultFor(won, spread, c);
  return won ? [Math.round(WON_LOSS[0] * m), Math.round(WON_LOSS[1] * m)] : [Math.round(LOST_LOSS[0] * spread * m), Math.round(LOST_LOSS[1] * spread * m)];
}
/** the chance you are wounded in a rout, times the tactic's spread, and the health it costs */
export const ROUT_WOUND = 0.12;
export const ROUT_HEALTH = 25;

/** The enemy's way of war in this war (data/warfare.ts). */
export function warKind(war: War | undefined): EnemyKind {
  return war ? enemyKind(war.name) : 'host';
}

/** What favours you in this battle besides your army: the enemy's way of war against your tactic and ground. */
export function battleParts(s: GameState, tactic: Tactic, ground?: Ground): [string, number][] {
  const war = s.world.wars.find((w) => w.id === s.player.command?.war);
  const kind = warFace(war?.name ?? '');
  const parts: [string, number][] = [[`${TACTICS[tactic].name} against ${kind.name}`, kind.tactic[tactic]]];
  if (ground) {
    parts.push([`${GROUNDS[ground].name} against ${kind.name}`, kind.ground[ground]]);
    parts.push([`${TACTICS[tactic].name} on ${GROUNDS[ground].name.toLowerCase()}`, GROUNDS[ground].tactic[tactic]]);
  }
  return parts;
}

/**
 * Chance of victory. Your general's skill, the legions and their loyalty against the enemy's strength;
 * then the enemy's way of war, the ground (once chosen) and your tactic; extra is the crisis of the day.
 * A soft curve, so a strong army still has reason to choose well, and nothing is ever certain.
 */
export function battleOdds(s: GameState, tactic: Tactic, ground?: Ground, extra = 0): number {
  const cmd = s.player.command!;
  const war = s.world.wars.find((w) => w.id === cmd.war);
  if (!war) return 0;
  const g = ground ?? (cmd.battle?.ground as Ground | undefined);
  const situational = battleParts(s, tactic, g).reduce((a, [, v]) => a + v, 0);
  const mine = stat(player(s), 'martial') * 3.2 + cmd.legions * 5 + s.world.militaryStrength / 5 + cmd.loyalty / 10 + TACTICS[tactic].bonus + armyModifier(s, cmd).total + situational;
  const theirs = war.enemyStrength * 0.9 + 12;
  const raw = 0.5 + (mine - theirs) / (48 * TACTICS[tactic].spread) + battleReligion(s).total + battleBonus(s) + extra;
  return clamp(1 / (1 + Math.exp(-(raw - 0.5) * 3.2 - grown(s) * PER.lean)), 0.04, 0.95);
}

/** A battle fought and decided. conduct is how the crisis of the day was met (engine/battle.ts): the men it spends or spares, the
 *  pursuit, the glory, the legions' regard. The odds are those battleOdds shows before anything is spent. The text is the
 *  numbers; engine/battle.ts tells how the day ended. */
export function fightBattle(s: GameState, tactic: Tactic, extra = 0, conduct: Conduct = {}): { won: boolean; text: string } {
  const cmd = s.player.command!;
  const war = s.world.wars.find((w) => w.id === cmd.war)!;
  const p = battleOdds(s, tactic, undefined, extra);
  delete cmd.battle;
  const won = conduct.won ?? rand(s) < p;
  const t = TACTICS[tactic];
  const st = battleStakes(s, tactic, conduct);
  const pc = player(s);
  // what the day costs in men, counted when it is over; a reserve thrown in is spent whatever happens
  const legions = [...ensureRoster(s, cmd)];
  const before = legions.map((l) => l.strength);
  if (conduct.spent) for (const l of legions) l.strength = clamp(l.strength - conduct.spent, 0, 100);
  const taught = () => { const step = noteFight(s, won); return step && ` ${step}`; };
  const losses = () => {
    const n = Math.round(legions.reduce((a, l, i) => a + before[i] - l.strength, 0) / legions.length);
    return n > 0 ? ` Your legions lose ${n} ${n === 1 ? 'man' : 'men'} in a hundred on average (strength −${n}).` : '';
  };
  // where it was fought, for the province map: the further the war has gone your way, the deeper into their country
  const ps = provState(s, war.province);
  (ps.battles ??= []).push({ year: s.year, won, enemy: war.name, at: clamp(0.5 + war.progress / 250, 0.1, 0.9) });
  if (ps.battles.length > 12) ps.battles.shift();
  if (won) {
    const scale = t.spread;
    // one battle seldom ends a war: it takes several, and a stronghold or a treaty (monthlyWars)
    const gain = Math.max(0, Math.round((WAR_GAIN[0] + randInt(s, 0, WAR_GAIN[1] - WAR_GAIN[0])) * scale) + (conduct.pursuit ?? 0));
    if (cmd.campaign) cmd.campaign.wins = (cmd.campaign.wins ?? 0) + 1;
    war.progress += gain;
    const was = war.enemyStrength;
    war.enemyStrength = Math.max(10, war.enemyStrength - st.broken);
    const broken = was - war.enemyStrength;
    pc.dignitas += st.glory;
    cmd.loyalty = clamp(cmd.loyalty + st.loyaltyWon, 0, 100);
    const loot = Math.round(PROVINCES[cmd.province].wealth * (2 + rand(s) * 3) * war.severity * (conduct.share ?? 1));
    s.player.money += loot;
    s.stats.battlesWon++;
    let extra = '';
    if (saluteOpen(s, tactic) && chance(s, SALUTE_ODDS)) {
      cmd.imperatorSalute = true;
      extra = ` On the field the legions hail you "Imperator!" (+${SALUTE_DIGNITAS} Dignitas)` + (pc.traits.includes('imperator') ? '' : ` ${addTrait(s, 'imperator')}.`);
      pc.dignitas += SALUTE_DIGNITAS;
    }
    if (!pc.traits.includes('veteran')) addTrait(s, 'veteran');
    const rx = rosterAfterBattle(s, cmd, true, scale, war.severity, lossMultFor(true, scale, conduct));
    log(s, `Victory in the war against ${war.name}! (+${st.glory} Dignitas, ${loot.toLocaleString()} denarii in plunder)`, 'good');
    return { won, text: `Your share of the plunder: ${loot.toLocaleString()} denarii. +${st.glory} Dignitas, legion loyalty ${sgn(st.loyaltyWon)}, the war +${gain}, ${broken ? `the enemy's strength −${broken}` : 'the enemy\'s strength untouched'}.${extra}${losses()}${rx ? ' ' + rx : ''}${taught()}` };
  }
  const loss = Math.round((WAR_LOSS[0] + randInt(s, 0, WAR_LOSS[1] - WAR_LOSS[0])) * t.spread);
  war.progress -= loss;
  cmd.loyalty = clamp(cmd.loyalty + st.loyaltyLost, 0, 100);
  pc.dignitas = Math.max(0, pc.dignitas - st.shame);
  const rx = rosterAfterBattle(s, cmd, false, t.spread, war.severity, lossMultFor(false, t.spread, conduct));
  let wound = '';
  if (chance(s, ROUT_WOUND * t.spread)) {
    const h = pc.health;
    pc.health = clamp(pc.health - ROUT_HEALTH, 1, 100);
    const scar = addTrait(s, 'scarred');
    wound = ` You are wounded in the rout (health −${h - pc.health}).${scar ? ` ${scar}.` : ''}`;
  }
  log(s, `Defeat against ${war.name}.`, 'bad');
  const blame = religionBattleLost(s);
  return { won, text: `(Dignitas −${st.shame}, legion loyalty ${sgn(st.loyaltyLost)}, the war −${loss})${wound}${losses()}${rx ? ' ' + rx : ''}${blame ? ' ' + blame + '.' : ''}${taught()}` };
}

export function extortAmount(s: GameState): number {
  const cmd = s.player.command!;
  // a governor's take is a fortune, but not one that ends the need for money for the rest of his life
  return Math.round(PROVINCES[cmd.province].wealth * (1.8 + stat(player(s), 'stewardship') / 6) * (0.4 + provState(s, cmd.province).prosperity / 80));
}

/** How a month of just government opens: the governor's round of hearings, so the log does not repeat one sentence a
 *  hundred times a command (consultant review 28; Cicero's assizes in Cilicia, Att. 5.21). */
const JUST_OPENINGS = [
  'You hear petitions, settle disputes, and rein in the tax-farmers.',
  'You ride the assize circuit, sitting in judgment in one town after another.',
  'You sit on the tribunal from dawn: boundary quarrels, debts, a disputed will.',
  'You go over the tax-farmers\' books yourself and strike out every charge they cannot show.',
  'You hear the cities\' embassies in turn and answer each of them in writing.',
  'A month of hearings: the small claims of farmers, and one large case against a Roman moneylender.',
  'You cap the interest a city may be charged, and the moneylenders\' agents leave your tribunal muttering.',
];
/** Lines for the months of just government after the statue: the province's thanks, without another statue. */
const JUST_LINES = [
  'Your fair dealing is talked of in the market-places.',
  'A city council votes you its thanks, inscribed on bronze.',
  'Fewer petitioners come each month; there is less to complain of.',
];

export function governJustly(s: GameState): string {
  const pc = player(s);
  s.world.alliesDiscontent = clamp(s.world.alliesDiscontent - 1, 0, 100);
  s.player.repetundaeRisk = Math.max(0, s.player.repetundaeRisk - 10);
  const cmd = s.player.command;
  // the provincials raise one statue a command (flags.statueTerm: the month the command began, prorogations included);
  // later months of good government earn their thanks and less dignitas
  const term = cmd ? absMonth(s) - (cmd.months ?? 0) : undefined;
  const statue = term !== undefined && s.flags.statueTerm !== term;
  if (statue) s.flags.statueTerm = term!;
  const dig = statue ? 3 : 1;
  pc.dignitas += dig;
  if (cmd) {
    const ps = provState(s, cmd.province);
    ps.rep = clamp(ps.rep + 3, -100, 100);
    ps.unrest = clamp(ps.unrest - 2, 0, 100);
    ps.publicani = clamp(ps.publicani - 1, 0, 100);
  }
  const honour = statue ? 'The provincials raise a statue in your honour.' : pick(s, JUST_LINES);
  return `${pick(s, JUST_OPENINGS)} ${honour} (+${dig} Dignitas; the province's regard +3, unrest −2)`;
}

export function extort(s: GameState): string {
  const cmd = s.player.command!;
  // a province squeezed again has less to give, and less patience: the take shrinks and the anger grows
  const n = cmd.squeezes ?? 0;
  cmd.squeezes = n + 1;
  const amt = Math.round(extortAmount(s) * Math.pow(0.8, n));
  s.player.money += amt;
  cmd.extorted += amt;
  s.player.repetundaeRisk += 15;
  s.world.corruption = clamp(s.world.corruption + 1, 0, 100);
  s.world.alliesDiscontent = clamp(s.world.alliesDiscontent + 1, 0, 100);
  const ps = provState(s, cmd.province);
  ps.rep = clamp(ps.rep - 10, -100, 100);
  ps.prosperity = clamp(ps.prosperity - 3, 0, 100);
  const anger = 3 + 2 * n;
  ps.unrest = clamp(ps.unrest + anger, 0, 100);
  s.player.repetundaeRisk += 5 * n; // every embassy of complaint to Rome is better documented than the last
  return `"Gifts," "requisitions," "loans" — the cities of ${PROVINCES[cmd.province].name} pay ${amt.toLocaleString()} denarii into your strongbox${n ? ', less than last time: they have less left to give' : ''}. There will be talk in Rome. (The province's regard −10, prosperity −3, unrest +${anger})`;
}

export function drillLegions(s: GameState): string {
  const cmd = s.player.command!;
  const before = cmd.loyalty;
  cmd.loyalty = clamp(cmd.loyalty + 5 + Math.round(stat(player(s), 'martial') / 4), 0, 100);
  for (const l of cmd.roster ?? []) l.veterans = clamp(l.veterans + 2, 0, 100);
  const cost = cmd.legions * 2_000;
  s.player.money -= cost;
  return `Marches, drills, and a donative from your own purse (${cost.toLocaleString()} denarii). ${cmd.loyalty > before ? `The men grow devoted to you: legion loyalty +${cmd.loyalty - before} (now ${cmd.loyalty})` : `The men are yours already: their loyalty can rise no higher (${cmd.loyalty})`}${cmd.roster?.length ? '; veterans +2 in every legion' : ''}.`;
}

export function commanderOf(s: GameState, warId: string): string {
  const cmd = s.player.command;
  if (cmd?.war === warId) return 'You';
  const w = s.world.wars.find((x) => x.id === warId), r = !imperialNames(s);
  if (r && w && (w.province === 'italia' || w.severity >= 3)) { const d = w.province === 'italia' ? dictatorNow(s) : undefined; return d ? `the dictator ${shortName(d)}` : 'the consuls'; }
  return w && PROVINCES[w.province] ? `the governor of ${PROVINCES[w.province].name}` : 'the governor there';
}
