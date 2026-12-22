// The late quaestorship and praetorship (from AD 320). They were no prize any more but a charge on the sons of senators.
// The Senate wrote the names down, fifty men present being enough (Theodosian Code 6.4.9, AD 356), as much as ten years
// before the year itself (6.4.13, 6.4.21-22); quaestor and praetor both gave games, the quaestors in December (the Calendar
// of 354), and boys of sixteen and under held the offices (6.4.1-2: a youth under sixteen was not to be fined for staying
// away). A man who did not appear had the games given at his cost, and paid over and above it; one too poor to pay was let
// off, and the emperor could excuse a man by letter.
//
//   sflags.praetOffice  the office he is down for        flags.praetYear   the year he must hold it
//   sflags.praetFree    the offices he is excused from   flags.praetHid    he has gone to the country and does not answer
//   flags.praetGames    the year of office whose games have been asked for
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { LISTED_FROM, OFFICES, officeship } from '../data/offices';
import { eligibility, leastAge, listed, seatPlayer, winChance } from './elections';
import { decentCost, MINIMUM_GAMES, splendidCost, BEAST_RISK, appealOdds, courtFriend } from './follis';
import { pollYear, sincePolls, votedYear } from './romanYear';
import { chance, randInt } from './rng';
import * as fx from './effects';
import { addYears, age, fmtMoney, hasHeld, log, player, shortName, yearLabel, yearsBetween } from './util';
import { isPrinceps } from './court';
import { streetMan } from './ownClass';
import { isFreedman } from './libertusState';
import { isWard } from './childState';

type Office = 'quaestor' | 'praetor';
type Ctx = Record<string, string | number>;
const dn = (n: number): string => fmtMoney(n);
const pct = (x: number): string => `${Math.round(x * 100)}%`;
const to100 = (n: number): number => Math.round(n / 100) * 100;

/** What the games cost: the quaestor's are the smaller ones, held in December. */
export const gamesCost = (s: GameState, office: string, how: 'splendid' | 'decent' | 'least'): number => {
  const full = how === 'splendid' ? splendidCost(s) : how === 'decent' ? decentCost(s) : MINIMUM_GAMES;
  return office === 'quaestor' ? to100(full / 3) : full;
};
/** Games not given: the officials give them, and take half as much again; never more than a man has. */
export const absentFine = (s: GameState, office: string): number => Math.min(Math.max(0, Math.floor(s.player.money / 100) * 100), to100(gamesCost(s, office, 'least') * 1.5));
/** The least games are beyond him. */
const poor = (s: GameState, office: string): boolean => s.player.money < gamesCost(s, office, 'least');
/** The odds the officers of the census believe a man who pleads a poverty he does not have. */
export const PLEA_ODDS = 0.25;
/** The odds that nobody comes to look for a man who has gone to the country. */
export const HIDE_ODDS = 0.35;
export const EXCUSE_INFLUENCE = 8;
export const ASK_INFLUENCE = 5;
const LAST_NAMED = 50;

const free = (s: GameState, office: string): boolean => (s.sflags.praetFree ?? '').split(',').includes(office);
const excuse = (s: GameState, office: string): void => { s.sflags.praetFree = [...(s.sflags.praetFree ?? '').split(',').filter(Boolean), office].join(','); strike(s); };
const strike = (s: GameState): void => { delete s.sflags.praetOffice; delete s.flags.praetYear; delete s.flags.praetHid; };
const senatorialHouse = (s: GameState): boolean => player(s).senator || (s.families[s.playerFamilyId]?.prestige ?? 0) >= 40;
const open = (s: GameState): boolean => listed(s, 'praetor') && !isPrinceps(s) && !player(s).exiled && !streetMan(s) && !isFreedman(s) && !s.player.soldier;
/** Away on the emperor's business, or in a prison: his year waits for him. */
const absent = (s: GameState): boolean => !!s.player.command || !!s.player.post?.province || !!s.player.staffPost || !!s.sflags.capt;
/** The office he has still to hold, the quaestorship first. */
function owed(s: GameState): Office | undefined {
  const pc = player(s);
  if (['praetor', 'consul', 'princeps'].some((o) => hasHeld(pc, o) || pc.currentOffice === o)) return undefined;
  if (!hasHeld(pc, 'quaestor') && !free(s, 'quaestor')) return 'quaestor';
  return free(s, 'praetor') || pc.currentOffice === 'quaestor' ? undefined : 'praetor';
}
function write(s: GameState, office: Office, year: number): void { s.sflags.praetOffice = office; s.flags.praetYear = year; delete s.flags.praetHid; }

/** The line of "What next?" and of the Career page while his name stands on the list. */
export function praeturaLine(s: GameState): string | undefined {
  if (!open(s)) return undefined;
  const o = s.sflags.praetOffice, y = s.flags.praetYear;
  if (o && y !== undefined && y > s.year) {
    const n = yearsBetween(s.year, y);
    return `The Senate has you down as ${OFFICES[o].name.toLowerCase()} for ${yearLabel(y)}, ${n === 1 ? 'next year' : `${n} years from now`}${s.flags.praetHid ? ', and you have not answered' : ''}. The games will cost ${dn(gamesCost(s, o, 'least'))} denarii at the least, and ${dn(gamesCost(s, o, 'decent'))} if you do not want to be laughed at.`;
  }
  const next = owed(s);
  if (!next || o) return undefined;
  return senatorialHouse(s) ? `No one stands for the ${officeship(next)} now. The Senate names men of your rank to it years ahead, and will come to you.`
    : `No one stands for the ${officeship(next)} now. The Senate names the sons of senators; a man of another house must ask for his place on the list (Actions, Politics).`;
}

/** Each month: a name is written down, a year comes round, the games fall due. */
export function praeturaMonthly(s: GameState): void {
  if (s.gameOver || s.year < LISTED_FROM - 1) return;
  const pc = player(s);
  const o = s.sflags.praetOffice as Office | undefined;
  // his year of office: a quaestor's games are in December, a praetor's when the year opens
  if (pc.currentOffice && (pc.currentOffice === 'quaestor' || pc.currentOffice === 'praetor') && s.year >= LISTED_FROM && s.flags.praetGames !== s.year && s.month >= (pc.currentOffice === 'quaestor' ? 11 : 0)) {
    s.flags.praetGames = s.year;
    if (s.flags.praetHid) {
      const cost = absentFine(s, pc.currentOffice);
      delete s.flags.praetHid;
      log(s, `The officials found you on your estate. They gave your games for you, and sent you the account with half as much again on top: ${fx.join(fx.money(s, -cost), fx.dignitas(s, -3))}.`, 'bad');
    } else s.pending.push({ eventId: 'praet_games', ctx: { office: pc.currentOffice } });
    return;
  }
  if (!open(s)) { if (o && !listed(s, 'praetor')) strike(s); else if (o && (pc.exiled || isPrinceps(s))) strike(s); return; }
  if (o && s.flags.praetYear !== undefined) {
    if (s.flags.praetYear <= s.year) { if (pc.currentOffice === o || hasHeld(pc, o)) { delete s.sflags.praetOffice; delete s.flags.praetYear; } else s.flags.praetYear = addYears(s.year, 1); return; }
    if (sincePolls(s) < 0 || s.flags.praetYear !== addYears(votedYear(s), 1) || !s.electedNext[o] || s.electedNext[o].includes(pc.id)) return;
    if (absent(s)) {
      s.flags.praetYear = addYears(s.flags.praetYear, 1);
      log(s, `You are away on the emperor's service, and the Senate puts off your year as ${OFFICES[o].name.toLowerCase()} to ${yearLabel(s.flags.praetYear)}.`, 'politics');
      return;
    }
    if (s.flags.praetHid && chance(s, HIDE_ODDS)) {
      strike(s);
      log(s, `The Senate read out next year's ${OFFICES[o].name.toLowerCase()}s, and your name was not among them. Nobody has been to the estate to ask.`, 'good');
      s.sflags.praetFree = [...(s.sflags.praetFree ?? '').split(',').filter(Boolean), o].join(',');
      return;
    }
    if (seatPlayer(s, o)) log(s, `The Senate has read out the ${OFFICES[o].name.toLowerCase()}s for next year, and you are one of them. The games are yours to pay for.`, 'politics');
    return;
  }
  const next = owed(s);
  if (!next || s.pending.length || isWard(s) || !senatorialHouse(s) || age(s, pc) > LAST_NAMED || absent(s)) return;
  const year = addYears(pollYear(s), next === 'quaestor' ? 2 : 4);
  if (yearsBetween(pc.birthYear, year) < leastAge(s, pc, next, year) || !chance(s, 0.08)) return;
  const at = next === 'quaestor' ? year : addYears(year, randInt(s, 0, 2));
  write(s, next, at);
  s.pending.push({ eventId: 'praet_letter', ctx: { office: next, year: at } });
}

const O = (c: Ctx): string => String(c.office);
const EV: Record<string, EventDef> = {
  praet_letter: {
    id: 'praet_letter', image: '📜', title: (_s, c) => `Your Name Is Down for the ${officeship(O(c)).replace(/^./, (x) => x.toUpperCase())}`,
    valid: (s, c) => s.sflags.praetOffice === O(c) && !isPrinceps(s),
    text: (_s, c) => `A clerk of the city prefect brings a sheet with the seal of the Senate. Some fifty members were present, it says, and they have named you ${O(c)} for ${yearLabel(Number(c.year))}. ${O(c) === 'praetor' ? 'You were not asked. No one is. The praetor hears a few cases about wards and slaves set free, and for the rest he gives games: horses, beasts, actors, and presents for his friends.' : 'You were not asked. No one is. The quaestor has no treasury to keep and no general to follow. He gives games in December, and after them he is a senator.'}\n\nThe clerk is polite. He has nine more to deliver today, and at two of the houses the last man was bitten. If you do not appear, he says, the games will be given all the same, and you will be sent the account.`,
    options: [
      { label: 'Let the name stand.', hint: (s, c) => `You are ${O(c)} in ${yearLabel(Number(c.year))}${O(c) === 'quaestor' && !player(s).senator ? ' and a senator from then on' : ''}. You must have ${dn(gamesCost(s, O(c), 'least'))} denarii for the games by then, better ${dn(gamesCost(s, O(c), 'decent'))}`,
        effect: (_s, c) => `You sign for the sheet. The clerk writes your name under eight others. You have until ${yearLabel(Number(c.year))} to find the money` },
      { label: 'Plead poverty.', hint: (s, c) => (poor(s, O(c)) ? 'You cannot pay for the least games, and the law lets such a man off: you are excused, and do not hold the office' : `${pct(PLEA_ODDS)} they believe you, and you are excused. Otherwise your name stands, and dignitas −3`),
        effect: (s, c) => {
          if (poor(s, O(c))) { excuse(s, O(c)); return 'Two officers of the census go through your strongbox, which does not take long. They strike out your name, and one of them wishes you better luck'; }
          if (chance(s, PLEA_ODDS)) { excuse(s, O(c)); return 'You receive the officers of the census in an old tunic, in the smallest room. They look at the damp on the wall, and strike out your name'; }
          return fx.join('The officers of the census have brought the register of your estates with them, and read it aloud to you. Your name stands', fx.dignitas(s, -3));
        } },
      { label: 'Ask the emperor for a letter of excuse.', hint: (s) => `Influence −${EXCUSE_INFLUENCE}; ${pct(appealOdds(s))} he grants it${courtFriend(s) ? ` (${shortName(courtFriend(s)!)} will speak for you)` : ''}, and you are excused; otherwise your name stands`,
        blocked: (s) => (s.player.influence < EXCUSE_INFLUENCE ? `You need ${EXCUSE_INFLUENCE} influence` : null),
        effect: (s, c) => {
          const p = appealOdds(s), cost = fx.influence(s, -EXCUSE_INFLUENCE);
          if (chance(s, p)) { excuse(s, O(c)); return fx.join('The letter comes in purple ink, and has three lines about your services, which are news to you. Your name is struck out', cost); }
          return fx.join('The answer praises the ancient dignity of the office and regrets that so few now value it. Your name stands', cost);
        } },
      { label: 'Go to the country, and do not answer.', hint: (s, c) => `${pct(HIDE_ODDS)} nobody comes to look for you, and you are passed over. Otherwise you hold the office all the same, the games are given for you, and you pay half as much again: −${dn(to100(gamesCost(s, O(c), 'least') * 1.5))} denarii, dignitas −3`,
        effect: (s) => { s.flags.praetHid = 1; return 'You tell the doorkeeper that you have gone to the estate, and that he does not know which. He asks which, so as not to know it'; } },
    ],
  },
  praet_games: {
    id: 'praet_games', image: '🏟', title: (_s, c) => (O(c) === 'praetor' ? 'Your Praetorian Games' : 'Your Games in December'),
    valid: (s, c) => player(s).currentOffice === O(c),
    text: (_s, c) => `${O(c) === 'praetor' ? 'You are praetor, and Rome wants to know one thing about it: what will there be to see?' : 'You are quaestor. For eleven months nobody has noticed. Now it is December, and the city wants its games.'} Your steward has written to the horse breeders, to a man who has bears and to a man who says that he has lions. He has also asked, without being told to, what your neighbour spent in his year. He puts four sheets on the table with the dearest on top.`,
    options: [
      { label: 'More than the neighbour spent.', hint: (s, c) => `−${dn(gamesCost(s, O(c), 'splendid'))} denarii; dignitas +8, popularity +10; ${pct(BEAST_RISK.splendid)} the beasts die before the show (popularity +4 instead of +10)`,
        blocked: (s, c) => (s.player.money < gamesCost(s, O(c), 'splendid') ? `You need ${dn(gamesCost(s, O(c), 'splendid'))} denarii` : null),
        effect: (s, c) => {
          const cost = gamesCost(s, O(c), 'splendid'), died = chance(s, BEAST_RISK.splendid);
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} gave his games as ${O(c)}, and Rome talked of them for a year.`);
          return fx.join(died ? 'The lions arrive dead, and the bears wish they had. The horses run, and gold is thrown to the crowd, who forgive you most of it' : 'The horses are from Spain and the lions are awake. You drop the white cloth, and the whole Circus stands up. Your neighbour is seen to leave early', fx.money(s, -cost), fx.dignitas(s, 8), fx.popularity(s, died ? 4 : 10));
        } },
      { label: 'What a man of your rank is expected to spend.', hint: (s, c) => `−${dn(gamesCost(s, O(c), 'decent'))} denarii; dignitas +3, popularity +4; ${pct(BEAST_RISK.decent)} the bears die at sea (popularity +2 instead of +4)`,
        blocked: (s, c) => (s.player.money < gamesCost(s, O(c), 'decent') ? `You need ${dn(gamesCost(s, O(c), 'decent'))} denarii` : null),
        effect: (s, c) => {
          const cost = gamesCost(s, O(c), 'decent'), died = chance(s, BEAST_RISK.decent);
          return fx.join(died ? 'The bears die at sea. The arena makes do with dogs, and the crowd makes do with the actors' : 'There are races, bears and a farce about a baker. Nobody will remember it next year, and nobody complains of it this year', fx.money(s, -cost), fx.dignitas(s, 3), fx.popularity(s, died ? 2 : 4));
        } },
      { label: 'The least the law accepts.', hint: (s, c) => `−${dn(gamesCost(s, O(c), 'least'))} denarii; dignitas −1, popularity −2`,
        blocked: (s, c) => (poor(s, O(c)) ? `You need ${dn(gamesCost(s, O(c), 'least'))} denarii` : null),
        effect: (s, c) => fx.join('A few races, and some acrobats who have seen better years. The crowd whistles your name, and gets it wrong', fx.money(s, -gamesCost(s, O(c), 'least')), fx.dignitas(s, -1), fx.popularity(s, -2)) },
      { label: 'Be ill, and let the officials give them.', hint: (s, c) => (poor(s, O(c)) ? `They take what you have: −${dn(absentFine(s, O(c)))} denarii, dignitas −1` : `They give the games and charge half as much again: −${dn(absentFine(s, O(c)))} denarii, dignitas −3`), last: true,
        effect: (s, c) => { const was = poor(s, O(c)); return fx.join('The officials give your games without you. The account is delivered to your bedside, with their wishes for your health', fx.money(s, -absentFine(s, O(c))), fx.dignitas(s, was ? -1 : -3)); } },
    ],
  },
};
Object.assign(EVENTS, EV);

/** Why he cannot ask for a place, apart from the rule that no one stands: the rules of every candidate hold. */
function askBar(s: GameState): string | null {
  const o = askFor(s);
  if (!o) return 'You have held both offices.';
  if (s.sflags.praetOffice) return `You are already down as ${s.sflags.praetOffice} for ${yearLabel(s.flags.praetYear ?? s.year)}.`;
  const why = eligibility(s, player(s), o).reasons.find((r) => !r.startsWith('No one stands for this office'));
  return why ?? (s.player.influence < ASK_INFLUENCE ? `You need ${ASK_INFLUENCE} influence.` : null);
}
const askFor = (s: GameState): Office | undefined => { const pc = player(s); return !hasHeld(pc, 'quaestor') ? 'quaestor' : !hasHeld(pc, 'praetor') && !hasHeld(pc, 'consul') ? 'praetor' : undefined; };
/** The odds the Senate writes him down: a man of a senatorial house is always welcome to pay; another has the chance he
 *  would have had in its vote. */
export const askOdds = (s: GameState): number => { const o = askFor(s); return !o ? 0 : senatorialHouse(s) ? 1 : winChance(s, o); };
ACTIONS.push({
  id: 'praetura_ask', name: 'Ask to Be Put on the List', category: 'politics',
  desc: 'The Senate writes down the names of the quaestors and praetors to come, years ahead. Most men are trying to get off the list, and one who asks to be on it is looked at with interest. He must pay for the games when his year comes.',
  visible: (s) => open(s) && !!askFor(s),
  blocked: askBar,
  odds: askOdds,
  gain: (s) => { const o = askFor(s); return o ? `Influence −${ASK_INFLUENCE}. If they agree you are ${o} in ${yearLabel(addYears(pollYear(s), 2))}, and must have ${dn(gamesCost(s, o, 'least'))} denarii for the games` : ''; },
  run: (s) => {
    const o = askFor(s)!, p = askOdds(s), cost = fx.influence(s, -ASK_INFLUENCE);
    if (p < 1 && !chance(s, p)) return fx.join('The Senate hears that you would like to pay for games, and wishes to know who your father was. Your name is not written down', cost);
    const year = addYears(pollYear(s), 2);
    write(s, o, year);
    return fx.join(`The clerk writes you down as ${o} for ${yearLabel(year)}. He asks whether you are sure, and seems to ask it for himself`, cost);
  },
});
