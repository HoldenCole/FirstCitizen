// R713: the World page built round its map, the hall as the home screen, risks named by their event, a month card worth
// reading, no sums at a deathbed, and the natures in a step of their own.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createNewGame, type GameState } from '../src/engine/game';
import { TRAITS } from '../src/data/traits';
import { POWER_DEFS, sketchIn } from '../src/data/powers';
import { SCENARIOS } from '../src/data/scenarios';
import { keepInMind, saidLines } from '../src/engine/intima';
import { readChoice } from '../src/ui/facts';
import { denied } from '../src/ui/forkNames';
import { hallDoors, hallPlate, HALL_VIEW, type HallView } from '../src/ui/hallArt';
import { mapLayout } from '../src/ui/map';
import { monthAhead, monthSaid, toldLine } from '../src/ui/monthSaid';
import { hushed, isSolemn } from '../src/ui/solemn';
import { DEFAULT_PREFS, store } from '../src/ui/store';
import { NATURES, naturePlate } from '../src/ui/title';
import { fightsRome, mindWord } from '../src/ui/world';

const game = (scenario = 'gracchi', seed = 7131): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario } as never);
const src = (f: string): string => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8');
beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
  store.prefs = { ...DEFAULT_PREFS }; store.game = game();
});

describe('the map of the World page', () => {
  type Box = [number, number, number, number];
  const hit = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  it('writes no name over another, in any age and any view', () => {
    for (const sc of SCENARIOS) {
      const s = game(sc.id);
      for (const view of ['wars', 'regard', 'temper', 'trade'] as const) {
        const l = mapLayout(s, 'wide', view as never);
        const names: [string, Box][] = [
          ...l.powerLabels.flatMap((p): [string, Box][] => (p ? [[p.text, [p.x - p.text.length * p.size * 0.27, p.y - p.size * 0.75, p.x + p.text.length * p.size * 0.27, p.y + p.size * 0.2]]] : [])),
          ...l.provLabels.flatMap((p): [string, Box][] => (p ? [[p.name, p.block]] : [])),
        ];
        expect(names.length, `${sc.id} ${view}`).toBeGreaterThan(8);
        names.forEach(([n, a], i) => names.slice(i + 1).forEach(([m, b]) => expect(hit(a, b), `${sc.id} ${view}: ${n} over ${m}`).toBe(false)));
      }
    }
  });
  it('never calls a people at war with Rome friendly', () => {
    const s = game('hannibal'), foes = Object.keys(POWER_DEFS).filter((id) => fightsRome(s, id));
    expect(foes).toContain('carthage');
    for (const id of foes) for (const a of [-80, 0, 40, 90]) expect(mindWord(s, id, a)).toBe('enemies of Rome while the war lasts');
  });
  it('does not quote Jugurtha before his time', () => {
    expect(sketchIn(POWER_DEFS.numidia, -140)).not.toMatch(/Jugurtha/); expect(sketchIn(POWER_DEFS.numidia, -109)).toMatch(/city for sale/);
  });
});

describe('the hall is the way in', () => {
  const V: HallView = { kind: 'atrium', big: true, masks: true, trophy: true, lictors: 2, season: 'summer', year: -100, books: true, cradle: false, waiting: 2, actions: 1 };
  it('has a door to the doings, the decisions and the property in every house, each inside what is seen', () => {
    for (const kind of ['tenement', 'rooms', 'atrium', 'palace'] as const) {
      const doors = hallDoors({ ...V, kind }), to = doors.map((d) => d.go);
      for (const go of ['actions', 'decisions', 'estates']) expect(to, kind).toContain(go);
      expect(new Set(to).size).toBe(to.length);
      for (const d of doors) { expect(d.x).toBeGreaterThan(HALL_VIEW.x + 60); expect(d.x).toBeLessThan(HALL_VIEW.x + HALL_VIEW.w - 60); }
      const svg = hallPlate({ ...V, kind }, [{ id: 'w', tie: 'wife', name: 'Fulvia', draw: '', tint: {}, k: 1 }]);
      expect(svg.match(/tabindex="0" role="button"/g)).toHaveLength(doors.length + 1); // reached by the keyboard too
      expect(svg).toContain('aria-label="Fulvia, wife"'); expect(svg).toContain('Decisions, 2 wait'); expect(svg).toContain('Actions, 1 left');
    }
    expect(hallDoors(V).map((d) => d.go)).toEqual(expect.arrayContaining(['family', 'gods', 'career']));
    expect(hallDoors({ ...V, masks: false }).map((d) => d.go)).not.toContain('family');
  });
});

describe('the two sides of a risk', () => {
  it('are named by what happens', () => {
    expect(denied('He takes it')).toBe('He does not'); expect(denied('They do not like it')).toBe('They do');
    expect(denied('nobody comes')).toBe('Somebody does'); expect(denied('there is no reply')).toBe('There is');
    const [p] = readChoice('35%: they agree, dignitas +10; otherwise dignitas −5', 'figures');
    expect('fork' in p && [p.fork.odds, p.fork.other]).toEqual(['35%', '65%']);
    if ('fork' in p) { expect(p.fork.name).toMatch(/they agree/i); expect(p.fork.otherName).toMatch(/they do not/i); }
  });
  it('have no stock names left in the source', () => { for (const f of ['facts.ts', 'factList.tsx', 'answer.tsx']) expect(src(f), f).not.toMatch(/['"`>]If it comes to that|['"`>]If not['"`<]/); });
});

describe('the solemn moments', () => {
  it('tell the death first and the figures afterwards', () => {
    const h = hushed('mors_lectus', 'They close your eyes, and call you by name three times. Dignitas +10.');
    expect(h.text).toBe('They close your eyes, and call you by name three times.'); expect(h.later).toMatch(/dignitas.*10/i);
    expect(isSolemn('conventus_case')).toBe(false); expect(hushed('conventus_case', 'You win. Dignitas +10.').later).toBeUndefined();
  });
});

describe('the month card', () => {
  it('has one thing to look forward to in every month, and says the same when it is asked twice', () => {
    const s = game();
    for (let m = 0; m < 12; m++) { s.month = m; const a = monthAhead(s); if (a) expect(a).not.toMatch(/undefined|NaN/); expect(monthAhead(s)).toBe(a); }
    const news = ['A son is born to the house.'], w = monthSaid(s, news); expect(monthSaid(s, news)).toEqual(w);
  });
  it('begins a line with a capital', () => { expect(toldLine('the harvest is in')).toMatch(/^The harvest/); });
});

describe('the natures and the slips', () => {
  it('have a picture for each of the nineteen', () => {
    expect(NATURES).toHaveLength(19);
    const seen = new Set(NATURES.map((x) => { expect(TRAITS[x], x).toBeTruthy(); const p = naturePlate(x, -140); expect(p, x).toContain('<svg'); expect(p).toContain('viewBox="56 4 208 102"'); return p; }));
    expect(seen.size).toBe(19);
  });
  it('says "you" once', () => {
    const s = game(), p = Object.values(s.people).find((x) => x.alive && x.id !== s.playerId)!;
    keepInMind(s, p, 'You told me the truth about the old quarrel', 6);
    expect(saidLines(s, p)[0].text).toMatch(/: you told me/); expect(JSON.stringify(p)).not.toMatch(/You You/);
  });
});
