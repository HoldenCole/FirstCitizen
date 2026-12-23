// Clients adrift. A Roman's clients were his strength, and when he fell they had to find another door to stand at
// in the morning: when Cicero went into exile in 58 BC his friends counted who still called on his brother, and
// when Milo went to Massilia in 52 his gangs and his voters went looking for new patrons. A rival's ruin is a
// harvest, if you want it to be; or a chance to be generous to a beaten house.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { clamp } from './rng';
import * as fx from './effects';
import { shortName } from './util';

// The trigger, clientsAdrift, lives in courts.ts (exileNpc) to keep the import graph acyclic.

const fam = (s: GameState, c: Record<string, unknown>) => s.families[String(c.fam)];
const rel = (s: GameState, c: Record<string, unknown>, d: number) => { const f = fam(s, c); if (!f) return ''; f.relation = clamp((f.relation ?? 0) + d, -100, 100); return `the house of ${f.nomen}: regard ${d >= 0 ? '+' : '−'}${Math.abs(d)}`; };

const EV: Record<string, EventDef> = {
  clients_adrift: {
    id: 'clients_adrift', image: '🚪', title: () => 'Men at Your Door',
    valid: (s, c) => !!fam(s, c),
    text: (s, c) => { const p = s.people[String(c.pid)]; return `${shortName(p)} left for exile three days ago, and this morning there are strange faces among your callers: a dozen men in worn togas who stood at his door for years, and now stand at yours, holding their caps. Their spokesman, a grain-factor with a limp, says they are men of good character who have lost their patron through no fault of their own. They would be grateful for a new one. Those of his house who are left will be watching what you do.`; },
    options: [
      { label: 'Take them all in.', hint: () => 'Clients +12, influence +2; the beaten house hates you for it (their regard −15)',
        effect: (s, c) => fx.join('You give each a coin and a place in the morning line. Within a month they are calling you their patron in the Forum as if they had never known another.', fx.clients(s, 12), fx.influence(s, 2), rel(s, c, -15)) },
      { label: 'Take the useful ones; send the rest back to his family.', hint: () => 'Clients +5; their regard −5',
        effect: (s, c) => fx.join('You keep the grain-factor and the two who can deliver a voting tribe, and send the others to his son with your compliments.', fx.clients(s, 5), rel(s, c, -5)) },
      { label: 'Send them all back to his house: a patron\'s duty does not end with exile.', hint: () => 'Dignitas +3; the beaten house remembers it (their regard +20), and the feud may soften',
        effect: (s, c) => fx.join('You tell them their patron is still alive, and his house still stands, and that you will not be the man who picks his bones. The story goes round the Forum by noon.', fx.dignitas(s, 3), rel(s, c, 20)) },
    ],
  },
};
Object.assign(EVENTS, EV);
