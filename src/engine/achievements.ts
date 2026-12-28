// Honours of the house: milestones checked each month and shown in the Legacy card, grouped by the part of the game
// they belong to. An id is saved in s.player.achievements and is also the Steam achievement's API name (FC_ and the
// id in capitals: steamApiName, and the table in docs/ACHIEVEMENTS.md), so an id must never change once shipped.
//
// A check runs every month for every honour not yet won, so it reads state that is already there and stays cheap: a
// flag, a counter, the player's own kin, the house chronicle (cached below), never a walk over all of Rome. A moment
// that leaves no trace in the state is granted where it happens instead (triumph.ts, purple.ts, court.ts, era.ts,
// events.ts, turn.ts, decisions.ts push the id themselves); those honours have no check.
import type { GameState, Person } from './types';
import { COURSES } from '../data/schools';
import { CALLING_XP } from '../data/trades';
import { SCENARIO_BY_ID } from '../data/scenarios';
import { age, hasHeld, log, netWorth, player, playerHouseAll, yearsBetween } from './util';
import { thisMove } from './memo';
import { followers } from './followingState';
import { leastAge } from './elections';

/** The parts of the game, in the order the Legacy card shows them. */
export type AchievementSegment =
  | 'youth' | 'life' | 'elections' | 'senate' | 'courts' | 'family' | 'rivals' | 'war' | 'money' | 'religion' | 'history' | 'endgame' | 'greatness';

export const ACHIEVEMENT_SEGMENTS: { id: AchievementSegment; name: string }[] = [
  { id: 'youth', name: 'Childhood and youth' },
  { id: 'life', name: 'Life in Rome' },
  { id: 'elections', name: 'Elections' },
  { id: 'senate', name: 'The Senate and the laws' },
  { id: 'courts', name: 'The courts' },
  { id: 'family', name: 'Family and dynasty' },
  { id: 'rivals', name: 'Friends, rivals and houses' },
  { id: 'war', name: 'War, command and provinces' },
  { id: 'money', name: 'Money' },
  { id: 'religion', name: 'Religion and festivals' },
  { id: 'history', name: 'History' },
  { id: 'endgame', name: 'The last years and the throne' },
  { id: 'greatness', name: 'The great man\'s rise' },
];

export interface AchievementDef {
  id: string;
  name: string;
  /** one plain sentence: exactly what to do */
  desc: string;
  segment: AchievementSegment;
  /** shown as "???" until won (a spoiler) */
  hidden?: boolean;
  /** absent: granted directly by the module where it happens */
  check?: (s: GameState) => boolean;
}

/** The Steamworks API name of an honour: FC_ and its id in capitals ('corona_civica' → 'FC_CORONA_CIVICA'). */
export const steamApiName = (id: string): string => `FC_${id.toUpperCase()}`;

// ————————————————— cheap readers (none of them changes the state) —————————————————

/** The year the game began. An office the house held before it (an heir's father's consulship) wins nothing. */
const startYear = (s: GameState) => SCENARIO_BY_ID[s.sflags.scenario ?? '']?.year ?? -Infinity;
/** A man of the house has held this office since the game began. */
const anyHeld = (s: GameState, office: string) => { const y0 = startYear(s); return playerHouseAll(s).some((p) => p.offices.some((o) => o.office === office && o.year > y0)); };
/** A decision the house has taken at any time (decisions.ts keeps the month each was last taken, by id). */
const decided = (s: GameState, id: string) => s.player.decisions?.[id] !== undefined;

/** The house chronicle as one text, kept per chronicle and rebuilt only when it changes. The chronicle only grows
 *  (a line is popped only straight after it was pushed, within one call), so its length and last line tell. */
const chronCache = new WeakMap<string[], { n: number; last: string; text: string }>();
function chronicle(s: GameState): string {
  const hh = s.player.houseHistory;
  const last = hh[hh.length - 1] ?? '';
  const hit = chronCache.get(hh);
  if (hit && hit.n === hh.length && hit.last === last) return hit.text;
  const text = hh.join('\n');
  chronCache.set(hh, { n: hh.length, last, text });
  return text;
}
/** Does a line of the house chronicle say this? A RegExp sees the whole chronicle, a line to a line (m flag for ^ $). */
const chronicled = (s: GameState, what: string | RegExp) => (typeof what === 'string' ? chronicle(s).includes(what) : what.test(chronicle(s)));

/** A crown for valour: worn now (the list empties at a succession), or remembered in the chronicle. */
const crowned = (s: GameState, id: string, ...said: string[]) => !!s.player.decorations?.includes(id) || said.some((x) => chronicled(s, x));

/** A stance taken in one of the age's crises (engine/arcs.ts keeps "stance, year"). */
const stance = (s: GameState, arc: string, re: RegExp) => !!s.arcs?.[arc]?.stances.some((x) => re.test(x));

/** The Christians' standing in law and the house's faith, read without creating anything (faithState.ts
 *  christianStatus and religionState.ts rel() would create the religion record). */
const churchStatus = (s: GameState) => s.religion?.status ?? (s.flags.persecution ? 0 : s.flags.toleration ? (s.flags.edictMilan ? 3 : 2) : 1);
const isChristian = (s: GameState) => !!s.religion?.cults.includes('christ');
/** Never sacrificed, bought a certificate, gave up the books, or left the Church and came back. */
const neverLapsed = (s: GameState) => !s.flags.lapsed && !s.flags.lapsedAsked && !s.flags.libellaticus && !s.flags.traditor;

/** Children of the head of the house who reached sixteen, living or dead. */
function raised(s: GameState): number {
  let n = 0;
  for (const id of player(s).childrenIds) {
    const c = s.people[id];
    if (!c) continue;
    if (c.alive ? age(s, c) >= 16 : c.deathYear !== undefined && yearsBetween(c.birthYear, c.deathYear) >= 16) n++;
  }
  return n;
}

/** The men your prosecutions sent into exile, as reditus.ts keeps them ("id:charge:year", comma-separated). */
const exiledByYou = (s: GameState): Person[] =>
  (s.sflags.reditusExiles ?? '').split(',').filter(Boolean).map((e) => s.people[e.split(':')[0]]).filter((p): p is Person => !!p);

/** A consul of the house (since the game began) whose father and grandfather were consuls too. */
const consulsInThreeGenerations = (s: GameState) => playerHouseAll(s).some((p) => {
  const y0 = startYear(s);
  if (!p.offices.some((o) => o.office === 'consul' && o.year > y0)) return false;
  const f = p.fatherId ? s.people[p.fatherId] : undefined;
  const g = f?.fatherId ? s.people[f.fatherId] : undefined;
  return !!f && !!g && hasHeld(f, 'consul') && hasHeld(g, 'consul');
});

/** A daughter of the head married to a consul, or to a consul's son. */
const consularMatch = (s: GameState) => player(s).childrenIds.some((id) => {
  const d = s.people[id];
  const h = d?.gender === 'f' && d.spouseId ? s.people[d.spouseId] : undefined;
  if (!h) return false;
  const hf = h.fatherId ? s.people[h.fatherId] : undefined;
  return hasHeld(h, 'consul') || (!!hf && hasHeld(hf, 'consul'));
});

/** Emperors who came to the throne in the head's lifetime, after the game began (each emperor's record holds the year
 *  he took the throne). A walk over the people, so it is kept per year, per head and per reign. */
const caesarCache = new WeakMap<object, { key: string; n: number }>();
function caesarsSeen(s: GameState): number {
  if (!s.princepsId) return 0;
  const pc = player(s);
  const key = `${thisMove()}|${s.year}|${s.playerId}|${pc.birthYear}|${s.princepsId}`;
  const hit = caesarCache.get(s.people);
  if (hit && hit.key === key) return hit.n;
  const after = Math.max(pc.birthYear, startYear(s));
  let n = 0;
  for (const p of Object.values(s.people)) {
    if (p.offices.some((o) => o.office === 'princeps' && o.year > after)) n++;
  }
  caesarCache.set(s.people, { key, n });
  return n;
}

/** Where a number is the whole challenge. Set against a dozen 40-year bot lives, whose best reached 841 clients,
 *  12 properties, 5 children raised, 6 sworn friends and 2 followers; a bot that pleads every month wins 150–400 cases. */
export const HONOUR_GOALS = { clients: 1000, servantRoles: 6, cases: 100, children: 5, friends: 5, followers: 3, properties: 12, worth: 1_000_000, caesars: 5 } as const;
const G = HONOUR_GOALS;
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** A number as the descriptions write it: a word up to ten, figures above. */
const num = (n: number) => WORDS[n] ?? n.toLocaleString('en-US');

export const ACHIEVEMENTS: AchievementDef[] = [
  // ————— childhood and youth —————
  { id: 'boy_accuser', segment: 'youth', name: 'The Young Accuser', desc: 'Before you hold any office, take the provincials\' case against their governor and send him into exile.',
    check: (s) => { const id = s.sflags.youthCaseOf; return !!id && exiledByYou(s).some((p) => p.id === id); } },
  { id: 'graecia_capta', segment: 'youth', name: 'Graecia Capta', desc: 'Finish a course of study abroad, in Athens or at Rhodes.',
    check: (s) => (s.player.diplomas ?? []).some((d) => !!COURSES[d]?.abroad) },

  // ————— life in Rome —————
  { id: 'patronus', segment: 'life', name: 'Patronus', desc: `Have ${num(G.clients)} clients at your morning door.`, check: (s) => s.player.clients >= G.clients },
  { id: 'familia_urbana', segment: 'life', name: 'Familia Urbana', desc: 'Keep one servant of each kind at once: a bailiff, a steward, a Greek doctor, a secretary, a name-caller and a Greek tutor.',
    check: (s) => new Set((s.player.household ?? []).map((x) => x.role)).size >= G.servantRoles },
  { id: 'domus', segment: 'life', name: 'A House on the Palatine', desc: 'Buy a domus on the Palatine, a house worthy of your rank.', check: (s) => s.player.properties.some((p) => p.type === 'domus') },

  // ————— elections —————
  { id: 'quaestor', segment: 'elections', name: 'The Ladder of Honours', desc: 'Get a man of your house elected quaestor.', check: (s) => anyHeld(s, 'quaestor') },
  { id: 'tribune', segment: 'elections', name: 'Tribunus Plebis', desc: 'Get a man of your house elected tribune of the plebs.', check: (s) => anyHeld(s, 'tribune_plebs') },
  { id: 'praetor', segment: 'elections', name: 'Imperium', desc: 'Get a man of your house elected praetor.', check: (s) => anyHeld(s, 'praetor') },
  { id: 'consul', segment: 'elections', name: 'Consul', desc: 'Get a man of your house elected consul of Rome.', check: (s) => anyHeld(s, 'consul') },
  { id: 'suo_anno', segment: 'elections', name: 'In His Year', desc: 'Be consul in the first year that the law, or custom, gives a man of your birth.', check: (s) => { const pc = player(s); const c = pc.offices.find((o) => o.office === 'consul'); return !!c && c.year - pc.birthYear - (pc.birthYear < 0 && c.year > 0 ? 1 : 0) <= leastAge(s, pc, 'consul', c.year, true); } },
  { id: 'censor', segment: 'elections', name: 'Censor', desc: 'Get a man of your house elected censor, the summit of the career.', check: (s) => anyHeld(s, 'censor') },

  // ————— the Senate and the laws —————
  { id: 'lawgiver', segment: 'senate', name: 'Lawgiver', desc: 'Carry three laws.', check: (s) => s.stats.lawsPassed >= 3 },
  { id: 'plebiscitum', segment: 'senate', name: 'Plebiscitum', desc: 'Carry a law of your own in the year you are tribune of the plebs.',
    check: (s) => { const pc = player(s); return s.laws.some((l) => l.proposerId === pc.id && pc.offices.some((o) => o.office === 'tribune_plebs' && o.year === l.enactedYear)); } },
  { id: 'faction_leader', segment: 'senate', name: 'First Among Equals', desc: 'Lead a faction of the Senate.', check: (s) => !!s.sflags.leaderOf },
  { id: 'princeps_senatus', segment: 'senate', name: 'Princeps Senatus', desc: 'Be named first man of the Senate.' },

  // ————— the courts —————
  { id: 'accusator', segment: 'courts', name: 'Accusator', desc: 'Prosecute a man and send him into exile.', check: (s) => exiledByYou(s).length > 0 },
  { id: 'nemo_supra', segment: 'courts', name: 'No Man Above the Law', desc: 'Prosecute a former consul and send him into exile.', check: (s) => exiledByYou(s).some((p) => hasHeld(p, 'consul')) },
  { id: 'patronus_causarum', segment: 'courts', name: 'Patronus Causarum', desc: `Win ${num(G.cases)} cases as an advocate.`, check: (s) => (s.flags.casesWon ?? 0) >= G.cases },

  // ————— family and dynasty —————
  { id: 'generations', segment: 'family', name: 'A House That Endures', desc: 'Play into the third generation.', check: (s) => s.player.generation >= 3 },
  { id: 'liberi', segment: 'family', name: 'A Full Atrium', desc: `Raise ${num(G.children)} children of your own to the age of sixteen.`, check: (s) => raised(s) >= G.children },
  { id: 'consular_bride', segment: 'family', name: 'A Consular Match', desc: 'Marry a daughter of yours to a consul or a consul\'s son.', check: consularMatch },
  { id: 'adoptio', segment: 'family', name: 'Adoptio', desc: 'Adopt a son and heir from another house.', check: (s) => decided(s, 'adopt_heir') || decided(s, 'adopt_bought') },
  { id: 'consular_house', segment: 'family', name: 'Gens Consularis', desc: 'Hold the consulship in three generations of your house: grandfather, father and son.', check: consulsInThreeGenerations },

  // ————— friends, rivals and houses —————
  { id: 'amicitia', segment: 'rivals', name: 'Amicitia', desc: `Have ${num(G.friends)} sworn friends at once.`,
    check: (s) => (s.player.bonds ?? []).filter((b) => b.kind === 'amicitia' && b.broken === undefined && s.people[b.pid]?.alive).length >= G.friends },
  { id: 'sectatores', segment: 'rivals', name: 'Sectatores', desc: `As a consular, have ${num(G.followers)} young senators in your following at once.`, check: (s) => followers(s).length >= G.followers },
  { id: 'inimicitiae', segment: 'rivals', name: 'Inimicitiae Depositae', desc: 'Make friends (relation 30 or better) of the house your father left you feuding with.',
    check: (s) => { const f = s.sflags.inheritedFoe; return !!f && s.sflags.nemesis !== f && (s.families[f]?.relation ?? -100) >= 30; } },

  // ————— war, command and provinces —————
  { id: 'centurion', segment: 'war', name: 'Centurio', desc: 'Rise from the ranks to centurion.',
    check: (s) => (s.player.soldier?.rank ?? 0) >= 3 || chronicled(s, / (was made|left the legions as) (Centurion|Pilus Prior|Primus Pilus)\b/) },
  { id: 'primus_pilus', segment: 'war', name: 'Primus Pilus', desc: 'Rise from the ranks to first spear of the legion.',
    check: (s) => (s.player.soldier?.rank ?? 0) >= 5 || !!s.flags.primipilaris || chronicled(s, / (was made|left the legions as) Primus Pilus\b/) },
  { id: 'corona_civica', segment: 'war', name: 'Corona Civica', desc: 'Win the oak crown for saving a citizen\'s life in battle.', check: (s) => crowned(s, 'civica', 'won the corona civica', 'won the civic crown') },
  { id: 'imperator', segment: 'war', name: 'Imperator', desc: 'Be hailed imperator by your legions on the field.', check: (s) => player(s).traits.includes('imperator') || !!s.player.command?.imperatorSalute },
  { id: 'triumph', segment: 'war', name: 'Triumphator', desc: 'Ride in triumph through Rome.' },
  { id: 'spolia_opima', segment: 'war', name: 'Spolia Opima', desc: 'Kill an enemy king with your own hand and dedicate his armour to Jupiter Feretrius.', check: (s) => chronicled(s, 'dedicated the spolia opima') },
  { id: 'province_thanks', segment: 'war', name: 'The Province Gives Thanks', desc: 'Accept the statue or the festival a grateful province votes you after your governorship.',
    check: (s) => chronicled(s, / set up a statue of |, a festival in honour of /) },

  // ————— money —————
  { id: 'dives', segment: 'money', name: 'Dives', desc: `Be worth ${num(G.worth)} denarii.`, check: (s) => netWorth(s) >= G.worth },
  { id: 'possessiones', segment: 'money', name: 'Possessiones', desc: `Own ${num(G.properties)} properties at once.`, check: (s) => s.player.properties.length >= G.properties },
  { id: 'familia_gladiatoria', segment: 'money', name: 'Familia Gladiatoria', desc: 'Own a troupe of gladiators, or a gladiator school.',
    check: (s) => (s.flags.familia ?? 0) > 0 || s.player.properties.some((p) => p.type === 'ludus') },
  { id: 'master_trade', segment: 'money', name: 'Master of the Trade', desc: 'Rise to the fifth and highest rank of your calling.', check: (s) => (s.player.calling?.xp ?? 0) >= CALLING_XP[CALLING_XP.length - 1] },

  // ————— religion and festivals —————
  { id: 'great_games', segment: 'religion', name: 'Panem et Circenses', desc: 'Stage the grandest games as aedile.', check: (s) => (s.flags.gamesScale ?? 0) >= 10 },
  { id: 'sacerdos', segment: 'religion', name: 'Sacerdos', desc: 'Win a seat in one of the four great colleges of priests: the pontiffs, the augurs, the keepers of the Sibylline Books or, from 196 BC, the Epulones.',
    check: (s) => player(s).traits.some((t) => t === 'pontifex' || t === 'augur' || t === 'xvvir' || t === 'epulo') },
  { id: 'vestal', segment: 'religion', name: 'Virgo Vestalis', desc: 'Give a daughter of your house to Vesta as a Vestal Virgin.',
    check: (s) => chronicled(s, 'was taken as a Vestal Virgin') || playerHouseAll(s).some((p) => p.vestal !== undefined) },
  { id: 'pontifex', segment: 'religion', name: 'Pontifex Maximus', desc: 'Have a man of your house chosen Pontifex Maximus, chief priest of Rome.', check: (s) => anyHeld(s, 'pontifex_maximus') },
  { id: 'fides_servata', segment: 'religion', name: 'Fides Servata', desc: 'Begin a Christian in the Decian or the Great Persecution, and keep the faith without ever lapsing until it ends.',
    check: (s) => (s.sflags.scenario === 'decius' || s.sflags.scenario === 'diocletian') && churchStatus(s) >= 1 && isChristian(s) && neverLapsed(s) && chronicled(s, /(was|came of age) a Christian, baptised as a child/) },
  { id: 'martyr', segment: 'religion', name: 'Semen Ecclesiae', desc: 'Die a martyr for Christ rather than sacrifice to the gods.', hidden: true,
    check: (s) => chronicled(s, /died a martyr for the Christian faith|, a soldier-martyr\.|died in prison, a confessor/) },
  { id: 'bishop', segment: 'religion', name: 'Episcopus', desc: 'Be chosen bishop of your city.', check: (s) => (s.flags.churchRank ?? 0) >= 4 || chronicled(s, / was chosen bishop /) },
  { id: 'papa', segment: 'religion', name: 'The See of Peter', desc: 'Be chosen bishop of Rome, successor of Saint Peter.', check: (s) => s.flags.churchRank === 5 || chronicled(s, 'successor of Saint Peter') },

  // ————— history —————
  { id: 'cannae', segment: 'history', name: 'Cannae', desc: 'Fight at Cannae and live.', check: (s) => stance(s, 'cannae', /^(Cut his way out of the ring|Stood beside the consul Paullus|Surrendered) at Cannae/) },
  { id: 'proscriptus', segment: 'history', name: 'Off the Lists', desc: 'Survive the triumvirs\' proscription: flee to Brutus, buy your name off the list, or hide.', check: (s) => stance(s, 'ides', /triumvirs' lists/) },
  { id: 'last_republican', segment: 'history', name: 'Qui Rem Publicam Vidit', desc: 'Be born before Caesar crossed the Rubicon (49 BC) and still be alive in 27 BC.',
    check: (s) => { const pc = player(s); return pc.alive && pc.birthYear < -49 && s.year >= -27; } },
  { id: 'five_caesars', segment: 'history', name: 'Five Caesars', desc: `Live to see ${num(G.caesars)} new men take the throne as Princeps.`, check: (s) => caesarsSeen(s) >= G.caesars },
  { id: 'constantinople', segment: 'history', name: 'Nova Roma', desc: 'Sit in the Senate when Constantine dedicates his new Rome on the Bosporus in AD 330, or build a new capital yourself as Princeps.',
    check: (s) => !!s.flags.novaRoma || decided(s, 'new_capital') },

  // ————— the last years and the throne —————
  { id: 'old_age', segment: 'endgame', name: 'Full of Years', desc: 'Live to 75.', check: (s) => age(s, player(s)) >= 75 },
  { id: 'princeps', segment: 'endgame', name: 'First Citizen', desc: 'Become Princeps.' },
  { id: 'pater_patriae', segment: 'endgame', name: 'Pater Patriae', desc: 'Accept the title Father of the Fatherland.', check: (s) => decided(s, 'pater_patriae') },
  { id: 'dynasty', segment: 'endgame', name: 'Dynasty', desc: 'Pass the principate to your heir.' },
  { id: 'divus', segment: 'endgame', name: 'Divus', desc: 'Have the Senate declare a dead Princeps of your house a god.', check: (s) => chronicled(s, /: the Senate declared .+ a god, Divus\.$/m) },
  { id: 'restorer', segment: 'endgame', name: 'Restitutor Rei Publicae', desc: 'Lay down your powers as Princeps and give the state back to the Senate and people.', hidden: true,
    check: (s) => decided(s, 'restore_republic') },
  { id: 'tyrannicide', segment: 'endgame', name: 'Sic Semper Tyrannis', desc: 'Lead the plot that strikes down a Princeps.', hidden: true },

  // ————— the great man's rise —————
  { id: 'novus_consul', segment: 'greatness', name: 'Novus Homo', desc: 'Become consul as the first of a house without consular ancestors.', check: (s) => s.sflags.startedNovus === '1' && anyHeld(s, 'consul') },
  { id: 'agnomen', segment: 'greatness', name: 'An Earned Name', desc: 'Take a name won by your deeds, such as Africanus, Magnus or Felix.', check: (s) => chronicled(s, / took the name [A-Z][a-z]+\.$/m) },
  { id: 'rubicon', segment: 'greatness', name: 'Alea Iacta Est', desc: 'Cross the Rubicon: march your legions on Rome while the Republic stands.',
    check: (s) => decided(s, 'cross_rubicon') || (s.era === 'civil_war' && s.sflags.cwRebel === s.playerId && s.sflags.cwFromPrincipate !== '1') },
];

export const ACHIEVEMENT_BY_ID: Record<string, AchievementDef> = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

export function checkAchievements(s: GameState): void {
  const won = new Set(s.player.achievements);
  for (const a of ACHIEVEMENTS) {
    if (!a.check || won.has(a.id)) continue;
    if (a.check(s)) {
      s.player.achievements.push(a.id);
      won.add(a.id);
      log(s, `Honour of the house: ${a.name} — ${a.desc}`, 'good');
    }
  }
}
