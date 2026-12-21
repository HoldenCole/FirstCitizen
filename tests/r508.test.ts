// Round 508: two kingdoms under the Caucasus. The power `caucasus` is Iberia alone (the id is kept so old saves load),
// with only the Iberian kings; Albania, east of it down to the Caspian Sea, is a power of its own (data/powersEast.ts
// albania) with its kings Oroeses and Zober, its own region on the World map, its own first meeting with Rome (the
// Saturnalia of 66 BC), the envoys in Pompey's camp, and dated lines for the Abas, Zober and the envoys to Augustus.
// A save made before Albania existed has no record for it: the engine makes one the first time it is needed.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { SAVE_VERSION, createNewGame, endMonth, migrate } from '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { DUCES } from '../src/engine/comitatusDuces';
import { comitatusMonthly } from '../src/engine/comitatus';
import { exterus } from '../src/engine/exteri';
import { firstContactMonthly } from '../src/engine/firstContact';
import { foreignMonthly, newsKind, newsText } from '../src/engine/foreign';
import { foreignOf, foreignView } from '../src/engine/foreignState';
import { GODS } from '../src/engine/deusHospitis';
import { player } from '../src/engine/util';
import { EAST_POWERS } from '../src/data/powersEast';
import { POWER_DEFS, footingIn, powerExists, rulerIn } from '../src/data/powers';
import { POWERS, POWER_HOME, REGIONS, SEAS, type MapRegion } from '../src/data/mapRegions';
import { LAND_PATH } from '../src/data/mapPath';
import { FIRST_CONTACT, contactMonth, knownToRome, metRome } from '../src/data/firstContact';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { ITINERA } from '../src/data/itinera';
import { COURT_WAYS } from '../src/data/courtWays';
import type { GameState } from '../src/engine/types';

type P = [number, number];
const game = (sc: string, seed = 7) => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc } as never);
const IB = POWER_DEFS.caucasus, AL = POWER_DEFS.albania;
const news = (id: string) => FOREIGN_NEWS.find((n) => n.id === id)!;

describe('R508: Iberia and Albania, two kingdoms', () => {
  it('Iberia keeps only its own kings, and Albania has Oroeses and Zober in their years', () => {
    expect([IB.name, IB.people, IB.capital.name]).toEqual(['Iberia', 'the Iberians of the Caucasus', 'Harmozica']);
    expect([AL.name, AL.people, AL.capital.name, AL.kind, AL.title]).toEqual(['Albania', 'the Albanians', 'Cabalaca', 'kingdom', 'king']);
    expect(EAST_POWERS.albania).toBe(AL);
    expect(IB.rulers.map((r) => r.name)).toEqual(['Artoces', 'Pharnabazus', 'Pharasmanes I', 'Mithridates', 'Pharasmanes II', 'Mirian', 'Sauromaces']);
    expect(AL.rulers.map((r) => r.name)).toEqual(['Oroeses', 'Zober']);
    const ib = (y: number) => rulerIn(IB, y)?.name, al = (y: number) => rulerIn(AL, y)?.name;
    // 66 BC: the Saturnalia attack was Oroeses'; Iberia has no named king till Artoces in the spring of 65
    expect([al(-66), ib(-66)]).toEqual(['Oroeses', undefined]);
    expect([al(-65), ib(-65)]).toEqual(['Oroeses', 'Artoces']);
    expect([al(-36), ib(-36)]).toEqual(['Zober', 'Pharnabazus']);
    expect([al(35), ib(35)]).toEqual([undefined, 'Pharasmanes I']);
    expect([al(120), ib(120)]).toEqual([undefined, 'Pharasmanes II']);
    expect([al(330), ib(330)]).toEqual([undefined, 'Mirian']);
    // no note or line of either speaks of the two as one, and no Albanian king is left in Iberia's
    for (const d of [IB, AL]) {
      const said = [d.name, d.people, d.gods, d.army, d.sketch, ...d.goods, ...d.rulers.map((r) => r.note ?? ''), ...(d.lore ?? []).map((l) => l.text)].join(' ');
      expect(said, d.id).not.toMatch(/Iberia and Albania|Albania and Iberia|both (their )?kings|two kingdoms/i);
    }
    expect(IB.rulers.map((r) => r.note).join(' ')).not.toMatch(/Oroeses|Zober/);
    // both stand through the game's years; Rome's footing follows the sources
    for (const y of [-218, -66, 14, 135, 252, 359, 400]) expect(powerExists(AL, y), String(y)).toBe(true);
    expect([-67, -66, -65, -64, -36, -35, 114, 252, 359, 364].map((y) => footingIn(AL, y)))
      .toEqual(['neutral', 'war', 'war', 'friend', 'war', 'friend', 'client', 'wary', 'war', 'wary']);
    expect([-66, -65, -64].map((y) => footingIn(IB, y))).toEqual(['neutral', 'war', 'client']);
  });

  it('each kingdom has its own region on the map: simple rings that do not overlap each other or any region, and leave the Caspian alone', () => {
    const region = (id: string): MapRegion => REGIONS.find((r) => r.id === id)!;
    const ib = region('caucasus'), al = region('albania');
    expect([ib.name, al.name]).toEqual(['Iberia', 'Albania']);
    expect(ib.held).toEqual([['caucasus']]);
    expect(al.held).toEqual([['albania']]);
    expect([POWER_HOME.caucasus, POWER_HOME.albania]).toEqual(['caucasus', 'albania']);
    expect(POWERS.albania?.[0]).toBe('Albania');
    expect(POWERS.albania[1]).not.toBe(POWERS.caucasus[1]);
    const inside = (p: P, poly: P[]): boolean => {
      let c = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    const crosses = (a: P, b: P, c: P, d: P): boolean => {
      const o = (p: P, q: P, r: P) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
      return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
    };
    for (const r of [ib, al]) {
      const Q = r.poly;
      for (let i = 0; i < Q.length; i++) for (let j = i + 2; j < Q.length; j++) {
        if (i === 0 && j === Q.length - 1) continue;
        expect(crosses(Q[i], Q[(i + 1) % Q.length], Q[j], Q[(j + 1) % Q.length]), `${r.id}: edge ${i} crosses edge ${j}`).toBe(false);
      }
      expect(inside(r.label!, Q), `${r.id} label`).toBe(true);
    }
    // each capital in its own land and not the other's
    const seat = (id: string): P => [POWER_DEFS[id].capital.lon, POWER_DEFS[id].capital.lat];
    expect([inside(seat('caucasus'), ib.poly), inside(seat('caucasus'), al.poly)]).toEqual([true, false]);
    expect([inside(seat('albania'), al.poly), inside(seat('albania'), ib.poly)]).toEqual([true, false]);
    // they meet on a shared border, and no edge of one crosses an edge of the other
    for (const v of [[46.5, 41.9], [45.2, 41.2]] as P[]) for (const r of [ib, al]) expect(r.poly.some((q) => q[0] === v[0] && q[1] === v[1]), `${r.id} ${v}`).toBe(true);
    for (let i = 0; i < ib.poly.length; i++) for (let j = 0; j < al.poly.length; j++) {
      expect(crosses(ib.poly[i], ib.poly[(i + 1) % ib.poly.length], al.poly[j], al.poly[(j + 1) % al.poly.length]), `Iberia ${i} × Albania ${j}`).toBe(false);
    }
    // the Caspian is a hole in the map's land (data/mapPath.ts): the smallest ring of LAND_PATH around its label
    const rings: P[][] = [];
    {
      const toks = LAND_PATH.match(/[MmLlHhVvZz]|-?\d*\.?\d+(?:e-?\d+)?/g)!;
      let cmd = '', x = 0, y = 0, start: P = [0, 0], ring: P[] = [];
      const unproject = (px: number, py: number): P => [px / (0.788010753606722 * 23.500337316158866) - 11, 50 - py / 23.500337316158866];
      for (let i = 0; i < toks.length;) {
        const t = toks[i];
        if (/[A-Za-z]/.test(t)) {
          cmd = t; i++;
          if (cmd === 'Z' || cmd === 'z') { if (ring.length) rings.push(ring.map(([a, b]) => unproject(a, b))); ring = []; [x, y] = start; }
          continue;
        }
        if (cmd === 'M' || cmd === 'm') {
          const a = Number(toks[i]), b = Number(toks[i + 1]); i += 2;
          [x, y] = cmd === 'M' ? [a, b] : [x + a, y + b];
          if (ring.length) rings.push(ring.map(([p, q]) => unproject(p, q)));
          ring = [[x, y]]; start = [x, y]; cmd = cmd === 'M' ? 'L' : 'l';
        } else if (cmd === 'L' || cmd === 'l') {
          const a = Number(toks[i]), b = Number(toks[i + 1]); i += 2;
          [x, y] = cmd === 'L' ? [a, b] : [x + a, y + b];
          ring.push([x, y]);
        } else if (cmd === 'H' || cmd === 'h') { const a = Number(toks[i++]); x = cmd === 'H' ? a : x + a; ring.push([x, y]); }
        else if (cmd === 'V' || cmd === 'v') { const a = Number(toks[i++]); y = cmd === 'V' ? a : y + a; ring.push([x, y]); }
        else i++;
      }
      if (ring.length) rings.push(ring.map(([p, q]) => unproject(p, q)));
    }
    const label = SEAS.find((x) => x.name === 'Mare Caspium')!.at as P;
    const area = (r: P[]) => Math.abs(r.reduce((t, p, k) => { const q = r[(k + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
    const caspian = rings.filter((r) => inside(label, r)).sort((a, b) => area(a) - area(b))[0];
    expect(caspian.length).toBeGreaterThan(100);
    expect(inside(label, ib.poly) || inside(label, al.poly)).toBe(false);
    // how far a point lies from the Caspian's shore, in degrees (east-west scaled by the latitude)
    const shore = (p: P): number => {
      let best = Infinity;
      for (let k = 0; k < caspian.length; k++) {
        const a = caspian[k], b = caspian[(k + 1) % caspian.length];
        const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
        const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
        best = Math.min(best, Math.hypot((p[0] - a[0] - t * dx) * Math.cos((p[1] * Math.PI) / 180), p[1] - a[1] - t * dy));
      }
      return best;
    };
    // sea points off the Albanian shore, from Derbent's coast past the Apsheron headland
    for (const p of [[48.5, 42.3], [49.0, 41.6], [49.6, 41.5], [49.5, 40.95], [50.1, 40.62], [50.6, 41.2], [50.0, 40.2], [51.0, 40.0]] as P[]) {
      expect(inside(p, caspian), `${p} is sea`).toBe(true);
      expect(inside(p, al.poly) || inside(p, ib.poly), `${p} lies in neither kingdom`).toBe(false);
    }
    // a fine grid over both kingdoms: no point in both, none in any other region, and none out at sea beyond the
    // width of the coast's own line
    const others = REGIONS.filter((r) => r.id !== 'caucasus' && r.id !== 'albania');
    const counts: Record<string, number> = { caucasus: 0, albania: 0 };
    for (let lon = 39.5; lon <= 50.6; lon += 0.05) for (let lat = 39.4; lat <= 43.8; lat += 0.05) {
      const p: P = [lon + 0.00731, lat + 0.00419];
      const inIb = inside(p, ib.poly), inAl = inside(p, al.poly);
      if (!inIb && !inAl) continue;
      expect(inIb && inAl, `${p} in both kingdoms`).toBe(false);
      const id = inIb ? 'caucasus' : 'albania';
      counts[id]++;
      for (const o of others) expect(inside(p, o.poly), `${p} in ${id} and ${o.id}`).toBe(false);
      if (inside(p, caspian)) expect(shore(p), `${p} of ${id} out in the Caspian`).toBeLessThan(0.02);
    }
    expect(counts.caucasus).toBeGreaterThan(1000);
    expect(counts.albania).toBeGreaterThan(600);
  });

  it('Rome first meets the Albanians in the Saturnalia of 66 BC and the Iberians in the spring of 65 BC, each told once', () => {
    const al = FIRST_CONTACT.albania, ib = FIRST_CONTACT.caucasus;
    expect([al.year, contactMonth('albania')]).toEqual([-66, 11]);
    expect([ib.year, contactMonth('caucasus')]).toEqual([-65, 3]);
    expect(al.after).toEqual({ war: 'lucullus', chapter: 'lycus' });
    expect(ib.after).toEqual({ war: 'lucullus', chapter: 'lycus' });
    expect(al.how).toMatch(/Saturnalia/);
    expect(al.how).toMatch(/Oroeses, king of the Albanians/);
    expect(ib.how).toMatch(/Artoces, king of the Iberians of the Caucasus/);
    expect(ib.how).not.toMatch(/Oroeses|Saturnalia|Albani/);
    expect(al.source).toMatch(/Dio 36\.54/);
    // Rome knows neither before its month
    const s = game('social');
    s.log = [];
    const at = (y: number, m: number) => { s.year = y; s.month = m; };
    at(-66, 10);
    expect([metRome(s, 'albania'), knownToRome(s, 'albania'), metRome(s, 'caucasus')]).toEqual([false, false, false]);
    at(-66, 11);
    expect([metRome(s, 'albania'), metRome(s, 'caucasus')]).toEqual([true, false]);
    at(-65, 2);
    expect(metRome(s, 'caucasus')).toBe(false);
    at(-65, 3);
    expect(metRome(s, 'caucasus')).toBe(true);
    // the two lines in a game where the great war never began: each once, in its month, Albania's first
    const told = (id: string) => s.log.filter((l) => l.text === FIRST_CONTACT[id].how);
    for (const y of [-67, -66, -65, -64]) for (let m = 0; m < 12; m++) { at(y, m); firstContactMonthly(s); }
    expect(told('albania').map((l) => [l.year, l.month, l.kind])).toEqual([[-66, 11, 'world']]);
    expect(told('caucasus').map((l) => [l.year, l.month, l.kind])).toEqual([[-65, 3, 'world']]);
    expect([s.flags.fc_albania, s.flags.fc_caucasus]).toEqual([-66, -65]);
  });

  it('in Pompey\'s camp three days from the Caspian the envoys are the Albanian court\'s, and the scene needs both kingdoms', () => {
    const s = onPompeysRoad();
    const ev = EVENTS.comes_caucasus;
    expect(ev.valid!(s, {})).toBe(true);
    expect(ev.text(s, {})).toMatch(/The Iberians of the mountains fought and were broken\. Then the Albanians came against him at the river Abas/);
    const i = ev.options.findIndex((o) => /Albanian envoys/.test(o.label));
    const o = ev.options[i];
    expect(o.blocked?.(s, {}) ?? null).toBeNull();
    const R = DUCES.cuTreatRegard;
    expect(o.hint!(s, {})).toMatch(new RegExp(`^The Albanian court's regard for you \\+${R} \\(0 → ${R}\\)`));
    const ibBefore = JSON.stringify(s.foreign?.caucasus ?? null);
    const r = o.effect(s, {});
    expect(r).toContain(`The Albanian court's regard for you +${R} (0 → ${R})`);
    expect(s.foreign!.albania.you).toBe(R);
    expect(JSON.stringify(s.foreign?.caucasus ?? null)).toBe(ibBefore); // Iberia's court is not touched
    const king = exterus(s, 'albania', 'Oroeses')!;
    expect(king.role).toBe('king');
    expect(king.notes.some((n) => /battle by the Abas in 65 BC/.test(n.t))).toBe(true);
    expect(exterus(s, 'caucasus', 'Oroeses')).toBeUndefined();
    // with either kingdom gone the scene does not stand
    for (const id of ['albania', 'caucasus']) {
      const t = onPompeysRoad();
      foreignOf(t, id).gone = true;
      expect(ev.valid!(t, {}), id).toBe(false);
    }
  });

  it('for the man on Pompey\'s road the battle by the Abas is that scene; Rome hears it as war news, once', () => {
    const abas = news('albania_abas');
    expect(abas).toMatchObject({ year: -65, month: 8, power: 'albania', kind: 'war', party: 'rome', after: { war: 'lucullus', chapter: 'lycus' } });
    expect(abas.text).toMatch(/Albanians[^.]*river Abas\. Cosis, their king's brother/);
    expect(abas.text).not.toMatch(/\bagain\b/);
    const stop = ITINERA.find((l) => l.id === 'it_pompeius')!.stops.find((x) => x.id === 'comes_caucasus')!;
    expect([stop.year, stop.month, stop.news]).toEqual([-65, 6, 'albania_abas']);
    expect(ITINERA.find((l) => l.id === 'it_pompeius')!.powers).toEqual(['armenia', 'caucasus', 'albania']);
    // the man who was there: the scene comes in July, and the line is his already
    const s = onPompeysRoad();
    s.flags.comes_lucullus = -66; s.flags.comes_tiara = -66;
    comitatusMonthly(s);
    expect(s.pending.map((e) => e.eventId)).toContain('comes_caucasus');
    expect(s.flags.fn_albania_abas).toBe(-65);
    const heard = (t: GameState) => t.log.filter((l) => l.text === abas.text);
    s.pending = []; s.log = []; s.flags.foreignYear = -65;
    for (const m of [7, 8, 9]) { s.month = m; foreignMonthly(s); }
    expect(heard(s)).toEqual([]);
    // a man at home hears it in September, filed as Rome's own war
    const c = game('social');
    c.year = -65; c.flags.foreignYear = -65; c.log = []; c.world.wars = [];
    for (let m = 0; m < 12; m++) { c.month = m; foreignMonthly(c); c.pending = []; }
    expect(heard(c).map((l) => [l.month, l.kind])).toEqual([[8, 'war']]);
    expect(newsKind(c, abas)).toBe('war');
  });

  it('the dated lines of 36 and 20 BC: Zober beaten with the Iberian king beside Canidius, and the envoys to Augustus', () => {
    const z = news('zober'), e = news('albania_augustus');
    expect(z).toMatchObject({ year: -36, power: 'albania', kind: 'war', party: 'rome', also: ['caucasus'], needs: 'antony' });
    expect(z.text).toMatch(/Canidius has beaten King Pharnabazus of the Iberians of the Caucasus[^.]*Albania[^.]*Zober/);
    // Res Gestae 31 gives no year: the game's year lies in Augustus' reign, while he was in the East
    expect(e.year).toBeGreaterThanOrEqual(-27);
    expect(e.year).toBeLessThanOrEqual(14);
    expect(e).toMatchObject({ power: 'albania', kind: 'politics', also: ['caucasus'], notPrinceps: true });
    expect(e.text).toMatch(/king of the Albanians[^.]*Caesar[^.]*king of the Iberians/);
    const s = game('catiline');
    for (const n of [z, e]) {
      s.year = n.year; s.month = n.month ?? 0;
      expect(knownToRome(s, 'albania') && knownToRome(s, 'caucasus'), n.id).toBe(true);
      expect(newsText(s, n), n.id).toBe(n.text);
    }
    expect(newsKind(s, z)).toBe('war');
    expect(newsKind(s, e)).toBe('world');
    // each line is of its power's footing: at war in 36 BC, a friend in 20 BC
    expect([footingIn(AL, -36), footingIn(AL, -20)]).toEqual(['war', 'friend']);
  });

  it('a save made before Albania stood runs a year, and Albania\'s record is made the first time it is needed', () => {
    expect(SAVE_VERSION).toBe(18);
    for (const sc of ['catiline', 'nero', 'decius']) {
      const g = game(sc);
      delete g.foreign!.albania;
      for (const k of Object.keys(g.flags)) if (/albania/.test(k)) delete g.flags[k];
      const s = migrate(JSON.parse(JSON.stringify(g)));
      expect(s.version, sc).toBe(18);
      expect(s.foreign!.albania, sc).toBeUndefined();
      // read without a record: it reads as its footing gives it, and nothing is written
      expect(foreignView(s, 'albania')!.attitude, sc).toBeDefined();
      expect(s.foreign!.albania, sc).toBeUndefined();
      const y0 = s.year, m0 = s.month;
      for (let m = 0; m < 13; m++) {
        s.pending = [];
        expect(() => endMonth(s), `${sc} month ${m}`).not.toThrow();
      }
      expect(s.year * 12 + s.month, sc).toBe(y0 * 12 + m0 + 13);
      expect(s.gameOver, sc).toBeFalsy();
      const f = s.foreign!.albania;
      expect(f, sc).toBeDefined();
      expect(f.gone, sc).toBeFalsy();
      expect(Number.isFinite(f.attitude) && Number.isFinite(f.might), sc).toBe(true);
      expect(JSON.stringify(s), sc).not.toMatch(/NaN|undefined/);
    }
  });

  it('the registries of the powers know Albania: map colour and home, first contact, the god a guest brings, the court\'s ways', () => {
    expect(POWERS.albania).toBeDefined();
    expect(POWER_HOME.albania).toBe('albania');
    expect(FIRST_CONTACT.albania).toBeDefined();
    // the Moon of the Albanians (Strabo 11.4.7) is Albania's now; Iberia has a god of its own
    expect(GODS.albania.map((g) => g.god)).toContain('the Moon');
    expect(GODS.caucasus.map((g) => g.god)).not.toContain('the Moon');
    expect(COURT_WAYS.albania?.length).toBeGreaterThan(0);
  });
});

/** On Pompey's road in July 65 BC, as the road leaves a young man of the house (engine/comitatus.ts setOut): Pompey alive
 *  and in power, no great war on the books, Iberia and Albania standing with their dated kings. */
function onPompeysRoad(): GameState {
  const s = game('social');
  s.year = -65; s.month = 6;
  s.world.wars = [];
  const pompey = Object.values(s.people).find((p) => p.hist === 'pompey' || p.hist === 'pompey_m')
    ?? Object.values(s.people).find((x) => x.alive && !x.hist && x.gender === 'm' && x.id !== s.playerId && x.familyId !== s.playerFamilyId && x.id !== s.princepsId)!;
  pompey.hist ??= 'pompey'; pompey.alive = true; pompey.exiled = false;
  if (pompey.familyId === s.playerFamilyId) pompey.familyId = Object.values(s.families).find((f) => !f.isPlayer)!.id;
  const pc = player(s);
  pc.birthYear = -85; pc.birthMonth = 0; pc.senator = false; pc.exiled = false; pc.alive = true; pc.health = 90;
  const p = s.player;
  p.command = undefined; p.post = undefined; p.staffPost = undefined; p.candidacy = undefined; p.trial = undefined; p.soldier = undefined;
  p.inRome = false; p.money = 50000;
  delete s.sflags.abroadMission;
  for (const k of ['armenia', 'caucasus', 'albania']) { const f = s.foreign?.[k]; if (f) { delete f.ruler; delete f.gone; } }
  s.sflags.cmIter = 'it_pompeius'; s.sflags.cmWho = s.playerId; s.sflags.cmCaesar = 'Pompey'; s.sflags.cmCaesarId = pompey.id;
  s.flags.cmFrom = s.stats.monthsPlayed; s.flags.cmYoung = 1;
  s.pending = []; s.log = [];
  return s;
}
