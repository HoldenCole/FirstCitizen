import type { Background, Era, World } from '../engine/types';

/** A start date: the year, the state of Rome, and who you can be. */
export interface Scenario {
  id: string;
  name: string;
  year: number;
  era: Era;
  /** One line for the picker. */
  tagline: string;
  /** The state of the world, for the opening event. */
  intro: string;
  world: Partial<Omit<World, 'wars'>>;
  /** Laws already on the books. */
  laws: string[];
  seats?: { optimates: number; moderates: number; populares: number };
  /** Province where conscripts and allies are levied. */
  levy: string;
  /** Where a legion waits when there is no war anywhere. */
  garrison: string;
  /** For provincial auxiliaries. */
  auxLevy?: string;
  backgrounds: Background[];
  /** The Empire: an NPC already rules as Princeps. */
  npcPrinceps?: boolean;
  /** Italian allies are still not citizens. */
  allies: boolean;
}

const REPUBLIC: Background[] = ['heir', 'patrician', 'nobilis', 'novus', 'plebs', 'miles', 'socius'];

export const SCENARIOS: Scenario[] = [
  {
    id: 'hannibal', name: 'Hannibal at the Gates', year: -218, era: 'republic', allies: true,
    tagline: '218 BC. The middle Republic, and the greatest enemy Rome will ever face.',
    intro: 'Rome rules Italy and has just taken Sicily from Carthage. Its citizen-farmers fill the legions, its Senate is united, and its nobles still go to war in person. Now Hannibal, son of Hamilcar, has crossed the Alps. The next twenty years will decide whether Rome survives at all.',
    world: { treasury: 2_500_000, stability: 78, plebUnrest: 22, alliesDiscontent: 25, corruption: 15, grain: 60, militaryStrength: 60, slaveUnrest: 12, popularPower: 30 },
    laws: [], seats: { optimates: 150, moderates: 110, populares: 40 },
    garrison: 'sicilia', levy: 'italia', backgrounds: REPUBLIC,
  },
  {
    id: 'gracchi', name: 'The Gracchan Age', year: -140, era: 'republic', allies: true,
    tagline: '140 BC. Carthage is ash. The world is Rome\'s. But Rome is not at peace with itself.',
    intro: 'Rome is mistress of the Mediterranean: Carthage and Corinth lie in ashes, and the wealth of the world pours into the city. But the small farmers who won those wars are losing their land to the great estates of the rich, and the Forum seethes.',
    world: {}, laws: [],
    garrison: 'hispania_citerior', levy: 'hispania_citerior', backgrounds: REPUBLIC,
  },
  {
    id: 'social', name: 'The Allies Rise', year: -91, era: 'republic', allies: true,
    tagline: '91 BC. Marius is old, Sulla is rising, and Italy is about to go to war with Rome.',
    intro: 'The Cimbri are destroyed, and Marius, consul seven times, is an old man nursing his grudges. The legions are now armies of poor volunteers loyal to their generals. The extortion court is a political weapon, the grain dole is permanent, and the Italian allies, who fill half of every army, have waited a century for the citizenship. Their last friend in Rome has just been murdered.',
    world: { treasury: 5_000_000, stability: 44, plebUnrest: 50, alliesDiscontent: 82, corruption: 52, grain: 55, militaryStrength: 58, slaveUnrest: 34, popularPower: 42 },
    laws: ['lex_frumentaria', 'lex_repetundae', 'lex_tabellaria', 'lex_militaris'],
    seats: { optimates: 140, moderates: 90, populares: 70 },
    garrison: 'hispania_citerior', levy: 'italia', backgrounds: REPUBLIC,
  },
  {
    id: 'catiline', name: 'The Last Generation', year: -63, era: 'crisis', allies: false,
    tagline: '63 BC. Pompey is in the East, Caesar is in debt, and the Republic has twenty years left.',
    intro: 'Sulla marched on Rome, twice, and made himself dictator; the proscriptions are a living memory. Pompey is finishing Mithridates in the East with an army greater than the state\'s. In Rome, a bankrupt patrician is plotting revolution, a new man from Arpinum is consul, and a young spendthrift named Julius is buying his way to the high priesthood. All Italy south of the Po is Roman now. The Republic is the richest it has ever been, and the least governable.',
    world: { treasury: 8_000_000, stability: 30, plebUnrest: 60, alliesDiscontent: 12, corruption: 68, grain: 50, militaryStrength: 62, slaveUnrest: 30, popularPower: 46 },
    laws: ['lex_frumentaria', 'lex_repetundae', 'lex_tabellaria', 'lex_militaris', 'lex_civitate', 'lex_cornelia_magistratibus', 'lex_gabinia', 'lex_ambitus'],
    seats: { optimates: 290, moderates: 200, populares: 110 },
    garrison: 'gallia_transalpina', levy: 'gallia_transalpina', backgrounds: ['heir', 'patrician', 'nobilis', 'novus', 'plebs', 'miles'],
  },
  {
    id: 'trajan', name: 'The Best of Princes', year: 98, era: 'principate', allies: false, npcPrinceps: true,
    tagline: 'AD 98. The Empire at its height, under a soldier-emperor from Spain.',
    intro: 'For a hundred and twenty years Rome has been ruled by a First Citizen. The Senate still meets and the consuls are still elected, but everyone knows who decides. The new Princeps is a soldier born in Spain, the first not born in Italy, and men say he is the best of princes. The frontiers run from the Tyne to the Euphrates. Beyond the Danube, King Decebalus of Dacia is waiting. In this Rome, a provincial can rise to the Senate, and a man of talent can rise as far as the Princeps allows.',
    world: { treasury: 30_000_000, stability: 72, plebUnrest: 25, alliesDiscontent: 5, corruption: 40, grain: 70, militaryStrength: 70, slaveUnrest: 18, popularPower: 50 },
    laws: ['lex_frumentaria', 'lex_repetundae', 'lex_tabellaria', 'lex_militaris', 'lex_civitate', 'lex_cornelia_magistratibus', 'lex_maiestas', 'lex_viae', 'lex_aqua'],
    seats: { optimates: 300, moderates: 230, populares: 70 },
    garrison: 'pannonia', levy: 'pannonia', auxLevy: 'pannonia', backgrounds: ['heir', 'patrician', 'nobilis', 'novus', 'plebs', 'miles', 'provincial'],
  },
];

export const SCENARIO_BY_ID: Record<string, Scenario> = Object.fromEntries(SCENARIOS.map((x) => [x.id, x]));
export const DEFAULT_SCENARIO = 'gracchi';

export function scenarioOf(id?: string): Scenario {
  return SCENARIO_BY_ID[id ?? DEFAULT_SCENARIO] ?? SCENARIO_BY_ID[DEFAULT_SCENARIO];
}
