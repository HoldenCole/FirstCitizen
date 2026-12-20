// The king next door. A governor was Rome's man on the frontier, and the client kings beside his province looked to him
// when their own courts turned on them: in 51 BC the Senate charged Cicero, governor of Cilicia, with the safety of young
// Ariobarzanes III of Cappadocia; Cicero found the plot against him, offered him troops, and the king's enemies fled
// without a blow (Cicero, Letters to Friends 15.2.4–8). Romans also lent such kings money at ruinous interest and sent
// soldiers to collect it: the same king owed Pompey thirty-three talents a month (Letters to Atticus 6.1.3).
// Once a command, a governor who sits in a province beside a client or allied kingdom may get the king's plea.
// To march to him is no free gift. The law of treason and the law of extortion forbade a governor to leave his
// province, lead out his army or enter a kingdom without the order of the people or the Senate (Cicero, Against Piso
// 50); Gabinius, who marched into Egypt to restore Ptolemy, was tried for it when he came home (Dio 39.55–63), and Piso
// for going back into Syria with soldiers (Tacitus, Annals 3.12–18). A march that comes in time may still bring a
// charge of treason when the command ends (the odds are in the hint; engine/courts.ts tries it), and one that comes
// too late costs men and name.
import type { ForeignPower, GameState, Person } from './types';
import { EVENTS, rollOpening, type EventDef, type Opening } from './events';
import { POWER_DEFS, bordersIn, footingIn, rulerIn } from '../data/powers';
import { foreignOf, powersNow, rulerNow, atWarWithRome } from './foreignState';
import { chance, clamp, pick } from './rng';
import { addOpinion, log, player, sgn, shortName, stat } from './util';
import { provinceNameIn } from '../data/world';
import { reigningPrinceps } from './court';
import { factionName } from './factionNames';
import { scheduleTrial } from './courts';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
const pct = (p: number): string => `${Math.round(p * 100)}%`;
/** the monthly chance of the plea while you govern beside such a king (about one command in three) */
export const PLEA_CHANCE = 1 / 30;
/** What each answer does. The march: in time (win*), and then `charge` the odds that your enemies charge you with
 *  treason for it when the command ends (tried at `chargeStrength`); or caught by plotters who were ready (fail*: a
 *  cohort cut up, the legions' loyalty and your name with it). Staying out keeps the law: the strict men of the
 *  Senate approve (`awayOpt`), or under the emperors Caesar, who keeps kings' quarrels for himself (`awayCaesar`). */
export const PROTECT = { winYou: 25, winAtt: 10, winDig: 4, failYou: 5, failDig: -4, failLoyalty: -8, charge: 0.3, chargeStrength: 55, marchDc: 16, marchCap: 0.75, letterYou: 10, letterAtt: 5, feeYou: -10, feeAtt: 3, feeRisk: 8, awayYou: -10, awayOpt: 3, awayCaesar: 3 };
/** The odds that a cohort reaches his capital before the plotters strike: martial against 16, never better than three
 *  in four (a good general, martial 18 to 22, has 59% to 75%). */
export const marchOdds = (s: GameState): number => Math.min(PROTECT.marchCap, fx.checkChance(s, 'martial', PROTECT.marchDc));
/** What a frightened king pays for protection: more from a richer court (Ariobarzanes paid Pompey thirty-three
 *  talents a month: Cicero, Letters to Atticus 6.1.3). */
export function protectionFee(s: GameState, id: string): number {
  const m = s.foreign?.[id]?.might ?? 40;
  return Math.round((6000 + m * 300) / 500) * 500;
}
const whoseWord = (s: GameState): string => (s.era === 'principate' ? 'Caesar\'s' : 'the Senate\'s');

/** The accuser of a march out of the province: a senator of another house, one of the best speakers. */
function accuser(s: GameState): Person | undefined {
  const men = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.senator && p.id !== s.playerId && !s.families[p.familyId]?.isPlayer)
    .sort((a, b) => stat(b, 'oratory') - stat(a, 'oratory'));
  return men.length ? pick(s, men.slice(0, 3)) : undefined;
}
/** A march your enemies mean to charge (sflags.protCharge: the king's power): laid when you are home with no command
 *  (no governor could be tried while he held his province) and no other case waits; dropped if you are exiled, dead,
 *  or Caesar yourself. */
function layCharge(s: GameState): void {
  const id = s.sflags.protCharge;
  const pc = player(s);
  if (!pc.alive || pc.exiled || s.princepsId === s.playerId) { delete s.sflags.protCharge; return; }
  if (s.player.command || !s.player.inRome || s.player.trial) return;
  const pros = accuser(s);
  if (!pros) return;
  delete s.sflags.protCharge;
  scheduleTrial(s, { charge: 'maiestas', prosecutorId: pros.id, defendantId: s.playerId, playerRole: 'defendant', strength: PROTECT.chargeStrength });
  const def = POWER_DEFS[id];
  log(s, `${shortName(pros)} lays a charge of treason against you before the praetor: you marched out of your province into ${def ? def.name : 'a king\'s country'} without ${whoseWord(s)} word, as the law forbids a governor to do. The trial is set for next month.`, 'bad');
}
/** The legions' loyalty moves (a command must stand); "" without one. */
function loyalty(s: GameState, d: number): string {
  const cmd = s.player.command;
  if (!cmd) return '';
  const before = cmd.loyalty;
  cmd.loyalty = clamp(before + d, 0, 100);
  return `the legions' loyalty ${sgn(cmd.loyalty - before)}`;
}

/** The kings beside your province who would send to you: a client or ally that stands, at peace with Rome, with a king. */
function kingsBeside(s: GameState): string[] {
  const cmd = s.player.command;
  if (!cmd) return [];
  return powersNow(s)
    .filter((d) => (d.kind === 'kingdom' || d.kind === 'empire') && bordersIn(d, s.year).includes(cmd.province) && ['client', 'ally'].includes(footingIn(d, s.year)) && !atWarWithRome(s, d.id) && !!rulerNow(s, d.id))
    .map((d) => d.id);
}

export function protectorMonthly(s: GameState): void {
  if (s.gameOver) return;
  if (s.sflags.protCharge) layCharge(s);
  const cmd = s.player.command;
  if (!cmd || s.player.inRome || s.pending.length) return;
  const key = `${cmd.province}|${cmd.untilYear}`;
  if (s.sflags.protCmd === key || !chance(s, PLEA_CHANCE)) return;
  const kings = kingsBeside(s);
  if (!kings.length) return;
  s.sflags.protCmd = key;
  const c: Ctx = { power: pick(s, kings), prov: cmd.province };
  c.open = rollOpening(s, 'protector', OPENINGS, c);
  s.pending.push({ eventId: 'protector_plea', ctx: c });
}

const kingOf = (s: GameState, c: Ctx): string => {
  const def = POWER_DEFS[String(c.power)];
  const name = rulerNow(s, String(c.power));
  if (!def || !name) return 'the king next door';
  const r = rulerIn(def, s.year);
  const own = r && r.name === name ? r : undefined;
  const title = own?.title ?? def.title;
  return `${name}, ${own?.queen ? title.replace(/King/g, 'Queen').replace(/king/g, 'queen') : title} of ${def.name}`;
};
const nudge = (f: ForeignPower, k: 'attitude' | 'you', d: number): number => {
  const before = f[k] ?? 0;
  f[k] = clamp(before + d, -100, 100);
  return (f[k] ?? 0) - before;
};
const said = (what: string, real: number): string => `${what} ${sgn(real)}`;

const OPENINGS: Opening[] = [
  { text: (s, c) => `A rider comes into your camp at a gallop with a letter sealed with a king's ring. It is from ${kingOf(s, c)}: his own nobles, he writes, mean to kill him and give his throne to a cousin they can rule, and he has no one to trust but Rome's man across the border.` },
  { text: (s, c) => `Two old men in court dress are brought to your tribunal, sent in secret by ${kingOf(s, c)}. Their master's brother has the palace guard in his pay and the high priest's blessing; the king sleeps in a different room every night, and begs the governor of ${provinceNameIn(String(c.prov), s.year)} to save him.` },
  { text: (s, c) => `${kingOf(s, c).replace(/^./, (x) => x.toUpperCase())}, has discovered a plot. He writes to you himself, in good Greek and a shaking hand: his chief men have been bought, he names the purse, and he asks what a friend and ally of the Roman people may expect from Rome's governor next door.` },
];

const EV: Record<string, EventDef> = {
  protector_plea: {
    id: 'protector_plea', image: '👑',
    title: () => 'The King Next Door',
    valid: (s, c) => !!s.player.command && !s.player.inRome && !!rulerNow(s, String(c.power)) && !atWarWithRome(s, String(c.power)),
    text: (s, c) => {
      const open = OPENINGS[Number(c.open)] ?? OPENINGS[0];
      return `${open.text(s, c)}\n\nThe law forbids a governor to march out of his province or enter a kingdom without ${whoseWord(s)} word, and a governor's enemies can make a charge of treason of it, however well the march ends. Kings remember who came, who wrote, and who sent a bill; Rome remembers who kept the law.`;
    },
    options: [
      { label: 'March a cohort to his capital.',
        hint: (s) => `Martial check (${pct(marchOdds(s))}): you arrive before the plotters strike (their regard for you +${PROTECT.winYou}, their attitude to Rome +${PROTECT.winAtt}, dignitas +${PROTECT.winDig}), but then a ${pct(PROTECT.charge)} chance your enemies charge you with treason for the march when your command ends; or they are ready for you (a cohort cut up in the streets: dignitas −${-PROTECT.failDig}, the legions' loyalty −${-PROTECT.failLoyalty}, their regard for you +${PROTECT.failYou})`,
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          if (fx.roll(s, marchOdds(s))) {
            const charged = fx.roll(s, PROTECT.charge);
            if (charged) s.sflags.protCharge = String(c.power);
            const rome = charged
              ? `Word of the march reaches Rome before your dispatch does, and your enemies mean to charge you with treason for it when your command ends (a governor may not leave his province without ${whoseWord(s)} word)`
              : 'In Rome no one cares to make a case of it, this time';
            const y = nudge(f, 'you', PROTECT.winYou), a = nudge(f, 'attitude', PROTECT.winAtt);
            return fx.join('Your cohort marches day and night and comes down on the palace before the plotters have finished arguing. Some flee across the border, some are found in a well. The king embraces you on the steps in front of his people', fx.dignitas(s, PROTECT.winDig), said('their regard for you', y), said('their attitude to Rome', a), rome);
          }
          const y = nudge(f, 'you', PROTECT.failYou);
          return fx.join('The plotters were ready for you. Your cohort is caught in the narrow streets below the palace and fights its way out with its dead on its shields; the king lives, behind his own doors, and thanks you as a man thanks the rain after the fire', fx.dignitas(s, PROTECT.failDig), loyalty(s, PROTECT.failLoyalty), said('their regard for you', y));
        } },
      { label: 'Send a stern letter to his nobles in Rome\'s name.',
        hint: () => `Their regard for you +${PROTECT.letterYou}, their attitude to Rome +${PROTECT.letterAtt}`,
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const y = nudge(f, 'you', PROTECT.letterYou), a = nudge(f, 'attitude', PROTECT.letterAtt);
          return fx.join('You write to his chief men that the Roman people count their king a friend, and that Rome\'s governor sits three days\' march away. The plot dies of fright', said('their regard for you', y), said('their attitude to Rome', a));
        } },
      { label: 'Name a price for your protection.',
        hint: (s, c) => fx.join(`+${protectionFee(s, String(c.power)).toLocaleString('en-US')} denarii, bribery exposure +${PROTECT.feeRisk}`, `their regard for you ${sgn(PROTECT.feeYou)}, their attitude to Rome +${PROTECT.feeAtt}`),
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const fee = protectionFee(s, String(c.power));
          s.player.bribeRisk += PROTECT.feeRisk;
          const y = nudge(f, 'you', PROTECT.feeYou), a = nudge(f, 'attitude', PROTECT.feeAtt);
          return fx.join('The king pays, as kings next to Roman governors have learned to pay, and your soldiers on his border keep his nobles quiet. He will not forget the price', fx.money(s, fee), `bribery exposure +${PROTECT.feeRisk}`, said('their regard for you', y), said('their attitude to Rome', a));
        } },
      { label: 'Stay out of a king\'s quarrels.',
        hint: (s) => fx.join(`Their regard for you ${sgn(PROTECT.awayYou)}`, s.era === 'principate' ? (reigningPrinceps(s) ? `Caesar's opinion +${PROTECT.awayCaesar} (the quarrels of kings are his)` : '') : `+${PROTECT.awayOpt} standing with the ${factionName(s, 'optimates')} (a governor who keeps the law)`),
        effect: (s, c) => {
          const y = nudge(foreignOf(s, String(c.power)), 'you', PROTECT.awayYou);
          const pr = s.era === 'principate' ? reigningPrinceps(s) : undefined;
          if (pr) addOpinion(pr, PROTECT.awayCaesar);
          const rome = pr ? `Caesar's opinion +${PROTECT.awayCaesar}` : s.era === 'principate' ? '' : fx.standing(s, 'optimates', PROTECT.awayOpt);
          const home = pr ? '; so does Caesar, who likes his governors to keep to their provinces' : s.era === 'principate' ? '' : '; the strict men of the Senate remember it the other way';
          return fx.join(`You send the messenger back with your regrets: a governor keeps to his province. The king survives on his own, and remembers that too${home}`, said('their regard for you', y), rome);
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
