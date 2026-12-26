// Conquest (R740): the houses of the player's own commanders, under a key of their own. A war carries only what it needs of its
// man (engine/conquest/duxWar.ts); his house is written up here when he goes, when he falls, and when the war is over. Who has
// no commander, or wants none, finds everything as it was.
import { FIRST, warOf, type War, type WarId } from '../data/conquest';
import { canServe, manOf, newHouse, whoGoes, type House, type Man } from '../engine/conquest/dux';
import { callBack, choose, comeHome, deal, enlist, type Letter } from '../engine/conquest/duxRoad';
import type { Way } from '../engine/conquest/duxWays';
import { openWar } from '../engine/conquest/begin';
import type { Habits } from '../engine/conquest/habits';
import type { Conquest, Level, Who } from '../engine/conquest/state';

const KEY = 'first-citizen-conquest-dux-v1', MOST = 8;
interface Shelf { v: 1; off?: true; houses: House[] }
let shelf: Shelf | undefined;
const good = (h: unknown): h is House => { const x = h as House; return !!x && x.v === 1 && Array.isArray(x.men) && !!x.men[x.now] && Array.isArray(x.wars) && Array.isArray(x.foes) && typeof x.rng === 'number'; };
function read(): Shelf { if (!shelf) { try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Shelf | null; shelf = s?.v === 1 && Array.isArray(s.houses) ? { ...s, houses: s.houses.filter(good) } : { v: 1, houses: [] }; } catch { shelf = { v: 1, houses: [] }; } } return shelf; }
function write(): void { try { localStorage.setItem(KEY, JSON.stringify(read())); } catch { /* it lasts as long as the page is open */ } }
export const houses = (): readonly House[] => read().houses;
export const houseOf = (seed: number): House | undefined => read().houses.find((h) => h.seed === seed);
/** The house that was last at war stands first. */
export function putHouse(h: House, front = true): void { const s = read(), i = s.houses.findIndex((x) => x.seed === h.seed); if (i >= 0 && !front) s.houses[i] = h; else s.houses = [h, ...s.houses.filter((x) => x.seed !== h.seed)].slice(0, MOST); write(); }
export const without = (): boolean => !!read().off;
export function goWithout(on: boolean): void { const s = read(); if (on) s.off = true; else delete s.off; write(); }

// —— who is asked for this war ——
export interface Draft { war: WarId; me: Who; house: House; man: Man; letter?: Letter; /** nobody has seen him before */ fresh: boolean }
let turn = 0, dice = Math.floor(Math.random() * 2 ** 31), names = 0, faces = 0;
export function anotherMan(): void { turn++; }
export function anotherName(): void { names++; }
export function anotherFace(): void { faces++; }
const able = (w: War, me: Who): House[] => read().houses.filter((h) => canServe(h, w, me));
export function draftFor(w: War, me: Who): Draft {
  const l = able(w, me), i = turn % (l.length + 1), old = l[i];
  if (old) { const letter = old.letters?.find((x) => x.war === w.id && x.me === me); return { war: w.id, me, house: old, man: whoGoes(old, w, me), ...(letter ? { letter } : {}), fresh: false }; }
  const h = newHouse(dice + turn * 6151, w, me, names, faces); return { war: w.id, me, house: h, man: manOf(h), fresh: true };
}
/** Goes with him, or without. `from` is the war that is fought again: who had nobody there has nobody now. */
export function joins(c: Conquest, from?: Conquest): Conquest {
  if (read().houses.some((h) => h.away)) { for (const h of read().houses) callBack(h); write(); } // the war that is given up is given up for him too
  if (c.war === FIRST.id || c.dux || (from ? !from.dux : without())) return c;
  const d = draftFor(warOf(c.war), c.me), h = JSON.parse(JSON.stringify(d.house)) as House; enlist(c, h, d.letter); putHouse(h); again(); return c;
}
const again = (): void => { turn = 0; names = 0; faces = 0; dice = Math.floor(Math.random() * 2 ** 31); };
/** The war that a letter speaks of, with the house to which it was written. */
export function follow(seed: number, l: Letter, level: Level, known?: Habits): Conquest | undefined {
  const h = houseOf(seed); if (!h || !canServe(h, warOf(l.war), l.me)) return undefined; for (const x of read().houses) if (x.seed !== seed) callBack(x);
  const c = openWar(l.war, l.me, level, Math.floor(Math.random() * 2 ** 31), known), x = JSON.parse(JSON.stringify(h)) as House; enlist(c, x, l); putHouse(x); again(); return c;
}
/** For keepWar: whatever has become of him is written down at once, so that no going back undoes it. */
export function homeward(c: Conquest): House | undefined {
  const d = c.dux, h = d && houseOf(d.house); if (!d || !h) return undefined;
  if (d.fell || c.phase === 'over') { const was = JSON.stringify(h); comeHome(h, c); if (JSON.stringify(h) !== was) putHouse(h, false); }
  return h;
}
export function known(h: House, w: Way): void { choose(h, w); putHouse(h, false); }
/** The letters on his table; after a war that was given up they are written again. */
export function lettersOf(h: House): Letter[] { if (!h.letters && h.wars.length && !h.away) { h.letters = deal(h); putHouse(h, false); } return h.letters ?? []; }
/** Where the road goes on, for the page of choosing. */
export const nextStep = (): Letter | undefined => { const h = read().off ? undefined : read().houses[0]; return h?.wars.length ? lettersOf(h)[0] : undefined; };

// —— with a war, as a file ——
export const withHouse = (c: Conquest): Conquest => { const h = c.dux && houseOf(c.dux.house); return h ? { ...c, house: h } as Conquest : c; };
export function fromFile(c: Conquest): Conquest { const x = c as Conquest & { house?: unknown }; if (good(x.house) && c.dux && !houseOf(c.dux.house)) putHouse(x.house); delete x.house; delete c.due; return c; }
/** For the tests. */
export const forget = (): void => { shelf = undefined; again(); };
