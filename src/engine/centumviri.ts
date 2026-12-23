// The Hundred Men. Inheritance suits at Rome went to the centumviral court: three judges from each tribe in the
// Republic (Festus), a hundred and eighty by Pliny's day, sitting in four panels in the Basilica Julia, with a spear
// planted before them as the court's sign (Quintilian 5.2.1; Pliny, Letters 6.33). Its great business was the querela
// inofficiosi testamenti, the complaint of the "undutiful will": a child cut out without cause claimed that the father
// cannot have been in his right mind (Cicero, De Oratore 1.173-180 on the court and the causa Curiana; Valerius
// Maximus 7.7-8). Pliny made his name there. He spoke for Attia Viriola, a woman of rank disinherited by her
// eighty-year-old father eleven days after he brought home a new wife, before all four panels together, with men and
// women leaning over the galleries to see and hear; he thought it his best speech, and published it (Letters 6.33).
// Quintilian (12.5.6) remembered Galerius Trachalus, whose voice carried to all four tribunals at once. Pliny also
// despised the hired applauders who filled the benches at three denarii a head (Laudiceni, "praisers for a dinner"):
// the habit began, Quintilian told him, with Larcius Licinus, while Domitius Afer still pleaded (Letters 2.14). The lex
// Cincia of 204 BC forbade an advocate any fee or gift; Claudius allowed up to 10,000 sesterces in AD 47 (Tacitus,
// Annals 11.5-7), paid once the case was over (Pliny, Letters 5.9). The court faded in the third century, as the
// emperors' own judges took its work.
// The player's own family quarrels before this court are in events.ts (will_contested); here he pleads for others.
import { imperialNames } from './factionNames';
import type { Family, GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import * as fx from './effects';
import { addOpinion, addRelation, age, gentes, player, shortName, stat } from './util';
import { headOf } from './rivalState';
import { trialBonus } from './education';
import { isCitizen } from './citizenState';
import { freshName } from './acquaintances';
import { PRAENOMINA_M, femaleName } from '../data/names';
import { inUse } from '../data/datedThings';

type C = Record<string, string | number>;
type Kind = 'daughter' | 'stepmother' | 'brother';
const KINDS: Kind[] = ['daughter', 'stepmother', 'brother'];

/** The court sits from the late Republic (the causa Curiana, c. 92 BC) until it fades in the third century. */
export const courtSits = (s: GameState) => s.year >= -100 && s.year <= 280;
/** Claudius' cap on an advocate's fee, AD 47: 10,000 sesterces. */
export const feeAllowed = (s: GameState) => s.year >= 47;
export const FEE = 2500;
/** A hundred men at 3 denarii a head, and something for the man in the middle who gives the signal. */
export const CLAQUE_COST = 400;
export const CLAQUE_EDGE = 0.08;
/** The chance the judges (and the Forum) see that the applause was bought. */
export const sneerOdds = (_s: GameState) => 0.25;
const MIN_ORATORY = 6;
const GAP = 18;

// per-life keys (the player's id is in the name, so an heir starts fresh)
const kClaque = (s: GameState) => `cvClaque_${s.playerId}`;
const kCases = (s: GameState) => `cvCases_${s.playerId}`;
const kWins = (s: GameState) => `cvWins_${s.playerId}`;
const kGreat = (s: GameState) => `cvGreat_${s.playerId}`;
const bump = (s: GameState, k: string) => { s.flags[k] = (s.flags[k] ?? 0) + 1; };

export const claqueHired = (s: GameState) => !!s.flags[kClaque(s)];
const claqueEdge = (s: GameState) => (claqueHired(s) ? CLAQUE_EDGE : 0);
const odds = (s: GameState, k: 'oratory' | 'learning', d: number) => clamp(fx.checkChance(s, k, d) + trialBonus(s) + claqueEdge(s), 0.05, 0.95);
/** An ordinary brief: oratory against 8, with the law school and Rhodes (trialBonus) and a claque if hired. */
export const briefOdds = (s: GameState) => odds(s, 'oratory', 8);
/** The great speech before all four panels: oratory against 11. */
export const greatOdds = (s: GameState) => odds(s, 'oratory', 11);
/** The same great case argued on the law alone: learning against 9. */
export const lawOdds = (s: GameState) => odds(s, 'learning', 9);
const pct = (p: number) => `${Math.round(p * 100)}%`;

const venue = (s: GameState) => (s.year >= -46 ? 'in the Basilica Julia' : 'in the Forum, where a spear planted before the benches marks the court');
const fam = (s: GameState, c: C): Family | undefined => s.families[String(c.fam ?? '')];
const house = (s: GameState, c: C) => { const f = fam(s, c); return f ? `the ${gentes(f.nomen)}` : 'her house'; };
const head = (s: GameState, c: C) => { const f = fam(s, c); return f ? headOf(s, f) : undefined; };
const kind = (c: C): Kind => (KINDS.includes(c.kind as Kind) ? (c.kind as Kind) : 'daughter');
const N = (c: C) => String(c.name ?? 'your client');
const they = (c: C) => (kind(c) === 'brother' ? 'He' : 'She');
const claqueHint = (s: GameState) => (claqueHired(s) ? ` Your hired claque is counted in those odds, and there is a ${pct(sneerOdds(s))} chance the judges see through it (dignitas −2).` : '');
const withClaque = (s: GameState) => (claqueHired(s) ? ' (with your claque)' : '');

/** The claque is spent on this case: its edge is already in the odds; now the risk that it is seen for what it is. */
function spendClaque(s: GameState): string {
  if (!claqueHired(s)) return '';
  delete s.flags[kClaque(s)];
  if (chance(s, sneerOdds(s))) return fx.join('Your hired benches roar at every period, and the judges have seen the man in the middle give the signal. The joke goes round the Basilica that the worst speech gets the loudest applause', fx.dignitas(s, -2));
  return 'Your hired benches cheer on cue, and nobody says a word about it.';
}

function cast(s: GameState, k?: Kind): C | undefined {
  const houses = Object.values(s.families).filter((f) => !f.isPlayer && f.relation >= -20 && f.id !== s.people[s.princepsId ?? '']?.familyId && s.sflags.nemesis !== f.id && headOf(s, f));
  if (!houses.length) return undefined;
  const f = pick(s, houses);
  const which = k ?? pick(s, KINDS);
  const nomen = f.nomen.split(' ')[0];
  const fem = femaleName(nomen);
  return { fam: f.id, kind: which, name: which === 'brother' ? `${pick(s, PRAENOMINA_M.slice(0, 8))} ${nomen}` : fem, other: freshName(s) };
}

const greatEligible = (s: GameState) => s.year >= 14 && stat(player(s), 'oratory') >= 9 && age(s, player(s)) >= 25 && (s.flags[kWins(s)] ?? 0) >= 1 && !s.flags[kGreat(s)];
const claqueEligible = (s: GameState) => s.year >= 50 && (s.flags[kCases(s)] ?? 0) >= 1 && !claqueHired(s);

export function centumviriMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled) return;
  if (!courtSits(s) || !s.player.inRome || !isCitizen(s) || age(s, pc) < 18 || s.player.trial) return;
  if (imperialNames(s) && s.princepsId === s.playerId) return; // the emperor hears cases; he does not plead them
  if (s.flags.cvAt !== undefined && s.stats.monthsPlayed - s.flags.cvAt < GAP) return;
  let id: string | undefined;
  if (greatEligible(s) && chance(s, 0.006)) id = 'centumviri_attia';
  else if (claqueEligible(s) && chance(s, 0.01)) id = 'centumviri_claque';
  else if (stat(pc, 'oratory') >= MIN_ORATORY && chance(s, 0.02)) id = 'centumviri_brief';
  if (!id) return;
  const ctx = id === 'centumviri_claque' ? {} : cast(s, id === 'centumviri_attia' ? 'daughter' : undefined);
  if (!ctx) return;
  s.flags.cvAt = s.stats.monthsPlayed;
  if (id === 'centumviri_attia') s.flags[kGreat(s)] = 1;
  s.pending.push({ eventId: id, ctx });
}

// ————— the brief —————
const BRIEF_TEXT: Record<Kind, (s: GameState, c: C) => string> = {
  daughter: (s, c) => `${N(c)}, a daughter of ${house(s, c)}, comes to your morning door with her husband. In his last year her father married again, and made a new will at his young wife's urging: everything to the wife, and to his daughter nothing, not even a reason. ${N(c)} wants to bring the complaint of the undutiful will, the querela inofficiosi testamenti, before the Hundred Men ${venue(s)}. The argument is an old and a cruel one: that a father who cuts out his own child without cause cannot have been in his right mind.`,
  stepmother: (s, c) => `${N(c)} of ${house(s, c)}, widow of old ${String(c.other)}, was left ${s.year >= -169 && s.year < -18 ? 'the half of his estate, as much as the Voconian law lets a rich man leave a woman' : 'his whole estate'}. His son by a first marriage, cut out of the will, has brought the complaint of the undutiful will against her before the Hundred Men ${venue(s)}: no father in his right mind, he says, leaves ${s.year >= -169 && s.year < -18 ? 'so much' : 'everything'} to a second wife. She needs an advocate to defend the will, and the whole Forum has already cast her as the wicked stepmother of the rhetoric schools.`,
  brother: (s, c) => `${N(c)}, of ${house(s, c)}, has been passed over in his brother's will for ${s.year >= -22 ? 'a pantomime dancer' : 'a mime actress'} the dead man adored. A brother, the jurists say, may bring the complaint of the undutiful will when a person of no repute is preferred to his own blood. He asks you to plead it before the Hundred Men ${venue(s)}.`,
};
const BRIEF_WIN: Record<Kind, (c: C) => string> = {
  daughter: (c) => `The judges break the will as undutiful. ${N(c)} takes her share of her father's estate, and the young widow keeps only what the law leaves her`,
  stepmother: (c) => `The will stands. ${N(c)} keeps her husband's estate, and the stepson goes off cursing stepmothers and their advocates`,
  brother: (c) => `The judges find that no man in his right mind prefers a dancer to his brother. ${N(c)} has the estate`,
};
const BRIEF_LOSE: Record<Kind, (c: C) => string> = {
  daughter: () => 'The judges uphold the will: an old man may marry whom he likes, and love her as foolishly as he likes',
  stepmother: () => 'The judges break the will. Rome believes in wicked stepmothers, and so, it turns out, do the Hundred Men',
  brother: () => 'The judges find that a man may leave his money to whom he pleases, even to a dancer',
};

function plead(s: GameState, c: C, paid: boolean): string {
  const p = briefOdds(s);
  const won = chance(s, p);
  const claque = spendClaque(s);
  bump(s, kCases(s));
  const k = kind(c);
  const fee = paid ? fx.money(s, FEE) : '';
  if (!won) return fx.join(BRIEF_LOSE[k](c), fee, fx.dignitas(s, -1), fx.stress(s, 3), claque);
  s.flags.casesWon = (s.flags.casesWon ?? 0) + 1;
  bump(s, kWins(s));
  if (paid) return fx.join(BRIEF_WIN[k](c), fee, fx.dignitas(s, 1), fx.clients(s, 1), claque);
  const f = fam(s, c); const h = head(s, c);
  if (f) addRelation(s, f.id, 8);
  if (h) addOpinion(h, 10, 'You won a case for his house before the Hundred Men');
  return fx.join(BRIEF_WIN[k](c), fx.dignitas(s, 2), fx.clients(s, 2), f ? `${house(s, c)} +8` : '', h ? `opinion of ${shortName(h)} +10` : '', claque);
}

// ————— the great case —————
function speakGreat(s: GameState, c: C): string {
  const won = chance(s, greatOdds(s));
  const claque = spendClaque(s);
  bump(s, kCases(s));
  if (!won) return fx.join(`You speak until the light goes, and the four panels hear every word; and they find for the stepmother. All Rome watched you lose`, fx.dignitas(s, -3), fx.stress(s, 6), claque);
  s.flags.casesWon = (s.flags.casesWon ?? 0) + 1;
  bump(s, kWins(s));
  const f = fam(s, c); const h = head(s, c);
  if (f) addRelation(s, f.id, 12);
  if (h) addOpinion(h, 10, 'You won his kinswoman\'s inheritance before the four panels');
  s.pending.push({ eventId: 'centumviri_publish', ctx: { name: N(c) } });
  return fx.join(`The four panels find for ${N(c)}, and the galleries are on their feet before the verdict is read. By evening men are writing to their friends in the provinces about your speech`, fx.dignitas(s, 8), fx.popularity(s, 5), f ? `${house(s, c)} +12` : '', h ? `opinion of ${shortName(h)} +10` : '', claque);
}

function argueLaw(s: GameState, c: C): string {
  const won = chance(s, lawOdds(s));
  const claque = spendClaque(s);
  bump(s, kCases(s));
  if (!won) return fx.join('You give the judges the law, clause by clause, and the other side gives them tears. The four panels find for the stepmother', fx.dignitas(s, -1), claque);
  s.flags.casesWon = (s.flags.casesWon ?? 0) + 1;
  bump(s, kWins(s));
  const f = fam(s, c);
  if (f) addRelation(s, f.id, 8);
  return fx.join(`A dry speech, and a sound one: the four panels find for ${N(c)}. The jurists approve; the galleries were bored`, fx.dignitas(s, 3), f ? `${house(s, c)} +8` : '', claque);
}

const EV: Record<string, EventDef> = {
  centumviri_brief: {
    id: 'centumviri_brief', image: '⚖', title: (_s, c) => `A Brief for ${N(c)}`,
    valid: (s, c) => !!fam(s, c) && s.player.inRome,
    text: (s, c) => BRIEF_TEXT[kind(c)](s, c),
    options: [
      { label: 'Take the case, for friendship, as an advocate should.',
        hint: (s, c) => { const h = head(s, c); return `Oratory check ${pct(briefOdds(s))}${withClaque(s)}: you win the case (dignitas +2, clients +2, ${house(s, c)} +8${h ? `, opinion of ${shortName(h)} +10` : ''}); otherwise dignitas −1, stress +3.${claqueHint(s)}`; },
        effect: (s, c) => plead(s, c, false) },
      { label: 'Take the case for a fee.',
        hint: (s, c) => `+${FEE.toLocaleString('en-US')} denarii (10,000 sesterces, the most the law allows), paid whatever the verdict. Oratory check ${pct(briefOdds(s))}${withClaque(s)}: you win the case (dignitas +1, clients +1); otherwise dignitas −1, stress +3. ${they(c)} has paid you, and owes you nothing more.${claqueHint(s)}`,
        blocked: (s) => (feeAllowed(s) ? null : inUse('lex_cincia', s.year) ? 'The lex Cincia (204 BC) forbids an advocate any fee or gift for pleading.' : 'An advocate pleads for friendship. To ask a fee for it would shame you before the whole Forum.'),
        effect: (s, c) => plead(s, c, true) },
      { label: 'Decline: you have cases enough.',
        hint: (s, c) => `Stress −2; ${house(s, c)} −3`,
        effect: (s, c) => { const f = fam(s, c); if (f) addRelation(s, f.id, -3); return fx.join(`${N(c)} thanks you stiffly and goes to find another advocate`, fx.stress(s, -2), f ? `${house(s, c)} −3` : ''); } },
    ],
  },
  centumviri_claque: {
    id: 'centumviri_claque', image: '👏', title: () => 'Applause for Hire',
    valid: (s) => s.player.inRome && !claqueHired(s),
    text: () => `In the middle of the Basilica, as openly as a host hands out dinner money, a contractor is signing up young men for the benches: three denarii a head to applaud whatever speech they are told to. Wits call them the Laudiceni, the men who praise for their supper. He sidles up to you. For your next case before the Hundred Men he will fill the benches behind you, a hundred voices, and the man in the middle will give the signal at every fine period. The older advocates say the art of oratory is dead; the younger ones all hire him.`,
    options: [
      { label: 'Hire the claque.',
        hint: (s) => `−${CLAQUE_COST} denarii. At your next case before the Hundred Men: +${Math.round(CLAQUE_EDGE * 100)} points on your chance to win (to at most 95%), and a ${pct(sneerOdds(s))} chance the judges see through it (dignitas −2)`,
        blocked: (s) => (s.player.money < CLAQUE_COST ? `You need ${CLAQUE_COST} denarii.` : null),
        effect: (s) => { s.flags[kClaque(s)] = 1; return fx.join('He counts the coins and promises you an ovation', fx.money(s, -CLAQUE_COST)); } },
      { label: 'Send him away. Let the speech earn its own applause.',
        hint: () => 'Dignitas +1: the story goes round that you would not buy cheers',
        effect: (s) => fx.join('He shrugs and moves on to the next advocate, who pays', fx.dignitas(s, 1)) },
      { label: 'Send him away, and write a letter on the death of oratory.',
        hint: () => 'Learning +1; popularity −1, for the young pleaders call you an old woman',
        effect: (s) => fx.join('You write to a friend that if he wants to know who spoke worst in the Basilica, he need only listen for the loudest cheering. The letter is copied and passed round', fx.improve(s, 'learning'), fx.popularity(s, -1)) },
    ],
  },
  centumviri_attia: {
    id: 'centumviri_attia', image: '🏛', title: () => 'Before the Four Panels',
    valid: (s, c) => !!fam(s, c) && s.player.inRome,
    text: (s, c) => `${N(c)} of ${house(s, c)}, a woman of rank and the wife of a former praetor, was disinherited by her father at eighty, eleven days after he brought home a new wife. She has asked for you. The suit is so great that the four panels of the Hundred Men will sit together: a hundred and eighty judges. On the day the advocates crowd both benches, a ring of listeners many deep stands round the court, and in the galleries of the Basilica Julia men and women lean over the rails to see, which is hard, and to hear, which is harder. In a hall that size only the greatest voices carry to all four tribunals at once.`,
    options: [
      { label: 'Speak for her with everything you have, while the water-clocks are filled again and again.',
        hint: (s, c) => { const h = head(s, c); return `Oratory check ${pct(greatOdds(s))}${withClaque(s)}: you win the case (dignitas +8, popularity +5, ${house(s, c)} +12${h ? `, opinion of ${shortName(h)} +10` : ''}, and the speech is yours to publish); otherwise dignitas −3, stress +6.${claqueHint(s)}`; },
        effect: (s, c) => speakGreat(s, c) },
      { label: 'Argue the law, and leave the tears to others.',
        hint: (s, c) => `Learning check ${pct(lawOdds(s))}${withClaque(s)}: you win the case (dignitas +3, ${house(s, c)} +8); otherwise dignitas −1.${claqueHint(s)}`,
        effect: (s, c) => argueLaw(s, c) },
      { label: 'Decline: let someone else stand before four panels.',
        hint: (s, c) => `Stress −2; ${house(s, c)} −5`,
        effect: (s, c) => { const f = fam(s, c); if (f) addRelation(s, f.id, -5); return fx.join('Another advocate takes the case, and the day', fx.stress(s, -2), f ? `${house(s, c)} −5` : ''); } },
    ],
  },
  centumviri_publish: {
    id: 'centumviri_publish', image: '📜', title: (_s, c) => `Your Speech for ${N(c)}`,
    text: (_s, c) => `Men are quoting your speech for ${N(c)} in the bookshops of the Argiletum, from memory and wrongly. Your friends say you should revise it and publish it, as every advocate does who means to be read by his grandsons. It would cost a winter of polishing, and of reading it aloud to friends who will tell you which passages to cut.`,
    options: [
      { label: 'Revise it through the winter, and publish.',
        hint: () => 'Learning +1, dignitas +3, stress +4; a line in the house chronicle',
        effect: (s, c) => {
          const pc = player(s);
          s.player.houseHistory.push(`${s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`}: ${pc.praenomen} ${pc.nomen} published his speech for ${N(c)} before the four panels of the Hundred Men.`);
          return fx.join('The copyists in the Argiletum cannot make copies fast enough', fx.improve(s, 'learning'), fx.dignitas(s, 3), fx.stress(s, 4));
        } },
      { label: 'Let it live in men\'s memory.',
        hint: () => 'Stress −3',
        effect: (s) => fx.join('You let the speech go, and rest', fx.stress(s, -3)) },
    ],
  },
};
Object.assign(EVENTS, EV);
