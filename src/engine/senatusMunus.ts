// Two duties of a senator, and the ways men dodged them.
//
// The free embassy (legatio libera). A senator could have the Senate grant him the rank, lictors and escort of an envoy
// for a journey on his own business, and travel at the provincials' expense to collect what was owed him or to see to
// his property: "men are made legates to pursue their inheritances and their bonds", and "nothing is more shameful
// than that anyone should be a legate except on the Republic's business" (Cicero, de Legibus 3.18). As consul in 63 BC
// Cicero tried to abolish them, was blocked by a tribune's veto, and limited them to a year; Caesar's law of 59 BC
// allowed five (Cicero, ad Atticum 15.11.4). Under the emperors a senator needed Caesar's leave to go beyond Italy at
// all (Cassius Dio 52.42.6). engine/legatio.ts is another man's embassy and your vote on it; this is your own, when a
// province owes you money (engine/usura.ts) or you hold a share in the Spanish mines.
//
// Pledges for absence (pignoris capio). A consul could compel a senator by seizing a pledge from his house, or by a fine
// (Gellius 14.7.10, from Varro's handbook on the Senate). In 91 BC the consul Philippus tried to coerce Lucius Crassus by
// taking pledges, and Crassus answered that Philippus was no consul to him, since he himself was no senator to Philippus
// (Cicero, de Oratore 3.4). On 1 September 44 BC Antony threatened to come with workmen and pull down Cicero's house for
// staying away: "what is there beyond a pledge or a fine?" (Philippics 1.12). Augustus raised the fines for absence
// without excuse, and when too many were guilty had one in five drawn by lot to pay (Cassius Dio 54.18.3, 55.3.1-3).
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import { addOpinion, player, shortName } from './util';
import { enemyOf, remember } from './rivalState';
import { LEGAL } from './usura';
import { PROPERTY_TYPES } from '../data/world';
import { mayStillSpeak } from './timeline';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const n = (x: number) => x.toLocaleString('en-US');

// ————— The free embassy —————

/** the escort's keep, lodging and "gifts" a hard collector bills to the city on top of the debt */
export const KEEP = 3000;
/** influence lost to the months away from the Forum */
export const AWAY = 2;
/** what a complaint from the provincials costs */
export const COMPLAINT_DIGNITAS = 5;
export const COMPLAINT_RISK = 10;
export const DECLINE_DIGNITAS = 2;

interface Loan { city: string; sum: number; rate: number; y: number }
/** the loan a provincial city owes you (engine/usura.ts keeps it in sflags.usura) */
const cityLoan = (s: GameState): Loan | undefined => { try { return s.sflags.usura ? JSON.parse(s.sflags.usura) as Loan : undefined; } catch { return undefined; } };
/** what the contract stands at today, at its own rate or another: a year's interest at least (as engine/usura.ts reckons it) */
const owed = (s: GameState, l: Loan, rate = l.rate) => Math.round(l.sum * (1 + rate * Math.max(1, s.year - l.y)));
const mineOf = (s: GameState) => s.player.properties.find((p) => p.type === 'mine');
const share = () => PROPERTY_TYPES.mine?.income ?? 4200;
const isLoan = (c: Record<string, unknown>) => c.kind === 'loan';

/** Going in state: the whole contract and the escort's keep from the city; or three months of the mine share, squeezed out of the company and the mining towns. */
export function hardTake(s: GameState, c: Record<string, unknown>): number {
  const l = isLoan(c) ? cityLoan(s) : undefined;
  return l ? owed(s, l) + KEEP : share() * 3;
}
/** Going with restraint: the principal and no more than the lawful twelve per cent, paying your own way; or one month's share, from the company's books alone. */
export function fairTake(s: GameState, c: Record<string, unknown>): number {
  const l = isLoan(c) ? cityLoan(s) : undefined;
  return l ? owed(s, l, Math.min(l.rate, LEGAL)) : share();
}
/** The chance the provincials complain to the Senate of the legate who came to collect: a usurer's rate makes it worse. */
export function complaintChance(s: GameState, c: Record<string, unknown>, hard: boolean): number {
  if (!hard) return 0.08;
  const l = isLoan(c) ? cityLoan(s) : undefined;
  return l && l.rate > LEGAL ? 0.45 : 0.3;
}

/** How long the Senate's grant may run, by the law of the day. */
/** Cicero's verdict on free embassies (On the Laws 3.18, written about 52 BC): heard from his mouth only in his years. */
const shame = (s: GameState): string => (s.year > -43 || (s.year >= -52 && !mayStillSpeak(s, 'cicero', 'cicero_y')) ? 'Cicero wrote that nothing was more shameful than a legate sent on anything but the Republic\'s business.'
  : s.year >= -52 ? 'Cicero says nothing is more shameful than a legate sent on anything but the Republic\'s business.'
  : 'The old men on the benches say nothing is more shameful than a legate sent on anything but the Republic\'s business.');
const term = (s: GameState) => (s.year >= -59 ? 'Caesar\'s law lets it run for five years' : s.year >= -63 ? 'since Cicero\'s consulship it may run for a year and no more' : 'no law says how long it may run');

function legatioOpen(s: GameState): boolean {
  const pc = player(s);
  return (s.era === 'republic' || s.era === 'crisis') && s.year >= -150 && pc.senator && !pc.exiled && s.player.inRome
    && !pc.currentOffice && !s.player.candidacy && !s.player.trial && !s.player.command;
}

function complain(s: GameState, place: string): string {
  s.player.repetundaeRisk += COMPLAINT_RISK;
  return fx.join(`Within the year envoys from ${place} stand in mourning at the door of the Curia, and tell the Senate what a legate of the Roman people costs a city`, fx.dignitas(s, -COMPLAINT_DIGNITAS), `extortion exposure +${COMPLAINT_RISK}`);
}

function go(s: GameState, c: Record<string, unknown>, hard: boolean): string {
  const take = hard ? hardTake(s, c) : fairTake(s, c);
  const p = complaintChance(s, c, hard);
  const l = isLoan(c) ? cityLoan(s) : undefined;
  const place = l ? l.city : 'the mining towns of Spain';
  if (l) delete s.sflags.usura; // the debt is settled, one way or the other
  const how = l
    ? (hard ? `You go out with six lictors, an escort and the contract. ${l.city.charAt(0).toUpperCase() + l.city.slice(1)} finds the money in a fortnight, and pays for your lodging, your mules and your dinners besides` : `You go out with the lictors but pay for your own bed, and take the principal and the lawful interest. ${l.city.charAt(0).toUpperCase() + l.city.slice(1)}'s council thanks you, a little stiffly`)
    : (hard ? 'You ride up from New Carthage with the lictors and go through the company\'s books and the mining towns\' purses together. The arrears of your share appear' : 'You sit two days with the company\'s ledgers at New Carthage, and leave the towns alone. A month of your share was in the wrong column');
  return fx.join(how, fx.money(s, take), fx.influence(s, -AWAY), chance(s, p) ? complain(s, place) : 'No one writes to Rome about it');
}

// ————— Pledges for absence —————

/** divisions of the House sat out in a row before a consul takes notice */
export const MISSED = 3;
export const SPOKE_DIGNITAS = 4;
export const SPOKE_INFLUENCE = 2;
export const SPOKE_OPINION = -10;
export const MUTE_DIGNITAS = -2;
export const MUTE_STRESS = 5;
export const PAID_DIGNITAS = -1;
export const DEFY_POPULARITY = 3;
export const DEFY_DIGNITAS = -3;
export const DEFY_OPINION = -15;
/** Your answer in the House: oratory against a consul's rebuke. */
export const answerOdds = (s: GameState) => fx.checkChance(s, 'oratory', 8);
/** The chance a defied consul makes good his threat: an enemy means it. */
export const seizeChance = (c: Record<string, unknown>) => (Number(c.rival) ? 0.5 : 0.25);
/** The pledge, or the fine: a fiftieth of the strongbox, between 500 and 5,000 denarii. */
export const pledgeSum = (s: GameState) => Math.round(clamp(s.player.money * 0.02, 500, 5000) / 100) * 100;

function pignusOpen(s: GameState): boolean {
  const pc = player(s);
  return s.era !== 'civil_war' && (s.era !== 'principate' || s.year < 235) && pc.senator && !pc.exiled && s.player.inRome && pc.currentOffice !== 'consul' && (s.flags.curiaMissed ?? 0) >= MISSED;
}

/** The consuls who might summon you (not you, not Caesar, not your own house). */
function consuls(s: GameState): Person[] {
  return (s.magistrates.consul ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && p.id !== s.playerId && p.id !== s.princepsId && p.familyId !== s.playerFamilyId);
}

/** Count the divisions you sat out: a vote held this month in which you neither spoke nor voted (senate.ts marks curiaAt when you do). */
function tally(s: GameState): void {
  const pc = player(s);
  if (!pc.senator) { delete s.flags.curiaMissed; return; } // a new man, or an heir not yet in the House, owes it nothing
  if (s.flags.curiaAt === s.stats.monthsPlayed) { delete s.flags.curiaMissed; return; }
  const h = s.senate.history[0];
  if (!h || h.year !== s.year || h.month !== s.month || h.body === 'tribes' || h.votes[0] + h.votes[1] === 0) return;
  if (s.flags.curiaTally === s.stats.monthsPlayed || !s.player.inRome || pc.exiled) return;
  s.flags.curiaTally = s.stats.monthsPlayed;
  s.flags.curiaMissed = (s.flags.curiaMissed ?? 0) + 1;
}

export function senatusMunusMonthly(s: GameState): void {
  if (s.gameOver) return;
  tally(s);
  if (s.pending.length || player(s).exiled) return;
  const now = s.stats.monthsPlayed;
  if (pignusOpen(s) && now - (s.flags.pignusAt ?? -999) >= 60 && chance(s, 0.05)) {
    const cs = consuls(s);
    if (cs.length) {
      const foe = enemyOf(s, (p) => cs.includes(p));
      const c = foe ?? pick(s, cs);
      s.flags.pignusAt = now;
      s.pending.push({ eventId: 'pignoris_capio', ctx: { cid: c.id, rival: foe ? 1 : 0, sum: pledgeSum(s), missed: s.flags.curiaMissed ?? MISSED } });
      delete s.flags.curiaMissed;
      return;
    }
  }
  if (legatioOpen(s) && now - (s.flags.liberaAt ?? -999) >= 120 && chance(s, 0.01)) {
    const l = cityLoan(s);
    if (!l && !mineOf(s)) return;
    s.flags.liberaAt = now;
    s.pending.push({ eventId: 'libera_legatio', ctx: { kind: l ? 'loan' : 'mine' } });
  }
}

const C = (s: GameState, c: Record<string, unknown>) => s.people[String(c.cid)];
const SUM = (c: Record<string, unknown>) => Number(c.sum) || 500;
const imperial = (s: GameState) => imperialNames(s);

const EV: Record<string, EventDef> = {
  libera_legatio: {
    id: 'libera_legatio', image: '📜', title: () => 'A Free Embassy of Your Own',
    valid: (s, c) => legatioOpen(s) && (isLoan(c) ? !!cityLoan(s) : !!mineOf(s)),
    text: (s, c) => {
      const l = isLoan(c) ? cityLoan(s) : undefined;
      const why = l
        ? `${l.city} owes you ${n(owed(s, l))} denarii on the loan, and its council sends letters instead of money.`
        : 'The company that works the Spanish silver mines has sent your share short three quarters running; its agents at New Carthage write of floods and runaway slaves.';
      return `${why} A friend on the benches offers to move that the Senate grant you a free embassy: the rank of a legate of the Roman people, lictors and an escort, with lodging and mules requisitioned along the road at the provincials' expense, and no duty at all but your own business. ${term(s).replace(/^./, (x) => x.toUpperCase())}.\n\nHalf the House has had one. ${shame(s)}`;
    },
    options: [
      { label: 'Go out with the lictors and the list.',
        hint: (s, c) => `+${n(hardTake(s, c))} denarii (${isLoan(c) && cityLoan(s) ? 'the contract in full, and the escort\'s keep billed to the city' : 'three months of your share'}); influence −${AWAY} (months away from the Forum); ${pct(complaintChance(s, c, true))} the provincials complain to the Senate: dignitas −${COMPLAINT_DIGNITAS}, extortion exposure +${COMPLAINT_RISK}`,
        effect: (s, c) => go(s, c, true) },
      { label: 'Go, but take only what is lawful.',
        hint: (s, c) => `+${n(fairTake(s, c))} denarii (${isLoan(c) && cityLoan(s) ? `the principal and no more than the lawful ${Math.round(LEGAL * 100)}% a year; you pay your own way` : 'one month of your share, from the company\'s books alone'}); influence −${AWAY}; ${pct(complaintChance(s, c, false))} a complaint all the same: dignitas −${COMPLAINT_DIGNITAS}, extortion exposure +${COMPLAINT_RISK}`,
        effect: (s, c) => go(s, c, false) },
      { label: 'Decline: a legate travels on the Republic\'s business.',
        hint: (_s, c) => `Dignitas +${DECLINE_DIGNITAS}; ${isLoan(c) ? 'the loan runs its course' : 'your share stays short'}`,
        effect: (s) => fx.join('You thank your friend and tell the House you will be a legate when the Republic needs one. Several men who have had free embassies agree with you warmly', fx.dignitas(s, DECLINE_DIGNITAS)) },
    ],
  },
  pignoris_capio: {
    id: 'pignoris_capio', image: '🏛', title: (s) => (imperial(s) ? 'The Fine for Absence' : 'Pignoris Capio'),
    valid: (s, c) => !!C(s, c)?.alive && player(s).senator && !player(s).exiled && s.player.inRome,
    text: (s, c) => {
      const p = C(s, c);
      const seat = `Your seat in the Curia has stood empty for ${Number(c.missed) || MISSED} divisions running, and ${shortName(p)}, presiding as consul, has noticed.`;
      const writ = imperial(s)
        ? ` He has had the names of the absent read out, yours among them, and under the Julian law on holding the Senate he sets your fine at ${n(SUM(c))} denarii. His clerk is waiting in your atrium.`
        : ` This morning his lictors are at your door with orders to take a pledge from your house, ${n(SUM(c))} denarii's worth of silver, and to keep it until you come to the Senate.`;
      const threat = Number(c.rival)
        ? ` He is no friend of yours, and his freedman lets it be known that if you stay away again the consul will come with workmen and pull your house down.${s.year > -44 ? ' Antony said as much to Cicero.' : ''}`
        : '';
      return seat + writ + threat;
    },
    options: [
      { label: 'Go to the Curia, and answer him there.',
        hint: (s, c) => `Oratory check ${pct(answerOdds(s))}: you turn it on him (dignitas +${SPOKE_DIGNITAS}, influence +${SPOKE_INFLUENCE}, his opinion ${SPOKE_OPINION}); otherwise you sit through his rebuke (dignitas ${MUTE_DIGNITAS}, stress +${MUTE_STRESS}). Either way you are back on the benches, and the ${imperial(s) ? 'fine' : 'pledge'} of ${n(SUM(c))} is remitted`,
        effect: (s, c) => {
          const p = C(s, c);
          s.flags.curiaAt = s.stats.monthsPlayed;
          if (chance(s, answerOdds(s))) {
            addOpinion(p, SPOKE_OPINION, 'you made a fool of him in the Senate');
            const crassus = s.year > -91 ? ' Crassus told Philippus the same.' : '';
            return fx.join(`You take your seat, and when ${shortName(p)} turns to you, you ask the House whether a consul who cannot win a senator's vote now means to seize it with his lictors. He is no consul to you, you say, if you are no senator to him.${crassus} The benches laugh, and not at you`, fx.dignitas(s, SPOKE_DIGNITAS), fx.influence(s, SPOKE_INFLUENCE), `${shortName(p)}'s opinion ${SPOKE_OPINION}`);
          }
          return fx.join(`You take your seat. ${shortName(p)} welcomes you back at length, in front of everyone, and asks after your health`, fx.dignitas(s, MUTE_DIGNITAS), fx.stress(s, MUTE_STRESS));
        } },
      { label: 'Let him keep it, and stay at home.', labelFn: (s) => (imperial(s) ? 'Pay the fine, and stay at home.' : 'Let him keep the pledge, and stay at home.'),
        hint: (_s, c) => `−${n(SUM(c))} denarii; dignitas ${PAID_DIGNITAS}`,
        blocked: (s, c) => (s.player.money < SUM(c) ? `You need ${n(SUM(c))} denarii` : null),
        effect: (s, c) => fx.join(imperial(s) ? 'You pay, and the clerk writes a receipt' : 'The lictors carry off your second-best silver, and the neighbours watch them go', fx.money(s, -SUM(c)), fx.dignitas(s, PAID_DIGNITAS)) },
      { label: 'Refuse him.',
        hint: (_s, c) => `Popularity +${DEFY_POPULARITY} (the Forum enjoys a senator who laughs at a consul), dignitas ${DEFY_DIGNITAS} (the House does not), his opinion ${DEFY_OPINION}; ${pct(seizeChance(c))} he makes good his threat: −${n(SUM(c) * 2)} denarii${Number(c.rival) ? '; his house will remember it' : ''}`,
        effect: (s, c) => {
          const p = C(s, c);
          addOpinion(p, DEFY_OPINION, 'you defied his summons to the Senate');
          if (Number(c.rival)) remember(s, p.familyId, `you defied ${shortName(p)}'s summons to the Senate`, 'insult');
          const out = fx.join(`You send his ${imperial(s) ? 'clerk' : 'lictors'} away with a message for the consul that the Forum repeats by evening`, fx.popularity(s, DEFY_POPULARITY), fx.dignitas(s, DEFY_DIGNITAS), `${shortName(p)}'s opinion ${DEFY_OPINION}`);
          return chance(s, seizeChance(c)) ? fx.join(out, `${shortName(p)} sends his lictors back with a warrant. They take twice the silver`, fx.money(s, -SUM(c) * 2)) : fx.join(out, 'He lets it drop, this time');
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
