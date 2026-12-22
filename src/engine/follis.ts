// The late senator's purse (AD 320–410). Constantine made the rich men of the empire praetors and charged them for the
// honour, and laid a yearly tax on their estates that he called the "purse", the follis (Zosimus 2.38.3-4): senators
// paid 8, 4 or 2 folles a year by the size of their land (Hesychius of Miletus fr. 5; two folles the least, Codex
// Theodosianus 6.2.13 of 383), and from 393 a man too poor for two could pay seven solidi instead (CTh 6.2.15). Senators
// of modest means schemed to be entered in the lowest grade. The praetorship was now a bill for games: the Senate named a
// senator's son to it as much as ten years ahead, boys among them, and he could not refuse; if he failed to give them,
// the officials took half as much again as the games would have cost, and only a man who truly could not pay was let
// off (CTh 6.4.13, 6.4.22). Symmachus, "a senator of middling wealth", spent 2,000 lb of gold on his son's seven days of
// praetorian games in 401, Petronius Maximus 4,000 and the young Probus 1,200 (Olympiodorus fr. 44); Symmachus wrote to
// friends across the empire for bears and Spanish horses, and the twenty-nine Saxon prisoners he bought to fight at his
// son's games strangled one another in their cells (Symmachus, Ep. 2.46). And at each accession and fifth anniversary
// the Senate offered the emperor "voluntary" gold, the aurum oblaticium, assessed among its members: the young Symmachus
// carried it to Valentinian at Trier in 368/9 with a panegyric (Symmachus, Or. 1). Constantine kept his twentieth year in
// 325-6 and his thirtieth in 335-6; Constantius II ended his thirtieth at Arles in 353 (Ammianus 14.5.1). The follis
// itself outlived these years (Marcian abolished it); this module covers 320 to 410, when Alaric took Rome.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import * as fx from './effects';
import { addOpinion, age, fmtMoney, hasHeld, lastHeld, log, netWorth, player, shortName, yearLabel } from './util';
import { isPrinceps, reigningPrinceps } from './court';

type Ctx = Record<string, string | number>;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const dn = (n: number) => fmtMoney(n);
const round = (n: number, to: number) => Math.round(n / to) * to;
const cash = (s: GameState) => Math.max(0, s.player.money);

/** a man of a senatorial house: a senator, or born to a house of senatorial rank (prestige 40+, as in engine/imperial.ts) */
const senatorial = (s: GameState) => player(s).senator || (s.families[s.playerFamilyId]?.prestige ?? 0) >= 40;
/** AD 320–410, under an emperor who is not you, for a grown man of a senatorial house */
const open = (s: GameState) => s.year >= 320 && s.year <= 410 && s.era === 'principate' && !isPrinceps(s) && senatorial(s) && age(s, player(s)) >= 18;

/** months between any two of this module's scenes */
const SPACING = 12;
const CROWN_CHANCE = 0.12;
const PRAETOR_CHANCE = 0.015;

// ——— the son's praetorship ———
/** the games a designated praetor cannot get out of: the least the law will accept */
export const MINIMUM_GAMES = 6_000;
/** splendid games: a quarter of what you have, at least 60,000 */
export const splendidCost = (s: GameState) => Math.max(60_000, round(cash(s) * 0.25, 1000));
/** decent games: 8% of what you have, at least 20,000 */
export const decentCost = (s: GameState) => Math.max(20_000, round(cash(s) * 0.08, 1000));
/** the chance the beasts (and the prisoners) die before the show: far-fetched animals die more often */
export const BEAST_RISK = { splendid: 0.3, decent: 0.15 } as const;
/** Pleading poverty: a man who could pay the least games is made to pay half as much again (or all he has); one who
 *  truly cannot is excused (CTh 6.4.13, 6.4.22). */
export const PLEA_FINE = round(MINIMUM_GAMES * 1.5, 100);
export function pleaFine(s: GameState): number {
  if (s.player.money < MINIMUM_GAMES) return 0;
  return Math.min(Math.floor(cash(s) / 100) * 100, PLEA_FINE);
}

const named = (s: GameState) => (s.sflags.follisSons ?? '').split(',').filter(Boolean);
/** the eldest son of the house aged 10 to 20 whose praetorship has not yet come round */
export function praetorSon(s: GameState): Person | undefined {
  const done = named(s);
  return player(s).childrenIds.map((id) => s.people[id])
    .filter((p): p is Person => !!p?.alive && p.gender === 'm' && !p.exiled && p.familyId === s.playerFamilyId && age(s, p) >= 10 && age(s, p) <= 20 && !done.includes(p.id) && !hasHeld(p, 'praetor'))
    .sort((a, b) => a.birthYear - b.birthYear || a.birthMonth - b.birthMonth)[0];
}

// ——— the follis ———
/** the grades of the senatorial roll: eight, four or two folles, and from 393 seven solidi for the poorest */
export type Grade = 'f8' | 'f4' | 'f2' | 's7';
const ORDER: Grade[] = ['f8', 'f4', 'f2', 's7'];
/** a follis in this game's denarii, and a solidus */
export const FOLLIS = 400;
export const SOLIDUS = 40;
export const gradeTax = (g: Grade) => (g === 's7' ? 7 * SOLIDUS : Number(g.slice(1)) * FOLLIS);
export const gradeName = (g: Grade) => (g === 's7' ? 'seven solidi' : `${({ f8: 'eight', f4: 'four', f2: 'two' } as const)[g]} folles`);
export const lowestGrade = (s: GameState): Grade => (s.year >= 393 ? 's7' : 'f2');
/** where your land puts you on the roll */
export function gradeOf(s: GameState): Grade {
  const w = netWorth(s);
  if (w >= 500_000) return 'f8';
  if (w >= 150_000) return 'f4';
  return s.year >= 393 && w < 40_000 ? 's7' : 'f2';
}
const oneLower = (s: GameState, g: Grade): Grade => ORDER[Math.min(ORDER.indexOf(g) + 1, ORDER.indexOf(lowestGrade(s)))];
/** what the lowest grade would save you each year */
export const saving = (s: GameState) => gradeTax(gradeOf(s)) - gradeTax(lowestGrade(s));
/** the clerk wants a year's difference */
export const bribeCost = (s: GameState) => Math.max(200, saving(s));
/** the chance the magister census checks the clerk's roll against the land registers */
export const EXPOSE = 0.25;
/** caught: three years' difference as a fine */
export const exposeFine = (s: GameState) => 3 * saving(s);
export const APPEAL_INFLUENCE = 3;
/** a friend at court: a senator of another house who thinks well of you (opinion 20+), the warmest first */
export function courtFriend(s: GameState): Person | undefined {
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== s.princepsId && p.opinion >= 20)
    .sort((a, b) => b.opinion - a.opinion || (a.id < b.id ? -1 : 1))[0];
}
/** the chance his word at court gets you a lawful reduction: the more he likes you, the harder he asks */
export const appealOdds = (s: GameState) => { const f = courtFriend(s); return f ? clamp(0.25 + f.opinion / 200, 0.25, 0.75) : 0.25; };
/** Every senatorial house goes on the roll, the poorest at the lowest grade (two folles was the least, CTh 6.2.13):
 *  a house not yet entered is entered; one entered is looked at again every twelve years if its land has changed grade. */
function censusDue(s: GameState): boolean {
  const g = s.sflags.follisGrade as Grade | undefined;
  const t = gradeOf(s), low = lowestGrade(s), since = s.stats.monthsPlayed - (s.flags.follisCensusAt ?? -9999);
  if (!g) return since >= 24;
  return since >= 144 && (t !== low || g !== t);
}
/** What the January follis takes: the grade's sum, or what is in the strongbox if that is less. */
export const follisPaid = (s: GameState, g: Grade) => Math.min(gradeTax(g), cash(s));
/** every January the house on the roll pays its grade; what it cannot pay goes on the arrears the treasury remits */
function payFollis(s: GameState): void {
  const g = s.sflags.follisGrade as Grade | undefined;
  if (!g || s.month !== 0 || s.flags.follisPaid === s.year) return;
  s.flags.follisPaid = s.year;
  // off the roll: the years this module covers are over, or you are the emperor, or no longer of senatorial rank
  if (s.year > 410 || isPrinceps(s) || !senatorial(s)) { delete s.sflags.follisGrade; return; }
  if (player(s).exiled) return;
  const due = gradeTax(g), paid = follisPaid(s, g);
  s.player.money -= paid;
  if (paid >= due) { log(s, `The follis, the senators' tax on their land: ${gradeName(g)} for the year, −${dn(due)} denarii.`, 'info'); return; }
  log(s, `The follis, the senators' tax on their land: ${gradeName(g)} for the year, ${dn(due)} denarii. ${paid ? `Your strongbox holds only ${dn(paid)}, and the officials take it (−${dn(paid)} denarii)` : 'Your strongbox is empty, and the officials go away with nothing (0 denarii)'}; the other ${dn(due - paid)} go down as arrears, which the treasury writes off every few years.`, 'bad');
}

// ——— the Senate's gold ———
const ANNIV: Record<number, string> = { 5: 'quinquennalia', 10: 'decennalia', 20: 'vicennalia', 30: 'tricennalia' };
const ORDINAL: Record<number, string> = { 5: 'fifth', 10: 'tenth', 20: 'twentieth', 30: 'thirtieth' };
/** the famous emperors count their years from their real accession, not from the year the game seated them */
const ACCESSION: Record<string, number> = { constantine: 306, constantius_ii: 324, constans: 333, valentinian: 364, gratian: 367, valentinian_ii: 375, theodosius: 379, honorius: 393 };
/** The anniversary an emperor keeps this year (5, 10, 20 or 30), or 0: the vows were opened at the start of the year
 *  of the anniversary and closed at its end, so either calendar year counts. */
export function anniversary(s: GameState, e: Person): number {
  const from = (e.hist ? ACCESSION[e.hist] : undefined) ?? lastHeld(e, 'princeps');
  if (from === undefined) return 0;
  const n = s.year - from;
  for (const N of [5, 10, 20, 30]) if (n === N - 1 || n === N) return N;
  return 0;
}
/** your share of the Senate's gold: a fiftieth of what you have, at least 1,000 */
export const crownShare = (s: GameState) => Math.max(1000, round(cash(s) * 0.02, 100));
/** half your share, or what you have if it is less */
export const crownLess = (s: GameState) => Math.min(round(crownShare(s) / 2, 100), Math.floor(cash(s) / 100) * 100);

export function follisMonthly(s: GameState): void {
  if (s.gameOver) return;
  payFollis(s);
  const pc = player(s);
  if (s.pending.length || pc.exiled || !open(s)) return;
  const now = s.stats.monthsPlayed;
  if (s.flags.follisAt !== undefined && now - s.flags.follisAt < SPACING) return;
  // the emperor's fifth, tenth, twentieth or thirtieth year: the Senate's gold
  const e = reigningPrinceps(s);
  const n = e ? anniversary(s, e) : 0;
  if (e && n && s.sflags.follisCrown !== `${e.id}:${n}` && chance(s, CROWN_CHANCE)) {
    s.sflags.follisCrown = `${e.id}:${n}`; s.flags.follisAt = now;
    s.pending.push({ eventId: 'follis_crown', ctx: { emp: e.id, n } });
    return;
  }
  // a son's year as praetor comes round
  const son = praetorSon(s);
  if (son && (s.flags.follisPraetorAt === undefined || now - s.flags.follisPraetorAt >= 36) && chance(s, PRAETOR_CHANCE)) {
    s.sflags.follisSons = [...named(s), son.id].join(','); s.flags.follisPraetorAt = now; s.flags.follisAt = now;
    s.pending.push({ eventId: 'follis_praetor', ctx: { son: son.id } });
    return;
  }
  // the census office enters (or re-enters) your land on the roll
  if (censusDue(s) && s.player.inRome && chance(s, s.sflags.follisGrade ? 0.005 : 0.01)) {
    s.flags.follisCensusAt = now; s.flags.follisAt = now;
    s.pending.push({ eventId: 'follis_census', ctx: {} });
  }
}

const SON = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.son)];
const sonName = (s: GameState, c: Ctx) => { const p = SON(s, c); return p ? shortName(p) : 'your son'; };
const EMP = (s: GameState, c: Ctx): Person | undefined => { const e = s.people[String(c.emp)]; return e?.alive ? e : undefined; };
const empName = (s: GameState, c: Ctx) => { const e = EMP(s, c); return e ? shortName(e) : 'the emperor'; };
const op = (p: Person | undefined, n: number, why: string): string => {
  if (!p || !n) return '';
  addOpinion(p, n, why);
  return `${shortName(p)} ${n > 0 ? '+' : '−'}${Math.abs(n)}`;
};
/** He has been praetor: the Senate will not name him again (engine/praetura.ts). */
const sat = (s: GameState, p: Person | undefined): string => { if (p && !hasHeld(p, 'praetor')) { p.offices.push({ office: 'praetor', year: s.year }); p.senator = true; } return ''; };
const pay = (s: GameState, n: number) => (n > 0 ? fx.money(s, -n) : '');
const owe = (n: number) => (n > 0 ? `−${dn(n)} denarii` : 'nothing (0 denarii)');
const entered = (g: Grade) => `Entered at ${gradeName(g)}: −${dn(gradeTax(g))} denarii every January`;

const EV: Record<string, EventDef> = {
  follis_praetor: {
    id: 'follis_praetor', image: '🏟', title: (s, c) => (SON(s, c) ? `The games of ${shortName(SON(s, c)!)}` : 'A praetor\'s games'),
    valid: (s, c) => { const p = SON(s, c); return !!p?.alive && !p.exiled && p.familyId === s.playerFamilyId && !isPrinceps(s); },
    text: (s, c) => {
      const p = SON(s, c);
      const a = p ? age(s, p) : 15;
      const boy = a <= 12 ? ` He is ${a}: he will sit in the magistrate's chair with his feet off the ground, and drop the white cloth that starts the races.` : ` He is ${a}, and has been practising the drop of the white cloth that starts the races.`;
      const symm = s.year >= 399 && s.year <= 401 ? ' Old Symmachus has been writing for two years to every friend he has, for bears, for Spanish horses, even for crocodiles, for his own son\'s games; men say he will spend two thousand pounds of gold.' : '';
      return `Years ago the Senate put the name of your son ${sonName(s, c)} on its list of praetors to come, and this is his year.${boy} A praetor in this age judges nothing: he gives seven days of games, at his family's cost, and the law does not let him refuse. If the games are not given, the officials take half as much again as they would have cost; only a man who truly cannot pay is let off.${symm} Your steward has drawn up three budgets, and a fourth sheet headed with the word "poverty".`;
    },
    options: [
      { label: 'Splendid games: horses from Spain, bears from the Danube, prisoners to fight.', hint: (s, c) => `−${dn(splendidCost(s))} denarii; dignitas +8, popularity +10, ${sonName(s, c)} +10; ${pct(BEAST_RISK.splendid)} the beasts and the prisoners die before the show (popularity +4 instead of +10)`,
        blocked: (s) => (s.player.money < splendidCost(s) ? `You need ${dn(splendidCost(s))} denarii` : null),
        effect: (s, c) => {
          const cost = splendidCost(s), p = SON(s, c);
          const died = chance(s, BEAST_RISK.splendid);
          if (p) s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} gave the praetorian games of his son ${shortName(p)}, and Rome talked of them for a year.`);
          return fx.join(died ? 'The bears come in skin and bone, and the night before the show the prisoners strangle one another in their cells. The horses run, and the crowd forgives you most of it' : 'Seven days that Rome will talk of until the next ones: Spanish horses in the Circus, bears in the arena, and gold thrown to the crowd',
            fx.money(s, -cost), fx.dignitas(s, 8), fx.popularity(s, died ? 4 : 10), sat(s, SON(s, c)), op(p, 10, 'He gave me splendid games'));
        } },
      { label: 'Decent games: horses from your own estates, bears from Dalmatia, the usual actors.', hint: (s, c) => `−${dn(decentCost(s))} denarii; dignitas +3, popularity +4, ${sonName(s, c)} +5; ${pct(BEAST_RISK.decent)} the bears die at sea (popularity +2 instead of +4)`,
        blocked: (s) => (s.player.money < decentCost(s) ? `You need ${dn(decentCost(s))} denarii` : null),
        effect: (s, c) => {
          const cost = decentCost(s);
          const died = chance(s, BEAST_RISK.decent);
          return fx.join(died ? 'The bears die at sea, and the arena makes do with dogs and a lion past his best' : 'Good, respectable games, the kind the Senate expects of your house',
            fx.money(s, -cost), fx.dignitas(s, 3), fx.popularity(s, died ? 2 : 4), sat(s, SON(s, c)), op(SON(s, c), 5, 'He gave me decent games'));
        } },
      { label: 'The least the law will accept.', hint: (s, c) => `−${dn(MINIMUM_GAMES)} denarii; dignitas −1, popularity −2, ${sonName(s, c)} −3`,
        blocked: (s) => (s.player.money < MINIMUM_GAMES ? `You need ${dn(MINIMUM_GAMES)} denarii` : null),
        effect: (s, c) => fx.join('Seven thin days: a few races, some tired acrobats and no beasts at all. The crowd whistles at your son\'s name', fx.money(s, -MINIMUM_GAMES), fx.dignitas(s, -1), fx.popularity(s, -2), sat(s, SON(s, c)), op(SON(s, c), -3, 'He gave me mean games')) },
      { label: 'Plead poverty before the Senate.', hint: (s, c) => (pleaFine(s) ? `Dignitas −4, ${sonName(s, c)} −8; you could pay the least games, so the law takes half as much again${pleaFine(s) < PLEA_FINE ? ', all you have' : ''}: −${dn(pleaFine(s))} denarii` : `Dignitas −4, ${sonName(s, c)} −8; you truly cannot pay the ${dn(MINIMUM_GAMES)} of the least games, so the Senate excuses him: no fine (0 denarii)`),
        effect: (s, c) => {
          const fine = pleaFine(s);
          return fx.join(fine ? 'The Senate hears your plea, does not believe a word of it, and sends the officials to your house' : 'The Senate looks at your accounts and excuses him, and every senator knows why',
            pay(s, fine), fx.dignitas(s, -4), op(SON(s, c), -8, 'He shamed me before the Senate'));
        } },
    ],
  },
  follis_census: {
    id: 'follis_census', image: '📜', title: () => 'The follis',
    valid: (s) => !isPrinceps(s) && senatorial(s),
    text: (s) => {
      const g = gradeOf(s), f = courtFriend(s);
      // in the lowest grade already, there is nothing lower to buy or ask for
      const clerk = g === lowestGrade(s)
        ? ' Your land puts you in the lowest grade already, and the clerk who brings the paper, a freedman in a new cloak, has nothing to sell you.'
        : ` The clerk who brings the paper, a freedman in a new cloak, lets it be known that the roll is not sealed until the Kalends, and that gentlemen of your quality are often entered lower.${f ? ` And your friend ${shortName(f)} has the ear of men at court.` : ''}`;
      return `The census office of the Senate is going through the roll of senatorial estates, and its clerks have been over yours with their registers. They have entered you at ${gradeName(g)}: the follis, ${dn(gradeTax(g))} denarii a year, due every January for as long as your house holds its land and its rank.${s.year >= 393 ? ' Since the law of 393 the poorest senators may pay seven solidi a year instead.' : ' The lowest grade is two folles.'}${clerk}`;
    },
    options: [
      { label: 'Pay what the roll says.', hint: (s) => `Entered at ${gradeName(gradeOf(s))}: −${dn(gradeTax(gradeOf(s)))} denarii every January`,
        effect: (s) => { const g = gradeOf(s); s.sflags.follisGrade = g; return fx.join('You sign the roll and send the clerk away with nothing but a cup of wine', entered(g)); } },
      { label: 'Slip the clerk something to be entered in the lowest grade.', hint: (s) => `−${dn(bribeCost(s))} denarii to the clerk; the follis falls from ${dn(gradeTax(gradeOf(s)))} to ${dn(gradeTax(lowestGrade(s)))} a year (${dn(saving(s))} kept each year); ${pct(EXPOSE)} it comes out: entered at ${gradeName(gradeOf(s))} after all, a fine of ${dn(exposeFine(s))} denarii and dignitas −4`,
        blocked: (s) => (gradeOf(s) === lowestGrade(s) ? 'You are already in the lowest grade.' : s.player.money < bribeCost(s) ? `You need ${dn(bribeCost(s))} denarii` : null),
        effect: (s) => {
          const g = gradeOf(s), low = lowestGrade(s), cost = bribeCost(s), fine = exposeFine(s);
          const m = fx.money(s, -cost);
          if (chance(s, EXPOSE)) { s.sflags.follisGrade = g; return fx.join(m, 'The magister census checks the clerk\'s roll against the land registers and finds your estates entered far below their worth. The clerk is flogged; you are fined', fx.money(s, -fine), fx.dignitas(s, -4), entered(g)); }
          s.sflags.follisGrade = low;
          return fx.join(m, 'The clerk\'s pen slips, as such pens do', entered(low), `${dn(gradeTax(g) - gradeTax(low))} less than your land should pay`);
        } },
      { label: 'Ask a friend at court to speak for you.', labelFn: (s) => { const f = courtFriend(s); return f ? `Ask ${shortName(f)} to speak for you at court.` : 'Ask a friend at court to speak for you.'; },
        hint: (s) => { const f = courtFriend(s), g = gradeOf(s), l = oneLower(s, g); return `Influence −${APPEAL_INFLUENCE}, ${f ? shortName(f) : 'your friend'} −5 (a favour asked); ${pct(appealOdds(s))} a rescript enters you at ${gradeName(l)}, lawfully (${dn(gradeTax(l))} a year instead of ${dn(gradeTax(g))}); otherwise at ${gradeName(g)}`; },
        blocked: (s) => (gradeOf(s) === lowestGrade(s) ? 'You are already in the lowest grade.' : !courtFriend(s) ? 'You have no friend at court: a senator of another house who thinks well of you (opinion 20+).' : s.player.influence < APPEAL_INFLUENCE ? `You need ${APPEAL_INFLUENCE} influence` : null),
        effect: (s) => {
          const f = courtFriend(s), g = gradeOf(s), l = oneLower(s, g), odds = appealOdds(s);
          const cost = fx.join(fx.influence(s, -APPEAL_INFLUENCE), op(f, -5, 'You asked a favour at court'));
          if (chance(s, odds)) { s.sflags.follisGrade = l; return fx.join(`${f ? shortName(f) : 'Your friend'} dines with the right chamberlain, and a rescript comes back from the palace`, cost, entered(l)); }
          s.sflags.follisGrade = g;
          return fx.join('The palace has heard this request from every senator in Rome this year', cost, entered(g));
        } },
    ],
  },
  follis_crown: {
    id: 'follis_crown', image: '💰', title: () => 'The Senate\'s gold',
    valid: (s, c) => !!EMP(s, c) && reigningPrinceps(s)?.id === String(c.emp) && !isPrinceps(s),
    text: (s, c) => {
      const N = Number(c.n) || 10, e = EMP(s, c);
      const trier = e?.hist === 'valentinian' && N === 5 ? ' The young Symmachus is to carry it to Trier, with a speech.' : '';
      return `${e ? shortName(e) : 'The emperor'} keeps his ${ANNIV[N] ?? 'decennalia'} this year, the vows of his ${ORDINAL[N] ?? 'tenth'} year paid and new ones taken, and the Senate will offer him gold, as it does at every accession and every fifth year: the aurum oblaticium, a gift freely offered that every senator must offer. The prefect of the city has made the assessment, and your share is ${dn(crownShare(s))} denarii. The list goes to the palace with every name and every sum beside it.${trier}`;
    },
    options: [
      { label: 'Give three times your share, and head the list.', hint: (s, c) => `−${dn(crownShare(s) * 3)} denarii; ${empName(s, c)} +8; influence +2`,
        blocked: (s) => (s.player.money < crownShare(s) * 3 ? `You need ${dn(crownShare(s) * 3)} denarii` : null),
        effect: (s, c) => { const cost = crownShare(s) * 3; return fx.join('Your name stands first on the list, and is read out first in the palace', fx.money(s, -cost), op(EMP(s, c), 8, 'You gave generously for my anniversary'), fx.influence(s, 2)); } },
      { label: 'Pay your share.', hint: (s, c) => `−${dn(crownShare(s))} denarii; ${empName(s, c)}'s regard unchanged (0)`,
        blocked: (s) => (s.player.money < crownShare(s) ? `You need ${dn(crownShare(s))} denarii` : null),
        effect: (s) => fx.join('Your gold goes into the chest with everyone else\'s', fx.money(s, -crownShare(s))) },
      { label: 'Send half, with a letter about the harvest.', hint: (s, c) => `${owe(crownLess(s))}; ${empName(s, c)} −6`,
        effect: (s, c) => fx.join('The chamberlains read your letter about the harvest, and note the sum', pay(s, crownLess(s)), op(EMP(s, c), -6, 'You gave grudgingly for my anniversary')) },
    ],
  },
};
Object.assign(EVENTS, EV);
