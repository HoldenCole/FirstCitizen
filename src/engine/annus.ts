// A passed year, told (R545e). "8 months pass. Denarii +861, dignitas 0" was all that a man had of them. The day-book holds
// what really happened: this reads it, and what his household saw to, and puts it into a paragraph. It invents nothing and
// rolls nothing: every sentence stands on a line of the log, a scene that was kept from him, or a figure that moved.
import type { GameState, LogEntry, Person } from './types';
import { monthsFor } from '../data/world';
import { ACTIONS, actionName } from './actions';
import { sentences } from './brevis';
import { FOCI } from './focus';
import { inWords } from './house';
import { patron } from './tiroPatronus';
import { onThrone } from './whoNow';
import { hasWife, player, shortName, yearLabel } from './util';

export interface Before { at?: LogEntry; money: number; patron?: { id: string; op: number }; wifeOp?: number; health: number; stress: number }
export function before(s: GameState): Before {
  const p = patron(s), w = hasWife(s) ? s.people[player(s).spouseId!] : undefined;
  return { at: s.log[s.log.length - 1], money: s.player.money, patron: p?.alive ? { id: p.id, op: p.opinion } : undefined, wifeOp: w?.opinion, health: player(s).health, stress: s.player.stress };
}
/** The words of a line without its sums: whole sentences only. */
export function plainly(text: string): string {
  const t = text.replace(/\s*\([^()]*\d[^()]*\)/g, '').replace(/\s*\(no improvement this time\)/g, '');
  const out = sentences(t).map((x) => x.trim().replace(/,?\s*(?:and )?[+−]\s?\d.*$/, '')).map((x) => x.replace(/(\)?):\s*(?:[A-Z][a-z]+|relations? with [^:]+)$/, '$1')).filter((x) => x && !/[+−]\s?\d/.test(x) && /[a-z]/.test(x));
  const r = out.slice(0, 2).join(' ').trim();
  return !r ? '' : /[.!?]["”]?$/.test(r) ? r : `${r.replace(/[,;:]$/, '')}.`;
}
const lower = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);
const months = (n: number): string => (n === 12 ? 'The year' : n === 1 ? 'One month' : `${inWords(n).charAt(0).toUpperCase()}${inWords(n).slice(1)} months`);
const list = (l: string[]): string => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l[0] ?? '');
const inMonth = (l: LogEntry, year = ''): string => `In ${monthsFor(l.year)[l.month]}${year}: `;

/** What the days went to, by the focus he keeps. */
const care = (s: GameState, name: string): string => { const f = FOCI.find((x) => x.id === s.player.focus); return f ? lower(f.name) : lower(name); };
/** Months with the great man in which nothing passed between them that anybody wrote down. */
const BESIDE: ((n: string) => string)[] = [
  (n) => `You walked down to the Forum behind ${n}, as before, and he had nothing particular to say to you.`,
  (n) => `${n} asked you once how your people were, and was called away before you had told him.`,
  (n) => `You stood in ${n}'s hall in the mornings with the rest. Once he handed you his cloak to hold.`,
  (n) => `${n} said "Well?" to you most mornings, and you said "Well, sir," and that did for both of you.`,
  (n) => `You carried ${n}'s tablets, and he let you, and neither of you spoke of it.`,
];

/** What the months were, in a few sentences. who: the people whom the household received for him. */
export function yearTold(s: GameState, n: number, was: Before, seen: Record<string, number>, who: string[]): string {
  if (n < 1) return '';
  const start = was.at ? s.log.lastIndexOf(was.at) + 1 : 0;
  const lines = s.log.slice(start), used = new Set<string>(), out: string[] = [];
  const say = (t: string): void => { if (t && !used.has(t)) { used.add(t); out.push(t); } };
  const dated = new Set<LogEntry>(); // what has a month to it is told last, in the order in which it came (R848)

  // what he did with the days
  const names = new Map(ACTIONS.map((a) => [actionName(s, a), a.id]));
  const work = lines.filter((l) => { const i = l.text.indexOf(': '); return i > 0 && names.has(l.text.slice(0, i)); });
  if (work.length) {
    const by = new Map<string, LogEntry[]>();
    for (const l of work) { const k = l.text.slice(0, l.text.indexOf(': ')); by.set(k, [...(by.get(k) ?? []), l]); }
    const [name, ls] = [...by.entries()].sort((a, b) => b[1].length - a[1].length)[0];
    const good = ls.find((l) => /\+\d/.test(l.text) && !/no improvement/.test(l.text)) ?? ls[0], poor = ls.find((l) => l !== good && /no improvement/.test(l.text));
    const own = FOCI.find((x) => x.id === s.player.focus)?.actions.includes(names.get(name)!); // the day that is told is one of those (R831)
    say(`${months(n)} went by, and most of your days went to ${own ? care(s, name) : lower(name)}. ${plainly(good.text.slice(name.length + 2))}`.trim());
    if (poor) say(`There were other days. ${plainly(poor.text.slice(name.length + 2))}`);
  } else say(n === 1 ? 'A month went by.' : n === 12 ? 'The year went by, and you let it.' : `${months(n)} went by, and you let them.`);

  // who came
  if (who.length) say(`${list(who.slice(0, 3))} came to the house while you were busy, and ${who.length > 1 ? 'were' : 'was'} seen to.`);
  const small = Object.entries(seen).filter(([k]) => k !== 'errands for your patron').map(([k, c]) => (c > 1 ? `${k} (${inWords(c)})` : k));
  if (small.length) say(`Your household saw to ${list(small)} without you.`);

  // the great man he follows, and the wife
  const p: Person | undefined = was.patron && s.people[was.patron.id];
  if (p && !onThrone(s) && patron(s)?.id === p.id) {
    const spoke = lines.filter((l) => l.kind !== 'politics' && !work.includes(l) && l.text.includes(shortName(p))).pop();
    if (!p.alive) say(`${shortName(p)}, whom you followed, did not see the end of it.`);
    else if (spoke) dated.add(spoke);
    else { const d = Math.round(p.opinion - was.patron!.op); if (n >= 2 || Math.abs(d) >= 3) say(d >= 3 ? `${shortName(p)} nods to you sooner than he used to.` : d <= -3 ? `${shortName(p)} has begun to look past you when he counts who is there.` : BESIDE[(s.stats.monthsPlayed + n) % BESIDE.length](shortName(p))); }
  }

  // the house, and what went wrong
  // a death that has just come about is told by its own scene, which is waiting, and not first by a line here
  const told = (l: LogEntry): boolean => s.pending.length > 0 && l.year === lines[lines.length - 1].year && l.month === lines[lines.length - 1].month && /\b(?:dies|died|dead)\b/.test(l.text);
  const near = lines.filter((l) => l.kind === 'family' && !work.includes(l) && !told(l)).slice(-3);
  const bad = lines.filter((l) => l.kind === 'bad' && !work.includes(l)).slice(-2);
  for (const l of lines.filter((x) => near.includes(x) || bad.includes(x))) dated.add(l);
  if (s.player.money < 0 && was.money >= 0) say('Some time in all this the money ran out, and now it is other people\'s money.');
  if (player(s).health < was.health - 8) say('You are thinner than you were, and the stairs are steeper.');

  // Rome, last
  const world = lines.filter((l) => l.kind === 'war' && !work.includes(l)).pop() ?? lines.filter((l) => l.kind === 'event' && !/: .* — /.test(l.text) && !work.includes(l)).pop();
  if (world) dated.add(world);
  const row = lines.filter((l) => dated.has(l)), over = row.some((l) => l.year !== row[0].year);
  row.forEach((l, i) => { const t = plainly(l === world ? l.text.replace(/^[A-Z]{3,}: /, '').replace(/ The Senate orders sacrifices to expiate them\.$/, '') : l.text); if (t) say(`${inMonth(l, over && l.year !== row[i - 1]?.year ? ` ${yearLabel(l.year)}` : '')}${t}`); });
  return out.join(' ');
}
