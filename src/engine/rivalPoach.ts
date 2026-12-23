// A rival house courts one of your followers: match his offer, hold him to his word, shame the rival, or let him go.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import * as fx from './effects';
import { addOpinion, player, shortName } from './util';
import { dropFollower, followers } from './followingState';
import { headHere, remember, rivals } from './rivalState';

const MATCH = 4000;
/** The chance he keeps his word when reminded of it: his liking for you against the rival's purse. */
export const loyaltyOdds = (p: Person) => Math.max(0.2, Math.min(0.9, 0.5 + p.opinion / 200));

export function rivalPoachMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || player(s).exiled || !s.player.inRome) return;
  if (s.flags.poachAt !== undefined && s.stats.monthsPlayed - s.flags.poachAt < 36) return;
  const fs = followers(s);
  if (!fs.length || !chance(s, 0.015)) return;
  const f = pick(s, fs);
  const heads = rivals(s).map((r) => ({ r, h: headHere(s, r.famId, (p) => p.senator) })).filter((x): x is { r: typeof x.r; h: Person } => !!x.h && x.h.senator && x.h.id !== f.id && x.r.famId !== f.familyId);
  if (!heads.length) return;
  s.flags.poachAt = s.stats.monthsPlayed;
  const { r, h } = pick(s, heads);
  s.pending.push({ eventId: 'follower_poached', ctx: { pid: f.id, rid: h.id, fam: r.famId } });
}

const F = (s: GameState, c: Record<string, unknown>) => s.people[String(c.pid)];
const R = (s: GameState, c: Record<string, unknown>) => s.people[String(c.rid)];
const leave = (s: GameState, c: Record<string, unknown>, d: number, why: string) => {
  const f = F(s, c); dropFollower(s, f); if (d) addOpinion(f, d, why);
  return fx.join(`${shortName(f)} is seen at ${shortName(R(s, c))}'s door the next morning`, `followers: ${followers(s).length}`);
};

const EV: Record<string, EventDef> = {
  follower_poached: {
    id: 'follower_poached', image: '🐍', title: (s, c) => `${shortName(R(s, c))} Is Courting ${shortName(F(s, c))}`,
    valid: (s, c) => followers(s).some((p) => p.id === String(c.pid)) && !!R(s, c)?.alive,
    text: (s, c) => `${shortName(F(s, c))}, one of your men, has dined three times this month at the house of ${shortName(R(s, c))}, whose family is your rival. The talk in the Forum is that he has been promised money for his next canvass and a place on a governor's staff. He has not come to you about it. He is waiting to see whether you notice, and what you will pay to keep him.`,
    options: [
      { label: `Match the offer (${MATCH.toLocaleString('en-US')} denarii).`, hint: (s, c) => `−${MATCH.toLocaleString('en-US')} denarii; ${shortName(F(s, c))} stays and +10`,
        blocked: (s) => (s.player.money < MATCH ? `You need ${MATCH.toLocaleString('en-US')} denarii` : null),
        effect: (s, c) => { const f = F(s, c); addOpinion(f, 10, 'He paid to keep me'); return fx.join(fx.money(s, -MATCH), `${shortName(f)} stays (+10)`); } },
      { label: 'Remind him of the oath he gave you.', hint: (s, c) => `${Math.round(loyaltyOdds(F(s, c)) * 100)}%: he stays: his opinion +5, dignitas +1; otherwise he goes over to ${shortName(R(s, c))} (−10)`,
        effect: (s, c) => {
          const f = F(s, c);
          if (chance(s, loyaltyOdds(f))) { addOpinion(f, 5, 'He reminded me what I owe him'); return fx.join(`${shortName(f)} colours and swears again before witnesses`, `${shortName(f)} +5`, fx.dignitas(s, 1)); }
          return leave(s, c, -10, 'He lectured me about oaths');
        } },
      { label: 'Denounce the bribe in the Senate.', hint: (s, c) => `Influence −3; ${shortName(F(s, c))} stays out of shame; ${shortName(R(s, c))} −20 and his house remembers it`,
        blocked: (s) => (s.player.influence < 3 ? 'You need 3 influence' : null),
        effect: (s, c) => { const r = R(s, c); addOpinion(r, -20, 'You shamed me in the Senate'); remember(s, String(c.fam), `you shamed ${shortName(r)} in the Senate for buying your man`, 'insult'); return fx.join(fx.influence(s, -3), `${shortName(F(s, c))} cannot go now without looking bought`, `${shortName(r)} −20`); } },
      { label: 'Let him go, and say so in public.', hint: (s, c) => `${shortName(F(s, c))} leaves your following; dignitas +1 (a man who keeps no one by force); your other followers −3`,
        effect: (s, c) => { for (const o of followers(s)) if (o.id !== String(c.pid)) addOpinion(o, -3, 'He let one of us go without a fight'); return fx.join(leave(s, c, 0, ''), fx.dignitas(s, 1)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
