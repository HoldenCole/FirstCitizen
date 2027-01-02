// Passing quiet years: let months go by on your focus, with no chance events. Anything that comes
// anyway (a birth, a death, an election, a war, a crisis of the age) stops the clock, to be answered.
// You abstain in the Senate while the months pass.
import { ianuaMonthly } from './ianua';
import type { GameState } from './types';
import { endMonth } from './turn';
import { absMonth } from './courts';
import { player, shortName } from './util';
import { before, yearTold } from './annus';
import { eligibility } from './elections';
import { declaring } from './romanYear';
import { ELECTED_OFFICES } from '../data/offices';
import { EVENTS } from './events';
import { keepBack } from './quies';

/** What your household sees to without you while the months pass: small scenes of a day, with nothing in them that a man
 *  would stop his clock for. The great man he follows, a guest-friend at his table and those he loves are never among them
 *  (R545e). Everything else (letters, offers, births, deaths, trials, wars) still comes to you. */
const HOUSE: [RegExp, string][] = [
  [/^(casus_|cotidie$|honorarium_gift$)/, 'the day\'s work'],
  [/^nundinae$/, 'market days'],
  [/^(salutatio|acq_meet_client|acq_back_client|tribules)$/, 'callers at the door'],
  [/^(robigalia|october_horse|compitalia|caristia|imperial_vows|fest_[a-z_]+)$/, 'the feasts of the calendar'],
  [/^balneae_(?!hadrian)/, 'the baths'],
  [/^(circus_colour|circus_star|scaena_star)$/, 'the shows'],
  [/^ripa_(market|feast)$/, 'the riverbank'],
  [/^tie_reply$/, 'letters from abroad'],
];
export const houseSees = (id: string): string | undefined => HOUSE.find(([r]) => r.test(id))?.[1];

/** What can wait until he looks up again (R704): a story of the house, a letter, a day with the great man, a talk. It is told
 *  when the clock stops, not when it knocks. Anything with a date, a danger or a deadline is not here and stops the clock. */
const WAITS = /^(al_|voc_|tiro_(t_|pick$)|prim_|aevi_|inim_(mater|balneum)|tie_(letter|door|table|guest)$|youth_(love|case|surety)$|letter$|cotidie_magister$|orb_|propos_ask$|feud_dinner$|prodigy_noticed$|quoted$|acq_|hora_|familia_offer$|mores_|soror_|iter_viator$|sumptuary_lictor$|insula_cracks$|hospitium_(offer|visit)$|rival_terms$|decuma_offer$|near_asks$|canis_|praet_letter$|mater_name$|deus_hospitis$|defixio_offer$|day_told$|gr_again$|ripa_(stone|crafts|horse|ptolemy|interpreter)$|day_court_after$|kin_stands_result$|clients_adrift$|rival_funeral$|dr_|ubi_|adulescentia_)/;
export const canWait = (id: string): boolean => WAITS.test(id);
/** So many wait for him; what comes after them is settled by the house, as he asked. A first step on a road (a great man to
 *  choose, a door that opens) is never settled without him. */
const MAX_WAITING = 3;
/** The next step of a long matter with no day set for it (engine/lis.ts gives each ten months) lets half a year run before it
 *  stops the clock, where few windows are asked for: he asked for half a year. */
const STEP = /^lis_[a-z]+_\d$/, STEP_AFTER = 6;
const NEVER_ALONE = /^(al_[a-z]+|voc_[a-z_]+|tiro_pick|tie_door|propos_ask|familia_offer|hospitium_offer)$/;

export interface PassSummary {
  /** how many scenes waited for him till the clock stopped */
  waited?: number;
  /** how many more the house settled without him */
  settled?: number;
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

const keptBack = (s: GameState, p: GameState['pending'][number]): boolean => keepBack(s, p);
/** Let up to `months` months pass on the focus. Stops at the first event that needs an answer. */
export function passTime(s: GameState, months: number): PassSummary {
  const pc = player(s);
  const start = { money: s.player.money, dignitas: pc.dignitas, popularity: s.player.popularity, influence: s.player.influence, clients: s.player.clients };
  const sum: PassSummary = { months: 0, money: 0, dignitas: 0, popularity: 0, influence: 0, clients: 0, seen: {}, told: '' };
  if (passBlocked(s)) return sum;
  const until = absMonth(s) + months, firstId = s.playerId, known = new Set([...openTo(s), ...player(s).offices.map((o) => o.office)]);
  let since = 0;
  const was = before(s), who: string[] = [];
  let held: GameState['pending'] = [];
  const few = !!s.quies, most = few ? 1 : MAX_WAITING; // few windows (engine/quies.ts): one matter waits for him, and the rest keep till there is room
  if (s.quies) s.quies.passing = 1;
  for (let m = 0; m < months; m++) {
    if (few || since < OPEN_FROM) s.player.quietUntil = until; else delete s.player.quietUntil;
    since++;
    endMonth(s);
    sum.months++;
    if (s.gameOver || s.playerId !== firstId) break;
    s.pending = s.pending.filter((p) => { const what = houseSees(p.eventId); const g = what === 'callers at the door' ? s.people[String(p.ctx.pid ?? '')] : undefined; if (g?.alive && !who.includes(shortName(g))) who.push(shortName(g)); if (what) sum.seen[what] = (sum.seen[what] ?? 0) + 1; return !what; });
    sum.opened = openTo(s).find((o) => !known.has(o));
    const step = few ? s.pending.filter((p) => STEP.test(p.eventId)) : [];
    if (step.length) { held = [...step.filter((p) => !held.some((h) => h.eventId === p.eventId)), ...held.filter((h) => STEP.test(h.eventId) || !keptBack(s, h))]; s.pending = s.pending.filter((p) => !step.includes(p)); }
    if (s.pending.length && s.pending.every((p) => canWait(p.eventId))) {
      for (const p of s.pending) if (!held.some((h) => h.eventId === p.eventId)) {
        if (held.length < most || (!few && NEVER_ALONE.test(p.eventId))) held.push(p); else if (few) { if (!keepBack(s, p)) held.push(p); } else sum.settled = (sum.settled ?? 0) + 1;
      }
      s.pending = [];
    }
    if (s.pending.length) { sum.stoppedBy = s.pending[0].eventId; break; }
    if (s.player.candidacy || s.player.trial) break;
    if (sum.opened) break;
    if (sum.months >= STEP_AFTER && held.some((h) => STEP.test(h.eventId))) break;
  }
  delete s.player.quietUntil;
  if (s.quies) delete s.quies.passing;
  if (!s.gameOver && s.playerId === firstId) { ianuaMonthly(s); if (!sum.stoppedBy && /^ian_/.test(s.pending[0]?.eventId ?? '')) sum.stoppedBy = s.pending[0].eventId; } // what opened while he looked away is told him now (R895)
  if (s.gameOver || s.playerId !== firstId) held = [];
  held = held.filter((h) => EVENTS[h.eventId]?.valid?.(s, h.ctx) !== false && !s.pending.some((p) => p.eventId === h.eventId));
  if (held.length) { s.pending = [...s.pending, ...held]; sum.waited = held.length; if (!sum.stoppedBy && sum.months < months) sum.stoppedBy = held[0].eventId; }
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
