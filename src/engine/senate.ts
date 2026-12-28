import { ritesUnpaid } from './riteLaw';
import { noteTriumph } from './versuraeState';
import { bonded, boundSenators, breach, keepPledge } from './bonds';
import { figureOf } from '../data/contemporaries';
import { honosOf } from './honosState';
import { coloniesNow, diceMayMove, freeMen, neededByHistory } from './historyLock';
import { followers } from './followingState';
import { exileNpc } from './courts';
import { arcAwaits } from './arcs';
import { fastiAwaits } from './fasti';
import { speechBonus, studied } from './education';
import { lawBacklash } from './backlashState';
import type { Command, Faction, GameState, Motion, Person } from './types';
import { DECREES, LAWS, lawOfAge, repealable } from '../data/laws';
import { rivalBlocPenalty } from './rivalState';
import { CLAUSES, clausesFor } from '../data/clauses';
import { endCommand } from './military';
import { enactPeace, footingNow, termsParams, termsWar } from './paxSenatus';
import { PROVINCES } from '../data/world';
import { POWER_DEFS, powerExists } from '../data/powers';
import { metRome } from '../data/firstContact';
import { atWarWithRome, foreignOf } from './foreignState';
import { opponentFor, styleFor } from './altercatio';
import { inRomeNow } from './presence';
import { enactMatter, headsHere, inHouse, inOrder, lineFor, nextMatter, sayOpinion, seatHouse, sideOf, tooFew, dayMatter, dayVoices, graveMonth } from './curiaDay';
import { chance, clamp, gauss, pick, rand } from './rng';
import { stageTriumph } from './triumphState';
import {
  addOpinion, addRelation, addStanding, applyWorldDeltas, currentOfficeHolders, debtorSenators, gentes, kinSenators, lawEnacted, log, newId, player,
  rankOf, shortName, stat,
  wipeDebts,
  logWithVote,
} from './util';

export const FACTIONS: Faction[] = ['optimates', 'moderates', 'populares'];
const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
import { FACTION_NAMES, IMPERIAL_FACTION_NAMES, factionName, imperialNames } from './factionNames';
export { FACTION_NAMES, IMPERIAL_FACTION_NAMES, factionName };

export function lawAvailable(s: GameState, id: string): { ok: boolean; why?: string } {
  const l = LAWS[id];
  if (lawEnacted(s, id)) return { ok: false, why: 'Already in force.' };
  // a war for the throne is still the emperors' age: no Republican laws come back with it
  if (!lawOfAge(l, s.year, imperialNames(s) ? 'principate' : s.era)) return { ok: false, why: 'Not a law of this age.' };
  if (l.requires && !l.requires.every((r) => lawEnacted(s, r))) return { ok: false, why: `Requires ${l.requires.map((r) => LAWS[r].name).join(', ')}.` };
  if (l.excludes && l.excludes.some((r) => lawEnacted(s, r))) return { ok: false, why: 'Conflicts with a law in force.' };
  if (l.when && !l.when(s.world)) return { ok: false, why: 'Circumstances do not yet call for it.' };
  if (s.senate.motion && s.senate.motion.lawId === id) return { ok: false, why: 'Already before the Senate.' };
  return { ok: true };
}

function baseSupport(stance: Record<Faction, number>, s: GameState): Record<Faction, number> {
  const out = {} as Record<Faction, number>;
  // status-quo bias: the Senate is a conservative body; change must be won
  for (const f of FACTIONS) out[f] = clamp(0.44 + 0.42 * stance[f] + gauss(s) * 0.05, 0.02, 0.98);
  return out;
}

export function makeLawMotion(s: GameState, lawId: string, proposer: Person, kind: 'law' | 'repeal' = 'law', route: 'senate' | 'tribal' = 'senate'): Motion {
  const l = LAWS[lawId];
  const stance = kind === 'repeal' ? { optimates: -l.stance.optimates, populares: -l.stance.populares, moderates: -l.stance.moderates } : l.stance;
  const support = baseSupport(stance, s);
  // an oath-bound law (sanctio) is hard to undo
  if (kind === 'repeal' && s.laws.find((x) => x.id === lawId)?.clauses?.includes('sanctio')) for (const f of FACTIONS) support[f] = clamp(support[f] - 0.12, 0.01, 0.99);
  // the proposer's own faction rallies a little
  support[proposer.faction] = clamp(support[proposer.faction] + 0.06, 0, 1);
  // rival houses have organised a bloc against your motions
  if (proposer.id === s.playerId) { const pen = rivalBlocPenalty(s); if (pen) for (const f of FACTIONS) support[f] = clamp(support[f] - pen, 0.01, 0.99); }
  const m: Motion = {
    id: newId(s, 'm'), kind, lawId, title: kind === 'repeal' ? `Repeal the ${l.name}` : `${l.name} — ${l.short}`,
    proposerId: proposer.id, support, route, debateRound: 0, playerSpoke: false, playerLobbied: 0,
  };
  // NPC proposers draft their bills too
  if (kind === 'law' && proposer.id !== s.playerId && chance(s, 0.4)) {
    // a Roman law stood until it was repealed: a five-year term is the player's own device for a hard vote, not a senator's habit
    const liked = clausesFor(lawId).filter((c) => c.id !== 'sunset' && ((c.stance[proposer.faction] ?? 0) > 0 || (c.id === 'commission' && proposer.ambition > 0.7)));
    if (liked.length) {
      const c = pick(s, liked);
      m.clauses = [c.id];
      for (const f of FACTIONS) m.support[f] = clamp(m.support[f] + (c.stance[f] ?? 0) * 0.42, 0.01, 0.99);
    }
  }
  return m;
}

export function makeDecreeMotion(s: GameState, decreeId: string, proposer: Person, params: Record<string, string | number> = {}, titleOverride?: string): Motion {
  const d = DECREES[decreeId];
  return {
    id: newId(s, 'm'), kind: 'decree', decreeId, title: titleOverride ?? d.name, proposerId: proposer.id,
    support: baseSupport(d.stance, s), route: 'senate', debateRound: 0, playerSpoke: false, playerLobbied: 0, params,
  };
}

/** Client kings who might send envoys, each with the years he reigned (BC negative). The Senate names a king Friend and
 *  Ally once (flags `amicusRex_<key>`), and only the king who reigns that year: kings of one name are told apart as Rome
 *  told them apart, by their epithets. A reign that cannot be dated, or a king at war with Rome, has no entry. */
const KINGS: { key: string; kingdom: string; king: string; from: number; to: number }[] = [
  { key: 'masinissa', kingdom: 'Numidia', king: 'King Masinissa', from: -202, to: -148 },
  { key: 'micipsa', kingdom: 'Numidia', king: 'King Micipsa', from: -148, to: -118 },
  { key: 'adherbal', kingdom: 'Numidia', king: 'King Adherbal', from: -118, to: -112 },
  { key: 'gauda', kingdom: 'Numidia', king: 'King Gauda', from: -105, to: -89 },
  { key: 'hiempsal2', kingdom: 'Numidia', king: 'King Hiempsal', from: -88, to: -61 },
  { key: 'juba1', kingdom: 'Numidia', king: 'King Juba', from: -60, to: -50 },
  { key: 'ptolemy4', kingdom: 'Egypt', king: 'King Ptolemy Philopator', from: -221, to: -205 },
  { key: 'ptolemy5', kingdom: 'Egypt', king: 'King Ptolemy Epiphanes', from: -204, to: -181 },
  { key: 'ptolemy6', kingdom: 'Egypt', king: 'King Ptolemy Philometor', from: -180, to: -146 },
  { key: 'ptolemy8', kingdom: 'Egypt', king: 'King Ptolemy Euergetes', from: -145, to: -117 },
  { key: 'ptolemy9', kingdom: 'Egypt', king: 'King Ptolemy Soter', from: -116, to: -108 },
  { key: 'ptolemy10', kingdom: 'Egypt', king: 'King Ptolemy Alexander', from: -107, to: -89 },
  { key: 'ptolemy9', kingdom: 'Egypt', king: 'King Ptolemy Soter', from: -88, to: -81 }, // restored: the same king, named once
  // Auletes reigned from 80 BC, but the Senate would not own him until Caesar's consulship, and he paid nearly 6,000
  // talents for it (Suetonius, Julius 54.3; Cicero, Letters to Atticus 2.16.2)
  { key: 'ptolemy12', kingdom: 'Egypt', king: 'King Ptolemy Auletes', from: -59, to: -52 },
  { key: 'cleopatra7', kingdom: 'Egypt', king: 'Queen Cleopatra', from: -51, to: -31 },
  { key: 'attalus1', kingdom: 'Pergamum', king: 'King Attalus', from: -241, to: -198 },
  { key: 'eumenes2', kingdom: 'Pergamum', king: 'King Eumenes', from: -197, to: -160 },
  { key: 'attalus2', kingdom: 'Pergamum', king: 'King Attalus Philadelphus', from: -159, to: -139 },
  { key: 'attalus3', kingdom: 'Pergamum', king: 'King Attalus Philometor', from: -138, to: -134 },
  { key: 'prusias1', kingdom: 'Bithynia', king: 'King Prusias', from: -228, to: -183 },
  { key: 'prusias2', kingdom: 'Bithynia', king: 'King Prusias the Hunter', from: -182, to: -150 },
  { key: 'nicomedes2', kingdom: 'Bithynia', king: 'King Nicomedes Epiphanes', from: -149, to: -128 },
  { key: 'nicomedes3', kingdom: 'Bithynia', king: 'King Nicomedes Euergetes', from: -127, to: -95 },
  { key: 'nicomedes4', kingdom: 'Bithynia', king: 'King Nicomedes Philopator', from: -94, to: -75 },
  { key: 'mithridates5', kingdom: 'Pontus', king: 'King Mithridates Euergetes', from: -150, to: -121 },
  { key: 'mithridates6', kingdom: 'Pontus', king: 'King Mithridates Eupator', from: -113, to: -91 }, // until his war with Rome
  { key: 'pharnaces2', kingdom: 'the Bosporus', king: 'King Pharnaces', from: -63, to: -49 },
  { key: 'ariarathes4', kingdom: 'Cappadocia', king: 'King Ariarathes', from: -220, to: -164 },
  { key: 'ariarathes5', kingdom: 'Cappadocia', king: 'King Ariarathes Philopator', from: -163, to: -131 },
  { key: 'ariarathes6', kingdom: 'Cappadocia', king: 'King Ariarathes Epiphanes', from: -130, to: -117 },
  { key: 'ariobarzanes1', kingdom: 'Cappadocia', king: 'King Ariobarzanes', from: -95, to: -63 },
  { key: 'ariobarzanes2', kingdom: 'Cappadocia', king: 'King Ariobarzanes Philopator', from: -62, to: -52 },
  { key: 'ariobarzanes3', kingdom: 'Cappadocia', king: 'King Ariobarzanes Eusebes', from: -51, to: -42 },
  { key: 'archelaus', kingdom: 'Cappadocia', king: 'King Archelaus', from: -36, to: 17 },
  { key: 'bocchus1', kingdom: 'Mauretania', king: 'King Bocchus', from: -105, to: -81 },
  { key: 'bogud', kingdom: 'Mauretania', king: 'King Bogud', from: -49, to: -38 },
  { key: 'juba2', kingdom: 'Mauretania', king: 'King Juba', from: -25, to: 23 },
  { key: 'ptolemy_maur', kingdom: 'Mauretania', king: 'King Ptolemy', from: 23, to: 40 },
  { key: 'hyrcanus2', kingdom: 'Judaea', king: 'the High Priest Hyrcanus', from: -63, to: -41 },
  { key: 'herod', kingdom: 'Judaea', king: 'King Herod', from: -40, to: -4 },
  { key: 'deiotarus', kingdom: 'Galatia', king: 'King Deiotarus', from: -63, to: -41 },
  { key: 'amyntas', kingdom: 'Galatia', king: 'King Amyntas', from: -36, to: -25 },
  { key: 'antiochus1c', kingdom: 'Commagene', king: 'King Antiochus', from: -64, to: -38 },
  { key: 'antiochus4c', kingdom: 'Commagene', king: 'King Antiochus', from: 38, to: 72 },
  { key: 'tigranes2', kingdom: 'Armenia', king: 'King Tigranes', from: -66, to: -56 },
  { key: 'tiridates1', kingdom: 'Armenia', king: 'King Tiridates', from: 63, to: 75 },
  { key: 'tiridates3', kingdom: 'Armenia', king: 'King Tiridates', from: 287, to: 330 },
  { key: 'rhescuporis1', kingdom: 'the Bosporus', king: 'King Rhescuporis', from: 68, to: 90 },
  { key: 'sauromates1', kingdom: 'the Bosporus', king: 'King Sauromates', from: 93, to: 123 },
  { key: 'abgar8', kingdom: 'Osrhoene', king: 'King Abgar', from: 177, to: 212 },
  { key: 'pharasmanes1', kingdom: 'Iberia', king: 'King Pharasmanes', from: 1, to: 58 },
  { key: 'pharasmanes2', kingdom: 'Iberia', king: 'King Pharasmanes', from: 116, to: 140 },
  { key: 'ezana', kingdom: 'Aksum', king: 'King Ezana', from: 320, to: 360 },
];
/** The power each kingdom's king rules (data/powers.ts): the court that hears of the House's vote (R458). */
const KINGDOM_POWER: Record<string, string> = {
  Numidia: 'numidia', Egypt: 'ptolemies', Pergamum: 'pergamon', Bithynia: 'bithynia', Pontus: 'pontus', 'the Bosporus': 'bosporus',
  Cappadocia: 'cappadocia', Mauretania: 'mauri', Judaea: 'judaea', Galatia: 'galatians', Commagene: 'commagene', Armenia: 'armenia', Iberia: 'caucasus',
  // Round 508: Albania is a kingdom of its own beside Iberia (no king of it comes before the House in KINGS)
  Albania: 'albania',
};
/** What the House's friendship does at the king's court (R458): his people's attitude to Rome, and his court's regard for
 *  a senator who voted for him or against him. */
export const KING_VOTE = { attitude: 5, forYou: 4, againstYou: -4 } as const;

/** Rome may name this king its friend this year (R458): his kingdom stands, Rome has met it (data/firstContact.ts), and
 *  Rome is neither at war with it nor hostile to it (engine/paxSenatus.ts footingNow). Rome named no king it had not met:
 *  Attalus first dealt with Rome in the Aetolian treaty of 211 BC (Livy 26.24.9), and Ariarathes' Cappadocians fought for
 *  Antiochus at Magnesia before their king made his peace in 188 BC (Livy 37.40.10, 38.39.6). */
function kingMay(s: GameState, k: { kingdom: string }): boolean {
  const pid = KINGDOM_POWER[k.kingdom];
  const def = pid ? POWER_DEFS[pid] : undefined;
  if (!pid || !def) return true;
  if (!powerExists(def, s.year) || s.foreign?.[pid]?.gone || !metRome(s, pid) || atWarWithRome(s, pid)) return false;
  const st = footingNow(s, def);
  return st !== 'war' && st !== 'hostile';
}

/** The client kings whose envoys might come before the House this year: reigning now, not yet named Friend and Ally, and
 *  a king Rome knows and is not fighting (kingMay). (Under the emperors kings are Caesar's business: routineBusiness asks
 *  for none.) */
export const clientKings = (s: GameState): typeof KINGS => KINGS.filter((k) => s.year >= k.from && s.year <= k.to && !s.flags[`amicusRex_${k.key}`] && kingMay(s, k));
/** Every one of these had a temple vowed to him in the Republic. Two were first vowed later than the game's first years: Fortuna Equestris in 180 BC (Livy 40.40.10), Hercules Victor after Corinth (CIL I² 626) (R850). */
const GODS = ['Hercules Victor', 'Mars Gradivus', 'Fortuna Equestris', 'Juno Regina', 'Castor and Pollux', 'Honos et Virtus', 'Concordia', 'Diana'];
/** The colonies of citizens and Latins, each in the years when the House could have been asked for it (Livy 21.25, 32.29,
 *  34.45, 35.40, 37.57, 39.44, 39.55, 40.29, 40.34, 41.13; Velleius 1.15). None is founded where none was (R543). */
const COLONIES: [place: string, from: number, to: number][] = [
  ['Cremona', -218, -218], ['Puteoli', -197, -194], ['Salernum', -197, -194], ['Buxentum', -197, -194], ['Sipontum', -195, -194], ['Vibo', -193, -192], ['Bononia', -190, -189],
  ['Potentia in Picenum', -185, -184], ['Pisaurum', -185, -184], ['Parma', -184, -183], ['Mutina', -184, -183], ['Saturnia', -184, -183], ['Aquileia', -183, -181], ['Graviscae', -182, -181], ['Luna', -178, -177], ['Auximum', -158, -157],
  ['Fabrateria', -125, -124], ['Scolacium', -124, -122], ['Neptunia at Tarentum', -124, -122], ['Junonia at Carthage', -123, -122], ['Narbo Martius', -119, -118], ['Dertona', -118, -110], ['Eporedia', -101, -100],
];
const coloniesOf = (s: GameState): string[] => COLONIES.filter(([, f, t]) => s.year >= f && s.year <= t).map(([p]) => p);

/** A faction's stance toward a man: their standing with him, mapped to -1..1. */
function stanceToward(s: GameState, p: Person): Record<Faction, number> {
  const out = {} as Record<Faction, number>;
  for (const f of FACTIONS) {
    if (p.id === s.playerId) out[f] = clamp(s.player.standing[f] / 60, -0.9, 0.9);
    else out[f] = p.faction === f ? 0.6 : (p.faction === 'optimates' && f === 'populares') || (p.faction === 'populares' && f === 'optimates') ? -0.4 : 0.05;
  }
  return out;
}

function withStance(s: GameState, m: Motion, stance: Record<Faction, number>): Motion {
  m.support = baseSupport(stance, s);
  return m;
}

/** Your command, if it is the Senate's to prorogue or recall: a proconsul's. An emperor's own command, and an imperial
 *  legate's (he holds his province at the emperor's pleasure), are not voted on by the fathers; nor do they renew the
 *  command of a man his legions have hailed emperor. */
export function senateCommand(s: GameState): Command | undefined {
  const cmd = s.player.command;
  if (!cmd || cmd.imperial || s.princepsId === s.playerId || player(s).currentOffice === 'princeps' || s.sflags.purple) return undefined;
  return cmd;
}

/** Ordinary senatorial business: embassies, temples, colonies, censures, commands. */
/** The motion to expel the rhetors comes up only near the real expulsions: the decree against the Greek philosophers
 *  and rhetors of 161 BC, and the censors' edict of 92 BC (Crassus and Ahenobarbus) against the new Latin rhetors. */
export const expulsionAt = (year: number): 'greek' | 'latin' | undefined => (year >= -165 && year <= -155 ? 'greek' : year >= -95 && year <= -90 ? 'latin' : undefined);

/** The weight of the ordinary agenda beside temples, kings, colonies and censures. */
const AGENDA = 7;

function routineBusiness(s: GameState, presiding: Person): void {
  const w = s.world;
  const cmd = senateCommand(s);
  const options: [number, () => Motion | undefined][] = [];
  // The player's own command comes before the House
  if (cmd && cmd.untilYear === s.year && s.month >= 6) {
    options.push([4, () => {
      const m = makeDecreeMotion(s, 'prorogue', presiding, { target: s.playerId, effects: `Your command in ${cmd.province} is extended by a year (to ${yearLabelShort(cmd.untilYear + 1)}).` }, `Prorogue the Command of ${shortName(player(s))}`);
      const st = stanceToward(s, player(s));
      const war = cmd.war ? 0.25 : 0;
      return withStance(s, m, { optimates: st.optimates + war, moderates: st.moderates + war, populares: st.populares + war });
    }]);
  }
  if (cmd) {
    const war = w.wars.find((x) => x.id === cmd.war);
    const hostile = (presiding.opinion ?? 0) < -15 || presiding.faction !== player(s).faction;
    const misrule = s.player.repetundaeRisk > 35 || (war && war.progress < -45);
    if (misrule && hostile) {
      options.push([5, () => {
        const m = makeDecreeMotion(s, 'recall', presiding, { target: s.playerId, effects: 'Your command ends at once and you return to Rome — without a triumph.' }, `Recall ${shortName(player(s))} from ${PROVINCES[cmd.province]?.name ?? 'his province'}`);
        const st = stanceToward(s, player(s));
        return withStance(s, m, { optimates: -st.optimates + 0.2, moderates: -st.moderates + 0.2, populares: -st.populares + 0.2 });
      }]);
    }
  }
  // A losing war: accept terms? Only from a foreign people, and never in a great war before its own end has come
  // (engine/paxSenatus.ts: none for Hannibal while his war burns, none for Sertorius or the slaves)
  const imperial = imperialNames(s); // war and peace, kings, colonies and expulsions are Caesar's business under the emperors
  const losing = imperial ? undefined : termsWar(s);
  if (losing) options.push([3, () => makeDecreeMotion(s, 'peace', presiding, termsParams(s, losing), `Accept Terms from ${losing.name}`)]);
  // one set of games and one censure in twelve months are enough: the House was not always at them (R557)
  const lately = (start: string): boolean => s.senate.history.some((h) => h.title.startsWith(start) && (s.year - h.year) * 12 + s.month - h.month < 12);
  const grave = graveMonth(s); // no kings, temples, censures, colonies or games in the month of a Cannae (R557)
  // Client kings (the one reigning in each kingdom this year), each named Friend and Ally once
  const kings = imperial || grave ? [] : clientKings(s);
  if (kings.length) options.push([2, () => {
    const k = pick(s, kings);
    s.flags[`amicusRex_${k.key}`] = 1;
    const pid = KINGDOM_POWER[k.kingdom];
    const court = pid && POWER_DEFS[pid] ? ` ${cap(POWER_DEFS[pid].people)}' attitude to Rome +${KING_VOTE.attitude}; their regard for you +${KING_VOTE.forYou} if you vote for him, −${Math.abs(KING_VOTE.againstYou)} if against.` : '';
    return makeDecreeMotion(s, 'embassy', presiding, { kingdom: k.kingdom, ...(pid ? { pid } : {}), effects: `Italian allies' discontent −2, military strength +3, treasury +250,000 in royal gifts. Corruption +2: the envoys' gold finds its way into senatorial purses.${court}` }, `Name ${k.king} of ${k.kingdom} Friend and Ally`);
  }]);
  // Temples vowed by triumphant generals (under the emperors, only the Princeps builds them)
  // (no temple and no censure is made up for a man of history while the game keeps to it: engine/historyLock.ts)
  const generals = imperialNames(s) || grave ? [] : freeMen(s, Object.values(s.people)).filter((p) => p.alive && p.id !== s.playerId && p.gender === 'm' && p.senator && (p.offices.some((o) => o.office === 'consul' || o.office === 'praetor')) && s.year - (p.offices[p.offices.length - 1]?.year ?? -9999) <= 4);
  if (generals.length) options.push([2, () => {
    const g = pick(s, generals);
    const drawn = pick(s, GODS), god = drawn === 'Fortuna Equestris' && s.year < -180 ? 'Fortuna Primigenia' : drawn === 'Hercules Victor' && s.year < -146 ? 'Hercules of the Great Circus' : drawn;
    const m = makeDecreeMotion(s, 'temple', presiding, { general: g.id, effects: `Treasury −500,000; stability +2; ${shortName(g)} gains dignitas (+20).` }, `Build ${shortName(g)}'s Temple of ${god}`);
    const st = stanceToward(s, g);
    return withStance(s, m, { optimates: 0.3 + st.optimates * 0.4, moderates: 0.35 + st.moderates * 0.3, populares: 0.1 + st.populares * 0.4 });
  }]);
  // Censure of a former governor
  // (never Caesar or his house: the Senate does not censure the man whose name is on its coins)
  const caesarHouse = s.princepsId ? s.people[s.princepsId]?.familyId : undefined;
  const exGovernors = freeMen(s, Object.values(s.people)).filter((p) => p.alive && !p.exiled && p.id !== s.playerId && p.gender === 'm' && p.id !== s.princepsId && (!caesarHouse || p.familyId !== caesarHouse) && !p.offices.some((o) => o.office === 'princeps') && p.offices.some((o) => (o.office === 'praetor' || o.office === 'consul') && s.year - o.year <= 6 && s.year - o.year >= 1));
  if (exGovernors.length && !grave && !lately('Censure ') && w.corruption > 15 && s.year < 284) options.push([2.5, () => {
    const t = pick(s, exGovernors);
    const fam = s.families[t.familyId];
    const m = makeDecreeMotion(s, 'censure', presiding, { target: t.id, effects: `Corruption −4; ${shortName(t)} is disgraced (−80 dignitas) and may flee into exile. The ${gentes(fam.nomen)} will remember how you voted.` }, `Censure ${shortName(t)} for Misgovernment`);
    const st = stanceToward(s, t);
    return withStance(s, m, { optimates: -st.optimates * 0.6 + 0.1, moderates: -st.moderates * 0.6 + 0.15, populares: -st.populares * 0.6 + 0.1 });
  }]);
  // Colonies when the city is crowded and angry
  // (on history's rails only those founded this year, each once, and the House does not throw them out: data/historyLock.ts)
  const real = coloniesNow(s), places = real ?? coloniesOf(s);
  if (!imperial && !grave && places.length && (real || w.plebUnrest > 35) && w.treasury > 1_000_000) options.push([2, () => {
    const place = pick(s, places);
    const m = makeDecreeMotion(s, 'colony', presiding, { place, effects: 'Plebeian unrest −6; allies’ discontent −2; treasury −600,000.' }, `Found a Colony at ${place}`);
    return real ? withStance(s, m, { optimates: 0.8, moderates: 0.8, populares: 0.8 }) : m;
  }]);
  // Moral panics
  const expulsion = expulsionAt(s.year);
  if (!imperial && !grave && expulsion && (s.flags.lastExpulsion ?? -9999) < s.year - 25) options.push([0.6, () => makeDecreeMotion(s, 'expel_greeks', presiding, { effects: 'Stability +1. Cultured men resent it: standing with the Silent Benches suffers for those who vote for it.', ...(expulsion === 'latin' ? { latin: 1 } : {}) }, expulsion === 'latin' ? 'Close the Schools of the Latin Rhetors' : undefined)]);
  // The business of the age and of the year (engine/curiaDay.ts, R543): most of what the House did. Games when there is none.
  options.push([AGENDA, () => {
    const b = nextMatter(s);
    if (b) return makeDecreeMotion(s, b.id, presiding, b.params, b.title);
    if (grave || lately('Votive Games') || lately('Games for the Emperors')) return undefined;
    // the treasury paid for nothing vowed to the gods after 382 (R709)
    if (ritesUnpaid(s)) return makeDecreeMotion(s, 'games', presiding, { god: 'the emperors\' health', effects: 'Treasury −300,000; plebeian unrest −4.' }, 'Games for the Emperors\' Health');
    const god = pick(s, GODS);
    return makeDecreeMotion(s, 'games', presiding, { god, effects: 'Treasury −300,000; plebeian unrest −4.' }, `Votive Games for ${god}`);
  }]);

  const total = options.reduce((a, [wt]) => a + wt, 0);
  let r = rand(s) * total;
  for (const [wt, make] of options) {
    r -= wt;
    if (r <= 0) {
      const m = make();
      // the House does not take up again what it decided within the last three years
      if (m && !s.senate.history.some((h) => h.title === m.title && s.year - h.year < 3)) s.senate.motion = m;
      return;
    }
  }
}

function yearLabelShort(y: number): string {
  return y < 0 ? `${-y} BC` : `AD ${y}`;
}

/** Pick what comes before the Senate this month, open the debate, and let creditors call in favours. */
export function scheduleMotion(s: GameState): void {
  imperiumConferred(s);
  const had = s.senate.motion;
  scheduleMotionInner(s);
  const m = s.senate.motion;
  if (m && m !== had) {
    if (!m.debate) openDebate(s, m);
    callInFavour(s, m);
  }
}

/** Laws history carries on a date of its own (engine/arcGracchi.ts, arcGaius.ts, republicBeats.ts), as [year, month]:
 *  no senator moves one in the year and a half before, so the House does not vote down what history is about to grant. */
export const HISTORY_LAWS: Record<string, [number, number]> = {
  lex_agraria: [-133, 3],
  lex_frumentaria: [-123, 7],
  lex_civitate: [-90, 10],
  lex_cornelia_magistratibus: [-81, 2],
  lex_tribunicia_limit: [-81, 2],
};
/** ... and the land law again, as Caesar carried it in 59 BC (engine/onTheDay.ts). */
const CAESAR_LAND: [number, number] = [-59, 2];
/** History is about to carry this law: within 18 months, and not yet in force. */
export function historyCarriesSoon(s: GameState, id: string): boolean {
  const h = id === 'lex_agraria' && s.year > -133 ? CAESAR_LAND : HISTORY_LAWS[id];
  if (!h || lawEnacted(s, id) || s.flags[`repealed_${id}`]) return false;
  const months = (h[0] - s.year - (h[0] > 0 && s.year < 0 ? 1 : 0)) * 12 + h[1] - s.month;
  return months >= 0 && months <= 18;
}

/** How Rome confirms a new emperor. The people's law is known for Vespasian (ILS 244) and was still named by Gaius (1.5) and Ulpian
 *  (Digest 1.4.1) under the Severans; Maximinus in 235 was the first the army made alone (Eutropius 9.1); the Senate's decree went on to
 *  Probus (Historia Augusta, Probus 11-12), and after him Carus only wrote to say that he was emperor (Aurelius Victor 37.5). From then on the Senate is told, and shouts
 *  its good wishes (the acclamations of the Theodosian Code, Gesta Senatus 5). R556. */
export function powersLine(name: string, year: number): string {
  if (year < 235) return `The Senate votes ${name} all the powers held by the principes before him, by one decree, and the people make it law. No one speaks against it.`;
  if (year < 282) return `The Senate votes ${name} all the powers held by the emperors before him, by one decree. The soldiers have hailed him already, and no one speaks against it.`;
  return `${name} is emperor now, and the Senate has been told. It has shouted its good wishes, the usual number of times, and a clerk has counted them.`;
}

/** Under the emperors each new Princeps is voted the powers of those before him by the Senate's decree and a law (the
 *  bronze lex de imperio Vespasiani, ILS 244; Tacitus, Histories 4.3): a formality, never refused, and no senator moves it
 *  as a bill of his own. Recorded once per reign; the first reign of a game is already in force. */
function imperiumConferred(s: GameState): void {
  if (s.era !== 'principate' || !s.princepsId || s.year < -27) return;
  const pr = s.people[s.princepsId];
  if (!pr?.alive || s.sflags.senate_imperio === pr.id) return;
  const first = s.sflags.senate_imperio === undefined;
  s.sflags.senate_imperio = pr.id;
  if (!lawEnacted(s, 'lex_de_imperio')) {
    s.laws.push({ id: 'lex_de_imperio', enactedYear: s.year, proposerId: '' });
    if (!first) applyWorldDeltas(s, LAWS.lex_de_imperio.onEnact);
  }
  if (!first && s.sflags.toldPrinceps !== pr.id) log(s, powersLine(shortName(pr), s.year), 'politics');
}

// ————— The debate: named senators speak in order of seniority —————
export function seniority(s: GameState, p: Person): number {
  let v = rankOf(s, p) * 1000 + p.dignitas;
  if (s.senate.princepsSenatus === p.id) v += 100_000;
  return v;
}

export function openDebate(s: GameState, m: Motion): void {
  const st = motionStance(m);
  const speakers: Person[] = [];
  const known = dayVoices(s, m); // the men history gives the words to (data/curiaYears.ts)
  const proposer = s.people[m.proposerId];
  if (proposer && proposer.id !== s.playerId) speakers.push(proposer);
  const his = honosOf(s), foe = his?.motion === m.id ? his.foe : undefined; // the man who goes round against the motion does not speak for it
  for (const k of known) if (!speakers.includes(k.p)) speakers.push(k.p);
  const seniors = Object.values(s.people)
    .filter((p) => p.alive && p.senator && !p.exiled && p.id !== s.playerId && p.id !== m.proposerId && p.gender === 'm' && !speakers.includes(p) && !(known.length && (p.id === s.princepsId || p.hist === 'caesar')) && inRomeNow(s, p))
    .sort((a, b) => seniority(s, b) - seniority(s, a))
    .slice(0, 8);
  // three of the most senior men rise to give their sententiae
  for (const p of seniors) {
    if (speakers.length >= 4) break;
    if (speakers.length && rand(s) < 0.35) continue;
    speakers.push(p);
  }
  seatHouse(s, m);
  const debate: NonNullable<Motion['debate']> = [];
  m.debate = debate; // each man hears those before him: the lines said already are not said again
  for (const p of inOrder(s, m, speakers)) {
    const own = known.find((k) => k.p === p);
    const lean = own ? (own.stance === 'for' ? 1 : -1) : p.id === m.proposerId ? 1 : p.id === foe ? -1 : st[p.faction] + gauss(s) * 0.35;
    const stance: 'for' | 'against' = lean >= 0 ? 'for' : 'against';
    const power = 0.012 + stat(p, 'oratory') * 0.0025;
    const dir = stance === 'for' ? 1 : -1;
    let moved = 0;
    for (const f of FACTIONS) {
      const w = f === p.faction ? 1 : f === 'moderates' || p.faction === 'moderates' ? 0.5 : 0.2;
      const before = m.support[f];
      m.support[f] = clamp(m.support[f] + dir * power * w, 0.01, 0.99);
      moved += (m.support[f] - before) * s.senate.seats[f];
    }
    debate.push({ speakerId: p.id, stance, ...sayOpinion(s, m, p, stance, lean, debate), ...(own ? { line: own.line, hedge: undefined } : {}), moved: headsHere(s, m, moved) });
  }
}

// ————— Faction leadership —————
/** How strong a claim a man has to lead a bloc. */
export function leaderScore(s: GameState, p: Person, f: Faction): number {
  if (p.id === s.playerId) {
    const st = s.player.standing[f];
    // one man leads one bloc, the one that thinks most of him, and only from a seat in the House
    if (!p.senator || p.exiled || st < 60 || rankOf(s, p) < 3 || FACTIONS.find((x) => s.player.standing[x] === Math.max(...FACTIONS.map((y) => s.player.standing[y]))) !== f) return -1;
    return p.dignitas + rankOf(s, p) * 150 + st * 6;
  }
  if (p.faction !== f || !p.senator || p.exiled || !p.alive) return -1;
  return p.dignitas + rankOf(s, p) * 150 + 250;
}

export function factionLeader(s: GameState, f: Faction): Person | undefined {
  let best: Person | undefined;
  let bs = 0;
  for (const p of Object.values(s.people)) {
    if (p.gender !== 'm' || !p.alive || (!p.senator && p.id !== s.playerId)) continue;
    // an emperor, reigning or retired, does not lead a bloc in the Senate
    if (p.id !== s.playerId && (p.id === s.princepsId || p.offices.some((o) => o.office === 'princeps'))) continue;
    const sc = leaderScore(s, p, f);
    if (sc > bs) {
      bs = sc;
      best = p;
    }
  }
  return best;
}

export function playerLeads(s: GameState): Faction | undefined {
  return FACTIONS.find((f) => factionLeader(s, f)?.id === s.playerId);
}

/** Monthly: notice when the player takes or loses the leadership of a bloc. */
export function leadershipMonthly(s: GameState): void {
  const f = playerLeads(s);
  const was = s.sflags.leaderOf as Faction | undefined;
  if (f) s.player.influence += 2;
  if (f) delete s.flags.leadGone;
  if (f && f !== was) {
    s.sflags.leaderOf = f;
    // the scene plays the first time you take a bloc; later the lead changes hands with a line in the log
    const key = `ledOnce_${f}`;
    if (!s.flags[key]) { s.flags[key] = 1; s.pending.push({ eventId: 'faction_leader', ctx: { f } }); }
    else log(s, `The ${factionName(s, f)} look to you again. Your vote swings theirs.`, 'good');
  } else if (!f && was && !s.flags.leadGone) s.flags.leadGone = 1; // one month behind by a hair is no news: he may have it again before the page is turned (R835)
  else if (!f && was) {
    delete s.flags.leadGone;
    delete s.sflags.leaderOf;
    log(s, `Another man now leads the ${factionName(s, was)}. Your word no longer moves the bloc.`, 'bad');
  }
}

/** Votes a bloc leader can swing by giving the lead. */
export function whipVotes(s: GameState): number {
  const f = playerLeads(s);
  return f ? Math.round(s.senate.seats[f] * 0.12) : 0;
}

// ————— Vote trading —————
export function bargainPartners(s: GameState): Person[] {
  const m = s.senate.motion;
  if (!m) return [];
  return Object.values(s.people)
    .filter((p) => p.alive && p.senator && !p.exiled && p.id !== s.playerId && p.gender === 'm' && p.id !== m.proposerId && rankOf(s, p) >= 3)
    .sort((a, b) => seniority(s, b) - seniority(s, a))
    .slice(0, 8);
}

export function bargainChance(s: GameState, p: Person): number {
  if (s.player.favours.some((f) => f.personId === p.id && f.dir === 'due')) return 1;
  const pc = player(s);
  return clamp(0.3 + (p.opinion ?? 0) / 150 + stat(pc, 'intrigue') * 0.02 + (rankOf(s, pc) - rankOf(s, p)) * 0.05 - s.player.favours.filter((f) => f.dir === 'owed').length * 0.08, 0.05, 0.95);
}

/** Votes a senior man brings with him: his own clients on the benches. */
export function bargainVotes(s: GameState, p: Person): number {
  return Math.round(6 + rankOf(s, p) * 2 + Math.min(10, p.dignitas / 100));
}

export function bargain(s: GameState, personId: string, stance: 'for' | 'against'): string {
  const m = s.senate.motion!;
  const p = s.people[personId];
  m.bargained = true;
  s.player.actionsLeft--;
  const due = s.player.favours.find((f) => f.personId === p.id && f.dir === 'due');
  if (!due && rand(s) >= bargainChance(s, p)) {
    addOpinion(p, -5, 'You tried to buy his vote');
    return `${shortName(p)} hears you out, smiles, and declines. "I have my own obligations."`;
  }
  const votes = bargainVotes(s, p);
  const f = p.faction;
  const delta = (votes / Math.max(1, s.senate.seats[f])) * (stance === 'for' ? 1 : -1);
  m.support[f] = clamp(m.support[f] + delta, 0.01, 0.99);
  m.playerStance = stance;
  if (due) {
    s.player.favours = s.player.favours.filter((x) => x !== due);
    addOpinion(p, 5, 'He repaid your favour');
    return `${shortName(p)} remembers what you did for him (${due.reason}). He and his friends — about ${votes} votes — will vote ${stance === 'for' ? 'aye' : 'nay'}. The debt is paid.`;
  }
  s.player.favours.push({ personId: p.id, dir: 'owed', year: s.year, reason: `his vote on "${m.title}"` });
  addOpinion(p, 5, 'A bargain in the Curia');
  return `A handshake behind a column of the Curia. ${shortName(p)} will bring about ${votes} votes to your side. In return, you owe him a vote — and he will name the day.`;
}

function callInFavour(s: GameState, m: Motion): void {
  const owed = s.player.favours.filter((f) => f.dir === 'owed' && s.people[f.personId]?.alive);
  if (!owed.length || !player(s).senator) return;
  // a creditor calls in his debt when he cares about the motion
  const st = motionStance(m);
  for (const f of owed) {
    const p = s.people[f.personId];
    const care = p.id === m.proposerId ? 1 : Math.abs(st[p.faction]);
    if (care > 0.45 && rand(s) < 0.5) {
      const want: 'for' | 'against' = p.id === m.proposerId || st[p.faction] > 0 ? 'for' : 'against';
      s.pending.push({ eventId: 'favour_called', ctx: { person: p.id, want, motion: m.id } });
      return;
    }
  }
}

/** At the division: a bound vote honoured or betrayed. */
function settleBoundVote(s: GameState, m: Motion, vote: 'for' | 'against' | 'abstain'): void {
  if (s.sflags.boundMotion !== m.id) return;
  const p = s.people[s.sflags.boundTo];
  const want = s.sflags.boundVote;
  delete s.sflags.boundMotion;
  delete s.sflags.boundTo;
  delete s.sflags.boundVote;
  if (!p) return;
  if (vote === want) {
    addOpinion(p, 10, 'You kept your word in the Senate');
    log(s, `You kept your word to ${shortName(p)}. The debt between you is settled.`, 'politics');
  } else {
    addOpinion(p, -40, 'You broke your word to him');
    addRelation(s, p.familyId, -15);
    player(s).dignitas = Math.max(0, player(s).dignitas - 15);
    log(s, `You broke your word to ${shortName(p)}. All Rome hears that your promises are worthless. (−15 Dignitas)`, 'bad');
  }
}

function scheduleMotionInner(s: GameState): void {
  if (s.senate.motion) return;
  if (s.era === 'civil_war') return;
  const consuls = currentOfficeHolders(s, 'consul').filter((p) => p.alive);
  const npcConsuls = consuls.filter((p) => p.id !== s.playerId);
  // a consul in his province moves nothing: his colleague does, or a praetor who is in Rome
  const here = npcConsuls.filter((p) => inRomeNow(s, p)), stand = here.length ? here : npcConsuls.length ? currentOfficeHolders(s, 'praetor').filter((p) => p.alive && p.id !== s.playerId && inRomeNow(s, p)) : [];
  const presiding = stand.length ? pick(s, stand) : npcConsuls.length ? pick(s, npcConsuls) : undefined;
  const w = s.world;
  if (!presiding) return; // player presides: they set the agenda via action
  // Pending triumph petition
  if (s.flags.triumphPetition) {
    const gen = s.people[s.sflags.triumphPetitionId ?? ''] as Person | undefined;
    delete s.flags.triumphPetition;
    if (gen && !gen.exiled) {
      s.senate.motion = makeDecreeMotion(s, 'triumph', presiding, { general: gen.id }, `Grant a Triumph to ${shortName(gen)}`);
      if (gen.id === s.playerId) s.senate.motion.support.moderates += 0.1;
      return;
    }
  }
  // what the House is known to have had before it this month comes first, and small things wait in a month of great ones
  const day = dayMatter(s), grave = graveMonth(s);
  if (day) {
    // the man it is about does not move it, nor one who is known to have spoken against it
    const m = makeDecreeMotion(s, day.id, presiding, day.params, day.title), against = dayVoices(s, m).filter((v) => v.stance === 'against').map((v) => v.p.id);
    const fit = (p: Person) => p.id !== s.playerId && p.hist !== 'caesar' && p.id !== s.princepsId && !against.includes(p.id);
    const by = [presiding, ...currentOfficeHolders(s, 'consul'), ...currentOfficeHolders(s, 'praetor')].find(fit);
    if (by) m.proposerId = by.id;
    s.senate.motion = m;
    return;
  }
  // under the emperors Caesar raises and pays the legions, his prefect buys the grain, and no consul arms the Senate against the people;
  // from Diocletian (AD 284) the Senate is the council of a city and passes no laws at all (they are the emperor's constitutions)
  const imperial = imperialNames(s);
  const late = s.year >= 284;
  const war = imperial ? undefined : w.wars.find((x) => x.severity >= 2 && x.progress < 0);
  if (war && w.treasury > 1_500_000 && chance(s, 0.6)) {
    s.senate.motion = makeDecreeMotion(s, 'raise_legions', presiding, { war: war.id }, `Raise Legions for the war against ${war.name}`);
    return;
  }
  if (!imperial && w.grain < 30 && chance(s, 0.7)) {
    s.senate.motion = makeDecreeMotion(s, 'buy_grain', presiding);
    return;
  }
  if (!imperial && w.plebUnrest > 82 && w.stability < 35 && presiding.faction !== 'populares' && chance(s, 0.4)) {
    s.senate.motion = makeDecreeMotion(s, 'scu', presiding);
    return;
  }
  // A law from the presiding consul (or occasionally a praetor/tribune)
  // Most months bring routine business; great reforms are rare.
  const pace = late || grave ? 0 : s.era === 'crisis' ? 0.4 : 0.28;
  if (!chance(s, pace)) {
    if (chance(s, 0.45)) routineBusiness(s, presiding);
    return;
  }
  const proposers = [presiding, ...currentOfficeHolders(s, 'praetor'), ...currentOfficeHolders(s, 'tribune_plebs')].filter((p) => p.id !== s.playerId && (p === presiding || inRomeNow(s, p)));
  const prop = chance(s, 0.6) ? presiding : pick(s, proposers);
  const isTribune = prop.currentOffice === 'tribune_plebs';
  if (isTribune && lawEnacted(s, 'lex_tribunicia_limit')) return;
  // candidate laws: ones the proposer's faction likes
  // (the powers of the Princeps are voted on his accession, never moved as a senator's bill: imperiumConferred)
  const his = honosOf(s);
  const options = Object.values(LAWS).filter((l) => lawAvailable(s, l.id).ok && l.stance[prop.faction] > 0.25 && l.id !== 'lex_de_imperio' && !historyCarriesSoon(s, l.id) && diceMayMove(s, l.id) && !(his?.phase === 'count' && his.bill === `l:${l.id}`) // nor the one the player has before the tribes (R810)
    && !s.senate.history.some((h) => !h.passed && h.title.startsWith(l.name) && (s.year - h.year) * 12 + s.month - h.month < 12)); // nor one thrown out within the year (R854)
  const repeals = s.laws.filter((x) => repealable(x.id, s.year, imperialNames(s)) && LAWS[x.id].stance[prop.faction] < -0.6 && diceMayMove(s, x.id));
  if (repeals.length && chance(s, 0.2)) {
    const r = pick(s, repeals);
    s.senate.motion = makeLawMotion(s, r.id, prop, 'repeal');
    return;
  }
  if (!options.length) { if (chance(s, 0.45)) routineBusiness(s, presiding); return; } // a law history dates is not the dice's to move (R541)
  const weights = options.map((l) => l.stance[prop.faction] + (l.id === 'lex_frumentaria' && w.grain < 45 ? 0.6 : 0) + (l.id === 'lex_agraria' && w.plebUnrest > 55 ? 0.5 : 0) + (l.id === 'lex_civitate' && w.alliesDiscontent > 65 ? 0.6 : 0));
  let total = weights.reduce((a, b) => a + b, 0);
  let r = rand(s) * total;
  let law = options[0];
  for (let i = 0; i < options.length; i++) {
    r -= weights[i];
    if (r <= 0) {
      law = options[i];
      break;
    }
  }
  s.senate.motion = makeLawMotion(s, law.id, prop, 'law', isTribune && prop.faction === 'populares' && !imperialNames(s) ? 'tribal' : 'senate');
}

export type Argument = 'tradition' | 'people' | 'pragmatism' | 'invective';
export const ARGUMENTS: Record<Argument, { name: string; desc: string; weights: Record<Faction, number>; stat: 'oratory' | 'intrigue' }> = {
  tradition: { name: 'Appeal to the mos maiorum', desc: 'Invoke the ways of the ancestors. Moves the Optimates.', weights: { optimates: 1, moderates: 0.45, populares: 0.1 }, stat: 'oratory' },
  people: { name: 'Appeal to the welfare of the people', desc: 'Speak for the plebs and the soldiers. Moves the Populares.', weights: { optimates: 0.1, moderates: 0.45, populares: 1 }, stat: 'oratory' },
  pragmatism: { name: 'Argue from necessity', desc: 'The treasury, the grain, the frontiers. Moves the Silent Benches.', weights: { optimates: 0.35, moderates: 1, populares: 0.35 }, stat: 'oratory' },
  invective: { name: 'Savage the opposing side', desc: 'Ridicule and accusation. Uses Intrigue as well as Oratory; sways everyone a little — and makes enemies.', weights: { optimates: 0.55, moderates: 0.55, populares: 0.55 }, stat: 'intrigue' },
};

/** Chance that a speech lands well. Shown to the player before speaking. */
export function speechChance(s: GameState, arg: Argument, stance: 'for' | 'against' = 'for'): number {
  const pc = player(s);
  const skill = arg === 'invective' && !studied(s, 'philosophy_academy') ? (stat(pc, 'oratory') + stat(pc, 'intrigue')) / 2 : stat(pc, 'oratory');
  const seniority = rankOf(s, pc) * 4; // senior men speak earlier and carry more weight
  const base = 0.25 + skill * 0.035 + seniority / 100 + (pc.traits.includes('famed_orator') ? 0.08 : 0) + speechBonus(s);
  // the mood of the House: persuading men who already lean your way is easy; turning them is hard
  let mood = 0;
  const m = s.senate.motion;
  if (m) {
    const w = ARGUMENTS[arg].weights;
    let tot = 0;
    for (const f of FACTIONS) {
      const lean = stance === 'for' ? m.support[f] : 1 - m.support[f];
      mood += (lean - 0.5) * w[f];
      tot += w[f];
    }
    mood = (mood / tot) * 0.5;
  }
  return clamp(base + mood - (s.player.stress > 70 ? 0.1 : 0), 0.08, 0.92);
}

export interface SpeechResult {
  text: string;
  shift: Record<Faction, number>;
  quality: 'triumph' | 'success' | 'mixed' | 'failure';
}

export function speak(s: GameState, stance: 'for' | 'against', arg: Argument): SpeechResult {
  const m = s.senate.motion!;
  const pc = player(s);
  const p = speechChance(s, arg, stance);
  const roll = rand(s);
  let quality: SpeechResult['quality'];
  let power: number;
  if (roll < p * 0.3) {
    quality = 'triumph';
    power = 0.17;
  } else if (roll < p) {
    quality = 'success';
    power = 0.1;
  } else if (roll < p + (1 - p) * 0.5) {
    quality = 'mixed';
    power = 0.03;
  } else {
    quality = 'failure';
    power = -0.03;
  }
  const dir = stance === 'for' ? 1 : -1;
  const shift = {} as Record<Faction, number>;
  for (const f of FACTIONS) {
    const d = dir * power * ARGUMENTS[arg].weights[f];
    m.support[f] = clamp(m.support[f] + d, 0.01, 0.99);
    shift[f] = d;
  }
  m.playerSpoke = true;
  m.playerStance = stance;
  m.argument = arg;
  // an opponent may rise to answer you at once (engine/altercatio.ts stages the exchange)
  if (chance(s, 0.4) && (m.clash ?? 0) < 2 && !s.pending.some((e) => e.eventId === 'altercatio')) {
    const o = opponentFor(s, stance, motionStance(m), m.proposerId);
    if (o) {
      const style = styleFor(s), line = Math.floor(rand(s) * 3);
      m.clash = (m.clash ?? 0) + 1;
      // a point of fact is about the matter in hand
      const said = style === 'fact' ? lineFor(s, m, sideOf(stance === 'for' ? 'against' : 'for')) : '';
      s.pending.push({ eventId: 'altercatio', ctx: { oid: o.id, style, stance, line, ...(said ? { said } : {}) } });
    }
  }
  // Standing: speaking aligns you with whoever wanted that outcome
  const st = motionStance(m);
  for (const f of FACTIONS) addStanding(s, f, Math.round(dir * st[f] * (quality === 'triumph' ? 6 : 4)));
  if (arg === 'invective') {
    const prop = s.people[m.proposerId];
    if (prop && prop.id !== pc.id && stance === 'against') {
      addOpinion(prop, -20, 'You attacked his motion in the Senate');
      breach(s, prop.id, 'you savaged him in the Senate');
      addRelation(s, prop.familyId, -8);
    }
  }
  if (quality === 'triumph') {
    pc.dignitas += 6;
    s.player.influence += 4;
  } else if (quality === 'success') {
    pc.dignitas += 3;
    s.player.influence += 2;
  } else if (quality === 'failure') {
    pc.dignitas = Math.max(0, pc.dignitas - 2);
  }
  const texts: Record<SpeechResult['quality'], string> = {
    triumph: 'The Curia falls silent as you speak; when you finish, the benches roar. Men will quote this speech for years.',
    success: 'Your speech is well received. Heads nod along the benches.',
    mixed: 'You make your case competently, but few minds seem changed.',
    failure: 'You stumble. Someone laughs. Your argument does more harm than good.',
  };
  const words = lineFor(s, m, sideOf(stance));
  return { text: words ? `"${words}" ${texts[quality]}` : texts[quality], shift, quality };
}

export function motionStance(m: Motion): Record<Faction, number> {
  if (m.kind === 'decree') return DECREES[m.decreeId!].stance;
  const l = LAWS[m.lawId!];
  if (m.kind === 'repeal') return { optimates: -l.stance.optimates, populares: -l.stance.populares, moderates: -l.stance.moderates };
  const out = { ...l.stance };
  for (const c of m.clauses ?? []) for (const f of FACTIONS) out[f] = clamp(out[f] + (CLAUSES[c].stance[f] ?? 0), -1, 1);
  return out;
}

/** The people's view of a bill, clauses included (for the assembly vote). */
export function motionPlebs(m: Motion): number {
  if (!m.lawId) return 0;
  const base = LAWS[m.lawId].plebs + (m.clauses ?? []).reduce((a, c) => a + (CLAUSES[c].plebs ?? 0), 0);
  return m.kind === 'repeal' ? -LAWS[m.lawId].plebs : clamp(base, -1, 1);
}

/** The proposer writes a clause into his bill: the factions re-weigh it at once. */
export function amendMotion(s: GameState, clauseId: string): string {
  const m = s.senate.motion!;
  const c = CLAUSES[clauseId];
  m.clauses = [...(m.clauses ?? []), clauseId];
  const moved: string[] = [];
  for (const f of FACTIONS) {
    const d = (c.stance[f] ?? 0) * 0.42;
    if (!d) continue;
    m.support[f] = clamp(m.support[f] + d, 0.01, 0.99);
    moved.push(`${factionName(s, f)} ${d > 0 ? '+' : '−'}${Math.abs(headsHere(s, m, d * s.senate.seats[f]))} votes`);
  }
  return `You add a clause: ${c.name}. ${moved.join(', ')}${c.plebs ? `; the people ${c.plebs > 0 ? 'like' : 'dislike'} it` : ''}.`;
}

/** The tribes decide it, and not the House: the chance that they carry it. Undefined for a motion of the House. */
export function tribesChance(s: GameState, m: Motion): number | undefined {
  if (m.route !== 'tribal' || imperialNames(s)) return undefined;
  // (the tribes a man in his first office has gone round and counted: engine/honos.ts, R716)
  return m.params?.canvass !== undefined ? Number(m.params.canvass) / 100 : peopleChance(s, m);
}
const peopleChance = (s: GameState, m: Motion): number => clamp(0.55 + motionPlebs(m) * 0.4 + (m.proposerId === s.playerId ? (s.player.popularity - 40) / 200 : 0), 0.03, 0.97);

export const LOBBY_COST = 12;

export function lobby(s: GameState, f: Faction, stance: 'for' | 'against'): string {
  const m = s.senate.motion!;
  s.player.influence -= LOBBY_COST;
  const pc = player(s);
  const eff = 0.05 + stat(pc, 'intrigue') * 0.004 + Math.max(0, s.player.standing[f]) / 1500;
  m.support[f] = clamp(m.support[f] + (stance === 'for' ? eff : -eff), 0.01, 0.99);
  m.playerLobbied++;
  addStanding(s, f, 1);
  return `You call in favours among the ${factionName(s, f)}. Roughly ${headsHere(s, m, eff * s.senate.seats[f])} senators reconsider.`;
}

export function projectedVotes(s: GameState, m: Motion, vote?: 'for' | 'against' | 'abstain'): [number, number] {
  let yes = 0;
  let total = 0;
  for (const f of FACTIONS) {
    yes += s.senate.seats[f] * m.support[f];
    total += s.senate.seats[f];
  }
  // senators in the player's debt vote as their creditor does
  const dir = vote && vote !== 'abstain' ? vote : m.playerStance ?? (m.proposerId === s.playerId ? 'for' : undefined);
  const debtors = debtorSenators(s);
  if (dir && debtors) {
    const share = yes / total;
    yes += dir === 'for' ? debtors * (1 - share) : -debtors * share;
  }
  // kinsmen by marriage vote with the family
  const kin = kinSenators(s).length;
  if (dir && kin) {
    const share = yes / total;
    yes += dir === 'for' ? kin * (1 - share) : -kin * share;
  }
  // senators bound to you by friendship or a favour owed (engine/bonds.ts)
  const bound = boundSenators(s, m.proposerId).length; // a proposer does not follow you against his own motion
  if (dir && bound) {
    const share = yes / total;
    yes += dir === 'for' ? bound * (1 - share) : -bound * share;
  }
  // your following walks across the floor with you (engine/following.ts)
  const fol = followers(s).filter((p) => p.senator && p.id !== m.proposerId && !bonded(s, p.id)).length;
  if (dir && fol) {
    const share = yes / total;
    yes += dir === 'for' ? fol * (1 - share) : -fol * share;
  }
  // a bloc leader's lead is followed by his faction
  const led = playerLeads(s);
  if (dir && led) {
    const sup = m.support[led];
    const swing = s.senate.seats[led] * 0.12;
    yes += dir === 'for' ? swing * (1 - sup) : -swing * sup;
  }
  return [Math.round(yes), Math.round(total - yes)];
}

export function canVeto(s: GameState): boolean {
  const pc = player(s);
  return pc.currentOffice === 'tribune_plebs' && !lawEnacted(s, 'lex_tribunicia_limit');
}

export function veto(s: GameState): string {
  const m = s.senate.motion!;
  m.vetoed = true;
  const st = motionStance(m);
  for (const f of FACTIONS) addStanding(s, f, Math.round(-st[f] * 12));
  const plebs = m.lawId ? LAWS[m.lawId].plebs * (m.kind === 'repeal' ? -1 : 1) : m.decreeId === 'scu' ? -1 : 0;
  s.player.popularity = clamp(s.player.popularity - plebs * 10, 0, 100);
  const prop = s.people[m.proposerId];
  if (prop) addOpinion(prop, -25, 'You vetoed his motion');
  player(s).dignitas += 3;
  return `"Veto!" The word rings through the Curia. As tribune of the plebs your interdiction cannot be overridden — the motion dies.`;
}

export function filibusterChance(s: GameState): number {
  const pc = player(s);
  return clamp(0.15 + stat(pc, 'oratory') * 0.03 + rankOf(s, pc) * 0.04, 0.05, 0.9);
}

/** Talk until sunset so the vote cannot be taken. */
export function filibuster(s: GameState): { ok: boolean; text: string } {
  const m = s.senate.motion!;
  const ok = chance(s, filibusterChance(s));
  const st = motionStance(m);
  if (ok) {
    m.vetoed = true;
    for (const f of FACTIONS) addStanding(s, f, Math.round(-st[f] * 8));
    player(s).dignitas += 2;
    return { ok, text: 'You speak through the afternoon — on the ancestors, on Carthage, on the price of fish — until the sun sets and no vote may be taken. The motion lapses.' };
  }
  for (const f of FACTIONS) m.support[f] = clamp(m.support[f] + 0.04, 0, 1);
  return { ok, text: 'The presiding magistrate cuts you off. The house is irritated by the attempt, and support for the motion hardens.' };
}

/** Set by engine/discessio.ts, which needs the table of events and may not be imported here. */
export const DIVISION: { seen?: (s: GameState, m: Motion, vote: 'for' | 'against' | 'abstain', yes: number, no: number, carried: boolean) => void } = {};
/** The vote at the end of the month. Returns whether it passed. */
export function resolveMotion(s: GameState, playerVote: 'for' | 'against' | 'abstain' = 'abstain'): boolean {
  const m = s.senate.motion;
  if (!m) return false;
  s.senate.motion = undefined;
  const pc = player(s);
  if (playerVote !== 'abstain' || m.playerSpoke || m.proposerId === pc.id) s.flags.curiaAt = s.stats.monthsPlayed; // seen in the Curia (engine/senatusMunus.ts)
  if (m.vetoed) {
    s.senate.history.unshift({ title: m.title, passed: false, year: s.year, month: s.month, votes: [0, 0] });
    log(s, `The motion "${m.title}" lapsed without a vote.`, 'politics');
    return false;
  }
  // too few in the House for a vote that needs a number (engine/curiaDay.ts)
  if (tooFew(m)) {
    s.senate.history.unshift({ title: m.title, passed: false, year: s.year, month: s.month, votes: [0, 0] });
    log(s, `The motion "${m.title}" is held over: ${m.day!.present} senators were in the House, and the vote wants ${m.day!.need}.`, 'politics');
    return false;
  }
  // a bill overtaken while it was debated: history (or another hand) has made it law, or repealed it, already
  if (m.lawId && ((m.kind === 'law' && lawEnacted(s, m.lawId)) || (m.kind === 'repeal' && !lawEnacted(s, m.lawId)))) {
    log(s, `The motion "${m.title}" is dropped without a vote: ${m.kind === 'law' ? `the ${LAWS[m.lawId].name} is already law` : `the ${LAWS[m.lawId].name} is no longer in force`}.`, 'politics');
    return false;
  }
  // a sworn friend's motion (engine/bonds.ts): he remembers how you voted, though honest disagreement is no breach
  const proposer = s.people[m.proposerId];
  if (proposer && proposer.id !== s.playerId && bonded(s, proposer.id) && playerVote !== 'abstain') {
    addOpinion(proposer, playerVote === 'for' ? 6 : -8, playerVote === 'for' ? 'You voted for his motion' : 'You voted against his motion');
  }
  // a vote promised to a man you owed (engine/officia.ts)
  { const pt = keepPledge(s, m.id, playerVote); if (pt && !pt.startsWith('You have broken')) log(s, `You kept your word on "${m.title}": ${pt}.`, 'good'); }
  // last-minute drift
  for (const f of FACTIONS) m.support[f] = clamp(m.support[f] + gauss(s) * 0.03, 0, 1);
  let [yes, no] = projectedVotes(s, m, playerVote);
  let passed = yes > no;
  // Laws must also pass the assembly
  let assemblyNote = '';
  if (m.kind !== 'decree' && m.lawId) {
    const assemblyChance = tribesChance(s, m) ?? peopleChance(s, m);
    if (m.route === 'tribal' && !imperialNames(s)) { // the Plebeian Council no longer meets under the emperors (nor in a war for the throne)
      // tribune carries it straight to the plebeian council, bypassing the senate
      passed = chance(s, assemblyChance);
      const called = m.params?.tribes; // he stood there and heard them called (engine/honos.ts, R724)
      if (called !== undefined) passed = Number(called) >= 18;
      // the tribes' count agrees with the outcome: 18 of 35 is a majority
      const t = called !== undefined ? Number(called) : clamp(Math.round(35 * assemblyChance), passed ? 18 : 1, passed ? 35 : 17);
      [yes, no] = [t, Number(m.params?.against ?? 35 - t)];
      assemblyNote = ' in the Plebeian Council';
    } else if (passed && !imperialNames(s) && !chance(s, assemblyChance + 0.15)) { // the emperors' senatus consulta need no assembly
      passed = false;
      assemblyNote = ' — approved by the Senate but rejected by the people in the assembly';
    }
  }
  if (m.route === 'senate') [yes, no] = inHouse(m, [yes, no]); // counted among the men who came
  const body = assemblyNote.startsWith(' in the Plebeian') ? 'tribes' as const : assemblyNote ? 'people' as const : undefined;
  s.senate.history.unshift({ title: m.title, passed, year: s.year, month: s.month, votes: [yes, no], support: { ...m.support }, body });
  const tally = body === 'tribes' ? `${yes} tribes to ${no}` : `${yes} senators for, ${no} against`;
  if (s.senate.history.length > 60) s.senate.history.pop();
  const playerProposed = m.proposerId === s.playerId;

  // standing from the vote itself
  if (playerVote !== 'abstain') {
    const st = motionStance(m);
    const dir = playerVote === 'for' ? 1 : -1;
    for (const f of FACTIONS) addStanding(s, f, Math.round(dir * st[f] * 2));
    const winning = (playerVote === 'for') === passed;
    if (m.playerSpoke && winning) pc.dignitas += 3;
  }

  settleBoundVote(s, m, playerVote);
  DIVISION.seen?.(s, m, playerVote, yes, no, passed); // the end of a debate you had a part in is watched (engine/discessio.ts)
  // Votes on a man's fate are remembered by his house
  const targetId = m.params?.target ?? m.params?.general;
  if (m.kind === 'decree' && typeof targetId === 'string' && targetId !== s.playerId && playerVote !== 'abstain' && s.people[targetId]) {
    const t = s.people[targetId];
    const friendly = (m.decreeId === 'censure') === (playerVote === 'against');
    addOpinion(t, friendly ? 15 : -20, friendly ? 'You voted to spare him' : 'You voted against him');
    addRelation(s, t.familyId, friendly ? 4 : -6);
    if (friendly && m.decreeId === 'censure' && t.senator && !s.player.favours.some((f) => f.personId === t.id)) {
      s.player.favours.push({ personId: t.id, dir: 'due', year: s.year, reason: 'you stood by him when the Senate tried to censure him' });
    }
  }
  if (m.decreeId === 'expel_greeks' && playerVote === 'for') addStanding(s, 'moderates', -3);

  if (passed) {
    log(s, `PASSED${assemblyNote}: ${m.title} (${tally}).`, playerProposed ? 'good' : 'politics');
    enactMotion(s, m);
  } else {
    log(s, `REJECTED${assemblyNote}: ${m.title} (${tally}).${playerProposed && m.params?.tribes === undefined && pc.dignitas >= 3 ? ' Dignitas −3.' : ''}`, playerProposed ? 'bad' : 'politics');
    // where he stood and heard the tribes called, that day has cost him already (engine/honos.ts)
    if (playerProposed && m.params?.tribes === undefined) pc.dignitas = Math.max(0, pc.dignitas - 3);
    // a refused triumph may still be an ovation, the lesser procession (engine/ovation.ts)
    if (m.decreeId === 'triumph' && String(m.params?.general ?? '') === s.playerId) s.pending.push({ eventId: 'ovation', ctx: {} });
  }
  return passed;
}

export function enactMotion(s: GameState, m: Motion): void {
  const pc = player(s);
  const byPlayer = m.proposerId === s.playerId;
  if (m.kind === 'law' && m.lawId && m.params?.sponsor === s.playerId && !byPlayer) {
    // a bill you wrote and another man carried
    s.stats.lawsPassed++;
    pc.dignitas += 8;
    addStanding(s, player(s).faction, 3);
    log(s, `Your bill is law: everyone knows whose it was, whoever carried it. Dignitas +8.`, 'good');
  }
  if (m.kind === 'law' && m.lawId) {
    const l = LAWS[m.lawId];
    s.laws.push({ id: l.id, enactedYear: s.year, proposerId: m.proposerId, clauses: m.clauses });
    applyWorldDeltas(s, l.onEnact);
    if (l.id === 'novae_tabulae') {
      const [mine, his] = wipeDebts(s);
      if (mine) log(s, `The ${mine.toLocaleString('en-US')} denarii that you had out at interest are gone with everyone's.`, 'bad');
      if (his) log(s, `The ${his.toLocaleString('en-US')} denarii that you owed are owed no longer.`, 'good');
    }
    for (const c of m.clauses ?? []) {
      const line = CLAUSES[c].onEnact?.(s, byPlayer);
      if (line) log(s, line, 'good');
    }
    if (byPlayer) {
      s.stats.lawsPassed++;
      pc.dignitas += 15 + (l.id === 'lex_aqua' ? 25 : 0);
      const was = s.player.popularity; s.player.popularity = clamp(s.player.popularity + l.plebs * 12, 0, 100); const got = Math.round(s.player.popularity - was);
      const how = `It has your name on it (dignitas +${15 + (l.id === 'lex_aqua' ? 25 : 0)}${got ? `, popularity ${got > 0 ? '+' : '−'}${Math.abs(got)}` : ''}).`; logWithVote(s, l.name, how, got < 0 ? 'info' : 'good', how.replace('It', `The ${l.name.replace(/^The /, '')}`));
      for (const f of FACTIONS) addStanding(s, f, Math.round(l.stance[f] * 12));
      s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(pc)} carried the ${l.name}.`);
      s.families[s.playerFamilyId].prestige += 2;
      lawBacklash(s, l.id, false);
    }
    adjustPowerBalance(s, l.stance);
    if (m.lawId === 'lex_gabinia') {
      s.flags.gabiniaCommander = byPlayer ? 1 : 0;
    }
  } else if (m.kind === 'repeal' && m.lawId) {
    const l = LAWS[m.lawId];
    s.laws = s.laws.filter((x) => x.id !== m.lawId);
    // partially reverse
    applyWorldDeltas(s, { ...l.onEnact, treasury: 0 }, -0.6); // the money is spent
    if (byPlayer) {
      pc.dignitas += 8;
      lawBacklash(s, l.id, true);
      for (const f of FACTIONS) addStanding(s, f, Math.round(-l.stance[f] * 10));
    }
    adjustPowerBalance(s, { optimates: -l.stance.optimates, populares: -l.stance.populares, moderates: -l.stance.moderates });
  } else if (m.kind === 'decree') {
    enactDecree(s, m);
  }
}

function adjustPowerBalance(s: GameState, stance: Record<Faction, number>): void {
  s.world.popularPower = clamp(s.world.popularPower + (stance.populares - stance.optimates) * 2, 0, 100);
}

function enactDecree(s: GameState, m: Motion): void {
  const w = s.world;
  switch (m.decreeId) {
    case 'raise_legions': {
      w.treasury -= 1_200_000;
      w.militaryStrength = clamp(w.militaryStrength + 12, 0, 100);
      const war = w.wars.find((x) => x.id === m.params?.war);
      if (war) war.progress += 15;
      break;
    }
    case 'buy_grain':
      w.treasury -= 900_000;
      w.grain = clamp(w.grain + 30, 0, 100);
      w.plebUnrest = clamp(w.plebUnrest - 6, 0, 100);
      break;
    case 'games':
      w.treasury -= 300_000;
      w.plebUnrest = clamp(w.plebUnrest - 4, 0, 100);
      break;
    case 'scu':
      w.stability = clamp(w.stability + 6, 0, 100);
      w.plebUnrest = clamp(w.plebUnrest - 12, 0, 100);
      w.popularPower = clamp(w.popularPower - 10, 0, 100);
      s.flags.scuYear = s.year;
      if (player(s).faction === 'populares' || s.player.standing.populares > 40) s.pending.push({ eventId: 'scu_threat', ctx: {} });
      break;
    case 'triumph': {
      const gid = String(m.params?.general ?? '');
      const g = s.people[gid];
      if (g && !g.exiled) { // sent into exile before the vote: the decree falls
        g.dignitas += 60;
        s.families[g.familyId].prestige += 4;
        if (g.id === s.playerId) {
          // the vote is won, but one tribune can still stand in the way (engine/triumph.ts stages both scenes)
          delete s.flags.triumphWaitUntil;
          stageTriumph(s);
        } else {
          log(s, `${shortName(g)} rides in triumph through the streets of Rome.`, 'politics');
          noteTriumph(s, g); // his own man's day (engine/versurae.ts, R542)
        }
      }
      break;
    }
    case 'peace':
      // the terms, the record of the peace and the world's line (engine/paxSenatus.ts)
      enactPeace(s, m.params);
      break;
    case 'embassy': {
      w.alliesDiscontent = clamp(w.alliesDiscontent - 2, 0, 100);
      w.militaryStrength = clamp(w.militaryStrength + 3, 0, 100);
      w.corruption = clamp(w.corruption + 2, 0, 100);
      w.treasury += 250_000;
      // the king's court hears of it (R458): his people warm to Rome, and remember how you voted
      const pid = String(m.params?.pid ?? '');
      if (pid && POWER_DEFS[pid] && !s.foreign?.[pid]?.gone) {
        const f = foreignOf(s, pid);
        f.attitude = clamp(f.attitude + KING_VOTE.attitude, -100, 100);
        if (m.playerStance) f.you = clamp((f.you ?? 0) + (m.playerStance === 'for' ? KING_VOTE.forYou : KING_VOTE.againstYou), -100, 100);
      }
      break;
    }
    case 'temple': {
      w.treasury -= 500_000;
      w.stability = clamp(w.stability + 2, 0, 100);
      const g = s.people[String(m.params?.general ?? '')];
      if (g) g.dignitas += 20;
      break;
    }
    case 'colony':
      w.treasury -= 600_000;
      w.plebUnrest = clamp(w.plebUnrest - 6, 0, 100);
      w.alliesDiscontent = clamp(w.alliesDiscontent - 2, 0, 100);
      break;
    case 'expel_greeks':
      s.flags.lastExpulsion = s.year;
      w.stability = clamp(w.stability + 1, 0, 100);
      log(s, m.params?.latin ? 'The schools of the Latin rhetors are closed: the young will learn to speak in the old way, from their elders in the Forum.' : 'The Greek philosophers and rhetoricians are given thirty days to leave the city.', 'politics');
      break;
    case 'censure': {
      w.corruption = clamp(w.corruption - 4, 0, 100);
      const t = s.people[String(m.params?.target ?? '')];
      if (t) {
        t.dignitas = Math.max(0, t.dignitas - 80);
        // (a consul-elect of the fasti stays for his year: Afranius was not exiled in 61 BC; the die is drawn as before)
        if (!arcAwaits(s, t.hist) && chance(s, 0.35) && !fastiAwaits(s, t.id) && !neededByHistory(s, t) && !((figureOf(t)?.reign ?? -Infinity) > s.year)) { // nor the man history will make Princeps (Hadrian under Trajan)
          exileNpc(s, t);
          log(s, `${shortName(t)} chooses exile rather than face the courts.`, 'politics');
        }
      }
      break;
    }
    case 'prorogue': {
      const cmd = senateCommand(s);
      if (cmd && m.params?.target === s.playerId) {
        cmd.untilYear += 1;
        log(s, `Your imperium is prorogued: you hold your command for another year.`, 'good');
      }
      break;
    }
    case 'recall':
      if (senateCommand(s) && m.params?.target === s.playerId) {
        delete s.flags.wonWarAsCommander;
        log(s, `The Senate recalls you. A lictor arrives with the decree; you hand over your legions.`, 'bad');
        endCommand(s);
      }
      break;
    default:
      enactMatter(s, m);
  }
}

/** Seats drift toward the balance of power each year */
/** Three hundred until Sulla doubled it; Caesar packed it to nine hundred; Augustus purged it back to six. */
export function senateSize(s: GameState): number {
  if (s.year < -80) return 300;
  if (s.year < -45 || s.year >= -28) return 600;
  return 900;
}

/** Eighty senators lay on the field of Cannae, and their benches stood empty until the roll was filled again (Livy 22.49, 23.22–23). */
export function benchesAfterCannae(s: GameState): void {
  const lost = s.sflags.hwc_hannibal_cannae === 'lost', done = s.flags.cannaeBenches, all = FACTIONS.reduce((n, f) => n + s.senate.seats[f], 0);
  const by = lost && done === undefined && s.year === -216 ? (all - 80) / all : done === 1 && s.year > -216 ? senateSize(s) / all : undefined;
  if (by === undefined) return;
  s.flags.cannaeBenches = (done ?? 0) + 1;
  for (const f of FACTIONS) s.senate.seats[f] = Math.round(s.senate.seats[f] * by);
}

export function updateSeats(s: GameState): void {
  // the balance of power never stays pinned: new men enter the Senate, old houses die out, the mood swings back
  s.world.popularPower = clamp(s.world.popularPower + (50 - s.world.popularPower) * 0.12, 0, 100);
  const pp = s.world.popularPower;
  const k = senateSize(s) / 300;
  const target = { populares: (30 + pp * 1.4) * k, optimates: (170 - pp * 1.2) * k, moderates: 0 };
  target.moderates = senateSize(s) - target.populares - target.optimates;
  for (const f of FACTIONS) s.senate.seats[f] = Math.round(s.senate.seats[f] * 0.8 + target[f] * 0.2);
}
