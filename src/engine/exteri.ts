// The people your house knows beyond the frontier (consultant review 32: "one memory: every person the house meets is
// one record that every system reads, so he is known when he comes back"). A Roman house kept its ties abroad for
// generations: Ariarathes sent his son to be raised at Rome (Livy 42.19.3–6); Cicero commends his friends' guests and
// freedmen abroad to governors in a whole book of letters (Letters to Friends 13); Demetrius the hostage escaped home
// with Polybius' help (Polybius 31.11–15); and a guest-friend's grandson could find his house again by matching his
// half of the broken token (Plautus, Poenulus 1047–1052). Every person the house comes to know abroad (the inherited
// friend, a go-between at a governor's tribunal, a prince raised in the house, a hostage, a boy taken in, a guest
// lodged in Rome, an envoy at the door, a king) is one record here, kept from heir to heir: GameState.exteri, keyed
// "power|name". A court's guest-friend (ForeignPower.friend) always has his record; scenes that meet a man of a
// court read the record first, so a friend is greeted as one. The record rolls no dice and writes no text of its own
// beyond what the scenes that use it say.
// R438: each man also keeps his own regard for your house (Exterus.regard), apart from his court's: until the house
// first writes to him it is read from how it came to know him and what passed between them (regardOf), and every line
// another system adds to his record after that moves it as the same line would have (noteExterus). The letters, gifts
// and favours that move it are engine/amiciExteri.ts.
import type { Exterus, GameState } from './types';
import { POWER_DEFS } from '../data/powers';
import { clamp } from './rng';
import { yearLabel } from './util';

/** The notes kept on each person, newest last. */
export const EXTERI_NOTES = 8;

/** The record's key: the power and his name ("ptolemies|Sosibius"). */
export const exterKey = (power: string, name: string): string => `${power}|${plainName(name)}`;
/** A guest-friend's name as the courts write it, without the title ("King Antiochus IV" is "Antiochus IV"). */
export const plainName = (name: string): string => name.replace(/^(King|Queen) /, '');

/** The person, if your house knows him. */
export function exterus(s: GameState, power: string, name: string): Exterus | undefined {
  return s.exteri?.[exterKey(power, name)];
}

// —— R501: one record for every man abroad, and his fate ——
/** A man's own name, without his title or the words a scene put after it: "Bicilis, the king's companion" is "Bicilis",
 *  "Prince Seleucus, his brother" is "Seleucus", "King Antiochus IV" is "Antiochus IV". For a title or a sentence that
 *  names him; his record keeps the name the scene gave it (exterKey). */
export const bareName = (name: string): string => plainName(name).replace(/^Prince /, '').replace(/,.*$/, '').trim();
/** Every record of a court's man by his own name: one scene may have kept him under a longer label ("Bicilis, the
 *  king's companion", a guest-friend made in Rome), another under his bare name ("Bicilis"), and they are one man. */
export function recordsNamed(s: GameState, power: string, name: string): Exterus[] {
  const n = bareName(name);
  return Object.values(s.exteri ?? {}).filter((x) => x.power === power && bareName(x.name) === n);
}
/** What became of a man, as the house knows it. */
export type Fate = 'dead' | 'house' | 'gone' | 'home';
/** His fate, the gravest any of his records keeps: dead, under your roof in Rome, gone for good, else at home among his
 *  people; undefined when the house has no record of him. Pure. */
export function fateOf(s: GameState, power: string, name: string): Fate | undefined {
  const xs = recordsNamed(s, power, name);
  if (!xs.length) return undefined;
  return (['dead', 'house', 'gone'] as const).find((f) => xs.some((x) => x.at === f)) ?? 'home';
}
/** Write a man's fate (dead, under your roof, gone, or home again) to his record, made if no scene has made it, with
 *  the line that says what became of him; any other record of the same man (recordsNamed) is moved with it, so no
 *  reader finds him alive under another label. Returns his record. */
export function fateExterus(s: GameState, power: string, name: string, role: Exterus['role'], at: Exterus['at'] | 'home', note: string): Exterus {
  const x = knowExterus(s, power, name, role, { at, note });
  for (const y of recordsNamed(s, power, name)) {
    if (y === x) continue;
    if (at === 'home') delete y.at; else y.at = at;
  }
  return x;
}

/** Know a person: his record, made the first time (in the year, under the head of the house, by the role given) and
 *  kept after; `at` moves him (into your house, home, gone) and `note` adds a line to what passed between you. */
export function knowExterus(s: GameState, power: string, name: string, role: Exterus['role'],
  opt: { born?: number; of?: string; at?: Exterus['at'] | 'home'; note?: string; token?: boolean; she?: boolean } = {}): Exterus {
  const all = (s.exteri ??= {});
  const key = exterKey(power, name);
  let x = all[key];
  if (!x) {
    x = { name: plainName(name), power, role, since: s.year, by: s.playerId, notes: [] };
    if (opt.born !== undefined) x.born = opt.born;
    if (opt.of) x.of = opt.of;
    all[key] = x;
  }
  if (opt.at === 'home') delete x.at;
  else if (opt.at) x.at = opt.at;
  if (opt.token) x.token = true;
  if (opt.she) x.she = true;
  if (opt.note) noteExterus(s, x, opt.note);
  return x;
}

/** A woman in the record: one the scene that met her marked (`she`), or a queen of her people's dated ruler list. */
export const isWoman = (x: Exterus): boolean => !!x.she || !!POWER_DEFS[x.power]?.rulers.some((r) => !!r.queen && plainName(r.name) === x.name);

/** Add a line to what passed between him and your house ("lodged his nephew in Rome"), with the year. Once his own
 *  regard is fixed (Exterus.regard), the line moves it as it would have counted in the record (noteRegard), unless the
 *  caller has moved it already (`regard: false`). */
export function noteExterus(s: GameState, x: Exterus, text: string, opt: { regard?: boolean } = {}): void {
  x.notes.push({ y: s.year, t: text });
  if (x.notes.length > EXTERI_NOTES) x.notes.splice(0, x.notes.length - EXTERI_NOTES);
  if (opt.regard !== false && x.regard !== undefined) x.regard = clamp(Math.round(x.regard + noteRegard(text)), -100, 100);
}

// —— his own regard for your house (R438) ——
/** Where his regard starts, by how your house came to know him: a guest-friend, a prince or a boy raised under your
 *  roof start warm; a king or a man met on a summit's day knows your name and no more. */
const ROLE_REGARD: Record<Exterus['role'], number> = { friend: 30, go: 10, prince: 35, hostage: 15, boy: 30, guest: 15, envoy: 5, king: 0, met: 0 };
/** What the lines of his record (written by the scenes that met him) do to it, each kind counted once. */
const NOTE_REGARD: [RegExp, number][] = [
  [/raised as a son of it|went home from your house Rome's friend|remembers your house warmly/, 10],
  [/broke a guest-token|swore guest-friendship/, 10],
  [/spoke for(?! Armenia)|speak for|had his people heard|worked for them|you would have let him keep/, 8],
  [/found his brother a place|you lent him what he asked|your physician saved him|and had it\b|to your house to raise/, 8],
  [/took you into his house when Rome exiled you/, 5],
  [/spent a season under your roof|lodged in your house|dined at your house|lodged with a client|took your son|took a young man of your following/, 5],
  [/granted an open border/, 5],
  [/parted from you with your gift|dedicated in his name|was given a Greek tutor|wrote from home to thank|repaid the cost of his keep|offered to repay his keep|you took his gold\b/, 4],
  [/granted a market under guard/, 2],
  [/turned on Rome/, -40],
  [/remembers who would have kept him/, -35],
  [/was turned away|asked for his people to be rooted out|went into the arena on your word/, -25],
  [/named you among those who took his gold|would not own the debt|your secret letter to him was taken/, -10],
  [/would not take in|had no answer|was refused a market|kept under guard|held him to every clause/, -8],
  [/was put off|was punished for it|kept two more years|sent home with nothing|ambush your horsemen|catch his people's raiders|you sent his gold back|was given to you as a hostage/, -4],
];
/** What one line of his record does to his regard for your house. */
export const noteRegard = (text: string): number => NOTE_REGARD.reduce((n, [re, d]) => n + (re.test(text) ? d : 0), 0);
/** His regard as the record gives it, before any letter fixed it: his role's start, each kind of line counted once, a
 *  broken guest-token +10 where no line says so, and at least 30 for your house's guest-friend at his court. Pure. */
export function regardFromRecord(s: GameState, x: Exterus): number {
  let r = ROLE_REGARD[x.role] ?? 0;
  for (const [re, d] of NOTE_REGARD) if (x.notes.some((n) => re.test(n.t))) r += d;
  if (x.token && !x.notes.some((n) => NOTE_REGARD[1][0].test(n.t))) r += 10;
  if (isHouseFriend(s, x.power, x.name)) r = Math.max(r, 30);
  return clamp(Math.round(r), -100, 100);
}
/** His own regard for your house, −100…100: the one his letters have fixed, else the record's. Pure. */
export const regardOf = (s: GameState, x: Exterus): number => x.regard ?? regardFromRecord(s, x);
/** Move his regard (fixing it from the record first); returns the change that really happened. */
export function moveRegard(s: GameState, x: Exterus, d: number): number {
  const r0 = regardOf(s, x);
  x.regard = clamp(Math.round(r0 + d), -100, 100);
  return x.regard - r0;
}
/** His regard in a word, for the World tab and the scenes. */
export const regardWordOf = (r: number): string => (r <= -50 ? 'bitter' : r <= -20 ? 'hostile' : r < 10 ? 'cool' : r < 40 ? 'warm' : r < 70 ? 'a friend' : 'devoted');

/** The people of a court your house knows (or all of them), living and not gone for good, oldest acquaintance first. */
export function exteriOf(s: GameState, power?: string): Exterus[] {
  return Object.values(s.exteri ?? {}).filter((x) => (!power || x.power === power) && x.at !== 'dead' && x.at !== 'gone').sort((a, b) => a.since - b.since);
}

/** The court's guest-friend as a record: his own, or (for an old save or a tie no scene has recorded) one read from
 *  ForeignPower.friend without being stored. Undefined when the court has none. */
export function friendRecord(s: GameState, power: string): Exterus | undefined {
  const name = s.foreign?.[power]?.friend;
  if (!name) return undefined;
  return exterus(s, power, name) ?? { name: plainName(name), power, role: /^(King|Queen) /.test(name) ? 'king' : 'friend', since: s.year, by: s.playerId, notes: [] };
}

/** Is this man your house's guest-friend at his court? */
export const isHouseFriend = (s: GameState, power: string, name: string): boolean => {
  const f = s.foreign?.[power]?.friend;
  return !!f && plainName(f) === plainName(name);
};

/** A man of a court who is not yet known to your house, from a list of names: the first unknown name, or undefined. */
export function unknownOf(s: GameState, power: string, names: string[]): string | undefined {
  return names.find((n) => !exterus(s, power, n));
}

const ROLE: Record<Exterus['role'], string> = {
  friend: 'guest-friend', go: 'go-between', prince: 'raised in your house', hostage: 'a hostage in your house', boy: 'a boy raised in your house',
  guest: 'lodged in your house', envoy: 'an envoy at your door', king: 'a king your house knows', met: 'met abroad',
};

/** The note Bicilis' record opens with when he becomes your guest-friend at the Dacian envoys' lodging in Rome
 *  (engine/romeVisitors.ts vis_dacians); the Dacian war reads it to know where you met (engine/bellumDacicum.ts). */
export const BICILIS_ROME = 'the king\'s companion, who drank with you in Rome when the envoys came to beg for peace';
/** The note an inherited tie's friend is first written down with (engine/tieAbroad.ts). */
export const OLD_TIE_NOTE = 'the old tie of your houses';

/** One line for the World tab or a hover: who he is to your house and since when, and the last thing that passed. A
 *  friend who came with the house's name is an old friend from before your time, not one "known since" the year the
 *  game began, and his tie carries no date. */
export function describeExterus(s: GameState, x: Exterus): string {
  const people = POWER_DEFS[x.power]?.people ?? 'a people beyond the frontier';
  const friend = isHouseFriend(s, x.power, x.name);
  // a hostage who has gone home is no longer in your house (R431: the raid hostage and the war's boy go home)
  const role0 = x.role === 'hostage' && x.at !== 'house' ? 'once a hostage in your house' : ROLE[x.role];
  const role = isWoman(x) ? role0.replace(/\bking\b/, 'queen') : role0;
  const what = friend ? `your house's guest-friend among ${people}` : `${role}, of ${people}`;
  const where = x.at === 'house' ? '; under your roof now' : x.at === 'dead' ? '; dead' : '';
  const inherited = x.notes[0]?.t === OLD_TIE_NOTE && x.notes[0].y === x.since;
  const lastNote = x.notes[x.notes.length - 1];
  const last = lastNote ? `; ${lastNote.t}${inherited && lastNote === x.notes[0] ? '' : ` (${yearLabel(lastNote.y)})`}` : '';
  return `${x.name}, ${what}, ${inherited ? 'an old friend of your house from before your time' : `known to your house since ${yearLabel(x.since)}`}${x.token ? ', with half of a broken guest-token' : ''}${where}${last}`;
}

/** An old save's guest-friends become records (save version 15): each court's friend, met in an unknown year. */
export function seedExteri(s: GameState): Record<string, Exterus> {
  const all: Record<string, Exterus> = {};
  for (const [power, f] of Object.entries(s.foreign ?? {})) {
    if (!f.friend) continue;
    const x: Exterus = { name: plainName(f.friend), power, role: /^(King|Queen) /.test(f.friend) ? 'king' : 'friend', since: s.year, by: s.playerId, notes: [] };
    all[exterKey(power, f.friend)] = x;
  }
  return all;
}
