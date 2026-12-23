// The debt of a praiser. A man who stood up at your trial to swear to your character expected the same when his own
// turn came, and in Rome it always came: Cicero spent half his career defending men who had once spoken for him, and
// complained of it. To refuse was to tell all Rome that your word could not be returned.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import * as fx from './effects';
import { exileNpc } from './courts';
import { addOpinion, player, shortName } from './util';
import { neededByHistory } from './historyLock';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const ACQUIT = 0.55;
const praiser = (s: GameState): Person | undefined => { const p = s.people[s.sflags.laudBy ?? '']; return p?.alive && !p.exiled ? p : undefined; };

export function laudReturnMonthly(s: GameState): void {
  if (!s.sflags.laudBy) return;
  if (!praiser(s)) { delete s.sflags.laudBy; return; }
  if (neededByHistory(s, praiser(s))) return; // no jury may send him away yet
  const pc = player(s);
  if (s.year - (s.flags.laudAt ?? s.year) < 3 || pc.exiled || !s.player.inRome || s.player.trial || s.gameOver || s.pending.length || !chance(s, 0.01)) return;
  s.pending.push({ eventId: 'laud_return', ctx: { pid: s.sflags.laudBy } });
  delete s.sflags.laudBy;
}

const P = (s: GameState, c: Record<string, unknown>) => s.people[String(c.pid)];
const EV: Record<string, EventDef> = {
  laud_return: {
    id: 'laud_return', image: '🗣', title: () => 'He Spoke for You Once',
    valid: (s, c) => !!P(s, c)?.alive && !P(s, c).exiled,
    text: (s, c) => `${shortName(P(s, c))}, who led the men who swore to your character at your trial, is on trial himself: extortion, they say, and the evidence is not nothing. His freedman brings a note in his own hand. It does not mention the debt. It does not need to.`,
    options: [
      { label: 'Stand on his bench, in person, and swear to his character.', hint: () => `${pct(ACQUIT)} he is acquitted (his opinion +25); otherwise you have sworn for a convicted man (dignitas −4), and he goes into exile thanking you (his opinion +10). Either way the debt is paid`,
        effect: (s, c) => { const p = P(s, c); if (fx.roll(s, ACQUIT)) { addOpinion(p, 25, 'You spoke for him at his trial'); return fx.join('You stand among his praisers and say what he once said of you. He is acquitted by six votes, and embraces you on the steps.', `${shortName(p)}'s opinion +25`); } addOpinion(p, 10, 'You stood by him'); return fx.join('You swear to his honesty; the jury does not believe either of you. He goes into exile thanking you.', (exileNpc(s, p), ''), fx.dignitas(s, -4), `${shortName(p)}'s opinion +10`); } },
      { label: 'Send a written testimony instead.', hint: () => 'A lesser thing, and everyone knows it: his opinion +5',
        effect: (s, c) => { const p = P(s, c); addOpinion(p, 5, 'You sent a letter for his trial'); return fx.join('Your letter is read out to the jury by a clerk with a cold. It is correct and careful, and it changes nothing.', `${shortName(p)}'s opinion +5`); } },
      { label: 'Plead other business.', hint: () => 'His opinion −30; his house −10; men note that your word is not returned (dignitas −2)',
        effect: (s, c) => { const p = P(s, c); addOpinion(p, -30, 'You would not speak for him'); const f = s.families[p.familyId]; if (f) f.relation = clamp(f.relation - 10, -100, 100); return fx.join('You are, regrettably, engaged on the day. He does not write again.', `${shortName(p)}'s opinion −30`, fx.dignitas(s, -2)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
