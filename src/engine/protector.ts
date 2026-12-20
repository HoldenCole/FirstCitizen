// The king next door. A governor was Rome's man on the frontier, and the client kings beside his province looked to him
// when their own courts turned on them: in 51 BC the Senate charged Cicero, governor of Cilicia, with the safety of young
// Ariobarzanes III of Cappadocia; Cicero found the plot against him, offered him troops, and the king's enemies fled
// without a blow (Cicero, Letters to Friends 15.2.4–8). Romans also lent such kings money at ruinous interest and sent
// soldiers to collect it: the same king owed Pompey thirty-three talents a month (Letters to Atticus 6.1.3).
// Once a command, a governor who sits in a province beside a client or allied kingdom may get the king's plea.
import type { ForeignPower, GameState } from './types';
import { EVENTS, rollOpening, type EventDef, type Opening } from './events';
import { POWER_DEFS, bordersIn, footingIn, rulerIn } from '../data/powers';
import { foreignOf, powersNow, rulerNow, atWarWithRome } from './foreignState';
import { chance, clamp, pick } from './rng';
import { sgn } from './util';
import { provinceNameIn } from '../data/world';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
const pct = (p: number): string => `${Math.round(p * 100)}%`;
/** the monthly chance of the plea while you govern beside such a king (about one command in three) */
export const PLEA_CHANCE = 1 / 30;
export const PROTECT = { winYou: 25, winAtt: 10, winDig: 4, lateYou: 5, lateDig: -2, letterYou: 10, letterAtt: 5, feeYou: -10, feeAtt: 3, feeRisk: 8, awayYou: -10 };
/** The odds that a cohort reaches his capital before the plotters strike: martial against 10. */
export const marchOdds = (s: GameState): number => fx.checkChance(s, 'martial', 10);
/** What a frightened king pays for protection: more from a richer court. */
export function protectionFee(s: GameState, id: string): number {
  const m = s.foreign?.[id]?.might ?? 40;
  return Math.round((3000 + m * 150) / 500) * 500;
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
  const cmd = s.player.command;
  if (!cmd || s.player.inRome || s.pending.length || s.gameOver) return;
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
      return `${open.text(s, c)}\n\nThe law forbids a governor to march out of his province without the Senate's word, but no one has ever been tried for saving a friend of the Roman people. Kings remember who came, who wrote, and who sent a bill.`;
    },
    options: [
      { label: 'March a cohort to his capital.',
        hint: (s) => `Martial check (${pct(marchOdds(s))}): you arrive before the plotters strike (their regard for you +${PROTECT.winYou}, their attitude to Rome +${PROTECT.winAtt}, dignitas +${PROTECT.winDig}); or you come late (regard +${PROTECT.lateYou}, dignitas −${-PROTECT.lateDig})`,
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          if (fx.roll(s, marchOdds(s))) {
            const y = nudge(f, 'you', PROTECT.winYou), a = nudge(f, 'attitude', PROTECT.winAtt);
            return fx.join('Your cohort marches day and night and comes down on the palace before the plotters have finished arguing. Some flee across the border, some are found in a well. The king embraces you on the steps in front of his people', fx.dignitas(s, PROTECT.winDig), said('their regard for you', y), said('their attitude to Rome', a));
          }
          const y = nudge(f, 'you', PROTECT.lateYou);
          return fx.join('You come two days late. The king lives, with a wound in his arm and a dead brother, and thanks you as a man thanks the rain after the fire', fx.dignitas(s, PROTECT.lateDig), said('their regard for you', y));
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
        hint: () => `Their regard for you ${sgn(PROTECT.awayYou)}`,
        effect: (s, c) => {
          const y = nudge(foreignOf(s, String(c.power)), 'you', PROTECT.awayYou);
          return fx.join('You send the messenger back with your regrets: a governor keeps to his province. The king survives on his own, and remembers that too', said('their regard for you', y));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
