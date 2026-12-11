import type { Faction, World } from '../engine/types';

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
}

export const LAWS: Record<string, LawDef> = {
  lex_agraria: {
    id: 'lex_agraria', name: 'Lex Agraria', short: 'Agrarian Law', category: 'land',
    desc: 'Reclaim public land occupied by the rich and redistribute it in small allotments to landless citizens.',
    stance: { optimates: -0.85, populares: 0.9, moderates: -0.1 }, plebs: 0.95,
    onEnact: { plebUnrest: -15, stability: -6, militaryStrength: 6, popularPower: 8, treasury: -2_000_000 },
    effectsText: 'Plebeian unrest −15, more men qualify for the legions, but the great landowners are furious.',
  },
  lex_frumentaria: {
    id: 'lex_frumentaria', name: 'Lex Frumentaria', short: 'Grain Law', category: 'grain',
    desc: 'The state buys grain in bulk and sells it to citizens at a fixed low price each month.',
    stance: { optimates: -0.5, populares: 0.8, moderates: 0.05 }, plebs: 0.9,
    onEnact: { plebUnrest: -10, grain: 15, popularPower: 5 }, monthly: { treasury: -40_000, plebUnrest: -0.3 },
    effectsText: 'Grain +15, unrest −10 and slowly falling; costs the treasury 40,000 denarii a month.',
  },
  lex_frumentaria_gratis: {
    id: 'lex_frumentaria_gratis', name: 'Lex Clodia Frumentaria', short: 'Free Grain', category: 'grain', requires: ['lex_frumentaria'],
    desc: 'Make the monthly grain ration entirely free for every citizen of Rome.',
    stance: { optimates: -0.9, populares: 0.7, moderates: -0.4 }, plebs: 1,
    onEnact: { plebUnrest: -12, popularPower: 6 }, monthly: { treasury: -90_000, plebUnrest: -0.3 },
    effectsText: 'The urban plebs is fed for free — at 90,000 denarii a month.',
  },
  lex_civitate: {
    id: 'lex_civitate', name: 'Lex de Civitate Sociis', short: 'Citizenship for the Allies', category: 'citizenship',
    desc: 'Grant full Roman citizenship to the Italian allies who fill half the ranks of every army.',
    stance: { optimates: -0.6, populares: 0.35, moderates: 0.25 }, plebs: -0.45,
    onEnact: { alliesDiscontent: -45, stability: 4, militaryStrength: 5 },
    effectsText: 'Allied discontent −45. The plebs of Rome dislike sharing their vote.',
  },
  lex_repetundae: {
    id: 'lex_repetundae', name: 'Lex de Repetundis', short: 'Extortion Court', category: 'courts',
    desc: 'A permanent court to try governors who plunder their provinces, with jurors drawn from the equestrian order.',
    stance: { optimates: -0.3, populares: 0.55, moderates: 0.45 }, plebs: 0.3,
    onEnact: { corruption: -12 }, monthly: { corruption: -0.1 },
    effectsText: 'Corruption −12. Greedy governors (including you) risk prosecution.',
  },
  lex_tabellaria: {
    id: 'lex_tabellaria', name: 'Lex Tabellaria', short: 'Secret Ballot', category: 'elections',
    desc: 'Voting in the assemblies shall be by written tablet, free from the eyes of patrons.',
    stance: { optimates: -0.6, populares: 0.7, moderates: 0.1 }, plebs: 0.6,
    onEnact: { popularPower: 5, corruption: -4 },
    effectsText: 'Patrons can no longer watch their clients vote: clients matter less, popularity more.',
  },
  lex_sumptuaria: {
    id: 'lex_sumptuaria', name: 'Lex Sumptuaria', short: 'Sumptuary Law', category: 'morals',
    desc: 'Limit the expense of banquets, dress and display, in the spirit of our ancestors.',
    stance: { optimates: 0.5, populares: 0, moderates: 0.2 }, plebs: 0.2,
    onEnact: { corruption: -5, stability: 2 },
    effectsText: 'Corruption −5. Upkeep costs for the elite fall by 10%.',
  },
  lex_ambitus: {
    id: 'lex_ambitus', name: 'Lex de Ambitu', short: 'Anti-Bribery Law', category: 'elections',
    desc: 'Harsh penalties for buying votes: exile and ten years’ exclusion from office.',
    stance: { optimates: 0.3, populares: 0.2, moderates: 0.55 }, plebs: -0.1,
    onEnact: { corruption: -8 },
    effectsText: 'Corruption −8. Bribery in elections becomes far riskier.',
  },
  lex_militaris: {
    id: 'lex_militaris', name: 'Lex Militaris', short: 'Army Reform', category: 'military',
    desc: 'Enlist landless volunteers, equip them at state expense, and promise them land on discharge.',
    stance: { optimates: -0.4, populares: 0.6, moderates: 0.25 }, plebs: 0.5,
    onEnact: { militaryStrength: 22, plebUnrest: -6, stability: -4 }, monthly: { treasury: -30_000 },
    effectsText: 'Military strength +22. Soldiers now look to their general, not the Senate, for reward.',
  },
  lex_coloniae: {
    id: 'lex_coloniae', name: 'Lex de Coloniis', short: 'Colonies Abroad', category: 'land',
    desc: 'Found citizen colonies overseas to settle the poor of Rome — at Carthage, Narbo, Corinth.',
    stance: { optimates: -0.35, populares: 0.65, moderates: 0.3 }, plebs: 0.6,
    onEnact: { plebUnrest: -9, treasury: -1_500_000, stability: 2 },
    effectsText: 'Unrest −9; costs 1.5M denarii.',
  },
  lex_cornelia_magistratibus: {
    id: 'lex_cornelia_magistratibus', name: 'Lex de Magistratibus', short: 'Expand the Magistracies', category: 'constitution',
    desc: 'Twenty quaestors and eight praetors, to govern an empire that has outgrown its offices.',
    stance: { optimates: 0.3, populares: -0.05, moderates: 0.5 }, plebs: 0,
    onEnact: { corruption: -3, stability: 3 },
    effectsText: 'Quaestors 8 → 20, praetors 6 → 8. Easier careers for everyone.',
  },
  lex_judiciaria_senatus: {
    id: 'lex_judiciaria_senatus', name: 'Lex Iudiciaria', short: 'Senatorial Juries', category: 'courts',
    desc: 'Restore the juries of the standing courts to senators alone.',
    stance: { optimates: 0.85, populares: -0.65, moderates: -0.05 }, plebs: -0.3,
    onEnact: { corruption: 8, popularPower: -6 },
    effectsText: 'Senators judge senators: prosecutions of the powerful rarely succeed. Corruption +8.',
  },
  novae_tabulae: {
    id: 'novae_tabulae', name: 'Novae Tabulae', short: 'Debt Cancellation', category: 'finance',
    desc: 'Clean slates: cancel debts across Rome and Italy.',
    stance: { optimates: -1, populares: 0.6, moderates: -0.7 }, plebs: 1,
    onEnact: { plebUnrest: -22, stability: -12, popularPower: 8 },
    effectsText: 'Unrest −22; stability −12. Every creditor in Rome hates you.',
    when: (w) => w.plebUnrest > 55,
  },
  lex_publicani: {
    id: 'lex_publicani', name: 'Lex de Publicanis', short: 'Tax Farming', category: 'finance',
    desc: 'Auction the right to collect the taxes of the provinces to companies of equestrian publicani.',
    stance: { optimates: -0.15, populares: 0.15, moderates: 0.6 }, plebs: 0,
    onEnact: { corruption: 6 }, monthly: { treasury: 70_000, alliesDiscontent: 0.05 },
    effectsText: 'Treasury +70,000/month; provincials suffer and corruption rises.',
  },
  lex_tribunicia_limit: {
    id: 'lex_tribunicia_limit', name: 'Lex de Tribunicia Potestate', short: 'Curb the Tribunes', category: 'constitution',
    desc: 'Tribunes may no longer propose laws without the Senate’s approval, and ex-tribunes may hold no further office.',
    stance: { optimates: 0.9, populares: -0.95, moderates: 0.1 }, plebs: -0.8,
    onEnact: { popularPower: -18, plebUnrest: 10, stability: 2 },
    effectsText: 'Tribunes lose the power to legislate. The populares are crippled.',
  },
  lex_aqua: {
    id: 'lex_aqua', name: 'Lex de Aqua Ducenda', short: 'New Aqueduct', category: 'public_works',
    desc: 'Fund a great new aqueduct to bring fresh water into the city.',
    stance: { optimates: 0.1, populares: 0.4, moderates: 0.6 }, plebs: 0.7,
    onEnact: { treasury: -3_000_000, plebUnrest: -6, stability: 4 },
    effectsText: 'Costs 3M denarii. Unrest −6, stability +4. The proposer gains lasting fame.',
    when: (w) => w.treasury > 3_500_000,
  },
  lex_viae: {
    id: 'lex_viae', name: 'Lex Viaria', short: 'Road Building', category: 'public_works',
    desc: 'Pave new highways through Italy and the provinces.',
    stance: { optimates: 0.2, populares: 0.25, moderates: 0.65 }, plebs: 0.3,
    onEnact: { treasury: -2_000_000, militaryStrength: 4, alliesDiscontent: -5 }, monthly: { treasury: 10_000 },
    effectsText: 'Costs 2M; legions move faster, trade flows: +10,000/month.',
    when: (w) => w.treasury > 2_500_000,
  },
  lex_maiestas: {
    id: 'lex_maiestas', name: 'Lex de Maiestate', short: 'Treason Law', category: 'courts',
    desc: 'A standing court for crimes that diminish the majesty of the Roman people.',
    stance: { optimates: 0.45, populares: -0.2, moderates: 0.2 }, plebs: 0,
    onEnact: { stability: 3 },
    effectsText: 'Enables treason prosecutions. Stability +3.',
  },
  lex_vectigalia: {
    id: 'lex_vectigalia', name: 'Lex de Portoriis', short: 'Harbour Tolls', category: 'finance',
    desc: 'Levy tolls in the ports of Italy.',
    stance: { optimates: 0.3, populares: -0.3, moderates: 0.3 }, plebs: -0.4,
    onEnact: { grain: -4 }, monthly: { treasury: 45_000, plebUnrest: 0.05 },
    effectsText: 'Treasury +45,000/month, prices rise slightly.',
  },
  lex_manumissio: {
    id: 'lex_manumissio', name: 'Lex de Libertinis', short: 'Freedmen’s Votes', category: 'citizenship',
    desc: 'Distribute the freedmen among all thirty-five tribes, giving their votes real weight.',
    stance: { optimates: -0.7, populares: 0.55, moderates: -0.1 }, plebs: 0.2,
    onEnact: { popularPower: 6, slaveUnrest: -6 },
    effectsText: 'Popular power grows; slaves see hope of freedom (slave unrest −6).',
  },
  lex_gabinia: {
    id: 'lex_gabinia', name: 'Lex Gabinia', short: 'Extraordinary Command', category: 'military',
    desc: 'Grant one man unprecedented imperium over the whole sea and its coasts to crush the pirates choking Rome’s grain.',
    stance: { optimates: -0.7, populares: 0.6, moderates: 0.15 }, plebs: 0.7,
    onEnact: { grain: 25, stability: -3 },
    effectsText: 'Grain +25. A precedent for one-man power.',
    when: (w) => w.grain < 45,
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
