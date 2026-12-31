import { orphan } from './solusState';
import { hasAtrium, hasLand } from './house';
import { dirtW } from './indicia';
import { falls } from './vitaeState';
import { noteVerdict } from './versuraeState';
import { strike } from './iraState';
import { courtKind, DECIDERS, type CourtKind } from './bench';
import { isFreedman } from './libertusState';
import { breach } from './bonds';
import { sullaInTheEast } from './sullaAway';
import { trialBonus } from './education';
import * as fx from './effects';
import { factionName } from './factionNames';
import type { GameState, Person, Trial } from './types';
import { chance, clamp, rand } from './rng';
import { fastiMen } from './fasti';
import { pollYear } from './romanYear';
import { addOpinion, addRelation, addYears, gentes, lawEnacted, log, newId, player, shortName, stat, addStanding, kinSenators, yearLabel, yearsBetween, wearsPurple, isPrinceps } from './util';
import { npcGovernors } from './provstate';
import { inRomeNow, stateEnemy } from './presence';
import { OFFICES } from '../data/offices';
import { dropFollower, followers } from './followingState';
import { SEAT_BY_ID, drawSeat, exileAt, exileTerm, quitService, setExileTerm, settleExile } from './exsiliumState';
import { atSeat } from '../data/powers';
import { neededByHistory } from './historyLock';

export const CHARGES: Record<string, { name: string; latin: string; desc: string }> = {
  repetundae: { name: 'Extortion', latin: 'de repetundis', desc: 'Plundering the provincials while governor.' },
  ambitus: { name: 'Electoral bribery', latin: 'de ambitu', desc: 'Buying votes.' },
  maiestas: { name: 'Treason', latin: 'de maiestate', desc: 'Diminishing the majesty of the Roman people.' },
  vis: { name: 'Public violence', latin: 'de vi', desc: 'Armed disorder in the city.' },
  sacrilege: { name: 'Sacrilege', latin: 'de sacrilegio', desc: 'Profaning the rites or the omens of the Roman people.' },
  peculatus: { name: 'Embezzlement', latin: 'de peculatu', desc: 'Theft of public funds.' },
  civil: { name: 'A civil suit', latin: 'in a civil suit, over money and the boundaries of your land', desc: 'A suit over money, land or an inheritance: no exile, but damages.' },
};

/** What a civil suit is about: a will only if the father is dead. Drawn once, when the suit is brought. */
export function civilClaim(s: GameState): string {
  const pc = player(s);
  const father = pc.fatherId ? s.people[pc.fatherId] : undefined;
  const fatherDead = !father || !father.alive;
  const claims = [
    hasLand(s) ? 'over a boundary stone on your land that his steward swears has been moved in the night' : 'over a mule he hired to you, which he says came back older',
    isFreedman(s) ? 'over a loan he says he made you the week you were freed, which was never repaid' : 'over a loan his father made to yours, which he says was never repaid',
    hasAtrium(s) ? 'over a wall of your house that he says darkens his own' : 'over a leak from your floor that he says has spoiled a ceiling of his',
    hasLand(s) ? 'over water from a shared channel that your bailiff has been diverting to your vines' : 'over the price of some timber that he says you had from his yard',
    'over a slave sold to him as sound who turned out to be a runaway',
  ];
  if (fatherDead && !isFreedman(s) && !orphan(s)) claims.unshift('over a legacy in your father\'s will that he says was promised to him');
  return claims[Math.floor(rand(s) * claims.length)];
}

const IMMUNE_OFFICES = ['quaestor', 'tribune_plebs', 'aedile', 'praetor', 'consul', 'censor', 'dictator', 'princeps'];
/** A magistrate in office, or a governor holding imperium, could not be brought to trial: charges waited until he laid it down. */
export function immuneFromTrial(s: GameState): boolean {
  const o = player(s).currentOffice;
  return (!!o && IMMUNE_OFFICES.includes(o)) || !!s.player.command;
}

/** He stands accused at Rome and has not been heard: no urn and no letter of Caesar's sends him out to a province before he
 *  has answered (R701b). A charge that waited for one governor's return once waited sixteen years, through four provinces. */
export const underCharge = (s: GameState): boolean => s.player.trial?.playerRole === 'defendant' && !immuneFromTrial(s);

/** When a charge laid against you now is heard, as turn.ts keeps it: a magistrate lays down his office first, a governor
 *  comes home, and a man away on service comes back to answer. Every scene that brings a charge says it with these. */
export function trialWhen(s: GameState): string {
  const p = s.player;
  return p.command ? 'when you come home from your province' : immuneFromTrial(s) ? 'when you lay down your office' : (p.staffPost || p.soldier || !p.inRome) && !player(s).exiled ? 'when you are back in Rome' : 'next month';
}
/** "is next month", "waits until you lay down your office" */
export const trialIs = (s: GameState): string => { const w = trialWhen(s); return w === 'next month' ? 'is next month' : `waits until ${w.slice(5)}`; };

/** The same for another man: in office, or governing a province. */
export function npcImmune(s: GameState, p: Person): boolean {
  return (!!p.currentOffice && IMMUNE_OFFICES.includes(p.currentOffice)) || Object.values(npcGovernors(s)).some((g) => g.id === p.id) || sullaInTheEast(s, p);
}

/** Can a charge be laid against you now? Not while a case of yours waits (one trial at a time), nor in office, nor abroad. */
export function chargeable(s: GameState): boolean {
  return canBeTried(s) && !s.pending.some((e) => e.eventId === 'prosecuted') && s.player.inRome && !player(s).exiled && !immuneFromTrial(s);
}

/** Prosecutions you have brought in the last ten years. */
export function informerCount(s: GameState): number {
  return (s.player.prosecutions ?? []).filter((y) => yearsBetween(y, s.year) < 10).length;
}
/** Juries distrust a man who lives by accusing others: from the fourth prosecution in ten years, −4% a case (at most −20%). */
export function informerMalus(s: GameState): number {
  return Math.min(0.2, Math.max(0, informerCount(s) - 3) * 0.04);
}
/** From the fourth prosecution in a decade the Forum has a word for you: delator. */
export const isInformer = (s: GameState): boolean => informerCount(s) >= 4;

/** Of one name and blood with the man on the other side: his house, or a brother or cousin in a house of the same name. */
export const kinOfFoe = (s: GameState, p: Person): boolean => {
  const t = s.player.trial;
  const foe = t && s.people[t.playerRole === 'defendant' ? t.prosecutorId : t.defendantId];
  return !!foe && foe.id !== p.id && (foe.familyId === p.familyId || foe.nomen === p.nomen && foe.cognomen === p.cognomen || foe.fatherId === p.id || p.fatherId === foe.id);
};

/** The best speaker in the Senate who is free to take your case: not a party to it, not of your house or his, not in exile. */
export function findAdvocate(s: GameState): Person | undefined {
  const t = s.player.trial;
  return Object.values(s.people)
    .filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.senator && p.id !== s.playerId && p.id !== t?.prosecutorId && p.id !== t?.defendantId && !wearsPurple(s, p) && !s.families[p.familyId]?.isPlayer && !kinOfFoe(s, p))
    .sort((a, b) => stat(b, 'oratory') - stat(a, 'oratory') || b.dignitas - a.dignitas)[0];
}

/** You can be brought to trial now: no other case waits, and you are not Caesar. */
export const canBeTried = (s: GameState): boolean => !s.player.trial && !isPrinceps(s);

export function absMonth(s: GameState): number {
  return s.year * 12 + s.month;
}

export function scheduleTrial(s: GameState, t: Omit<Trial, 'id' | 'month' | 'year' | 'prepared' | 'claim'> & { claim?: string }): string {
  if (isPrinceps(s) && t.defendantId === s.playerId) return ''; // no praetor calls Caesar before him
  const next = s.month === 11 ? { month: 0, year: addYears(s.year, 1) } : { month: s.month + 1, year: s.year };
  s.player.trial = { ...t, id: newId(s, 't'), ...next, prepared: 0, ...(t.charge === 'civil' && !t.claim ? { claim: civilClaim(s) } : {}) };
  // whoever lays a charge against you, or answers yours, no longer walks to the House at your shoulder (R701b)
  const him = s.people[t.playerRole === 'defendant' ? t.prosecutorId : t.defendantId];
  if (him) dropFollower(s, him);
  if (t.playerRole === 'prosecutor') (s.player.prosecutions ??= []).push(s.year);
  // engine/bonds.ts logs it; the line goes into the scene's result as well
  if (t.playerRole === 'prosecutor' && him) strike(s, him, 'sued'); // what his own house says of it (engine/domusIra.ts, R711)
  return t.playerRole === 'prosecutor' ? breach(s, t.defendantId, 'you prosecuted him') : '';
}

export const TRIAL_SCENES = new Set(['trial_day', 'trial_speech', 'trial_verdict']);
/** The man on the other side of the trial in hand. */
const otherParty = (s: GameState, t: Trial): Person | undefined => s.people[t.playerRole === 'defendant' ? t.prosecutorId : t.defendantId];

/** A dead man cannot be tried, and a dead man's charge falls with him: the case is struck from the praetor's list. Called
 *  when a man dies (engine/family.ts killPerson) and at the month's end (engine/turn.ts). True if a case was dropped. */
export function dropDeadTrial(s: GameState): boolean {
  const t = s.player.trial;
  if (!t) return false;
  const p = otherParty(s, t);
  if (t.playerRole === 'prosecutor' && neededByHistory(s, p)) { // a charge laid in an older save
    s.player.trial = undefined;
    s.pending = s.pending.filter((e) => !TRIAL_SCENES.has(e.eventId));
    log(s, `The praetor strikes your case against ${shortName(p!)} from the list. He gives no reason, and advises you not to ask for one.`, 'info');
    return true;
  }
  // and a man who has been sent into exile accuses nobody at Rome (R835)
  const gone = !!p?.alive && !!p.exiled && t.playerRole === 'defendant';
  if (p?.alive && !gone) return false;
  const name = p ? shortName(p) : 'The other party';
  s.player.trial = undefined;
  s.pending = s.pending.filter((e) => !TRIAL_SCENES.has(e.eventId));
  log(s, t.playerRole === 'prosecutor' ? `${name} is dead, and the praetor strikes your case against him from the list.` : `${name}, your accuser, is ${gone ? 'in exile' : 'dead'}: ${t.charge === 'civil' ? gone ? 'there is nobody to bring the suit' : 'his heirs let the suit drop' : 'no one takes up his charge, and the praetor strikes it from the list'}.`, 'info');
  return true;
}

/** Nothing in a Roman court was ever certain: the best and the worst a case can stand. */
export const TRIAL_CAP = 0.97;
export const TRIAL_FLOOR = 0.03;
/** What the jurors' patrons are worth when your friends call on them (the verdict scene's paid push). */
export const PATRONS_EDGE = 0.07;

/**
 * Probability the player's side wins the trial with the given approach (extra: a last push, such as the jurors' patrons).
 * `retain`: the oratory of an advocate you are thinking of retaining, counted as if he spoke for you (nothing is changed).
 */
export function trialChance(s: GameState, approach: 'self' | 'advocate' | 'bribe', extra = 0, retain?: number): number {
  const t = s.player.trial!;
  const pc = player(s);
  const opp = s.people[t.playerRole === 'defendant' ? t.prosecutorId : t.defendantId];
  // an advocate retained for the speech speaks in your place, if he is the better speaker
  const own = stat(pc, 'oratory');
  const adv = retain ?? (t.advocate ? t.advocateOratory ?? own : undefined);
  const mine = adv !== undefined ? Math.max(own, adv) + 2 : own + (approach === 'advocate' ? 6 : 0);
  // a great man hires the great advocates: the higher his standing, the better the speakers against you
  const theirs = opp ? stat(opp, 'oratory') + (t.playerRole === 'prosecutor' ? 2 + Math.min(5, opp.dignitas / 100) : Math.min(3, opp.dignitas / 150)) : 6;
  let p = 0.5 + (mine - theirs) * 0.035 + t.prepared * 0.06 + extra;
  // evidence
  p += (t.playerRole === 'defendant' ? -1 : 1) * (t.strength - 50) / 160;
  if (t.playerRole === 'prosecutor') {
    // jurors are slow to condemn a man far above his accuser, and slow to believe a professional informer
    if (opp) p -= clamp((opp.dignitas - pc.dignitas) / 1500, 0, 0.12);
    p -= informerMalus(s);
  }
  // senatorial juries protect senators
  if (lawEnacted(s, 'lex_judiciaria_senatus')) p += t.playerRole === 'defendant' ? 0.12 : -0.12;
  if (approach === 'bribe') p += 0.22;
  p += trialBonus(s); // the law, and the masters of Rhodes (engine/education.ts)
  if (pc.traits.includes('honest') && t.playerRole === 'defendant') p += 0.05;
  // kinsmen by marriage on the jury benches
  p += Math.min(0.12, kinSenators(s).length * 0.03);
  // a soft curve, so a strong case still gains from a better advocate or a purse, and nothing is ever certain
  // what the witnesses, the jury draw and the oaths have won or lost (trial.edge) is added after the curve, so the
  // "+5%" a hint promises is five points on your real chance
  return clamp(1 / (1 + Math.exp(-(p - 0.5) * 4.4)) + (t.edge ?? 0) + benchEdge(s), TRIAL_FLOOR, TRIAL_CAP);
}

/** Your chance with this man retained to speak for you (the speech scene's paid option). */
export const advocateChance = (s: GameState, a: Person): number => trialChance(s, 'self', 0, stat(a, 'oratory'));

/**
 * A paid push at a trial (an advocate retained, the jurors' patrons called on, the jury bought) that would buy nothing,
 * because your chance already stands at the most a court allows: the reason to block it, or null. Shown in place of
 * the hint, so no money or influence is spent for nothing.
 */
export function trialPushWasted(s: GameState, push: 'advocate' | 'patrons' | 'bribe'): string | null {
  const t = s.player.trial;
  if (!t) return null;
  const now = trialChance(s, 'self');
  const a = push === 'advocate' ? findAdvocate(s) : undefined;
  if (push === 'advocate' && !a) return null; // the scene says no advocate is free
  const after = push === 'advocate' ? advocateChance(s, a!) : push === 'patrons' ? trialChance(s, 'self', PATRONS_EDGE) : trialChance(s, 'bribe');
  if (Math.round(after * 100) > Math.round(now * 100)) return null;
  // as electionEve.ts says of a certain election: the number cannot move, so what you would spend buys nothing
  const spent = push === 'advocate' ? `${a ? `${shortName(a)}'s` : 'an advocate\'s'} fee` : push === 'patrons' ? `a call on ${CALLED_ON[courtKind(s)]}` : `a bribe to ${DECIDERS[courtKind(s)]}`;
  return `Your chance cannot rise above ${Math.round(now * 100)}%, the most a court allows: ${spent} would buy nothing more.`;
}

/** A civil suit is heard by a single judge (iudex) with his advisers, not by a jury. */
export const civilSuit = (s: GameState): boolean => s.player.trial?.charge === 'civil';
/** Who decides the case before you, as the scenes name them: "the judge" in a civil suit, else "the jury". */
export const deciders = (s: GameState): string => DECIDERS[courtKind(s)];
/** The men your friends call on for you before the verdict. */
export const CALLED_ON: Record<CourtKind, string> = { judge: 'the judge\'s friends', prefect: 'the judge\'s friends', jury: 'the jurors\' patrons', people: 'the leading men of the tribes', recoverers: 'the recoverers\' friends' };
const CONVICTS: Record<CourtKind, string> = {
  judge: 'Condemno! The jury convicts.', jury: 'Condemno! The jury convicts.', prefect: 'The prefect reads the sentence from his tablet: guilty.',
  people: 'Eighteen tribes have called out against him, and the rest need not be asked.', recoverers: 'The recoverers find against him, and set a sum that he cannot pay.',
};
const ACQUITS: Record<CourtKind, string> = {
  judge: 'The judge confers with his advisers and finds for you.', prefect: 'The prefect confers with his advisers and finds for you.', jury: 'The jury votes to acquit.',
  people: 'The herald calls the tribes one after another, and the eighteenth calls out for you.', recoverers: 'The recoverers put their heads together, and find that nothing is owed.',
};
/** How it came out, as the case had stood: a verdict against the run of the day is not told in the words of one that everybody expected. Nothing is rolled. */
const verdict = (k: CourtKind, p: number, n = 0): string => {
  const at = p < 0.4 ? 0 : p > 0.7 ? 2 : 1;
  if (k === 'judge') return ['Everybody had seen the judge shake his head at your speech. The judge confers with his advisers for a long time, and then, looking at nobody, finds for you.', ACQUITS.judge, n % 2 ? 'The judge has his answer before the advisers have sat down again. He finds for you.' : 'The judge confers with his advisers for about as long as it takes to say one word, and finds for you.'][at];
  if (k === 'jury') return ['Nobody on your benches had expected it. The tablets are counted, and then counted again, and the jury has voted to acquit.', ACQUITS.jury, 'The tablets are counted quickly. The jury votes to acquit, as everybody on your benches had expected.'][at];
  return ACQUITS[k];
};
const ACQUIT_LOG: Record<CourtKind, string> = { judge: '', prefect: 'The prefect finds for you.', jury: 'The jury\'s verdict: absolvo.', people: 'The tribes have voted for you.', recoverers: 'The recoverers find for you.' };
const WHO_ACQUITS: Record<CourtKind, string> = { judge: 'The judge', prefect: 'The prefect', jury: 'The jury', people: 'The assembly', recoverers: 'The board' };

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
    // a consul history gave the year, beaten in the poll by the condemned man or by you, has the chair before a stranger (R545d)
    const his = office === 'consul' ? fastiMen(s, addYears(pollYear(s), 1)).find((p) => p.id !== id && !ids.includes(p.id)) : undefined;
    if (his && next?.id !== s.playerId) { ids[at] = his.id; return `The seat passes to the next man in the poll, ${shortName(his)}.`; }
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

/** Each jury (or civil judge) you have bought makes the next one dearer: the jurors talk, and want more for the risk. */
export function bribeCost(s: GameState): number {
  return Math.round(Math.max(20_000, s.player.money * 0.15) * (1 + 0.5 * (s.flags.juryBribes ?? 0)));
}
/** A famous advocate's fee: a share of your purse, and more the greater the man on the other side. */
export function advocateCost(s: GameState): number {
  const t = s.player.trial;
  const opp = t ? s.people[t.playerRole === 'defendant' ? t.prosecutorId : t.defendantId] : undefined;
  return Math.max(4_000, Math.round(s.player.money * 0.04)) + Math.round((opp?.dignitas ?? 0) * 25);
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
  clientsAdrift(s, p);
}

/** A man of a house at feud with yours goes into exile: his clients come to your door (orphanClients.ts). */
function clientsAdrift(s: GameState, p: Person): void {
  if (!s.player.inRome || player(s).exiled || s.gameOver || !(s.rivals ?? []).some((r) => r.famId === p.familyId)) return;
  if (s.pending.some((e) => e.eventId === 'clients_adrift') || (s.flags.adriftYear !== undefined && s.year - s.flags.adriftYear < 10)) return;
  s.flags.adriftYear = s.year;
  s.pending.push({ eventId: 'clients_adrift', ctx: { pid: p.id, fam: p.familyId } });
}

/** Who condemned him (his letters may go to that man: engine/exsilium.ts), and where he must go: a seat of
 *  engine/exsiliumState.ts by its id, when the scene has already named it. */
/** by: the man who condemned him; place: a seat of exsiliumState.ts; east: a seat in the East (he fled there); town: a
 *  place no seat names, where the flight itself took him ("the camp of Sertorius"), with what it is. */
export interface ExileOpts { by?: string; place?: string; east?: boolean; town?: { name: string; what: string }; /** he ran before the sentence, or by night */ fled?: boolean }
const yrs = (n: number) => `${n} year${n === 1 ? '' : 's'}`;
/** The player is condemned (R449): a fine of 35% of his money (not mentioned when there is nothing to take), dignitas
 *  ×0.6, popularity −15; he loses his office, his candidacy and whatever service he is in (exsiliumState.ts
 *  quitService), each said in the line. A first sentence sends him to the place it names, which is where he goes and
 *  where every later scene finds him: under the Republic a free city, under the emperors an island (one of Caesar's own
 *  off Italy when Caesar condemned him: opts.by). A second sentence while he is in exile lengthens the first by its
 *  years and says so, and he stays where he is; a sentence passed while he had only withdrawn from Rome makes the
 *  withdrawal an exile, and one that finds him at a court abroad leaves him there. */
export function exilePlayer(s: GameState, years: number, opts: ExileOpts = {}): string {
  const pc = player(s);
  const was = !pc.exiled ? 'free' : s.flags.withdrawn ? 'withdrawn' : 'exiled';
  // condemned at home, he has three days to pack: a scene of its own. A man who ran has not, nor one taken in the field.
  if (was === 'free' && s.player.inRome && !opts.fled && !opts.town) falls(s, 'exile');
  const fine = Math.round(Math.max(0, s.player.money) * 0.35);
  s.player.money -= fine;
  const dig0 = pc.dignitas, pop0 = s.player.popularity;
  pc.dignitas = Math.round(pc.dignitas * 0.6);
  const office = pc.currentOffice;
  pc.currentOffice = undefined;
  for (const [o, ids] of Object.entries(s.magistrates)) s.magistrates[o] = ids.filter((id) => id !== pc.id);
  const served = quitService(s);
  s.player.candidacy = undefined;
  pc.exiled = true;
  s.player.inRome = false;
  delete s.flags.withdrawn; // condemned, not merely withdrawn
  s.player.popularity = Math.max(0, s.player.popularity - 15);
  if (opts.by) s.sflags.exsBy = opts.by;
  else if (was !== 'exiled') delete s.sflags.exsBy;
  const name = [dig0 - pc.dignitas >= 1 ? `dignitas −${Math.round(dig0 - pc.dignitas)}` : '', pop0 - s.player.popularity >= 1 ? `popularity −${Math.round(pop0 - s.player.popularity)}` : ''].filter(Boolean).join(', ');
  const fined = `${fine > 0 ? ` You are fined ${fine.toLocaleString('en-US')} denarii.` : ''}${name ? ` Your name is ruined (${name}).` : ''}`;
  const lost = [office ? `You lose your office as ${(OFFICES[office]?.name ?? office).toLowerCase()}.` : '', served].filter(Boolean).join(' ');
  const tail = lost ? ` ${lost}` : '';
  if (was === 'exiled') {
    const term0 = exileTerm(s);
    const at = exileAt(s);
    if (term0 === undefined) return `Condemned again, in your absence.${fined} Your exile${at ? ` ${at}` : ''} already has no end, and the new sentence adds nothing to it.${tail}`;
    const term = addYears(term0, years);
    setExileTerm(s, term);
    return `Condemned again, in your absence.${fined} You are already in exile${at ? ` ${at}` : ''}: the new sentence adds ${yrs(years)} to the first, which now runs until ${yearLabel(term)}.${tail}`;
  }
  const term0 = was === 'withdrawn' ? exileTerm(s) : undefined;
  const term = term0 !== undefined && term0 > addYears(s.year, years) ? term0 : addYears(s.year, years);
  const away = was === 'withdrawn' ? 'Condemned in your absence.' : 'Condemned.';
  // a withdrawal at a court abroad becomes an exile there: the same exile, so the refuge holds (abroadState.ts exileStart)
  if (s.sflags.refugeCourt) {
    setExileTerm(s, term);
    return `${away}${fined} You may not come home for ${yrs(yearsBetween(s.year, term))}, and you stay ${exileAt(s)} with your hosts.${tail}`;
  }
  s.flags.exileUntil = term;
  if (pc.exiledUntil !== undefined) pc.exiledUntil = term;
  const n = yrs(yearsBetween(s.year, term));
  if (opts.town) {
    settleExile(s, `town:${opts.town.name}`);
    return `${away}${fined} You must leave Rome: you go into exile ${atSeat(opts.town.name)}, ${opts.town.what}, for ${n}.${tail}`;
  }
  const seat = SEAT_BY_ID[opts.place ?? ''] ?? drawSeat(s, !!opts.by && opts.by === s.princepsId, !!opts.east);
  settleExile(s, seat.id);
  if (seat.island) return `${away}${fined} You are relegated for ${n} to the island of ${seat.name}, ${seat.what}, and may not leave it.${tail}`;
  return `${away}${fined} You must leave Rome: you go into exile at ${seat.name}, ${seat.what}, for ${n}.${tail}`;
}
/** What a sentence of so many years would do, for the hints of the scenes that may pass one: an exile and its losses,
 *  or the years a second sentence adds to the exile in hand. Pure. */
export function sentenceWords(s: GameState, years: number): string {
  const pc = player(s);
  const fine = s.player.money > 0 ? 'a fine of 35% of your money, ' : '';
  if (pc.exiled && !s.flags.withdrawn) {
    const term = exileTerm(s);
    return term === undefined ? `a second sentence on an exile that has no end (${fine}dignitas −40%, popularity −15)` : `${yrs(years)} more on the exile you are serving, to ${yearLabel(addYears(term, years))} (${fine}dignitas −40%, popularity −15)`;
  }
  return `exile for ${yrs(years)} (${fine}dignitas −40%, popularity −15, any office or post lost)`;
}

/** Who sits on your benches at your trial: the men bound to you come in mourning grey, and the men whose faith you
 *  broke come to watch you fall. Each friend or follower +1.5% (at most +6%); each wronged man −2% (at most −6%). */
export function benches(s: GameState): { forYou: Person[]; against: Person[] } {
  const t = s.player.trial;
  if (!t || t.playerRole !== 'defendant') return { forYou: [], against: [] };
  const ok = (p: Person | undefined): p is Person => !!p?.alive && !p.exiled && p.id !== t.prosecutorId && p.gender === 'm'
    && !wearsPurple(s, p) && inRomeNow(s, p) && !stateEnemy(s, p); // men who can be sitting there this month (R601)
  const bs = s.player.bonds ?? [];
  const forYou = [...new Set([...bs.filter((b) => b.broken === undefined && b.kind !== 'gratia' && b.kind !== 'fides').map((b) => b.pid), ...followers(s).map((p) => p.id)])].map((id) => s.people[id]).filter(ok).filter((p) => !kinOfFoe(s, p)).filter((p) => p.opinion >= 0); // your following comes too (engine/following.ts)
  const against = [...new Set(bs.filter((b) => b.broken !== undefined).map((b) => b.pid))].map((id) => s.people[id]).filter(ok).filter((p) => p.opinion < 0 && !forYou.includes(p));
  return { forYou, against };
}
/** The benches as a sentence for the verdict scene, with the shift they make. */
export function benchLine(s: GameState): string {
  const b = benches(s);
  if (!b.forYou.length && !b.against.length) return '';
  const e = benchEdge(s), parts: string[] = [];
  if (b.forYou.length) parts.push(`On your benches in mourning grey: ${b.forYou.map(shortName).join(', ')}.`);
  if (b.against.length) parts.push(`Watching from the crowd, the men whose faith you broke: ${b.against.map(shortName).join(', ')}.`);
  return ` ${parts.join(' ')} (Included above: ${e >= 0 ? '+' : '−'}${Math.round(Math.abs(e) * 100)}%.)`;
}
export const benchEdge = (s: GameState) => { const b = benches(s); return Math.min(0.06, b.forYou.length * 0.015) - Math.min(0.06, b.against.length * 0.02); };

export function resolveTrial(s: GameState, approach: 'self' | 'advocate' | 'bribe', extra = 0): { won: boolean; text: string } {
  const b = benches(s);
  const listed = s.player.trial?.voices ?? [];
  const voices = [...listed, ...b.forYou.filter((p) => !listed.some((v) => v.id === p.id)).map((p) => ({ id: p.id, side: 'for' as const })), ...b.against.filter((p) => !listed.some((v) => v.id === p.id)).map((p) => ({ id: p.id, side: 'against' as const }))];
  const t = s.player.trial, here = s.player.inRome && !player(s).exiled, r = resolveTrialInner(s, approach, extra);
  // the evening after it (engine/versurae.ts, R542)
  const other = t && s.people[t.playerRole === 'defendant' ? t.prosecutorId : t.defendantId];
  if (t && here && other?.alive && (r.won || t.playerRole === 'defendant')) noteVerdict(s, t.playerRole !== 'defendant' ? 'ver_accusator' : r.won ? 'ver_absolvo' : 'ver_damno', t.charge, other, t.playerRole === 'defendant' ? voices.filter((v) => v.side === 'for').map((v) => v.id) : []);
  return voices.length ? { won: r.won, text: `${r.text}${/[.!?]$/.test(r.text) ? '' : '.'} ${voiceLine(s, voices, r.won)}` } : r;
}

/** The men who spoke at the trial are named in the verdict, and their houses remember which side they took. */
function voiceLine(s: GameState, voices: { id: string; side: 'for' | 'against' }[], won: boolean): string {
  const name = (side: 'for' | 'against') => voices.filter((v) => v.side === side).map((v) => s.people[v.id]).filter((p): p is Person => !!p?.alive);
  const against = name('against');
  const forYou = name('for');
  for (const p of against) addRelation(s, p.familyId, -10);
  for (const p of forYou) { addRelation(s, p.familyId, 10); if (!won) addOpinion(p, 10, 'He stood by you in your ruin'); }
  const parts: string[] = [], houses = (l: Person[]): string => [...new Set(l.map((p) => `the ${gentes(p.nomen)}`))].join(' and '); // by name: the figure stands alone in the result (R831)
  if (against.length) parts.push(`${against.map(shortName).join(' and ')} spoke against you${won ? ', for nothing' : ''} (${houses(against)} −10).`);
  if (forYou.length) parts.push(`${forYou.map(shortName).join(' and ')} sat on your benches in grey${won ? '' : ' to the end'} (${houses(forYou)} +10${won ? '' : `; ${forYou.length > 1 ? 'their' : 'his'} opinion +10`}).`);
  return parts.join(' ');
}

/** Dignitas: a defendant cleared, a prosecution that fails, a civil suit lost. */
const STAKES = { cleared: 5, failed: -6, civilLost: -5 };
const sentenceYears = (charge: string) => (charge === 'maiestas' ? 8 : 3);
/** What a conviction is worth to its prosecutor: more against a great man, less to an informer on his fourth case and after. */
function convictionDignitas(s: GameState, opp: Person): number {
  const n = informerCount(s);
  return Math.round((18 + opp.dignitas / 20) * (n <= 3 ? 1 : 3 / n));
}
/** What the verdict will cost or bring, for the hints of the verdict scene. Pure. */
export function trialStakes(s: GameState): string {
  const t = s.player.trial;
  const opp = t && otherParty(s, t);
  if (!t || !opp) return '';
  if (t.playerRole === 'defendant') {
    const cleared = `cleared: dignitas +${STAKES.cleared}`;
    if (t.charge === 'civil') return `${cleared}; if you lose: damages of 20% of your money (at least 5,000 denarii), dignitas −${-STAKES.civilLost}`;
    return `${cleared}; condemned: ${sentenceWords(s, sentenceYears(t.charge))}`;
  }
  const inf = informerCount(s) >= 4;
  return `convicted: dignitas +${convictionDignitas(s, opp)}, popularity ${inf ? `−3, ${factionName(s, 'optimates')} −3` : '+6'}, his house −45, ${factionName(s, opp.faction)} −8; acquitted: dignitas −${-STAKES.failed}, his house −25`;
}

function resolveTrialInner(s: GameState, approach: 'self' | 'advocate' | 'bribe', extra = 0): { won: boolean; text: string } {
  const t = s.player.trial!;
  if (!otherParty(s, t)?.alive) {
    const defending = t.playerRole === 'defendant';
    dropDeadTrial(s);
    return { won: false, text: defending ? 'Your accuser has died. The case is dropped.' : 'The defendant has died. The case is dropped.' };
  }
  const p = trialChance(s, approach, extra);
  const paid: string[] = [];
  if (approach === 'advocate' && !t.advocate) paid.push(fx.money(s, -advocateCost(s)));
  if (approach === 'bribe') {
    paid.push(fx.money(s, -bribeCost(s)));
    s.player.bribeRisk += 20 + 10 * (s.flags.juryBribes ?? 0);
    s.flags.juryBribes = (s.flags.juryBribes ?? 0) + 1;
  }
  s.player.trial = undefined;
  const won = rand(s) < p;
  const pc = player(s);
  const opp = s.people[t.playerRole === 'defendant' ? t.prosecutorId : t.defendantId] as Person | undefined;
  if (t.playerRole === 'defendant') {
    if (won) {
      s.stats.trialsWon++;
      const dig = fx.dignitas(s, STAKES.cleared);
      if (opp) {
        addOpinion(opp, -10, 'You beat his prosecution');
        opp.dignitas = Math.max(0, opp.dignitas - 10);
      }
      if (t.charge === 'repetundae') s.player.repetundaeRisk = 0;
      if (t.charge === 'ambitus') s.player.bribeRisk = 0;
      // a civil suit is heard by one judge (iudex) and his advisers: there is no jury to vote
      log(s, t.charge === 'civil' ? t.debt ? 'You win the civil suit: the judge gives you a year from the day he asked to find the money.' : 'You win the civil suit: the judge finds for you.' : `Acquitted of ${CHARGES[t.charge].name.toLowerCase()}! ${ACQUIT_LOG[courtKind(s, t.charge)]}`, 'good');
      return { won, text: fx.join(`${verdict(courtKind(s, t.charge), p, Math.abs(s.year * 12 + s.month))}${opp ? ` ${shortName(opp)} leaves the court humiliated (his dignitas −10, his opinion −10).` : ''}`, dig, ...paid) };
    }
    if (t.charge === 'civil') {
      const loan = t.debt ? s.player.debts?.find((d) => d.personId === t.prosecutorId) : undefined; // his own money, and no more than that (R835)
      const damages = loan ? loan.amount : Math.max(5_000, Math.round(Math.max(0, s.player.money) * 0.2));
      if (loan) s.player.debts = s.player.debts!.filter((d) => d !== loan);
      s.player.money -= damages;
      pc.dignitas = Math.max(0, pc.dignitas + STAKES.civilLost);
      if (opp) addOpinion(opp, 5, 'He won his suit against you');
      const txt = `${p > 0.7 ? 'The judge confers with his advisers, and finds against you, when your friends had already begun to congratulate you' : p < 0.4 ? 'The judge confers with his advisers, but not for long, and finds against you' : Math.abs(s.year) % 2 ? 'The judge writes for some time, reads it over to himself, and finds against you' : 'The judge confers with his advisers and finds against you'}. You pay ${loan ? `him the ${damages.toLocaleString()} denarii that you owed` : `${damages.toLocaleString()} denarii in damages`}, and the Forum enjoys it (dignitas −5).`;
      log(s, txt, 'bad');
      return { won, text: fx.join(txt, ...paid) };
    }
    const txt = exilePlayer(s, sentenceYears(t.charge), { by: t.prosecutorId }); // his accuser is the man he may write to from exile
    log(s, txt, 'bad');
    return { won, text: fx.join(txt, ...paid) };
  }
  // player prosecuting
  if (!opp) return { won: false, text: 'The defendant has died. The case is dropped.' };
  if (won) {
    s.stats.trialsWon++;
    // the first convictions make a name; an informer's tenth makes him rich and despised
    const n = informerCount(s);
    const got = [fx.dignitas(s, convictionDignitas(s, opp)), fx.popularity(s, n >= 4 ? -3 : 6)];
    if (n >= 4) {
      got.push(`${factionName(s, 'optimates')} −3`);
      addStanding(s, 'optimates', -3);
      if (!s.flags.delatorNamed) { s.flags.delatorNamed = 1; log(s, 'The Forum has a word for a man who lives by accusing others, and now it is yours: delator, informer. Juries trust you less, and each conviction earns you less.', 'bad'); }
    }
    strike(s, opp, 'exiled');
    exileNpc(s, opp);
    got.push(`his house −45, ${factionName(s, opp.faction)} −8`, ...paid);
    addRelation(s, opp.familyId, -45);
    addOpinion(opp, -60, 'You had him condemned');
    addStanding(s, opp.faction, -8);
    log(s, `You win your prosecution: ${shortName(opp)} is condemned and goes into exile.`, 'good');
    const seat = unseat(s, opp.id);
    if (seat) return { won, text: fx.join(`${CONVICTS[courtKind(s, t.charge)]} ${shortName(opp)} loses the seat he bought and flees Rome. ${seat}`, ...got) };
    return { won, text: fx.join(`${CONVICTS[courtKind(s, t.charge)]} ${shortName(opp)} flees Rome in disgrace, and every young advocate in the city wants to study your speech.`, ...got) };
  }
  if (t.charge !== 'civil') markAcquitted(s, opp, t.charge);
  const dig = fx.dignitas(s, STAKES.failed);
  addRelation(s, opp.familyId, -25);
  addOpinion(opp, -40, 'You prosecuted him');
  log(s, `Your prosecution of ${shortName(opp)} fails. He is acquitted — and will not forget.`, 'bad');
  // on thin evidence, the acquitted man may charge his accuser with calumnia, malicious prosecution (engine/calumnia.ts)
  if (t.charge !== 'civil' && t.strength < 40 && chance(s, 0.5)) s.pending.push({ eventId: 'calumnia', ctx: { oid: opp.id } });
  return { won, text: fx.join(`${WHO_ACQUITS[courtKind(s, t.charge)]} acquits ${shortName(opp)}. You have made a powerful enemy for nothing.`, dig, 'his house −25, his opinion −40', ...paid) };
}

// —— the verdict stands: a man acquitted is not tried twice on the same count ——
const verdictKey = (pid: string, charge: string) => `acquit_${charge}_${pid}`;
/** He went free on this charge. */
export const markAcquitted = (s: GameState, p: Person, charge: string): void => { s.flags[verdictKey(p.id, charge)] = s.year; };
/** The year this man was acquitted on this charge, if it still bars another. A magistracy held since is new
 *  matter (another province, another election), and may be charged. */
export function acquittedOn(s: GameState, p: Person, charge: string): number | undefined {
  const y = s.flags[verdictKey(p.id, charge)];
  return y !== undefined && !p.offices.some((o) => o.year > y) ? y : undefined;
}
/** What you would charge a senator with: extortion if he has governed, bribery if he has only been elected. */
export const chargeFor = (p: Person): 'repetundae' | 'ambitus' => (p.offices.some((o) => o.office === 'praetor' || o.office === 'consul') ? 'repetundae' : 'ambitus');
/** Why this man cannot be charged again, for the picker. */
export function doubleJeopardy(s: GameState, p: Person): string | undefined {
  const y = acquittedOn(s, p, chargeFor(p));
  return y === undefined ? undefined : `Acquitted of ${chargeFor(p) === 'repetundae' ? 'extortion' : 'bribery'} in ${yearLabel(y)}: he cannot be tried on that charge again`;
}

/** Plausible targets for a prosecution: ex-governors and magistrates, not the player's own house. */
export function prosecutionTargets(s: GameState): Person[] {
  return Object.values(s.people)
    // a magistrate in office or a governor with imperium cannot be charged until he lays it down
    .filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.senator && !s.families[p.familyId].isPlayer && p.offices.length > 0 && !wearsPurple(s, p) && !npcImmune(s, p))
    .sort((a, b) => b.dignitas - a.dignitas)
    .slice(0, 40);
}

/** The odds of convicting this man if you plead it yourself, unprepared, counting this case toward an informer's name. */
export function estimateConviction(s: GameState, p: Person, strength = evidenceAgainst(s, p)): number {
  const keep = s.player.trial;
  const pros = s.player.prosecutions;
  s.player.trial = { id: 'est', charge: 'ambitus', prosecutorId: s.playerId, defendantId: p.id, playerRole: 'prosecutor', strength, month: s.month, year: s.year, prepared: 0 };
  s.player.prosecutions = [...(pros ?? []), s.year];
  const odds = trialChance(s, 'self');
  s.player.trial = keep;
  s.player.prosecutions = pros;
  return odds;
}

export function evidenceAgainst(s: GameState, p: Person): number {
  // former governors and the corrupt are easier to convict
  let e = 30 + s.world.corruption / 3;
  if (p.offices.some((o) => o.office === 'praetor' || o.office === 'consul')) e += 10;
  if (p.traits.includes('greedy')) e += 15;
  if (p.traits.includes('honest')) e -= 20;
  if (p.traits.includes('deceitful')) e += 5;
  e += 10 * dirtW(s, p); // what he holds against him (indicia.ts)
  if (s.sflags.witnessAgainst === p.id) e += 25;
  return clamp(Math.round(e), 5, 95);
}
