// The escort. A candidate went down to the Forum every morning of his canvass with a crowd around him, and Rome
// counted heads: Quintus Cicero's handbook (Commentariolum 34–38) tells his brother that the size of the escort is
// itself a canvass, the public's poll of who is winning. Clients walked for nothing; friends lent theirs; and some
// candidates simply hired a crowd.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { pollYear, toPolls } from './romanYear';
import { chance } from './rng';
import * as fx from './effects';

export const HIRE = 2000;
export const HIRE_CAUGHT = 0.3;
export const BORROWED = 2;
const pct = (p: number) => `${Math.round(p * 100)}%`;
/** Your own clients: one vote's worth for every 25 who walk, at most 4; a thin escort (under 25) is read as a losing campaign. */
export const ownVotes = (s: GameState) => (s.player.clients < 25 ? -2 : Math.min(4, Math.floor(s.player.clients / 25)));

function votes(s: GameState, d: number): void {
  const c = s.player.candidacy;
  if (!c) return;
  s.flags.escortVotes = (s.flags.escortVotesYear === c.year ? s.flags.escortVotes ?? 0 : 0) + d;
  s.flags.escortVotesYear = c.year;
}
const sign = (n: number) => (n >= 0 ? `+${n}` : `−${-n}`);

export function escortMonthly(s: GameState): void {
  const c = s.player.candidacy;
  if (!c || c.year !== pollYear(s) || s.gameOver || s.pending.length || !s.player.inRome || s.flags.escortSeen === c.year || (imperialNames(s) && s.year >= 14)) return; // once the Senate elects, nobody counts your crowd
  if (toPolls(s) > 4 || toPolls(s) < 2 || !chance(s, 0.4)) return;
  s.flags.escortSeen = c.year;
  s.pending.push({ eventId: 'canvass_escort', ctx: {} });
}

const EV: Record<string, EventDef> = {
  canvass_escort: {
    id: 'canvass_escort', image: '👥', title: () => 'The morning escort',
    valid: (s) => !!s.player.candidacy, // the candidacy can lapse while the scene waits
    // a man who stands year after year does not read the same morning each time
    text: (s) => `${(s.player.candidacy?.year ?? 0) % 2 ? 'The boys who sell chickpeas on the Sacred Way are laying bets on the candidates again, by the number of men who come down the hill behind each.' : 'Every morning of the canvass you walk down to the Forum, and every morning Rome counts the men walking with you.'} Yesterday your rival came down the Sacred Way with a crowd that filled the street from wall to wall, and the shopkeepers stood in their doorways to watch. You have ${s.player.clients} clients on your books. The handbooks say a candidate's escort is a poll the whole city reads.`,
    options: [
      { label: 'Call out every client you have.', hint: (s) => `Money −${s.player.clients * 10} (bread and a coin for each); votes ${sign(ownVotes(s))}`,
        blocked: (s) => (s.player.clients < 25 ? 'Too few clients to make a crowd: a thin escort is read as a losing campaign' : s.player.money < s.player.clients * 10 ? 'Not enough money to feed them' : null),
        effect: (s) => { const v = ownVotes(s); votes(s, v); return fx.join('Your atrium fills before dawn, and you go down to the Forum in a crowd.', fx.money(s, -s.player.clients * 10), `${sign(v)} in the election`); } },
      { label: 'Ask your friends to lend you their clients.', hint: () => `Influence −3; votes +${BORROWED}`, blocked: (s) => (s.player.influence < 3 ? 'You have no favours left to ask' : null),
        effect: (s) => { votes(s, BORROWED); s.player.influence -= 3; return `Three senators send their freedmen and their clients to walk with you. Influence −3, +${BORROWED} in the election.`; } },
      { label: 'Hire a crowd.', hint: () => `Money −${HIRE.toLocaleString()}; ${pct(1 - HIRE_CAUGHT)} it passes for support (votes +3); ${pct(HIRE_CAUGHT)} someone recognises the men from the gladiator games (votes −3)`,
        blocked: (s) => (s.player.money < HIRE ? 'Not enough money' : null),
        effect: (s) => {
          if (chance(s, HIRE_CAUGHT)) { votes(s, -3); return fx.join('By the second morning the Forum knows that your crowd was hired by the day, and the wits ask what they charge for applause (−3 in the election).', fx.money(s, -HIRE)); }
          votes(s, 3); return fx.join('A fine, loud crowd, and nobody asks where it came from (+3 in the election).', fx.money(s, -HIRE));
        } },
      { label: 'Walk down with your household and a few friends.', hint: () => 'Votes −1 (Rome counts a small escort as a losing campaign)',
        effect: (s) => { votes(s, -1); return 'You walk down with your freedmen and two old friends. The shopkeepers watch you pass, and count (−1 in the election).'; } },
    ],
  },
};
Object.assign(EVENTS, EV);
