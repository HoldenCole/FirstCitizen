// A king's gold in a rival's purse (R422). Kings beyond the frontier sought advocates in the Senate and paid for them:
// Jugurtha's gold went to the houses that would take it (Sallust, Jugurtha 13.5–8, 15.1–2, 28.1–2), Prusias and
// Eumenes kept friends in Rome (Polybius 30.18–19, 31.6), Ptolemy Auletes bought his recognition from Caesar and Pompey
// and borrowed from Rabirius to pay for it (Suetonius, Julius 54.3; Cicero, For Rabirius Postumus 4–6), and
// Brogitarus paid Clodius for the priesthood of Pessinus (Cicero, On the Responses of the Haruspices 28–29; For
// Sestius 56). When a rival house of the player's sits in the Senate, a king's envoys may make its head their advocate,
// and the player can expose the gold, take the king's gifts himself and speak for him too, or let it pass. Republic
// only (200–50 BC): under the emperors the kings courted Caesar. The Numidian court is left to engine/jugurtha.ts in the
// years of its own story.
import type { GameState, Person, Rival } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { chance, clamp, pick } from './rng';
import { age, log, player, shortName } from './util';
import * as fx from './effects';
import { metRome } from '../data/firstContact';
import { headHere, headOf, remember, rivals } from './rivalState';
import { scheduleTrial, trialIs } from './courts';
import { foreignOf, foreignView, powersNow, rulerNow, withholds } from './foreignState';
import { POWER_DEFS, rulerIn } from '../data/powers';

type Ctx = Record<string, string | number>;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const pct = (p: number) => `${Math.round(p * 100)}%`;
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;

/** The years the scene can come (BC negative), its monthly chance once the stage is set, and the months between two. */
export const GOLD_FROM = -200;
export const GOLD_TO = -50;
export const GOLD_CHANCE = 1 / 48;
export const GOLD_GAP = 72;
/** Exposing the gold: an oratory check of this difficulty. */
export const GOLD_DC = 14;
export const GOLD = {
  exposePlan: -25, exposeDig: 2, exposeRegard: -10, failDig: -2, failPlan: 10, failRegard: -5,
  takeRegard: 15, takeRisk: 0.25, takeStrength: 45,
  passPlan: 10,
} as const;
/** The charge a senator who takes a king's money risks: extortion once the Calpurnian court sits (149 BC: data/laws.ts
 *  lex_repetundae); before it, a tribune's charge of embezzlement before the people, as the Petillii charged the Scipios
 *  over King Antiochus' money (Livy 38.50–56). */
export const goldCharge = (s: GameState): 'repetundae' | 'peculatus' => (s.year >= -149 ? 'repetundae' : 'peculatus');
const chargeText = (s: GameState, who: string): string => goldCharge(s) === 'repetundae'
  ? `${who} prosecutes you for taking a king's money (repetundae)`
  : `${who} has a tribune of his friends charge you before the people with embezzling a king's money (peculatus), as the Petillii charged the Scipios over King Antiochus' gold`;
/** What the king's gifts to you are worth: 3,000 to 6,000 denarii by the court's might. */
export const goldGift = (s: GameState, id: string): number => 1000 * Math.round(2 + (foreignView(s, id)?.might ?? 50) / 25);

/** What the king wants from the Senate. */
const SUITS = [
  'the Senate\'s word that his brother has no claim to the throne',
  'a strip of border country his neighbour took from his father, and the Senate\'s leave to take it back',
  'a delay on the money he owes to Roman bankers',
  'the title of friend and ally of the Roman people, and a bronze tablet on the Capitol to say so',
  'a decree that his neighbour\'s envoys be sent home unheard',
];

const pidOf = (c: Ctx) => String(c.pid);
const rivalOf = (s: GameState, c: Ctx): Rival | undefined => (s.rivals ?? []).find((r) => r.famId === String(c.fam));
const headIn = (s: GameState, c: Ctx): Person | undefined => { const r = rivalOf(s, c); return r ? headHere(s, r.famId, (p) => p.senator) ?? headOf(s, s.families[r.famId]) : undefined; };
const rivalName = (s: GameState, c: Ctx) => { const h = headIn(s, c); return h ? shortName(h) : 'your rival'; };
const kingOf = (s: GameState, id: string): string => {
  const d = POWER_DEFS[id];
  const r = rulerNow(s, id);
  if (!d) return 'a king';
  return r ? `${r} of ${d.name}` : `the ${d.title} of ${d.name}`;
};
const suitOf = (c: Ctx) => SUITS[Number(c.suit) % SUITS.length];
const planNow = (s: GameState, c: Ctx) => Math.round(rivalOf(s, c)?.progress ?? 0);
const planAfter = (s: GameState, c: Ctx, d: number) => clamp(planNow(s, c) + d, 0, 100);
const youNow = (s: GameState, c: Ctx) => foreignView(s, pidOf(c))?.you ?? 0;
const youAfter = (s: GameState, c: Ctx, d: number) => clamp(youNow(s, c) + d, -100, 100);
const odds = (s: GameState) => fx.checkChance(s, 'oratory', GOLD_DC);

/** A senator in Rome, of age, free to speak in the House. */
function inHouse(s: GameState): boolean {
  const pc = player(s);
  return !!pc?.alive && !!pc.senator && !pc.exiled && s.player.inRome && !s.player.command && age(s, pc) >= 25;
}
/** The courts that send envoys with gold: kingdoms with a ruler that Rome has met (data/firstContact.ts), at peace with
 *  Rome, and not Numidia in the years engine/jugurtha.ts tells. The King of Kings asks no senator for the Senate's leave:
 *  Parthia first dealt with a Roman on the Euphrates about 96 BC (Plutarch, Sulla 5.4), and never as a suppliant. */
export function courts(s: GameState): string[] {
  return powersNow(s)
    .filter((d) => d.kind === 'kingdom' && !!rulerNow(s, d.id) && !rulerIn(d, s.year, s.month)?.queen && // the suits are a king's
       metRome(s, d.id) && !withholds(s, d.id))
    .filter((d) => !(d.id === 'numidia' && s.year >= -120 && s.year <= -104))
    .map((d) => d.id);
}
/** Rival houses whose head sits in the Senate. */
const sitting = (s: GameState): Rival[] => rivals(s).filter((r) => !!headHere(s, r.famId, (p) => p.senator));

const OPEN: Opening[] = [
  { text: (s, c) => `Envoys of ${kingOf(s, pidOf(c))} have been seen at the door of ${rivalName(s, c)} at dawn, three mornings running, and now he speaks for the king's suit in the House as if it were his own: ${suitOf(c)}. Everyone knows how envoys pay an advocate. Few say so.` },
  { text: (s, c) => `Your freedman has it from a slave in the house of ${rivalName(s, c)}: a chest came in last night with the envoys of ${kingOf(s, pidOf(c))}, and it took four men to carry it. This morning ${rivalName(s, c)} moved in the House that the king be granted ${suitOf(c)}.` },
  { text: (s, c) => `${rivalName(s, c)} rises in the House to praise the virtues of ${kingOf(s, pidOf(c))}, his old friendship with Rome and the justice of his suit: ${suitOf(c)}. He is eloquent. He is also, all Rome knows, the man whose house dined with the king's envoys every night this month.` },
];

/** Wire into turn.ts after rivalsMonthly: once in a while, a king's envoys make a rival's head their advocate. */
export function regisAurumMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || s.year < GOLD_FROM || s.year > GOLD_TO || !inHouse(s)) return;
  const m = s.stats.monthsPlayed;
  if (m - (s.flags.regAurumAt ?? -1e6) < GOLD_GAP) return;
  const rs = sitting(s);
  const cs = courts(s);
  if (!rs.length || !cs.length || !chance(s, GOLD_CHANCE)) return;
  const r = pick(s, rs);
  const c: Ctx = { fam: r.famId, pid: pick(s, cs), suit: pick(s, SUITS.map((_x, i) => i)) };
  c.o = rollOpening(s, 'regis_aurum', OPEN, c);
  s.flags.regAurumAt = m;
  s.pending.push({ eventId: 'regis_aurum', ctx: c });
}

/** Move the rival's plan and say so (nothing when it cannot move: a plan at 0 falls no further). */
function movePlan(s: GameState, c: Ctx, d: number): string {
  const r = rivalOf(s, c);
  if (!r) return '';
  const p0 = Math.round(r.progress);
  r.progress = clamp(r.progress + d, 0, 100);
  const moved = Math.round(r.progress) - p0;
  return moved ? `his plan ${sg(moved)} (now ${Math.round(r.progress)}/100)` : '';
}
/** For a hint: the plan's fall when the gold is exposed, or nothing when it stands at 0 already. */
const planHint = (s: GameState, c: Ctx, d: number): string => (planAfter(s, c, d) !== planNow(s, c) ? `his plan ${sg(d)} (${planNow(s, c)} → ${planAfter(s, c, d)}), ` : '');
/** Move the court's regard for you and say so. */
function moveRegard(s: GameState, c: Ctx, d: number): string {
  const f = foreignOf(s, pidOf(c));
  const y0 = f.you ?? 0;
  f.you = clamp(y0 + d, -100, 100);
  return `the court's regard for you ${sg(f.you - y0)} (now ${num(f.you)})`;
}

const EV: Record<string, EventDef> = {
  regis_aurum: {
    id: 'regis_aurum', image: '👑', title: () => 'A King\'s Gold in a Rival\'s Purse',
    valid: (s, c) => inHouse(s) && !!headIn(s, c) && courts(s).includes(pidOf(c)),
    text: (s, c) => `${openingText(OPEN, s, c)} ${!rivalOf(s, c) ? 'His house is set against you' : planNow(s, c) > 0 ? `His house has a plan against you, ${planNow(s, c) < 34 ? 'and has only begun on it' : planNow(s, c) < 67 ? 'and is about half way with it' : 'and it is nearly ready'} (${planNow(s, c)}%)` : 'His house has no plan against you yet, and the king\'s friends could give it one'}; the court's regard for you stands at ${num(youNow(s, c))}.`,
    options: [
      { label: 'Expose the king\'s gold in the House.',
        hint: (s, c) => `Oratory check ${pct(odds(s))}: ${planHint(s, c, GOLD.exposePlan)}dignitas ${sg(GOLD.exposeDig)}, and the court's regard for you ${sg(GOLD.exposeRegard)} (${num(youNow(s, c))} → ${num(youAfter(s, c, GOLD.exposeRegard))}); if not, dignitas ${sg(GOLD.failDig)}, his plan ${sg(GOLD.failPlan)} (${planNow(s, c)} → ${planAfter(s, c, GOLD.failPlan)}) and the court's regard ${sg(GOLD.failRegard)}`,
        effect: (s, c) => {
          const name = rivalName(s, c);
          const r = rivalOf(s, c);
          if (fx.roll(s, odds(s))) {
            if (r) remember(s, r.famId, 'you exposed the king\'s gold in his house', 'insult');
            log(s, `You exposed the gold of ${kingOf(s, pidOf(c))} in the house of ${name}.`, 'event');
            return fx.join(`You name the night, the chest and the four men who carried it. ${name} goes red, then white, and the House sends the envoys home without an answer`, movePlan(s, c, GOLD.exposePlan), fx.dignitas(s, GOLD.exposeDig), moveRegard(s, c, GOLD.exposeRegard));
          }
          return fx.join(`You make the charge, but you have no witness who will stand up, and ${name} asks the House whether a man should be slandered for defending a friend of Rome. The benches laugh, and not at him`, fx.dignitas(s, GOLD.failDig), movePlan(s, c, GOLD.failPlan), moveRegard(s, c, GOLD.failRegard));
        } },
      { label: 'Take the king\'s gifts too, and speak for his suit.',
        hint: (s, c) => `+${den(goldGift(s, pidOf(c)))} from the envoys; the court's regard for you ${sg(GOLD.takeRegard)} (${num(youNow(s, c))} → ${num(youAfter(s, c, GOLD.takeRegard))}); a ${pct(GOLD.takeRisk)} chance that ${chargeText(s, rivalName(s, c))}, and the trial ${trialIs(s)}`,
        blocked: (s) => (s.player.trial ? 'A case against you waits in the courts already: you cannot afford a second.' : null),
        effect: (s, c) => {
          const g = goldGift(s, pidOf(c));
          const head = headIn(s, c);
          const out = fx.join(`The envoys come to your house after dark, and leave lighter. In the House you speak for the king's suit with a warmth that surprises your friends`, fx.money(s, g), moveRegard(s, c, GOLD.takeRegard));
          if (head && !s.player.trial && chance(s, GOLD.takeRisk)) {
            scheduleTrial(s, { charge: goldCharge(s), prosecutorId: head.id, defendantId: s.playerId, playerRole: 'defendant', strength: GOLD.takeStrength });
            return fx.join(out, goldCharge(s) === 'repetundae'
              ? `${shortName(head)} has heard where the envoys went after his door, and lays a charge of taking a king's money against you. The trial ${trialIs(s)}`
              : `${shortName(head)} has heard where the envoys went after his door, and a tribune of his friends summons you before the people to account for a king's money. The trial ${trialIs(s)}`);
          }
          return fx.join(out, 'No one says anything aloud');
        } },
      { label: 'Let it pass.',
        hint: (s, c) => `His plan ${sg(GOLD.passPlan)} (${planNow(s, c)} → ${planAfter(s, c, GOLD.passPlan)}): the king's gold buys him friends`,
        effect: (s, c) => fx.join(`You say nothing. The king's suit passes, and ${rivalName(s, c)} has friends in the House he did not have before`, movePlan(s, c, GOLD.passPlan)) },
    ],
  },
};
Object.assign(EVENTS, EV);
