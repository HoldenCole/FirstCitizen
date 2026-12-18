// Named rival candidates: the man nearest you in the race campaigns against you, by name. He wins a
// great house's endorsement, buys votes, spreads stories; you answer each move, can prosecute him
// for bribery, or treat with him to stand down. His campaign shows in the race as his own line.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { projectRace } from './elections';
import { scheduleTrial, trialChance } from './courts';
import { ELECTION_MONTH, officeship } from '../data/offices';
import { clamp, pick, rand } from './rng';
import { addOpinion, gentes, log, player, seatsFor, shortName } from './util';
import * as fx from './effects';
/** A line chosen for this month without drawing on the RNG: event text is rendered again and again. */
const stableLine = <T,>(s: { stats: { monthsPlayed: number } }, xs: T[]): T => xs[s.stats.monthsPlayed % xs.length];


const pct = (p: number) => `${Math.round(p * 100)}%`;
const EXPOSE_DIFF = 10;
const ANSWER_DIFF = 9;
const COURT_COST = 5;
const TREAT_INFLUENCE = 10;

/**
 * How good the bribery case against a candidate is. Every candidate's agents hand out dinners: proving
 * it in court before the vote is hard, and a man of a great house, with standing of his own, has friends
 * on the jury benches and witnesses who forget.
 */
/** What a rival can say about you: only stories that fit your life. */
function smears(s: GameState): string[] {
  const pc = player(s);
  const wife = pc.spouseId ? s.people[pc.spouseId] : undefined;
  return [
    'that your grandfather was a freedman who sold fish',
    pc.offices.some((o) => o.office === 'military_tribune') || s.flags.veteran ? 'that you ran from the line in your first campaign' : 'that you have never seen a battle line and never will',
    wife?.alive ? 'that your wife dines with other men' : 'that you keep a Greek flute-girl in a house on the Quirinal',
    'that you owe money to half the bankers of the Forum',
  ];
}

export function caseStrength(s: GameState, p: Person): number {
  return clamp(Math.round(42 - (s.families[p.familyId]?.prestige ?? 0) / 5 - p.dignitas / 100), 20, 42);
}

/** The odds of a conviction if you plead it yourself, unprepared (preparing and an advocate raise them). */
export function prosecuteOdds(s: GameState, p: Person): number {
  const keep = s.player.trial;
  s.player.trial = { id: 'est', charge: 'ambitus', prosecutorId: s.playerId, defendantId: p.id, playerRole: 'prosecutor', strength: caseStrength(s, p), month: s.month, year: s.year, prepared: 0 };
  const odds = trialChance(s, 'self');
  s.player.trial = keep;
  return odds;
}

export function rivalCandidate(s: GameState): Person | undefined {
  const r = s.player.candidacy?.rival;
  if (!r || r.withdrawn) return undefined;
  const p = s.people[r.id];
  return p?.alive && !p.exiled ? p : undefined;
}

/** The man to beat: the strongest named rival near the line between winning and losing. */
function pickRival(s: GameState): Person | undefined {
  const c = s.player.candidacy!;
  const seats = seatsFor(s, c.office);
  const rows = projectRace(s, c.office).filter((r) => !r.isPlayer && s.people[r.id]);
  const near = rows.slice(Math.max(0, seats - 1), seats + 2);
  const p = near[0] ?? rows[0];
  return p ? s.people[p.id] : undefined;
}

/** Each month of a campaign: name the rival, and let him move. */
export function rivalCandidatesMonthly(s: GameState): void {
  const c = s.player.candidacy;
  if (!c || c.year !== s.year || s.month >= ELECTION_MONTH - 1 || s.gameOver) return;
  if (!c.rival) {
    const p = pickRival(s);
    if (!p) return;
    c.rival = { id: p.id, push: 0, moves: 0 };
    log(s, `Your chief rival for the ${officeship(c.office)} is ${shortName(p)}${s.families[p.familyId] ? `, of the ${gentes(s.families[p.familyId].nomen)}` : ''}. He means to beat you.`, 'politics');
    return;
  }
  const p = rivalCandidate(s);
  if (!p || s.pending.length || rand(s) > 0.55) return;
  c.rival.moves++;
  const kind = pick(s, c.rival.bribing ? ['endorse', 'slander'] : ['endorse', 'bribe', 'slander']);
  s.pending.push({ eventId: `rc_${kind}`, ctx: { rival: p.id } });
}

const him = (s: GameState, c: Record<string, string | number>) => s.people[String(c.rival)];
const hisName = (s: GameState, c: Record<string, string | number>) => (him(s, c) ? shortName(him(s, c)) : 'your rival');
const live = (s: GameState, c: Record<string, string | number>) => rivalCandidate(s)?.id === String(c.rival);
const push = (s: GameState, d: number) => { const r = s.player.candidacy?.rival; if (r) r.push = Math.max(0, r.push + d); };

const EV: Record<string, EventDef> = {
  rc_endorse: {
    id: 'rc_endorse', image: '🤝', title: (s, c) => `${hisName(s, c)} Wins a Great Name`,
    valid: live,
    text: (s, c) => {
      const fam = Object.values(s.families).filter((f) => !f.isPlayer && f.id !== him(s, c)?.familyId).sort((a, b) => b.prestige - a.prestige)[0];
      return `${hisName(s, c)} was seen walking down from the Palatine with the head of ${fam ? `the ${gentes(fam.nomen)}` : 'a great house'}, arm in arm. By evening the whole Forum knows: that house and its clients will vote for him. His campaign gains +4.`;
    },
    options: [
      { label: 'Call on the house yourself.', hint: () => `Influence −${COURT_COST}; 50% they split their votes (his gain halved)`, blocked: (s) => (s.player.influence < COURT_COST ? `Needs ${COURT_COST} influence.` : null),
        effect: (s) => { s.player.influence -= COURT_COST; const ok = rand(s) < 0.5; push(s, ok ? 2 : 4); return fx.join(ok ? 'They agree to let their clients vote as they please. His gain is halved' : 'You are received politely and told nothing. His gain stands', `Influence −${COURT_COST}`); } },
      { label: 'Let him have them.', hint: () => 'His campaign +4', effect: (s) => { push(s, 4); return 'There are other houses.'; } },
    ],
  },
  rc_bribe: {
    id: 'rc_bribe', image: '💰', title: (s, c) => `${hisName(s, c)}'s Divisores`,
    valid: live,
    text: (s, c) => `Your freedmen report that the agents of ${hisName(s, c)} are going tribe by tribe with purses: a dinner here, a "gift" there, money left with the divisores who deliver the votes. It is illegal. It also works: his campaign gains +6 if nothing is done.`,
    options: [
      { label: 'Prosecute him for bribery.', hint: (s, c) => `The praetors try no candidate in the middle of his campaign: the trial comes the month after the vote, and his money keeps working until then (his campaign +6). ${him(s, c) ? `About ${pct(prosecuteOdds(s, him(s, c)))} to convict if you plead it yourself unprepared (more with preparation or an advocate). ` : ''}If he wins a seat and is convicted, he loses it to the next man in the poll, perhaps you; lose, and his house hates you`, effect: (s, c) => {
        push(s, 6);
        const r = s.player.candidacy?.rival;
        if (r) r.bribing = true;
        if (s.player.trial) return 'You already have a case before the courts. It will have to wait.';
        scheduleTrial(s, { charge: 'ambitus', prosecutorId: s.playerId, defendantId: String(c.rival), playerRole: 'prosecutor', strength: him(s, c) ? caseStrength(s, him(s, c)) : 35 });
        // after the vote, as the law required: the charge cannot take him out of the race
        s.player.trial!.month = ELECTION_MONTH + 1;
        s.player.trial!.year = s.year;
        return `You lay the charge before the praetor. He sets the trial for the month after the elections (Actions → Law to prepare). Until then his money keeps working: his campaign +6`;
      } },
      { label: 'Expose him in the Forum.', hint: (s) => `Oratory check, ${pct(fx.checkChance(s, 'oratory', EXPOSE_DIFF))}: his campaign −4 and popularity +3; failure: his campaign +6`, effect: (s) => {
        if (fx.roll(s, fx.checkChance(s, 'oratory', EXPOSE_DIFF))) { push(s, -4); return fx.join('You name the divisores from the Rostra, one by one. The crowd hoots his agents out of the Forum', fx.popularity(s, 3)); }
        push(s, 6);
        return 'He has friends in the crowd, and they shout you down. His money keeps working.';
      } },
      { label: 'Outspend him.', hint: () => '−6,000 denarii into your own largesse; his campaign +6 all the same', blocked: (s) => (s.player.money < 6000 ? 'Needs 6,000 denarii.' : null), effect: (s) => {
        push(s, 6);
        const c2 = s.player.candidacy;
        if (c2) c2.spent += 6000;
        s.player.bribeRisk += 8;
        return fx.join('Two can play at dinners', fx.money(s, -6000), 'Bribery exposure +8');
      } },
    ],
  },
  rc_slander: {
    id: 'rc_slander', image: '🗣', title: (s, c) => `What ${hisName(s, c)} Is Saying`,
    valid: live,
    text: (s, c) => `${hisName(s, c)} has a story about you, and he tells it well: ${stableLine(s, smears(s))}. It is going round the barbers' shops.`,
    options: [
      { label: 'Answer him from the Rostra.', hint: (s) => `Oratory check, ${pct(fx.checkChance(s, 'oratory', ANSWER_DIFF))}: popularity +3 and his campaign −3; failure: popularity −4`, effect: (s) => {
        if (fx.roll(s, fx.checkChance(s, 'oratory', ANSWER_DIFF))) { push(s, -3); return fx.join('You turn the story on him so neatly that the crowd repeats your joke instead of his', fx.popularity(s, 3)); }
        return fx.join('Denying it only spreads it further', fx.popularity(s, -4));
      } },
      { label: 'Say nothing.', hint: () => 'Popularity −2', effect: (s) => fx.join('A dignified silence. Some take it for guilt', fx.popularity(s, -2)) },
    ],
  },
};
Object.assign(EVENTS, EV);

/** Odds he stands down when you treat with him: the further behind he is, and the warmer his house, the likelier. */
export function treatChance(s: GameState): number {
  const p = rivalCandidate(s);
  if (!p) return 0;
  const rows = projectRace(s, s.player.candidacy!.office);
  const mine = rows.find((r) => r.isPlayer)?.score ?? 0;
  const his = rows.find((r) => r.id === p.id)?.score ?? mine;
  const rel = s.families[p.familyId]?.relation ?? 0;
  return clamp(0.2 + (mine - his) / 60 + rel / 200, 0.05, 0.75);
}
const treatPrice = (s: GameState) => Math.max(5000, Math.round(s.player.money * 0.05));

ACTIONS.push({
  id: 'treat_rival', name: 'Treat with Your Rival', category: 'politics',
  desc: 'Meet your chief rival privately and ask him to stand down this year: a sum for his debts, your support next time, a word to his creditors.',
  visible: (s) => !!rivalCandidate(s),
  blocked: (s) => (s.player.influence < TREAT_INFLUENCE ? `Needs ${TREAT_INFLUENCE} influence.` : s.player.money < treatPrice(s) ? `Needs ${treatPrice(s).toLocaleString()} denarii.` : s.flags.treatYear === s.year ? 'He has heard your offer once this year.' : null),
  odds: treatChance,
  gain: (s) => `Influence −${TREAT_INFLUENCE} and ${treatPrice(s).toLocaleString()} denarii, whether he accepts or not. If he accepts, he leaves the race. One try a year.`,
  run: (s) => {
    const p = rivalCandidate(s)!;
    s.flags.treatYear = s.year;
    s.player.influence -= TREAT_INFLUENCE;
    const cost = treatPrice(s);
    const paid = fx.money(s, -cost);
    if (rand(s) < treatChance(s)) {
      s.player.candidacy!.rival!.withdrawn = true;
      addOpinion(p, 10, 'You paid his debts');
      log(s, `${shortName(p)} withdraws from the race.`, 'politics');
      return fx.join(`${shortName(p)} takes your money and announces, with regret, that his health will not allow him to stand this year`, paid, `Influence −${TREAT_INFLUENCE}`);
    }
    addOpinion(p, -5, 'You tried to buy him off');
    push(s, 2);
    return fx.join(`${shortName(p)} keeps your gift and tells everyone you tried to buy him. His campaign +2`, paid, `Influence −${TREAT_INFLUENCE}`);
  },
});

