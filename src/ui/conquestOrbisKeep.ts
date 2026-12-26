// Conquest: the known world (R763): the shelf it is kept on, and the worlds that were won.
import type { WorldWon } from '../engine/conquest/praemia';
import { goodOrbis, over, type Orbis } from '../engine/conquest/orbis';

const KEY = 'first-citizen-conquest-world', BEST = 'first-citizen-conquest-worlds';
export function keptWorld(): Orbis | undefined { try { const o = JSON.parse(localStorage.getItem(KEY) ?? 'null') as unknown; if (!goodOrbis(o)) return undefined; if (o.realms[o.me].fell) over(o, false); /* kept by an older version, which let a fallen power play on */ return o; } catch { return undefined; } }
export const keep = (o: Orbis | undefined): void => { try { if (o) localStorage.setItem(KEY, JSON.stringify(o)); else localStorage.removeItem(KEY); } catch { /* it lasts as long as the page is open */ } };
export function worlds(): WorldWon[] { try { const l = JSON.parse(localStorage.getItem(BEST) ?? '[]') as WorldWon[]; return Array.isArray(l) ? l.filter((x) => x && typeof x.era === 'string' && Number.isInteger(x.me)) : []; } catch { return []; } }
export const crown = (o: Orbis): void => { if (o.won) try { localStorage.setItem(BEST, JSON.stringify([...worlds(), { era: o.era, me: o.me, level: o.level, turns: o.turn }].slice(-40))); } catch { /* unremembered */ } };
