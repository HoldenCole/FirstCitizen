// The freedman (Libertus): what he is in law, who his patron is, and what is shut to him. Kept free of event imports so
// that the elections, the army, the marriage market and the new game can ask.
//
// - Freed with full form (the praetor's rod, the census, a will) he is a citizen, with his patron's praenomen and nomen
//   and his own slave name for a cognomen. He votes in one of the four urban tribes (in 168 BC they were put into one,
//   the Esquilina: Livy 45.15), holds no magistracy, does not sit in the Senate and is not levied for the legions.
// - Exceptions in the great crises: freedmen with children were enrolled for the fleet and the city in 217 BC (Livy
//   22.11), and twelve cohorts of them held the coast in 90 BC (Livy, Per. 74; Appian, Civil Wars 1.49).
// - Under the lex Aelia Sentia (AD 4) a slave freed before he was thirty, or freed without the form, does not become a
//   citizen but a Junian Latin: free while he lives, but he makes no will, and at his death what he has goes to his
//   patron as if he had never been freed (Gaius 1.17-24, 3.56). Gaius 1.28-35 and Ulpian's Rules 3 list his ways out.
// - The lex Papia (AD 9) gives the patron of a man worth 100,000 sesterces a child's share, unless he leaves three
//   children; before it the praetor gave him half if there was no child of the man's own (Gaius 3.41-42).
// - From 18 BC senators and their children may not marry a freed person (Digest 23.2.44).
// - The gold ring from Caesar's hand made a knight even of a freedman (Tacitus, Histories 1.13, 2.57).
// - His son, born after the rod, is freeborn: Flavius was aedile in 304 BC, Horace a tribune of the soldiers.
import type { Faction, Family, GameState, Person } from './types';
import { chance, pick, randInt } from './rng';
import { famousNames, houseNameOk, namesakeClash } from '../data/contemporaries';
import { fmtMoney, log, netWorth, newId, shortName } from './util';

/** This game's house began with a freed slave. */
export const freedHouse = (s: GameState): boolean => s.sflags.background === 'libertus';
/** The man you play was himself a slave. */
export const isFreedman = (s: GameState): boolean => freedHouse(s) && (s.player.generation ?? 1) <= 1;

/** The man you play was born free, to a father who had been a slave. */
export const isFreedSon = (s: GameState): boolean => freedHouse(s) && s.player.generation === 2;
/** A person of the house freed from slavery (not born free): the man himself, or one of his own whom he bought out. */
export const wasSlave = (s: GameState, id: string): boolean => (isFreedman(s) && id === s.playerId) || !!s.flags[`freed_${id}`];
/** Free, but no citizen: freed young, or without the form, after AD 4. */
export const isLatin = (s: GameState): boolean => !!s.flags.latinus;

/** The age at which he is freed. Under the lex Aelia Sentia thirty makes a citizen; a younger man can be freed all the same. */
export const FREED_AGES = [22, 30] as const;
export const freedAge = (principate: boolean, asked?: number): number => (asked === 22 || asked === 30 ? asked : principate ? 30 : 22);

/** The rich trades' stock names for slaves, all found on Roman tombs. */
export const SERVILE = ['Eros', 'Hilarus', 'Philo', 'Antiochus', 'Pamphilus', 'Diogenes', 'Felix', 'Faustus', 'Primus', 'Salvius', 'Nicephorus', 'Apollonius'] as const;

export type PatronMind = 'avarus' | 'gloriosus' | 'senex';
export const MINDS: PatronMind[] = ['avarus', 'gloriosus', 'senex'];
export const patronOf = (s: GameState): Person | undefined => { const p = s.people[s.sflags.libPatron ?? '']; return p?.alive ? p : undefined; };
export const mindOf = (s: GameState): PatronMind => (s.sflags.libMind as PatronMind) ?? 'avarus';

/** A man freed the other day is known to nobody yet (R587): what is shut to him until his patron brings him, or until he has
 *  made a name of his own. The courts, half a year; the emperor's morning reception, a year. Null when it is open. */
export const BROUGHT = { court: { months: 6, opinion: 15, dignitas: 8 }, palace: { months: 12, opinion: 30, dignitas: 15 } } as const;
export function notBroughtYet(s: GameState, where: keyof typeof BROUGHT): string | null {
  if (!isFreedman(s)) return null;
  const b = BROUGHT[where], p = patronOf(s), me = s.people[s.playerId];
  if (s.stats.monthsPlayed >= b.months || (me?.dignitas ?? 0) >= b.dignitas || s.flags.equestrian || me?.senator) return null;
  if (p && !p.exiled && p.opinion >= b.opinion) return null;
  const by = p && !p.exiled ? `, unless your patron brings you first (his opinion ${b.opinion}; it is ${Math.round(p.opinion)})` : '';
  const when = b.months - s.stats.monthsPlayed === 1 ? 'in a month' : `in ${b.months - s.stats.monthsPlayed} months`;
  return where === 'court'
    ? `Nobody gives his case to a man who was a slave the other day. You will be known in the Forum ${when}, or with dignitas ${b.dignitas}${by}.`
    : `The doorkeepers of the palace have your name on no list. It will be there ${when}, or with dignitas ${b.dignitas}${by}.`;
}

const PATRON_COG = ['Varro', 'Bassus', 'Crispus', 'Macer', 'Celer', 'Naso', 'Rufus', 'Pansa', 'Gallus', 'Niger'];

/** The house he was freed from: his patron, whose name he bears, and the patron's grown son. Called by the new game. */
export function makePatron(s: GameState, praenomen: string, nomen: string, makePerson: (s: GameState, o: Partial<Person> & { familyId: string; gender: 'm' | 'f'; birthYear: number; nomen: string; keepName?: boolean }) => Person): Person {
  const mind = pick(s, MINDS);
  s.sflags.libMind = mind;
  const living = new Set(Object.values(s.people).filter((x) => x.alive).map((x) => `${x.praenomen}|${x.nomen}|${x.cognomen ?? ''}`));
  const son = praenomen === 'Lucius' ? 'Gaius' : 'Lucius';
  const ok = (p: string, c: string) => !living.has(`${p}|${nomen}|${c}`) && !famousNames(s.sflags.scenario).has(`${p}|${nomen}|${c}`) && houseNameOk(nomen, c, s.year)
    && !namesakeClash({ praenomen: p, nomen, cognomen: c, gender: 'm' }, s.year, false, s.sflags.scenario);
  const start = randInt(s, 0, PATRON_COG.length - 1);
  const names = PATRON_COG.map((_, i) => PATRON_COG[(start + i) % PATRON_COG.length]);
  const cognomen = names.find((c) => ok(praenomen, c) && ok(son, c)) ?? names[0];
  const faction = pick(s, ['optimates', 'moderates', 'populares'] as Faction[]);
  const fam: Family = { id: newId(s, 'f'), nomen, cognomen, patrician: false, prestige: mind === 'gloriosus' ? 32 : 18, wealth: mind === 'avarus' ? 400_000 : 180_000, faction, relation: 20 };
  s.families[fam.id] = fam;
  const p = makePerson(s, { familyId: fam.id, gender: 'm', birthYear: s.year - (mind === 'senex' ? randInt(s, 62, 66) : randInt(s, 45, 52)), praenomen, nomen, cognomen, faction, health: 85, opinion: mind === 'senex' ? 35 : 20, ambition: mind === 'gloriosus' ? 0.7 : 0.1, keepName: true });
  if (mind === 'gloriosus') { p.offices.push({ office: 'quaestor', year: s.year - 12 }); p.senator = true; p.dignitas = 30; }
  const heir = makePerson(s, { familyId: fam.id, gender: 'm', birthYear: s.year - randInt(s, 18, 21), praenomen: son, nomen, cognomen, faction, fatherId: p.id, opinion: chance(s, 0.5) ? -10 : 5, ambition: 0.4, keepName: true });
  p.childrenIds.push(heir.id);
  fam.headId = p.id;
  s.sflags.libPatron = p.id;
  return p;
}

const URBAN = ['Suburana', 'Palatina', 'Esquilina', 'Collina'];
/** The urban tribe a freedman's house is enrolled in, father and son. */
export function urbanTribe(s: GameState, nomen: string): string {
  if (s.sflags.scenario === 'gracchi') return 'Esquilina'; // the one tribe left to them since 168 BC (Livy 45.15)
  return URBAN[[...nomen].reduce((a, c) => a + c.charCodeAt(0), 0) % URBAN.length];
}

/** What the law shuts to him, in the words the game gives for it. */
export const NO_OFFICE = 'You were born a slave. No freedman holds a magistracy or sits in the Senate; a son born to you now is freeborn, and may stand.';
export const NO_LEGION = 'You were born a slave, and the legions take only the freeborn.';
export const noMatch = (s: GameState): string => (s.year >= -18
  ? 'No great house is open to you: since 18 BC the law forbids a senator\'s family to marry a freed slave. Look in your own street.'
  : 'No great house would give a daughter to a man who has been a slave. Look in your own street.');

/** What a slave for a father, or a father-in-law, takes from the odds of a match with a house of the lists. */
export const FREED_KIN_ODDS = 0.15;

/** What the patron takes from the estate of a dead freedman, as a share of it, and why. */
export function patronShare(s: GameState, worth: number, children: number): { share: number; why: string } {
  if (!patronOf(s)) return { share: 0, why: '' };
  if (isLatin(s)) return { share: 1, why: 'a Latin dies as he was born, a slave, and all he had is his patron\'s' };
  if (s.year >= 9 && worth >= 25_000) return children >= 3 ? { share: 0, why: '' } : { share: children === 0 ? 0.5 : 1 / (children + 1), why: `the Papian law gives a rich freedman's patron ${children === 2 ? 'a third' : 'a half'} when he leaves fewer than three children` };
  return children ? { share: 0, why: '' } : { share: 0.5, why: 'the praetor gives the patron half when a freedman leaves no child of his own' };
}

/** The freedman is dead: his patron takes what the law gives him before the heir sees the rest. Rolls no dice. */
export function takePatronShare(s: GameState, deadId: string): void {
  const p = patronOf(s), dead = s.people[deadId];
  if (!isFreedman(s) || !p || !dead) return;
  // the edict counts his own children, not one adopted or taken in; a child born a slave is no heir in law
  const kids = dead.childrenIds.filter((id) => s.people[id]?.alive && s.people[id].fatherId === deadId && !s.flags[`freed_${id}`]).length;
  const { share, why } = patronShare(s, netWorth(s), kids);
  if (!share) return;
  const took = Math.round(Math.max(0, s.player.money) * share);
  s.player.money -= took;
  if (share === 1) { s.player.properties = []; s.player.ventures = []; }
  if (!took && share < 1) return;
  s.families[p.familyId].wealth += took;
  const what = share === 1 ? `all of it, ${fmtMoney(took)} denarii and every property` : `${fmtMoney(took)} denarii`;
  log(s, `${shortName(p)}, the dead man's patron, takes his share of the estate: ${what}. The reason is that ${why}.`, 'bad');
  s.player.houseHistory.push(`${s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`}: ${shortName(p)}, as patron, took ${what} from the estate.`);
}

/** Scenes that suppose a man born free, with a father, a tutor, schoolfellows or a house's name behind him. */
export const FREEBORN_ONLY: ReadonlySet<string> = new Set<string>(['house_disappointed', 'first_beard', 'tiro_pick', 'board_coin', 'kin_brother_share', 'son_freedwoman', 'munera', 'intro_orbus', 'intro_solus', 'sol_domi', 'sol_quis', 'sol_praemium', 'sol_toga', 'sol_par', 'sol_olim', 'sol_causa', 'tab_cuius', 'tab_toga']);
export const shutToFreed = (s: GameState, eventId: string): boolean => isFreedman(s) && FREEBORN_ONLY.has(eventId);
