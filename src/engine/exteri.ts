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
import { addYears, yearLabel } from './util';
import { fathersTime } from './childState';

/** The notes kept on each person, newest last. */
export const EXTERI_NOTES = 8;

/** The record's key: the power and his name ("ptolemies|Sosibius"). */
export const exterKey = (power: string, name: string): string => `${power}|${plainName(name)}`;
/** Where engine/civitasAmici.ts keeps what came of his asking for the citizenship (R512). */
export const civisKey = (x: Exterus): string => `civ|${exterKey(x.power, x.name)}`;
/** The Roman name he took, if your house won him the citizenship and the courts did not take it from him. */
export function civisName(s: GameState, x: Exterus): string | undefined {
  const v = s.sflags[civisKey(x)];
  return v && v !== 'asked' && v !== 'lost' ? v : undefined;
}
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
/** Where the young man your house once received really stayed, as his record keeps it (tieLetter.ts meetGuest): not every
 *  guest lodged under your roof. "who lodged under your roof once", "who was billeted with your legion once". */
export function guestOnce(x: Exterus | undefined): string {
  const has = (re: RegExp): boolean => !!x?.notes.some((n) => re.test(n.t));
  if (has(/^shared your tent-party\b/)) return 'who once shared your tent';
  if (has(/^lodged in your house\b/)) return 'who lodged under your roof once';
  if (has(/^was billeted with a sutler\b/)) return 'whom you once billeted with a sutler of your legion';
  if (has(/^lodged with a client of your house\b/)) return 'who lodged once with a client of your house';
  if (x?.role === 'prince' || x?.role === 'boy') return 'whom your house raised';
  if (x?.role === 'hostage') return 'once a hostage in your house';
  return 'who lodged under your roof once';
}
/** The same in the words of a card: "lodged in your house", "billeted with your legion". */
export function guestRole(x: Exterus): string {
  const once = guestOnce(x);
  return once.includes('tent') ? 'your tent-mate for a season' : once.includes('sutler') ? 'billeted with your legion' : once.includes('client') ? 'lodged with a client of your house' : 'lodged in your house';
}
/** What the man before him was to him: the friend whose half of the token he took up. A young man sent to your house was
 *  his son, his sister's son or a young kinsman (tieLetter.ts noteFriend), and stays so when he writes as the heir. */
export function elderOf(s: GameState, x: Exterus | undefined): 'father' | 'uncle' | 'kinsman' {
  const f = x?.of ? s.exteri?.[x.of] : undefined;
  if (!x || !f) return 'father';
  const line = f.notes.find((n) => n.t.includes(` ${bareName(x.name)} `) && /^his (?:son|sister's son|young kinsman) /.test(n.t))?.t ?? '';
  if (line.startsWith("his sister's son") || x.notes.some((n) => /\bat his uncle's asking\b/.test(n.t))) return 'uncle';
  return line.startsWith('his young kinsman') || x.notes.some((n) => /\bat his (?:kinsman|cousin)'s asking\b/.test(n.t)) ? 'kinsman' : 'father';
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

// —— R510: when his fate came, as his records tell it (the World map's Your-life view draws him as he was each year) ——
/** The line a man's record is given when he dies, as the scenes write it: "died, 70 years old" and "died in his old
 *  age" (engine/senectus.ts), "died as the news from court told it" (aula.ts), "died of the Roman fever in your house"
 *  (vicinus.ts), "was killed in the troubles" (regisMors.ts), "was put to death …" (belliReditus.ts, profugi.ts,
 *  regii.ts), "was stabbed in Rome" (romeVisitors.ts), "… and died in their hands" (bellumDacicum.ts). A line that tells
 *  another man's death ("came to your house to raise when his father died") is not his. */
export const DEATH_LINE = /^died\b|\bput to death\b|^was killed\b|^was stabbed\b|\band died in\b/;
/** The line of a man gone for good: driven from his people (belliReditus.ts), out of his court (regisMors.ts, aula.ts),
 *  or left in Rome when his people were no more (profugi.ts, vicinus.ts). */
export const GONE_LINE = /^was driven from his people\b|^lost (?:his|her) place at court\b|^left the court\b|^stayed in Rome, for his people were no more\b/;
/** The line of his coming to live under your roof: a refugee and his son (belliReditus.ts, profugi.ts), a prince or a
 *  boy raised in your house (regii.ts, vicinus.ts, mercator.ts), a hostage (hostage.ts, graecia.ts, regesRedeuntes.ts),
 *  a young guest lodged for a season (tieLetter.ts), who shares the tent-party when the head of the house is in camp. */
export const ROOF_LINE = /^came to (?:Rome|your house|live in your house|your counting-house)\b|^fled Rome's war on his people\b|^lodged in your house\b|^was given (?:for the peace|to you as a hostage)\b|^shared your tent-party\b/;
/** A death line that has him die under your roof ("died in his old age in your house in Rome", "taken from your house"),
 *  or handed from it to Caesar's questioners (bellumDacicum.ts: Bicilis, who lived under your roof). */
const DIED_HOME = /\byour house\b|\bCaesar's questioners\b/;
/** What became of a man and when, as far as his records tell it (R510):
 *  - `since`: the year your house first knew him, by the oldest of his records;
 *  - `dead`: the year he died where the house knows it (`year`: his old age's year, Exterus.senex.dies, once it is
 *    past; else the year of the line that tells his death; the earlier where both are kept, for a man killed before his
 *    old age came), and the first year he is to be read as dead (`from`: that year; else the year after the last line
 *    kept of him living, and never later than this year); `home` when he died under your roof;
 *  - `gone` for good, from the year of the line that tells it (else as for the dead);
 *  - `roof`: under your roof from the year of the line that tells his coming (else from the year the house knew him),
 *    for a man there now or one who died there; `camp` while that line has him in the tent-party in the camp.
 *  The gravest fate any of his records keeps (fateOf) is his. Pure. */
export interface FateYears {
  since: number;
  dead?: { year?: number; from: number; home?: true };
  gone?: { from: number };
  roof?: { from: number; camp?: true };
}
export function fateYears(s: GameState, x: Exterus): FateYears {
  const named = recordsNamed(s, x.power, x.name);
  const xs = named.includes(x) ? named : [x, ...named];
  const notes = xs.flatMap((r) => r.notes);
  const since = Math.min(...xs.map((r) => r.since));
  const out: FateYears = { since };
  const fate = (['dead', 'house', 'gone'] as const).find((f) => xs.some((r) => r.at === f));
  const first = (re: RegExp) => notes.filter((n) => re.test(n.t)).sort((a, b) => a.y - b.y)[0];
  // for a fate no line dates: the year after the last line that shows him living, never later than this year
  const after = () => Math.min(s.year, addYears(Math.max(since, ...notes.filter((n) => !DEATH_LINE.test(n.t) && !GONE_LINE.test(n.t)).map((n) => n.y)), 1));
  // his coming under your roof: the latest line that tells it, up to the year given
  const roofBy = (upTo: number): FateYears['roof'] => {
    const n = notes.filter((m) => ROOF_LINE.test(m.t) && m.y <= upTo).sort((a, b) => b.y - a.y)[0];
    return { from: n?.y ?? since, ...(n && /^shared your tent-party/.test(n.t) ? { camp: true as const } : {}) };
  };
  if (fate === 'dead') {
    const told = first(DEATH_LINE);
    const ys = [...xs.map((r) => r.senex?.dies).filter((d): d is number => d !== undefined && d <= s.year), ...(told ? [told.y] : [])];
    const year = ys.length ? Math.min(...ys) : undefined;
    const home = !!told && DIED_HOME.test(told.t);
    out.dead = { ...(year !== undefined ? { year } : {}), from: year ?? after(), ...(home ? { home: true as const } : {}) };
    if (home) out.roof = roofBy(out.dead.from);
  } else if (fate === 'gone') out.gone = { from: first(GONE_LINE)?.y ?? after() };
  else if (fate === 'house') out.roof = roofBy(s.year);
  return out;
}
/** When he died, in the words the World tab and the map both use (R510): "died in 6 BC", or "dead, the year not known". */
export const deathWords = (year: number | undefined): string => (year !== undefined ? `died in ${yearLabel(year)}` : 'dead, the year not known');
/** Gone for good, in the same words everywhere (R510): "gone, and no one knows where". */
export const GONE_WORDS = 'gone, and no one knows where';
/** What became of him, in the words written after his name (R510): "died in 6 BC" (or "dead, the year not known"), "gone,
 *  and no one knows where", or '' while he lives, at home or under your roof. By the gravest fate any of his records
 *  keeps (fateOf). Pure. */
export function fateWords(s: GameState, power: string, name: string): string {
  const fate = fateOf(s, power, name);
  if (fate === 'gone') return GONE_WORDS;
  if (fate !== 'dead') return '';
  const x = recordsNamed(s, power, name)[0];
  return deathWords(x ? fateYears(s, x).dead?.year : undefined);
}
/** Does he live abroad, where a letter can reach him (R510)? Not once he is dead or gone for good, nor while he lives
 *  under your roof in Rome; a man the house has no record of is taken to live at home. Pure. */
export function livesAbroad(s: GameState, power: string, name: string): boolean {
  const fate = fateOf(s, power, name);
  return fate !== 'dead' && fate !== 'gone' && fate !== 'house';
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


const ROLE: Record<Exterus['role'], string> = {
  friend: 'guest-friend', go: 'go-between', prince: 'raised in your house', hostage: 'a hostage in your house', boy: 'a boy raised in your house',
  guest: 'lodged in your house', envoy: 'an envoy at your door', king: 'a king your house knows', met: 'met abroad',
};

/** The note Bicilis' record opens with when he becomes your guest-friend at the Dacian envoys' lodging in Rome
 *  (engine/romeVisitors.ts vis_dacians); the Dacian war reads it to know where you met (engine/bellumDacicum.ts). */
export const BICILIS_ROME = 'the king\'s companion, who drank with you in Rome when the envoys came to beg for peace';
/** The note an inherited tie's friend is first written down with (engine/tieAbroad.ts). */
export const OLD_TIE_NOTE = 'the old tie of your houses';

/** What stands in his record, told to the man who reads it: "you", in a year of your father's, was your father (R834). */
export const noteTold = (s: GameState, n: { y: number; t: string }): string => (fathersTime(s, n.y)
  ? n.t.replace(/\byou were\b/g, 'your father was').replace(/\byou have\b/g, 'your father has').replace(/\byou are\b/g, 'your father is').replace(/\byour (?!house|father)/g, 'your father\'s ').replace(/\byou\b/g, 'your father') : n.t);
/** One line for the World tab or a hover: who he is to your house and since when, and the last thing that passed. A
 *  friend who came with the house's name is an old friend from before your time, not one "known since" the year the
 *  game began, and his tie carries no date. */
export function describeExterus(s: GameState, x: Exterus): string {
  const people = POWER_DEFS[x.power]?.people ?? 'a people beyond the frontier';
  const friend = isHouseFriend(s, x.power, x.name);
  // a hostage who has gone home is no longer in your house (R431: the raid hostage and the war's boy go home)
  const role0 = x.role === 'hostage' && x.at !== 'house' ? 'once a hostage in your house' : x.role === 'guest' ? guestRole(x) : ROLE[x.role];
  const role = isWoman(x) ? role0.replace(/\bking\b/, 'queen') : role0;
  const what = friend ? `your house's guest-friend among ${people}` : `${role}, of ${people}`;
  // R510: the dead with the year he died, as the map's hover gives it, and the gone in the same words, by the gravest fate
  // any of his records keeps (fateWords), as the map reads him
  const fate = fateWords(s, x.power, x.name) || (x.at === 'dead' ? deathWords(fateYears(s, x).dead?.year) : x.at === 'gone' ? GONE_WORDS : '');
  const where = fate ? `; ${fate}` : x.at === 'house' ? '; under your roof now' : '';
  const inherited = x.notes[0]?.t === OLD_TIE_NOTE && x.notes[0].y === x.since;
  const lastNote = x.notes[x.notes.length - 1];
  const last = lastNote ? `; ${noteTold(s, lastNote)}${inherited && lastNote === x.notes[0] ? '' : ` (${yearLabel(lastNote.y)})`}` : '';
  // R517: a friend your house made a Roman keeps his Roman name in his record, after the note that told it is gone
  const civ = civisName(s, x);
  const civis = civ && !lastNote?.t.includes('Roman citizen') ? `, a Roman citizen as ${civ}` : '';
  return `${x.name}, ${what}${civis}, ${inherited ? 'an old friend of your house from before your time' : `known to your house since ${yearLabel(x.since)}`}${x.token ? ', with half of a broken guest-token' : ''}${where}${last}`;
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
