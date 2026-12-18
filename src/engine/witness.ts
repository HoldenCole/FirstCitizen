// Their witness. Roman trials were won and lost on testimony, and each side worked on the other's witnesses before the
// day. Cicero told one jury that the Greeks had never respected the sanctity of an oath (pro Flacco 9-12), and took the
// prosecution's chief witness apart in another (Clodia, pro Caelio 33-36). Clodius brought a friend from Interamna to
// swear that he had been there on the night of the Bona Dea, until Cicero swore he had seen him in Rome that day
// (pro Milone 46; Plutarch, Cicero 29). Witnesses were bought and frightened: Verres' friends in Sicily tried to keep
// the Sicilians from sailing to Rome to testify (In Verrem, actio prima). And a slave's word counted only under torture:
// no law let a man's slaves be put to the question against their master, except for incest (pro Milone 59), so the
// prosecutor demanded that the accused offer them, and a man who would not looked guilty; Milo freed his before they
// could be asked for (pro Milone 57-58). Augustus got round the rule by having such slaves sold to the state first
// (Dio 55.5; Tiberius used it against Libo, Tacitus, Annals 2.30). This is the other side of courtsEve.ts's 'A Witness
// Wavers': here the witness is theirs, and you are the one who can get at him. What you win or lose goes onto the
// trial's edge, which courts.ts trialChance adds to your chance on the day.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick, rand } from './rng';
import * as fx from './effects';
import { player, shortName } from './util';
import { absMonth, trialChance } from './courts';
import { freshName } from './acquaintances';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const signed = (d: number) => `${d >= 0 ? '+' : '−'}${Math.round(Math.abs(d) * 100)}%`;

/** Chance, once a trial is a month or three away, that the other side's witness becomes reachable. */
export const WITNESS_CHANCE = 0.5;
/** Months before the scene can come again, whatever the trial. */
export const WITNESS_COOLDOWN = 24;
/** Agents to find what the witness would rather the jury did not know. */
export const DIG_COST = 1500;
/** You need both: agents who find the dirt (intrigue) and a tongue to use it on the stand (oratory). */
export const breakOdds = (s: GameState) => clamp((fx.checkChance(s, 'intrigue', 8) + fx.checkChance(s, 'oratory', 8)) / 2, 0.1, 0.9);
export const BREAK_WIN = 0.07;
export const BREAK_LOSE = -0.04;
/** The purse: a share of your money, never less than 5,000. */
export const buyCost = (s: GameState) => Math.round(Math.max(5_000, s.player.money * 0.05) / 500) * 500;
/** Chance he keeps the purse and shows it to the jury. */
export const BUY_BACKFIRE = 0.3;
export const BUY_WIN = 0.06;
export const BUY_LOSE = -0.08;
export const BUY_EXPOSURE = 5;
/** Men at his door at night: more clients, more men, and a surer message. */
export const scareOdds = (s: GameState) => clamp(0.3 + s.player.clients / 500, 0.3, 0.75);
export const SCARE_WIN = 0.06;
export const SCARE_LOSE = -0.09;
/** The question for the accused's slaves: before Augustus he may free them first, as Milo did; after, the state buys them. */
export const SALE_TO_STATE_YEAR = -8;
export const slaveOdds = (s: GameState) => (s.year >= SALE_TO_STATE_YEAR ? { frees: 0, breaks: 0.4, holds: 0.6 } : { frees: 0.4, breaks: 0.25, holds: 0.35 });
export const SLAVES_FREED = 0.04;
export const SLAVES_BREAK = 0.1;
export const SLAVES_HOLD = -0.06;

const GREEKS = ['Asclepiades', 'Dionysius', 'Lysanias', 'Apollonius', 'Diodorus', 'Hermippus', 'Nicanor', 'Theodotus'];

const opp = (s: GameState) => { const t = s.player.trial!; return s.people[t.playerRole === 'defendant' ? t.prosecutorId : t.defendantId]; };
const edge = (s: GameState, d: number) => { const t = s.player.trial!; t.edge = (t.edge ?? 0) + d; return `your chance at trial ${signed(d)}, now ${pct(trialChance(s, 'self'))}`; };
const W = (c: Record<string, unknown>) => String(c.witness);
const isPros = (s: GameState) => s.player.trial?.playerRole === 'prosecutor';
const slavesBlocked = (s: GameState) => (!isPros(s) ? 'Only the prosecutor can demand the slaves of the accused.' : s.player.trial?.charge === 'civil' ? 'A civil suit is not a matter for the torturer.' : null);

export function witnessMonthly(s: GameState): void {
  const t = s.player.trial;
  if (s.gameOver || s.pending.length || player(s).exiled || !s.player.inRome || !t) return;
  if (s.flags.witnessAt !== undefined && s.stats.monthsPlayed - s.flags.witnessAt < WITNESS_COOLDOWN) return;
  const ahead = t.year * 12 + t.month - absMonth(s);
  const o = opp(s);
  if (ahead < 1 || ahead > 3 || !o?.alive || !chance(s, WITNESS_CHANCE)) return;
  s.flags.witnessAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'witness_theirs', ctx: { tid: t.id, witness: t.charge === 'repetundae' ? pick(s, GREEKS) : freshName(s) } });
}

/** Who he is and what he will swear, by the charge and by which side of the court you stand on. */
function whoHeIs(s: GameState, c: Record<string, unknown>): string {
  const t = s.player.trial!;
  const o = shortName(opp(s));
  if (t.playerRole === 'prosecutor') {
    return t.charge === 'repetundae'
      ? `${W(c)}, the first man of a Greek city in ${o}'s old province, has come to Rome with a decree of his city in praise of its governor, and he will swear that ${o} took nothing that was not his due. Verres had such a delegation from Messana, and everyone knew what its praise had cost.`
      : `${W(c)}, a Roman knight and an old friend of ${o}'s house, will swear that on the day in question ${o} was with him at his villa, far from Rome. Clodius had such a friend from Interamna once, until a consular swore he had seen Clodius in Rome that very day.`;
  }
  switch (t.charge) {
    case 'repetundae': return `${W(c)}, a Greek of your old province, has come to Rome with ${o}'s delegation of provincials, and he will swear to every sum your staff took from his city. The Greeks do not keep an oath as Romans do, the advocates say; but this one has brought his city's accounts, and the jurors can read.`;
    case 'ambitus': return `${W(c)}, a divisor of your tribe, one of the men who carry a candidate's money through the tribes on the night before the vote, has gone over to ${o}. He will swear that he carried yours, and name the men he paid.`;
    case 'vis': return `${W(c)}, a cobbler from the street where the fighting was, will swear that he saw your men come with swords under their cloaks, and you behind them.`;
    case 'maiestas': return `${W(c)}, a military tribune who served under you, will swear that he heard you speak against ${s.year >= -27 ? 'Caesar' : 'the majesty of the Roman people'} at your own table.`;
    case 'sacrilege': return `${W(c)}, an attendant of the temple, will swear that he stood beside you when you took the auspices, and that you announced signs that no one saw.`;
    case 'peculatus': return `${W(c)}, a clerk of the treasury, has kept the ledgers, and he will swear whose hand made the false entries.`;
    case 'civil': return `${W(c)}, a neighbour of yours, will swear for ${o} in the suit ${t.claim ?? 'over your land'}.`;
    default: return `${W(c)} will swear for ${o}, and the jurors will believe him.`;
  }
}

const slaveHint = (s: GameState) => {
  const o = slaveOdds(s);
  const parts: string[] = [];
  if (o.frees) parts.push(`${pct(o.frees)} he frees them first, as Milo did, and the jury asks why (your chance ${signed(SLAVES_FREED)})`);
  parts.push(`${pct(o.breaks)} one of them breaks under torture and says what you need (${signed(SLAVES_BREAK)})`);
  parts.push(`${pct(o.holds)} they say nothing against him on the rack, and that clears him (${signed(SLAVES_HOLD)})`);
  return parts.join('; ');
};

const EV: Record<string, EventDef> = {
  witness_theirs: {
    id: 'witness_theirs', image: '👁', title: () => 'Their Witness',
    valid: (s, c) => s.player.trial?.id === String(c.tid) && !!opp(s)?.alive,
    text: (s, c) => `${whoHeIs(s, c)}\n\nHe is the best thing ${shortName(opp(s))} has. He lodges near the Forum and dines out most evenings, and your freedman knows where. Your chance at trial now: ${pct(trialChance(s, 'self'))}.`,
    options: [
      { label: 'Dig into his past, and break him on the stand.',
        hint: (s) => `−${DIG_COST.toLocaleString()} denarii for agents; intrigue and oratory check ${pct(breakOdds(s))}: his oath is worth nothing (your chance ${signed(BREAK_WIN)}); otherwise the jury takes you for a slanderer (${signed(BREAK_LOSE)})`,
        blocked: (s) => (s.player.money < DIG_COST ? `You need ${DIG_COST.toLocaleString()} denarii for agents.` : null),
        effect: (s, c) => {
          const cost = fx.money(s, -DIG_COST);
          return chance(s, breakOdds(s))
            ? fx.join(`By the day you know ${W(c)}'s debts, his quarrel with his brother and the name he used at Puteoli. On the stand he contradicts himself twice, and the benches laugh`, cost, edge(s, BREAK_WIN))
            : fx.join(`Your agents find gossip and nothing more. What you hint at on the stand, ${W(c)} denies with a dignity that wins the jurors`, cost, edge(s, BREAK_LOSE));
        } },
      { label: 'Send him a purse to forget what he saw.',
        labelFn: (s) => `Send him a purse to forget what he saw (${buyCost(s).toLocaleString()} denarii).`,
        hint: (s) => `−${buyCost(s).toLocaleString()} denarii; bribery exposure +${BUY_EXPOSURE}; ${pct(1 - BUY_BACKFIRE)} he finds business abroad (your chance ${signed(BUY_WIN)}); ${pct(BUY_BACKFIRE)} he keeps it and shows it to the jury (${signed(BUY_LOSE)}, dignitas −3)`,
        blocked: (s) => (s.player.money < buyCost(s) ? 'You cannot raise his price.' : null),
        effect: (s, c) => {
          const cost = fx.money(s, -buyCost(s));
          s.player.bribeRisk += BUY_EXPOSURE;
          return chance(s, BUY_BACKFIRE)
            ? fx.join(`${W(c)} keeps the purse, and on the day he holds it up to the jury and says who sent it`, cost, `bribery exposure +${BUY_EXPOSURE}`, edge(s, BUY_LOSE), fx.dignitas(s, -3))
            : fx.join(`${W(c)} remembers an urgent matter at Brundisium, and takes ship the week before the trial`, cost, `bribery exposure +${BUY_EXPOSURE}`, edge(s, BUY_WIN));
        } },
      { label: 'Send men to his door at night.',
        hint: (s) => `${pct(scareOdds(s))}, better with more clients: he forgets what he saw (your chance ${signed(SCARE_WIN)}); otherwise he shows the court his bruises (${signed(SCARE_LOSE)}, popularity −3)`,
        effect: (s, c) => (chance(s, scareOdds(s))
          ? fx.join(`Your men say very little, and stand very close. In court ${W(c)} remembers nothing clearly`, edge(s, SCARE_WIN))
          : fx.join(`${W(c)} comes to court with his arm in a sling and tells the jury who sent the men`, edge(s, SCARE_LOSE), fx.popularity(s, -3))) },
      { label: 'Leave him: demand the slaves of the accused instead.',
        hint: (s) => `A slave's word on the rack outweighs a free man's oath. ${slaveHint(s)}`,
        hidden: (s) => !!slavesBlocked(s), blocked: (s) => slavesBlocked(s),
        effect: (s) => {
          const o = slaveOdds(s);
          const r = rand(s);
          const who = shortName(opp(s));
          if (r < o.frees) return fx.join(`Before you can ask for them, ${who} stands his slaves before the praetor and frees them all: as freedmen, no one can put them to the question. You ask the jury what he was afraid they would say`, edge(s, SLAVES_FREED));
          if (r < o.frees + o.breaks) return fx.join(`${s.year >= SALE_TO_STATE_YEAR ? 'The slaves are sold to the state, and as public property put to the question.' : `${who} will not be seen to refuse you in front of the jury, and hands them over.`} On the second day his steward's boy screams out what you came for, and the clerks write it down`, edge(s, SLAVES_BREAK));
          return fx.join(`${s.year >= SALE_TO_STATE_YEAR ? 'The slaves are sold to the state and put to the question.' : `${who} hands them over without a word.`} They say on the rack what they said at home, and his advocates make the jury hear every word of it`, edge(s, SLAVES_HOLD));
        } },
      { label: 'Let him speak, and answer him in court.', hint: () => 'Nothing changes: you meet his testimony on the day',
        effect: (_s, c) => `You will meet ${W(c)} in court, with the facts and the water-clock` },
    ],
  },
};
Object.assign(EVENTS, EV);
