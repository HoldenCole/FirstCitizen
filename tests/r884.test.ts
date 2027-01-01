// R884: "in an actual battle the outcome is what matters. then you can get a reputation for taking down enemies, saving fellow soldiers."
// What a man does in the line is seen, is told him as what it is, and is kept as long as he lives.
import { describe, expect, it } from 'vitest';
import { doDeed, newOrdo, rashDeed, type Ordo } from '../src/engine/ordo';
import { added, costOf, goodOf, newRank, NOTHING, rankCame, rankTip, stand, MOMENTS, wentWell } from '../src/engine/conquest/drillRank';
import { namesOf, noteDeeds, saver, SAVER, slayer, SLAYER, tallyOf, wanting } from '../src/engine/manus';
import { nextName } from '../src/engine/fama';
import { comradeOdds, doFight, leadOdds } from '../src/engine/soldier';
import { enlist } from '../src/engine/soldierState';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';

const dice = (rng: number) => ({ rng }) as unknown as GameState, copy = (o: Ordo): Ordo => JSON.parse(JSON.stringify(o)) as Ordo;
const man = (seed = 7): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Gavius', gender: 'm', background: 'miles', familyTrait: undefined, seed } as never); enlist(s, 'hispania'); return s; };

describe('what came of it', () => {
  it('counts whom he killed, whom he saved and what it cost, over a whole fight, as the fight itself does', () => {
    for (let i = 0; i < 300; i++) { const s = dice(i * 7919 + 1), o = newRank(s); let c = NOTHING; while (!o.over) { const was = copy(o); doDeed(s, o, rashDeed(s, o)); c = added(c, rankCame(was, o)); for (const k of o.felled ?? []) expect(was.foes[k].hp).toBeGreaterThan(0); }
      expect([c.killed, c.saved.length, c.hit, c.gaps, !!c.dead]).toEqual([o.kills, o.saved, o.wounds + (o.dead ? 0 : 0), o.went, !!o.dead]); }
  });
  it('a kill is well done whatever else there was, and a wound for nothing is not', () => {
    expect(wentWell({ ...NOTHING, killed: 1, hit: 1 })).toBe(true); expect(wentWell({ ...NOTHING, hit: 1 })).toBe(false); expect(wentWell(NOTHING)).toBe(true); expect(wentWell({ ...NOTHING, killed: 3, dead: true })).toBe(false);
    expect(goodOf({ ...NOTHING, killed: 2, saved: ['Titus'] })).toEqual(['killed two', 'saved Titus']); expect(costOf({ ...NOTHING, hit: 2, down: ['Titus', 'Aulus'], lost: ['Aulus'] })).toEqual(['You were hit twice', 'Titus went down', 'Aulus was left behind']);
  });
  it('a single moment begins with nothing done', () => { const s = dice(5); for (const m of MOMENTS) { const q = stand(s, m); expect([q.o.kills, q.o.saved, q.o.wounds]).toEqual([0, 0, 0]); } });
  it('who does as he is told has something to show for it, and mostly wins', () => {
    let none = 0, won = 0; const n = 300; for (let i = 0; i < n; i++) { const s = dice(i * 7919 + 3), o = newRank(s); while (!o.over) doDeed(s, o, rankTip(o)!.act); if (!o.kills && !o.saved) none++; if (!o.dead && o.over !== 'driven') won++; } expect(none / n).toBeLessThan(0.12); expect(won / n).toBeGreaterThan(0.9);
  });
  it('a man killed in the gap is a man killed', () => { let seen = 0; for (let i = 0; i < 400; i++) { const s = dice(i * 31 + 2), o = newOrdo(s, { sword: 0.95, pull: 0.5, health: 90, tide: 0, names: ['A', 'B', 'C'] }); o.foes[0].hp = 0; o.foes[1].hp = 1; o.gap = true; doDeed(s, o, 'gap'); if (o.went) { seen++; expect(o.kills).toBe(1); } } expect(seen).toBeGreaterThan(100); });
});

describe('what the men call him', () => {
  it('is earned by the count, pays once, and helps him afterwards', () => {
    const s = man(), lead = leadOdds(s), pull = comradeOdds(s), dig = s.people[s.playerId].dignitas; expect(namesOf(s)).toEqual([]); expect(wanting(s)).toContain(`${SLAYER[0].at} more killed`);
    expect(noteDeeds(s, { kills: SLAYER[0].at - 1 })).toBe(''); const t = noteDeeds(s, { kills: 1 }); expect(t).toContain(SLAYER[0].name); expect(t).toMatch(/\+2 Dignitas, \+2 renown/); expect(s.people[s.playerId].dignitas).toBe(dig + 2); expect(noteDeeds(s, { kills: 1 })).toBe('');
    expect(leadOdds(s)).toBeGreaterThan(lead); expect(noteDeeds(s, { saved: SAVER[0].at })).toContain(SAVER[0].name); expect(comradeOdds(s)).toBeGreaterThan(pull); expect(namesOf(s).length).toBe(2); expect(tallyOf(s.player.deeds!)).toMatch(/killed, 2 comrades saved/); expect(s.player.houseHistory.at(-1)).toContain(SAVER[0].name);
  });
  it('reaches the Forum when it is great', () => { const s = man(9); expect(nextName(s)?.trait).not.toBe('brave'); noteDeeds(s, { kills: SLAYER[1].at }); expect(slayer(s)).toBe(2); expect(saver(s)).toBe(0); s.people[s.playerId].traits = []; expect(nextName(s)?.trait).toBe('brave'); });
  it('a fight that was only reported is counted too', () => { let k = 0, v = 0; for (let i = 0; i < 12; i++) { const s = man(20 + i), t = doFight(s, {}, 'forward'); if (s.player.deeds?.kills) { k++; expect(t).toMatch(/You kill a man \(1 man killed in all\)/); } const u = man(40 + i); doFight(u, {}, 'comrade'); if (u.player.deeds?.saved) v++; } expect(k).toBeGreaterThan(0); expect(v).toBeGreaterThan(0); });
});
