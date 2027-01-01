// Conquest: the general in the front rank (R736). He may stay there for as long as he can stand: the officers give the orders
// meanwhile, a turn of the battle to three of his, and what he does shows in the line where he stands as he does it. Somebody
// comes for him who is worth the name, by the enemy's people. He can go up the wall with a storm, and over the side at sea.
// The day is never decided by him alone: he moves the heart of one part of it, and the rest sees when a great man falls.
import { giveOrder, ordersFor, takeTurn, worth as valued, type Acies, type Order } from '../acies';
import { access, BREACH, type Obsidio } from '../obsidio';
import type { Navalia } from '../navalia';
import { midTurn, newOrdo, type Ordo, type RivalKind } from '../ordo';
import { clamp, rand } from '../rng';
import { mayBe, soundOrders } from '../consulta';
import { comeUp, foeOf, RANK } from './proelium';
import { chanceNow } from './rules';
import { clearer, skilled } from './usus';
import { PER } from '../usus';
import { backLine, hourOf } from './tale';
import { duxOut, stiff, unfit, whoStands } from './duxWar';
import { dice, sideOf, type Army, type Conquest, type Fight } from './state';

/** What his hour counts for on a wall or on a deck: no turn passes there while he fights, and at its full worth two of them were thirty points of a siege, and
 *  twenty-four at sea for whoever only shoved (R746). Whoever has only stood there has helped little; what tells is a captain killed, and a line that is broken (R752). */
const AT_WALL = 0.12, RIVAL = 7, BROKE = 12;
/** three of his blows to a turn of the battle; and how long he stands before a second line comes up */
export const EVERY = 3, STANDS = 9;
const chief = (c: Conquest, f: Fight): Army | undefined => whoStands(c, c.armies.find((a) => a.id === f.mine)); // the player's own man goes down, where he rides with them (R740)
/** Who comes for him: an elephant where there are any, or the man that their people send. */
export function rivalOf(c: Conquest, f: Fight, lane: number): RivalKind {
  const look = foeOf(c, f).look, him = c.armies.find((a) => a.id === f.foe), beast = f.kind === 'field' && him?.units.some((u, i) => u.k === 'beasts' && (!f.his || Math.abs((f.his.at[i] ?? 2) - lane) <= 1));
  return beast ? 'elephant' : look === 'romans' ? 'bearer' : look === 'tribes' ? 'champion' : look === 'mailed' && f.kind === 'field' ? 'lancer' : 'captain';
}
/** Where he can go down: into a part of the line that stands; up a wall that is being stormed, or is about to be; onto a deck that is held fast. */
export function canJoin(c: Conquest, f: Fight, at: number): boolean {
  const me = chief(c, f); if (f.o || !me || me.chief.health < 40 || unfit(c, f)) return false;
  if (f.kind === 'field') return !!f.a && !f.a.over && !f.a.busy && !!f.a.mine[at]?.up && !!f.a.foe[at]?.up && (f.downs ?? 0) < 2;
  if ((f.downs ?? 0) >= 2 || !f.x) return false;
  if (f.kind === 'siege') { const o = f.x as Obsidio; return !o.over && !!o.posts[at] && o.posts[at].men > 0 && (o.side === 'out' ? access(o, at) >= 0.6 : o.plan.some((m) => m.at === at && m.act === 'storm')); }
  const n = f.x as Navalia; return !n.over && !!n.locked[at] && n.mine[at].up && n.foe[at].up;
}
/** He goes. */
export function join(c: Conquest, f: Fight, at: number): Ordo | undefined {
  if (!canJoin(c, f, at)) return undefined;
  f.went = chanceNow(c); const s = dice(c), me = chief(c, f)!, l = RANK[sideOf(c, c.me).look] ?? RANK.romans, i = Math.floor(rand(s) * l.length), names = [...l.slice(i), ...l.slice(0, i)];
  const how = f.a ? (f.a.mine[at].nerve - f.a.foe[at].nerve) / 60 : f.kind === 'siege' ? 0 : ((f.x as Navalia).mine[at].men - (f.x as Navalia).foe[at].men) / 60;
  f.downs = (f.downs ?? 0) + 1; f.lane = at; if (f.a) { f.a.busy = true; f.a.lead = -1; f.a.rode++; }
  f.o = newOrdo(s, { clear: clearer(c), sword: (me.chief.general ? 0.6 : 0.54) + skilled(c) * PER.odds, pull: 0.5, lead: 0.5, health: me.chief.health, tide: clamp(how, -1, 1), names, aim: 'break', eyes: true, wall: f.kind === 'siege' && f.attack, of: f.kind === 'field' ? STANDS : 6, rival: { k: rivalOf(c, f, at), on: 2 + Math.floor(rand(s) * 2) }, war: { paid: { foe: 0, mine: 0 }, told: 1, ...(f.kind === 'sea' ? { deck: true as const } : {}), ...(f.kind === 'siege' && (f.x as Obsidio).posts[at].wall <= BREACH ? { open: at === 1 ? 'gate' as const : 'breach' as const } : {}) } });
  return stiff(c, f);
}
/** What he has done since it was last counted goes into the part of the battle where he stands. */
export const worth = (o: Ordo): { foe: number; mine: number } => (o.over === 'dead' ? { foe: o.war?.paid.foe ?? 0, mine: -24 } : { foe: o.line * 5 + o.kills * 3 + (o.took ? 12 : 0) + (o.rival?.down ? 6 : 0) + (o.over === 'broke' ? 6 : 0), mine: clamp(3 + o.line * 4 + (o.standard === 'mine' ? 6 : 0) - (o.left0 ? 4 : 0), -18, 24) });
/** ...as heart and men of the two bodies that stand there: in a war, and in a great battle too */
export function pay(a: Acies, lane: number, foe: number, mine: number): void {
  const t = a.foe[lane], b = a.mine[lane]; t.nerve = clamp(t.nerve - foe * 0.78, 1, 100); t.str = clamp(t.str - Math.max(0, foe) * 0.35, 20, 110); b.nerve = clamp(b.nerve + mine * 0.9, 1, 100);
}
function tell(f: Fight, o: Ordo): void {
  const w = worth(o), foe = w.foe - o.war!.paid.foe, mine = w.mine - o.war!.paid.mine; o.war!.paid = w;
  const fell = !!o.rival?.down && !o.war!.rival; if (fell) o.war!.rival = true;
  if (f.a) {
    pay(f.a, f.lane!, foe, mine);
    if (fell) for (const x of f.a.foe) if (x.up) x.nerve = clamp(x.nerve - 6, 1, 100);
  }
}
/** The one order that the officers give while he fights: a plain and sound one, for somebody else than himself. He cannot ride, and nobody asks him for riders. */
function officers(a: Acies, lane: number, own: readonly Order[]): Order[] {
  const theirs = (x: Order): boolean => (x.lane !== lane || x.act === 'reserve') && x.act !== 'ride' && x.act !== 'scout', l = soundOrders(a, { looks: false, n: 6 }).filter(theirs).slice(0, 1); if (l.length) return l;
  const days = mayBe(a, false, 6).map((plan) => ({ ...a, plan })), value = (q: readonly Order[]): number => days.reduce((n, d) => n + valued(d, q), 0) / days.length;
  let best: Order | undefined, top = value(own) + 1e-9; for (const x of a.mine.flatMap((_b, i) => ordersFor(a, i)).filter(theirs)) { const v = value([...own, x]); if (v > top) { top = v; best = x; } }
  return best ? [best] : [];
}
/** The battle goes on over his head: every third turn of his the officers move the line, and he feels it. True when it did. */
export function amid(c: Conquest, f: Fight): boolean {
  const o = f.o, a = f.a; if (!o?.war || !a || f.lane === undefined || a.over) return false;
  if (o.over && o.over !== 'held' && o.over !== 'broke' || !o.over && o.turn - o.war.told < EVERY || o.over && o.war.told === o.turn) return false;
  const first = o.war.told === 1; tell(f, o); o.war.told = o.turn;
  const lane = f.lane; a.lead = -1; a.busy = false;
  // the officers do the sound thing, as far as they can see it from where they stand, and he sees to his own place
  const own: Order[] = a.mine[lane].up && a.foe[lane].up ? [{ lane, act: o.line > 0 ? 'press' : 'hold' }] : [], orders = officers(a, lane, own);
  takeTurn(dice(c), a, own.reduce((l, x) => giveOrder(a, l, x), orders)); a.busy = true;
  const says = (a.last?.says ?? []).slice(0, first ? 1 : 2); if (first && !a.over) o.says.push('Your officers give the rest of the line its orders'); o.says.push(...says);
  if (!o.over) {
    if (a.over) { o.over = a.over === 'won' ? 'broke' : 'driven'; o.says.push(a.over === 'won' ? 'All along the line they are running' : 'The whole line is going back, and you with it'); } else if (!a.foe[lane].up) { o.over = 'broke'; o.says.push('The men in front of you have run'); } else if (!a.mine[lane].up) { o.over = 'driven'; o.says.push('Your part of the line has gone'); }
  }
  if (!a.over) o.tide = clamp((a.mine[lane].nerve - a.foe[lane].nerve) / 60, -1, 1);
  return true;
}
/** What he did there is kept until the evening: it was his, and the page told only what the bodies had done (R778). */
function keepHand(f: Fight, o: Ordo): void { const h = (f.hand ??= { kills: 0 }); h.kills += o.kills; if (o.rival?.down) h.rival = o.rival.k; if (o.took) h.took = true; if (o.standard === 'mine') h.standard = true; if (o.over === 'broke' && o.line >= 2 /* and not because the whole field ran */) h.broke = true; }
const KINDS: Record<string, string> = { elephant: 'an elephant', bearer: 'a standard bearer', champion: 'their champion', lancer: 'a lancer', captain: 'their captain' };
/** ...in one line of the evening; nothing, where he only stood there. */
export function byHand(f: Fight): string | undefined {
  const h = f.hand; if (!h) return undefined;
  const l = [h.kills > 0 && `${h.kills} ${h.kills === 1 ? 'man' : 'men'}`, h.rival && KINDS[h.rival], h.standard && 'the standard saved', h.broke ? 'their line broken' : h.took && 'a way in'].filter((x): x is string => !!x); return l.length ? l.join(', ') : undefined;
}
/** Another spell of it, when the second line is called and he does not go back with the first. */
export const canStay = (c: Conquest, f: Fight): boolean => { const o = f.o, me = chief(c, f); return !!o?.war && !!o.over && (o.over === 'held' || o.over === 'broke') && !!f.a && !f.a.over && f.lane !== undefined && f.a.mine[f.lane].up && f.a.foe[f.lane].up && !!me && me.chief.health - o.hurt >= 40; };
export function stay(c: Conquest, f: Fight): Ordo | undefined {
  if (!canStay(c, f)) return undefined;
  const o = f.o!, s = dice(c), me = chief(c, f)!, lane = f.lane!; tell(f, o); keepHand(f, o); me.chief.health = Math.max(1, me.chief.health - o.hurt);
  const names = [o.left.name, o.right.name, ...o.names], hurt = [o.left, o.right].filter((m) => m.hp === 1).map((m) => m.name), l = names.filter((n) => !o.gone.includes(n));
  f.o = newOrdo(s, { clear: clearer(c), sword: o.sword, pull: 0.5, lead: 0.5, health: me.chief.health, tide: clamp((f.a!.mine[lane].nerve - f.a!.foe[lane].nerve) / 60, -1, 1), names: l, hurt, aim: 'break', eyes: true, of: STANDS, ...(o.rival?.down ? {} : { rival: { k: rivalOf(c, f, lane), on: 2 } }), war: { paid: { foe: 0, mine: 0 }, told: 1 }, standard: 0.3 });
  return f.o;
}
/** He is out of it: what is left to tell goes into the day, and his wounds are his own. */
/** Whoever got in at a gate and out again has left a hole in the men who hold it: "you are through the gate, and inside", and the chance fell (R774). */
const INSIDE = 0.96;
export function leaveRank(c: Conquest, f: Fight): void {
  const o = f.o; if (!o?.over) return;
  if (!o.war) { comeUp(c, f); return; }
  const me = chief(c, f), lane = f.lane; if (!me || lane === undefined) return;
  /** he comes back in the middle of a turn: his blows count at once, and the time they took costs him one of its orders (R746) */
  const spent = midTurn(o) && o.over !== 'dead'; tell(f, o); keepHand(f, o); const all = o.war.paid; me.chief.health = Math.max(0, me.chief.health - o.hurt); duxOut(c, f, o.hurt);
  if (o.over === 'dead') me.chief.health = 0;
  if (f.a) { const a: Acies = f.a; if (spent && !a.over) a.busy = true; else delete a.busy; a.lead = -1; if (o.over === 'dead') for (const x of a.mine) if (x.up) x.nerve = clamp(x.nerve - 18, 1, 100); } else if (f.kind === 'siege') {
    const x = f.x as Obsidio, p = x.posts[lane], foe = (Math.max(0, all.foe) + (o.took ? 8 : 0)) * AT_WALL, /** he was inside, and came back alive */ inside = x.side === 'out' && o.took && o.over !== 'dead', mine = (inside ? Math.max(0, all.mine) : all.mine) * AT_WALL, /** he broke them, and his men came in behind him */ won = o.over === 'broke' ? BROKE : 0;
    if (x.side === 'out') { p.men = Math.max(4, (p.men - foe * 0.6) * (inside ? INSIDE : 1)); x.in.heart = clamp(x.in.heart - foe * 0.35 - (o.rival?.down ? RIVAL : 0) - won - (inside ? 3 : 0), 1, 100); x.out.heart = clamp(x.out.heart + mine * 0.5 - (o.over === 'dead' ? 25 : 0), 1, 100); } else { x.out.men = Math.max(36, x.out.men - foe * 0.35); x.out.heart = clamp(x.out.heart - foe * 0.4 - (o.rival?.down ? RIVAL : 0) - won, 1, 100); x.in.heart = clamp(x.in.heart + mine * 0.5 - (o.over === 'dead' ? 25 : 0), 1, 100); }
  } else { const x = f.x as Navalia, t = x.foe[lane], b = x.mine[lane]; t.men = Math.max(5, t.men - Math.max(0, all.foe) * 0.45 * AT_WALL - (o.rival?.down ? RIVAL : 0) - (o.over === 'broke' ? BROKE : 0)); b.men = clamp(b.men + all.mine * 0.4 * AT_WALL - (o.over === 'dead' ? 25 : 0), 5, 100); }
  if (o.over === 'broke' || o.line >= 2) c.tally.line++;
  delete f.o; delete f.lane;
  if (o.over !== 'dead') { const now = chanceNow(c); hourOf(f, f.went, now); f.back = { n: f.told?.length ?? 0, line: backLine(all.foe, all.mine, f.went, now) }; } delete f.went;
}
/** The rest is left to the staff while he stands there: his wounds are his own, and the day is rolled at the chance that was shown. */
export function quitRank(c: Conquest, f: Fight): void { const o = f.o, me = chief(c, f); if (!o) return; keepHand(f, o); if (me) { me.chief.health = o.over === 'dead' ? 0 : Math.max(1, me.chief.health - o.hurt); duxOut(c, f, o.hurt); } delete f.o; delete f.lane; delete f.went; if (f.a) { delete f.a.busy; f.a.lead = -1; } }
