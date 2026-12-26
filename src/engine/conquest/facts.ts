// What the hand says outside "First command" (R733, R743): in the great wars it only tells, once ever, what a thing is and what it
// does, when it first turns up. It never says which of two things to choose, and never what the other side is about to do: that
// is the game. Whoever wants an opinion asks his staff (staff.ts). Every line here is one look, over with the next press.
import * as Field from '../acies';
import * as Siege from '../obsidio';
import * as Sea from '../navalia';
import { deeds, meant, type At, type Ordo } from '../ordo';
import { isFirst, showsNext } from './first';
import { firstDay } from './firstDay';
import { canGo, canLevy, canStorm, musters, oddsAt, priceOf, watched } from './rules';
import { short } from './read';
import { hungerLine, ownLessons } from './ownFirsts';
import { CAP, eats, near, other, placeOf, sideOf, type Army, type Conquest, type Fight } from './state';
import { ENDS, eveLessons, fieldLessons, LEVY, mapLessons, ODDS, rankLessons, readLessons, SCOUT, seaLessons, siegeLessons, TRUMPET, type Lesson, type LessonId, type Target } from './lesson';

const bandsOf = (n: number): string => `${n} ${n === 1 ? 'band' : 'bands'}`, turns = (n: number): string => `${n} ${n === 1 ? 'turn' : 'turns'}`;
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const teller = (): [Lesson[], (id: LessonId, at: Target, line: string) => void] => { const out: Lesson[] = []; return [out, (id, at, line) => { out.push({ id, look: true, road: [{ at, line }] }); }]; };

/** On the map, and in the levy. */
export function mapFacts(c: Conquest, a: Army | undefined, page?: 'levy'): Lesson[] {
  const [out, tell] = teller(), he = other(c.me); if (c.phase !== 'mine' || c.fight) return out;
  const units = sideOf(c, c.me).units;
  if (page === 'levy') {
    if (!a || !canLevy(c, a)) return out;
    if (a.units.length < CAP && units.horse) tell('band', { verb: units.horse }, 'Horse is the wings of the line. Foot is the middle');
    tell('aide', { at: '.cq-buy[data-buy*="aide"]' }, 'An officer rides with one army, and shares his gift with it');
    tell('trick', { verb: 'An ambush' }, 'A stratagem is kept for one battle, and one at a time');
    return out;
  }
  const hungry = c.armies.find((x) => x.side === c.me && !eats(c, x)); if (hungry) tell('hunger', { place: hungry.at }, hungerLine(c, hungry));
  const muster = musters(c, c.me)[0]; if (!a && muster) tell('raise', { verb: 'Raise an army' }, `A new army costs ${priceOf(c, { what: 'army', at: muster })} silver, and marches next turn`);
  out.push(...ownLessons(c, a));
  const plan = showsNext(c) ? c.plan.find((p) => { const x = c.armies.find((y) => y.id === p.army); return x && x.at !== p.to; }) : undefined; if (plan) tell('arrow', { place: plan.to }, `The arrow is ${short(c.armies.find((y) => y.id === plan.army)!.chief.name)}: he means to go to ${placeOf(c, plan.to).name}`);
  out.push(SCOUT); if (!a) return out;
  const t = c.towns[a.at], before = t.owner !== c.me && t.garr > 0, ways = canGo(c, a), news = c.news.filter((x) => x.at === a.at).pop();
  if (before) {
    if (a.camped && news?.kind === 'battle' && news.good) tell('hold', { place: a.at }, `You beat the army, not the town: ${t.garr} ${t.garr === 1 ? 'band holds' : 'bands hold'} the walls`);
    if (canStorm(c, a)) tell('storm', { verb: 'Storm the walls' }, `A storm has ${pct(oddsAt(c, a, a.at) ?? 0)}. Hunger opens the gate in ${turns(t.garr)}`); else if (a.camped) tell('ladders', { at: ENDS }, 'Ladders take a turn, and inside they are eating');
    return out;
  }
  const by = (w: string) => ways.find((x) => x.way === w), foe = ways.find((x) => x.way === 'field' && c.armies.some((y) => y.side === he && y.at === x.to)), sit = by('sit'), take = by('take'), folk = near(c, a.at).find((x) => c.towns[x.to].owner === 2 && !c.armies.some((y) => y.at === x.to)), lane = near(c, a.at).find((x) => x.sea && c.towns[x.to].owner !== c.me);
  if (by('move')) tell('march', { place: a.at }, a.steps > 1 ? `${short(a.chief.name)} marches along the roads, two places in a turn` : 'An army marches along the roads, one place in a turn');
  if (foe) tell('meet', { place: foe.to }, 'The number by a town is your chance in a battle there');
  if (sit) tell('walls', { place: sit.to }, `Walls, with ${bandsOf(c.towns[sit.to].garr)} on them: they are stormed, or starved`);
  if (take) tell('take', { place: take.to }, 'A place without walls falls to whoever marches in');
  if (folk) tell('woo', { place: folk.to }, 'This place serves nobody yet. It can be won over, or fought');
  if (canLevy(c, a)) tell('levy', { verb: LEVY }, 'Men, officers, ships and stratagems are bought here, for silver');
  if (lane && a.steps > 0) tell('fleet', { place: lane.to }, watched(c, c.me, lane.to) ? 'His ships watch this sea: a landing begins with a sea fight' : `Your ships are ${c.ships[c.me]} to ${c.ships[he]}: nobody stops a landing`);
  if (!c.armies.some((x) => x.side === c.me && (x.steps > 0 || canStorm(c, x)))) tell('end', { at: ENDS }, 'All have marched. When the turn ends, he moves');
  return out;
}
export function eveFacts(c: Conquest): Lesson[] {
  const [out, tell] = teller(), f = c.fight; if (!f || f.a || f.x) return out;
  tell('why', { at: ODDS }, `Why ${pct(f.p)}? Point at the number, or press ?`);
  tell('settle', { verb: 'Settle it' }, `Settled, it is one throw of the dice, at ${pct(f.p)}`);
  return out;
}
/** On the field. */
export function fieldFacts(a: Field.Acies, down = false, green = false): Lesson[] {
  const [out, tell] = teller(); if (a.over || a.fate === 'lost') return out;
  if (green && a.turn === 1) tell('alone', { foe: Math.floor(a.foe.length / 2) }, 'This word says how they stand. Below is what it can mean');
  const at = (id: LessonId, i: number, line: string) => { if (i >= 0) tell(id, { lane: i }, line); };
  if (a.turn <= 2) tell('orders', { at: TRUMPET }, 'You have two orders a turn. The trumpet sends them out');
  at('reserve', a.mine.findIndex((b) => b.up && b.nerve < 40), 'These are wavering: at no heart they run');
  at('free', a.mine.findIndex((b, i) => b.up && !a.foe[i].up), 'Nobody stands before these any more: they can wheel in');
  at('spent', a.foe.findIndex((b, i) => b.up && a.mine[i].up && b.tired > 40), 'The enemy here are tired: tired men strike weaker');
  out.push(SCOUT); if (down && a.turn >= 3) tell('down', { verb: 'Down into the line' }, 'You can go down and fight in the rank yourself');
  return out;
}
/** In the front rank. */
export function rankFacts(o: Ordo): Lesson[] {
  const [out, tell] = teller(); if (o.over) return out;
  const l = deeds(o) as readonly string[], at = (id: LessonId, d: string, line: string) => { if (l.includes(d)) tell(id, { deed: d }, line); }, aims = (k: At): boolean => o.foes.some((f) => meant(f, k) > 0.4);
  if (aims('me')) at('shield', 'shield', 'He looks at you, arm up. A shield stops most');
  const open = o.foes.findIndex((f) => f.hp > 0 && f.look === 'open' && !f.lure); if (open >= 0) at('open', `foe${open}`, 'His guard is down: he is easier to hit now');
  for (const k of ['left', 'right'] as const) if (aims(k)) at('cover', k, `One of them looks at ${o[k].name}. You can cover him`);
  if (o.press) at('lean', 'shove', 'They lean on the rank: it may be pushed a step back');
  return out;
}
/** Before the walls, and behind them. */
export function siegeFacts(o: Siege.Obsidio): Lesson[] {
  const [out, tell] = teller(); if (o.over || o.fate === 'lost') return out;
  if (o.turn <= 2) tell('works', { at: TRUMPET }, o.side === 'out' ? 'Two orders a round. A wall that is under 25 is open' : 'Two orders a round. The town holds while corn and hearts last');
  if (o.side === 'out') {
    const open = o.posts.findIndex((p) => p.wall <= Siege.BREACH); if (open >= 0) tell('breach', { lane: open }, 'The wall is open here, and they build behind it');
    if (o.ring < Siege.ringFull(o)) tell('ring', { verb: 'Dig the ring' }, `A ring shortens their corn: ${Siege.rounds(Siege.cornFor(o, o.ring + 1))}, not ${Siege.cornFor(o)}`);
  } else { const wood = o.posts.findIndex((p) => p.work && p.work.kind !== 'mine'); if (wood >= 0) tell('burn', { lane: wood }, `A ${o.posts[wood].work!.kind} comes here. It is made of wood, and burns`); }
  return out;
}
/** On the water. */
export function seaFacts(n: Sea.Navalia): Lesson[] {
  const [out, tell] = teller(); if (n.over || n.fate === 'lost') return out;
  if (n.turn <= 2) tell('signals', { at: TRUMPET }, 'You have two signals a turn, for five squadrons');
  const held = n.locked.findIndex((x, i) => x && n.mine[i].up); if (held >= 0) tell('grapple', { lane: held }, 'These are grappled: now the men on deck decide it');
  if (n.pots > 0 && (n.wind === 'ours' || n.wind === 'theirs')) tell('wind', { lane: 2 }, n.wind === 'ours' ? 'The wind is behind you: fire flies with it' : 'The wind is against you: fire comes back on it');
  return out;
}

/** What the hand has to say on the map: "First command" teaches, every other war only tells. */
export const mapHelp = (c: Conquest, a: Army | undefined, page?: 'levy'): Lesson[] => (isFirst(c) ? mapLessons(c, a, page) : mapFacts(c, a, page));
/** ...and in a battle, wherever it is in it. */
export function fightHelp(c: Conquest, f: Fight, down = false): Lesson[] {
  const first = isFirst(c), shown = showsNext(c), x = f.x as (Siege.Obsidio & Sea.Navalia) | undefined;
  if (f.o) return first && shown ? rankLessons(f.o) : rankFacts(f.o);
  if (f.a) return !first ? fieldFacts(f.a, down, firstDay(c)) : shown ? fieldLessons(f.a, down, firstDay(c)) : readLessons(f.a, f.did, down, c.tally.won + c.tally.lost > 2);
  if (!x) return first ? eveLessons(c) : eveFacts(c);
  return f.kind === 'sea' ? (first ? seaLessons(x, shown) : seaFacts(x)) : first ? siegeLessons(x, shown) : siegeFacts(x);
}
