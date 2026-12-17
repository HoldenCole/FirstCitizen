import { trialBonus } from './education';
import type { GameState, Person, Trial } from './types';
import { clamp, rand } from './rng';
import { addOpinion, addRelation, addYears, lawEnacted, log, newId, player, shortName, stat, addStanding, kinSenators } from './util';
import { OFFICES } from '../data/offices';

export const CHARGES: Record<string, { name: string; latin: string; desc: string }> = {
  repetundae: { name: 'Extortion', latin: 'de repetundis', desc: 'Plundering the provincials while governor.' },
  ambitus: { name: 'Electoral bribery', latin: 'de ambitu', desc: 'Buying votes.' },
  maiestas: { name: 'Treason', latin: 'de maiestate', desc: 'Diminishing the majesty of the Roman people.' },
  vis: { name: 'Public violence', latin: 'de vi', desc: 'Armed disorder in the city.' },
  peculatus: { name: 'Embezzlement', latin: 'de peculatu', desc: 'Theft of public funds.' },
  civil: { name: 'A civil suit', latin: 'in a civil suit, over money and the boundaries of your land', desc: 'A suit over money, land or an inheritance: no exile, but damages.' },
};

/** What a civil suit is about: a will only if the father is dead. Drawn once, when the suit is brought. */
export function civilClaim(s: GameState): string {
  const pc = player(s);
  const father = pc.fatherId ? s.people[pc.fatherId] : undefined;
  const fatherDead = !father || !father.alive;
  const claims = [
    'over a boundary stone on your land that his steward swears has been moved in the night',
    'over a loan his father made to yours, which he says was never repaid',
    'over a wall of your house that he says darkens his own',
    'over water from a shared channel that your bailiff has been diverting to your vines',
    'over a slave sold to him as sound who turned out to be a runaway',
  ];
  if (fatherDead) claims.unshift('over a legacy in your father\'s will that he says was promised to him');
  return claims[Math.floor(rand(s) * claims.length)];
}

const IMMUNE_OFFICES = ['quaestor', 'tribune_plebs', 'aedile', 'praetor', 'consul', 'censor', 'dictator', 'princeps'];
/** A magistrate in office, or a governor holding imperium, could not be brought to trial: charges waited until he laid it down. */
export function immuneFromTrial(s: GameState): boolean {
  const o = player(s).currentOffice;
  return (!!o && IMMUNE_OFFICES.includes(o)) || !!s.player.command;
}

export function absMonth(s: GameState): number {
  return s.year * 12 + s.month;
}

export function scheduleTrial(s: GameState, t: Omit<Trial, 'id' | 'month' | 'year' | 'prepared' | 'claim'> & { claim?: string }): void {
  const next = s.month === 11 ? { month: 0, year: addYears(s.year, 1) } : { month: s.month + 1, year: s.year };
  s.player.trial = { ...t, id: newId(s, 't'), ...next, prepared: 0, ...(t.charge === 'civil' && !t.claim ? { claim: civilClaim(s) } : {}) };
}

/** Probability the player's side wins the trial with the given approach. */
export function trialChance(s: GameState, approach: 'self' | 'advocate' | 'bribe'): number {
  const t = s.player.trial!;
  const pc = player(s);
  const opp = s.people[t.playerRole === 'defendant' ? t.prosecutorId : t.defendantId];
  const mine = stat(pc, 'oratory') + (approach === 'advocate' ? 6 : 0);
  const theirs = opp ? stat(opp, 'oratory') + (t.playerRole === 'prosecutor' ? 2 : 0) : 6;
  let p = 0.5 + (mine - theirs) * 0.035 + t.prepared * 0.06;
  // evidence
  p += (t.playerRole === 'defendant' ? -1 : 1) * (t.strength - 50) / 160;
  // senatorial juries protect senators
  if (lawEnacted(s, 'lex_judiciaria_senatus')) p += t.playerRole === 'defendant' ? 0.12 : -0.12;
  if (approach === 'bribe') p += 0.22;
  p += trialBonus(s); // the law, and the masters of Rhodes (engine/education.ts)
  if (pc.traits.includes('honest') && t.playerRole === 'defendant') p += 0.05;
  // kinsmen by marriage on the jury benches
  p += Math.min(0.12, kinSenators(s).length * 0.03);
  // a soft curve, so a strong case still gains from a better advocate or a purse, and nothing is ever certain
  return clamp(1 / (1 + Math.exp(-(p - 0.5) * 4.4)), 0.03, 0.97);
}

/**
 * A man elected and then condemned before January loses his seat, and the next man in the poll takes it
 * (as Cotta and Torquatus did in 66 BC). If that man is you, you are elected. Returns a line, or ''.
 */
export function unseat(s: GameState, id: string): string {
  for (const [office, ids] of Object.entries(s.electedNext ?? {})) {
    const at = ids.indexOf(id);
    if (at < 0) continue;
    const last = s.player.lastElection;
    const next = last && last.office === office && last.year === s.year ? last.rows.find((r) => !ids.includes(r.id) && s.people[r.id]?.alive && !s.people[r.id]?.exiled) : undefined;
    if (!next) { ids.splice(at, 1); return 'His seat stays empty until next year.'; }
    ids[at] = next.id;
    const name = OFFICES[office]?.name ?? office;
    if (next.id === s.playerId) {
      s.stats.electionsWon++;
      s.stats.electionsLost = Math.max(0, s.stats.electionsLost - 1);
      log(s, `With ${shortName(s.people[id])} condemned, his seat passes to the next man in the poll: you. You will be ${name} next year.`, 'good');
      return `The seat passes to the next man in the poll, and that is you: you will be ${name} next year.`;
    }
    return `The seat passes to the next man in the poll, ${shortName(s.people[next.id])}.`;
  }
  return '';
}

export function bribeCost(s: GameState): number {
  return Math.max(20_000, Math.round(s.player.money * 0.15));
}
export function advocateCost(s: GameState): number {
  return Math.max(4_000, Math.round(s.player.money * 0.05));
}

/**
 * A condemned man (not the player) goes into exile: he loses his seat in the Senate and any office,
 * cannot be tried again, and may be recalled only after years, if ever (Metellus Numidicus was; most were not).
 */
export function exileNpc(s: GameState, p: Person, years = 10): void {
  p.exiled = true;
  p.exiledUntil = addYears(s.year, years);
  p.senator = false;
  p.currentOffice = undefined;
  p.dignitas = Math.round(p.dignitas * 0.4);
  for (const [o, ids] of Object.entries(s.magistrates)) if (ids.includes(p.id)) s.magistrates[o] = ids.filter((id) => id !== p.id);
}

export function exilePlayer(s: GameState, years: number): string {
  const pc = player(s);
  const fine = Math.round(Math.max(0, s.player.money) * 0.35);
  s.player.money -= fine;
  pc.dignitas = Math.round(pc.dignitas * 0.6);
  pc.currentOffice = undefined;
  for (const [o, ids] of Object.entries(s.magistrates)) s.magistrates[o] = ids.filter((id) => id !== pc.id);
  s.player.command = undefined;
  s.player.candidacy = undefined;
  pc.exiled = true;
  s.player.inRome = false;
  s.flags.exileUntil = addYears(s.year, years);
  delete s.flags.withdrawn; // condemned, not merely withdrawn
  s.player.popularity = Math.max(0, s.player.popularity - 15);
  return `Condemned. You are fined ${fine.toLocaleString()} denarii and must leave Rome — exiled to Massilia for ${years} years.`;
}

export function resolveTrial(s: GameState, approach: 'self' | 'advocate' | 'bribe'): { won: boolean; text: string } {
  const t = s.player.trial!;
  const p = trialChance(s, approach);
  s.player.trial = undefined;
  if (approach === 'advocate') s.player.money -= advocateCost(s);
  if (approach === 'bribe') {
    s.player.money -= bribeCost(s);
    s.player.bribeRisk += 20;
  }
  const won = rand(s) < p;
  const pc = player(s);
  const opp = s.people[t.playerRole === 'defendant' ? t.prosecutorId : t.defendantId] as Person | undefined;
  if (t.playerRole === 'defendant') {
    if (won) {
      s.stats.trialsWon++;
      pc.dignitas += 5;
      if (opp) {
        addOpinion(opp, -10, 'You beat his prosecution');
        opp.dignitas = Math.max(0, opp.dignitas - 10);
      }
      if (t.charge === 'repetundae') s.player.repetundaeRisk = 0;
      if (t.charge === 'ambitus') s.player.bribeRisk = 0;
      log(s, t.charge === 'civil' ? 'You win the civil suit: the judges find for you.' : `Acquitted of ${CHARGES[t.charge].name.toLowerCase()}! The jury's verdict: absolvo.`, 'good');
      return { won, text: `The jury votes to acquit. ${opp ? shortName(opp) + ' leaves the court humiliated.' : ''}` };
    }
    if (t.charge === 'civil') {
      const damages = Math.max(5_000, Math.round(Math.max(0, s.player.money) * 0.2));
      s.player.money -= damages;
      pc.dignitas = Math.max(0, pc.dignitas - 5);
      if (opp) addOpinion(opp, 5, 'He won his suit against you');
      const txt = `The judges find against you. You pay ${damages.toLocaleString()} denarii in damages, and the Forum enjoys it (dignitas −5).`;
      log(s, txt, 'bad');
      return { won, text: txt };
    }
    const years = t.charge === 'maiestas' ? 8 : 3;
    const txt = exilePlayer(s, years);
    log(s, txt, 'bad');
    return { won, text: txt };
  }
  // player prosecuting
  if (!opp) return { won: false, text: 'The defendant has died. The case is dropped.' };
  if (won) {
    s.stats.trialsWon++;
    pc.dignitas += 18 + Math.round(opp.dignitas / 20);
    s.player.popularity = clamp(s.player.popularity + 6, 0, 100);
    exileNpc(s, opp);
    addRelation(s, opp.familyId, -45);
    addOpinion(opp, -60, 'You had him condemned');
    addStanding(s, opp.faction, -8);
    log(s, `You win your prosecution: ${shortName(opp)} is condemned and goes into exile.`, 'good');
    const seat = unseat(s, opp.id);
    if (seat) return { won, text: `Condemno! The jury convicts. ${shortName(opp)} loses the seat he bought and flees Rome. ${seat}` };
    return { won, text: `Condemno! The jury convicts. ${shortName(opp)} flees Rome in disgrace, and every young advocate in the city wants to study your speech.` };
  }
  pc.dignitas = Math.max(0, pc.dignitas - 6);
  addRelation(s, opp.familyId, -25);
  addOpinion(opp, -40, 'You prosecuted him');
  log(s, `Your prosecution of ${shortName(opp)} fails. He is acquitted — and will not forget.`, 'bad');
  return { won, text: `The jury acquits ${shortName(opp)}. You have made a powerful enemy for nothing.` };
}

/** Plausible targets for a prosecution: ex-governors and magistrates, not the player's own house. */
export function prosecutionTargets(s: GameState): Person[] {
  return Object.values(s.people)
    .filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.senator && !s.families[p.familyId].isPlayer && p.offices.length > 0)
    .sort((a, b) => b.dignitas - a.dignitas)
    .slice(0, 40);
}

export function evidenceAgainst(s: GameState, p: Person): number {
  // former governors and the corrupt are easier to convict
  let e = 30 + s.world.corruption / 3;
  if (p.offices.some((o) => o.office === 'praetor' || o.office === 'consul')) e += 10;
  if (p.traits.includes('greedy')) e += 15;
  if (p.traits.includes('honest')) e -= 20;
  if (p.traits.includes('deceitful')) e += 5;
  if (s.sflags.dirtOn === p.familyId) e += 30;
  if (s.sflags.witnessAgainst === p.id) e += 25;
  return clamp(Math.round(e), 5, 95);
}
