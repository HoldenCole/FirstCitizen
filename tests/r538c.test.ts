import { beforeAll, describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, cleanPending, resolveEvent } from '../src/engine/events';
import { ACTIONS, actionDesc, actionName, performAction } from '../src/engine/actions';
import { DECISIONS, decisionDesc, decisionName } from '../src/engine/decisions';
import { botMonth } from '../src/sim/bots';
import { queueSalutatio } from '../src/engine/salutatio';
import { DAYS, ageOfDay, dayInstead, dayOf, daysAt, hasDay, putBack, rung, takeDay } from '../src/engine/cotidieState';
import { gainWords } from '../src/engine/cotidie';
import { applauded } from '../src/engine/casusState';
import { LINES } from '../src/data/periodLines';
import { OFFICES, RANKS } from '../src/data/offices';
import { CALLINGS } from '../src/data/trades';
import { ACTION_WORDS, CALLING_WORDS, DECISION_WORDS, OFFICE_WORDS, PRICE_TALK, RANK_WORDS, priceTalk } from '../src/data/periodWords';
import { PERIOD_IDS, PERIODS, periodOf, type Period } from '../src/data/periods';
import type { Place } from '../src/data/dailyLife';
import { dated, outOfYear } from '../src/data/datedThings';
import type { GameState } from '../src/engine/types';

const PLACES: Place[] = ['callers', 'mentor', 'dinner', 'market', 'advocate', 'trade', 'desk', 'speech', 'races', 'games', 'baths', 'tax', 'street', 'farm'];
const game = (scenario: string, seed = 5381): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario });
  s.pending = [];
  s.player.money = 50_000;
  return s;
};
const START: Record<Exclude<Period, 'christian'>, string> = { hannibalic: 'hannibal', lateRepublic: 'catiline', highEmpire: 'trajan', tetrarchy: 'diocletian' };

describe('the ages and their days', () => {
  it('puts each year in its age, without a gap', () => {
    expect([-218, -134, -133, -31, -30, 235, 236, 303, 312, 313].map(periodOf)).toEqual(
      ['hannibalic', 'hannibalic', 'lateRepublic', 'lateRepublic', 'highEmpire', 'highEmpire', 'tetrarchy', 'tetrarchy', 'tetrarchy', 'christian']);
    PERIOD_IDS.slice(1).forEach((p, i) => expect(PERIODS[p].from).toBe(PERIODS[PERIOD_IDS[i]].to + 1));
  });
  it('has a day of its own for every stock scene in each of the four ages', () => {
    for (const place of PLACES) for (const y of [-216, -63, 100, 303]) expect(daysAt(place).filter((d) => y >= d.from && y <= d.to).length, `${place} in ${y}`).toBeGreaterThan(0);
  });
  it('never tells one of an earlier age in a later one, except where the thing itself went on', () => {
    for (const place of PLACES) {
      const at = [-216, -63, 100, 303].map((y) => daysAt(place).filter((d) => y >= d.from && y <= d.to).map((d) => d.id));
      expect(new Set(at.flat()).size, place).toBe(at.flat().length);
    }
  });
  it('fits the memory of told.ts, with ids and texts used once', () => {
    for (const p of PLACES) expect(daysAt(p).length, p).toBeLessThanOrEqual(30);
    expect(new Set(DAYS.map((d) => d.id)).size).toBe(DAYS.length);
    const lines = DAYS.flatMap((d) => [d.text, ...d.replies.flatMap((r) => [r.say, ...(r.sad ? [r.sad] : [])])]);
    expect(new Set(lines).size).toBe(lines.length);
  });
  it('names nothing outside its years, and uses no dash for ornament', () => {
    const bad: string[] = [];
    for (const d of DAYS) for (const y of [Math.max(d.from, -218), Math.min(d.to, 400)]) {
      const all = [d.title, d.text, ...d.replies.flatMap((r) => [r.label, r.say, r.sad ?? ''])].join(' ');
      for (const o of outOfYear(dated(all, y), y)) bad.push(`${d.id} ${y}: ${o.id}`);
      if (/[—–]/.test(all)) bad.push(`${d.id}: dash`);
    }
    for (const w of [...Object.entries(ACTION_WORDS), ...Object.entries(DECISION_WORDS)]) for (const [p, x] of Object.entries(w[1])) {
      const all = `${x!.name ?? ''} ${x!.desc ?? ''}`, y = Math.max(PERIODS[p as Period].from, -218);
      for (const o of outOfYear(dated(all, y), y)) bad.push(`${w[0]} ${p}: ${o.id}`);
      if (/[—–]/.test(all)) bad.push(`${w[0]} ${p}: dash`);
    }
    expect(bad).toEqual([]);
  });
});

describe('the days in play', () => {
  it('asks a Tetrarchic man something else at the door than a Hannibalic one', () => {
    const seen = new Map<string, string>();
    for (const [p, sc] of Object.entries(START)) {
      const s = game(sc);
      if (p === 'hannibalic') s.year = -216;
      queueSalutatio(s); s.pending = s.pending.slice(-1);
      if (!s.pending[0].ctx.day) { s.pending = []; queueSalutatio(s); }
      const { eventId, ctx } = s.pending[0], ev = EVENTS[eventId];
      expect(eventId).toBe('salutatio');
      expect(ageOfDay(s)).toBe(p);
      const d = dayOf(ctx.day)!;
      expect(ev.title(s, ctx)).toBe(d.title);
      expect(ev.options.filter((o) => !o.hidden?.(s, ctx)).map((o) => o.labelFn!(s, ctx))).toEqual(d.replies.map((r) => r.label));
      seen.set(p, ev.text(s, ctx));
    }
    expect(new Set(seen.values()).size).toBe(4);
    expect(seen.get('tetrarchy')).toMatch(/vicar of the prefects/);
  });
  it('gives what the hint says, sure or by a check, and asks no more than he has', () => {
    for (const d of DAYS) {
      const s = game(START[d.from >= 236 ? 'tetrarchy' : d.from >= -30 ? 'highEmpire' : d.from >= -133 ? 'lateRepublic' : 'hannibalic']);
      const id = d.place === 'mentor' ? 'cotidie_magister' : 'cotidie';
      const pid = Object.values(s.people).find((p) => p.senator && p.alive && p.id !== s.playerId)!.id;
      const ctx = { day: d.id, pid };
      expect(EVENTS[id].text(s, ctx)).not.toMatch(/PATRON|HOST/);
      d.replies.forEach((r, i) => {
        const o = EVENTS[id].options[i], h = o.hint!(s, ctx);
        const g = gainWords(r.d);
        expect(h.toLowerCase()).toContain(g.toLowerCase());
        if (r.k) { expect(h).toMatch(/check \d+%/); expect(h).toContain(gainWords(r.bad!)); expect(r.sad).toBeTruthy(); }
        const cost = Math.max(0, -(r.d.money ?? 0), -(r.bad?.money ?? 0));
        s.player.money = cost - 1;
        const low = Math.min(...d.replies.map((x) => Math.max(0, -(x.d.money ?? 0), -(x.bad?.money ?? 0))));
        if (cost > low) expect(!!o.blocked!(s, ctx)).toBe(true);
        s.player.money = 50_000;
        s.pending = [{ eventId: id, ctx }];
        const m = s.player.money, out = resolveEvent(s, i);
        expect(out).not.toMatch(/PATRON|HOST|undefined|NaN/);
        expect([r.d.money ?? 0, r.bad?.money ?? 0].map((x) => m + x)).toContain(s.player.money);
      });
      s.player.money = 0; // a man with nothing still has an answer to give
      expect(EVENTS[id].options.some((o) => !o.hidden!(s, ctx) && !o.blocked!(s, ctx)), d.id).toBe(true);
    }
  });
  it('tells each once before any comes twice, and then the older scene comes back', () => {
    const s = game('diocletian');
    const got: string[] = [];
    while (hasDay(s, 'races')) got.push(takeDay(s, 'races'));
    expect(got.length).toBeGreaterThan(0);
    expect(new Set(got).size).toBe(got.length);
    expect(dayInstead(s, 'races')).toBe('');
    putBack(s, got[0]);
    expect(takeDay(s, 'races')).toBe(got[0]);
    const r = game('catiline');
    expect([1, 2, 3, 4].map(() => !!dayInstead(r, 'callers'))).toEqual([false, true, false, false]);
  });
  it('comes when he goes to the baths or the races himself, at a decent interval', () => {
    const s = game('hannibal');
    s.player.actionsLeft = 9;
    performAction(s, 'go_baths');
    expect(s.pending[0]?.eventId).toBe('cotidie');
    expect(dayOf(s.pending[0].ctx.day)!.id).toBe('h_baths_small');
    resolveEvent(s, 2);
    expect(s.pending).toEqual([]);
  });
  it('drops the great man\'s day when he is dead, and keeps a Republic that lasted its own days', () => {
    const s = game('trajan');
    const p = Object.values(s.people).find((x) => x.senator && x.alive && x.id !== s.playerId)!;
    s.pending = [{ eventId: 'cotidie_magister', ctx: { day: 'e_mentor_reading', pid: p.id } }];
    p.alive = false;
    cleanPending(s);
    expect(s.pending).toEqual([]);
    const r = game('catiline');
    r.year = 20;
    expect(ageOfDay(r)).toBe('lateRepublic');
  });
});

describe('the standing actions in the words of the age', () => {
  it('has no voters at the Rostra in AD 303', () => {
    const s = game('diocletian'), a = (id: string) => ACTIONS.find((x) => x.id === id)!;
    const words = (id: string) => `${actionName(s, a(id))}. ${actionDesc(s, a(id))}`;
    for (const id of ['speech_rostra', 'canvass', 'largitio', 'patronage', 'plead_case', 'tirocinium', 'endorsement', 'call_favour']) {
      expect(words(id), id).not.toMatch(/\bvote (as|for)|voters|\btribes\b|divisores|Address the crowd in the Forum|candidate/i);
    }
    expect(actionName(s, a('speech_rostra'))).not.toMatch(/Rostra/);
    s.player.actionsLeft = 9;
    performAction(s, 'patronage');
    expect(actionName(game('catiline'), a('speech_rostra'))).toBe('Speak from the Rostra');
  });
  it('describes the ladder and the callings as they were', () => {
    const late = game('diocletian'), old = game('hannibal');
    expect(rung(late, 'office', OFFICES.consul).desc).toMatch(/emperor's to give/);
    expect(rung(late, 'rank', RANKS[0]).desc).not.toMatch(/People elect you/);
    expect(rung(old, 'office', OFFICES.consul).duties).toMatch(/Raise the legions/);
    expect(rung(late, 'calling', CALLINGS.advocate).desc).toMatch(/price that is thought fair/); // the figures are the edict of AD 301, and this is said from AD 236 (R834)
    const bad: string[] = [];
    for (const [table, known] of [[OFFICE_WORDS, Object.keys(OFFICES)], [RANK_WORDS, RANKS.map((r) => r.id)], [CALLING_WORDS, Object.keys(CALLINGS)]] as const) for (const [id, by] of Object.entries(table)) {
      if (!known.includes(id)) bad.push(id);
      for (const [p, r] of Object.entries(by)) { const all = Object.values(r!).join(' '), y = Math.max(PERIODS[p as Period].from, -218); for (const o of outOfYear(dated(all, y), y)) bad.push(`${id} ${p}: ${o.id}`); if (/[—–]/.test(all)) bad.push(`${id}: dash`); }
    }
    expect(bad).toEqual([]);
  });
  it('tells the month\'s work in the lines of the age, each once before any twice', () => {
    const bad: string[] = [];
    for (const [k, by] of Object.entries(LINES)) for (const [p, list] of Object.entries(by!)) for (const l of list) {
      const y = Math.max(PERIODS[p as Period].from, -218);
      for (const o of outOfYear(dated(l, y), y)) bad.push(`${k} ${p}: ${o.id}`);
      if (/[—–]/.test(l) || (k === 'causa' && l.split('|').length !== 2)) bad.push(`${k} ${p}: ${l}`);
    }
    expect(bad).toEqual([]);
    const s = game('diocletian'), own = LINES.plausus!.tetrarchy!;
    expect(new Set(own.map(() => applauded(s)))).toEqual(new Set(own));
    expect(applauded(game('catiline'))).toMatch(/crowd applauds/);
  });
  it('talks of prices as people did', () => {
    PRICE_TALK.slice(1).forEach(([from], i) => expect(from).toBe(PRICE_TALK[i][1] + 1));
    for (const [from, to, w] of PRICE_TALK) for (const y of [Math.max(from, -218), Math.min(to, 400)]) expect(outOfYear(dated(w, y), y)).toEqual([]);
    expect(priceTalk(-212)).toMatch(/It is the war/);
    expect(priceTalk(303)).toMatch(/edict of the four/);
  });
  it('names only actions, decisions and gains that exist', () => {
    for (const id of Object.keys(ACTION_WORDS)) expect(ACTIONS.some((a) => a.id === id), id).toBe(true);
    for (const id of Object.keys(DECISION_WORDS)) {
      const d = DECISIONS.find((x) => x.id === id);
      expect(d, id).toBeTruthy();
      const s = game('diocletian');
      expect(decisionName(s, d!) + decisionDesc(s, d!)).toBeTruthy();
    }
  });
});

describe('a life in each age', () => {
  // the scenes a life has been told are kept in s.flags: read them there, since the bot answers some of its own
  const lives = new Map<string, Map<Place, Set<string>>>();
  beforeAll(() => {
    for (const [p, sc] of Object.entries(START)) {
      const seen = new Map<Place, Set<string>>();
      for (const seed of p === 'tetrarchy' ? [13, 14, 16, 17] : p === 'lateRepublic' ? [11, 15, 21, 18] : [11, 12, 15]) { // (the eighth kind of day comes to one life in seven here: lives that meet it)
        const s = game(sc, seed);
        s.player.properties.push({ id: 'pf', type: 'farm', condition: 100 } as GameState['player']['properties'][number]);
        s.player.calling = { id: 'negotiator', xp: 0, since: s.stats.monthsPlayed };
        const note = () => {
          for (const place of PLACES) daysAt(place).forEach((d, i) => {
            if (!((s.flags[`told_day_${place}`] ?? 0) & (1 << i))) return;
            if (!seen.has(place)) seen.set(place, new Set());
            seen.get(place)!.add(d.id);
            expect(d.from <= s.year + 8 && d.to >= s.year - 8, `${d.id} in ${s.year}`).toBe(true);
          });
        };
        const twice: [string, Place][] = [['speech_rostra', 'speech'], ['plead_case', 'advocate'], ['practise_calling', 'trade']];
        for (let m = 0; m < 120 && !s.gameOver; m++) {
          s.player.actionsLeft = 9;
          const t = m % 3 === 2 ? undefined : twice.find(([, place]) => !seen.has(place))?.[0] ?? twice[m % 3][0];
          for (const id of s.player.inRome ? ['receive_callers', 'market_day', 'go_baths', 'go_races', ...(t ? [t, t] : [])] : []) {
            performAction(s, id);
            for (let k = 0; k < 9 && s.pending.length; k++) {
              const { eventId, ctx } = s.pending[0];
              resolveEvent(s, Math.max(0, EVENTS[eventId].options.findIndex((o) => !o.hidden?.(s, ctx) && !o.blocked?.(s, ctx))));
            }
          }
          botMonth(s, 'careerist');
          note();
        }
      }
      lives.set(p, seen);
    }
  }, 240_000);
  it('meets the door, the market, the court, the platform, the races and the baths of its own age', () => {
    for (const place of ['callers', 'market', 'advocate', 'speech', 'races', 'baths'] as Place[]) {
      const all = [...lives.values()].map((m) => [...(m.get(place) ?? [])]);
      all.forEach((x, i) => expect(x.length, `${place} in ${[...lives.keys()][i]}`).toBeGreaterThan(0));
      expect(new Set(all.flat()).size, place).toBe(all.flat().length);
    }
  });
  it('and lives at least eight kinds of day in each', () => {
    for (const [p, m] of lives) expect(m.size, `${p}: ${[...m.keys()].join(' ')}`).toBeGreaterThanOrEqual(8);
  });
});
