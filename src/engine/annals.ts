// The annals of the house. The game's log keeps only its last 600 lines, so a long life loses its youth; at the end of
// each year the year's milestones and turning points are written into GameState.annals for good, as the chief priest
// wrote up each year on a whitened board in front of the Regia, the Annales Maximi (Cicero, De Oratore 2.52; Servius
// on Aeneid 1.373). The annals run on through the heirs: the chronicle of the house, not of one man.
import type { AnnalYear, GameState, LogEntry } from './types';
import { age, shortName, yearLabel } from './util';

export type { AnnalYear };

/** the most lines one year keeps */
export const ANNAL_LINES = 6;
/** the most years the annals keep (about three generations) */
export const ANNAL_YEARS = 240;

const WEIGHT: Partial<Record<LogEntry['kind'], number>> = { family: 3, war: 2, politics: 2, event: 1, good: 1, bad: 1 };

/** the routine of the Republic that every year has: not what a house remembers */
const NOISE = [
  /^A new year begins/, /^The consuls (for the year|elected)/, /^You declare your candidacy/, /^Your chief rival/, /lapses after/,
  /^(PASSED|REJECTED)\b/, /\b(begins|finishes) [A-Z][\w' ]+ \(/, /^News from Rome: the consuls/, /^Market:/,
  // the glossary notes that explain a new word ("Sworn friend (amicitia): ...")
  /^[A-Z][a-z]+(?: [a-z]+)? \([a-z ]+\): /,
  // the upkeep of a fortune: the estates' wear, the company's yearly return, a calling's ranks (told again in its own line)
  /falling into disrepair|^Your company's year|^Calling: you rise|^A great decision is open/,
  // the scenes of every year: market days, the morning callers, the festivals, the night before a vote
  /^(Market day|Polling Day|The Morning Salutatio|The morning escort|The Night Before the Vote|The Lupercalia|The Compitalia|The Megalesia|The October Horse|The Saturnalia|The Parentalia|The Floralia|The Robigalia|The Caristia|An Omen|A man of the [A-Z]\w+):/,
];
/** the most of the year's scenes (your choices) a year keeps beside its milestones */
const SCENE_LINES = 2;
/** the most lines of the world's news (not about the house) a year keeps */
const WORLD_LINES = 2;

/** where a sentence ends: not at the dot of a Roman first name ("the consulship of C. Laelius") */
function firstSentence(t: string): string {
  const re = /[.!?](?=\s|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    const before = t.slice(0, m.index);
    if (m[0] === '.' && /(^|[\s(])(?:[A-Z][a-z]{0,2}|M'|Sp|Ti|Cn|Ser|Sex|Ap|Mam|Num|St)$/.test(before)) continue;
    if (m.index + 1 >= 20) return t.slice(0, m.index + 1);
  }
  return t;
}

/** a log line as an annal: a scene keeps its title and the choice made, anything else its first sentence */
export function annalLine(e: LogEntry): string {
  let t = e.text.trim();
  t = e.kind === 'event' ? t.split(' — ')[0].trim() : firstSentence(t);
  if (t.length > 220) t = t.slice(0, 217).replace(/\s+\S*$/, '') + '…';
  t = t.charAt(0).toUpperCase() + t.slice(1);
  return /[.!?…”"')]$/.test(t) ? t : `${t}.`;
}

/** the year's milestones from the house chronicle ("63 BC: Marcus was elected consul." → "Marcus was elected consul.") */
function milestones(s: GameState, year: number): string[] {
  const pre = `${yearLabel(year)}: `;
  return s.player.houseHistory.filter((h) => h.startsWith(pre)).map((h) => { const t = h.slice(pre.length); return t.charAt(0).toUpperCase() + t.slice(1); });
}

/** is this line about the house (you, your people, your name) or only the world's news? */
function aboutHouse(s: GameState, e: LogEntry): boolean {
  if (e.kind === 'event' || e.kind === 'family') return true;
  if (/\b(you|your|yours|yourself)\b/i.test(e.text)) return true;
  const fam = s.families[s.playerFamilyId];
  return !!fam && new RegExp(`\\b${fam.nomen}\\b`).test(e.text);
}

/** what one year leaves in the annals (read-only) */
const STOP = new Set(['your', 'yours', 'with', 'from', 'that', 'this', 'their', 'there', 'were', 'have', 'been', 'into', 'brother', 'sister', 'father', 'son']);
const words = (t: string) => new Set(t.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 4 && !STOP.has(w)));
/** two lines that tell the same thing ("Sex. Tullius was elected Praetor." and "Sex. Tullius, your brother, is elected Praetor.") */
function sameNews(a: Set<string>, b: Set<string>): boolean {
  if (!a.size || !b.size) return false;
  let both = 0;
  for (const w of a) if (b.has(w)) both++;
  return both / (a.size + b.size - both) >= 0.6;
}

export function digestYear(s: GameState, year: number): string[] {
  const out = milestones(s, year).slice(0, ANNAL_LINES);
  const told: Set<string>[] = out.map(words);
  const seenBefore = (t: string) => { const w = words(t); if (told.some((x) => sameNews(x, w))) return true; told.push(w); return false; };
  const scored = s.log
    .map((e, i) => ({ e, i, w: WEIGHT[e.kind] ?? 0 }))
    .filter(({ e, w }) => e.year === year && w > 0 && !NOISE.some((re) => re.test(e.text)))
    .map(({ e, i, w }) => ({ t: annalLine(e), i, w: w + (aboutHouse(s, e) ? 2 : 0), home: aboutHouse(s, e), scene: e.kind === 'event' }))
    .filter(({ t }) => !seenBefore(t));
  const room = ANNAL_LINES - out.length;
  if (room > 0) {
    // the weightiest lines (the house before the world, and no more than two of the world's), then told in the order they happened
    const ranked = [...scored].sort((a, b) => b.w - a.w || a.i - b.i);
    const best: typeof ranked = [];
    let world = 0, scenes = 0;
    for (const r of ranked) {
      if (best.length >= room) break;
      if (!r.home && world >= WORLD_LINES) continue;
      if (r.scene && scenes >= SCENE_LINES) continue;
      if (!r.home) world++;
      if (r.scene) scenes++;
      best.push(r);
    }
    out.push(...best.sort((a, b) => a.i - b.i).map((b) => b.t));
  }
  return out;
}

/** write the closing year into the annals (turn.ts calls this just before the calendar turns) */
export function annalsYearly(s: GameState): void {
  const lines = digestYear(s, s.year);
  if (!lines.length) return;
  const pc = s.people[s.playerId];
  s.annals ??= [];
  s.annals = s.annals.filter((a) => a.year !== s.year);
  s.annals.push({ year: s.year, who: pc ? shortName(pc) : '', age: pc ? age(s, pc) : 0, lines });
  if (s.annals.length > ANNAL_YEARS) s.annals.splice(0, s.annals.length - ANNAL_YEARS);
}

/** an old save's annals, from what its log still holds (every year but the one in progress) */
export function seedAnnals(s: GameState): AnnalYear[] {
  const years = [...new Set(s.log.map((e) => e.year))].filter((y) => y !== s.year).sort((a, b) => a - b);
  const pc = s.people[s.playerId];
  return years
    .map((y) => ({ year: y, who: pc ? shortName(pc) : '', age: pc ? age(s, pc) - (s.year - y) + (s.year > 0 && y < 0 ? 1 : 0) : 0, lines: digestYear(s, y) }))
    .filter((a) => a.lines.length);
}

/** the annals as the page shows them: every closed year, then the year so far */
export function annalsForView(s: GameState): (AnnalYear & { open?: boolean })[] {
  const pc = s.people[s.playerId];
  const now = digestYear(s, s.year);
  const done = (s.annals ?? []).filter((a) => a.year !== s.year);
  return now.length ? [...done, { year: s.year, who: pc ? shortName(pc) : '', age: pc ? age(s, pc) : 0, lines: now, open: true }] : done;
}
