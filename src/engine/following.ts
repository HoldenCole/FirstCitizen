// The scenes of your following (state in engine/followingState.ts).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import * as fx from './effects';
import { addOpinion, age, player, shortName } from './util';
import { bonded } from './bonds';
import { MAX_FOLLOWERS, addFollower, dropFollower, followers } from './followingState';

const consular = (s: GameState) => player(s).offices.some((o) => o.office === 'consul');
/** The father he is the son of, if that father was your boyhood friend or is your sworn friend. */
export const friendSon = (s: GameState, p: Person): Person | undefined => {
  const f = s.people[p.fatherId ?? ''];
  if (!f) return undefined;
  return (s.player.friends ?? []).includes(f.id) || bonded(s, f.id, 'amicitia') ? f : undefined;
};
const candidate = (s: GameState): Person | undefined => {
  const have = new Set(followers(s).map((p) => p.id));
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && !p.hist && p.familyId !== s.playerFamilyId && !s.families[p.familyId]?.alliance && !have.has(p.id) && age(s, p) >= (s.year < 14 ? 30 : 25) && age(s, p) <= 40 && p.opinion >= 10).sort((a, b) => b.opinion + (friendSon(s, b) ? 100 : 0) - a.opinion - (friendSon(s, a) ? 100 : 0))[0];
};
const ASKS = [
  { key: 'staff', ask: 'asks for a place on your staff when you next hold a province, or a word to a governor who will take him', cost: (_s: GameState) => 'influence −3', pay: (s: GameState) => fx.influence(s, -3), need: (s: GameState) => (s.player.influence < 3 ? 'You need 3 influence' : null) },
  { key: 'campaign', ask: 'is standing for office and asks for 5,000 toward his campaign', cost: (_s: GameState) => '−5,000 denarii', pay: (s: GameState) => fx.money(s, -5000), need: (s: GameState) => (s.player.money < 5000 ? 'You need 5,000 denarii' : null) },
  { key: 'court', ask: 'is accused of extortion by a man of the other side and asks you to lead his defence', cost: (_s: GameState) => 'stress +5; dignitas −1', pay: (s: GameState) => fx.join(fx.stress(s, 5), fx.dignitas(s, -1)), need: (_s: GameState) => null },
];

export function followingMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled || !s.player.inRome || !consular(s)) return;
  if (s.flags.followAt !== undefined && s.stats.monthsPlayed - s.flags.followAt < 12) return;
  if (!chance(s, 0.05)) return;
  const fs = followers(s);
  if (fs.length && chance(s, 0.5)) {
    s.flags.followAt = s.stats.monthsPlayed;
    const a = pick(s, ASKS); const f = pick(s, fs);
    s.pending.push({ eventId: 'follower_ask', ctx: { pid: f.id, key: a.key } });
    return;
  }
  const c = fs.length < MAX_FOLLOWERS ? candidate(s) : undefined;
  if (!c) return;
  s.flags.followAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'follower_offer', ctx: { pid: c.id } });
}

const P = (s: GameState, c: Record<string, unknown>) => s.people[String(c.pid)];
const EV: Record<string, EventDef> = {
  follower_offer: {
    id: 'follower_offer', image: '🧑‍🤝‍🧑', title: (s, c) => `${shortName(P(s, c))} Asks to Be Your Man`,
    valid: (s, c) => !!P(s, c)?.alive && followers(s).length < MAX_FOLLOWERS,
    text: (s, c) => `${shortName(P(s, c))}, a young senator of ${age(s, P(s, c))}, has walked behind you to the Senate three mornings running. Today he asks it outright: may he count himself one of your men? ${followers(s).length ? `You have ${followers(s).length} already.` : 'You have none yet; a consular without a following is a monument, not a power.'}${friendSon(s, P(s, c)) ? ` He is the son of ${shortName(friendSon(s, P(s, c))!)}, ${(s.player.friends ?? []).includes(friendSon(s, P(s, c))!.id) ? 'your friend since boyhood' : 'your sworn friend'}, and says his father sent him.` : ''}`,
    options: [
      { label: 'Take him on.', hint: (s) => `Votes +1 in every election for each follower (now ${followers(s).length}, at most 4); influence +1 a month while you have 3 or more; he rides with you as a legate when you command and sits on your benches if you are tried; he will come to you for help, and leave if refused`,
        effect: (s, c) => { const p = P(s, c); addFollower(s, p); addOpinion(p, 15, 'He took me on as one of his men'); return fx.join(`${shortName(p)} walks at your shoulder from tomorrow`, `followers: ${followers(s).length}`, `${shortName(p)} +15`); } },
      { label: 'Not yet. Let him prove himself.', hint: (s, c) => `${shortName(P(s, c))} −5`, effect: (s, c) => { addOpinion(P(s, c), -5, 'He kept me at arm\'s length'); return `${shortName(P(s, c))} bows and keeps walking behind you anyway (−5)`; } },
    ],
  },
  follower_ask: {
    id: 'follower_ask', image: '🙏', title: (s, c) => `${shortName(P(s, c))} Needs You`,
    valid: (s, c) => followers(s).some((p) => p.id === String(c.pid)),
    text: (s, c) => `${shortName(P(s, c))}, one of your men, ${ASKS.find((a) => a.key === c.key)!.ask}. The others are watching to see what being your man is worth.`,
    options: [
      { label: 'Stand by him.', hint: (s, c) => `${ASKS.find((a) => a.key === c.key)!.cost(s)}; ${shortName(P(s, c))} +10; every follower +3`,
        blocked: (s, c) => ASKS.find((a) => a.key === c.key)!.need(s),
        effect: (s, c) => { for (const f of followers(s)) addOpinion(f, f.id === String(c.pid) ? 10 : 3, 'He stood by his man'); return fx.join('You do it, and are seen to do it', ASKS.find((a) => a.key === c.key)!.pay(s), `${shortName(P(s, c))} +10, the others +3`); } },
      { label: 'Tell him he must manage alone.', hint: (s, c) => `${shortName(P(s, c))} leaves your following (−20); every other follower −5`,
        effect: (s, c) => { const p = P(s, c); dropFollower(s, p); addOpinion(p, -20, 'He abandoned me when I needed him'); for (const f of followers(s)) addOpinion(f, -5, 'He abandoned one of his men'); return fx.join(`${shortName(p)} is seen the next week at another consular's door`, `followers: ${followers(s).length}`); } },
    ],
  },
};
Object.assign(EVENTS, EV);
