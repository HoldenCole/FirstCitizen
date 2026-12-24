// What Conquest teaches, and when (R733). Each thing is shown once, at the moment when it is there to be done: a hand on the very
// button, and one line of at most twelve words. A lesson is a road of one to three presses; the hand goes on when one of them is
// done, and the lesson is never seen again when it is over. "First command" (data/conquest/scipio.ts) is laid out so that they
// come one or two to a turn; in the great wars whatever has not been learnt yet is shown in the same way when it first turns up. Nothing here changes a rule, and nothing waits for the hand. ui/conquestLearn.tsx draws it.
import * as Field from '../acies';
import * as Siege from '../obsidio';
import * as Sea from '../navalia';
import { deeds, givesStep, wiseDeed, type Ordo } from '../ordo';
import { COST } from './proelium';
import { canGo, canLevy, canStorm, missing, musters, oddsAt, offered, priceOf, seatOf, STRATS, watched, WOO, wooChance } from './rules';
import { hungerLine, ownLessons } from './ownFirsts';
import { isFirst } from './first';
import { CAP, eats, near, other, placeOf, sideOf, type Army, type Conquest } from './state';

export type LessonId = 'march' | 'end' | 'take' | 'levy' | 'band' | 'arrow' | 'woo' | 'meet' | 'walls' | 'ladders' | 'storm' | 'hunger' | 'fleet' | 'trick' | 'hold' | 'goal' | 'foot' | 'tribe' | 'aide' | 'raise' | 'fill' | 'counsel' | 'settle'
  | 'bread' | 'landing' | 'join' | 'legions' | 'quarry' | 'desert' | 'swear' | 'bribe' | 'ice' | 'bridge'
  | 'why' | 'use' | 'orders' | 'charge' | 'spent' | 'lure' | 'arrows' | 'free' | 'reserve' | 'down' | 'shield' | 'open' | 'cover' | 'lean' | 'works' | 'sally' | 'breach' | 'ring' | 'rampart' | 'burn' | 'signals' | 'wind' | 'grapple';
/** Where the hand points: a town on the map, a thing to do by its name, a body in the line, a deed in the front rank, or a part of the screen. */
export type Target = { place: string } | { verb: string } | { lane: number } | { deed: number } | { at: string };
export interface Step { at: Target; line: string }
export interface Lesson { id: LessonId; road: Step[]; /** only to be seen: it is over with the next press, whatever that is */ look?: true; /** it comes back every turn: the counsel in the battles of the first war */ stays?: true; /** it waits until he hesitates */ late?: true }

const bandsOf = (n: number): string => `${n} ${n === 1 ? 'band' : 'bands'}`;
const pct = (p: number): string => `${Math.round(p * 100)}%`, short = (t: string): string => t.split(' ').pop()!, turns = (n: number): string => `${n} ${n === 1 ? 'turn' : 'turns'}`;
/** the names of the buttons, as the screens have them */
export const ENDS = '.cq-end .btn', TRUMPET = '.fg-trumpet', SHUT = '.cq-shut', ODDS = '.cq-odds b';

/** In "First command" a thing waits for its turn, so that each turn brings one that is new. */
const NOT_BEFORE: Partial<Record<LessonId, number>> = { take: 2, levy: 3, band: 3, foot: 3, woo: 3, tribe: 3, goal: 3, aide: 4, fleet: 5, trick: 5, use: 5 };
/** how many marches it is on foot */
function byLand(c: Conquest, from: string, to: string): number { const d: Record<string, number> = { [from]: 0 }, q = [from]; while (q.length) { const k = q.shift()!; for (const n of near(c, k)) if (!n.sea && d[n.to] === undefined) { d[n.to] = d[k] + 1; q.push(n.to); } } return d[to] ?? 99; }
/** What can be learnt on the map now, the most pressing first. */
export function mapLessons(c: Conquest, a: Army | undefined, page?: 'levy'): Lesson[] {
  const out: Lesson[] = [], he = other(c.me), put = (id: LessonId, road: Step[], look?: true) => { if (!isFirst(c) || c.turn >= (NOT_BEFORE[id] ?? 1)) out.push({ id, road, ...(look ? { look } : {}) }); };
  if (c.phase !== 'mine' || c.fight) return out;
  const silver = c.silver[c.me], units = sideOf(c, c.me).units;
  // what is bought is shown from the map on: the door to the levy, the row, and the way back
  const shop = (): void => {
    if (!a || !canLevy(c, a)) return; const door: Step = { at: { verb: 'Levy and buy' }, line: '' }, back = (line: string): Step => ({ at: { at: SHUT }, line });
    const thin = missing(a); if (thin >= 100 && silver >= priceOf(c, { what: 'fill' }, a)) put('fill', [{ ...door, line: `The battle has cost you ${bandsOf(Math.round(thin / 100))} of men` }, { at: { verb: 'Fill the ranks' }, line: 'Old bands made whole: they know their work' }, back('They are whole again. Back to the map')]);
    const aide = a.aide ? undefined : (['foot', 'horse', 'walls'] as const).flatMap((g) => offered(c, c.me).filter((x) => x.gift === g))[0];
    if (aide && silver >= priceOf(c, { what: 'aide', name: aide.name })) put('aide', [{ ...door, line: `${silver} silver. An officer makes the whole army better` }, { at: { verb: aide.name }, line: aide.gift === 'walls' ? `${aide.name}: with him, walls count for little` : `${aide.name} makes all your ${aide.gift} better` }, back('He rides with your general. Back to the map')]);
    const walls = near(c, a.at).some((x) => c.towns[x.to].owner !== c.me && placeOf(c, x.to).rank !== 'open') || c.towns[a.at].owner !== c.me;
    if (!c.strat[c.me] && silver >= STRATS.gate && c.towns[a.at].owner === c.me) put('trick', [{ ...door, line: `${silver} silver. It buys tricks too` }, { at: { verb: walls ? 'A bribed gate' : 'An ambush' }, line: walls ? 'With a bribed gate you storm at once, past the wall' : 'A trick waits here for your next battle' }, back('One trick at a time. Back to the map')]);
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
  // the rule that only this war has, when it first matters
  out.push(...ownLessons(c, a, !!a && canLevy(c, a)));
  const plan = c.plan.find((p) => { const x = c.armies.find((y) => y.id === p.army); return x && x.at !== p.to; });
  if (plan) { const x = c.armies.find((y) => y.id === plan.army)!; put('arrow', [{ at: { place: plan.to }, line: `The arrow is ${short(x.chief.name)}: he means to go to ${placeOf(c, plan.to).name}` }], true); }
  if (!a) return out;
  const t = c.towns[a.at], before = t.owner !== c.me && t.garr > 0, ways = canGo(c, a), way = (w: string) => ways.find((x) => x.way === w && eats(c, a, x.to));
  // the first time that an army is beaten before walls: the day is won, and the town is not
  const news = c.news.filter((x) => x.at === a.at).pop(); if (before && a.camped && news?.kind === 'battle' && news.good) put('hold', [{ at: { place: a.at }, line: `You beat the army, not the town: ${t.garr} ${t.garr === 1 ? 'band holds' : 'bands hold'} the walls` }], true);
  if (before) { if (canStorm(c, a)) put('storm', [{ at: { verb: 'Storm the walls' }, line: `Storm at ${pct(oddsAt(c, a, a.at, c.strat[c.me] === 'gate' ? ['gate'] : []) ?? 0)}, or wait ${turns(t.garr)}: hunger opens the gate` }]); else if (a.camped) put('ladders', [{ at: { at: ENDS }, line: 'Ladders take a turn, and inside they are eating. End it' }]); return out; }
  const move = way('move'), take = way('take'), meet = ways.find((x) => x.way === 'field' && c.armies.some((y) => y.side === he && y.at === x.to)), sit = way('sit'), folk = near(c, a.at).find((x) => c.towns[x.to].owner === 2 && !c.armies.some((y) => y.at === x.to));
  if (canLevy(c, a) && silver >= COST.foot && (a.units.length < CAP || missing(a) >= 45)) put('levy', [{ at: { verb: 'Levy and buy' }, line: `${silver} silver, and men to be had here: open the levy` }]);
  shop();
  if (folk && !c.sent[c.me] && silver >= WOO) { const p = placeOf(c, folk.to), who = p.folk ?? p.name; put('woo', [{ at: { place: folk.to }, line: `${who} ${/^The .*(i|s|ns)$/.test(who) ? 'serve' : 'serves'} nobody yet. Look at them` }, { at: { verb: 'Win them over' }, line: `Three silver, and ${pct(wooChance(c, c.me))}. Or fight them` }]); }
  // they would not come over, or he never asked: then they are fought for
  const wild = folk && ways.find((x) => x.to === folk.to && x.way === 'field'), at = wild && oddsAt(c, a, wild.to); if (wild && c.sent[c.me] && at! >= 0.5) put('tribe', [{ at: { place: wild.to }, line: `They would not have you. You can still take them, at ${pct(at!)}` }, { at: { verb: 'Give battle' }, line: 'March in upon them, and it is a battle' }]);
  const reach = meet && oddsAt(c, a, meet.to); if (meet && reach! >= (isFirst(c) ? 0.72 : 0.5)) { const p = reach, x = c.armies.find((y) => y.side === he && y.at === meet.to)!; put('meet', [{ at: { place: meet.to }, line: `${short(x.chief.name)} is in reach: ${pct(p ?? 0)} is your chance` }, { at: { verb: 'Give battle' }, line: placeOf(c, meet.to).rank !== 'open' && c.towns[meet.to].owner === he ? `Beat him, and the walls still hold: ${bandsOf(c.towns[meet.to].garr)}` : 'You see his bands. March, and you fight him' }]); }
  if (take) put('take', [{ at: { place: take.to }, line: `${placeOf(c, take.to).name} has no walls. March in, and it is yours` }]);
  if (sit) put('walls', [{ at: { place: sit.to }, line: `${placeOf(c, sit.to).name} has walls, and ${bandsOf(c.towns[sit.to].garr)} on them` }, { at: { verb: 'March to its walls' }, line: 'Stand before it: then storm it, or starve it' }]);
  // where the war is won, and the next step on the way there
  const seat = seatOf(c, he), on = isFirst(c) ? near(c, a.at).filter((x) => !x.sea).sort((x, y) => byLand(c, x.to, seat) - byLand(c, y.to, seat))[0] : undefined;
  if (a.steps > 0 && c.towns[seat].owner !== c.me && on && on.to !== seat && c.towns[on.to].owner === c.me) put('goal', [{ at: { place: on.to }, line: `${placeOf(c, seat).name} wins the war. March on, by ${placeOf(c, on.to).name}` }]);
  if (move) put('march', [{ at: { place: move.to }, line: `Press ${placeOf(c, move.to).name}: your army marches one place a turn` }]);
  const lane = near(c, a.at).find((x) => x.sea && c.towns[x.to].owner !== c.me); if (lane && a.steps > 0) put('fleet', [{ at: { place: lane.to }, line: !watched(c, c.me, lane.to) ? `Your ships are ${c.ships[c.me]} to ${c.ships[he]}: land where you like` : c.ships[c.me] < c.ships[he] ? 'He has more ships: you must fight before you land' : 'His ships watch this sea: you must fight before you land' }], true);
  if (!c.armies.some((x) => x.side === c.me && (x.steps > 0 || canStorm(c, x)))) put('end', [{ at: { at: ENDS }, line: 'Everyone has marched. End the turn, and he moves' }]);
  return out;
}
/** Before a battle. */
export function eveLessons(c: Conquest): Lesson[] {
  const f = c.fight; if (!f || f.a || f.x) return [];
  const s = c.strat[c.me], can = s && s !== 'night' && !f.used.length && (s === 'fresh' || s === 'omen' || (s === 'ambush' && f.kind === 'field') || (s === 'gate' && f.kind === 'siege' && f.attack));
  return [{ id: 'why', look: true, road: [{ at: { at: ODDS }, line: `Why ${pct(f.p)}? Point at the number, or press ?` }] }, ...(can ? [{ id: 'use' as const, road: [{ at: { at: '.cq-eve .cq-verbs .fg-verb:nth-child(3)' }, line: 'Your trick is ready. Use it, and the chance rises' }] }] : []), ...(f.kind === 'siege' ? [{ id: 'settle' as const, look: true as const, road: [{ at: { verb: 'Settle it' }, line: `Or let the staff do it: one throw, at ${pct(f.p)}` }] }] : [])];
}

const VERBS: Partial<Record<Field.Order['act'], string>> = { hold: 'Hold', press: 'Press', give: 'Give ground', volley: 'Shoot', loose: 'Loose the elephants', ride: 'Ride there yourself' };
export const verbOfOrder = (a: Field.Acies, o: Field.Order): string => o.act === 'wheel' ? (o.to! < o.lane ? 'Wheel left' : 'Wheel right') : o.act === 'reserve' ? (a.mine[o.lane].up ? 'Send the reserve' : 'Fill the hole') : VERBS[o.act] ?? 'Hold';
/** On the field: what they are about to do, and what answers it. */
export function fieldLessons(a: Field.Acies, down = false, counsel?: 'now' | 'late'): Lesson[] {
  if (a.over || a.fate === 'lost') return [];
  const out: Lesson[] = [], n = a.mine.length, L = (i: number) => Field.laneName(a, i).replace(/^your /, 'the '), go: Step = { at: { at: TRUMPET }, line: 'Your orders are given. Sound the trumpet' };
  const see = (act: Field.FoeAct, foot = false) => a.plan.findIndex((p, i) => p.act === act && a.foe[i].up && a.mine[i].up && Field.seesPlan(a, i) && !(foot && a.mine[i].horse));
  const answer = (id: LessonId, lane: number, act: Field.Order['act'], what: string, how: string) => { const o = Field.ordersFor(a, lane).find((x) => x.act === act); if (o) out.push({ id, road: [{ at: { lane }, line: what }, { at: { verb: verbOfOrder(a, o) }, line: how }, go] }); };
  const charge = see('charge', true); if (charge >= 0) answer('charge', charge, 'give', `They charge ${L(charge)}. Choose it`, 'Step back: the charge runs out, and they tire');
  const weak = a.mine.findIndex((b, i) => (!b.up || b.nerve < 40) && a.foe[i].up); if (weak >= 0 && a.reserve) answer('reserve', weak, 'reserve', `${Field.cap(L(weak))} ${a.mine[weak].up ? 'is wavering' : 'is gone'}. Choose it`, 'You have one reserve. This is the hour for it');
  const free = a.mine.findIndex((b, i) => b.up && !a.foe[i].up && Field.ordersFor(a, i).some((o) => o.act === 'wheel')); if (free >= 0) answer('free', free, 'wheel', `Nobody stands before ${L(free)} now. Choose it`, 'Wheel in upon the side of the next');
  const spent = see('rest'); if (spent >= 0) answer('spent', spent, 'press', `They are spent at ${L(spent)}. Choose it`, 'Press them now, before they have it back');
  const lure = a.eye ? see('feign') : -1; if (lure >= 0) answer('lure', lure, 'hold', `They draw back at ${L(lure)}: a trick. Choose it`, 'Do not follow them. Hold, and get your breath');
  const bows = see('shoot', true); if (bows >= 0) answer('arrows', bows, 'hold', `They shoot at ${L(bows)}. Choose it`, 'Shields up: hold. Horse could ride them down');
  // the first turn of the first battle: the best order there is, at a body that has to be chosen first (the middle is, from the start)
  const mid = Math.floor(n / 2), good = Field.wiseOrders(a), w = good.find((o) => o.lane !== mid) ?? a.mine.flatMap((_b, i) => (i === mid ? [] : Field.ordersFor(a, i))).map((o) => ({ o, v: Field.worth(a, [o]) })).sort((x, y) => y.v - x.v)[0]?.o ?? good[0]; if (w && a.turn <= 2) { const x = Field.foresee(a, [], w); out.unshift({ id: 'orders', road: [{ at: { lane: w.lane }, line: `The arrows are their next moves. Choose ${L(w.lane)}` }, { at: { verb: verbOfOrder(a, w) }, line: w.act === 'reserve' || w.act === 'ride' ? 'That is the best order now' : `They lose ${x.foe} heart by it, and you ${x.mine}` }, { at: { at: TRUMPET }, line: a.lead >= 0 || n === 3 ? 'One order a turn. Sound the trumpet' : 'Two orders a turn. Give another, or sound the trumpet' }] }); }
  if (down && a.turn >= 3) out.push({ id: 'down', look: true, road: [{ at: { verb: 'Down into the line' }, line: 'Once a battle you may fight in the rank yourself' }] });
  if (counsel && good[0]) { const o = good[0], x = Field.foresee(a, [], o); out.push({ id: 'counsel', stays: true, ...(counsel === 'late' ? { late: true as const } : {}), road: [{ at: { lane: o.lane }, line: `Now ${L(o.lane)}` }, { at: { verb: verbOfOrder(a, o) }, line: o.act === 'reserve' || o.act === 'ride' ? 'This does most for you now' : `They lose ${x.foe} heart by it, and you ${x.mine}` }, go] }); }
  return out;
}
/** In the front rank. */
export function rankLessons(o: Ordo): Lesson[] {
  if (o.over) return [];
  const l = deeds(o), out: Lesson[] = [], put = (id: LessonId, d: (typeof l)[number], line: string) => { const i = l.indexOf(d); if (i >= 0) out.push({ id, road: [{ at: { deed: i }, line }] }); };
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
  return ({ ram: 'A ram is quick, and burns easily', tower: 'A tower is slow, and carries men over', mine: 'A mine is slowest, and brings the wall down', shoot: 'Engines keep their fire off your works', guard: 'Stand guard, or they burn what you have built', storm: o.posts[m.at]?.wall <= Siege.BREACH ? 'It is open. Go in: they build behind it' : 'Go in now', ring: `Dig the ring: their corn lasts ${turns(Siege.cornFor(o, o.ring + 1))}, not ${Siege.cornFor(o)}`, herald: `They may give it up: ${pct(Siege.yieldOdds(o))}`, sally: `Go out, and break what they build at ${P}`, fire: 'Wood burns: throw fire on it', counter: 'Dig to their mine, and spoil it', mend: 'Build the wall up again', man: 'Send men here from the other two', ration: 'Cut the bread early, and it lasts', treat: `They may give you time: ${pct(Siege.treatOdds(o))}` } as Record<Siege.Move['act'], string>)[m.act];
}
/** Before the walls, and behind them. */
export function siegeLessons(o: Siege.Obsidio, counsel = false): Lesson[] {
  if (o.over || o.fate === 'lost') return [];
  const out: Lesson[] = [], P = Siege.postName, go: Step = { at: { at: TRUMPET }, line: 'Two orders a turn. Then give the word' };
  // a wall is not opened by half of a plan: in the first war both orders are shown, turn by turn, each with its reason
  if (counsel) return [{ id: 'counsel', stays: true, road: [...Siege.wiseMoves(o).flatMap((m) => [...(NOWHERE.includes(m.act) ? [] : [{ at: { lane: m.at }, line: `Now ${P(m.at)}` }]), { at: { verb: WORKS[m.act] }, line: reasonOf(o, m) }]), { ...go, line: 'Give the word' }] }];
  const put = (id: LessonId, at: number, act: Siege.Move['act'], what: string, how: string) => { if (Siege.movesFor(o, Math.max(0, at)).some((m) => m.act === act)) out.push({ id, road: [...(at < 0 ? [] : [{ at: { lane: at }, line: what }]), { at: { verb: WORKS[act] }, line: how }, go] }); };
  if (o.side === 'out') {
    const open = o.posts.findIndex((p) => p.wall <= Siege.BREACH); if (open >= 0) put('breach', open, 'storm', `${P(open).replace(/^t/, 'T')} is open. Choose it`, 'Go in now: they build behind it');
    const sally = o.plan.find((m) => m.act === 'sally' && o.posts[m.at]?.work); if (sally) put('sally', sally.at, 'guard', `They come out at ${P(sally.at)}. Choose it`, 'Stand guard, or they burn what you have built');
    if (o.turn === 1) { const w = Siege.wiseMoves(o).find((m) => ['ram', 'tower', 'mine'].includes(m.act)) ?? { at: 1, act: 'ram' as const }; put('works', w.at, w.act, `A wall is opened at one place. Choose ${P(w.at)}`, w.act === 'ram' ? 'A ram is quick, and burns easily' : w.act === 'tower' ? 'A tower is slow, and carries men over' : 'A mine is slowest, and brings the wall down'); }
    if (o.ring < Siege.ringFull(o)) put('ring', -1, 'ring', '', `Dig the ring: their corn lasts ${turns(Siege.cornFor(o, o.ring + 1))}, not ${Siege.cornFor(o)}`);
  } else {
    const w = o.posts.findIndex((p, i) => p.work && p.work.kind !== 'mine' && Siege.movesFor(o, i).some((m) => m.act === 'fire')); if (w >= 0) put('burn', w, 'fire', `A ${o.posts[w].work!.kind} comes to ${P(w)}. Choose it`, 'Wood burns: throw fire on it');
    const storm = o.plan.find((m) => m.act === 'storm'); if (storm) put('rampart', storm.at, 'man', `They come over at ${P(storm.at)}. Choose it`, 'Send men here from the other two');
  }
  return out;
}
/** On the water. */
export function seaLessons(n: Sea.Navalia): Lesson[] {
  if (n.over || n.fate === 'lost') return [];
  const out: Lesson[] = [], L = (i: number) => Sea.laneName(n, i), go: Step = { at: { at: TRUMPET }, line: 'Two signals a turn. Then make them' };
  const verb = (o: Sea.Signal): string => o.act === 'ram' ? 'Ram' : o.act === 'shear' ? 'Shear their oars' : o.act === 'board' ? (n.locked[o.lane] ? 'Over the side' : 'Grapple and board') : o.act === 'fire' ? 'Throw fire' : o.act === 'back' ? 'Back water' : o.act === 'cut' ? 'Cut loose' : o.act === 'round' ? (o.to! < o.lane ? 'Fall on the left' : 'Fall on the right') : n.mine[o.lane].up ? 'Second line here' : 'Close the gap';
  const put = (id: LessonId, o: Sea.Signal, what: string, how: string) => out.push({ id, road: [{ at: { lane: o.lane }, line: what }, { at: { verb: verb(o) }, line: how }, go] });
  const w = Sea.wiseSignals(n).find((o) => o.lane !== 2) ?? Sea.wiseSignals(n)[0]; if (w && n.turn <= 2) { const v = Sea.foresee(n, [], w); put('signals', w, `The arrows are their next moves. Choose ${L(w.lane)}`, w.act === 'reserve' ? 'That is the best signal now' : `They lose ${v.foe} by it, and you ${v.mine}`); }
  const held = n.locked.findIndex((x, i) => x && n.mine[i].up); if (held >= 0) put('grapple', { lane: held, act: 'board' }, `${L(held).replace(/^t/, 'T')} is grappled. Choose it`, 'More men on deck: go over the side. Fewer: cut loose');
  if (n.wind === 'ours' && n.pots > 0) { const f = n.mine.findIndex((b, i) => b.up && !n.locked[i] && n.foe[i].up); if (f >= 0) put('wind', { lane: f, act: 'fire' }, 'The wind is behind you. Choose a squadron', 'Fire flies with the wind, and never against it'); }
  return out;
}
/** The one to show: the first that is not learnt yet. */
export const lessonNow = (l: readonly Lesson[], known: ReadonlySet<string>): Lesson | undefined => l.find((x) => !known.has(x.id));
