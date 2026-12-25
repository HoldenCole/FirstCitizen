// Conquest (R740): a commander of the player's own: he is made by the dice, stands where his rank puts him, does what only he can,
// is hurt, falls, and is followed; and who has none finds the war as it was.
import { describe, expect, it } from 'vitest';
import { FIRST, warOf, WARS, type WarId } from '../src/data/conquest';
import { closeFight, march, canGo, newConquest, offered, openFight, settleFight } from '../src/engine/conquest/rules';
import { act, foretell, handOver, hisStep, spendWell } from '../src/engine/conquest/foe';
import { answer, asked, defOf } from '../src/engine/conquest/ask';
import { DUX } from '../src/engine/conquest/duxAsks';
import { unpack, pack } from '../src/engine/conquest/save';
import { armiesOf, dice, type Conquest, type Who } from '../src/engine/conquest/state';
import { ageIn, between, canServe, GROWN, manOf, newHouse, roleIn, whoGoes, whoLine, WARS as ALLWARS, type House, type Role } from '../src/engine/conquest/dux';
import { AGNOMEN, COGNOMEN } from '../src/engine/conquest/duxNames';
import { choose, comeHome, deal, enlist, letterSay, rivalFor, TERMS, type Term } from '../src/engine/conquest/duxRoad';
import { ALL, CAUGHT, duelChance, FEVER, give, letterChance, LOST, oathChance, ordersEve, ordersOn, WAYS, type Way } from '../src/engine/conquest/duxWays';
import { bodyOf, duxArmy, partedLine, type Rival } from '../src/engine/conquest/duxWar';
import { amid, canJoin, join, leaveRank, quitRank } from '../src/engine/conquest/rank';
import { doDeed } from '../src/engine/ordo';
import { rand } from '../src/engine/rng';
import { GOALS, marks, pastLine, toldOf, undone } from '../src/engine/conquest/duxTold';

const words = (t: string): number => Math.max(...t.split(/[.;]/).map((x) => x.trim().split(/\s+/).filter(Boolean).length));
const cp = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const go = (id: WarId, me: Who, seed: number, set: (h: House) => void = () => {}): { c: Conquest; h: House } => { const h = newHouse(seed * 7919, warOf(id), me); set(h); const c = newConquest(id, me, 'even', seed); enlist(c, h); return { c, h }; };
function fight(c: Conquest, r: { rng: number }, brave: number): void {
  const f = c.fight; if (!f) return; for (const o of ordersEve(c, f)) if (!o.why && rand(r as never) < 0.5) { give(c, o.way); break; }
  if (f.kind === 'field' && rand(r as never) < brave) { openFight(c); const i = [0, 1, 2, 3, 4].find((k) => canJoin(c, f, k)); if (i !== undefined && duxArmy(c)?.id === f.mine) { join(c, f, i); for (let g = 0; g < 40 && f.o && !f.o.over; g++) { doDeed(dice(c), f.o, (['foe0', 'foe1', 'foe2', 'shove', 'shield', 'gap'] as const)[Math.floor(rand(r as never) * 6)]); amid(c, f); } if (f.o?.over) leaveRank(c, f); else quitRank(c, f); } }
  settleFight(c);
}
function campaign(c: Conquest, r: { rng: number }, brave = 0.4): Conquest {
  foretell(c);
  for (let t = 0; t < 60 && c.phase !== 'over'; t++) {
    for (let g = 0; asked(c) && g < 6; g++) answer(c, rand(r as never) < 0.6); spendWell(c, c.me, 'even');
    const d = duxArmy(c); if (d) for (const to of [undefined, ...Object.keys(c.towns)]) { const l = ordersOn(c, d, to).filter((o) => !o.why); if (l.length && rand(r as never) < 0.5) { give(c, l[0].way, to); fight(c, r, brave); break; } }
    for (const a of [...armiesOf(c, c.me)]) for (let k = 0; k < 3 && c.phase === 'mine' && c.armies.includes(a); k++) { const did = act(c, a, 'even'); fight(c, r, brave); if (!did || a.steps <= 0) break; }
    if (c.phase === 'mine') handOver(c); for (let k = 0; c.phase === 'his' && k < 60; k++) { hisStep(c); fight(c, r, brave); }
  }
  return c;
}

describe('who has no commander', () => {
  it('finds the war as it was: no word of him in it, and a war of before opens as it did', () => {
    for (const w of WARS) for (const me of [0, 1] as const) { const c = campaign(newConquest(w.id, me, 'even', 9), { rng: 3 }, 0); expect(c.dux).toBeUndefined(); expect(c.heard?.some((x) => x.startsWith('*')) ?? false).toBe(false); expect(unpack(pack(c))).toEqual(cp(c)); }
  });
});
describe('the man', () => {
  it('is made by the dice: his people\'s name, a grown man, nobody\'s namesake; another name leaves his face, and another face his name', () => {
    const chiefs = new Set(WARS.flatMap((w) => w.sides.flatMap((s) => [s.general, ...s.chiefs].map((x) => x.name)))), last = new Set([...chiefs].map((x) => x.split(' ').pop()!)); for (const x of COGNOMEN) expect(last.has(x), x).toBe(false);
    const all = new Set<string>(); for (const w of WARS) for (const me of [0, 1] as const) for (let k = 1; k < 25; k++) { const h = newHouse(k * 97, w, me), m = manOf(h), a = ageIn(m, w.year); expect(a).toBeGreaterThanOrEqual(GROWN); expect(a).toBeLessThan(40); expect(chiefs.has(m.name)).toBe(false); expect(m.name.split(' ').length).toBe(m.people === 'romans' ? 3 : 1); expect(between(m.born, m.son!.born)).toBeGreaterThan(20); all.add(m.name);
      const n = manOf(newHouse(k * 97, w, me, 1)), f = manOf(newHouse(k * 97, w, me, 0, 1)); expect(n.face).toEqual(m.face); expect(n.gift).toBe(m.gift); expect(f.name).toBe(m.name); }
    expect(all.size).toBeGreaterThan(65); const rome = new Set<string>(); for (let k = 1; k <= 200; k++) rome.add(manOf(newHouse(k * 97, WARS[0], 0)).name); expect(rome.size).toBeGreaterThan(170);
  });
  it('serves beside the great man, then has an army of his own, then the command, which nobody has in the place of Spartacus', () => {
    for (const w of WARS) for (const me of [0, 1] as const) for (const role of [0, 1, 2] as Role[]) {
      const { c } = go(w.id, me, 5, (h) => { manOf(h).role = role; }), a = duxArmy(c)!, d = c.dux!, r = roleIn(w, me, role); expect(d.role).toBe(r); expect(a.side).toBe(me);
      if (r === 0) expect(a.aide!.name).toBe(d.name); else { expect(a.chief.name).toBe(d.name); expect(!!a.chief.general).toBe(r === 2); } if (w.id === 'spartacus' && me === 1) expect(armiesOf(c, 1).some((x) => x.chief.general)).toBe(true);
      const all = c.armies.flatMap((x) => [x.chief.name, ...(x.aide ? [x.aide.name] : [])]); expect(new Set(all).size, `${w.id} ${me} ${role}: ${all}`).toBe(all.length); for (const x of offered(c, me)) expect(all).not.toContain(x.name);
    }
  });
  it('goes down into the front rank himself where he only rides with them, and takes his wound home, not the general\'s', () => {
    let hurt = 0; for (let s = 1; s < 40; s++) { const { c } = go('hannibal', 0, s), a = duxArmy(c)!, w = canGo(c, a).find((x) => x.way === 'field'); if (!w) continue; march(c, a, w.to); const f = c.fight; if (!f || f.kind !== 'field') continue; openFight(c); const i = [0, 1, 2, 3, 4].find((k) => canJoin(c, f, k)); if (i === undefined) continue;
      const g = a.chief, was = g.health; join(c, f, i); for (let q = 0; q < 40 && !f.o!.over; q++) doDeed(dice(c), f.o!, 'foe1'); const o = f.o!; leaveRank(c, f); expect(g.health).toBe(was); expect(c.dux!.body.health).toBe(Math.max(0, 100 - o.hurt)); expect(c.dux!.downs).toBe(1); if (o.hurt) hurt++; }
    expect(hurt).toBeGreaterThan(3);
  });
});
describe('what only he can do', () => {
  const all = (c: Conquest): Conquest => { c.dux!.ways = [...ALL]; return c; };
  it('says what it is worth in a few words, and comes out as often as it says', () => {
    for (const w of ALL) { expect(words(WAYS[w].say), w).toBeLessThanOrEqual(12); expect(words(WAYS[w].from), w).toBeLessThanOrEqual(12); }
    const rate = (n: number, f: (s: number) => [number, boolean] | undefined): void => { let p = 0, k = 0, m = 0; for (let s = 1; s <= n; s++) { const x = f(s * 7 + 1); if (!x) continue; m++; p += x[0]; if (x[1]) k++; } expect(m).toBeGreaterThan(60); expect(Math.abs(p / m - k / m)).toBeLessThan(0.14); };
    const at = (s: number): { c: Conquest; a: NonNullable<ReturnType<typeof duxArmy>>; foe: Conquest['armies'][0] } => { const { c } = go('gaul', 0, s, (h) => { manOf(h).role = 1; }); all(c); const a = duxArmy(c)!, foe = armiesOf(c, 1)[0], k = canGo(c, a).find((x) => !c.armies.some((y) => y.at === x.to)) ?? canGo(c, a)[0]; foe.at = k.to; a.steps = 1; c.silver[0] = 20; return { c, a, foe }; };
    rate(240, (s) => { const { c, a, foe } = at(s), o = ordersOn(c, a, foe.at).find((x) => x.way === 'letters'); if (!o || o.why) return undefined; const p = letterChance(c), n = foe.units.length; give(c, 'letters', foe.at); expect(c.silver[0]).toBe(17); return [p, foe.units.length < n]; });
    rate(240, (s) => { const { c, a, foe } = at(s), o = ordersOn(c, a, foe.at).find((x) => x.way === 'corn'); if (!o || o.why) return undefined; const n = a.units.map((u) => u.men).join(); give(c, 'corn', foe.at); return [CAUGHT, a.units.map((u) => u.men).join() !== n]; });
    rate(240, (s) => { const { c, a } = at(s), k = Object.keys(c.towns).find((x) => c.towns[x].garr > 0 && c.towns[x].owner === 1 && !c.armies.some((y) => y.at === x)); if (!k) return undefined; a.at = k; const p = oathChance(c, a); if (!ordersOn(c, a).some((x) => x.way === 'oath' && !x.why)) return undefined; give(c, 'oath'); return [p, c.towns[k].owner === 0]; });
    rate(240, (s) => { const { c, a } = at(s), k = Object.keys(c.towns).find((x) => c.towns[x].garr > 1 && c.towns[x].owner === 1 && !c.armies.some((y) => y.at === x)); if (!k) return undefined; a.at = k; const g = c.towns[k].garr, n = a.units.map((u) => u.men).join(); give(c, 'water'); expect(c.towns[k].garr).toBe(g - 1); return [FEVER, a.units.map((u) => u.men).join() !== n]; });
    rate(240, (s) => { const { c, a } = at(s); a.steps = 0; a.marched = true; if (!ordersOn(c, a).some((x) => x.way === 'dark')) return undefined; give(c, 'dark'); return [LOST, a.steps === 0]; });
    rate(240, (s) => { const { c, a, foe } = at(s); c.fight = undefined; march(c, a, foe.at); const f = c.fight as Conquest['fight']; if (f?.kind !== 'field' || !ordersEve(c, f).some((x) => x.way === 'duel' && !x.why)) return undefined; const p = duelChance(c); give(c, 'duel'); return [p, foe.chief.health <= 25]; });
  });
  it('is one order a turn, and none for an army that he is not with', () => {
    const { c } = go('gaul', 0, 3, (h) => { manOf(h).role = 1; }); all(c); const a = duxArmy(c)!, b = armiesOf(c, 0).find((x) => x !== a)!; a.steps = 0; a.marched = true; b.steps = 0; b.marched = true; expect(ordersOn(c, b)).toEqual([]); expect(ordersOn(c, a).length).toBeGreaterThan(0); give(c, 'dark'); a.steps = 0; for (const o of ordersOn(c, a)) expect(o.why).toBeTruthy(); expect(give(c, 'dark')).toBeUndefined();
  });
  it('an oath to stay is kept: he can fall by it, and death is death', () => {
    let fell = 0; for (let s = 1; s < 60; s++) { const { c, h } = go('hannibal', 0, s, (x) => { manOf(x).role = 1; }); all(c); const a = duxArmy(c)!, k = canGo(c, a)[0]; if (!k) continue; const foe = armiesOf(c, 1)[0]; foe.at = k.to; bodyOf(c)!.health = 38; march(c, a, k.to); const f = c.fight as Conquest['fight']; if (f?.kind !== 'field') continue; give(c, 'swear'); const r = settleFight(c)!; if (r.won) continue; fell++; expect(r.fell).toBe(c.dux!.name); expect(c.dux!.fell).toBeTruthy(); expect(duxArmy(c)).toBeUndefined(); expect(offered(c, 0).some((x) => x.name === c.dux!.name)).toBe(false);
      const p = comeHome(h, c)!; expect(p.fell).toBeTruthy(); expect(manOf(h).died).toBeTruthy(); const n = whoGoes(h, warOf('mithridates'), 0); expect(n.name).not.toBe(manOf(h).name); expect(h.pick).toBeUndefined(); expect(comeHome(h, c)).toBe(p); expect(h.wars.length).toBe(1); }
    expect(fell).toBeGreaterThan(3);
  });
});
describe('the picture', () => {
  it('says who he was, which war it was and what it took, and what they call him since', () => {
    const { c, h } = go('hannibal', 0, 3); campaign(c, { rng: 5 }); const p = comeHome(h, c)!, t = toldOf(c, manOf(h).names); expect(t.name).toBe(c.dux!.name); expect(t.war).toContain('218 BC'); expect(t.war).toContain('Publius Scipio'); expect(t.sum).toContain(`${c.tally.turns} turns`); expect(t.fell).toBe(!!p.fell); for (const x of [t.war, t.sum, t.last ?? '']) expect(words(x), x).toBeLessThanOrEqual(12);
    const n = toldOf(campaign(newConquest('gaul', 1, 'even', 4), { rng: 5 })); expect(n.name.length).toBeGreaterThan(3); expect(n.last).toBeUndefined();
  });
});
describe('the hall', () => {
  it('has goals that each say where they are tried, which nothing marks as done before they are', () => {
    const none = { houses: [], won: [], days: [] }; expect(undone(none, 7).length).toBe(GOALS.length); expect(undone(none, 7).map((g) => g.id).join()).not.toBe(undone(none, 1234567).map((g) => g.id).join());
    for (const g of GOALS) { expect(g.done(none)).toBe(false); expect(words(g.say), g.say).toBeLessThanOrEqual(12); expect(words(g.name)).toBeLessThanOrEqual(5); if (g.war) expect(warOf(g.war).id).toBe(g.war); }
    expect(undone({ ...none, won: [{ war: 'pharsalus', me: 1, level: 'even', turns: 9, bands: 3 }] }, 7).some((g) => g.id === 'pompey')).toBe(false); expect(undone({ ...none, days: [{ id: 'cannae', me: 0, level: 'even', medal: 'turned', turn: 9, share: 0.2 }] }, 7).some((g) => g.id === 'cannae')).toBe(false);
  });
  it('shows where he has been, and one line for each of his wars', () => {
    let seen = 0; for (let s = 1; s < 8; s++) { const { c, h } = go('mithridates', 0, s, (x) => { manOf(x).role = 1; }); campaign(c, { rng: s }); const p = comeHome(h, c)!, l = marks(h); expect(p.fought.length).toBe(c.dux!.won + c.dux!.lost); for (const m of l) expect(Object.values(warOf('mithridates').places).some((q) => q.name === m.name)).toBe(true); expect(new Set(l.map((m) => m.name)).size).toBe(l.length); expect(words(pastLine(p)), pastLine(p)).toBeLessThanOrEqual(14); expect(pastLine(p)).toContain(`${c.turn} turns`); seen += l.length; } expect(seen).toBeGreaterThan(8);
  });
});
describe('the long war', () => {
  it('goes from war to war by their years, for a house: a son is known by his name, and nobody is a boy or older than sixty', () => {
    const ends = new Set<string>(), terms = new Set<string>(), first = new Set<string>(), kin = new Set<string>(); let wars = 0, dead = 0, met = 0;
    for (let s = 1; s <= 22; s++) {
      const start = (['sicily', 'hannibal', 'mithridates', 'spartacus', 'pharsalus'] as WarId[])[s % 5]; let id: WarId = start, me: Who = s % 4 === 1 && s % 5 < 4 ? 1 : 0; const r = { rng: s * 977 }, h = newHouse(s * 7919, warOf(id), me); let l: ReturnType<typeof deal>[0] | undefined; const seen: number[] = [];
      for (let k = 0; k < 10; k++) {
        const w = warOf(id), c = newConquest(id, me, 'even', s * 131 + k * 17), before = manOf(h), son = before.son?.name, m = enlist(c, h, l); wars++; seen.push(w.year); expect(ageIn(m, w.year)).toBeGreaterThanOrEqual(GROWN); expect(ageIn(m, w.year)).toBeLessThanOrEqual(60); if (before.died) expect(m).not.toBe(before);
        if (m.kin === 'son' && m !== before) { expect(m.name).toBe(son); expect(m.face[0]).toBe(before.face[0]); } if (m.kin) kin.add(m.kin); expect(words(whoLine(h, m, w.year)), whoLine(h, m, w.year)).toBeLessThanOrEqual(12); const rv = c.dux!.rival!; expect(words(partedLine(rv)), partedLine(rv)).toBeLessThanOrEqual(12); if (rv.was) met++;
        campaign(c, r); expect(c.phase).toBe('over'); const p = comeHome(h, c)!; expect(p.how).toBe(c.won === me ? 'won' : 'lost'); if (p.fell) dead++; else expect(h.pick!.length).toBe(3); for (const x of h.pick ?? []) expect(m.ways).not.toContain(x); if (h.pick) choose(h, h.pick[s % 3]); expect(h.pick).toBeUndefined(); expect(cp(h)).toEqual(h);
        if (!h.letters?.length) break; for (const x of h.letters) { expect(canServe(h, warOf(x.war), x.me)).toBe(true); expect(between(w.year, warOf(x.war).year)).toBeGreaterThan(0); terms.add(x.term); expect(words(letterSay(x)), letterSay(x)).toBeLessThanOrEqual(12); } if (k === 0) first.add(start + h.letters.map((x) => x.war + x.me + x.term).join()); l = h.letters[s % h.letters.length]; id = l.war; me = l.me;
      }
      ends.add(seen.join()); expect([...seen].sort((a, b) => a - b)).toEqual(seen);
    }
    expect(wars).toBeGreaterThan(70); expect(dead, 'dead').toBeGreaterThan(0); expect(met, 'met').toBeGreaterThan(15); expect(ends.size).toBeGreaterThan(12); expect(first.size).toBeGreaterThan(17); expect(terms.size).toBeGreaterThan(8); expect(kin.has('son') && kin.has('blood')).toBe(true);
  });
  it('somebody who fled may stand against him again, or his son; and a wound, a name and old bands go with him', () => {
    const h = newHouse(77, warOf('sicily'), 0); h.wars.push({ year: -260, war: 'sicily', me: 0, seed: 1, man: 0, took: ['Carthage'] } as never); h.foes.push({ name: 'Muttines', people: 'punic', gift: 'horse', born: -290, how: 'fled', at: 'Panormus', year: -260, man: 0 });
    const got: Rival[] = []; for (let s = 1; s < 40; s++) { const x = cp(h); x.rng = s; x.now = 0; got.push(rivalFor(x, warOf('hannibal'), 0)); } expect(got.some((x) => x.was?.him === 'son' || x.was?.him === 'blood')).toBe(true); expect(got.some((x) => x.name === 'Muttines')).toBe(false); expect(got.some((x) => !x.was)).toBe(true);
    const g = newHouse(78, warOf('mithridates'), 0); g.old = ['The victors of Athens']; g.silver = 4; g.wars.push({ year: -88, war: 'mithridates', me: 0, seed: 2, man: 0, took: ['Athens'] } as never); const c = newConquest('spartacus', 0, 'even', 4), was = c.silver[0]; enlist(c, g); expect(duxArmy(c)!.units.some((u) => u.title === 'The victors of Athens')).toBe(true); expect(c.silver[0]).toBe(was + 4); expect(g.old).toEqual([]);
  });
  it('whoever fought beside him may stand on the other side by the next war: Labienus did', () => {
    const h = newHouse(5, warOf('gaul'), 0); h.wars.push({ year: -58, war: 'gaul', me: 0, seed: 1, man: 0, took: [] } as never); const r = rivalFor(h, warOf('pharsalus'), 1); expect(r.was?.how).toBe('served'); expect(r.name).toMatch(/Caesar|Labienus/);
  });
  it('every name of honour is one that a place in the wars could give, and nobody has one from Romans or slaves', () => {
    const places = new Set(ALLWARS.filter((w) => w.year < 0).flatMap((w) => Object.values(w.places).map((p) => p.name))); for (const k of Object.keys(AGNOMEN)) expect(places.has(k), k).toBe(true);
  });
  it('what is asked in his tent is short, and every answer can be given', () => {
    for (const id of Object.keys(DUX)) expect(defOf(id)).toBe(DUX[id]); let n = 0; const ids = new Set<string>();
    for (let s = 1; s <= 80 /* 48 wars showed nine kinds of question by one; since R766 they go another way */; s++) { const { c } = go((['hannibal', 'mithridates', 'gaul', 'four'] as WarId[])[s % 4], 0, s, (h) => { manOf(h).role = (s % 3) as Role; manOf(h).son!.born = manOf(h).born + 8; }); c.dux!.past = ['Lilybaeum']; foretell(c); const r = { rng: s };
      for (let t = 0; t < 30 && c.phase !== 'over'; t++) { for (let g = 0; asked(c) && g < 6; g++) { const k = asked(c)!, d = defOf(k.id); if (DUX[k.id]) { ids.add(k.id); n++; for (const x of [d.line(c, k), d.a(c, k).name, d.a(c, k).say, d.b(c, k).name, d.b(c, k).say]) { expect(words(x), x).toBeLessThanOrEqual(12); expect(x).not.toMatch(/undefined|NaN/); } } answer(c, s % 2 === 0); } for (const a of [...armiesOf(c, 0)]) { if (c.phase === 'mine' && c.armies.includes(a)) act(c, a, 'even'); fight(c, r, 0.2); } if (c.phase === 'mine') handOver(c); for (let k = 0; c.phase === 'his' && k < 60; k++) { hisStep(c); fight(c, r, 0); } } }
    expect(n).toBeGreaterThan(25); expect(ids.size, [...ids].join()).toBeGreaterThan(8);
  });
  it('the first command has nobody but its general, and every term of a letter has its word', () => { expect(FIRST.id).toBe('scipio'); for (const w of WARS) for (const me of [0, 1] as const) for (const t of Object.keys(TERMS) as Term[]) { const p = TERMS[t].place?.(w, me); if (p && !p.length) continue; const x = TERMS[t].say(w, me, p?.[0]); expect(words(x), x).toBeLessThanOrEqual(12); expect(x).not.toMatch(/undefined/); } });
});
void closeFight; export type { Way };
