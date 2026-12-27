// R725: the soldier's life is played. The tent and the man in the next one, the months that pass in one press, the skills
// that fill, the seven who last, and a front rank in which no deed is always right.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { endMonth } from '../src/engine/turn';
import { setQuiet } from '../src/engine/quies';
import { ACTIONS } from '../src/engine/actions';
import { makeComrade, nickOf } from '../src/engine/soldierState';
import { loseComrade } from '../src/engine/contubernium';
import { ALL_NICKS, giftOf, tentOf, type Tent } from '../src/engine/papilioState';
import { choosePrize, contestChance, doAbove, doAgainst, doDuty, dutiesNow, gainsText, NEED, prizeName, rankNear, standBeside, tentBegin, tentMonthly, waysAbove, waysAgainst, waysWith, withMan, type Way } from '../src/engine/papilio';
import { marchOn } from '../src/engine/agmen';
import { DUTIES, GIFT, PRIZES, WANTS } from '../src/data/papilio';
import { aimMet, chanceOf, deeds, doDeed, fightOn, newOrdo, talkOf, wiseDeed, type Deed, type Ordo } from '../src/engine/ordo';
import { beginPugna, deedPugna, endPugna, pugnaOver } from '../src/engine/pugna';
import { stageEnd, stageView } from '../src/engine/stage';
import { nextGoals } from '../src/ui/panels';
import { generalIn } from '../src/engine/place';
import { rand } from '../src/engine/rng';
import type { GameState } from '../src/engine/types';

const game = (o: Record<string, unknown> = {}): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', cognomen: 'Varro', background: 'miles', startAge: 19, seed: 7, scenario: 'gracchi', ...o } as never);
/** a soldier whose page is open */
function played(seed = 7, o: Record<string, unknown> = {}): GameState { const s = game({ seed, ...o }); s.pending = []; setQuiet(s, true); tentBegin(s); return s; }
const T = (s: GameState): Tent => tentOf(s)!;
function run(seed = 7, prize = 'corn'): GameState { const s = played(seed); T(s).offer = [prize]; choosePrize(s, prize); return s; }
const everyWay = (s: GameState): { w: Way; go: () => void }[] => [
  ...dutiesNow(s).map((w) => ({ w, go: () => doDuty(s, w.id) })), ...waysAbove(s).map((w) => ({ w, go: () => doAbove(s, w.id) })), ...waysAgainst(s).map((w) => ({ w, go: () => doAgainst(s, w.id) })),
  ...T(s).men.flatMap((_m, i) => waysWith(s, i).map((w) => ({ w, go: () => withMan(s, i, w.id) })))].filter((x) => !x.w.why);

describe('the tent', () => {
  it('is there only where the page is open, and costs a new life nothing', () => {
    const s = game(), dice = s.rng; expect(s.player.soldier!.tent).toBeUndefined(); expect(s.player.soldier!.comrades).toHaveLength(3);
    expect(game().rng).toBe(dice); s.pending = []; endMonth(s); expect(s.player.soldier?.tent).toBeUndefined();
    tentBegin(s); expect(T(s).men).toHaveLength(7); expect(s.player.soldier!.comrades).toHaveLength(7); expect(s.flags.fightDetail).toBe(1); expect(T(s).offer.length).toBeGreaterThan(2);
    const w = game(); w.flags.fightDetail = 0; tentBegin(w); expect(w.flags.fightDetail).toBe(0);
  });
  it('no nickname comes twice in a life, and each is good for something', () => {
    const s = played(), seen = T(s).men.map((m) => nickOf(m.n));
    for (let k = 0; k < 80; k++) { const dead = loseComrade(s, 'fever'); expect(dead).not.toBe(''); seen.push(nickOf(s.player.soldier!.comrades[6])); s.pending = []; }
    expect(new Set(seen).size).toBe(seen.length);
    for (const n of ALL_NICKS) expect(GIFT[giftOf(`Aulus Seius, called ${n}`)]).toBeDefined();
    expect(giftOf('Titus Seius, called the Mule')).toBe('mule'); expect(giftOf('Titus Seius, called Little Mule')).toBe('mule');
    // the same without the page
    const b = game(), names = b.player.soldier!.comrades.map(nickOf); for (let k = 0; k < 30; k++) { b.player.soldier!.comrades.splice(0, 1); const n = makeComrade(b); b.player.soldier!.comrades.push(n); names.push(nickOf(n)); }
    expect(new Set(names).size).toBe(names.length);
  });
  it('is kept in a save, and goes on after it', () => {
    const s = run(); const t = JSON.parse(JSON.stringify(s)) as GameState; for (const x of [s, t]) { doDuty(x, dutiesNow(x)[0].id); endMonth(x); } expect(T(t)).toEqual(T(s));
  });
});

describe('the season', () => {
  it('whatever he does, something fills', () => {
    let tried = 0;
    for (let k = 0; k < 14; k++) for (let i = 0; i < everyWay(run(k + 1)).length; i++) {
      const s = run(k + 1), t = T(s), was = JSON.stringify([t.learn, t.c, t.men, s.player.soldier!.regard, s.people[s.playerId].stats]), way = everyWay(s)[i];
      const p = s.player.actionsLeft; way.go(); tried++;
      expect(T(s).last, way.w.name).not.toBe(''); expect(T(s).last).not.toMatch(/no improvement|undefined|NaN/); expect(JSON.stringify([T(s).learn, T(s).c, T(s).men, s.player.soldier!.regard, s.people[s.playerId].stats])).not.toBe(was);
      expect(s.player.actionsLeft).toBe(way.w.id === 'gift' ? p : p - 1);
    }
    expect(tried).toBeGreaterThan(80);
    for (const id of ['legion_drill', 'legion_letters', 'legion_tentmates', 'legion_train']) for (let k = 0; k < 6; k++) { const s = run(k + 1); s.player.money = 50; expect(ACTIONS.find((x) => x.id === id)!.run(s)).toMatch(/of the way to|\+1 /); }
  });
  it('a skill is learnt as fast as the dice gave it', () => {
    let dice = 0, bar = 0; const n = 60;
    for (let k = 0; k < n; k++) {
      const a = game({ seed: k + 1 }), b = run(k + 1, 'quiet'), drill = ACTIONS.find((x) => x.id === 'legion_drill')!, a0 = a.people[a.playerId].stats.martial, b0 = b.people[b.playerId].stats.martial;
      for (let m = 0; m < 12; m++) { a.stats.monthsPlayed++; b.stats.monthsPlayed++; drill.run(a); const c = T(b).c!; c.duties = ['post']; c.done = []; c.tired = 0; b.player.actionsLeft = 3; b.pending = []; doDuty(b, 'post'); }
      dice += a.people[a.playerId].stats.martial - a0; bar += b.people[b.playerId].stats.martial - b0;
    }
    expect(dice / n).toBeGreaterThan(1.3); expect(Math.abs(bar - dice) / n).toBeLessThan(0.75);
  });
  it('the other man does what he said, unless he is stopped', () => {
    const s = run(), c = T(s).c!, i = T(s).men.findIndex((m) => m.side === 0 && m.hurt === undefined);
    const m = T(s).men[i]; m.k = 30; m.want = 'wine'; c.plans = [{ what: 'man', at: m.n }, { what: 'tale', at: '' }]; c.me = 3;
    const t = JSON.parse(JSON.stringify(s)) as GameState; withMan(t, i, 'want'); expect(T(t).men[i].side).toBe(1); expect(T(t).c!.plans[0].off).toBe(1);
    tentMonthly(s); expect(T(s).men[i].side).toBe(-1); expect(T(s).c!.me).toBe(2); expect(T(s).news.length).toBeGreaterThan(1);
    tentMonthly(t); expect(T(t).men[i].side).toBe(1);
  });
  it('first at the standard has it; else it is decided by the chance that was shown', () => {
    const s = run(7, 'corn'); T(s).c!.me = NEED - 1; doAbove(s, 'wine'); expect(T(s).end).toMatchObject({ won: true, by: 'steps' }); expect(T(s).corn).toBeGreaterThan(0); expect(T(s).rival.lost).toBe(1);
    let won = 0, sum = 0; const n = 200;
    for (let k = 0; k < n; k++) { const x = run(k + 1); const c = T(x).c!; c.day = 1; c.plans = []; c.me = k % 6; c.him = 2; T(x).men.forEach((m, i) => { m.side = i < 3 ? 1 : 0; }); c.him++; sum += contestChance(T(x)); c.him--; tentMonthly(x); if (T(x).end!.won) won++; expect(T(x).end!.by).toBe('day'); }
    expect(Math.abs(won - sum) / n).toBeLessThan(0.1);
  });
  it('good play beats careless play, and doing one thing only is not the best', () => {
    const over = (pick: (s: GameState) => (() => void) | undefined): number => { let won = 0, n = 0; for (let k = 0; k < 70; k++) { const s = run(k + 1, 'praise'); s.player.money = 60; for (let m = 0; m < 4 && T(s).c; m++) { s.player.actionsLeft = 3; for (let a = 0; a < 6 && T(s).c && s.player.actionsLeft > 0; a++) { const go = pick(s); if (!go) break; go(); } if (T(s).c) tentMonthly(s); } n++; if (T(s).end?.won) won++; } return won / n; };
    const best = over((s) => { const t = T(s), c = t.c!, v = everyWay(s).filter((x) => x.w.id !== 'gift').map(({ w, go }) => { const d = DUTIES.find((x) => x.id === w.id), man = t.men.find((_m, i) => waysWith(s, i).some((q) => q.id === w.id && q.gives === w.gives)); const his = !!d && c.plans.some((p) => p.what === 'duty' && p.at === w.id && !p.off); return { go, v: d ? w.p * d.n * (his ? 1.6 : 1) : w.id === 'answer' ? w.p * 2 : w.id === 'wine' ? 1 : w.id === 'wrestle' ? w.p * 3 - 1 : w.id === 'catch' ? w.p * 2 - 0.2 : w.id === 'ask' ? (c.tired < 2 ? 0.45 : 0) : man ? w.p * 0.7 : 0 }; }).sort((a, b) => b.v - a.v); return v[0]?.go; });
    const none = over(() => undefined), wine = over((s) => everyWay(s).find((x) => x.w.id === 'wine')?.go), easy = over((s) => { const d = dutiesNow(s).filter((x) => !x.why).sort((a, b) => b.p - a.p)[0]; return d && (() => doDuty(s, d.id)); });
    expect(best).toBeGreaterThan(easy + 0.12); expect(best).toBeGreaterThan(wine + 0.12); expect(none).toBeLessThan(0.2); expect(best).toBeLessThan(0.92);
  });
  it('the next rank is what the two of them are after, and does not fall from the sky', () => {
    const s = played(3), sol = s.player.soldier!; Object.assign(sol, { renown: 8, campaigns: 1, regard: 60 });
    expect(rankNear(s)).toBe(true); T(s).offer = ['rank']; expect(prizeName(s, 'rank')).toBe('The rank of tesserarius'); expect(gainsText(s, 'rank')).toContain('18');
    choosePrize(s, 'rank'); T(s).c!.me = NEED - 1; doAbove(s, 'wine'); expect(s.pending[0]?.eventId).toBe('soldier_promotion'); expect(sol.renown).toBeGreaterThanOrEqual(12);
    const l = played(3); Object.assign(l.player.soldier!, { renown: 20, campaigns: 1, regard: 60 }); T(l).offer = ['rank']; choosePrize(l, 'rank'); T(l).c!.him = NEED; tentMonthly(l); expect(T(l).end!.won).toBe(false); expect(T(l).rankLost).toBe(1); expect(rankNear(l)).toBe(false); expect(l.pending).toHaveLength(0);
  });
  it('there is work for every rank in every season, and all of it in few words', () => {
    for (const at of ['summer', 'winter', 'fort'] as const) for (let r = 0; r < 6; r++) { const l = DUTIES.filter((d) => d.at.includes(at) && r >= d.r[0] && r <= d.r[1]); expect(l.length, `${at} ${r}`).toBeGreaterThan(5); expect(new Set(l.map((d) => d.stat)).size).toBeGreaterThan(3); expect(PRIZES.filter((p) => (!p.at || p.at.includes(at)) && r >= p.r[0] && r <= p.r[1]).length, `${at} ${r}`).toBeGreaterThan(2); }
    for (const x of [...DUTIES, ...PRIZES, ...Object.values(WANTS)]) expect(x.name.split(' ').length).toBeLessThanOrEqual(8);
    expect(new Set([...DUTIES, ...PRIZES].map((x) => x.id)).size).toBe(DUTIES.length + PRIZES.length);
  });
});

describe('march on', () => {
  it('lets the empty months go in one press, and stops at what matters', () => {
    let most = 0, stopped = 0;
    for (let k = 0; k < 8; k++) {
      const s = run(k + 1, 'quiet'); s.world.wars = []; const from = s.stats.monthsPlayed, m = marchOn(s); most = Math.max(most, m.months);
      expect(s.stats.monthsPlayed - from).toBe(m.months); expect(m.months).toBeLessThanOrEqual(12); if (s.pending.length || T(s)?.offer.length) stopped++; if (m.months) expect(T(s).news[0]).toMatch(/gone by/);
    }
    expect(most).toBeGreaterThan(2); expect(stopped).toBeGreaterThan(5);
    const s = run(); s.pending = [{ eventId: 'soldier_fight', ctx: { war: 'x', scene: 1, say: 0 } }]; const n = s.stats.monthsPlayed; expect(marchOn(s).months).toBe(0); expect(s.stats.monthsPlayed).toBe(n);
  });
});

describe('the front rank', () => {
  const S = (k: number): GameState => ({ rng: k * 7919 + 1 }) as GameState;
  const set = { sword: 0.5, pull: 0.5, health: 80, names: ['A', 'B', 'C', 'D', 'E', 'F', 'G'] };
  const mean = (how: (s: GameState, o: Ordo) => Deed, n = 500) => { let t = 0; for (let k = 0; k < n; k++) { const s = S(k); t += talkOf(fightOn(s, newOrdo(s, { ...set, tide: k % 2 ? 0.6 : -0.6 }), how)); } return t / n; };
  it('no one answer is always right, not even a simple rule', () => {
    const used = new Map<string, number>(), good = mean((_s, o) => { const d = wiseDeed(o), k = d.replace(/\d/, ''); used.set(k, (used.get(k) ?? 0) + 1); return d; });
    const open = (o: Ordo): Deed | undefined => { const i = o.foes.findIndex((f) => f.look === 'open' && f.hp > 0); return i >= 0 ? `foe${i}` as Deed : undefined; };
    for (const rule of [(_s: GameState, o: Ordo): Deed => open(o) ?? 'shield', (_s: GameState, o: Ordo): Deed => open(o) ?? (o.breath ? 'shove' : 'shield'), (): Deed => 'shove', (_s: GameState, o: Ordo): Deed => (deeds(o).includes('foe1') ? 'foe1' : 'shield')]) expect(mean(rule)).toBeLessThan(good - 12);
    const all = [...used.values()].reduce((a, b) => a + b, 0); for (const n of used.values()) expect(n / all).toBeLessThan(0.5); expect(used.size).toBeGreaterThan(6);
  });
  it('the same blow again is worth less, and a trick is a trick', () => {
    const s = S(4), o = newOrdo(s, { ...set, tide: 0 }); o.foes[0] = { hp: 2, look: 'ready', kind: 'plain' }; const p = chanceOf(o, 'foe0'); o.again = 0; expect(chanceOf(o, 'foe0')).toBeLessThan(p - 0.1); delete o.again;
    o.foes[0] = { hp: 2, look: 'open', kind: 'feint' }; const real = chanceOf(o, 'foe0'); o.foes[0].lure = 2; const may = chanceOf(o, 'foe0'); o.foes[0].lure = 1; expect(chanceOf(o, 'foe0')).toBeLessThan(may); expect(may).toBeLessThan(real);
    let hit = 0; const n = 1500; for (let k = 0; k < n; k++) { const x = JSON.parse(JSON.stringify(o)) as Ordo, r = S(k); rand(r); x.foes[0].lure = 2; doDeed(r, x, 'foe0'); if (x.blows.some((b) => b.on === 0 && b.hit)) hit++; } expect(Math.abs(hit / n - may)).toBeLessThan(0.05); // what is shown is what is rolled
  });
  it('who is not reached is dead, and does not sit in the tent next month; who was hurt lies with the surgeon', () => {
    let dead = 0, hurt = 0;
    for (let k = 0; k < 40; k++) {
      const s = played(k + 1), sol = s.player.soldier!; s.world.wars = [{ id: 'w1', name: 'the Celtiberians', province: sol.province, enemyStrength: 50, progress: 10, severity: 2, startedYear: s.year } as never];
      standBeside(s, 3, 0); s.pending = [{ eventId: 'soldier_fight', ctx: { war: 'w1', scene: 5, say: 0 } }];
      const g = beginPugna(s)!, left = T(s).men.find((m) => m.n === T(s).beside[0])!; expect(g.o!.left.name).toBe(nickOf(left.n)); expect(g.o!.left.gift).toBe(giftOf(left.n));
      while (!pugnaOver(g)) deedPugna(s, k % 2 ? 'shield' : wiseDeed(g.o!));
      const gone = g.o!.gone, was = [...sol.comrades], o = g.o!, e = endPugna(s)!; if (o.dead) continue;
      expect(e.head).toBe({ driven: 'Driven back', held: o.line < 0 ? 'You gave ground' : 'You held the line', broke: 'They broke', out: 'You went back', dead: 'You fall' }[o.over!]); if (o.over === 'driven') { expect(e.won).toBe('lost'); expect(aimMet(o)).toBe(false); }
      for (const n of gone.filter((x) => was.some((y) => nickOf(y) === x))) { dead++; expect(sol.comrades.map(nickOf)).not.toContain(n); expect(e.counts.some((c) => c.label.toLowerCase().startsWith(n.toLowerCase()))).toBe(true); }
      expect(sol.comrades).toHaveLength(7); for (const m of T(s).men) if (o.hurtMen.includes(nickOf(m.n))) { hurt++; expect(m.hurt).toBeGreaterThan(s.stats.monthsPlayed); expect(T(s).beside).not.toContain(m.n); }
    }
    expect(dead).toBeGreaterThan(4); expect(hurt).toBeGreaterThan(8);
  });
});

describe('small things that were wrong', () => {
  it('a private soldier is not told of the quaestorship', () => {
    for (const scenario of ['hannibal', 'gracchi']) { const s = played(5, { scenario }); expect(nextGoals(s).join(' ')).not.toMatch(/[Qq]uaestor/); expect(nextGoals(s).join(' ')).toContain('Next rank'); }
  });
  it('the general is the one he serves under now, and a dead man saw nothing', () => {
    const s = played(5, { scenario: 'hannibal' }), sol = s.player.soldier!, men = Object.values(s.people).filter((p) => p.alive && p.senator), [a, b] = men;
    s.world.wars = [{ id: 'w1', name: 'Hannibal of Carthage', province: sol.province, enemyStrength: 50, progress: 10, severity: 2, startedYear: s.year, commanderId: a.id } as never]; sol.patronId = b.id;
    expect(generalIn(s, sol.province)).toContain(a.nomen);
    s.pending = [{ eventId: 'soldier_battle', ctx: { war: 'w1', hw: 'hannibal', ch: 'trasimene', good: 0 } }];
    const v = stageView(s, s.pending[0])!; v.us = [v.us[0], { id: a.id, role: 'in command' }]; const was = new Proxy({}, { get: () => 0 }) as Record<string, number>;
    const seen = (x: GameState): string => stageEnd(x, v, x.pending[0], was).view.after?.find((r) => r.label === 'Seen by')?.value ?? '';
    expect(seen(s)).not.toContain(a.nomen); a.alive = false; expect(seen(s)).not.toContain(a.nomen);
  });
});
