// The annals of the house. The game's log keeps only its last 600 lines, so a long life loses its youth; at the end of
// each year the year's milestones and turning points are written into GameState.annals for good, as the chief priest
// wrote up each year on a whitened board in front of the Regia, the Annales Maximi (Cicero, De Oratore 2.52; Servius
// on Aeneid 1.373). The annals run on through the heirs: the chronicle of the house, not of one man.
//
// The log speaks to the player in the present ("You return to Rome"); the annals speak of him in the past ("Marcus
// returned to Rome": engine/annalVoice.ts). Each year is headed, as the Romans named a year, by its consuls: that
// heading is kept as the year's first line ("In the consulship of …"), so the saved shape of the annals is unchanged.
import { greatDay } from '../data/histwars';
import { lateConsuls } from './consulesSeri';
import type { AnnalYear, GameState, LogEntry } from './types';
import { age, diesHow, HEAD_DIES, shortName, yearLabel } from './util';
import { choiceVoice, isPast, isThird, isVerb, pastOf, pastVoice, Who } from './annalVoice';
import { eponyms, indiction } from './fasti';
import { AFTER_CONSULS, FASTI } from '../data/fasti';
import { OFFICES } from '../data/offices';
import { PRAENOMEN_ABBR } from '../data/names';

import { weightOfResult } from './annalsProse';
export type { AnnalYear };

/** the most lines one year keeps (beside its heading) */
export const ANNAL_LINES = 6;
/** the most years the annals keep (about three generations) */
export const ANNAL_YEARS = 240;

const WEIGHT: Partial<Record<LogEntry['kind'], number>> = { family: 3, war: 2, politics: 2, event: 1, good: 1, bad: 1 };

/** the routine of the Republic that every year has: not what a house remembers */
const NOISE = [
  /: (?:your household (?:saw to it|answered)|it took its usual course|you had it from others)\b/, // a trifle that his people answered, or another man's day (engine/quies.ts): no deed of his (R831)
  /^A new year begins/, /^The Ides of March, and new consuls\. /, /^The consuls (for the year|elected)/, /^You declare your candidacy/, /^Your chief rival/, /lapses after/,
  /^(PASSED|REJECTED)\b/, /\b(begins|finishes) [A-Z][\w' ]+ \(/, /^News from Rome: the consuls/, /^Market:/,
  // the glossary notes that explain a new word ("Sworn friend (amicitia): ...")
  /^[A-Z][a-z]+(?: [a-z]+){0,2} \([a-z ]+\): /,
  // the upkeep of a fortune: the estates' wear, the company's yearly return, a calling's ranks (told again in its own line)
  /falling into disrepair|^Your company's year|^Calling: you rise|^A great decision is open|^Your holdings exceed|^The year's keep/,
  /^Your reputation as .+ grows: you are now .+\(rank [1-4] of 5\)/,
  // the end of a term (its start is the milestone), the bills that died, the new men of the Forum, the ground of a battle
  /^Your (term|year) as .+ (ends|is over)/, /lapsed without a vote/, /^The men who hated the bill/, /^A new generation comes forward/, /: the Ground: /,
  // the answers a man gives every year without being asked (engine/habits.ts), the accounts and the vows, and the letters of guest-friends
  // he waited, and the line after it says for what
  /^The Verdict: /,
  /, as you always answer it: /, /\bsends the year's accounts\b|\byear's accounts from\b|^Accounts from /, /^Vows\b/,
  /['’]s? answer comes (from|back)|answers your (?:letter|gift)|sends back .+ with (?:his|her) answer|^Your letter reaches|young man of your following|weeks before the news reaches the Senate|writes from .+ in haste:/,
  // the homecoming is in the house's own chronicle (engine/captivitas.ts)
  /comes home to Rome after .+ a prisoner of /,
  // rivals' plans, the bloc and the household's style: the day-book's matters
  /has finished what he started/, /^You promised .+, and the time has gone by/, /^Another man now leads/, /^Your household: /, /^Your opinions on the law are sought/, /\bcan get by in\b/, /^You are in debt/,
  /^The censors elected for /, /^The vote for the /, /^The year bears the names of its consuls/, /consuls for next year/, /with no consuls elected/, /is held over: \d+ senators/, /votes .+ all the powers held by/, /^PRODIGIES\b|^Prodigies: /, /^Elected .+! You give thanks/, /: You wait for the news, like everyone else|: Wait for the news/, /opinion of you (rises|falls)/,
  // the Senate's housekeeping, and other men's troubles in the courts
  /is named dictator .*(?:hold|elections)/, /^The chief priest (?:has died|dies|died|is dead)/, /^The censors name (?!you).*Princeps Senatus/, /^(?!You).* chooses exile rather than face the courts/, /\blay(?:s|ing)? (?:the office down|down the office)/, /is consul for the rest of the year/,
  // the night before an election (its result is the line that counts)
  /^Tomorrow the |chooses next year's .+ tomorrow|^On the eve of the /,
  // the scenes of every year: market days, the morning callers, the festivals, the night before a vote, the yearly vows
  /^(Market day|Polling Day|The Morning Salutatio|The morning escort|The Night Before the Vote|The Lupercalia|The Compitalia|The Megalesia|The October Horse|The Saturnalia|The Parentalia|The Floralia|The Robigalia|The Caristia|An Omen|A man of the [A-Z]\w+|Honour of the house|Vows for the Emperor's Safety|Vows for the Safety of [A-Z][\w ]+|The Accounts|Mare Clausum|Market Day[^:]*|Market-Day Wash|Spring Muster|A Son Is Born|A Daughter Is Born|The End of (Your|His) Term[^:]*|The (Danube|Rhine) Freezes|The Lot of the Quaestors|The freedmen's days|The freedman's days|An Invitation Across the (River|Border)):/,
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

/** The game's notices give the numbers and the placings; the annals give the thing itself. */
function plain(t: string): string {
  return t
    .replace(/^Victory! The tribes have spoken: you are elected (.+?)(?: \([^)]*\))?\.$/i, 'You are elected $1.')
    .replace(/^Defeat\. You placed? \d+ of \d+ in the race for the (.+?)\.$/, 'You stand for the $1 and lose.')
    .replace(/^Victory! The Senate has chosen you: you are elected (.+?)\.$/i, 'You are elected $1.')
    .replace(/ is freed: until this morning .*$/, ' is freed.')
    .replace(/ — a grave threat to the Republic[!.]$/, '.')
    .replace(/^Elected (.+?)!.*$/, 'You are elected $1.')
    .replace(/^Wedding: (.+?) and ([^,.]+)(,[^.]*)?\.$/, '$1 married $2$3.')
    .replace(/\s*\([^()]*(?:[+−-]\d|\d+ of \d|opinion|attitude|\bodds\b|\d%)[^()]*\)/g, '') // "(attitude −50, hostile)", "(rank 5 of 5)"
    .replace(/, (?:his|her|their) (?:opinion|house)(?: of you)? [+−]\d+(?=[,.;]|$)/g, '') // "…would think of it, his opinion +4."
    .replace(/(?::|,)? [+−]\d[^.;]*(?=[.;]|$)/g, '') // ": +944 denarii"
    .replace(/, now(?=\.$)/, '');
}

const capFirst = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const endStop = (t: string) => (/[.!?…”"']$/.test(t) || /[.!?]\)$/.test(t) ? t : `${t}.`);
const unstop = (t: string) => t.replace(/[.!]$/, '');

/**
 * A scene's title and the choice made, from a log line "Title: Choice." The title may hold a colon of its own ("Army
 * supply: news on the way: Write to the general."), so the split comes before the first part that reads as a deed or a
 * quotation; with `loose`, at the first colon when none does.
 */
function splitScene(t: string, loose: boolean): [string, string] | null {
  // a shouted rubric ("PRODIGIES: …", "WAR: …") heads news, not a choice
  if (!loose && /^[A-Z]{3,}[A-Z ]*:/.test(t)) return null;
  // a part of the title of its own, with the choice still to come ("The Gothic War: Surprise at Beroe: Fortify the camp.")
  const more = (i: number) => { const m = t.slice(i + 2).match(/^([^:"“.]+): (?=[A-Z"“])/); return !!m && / /.test(m[1]) && m[1].split(' ').every((x, k) => /^[^a-z]/.test(x) || (k > 0 && /^(of|the|a|an|at|in|on|to|for|and|with|by|from|his|her)$/.test(x))); };
  for (let i = t.indexOf(': '); i >= 0; i = t.indexOf(': ', i + 1)) {
    if (more(i)) continue;
    const rest = t.slice(i + 2);
    const lead = rest.match(/^([A-Z][a-z'-]+)\b/)?.[1]?.toLowerCase() ?? '';
    // a deed, a quotation (in a scene), or words in the first person ("I will serve the Republic"), which no news line has
    if ((loose && /^["“]/.test(rest)) || /^(I|I'll|I'm|We|We'll)\s/.test(rest) || (lead && (isVerb(lead) || /^(never|do|don't)$/.test(lead) || /^[a-z]+ly$/.test(lead)))) return [t.slice(0, i), rest];
  }
  let i = t.indexOf(': ');
  while (i > 0 && more(i)) i = t.indexOf(': ', i + 1);
  return loose && i > 0 ? [t.slice(0, i), t.slice(i + 2)] : null;
}

/** words after which "you" is the object ("A Letter to You", "Below You, a Cobbler") */
const YOU_AFTER = /^(?:for|to|with|by|from|of|about|on|at|against|behind|above|below|beside|under|over|in|into|like|without)$/;
const YOU_AUX: Record<string, string> = { Will: 'Would', Can: 'Could', May: 'Might', Must: 'Had to', Are: 'Was', Were: 'Was', Is: 'Was', Have: 'Had', Do: 'Did', Would: 'Would', Could: 'Could', Might: 'Might', Should: 'Should' };
/**
 * A scene's title keeps its words, but speaks of the man, not to him ("The Valerii Poach Your Clients" → "… His Clients",
 * "The Man You Made" → "The Man He Made"). A question is somebody's own words, and stays as it was asked ("How Old Are You?").
 */
export function titleVoice(title: string): string {
  if (/\?["”]?$/.test(title) || !/\byou/i.test(title)) return title;
  const held: string[] = []; // words in quotation marks are somebody's own too
  const w = title.replace(/"[^"]*"|“[^”]*”/g, (m) => { held.push(m); return `\u0001${held.length - 1}\u0001`; })
    .replace(/^You and (.+) Have It Out$/, 'He and $1 Had It Out').replace(/^You Alone Must /, 'He Alone Had to ').split(' ');
  for (let i = 0; i < w.length; i++) {
    const m = w[i].match(/^([Yy]ou(?:r|rs|rself)?)([^A-Za-z]*)$/);
    if (!m) continue;
    const word = (x: string) => (m[1][0] === 'Y' ? x : x.toLowerCase()) + m[2];
    if (m[1].length > 3) { w[i] = word(/self$/i.test(m[1]) ? 'Himself' : 'His'); continue; }
    const adverb = /^(?:Still|Always|Never|Alone|Once|Also|Only|Just)$/.test(w[i + 1] ?? ''), vi = i + (adverb ? 2 : 1);
    const next = m[2] ? '' : (w[vi] ?? '').match(/^[A-Za-z]+/)?.[0] ?? '', lv = next.toLowerCase();
    const prev = (w[i - 1] ?? '').toLowerCase().replace(/[^a-z]/g, '');
    const object = YOU_AFTER.test(prev) || (i > 0 && !m[2].length && isThird(prev)) || /^(?:made|asked|gave|told|has|let)$/.test(prev);
    if (next && !object && (YOU_AUX[next] || isVerb(lv) || isPast(lv))) {
      w[i] = word('He');
      w[vi] = w[vi].replace(next, YOU_AUX[next] ?? (isVerb(lv) && !isPast(lv) ? capFirst(pastOf(lv)) : next));
    } else w[i] = word(i ? 'Him' : 'He');
  }
  return w.join(' ').replace(/\u0001(\d+)\u0001/g, (_m, k) => held[Number(k)]);
}

/** the title and the choice told together: "Back to Rome: Marcus returned to Rome." ("Whose Army? Marcus …" after a question) */
const scene = (title: string, did: string) => `${title}${/[?!]$/.test(title) ? ' ' : ': '}${did}`;

/**
 * A log line as an annal, told of the man named (the head of the house that year): a scene keeps its title and the
 * choice made, in the past ("Back to Rome: Return to Rome." → "Back to Rome: Marcus returned to Rome."); anything else
 * its first sentence, in the past ("You finish your studies." → "Marcus finished his studies.").
 */
export function annalLine(e: LogEntry, name = 'He'): string {
  let t = e.text.trim().replace(/\bdied(?=(of|in|at|from|by)\b)/g, 'died ');
  t = e.kind === 'event' ? t.split(' — ')[0].trim() : firstSentence(/^(Defeat\.|Victory!|Elected )/i.test(t) ? t.replace(/^(Defeat\. [^.]+\.|Victory! The tribes[^.]+\.).*$/i, '$1') : t);
  t = plain(t);
  // a long notice is cut where it draws breath
  if (t.length > 170) t = t.replace(/^(.{50,170})[;:] .*$/, '$1');
  if (t.length > 220) t = t.slice(0, 217).replace(/\s+\S*$/, '') + '…';
  const who = new Who(name);
  const parts = / (?:is|are|was|were) [a-z]+$/.test(t.split(': ')[0]) ? null : splitScene(t, e.kind === 'event'); // ("Apollonius is freed: until this morning he was a slave" has no title)
  if (parts) {
    // the title is the scene's own words; the choice speaks of him
    const [title, label] = parts;
    t = scene(capFirst(titleVoice(title.replace(/^[A-Z]{3,}$/, (m) => capFirst(m.toLowerCase())))), choiceVoice(label, name, who));
  } else t = pastVoice(t, name, who);
  if (greatDay(e.text)) for (const [re, to] of DAY_PAST) t = t.replace(re, to);
  return endStop(capFirst(t));
}
/** The days of history as the chronicle has them: the verbs that the rule for the past (engine/annalVoice.ts) leaves or spoils there (R837). */
const DAY_PAST: [RegExp, string][] = [[/\bwould not spoke to/, 'would not speak to'], [/\bscythed chariots carve/, 'scythed chariots carved'], [/\bengines batter /, 'engines battered '], [/\band his army runs/, 'and his army ran'], [/\bThe legions grumble in/, 'The legions grumbled in'], [/\band they march again/, 'and they marched again'], [/\btold them they bleed/, 'told them that they bled'], [/\barchers shoot at/, 'archers shot at'], [/\bthe Nervii catch the/, 'the Nervii caught the'], [/\btrap closes on/, 'trap closed on'], [/\barmy of ([^,]+) wades/, 'army of $1 waded'], [/\bHannibal ambushes the/, 'Hannibal ambushed the'], [/\bRome ever raised survives/, 'Rome ever raised survived'], [/\binvasion of Africa stalls/, 'invasion of Africa stalled'], [/\bbefore the town rises/, 'before the town rose'], [/\bor lays down his arms/, 'or laid down his arms'], [/\bThe gladiators climb down/, 'The gladiators climbed down'], [/\band fall on the praetor's/, "and fell on the praetor's"], [/\band the army fears its/, 'and the army feared its'], [/\bbefore the next one arrives/, 'before the next one arrived'], [/\band the Danube floods and swept/, 'and the Danube flooded and swept'], [/\bmountains swallow the/, 'mountains swallowed the'], [/\bdown the Tigris stalls/, 'down the Tigris stalled'], [/\bof the diaspora revolt from/, 'of the diaspora revolted from'], [/\bthe legions follow the Goths/, 'the legions followed the Goths'], [/\bof Mysia still hold against/, 'of Mysia still held against']];

/** an office taken, as the house chronicle notes it ("M. Valerius Consul.") */
const OFFICE_TAKEN = new RegExp(`^((?:[A-Z][a-z]{0,3}\\.|M'\\.) [A-Z][a-z]+(?: [A-Z][a-z]+)*) (${Object.values(OFFICES).map((o) => o.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\.$`);

/** the year's milestones from the house chronicle ("63 BC: Marcus was elected consul." → "Marcus was elected consul.") */
function milestones(s: GameState, year: number): string[] {
  const pre = `${yearLabel(year)}: `;
  return s.player.houseHistory.filter((h) => h.startsWith(pre)).map((h) => {
    let t = h.slice(pre.length);
    t = t.replace(OFFICE_TAKEN, '$1 took office as $2.').replace(/^(\S+) (away |in exile|in the ranks|a boy )/, '$1 was $2');
    t = t.replace(/^death of (.+?), (.+), aged (\d+)\.$/, '$1, $2, died aged $3.');
    return capFirst(t);
  });
}

/** is this line about the house (you, your people, your name) or only the world's news? */
function aboutHouse(s: GameState, e: LogEntry): boolean {
  if (e.kind === 'family' || (e.kind === 'event' && splitScene(e.text, true))) return true;
  if (/\b(you|your|yours|yourself)\b/i.test(e.text)) return true;
  const fam = s.families[s.playerFamilyId];
  return !!fam && new RegExp(`\\b${fam.nomen}\\b`).test(e.text);
}

/** words that do not tell one piece of news from another */
const STOP = new Set(['your', 'yours', 'with', 'from', 'that', 'this', 'their', 'there', 'were', 'have', 'been', 'into', 'brother', 'sister', 'father', 'son', 'made', 'named', 'elected', 'appointed', 'took', 'office', 'became', 'chose', 'said', 'when', 'what']);
/** a line's telling words, with the head of the house's names made one ("Marcus", "M. Valerius" → "head") */
function wordsOf(t: string, head: string[]): Set<string> {
  let x = t;
  for (const n of head) if (n) x = x.split(n).join(' headofhouse ');
  return new Set(x.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 4 && !STOP.has(w)));
}
/** two lines that tell the same thing ("Sex. Tullius was elected Praetor." and "Sex. Tullius, Marcus' brother, was elected Praetor.") */
function sameNews(a: Set<string>, b: Set<string>): boolean {
  if (!a.size || !b.size) return false;
  let both = 0;
  for (const w of a) if (b.has(w)) both++;
  return both / (a.size + b.size - both) >= 0.6;
}

/** the side that he took in a great matter is a line of its own; the choice that says it again is not another ("Cheered Varro when he promised …", "Eight Legions: Marcus cheered Varro when he spoke.") (R828) */
function saysAgain(line: string, sides: string[], head: string[]): boolean {
  const stems = (t: string) => new Set([...wordsOf(t, head)].filter((w) => w !== 'headofhouse').map((w) => w.slice(0, 4))), a = stems(line.replace(/^.*?: /, ''));
  return a.size > 1 && sides.some((x) => { const b = stems(x), both = [...a].filter((w) => b.has(w)).length; return both > 1 && both / Math.min(a.size, b.size) >= 0.6; });
}

/** a kinsman's death in the log: "Valeria Tertia has died of a fever.", "Valeria dies giving birth to a son, …" */
const KIN_DIES = /^(.+?) (has died\b|dies giving birth)/;

/** who the annals speak of at each of the year's log lines: the head of the house, and the dead head before his heir */
function voices(s: GameState, year: number): { at: (i: number) => string; names: string[]; died?: { i: number; name: string; cause: string } } {
  const pc = s.people[s.playerId];
  const now = pc?.praenomen ?? 'He';
  const names = pc ? [shortName(pc), `${pc.praenomen} ${pc.nomen}`, pc.praenomen] : [];
  let died: { i: number; name: string; cause: string } | undefined;
  s.log.forEach((e, i) => {
    if (e.year !== year || e.kind !== 'bad') return;
    const m = e.text.match(HEAD_DIES);
    if (m) died = { i, name: m[1], cause: m[2] };
  });
  if (!died) return { at: () => now, names };
  const dead = died.name.split(' ')[0];
  const deadAbbr = PRAENOMEN_ABBR[dead] ?? dead;
  const rest = died.name.split(' ').slice(1).join(' ');
  names.push(died.name, `${deadAbbr} ${rest}`, dead);
  const at = died.i;
  return { at: (i) => (i < at ? dead : now), names, died };
}

/** What a grandson asks for first: who was born, who died, who was married; where he stood on the great days; what he won and what
 *  it cost him. And what he does not ask for: suits, slanders, the houses that did not like us, the repairs. */
const WANTED = /\b(born|dies|died|married|divorced?|adopted?|wounds?|wounded|captive|prisoner|exile|exiled|triumph|ovation|crown|consul|censor|emperor|Princeps|dictator|proscri\w+|you were there|You were on the staff|stood in the line|freed|citizen)\b/;
const PASSED_OVER = /^You (lay charges|win the civil suit|win your prosecution|join the staff|finish your studies)|prosecution of|set themselves against you|civil suit|^A grateful client|^Disaster strikes your|^Your reputation as|have begun to speak of you|has begun to speak of you|^You served .+ in a good year|chooses exile rather|^You are home from|^Peace: |^News from Rome/;
const wanted = (t: string): number => (PASSED_OVER.test(t) ? -2 : WANTED.test(t) ? 2 : 0);
/** a line's own sort, without its names and its numbers: a scene by its title */
const sortOf = (t: string): string => { const i = t.indexOf(': '); return (i > 0 && i < 60 ? t.slice(0, i) : t).replace(/\b(?:[A-Z][a-z']*\.? )*[A-Z][a-z']*'?\b/g, (m, at: number) => (at ? 'N' : m)).replace(/\d[\d,.]*/g, '0'); };
/** how long the annals remember that they have told a thing of that sort */
const AGAIN = 12;

type Item = { t: string; i: number; w: number; home: boolean; scene: boolean };

export function digestYear(s: GameState, year: number): string[] {
  const v = voices(s, year);
  const before = (s.annals ?? []).filter((a) => a.year < year && a.year >= year - AGAIN);
  const old = new Set(before.flatMap((a) => a.lines.map(sortOf)));
  const lastYear = before.filter((a) => a.year >= year - 2).flatMap((a) => a.lines).join(' ');
  const all = milestones(s, year);
  // coming home from a year's service, and taking up a small office the tribes gave him last year, are in the line before
  const told0 = all.filter((l) => { const o = l.match(/ took office as (Military Tribune|Quaestor|Aedile)\.$/)?.[1]; return !/ returned from (service|governing)/.test(l) && !(o && lastYear.includes(`elected ${o}`)); });
  const out = told0.slice(0, ANNAL_LINES);
  // the head of the house's death: the chronicle's line, with the cause from the log, and the heir's first act joined on
  const deathAt = v.died ? out.findIndex((l) => l.startsWith(`${v.died!.name}, `) && / died aged \d+\.$/.test(l)) : -1;
  if (deathAt >= 0) out[deathAt] = out[deathAt].replace(/ died aged (\d+)\.$/, ` ${diesHow(v.died!.cause, true)}, aged $1.`);
  const told: Set<string>[] = out.map((t) => wordsOf(t, v.names));
  const seenBefore = (t: string) => { const w = wordsOf(t, v.names); if (told.some((x) => sameNews(x, w))) return true; told.push(w); return false; };
  const items: Item[] = [];
  const unmourned: Item[] = []; // the kinsmen's deaths, in order, each waiting for its mourning scene
  s.log.forEach((e, i) => {
    const w = WEIGHT[e.kind] ?? 0;
    if (e.year !== year || w <= 0 || NOISE.some((re) => re.test(e.text))) return;
    const name = v.at(i);
    // the head's death is told once: in the chronicle's line when it has one
    if (v.died && i === v.died.i && deathAt >= 0) return;
    const succ = e.kind === 'event' ? e.text.match(/^The Death of (.+?): (.+?)(?: — |$)/) : null;
    if (succ && deathAt >= 0) { out[deathAt] = `${out[deathAt]} ${choiceVoice(succ[2], name)}`; return; }
    // a kinsman's funeral joins his death: "Valeria Tertia died, and was buried quietly, with the family alone."
    const mourn = e.kind === 'event' ? e.text.match(/^Mourning: (.+?)(?: — |$)/) : null;
    const dead = mourn ? unmourned.shift() : undefined;
    if (mourn && dead) {
      dead.t = `${unstop(dead.t)}${funeral(mourn[1], name)}`;
      dead.w += w;
      return;
    }
    const home = aboutHouse(s, e);
    // the world's small things (a wagon's wheel, a farm with a full barn) are not the house's; nor what it has told lately
    const great = greatDay(e.text);
    if (!home && !great && !/^(politics|war)$/.test(e.kind)) return;
    // what a man says from his deathbed is his own, though it is written down after him (R834)
    const line = annalLine(e, v.died && e.text.startsWith('The Deathbed of ') && v.names.some((x) => /[. ]/.test(x) && x.includes(v.died!.name.split(' ')[1]) && e.text.startsWith(`The Deathbed of ${x}`)) ? v.died.name.split(' ')[0] : name);
    // the first words of a fight tell nothing without the rest of it ("The third wagon loses a wheel …")
    if (home && e.kind !== 'family' && e.kind !== 'event' && !new RegExp(`\\b(${name}|he|his|him|himself|house|${s.families[s.playerFamilyId]?.nomen ?? name})\\b`).test(line)) return;
    if (e.kind !== 'family' && home && !WANTED.test(e.text) && old.has(sortOf(line))) return;
    const it: Item = { t: line, i, w: (great ? Math.max(w, 5) : w) + (home ? 2 : 0) + wanted(e.text) + (e.kind === 'event' ? weightOfResult(e) : 0), home, scene: e.kind === 'event' };
    if (e.kind === 'family' && KIN_DIES.test(e.text)) unmourned.push(it);
    items.push(it);
  });
  // a law is told once in its year, by what became of it: what the chronicle has already, else the last that was heard of it (R815)
  const lexOf = (t: string): string | undefined => t.match(/\b[Ll]ex (?:(?:de|in|ad) )?[A-Z]\w+(?: [A-Z]\w+)*/)?.[0].toLowerCase();
  const lexTold = new Set(out.map(lexOf)), lexLast = new Map<string, Item>(); for (const it of items) { const l = lexOf(it.t); if (l) lexLast.set(l, it); }
  const sides = Object.values(s.arcs ?? {}).flatMap((a) => a.stances).filter((x) => x.endsWith(`, ${yearLabel(year)}`)).map((x) => x.slice(0, x.lastIndexOf(',')));
  // a death, a post, a new emperor and an adoption are each told once in the year, in the chronicle's words if it has them (R835)
  const again = (it: Item): boolean => {
    const gone = /^([A-Z][^,:;]*?)(?:, [^,:;]+,)? (?:died|was dead)\b(?!.*(?:buried|funeral))/.exec(it.t)?.[1], post = /\bwas appointed (.+?)(?: \(| in |\.)/.exec(it.t)?.[1], purple = /^(.+?) was emperor now\b/.exec(it.t)?.[1].split(' ').pop();
    return (!!gone && out.some((x) => x.startsWith(`${gone},`) && /\b(?:died|laid in the family tomb)\b/.test(x)))
      || (!!post && out.some((x) => x.includes(` was made ${post}`)))
      || (!!purple && [...out, ...items.map((x) => x.t)].some((x) => /succeeded (?:him|her) as emperor/.test(x) && x.includes(purple)))
      || (/^By the ancient rite of adoption\b/.test(it.t) && out.some((x) => /\badopt/.test(x)));
  };
  const scored = items.filter((it) => { const l = lexOf(it.t); return !again(it) && !(l && (lexTold.has(l) || lexLast.get(l) !== it)) && !(it.scene && saysAgain(it.t, sides, v.names)) && !seenBefore(it.t); });
  const room = ANNAL_LINES - out.length;
  if (room > 0) {
    // the weightiest lines (the house before the world, and no more than two of the world's), then told in the order they happened
    const ranked = [...scored].sort((a, b) => b.w - a.w || a.i - b.i);
    const best: typeof ranked = [];
    let world = 0, scenes = 0;
    for (const r of ranked) {
      if (best.length >= room) break;
      if (!r.home && world >= WORLD_LINES) continue;
      if (r.scene && (scenes >= SCENE_LINES || best.some((b) => b.scene && sortOf(b.t) === sortOf(r.t)))) continue;
      if (!r.home) world++;
      if (r.scene) scenes++;
      best.push(r);
    }
    // a thin year is filled up to three lines with whatever else there was
    for (const r of ranked) {
      if (out.length + best.length >= 3) break;
      if (!best.includes(r) && !best.some((b) => sortOf(b.t) === sortOf(r.t))) best.push(r);
    }
    // a freedman's first line stands before all he did as a free man (engine/newgame.ts), and not after the year's milestones
    const first = best.filter((b) => /^.+ is freed: until this morning /.test(s.log[b.i].text));
    out.unshift(...first.map((b) => b.t));
    out.push(...best.filter((b) => !first.includes(b)).sort((a, b) => a.i - b.i).map((b) => b.t));
  }
  for (const l of all) if (out.length < 3 && !out.includes(l) && !told0.includes(l)) out.push(l);
  return out;
}

/** how a kinsman was buried, joined to his death ("…, and was buried quietly, with the family alone.") */
function funeral(label: string, name: string): string {
  const l = label.trim();
  if (/^Quietly, with the family alone\.?$/.test(l)) return ', and was buried quietly, with the family alone.';
  const proc = l.match(/^A funeral procession (.+?), and a eulogy from the Rostra\.?$/);
  if (proc) return `; the funeral procession went ${proc[1]}, and ${name} spoke the eulogy from the Rostra.`;
  return `; ${choiceVoice(l, name)}`;
}

/** the ordinals of the indictions, the late empire's fifteen-year tax cycles */
const ORDINAL = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth'];
/** the year's heading, kept as its first line */
const HEADING = /^In (the consulship of .+|a year without consuls)(, in the \w+ indiction)?\.$/;

/** the line of the log that names a year after its consuls: in January, or before 153 BC on the Ides of March (engine/turn.ts) */
const YEAR_NAMED = /^(?:A new year begins|The Ides of March, and new consuls\. The year is named): /;
/** the consuls who gave the year its name: the pair who took office in January (the log's first line of the year), or, for a
 * year begun before the game, this year's magistrates or the men who held the office. A consul who died or was replaced in
 * the year does not lose it its name: 216 BC is the year of Paullus and Varro, though Paullus fell at Cannae. */
function consulNames(s: GameState, year: number, held?: Map<number, string[]>): string[] | null {
  const jan = s.log.find((e) => e.year === year && YEAR_NAMED.test(e.text));
  const first = jan ? undefined : s.log.find((e) => e.year === year && /^The year bears the names of its consuls, /.test(e.text))?.text.match(/^The year bears the names of its consuls, (.+) and (.+)\.$/); // the year in which the game began (engine/newgame.ts)
  if (first) return [first[1], first[2]];
  const what = jan?.text.match(/^(?:A new year begins|The Ides of March, and new consuls\. The year is named): [^,]+, (.+)\.$/)?.[1];
  if (!what && year === s.year) return eponyms(s, year) ?? (s.magistrates.consul ?? []).filter((id) => s.people[id]).slice(0, 2).map((id) => shortName(s.people[id]));
  const book = held ?? consulsHeld(s);
  const late = lateConsuls(s, year); // the year opened with none, and they came in its course (engine/consulesSeri.ts)
  if (late.length) return late;
  if (what === 'with no consuls' || (what && what === AFTER_CONSULS[year])) return [];
  const of = what?.match(/^the consulship of (.+)$/);
  // a year that opened with one consul (his colleague elected died before January) is named for the man who filled the chair too
  const colleague = (one: string): string[] => { const rest = (book.get(year) ?? []).filter((n) => n !== one); return rest.length === 1 ? rest : []; };
  if (of) { const pair = of[1].split(' and '); if (pair.length === 1 && year >= 284 && FASTI[year]?.length === 1) return pair; return pair.length > 1 ? pair : [...pair, ...colleague(pair[0])]; }
  const yours = what?.match(/^your consulship(?:, with (.+))?$/);
  if (yours) {
    const pc = s.people[s.playerId];
    const me = (book.get(year) ?? []).find((n) => n !== yours[1]) ?? (pc ? shortName(pc) : 'the head of the house');
    return yours[1] ? [me, yours[1]] : [me, ...colleague(me)];
  }
  // from the men who held it: only if no more than two did (a career backdated at the start may claim a year already taken)
  const names = book.get(year);
  return names?.length && names.length <= 2 ? names : null;
}
/** every consulship the people still remembered held, by year */
function consulsHeld(s: GameState): Map<number, string[]> {
  const m = new Map<number, string[]>();
  for (const p of Object.values(s.people)) for (const o of p.offices) if (o.office === 'consul') m.set(o.year, [...(m.get(o.year) ?? []), shortName(p)]);
  return m;
}

/** "In the consulship of M. Tullius Cicero and C. Antonius Hybrida." (with the indiction in the late empire), or '' if unknown */
export function consulsLine(s: GameState, year: number, held?: Map<number, string[]>): string {
  const names = consulNames(s, year, held);
  if (!names) return '';
  const ind = indiction({ year, month: 0 });
  const when = ind ? `, in the ${ORDINAL[ind]} indiction` : '';
  return names.length ? `In the consulship of ${names.join(' and ')}${when}.` : `In a year without consuls${when}.`;
}

/** write the closing year into the annals (turn.ts calls this just before the calendar turns) */
export function annalsYearly(s: GameState): void {
  const lines = digestYear(s, s.year);
  if (!lines.length) return;
  const pc = s.people[s.playerId];
  const head = consulsLine(s, s.year);
  s.annals ??= [];
  s.annals = s.annals.filter((a) => a.year !== s.year);
  s.annals.push({ year: s.year, who: pc ? shortName(pc) : '', age: pc ? age(s, pc) : 0, lines: head ? [head, ...lines] : lines });
  if (s.annals.length > ANNAL_YEARS) s.annals.splice(0, s.annals.length - ANNAL_YEARS);
}

/** an old save's annals, from what its log still holds (every year but the one in progress) */
export function seedAnnals(s: GameState): AnnalYear[] {
  const years = [...new Set(s.log.map((e) => e.year))].filter((y) => y !== s.year).sort((a, b) => a - b);
  const pc = s.people[s.playerId];
  const held = consulsHeld(s);
  return years
    .map((y) => {
      const lines = digestYear(s, y);
      const head = lines.length ? consulsLine(s, y, held) : '';
      return { year: y, who: pc ? shortName(pc) : '', age: pc ? age(s, pc) - (s.year - y) + (s.year > 0 && y < 0 ? 1 : 0) : 0, lines: head ? [head, ...lines] : lines };
    })
    .filter((a) => a.lines.length);
}

/** a year of the annals as the page shows it: its heading apart from its lines */
export type AnnalView = AnnalYear & { consuls: string; open?: boolean };

/** the full first name behind a short one ("M. Valerius" → "Marcus"), for annals written before they spoke of him by name */
export function praenomenOf(who: string): string {
  const abbr = who.split(' ')[0];
  return Object.entries(PRAENOMEN_ABBR).find(([, a]) => a === abbr)?.[0] ?? (abbr.endsWith('.') ? 'He' : abbr || 'He');
}

/**
 * A year written before the annals had headings and spoke of him, told again in the annalist's voice, each death once:
 * the chronicle's line takes the cause and the heir's first act, a kinsman's death takes his funeral. (A scene is split
 * from its title only where the choice reads as a deed: "Back to Rome: Return to Rome.")
 */
function retell(a: AnnalYear): string[] {
  const now = praenomenOf(a.who);
  const at = a.lines.findIndex((l) => HEAD_DIES.test(l));
  const died = at >= 0 ? a.lines[at].match(HEAD_DIES) : null;
  const dead = died ? died[1].split(' ')[0] : now;
  const out: string[] = [];
  let death = -1; // where the head's death is told
  const unmourned: number[] = []; // the kinsmen's deaths, waiting for their mourning
  a.lines.forEach((l, i) => {
    const name = died && i < at ? dead : now;
    const chron = l.match(/^Death of (.+?), (.+), aged (\d+)\.$/);
    if (chron) { death = out.push(`${chron[1]}, ${chron[2]}, ${died?.[1] === chron[1] ? `${diesHow(died[2], true)}, ` : 'died '}aged ${chron[3]}.`) - 1; return; }
    if (died && i === at && death >= 0) return;
    const succ = l.match(/^The Death of (.+?): (.+)$/);
    if (succ && death >= 0) { out[death] = `${out[death]} ${choiceVoice(succ[2], name)}`; return; }
    const mourn = l.match(/^Mourning: (.+)$/);
    const k = mourn ? unmourned.shift() : undefined;
    if (mourn && k !== undefined) { out[k] = `${unstop(out[k])}${funeral(mourn[1], name)}`; return; }
    if (KIN_DIES.test(l)) unmourned.push(out.length);
    out.push(annalLine({ year: a.year, month: 0, kind: 'info', text: l.replace(OFFICE_TAKEN, '$1 took office as $2.') }, name));
  });
  return out;
}

/** the annals as the page shows them: every closed year, then the year so far */
export function annalsForView(s: GameState): AnnalView[] {
  const pc = s.people[s.playerId];
  let held: Map<number, string[]> | undefined;
  const book = () => (held ??= consulsHeld(s));
  const done: AnnalView[] = (s.annals ?? []).filter((a) => a.year !== s.year).map((a) => {
    if (HEADING.test(a.lines[0] ?? '')) return { ...a, consuls: a.lines[0], lines: a.lines.slice(1) };
    return { ...a, lines: retell(a), consuls: consulsLine(s, a.year, book()) };
  });
  const now = digestYear(s, s.year);
  return now.length ? [...done, { year: s.year, who: pc ? shortName(pc) : '', age: pc ? age(s, pc) : 0, lines: now, consuls: consulsLine(s, s.year), open: true }] : done;
}
