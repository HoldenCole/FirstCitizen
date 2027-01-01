// The road of a life (R888). Three days turn a boy one way or another before he is fifteen (data/vocatio.ts: the war before all
// others, when there is one); what he does with his time draws him too; and at fifteen somebody comes and makes him an offer. A man
// who has no road is turned in his first months, and again when a war breaks out. Once he is on a road what belongs to it costs him a
// point less, his first step is made for him, and three steps stand on his page, each of them paid. No dice: the days are set by the
// seed of the game.
import { OFFERS, ROADS, ROAD_KEYS, TURNS, type Road, type TurnDay } from '../data/vocatio';
import { isWard } from './childState';
import * as fx from './effects';
import { EVENTS } from './events';
import { steady } from './intima';
import { points } from './puncta';
import { collegeOf, isChristian } from './religionState';
import type { GameState } from './types';
import { age, log, netWorth, player, stat } from './util';
import { ASIDE, DRAW, vocOf, type Vocation } from './vocatioState';
import { onThrone } from './whoNow';

const now = (s: GameState): number => s.stats.monthsPlayed;
const begin = (s: GameState): Vocation => (s.voc = { who: s.playerId, lean: {}, seen: [], last: now(s) });
const ready = (s: GameState): Vocation => vocOf(s) ?? begin(s);

// ——— what draws him ———
const DRAWS = new Map<string, Road[]>(); for (const r of ROAD_KEYS) for (const id of ROADS[r].acts) DRAWS.set(id, [...(DRAWS.get(id) ?? []), r]);
/** A month spent on a thing draws him a little that way; a day that turned him, a good deal. */
export function drawn(s: GameState, id: string, by = 0.25): void { for (const r of DRAWS.get(id) ?? []) leanTo(s, r, by); }
export function leanTo(s: GameState, r: Road, by: number): void { if (onThrone(s)) return; const v = ready(s); v.lean[r] = Math.min(30, (v.lean[r] ?? 0) + by); }
DRAW.by = drawn;
export const leans = (s: GameState): Road[] => { const l = vocOf(s)?.lean ?? {}; return ROAD_KEYS.filter((r) => (l[r] ?? 0) >= 2).sort((a, b) => l[b]! - l[a]!); };

// ——— the three steps ———
const priest = (s: GameState): boolean => !!collegeOf(s);
const seenWar = (s: GameState): boolean => !!(s.player.soldier || s.player.aide || s.flags.veteran || s.flags.sawBattle || s.stats.battlesWon || player(s).offices.some((o) => o.office === 'military_tribune'));
export interface Step { what: string; /** how it is done */ how: string; now: number; goal: number; pays: string }
const PAYS = ['6 action points, +4 influence', '6 action points, +5 dignitas', '12 action points, +12 dignitas, −20 stress'];
/** The measure of each step today; the goals are set on the day he chooses. */
function measures(s: GameState, r: Road): number[] {
  const pc = player(s), p = s.player;
  return r === 'arms' ? [stat(pc, 'martial'), seenWar(s) ? 1 : 0, s.stats.battlesWon + (p.decorations?.length ?? 0)] : r === 'forum' ? [stat(pc, 'oratory'), s.flags.casesWon ?? 0, pc.offices.length]
    : r === 'trade' ? [stat(pc, 'stewardship'), p.calling || p.ventures?.length ? 1 : 0, Math.max(0, Math.round(netWorth(s)))] : r === 'gods' ? [stat(pc, 'learning'), priest(s) || (isChristian(s) && p.influence >= 30) ? 1 : 0, Math.floor(p.influence)] : [Math.round(p.popularity), p.clients, Math.round(p.popularity)];
}
function goalsFor(s: GameState, r: Road): number[] {
  const m = measures(s, r), up = Math.max(8, m[0] + 2);
  return r === 'arms' ? [up, 1, m[2] + 1] : r === 'forum' ? [up, m[1] + 3, m[2] + 1] : r === 'trade' ? [up, 1, Math.max(10_000, Math.ceil(m[2] * 2 / 1000) * 1000)] : r === 'gods' ? [up, 1, Math.max(45, m[2] + 15)] : [Math.min(85, Math.max(30, m[0] + 8)), m[1] + 15, Math.min(95, Math.max(60, m[0] + 20))];
}
const SAYS: Record<Road, (s: GameState) => [string, string][]> = {
  arms: () => [['Martial', 'Train at arms, or on the Campus.'], ['See a war', 'Ask for a place on a general\'s staff, or give your name to the legions.'], ['Win a battle, or be decorated', 'In the legions, on a staff, or at the head of an army.']],
  forum: () => [['Oratory', 'Study rhetoric, and speak when you can.'], ['Cases won', 'Plead cases in the courts.'], ['Hold an office of the state', 'Stand for election, or ask for a lesser office.']],
  trade: () => [['Stewardship', 'Manage your affairs, or look into the accounts.'], ['Have a calling or a venture of your own', 'Take up a calling, or finance a venture.'], ['What you are worth', 'Work, build, buy and lend.']],
  gods: (s) => [['Learning', 'Read philosophy, and finish a course.'], isChristian(s) ? ['Be someone in the Church (influence 30)', 'Serve the Church, and help the brethren.'] : ['Hold a priesthood', 'Seek a priesthood.'], ['Influence', 'People come to you with what they can tell nobody else.']],
  people: () => [['Popularity', 'Speak, give, and be seen.'], ['Clients', 'Take on clients.'], ['Popularity', 'Games, speeches, and standing up for them.']],
};
/** The steps of his road, and which he is on. */
export function roadSteps(s: GameState): { road: Road; at: number; steps: Step[] } | undefined {
  const v = vocOf(s); if (!v?.road || !v.goals) return undefined;
  const m = measures(s, v.road), w = SAYS[v.road](s); return { road: v.road, at: v.step ?? 0, steps: w.map(([what, how], i) => ({ what, how, now: m[i], goal: v.goals![i], pays: PAYS[i] })) };
}
/** What is given him is his even above what can be kept: only the month's own share stops there. */
const gives = (s: GameState, days: number): string => { if (ASIDE.got !== undefined) ASIDE.got += days; else s.player.actionsLeft += days; return `+${points(days)} action points`; };
function stepMade(s: GameState, v: Vocation): void {
  const r = roadSteps(s), at = r?.at ?? 3, x = r?.steps[at]; if (!r || !x || x.now < x.goal) return;
  v.step = at + 1; if (at === 2) v.done = 1;
  const got = at === 0 ? [gives(s, 3), fx.influence(s, 4)] : at === 1 ? [gives(s, 3), fx.dignitas(s, 5)] : [gives(s, 6), fx.dignitas(s, 12), fx.stress(s, -20)];
  v.news = `${at === 2 ? `You have come to the end of the road you chose, ${ROADS[r.road].name}` : `A step on your road, ${ROADS[r.road].name}`}. ${x.what}${x.goal > 1 ? `: ${x.goal.toLocaleString('en-US')}` : ''}. ${got.filter(Boolean).join('; ')}.`; log(s, v.news, 'good');
}
export const wayIn = (s: GameState, r: Road): string => (isChristian(s) && ROADS[r].wayFaithful) || ROADS[r].wayIn;
export function takeRoad(s: GameState, r: Road): string {
  const v = ready(s); Object.assign(v, { road: r, since: now(s), step: 0, goals: goalsFor(s, r), way: 1 }); delete v.done; delete v.news;
  return fx.join(`Your road is ${ROADS[r].name}: what belongs to it costs a point less, and the way in (${wayIn(s, r)}) costs nothing, once`, gives(s, 3));
}
/** He may turn off it: what a month is worth, in points. */
export const TURN_OFF = 3;
export function leaveRoad(s: GameState, to: Road): boolean {
  const v = vocOf(s); if (!v?.road || v.road === to || s.player.actionsLeft < TURN_OFF || s.pending.length || isWard(s) && age(s, player(s)) < 15) return false;
  s.player.actionsLeft -= TURN_OFF; const t = takeRoad(s, to); s.player.actionsLeft = Math.max(0, s.player.actionsLeft - 3); log(s, t.replace(/ \+\d+ action points\.?/, '').replace(/[.,;]? *$/, '.'), 'info'); return true;
}

// ——— the days ———
const atWar = (s: GameState): boolean => s.world.wars.length > 0;
/** The bands in which a boy is turned: once in each. */
const BANDS: readonly [number, number][] = [[8, 10], [11, 12], [13, 14]];
const MAN: readonly [number, number] = [16, 45];
const free = (s: GameState): boolean => { const pc = player(s), p = s.player; return !s.gameOver && !s.pending.length && pc.alive && !pc.exiled && p.inRome && !p.soldier && !p.aide && !p.command && !p.candidacy && !p.trial && !onThrone(s) && !s.sflags.capt && !s.sflags.seasonAt; };
/** The war comes first; after it, whatever there is. */
function dayFor(s: GameState, v: Vocation): TurnDay | undefined {
  const a = age(s, player(s)), w = atWar(s), l = TURNS.filter((d) => !v.seen.includes(d.id) && a >= d.ages[0] && a <= d.ages[1] && (!d.war || w) && (d.until === undefined || s.year <= d.until) && (d.from === undefined || s.year >= d.from));
  const war = l.filter((d) => d.war), of = war.length && !v.seen.some((x) => TURNS.some((d) => d.id === x && d.war)) ? war : l; return of[Math.floor(steady(s.seed, v.seen.length, a, 'turned') * of.length)];
}
const held = (s: GameState): boolean => player(s).offices.some((o) => ['praetor', 'consul', 'censor', 'dictator'].includes(o.office));
/** The month's part in it. */
export function vocatioMonthly(s: GameState): void {
  if (onThrone(s) || s.gameOver) return;
  const v = ready(s); delete v.news; if (v.road) { stepMade(s, v); return; }
  if (!free(s)) return;
  const a = age(s, player(s)), turn = (k: string) => { const d = dayFor(s, v); v.seen.push(k); if (d) { v.seen.push(d.id); v.last = now(s); s.pending.push({ eventId: `voc_${d.id}`, ctx: {} }); } };
  if (isWard(s)) {
    if (a >= 15) { if (!v.seen.includes('offer')) { const r = leans(s)[0]; if (r) { v.seen.push('offer'); v.last = now(s); s.pending.push({ eventId: `voc_offer_${r}`, ctx: {} }); } else if (!v.seen.includes('b3')) turn('b3'); } return; }
    const i = BANDS.findIndex(([x, y]) => a >= x && a <= y); if (i < 0 || v.seen.includes(`b${i}`)) return;
    // at a month of the seed's in the first of the years, and in no case later than the last of them
    if (a > BANDS[i][0] || s.month === Math.floor(steady(s.seed, i, 'month') * 12)) turn(`b${i}`);
    return;
  }
  if (a < MAN[0] || a > MAN[1] || held(s) || now(s) < (v.not ?? 0)) return;
  if (v.to) { const r = v.to; delete v.to; v.seen.push('offer'); v.last = now(s); v.not = now(s) + 36; s.pending.push({ eventId: `voc_offer_${r}`, ctx: {} }); return; }
  const war = s.world.wars.find((w) => w.startedYear === s.year && !v.seen.includes(`w_${w.id}`));
  if (!v.seen.includes('man')) { if (now(s) - (v.last ?? 0) >= 3) { if (war) v.seen.push(`w_${war.id}`); turn('man'); } }
  else if (war && now(s) - (v.last ?? 0) >= 24) turn(`w_${war.id}`);
}

const blank = (): string => 'Not this';
for (const d of TURNS) EVENTS[`voc_${d.id}`] = {
  id: `voc_${d.id}`, image: d.image, title: () => d.title, text: () => d.text,
  options: [...d.ways.map((w) => ({ label: w.say, hint: () => `Draws you towards ${ROADS[w.to].name}; stress −3`, effect: (s: GameState) => { leanTo(s, w.to, 4); if (!isWard(s)) ready(s).to = w.to; return `${w.then} You are drawn to ${ROADS[w.to].name}. ${fx.stress(s, -3)}.`; } })),
    { label: 'Go home.', hint: () => 'It draws you nowhere', effect: (s: GameState) => { if (!isWard(s)) ready(s).not = now(s) + 24; return 'You go home. It was somebody else\'s day.'; } }],
};
const other = (s: GameState, r: Road): Road | undefined => leans(s).find((x) => x !== r);
for (const r of ROAD_KEYS) { const o = OFFERS[r]; EVENTS[`voc_offer_${r}`] = {
  id: `voc_offer_${r}`, image: o.image, title: () => o.title, text: (s) => (isChristian(s) && o.faithful) || o.text, valid: (s) => !vocOf(s)?.road,
  options: [
    { label: o.yes, hint: () => `Your road is ${ROADS[r].name}: its actions cost a point less, the first step costs nothing, and three steps are paid; +6 action points`, effect: (s) => `${o.then} ${takeRoad(s, r)}` },
    { label: 'You have something else in mind.', labelFn: (s) => { const x = other(s, r); return x ? `Say that you mean to be ${ROADS[x].says}.` : blank(); }, hidden: (s) => !other(s, r), blocked: (s) => (other(s, r) ? null : 'Nothing else draws you.'), hint: (s) => { const x = other(s, r); return x ? `Your road is ${ROADS[x].name} instead, on the same terms` : ''; }, effect: (s) => `You say it, and find that you mean it. ${takeRoad(s, other(s, r) ?? r)}` },
    { label: 'Not yet.', hint: () => 'No road for now. It comes up again with a war, or in a few years', effect: (s) => { ready(s).not = now(s) + 36; if (!isWard(s)) ready(s).seen = ready(s).seen.filter((x) => x !== 'man'); return 'You are thanked for your honesty. It stays with you longer than you had thought.'; } },
  ],
}; }
