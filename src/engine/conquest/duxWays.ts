// Conquest (R740): what a commander of the player's own is known for. After each war he has one thing more that nobody else can
// do: an order of his own, which costs something or can go wrong, and is no sum added to his men. He gives one such order in a
// turn. The numbers that the buttons show are the numbers that are rolled here.
import { FIRST } from '../../data/conquest';
import { clamp, rand } from '../rng';
import { shutRoad } from './boons';
import { newDuel } from './duel';
import { FULL, march, say, take, watched, wayTo, weigh } from './rules';
import { thin } from './seasons';
import { caught, GENERAL, OFFICER } from './honours';
import { armiesOf, armyAt, dice, did, leads, near, other, placeOf, sideOf, shortOf, type Army, type Conquest, type Fight } from './state';
import { bodyOf, duxArmy, hurtHim, inFight, type DuxIn } from './duxWar';

export type Way = 'duel' | 'oath' | 'water' | 'dark' | 'pilot' | 'corn' | 'letters' | 'swear' | 'ladder' | 'bait';
/** What it is called, and what he can do since then. */
export const WAYS: Record<Way, { name: string; say: string; /** what he did, that made it his */ from: string }> = {
  duel: { name: 'Single combat', say: 'before a battle he may call out the man opposite', from: 'he stood in the front rank' },
  oath: { name: 'His word', say: 'a town may open its gates on his promise', from: 'towns came over to him' },
  water: { name: 'The springs', say: 'he cuts a town off from its water', from: 'he starved a town' },
  dark: { name: 'The dark road', say: 'a second march by night, or lost in the hills', from: 'he drove his men along the roads' },
  pilot: { name: 'The pilot', say: 'he may slip past a fleet that waits for him', from: 'he fought at sea' },
  corn: { name: 'Burnt corn', say: 'he starves an army that lies beside him', from: 'he burned the country' },
  letters: { name: 'Letters', say: 'he writes to the men of the other side', from: 'he spent silver, not men' },
  swear: { name: 'The oath', say: 'he swears not to leave the field alive', from: 'his men came home' },
  ladder: { name: 'The first ladder', say: 'he climbs a wall in front of his men', from: 'he stormed walls' },
  bait: { name: 'The beaten man', say: 'he plays at flight, and turns', from: 'he let them come to him' },
};
export const ALL = Object.keys(WAYS) as Way[];
export interface Order { way: Way; name: string; say: string; why?: string }
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const knows = (d: DuxIn | undefined, w: Way): boolean => !!d?.ways.includes(w);
const spent = (c: Conquest): string | undefined => (c.dux!.gave === c.turn ? 'One order of his own a turn' : undefined);
const byRoad = (c: Conquest, a: Army, to: string): boolean => near(c, a.at).some((n) => n.to === to && !n.sea) && !shutRoad(c, a.at, to, false);

// —— the chances ——
export const oathChance = (c: Conquest, a: Army): number => clamp(0.78 - 0.13 * c.towns[a.at].garr + 0.1 * Math.min(3, a.sat ?? 0) - 0.1 * (c.ill[a.side] ?? 0), 0.08, 0.85);
export const FEVER = 0.35, LOST = 0.25, SLIP = 0.6, CAUGHT = 0.3, LADDER = 0.3, SWORN = 40;
export const letterChance = (c: Conquest): number => clamp(0.4 + 0.06 * (c.tally.won - c.tally.lost), 0.2, 0.7);
export const duelChance = (c: Conquest): number => clamp(0.52 + 0.03 * Math.min(4, c.dux!.downs) - (100 - bodyOf(c)!.health) / 220, 0.2, 0.75);
export const baitChance = (c: Conquest, f: Fight): number => clamp(0.44 + 0.07 * Math.min(3, c.armies.find((a) => a.id === f.mine)?.units.filter((u) => u.k === 'horse').length ?? 0), 0.3, 0.7);

/** What he can order on the map: with his army where it stands, or towards a place that is looked at. */
export function ordersOn(c: Conquest, a: Army | undefined, to?: string): Order[] {
  const d = c.dux; if (!d || !a || a !== duxArmy(c) || c.phase !== 'mine' || c.fight) return [];
  const t = c.towns[a.at], walls = t.owner !== c.me && t.garr > 0 && to === undefined, out: Order[] = [], why = spent(c), put = (way: Way, name: string, text: string, no?: string) => { if (knows(d, way)) out.push({ way, name, say: text, ...(why || no ? { why: why ?? no } : {}) }); };
  if (walls) {
    put('oath', 'Give them his word', `${pct(oathChance(c, a))}: the gates open; if not, no storm today`, a.struck ? 'Not after blows today' : undefined);
    put('water', 'Cut the springs', `one band fewer on the walls; ${pct(FEVER)}: fever in his camp`);
  }
  if (to === undefined && a.steps <= 0 && a.marched && !a.struck && !a.camped) put('dark', 'Go on in the dark', `one step more; ${pct(LOST)}: lost, and one man in ten`);
  if (to !== undefined) {
    const foe = armyAt(c, to, other(c.me));
    if (wayTo(c, a, to) === 'sea' && a.steps > 0) put('pilot', 'Slip past their ships', `${pct(SLIP)}; if not, a sea fight with one man in eight drowned`);
    if (foe && byRoad(c, a, to)) {
      if (a.steps > 0) put('corn', 'Burn the corn round them', `one man in seven starves; ${pct(CAUGHT)}: your burners are caught`);
      put('letters', 'Write to his officers', `3 silver, ${pct(letterChance(c))}: a band goes home`, c.silver[c.me] < 3 ? '3 silver' : foe.units.length < 3 ? 'Only his own guard is left' : undefined);
    }
  }
  return out;
}
/** ...and on the eve of a battle. */
export function ordersEve(c: Conquest, f: Fight): Order[] {
  const d = c.dux, b = bodyOf(c); if (!d || !b || f.a || f.x || !inFight(c, f)) return [];
  const foe = c.armies.find((x) => x.id === f.foe), out: Order[] = [], trick = c.strat[c.me] ? 'You hold a stratagem already' : f.used.length ? 'One trick in a battle' : undefined, why = spent(c), put = (way: Way, name: string, text: string, no?: string) => { if (knows(d, way)) out.push({ way, name, say: text, ...(why || no ? { why: why ?? no } : {}) }); };
  if (f.kind === 'field' && foe) {
    const no = why ?? (b.health < 40 ? 'He is hurt too badly' : foe.chief.health < 40 ? 'He lies in his tent' : f.d ? 'Once in a battle' : undefined), text = `${pct(duelChance(c))}: he is carried off, else ${last(d.name)} is; ten exchanges end it`;
    if (knows(d, 'duel')) put('duel', `Call out ${last(foe.chief.name)}`, text, no); else if (!no && CALLS.has(sideOf(c, other(c.me)).style ?? 'host') && callsOut(c, f)) out.push({ way: 'duel', name: `${last(foe.chief.name)} calls you out`, say: `go, or stay where you are; ${text}` });
    put('bait', 'Feign a flight', `${pct(baitChance(c, f))}: they come on in disorder; if not, yours believe it`, trick);
  }
  if (f.kind === 'field') put('swear', 'Swear to stay', `every heart is higher; if it is lost, he is cut down: health −${SWORN}`, trick);
  if (f.kind === 'siege' && f.attack) put('ladder', 'Climb first', `every heart is higher; ${pct(LADDER)}: he falls from the wall, hurt`, d.scars.includes('leg') ? 'He is lame' : trick);
  return out;
}
const last = (n: string): string => shortOf(n);
/** Whose chiefs fight before their armies. Hannibal, Pompey and a king's marshal never did (R852). */
const CALLS: ReadonlySet<string> = new Set(['host', 'hillmen', 'slaves', 'riders']);
/** Now and then it is he who rides out between the lines, and then any man may go (R786). It hangs on the day and not on the dice: to look twice changes nothing. */
export const callsOut = (c: Conquest, f: Fight): boolean => { const foe = c.armies.find((x) => x.id === f.foe); if (!foe || c.war === FIRST.id || f.lair) return false; let h = (c.seed ^ (c.turn * 7919) ^ (foe.id * 104729)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h % 100 < 30; };
/** He goes out: it is fought, and not rolled. What it is worth is what the button said. */
export function goOut(c: Conquest, f: Fight): boolean {
  const d = c.dux, foe = c.armies.find((x) => x.id === f.foe), o = ordersEve(c, f).find((x) => x.way === 'duel'); if (!d || !foe || !o || o.why) return false;
  d.gave = c.turn; did(c, c.me, '~duel'); f.d = newDuel(dice(c), { name: foe.chief.name, p: duelChance(c) + (c.level === 'easy' ? 0.08 : c.level === 'hard' ? -0.04 : 0), health: bodyOf(c)!.health }); return true;
}
/** to lay hands on him while his guard runs up, and what it costs if they are there first */
export const SEIZE = 0.4, GUARD = 20, FLESH = 8;
/** It is over. `take`: he tries to bring him home alive. */
export function endDuel(c: Conquest, f: Fight, take = false): string {
  const x = f.d, d = c.dux, foe = c.armies.find((a) => a.id === f.foe), me = c.armies.find((a) => a.id === f.mine); delete f.d; if (!x?.over || !d || !foe || !me) return '';
  const s = dice(c), he = foe.chief, name = last(d.name), cuts = 3 - x.me.hp; let word = '';
  if (x.over === 'won') {
    d.duels = (d.duels ?? 0) + 1; if (cuts) hurtHim(c, cuts * FLESH, f.at); foe.shaken = c.turn + 2;
    if (take && rand(s) < SEIZE) {
      (c.held ??= []).push({ name: he.name, of: foe.side, ...(he.general ? { general: true as const } : {}) }); if (he.general) c.hired.push(`+${he.name}`); did(c, foe.side, 'caught');
      const n = he.general ? GENERAL : OFFICER; caught(c, he.name, n, foe.side);
      const a = foe.aide; foe.chief = a ? leads(a) : { name: 'A legate', health: 100 }; delete foe.aide; word = `${last(he.name)} is your prisoner, before both armies`; say(c, { at: f.at, by: c.me, kind: 'taken', text: `${name} takes ${last(he.name)} alive, man against man`, good: true });
    } else { he.health = Math.min(he.health, 25); if (take) hurtHim(c, GUARD, f.at); word = take ? `His guard is quicker, and ${name} bleeds for it` : `${last(he.name)} is carried back behind his line`; }
  } else if (x.over === 'lost') { hurtHim(c, 45, f.at); me.shaken = c.turn + 2; word = `${name} is dragged back by his heels, bleeding`; } else { if (cuts) hurtHim(c, cuts * FLESH, f.at); if (x.over === 'fled') { me.shaken = c.turn + 1; word = `${name} is back in the line, and every man saw it`; } else word = `The horns call both of them back${x.me.hp > x.he.hp ? `: ${name} had the better of it` : x.me.hp < x.he.hp ? `: ${last(he.name)} had the better of it` : ''}`; }
  weigh(c, f); return word;
}
const tell = (c: Conquest, at: string, text: string, good: boolean): void => say(c, { at, by: c.me, kind: 'word', text, good });

/** He gives it. What came of it is told in the news of the war, and (for a battle) returned. */
export function give(c: Conquest, way: Way, to?: string): string | undefined {
  const d = c.dux, a = duxArmy(c), f = c.fight; if (!d) return undefined;
  const o = (f ? ordersEve(c, f) : ordersOn(c, a, to)).find((x) => x.way === way); if (!o || o.why) return undefined;
  d.gave = c.turn; did(c, c.me, `~${way}`); const s = dice(c), name = last(d.name), from = c.news.length;
  if (f) {
    const foe = c.armies.find((x) => x.id === f.foe), me = c.armies.find((x) => x.id === f.mine)!; let word = '';
    if (way === 'duel' && foe) {
      if (rand(s) < duelChance(c)) { foe.chief.health = Math.min(foe.chief.health, 25); foe.shaken = c.turn + 2; d.duels = (d.duels ?? 0) + 1; word = `${last(foe.chief.name)} is carried back behind his line`; } else { hurtHim(c, 45, f.at); me.shaken = c.turn + 2; word = `${name} is dragged back by his heels, bleeding`; }
    } else if (way === 'bait') { if (rand(s) < baitChance(c, f)) { f.used.push('ambush'); word = 'They run after you, and their line is gone'; } else { me.shaken = c.turn + 2; word = 'Your own men believe it, and some are running'; } } else if (way === 'swear') { f.used.push('omen'); d.sworn = true; word = `${name} sends his horse to the rear`; } else if (way === 'ladder') { f.used.push('omen'); if (rand(s) < LADDER) { hurtHim(c, 35, f.at); word = `${name} is on the wall, and then he is under it`; } else word = `${name} is the first over the wall`; }
    weigh(c, f); return word;
  }
  if (!a) return undefined; const t = c.towns[a.at], p = placeOf(c, a.at);
  if (way === 'oath') { a.struck = true; if (rand(s) < oathChance(c, a)) { tell(c, a.at, `${p.name} opens its gates to ${name}, on his word`, true); const poor = t.poor; take(c, c.me, a.at); if (poor === undefined) delete t.poor; d.gates = (d.gates ?? 0) + 1; } else tell(c, a.at, `${p.name} does not believe ${name}`, false); }
  else if (way === 'water') { t.garr--; const ill = rand(s) < FEVER; if (ill) thin(a, 0.15); tell(c, a.at, ill ? `The springs of ${p.name} are cut, and there is fever in the camp` : `The springs of ${p.name} are cut`, !ill); if (t.garr <= 0) take(c, c.me, a.at); }
  else if (way === 'dark') { if (rand(s) < LOST) { thin(a, 0.1); tell(c, a.at, `${name} loses the road, and one man in ten`, false); } else { a.steps = 1; tell(c, a.at, `${name} has his men on the road again`, true); } }
  else if (way === 'pilot' && to) {
    const he = other(c.me), out = (c.sailed ??= [false, false]), was = out[he];
    if (rand(s) < SLIP) { out[he] = true; const dry = !watched(c, c.me, to); if (dry) { tell(c, to, `${name} slips past their ships`, true); march(c, a, to); out[he] = was; } else out[he] = was; } else { thin(a, 0.12); tell(c, a.at, 'Their ships have seen the lamp', false); march(c, a, to); }
  } else if (way === 'corn' && to) {
    const foe = armyAt(c, to, other(c.me))!; a.steps = 0; thin(foe, 0.14); foe.hungry = (foe.hungry ?? 0) + 1; c.towns[to].poor = Math.max(c.towns[to].poor ?? 0, c.turn + 3); if (c.towns[to].owner === 2) c.ill[c.me]++;
    if (rand(s) < CAUGHT) { thin(a, 0.1); tell(c, to, `The corn burns round ${last(foe.chief.name)}, and his horse catch your burners`, false); } else tell(c, to, `The corn burns round ${last(foe.chief.name)}'s camp`, true);
  } else if (way === 'letters' && to) {
    const foe = armyAt(c, to, other(c.me))!, u = foe.units.filter((x) => !x.title).sort((x, y) => Number(x.k !== 'foot') - Number(y.k !== 'foot') || x.vet - y.vet || x.men - y.men)[0]; c.silver[c.me] -= 3;
    if (u && rand(s) < letterChance(c)) { foe.units = foe.units.filter((x) => x !== u); tell(c, to, `A band of ${last(foe.chief.name)}'s has gone home`, true); } else tell(c, to, `${last(foe.chief.name)} reads ${name}'s letter aloud, and laughs`, false);
  }
  return c.news.length > from ? undefined : '';
}

/** What a war has shown of him: how strongly each of these is his. */
export function fits(c: Conquest): Partial<Record<Way, number>> {
  const d = c.dux!, n = (k: string): number => c.did?.[c.me][k] ?? 0, spare = c.tally.bands <= 5 ? 2 : 0;
  return { duel: d.downs * 1.5 + (d.duels ?? 0), oath: (d.gates ?? 0) + Math.max(0, 1.4 - c.ill[c.me]), water: d.starved * 1.6, dark: n('force') + n('sprung') * 0.4, pilot: n('sea') + n('searaid') * 0.7, corn: n('raid') + (d.hungry ?? 0) * 0.5, letters: c.silver[c.me] >= 8 ? 1.4 : 0.3, swear: spare + c.tally.won * 0.2, ladder: d.fought.filter((x) => x.k === 'wall').length * 1.2, bait: n('dig') * 0.4 + n('watch') * 0.6 + d.stood * 0.5 };
}
/** Those that he can truly be told he did in this war: only these are given their reason beside them. */
export function shown(c: Conquest): Way[] {
  const d = c.dux!, n = (k: string): number => c.did?.[c.me][k] ?? 0, few = c.tally.bands <= 3 && c.tally.won > 0;
  return ALL.filter((w) => ({ duel: d.downs > 0, oath: (d.gates ?? 0) > 0, water: d.starved > 0, dark: n('force') > 0, pilot: d.fought.some((x) => x.k === 'sea'), corn: n('raid') > 0, letters: few && c.silver[c.me] < 5, swear: few, ladder: d.fought.some((x) => x.k === 'wall'), bait: d.stood >= 2 })[w]);
}
/** Three of them, for him to be known by one: such as this war has shown, and none that he has. */
export function threeWays(c: Conquest, has: readonly Way[], h: { rng: number }): Way[] {
  const f = fits(c), l = ALL.filter((w) => !has.includes(w) && !(w === 'pilot' && !(c.did?.[c.me].sea ?? 0) && !(c.did?.[c.me].searaid ?? 0))).map((w) => ({ w, v: 0.25 + (f[w] ?? 0) })), out: Way[] = [];
  while (out.length < 3 && l.length) { let r = rand(h as never) * l.reduce((n, x) => n + x.v, 0); const i = Math.max(0, l.findIndex((x) => (r -= x.v) <= 0)); out.push(l[i].w); l.splice(i, 1); }
  return out;
}
export { armiesOf, FULL, sideOf };
