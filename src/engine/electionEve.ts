// The night before the vote. The month before the comitia, a candidate in Rome gets one last decision, with his
// chances shown before and after: pay the divisores in the tribes, walk the Campus at dawn with every client he
// has, or spread a story about the man running against him. Or sleep, and trust what he has built.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ELECTION_MONTH, OFFICES } from '../data/offices';
import { chance } from './rng';
import { shortName } from './util';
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
const liveRival = (s: GameState) => { const r = s.player.candidacy?.rival; return r && !r.withdrawn && s.people[r.id]?.alive ? r : undefined; };

export function electionEveMonthly(s: GameState): void {
  const c = s.player.candidacy;
  if (!c || c.year !== s.year || s.month !== ELECTION_MONTH - 1 || !s.player.inRome || s.flags.eveYear === s.year) return;
  s.flags.eveYear = s.year;
  s.pending.push({ eventId: 'election_eve', ctx: {} });
}

const EV: Record<string, EventDef> = {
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
          r.push -= 4;
          const name = shortName(s.people[r.id]);
          if (chance(s, 0.3)) return fx.join(`The story about ${name} spreads, and so does the name of the man who started it`, fx.dignitas(s, -6));
          return `By morning every voter has heard what ${name} did with the grain money. Nobody knows who said it first.`;
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
