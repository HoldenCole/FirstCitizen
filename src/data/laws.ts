import type { Era, Faction, World } from '../engine/types';

/** An era law outside its age is not offered at all (no Lex Julia in 218 BC). */
/** Bills of the Republic's politics that make no sense once an emperor rules (from AD 14 the assemblies no longer legislate). */
const REPUBLICAN_ONLY = new Set(['lex_agraria', 'lex_gabinia', 'novae_tabulae', 'lex_tribunicia_limit', 'lex_tabellaria', 'lex_judiciaria_senatus', 'lex_aurelia', 'lex_cornelia_magistratibus', 'lex_coloniae', 'lex_ambitus', 'lex_publicani', 'lex_frumentaria_gratis', 'lex_manumissio', 'lex_vectigalia', 'lex_sumptuaria']);
/** The last year a senator could still move each of the others under the emperors (R613): the allies were citizens and the
 *  provinces asked Caesar from the start; the grain, the water and the roads of Rome were his prefects' business well before
 *  Severus, and are left to the House no longer than that. From Diocletian (284) the House passes no laws at all. */
const EMPIRE_LAST: Record<string, number> = { lex_civitate: 48 /* Claudius' speech for the Gauls */, lex_frumentaria: 200, lex_repetundae: 211, lex_aqua: 211, lex_viae: 211 };
export const LAST_BILL = 283;
/** The last year anyone moves to repeal an old law of the Republic: after Severus only Caesar changes the law. */
const LAST_REPEAL = 211;
export function lawOfAge(l: LawDef, year: number, era: Era): boolean {
  if (era === 'principate' && (REPUBLICAN_ONLY.has(l.id) || year > Math.min(LAST_BILL, EMPIRE_LAST[l.id] ?? LAST_BILL))) return false;
  if (l.years && (year < l.years[0] || year > l.years[1])) return false;
  if (l.from !== undefined && year < l.from) return false;
  if (l.eras && !l.eras.includes(era)) return false;
  return true;
}

export type WorldNum = Exclude<keyof World, 'wars'>;

export interface LawDef {
  id: string;
  name: string;
  short: string;
  desc: string;
  /** how each senate bloc feels about it, -1..1 */
  stance: Record<Faction, number>;
  /** how the common people feel, -1..1 */
  plebs: number;
  onEnact: Partial<Record<WorldNum, number>>;
  monthly?: Partial<Record<WorldNum, number>>;
  requires?: string[];
  excludes?: string[];
  /** cannot be proposed until a world condition holds */
  when?: (w: World) => boolean;
  category: 'land' | 'grain' | 'citizenship' | 'courts' | 'elections' | 'military' | 'finance' | 'morals' | 'public_works' | 'constitution';
  /** Enacting the law teaches players what it does — shown in UI */
  effectsText: string;
  /** an era-specific law: only proposed in these years (inclusive), or these eras */
  years?: [number, number];
  /** a bill of the Republic's politics proposed only from this year, when history first heard it (no one restores the juries
   * to senators before C. Gracchus took them away, nor demands clean slates before the debt crisis of the 80s BC) */
  from?: number;
  eras?: Era[];
  /** the historical note shown with an era law */
  history?: string;
}

export const LAWS: Record<string, LawDef> = {
  lex_agraria: {
    id: 'lex_agraria', name: 'Lex Agraria', short: 'Agrarian Law', category: 'land', from: -367 /* the Licinian law of 367 BC */,
    desc: 'Reclaim public land occupied by the rich and redistribute it in small allotments to landless citizens.',
    stance: { optimates: -0.85, populares: 0.9, moderates: -0.1 }, plebs: 0.95,
    onEnact: { plebUnrest: -15, stability: -6, militaryStrength: 6, popularPower: 8, treasury: -2_000_000 },
    effectsText: 'Plebeian unrest −15, stability −6; more men qualify for the legions (strength +6). Costs the treasury 2,000,000 denarii, and the great landowners are furious. The people\'s power +8.',
  },
  lex_frumentaria: {
    id: 'lex_frumentaria', name: 'Lex Frumentaria', short: 'Grain Law', category: 'grain', from: -123 /* C. Gracchus' grain law, 123 BC */,
    desc: 'The state buys grain in bulk and sells it to citizens at a fixed low price each month.',
    stance: { optimates: -0.5, populares: 0.8, moderates: 0.05 }, plebs: 0.9,
    onEnact: { plebUnrest: -10, grain: 15, popularPower: 5 }, monthly: { treasury: -40_000, plebUnrest: -0.3 },
    effectsText: 'Grain +15, unrest −10 and slowly falling; costs the treasury 40,000 denarii a month. The people\'s power +5.',
  },
  lex_frumentaria_gratis: {
    id: 'lex_frumentaria_gratis', name: 'Lex Clodia Frumentaria', short: 'Free Grain', category: 'grain', years: [-65, 400], requires: ['lex_frumentaria'],
    desc: 'Make the monthly grain ration entirely free for every citizen of Rome.',
    stance: { optimates: -0.9, populares: 0.7, moderates: -0.4 }, plebs: 1,
    onEnact: { plebUnrest: -12, popularPower: 6 }, monthly: { treasury: -90_000, plebUnrest: -0.3 },
    effectsText: 'The urban plebs is fed for free — at 90,000 denarii a month. Unrest −12, the people\'s power +6.',
  },
  lex_civitate: {
    id: 'lex_civitate', name: 'Lex de Civitate Sociis', short: 'Citizenship for the Allies', category: 'citizenship', from: -125 /* Fulvius Flaccus' first bill, 125 BC */,
    desc: 'Grant full Roman citizenship to the Italian allies who fill half the ranks of every army.',
    stance: { optimates: -0.6, populares: 0.35, moderates: 0.25 }, plebs: -0.45,
    onEnact: { alliesDiscontent: -45, stability: 4, militaryStrength: 5 },
    effectsText: 'Allied discontent −45. The plebs of Rome dislike sharing their vote. Stability +4, strength +5.',
  },
  lex_repetundae: {
    id: 'lex_repetundae', name: 'Lex de Repetundis', short: 'Extortion Court', category: 'courts', from: -149 /* the Calpurnian court, 149 BC */,
    desc: 'A permanent court to try governors who plunder their provinces, with jurors drawn from the equestrian order instead of senators judging their own.',
    stance: { optimates: -0.3, populares: 0.55, moderates: 0.45 }, plebs: 0.3,
    onEnact: { corruption: -12 }, monthly: { corruption: -0.1 },
    effectsText: 'Corruption −12. Greedy governors (including you) risk prosecution.',
  },
  lex_tabellaria: {
    id: 'lex_tabellaria', name: 'Lex Tabellaria', short: 'Secret Ballot', category: 'elections', from: -139 /* the Gabinian ballot law, 139 BC */,
    desc: 'Voting in the assemblies shall be by written tablet, free from the eyes of patrons.',
    stance: { optimates: -0.6, populares: 0.7, moderates: 0.1 }, plebs: 0.6,
    onEnact: { popularPower: 5, corruption: -4 },
    effectsText: 'Patrons can no longer watch their clients vote: clients matter less, popularity more. Corruption −4.',
  },
  lex_sumptuaria: {
    id: 'lex_sumptuaria', name: 'Lex Sumptuaria', short: 'Sumptuary Law', category: 'morals', from: -182 /* the Orchian law, 182 BC */,
    desc: 'Limit the expense of banquets, dress and display, in the spirit of our ancestors.',
    stance: { optimates: 0.5, populares: 0, moderates: 0.2 }, plebs: 0.2,
    onEnact: { corruption: -5, stability: 2 },
    effectsText: 'Corruption −5. Upkeep costs for the elite fall by 10%. Stability +2.',
  },
  lex_ambitus: {
    id: 'lex_ambitus', name: 'Lex de Ambitu', short: 'Anti-Bribery Law', category: 'elections', from: -181 /* the Cornelian-Baebian law, 181 BC */,
    desc: 'Harsh penalties for buying votes: exile and ten years’ exclusion from office.',
    stance: { optimates: 0.3, populares: 0.2, moderates: 0.55 }, plebs: -0.1,
    onEnact: { corruption: -8 },
    effectsText: 'Corruption −8. Bribery in elections becomes far riskier.',
  },
  lex_militaris: {
    id: 'lex_militaris', name: 'Lex Militaris', short: 'Army Reform', category: 'military', years: [-110, -27],
    desc: 'Enlist landless volunteers, equip them at state expense, and promise them land on discharge.',
    stance: { optimates: -0.4, populares: 0.6, moderates: 0.25 }, plebs: 0.5,
    onEnact: { militaryStrength: 22, plebUnrest: -6, stability: -4 }, monthly: { treasury: -30_000 },
    effectsText: 'Military strength +22, unrest −6, stability −4; costs the treasury 30,000 denarii a month. Soldiers now look to their general, not the Senate, for reward.',
  },
  lex_coloniae: {
    id: 'lex_coloniae', name: 'Lex de Coloniis', short: 'Colonies Abroad', category: 'land', from: -123 /* Gracchus' colony at Carthage, 123 BC */,
    desc: 'Found citizen colonies overseas to settle the poor of Rome — at Carthage, Narbo, Corinth.',
    stance: { optimates: -0.35, populares: 0.65, moderates: 0.3 }, plebs: 0.6,
    onEnact: { plebUnrest: -9, treasury: -1_500_000, stability: 2 },
    effectsText: 'Unrest −9; costs 1.5M denarii. Stability +2.',
  },
  lex_cornelia_magistratibus: {
    id: 'lex_cornelia_magistratibus', name: 'Lex de Magistratibus', short: 'Expand the Magistracies', category: 'constitution', years: [-88, -27],
    desc: 'Twenty quaestors and eight praetors, to govern an empire that has outgrown its offices.',
    stance: { optimates: 0.3, populares: -0.05, moderates: 0.5 }, plebs: 0,
    onEnact: { corruption: -3, stability: 3 },
    effectsText: 'Quaestors 8 → 20, praetors 6 → 8. Easier careers for everyone. Corruption −3, stability +3.',
  },
  lex_judiciaria_senatus: {
    id: 'lex_judiciaria_senatus', name: 'Lex Iudiciaria', short: 'Senatorial Juries', category: 'courts', from: -122 /* after Gracchus gave the juries to the knights, 122 BC */,
    desc: 'Restore the juries of the standing courts to senators alone.',
    stance: { optimates: 0.85, populares: -0.65, moderates: -0.05 }, plebs: -0.3,
    onEnact: { corruption: 8, popularPower: -6 },
    effectsText: 'Senators judge senators: prosecutions of the powerful rarely succeed. Corruption +8. The people\'s power −6.',
  },
  novae_tabulae: {
    id: 'novae_tabulae', name: 'Novae Tabulae', short: 'Debt Cancellation', category: 'finance', from: -88 /* the debt crisis of 88 BC */,
    desc: 'Clean slates: cancel debts across Rome and Italy.',
    stance: { optimates: -1, populares: 0.6, moderates: -0.7 }, plebs: 1,
    onEnact: { plebUnrest: -22, stability: -12, popularPower: 8 },
    effectsText: 'Unrest −22; stability −12. Every creditor in Rome hates you.',
    when: (w) => w.plebUnrest > 55,
  },
  lex_publicani: {
    id: 'lex_publicani', name: 'Lex de Publicanis', short: 'Tax Farming', category: 'finance', from: -123 /* Gracchus' law on the taxes of Asia, 123 BC */,
    desc: 'Auction the right to collect the taxes of the provinces to companies of equestrian publicani.',
    stance: { optimates: -0.15, populares: 0.15, moderates: 0.6 }, plebs: 0,
    onEnact: { corruption: 6 }, monthly: { treasury: 70_000, alliesDiscontent: 0.05 },
    effectsText: 'Treasury +70,000/month; provincials suffer and corruption rises.',
  },
  lex_tribunicia_limit: {
    id: 'lex_tribunicia_limit', name: 'Lex de Tribunicia Potestate', short: 'Curb the Tribunes', category: 'constitution', years: [-88, -55],
    desc: 'Tribunes may no longer propose laws without the Senate’s approval, and ex-tribunes may hold no further office.',
    stance: { optimates: 0.9, populares: -0.95, moderates: 0.1 }, plebs: -0.8,
    onEnact: { popularPower: -18, plebUnrest: 10, stability: 2 },
    effectsText: 'Tribunes lose the power to legislate. The populares are crippled. Unrest +10, stability +2.',
  },
  lex_aqua: {
    id: 'lex_aqua', name: 'Lex de Aqua Ducenda', short: 'New Aqueduct', category: 'public_works', from: -312 /* Appius Claudius' aqueduct, 312 BC */,
    desc: 'Fund a great new aqueduct to bring fresh water into the city.',
    stance: { optimates: 0.1, populares: 0.4, moderates: 0.6 }, plebs: 0.7,
    onEnact: { treasury: -3_000_000, plebUnrest: -6, stability: 4 },
    effectsText: 'Costs 3M denarii. Unrest −6, stability +4. The proposer gains lasting fame.',
    when: (w) => w.treasury > 3_500_000,
  },
  lex_viae: {
    id: 'lex_viae', name: 'Lex Viaria', short: 'Road Building', category: 'public_works', from: -312 /* Appius Claudius' road, 312 BC */,
    desc: 'Pave new highways through Italy and the provinces.',
    stance: { optimates: 0.2, populares: 0.25, moderates: 0.65 }, plebs: 0.3,
    onEnact: { treasury: -2_000_000, militaryStrength: 4, alliesDiscontent: -5 }, monthly: { treasury: 10_000 },
    effectsText: 'Costs 2M; legions move faster, trade flows: +10,000/month. Strength +4, allied discontent −5.',
    when: (w) => w.treasury > 2_500_000,
  },
  lex_maiestas: {
    id: 'lex_maiestas', name: 'Lex de Maiestate', short: 'Treason Law', category: 'courts', years: [-104, 600],
    desc: 'A standing court for crimes that diminish the majesty of the Roman people.',
    stance: { optimates: 0.45, populares: -0.2, moderates: 0.2 }, plebs: 0,
    onEnact: { stability: 3 },
    effectsText: 'Gives treason a court of its own. Stability +3.',
  },
  lex_vectigalia: {
    id: 'lex_vectigalia', name: 'Lex de Portoriis', short: 'Harbour Tolls', category: 'finance', from: -199 /* the tolls at Capua and Puteoli, 199 BC */,
    desc: 'Levy tolls in the ports of Italy.',
    stance: { optimates: 0.3, populares: -0.3, moderates: 0.3 }, plebs: -0.4,
    onEnact: { grain: -4 }, monthly: { treasury: 45_000, plebUnrest: 0.05 },
    effectsText: 'Treasury +45,000/month, prices rise slightly. Grain −4.',
  },
  lex_manumissio: {
    id: 'lex_manumissio', name: 'Lex de Libertinis', short: 'Freedmen’s Votes', category: 'citizenship', from: -88 /* Sulpicius' bill, 88 BC */,
    desc: 'Distribute the freedmen among all thirty-five tribes, giving their votes real weight.',
    stance: { optimates: -0.7, populares: 0.55, moderates: -0.1 }, plebs: 0.2,
    onEnact: { popularPower: 6, slaveUnrest: -6 },
    effectsText: 'Popular power grows; slaves see hope of freedom (slave unrest −6).',
  },
  lex_gabinia: {
    id: 'lex_gabinia', name: 'Lex Gabinia', short: 'Extraordinary Command', category: 'military', years: [-75, -27],
    desc: 'Grant one man unprecedented imperium over the whole sea and its coasts to crush the pirates choking Rome’s grain.',
    stance: { optimates: -0.7, populares: 0.6, moderates: 0.15 }, plebs: 0.7,
    onEnact: { grain: 25, stability: -3 },
    effectsText: 'Grain +25. A precedent for one-man power. Stability −3.',
    when: (w) => w.grain < 45,
  },
  // —— laws of a particular age ——
  lex_claudia: {
    id: 'lex_claudia', name: 'Lex Claudia de Nave Senatoria', short: 'Senators out of Trade', category: 'finance', years: [-230, -120],
    desc: 'No senator, nor senator\'s son, may own a sea-going ship of more than three hundred amphorae: enough to bring in his own harvest, and no more. Trade is for knights.',
    history: 'Carried by the tribune Q. Claudius in 218 BC, with the backing of Flaminius alone among the senators.',
    stance: { optimates: -0.65, populares: 0.55, moderates: 0.1 }, plebs: 0.4,
    onEnact: { corruption: -5, popularPower: 3 },
    effectsText: 'Corruption −5, popular power +3. Senators are kept out of sea trade; the knights take it over.',
  },
  lex_oppia: {
    id: 'lex_oppia', name: 'Lex Oppia', short: 'Women\'s Gold for the War', category: 'morals', years: [-215, -196],
    desc: 'In the emergency of the war, no woman may own more than half an ounce of gold, wear dyed clothes, or ride in a carriage in the city. The rest goes to the treasury.',
    history: 'Passed after Cannae in 215 BC; repealed in 195 over Cato\'s furious protest, after the women of Rome blockaded the Forum.',
    stance: { optimates: 0.5, populares: -0.1, moderates: 0.2 }, plebs: 0.1,
    onEnact: { treasury: 600_000, stability: 2 },
    effectsText: 'Treasury +600,000, stability +2. Only while Rome is at war.',
    when: (w) => w.wars.length > 0,
  },
  lex_aurelia: {
    id: 'lex_aurelia', name: 'Lex Aurelia Iudiciaria', short: 'Shared Juries', category: 'courts', years: [-80, -50],
    desc: 'Juries drawn a third each from senators, knights and the treasury tribunes: a compromise between the Senate\'s courts and the knights\'.',
    history: 'Carried by the praetor L. Aurelius Cotta in 70 BC, the year of Pompey and Crassus, after the scandal of Verres.',
    stance: { optimates: -0.15, populares: 0.3, moderates: 0.65 }, plebs: 0.3,
    onEnact: { corruption: -6, stability: 3 },
    effectsText: 'Corruption −6, stability +3.',
  },
  lex_papia: {
    id: 'lex_papia', name: 'Lex Papia de Peregrinis', short: 'Expel the Foreigners', category: 'citizenship', years: [-65, -40],
    desc: 'All non-citizens are to leave Rome, and any who pretend to citizenship are to be tried for it.',
    history: 'Carried by the tribune C. Papius in 65 BC, aimed at the Transpadanes whom Crassus wished to enrol.',
    stance: { optimates: 0.45, populares: -0.4, moderates: 0 }, plebs: 0.35,
    onEnact: { alliesDiscontent: 8, plebUnrest: -4 },
    effectsText: 'Plebeian unrest −4, allies\' discontent +8.',
  },
  lex_julia_maritandis: {
    id: 'lex_julia_maritandis', name: 'Lex Julia de Maritandis Ordinibus', short: 'Marriage Law', category: 'morals', years: [-30, -9], eras: ['principate'],
    desc: 'Men of the upper orders must marry and raise children; bachelors may not inherit, and fathers of three are preferred for office.',
    history: 'Augustus\' law of 18 BC, reinforced in AD 9 by the Lex Papia Poppaea — carried, the jokers said, by two consuls who were both bachelors.',
    stance: { optimates: -0.35, populares: 0.05, moderates: 0.45 }, plebs: -0.2,
    onEnact: { stability: 4 },
    effectsText: 'Stability +4. Bachelors and the childless among the senators grumble.',
  },
  lex_de_imperio: {
    id: 'lex_de_imperio', name: 'Lex de Imperio', short: 'The Powers of the Princeps', category: 'constitution', eras: ['principate'],
    desc: 'The Senate and people formally grant the Princeps all the powers of his predecessors: to make treaties, call the Senate, commend candidates, extend the city\'s boundary, and do whatever he judges in the public interest.',
    history: 'Part of the law for Vespasian survives on a bronze tablet on the Capitol, found in the fourteenth century.',
    stance: { optimates: -0.45, populares: 0.15, moderates: 0.55 }, plebs: 0.2,
    onEnact: { stability: 8, popularPower: -6 },
    effectsText: 'Stability +8, popular power −6. One man\'s rule is written into law.',
  },
};

export interface DecreeDef {
  id: string;
  name: string;
  desc: string;
  stance: Record<Faction, number>;
}

/** Senatus consulta — routine senatorial business that keeps sessions lively. */
export const DECREES: Record<string, DecreeDef> = {
  raise_legions: { id: 'raise_legions', name: 'Raise New Legions', desc: 'Levy two fresh legions for the war, paid from the treasury.', stance: { optimates: 0.5, populares: 0.2, moderates: 0.4 } },
  buy_grain: { id: 'buy_grain', name: 'Emergency Grain Purchase', desc: 'Buy grain from Sicily and Egypt at any price to feed the city.', stance: { optimates: 0.1, populares: 0.8, moderates: 0.6 } },
  triumph: { id: 'triumph', name: 'Grant a Triumph', desc: 'Award a triumphal procession to a victorious general.', stance: { optimates: 0.2, populares: 0.2, moderates: 0.4 } },
  scu: { id: 'scu', name: 'Senatus Consultum Ultimum', desc: '"Let the consuls see to it that the Republic suffers no harm." Martial law against those who disturb the peace.', stance: { optimates: 0.85, populares: -0.95, moderates: 0.1 } },
  games: { id: 'games', name: 'Votive Games', desc: 'Fund public games in thanks to the gods.', stance: { optimates: 0.0, populares: 0.5, moderates: 0.3 } },
  peace: { id: 'peace', name: 'Sue for Peace', desc: 'Accept terms and end a costly war.', stance: { optimates: -0.2, populares: 0.2, moderates: 0.4 } },
  recall: { id: 'recall', name: 'Recall a Governor', desc: 'Strip a commander of his province and order him home.', stance: { optimates: 0.3, populares: -0.1, moderates: 0.2 } },
  embassy: { id: 'embassy', name: 'Receive a Royal Embassy', desc: 'A client king sends envoys and gold, asking to be named Friend and Ally of the Roman People.', stance: { optimates: 0.25, populares: -0.1, moderates: 0.5 } },
  temple: { id: 'temple', name: 'Dedicate a Temple', desc: 'A general asks the Senate to fund the temple he vowed on the battlefield.', stance: { optimates: 0.4, populares: 0.1, moderates: 0.35 } },
  censure: { id: 'censure', name: 'Censure a Former Governor', desc: 'Provincials have sent envoys to complain of a former governor’s greed and cruelty.', stance: { optimates: 0, populares: 0, moderates: 0.2 } },
  colony: { id: 'colony', name: 'Found a Colony', desc: 'Settle Roman citizens on public land abroad.', stance: { optimates: -0.25, populares: 0.65, moderates: 0.3 } },
  expel_greeks: { id: 'expel_greeks', name: 'Expel the Greek Rhetoricians', desc: 'Old Romans say Greek teachers soften the youth. Banish the philosophers and rhetoricians from the city.', stance: { optimates: 0.45, populares: 0.05, moderates: -0.35 } },
  prorogue: { id: 'prorogue', name: 'Prorogue a Command', desc: 'Extend a governor’s imperium for another year so he can finish his work.', stance: { optimates: 0, populares: 0, moderates: 0.2 } },
  dictator: { id: 'dictator', name: 'Name a Dictator', desc: 'Appoint a dictator for six months to meet the emergency.', stance: { optimates: 0.3, populares: -0.3, moderates: 0.1 } },
};

// ————— the laws a man of the day would still name (the page's "Laws in Force") —————
/** The last year a law carried in this game is still spoken of as in force, once Rome has emperors (`always`: in any game).
 *  What it did to the world stays done: only the page stops naming it. Those without a line are named to the end: the
 *  extortion, treason and bribery laws have their titles in the Theodosian Code (9.27, 9.5, 9.26). */
const NAMED_TO: Record<string, { to: number; always?: true }> = {
  lex_claudia: { to: -71, always: true }, // "old and dead" to Cicero (Verrines 2.5.45)
  lex_oppia: { to: -195, always: true }, // Livy 34.8
  lex_gabinia: { to: -64, always: true }, // a command of three years, from 67 BC
  lex_judiciaria_senatus: { to: -70, always: true }, lex_tribunicia_limit: { to: -70, always: true }, // undone in 70 BC
  lex_aurelia: { to: -47 }, // Suetonius, Julius 41
  lex_papia: { to: -28 }, lex_civitate: { to: -28 }, lex_militaris: { to: -28 }, novae_tabulae: { to: -28 }, lex_cornelia_magistratibus: { to: -46 },
  lex_tabellaria: { to: 13 }, lex_manumissio: { to: 13 }, // the voting went to the Senate in AD 14 (Tacitus, Annals 1.15)
  lex_agraria: { to: 13 }, lex_coloniae: { to: 13 }, lex_viae: { to: 13 }, lex_aqua: { to: 13 },
  lex_sumptuaria: { to: 22 }, // Tacitus, Annals 3.52-55
  lex_publicani: { to: 117 }, lex_frumentaria: { to: 200 }, lex_frumentaria_gratis: { to: 200 }, lex_vectigalia: { to: 283 }, lex_de_imperio: { to: 283 },
  lex_julia_maritandis: { to: 319 }, // Constantine took away its penalties in 320 (Theodosian Code 8.16.1)
};
export const stillNamed = (id: string, year: number, emperors: boolean): boolean => {
  const n = NAMED_TO[id];
  return !n || year <= n.to || (!n.always && !emperors);
};
/** May a man still move that this law be repealed? Only one that is still spoken of, and only while the House makes law. */
export const repealable = (id: string, year: number, emperors: boolean): boolean => !emperors || (year <= LAST_REPEAL && stillNamed(id, year, true));
/** Laws older than the game's start that everyone under the emperors lives by, and no one in the game carried. */
export const OLD_LAWS: { from: number; name: string; short: string; year: number; text: string }[] = [
  { from: 14, name: 'Lex Julia de Adulteriis', short: 'Adultery', year: -18, text: 'A husband who keeps an unfaithful wife can be charged as her pimp' }, // Digest 48.5
  { from: 213, name: 'Constitutio Antoniniana', short: 'Citizenship for All', year: 212, text: 'Every free man of the empire is a Roman citizen, and pays the inheritance tax' }, // Dio 78.9
];
