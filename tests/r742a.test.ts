// R742a: every kind of game is played or settled as the player chose, in a life and in Conquest apart (ui/playing.ts).
import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFS, type Prefs } from '../src/ui/store';
import { BATTLES, choose, chooseAll, chooseWar, CITY, groupWay, WARS, wayIn, wayInWar } from '../src/ui/playing';

const fresh = (o: Partial<Prefs> = {}): Prefs => ({ ...DEFAULT_PREFS, ...o });
describe('what is played and what is settled', () => {
  it('plays everything until somebody says otherwise', () => {
    const p = fresh();
    for (const [k] of [...BATTLES, ...CITY]) expect(wayIn(p, k), k).toBe('play');
    for (const [k] of WARS) expect(wayInWar(p, k), k).toBe('play');
  });
  it('keeps what an older game had chosen for all of them', () => {
    const p = fresh({ battles: 'settle', games: 'quick' });
    for (const [k] of [...BATTLES, ...CITY]) expect(wayIn(p, k), k).toBe('settle');
  });
  it('settles the sieges alone, in a life or in Conquest', () => {
    let p = fresh(); p = { ...p, ...choose(p, 'siege', 'settle') };
    expect(wayIn(p, 'siege')).toBe('settle'); expect(wayIn(p, 'field')).toBe('play'); expect(wayInWar(p, 'siege')).toBe('play');
    expect(groupWay(p, 'battles')).toBeUndefined(); // neither the one nor the other
    p = { ...p, ...chooseWar(p, 'siege', 'settle'), ...choose(p, 'siege', 'play') };
    expect(wayIn(p, 'siege')).toBe('play'); expect(wayInWar(p, 'siege')).toBe('settle'); expect(wayInWar(p, 'sea')).toBe('play');
  });
  it('sets a whole group at once, over whatever was chosen before, and leaves the others', () => {
    let p = fresh(); p = { ...p, ...choose(p, 'siege', 'settle') }; p = { ...p, ...choose(p, 'court', 'settle') };
    p = { ...p, ...chooseAll(p, 'battles', 'play') };
    expect(groupWay(p, 'battles')).toBe('play'); expect(wayIn(p, 'court')).toBe('settle');
    p = { ...p, ...chooseAll(p, 'city', 'settle') }; expect(groupWay(p, 'city')).toBe('settle'); expect(groupWay(p, 'battles')).toBe('play');
    p = { ...p, ...chooseAll(p, 'war', 'settle') }; expect(groupWay(p, 'war')).toBe('settle'); expect(groupWay(p, 'battles')).toBe('play');
    expect(JSON.parse(JSON.stringify(p))).toEqual(p); // kept beside the saves
  });
});
