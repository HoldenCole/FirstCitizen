export type Assembly = 'centuriate' | 'tribal' | 'plebeian' | 'none';

export interface OfficeDef {
  id: string;
  name: string;
  latin: string;
  minAge: number;
  /** base number of seats; may be modified by laws */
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

/** Offices contested at the annual elections, in order of announcement. */
/** The office as a noun: "the consulship", "the tribunate". */
export function officeship(id: string): string {
  const special: Record<string, string> = { tribune_plebs: 'tribunate', military_tribune: 'military tribunate', pontifex_maximus: 'chief pontificate', princeps: 'principate' };
  return special[id] ?? `${(OFFICES[id]?.name ?? id).toLowerCase()}ship`;
}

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
