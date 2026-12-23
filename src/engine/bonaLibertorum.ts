// What a freedman leaves. A patron had a claim on his freedman's estate: under the praetor's edict, half of it if the
// freedman passed over his patron without leaving sons of his own; from the Papian law of AD 9, a share whenever a rich
// freedman left fewer than three children (Gaius, Institutes 3.39-42). The sons were citizens, and could be clients.
import type { GameState, Servant } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick, randInt } from './rng';
import * as fx from './effects';
import { player } from './util';
import { household } from './householdState';
import { absMonth } from './courts';

export const estateOf = (x: Servant) => 2000 + x.skill * 1500;
/** The patron's lawful claim: half the estate when the law allows it, else nothing. */
export const claim = (s: GameState, sons: number, estate: number) => ((s.year >= 9 ? sons < 3 : sons === 0) ? Math.round(estate / 2) : 0);
const lawText = (s: GameState) => (s.year >= 9 ? 'the Papian law gives you half when he leaves fewer than three children' : 'the praetor\'s edict gives you half only if he left no sons');

export function bonaLibertorumMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || player(s).exiled) return;
  const old = household(s).filter((x) => x.freed && absMonth(s) - x.since >= 180 && !x.id.startsWith('foster_'));
  if (!old.length || !chance(s, 0.01)) return;
  const x = pick(s, old);
  s.pending.push({ eventId: 'freedman_estate', ctx: { id: x.id, name: x.name, estate: estateOf(x), sons: randInt(s, 0, 3) } });
  s.player.household = household(s).filter((y) => y !== x);
  s.sflags.vernaNext = [x.role, x.name, 'dead', absMonth(s) + 2, x.skill].join('|'); // somebody will ask for his place (engine/vernae.ts)
}

const N = (c: Record<string, unknown>) => String(c.name);
const E = (c: Record<string, unknown>) => Number(c.estate);
const S = (c: Record<string, unknown>) => Number(c.sons);
const kids = (c: Record<string, unknown>) => (S(c) ? `${S(c)} son${S(c) > 1 ? 's' : ''}` : 'no sons');

const EV: Record<string, EventDef> = {
  freedman_estate: {
    id: 'freedman_estate', image: '⚱', title: (_s, c) => `${N(c)} Is Dead`,
    text: (s, c) => `${N(c)}, your freedman for many years, has died in his own bed. He leaves an estate of about ${E(c).toLocaleString('en-US')} denarii and ${kids(c)}. His will names ${S(c) ? 'his sons' : 'a friend from his guild'} as heir. You are his patron: ${lawText(s)}.`,
    options: [
      { label: 'Claim the patron\'s half in court.', hint: (s, c) => `+${claim(s, S(c), E(c)).toLocaleString('en-US')} denarii; your other freedmen take note (loyalty −5); clients −2`,
        blocked: (s, c) => (claim(s, S(c), E(c)) ? null : `The law gives you nothing here: ${lawText(s)}`),
        effect: (s, c) => { for (const y of household(s)) if (y.freed) y.loyalty = Math.max(0, y.loyalty - 5); return fx.join(`The praetor finds for you`, fx.money(s, claim(s, S(c), E(c))), 'your freedmen\'s loyalty −5', fx.clients(s, -2)); } },
      { label: 'Take a quarter quietly, and keep his family close.', hint: (_s, c) => `+${Math.round(E(c) / 4).toLocaleString('en-US')} denarii; clients +1`,
        effect: (s, c) => fx.join(`His heirs bring you a quarter with thanks and relief`, fx.money(s, Math.round(E(c) / 4)), fx.clients(s, 1)) },
      { label: 'Let it all go to his heirs, and pay for his tomb.', hint: () => '−500 denarii; clients +3; dignitas +1', blocked: (s) => (s.player.money < 500 ? 'You need 500 denarii' : null),
        effect: (s, c) => fx.join(`A tomb on the Appian Way, with your name above his: "${N(c)}, freedman, to his patron"`, fx.money(s, -500), fx.clients(s, 3), fx.dignitas(s, 1)) },
    ],
  },
};
Object.assign(EVENTS, EV);
