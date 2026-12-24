// The rule that belongs to one war alone (twists.ts), shown by the hand at the hour when it first matters (R733): one line of at
// most twelve words, on the very army, bank, button or count that it is about. And whether a seat is worth its wreath: in a war
// that is won by its own rule, the seat of a side may decide nothing.
import { oddsAt, masters, seatOf, priceOf, canGo } from './rules';
import type { Lesson, LessonId, Step } from './lesson';
import { armyAt, eats, near, other, placeOf, steps, wintry, CAP, type Army, type Conquest, type Who } from './state';
import { bribeChance, bridged, BRIBE, BRIDGE, crossingAt, ownDeeds, twistOf } from './twists';

const pct = (p: number): string => `${Math.round(p * 100)}%`, short = (t: string): string => t.split(' ').pop()!;
const STANDS = { at: '.cq-stands' };
/** Would this side win more by taking the other's seat than by any other place: by itself, or with the places that are asked for? */
export function seatCounts(c: Conquest, side: Who): 'alone' | 'with' | undefined {
  const k = seatOf(c, other(side)); if (!twistOf(c)?.masters) return 'with';
  return masters({ ...c, towns: { ...c.towns, [k]: { ...c.towns[k], owner: side } } }, side) ? 'alone' : undefined;
}
/** What this war's own rule has to teach now, the most pressing first. */
export function ownLessons(c: Conquest, a: Army | undefined, levy: boolean): Lesson[] {
  const out: Lesson[] = [], me = c.me, he = other(me), put = (id: LessonId, road: Step[], look?: true) => { out.push({ id, road, ...(look ? { look } : {}) }); };
  const ways = a ? canGo(c, a) : [];
  switch (c.war) {
    case 'sicily': {
      const m = c.ships[me], h = c.ships[he];
      if (m < h && levy && c.silver[me] >= priceOf(c, { what: 'ships' })) put('bread', [{ at: { verb: 'Levy and buy' }, line: `His ships are ${h} to ${m}: your bread stays ashore` }, { at: { verb: 'A squadron' }, line: 'Another squadron. The stronger fleet feeds its armies over the sea' }]);
      else if (m !== h) put('bread', [{ at: STANDS, line: m > h ? 'Yours is the stronger fleet: his armies overseas go hungry' : 'His is the stronger fleet: your armies overseas go hungry' }], true);
      const sea = ways.find((x) => x.way === 'sea'); if (a && sea) put('landing', [{ at: { place: sea.to }, line: `To land is to fight at sea: ${pct(oddsAt(c, a, sea.to) ?? 0)} is your chance` }, { at: { verb: 'Fight at sea and land' }, line: me === 0 ? 'The raven is with you: grapple them, and board' : 'They have the raven: keep away from it, and ram' }]);
      break;
    }
    case 'spartacus': {
      const him = c.armies.find((x) => x.side === 1 && x.chief.general), next = twistOf(c)!.stands!(c), soon = Number(/\d+/.exec(next)?.[0] ?? 0);
      if (me === 1) {
        const fresh = a && ways.find((x) => (x.way === 'take' || x.way === 'field') && !c.own?.been?.includes(x.to) && (oddsAt(c, a, x.to) ?? 1) >= 0.5);
        if (fresh && a.units.length < CAP) put('join', [{ at: { place: fresh.to }, line: `${placeOf(c, fresh.to).name} is new to you: a band of its men will join` }]);
        if (soon && soon <= 2) put('legions', [{ at: STANDS, line: `New legions come in ${soon} ${soon === 1 ? 'turn' : 'turns'}. Win what you can before` }], true);
      } else {
        if (him && a && (steps(c, a.at)[him.at] ?? 9) <= 2) put('quarry', [{ at: { place: him.at }, line: 'Destroy this army, wherever it stands, and the war is won' }], true);
        if (soon && c.turn > 1) put('legions', [{ at: STANDS, line: 'The Senate pays little yet. Hold on until the legions come' }], true);
      }
      break;
    }
    case 'actium': if ((c.own?.quiet ?? 0) >= 1) put('desert', [{ at: STANDS, line: me === 1 ? 'Win a battle or a place soon, or a band deserts you' : 'Hold him off: if he wins nothing, a band deserts to you' }], true); break;
    case 'four': {
      const buy = a ? near(c, a.at).flatMap((n) => ownDeeds(c, me, a, n.to)).find((d) => d.id === 'bribe' && !d.why) : undefined, e = buy && armyAt(c, buy.to, he);
      if (buy && e) put('bribe', [{ at: { place: buy.to }, line: `The men of ${short(e.chief.name)} can be bought. Look at them` }, { at: { verb: buy.name }, line: `${BRIBE} silver, and ${pct(bribeChance(c, me, e))} that a band comes over` }]);
      const meet = a && a.units.length < CAP ? ways.find((x) => x.way === 'field' && armyAt(c, x.to, he) && (oddsAt(c, a, x.to) ?? 0) >= 0.5) : undefined;
      if (a && meet) put('swear', [{ at: { place: meet.to }, line: `${short(armyAt(c, meet.to, he)!.chief.name)} is in reach: ${pct(oddsAt(c, a, meet.to)!)} is your chance` }, { at: { verb: 'Give battle' }, line: 'Win, and a band of the beaten swears to you' }]);
      break;
    }
    case 'dacia': {
      const over = a && wintry(c) ? near(c, a.at).find((n) => crossingAt(c, a.at, n.to) && !bridged(c, a.at, n.to) && ways.some((x) => x.to === n.to)) : undefined;
      if (over) put('ice', [{ at: { place: over.to }, line: 'The Danube is frozen: this winter you can cross without a bridge' }]);
      else if (wintry(c)) put('ice', [{ at: STANDS, line: 'The Danube is frozen: you can cross, and so can he' }], true);
      const build = me === 0 && a ? ownDeeds(c, me, a).find((d) => d.id === 'bridge' && !d.why) : undefined;
      if (build && !wintry(c)) put('bridge', [{ at: { verb: build.name }, line: `${BRIDGE} silver, and his march: then the river is a road` }]);
      const end = me === 1 && a ? ways.find((x) => x.way !== 'move' && c.own?.bridges?.some((b) => b.split('-').includes(x.to))) : undefined;
      if (end) put('bridge', [{ at: { place: end.to }, line: 'Take either end of his bridge, and it burns' }]);
      break;
    }
  }
  return out;
}
/** Hunger where the sea is shut to one side has another cause than a road that is cut. */
export const hungerLine = (c: Conquest, a: Army): string => twistOf(c)?.cut?.(c, a.side) && near(c, a.at).some((n) => n.sea) && !eats(c, a) ? 'His bread cannot cross the sea: his men starve' : 'No road of your own towns reaches him: his men starve';
