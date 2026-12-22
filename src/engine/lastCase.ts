// The old man's last case. Cato the Elder, at eighty-five, rose in the assembly to accuse Servius Galba of
// massacring the Lusitanians who had surrendered to him: he lost (Galba brought his weeping children onto the Rostra),
// but Rome remembered that he had tried. A man who has been consul is still asked to speak when his voice is thin.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import { addOpinion, age, player, shortName, stat } from './util';
import { enemyOf } from './rivalState';
import { reigningPrinceps } from './court';
import { aetasQuiet } from './oldAgeState';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
/** Your oratory, less what the years have taken from your voice. */
export const lastChance = (s: GameState) => clamp(0.25 + stat(player(s), 'oratory') / 30 - (age(s, player(s)) - 70) / 50, 0.1, 0.85);

export function lastCaseMonthly(s: GameState): void {
  const pc = player(s);
  if (!aetasQuiet(s) || s.flags.lastCaseSeen || s.gameOver || pc.exiled || s.pending.length || !s.player.inRome || age(s, pc) < 70 || !pc.offices.some((o) => o.office === 'consul' || o.office === 'praetor') || !chance(s, 0.02)) return;
  const prince = reigningPrinceps(s)?.id;
  // a man who has commanded armies (a former praetor or consul), and not Caesar himself
  const accused = enemyOf(s, (p) => !p.hist && p.id !== prince && p.offices.some((o) => o.office === 'praetor' || o.office === 'consul'));
  if (!accused) return;
  s.flags.lastCaseSeen = 1;
  s.pending.push({ eventId: 'last_case', ctx: { aid: accused.id } });
}

const EV: Record<string, EventDef> = {
  last_case: {
    id: 'last_case', image: '🏛', title: () => 'One more speech',
    text: (s, c) => { const a = s.people[String(c.aid)]; const pc = player(s); return `A delegation of provincials has come all the way to Rome to accuse ${shortName(a)} of butchering men who had surrendered to him. No young advocate will touch the case: ${shortName(a)} has too many friends. So they have come to you, because you are ${age(s, pc)}, because you have been everything a Roman can be, and because, as their spokesman puts it with great tact, you no longer have a career to lose.\n\nYour voice is not what it was. Your memory for the law is.`; },
    valid: (s, c) => !!s.people[String(c.aid)]?.alive,
    options: [
      { label: 'Take the case, and speak for them yourself.', hint: (s) => `Oratory, less your years: ${pct(lastChance(s))} the jury condemns him (dignitas +10, popularity +4); otherwise he is acquitted, but Rome honours you for trying (dignitas +3). Either way health −5 and his opinion −30`,
        effect: (s, c) => {
          const a = s.people[String(c.aid)]; addOpinion(a, -30, 'you accused him in your old age');
          if (fx.roll(s, lastChance(s))) return fx.join(`You speak for two hours, sitting down for the last of them. When the urns are counted, ${shortName(a)} is condemned. Men who were not born when you were consul stand up as you are helped out. (${shortName(a)}'s opinion −30)`, fx.dignitas(s, 10), fx.popularity(s, 4), fx.health(s, -5));
          return fx.join(`${shortName(a)} brings his small children onto the platform, weeping, and the jury weeps with them, and acquits. But they stand when you leave. (${shortName(a)}'s opinion −30)`, fx.dignitas(s, 3), fx.health(s, -5));
        } },
      { label: 'Give them a letter to a younger man, and your notes.', hint: () => 'Clients +3 (the provincials are grateful); nothing risked', effect: (s) => fx.join('You write a letter that a younger advocate will not dare refuse, and send your notes on the law with it.', fx.clients(s, 3)) },
      { label: 'Tell them you are too old.', hint: () => 'Nothing gained or lost', effect: () => 'They thank you, and go. It is the first time anyone has believed you when you said it.' },
    ],
  },
};
Object.assign(EVENTS, EV);
