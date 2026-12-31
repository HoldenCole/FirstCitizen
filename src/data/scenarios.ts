import type { Background, Era, Stats, World } from '../engine/types';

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
  /** whose army the conscripts march to join there, for the oath's line ("Pompey's legions") */
  levyWith?: string;
  /** months the conscripts' legion stays in `levy` before orders can move it (engine/soldier.ts soldierIdle) */
  levyStays?: number;
  /** Where a legion waits when there is no war anywhere. */
  garrison: string;
  /** For provincial auxiliaries. */
  auxLevy?: string;
  backgrounds: Background[];
  /** The Empire: an NPC already rules as Princeps. */
  npcPrinceps?: boolean;
  /** Italian allies are still not citizens. */
  allies: boolean;
  /** the reigning Princeps (default: Trajan) */
  princeps?: RulerDef;
  /** a general who rises against him in the first months */
  pretender?: RulerDef;
  /** the Christians are being hunted when the game starts */
  persecution?: boolean;
  /** the opening asks what you believe (the Christian centuries) */
  faithChoice?: boolean;
  /** an earlier year a boy may begin in, so that he is grown when the start's own story opens (R879): seven in 227 BC,
   *  sixteen the spring that Hannibal marches. The rest of the start is as it was; what is here stands in its place */
  boyhood?: Pick<Scenario, 'year' | 'tagline' | 'intro' | 'world'>;
}

export interface RulerDef { praenomen: string; nomen: string; cognomen: string; age: number; stats: Stats; traits: string[]; health?: number; dignitas?: number; /** data/contemporaries.ts key, for his historical death */ hist?: string; /** the offices he really held, instead of a common career */ held?: [string, number][]; /** the month he was born in (0-11) */ bornIn?: number; /** the one name Rome uses for him */ styled?: string }

export const TRAJAN: RulerDef = { praenomen: 'Marcus', nomen: 'Ulpius', cognomen: 'Traianus', age: 45, stats: { oratory: 9, martial: 16, intrigue: 9, stewardship: 12, learning: 8 }, traits: ['brave', 'honest', 'veteran'], health: 85, hist: 'trajan_f' };


const REPUBLIC: Background[] = ['heir', 'patrician', 'nobilis', 'novus', 'plebs', 'libertus', 'miles', 'socius'];

export const SCENARIOS: Scenario[] = [
  {
    id: 'hannibal', name: 'Hannibal at the Gates', year: -218, era: 'republic', allies: true,
    tagline: '218 BC. The middle Republic, and the greatest enemy Rome will ever face.',
    intro: 'Rome rules Italy and took Sicily from Carthage a generation ago. Its citizen-farmers fill the legions, its Senate is united, and its nobles still go to war in person. Now Hannibal, son of Hamilcar, has taken Saguntum, Rome\'s friend in Spain, and Rome has sent Carthage war. He is gathering an army to march on Italy by land. The next twenty years will decide whether Rome survives at all.',
    world: { treasury: 2_500_000, stability: 78, plebUnrest: 22, alliesDiscontent: 25, corruption: 15, grain: 60, militaryStrength: 60, slaveUnrest: 12, popularPower: 30 },
    laws: [], seats: { optimates: 150, moderates: 110, populares: 40 },
    garrison: 'sicilia', levy: 'italia', backgrounds: REPUBLIC,
    // Polybius 2.12-13 (Illyria, the treaty of the Ebro), 2.21-23 (the Gauls and Flaminius' land law); the praetors of
    // Sicily and Sardinia, 227 BC: Livy, Summary 20; Digest 1.2.2.32 (Pomponius)
    boyhood: {
      year: -227,
      tagline: '227 BC. Nine years of peace, more or less, and then Hannibal.',
      intro: 'It is fourteen years since Rome beat Carthage at sea and took Sicily, and the men who rowed in that war sit in the sun and tell boys about it. This spring, for the first time, praetors have sailed to govern Sicily and Sardinia. In the north the Gauls of the Po are sending round for spearmen. In Spain a Carthaginian called Hasdrubal is building a new city, and in his camp there is a young man of twenty named Hannibal, whom nobody in Rome has heard of.',
      world: { treasury: 2_200_000, stability: 76, plebUnrest: 20, alliesDiscontent: 22, corruption: 12, grain: 62, militaryStrength: 60, slaveUnrest: 10, popularPower: 34 },
    },
  },
  {
    id: 'gracchi', name: 'The Gracchan Age', year: -140, era: 'republic', allies: true,
    tagline: '140 BC. Carthage is ash. The world is Rome\'s. But Rome is not at peace with itself.',
    intro: 'Rome is mistress of the Mediterranean: Carthage and Corinth lie in ashes, and the wealth of the world pours into the city. But the small farmers who won those wars are losing their land to the great estates of the rich, and the Forum seethes.',
    world: {}, laws: ['lex_claudia'],
    garrison: 'hispania_citerior', levy: 'hispania_citerior', backgrounds: REPUBLIC,
  },
  {
    id: 'social', name: 'The Allies Rise', year: -91, era: 'republic', allies: true,
    tagline: '91 BC. Marius is old, Sulla is rising, and Italy is about to go to war with Rome.',
    intro: 'The Cimbri are destroyed, and Marius, six times consul, is an old man nursing his grudges. The legions are now armies of poor volunteers loyal to their generals. The extortion court is a political weapon, the grain dole is permanent, and the Italian allies, who fill half of every army, have waited a century for the citizenship. Their last friend in Rome is the tribune Marcus Livius Drusus, and he has made enemies of everyone.',
    world: { treasury: 5_000_000, stability: 44, plebUnrest: 50, alliesDiscontent: 82, corruption: 52, grain: 55, militaryStrength: 58, slaveUnrest: 34, popularPower: 42 },
    laws: ['lex_frumentaria', 'lex_repetundae', 'lex_tabellaria', 'lex_militaris', 'lex_maiestas'],
    seats: { optimates: 140, moderates: 90, populares: 70 },
    garrison: 'hispania_citerior', levy: 'italia', backgrounds: REPUBLIC,
  },
  {
    id: 'catiline', name: 'The Last Generation', year: -63, era: 'crisis', allies: false,
    tagline: '63 BC. Pompey is in the East, Caesar is in debt, and the Republic has twenty years left.',
    intro: 'Sulla marched on Rome, twice, and made himself dictator; the proscriptions are a living memory. Pompey is finishing Mithridates in the East with an army greater than the state\'s. In Rome, a bankrupt patrician is plotting revolution, a new man from Arpinum is consul, and a young spendthrift named Julius is buying his way to the high priesthood. All Italy south of the Po is Roman now. The Republic is the richest it has ever been, and the least governable.',
    world: { treasury: 8_000_000, stability: 30, plebUnrest: 60, alliesDiscontent: 12, corruption: 68, grain: 50, militaryStrength: 62, slaveUnrest: 30, popularPower: 46 },
    laws: ['lex_frumentaria', 'lex_repetundae', 'lex_tabellaria', 'lex_militaris', 'lex_civitate', 'lex_cornelia_magistratibus', 'lex_gabinia', 'lex_ambitus', 'lex_maiestas', 'lex_aurelia', 'lex_papia'],
    seats: { optimates: 290, moderates: 200, populares: 110 },
    // A recruit of 63 BC joins the army that is in the field: Pompey's, in Syria, which set out against the Nabataeans,
    // turned on Judaea and took the Temple at Jerusalem that autumn, and stayed in the East through the year (Josephus,
    // Antiquities 14.46–79; Dio 37.15–16); engine/hierosolyma.ts puts him at the Temple (Round 451).
    garrison: 'gallia_transalpina', levy: 'syria', levyWith: 'Pompey\'s legions', levyStays: 12, backgrounds: ['heir', 'patrician', 'nobilis', 'novus', 'plebs', 'libertus', 'miles'],
  },
  {
    // AD 19 and not 14 or 20: the game opens in January with Germanicus alive in the East, so the news of his death, the
    // ashes, Piso, Drusus, the burned books, the roof, the letter from Capri and the informers all fall to a player who
    // is sixteen at the first of them and of an age to sit in the Senate at the last.
    id: 'tiberius', name: 'The Wolf by the Ears', year: 19, era: 'principate', allies: false, npcPrinceps: true,
    tagline: 'AD 19. Tiberius rules, Germanicus is in the East, and men have begun to be careful at dinner.',
    intro: 'Augustus has been dead for five years, and has a temple. Tiberius, who did not seem to want his place, has it: a great general of fifty-nine who asks the Senate for its advice and will not say what he thinks of it. Holding the empire, he says, is holding a wolf by the ears. The people do not love him. They love his nephew Germanicus, who is in the East with his wife Agrippina, and who has quarrelled there with Gnaeus Piso, the governor of Syria. In Rome the treason law, which was made for generals who lost armies, is being tried on men who said something at supper. The Guard has a hard-working prefect called Sejanus.',
    world: { treasury: 27_000_000, stability: 66, plebUnrest: 32, alliesDiscontent: 5, corruption: 44, grain: 55, militaryStrength: 68, slaveUnrest: 20, popularPower: 48 },
    laws: ['lex_frumentaria', 'lex_repetundae', 'lex_tabellaria', 'lex_militaris', 'lex_civitate', 'lex_cornelia_magistratibus', 'lex_maiestas', 'lex_viae', 'lex_aqua'],
    seats: { optimates: 300, moderates: 230, populares: 70 },
    // The one war of that year is Tacfarinas' in Africa (Annals 2.52, 3.20-21): the recruit goes there. A Gaul signs on for the Rhine.
    garrison: 'gallia_transalpina', levy: 'africa', auxLevy: 'gallia_transalpina', backgrounds: ['heir', 'patrician', 'nobilis', 'novus', 'plebs', 'libertus', 'miles', 'provincial'],
    princeps: { praenomen: 'Tiberius', nomen: 'Claudius', cognomen: 'Nero', age: 61, stats: { oratory: 11, martial: 16, intrigue: 13, stewardship: 13, learning: 14 }, traits: ['stoic', 'wrathful', 'veteran'], health: 80, dignitas: 800, hist: 'tiberius_c',
      bornIn: 10, styled: 'Tiberius', held: [['quaestor', -23], ['praetor', -16], ['consul', -13], ['consul', -7], ['consul', 18]] },
  },
  {
    id: 'nero', name: 'The Year of Four Emperors', year: 68, era: 'principate', allies: false, npcPrinceps: true, garrison: 'hispania_citerior',
    tagline: 'AD 68. Nero sings while the provinces rise. Four men will wear the purple within a year.',
    intro: 'The last of Augustus\' line sits on the throne: Nero, not yet thirty-one, who has murdered his mother and his wife, rebuilt Rome after the great fire as a palace for himself, and toured Greece as a singer. The Senate hates him and the treasury is empty. In Gaul a governor, Julius Vindex, is writing letters to the other governors; in Spain the old general Galba, seventy and stern, is being urged to take the purple. Everyone in Rome is choosing a side, quietly. By next year four men will have been Princeps, and three of them will be dead.',
    world: { treasury: 3_000_000, stability: 30, plebUnrest: 45, alliesDiscontent: 5, corruption: 60, grain: 55, militaryStrength: 64, slaveUnrest: 25, popularPower: 50 },
    laws: ['lex_frumentaria', 'lex_repetundae', 'lex_tabellaria', 'lex_militaris', 'lex_civitate', 'lex_cornelia_magistratibus', 'lex_maiestas', 'lex_viae', 'lex_aqua'],
    seats: { optimates: 300, moderates: 230, populares: 70 },
    levy: 'hispania_citerior', auxLevy: 'hispania_citerior', backgrounds: ['heir', 'patrician', 'nobilis', 'novus', 'plebs', 'libertus', 'miles', 'provincial'],
    princeps: { praenomen: 'Nero', nomen: 'Claudius', cognomen: 'Caesar', age: 30, stats: { oratory: 11, martial: 2, intrigue: 10, stewardship: 4, learning: 12 }, traits: ['wrathful', 'epicurean', 'deceitful'], health: 75, dignitas: 500 },
    pretender: { praenomen: 'Servius', nomen: 'Sulpicius', cognomen: 'Galba', age: 70, stats: { oratory: 7, martial: 14, intrigue: 6, stewardship: 10, learning: 8 }, traits: ['stoic', 'greedy', 'veteran'], health: 60, dignitas: 700 },
  },
  {
    id: 'trajan', name: 'The Best of Princes', year: 98, era: 'principate', allies: false, npcPrinceps: true,
    tagline: 'AD 98. The Empire at its height, under a soldier-emperor from Spain.',
    intro: 'For a hundred and twenty years Rome has been ruled by a First Citizen. The Senate still meets and the consuls are still elected, but everyone knows who decides. The new Princeps is a soldier born in Spain, the first Princeps from a town of the provinces, and men say he is the best of princes. The frontiers run from the Tyne to the Euphrates. Beyond the Danube, King Decebalus of Dacia is waiting. In this Rome, a provincial can rise to the Senate, and a man of talent can rise as far as the Princeps allows.',
    world: { treasury: 30_000_000, stability: 72, plebUnrest: 25, alliesDiscontent: 5, corruption: 40, grain: 70, militaryStrength: 70, slaveUnrest: 18, popularPower: 50 },
    laws: ['lex_frumentaria', 'lex_repetundae', 'lex_tabellaria', 'lex_militaris', 'lex_civitate', 'lex_cornelia_magistratibus', 'lex_maiestas', 'lex_viae', 'lex_aqua'],
    seats: { optimates: 300, moderates: 230, populares: 70 },
    garrison: 'pannonia', levy: 'pannonia', auxLevy: 'pannonia', backgrounds: ['heir', 'patrician', 'nobilis', 'novus', 'plebs', 'libertus', 'miles', 'provincial'],
  },
  {
    id: 'decius', name: 'The Certificate of Sacrifice', year: 250, era: 'principate', allies: false, npcPrinceps: true, faithChoice: true, persecution: true,
    tagline: 'AD 250. Emperors die every few years, the Goths are over the Danube, and every citizen must sacrifice.',
    intro: 'Rome is a thousand years old, and falling apart. Emperors are made and killed by the armies every few years; the silver coins grow baser every year; plague is coming out of Egypt. The new Princeps, Decius, an old senator from the Danube, believes the gods have turned away because Romans have turned away from them. He has ordered every inhabitant of the Empire to sacrifice before a commission and receive a certificate saying so. The Christians, who are now perhaps one Roman in fifty, will not. Beyond the Danube, King Cniva and the Goths are coming.',
    world: { treasury: 2_000_000, stability: 34, plebUnrest: 45, alliesDiscontent: 5, corruption: 58, grain: 50, militaryStrength: 55, slaveUnrest: 30, popularPower: 50 },
    laws: ['lex_frumentaria', 'lex_repetundae', 'lex_tabellaria', 'lex_militaris', 'lex_civitate', 'lex_cornelia_magistratibus', 'lex_maiestas', 'lex_viae', 'lex_aqua'],
    seats: { optimates: 300, moderates: 230, populares: 70 },
    garrison: 'moesia', levy: 'pannonia', auxLevy: 'pannonia', backgrounds: ['heir', 'patrician', 'nobilis', 'novus', 'plebs', 'miles'],
    princeps: { praenomen: 'Gaius', nomen: 'Messius', cognomen: 'Decius', age: 49, stats: { oratory: 9, martial: 12, intrigue: 7, stewardship: 10, learning: 9 }, traits: ['pious', 'stoic', 'veteran'], health: 80, dignitas: 600, hist: 'decius' },
  },
  {
    id: 'diocletian', name: 'The Great Persecution', year: 303, era: 'principate', allies: false, npcPrinceps: true, faithChoice: true, persecution: true,
    tagline: 'AD 303. Four emperors rule a rebuilt Empire, and the last and greatest persecution begins.',
    intro: 'Diocletian, a Dalmatian of humble birth, has saved the Empire. He divided it among four rulers, doubled the army, reformed the coinage and the provinces, and made the emperor a lord to be approached on the knees. Now, at the urging of his Caesar Galerius, he has turned on the Christians, who are perhaps one Roman in ten and are in the army, the palace and his own family. Soldiers who will not sacrifice have already been put out of the army. This winter Galerius is pressing him for more: the churches pulled down, the scriptures burned, the clergy arrested, and in the end every man made to sacrifice.',
    world: { treasury: 14_000_000, stability: 60, plebUnrest: 30, alliesDiscontent: 5, corruption: 45, grain: 60, militaryStrength: 70, slaveUnrest: 22, popularPower: 45 },
    laws: ['lex_frumentaria', 'lex_repetundae', 'lex_tabellaria', 'lex_militaris', 'lex_civitate', 'lex_cornelia_magistratibus', 'lex_maiestas', 'lex_viae', 'lex_aqua'],
    seats: { optimates: 300, moderates: 230, populares: 70 },
    garrison: 'pannonia', levy: 'pannonia', auxLevy: 'pannonia', backgrounds: ['heir', 'patrician', 'nobilis', 'novus', 'plebs', 'miles'],
    princeps: { praenomen: 'Gaius', nomen: 'Aurelius Valerius', cognomen: 'Diocletianus', age: 59, stats: { oratory: 10, martial: 12, intrigue: 14, stewardship: 17, learning: 9 }, traits: ['shrewd', 'pious', 'diligent'], health: 70, dignitas: 800, hist: 'diocletian' },
  },
  {
    id: 'constantine', name: 'In This Sign', year: 312, era: 'principate', allies: false, npcPrinceps: true, faithChoice: true,
    tagline: 'AD 312. Maxentius holds Rome; Constantine is marching on it from Gaul.',
    intro: 'The order Diocletian built has collapsed into war among his heirs. In Rome, Maxentius, son of an old emperor, holds the city with the Praetorian Guard and the people\'s love, and the Senate\'s money. In Gaul, Constantine, son of Constantius, has his father\'s army and a mother, Helena, once an innkeeper\'s girl, they say, who lives at his court like an empress. The great persecution has ended in exhaustion: the dying Galerius granted the Christians toleration last year. Now Constantine is crossing the Alps.',
    world: { treasury: 6_000_000, stability: 32, plebUnrest: 40, alliesDiscontent: 5, corruption: 50, grain: 55, militaryStrength: 64, slaveUnrest: 25, popularPower: 50 },
    laws: ['lex_frumentaria', 'lex_repetundae', 'lex_tabellaria', 'lex_militaris', 'lex_civitate', 'lex_cornelia_magistratibus', 'lex_maiestas', 'lex_viae', 'lex_aqua'],
    seats: { optimates: 300, moderates: 230, populares: 70 },
    garrison: 'pannonia', levy: 'pannonia', auxLevy: 'pannonia', backgrounds: ['heir', 'patrician', 'nobilis', 'novus', 'plebs', 'miles'],
    princeps: { praenomen: 'Marcus', nomen: 'Aurelius Valerius', cognomen: 'Maxentius', age: 34, stats: { oratory: 10, martial: 8, intrigue: 10, stewardship: 9, learning: 8 }, traits: ['epicurean', 'generous', 'wrathful'], health: 80, dignitas: 600, hist: 'maxentius' },
    pretender: { praenomen: 'Flavius', nomen: 'Valerius', cognomen: 'Constantinus', age: 40, stats: { oratory: 13, martial: 17, intrigue: 13, stewardship: 13, learning: 10 }, traits: ['brave', 'ambitious', 'charismatic'], health: 85, dignitas: 800, hist: 'constantine' },
  },
];

export const SCENARIO_BY_ID: Record<string, Scenario> = Object.fromEntries(SCENARIOS.map((x) => [x.id, x]));
export const DEFAULT_SCENARIO = 'gracchi';

export function scenarioOf(id?: string): Scenario {
  return SCENARIO_BY_ID[id ?? DEFAULT_SCENARIO] ?? SCENARIO_BY_ID[DEFAULT_SCENARIO];
}
/** The start as a boy of its earlier year finds it (R879), or the start itself where it has none. */
export const boyhoodOf = (x: Scenario): Scenario => (x.boyhood ? { ...x, ...x.boyhood } : x);
/** The year this game began in. */
export const begunIn = (s: { flags: Record<string, number>; sflags: Record<string, string> }): number | undefined => {
  const x = SCENARIO_BY_ID[s.sflags.scenario ?? ''];
  return s.flags.boyhood && x?.boyhood ? x.boyhood.year : x?.year;
};
