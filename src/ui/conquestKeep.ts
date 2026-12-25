// Conquest on the shelf (R731): the war that is being fought, and what was won, each under a key of its own. A life's saves
// are never touched from here.
import { FIRST, warOf, WARS } from '../data/conquest';
import { BATTLES } from '../data/conquest/battles';
import { inWords } from '../engine/house';
import { pack, unpack, laurelOf, type Laurel } from '../engine/conquest/save';
import { remember, type Habits } from '../engine/conquest/habits';
import { other, type Conquest } from '../engine/conquest/state';
import { end } from '../engine/conquest/rules';
import { stepOf } from '../engine/conquest/duo';
import { isMade } from '../engine/conquest/factum';
import { homeward, withHouse } from './conquestDuxKeep';

const KEY = 'first-citizen-conquest-v1', WON = 'first-citizen-conquest-laurels', KNOWN = 'first-citizen-conquest-habits';
export function keptWar(): Conquest | undefined { try { const t = localStorage.getItem(KEY); return t ? unpack(t, true) : undefined; } catch { return undefined; } }
export function keepWar(c: Conquest | undefined): void { if (c?.dux) homeward(c); try { if (c) localStorage.setItem(KEY, JSON.stringify(c)); else localStorage.removeItem(KEY); } catch { /* it lasts as long as the page is open */ } }
export function laurels(): Laurel[] { try { const l = JSON.parse(localStorage.getItem(WON) ?? '[]') as Laurel[]; return Array.isArray(l) ? l : []; } catch { return []; } }
export function crown(c: Conquest): void { if (c.won !== c.me || isMade(c.war)) return; try { localStorage.setItem(WON, JSON.stringify([...laurels(), laurelOf(c)].slice(-60))); } catch { /* unremembered */ } }
/** What you are known for, from one war to the next. */
export function habits(): Habits | undefined { try { const h = JSON.parse(localStorage.getItem(KNOWN) ?? 'null') as Habits | null; return h && typeof h.n === 'number' && h.of ? h : undefined; } catch { return undefined; } }
export function learnHabits(c: Conquest): void { try { localStorage.setItem(KNOWN, JSON.stringify(remember(habits(), c))); } catch { /* nobody talks */ } }
/** A war that has been decided is written down once, also when he went away in the hour that decided it (R748); one that comes from a file has been written down where it was fought. */
export function writeDown(c: Conquest): void { if (c.phase !== 'over' || !c.due) return; delete c.due; crown(c); if (c.war !== FIRST.id) learnHabits(c); keepWar(c); }
/** The war that is given up for another is lost for the man who was sent to it, if it had begun in earnest: he goes home beaten, and not as if he had never been there (R748). */
export const inEarnest = (c: Conquest): boolean => c.phase !== 'over' && !!c.dux && !c.dux.fell && (c.turn > 2 || c.tally.won + c.tally.lost > 0);
export function forsake(c: Conquest | undefined): void { if (!c || !inEarnest(c)) return; end(c, other(c.me), 'terms'); homeward(c); }
/** A letter of the war that lies on the table (R748): the answer to one's own letter is `new`, the letter that one is answering is `same`, and any other is one that has been answered. */
export function letterIs(x: Conquest, old = keptWar()): 'new' | 'same' | 'old' { return !x.two?.letter || !old?.two?.letter || old.seed !== x.seed || old.war !== x.war || stepOf(x) > stepOf(old) ? 'new' : stepOf(x) === stepOf(old) && !old.two.sent ? 'same' : 'old'; }
/** What the first page says beside Conquest. */
export function warLine(): string {
  const c = keptWar(), won = new Set(laurels().filter((l) => l.war !== FIRST.id).map((l) => l.war + l.me)).size, all = WARS.length * 2;
  return c && c.phase !== 'over' ? `${warOf(c.war).name}, turn ${c.turn}` : won ? `${won} of ${all} sides won` : `${inWords(WARS.length)} wars and ${inWords(BATTLES.length)} great battles`;
}
export function toFile(c: Conquest, name: string): void {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([pack(withHouse(c))], { type: 'text/plain' })); a.download = `first-citizen conquest ${name}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
