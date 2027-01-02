// Where an exile lives, and what his sentence takes from him (R449). Under the Republic a man condemned on a capital
// charge was barred from fire and water and went where he chose beyond Rome's reach, most often to a free Greek city:
// Metellus Numidicus to Rhodes in 100 BC (Plutarch, Marius 29), Rutilius Rufus to Smyrna in 92 (Cicero, On the Republic
// 1.13; Ovid, Letters from Pontus 1.3.63–64), Cicero to Thessalonica in 58 (Cicero, Letters to Atticus 3.8–21), Milo to
// Massilia in 52 (Dio 40.54.3), Memmius to Athens (Cicero, Letters to Friends 13.1), Marcellus to Mytilene after
// Pharsalus (Seneca, Consolation to Helvia 9.4–8). Under the emperors the senate relegated a man to an island he could
// not leave: Gyarus was proposed for Silanus in AD 22, and Tiberius had him sent to Cythnus instead (Tacitus, Annals
// 3.68–69), Gyarus having no water (Annals 4.30); Vistilia and Cassius Severus went to Seriphos (Annals 2.85, 4.21),
// Vibius Serenus to Amorgos (Annals 4.13). Caesar kept his own on the islands off Italy: Augustus sent his daughter to
// Pandateria and his grandson to Planasia (Annals 1.3, 1.53; Suetonius, Augustus 65), Tiberius sent Nero Caesar to
// Pontia (Suetonius, Tiberius 54), and Nero sent Octavia to Pandateria (Annals 14.63).
// A man condemned lost whatever office, post or service he held, and a second sentence while he was away lengthened
// the first. Registers no events, so that engine/courts.ts, engine/arcs.ts and engine/abroadState.ts (which
// engine/family.ts imports) can call it; the letters and the places' own scenes are engine/exsilium.ts.
import type { GameState, Person } from './types';
import { isCaptive } from './captiveState';
import { rand } from './rng';
import { player, shortName, whoseName } from './util';
import { staffWord } from './station';
import { provinceNameIn } from '../data/world';
import { atSeat } from '../data/powers';
import { imperialNames } from './factionNames';
import { hostTown } from './hospites';
import { noteJourney } from './iterVitae';

/** A place of exile: a free city that took Roman exiles under the Republic, or an island of relegation under the
 *  emperors (the senate's Aegean rocks, or the islands off Italy where Caesar kept his own). */
export interface ExileSeat {
  id: string;
  name: string;
  /** an island of relegation, which the man may not leave; absent for a free city */
  island?: 'aegean' | 'tyrrhenian';
  /** what the place is, for the sentence's line */
  what: string;
  /** the years it could take a Roman exile, [first, last] inclusive; absent: every year */
  years?: [number, number][];
}
export const EXILE_SEATS: ExileSeat[] = [
  { id: 'massilia', name: 'Massilia', what: 'the old Greek city on the coast of Gaul, Rome\'s ally' },
  { id: 'rhodes', name: 'Rhodes', what: 'the island city of the rhetors and the philosophers' },
  // free, and Rome's friend, since it stood out against Antiochus (Livy 33.38); but Mithridates held Asia in 88–85
  { id: 'smyrna', name: 'Smyrna', what: 'a free Greek city on the coast of Asia', years: [[-190, -89], [-84, 9999]] },
  // Aristion held Athens for Mithridates until Sulla took it in 86 BC (Plutarch, Sulla 13–14)
  { id: 'athens', name: 'Athens', what: 'the old city of the philosophers', years: [[-9999, -89], [-86, 9999]] },
  // Mytilene held for Mithridates, was taken in 80 BC (Suetonius, Julius 2), and was free again only by Pompey's gift
  // in 62 (Plutarch, Pompey 42)
  { id: 'mytilene', name: 'Mytilene', what: 'the free city of Lesbos', years: [[-9999, -89], [-62, 9999]] },
  // the seat of the governor of Macedonia once it was a province (146 BC), where Cicero waited out his exile with the
  // quaestor Plancius (Cicero, For Plancius 98–100)
  { id: 'thessalonica', name: 'Thessalonica', what: 'the seat of the governor of Macedonia', years: [[-146, 9999]] },
  { id: 'cythnus', name: 'Cythnus', island: 'aegean', what: 'a small island of the Cyclades' },
  { id: 'seriphos', name: 'Seriphos', island: 'aegean', what: 'a bare rock of the Cyclades' },
  { id: 'gyarus', name: 'Gyarus', island: 'aegean', what: 'a waterless rock of the Cyclades' },
  { id: 'amorgos', name: 'Amorgos', island: 'aegean', what: 'a long, poor island at the edge of the Cyclades' },
  { id: 'pandateria', name: 'Pandateria', island: 'tyrrhenian', what: 'a speck of an island off the coast of Campania' },
  { id: 'pontia', name: 'Pontia', island: 'tyrrhenian', what: 'a small island off the coast of Latium' },
  { id: 'planasia', name: 'Planasia', island: 'tyrrhenian', what: 'a low island off the coast of Etruria' },
];
export const SEAT_BY_ID: Record<string, ExileSeat> = Object.fromEntries(EXILE_SEATS.map((x) => [x.id, x]));
/** Could the place take a Roman exile this year? */
export const seatStands = (x: ExileSeat, year: number): boolean => !x.years || x.years.some(([a, b]) => a <= year && year <= b);
/** A man condemned now is relegated to an island: under the emperors (and through a civil war fought for the throne). */
export const islandsNow = (s: GameState): boolean => imperialNames(s);
/** Where a man condemned now is sent: under the Republic a free city that stands open this year; under the emperors an
 *  island, one of Caesar's own off Italy when the sentence is his, else one of the senate's in the Aegean. Rolls dice. */
export function drawSeat(s: GameState, byCaesar: boolean, east = false): ExileSeat {
  // east: a man who fled to the East is found there, not at Massilia or on an island off Italy
  const list = islandsNow(s)
    ? EXILE_SEATS.filter((x) => x.island === (byCaesar && !east ? 'tyrrhenian' : 'aegean'))
    : EXILE_SEATS.filter((x) => !x.island && seatStands(x, s.year) && (!east || x.id !== 'massilia'));
  return list[Math.floor(rand(s) * list.length)] ?? SEAT_BY_ID.massilia;
}

// —— the exile in hand: where he lives, who condemned him, and how long it runs ——
// s.sflags.exsAt: the place, a seat's id or "town:<name>" (a guest-friend's town he moved to); a court abroad that took
// him in (engine/abroad.ts, s.sflags.refugeCourt) comes before it while he lives there. s.sflags.exsBy: the man who
// condemned him, to whom he may write (engine/exsilium.ts). Both go when the exile ends (engine/exsilium.ts) or the
// heir takes the house (engine/family.ts).
/** The records that key an exile to its start by the term they last saw (engine/abroadState.ts exileStart). */
export const EXILE_KEYS = ['abroadExile', 'refugeExile', 'hospesExile', 'exsExile'];
/** The term of the exile in hand: the year he may come home (his own exiledUntil, or the courts' s.flags.exileUntil). */
export const exileTerm = (s: GameState): number | undefined => player(s)?.exiledUntil ?? s.flags.exileUntil;
/** A new term for the exile in hand, kept everywhere it is read: the courts' flag, the man's own, and every record that
 *  keys the exile to its start, so that a term lengthened by a second sentence reads there as the same exile, not a
 *  new one (which would close his refuge and offer another). */
export function setExileTerm(s: GameState, term: number): void {
  const pc = player(s);
  s.flags.exileUntil = term;
  if (pc.exiledUntil !== undefined) pc.exiledUntil = term;
  for (const k of EXILE_KEYS) if (s.flags[`${k}At`] !== undefined) s.flags[`${k}To`] = term;
}
/** He lives here now (a seat's id, or "town:<name>"). */
export function settleExile(s: GameState, at: string): void {
  s.sflags.exsAt = at;
  noteJourney(s, at.startsWith('town:') ? at.slice(5) : SEAT_BY_ID[at]?.name ?? '', 'exile'); // the map of a life (engine/iterVitae.ts, R463)
}
/** The place of his sentence, when it is one of the seats. */
export const exileSeat = (s: GameState): ExileSeat | undefined => SEAT_BY_ID[s.sflags.exsAt ?? ''];
/** The town where the exile lives now: the town of the guest-friend at the court abroad that took him in, else the town
 *  he moved to, else the place of his sentence; undefined for a withdrawal (he went where he pleased). */
export function exileTown(s: GameState): string | undefined {
  const court = s.sflags.refugeCourt;
  if (court) return hostTown(court, s.foreign?.[court]?.friend, s.year);
  const at = s.sflags.exsAt;
  if (!at) return undefined;
  return at.startsWith('town:') ? at.slice(5) : SEAT_BY_ID[at]?.name;
}
/** "at Massilia", "on Seriphos", "at Cirta"; '' when no place is recorded. */
export function exileAt(s: GameState): string {
  const town = exileTown(s);
  if (!town) return '';
  return !s.sflags.refugeCourt && exileSeat(s)?.island ? `on ${town}` : atSeat(town);
}
/** Relegated to an island, which he may not leave (no court and no guest-friend's town abroad can take him in). */
export const confined = (s: GameState): boolean => !!player(s)?.exiled && !s.sflags.refugeCourt && !!exileSeat(s)?.island;
/** Still in the service of Rome: a command, a place on a governor's staff, a post, or the ranks. */
export const serving = (s: GameState): boolean => !!(s.player.command || s.player.staffPost || s.player.aide || s.player.post || s.player.soldier);
/** Kept away from Rome by that service. A post of Caesar's in the city itself (the waters, the grain, the watch) does not:
 *  such a man comes home from a journey to Rome. */
export const postedAway = (s: GameState): boolean => !!(s.player.command || s.player.staffPost || s.player.aide || s.player.soldier || s.player.post?.province);
export { isCaptive };
/** The camps of the civil wars to which a man fled from Rome of his own will (engine/arcs.ts withdraw), kept as the town of
 *  his exile. He lives under canvas with an army there: no house, no neighbours, and no course of lectures (R570). */
export const CAMPS = { pompey: 'the camp of Pompey', caesar: 'the camp of Caesar', brutus: 'the camp of Brutus', antony: 'the camp of Antony', sulla: 'the camp of Sulla', italia: 'the hills of Samnium' } as const;
export const inCampOf = (s: GameState, who: keyof typeof CAMPS): boolean => !!player(s)?.exiled && !s.sflags.refugeCourt && s.sflags.exsAt === `town:${CAMPS[who]}`;
/** With Cato at Utica, from Pharsalus to the spring of 46 BC: an army's town, not an exile's (engine/finisRei.ts, R584). */
export const inAfrica = (s: GameState): boolean => !!player(s)?.exiled && !s.sflags.refugeCourt && s.sflags.exsAt === 'town:Utica' && s.flags.hgx_africa !== undefined;
export const inExileCamp = (s: GameState): boolean => (Object.keys(CAMPS) as (keyof typeof CAMPS)[]).some((k) => inCampOf(s, k)) || inAfrica(s);
/** Where such a man is, in the line under the date: he went to the war, and nobody condemned him to it. */
export const campLine = (s: GameState): string => (inCampOf(s, 'italia') ? `With the army of Italia, in ${CAMPS.italia}` : inAfrica(s) ? 'With Cato and the army at Utica' : `With the army, in ${exileTown(s) ?? 'the camp'}`);
/** Why a man banished, or gone to a war, cannot do a thing that is done in Rome. */
export const exileBar = (s: GameState): string => (inExileCamp(s) ? 'You are away with the army.' : 'You are in exile.');
/** Why nothing that wants the man himself, his seal or his money can be done while he is a prisoner; null when he is not. */
export const captiveBar = (s: GameState): string | null => (isCaptive(s) ? `You are a prisoner of ${s.sflags.captWho ?? 'the enemy'}: nothing at home can be done in your name.` : null);
/** In exile and free to go where a guest-friend asks him: serving no one, not held on an island, and not a prisoner in
 *  Hannibal's camp (engine/arcCannae.ts). */
export const freeToGo = (s: GameState): boolean => !!player(s)?.exiled && !serving(s) && !confined(s) && !s.flags.cannaeCaptive && !inExileCamp(s); // nor from an army in the field (R584)

// —— what a sentence or a withdrawal takes from him ——
/** The names of the posts, boards and ranks a sentence ends live in modules that register events (engine/imperial.ts,
 *  engine/boards.ts, engine/soldier.ts), which cannot be imported here: engine/exsilium.ts fills these in as it loads. */
export const SERVICE_NAMES: { post?: (id: string) => string | undefined; board?: (id: string) => string | undefined; rank?: (n: number) => string | undefined } = {};
const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
/** A man who leaves Rome under sentence, or of his own will, leaves whatever service he is in: his command, his place on
 *  a governor's staff (and the army a military tribune chose to serve in), his post, his place in the ranks and his seat
 *  on a board. A post he leaves counts as held. Returns the sentence that says so, '' when he served in nothing. */
export function quitService(s: GameState): string {
  const p = s.player, out: string[] = [];
  const prov = (id: string) => provinceNameIn(id, s.year);
  delete s.vita; // no army of his is on any map from this day: a condemned man marched it about for a month more (R848)
  if (p.command) { out.push(`you lay down your command in ${prov(p.command.province)}`); p.command = undefined; }
  if (p.staffPost) {
    const sp = p.staffPost, gov = s.people[sp.governorId];
    out.push(`you leave ${gov ? `${whoseName(shortName(gov))} staff` : 'the governor\'s staff'} in ${prov(sp.province)}, where you served as ${staffWord(s, sp.role)}`);
    delete p.staffPost;
    delete s.flags.staffExtortionAsked;
  }
  if (p.aide) { const g = s.people[p.aide.general]; out.push(`you leave ${g ? `${whoseName(shortName(g))} tent` : 'the general\'s tent'} in ${prov(p.aide.province)}`); delete p.aide; }
  // the army a military tribune chose (engine/season.ts): no year's credit with its general for a man who left it
  delete s.sflags.tribuneWith;
  delete s.sflags.tribuneProv;
  if (p.post) {
    const name = SERVICE_NAMES.post?.(p.post.id);
    out.push(`your post${name ? ` as ${lower(name)}` : ''}${p.post.province ? ` in ${prov(p.post.province)}` : ''} goes to another man`);
    (p.postsHeld ??= []).push(p.post.id);
    delete p.post;
  }
  if (p.soldier) {
    if (p.soldier.campaigns > 0) s.flags.sawBattle = 1;
    const rank = SERVICE_NAMES.rank?.(p.soldier.rank);
    out.push(`you are struck from the rolls of your legion${rank ? ` as ${rank}` : ''}, and your comrades march without you`);
    delete p.soldier;
    delete s.flags.soldierIdle;
  }
  if (p.board) {
    const name = SERVICE_NAMES.board?.(p.board.id);
    out.push(`your seat ${name ? `as ${lower(name)}` : 'on the board'} goes to another young man`);
    delete p.board;
  }
  if (!out.length) return '';
  const t = out.join('; ');
  return `${t.charAt(0).toUpperCase()}${t.slice(1)}.`;
}

/** His wife kept the house at Rome when he was sent away: she said so at the gate (data/vitae.ts GATE), and writes on the Kalends. A man who
 *  withdrew of his own will, and a wife wed since, are together (R839). */
export function wifeAtHome(s: GameState, w: Person): boolean {
  if (!player(s).exiled || !s.sflags.exLeft || player(s).spouseId !== w.id) return false;
  const wed = s.flags[`wed_${w.id}`];
  return wed === undefined || Math.floor(wed / 12) <= Number(s.sflags.exLeft.split('|')[0]);
}
