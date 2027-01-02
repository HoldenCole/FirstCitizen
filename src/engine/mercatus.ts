// Market day, once and not again (R895): the scenes of data/mercatus.ts, each once in a life, between the old kinds of day
// (nundinae.ts). When a life has had them all, going down is an afternoon with its small gain and no window.
import { MARKET_LINES, MARKET_SCENES, type MarketScene } from '../data/mercatus';
import * as fx from './effects';
import { EVENTS } from './events';
import { hasAtrium, newToRome } from './house';
import { lot } from './origoState';
import { told, type Pick } from './scenae';
import type { GameState } from './types';

const key = (id: string): string => `mkt_${id}`;
const suits = (s: GameState, w: MarketScene): boolean => !w.house || (hasAtrium(s) && !newToRome(s));
for (const w of MARKET_SCENES) {
  const id = key(w.id);
  EVENTS[id] = told({ id, image: w.image, title: () => w.title, valid: (s) => s.player.inRome && suits(s, w) }, {
    beat: (s) => ({ text: w.text, opts: w.opts.map((o): Pick => ({ say: o.say, then: o.then, g: o.g, ...(o.k ? { p: fx.checkChance(s, o.k, (o.d ?? 5) - 2), bad: o.bad ?? '', bg: o.bg } : {}) })) }), acts: 1,
  });
}
/** A scene of the market that he has not had, marked as had; '' when there is none left. */
export function marketScene(s: GameState): string {
  const left = MARKET_SCENES.filter((w) => !s.flags[key(w.id)] && suits(s, w)).sort((a, b) => lot(s.seed, a.id) - lot(s.seed, b.id))[0];
  if (!left) return '';
  s.flags[key(left.id)] = 1; return key(left.id);
}
/** An afternoon there, when nothing new is to be met with. */
export function marketStroll(s: GameState): string {
  const n = s.flags.mkt_n ?? 0; s.flags.mkt_n = n + 1;
  return fx.join(MARKET_LINES[(lot(s.seed, 'mkt') + n) % MARKET_LINES.length], n % 3 === 2 ? fx.influence(s, 1) : n % 3 === 1 ? fx.popularity(s, 1) : '', fx.stress(s, -2));
}
