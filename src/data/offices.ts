export type Assembly = 'centuriate' | 'tribal' | 'plebeian' | 'none';

export interface OfficeDef {
  id: string;
  name: string;
  latin: string;
  /** the middle Republic's figures: the rule for a year is in LADDER, and is asked there */
  minAge: number;
  /** the middle Republic's number of seats: see SEATS */
  seats: number;
  /** must have held one of these */
  requires: string[];
  plebeianOnly?: boolean;
  assembly: Assembly;
  dignitas: number; // dignitas gained on taking office
  influence: number; // influence per month in office
  senator: boolean; // enrols holder in the Senate
  canPropose: boolean;
  imperium: boolean;
  /** Office is elected every N years (censors) */
  interval?: number;
  /** min years since holding the same office again */
  repeatGap: number;
  desc: string;
  duties: string;
  rank: number; // for sorting/precedence
}

export const OFFICES: Record<string, OfficeDef> = {
  military_tribune: {
    id: 'military_tribune', name: 'Military Tribune', latin: 'Tribunus Militum', minAge: 20, seats: 24, requires: [],
    assembly: 'tribal', dignitas: 8, influence: 1, senator: false, canPropose: false, imperium: false, repeatGap: 2, rank: 1,
    desc: 'A junior officer of the legions, elected by the tribes. Not a magistracy, but the traditional first step for a young man of ambition.',
    duties: 'Serve with the legions. Gain martial experience and the respect of the soldiers.',
  },
  quaestor: {
    id: 'quaestor', name: 'Quaestor', latin: 'Quaestor', minAge: 30, seats: 8, requires: [],
    assembly: 'tribal', dignitas: 20, influence: 2, senator: true, canPropose: false, imperium: false, repeatGap: 99, rank: 2,
    desc: 'Financial officer of the Republic. Holding the quaestorship enrols you in the Senate for life.',
    duties: 'Audit the treasury or keep the accounts of a provincial governor.',
  },
  tribune_plebs: {
    id: 'tribune_plebs', name: 'Tribune of the Plebs', latin: 'Tribunus Plebis', minAge: 27, seats: 10, requires: [], plebeianOnly: true,
    assembly: 'plebeian', dignitas: 18, influence: 4, senator: false, canPropose: true, imperium: false, repeatGap: 9, rank: 3,
    desc: 'Sacrosanct protector of the plebs. May veto any act of a magistrate or the Senate and carry laws straight to the Plebeian Council.',
    duties: 'Defend the common people. Your person is sacred; harming you is sacrilege — usually.',
  },
  aedile: {
    id: 'aedile', name: 'Aedile', latin: 'Aedilis', minAge: 36, seats: 4, requires: ['quaestor'],
    assembly: 'tribal', dignitas: 25, influence: 3, senator: true, canPropose: false, imperium: false, repeatGap: 99, rank: 4,
    desc: 'Overseer of the city: temples, markets, the grain supply — and the public games that win the hearts of voters.',
    duties: 'Stage the games. Keep bread in the markets and the streets in repair.',
  },
  praetor: {
    id: 'praetor', name: 'Praetor', latin: 'Praetor', minAge: 39, seats: 6, requires: ['quaestor'],
    assembly: 'centuriate', dignitas: 45, influence: 5, senator: true, canPropose: true, imperium: true, repeatGap: 99, rank: 5,
    desc: 'Judge and commander, holder of imperium. After the year in Rome, a praetor goes out to govern a province.',
    duties: 'Preside over the courts. You may propose laws and lead armies.',
  },
  consul: {
    id: 'consul', name: 'Consul', latin: 'Consul', minAge: 42, seats: 2, requires: ['praetor'],
    assembly: 'centuriate', dignitas: 100, influence: 9, senator: true, canPropose: true, imperium: true, repeatGap: 10, rank: 6,
    desc: 'Supreme magistrate of the Republic. The year itself bears your name. Afterward: a great province, and the legions.',
    duties: 'Preside over the Senate, set its agenda, propose laws, and command the armies of Rome.',
  },
  censor: {
    id: 'censor', name: 'Censor', latin: 'Censor', minAge: 44, seats: 2, requires: ['consul'], interval: 5,
    assembly: 'centuriate', dignitas: 120, influence: 7, senator: true, canPropose: false, imperium: false, repeatGap: 99, rank: 7,
    desc: 'Guardian of public morals and keeper of the census. Censors revise the roll of the Senate — and can strike enemies from it.',
    duties: 'Conduct the census, let public contracts, and purge unworthy senators.',
  },
  pontifex_maximus: {
    id: 'pontifex_maximus', name: 'Pontifex Maximus', latin: 'Pontifex Maximus', minAge: 35, seats: 1, requires: ['quaestor'],
    assembly: 'tribal', dignitas: 80, influence: 5, senator: true, canPropose: false, imperium: false, repeatGap: 99, rank: 6,
    desc: 'High priest of the state religion, held for life. Elected only when the office falls vacant.',
    duties: 'Oversee the calendar, the Vestals, and the sacred law.',
  },
  dictator: {
    id: 'dictator', name: 'Dictator', latin: 'Dictator', minAge: 40, seats: 1, requires: ['consul'],
    assembly: 'none', dignitas: 150, influence: 15, senator: true, canPropose: true, imperium: true, repeatGap: 99, rank: 9,
    desc: 'Appointed in grave emergency, with absolute power for six months.',
    duties: 'Save the Republic. Or remake it.',
  },
  princeps: {
    id: 'princeps', name: 'First Citizen', latin: 'Princeps', minAge: 0, seats: 1, requires: [],
    assembly: 'none', dignitas: 300, influence: 25, senator: true, canPropose: true, imperium: true, repeatGap: 0, rank: 10,
    desc: 'First among equals in name; master of the world in fact.',
    duties: 'Rule. Keep the legions paid, the Senate flattered, the plebs fed — and choose an heir.',
  },
};

// ————— the ladder of offices, age by age —————
// One table by the year a man would hold the office (its term, not the poll). Every rule of age, order and number stands
// here and is asked through engine/elections.ts (leastAge, needsFirst, ladderNote) and engine/util.ts seatsFor.
//
//   before 180 BC   no legal ages (Livy 40.44.1; Scipio aedile in 213 at about twenty-two, Livy 25.2.6): ten campaigns
//                   before a first office (Polybius 6.19.4), and custom for the rest. Aediles and quaestors went straight
//                   to the consulship (Flamininus in 198, Livy 32.7.8-12), and an office could follow the last at once.
//   180 BC          the lex Villia annalis: aedile 36, praetor 39, consul 42, and two years between curule offices.
//   81 BC           Sulla: the quaestorship first, at thirty, then the praetorship (Appian, Civil Wars 1.100).
//   43 to 30 BC     the Three give the offices, and look at no man's years (Dio 48.43, 48.53).
//   Augustus        quaestor at 25, praetor at 30 (Dio 52.20.1-2); a plebeian is aedile or tribune between them;
//                   consul from about thirty-two for a patrician to about forty-two for a new man.
//   after 250       no aediles and no tribunes are named (data/imperium.ts OFFICE_ENDS).
//   from Constantine quaestor and praetor are burdens on the sons of senators, boys among them (Theodosian Code 6.4);
//                   from 320 (LISTED_FROM) no one stands for them: engine/praetura.ts.
export type LadderId = 'custom' | 'villia' | 'sulla' | 'three' | 'empire' | 'soldiers' | 'christian';
export interface LadderAge {
  id: LadderId;
  /** first and last year of the term it holds for */
  from: number;
  to: number;
  /** the least age in the year of office; where custom only counts, the age men think right (see `floor`) */
  ages: Record<string, number>;
  /** no law of ages: he may stand from this age, and each year short of `ages` costs him votes */
  floor?: Record<string, number>;
  /** he must have held one of these; a second list must be met as well by a plebeian */
  requires: Record<string, string[]>;
  plebeianAlso?: Record<string, string[]>;
  /** how much younger a patrician may stand */
  patricianYears: number;
  /** the consul's age by birth: a patrician, the son of a consular house, anyone else */
  consulByBirth?: [number, number, number];
  /** two years must pass between curule offices */
  biennium: boolean;
  /** the line under the table of offices */
  note: string;
}
const BASE_AGES = { military_tribune: 20, quaestor: 30, tribune_plebs: 27, aedile: 36, praetor: 39, consul: 42, censor: 44, pontifex_maximus: 35, dictator: 40, princeps: 0 };
const BASE_NEEDS: Record<string, string[]> = { military_tribune: [], quaestor: [], tribune_plebs: [], aedile: ['quaestor'], praetor: ['quaestor'], consul: ['praetor'], censor: ['consul'], pontifex_maximus: ['quaestor'], dictator: ['consul'] };
const EMPIRE_AGES = { ...BASE_AGES, military_tribune: 18, quaestor: 25, tribune_plebs: 27, aedile: 27, praetor: 30, consul: 42 };
export const LADDER: LadderAge[] = [
  { id: 'custom', from: -9999, to: -180, ages: { ...BASE_AGES, military_tribune: 18, quaestor: 27, tribune_plebs: 27, aedile: 30, praetor: 34, consul: 37 },
    floor: { ...BASE_AGES, military_tribune: 18, quaestor: 22, tribune_plebs: 24, aedile: 22, praetor: 28, consul: 30, censor: 40 },
    requires: { ...BASE_NEEDS, aedile: [], praetor: ['quaestor', 'aedile', 'tribune_plebs'], consul: ['praetor', 'aedile', 'quaestor'] }, patricianYears: 0, biennium: false,
    note: 'No law fixes a man\'s age for any office, only custom: ten campaigns first, and the rest when men think him ready. The ages here are the usual ones. A younger man may stand, and every year he is short of them costs him votes.' },
  { id: 'villia', from: -179, to: -81, ages: BASE_AGES, requires: BASE_NEEDS, patricianYears: 2, biennium: true,
    note: 'The law of Villius fixes the ages. Patricians may stand two years younger. Two years must pass between curule magistracies (aedile, praetor, consul). After the praetorship and consulship you govern a province.' },
  { id: 'sulla', from: -80, to: -30, ages: BASE_AGES, requires: BASE_NEEDS, patricianYears: 2, biennium: true,
    note: 'By Sulla\'s law the quaestorship comes first, then the praetorship, then the consulship, each at its age. Patricians may stand two years younger. Two years must pass between curule magistracies (aedile, praetor, consul). After the year in Rome a praetor or consul governs a province.' },
  { id: 'three', from: -42, to: -30, ages: { ...EMPIRE_AGES, consul: 33 }, requires: BASE_NEEDS, patricianYears: 0, biennium: false,
    note: 'The Three hold the state, and the offices are theirs to give. They have had a boy chosen quaestor who put on the toga of manhood the day after. The ages here are those at which they will usually listen.' },
  { id: 'empire', from: -29, to: 250, ages: EMPIRE_AGES, requires: { ...BASE_NEEDS, tribune_plebs: ['quaestor'] }, plebeianAlso: { praetor: ['aedile', 'tribune_plebs'] }, patricianYears: 0, consulByBirth: [32, 37, 42], biennium: false,
    note: 'Quaestor at twenty-five, praetor at thirty. Between them a plebeian is aedile or tribune of the plebs, one or the other; a patrician goes straight on. The consulship goes by birth: a patrician may have it at about thirty-two, the son of a consular house at thirty-seven, a new man at forty-two.' },
  { id: 'soldiers', from: 251, to: 299, ages: EMPIRE_AGES, requires: BASE_NEEDS, patricianYears: 0, consulByBirth: [32, 37, 42], biennium: false,
    note: 'Quaestor at twenty-five, praetor at thirty. No aediles or tribunes of the plebs are named any more. The consulship goes by birth: a patrician may have it at about thirty-two, the son of a consular house at thirty-seven, a new man at forty-two.' },
  { id: 'christian', from: 300, to: 9999, ages: { ...EMPIRE_AGES, quaestor: 16, praetor: 20 }, requires: BASE_NEEDS, patricianYears: 0, consulByBirth: [32, 37, 42], biennium: false,
    note: 'The quaestorship and the praetorship are for the sons of senators, and boys have held both: their work is to pay for games. There are no aediles, no tribunes of the plebs and no censors. The consulship is the emperor\'s to give.' },
];
/** The rules for a term. `three`: Antony, Lepidus and the young Caesar hold the state in this game; `emperors`: Rome has one. A
 *  Republic that outlives its years keeps Sulla's ladder, and one man's rule before Augustus has it too. */
export function ladderFor(termYear: number, three = false, emperors = termYear >= -29): LadderAge {
  const y = emperors ? termYear : Math.min(-30, termYear);
  if (y >= -42 && y <= -30 && three) return LADDER.find((l) => l.id === 'three')!;
  return LADDER.find((l) => l.id !== 'three' && y >= l.from && y <= l.to)!;
}
/** The first year of office for which no one stands for the quaestorship or the praetorship: the Senate lists the men. */
export const LISTED_FROM = 321;
export const LISTED = ['quaestor', 'praetor'];

/** How many were chosen each year, from the first term on. Praetors: Livy Periochae 20 and 32.27.6; Sulla's eight; Dio
 *  42.51, 43.49, 43.51 (Caesar's ten, fourteen and sixteen); Dio 53.32 and Velleius 2.89 (eight, then ten); Tacitus, Annals 1.14
 *  (twelve); Digest 1.2.2.32 (eighteen). Quaestors: Tacitus, Annals 11.22 (Sulla's twenty); Dio 43.47 (Caesar's forty). Aediles:
 *  Dio 43.51 (six from 44 BC). */
export const SEATS: Record<string, [from: number, n: number][]> = {
  praetor: [[-9999, 4], [-197, 6], [-80, 8], [-46, 10], [-45, 14], [-44, 16], [-29, 8], [-22, 10], [14, 12], [97, 18]],
  quaestor: [[-9999, 8], [-80, 20], [-45, 40], [-43, 20]],
  aedile: [[-9999, 4], [-43, 6]],
};
/** Rules on holding the consulship again, by term: no second one at all (Livy, Periochae 56), and the ten years between two,
 *  which the people set aside while Hannibal was in Italy (Livy 27.6.7). */
export const CONSUL_ONCE: [number, number] = [-150, -105];
export const CONSUL_AGAIN_FREELY: [number, number] = [-216, -202];

/** The office as a noun: "the consulship", "the tribunate". */
export function officeship(id: string): string {
  const special: Record<string, string> = { tribune_plebs: 'tribunate', military_tribune: 'military tribunate', pontifex_maximus: 'chief pontificate', princeps: 'principate' };
  return special[id] ?? `${(OFFICES[id]?.name ?? id).toLowerCase()}ship`;
}

/** Offices contested at the annual elections, in order of announcement. */
export const ELECTED_OFFICES = ['consul', 'praetor', 'aedile', 'tribune_plebs', 'quaestor', 'military_tribune'];

export const ELECTION_MONTH = 6; // Quintilis — the comitia meet in high summer
export const DECLARE_BY_MONTH = 5;

export interface RankDef {
  id: string;
  name: string;
  latin: string;
  desc: string;
  requirement: string;
}

/** The foot of the ladder for a man who is no citizen: an Italian of the allied towns before 90 BC, a man of the provinces. */
export const FOREIGN_RANK: Record<'socius' | 'provincial', RankDef> = {
  socius: { id: 'socius', name: 'Italian Ally', latin: 'Socius', desc: 'A free man of an allied town of Italy, with its own magistrates and its own laws. You march with Rome and do not vote there.', requirement: 'Born in an allied town. The way up is the Roman citizenship.' },
  provincial: { id: 'peregrinus', name: 'Provincial', latin: 'Peregrinus', desc: 'A free man of the provinces, under the law of your own people. You may serve Rome, and may not vote there or hold her offices.', requirement: 'Born free, and not a Roman. The way up is the Roman citizenship.' },
};
export const RANKS: RankDef[] = [
  { id: 'plebs', name: 'Private Citizen', latin: 'Privatus', desc: 'A Roman citizen who has held no office and sits in no order: patrician or plebeian, rich or poor, you are a private man until the People elect you.', requirement: 'Born a Roman citizen.' },
  { id: 'eques', name: 'Equestrian', latin: 'Eques', desc: 'A man of the census class of knights, wealthy enough to serve on horseback.', requirement: 'Property worth 100,000 denarii, or born to the order.' },
  { id: 'senator', name: 'Senator', latin: 'Senator', desc: 'A member of the Senate of Rome, the council of former magistrates.', requirement: 'Hold the quaestorship (or be enrolled by the censors).' },
  { id: 'praetorius', name: 'Praetorian', latin: 'Vir Praetorius', desc: 'A former praetor — a man of imperium, ranked high in debate.', requirement: 'Hold the praetorship.' },
  { id: 'consularis', name: 'Consular', latin: 'Vir Consularis', desc: 'A former consul. Your family is ennobled forever.', requirement: 'Hold the consulship.' },
  { id: 'censorius', name: 'Censorian', latin: 'Vir Censorius', desc: 'A former censor, the summit of the senatorial career.', requirement: 'Hold the censorship.' },
  { id: 'princeps_senatus', name: 'Leader of the Senate', latin: 'Princeps Senatus', desc: 'First to speak in every debate. The most respected man in Rome.', requirement: 'Be chosen by the censors as the most distinguished senator.' },
  { id: 'princeps', name: 'First Citizen', latin: 'Princeps Civitatis', desc: 'Master of the Roman world.', requirement: 'End the Republic — by consensus or by the sword.' },
];
