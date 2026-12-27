// R846: what was settled stays settled (the RPG buyer of 27 December): a bride who was lost, a man whose hand was taken,
// a rival in exile, a war that ended eighty years ago, and the loan that a life in office begins with.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { allOffers, rivalsOf } from '../src/engine/certamen';
import { chooseSite, gone, newOpus, opusStrokes, opusTurn } from '../src/engine/opus';
import { foesBeyond } from '../src/ui/mapTemper';
import type { GameState } from '../src/engine/types';

const game = (over: object): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed: 9, scenario: 'catiline', ...over } as never); s.pending = []; return s; };
describe('what was settled', () => {
  it('no plan is laid to ruin a man who has become a friend', () => {
    const s = game({}); s.people[s.playerId].senator = true;
    const row = rivalsOf(s); expect(row.length).toBeGreaterThan(3); for (const p of row) p.opinion = 35;
    expect(allOffers(s).filter((o) => o.key === 'ruin')).toEqual([]);
    row[2].opinion = -10; expect(allOffers(s).filter((o) => o.key === 'ruin').map((o) => o.foe)).toEqual([row[2].id]);
  });
  it('a bride who went to another is not asked for again', () => {
    let tried = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = game({ seed }); s.people[s.playerId].birthYear = s.year - 25; const o = allOffers(s).find((x) => x.key === 'match'); if (!o) continue;
      tried++; s.sflags.brideLost = o.aim2!; expect(allOffers(s).find((x) => x.key === 'match')?.aim2).not.toBe(o.aim2);
    }
    expect(tried).toBeGreaterThan(2);
  });
  it('a rival in exile builds nothing, plans nothing, and has no gang to be won', () => {
    const s = game({}); s.people[s.playerId].senator = true; s.player.money = 2_000_000; s.player.actionsLeft = 3;
    s.player.opus = newOpus(s, 'portico'); chooseSite(s, 'campus'); const o = s.player.opus!, f = s.people[o.his!.foe!]; expect(f).toBeTruthy();
    expect(opusStrokes(s, 1).find((x) => x.id === 'shore')!.why).toMatch(/Nothing of it is up/);
    f.exiled = true; expect(gone(f)).toBe(true); const was = o.his!.done; opusTurn(s); expect(o.his!.done).toBe(was); expect(o.his!.last).toMatch(/in exile/);
    expect(opusStrokes(s, 0).map((x) => x.id)).not.toContain('lure');
    f.exiled = false; f.alive = false; for (let i = 0; i < 60 && o.his!.open === undefined; i++) { o.crack = undefined; opusTurn(s); } expect(o.his!.open).toBeDefined();
  });
  it('Rome is at war with nobody who is no more', () => { const s = game({}); s.world.wars = []; const f = foesBeyond(s).join(); expect(f).not.toMatch(/Carthage|Macedon/); });
  it('a life that begins in office says whom he owes for it', () => {
    let owed = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) { const s = game({ seed, startAge: 30 }); for (const d of s.player.debts ?? []) { owed++; expect(d.seat).toBe(1); expect(s.log.some((l) => l.text.includes(d.amount.toLocaleString('en-US')))).toBe(true); } }
    expect(owed).toBeGreaterThan(0);
  });
});
