import { isCaptive } from './captiveState';
import { beginThrone, throneScenes } from './throneRoad';
import { isWard } from './childState';
import { isCitizen } from './citizenState';
import { figureOf } from '../data/contemporaries';
import { ACCESSION_NOTICE, CALLED_CAESAR, CALLED_JULIAN } from '../data/imperium';
import { noAugustus } from './annus337';
import { lateHeir, lateInterregnum, lateUsurper } from './lateThrone';
import type { GameState, Person } from './types';
import { chance, clamp, gauss, rand } from './rng';
import { addStanding, age, deathTold, fullName, log, minus, player, rankOf, shortName, stat, yearLabel } from './util';
import { killPerson, playerDies } from './family';
import { senateSize } from './senate';
import { provinceNameIn } from '../data/world';
import { purpleMonthly, settlePurple, PURPLE_FROM } from './purple';
import { consulsAfresh } from './elections';
import { triumviriMonthly, triumviriRule } from './triumviri';
import { fastiOnRails } from './fasti';
import { caesarLost, figure, historicalRuler, isFree, offScriptRuler, risingHere, timelineMonthly } from './timeline';

export const ERA_NAMES: Record<GameState['era'], string> = {
  republic: 'The Republic',
  crisis: 'The Republic in Crisis',
  civil_war: 'Civil War',
  principate: 'The Principate',
};

export function strongmanCandidates(s: GameState): Person[] {
  return Object.values(s.people)
    .filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.id !== s.playerId && p.offices.some((o) => o.office === 'consul') && age(s, p) < 68)
    .sort((a, b) => b.dignitas + stat(b, 'martial') * 10 - (a.dignitas + stat(a, 'martial') * 10));
}

export function checkEra(s: GameState): void {
  const w = s.world;
  purpleMonthly(s); // a bid for the throne under the emperors runs in its own forms (engine/purple.ts)
  if (s.era === 'republic' && w.stability < 33) {
    s.era = 'crisis';
    log(s, 'THE REPUBLIC IS IN CRISIS. Order is breaking down; ambitious men begin to look to their legions.', 'bad');
    // it asks a citizen where he stands: a man in exile, and one whom Rome has not made its own, read of it (R601)
    if (!player(s).exiled && isCitizen(s)) s.pending.push({ eventId: 'crisis_begins', ctx: {} });
  } else if (s.era === 'crisis' && triumviriRule(s)) {
    // Caesar's heirs hold the state between them until Alexandria: no concord, and no other man's march
  } else if (s.era === 'crisis' && w.stability > 52) {
    s.era = 'republic';
    log(s, 'Concord returns to the Republic — for now.', 'good');
  } else if (s.era === 'crisis' && w.stability < 12 && !s.flags.cwCooldown && chance(s, 0.08)) {
    // while history runs on its rails no man marches on Rome but Caesar, and not before January 49 BC
    const strongman = fastiOnRails(s) ? (s.year >= -49 ? strongmanCandidates(s).find((p) => p.hist === 'caesar') : undefined) : strongmanCandidates(s)[0];
    if (strongman) beginCivilWar(s, strongman.id, 'senate');
  }
  if (s.era === 'civil_war') civilWarMonthly(s);
  if (s.flags.cwCooldown) s.flags.cwCooldown = Math.max(0, s.flags.cwCooldown - 1) || (delete s.flags.cwCooldown, 0);
  if (s.era === 'principate') principateMonthly(s);
  const master = triumviriMonthly(s); // Philippi, Actium, Alexandria (engine/triumviri.ts)
  if (master) {
    s.era = 'principate';
    w.stability = Math.max(w.stability, 60); // as any end of a civil war (endCivilWar)
    w.popularPower = 50;
    crownSuccessor(s, master, `${shortName(master)}, whom Rome calls Caesar, has no rival left alive. Every legion in the world is his, and the Senate votes him whatever he will take. He is First Citizen of Rome.`, 'victory');
  }
  timelineMonthly(s); // the game's own history, recorded (engine/timeline.ts)
  historysRebels(s);
}

/** The men history saw march on Rome, and when: Sulla in the autumn of 88 BC, Caesar over the Rubicon in January 49 BC
 *  (Appian, Civil Wars 1.57, 2.35). Where the game has put another man on the throne before them, the march still comes,
 *  against him: Caesar's war, if Pompey rules, is against Princeps Pompey, and the scenes tell it so (R526). */
const HISTORYS_REBELS: { key: string; year: number; month: number }[] = [{ key: 'sulla', year: -88, month: 9 }, { key: 'caesar', year: -49, month: 0 }];
function historysRebels(s: GameState): void {
  // on history's rails Caesar crosses the Rubicon in January 49 BC, against the Republic itself (R541)
  if (s.year === -49 && fastiOnRails(s) && (s.era === 'republic' || s.era === 'crisis') && !s.princepsId && isFree(s, 'caesar') && !s.flags.tl_war_caesar && !s.flags.cwCooldown) {
    const caesar = figure(s, 'caesar');
    if (caesar && caesar.id !== s.playerId) { s.flags.tl_war_caesar = 1; beginCivilWar(s, caesar.id, 'senate'); }
    return;
  }
  if (s.era !== 'principate' || s.flags.cwCooldown || s.pending.some((e) => e.eventId === 'civil_war' || e.eventId === 'tl_rising')) return;
  const holder = offScriptRuler(s);
  if (!holder || holder.id === s.playerId) return;
  for (const r of HISTORYS_REBELS) {
    if (s.flags[`tl_war_${r.key}`] || s.year < r.year || s.year > r.year + 3 || (s.year === r.year && s.month < r.month)) continue;
    const rebel = figure(s, r.key);
    if (!rebel || !isFree(s, r.key) || rebel.id === holder.id || s.families[rebel.familyId]?.isPlayer || age(s, rebel) >= 68) continue;
    s.flags[`tl_war_${r.key}`] = 1;
    beginCivilWar(s, rebel.id, 'senate');
    return;
  }
}

/** rebelId marches on Rome against loyalistSide. If rebelId is the player, the player crossed the Rubicon (under the
 *  Republic) or let his legions hail him emperor (under the emperors). */
export function beginCivilWar(s: GameState, rebelId: string, _against: 'senate'): void {
  if (s.sflags.pretender === rebelId) delete s.sflags.pretender; // he has risen now: he does not rise a second time
  if (s.era !== 'civil_war' && rebelId === s.princepsId) return; // the man on the throne marches on no one to take it from himself
  // a war begun under the emperors is a war for the throne, whoever calls it: the usurper, the pretender, the heir's rival
  if (s.era === 'principate') s.sflags.cwFromPrincipate = '1';
  const imperial = s.sflags.cwFromPrincipate === '1';
  const holder = s.princepsId && s.people[s.princepsId]?.alive ? s.people[s.princepsId] : undefined;
  s.era = 'civil_war';
  s.sflags.cwRebel = rebelId;
  s.flags.cwProgress = 0; // >0: rebel winning
  const rebel = s.people[rebelId];
  // before Augustus' settlement (27 BC) a First Citizen won in civil war is no emperor, and wears no purple
  const emperor = s.year >= -27;
  const from = (who: string) => (emperor ? `to take the purple from ${who}` : `to take the state from ${who}`);
  if (rebelId === s.playerId) {
    s.sflags.cwSide = 'rebel';
    log(s, imperial
      ? `AVE IMPERATOR. Your legions hail you ${emperor ? 'emperor' : 'imperator'}, and you march on Rome ${from(holder && holder.id !== s.playerId ? shortName(holder) : 'the man who holds it')}. Civil war has begun.`
      : 'ALEA IACTA EST. You lead your legions across the sacred boundary. Civil war has begun.', 'war');
    const left = imperial ? undefined : takeTheField(s); // first: it clears the province's scenes from the queue
    s.pending.push({ eventId: 'rubicon', ctx: left === undefined ? {} : { from: left } });
  } else {
    s.sflags.cwSide = 'undecided';
    // he marches against you: there is no side for you to choose, and the war decides your throne (R545e)
    if (s.princepsId === s.playerId) { s.sflags.cwSide = 'loyalist'; s.sflags.throneClaim = s.playerId; }
    // a rising in the player's own province is his to answer there and then (engine/eraEvents.ts tl_rising)
    const here = risingHere(s, rebelId);
    log(s, imperial
      ? s.year === 68 && rebel.cognomen === 'Galba' ? `CIVIL WAR: in Spain ${shortName(rebel)} declares against ${holder ? shortName(holder) : 'the palace'}, as legate of the Senate and People of Rome!`
      : rebel.hist === 'constantine' && s.year === 312 ? `CIVIL WAR: ${shortName(rebel)}, whom his father's army hailed at Eburacum six years ago, marches on Rome against ${holder ? shortName(holder) : 'the men who hold it'}!`
      : `CIVIL WAR: the legions hail ${shortName(rebel)} ${emperor ? 'emperor' : 'imperator'}, and he marches on Rome ${!holder ? (emperor ? 'to claim the empty throne' : 'to make himself First Citizen') : from(holder.id === s.playerId ? 'you' : shortName(holder))}!`
      : `CIVIL WAR: ${shortName(rebel)} marches on Rome with his legions!`, 'war');
    s.pending.push(here ? { eventId: 'tl_rising', ctx: { kind: 'cw', rebel: rebelId, prov: here } } : { eventId: 'civil_war', ctx: { rebel: rebelId } });
  }
}

/** The Republic's rebel leaves his province with his legions, and the war is where he is: Italy first (R570). What he was
 *  doing there, its war, its courts and what waited on his answer, is another man's. Returns the province he left. */
function takeTheField(s: GameState): string {
  const cmd = s.player.command;
  if (!cmd) return '';
  const from = cmd.province;
  if (from !== 'italia') log(s, `You leave ${provinceNameIn(from, s.year)} behind you, its courts${cmd.war ? ' and its war' : ''} with it.`, 'war');
  s.pending = s.pending.filter((e) => e.ctx?.province !== from && !/^(case_|conventus_|prov_|governor_|vicinus|vic_|fin_)/.test(e.eventId));
  cmd.province = 'italia';
  cmd.docket = 0;
  delete cmd.war; delete cmd.campaign; delete cmd.edict;
  delete s.sflags.siegeTowns; delete s.flags.statueTerm; delete s.flags.wonWarAsCommander;
  return from;
}

/** The strength of your army if you march on Rome. */
export function playerArmyStrength(s: GameState): number {
  const cmd = s.player.command;
  // veterans settled in colonies come back to the standards; veterans left landless curse your name
  return 20 + stat(player(s), 'martial') * 2 + (cmd ? cmd.legions * 5 + cmd.loyalty / 5 : 0) + s.player.popularity / 5 + Math.min(15, (s.flags.colonies ?? 0) * 3) - ((s.flags.veteransAngry ?? 0) > 0 ? 6 : 0) + (s.sflags.kingClient ? 4 : 0); // a client king's cavalry (engine/kings.ts)
}

/** Everything Rome raises against a man who marches on her: Pompey's levies in Italy, the legions of every other
 *  province, the allies' and the client kings' contingents. The more dangerous the man, the more of it the Senate gives
 *  its generals (it gave Pompey every coast of the sea against the pirates), so most of a rebel's strength above an
 *  ordinary consular army's is matched. Counted only in a war you lead against Rome. */
export const republicLevy = (rebel: number): number => 30 + 0.85 * Math.max(0, rebel - 110);

/** Your chance to win a pitched battle against the Republic's armies with a given tactic (bonus, spread from TACTICS). */
export function civilBattleOdds(s: GameState, bonus: number, spread: number): number {
  const cmd = s.player.command;
  // your legions and their loyalty count, and so does how many soldiers the Republic can still put in the field
  const army = playerArmyStrength(s) + stat(player(s), 'martial') * 0.5 + (cmd ? cmd.legions * 3 + (cmd.loyalty - 70) / 5 : 0);
  const mine = army + bonus;
  const theirs = loyalistStrength(s) + 12 + republicLevy(army); // the levy answers your army, not the day's tactic
  // a soft curve: a stronger army keeps improving its odds, but nothing is ever certain
  return clamp(1 / (1 + Math.exp(-(mine - theirs) / (25 * spread))), 0.05, 0.95);
}

/**
 * The chance of winning the whole war if every battle is fought at per-battle odds `p` (a win moves the war
 * +20, a defeat −18, scaled by the tactic's spread; ±100 ends it). Solved on a grid by value iteration.
 */
export function civilWarOdds(p: number, spread = 1): number {
  const up = Math.round(20 * spread), down = Math.round(18 * spread);
  const lo = -100 - down, hi = 100 + up;
  const v = new Map<number, number>();
  const at = (x: number) => (x >= 100 ? 1 : x <= -100 ? 0 : v.get(x) ?? 0.5);
  for (let it = 0; it < 300; it++) for (let x = lo; x <= hi; x++) if (x > -100 && x < 100) v.set(x, p * at(x + up) + (1 - p) * at(x - down));
  return at(0);
}

/** Where the civil war is being fought: it moves outward from Italy as the rebel wins. */
export function cwTheatre(prog: number): string {
  return prog < 0 ? 'Italy, under the walls of your own towns' : prog < 35 ? 'Italy and the roads to Rome' : prog < 65 ? 'Spain, against the enemy’s veteran legions' : prog < 85 ? 'Greece, where the enemy has gathered the East' : 'Africa, the last refuge of the enemy';
}

export function rebelStrength(s: GameState): number {
  const rebel = s.people[s.sflags.cwRebel];
  if (s.sflags.cwRebel === s.playerId) return playerArmyStrength(s);
  return 30 + stat(rebel, 'martial') * 2.5 + rebel.dignitas / 40 + 20;
}

export function loyalistStrength(s: GameState): number {
  return 55 + s.world.militaryStrength * 0.45 + (s.senate.seats.optimates / senateSize(s)) * 50 - (100 - s.world.stability) / 20;
}

function civilWarMonthly(s: GameState): void {
  if (s.sflags.purple) return; // your bid for the purple is fought army by army, not by this slow arithmetic (engine/purple.ts)
  const side = s.sflags.cwSide;
  const rebelLed = s.sflags.cwRebel === s.playerId;
  // (a save from before R570 has him governing his province still)
  if (rebelLed && s.sflags.cwFromPrincipate !== '1' && s.player.command && s.player.command.province !== 'italia') takeTheField(s);
  // a war you lead against Rome is fought against everything she can raise (republicLevy)
  let drift = (rebelStrength(s) - loyalistStrength(s) - (rebelLed ? republicLevy(rebelStrength(s)) : 0)) / 5 + gauss(s) * 10;
  // a man in the ranks stands where his legion stands (R503, engine/civilwar.ts legionSide): his side does not move the war
  if (!s.player.soldier) {
    if (side === 'rebel' && !rebelLed) drift += 3;
    if (side === 'loyalist') drift -= 3;
  }
  if (!rebelLed) s.flags.cwProgress = (s.flags.cwProgress ?? 0) + drift;
  else s.flags.cwProgress = (s.flags.cwProgress ?? 0) + drift * 0.4; // the player fights the decisive battles personally
  s.world.stability = clamp(s.world.stability - 0.5, 0, 100);
  s.world.treasury -= 150_000;
  // armies fight in the campaigning season (March to October) and go into winter quarters
  const season = s.month >= 2 && s.month <= 9;
  if (rebelLed && season && !s.pending.some((e) => e.eventId === 'cw_battle') && chance(s, 0.45)) s.pending.push({ eventId: 'cw_battle', ctx: {} });
  if (rebelLed && s.month === 10) log(s, `Winter quarters. The war stands at ${minus(Math.round(s.flags.cwProgress ?? 0))} of 100 (${cwTheatre(s.flags.cwProgress ?? 0)}).`, 'war');
  s.flags.cwMonths = (s.flags.cwMonths ?? 0) + 1;
  // nor does the arithmetic of this war beat him where history did not, unless you took the field against him
  const caesars = s.people[s.sflags.cwRebel]?.hist === 'caesar' && s.sflags.cwFromPrincipate !== '1' && fastiOnRails(s);
  const his = side !== 'loyalist' && caesars;
  if (his) s.flags.cwProgress = Math.max(-90, s.flags.cwProgress ?? 0);
  const prog = s.flags.cwProgress ?? 0;
  // Caesar's war is decided where history had it decided, at Pharsalus in August 48 BC, and not by the arithmetic before
  // it: whoever has the better of the war that month has the day (R584; the scenes are engine/finisRei.ts)
  if (caesars) { if (s.year > -48 || (s.year === -48 && s.month >= 7)) endCivilWar(s, prog > 0 || his); }
  else if (prog >= 100) endCivilWar(s, true);
  else if (prog <= -100) endCivilWar(s, false);
  // a war of attrition: after three years whoever holds the advantage takes the field
  else if (s.flags.cwMonths >= 36) endCivilWar(s, prog > 0 || his);
}

export function endCivilWar(s: GameState, rebelWon: boolean): void {
  // a war for the throne that you lead under the emperors ends in the imperial forms, never in a dictatorship
  if (s.sflags.cwRebel === s.playerId && s.sflags.cwFromPrincipate === '1' && s.year >= PURPLE_FROM) { settlePurple(s, rebelWon); return; }
  const rebelId = s.sflags.cwRebel;
  const rebel = s.people[rebelId];
  const side = s.sflags.cwSide;
  const playerWon = (side === 'rebel' && rebelWon) || (side === 'loyalist' && !rebelWon);
  const pc = player(s);
  // the victor decides the fate of the vanquished: you, if you led the winning side
  if (playerWon && (rebelId === s.playerId || s.sflags.throneClaim === s.playerId || (side === 'loyalist' && rankOf(s, pc) >= 4))) s.pending.push({ eventId: 'proscriptions', ctx: {} });
  delete s.flags.cwProgress;
  delete s.flags.cwMonths;
  const throne = s.sflags.throneClaim;
  delete s.sflags.throneClaim;
  const fromPrincipate = s.sflags.cwFromPrincipate === '1';
  delete s.sflags.cwFromPrincipate;
  delete s.sflags.tl_side; // the side taken when the rising came to his province (engine/timeline.ts)
  if (rebelWon) {
    s.era = 'principate';
    s.princepsId = rebelId;
    s.world.stability = 60;
    s.world.plebUnrest = clamp(s.world.plebUnrest - 20, 0, 100);
    s.world.popularPower = 50;
    if (rebelId === s.playerId) {
      // he is home, and the master of every legion: he governs no province of his own (as engine/purple.ts has it)
      delete s.player.command;
      if (!pc.exiled) s.player.inRome = true;
      beginThrone(s, 'republic', {});
      s.pending.push(...throneScenes('republic'));
      if (!s.player.achievements.includes('princeps')) s.player.achievements.push('princeps');
      pc.offices.push({ office: 'princeps', year: s.year });
      pc.currentOffice = 'princeps';
      pc.dignitas += 300;
      s.families[s.playerFamilyId].prestige += 40;
      s.flags.legionLoyalty = 70;
      s.flags.senateFavour = 40;
      s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(pc)} became First Citizen of Rome.`);
    } else if (throne === s.playerId && pc.alive && pc.currentOffice === 'princeps') {
      // a Princeps who loses his throne seldom keeps his life
      pc.currentOffice = undefined;
      rebel.currentOffice = 'princeps';
      rebel.offices.push({ office: 'princeps', year: s.year });
      rebel.dignitas += 300;
      log(s, `${shortName(rebel)} is master of Rome. Your own guards open the palace doors to his men.`, 'war');
      playerDies(s, `killed by the soldiers of ${shortName(rebel)}, who took the purple from him`);
    } else {
      log(s, fromPrincipate ? (s.year >= 282 ? `${shortName(rebel)} is master of Rome. The Senate is told so, and is glad.` : `${shortName(rebel)} is master of Rome. The Senate hastens to vote him every title his rival held.`) : (s.year < -27 ? `${shortName(rebel)} is master of Rome. The Senate votes him the dictatorship${rebel.hist === 'caesar' && s.year < -44 ? '' : ' for life'} and every honour it can invent. The Republic is ended, though no one says so.` : `${shortName(rebel)} is master of Rome. The Senate votes him the title Princeps — First Citizen. The Republic is ended, though no one says so.`), 'war');
      s.pending.push({ eventId: 'npc_princeps', ctx: { won: playerWon ? 1 : 0, side } });
      // the emperor he beat holds the office no longer (his death, where history tells it, comes from the beats that know it)
      for (const p of Object.values(s.people)) if (p.currentOffice === 'princeps' && p.id !== rebel.id && p.id !== s.playerId) p.currentOffice = undefined;
      rebel.currentOffice = 'princeps';
      rebel.offices.push({ office: 'princeps', year: s.year });
      rebel.dignitas += 300;
    }
  } else if (throne === s.playerId && pc.alive) {
    // the heir defended his inheritance: the principate endures under him
    s.era = 'principate';
    s.princepsId = pc.id;
    pc.currentOffice = 'princeps';
    pc.offices.push({ office: 'princeps', year: s.year });
    pc.dignitas += 150;
    beginThrone(s, 'held', { foe: rebel });
    if (!isWard(s)) s.pending.push(...throneScenes('held'));
    s.world.stability = 55;
    s.flags.legionLoyalty = 65;
    s.flags.senateFavour = s.flags.senateFavour ?? 40;
    if (!s.player.achievements.includes('dynasty')) s.player.achievements.push('dynasty');
    s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(pc)} won the war of succession and ruled as First Citizen.`);
    log(s, `The pretender ${shortName(rebel)} is defeated. You are Princeps by right of inheritance, and of the sword (dignitas +150).`, 'war');
    killPerson(s, rebel, ', executed after defeat in civil war');
  } else if (fromPrincipate) {
    // a failed usurpation: the Principate goes on under the man who held it. A war for an empty throne whose claimant
    // died fighting leaves him as the last emperor, so that next month the succession runs (court.ts, principateMonthly).
    s.era = 'principate';
    if (!s.princepsId && throne) s.princepsId = throne;
    s.world.stability = 50;
    s.flags.cwCooldown = 120;
    if (rebelId === s.playerId) s.pending.push({ eventId: 'rubicon_lost', ctx: {} });
    else killPerson(s, rebel, ', executed after a failed usurpation');
  } else {
    s.era = 'republic';
    s.world.stability = 45;
    s.flags.cwCooldown = 120;
    if (rebelId === s.playerId) {
      s.pending.push({ eventId: 'rubicon_lost', ctx: {} });
    } else {
      log(s, `The rebellion of ${shortName(rebel)} is crushed. ${rebel.hist === 'caesar' ? 'His legions have laid down their arms, and he is dead.' : 'His head is displayed on the Rostra.'}`, 'war');
      if (rebel.hist === 'caesar') {
        // the Republic goes on without him, and from here its history is its own: free elections, and none of what his
        // murder, his heir and the Three would have brought (R584). What becomes of his men is engine/finisRei.ts.
        s.flags.hg_salva = s.year * 12 + s.month;
        s.flags.fasti_drift = 1;
        s.sflags.fasti_driftWhy = `${s.year}: Caesar lost his war`;
      }
      killPerson(s, rebel, rebel.hist === 'caesar' ? ', beaten in the field, where he would not be taken' : ', executed after defeat in civil war');
      if (rebel.hist === 'caesar') consulsAfresh(s);
      s.pending.push({ eventId: 'republic_saved', ctx: { won: playerWon ? 1 : 0, side } });
    }
  }
}

/** The man history made Princeps about now (data/interludes.ts): the throne goes to him if he is alive and free. */
function historicalHeir(s: GameState): Person | undefined {
  if (caesarLost(s)) return undefined; // the line of the emperors begins with the heir of a Caesar who won
  return Object.values(s.people)
    .filter((p) => {
      const r = figureOf(p)?.reign;
      return r !== undefined && p.alive && !p.exiled && p.id !== s.playerId && !s.families[p.familyId]?.isPlayer && r <= s.year + 1 && r >= s.year - 3 && !p.offices.some((o) => o.office === 'princeps');
    })
    .sort((a, b) => figureOf(a)!.reign! - figureOf(b)!.reign! || (figureOf(a)!.dies ?? 9999) - (figureOf(b)!.dies ?? 9999) || a.birthYear - b.birthYear)[0];
}

/** Who takes a throne no heir of the dead emperor's house takes: the man history made emperor about now, else the first
 *  general of the day, else (with senators) the first man of the Senate, so that Rome always has a master: everything
 *  that reads s.princepsId needs one. Never you or your house, and never a man who has worn the purple and lost it. */
export function throneClaimant(s: GameState, senators = true, dead?: Person): Person | undefined {
  // a dead emperor's namesake who is not his kin is no claimant: Rome would not take a stranger for his heir (R526)
  const namesake = (p: Person) => !!dead && p.nomen === dead.nomen && !kinWord(s, dead, p);
  const free = (p: Person) => p.id !== s.playerId && p.familyId !== s.playerFamilyId && !p.offices.some((o) => o.office === 'princeps') && !namesake(p);
  return historicalHeir(s) ?? strongmanCandidates(s).find(free)
    ?? (senators ? Object.values(s.people).filter((p) => free(p) && p.alive && !p.exiled && p.gender === 'm' && p.senator && age(s, p) >= 30 && age(s, p) < 75).sort((a, b) => b.dignitas - a.dignitas)[0] : undefined);
}

/** What the new man was to the dead one, in a word, if he was his kin: "son", "brother", "nephew", "grandson", "cousin"
 *  (by their fathers, as the game records them). Undefined for a man who is no kin of his. Pure. */
export function kinWord(s: GameState, dead: Person, p: Person): string | undefined {
  const father = (x?: Person) => (x?.fatherId ? s.people[x.fatherId] : undefined);
  const fd = father(dead), fp = father(p);
  if (p.fatherId === dead.id) return 'son';
  if (fd && fp && fd.id === fp.id) return 'brother';
  if (fp && fp.fatherId === dead.id) return 'grandson';
  if (fd && fp && fp.fatherId === fd.id) return 'nephew';
  if (fd && fp && fd.fatherId && fd.fatherId === fp.fatherId) return 'cousin';
  return undefined;
}

/** How the new man came to the throne, for his accession scene (eraEvents.ts imperial_succession). */
type Accession = 'history' | 'kin' | 'general' | 'senate' | 'empty' | 'victory';
function crownSuccessor(s: GameState, next: Person, text: string, how: Accession, dead?: Person): void {
  s.princepsId = next.id;
  next.currentOffice = 'princeps';
  next.offices.push({ office: 'princeps', year: s.year });
  const notice = dead?.hist && next.hist && ACCESSION_NOTICE[next.hist]?.after.includes(dead.hist) ? ACCESSION_NOTICE[next.hist].text(shortName(dead), fullName(next)) : undefined;
  log(s, notice ?? text, 'politics');
  if (next.hist && CALLED_CAESAR[next.hist]) next.styled ??= CALLED_CAESAR[next.hist]; // Rome calls him by one name from now on
  if (next.hist && s.sflags.scenario === 'tiberius' && CALLED_JULIAN[next.hist]) next.styled ??= CALLED_JULIAN[next.hist];
  const kin = dead ? kinWord(s, dead, next) : undefined;
  if (!isCaptive(s)) s.pending.push({ eventId: 'imperial_succession', ctx: { pid: next.id, how, ...(dead ? { dead: dead.id } : {}), ...(kin ? { kin } : {}) } });
}

const KIN_ORDER = ['son', 'grandson', 'brother', 'nephew', 'cousin'];

function principateMonthly(s: GameState): void {
  if (s.princepsId === s.playerId) {
    // legions and senate drift
    s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) - 0.4 + gauss(s) * 0.5, 0, 100);
    s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + (40 - (s.flags.senateFavour ?? 40)) * 0.02 + gauss(s) * 0.5, 0, 100);
    // legions that have stopped loving their emperor find another: a general is hailed Imperator by his own troops
    if ((s.flags.legionLoyalty ?? 60) < 15 && !s.flags.cwCooldown && chance(s, 0.04)) {
      const general = strongmanCandidates(s)[0];
      if (general) {
        s.sflags.cwFromPrincipate = '1';
        s.sflags.throneClaim = s.playerId;
        beginCivilWar(s, general.id, 'senate');
        s.sflags.cwSide = 'loyalist';
        s.pending = s.pending.filter((e) => e.eventId !== 'civil_war');
        s.pending.push({ eventId: 'usurper', ctx: { rebel: general.id } });
        return;
      }
    }
    const lowLegions = (s.flags.legionLoyalty ?? 60) < 30;
    const lowSenate = (s.flags.senateFavour ?? 40) < 20;
    if ((lowLegions || lowSenate || s.player.popularity < 15) && chance(s, 0.06 * (1 - (s.flags.plotGuard ?? 0)) * (s.flags.clemency ? 1.5 : 1)) && !s.pending.some((e) => e.eventId === 'conspiracy')) {
      s.pending.push({ eventId: 'conspiracy', ctx: { cause: lowLegions ? 'legions' : lowSenate ? 'senate' : 'people' } });
    }
    // imperial revenue
    s.player.money += 20_000;
  } else if (s.princepsId) {
    const pr = s.people[s.princepsId];
    if (pr && (noAugustus(s, pr) || lateInterregnum(s, pr))) return; // the summer of 337: the laws go out in the dead man's name (engine/annus337.ts); and the gaps of 392, 423 and 425
    const taken = lateUsurper(s); // Maximus over the Alps, in the autumn of 387 (engine/lateThrone.ts)
    if (taken) { delete taken.gone.currentOffice; crownSuccessor(s, taken.next, '', 'history', taken.gone); return; }
    if (!pr?.alive) {
      // succession: the man history put on the throne about now, an heir of the princeps' house, a new strongman, or
      // at the last the first man of the Senate
      // an heir of his house is his kin by blood (a son, a brother, a nephew), not a man who only shares his name (R526)
      const heir = pr ? Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && age(s, p) >= 18 && p.id !== s.sflags.retiredPrinceps && p.id !== s.playerId && !s.families[p.familyId]?.isPlayer && !p.offices.some((o) => o.office === 'princeps') && !!kinWord(s, pr, p))
        .sort((a, b) => KIN_ORDER.indexOf(kinWord(s, pr, a)!) - KIN_ORDER.indexOf(kinWord(s, pr, b)!) || a.birthYear - b.birthYear)[0] : undefined;
      const hist = lateHeir(s, pr) ?? historicalHeir(s);
      const next = hist ?? heir ?? throneClaimant(s, true, pr);
      if (next) {
        const kin = pr ? kinWord(s, pr, next) : undefined;
        const how: Accession = next === hist && historicalRuler(s, next) && !kin ? 'history' : kin ? 'kin' : strongmanCandidates(s).includes(next) ? 'general' : 'senate';
        const dead = pr ? shortName(pr) : 'The First Citizen';
        crownSuccessor(s, next, deathTold(s, pr) ? kin ? `${shortName(next)}, the ${kin} of ${dead}, succeeds him as Princeps.` : `${shortName(next)} succeeds ${dead} as Princeps.` : kin ? `${dead} is dead. His ${kin}, ${shortName(next)}, succeeds him as Princeps.` : `${dead} is dead. ${shortName(next)} succeeds him as Princeps.`, how, pr);
      }
    }
  } else if (!s.pending.some((e) => e.eventId === 'purple_contested' || e.eventId === 'purple_passes')) {
    // an empty throne (a disputed succession whose scene never came, a war for it with no claimant left alive)
    const next = throneClaimant(s);
    if (next) crownSuccessor(s, next, `The throne stands empty, and the Senate and the legions settle on ${shortName(next)}. He is Princeps.`, 'empty');
  }
}

export function canCrossRubicon(s: GameState): string | null {
  const cmd = s.player.command;
  if (!cmd) return 'You must command legions in a province.';
  if (s.era === 'principate' || s.era === 'civil_war') return 'Not now.';
  // the Rubicon is the Republic's frontier: Italy ran to the Alps from 42 BC, and from 27 BC there is a First Citizen
  if (s.year > -28) return 'The Rubicon is no frontier now: Italy runs to the Alps.';
  if (rankOf(s, player(s)) < 4) return 'Only a consular — a man who has held the consulship — has the auctoritas to lead Romans against Rome.';
  if (cmd.loyalty < 70) return `Your legions are not loyal enough (${cmd.loyalty}/70). Drill them and win battles.`;
  if (s.era !== 'crisis') return 'The Republic is not yet in crisis (stability below 33); your men will not march on Rome.';
  if (s.flags.wasHostis) return 'You have already been declared a public enemy once. No army will follow you again.';
  return null;
}


export { rand, addStanding, rankOf };
