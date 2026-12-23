// Recipes for the events of chance (data/fortuna) in allEvents.json: a state is looked for in which each may come, and cut down
// to what it needs. Written anew with: FORS_WRITE=1 npx vitest run tests/r726.test.ts -t recipes
import { readFileSync, writeFileSync } from 'node:fs';
import { castFor, fits } from '../../src/engine/fortuna';
import { EVENTS } from '../../src/engine/events';
import { FORTUNA } from '../../src/data/fortuna/index';
import type { Fors } from '../../src/data/fortuna/types';
import { build, type Recipe } from './eventStates';

type Bag = Record<string, unknown>;
const FILE = new URL('./allEvents.json', import.meta.url), DATA = new URL('../../src/data/fortuna/', import.meta.url);
const YEARS: [string, number][] = [['social', -88], ['gracchi', -140], ['tiberius', 25], ['trajan', 110], ['hannibal', -216], ['decius', 251], ['constantine', 330]];
const folk = (y: number): Bag[] => [
  { id: 'xw', familyId: '@fam', nomen: 'Livia', praenomen: '', gender: 'f', birthYear: y - 32, spouseId: '@me' },
  { id: 'xb', familyId: '@fam', nomen: 'Vibius', praenomen: 'Quintus', birthYear: y - 34 },
  { id: 'xs', familyId: '@fam', nomen: 'Vibius', praenomen: 'Marcus', birthYear: y - 14, fatherId: '@me' },
  { id: 'xd', familyId: '@fam', nomen: 'Vibia', praenomen: '', gender: 'f', birthYear: y - 10, fatherId: '@me' },
  { id: 'xf', familyId: 'yf', nomen: 'Fulvius', praenomen: 'Marcus', birthYear: y - 50, opinion: 45, senator: true },
  { id: 'xe', familyId: 'yf', nomen: 'Fulvius', praenomen: 'Servius', birthYear: y - 45, opinion: -45, senator: true },
];
const OWN = ['farm', 'insula', 'mine', 'ship', 'vineyard'].map((type, i) => ({ id: `pr${i}`, type, name: '', condition: 60, boughtYear: -200 }));
/** what differs by his place: at home a senator, a man of money, a poor man; abroad as a soldier, an officer, an exile; on the throne; a ward */
const PLACES: { me: Bag; player?: Bag; d?: Bag; age?: number }[] = [
  { me: { senator: true } }, { me: { senator: false } },
  { me: { senator: false }, player: { money: 40, properties: [] } },
  { me: { senator: false }, player: { soldier: { unit: 'legion', rank: 0, years: 3, province: 'sicilia', enlistedYear: -90, merit: 10 }, inRome: false } },
  { me: { senator: true }, player: { inRome: false, staffPost: { province: 'sicilia', months: 9, governorId: 'xf' } } },
  { me: { senator: true, exiled: true, exiledUntil: 9000 }, player: { inRome: false } },
  { me: { senator: true }, d: { '@princeps': 1 } },
  { me: { senator: false }, age: 12 },
];
const strings = (): string[] => [...new Set(['common', 'senator', 'pecunia', 'domus', 'urbs', 'soldier', 'poor', 'abroad', 'throne', 'ward', 'ages', 'manus'].flatMap((f) => { try { return [...readFileSync(new URL(`${f}.ts`, DATA), 'utf8').matchAll(/keep\(s, '((?:[^'\\]|\\.)*)'\)/g)].map((m) => m[1].replace(/\\'/g, '\'')); } catch { return []; } }))];
const HADS = ['', '0+', '1+', '2+', '0-', '1-', '2-'];

function holds(r: Recipe, f: Fors): Recipe['c'] | undefined {
  try {
    const s = build(r); if (!fits(s, f)) return undefined;
    const c = castFor(s, f, r.c); if (!c) return undefined;
    s.pending = [{ eventId: f.id, ctx: c }];
    return EVENTS[f.id].valid!(s, c) && f.opts.some((_o, i) => !EVENTS[f.id].options[i].blocked!(s, c)) && f.text(s, c) ? c : undefined;
  } catch { return undefined; }
}
export function recipeFor(f: Fors, kept = strings()): Recipe | undefined {
  const near = FORTUNA.filter((x) => x.set === f.set && x !== f).map((x) => x.id);
  for (const [sc, y] of YEARS) for (const pl of PLACES) for (const month of [2, 7, 9, 11]) for (const h of HADS) for (const all of [true, false]) {
    if (!all && !h && month !== 2) continue;
    const princeps = !!pl.d?.['@princeps'];
    const make = (had: string[], keep: string[], who: Bag[], props: unknown[], m = month): Recipe => ({
      id: f.id, sc, y, c: {}, d: { month: m, ...(princeps ? { princepsId: '@me' } : {}), player: { money: 20000, inRome: true, properties: props, ...pl.player }, fortuna: { man: '@me', from: 0, sets: f.set ? [f.set] : [], had: Object.fromEntries(had.map((id) => [id, h])), ...(keep.length ? { kept: keep } : {}) } },
      me: { birthYear: y - (pl.age ?? 40), dignitas: 60, ...pl.me, ...(who.some((p) => p.id === 'xw') ? { spouseId: 'xw' } : {}), childrenIds: who.filter((p) => p.fatherId).map((p) => p.id) },
      pl: who, fam: who.some((p) => p.familyId === 'yf') ? [{ id: 'yf', nomen: 'Fulvius', headId: 'xf' }] : [],
    });
    let had = h ? near : [], keep = all ? kept : [], who = folk(y), props: unknown[] = pl.player?.properties || (!all && !h) ? [] : OWN;
    // people of a "later" scene come with it: any senator will do
    const more = /(who|nm|shortName)\)?\(/.test(String(f.text) + f.opts.map((o) => String(o.good)).join()) && !f.cast ? { who: /domus|fo_d[gv]/.test(f.id) ? (f.id.startsWith('fo_dv') ? 'xw' : f.id.startsWith('fo_dg') ? 'xb' : 'xf') : 'xf' } : {};
    const ok = (a: string[], b: string[], c: Bag[], d: unknown[]): boolean => !!holds({ ...make(a, b, c, d), c: more as Recipe['c'] }, f);
    if (!ok(had, keep, who, props)) continue;
    // cut it down
    const cut = <T>(l: T[], good: (x: T[]) => boolean): T[] => { if (good([])) return []; let out = l; for (const x of l) { const t = out.filter((z) => z !== x); if (good(t)) out = t; } return out; };
    had = cut(had, (x) => ok(x, keep, who, props)); keep = cut(keep, (x) => ok(had, x, who, props)); props = cut(props, (x) => ok(had, keep, who, x));
    const need = Object.values(more); who = cut(who, (x) => need.every((n) => x.some((p) => p.id === n)) && ok(had, keep, x, props));
    const r = { ...make(had, keep, who, props), c: more as Recipe['c'] }, c = holds(r, f)!;
    // the scene's own people, by the ids of the recipe
    const s = build(r);
    for (const [k, v] of Object.entries(c)) if (typeof v === 'string' && s.people[v] && !who.some((p) => p.id === v)) { who = folk(y); const again = { ...make(had, keep, who, props), c: { ...more, [k]: 'xf' } as Recipe['c'] }; return { ...again, c: holds(again, f) ?? again.c }; }
    return { ...r, c };
  }
  return undefined;
}
export function writeRecipes(): string[] {
  const old = JSON.parse(readFileSync(FILE, 'utf8')) as Recipe[], kept = strings(), missing: string[] = [];
  const mine = FORTUNA.flatMap((f) => { const r = recipeFor(f, kept); if (!r) missing.push(f.id); return r ? [r] : []; });
  writeFileSync(FILE, `[\n${[...old.filter((r) => !r.id.startsWith('fo_')), ...mine].map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
  return missing;
}
