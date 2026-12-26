// Conquest (R734): the one rule that belongs to a war alone and makes it a game of its own. Each is small, keyed by the war,
// said in one line on the page of choosing (`say`), and asked by the common rules at a few places (state.ts, rules.ts, foe.ts).
// A war without an entry here has only the common rules. What a rule must keep in mind is in `Conquest.own`, plain JSON.
import { rand, clamp } from '../rng';
import type { Kind, WarId } from '../../data/conquest';
import { end, fightsOn, masters, say } from './rules';
import { armiesOf, armyAt, CAP, dice, held, near, other, placeOf, seasonNo, sideOf, steps, war, wintry, type Army, type Conquest, type Unit, type Who } from './state';
import { standIn } from './proelium';

/** What a rule keeps in mind: bridges that stand, places that have given their men, turns without a victory, who was asked this turn, what has come already. */
export interface Kept { bridges?: string[]; been?: string[]; quiet?: number; asked?: [number, number]; came?: number; /** Hannibal's war: the towns of Italy that have left Rome, and the city in arms */ left?: string[]; armed?: true; /** how often the Gauls have come to him after a defeat (R820) */ gauls?: number; /** a place that gives nothing more: Syracuse without Archimedes */ dead?: string; /** Fabius' way (R826): the last turn in which Hannibal was followed, and how many running */ dog?: [turn: number, run: number] }
/** Something that can be done in this war only, by an army, towards a place. */
export interface Deed { id: 'bridge' | 'bribe' | 'shadow'; to: string; name: string; say: string; why?: string }
export interface Twist {
  /** the rule in a line, at most twelve words */
  say: string;
  /** how the war stands by this rule: one short phrase over the map */
  stands?: (c: Conquest) => string;
  /** what must be done to win, where it is not two places in three and his seat; no war is won before turn 7 (rules.ts FIRM) */
  goal?: (c: Conquest, side: Who) => string;
  /** the end in a sentence, where the common ones do not fit */
  told?: (c: Conquest) => string | undefined;
  begin?: (c: Conquest) => void;
  /** a road that nobody can use now, and the word for it */
  shut?: (c: Conquest, a: string, b: string) => boolean; far?: (c: Conquest, a: string, b: string) => string | undefined;
  /** a side whose bread does not cross the sea now; whose every place feeds it; that finds its bread wherever it stands */
  cut?: (c: Conquest, side: Who) => boolean; feeds?: (c: Conquest, side: Who, at: string) => boolean; forage?: (c: Conquest, side: Who) => boolean;
  /** what the walls of a place add to walls like any other's, in the sum of a storm (proelium.ts); a gate that was bought does not open these */
  wall?: (c: Conquest, at: string) => number;
  /** what a place gives, where a man stands behind it (R752): said in place of the common line */
  gives?: (c: Conquest, at: string) => string | undefined;
  /** a side that can fall back on any open country, whoever holds it */
  wild?: (c: Conquest, side: Who) => boolean;
  /** where a beaten general gets away to by night with all that is left to him, though every road is shut (R820) */
  slips?: (c: Conquest, a: Army, not?: string) => string | undefined;
  silver?: (c: Conquest, side: Who) => number;
  /** does the other fleet meet every landing of this side; and what this side has over the count of ships */
  watched?: (c: Conquest, side: Who) => boolean; sea?: (c: Conquest, side: Who) => number; /** whose ships carry the raven */ crow?: Who;
  /** a side's turn begins; it has taken a place; one army has beaten another */
  wake?: (c: Conquest, side: Who) => void; took?: (c: Conquest, side: Who, at: string, was: 0 | 1 | 2) => void; beat?: (c: Conquest, side: Who, win?: Army, lose?: Army) => void;
  /** who has won: by the map, by an army that is gone, and when the seasons run out */
  masters?: (c: Conquest, side: Who) => boolean; /** the place that would end it for a side, when he is near it */ edge?: (c: Conquest, side: Who) => string | undefined; gone?: (c: Conquest) => Who | undefined; last?: (c: Conquest) => Who;
  deeds?: (c: Conquest, side: Who, a: Army, to?: string) => Deed[]; act?: (c: Conquest, side: Who, a: Army, d: Deed) => void;
  /** for the other side's head: what he does with the rule, what an army of yours is worth to him beyond its size, how many ships he wants more than you have, and how much */
  think?: (c: Conquest, side: Who) => void; prey?: (c: Conquest, side: Who, e: Army) => number; lead?: number; fleet?: number; /** ...and a landing that is won */ prize?: number; /** what it would cost him to lose this army, beyond its size */ stake?: (c: Conquest, a: Army) => number; /** what a place is worth to a side beyond its silver */ worth?: (c: Conquest, side: Who, at: string) => number;
}

const kept = (c: Conquest): Kept => (c.own ??= {});
const band = (k: Kind): Unit => ({ k, men: 100, vet: 0 });
const holds = (c: Conquest, side: Who, at: string): boolean => c.towns[at]?.owner === side;
/** the nearest army of a side that has room for more */
function nearest(c: Conquest, side: Who, at: string): Army | undefined { const d = steps(c, at); return armiesOf(c, side).filter((a) => a.units.length < CAP).sort((x, y) => (d[x.at] ?? 99) - (d[y.at] ?? 99))[0]; }
/** the band that is the first to go: foot, and the greenest */
const waverer = (a: Army): Unit | undefined => a.units.filter((u) => u.k === 'foot' || u.k === 'guard').sort((x, y) => Number(x.k === 'guard') - Number(y.k === 'guard') || x.vet - y.vet || x.men - y.men)[0];
function crossOver(from: Army, to: Army | undefined): boolean {
  const u = waverer(from); if (!u || from.units.length < 2) return false;
  from.units = from.units.filter((x) => x !== u); if (to && to.units.length < CAP) to.units.push({ k: u.k === 'guard' ? 'foot' : u.k, men: u.men, vet: u.vet }); return true;
}

// —— Trajan's Danube ——
export const BRIDGE = 6;
const keyOf = (a: string, b: string): string => [a, b].sort().join('-');
export const crossingAt = (c: Conquest, a: string, b: string): boolean => !!war(c).crossings?.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
export const bridged = (c: Conquest, a: string, b: string): boolean => !!c.own?.bridges?.includes(keyOf(a, b));
const banks = (c: Conquest, at: string): string[] => (war(c).crossings ?? []).flatMap(([x, y]) => (x === at ? [y] : y === at ? [x] : [])).filter((k) => !bridged(c, at, k));

// —— AD 69 ——
export const BRIBE = 4;
/** The chance that silver moves men of an army: how the war goes, who has the city, and whether they eat. */
export const bribeChance = (c: Conquest, side: Who, e: Army): number => { const lead = c.tally.won - c.tally.lost; return clamp(0.34 + (side === c.me ? lead : -lead) * 0.05 + (holds(c, side, 'roma') ? 0.08 : 0) + (e.hungry ? 0.2 : 0) - (e.chief.general ? 0.06 : 0), 0.1, 0.75); };

// —— Rome's legions against Spartacus ——
const LEGIONS: { turn: number; at: string; chief: string; units: [Kind, number][] }[] = [
  { turn: 5, at: 'roma', chief: 'Gellius Publicola', units: [['foot', 4], ['horse', 1]] },
  { turn: 9, at: 'roma', chief: 'Marcus Crassus', units: [['guard', 2], ['foot', 4], ['horse', 1]] },
  { turn: 13, at: 'brundisium', chief: 'Marcus Lucullus', units: [['foot', 4], ['horse', 1], ['light', 1]] },
];
function legions(c: Conquest): void {
  const o = kept(c), l = LEGIONS[o.came ?? 0]; if (!l || c.turn < l.turn) return;
  o.came = (o.came ?? 0) + 1;
  const room = [l.at, 'roma', ...held(c, 0)].find((k) => holds(c, 0, k) && !armyAt(c, k)), w = sideOf(c, 0), g = w.general.name === l.chief, x = [w.general, ...w.chiefs].find((q) => q.name === l.chief);
  if (!room || armiesOf(c, 0).length >= 4) { c.silver[0] += 8; say(c, { at: l.at, by: 0, kind: 'join', text: 'The Senate votes eight silver for the war', good: c.me === 0 }); return; }
  const free = !!x && !c.hired.includes(x.name);
  c.armies.push({ id: c.next++, side: 0, at: room, units: l.units.flatMap(([k, n]) => Array.from({ length: n }, () => band(k))), chief: free ? { name: x.name, gift: x.gift, health: 100, ...(g ? { general: true as const } : {}) } : { name: standIn(c, 0), health: 100 }, steps: 1 });
  if (free) c.hired.push(x.name);
  say(c, { at: room, by: 0, kind: 'join', text: `${c.armies[c.armies.length - 1].chief.name} comes to ${placeOf(c, room).name} with new legions`, good: c.me === 0 });
}
const spartacus = (c: Conquest): Army | undefined => c.armies.find((a) => a.side === 1 && a.chief.general);

// —— Hannibal in Italy ——
/** the country that was Rome's before the war: he lived in it for fifteen years without a harbour, and after Cannae half of the south went over to him */
const ITALY = ['tarentum', 'cannae', 'capua', 'arretium', 'placentia'], inItaly = (at: string): boolean => at === 'roma' || ITALY.includes(at);
/** what stands on the walls of Carthage once Romans have landed under them */
export const ARMED = 10;
/** to how many bands the Gauls of the Po bring him again */
const GAULS = 3;
/** A town changes sides without a blow. It is nobody's victory, and yet it can be the last one that was wanting. */
function over(c: Conquest, side: Who, at: string): void { const t = c.towns[at]; t.owner = side; t.garr = Math.max(1, Math.min(2, t.garr)); if (masters(c, side) && !fightsOn(c, other(side))) end(c, side, 'map'); }
// —— the Delayer (R826) ——
/** What each band of Hannibal's loses in a turn in which nobody lets him forage, and under what it does not fall so (Livy 22.12-15; Plutarch, Fabius 5) */
export const DOG = { men: 9, floor: 45, silver: 2 };
/** Rome pays for it, and more each turn running: 'Hannibal's schoolmaster', they called him who only followed */
export const dogCost = (c: Conquest): number => DOG.silver + (c.own?.dog && c.own.dog[0] >= c.turn - 1 ? c.own.dog[1] : 0);
const quarry = (c: Conquest, a: Army): Army | undefined => c.armies.find((e) => e.side === 1 && e.chief.general && inItaly(e.at) && near(c, a.at).some((n) => n.to === e.at && !n.sea));
const free = (c: Conquest, k: string): boolean => !!c.towns[k] && !armyAt(c, k);

const SYRACUSE = 'syracusae', lives = (c: Conquest, at: string): boolean => at === SYRACUSE && c.own?.dead !== at;

export const TWISTS: Partial<Record<WarId, Twist>> = {
  hannibal: {
    say: 'Hannibal lives off Italy. Each of his victories there turns a town.',
    stands: (c) => { const n = ITALY.filter((k) => holds(c, 1, k)).length; return n ? `${n} ${n === 1 ? 'town' : 'towns'} of Italy ${n === 1 ? 'has' : 'have'} left Rome` : 'All Italy holds to Rome'; },
    feeds: (_c, side, at) => side === 1 && inItaly(at),
    // He was thrown back to Spain or Carthage by one good day on the first turn, and the war of the title never came (R820). While Hannibal is in Italy he is not caught:
    // he goes past them by night, as he did at the Trebia's fords, in the marshes and over the Volturnus with the oxen (Livy 22.2, 22.16)
    slips: (c, a, not) => { if (a.side !== 1 || !a.chief.general || !(a.at === 'taurini' || inItaly(a.at))) return undefined; const d = steps(c, a.at); return ['taurini', ...ITALY].filter((k) => k !== a.at && k !== not && !armyAt(c, k) && (holds(c, 1, k) || placeOf(c, k).rank === 'open')).sort((x, y) => (d[x] ?? 9) - (d[y] ?? 9))[0]; },
    beat: (c, side, win, lose) => {
      const h = side === 0 ? lose : undefined, had = c.own?.gauls ?? 0;
      if (h?.chief.general && h.units.length && h.units.length < GAULS && had < 1 && (h.at === 'taurini' || inItaly(h.at))) { kept(c).gauls = had + 1; const n = GAULS - h.units.length; for (let i = 0; i < n; i++) h.units.push(band('foot')); say(c, { at: h.at, by: 1, kind: 'join', text: `The Gauls rise for ${h.chief.name}: ${n === 1 ? 'a band joins' : `${n} bands join`} him`, good: c.me === 1 }); }
      const at = c.fight?.at ?? win?.at ?? lose?.at; if (!at || !inItaly(at)) return; const o = kept(c), d = steps(c, at);
      if (side === 1) {
        if (!win?.chief.general) return; const k = ITALY.filter((x) => x !== at && holds(c, 0, x) && free(c, x)).sort((x, y) => (d[x] ?? 9) - (d[y] ?? 9))[0]; if (!k) return;
        (o.left ??= []).push(k); say(c, { at: k, by: 1, kind: 'join', text: `${placeOf(c, k).name} leaves Rome, and opens its gates to ${win.chief.name}`, good: c.me === 1 }); over(c, 1, k);
      } else {
        const k = o.left?.filter((x) => x !== at && holds(c, 1, x) && free(c, x)).pop(); if (!k) return;
        o.left = o.left!.filter((x) => x !== k); say(c, { at: k, by: 0, kind: 'join', text: `${placeOf(c, k).name} comes back to Rome`, good: c.me === 0 }); over(c, 0, k);
      }
    },
    // Romans in Africa: the city arms itself, once. It was never taken in this war, and to sit before it calls Hannibal home
    wake: (c, side) => { if (side !== 1 || c.own?.armed || !holds(c, 1, 'carthago') || armyAt(c, 'carthago')?.side !== 0) return; kept(c).armed = true; c.towns.carthago.garr = Math.max(c.towns.carthago.garr, ARMED); say(c, { at: 'carthago', by: 1, kind: 'hold', text: 'Carthage arms its citizens, and mans every wall', good: c.me === 1 }); },
    wall: (c, at) => (at === 'carthago' && c.own?.armed && holds(c, 1, at) ? 0.3 : at === 'roma' && holds(c, 0, at) ? 0.24 : lives(c, at) ? 0.16 : 0),
    // Archimedes (R752): his engines guard Syracuse against everybody; who is given the town has him, and whoever takes it by force finds him dead, as Marcellus did
    gives: (c, at) => (at !== SYRACUSE ? undefined : !lives(c, at) ? 'Archimedes is dead, and nobody can build as he did.' : holds(c, c.me, at) ? 'Archimedes builds for you: you storm walls on the day you come.' : 'Archimedes guards these walls. Win the town over, and he builds for you. Take it by force, and he dies.'),
    took: (c, side, at) => { if (!lives(c, at)) return; kept(c).dead = at; say(c, { at, by: side, kind: 'word', text: 'A soldier kills Archimedes over his drawings, against orders', good: side !== c.me }); },
    // he saw the gates of Rome once, and rode away; and she found new legions after every defeat
    deeds: (c, side, a, to) => {
      const h = side === 0 ? quarry(c, a) : undefined; if (!h || (to !== undefined && to !== h.at)) return []; const n = dogCost(c);
      return [{ id: 'shadow', to: h.at, name: `Shadow ${h.chief.name}`, say: `${DOG.men} men of each of his bands, for ${n} silver`, ...(c.own?.dog?.[0] === c.turn ? { why: 'Once in a turn' } : a.steps <= 0 ? { why: 'He has marched' } : c.silver[0] < n ? { why: `${n} silver` } : h.units.every((u) => u.men <= DOG.floor) ? { why: 'Only his hardest men are left' } : {}) }];
    },
    act: (c, side, a, d) => {
      const h = armyAt(c, d.to, 1); if (!h) return; const o = kept(c), run = o.dog && o.dog[0] === c.turn - 1 ? o.dog[1] : 0; c.silver[side] -= dogCost(c); a.steps = 0; o.dog = [c.turn, run + 1];
      for (const u of h.units) if (u.men > DOG.floor) u.men = Math.max(DOG.floor, u.men - DOG.men);
      say(c, { at: h.at, by: 0, kind: 'hunger', text: `${a.chief.name} keeps to the heights: ${h.chief.name}'s foragers do not come back`, good: c.me === 0 });
    },
    think: (c, side) => { if (side !== 0 || c.silver[0] < dogCost(c) + 2) return; const l = armiesOf(c, 0).find((a) => a.steps > 0 && ownDeeds(c, 0, a)[0]?.why === undefined && !!quarry(c, a) && quarry(c, a)!.units.length > a.units.length); if (l && rand(dice(c)) < 0.4) doOwn(c, 0, l, 'shadow', quarry(c, l)!.at); },
    begin: (c) => { if (c.towns.roma) c.towns.roma.garr = 7; }, silver: (c, side) => (side === 0 && holds(c, 0, 'roma') ? 3 : 0),
    prey: (_c, side, e) => (side === 1 && inItaly(e.at) ? 3 : 0),
    worth: (c, side, at) => (side === 1 && inItaly(at) && !holds(c, 1, at) ? (at === 'roma' ? 0.3 : 1.5) : side === 0 && ITALY.includes(at) && holds(c, 1, at) ? 2 : 0),
  },
  sicily: {
    say: 'Every landing is a sea fight. The weaker fleet\'s armies go hungry.',
    stands: (c) => (c.ships[c.me] < c.ships[other(c.me)] ? 'Your bread does not cross the sea' : c.ships[c.me] > c.ships[other(c.me)] ? 'His bread does not cross the sea' : 'Bread crosses the sea for both'),
    cut: (c, side) => c.ships[side] < c.ships[other(side)],
    watched: (c, side) => c.ships[other(side)] > 0,
    sea: (_c, side) => (side === 0 ? 0.13 : -0.13), crow: 0,
    wake: (c, side) => { if (side === 0 && wintry(c) && c.ships[0] > 1) { c.ships[0]--; say(c, { at: 'messana', by: 0, kind: 'landing', text: 'A winter storm sinks a Roman squadron', good: c.me === 1 }); } },
    lead: 1, fleet: 3.4, prize: 3,
  },
  spartacus: {
    say: 'Every new place gives Spartacus men. Rome\'s legions come late, and many.',
    stands: (c) => { const l = LEGIONS[c.own?.came ?? 0]; return l ? `New legions in ${Math.max(1, l.turn - c.turn)} ${l.turn - c.turn > 1 ? 'turns' : 'turn'}` : 'All the legions have come'; },
    goal: (c, side) => (side === 0 ? `Destroy Spartacus' army by turn ${c.of}` : `Hold out past turn ${c.of}, or ${c.turn < 7 ? 'hold Rome from turn 7' : 'take Rome'}`),
    told: (c) => (c.won === 0 ? 'Spartacus has fallen, and his army with him.' : c.how === 'end' ? 'The summer of 71 is over, and Spartacus is free.' : c.how === 'map' ? 'Spartacus stands in the Forum.' : undefined),
    begin: (c) => { c.own = { been: ['vesuvius', 'thurii'] }; c.towns.vesuvius.garr = 1; c.towns.roma.garr = 11; },
    feeds: (_c, side) => side === 1, forage: (_c, side) => side === 1, wild: (_c, side) => side === 1,
    took: (c, side, at) => {
      const o = kept(c); if (side !== 1 || o.been?.includes(at)) return; (o.been ??= []).push(at);
      const a = armyAt(c, at, 1); if (a && a.units.length < CAP) a.units.push(band('foot')); else c.silver[1] += 2;
      say(c, { at, by: 1, kind: 'join', text: a && a.units.length <= CAP ? `Men of the country join ${a.chief.name}` : 'The country rises', good: c.me === 1 });
    },
    // the Senate thinks it a matter for the police at first, and pays accordingly
    silver: (c, side) => (side === 0 ? (c.turn < 5 ? -7 : c.turn < 9 ? -5 : -4) : 1),
    wake: (c, side) => { if (side === 0) legions(c); else for (const a of armiesOf(c, 1)) for (const u of a.units) u.men = Math.min(100, u.men + 8); },
    masters: (c, side) => side === 1 && holds(c, 1, 'roma'),
    edge: (c, side) => { const d = steps(c, 'roma'); return side === 1 && armiesOf(c, 1).some((a) => (d[a.at] ?? 9) <= 1) ? 'roma' : undefined; },
    gone: (c) => (spartacus(c) ? undefined : 0),
    last: () => 1,
    prey: (_c, side, e) => (side === 0 ? (e.chief.general ? 5 : 1.5) : 0), stake: (_c, a) => (a.side === 1 && a.chief.general ? 4 : 0), worth: (c, side, at) => (side === 1 && !c.own?.been?.includes(at) ? 2 : 0),
  },
  actium: {
    say: 'Egypt pays Antony. While he wins nothing, his Romans desert him.',
    stands: (c) => { const q = c.own?.quiet ?? 0, left = Math.max(1, 3 - q); return `Antony has ${left} ${left === 1 ? 'turn' : 'turns'} to win something`; },
    silver: (c, side) => (side === 1 && holds(c, 1, 'alexandria') ? 2 : 0),
    sea: (_c, side) => (side === 0 ? 0.08 : -0.08), prize: 2.5, lead: 1, fleet: 2.4, worth: (c, side, at) => (side === 1 && !holds(c, 1, at) ? Math.min(3, c.own?.quiet ?? 0) * 0.7 : 0),
    wake: (c, side) => {
      if (side !== 1) return; const o = kept(c); o.quiet = (o.quiet ?? 0) + 1; if (o.quiet < 3) return;
      const a = armiesOf(c, 1).sort((x, y) => y.units.length - x.units.length)[0]; if (!a || !crossOver(a, nearest(c, 0, a.at))) return;
      o.quiet = 1; say(c, { at: a.at, by: 0, kind: 'join', text: `A band leaves ${a.chief.name} for Octavian`, good: c.me === 0 });
    },
    took: (c, side) => { if (side === 1) kept(c).quiet = 0; }, beat: (c, side) => { if (side === 1) kept(c).quiet = 0; },
  },
  four: {
    say: 'Beaten men swear to the winner. Silver buys his legions.',
    beat: (c, _side, win, lose) => { if (win && lose && c.armies.includes(win) && c.armies.includes(lose) && win.units.length < CAP && crossOver(lose, win)) say(c, { at: win.at, by: win.side, kind: 'join', text: `A beaten band swears to ${win.chief.name}`, good: win.side === c.me }); },
    deeds: (c, side, a, to) => {
      const e = to !== undefined && near(c, a.at).some((n) => n.to === to) ? armyAt(c, to, other(side)) : undefined; if (!e || to === undefined) return [];
      return [{ id: 'bribe', to, name: 'Buy his men', say: `${BRIBE} silver, ${Math.round(bribeChance(c, side, e) * 100)}%`, ...(c.own?.asked?.[side] === c.turn ? { why: 'Once in a turn' } : c.silver[side] < BRIBE ? { why: `${BRIBE} silver` } : e.units.length < 2 ? { why: 'Only his own guard is left' } : {}) }];
    },
    act: (c, side, a, d) => {
      const e = armyAt(c, d.to, other(side)); if (!e) return; const o = kept(c); (o.asked ??= [0, 0])[side] = c.turn; c.silver[side] -= BRIBE;
      const ok = rand(dice(c)) < bribeChance(c, side, e) && crossOver(e, a);
      say(c, { at: d.to, by: side, kind: ok ? 'join' : 'refuse', text: ok ? `A band of ${e.chief.name}'s comes over to ${a.chief.name}` : `${e.chief.name}'s men take the silver and stay`, good: ok === (side === c.me) });
    },
    think: (c, side) => {
      if (c.silver[side] < BRIBE + 2) return;
      for (const a of armiesOf(c, side)) for (const n of near(c, a.at)) { const e = armyAt(c, n.to, other(side)); if (e && a.units.length < CAP && e.units.length > 2 && bribeChance(c, side, e) >= 0.33 && rand(dice(c)) < 0.6) { doOwn(c, side, a, 'bribe', n.to); return; } }
    },
  },
  dacia: {
    say: 'The Danube is crossed by a bridge, or over the winter\'s ice.',
    stands: (c) => { const n = (3 - (seasonNo(c) % 4)) % 4; return n === 0 ? 'The Danube is frozen' : `Ice on the Danube in ${n} ${n === 1 ? 'turn' : 'turns'}`; },
    shut: (c, a, b) => crossingAt(c, a, b) && !wintry(c) && !bridged(c, a, b),
    far: (c, a, b) => (crossingAt(c, a, b) && !wintry(c) && !bridged(c, a, b) ? 'The Danube is between: a bridge, or the winter\'s ice.' : undefined),
    took: (c, side, at) => { const o = kept(c), l = o.bridges?.filter((k) => k.split('-').includes(at)) ?? []; if (side !== 1 || !l.length) return; o.bridges = o.bridges!.filter((k) => !l.includes(k)); say(c, { at, by: 1, kind: 'take', text: 'The bridge over the Danube burns', good: c.me === 1 }); },
    deeds: (c, side, a, to) => (side !== 0 || !holds(c, 0, a.at) ? [] : banks(c, a.at).filter((k) => to === undefined || to === k).map((k) => ({ id: 'bridge', to: k, name: to === undefined ? `Bridge to ${placeOf(c, k).name.replace(/^The /, 'the ')}` : 'Bridge the river', say: `${BRIDGE} silver, and his march`, ...(a.steps <= 0 ? { why: 'He has marched' } : c.silver[side] < BRIDGE ? { why: `${BRIDGE} silver` } : {}) }))),
    act: (c, side, a, d) => { c.silver[side] -= BRIDGE; a.steps = 0; (kept(c).bridges ??= []).push(keyOf(a.at, d.to)); say(c, { at: a.at, by: side, kind: 'hold', text: `A bridge stands from ${placeOf(c, a.at).name} to ${placeOf(c, d.to).name.replace(/^The /, 'the ')}`, good: side === c.me }); },
    think: (c, side) => {
      if (side !== 0 || c.silver[0] < BRIDGE || (c.own?.bridges?.length ?? 0) >= 2) return;
      const l = armiesOf(c, 0).filter((a) => a.steps > 0 && a.units.length >= 4).flatMap((a) => (holds(c, 0, a.at) ? banks(c, a.at) : []).filter((k) => c.towns[k].owner === 1).map((k) => ({ a, k }))).sort((x, y) => placeOf(c, y.k).worth - placeOf(c, x.k).worth)[0];
      if (l && !wintry(c)) doOwn(c, 0, l.a, 'bridge', l.k);
    },
  },
};
export const twistOf = (c: Conquest): Twist | undefined => TWISTS[c.war];
/** What this war alone lets an army do now: where it stands, or towards a place that is looked at. */
export const ownDeeds = (c: Conquest, side: Who, a: Army, to?: string): Deed[] => (c.fight || c.phase === 'over' ? [] : TWISTS[c.war]?.deeds?.(c, side, a, to) ?? []);
export function doOwn(c: Conquest, side: Who, a: Army, id: Deed['id'], to: string): boolean {
  const d = ownDeeds(c, side, a, to).find((x) => x.id === id); if (!d || d.why) return false;
  TWISTS[c.war]!.act!(c, side, a, d); return true;
}
