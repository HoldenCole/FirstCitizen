// Greatness has a price. Past a certain fame the men who climbed rung by rung combine against you (the boni
// against Pompey and Caesar), the Senate moves to recall you from your army, and the other great men of the day
// offer a pact: three men who between them decide the elections, until the pact strains and breaks.
import { threeHold } from './elections';
import { addBond, dissolve } from './bonds';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { beginCivilWar, civilBattleOdds, civilWarOdds } from './era';
import { TACTICS } from './military';
import { bloodKin, marry } from './family';
import { dowryOf } from './rivalDeals';
import { veiled } from './virgoState';
import { chance } from './rng';
import { addOpinion, age, fmtMoney, fullName, log, ownTriumphs, player, playerFamilyMembers, shortName, stat, wearsPurple } from './util';
import { isFree } from './timeline';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const GREAT_EVENTS = ['veterans_land', 'boni_combine', 'senate_recall', 'pact_offer', 'pact_strain', 'pact_broken'];

/** Your fame: dignitas, and every triumph counts for 80 more. */
export const fame = (s: GameState): number => player(s).dignitas + ownTriumphs(s) * 80;
/** Too great for the Republic to sit easy with: 350 fame or two triumphs. */
export const isGreat = (s: GameState): boolean => fame(s) >= 350 || ownTriumphs(s) >= 2;
const republican = (s: GameState) => s.era === 'republic' || s.era === 'crisis';
/** Pacts of great men and marches on Rome belong to the last century of the Republic (Marius, Sulla, Pompey, Caesar). */
export const PACT_FROM = -100;
/** The march on Rome, as the Rubicon decision allows it (decisions.ts cross_rubicon): the Republic in crisis, in the late
 *  Republic, before the Principate. */
export const marchEra = (s: GameState): boolean => s.year >= PACT_FROM && s.year <= -28;
export const marchAllowed = (s: GameState): boolean => marchEra(s) && s.era === 'crisis';

/** Your partners in the pact, while they live. */
export function pactPartners(s: GameState): Person[] {
  return (s.sflags.pact ?? '').split(',').map((id) => s.people[id]).filter((p): p is Person => !!p?.alive);
}

/** A partner who is still in the pact and alive (a scene that waits in the queue must not speak for a dead man). */
const inPact = (s: GameState, pid: unknown): Person | undefined => pactPartners(s).find((p) => p.id === String(pid));

/** Free to marry: alive, unwed, unpromised, not a Vestal or a veiled virgin, not in exile. */
const free = (s: GameState, p: Person): boolean => p.alive && !p.exiled && !p.spouseId && !p.betrothedTo && p.vestal === undefined && !veiled(s, p);
/** Of an age to marry: a son of 16 to 40, a daughter of 14 to 25. */
const ofAge = (s: GameState, p: Person): boolean => (p.gender === 'm' ? age(s, p) >= 16 && age(s, p) <= 40 : age(s, p) >= 14 && age(s, p) <= 25);
/**
 * The match a partner could demand: an unmarried child of yours and an unmarried child of his, of an age to marry and
 * of opposite sexes. [yours, his], or undefined when either house has no one to give (then he asks for something else).
 */
export function pactMatch(s: GameState, partner: Person): [Person, Person] | undefined {
  const mine = playerFamilyMembers(s).filter((p) => p.fatherId === s.playerId && free(s, p) && ofAge(s, p)).sort((a, b) => a.birthYear - b.birthYear || (a.id < b.id ? -1 : 1));
  const his = Object.values(s.people).filter((p) => p.fatherId === partner.id && p.familyId !== s.playerFamilyId && free(s, p) && ofAge(s, p)).sort((a, b) => a.birthYear - b.birthYear || (a.id < b.id ? -1 : 1));
  for (const a of mine) { const b = his.find((x) => x.gender !== a.gender && !bloodKin(a, x)); if (b) return [a, b]; }
  return undefined;
}
/** The match named in a waiting demand, if both are still free to marry. */
const matchOf = (s: GameState, c: Record<string, unknown>): [Person, Person] | undefined => {
  const a = s.people[String(c.mine)], b = s.people[String(c.his)];
  return a && b && free(s, a) && free(s, b) ? [a, b] : undefined;
};
const childWord = (p: Person) => (p.gender === 'm' ? 'son' : 'daughter');
/** What giving way to a marriage demand costs: your daughter's dowry if she goes to his house; his daughter comes on his terms, with none. */
const matchDowry = (s: GameState, c: Record<string, unknown>): number => (matchOf(s, c)?.[0].gender === 'f' ? dowryOf(s) : 0);

/** Two great men who are not of your house and not your enemies: the other heads of a pact. */
function pactCandidates(s: GameState): Person[] {
  return Object.values(s.people)
    .filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.senator && p.familyId !== s.playerFamilyId && p.opinion > -20 && !wearsPurple(s, p) && age(s, p) < 66 && p.dignitas >= 120)
    .sort((a, b) => b.dignitas - a.dignitas).slice(0, 2);
}

/** Monthly: the backlash and the pact. */
export function greatnessMonthly(s: GameState): void {
  if (s.gameOver || !republican(s) || player(s).exiled) return;
  if (s.pending.some((e) => GREAT_EVENTS.includes(e.eventId))) return;
  const push = (id: string, ctx: Record<string, string | number> = {}): void => { s.pending.push({ eventId: id, ctx }); };
  // a general's veterans: when a command ends, the men who followed him expect land
  const cmd = s.player.command;
  if (cmd && !cmd.imperial) s.flags.vetLegions = Math.max(s.flags.vetLegions ?? 0, cmd.legions);
  else if (!cmd && (s.flags.vetLegions ?? 0) > 0) {
    const n = s.flags.vetLegions!; delete s.flags.vetLegions;
    // before Marius enrolled the landless (107 BC) and Saturninus' law gave his veterans land (103 BC), a soldier went home to his own farm
    if (isGreat(s) && s.year >= -103) return push('veterans_land', { n });
  }
  if ((s.flags.veteransAngry ?? 0) > 0) s.flags.veteransAngry = Math.max(0, s.flags.veteransAngry! - 1);
  // a pact whose partner has died is over
  if (s.sflags.pact && pactPartners(s).length < 2) {
    const dead = (s.sflags.pact ?? '').split(',').find((id) => !s.people[id]?.alive);
    const left = pactPartners(s)[0];
    delete s.sflags.pact; delete s.flags.pactUntil; delete s.sflags.pactWith;
    delete s.flags.pactStrain;
    log(s, `With ${dead ? shortName(s.people[dead]) : 'your partner'} dead, the pact is over.`, 'politics');
    if (left) push('pact_broken', { pid: left.id, why: 'death' });
    return;
  }
  if (s.sflags.pact) {
    if ((s.flags.pactStrain ?? 0) >= 100) return push('pact_broken', { pid: pactPartners(s).sort((a, b) => b.dignitas - a.dignitas)[0].id, why: 'strain' });
    if (chance(s, 0.06)) {
      const partner = pactPartners(s)[s.month % 2] ?? pactPartners(s)[0];
      if (!partner) return;
      // a marriage can be demanded only when each house has a child free and of an age to marry
      const match = pactMatch(s, partner);
      const kind = ['province', 'law', 'kin'][s.month % 3];
      if (kind === 'kin' && match) return push('pact_strain', { pid: partner.id, kind, mine: match[0].id, his: match[1].id });
      return push('pact_strain', { pid: partner.id, kind: kind === 'kin' ? (s.month % 2 ? 'law' : 'province') : kind });
    }
    s.flags.pactStrain = (s.flags.pactStrain ?? 0) + 0.5; // every month of three great men in one city wears at the bond
    return;
  }
  if (!isGreat(s)) return;
  const lastPact = s.flags.pactOffered ?? -999;
  const cands = s.year >= PACT_FROM && !threeHold(s) ? pactCandidates(s) : [];
  if (cands.length === 2 && !s.flags.pactUntil && s.year - lastPact >= 8 && chance(s, 0.03)) { s.flags.pactOffered = s.year; return push('pact_offer', { a: cands[0].id, b: cands[1].id }); }
  if (s.player.command && !s.player.command.imperial && s.player.command.untilYear > s.year && s.year - (s.flags.recallTried ?? -999) >= 4 && chance(s, 0.025)) {
    s.flags.recallTried = s.year;
    return push('senate_recall');
  }
  if (s.year - (s.flags.boniTried ?? -999) >= 5 && chance(s, 0.02)) { s.flags.boniTried = s.year; return push('boni_combine'); }
}

/** The odds a bought tribune's veto holds. */
const vetoOdds = (s: GameState) => Math.min(0.9, 0.4 + stat(player(s), 'intrigue') * 0.025 + s.player.popularity / 400);
/** The odds your army would win the civil war if you marched on Rome now: the same chance the Rubicon decision shows
 *  (era.ts, every battle fought steady against the Republic and its levies), for the war beginCivilWar starts. */
export const marchOdds = (s: GameState) => civilWarOdds(civilBattleOdds(s, TACTICS.steady.bonus, TACTICS.steady.spread));

/** The odds the Senate passes your land bill: the Optimates must not hate you, and the boni must not be combined. */
export const landBillOdds = (s: GameState) => Math.max(0.05, Math.min(0.85, 0.35 + s.player.standing.optimates / 150 - ((s.flags.boniUntil ?? -999) >= s.year ? 0.2 : 0)));
const landCost = (k: number) => Math.max(20_000, k * 12_000);
const n = (c: Record<string, unknown>) => Number(c.n ?? 1);
/** Three ways the veterans come home, chosen by the year (no dice in text): the men Marius enrolled from the head count
 *  had no farm to go back to, and were promised one. */
const VET_OPEN: ((legions: string) => string)[] = [
  (k) => `The legions are disbanded, and the men of your ${k} have come to Rome: grey men in old cloaks who followed you for years and were promised farms.`,
  (k) => `Your ${k} are paid off at Brundisium, and half the men walk to Rome behind their standards: they have no farm to go home to, and they were promised one.`,
  (k) => `The men of your ${k} come home with their pay spent and their wounds badly healed. They were enrolled with nothing, and they were promised land.`,
];
const EV: Record<string, EventDef> = {
  veterans_land: {
    id: 'veterans_land', image: '🌾', title: () => 'Your Veterans Want Land',
    text: (s, c) => `${VET_OPEN[Math.abs(s.year) % VET_OPEN.length](`${n(c)} legion${n(c) === 1 ? '' : 's'}`)} They camp on the Campus and wait to see what their general will do for them. The Senate has never liked giving land to a great man's soldiers: soldiers with farms vote, and remember who gave them.`,
    options: [
      { label: 'Put a land bill before the Senate.', hint: (s) => `${pct(landBillOdds(s))} it passes, better with the Optimates: popularity +4 and colonies of your veterans; if it fails, dignitas −5 and the veterans grow angry`,
        effect: (s, c) => {
          if (chance(s, landBillOdds(s))) { s.flags.colonies = (s.flags.colonies ?? 0) + n(c); return fx.join('The Senate grumbles, and passes it. Your veterans march out to their farms singing your name', fx.popularity(s, 4)); }
          s.flags.veteransAngry = 24;
          return fx.join(`${isFree(s, 'cato') || isFree(s, 'cato_e') ? 'Cato' : 'An old consular'} talks until sunset and the bill dies. The veterans on the Campus curse the Senate, and wonder about you`, fx.dignitas(s, -5));
        } },
      { label: 'Have a tribune carry it to the people, over the Senate’s head.', hint: (s) => `Costs 30,000 denarii. ${pct(vetoOdds(s))} it passes: colonies, popularity +5; either way Optimates −12 and the boni combine against you for 3 years`,
        blocked: (s) => (s.player.money < 30_000 ? 'You need 30,000 denarii.' : null),
        effect: (s, c) => {
          s.flags.boniUntil = s.year + 3;
          const out = fx.join(fx.money(s, -30_000), fx.standing(s, 'optimates', -12));
          if (chance(s, vetoOdds(s))) { s.flags.colonies = (s.flags.colonies ?? 0) + n(c); return fx.join('Your tribune carries the law in the Assembly, with your veterans voting in their old cohorts', out, fx.popularity(s, 5)); }
          s.flags.veteransAngry = 24;
          return fx.join('Another tribune vetoes it, and the vote ends in stones', out);
        } },
      { label: 'Buy them farms from your own purse.', labelFn: (_s, c) => `Buy them farms from your own purse (${landCost(n(c)).toLocaleString()} denarii).`, hint: (_s, c) => `Certain: colonies of your veterans. −${landCost(n(c)).toLocaleString()} denarii; popularity +2`,
        blocked: (s, c) => (s.player.money < landCost(n(c)) ? 'You cannot afford so much land.' : null),
        effect: (s, c) => { s.flags.colonies = (s.flags.colonies ?? 0) + n(c); return fx.join('You buy up estates in Campania and give them away. No law, no Senate: only you', fx.money(s, -landCost(n(c))), fx.popularity(s, 2)); } },
      { label: 'Ask your partners in the pact to carry it.', hint: () => 'Certain: colonies and popularity +3. Pact strain +20',
        hidden: (s) => pactPartners(s).length < 2,
        blocked: (s) => (pactPartners(s).length < 2 ? 'You have no pact.' : null),
        effect: (s, c) => { s.flags.colonies = (s.flags.colonies ?? 0) + n(c); s.flags.pactStrain = (s.flags.pactStrain ?? 0) + 20; const sits = pactPartners(s).find((p) => p.currentOffice === 'consul'); const by = sits ?? pactPartners(s)[0]; return fx.join(`${by ? shortName(by) : 'Your partner'} ${sits ? 'passes your bill in his consulship' : 'finds a tribune to carry your bill, and stands beside him on the Rostra'}, with soldiers in the Forum. He will want the favour back`, fx.popularity(s, 3)); } },
      { label: 'Tell them to wait.', hint: () => 'Popularity −4; the veterans stay angry for two years (they will not stand by you if you march)',
        effect: (s) => { s.flags.veteransAngry = 24; return fx.join('The veterans go home to nothing. They tell their villages what their general did for them', fx.popularity(s, -4)); } },
    ],
  },
  boni_combine: {
    id: 'boni_combine', image: '🏛', title: () => 'The Boni Combine',
    text: (s) => `Your name is in every mouth: ${fame(s)} fame, ${ownTriumphs(s)} triumph${ownTriumphs(s) === 1 ? '' : 's'}. The old men of the Senate, who agree on nothing, have found something to agree on: you. At a dinner on the Palatine they swear to block your laws, your candidates and your commands.`,
    options: [
      { label: 'Court them: dinners, gifts, a daughter’s dowry for one of their sons.', hint: () => 'Costs 40,000 denarii. Optimates +10; no combination against you', blocked: (s) => (s.player.money < 40_000 ? 'You need 40,000 denarii.' : null),
        effect: (s) => fx.join('They take your money and smile. For now.', fx.money(s, -40_000), fx.standing(s, 'optimates', 10)) },
      { label: 'Go to the people over their heads.', hint: () => 'Popularity +6; Optimates −12; for 3 years elections are harder (−5)',
        effect: (s) => { s.flags.boniUntil = s.year + 3; return fx.join('You speak from the Rostra of old men who fear a better one. The crowd roars.', fx.popularity(s, 6), fx.standing(s, 'optimates', -12)); } },
      { label: 'Ignore them. Lions do not count sheep.', hint: () => 'Dignitas +3; for 3 years elections are harder (−5)',
        effect: (s) => { s.flags.boniUntil = s.year + 3; return fx.join('You do not answer. They take it as contempt, and they are right.', fx.dignitas(s, 3)); } },
    ],
  },
  senate_recall: {
    id: 'senate_recall', image: '📜', title: () => 'A Successor Is Named',
    valid: (s) => !!s.player.command,
    text: (s) => `The Senate, frightened of a man with ${s.player.command?.legions ?? 0} legions who loves him, votes to send a successor to your province before your term is out. Your legions' loyalty: ${s.player.command?.loyalty ?? 0}.`,
    options: [
      { label: 'Obey. Hand over the army a year early.', hint: () => 'Command ends a year early. Optimates +8, dignitas +4 for your restraint',
        effect: (s) => { if (s.player.command) s.player.command.untilYear = Math.max(s.year, s.player.command.untilYear - 1); return fx.join('You will obey the Senate, as a Roman should. They are surprised.', fx.standing(s, 'optimates', 8), fx.dignitas(s, 4)); } },
      { label: 'Buy a tribune’s veto.', hint: (s) => `Costs 25,000 denarii. Veto holds: ${pct(vetoOdds(s))} (influence +3). If it fails, you lose a year of command and Optimates −6`, blocked: (s) => (s.player.money < 25_000 ? 'You need 25,000 denarii.' : null),
        effect: (s) => {
          const out = fx.money(s, -25_000);
          if (chance(s, vetoOdds(s))) return fx.join('Your tribune interposes his veto. The decree dies.', out, fx.influence(s, 3));
          if (s.player.command) s.player.command.untilYear = Math.max(s.year, s.player.command.untilYear - 1);
          return fx.join('Your tribune is shouted down and the decree passes. You will lose a year.', out, fx.standing(s, 'optimates', -6));
        } },
      { label: 'Refuse. The legions are yours, not theirs.', hint: () => 'Legions\' loyalty +10; Optimates −20; the Senate will remember',
        effect: (s) => { if (s.player.command) s.player.command.loyalty = Math.min(100, s.player.command.loyalty + 10); s.flags.defiedSenate = s.year; return fx.join('You read the decree to your soldiers. They laugh, and cheer your name.', fx.standing(s, 'optimates', -20)); } },
    ],
  },
  pact_offer: {
    id: 'pact_offer', image: '🤝', title: () => 'Three Men',
    valid: (s, c) => !!s.people[String(c.a)]?.alive && !!s.people[String(c.b)]?.alive,
    text: (s, c) => `${shortName(s.people[String(c.a)])} and ${shortName(s.people[String(c.b)])}, the two greatest men in Rome after you, meet you in a garden outside the walls. Their proposal is simple: no law, no election, no command shall pass that any of the three of you opposes. Between you, you would own the Republic. It must be secret, and it will not last forever.`,
    options: [
      { label: 'Join hands. Let the three of you rule.', hint: () => 'Elections +8 while it lasts; influence +10; Optimates −10. Three great men strain each other: the pact will demand things of you',
        effect: (s, c) => {
          s.sflags.pact = `${c.a},${c.b}`;
          s.flags.pactStrain = 0;
          for (const id of [String(c.a), String(c.b)]) { addOpinion(s.people[id], 25); addBond(s, 'amicitia', id, 'the pact of three'); }
          s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(player(s))} made a pact with ${shortName(s.people[String(c.a)])} and ${shortName(s.people[String(c.b)])}.`);
          return fx.join(isFree(s, 'cato') ? 'You clasp hands. Cato will call it a conspiracy against the Republic, and he will be right.' : 'You clasp hands. There are men who would call it a conspiracy against the Republic, if they knew of it, and they would be right.', fx.influence(s, 10), fx.standing(s, 'optimates', -10));
        } },
      { label: 'Decline. You need no partners.', hint: () => 'Both think less of you (−10); dignitas +3',
        effect: (s, c) => { for (const id of [String(c.a), String(c.b)]) addOpinion(s.people[id], -10); return fx.join('You thank them, and walk back to the city alone.', fx.dignitas(s, 3)); } },
    ],
  },
  pact_strain: {
    id: 'pact_strain', image: '⚖', title: (s, c) => `${shortName(s.people[String(c.pid)])} Wants Something`,
    // the partner must still be alive and in the pact, and a marriage he asks for must still be possible
    valid: (s, c) => !!s.sflags.pact && !!inPact(s, c.pid) && (c.kind !== 'kin' || !!matchOf(s, c)),
    text: (s, c) => {
      const p = shortName(s.people[String(c.pid)]);
      const m = matchOf(s, c);
      const want = c.kind === 'province' ? 'a great province, the one you meant for a friend' : c.kind === 'law' ? 'your vote for a law that will anger your own supporters'
        : m ? `a marriage between his house and yours, on his terms: your ${childWord(m[0])} ${fullName(m[0])} to his ${childWord(m[1])} ${fullName(m[1])}` : 'a marriage between his house and yours, on his terms';
      return `${p} calls in the pact: he wants ${want}. The strain on the pact stands at ${Math.round(s.flags.pactStrain ?? 0)} of 100; at 100 it breaks.`;
    },
    options: [
      { label: 'Give way.', hint: (s, c) => { const m = c.kind === 'kin' ? matchOf(s, c) : undefined; const d = matchDowry(s, c); return `Dignitas −4; strain −20${m ? `; ${fullName(m[0])} marries ${fullName(m[1])}${d ? ` (her dowry −${fmtMoney(d)} denarii)` : ' (no dowry: his terms)'}` : ''}`; },
        effect: (s, c) => {
          s.flags.pactStrain = Math.max(0, (s.flags.pactStrain ?? 0) - 20); addOpinion(s.people[String(c.pid)], 8);
          const m = c.kind === 'kin' ? matchOf(s, c) : undefined;
          if (m) { const d = matchDowry(s, c); marry(s, m[0], m[1], 0); return fx.join(`You give him what he wants: ${fullName(m[0])} marries ${fullName(m[1])}. It costs you face`, d ? `her dowry −${fmtMoney(d)} denarii` : '', fx.dignitas(s, -4)); }
          return fx.join('You give him what he wants. It costs you face.', fx.dignitas(s, -4));
        } },
      { label: 'Buy him off with something else.', hint: () => 'Costs 30,000 denarii; strain −10', blocked: (s) => (s.player.money < 30_000 ? 'You need 30,000 denarii.' : null),
        effect: (s) => { s.flags.pactStrain = Math.max(0, (s.flags.pactStrain ?? 0) - 10); return fx.join('Silver smooths it over.', fx.money(s, -30_000)); } },
      { label: 'Refuse him.', hint: () => 'Dignitas +2; strain +25; his opinion −15',
        effect: (s, c) => { s.flags.pactStrain = (s.flags.pactStrain ?? 0) + 25; addOpinion(s.people[String(c.pid)], -15); return fx.join('You refuse. He says nothing, which is worse.', fx.dignitas(s, 2)); } },
    ],
  },
  pact_broken: {
    id: 'pact_broken', image: '💔', title: () => 'The Pact Breaks',
    text: (s, c) => {
      const p = shortName(s.people[String(c.pid)]);
      const why = c.why === 'death' ? 'Death has broken the pact, and the survivor no longer needs you.' : 'The pact has broken under its own weight.';
      const army = s.player.command ? ` You hold ${s.player.command.legions} legions in ${s.player.command.province}. If you march on Rome now, your chance of winning the war: ${pct(marchOdds(s))}.` : ' You hold no army.';
      return `${why} ${p} has gone over to the boni, and the Senate is drafting a decree to strip you of everything.${army}`;
    },
    valid: (s, c) => !!s.people[String(c.pid)]?.alive,
    options: [
      { label: 'Make your peace with the Senate.', hint: () => 'Dignitas −10; Optimates +10; he becomes your rival (opinion −40)',
        effect: (s, c) => { delete s.sflags.pact; delete s.flags.pactStrain; delete s.flags.pactUntil; delete s.sflags.pactWith; dissolve(s, String(c.pid), 'amicitia'); addOpinion(s.people[String(c.pid)], -40); return fx.join('You bow your head to the Senate. They will not forget it.', fx.dignitas(s, -10), fx.standing(s, 'optimates', 10)); } },
      { label: 'Stand on your rights in the Forum.', hint: () => 'Popularity +5; Optimates −15; he becomes your enemy (opinion −60)',
        effect: (s, c) => { delete s.sflags.pact; delete s.flags.pactStrain; delete s.flags.pactUntil; delete s.sflags.pactWith; dissolve(s, String(c.pid), 'amicitia'); s.flags.boniUntil = s.year + 3; addOpinion(s.people[String(c.pid)], -60); return fx.join('You will not be stripped like a slave. The city divides.', fx.popularity(s, 5), fx.standing(s, 'optimates', -15)); } },
      { label: 'The die is cast. March on Rome.', hint: (s) => (s.player.command ? `Civil war. Chance to win: ${pct(marchOdds(s))}` : 'You need an army.'),
        hidden: (s) => !marchEra(s),
        blocked: (s) => (!s.player.command ? 'You hold no army.' : !marchAllowed(s) ? `The Republic is not in crisis (stability ${Math.round(s.world.stability)}; it falls into crisis below 33): your legions will not march on Rome.` : null),
        effect: (s, c) => { delete s.sflags.pact; delete s.flags.pactStrain; delete s.flags.pactUntil; delete s.sflags.pactWith; dissolve(s, String(c.pid), 'amicitia'); addOpinion(s.people[String(c.pid)], -80); beginCivilWar(s, s.playerId, 'senate'); return 'You give the order. There is no going back.'; } },
    ],
  },
};
Object.assign(EVENTS, EV);
