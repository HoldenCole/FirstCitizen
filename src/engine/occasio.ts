// What the city has this month and not the next: who is where, what is to be seen in the streets, and one chance a man can
// take if he spends an action on it (R720). Who stands where is read from the world's seed and the month, so that looking
// throws no dice: only taking the chance, or a greeting, does.
import type { GameState, Person } from './types';
import { ACTIONS, actionShown } from './actions';
import { isWard } from './childState';
import * as fx from './effects';
import { markNow } from './fortuna';
import { nemesisHead } from './houses';
import { steady } from './intima';
import { placeOf } from './place';
import { inRomeNow } from './presence';
import { chance } from './rng';
import { rivals } from './rivalState';
import { pollMonth } from './romanYear';
import { addOpinion, age, log, player, rankOf, shortName, wearsPurple, withCause } from './util';
import { circusNews } from './quadrigae';
import type { CitySpot, Spot } from './ring';

/** A number from 0 to 1 that stays the same all month, for this world and this question. */
export const omen = (s: GameState, ...what: (string | number)[]): number => steady(s.seed, ...what);
const monthNo = (s: GameState): number => s.year * 12 + s.month;
const abroad = (s: GameState): boolean => placeOf(s).kind !== 'rome';

// ————————————————— Who is where —————————————————
/** The places where a man may be met by chance, and who is likely to be found there. */
const HAUNTS: [CitySpot, (s: GameState, p: Person) => number][] = [
  ['curia', (s, p) => (p.senator ? 1 : 0) + (p.currentOffice === 'consul' ? 5 : p.currentOffice === 'censor' ? 4 : 0) + rankOf(s, p) * 0.3],
  ['courts', (_s, p) => (p.currentOffice === 'praetor' ? 5 : 0) + (p.stats.oratory ?? 0) * 0.2],
  ['rostra', (_s, p) => (p.currentOffice === 'tribune_plebs' ? 6 : 0) + (p.faction === 'populares' ? 1.4 : 0.3)],
  ['baths', (_s, p) => (Math.abs(p.opinion) >= 20 ? 2.5 : 0.8)],
  ['market', (s, p) => (p.currentOffice === 'aedile' || p.currentOffice === 'quaestor' ? 3 : 0) + (rankOf(s, p) <= 2 ? 1.6 : 0.4)],
  ['campus', (s, p) => (age(s, p) < 32 ? 3 : 0.4) + (p.stats.martial ?? 0) * 0.12],
  ['circus', (s, p) => (age(s, p) < 45 ? 1.6 : 0.6)],
];
/** Whom he may run into in the city this month, and where: no one twice, nobody who is not in Rome. */
export function whoIsWhere(s: GameState): Partial<Record<CitySpot, Person>> {
  const out: Partial<Record<CitySpot, Person>> = {};
  if (abroad(s)) return out;
  const foe = nemesisHead(s) ?? rivals(s).map((r) => s.people[s.families[r.famId]?.headId ?? '']).find((p) => p?.alive);
  if (foe && inRomeNow(s, foe)) out.rival = foe;
  const caesar = s.princepsId && s.princepsId !== s.playerId ? s.people[s.princepsId] : undefined;
  if (caesar && wearsPurple(s, caesar) && inRomeNow(s, caesar)) out.palace = caesar;
  const men = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.exiled && !wearsPurple(s, p) && p.id !== foe?.id && age(s, p) >= 17 && age(s, p) < 78 && inRomeNow(s, p));
  const had = new Set<string>(), m = monthNo(s);
  // four of the seven have somebody to meet: which, and whom, changes with the month
  const where = [...HAUNTS].sort((a, b) => omen(s, m, a[0], 'where') - omen(s, m, b[0], 'where')).slice(0, 4);
  for (const [spot, fits] of where) {
    let best: Person | undefined, top = 0;
    for (const p of men) { if (had.has(p.id)) continue; const v = fits(s, p) * (0.25 + omen(s, m, p.id, spot)); if (v > top) { top = v; best = p; } }
    if (best) { out[spot] = best; had.add(best.id); }
  }
  return out;
}

// ————————————————— A greeting —————————————————
/** One man a month may be greeted by name in the street, and it costs no action: which of them is the choice. */
export const canGreet = (s: GameState, p: Person): boolean => !isWard(s) && !s.player.soldier && !player(s).exiled && !abroad(s) && s.flags.greetAt !== s.stats.monthsPlayed + 1 && Object.values(whoIsWhere(s)).some((x) => x?.id === p.id) && p.id !== s.princepsId;
export const greetOdds = (s: GameState, p: Person): number => Math.min(0.9, Math.max(0.15, 0.55 + p.opinion / 160 + (player(s).stats.oratory ?? 0) * 0.015));
export function gladHand(s: GameState, p: Person): string {
  const p0 = greetOdds(s, p); s.flags.greetAt = s.stats.monthsPlayed + 1;
  if (!chance(s, p0)) return 'He walks on.';
  addOpinion(p, 3, 'You greeted him by name');
  return 'He stops for you. His opinion +3.';
}

// ————————————————— A chance —————————————————
export interface Occasion {
  id: string; spot: CitySpot;
  /** the action whose law is this one's too: who may not plead may not do this either */
  like: string;
  ok?: (s: GameState) => boolean;
  /** what is seen, at most a dozen words */
  line: (s: GameState) => string;
  name: (s: GameState) => string;
  cost?: (s: GameState) => number;
  odds: (s: GameState) => number;
  won: (s: GameState) => string;
  lost: (s: GameState) => string;
  /** what shows in the picture */
  sign: 'smoke' | 'crowd' | 'stall' | 'man' | 'ship';
}
const at = (s: GameState, spot: CitySpot): Person | undefined => whoIsWhere(s)[spot];
const heathen = (s: GameState): boolean => s.year < 391;
export const OCCASIONS: Occasion[] = [
  { id: 'fire', spot: 'subura', like: 'market_day', sign: 'smoke', line: () => 'A tenement is burning in the Subura', name: () => 'Send your men with buckets', cost: () => 200, odds: (s) => fx.checkChance(s, 'stewardship', 6),
    won: (s) => fx.join('The next house is saved, and knows by whom', fx.popularity(s, 5), fx.clients(s, 2)), lost: (s) => fx.join('The street is gone before the water comes', fx.popularity(s, 1)) },
  { id: 'poor_man', spot: 'courts', like: 'plead_case', sign: 'man', line: () => 'A poor man stands in court with nobody beside him', name: () => 'Stand up and speak for him', odds: (s) => fx.checkChance(s, 'oratory', 7),
    won: (s) => fx.join('He goes home, and tells the whole street', fx.popularity(s, 4), fx.dignitas(s, 1)), lost: (s) => fx.join('He thanks you all the same', fx.stress(s, 3)) },
  { id: 'crowd', spot: 'rostra', like: 'speech_rostra', sign: 'crowd', line: () => 'A crowd has gathered at the Rostra, and nobody is speaking', name: () => 'Climb up and speak', odds: (s) => fx.checkChance(s, 'oratory', 9),
    won: (s) => fx.join('They came for nothing, and stayed for you', fx.popularity(s, 6), fx.influence(s, 1)), lost: (s) => fx.join('Somebody laughs, and then everybody does', fx.popularity(s, -3)) },
  { id: 'alone', spot: 'baths', like: 'go_baths', sign: 'man', ok: (s) => !!at(s, 'baths'), line: (s) => `${shortName(at(s, 'baths')!)} sits alone in the hot room`, name: () => 'Sit down beside him', odds: (s) => fx.checkChance(s, 'intrigue', 6),
    won: (s) => { const p = at(s, 'baths')!; addOpinion(p, 7, 'You sat with him in the hot room'); return fx.join('He says more than he meant to, and likes you for it', 'his opinion +7'); }, lost: (s) => { const p = at(s, 'baths')!; addOpinion(p, -2, 'You would not leave him in peace'); return fx.join('He came there to be alone', 'his opinion −2'); } },
  { id: 'books', spot: 'market', like: 'study_philosophy', sign: 'stall', line: () => 'A ruined man\'s books are for sale by the basket', name: () => 'Buy a basket, and read it', cost: () => 400, odds: (s) => Math.max(0.15, 0.7 - (player(s).stats.learning ?? 0) * 0.04),
    won: (s) => fx.join('Under the cookery there is a whole Thucydides', fx.improve(s, 'learning')), lost: (s) => fx.join('Farming, mostly, and mice. You sell the basket again', fx.money(s, 150)) },
  { id: 'race', spot: 'campus', like: 'train_arms', sign: 'crowd', ok: (s) => age(s, player(s)) < 50, line: () => 'Young men are racing horses on the Campus', name: () => 'Ride against them', odds: (s) => fx.checkChance(s, 'martial', 8),
    won: (s) => fx.join('You are first at the post, and well watched', fx.popularity(s, 3), fx.dignitas(s, 1)), lost: (s) => fx.join('The horse is first. You are still coming', fx.health(s, -3)) },
  { id: 'grain', spot: 'docks', like: 'finance_venture', sign: 'ship', line: () => 'A grain barge is in, and its owner needs money today', name: () => 'Buy it and sell it on', cost: () => 1500, odds: (s) => fx.checkChance(s, 'stewardship', 7),
    won: (s) => fx.join('The bakers are bidding before it is unloaded', fx.money(s, 2700)), lost: (s) => fx.join('The bottom of it is wet', fx.money(s, 700)) },
  { id: 'slave', spot: 'rival', like: 'cultivate_informants', sign: 'man', ok: (s) => !!foePlan(s), line: () => 'A slave at the back door would like to talk', name: () => 'Buy him a drink', cost: () => 150, odds: (s) => fx.checkChance(s, 'intrigue', 8),
    won: (s) => { const r = foePlan(s)!; r.progress = Math.max(0, r.progress - 15); return fx.join('Now you know what they are about, and spoil a part', 'their plan −15', fx.stress(s, -2)); }, lost: (s) => fx.join('His master sent him to find out what you ask', fx.influence(s, -2)) },
  { id: 'driver', spot: 'circus', like: 'go_races', sign: 'crowd', line: () => 'A driver with a broken wheel is swearing at everybody', name: () => 'Pay for the wheel', cost: () => 300, odds: () => 0.6,
    won: (s) => fx.join('He wins, and points at you with his whip', fx.popularity(s, 5)), lost: (s) => fx.join('He finds the wall with the new one too', fx.popularity(s, 1)) },
  { id: 'altar', spot: 'temple', like: 'sacrifice', sign: 'crowd', ok: heathen, line: () => 'The ox has slipped its rope before the altar', name: () => 'Take it by the horn', odds: (s) => fx.checkChance(s, 'martial', 7),
    won: (s) => fx.join('It goes quietly with you. People speak of a sign', fx.dignitas(s, 2)), lost: (s) => fx.join('It goes where it likes, and so do you', fx.health(s, -4), fx.popularity(s, 2)) },
  { id: 'debtor', spot: 'treasury', like: 'patronage', sign: 'man', line: () => 'A small man owes the treasury a small sum', name: () => 'Pay it for him', cost: () => 350, odds: () => 0.75,
    won: (s) => fx.join('He has six sons, and they all greet you now', fx.clients(s, 4)), lost: (s) => fx.join('He is gone from the city by evening', fx.influence(s, 1)) },
  { id: 'teacher', spot: 'school', like: 'study_rhetoric', sign: 'crowd', line: () => 'A Greek is taking on all comers in debate', name: () => 'Take him on', odds: (s) => fx.checkChance(s, 'learning', 7),
    won: (s) => fx.join('He bows, and asks who taught you', fx.dignitas(s, 1), fx.influence(s, 2)), lost: (s) => fx.join('He proves that you agree with him', fx.stress(s, 3)) },
];
function foePlan(s: GameState) { return rivals(s).find((r) => r.progress >= 15); }

/** after so many years a thing may happen to another man of the house, and not before */
const AGAIN = 30;
/** The chance of this month, if there is one: every two months have one between them. What is left lying may come back
 *  after two years; what was taken does not come back in his life. */
export function occasionNow(s: GameState): Occasion | undefined {
  if (isWard(s) || s.player.soldier || player(s).exiled || age(s, player(s)) < 17 || abroad(s) || s.princepsId === s.playerId || s.flags.occasionAt === s.stats.monthsPlayed + 1) return undefined;
  const m = monthNo(s), slot = Math.floor(m / 2), n = OCCASIONS.length;
  if ((omen(s, slot, 'month') < 0.5 ? 0 : 1) !== m - slot * 2) return undefined;
  const o = [...OCCASIONS].sort((a, b) => omen(s, a.id) - omen(s, b.id))[((slot % n) + n) % n], a = ACTIONS.find((x) => x.id === o.like), had = s.flags[`occ_${o.id}`];
  return a && actionShown(s, a) && !(typeof had === 'number' && s.year - had < AGAIN) && (o.ok?.(s) ?? true) ? o : undefined;
}
export const occasionAt = (s: GameState, spot: Spot): Occasion | undefined => { const o = occasionNow(s); return o?.spot === spot ? o : undefined; };
export const occasionOdds = (s: GameState, o: Occasion): number => o.odds(s);
export function takeOccasion(s: GameState): string {
  const o = occasionNow(s), cost = o?.cost?.(s) ?? 0;
  if (!o) return 'It is over.';
  if (s.pending.length || s.player.actionsLeft < 1) return 'Not enough action points: it takes 2.';
  if (s.player.money < cost) return `Costs ${cost.toLocaleString('en-US')} denarii.`;
  const p = o.odds(s), name = o.name(s);
  s.player.actionsLeft--; s.player.money -= cost;
  const text = fx.answer(withCause(name, () => (chance(s, p) ? o.won(s) : o.lost(s))));
  s.flags[`occ_${o.id}`] = s.year; s.flags.occasionAt = s.stats.monthsPlayed + 1; // when it is over: until then the man in the hot room is still there
  log(s, `${name}: ${text}`, 'info');
  return text;
}

// ————————————————— What is new —————————————————
export interface News { spot: Spot; line: string; sign: Occasion['sign'] | 'none'; /** the first things of the city, before what is only to be seen */ weight: number }
/** What shows in the picture of the city this month: at most one thing at a place. */
export function cityNews(s: GameState): News[] {
  if (abroad(s)) return [];
  const out: News[] = [], pc = player(s), add = (spot: Spot, weight: number, text: string, sign: News['sign'] = 'none'): void => { if (!out.some((x) => x.spot === spot)) out.push({ spot, line: text, sign, weight }); };
  const o = occasionNow(s), t = s.player.trial, cand = s.player.candidacy, m = s.senate.motion;
  if (t) add('courts', 9, t.playerRole === 'prosecutor' ? 'The case you brought is coming' : 'Your trial is coming', 'crowd');
  if (cand) { const left = (pollMonth(s) - s.month + 12) % 12; add('campus', 9, left ? `The vote is in ${left === 1 ? 'a month' : `${left} months`}` : 'They vote this month', 'crowd'); }
  if (pc.currentOffice === 'military_tribune' && !s.player.soldier) add('campus', 8, 'Your legion waits for you', 'crowd');
  const f = markNow(s); if (f) add(f.spot as Spot, 8.5, f.line, 'crowd'); // what chance has put in his way (engine/fortuna.ts)
  if (o) add(o.spot, 8, o.line(s), o.sign);
  if (m && m.route === 'senate' && pc.senator && !m.playerSpoke) add('curia', 7, 'The House is sitting on a motion', 'crowd');
  const race = circusNews(s); if (race) add('circus', 6, race, 'crowd');
  if (s.world.plebUnrest >= 60) add('rostra', 5, 'The people are angry', 'crowd');
  if (s.world.grain <= 25) add('market', 5, 'There is no bread to be had', 'crowd');
  return out.sort((a, b) => b.weight - a.weight);
}
