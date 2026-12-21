// Round 475: the wandering peoples. Whole peoples on the move (data/migrationes.ts) are drawn on the world map's Wars
// and Your-life views as dashed roads, leg by leg, as far as Rome had heard; and in the years when history has them
// asking for land, their envoys come to the governor in their path or to the House, and the allies who flee ahead of
// them come to the border (engine/migrantes.ts). Dated history never moves: only the player's standing, his province,
// his command and the people's regard for him.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import * as fx from '../src/engine/effects';
import { MIGRATIONES, MIG_BY_ID, MIG_MID } from '../src/data/migrationes';
import { HIST_WARS } from '../src/data/histwars';
import { POWER_DEFS } from '../src/data/powers';
import { knownToRome } from '../src/data/firstContact';
import { MIG, MIG_ASKS, MIG_DAYS, MIG_REFUGES, askSeat, legState, migrantesMonthly, roadSoFar, roadsNow } from '../src/engine/migrantes';
import { giveCommand } from '../src/engine/military';
import { joinStaff } from '../src/engine/provinces';
import { provState } from '../src/engine/provstate';
import { player } from '../src/engine/util';
import { mapLayout } from '../src/ui/map';
import type { Box } from '../src/ui/map';
import type { GameState, War } from '../src/engine/types';

type Ctx = Record<string, string | number>;
const game = (scenario = 'social', seed = 475): GameState =>
  createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario } as never);
const when = (s: GameState, year: number, month: number): GameState => { s.year = year; s.month = month; return s; };
/** a fresh world with nothing of the peoples beyond the frontier heard yet but by the calendar */
function unheard(s: GameState): GameState {
  for (const k of Object.keys(s.flags)) if (/^(fc|fn|amicitia)_/.test(k)) delete s.flags[k];
  for (const k of Object.keys(s.sflags)) if (/^(peace|fw|hw|hwc)_/.test(k)) delete s.sflags[k];
  s.world.wars = s.world.wars.filter((w) => !w.hist);
  return s;
}
const t = (y: number, m: number) => y * 12 + m;
/** the governor of a province in a given month, nothing else waiting */
function governor(year: number, month: number, prov: string, scenario = 'social'): GameState {
  const s = unheard(when(game(scenario), year, month));
  giveCommand(s, 'praetor', prov);
  s.pending = [];
  Object.assign(provState(s, prov), { unrest: 30, prosperity: 50 });
  return s;
}
/** a senator in his seat in Rome */
function senator(year: number, month: number): GameState {
  const s = unheard(when(game(), year, month));
  player(s).senator = true;
  s.player.inRome = true;
  s.player.command = undefined;
  s.player.staffPost = undefined;
  s.player.post = undefined;
  s.pending = [];
  return s;
}
const queued = (s: GameState, id: string) => s.pending.filter((p) => p.eventId === id);
const hist = (id: string, province: string): War => ({ id: `w_${id}`, name: id, province, enemyStrength: 70, startedYear: -111, progress: 0, severity: 3, hist: id });
/** the signed numbers a hint or a result states: "+12", "−3,000" */
const nums = (x: string): string[] => (x.match(/[+−]\d+(?:,\d{3})*/g) ?? []).sort();
const within = (part: string[], whole: string[]): boolean => { const left = [...whole]; return part.every((n) => { const i = left.indexOf(n); if (i < 0) return false; left.splice(i, 1); return true; }); };
const hintOf = (id: string, i: number, s: GameState, c: Ctx): string => String(EVENTS[id].options[i].hint?.(s, c) ?? '');
const run = (id: string, i: number, s: GameState, c: Ctx): string => String(EVENTS[id].options[i].effect(s, c));

describe('R475: the roads (data/migrationes.ts)', () => {
  it('every leg lies inside its wandering\'s span, in order, with a place, a plain sentence and a source kept out of it', () => {
    expect(MIGRATIONES.length).toBeGreaterThanOrEqual(10);
    expect(new Set(MIGRATIONES.map((w) => w.id)).size).toBe(MIGRATIONES.length);
    for (const w of MIGRATIONES) {
      expect(w.legs.length, w.id).toBeGreaterThan(0);
      expect(w.from, w.id).toBe(w.legs[0].year);
      expect(w.to, w.id).toBe(w.legs[w.legs.length - 1].year);
      if (w.power) expect(POWER_DEFS[w.power], w.id).toBeDefined();
      if (w.war) expect(HIST_WARS.some((d) => d.id === w.war), w.id).toBe(true);
      let prev = -Infinity;
      for (const l of w.legs) {
        expect(l.year, `${w.id} ${l.place}`).toBeGreaterThanOrEqual(w.from);
        expect(l.year, `${w.id} ${l.place}`).toBeLessThanOrEqual(w.to);
        expect(l.year, `${w.id} ${l.place}`).toBeGreaterThanOrEqual(prev);
        prev = l.year;
        if (l.month !== undefined) expect(l.month >= 0 && l.month <= 11).toBe(true);
        if (l.heard) expect(t(l.heard.year, l.heard.month ?? MIG_MID)).toBeGreaterThanOrEqual(t(l.year, l.month ?? MIG_MID));
        expect(l.place).toMatch(/\S/);
        expect(l.source).toMatch(/\S/);
        if (l.after) {
          expect(l.after.war, `${w.id} ${l.place}`).toBe(w.war);
          expect(HIST_WARS.find((d) => d.id === l.after!.war)?.chapters.some((ch) => ch.id === l.after!.chapter), `${w.id} ${l.place}`).toBe(true);
        }
        if (l.only) expect(l.after, `${w.id} ${l.place}`).toBeDefined();
        for (const x of [l.text, l.won, l.lost]) {
          if (x === undefined) continue;
          expect(x, `${w.id} ${l.place}`).toMatch(/^[A-Z].*\.$/);
          expect(x, `${w.id} ${l.place}`).not.toMatch(/\d+\.\d+|Livy|Periochae|Caesar,|Ammianus|Florus|Appian|Plutarch|Orosius|Josephus|Zosimus|Strabo|\bDio\b|undefined|NaN/);
          expect(x, `${w.id} ${l.place}`).not.toMatch(/\b(\w+) \1\b/i);
        }
      }
    }
  });

  it('no leg is shown before its own date, before Rome heard of it, or before Rome had met the people', () => {
    const s = unheard(game());
    for (const w of MIGRATIONES) {
      for (let y = w.from - 3; y <= w.to + 2; y++) {
        if (y === 0) continue;
        for (let m = 0; m < 12; m++) {
          when(s, y, m);
          for (const r of roadSoFar(s, w)) {
            const l = r.leg;
            expect(t(y, m), `${w.id} ${l.place} in ${y}/${m}`).toBeGreaterThanOrEqual(t(l.year, l.month ?? MIG_MID));
            if (l.heard) expect(t(y, m), `${w.id} ${l.place} in ${y}/${m}`).toBeGreaterThanOrEqual(t(l.heard.year, l.heard.month ?? MIG_MID));
            if (w.power) expect(knownToRome(s, w.power), `${w.id} in ${y}/${m}`).toBe(true);
          }
        }
      }
    }
  });

  it('Rome sees nothing of the Cimbri before Noreia, of the Bastarnae before the Dardani complain, of Ariovistus before 61 BC', () => {
    const s = unheard(game());
    for (let m = 0; m < 12; m++) expect(roadSoFar(when(s, -114, m), MIG_BY_ID.cimbri)).toEqual([]);
    expect(roadSoFar(when(s, -112, 0), MIG_BY_ID.cimbri).map((r) => r.leg.place)).toEqual(['Noreia']);
    expect(roadSoFar(when(s, -176, 11), MIG_BY_ID.bastarnae)).toEqual([]);
    expect(roadSoFar(when(s, -175, 3), MIG_BY_ID.bastarnae)).toHaveLength(3);
    expect(roadSoFar(when(s, -62, 11), MIG_BY_ID.suebi)).toEqual([]);
    expect(roadSoFar(when(s, -61, 5), MIG_BY_ID.suebi)).toHaveLength(2);
    expect(roadSoFar(when(s, 376, 6), MIG_BY_ID.tervingi)).toEqual([]);
    expect(roadSoFar(when(s, 376, 7), MIG_BY_ID.tervingi)).toHaveLength(2);
    expect(roadSoFar(when(s, 378, 11), MIG_BY_ID.tervingi).map((r) => r.leg.place)).toContain('Adrianople');
    // a road is drawn from its first year to the end of the year after its last
    expect(roadsNow(when(s, -100, 5)).map((r) => r.w.id)).toContain('cimbri');
    expect(roadsNow(when(s, -99, 0)).map((r) => r.w.id)).not.toContain('cimbri');
  });

  it('a leg a great war\'s chapter tells waits for it while the war burns, reads as it went, and ends the road if the war ends without it', () => {
    const s = unheard(when(game(), -113, 11));
    s.flags.fc_germans = -113;
    s.sflags.hw_cimbri = '-113';
    s.world.wars.push(hist('cimbri', 'gallia_transalpina'));
    expect(legState(s, MIG_BY_ID.cimbri, MIG_BY_ID.cimbri.legs[0])).toBe('wait');
    expect(roadSoFar(s, MIG_BY_ID.cimbri)).toEqual([]);
    s.sflags.hwc_cimbri_noreia = 'won';
    expect(roadSoFar(s, MIG_BY_ID.cimbri)[0].text).toBe(MIG_BY_ID.cimbri.legs[0].won);
    // the war over without Arausio: the road stops short of it
    s.world.wars = s.world.wars.filter((w) => w.hist !== 'cimbri');
    when(s, -104, 0);
    const places = roadSoFar(s, MIG_BY_ID.cimbri).map((r) => r.leg.place);
    expect(places).toContain('the Garonne');
    expect(places).not.toContain('Arausio');
    // the Helvetii beaten at Bibracte go home; if Rome lost there, they do not
    const g = unheard(when(game(), -58, 11));
    g.sflags.hw_gaul = '-59';
    g.sflags.hwc_gaul_helvetii = 'lost';
    const road = roadSoFar(g, MIG_BY_ID.helvetii);
    const bib = road.find((r) => r.leg.place === 'Bibracte');
    expect(bib?.text).toBe(bib?.leg.lost);
    expect(road.some((r) => r.leg.only === 'won')).toBe(false);
    g.sflags.hwc_gaul_helvetii = 'won';
    expect(roadSoFar(g, MIG_BY_ID.helvetii).some((r) => r.leg.only === 'won')).toBe(true);
  });
});

describe('R475: the roads on the map (ui/mapWander.tsx through mapLayout)', () => {
  const textBox = (x: number, y: number, text: string, size: number, a: 'start' | 'middle' | 'end', k: number): Box => {
    const w = text.length * size * k, x0 = a === 'start' ? x : a === 'end' ? x - w : x - w / 2;
    return [x0, y - size * 0.75, x0 + w, y + size * 0.2];
  };
  const overlaps = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

  it('the Wars view draws each road Rome knows of that year, with an arrowhead, a mark at the latest leg and its years clear of every name', () => {
    const s = unheard(when(game(), -58, 8));
    for (const frame of ['known', 'mediterranean', 'east'] as const) {
      const L = mapLayout(s, frame, 'wars');
      const ids = L.wanders.map((m) => m.id);
      expect(ids, frame).toEqual(roadsNow(s).map((r) => r.w.id));
      if (frame === 'east') continue; // Gaul lies outside the East
      expect(ids, frame).toEqual(expect.arrayContaining(['helvetii', 'suebi']));
      const hel = L.wanders.find((m) => m.id === 'helvetii')!;
      expect(hel.d).toMatch(/^M/);
      expect(hel.head).toMatch(/^M.*Z$/);
      expect(hel.dots).toHaveLength(3);
      expect(hel.last).toBe('the Helvetian plain, 58 BC');
      // the years written are the years of legs shown, the latest with the people's name where it fits
      expect(L.wanders.some((m) => m.words.length > 0), frame).toBe(true);
      for (const m of L.wanders) {
        const years = roadSoFar(s, MIG_BY_ID[m.id]).map((r) => r.leg.year < 0 ? `${-r.leg.year} BC` : `AD ${r.leg.year}`);
        for (const w of m.words) {
          expect(w.text, `${frame} ${m.id}`).toMatch(/^(?:[A-Z][a-z]+, )?(?:c\. )?(?:\d+ BC|AD \d+)$/);
          expect(years, `${frame} ${m.id}`).toContain(w.text.replace(/^.*, /, '').replace('c. ', ''));
        }
      }
      // every year written inside the frame, none over another, nor over a people's name or a capital's
      const fs = L.wanders[0].fs;
      const words = L.wanders.flatMap((m) => m.words.map((w) => textBox(w.x, w.y, w.text, fs, w.a, 0.55)));
      const f: Box = [L.box.x, L.box.y, L.box.x + L.box.w, L.box.y + L.box.h];
      for (const b of words) expect(b[0] >= f[0] && b[2] <= f[2] && b[1] >= f[1] && b[3] <= f[3], frame).toBe(true);
      words.forEach((a, i) => words.forEach((b, j) => { if (i < j) expect(overlaps(a, b), frame).toBe(false); }));
      const names = [...L.powerLabels.filter((l) => !!l).map((l) => textBox(l!.x, l!.y, l!.text, l!.size, 'middle', 0.7)), ...L.capNames.filter((c) => !!c).map((c) => c!.b)];
      for (const a of words) for (const b of names) expect(overlaps(a, b), frame).toBe(false);
    }
  });

  it('only the Wars and Your-life views draw them, and Your life shows the roads as they stood in the slider\'s year', () => {
    const s = unheard(when(game(), -58, 8));
    for (const v of ['temper', 'prosperity', 'unrest', 'regard', 'trade'] as const) expect(mapLayout(s, 'known', v).wanders, v).toEqual([]);
    // years later, the slider set back to 58 BC: the Helvetii's road as far as it had come by the end of that year
    const later = unheard(when(game(), -50, 3));
    const past = mapLayout(later, 'known', 'life', undefined, -58);
    expect(past.year).toBe(-58);
    expect(past.wanders.find((m) => m.id === 'helvetii')?.dots).toHaveLength(3);
    expect(mapLayout(later, 'known', 'life', undefined, -59).wanders.some((m) => m.id === 'helvetii')).toBe(false);
    expect(mapLayout(later, 'known', 'wars').wanders).toEqual([]); // 50 BC: every road of those years is over
    // a road of one leg so far is its mark alone
    const one = unheard(when(game(), -110, 11));
    const c = mapLayout(one, 'known', 'wars').wanders.find((m) => m.id === 'cimbri')!;
    expect(c.d).toBe('');
    expect(c.head).toBeUndefined();
    expect(c.dots).toEqual([]);
  });
});

describe('R475: they ask for land (engine/migrantes.ts)', () => {
  it('the envoys come to the governor in their path in their months, once', () => {
    for (const a of MIG_ASKS) {
      const scn = a.year > 0 ? 'constantine' : 'social';
      const s = governor(a.year, a.months[0], a.provs[0], scn);
      if (a.id === 'cimbri') s.sflags.hw_cimbri = '-111'; // the war began years before, and is not burning there
      migrantesMonthly(s);
      const q = queued(s, 'mig_ask');
      expect(q, a.id).toHaveLength(1);
      expect(q[0].ctx).toMatchObject({ ask: a.id, seat: 'gov', prov: a.provs[0] });
      expect(EVENTS.mig_ask.valid?.(s, q[0].ctx)).toBe(true);
      s.pending = [];
      when(s, a.year, a.months[1]);
      migrantesMonthly(s);
      expect(queued(s, 'mig_ask'), a.id).toHaveLength(0);
      // not before their months, not after, not in another province
      const early = governor(a.year, a.months[0] - 1, a.provs[0], scn);
      if (a.id === 'cimbri') early.sflags.hw_cimbri = '-111';
      migrantesMonthly(early);
      expect(queued(early, 'mig_ask'), a.id).toHaveLength(0);
      const late = governor(a.year, a.months[1] + 1, a.provs[0], scn);
      migrantesMonthly(late);
      expect(queued(late, 'mig_ask'), a.id).toHaveLength(0);
      const elsewhere = governor(a.year, a.months[0], 'sicilia', scn);
      migrantesMonthly(elsewhere);
      expect(queued(elsewhere, 'mig_ask'), a.id).toHaveLength(0);
    }
  });

  it('a moment a great war tells in its own words is not told again', () => {
    const hel = governor(-58, 2, 'gallia_transalpina');
    hel.sflags.hw_gaul = '-59';
    migrantesMonthly(hel);
    expect(queued(hel, 'mig_ask')).toHaveLength(0);
    expect(hel.sflags['mig:ask:helvetii']).toBe('told');
    const cim = governor(-109, 1, 'gallia_transalpina');
    cim.sflags.hw_cimbri = '-109'; // the war broke out this January, its opening telling their asking
    migrantesMonthly(cim);
    expect(queued(cim, 'mig_ask')).toHaveLength(0);
    // the war burning in the province goes to its commander: another man's command hears nothing
    const other = governor(-109, 1, 'gallia_transalpina');
    other.sflags.hw_cimbri = '-112';
    other.world.wars.push(hist('cimbri', 'gallia_transalpina'));
    expect(askSeat(other, 'cimbri')).toBeUndefined();
    other.player.command!.war = 'w_cimbri';
    expect(askSeat(other, 'cimbri')).toEqual({ seat: 'gov', prov: 'gallia_transalpina' });
    migrantesMonthly(other);
    expect(queued(other, 'mig_ask')).toHaveLength(1);
  });

  it('a man on the governor\'s staff hears them too; a crowded month waits for the last; the scene goes if he has gone', () => {
    const s = unheard(when(game('constantine'), 376, 6));
    s.player.command = undefined;
    const gov = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId)!;
    joinStaff(s, gov, 'moesia', 'legate');
    s.pending = [{ eventId: 'something_else', ctx: {} }];
    migrantesMonthly(s);
    expect(queued(s, 'mig_ask')).toHaveLength(0);
    when(s, 376, 8);
    migrantesMonthly(s);
    const q = queued(s, 'mig_ask');
    expect(q).toHaveLength(1);
    expect(q[0].ctx).toMatchObject({ ask: 'tervingi', seat: 'staff', prov: 'moesia' });
    s.player.staffPost = undefined;
    expect(EVENTS.mig_ask.valid?.(s, q[0].ctx)).toBe(false);
  });
});

describe('R475: envoys before the House, and what was said there', () => {
  it('a senator in his seat hears them; a man abroad reads the line; a senator briefly away is waited for', () => {
    for (const d of MIG_DAYS) {
      const s = senator(d.year, d.month);
      migrantesMonthly(s);
      expect(queued(s, 'mig_curia').map((p) => p.ctx.day), d.id).toEqual([d.id]);
      // a governor abroad reads the House's answer at once
      const g = governor(d.year, d.month, 'sicilia');
      const before = g.log.length;
      migrantesMonthly(g);
      expect(queued(g, 'mig_curia'), d.id).toHaveLength(0);
      expect(g.log.slice(before).some((e) => e.kind === 'world' && /envoys/i.test(e.text)), d.id).toBe(true);
      // a senator out of Rome for a while is waited for, to the last month
      const away = senator(d.year, d.month);
      away.player.inRome = false;
      migrantesMonthly(away);
      expect(queued(away, 'mig_curia'), d.id).toHaveLength(0);
      expect(away.flags[`mig:day:${d.id}`], d.id).toBeUndefined();
      when(away, d.year, d.until);
      const n = away.log.length;
      migrantesMonthly(away);
      expect(away.log.length, d.id).toBe(n + 1);
      expect(away.flags[`mig:day:${d.id}`], d.id).toBe(d.year);
    }
    // the Cimbri's asking told by their war's opening this year: no scene, no line
    const told = senator(-109, 4);
    told.sflags.hw_cimbri = '-109';
    const n = told.log.length;
    migrantesMonthly(told);
    expect(queued(told, 'mig_curia')).toHaveLength(0);
    expect(told.log.length).toBe(n);
  });

  it('what he said comes back in one line when its day comes, once', () => {
    const s = senator(-105, 8);
    s.sflags['mig:said:cimbri'] = `no|${s.playerId}`;
    migrantesMonthly(s); // Arausio not yet fought
    expect(s.flags['mig:echo:cimbri']).toBeUndefined();
    when(s, -105, 10);
    const n = s.log.length;
    migrantesMonthly(s);
    const lines = s.log.slice(n).filter((e) => e.kind === 'politics');
    expect(lines).toHaveLength(1);
    expect(lines[0].text).toMatch(/^News of Arausio/);
    expect(lines[0].text).toContain('Four years ago, when their envoys asked the House for land, you spoke against giving it');
    when(s, -104, 0);
    migrantesMonthly(s);
    expect(s.log.filter((e) => /Arausio/.test(e.text))).toHaveLength(1);
    const d = senator(-172, 3);
    d.sflags['mig:said:dardani'] = `warn|${d.playerId}`;
    d.flags.fn_delphi_rocks = -172;
    migrantesMonthly(d);
    expect(d.log.some((e) => /^King Eumenes/.test(e.text) && /Three years ago, when the Dardani complained of the Bastarnae, you warned the House/.test(e.text))).toBe(true);
  });
});

describe('R475: allies fleeing ahead of the wanderers', () => {
  it('the Aedui come to the governor of the Province in 60 BC, once, and to no one else', () => {
    for (const r of MIG_REFUGES) {
      const s = governor(r.year, r.months[0], r.provs[0]);
      migrantesMonthly(s);
      expect(queued(s, 'mig_refugium').map((p) => p.ctx.refuge), r.id).toEqual([r.id]);
      s.pending = [];
      when(s, r.year, r.months[1]);
      migrantesMonthly(s);
      expect(queued(s, 'mig_refugium'), r.id).toHaveLength(0);
      const other = governor(r.year, r.months[0], 'sicilia');
      migrantesMonthly(other);
      expect(queued(other, 'mig_refugium'), r.id).toHaveLength(0);
      const before = governor(r.year - 1, r.months[0], r.provs[0]);
      migrantesMonthly(before);
      expect(queued(before, 'mig_refugium'), r.id).toHaveLength(0);
    }
  });
});

describe('R475: every option states its odds and its effects, and the results say what the hints said', () => {
  /** the scenes as they come, each with the state to read it in */
  const cases = (): { id: string; s: () => GameState; c: Ctx }[] => [
    ...MIG_ASKS.map((a) => ({ id: 'mig_ask', s: () => governor(a.year, a.months[0], a.provs[0], a.year > 0 ? 'constantine' : 'social'), c: { ask: a.id, seat: 'gov', prov: a.provs[0], o: 0 } as Ctx })),
    { id: 'mig_ask', s: () => { const s = unheard(when(game('constantine'), 376, 6)); s.player.command = undefined; joinStaff(s, Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId)!, 'moesia', 'legate'); Object.assign(provState(s, 'moesia'), { unrest: 30, prosperity: 50 }); return s; }, c: { ask: 'tervingi', seat: 'staff', prov: 'moesia', o: 4 } },
    { id: 'mig_ask', s: () => { const s = unheard(when(game(), -58, 2)); const gov = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId)!; joinStaff(s, gov, 'gallia_transalpina', 'legate'); Object.assign(provState(s, 'gallia_transalpina'), { unrest: 30, prosperity: 50 }); return s; }, c: { ask: 'helvetii', seat: 'staff', prov: 'gallia_transalpina', o: 5 } },
    ...MIG_DAYS.map((d) => ({ id: 'mig_curia', s: () => senator(d.year, d.month), c: { day: d.id, o: 1 } as Ctx })),
    ...MIG_REFUGES.map((r) => ({ id: 'mig_refugium', s: () => governor(r.year, r.months[0], r.provs[0]), c: { refuge: r.id, prov: r.provs[0], o: 2 } as Ctx })),
  ];

  it('each hint carries a number, and its numbers are those the result reports (a chance option: one of its outcomes)', () => {
    for (const { id, s: make, c } of cases()) {
      EVENTS[id].options.forEach((o, i) => {
        for (let seed = 1; seed <= 6; seed++) {
          const s = make();
          s.rng = seed * 7919;
          const hint = hintOf(id, i, s, c);
          const res = run(id, i, s, c);
          const tag = `${id} ${JSON.stringify(c)} #${i}: ${hint} => ${res}`;
          expect(res, tag).not.toMatch(/undefined|NaN/);
          expect(res, tag).toMatch(/^[A-Z‘“]/);
          if (/Nothing changes/.test(hint)) { expect(nums(res), tag).toEqual([]); continue; }
          expect(hint, tag).toMatch(/\d/);
          expect(within(nums(res), nums(hint)), tag).toBe(true);
          if (!/check|chance/i.test(hint)) expect(nums(res), tag).toEqual(nums(hint));
          expect(o.label.length).toBeGreaterThan(0);
        }
      });
    }
  });

  it('the odds in a hint are the odds the dice use', () => {
    const s = governor(-58, 2, 'gallia_transalpina');
    const c: Ctx = { ask: 'helvetii', seat: 'gov', prov: 'gallia_transalpina', o: 0 };
    expect(hintOf('mig_ask', 1, s, c)).toContain(`(${Math.round(fx.checkChance(s, 'oratory', MIG.promiseDc) * 100)}%)`);
    expect(hintOf('mig_ask', 3, s, c)).toContain(`(${Math.round(fx.checkChance(s, 'martial', MIG.fightDc) * 100)}%)`);
    expect(hintOf('mig_ask', 3, s, { ...c, seat: 'staff' })).toContain(`(${Math.round(fx.checkChance(s, 'martial', MIG.staffDc) * 100)}%)`);
    expect(hintOf('mig_refugium', 0, s, { refuge: 'aedui', prov: 'gallia_transalpina' })).toContain(`${Math.round(MIG.raid * 100)}% chance`);
  });

  it('no answer moves dated history: the great wars and their chapters stay as they were', () => {
    for (const { id, s: make, c } of cases()) {
      EVENTS[id].options.forEach((_o, i) => {
        const s = make();
        s.sflags.hw_cimbri = '-112';
        const wars = JSON.stringify(s.world.wars.map((w) => [w.id, w.hist, w.progress]));
        const hw = JSON.stringify(Object.entries(s.sflags).filter(([k]) => /^hwc?_/.test(k)));
        run(id, i, s, c);
        expect(JSON.stringify(s.world.wars.map((w) => [w.id, w.hist, w.progress])), `${id} #${i}`).toBe(wars);
        expect(JSON.stringify(Object.entries(s.sflags).filter(([k]) => /^hwc?_/.test(k))), `${id} #${i}`).toBe(hw);
      });
    }
  });

  it('the scenes read cleanly in every case, and with an empty ctx every hint still states a number', () => {
    for (const { id, s: make, c } of cases()) {
      const s = make();
      const e = EVENTS[id];
      for (const x of [e.title(s, c), e.text(s, c), ...e.options.map((o) => o.labelFn?.(s, c) ?? o.label)]) {
        expect(x, `${id} ${JSON.stringify(c)}`).not.toMatch(/undefined|NaN|\b(\w+) \1\b/i);
        expect(x, `${id} ${JSON.stringify(c)}`).toMatch(/^[A-Z‘“]/);
      }
    }
    const fresh = game();
    for (const id of ['mig_ask', 'mig_curia', 'mig_refugium']) {
      EVENTS[id].options.forEach((o) => { const h = String(o.hint?.(fresh, {}) ?? ''); if (!/Nothing changes/.test(h)) expect(h, `${id}: ${o.label}`).toMatch(/\d/); });
    }
  });
});
