import { offerPatronage } from './patronCity';
import { battleBonus } from './education';
import { battleReligion, religionBattleLost, religionWarEnded } from './religionState';
import * as fx from './effects';
import type { GameState, War } from './types';
import { PROVINCES, enemiesFor } from '../data/world';
import { chance, clamp, gauss, pick, rand, randInt } from './rng';
import { addOpinion, addYears, age, lawEnacted, log, newId, player, shortName, stat } from './util';
import { armyModifier, raiseRoster, rosterAfterBattle } from './campaign';
import { provinceActive, provState, recordHomecoming } from './provstate';
import { addTrait } from './effects';
import { absMonth } from './courts';
import { enemyKind, GROUNDS, KINDS, type EnemyKind, type Ground } from '../data/warfare';
import { followers } from './followingState';

export function activeProvinces(s: GameState) {
  return Object.values(PROVINCES).filter((p) => provinceActive(s, p));
}

export function yearlyWars(s: GameState): void {
  const w = s.world;
  // a great slave rising when the latifundia boil over
  if (w.slaveUnrest > 80 && w.wars.length < 5 && chance(s, 0.4)) {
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
    const foes = enemiesFor(prov, s.year);
    if (!foes.length) continue; // a province at peace in this age
    const risk = prov.warRisk * (1.5 - w.militaryStrength / 100);
    if (rand(s) < risk) {
      const severity = chance(s, 0.15) ? 3 : chance(s, 0.4) ? 2 : 1;
      const war: War = {
        id: newId(s, 'w'), name: pick(s, foes), province: prov.id, enemyStrength: 30 + severity * 15 + randInt(s, -10, 10),
        startedYear: s.year, progress: 0, severity,
      };
      w.wars.push(war);
      log(s, `WAR: ${war.name} rise in ${prov.name}${severity === 3 ? ` — a grave threat to ${s.era === 'principate' ? 'the Empire' : 'the Republic'}!` : '.'}`, 'war');
      w.stability = clamp(w.stability - severity * 2, 0, 100);
    }
  }
}

export function monthlyWars(s: GameState): void {
  const w = s.world;
  const cmd = s.player.command;
  for (const war of [...w.wars]) {
    const playerHere = cmd && cmd.province === war.province;
    if (!playerHere) {
      const drift = (w.militaryStrength - war.enemyStrength) / 12 + gauss(s) * 7 + 1.5;
      // a great war moves mostly through its chapters (histwars.ts)
      war.progress += war.hist ? drift * 0.5 : drift;
    } else {
      // enemy pressure if the player sits idle
      war.progress -= war.enemyStrength / 40;
    }
    // a great war can only be won in its last chapter
    if (war.hist) war.progress = Math.min(90, war.progress);
    // your own war is not over until a stronghold falls or they ask for terms: battles alone only bring it to that point
    else if (playerHere && cmd.war === war.id && !war.stronghold) {
      war.progress = Math.min(80, war.progress);
      if (war.progress >= 60 && (cmd.campaign?.wins ?? 0) >= 2 && absMonth(s) - (war.envoysAt ?? -1e6) >= 6 && chance(s, 0.35) && !s.pending.some((e) => e.eventId === 'enemy_envoys')) {
        war.envoysAt = absMonth(s);
        s.pending.push({ eventId: 'enemy_envoys', ctx: { war: war.id } });
      }
    }
    if (war.progress >= 100) endWar(s, war, true);
    else if (war.progress <= -100) endWar(s, war, false);
  }
  const strain = w.wars.reduce((a, x) => a + x.severity, 0);
  w.treasury -= strain * 25_000;
  if (strain > 4) w.stability = clamp(w.stability - 0.3, 0, 100);
}

export function endWar(s: GameState, war: War, won: boolean): void {
  const w = s.world;
  w.wars = w.wars.filter((x) => x !== war);
  const prov = PROVINCES[war.province];
  const cmd = s.player.command;
  if (cmd && cmd.war === war.id && cmd.campaign) cmd.campaign.wins = 0; // a new war, if one comes, is counted afresh
  if (won) {
    w.treasury += war.severity * 800_000;
    w.stability = clamp(w.stability + war.severity * 2, 0, 100);
    if (cmd && cmd.province === war.province) {
      log(s, `VICTORY: the war against ${war.name} in ${prov.name} is won under your command!`, 'good');
      s.flags.wonWarAsCommander = 1;
      s.sflags.lastWonWar = war.province;
      cmd.war = undefined;
      const vow = religionWarEnded(s, true);
      if (vow) log(s, vow, 'event');
    } else {
      log(s, `The war against ${war.name} in ${prov.name} ends in Roman victory.`, 'war');
      // an NPC general petitions for a triumph
      const generals = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.senator && p.offices.some((o) => (o.office === 'consul' || o.office === 'praetor') && Math.abs(o.year - s.year) <= 2));
      // under the emperors only the Princeps' house triumphs (after 19 BC)
      if (generals.length && war.severity >= 2 && s.era !== 'principate') {
        const g = pick(s, generals);
        s.flags.triumphPetition = 1;
        s.sflags.triumphPetitionId = g.id;
      }
    }
  } else {
    w.stability = clamp(w.stability - war.severity * 6, 0, 100);
    w.militaryStrength = clamp(w.militaryStrength - war.severity * 6, 0, 100);
    w.plebUnrest = clamp(w.plebUnrest + war.severity * 4, 0, 100);
    log(s, `DISASTER: Roman arms are defeated by ${war.name} in ${prov.name}.`, 'bad');
    if (cmd && cmd.province === war.province) {
      cmd.war = undefined;
      player(s).dignitas = Math.max(0, player(s).dignitas - 30);
      religionWarEnded(s, false);
    }
  }
}

/** After a year of praetorship/consulship the provinces are allotted. The lot draws one; you may
 * try to arrange a swap with a colleague, or decline a province altogether. */
export function assignCommand(s: GameState, rank: 'praetor' | 'consul'): void {
  const provs = activeProvinces(s).filter((p) => (rank === 'consul' ? true : !p.consular || chance(s, 0.3)));
  const warProvs = provs.filter((p) => s.world.wars.some((w) => w.province === p.id));
  const drawn = rank === 'consul' && warProvs.length && chance(s, 0.8) ? pick(s, warProvs) : warProvs.length && chance(s, 0.4) ? pick(s, warProvs) : pick(s, provs);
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

export function giveCommand(s: GameState, rank: 'praetor' | 'consul', provId: string, opts: CommandOpts = {}): string {
  const war = s.world.wars.find((w) => w.province === provId);
  const legions = opts.legions ?? (rank === 'consul' ? 4 : 2);
  // kinsmen and allies go out as your legates
  const pc = player(s);
  const mine = new Set(followers(s).map((p) => p.id)); // your following asks to go with you (engine/following.ts)
  const staff = Object.values(s.people)
    .filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.id !== pc.id && age(s, p) >= 24 && age(s, p) <= 60 && !p.currentOffice
      && (p.familyId === s.playerFamilyId || (s.families[p.familyId]?.relation ?? 0) >= 40 || mine.has(p.id)))
    .sort((a, b) => stat(b, 'martial') + (mine.has(b.id) ? 3 : 0) - stat(a, 'martial') - (mine.has(a.id) ? 3 : 0))
    .slice(0, opts.extraordinary ? 3 : 2);
  s.player.command = {
    province: provId, legions, loyalty: 45 + (lawEnacted(s, 'lex_militaris') ? 10 : 0),
    untilYear: addYears(s.year, opts.years ?? (rank === 'consul' ? 1 : 0)), war: war?.id, extorted: 0,
    months: 0, docket: 2, staff: staff.map((p) => p.id), extraordinary: opts.extraordinary, imperial: opts.imperial,
    roster: raiseRoster(s, legions), campaign: war ? { supply: 70, advance: 0 } : undefined, worksDone: [],
  };
  for (const p of staff) addOpinion(p, 8, 'You took him onto your staff');
  s.player.inRome = false;
  // a great creditor may stop you at the gate (engine/creditors.ts; inline to avoid an import cycle)
  const bigDebt = (s.player.debts ?? []).filter((d) => s.people[d.personId]?.alive && d.amount >= 100_000).sort((a, b) => b.amount - a.amount)[0];
  if (bigDebt && !s.pending.some((e) => e.eventId === 'debt_gate')) s.pending.push({ eventId: 'debt_gate', ctx: { pid: bigDebt.personId } });
  // a governor holds no other post at the same time
  if (s.player.post) { (s.player.postsHeld ??= []).push(s.player.post.id); delete s.player.post; }
  provState(s, provId).governed.push(s.year);
  const title = opts.imperial ? 'legate of the Princeps' : rank === 'consul' ? 'proconsul' : 'propraetor';
  log(s, `You go out as ${title} to govern ${PROVINCES[provId].name}.`, 'war');
  if (!s.pending.some((e) => e.eventId === 'governor_arrival' && e.ctx.province === provId)) s.pending.push({ eventId: 'governor_arrival', ctx: { province: provId } });
  return `You set out as ${title} of ${PROVINCES[provId].name} with ${legions} legion${legions === 1 ? '' : 's'}${staff.length ? `, taking ${staff.map((p) => shortName(p)).join(' and ')} as your legate${staff.length > 1 ? 's' : ''}` : ''}.${war ? ` War with ${war.name} awaits.` : ' The province is quiet: there is money to be made, honestly or otherwise.'} While abroad you cannot attend the Senate or canvass in Rome.`;
}

export function endCommand(s: GameState): void {
  const cmd = s.player.command;
  if (!cmd) return;
  s.player.command = undefined;
  s.player.inRome = true;
  s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(player(s))} returned from governing ${PROVINCES[cmd.province].name}.`);
  log(s, `You return to Rome from ${PROVINCES[cmd.province].name}.`, 'info');
  if (s.flags.wonWarAsCommander) {
    delete s.flags.wonWarAsCommander;
    s.sflags.lastWarProv = cmd.province; // the land that may give him a name (engine/prodigy.ts)
    // after 19 BC only the Princeps' house triumphed; other generals received the triumphal ornaments
    s.pending.push({ eventId: s.era !== 'principate' ? 'triumph_request' : s.princepsId === s.playerId ? 'triumph' : 'triumph_ornaments', ctx: {} });
  }
  offerPatronage(s, cmd.province, cmd.extorted); // a province well ruled may take you as its patron (engine/patronCity.ts)
  if (cmd.extorted > 0 && lawEnacted(s, 'lex_repetundae') && chance(s, Math.min(0.8, cmd.extorted / 400_000 + s.player.repetundaeRisk / 200))) {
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

/** The enemy's way of war in this war (data/warfare.ts). */
export function warKind(war: War | undefined): EnemyKind {
  return war ? enemyKind(war.name) : 'host';
}

/** What favours you in this battle besides your army: the enemy's way of war against your tactic and ground. */
export function battleParts(s: GameState, tactic: Tactic, ground?: Ground): [string, number][] {
  const war = s.world.wars.find((w) => w.id === s.player.command?.war);
  const kind = KINDS[warKind(war)];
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
  return clamp(1 / (1 + Math.exp(-(raw - 0.5) * 3.2)), 0.04, 0.95);
}

export function fightBattle(s: GameState, tactic: Tactic, extra = 0): { won: boolean; text: string } {
  const cmd = s.player.command!;
  const war = s.world.wars.find((w) => w.id === cmd.war)!;
  const p = battleOdds(s, tactic, undefined, extra);
  delete cmd.battle;
  const won = rand(s) < p;
  const t = TACTICS[tactic];
  const pc = player(s);
  // where it was fought, for the province map: the further the war has gone your way, the deeper into their country
  const ps = provState(s, war.province);
  (ps.battles ??= []).push({ year: s.year, won, enemy: war.name, at: clamp(0.5 + war.progress / 250, 0.1, 0.9) });
  if (ps.battles.length > 12) ps.battles.shift();
  if (won) {
    const scale = t.spread;
    // one battle seldom ends a war: it takes several, and a stronghold or a treaty (monthlyWars)
    const gain = Math.round((16 + randInt(s, 0, 16)) * scale);
    if (cmd.campaign) cmd.campaign.wins = (cmd.campaign.wins ?? 0) + 1;
    war.progress += gain;
    war.enemyStrength = Math.max(10, war.enemyStrength - Math.round(6 * scale));
    const glory = Math.round(10 * scale * war.severity);
    pc.dignitas += glory;
    cmd.loyalty = clamp(cmd.loyalty + 6, 0, 100);
    const loot = Math.round(PROVINCES[cmd.province].wealth * (2 + rand(s) * 3) * war.severity);
    s.player.money += loot;
    s.stats.battlesWon++;
    let extra = '';
    if (!cmd.imperatorSalute && (tactic === 'aggressive' || war.severity >= 2) && chance(s, 0.6)) {
      cmd.imperatorSalute = true;
      extra = ' On the field the legions hail you "Imperator!" (+15 Dignitas)' + (pc.traits.includes('imperator') ? '' : ` ${addTrait(s, 'imperator')}.`);
      pc.dignitas += 15;
    }
    if (!pc.traits.includes('veteran')) addTrait(s, 'veteran');
    const rx = rosterAfterBattle(s, cmd, true, scale, war.severity);
    log(s, `Victory over ${war.name}! (+${glory} Dignitas, ${loot.toLocaleString()} denarii in plunder)`, 'good');
    return { won, text: `The enemy line breaks and flees. Your share of the plunder: ${loot.toLocaleString()} denarii. +${glory} Dignitas, legion loyalty +6, the war +${gain}.${extra}${rx ? ' ' + rx : ''}` };
  }
  const loss = Math.round((15 + randInt(s, 0, 20)) * t.spread);
  war.progress -= loss;
  cmd.loyalty = clamp(cmd.loyalty - 8, 0, 100);
  pc.dignitas = Math.max(0, pc.dignitas - Math.round(8 * t.spread));
  const rx = rosterAfterBattle(s, cmd, false, t.spread, war.severity);
  let wound = '';
  if (chance(s, 0.12 * t.spread)) {
    pc.health = clamp(pc.health - 25, 1, 100);
    wound = ' You are wounded in the rout. ' + addTrait(s, 'scarred') + '.';
  }
  log(s, `Defeat against ${war.name}.`, 'bad');
  const blame = religionBattleLost(s);
  return { won, text: `Your line buckles and the legions fall back in disorder. (Dignitas −${Math.round(8 * t.spread)}, legion loyalty −8, the war −${loss})${wound}${rx ? ' ' + rx : ''}${blame ? ' ' + blame + '.' : ''}` };
}

export function extortAmount(s: GameState): number {
  const cmd = s.player.command!;
  // a governor's take is a fortune, but not one that ends the need for money for the rest of his life
  return Math.round(PROVINCES[cmd.province].wealth * (1.8 + stat(player(s), 'stewardship') / 6) * (0.4 + provState(s, cmd.province).prosperity / 80));
}

export function governJustly(s: GameState): string {
  const pc = player(s);
  s.world.alliesDiscontent = clamp(s.world.alliesDiscontent - 1, 0, 100);
  pc.dignitas += 3;
  s.player.repetundaeRisk = Math.max(0, s.player.repetundaeRisk - 10);
  const cmd = s.player.command;
  if (cmd) {
    const ps = provState(s, cmd.province);
    ps.rep = clamp(ps.rep + 3, -100, 100);
    ps.unrest = clamp(ps.unrest - 2, 0, 100);
    ps.publicani = clamp(ps.publicani - 1, 0, 100);
  }
  return 'You hear petitions, settle disputes, and rein in the tax-farmers. The provincials raise a statue in your honour. (+3 Dignitas; the province\'s regard +3, unrest −2)';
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
  return `Marches, drills, and a donative from your own purse (${cost.toLocaleString()} denarii). The men grow devoted to you: legion loyalty +${cmd.loyalty - before} (now ${cmd.loyalty})${cmd.roster?.length ? '; veterans +2 in every legion' : ''}.`;
}

export function commanderOf(s: GameState, warId: string): string {
  const cmd = s.player.command;
  if (cmd?.war === warId) return 'You';
  return 'a Roman governor';
}
