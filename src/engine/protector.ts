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
// too late costs men and name. How the word comes and what threatens the throne are rolled apart, each never as it was
// at the last plea in a life (OPENINGS, PLOTS).
import type { ForeignPower, GameState, Person } from './types';
import { lateWest } from './galliae';
import { EVENTS, rollOpening, type EventDef, type Opening } from './events';
import { POWER_DEFS, bordersIn, footingIn, rulerIn } from '../data/powers';
import { foreignOf, powersNow, rulerNow, atWarWithRome } from './foreignState';
import { chance, clamp, pick } from './rng';
import { addOpinion, log, player, sgn, shortName, stat } from './util';
import { provinceNameIn } from '../data/world';
import { reigningPrinceps } from './court';
import { factionName, imperialNames } from './factionNames';
import { scheduleTrial, trialIs } from './courts';
import { friendly } from './bonds';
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
const whoseWord = (s: GameState): string => (imperialNames(s) ? 'Caesar\'s' : 'the Senate\'s');

/** The accuser of a march out of the province: a senator of another house, one of the best speakers. */
function accuser(s: GameState): Person | undefined {
  const men = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.senator && p.id !== s.playerId && !s.families[p.familyId]?.isPlayer && !friendly(s, p.id))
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
  log(s, `${shortName(pros)} lays a charge of treason against you before the praetor: you marched out of your province into ${def ? def.name : 'a king\'s country'} without ${whoseWord(s)} word, as the law forbids a governor to do. The trial ${trialIs(s)}.`, 'bad');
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
  if (!cmd || s.player.inRome || s.pending.length || lateWest(s, cmd.province)) return;
  const key = `${cmd.province}|${cmd.untilYear}`;
  if (s.sflags.protCmd === key || !chance(s, PLEA_CHANCE)) return;
  const kings = kingsBeside(s);
  if (!kings.length) return;
  s.sflags.protCmd = key;
  const c: Ctx = { power: pick(s, kings), prov: cmd.province };
  c.open = rollOpening(s, 'protector', OPENINGS, c);
  c.plot = rollOpening(s, 'protPlot', PLOTS, c);
  s.pending.push({ eventId: 'protector_plea', ctx: c });
}

const kingOf = (s: GameState, c: Ctx): string => {
  const def = POWER_DEFS[String(c.power)];
  const name = rulerNow(s, String(c.power));
  if (!def || !name) return 'the king next door';
  const r = rulerIn(def, s.year, s.month);
  const own = r && r.name === name ? r : undefined;
  const title = own?.title ?? def.title;
  return `${name}, ${own?.queen ? title.replace(/King/g, 'Queen').replace(/king/g, 'queen') : title} of ${def.name}`;
};
/** The words for the one who sends: a queen who reigns in her own right is a queen. */
interface Royal { king: string; he: string; his: string; him: string; parent: string; master: string }
function royal(s: GameState, c: Ctx): Royal {
  const def = POWER_DEFS[String(c.power)];
  const name = rulerNow(s, String(c.power));
  const r = def ? rulerIn(def, s.year, s.month) : undefined;
  return r && r.name === name && r.queen
    ? { king: 'the queen', he: 'she', his: 'her', him: 'her', parent: 'mother', master: 'mistress' }
    : { king: 'the king', he: 'he', his: 'his', him: 'him', parent: 'father', master: 'master' };
}
const cap = (x: string): string => x.replace(/^./, (y) => y.toUpperCase());
const nudge = (f: ForeignPower, k: 'attitude' | 'you', d: number): number => {
  const before = f[k] ?? 0;
  f[k] = clamp(before + d, -100, 100);
  return (f[k] ?? 0) - before;
};
const said = (what: string, real: number): string => `${what} ${sgn(real)}`;

/** How the word comes (rolled at queuing, never the way it came to the last plea). */
const OPENINGS: Opening[] = [
  { text: (s, c) => `A rider comes into your camp at a gallop with a letter sealed with a royal ring. It is from ${kingOf(s, c)}.` },
  { text: (s, c) => `Two old men in court dress are brought to your tribunal, sent in secret by ${kingOf(s, c)}, and they speak for ${royal(s, c).him} with their eyes on the door.` },
  { text: (s, c) => `${cap(kingOf(s, c))}, writes to you in ${royal(s, c).his} own hand, and the hand is not steady.` },
  { text: (s, c) => `A slave of the royal bedchamber is let into your quarters after dark, with his ${royal(s, c).master}'s ring on a cord about his neck for a token: ${kingOf(s, c)}, dares not trust a letter to the road.` },
  { text: (s, c) => `A merchant who trades between ${provinceNameIn(String(c.prov), s.year)} and the court of ${kingOf(s, c)}, asks to see you alone, slits the seam of his cloak, and hands you a tablet that was sewn into it.` },
  { text: (s, c) => `The son of ${kingOf(s, c)}, rides into your camp with a handful of horsemen and three days' dust on him, sent by his ${royal(s, c).parent} because there is no one else ${royal(s, c).he} can trust with the message.` },
];

/** What threatens the throne and what is asked of you (rolled at queuing, never the plot of the last plea in a life),
 *  with how each answer ends there. The kinds of danger are the sources': chief men who would give the throne to the
 *  king's brother, with the priest of Comana behind them (Cicero, Letters to Friends 15.2.4–8, 15.4.6); a neighbour's
 *  gold among the nobles (Mithridates had Ariarathes VI of Cappadocia killed by one of them: Justin 38.1); a boy put up
 *  as a dead king's son (Justin 38.2; Andriscus in Macedon, Livy, Summaries 49); robbers in the hills, sheltered by a
 *  lord who took a share of the spoil, whom Augustus ordered Varro, governor of Syria, to root out (Josephus,
 *  Antiquities 15.343–348); a treasury emptied to pay Roman lenders (Cicero, Letters to Atticus 6.1.3). */
interface Plot extends Opening {
  /** the march's two ends, as the hint tells them */
  winHint: string; failHint: string; cut: string;
  win: (r: Royal) => string;
  fail: (r: Royal) => string;
  letter: (r: Royal) => string;
  fee: (r: Royal) => string;
}
const PALACE = { winHint: 'you arrive before the plotters strike', failHint: 'they are ready for you', cut: 'a cohort cut up in the streets' };
const feeText = (r: Royal, keep: string): string => `${cap(r.king)} pays, as kings next to Roman governors have learned to pay, and your soldiers on ${r.his} border ${keep}. ${cap(r.he)} will not forget the price`;
const PLOTS: Plot[] = [
  { ...PALACE,
    text: (s, c) => { const r = royal(s, c); return `${cap(r.his)} own nobles mean to kill ${r.him} and give the throne to a cousin they can rule. ${cap(r.he)} has no one to trust but Rome's man across the border, and asks you to come.`; },
    win: (r) => `Your cohort marches day and night and comes down on the palace before the plotters have finished arguing. Some flee across the border, some are found in a well. ${cap(r.king)} embraces you on the steps in front of ${r.his} people`,
    fail: (r) => `The plotters were ready for you. Your cohort is caught in the narrow streets below the palace and fights its way out with its dead on its shields; ${r.king} lives, behind ${r.his} own doors, and thanks you as one thanks the rain after the fire`,
    letter: (r) => `You write to ${r.his} chief men that the Roman people count ${r.king} a friend, and that Rome's governor sits three days' march away. The plot dies of fright`,
    fee: (r) => feeText(r, `keep ${r.his} nobles quiet`) },
  { ...PALACE,
    text: (s, c) => { const r = royal(s, c); return `${cap(r.his)} brother has the palace guard in his pay and the high priest's blessing. ${cap(r.king)} sleeps in a different room every night, and begs the governor of ${provinceNameIn(String(c.prov), s.year)} to save ${r.him}.`; },
    win: (r) => `Your cohort marches day and night and is at the palace gate before the guard has made up its mind. The brother is put on a ship with what he can carry, and the high priest finds that he was always loyal. ${cap(r.king)} embraces you on the steps in front of ${r.his} people`,
    fail: (r) => `The guard was ready for you. Your cohort is caught in the narrow streets below the palace and fights its way out with its dead on its shields; ${r.king} lives, behind ${r.his} own doors, and thanks you as one thanks the rain after the fire`,
    letter: (r) => `You write to the brother and to the high priest that the Roman people count ${r.king} a friend, and that Rome's governor sits three days' march away. The brother discovers a wish to travel`,
    fee: (r) => feeText(r, 'keep the palace guard honest') },
  { ...PALACE,
    text: (s, c) => { const r = royal(s, c); return `${cap(r.his)} chief men have been bought with a neighbour's gold, and ${r.he} can name the purse and the men who carried it. ${cap(r.he)} asks what a friend and ally of the Roman people may expect from Rome's governor next door.`; },
    win: (r) => `Your cohort marches day and night into the capital, and the bought men count your shields and remember that they were never bought. Two who cannot account for the purse are strangled. ${cap(r.king)} embraces you on the steps in front of ${r.his} people`,
    fail: (r) => `The bought men were ready for you. Your cohort is caught in the narrow streets below the palace and fights its way out with its dead on its shields; ${r.king} lives, behind ${r.his} own doors, and thanks you as one thanks the rain after the fire`,
    letter: (r) => `You write to ${r.his} chief men that Rome knows whose gold they took, and that Rome's governor sits three days' march away. The gold goes back across the border, and the plot with it`,
    fee: (r) => feeText(r, `outbid the neighbour's gold`) },
  { winHint: 'you arrive before the pretender\'s following grows', failHint: 'his horsemen are waiting for you', cut: 'a cohort cut up at a ford',
    text: (s, c) => { const r = royal(s, c); return `A young man who calls himself a son of the last king has come down from the hills with the discontented behind him, and towns are opening their gates to him. ${cap(r.king)} asks for Roman soldiers, so that ${r.his} people can see whose friend ${r.he} is.`; },
    win: (r) => `Your cohort marches into the capital with its standards uncovered, and the pretender's following melts away at the sight of them; he runs for the hills with a price on his head. ${cap(r.king)} shows you to ${r.his} people from the palace steps`,
    fail: (r) => `The pretender's horsemen were waiting at the river. Your cohort is caught at the ford and fights its way back with its dead on its shields; ${r.king} keeps the capital, barely, and thanks you as one thanks the rain after the fire`,
    letter: (r) => `You write to the towns of the kingdom that the Roman people know one ruler there, ${r.king} who is their friend, and not the young man from the hills. The gates close against him one by one`,
    fee: (r) => feeText(r, 'keep the young man in the hills') },
  { winHint: 'you run the robbers to earth', failHint: 'they are waiting in the hills', cut: 'a cohort cut up in a gorge',
    text: (s, c) => { const r = royal(s, c); return `Robbers out of the hills have been burning ${r.his} villages and stripping the caravans on the road to your province, and a lord of the hills gives them shelter for a share of the spoil. ${cap(r.king)} cannot root them out alone, and asks for Roman soldiers to clear the hills.`; },
    win: (r) => `Your cohort goes up into the hills with guides from the burnt villages, smokes the robbers out of their caves and brings their chiefs down in chains; the lord of the hills sends gifts and swears he never knew them. ${cap(r.king)} embraces you on the road in front of ${r.his} people`,
    fail: (r) => `The robbers knew the hills and you did not. Your cohort is caught in a gorge under a rain of stones and fights its way out with its dead on its shields; ${r.king} thanks you as one thanks the rain after the fire`,
    letter: (r) => `You write to the lord of the hills that Rome's governor knows his name and the road to his villages, and that ${r.king} is a friend of the Roman people. The raids grow fewer`,
    fee: (r) => feeText(r, 'keep the hill roads') },
  { winHint: 'you arrive before the town is up', failHint: 'the crowd is ready for you', cut: 'a cohort stoned in the market', ok: (s) => s.year >= -100,
    text: (s, c) => { const r = royal(s, c); return `${cap(r.his)} treasury is empty, bled dry to pay the interest on Roman loans, and a man of the old royal house tells the market every day that a new ruler would owe Rome nothing. ${cap(r.king)} asks Rome's governor to show the town who stands behind ${r.him}.`; },
    win: (r) => `Your cohort marches into the capital on a market day, and the man of the old royal house is gone before noon, with the crowd that listened to him. ${cap(r.king)} embraces you on the steps in front of ${r.his} people`,
    fail: (r) => `The crowd was readier than ${r.king}. Your cohort is stoned in the market and fights its way out with its dead on its shields; ${r.king} keeps the palace and thanks you as one thanks the rain after the fire`,
    letter: (r) => `You write to the council of the capital that the Roman people stand behind their friend, ${r.king}. The market grows quiet, and the man of the old royal house takes a long journey`,
    fee: (r) => `${cap(r.king)} pays, out of a treasury that holds nothing but what ${r.he} borrows, and your soldiers on ${r.his} border keep the market quiet. ${cap(r.he)} will not forget the price` },
];
const plotOf = (c: Ctx): Plot => PLOTS[Number(c.plot)] ?? PLOTS[0];

const EV: Record<string, EventDef> = {
  protector_plea: {
    id: 'protector_plea', image: '👑',
    title: () => 'The King Next Door',
    valid: (s, c) => !!s.player.command && !s.player.inRome && !!rulerNow(s, String(c.power)) && !atWarWithRome(s, String(c.power)),
    text: (s, c) => {
      const open = OPENINGS[Number(c.open)] ?? OPENINGS[0];
      return `${open.text(s, c)} ${plotOf(c).text(s, c)}\n\nThe law forbids a governor to march out of his province or enter a kingdom without ${whoseWord(s)} word, and a governor's enemies can make a charge of treason of it, however well the march ends. Kings remember who came, who wrote, and who sent a bill; Rome remembers who kept the law.`;
    },
    options: [
      { label: 'March a cohort across the border.',
        hint: (s, c) => { const p = plotOf(c); return `Martial check (${pct(marchOdds(s))}): ${p.winHint} (their regard for you +${PROTECT.winYou}, their attitude to Rome +${PROTECT.winAtt}, dignitas +${PROTECT.winDig}), but then a ${pct(PROTECT.charge)} chance your enemies charge you with treason for the march when your command ends; or ${p.failHint} (${p.cut}: dignitas −${-PROTECT.failDig}, the legions' loyalty −${-PROTECT.failLoyalty}, their regard for you +${PROTECT.failYou})`; },
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const p = plotOf(c), r = royal(s, c);
          if (fx.roll(s, marchOdds(s))) {
            const charged = fx.roll(s, PROTECT.charge);
            if (charged) s.sflags.protCharge = String(c.power);
            const rome = charged
              ? `Word of the march reaches Rome before your dispatch does, and your enemies mean to charge you with treason for it when your command ends (a governor may not leave his province without ${whoseWord(s)} word)`
              : 'In Rome no one cares to make a case of it, this time';
            const y = nudge(f, 'you', PROTECT.winYou), a = nudge(f, 'attitude', PROTECT.winAtt);
            return fx.join(p.win(r), fx.dignitas(s, PROTECT.winDig), said('their regard for you', y), said('their attitude to Rome', a), rome);
          }
          const y = nudge(f, 'you', PROTECT.failYou);
          return fx.join(p.fail(r), fx.dignitas(s, PROTECT.failDig), loyalty(s, PROTECT.failLoyalty), said('their regard for you', y));
        } },
      { label: 'Send a stern letter in Rome\'s name.',
        hint: () => `Their regard for you +${PROTECT.letterYou}, their attitude to Rome +${PROTECT.letterAtt}`,
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const y = nudge(f, 'you', PROTECT.letterYou), a = nudge(f, 'attitude', PROTECT.letterAtt);
          return fx.join(plotOf(c).letter(royal(s, c)), said('their regard for you', y), said('their attitude to Rome', a));
        } },
      { label: 'Name a price for your protection.',
        hint: (s, c) => fx.join(`+${protectionFee(s, String(c.power)).toLocaleString('en-US')} denarii, bribery exposure +${PROTECT.feeRisk}`, `their regard for you ${sgn(PROTECT.feeYou)}, their attitude to Rome +${PROTECT.feeAtt}`),
        effect: (s, c) => {
          const f = foreignOf(s, String(c.power));
          const fee = protectionFee(s, String(c.power));
          s.player.bribeRisk += PROTECT.feeRisk;
          const y = nudge(f, 'you', PROTECT.feeYou), a = nudge(f, 'attitude', PROTECT.feeAtt);
          return fx.join(plotOf(c).fee(royal(s, c)), fx.money(s, fee), `bribery exposure +${PROTECT.feeRisk}`, said('their regard for you', y), said('their attitude to Rome', a));
        } },
      { label: 'Stay out of a royal quarrel.',
        hint: (s) => fx.join(`Their regard for you ${sgn(PROTECT.awayYou)}`, imperialNames(s) ? (reigningPrinceps(s) ? `Caesar's opinion +${PROTECT.awayCaesar} (the quarrels of kings are his)` : '') : `+${PROTECT.awayOpt} standing with the ${factionName(s, 'optimates')} (a governor who keeps the law)`),
        effect: (s, c) => {
          const y = nudge(foreignOf(s, String(c.power)), 'you', PROTECT.awayYou);
          const r = royal(s, c);
          const pr = imperialNames(s) ? reigningPrinceps(s) : undefined;
          if (pr) addOpinion(pr, PROTECT.awayCaesar);
          const rome = pr ? `Caesar's opinion +${PROTECT.awayCaesar}` : imperialNames(s) ? '' : fx.standing(s, 'optimates', PROTECT.awayOpt);
          const home = pr ? '; so does Caesar, who likes his governors to keep to their provinces' : imperialNames(s) ? '' : '; the strict men of the Senate remember it the other way';
          return fx.join(`You send back your regrets: a governor keeps to his province. ${cap(r.king)} comes through it without you, and remembers that too${home}`, said('their regard for you', y), rome);
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
