// R789: whoever opens Conquest for the first time stands before one battle, with the wars a press away; and nobody else does.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { battleOf, FIRST_DAY } from '../src/data/conquest/battles';

const page = readFileSync('src/ui/conquest.tsx', 'utf8'), battles = readFileSync('src/ui/conquestBattles.tsx', 'utf8');
describe('the first door of Conquest', () => {
  it('is Cannae for him who has fought nothing, won nothing and keeps no war', () => {
    expect(FIRST_DAY.id).toBe('cannae');
    expect(page).toMatch(/!fought\(\) && !laurels\(\)\.length && !keptWar\(\) \? \{ id: FIRST_DAY\.id, fresh: true \}/);
  });
  it('has the wars beside it, on a phone as well, and after the battle', () => {
    expect(battles).toContain("fresh ? 'The wars'"); expect(battles).toContain('Now a whole war');
    expect(readFileSync('src/ui/conquestBattles.css', 'utf8')).toContain('.pb-war:not(.pb-new)');
  });
  it('tells how it was won, and that only: never what the enemy will do', () => {
    const w = battleOf(FIRST_DAY.id)!, h = w.hosts[w.winner];
    expect(h.did).toMatch(/Gauls give way/); expect(h.did).not.toMatch(/Varro|will /);
  });
});
