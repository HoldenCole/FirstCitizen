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
import type { Exterus, GameState } from './types';
import { POWER_DEFS } from '../data/powers';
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

/** Know a person: his record, made the first time (in the year, under the head of the house, by the role given) and
 *  kept after; `at` moves him (into your house, home, gone) and `note` adds a line to what passed between you. */
export function knowExterus(s: GameState, power: string, name: string, role: Exterus['role'],
  opt: { born?: number; of?: string; at?: Exterus['at'] | 'home'; note?: string; token?: boolean } = {}): Exterus {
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
  if (opt.note) noteExterus(s, x, opt.note);
  return x;
}

/** Add a line to what passed between him and your house ("lodged his nephew in Rome"), with the year. */
export function noteExterus(s: GameState, x: Exterus, text: string): void {
  x.notes.push({ y: s.year, t: text });
  if (x.notes.length > EXTERI_NOTES) x.notes.splice(0, x.notes.length - EXTERI_NOTES);
}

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
  guest: 'lodged in your house', envoy: 'an envoy at your door', king: 'a king your house knows',
};

/** One line for the World tab or a hover: who he is to your house and since when, and the last thing that passed. */
export function describeExterus(s: GameState, x: Exterus): string {
  const people = POWER_DEFS[x.power]?.people ?? 'a people beyond the frontier';
  const friend = isHouseFriend(s, x.power, x.name);
  // a hostage who has gone home is no longer in your house (R431: the raid hostage and the war's boy go home)
  const role = x.role === 'hostage' && x.at !== 'house' ? 'once a hostage in your house' : ROLE[x.role];
  const what = friend ? `your house's guest-friend among ${people}` : `${role}, of ${people}`;
  const where = x.at === 'house' ? '; under your roof now' : x.at === 'dead' ? '; dead' : '';
  const last = x.notes.length ? `; ${x.notes[x.notes.length - 1].t} (${yearLabel(x.notes[x.notes.length - 1].y)})` : '';
  return `${x.name}, ${what}, known to your house since ${yearLabel(x.since)}${x.token ? ', with half of a broken guest-token' : ''}${where}${last}`;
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
