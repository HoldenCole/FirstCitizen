// The education ladder (data/schools.ts): enrol in a course, attend it month by month, and keep what it
// teaches for good. The effects of finished courses are read by the systems they touch (speeches, trials,
// battles, estates, health, the priestly colleges) through the small helpers at the bottom.
import { sideEdge, sideHealth } from './parergonState';
import { firmHealth, firmSchooling, firmSpeech, firmTrial } from './societasState';
import { exileBar } from './exsiliumState';
import type { GameState, Person, StatKey } from './types';
import { idesCame } from './timeline';
import { COURSES, type CourseDef } from '../data/schools';
import { CALLING_XP } from '../data/trades';
import { bearsOn } from './professioState';
import { clamp } from './rng';
import { age, designateBar, fmtMoney, log, player, shortName, stat, STAT_NAMES } from './util';
import { isWard } from './childState';
import { onThrone } from './whoNow';
import { schoolPaid } from './solusState';
import { TRAITS } from '../data/traits';
import * as fx from './effects';
import { noteJourney } from './iterVitae';
import { CITY_SHUT } from '../data/citiesShut';
import { schoolTongue } from './linguae';
import { villageSchool } from './house';
import { roadOf, tutorsCost, viaCourse, viaPerk } from './viaState';
import { courseAbroad, exileMayStudy, placeOf, studyingAt } from './place';

export const diplomas = (s: GameState): string[] => s.player.diplomas ?? [];
export const studied = (s: GameState, id: string): boolean => diplomas(s).includes(id);

/** What a man has already learned when he comes of age or into his inheritance, from what he knows. */
export function startingDiplomas(s: GameState): string[] {
  const pc = player(s);
  const out: string[] = [];
  if (stat(pc, 'learning') >= 3) out.push('letters');
  if (stat(pc, 'learning') >= 5) out.push('grammar');
  if (out.includes('grammar') && stat(pc, 'oratory') >= 7) out.push('rhetoric');
  return out;
}

export function courseBlocked(s: GameState, id: string): string | null {
  const c = COURSES[id];
  const pc = player(s);
  if (studied(s, id)) return 'Already finished.';
  if (s.player.schooling?.course === id) return 'You are studying it now.';
  if (pc.exiled && !c.abroad) return exileBar(s);
  // a course at home is taught in Rome: a man at his studies abroad comes home first (R483)
  if (!c.abroad && placeOf(s).kind === 'school') return `You are at your studies ${placeOf(s).where}: come home first.`;
  if (s.player.soldier) return 'You are serving in the ranks.';
  if (c.abroad && onThrone(s)) return 'Caesar does not go abroad to school.';
  if (isWard(s) && age(s, pc) < wardMinAge(s, c.tier)) return `From the age of ${MIN_AGE[c.tier]}${EARLY[c.tier] ? ` (at ${MIN_AGE[c.tier] - 2} for a quick child: ${STAT_NAMES[EARLY[c.tier][0]].toLowerCase()} ${EARLY[c.tier][1]}+)` : ''}.`;
  const missing = c.needs.filter((n) => !studied(s, n));
  if (c.anyOf ? missing.length === c.needs.length && c.needs.length > 0 : missing.length) return `First: ${missing.map((n) => COURSES[n].name).join(', ')}.`;
  if (c.abroad && c.from !== undefined && s.year < c.from) return `Not yet: young Romans first go to ${c.abroad} to study about ${c.from < 0 ? `${-c.from} BC` : `AD ${c.from}`}.`;
  if (c.to !== undefined && s.year > c.to) return `Nobody goes to ${c.abroad} for it now. The famous chairs of rhetoric are at Athens.`;
  if (c.school && diplomas(s).some((d) => COURSES[d]?.school)) return 'You already belong to a school of philosophy.';
  if (c.abroad && !pc.exiled && cityShut(s, c)) return cityShut(s, c)!;
  if (c.abroad && (pc.currentOffice || s.player.command || s.player.candidacy || s.player.staffPost)) return `Not while you hold office, a command or a candidacy: ${c.abroad} is far from the Forum.`;
  if (c.abroad && designateBar(s)) return designateBar(s);
  if (c.abroad) return abroadBlocked(s, c);
  return null;
}

/** For a boy: why there is nothing for him to begin just now, or null if there is something (R878). */
export function nothingToEnrolIn(s: GameState): string | null {
  if (!isWard(s)) return null;
  const left = Object.values(COURSES).filter((c) => !studied(s, c.id) && s.player.schooling?.course !== c.id);
  if (left.some((c) => !courseBlocked(s, c.id))) return null;
  if (s.player.schooling) return `You are at your ${COURSES[s.player.schooling.course].name} now. Attend your studies.`;
  const next = left.filter((c) => c.needs.every((n) => studied(s, n)) && age(s, player(s)) < wardMinAge(s, c.tier)).sort((a, b) => a.tier - b.tier)[0];
  return next ? `The next is ${next.name}. ${courseBlocked(s, next.id)}` : 'There is nothing more for you to begin yet.';
}

// A course abroad takes him to its city for its months, out of Roman life (R483): Cicero's two years in Athens, Asia
// and Rhodes took him out of the Forum altogether (Brutus 314–316), as Athens did his son, whose father had to keep him
// there by letter (Letters to Friends 16.21). While he studies there he is not in Rome: no Forum, no candidacy, and no
// post, place on a governor's staff or command, which are not offered to a man at his books abroad (engine/imperial.ts,
// engine/provinces.ts, engine/postings.ts, engine/bellumDacicum.ts); he may come home early (engine/peregrinatio.ts
// leave_school), giving up the course. Whatever takes him from the city all the same (a sentence, a capture) ends it.
/** Why he cannot set out for a course abroad from where he is, or null: he goes from his own house (Rome, his home
 *  town), from another course abroad, or as an exile free to live in its city. */
function abroadBlocked(s: GameState, c: CourseDef): string | null {
  const p = placeOf(s);
  if (player(s).exiled) return exileMayStudy(s, c) ? null : `Your exile keeps you ${p.where}, far from ${c.abroad}.`;
  if (s.player.post) return `Not while you hold a post of Caesar's: ${c.abroad} is far from your duties.`;
  const shut = cityShut(s, c);
  if (shut) return shut;
  if (p.home || p.kind === 'school') return null;
  return `You are ${p.where} now: ${c.abroad} must wait until you are home.`;
}
/** The war with Mithridates, or Cassius', has closed the city to a Roman this year (data/citiesShut.ts). */
const cityShut = (s: GameState, c: CourseDef): string | undefined => (c.abroad === 'Athens' && s.year === -88 && s.month < 5 && !!s.sflags.studyAt ? undefined // the king's man came in the spring (engine/inMedio.ts hg_med_athens)
  : c.abroad && (s.year !== -42 || idesCame(s)) ? CITY_SHUT[c.abroad.toLowerCase() as keyof typeof CITY_SHUT]?.(s.year) : undefined);
/** What a course abroad asks of him, for the course's detail before he enrols (the odds of its crossing follow it there:
 *  engine/actions.ts, engine/praedones.ts studentSeaLine). */
export const abroadNote = (c: CourseDef): string => `You live in ${c.abroad} for its ${c.months} months: out of Rome, with no Forum, no candidacy and no post until you come home.`;
const absMonthOf = (s: GameState): number => s.year * 12 + s.month;

/** What a month of it costs him: nothing, for a boy with nobody whose schooling somebody else has taken on (engine/solusState.ts, R875). */
export const feeOf = (s: GameState, c: CourseDef): number => (schoolPaid(s, c.id) ? 0 : c.fee);

export function enrol(s: GameState, id: string): string {
  const why = courseBlocked(s, id);
  if (why) return why;
  const c = COURSES[id];
  const old = s.player.schooling;
  const from = placeOf(s);
  s.player.schooling = { course: id, months: 0 };
  if (c.abroad) noteJourney(s, c.abroad, 'study', c.name); // the map of a life (engine/iterVitae.ts, R463)
  const dropped = old ? ` You give up ${COURSES[old.course].name} after ${old.months} of ${COURSES[old.course].months} months.` : '';
  let away = '';
  if (c.abroad) {
    // he lives in its city for its months (R483)
    s.sflags.studyAt = id;
    s.flags.studyFrom = absMonthOf(s);
    if (!player(s).exiled) s.player.inRome = false;
    away = player(s).exiled ? ` You go to your teachers in ${c.abroad}.`
      : from.kind === 'school' && from.at === c.abroad ? ` You stay on in ${c.abroad}, out of Rome until the course is done.`
        : ` You sail for ${c.abroad}: for the months of the course you are out of Rome, with no Forum, no candidacy and no post until you come home.`;
  } else {
    delete s.sflags.studyAt;
    delete s.flags.studyFrom;
  }
  return `You enrol: ${c.name} (${c.latin}).${dropped} ${c.months} months of study ${feeOf(s, c) ? `at ${fmtMoney(c.fee)} denarii a month` : 'that cost you nothing'}${c.abroad ? `, in ${c.abroad}` : ''}. Attend each month to make progress.${away}`;
}

export function attendBlocked(s: GameState): string | null {
  const sc = s.player.schooling;
  if (!sc) return 'You are not enrolled in a course.';
  // a course is so many months of lessons: one month of it in each month of the calendar
  if (s.flags.lessonAt === s.stats.monthsPlayed) return 'You have had this month\'s lessons. Come back next month.';
  const c = COURSES[sc.course];
  if (s.player.money < feeOf(s, c)) return `The fee is ${fmtMoney(c.fee)} denarii.`;
  if (s.player.soldier) return 'You are serving in the ranks.';
  if (!c.abroad && (!s.player.inRome || player(s).exiled)) return 'Your teachers are in Rome.';
  if (c.abroad && (player(s).currentOffice || s.player.command || s.player.candidacy || s.player.staffPost)) return `Not while you hold office, a command or a candidacy: ${c.abroad} is far from the Forum.`;
  if (c.abroad && designateBar(s)) return designateBar(s);
  // the lessons are given in the course's city, to a man who is there (R483)
  if (c.abroad && !studyingAt(s)) return `Your teachers are in ${c.abroad}, and you are ${placeOf(s).where}.`;
  return null;
}

const LESSONS: Record<number, string[]> = {
  0: ['You copy the alphabet on a wax tablet until your fingers ache.', 'The schoolmaster\'s cane teaches you to reckon on the abacus.', 'You read your first line of the Twelve Tables aloud, haltingly.', 'You learn to write numbers in tallies and fractions, the way a steward will need them.', 'The whole school chants the Twelve Tables, and you know the first table by heart.', 'You copy a maxim of Appius Claudius twenty times: every man is the maker of his own fortune.'],
  1: ['You construe a hundred lines of the Iliad.', 'Your grammarian makes you parse Ennius until you dream in dactyls.', 'You learn which Greek words a Roman may decently use.', 'You read Livius Andronicus\' Odyssey, and your teacher says it is worse than Homer.', 'You learn the figures of speech by name: anaphora, chiasmus, the rhetorical question.', 'Your grammarian corrects your accent, and then your grammar, and then your accent again.'],
  2: ['You declaim for the defence of a man who killed his tyrant father.', 'The rhetor tears your peroration apart, rightly.', 'You argue both sides of "Should a general obey an unjust order?"', 'You learn to hold an audience with a pause, and to lose it with a long one.', 'You argue for a son disinherited for refusing to marry: the class votes for you.', 'A month on gesture: where to put the left hand, how far to walk, when to touch the toga.', 'You prepare a speech for the prosecution of a pirate who was also a prince.', 'Your rhetor makes you speak with the noise of the Forum outside the window.'],
  3: ['A month of hard study.', 'You fill a notebook with what your teacher says.', 'The work is long, and you are getting better at it.', 'Your teacher sets you a problem and lets you find the answer yourself.', 'You copy out a master\'s notes, and begin to see how he thinks.', 'A month of reading: some of it sticks.'],
};

const GROWN_LETTERS = ['The schoolmaster makes you copy fair letters until your hand no longer looks like a carter\'s.', 'You reckon interest on the abacus, by the month and by the year, until the answers come right.', 'You read the Twelve Tables aloud, and learn what the old words mean.', 'You go through your own steward\'s accounts with the schoolmaster, and find where he rounds.'];
export function attend(s: GameState): string {
  const why = attendBlocked(s);
  if (why) return why;
  const sc = s.player.schooling!;
  const c = COURSES[sc.course];
  const fee = feeOf(s, c);
  if (fee) fx.money(s, -fee);
  sc.months += 1;
  s.flags.lessonAt = s.stats.monthsPlayed;
  // a grown man at his letters is mending what he was taught, not learning his alphabet
  const lines = c.tier === 0 && age(s, player(s)) >= 14 ? GROWN_LETTERS : LESSONS[c.tier];
  const lesson = lines[(((sc.months + s.year) % lines.length) + lines.length) % lines.length]; // BC years are negative
  let abroad = '';
  if (c.abroad) abroad = ` Far from the Forum, Rome forgets you a little: ${fx.popularity(s, -1)}.`;
  if (sc.months < c.months) return `${c.name}: ${lesson} Month ${sc.months} of ${c.months}; ${fee ? `−${fmtMoney(fee)} denarii` : 'it costs you nothing'}.${abroad}`;
  return `${lesson} ${finish(s, c)}${abroad}`;
}

function finish(s: GameState, c: CourseDef): string {
  const pc = player(s);
  delete s.player.schooling;
  // home from a course abroad, unless his exile keeps him away (R483)
  let home = '';
  if (c.abroad) {
    delete s.sflags.studyAt;
    delete s.flags.studyFrom;
    if (!pc.exiled && placeOf(s).home) { s.player.inRome = true; home = ` You sail home from ${c.abroad}.`; }
  }
  (s.player.diplomas ??= []).push(c.id);
  const parts: string[] = [];
  for (const [k, n] of Object.entries(c.gains)) {
    const key = k as keyof typeof pc.stats;
    const before = pc.stats[key];
    pc.stats[key] = clamp(before + (n ?? 0), 0, 25);
    if (pc.stats[key] > before) parts.push(`${STAT_NAMES[key]} +${pc.stats[key] - before}`);
  }
  if (c.trait && TRAITS[c.trait] && !pc.traits.includes(c.trait)) parts.push(fx.addTrait(s, c.trait));
  log(s, `You finish your studies: ${c.name} (${c.latin}).`, 'good');
  // Greek from the grammaticus and the rhetors, fluent from a course abroad (engine/linguae.ts, R472)
  const greek = schoolTongue(s, c);
  if (greek) parts.push(greek);
  return `You have finished ${c.name}. ${parts.join(', ')}${parts.length ? '. ' : ''}For good: ${c.perk}${bearsOn(s, c.id, true)}${home}`;
}

// ————— what the courses do —————
/** Senate speeches (senate.ts speechChance). */
export const speechBonus = (s: GameState): number => (studied(s, 'rhetoric') ? 0.03 : 0) + (studied(s, 'philosophy_academy') ? 0.04 : 0) + (studied(s, 'rhodes') ? 0.03 : 0) + (studied(s, 'actio') ? 0.02 : 0) + viaPerk(s, 'forum') + sideEdge(s, 'speech') + firmSpeech(s);
/** Trials (courts.ts trialChance), before the curve. */
export const trialBonus = (s: GameState): number => (studied(s, 'law') ? 0.08 : 0) + (studied(s, 'rhodes') ? 0.05 : 0) + (studied(s, 'edict') ? 0.04 : 0) + (studied(s, 'actio') ? 0.04 : 0) + viaPerk(s, 'ius') + sideEdge(s, 'trial') + firmTrial(s);
/** A case pleaded for somebody else (actions.ts plead_case): until R897 what he had studied did nothing for him there. */
export const pleaBonus = (s: GameState): number => (studied(s, 'law') ? 0.05 : 0) + (studied(s, 'rhetoric') ? 0.04 : 0) + (studied(s, 'rhodes') ? 0.04 : 0) + (studied(s, 'actio') ? 0.04 : 0) + sideEdge(s, 'trial') + firmTrial(s);
/** Battles (military.ts battleOdds). */
export const battleBonus = (s: GameState): number => (studied(s, 'war') ? 0.04 : 0) + viaPerk(s, 'castra') + sideEdge(s, 'battle');
/** Properties a man can manage (turn.ts propertyCapacity). */
export const eduCapacity = (s: GameState): number => (studied(s, 'philosophy_lyceum') ? 1 : 0) + (studied(s, 'agronomy') ? 1 : 0);
/** Rural income (commerce.ts propertyFactor). */
export const estateBonus = (s: GameState): number => (studied(s, 'agronomy') ? 1.05 : 1) + viaPerk(s, 'res', 'domina') + sideEdge(s, 'land');
/** Illness in the house (family.ts mortality). */
export const illnessFactor = (s: GameState): number => (studied(s, 'medicine') ? 0.8 : 1) * (studied(s, 'surgery') ? 0.9 : 1) * (s.player.calling?.id === 'medicus' ? 1 - 0.05 * (CALLING_XP.filter((x) => s.player.calling!.xp >= x).length) : 1) * sideHealth(s) * firmHealth(s);
/** The priestly colleges (religion.ts priestOdds). */
export const priestBonus = (s: GameState): number => (studied(s, 'sacred_law') ? 0.1 : 0) + viaPerk(s, 'sacra', 'cura');
/** How fast stress rises (effects.ts stress). */
export const stressFactor = (s: GameState): number => (studied(s, 'philosophy_stoa') ? 0.75 : 1) * (1 - viaPerk(s, 'studia', 'docta'));
/** What rest restores (actions.ts rest). */
export const restFactor = (s: GameState): number => (studied(s, 'philosophy_garden') ? 2 : 1);
/** The least learning for a jurist (commerce.ts). */
export const juristMin = (s: GameState): number => (studied(s, 'law') ? 6 : 9);
/** Senators you call on think a little better of an educated man (actions.ts befriend). */
export const callBonus = (s: GameState): number => (studied(s, 'grammar') ? 2 : 0);

// ————— the children of the house —————
// Every child climbs the same ladder, at the house's expense: letters from seven, grammar from eleven, rhetoric
// for boys from fourteen, and after that whatever specialisation the head of the house chooses for him.
// Fees are paid monthly (turn.ts economy); a house that cannot pay keeps its children at home.

/** The least age for each rung; specialisations from fifteen. */
const MIN_AGE = [7, 11, 14, 15];
/** A quick child climbs each rung two years early: the skill, and the level of it, that shows he is ready. */
const EARLY: [StatKey, number][] = [['learning', 5], ['learning', 8], ['oratory', 8], ['learning', 10]];
/** The age at which the boy you play may begin a rung: earlier if he is quick. */
export function wardMinAge(s: GameState, tier: number): number {
  const [k, v] = EARLY[tier] ?? ['learning', 99];
  return MIN_AGE[tier] - (stat(player(s), k) >= v ? 2 : 0);
}
/** A prodigy: through grammar, and far ahead of boys his age in learning or speaking. He may take the toga early. */
export function isProdigy(s: GameState): boolean {
  const pc = player(s);
  return studied(s, 'grammar') && (stat(pc, 'learning') >= 9 || stat(pc, 'oratory') >= 9);
}

/** Children go on studying until this age. */
export const SCHOOL_UNTIL = 22;

const ageOf = (s: GameState, p: Person): number => s.year - p.birthYear - (s.month < p.birthMonth ? 1 : 0);
export const childDiplomas = (p: Person): string[] => p.diplomas ?? [];

/** What a child already knows when the ladder first reaches him (an old save, a child born before it). */
export function childStart(s: GameState, p: Person): string[] {
  const a = ageOf(s, p);
  const rich = (s.families[p.familyId]?.wealth ?? 0) >= 5000 || s.player.money >= 5000;
  const out: string[] = [];
  if (a >= 9 && (rich || p.stats.learning >= 3)) out.push('letters');
  if (a >= 14 && rich) out.push('grammar');
  return out;
}

/** Why no son of yours can go abroad for this course now: before its time or after it, or the city is shut by a war. */
export function abroadShut(s: GameState, id: string): string | undefined {
  const c = COURSES[id];
  if (!c.abroad) return undefined;
  if (c.from !== undefined && s.year < c.from) return `Not yet: young Romans first go to ${c.abroad} to study about ${c.from < 0 ? `${-c.from} BC` : `AD ${c.from}`}.`;
  if (c.to !== undefined && s.year > c.to) return `Nobody goes to ${c.abroad} for it now. The famous chairs of rhetoric are at Athens.`;
  return s.year !== -42 || idesCame(s) ? CITY_SHUT[c.abroad.toLowerCase() as keyof typeof CITY_SHUT]?.(s.year) : undefined;
}

export function childCourseBlocked(s: GameState, p: Person, id: string): string | null {
  const c = COURSES[id];
  const a = ageOf(s, p);
  const done = childDiplomas(p);
  if (done.includes(id)) return 'Already finished.';
  if (a > SCHOOL_UNTIL) return 'Too old for school.';
  if (a < MIN_AGE[c.tier]) return `From the age of ${MIN_AGE[c.tier]}.`;
  // a daughter goes on past grammar only on a road of her own, and then at home (R872; Hortensia, Quintilian 1.1.6)
  if (p.gender === 'f' && c.tier >= 2 && !roadOf(p)?.courses.includes(id)) return p.via?.k ? 'It is not on her road.' : 'A daughter goes past grammar only on a road of her own: choose one for her.';
  if (p.vestal !== undefined) return 'She serves Vesta.';
  const missing = c.needs.filter((n) => !done.includes(n));
  if (missing.length) return `First: ${missing.map((n) => COURSES[n].name).join(', ')}.`;
  const shut = abroadShut(s, id);
  if (shut) return shut;
  if (c.school && done.some((d) => COURSES[d]?.school)) return 'Already of a school of philosophy.';
  return null;
}

/** The next course a child takes, by the house's plan. */
export function childNext(s: GameState, p: Person): string | undefined {
  const plan = p.schoolPlan ?? 'auto';
  if (plan === 'none') return undefined;
  if (plan !== 'auto' && COURSES[plan] && !childCourseBlocked(s, p, plan)) return plan;
  if (villageSchool(s)) return childCourseBlocked(s, p, 'letters') ? undefined : 'letters';
  return ['letters', 'grammar', ...(p.gender === 'f' ? [] : ['rhetoric']), ...(roadOf(p)?.courses ?? []).filter((id) => !COURSES[id].abroad)].find((id) => !childCourseBlocked(s, p, id));
}

/** Months of progress a child makes in a month: a good tutor, or a father who teaches, speeds it. */
export const childPace = (s: GameState): number => 1 + 0.25 * Math.max(skillPace(s), s.player.calling?.id === 'teacher' ? 1 : 0);
const skillPace = (s: GameState): number => { const t = (s.player.household ?? []).filter((x) => x.role === 'paedagogus').sort((a, b) => b.skill - a.skill)[0]; return t ? (t.skill >= 6 ? 2 : 1) : 0; };

/** Apply a finished course to a child: skills, trait, diploma. */
function childFinish(p: Person, c: CourseDef): string {
  (p.diplomas ??= []).push(c.id);
  delete p.studying;
  const parts: string[] = [];
  for (const [k, n] of Object.entries(c.gains)) {
    const key = k as keyof Person['stats'];
    const before = p.stats[key];
    p.stats[key] = clamp(before + (n ?? 0), 0, 25);
    if (p.stats[key] > before) parts.push(`${STAT_NAMES[key]} +${p.stats[key] - before}`);
  }
  if (c.trait && TRAITS[c.trait] && !p.traits.includes(c.trait)) { p.traits.push(c.trait); parts.push(TRAITS[c.trait].name); }
  if (p.schoolPlan === c.id) p.schoolPlan = 'auto';
  return parts.join(', ');
}

/** The head of the house's course abroad, each month (R483): while it lasts he is in its city, out of Rome. A course
 *  whose city no longer holds him (a sentence passed in his absence, a capture, a journey that took him elsewhere) ends,
 *  and the month's report says so; an old save's course abroad, from before a course took a man out of Rome, takes him
 *  to its city if he is free to go; the marks of a course that is over go. */
export function studyMonthly(s: GameState, lines: string[]): void {
  const c = courseAbroad(s);
  if (!c) {
    delete s.sflags.studyAt;
    delete s.flags.studyFrom;
    return;
  }
  const pc = player(s);
  if (!pc?.alive) return;
  const shut = pc.exiled ? undefined : cityShut(s, c);
  if (studyingAt(s) && shut) {
    const n = s.player.schooling!.months;
    delete s.player.schooling;
    delete s.sflags.studyAt;
    delete s.flags.studyFrom;
    s.player.inRome = true;
    lines.push(`${shut} The Romans at the schools of ${c.abroad} have taken ship while they can, and you with them: your course ends after ${n} of ${c.months} months.`);
    return;
  }
  if (studyingAt(s)) {
    if (!s.sflags.studyAt) {
      s.sflags.studyAt = c.id;
      s.flags.studyFrom ??= absMonthOf(s);
      if (!pc.exiled && s.player.inRome) lines.push(`You go back to ${c.abroad} for the rest of ${c.name}: ${c.months - (s.player.schooling?.months ?? 0)} of ${c.months} months to go.`);
    }
    if (!pc.exiled) s.player.inRome = false; // a reload's repair (engine/game.ts migrate) may have brought him home
    return;
  }
  if (!s.sflags.studyAt) return; // an old save's course while something else holds him: it waits, as it always did
  const sc = s.player.schooling!;
  const where = placeOf(s).where;
  delete s.player.schooling;
  delete s.sflags.studyAt;
  delete s.flags.studyFrom;
  if (!pc.exiled && placeOf(s).home) s.player.inRome = true; // an office or a candidacy that kept him in Rome
  lines.push(`Your course at ${c.abroad} ends after ${sc.months} of ${c.months} months: you are ${where} now.`);
}

/** A month of schooling for every child of the house, after the head's own course abroad (studyMonthly). Returns the
 *  fees paid. */
export function schoolingMonthly(s: GameState, lines: string[]): number {
  studyMonthly(s, lines);
  let fees = 0;
  for (const p of Object.values(s.people)) if (p.studying && ageOf(s, p) > SCHOOL_UNTIL && !COURSES[p.studying.course]?.abroad) delete p.studying; // a grown man is not still at his grammar (R831)
  const kids = Object.values(s.people).filter((p) => p.alive && p.id !== s.playerId && s.families[p.familyId]?.isPlayer && ageOf(s, p) >= 6 && ageOf(s, p) <= SCHOOL_UNTIL);
  for (const p of kids) {
    p.diplomas ??= childStart(s, p);
    if (!p.studying) {
      const next = childNext(s, p);
      if (!next) continue;
      p.studying = { course: next, months: 0 };
      if (COURSES[next].tier >= 1) log(s, `${p.praenomen || shortName(p)} begins ${COURSES[next].name} (${COURSES[next].latin}).`, 'family');
    }
    const c = COURSES[p.studying.course];
    // a war that shuts the city sends him home, as it does the head of the house (studyMonthly)
    const shut = abroadShut(s, c.id);
    if (shut) {
      const text = `${shut} ${p.praenomen || shortName(p)} has taken ship for home: ${c.name} ends after ${Math.floor(p.studying.months)} of ${c.months} months.`;
      delete p.studying;
      log(s, text, 'family');
      lines.push(text);
      continue;
    }
    // a house in debt keeps its children at home
    if (s.player.money - fees < c.fee * 3) {
      if (s.month === 0) lines.push(s.player.soldier ? `There is no money at home for ${p.praenomen || shortName(p)}'s teachers: ${c.name} waits, and ${p.gender === 'f' ? 'she' : 'he'} is wanted on the farm.` : `You cannot pay ${p.praenomen || shortName(p)}'s teachers: ${c.name} waits until the house has money.`);
      continue;
    }
    fees += c.fee;
    p.studying.months += childPace(s);
    if (p.studying.months >= c.months) {
      const got = childFinish(p, c);
      viaCourse(s, p, c.id);
      const text = `${p.praenomen || shortName(p)} finishes ${c.name} (${c.latin})${got ? `: ${got}` : ''}.`;
      log(s, text, 'family');
      lines.push(text);
    }
  }
  return fees * firmSchooling(s); // a school of his own (engine/societas.ts, R899)
}

/** What the house's schooling costs this month, for the Estates panel. */
export function schoolingCost(s: GameState): number {
  // the same children in the same order as above, and only those whom the house can pay for (R831)
  return firmSchooling(s) * (Object.values(s.people)
    .filter((p) => p.alive && p.id !== s.playerId && s.families[p.familyId]?.isPlayer && p.studying && ageOf(s, p) >= 6 && ageOf(s, p) <= SCHOOL_UNTIL)
    .reduce((a, p) => a + (s.player.money - a < COURSES[p.studying!.course].fee * 3 ? 0 : COURSES[p.studying!.course].fee), 0)) + tutorsCost(s);
}

/** An heir brings his schooling with him into the inheritance. */
export function inheritSchooling(s: GameState, heir: Person): void {
  // a quick child has not finished a school that he has never been to (R834)
  const years = age(s, player(s)), can = years < 9 ? [] : years < 13 ? ['letters'] : years < 16 ? ['letters', 'grammar'] : ['letters', 'grammar', 'rhetoric'];
  s.player.diplomas = heir.diplomas ? [...heir.diplomas] : startingDiplomas(s).filter((d) => can.includes(d));
  delete s.player.schooling;
  delete s.sflags.studyAt;
  delete s.flags.studyFrom;
  if (heir.studying) s.player.schooling = { course: heir.studying.course, months: Math.floor(heir.studying.months) };
  // a son at his studies abroad is there when the house falls to him, and stays for the rest of the course (R483)
  if (heir.studying && COURSES[heir.studying.course]?.abroad && !heir.exiled) {
    s.sflags.studyAt = heir.studying.course;
    s.flags.studyFrom = absMonthOf(s);
    s.player.inRome = false;
  }
  delete heir.diplomas;
  delete heir.studying;
  delete heir.schoolPlan;
}
