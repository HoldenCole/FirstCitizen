// The Senate as a court. Under the emperors the Fathers tried treason (maiestas) themselves, and every senator was
// asked his opinion (sententia) in turn. In AD 21 the knight Clutorius Priscus, who had written an elegy for Drusus
// while the prince lay sick, was tried: the consul-elect Haterius Agrippa proposed death; Manius Lepidus asked for
// exile instead, and only one man followed him. Priscus was strangled in the prison that day, and Tiberius complained
// of the haste "with his usual ambiguity", praising Lepidus without blaming Haterius (Tacitus, Annals 3.49-51). In
// AD 62 the praetor Antistius was tried for verses mocking Nero read at a dinner; the consul-elect Junius Marullus
// proposed death "in the ancestral way", Thrasea Paetus proposed an island and confiscation, and the House followed
// Thrasea; Nero wrote that he was displeased, and let it stand (Annals 14.48-49). Thrasea had already walked out of
// the Senate rather than vote thanks for Agrippina's murder, which "made danger for himself and gave the others no
// start of freedom" (Annals 14.12). Seven years later his accuser Cossutianus Capito read that walkout back to the
// House as treason (Annals 16.21-22). The other charges here are Libo Drusus' astrologers (AD 16, Annals 2.27-32),
// Granius Marcellus' statue of Augustus (AD 15, Annals 1.74) and Cremutius Cordus' history (AD 25, Annals 4.34-35).
// This module is the player voting on another man's life; treason charged against the player himself is in
// amicusCaesaris.ts and courts.ts, and both meet the walkout again here (maiestas_cited, maiestas_echo).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import { addOpinion, addRelation, age, gentes, log, player, shortName, signed, yearLabel } from './util';
import { killPerson } from './family';
import { exileNpc, npcImmune, scheduleTrial, trialWhen, trialChance } from './courts';
import { npcGovernors } from './provstate';
import { enemyOf, remember } from './rivalState';
import { reigningPrinceps } from './court';
import { addBond, BREACH, bonded, breach } from './bonds';
import * as fx from './effects';
import { realMan } from './historyLock';

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;

/** How a Caesar takes a treason trial: 'harsh' wants blood, 'mild' dislikes the trials, 'ambiguous' will not say. */
export type Temper = 'harsh' | 'ambiguous' | 'mild';
export function temperOf(pr: Person | undefined): Temper {
  if (!pr) return 'ambiguous';
  if (pr.hist === 'tiberius_c' || pr.hist === 'claudius_e') return 'ambiguous'; // Tiberius' "usual ambiguity"; Claudius swayed by his wives and freedmen
  if (pr.hist === 'trajan_f') return 'mild'; // he swore to put no senator to death (Pliny, Panegyricus 42)
  const t = pr.traits;
  if (t.includes('wrathful') || t.includes('deceitful')) return 'harsh';
  if (t.includes('honest') || t.includes('pious') || t.includes('calm') || t.includes('generous')) return 'mild';
  return 'ambiguous';
}

/** Caesar's opinion of you after each sententia, by his temper. */
export const CAESAR: Record<Temper, { death: number; exileWon: number; exileLost: number; walkout: number }> = {
  harsh: { death: 8, exileWon: -8, exileLost: -10, walkout: -20 },
  ambiguous: { death: 3, exileWon: 4, exileLost: -2, walkout: -15 },
  mild: { death: -5, exileWon: 6, exileLost: 4, walkout: -10 },
};
/** How hard the House is to move from death to exile: fear of a harsh Caesar keeps men in their seats. */
export const EXILE_DIFFICULTY: Record<Temper, number> = { harsh: 12, ambiguous: 10, mild: 7 };
/** Trials come oftener under a harsh Caesar, seldom under a mild one. */
const TEMPER_RATE: Record<Temper, number> = { harsh: 1.5, ambiguous: 1, mild: 0.3 };

export const MAIESTAS_GAP = 48;
export const HOUSE_GRUDGE = -25;
export const SAVED_OPINION = 30;
export const SAVED_HOUSE = 15;
export const TRIED_HOUSE = 10;
export const PROPOSER_SNUB = -10;
export const EXILE_YEARS = 10;
export const WON_DIGNITAS = 6;
export const LOST_DIGNITAS = 2;
export const WALKOUT_DIGNITAS = 4;
export const WALKOUT_TRAD = 3;
/** The walkout read back at a later treason trial. */
export const OWN_EDGE = -0.08;
export const OWN_DIGNITAS = 4;
export const ILL_EDGE = -0.12;
export const ILL_DIGNITAS = -3;
/** The emperor turns: an informer charges you, and the walkout is his case. */
export const ECHO_MIN_YEARS = 3;
export const ECHO_OPINION = -20;
export const ECHO_STRENGTH = 65;
export const PLEA_STRENGTH = 75;
export const PARDON_DIGNITAS = -8;
export const PARDON_OPINION = 10;
/** A condemned man's sentence for treason (courts.ts resolveTrial and exilePlayer). */
const CONDEMNED = 'exile for 8 years, a fine of 35% of your money, dignitas −40%, popularity −15';

/** Each month, once the gap has passed: the chance a treason trial comes before the House. */
export const maiestasChance = (pr: Person | undefined) => 0.015 * TEMPER_RATE[temperOf(pr)];
/** Your motion for exile: an oratory check against the House's fear. */
export const exileOdds = (s: GameState) => fx.checkChance(s, 'oratory', EXILE_DIFFICULTY[temperOf(reigningPrinceps(s))]);
/** Each month, once Caesar has turned against a man who walked out on him. */
export const echoChance = (pr: Person) => clamp((-pr.opinion - 10) / 1000, 0.01, 0.05);
/** A letter begging pardon: his feeling for you, and how well you write. */
export const pardonOdds = (s: GameState) => clamp(0.2 + (reigningPrinceps(s)?.opinion ?? 0) / 150 + fx.checkChance(s, 'oratory', 10) * 0.2, 0.05, 0.6);
/** Claiming you were ill that day: will anyone who saw you walk out say so? */
export const illOdds = (s: GameState) => fx.checkChance(s, 'intrigue', 9);

/** The man now playing has walked out of a treason trial (other modules may read this). */
export const walkedOut = (s: GameState): boolean => s.sflags.maiestasWalkoutBy === s.playerId;

/** Bound to your house by marriage: his wife is of your house, or he is your wife's father. */
function tied(s: GameState, p: Person): boolean {
  const pc = player(s);
  const wife = pc.spouseId ? s.people[pc.spouseId] : undefined;
  return (!!p.spouseId && s.people[p.spouseId]?.familyId === s.playerFamilyId) || (!!wife && p.childrenIds.includes(wife.id));
}
const accusable = (s: GameState, pr: Person, p: Person) =>
  p.alive && !p.exiled && p.gender === 'm' && !p.hist && !realMan(s, p) && p.id !== s.playerId && p.id !== pr.id && p.id !== s.sflags.pretender && p.familyId !== pr.familyId
  && !!s.families[p.familyId] && !s.families[p.familyId].isPlayer && !tied(s, p);
/** Senators who may stand accused: not a magistrate in office or a governor (courts.ts npcImmune), not the consul-elect who must speak first. */
export const senatorPool = (s: GameState, pr: Person): Person[] => Object.values(s.people).filter((p) => accusable(s, pr, p) && p.senator && age(s, p) >= 25
  && !npcImmune(s, p) && !(s.electedNext?.consul ?? []).includes(p.id));
/** Knights of the senatorial houses who write: a poet like Priscus, a historian like Cremutius. */
export const poetPool = (s: GameState, pr: Person): Person[] => Object.values(s.people).filter((p) => accusable(s, pr, p) && !p.senator && age(s, p) >= 20 && age(s, p) <= 60);

/** The man asked first: the consul-elect if there is one, else the senior consular of another house who is in Rome. */
function proposer(s: GameState, pr: Person, a: Person): { id: string; role: string } {
  const abroad = new Set(Object.values(npcGovernors(s)).map((g) => g.id));
  const ok = (p?: Person): p is Person => !!p && p.alive && !p.exiled && p.id !== s.playerId && p.id !== a.id && p.id !== pr.id && p.id !== s.sflags.pretender
    && !abroad.has(p.id) && p.familyId !== s.playerFamilyId && p.familyId !== a.familyId;
  const ce = (s.electedNext?.consul ?? []).map((id) => s.people[id]).find(ok);
  if (ce) return { id: ce.id, role: 'the consul-elect' };
  const old = Object.values(s.people).filter((p) => ok(p) && p.senator && p.gender === 'm' && p.offices.some((o) => o.office === 'consul')).sort((x, y) => y.dignitas - x.dignitas)[0];
  return old ? { id: old.id, role: 'the senior consular' } : { id: '', role: '' };
}

const citeDue = (s: GameState): boolean => {
  const t = s.player.trial;
  return !!t && t.charge === 'maiestas' && t.playerRole === 'defendant' && walkedOut(s) && s.sflags.maiestasCited !== t.id
    && s.year - (s.flags.maiestasWalkoutYear ?? -9999) <= 25 && !!s.people[t.prosecutorId]?.alive
    && !s.pending.some((e) => e.eventId === 'trial_speech' || e.eventId === 'trial_verdict');
};
const echoDue = (s: GameState, pr: Person): boolean => walkedOut(s) && s.sflags.maiestasWalkoutOn === pr.id && !s.flags.maiestasEcho && !s.player.trial
  && s.year - (s.flags.maiestasWalkoutYear ?? s.year) >= ECHO_MIN_YEARS && pr.opinion <= ECHO_OPINION && temperOf(pr) !== 'mild';

export function maiestasMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled || s.pending.some((e) => e.eventId.startsWith('maiestas_'))) return;
  // A treason trial of your own, with the walkout on record: the accuser reads it out. Like the eve of a trial
  // (courtsEve.ts) this belongs to the trial, so it is queued ahead of the trial day whatever else the month holds.
  if (citeDue(s)) {
    const t = s.player.trial!;
    s.sflags.maiestasCited = t.id;
    s.pending.unshift({ eventId: 'maiestas_cited', ctx: { tid: t.id } });
    return;
  }
  if (s.pending.length) return;
  const pr = reigningPrinceps(s);
  if (!pr) return;
  // Caesar has turned against the man who walked out on him: an informer takes the hint.
  if (echoDue(s, pr) && chance(s, echoChance(pr))) {
    const d = enemyOf(s, (p) => p.id !== pr.id);
    if (d) { s.flags.maiestasEcho = 1; s.pending.push({ eventId: 'maiestas_echo', ctx: { pid: pr.id, did: d.id } }); return; }
  }
  if (!pc.senator || !s.player.inRome || s.year < 14 || s.year > 235 || s.player.trial) return;
  if (pc.currentOffice === 'consul' || (s.electedNext?.consul ?? []).includes(pc.id)) return; // you preside, or you speak first
  if (s.flags.maiestasAt !== undefined && s.stats.monthsPlayed - s.flags.maiestasAt < MAIESTAS_GAP) return;
  if (!chance(s, maiestasChance(pr))) return;
  const sens = senatorPool(s, pr);
  const poets = poetPool(s, pr);
  if (!sens.length && !poets.length) return;
  const poet = poets.length > 0 && (!sens.length || chance(s, 0.35));
  const a = pick(s, poet ? poets : sens);
  const kind = poet ? pick(s, ['elegy', 'history']) : pick(s, s.year >= 15 ? ['verses', 'astrologer', 'statue'] : ['verses', 'astrologer']);
  const pp = proposer(s, pr, a);
  s.flags.maiestasAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'maiestas_sententia', ctx: { pid: pr.id, aid: a.id, kind, cid: pp.id, role: pp.role } });
}

const A = (s: GameState, c: Ctx) => s.people[String(c.aid)];
const C = (s: GameState, c: Ctx): Person | undefined => (c.cid ? s.people[String(c.cid)] : undefined);
const prName = (s: GameState, c: Ctx) => { const p = s.people[String(c.pid)]; return p ? shortName(p) : 'Caesar'; };
const house = (s: GameState, p: Person) => gentes(s.families[p.familyId]?.nomen ?? p.nomen);
const temperNow = (s: GameState) => temperOf(reigningPrinceps(s));
const stillCaesar = (s: GameState, c: Ctx) => reigningPrinceps(s)?.id === String(c.pid);

const CHARGE: Record<string, (a: string, h: string, p: string) => string> = {
  verses: (a, h, p) => `${a} of the ${h}, a senator, is accused of treason: at a crowded dinner he recited verses of his own that made ${p} ridiculous, and one of the guests wrote them down.`,
  astrologer: (a, h, p) => `${a} of the ${h}, a senator, is accused of treason: his freedman swears that he asked the Chaldaeans how long ${p} would live, and whether his own stars promised more.`,
  statue: (a, h) => `${a} of the ${h}, a senator, is accused of treason: he had the head struck off a statue of the deified Augustus in his garden, to set another head on its shoulders.`,
  elegy: (a, h) => `${a} of the ${h}, a knight who writes verses, is accused of treason. When a prince of Caesar's house lay sick last winter, he wrote an elegy on the young man's death, to have it ready for the reward, and read it aloud to a room of ladies at a friend's house. The prince recovered.`,
  history: (a, h) => `${a} of the ${h}, a knight who writes history, is accused of treason: his annals praise Brutus and call Cassius "the last of the Romans".`,
};
const TEMPER_LINE: Record<Temper, (p: string) => string> = {
  harsh: (p) => `Everyone knows that ${p} reads the list of how each man spoke.`,
  ambiguous: (p) => `No one can tell what ${p} wants, and that is the danger.`,
  mild: (p) => `${p} has let it be known that he dislikes these trials; he may yet use his tribune's power to stop an execution.`,
};
function precedent(s: GameState): string {
  const out: string[] = [];
  if (s.year > 21) out.push('When the knight Clutorius Priscus was tried for an elegy written too soon, Manius Lepidus asked for exile instead of death; one man followed him, and Priscus was strangled in the prison that afternoon.');
  if (s.year > 62) out.push('Forty years later Thrasea Paetus asked the same for the praetor Antistius, and carried the House.');
  if (s.year > 59) out.push('Thrasea once simply rose and walked out.');
  return out.join(' ');
}

/** The House has voted death. A mild Caesar stops it with his tribune's power and the man goes to an island; otherwise he dies that day. */
function condemn(s: GameState, c: Ctx): string {
  const a = A(s, c);
  if (temperNow(s) === 'mild') {
    exileNpc(s, a, EXILE_YEARS);
    log(s, `${shortName(a)} is condemned for treason; ${prName(s, c)} commutes the sentence to exile.`, 'politics');
    return `${prName(s, c)} uses his tribune's power to stop the execution: ${shortName(a)} is sent to an island instead`;
  }
  killPerson(s, a, ', strangled in the Tullianum on the sentence of the Senate');
  log(s, `${shortName(a)} is condemned for treason by the Senate and strangled in the prison.`, 'politics');
  return `${shortName(a)} is taken down to the Tullianum and strangled before nightfall`;
}
const fateHint = (s: GameState) => (temperNow(s) === 'mild' ? 'Caesar commutes it to exile on an island' : 'he is strangled in the prison that day');
const caesarOp = (s: GameState, c: Ctx, d: number, why: string): string => {
  const pr = s.people[String(c.pid)];
  if (!pr) return '';
  addOpinion(pr, d, why);
  return `Caesar's opinion ${signed(d)}, now ${pr.opinion < 0 ? `−${-pr.opinion}` : pr.opinion}`;
};
const boundWarn = (s: GameState, c: Ctx) => (c.aid && bonded(s, String(c.aid)) ? `. You are bound to him: this breaks faith (his opinion ${signed(BREACH.opinion)}, his house ${signed(BREACH.house)}, dignitas ${signed(BREACH.dignitas)}, your other friends ${signed(BREACH.others)})` : '');
const edge = (s: GameState, d: number): string => {
  const t = s.player.trial;
  if (!t) return '';
  t.edge = (t.edge ?? 0) + d;
  return `your chance at trial ${d >= 0 ? '+' : '−'}${Math.round(Math.abs(d) * 100)}%, now ${pct(trialChance(s, 'self'))}`;
};
const walkoutWho = (s: GameState) => s.sflags.maiestasWalkoutOf || 'a man accused of treason';
const walkoutYears = (s: GameState) => Math.max(1, s.year - (s.flags.maiestasWalkoutYear ?? s.year));

const EV: Record<string, EventDef> = {
  maiestas_sententia: {
    id: 'maiestas_sententia', image: '🏛', title: (s, c) => `Maiestas: the Trial of ${A(s, c) ? shortName(A(s, c)) : 'a Senator'}`,
    valid: (s, c) => stillCaesar(s, c) && !!A(s, c)?.alive && !A(s, c).exiled && player(s).senator && s.player.inRome,
    text: (s, c) => {
      const a = A(s, c), p = prName(s, c), cd = C(s, c);
      const charge = (CHARGE[String(c.kind)] ?? CHARGE.verses)(shortName(a), house(s, a), p);
      const first = cd ? `${shortName(cd)}, ${String(c.role)}, is asked first` : 'The consul-elect is asked first';
      return `${charge}\n\nThe Senate sits as a court. ${first}, and proposes the penalty of the ancestors: death. ${TEMPER_LINE[temperNow(s)](p)} The consul turns to you: "${player(s).praenomen}, quid censes?" What is your opinion?${precedent(s) ? `\n\n${precedent(s)}` : ''}`;
    },
    options: [
      { label: 'Agree with the first speaker: death.',
        hint: (s, c) => `The House votes death and ${fateHint(s)}; his house becomes your enemy (relation ${signed(HOUSE_GRUDGE)}, and they remember it); Caesar's opinion ${signed(CAESAR[temperNow(s)].death)}${temperNow(s) === 'mild' ? ' (he dislikes the haste)' : ''}${boundWarn(s, c)}`,
        effect: (s, c) => {
          const a = A(s, c), t = temperNow(s);
          const br = breach(s, a.id, 'you voted for his death in the Senate');
          addRelation(s, a.familyId, HOUSE_GRUDGE);
          remember(s, a.familyId, `you voted for the death of ${shortName(a)} when the Senate tried him for treason`, 'court');
          const op = caesarOp(s, c, CAESAR[t].death, t === 'mild' ? 'You were quick to vote a man\'s death' : 'You voted death in a treason trial');
          return fx.join(br, `You stand and say one word: "Mortem." The benches behind you rise to cross the floor`, condemn(s, c), `the ${house(s, a)} ${signed(HOUSE_GRUDGE)}, and they will remember`, op);
        } },
      { label: 'Propose exile on an island instead, as Lepidus did.', labelFn: (s) => (s.year > 21 ? 'Propose exile on an island instead, as Lepidus did.' : 'Propose exile on an island instead.'),
        hint: (s, c) => {
          const t = temperNow(s), cd = C(s, c);
          return `Oratory check ${pct(exileOdds(s))}: if the House follows you he lives, exiled to an island for ${EXILE_YEARS} years (his opinion +${SAVED_OPINION}, his house +${SAVED_HOUSE}, and he owes you his life), dignitas +${WON_DIGNITAS}, Caesar's opinion ${signed(CAESAR[t].exileWon)}${cd ? `, ${shortName(cd)}'s opinion ${signed(PROPOSER_SNUB)}` : ''}; if not, ${fateHint(s)} (his house +${TRIED_HOUSE} for trying), dignitas +${LOST_DIGNITAS}, Caesar's opinion ${signed(CAESAR[t].exileLost)}`;
        },
        effect: (s, c) => {
          const a = A(s, c), t = temperNow(s), cd = C(s, c);
          const intro = 'You speak of the clemency of Caesar, and of the laws, which give exile and the loss of goods for this';
          if (fx.roll(s, exileOdds(s))) {
            exileNpc(s, a, EXILE_YEARS);
            addOpinion(a, SAVED_OPINION, 'You saved his life in the Senate');
            addRelation(s, a.familyId, SAVED_HOUSE);
            addBond(s, 'beneficium', a.id, 'you saved his life when the Senate tried him for treason');
            if (cd) addOpinion(cd, PROPOSER_SNUB, 'You turned the House against his sententia');
            log(s, `The Senate follows your motion: ${shortName(a)} goes into exile instead of to his death.`, 'politics');
            return fx.join(intro, `Man after man rises to cross to your side. ${shortName(a)} will live, on an island, for ${EXILE_YEARS} years`, `his opinion +${SAVED_OPINION}, the ${house(s, a)} +${SAVED_HOUSE}; he owes you his life`, fx.dignitas(s, WON_DIGNITAS), caesarOp(s, c, CAESAR[t].exileWon, 'You turned the Senate to mercy'), cd ? `${shortName(cd)}'s opinion ${signed(PROPOSER_SNUB)}` : '');
          }
          addRelation(s, a.familyId, TRIED_HOUSE);
          return fx.join(intro, 'One man crosses the floor to stand with you. The rest stay where they are', condemn(s, c), `the ${house(s, a)} +${TRIED_HOUSE}`, fx.dignitas(s, LOST_DIGNITAS), caesarOp(s, c, CAESAR[t].exileLost, 'You spoke for mercy in a treason trial'));
        } },
      { label: 'Rise and walk out of the Curia without a word, as Thrasea did.', labelFn: (s) => (s.year > 59 ? 'Rise and walk out of the Curia without a word, as Thrasea did.' : 'Rise and walk out of the Curia without a word.'),
        hint: (s) => `The House votes without you and ${fateHint(s)}; Caesar's opinion ${signed(CAESAR[temperNow(s)].walkout)}; dignitas +${WALKOUT_DIGNITAS}; standing with the Traditionalists +${WALKOUT_TRAD}. It is written down: an accuser may read it back to the Senate one day`,
        effect: (s, c) => {
          const a = A(s, c), t = temperNow(s);
          s.sflags.maiestasWalkoutBy = s.playerId;
          s.sflags.maiestasWalkoutOn = String(c.pid);
          s.sflags.maiestasWalkoutOf = shortName(a);
          s.flags.maiestasWalkoutYear = s.year;
          delete s.flags.maiestasEcho;
          delete s.sflags.maiestasCited;
          log(s, `You walked out of the Senate rather than give your opinion on ${shortName(a)}. ${prName(s, c)} has been told.`, 'politics');
          return fx.join('You gather your toga and walk the length of the Curia to the bronze doors. No one follows. Behind you the consul calls the next name', condemn(s, c), caesarOp(s, c, CAESAR[t].walkout, 'You walked out of the Senate rather than vote'), fx.dignitas(s, WALKOUT_DIGNITAS), fx.standing(s, 'optimates', WALKOUT_TRAD));
        } },
    ],
  },
  maiestas_cited: {
    id: 'maiestas_cited', image: '🚪', title: () => 'The Empty Seat',
    valid: (s, c) => s.player.trial?.id === String(c.tid),
    text: (s) => {
      const t = s.player.trial;
      const acc = t ? s.people[t.prosecutorId] : undefined;
      return `${acc ? shortName(acc) : 'Your accuser'} has found more than the charge. He will remind the Fathers that in ${yearLabel(s.flags.maiestasWalkoutYear ?? s.year)} you walked out of the Curia rather than give your opinion on ${walkoutWho(s)}. "A man who will not sit with the Senate has already passed judgement on it, and on Caesar."${t ? ` Your chance at trial now: ${pct(trialChance(s, 'self'))}.` : ''}`;
    },
    options: [
      { label: 'Own it: you would not vote on a man\'s life to please anyone.', hint: () => `Dignitas +${OWN_DIGNITAS}; your chance at trial −${Math.round(-OWN_EDGE * 100)}%`,
        effect: (s) => fx.join('"I walked out, and I would walk out again." Half the House looks at the floor', fx.dignitas(s, OWN_DIGNITAS), edge(s, OWN_EDGE)) },
      { label: 'Say you were taken ill that morning.', hint: (s) => `Intrigue check ${pct(illOdds(s))}: the point falls flat (your chance unchanged); otherwise men who saw you go stand up and say so (your chance −${Math.round(-ILL_EDGE * 100)}%, dignitas ${signed(ILL_DIGNITAS)})`,
        effect: (s) => (fx.roll(s, illOdds(s))
          ? 'Your doctor swears to a fever, and the point falls flat'
          : fx.join('Three senators remember exactly how briskly you walked', edge(s, ILL_EDGE), fx.dignitas(s, ILL_DIGNITAS))) },
    ],
  },
  maiestas_echo: {
    id: 'maiestas_echo', image: '📜', title: () => 'The Walkout Remembered',
    valid: (s, c) => stillCaesar(s, c) && !!s.people[String(c.did)]?.alive && !s.player.trial && walkedOut(s),
    text: (s, c) => {
      const d = s.people[String(c.did)];
      return `${d ? shortName(d) : 'A senator'} rises in the Senate to lay a charge of treason (maiestas) against you, and the heart of it is a day ${walkoutYears(s)} year${walkoutYears(s) > 1 ? 's' : ''} ago. "When this House sat in judgement on ${walkoutWho(s)}, he would not give his opinion. He got up and walked out, as if the Senate's justice were beneath him and Caesar's peace a thing to be ashamed of. He sits apart. He despises us."${s.year > 66 ? ' It is the speech Cossutianus Capito made against Thrasea Paetus, almost word for word.' : ''}\n\n${prName(s, c)} has not stopped him. A word from the Palatine would have.`;
    },
    options: [
      { label: 'Answer the charge before the Fathers.', hint: (s) => `A treason trial ${trialWhen(s)} on strong evidence (${ECHO_STRENGTH} of 100). If you are condemned: ${CONDEMNED}`,
        effect: (s, c) => {
          scheduleTrial(s, { charge: 'maiestas', prosecutorId: String(c.did), defendantId: s.playerId, playerRole: 'defendant', strength: ECHO_STRENGTH });
          s.sflags.maiestasCited = s.player.trial!.id;
          return `You will answer him before the Fathers ${trialWhen(s)}. The charge is treason, and the evidence is your own empty seat.`;
        } },
      { label: 'Write to Caesar and beg his pardon.', hint: (s) => `Dignitas ${signed(PARDON_DIGNITAS)} either way; ${pct(pardonOdds(s))} he stops the charge (Caesar's opinion +${PARDON_OPINION}); otherwise your letter is read to the House as a confession and the trial goes ahead ${trialWhen(s)} on evidence of ${PLEA_STRENGTH} of 100 (if condemned: ${CONDEMNED})`,
        effect: (s, c) => {
          const p = pardonOdds(s);
          const humbled = fx.dignitas(s, PARDON_DIGNITAS);
          if (fx.roll(s, p)) return fx.join('A note comes down from the Palatine, and the charge is not heard of again', humbled, caesarOp(s, c, PARDON_OPINION, 'You begged his pardon'));
          scheduleTrial(s, { charge: 'maiestas', prosecutorId: String(c.did), defendantId: s.playerId, playerRole: 'defendant', strength: PLEA_STRENGTH });
          s.sflags.maiestasCited = s.player.trial!.id;
          return fx.join('Caesar sends your letter to the Senate, to be read aloud. Your accuser reads it slowly', humbled);
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
