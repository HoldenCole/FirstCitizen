// The night before the vote. The month before the comitia, a candidate in Rome gets one last decision, with his
// chances shown before and after: pay the divisores in the tribes, walk the Campus at dawn with every client he
// has, or spread a story about the man running against him. Or sleep, and trust what he has built.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ELECTION_MONTH, OFFICES } from '../data/offices';
import { chance } from './rng';
import { addOpinion, shortName } from './util';
import { winChance } from './elections';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const BRIBE = 20_000;
const WALK = 6;
/** The chance after a change to the candidacy, measured and then undone. */
function chanceIf(s: GameState, f: (c: NonNullable<GameState['player']['candidacy']>) => () => void): number {
  const c = s.player.candidacy!;
  const undo = f(c);
  const p = winChance(s, c.office);
  undo();
  return p;
}
const withBribe = (s: GameState) => chanceIf(s, (c) => { c.spent += BRIBE; return () => { c.spent -= BRIBE; }; });
const withWalk = (s: GameState) => chanceIf(s, (c) => { c.effort += WALK; return () => { c.effort -= WALK; }; });
const withSmear = (s: GameState) => chanceIf(s, (c) => { const r = c.rival!; r.push -= 4; return () => { r.push += 4; }; });
/** Feeding the procession: 25 denarii a client. */
const walkCost = (s: GameState) => s.player.clients * 25;
const OMEN = 3;
const GREET = 2;
const TRIBES = ['tribe Romilia', 'tribe Pollia', 'tribe Galeria', 'tribe Fabia', 'tribe Cornelia', 'tribe Aemilia', 'tribe Voltinia'];
/** The prerogative century's vote moves the rest: applied once, when polling day is resolved. */
const omen = (s: GameState) => (s.flags.omenYear === s.year ? 0 : s.flags.prerogFor ? OMEN : -OMEN);
const applyOmen = (s: GameState) => { if (s.flags.omenYear !== s.year) { s.player.candidacy!.effort = Math.max(0, s.player.candidacy!.effort + omen(s)); s.flags.omenYear = s.year; } };
const withDay = (s: GameState, d: number) => chanceIf(s, (c) => { const x = omen(s) + d; c.effort += x; return () => { c.effort -= x; }; });
const liveRival = (s: GameState) => { const r = s.player.candidacy?.rival; return r && !r.withdrawn && s.people[r.id]?.alive ? r : undefined; };

export function electionEveMonthly(s: GameState): void {
  const c = s.player.candidacy;
  if (!c || c.year !== s.year || s.month !== ELECTION_MONTH - 1 || !s.player.inRome || s.flags.eveYear === s.year) return;
  s.flags.eveYear = s.year;
  // from AD 14 the Senate chooses the magistrates (Tacitus, Annals 1.15): no tribes, no Campus, no prerogative century
  if (senateChooses(s)) { s.pending.push({ eventId: 'senate_eve', ctx: {} }); return; }
  s.pending.push({ eventId: 'election_eve', ctx: {} });
  s.flags.prerogFor = chance(s, winChance(s, c.office)) ? 1 : 0; // the lot for the prerogative century, drawn now and shown on the day
  s.pending.push({ eventId: 'polling_day', ctx: {} });
  // written tablets came in with the ballot laws of 139–107 BC; under the emperors from AD 14 the Senate elects
  const tablets = s.year >= -139 && !(s.era === 'principate' && s.year >= 14);
  if (tablets && s.player.candidacy?.rival && chance(s, 0.5)) s.pending.push({ eventId: 'polling_baskets', ctx: {} }); // the count, at the ballot baskets
}

export const CHALLENGE = 4;
export const STUFF = 3;
export const STUFF_CAUGHT = 0.3;
const challengeOdds = (s: GameState) => fx.checkChance(s, 'oratory', 8);
export const senateChooses = (s: GameState) => s.era === 'principate' && s.year >= 14;
/** The Senate's eve: a night at the consulars' doors, or a dinner and a gift for each of them. */
export const CALLS_INFLUENCE = 8;
export const GIFTS = 10_000;
export const GIFTS_EXPOSURE = 6;
const withGifts = (s: GameState) => chanceIf(s, (c) => { c.spent += GIFTS; return () => { c.spent -= GIFTS; }; });

const EV: Record<string, EventDef> = {
  // Under the emperors the consuls read out the candidates and the fathers voted; from Trajan's time by secret ballot
  // (Pliny, Letters 3.20, 4.25). Candidates still went round the houses of the consulars, and the Senate asked Trajan
  // to curb their dinners and presents (Letters 6.19).
  senate_eve: {
    id: 'senate_eve', image: '🌙', title: () => 'The Night Before the Senate Votes',
    valid: (s) => !!s.player.candidacy && s.player.candidacy.year === s.year,
    text: (s) => {
      const c = s.player.candidacy!;
      return `Tomorrow the consuls read out the names of the candidates for the ${OFFICES[c.office].name.toLowerCase()}, and the fathers in the Curia choose. There is no crowd on the Campus to win now, only six hundred men who know you, and remember what you said about them. Your friends say your chance stands at ${pct(winChance(s, c.office))}.`;
    },
    options: [
      { label: 'Sleep. You have done what you can.', hint: (s) => `Stress +2; your chance stays at ${pct(winChance(s, s.player.candidacy!.office))}`, effect: (s) => fx.join('You sleep badly, and rise before dawn', fx.stress(s, 2)) },
      { label: 'Spend the night going round the consulars\' doors.', hint: (s) => `Influence −${CALLS_INFLUENCE}; stress +4; your chance becomes ${pct(withWalk(s))}`,
        blocked: (s) => (s.player.influence < CALLS_INFLUENCE ? `You need ${CALLS_INFLUENCE} influence.` : null),
        effect: (s) => { s.player.candidacy!.effort += WALK; return fx.join('Door after door, lamp after lamp: old men in their night-tunics hear you out and promise nothing', fx.influence(s, -CALLS_INFLUENCE), fx.stress(s, 4)); } },
      { label: 'Send a dinner and a present to each of the consulars.', hint: (s) => `−${GIFTS.toLocaleString()} denarii; your chance becomes ${pct(withGifts(s))}; your exposure to a bribery charge grows (+${GIFTS_EXPOSURE})`,
        blocked: (s) => (s.player.money < GIFTS ? `You need ${GIFTS.toLocaleString()} denarii.` : null),
        effect: (s) => { s.player.candidacy!.spent += GIFTS; s.player.bribeRisk += GIFTS_EXPOSURE; return fx.join('Silver cups and Falernian go out from your house to every consular on the Palatine and the Esquiline', fx.money(s, -GIFTS), `bribery exposure +${GIFTS_EXPOSURE}`); } },
    ],
  },
  // Each candidate could post his own guards (custodes) at the baskets where the tablets were dropped (Varro, On Farming 3.5.18);
  // a basket found stuffed with tablets in one hand was a scandal, and a candidate who sat out the count at the Villa Publica
  // heard of it first.
  polling_baskets: {
    id: 'polling_baskets', image: '🧺', title: () => 'At the Ballot Baskets',
    valid: (s) => !!s.player.candidacy && s.player.candidacy.year === s.year && !!liveRival(s),
    text: (s) => `The afternoon wears on. You wait in the shade of the Villa Publica while the tablets are counted, and one of your guards at the baskets comes running: in the ${TRIBES[(Math.abs(s.year) + 3) % TRIBES.length]}, the basket holds more tablets than the century has voters, half of them in the same hand, and all for ${shortName(s.people[liveRival(s)!.id])}.`,
    options: [
      { label: 'Challenge the basket before the presiding consul.', hint: (s) => `Oratory check ${pct(challengeOdds(s))}: the false tablets are thrown out (your rival's support −${CHALLENGE}); otherwise the consul rules the count good, and you look a bad loser (dignitas −2)`,
        effect: (s) => {
          const r = liveRival(s)!;
          if (fx.roll(s, challengeOdds(s))) { r.push = Math.max(0, r.push - CHALLENGE); r.bribing = true; return `You hold up a fistful of tablets in one hand, all in one slanting script, and the consul has the basket recounted. (Your rival's support −${CHALLENGE}; he is now known to be buying votes)`; }
          return fx.join('The consul looks at the tablets, and at you, and rules the count good.', fx.dignitas(s, -2));
        } },
      { label: 'Have your own guards even the score.', hint: () => `Your support +${STUFF}; ${pct(STUFF_CAUGHT)} it is seen: dignitas −8, and bribery exposure +10`,
        effect: (s) => {
          s.player.candidacy!.effort += STUFF;
          if (chance(s, STUFF_CAUGHT)) { s.player.bribeRisk += 10; return fx.join(`Your guards drop a few hundred tablets of their own into the next basket, and a juror's freedman sees them do it. (Support +${STUFF}; bribery exposure +10)`, fx.dignitas(s, -8)); }
          return `Your guards drop a few hundred tablets of their own into the next basket. Nobody sees. (Support +${STUFF})`;
        } },
      { label: 'Let it go: the count is the count.', hint: () => 'Nothing changes', effect: () => 'You go back to the shade and wait.' },
    ],
  },

  election_eve: {
    id: 'election_eve', image: '🌙', title: () => 'The Night Before the Vote',
    valid: (s) => !!s.player.candidacy && s.player.candidacy.year === s.year,
    text: (s) => {
      const c = s.player.candidacy!;
      const r = liveRival(s);
      return `Tomorrow the ${OFFICES[c.office].assembly === 'centuriate' ? 'centuries' : 'tribes'} gather on the Campus Martius to choose the ${OFFICES[c.office].name.toLowerCase()}. Your whitened toga is laid out. Your agents say your chance stands at ${pct(winChance(s, c.office))}.${r ? ` ${shortName(s.people[r.id])} is said to be counting his votes too.` : ''} One night is left.`;
    },
    options: [
      { label: 'Sleep. You have done what you can.', hint: (s) => `Your chance stays at ${pct(winChance(s, s.player.candidacy!.office))}`, effect: (s) => fx.join('You sleep badly, and rise before dawn', fx.stress(s, 2)) },
      { label: 'Send the divisores into the tribes with silver.', hint: (s) => `−${BRIBE.toLocaleString()} denarii; your chance becomes ${pct(withBribe(s))}; your exposure to a bribery charge grows (+12)`,
        blocked: (s) => (s.player.money < BRIBE ? `You need ${BRIBE.toLocaleString()} denarii.` : null),
        effect: (s) => { s.player.candidacy!.spent += BRIBE; s.player.bribeRisk += 12; return fx.join('Purses change hands in the tribal halls all night', fx.money(s, -BRIBE), 'bribery exposure +12'); } },
      { label: 'Walk the Campus at dawn with every client you have.', hint: (s) => `Wine and bread for every man: −${walkCost(s).toLocaleString()} denarii; stress +6; your chance becomes ${pct(withWalk(s))}`,
        blocked: (s) => (s.player.clients < 20 ? 'You need at least 20 clients to make a show.' : s.player.money < walkCost(s) ? `You need ${walkCost(s).toLocaleString()} denarii to feed them.` : null),
        effect: (s) => { s.player.candidacy!.effort += WALK; return fx.join(`You walk down to the Campus with ${s.player.clients} men around you. Voters see a winner`, fx.money(s, -walkCost(s)), fx.stress(s, 6)); } },
      { label: 'Spread a story about your rival.', labelFn: (s) => { const r = liveRival(s); return r ? `Spread a story about ${shortName(s.people[r.id])}.` : 'Spread a story about your rival.'; },
        hint: (s) => (liveRival(s) ? `Your chance becomes ${pct(withSmear(s))}; 30% it is traced to you: dignitas −6` : ''),
        blocked: (s) => (!liveRival(s) ? 'No named rival is standing against you.' : null),
        effect: (s) => {
          const r = liveRival(s)!;
          r.push = Math.max(0, r.push - 4);
          const name = shortName(s.people[r.id]);
          if (chance(s, 0.3)) return fx.join(`The story about ${name} spreads, and so does the name of the man who started it`, fx.dignitas(s, -6));
          return `By morning every voter has heard what ${name} did with the grain money. Nobody knows who said it first.`;
        } },
    ],
  },
  // Polling day. The lot picks the prerogative century, which votes first, and its vote is taken as an omen by all
  // the rest. Then one last move: silver at the voting bridges, an augur's thunder to put the vote off, a greeting
  // for every century as it crosses, or a graceful withdrawal from a race you cannot win.
  polling_day: {
    id: 'polling_day', image: '🗳', title: () => 'Polling Day',
    valid: (s) => !!s.player.candidacy && s.player.candidacy.year === s.year,
    text: (s) => {
      const c = s.player.candidacy!;
      const tribe = TRIBES[Math.abs(s.year) % TRIBES.length];
      const first = OFFICES[c.office].assembly === 'centuriate' ? `the juniors of the ${tribe}, the prerogative century,` : `the ${tribe}`;
      return `Dawn on the Campus Martius. The urn is shaken, and the lot falls on ${first} to vote first. ${s.flags.prerogFor ? 'They vote for you' : 'They vote against you'}. The crowd murmurs that the gods have spoken, and the others usually follow the first. Your chance now: ${pct(withDay(s, 0))}.`;
    },
    options: [
      { label: 'Let the voting run its course.', hint: (s) => `Your chance stays at ${pct(withDay(s, 0))}`, effect: (s) => { applyOmen(s); return 'You stand by the voting bridge and wait for the count'; } },
      { label: 'Greet every century by name as it crosses the bridge.', hint: (s) => `Stress +5; your chance becomes ${pct(withDay(s, GREET))}`,
        effect: (s) => { applyOmen(s); s.player.candidacy!.effort += GREET; return fx.join('All day you shake hands and remember names: the men see a candidate who knows them', fx.stress(s, 5)); } },
      { label: 'Have a friendly augur hear thunder, and put the vote off a day.', hint: (s) => `Influence −10; the bad omen is undone: your chance becomes ${pct(withDay(s, OMEN))}. 25% it is exposed: dignitas −5, and the false omen is remembered`,
        hidden: (s) => !!s.flags.prerogFor, blocked: (s) => (s.flags.prerogFor ? 'The first century voted for you.' : s.player.influence < 10 ? 'You need 10 influence.' : null),
        effect: (s) => {
          s.flags.omenYear = s.year; // the bad omen never lands
          s.flags.falseOmens = (s.flags.falseOmens ?? 0) + 1;
          const out = fx.influence(s, -10);
          if (chance(s, 0.25)) return fx.join('The augur hears thunder from a clear sky, and everyone knows who asked him to', out, fx.dignitas(s, -5));
          return fx.join('Thunder, says the augur, on the left. The assembly is dismissed until tomorrow, and the omen of the first century is forgotten', out);
        } },
      { label: 'Withdraw with grace before the count.', hint: () => 'You do not stand this year; dignitas +2; your rival\'s opinion +15', hidden: (s) => !!s.flags.prerogFor, blocked: (s) => (s.flags.prerogFor ? 'The first century voted for you.' : null),
        effect: (s) => { s.flags.omenYear = s.year; const r = liveRival(s); if (r) addOpinion(s.people[r.id], 15, 'You withdrew with grace'); s.player.candidacy = undefined; return fx.join('You walk to the tribunal and withdraw your name. Men who expected a bad loser see a gentleman', fx.dignitas(s, 2)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
