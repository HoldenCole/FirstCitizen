// A general's battle in three scenes, in one month: the ground (where your scouts let you choose it),
// the deployment (your tactic against the enemy's way of war, on that ground), and the crisis of the day
// (the reserve, your own sword, a legate's flank march, or the drill). Every option shows its odds and what it trades
// besides them. A strong army's odds stop at 95% (military.ts battleOdds); then the question is not whether the day is
// won but what it costs: the reserve spends men to break the enemy, the line that holds spares them and lets him go,
// your own sword wins the men's love at the risk of your life, and the flank march takes captives if the legate comes
// up in time and may cost him his life if he does not.
// Each scene is told one of several ways, by the enemy's way of war and people, the ground and the age of the army;
// the telling is chosen when the scene is queued (ctx.v) and is never the same twice running.
import type { GameState, War } from './types';
import { EVENTS, type EventDef } from './events';
import { battleOdds, battleStakes, endWar, fightBattle, legionLosses, ROUT_HEALTH, ROUT_WOUND, SALUTE_DIGNITAS, SALUTE_ODDS, saluteOpen, tacticDesc, TACTICS, warKind, type Conduct, type Tactic } from './military';
import { avgVeterans } from './campaign';
import { GROUND_IDS, GROUNDS, enemyGround, warFace, type EnemyKind, type Ground } from '../data/warfare';
import { PROVINCES } from '../data/world';
import { chance, clamp, pick, rand, shuffle } from './rng';
import { addOpinion, fmtMoney, shortName, stat } from './util';
import { addBond } from './bonds';
import { killPerson, playerDies } from './family';
import { heirNote } from './heirNote';
import { foeOf, foeName } from './foeName';
export { foeOf } from './foeName';
import { field, queuePrice } from './battlePrice';
import * as fx from './effects';
import { neededByHistory } from './historyLock';

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const TACTIC_IDS: Tactic[] = ['aggressive', 'steady', 'cautious'];
const warOf = (s: GameState): War | undefined => s.world.wars.find((w) => w.id === s.player.command?.war);
const bat = (s: GameState) => s.player.command?.battle;
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const num = (n: number) => n.toLocaleString('en-US');
/** "A", "A or B", "A, B or C" */
const either = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);
/** The odds every choice shows, if they are all the same on the page. */
const sameOdds = (ps: number[]) => (ps.length && ps.every((p) => pct(p) === pct(ps[0])) ? pct(ps[0]) : '');

// —— the army's words by age ——
export type Age = 'manipular' | 'cohort' | 'late';
/** The legion fought in maniples until Marius took the landless into the ranks (107 BC), in cohorts after him; from Diocletian
 *  (AD 284) the field army of the late empire. */
export const armyAge = (s: GameState): Age => (s.year < -107 ? 'manipular' : s.year >= 284 ? 'late' : 'cohort');
const UNITS: Record<Age, string> = { manipular: 'maniples', cohort: 'cohorts', late: 'regiments' };
/** The ground descriptions (data/warfare.ts) are written for the legion of cohorts. */
const units = (s: GameState, text: string) => {
  const age = armyAge(s);
  if (age === 'cohort') return text;
  const word = age === 'manipular' ? 'maniple' : 'regiment';
  return text.replace(/\b([Cc])ohort(s?)\b/g, (_m, c: string, pl: string) => `${c === 'C' ? cap(word) : word}${pl}`);
};
/** The men who close the gaps: centurions, and in the late empire officers with new names (Vegetius 2.8: "now called centenarii"). */
const centurions = (s: GameState) => (armyAge(s) === 'late' ? 'officers' : 'centurions');
/** The reserve, by age: the triarii, who knelt behind their shields until "it came down to the triarii" (Livy 8.8); the cohorts of
 *  the third line after Marius (Caesar's triple line); the late empire's reserve behind its second line, or an emperor's own guard. */
export function reserveOf(s: GameState): { label: string; goes: string } {
  const age = armyAge(s);
  const told = (first: string, ...more: string[]) => [first, ...more][(s.flags.reserveTold ?? 0) % (more.length + 1)]; // the words come round in turn (no dice)
  if (age === 'manipular') return { label: 'Send in the reserve: the triarii, the veterans of the third line.', goes: told(
    'It has come down to the triarii, as the saying goes. The old men rise from where they have knelt behind their shields all morning, close their ranks and go forward.',
    'The tired maniples fall back through the gaps, and the gaps close behind them. In front of the enemy, where he looked for beaten men, there is a hedge of long spears.',
    'You send to the triarii. They get up from one knee without hurrying, men with grey in their beards, and lower their spears together.',
    'The trumpet sounds for the third line. The young men in front hear the old ones coming up behind them, and stop looking over their shoulders.',
    'The triarii have sat all day behind their shields and grumbled that the work was left to boys. Now they stand up, dress their line and walk into it.') };
  if (age === 'cohort') return { label: 'Send in the reserve: the cohorts of the third line.', goes: told(
    'The cohorts of the third line, held back all day, go forward at the run through the gaps in the line.',
    'You raise your hand, and the trumpets take it up along the third line. Fresh men with whole shields pass between tired ones, and the noise of the battle changes.',
    'You send the last cohorts to the place where the line is bending. They arrive out of breath and shouting, and it stops bending.',
    'The third line has stood all day listening to the battle. It goes in at a walk, then faster, and the men in front open their files to let it by.',
    'Five fresh cohorts come round the end of the line, where nobody is looking for them, and turn inwards.',
    'There is nothing behind you now but the camp guard. The third line goes in with a shout that the whole field hears.',
    'The centurions of the third line have been asking leave for an hour. You give it, and they are gone before the messenger has turned his horse.') };
  if (s.princepsId === s.playerId) return { label: 'Send in your guard: the scholae of the palace.', goes: 'Your own guard, the scholae, ride up through the gaps in the line under their dragon standards.' };
  return { label: `Send in the reserve: the ${s.year >= 312 ? 'comitatenses' : 'picked regiments'} held back behind the second line.`, goes: told(
    'The reserve comes up through the gaps in the second line, the dragon standards hissing in the wind.',
    'The reserve goes in beating spears on shields and raising the war cry, low at first and then like the sea on rocks.',
    'The picked men behind the second line pass through it in a wedge, and drive at the place where the enemy stands thickest.') };
}

/** Your scouts find ground to fight on: none if you have not advanced (the enemy chooses), two, or three deep in his country. */
export function offerGrounds(s: GameState): string[] {
  const cmd = s.player.command!;
  const kind = warKind(warOf(s));
  const advance = cmd.campaign?.advance ?? 0;
  if (advance < 20) return [enemyGround(kind)];
  return shuffle(s, [...GROUND_IDS]).slice(0, advance >= 50 ? 3 : 2);
}

/** a chance (in the hundred) that is as good as the day itself */
const SURE_DAY = 90;
/** Begin a battle: called by the Seek Battle action. */
export function beginBattle(s: GameState): void {
  const cmd = s.player.command!;
  cmd.battle = { grounds: offerGrounds(s) };
  // after the first battles of a war, ground that cannot change the odds is not asked about again (R565): the day begins at the
  // deployment, and its first words name the ground
  const b = bat(s), wins = s.player.command?.campaign?.wins ?? 0, later = wins >= 2;
  // an old hand against a beaten people is asked one thing, not four (R619): the ground and the line are as they always are,
  // and the day begins at the hour when it has to be paid for
  if (b && (wins >= 3 || s.stats.battlesWon - (s.flags.battlesBefore ?? 0) >= 4)) {
    const all = sameOdds(b.grounds.flatMap((g) => TACTIC_IDS.map((t) => battleOdds(s, t, g as Ground))));
    if (all && parseInt(all, 10) >= SURE_DAY) {
      b.ground = b.grounds[0]; b.tactic = 'steady';
      if (!queuePrice(s)) s.pending.push({ eventId: 'battle_crisis', ctx: { v: tell(s, CRISES, 'battleCrisisSeen')?.key ?? '', o: officerFor(s), sure: 1 } });
      return;
    }
  }
  if (b && later && b.grounds.length > 1 && sameOdds(b.grounds.map((g) => bestTactic(s, g as Ground)[1]))) {
    b.ground = b.grounds[0];
    s.pending.push({ eventId: 'battle_deploy', ctx: { v: tell(s, DEPLOYS, 'battleDeploySeen')?.key ?? '' } });
    return;
  }
  s.pending.push({ eventId: 'battle', ctx: { o: nextGroundOpening(s) } });
}

/** How the ground beat opens: the openings come round in turn (no dice), so one never follows itself. */
function nextGroundOpening(s: GameState): number {
  const o = ((s.flags.battleGroundOpen ?? -1) + 1) % 4;
  s.flags.battleGroundOpen = o;
  return o;
}
/** The first sentence of the ground beat: where the enemy is, and the legions and their loyalty, said one of four ways. */
function groundOpening(o: number, foe: string, prov: string, legions: number, loyalty: number): string {
  const legs = `${legions} legion${legions === 1 ? '' : 's'}`;
  switch (o % 4) {
    case 1: return `Your scouts bring word of ${foe}, within a day's march of you in ${prov}. You have ${legs} under you, and their loyalty stands at ${loyalty}.`;
    case 2: return `You have ${foe} in front of you in ${prov}, close enough to see the fires at night. Your ${legs} watch them; their loyalty stands at ${loyalty}.`;
    case 3: return `In ${prov} the two armies have come within sight of each other: ${foe} on one side, your ${legs} on the other, their loyalty at ${loyalty}.`;
    default: return `You have found ${foe} in ${prov}, with ${legs} whose loyalty stands at ${loyalty}.`;
  }
}

export const bestTactic = (s: GameState, g?: Ground): [Tactic, number] =>
  TACTIC_IDS.map((t) => [t, battleOdds(s, t, g)] as [Tactic, number]).reduce((a, b) => (b[1] > a[1] ? b : a));

/** The legate who could take the flank march: your best soldier on the staff. */
export function flankLegate(s: GameState) {
  const all = (s.player.command?.staff ?? []).map((id) => s.people[id]).filter((p) => p?.alive);
  // a legate promised the chance to redeem himself (engine/legates.ts) takes the flank
  return all.find((p) => p!.id === s.sflags.legateRedeem) ?? all.sort((a, b) => stat(b!, 'martial') - stat(a!, 'martial'))[0];
}
const flankOdds = (s: GameState) => { const l = flankLegate(s); return l ? clamp(0.3 + stat(l, 'martial') * 0.04 + (l.id === s.sflags.legateRedeem ? 0.1 : 0), 0.2, 0.95) : 0; };
const drillEdge = (s: GameState) => clamp((avgVeterans(s.player.command!) - 50) / 400, -0.06, 0.12);
/** The man who stood over you when you fell: by custom the saved man crowned his saviour with oak (the corona civica)
 *  and honoured him for life as a father (Polybius 6.39). A debt of gratia that is never quite repaid. */
function civica(s: GameState): string {
  const pool = (s.player.command?.staff ?? []).map((id) => s.people[id]).filter((p) => p?.alive && p.id !== s.playerId);
  const l = pool.length ? pool[Math.floor(rand(s) * pool.length)] : undefined;
  if (!l) return 'A centurion you never learn the name of drags you clear';
  addBond(s, 'gratia', l.id, 'he stood over you with his shield when you fell, and wore the oak crown for it');
  addOpinion(l, 15, 'He saved your life in battle');
  return `${shortName(l)} stands over you with his shield until the line closes. By custom you crown him with oak, and you owe him for your life (gratia)`;
}

// —— the crisis of the day: what each answer trades besides the odds (military.ts fightBattle applies the conduct) ——
/** The reserve thrown in: its men are spent whatever happens, and fresh men run down the beaten enemy. */
export const RESERVE: Conduct = { spent: 3, pursuit: 6 };
export const RESERVE_EDGE = 0.07;
/** Your own sword: the men follow, and remember that they saw you in the front rank. */
export const LEAD: Conduct = { loyalty: 4 };
export const LEAD_EDGE = 0.14;
export const LEAD_DEATH = 0.15; // if the day is lost with you in the front rank
export const LEAD_GLORY = 6; // unhurt
const leadWound = (p: number) => 0.15 + (1 - p) * 0.2;
/** The flank march: an enemy caught between you gives himself up; a legate who comes up late may die with his horsemen. */
export const FLANK_EDGE = 0.12;
export const FLANK_LATE = -0.04;
export const FLANK_FALL = 0.25;
/** captives an enemy caught between you gives up, for each degree of the war's severity, sold to the dealers who follow the army */
export const FLANK_CAPTIVES = 2_000;
/** denarii a head at the camp gate: the glut price of urbsCapta.ts PRICE (not imported: that module's imports reach back to the
 *  actions, which load this one) */
export const CAPTIVE_PRICE = 4;
export const flankCaptives = (s: GameState) => FLANK_CAPTIVES * (warOf(s)?.severity ?? 1);
/** The line holds and does not pursue: half the dead, but the beaten enemy gets away, and half the glory with him. */
export const DRILL: Conduct = { lossMult: 0.5, pursuit: -6, gloryMult: 0.5 };

const tacticOf = (s: GameState) => bat(s)!.tactic as Tactic;
function crisisOdds(s: GameState, extra: number): number {
  const b = bat(s)!;
  return battleOdds(s, b.tactic as Tactic, b.ground as Ground, extra);
}
/** Every victory chance the crisis shows, flank march both ways. */
function crisisShown(s: GameState): number[] {
  const out = [crisisOdds(s, RESERVE_EDGE), crisisOdds(s, LEAD_EDGE), crisisOdds(s, drillEdge(s))];
  if (flankLegate(s)) out.push(crisisOdds(s, FLANK_EDGE), crisisOdds(s, FLANK_LATE));
  return out;
}
/** What a victory takes off the enemy's strength: he cannot fall below 10 (military.ts fightBattle). */
const dropOf = (s: GameState, n: number) => Math.min(n, Math.max(0, (warOf(s)?.enemyStrength ?? 10) - 10));
const strengthDrop = (s: GameState, n: number) => { const d = dropOf(s, n); return d ? `enemy strength −${d}` : 'enemy strength untouched'; };
/** The same against the usual answer's, when they differ. */
const dropVs = (s: GameState, n: number, usual: number) => (dropOf(s, n) === dropOf(s, usual) ? '' : `, ${strengthDrop(s, n)} instead of −${dropOf(s, usual)}`);
const warGain = (g: readonly [number, number]) => (g[0] === g[1] ? `+${g[0]}` : `+${g[0]}–${g[1]}`);

// —— how the scenes are told ——
interface Names { foe: string; Foe: string; place: string; Officer: string; units: string; rough: string }
interface Telling {
  key: string;
  kinds: EnemyKind[];
  /** only on these grounds */
  ground?: Ground[];
  /** only in this age of the army */
  age?: Age[];
  /** only against these peoples (data/world.ts and data/histwars.ts names) */
  foe?: RegExp;
  /** never against these: a people data/warfare.ts files under a way of war that does not fit this telling */
  notFoe?: RegExp;
  /** only when this holds */
  when?: (s: GameState) => boolean;
  text: (n: Names) => string;
}
const GERMANS = /cimbri|teuton|german|goth|alaman|frank|marcomann|quadi|iuthung|vandal|batavian/i;
const BRITONS = /brigant|iceni|silures|caledon|pict|britann/i;
const NUMIDIANS = /numidian|moor|gaetul|jugurtha|quinquegentan/i;
const ARMOURED = /parthian|sarmatian|roxolan|iazyg|alan/i;
const SLAVES = /slave|spartacus|eunus/i;
export const PIRATES = /pirate|sea-raider/i;
/** brigands of the hills and the marshes: the Isaurians, the Ituraeans, Sicily's, the Bucoli of the Nile marshes and
 *  the Bagaudae of Gaul (not the Brigantes of Britain) */
const BRIGANDS = /brigand|bandit|bucoli|bagaud/i;
/** armies that fight as Romans do: the Italian allies of the Social War, Civilis' Batavian cohorts */
const ROMANISED = /italian allies|civilis/i;
/** the enemy of this war in his own words (data/warfare.ts) */
const foeFace = (s: GameState) => warFace(warOf(s)?.name ?? '');
/** the mailed horse and archers of the East, which data/warfare.ts counts as a war-host */
const EASTERN = /persian|palmyren/i;
/** not tribal war-hosts, whatever data/warfare.ts says: no chiefs, champions or chanting wedges */
const CARTHAGE = /hannibal|carthag/i;
const PONTUS = /mithridat|pontic/i;
const NOT_TRIBAL = new RegExp(`${ROMANISED.source}|${EASTERN.source}|${CARTHAGE.source}|${PONTUS.source}`, 'i');
/** kings whose armies data/warfare.ts counts as phalanxes but who had no pikes: Decebalus' Dacians, Cniva's Goths */
const KINGS = /decebalus|cniva/i;
/** the elephants and scythed chariots of the Hellenistic kings */
const bc = (s: GameState) => s.year < 0;

function names(s: GameState, c: Ctx): Names {
  const war = warOf(s);
  const foe = foeOf(war?.name ?? 'the enemy');
  const age = armyAge(s);
  const o = s.people[String(c.o ?? '')];
  const named = o?.alive && (s.player.command?.staff ?? []).includes(o.id);
  return {
    foe, Foe: cap(foe), place: PROVINCES[war?.province ?? '']?.name ?? 'the province',
    Officer: named ? `${age === 'late' ? 'Your tribune' : 'Your legate'} ${shortName(o)}` : age === 'late' ? 'Your senior officer' : 'The senior centurion',
    units: UNITS[age], rough: bat(s)?.ground === 'forest' ? 'trees' : 'rocks',
  };
}
function fits(s: GameState, t: Telling): boolean {
  const war = warOf(s);
  const g = bat(s)?.ground as Ground | undefined;
  const name = war?.name ?? '';
  return t.kinds.includes(warKind(war)) && (!t.ground || (!!g && t.ground.includes(g))) && (!t.age || t.age.includes(armyAge(s)))
    && (!t.foe || t.foe.test(name)) && !t.notFoe?.test(name) && (!t.when || t.when(s));
}
/** Choose how a scene is told, when it is queued: one not yet told, or the one told longest ago (the memory is in s.sflags), so
 *  the same telling never comes twice running. */
function tell(s: GameState, pool: readonly Telling[], memo: string): Telling | undefined {
  const ok = pool.filter((t) => fits(s, t));
  if (!ok.length) return undefined;
  const seen = (s.sflags[memo] ?? '').split(',').filter(Boolean);
  const ago = (k: string) => { const i = seen.indexOf(k); return i < 0 ? Infinity : i; };
  const oldest = Math.max(...ok.map((t) => ago(t.key)));
  const t = pick(s, ok.filter((x) => ago(x.key) === oldest));
  s.sflags[memo] = [t.key, ...seen.filter((k) => k !== t.key)].slice(0, 24).join(',');
  return t;
}
/** The telling a queued scene was given; one queued without (an older save) takes the first that fits. */
const told = (s: GameState, pool: readonly Telling[], c: Ctx) => pool.find((t) => t.key === c.v && fits(s, t)) ?? pool.find((t) => fits(s, t));

/** The crisis of the day: what goes wrong in the middle of the battle. */
export const CRISES: readonly Telling[] = [
  // a war-host: the rush
  { key: 'host_wave', kinds: ['host'], text: (n) => `${n.Foe} have struck your centre like a wave. The front ranks are bending, and the war-cries are so loud the trumpets cannot be heard.` },
  { key: 'host_standard', kinds: ['host'], text: (n) => `In the press at your centre a standard-bearer has gone down, and the standard with him. Men are fighting over it now, and if ${n.foe} carry it off the whole line will know.` },
  { key: 'host_breath', kinds: ['host'], text: (n) => `It has gone on since morning. Both lines have drawn apart a few paces to breathe, leaning on their shields, and in a moment ${n.foe} will come on again. Your men have less left than theirs.` },
  { key: 'host_wedge', kinds: ['host'], notFoe: NOT_TRIBAL, text: (n) => `Their chiefs have found the seam between two of your ${n.units} and are driving a wedge of picked men into it. ${n.Officer} sends a runner: the line will part within the hour.` },
  { key: 'host_dead', kinds: ['host'], notFoe: NOT_TRIBAL, text: (n) => `The rush has not spent itself as the drill-books promise. ${n.Foe} come on over their own dead, and your first line has thrown its last javelins.` },
  { key: 'host_mirror', kinds: ['host'], foe: ROMANISED, text: (n) => `They fight exactly as you do: the same mail, the same short swords, the same drill, and half their officers once served in Roman ranks. Neither line will break first, and yours is tiring. ${n.Officer} asks what you mean to do.` },
  { key: 'host_mail', kinds: ['host'], foe: EASTERN, text: (n) => `Behind a storm of arrows the mailed horsemen of ${n.foe} come on, man and horse cased in iron, and your front rank is going down under their lances.` },
  { key: 'host_punic', kinds: ['host'], foe: CARTHAGE, text: () => 'His Numidian horse have ridden right round your wing, and his Gauls and Spaniards are holding your centre exactly where he wants it. You have the feeling of a man who has walked into a room and heard the door shut behind him.' },
  { key: 'host_falx', kinds: ['host', 'phalanx'], foe: /decebalus|dacian/i, text: () => 'The Dacians have come down on your left with their falxes, long curved blades swung with both hands, that go through a shield and the arm behind it. The men there are giving way.' },
  { key: 'host_wagons', kinds: ['host'], foe: GERMANS, text: (n) => `Behind ${n.foe} stands a wall of wagons, and their women are on it, screaming at their men to win or never come back. The men are fighting like it.` },
  { key: 'host_chariots', kinds: ['host'], foe: BRITONS, text: (n) => `The chariots of ${n.foe} race along your front; the warriors leap down to fight and spring back aboard when they tire. Your first line cannot tell where the next blow will fall.` },
  { key: 'host_trees', kinds: ['host'], ground: ['forest'], text: (n) => `Out of the trees on your flank come more of ${n.foe} than your scouts ever counted. The column is cut in two and fighting both ways.` },
  { key: 'host_ford', kinds: ['host'], ground: ['river'], text: (n) => `Half your army was over the ford when ${n.foe} came down on it. The half on the far bank is fighting with the river at its back.` },
  { key: 'host_slope', kinds: ['host'], ground: ['hills'], text: (n) => `${n.Foe} are coming up the slope at you again and again, and each time they get a little higher. Your javelins are spent.` },
  { key: 'host_lapped', kinds: ['host'], ground: ['plain'], text: (n) => `On the open plain their numbers tell: ${n.foe} have lapped round both ends of your line, and the ${n.units} on the wings are facing outward.` },
  { key: 'host_drill', kinds: ['host'], age: ['late'], text: (n) => `${n.Foe} have locked their shields in the Roman way, and half their front rank once drew Roman pay. They know your drill as well as your own men do.` },
  // the lines relieve one another, as the drill teaches, against a host or a phalanx
  { key: 'lines_manipular', kinds: ['host', 'phalanx'], age: ['manipular'], text: (n) => `The hastati have fought until they can fight no more, and the principes have gone up through the gaps between the maniples to take their place. Still ${n.foe} press, and still the line bends.` },
  { key: 'lines_cohort', kinds: ['host', 'phalanx'], age: ['cohort'], text: (n) => `Your first line of cohorts is spent, and the second has gone up through the gaps to relieve it, as the drill teaches. Still ${n.foe} press, and still the line bends.` },
  { key: 'lines_late', kinds: ['host', 'phalanx'], age: ['late'], text: (n) => `Your front line is spent, and the second has closed up behind it shield to shield. Still ${n.foe} keep coming, and the war-cry is on both flanks now.` },
  // a cavalry people: the ring of riders
  { key: 'horse_round', kinds: ['horse'], text: (n) => `${n.Foe} have found the end of your line and are riding round it. Javelins are falling on the rear ranks, and the baggage is behind them.` },
  { key: 'horse_dust', kinds: ['horse'], text: (n) => `Dust: half your own line is lost in it. Out of it ${n.foe} come in at the gallop wherever a gap shows, and are gone before a javelin can be thrown.` },
  { key: 'horse_sting', kinds: ['horse'], text: (n) => `They will not close. They ride in, throw, wheel away and ride in again, and every pass costs men you cannot replace. ${n.Officer} sends to ask how long the men must stand and take it.` },
  { key: 'horse_thirst', kinds: ['horse'], text: (n) => `The sun is high, the water-skins are empty, and ${n.foe} hold the only water. Men are fainting in the ranks, and the riders circle and wait.` },
  { key: 'horse_bridles', kinds: ['horse'], foe: NUMIDIANS, text: (n) => `${n.Foe} ride without bridles, steering with their knees, and turn faster than any horse of yours. Their javelins come from every side at once, and your line is curling in on itself.` },
  { key: 'horse_arrows', kinds: ['horse'], foe: /parthian/i, text: () => 'The arrows do not stop. Camels are bringing fresh loads up from the rear, and the men cannot hold their shields up all day: every man who lowers his is hit.' },
  { key: 'horse_iron', kinds: ['horse'], foe: ARMOURED, text: (n) => `${n.Foe} have sent in their iron horsemen. Man and horse in mail, they came on at a walk, then at a trot; now they are charging, and your front rank is going down under their lances.` },
  { key: 'horse_ring', kinds: ['horse'], ground: ['plain'], text: (n) => `On the open plain ${n.foe} have thrown a ring of riders round the whole army, just out of javelin range, and they are drawing it tighter.` },
  { key: 'horse_dismount', kinds: ['horse'], ground: ['hills', 'forest'], text: (n) => `Even on this ground they will not close: ${n.foe} have left their horses and gone up among the ${n.rough} above you, and they are shooting down into your ranks.` },
  { key: 'horse_swim', kinds: ['horse'], ground: ['river'], text: (n) => `${n.Foe} are swimming their horses across the river above and below you, and both your flanks are in the air.` },
  // a royal army: the pikes
  { key: 'pikes_push', kinds: ['phalanx'], notFoe: KINGS, text: () => 'The phalanx is pushing your line back step by step. No sword can reach past the pikes, and your centre is giving ground.' },
  { key: 'pikes_wings', kinds: ['phalanx'], notFoe: KINGS, text: (n) => `While the pikes hold your centre fast, the king's hired men, slingers, archers and horse, are working round your flanks. ${n.Officer} has sent for help twice.` },
  { key: 'pikes_king', kinds: ['phalanx'], text: () => 'The king himself has come forward with his guard to where your line is weakest, and his men are fighting under his eyes as they have not fought all day.' },
  { key: 'pikes_chariots', kinds: ['phalanx'], foe: /pontic|mithridates/i, text: () => 'Scythed chariots come at your line at the gallop. The front ranks open to let them through, as the drill teaches, but not all of them in time, and the pikes are coming on behind the chariots.' },
  { key: 'pikes_elephants', kinds: ['phalanx'], when: bc, text: () => 'Elephants have come up against your left. The horses there have bolted, and the men have never seen such beasts.' },
  { key: 'pikes_gaps', kinds: ['phalanx'], ground: ['hills'], notFoe: KINGS, text: (n) => `On the broken slope the phalanx is coming apart where the ground falls away, and the pikemen in the gaps cannot turn their pikes. If your ${n.units} could get in among them...` },
  { key: 'pikes_level', kinds: ['phalanx'], ground: ['plain'], notFoe: KINGS, text: () => 'On the level ground the pikes have not wavered once. Sixteen ranks deep, they walk forward over your dead, and your centre gives ground.' },
  { key: 'king_marsh', kinds: ['phalanx'], foe: /cniva/i, text: (n) => `Your first line drove their first line back, and found the marsh behind it. Now your men are floundering to the waist, and ${n.foe} are coming in on them from both sides.` },
  { key: 'king_hidden', kinds: ['phalanx'], foe: KINGS, text: () => 'The king kept half his army out of sight. Now it is coming over the rise behind your left, his nobles in front, and the men there are turning to face two ways.' },
  // raiders and rebels: the vanishing enemy
  { key: 'raid_baggage', kinds: ['raiders'], text: (n) => `Your baggage is burning: while the ${n.units} fought in front, a band of ${n.foe} came round behind and fell on the mules and the camp servants.` },
  { key: 'raid_knots', kinds: ['raiders'], text: (n) => `${n.Foe} fight in knots of twenty and thirty, each band for itself, and every time your line closes on one, two more fall on its flanks. ${n.Officer} says the battle is coming apart into a hundred little fights.` },
  { key: 'raid_feint', kinds: ['raiders'], text: (n) => `The flight was a trick. Your leading ${n.units} chased them into broken ground, and now ${n.foe} are on three sides of them.` },
  { key: 'raid_water', kinds: ['raiders'], text: (n) => `They filled in the wells along your march and burned the fodder, and now ${n.foe} are falling on your water parties. Your men are fighting thirsty.` },
  { key: 'raid_melt', kinds: ['raiders'], ground: ['hills', 'forest', 'river'], text: (n) => `They are melting away into the rocks and gullies, drawing your ${n.units} after them into ground where your line cannot hold together.` },
  { key: 'raid_gladiators', kinds: ['raiders'], foe: SLAVES, text: () => 'The slaves fight like men with nothing to lose, which they are. A band of gladiators has cut its way into your centre, and your men are afraid of them.' },
  { key: 'raid_ships', kinds: ['raiders'], foe: PIRATES, text: (n) => `Their ships have run up on the beach behind you, and a second band of ${n.foe} is coming ashore at your rear.` },
  { key: 'raid_rocks', kinds: ['raiders'], ground: ['hills'], text: () => 'They are rolling rocks down on your column from the heights, and the rearguard is cut off in a ravine.' },
  { key: 'raid_thickets', kinds: ['raiders'], ground: ['forest'], text: () => 'Every thicket has men in it. Your column is strung out along the track and attacked everywhere at once.' },
  { key: 'raid_current', kinds: ['raiders'], ground: ['river'], text: () => 'They broke at the ford, and your men went after them into the water, where the far bank is steep and the current fast. Now they have turned.' },
  { key: 'raid_open', kinds: ['raiders'], ground: ['plain'], text: (n) => `Caught in the open, ${n.foe} are fighting as cornered men fight, and breaking away toward the hills in knots of twenty and thirty. If they reach them, this war goes on for years.` },
];

/** The deployment: how they come at you. */
export const DEPLOYS: readonly Telling[] = [
  { key: 'host_mass', kinds: ['host'], notFoe: NOT_TRIBAL, text: (n) => `${n.Foe} mass in one enormous wedge, chanting and beating their shields, their chiefs in front.` },
  { key: 'host_boasts', kinds: ['host'], notFoe: NOT_TRIBAL, text: (n) => `Their champions come out in front of the host one by one, to shout insults across the field and show their scars. Behind them ${n.foe} are singing.` },
  { key: 'host_count', kinds: ['host'], text: (n) => `There are more of ${n.foe} than your scouts said, many more. They spread across the whole front and past both your flanks, and the noise of them carries back to the camp.` },
  { key: 'host_dawn', kinds: ['host'], text: (n) => `At first light ${n.foe} are already drawn up across the far side of the field, rank behind rank, and more are still coming in along the roads behind them.` },
  { key: 'host_silent', kinds: ['host'], text: (n) => `${n.Foe} stand in silence and wait for you to come to them. Somewhere behind their line a horn sounds, and then another.` },
  { key: 'host_ring', kinds: ['host'], foe: GERMANS, text: (n) => `${n.Foe} have drawn up their wagons in a great ring behind their line, with the women and children on them to watch.` },
  { key: 'host_cars', kinds: ['host'], foe: BRITONS, text: (n) => `The chariots of ${n.foe} race up and down in front of the host, the drivers showing off, the warriors on the platforms brandishing their spears.` },
  { key: 'host_barritus', kinds: ['host'], age: ['late'], notFoe: EASTERN, text: (n) => `The front rank of ${n.foe} locks shields in the Roman way, and behind it their war-cry swells, low at first, like the sea.` },
  { key: 'host_kin', kinds: ['host'], foe: ROMANISED, text: () => 'They draw up in cohorts as you do, with their standards in front. Across the field men are calling out to friends and cousins by name.' },
  { key: 'host_east', kinds: ['host'], foe: EASTERN, text: (n) => `The line of ${n.foe} is a wall of mailed horsemen, man and horse cased in iron, with archers behind them in their thousands.` },
  { key: 'host_punic_d', kinds: ['host'], foe: CARTHAGE, text: () => 'His Gauls stand in the centre stripped to the waist, his Spaniards beside them in white tunics edged with purple; his Africans hold the wings in Roman armour taken from Roman dead, and the Numidians sit their horses beyond.' },
  { key: 'king_band', kinds: ['phalanx'], foe: KINGS, text: () => 'The king\'s own warriors hold the centre around him, his nobles in front; the rest of his people fill the field on either side, chanting his name.' },
  { key: 'king_stakes', kinds: ['phalanx'], foe: KINGS, text: () => 'The king\'s army waits behind a line of felled trees and sharpened stakes, his banner at the centre and his horsemen out on the wings.' },
  { key: 'horse_circle', kinds: ['horse'], text: () => 'They do not form a line at all. Swarms of riders circle at a distance, waiting for you to move.' },
  { key: 'horse_jeer', kinds: ['horse'], text: (n) => `${n.Foe} trot along your front just out of javelin range, shooting as they go, and laughing at your men.` },
  { key: 'horse_skyline', kinds: ['horse'], text: (n) => `There is nothing to fight: only dust on the skyline of ${n.place}, and now and then a rider on a ridge who looks at you and turns away.` },
  { key: 'horse_wells', kinds: ['horse'], text: () => 'They have fouled the wells for a day\'s march around, and their riders sit their horses on the skyline, letting the heat do their work.' },
  { key: 'horse_light', kinds: ['horse'], foe: NUMIDIANS, text: () => 'Thousands of light horsemen on small, quick horses, riding without bridles, each with a sheaf of javelins, spread out along the hills.' },
  { key: 'horse_mail', kinds: ['horse'], foe: ARMOURED, text: () => 'In the middle of their line, iron men on mailed horses wait in silence, their long lances upright.' },
  { key: 'pikes_hedge', kinds: ['phalanx'], notFoe: KINGS, text: () => 'The phalanx levels its pikes, sixteen ranks deep, a hedge of iron as wide as your whole army.' },
  { key: 'pikes_salute', kinds: ['phalanx'], text: () => 'The king rides along his line in purple among his guards, and the spears go up and down in salute like corn in the wind.' },
  { key: 'pikes_hired', kinds: ['phalanx'], notFoe: KINGS, text: () => 'The pikes hold the centre. On the wings the king has put his hired men: slingers, archers, and horse from half the East.' },
  { key: 'pikes_step', kinds: ['phalanx'], notFoe: KINGS, text: () => 'The phalanx comes on at a walk, in step, its pikes still upright; you hear the tread of it before you see it through the dust.' },
  { key: 'pikes_beasts', kinds: ['phalanx'], when: bc, text: () => 'Scythed chariots wait in front of the phalanx, and elephants on its wings with towers on their backs.' },
  { key: 'raid_high', kinds: ['raiders'], text: () => 'They hold the high ground in loose bands, ready to fight or to scatter.' },
  { key: 'raid_shy', kinds: ['raiders'], text: (n) => `${n.Foe} will not form up at all. Here and there a band shows itself on a ridge, jeers, and is gone.` },
  { key: 'raid_bands', kinds: ['raiders'], text: () => 'Their camp is a ring of carts and stolen cattle. They come out of it in bands, each under its own leader, arguing about who goes first.' },
  { key: 'raid_fires', kinds: ['raiders'], text: () => 'Their fires burned all night on the hills round your camp. This morning the hills are empty, and the bands are waiting somewhere ahead.' },
  { key: 'raid_standards', kinds: ['raiders'], foe: SLAVES, text: () => 'They come on in a mass, carrying the arms of the Roman soldiers they have already beaten, and the standards they took from them.' },
  { key: 'raid_oars', kinds: ['raiders'], foe: PIRATES, text: (n) => `The ships of ${n.foe} lie off the shore with their oars out. The bands on the beach can fight, or take to the sea, as they please.` },
];

/** The end of the day, won. */
const ROUTS: readonly Telling[] = [
  { key: 'won_host', kinds: ['host'], notFoe: NOT_TRIBAL, text: () => 'The war-host breaks all at once, as such hosts do, and the slaughter in the rout is worse than the battle.' },
  { key: 'won_host2', kinds: ['host'], text: (n) => `${n.Foe} break from the rear first: the men at the back are running before the men at the front know the day is lost.` },
  { key: 'won_host3', kinds: ['host'], notFoe: NOT_TRIBAL, text: () => 'Their chiefs die where they stand, and when the chiefs are down the rest go.' },
  { key: 'won_host4', kinds: ['host'], text: () => 'Their line gives way one company after another, in good order at first, and then in none.' },
  { key: 'won_host5', kinds: ['host'], text: () => 'Your horsemen ride down the fugitives until it is too dark to see, and the field and their camp are yours.' },
  { key: 'won_horse', kinds: ['horse'], text: () => 'Caught at last where they cannot ride away, their horsemen are cut down or scattered.' },
  { key: 'won_horse2', kinds: ['horse'], text: (n) => `The ring of riders comes apart into a hundred fleeing bands, and for once it is ${n.foe} who cannot get away.` },
  { key: 'won_horse3', kinds: ['horse'], text: () => 'Their horses are blown at last, and a blown horse cannot outrun a javelin.' },
  { key: 'won_phalanx', kinds: ['phalanx'], notFoe: KINGS, text: () => 'Once the pikes are disordered the legionaries are in among them with the sword, and the phalanx dies where it stands.' },
  { key: 'won_phalanx2', kinds: ['phalanx'], notFoe: KINGS, text: () => 'The pikemen throw down their pikes to run, and a pikeman without his pike is a man with a knife.' },
  { key: 'won_phalanx3', kinds: ['phalanx'], text: () => 'The king\'s guard is the last to break, and the king is seen riding hard for the hills with a handful of horsemen.' },
  { key: 'won_phalanx4', kinds: ['phalanx'], text: () => 'His best men fight on around their standards long after the day is lost, and die there.' },
  { key: 'won_king', kinds: ['phalanx'], foe: KINGS, text: () => 'The king\'s banner goes down, and his army breaks around it and runs for the hills.' },
  { key: 'won_raid', kinds: ['raiders'], text: () => 'This time they cannot slip away: their bands are caught and broken.' },
  { key: 'won_raid2', kinds: ['raiders'], text: (n) => `${n.Foe} scatter, but this time your horsemen are waiting where the paths come out.` },
  { key: 'won_raid3', kinds: ['raiders'], text: () => 'Their leaders are taken alive, and without them the bands fall apart.' },
];
/** The end of the day, lost. */
const DEFEATS: readonly Telling[] = [
  { key: 'lost_host', kinds: ['host'], text: () => 'The rush carries all before it, and your line is swept back over its own camp.' },
  { key: 'lost_host2', kinds: ['host'], text: (n) => `The line goes in three places at once, and ${n.foe} are through and among the baggage before the trumpets can sound the retreat.` },
  { key: 'lost_host3', kinds: ['host'], text: () => 'Your men give ground, then more, then turn; only the rampart of the camp stops the rout.' },
  { key: 'lost_horse', kinds: ['horse'], text: () => 'Riders are everywhere, and the retreat becomes a running fight back to the camp.' },
  { key: 'lost_horse2', kinds: ['horse'], text: (n) => `You fall back on the camp in a square, with ${n.foe} riding round it all the way, and every mile of it costs men.` },
  { key: 'lost_horse3', kinds: ['horse'], text: () => 'The square holds until dusk, and then it does not.' },
  { key: 'lost_phalanx', kinds: ['phalanx'], notFoe: KINGS, text: () => 'The hedge of pikes pushes on and on until your line comes apart.' },
  { key: 'lost_phalanx2', kinds: ['phalanx'], notFoe: KINGS, text: () => 'The pikes never stop coming. Your centre goes back, and back, and then it breaks.' },
  { key: 'lost_phalanx3', kinds: ['phalanx'], text: () => 'The king\'s horse fall on your flank while his foot hold your front, and the army comes apart between them.' },
  { key: 'lost_phalanx4', kinds: ['phalanx'], text: () => 'The king\'s guard breaks through your centre, and the army comes apart around the gap.' },
  { key: 'lost_king', kinds: ['phalanx'], foe: KINGS, text: () => 'The king\'s men are round both your flanks before your second line can deploy, and by evening his warriors are stripping your dead.' },
  { key: 'lost_raid', kinds: ['raiders'], text: (n) => `Your ${n.units} are scattered among the rocks, and each is fought alone.` },
  { key: 'lost_raid2', kinds: ['raiders'], text: () => 'By evening you have lost the track, a good part of the baggage, and more men than you can count.' },
  { key: 'lost_raid3', kinds: ['raiders'], text: (n) => `${n.Foe} are everywhere and nowhere, and your ${n.units} are cut up one by one in ground that belongs to them.` },
];

/** A legate to name in the crisis of the day: not the one who would take the flank march, if there is another. */
function officerFor(s: GameState): string {
  const fl = flankLegate(s);
  const others = (s.player.command?.staff ?? []).map((id) => s.people[id]).filter((p) => p?.alive && p.id !== fl?.id);
  return others.length ? pick(s, others)!.id : '';
}

/** The verdict of the field, with a line for how it ended. */
export function decide(s: GameState, extra: number, line: string, conduct: Conduct = {}, atSea?: string): { won: boolean; text: string } {
  const b = bat(s)!;
  const n = names(s, {});
  const r = fightBattle(s, b.tactic as Tactic, extra, conduct);
  const end = atSea === undefined ? tell(s, r.won ? ROUTS : DEFEATS, 'battleEndSeen') : undefined;
  const ending = atSea !== undefined ? atSea : end ? end.text(n) : r.won ? 'The enemy line breaks and flees.' : 'Your line buckles and the legions fall back in disorder.';
  return { won: r.won, text: fx.join(line, ending, r.text) };
}

/** The peace a war under a power's name ends in at your own tent, filled in by engine/foreign.ts, which this module
 *  cannot import without a cycle through engine/actions.ts (R482). `power`: the power whose beaten would come to your
 *  tent for terms the moment this war ends, if any; `hint`: what those terms would give; `open`: after endWar, tell the
 *  war's peace and queue its one terms scene, true if it comes. Unfilled, a war ends in the treaty alone. */
export const campTerms: {
  power?: (s: GameState, war: War) => string | undefined;
  hint?: (s: GameState, war: War) => string;
  open?: (s: GameState, war: War, how: 'treaty' | 'deditio') => boolean;
} = {};

// Pirates and brigands are not a people to swear a treaty with or to pay tribute: they give up their ships or their
// strongholds and the captives they hold for ransom, and the men are settled on land far from the sea or the hills, as
// Pompey settled the pirates who gave themselves up to him in the half-empty towns of Cilicia, at Soli, which he
// renamed Pompeiopolis, and at Dyme in Achaea (Plutarch, Pompey 28), and as the consuls of 180 BC brought the Apuan
// Ligurians down from their hills to the plain of Samnium (Livy 40.38). Rebel slaves give up their arms and their
// leaders, and the rest go back to their masters (R482).
interface Pact { foe: RegExp; label: string; done: (foe: string) => string }
const PACTS: Pact[] = [
  { foe: PIRATES, label: 'Grant them terms: their ships and captives given up, and the men settled inland.',
    done: (f) => `${cap(f)} give up their ships, their yards and the captives they held for ransom, and you settle the men on land far from the sea, in half-empty towns that want farmers, where an oar is no use to them. The coast is quiet for the first time in years` },
  { foe: BRIGANDS, label: 'Grant them terms: their captives and strongholds given up, and the men settled in the plain.',
    done: (f) => `${cap(f)} bring down the captives they held for ransom and open their strongholds to your men, and you settle them on land in the plain, far from the paths and the hiding places they know, with seed for a year and a veteran to watch them. The roads are safe again` },
  { foe: SLAVES, label: 'Grant them terms: their arms and their leaders given up, and the rest sent back to their masters.',
    done: (f) => `${cap(f)} pile their arms before your tribunal and hand over the men who led them; the rest go back in chains to the estates they fled, and their masters bless your name. The rising is over` },
];
// Raiders from beyond a frontier with no court to treat with (the Moors, the Gaetuli, the Saracens) give hostages and
// swear to keep their young men at home, as the chiefs of the Quadi and the Sarmatians swore to Constantius and gave him
// their sons (Ammianus 17.12.11–21); a province's
// own rising gives up its arms and its leaders, and its towns are fined (consultant review 37: not "tribute, hostages
// and their arms" from either).
const RAIDERS = /\b(?:moorish|numidian|saracen) raiders\b|gaetul|quinquegentan/i;
const RISING = /^rebels of |\brebels\b/i;
PACTS.push(
  { foe: RAIDERS, label: 'Grant them terms: hostages from their chiefs, and an end to the raids.',
    done: (f) => `${cap(f)} send the sons of their chiefs to your camp as hostages, and their elders swear to keep their young men out of the province. The farms along the frontier are quiet again` },
  { foe: RISING, label: 'Grant them terms: their arms and their leaders given up, and their towns fined.',
    done: (f) => `${cap(f)} pile their arms before your tribunal and give up the men who led them, and their towns pay a fine for the rising. The province is quiet` },
);
const pactOf = (name: string): Pact | undefined => PACTS.find((p) => p.foe.test(name));
/** The oath of a treaty with a people that has no court and no pact of its own: the fetials' slaughtered pig in the
 *  Republic (Livy 1.24.7–9), and under the emperors a peace written down and sent to Caesar, with no pig in the camp
 *  (consultant review 37: not at a Christian emperor's court in AD 346). */
const oathLine = (s: GameState): string => (s.year < -27 ? 'The treaty is sworn over a slaughtered pig, in the old way.' : 'Their chiefs swear the peace by their own gods, and its terms are written down and sent to Caesar.');
const envoysWar = (s: GameState, c: Ctx): War | undefined => s.world.wars.find((x) => x.id === String(c.war));
/** The envoys' war is a power's, and its beaten would wait in your tent for your terms. */
const campPower = (s: GameState, c: Ctx): boolean => { const w = envoysWar(s, c); return !!w && !!campTerms.power?.(s, w); };

const EV: Record<string, EventDef> = {
  // your war cannot end on battles alone: a stronghold, or terms (engine/military.ts monthlyWars)
  enemy_envoys: {
    id: 'enemy_envoys', image: '🕊',
    valid: (s, c) => !!s.world.wars.find((x) => x.id === String(c.war)) && s.player.command?.war === String(c.war),
    title: (s, c) => `Envoys from ${foeName(s.world.wars.find((w) => w.id === String(c.war))?.name ?? 'the enemy')}`,
    text: (s, c) => { const w = s.world.wars.find((x) => x.id === String(c.war)); return `Men with olive branches come to your camp: envoys of ${foeName(w?.name ?? 'the enemy')}. They have lost ${s.player.command?.campaign?.wins ?? 0} battles to you, and they ask on what terms Rome will have peace.\n\nA treaty ends the war now. Otherwise it goes on until you take one of their strongholds.`; },
    options: [
      // one war, one peace (R482): a power's beaten wait in your tent for the terms scene (engine/foreign.ts termsAtCamp),
      // which pays the peace's rewards; pirates, brigands and rebel slaves make their own kind of peace (PACTS)
      { label: 'Grant them terms: tribute, hostages and their arms.',
        labelFn: (s, c) => (campPower(s, c) ? 'Grant them peace, and dictate its terms in your own tent.' : pactOf(envoysWar(s, c)?.name ?? '')?.label ?? 'Grant them terms: tribute, hostages and their arms.'),
        hint: (s, c) => { const w = envoysWar(s, c); return w && campPower(s, c) && campTerms.hint ? `The war ends now, won, and they wait in your tent for your terms: ${campTerms.hint(s, w)}` : 'The war ends now, won: dignitas +6 (a treaty is less glorious than a surrender, +15)'; },
        effect: (s, c) => {
          const w = envoysWar(s, c);
          if (!w) return 'They have gone.';
          endWar(s, w, true);
          if (campTerms.open?.(s, w, 'treaty')) return 'You grant them peace, and the war is won. Their envoys stay in your tent to hear its terms.';
          const pact = pactOf(w.name);
          return fx.join(pact ? pact.done(foeOf(w.name)) : `${oathLine(s)} ${cap(foeOf(w.name))} are at peace with Rome.`, fx.dignitas(s, 6));
        } },
      { label: 'Demand their surrender into the faith of the Roman people.', hint: (s, c) => `Martial check ${pct(fx.checkChance(s, 'martial', 9))}: they give themselves up and the war is won (dignitas +15)${campPower(s, c) ? ', and their terms are yours to set at once' : ''}; otherwise they go home to fight on, stronger (enemy strength +6)`,
        effect: (s, c) => {
          const w = s.world.wars.find((x) => x.id === String(c.war));
          if (!w) return 'They have gone.';
          // a power's beaten wait in your tent for their terms, the next scene (engine/foreign.ts termsAtCamp)
          if (fx.roll(s, fx.checkChance(s, 'martial', 9))) { endWar(s, w, true); campTerms.open?.(s, w, 'deditio'); return fx.join((NOT_TRIBAL.test(w.name) ? 'Their officers' : 'Their chiefs') + ' come to your tribunal and lay their swords at your feet: deditio, unconditional surrender.', fx.dignitas(s, 15)); }
          w.enemyStrength = Math.min(100, w.enemyStrength + 6);
          return 'They will not give themselves up to be sold. The envoys go home, and the war goes on. (Enemy strength +6)';
        } },
      { label: 'Send them away: Rome does not treat with an enemy in arms.', hint: () => 'Legion loyalty +3; take a stronghold to end it',
        effect: (s) => { const cmd = s.player.command!; cmd.loyalty = clamp(cmd.loyalty + 3, 0, 100); return 'The men cheer. They want the plunder of a sack, not a treaty. (Loyalty +3)'; } },
    ],
  },
  battle: {
    id: 'battle', image: '🗺',
    valid: (s) => !!warOf(s) && !!bat(s),
    title: (s) => `Battle Against ${foeName(warOf(s)?.name ?? 'the enemy')}: the Ground`,
    text: (s, c) => {
      const cmd = s.player.command!;
      const war = warOf(s)!;
      const kind = warFace(war.name);
      const b = bat(s)!;
      const forced = b.grounds.length === 1 && (cmd.campaign?.advance ?? 0) < 20;
      const stall = !war.hist && !war.stronghold && war.progress >= 80 ? '\n\nBattles alone will not finish this war now: take one of their strongholds (Besiege a Stronghold), or wait for their envoys.' : '';
      const same = b.grounds.length > 1 ? sameOdds(b.grounds.map((g) => bestTactic(s, g as Ground)[1])) : '';
      const any = same ? ` On any of them your best tactic gives you the same chance (${same}): the ground will not decide this battle.` : '';
      return `${groundOpening(Number(c.o ?? 0), foeName(war.name), PROVINCES[war.province]?.name ?? 'the province', cmd.legions, cmd.loyalty)} They are ${kind.name}. ${kind.desc}\n\n${forced ? 'You have not advanced far enough into their country to choose where to fight: they have chosen, and chosen well. (Advance into enemy country first, and your scouts find you ground.)' : `Your scouts have found ${b.grounds.length} places where you could make them fight.${any}`}${stall}`;
    },
    options: [
      ...[0, 1, 2].map((i) => ({
        label: 'Fight here.',
        labelFn: (s: GameState) => { const g = bat(s)?.grounds[i] as Ground | undefined; return g ? `${GROUNDS[g].name}: ${units(s, GROUNDS[g].desc)}` : ''; },
        hidden: (s: GameState) => !bat(s)?.grounds[i],
        blocked: (s: GameState) => (bat(s)?.grounds[i] ? null : 'No such ground.'),
        hint: (s: GameState) => {
          const g = bat(s)?.grounds[i] as Ground;
          const odds = TACTIC_IDS.map((t) => battleOdds(s, t, g));
          const top = Math.max(...odds);
          return `Best tactic here: ${either(TACTIC_IDS.filter((_t, k) => pct(odds[k]) === pct(top)).map((t) => TACTICS[t].name))}, ${pct(top)}`;
        },
        effect: (s: GameState) => {
          const b = bat(s)!;
          b.ground = b.grounds[i];
          s.pending.unshift({ eventId: 'battle_deploy', ctx: { v: tell(s, DEPLOYS, 'battleDeploySeen')?.key ?? '' } });
          return `You draw up the army on ${GROUNDS[b.ground as Ground].name.toLowerCase()}.`;
        },
      })),
      {
        label: 'Stay in camp, and wait for better ground.',
        hint: () => 'Supply −8, loyalty −3; your scouts look again (once a battle)',
        hidden: (s) => !!bat(s)?.waited,
        blocked: (s) => (bat(s)?.waited ? 'You have already waited once.' : (s.player.command?.campaign?.supply ?? 0) < 10 ? 'The army is too hungry to wait.' : null),
        effect: (s) => {
          const cmd = s.player.command!;
          const b = bat(s)!;
          if (cmd.campaign) cmd.campaign.supply = clamp(cmd.campaign.supply - 8, 0, 100);
          cmd.loyalty = clamp(cmd.loyalty - 3, 0, 100);
          b.grounds = (cmd.campaign?.advance ?? 0) < 20 && chance(s, 0.5) ? b.grounds : shuffle(s, [...GROUND_IDS]).slice(0, 2);
          b.waited = true;
          s.pending.unshift({ eventId: 'battle', ctx: { o: nextGroundOpening(s) } });
          return 'Days of manoeuvre, and grumbling in the ranks. (Supply −8, loyalty −3)';
        },
      },
    ],
  },
  battle_deploy: {
    id: 'battle_deploy', image: '⚔',
    valid: (s) => !!warOf(s) && !!bat(s)?.ground,
    title: () => 'The Deployment',
    text: (s, c) => {
      const b = bat(s)!;
      const t = told(s, DEPLOYS, c);
      const same = sameOdds(TACTIC_IDS.map((x) => battleOdds(s, x)));
      return `${units(s, GROUNDS[b.ground as Ground].desc)} ${t ? t.text(names(s, c)) : units(s, foeFace(s).deploy)}\n\nHow will you fight?${same ? `\n\nWhatever you choose, the odds are the same (${same}): the tactic decides what the day wins, and what it costs.` : ''}`;
    },
    options: TACTIC_IDS.map((t) => ({
      label: `${TACTICS[t].name}: ${TACTICS[t].desc}`,
      labelFn: (s: GameState) => `${TACTICS[t].name}: ${tacticDesc(s, t)}`,
      // what a general would weigh, in a line; every figure of it stands in `details` (R711)
      hint: (s: GameState) => {
        const st = battleStakes(s, t), [wl, wh] = legionLosses(true, TACTICS[t].spread), [ll, lh] = legionLosses(false, TACTICS[t].spread);
        return `${pct(battleOdds(s, t))} victory: dignitas +${st.glory}, each legion −${wl}–${wh} strength; otherwise defeat: dignitas −${st.shame}, each legion −${ll}–${lh} strength`;
      },
      details: (s: GameState) => {
        const st = battleStakes(s, t);
        const [wl, wh] = legionLosses(true, TACTICS[t].spread);
        const [ll, lh] = legionLosses(false, TACTICS[t].spread);
        const salute = saluteOpen(s, t) ? `; ${pct(SALUTE_ODDS)} the legions hail you Imperator (dignitas +${SALUTE_DIGNITAS})` : '';
        return `${pct(battleOdds(s, t))} victory, before the crisis of the day; dignitas +${st.glory}, the war ${warGain(st.gain)}, ${strengthDrop(s, st.broken)}, each legion −${wl}–${wh} strength${salute}; otherwise defeat; dignitas −${st.shame}, the war −${st.loss[0]}–${st.loss[1]}, each legion −${ll}–${lh} strength, ${pct(ROUT_WOUND * TACTICS[t].spread)} you are wounded in the rout (health −${ROUT_HEALTH})`;
      },
      effect: (s: GameState) => {
        bat(s)!.tactic = t;
        // a day that is his whatever he does asks what it costs, and whom (engine/battlePrice.ts, R559)
        const sure = sameOdds(crisisShown(s));
        if (sure && parseInt(sure, 10) >= 80 && queuePrice(s)) return `The trumpets sound: ${TACTICS[t].name.toLowerCase()}.`;
        s.pending.unshift({ eventId: 'battle_crisis', ctx: { v: tell(s, CRISES, 'battleCrisisSeen')?.key ?? '', o: officerFor(s) } });
        return `The trumpets sound: ${TACTICS[t].name.toLowerCase()}.`;
      },
    })),
  },
  battle_crisis: {
    id: 'battle_crisis', image: '🔥',
    valid: (s) => !!warOf(s) && !!bat(s)?.tactic,
    title: () => 'The Crisis of the Day',
    text: (s, c) => {
      const t = told(s, CRISES, c);
      const same = sameOdds(crisisShown(s));
      const verdict = !same ? '' : parseInt(same, 10) >= 50
        ? `\n\nThe day is yours whatever you do (${same} on every choice): the question is what it costs.`
        : `\n\nThe day is lost whatever you do (${same} on every choice): the question is what you save from it.`;
      const known = c.sure ? `Nobody asks you any more where to stand. It is ${units(s, GROUNDS[bat(s)!.ground as Ground].desc.toLowerCase().replace(/\.$/, ''))}, and the line goes out as it has gone out each time, and holds.\n\n` : '';
      return `${known}${t ? t.text(names(s, c)) : units(s, foeFace(s).crisis)}\n\nYour chance now: ${pct(crisisOdds(s, 0))}.${verdict}`;
    },
    options: [
      {
        label: 'Send in the reserve.',
        labelFn: (s) => reserveOf(s).label,
        hint: (s) => `Victory ${pct(crisisOdds(s, RESERVE_EDGE))}; every legion −${RESERVE.spent} strength, win or lose; if you win, fresh men for the pursuit`,
        details: (s) => {
          const t = tacticOf(s), base = battleStakes(s, t), st = battleStakes(s, t, RESERVE);
          return `Victory ${pct(crisisOdds(s, RESERVE_EDGE))}; strength −${RESERVE.spent} in every legion, win or lose; if you win, fresh men for the pursuit: the war ${warGain(st.gain)} instead of ${warGain(base.gain)}${dropVs(s, st.broken, base.broken)}`;
        },
        effect: (s) => { const goes = reserveOf(s).goes; s.flags.reserveTold = (s.flags.reserveTold ?? 0) + 1; return decide(s, RESERVE_EDGE, goes, RESERVE).text; },
      },
      {
        label: 'Take the standard and lead them in yourself.',
        hint: (s) => { const p = crisisOdds(s, LEAD_EDGE); return `Victory ${pct(p)}; ${pct((1 - p) * LEAD_DEATH)} you are killed${heirNote(s)}; about ${pct(leadWound(p))} you are wounded; unhurt, dignitas +${LEAD_GLORY}`; },
        details: (s) => { const p = crisisOdds(s, LEAD_EDGE); return `Victory ${pct(p)}; ${pct((1 - p) * LEAD_DEATH)} you are killed${heirNote(s)}; about ${pct(leadWound(p))} you are wounded (health −15), and the officer who saves you is owed as a father (gratia); unhurt, dignitas +${LEAD_GLORY}; win or lose, legion loyalty +${LEAD.loyalty} more: they saw you in the front rank`; },
        effect: (s) => {
          const p = crisisOdds(s, LEAD_EDGE);
          const { won, text: out } = decide(s, LEAD_EDGE, 'You seize a standard and go forward on foot. The men cannot let their general die alone.', LEAD);
          if (!won && chance(s, LEAD_DEATH)) { playerDies(s, 'leading his legions into the enemy line'); return `${out} You do not come back from the front rank.`; }
          if (chance(s, leadWound(p))) return fx.join(out, 'You are wounded in the press.', fx.health(s, -15), fx.addTrait(s, 'scarred'), civica(s));
          return fx.join(out, fx.dignitas(s, LEAD_GLORY));
        },
      },
      {
        label: 'Send your legate round their flank.',
        labelFn: (s) => { const l = flankLegate(s); return l ? `Send ${shortName(l)} round their flank with the cavalry.` : 'Send a legate round their flank.'; },
        hidden: (s) => !flankLegate(s),
        blocked: (s) => (flankLegate(s) ? null : 'You have no legate to send.'),
        hint: (s) => {
          const ok = crisisOdds(s, FLANK_EDGE), late = crisisOdds(s, FLANK_LATE);
          return pct(ok) === pct(late)
            ? `Victory ${pct(ok)} either way; ${pct(flankOdds(s))} he gets round in time, with captives to sell; if he is late, ${pct(FLANK_FALL)} he falls`
            : `${pct(flankOdds(s))} he gets round in time: victory ${pct(ok)}, and captives to sell; otherwise victory ${pct(late)}, and ${pct(FLANK_FALL)} he falls`;
        },
        details: (s) => {
          const l = flankLegate(s);
          const ok = crisisOdds(s, FLANK_EDGE), late = crisisOdds(s, FLANK_LATE);
          const n = flankCaptives(s);
          const gain = `${num(n)} captives sold to the dealers (+${fmtMoney(n * CAPTIVE_PRICE)} denarii)`;
          const fall = neededByHistory(s, l) ? 'he comes up when it is over' : `${pct(FLANK_FALL)} he falls with his horsemen${l?.familyId === s.playerFamilyId ? ' (your own kinsman)' : ''}`;
          return pct(ok) === pct(late)
            ? `Victory ${pct(ok)} either way. ${pct(flankOdds(s))} he gets round in time: if you win, the enemy is caught between you, ${gain}; if he is late, ${fall}`
            : `${pct(flankOdds(s))} he gets round in time: victory ${pct(ok)}, and if you win, ${gain}; otherwise victory ${pct(late)}, and ${fall}`;
        },
        effect: (s) => {
          const l = flankLegate(s)!;
          const odds = flankOdds(s);
          const n = flankCaptives(s);
          if (l.id === s.sflags.legateRedeem) delete s.sflags.legateRedeem;
          if (fx.roll(s, odds)) {
            const r = decide(s, FLANK_EDGE, `${shortName(l)} appears on their flank at the worst moment for them.`);
            return r.won ? fx.join(r.text, `Caught between you, ${num(n)} of them throw down their arms, and the dealers who follow the army pay ${CAPTIVE_PRICE} denarii a head (${fx.money(s, n * CAPTIVE_PRICE)})`) : r.text;
          }
          const r = decide(s, FLANK_LATE, `${shortName(l)} loses his way in the broken ground, and comes up too late.`);
          if (!chance(s, FLANK_FALL) || neededByHistory(s, l)) return r.text;
          killPerson(s, l, ', killed leading the flank march');
          return fx.join(r.text, `${shortName(l)} does not come back: he fell with his horsemen on the far side of the field.`);
        },
      },
      {
        label: 'Hold, and trust the drill.',
        hint: (s) => `Victory ${pct(crisisOdds(s, drillEdge(s)))}; half the losses, either way; if you win, half the glory, and the enemy gets away`,
        details: (s) => {
          const t = tacticOf(s), sp = TACTICS[t].spread, base = battleStakes(s, t), st = battleStakes(s, t, DRILL);
          const [a, b] = legionLosses(true, sp, DRILL), [c, d] = legionLosses(false, sp, DRILL);
          return `Your legions' experience decides it: victory ${pct(crisisOdds(s, drillEdge(s)))}; half the losses (each legion −${a}–${b} strength if you win, −${c}–${d} if you lose); if you win, the enemy gets away: the war ${warGain(st.gain)} instead of ${warGain(base.gain)}${dropVs(s, st.broken, base.broken)}, dignitas +${st.glory} instead of +${base.glory}`;
        },
        effect: (s) => decide(s, drillEdge(s), drillEdge(s) > 0
          ? `The ${centurions(s)} close the gaps without being told. This is what the drill is for: the line holds, and does not go after them.`
          : `Raw troops waver; the ${centurions(s)} do what they can, and the line holds where it stands.`, DRILL).text,
      },
    ],
  },
};
Object.assign(EVENTS, EV);
field.decide = decide; field.odds = crisisOdds; field.foe = (s) => foeOf(warOf(s)?.name ?? 'the enemy');

/** The ground a battle is fought on, for the bots: the one with the best odds. */
export function bestGroundIndex(s: GameState): number {
  const b = bat(s);
  if (!b) return 0;
  let best = 0;
  b.grounds.forEach((g, i) => { if (bestTactic(s, g as Ground)[1] > bestTactic(s, b.grounds[best] as Ground)[1]) best = i; });
  return best;
}
export function bestTacticIndex(s: GameState): number {
  const b = bat(s);
  return TACTIC_IDS.indexOf(bestTactic(s, b?.ground as Ground | undefined)[0]);
}
