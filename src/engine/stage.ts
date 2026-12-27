// The stage: battles, trials, elections, triumphs and funerals shown full screen, in two or three steps. This file says
// what is on it (who stands against whom, which way the day is going, what the picture shows), read from the state and
// never changing it. engine/stageBeats.ts adds the first steps; ui/stage.tsx draws the scene and ui/stageArt.ts the picture.
//
// TO PUT ANY EVENT ON THE STAGE, give it `stage` in its EventDef:
//     stage: { kind: 'battle', step: 1, of: 3 }
//     stage: (s, ctx) => ({ kind: 'battle', step: 2, of: 3, title: 'Cannae', tide: 0.3, ground: 'river', foe: 'punic' })
//     stage: (s, ctx) => ({ kind: 'trial', title: 'The Catilinarians', them: [catilineId], set: 'curia', tide: 0.55 })
// Only `kind` is needed; whatever is left out is read from the state. Events of one kind that follow each other in the
// queue with a rising `step` are played on one stage: what came of the last answer stands over the next step's text, the
// picture stays and the tide moves. An event with `arc` keeps its stage number: step and of are read from it. Anything the
// state can no longer tell after an answer (a war that is over) is remembered by the window, not asked again.
import type { GameState, PendingEvent, Person } from './types';
import { CIVIL, type CivilDay } from './throneRoad';
import { EVENTS } from './events';
import { ARCS } from './arcs';
import { ELECTION_MONTH, OFFICES } from '../data/offices';
import { HIST_BY_ID } from '../data/histwars';
import { enemyKind, type Ground } from '../data/warfare';
import { MONTHS, monthsFor, PROVINCES, provinceNameIn } from '../data/world';
import { armyAge, foeOf, type Age } from './battle';
import { battleOdds, type Tactic } from './military';
import { CHARGES, trialChance } from './courts';
import { projectRace, senateChooses, winChance } from './elections';
import { liveRival, withDay } from './electionEve';
import { factionName, imperialNames } from './factionNames';
import { speechOdds } from './followerTrial';
import { governorOf } from './provstate';
import { childrenNow, motherNow, wifeNow } from './intima';
import { isChristian } from './religionState';
import { ancestralMasks } from './rivalFuneral';
import { isWall, rankTitle } from './soldier';
import { courtKind, JURIES_FROM } from './bench';
import { clamp } from './rng';
import { sceneDate } from './sceneDate';
import { staffDay } from './staffDay';
import { airOf, keepAir, keptAir, type Weather } from './sceneAir';
import { raceLook, standing, type RaceLook } from './raceState';
import { dayOf, fieldOf, folkOf, generalOf, hotLand, type Folk, type Moment, type Sky } from './stageField';
import { fullName, houseHasMasks, inRomeWords, player, shortName, yearLabel } from './util';

type Ctx = Record<string, string | number>;
export type StageKind = 'race' | 'battle' | 'trial' | 'election' | 'triumph' | 'funeral' | 'honour' | 'throne' | 'death';
/** who the enemy is, to look at */
export type FoeLook = 'tribes' | 'dacians' | 'riders' | 'mailed' | 'pikes' | 'punic' | 'romans' | 'hillmen' | 'slaves';
export type BattleGround = Ground | 'walls' | 'pass' | 'lake' | 'desert' | 'marsh' | 'sea' | 'rampart';
/** where a trial is held: a court of the Forum, the emperor's audience hall, the Senate house */
export type StageSet = 'forum' | 'hall' | 'curia' | 'campus' | 'night' | 'house' | 'road' | 'capitol' | 'treasury' | 'parade' | 'gate' | 'trophy' | 'retreat' | 'wedding' | 'toga' | 'garret' | 'rogus' | 'eve'
  // the way to the throne (R554): the field at night, a camp by day, the line at which the city begins, a room of the palace, the beaten man, the Guard, the council's table
  | 'field' | 'camp' | 'city' | 'chamber' | 'fallen' | 'guards' | 'council'
  // an exile (R707): the hall being emptied, the dinner laid for nine, the gate he goes out by, and the day he comes back to it
  | 'packing' | 'lastdinner' | 'gateout' | 'gatein'
  // his own end (R588): the bed, and the house to which the news of a sudden death is brought
  | 'bed' | 'news'
  // the hall of a house with no one left (ui/houseEnd.tsx)
  | 'end';

/** What an event may ask for. */
export interface StageAsk {
  kind: StageKind;
  step?: number; of?: number;
  /** the small heading over the event's own title */
  title?: string;
  /** where: "Moesia". The date is added */
  place?: string;
  /** ids of the people on your side (you are always first) and of those against you */
  us?: string[]; them?: string[];
  /** the enemy's name when no person leads him */
  against?: string;
  /** which way it goes: 0 all against you, 1 all for you */
  tide?: number;
  ground?: BattleGround; foe?: FoeLook; age?: Age;
  /** the sky, the people, elephants, and how far the day has gone (engine/stageField.ts) */
  sky?: Sky; folk?: Folk; elephants?: boolean; moment?: Moment;
  set?: StageSet;
  rite?: 'noble' | 'plain' | 'christian';
}
/** 'rostra': he went up and spoke; 'away': he is not there; 'spared': the captive is let go; 'breach': a length of the wall is down */
export type Deed = 'rostra' | 'away' | 'spared' | 'breach' | 'hurt';
export type Pose = 'up' | 'out' | 'fold' | 'down';
export interface TideGroup { name: string; n: number; yours: number }
/** Everything the scene needs, as plain data. */
export interface StageView {
  kind: StageKind; step: number; of: number; title: string; place: string;
  /** `name` for a man the game has no person for: a consul of the histories */
  us: { id: string; role: string; name?: string }[]; them: { id: string; role: string }[]; against: string;
  tide: number;
  /** a battle: how far the day has gone */
  moment?: Moment;
  /** when it is over: how it ended, for the picture and the large word over it ('over': the fighting has stopped, and the telling gives nobody the day) */
  end?: StageClose; /** what it cost, what was won by it, and who saw it */ after?: { label: string; value: string }[];
  /** an election being counted, or its end: the figures of the two crowds, and how many had come before (ui/momentArt.ts) */
  poll?: { phase: 'count' | 'won' | 'near' | 'rout'; mine: number; his: number; was: [number, number]; /** a first polling day: who stands beside him */ near?: StageNear; /** in the House: the share of the benches still sat on, while men get up and cross */ left?: number };
  /** what the tide is counted in, and how it stands in words */
  unit: 'line' | 'votes' | 'mind' | 'crowd' | 'none'; groups: TideGroup[]; says: string;
  /** the player as he looks (ui/stageMe.ts) */
  me?: MeLook;
  /** a race: who runs where, and which is yours (engine/raceState.ts) */
  race?: RaceLook;
  look: { ground: BattleGround; foe: FoeLook; /** Conquest: men on this side who are not Romans */ us?: FoeLook; usFolk?: Folk; /** Conquest: each side has a colour on the map, and its standards have it too (R788) */ dyed?: true; age: Age; set: StageSet; rite: 'noble' | 'plain' | 'christian'; winter: boolean; elephants: boolean; horse: boolean; woman: boolean; burns: boolean; year: number; sky?: Sky; folk?: Folk; dry?: boolean;
    /** those of his own who stand by, on the day he enters office */ wife?: boolean; mother?: boolean; children?: number; /** he is a boy still (engine/puerAugustus.ts) */ boy?: boolean; /** the scene, where one place serves several (ui/throneArt.ts) */ act?: string; /** an office: whose day it is */ office?: string;
    /** what the words say of the sky, and a court that has gone under a roof (engine/sceneAir.ts) */ air?: Weather; room?: 'basilica';
    /** after dark, in a room */ night?: boolean;
    /** what he chose, where the picture can show it, and how he stands after it */ did?: Deed; pose?: Pose;
    /** a fight on the road, a patrol or an ambush: there are no standards to take in it */ road?: true;
    /** how many heads the house had, for the faces on its wall */ heads?: number;
    /** who stands at the bed of the dying head of the house, as the text names them */ at?: BedFigure[] };
}

/** How the man of the game looks, for the figure that stands for him: filled in by the window (ui/stageMe.ts). Colours are
 *  three numbers from 0 to 255. */
export interface MeLook { hair: string; beard: string; skin: number[]; hairRgb: number[]; beardRgb: number[]; /** what he may wear: a plain toga, a senator's stripe, the purple border of the great offices, an emperor's dress */ rank: 'plain' | 'stripe' | 'border' | 'picta'; /** not yet fourteen: drawn small */ child?: boolean; /** his wife's colours */ wife?: { skin: number[]; hairRgb: number[] } }

/** 'done': a triumph, which nobody loses */
export type StageClose = 'won' | 'lost' | 'over' | 'done';

/** one of those at the bed: what he is to the dying man, so far as it can be drawn */
export type BedFigure = 'wife' | 'son' | 'daughter' | 'boy' | 'girl' | 'physician' | 'freedman' | 'friend' | 'slave';

const warById = (s: GameState, id: unknown) => s.world.wars.find((w) => w.id === String(id ?? ''));
const warIn = (s: GameState, prov?: string) => s.world.wars.find((w) => w.province === prov);
const warOfScene = (s: GameState, c: Ctx) => warById(s, c.war) ?? warById(s, s.player.command?.war) ?? warIn(s, s.player.soldier?.province ?? s.player.staffPost?.province ?? s.player.post?.province ?? String(c.prov ?? ''));

/** How a people fights and dresses, from its name (data/world.ts enemies, data/histwars.ts). */
export function foeLook(name: string): FoeLook {
  if (/hannibal|carthag/i.test(name)) return 'punic';
  if (/slave|spartacus|eunus|bagaud/i.test(name)) return 'slaves';
  if (/italian allies|civilis|sertori|catilin|legions|emperor|loyalist|allectus|carausius|achilleus|gildo|brutus|pompei/i.test(name)) return 'romans';
  if (/dacia|decebalus|carpi|costoboci/i.test(name)) return 'dacians';
  if (/persian|palmyren|parthia|sarmat|roxolan|iazyg|\balan/i.test(name)) return 'mailed';
  if (/cniva|goth|vandal/i.test(name)) return 'tribes';
  const k = enemyKind(name);
  if (k === 'horse' || /jugurtha|nasamon|garamant|quinquegent|blemmy/i.test(name)) return 'riders';
  if (k === 'phalanx' || /mithridat|tigran|pharnac/i.test(name)) return 'pikes';
  return k === 'raiders' || /jewish|rioter|ligurian|alpine|sardinian|numantin|celtiber|lusitan|cantabri|astur|vaccae/i.test(name) ? 'hillmen' : 'tribes';
}

const STEPS: Record<string, [StageKind, number, number]> = {
  battle: ['battle', 1, 3], battle_deploy: ['battle', 2, 3], battle_crisis: ['battle', 3, 3], battle_price: ['battle', 3, 3],
  soldier_fight: ['battle', 2, 2], soldier_battle: ['battle', 3, 3], staff_battle: ['battle', 2, 2], ambush: ['battle', 2, 2],
  tribune_skirmish: ['battle', 2, 2], post_ambush: ['battle', 2, 2], cw_battle: ['battle', 2, 2], purple_battle: ['battle', 2, 2],
  prov_single: ['battle', 1, 1], capt_rout: ['battle', 1, 1], town_falls: ['battle', 1, 1],
  trial_day: ['trial', 1, 3], trial_speech: ['trial', 2, 3], trial_verdict: ['trial', 3, 3], trial_turn: ['trial', 2, 4], ftrial_charge: ['trial', 1, 2], ftrial_speech: ['trial', 2, 2],
  election_eve: ['election', 1, 3], senate_eve: ['election', 1, 2], polling_day: ['election', 2, 3], polling_baskets: ['election', 2, 3],
  prima_linea: ['election', 3, 6], prima_funis: ['election', 4, 6], prima_extrema: ['election', 5, 6],
  election_won: ['election', 3, 3], election_lost: ['election', 3, 3],
  triumph: ['triumph', 3, 3], ovation: ['triumph', 1, 1],
  death_in_family: ['funeral', 2, 2], succession: ['funeral', 2, 2], rival_funeral: ['funeral', 2, 2], tiro_funeral: ['funeral', 2, 2], mors_lectus: ['death', 1, 1], mors_subita: ['death', 1, 1], mask_funeral: ['funeral', 1, 1], child_eulogy: ['funeral', 1, 1],
};
/** Chapters of the great wars that are not a day of battle: a treaty, a mutiny, a trial of discipline. They keep their window. */
const NO_BATTLE = new Set(['discipline', 'gold', 'bocchus', 'respite', 'vespers', 'dardanus', 'mutiny', 'delay', 'asculum', 'citizenship', 'decimation', 'fawn', 'perperna', 'bridge', 'armenia']);
export const isBattleChapter = (id: string): boolean => /^hwc_/.test(id) && !NO_BATTLE.has(id.split('_').slice(2).join('_'));

/** What the event in the queue asks of the stage, or undefined for one shown in an ordinary window. */
export function stageAsk(s: GameState, pe: PendingEvent | undefined): StageAsk | undefined {
  const ev = pe && EVENTS[pe.eventId];
  if (!pe || !ev) return undefined;
  const c = pe.ctx;
  const own = typeof ev.stage === 'function' ? ev.stage(s, c) : ev.stage;
  if (own) return own;
  if (pe.eventId === 'mors_subita' && c.ev) return undefined; // a day of several steps, in its own places (engine/mortes.ts, R710)
  const led = (c.led || c.main) && Number(c.of) ? { step: Number(c.step), of: Number(c.of) } : {};
  if (/^hwc_/.test(pe.eventId) && !isBattleChapter(pe.eventId)) return undefined;
  if (/^(clades_(?!war)|hwc_)/.test(pe.eventId)) return { kind: 'battle', step: ev.arc?.stage ?? 1, of: ev.arc?.of ?? 1, ...led };
  if (pe.eventId === 'death_in_family' && Number(c.age ?? 99) < 12) return undefined; // the little ones are buried quietly, by night
  const at = STEPS[pe.eventId];
  if (!at) return undefined;
  // a scene whose first steps were not played (queued by an older save) is a scene of one step
  const alone = ['soldier_fight', 'soldier_battle', 'staff_battle', 'ambush', 'tribune_skirmish', 'post_ambush', 'cw_battle', 'purple_battle', 'triumph', 'death_in_family', 'succession', 'rival_funeral', 'tiro_funeral'].includes(pe.eventId);
  return { kind: at[0], step: alone ? 1 : at[1], of: alone ? 1 : at[2], ...led };
}

const pc = (s: GameState) => player(s);
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const alive = (s: GameState, id: unknown): id is string => !!s.people[String(id ?? '')];

const civilNow = (s: GameState): CivilDay | undefined => (s.sflags.purple ? CIVIL.purple?.(s) : s.era === 'civil_war' && s.sflags.cwRebel === s.playerId ? CIVIL.war?.(s) : undefined);

function myRole(s: GameState): string {
  const p = s.player, n = civilNow(s)?.legions ?? p.command?.legions ?? 0;
  if (p.soldier) return rankTitle(p.soldier);
  if (p.command) return `${n} legion${n === 1 ? '' : 's'}`;
  if (p.staffPost) return p.staffPost.role === 'tribune' ? 'military tribune' : p.staffPost.role;
  return '';
}

/** How the line stands, in words. */
const LINE = ['The line is breaking', 'The line is bending', 'Neither side gives ground', 'They are giving ground', 'They are breaking'];
/** ...before anyone has struck a blow, in an ambush not yet sprung, and when it is over. */
const BEFORE = ['They are much the stronger', 'They are the stronger', 'The two sides look even', 'You are the stronger', 'You are much the stronger'];
const SHOCK = ['They are driving you back', 'They come on hard', 'The lines have met', 'You are pushing them back', 'You are driving them back'];
const WALL = ['They are throwing you off the ladders', 'The wall holds', 'The ladders are up', 'There are men on the wall', 'The wall is nearly yours'];
const battleSays = (m: Moment | undefined, v: number, wall = false): string => (m === 'hidden' ? 'Nobody is in sight' : m === 'before' ? BEFORE[fifth(v)] : wall && (m === 'shock' || m === 'press') ? WALL[fifth(v)] : m === 'shock' ? SHOCK[fifth(v)] : m === 'won' ? (wall ? 'The town is open' : 'They are running') : m === 'lost' ? (wall ? 'The wall has held' : 'The line is broken') : LINE[fifth(v)]);
const JURY = ['The benches are against you', 'The benches lean away from you', 'The benches are divided', 'The benches lean your way', 'The benches are with you'];
const JUDGE = ['His mind is made up against you', 'He leans away from you', 'He has not decided', 'He leans your way', 'He is with you'];
const VOTES = ['The count runs against you', 'You are behind', 'It is too close to call', 'You are ahead', 'The count runs with you'];
/** ...before a vote has been cast, as your agents guess it. */
const EVE = ['You are far behind', 'You are behind', 'It is too close to call', 'You are ahead', 'You are far ahead'];
const CROWD = ['The street is cold and quiet', 'A few voices, no more', 'The street is watching', 'The street is warm', 'The whole street is with you'];
const MOURN = ['Few have come', 'The house and its neighbours', 'A fair crowd has come', 'The road is lined with people', 'The whole quarter has come'];
const WAKE = ['The house is quiet', 'A few neighbours have come', 'Visitors come and go', 'The atrium is full', 'They are waiting in the street'];
export const fifth = (v: number): number => (v < 0.24 ? 0 : v < 0.44 ? 1 : v <= 0.56 ? 2 : v <= 0.76 ? 3 : 4);
const sayOf = (k: StageKind, unit: StageView['unit'], v: number, m?: Moment, wall = false): string => (k === 'battle' ? battleSays(m, v, wall) : (k === 'trial' ? (unit === 'mind' ? JUDGE : JURY) : k === 'election' ? VOTES : k === 'triumph' ? CROWD : MOURN)[fifth(v)]);

/** The voters as your agents count them: the whole at your chance, the rich and the poor leaning as your name stands with
 *  each. The centuries after the reform of the third century BC: 18 of knights, 70 of the first class, 100 of the rest and
 *  5 of men without property; the tribes 4 of the city and 31 of the country; the Senate by its parties. */
export function voters(s: GameState, office: string, p: number): TideGroup[] {
  const st = s.player.standing, rich = clamp((st.optimates - st.populares) / 250 + (pc(s).dignitas > 150 ? 0.06 : 0), -0.25, 0.25), poor = clamp((s.player.popularity - 45) / 160, -0.25, 0.25);
  let g: [string, number, number][];
  if (senateChooses(s)) g = (['optimates', 'moderates', 'populares'] as const).map((f) => [factionName(s, f), f === 'moderates' ? 24 : 18, clamp((st[f] - 20) / 220, -0.25, 0.25)]);
  else if (OFFICES[office]?.assembly === 'centuriate') g = [['Knights', 18, rich], ['First class', 70, rich * 0.8], ['The other classes', 100, poor], ['No property', 5, poor * 1.4]];
  else g = [['City tribes', 4, poor], ['Country tribes', 31, -rich * 0.2]];
  const all = g.reduce((a, [, n]) => a + n, 0), mean = g.reduce((a, [, n, k]) => a + n * k, 0) / all;
  return g.map(([name, n, k]) => ({ name, n, yours: Math.round(n * clamp(p + (k - mean) * Math.min(1, 4 * p * (1 - p)), 0, 1)) }));
}

/** From about AD 200 the public juries were gone (Paul, Digest 48.1.8), and the prefect of the city or the emperor heard
 *  the great charges in his audience hall, with a council beside him. */
export const juriesGone = (s: GameState): boolean => s.year >= 200;

/** Fill in what the event did not say. */
export function stageView(s: GameState, pe: PendingEvent): StageView | undefined {
  const ask = stageAsk(s, pe);
  if (!ask) return undefined;
  const c = pe.ctx, id = pe.eventId, kind = ask.kind, me = pc(s), ev = EVENTS[id];
  const main = String(c.main ?? id);
  const arc = ev?.arc;
  const v: StageView = {
    kind, step: arc && !c.led && !c.main ? arc.stage : ask.step ?? 1, of: arc && !c.led && !c.main ? arc.of : ask.of ?? 1, title: ask.title ?? (arc && arc.id !== 'clades_battle' ? ARCS[arc.id]?.title ?? '' : ''), place: ask.place ?? 'Rome',
    us: [{ id: s.playerId, role: '' }], them: [], against: ask.against ?? '', tide: 0.5, unit: 'line', groups: [], says: '',
    look: { ground: 'plain', foe: 'tribes', age: ask.age ?? armyAge(s), set: 'forum', rite: 'plain', winter: s.month >= 10 || s.month <= 1, elephants: false, horse: false, woman: false, burns: !isChristian(s) && s.year < 150, year: s.year },
  };
  if (kind === 'battle') battleView(s, c, main, v, ask);
  else if (kind === 'trial') trialView(s, c, main, v);
  else if (kind === 'election') electionView(s, c, main, v);
  else if (kind === 'triumph') triumphView(s, main, v);
  else if (kind === 'death') deathView(s, c, id, v);
  else if (kind === 'race') { v.unit = 'none'; v.race = raceLook(c, id); }
  else if (kind === 'honour' || kind === 'throne') { honourView(s, c, v, kind === 'throne', ask); if (kind === 'throne') v.look.act = id; }
  else funeralView(s, c, main, v, id === 'stage_atrium' || id === 'stage_heir');
  if (ask.us) v.us.push(...ask.us.filter((x) => alive(s, x) && x !== me.id).map((x) => ({ id: x, role: '' })));
  if (ask.them) v.them = ask.them.filter((x) => alive(s, x)).map((x) => ({ id: x, role: '' }));
  if (ask.tide !== undefined) v.tide = ask.tide;
  if (ask.ground) v.look.ground = ask.ground;
  if (ask.foe) v.look.foe = ask.foe;
  if (ask.set) v.look.set = ask.set;
  if (id === 'stage_wing') v.look.set = 'eve'; // the camp the evening before: nobody has met yet (ui/stageEve.ts)
  if (ask.rite) v.look.rite = ask.rite;
  if (ask.sky) v.look.sky = ask.sky;
  if (ask.folk) v.look.folk = ask.folk;
  if (ask.elephants !== undefined) v.look.elephants = ask.elephants;
  if (kind === 'battle') v.moment = ask.moment ?? momentOf(id, v);
  if (!NO_AIR.has(kind)) {
    // the picture obeys the words: rain is rain in both, and a court driven indoors is drawn indoors
    const said = textOf(s, pe), air = v.step > 1 && !said.weather ? { ...keptAir(s, kind), ...said } : said;
    if (air.weather) v.look.air = air.weather;
    if (air.room) v.look.room = air.room;
  }
  if (BY_LAMP.has(id)) v.look.night = true;
  v.tide = clamp(v.tide, 0.04, 0.96);
  if (!v.poll) v.says = kind === 'honour' || kind === 'throne' || kind === 'death' ? '' : v.look.set === 'house' && kind === 'funeral' ? WAKE[fifth(v.tide)] : sayOf(kind, v.unit, v.tide, v.moment, v.look.ground === 'walls');
  if (kind === 'election' && !v.poll && id !== 'election_won' && id !== 'election_lost' || kind === 'election' && !v.groups.length && !v.poll) v.says = v.unit === 'none' ? '' : EVE[fifth(v.tide)];
  const was = kind === 'trial' && v.unit === 'votes' ? s.player.trial?.was : undefined, seen = was === undefined ? 0 : Math.round(v.groups[0].n * was);
  if (was !== undefined && seen !== v.groups[0].yours) v.says += `; it was ${seen} before that`;
  if (v.race) v.says = standing(c, v.race.over);
  // the scene is seen when the month has turned; it is headed with the month in which it happened
  const on = (kind === 'battle' ? dayOf(c, id) : id === 'discessio' ? { year: Number(c.yr), month: Number(c.mo) } : kind === 'election' ? voteOf(s, id) : undefined) ?? ((d) => ({ year: d[0], month: d[1] }))(sceneDate(s, pe));
  v.place = `${v.place}, ${monthsFor(on.year)[on.month] ?? MONTHS[on.month]} ${yearLabel(on.year)}`;
  return v;
}

/** A battle has its sky from the histories (engine/stageField.ts), a race and a death none that is seen. */
const NO_AIR: ReadonlySet<StageKind> = new Set<StageKind>(['battle', 'race', 'death']);
/** What the words of a scene say of its weather. A scene whose words cannot be told yet says nothing. */
function textOf(s: GameState, pe: PendingEvent): ReturnType<typeof airOf> {
  try { const ev = EVENTS[pe.eventId]; return airOf(pe.eventId, `${ev.title(s, pe.ctx)}. ${ev.text(s, pe.ctx)}`); } catch { return {}; }
}
/** Kept for the steps that follow (engine/stageBeats.ts openStages). */
export function holdAir(s: GameState): void {
  const pe = s.pending[0], ask = stageAsk(s, pe);
  if (pe && ask && !NO_AIR.has(ask.kind)) keepAir(s, ask.kind, stageView(s, pe)?.step ?? 1, textOf(s, pe));
}

/** The poll was held in the month before its result is told. */
const voteOf = (s: GameState, id: string): { year: number; month: number } | undefined =>
  ((id === 'election_won' || id === 'election_lost') && s.player.lastElection ? { year: s.player.lastElection.year, month: s.player.lastElection.month ?? ELECTION_MONTH } : undefined);

/** How far the day has gone at this step of it. */
function momentOf(id: string, v: StageView): Moment {
  if (id === 'stage_road') return 'hidden';
  if (/^(stage_(stand|wing|dawn)|battle|battle_deploy|clades_mancinus_\d)$/.test(id)) return 'before';
  if (id === 'capt_rout' || (/^clades_/.test(id) && v.step >= v.of && v.of > 1)) return 'lost';
  if (id === 'town_falls') return 'won';
  return id === 'stage_shock' || (/^clades_/.test(id) && v.step === 1) || (v.of > 1 && v.step < v.of) || /ambush|skirmish/.test(id) ? 'shock' : 'press';
}

/** ...and the last act of two great defeats is told after dark, though the day was dust and sun. */
/** The scenes in a room that their words set after dark: only the lamps light them. */
/** Where a day of the histories was fought, if that was not the province that the army marched from (R848). */
const LANDS: Record<string, string> = { 'dacia.tapae': 'Dacia', 'dacia.sarmizegetusa': 'Dacia', 'hannibal.zama': 'Africa', 'mithridates.athens': 'Greece', 'mithridates.chaeronea': 'Greece', 'lucullus.cabira': 'Pontus', 'lucullus.tigranocerta': 'Armenia', 'lucullus.lycus': 'Pontus', 'carrhae.carrhae': 'Mesopotamia', 'parthia2.ctesiphon': 'Mesopotamia', 'parthia2.armenia': 'Armenia', 'goths.beroe': 'Thrace', 'cimbri.vercellae': 'Italy', 'cimbri.noreia': 'Noricum', 'jewish.jerusalem': 'Judaea', 'jewish.masada': 'Judaea', 'gaul.britannia': 'Britain' };
const landOf = (c: Ctx, id: string): string | undefined => LANDS[c.hw && c.ch ? `${c.hw}.${c.ch}` : id.replace(/^hwc_(\w+?)_/, '$1.')];
const BY_LAMP = new Set(['stage_heir', 'purple_passes', 'palat_night', 'puer_night']);
const NIGHTS = new Set(['clades_cannae_3', 'clades_carrhae_3']);
function battleView(s: GameState, c: Ctx, id: string, v: StageView, ask: StageAsk): void {
  const war = warOfScene(s, c), cmd = s.player.command, edge = Number(c.edge ?? 0) / 100;
  const hist = HIST_BY_ID[String(c.hw ?? war?.hist ?? '')];
  const civil = id === 'cw_battle' || id === 'purple_battle';
  const robbers = !war && !hist && !civil; // a great war's last day is seen when the war is already over: its enemy has a name still (R542)
  const name = war?.name ?? hist?.name ?? '', field = fieldOf(c, id) ?? (id === 'staff_battle' || id === 'stage_wing' ? staffDay(s)?.field : undefined);
  v.against ||= civil ? (id === 'purple_battle' || imperialNames(s) ? 'The emperor’s army' : 'The army of the Senate') : robbers ? 'Robbers of the road' : id === 'clades_varus' || /^clades_varus/.test(id) ? 'The Cherusci' : cap(foeOf(name || 'the enemy'));
  v.look.foe = ask.foe ?? field?.foe ?? (civil ? 'romans' : robbers ? (/^clades_varus/.test(id) ? 'tribes' : 'hillmen') : foeLook(name));
  v.us[0].role = myRole(s);
  const prov = war?.province ?? s.player.soldier?.province ?? s.player.staffPost?.province ?? cmd?.province ?? s.player.post?.province ?? hist?.province;
  v.place = ask.place ?? landOf(c, id) ?? (civil ? 'Italy' : (PROVINCES[prov ?? ''] ? provinceNameIn(prov!, s.year) : 'In the field'));
  const chief = s.player.soldier || s.player.staffPost ? s.people[s.player.staffPost?.governorId ?? ''] ?? governorOf(s, s.player.soldier?.province ?? '') : undefined;
  // on a day the histories date, the man who held the command that day, though another holds it when the news is told
  const held = s.player.command ? undefined : generalOf(s, c, id);
  if (held) { if (held.id !== s.playerId) v.us.push({ id: held.id ?? '', role: 'in command', ...(held.name ? { name: cap(held.name) } : {}) }); }
  else if (chief?.alive && chief.id !== s.playerId) v.us.push({ id: chief.id, role: 'in command' });
  const text = c.hw && c.ch ? hist?.chapters.find((x) => x.id === c.ch) : /^hwc_/.test(id) ? HIST_BY_ID[id.split('_')[1]]?.chapters.find((x) => id.endsWith(`_${x.id}`)) : undefined;
  const words = `${text?.title ?? ''} ${text?.scene ?? ''} ${text?.orders ?? ''}`;
  // the ground: chosen for a general's battle; told by the scene for the rest (engine/stageField.ts)
  const hot = hotLand(prov);
  if (/ambush|skirmish/.test(id)) v.look.road = true;
  v.look.ground = (cmd?.battle?.ground as Ground | undefined) ?? field?.ground ?? (id === 'town_falls' || c.walls || text?.wall || (s.player.soldier && isWall(c)) ? 'walls' : /ambush|skirmish/.test(id) ? (id === 'ambush' ? 'forest' : 'pass') : /^clades_varus/.test(id) ? 'forest'
    : text ? (/river|bridge|ford|lake/i.test(words) ? 'river' : /forest|wood|marsh/i.test(words) ? 'forest' : /\bpass\b|ravine|defile/i.test(words) ? 'pass' : /hill|ridge|mountain|slope/i.test(words) ? 'hills' : 'plain')
      : v.look.foe === 'hillmen' || v.look.foe === 'slaves' ? 'hills' : hot && (v.look.foe === 'riders' || v.look.foe === 'mailed') ? 'desert' : 'plain');
  if (id === 'hg_hier_tower') v.look.did = 'breach'; // it went this morning, with a length of the wall
  // the beasts the scouts describe on a king's wings (engine/battle.ts) are there on the day
  v.look.elephants = !!field?.elephants || (!!cmd?.battle && (/beasts|elephants/.test(String(c.v ?? '')) || (id === 'battle_crisis' && /^pikes_beasts/.test(s.sflags.battleDeploySeen ?? ''))));
  v.look.folk = field?.folk ?? (/^clades_varus/.test(id) ? 'germans' : folkOf(name));
  v.look.dry = field?.dry ?? (hot || undefined);
  // (a day of the histories is seen where it was fought, and not under the sky of the man's own province)
  v.look.sky = NIGHTS.has(id) ? 'night' : field?.sky ?? (/^hg_/.test(id) ? 'clear' : v.look.ground === 'desert' ? 'dust' : v.look.winter && !hot && v.look.ground !== 'walls' && v.look.ground !== 'rampart' && !/^hispania|^sardinia|^sicilia|^italia$/.test(prov ?? '') ? 'snow' : 'clear');
  const arc = EVENTS[id]?.arc;
  if (/^clades_/.test(id)) v.tide = [0.42, 0.26, 0.14][(arc?.stage ?? 1) - 1] ?? 0.2;
  else if (id === 'capt_rout') v.tide = 0.1;
  else if (id === 'town_falls') v.tide = 0.9;
  // the odds the answers show, and not a guess of its own: a man told 86% was shown two even sides (R554)
  else if (civil) v.tide = civilNow(s)?.odds ?? 0.5 + clamp((s.flags.cwProgress ?? 0) / 250, -0.3, 0.3) + edge;
  else if (cmd?.battle && war) v.tide = battleOdds(s, (cmd.battle.tactic ?? 'steady') as Tactic, cmd.battle.ground as Ground | undefined);
  else if (/ambush|skirmish/.test(id)) v.tide = 0.32 + edge * 2.4;
  else {
    const base = c.odds !== undefined ? Number(c.odds) / 100 : 0.5 + clamp((war?.progress ?? 0) / 400, -0.14, 0.14);
    v.tide = clamp(base, 0.2, 0.8) + edge * 2.4 - (c.press ? 0.03 : 0);
  }
}

function trialView(s: GameState, c: Ctx, id: string, v: StageView): void {
  const t = s.player.trial;
  v.place = 'Rome';
  if (/^ftrial/.test(id)) {
    v.unit = 'votes'; v.tide = speechOdds(s);
    if (alive(s, c.pid)) v.us.push({ id: String(c.pid), role: 'the accused' });
    if (alive(s, c.aid)) v.them.push({ id: String(c.aid), role: 'the accuser' });
  } else if (/^day_court/.test(id)) {
    // the woman's suit for her freedom (engine/diesForensis.ts): the board of ten, or a magistrate
    v.us[0].role = 'with the box'; if (alive(s, c.pid)) v.us.push({ id: String(c.pid), role: 'speaks for her' });
    v.tide = Number(c.p) / 1000; v.look.woman = true;
    if (s.year < -20) { v.unit = 'votes'; v.groups = [{ name: 'The ten', n: 10, yours: id === 'day_court_urn' ? Number(c.n) : Math.round(10 * v.tide) }]; } else v.unit = 'mind';
    return;
  } else if (t) {
    const mine = t.playerRole === 'defendant', opp = mine ? t.prosecutorId : t.defendantId;
    v.us[0].role = mine ? 'the accused' : t.playerRole === 'advocate' ? 'for the defence' : 'the accuser';
    if (alive(s, opp)) v.them.push({ id: opp, role: mine ? 'the accuser' : 'the accused' });
    v.unit = ['judge', 'prefect', 'recoverers'].includes(courtKind(s)) ? 'mind' : 'votes';
    v.tide = trialChance(s, 'self');
    // the day of a trial with a witness nobody announced has four hours (engine/trialTurn.ts)
    if (t.charge !== 'civil' && (t.turn || c.main || c.led || id === 'trial_day')) { v.of = 4; v.step = c.main ? 2 : id === 'trial_verdict' ? 4 : id === 'trial_speech' ? 3 : v.step; }
    if (c.main && alive(s, c.w)) v.them.unshift({ id: String(c.w), role: 'the witness' });
    v.title ||= CHARGES[t.charge]?.name ?? '';
    v.look.set = t.charge !== 'civil' && juriesGone(s) ? 'hall' : 'forum';
  }
  // before 149 BC the thirty-five tribes vote on a man, and not fifty jurors (engine/bench.ts)
  if (v.unit === 'votes' && s.year < JURIES_FROM) v.groups = [{ name: 'The tribes', n: 35, yours: Math.round(35 * v.tide) }];
  else if (v.unit === 'votes') v.groups = [{ name: 'The jurors', n: 50, yours: Math.round(50 * v.tide) }];
}

/** The hours of a man's first polling day (engine/primaComitia.ts fills it in): the two crowds in front of the ropes, and
 *  who has come for him and against him. */
export const DAY_CROWD: { of?: (s: GameState, id: string, c: Ctx) => { mine: number; his: number; was: [number, number]; says: string; us: { id: string; role: string }[]; them: { id: string; role: string }[]; near: StageNear } | undefined } = {};
/** the man who came for him and the one who speaks against him, as they are drawn beside him */
export interface StageNear { pro?: 'm' | 'f'; con?: 'here' | 'sits'; great?: boolean }
function electionView(s: GameState, c: Ctx, id: string, v: StageView): void {
  if (id === 'discessio') { v.unit = 'none'; v.look.set = 'curia'; v.place = 'The Senate house'; return; } // no man is elected: a motion is voted on (engine/discessio.ts)
  if (id === 'honos_vote') { v.unit = 'none'; v.look.set = 'campus'; v.place = 'The Forum'; return; } // a law of his own (engine/honos.ts)
  if (/^hg_tab_/.test(id)) { v.unit = 'none'; v.look.set = 'campus'; v.place = 'The Campus Martius'; return; } // other men stand: he only votes (engine/tabella.ts)
  const night = s.player.lastElection, done = id === 'election_won' || id === 'election_lost';
  const office = String(c.office ?? s.player.candidacy?.office ?? night?.office ?? 'quaestor'), curia = senateChooses(s);
  v.unit = 'votes';
  // the night before either vote is a street in the dark; no wall asks a senator for his vote, so there is no notice on it then
  v.look.set = id === 'election_eve' || id === 'senate_eve' ? 'night' : curia ? 'curia' : 'campus';
  if (id === 'senate_eve') v.look.act = 'consulars';
  v.place = v.look.set === 'night' ? 'Rome' : curia ? 'The Senate house' : 'The Campus Martius';
  v.title = `For ${OFFICES[office]?.name ?? 'office'}`;
  if (curia && !done) v.of = 2;
  if (curia && done) { v.step = 2; v.of = 2; }
  // the names are read at the end of a first polling day, however many hours it had (engine/primaComitia.ts)
  if (done && night && s.sflags.primaOf === s.playerId && s.flags.dayVotesYear === night.year && s.flags.primaSteps) v.step = v.of = s.flags.primaSteps;
  let rivals: { id: string; role: string }[];
  if (done && night) {
    v.tide = id === 'election_won' ? (Number(c.place) === 1 ? 0.86 : 0.72) : clamp(0.42 - 0.05 * (Number(c.place) - night.seats), 0.12, 0.4);
    const list = night.rows.filter((r) => r.id !== s.playerId);
    rivals = list.slice(0, id === 'election_won' ? Math.max(1, Math.min(3, night.seats - 1)) : Math.min(3, night.seats)).map((r) => ({ id: r.id, role: night.rows.findIndex((x) => x.id === r.id) < night.seats ? 'elected' : 'defeated' }));
  } else {
    v.tide = s.player.candidacy ? (id === 'polling_day' ? withDay(s, 0) : winChance(s, office)) : 0.5;
    // the man the scene names stands first among the faces
    const chief = liveRival(s)?.id, field = projectRace(s, office).filter((r) => !r.isPlayer && r.id !== chief);
    rivals = [...(chief ? [{ id: chief, role: 'your chief rival' }] : []), ...field.map((r) => ({ id: r.id, role: '' }))].slice(0, 3);
  }
  v.them = rivals.filter((r) => alive(s, r.id));
  v.groups = voters(s, office, v.tide);
  // he has seen this vote counted part by part (engine/comitia.ts): no other count is made of it
  if (done && night?.seen) { v.unit = 'none'; v.groups = []; v.step = v.of = 1; }
  const day = DAY_CROWD.of?.(s, id, c);
  if (day) { v.unit = 'none'; v.groups = []; v.says = day.says; v.us.push(...day.us); v.them = day.them; v.poll = { phase: 'count', mine: day.mine, his: day.his, was: day.was, near: day.near }; }
}

/** A day of his own: nothing is weighed, and those who belong to him are there. */
function honourView(s: GameState, c: Ctx, v: StageView, road = false, ask?: StageAsk): void {
  v.unit = 'none';
  if (!road && !ask?.of) { v.of = 1; v.step = 1; } // the way to the throne has its steps (engine/throneRoad.ts)
  const wife = wifeNow(s), mother = motherNow(s);
  v.look.wife = !!wife; v.look.mother = !!mother; v.look.children = Math.min(3, childrenNow(s).length);
  if (road) {
    if (s.sflags.ward === s.playerId) v.look.boy = true;
    // the beaten emperor is drawn at his size, and whoever has come to see the new one as what she is
    const p = s.people[v.look.boy ? s.sflags.puer_regent ?? '' : ask?.set === 'fallen' ? s.sflags.thr_foe ?? '' : String(c.pid ?? '')];
    if (p) { v.look.woman = p.gender === 'f'; v.look.children = s.year - p.birthYear < 16 ? -1 : 0; }
  }
  if (!road) v.look.office = String(c.office ?? '');
  if (ask?.set === 'packing') v.look.rite = houseHasMasks(s) ? 'noble' : 'plain';
  if (ask?.set === 'toga') { v.look.rite = houseHasMasks(s) ? 'noble' : 'plain'; if (s.sflags.inheritedFoe && s.families[s.sflags.inheritedFoe]) v.look.act = 'gift'; }
  if (c.prov) v.look.dry = hotLand(String(c.prov)) || undefined;
  if (c.name) { v.look.foe = foeLook(String(c.name)); v.look.folk = folkOf(String(c.name)); }
}

/** The people beaten in the last war won under the player's command, from the annals: the captives walk in his triumph. */
export function beaten(s: GameState): string {
  for (let i = s.log.length - 1; i >= 0; i--) { const m = /^VICTORY: the war against (.+) in .+ is won under your command!/.exec(s.log[i].text); if (m) return m[1]; }
  return '';
}
function triumphView(s: GameState, id: string, v: StageView): void {
  const foe = beaten(s);
  v.unit = 'crowd'; v.tide = clamp(0.3 + s.player.popularity / 150, 0.1, 0.94);
  v.look.foe = foe ? foeLook(foe) : 'tribes'; v.look.horse = id === 'ovation';
  v.look.elephants = v.look.foe === 'punic';
  v.against = foe ? `${cap(foeOf(foe))}, in chains` : 'The captives';
  v.us[0].role = id === 'ovation' ? 'on horseback, in myrtle' : 'in the chariot';
  v.place = 'The Sacred Way';
}

function funeralView(s: GameState, c: Ctx, id: string, v: StageView, home: boolean): void {
  const deadId = String(c.deadId ?? c.dead ?? c.pid ?? ''), dead: Person | undefined = s.people[deadId] ?? named(s, String(c.name ?? ''));
  const own = id === 'death_in_family' || id === 'succession' || id === 'mask_funeral' || id === 'child_eulogy';
  const christian = own ? isChristian(s) : false;
  const masks = own ? houseHasMasks(s) : !!dead && ancestralMasks(s, dead);
  v.unit = 'crowd';
  v.look.rite = christian ? 'christian' : masks && (own ? s.player.inRome : true) ? 'noble' : 'plain';
  v.look.woman = id === 'mask_funeral' || (dead ? dead.gender === 'f' : /^(wife|mother|daughter|sister|aunt|niece|grandmother|granddaughter|kinswoman|stepmother|daughter-in-law|sister-in-law)$/.test(String(c.rel ?? '')));
  v.look.set = home ? 'house' : v.look.rite === 'noble' || id === 'succession' ? 'forum' : 'road';
  const prestige = s.families[own ? s.playerFamilyId : String(c.fam ?? dead?.familyId ?? '')]?.prestige ?? 20;
  v.tide = clamp((v.look.rite === 'noble' ? 0.42 : 0.2) + prestige / 220 + (own ? s.player.popularity / 400 : 0), 0.1, 0.92);
  v.place = v.look.set === 'forum' ? 'The Forum' : v.look.set === 'house' ? 'Your atrium' : s.player.inRome ? 'The road outside the walls' : 'Far from Rome';
  v.us[0].role = own ? 'head of the house' : s.princepsId === s.playerId ? 'the Princeps' : 'in the crowd';
  if (dead) v.them.push({ id: dead.id, role: c.age ? `died at ${c.age}` : dead.deathYear !== undefined ? `died at ${Math.max(0, dead.deathYear - dead.birthYear - (dead.birthYear < 0 && dead.deathYear > 0 ? 1 : 0) - (dead.deathYear === s.year && s.month < dead.birthMonth ? 1 : 0))}` : 'the dead' });
  else v.against = String(c.name ?? c.deceased ?? (id === 'mask_funeral' ? 'Your aunt' : 'One of the house'));
  if (alive(s, c.heir)) v.us.push({ id: String(c.heir), role: 'the heir' });
}
/** His own end. Another man is head of the house by now: the scene is the dead man's still, and shows him and not the heir. */
function deathView(s: GameState, c: Ctx, id: string, v: StageView): void {
  const dead: Person | undefined = s.people[String(c.deadId ?? '')] ?? Object.values(s.people).filter((p) => !p.alive && fullName(p) === String(c.deceased)).sort((a, b) => (b.deathYear ?? -9999) - (a.deathYear ?? -9999))[0], bed = id === 'mors_lectus';
  v.unit = 'none'; v.of = 1; v.step = 1; v.title = '';
  v.us = dead ? [{ id: dead.id, role: bed ? '' : `died at ${c.age}` }] : [];
  if (alive(s, c.heirId)) v.them = [{ id: String(c.heirId), role: 'the heir' }];
  v.look.set = bed ? 'bed' : 'news';
  v.look.rite = isChristian(s) ? 'christian' : houseHasMasks(s) && inRomeWords(c.where) ? 'noble' : 'plain';
  if (bed) v.look.at = atBed(s, String(c.at ?? ''), !!c.slaveName);
  const where = String(c.where ?? '');
  v.look.act = /camp/.test(where) ? 'camp' : bed && !/in his house in Rome/.test(where) ? 'away' : undefined; // the masks of his fathers hang at Rome
  v.place = !bed ? 'The house' : /in his house in Rome/.test(where) ? 'Your house in Rome' : cap(where.replace(/^in (?=[A-Z])/, '').replace(/^in camp/, 'the camp').replace(/^in exile/, 'exile') || 'Rome');
}
/** Those whom the text names at the bed, in its order. */
function atBed(s: GameState, at: string, slave: boolean): BedFigure[] {
  const out: BedFigure[] = [], young = (name: string) => Object.values(s.people).some((p) => p.alive && shortName(p) === name && s.year - p.birthYear < 14);
  for (const m of at.matchAll(/(?:his|her) (wife|[a-z -]*?(?:daughter|niece|sister|mother|son|nephew|brother|cousin|uncle|father|heir|friend)[a-z -]*?) ([A-Z][^,]*?)(?:, (\d+))?(?=,| and |$)|(the physician)|(his freedman)/g)) {
    if (m[4]) out.push('physician'); else if (m[5]) out.push('freedman');
    else { const f = /daughter|niece|sister|mother/.test(m[1]); out.push(m[1] === 'wife' ? 'wife' : m[1] === 'friend' ? 'friend' : (m[3] ? Number(m[3]) < 14 : young(m[2])) ? (f ? 'girl' : 'boy') : f ? 'daughter' : 'son'); }
  }
  return slave ? [...out, 'slave'] : out;
}
/** the kinsman a mourning names (death_in_family carries his name, not his id) */
function named(s: GameState, name: string): Person | undefined {
  return name ? Object.values(s.people).find((p) => !p.alive && p.deathYear !== undefined && Math.abs(p.deathYear - s.year) <= 1 && (shortName(p) === name || p.praenomen === name)) : undefined;
}

// ——— what came of it ———
/** What the picture shows of an answer, from its own words. */
export function deedOf(kind: StageKind, label: string): { did?: Deed; pose?: Pose } {
  const did: Deed | undefined = kind === 'funeral' ? (/\brostra\b|laudatio yourself|speak in his praise|what you remember of|learn a speech/i.test(label) ? 'rostra' : /^(stay away|step away|let it be known you are glad)/i.test(label) ? 'away' : undefined)
    : kind === 'triumph' && /^(spare|send him home)\b/i.test(label) ? 'spared' : undefined;
  const pose: Pose | undefined = did === 'rostra' || /\b(shout|cry|call|hail|cheer|raise|swear|lead them|to the crowd|to the people)\b/i.test(label) ? 'up' : /\b(in silence|nothing)\b/i.test(label) ? 'fold' : /^(ask|say|tell|speak|give|offer|hand|take|send|accept|greet|thank|promise|answer|show|point|pay|embrace)\b/i.test(label) ? 'out'
    : /^(wait|hold|refuse|decline|keep|listen|stand)\b/i.test(label) ? 'fold' : /^(leave|go|walk|turn|kneel|bow|yield)\b/i.test(label) ? 'down' : undefined;
  return { ...(did ? { did } : {}), ...(pose ? { pose } : {}) };
}
/** The large word over the last picture; '' when the scene keeps its own title. */
export function closeWord(v: StageView): string {
  const won = v.end === 'won';
  if (v.kind === 'battle' && v.end === 'over') return v.look.did === 'hurt' ? 'Wounded' : '';
  if (!v.end || v.end === 'over') return '';
  if (v.kind === 'triumph') return v.look.horse ? '' : 'Io Triumphe';
  if (v.kind === 'battle') return v.look.ground === 'walls' ? (won ? 'The Town Is Taken' : 'The Wall Has Held') : v.look.ground === 'rampart' ? (won ? 'The Rampart Is Held' : 'The Rampart Is Lost') : v.look.road ? (won ? 'The Road Is Yours' : 'Beaten on the Road') : won ? 'Victory' : 'Defeat';
  if (v.kind !== 'trial') return '';
  if (v.look.woman) return won ? 'She Is Free' : 'She Is Taken Away';
  const role = v.us[0]?.role;
  if (v.unit === 'mind' && v.look.set !== 'hall') return won ? 'Judgment for You' : 'Judgment Against You'; // damages, not a condemnation
  return role === 'the accused' ? (won ? 'Acquitted' : 'Condemned') : role === 'the accuser' ? (won ? 'He Is Condemned' : 'He Is Acquitted') : won ? 'He Is Acquitted' : 'He Is Condemned'; // you spoke for him
}
/** What the picture shows when it is over, in a line. */
export function overSays(v: StageView): string {
  const walls = v.look.ground === 'walls', held = v.look.ground === 'rampart', sea = v.look.ground === 'sea';
  if (v.kind === 'battle') return v.end === 'won' ? (walls ? 'The gate is open, and your men are on the wall' : held ? 'They have left their ladders and run' : sea ? 'They are running, and the beach is yours' : v.look.road ? 'They are running, and you still have the road' : 'They are running, and their standards are in your hands')
    : v.end === 'lost' ? (walls ? 'The wall has held, and your men are coming back from it' : held ? 'They are over the wall' : sea ? 'Your men are running for the ships' : 'Your men are running, and the enemy has the field') : v.look.did === 'hurt' ? 'The fighting has stopped, and you are among the wounded' : 'The fighting has stopped, and they are looking for the wounded';
  if (v.kind === 'trial') return v.look.woman ? (v.end === 'won' ? 'She walks out of the Forum on her own feet' : 'They are taking her away') : v.unit === 'mind' ? (v.end === 'won' ? 'It is said, and your friends have their arms in the air' : 'It is said, and his friends have their arms in the air') : v.end === 'won' ? 'The benches are empty, and the crowd has you on its shoulders' : 'The benches are empty, and the noise is round the other man';
  if (v.kind === 'triumph') return v.look.horse ? 'The crowd has its arms in the air' : 'The laurel is laid before Jupiter, and the city shouts';
  return sayOf(v.kind, v.unit, v.tide, v.moment, walls);
}
/** The figures by which the window sees which way an answer went. */
export function digest(s: GameState): Record<string, number> {
  const p = s.player, me = pc(s);
  return { battles: s.stats.battlesWon, trials: s.stats.trialsWon, trial: p.trial ? 1 : 0, field: p.command?.battle ? 1 : 0, dig: me?.dignitas ?? 0, health: me?.health ?? 0, pop: p.popularity, renown: p.soldier?.renown ?? 0, cw: s.flags.cwProgress ?? 0, wars: s.world.wars.length, men: p.command?.roster?.length ? p.command.roster.reduce((a, l) => a + l.strength, 0) / p.command.roster.length : 0, head: s.playerId === me?.id ? 1 : 0, loyal: p.command?.loyalty ?? 0 };
}
export type Outcome = 'won' | 'lost' | undefined;
/** a day of the histories, as this game has written it down */
const dayWas = (s: GameState, id: string): Outcome => { const d = s.sflags[id]; return d === 'won' || d === 'lost' ? d : undefined; };
/** the scenes of a rout, or of a town already taken, whatever is answered in them */
const closeOf = (v: StageView, id: string, won: Outcome): StageClose | undefined => won ?? (v.kind === 'triumph' ? 'done' : v.kind !== 'battle' || v.look.set === 'eve' || v.moment === 'before' || v.moment === 'hidden' ? undefined : v.moment === 'lost' || id === 'capt_rout' ? 'lost' : v.moment === 'won' ? 'won' : 'over');
/** The bill: the men, the war, and those who were there. */
function afterOf(s: GameState, v: StageView, c: Ctx, end: StageClose | undefined, was: Record<string, number>, now: Record<string, number>): StageView['after'] {
  if (!end) return undefined;
  const out: { label: string; value: string }[] = [], n = Math.round(was.men - now.men);
  if (v.kind === 'battle') {
    if (was.men > 0 && now.men > 0 && n > 0) out.push({ label: 'Men lost', value: `${n} in every hundred` });
    if (c.war && end !== 'over' && now.wars < was.wars && !warById(s, c.war)) out.push({ label: 'The war', value: end === 'won' ? 'over, and won' : 'over, and lost' });
    const chief = v.us.slice(1).find((u) => u.role === 'in command' && !(s.player.soldier && (end === 'lost' || v.moment === 'lost' || s.people[u.id]?.alive === false))), who = chief && (s.people[chief.id] ? shortName(s.people[chief.id]) : chief.name);
    const saw = who ? who : /^(?!0 ).*legions?$/.test(v.us[0]?.role ?? '') ? `your ${v.us[0].role}` : s.player.soldier ? 'your century' : 'the men with you';
    out.push({ label: 'Seen by', value: cap(saw) });
  } else if (v.kind === 'trial') out.push({ label: 'Seen by', value: v.look.set === 'hall' ? 'The council in the hall' : v.look.woman ? 'Those who stopped to listen' : v.unit === 'mind' ? 'The judge and his advisers' : 'The whole Forum' });
  else if (v.kind === 'triumph') out.push({ label: 'Seen by', value: 'The whole city' });
  return out;
}
/** The scene as it stands after the last answer: the tide run out one way or the other, and how the day is to be called. */
export function stageEnd(s: GameState, v: StageView, pe: PendingEvent, was: Record<string, number>, label = ''): { view: StageView; won: Outcome } {
  const now = digest(s), c = pe.ctx, main = String(c.main ?? pe.eventId);
  let won: Outcome, tide = v.tide;
  if (v.kind === 'battle') {
    if (/^hwc_/.test(main)) won = dayWas(s, main) ?? (now.loyal === was.loyal ? undefined : now.loyal > was.loyal ? 'won' : 'lost'); // the last battle of a war ends the command with it, and no loyalty is left to read
    else if (main === 'battle' || main === 'battle_deploy' || main === 'battle_crisis' || main === 'battle_price') won = was.field && !now.field ? (now.battles > was.battles ? 'won' : 'lost') : undefined;
    else if (main === 'cw_battle') won = now.cw > was.cw ? 'won' : 'lost';
    else if (main === 'purple_battle') won = s.princepsId === s.playerId ? 'won' : 'lost';
    else if (c.good !== undefined && main !== 'capt_rout') won = Number(c.good) ? 'won' : 'lost';
    else if (/^(clades|capt|town)/.test(main)) won = undefined;
    else if (c.hw && c.ch && dayWas(s, `hwc_${c.hw}_${c.ch}`)) won = dayWas(s, `hwc_${c.hw}_${c.ch}`);
    else if (s.player.soldier) won = now.health <= was.health - 6 ? undefined : now.renown - was.renown >= 2 ? 'won' : undefined;
    else won = now.health < was.health - 5 ? undefined : now.dig - was.dig >= 3 || now.loyal > was.loyal ? 'won' : undefined;
    tide = won === 'won' ? 0.9 : won === 'lost' ? 0.1 : v.tide;
  } else if (v.kind === 'trial') {
    if (main === 'day_court_urn') won = Number(c.won) ? 'won' : 'lost';
    else if (/^ftrial/.test(main)) won = now.dig > was.dig ? 'won' : now.dig < was.dig ? 'lost' : undefined; // one of his following (engine/followerTrial.ts)
    else if (was.trial && !now.trial) won = now.trials > was.trials ? 'won' : 'lost';
    tide = won === 'won' ? 0.88 : won === 'lost' ? 0.12 : v.tide;
  } else if (v.race) won = v.race.over ? (Number(c.won) ? 'won' : 'lost') : undefined;
  else if (v.kind !== 'election') tide = clamp(v.tide + (now.pop - was.pop) / 40, 0.06, 0.95);
  const moment: Moment | undefined = v.kind !== 'battle' ? undefined : won === 'won' ? 'won' : won === 'lost' ? 'lost' : v.look.set === 'eve' ? 'before' : v.moment === 'before' || v.moment === 'hidden' ? 'shock' : v.moment;
  const end = closeOf(v, main, won), shut: Moment | undefined = v.kind === 'battle' && (end === 'won' || end === 'lost') ? end : moment;
  const view: StageView = { ...v, look: { ...v.look, ...deedOf(v.kind, label), ...(v.kind === 'battle' && end === 'over' && now.health <= was.health - 6 ? { did: 'hurt' as const } : {}) }, tide: v.kind === 'battle' && end === 'won' ? 0.9 : v.kind === 'battle' && end === 'lost' ? 0.1 : tide, moment: shut, ...(end ? { end, after: afterOf(s, v, c, end, was, now) } : {}), groups: v.kind === 'trial' ? v.groups.map((g) => ({ ...g, yours: Math.round(g.n * tide) })) : v.groups };
  if (view.end === 'done' && !view.look.horse && view.us[0]) view.us = [{ ...view.us[0], role: 'at the temple' }, ...view.us.slice(1)];
  if (view.look.did === 'rostra' && view.us[0]) view.us = [{ ...view.us[0], role: 'on the Rostra' }, ...view.us.slice(1)];
  view.says = v.race || (v.kind === 'election' && v.unit === 'none') ? v.says : v.kind === 'throne' || v.kind === 'honour' || v.kind === 'death' ? '' : end ? overSays(view) : sayOf(v.kind, v.unit, tide, moment, v.look.ground === 'walls');
  // an election nobody counted aloud (no figures were kept) still ends: on his friends' shoulders, or with somebody else on them
  if (v.kind === 'election' && !v.poll && /^election_(won|lost)$/.test(main)) { const up = main === 'election_won'; view.poll = { phase: up ? 'won' : 'near', mine: 0, his: 0, was: [0, 0] }; view.unit = 'none'; view.groups = []; view.says = up ? 'The crowd has you on its shoulders' : 'The crowd has somebody else on its shoulders'; }
  return { view, won };
}
/** Whether the scene now first in the queue carries on the one just answered. */
export const goesOn = (from: StageView, to: StageView | undefined): boolean => !!to && to.kind === from.kind && (to.step > from.step || (to.kind === 'election' && to.step === from.step)) && to.of > 1;
