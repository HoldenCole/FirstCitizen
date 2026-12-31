// The tongues a Roman speaks (Round 472). Latin is his own. Greek comes with the grammaticus and the rhetors, as it came
// to every schooled Roman (Suetonius, On Grammarians 1: the first teachers taught in both tongues; Quintilian 1.1.12–14
// would have a boy begin with Greek), and a course at Athens or Rhodes makes it fluent (Cicero, Brutus 310, 315–316: he
// declaimed in Greek more often than in Latin, then studied at Athens and Rhodes). A people's own tongue comes from years
// lived among them: in a command, on a governor's staff, in Caesar's post, in the ranks, in exile, at a court that took
// him in, as a prisoner, for a season abroad or on an embassy (Ovid at Tomis learned to speak Getic and Sarmatian, and
// wrote a little book in Getic: Ex Ponto 3.2.40, 4.13.19–20). And a tongue is drunk in from those one lives with
// (Quintilian 1.1.12–13): one of a people under his roof for years (a boy taken in, a prince raised in the house, a
// hostage, a guest) gives him a working tongue, never more. The scenes read it: an audience abroad without an
// interpreter (engine/abroad.ts), the market on the border (engine/vicinus.ts), envoys answered in their own tongue
// (engine/foreign.ts), a friend's letter in his own tongue (engine/amiciExteri.ts), a letter taken on the road
// (engine/interpres.ts). Pure: no scenes here (engine/family.ts and engine/education.ts import it), and no dice.
import type { Exterus, GameState, Tongue } from './types';
import { POWER_DEFS } from '../data/powers';
import { PROVINCES, provinceNameIn } from '../data/world';
import { COURSES, type CourseDef } from '../data/schools';
import { EXILE_SEATS, exileAt, exileSeat } from './exsiliumState';
import { exteriOf } from './exteri';
import { lifeOf } from './iterVitae';
import { log } from './util';
import { studyingAt } from './place';

/** Months among a people that give his tongue: a working tongue (enough to bargain, give an order and follow what is
 *  said in front of him), then a fluent one. */
export const TONGUE_AMONG = { working: 30, fluent: 72 } as const;
/** Months at home with one of a people living under his roof that give a working tongue (never fluency); one who came
 *  younger than minAge learned Latin in the house instead of teaching his own. */
export const TONGUE_HOUSE = { months: 36, minAge: 8 } as const;
/** What speaking a people's tongue is worth at an audience abroad, by level (none, working, fluent, his own): added to
 *  the odds of a plain case and of flattery, with no interpreter between him and the king (engine/abroad.ts). */
export const TONGUE_EDGE = [0, 0.05, 0.1, 0.1] as const;
/** An envoy in Rome, or a king's man at his door, answered in his own tongue: his court's regard for you, on top of what
 *  the scene gives (engine/foreign.ts). */
export const TONGUE_REGARD = 3;
/** The open market on the border (engine/vicinus.ts): the chance that raiders come in with the traders falls by this
 *  when the governor hears for himself who is who. */
export const TONGUE_MARKET = 0.1;

/** The tongues the game knows, in the order the character sheet lists them. */
export const TONGUES: Record<string, { name: string; later?: [number, string] }> = {
  latin: { name: 'Latin' },
  greek: { name: 'Greek' },
  // Hiempsal's Punic books (Sallust, Jugurtha 17.7); a Roman of Africa who spoke nothing else (Apuleius, Apology 98)
  punic: { name: 'Punic' },
  // Ariovistus spoke Gaulish from long use, and Caesar sent him a man who knew it (Caesar, Gallic War 1.47.4); the
  // Britons' tongue differs little from the Gauls' (Tacitus, Agricola 11.3), the Galatians' is nearly the Treveri's
  // (Jerome, Commentary on Galatians 2.3)
  celtic: { name: 'Celtic' },
  // the Turdetani of Baetica have their own letters and laws in verse (Strabo 3.1.6), but by Augustus' day had forgotten
  // their tongue (Strabo 3.2.15); a peasant of Termes still answered his torturers in it in AD 25 (Tacitus, Annals 4.45)
  iberian: { name: 'Iberian' },
  // Josephus wrote his war first in his fathers' tongue, for the peoples of the interior (Jewish War 1.3), and called to
  // the defenders of Jerusalem in it (Jewish War 5.360–361)
  aramaic: { name: 'Aramaic' },
  // the Arsacids' Parthian, then from AD 224 the Persian of the Sasanian kings (Herodian 6.2)
  persian: { name: 'Parthian', later: [224, 'Persian'] },
  // Arminius and his brother quarrelled across the Weser in their own tongue, the brother mixing in Latin words (Tacitus,
  // Annals 2.10); a tongue was how Tacitus told a German from a Gaul (Germania 43.1)
  germanic: { name: 'Germanic' },
  // the Dacians speak the same tongue as the Getae (Strabo 7.3.13); Ovid learned it (Ex Ponto 4.13.19–20)
  thracian: { name: 'Thracian' },
};
/** "working", "fluent": the level as the sheet writes it. */
export const LEVEL_WORD = ['picking it up', 'working', 'fluent', 'his own'] as const;

/** Each power's tongue. A city or league that is not listed is Greek (the rule for the Greek states). */
export const POWER_TONGUE: Record<string, string> = {
  // the kingdoms of Alexander's heirs and the Greek cities and leagues; Cleopatra was the first of her house to learn
  // Egyptian (Plutarch, Antony 27.3–4); Massilia spoke Greek, Latin and Gaulish (Varro in Isidore, Etymologies 15.1.63)
  macedon: 'greek', pergamon: 'greek', seleucids: 'greek', ptolemies: 'greek', pontus: 'greek', bithynia: 'greek',
  cappadocia: 'greek', commagene: 'greek', bosporus: 'greek', cretans: 'greek', massilia: 'greek', syracuse: 'greek',
  aetolians: 'greek', achaeans: 'greek', rhodes: 'greek', epirus: 'greek', athens: 'greek', sparta: 'greek',
  boeotians: 'greek', lycia: 'greek',
  carthage: 'punic', numidia: 'punic', mauri: 'punic',
  gauls: 'celtic', britons: 'celtic', caledonians: 'celtic', celts: 'celtic', galatians: 'celtic',
  iberians: 'iberian',
  // Petra's and Palmyra's inscriptions are Aramaic, beside the Greek; Edessa's kings wrote Syriac
  judaea: 'aramaic', nabataeans: 'aramaic', palmyra: 'aramaic', osrhoene: 'aramaic',
  // Armenia's court under Parthian kings of its own (Tiridates, Nero's guest: Dio 63.1–6)
  parthia: 'persian', persia: 'persian', armenia: 'persian',
  germans: 'germanic', goths: 'germanic',
  thracians: 'thracian', dacians: 'thracian', getae: 'thracian',
};
/** Each province's tongues while its people still speak them. Pannonia's men knew Latin (Velleius 2.110.5); Cisalpine
 *  Gaul is Latin with its citizenship (49 BC); the last writing in Iberian is of the first century, and after it Tarraconensis
 *  speaks Latin (R545d); Baetica had forgotten its own tongue by Augustus' day (Strabo 3.2.15). */
export const PROVINCE_TONGUES: Record<string, { t: string[]; until?: number }> = {
  // Cicero was blamed for speaking Greek in the senate of Syracuse (Verrines 2.4.147)
  sicilia: { t: ['greek'] }, macedonia: { t: ['greek'] }, asia: { t: ['greek'] }, cilicia: { t: ['greek'] }, aegyptus: { t: ['greek'] },
  syria: { t: ['greek', 'aramaic'] },
  sardinia: { t: ['punic'] }, africa: { t: ['punic'] },
  // a Spaniard or a Carthaginian in the Senate would need an interpreter (Cicero, On Divination 2.131)
  hispania_citerior: { t: ['iberian'], until: 100 }, hispania_ulterior: { t: ['iberian'], until: -27 },
  gallia_cisalpina: { t: ['celtic'], until: -49 }, gallia_transalpina: { t: ['celtic'] }, britannia: { t: ['celtic'] },
  // Ovid's Tomis (Tristia 5.12.58)
  dacia: { t: ['thracian'] }, moesia: { t: ['thracian'] },
};
/** Greek towns a journey may name by itself (a season, a course, an exile's seat). */
const GREEK_TOWNS = new Set([...EXILE_SEATS.filter((x) => x.island !== 'tyrrhenian').map((x) => x.name.toLowerCase()),
  'athens', 'rhodes', 'alexandria', 'delphi', 'troy', 'ilium', 'pergamum', 'ephesus', 'antioch', 'corinth', 'syracuse', 'neapolis', 'tarentum', 'byzantium', 'aegium']);
/** Captors whose own power does not say their tongue (engine/captivitas.ts CAPTORS). */
const CAPT_TONGUE: Record<string, string> = { cimbri: 'germanic', batavi: 'germanic', servile: 'greek', aristonicus: 'greek', hannibal: 'punic' };
/** The places of a season abroad (engine/abroad.ts abroad_season). */
const SEASON_TOWN: Record<string, string> = { alexandria: 'Alexandria', athens: 'Athens', rhodes: 'Rhodes', delphi: 'Delphi', troy: 'Troy' };

const one = (t: string | undefined): string[] => (t ? [t] : []);
const peopleOf = (id: string): string => POWER_DEFS[id]?.people ?? 'strangers';
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const NUMS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

/** "Greek"; the Arsacids' tongue is Parthian, the Sasanians' Persian. */
export function tongueName(t: string, year: number): string {
  const d = TONGUES[t];
  if (!d) return t;
  return d.later && year >= d.later[0] ? d.later[1] : d.name;
}
/** The tongue a power's people speak (undefined: none the game knows, or Latin). */
export function tongueOf(power: string): string | undefined {
  const t = POWER_TONGUE[power];
  if (t) return t;
  const d = POWER_DEFS[power];
  return d && (d.kind === 'city' || d.kind === 'league') ? 'greek' : undefined;
}
/** The tongues a province's people speak in a year. */
export function provinceTongues(id: string, year: number): string[] {
  const p = PROVINCE_TONGUES[id];
  return p && (p.until === undefined || year < p.until) ? [...p.t] : [];
}
/** The tongues of a journey's place: a province id, a power id, or a town's name. */
export function placeTongues(place: string, year: number): string[] {
  if (PROVINCES[place]) return provinceTongues(place, year);
  if (POWER_DEFS[place]) return one(tongueOf(place));
  return GREEK_TOWNS.has(place.toLowerCase()) ? ['greek'] : [];
}
/** "two and a half years", "a year and a half", "six years". */
export function spanWords(m: number): string {
  const y = Math.floor(m / 12), half = m % 12 >= 6;
  if (y === 0) return half ? 'half a year' : `${m} month${m === 1 ? '' : 's'}`;
  if (y === 1) return half ? 'a year and a half' : 'a year';
  return `${y < NUMS.length ? NUMS[y] : y}${half ? ' and a half' : ''} years`;
}

// —— what he speaks ——
/** His level in a tongue: 0 none (or still picking it up), 1 working, 2 fluent, 3 his own. Latin is his own on an old
 *  record that has none. */
export const tongueLevel = (s: GameState, t: string | undefined): number => (!t ? 0 : s.player.tongues?.[t]?.level ?? (t === 'latin' ? 3 : 0));
/** Does he speak it, at least at this level (1: working)? */
export const speaks = (s: GameState, t: string | undefined, level = 1): boolean => !!t && tongueLevel(s, t) >= level;
/** His level in a power's tongue (0 when its tongue is none the game knows). */
export const levelWith = (s: GameState, power: string): number => tongueLevel(s, tongueOf(power));
/** What his tongue is worth on a check at an audience with this power (TONGUE_EDGE). */
export const tongueEdge = (s: GameState, power: string): number => TONGUE_EDGE[Math.min(3, levelWith(s, power))];
/** "; you speak Punic: +10%" for a hint, or ''. */
export function edgeNote(s: GameState, power: string): string {
  const e = tongueEdge(s, power);
  return e ? `; you speak ${tongueName(tongueOf(power)!, s.year)}: +${Math.round(e * 100)}%` : '';
}
/** Regard gained by answering this power's men in their own tongue (TONGUE_REGARD), or 0. */
export const tongueRegard = (s: GameState, power: string): number => (levelWith(s, power) >= 1 ? TONGUE_REGARD : 0);
/** " (you answer them in Punic: +3)" for a hint, or ''. */
export function regardNote(s: GameState, power: string): string {
  return tongueRegard(s, power) ? ` (you answer them in ${tongueName(tongueOf(power)!, s.year)}: +${TONGUE_REGARD})` : '';
}

// —— how he comes by them ——
/** Greek as his schooling gives it: working from the grammaticus or the rhetors, fluent from a course abroad. */
function greekBy(diplomas: string[]): Tongue | undefined {
  const abroad = diplomas.map((d) => COURSES[d]).find((c) => !!c?.abroad);
  if (abroad) return { level: 2, how: abroadHow(abroad) };
  const g = diplomas.includes('grammar'), r = diplomas.includes('rhetoric');
  if (!g && !r) return undefined;
  return { level: 1, how: g && r ? 'from the grammaticus and the rhetors' : g ? 'from the grammaticus' : 'from the rhetors' };
}
const abroadHow = (c: CourseDef): string => (c.abroad === 'Rhodes' ? 'from the masters of Rhodes' : `from the schools of ${c.abroad}`);

/** A new head of the house's tongues: Latin his own, the Greek his schooling gave him, and for a provincial his mother's
 *  tongue (his province's), with the Latin he learned among its Romans. An heir starts here too: his father's tongues
 *  died with him (engine/family.ts). */
export function newTongues(s: GameState, origin?: string): Record<string, Tongue> {
  const born = s.people[s.playerId]?.birthYear ?? s.year;
  const out: Record<string, Tongue> = { latin: { level: 3, how: 'your own tongue', since: born } };
  const g = greekBy(s.player.diplomas ?? []);
  if (g) out.greek = { ...g, since: s.year };
  const home = origin ? provinceTongues(origin, s.year)[0] : undefined;
  if (home) {
    out[home] = { level: 3, how: 'your mother\'s tongue', since: born };
    out.latin = { level: 2, how: 'learned among the Romans of your province', since: born };
  }
  return out;
}

/** A Roman child of a Greek city had two mother tongues (R870); one of Africa or Gaul had words of his nurse's. */
export function townTongue(s: GameState, town: { prov: string; name: string; kind: string }): void {
  const t = town.name === 'Tarentum' ? 'greek' : town.kind === 'province' ? provinceTongues(town.prov, s.year).find((x) => x === 'greek') ?? provinceTongues(town.prov, s.year)[0] : undefined;
  if (!t || t === 'latin') return;
  const ts = (s.player.tongues ??= {}), level = t === 'greek' ? 3 : 2;
  if ((ts[t]?.level ?? 0) < level) ts[t] = { level, how: `learned as a child at ${town.name}`, since: s.people[s.playerId]?.birthYear ?? s.year };
}

/** He has the tongue at this level now, if that is more than he had: `how` is what the sheet says of it, `line` goes to
 *  the log. Returns whether anything changed. */
export function learn(s: GameState, t: string, level: number, how: string, line?: string): boolean {
  const ts = (s.player.tongues ??= newTongues(s));
  const r = (ts[t] ??= { level: 0, how: '' });
  if (r.level >= level) return false;
  r.level = level;
  r.how = how;
  r.since = s.year;
  delete r.a;
  if (line) log(s, line, 'good');
  return true;
}

/** A course finished (engine/education.ts finish): Greek from the grammaticus and the rhetors, fluent Greek from a
 *  course at Athens or Rhodes. Returns what changed, for the course's result ("Greek: a working tongue"), or ''. */
export function schoolTongue(s: GameState, c: CourseDef): string {
  if (c.abroad) {
    return learn(s, 'greek', 2, abroadHow(c), `${c.abroad === 'Rhodes' ? 'Your months with the masters of Rhodes' : `Your months in the schools of ${c.abroad}`} have made your Greek fluent: you argue in it now, and the Greeks have stopped smiling at your accent.`) ? 'Greek: fluent' : '';
  }
  if (c.id === 'grammar') {
    return learn(s, 'greek', 1, 'from the grammaticus', 'Your grammaticus has taught you Greek along with Latin: you can read Homer and follow a Greek speaker, if he speaks slowly.') ? 'Greek: a working tongue' : '';
  }
  if (c.id !== 'rhetoric') return '';
  const r = s.player.tongues?.greek;
  if (r?.how === 'from the grammaticus') { r.how = 'from the grammaticus and the rhetors'; return ''; }
  return learn(s, 'greek', 1, 'from the rhetors', 'Your rhetors made you declaim in Greek as often as in Latin: you can follow a Greek speaker now, and answer him.') ? 'Greek: a working tongue' : '';
}

/** Where he lives among another people this month, and the tongues spoken there: a prisoner among his captors, a guest
 *  at the court that took him in, his command, staff post, post or legion's province, his place of exile, his embassy,
 *  his season abroad, his course abroad. Undefined at home. */
export interface Among { tongues: string[]; at: string }
export function amongNow(s: GameState): Among | undefined {
  const pc = s.people[s.playerId];
  if (!pc?.alive) return undefined;
  const y = s.year;
  const p = s.player;
  const prov = (id: string): Among => ({ tongues: provinceTongues(id, y), at: `in ${provinceNameIn(id, y)}` });
  if (s.sflags.capt && s.sflags.captId === s.playerId) {
    const j = [...(p.journeys ?? [])].reverse().find((k) => k.what === 'captive');
    // sold on (the captives of Cannae, into Achaea), he lives among his master's people, not his captor's
    const t = s.flags.captSold === undefined ? CAPT_TONGUE[s.sflags.capt] : undefined;
    return { tongues: t ? [t] : j ? placeTongues(j.place, y) : [], at: `as a prisoner of ${s.sflags.captWho || 'the enemy'}` };
  }
  const court = s.sflags.refugeCourt;
  if (court && POWER_DEFS[court]) return { tongues: one(tongueOf(court)), at: `among ${peopleOf(court)}` };
  if (p.command) return prov(p.command.province);
  if (p.staffPost) return prov(p.staffPost.province);
  if (p.aide) return prov(p.aide.province);
  if (p.post?.province) return prov(p.post.province);
  if (p.soldier) return prov(p.soldier.province);
  if (pc.exiled && s.sflags.exsAt) {
    const seat = exileSeat(s);
    const t = seat ? (seat.island === 'tyrrhenian' ? [] : ['greek']) : placeTongues(s.sflags.exsAt.replace(/^town:/, ''), y);
    return { tongues: t, at: `in exile ${exileAt(s) || 'abroad'}` };
  }
  const m = s.sflags.abroadMission;
  if (m && POWER_DEFS[m]) return { tongues: one(tongueOf(m)), at: `on an embassy to ${peopleOf(m)}` };
  const at = s.sflags.seasonAt;
  if (at && s.sflags.seasonWho === s.playerId) {
    if (at.startsWith('court:')) return { tongues: one(tongueOf(at.slice(6))), at: `as a guest among ${peopleOf(at.slice(6))}` };
    return { tongues: SEASON_TOWN[at] ? ['greek'] : [], at: `at ${SEASON_TOWN[at] ?? 'a town abroad'}` };
  }
  // his course abroad only while its city holds him (engine/place.ts, R483): a course held from Rome teaches no Greek
  // of the street
  const c = studyingAt(s);
  if (c?.abroad) return { tongues: ['greek'], at: `at ${c.abroad}` };
  return undefined;
}

/** Those of another people living under his roof whose tongue he can pick up: they came old enough to have their own. */
export function houseSpeakers(s: GameState): Exterus[] {
  return exteriOf(s).filter((x) => x.at === 'house' && !!tongueOf(x.power) && (x.born === undefined || x.since - x.born >= TONGUE_HOUSE.minAge));
}
/** "from Divico, a boy of the Gauls raised in your house". */
function houseHow(x: Exterus): string {
  const ppl = peopleOf(x.power);
  if (x.role === 'boy') return `from ${x.name}, a boy of ${ppl} raised in your house`;
  if (x.role === 'prince') return `from ${x.name}, a prince of ${ppl} raised in your house`;
  if (x.role === 'hostage') return `from ${x.name}, a hostage of ${ppl} kept in your house`;
  return `from ${x.name} of ${ppl}, a guest under your roof`;
}

/** A level reached by months among its speakers: the sheet's line, and the log's. */
function amongLevel(s: GameState, t: string, r: Tongue, lv: number): void {
  const span = spanWords(r.m ?? 0);
  const where = r.x ? `among men who speak it, the last of them ${r.w}` : r.w ?? 'abroad';
  r.how = r.level >= 1 && !r.a ? `${r.how}, and ${span} ${where}` : `from ${span} ${where}`;
  r.level = lv;
  r.since = s.year;
  r.a = 1;
  const n = tongueName(t, s.year);
  log(s, lv >= 2 ? `${cap(span)} ${where}: you speak ${n} as its own people do now, and need no interpreter to hear what they say among themselves.`
    : `${cap(span)} ${where}: you can get by in ${n} now, enough to bargain, give an order and follow what is said in front of you.`, 'good');
}

/** The month's step (engine/turn.ts): a month among another people counts towards their tongue; at home, a month with
 *  one of them under his roof counts towards a working tongue. */
export function linguaeMonthly(s: GameState): void {
  const pc = s.people[s.playerId];
  if (!pc?.alive) return;
  const ts = (s.player.tongues ??= newTongues(s));
  const among = amongNow(s);
  if (among) {
    for (const t of among.tongues) {
      if (t === 'latin') continue;
      const r = (ts[t] ??= { level: 0, how: '' });
      if (r.level >= 3) continue;
      if (r.m && r.w && r.w !== among.at) r.x = 1;
      r.w = among.at;
      r.m = (r.m ?? 0) + 1;
      const lv = r.m >= TONGUE_AMONG.fluent ? 2 : r.m >= TONGUE_AMONG.working ? 1 : 0;
      if (lv > r.level) amongLevel(s, t, r, lv);
    }
    return;
  }
  if (!s.player.inRome) return;
  const seen = new Set<string>();
  for (const x of houseSpeakers(s)) {
    const t = tongueOf(x.power)!;
    if (seen.has(t)) continue;
    seen.add(t);
    const r = (ts[t] ??= { level: 0, how: '' });
    if (r.level >= 1) continue;
    r.h = (r.h ?? 0) + 1;
    if (r.h < TONGUE_HOUSE.months) continue;
    r.level = 1;
    r.how = houseHow(x);
    r.since = s.year;
    log(s, `${cap(spanWords(r.h))} with ${x.name} under your roof: you can get by in ${tongueName(t, s.year)} now, enough to follow what is said at your own table and to answer it.`, 'good');
  }
}

/** An old save's tongues (the v17 step of engine/game.ts migrate): Latin, the Greek his schooling shows, a provincial's
 *  mother tongue, the tongue of each people he lived among by the map of his life (engine/iterVitae.ts lifeOf: a year of
 *  a governorship, a post, the ranks, exile, a court or captivity for each year it lasted, half a year for an embassy, a
 *  season, a journey or a course), and one learned from a speaker three years or more under his roof. */
export function seedTongues(s: GameState): Record<string, Tongue> {
  const provincial = s.sflags.background === 'provincial' && (s.player.generation ?? 1) <= 1;
  const life = lifeOf(s);
  const home = provincial ? life.places.find((p) => p.prov && p.spans.some((x) => x.kind === 'born'))?.prov : undefined;
  const out = newTongues(s, home);
  const LONG = new Set(['governed', 'served', 'refuge', 'exile', 'captive']);
  for (const p of life.places) {
    const ts = (p.prov ? provinceTongues(p.prov, p.first) : p.power ? one(tongueOf(p.power)) : placeTongues(p.name, p.first)).filter((t) => out[t]?.level !== 3);
    if (!ts.length) continue;
    const years = new Set<number>();
    let short = 0;
    for (const sp of p.spans) {
      if (sp.kind === 'born' || sp.kind === 'fought') continue;
      if (sp.to !== undefined && sp.to > sp.from) { for (let yy = sp.from; yy < sp.to; yy++) if (yy !== 0) years.add(yy); }
      else if (!LONG.has(sp.kind)) short++;
      else years.add(sp.from);
    }
    const m = years.size * 12 + short * 6;
    if (!m) continue;
    const at = p.prov ? `in ${p.name}` : p.power ? `among ${peopleOf(p.power)}` : `at ${p.name}`;
    for (const t of ts) {
      const r = (out[t] ??= { level: 0, how: '' });
      if (r.m && r.w && r.w !== at) r.x = 1;
      r.m = (r.m ?? 0) + m;
      r.w = at;
    }
  }
  for (const r of Object.values(out)) {
    if (!r.m || r.level >= 3) continue;
    const lv = r.m >= TONGUE_AMONG.fluent ? 2 : r.m >= TONGUE_AMONG.working ? 1 : 0;
    if (lv <= r.level) continue;
    const span = spanWords(r.m);
    const where = r.x ? `among men who speak it, the last of them ${r.w}` : r.w ?? 'abroad';
    r.how = r.level >= 1 ? `${r.how}, and ${span} ${where}` : `from ${span} ${where}`;
    r.level = lv;
    r.since = s.year;
    r.a = 1;
  }
  for (const x of houseSpeakers(s)) {
    if (s.year - x.since < 3) continue;
    const r = (out[tongueOf(x.power)!] ??= { level: 0, how: '' });
    if (r.level >= 1) continue;
    Object.assign(r, { level: 1, how: houseHow(x), since: s.year });
  }
  return out;
}

// —— the character sheet ——
const order = (t: string): number => { const i = Object.keys(TONGUES).indexOf(t); return i < 0 ? 99 : i; };
/** Each tongue he speaks, best first, with how he came by it: "Latin, your own tongue", "Greek (fluent), from the
 *  schools of Athens", "Punic (working), from two and a half years in Africa". Pure. */
export function tongueLines(s: GameState): string[] {
  const ts = s.player.tongues ?? newTongues(s);
  return Object.entries(ts).filter(([, r]) => r.level >= 1).sort((a, b) => b[1].level - a[1].level || order(a[0]) - order(b[0]))
    .map(([t, r]) => (r.level >= 3 ? `${tongueName(t, s.year)}, ${r.how}` : `${tongueName(t, s.year)} (${LEVEL_WORD[r.level]}), ${r.how}`));
}
/** The tongues he is picking up, with the months still to go: "Punic: 14 months among its speakers, the last in Africa;
 *  30 give a working tongue". Pure. */
export function learningLines(s: GameState): string[] {
  const out: string[] = [];
  for (const [t, r] of Object.entries(s.player.tongues ?? {}).sort((a, b) => order(a[0]) - order(b[0]))) {
    const n = tongueName(t, s.year);
    if (r.m && r.level < 2) out.push(`${n}: ${r.m} month${r.m === 1 ? '' : 's'}${r.level ? ' in all, as of now,' : ''} among its speakers, the last ${r.w ?? 'abroad'}; ${r.level < 1 ? TONGUE_AMONG.working : TONGUE_AMONG.fluent} give a ${r.level < 1 ? 'working' : 'fluent'} tongue`);
    else if (r.h && r.level < 1) out.push(`${n}: ${r.h} month${r.h === 1 ? '' : 's'} with one of its speakers under your roof; ${TONGUE_HOUSE.months} give a working tongue`);
  }
  return out;
}
/** The rules in one line, for the sheet. */
export function tongueRule(): string {
  return `${cap(spanWords(TONGUE_AMONG.working))} among a people give a working tongue and ${spanWords(TONGUE_AMONG.fluent)} a fluent one; ${spanWords(TONGUE_HOUSE.months)} with one of them under your roof give a working tongue. The grammaticus gives working Greek, a course at Athens or Rhodes fluent Greek. A tongue spoken opens an audience without an interpreter.`;
}
