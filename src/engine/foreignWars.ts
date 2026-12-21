// Wars between the powers beyond the frontier, which are not Rome's (the old quarrels are in data/rivalries.ts).
// Each January every such war is fought for a year and may end in a peace, and each quiet quarrel may flare.
// Rome is no party to them, but a friend of the Roman people who is losing begs the Senate's help: a senator in
// Rome hears the envoys (scene fw_plea) and can move that Rome order the invader out; otherwise the Senate, or
// Caesar from AD 14, answers without him. Might won and lost here is pulled back towards history's curve by the
// year's drift (engine/foreign.ts), so a war changes a power for some years, not for ever. After a peace the two powers
// rest: neither that quarrel nor any other between them flares again for REST_YEARS years, unless a dated steer of
// history (data/rivalries.ts) falls in the year. Kin and sworn allies (data/alliances.ts, engine/foreignBonds.ts) do not
// fall out while their bond holds, and one may come into the other's war when it is losing. Every line of these wars is
// world news (log kind 'world'), not Rome's.
import type { ForeignWar, GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, footingIn, powerExists, rulerIn } from '../data/powers';
import { RIVALRIES, type RivalryDef } from '../data/rivalries';
import { atWarWithRome, foreignOf, foreignView, rulerNow } from './foreignState';
import { allyMight, allyNote, bonded, clearAllies, fighting, foreignBondsMonthly, joinWar, recallAllies } from './foreignBonds';
import { fidesRegumMonthly } from './fidesRegum';
import { ruleScale } from './rules';
import { chance, clamp } from './rng';
import { log, player, yearLabel, yearsBetween } from './util';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** a possessive: "Persia's", "the Nabataeans'" (a name ending in s takes the apostrophe alone) */
export const poss = (n: string): string => (n.endsWith('s') ? `${n}'` : `${n}'s`);

/** wars between powers at one time, at most */
export const MAX_WARS = 3;
/** the most years such a war lasts */
export const MAX_YEARS = 4;
/** might lost by the side that loses a year's fighting, and by the side that wins it */
export const LOSS = 7;
export const COST = 2;
/** a peace with a winner: the winner's might rises by this, the loser's falls by it */
export const SPOILS = 4;
/** after a peace (or a withdrawal Rome orders) the same two powers rest this many years before any quarrel between them flares again */
export const REST_YEARS = 5;
/** the envoys come in some month of the year after the plea is made (certain by November) */
export const PLEA_CHANCE = 0.3;
/** without you, the Senate (or Caesar) sends envoys this often */
export const NPC_SENDS = 0.5;
/** your motion to order the invader out: obeyed, or refused with an insult */
export const ORDER = { allyAtt: 15, allyRegard: 15, foeAtt: -10, foeRegard: -10, dignitas: 3, failAllyRegard: 5, failFoeAtt: -15, failDignitas: -2 };
/** you speak against meddling in the quarrels of kings */
export const REFUSE = { allyAtt: -10, allyRegard: -15, foeRegard: 10 };

const RIV: Record<string, RivalryDef> = Object.fromEntries(RIVALRIES.map((r) => [r.id, r]));
const def = (id: string) => POWER_DEFS[id];
const stands = (s: GameState, id: string) => !!def(id) && powerExists(def(id), s.year) && !s.foreign?.[id]?.gone;
const might = (s: GameState, id: string) => foreignView(s, id)?.might ?? 0;
const other = (w: ForeignWar, id: string) => (w.by === id ? w.on : w.by);
const name = (id: string) => def(id)?.name ?? id;
const people = (id: string) => def(id)?.people ?? id;

/** "Mithridates VI of Pontus", or the people when no one rules them alone ("the Germans") */
export function who(s: GameState, id: string): string {
  const r = rulerNow(s, id);
  return r ? `${r} of ${name(id)}` : people(id);
}
/** "Mithridates VI of Pontus has" / "the Germans have" */
const whoHas = (s: GameState, id: string) => (rulerNow(s, id) ? `${who(s, id)} has` : `${people(id)} have`);
/** a ruler, or a people who act together: "he obeys" / "they obey" */
const he = (s: GameState, id: string) => (rulerNow(s, id) ? 'he' : 'they');
const verb = (s: GameState, id: string, one: string, many: string) => (rulerNow(s, id) ? one : many);
/** "their king" / "their queen" */
const theirRuler = (s: GameState, id: string) => { const r = rulerIn(def(id), s.year); return `their ${r?.queen ? 'queen' : r?.title ?? def(id).title}`; };

/** The wars a power is fighting with its neighbours now. */
export function warsOf(s: GameState, id: string): ForeignWar[] {
  return (s.foreignWars ?? []).filter((w) => w.by === id || w.on === id);
}

/** The side that is losing (none while the score is even). */
export function loserOf(w: ForeignWar): string | undefined {
  return w.score < 0 ? w.by : w.score > 0 ? w.on : undefined;
}

/** For the World tab: a war seen from one side ("At war with Bithynia since 90 BC, over …; Pontus marched first; the Pontic armies have the better of it"). */
export function foreignWarLine(s: GameState, w: ForeignWar, id: string): string {
  const r = RIV[w.id];
  const first = w.by === id ? 'they marched first' : `${people(w.by)} marched first`;
  const lead = w.score === 0 ? 'neither side has the better of it yet' : `${people(w.score > 0 ? w.by : w.on)} have the better of it`;
  return `At war with ${name(other(w, id))} since ${yearLabel(w.started)}, over ${r?.over ?? 'old quarrels'}: ${first}, and ${lead}${allyNote(s, w)}.`;
}

/** For the map: such a war in one line ("Pontus marched on Bithynia in 90 BC, over …; the men of Pontus have the better of it."),
 *  with a partner who fights beside a side when the state is given (", with the Armenians beside them"; engine/foreignBonds.ts). */
export function foreignWarSummary(w: ForeignWar, s?: GameState): string {
  const r = RIV[w.id];
  const lead = w.score === 0 ? 'neither side has the better of it yet' : `${people(w.score > 0 ? w.by : w.on)} have the better of it`;
  return `${cap(name(w.by))} marched on ${name(w.on)} in ${yearLabel(w.started)}, over ${r?.over ?? 'old quarrels'}; ${lead}${s ? allyNote(s, w) : ''}.`;
}

/** The chance the side that marched first wins a year's fighting, from the two powers' might, each with the share of
 *  might a partner fighting beside it adds (engine/foreignBonds.ts). */
export function yearOdds(s: GameState, w: ForeignWar): number {
  return clamp(0.5 + (might(s, w.by) + allyMight(s, w, w.by) - might(s, w.on) - allyMight(s, w, w.on)) / 120, 0.15, 0.85);
}

/** The chance an invader obeys Rome's order to withdraw: Rome's arms against his own, and how he stands to Rome. */
export function orderOdds(s: GameState, foe: string): number {
  const f = foreignView(s, foe);
  if (!f) return 0;
  return clamp(0.5 + (s.world.militaryStrength - 55) / 100 + (50 - f.might) / 100 + f.attitude / 200, 0.1, 0.85);
}

/** a friend of Rome who may beg its help: Rome's ally, client or friend, and well disposed */
function friendOfRome(s: GameState, id: string): boolean {
  const st = footingIn(def(id), s.year);
  return (st === 'ally' || st === 'client' || st === 'friend') && (foreignView(s, id)?.attitude ?? 0) >= 20;
}
/** a power Rome will not be asked to order about: its own ally or client */
function boundToRome(s: GameState, id: string): boolean {
  const st = footingIn(def(id), s.year);
  return st === 'ally' || st === 'client';
}

function regard(s: GameState, id: string, d: number): string {
  const f = foreignOf(s, id);
  f.you = clamp((f.you ?? 0) + d, -100, 100);
  return `${poss(name(id))} court's regard for you ${sg(d)}`;
}
function attitude(s: GameState, id: string, d: number): string {
  const f = foreignOf(s, id);
  f.attitude = clamp(f.attitude + d, -100, 100);
  return `${poss(name(id))} attitude to Rome ${sg(d)}`;
}
function hurt(s: GameState, id: string, d: number): void {
  const f = foreignOf(s, id);
  f.might = clamp(f.might - d, 0, 100);
}

function endWar(s: GameState, w: ForeignWar): void {
  s.foreignWars = (s.foreignWars ?? []).filter((x) => x !== w);
  clearAllies(s, w);
}

/** the flag that keeps the year a quarrel's war ended in a peace */
export const restKey = (id: string): string => `fwRest_${id}`;
/** A war ends in a peace (or a withdrawal Rome orders): its two powers rest from each other (see `resting`). */
function endInPeace(s: GameState, w: ForeignWar): void {
  endWar(s, w);
  s.flags[restKey(w.id)] = s.year;
}
const peaceWithin = (s: GameState, id: string): boolean => {
  const y = s.flags[restKey(id)];
  return y !== undefined && y <= s.year && yearsBetween(y, s.year) < REST_YEARS;
};
/** A quarrel's two powers (in either order) made peace over it, or over another quarrel between them, less than
 *  REST_YEARS ago: it does not flare, unless history steers a year of its battles to this one (data/rivalries.ts). */
export function resting(s: GameState, r: RivalryDef): boolean {
  if (r.steer?.some((x) => x.from <= s.year && s.year <= x.to)) return false;
  return RIVALRIES.some((q) => ((q.a === r.a && q.b === r.b) || (q.a === r.b && q.b === r.a)) && peaceWithin(s, q.id));
}

/** The side history gives a year's battles in this quarrel (data/rivalries.ts): a dated `steer`, or in the quarrel's
 *  last year its sourced `victor`. Undefined: the year is fought on might alone. */
export function historysSide(r: RivalryDef | undefined, year: number): string | undefined {
  if (!r) return undefined;
  const st = r.steer?.find((x) => x.from <= year && year <= x.to)?.side;
  return st ?? (year >= r.to ? r.victor : undefined);
}

/** A peace: to history's victor when the quarrel has one and its span is over, else to the side that leads. */
function makePeace(s: GameState, w: ForeignWar, victor?: string): void {
  endInPeace(s, w);
  const r = RIV[w.id];
  const win = victor === w.by || victor === w.on ? victor : w.score > 0 ? w.by : w.score < 0 ? w.on : undefined;
  if (!win) {
    log(s, `${cap(people(w.by))} and ${people(w.on)} make peace where they began, both the poorer for the war.`, 'world');
    return;
  }
  const lose = other(w, win);
  hurt(s, win, -SPOILS);
  hurt(s, lose, SPOILS);
  log(s, win === w.by
    ? `${cap(people(lose))} buy peace from ${who(s, win)}: the war over ${r.over} ends in ${poss(name(win))} favour.`
    : `${cap(people(win))} drive the invaders out, and ${people(lose)} sue for peace: the war over ${r.over} ends in ${poss(name(win))} favour.`, 'world');
}

/** a year's fighting in one war, and perhaps its peace: a year history gives to one side goes to it (the same lines
 *  tell it), and in the quarrel's last year the war ends, in its sourced victor's favour if it has one */
function fightYear(s: GameState, w: ForeignWar): void {
  const r = RIV[w.id];
  const fixed = historysSide(r, s.year);
  const won = fixed === w.by || fixed === w.on ? fixed === w.by : chance(s, yearOdds(s, w));
  const win = won ? w.by : w.on;
  const lose = other(w, win);
  w.score += won ? 1 : -1;
  hurt(s, lose, LOSS);
  hurt(s, win, COST);
  if (s.year >= r.to) { makePeace(s, w, r.victor); return; }
  const years = yearsBetween(w.started, s.year);
  if (years >= MAX_YEARS || might(s, lose) < 15 || chance(s, 0.3 + 0.15 * Math.abs(w.score))) { makePeace(s, w); return; }
  const line = [
    `The war over ${r.over} goes on: this year ${people(win)} have the better of it.`,
    `From the war between ${name(w.by)} and ${name(w.on)}: a hard year, and it ends with ${people(win)} ahead.`,
    `Another year of war between ${people(w.by)} and ${people(w.on)}, and this one goes to ${people(win)}.`,
  ][Math.abs(s.year) % 3];
  log(s, line, 'world');
  // a friend of the Roman people who is losing to a power Rome is not bound to begs the Senate's help, once a war
  const loser = loserOf(w);
  if (!w.plea && loser && friendOfRome(s, loser) && !boundToRome(s, other(w, loser))) w.plea = 'due';
}

/** quarrels that flare into war this year */
function flare(s: GameState): void {
  const wars = (s.foreignWars ??= []);
  for (const r of RIVALRIES) {
    if (wars.length >= MAX_WARS) return;
    // a war that flared in the quarrel's last year would first be fought after its span is over
    if (s.year < r.from || s.year >= r.to || !stands(s, r.a) || !stands(s, r.b)) continue;
    // a power already at war with a neighbour (or fighting beside one) does not open a second war, nor one at war with Rome
    if (fighting(s, r.a) || fighting(s, r.b) || atWarWithRome(s, r.a) || atWarWithRome(s, r.b)) continue;
    // kin and sworn allies do not fall out while their bond holds (engine/foreignBonds.ts)
    if (bonded(s, r.a, r.b)) continue;
    // two powers that have just made peace rest from each other, unless history dates a year of this quarrel's battles now
    if (resting(s, r)) continue;
    if (!chance(s, r.chance * ruleScale(s, 'frontiers'))) continue;
    // the side history names marches first; otherwise the stronger usually does
    const ma = might(s, r.a), mb = might(s, r.b);
    const by = r.attacker === r.a || r.attacker === r.b ? r.attacker : chance(s, ma >= mb ? 0.7 : 0.3) ? r.a : r.b;
    const on = by === r.a ? r.b : r.a;
    wars.push({ id: r.id, by, on, started: s.year, score: 0 });
    const line = [
      `War beyond the frontier: ${whoHas(s, by)} marched on ${name(on)}, over ${r.over}.`,
      `${cap(people(by))} have crossed into ${name(on)}: the old quarrel over ${r.over} is open again.`,
      `Traders bring word that ${who(s, by)} is at war with ${who(s, on)}, over ${r.over}.`,
    ][(Math.abs(s.year) + wars.length) % 3];
    log(s, rulerNow(s, by) || !line.includes(' is at war') ? line : `Traders bring word that ${people(by)} are at war with ${who(s, on)}, over ${r.over}.`, 'world');
  }
}

/** Rome's war comes first (Round 427): a power at war with Rome gives up its war with a neighbour the next January, as
 *  Mithridates fought his neighbours while at peace with Rome but not in the middle of Lucullus' war (Appian, Mithridatic
 *  Wars 10–17, 68–69). The war ends where it stands, with no spoils, and the two powers rest from each other as after
 *  any peace (REST_YEARS). Returns true when the war has ended. */
export function romeFirst(s: GameState, w: ForeignWar): boolean {
  const side = atWarWithRome(s, w.by) ? w.by : atWarWithRome(s, w.on) ? w.on : undefined;
  if (!side) return false;
  endInPeace(s, w);
  log(s, `${cap(who(s, side))}, at war with Rome, ${verb(s, side, 'makes', 'make')} peace with ${people(other(w, side))} to face the legions: the war over ${RIV[w.id]?.over ?? 'old quarrels'} ends where it stands.`, 'world');
  return true;
}

/** January: each war is fought for a year (a war whose side has fallen simply ends, one whose quarrel's span is
 *  already over makes its peace unfought, and one whose side is at war with Rome is given up: romeFirst), then quiet
 *  quarrels may flare. */
function yearOfWars(s: GameState): void {
  for (const w of [...(s.foreignWars ?? [])]) {
    const r = RIV[w.id];
    if (!r || !stands(s, w.by) || !stands(s, w.on)) { endWar(s, w); continue; }
    if (s.year > r.to) { makePeace(s, w, r.victor); continue; }
    if (romeFirst(s, w)) continue;
    recallAllies(s, w); // a partner beside a side goes home if Rome is at war with it (engine/foreignBonds.ts)
    joinWar(s, w); // a partner of the losing side may come in beside it (engine/foreignBonds.ts)
    fightYear(s, w);
  }
  flare(s);
}

/** The Senate (or Caesar) answers a plea without you. */
function npcAnswer(s: GameState, w: ForeignWar, ally: string, foe: string): void {
  const senate = s.year < 14;
  const asks = senate ? `Envoys of ${who(s, ally)} beg the Senate's help against ${who(s, foe)}.` : `Envoys of ${who(s, ally)} come to Caesar for help against ${who(s, foe)}.`;
  if (!chance(s, NPC_SENDS)) {
    log(s, `${asks} ${senate ? 'The Senate thanks them and does nothing.' : 'Caesar hears them and does nothing.'}`, 'politics');
    return;
  }
  if (chance(s, orderOdds(s, foe))) {
    endInPeace(s, w);
    foreignOf(s, ally).attitude = clamp(foreignOf(s, ally).attitude + ORDER.allyAtt, -100, 100);
    log(s, `${asks} ${senate ? `Three envoys go to order ${who(s, foe)} out of ${name(ally)}` : `Caesar writes to ${who(s, foe)}`}, and ${he(s, foe)} ${verb(s, foe, 'obeys', 'obey')}: the war is over.`, 'politics');
  } else {
    foreignOf(s, foe).attitude = clamp(foreignOf(s, foe).attitude + ORDER.failFoeAtt, -100, 100);
    log(s, `${asks} ${senate ? `Three envoys go to order ${who(s, foe)} out of ${name(ally)}, and ${he(s, foe)} ${verb(s, foe, 'sends', 'send')} them home with an insult` : `Caesar writes to ${who(s, foe)}, and has no answer`}. ${cap(people(ally))} fight on alone.`, 'politics');
  }
}

/** a plea that is due: the envoys come to Rome some month of the year */
function hearPlea(s: GameState, w: ForeignWar): void {
  const ally = loserOf(w);
  if (!ally) { w.plea = undefined; return; } // the war has turned: they no longer need Rome
  const foe = other(w, ally);
  if (s.month < 10 && !chance(s, PLEA_CHANCE)) return;
  w.plea = 'heard';
  const pc = player(s);
  if (s.year < 14 && pc.senator && s.player.inRome && !pc.exiled && !s.pending.some((p) => p.eventId === 'fw_plea')) {
    const o = ((s.flags.fwPleaOpen ?? -1) + 1) % OPENINGS.length;
    s.flags.fwPleaOpen = o;
    s.pending.push({ eventId: 'fw_plea', ctx: { war: w.id, ally, foe, o } });
    return;
  }
  npcAnswer(s, w, ally, foe);
}

export function foreignWarsMonthly(s: GameState): void {
  if (s.gameOver) return;
  fidesRegumMonthly(s); // kings caught between Rome and its enemy choose, before their bonds and wars (engine/fidesRegum.ts)
  foreignBondsMonthly(s); // kin and allies beyond the frontier, before January's wars (engine/foreignBonds.ts)
  if (s.month === 0 && s.flags.fwYear !== s.year) { s.flags.fwYear = s.year; yearOfWars(s); }
  for (const w of [...(s.foreignWars ?? [])]) if (w.plea === 'due') hearPlea(s, w);
}

// —— the plea, heard in the Curia ——
type C = Record<string, string | number>;
const W = (s: GameState, c: C) => (s.foreignWars ?? []).find((w) => w.id === String(c.war));
const A = (c: C) => String(c.ally);
const F = (c: C) => String(c.foe);
const over = (c: C) => RIV[String(c.war)]?.over ?? 'old quarrels';

const OPENINGS = [
  (s: GameState, c: C) => `Envoys of ${who(s, A(c))} stand in the Curia in mourning clothes. ${cap(whoHas(s, F(c)))} marched on their country over ${over(c)}, and the year's battles have gone against them. ${cap(theirRuler(s, A(c)))}, they remind the Fathers, is a friend of the Roman people: will Rome order the invader out?`,
  (s: GameState, c: C) => `The consul brings envoys of ${name(A(c))} before the House. They lay ${theirRuler(s, A(c))}'s letter on the floor of the Curia and read it out: ${people(F(c))} have taken the towns, the treasury is empty, and there is no friend left in the world but the Roman people.`,
  (s: GameState, c: C) => `Old men with olive branches, the envoys of ${who(s, A(c))}, wait at the door of the Curia. ${cap(people(F(c)))} are in their country, fighting over ${over(c)}, and ${theirRuler(s, A(c))} asks the Senate to send envoys and order the invader home.`,
];

const plea: EventDef = {
  id: 'fw_plea', image: '🏛',
  title: (_s, c) => `Envoys from ${name(A(c))}`,
  valid: (s, c) => !!W(s, c) && stands(s, A(c)) && stands(s, F(c)),
  text: (s, c) => {
    const ties: string[] = [];
    const friend = s.foreign?.[A(c)]?.friend;
    if (friend) ties.push(`A letter from ${friend}, your guest-friend at their court, reached you a week ago: he begs you to speak for them.`);
    if ((s.foreign?.[F(c)]?.you ?? 0) >= 40) ties.push(`${cap(who(s, F(c)))} ${verb(s, F(c), 'counts you a friend: a man of his', 'count you a friend: a man of theirs')} called at your house last night, and left a gift.`);
    return [OPENINGS[Math.abs(Number(c.o) || 0) % OPENINGS.length](s, c), ...ties].join('\n\n');
  },
  options: [
    {
      label: 'Move that envoys go and order the invader out.',
      labelFn: (s, c) => `Move that envoys go and order ${who(s, F(c))} out of ${name(A(c))}.`,
      hint: (s, c) => `${pct(orderOdds(s, F(c)))} that ${he(s, F(c))} ${verb(s, F(c), 'obeys', 'obey')} (Rome's arms against ${verb(s, F(c), 'his', 'theirs')}, and how ${he(s, F(c))} ${verb(s, F(c), 'stands', 'stand')} to Rome): the war ends; ${poss(name(A(c)))} attitude to Rome ${sg(ORDER.allyAtt)} and its court's regard for you ${sg(ORDER.allyRegard)}; ${poss(name(F(c)))} attitude ${sg(ORDER.foeAtt)} and its regard for you ${sg(ORDER.foeRegard)}; Dignitas ${sg(ORDER.dignitas)}. Otherwise ${he(s, F(c))} ${verb(s, F(c), 'sends', 'send')} the envoys home with an insult: ${poss(name(F(c)))} attitude ${sg(ORDER.failFoeAtt)} and its regard for you ${sg(ORDER.foeRegard)}; ${poss(name(A(c)))} regard for you ${sg(ORDER.failAllyRegard)}; Dignitas ${sg(ORDER.failDignitas)}.`,
      effect: (s, c) => {
        const w = W(s, c);
        if (!w) return 'The war is already over.';
        if (fx.roll(s, orderOdds(s, F(c)))) {
          endInPeace(s, w);
          return fx.join(`The House votes your motion. Three envoys go out with the Senate's decree, and ${who(s, F(c))} ${verb(s, F(c), 'reads it and goes', 'read it and go')} home: the war is over, and ${name(A(c))} owes it to you.`,
            attitude(s, A(c), ORDER.allyAtt), regard(s, A(c), ORDER.allyRegard), attitude(s, F(c), ORDER.foeAtt), regard(s, F(c), ORDER.foeRegard), fx.dignitas(s, ORDER.dignitas));
        }
        return fx.join(`The House votes your motion, and the envoys go. ${cap(who(s, F(c)))} ${verb(s, F(c), 'keeps them waiting a month, then sends', 'keep them waiting a month, then send')} them home with an insult for the Senate and a word for the man who moved the decree. The war goes on.`,
          attitude(s, F(c), ORDER.failFoeAtt), regard(s, F(c), ORDER.foeRegard), regard(s, A(c), ORDER.failAllyRegard), fx.dignitas(s, ORDER.failDignitas));
      },
    },
    {
      label: 'Speak against meddling in the quarrels of kings.',
      hint: (_s, c) => `The Senate does nothing and the war goes on: ${poss(name(A(c)))} attitude to Rome ${sg(REFUSE.allyAtt)} and its court's regard for you ${sg(REFUSE.allyRegard)}; ${poss(name(F(c)))} regard for you ${sg(REFUSE.foeRegard)}.`,
      effect: (s, c) => fx.join(`Rome has wars enough of its own, you tell the House, without taking up every king's quarrel. The envoys leave the Curia in silence.`,
        attitude(s, A(c), REFUSE.allyAtt), regard(s, A(c), REFUSE.allyRegard), regard(s, F(c), REFUSE.foeRegard)),
    },
    {
      label: 'Keep silent.',
      hint: (s, c) => `The Senate decides without you: ${pct(NPC_SENDS)} that it sends envoys, who are obeyed ${pct(orderOdds(s, F(c)))} of the time. Nothing changes for you.`,
      effect: (s, c) => {
        const w = W(s, c);
        if (!w) return 'The war is already over.';
        npcAnswer(s, w, A(c), F(c));
        return 'You say nothing. The House decides without you: the outcome is in the log.';
      },
    },
  ],
};

Object.assign(EVENTS, { fw_plea: plea });
