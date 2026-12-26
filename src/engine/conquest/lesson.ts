// What Conquest teaches, and when (R733). Each thing is shown once, at the moment when it is there to be done: a hand on the very
// button, and one line of at most twelve words. A lesson is a road of one to three presses; the hand goes on when one of them is
// done, and the lesson is never seen again when it is over. "First command" (data/conquest/scipio.ts) is laid out so that they
// come one or two to a turn, and here the hand may advise. The great wars only tell what a thing is (facts.ts). While the arrows
// stand, the hand answers them; when the first battle is over they are gone, and it teaches to read him instead (R743). Nothing
// here changes a rule, and nothing waits for the hand. ui/conquestLearn.tsx draws it.
import * as Field from '../acies';
import * as Siege from '../obsidio';
import * as Sea from '../navalia';
import { deeds, givesStep, wiseDeed, type Ordo } from '../ordo';
import { COST } from './proelium';
import { canGo, canLevy, canStorm, missing, musters, oddsAt, oddsGoing, offered, oneMore, priceOf, seatOf, watched, WOO, } from './rules';
import { hungerLine } from './ownFirsts';
import { showsNext } from './first';
import { asSeen, reaches, reachOf, short } from './read';
import { fewOrders, WAVERS, wiseFew } from './firstDay';
import { carefulMoves, fieldStaff } from './staff';
import { fieldMeans } from '../signa';
import { CAP, eats, near, other, placeOf, sideOf, type Army, type Conquest } from './state';

export type LessonId = 'march' | 'end' | 'take' | 'levy' | 'band' | 'arrow' | 'woo' | 'meet' | 'walls' | 'ladders' | 'storm' | 'hunger' | 'fleet' | 'trick' | 'hold' | 'goal' | 'foot' | 'tribe' | 'aide' | 'raise' | 'fill' | 'counsel' | 'settle'
  | 'bread' | 'landing' | 'join' | 'legions' | 'quarry' | 'desert' | 'swear' | 'bribe' | 'ice' | 'bridge' | 'italy' | 'citizens' | 'shadow'
  | 'why' | 'use' | 'orders' | 'charge' | 'spent' | 'lure' | 'arrows' | 'free' | 'reserve' | 'down' | 'shield' | 'open' | 'cover' | 'lean' | 'works' | 'sally' | 'breach' | 'ring' | 'rampart' | 'burn' | 'signals' | 'wind' | 'grapple'
  | 'stay' | 'alone' | 'reach' | 'staff' | 'scout' | 'wing' | 'did' | 'fresh';
/** Where the hand points: a town on the map, a thing to do by its name, a body in the line or one of theirs, a deed in the front rank, a button by a word of its name, or a part of the screen. */
export type Target = { place: string } | { verb: string } | { lane: number } | { foe: number } | { /** by its name: where its button stands is the page's affair */ deed: string } | { like: string } | { at: string };
export interface Step { at: Target; line: string }
export interface Lesson { id: LessonId; road: Step[]; /** only to be seen: it is over with the next press, whatever that is */ look?: true; /** it comes back every turn: the counsel in the battles of the first war */ stays?: true; /** it waits until he hesitates */ late?: true; /** only where there is such a button */ ifThere?: true }

const bandsOf = (n: number): string => `${n} ${n === 1 ? 'band' : 'bands'}`;
const pct = (p: number): string => `${Math.round(p * 100)}%`, turns = (n: number): string => `${n} ${n === 1 ? 'turn' : 'turns'}`;
/** the names of the buttons, as the screens have them */
export const LEVY = 'Levy and buy', STAFF = '.cq-staff .linkish', ENDS = '.cq-end .btn', TRUMPET = '.fg-trumpet', SHUT = '.cq-shut', ODDS = '.cq-odds b';

/** Whoever scouts brings one true thing back: shown where there is a button for it. */
export const SCOUT: Lesson = { id: 'scout', look: true, ifThere: true, road: [{ at: { like: 'scout' }, line: 'A scout brings one true thing. What it means, you decide' }] };
/** In "First command" a thing waits for its turn, so that each turn brings one that is new. */
const NOT_BEFORE: Partial<Record<LessonId, number>> = { take: 2, levy: 3, band: 3, foot: 3, woo: 3, tribe: 3, goal: 3, aide: 4, fleet: 5, trick: 5, use: 5 };
/** how many marches it is on foot */
function byLand(c: Conquest, from: string, to: string): number { const d: Record<string, number> = { [from]: 0 }, q = [from]; while (q.length) { const k = q.shift()!; for (const n of near(c, k)) if (!n.sea && d[n.to] === undefined) { d[n.to] = d[k] + 1; q.push(n.to); } } return d[to] ?? 99; }
/** What "First command" has to teach on the map now, the most pressing first. */
export function mapLessons(c: Conquest, a: Army | undefined, page?: 'levy'): Lesson[] {
  const out: Lesson[] = [], he = other(c.me), put = (id: LessonId, road: Step[], look?: true) => { if (c.turn >= (NOT_BEFORE[id] ?? 1)) out.push({ id, road, ...(look ? { look } : {}) }); };
  if (c.phase !== 'mine' || c.fight) return out;
  const silver = c.silver[c.me], units = sideOf(c, c.me).units;
  // what is bought is shown from the map on: the door to the levy, the row, and the way back
  const shop = (): void => {
    if (!a || !canLevy(c, a)) return; const door: Step = { at: { verb: LEVY }, line: '' }, back = (line: string): Step => ({ at: { at: SHUT }, line });
    const thin = missing(a); if (thin >= 100 && silver >= priceOf(c, { what: 'fill' }, a)) put('fill', [{ ...door, line: `Your ranks are ${bandsOf(Math.round(thin / 100))} of men short` }, { at: { verb: 'Fill the ranks' }, line: 'Old bands made whole: they know their work' }, back('They are whole again. Back to the map')]);
    const aide = a.aide ? undefined : (['foot', 'horse', 'walls'] as const).flatMap((g) => offered(c, c.me).filter((x) => x.gift === g))[0];
    if (aide && silver >= priceOf(c, { what: 'aide', name: aide.name })) put('aide', [{ ...door, line: `${silver} silver. An officer makes the whole army better` }, { at: { verb: aide.name }, line: aide.gift === 'walls' ? `${aide.name}: with him, walls count for little` : `${aide.name} makes all your ${aide.gift} better` }, back('He rides with your general. Back to the map')]);
    const walls = near(c, a.at).some((x) => c.towns[x.to].owner !== c.me && placeOf(c, x.to).rank === 'walls') || c.towns[a.at].owner !== c.me;
    if (!c.strat[c.me] && silver >= priceOf(c, { what: 'strat', strat: 'gate' }) && c.towns[a.at].owner === c.me) put('trick', [{ ...door, line: `${silver} silver. It buys tricks too` }, { at: { verb: walls ? 'A bribed gate' : 'An ambush' }, line: walls ? 'With a bribed gate you storm at once, past the wall' : 'A trick waits here for your next battle' }, back('One trick at a time. Back to the map')]);
  };
  const muster = musters(c, c.me)[0]; if (!a && muster && silver >= priceOf(c, { what: 'army', at: muster })) put('raise', [{ at: { verb: 'Raise an army' }, line: 'Your army is gone, and the war is not. Raise another' }, { at: { verb: `An army at ${placeOf(c, muster).name}` }, line: 'Two bands, and a man to lead them. More can join' }, { at: { at: SHUT }, line: 'They march next turn. Back to the map' }]);
  if (page === 'levy') {
    if (!a || !canLevy(c, a)) return out;
    const n = (k: string) => a.units.filter((u) => u.k === k).length;
    if (a.units.length < CAP && n('horse') < 2 && units.horse && silver >= COST.horse) put('band', [{ at: { verb: units.horse }, line: `Horse stands on both wings. You have ${n('horse') || 'none'}: two are good` }]);
    if (a.units.length < CAP && units.foot && silver >= COST.foot) put('foot', [{ at: { verb: units.foot }, line: 'Foot holds the middle of the line. Buy a band' }, { at: { at: SHUT }, line: 'He has them at once. Back to the map' }]);
    shop();
    return out;
  }
  const hungry = c.armies.find((x) => x.side === c.me && !eats(c, x)); if (hungry) put('hunger', [{ at: { place: hungry.at }, line: hungerLine(c, hungry) }], true);
  const shown = showsNext(c), him = c.armies.find((x) => x.side === he), plan = shown && c.plan.find((p) => { const x = c.armies.find((y) => y.id === p.army); return x && x.at !== p.to; });
  if (plan) { const x = c.armies.find((y) => y.id === plan.army)!; put('arrow', [{ at: { place: plan.to }, line: `The arrow is ${short(x.chief.name)}: he means to go to ${placeOf(c, plan.to).name}` }], true); }
  // the first battle is over: his next move is not shown any more, and what is seen of him has to do
  if (!shown) {
    put('alone', [{ at: { place: him?.at ?? seatOf(c, he) }, line: 'No more arrows: where he marches next is his secret now' }], true);
    const to = him && reaches(c, him); if (him && to?.length) put('reach', [{ at: { place: him.at }, line: to.length > 2 ? `From ${placeOf(c, him.at).name} he can reach ${to.length} places in one turn` : `From ${placeOf(c, him.at).name} he can reach ${to.map((x) => x.name).join(' or ')} next` }], true);
    out.push(SCOUT);
  }
  if (!a) return out;
  const t = c.towns[a.at], before = t.owner !== c.me && t.garr > 0, ways = canGo(c, a), way = (w: string) => ways.find((x) => x.way === w && eats(c, a, x.to));
  // the first time that an army is beaten before walls: the day is won, and the town is not
  const news = c.news.filter((x) => x.at === a.at).pop(); if (before && a.camped && news?.kind === 'battle' && news.good) put('hold', [{ at: { place: a.at }, line: `You beat the army, not the town: ${t.garr} ${t.garr === 1 ? 'band holds' : 'bands hold'} the walls` }], true);
  if (before) { if (canStorm(c, a)) put('storm', [{ at: { verb: 'Storm the walls' }, line: `Storm at ${pct(oddsAt(c, a, a.at, c.strat[c.me] === 'gate' ? ['gate'] : []) ?? 0)}, or wait ${turns(t.garr)}: hunger opens the gate` }]); else if (a.camped) put('ladders', [{ at: { at: ENDS }, line: 'Ladders take a turn, and inside they are eating. End it' }]); return out; }
  // the town whose fall loses the war is not left bare while he can reach it: nothing here sends him away from it, and it calls him back
  const seatMine = oneMore(c, he), home = typeof seatMine === 'string' && !c.armies.some((x) => x !== a && x.side === c.me && x.at === seatMine) ? seatMine : undefined, near1 = home ? reachOf(c, home) : undefined, stay = !!near1;
  if (near1 && home) { const back = a.at !== home && ways.find((x) => x.to === home && x.way === 'move'), H = placeOf(c, home).name, B = short(near1.chief.name); if (a.at === home) put('stay', [{ at: { place: home }, line: `${B} can reach ${H}. Stay: with it the war is lost` }], true); else if (back) put('stay', [{ at: { place: home }, line: `${B} can reach ${H}. Go back: with it the war is lost` }]); }
  const free = (w: string) => (stay ? undefined : way(w)), move = free('move'), take = free('take'), meet = ways.find((x) => x.way === 'field' && c.armies.some((y) => y.side === he && y.at === x.to)), sit = free('sit'), folk = near(c, a.at).find((x) => c.towns[x.to].owner === 2 && !c.armies.some((y) => y.at === x.to));
  if (canLevy(c, a) && silver >= COST.foot && (a.units.length < CAP || missing(a) >= 45)) put('levy', [{ at: { verb: LEVY }, line: `${silver} silver, and men to be had here: open the levy` }]);
  shop();
  if (folk && !c.sent[c.me] && silver >= WOO) { const p = placeOf(c, folk.to), who = p.folk ?? p.name; put('woo', [{ at: { place: folk.to }, line: `${who} ${/^The .*(i|s|ns)$/.test(who) ? 'serve' : 'serves'} nobody yet. Look at them` }, { at: { verb: 'Win them over' }, line: 'They may say no. Then you can still fight them' }]); }
  // they would not come over, or he never asked: then they are fought for
  const wild = folk && !stay ? ways.find((x) => x.to === folk.to && x.way === 'field') : undefined, at = wild && oddsGoing(c, a, wild.to); if (wild && c.sent[c.me] && at! >= 0.5) put('tribe', [{ at: { place: wild.to }, line: `They would not have you. You can still take them, at ${pct(at!)}` }, { at: { verb: 'Give battle' }, line: 'March in upon them, and it is a battle' }]);
  const reach = meet && oddsGoing(c, a, meet.to); if (meet && reach! >= 0.72) { const p = reach, x = c.armies.find((y) => y.side === he && y.at === meet.to)!; put('meet', [{ at: { place: meet.to }, line: `${short(x.chief.name)} is in reach: ${pct(p ?? 0)} is your chance` }, { at: { verb: 'Give battle' }, line: placeOf(c, meet.to).rank !== 'open' && c.towns[meet.to].owner === he ? `Beat him, and the walls still hold: ${bandsOf(c.towns[meet.to].garr)}` : 'You see his bands. March, and you fight him' }]); }
  if (take) put('take', [{ at: { place: take.to }, line: `${placeOf(c, take.to).name} has no walls. March in, and it is yours` }]);
  if (sit) put('walls', [{ at: { place: sit.to }, line: `${placeOf(c, sit.to).name} has walls, and ${bandsOf(c.towns[sit.to].garr)} on them` }, { at: { verb: 'March to its walls' }, line: 'Stand before it: then storm it, or starve it' }]);
  // where the war is won, and the next step on the way there
  const seat = seatOf(c, he), on = near(c, a.at).filter((x) => !x.sea).sort((x, y) => byLand(c, x.to, seat) - byLand(c, y.to, seat))[0];
  if (!stay && a.steps > 0 && c.towns[seat].owner !== c.me && on && on.to !== seat && c.towns[on.to].owner === c.me) put('goal', [{ at: { place: on.to }, line: `${placeOf(c, seat).name} wins the war. March on, by ${placeOf(c, on.to).name}` }]);
  if (!shown) put('staff', [{ at: { at: STAFF }, line: 'Want an opinion? Ask the staff. They can be wrong' }], true);
  if (move) put('march', [{ at: { place: move.to }, line: `Press ${placeOf(c, move.to).name}: your army marches one place a turn` }]);
  const lane = near(c, a.at).find((x) => x.sea && c.towns[x.to].owner !== c.me); if (lane && a.steps > 0) put('fleet', [{ at: { place: lane.to }, line: !watched(c, c.me, lane.to) ? `Your ships are ${c.ships[c.me]} to ${c.ships[he]}: land where you like` : c.ships[c.me] < c.ships[he] ? 'He has more ships: you must fight before you land' : 'His ships watch this sea: you must fight before you land' }], true);
  if (!c.armies.some((x) => x.side === c.me && (x.steps > 0 || canStorm(c, x)))) put('end', [{ at: { at: ENDS }, line: 'Everyone has marched. End the turn, and he moves' }]);
  return out;
}
/** Before a battle. */
export function eveLessons(c: Conquest): Lesson[] {
  const f = c.fight; if (!f || f.a || f.x) return [];
  const s = c.strat[c.me], can = s && s !== 'night' && f.p < 0.96 /* it can still rise */ && !f.used.length && (s === 'fresh' || s === 'omen' || (s === 'ambush' && f.kind === 'field') || (s === 'gate' && f.kind === 'siege' && f.attack));
  return [{ id: 'why', look: true, road: [{ at: { at: ODDS }, line: `Why ${pct(f.p)}? Point at the number, or press ?` }] }, ...(can ? [{ id: 'use' as const, road: [{ at: { at: '.cq-eve .cq-verbs .fg-verb:nth-child(3)' }, line: 'Your trick is ready. Use it, and the chance rises' }] }] : []), ...(f.kind === 'siege' ? [{ id: 'settle' as const, look: true as const, road: [{ at: { verb: 'Settle it' }, line: `Or let the staff do it: one throw, at ${pct(f.p)}` }] }] : [])];
}

const VERBS: Partial<Record<Field.Order['act'], string>> = { hold: 'Hold', press: 'Press', give: 'Give ground', volley: 'Shoot', loose: 'Loose the elephants', ride: 'Ride there yourself' };
export const verbOfOrder = (a: Field.Acies, o: Field.Order): string => o.act === 'wheel' ? (Math.abs(o.to! - o.lane) > 1 ? 'Ride round' : o.to! < o.lane ? 'Wheel left' : 'Wheel right') : o.act === 'reserve' ? (a.mine[o.lane].up ? 'Send the reserve' : 'Fill the hole') : VERBS[o.act] ?? 'Hold';
const bare = (a: Field.Acies, i: number): string => Field.laneName(a, i).replace(/^your /, 'the ');
/** which men are to be chosen, said so that nobody asks "the right what?" */
const menAt = (a: Field.Acies, i: number): string => { const t = bare(a, i); return t === 'the middle' ? 'your men in the middle' : /^the horse/.test(t) ? t.replace('the', 'your') : /^the (left|right|far left|far right)$/.test(t) ? `your men on ${t}` : t; };
const those = (a: Field.Acies, i: number): string => `Choose your ${a.mine[i].horse ? 'horse' : 'men'} there`;
const GO: Step = { at: { at: TRUMPET }, line: 'Your orders are given. Sound the trumpet' };
/** what can be seen without any arrow, and what answers it */
function plain(a: Field.Acies, answer: (id: LessonId, lane: number, act: Field.Order['act'], what: string, how: string) => void): void {
  const weak = a.mine.findIndex((b, i) => (!b.up || b.nerve < WAVERS) && a.foe[i].up); if (weak >= 0 && a.reserve) answer('reserve', weak, 'reserve', `${Field.cap(bare(a, weak))} ${a.mine[weak].up ? `is wavering. ${those(a, weak)}` : 'is gone. Choose the hole there'}`, 'You have one reserve. This is the hour for it');
  const free = a.mine.findIndex((b, i) => b.up && !a.foe[i].up && Field.ordersFor(a, i).some((o) => o.act === 'wheel')); if (free >= 0) answer('free', free, 'wheel', `Nobody stands before ${menAt(a, free)} now. Choose them`, 'Wheel in upon the side of the next');
}
const DOWN: Lesson = { id: 'down', look: true, road: [{ at: { verb: 'Down into the line' }, line: 'You can go down and fight in the rank yourself' }] };
const answers = (a: Field.Acies, out: Lesson[]) => (id: LessonId, lane: number, act: Field.Order['act'], what: string, how: string): void => { const o = Field.ordersFor(a, lane).find((x) => x.act === act); if (o) out.push({ id, road: [{ at: { lane }, line: what }, { at: { verb: verbOfOrder(a, o) }, line: how }, GO] }); };
/** why this order now: what it does to them and to him, where that speaks for it */
const whyNow = (o: Field.Order, x: { foe: number; mine: number }, else_: string): string => (o.act === 'reserve' || o.act === 'ride' ? else_ : x.foe > x.mine ? `They lose ${x.foe} heart by it, and you ${x.mine}` : GOOD[o.act] ?? else_);
/** On the field of the first battle: what they are about to do, and what answers it. */
export function fieldLessons(a: Field.Acies, down = false, few = false): Lesson[] {
  if (a.over || a.fate === 'lost') return [];
  const out: Lesson[] = [], n = a.mine.length, L = (i: number) => bare(a, i), answer = answers(a, out);
  const see = (act: Field.FoeAct, foot = false) => a.plan.findIndex((p, i) => p.act === act && a.foe[i].up && a.mine[i].up && Field.seesPlan(a, i) && !(foot && a.mine[i].horse));
  const charge = see('charge', true); if (charge >= 0) answer('charge', charge, 'give', `They charge ${L(charge)}. ${those(a, charge)}`, 'Step back: the charge runs out, and they tire');
  plain(a, answer);
  const spent = see('rest'); if (spent >= 0) answer('spent', spent, 'press', `They are spent. Choose ${menAt(a, spent)}`, 'Press them now, before they get their breath back');
  const lure = a.eye ? see('feign') : -1; if (lure >= 0) answer('lure', lure, 'hold', `They draw back: a trick. Choose ${menAt(a, lure)}`, 'Do not follow them. Hold, and get your breath');
  const bows = see('shoot', true); if (bows >= 0) answer('arrows', bows, 'hold', `They shoot at ${L(bows)}. ${those(a, bows)}`, 'Shields up: hold. Horse could ride them down');
  // the first turn: the best order there is, at a body that has to be chosen first (the middle is, from the start)
  const mid = Math.floor(n / 2), good = few ? wiseFew(a) : Field.wiseOrders(a), w = good.find((o) => o.lane !== mid) ?? a.mine.flatMap((_b, i) => (i === mid ? [] : few ? fewOrders(a, i) : Field.ordersFor(a, i))).map((o) => ({ o, v: Field.worth(a, [o]) })).sort((x, y) => y.v - x.v)[0]?.o ?? good[0]; if (w && a.turn <= 2) { const x = Field.foresee(a, [], w); out.unshift({ id: 'orders', road: [{ at: { lane: w.lane }, line: `${a.plan.some((p, i) => a.foe[i].up && p.act !== 'stand') ? 'The arrows are their next moves' : 'They all wait'}. Choose ${menAt(a, w.lane)}` }, { at: { verb: verbOfOrder(a, w) }, line: whyNow(w, x, 'That is the best order now') }, { at: { at: TRUMPET }, line: a.lead >= 0 || n === 3 ? 'One order a turn. Sound the trumpet' : 'Two orders a turn, no more. Then sound the trumpet' }] }); }
  if (down && a.turn >= 3) out.push(DOWN);
  // both of his orders, each with what it does
  const l = good.slice(0, 2); if (l.length) out.push({ id: 'counsel', stays: true, road: [...l.flatMap((o, i): Step[] => { const x = Field.foresee(a, l.slice(0, i), o); return [{ at: { lane: o.lane }, line: `Now ${menAt(a, o.lane)}` }, { at: { verb: verbOfOrder(a, o) }, line: whyNow(o, x, 'This does most for you now') }]; }), GO] });
  return out;
}
const GOOD: Partial<Record<Field.Order['act'], string>> = { press: 'Tired men break under it. It tires yours too', hold: 'They get their breath back behind their shields', wheel: 'It strikes the next of them in the side', reserve: 'Fresh men, once in a battle', volley: 'It thins them before they close', give: 'Your men step back, and a charge hits nothing', ride: 'Men fight better where you are' };
/** what is to be read at one place of the line */
function seenAt(a: Field.Acies, i: number): string {
  const b = a.mine[i], f = a.foe[i], L = bare(a, i); if (!b.up) return `There is a hole at ${L}`; if (!f.up) return `Nobody stands before ${L} now`;
  return b.nerve < 40 ? `${Field.cap(L)} is shaken` : f.nerve < 45 ? `They are shaken before ${L}` : f.tired > 24 ? `They are tired before ${L}` : b.tired > 36 ? `${Field.cap(L)} is out of breath` : `Now ${menAt(a, i)}`;
}
/** ...and of every battle after it, where there are no arrows: how he is read. `did`: what each of his did in the last turn (read.ts). `late`: he has
 *  had practice, and the hand comes only when he hesitates. */
export function readLessons(a: Field.Acies, did: readonly string[] | undefined, down = false, late = false): Lesson[] {
  if (a.over || a.fate === 'lost') return [];
  const out: Lesson[] = [], up = (i: number): boolean => !!a.foe[i]?.up, tell = (id: LessonId, foe: number, line: string) => { if (foe >= 0) out.push({ id, look: true, road: [{ at: { foe }, line }] }); };
  if (a.turn === 1) { tell('alone', Math.floor(a.foe.length / 2), 'No arrows now. The word over his men is your clue'); tell('wing', a.foe.findIndex((b) => b.up && b.horse), 'His horse stands here, beside your wing: it can ride round it'); }
  else if (did) {
    tell('did', did.findIndex((d, i) => up(i) && (d === 'charge' || d === 'press')), 'These came at you last turn, and it has tired them');
    const rested = a.foe.map((b, i) => ({ i, v: b.tired })).filter((x) => up(x.i)).sort((x, y) => x.v - y.v); if (rested.length > 1 && rested[rested.length - 1].v - rested[0].v >= 8) tell('fresh', rested[0].i, 'These are his freshest men: the next blow may come from here');
  }
  out.push(SCOUT); plain(a, answers(a, out)); if (down && a.turn >= 3) out.push(DOWN);
  // what is to be done about what is to be seen: the orders that hold good though nobody knows what comes, each with its reason
  // ...and none that goes against what the sign itself is said to be: nobody is sent into men who are coming on
  const coming = (x: Field.Acies, i: number): boolean => fieldMeans(x, i).reduce((n, [y, v]) => n + (y === 'press' || y === 'charge' || y === 'flank' ? v : 0), 0) >= 0.5, fit = (x: Field.Acies, i: number): Field.Order[] => Field.ordersFor(x, i).filter((o) => o.act !== 'press' || !coming(x, i));
  const sane = Field.wiseOrders(asSeen(a)).filter((o) => o.act !== 'press' || !coming(a, o.lane)), staff = sane.length ? undefined : fieldStaff(a, false, fit).o, l = (staff ? [staff] : sane).slice(0, late ? 1 : 2); if (l.length) out.push({ id: 'counsel', stays: true, ...(late ? { late: true as const } : {}), road: [...l.flatMap((o): Step[] => [{ at: { lane: o.lane }, line: seenAt(a, o.lane) }, { at: { verb: verbOfOrder(a, o) }, line: (o.act === 'press' && a.foe[o.lane].tired <= 36 && a.foe[o.lane].nerve >= 32 ? 'Men at rest are caught unready. It tires yours too' : GOOD[o.act]) ?? 'This is good against most of what may come' }]), GO] });
  return out;
}
/** In the front rank. */
export function rankLessons(o: Ordo): Lesson[] {
  if (o.over) return [];
  const l = deeds(o), out: Lesson[] = [], put = (id: LessonId, d: (typeof l)[number], line: string) => { if (l.includes(d)) out.push({ id, road: [{ at: { deed: d }, line }] }); };
  const at = (k: string) => o.foes.some((f) => f.hp > 0 && f.look === 'raise' && f.at === k);
  if (at('me')) put('shield', 'shield', 'The red mark is on you: shield up, or strike him first');
  const open = o.foes.findIndex((f) => f.hp > 0 && f.look === 'open' && !f.lure); if (open >= 0 && !at('me')) put('open', `foe${open}` as 'foe0', 'He has dropped his guard. Strike');
  for (const k of ['left', 'right'] as const) if (at(k) && !at('me')) put('cover', k, `They go for ${o[k].name}. Cover him, and he lives`);
  if (o.press && givesStep(o, 'shield') > 0) put('lean', 'shove', 'They lean on the rank. Shove, or lose a step');
  if (!out.length && o.turn === 1) { const d = wiseDeed(o); put(d.startsWith('foe') ? 'open' : 'shield', d, 'One deed a turn. This is a good one now'); }
  return out;
}
const WORKS: Record<string, string> = { ram: 'Bring up a ram', tower: 'Build a tower', mine: 'Dig a mine', shoot: 'Shoot at the wall', guard: 'Stand guard', storm: 'Storm it', ring: 'Dig the ring', herald: 'Offer terms', sally: 'Sally out', fire: 'Throw fire', counter: 'Dig to the mine', mend: 'Mend the wall', man: 'Send men here', ration: 'Cut the bread', treat: 'Ask for a truce' };
const NOWHERE: readonly Siege.Move['act'][] = ['ring', 'herald', 'ration', 'treat'];
/** why a siege wants this now */
function reasonOf(o: Siege.Obsidio, m: Siege.Move): string {
  const P = Siege.postName(m.at);
  return ({ ram: 'A ram is quick, and burns easily', tower: 'A tower is slow, and carries men over', mine: 'A mine is slowest, and brings the wall down', shoot: o.posts[m.at]?.work ? 'Engines keep their fire off your works' : 'Engines thin the men who stand there', guard: o.posts[m.at]?.work ? 'Stand guard, or they burn what you have built' : 'Stand guard: they may come out here', storm: o.posts[m.at]?.wall <= Siege.BREACH ? 'It is open. Go in: they build behind it' : 'The wall stands: go over it with ladders', ring: `Dig the ring: their corn lasts ${turns(Siege.cornFor(o, o.ring + 1))}, not ${Siege.cornFor(o)}`, herald: 'They are hungry and shaken: they may open the gate', sally: `Go out, and break what they build at ${P}`, fire: 'Wood burns: throw fire on it', counter: 'Dig to their mine, and spoil it', mend: 'Build the wall up again', man: 'Send men here from the other two', ration: 'Cut the bread early, and it lasts', treat: 'He may give you a turn, for nothing' } as Record<Siege.Move['act'], string>)[m.act];
}
/** Before the walls, and behind them. A wall is not opened by half of a plan: both orders are shown, turn by turn, each with its
 *  reason. Without the arrows they are those that are good against most of what may come. */
export function siegeLessons(o: Siege.Obsidio, shown = true): Lesson[] {
  if (o.over || o.fate === 'lost') return [];
  // where they have just been thrown back, nobody is sent up a wall that stands (R789b)
  const back = o.last?.says.some((t) => /thrown back/.test(t)), good = (m: Siege.Move): boolean => !(back && m.act === 'storm' && o.posts[m.at]?.wall > Siege.BREACH);
  return [{ id: 'counsel', stays: true, road: [...(shown ? Siege.wiseMoves(o) : carefulMoves(o)).filter(good).flatMap((m) => [...(NOWHERE.includes(m.act) ? [] : [{ at: { lane: m.at }, line: `Now choose ${Siege.postName(m.at)}` }]), { at: { verb: WORKS[m.act] }, line: reasonOf(o, m) }]), { at: { at: TRUMPET }, line: o.turn === 1 ? 'Two orders a round. Then give the word' : 'Give the word' }] }];
}
/** On the water. */
export function seaLessons(real: Sea.Navalia, shown = true): Lesson[] {
  const n = shown ? real : asSeen(real);
  if (n.over || n.fate === 'lost') return [];
  const out: Lesson[] = [], L = (i: number) => Sea.laneName(n, i), go: Step = { at: { at: TRUMPET }, line: 'Two signals a turn. Then make them' };
  const verb = (o: Sea.Signal): string => o.act === 'ram' ? 'Ram' : o.act === 'shear' ? 'Shear their oars' : o.act === 'board' ? (n.locked[o.lane] ? 'Board them' : 'Grapple and board') : o.act === 'fire' ? 'Throw fire' : o.act === 'back' ? 'Back water' : o.act === 'cut' ? 'Cut loose' : o.act === 'round' ? (o.to! < o.lane ? 'Fall on the left' : 'Fall on the right') : n.mine[o.lane].up ? 'Second line here' : 'Close the gap';
  const put = (id: LessonId, o: Sea.Signal, what: string, how: string) => out.push({ id, road: [{ at: { lane: o.lane }, line: what }, { at: { verb: verb(o) }, line: how }, go] });
  const w = Sea.wiseSignals(n).find((o) => o.lane !== 2) ?? Sea.wiseSignals(n)[0]; if (w && n.turn <= 2) { const v = Sea.foresee(n, [], w); put('signals', w, shown ? `The arrows are their next moves. Choose ${L(w.lane)}` : `Read how they stand. Choose ${L(w.lane)}`, w.act === 'reserve' || !shown ? 'That is a good signal now' : `They lose ${v.foe} by it, and you ${v.mine}`); }
  const held = n.locked.findIndex((x, i) => x && n.mine[i].up); if (held >= 0) put('grapple', { lane: held, act: 'board' }, `${L(held).replace(/^t/, 'T')} is grappled. Choose it`, 'More men on deck: board them. Fewer: cut loose');
  if (n.wind === 'ours' && n.pots > 0) { const f = n.mine.findIndex((b, i) => b.up && !n.locked[i] && n.foe[i].up); if (f >= 0) put('wind', { lane: f, act: 'fire' }, 'The wind is behind you. Choose a squadron', 'Fire flies with the wind, and never against it'); }
  return out;
}
/** The one to show: the first that is not learnt yet. */
export const lessonNow = (l: readonly Lesson[], known: ReadonlySet<string>): Lesson | undefined => l.find((x) => !known.has(x.id));
