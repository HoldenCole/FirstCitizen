// Faith and the state (pure helpers, no events). The legal standing of the Christians, how fast the
// Church grows under each policy, what a policy does to the peace of the Empire, the Christians of
// each region, the faith you are born into, and the patron gods and saints.
import { homeRitesBanned, ritesBanned } from './riteLaw';
import { imperialNames } from './factionNames';
import { clamp } from './rng';
import { edictHere, huntedHere } from './edictLand';
import type { GameState, Person } from './types';
import { christianShare, isChristian, rel } from './religionState';

/** the Christians' standing in law, from the arena to the throne */
export type ChristianStatus = 0 | 1 | 2 | 3 | 4;
export const STATUS_NAMES = ['Persecuted', 'Illicit', 'Tolerated', 'Favoured', 'The Church of the Empire'] as const;
/** …and in a sentence: "the Christians are now …" */
export const STATUS_SAID = ['persecuted', 'illicit', 'tolerated', 'favoured', 'the Church of the Empire'] as const;
export const STATUS_DESC = [
  'Edicts command every man to sacrifice. Churches are pulled down, scriptures burned, clergy arrested, and those who will not deny Christ are executed.',
  'The Christians are criminals in law, but no one hunts them: as Trajan told Pliny, they are not to be sought out, and anonymous accusations are ignored. Anyone with a grudge may still denounce them.',
  'The Christians may meet, own churches and cemeteries, and worship openly. The old gods are still the gods of the state.',
  'The emperor favours the Church: bishops at court, basilicas built at public expense, clergy freed from civic burdens. Pagans still hold the great priesthoods, and resent it.',
  'Christianity is the religion of the Roman state. The temples are closing, sacrifice is forbidden, and the bishop of Rome is the first man of the Church.',
];
/** The same for the year: Trajan's answer to Pliny, which made the rule, is of AD 112. */
export const statusDesc = (st: ChristianStatus, year: number): string => (st === 1 && year < 112
  ? 'No law names the Christians, and no one hunts them. A magistrate before whom one is accused may put him to death for the name alone, and most are never asked. Anyone with a grudge may denounce them.' : STATUS_DESC[st]);
/** how fast the Church grows under each status (×, on about 3.4% a year) */
export const GROWTH = [0.6, 1, 1.35, 1.9, 2.6];

export function christianStatus(s: GameState): ChristianStatus {
  const r = rel(s);
  if (r.status !== undefined) return r.status as ChristianStatus;
  return s.flags.persecution ? 0 : s.flags.toleration ? (s.flags.edictMilan ? 3 : 2) : 1;
}
/** set the Christians' standing, keeping the older flags in step */
export function setStatus(s: GameState, st: ChristianStatus): void {
  const r = rel(s);
  r.status = st;
  s.flags.persecution = st === 0 ? 1 : 0;
  s.flags.toleration = st >= 2 ? 1 : 0;
  if (st === 4) r.stateCult = 'christ';
  else if (r.stateCult === 'christ') r.stateCult = 'gods';
}

/** Are the Christians hunted where he is, this month? Not in Gaul under Constantius, nor in the West after Diocletian (engine/edictLand.ts). */
export const hunted = (s: GameState): boolean => (christianStatus(s) === 0 && huntedHere(s)) || edictHere(s, 'first') || edictHere(s, 'fourth');
/** May an informer lay the charge at all: they are hunted here, or the old law stands and nobody has set it aside. */
export const mayBeDenounced = (s: GameState): boolean => hunted(s) || christianStatus(s) === 1;

const PAGAN_PRIEST = ['pontifex', 'augur', 'xvvir', 'epulo'];
/** Into the Church, by whatever door: he lays down the priesthoods, the mysteries, the patron and the vow of the old gods. Says what he gave up. */
export function enterChurch(s: GameState): string {
  const r = rel(s), pc = s.people[s.playerId], out: string[] = [];
  if (pc.traits.some((t) => PAGAN_PRIEST.includes(t))) { pc.traits = pc.traits.filter((t) => !PAGAN_PRIEST.includes(t)); out.push('You resign your priesthood'); }
  if (r.cults.some((c) => c !== 'christ')) out.push('You go no more to the mysteries');
  r.cults = ['christ'];
  if (r.patron && !PATRONS[r.patron]?.christian) { delete r.patron; delete r.patronAt; }
  if (r.vow) { out.push(`The temple that you vowed to ${r.vow.god} will not be built`); delete r.vow; delete s.flags.vowDelays; }
  delete r.auspices; delete r.omen;
  delete s.flags.catechumen; delete s.flags.lapsed;
  s.flags.heardGospel = 1;
  return out.join('. ');
}
/** Out of it: he burned the incense, or turned back to the gods. A saint is no longer the patron of his house. */
export function leaveChurch(s: GameState): void {
  const r = rel(s);
  if (r.cults.includes('christ')) s.flags.lapsed = 1;
  r.cults = r.cults.filter((x) => x !== 'christ');
  delete s.flags.churchRank; delete s.flags.catechumen;
  delete s.sflags.see;
  if (r.patron && PATRONS[r.patron]?.christian) { delete r.patron; delete r.patronAt; }
}

/** What a gain in standing comes to: nothing for a man outside the Church, a quarter more for one under Peter's patronage. */
export const meritGain = (s: GameState, d: number): number => (!isChristian(s) ? 0 : patron(s) === 'peter' && d > 0 ? Math.round(d * 1.25) : d);
const signed = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;
export const merit = (s: GameState, d: number): string => {
  const m = meritGain(s, d);
  if (!m) return '';
  s.flags.churchMerit = clamp((s.flags.churchMerit ?? 0) + m, 0, 200);
  return `Standing in the Church ${signed(m)}`;
};
/** A hint's words for merit(s, d), exactly as the effect will report it ('' when it would add nothing). */
export const meritNote = (s: GameState, d: number): string => { const m = meritGain(s, d); return m ? `standing in the Church ${signed(m)}` : ''; };
export const withMerit = (s: GameState, d: number): string => { const n = meritNote(s, d); return n ? `; ${n}` : ''; };

/** A Christian who lapsed is not baptised again: after public penance the bishop readmits him to communion, at the foot
 *  of the Church (his standing starts again from 0), and as at baptism he lays down any priesthood of the old gods and
 *  any pagan patron. The callers apply the penance itself (stress +10, dignitas −5) and show readmitHint. */
export function readmit(s: GameState): void {
  enterChurch(s);
  s.flags.churchMerit = 0;
  s.flags.penitent = 1; // a man who has done public penance is not ordained (Cyprian, Letter 67.6; Nicaea, canon 10)
}
/** The hint on every door back into the Church for the lapsed: what readmit and its penance do. */
export const readmitHint = (s: GameState): string => `You were baptised and lapsed, and baptism is not given twice: public penance before the bishop, then readmission to communion. You are a Christian again: no more sacrifices, priesthoods or emperor-worship${christianStatus(s) <= 1 ? '; anyone may denounce you' : ''}; stress +10, dignitas −5; your standing in the Church starts again from 0, and you can never be ordained`;

/** The house passes to another man: his faith is his own. A son whom a Christian raised is one, unless he took up the old gods' priesthood
 *  or was grown before his father ever heard of it; a father's initiations, his omens and his jokes about chickens end with him. */
export function inheritFaith(s: GameState, dead: Person, heir: Person): void {
  const r = rel(s), was = r.cults.includes('christ');
  const kept = heir.creed === 'christ' || (was && heir.creed === undefined && !heir.traits.some((t) => PAGAN_PRIEST.includes(t)) && !s.flags[`oldGods_${heir.id}`]);
  r.cults = kept ? ['christ'] : [];
  if (kept) { heir.creed = 'christ'; s.flags.heardGospel = 1; }
  if (heir.creed === 'hearer') { s.flags.heardGospel = 1; s.flags.catechumen = 1; }
  if (was) dead.creed = 'christ';
  if (r.patron && !!PATRONS[r.patron]?.christian !== kept) { delete r.patron; delete r.patronAt; }
  if (r.vow) { if (kept || !r.vow.won) delete r.vow; else r.vow.his = 1; }
  delete r.auspices; delete r.omen;
  r.pietas = Math.round(35 + (r.pietas - 35) / 2);
  if (r.favour) r.favour = Math.round(r.favour / 2); // they think half as much of him, good or bad, until he has done something himself
  for (const k of ['drownedChickens', 'drownedLiver', 'libellus', 'armySacrifice', 'christianHouse', 'penitent', 'priestTry', 'prodigySeen', 'omenWait']) delete s.flags[k];
  for (const k of ['see', 'horoscopeOf']) delete s.sflags[k];
}

/** Christians are far thicker in the Greek East and Africa than in the Latin West */
export const REGION: Record<string, number> = {
  asia: 2.6, syria: 2.2, aegyptus: 2.2, cilicia: 2.0, africa: 2.0, macedonia: 1.4, achaea: 1.5, italia: 1, sicilia: 1, sardinia: 0.7,
  hispania_citerior: 0.6, hispania_ulterior: 0.6, gallia_transalpina: 0.5, gallia_cisalpina: 0.7, gallia_comata: 0.4, britannia: 0.25,
  pannonia: 0.45, dacia: 0.4, germania: 0.3, illyricum: 0.6, numidia: 1.6, mauretania: 1.0, bithynia: 2.4,
};
/** A share of the population as text: 'under 0.1%', '0.4%', '12%'. */
/** "about 4%", but "under 0.1%": nobody says about under */
export const shareAbout = (pct: number): string => (pct < 0.1 ? shareText(pct) : `about ${shareText(pct)}`);
export const shareText = (pct: number): string => (pct < 0.1 ? 'under 0.1%' : pct < 1 ? `${pct.toFixed(1)}%` : `${Math.round(pct)}%`);

export const regionalShare = (s: GameState, prov: string): number => Math.min(95, rel(s).christians * (REGION[prov] ?? 0.8) + 2 * (rel(s).missions?.[prov] ?? 0));

/** the chance of being born and raised a Christian, by year and birthplace */
export function birthChristianChance(year: number, origin: string): number {
  if (year < 50) return 0;
  const share = christianShare(year) * (REGION[origin] ?? 1);
  // before the peace of the Church most Christian families kept it quiet, and fewer raised their sons in it
  const legal = (year >= 260 && year < 303) || year >= 311;
  return Math.min(0.85, (share / 100) * (legal ? 1.3 : 0.6));
}

/** the effect of religious policy on the peace of the Empire (a stability target part) */
export function policyStability(s: GameState): number {
  if (!imperialNames(s) || s.year < 40) return 0;
  const share = rel(s).christians;
  switch (christianStatus(s)) {
    case 0: return Math.max(-10, -share * 0.35) + (share < 3 ? 1 : 0); // hunting a tenth of your subjects tears cities apart
    case 1: return -Math.min(3, share * 0.06);
    case 2: return 1;
    case 3: return 2 - Math.max(0, (15 - share) * 0.3); // favouring a small sect angers the many
    case 4: return 3 - Math.max(0, (35 - share) * 0.35);
  }
}

// ————————————————— Patrons —————————————————

export interface PatronDef { id: string; name: string; christian: boolean; from?: number; desc: string; effect: string }
export const PATRONS: Record<string, PatronDef> = {
  jupiter: { id: 'jupiter', name: 'Jupiter Best and Greatest', christian: false, desc: 'The god of the Capitol, of the state and its magistrates. Consuls sacrifice to him on taking office.', effect: '+2 in elections' },
  mars: { id: 'mars', name: 'Mars', christian: false, desc: 'Father of Romulus, Gradivus who marches before the legions; under Augustus, Mars the Avenger.', effect: '+4% in battle' },
  mercury: { id: 'mercury', name: 'Mercury', christian: false, desc: 'God of merchants, roads and profit; the patron of every trading house.', effect: '+6% income' },
  minerva: { id: 'minerva', name: 'Minerva', christian: false, desc: 'Goddess of wisdom, crafts and the schools.', effect: 'Your skills grow faster' },
  apollo: { id: 'apollo', name: 'Apollo Medicus', christian: false, desc: 'The healer, god of the physicians and of prophecy.', effect: 'Health +2 a year' },
  ceres: { id: 'ceres', name: 'Ceres', christian: false, desc: 'Goddess of the harvest and the grain dole, the plebs\' own goddess on the Aventine.', effect: 'Popularity +1 a year' },
  sol: { id: 'sol', name: 'Sol Invictus', christian: false, from: 218, desc: 'The Unconquered Sun, the soldiers\' god, whom Aurelian made the high god of the Empire in 274.', effect: '+3% in battle; soldiers like you' },
  peter: { id: 'peter', name: 'Saint Peter', christian: true, from: 68, desc: 'The prince of the apostles, keeper of the keys, buried on the Vatican hill. The bishops of Rome are his successors.', effect: 'Faster rise in the Church' },
  paul: { id: 'paul', name: 'Saint Paul', christian: true, from: 68, desc: 'The apostle to the gentiles, a Roman citizen who appealed to Caesar, beheaded on the road to Ostia.', effect: 'Your oratory and learning grow faster' },
  mary: { id: 'mary', name: 'The Blessed Virgin', christian: true, desc: 'The Mother of God, whose intercession the faithful seek for their families and the sick.', effect: 'Health +2 a year; less stress' },
  laurence: { id: 'laurence', name: 'Saint Laurence', christian: true, from: 258, desc: 'The deacon of Rome, roasted on a gridiron in 258. Told to hand over the Church\'s treasures, he brought the poor: "these are the treasures of the Church."', effect: 'Popularity +2 a year' },
  sebastian: { id: 'sebastian', name: 'Saint Sebastian', christian: true, from: 288, desc: 'An officer of the Guard, shot with arrows for the faith, the soldiers\' saint and a protector against plague.', effect: '+3% in battle' },
  agnes: { id: 'agnes', name: 'Saint Agnes', christian: true, from: 304, desc: 'A girl of twelve who would not marry or sacrifice, killed in the Great Persecution; her tomb is on the Via Nomentana.', effect: 'Less stress; standing in the Church' },
};
/** The patron who still does something for the house: a god's lamp went out with the law of November 392 (R709). */
export const patron = (s: GameState): string | undefined => { const p = rel(s).patron; return p && !PATRONS[p]?.christian && homeRitesBanned(s) ? undefined : p; };
export function patronsFor(s: GameState): PatronDef[] {
  const xn = isChristian(s);
  return Object.values(PATRONS).filter((p) => p.christian === xn && (p.from === undefined || s.year >= p.from) && (p.christian || !ritesBanned(s))); // the white victim of the day he is chosen is against the law from 391
}
/** battle odds from a patron */
export const patronBattle = (s: GameState): number => ({ mars: 0.04, sol: 0.03, sebastian: 0.03 } as Record<string, number>)[patron(s) ?? ''] ?? 0;
export const patronIncome = (s: GameState): number => (patron(s) === 'mercury' ? 1.06 : 1);
export const patronGrowth = (s: GameState, k: string): number => (patron(s) === 'minerva' ? 0.05 : patron(s) === 'paul' && (k === 'oratory' || k === 'learning') ? 0.06 : 0);
