// Conquest goes deeper (R735): places give, bands and commanders are somebody, the year counts, an army can do more than
// march, news has two answers, the ships go out, and the other side plays all of it, at the odds that are shown.
import { afterEach, describe, expect, it } from 'vitest';
import { WARS, warOf, type Boon, type WarId } from '../src/data/conquest';
import { LINES, MANNERS } from '../src/data/conquest/manners';
import '../src/engine/conquest/modules';
import { answer, answerWell, asked, defOf, LESSONS, morning, NEWS } from '../src/engine/conquest/ask';
import { chanceFor } from '../src/engine/conquest/proelium';
import { cheaper, MINED, shutRoad } from '../src/engine/conquest/boons';
import { act, choose, foretell, handOver, hisStep, spendWell } from '../src/engine/conquest/foe';
import { riskAt, sail, sailTo, SEARAID } from '../src/engine/conquest/fleet';
import { fleetTurn, lineOf } from '../src/engine/conquest/mind';
import { canDig, canForce, canRaid, canSplit, canWatch, dig, FORCED, force, join, POOR, raid, raidGain, split, watch } from '../src/engine/conquest/orders';
import { buy, canCut, canGo, canStorm, CUT, cutBack, march, newConquest, oddsAt, priceOf, seatOf, settleFight, say, storm, take } from '../src/engine/conquest/rules';
import { pack, unpack } from '../src/engine/conquest/save';
import { COLD, dawn, STORM, stormOn, tollOf } from '../src/engine/conquest/seasons';
import { armiesOf, armyAt, held, income, near, other, seasonAt, upkeep, wintry, type Army, type Conquest, type Level, type Who } from '../src/engine/conquest/state';
import { GIVES } from '../src/ui/conquestDeeds';

const words = (t: string): number => t.trim().split(/\s+/).filter((x) => /[\p{L}\d]/u.test(x)).length;
const men = (a: Army): number => a.units.reduce((n, u) => n + u.men, 0);
const settle = (c: Conquest): void => { if (c.fight) settleFight(c); };
/** a war of Hannibal's with the armies put where they are wanted; the rest go home */
const field = (me: Who, turn: number, put: Record<string, string>, seed = 11): { c: Conquest; a: (n: string) => Army } => {
  const c = newConquest('hannibal', me, 'even', seed); c.turn = turn; const a = (n: string): Army => c.armies.find((x) => x.chief.name.includes(n))!;
  for (const [n, at] of Object.entries(put)) a(n).at = at; for (const x of c.armies) x.steps = 1; return { c, a };
};
const WINTER = 6, SUMMER = 8, AUTUMN = 9;
interface Seen { turns: number; won: boolean; early: boolean; crossed: number; did: [Record<string, number>, Record<string, number>]; news: { turn: number; id: string }[]; lines: Set<string>; p: number; w: number; n: number; besieged: number; struck: number }
function campaign(id: WarId, me: Who, level: Level, seed: number): Seen {
  const c = newConquest(id, me, level, seed), o: Seen = { turns: 0, won: false, early: false, crossed: 0, did: [{}, {}], news: [], lines: new Set(), p: 0, w: 0, n: 0, besieged: 0, struck: 0 }, lead: number[] = [];
  const go = (): void => { const f = c.fight; if (!f) return; const p = f.p, r = settleFight(c)!; o.p += p; o.n++; if (r.won) o.w++; };
  const hear = (): void => { for (const k of c.asks ?? []) { if (NEWS[k.id] && !o.news.some((x) => x.id === k.id)) o.news.push({ turn: c.turn, id: k.id }); const d = defOf(k.id); if (k.army !== undefined && !c.armies.some((a) => a.id === k.army)) continue; for (const t of [d.line(c, k), d.a(c, k).say, d.b(c, k).say, d.a(c, k).name, d.b(c, k).name]) o.lines.add(t); } answerWell(c); };
  foretell(c);
  while (c.phase !== 'over') {
    hear(); if ((c.phase as string) === 'over') break;
    spendWell(c, me, 'even'); fleetTurn(c, me, 'even'); go();
    for (const a of [...armiesOf(c, me)]) for (let k = 0; k < 3 && c.phase === 'mine' && c.armies.includes(a); k++) { const did = act(c, a, 'even'); go(); if (!did || a.steps <= 0) break; }
    hear(); if ((c.phase as string) === 'over') break;
    const seat = seatOf(c, other(me)), at = c.towns[seat].owner !== me && !!armyAt(c, seat, me); let hit = false; if (at) o.besieged++;
    handOver(c); let k = 0; while (c.phase === 'his') { hisStep(c); if (at && (c.fight?.at === seat)) hit = true; go(); expect(++k).toBeLessThan(60); } if (hit) o.struck++;
    for (const n of c.news) if (n.text) o.lines.add(n.text);
    lead.push(Math.sign(held(c, me).length - held(c, other(me)).length)); expect(lead.length).toBeLessThan(40);
  }
  o.turns = c.turn; o.won = c.won === me; const sg = o.won ? 1 : -1; let d = 0; for (let i = lead.length - 1; i >= 0; i--) if (lead[i] !== sg) { d = i + 1; break; } o.early = d <= 6;
  for (let i = 1; i < lead.length; i++) if (lead[i] && lead[i] !== (lead[i - 1] || lead[i - 2] || 0)) o.crossed++;
  o.did = [c.did?.[me] ?? {}, c.did?.[other(me)] ?? {}]; return o;
}

describe('what a place gives', () => {
  const lent: [string, Boon | undefined][] = []; const lend = (at: string, g: Boon): void => { const p = warOf('hannibal').places[at]; lent.push([at, p.gives]); p.gives = g; };
  afterEach(() => { for (const [at, g] of lent.splice(0).reverse()) { const p = warOf('hannibal').places[at]; if (g) p.gives = g; else delete p.gives; } });
  it('is felt: in silver, in prices, in bread, before walls, and in men', () => {
    lend('saguntum', 'mines'); lend('gades', 'stud'); lend('carthago', 'docks'); const c = newConquest('hannibal', 1, 'even', 3), a = armiesOf(c, 1)[0];
    const was = income(c, 1), h = priceOf(c, { what: 'band', kind: 'horse' }, a, 1), s = priceOf(c, { what: 'ships' }, undefined, 1); c.towns.saguntum.owner = c.towns.carthago_nova.owner = 0; expect(was - income(c, 1)).toBeGreaterThanOrEqual(MINED);
    c.towns.gades.owner = 0; expect(priceOf(c, { what: 'band', kind: 'horse' }, a, 1)).toBeGreaterThan(h); c.towns.carthago.owner = 0; expect(priceOf(c, { what: 'ships' }, undefined, 1)).toBeGreaterThan(s);
    lend('taurini', 'arms'); expect(cheaper(c, 1, 'fill', 5)).toBe(3); lend('taurini', 'archers'); expect(cheaper(c, 1, 'light', 2)).toBe(2); /* a silver dearer while the seat is lost (R787) */ c.towns.carthago.owner = 1; expect(cheaper(c, 1, 'light', 2)).toBe(1);
    lend('taurini', 'corn'); const w = field(1, WINTER, { Hannibal: 'taurini' }); expect(wintry(w.c)).toBe(true); expect(tollOf(w.c, w.a('Hannibal'), 'placentia')).toBe(0);
    lend('taurini', 'recruits'); const r = field(1, 7, { Hannibal: 'taurini' }), q = r.a('Hannibal'); q.units.length = 4; dawn(r.c, 1, say); expect(armiesOf(r.c, 1).reduce((n, x) => n + x.units.length, 0)).toBeGreaterThan(4 + armiesOf(r.c, 1).filter((x) => x !== q).reduce((n, x) => n + x.units.length, 0) - 1);
    lend('taurini', 'engineers'); const e = field(1, SUMMER, { Hannibal: 'taurini', Publius: 'roma' }); march(e.c, e.a('Hannibal'), 'massilia'); expect(canStorm(e.c, e.a('Hannibal'))).toBe(true);
  });
  it('is gone while it is burnt or an enemy stands before it, and is said in one line', () => {
    lend('saguntum', 'mines'); const c = newConquest('hannibal', 1, 'even', 3), full = income(c, 1); c.towns.saguntum.poor = c.towns.carthago_nova.poor = c.turn + 2; expect(full - income(c, 1)).toBeGreaterThanOrEqual(MINED);
    for (const t of Object.values(GIVES)) expect(words(t), t).toBeLessThanOrEqual(12);
    for (const w of WARS) for (const p of Object.values(w.places)) if (p.gives) expect(GIVES[p.gives]).toBeTruthy();
  });
});

describe('more to do with an army', () => {
  it('comes in one after another, and each takes the place of a march', () => {
    const { c, a } = field(1, 1, { Hannibal: 'taurini', Publius: 'roma' }), h = a('Hannibal'), open = (): string => [canDig(c, h) && 'dig', canRaid(c, h, 'massilia') && 'raid', canWatch(c, h, 'placentia') && 'watch', canSplit(c, h, 'massilia') && 'split'].filter(Boolean).join();
    expect(open()).toBe(''); c.turn = 2; expect(open()).toBe('dig'); c.turn = 3; expect(open()).toBe('dig,raid'); c.turn = 4; expect(open()).toBe('dig,raid,watch');
    expect(dig(c, h)).toBe(true); expect(h.steps).toBe(0); expect(canRaid(c, h, 'massilia')).toBe(false); expect(canWatch(c, h, 'placentia')).toBe(false);
  });
  it('digging in and ambush change the odds that are shown, and those are the odds of the battle', () => {
    const { c, a } = field(1, SUMMER, { Hannibal: 'taurini', Publius: 'placentia' }), h = a('Hannibal'), p = oddsAt(c, h, 'placentia')!; a('Publius').dug = true; const q = oddsAt(c, h, 'placentia')!; expect(p - q).toBeGreaterThan(0.08); expect(p - q).toBeLessThan(0.2);
    march(c, h, 'placentia'); expect(c.fight!.p).toBeCloseTo(q, 6);
    const l = field(0, SUMMER, { Hannibal: 'taurini', Publius: 'arretium' }); expect(watch(l.c, l.a('Hannibal'), 'placentia')).toBe(true); const s = l.a('Publius'), n = men(s), open = chanceFor(l.c, s, l.a('Hannibal'), 0, 'placentia', 'field', [], [], 2), shut = chanceFor(l.c, s, l.a('Hannibal'), 0, 'placentia', 'field', [], ['ambush'], 2); march(l.c, s, 'placentia');
    expect(l.c.fight?.lair).toBe(true); expect(l.c.fight!.p).toBeCloseTo(shut, 6); expect(shut).toBeLessThan(open - 0.05);
    expect(canCut(l.c)).toBe(true); cutBack(l.c); expect(l.c.fight).toBeUndefined(); expect(s.at).toBe('arretium'); expect(l.a('Hannibal').at).toBe('taurini'); expect(1 - men(s) / n).toBeCloseTo(CUT, 1);
  });
  it('a raid pays now, and the place pays nobody for three turns', () => {
    const { c, a } = field(1, SUMMER, { Hannibal: 'taurini', Publius: 'roma' }), h = a('Hannibal'), was = c.silver[1], his = income(c, 0), g = raidGain(c, 'placentia'); expect(raid(c, h, 'placentia', say)).toBe(g); expect(c.silver[1]).toBe(was + g); expect(c.towns.placentia.poor).toBe(SUMMER + POOR); expect(income(c, 0)).toBeLessThanOrEqual(his); expect(h.tired).toBe(true); h.steps = 1; expect(canRaid(c, h, 'placentia')).toBe(false);
  });
  it('a forced march, one army out of two, and two out of one keep every man that is owed', () => {
    const { c, a } = field(1, SUMMER, { Hannibal: 'saguntum', Hasdrubal: 'carthago_nova', Publius: 'roma' }), h = a('Hannibal'); march(c, h, 'massilia'); settle(c);
    const f = field(1, SUMMER, { Hannibal: 'saguntum', Hasdrubal: 'gades', Publius: 'roma' }), x = f.a('Hannibal'); expect(canForce(f.c, x)).toBe(false); march(f.c, x, 'carthago_nova'); const n = men(x); expect(canForce(f.c, x)).toBe(true); expect(force(f.c, x)).toBe(true); expect(1 - men(x) / n).toBeCloseTo(FORCED, 1); expect(x.steps).toBe(1); expect(canForce(f.c, x)).toBe(false);
    const s = field(1, SUMMER, { Hannibal: 'saguntum', Hasdrubal: 'gades', Publius: 'roma' }), y = s.a('Hannibal'), all = men(y), bands = y.units.length, b = split(s.c, y, 'carthago_nova', (q) => { q.at = 'carthago_nova'; })!; expect(b.units.length + y.units.length).toBe(bands); expect(men(b) + men(y)).toBe(all); b.steps = 1; s.c.turn++;
    expect(join(s.c, b, 'saguntum')).toBe(true); expect(men(y)).toBe(all); expect(s.c.armies).not.toContain(b); expect(y.chief.name).toBe('Hannibal');
  });
});

describe('the year', () => {
  it('shuts the passes in winter, takes its share of an army that marches, and fills one that rests', () => {
    const { c, a } = field(1, WINTER, { Hannibal: 'taurini', Publius: 'roma' }), h = a('Hannibal'); expect(seasonAt(c)).toBe('Winter'); expect(shutRoad(c, 'taurini', 'massilia', false)).toBe('snow'); expect(canGo(c, h).some((x) => x.to === 'massilia')).toBe(false); c.turn = SUMMER; expect(canGo(c, h).some((x) => x.to === 'massilia')).toBe(true); c.turn = WINTER;
    const n = men(h); expect(tollOf(c, h, 'placentia')).toBe(COLD); march(c, h, 'placentia'); settle(c); expect(1 - men(h) / n).toBeGreaterThan(0.08);
    const r = field(1, WINTER + 1, { Hannibal: 'carthago_nova', Publius: 'roma' }), q = r.a('Hannibal'); for (const u of q.units) u.men = 60; dawn(r.c, 1, say); expect(q.units.every((u) => u.men > 70)).toBe(true);
  });
  it('sends a storm as often as it says, and pays the harvest', () => {
    let blown = 0; const N = 300; for (let k = 0; k < N; k++) { const { c, a } = field(1, WINTER, { Hannibal: 'carthago_nova', Hanno: 'carthago', Publius: 'roma' }, k + 1), h = a('Hannibal'); expect(stormOn(c, 'carthago_nova', 'cirta')).toBe(STORM); march(c, h, 'cirta'); if (!c.fight && h.at === 'carthago_nova') blown++; }
    expect(Math.abs(blown / N - STORM)).toBeLessThan(0.08);
    const c = newConquest('hannibal', 1, 'even', 3); expect(income(c, 1, AUTUMN)).toBeGreaterThan(income(c, 1, SUMMER));
  });
});

describe('armies that are somebody', () => {
  it('a band that has won twice has a name, a victor chooses what he has learnt, and a lost standard is felt', () => {
    let named = 0, learnt = 0, lost = 0, hurt = 0, taken = 0;
    for (let k = 1; k <= 60; k++) {
      const { c, a } = field(1, SUMMER, { Hannibal: 'taurini', Publius: 'placentia' }, k), h = a('Hannibal'), s = a('Publius'); for (const u of h.units) u.vet = 1; s.units.length = 3; s.units[0].title = 'The Fourth legion'; s.units[0].men = 40; march(c, h, 'placentia'); const r = settleFight(c)!;
      if (r.won) { if (h.units.some((u) => u.title)) named++; const q = c.asks?.find((x) => x.id === 'lesson'); if (q) { learnt++; const x = q.pick![0]; while (asked(c) && asked(c)!.id !== 'lesson') answer(c, false); answer(c, true); expect(h.chief.knows).toContain(x); } if (c.lost?.length) { lost++; expect(s.shaken ?? 99).toBeGreaterThan(c.turn); } if (s.chief.health < 100) hurt++; if (c.held?.length) taken++; }
    }
    expect(named).toBeGreaterThan(20); expect(learnt).toBeGreaterThan(20); expect(lost).toBeGreaterThan(5); expect(hurt + taken).toBeGreaterThan(5);
    for (const l of Object.values(LESSONS)) expect(words(l.say)).toBeLessThanOrEqual(12);
  });
  it('a prisoner comes back at his price', () => {
    const c = newConquest('hannibal', 1, 'even', 5); c.turn = 7; c.held = [{ name: 'Hasdrubal Barca', of: 1 }]; c.asks = [{ id: 'ransom', who: 'Hasdrubal Barca', n: 3 }]; c.silver[1] = 2; expect(answer(c, true)).toBe(false); c.silver[1] = 5; expect(answer(c, true)).toBe(true); expect(c.silver[1]).toBe(2); expect(c.held).toHaveLength(0);
  });
});

describe('the ships', () => {
  it('the stronger fleet burns a harbour, the weaker has to fight for it, once in a turn', () => {
    const c = newConquest('hannibal', 0, 'even', 5); c.turn = 5; c.ships = [4, 2]; expect(sailTo(c, 0, 'carthago')).toBe('raid'); const was = c.silver[0]; expect(sail(c, 0, 'carthago', say)).toBe(true); expect(c.silver[0]).toBeGreaterThanOrEqual(was + SEARAID); expect(sailTo(c, 0, 'carthago')).toBeUndefined();
    const d = newConquest('hannibal', 0, 'even', 5); d.turn = 5; d.ships = [3, 3]; expect(sailTo(d, 0, 'carthago')).toBe('fight'); sail(d, 0, 'carthago', say); expect(d.fight).toMatchObject({ kind: 'sea', fleet: true, attack: true }); const r = settleFight(d)!; expect(r.sunk).toBe(2); expect(d.ships[0] + d.ships[1]).toBe(4);
    let n = 0; const N = 300, p = riskAt(newConquest('hannibal', 0, 'even', 5), 'carthago'); for (let k = 1; k <= N; k++) { const e = newConquest('hannibal', 0, 'even', k); e.turn = 4; e.ships = [4, 1]; sail(e, 0, 'carthago', say); if (e.ships[0] === 3) n++; } expect(Math.abs(n / N - p)).toBeLessThan(0.08);
  });
});

describe('news', () => {
  it('has two answers, and what it says is what is rolled', () => {
    let gone = 0; const N = 300; for (let k = 1; k <= N; k++) { const c = newConquest('hannibal', 1, 'even', k); c.turn = 6; const a = armiesOf(c, 1).find((x) => x.units.length >= 5)!, n = a.units.length; c.asks = [{ id: 'pay', army: a.id, at: a.at }]; if (k === 1) expect(defOf('pay').b(c, c.asks[0]).say).toContain('45%'); answer(c, false); if (a.units.length < n) gone++; } expect(Math.abs(gone / N - 0.45)).toBeLessThan(0.09);
  });
  it('is the second answer when the turn is ended without one', () => { const c = newConquest('hannibal', 1, 'even', 2); foretell(c); c.turn = 6; const a = armiesOf(c, 1)[0], was = c.silver[1]; c.asks = [{ id: 'pay', army: a.id, at: a.at }]; handOver(c); expect(c.asks ?? []).toHaveLength(0); expect(c.silver[1]).toBeGreaterThanOrEqual(was - 1); });
  it('an end can be had by terms: the beaten side asks, and either may go on', () => {
    // since R777 peace is asked of a man who has won something in the last turns (tests/r777.test.ts), so he has
    const c = newConquest('hannibal', 1, 'even', 2); c.turn = 12; c.fresh = 11; for (const k of Object.keys(c.towns)) if (k !== 'roma') c.towns[k].owner = 1; c.armies = c.armies.filter((a) => a.side === 1 || a.chief.name.includes('Publius')); armiesOf(c, 0)[0].units.length = 2; const he = armiesOf(c, 0)[0].units.length; delete c.asks; morning(c); expect(JSON.stringify(c).includes('"id":"peace"'), 'the first time he will not hear of it').toBe(false); expect(armiesOf(c, 0)[0].units.length).toBe(he + 1); expect(c.news.some((n) => /no peace/.test(n.text))).toBe(true); c.turn = 16; c.fresh = 15; delete c.asks; morning(c); expect(asked(c)?.id).toBe('peace'); expect(c.phase).toBe('mine'); const go = JSON.parse(JSON.stringify(c)) as Conquest;
    answer(go, false); expect(go.phase).toBe('mine'); answer(c, true); expect(c).toMatchObject({ phase: 'over', won: 1, how: 'terms' });
  });
});

describe('the first turns', () => {
  it('no war is over before turn 7: a side that would have lost it calls up every man, and it is said', () => {
    const c = newConquest('hannibal', 1, 'even', 4); c.turn = 4; c.armies = c.armies.filter((a) => a.side === 1); for (const k of Object.keys(c.towns)) c.towns[k].owner = k === 'roma' || k === 'capua' ? 0 : 1; take(c, 1, 'roma');
    expect(c.phase).toBe('mine'); expect(armiesOf(c, 0)).toHaveLength(1); expect(c.news.map((n) => n.text).join('|')).toMatch(/Hold what you have until turn 7/); for (const n of c.news) expect(words(n.text), n.text).toBeLessThanOrEqual(12);
    c.turn = 6; c.armies = c.armies.filter((a) => a.side === 1); c.phase = 'his'; c.queue = []; c.towns.capua.owner = 1; while (c.phase === 'his' && c.turn < 7) hisStep(c); expect(c).toMatchObject({ phase: 'over', turn: 7, won: 1, how: 'map' });
  });
  it('and a beaten army with nowhere to go gets away with half its men', () => {
    const c = newConquest('spartacus', 0, 'even', 4); c.turn = 3; const s = c.armies.find((a) => a.side === 1 && a.chief.general)!; s.at = 'rhegium'; s.units = s.units.slice(0, 4); const r = c.armies.find((a) => a.side === 0)!; r.at = 'thurii'; r.units = Array.from({ length: 8 }, () => ({ k: 'foot' as const, men: 100, vet: 2 })); for (const k of Object.keys(c.towns)) c.towns[k].owner = 0; c.towns.lucania.garr = 0; c.armies = [s, r]; r.steps = 1;
    march(c, r, 'rhegium'); if (c.fight) settleFight(c, 1); expect(c.phase).not.toBe('over'); expect(armiesOf(c, 1)[0]?.at).not.toBe('rhegium'); expect(c.news.some((n) => /slips away to .* with half his men/.test(n.text))).toBe(true);
  });
});

describe('the other side', () => {
  it('comes to the help of his seat, and says in a line what kind of man he is', () => {
    let came = 0; for (let k = 1; k <= 12; k++) { const { c, a } = field(1, SUMMER, { Hannibal: 'roma', Publius: 'capua' }, k); c.towns.roma.garr = 2; const h = a('Hannibal'); h.units.length = 6; for (const u of h.units) u.men = 80; const x = choose(c, a('Publius'), 'even'); if (x.to === 'roma') came++; } expect(came).toBeGreaterThanOrEqual(8);
    for (const [who, [m, own]] of Object.entries(MANNERS)) { const t = own ?? LINES[m]; expect(words(t), who).toBeLessThanOrEqual(12); }
    for (const w of WARS) for (const s of [0, 1] as const) for (const a of armiesOf(newConquest(w.id, s, 'even', 3), other(s))) expect(lineOf(a)).not.toContain('#');
  });
  it('is no richer on the hardest level than on the middle one', () => { const l = (lvl: Level): number => { const c = newConquest('gaul', 0, lvl, 4); foretell(c); c.silver[1] = 0; const p = c.phase; expect(p).toBe('mine'); const i = income(c, 1); handOver(c); return i; }; expect(l('hard')).toBe(l('even')); });
  it('on the hardest level he thinks ahead, with the same rules, and does it in time', () => { const t = Date.now(); let n = 0; for (let k = 0; k < 4; k++) { const o = campaign('hannibal', (k % 2) as Who, 'hard', k * 31 + 2); n += o.turns; } expect(n).toBeGreaterThan(16); expect(Date.now() - t).toBeLessThan(40_000); }, 60_000);
});

describe('many wars', () => {
  const l: Seen[] = []; const all = (side: 0 | 1, k: string): number => l.reduce((n, o) => n + (o.did[side][k] ?? 0), 0);
  it('are played to the end by scripts at the odds that are shown', () => { for (const w of WARS) for (const me of [0, 1] as const) for (let k = 0; k < 12; k++) l.push(campaign(w.id, me, 'even', k * 7919 + 5)); const p = l.reduce((n, o) => n + o.p, 0), w = l.reduce((n, o) => n + o.w, 0); expect(p).toBeGreaterThan(100); expect(Math.abs(w - p) / p).toBeLessThan(0.12); }, 60_000);
  it('are not decided at once, and both sides have a hope', () => { const n = l.length, m = (f: (o: Seen) => number): number => l.reduce((q, o) => q + f(o), 0) / n; expect(m((o) => o.turns)).toBeGreaterThan(13); expect(m((o) => Number(o.turns <= 6))).toBeLessThan(0.12); expect(m((o) => Number(o.early))).toBeLessThan(0.68); expect(m((o) => o.crossed)).toBeGreaterThan(0.6); expect(m((o) => Number(o.won))).toBeGreaterThan(0.3); expect(m((o) => Number(o.won))).toBeLessThan(0.7); });
  it('use everything, on both sides', () => { for (const k of ['dig', 'raid', 'watch', 'searaid', 'force', 'lesson', 'name', 'wound', 'split']) { expect(all(0, k), `yours: ${k}`).toBeGreaterThan(0); expect(all(1, k), `his: ${k}`).toBeGreaterThan(0); } expect(l.reduce((n, o) => n + o.struck, 0)).toBeGreaterThan(l.reduce((n, o) => n + o.besieged, 0) * 0.3); });
  it('hear news at most once in three turns, never the same twice, in twelve words', () => { const heard = new Set<string>(); for (const o of l) { const t = o.news.map((x) => x.turn); expect(new Set(o.news.map((x) => x.id)).size).toBe(t.length); expect(new Set(t).size).toBe(t.length); t.slice(1).forEach((x, i) => expect(x - t[i]).toBeGreaterThanOrEqual(3)); o.news.forEach((x) => heard.add(x.id)); } const lines = [...new Set(l.flatMap((o) => [...o.lines]))]; expect(lines.filter((s) => words(s) > 12 || /undefined|NaN|—|–/.test(s))).toEqual([]); expect(heard.size).toBeGreaterThanOrEqual(Object.keys(NEWS).length - 3); });
});

describe('what was there before', () => {
  it('a war that was begun before all this is opened, and played on', () => {
    const c = newConquest('gaul', 0, 'even', 6); foretell(c); for (const k of ['asks', 'heard', 'did', 'sailed', 'held', 'lost', 'vow', 'shut'] as const) delete c[k]; for (const a of c.armies) for (const k of ['dug', 'tired', 'watch', 'back', 'marched', 'sat', 'shaken'] as const) delete a[k];
    const d = unpack(pack(c))!; expect(pack(d)).toBe(pack(c)); for (let k = 0; k < 40 && d.phase !== 'over'; k++) { answerWell(d); if ((d.phase as string) === 'over') break; spendWell(d, 0, 'even'); for (const a of [...armiesOf(d, 0)]) if (d.phase === 'mine' && d.armies.includes(a)) { act(d, a, 'even'); settle(d); } if (canStorm(d, armiesOf(d, 0)[0] ?? d.armies[0])) storm(d, armiesOf(d, 0)[0]); settle(d); if ((d.phase as string) === 'over') break; handOver(d); while (d.phase === 'his') { hisStep(d); settle(d); } } expect(d.phase).toBe('over'); expect(unpack(pack(d))?.won).toBe(d.won);
  });
  it('the bands a war began with are paid from home', () => { for (const w of WARS) for (const s of [0, 1] as const) { const c = newConquest(w.id, s, 'even', 3); expect(upkeep(c, s)).toBe(0); expect(near(c, armiesOf(c, s)[0].at).length).toBeGreaterThan(0); const a = armiesOf(c, s)[0]; c.silver[s] = 40; while (a.units.length < 8 && buy(c, s, { what: 'band', kind: 'foot' }, a)); } });
});
