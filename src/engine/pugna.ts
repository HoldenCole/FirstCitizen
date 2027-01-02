// Between a life and a battle that is played (R719): which scene of battle is a game, how the field is set from the man's
// army, his gifts and his friends, and what the end of the play does to his life. The games are engine/acies.ts (the general,
// and an officer with his cohorts) and engine/ordo.ts (a man in the ranks); the screen is ui/fieldGame.tsx. What a day gives
// and takes is still said by the modules that always said it (battle.ts, histwars.ts, soldier.ts, provinces.ts, eraEvents.ts, purple.ts).
//
// The rails: a day that history lost is lost as often as it was before there was a game, and that is settled before the first
// order (Acies.fate): then only the men are his to save. In the ranks the day was decided when the scene was queued.
// Nothing here runs unless the window asks for it: bots and old saves answer the scenes as they always have.
import type { GameState, PendingEvent, Person } from './types';
import { cleanPending, EVENTS, resolveEvent, type EventOption } from './events';
import { battleOdds, type Conduct, type Tactic } from './military';
import { left, newObsidio, takeTurn as siegeTurn, type Move, type Obsidio, type Setup as SiegeSetup, type Way } from './obsidio';
import * as Sea from './navalia';
import { classisDone, classisOdds } from './imperial';
import { bestGroundIndex, bestTactic, bestTacticIndex, CAPTIVE_PRICE, decide, FLANK_FALL, flankCaptives, flankLegate, LEAD, LEAD_DEATH, LEAD_GLORY, PIRATES, RESERVE } from './battle';
import { priceDone, priceMan } from './battlePrice';
import { chapterBest, chapterPlayed } from './histwars';
import { cwBattleOdds, cwFought } from './eraEvents';
import { purpleFought } from './purple';
import { comrade, comradeOdds, fightPlayed, forwardOdds, isWall, leadOdds, stanceKind } from './soldier';
import { dayFor, staffOdds, staffPlayed, stormDone, stormOdds } from './provinces';
import { nickOf } from './soldierState';
import { isBattleChapter, stageView, type BattleGround, type FoeLook } from './stage';
import { inTheRank, tentFallen, tentHurt } from './papilio';
import { nameOf } from './usus';
import { noteDeeds, clearer, edge, grown, knowsTraps, noteFight, seesFar } from './manus';
import { aimMet, deathOf, doDeed, fightOn, newOrdo, talkOf, wiseDeed, type Deed, type Ordo } from './ordo';
import { foretold, playPlain } from './conquest/augur';
import { sound, strike, type Certamen, type Mine } from './conquest/duel';
import { beginSingle, endSingle, singleOdds } from './provocatio';
import { alive, layOf, newAcies, OWN_SENSE, takeTurn, tide, type Acies, type Land, type Order, type Setup, type Style } from './acies';
import { GROUNDS, type Ground } from '../data/warfare';
import { HIST_BY_ID } from '../data/histwars';
import { neededByHistory } from './historyLock';
import { killPerson, playerDies } from './family';
import { absMonth } from './courts';
import { player, shortName, stat } from './util';
import { TRAITS } from '../data/traits';
import { chance, clamp, rand, randInt } from './rng';
import { famed, taught } from './consuetudo';
import { newGreat, publius } from './conquest/pugnae';
import { battleOf, type BattleId } from '../data/conquest/battles';
import { askOdds, deathAt, endPost, HEADS, postFor, saidOf, stoodAt, stoodIn } from './locus';
import type { Wits } from './mens';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
export type PugnaKind = 'legions' | 'cohorts' | 'ranks' | 'siege' | 'sea' | 'single' | /** one place in another man's line (R843) */ 'post';
/** the great days, which are never settled by themselves */
const GREAT: ReadonlySet<PugnaKind> = new Set(['legions', 'siege', 'sea', 'single']);
export interface Pugna {
  /** the scene it stands for, so that it is never carried into another */
  ev: string; on: number; war?: string;
  kind: PugnaKind; a?: Acies; o?: Ordo; /** a siege (engine/obsidio.ts) */ b?: Obsidio; /** a battle at sea (engine/navalia.ts) */ n?: Sea.Navalia; /** one man against one, between the lines (engine/provocatio.ts, R791) */ d?: Certamen;
  /** the young man on the left, and the legate with the horse on the right */
  young?: string; legate?: string;
  /** the chance that the day began from, for whoever leaves the rest of it to his officers; `cast`: history's roll is behind it already (R746) */
  p?: number; cast?: true;
  /** the great battle that it is, and his place in it (engine/locus.ts, R843) */ post?: { id: BattleId; me: 0 | 1; lane: number; line: string };
  ground?: string; look: { ground: BattleGround; foe: FoeLook; /** in Conquest the men on this side need not be Romans */ us?: FoeLook; year: number; winter?: boolean; dry?: boolean | 'vines' };
}
const OPEN_FIELD: ReadonlySet<string> = new Set(['plain', 'hills', 'river', 'forest', 'pass', 'lake', 'desert', 'marsh']);
const chapterOf = (id: string): [string, string] | undefined => { const m = /^hwc_([^_]+)_(.+)$/.exec(id); return m ? [m[1], m[2]] : undefined; };

/** A war with pirates is fought on the water. */
const atSea = (s: GameState): boolean => PIRATES.test(s.world.wars.find((w) => w.id === s.player.command?.war)?.name ?? '');
/** Which game the scene is, if it is one. */
export function battleKind(s: GameState, pe: PendingEvent | undefined = s.pending[0]): PugnaKind | undefined {
  if (!pe || s.gameOver) return undefined;
  const id = pe.eventId, p = s.player;
  if (id !== 'staff_battle' && s.pugna?.kind === 'post' && s.pugna.ev === id && s.pugna.on === absMonth(s)) return 'post'; // he has taken his place: before that it is a scene like any other
  if (id === 'battle' || id === 'battle_deploy') return !p.command?.battle ? undefined : atSea(s) ? 'sea' : 'legions';
  if (id === 'classis_pugna') return 'sea';
  if (id === 'prov_single') return 'single';
  if (id === 'cw_battle' || id === 'purple_battle') return p.command ? 'legions' : undefined;
  if (isBattleChapter(id)) {
    const at = chapterOf(id);
    if (!at || !p.command || chapterBest(s, at[0], at[1]).p <= 0) return undefined;
    const ground = stageView(s, pe)?.look.ground ?? '';
    return OPEN_FIELD.has(ground) ? 'legions' : (ground === 'walls' || ground === 'rampart') && id !== 'hwc_lucullus_chalcedon' ? 'siege' : undefined; // a landing keeps its scene, and so does the road to Chalcedon
  }
  if (id === 'siege_storm') return p.command?.campaign?.siege ? 'siege' : undefined;
  if (id === 'soldier_fight' || id === 'soldier_battle') return p.soldier ? 'ranks' : undefined;
  if (id === 'staff_battle') return !p.staffPost ? undefined : pe.ctx.walls ? 'ranks' : 'cohorts';
  return undefined;
}
/** months between two small fights that are played */
const APART = 10;
/** A man whose fights are all played has asked for them: two in a summer, not one (R725). */
const APART_ASKED = 4;
/** A fight that is not worth the playing: a small one soon after another, or a beaten people's last stand against an old hand. It is
 *  settled, and told in one line. */
export function foregone(s: GameState, pe: PendingEvent | undefined = s.pending[0]): boolean {
  if (!pe) return false;
  if (pe.eventId === 'battle_crisis') return !!pe.ctx.sure;
  if (pe.ctx.mine) return false; // one that he asked for, or that he has waited for long enough (engine/castra.ts, R892)
  const k = battleKind(s, pe);
  if (!k || GREAT.has(k) || (pe.ctx.hw && pe.ctx.ch) || (pe.eventId === 'staff_battle' && dayFor(s, pe.ctx))) return false;
  return !pugnaNow(s) && absMonth(s) - (s.flags.pugnaAt ?? -1e9) < (s.player.soldier?.tent && s.flags.fightDetail ? APART_ASKED : APART);
}

/** The battle on the field now, if it belongs to the scene that is asked. */
export function pugnaNow(s: GameState): Pugna | undefined {
  const g = s.pugna, pe = s.pending[0];
  return g && pe && g.ev === pe.eventId && g.on === absMonth(s) && g.war === (pe.ctx.war === undefined ? undefined : String(pe.ctx.war)) ? g : undefined;
}
/** The places he may choose between, and his chance on each: only before a battle of his own choosing. */
export function groundsNow(s: GameState): { id: Ground; name: string; p: number }[] {
  const b = s.player.command?.battle;
  if (s.pending[0]?.eventId !== 'battle' || !b || pugnaNow(s) || atSea(s)) return [];
  return b.grounds.map((g) => ({ id: g as Ground, name: GROUNDS[g as Ground].name, p: bestTactic(s, g as Ground)[1] }));
}

/** What the man on the other side has heard of this commander. */
const wits = (s: GameState, kind: 'field' | 'siege' | 'sea'): Wits => { const ways = famed(s.sflags.ways, s.playerId)?.[kind]; return { w: 0.6, lie: 0.04, clear: clearer(s), ...(ways ? { ways } : {}) }; };
const STYLE: Record<FoeLook, Style> = { tribes: 'host', dacians: 'host', riders: 'riders', mailed: 'mailed', pikes: 'pikes', punic: 'punic', romans: 'romans', hillmen: 'hillmen', slaves: 'slaves' };
const PLAY: Partial<Record<BattleGround, Setup['ground']>> = { plain: 'plain', desert: 'plain', hills: 'hills', pass: 'hills', river: 'river', marsh: 'river', forest: 'forest', lake: 'hills' };
const LANDS: Partial<Record<BattleGround, Land[]>> = { lake: ['ford', 'ford', 'open', 'rise', 'crag'], pass: ['crag', 'open', 'open', 'open', 'rise'] };
/** How a life's battles are led (R880). The officers of the places that have no order do what is plainly called for, so often; and the enemy is set a little off what the staff
 *  say, in log odds, so that a man who reads the signs by hand does at least as well as the staff would. Until then whoever tried this and that won three in ten of the days
 *  that were called eight in ten, and the places without an order stood and were cut down. */
const LED: Record<'easy' | 'normal' | 'hard', { own: number; line: number; few: number }> = { easy: { own: 1, line: 0.8, few: 0.5 }, normal: { own: OWN_SENSE, line: 0.2, few: -0.2 }, hard: { own: 0.6, line: 0, few: -0.5 } };
const eased = (p: number, by: number): number => 1 / (1 + Math.exp(-(Math.log(p / (1 - p)) + by)));
const led = (s: GameState, a: Acies): Acies => { a.own = LED[s.difficulty].own; a.keen = true; return a; };
/** No day is so sure that it plays itself. */
const SUREST = 0.88;

/** Sets the field, or the rank, for the scene that is asked. */
export function beginPugna(s: GameState, ground?: Ground): Pugna | undefined {
  cleanPending(s);
  const have = pugnaNow(s);
  if (have) return have;
  const pe = s.pending[0], kind = battleKind(s, pe);
  if (!pe || !kind) return undefined;
  if (kind === 'cohorts' && postFor(s, pe)) return beginPost(s);
  const c = pe.ctx, pc = player(s), id = pe.eventId, b = s.player.command?.battle;
  if (id === 'battle' && b) b.ground = ground && b.grounds.includes(ground) ? ground : b.grounds[bestGroundIndex(s)];
  // Scipio's wall round Numantia is the ring of a siege, and the town is theirs
  const look = stageView(s, pe)?.look, g: BattleGround = kind === 'sea' ? 'sea' : id === 'hwc_numantia_wall' ? 'walls' : (b?.ground as Ground | undefined) ?? look?.ground ?? 'plain', foe = c.day === 'actium' ? 'romans' : look?.foe ?? 'tribes', sky = look?.sky;
  const out: Pugna = { ev: id, on: absMonth(s), ...(c.war !== undefined ? { war: String(c.war) } : {}), kind, look: { ground: g, foe, year: s.year, ...(look?.winter ? { winter: true } : {}), ...(look?.dry ? { dry: true } : {}) }, ...(b?.ground ? { ground: b.ground } : {}) };
  if (kind === 'ranks') out.o = rankSetup(s, id, c);
  else if (kind === 'single') out.d = beginSingle(s, c);
  else if (kind === 'sea') { const u = seaSetup(s, c, id === 'classis_pugna' ? classisOdds(s) : bestTactic(s, b?.ground as Ground | undefined)[1]); out.p = u.p; out.n = Sea.newNavalia(s, { ...u, mind: wits(s, 'sea') }); out.n.own = LED[s.difficulty].own; }
  else if (kind === 'siege') { const u = siegeSetup(s, id, g, foe); out.p = u.p; out.b = newObsidio(s, { ...u, mind: wits(s, 'siege') }); out.b.own = LED[s.difficulty].own; }
  else {
    const weather = { ...(sky === 'sleet' || sky === 'storm' ? { wet: true } : {}), ...(sky === 'snow' || look?.dry || look?.winter ? { hard: true } : {}), ...(sky === 'fog' || sky === 'dust' || sky === 'night' ? { blind: true } : {}) };
    const lands = LANDS[g], base = { style: STYLE[foe], ground: PLAY[g] ?? 'plain', eye: (Math.max(stat(pc, 'martial'), stat(pc, 'intrigue')) >= 12 || seesFar(s)), voice: clamp(5 + stat(pc, 'oratory') * 0.6, 6, 17), ...weather, ...(look?.elephants ? { beasts: true } : {}), mind: wits(s, 'field'), lay: layOf(STYLE[foe], g === 'pass' || g === 'lake' ? g : PLAY[g] ?? 'plain', kind === 'cohorts') };
    if (kind === 'cohorts') { out.p = staffOdds(s, 8); out.a = led(s, newAcies(s, { ...base, p: eased(out.p, LED[s.difficulty].few), small: true })); }
    else {
      const legate = flankLegate(s), young = id === 'battle' || id === 'battle_deploy' ? priceMan(s) : undefined, at = chapterOf(id);
      let p = 0.5, fate: 'lost' | undefined;
      if (at) {
        const day = chapterFate(s, at[0], at[1]); p = day.p; fate = day.fate; // he is told so
      } else if (id === 'cw_battle') p = cwBattleOdds(s, 'steady');
      else if (id === 'purple_battle') p = Math.max(...(['aggressive', 'steady', 'cautious'] as Tactic[]).map((t) => battleOdds(s, t)));
      else p = bestTactic(s, b?.ground as Ground | undefined)[1];
      const lead = (x: Person | undefined) => (x ? shortName(x) : undefined);
      if (young && young.id !== legate?.id) out.young = young.id;
      if (legate) out.legate = legate.id;
      out.p = Math.min(SUREST, p);
      out.a = led(s, newAcies(s, { ...base, p: fate ? Math.min(SUREST, p) : eased(Math.max(0.02, out.p), LED[s.difficulty].line), ...(lands ? { lands } : {}), ...(fate ? { fate } : {}), horse: legate ? clamp(0.9 + stat(legate, 'martial') * 0.014, 0.9, 1.2) : 1, who: [undefined, out.young ? lead(young) : undefined, undefined, undefined, lead(legate)] }));
    }
  }
  const day = chapterOf(id); if (day && (out.a || out.b) && lostThen(day[0], day[1])) out.cast = true;
  s.pugna = out;
  s.flags.pugnaAt = absMonth(s);
  return out;
}
/** He takes his own place on the field of a great battle: the same men and the same ground as in Conquest, and one body of it his. */
export function beginPost(s: GameState): Pugna | undefined {
  const pe = s.pending[0], at = postFor(s, pe), x = at?.id && battleOf(at.id);
  if (!pe || !at || (!x && !at.rank)) return undefined;
  const have = pugnaNow(s); if (have) return have;
  if (at.rank) {
    const r = at.rank, v = stageView(s, pe)?.look;
    s.pugna = { ev: pe.eventId, on: absMonth(s), kind: 'post', cast: true, look: { ground: r.ground ?? v?.ground ?? 'plain', foe: v?.foe ?? 'romans', ...(v?.winter ? { winter: true } : {}) } as Pugna['look'],
      o: newOrdo(s, { sword: clamp(fx.checkChance(s, 'martial', 8) + edge(s), 0.05, 0.95), pull: 0.5, health: player(s).health, tide: r.tide, names: [...r.names], ...(r.aim ? { aim: r.aim } : {}), ...(r.rival ? { rival: { ...r.rival } } : {}), eyes: stat(player(s), 'intrigue') >= 9 || knowsTraps(s), clear: clearer(s) }) };
    s.flags.pugnaAt = absMonth(s); return s.pugna;
  }
  if (!x || !at.id) return undefined;
  const a = newGreat(at.id, at.me, 'even', randInt(s, 1, 1e9)).a!, look = x.hosts[at.me === 0 ? 1 : 0].look;
  a.fate = at.fate; a.post = { lane: at.lane, ask: askOdds(s), ...(at.does ? { does: at.does } : {}), ...(at.his ? { his: true as const } : {}) };
  delete a.mine[at.lane].who; // he has it now
  a.voice = clamp(5 + stat(player(s), 'oratory') * 0.6, 6, 17); a.eye = (Math.max(stat(player(s), 'martial'), stat(player(s), 'intrigue')) >= 12 || seesFar(s));
  s.pugna = { ev: pe.eventId, on: absMonth(s), ...(pe.ctx.war !== undefined ? { war: String(pe.ctx.war) } : {}), kind: pe.eventId === 'staff_battle' ? 'cohorts' : 'post', a, ...(pe.eventId === 'staff_battle' ? {} : { cast: true as const }), post: { id: at.id, me: at.me, lane: at.lane, line: at.line }, look: { ground: x.ground as BattleGround, foe: look, us: x.hosts[at.me].look, year: x.year, ...(x.dry ? { dry: x.dry } : {}) } };
  s.flags.pugnaAt = absMonth(s);
  return s.pugna;
}
/** The end of the day, by the name of whoever has it. */
export const whoseDay = (p: NonNullable<Pugna['post']>, a: Acies): string => { const n = battleOf(p.id)!.hosts[p.me].name; return a.over === 'won' ? `The day is ${n}'s` : 'The day is the enemy\'s'; };
/** He leaves the field before the first trumpet, and has the scene again as it was. */
export function leavePost(s: GameState): void { const g = pugnaNow(s); const x = g?.a ?? g?.o; if (x && g?.kind === 'post' && x.turn <= 1 && !x.over) delete s.pugna; }
/** The chance of a day of a great war, and whether it is lost before it begins: what history lost stays lost as often as it did when it was a roll. */
const lostThen = (hw: string, ch: string): boolean => HIST_BY_ID[hw].chapters.find((x) => x.id === ch)?.history === 'lost';
function chapterFate(s: GameState, hw: string, ch: string): { p: number; fate?: 'lost' } {
  const p = chapterBest(s, hw, ch).p;
  if (!lostThen(hw, ch)) return { p };
  return rand(s) >= p ? { p, fate: 'lost' } : { p: 0.75 };
}
/** how a people holds its town, and how it goes at another's */
export const HOLDS: Record<FoeLook, Way> = { tribes: 'bold', dacians: 'bold', riders: 'stubborn', mailed: 'stubborn', pikes: 'cunning', punic: 'cunning', romans: 'stubborn', hillmen: 'bold', slaves: 'many' };
export const COMES: Record<FoeLook, Way> = { tribes: 'host', dacians: 'host', riders: 'host', mailed: 'punic', pikes: 'punic', punic: 'punic', romans: 'romans', hillmen: 'host', slaves: 'host' };
const ROCKS = /servile_(tauromenium|enna)|jewish_masada|dacia_sarmizegetusa|numantia_(wall|fall)/, HARBOURS = /mithridates_athens|lucullus_chalcedon/;
function siegeSetup(s: GameState, id: string, g: BattleGround, foe: FoeLook): SiegeSetup {
  const pc = player(s), at = chapterOf(id), inside = g === 'rampart', day = at ? chapterFate(s, at[0], at[1]) : { p: stormOdds(s) };
  return { ...day, p: Math.min(SUREST, day.p), side: inside ? 'in' : 'out', way: inside ? COMES[foe] : HOLDS[foe], site: ROCKS.test(id) ? 'rock' : HARBOURS.test(id) ? 'harbour' : 'plain', ring: at ? 0 : 1, eye: (Math.max(stat(pc, 'martial'), stat(pc, 'intrigue')) >= 12 || seesFar(s)), voice: clamp(5 + stat(pc, 'oratory') * 0.6, 6, 17) };
}
/** His ships and theirs: big ones in the middle while the Republic lasted, and light Liburnians after Actium, as at it. */
function seaSetup(s: GameState, c: Ctx, p: number): Sea.Setup {
  const pc = player(s), actium = c.day === 'actium', light = actium || s.year > -31, eye = (Math.max(stat(pc, 'martial'), stat(pc, 'intrigue')) >= 12 || seesFar(s));
  return { p: Math.min(SUREST, p), way: actium ? 'tall' : 'raiders', ...(light ? { mine: ['light', 'light', actium ? 'light' : 'heavy', 'light', 'light'] as Sea.Kind[] } : {}), ...(actium ? { shallows: false } : {}), eye };
}
function rankSetup(s: GameState, id: string, c: Ctx): Ordo {
  const sol = s.player.soldier, health = player(s).health, good = c.good !== undefined ? (Number(c.good) ? 0.6 : -0.6) : c.odds !== undefined ? Number(c.odds) / 50 - 1 : 0.1;
  if (id === 'staff_battle' || !sol) return newOrdo(s, { eyes: knowsTraps(s), clear: clearer(s), sword: clamp(fx.checkChance(s, 'martial', 8) + edge(s), 0.05, 0.95), pull: 0.5, lead: staffOdds(s, 9), health, tide: good, wall: !!c.walls, names: ['your centurion', 'your trumpeter'] });
  const first = comrade(s), tent = [first, ...sol.comrades.filter((x) => x !== first)].map(nickOf), his = inTheRank(s);
  return newOrdo(s, { eyes: stat(player(s), 'intrigue') >= 9 || knowsTraps(s), clear: clearer(s), ...(his ? { gifts: his.gifts } : {}), sword: forwardOdds(s), pull: comradeOdds(s), ...(sol.rank >= 3 ? { lead: leadOdds(s) } : {}), health, tide: good, wall: isWall(c), names: his?.names ?? tent });
}

export const orderPugna = (s: GameState, orders: readonly Order[]): void => { const a = pugnaNow(s)?.a; if (a && !a.over) { if (a.rule === 'carrhae0') (a.mark ??= {}).chance = publius(a); takeTurn(s, a, orders); } };
export const deedPugna = (s: GameState, d: Deed): void => { const o = pugnaNow(s)?.o; if (o && !o.over) doDeed(s, o, d); };
export const movePugna = (s: GameState, moves: readonly Move[]): void => { const b = pugnaNow(s)?.b; if (b && !b.over) siegeTurn(s, b, moves); };
export const pugnaOver = (g: Pugna): boolean => !!(g.a?.over ?? g.o?.over ?? g.b?.over ?? g.n?.over ?? g.d?.over);
export const singlePugna = (s: GameState, m: Mine): void => { const d = pugnaNow(s)?.d; if (d && !d.over) strike(s, d, m); };
export const signalPugna = (s: GameState, signals: readonly Sea.Signal[]): void => { const n = pugnaNow(s)?.n; if (n && !n.over) Sea.takeTurn(s, n, signals); };

/** How a battle ended, for the window: the engine's own words and figures are in `text`. */
export interface PugnaEnd { title: string; /** what his own rank did, where he fought in one: whose the day was is another matter */ head?: string; won: 'won' | 'lost' | 'over'; text: string; /** what became of his own men, in the words of the scene: for the window, where the counts stand beside it (R843) */ told?: string; counts: Count[] }
/** One thing that is different after the day: `up` when it is good news. */
export interface Count { label: string; value?: string; up?: boolean }
type Books = { me: string; n: Record<string, number | undefined> };
const books = (s: GameState, war?: string): Books => { const pc = s.people[s.playerId], w = s.world.wars.find((x) => x.id === war), so = s.player.soldier, cmd = s.player.command; return { me: s.playerId, n: { Denarii: s.player.money, Dignitas: pc.dignitas, Popularity: s.player.popularity, Health: pc.health, Stress: s.player.stress, Renown: so?.renown, 'Officers\' regard': so?.regard, Tentmates: so?.bond, 'Legion loyalty': cmd?.loyalty, 'The war': w?.progress, 'The enemy\'s strength': w?.enemyStrength } }; };
const WORSE = new Set(['Stress', 'The enemy\'s strength']);
/** What the day did, counted from the books themselves, with the few things that have a name: men, eagles, titles. */
function countUp(s: GameState, before: Books, alive: Set<string>, traits: number, war: string | undefined, text: string): Count[] {
  const now = books(s, war).n, out: Count[] = [];
  if (s.playerId !== before.me || !s.people[before.me]?.alive) return [{ label: `${shortName(s.people[before.me])} is dead`, up: false }]; // the rest is the heir's business
  const was = before.n;
  for (const [label, n] of Object.entries(now)) { const d = n === undefined || was[label] === undefined ? 0 : Math.round(n - was[label]!); if (d) out.push({ label, value: `${d > 0 ? '+' : '−'}${Math.abs(d).toLocaleString('en-US')}`, up: d > 0 !== WORSE.has(label) }); }
  if (was['The war'] !== undefined && now['The war'] === undefined) out.push({ label: 'The war is over', up: true });
  const men = /lose (\d+) men in a hundred/.exec(text), eagle = /eagle of (.+?) is lost/.exec(text), titled = /valour the (.+?) takes the title (\w+)/.exec(text), back = /([A-Z][\w.]* (?:[A-Z]\w+ ?)+)(?:is alive|walks back)/.exec(text);
  if (men) out.push({ label: 'Your legions lose', value: `${men[1]} in 100`, up: false });
  if (/hail you "Imperator!"/.test(text)) out.push({ label: 'The legions hail you Imperator', up: true });
  if (titled) out.push({ label: `The ${titled[1]} is now called ${titled[2]}`, up: true });
  if (eagle) out.push({ label: `The eagle of ${eagle[1]} is lost`, up: false });
  for (const id of alive) if (!s.people[id]?.alive && id !== s.playerId) out.push({ label: `${shortName(s.people[id])} is dead`, up: false });
  if (back) out.push({ label: `${back[1].trim()} comes back alive`, up: true });
  for (const x of s.people[s.playerId].traits.slice(traits)) if (TRAITS[x] && x !== 'imperator') out.push({ label: `You are now: ${TRAITS[x].name}` });
  return out;
}
const living = (s: GameState): Set<string> => new Set(Object.values(s.people).filter((p) => p.alive).map((p) => p.id));
/** The end of the play, written into his life. */
export function endPugna(s: GameState): PugnaEnd | undefined {
  const g = pugnaNow(s), pe = s.pending[0];
  if (!g || !pugnaOver(g)) return undefined;
  const title = EVENTS[pe.eventId].title(s, pe.ctx), o = g.o, a = g.a, d = g.d, x = g.a ?? g.b ?? g.n;
  if (x?.mind && !(g.a?.small) && !g.post) s.sflags.ways = JSON.stringify({ of: s.playerId, ...taught(famed(s.sflags.ways, s.playerId), g.a ? 'field' : g.b ? 'siege' : 'sea', x) });
  const war = String(pe.ctx.war ?? s.player.command?.war ?? ''), was = books(s, war), men = living(s), traits = s.people[s.playerId].traits.length;
  const won = d ? (d.over === 'won' ? 'won' : d.over === 'drawn' ? 'over' : 'lost') : o ? (o.dead || o.over === 'driven' ? 'lost' : talkOf(o) >= 12 ? 'won' : 'over') : (a?.over ?? g.b?.over ?? g.n!.over)!;
  const deed: EventOption = { label: 'Fought on the field.', effect: (st, c) => { delete st.pugna; const done = d ? endSingle(st, c, d) : g.kind === 'post' ? endPost(st, pe.eventId, c, a, o) : o ? endRank(st, pe.eventId, c, o) : g.b ? endWalls(st, pe.eventId, c, g.b) : g.n ? endSea(st, pe.eventId, c, g.n) : g.kind === 'cohorts' ? endCohorts(st, a!) : endLegions(st, pe.eventId, c, g, a!);
    return st.playerId === was.me && st.people[was.me]?.alive ? fx.join(done, g.kind === 'post' ? noteFight(st, (o ? stoodIn(o) : stoodAt(a!)) !== 'thrown') : '', named = o ? noteDeeds(st, { kills: o.kills, saved: o.saved, ...(o.rival?.down ? { champions: 1 } : {}) }) : d?.over === 'won' ? noteDeeds(st, { kills: 1, champions: 1 }) : '') : done; } };
  let named = ''; const step = s.player.deeds?.taught ?? 0;
  const tent = s.player.soldier?.tent ? [...s.player.soldier.comrades] : [], text = resolveEvent(s, deed), after = s.player.soldier?.comrades;
  delete s.pugna;
  const head = d ? { won: 'He is down', lost: 'You are down', drawn: 'The horns call you back', fled: 'You went back' }[d.over!] : o && (o.dead ? 'You fall' : o.over === 'out' ? 'You went back' : o.over === 'driven' ? 'Driven back' : o.over === 'broke' ? 'They broke' : o.line < 0 ? 'You gave ground' : 'You held the line');
  const stood = g.post && a ? stoodAt(a) : g.kind === 'post' && o ? stoodIn(o) : undefined, at = stood && (s.people[was.me]?.alive ? HEADS[stood] : 'You fall');
  const counts = countUp(s, was, men, traits, war, text), cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  // in the ranks: whose day it was, what was asked of him, and the men of the tent by name
  if (o && !o.dead && g.kind !== 'post' && pe.eventId !== 'staff_battle') counts.unshift(...(pe.ctx.good === undefined ? [] : [Number(pe.ctx.good) ? { label: 'The day is Rome\'s', up: true } : { label: 'The day is the enemy\'s', up: false }]), ...(o.aim ? [{ label: 'What was asked of you', value: aimMet(o) ? 'done' : 'not done', up: aimMet(o) }] : []));
  if (after) for (const n of tent) if (!after.includes(n)) counts.push({ label: `${cap(nickOf(n))} is dead`, up: false }); else if (o?.hurtMen?.includes(nickOf(n))) counts.push({ label: `${cap(nickOf(n))} is with the surgeon`, up: false });
  // what he did with his own hands comes first, and what it makes him (R884)
  const all = s.people[was.me]?.alive ? s.player.deeds : undefined, sum = (n: number, of: number): string => (of > n ? `${n}, ${of} in all` : String(n));
  if (all && o) counts.unshift({ label: 'Killed', value: sum(o.kills, all.kills), up: o.kills > 0 || undefined }, ...(o.saved ? [{ label: o.out?.length ? `You saved ${o.out.map(cap).join(' and ')}` : 'Comrades saved', value: all.saved > o.saved ? `${all.saved} in all` : '', up: true }] : []));
  const call = /The men call you (.+?) now/.exec(named)?.[1]; if (call) counts.unshift({ label: `The men call you ${call}`, up: true });
  if (s.playerId === was.me && (s.player.deeds?.taught ?? 0) > step) counts.unshift({ label: `War has made you ${nameOf(grown(s))}`, value: `chances +${Math.round(edge(s) * 100)}%`, up: true });
  if (stood && a) counts.unshift({ label: whoseDay(g.post!, a!), up: a!.over === 'won' });
  return { title, ...(head ?? at ? { head: head ?? at } : {}), won: stood ? (stood === 'thrown' ? 'lost' : stood === 'long' ? 'over' : 'won') : won, text, ...(stood && s.people[was.me]?.alive && saidOf(pe.eventId, stood) ? { told: saidOf(pe.eventId, stood)! } : {}), counts };
}
function endRank(s: GameState, id: string, c: Ctx, o: Ordo): string {
  if (id !== 'staff_battle' && s.player.soldier?.tent) {
    // the men of the tent: who was hurt lies with the surgeon, and who was not reached does not come back
    const [first, ...more] = o.gone.map((n) => s.player.soldier!.comrades.find((x) => nickOf(x) === n)).filter((x): x is string => !!x);
    if (!o.dead) { tentHurt(s, o.hurtMen); tentFallen(s, more.map(nickOf)); }
    const text = fightPlayed(s, c, o, o.dead ? undefined : first);
    return more.length && !o.dead ? fx.join(text, `${more.map(nickOf).join(' and ')} too`) : text;
  }
  if (id !== 'staff_battle') {
    const lost = o.gone.map((n) => s.player.soldier!.comrades.find((x) => nickOf(x) === n)).find(Boolean);
    return fightPlayed(s, c, o, lost && !o.dead && chance(s, 0.6) ? lost : undefined);
  }
  if (o.dead) { playerDies(s, 'in the assault on an enemy wall'); return 'Your men carry you back on a shield.'; }
  const t = talkOf(o);
  return staffPlayed(s, t >= 34 ? 'turned' : t >= 8 ? 'held' : t >= -10 ? 'long' : 'thrown', o.hurt);
}
function endCohorts(s: GameState, a: Acies): string {
  if (a.post) { if (chance(s, deathAt(a))) { playerDies(s, 'of a wound taken at the head of his men'); return ''; } return staffPlayed(s, stoodAt(a), a.hits ? randInt(s, 6, 12) : 0); }
  const how = a.over === 'won' ? (a.how === 'broke' || tide(a) > 0.62 ? 'turned' : 'held') : a.how === 'broke' ? 'thrown' : 'long';
  return staffPlayed(s, how, a.hits ? randInt(s, 6, 12) : 0);
}
/** A siege that was played, from outside or from within. */
function endWalls(s: GameState, id: string, c: Ctx, b: Obsidio): string {
  const won = b.over === 'won', mine = left(b).mine, at = chapterOf(id);
  if (!at) return stormDone(s, won, 1 - mine);
  const parts = [chapterPlayed(s, c, at[0], at[1], chapterBest(s, at[0], at[1]).oi, won)], cmd = s.player.command;
  if (!won && mine >= 0.6) { parts.push('You bring the greater part of them away', fx.dignitas(s, 4)); if (cmd) { cmd.loyalty = clamp(cmd.loyalty + 4, 0, 100); parts.push('the legions\' loyalty +4'); } }
  if (won && b.how === 'terms') parts.push('The town gave itself up, and nobody died on the wall', fx.dignitas(s, 2));
  return fx.join(...parts);
}
/** A battle at sea that was played: the prefect's, or a general's against the pirates. */
function endSea(s: GameState, id: string, c: Ctx, n: Sea.Navalia): string {
  const won = n.over === 'won', spent = 1 - Sea.left(n).mine;
  if (id === 'classis_pugna') return classisDone(s, c, won, true);
  s.player.command!.battle!.tactic = 'steady';
  return decide(s, 0, '', { won, lossMult: clamp(0.4 + spent * 1.6, 0.5, 1.5), loyalty: 0, ...(n.reserve ? {} : { spent: RESERVE.spent, pursuit: RESERVE.pursuit }) }, won ? 'What is left of them rows for the open sea, and you tow the rest in.' : 'They have the water, and your ships limp into the nearest harbour.').text;
}
/** How he fought, in the words of the tactics: what is won and lost by a day goes by it. */
export function tacticPlayed(a: Acies): Tactic {
  const go = a.done.press + a.done.wheel, stay = a.done.hold + a.done.give;
  return go > stay * 1.4 ? 'aggressive' : stay > go * 1.4 ? 'cautious' : 'steady';
}
function endLegions(s: GameState, id: string, c: Ctx, g: Pugna, a: Acies): string {
  const won = a.over === 'won', t = tacticPlayed(a), up = alive(a.mine), saved = !won && up >= 3, parts: string[] = [];
  const at = chapterOf(id), seen = a.rode ? LEAD.loyalty! : 0;
  if (at) {
    parts.push(chapterPlayed(s, c, at[0], at[1], chapterBest(s, at[0], at[1]).oi, won));
    if (saved) parts.push('You bring the greater part of them off the field', fx.dignitas(s, 4));
    const cmd = s.player.command;
    if (cmd && (seen || saved)) { const n = seen + (saved ? 4 : 0); cmd.loyalty = clamp(cmd.loyalty + n, 0, 100); parts.push(`the legions' loyalty +${n}`); }
  } else if (id === 'cw_battle') parts.push(cwFought(s, t, won, seen));
  else if (id === 'purple_battle') parts.push(purpleFought(s, won));
  else {
    const spent = 1 - a.mine.reduce((n, b) => n + (b.up ? Math.min(100, b.str) : 30), 0) / (a.mine.length * 100);
    const conduct: Conduct = { won, lossMult: clamp(0.4 + spent * 2, 0.5, 1.5), loyalty: seen, ...(a.reserve ? {} : { spent: RESERVE.spent, pursuit: RESERVE.pursuit }) };
    const b = s.player.command!.battle!, n = flankCaptives(s);
    b.tactic = t;
    parts.push(decide(s, 0, '', conduct).text);
    // a wing that has got behind them takes men alive
    if (won && a.wheeled >= 2 && a.foe.filter((x) => !x.up).length >= 3) parts.push(`${n.toLocaleString('en-US')} of them are taken alive and sold (${fx.money(s, n * CAPTIVE_PRICE)})`);
  }
  const legate = g.legate ? s.people[g.legate] : undefined, young = g.young ? s.people[g.young] : undefined;
  if (legate?.alive && !a.mine[4].up && !neededByHistory(s, legate) && chance(s, FLANK_FALL)) { killPerson(s, legate, ', killed with the horse on the right of the line'); parts.push(`${shortName(legate)} fell with his horsemen`); }
  if (young?.alive) {
    const by = a.seen.includes(1);
    if (!a.mine[1].up) parts.push(priceDone(s, young.id, by && chance(s, 0.75) ? 'saved' : chance(s, 0.6) ? 'fell' : 'back'));
    else if (by) parts.push(priceDone(s, young.id, 'saved'));
  }
  if (a.hits) {
    if (chance(s, (won ? 0.04 : LEAD_DEATH) * a.hits)) { playerDies(s, 'of a wound taken at the head of his legions'); return fx.join(...parts, 'You do not live through the night'); }
    parts.push('You are wounded', fx.health(s, -randInt(s, 8, 15)), fx.addTrait(s, 'scarred'));
  } else if (a.rode && won) parts.push(fx.dignitas(s, LEAD_GLORY));
  return fx.join(...parts);
}

/** The answer he would give without the field: the scenes are rolled as they were before there was a game. */
export function plainAnswer(s: GameState, pe: PendingEvent): number {
  const id = pe.eventId, ev = EVENTS[id], at = chapterOf(id);
  const can = (i: number) => !!ev.options[i] && !ev.options[i].hidden?.(s, pe.ctx) && !ev.options[i].blocked?.(s, pe.ctx);
  const want = id === 'battle' ? bestGroundIndex(s) : id === 'battle_deploy' ? bestTacticIndex(s) : at ? chapterBest(s, at[0], at[1]).oi
    : id === 'soldier_fight' || id === 'soldier_battle' ? ({ hold: 0, forward: 1, comrade: 2, lead: 3 } as const)[stanceKind(s)]
      : id === 'staff_battle' || id === 'cw_battle' ? 1 : id === 'purple_battle' ? (['aggressive', 'steady', 'cautious'] as Tactic[]).map((t, i) => [battleOdds(s, t), i]).sort((x, y) => y[0] - x[0])[0][1] : 0;
  return can(want) ? want : Math.max(0, ev.options.findIndex((_o, i) => can(i)));
}
// —— the rest of a day that was begun (R746) ——
const logit = (p: number): number => { const q = clamp(p, 0.02, 0.98); return Math.log(q / (1 - q)); };
/** The chance of leaving the rest of it to his officers: how the day stands now, and less and less what was thought of it before. Nothing before the
 *  first blow, when it is still settled as it always was. It used to be settled at the morning's odds on any turn: whoever saw the day go wrong had a
 *  second throw of the dice, and no wounds. */
export function restOdds(s: GameState): number | undefined {
  const g = pugnaNow(s), x = g?.a ?? g?.b ?? g?.n; if (g?.d && !g.d.over) return g.d.turn > 1 ? singleOdds(g.d) : undefined; if (!g || !x || x.over) return undefined;
  if (g.post || g.kind === 'post') return undefined; // whose day it is was settled, and it is not his to know
  if ((x as Acies).fate === 'lost') return 0;
  if (x.turn <= 1) return undefined;
  const d = (x.turn - 1) / x.of, k = 0.3 + 0.55 * d, now = logit(foretold(g.a ? 'field' : g.b ? 'siege' : 'sea', x, 48, false));
  return clamp(1 / (1 + Math.exp(-(g.p === undefined ? now : k * now + (1 - k) * logit(g.p)))), 0.02, 0.98);
}
/** ...and it is fought to its end: the dice say who has the day, at the chance that was shown, and it is played until it comes out so. */
function rest(s: GameState, g: Pugna, p: number): void {
  const kind = g.a ? 'field' as const : g.b ? 'siege' as const : 'sea' as const, k = g.a ? 'a' as const : g.b ? 'b' as const : 'n' as const, was = JSON.stringify(g[k]), won = rand(s) < p;
  for (let i = 0; i < 40; i++) { const x = JSON.parse(was) as Acies & Obsidio & Sea.Navalia; if (playPlain(kind, x, s, false, won ? 0 : 1) === won || i === 39 || x.fate) { g[k] = x; return; } }
}
/** Has the day had its luck already? After the first blow it has, and so has a day that history lost, from the hour the field was set (R748). */
export function begunPugna(s: GameState): boolean {
  const g = pugnaNow(s), x = g?.a ?? g?.b ?? g?.n ?? g?.o ?? g?.d; return !!g && !!x && (x.turn > 1 || !!x.over || !!g.cast);
}
/** a man who has had enough of it: he does what is sound, and does not go where he could be killed */
const wary = (o: Ordo): Deed => { const d = wiseDeed(o); return deathOf(o, d) > 0.002 && o.turn > 1 ? 'back' : d; };
/** "Settle it quickly": the whole battle at once, by the old dice. */
export function settlePugna(s: GameState): PugnaEnd | undefined {
  cleanPending(s);
  const pe = s.pending[0];
  if (!pe) return undefined;
  const g = pugnaNow(s);
  if (g) {
    if (pugnaOver(g)) return endPugna(s); // it has had its luck, and is not rolled again (R748)
    if (g.d && g.d.turn > 1) { while (!g.d.over) strike(s, g.d, sound(g.d)); return endPugna(s); }
    if (g.o && g.o.turn > 1) { fightOn(s, g.o, (_s, o) => wary(o)); return endPugna(s); }
    const p = g.post || g.kind === 'post' ? (g.kind === 'post' || (g.a?.turn ?? 0) > 1 ? 1 : undefined) : restOdds(s) ?? (g.cast ? 1 : undefined); if (p !== undefined && !g.o) { rest(s, g, p); return endPugna(s); }
  }
  delete s.pugna;
  const title = EVENTS[pe.eventId].title(s, pe.ctx), before = { won: s.stats.battlesWon, cw: s.flags.cwProgress ?? 0, chapter: '' }, at = chapterOf(pe.eventId);
  const war = String(pe.ctx.war ?? s.player.command?.war ?? ''), was = books(s, war), men = living(s), traits = s.people[s.playerId].traits.length;
  let text = resolveEvent(s, plainAnswer(s, pe)), all = text;
  for (let k = 0; k < 4 && !s.gameOver && /^battle(_deploy|_crisis|_price)?$/.test(pe.eventId) && /^battle_(deploy|crisis|price)$/.test(s.pending[0]?.eventId ?? ''); k++) { text = resolveEvent(s, plainAnswer(s, s.pending[0])); all += ` ${text}`; }
  const won = /^battle/.test(pe.eventId) ? s.stats.battlesWon > before.won : pe.eventId === 'classis_pugna' ? s.flags.classisWon === 1 : pe.eventId === 'siege_storm' ? s.pending.some((x) => x.eventId === 'town_falls') : pe.eventId === 'cw_battle' ? (s.flags.cwProgress ?? 0) > before.cw : pe.eventId === 'purple_battle' ? s.princepsId === s.playerId : at ? s.sflags[`hwc_${at[0]}_${at[1]}`] === 'won' : undefined;
  return { title, won: won === undefined ? 'over' : won ? 'won' : 'lost', text, counts: countUp(s, was, men, traits, war, all) };
}
