import { stressFactor } from './education';
import { healthCeiling } from './oldAgeState';
import type { Faction, GameState, StatKey } from './types';
import { factionName } from './factionNames';
import { TRAITS, traitWord } from '../data/traits';
import { DECORATIONS } from '../data/histwars';
import { clamp, rand } from './rng';
import { stageEdge } from './stageEdge';
import { addStanding, fmtMoney, influenceCap, player, sgn, STAT_NAMES, stat } from './util';

// Small effect helpers that also return a human-readable fragment, so that every
// choice can tell the player exactly what happened ("+5 Popularity, −2,000 denarii").

export function money(s: GameState, d: number): string {
  s.player.money += Math.round(d);
  return `${d >= 0 ? '+' : ''}${fmtMoney(d)} ${Math.abs(Math.round(d)) === 1 ? 'denarius' : 'denarii'}`;
}
export function popularity(s: GameState, d: number): string {
  const before = s.player.popularity;
  s.player.popularity = clamp(s.player.popularity + d, 0, 100);
  return delta(Math.round(s.player.popularity - before), d, 'Popularity');
}
/** "+3 Dignitas", reporting the change that really happened (a value at its limit does not move). */
function delta(real: number, asked: number, name: string): string {
  if (real === 0 && asked === 0) return ''; // nothing asked, nothing to say (no "+0 Stress")
  if (real === 0 && asked !== 0) return asked < 0 ? `${name} can fall no lower` : `${name} can rise no higher`;
  return `${sgn(real)} ${name}`;
}
export function dignitas(s: GameState, d: number): string {
  const pc = player(s);
  const before = pc.dignitas;
  pc.dignitas = Math.max(0, pc.dignitas + d);
  return delta(Math.round(pc.dignitas - before), d, 'Dignitas');
}
export function influence(s: GameState, d: number): string {
  const before = s.player.influence;
  // gains stop at what your rank and dignitas allow you to hold (the month would cut the rest away anyway)
  const cap = Math.max(before, influenceCap(s));
  s.player.influence = clamp(s.player.influence + d, 0, d > 0 ? cap : Infinity);
  const real = Math.round(s.player.influence - before);
  if (d > 0 && real === 0) { // the reason once a year; after that, that it is so
    if (s.flags.capToldIn === s.year) return 'Influence +0 (at its limit)';
    s.flags.capToldIn = s.year;
    return `Influence is at its limit for your rank (${Math.round(cap)}: it rises with office and dignitas)`;
  }
  return delta(real, d, 'Influence');
}
export function stress(s: GameState, d: number): string {
  const before = s.player.stress;
  if (d > 0 && stressFactor(s) < 1) d = Math.max(1, Math.round(d * stressFactor(s))); // a Stoic minds less (engine/education.ts)
  s.player.stress = clamp(s.player.stress + d, 0, 100);
  const real = Math.round(s.player.stress - before);
  if (real === 0 && d < 0) return ''; // calm already: nothing to say
  if (real === 0 && d !== 0) return `Stress already ${Math.round(s.player.stress)}`;
  return delta(real, d, 'Stress');
}
export function health(s: GameState, d: number): string {
  const pc = player(s);
  const before = pc.health;
  // a body past sixty mends only so far (engine/oldAgeState.ts); what it already has above that wears off month by month
  pc.health = clamp(pc.health + d, 0, d > 0 ? Math.max(before, healthCeiling(s)) : 100);
  return delta(Math.round(pc.health - before), d, 'Health');
}
export function clients(s: GameState, d: number): string {
  const before = s.player.clients;
  s.player.clients = Math.max(0, s.player.clients + d);
  const real = Math.round(s.player.clients - before);
  return delta(real, d, Math.abs(real) === 1 ? 'Client' : 'Clients');
}
export function standing(s: GameState, f: Faction, d: number): string {
  addStanding(s, f, d);
  const name = factionName(s, f);
  return `${sgn(d)} standing with the ${name}`;
}
export function improve(s: GameState, k: StatKey, n = 1): string {
  const pc = player(s);
  const before = pc.stats[k];
  pc.stats[k] = clamp(pc.stats[k] + n, 0, 25);
  return delta(Math.round(pc.stats[k] - before), n, STAT_NAMES[k]);
}
export function addTrait(s: GameState, t: string, personId?: string): string {
  const p = personId ? s.people[personId] : player(s);
  if (p.traits.includes(t)) return '';
  const opp = TRAITS[t].opposite;
  if (opp) p.traits = p.traits.filter((x) => x !== opp);
  p.traits.push(t);
  return `Gained trait: ${traitWord(t, s.year)}`;
}
export function removeTrait(s: GameState, t: string): string {
  const p = player(s);
  if (!p.traits.includes(t)) return '';
  p.traits = p.traits.filter((x) => x !== t);
  return `Lost trait: ${traitWord(t, s.year)}`;
}

/** Skill check against a stat; returns probability. Each point ≈ +4%. */
/** More put into a thing than it asks (engine/puncta.ts, R888): it holds for what is done, or shown, inside it. */
let more = 0;
export const pushed = (): number => more;
export function withPush<T>(p: number, f: () => T): T { const was = more; more = p; try { return f(); } finally { more = was; } }
/** Who asks what a chance rests on hears every check that is made (ui/cards.ts, R895). */
export const WATCH: { on?: [StatKey, number][] } = {};
export function checkChance(s: GameState, k: StatKey, difficulty: number): number {
  const v = stat(player(s), k), p = clamp(0.5 + (v - difficulty) * 0.045 + stageEdge(s) + more, 0.05, 0.95);
  WATCH.on?.push([k, p]);
  return p;
}

export function roll(s: GameState, p: number): boolean {
  return rand(s) < p;
}

/** Join effect fragments and sentences: "+5 Influence, −2 Stress" but "The plotters die. +5 Dignitas". */
export function join(...parts: string[]): string {
  let out = '';
  // one answer may ask for the same thing twice: "Stress already 100" is said once (R834)
  for (const p of parts.filter((x, i) => x && !(/^Stress already \d+$/.test(x) && parts.indexOf(x) < i))) {
    if (!out) out = p;
    else if (/[.!?…]["”)]?$/.test(out)) out += ' ' + p.charAt(0).toUpperCase() + p.slice(1); // a new sentence starts with a capital
    else if (p.startsWith('(')) out += ' ' + p;
    // after a bracket a capital starts a new sentence ("(no improvement this time). Officers' regard +2")
    else if (/\)$/.test(out)) out += (/^[A-Z‘“]/.test(p) ? '. ' : ', ') + p;
    else if (/[^\s(]"$/.test(out) && /^[A-Z‘“]/.test(p)) out = `${out.slice(0, -1)}." ${p}`; // the stop of his words stands inside them (R837)
    else if (/^[A-Z‘“]/.test(p)) out += '. ' + p;
    else out += ', ' + p;
  }
  return out;
}

/** A military decoration: dignitas, a line in the house chronicle, and a bonus in every election. */
/** The grass crown in a hint, with what it is worth to him: the first, or one more. */
export const crownHint = (s: GameState): string => ((s.player.decorations ?? []).includes('graminea') ? `the grass crown again (dignitas +${Math.round(DECORATIONS.graminea.dignitas / 3)})` : `the grass crown (dignitas +${DECORATIONS.graminea.dignitas})`);
export function decorate(s: GameState, id: string, why: string): string {
  const d = DECORATIONS[id];
  const list = (s.player.decorations ??= []);
  const pc = player(s);
  const y = s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`;
  if (list.includes(id)) return `${d.name} again: ${dignitas(s, Math.round(d.dignitas / 3))}`;
  list.push(id);
  s.player.houseHistory.push(`${y}: ${pc.praenomen} ${pc.nomen} won the ${d.latin} ${why}.`);
  return `You are awarded the ${d.name} (${d.latin}). ${dignitas(s, d.dignitas)}`;
}

/** Clean the seams a result leaves when one of its parts says nothing: ", ." and " ," and doubled stops or spaces. */
/** A loss is printed with a true minus sign, whichever way the line was written. */
export const minus = (text: string): string => text.replace(/(^|[\s(])-(?=\d)/g, '$1−');
/** A hint as the player reads it: true minus signs, and a capital to begin. */
/** A sum standing alone in its clause is money, and says so: "−2000; …" becomes "−2,000 denarii; …". */
// a signed sum in the thousands is money wherever it stands in the hint: no standing, vote or loyalty is counted so high (R715d)
const coined = (t: string): string => t
  .replace(/(^|; )(?:money )?([+−])(\d{1,3}(?:,\d{3})+|\d{2,})(?=;|,(?!\d)|\.$|$| \()/gi, (_m, a: string, g: string, n: string) => `${a}${g}${Number(n.replace(/,/g, '')).toLocaleString('en-US')} denarii`)
  .replace(/(reasury )?([+−]|\b[Cc]osts )(\d{1,3}(?:,\d{3})+)(?![\d,]*\d)(?! ?(?:denarii|den\.|solid|nummi|\u2060|sesterces|votes|clients|rolls|men\b|\/mo))/g, (m, state: string | undefined) => (state ? m : `${m} denarii`));
export const hintLine = (text: string): string => coined(minus(text)).replace(/^[a-z]/, (c) => c.toUpperCase());
export function tidy(text: string): string {
  return minus(text)
    .replace(/[ \t]+([.,;:!?])/g, '$1')
    .replace(/([.,;:])(?:\s*[,;])+/g, '$1')
    .replace(/,(\s*[.!?])/g, '$1')
    .replace(/([!?])\s*\./g, '$1')
    .replace(/(^|[^.])\.\s*\.(?!\.)/g, '$1.')
    .replace(/^\s*[,.;]\s*/, '')
    // a gain that found no room: "their regard for you +0 (now 100)" reads as unchanged
    .replace(/([A-Za-z)]) [+−]0(?![\d%.]*\d|%)/g, '$1 unchanged')
    // and stress that could not fall any further is not worth a word after what was said
    .replace(/([.,;!?”"]) ?Stress unchanged(?: \([^)]*\))?[.,;]?(?=\s|$)/g, (_m, end: string) => (/[,;]/.test(end) ? '.' : end))
    .replace(/\(no improvement this time\) (?=[A-Z])/g, '(no improvement this time). ')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}
/** The same, for what is shown as an answer: it ends as a sentence does (R878). */
export const answer = (text: string): string => tidy(text).replace(/^([\s\S]{20,}[\w%)])$/, (_m, t: string) => (/\.\)$/.test(t) ? t : `${t}.`));
