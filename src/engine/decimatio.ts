// The cohort that ran. When men left their post in a body, the Roman answer was the lot. Polybius describes it (6.37-38):
// the tribune paraded the legion, brought out the men who had left the ranks and drew lots among them for about one in ten;
// he touched each man the lot fell on with a cudgel, and the whole camp beat or stoned him to death (the fustuarium); the
// rest were fed barley instead of wheat and camped outside the rampart, unprotected. The consul Appius Claudius did it in
// 471 BC to an army that had let itself be beaten by the Volsci out of hatred for him (Livy 2.58-59). Marcellus, beaten by
// Hannibal in 209 BC, gave barley to the cohorts that had lost their standards and made their centurions stand ungirt,
// holding drawn swords (Livy 27.13). Crassus revived the punishment, long out of use, for the five hundred who had run
// first from Spartacus in 71 BC (Plutarch, Crassus 10.2-3); Antony decimated the men who ran in Media in 36 BC and fed the
// rest on barley (Plutarch, Antony 39.7). Augustus decimated cohorts that gave way and fed the rest on barley; centurions who
// left their post he put to death like the men, and for lesser faults made them stand all day before headquarters, in their
// tunics and ungirt, holding a ten-foot rod or even a clod of earth (Suetonius, Augustus 24.2). By AD 20 it was "a thing
// rare in that age and out of old memory" when Lucius Apronius decimated a cohort that had run from Tacfarinas (Tacitus,
// Annals 3.21); in the late empire it is an old punishment, rarely used. Softness had its own danger: Blaesus let his
// legions off their duties in AD 14, and they grew unruly and mutinied (Tacitus, Annals 1.16). The lot was drawn only among
// the guilty (Polybius 6.38), and at Placentia in 49 BC one of the twelve men chosen by lot proved he had been away at the
// time, and Caesar put his accuser to death instead (Appian, Civil Wars 2.47).
//
// A month or so after a battle you lose in command, while you still command, the army waits to see what you will do with
// the unit that broke first: the lot, barley and the tents outside the rampart, shame for its centurions, or a pardon. The
// legions' loyalty is the command's own (military.ts battleOdds counts it in every battle); a general the men do not love
// risks a mutiny with the lot, and one they do not fear risks it with a pardon. A soldier in the ranks whose legion lost a
// turning point of a great war (histwars.ts applyChapter, which sends him into that fight) may find his own cohort chosen,
// and draw the lot himself.
import type { GameState, War } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick, randInt } from './rng';
import * as fx from './effects';
import { player, sgn, shortName, stat, yearLabel } from './util';
import { absMonth } from './courts';
import { armyAge, type Age } from './battle';
import { foeOf } from './foeName';
import { factionName } from './factionNames';
import { governorOf } from './provstate';
import { comradeMid } from './soldierState';
import { playerDies } from './family';
import { heirNote } from './heirNote';
import { HIST_BY_ID } from '../data/histwars';

type Ctx = Record<string, string | number>;

/** months after a lost battle during which the army waits for its general (the scene comes a month later at the soonest) */
export const WINDOW = 3;
/** monthly chance, while a defeat is fresh and unanswered, that the army knows which unit ran first and waits on you */
export const RAN_CHANCE = 0.3;
/** months between one such scene and the next, whichever side of the lot you stood on */
export const COOLDOWN = 36;

// —— the general's answer ——
export const LOT_LOYALTY = 5;
export const LOT_DIGNITAS = 5;
export const LOT_OPTIMATES = 4;
export const LOT_POPULARITY = 3;
export const LOT_STRESS = 6;
/** the lot refused: the camp in uproar, and the mutiny (provinces.ts) follows */
export const REFUSED_LOYALTY = 8;
export const REFUSED_STRESS = 8;
export const BARLEY_LOYALTY = 2;
export const BARLEY_DIGNITAS = 2;
export const BARLEY_OPTIMATES = 2;
export const CENTURIONS_LOYALTY = 4;
export const CENTURIONS_DIGNITAS = 1;
export const PARDON_LOYALTY = 6;
export const PARDON_POPULARITY = 2;
export const PARDON_DIGNITAS = 2;
export const PARDON_OPTIMATES = 3;

/** The lot refused: a general his men do not love risks it most. 5% at legion loyalty 50 or more, a point more for every
 *  point of loyalty below that, to 40% at 15. */
export const harshRisk = (s: GameState): number => clamp(0.05 + (50 - (s.player.command?.loyalty ?? 50)) / 100, 0.05, 0.4);
/** Mercy taken for weakness: a general known as a soldier can afford it. 25% with no martial skill, 1.5 points less for each
 *  point of it, down to 5%. */
export const softRisk = (s: GameState): number => clamp(0.25 - stat(player(s), 'martial') * 0.015, 0.05, 0.25);

// —— the soldier's lot ——
/** one man in ten */
export const LOT = 0.1;
/** monthly chance, while the lost day is fresh, that your cohort is named as the one that ran (before the general's custom) */
export const SOLDIER_RAN = 0.25;
export const DRAW_STRESS = 10;
export const DRAW_REGARD = 3;
export const DRAW_BOND = 5;
export const PLEA_BOND = 6;
export const PLEA_STRESS = 4;
export const PLEA_REGARD = 5;
/** Your word against the list: the tribune believes it as far as your officers think well of you (regard 0-100). */
export const pleaOdds = (s: GameState): number => clamp((s.player.soldier?.regard ?? 0) / 100, 0.15, 0.8);
/** How often a general of the age answers a cohort that ran with the lot: the law of the camp in Polybius' day; long out
 *  of use until Crassus revived it in 71 BC (Plutarch, Crassus 10); used by Antony and Augustus; rare after Augustus
 *  (Tacitus, Annals 3.21); seldom in the late empire. */
export function generalDecimates(s: GameState): number {
  const y = s.year;
  if (y >= 284) return 0.15;
  if (y > 14) return 0.3;
  if (y >= -71) return 1;
  return y >= -107 ? 0.3 : 1;
}

const pct = (p: number) => `${Math.round(p * 100)}%`;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const AGO = ['A month', 'A month', 'Two months', 'Three months'];
const ago = (c: Ctx) => AGO[Number(c.ago)] ?? 'A month';
const foe = (c: Ctx) => foeOf(String(c.enemy ?? 'the enemy'));
const optimates = (s: GameState) => factionName(s, 'optimates');

// —— the army's words by age (battle.ts armyAge: maniples before 107 BC, cohorts after, regiments from AD 284) ——
interface Words { unit: string; units: string; officer: string; officers: string; senior: string }
const WORDS: Record<Age, Words> = {
  manipular: { unit: 'maniple', units: 'maniples', officer: 'centurion', officers: 'centurions', senior: 'The first spear of the legion, its senior centurion,' },
  cohort: { unit: 'cohort', units: 'cohorts', officer: 'centurion', officers: 'centurions', senior: 'The first spear of the legion, its senior centurion,' },
  late: { unit: 'regiment', units: 'regiments', officer: 'officer', officers: 'officers', senior: 'The oldest officer in the army' },
};
/** the age the scene was queued in (a scene waiting over New Year keeps its words) */
const ageOf = (s: GameState, c: Ctx): Age => (c.age === 'manipular' || c.age === 'cohort' || c.age === 'late' ? c.age : armyAge(s));
const W = (s: GameState, c: Ctx) => WORDS[ageOf(s, c)];
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];

/** The unit that ran, in the words of its age: a numbered maniple of hastati (in Livy 42.34 Ligustinus is given the tenth
 *  rank of the hastati), a numbered cohort, or in the late empire the legion itself, by then a regiment of perhaps a thousand men. */
export function unitName(s: GameState, c: Ctx): string {
  const leg = String(c.leg ?? '');
  const n = ORD[Number(c.n) - 1] ?? 'fourth';
  const a = ageOf(s, c);
  if (a === 'manipular') return `the ${n} maniple of hastati${leg ? ` in the ${leg}` : ''}`;
  if (a === 'late') return leg ? `the ${leg}` : 'one of your regiments';
  return `the ${n} cohort${leg ? ` of the ${leg}` : ''}`;
}

/** An opening for a scene that can recur: any but the one used last time. */
function nextOpening(s: GameState, key: string, n: number): number {
  const last = s.flags[key];
  const v = pick(s, Array.from({ length: n }, (_, i) => i).filter((i) => i !== last));
  s.flags[key] = v;
  return v;
}

/** A great war that tells its own decimation (data/histwars.ts: Crassus and the legions that ran from Spartacus). */
const toldElsewhere = (war: War) => !!war.hist && !!HIST_BY_ID[war.hist]?.chapters.some((ch) => ch.id === 'decimation');
const commandWar = (s: GameState): War | undefined => { const cmd = s.player.command; return cmd?.war ? s.world.wars.find((w) => w.id === cmd.war) : undefined; };

/** The absolute month of the battle you lost in command (military.ts fightBattle writes "Defeat against …" into the record),
 *  if it was the last battle you fought, one to WINDOW months ago, in the war you are still fighting, under this command,
 *  and not yet answered. A victory since then has answered it already. Read-only. */
export function freshRout(s: GameState): number | undefined {
  const cmd = s.player.command;
  const war = commandWar(s);
  if (!cmd || !war || toldElsewhere(war)) return undefined;
  const now = absMonth(s);
  for (let i = s.log.length - 1; i >= 0; i--) {
    const e = s.log[i];
    const at = e.year * 12 + e.month;
    if (now - at > WINDOW) return undefined;
    if (e.kind === 'good' && /^Victory (?:over|in the war against) /.test(e.text)) return undefined;
    const m = e.kind === 'bad' ? /^Defeat against (.+)\.$/.exec(e.text) : null;
    if (!m) continue;
    const since = now - at;
    if (since < 1 || at <= (s.flags.decimSeen ?? -1e9) || m[1] !== war.name || (cmd.months ?? 0) < since) return undefined;
    return at;
  }
  return undefined;
}

/** A soldier in the ranks of a legion: not yet a centurion, and not in an allied or auxiliary unit. */
const inRanks = (s: GameState) => { const sol = s.player.soldier; return !!sol && !sol.unit && sol.rank <= 2; };

/** The great war in your legion's province whose last turning point went against Rome one to WINDOW months ago, not yet
 *  answered (histwars.ts applyChapter records it, and sends your legion into that fight). Read-only. */
export function freshLostChapter(s: GameState): War | undefined {
  const sol = s.player.soldier;
  const war = sol ? s.world.wars.find((w) => w.province === sol.province && !!w.hist) : undefined;
  const at = war?.chapterAt;
  if (!war?.hist || at === undefined || toldElsewhere(war)) return undefined;
  const since = absMonth(s) - at;
  if (since < 1 || since > WINDOW || at <= (s.flags.decimSeen ?? -1e9)) return undefined;
  const chapters = HIST_BY_ID[war.hist]?.chapters ?? [];
  const i = war.chapter ?? 0;
  // the turning point just fought: the one before the chapter now due, or the last chapter itself, fought and lost
  return [chapters[i - 1], chapters[i]].some((ch) => !!ch && s.sflags[`hwc_${war.hist}_${ch.id}`] === 'lost') ? war : undefined;
}

export function decimatioMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || player(s).exiled) return;
  if (s.flags.decimAt !== undefined && s.stats.monthsPlayed - s.flags.decimAt < COOLDOWN) return;
  const cmd = s.player.command;
  if (cmd) {
    const war = commandWar(s);
    const at = freshRout(s);
    if (!war || at === undefined || cmd.battle || !chance(s, RAN_CHANCE)) return;
    const legs = (cmd.roster ?? []).filter((l) => !l.auxilia);
    s.flags.decimAt = s.stats.monthsPlayed;
    s.flags.decimSeen = at;
    s.pending.push({ eventId: 'decimatio_camp', ctx: {
      v: nextOpening(s, 'decimLast', CAMP_OPENINGS.length), war: war.id, enemy: war.name, leg: legs.length ? pick(s, legs).name : '',
      n: randInt(s, 2, 10), age: armyAge(s), ago: absMonth(s) - at,
    } });
    return;
  }
  if (!inRanks(s)) return;
  const sol = s.player.soldier!;
  const war = freshLostChapter(s);
  if (!war || !chance(s, SOLDIER_RAN * generalDecimates(s))) return;
  const at = war.chapterAt!;
  s.flags.decimAt = s.stats.monthsPlayed;
  s.flags.decimSeen = at;
  s.pending.push({ eventId: 'decimatio_lot', ctx: {
    v: nextOpening(s, 'decimSoldierLast', LOT_OPENINGS.length), war: war.id, prov: sol.province, gid: governorOf(s, sol.province)?.id ?? '',
    mate: sol.comrades.length ? sol.comrades[randInt(s, 0, sol.comrades.length - 1)] : '', age: armyAge(s), ago: absMonth(s) - at,
  } });
}

// —— the general's scene ——
const CAMP_OPENINGS: ((s: GameState, c: Ctx) => string)[] = [
  (s, c) => `${ago(c)} after the defeat, the whole camp knows how the day was lost: ${unitName(s, c)} broke first. The line opened where they had stood, and the rest went after them. The tribunes have the names. The ${W(s, c).officers} wait outside your tent, and the army waits with them to see what its general will do.`,
  (s, c) => `The men of ${unitName(s, c)} stand before the camp without their standards. On the day of the defeat they were the first to run from ${foe(c)}, and every man in the army saw them go. The other ${W(s, c).units}${ageOf(s, c) === 'late' ? ' (numeri)' : ''} line the rampart to watch, and nobody speaks. The tribunes look to your tent for the order.`,
  (s, c) => `${W(s, c).senior} comes to your tent at first light. The rest of the army spits when the men of ${unitName(s, c)} go past, he says: if they had held, their friends would be alive. The camp expects the old discipline, or something like it. He does not say which he would prefer.`,
  (s, c) => `Since the defeat the men of ${unitName(s, c)} have kept to their tents. Nobody in the camp will share a fire with them, and there have been fights where the army draws its water. This morning their ${W(s, c).officers} came to your tribunal and asked to hear the sentence: the army cannot march on as if nothing had happened, and they know it.`,
];

/** What the army knows of the punishment in this age: the precedents a general of the time could have heard of. */
function precedent(s: GameState): string {
  const y = s.year;
  if (y >= 284) return 'In this age decimation is an old punishment out of the books of the ancients, and rarely used.';
  if (y > 20) return 'It is rarely done in this age: when Apronius decimated a cohort that had run from Tacfarinas in Africa, men spoke of it as a thing out of old memory.';
  if (y > 14) return 'The Deified Augustus decimated cohorts that gave way, and fed the rest on barley.';
  if (y >= -27) return 'Augustus himself decimates cohorts that give way, and feeds the rest on barley.';
  if (y >= -35) return 'Antony decimated the men who ran in Media, and fed the rest on barley.'; // autumn 36 BC
  if (y >= -71) return 'Crassus revived decimation for the men who ran first from Spartacus: one in ten, by lot.';
  if (y >= -107) return 'The old law of the camp is decimation, though it has long been out of use.';
  return 'The law of the camp is old and plain: when men leave their post in a body, the tribunes draw lots for one in ten, and his comrades beat him to death; the rest eat barley and camp outside the rampart.';
}

/** The centurions shamed in front of the army: ungirt with drawn swords (Livy 27.13, Marcellus in 209 BC); from Augustus in
 *  their tunics with a ten-foot rod or a clod of earth (Suetonius, Augustus 24.2); in the late empire without the belt that
 *  marked a man's service. */
function centurionsShamed(s: GameState, c: Ctx): string {
  const y = s.year;
  if (ageOf(s, c) === 'late') return 'Their officers stand all day before headquarters without their belts, the mark of their service, where the whole army can see them';
  if (y < -27) return 'Their centurions stand all day before headquarters, ungirt, holding drawn swords, where the whole army can see them';
  return `Their centurions stand all day before headquarters in their tunics, ungirt, holding ten-foot rods and clods of earth, as ${y > 14 ? 'the Deified Augustus punished centurions' : 'Augustus punishes centurions'} for lesser faults`;
}

/** The command's own loyalty, clamped as campaign.ts clamps it. */
const loyalty = (s: GameState, d: number): string => { const cmd = s.player.command; if (cmd) cmd.loyalty = clamp(cmd.loyalty + d, 0, 100); return `legion loyalty ${sgn(d)}`; };
/** The mutiny scene of provinces.ts, unless it is already waiting. */
const mutinyFollows = (s: GameState) => { if (!s.pending.some((e) => e.eventId === 'mutiny')) s.pending.push({ eventId: 'mutiny', ctx: {} }); };

// —— the soldier's scene ——
const gen = (s: GameState, c: Ctx, upper = true): string => { const g = s.people[String(c.gid)]; return g?.alive ? shortName(g) : upper ? 'The general' : 'the general'; };
const LOT_OPENINGS: ((s: GameState, c: Ctx) => string)[] = [
  (s, c) => `${ago(c)} after the defeat the army is paraded without its arms. The tribunes walk along the ranks of the ${W(s, c).units} that broke first, and stop at yours. ${gen(s, c)} has decided: one man in ten of your ${W(s, c).unit}, chosen by lot, will be beaten to death by the rest. The lots are ready on the tribunal.`,
  (s, c) => `Your ${W(s, c).officer} comes into the tent before dawn and does not sit down. ${gen(s, c)} has decided about the ${W(s, c).unit} that ran on the day of the defeat, he says, and it is yours: one man in ten, by lot, and the rest of you will do the beating. ${c.mate ? comradeMid(String(c.mate)) : 'The man beside you'} puts down his bread.`,
  (s, c) => `The trumpets call the whole army out. Your ${W(s, c).unit} stands in the middle of the parade ground without shields or swords, and the rest of the army watches from all four sides. On the tribunal a tribune holds up the lots: ${gen(s, c, false)} means every tenth man of you to die under the clubs of the others.`,
];
/** What the ranks know of the punishment in this age. */
function custom(s: GameState): string {
  const y = s.year;
  if (y >= 284) return 'Decimation is an old punishment, rarely used in this age; the oldest soldiers have only heard of it. ';
  if (y > 14) return 'It is rarely done in this age, and the oldest soldiers have only heard of it. ';
  if (y >= -71) return '';
  if (y >= -107) return 'It is an old punishment, long out of use, and the oldest soldiers have only heard of it. ';
  return 'It is the old law of the camp, and every soldier knows it. ';
}

/** Your hand in the lot: one in ten dies under his comrades' clubs; the rest eat barley outside the rampart. */
function drawLot(s: GameState, c: Ctx, lead: string): string {
  if (chance(s, LOT)) {
    playerDies(s, 'under the clubs of his own comrades, when the lot fell on him');
    return fx.join(lead, 'Your lot is marked. The tribune touches you with his cudgel, and the men you have marched beside take up their clubs.');
  }
  const sol = s.player.soldier!;
  sol.regard = clamp(sol.regard - DRAW_REGARD, 0, 100);
  sol.bond = clamp(sol.bond + DRAW_BOND, 0, 100);
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} drew the lot when his ${W(s, c).unit} was decimated, and lived.`);
  return fx.join(lead, `Your lot is blank. It falls on a man from the next tent; the tribune touches him with his cudgel, and you are one of the men with the clubs. For the rest of the season your ${W(s, c).unit} eats barley instead of wheat and sleeps outside the rampart`,
    fx.stress(s, DRAW_STRESS), `officers' regard −${DRAW_REGARD}`, `bond with your tentmates +${DRAW_BOND}`);
}

const EV: Record<string, EventDef> = {
  decimatio_camp: {
    id: 'decimatio_camp', image: '⚖', title: (s, c) => `The ${cap(W(s, c).unit)} That Ran`,
    valid: (s, c) => { const cmd = s.player.command; return !!cmd && cmd.war === String(c.war) && s.world.wars.some((w) => w.id === cmd.war); },
    text: (s, c) => `${(CAMP_OPENINGS[Number(c.v)] ?? CAMP_OPENINGS[0])(s, c)}\n\n${precedent(s)} The old men of the Senate will call severity Roman; the Forum may call it cruelty.`,
    options: [
      {
        label: 'Decimate them: one man in ten, chosen by lot, beaten to death by his comrades.',
        hint: (s) => `${pct(harshRisk(s))} the men refuse the lot and mutiny (legion loyalty −${REFUSED_LOYALTY}, stress +${REFUSED_STRESS}, then the mutiny); otherwise legion loyalty +${LOT_LOYALTY}, dignitas +${LOT_DIGNITAS}, standing with the ${optimates(s)} +${LOT_OPTIMATES}, popularity −${LOT_POPULARITY}, stress +${LOT_STRESS}. The less the legions love you, the greater the risk`,
        effect: (s, c) => {
          const u = unitName(s, c);
          if (chance(s, harshRisk(s))) {
            mutinyFollows(s);
            return fx.join(`When the tribunes bring out the lots, nobody in ${u} comes forward to draw, and men from the other ${W(s, c).units} push in around them, shouting. By nightfall the whole camp is in uproar`, `(${loyalty(s, -REFUSED_LOYALTY)})`, fx.stress(s, REFUSED_STRESS));
          }
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} decimated ${u} after the defeat by ${foe(c)}.`);
          return fx.join(`The lots are drawn before the whole army. The tribune touches each man the lot has chosen with a cudgel, and his comrades beat him to death with clubs and stones; the rest of ${u} will eat barley and camp outside the rampart. Afterwards the camp is very quiet`,
            `(${loyalty(s, LOT_LOYALTY)})`, fx.dignitas(s, LOT_DIGNITAS), fx.standing(s, 'optimates', LOT_OPTIMATES), fx.popularity(s, -LOT_POPULARITY), fx.stress(s, LOT_STRESS));
        },
      },
      {
        label: 'Barley instead of wheat, and their tents outside the rampart.',
        hint: (s) => `Legion loyalty +${BARLEY_LOYALTY}, dignitas +${BARLEY_DIGNITAS}, standing with the ${optimates(s)} +${BARLEY_OPTIMATES}; no risk`,
        effect: (s, c) => fx.join(`For the rest of the season the men of ${unitName(s, c)} draw barley instead of wheat, the feed the army gives its horses, and pitch their tents outside the rampart, where an enemy coming in the night will find them first. Nobody dies, and nobody in the army forgets it`,
          `(${loyalty(s, BARLEY_LOYALTY)})`, fx.dignitas(s, BARLEY_DIGNITAS), fx.standing(s, 'optimates', BARLEY_OPTIMATES)),
      },
      {
        label: 'Spare the men, and shame their centurions.',
        labelFn: (s, c) => `Spare the men, and shame their ${W(s, c).officers}.`,
        hint: () => `Legion loyalty +${CENTURIONS_LOYALTY}, dignitas +${CENTURIONS_DIGNITAS}; no risk`,
        effect: (s, c) => fx.join(`Nobody in the ranks of ${unitName(s, c)} is touched. ${centurionsShamed(s, c)}`, `(${loyalty(s, CENTURIONS_LOYALTY)})`, fx.dignitas(s, CENTURIONS_DIGNITAS)),
      },
      {
        label: 'Pardon them.',
        hint: (s) => `Legion loyalty +${PARDON_LOYALTY}, popularity +${PARDON_POPULARITY}, dignitas −${PARDON_DIGNITAS}, standing with the ${optimates(s)} −${PARDON_OPTIMATES}; ${pct(softRisk(s))} the men take it for weakness and mutiny. The better a soldier you are known to be, the smaller the risk`,
        effect: (s, c) => {
          const out = fx.join(`You pardon them from the tribunal: the day was lost by the whole army, you tell them, and the whole army will win it back. The men of ${unitName(s, c)} cheer you. The old soldiers say nothing`,
            `(${loyalty(s, PARDON_LOYALTY)})`, fx.popularity(s, PARDON_POPULARITY), fx.dignitas(s, -PARDON_DIGNITAS), fx.standing(s, 'optimates', -PARDON_OPTIMATES));
          if (!chance(s, softRisk(s))) return out;
          mutinyFollows(s);
          return fx.join(out, 'Within days the men are testing how far a merciful general can be pushed, and the camp refuses an order');
        },
      },
    ],
  },
  decimatio_lot: {
    id: 'decimatio_lot', image: '🎲', title: () => 'The Lot',
    valid: (s, c) => !!s.player.soldier && s.player.soldier.province === String(c.prov),
    text: (s, c) => `${(LOT_OPENINGS[Number(c.v)] ?? LOT_OPENINGS[0])(s, c)}\n\n${custom(s)}The men the lot passes over will eat barley instead of wheat and pitch their tents outside the rampart.`,
    options: [
      {
        label: 'Go up to the tribunal and draw your lot.',
        hint: (s) => `${pct(LOT)} the lot falls on you and your comrades beat you to death${heirNote(s)}; otherwise barley and a tent outside the rampart with the rest: stress +${DRAW_STRESS}, officers' regard −${DRAW_REGARD}, bond with your tentmates +${DRAW_BOND}`,
        effect: (s, c) => drawLot(s, c, ''),
      },
      {
        label: 'Tell the tribune you held your place, and ask your centurion to swear to it.',
        labelFn: (s, c) => `Tell the tribune you held your place, and ask your ${W(s, c).officer} to swear to it.`,
        hint: (s) => {
          const p = pleaOdds(s);
          return `Your officers' regard decides it: ${pct(p)} your name is struck from the list (stress +${PLEA_STRESS}, bond with your tentmates −${PLEA_BOND}: they draw without you); otherwise officers' regard −${PLEA_REGARD} and you draw with the rest after all: ${pct(LOT)} you are beaten to death, ${pct((1 - p) * LOT)} in all${heirNote(s)}; else stress +${DRAW_STRESS}, officers' regard −${DRAW_REGARD} more, bond with your tentmates +${DRAW_BOND}`;
        },
        effect: (s, c) => {
          const sol = s.player.soldier!;
          if (chance(s, pleaOdds(s))) {
            sol.bond = clamp(sol.bond - PLEA_BOND, 0, 100);
            return fx.join(`Your ${W(s, c).officer} swears that you held your place until the line went, and the tribune strikes your name from the list. You stand with the men who held, and watch your tentmates go up to the tribunal without you`,
              fx.stress(s, PLEA_STRESS), `bond with your tentmates −${PLEA_BOND}`);
          }
          sol.regard = clamp(sol.regard - PLEA_REGARD, 0, 100);
          return drawLot(s, c, `The tribune hears you out without looking up: every man in the ${W(s, c).unit} says he held his place. Officers' regard −${PLEA_REGARD}. You go up to the tribunal with the rest.`);
        },
      },
    ],
  },
};

Object.assign(EVENTS, EV);
