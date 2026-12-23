// A year of the annals as a page that a grandson could read (R622). engine/annals.ts keeps a year as lines, in the order they
// happened; here the thing for which the year would be remembered comes first, by itself, and the rest follows as one
// paragraph, in which a scene's title is only a name at the head of its sentence and the man is "he" once he has been named.
import type { LogEntry } from './types';

export interface YearPart { title?: string; text: string }
export interface YearProse { leadTitle?: string; lead: string; rest: YearPart[] }

/** What a year is remembered for, the greatest first. */
const LEADS: RegExp[] = [
  /\b(died|was killed|fell|took his own life)\b.*\baged \d+\./,
  /took office as (Consul|Censor|Dictator)|was (elected|named|made) (Consul|Censor|Dictator|Emperor)|\btriumph\b|proclaimed|took the purple|was proscribed|into exile/i,
  /took office as Praetor|was elected Praetor|went out as (pro)?(consul|praetor)|\bto govern\b|captive|prisoner|was married|\bmarried\b/i,
  /took office as|was elected|\bwas born\b|\bbore\b|adopted|legate|crown/i,
  /returned from|Defeat\.|\bdied\b|divorced|wounded|envoy/i,
];
/** News of the world, which nobody's year is remembered for if anything happened at home. */
const WORLD = /^(War:|Prodigies:|The censors named|A letter from|A new year)|Disaster struck/;
export const leadRank = (l: string): number => { const i = LEADS.findIndex((re) => re.test(l)); return i < 0 ? (WORLD.test(l) ? 0 : 1) : LEADS.length + 1 - i; };

/** "The Tax-Farmers' Offer: Marcus accepted the share." The title, if what follows it is his deed. */
function split(l: string, name: string): YearPart {
  const m = name && new RegExp(`^(.{3,80}?)(?:: |(?<=[?!]) )(${name}\\b.*)$`).exec(l);
  return m ? { title: m[1], text: m[2] } : { text: l };
}
/** He has been named: he need not be named in every sentence. A full name ("Marcus Tullius", his own or his son's) is kept: it says which man. */
const again = (t: string, name: string): string => (name && name !== 'He' ? t.replace(new RegExp(`^${name}['’](?:s)? `), 'His ').replace(new RegExp(`^${name}\\b(?!['’]|,? [A-Z])`), 'He') : t);

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** The log's own headings, which a page does not need ("War: The War with Jugurtha began"), and an election told as one tells it. */
const plainWords = (l: string): string => cap(l.replace(/^(?:War|Prodigies): (?=\S)/, '')
  .replace(/^Defeat\. (.+?) placed (\d+) of (\d+) in the race for (.+?)\.$/, '$1 stood for $4 and lost, placed $2 of $3.')
  .replace(/^Victory! The (?:centuries|tribes) (?:had|have) spoken: /, ''));
/** Waiting for the news with everybody else is not a thing that a man did. */
const IDLE = /\bwaited for the news, like everyone else\.$/;

export function yearProse(all: string[], who: string, praenomen: string): YearProse {
  const busy = all.filter((l) => !IDLE.test(l)), lines = busy.length ? busy : all;
  if (!lines.length) return { lead: '', rest: [] };
  let at = 0;
  lines.forEach((l, i) => { if (leadRank(l) > leadRank(lines[at])) at = i; });
  const named = !!who && (lines[at].includes(who) || lines[at].includes(praenomen));
  let known = named;
  const rest = lines.filter((_l, i) => i !== at).map((l) => {
    const p = split(plainWords(l), praenomen), t = known ? again(p.text, praenomen) : p.text;
    if (new RegExp(`\\b${praenomen}\\b(?!,? [A-Z])`).test(p.text)) known = true;
    return p.title ? { title: p.title, text: t.charAt(0).toLowerCase() === 'h' && t !== p.text && !/[?!]$/.test(p.title) ? t.charAt(0).toLowerCase() + t.slice(1) : t } : { text: t };
  });
  const first = split(plainWords(lines[at]), praenomen);
  return { ...(first.title ? { leadTitle: first.title } : {}), lead: first.text, rest };
}
export const proseText = (y: YearProse): string => [{ title: y.leadTitle, text: y.lead }, ...y.rest].map((p) => (p.title ? (/[?!]$/.test(p.title) ? `${p.title} ${cap(p.text)}` : `${p.title}: ${p.text}`) : p.text)).join(' ');

/** How much a choice moved: the figures in its result, each measured against what is much of its kind (0 to 3). */
export function weightOfResult(e: LogEntry): number {
  const r = e.text.split(' — ').slice(1).join(' — '); if (!r) return 0;
  let sum = 0;
  for (const m of r.matchAll(/([+−-])\s?(\d[\d,]*)\s*([A-Za-z]*)/g)) { const n = Number(m[2].replace(/,/g, '')); sum += /^denarii/i.test(m[3]) ? Math.min(2, n / 5000) : /^stress/i.test(m[3]) ? Math.min(0.5, n / 20) : Math.min(2, n / 8); }
  return Math.min(3, sum);
}
