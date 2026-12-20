// R403: the trade roads on the map (data/tradeRoads.ts, engine/tradeRoads.ts, ui/map.tsx Trade view), and the pirates'
// toll on a sea venture (engine/commerce.ts ventureOdds, routeNote).
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/game';
import type { GameState } from '../src/engine/types';
import { PIRATE_ODDS, PIRATE_WATERS, TRADE_ROADS, roadOfVenture } from '../src/data/tradeRoads';
import { VENTURES } from '../src/data/trades';
import { POWER_DEFS } from '../src/data/powers';
import { roadIn, roadView, tradeRoads } from '../src/engine/tradeRoads';
import { piratesOn, routeNote, ventureOdds } from '../src/engine/commerce';
import { pointAlong, smoothPath } from '../src/ui/mapGeom';
import { PROVINCES } from '../src/data/world';

const game = (scenario: string, month = 5): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Fabius', background: 'novus', seed: 5, scenario });
  s.pending = [];
  s.month = month;
  s.world.wars = [];
  return s;
};
const road = (id: string) => TRADE_ROADS.find((r) => r.id === id)!;
const war = (name: string) => ({ id: `w_${name}`, name, province: 'sicilia', severity: 1, progress: 10, enemyStrength: 4 }) as GameState['world']['wars'][number];

describe('R403 the trade roads', () => {
  it('every road is drawn from real points and names real ventures and peoples', () => {
    for (const r of TRADE_ROADS) {
      expect(r.pts.length).toBeGreaterThan(3);
      for (const [lo, la] of r.pts) { expect(lo).toBeGreaterThan(-12); expect(lo).toBeLessThan(65); expect(la).toBeGreaterThan(10); expect(la).toBeLessThan(57); }
      if (r.venture) {
        const v = VENTURES[r.venture];
        expect(v, r.venture).toBeTruthy();
        // the map and the odds agree: a road's venture is a sea venture exactly when the road is a sea road, and a
        // venture's route people is among those the road crosses
        expect(!!v.sea).toBe(r.sea);
        if (v.route) expect((r.through ?? []).map((t) => t.id)).toContain(v.route);
        // and the road runs in the venture's years
        if (v.from !== undefined) expect(r.from).toBe(v.from);
      }
      for (const t of r.through ?? []) expect(POWER_DEFS[t.id], t.id).toBeTruthy();
      if (r.later?.end) expect(r.later.end).toBeLessThanOrEqual(r.pts.length);
    }
    for (const [name, ids] of Object.entries(PIRATE_WATERS)) {
      expect(Object.values(PROVINCES).some((p) => p.enemies.includes(name)), name).toBe(true);
      for (const id of ids) expect(road(id).sea).toBe(true);
    }
  });

  it('roads run in their own years', () => {
    expect(roadIn(road('egypt'), -31)).toBe(false);
    expect(roadIn(road('egypt'), -30)).toBe(true);
    expect(roadIn(road('amber'), 49)).toBe(false);
    expect(tradeRoads(game('gracchi')).map((v) => v.road.id)).not.toContain('india');
    expect(tradeRoads(game('trajan')).map((v) => v.road.id)).toEqual(expect.arrayContaining(['india', 'amber', 'egypt', 'bosporus']));
  });

  it('a road through Roman waters is open, and a sea road closes for the winter', () => {
    const s = game('trajan');
    const v = roadView(s, road('sicily'));
    expect(v.state).toBe('open');
    expect(v.why).toBe('Roman waters all the way');
    s.month = 11; // December
    expect(roadView(s, road('sicily')).state).toBe('winter');
    expect(roadView(s, road('amber')).state).not.toBe('winter'); // by land
  });

  it('a war with a people on the way shuts the road', () => {
    const s = game('trajan');
    s.world.wars = [war(POWER_DEFS.germans.warName!)];
    const v = roadView(s, road('amber'));
    expect(v.state).toBe('war');
    expect(v.why).toBe('the Germans are at war with Rome');
    expect(v.peoples).toEqual(['germans']);
  });

  it('a cold people makes the road uneasy; a guest-friend among them is named', () => {
    const s = game('trajan');
    const india = s.foreign!.india;
    india.attitude = -25;
    expect(roadView(s, road('india')).state).toBe('uneasy');
    india.attitude = 20;
    india.friend = 'Phegeus';
    const v = roadView(s, road('india'));
    expect(v.state).toBe('open');
    expect(v.why).toMatch(/the Indians are friendly, and your guest-friend Phegeus lives among them/);
  });

  it('the wine road ends at Lugdunum once Gaul is Roman', () => {
    const early = roadView(game('social'), road('wine'));
    const late = roadView(game('trajan'), road('wine'));
    expect(early.pts.length).toBe(road('wine').pts.length);
    expect(early.desc).toMatch(/Bibracte/);
    expect(late.pts.length).toBe(12);
    expect(late.desc).toMatch(/Lugdunum/);
  });

  it('pirates on a sea road make it uneasy and cost a venture along it 8%', () => {
    const s = game('gracchi');
    const calm = ventureOdds(s, 'grain_sicily');
    expect(piratesOn(s, 'grain_sicily')).toBeUndefined();
    s.world.wars = [war('Cilician pirates')];
    expect(piratesOn(s, 'grain_sicily')).toBe('Cilician pirates');
    expect(ventureOdds(s, 'grain_sicily')).toBeCloseTo(calm - PIRATE_ODDS, 5);
    expect(routeNote(s, 'grain_sicily')).toBe('the Cilician pirates are out: −8%');
    const v = roadView(s, road('sicily'));
    expect(v.state).toBe('uneasy');
    expect(v.why).toMatch(/^the Cilician pirates are out/);
    // not on the tin road, out in the Ocean, nor on the amber road by land
    expect(piratesOn(s, 'tin_britain')).toBeUndefined();
    expect(piratesOn(s, 'amber')).toBeUndefined();
    expect(roadOfVenture('amber')?.sea).toBe(false);
  });

  it('the road helpers: a smooth line through the points, and a point a fraction along it', () => {
    const pts: [number, number][] = [[0, 0], [10, 0], [10, 10]];
    const d = smoothPath(pts);
    expect(d.startsWith('M0.0 0.0')).toBe(true);
    expect(d.endsWith('10.0 10.0')).toBe(true);
    expect(d.match(/C/g)?.length).toBe(2);
    expect(pointAlong(pts, 0)).toEqual([0, 0]);
    expect(pointAlong(pts, 0.5)).toEqual([10, 0]);
    expect(pointAlong(pts, 0.75)).toEqual([10, 5]);
    expect(pointAlong(pts, 1)).toEqual([10, 10]);
    expect(pointAlong(pts, 2)).toEqual([10, 10]);
  });
});
