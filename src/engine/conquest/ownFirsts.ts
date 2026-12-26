// The rule that belongs to one war alone (twists.ts), told by the hand at the hour when it first matters (R733): one line of at
// most twelve words, a fact and no counsel, on the very army, bank, button or count that it is about. And whether a seat is worth
// its wreath: in a war that is won by its own rule, the seat of a side may decide nothing.
import { oddsAt, masters, seatOf, canGo } from './rules';
import { short } from './read';
import { sees } from './sight';
import type { Lesson, LessonId, Target } from './lesson';
import { armyAt, eats, near, other, steps, wintry, CAP, type Army, type Conquest, type Who } from './state';
import { bribeChance, BRIBE, BRIDGE, ownDeeds, twistOf } from './twists';

const pct = (p: number): string => `${Math.round(p * 100)}%`;
const STANDS = { at: '.cq-stands' };
/** Would this side win more by taking the other's seat than by any other place: by itself, or with the places that are asked for? */
export function seatCounts(c: Conquest, side: Who): 'alone' | 'with' | undefined {
  const k = seatOf(c, other(side)); if (!twistOf(c)?.masters) return 'with';
  return masters({ ...c, towns: { ...c.towns, [k]: { ...c.towns[k], owner: side } } }, side) ? 'alone' : undefined;
}
/** What is to be known of this war's own rule now, the most pressing first: what it is and what it does, and never what to do about it. */
export function ownLessons(c: Conquest, a: Army | undefined): Lesson[] {
  const out: Lesson[] = [], me = c.me, he = other(me), tell = (id: LessonId, at: Target, line: string) => { out.push({ id, look: true, road: [{ at, line }] }); };
  const ways = a ? canGo(c, a) : [], turns = (n: number): string => `${n} ${n === 1 ? 'turn' : 'turns'}`;
  switch (c.war) {
    case 'sicily': {
      const m = c.ships[me], h = c.ships[he]; if (m !== h) tell('bread', STANDS, m > h ? 'Yours is the stronger fleet: his armies overseas go hungry' : 'His is the stronger fleet: your armies overseas go hungry');
      const sea = ways.find((x) => x.way === 'sea'); if (a && sea) tell('landing', { place: sea.to }, `To land here is to fight at sea: ${pct(oddsAt(c, a, sea.to) ?? 0)} is your chance`);
      break;
    }
    case 'spartacus': {
      const him = c.armies.find((x) => x.side === 1 && x.chief.general), next = twistOf(c)!.stands!(c), soon = Number(/\d+/.exec(next)?.[0] ?? 0);
      if (me === 1) { const fresh = ways.find((x) => (x.way === 'take' || x.way === 'field') && !c.own?.been?.includes(x.to)); if (a && fresh && a.units.length < CAP) tell('join', { place: fresh.to }, 'Each place that is new to you sends you a band'); } else if (him && a && sees(c, him.at) && (steps(c, a.at)[him.at] ?? 9) <= 2) tell('quarry', { place: him.at }, 'If this army is destroyed, wherever it stands, the war is won');
      if (soon && c.turn > 1) tell('legions', STANDS, me === 1 ? `New legions of Rome come in ${turns(soon)}` : `The Senate pays little yet. Its legions come in ${turns(soon)}`);
      break;
    }
    case 'hannibal': {
      const he0 = c.armies.find((x) => x.side === 1 && x.chief.general); if (he0 && ['placentia', 'arretium', 'roma', 'capua', 'cannae', 'tarentum'].some((k) => k === he0.at || near(c, he0.at).some((n) => n.to === k))) tell('italy', STANDS, me === 1 ? 'Win with Hannibal in Italy, and a town there leaves Rome' : 'When Hannibal wins in Italy, a town leaves you. Win it back');
      const dog = me === 0 && a ? ownDeeds(c, me, a).find((d) => d.id === 'shadow' && !d.why) : undefined; if (dog) tell('shadow', { verb: dog.name }, 'Fabius\' way: no battle, and he loses men all the same');
      if (me === 0 && !c.own?.armed && ways.some((x) => x.to === 'carthago')) tell('citizens', { place: 'carthago' }, 'Once you land there, all Carthage arms and mans its great walls');
      break;
    }
    case 'actium': if ((c.own?.quiet ?? 0) >= 1) tell('desert', STANDS, me === 1 ? 'If you win nothing for three turns, a band deserts you' : 'If he wins nothing for three turns, a band deserts to you'); break;
    case 'four': {
      const buy = a ? near(c, a.at).flatMap((n) => ownDeeds(c, me, a, n.to)).find((d) => d.id === 'bribe' && !d.why) : undefined, e = buy && armyAt(c, buy.to, he);
      if (buy && e) tell('bribe', { place: buy.to }, `A band of ${short(e.chief.name)} can be bought: ${BRIBE} silver, ${pct(bribeChance(c, me, e))}`);
      const meet = ways.find((x) => x.way === 'field' && armyAt(c, x.to, he)); if (meet) tell('swear', { place: meet.to }, 'A band of a beaten army swears to whoever beat it');
      break;
    }
    case 'dacia': {
      if (wintry(c)) tell('ice', STANDS, 'The Danube is frozen: both of you can cross without a bridge');
      const build = me === 0 && a ? ownDeeds(c, me, a).find((d) => d.id === 'bridge' && !d.why) : undefined; if (build && !wintry(c)) tell('bridge', { verb: build.name }, `${BRIDGE} silver, and his march: then the river is a road`);
      const end = me === 1 && a ? ways.find((x) => x.way !== 'move' && c.own?.bridges?.some((b) => b.split('-').includes(x.to))) : undefined; if (end) tell('bridge', { place: end.to }, 'His bridge burns when either end of it is taken');
      break;
    }
  }
  return out;
}
/** Hunger where the sea is shut to one side has another cause than a road that is cut. */
export const hungerLine = (c: Conquest, a: Army): string => twistOf(c)?.cut?.(c, a.side) && near(c, a.at).some((n) => n.sea) && !eats(c, a) ? 'Your bread cannot cross the sea: these men starve' : 'No road from your towns reaches them: these men starve';
