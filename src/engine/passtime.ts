// Passing quiet years: let months go by on your focus, with no chance events. Anything that comes
// anyway (a birth, a death, an election, a war, a crisis of the age) stops the clock, to be answered.
// You abstain in the Senate while the months pass.
import type { GameState } from './types';
import { endMonth } from './turn';
import { absMonth } from './courts';
import { player, shortName } from './util';
import { before, yearTold } from './annus';
import { eligibility } from './elections';
import { declaring } from './romanYear';
import { ELECTED_OFFICES } from '../data/offices';

/** What your household sees to without you while the months pass: small scenes of a day, with nothing in them that a man
 *  would stop his clock for. The great man he follows, a guest-friend at his table and those he loves are never among them
 *  (R545e). Everything else (letters, offers, births, deaths, trials, wars) still comes to you. */
const HOUSE: [RegExp, string][] = [
  [/^(casus_|cotidie$|honorarium_gift$)/, 'the day\'s work'],
  [/^nundinae$/, 'market days'],
  [/^(salutatio|acq_meet_client|acq_back_client|tribules)$/, 'callers at the door'],
  [/^(robigalia|october_horse|compitalia|caristia|imperial_vows)$/, 'the feasts of the calendar'],
  [/^balneae_(?!hadrian)/, 'the baths'],
  [/^(circus_colour|circus_star|scaena_star)$/, 'the shows'],
  [/^ripa_(market|feast)$/, 'the riverbank'],
  [/^tie_reply$/, 'letters from abroad'],
];
export const houseSees = (id: string): string | undefined => HOUSE.find(([r]) => r.test(id))?.[1];

export interface PassSummary {
  months: number;
  /** what stopped the clock early, if anything (the event's id) */
  stoppedBy?: string;
  /** the office he may stand for now, which he could not when the months began to pass */
  opened?: string;
  money: number;
  dignitas: number;
  popularity: number;
  influence: number;
  clients: number;
  /** small things the household saw to meanwhile, and how many of each */
  seen: Record<string, number>;
  /** what the months were, in words (engine/annus.ts) */
  told: string;
}

/** Why time cannot be passed now, or null. */
export function passBlocked(s: GameState): string | null {
  if (s.gameOver) return 'The game is over.';
  if (s.pending.length) return 'Answer what is waiting first.';
  if (s.player.candidacy) return 'Not while you are standing for office.';
  if (s.player.trial) return 'Not while you face a trial.';
  return null;
}

/** The offices he could declare for today, the greatest first. */
const openTo = (s: GameState): string[] => (declaring(s) && !s.player.soldier && !player(s).exiled && !player(s).currentOffice ? ELECTED_OFFICES.filter((o) => eligibility(s, player(s), o).ok) : []);
/** In a passing year the household keeps the small things from him, but from the sixth month chance may find him again. */
const OPEN_FROM = 6;

/** Let up to `months` months pass on the focus. Stops at the first event that needs an answer. */
export function passTime(s: GameState, months: number): PassSummary {
  const pc = player(s);
  const start = { money: s.player.money, dignitas: pc.dignitas, popularity: s.player.popularity, influence: s.player.influence, clients: s.player.clients };
  const sum: PassSummary = { months: 0, money: 0, dignitas: 0, popularity: 0, influence: 0, clients: 0, seen: {}, told: '' };
  if (passBlocked(s)) return sum;
  const until = absMonth(s) + months, firstId = s.playerId, known = new Set([...openTo(s), ...player(s).offices.map((o) => o.office)]);
  let since = 0;
  const was = before(s), who: string[] = [];
  for (let m = 0; m < months; m++) {
    if (since < OPEN_FROM) s.player.quietUntil = until; else delete s.player.quietUntil;
    since++;
    endMonth(s);
    sum.months++;
    if (s.gameOver || s.playerId !== firstId) break;
    s.pending = s.pending.filter((p) => { const what = houseSees(p.eventId); const g = what === 'callers at the door' ? s.people[String(p.ctx.pid ?? '')] : undefined; if (g?.alive && !who.includes(shortName(g))) who.push(shortName(g)); if (what) sum.seen[what] = (sum.seen[what] ?? 0) + 1; return !what; });
    sum.opened = openTo(s).find((o) => !known.has(o));
    if (s.pending.length) { sum.stoppedBy = s.pending[0].eventId; break; }
    if (s.player.candidacy || s.player.trial) break;
    if (sum.opened) break;
  }
  delete s.player.quietUntil;
  const now = player(s);
  if (s.playerId === firstId) {
    sum.money = Math.round(s.player.money - start.money);
    sum.dignitas = Math.round(now.dignitas - start.dignitas);
    sum.popularity = Math.round(s.player.popularity - start.popularity);
    sum.influence = Math.round(s.player.influence - start.influence);
    sum.clients = Math.round(s.player.clients - start.clients);
    sum.told = yearTold(s, sum.months, was, sum.seen, who);
  }
  return sum;
}
