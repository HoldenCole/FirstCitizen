// Your man in the dock. A great man's followers were the easiest way to strike at him: Cicero defended his friends
// Murena, Sulla and Milo, and lost Milo. A follower is charged with extortion; you decide whether to stand beside him,
// how to plead, and you live with the verdict.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import * as fx from './effects';
import { addOpinion, player, shortName } from './util';
import { dropFollower, followers } from './followingState';
import { enemyOf, remember } from './rivalState';
import { exileNpc } from './courts';
import { neededByHistory } from './historyLock';

export const BUY_OFF = 6000;
export const buyOffOdds = 0.5;
/** Your speech: oratory against an accuser's case; each other follower on the benches adds 3%. */
export const speechOdds = (s: GameState) => Math.min(0.9, fx.checkChance(s, 'oratory', 8) + (followers(s).length - 1) * 0.03);
export const characterOdds = (s: GameState) => Math.min(0.85, 0.35 + player(s).dignitas / 200);

export function followerTrialMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || player(s).exiled || !s.player.inRome) return;
  if (s.flags.ftrialAt !== undefined && s.stats.monthsPlayed - s.flags.ftrialAt < 48) return;
  const fs = followers(s).filter((p) => !neededByHistory(s, p));
  if (!fs.length || !chance(s, 0.008)) return;
  const f = pick(s, fs);
  const a = enemyOf(s, (p) => p.id !== f.id && p.familyId !== f.familyId);
  if (!a) return;
  s.flags.ftrialAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'ftrial_charge', ctx: { pid: f.id, aid: a.id } });
}

const F = (s: GameState, c: Record<string, unknown>) => s.people[String(c.pid)];
const A = (s: GameState, c: Record<string, unknown>) => s.people[String(c.aid)];
const pct = (x: number) => `${Math.round(x * 100)}%`;
const acquitted = (s: GameState, c: Record<string, unknown>, how: string) => {
  const f = F(s, c); addOpinion(f, 25, 'He saved me in court');
  for (const o of followers(s)) if (o.id !== f.id) addOpinion(o, 5, 'He stood by one of us');
  addOpinion(A(s, c), -10, 'You beat me in court');
  return fx.join(`${how} ${shortName(f)} is acquitted`, `${shortName(f)} +25; your other followers +5`, fx.dignitas(s, 2));
};
const convicted = (s: GameState, c: Record<string, unknown>, how: string) => {
  const f = F(s, c); dropFollower(s, f); exileNpc(s, f);
  remember(s, A(s, c).familyId, `you stood behind ${shortName(f)} when they had him convicted`, 'court');
  return fx.join(`${how} ${shortName(f)} is convicted and goes into exile`, `followers: ${followers(s).length}`, fx.dignitas(s, -2));
};

const EV: Record<string, EventDef> = {
  ftrial_charge: {
    id: 'ftrial_charge', image: '⚖', title: (s, c) => `${shortName(F(s, c))} Is Charged`,
    valid: (s, c) => followers(s).some((p) => p.id === String(c.pid)) && !!A(s, c)?.alive,
    text: (s, c) => `${shortName(A(s, c))} has charged ${shortName(F(s, c))}, one of your men, with extortion in his province. Everyone knows whom the charge is really aimed at. ${shortName(F(s, c))} comes to your house in mourning grey, unshaven, and waits in the atrium.`,
    options: [
      { label: 'Lead his defence yourself.', hint: () => 'The trial goes ahead with you as his advocate (stress +5); you choose how to plead', effect: (s, c) => { s.pending.push({ eventId: 'ftrial_speech', ctx: c }); return fx.join(`You embrace him in the atrium, where the clients can see`, fx.stress(s, 5)); } },
      { label: `Buy off the accuser (${BUY_OFF.toLocaleString('en-US')} denarii).`, hint: (s, c) => `−${BUY_OFF.toLocaleString('en-US')} denarii; ${pct(buyOffOdds)} he drops the charge (${shortName(F(s, c))} +15); otherwise he takes the money to the jurors as proof (dignitas −3, and the trial goes ahead)`,
        blocked: (s) => (s.player.money < BUY_OFF ? `You need ${BUY_OFF.toLocaleString('en-US')} denarii` : null),
        effect: (s, c) => {
          const m = fx.money(s, -BUY_OFF);
          if (chance(s, buyOffOdds)) { addOpinion(F(s, c), 15, 'He made the charge go away'); return fx.join(m, `${shortName(A(s, c))} discovers a flaw in his own evidence`, `${shortName(F(s, c))} +15`); }
          s.pending.push({ eventId: 'ftrial_speech', ctx: c });
          return fx.join(m, `${shortName(A(s, c))} reads your offer aloud in the Forum`, fx.dignitas(s, -3));
        } },
      { label: 'Let him face it alone.', hint: (s, c) => `${shortName(F(s, c))} leaves your following (−30); your other followers −5`,
        effect: (s, c) => { const f = F(s, c); dropFollower(s, f); addOpinion(f, -30, 'He left me to the court'); for (const o of followers(s)) addOpinion(o, -5, 'He abandoned one of us'); return fx.join(`${shortName(f)} hires another advocate, and stops coming to your door`, `followers: ${followers(s).length}`); } },
    ],
  },
  ftrial_speech: {
    id: 'ftrial_speech', image: '🗣', title: (s, c) => `The Trial of ${shortName(F(s, c))}`,
    valid: (s, c) => !!F(s, c)?.alive && !F(s, c).exiled,
    text: (s, c) => `The benches are full. ${shortName(A(s, c))} has witnesses from the province and the accounts of a tax-farmer. Your other followers sit behind the accused in grey. It is your turn to speak.`,
    options: [
      { label: 'Answer the evidence point by point.', hint: (s) => `Oratory check with your following on the benches: ${pct(speechOdds(s))} acquittal (dignitas +2, he +25, your other followers +5, the accuser −10); otherwise exile for him (he leaves your following, dignitas −2)`,
        effect: (s, c) => (chance(s, speechOdds(s)) ? acquitted(s, c, 'You take the tax-farmer\'s accounts apart line by line.') : convicted(s, c, 'The accounts are too good.')) },
      { label: 'Ignore the charge: speak of his family, his service and your own name.', hint: (s) => `Your dignitas decides it: ${pct(characterOdds(s))} acquittal (dignitas +2, he +25, your other followers +5, the accuser −10); otherwise exile for him (he leaves your following, dignitas −2)`,
        effect: (s, c) => (chance(s, characterOdds(s)) ? acquitted(s, c, 'You end in tears with his small son held up to the jurors.') : convicted(s, c, 'The jurors have heard great men weep before.')) },
    ],
  },
};
Object.assign(EVENTS, EV);
