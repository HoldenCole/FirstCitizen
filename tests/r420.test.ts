// R420: the house's map, finished. In the Your-house view the house's record wins over war names (F7), a peace with a
// people that has left the map stays in the record line, guest-friends' houses never sit on a city's name (F8),
// neighbouring provinces' names (Asia and Cilicia) stand clear of each other, the trade roads' names are written along
// or beside them, the World tab's strip carries the house's tie and its peace of the year, and Tarraconensis is
// governed from Tarraco after 27 BC (F10).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { foreignOf } from '../src/engine/foreignState';
import { provState } from '../src/engine/provstate';
import { CAPITALS, LATER_SEATS, REGIONS, capitalIn } from '../src/data/mapRegions';
import { POWER_DEFS } from '../src/data/powers';
import { PROVINCES, isRomanIn } from '../src/data/world';
import { alongBoxes, governedText, houseDeeds, houseLine, houseYear, mapLayout, overlaps, placeHouse, type Box, type MapFrame } from '../src/ui/map';
import type { GameState } from '../src/engine/types';

const game = (scenario: string, seed = 420): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Fabius', background: 'nobilis', seed, scenario } as never);
const FRAMES: MapFrame[] = ['known', 'east', 'mediterranean'];
type P = [number, number];
const inside = (p: P, poly: P[]): boolean => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
/** Give the house a full record in every Roman province of the year: two terms, works, battles won and lost. */
function recordEverywhere(s: GameState): void {
  for (const id of Object.keys(PROVINCES)) {
    if (!isRomanIn(PROVINCES[id], s.year)) continue;
    const p = provState(s, id);
    p.governed = [s.year - 12, s.year - 3];
    p.works = [{ type: 'road', name: 'Via Fabia', year: s.year - 3, by: s.playerId }, { type: 'aqueduct', name: 'Aqua Fabia', year: s.year - 3, by: s.playerId }];
    p.battles = [{ year: s.year - 3, won: true, enemy: 'the Thracians', at: 0.5 }, { year: s.year - 2, won: false, enemy: 'brigands', at: 0.4 }];
  }
}

describe('R420 F10: the seats of the provinces by year', () => {
  it('Tarraconensis is governed from Tarraco from 27 BC, Carthago Nova before; Africa from Carthage once Augustus had peopled its colony', () => {
    expect(capitalIn('hispania_citerior', -28)?.[0]).toBe('Carthago Nova');
    expect(capitalIn('hispania_citerior', -27)?.[0]).toBe('Tarraco');
    expect(capitalIn('hispania_citerior', 98)?.[0]).toBe('Tarraco');
    expect(capitalIn('africa', -100)?.[0]).toBe('Utica');
    expect(capitalIn('africa', -44)?.[0]).toBe('Utica');
    expect(capitalIn('africa', -29)?.[0]).toBe('Carthago');
    expect(capitalIn('africa', 180)?.[0]).toBe('Carthago');
    // the seats that did not move stay as they were, and the province maps keep their first seat
    expect(capitalIn('hispania_ulterior', 50)?.[0]).toBe('Corduba');
    expect(capitalIn('asia', 50)?.[0]).toBe('Ephesus');
    expect(capitalIn('gallia_transalpina', 50)?.[0]).toBe('Narbo');
    expect(CAPITALS.hispania_citerior[0]).toBe('Carthago Nova');
  });
  it('every later seat lies inside its province and comes after the first', () => {
    for (const [id, list] of Object.entries(LATER_SEATS)) {
      const r = REGIONS.find((q) => q.id === id)!;
      for (const [from, name, lon, lat] of list) {
        expect(inside([lon, lat], r.poly), `${id} ${name}`).toBe(true);
        expect(from, `${id} ${name}`).toBeGreaterThan(PROVINCES[id].from);
      }
    }
  });
  it('the hover and the "you are here" pin use the seat of the year', () => {
    const s = game('trajan');
    s.player.command = { province: 'hispania_citerior' } as never;
    const L = mapLayout(s, 'known', 'wars');
    expect(L.here.prov).toBe('hispania_citerior');
    expect(L.here.at).toEqual([1.25, 41.12]);
  });
});

describe('R420 F7: the house wins in the Your-house view', () => {
  it('a governed province keeps "governed …" over a war and over your command, which drops to a second line', () => {
    const s = game('gracchi');
    s.year = -115;
    provState(s, 'asia').governed = [-127, -117];
    s.world.wars.push({ id: 'w420', name: "Aristonicus' rebels", province: 'asia', enemyStrength: 40, startedYear: -116, progress: 0, severity: 2 });
    provState(s, 'macedonia').governed = [-116];
    s.player.command = { province: 'macedonia' } as never;
    const regard = mapLayout(s, 'known', 'regard');
    const asia = regard.provLabels.find((l) => l?.r.id === 'asia')!;
    expect(asia.sub).toBe('governed 127 and 117 BC');
    expect(asia.gov).toBe(true);
    const mac = regard.provLabels.find((l) => l?.r.id === 'macedonia')!;
    expect(mac.sub).toBe('governed 116 BC');
    expect(mac.sub2).toBe('your command');
    // in the Wars view the war and the command keep their lines as before
    const wars = mapLayout(s, 'known', 'wars');
    expect(wars.provLabels.find((l) => l?.r.id === 'asia')!.sub).toBe("⚔ Aristonicus' rebels");
    expect(wars.provLabels.find((l) => l?.r.id === 'macedonia')!.sub).toBe('your command');
  });
  it('the wars between other peoples step back in the Your-house view', () => {
    const s = game('social');
    s.foreignWars = [{ id: 'fw420', by: 'pontus', on: 'bithynia', started: s.year, why: 'x' } as never];
    expect(mapLayout(s, 'known', 'wars').warArcs.some((a) => a.key === 'f:fw420')).toBe(true);
    expect(mapLayout(s, 'known', 'regard').warArcs.length).toBe(0);
  });
  it('the record line is short past three terms', () => {
    expect(governedText([-117])).toBe('governed 117 BC');
    expect(governedText([-117, -127])).toBe('governed 127 and 117 BC');
    expect(governedText([-120, -112, -106, -98])).toBe('governed 4 times, last 98 BC');
  });
  it('the record line keeps a peace with a people that has left the map', () => {
    const s = game('gracchi');
    s.year = -120;
    s.sflags.peace_pergamon = `-133|easy|${s.playerId}`; // the Attalids' kingdom ends in 133 BC
    s.sflags.peace_numidia = `-125|hard|${s.playerId}`;
    const line = houseLine(s);
    expect(line).toContain('your peace with the Pergamenes, 133 BC, a people no longer');
    expect(line).toContain('your hard peace with the Numidians, 125 BC');
    expect(line).not.toContain('the Numidians, 125 BC, a people no longer');
    expect(line).toMatch(/\. The colour is each province's regard for your house/);
  });
});

describe('R420: the hover of the house\'s deeds', () => {
  it('a province tells what the house did there, a people what it did with them', () => {
    const s = game('gracchi');
    s.year = -115;
    const a = provState(s, 'asia');
    a.governed = [-117];
    a.patron = true;
    a.battles = [{ year: -118, won: true, enemy: 'the Pergamenes', at: 0.5 }, { year: -117, won: false, enemy: 'Cilician pirates', at: 0.4 }];
    a.works = [{ type: 'road', name: 'Via Fabia', year: -117, by: s.playerId }];
    s.sflags.peace_pergamon = `-133|easy|${s.playerId}`;
    const asia = houseDeeds(s, 'asia');
    expect(asia).toContain('governed it in 117 BC');
    expect(asia).toContain('won a battle here (the Pergamenes, 118 BC)');
    expect(asia).toContain('lost a battle here (Cilician pirates, 117 BC)');
    expect(asia).toContain('built Via Fabia');
    expect(asia).toContain('is its patron');
    // the peace with the land's old holder, a people no longer, is told over its land
    expect(asia.some((d) => d.startsWith('made peace with the Pergamenes in 133 BC') && d.endsWith('a people no longer'))).toBe(true);
    s.sflags.peace_numidia = `-116|hard|${s.playerId}`;
    foreignOf(s, 'numidia').friend = 'Bomilcar';
    const num = houseDeeds(s, 'numidia');
    expect(num).toContain('made peace with the Numidians in 116 BC (hard terms, your own)');
    expect(num.some((d) => d.startsWith('has a guest-friend there, Bomilcar of '))).toBe(true);
    expect(houseDeeds(s, 'pergamon').some((d) => d.includes('a people no longer'))).toBe(true);
    expect(houseDeeds(s, 'cilicia')).toEqual([]);
  });
});

describe('R420 F8 and the names: nothing written over anything else', () => {
  it('a guest-friend\'s house never sits on a city\'s name (Numantia 51 BC, Artaxata and Harmozica AD 250), in every frame', () => {
    const b = game('catiline');
    b.year = -51;
    foreignOf(b, 'iberians').friend = 'Retogenes';
    foreignOf(b, 'armenia').friend = 'Artavasdes';
    const c = game('decius');
    foreignOf(c, 'armenia').friend = 'Vahan';
    foreignOf(c, 'caucasus').friend = 'Pharasmanes';
    let houses = 0;
    for (const s of [b, c]) for (const frame of FRAMES) for (const view of ['wars', 'regard', 'trade'] as const) {
      const L = mapLayout(s, frame, view);
      const names: Box[] = [...L.capNames.flatMap((n) => (n ? [n.b] : [])), ...L.provLabels.flatMap((l) => (l ? [l.block] : []))];
      for (const f of L.friends) {
        houses++;
        for (const n of names) expect(overlaps(f.house, n), `${s.year} ${frame} ${view}: ${f.who}`).toBe(false);
      }
    }
    expect(houses).toBeGreaterThan(8);
  });
  it('placeHouse steps away from the name and keeps out of the way of every name already written', () => {
    const frame: Box = [0, 0, 400, 400];
    // the court's name written to the right of its dot: the house goes to the left
    const name: Box = [208, 190, 260, 205];
    const [x] = placeHouse(200, 200, 1.8, 5.2, 'start', false, [name], frame);
    expect(x).toBeLessThan(200);
    // boxed in on the left and above as well: it still finds the free side, below the dot
    const taken: Box[] = [name, [150, 170, 190, 230], [170, 150, 230, 194]];
    const [hx, hy] = placeHouse(200, 200, 1.8, 5.2, 'start', false, taken, frame);
    const house: Box = [hx - 8.1, hy - 14.4, hx + 8.1, hy];
    for (const t of taken) expect(overlaps(house, t)).toBe(false);
    expect(hy).toBeGreaterThan(200);
    // the court's name above its dot and a province's name just below it (Numantia in 51 BC): over the name
    const over: Box = [117, 170, 200, 187];
    const [ox, oy] = placeHouse(158.5, 192.5, 1.8, 5.2, 'above', false, [over, [64, 195, 225, 210], [153, 187, 164, 198]], frame, over);
    expect(oy).toBeLessThanOrEqual(170);
    expect(Math.abs(ox - 158.5)).toBeLessThan(1);
  });
  it('Asia and Cilicia, and every other pair of provinces, stand clear of each other in the known world, with the house\'s full record', () => {
    let pairs = 0;
    for (const [scenario, years] of [['social', [-91, -75, -61]], ['catiline', [-63, -51, -27]], ['trajan', [98, 117, 150]], ['decius', [250, 300]]] as const) {
      for (const y of years) {
        const s = game(scenario);
        s.year = y;
        recordEverywhere(s);
        const L = mapLayout(s, 'known', 'regard');
        const ls = L.provLabels.filter((l): l is NonNullable<typeof l> => !!l);
        expect(ls.some((l) => l.r.id === 'asia') && ls.some((l) => l.r.id === 'cilicia'), `${y}`).toBe(true);
        for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) {
          pairs++;
          expect(overlaps(ls[i].block, ls[j].block), `${y}: ${ls[i].r.id} / ${ls[j].r.id}`).toBe(false);
        }
      }
    }
    expect(pairs).toBeGreaterThan(300);
  });
  it('in the East and the Mediterranean the provinces of the East stand clear of each other too', () => {
    for (const frame of ['east', 'mediterranean'] as const) for (const y of [-61, 117]) {
      const s = game(y < 0 ? 'social' : 'trajan');
      s.year = y;
      recordEverywhere(s);
      const ls = mapLayout(s, frame, 'regard').provLabels.filter((l): l is NonNullable<typeof l> => !!l && ['asia', 'cilicia', 'syria', 'aegyptus', 'macedonia'].includes(l.r.id));
      for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) expect(overlaps(ls[i].block, ls[j].block), `${frame} ${y}: ${ls[i].r.id} / ${ls[j].r.id}`).toBe(false);
    }
  });
});

describe('R420: the trade roads read', () => {
  it('every road whose name-point lies in the frame has its name, along it or beside it, at a readable size', () => {
    const s = game('trajan');
    s.month = 5; // the sailing season
    for (const frame of FRAMES) {
      const L = mapLayout(s, frame, 'trade');
      expect(L.roads.length).toBeGreaterThan(5);
      expect(L.LS.road).toBeGreaterThanOrEqual(frame === 'east' ? 9 : frame === 'known' ? 19 : 13.5);
      const inFrame = L.roads.filter((r) => r.lx > L.box.x + 10 && r.lx < L.box.x + L.box.w - 10 && r.ly > L.box.y + 10 && r.ly < L.box.y + L.box.h - 10);
      for (const r of inFrame) expect(!!(r.named || r.beside), `${frame}: ${r.label}`).toBe(true);
      expect(inFrame.length, frame).toBeGreaterThan(0);
    }
    // broad enough to see: at least 3 px on a map 800 px wide
    expect(mapLayout(s, 'known', 'trade').roadW * (800 / 1370)).toBeGreaterThanOrEqual(3);
  });
  it('a road\'s name written along it covers no province\'s name, no capital\'s name, no other road\'s name and not the cartouche', () => {
    let along = 0;
    for (const [scenario, y] of [['trajan', 104], ['social', -61], ['decius', 250]] as const) {
      const s = game(scenario);
      s.year = y;
      s.month = 5;
      recordEverywhere(s);
      for (const frame of FRAMES) {
        const L = mapLayout(s, frame, 'trade');
        const names: Box[] = [...L.provLabels.flatMap((l) => (l ? [l.block] : [])), ...L.capNames.flatMap((n) => (n ? [n.b] : []))];
        // nor the cartouche with the year, in the known world and the East
        if (frame !== 'mediterranean') names.push([L.box.x + 30 * L.z, L.box.y + L.box.h - 100 * L.z, L.box.x + 292 * L.z, L.box.y + L.box.h - 30 * L.z]);
        // nor the "you are here" pin
        names.push([L.px - 7.5 * L.z, L.py - 23 * L.z, L.px + 7.5 * L.z, L.py + L.z]);
        const seen: Box[] = [];
        for (const r of L.roads.filter((q) => q.along)) {
          along++;
          expect(r.named, r.label).toBe(true);
          const bs = alongBoxes(r.labelD ? [...r.pts].reverse() : r.pts, r.off, r.label, L.LS.road, r.rise);
          expect(bs, `${y} ${frame}: ${r.label}`).not.toBeNull();
          for (const b of bs!) {
            expect(b[0] >= L.box.x && b[2] <= L.box.x + L.box.w && b[1] >= L.box.y && b[3] <= L.box.y + L.box.h, `${y} ${frame}: ${r.label} in the frame`).toBe(true);
            for (const q of [...names, ...seen]) expect(overlaps(b, q), `${y} ${frame}: ${r.label}`).toBe(false);
            // and it runs across no other road: no point of another road's course lies under it
            for (const o of L.roads) {
              if (o === r) continue;
              for (let i = 1; i < o.pts.length; i++) for (let k = 0; k <= 20; k++) {
                const x = o.pts[i - 1][0] + ((o.pts[i][0] - o.pts[i - 1][0]) * k) / 20, yy = o.pts[i - 1][1] + ((o.pts[i][1] - o.pts[i - 1][1]) * k) / 20;
                expect(x > b[0] && x < b[2] && yy > b[1] && yy < b[3], `${y} ${frame}: ${r.label} across ${o.label}`).toBe(false);
              }
            }
          }
          seen.push(...bs!);
        }
      }
    }
    expect(along).toBeGreaterThan(15);
  });
  it('alongBoxes follows the line on its upper side, and declines a name longer than the line', () => {
    const level = alongBoxes([[0, 100], [400, 100]], 0.5, 'The wine road', 20, 6)!;
    expect(level.length).toBeGreaterThan(5);
    for (const b of level) expect(b[3]).toBeLessThan(100);
    expect(Math.min(...level.map((b) => b[0]))).toBeGreaterThan(100);
    // a line running down the page: the letters stand to its right, their tops turned away from it
    const down = alongBoxes([[100, 0], [100, 400]], 0.5, 'The wine road', 20, 6)!;
    for (const b of down) expect(b[0]).toBeGreaterThan(100);
    expect(alongBoxes([[0, 0], [60, 0]], 0.5, 'The wine road to Gaul', 20, 6)).toBeNull();
  });
});

describe('R420: the World tab\'s strip carries the house', () => {
  it('the old tie while it holds, and a peace made this year', () => {
    const s = game('catiline', 4201);
    const list = Object.values(POWER_DEFS).filter((d) => d.from <= s.year && (d.to === undefined || s.year <= d.to));
    const tie = s.sflags.tieAbroad;
    expect(tie).toBeTruthy();
    const mine = houseYear(s, list);
    expect(mine.length).toBeGreaterThan(0);
    expect(mine[0].text).toMatch(/^The old tie: /);
    // the chronicle's first line of the tie is the one the strip leaves out for it
    const story = s.log.find((l) => mine[0].story?.(l));
    if (foreignOf(s, mine[0].def.id).friend) expect(story).toBeTruthy();
    // a peace of this year joins it; an old one does not
    s.sflags.peace_numidia = `${s.year}|easy|${s.playerId}`;
    s.sflags.peace_gauls = `${s.year - 3}|hard|${s.playerId}`;
    const now = houseYear(s, list);
    expect(now.some((h) => h.text === 'Peace with the Numidians, 63 BC: easy terms, and they keep what is theirs (you made it)')).toBe(true);
    expect(now.some((h) => h.def.id === 'gauls')).toBe(false);
    // a tie whose court has turned its back and has no friend left is not in force
    const f = foreignOf(s, mine[0].def.id);
    delete f.friend;
    f.you = -10;
    expect(houseYear(s, list).some((h) => h.text.startsWith('The old tie'))).toBe(false);
  });
});
