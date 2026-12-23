// The governor's neighbours (R450). A governor whose province bordered a king who was Rome's friend dealt with that
// king as a neighbour, by envoy and letter, and the scenes here are four such dealings, each once in a command:
// - the king's levy: when the Parthians threatened Cilicia in 51 BC, King Deiotarus of Galatia offered Cicero his
//   whole army, thirty cohorts of four hundred men armed in the Roman manner and two thousand horse (Cicero, Letters
//   to Friends 15.4; Letters to Atticus 6.1.14); chiefs of a people of tribes sent their young men as horsemen, as the
//   Germans across the Rhine sent Caesar theirs (Caesar, Gallic War 7.13, 7.65);
// - a plot at a client king's court: the Senate had commended the young Ariobarzanes III of Cappadocia to Cicero's
//   protection, and when Ariobarzanes came to his camp with word of a plot against his life, Cicero's army on the
//   border and his warning to the plotters kept the king on his throne (Cicero, Letters to Friends 15.2);
// - Roman lenders who want the governor's horse: Brutus' agent Scaptius had lent to the city of Salamis at four in the
//   hundred a month, and Appius before Cicero had given him a troop of horse, who shut the town's council in its
//   council house until five councillors starved; Cicero refused the horse and set the interest at one in the hundred,
//   and pressed Ariobarzanes by letter for what he owed Pompey and Brutus (Cicero, Letters to Atticus 5.21.10–13,
//   6.1.3–7);
// - a client king who marches without leave: Herod sent his army into the Arabs' country after the robbers of
//   Trachonitis whom the Arab minister Syllaeus sheltered, and burned their stronghold; Syllaeus took his complaint to
//   Augustus, who wrote to Herod in anger that he had treated him as a friend and would now treat him as a subject
//   (Josephus, Jewish Antiquities 16.271–299).
// A scene comes only to a governor in his province (not in Rome), at least FIN.first months into the command and
// FIN.gap months after the last one, at FIN.chance a month, from a neighbour that stands, is at peace with Rome, and is
// its ally, client or friend this year (data/powers.ts footingIn), with a ruler of its own where the scene needs a
// king. The ruler is the year's (rulerNow, written by engine/abroad.ts rulerMid), or the chiefs where none rules. Each
// answer moves that court's attitude to Rome and its regard for you (ForeignPower.attitude and .you) by the numbers its
// hint states. State: sflags.finProv (the province of the command the scenes belong to); flags.finStart (the game month
// it began), finAt (the month of the last scene), finDone (the scenes done, as bits); all cleared in the heir's reset
// (engine/family.ts) and set afresh when a new command begins.
import type { GameState } from './types';
import { lateWest } from './galliae';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { POWER_DEFS, atSeat, bordersIn, footingIn, seatIn } from '../data/powers';
import { atWarWithRome, foreignOf, powersNow, rulerNow } from './foreignState';
import { rulerMid } from './abroad';
import { imperialNames } from './factionNames';
import { reigningPrinceps } from './court';
import { provState } from './provstate';
import { provinceNameIn } from '../data/world';
import { capitalIn } from '../data/mapRegions';
import { seaBetween } from './vicinus';
import { chance, clamp, pick, weightedPick } from './rng';
import { addOpinion, log, sgn, inHand } from './util';
import * as fx from './effects';

type Ctx = Record<string, string | number>;

/** When the scenes come: months into the command before the first; months between two; the monthly chance once one is
 *  due; and months after any other scene of that court (envoys, letters, the go-between: ForeignPower.lastAt). */
export const FIN = { first: 3, gap: 8, chance: 1 / 10, courtGap: 3 } as const;
/** What each answer does (their regard for you and their attitude to Rome; money, Dignitas, Influence; the legions'
 *  loyalty, the province's unrest, Rome's war in the province), and the odds of each risky one. */
export const LEVY = { grain: 1500, takeYou: 6, takeAtt: 4, takeWar: 6, takeUnrest: -5, quarrel: 0.25, quarrelLoyalty: -4, horse: 600, horseYou: 3, horseAtt: 2, horseLoyalty: 2, sendYou: -2, sendDig: 1 } as const;
export const PLOT = { march: 1000, marchOdds: 0.8, marchYou: 10, marchAtt: 6, marchDig: 2, lateYou: -3, lateAtt: -2, warnDc: 12, warnYou: 6, warnAtt: 3, warnFailYou: -3, aloofYou: -6, aloofAtt: -3 } as const;
export const LEND = { horseInf: 4, horseYou: -12, horseAtt: -6, blood: 0.3, bloodDig: -4, bloodRep: -4, pressOdds: 0.5, pressInf: 2, pressYou: -3, pressFailInf: -1, refuseInf: -3, refuseDig: 2, refuseYou: 6, refuseAtt: 3 } as const;
export const MARCH = { leaveYou: 8, leaveAtt: 4, complaint: 0.35, complaintInf: -3, complaintDig: -2, complaintCaesar: -5, orderYou: -8, orderAtt: -4, orderDig: 2, askInf: 1, askYou: -2 } as const;

/** The scenes, as the bits of flags.finDone. */
export const FIN_KINDS = ['levy', 'plot', 'lend', 'march'] as const;
export type FinKind = (typeof FIN_KINDS)[number];
const BIT: Record<FinKind, number> = { levy: 1, plot: 2, lend: 4, march: 8 };
/** The flags the scenes keep (the heir's reset clears them: engine/family.ts). */
export const FIN_SFLAGS = ['finProv'];
export const FIN_FLAGS = ['finStart', 'finAt', 'finDone'];

const now = (s: GameState): number => s.stats.monthsPlayed;
const absMonth = (s: GameState): number => s.year * 12 + s.month; // ForeignPower.lastAt counts absolute months
const cap1 = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const den = (n: number): string => `${n.toLocaleString('en-US')} denarii`;
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const pid = (c: Ctx): string => String(c.power);
const prov = (c: Ctx): string => String(c.prov);
const provN = (s: GameState, c: Ctx): string => provinceNameIn(prov(c), s.year);
/** The seat you govern from ("Tarsus"), or the province's name where the map gives it none. */
const seatOf = (s: GameState, c: Ctx): string => capitalIn(prov(c), s.year)?.[0] ?? provN(s, c);
const people = (c: Ctx): string => POWER_DEFS[pid(c)]?.people ?? 'the people beyond the border';
/** The ruler mid-sentence ("King Deiotarus of Galatia"), or "the chiefs of the Galatians" when no one rules. */
const ruler = (s: GameState, c: Ctx): string => rulerMid(s, pid(c));
const ruled = (s: GameState, c: Ctx): boolean => !!rulerNow(s, pid(c));
/** The ruler's pronouns: a queen of the dated list is "she". */
const queen = (s: GameState, c: Ctx): boolean => { const d = POWER_DEFS[pid(c)]; const r = rulerNow(s, pid(c)); return !!d && !!r && d.rulers.some((x) => x.name === r && !!x.queen); };
const he = (s: GameState, c: Ctx): string => (queen(s, c) ? 'she' : 'he');
const his = (s: GameState, c: Ctx): string => (queen(s, c) ? 'her' : 'his');
const him = (s: GameState, c: Ctx): string => (queen(s, c) ? 'her' : 'him');
/** The ruler's own title this year, short and in lower case (data/powers.ts): "king", "queen", "high priest",
 *  "ethnarch" (of "high priest and ethnarch"). */
function rank(s: GameState, c: Ctx): string {
  const d = POWER_DEFS[pid(c)];
  const r = rulerNow(s, pid(c));
  if (!d || !r) return 'king';
  if (queen(s, c)) return 'queen';
  const h = d.rulers.find((x) => x.name === r && x.from <= s.year && s.year <= x.to) ?? d.rulers.find((x) => x.name === r);
  return (h?.title || d.title).toLowerCase().split(' and ').pop() ?? 'king';
}
/** The ruler is a king or a queen, whom a scene's title may call so. */
const kingly = (s: GameState, c: Ctx): boolean => ['king', 'queen'].includes(rank(s, c));
const an = (w: string): string => `${/^[aeiou]/i.test(w) ? 'an' : 'a'} ${w}`;
/** A people of tribes under chiefs rather than a king (the Gauls, the Germans): its men come as their chiefs send them,
 *  and it has no court to plot in, borrow for or march from as a king's has. */
const chiefs = (id: string): boolean => { const d = POWER_DEFS[id]; return d?.kind === 'tribes' && d.title !== 'king'; };
const chiefly = (c: Ctx): boolean => chiefs(pid(c));
/** Where the court sits this year: "at Pessinus", "in the Hercynian forest". */
const atCourt = (s: GameState, c: Ctx): string => { const d = POWER_DEFS[pid(c)]; return d ? atSeat(seatIn(d, s.year).name) : 'beyond the border'; };

/** Rome's war in the province you govern, if one is fought there. */
const warIn = (s: GameState, p: string) => s.world.wars.find((w) => w.province === p);
/** The people stands, and is at peace with Rome and its ally, client or friend this year. */
function friendly(s: GameState, id: string): boolean {
  const d = POWER_DEFS[id];
  if (!d || !powersNow(s).some((x) => x.id === id) || atWarWithRome(s, id)) return false;
  return ['ally', 'client', 'friend'].includes(footingIn(d, s.year));
}
/** The neighbours of a province that each scene can come from, none of them an empire (a King of Kings neither lends
 *  his army to a governor nor asks one for help): every friendly one offers a levy (a king his army, the chiefs of a
 *  people of tribes their young men); the others need a ruler of their own who is no chief of tribes, and a lender's
 *  debtor is a king or a city. Pure. */
export function finCourts(s: GameState, p: string, k: FinKind): string[] {
  return powersNow(s).filter((d) => bordersIn(d, s.year).includes(p) && friendly(s, d.id) && d.kind !== 'empire').filter((d) => {
    if (k === 'levy') return true;
    if (!rulerNow(s, d.id) || chiefs(d.id)) return false;
    if (k === 'plot' && (seaBetween(d.id, p) || (s.player.command?.province === p && !s.player.command.legions))) return false; // no eagles to show at a border, or no border
    // Roman lenders lent to kings and cities (Ptolemy XII, Ariobarzanes III, Salamis), and to the chiefs of Britain
    // under a king (Dio 62.2.1)
    return k !== 'lend' || d.kind === 'kingdom' || d.kind === 'city' || d.title === 'king';
  }).map((d) => d.id);
}
/** The scene's premise still holds: the command in that province, its court friendly and at peace with Rome. */
const live = (s: GameState, c: Ctx): boolean => s.player.command?.province === prov(c) && friendly(s, pid(c));

/** Move their regard for you and their attitude to Rome, and say so with the numbers ("their regard for you +6 (now
 *  26), their attitude to Rome +4 (now 34)"). */
function court(s: GameState, c: Ctx, you: number, att = 0): string {
  const f = foreignOf(s, pid(c));
  const y0 = f.you ?? 0, a0 = f.attitude;
  f.you = clamp(y0 + you, -100, 100);
  if (att) f.attitude = clamp(a0 + att, -100, 100);
  const dy = f.you - y0, da = Math.round(f.attitude - a0);
  return fx.join(dy ? `their regard for you ${sgn(dy)} (now ${sgnNum(f.you)})` : '', da ? `their attitude to Rome ${sgn(da)} (now ${sgnNum(Math.round(f.attitude))})` : '');
}
const sgnNum = (n: number): string => (n < 0 ? `−${-n}` : `${n}`);
const courtHint = (you: number, att = 0): string => fx.join(you ? `their regard for you ${sgn(you)}` : '', att ? `their attitude to Rome ${sgn(att)}` : '');
/** Whose loyalty it is: the proconsul of Asia had soldiers, and no legion. */
const ranks = (s: GameState): string => (s.player.command?.legions ? 'the legions\'' : 'your soldiers\'');
/** The legions' loyalty to you (nothing said when it can move no further). */
function loyalty(s: GameState, d: number): string {
  const cmd = s.player.command;
  if (!cmd) return '';
  const before = cmd.loyalty;
  cmd.loyalty = clamp(before + d, 0, 100);
  const real = Math.round(cmd.loyalty - before);
  return real ? `${ranks(s)} loyalty ${sgn(real)}` : '';
}
/** The province's unrest, or its regard for your house (nothing said when it can move no further). */
function province(s: GameState, c: Ctx, k: 'unrest' | 'rep', d: number): string {
  const ps = provState(s, prov(c));
  const before = ps[k];
  ps[k] = clamp(before + d, k === 'rep' ? -100 : 0, 100);
  const real = Math.round(ps[k] - before);
  return real ? `${k === 'rep' ? 'the province\'s regard for you' : 'the province\'s unrest'} ${sgn(real)}` : '';
}
/** Rome's war in the province: its progress (nothing said when it can move no further). */
function war(s: GameState, c: Ctx, d: number): string {
  const w = warIn(s, prov(c));
  if (!w) return '';
  const before = w.progress;
  w.progress = clamp(before + d, -100, 100);
  const real = Math.round(w.progress - before);
  return real ? `the war with ${w.name} ${sgn(real)}` : '';
}
/** The odds that a governor's letter of warning sends the plotters' leader abroad: oratory against PLOT.warnDc. */
export const warnOdds = (s: GameState): number => fx.checkChance(s, 'oratory', PLOT.warnDc);
const costBlock = (n: number) => (s: GameState): string | null => (s.player.money < n ? `It costs ${den(n)}, and you ${inHand(s)}.` : null);

/** Each month: a scene for a governor in his province, when one is due, from a friendly neighbour that fits it. */
export function finitimiMonthly(s: GameState): void {
  if (s.gameOver) return;
  const cmd = s.player.command;
  if (!cmd || lateWest(s, cmd.province)) { for (const k of FIN_SFLAGS) delete s.sflags[k]; for (const k of FIN_FLAGS) delete s.flags[k]; return; }
  if (s.sflags.finProv !== cmd.province) {
    s.sflags.finProv = cmd.province;
    s.flags.finStart = now(s);
    s.flags.finDone = 0;
    delete s.flags.finAt;
    return;
  }
  if (s.pending.length || s.player.inRome) return;
  const t = now(s);
  if (t - (s.flags.finStart ?? t) < FIN.first) return;
  if (s.flags.finAt !== undefined && t - s.flags.finAt < FIN.gap) return;
  const done = s.flags.finDone ?? 0;
  const open = FIN_KINDS.filter((k) => !(done & BIT[k]) && finCourts(s, cmd.province, k).length > 0);
  if (!open.length || !chance(s, FIN.chance)) return;
  const k = pick(s, open);
  const ids = finCourts(s, cmd.province, k).filter((id) => absMonth(s) - (s.foreign?.[id]?.lastAt ?? -1e9) >= FIN.courtGap);
  if (!ids.length) return;
  // a court where your house has a guest-friend sends its news to you first
  const id = weightedPick(s, ids, (x) => (s.foreign?.[x]?.friend ? 2 : 1)) ?? ids[0];
  queueFin(s, k, id, cmd.province);
}
/** Queue scene k from court id for the governor of province p (tests call it to stage a scene). */
export function queueFin(s: GameState, k: FinKind, id: string, p: string): void {
  const c: Ctx = { power: id, prov: p };
  c.o = rollOpening(s, `fin_${k}`, OPENS[k], c);
  s.flags.finDone = (s.flags.finDone ?? 0) | BIT[k];
  s.flags.finAt = now(s);
  foreignOf(s, id).lastAt = absMonth(s);
  s.pending.push({ eventId: `fin_${k}`, ctx: c });
}

// —— the openings ——
const OPENS: Record<FinKind, Opening[]> = {
  levy: [
    { ok: (s, c) => ruled(s, c) && !chiefly(c), text: (s, c) => `Envoys of ${ruler(s, c)} come to your tribunal at ${seatOf(s, c)}. ${cap1(his(s, c))} foot and ${his(s, c)} horse are ready, they say, armed and drilled, and ${he(s, c)} will send them to march under your orders for as long as you need them${warIn(s, prov(c)) ? ', now that Rome is at war in your province' : ''}.` },
    { ok: (s, c) => ruled(s, c) && !chiefly(c), text: (s, c) => `A letter comes to ${seatOf(s, c)} from ${ruler(s, c)}, sealed with ${his(s, c)} ring: ${he(s, c)} hears that the governor of ${provN(s, c)} may need men, and offers ${his(s, c)} whole levy, foot and horse, under your command.` },
    { ok: (s, c) => !ruled(s, c) || chiefly(c), text: (s, c) => `${POWER_DEFS[pid(c)]?.kind === 'tribes' ? `Chiefs of ${people(c)} ride in to ${seatOf(s, c)}` : `Envoys of ${people(c)} come to your tribunal at ${seatOf(s, c)}`} with an offer: their young men will come, horse and foot, to serve Rome's governor for pay and a share of the plunder${warIn(s, prov(c)) ? ', and there is a war in your province to serve in' : ''}.` },
  ],
  plot: [
    { text: (s, c) => `A rider comes to ${seatOf(s, c)} in the night from the court of ${ruler(s, c)}: men of ${his(s, c)} own court are plotting against ${his(s, c)} life, and ${he(s, c)} asks the governor of ${provN(s, c)}, as a friend of the Roman people, for Rome's protection.` },
    { text: (s, c) => `${cap1(ruler(s, c))} comes to your camp in person, with a small escort and a tablet of names: the men who mean to put another on ${his(s, c)} throne. ${cap1(he(s, c))} asks what Rome will do for a friend.` },
  ],
  lend: [
    { text: (s, c) => `A man with letters from Rome waits for you at ${seatOf(s, c)}: the agent of a great house, which has lent ${ruler(s, c)} money at four in the hundred a month. The payments have stopped. He asks what other governors have given such men: a troop of horse, to help him collect.` },
    { text: (s, c) => `After the assizes an agent of a Roman lender asks for a word. ${cap1(ruler(s, c))} owes his principal more than a year of ${his(s, c)} revenues, at four in the hundred a month, and pays nothing. He wants horsemen, and the governor's letter.` },
  ],
  march: [
    { text: (s, c) => `Word comes to ${seatOf(s, c)}: ${ruler(s, c)} has sent ${his(s, c)} horsemen over ${his(s, c)} border after robbers ${his(s, c)} neighbours sheltered, and burned their stronghold. ${cap1(he(s, c))} asked no one's leave, neither yours nor Rome's.` },
    { text: (s, c) => `Two embassies wait in your antechamber at ${seatOf(s, c)}. One is from ${ruler(s, c)}, who has carried a war over ${his(s, c)} border against robbers and the neighbours who hid them; the other is from those neighbours, who want Rome to punish ${him(s, c)}.` },
  ],
};
/** Under the Principate, Caesar hears of it; under the Republic, the Senate. */
const rome = (s: GameState): string => (imperialNames(s) && s.princepsId !== s.playerId ? 'Caesar' : 'the Senate');

const EV: Record<string, EventDef> = {
  fin_levy: {
    id: 'fin_levy', image: '⚔',
    title: (s, c) => (ruled(s, c) && kingly(s, c) ? `A ${cap1(rank(s, c))}'s Levy` : 'A Levy from Beyond the Border'),
    valid: (s, c) => live(s, c),
    text: (s, c) => `${openingText(OPENS.levy, s, c)}\n\nAn army of friends is an army all the same: it must be fed, and it does not always love the soldiers it marches beside.`,
    options: [
      { label: 'Take the whole levy into your camp.',
        blocked: costBlock(LEVY.grain),
        hint: (s, c) => fx.join(`−${den(LEVY.grain)} for their grain`, courtHint(LEVY.takeYou, LEVY.takeAtt), warIn(s, prov(c)) ? `the war in your province ${sgn(LEVY.takeWar)}` : `the province's unrest ${sgn(LEVY.takeUnrest)}`, `and a ${pct(LEVY.quarrel)} chance their men and your soldiers quarrel over plunder and precedence (${ranks(s)} loyalty ${sgn(LEVY.quarrelLoyalty)})`),
        effect: (s, c) => {
          const whose = ruled(s, c) && !chiefly(c) ? `The ${rank(s, c)}'s men` : POWER_DEFS[pid(c)]?.kind === 'tribes' ? 'The chiefs\' men' : 'Their men';
          const head = fx.join(`${whose} march in under their own standards and pitch their tents beside your own men's`, fx.money(s, -LEVY.grain), court(s, c, LEVY.takeYou, LEVY.takeAtt), warIn(s, prov(c)) ? war(s, c, LEVY.takeWar) : province(s, c, 'unrest', LEVY.takeUnrest));
          const sends = !ruled(s, c) ? 'send their young men' : chiefly(c) ? `sends ${his(s, c)} young men` : `sends ${his(s, c)} levy`;
          log(s, `${cap1(ruler(s, c))} ${sends} to serve under the governor of ${provN(s, c)}.`, 'world');
          if (fx.roll(s, LEVY.quarrel)) return fx.join(head, 'Within a month there is a brawl over a mule and a girl, and two of your men are dead', loyalty(s, LEVY.quarrelLoyalty));
          return fx.join(head, 'They keep their own camp and their own quarrels, and do what they are told.');
        } },
      { label: 'Take only the horse.',
        blocked: costBlock(LEVY.horse),
        hint: (s) => fx.join(`−${den(LEVY.horse)} for fodder and pay`, courtHint(LEVY.horseYou, LEVY.horseAtt), `${ranks(s)} loyalty ${sgn(LEVY.horseLoyalty)}: horsemen to scout spare the legionaries the work`),
        effect: (s, c) => fx.join('The horsemen come in by squadrons and take the scouting off your men\'s hands', fx.money(s, -LEVY.horse), court(s, c, LEVY.horseYou, LEVY.horseAtt), loyalty(s, LEVY.horseLoyalty)) },
      { label: 'Thank them, and send the men home.',
        hint: () => fx.join(`Dignitas ${sgn(LEVY.sendDig)}: Rome's legions need no one's help`, courtHint(LEVY.sendYou)),
        effect: (s, c) => fx.join(`You thank the envoys, praise ${ruled(s, c) && !chiefly(c) ? `${his(s, c)} loyalty` : 'their courage'}, and send them home. Rome, you tell them, will call when it needs its friends`, fx.dignitas(s, LEVY.sendDig), court(s, c, LEVY.sendYou)) },
    ],
  },
  fin_plot: {
    id: 'fin_plot', image: '🗡',
    title: () => 'A Plot at a Friendly Court',
    valid: (s, c) => live(s, c) && ruled(s, c),
    text: (s, c) => `${openingText(OPENS.plot, s, c)}\n\nThe court sits ${atCourt(s, c)}, beyond your border. A governor's army at the frontier has kept kings on their thrones before; so has a governor's letter.`,
    options: [
      { label: 'March to the border, where the plotters can see your eagles.',
        blocked: costBlock(PLOT.march),
        hint: () => fx.join(`−${den(PLOT.march)} for the march`, `${pct(PLOT.marchOdds)}: the plotters lose heart (Dignitas ${sgn(PLOT.marchDig)}, ${courtHint(PLOT.marchYou, PLOT.marchAtt)})`, `else the plot breaks before you arrive, and blood is shed at court (${courtHint(PLOT.lateYou, PLOT.lateAtt)})`),
        effect: (s, c) => {
          const cost = fx.money(s, -PLOT.march);
          if (fx.roll(s, PLOT.marchOdds)) {
            log(s, `The governor of ${provN(s, c)} brings his army to the border, and a plot against ${ruler(s, c)} comes to nothing.`, 'world');
            return fx.join(`You camp on the border with your legions in full view. Within a week the plotters' leader has left the kingdom, and ${ruler(s, c)} writes to call you the saviour of ${his(s, c)} house`, cost, fx.dignitas(s, PLOT.marchDig), court(s, c, PLOT.marchYou, PLOT.marchAtt));
          }
          return fx.join(`The plotters strike before you reach the border. ${cap1(ruler(s, c))} survives, but men die in ${his(s, c)} palace, and ${his(s, c)} court asks where Rome's army was`, cost, court(s, c, PLOT.lateYou, PLOT.lateAtt));
        } },
      { label: 'Write to the plotters\' leader that Rome is watching.',
        hint: (s) => fx.join(`Oratory check (${pct(warnOdds(s))}): he takes the warning and leaves the court (${courtHint(PLOT.warnYou, PLOT.warnAtt)})`, `or he laughs at a letter (${courtHint(PLOT.warnFailYou)})`),
        effect: (s, c) => {
          if (fx.roll(s, warnOdds(s))) return fx.join('Your letter is short and very polite, and says what a Roman army a few days away can do. The man it was written to finds he has business abroad', court(s, c, PLOT.warnYou, PLOT.warnAtt));
          return fx.join(`The plotters read your letter aloud at their table and laugh. ${cap1(ruler(s, c))} keeps ${his(s, c)} throne by ${his(s, c)} own guards, and does not thank you for it`, court(s, c, PLOT.warnFailYou));
        } },
      { label: 'A king\'s quarrels with his own court are his own.',
        labelFn: (s, c) => `${cap1(an(rank(s, c)))}'s quarrels with ${his(s, c)} own court are ${his(s, c)} own.`,
        hint: () => cap1(courtHint(PLOT.aloofYou, PLOT.aloofAtt)),
        effect: (s, c) => fx.join(`You send the messenger back with your good wishes and nothing else. ${cap1(ruler(s, c))} survives, and remembers who would not help`, court(s, c, PLOT.aloofYou, PLOT.aloofAtt)) },
    ],
  },
  fin_lend: {
    id: 'fin_lend', image: '💰',
    title: () => 'The Lender\'s Horsemen',
    valid: (s, c) => live(s, c) && ruled(s, c),
    text: (s, c) => `${openingText(OPENS.lend, s, c)}\n\nThe house behind him has friends in ${rome(s) === 'Caesar' ? 'Caesar\'s household' : 'the Senate'}, and long memories. So has ${an(rank(s, c))}.`,
    options: [
      { label: 'Lend him a troop of horse.',
        hint: () => fx.join(`Influence ${sgn(LEND.horseInf)}: the great house in Rome is grateful`, courtHint(LEND.horseYou, LEND.horseAtt), `and a ${pct(LEND.blood)} chance the horsemen go too far and the story reaches Rome (Dignitas ${sgn(LEND.bloodDig)}, the province's regard for you ${sgn(LEND.bloodRep)})`),
        effect: (s, c) => {
          const head = fx.join('The horsemen ride out with the agent and his ledgers', fx.influence(s, LEND.horseInf), court(s, c, LEND.horseYou, LEND.horseAtt));
          if (fx.roll(s, LEND.blood)) return fx.join(head, `They shut the ${rank(s, c)}'s council in its hall until it pays, and some of the old men inside die of hunger before it does. The story reaches Rome before your despatches`, fx.dignitas(s, LEND.bloodDig), province(s, c, 'rep', LEND.bloodRep));
          return fx.join(head, 'The money is found, a little at a time, and the great house writes to thank you.');
        } },
      { label: 'Press the debtor by letter, as a governor may.',
        hint: () => fx.join(`${pct(LEND.pressOdds)}: part of the debt is paid (Influence ${sgn(LEND.pressInf)}, ${courtHint(LEND.pressYou)})`, `else nothing is paid, and the lender's principal thinks you lukewarm (Influence ${sgn(LEND.pressFailInf)})`),
        effect: (s, c) => {
          if (fx.roll(s, LEND.pressOdds)) return fx.join(`${cap1(ruler(s, c))} answers your letter with excuses and a first instalment, and the agent goes away half content`, fx.influence(s, LEND.pressInf), court(s, c, LEND.pressYou));
          return fx.join(`${cap1(ruler(s, c))} answers that ${his(s, c)} treasury is empty, which may be true. The agent writes to Rome that the governor did nothing`, fx.influence(s, LEND.pressFailInf));
        } },
      { label: 'Refuse: Rome\'s horse do not collect private debts.',
        hint: () => fx.join(`Influence ${sgn(LEND.refuseInf)}: the great house is offended`, `Dignitas ${sgn(LEND.refuseDig)}`, courtHint(LEND.refuseYou, LEND.refuseAtt)),
        effect: (s, c) => fx.join('You tell the agent that a Roman governor\'s horsemen are not debt collectors, and that your edict allows one in the hundred a month, not four. He leaves to write letters', fx.influence(s, LEND.refuseInf), fx.dignitas(s, LEND.refuseDig), court(s, c, LEND.refuseYou, LEND.refuseAtt)) },
    ],
  },
  fin_march: {
    id: 'fin_march', image: '🏹',
    title: (s, c) => (kingly(s, c) ? `A ${cap1(rank(s, c))} Marches Without Leave` : 'A Friend of Rome Marches Without Leave'),
    valid: (s, c) => live(s, c) && ruled(s, c),
    text: (s, c) => `${openingText(OPENS.march, s, c)}\n\nA friend of Rome may not make war on ${his(s, c)} own account. Whether this was war, or only a hunt for robbers, is for you to say before ${rome(s)} says it for you.`,
    options: [
      { label: 'Approve it after the fact: the robbers had it coming.',
        hint: (s) => fx.join(cap1(courtHint(MARCH.leaveYou, MARCH.leaveAtt)), `and a ${pct(MARCH.complaint)} chance the neighbours' complaint reaches ${rome(s)} (Influence ${sgn(MARCH.complaintInf)}, Dignitas ${sgn(MARCH.complaintDig)}${reigningPrinceps(s) ? `, Caesar's opinion ${sgn(MARCH.complaintCaesar)}` : ''})`),
        effect: (s, c) => {
          const head = fx.join(`You write that ${ruler(s, c)} acted with your knowledge, against robbers, and that the matter is closed`, court(s, c, MARCH.leaveYou, MARCH.leaveAtt));
          if (!fx.roll(s, MARCH.complaint)) return fx.join(head, 'The neighbours grumble, and nothing comes of it.');
          const pr = reigningPrinceps(s);
          if (pr) addOpinion(pr, MARCH.complaintCaesar, 'a client king\'s march approved');
          return fx.join(head, `But the neighbours' envoy goes to ${rome(s)} with his complaint, and a letter comes back asking why a governor lets friends of Rome make war as they please`, fx.influence(s, MARCH.complaintInf), fx.dignitas(s, MARCH.complaintDig), pr ? `Caesar's opinion ${sgn(MARCH.complaintCaesar)}` : '');
        } },
      { label: 'Order him back across his border.',
        labelFn: (s, c) => `Order ${him(s, c)} back across ${his(s, c)} border.`,
        hint: () => fx.join(`Dignitas ${sgn(MARCH.orderDig)}: Rome's word is obeyed`, courtHint(MARCH.orderYou, MARCH.orderAtt)),
        effect: (s, c) => fx.join(`${cap1(ruler(s, c))} obeys your letter, and ${his(s, c)} horsemen ride home with their plunder and their grievance`, fx.dignitas(s, MARCH.orderDig), court(s, c, MARCH.orderYou, MARCH.orderAtt)) },
      { label: 'Write to Rome, and let Rome decide.',
        hint: () => fx.join(`Influence ${sgn(MARCH.askInf)}: Rome likes to be asked`, courtHint(MARCH.askYou)),
        effect: (s, c) => fx.join(`You send both embassies' letters to ${rome(s)} with your own, and wait. ${cap1(ruler(s, c))} thinks a friend would have decided for ${him(s, c)}`, fx.influence(s, MARCH.askInf), court(s, c, MARCH.askYou)) },
    ],
  },
};
Object.assign(EVENTS, EV);
