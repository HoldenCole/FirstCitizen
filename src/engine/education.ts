// The education ladder (data/schools.ts): enrol in a course, attend it month by month, and keep what it
// teaches for good. The effects of finished courses are read by the systems they touch (speeches, trials,
// battles, estates, health, the priestly colleges) through the small helpers at the bottom.
import type { GameState } from './types';
import { COURSES, type CourseDef } from '../data/schools';
import { clamp } from './rng';
import { fmtMoney, log, player, stat, STAT_NAMES } from './util';
import { TRAITS } from '../data/traits';
import * as fx from './effects';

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
  if (pc.exiled && !c.abroad) return 'You are in exile.';
  if (s.player.soldier) return 'You are serving in the ranks.';
  const missing = c.needs.filter((n) => !studied(s, n));
  if (c.anyOf ? missing.length === c.needs.length && c.needs.length > 0 : missing.length) return `First: ${missing.map((n) => COURSES[n].name).join(', ')}.`;
  if (c.school && diplomas(s).some((d) => COURSES[d]?.school)) return 'You already belong to a school of philosophy.';
  if (c.abroad && (pc.currentOffice || s.player.command || s.player.candidacy || s.player.staffPost)) return `Not while you hold office, a command or a candidacy: ${c.abroad} is far from the Forum.`;
  return null;
}

export function enrol(s: GameState, id: string): string {
  const why = courseBlocked(s, id);
  if (why) return why;
  const c = COURSES[id];
  const old = s.player.schooling;
  s.player.schooling = { course: id, months: 0 };
  const dropped = old ? ` You give up ${COURSES[old.course].name} after ${old.months} of ${COURSES[old.course].months} months.` : '';
  return `You enrol: ${c.name} (${c.latin}).${dropped} ${c.months} months of study at ${fmtMoney(c.fee)} denarii a month${c.abroad ? `, in ${c.abroad}` : ''}. Attend each month to make progress.`;
}

export function attendBlocked(s: GameState): string | null {
  const sc = s.player.schooling;
  if (!sc) return 'You are not enrolled in a course.';
  const c = COURSES[sc.course];
  if (s.player.money < c.fee) return `The fee is ${fmtMoney(c.fee)} denarii.`;
  if (s.player.soldier) return 'You are serving in the ranks.';
  if (!c.abroad && (!s.player.inRome || player(s).exiled)) return 'Your teachers are in Rome.';
  if (c.abroad && (player(s).currentOffice || s.player.command || s.player.candidacy || s.player.staffPost)) return `Not while you hold office, a command or a candidacy: ${c.abroad} is far from the Forum.`;
  return null;
}

const LESSONS: Record<number, string[]> = {
  0: ['You copy the alphabet on a wax tablet until your fingers ache.', 'The schoolmaster\'s cane teaches you long division.', 'You read your first line of the Twelve Tables aloud, haltingly.'],
  1: ['You construe a hundred lines of the Iliad.', 'Your grammarian makes you parse Ennius until you dream in dactyls.', 'You learn which Greek words a Roman may decently use.'],
  2: ['You declaim for the defence of a man who killed his tyrant father.', 'The rhetor tears your peroration apart, rightly.', 'You argue both sides of "Should Hannibal have marched on Rome?"'],
  3: ['A month of hard study.', 'You fill a notebook with what your teacher says.', 'The work is long, and you are getting better at it.'],
};

export function attend(s: GameState): string {
  const why = attendBlocked(s);
  if (why) return why;
  const sc = s.player.schooling!;
  const c = COURSES[sc.course];
  fx.money(s, -c.fee);
  sc.months += 1;
  const lines = LESSONS[c.tier];
  const lesson = lines[(((sc.months + s.year) % lines.length) + lines.length) % lines.length]; // BC years are negative
  let abroad = '';
  if (c.abroad) abroad = ` Far from the Forum, Rome forgets you a little: ${fx.popularity(s, -1)}.`;
  if (sc.months < c.months) return `${c.name}: ${lesson} Month ${sc.months} of ${c.months}; −${fmtMoney(c.fee)} denarii.${abroad}`;
  return `${lesson} ${finish(s, c)}${abroad}`;
}

function finish(s: GameState, c: CourseDef): string {
  const pc = player(s);
  delete s.player.schooling;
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
  return `You have finished ${c.name}. ${parts.join(', ')}${parts.length ? '. ' : ''}For good: ${c.perk}`;
}

// ————— what the courses do —————
/** Senate speeches (senate.ts speechChance). */
export const speechBonus = (s: GameState): number => (studied(s, 'rhetoric') ? 0.03 : 0) + (studied(s, 'philosophy_academy') ? 0.04 : 0) + (studied(s, 'rhodes') ? 0.03 : 0);
/** Trials (courts.ts trialChance), before the curve. */
export const trialBonus = (s: GameState): number => (studied(s, 'law') ? 0.08 : 0) + (studied(s, 'rhodes') ? 0.05 : 0);
/** Battles (military.ts battleOdds). */
export const battleBonus = (s: GameState): number => (studied(s, 'war') ? 0.04 : 0);
/** Properties a man can manage (turn.ts propertyCapacity). */
export const eduCapacity = (s: GameState): number => (studied(s, 'philosophy_lyceum') ? 1 : 0) + (studied(s, 'agronomy') ? 1 : 0);
/** Rural income (commerce.ts propertyFactor). */
export const estateBonus = (s: GameState): number => (studied(s, 'agronomy') ? 1.05 : 1);
/** Illness in the house (family.ts mortality). */
export const illnessFactor = (s: GameState): number => (studied(s, 'medicine') ? 0.8 : 1);
/** The priestly colleges (religion.ts priestOdds). */
export const priestBonus = (s: GameState): number => (studied(s, 'sacred_law') ? 0.1 : 0);
/** How fast stress rises (effects.ts stress). */
export const stressFactor = (s: GameState): number => (studied(s, 'philosophy_stoa') ? 0.75 : 1);
/** What rest restores (actions.ts rest). */
export const restFactor = (s: GameState): number => (studied(s, 'philosophy_garden') ? 2 : 1);
/** The least learning for a jurist (commerce.ts). */
export const juristMin = (s: GameState): number => (studied(s, 'law') ? 6 : 9);
/** Senators you call on think a little better of an educated man (actions.ts befriend). */
export const callBonus = (s: GameState): number => (studied(s, 'grammar') ? 2 : 0);
