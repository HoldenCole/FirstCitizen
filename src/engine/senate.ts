import type { Faction, GameState, Motion, Person } from './types';
import { DECREES, LAWS } from '../data/laws';
import { chance, clamp, gauss, pick, rand } from './rng';
import {
  addOpinion, addRelation, addStanding, applyWorldDeltas, currentOfficeHolders, lawEnacted, log, newId, player,
  rankOf, shortName, stat,
} from './util';

export const FACTIONS: Faction[] = ['optimates', 'moderates', 'populares'];
export const FACTION_NAMES: Record<Faction, string> = { optimates: 'Optimates', moderates: 'Moderates', populares: 'Populares' };

export function lawAvailable(s: GameState, id: string): { ok: boolean; why?: string } {
  const l = LAWS[id];
  if (lawEnacted(s, id)) return { ok: false, why: 'Already in force.' };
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
  // the proposer's own faction rallies a little
  support[proposer.faction] = clamp(support[proposer.faction] + 0.06, 0, 1);
  return {
    id: newId(s, 'm'), kind, lawId, title: kind === 'repeal' ? `Repeal the ${l.name}` : `${l.name} — ${l.short}`,
    proposerId: proposer.id, support, route, debateRound: 0, playerSpoke: false, playerLobbied: 0,
  };
}

export function makeDecreeMotion(s: GameState, decreeId: string, proposer: Person, params: Record<string, string | number> = {}, titleOverride?: string): Motion {
  const d = DECREES[decreeId];
  return {
    id: newId(s, 'm'), kind: 'decree', decreeId, title: titleOverride ?? d.name, proposerId: proposer.id,
    support: baseSupport(d.stance, s), route: 'senate', debateRound: 0, playerSpoke: false, playerLobbied: 0, params,
  };
}

/** Pick what comes before the Senate this month (if the player is not the presiding consul with their own agenda). */
export function scheduleMotion(s: GameState): void {
  if (s.senate.motion) return;
  if (s.era === 'civil_war') return;
  const consuls = currentOfficeHolders(s, 'consul').filter((p) => p.alive);
  const npcConsuls = consuls.filter((p) => p.id !== s.playerId);
  const presiding = npcConsuls.length ? pick(s, npcConsuls) : undefined;
  const w = s.world;
  if (!presiding) return; // player presides: they set the agenda via action
  // Pending triumph petition
  if (s.flags.triumphPetition) {
    const gen = s.people[s.sflags.triumphPetitionId ?? ''] as Person | undefined;
    delete s.flags.triumphPetition;
    if (gen) {
      s.senate.motion = makeDecreeMotion(s, 'triumph', presiding, { general: gen.id }, `Grant a Triumph to ${shortName(gen)}`);
      if (gen.id === s.playerId) s.senate.motion.support.moderates += 0.1;
      return;
    }
  }
  const war = w.wars.find((x) => x.severity >= 2 && x.progress < 0);
  if (war && w.treasury > 1_500_000 && chance(s, 0.6)) {
    s.senate.motion = makeDecreeMotion(s, 'raise_legions', presiding, { war: war.id }, `Raise Legions for the war against ${war.name}`);
    return;
  }
  if (w.grain < 30 && chance(s, 0.7)) {
    s.senate.motion = makeDecreeMotion(s, 'buy_grain', presiding);
    return;
  }
  if (w.plebUnrest > 82 && w.stability < 35 && presiding.faction !== 'populares' && chance(s, 0.4)) {
    s.senate.motion = makeDecreeMotion(s, 'scu', presiding);
    return;
  }
  // A law from the presiding consul (or occasionally a praetor/tribune)
  // Most months bring routine business; great reforms are rare.
  const pace = s.era === 'crisis' ? 0.4 : 0.28;
  if (!chance(s, pace)) {
    if (chance(s, 0.25)) s.senate.motion = makeDecreeMotion(s, 'games', presiding, {}, 'Votive Games for Jupiter');
    return;
  }
  const proposers = [presiding, ...currentOfficeHolders(s, 'praetor'), ...currentOfficeHolders(s, 'tribune_plebs')].filter((p) => p.id !== s.playerId);
  const prop = chance(s, 0.6) ? presiding : pick(s, proposers);
  const isTribune = prop.currentOffice === 'tribune_plebs';
  if (isTribune && lawEnacted(s, 'lex_tribunicia_limit')) return;
  // candidate laws: ones the proposer's faction likes
  const options = Object.values(LAWS).filter((l) => lawAvailable(s, l.id).ok && l.stance[prop.faction] > 0.25);
  const repeals = s.laws.filter((x) => LAWS[x.id].stance[prop.faction] < -0.6);
  if (repeals.length && chance(s, 0.2)) {
    const r = pick(s, repeals);
    s.senate.motion = makeLawMotion(s, r.id, prop, 'repeal');
    return;
  }
  if (!options.length) return;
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
  s.senate.motion = makeLawMotion(s, law.id, prop, 'law', isTribune && prop.faction === 'populares' ? 'tribal' : 'senate');
}

export type Argument = 'tradition' | 'people' | 'pragmatism' | 'invective';
export const ARGUMENTS: Record<Argument, { name: string; desc: string; weights: Record<Faction, number>; stat: 'oratory' | 'intrigue' }> = {
  tradition: { name: 'Appeal to the mos maiorum', desc: 'Invoke the ways of the ancestors. Moves the Optimates.', weights: { optimates: 1, moderates: 0.45, populares: 0.1 }, stat: 'oratory' },
  people: { name: 'Appeal to the welfare of the people', desc: 'Speak for the plebs and the soldiers. Moves the Populares.', weights: { optimates: 0.1, moderates: 0.45, populares: 1 }, stat: 'oratory' },
  pragmatism: { name: 'Argue from necessity', desc: 'The treasury, the grain, the frontiers. Moves the Moderates.', weights: { optimates: 0.35, moderates: 1, populares: 0.35 }, stat: 'oratory' },
  invective: { name: 'Savage the opposing side', desc: 'Ridicule and accusation. Uses Intrigue as well as Oratory; sways everyone a little — and makes enemies.', weights: { optimates: 0.55, moderates: 0.55, populares: 0.55 }, stat: 'intrigue' },
};

/** Chance that a speech lands well. Shown to the player before speaking. */
export function speechChance(s: GameState, arg: Argument): number {
  const pc = player(s);
  const skill = arg === 'invective' ? (stat(pc, 'oratory') + stat(pc, 'intrigue')) / 2 : stat(pc, 'oratory');
  const seniority = rankOf(s, pc) * 4; // senior men speak earlier and carry more weight
  const base = 0.25 + skill * 0.035 + seniority / 100 + (pc.traits.includes('famed_orator') ? 0.08 : 0);
  return clamp(base - (s.player.stress > 70 ? 0.1 : 0), 0.08, 0.95);
}

export interface SpeechResult {
  text: string;
  shift: Record<Faction, number>;
  quality: 'triumph' | 'success' | 'mixed' | 'failure';
}

export function speak(s: GameState, stance: 'for' | 'against', arg: Argument): SpeechResult {
  const m = s.senate.motion!;
  const pc = player(s);
  const p = speechChance(s, arg);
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
  // Standing: speaking aligns you with whoever wanted that outcome
  const st = motionStance(m);
  for (const f of FACTIONS) addStanding(s, f, Math.round(dir * st[f] * (quality === 'triumph' ? 6 : 4)));
  if (arg === 'invective') {
    const prop = s.people[m.proposerId];
    if (prop && prop.id !== pc.id && stance === 'against') {
      addOpinion(prop, -20);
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
  return { text: texts[quality], shift, quality };
}

export function motionStance(m: Motion): Record<Faction, number> {
  if (m.kind === 'decree') return DECREES[m.decreeId!].stance;
  const l = LAWS[m.lawId!];
  if (m.kind === 'repeal') return { optimates: -l.stance.optimates, populares: -l.stance.populares, moderates: -l.stance.moderates };
  return l.stance;
}

export const LOBBY_COST = 12;

export function lobby(s: GameState, f: Faction, stance: 'for' | 'against'): string {
  const m = s.senate.motion!;
  s.player.influence -= LOBBY_COST;
  const pc = player(s);
  const eff = 0.05 + stat(pc, 'intrigue') * 0.004 + Math.max(0, s.player.standing[f]) / 1500;
  m.support[f] = clamp(m.support[f] + (stance === 'for' ? eff : -eff), 0.01, 0.99);
  m.playerLobbied++;
  addStanding(s, f, 1);
  return `You call in favours among the ${FACTION_NAMES[f]}. Roughly ${Math.round(eff * s.senate.seats[f])} senators reconsider.`;
}

export function projectedVotes(s: GameState, m: Motion): [number, number] {
  let yes = 0;
  let total = 0;
  for (const f of FACTIONS) {
    yes += s.senate.seats[f] * m.support[f];
    total += s.senate.seats[f];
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
  if (prop) addOpinion(prop, -25);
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

/** The vote at the end of the month. Returns whether it passed. */
export function resolveMotion(s: GameState, playerVote: 'for' | 'against' | 'abstain' = 'abstain'): boolean {
  const m = s.senate.motion;
  if (!m) return false;
  s.senate.motion = undefined;
  const pc = player(s);
  if (m.vetoed) {
    s.senate.history.unshift({ title: m.title, passed: false, year: s.year, month: s.month, votes: [0, 0] });
    log(s, `The motion "${m.title}" lapsed without a vote.`, 'politics');
    return false;
  }
  // last-minute drift
  for (const f of FACTIONS) m.support[f] = clamp(m.support[f] + gauss(s) * 0.03, 0, 1);
  let [yes, no] = projectedVotes(s, m);
  let passed = yes > no;
  // Laws must also pass the assembly
  let assemblyNote = '';
  if (m.kind !== 'decree' && m.lawId) {
    const l = LAWS[m.lawId];
    const plebs = m.kind === 'repeal' ? -l.plebs : l.plebs;
    const proposer = s.people[m.proposerId];
    const popBonus = proposer?.id === s.playerId ? (s.player.popularity - 40) / 200 : 0;
    const assemblyChance = clamp(0.55 + plebs * 0.4 + popBonus, 0.03, 0.97);
    if (m.route === 'tribal') {
      // tribune carries it straight to the plebeian council, bypassing the senate
      passed = chance(s, assemblyChance);
      [yes, no] = [Math.round(35 * assemblyChance), 35 - Math.round(35 * assemblyChance)];
      assemblyNote = ' in the Plebeian Council';
    } else if (passed && !chance(s, assemblyChance + 0.15)) {
      passed = false;
      assemblyNote = ' — approved by the Senate but rejected by the people in the assembly';
    }
  }
  s.senate.history.unshift({ title: m.title, passed, year: s.year, month: s.month, votes: [yes, no] });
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

  if (passed) {
    log(s, `PASSED${assemblyNote}: ${m.title} (${yes}–${no}).`, playerProposed ? 'good' : 'politics');
    enactMotion(s, m);
  } else {
    log(s, `REJECTED${assemblyNote}: ${m.title} (${yes}–${no}).`, playerProposed ? 'bad' : 'politics');
    if (playerProposed) {
      pc.dignitas = Math.max(0, pc.dignitas - 3);
    }
  }
  return passed;
}

export function enactMotion(s: GameState, m: Motion): void {
  const pc = player(s);
  const byPlayer = m.proposerId === s.playerId;
  if (m.kind === 'law' && m.lawId) {
    const l = LAWS[m.lawId];
    s.laws.push({ id: l.id, enactedYear: s.year, proposerId: m.proposerId });
    applyWorldDeltas(s, l.onEnact);
    if (byPlayer) {
      s.stats.lawsPassed++;
      pc.dignitas += 15 + (l.id === 'lex_aqua' ? 25 : 0);
      s.player.popularity = clamp(s.player.popularity + l.plebs * 12, 0, 100);
      for (const f of FACTIONS) addStanding(s, f, Math.round(l.stance[f] * 12));
      s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: carried the ${l.name}.`);
      s.families[s.playerFamilyId].prestige += 2;
    }
    adjustPowerBalance(s, l.stance);
    if (m.lawId === 'lex_gabinia') {
      s.flags.gabiniaCommander = byPlayer ? 1 : 0;
    }
  } else if (m.kind === 'repeal' && m.lawId) {
    const l = LAWS[m.lawId];
    s.laws = s.laws.filter((x) => x.id !== m.lawId);
    // partially reverse
    applyWorldDeltas(s, l.onEnact, -0.6);
    if (byPlayer) {
      pc.dignitas += 8;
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
      if (g) {
        g.dignitas += 60;
        s.families[g.familyId].prestige += 4;
        if (g.id === s.playerId) {
          s.pending.push({ eventId: 'triumph', ctx: {} });
        } else log(s, `${shortName(g)} rides in triumph through the streets of Rome.`, 'politics');
      }
      break;
    }
    case 'peace': {
      const war = w.wars.find((x) => x.id === m.params?.war);
      if (war) {
        w.wars = w.wars.filter((x) => x !== war);
        w.stability = clamp(w.stability - 3, 0, 100);
      }
      break;
    }
  }
}

/** Seats drift toward the balance of power each year */
export function updateSeats(s: GameState): void {
  const pp = s.world.popularPower;
  const target = { populares: 30 + pp * 1.4, optimates: 170 - pp * 1.2, moderates: 0 };
  target.moderates = 300 - target.populares - target.optimates;
  for (const f of FACTIONS) s.senate.seats[f] = Math.round(s.senate.seats[f] * 0.8 + target[f] * 0.2);
}
