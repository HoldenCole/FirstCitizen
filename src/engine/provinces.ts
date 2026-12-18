// The provinces: a second career beside the Forum. Serve on a governor's staff, keep a governor's
// accounts, govern a province yourself (edict, assizes, tax-farmers, works, security), campaign with
// named legions, win an extraordinary command — and come home a patron, or an accused man.
import type { Command, GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { chance, clamp, gauss, pick, rand, randInt } from './rng';
import { addOpinion, addYears, age, log, newId, player, rankOf, sgn, shortName, stat } from './util';
import { PROVINCES, isRomanIn } from '../data/world';
import { KINDS, enemyKind } from '../data/warfare';
import { giveCommand } from './military';
import { absMonth } from './courts';
import { beginCivilWar } from './era';
import { governorOf, npcGovernors, provState, prosperityWord } from './provstate';
import { ensureRoster, inWinterQuarters, isWinter, raiseRoster, syncLegions, campaignMonthly, winterSeason } from './campaign';
const upper = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const cmdOf = (s: GameState) => s.player.command;
const provName = (id: string) => PROVINCES[id]?.name ?? id;

export const CITIES: Record<string, string[]> = {
  sicilia: ['Syracuse', 'Agrigentum', 'Panormus', 'Messana'],
  sardinia: ['Caralis', 'Nora', 'Olbia'],
  hispania_citerior: ['Carthago Nova', 'Tarraco', 'Saguntum'],
  hispania_ulterior: ['Corduba', 'Gades', 'Italica', 'Hispalis'],
  gallia_cisalpina: ['Mediolanum', 'Placentia', 'Cremona', 'Bononia'],
  macedonia: ['Thessalonica', 'Pella', 'Dyrrachium', 'Amphipolis'],
  africa: ['Utica', 'Hadrumetum', 'Thapsus'],
  asia: ['Pergamum', 'Ephesus', 'Smyrna', 'Miletus'],
  gallia_transalpina: ['Narbo', 'Massilia', 'Nemausus', 'Tolosa'],
  cilicia: ['Tarsus', 'Soli', 'Mopsuestia'],
};
const city = (s: GameState, prov: string) => pick(s, CITIES[prov] ?? ['the chief city']);

// ————————————————— Monthly and yearly —————————————————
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
    if (ps.unrest > 80 && !war && s.world.wars.length < 5 && chance(s, 0.04)) {
      s.world.wars.push({ id: newId(s, 'w'), name: `Rebels of ${def.name}`, province: def.id, enemyStrength: 40 + randInt(s, 0, 15), startedYear: s.year, progress: 0, severity: chance(s, 0.3) ? 2 : 1 });
      ps.unrest -= 20;
      log(s, `REVOLT: ${def.name} rises against Roman rule!`, 'war');
      if (s.player.command?.province === def.id) s.player.command.war = s.world.wars[s.world.wars.length - 1].id;
    }
  }
  const cmd = cmdOf(s);
  if (cmd) governingMonthly(s, cmd);
  const sp = s.player.staffPost;
  if (sp && !s.pending.some((e) => e.eventId.startsWith('staff_'))) {
    const war = s.world.wars.some((w) => w.province === sp.province);
    // in the campaigning season a staff officer sees battle: a fair chance a month, and at least once a summer
    const season = s.month >= 3 && s.month <= 8;
    const due = season && s.flags.staffBattleYear !== s.year && (chance(s, 0.2) || s.month === 8);
    if (war && sp.role !== 'quaestor' && due) { s.flags.staffBattleYear = s.year; s.pending.push({ eventId: 'staff_battle', ctx: {} }); }
    else if (!s.flags.staffExtortionAsked && chance(s, 0.08)) { s.flags.staffExtortionAsked = 1; s.pending.push({ eventId: 'staff_extortion', ctx: {} }); }
  }
  careerOffers(s);
}

function governingMonthly(s: GameState, cmd: Command): void {
  const ps = provState(s, cmd.province);
  const def = PROVINCES[cmd.province];
  cmd.months = (cmd.months ?? 0) + 1;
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
  if (s.era !== 'civil_war' && !s.pending.some((e) => e.eventId.startsWith('prov_')) && chance(s, 0.07)) {
    const opts = ['prov_notable', 'prov_bandits'];
    if (ps.prosperity < 40) opts.push('prov_famine');
    s.pending.push({ eventId: pick(s, opts), ctx: { province: cmd.province, city: city(s, cmd.province) } });
  }
}

/** Offers that come to a man of standing: extraordinary commands, imperial legateships, acclamations. */
function careerOffers(s: GameState): void {
  const pc = player(s);
  const cmd = cmdOf(s);
  if (pc.exiled || s.pending.length > 2) return;
  const busy = !!cmd || !!s.player.staffPost || !!pc.currentOffice || !!s.player.candidacy;
  // A tribune's bill: the people give a great command to a great man
  if (!busy && (s.era === 'republic' || s.era === 'crisis') && rankOf(s, pc) >= 4 && (s.flags.extraOfferYear ?? -999) < s.year - 5) {
    const war = s.world.wars.find((w) => w.severity >= 2 && (w.progress < -20 || s.year - w.startedYear >= 2));
    if (war && (s.player.popularity >= 40 || s.player.standing.populares >= 30) && chance(s, 0.04)) {
      s.flags.extraOfferYear = s.year;
      s.pending.push({ eventId: 'extraordinary_offer', ctx: { war: war.id } });
    }
  }
  // Under the Principate: the Princeps names his legates
  if (!busy && s.era === 'principate' && s.princepsId && s.princepsId !== s.playerId) {
    const pr = s.people[s.princepsId];
    if (pr?.alive && pr.opinion > 25 && rankOf(s, pc) >= 3 && (s.flags.legateOfferYear ?? -999) < s.year - 3 && chance(s, 0.03)) {
      s.flags.legateOfferYear = s.year;
      const war = s.world.wars[0];
      const prov = war ? war.province : pick(s, Object.values(PROVINCES).filter((p) => p.consular && isRomanIn(p, s.year) && !p.theatre)).id;
      s.pending.push({ eventId: 'imperial_legate_offer', ctx: { province: prov } });
    }
  }
  // Victorious legions may make their general emperor
  if (cmd && s.era === 'principate' && s.princepsId && s.princepsId !== s.playerId && cmd.loyalty >= 80 && cmd.imperatorSalute && s.sflags.acclaimYear !== String(s.year) && chance(s, 0.03)) {
    s.sflags.acclaimYear = String(s.year);
    s.pending.push({ eventId: 'troops_acclaim', ctx: {} });
  }
}

/** January: staff posts end, patron provinces send their embassies. */
export function provincesYearly(s: GameState): void {
  const sp = s.player.staffPost;
  if (sp && s.year > sp.untilYear) endStaffPost(s);
  const patronOf = Object.entries(s.provinces ?? {}).filter(([, p]) => p.patron).map(([id]) => id);
  if (patronOf.length && chance(s, 0.4)) s.pending.push({ eventId: 'provincial_embassy', ctx: { province: pick(s, patronOf) } });
}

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
  log(s, `You return to Rome from ${provName(sp.province)}${gov ? `, where you served ${shortName(gov)} as ${ROLE_NAME[sp.role]}` : ''}. (+8 Dignitas, +5 clients)`, 'info');
  // a province that has come to love you asks your house to be its patron
  const ps = provState(s, sp.province);
  if (ps.rep >= 45 && !ps.patron) { ps.patron = true; s.pending.push({ eventId: 'province_patron', ctx: { province: sp.province } }); }
  s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(player(s))} returned from service as ${ROLE_NAME[sp.role]} in ${provName(sp.province)}.`);
}

// ————————————————— Staff posts —————————————————
export function staffChance(s: GameState, gov: Person): number {
  const kin = gov.familyId === s.playerFamilyId || (s.families[gov.familyId]?.relation ?? 0) >= 40;
  return clamp(0.25 + gov.opinion / 150 + (kin ? 0.3 : 0) + player(s).dignitas / 2000 + stat(player(s), 'martial') * 0.02, 0.05, 0.95);
}

/** Start a staff post (used by the quaestor's lot as well). */
const ROLE_NAME = { legate: 'legate', quaestor: 'quaestor', tribune: 'military tribune' } as const;

export function joinStaff(s: GameState, gov: Person, province: string, role: 'legate' | 'quaestor' | 'tribune'): string {
  s.player.staffPost = { governorId: gov.id, province, role, untilYear: s.month >= 8 ? addYears(s.year, 1) : s.year };
  s.player.inRome = false;
  addOpinion(gov, 5);
  return `You sail for ${provName(province)} as ${ROLE_NAME[role]} ${role === 'tribune' ? 'under' : 'to'} ${shortName(gov)}, until the end of ${s.player.staffPost.untilYear < 0 ? -s.player.staffPost.untilYear + ' BC' : 'AD ' + s.player.staffPost.untilYear}.`;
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

// ————————————————— Assize cases —————————————————
interface Case { id: string; title: string; text: (s: GameState, c: Record<string, string | number>) => string; options: EventDef['options']; weight: (s: GameState) => number }
const repOf = (s: GameState, d: number) => { const c = cmdOf(s); if (!c) return ''; const ps = provState(s, c.province); ps.rep = clamp(ps.rep + d, -100, 100); return `province's regard ${sgn(d)}`; };
const unrestOf = (s: GameState, d: number) => { const c = cmdOf(s); if (!c) return ''; const ps = provState(s, c.province); ps.unrest = clamp(ps.unrest + d, 0, 100); return `unrest ${sgn(d)}`; };
const publOf = (s: GameState, d: number) => { const c = cmdOf(s); if (!c) return ''; const ps = provState(s, c.province); ps.publicani = clamp(ps.publicani + d, 0, 100); return `publicani's grip ${sgn(d)}`; };
const paren = (...xs: string[]) => `(${xs.filter(Boolean).join(', ')})`;

const CASES: Case[] = [
  {
    id: 'banker', title: 'The Banker’s Loan', weight: () => 3,
    text: (_s, c) => `A Roman knight's agent presents a bond: the council of ${c.city} borrowed from his master at 48% a year and has stopped paying. He asks for a troop of cavalry to shut the councillors in their chamber until they pay.`,
    options: [
      { label: 'Lend him the cavalry. A debt is a debt.', hint: () => 'Knights (Moderates) +4; +15,000 denarii; the province hates it (regard −12, unrest +4)', effect: (s) => fx.join(fx.standing(s, 'moderates', 4), fx.money(s, 15_000), paren(repOf(s, -12), unrestOf(s, 4))) },
      { label: 'Cap the interest at 12%, as your edict says.', hint: () => 'The province is grateful (regard +8); the knights are not (Moderates −4); dignitas +3', effect: (s) => fx.join(fx.standing(s, 'moderates', -4), fx.dignitas(s, 3), paren(repOf(s, 8))) },
      { label: 'Send it to a jury of local Romans.', hint: (s) => `Stewardship check ${pct(fx.checkChance(s, 'stewardship', 7))}: a fair verdict (Moderates +1, province's regard +4); otherwise the banker buys the jury and nothing changes`, effect: (s) => fx.roll(s, fx.checkChance(s, 'stewardship', 7)) ? fx.join('A fair verdict that both sides can live with.', fx.standing(s, 'moderates', 1), paren(repOf(s, 4))) : 'The jury is bought by the banker. Nobody thanks you.' },
    ],
  },
  {
    id: 'boundary', title: 'A Quarrel Over Boundaries', weight: () => 3,
    text: (_s, c) => `${upper(String(c.city))} and its neighbour both claim a valley and the temple in it. Their embassies have been shouting in your antechamber for a week, and both have brought gifts.`,
    options: [
      { label: 'Find for the richer city.', hint: () => '+15,000 in gifts', effect: (s) => fx.join(fx.money(s, 15_000), paren(repOf(s, -4))) },
      { label: 'Study the ancient treaties and judge truly.', hint: (s) => `Learning check ${pct(fx.checkChance(s, 'learning', 7))}: your judgement carved in the temple (dignitas +4, province's regard +7); otherwise it satisfies no one (province's regard −2)`, effect: (s) => fx.roll(s, fx.checkChance(s, 'learning', 7)) ? fx.join('Your judgement is carved on a stone in the temple.', fx.dignitas(s, 4), paren(repOf(s, 7))) : fx.join('Your reading of the treaties satisfies no one.', paren(repOf(s, -2))) },
      { label: 'Divide the valley between them.', hint: () => 'Province\'s regard +2', effect: (s) => fx.join('Both cities grumble, which suggests it was fair.', paren(repOf(s, 2))) },
    ],
  },
  {
    id: 'citizen_killed', title: 'A Roman Citizen Killed', weight: () => 2,
    text: (_s, c) => `A Roman trader has been beaten to death in a riot in the market of ${c.city}. The Roman community demands vengeance; the locals say he cheated half the town.`,
    options: [
      { label: 'Make an example of the town.', hint: (s) => `Romans cheer (${s.era === 'principate' ? 'Traditionalists' : 'Optimates'} +3, dignitas +3); the province seethes (regard −8, unrest +6)`, effect: (s) => fx.join(fx.standing(s, 'optimates', 3), fx.dignitas(s, 3), paren(repOf(s, -8), unrestOf(s, 6))) },
      { label: 'Find the real killers.', hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', 7))}: the guilty are punished and the town spared (province's regard +6, unrest −3); otherwise the trail goes cold (unrest +3)`, effect: (s) => fx.roll(s, fx.checkChance(s, 'intrigue', 7)) ? fx.join('The guilty men are found and punished; the town is spared.', paren(repOf(s, 6), unrestOf(s, -3))) : fx.join('The trail goes cold, and both sides feel cheated.', paren(unrestOf(s, 3))) },
      { label: 'Fine the town and close the matter.', hint: () => '+10,000 denarii; province\'s regard −3', effect: (s) => fx.join(fx.money(s, 10_000), paren(repOf(s, -3))) },
    ],
  },
  {
    id: 'publicani', title: 'The Tax-Farmers and the Temple', weight: (s) => (provState(s, cmdOf(s)!.province).publicani > 45 ? 4 : 1),
    text: (_s, c) => `The company of publicani that farms the province's taxes has seized the sacred lands of a temple near ${c.city}, claiming they were never exempt. The priests have come to you in mourning.`,
    options: [
      { label: 'Back the publicani.', hint: () => 'The equestrian companies remember their friends: Moderates +3, +10,000 denarii; province\'s regard −8, publicani\'s grip +8', effect: (s) => fx.join(fx.standing(s, 'moderates', 3), fx.money(s, 10_000), paren(repOf(s, -8), publOf(s, 8))) },
      { label: 'Restore the temple’s lands.', hint: () => 'The province blesses you (regard +10, dignitas +4); the companies do not (Moderates −3); publicani\'s grip −8', effect: (s) => fx.join(fx.standing(s, 'moderates', -3), fx.dignitas(s, 4), paren(repOf(s, 10), publOf(s, -8))) },
    ],
  },
  {
    id: 'citizenship', title: 'A Petition for Citizenship', weight: () => 2,
    text: (_s, c) => `The leading man of ${c.city}, who fed your legions last winter, asks you to recommend him for Roman citizenship.`,
    options: [
      { label: 'Recommend him.', hint: () => '+15 clients; a friend in the province', effect: (s) => fx.join(fx.clients(s, 15), fx.standing(s, 'optimates', -1), paren(repOf(s, 4))) },
      { label: 'Refuse: citizenship is not a reward for grain.', hint: () => 'Optimates +2; province\'s regard −3', effect: (s) => fx.join(fx.standing(s, 'optimates', 2), paren(repOf(s, -3))) },
    ],
  },
  {
    id: 'king', title: 'Two Princes, One Throne', weight: () => 1,
    text: () => 'Envoys of a neighbouring client kingdom arrive: the old king is dead, and his sons each ask Rome to recognise them. The younger has brought a great deal of gold.',
    options: [
      { label: 'Recognise the elder, as custom demands.', hint: () => 'Dignitas +4', effect: (s) => fx.join(fx.dignitas(s, 4), 'The border stays quiet.') },
      { label: 'Recognise the one who pays.', hint: () => '+40,000; extortion (repetundae) risk +8', effect: (s) => { s.player.repetundaeRisk += 8; return fx.join(fx.money(s, 40_000), 'There will be a war of brothers, and talk in Rome.'); } },
      { label: 'Refer the matter to the Senate.', hint: () => 'Influence +3', effect: (s) => fx.join(fx.influence(s, 3), 'Let the Fathers decide, and take the blame.') },
    ],
  },
];

/** A staff officer's check: his martial skill, and a little from the general's. */
function staffOdds(s: GameState, difficulty: number): number {
  const g = s.player.staffPost ? s.people[s.player.staffPost.governorId] : undefined;
  return clamp(fx.checkChance(s, 'martial', difficulty) + (g ? (stat(g, 'martial') - 8) * 0.01 : 0), 0.05, 0.95);
}

/** A month's service on a governor's staff teaches you something this often. */
const STAFF_LEARN = 0.4;
/** The chance of an ambush on each month's march into enemy country. */
const AMBUSH_CHANCE = 0.15;
/** A month's siege progress before the luck of the works (0 to 10 more). */
const siegeBase = (s: GameState) => 14 + stat(player(s), 'martial') * 1.5 + stat(player(s), 'stewardship');

// ————————————————— Actions —————————————————
ACTIONS.push(
  {
    id: 'seek_staff_post', name: 'Join a Governor’s Staff', category: 'politics',
    desc: 'Ask one of this year’s governors to take you with him as a legate. Learn war and government at a great man’s side — and share his glory, or his guilt.',
    visible: (s) => !s.player.command && !s.player.staffPost && !s.player.soldier && !player(s).currentOffice && !player(s).exiled && age(s, player(s)) >= 22 && s.era !== 'civil_war',
    blocked: (s) => (s.player.candidacy ? 'Not while you are standing for office.' : Object.keys(npcGovernors(s)).length === 0 ? 'No governors are going out this year.' : null),
    arg: {
      kind: 'person', label: 'Whose staff will you ask to join?',
      options: (s) => Object.entries(npcGovernors(s)).map(([prov, g]) => {
        const war = s.world.wars.find((w) => w.province === prov);
        return { value: g.id, label: `${shortName(g)} — ${provName(prov)}`, detail: `${war ? `at war with ${war.name}` : 'at peace'} · his opinion ${g.opinion} · ${pct(staffChance(s, g))} he says yes` };
      }),
    },
    // with no governor chosen yet, the best chance among this year's governors
    odds: (s, gid) => (gid && s.people[gid] ? staffChance(s, s.people[gid]) : Math.max(0, ...Object.values(npcGovernors(s)).map((g) => staffChance(s, g)))),
    run: (s, gid) => {
      const prov = Object.entries(npcGovernors(s)).find(([, g]) => g.id === gid)?.[0];
      const g = s.people[gid!];
      if (!prov || !g) return 'He has already sailed.';
      if (fx.roll(s, staffChance(s, g))) return joinStaff(s, g, prov, 'legate');
      addOpinion(g, -2);
      return `${shortName(g)} has already chosen his legates. Perhaps next year.`;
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
    visible: (s) => !!s.player.command && !s.player.command.campaign?.siege,
    blocked: (s) => ((s.player.command?.docket ?? 0) <= 0 ? 'No cases are waiting.' : null),
    run: (s) => {
      const cmd = s.player.command!;
      const settled = Math.min(cmd.docket ?? 0, 3);
      cmd.docket = Math.max(0, (cmd.docket ?? 0) - settled);
      const ps = provState(s, cmd.province);
      ps.unrest = clamp(ps.unrest - 1, 0, 100);
      const c = (() => {
        let total = 0;
        // the same matter does not come before you twice in a year
        const heard = (x: Case) => s.flags[`case_${x.id}`] !== undefined && absMonth(s) - s.flags[`case_${x.id}`] < 12;
        const w = CASES.map((x) => { const v = heard(x) ? 0 : x.weight(s); total += v; return v; });
        if (total <= 0) { total = 0; for (let i = 0; i < CASES.length; i++) { w[i] = CASES[i].weight(s); total += w[i]; } }
        let r = rand(s) * total;
        for (let i = 0; i < CASES.length; i++) { r -= w[i]; if (r <= 0) return CASES[i]; }
        return CASES[0];
      })();
      s.flags[`case_${c.id}`] = absMonth(s);
      s.pending.push({ eventId: `case_${c.id}`, ctx: { city: city(s, cmd.province) } });
      return `You hold court in the cities of ${provName(cmd.province)} and settle ${settled} case${settled === 1 ? '' : 's'}. (Unrest −1) One matter needs your judgement.`;
    },
  },
  {
    id: 'provincial_works', name: 'Build in the Province', category: 'command',
    desc: 'Roads, aqueducts, harbours and forts raise the province for good — and carry your name.',
    visible: (s) => !!s.player.command,
    arg: {
      kind: 'route', label: 'What will you build?',
      options: (s) => Object.entries(WORKS).map(([id, w]) => ({
        value: id, label: `${w.label}: ${w.name(s.families[s.playerFamilyId].nomen)}`, detail: `${w.cost.toLocaleString()} denarii · ${w.desc}`,
        disabled: s.player.command?.worksDone?.includes(id) ? 'Already built in this command' : s.player.money < w.cost ? 'Not enough money' : undefined,
      })),
    },
    run: (s, id) => {
      const cmd = s.player.command!;
      const w = WORKS[id!];
      const ps = provState(s, cmd.province);
      const nomen = s.families[s.playerFamilyId].nomen;
      fx.money(s, -w.cost);
      const r = w.apply(s, cmd.province);
      ps.prosperity = clamp(ps.prosperity, 0, 100);
      ps.unrest = clamp(ps.unrest, 0, 100);
      ps.rep = clamp(ps.rep + 4, -100, 100);
      ps.works.push({ type: id!, name: w.name(nomen), year: s.year, by: nomen });
      (cmd.worksDone ??= []).push(id!);
      s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(player(s))} built ${w.name(nomen)} in ${provName(cmd.province)}.`);
      return fx.join(`Work on ${w.name(nomen)} is begun. −${w.cost.toLocaleString()} denarii.`, r, '(province\'s regard +4)');
    },
  },
  {
    id: 'seek_prorogation', name: 'Ask the Senate to Extend Your Command', category: 'command',
    desc: 'Write to your friends in the Senate: your work here is not finished. Another year of imperium — if your enemies allow it.',
    visible: (s) => !!s.player.command && s.player.command.untilYear === s.year && !s.player.command.prorogued && !s.player.command.imperial && s.era !== 'civil_war',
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
        c.siege = { town: siegeTown(s, war.name), progress: 0 };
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
const TOWN_NAMES = ['Numantia', 'Uxellodunum', 'Aduatuca', 'Contrebia', 'Gergovia', 'Bibracte', 'Cales', 'Thala', 'Zama Regia', 'Sinope', 'Coracesium', 'Durocortorum'];
function siegeTown(s: GameState, _enemy: string): string {
  return `${pick(s, TOWN_PREFIX)} ${pick(s, TOWN_NAMES)}`;
}

export function extraordinaryChance(s: GameState): number {
  return clamp(0.3 + s.player.popularity / 200 + s.player.standing.populares / 300 - Math.max(0, s.player.standing.optimates) / 600, 0.05, 0.9);
}

// ————————————————— Events —————————————————
const mutinySpeech = (s: GameState) => fx.checkChance(s, 'oratory', 9);
const PROV_EVENTS: Record<string, EventDef> = {
  governor_arrival: {
    id: 'governor_arrival', image: '📜', title: (_s, c) => `Arrival in ${provName(String(c.province))}`,
    valid: (s) => !!s.player.command,
    text: (s, c) => {
      const ps = provState(s, String(c.province));
      const cmd = cmdOf(s);
      const staff = (cmd?.staff ?? []).map((id) => s.people[id]).filter(Boolean).map((p) => shortName(p!));
      return `You land with your lictors and are met by the leading men of ${(CITIES[String(c.province)] ?? ['the province'])[0]}. The province is ${prosperityWord(ps.prosperity)} (prosperity ${Math.round(ps.prosperity)}), its unrest ${Math.round(ps.unrest)}, and the tax-farmers' grip ${Math.round(ps.publicani)}.${staff.length ? `\n\nYour legates: ${staff.join(', ')}.` : ''}\n\nEvery governor publishes an edict: the rules by which he will govern. Yours will set the tone of your year.`;
    },
    options: [
      { label: 'An edict friendly to the publicani.', hint: () => 'Gifts each month; the knights love you; the province suffers', effect: (s) => { s.player.command!.edict = 'publicani'; return 'The tax-farmers will find you accommodating.'; } },
      { label: 'An edict that protects the provincials.', hint: () => 'The province’s regard rises each month; the knights are cool', effect: (s) => { s.player.command!.edict = 'provincials'; return 'Interest capped, local courts respected, the publicani watched.'; } },
      { label: 'Copy your predecessor’s edict.', hint: () => 'No change', effect: (s) => { s.player.command!.edict = 'balanced'; return 'Continuity. Nobody is surprised.'; } },
    ],
  },
  prov_notable: {
    id: 'prov_notable', image: '🏺', title: (_s, c) => `A Gift from ${c.city}`,
    text: (_s, c) => `The richest man of ${c.city} invites you to dinner, and afterwards his steward brings in a silver service "as a token of friendship". He has a lawsuit pending before you.`,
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
    text: (_s, c) => `The rains failed. In ${c.city} grain costs four times its price, and mothers are selling children.`,
    valid: (s) => !!cmdOf(s),
    options: [
      { label: 'Buy grain from your own purse.', hint: () => '−30,000 denarii; dignitas +4, the province\'s regard +10, unrest −8', blocked: (s) => (s.player.money < 30_000 ? 'Not enough money' : null), effect: (s) => fx.join(fx.money(s, -30_000), fx.dignitas(s, 4), paren(repOf(s, 10), unrestOf(s, -8))) },
      { label: 'Requisition what is left for the legions.', hint: () => 'Your army eats; the province starves', effect: (s) => { const c = cmdOf(s)!; if (c.campaign) c.campaign.supply = clamp(c.campaign.supply + 20, 0, 100); return paren(repOf(s, -8), unrestOf(s, 6), 'supply +20'); } },
      { label: 'Write to Rome for relief.', hint: () => 'Influence −5; unrest +2; Rome sends nothing', effect: (s) => fx.join(fx.influence(s, -5), 'Rome sends nothing; the letter is read and filed', paren(unrestOf(s, 2))) },
    ],
  },
  province_patron: {
    id: 'province_patron', image: '🏛', title: (_s, c) => `Patron of ${provName(String(c.province))}`,
    text: (_s, c) => `As you leave, the cities of ${provName(String(c.province))} vote you their patron in Rome: their advocate before the Senate and the courts, now and for your heirs. Their embassies will come to your door, with gifts and favours to ask.`,
    options: [{ label: 'Accept the honour.', effect: (s) => fx.join(fx.dignitas(s, 15), fx.clients(s, 30)) }],
  },
  provincial_embassy: {
    id: 'provincial_embassy', image: '🏺', title: (_s, c) => `An Embassy from ${provName(String(c.province))}`,
    text: (_s, c) => `Envoys from ${provName(String(c.province))}, your clients, wait in your atrium. A greedy governor is stripping them bare; they beg you to speak for them in the Senate.`,
    options: [
      { label: 'Champion their cause in the Senate.', hint: () => '−10 influence; their gratitude grows (the province\'s regard +10); dignitas +5, clients +10', effect: (s, c) => { const ps = provState(s, String(c.province)); ps.rep = clamp(ps.rep + 10, -100, 100); return fx.join(fx.influence(s, -10), fx.dignitas(s, 5), fx.clients(s, 10)); } },
      { label: 'Accept their gifts and promise to help.', hint: () => '+30,000', effect: (s, c) => { const ps = provState(s, String(c.province)); ps.rep = clamp(ps.rep - 4, -100, 100); return fx.money(s, 30_000); } },
      { label: 'Send them away.', hint: () => 'Their regard −12; below 10 you are no longer their patron', effect: (s, c) => { const ps = provState(s, String(c.province)); ps.rep = clamp(ps.rep - 12, -100, 100); if (ps.rep < 10) { ps.patron = false; return 'They will find another patron.'; } return 'They leave disappointed.'; } },
    ],
  },
  // the battle as a tribune or legate sees it: your piece of the line, against this enemy's way of war
  staff_battle: {
    id: 'staff_battle', image: '⚔',
    title: (s) => (s.player.staffPost?.role === 'tribune' ? 'Your Cohorts in the Line' : 'You Command a Wing'),
    valid: (s) => !!s.player.staffPost && s.world.wars.some((w) => w.province === s.player.staffPost!.province),
    text: (s) => {
      const sp = s.player.staffPost!;
      const g = s.people[sp.governorId];
      const war = s.world.wars.find((w) => w.province === sp.province)!;
      const kind = KINDS[enemyKind(war.name)];
      const mine = sp.role === 'tribune' ? 'two cohorts of the left' : 'the whole left wing';
      return `${g ? shortName(g) : 'The general'} gives battle against ${war.name}, ${kind.name}, and puts you in command of ${mine}. ${kind.deploy}\n\n${kind.crisis.split('.')[0]}, and it is happening in front of you.`;
    },
    options: [
      { label: 'Counter-attack before it spreads.', hint: (s) => `Martial check ${pct(staffOdds(s, 9))}: the day turns on you (dignitas +15, martial +1, the veteran trait, the war +6, the general's opinion +10); otherwise you are carried from the field (health −12, dignitas +3)`, effect: (s) => {
        const g = s.people[s.player.staffPost!.governorId];
        const war = s.world.wars.find((w) => w.province === s.player.staffPost!.province);
        if (fx.roll(s, staffOdds(s, 9))) { if (g) addOpinion(g, 10, 'You turned the battle for him'); if (war) war.progress += 6; return fx.join('Your counter-attack catches them in the flank, and the line steadies, then goes forward.', fx.dignitas(s, 15), fx.improve(s, 'martial'), fx.addTrait(s, 'veteran'), '(the war +6)'); }
        return fx.join('The counter-attack is thrown back; you are carried from the field.', fx.health(s, -12), fx.dignitas(s, 3));
      } },
      { label: 'Close up and hold, as ordered.', hint: (s) => `Steady: ${pct(staffOdds(s, 6))} your men hold and he notices (dignitas +6, his opinion +4); otherwise a hard day, no more (dignitas +2, stress +4)`, effect: (s) => {
        const g = s.people[s.player.staffPost!.governorId];
        if (fx.roll(s, staffOdds(s, 6))) { if (g) addOpinion(g, 4, 'Your line held'); return fx.join('Your cohorts hold where others give way. The general marks it.', fx.dignitas(s, 6)); }
        return fx.join('A long, bloody day of holding; nobody will remember it but you.', fx.dignitas(s, 2), fx.stress(s, 4));
      } },
      { label: 'Send to the general for orders, and wait.', hint: () => 'Safe: dignitas +1; he may think you timid (his opinion −3)', effect: (s) => { const g = s.people[s.player.staffPost!.governorId]; if (g) addOpinion(g, -3, 'You waited for orders'); return fx.join('By the time the orders come, the crisis has passed without you.', fx.dignitas(s, 1)); } },
    ],
  },
  staff_extortion: {
    id: 'staff_extortion', image: '💰', title: () => 'The Governor’s Bargain',
    text: (s) => `${shortName(s.people[s.player.staffPost!.governorId])} is stripping the province: "gifts" from every city, grain sold back to the starving at ten times its price. He offers you a share, and your silence.`,
    valid: (s) => !!s.player.staffPost && !!s.people[s.player.staffPost.governorId],
    options: [
      { label: 'Take your share.', hint: (s) => { const sp = s.player.staffPost; return `+${(sp ? Math.round(PROVINCES[sp.province].wealth * 4) : 0).toLocaleString()} denarii; his opinion +15; extortion (repetundae) risk +12`; }, effect: (s) => { const sp = s.player.staffPost!; addOpinion(s.people[sp.governorId], 15); s.player.repetundaeRisk += 12; return fx.money(s, Math.round(PROVINCES[sp.province].wealth * 4)); } },
      { label: 'Refuse, quietly.', hint: () => 'His opinion −8; dignitas +3', effect: (s) => { addOpinion(s.people[s.player.staffPost!.governorId], -8); return fx.dignitas(s, 3); } },
      { label: 'Refuse — and keep copies of his accounts.', hint: () => 'Prosecute him later with +25 evidence', effect: (s) => { const id = s.player.staffPost!.governorId; s.sflags.witnessAgainst = id; addOpinion(s.people[id], -3); return 'When he comes home, you will be ready. (Prosecuting him: +25 evidence)'; } },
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
          player(s).dignitas += 25;
          s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: the people gave ${shortName(player(s))} an extraordinary command against ${w.name}.`);
          return fx.join('The tribes vote it with a roar.', fx.standing(s, 'populares', 8), t);
        }
        return fx.join('The bill fails: the Optimates bought enough tribes.', fx.dignitas(s, -10));
      } },
      { label: 'Decline: the Republic has its magistrates.', hint: () => 'Dignitas +8; Optimates +5', effect: (s) => fx.join(fx.dignitas(s, 8), fx.standing(s, 'optimates', 5)) },
    ],
  },
  imperial_legate_offer: {
    id: 'imperial_legate_offer', image: '🦅', title: () => 'Legate of the Princeps',
    text: (s, c) => `${s.princepsId ? shortName(s.people[s.princepsId]) : 'The Princeps'} names you his legate, pro praetore, to govern ${provName(String(c.province))} and its legions in his name, for as long as he pleases.`,
    valid: (s) => !s.player.command && s.era === 'principate',
    options: [
      { label: 'Accept with gratitude.', hint: (_s, c) => `Govern ${provName(String(c.province))} with 3 legions for two years; the Princeps' opinion +5`, effect: (s, c) => { if (s.princepsId) addOpinion(s.people[s.princepsId], 5); return giveCommand(s, 'consul', String(c.province), { legions: 3, years: 2, imperial: true }); } },
      { label: 'Plead your health and stay in Rome.', hint: () => 'His opinion −5', effect: (s) => { if (s.princepsId) addOpinion(s.people[s.princepsId], -5); return 'He does not insist. He does not forget.'; } },
    ],
  },
  troops_acclaim: {
    id: 'troops_acclaim', image: '👑', title: () => 'Hail, Imperator!',
    text: (s) => `After the evening sacrifice the legions crowd round your tribunal. Someone has torn a purple cloak from a standard; they are shouting your name — and "Augustus". If you refuse, they may kill you. If you accept, you march on ${s.princepsId ? shortName(s.people[s.princepsId]) : 'Rome'}.`,
    valid: (s) => !!s.player.command && s.era === 'principate',
    options: [
      { label: 'Accept the purple and march on Rome.', hint: () => 'Civil war: you are the rebel', effect: (s) => { s.sflags.cwFromPrincipate = '1'; beginCivilWar(s, s.playerId, 'senate'); return 'The die is cast — again.'; } },
      { label: 'Refuse, and send the cloak to the Princeps.', hint: () => 'Loyalty −10; his opinion +15', effect: (s) => { s.player.command!.loyalty = clamp(s.player.command!.loyalty - 10, 0, 100); if (s.princepsId) addOpinion(s.people[s.princepsId], 15); return 'The soldiers mutter. In Rome, your loyalty is noted.'; } },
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
        return 'You fight clear, but the baggage is lost and the ranks are thinned. (Strength −8 in every legion)';
      } },
      { label: 'Abandon the baggage and run for open ground.', hint: () => 'Supply −25', effect: (s) => { const c = s.player.command!.campaign; if (c) c.supply = clamp(c.supply - 25, 0, 100); return '(Supply −25)'; } },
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
    text: (s) => `Your tribunes bring word: the men are talking. The war is long, the pay is late, and some say the oath they swore binds them to ${s.era === 'principate' ? 'Caesar' : 'the Republic'}, not to a general who leads them into country like this. Wills are being written in the tents. Nobody has refused an order yet.`,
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
    text: () => 'Unpaid, hungry and sick of the war, the legions refuse to march. Centurions have been beaten; the standards are surrounded by shouting men.',
    valid: (s) => !!s.player.command,
    options: [
      { label: 'Pay them from your own purse.', hint: (s) => `−${((s.player.command?.legions ?? 2) * 15_000).toLocaleString()} denarii; loyalty +20`, blocked: (s) => (s.player.money < (s.player.command?.legions ?? 2) * 15_000 ? 'Not enough money' : null), effect: (s) => { const cmd = s.player.command!; cmd.loyalty = clamp(cmd.loyalty + 20, 0, 100); return fx.money(s, -cmd.legions * 15_000); } },
      { label: 'Stand on the tribunal and shame them: "I will march with one legion alone."', hint: (s) => `Oratory check ${Math.round(mutinySpeech(s) * 100)}%: loyalty rises to at least 60 and dignitas +4. If they jeer you down: loyalty −10, stress +10`,
        effect: (s) => { const cmd = s.player.command!; if (chance(s, mutinySpeech(s))) { cmd.loyalty = Math.max(cmd.loyalty, 60); return fx.join('You name one legion as the only men in the army you still trust, and say you will march with them alone. By nightfall the others send their centurions to beg your pardon', fx.dignitas(s, 4), 'loyalty at least 60'); } cmd.loyalty = clamp(cmd.loyalty - 10, 0, 100); return fx.join('They shout you down. You leave the tribunal with your lictors closing ranks around you', fx.stress(s, 10), 'loyalty −10'); } },
      { label: 'Decimate the worst legion.', hint: () => 'Loyalty rises to at least 45; the worst legion −10 strength; stress +8; Optimates +3, popularity −3: discipline restored by terror', effect: (s) => { const cmd = s.player.command!; cmd.loyalty = Math.max(cmd.loyalty, 45); const r = ensureRoster(s, cmd); r[0].strength = clamp(r[0].strength - 10, 0, 100); return fx.join('Every tenth man is clubbed to death by his comrades. The rest obey.', fx.stress(s, 8), fx.standing(s, 'optimates', 3), fx.popularity(s, -3)); } },
      { label: 'Give in to their demands.', hint: () => 'Loyalty +15; the campaign stalls; dignitas −10', effect: (s) => { const cmd = s.player.command!; cmd.loyalty = clamp(cmd.loyalty + 15, 0, 100); if (cmd.campaign) { cmd.campaign.advance = 0; cmd.campaign.siege = undefined; } return fx.dignitas(s, -10); } },
    ],
  },
};
for (const c of CASES) {
  PROV_EVENTS[`case_${c.id}`] = { id: `case_${c.id}`, image: '⚖', title: () => c.title, text: c.text, options: c.options, valid: (s) => !!cmdOf(s) };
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
    return fx.join(`${upper(town)} is sacked.`, fx.money(s, Math.round(PROVINCES[cmd.province].wealth * 6)), fx.dignitas(s, 8), '(loyalty +10, war +30)');
  }
  return fx.join(`${upper(town)} is spared, and other towns open their gates.`, fx.dignitas(s, 18), fx.standing(s, 'optimates', 2), '(war +40)');
}

PROV_EVENTS.winter_where = {
  id: 'winter_where', image: '❄️', title: () => 'Where the Legions Winter',
  valid: (s) => !!s.player.command,
  text: (s) => `The marching season is over. ${s.player.command!.legions} legion${s.player.command!.legions === 1 ? '' : 's'} must be housed until spring, and how a general houses his men is something the provincials, the soldiers and his enemies in Rome all watch.`,
  options: [
    { label: 'Billet them on the allied towns.', hint: () => 'Legions\' loyalty +5 (warm beds, local wine); the towns pay for it: extortion on your record +4,000, which a prosecutor can use',
      effect: (s) => { const c = s.player.command!; c.loyalty = clamp(c.loyalty + 5, 0, 100); c.extorted += 4_000; return 'The men sleep under roofs and eat the towns\' bread. The town councils send you polite letters that are not polite (loyalty +5; extortion +4,000)'; } },
    { label: 'Build a hard camp and drill them all winter.', hint: () => 'Every legion\'s experience +5; loyalty −3, for soldiers hate digging in the snow',
      effect: (s) => { const c = s.player.command!; for (const l of ensureRoster(s, c)) l.veterans = clamp(l.veterans + 5, 0, 100); c.loyalty = clamp(c.loyalty - 3, 0, 100); return 'Ditches, ramparts, route marches in the sleet. By spring they move like one animal, and curse your name with affection (experience +5; loyalty −3)'; } },
    { label: 'Leave a legate in command and go south to meet your friends from Rome.', hint: () => 'Influence +6; dignitas +2; loyalty −2, for the men notice an absent general',
      effect: (s) => { const c = s.player.command!; c.loyalty = clamp(c.loyalty - 2, 0, 100); return fx.join('At a town on the edge of your province you hold court all winter: senators come north to dine with you, and leave with understandings', fx.influence(s, 6), fx.dignitas(s, 2), 'loyalty −2'); } },
  ],
};
Object.assign(EVENTS, PROV_EVENTS);

export { governorOf };
