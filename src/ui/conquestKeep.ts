// Conquest on the shelf (R731): the war that is being fought, and what was won, each under a key of its own. A life's saves
// are never touched from here.
import { FIRST, warOf, WARS } from '../data/conquest';
import { BATTLES } from '../data/conquest/battles';
import { inWords } from '../engine/house';
import { pack, unpack, laurelOf, type Laurel } from '../engine/conquest/save';
import { remember, type Habits } from '../engine/conquest/habits';
import type { Conquest } from '../engine/conquest/state';
import { isMade } from '../engine/conquest/factum';
import { homeward, withHouse } from './conquestDuxKeep';

const KEY = 'first-citizen-conquest-v1', WON = 'first-citizen-conquest-laurels', KNOWN = 'first-citizen-conquest-habits';
export function keptWar(): Conquest | undefined { try { const t = localStorage.getItem(KEY); return t ? unpack(t) : undefined; } catch { return undefined; } }
export function keepWar(c: Conquest | undefined): void { if (c?.dux) homeward(c); try { if (c) localStorage.setItem(KEY, JSON.stringify(c)); else localStorage.removeItem(KEY); } catch { /* it lasts as long as the page is open */ } }
export function laurels(): Laurel[] { try { const l = JSON.parse(localStorage.getItem(WON) ?? '[]') as Laurel[]; return Array.isArray(l) ? l : []; } catch { return []; } }
export function crown(c: Conquest): void { if (c.won !== c.me || isMade(c.war)) return; try { localStorage.setItem(WON, JSON.stringify([...laurels(), laurelOf(c)].slice(-60))); } catch { /* unremembered */ } }
/** What you are known for, from one war to the next. */
export function habits(): Habits | undefined { try { const h = JSON.parse(localStorage.getItem(KNOWN) ?? 'null') as Habits | null; return h && typeof h.n === 'number' && h.of ? h : undefined; } catch { return undefined; } }
export function learnHabits(c: Conquest): void { try { localStorage.setItem(KNOWN, JSON.stringify(remember(habits(), c))); } catch { /* nobody talks */ } }
/** What the first page says beside Conquest. */
export function warLine(): string {
  const c = keptWar(), won = new Set(laurels().filter((l) => l.war !== FIRST.id).map((l) => l.war + l.me)).size, all = WARS.length * 2;
  return c && c.phase !== 'over' ? `${warOf(c.war).name}, turn ${c.turn}` : won ? `${won} of ${all} sides won` : `${inWords(WARS.length)} wars and ${inWords(BATTLES.length)} great battles`;
}
export function toFile(c: Conquest, name: string): void {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([pack(withHouse(c))], { type: 'text/plain' })); a.download = `first-citizen conquest ${name}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
