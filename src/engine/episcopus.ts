// The bishop's court. Constantine let a party to a civil suit take it to the bishop's hearing, the episcopalis audientia,
// even after it had begun before a judge, and what the bishop decided was to be held as sacred (Codex Theodosianus 1.27.1,
// AD 318); in 333 he wrote that either side could take it there against the other's will, and that the bishop's sentence
// admitted no appeal (Constitutiones Sirmondianae 1). From 398 a bishop judged only parties who both consented (Codex
// Justinianus 1.4.7). Augustine lost whole mornings to petty suits, some days fasting until evening, and said he would
// rather work with his hands like a monk (Possidius, Life of Augustine 19; Augustine, On the Work of Monks 29.37). Ambrose
// would not give up to an imperial official a widow's money deposited in the church of Ticinum (De officiis 2.29.150-151).
// The governor's court meant fees: the "rapacious hands" of his officials, which Constantine threatened to cut off
// (CTh 1.16.7, 331).
// Sanctuary. Debtors and runaways fled to the altar, and the bishop pleaded for them: Augustine borrowed seventeen solidi
// to pay off the creditors of a man named Fascius who had fled into his church (Augustine, Letter 268). The first laws cut
// asylum back: a debtor of the treasury was to be dragged out, or the bishop who hid him pay (CTh 9.45.1, 392), and from
// 398 clergy who would not give up a debtor paid his debts themselves (CTh 9.45.3). Only later did the law guard the
// refugee: fifty paces of sanctuary round the church (Constitutiones Sirmondianae 13, 419), and death for whoever dragged
// him out (CTh 9.45.4, 431). Before that it was a scandal and a sin, and a bishop could bar even an emperor from communion
// until he did penance: Ambrose kept Theodosius from the sacrament after the massacre at Thessalonica in 390 (Ambrose,
// Letter 51 [extra coll. 11]; On the Death of Theodosius 34).
// Freedom before the altar: a master might free his slave in church before the bishop and the people, and the freedman
// was a Roman citizen at once (Codex Justinianus 1.13.1, 316; CTh 4.7.1, 321). A pagan of the old families met the new
// power as Symmachus did: with courtesy, and without conviction.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick, randInt } from './rng';
import * as fx from './effects';
import { aOrAn, age, netWorth, player, rankOf } from './util';
import { factionName } from './factionNames';
import { isChristian, rel } from './religionState';
import { christianStatus, patron } from './faithState';
import { pietas } from './religion';
import { offScriptRuler } from './timeline';
import { favour, merit } from './faith';
import { churchRank } from './christianEmpire';
import { household } from './householdState';
import { PROPERTY_TYPES } from '../data/world';

type Ctx = Record<string, string | number>;

/** months between the bishop's scenes */
export const EPISC_COOLDOWN = 36;
const EPISC_CHANCE = 0.02;

const pct = (x: number) => `${Math.round(x * 100)}%`;
const fmt = (n: number) => n.toLocaleString('en-US');
const r100 = (n: number) => Math.max(100, Math.round(n / 100) * 100);

/** Constantine's law of 318, while the Church has the emperor's favour (this module's years are AD 318-420) */
export const bishopsCourtOpen = (s: GameState) => s.year >= 318 && s.year <= 420 && christianStatus(s) >= 3;
const live = (s: GameState) => christianStatus(s) >= 3 && !player(s).exiled;
/** from 398 a bishop judges only parties who both consent (Codex Justinianus 1.4.7), and clergy who keep a debtor pay his debts (CTh 9.45.3) */
export const after398 = (s: GameState) => s.year >= 398;

/** The bishop's verdict: a Christian, a name for piety and a friend of the Church get the benefit of the doubt. */
export function hearingOdds(s: GameState): number {
  const r = rel(s);
  return clamp(0.3 + (isChristian(s) ? 0.15 : 0) + r.pietas / 400 + (r.favour ?? 0) / 400, 0.1, 0.85);
}
/** The governor's court: rank and friends carry it. */
export const courtOdds = (s: GameState): number => clamp(0.4 + rankOf(s, player(s)) * 0.06 + s.player.influence / 400, 0.3, 0.85);
/** an advocate, and the fees of the governor's office */
export const courtFees = (claim: number) => Math.max(300, Math.round((claim * 0.25) / 50) * 50);
/** what he takes to drop his complaint before the hearing: half */
export const settleCost = (claim: number) => Math.round(claim / 2 / 50) * 50;
const cash = (s: GameState) => Math.max(0, s.player.money);
/** What a lost suit takes: his claim, or all the money you have left if that is less (the officials who carry out the
 *  sentence seize coin, not land). `spent` is what the suit has cost you already: the court's fees. */
export const lossOf = (s: GameState, claim: number, spent = 0) => Math.max(0, Math.min(claim, cash(s) - spent));
/** "1,600 denarii", or "all the money you have left (200 of the 1,600 denarii he claims)". */
const lossText = (s: GameState, claim: number, spent = 0) => {
  const x = lossOf(s, claim, spent);
  return x >= claim ? `${fmt(claim)} denarii` : `all the money you have left (${fmt(x)} of the ${fmt(claim)} denarii he claims)`;
};
const pay = (s: GameState, n: number) => (n > 0 ? fx.money(s, -n) : '');
/** the Christians' regard lost by going to the governor: defiance of the emperor's law before 398, your right after it */
export const secularRegard = (s: GameState) => (after398(s) ? 4 : 8);
/** the Christians' regard lost by dragging a man from the altar: more once the Church is the Church of the Empire */
export const dragRegard = (s: GameState) => (christianStatus(s) >= 4 ? 12 : 8);
/** the chance a man in sanctuary gives himself up within the month */
export const WAIT_ODDS = 0.5;
/** standing in the Church as merit() will add it (Saint Peter's clients rise a quarter faster); nothing for a pagan */
export const churchGain = (s: GameState, d: number) => (!isChristian(s) ? 0 : patron(s) === 'peter' && d > 0 ? Math.round(d * 1.25) : d);
const churchLine = (s: GameState, d: number) => (isChristian(s) ? `; standing in the Church ${d > 0 ? '+' : '−'}${Math.abs(churchGain(s, d))}` : '');

const FREE_NAMES = ['Crescens', 'Restitutus', 'Rogatianus', 'Saturninus', 'Victorinus', 'Felicianus', 'Honoratus', 'Maximinus'];
const SLAVE_NAMES = ['Felix', 'Eutychus', 'Fortunatus', 'Victor', 'Primus', 'Ianuarius', 'Successus', 'Theodulus', 'Cyriacus', 'Zosimus'];
const TRADES = ['baker', 'shoemaker', 'carter', 'fuller', 'wine-seller', 'smith'];
/** a slave of the house, and what another man to do his work would cost */
const JOBS: { job: string; value: number }[] = [
  { job: 'your doorkeeper', value: 1200 },
  { job: 'one of your litter-bearers', value: 1600 },
  { job: 'your cook', value: 2400 },
  { job: 'the groom who keeps your mules', value: 1400 },
  { job: 'your gardener', value: 1300 },
];

export function episcopusMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled || !s.player.inRome) return;
  if (!bishopsCourtOpen(s) || s.princepsId === s.playerId || s.player.soldier || s.player.command || s.player.staffPost) return;
  if (churchRank(s) >= 4 || age(s, pc) < 20 || netWorth(s) < 5000) return; // a bishop is the court; a boy or a poor man has no tenants
  if (s.flags.episcopusAt !== undefined && s.stats.monthsPlayed - s.flags.episcopusAt < EPISC_COOLDOWN) return;
  if (!chance(s, EPISC_CHANCE)) return;
  s.flags.episcopusAt = s.stats.monthsPlayed;
  // who could sue you: a neighbour only if you hold land in the country, a tenant if you let land or a tenement, a freedman if your house has them
  const rural = s.player.properties.some((p) => PROPERTY_TYPES[p.type]?.rural);
  const land = s.player.properties.find((p) => (PROPERTY_TYPES[p.type]?.rural && p.labour !== 'slaves') || p.type === 'insula');
  const freedmen = household(s).some((x) => x.freed) || ['heir', 'patrician', 'nobilis'].includes(s.sflags.background);
  const suitors = [...(rural ? ['neighbour'] : []), ...(land ? ['tenant'] : []), ...(freedmen ? ['freedman'] : [])];
  const scene = pick(s, (['hearing', 'asylum', 'manumit'] as const).filter((k) => k !== s.sflags.episcopusLast && (k !== 'hearing' || suitors.length > 0)));
  s.sflags.episcopusLast = scene;
  const sum = r100((clamp(netWorth(s) * 0.02, 800, 4000) * randInt(s, 7, 13)) / 10);
  if (scene === 'hearing') {
    const who = pick(s, suitors);
    const name = who === 'freedman' ? `${pc.nomen} ${pick(s, SLAVE_NAMES)}` : pick(s, FREE_NAMES);
    s.pending.push({ eventId: 'episc_hearing', ctx: { who, name, claim: sum, rural: land && land.type !== 'insula' ? 1 : 0 } });
  } else if (scene === 'asylum') {
    if (chance(s, 0.5)) s.pending.push({ eventId: 'episc_asylum', ctx: { kind: 'debtor', name: pick(s, FREE_NAMES), trade: pick(s, TRADES), sum: r100(sum * 0.75) } });
    else { const j = pick(s, JOBS); s.pending.push({ eventId: 'episc_asylum', ctx: { kind: 'slave', name: pick(s, SLAVE_NAMES), job: j.job, sum: j.value } }); }
  } else {
    const j = pick(s, JOBS);
    s.pending.push({ eventId: 'episc_manumit', ctx: { name: pick(s, SLAVE_NAMES), job: j.job, sum: j.value, years: randInt(s, 8, 25) } });
  }
}

const N = (c: Ctx) => String(c.name ?? 'He');
const CL = (c: Ctx) => Number(c.claim ?? 0);
const SUM = (c: Ctx) => Number(c.sum ?? 0);
const half = (c: Ctx) => Math.round(SUM(c) / 2);
const debtor = (c: Ctx) => c.kind === 'debtor';
const JOB = (c: Ctx) => String(c.job ?? 'a slave of your house');
const hall = (s: GameState) => (s.player.inRome ? 'the bishop of Rome, in his hall at the Lateran' : 'the bishop');
/** the secular judge of a civil suit: in Rome the prefect of the city, elsewhere the governor of the province */
const judge = (s: GameState) => (s.player.inRome ? 'city prefect' : 'governor');

const CLAIMS: Record<string, (c: Ctx) => string> = {
  tenant: (c) => `${N(c)}, one of your tenants, says your ${Number(c.rural) ? 'bailiff took more of his harvest than the lease allows' : 'rent-collector made him pay twice for the same months'}, and wants ${fmt(CL(c))} denarii back.`,
  neighbour: (c) => `${N(c)}, who has the land next to yours, says your men moved the boundary stones and have been cutting his wood, and wants ${fmt(CL(c))} denarii for it.`,
  freedman: (c) => `${N(c)}, a freedman of your house, says you have had far more days of work out of him than he swore to give at his freeing, and wants ${fmt(CL(c))} denarii for them.`,
};
/** Whose law it is: Constantine's, where he has reigned in this game (R542). */
const lawgiver = (s: GameState) => (offScriptRuler(s) ? 'the emperor\'s' : 'Constantine\'s');
const audientia = (s: GameState) =>
  s.year < 333 ? `by ${lawgiver(s)} law a man may take his suit to the bishop even after it has begun before a judge, and the judge must let it go; what the bishop decides is to be held as sacred.`
    : !after398(s) ? `by ${lawgiver(s)} law either side may take a civil suit to the bishop, even against the other's will, and the bishop's sentence is final, without appeal. It is the ${judge(s)}'s officials, though, who must carry it out.`
      : 'once both sides have agreed to his hearing, the bishop\'s sentence is final; but since the law of 398 he may judge only those who agree to it. You need not.';

const EV: Record<string, EventDef> = {
  episc_hearing: {
    id: 'episc_hearing', image: '⚖', title: () => 'Summoned to the bishop\'s hearing',
    valid: (s) => live(s),
    text: (s, c) => `${(CLAIMS[String(c.who)] ?? CLAIMS.neighbour)(c)} He has not gone to the ${judge(s)}. He has taken it to ${hall(s)}: ${audientia(s)} The bishop hears such suits every morning, until the hour of his meal.\n\n${isChristian(s)
      ? 'He is your own bishop: you take the bread from his hand every Sunday, and Paul told the Corinthians to bring their quarrels to the saints, not to the courts of unbelievers.'
      : 'Your grandfather would have laughed at the thought: a Roman of your house, summoned before a Christian priest. But the law is the emperor\'s, the deacon who brings the summons is perfectly polite, and you will answer the way the old families answer the court these days, with exquisite courtesy and no conviction at all.'}`,
    options: [
      {
        label: 'Answer before the bishop, and abide by his judgment.',
        labelFn: (s) => (isChristian(s) ? 'Answer before your bishop, and abide by his judgment.' : 'Go to the bishop\'s hall with perfect courtesy, and abide by his judgment.'),
        hint: (s, c) => `${pct(hearingOdds(s))} the bishop finds for you (a Christian, a name for piety and gifts to the Church all help); otherwise you pay ${N(c)} ${lossText(s, CL(c))}, with no appeal. Either way the Christians' regard +3${isChristian(s) ? '' : `; standing with the ${factionName(s, 'optimates')} −2 (a Roman of your house, at a priest's bar)`}`,
        effect: (s, c) => {
          const won = chance(s, hearingOdds(s));
          const lost = lossOf(s, CL(c));
          return fx.join(won ? `The bishop hears you both before noon and finds for you; ${N(c)} goes home with his blessing and nothing else` : `The bishop hears you both before noon and finds for ${N(c)}; there is no appeal${lost < CL(c) ? ', and the officials take what money you have' : ''}`,
            won ? '' : pay(s, lost), favour(s, 3), isChristian(s) ? '' : fx.standing(s, 'optimates', -2));
        },
      },
      {
        label: 'Take it to the governor\'s court instead.',
        labelFn: (s) => (after398(s) ? `Refuse your consent, and go to law before the ${judge(s)}.` : isChristian(s) ? `Take it to the ${judge(s)}'s court instead.` : `Take it to the ${judge(s)}'s court, where Romans have always gone to law.`),
        hint: (s, c) => `Advocate and court fees −${fmt(courtFees(CL(c)))} denarii; ${pct(courtOdds(s))} the ${judge(s)} finds for you (rank and influence help); otherwise you pay ${lossOf(s, CL(c), courtFees(CL(c))) >= CL(c) ? `${fmt(CL(c))} denarii more` : `all the money you have left after the fees (${fmt(lossOf(s, CL(c), courtFees(CL(c))))} of the ${fmt(CL(c))} denarii he claims)`}. Either way the Christians' regard −${secularRegard(s)} (${after398(s) ? 'it is your right, but they notice' : 'you defy the emperor\'s law and the bishop'})${churchLine(s, -3)}; stress +3`,
        blocked: (s, c) => (s.player.money < courtFees(CL(c)) ? `You need ${fmt(courtFees(CL(c)))} denarii for the advocate and the fees` : null),
        effect: (s, c) => {
          const won = chance(s, courtOdds(s));
          const fees = courtFees(CL(c)), lost = lossOf(s, CL(c), fees);
          return fx.join(fx.money(s, -fees), won ? `Months of adjournments, and then the ${judge(s)}'s court finds for you` : `Months of adjournments, and then the ${judge(s)}'s court finds for ${N(c)} after all`,
            won ? '' : pay(s, lost), favour(s, -secularRegard(s)), merit(s, -3), fx.stress(s, 3));
        },
      },
      {
        label: 'Settle with him privately before the hearing.',
        labelFn: (s) => (isChristian(s) ? 'Settle with him privately before the hearing.' : 'Pay him off, and keep your house out of the bishop\'s hall.'),
        hint: (_s, c) => `−${fmt(settleCost(CL(c)))} denarii (half his claim); nothing else changes`,
        blocked: (s, c) => (s.player.money < settleCost(CL(c)) ? `You need ${fmt(settleCost(CL(c)))} denarii` : null),
        effect: (s, c) => fx.join(`${N(c)} takes half and withdraws his complaint`, fx.money(s, -settleCost(CL(c)))),
      },
    ],
  },
  episc_asylum: {
    id: 'episc_asylum', image: '🕯', title: (_s, c) => `${N(c)} at the altar`,
    valid: (s) => live(s),
    text: (s, c) => {
      const lead = debtor(c)
        ? `${N(c)}, ${aOrAn(String(c.trade ?? 'baker'))} who has owed you ${fmt(SUM(c))} denarii since the bad harvest, has run into the church with his wife and children and sits by the altar rail. The clergy are feeding them. The bishop writes to you himself: the man will pay half, if you will forgive the rest, and the church will stand surety for it.`
        : `${N(c)}, ${JOB(c)}, has run from your house into the church and is clinging to the altar; he says your steward beats him. The bishop writes to you himself, asking you to take him back unpunished, and copies out for you Paul's letter to Philemon about the runaway slave Onesimus: "no longer as a slave, but more than a slave, a beloved brother." Another man to do his work would cost about ${fmt(SUM(c))} denarii.`;
      const law = [
        debtor(c) && after398(s) ? 'Since the law of 398, clergy who will not give up a debtor who has fled to them must pay his debts themselves.'
          : debtor(c) && s.year >= 392 ? 'The emperor\'s law of 392 lets the treasury drag out its own debtors, or make the bishop who hides them pay; it says nothing of a private creditor like you.'
            : s.year < 392 ? 'No law of the emperors speaks of it: only custom, and the bishop.' : '',
        s.year >= 419 ? 'The emperor\'s new law gives a refugee fifty paces of sanctuary all round the church.' : '',
      ].filter(Boolean).join(' ');
      const mood = isChristian(s)
        ? 'It is your own church, and the whole congregation will know by Sunday what you did.'
        : 'In your father\'s day a man in trouble ran to the statue of the emperor; now he runs to the bishop, and the bishop writes to you as one power to another.';
      return `${lead}${law ? ` ${law}` : ''}\n\n${mood}`;
    },
    options: [
      {
        label: 'Send your men in to drag him out.',
        hint: (s, c) => `${debtor(c) ? `His goods are sold for the debt: +${fmt(SUM(c))} denarii` : 'He goes back to work, and you keep him'}; the Christians' regard −${dragRegard(s)}${christianStatus(s) >= 4 ? ' (the bishops have the emperor\'s ear now)' : ''}; dignitas −2${isChristian(s) ? '; the bishop bars you from communion until you do penance' : ''}`,
        effect: (s, c) => {
          const out = fx.join(debtor(c) ? `Your men carry ${N(c)} out past the altar while his children scream, and his goods are sold for what he owes` : `Your men pull ${N(c)} off the altar and march him home through the congregation`,
            debtor(c) ? fx.money(s, SUM(c)) : '', favour(s, -dragRegard(s)), fx.dignitas(s, -2));
          if (!isChristian(s)) return out;
          s.pending.push({ eventId: 'episc_penance', ctx: {} });
          return fx.join(out, 'The bishop bars you from communion');
        },
      },
      {
        label: 'Let the bishop make the peace.',
        labelFn: (_s, c) => (debtor(c) ? 'Let the bishop make the peace: forgive half, and take his surety for the rest.' : 'Swear to the bishop that he will not be punished, and take him home.'),
        hint: (s, c) => (debtor(c) ? `+${fmt(half(c))} denarii (the rest forgiven); the Christians' regard +6${churchLine(s, 3)}; clients +1 (he is grateful)` : `He comes home; the Christians' regard +5${churchLine(s, 3)}`),
        effect: (s, c) => (debtor(c)
          ? fx.join(`The bishop counts out half the debt on his own table, and ${N(c)} kisses your hand in the street`, fx.money(s, half(c)), favour(s, 6), merit(s, 3), fx.clients(s, 1))
          : fx.join(`You give your word before the bishop, and ${N(c)} walks home behind your litter`, favour(s, 5), merit(s, 3))),
      },
      {
        label: 'Wait. He has to come out sometime.',
        hint: (_s, c) => `${pct(WAIT_ODDS)} he gives himself up within the month (${debtor(c) ? `you collect the ${fmt(SUM(c))} denarii` : 'he comes home'}); otherwise ${debtor(c) ? 'he slips out of the city by night, and the debt is lost' : `the clergy send him to a church in another city, and replacing him costs ${fmt(SUM(c))} denarii`}. Stress +3`,
        effect: (s, c) => {
          if (chance(s, WAIT_ODDS)) return fx.join(`After three weeks on the church floor ${N(c)} walks out and gives himself up`, debtor(c) ? fx.money(s, SUM(c)) : '', fx.stress(s, 3));
          return fx.join(debtor(c) ? `One morning ${N(c)} is gone, out of the city by night, and the debt with him` : `One morning ${N(c)} is gone: the clergy have sent him to a church in another city, and you must buy another man`,
            debtor(c) ? '' : fx.money(s, -SUM(c)), fx.stress(s, 3));
        },
      },
      {
        label: 'Demand that the clergy give him up or pay his debt, as the law of 398 says.',
        hidden: (s, c) => !(debtor(c) && after398(s)),
        blocked: (s, c) => (debtor(c) && after398(s) ? null : 'Only for a debtor, under the law of 398'),
        hint: (s, c) => `The clergy pay rather than give him up: +${fmt(SUM(c))} denarii; the Christians' regard −4${churchLine(s, -2)}`,
        effect: (s, c) => fx.join('The deacons pay you out of the alms chest, and tell everyone why', fx.money(s, SUM(c)), favour(s, -4), merit(s, -2)),
      },
    ],
  },
  episc_penance: {
    id: 'episc_penance', image: '⛪', title: () => 'Barred from the altar',
    valid: (s) => isChristian(s) && !player(s).exiled,
    text: (s) => `On Sunday a deacon stops you at the chancel rail: the bishop has barred you from communion for violating the church's sanctuary, until you have done public penance.${s.year >= 391 ? ' A bishop has done it to an emperor: after the massacre at Thessalonica, Ambrose of Milan kept Theodosius from the sacrament until he laid aside his purple and wept for his sin before the whole church.' : ''} The congregation watches to see what you will do.`,
    options: [
      {
        label: 'Do public penance, and be received back.',
        hint: (s) => `Stress +8; dignitas −3; the Christians' regard +6${churchLine(s, 4)}`,
        effect: (s) => fx.join('For weeks you stand in sackcloth among the penitents at the church door, until the bishop lays his hands on you and lets you in', fx.stress(s, 8), fx.dignitas(s, -3), favour(s, 6), merit(s, 4)),
      },
      {
        label: 'Stay away from the altar.',
        hint: (s) => `The Christians' regard −3${churchLine(s, -5)}; stress +2`,
        effect: (s) => fx.join('You hear the readings from the back, and leave with the catechumens before the bread is broken', favour(s, -3), merit(s, -5), fx.stress(s, 2)),
      },
    ],
  },
  episc_manumit: {
    id: 'episc_manumit', image: '🕊', title: (_s, c) => `Freedom for ${N(c)}`,
    valid: (s) => live(s),
    text: (s, c) => (isChristian(s)
      ? `${s.month === 3 ? 'At Easter' : 'On the Lord\'s day'} the bishop reminds the faithful that a master may free a slave before the altar, with the congregation for witness, and that by the law of Constantine the man is a Roman citizen from that moment. ${N(c)}, ${JOB(c)}, has served your house ${Number(c.years ?? 10)} years, and was baptised last Easter. He has not asked. Your steward says another man to do his work would cost about ${fmt(SUM(c))} denarii.`
      : `${N(c)}, ${JOB(c)}, has served your house ${Number(c.years ?? 10)} years, and has become a Christian. A deacon calls, very civil: the man would like to be free, and the Church would gladly witness it before the altar, where by the emperor's law a slave freed before the bishop and the people is a Roman citizen at once. Your fathers freed their slaves before a magistrate, with a touch of the rod and the old words, not in a basilica full of people singing psalms. Another man to do his work would cost about ${fmt(SUM(c))} denarii.`),
    options: [
      {
        label: 'Free him before the altar.',
        labelFn: (s) => (isChristian(s) ? 'Free him before the altar.' : 'Free him in their church, as the deacon asks.'),
        hint: (s, c) => `−${fmt(SUM(c))} denarii (another man to do his work); he becomes your freedman: clients +3; ${isChristian(s) ? `the Christians' regard +8; pietas +3${churchLine(s, 5)}` : `the Christians' regard +10; standing with the ${factionName(s, 'optimates')} −2 (a Roman of your house, in a basilica)`}`,
        blocked: (s, c) => (s.player.money < SUM(c) ? `You need ${fmt(SUM(c))} denarii` : null),
        effect: (s, c) => fx.join(isChristian(s) ? `Before the altar you take ${N(c)} by the hand and say it: he is free. The bishop signs the record, and the congregation says Amen` : `You stand in the basilica among the faithful while the bishop reads out the record; ${N(c)} weeps, and the old families hear of it by evening`,
          fx.money(s, -SUM(c)), fx.clients(s, 3), isChristian(s) ? fx.join(favour(s, 8), pietas(s, 3), merit(s, 5)) : fx.join(favour(s, 10), fx.standing(s, 'optimates', -2))),
      },
      {
        label: 'Promise him his freedom in your will.',
        labelFn: (s) => (isChristian(s) ? 'Promise him his freedom in your will.' : 'Free him before the magistrate, with the rod and the old words.'),
        hint: (s, c) => (isChristian(s) ? 'The Christians\' regard +2; it costs you nothing while you live' : `−${fmt(SUM(c))} denarii (another man to do his work); he becomes your freedman: clients +3; the Christians' regard +3; pietas +2 (the custom of your fathers)`),
        blocked: (s, c) => (!isChristian(s) && s.player.money < SUM(c) ? `You need ${fmt(SUM(c))} denarii` : null),
        effect: (s, c) => (isChristian(s)
          ? fx.join(`You add a line to your will before witnesses: ${N(c)} is to go free when you die`, favour(s, 2))
          : fx.join(`Before the magistrate the lictor touches ${N(c)} with the rod, and you turn him round and let him go, as your fathers did`, fx.money(s, -SUM(c)), fx.clients(s, 3), favour(s, 3), pietas(s, 2))),
      },
      {
        label: 'Not this year.',
        labelFn: (s) => (isChristian(s) ? 'Not this year.' : 'Decline, courteously.'),
        hint: (s) => (isChristian(s) ? 'Nothing changes' : 'The Christians\' regard −2'),
        effect: (s, c) => (isChristian(s) ? `${N(c)} goes on as before.` : fx.join(`You send the deacon away with a compliment for his bishop and nothing else; ${N(c)} goes on as before`, favour(s, -2))),
      },
    ],
  },
};
Object.assign(EVENTS, EV);
