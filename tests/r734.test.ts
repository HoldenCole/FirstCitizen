// R734: five wars more, each a game of its own. The boards are true and hang together, each war's own rule does what its line
// on the page says, what is shown is what is rolled, and neither side of any of them is without hope.
import { describe, expect, it } from 'vitest';
import { AGES, WARS, warOf, warsOf, type WarId } from '../src/data/conquest';
import { outOfYear } from '../src/data/datedThings';
import { LAND_PATH, project } from '../src/data/mapPath';
import { giver } from '../src/engine/conquest/boons';
import { act, foretell, handOver, hisStep, spendWell } from '../src/engine/conquest/foe';
import '../src/engine/conquest/modules';
import { ashore, buy, canGo, canSail, canStorm, march, newConquest, nightMarch, oddsAt, oneMore, openFight, refuge, sailHome, seaChance, seatOf, settleFight, storm, take, watched } from '../src/engine/conquest/rules';
import { pack, unpack } from '../src/engine/conquest/save';
import { armiesOf, armyAt, eats, income, near, seasonAt, yearAt, type Army, type Conquest, type Unit, type Who } from '../src/engine/conquest/state';
import { ARMED, bribeChance, BRIBE, BRIDGE, bridged, crossingAt, doOwn, ownDeeds, TWISTS } from '../src/engine/conquest/twists';
import type { Navalia } from '../src/engine/navalia';
import { yearLabel } from '../src/engine/util';
import { chiefArt, countryArt, manArt, sheetOf, townArt } from '../src/ui/conquestArt';
import { crossArt } from '../src/ui/conquestOwn';
import { linesOf } from '../src/ui/mapGeom';

const NEW: WarId[] = ['sicily', 'spartacus', 'actium', 'four', 'dacia'], words = (t: string) => t.trim().split(/\s+/).length;
const foot = (n: number): Unit[] => Array.from({ length: n }, () => ({ k: 'foot', men: 100, vet: 0 }));
const clean = (id: WarId, me: Who = 0, seed = 7): Conquest => { const c = newConquest(id, me, 'even', seed); c.armies = []; return c; };
const put = (c: Conquest, side: Who, at: string, n = 5, general = false): Army => { const a: Army = { id: c.next++, side, at, units: foot(n), chief: { name: general ? warOf(c.war).sides[side].general.name : 'A legate', health: 100, ...(general ? { general: true as const } : {}) }, steps: 1 }; c.armies.push(a); return a; };

describe('the ten wars', () => {
  it('stand in the order of their years, every one in an age, with a short name', () => {
    expect(WARS).toHaveLength(10); expect(new Set(WARS.map((w) => w.id)).size).toBe(10); expect([...WARS].sort((a, b) => a.year - b.year)).toEqual([...WARS]);
    expect(AGES.flatMap((_a, i) => warsOf(i))).toEqual([...WARS]); for (const w of WARS) { expect(w.name.length, w.name).toBeLessThanOrEqual(26); expect(yearLabel(w.year)).toMatch(/^(AD )?\d+( BC)?$/); }
  });
  it('give the places their due, and not more than one in three', () => {
    for (const w of WARS) { const l = Object.values(w.places), g = l.filter((p) => p.gives); expect(g.length, w.id).toBeGreaterThanOrEqual(4); expect(g.length, w.id).toBeLessThanOrEqual(Math.ceil(l.length / 3)); expect(new Set(g.map((p) => p.gives)).size, w.id).toBeGreaterThanOrEqual(4); }
  });
  it('lie where they lay: in the frame, on dry land, and still so when they are drawn apart', () => {
    const rings = linesOf(LAND_PATH).filter((r) => r.length > 12), land = ([x, y]: [number, number]) => { let on = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) on = !on; return on; };
    for (const id of NEW) { const w = warOf(id), s = sheetOf(w), [x0, y0, x1, y1] = w.frame; for (const [k, p] of Object.entries(w.places)) {
      expect(p.at[0] >= x0 - 0.3 && p.at[0] <= x1 + 0.3 && p.at[1] >= y0 - 0.3 && p.at[1] <= y1 + 0.3, `${id} ${k} in the frame`).toBe(true);
      if (land(project(...p.at))) expect(land(s.at[k]), `${id} ${k} on land`).toBe(true); else expect(p.port, `${id} ${k} on the shore`).toBe(true);
    } }
  });
  it('are said in few words, and the two sides can be told apart by day and by night, by one who does not see red', () => {
    const tone = (h: string): [number, number] => { const [r, g, b] = [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2); return [116 * Math.cbrt(0.2126 * r + 0.7152 * g + 0.0722 * b) - 16, 200 * (Math.cbrt(0.2126 * r + 0.7152 * g + 0.0722 * b) - Math.cbrt(b))]; };
    for (const id of NEW) { const w = warOf(id), t = TWISTS[id]!; expect(words(t.say), t.say).toBeLessThanOrEqual(12); for (const s of w.sides) expect(words(s.say), s.say).toBeLessThanOrEqual(12);
      for (const me of [0, 1] as const) { const c = newConquest(id, me, 'even', 3); expect(words(t.stands?.(c) ?? '')).toBeLessThanOrEqual(8); if (t.goal) expect(words(t.goal(c, me))).toBeLessThanOrEqual(12); }
      for (const k of ['colour', 'dark'] as const) { const [a, b] = w.sides.map((s) => tone(s[k])); expect(Math.hypot(a[0] - b[0], a[1] - b[1]), `${id} ${k}`).toBeGreaterThan(18); } }
  });
  it('name nothing that was not there in that year', () => {
    for (const w of WARS) for (const t of [w.name, w.third, TWISTS[w.id]?.say ?? '', ...w.sides.flatMap((s) => [s.name, s.say, ...Object.values(s.units)]), ...Object.values(w.places).flatMap((p) => [p.name, p.folk ?? '', p.sends?.[1] ?? ''])]) expect(outOfYear(t, w.year).map((d) => String(d.re)), `${w.id}: ${t}`).toEqual([]);
  });
  it('are led by men who were there in that year', () => {
    for (const id of NEW) { const w = warOf(id); for (const me of [0, 1] as const) for (const seed of [1, 2, 3]) { const c = newConquest(id, me, 'even', seed); for (const a of c.armies) { const s = w.sides[a.side], x = [s.general, ...s.chiefs].find((q) => q.name === a.chief.name); if (x?.from !== undefined) expect(x.from, `${id}: ${x.name}`).toBeLessThanOrEqual(w.year); } } }
  });
  it('are drawn without a hole', () => {
    for (const id of NEW) { const w = warOf(id), c = newConquest(id, 0, 'even', 5), all = [countryArt(w), crossArt(c), townArt('seat', 'his', 3, true), ...([0, 1] as const).flatMap((s) => [chiefArt(c, s), ...(['foot', 'guard', 'horse', 'light'] as const).map((k) => manArt(c, s, k))])].join(''); expect(all).not.toMatch(/undefined|NaN|\[object/); }
    const men = (id: WarId, k: 'guard' | 'foot') => manArt(newConquest(id, 0, 'even', 5), 1, k); expect(men('dacia', 'guard')).not.toBe(men('dacia', 'foot')); expect(men('spartacus', 'guard')).not.toBe(men('actium', 'guard')); expect(chiefArt(newConquest('dacia', 0, 'even', 5), 1)).not.toBe(chiefArt(newConquest('spartacus', 0, 'even', 5), 1));
  });
});

describe('Hannibal\'s war (R752)', () => {
  const t = TWISTS.hannibal!;
  it('a victory of Hannibal\'s own in Italy turns the nearest town that nobody guards; a Roman one brings it back', () => {
    const c = clean('hannibal'), h = put(c, 1, 'cannae', 6, true), r = put(c, 0, 'capua', 5), was = c.towns.tarentum.owner; expect(was).toBe(0); expect(t.stands!(c)).toBe('All Italy holds to Rome');
    t.beat!(c, 1, h, r); expect(c.towns.tarentum.owner).toBe(1); expect(c.towns.capua.owner).toBe(0); /* there an army stands */ expect(t.stands!(c)).toBe('1 town of Italy has left Rome'); expect(c.news.at(-1)!.text).toBe('Tarentum leaves Rome, and opens its gates to Hannibal');
    t.beat!(c, 0, r, h); expect(c.towns.tarentum.owner).toBe(0); expect(c.news.at(-1)!.text).toBe('Tarentum comes back to Rome'); expect(c.own!.left).toEqual([]);
    const legate = put(c, 1, 'arretium', 5); t.beat!(c, 1, legate, r); expect(t.stands!(c)).toBe('All Italy holds to Rome'); const far = put(c, 1, 'gades', 5, true); t.beat!(c, 1, far, undefined); expect(t.stands!(c)).toBe('All Italy holds to Rome');
    for (const n of c.news) expect(words(n.text), n.text).toBeLessThanOrEqual(12);
  });
  it('he eats in every town of Italy that is his', () => { const c = clean('hannibal'), h = put(c, 1, 'cannae', 6, true); expect(eats(c, h)).toBe(false); c.towns.cannae.owner = 1; expect(eats(c, h)).toBe(true); });
  it('Romans before Carthage: the city arms itself, once, and is no longer taken in a season', () => {
    const c = clean('hannibal'), r = put(c, 0, 'carthago', 7), before = oddsAt(c, r, 'carthago')!; t.wake!(c, 1); expect(c.towns.carthago.garr).toBe(ARMED); const after = oddsAt(c, r, 'carthago')!; expect(after).toBeLessThan(before / 2);
    c.towns.carthago.garr = 3; t.wake!(c, 1); expect(c.towns.carthago.garr).toBe(3); expect(c.news.filter((n) => /citizens/.test(n.text))).toHaveLength(1);
  });
});
describe('the war for Sicily', () => {
  it('has a fight at sea for every landing, and the raven helps Rome in it', () => {
    const c = clean('sicily'); c.ships = [6, 4]; expect(watched(c, 0, 'lipara')).toBe(true); c.ships = [6, 0]; expect(watched(c, 0, 'lipara')).toBe(false);
    c.ships = [4, 4]; expect(seaChance(c, 0)).toBeCloseTo(0.63); expect(seaChance(c, 1)).toBeCloseTo(0.37); expect(seaChance(c, 0) + seaChance(c, 1)).toBeCloseTo(1);
    for (const me of [0, 1] as const) { const d = clean('sicily', me); put(d, me, me ? 'panormus' : 'messana'); march(d, d.armies[0], 'lipara'); if (!d.fight) { d.towns.lipara.owner = me === 0 ? 1 : 0; march(d, Object.assign(d.armies[0], { at: me ? 'panormus' : 'messana', steps: 1 }), 'lipara'); } expect(d.fight?.kind).toBe('sea'); openFight(d); const n = d.fight!.x as Navalia; expect([!!n.crow, !!n.foeCrow]).toEqual([me === 0, me === 1]); }
  });
  it('starves the army over the water whose fleet is the weaker', () => {
    const c = clean('sicily'), a = put(c, 0, 'messana'); c.ships = [5, 4]; expect(eats(c, a)).toBe(true); c.ships = [3, 4]; expect(eats(c, a)).toBe(false); const b = put(c, 0, 'neapolis'); expect(eats(c, b)).toBe(true);
  });
});
describe('Spartacus', () => {
  it('wins men wherever he comes for the first time, eats everywhere, and has nowhere to be starved out', () => {
    const c = clean('spartacus', 1), a = put(c, 1, 'venusia', 4, true); take(c, 1, 'venusia'); expect(a.units).toHaveLength(5); take(c, 1, 'venusia'); expect(a.units).toHaveLength(5); expect(eats(c, a)).toBe(true);
    put(c, 0, 'capua'); a.at = 'vesuvius'; expect(refuge(c, a), 'the herdsmen take him in').toBe('lucania');
  });
  it('ends when his own army is gone, or when Rome falls, or when the time is out, and in no other way', () => {
    const c = clean('spartacus', 0), a = put(c, 1, 'thurii', 1, true); c.turn = 8; put(c, 1, 'lucania', 3); put(c, 0, 'brundisium', 8);
    take(c, 0, 'vesuvius'); for (const k of Object.keys(c.towns)) if (k !== 'thurii' && k !== 'lucania') c.towns[k].owner = 0; take(c, 0, 'rhegium'); expect(c.phase).not.toBe('over'); expect(oneMore(c, 0)).toBeUndefined();
    c.towns.thurii.garr = 0; a.units[0].men = 2; march(c, c.armies.find((x) => x.side === 0)!, 'thurii'); while (c.fight) settleFight(c, 1); if (!c.armies.includes(a)) { expect([c.phase, c.won, c.how]).toEqual(['over', 0, 'army']); expect(TWISTS.spartacus!.told!(c)).toMatch(/fallen/); }
    const d = clean('spartacus', 1); d.turn = 8; put(d, 1, 'capua', 6, true); put(d, 0, 'mutina'); expect(oneMore(d, 1)).toBe('roma'); take(d, 1, 'roma'); expect([d.phase, d.won, d.how]).toEqual(['over', 1, 'map']);
    const e = newConquest('spartacus', 1, 'even', 3); e.turn = e.of; e.armies = e.armies.filter((x) => x.chief.general || x.side === 0); handOver(e); for (let k = 0; k < 40 && e.phase === 'his'; k++) { hisStep(e); while (e.fight) settleFight(e, 1); } expect([e.phase, e.won]).toEqual(['over', 1]);
  });
  it('brings the legions of the Senate on the turns that the map has told', () => {
    const c = newConquest('spartacus', 1, 'even', 3); c.armies.find((a) => a.side === 1 && a.chief.general)!.at = 'thurii'; const seen: string[] = []; expect(TWISTS.spartacus!.stands!(c)).toBe('New legions in 4 turns');
    for (const t of [5, 9, 13]) { c.turn = t; const n = armiesOf(c, 0).length; if (n >= 4) c.armies.splice(c.armies.findIndex((a) => a.side === 0), 1); TWISTS.spartacus!.wake!(c, 0); seen.push(c.news[c.news.length - 1].text); } expect(seen[0]).toMatch(/Gellius/); expect(seen[1]).toMatch(/Crassus/); expect(seen[2]).toMatch(/Lucullus/); expect(TWISTS.spartacus!.stands!(c)).toMatch(/All/);
    expect(yearAt({ ...c, turn: 1 } as Conquest)).toBe(-73); expect(yearAt({ ...c, turn: 16 } as Conquest)).toBe(-71);
  });
});
describe('Antony and Cleopatra', () => {
  it('takes a band from Antony after three turns without a victory, and none if he has won something', () => {
    const c = clean('actium'), a = put(c, 1, 'actium', 6), o = put(c, 0, 'brundisium', 5), wake = TWISTS.actium!.wake!; wake(c, 1); wake(c, 1); expect(a.units).toHaveLength(6); wake(c, 1); expect([a.units.length, o.units.length]).toEqual([5, 6]);
    take(c, 1, 'cyrene'); wake(c, 1); wake(c, 1); expect(a.units).toHaveLength(5); const was = income(c, 1); c.towns.alexandria.owner = 0; expect(was - income(c, 1), 'Egypt pays him').toBeGreaterThanOrEqual(3);
  });
});
describe('the four emperors', () => {
  it('sells bands at the odds that are shown, once a turn', () => {
    let won = 0; const N = 400; let shown = 0;
    for (let k = 0; k < N; k++) { const c = clean('four', 0, k * 31 + 5), a = put(c, 0, 'poetovio', 5), e = put(c, 1, 'aquileia', 6); c.silver[0] = 9; const d = ownDeeds(c, 0, a, 'aquileia')[0]; expect(d.id).toBe('bribe'); shown = bribeChance(c, 0, e); expect(d.say).toContain(`${Math.round(shown * 100)}%`); expect(doOwn(c, 0, a, 'bribe', 'aquileia')).toBe(true); expect(c.silver[0]).toBe(9 - BRIBE); expect(doOwn(c, 0, a, 'bribe', 'aquileia')).toBe(false); if (e.units.length === 5) { won++; expect(a.units).toHaveLength(6); } }
    expect(Math.abs(won / N - shown)).toBeLessThan(0.08);
  });
  it('gives the winner of a battle a band of the beaten', () => {
    let moved = 0; for (let k = 0; k < 12; k++) { const c = clean('four', 0, k + 1), a = put(c, 0, 'poetovio', 5); put(c, 1, 'aquileia', 5); c.towns.aquileia.garr = 0; march(c, a, 'aquileia'); while (c.fight) settleFight(c, 1); if (c.news.some((n) => /swears to/.test(n.text))) moved++; } expect(moved).toBeGreaterThan(8);
  });
});
describe('Trajan in Dacia', () => {
  it('has a river that is a wall, but for bridges and the ice of winter', () => {
    const c = clean('dacia'), a = put(c, 0, 'ratiaria'), ways = () => canGo(c, a).map((g) => g.to); expect(crossingAt(c, 'ratiaria', 'drobeta')).toBe(true); expect(ways()).not.toContain('drobeta'); expect(TWISTS.dacia!.far!(c, 'ratiaria', 'drobeta')).toMatch(/Danube/);
    c.turn = 4; expect(seasonAt(c)).toBe('Winter'); expect(ways()).toContain('drobeta'); expect(TWISTS.dacia!.stands!(c)).toMatch(/frozen/); expect(TWISTS.dacia!.far!(c, 'ratiaria', 'drobeta')).toBeUndefined(); c.turn = 5; expect(ways()).not.toContain('drobeta');
    c.silver[0] = BRIDGE; expect(ownDeeds(c, 0, a).map((d) => d.to)).toEqual(['drobeta']); expect(doOwn(c, 0, a, 'bridge', 'drobeta')).toBe(true); expect([bridged(c, 'drobeta', 'ratiaria'), c.silver[0], a.steps]).toEqual([true, 0, 0]); a.steps = 1; expect(ways()).toContain('drobeta'); expect(near(c, 'drobeta').some((n) => n.to === 'ratiaria')).toBe(true);
    take(c, 1, 'ratiaria'); expect(bridged(c, 'drobeta', 'ratiaria'), 'they burn it').toBe(false); expect(ownDeeds(c, 1, put(c, 1, 'drobeta')), 'Decebalus builds none').toEqual([]);
  });
});

describe('a war on the shelf', () => {
  it('opens again as it was, the new ones and one that was written before there were rules of their own', () => {
    for (const id of NEW) { const c = newConquest(id, 1, 'even', 9); foretell(c); const d = unpack(pack(c))!, same = () => expect(JSON.stringify(d)).toBe(JSON.stringify(c)); same(); for (const x of [c, d]) { spendWell(x, 1, 'even'); for (const a of [...armiesOf(x, 1)]) { act(x, a, 'even'); while (x.fight) settleFight(x); } } same(); }
    const old = newConquest('gaul', 0, 'even', 4); delete old.own; const back = unpack(pack(old))!; expect(back.own).toBeUndefined(); handOver(back); for (let k = 0; k < 40 && back.phase === 'his'; k++) { hisStep(back); while (back.fight) settleFight(back); } expect(back.turn).toBe(2);
    expect(TWISTS.gaul).toBeUndefined(); expect(seatOf(back, 1)).toBe('gergovia'); expect(typeof storm).toBe('function'); expect(armyAt(back, 'nowhere')).toBeUndefined();
  });
});

describe('neither side is without hope', () => {
  const war = (id: WarId, me: Who, seed: number): Conquest => {
    const c = newConquest(id, me, 'even', seed), done = () => { while (c.fight) settleFight(c); }; foretell(c);
    for (let t = 0; t < 30 && c.phase !== 'over'; t++) { spendWell(c, me, 'even'); for (const a of [...armiesOf(c, me)]) for (let k = 0; k < 3 && c.phase === 'mine' && c.armies.includes(a); k++) { const did = act(c, a, 'even'); done(); if (!did || a.steps <= 0) break; } if ((c.phase as string) === 'over') break; handOver(c); for (let k = 0; k < 60 && c.phase === 'his'; k++) { hisStep(c); done(); } }
    return c;
  };
  it.each(NEW.flatMap((id) => ([0, 1] as const).map((me) => [id, me, warOf(id).sides[me].name] as const)))('%s, side %i (%s), by one who settles all', (id, me) => {
    /* 72 and not 24 since R766: at three in ten, the true share of Spartacus, 24 fell short by the dice alone; the shares asked for are the same */ const l = Array.from({ length: 72 }, (_, k) => war(id, me, k * 7919 + 5)); for (const c of l) expect(c.phase).toBe('over');
    const won = l.filter((c) => c.won === me).length; expect(won).toBeGreaterThanOrEqual(15); expect(won).toBeLessThanOrEqual(57);
    // and the war lasts: half of those that are won take more than a third of its turns
    const turns = l.filter((c) => c.won === me).map((c) => c.turn).sort((a, b) => a - b); expect(turns[Math.floor(turns.length / 2)]).toBeGreaterThan(warOf(id).of / 3);
  }, 30_000);
});

describe('a landing, and an army that has fought (R752)', () => {
  it('says the chance on land beside the one at sea, and it is the one that he is asked for once he has landed', () => {
    const c = clean('sicily'), a = put(c, 0, 'lipara', 6, true); c.ships = [6, 4]; const to = near(c, 'lipara').find((n) => n.sea && watched(c, 0, n.to) && !armyAt(c, n.to))?.to; expect(to).toBeDefined(); c.towns[to!].owner = 1; c.towns[to!].garr = 0; const h = put(c, 1, to!, 8, true);
    const land = ashore(c, a, to!, h)!; expect(land).toBeLessThan(oddsAt(c, a, to!)!); a.at = to!; h.at = to!; expect(land).toBeCloseTo(oddsAt({ ...c, ships: [6, 0] }, { ...a, at: 'lipara' }, to!)!, 1); expect(ashore(c, a, to!, undefined)).toBeUndefined();
  });
  it('does not go on by night after a battle, neither his nor yours', () => { const c = clean('sicily'), a = put(c, 0, 'lipara', 6); a.steps = 0; c.strat[0] = 'night'; a.struck = true; expect(nightMarch(c, a)).toBe(false); expect(c.strat[0]).toBe('night'); delete a.struck; expect(nightMarch(c, a)).toBe(true); expect(a.steps).toBe(1); });
  it('who has bought a gate and won at sea storms on the same day', () => {
    const c = clean('sicily'), a = put(c, 0, 'lipara', 6); c.ships = [6, 4]; const to = near(c, 'lipara').find((n) => n.sea && watched(c, 0, n.to) && warOf('sicily').places[n.to].rank !== 'open')!.to; c.towns[to].owner = 1; c.towns[to].garr = 3; c.strat[0] = 'gate';
    expect(march(c, a, to)).toBe(true); expect(c.fight!.kind).toBe('sea'); settleFight(c, 1); expect(a.at).toBe(to); expect(canStorm(c, a)).toBe(true); expect(storm(c, a)).toBe(true); expect(c.fight!.used).toContain('gate');
  });
});

describe('Archimedes, the way home, and a beaten fleet (R752)', () => {
  it('Archimedes guards Syracuse, builds for whoever is given it, and dies when it is taken', () => {
    const c = clean('hannibal'), gives = (): string => TWISTS.hannibal!.gives!(c, 'syracusae')!; expect(gives()).toMatch(/guards these walls/); expect(TWISTS.hannibal!.gives!(c, 'roma')).toBeUndefined();
    const a = put(c, 0, 'syracusae', 7), p = oddsAt(c, a, 'syracusae')!; c.own = { ...c.own, dead: 'syracusae' }; expect(oddsAt(c, a, 'syracusae')!).toBeGreaterThan(p); delete c.own.dead;
    c.towns.syracusae.owner = 0; expect(giver(c, 0, 'engineers')).toBe('syracusae'); expect(gives()).toMatch(/builds for you/); c.towns.syracusae.owner = 2;
    c.towns.syracusae.garr = 0; take(c, 0, 'syracusae'); expect(c.own!.dead).toBe('syracusae'); expect(giver(c, 0, 'engineers')).toBeUndefined(); expect(gives()).toMatch(/dead/); expect(c.news.some((n) => /kills Archimedes/.test(n.text))).toBe(true); expect(unpack(pack(c))!.own!.dead).toBe('syracusae');
  });
  it('who has won the sea and finds an army on the shore may sail home, and has lost his day and nothing else', () => {
    const c = clean('sicily'), a = put(c, 0, 'lipara', 6); c.ships = [6, 7]; const to = near(c, 'lipara').find((n) => n.sea && watched(c, 0, n.to))!.to; c.towns[to].owner = 1; c.towns[to].garr = 0; const h = put(c, 1, to, 9);
    march(c, a, to); expect(c.fight!.kind).toBe('sea'); expect(canSail(c)).toBe(false); settleFight(c, 1); expect(c.fight).toMatchObject({ kind: 'field', at: to }); expect(canSail(c)).toBe(true); const men = a.units.reduce((n, u) => n + u.men, 0);
    sailHome(c); expect(c.fight).toBeUndefined(); expect(a.at).toBe('lipara'); expect(a.steps).toBe(0); expect(h.at).toBe(to); expect(a.units.reduce((n, u) => n + u.men, 0)).toBe(men);
    // the yards of the beaten side build one squadron in a turn for two turns, and two again after that
    const many = (side: 0 | 1): number => { let n = 0; c.silver[side] = 40; c.towns[Object.keys(c.towns).find((k) => warOf(c.war).places[k].port && k !== to)!].owner = side; while (n < 5 && buy(c, side, { what: 'ships' })) n++; return n; };
    c.ships = [1, 1]; expect(many(1)).toBe(1); c.turn += 3; expect(many(1)).toBe(2);
  });
});
