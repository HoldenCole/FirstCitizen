// A boyhood told once (R609): six scenes a year or so for a boy of the hall, of the stair and of a soldier's house, nothing
// in the same words twice, each scene in a home, a faith and an age that it fits, each friend with a way of his own, and
// three things that come back to the man.
import { describe, expect, it } from 'vitest';
import { endMonth } from '../src/engine/game';
import { ACTIONS } from '../src/engine/actions';
import { PUERITIA, type Boy, type Scene } from '../src/data/pueritia';
import { REDIIT } from '../src/data/pueritiaRediit';
import { TABLES, WAYS } from '../src/data/amiciPueri';
import { FAMOUS, FEVERS, PRIZES } from '../src/data/pueritiaVaria';
import { remembered } from '../src/engine/amiciPueri';
import { friendsOf, isWard, beginWardship } from '../src/engine/childState';
import { playmates } from '../src/engine/childhood';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { boyOf, pueritiaMonthly } from '../src/engine/pueritia';
import { rel } from '../src/engine/religionState';
import type { GameState } from '../src/engine/types';
import { age, player } from '../src/engine/util';

type Opts = Parameters<typeof createNewGame>[0];
const boy = (background: string, scenario = 'gracchi', seed = 7, more: Partial<Opts> = {}): GameState =>
  createNewGame({ praenomen: 'Lucius', nomen: 'Aurelius', cognomen: 'Cotta', background, scenario, seed, startAge: 6, ...more } as Opts);

interface Told { id: string; age: number; text: string; result: string }
/** He lives his boyhood; he takes the choices in turn. */
function live(s: GameState): Told[] {
  const out: Told[] = [];
  for (let guard = 0, k = 0; isWard(s) && !s.gameOver && guard < 200; guard++) {
    // he goes to school as boys do: the scenes with a schoolmaster are for a boy who has one (R878)
    if (age(s, player(s)) >= 7 && !(s.player.diplomas ?? []).includes('letters')) s.player.diplomas = [...(s.player.diplomas ?? []), 'letters'];
    for (let g = 0; s.pending.length && g < 20; g++) {
      const pe = s.pending[0], d = EVENTS[pe.eventId], c = pe.ctx;
      if (!d || (d.valid && !d.valid(s, c))) { s.pending.shift(); continue; }
      const open = d.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.hidden?.(s, c) && !o.blocked?.(s, c));
      const text = `${d.title(s, c)}\n${d.text(s, c)}\n${open.map(({ o }) => optionLabel(s, o, c)).join('\n')}`, a = age(s, player(s));
      out.push({ id: pe.eventId, age: a, text, result: String(resolveEvent(s, open.length ? open[k++ % open.length].i : 0)) });
      if (s.pending[0] === pe) s.pending.shift();
    }
    if (!s.gameOver && isWard(s)) endMonth(s);
  }
  return out;
}
const perYear = (t: Told[]): number[] => Array.from({ length: 9 }, (_, i) => t.filter((x) => x.age === i + 6).length);

describe('a boyhood', () => {
  it.each([['patrician', 'gracchi'], ['novus', 'trajan'], ['plebs', 'gracchi'], ['plebs', 'constantine']])('of a %s boy, %s, has about six scenes a year, and none twice', (bg, sc) => {
    // one boy may have one quiet year; of four boys no more than one has it, and none a year with less than four scenes
    const four = [8, 9, 10].map((seed) => perYear(live(boy(bg, sc, seed)))), s = boy(bg, sc), told = live(s); four.push(perYear(told));
    expect(Math.min(...four.flat()), four.join(' | ')).toBeGreaterThanOrEqual(4);
    expect(four.flat().filter((n) => n < 5).length, four.join(' | ')).toBeLessThanOrEqual(1);
    for (const years of four) expect(years.reduce((x, y) => x + y, 0) / years.length, years.join(' ')).toBeGreaterThanOrEqual(6);
    const mine = told.filter((x) => /^(pue|child)_/.test(x.id));
    expect(mine.filter((x) => x.id.startsWith('pue_')).length).toBeGreaterThanOrEqual(25);
    expect(new Set(mine.map((x) => x.text)).size).toBe(mine.length);
    const pue = mine.filter((x) => x.id.startsWith('pue_')).map((x) => x.id);
    expect(new Set(pue).size).toBe(pue.length);
  }, 60000);
  it('of a soldier\'s son who heads his house has his field and his stair, and no hall', () => {
    const s = boy('plebs', 'gracchi', 3); s.sflags.background = 'miles'; s.player.generation = 2; s.player.money = 200; s.player.properties = [];
    delete s.sflags.pue_who;
    const told = live(s), ids = told.map((x) => x.id);
    expect(ids).toContain('pue_soil1');
    expect(ids.some((x) => x.startsWith('pue_shop'))).toBe(false);
    for (const d of PUERITIA) if (d.home === 'hall') expect(ids).not.toContain(`pue_${d.id}`);
    // the same rule as for the boys above: one quiet year at the most, none under four, and six a year taken together
    const years = perYear(told), said = years.join(' ');
    expect(Math.min(...years), said).toBeGreaterThanOrEqual(4); expect(years.filter((n) => n < 5).length, said).toBeLessThanOrEqual(1);
    expect(years.reduce((x, y) => x + y, 0) / years.length, said).toBeGreaterThanOrEqual(6);
  }, 60000);
  it('tells the next boy of the house other scenes', () => {
    const s = boy('patrician'), first = new Set(live(s).map((x) => x.id).filter((x) => x.startsWith('pue_')));
    s.pending = []; s.gameOver = undefined; s.player.generation++;
    player(s).birthYear = s.year - 7;
    for (const k of Object.keys(s.sflags)) if (k.startsWith('pue_')) delete s.sflags[k];
    for (const k of Object.keys(s.flags)) if (k.startsWith('pue_')) delete s.flags[k];
    beginWardship(s);
    const second = live(s).map((x) => x.id).filter((x) => x.startsWith('pue_'));
    expect(second.filter((x) => first.has(x))).toEqual([]);
  }, 60000);
});

describe('the scenes', () => {
  const b = (o: Partial<Boy>): Boy => ({ n: 'Lucius', y: -130, a: 10, hall: true, xn: false, mo: true, home: 'your mother', foe: 'Varro', pal: 'Hilarus', bro: 'Faustus', man: 'Pothus', greek: 'Zosimus', g: 'Octavius Ruso', honest: true, did: () => undefined, regard: 0, ...o });
  const years = [-218, -130, 30, 250, 320, 400];
  const all = (f: (sc: Scene, what: string, t: Boy) => void): void => {
    for (const y of years) for (const mo of [true, false]) for (const honest of [true, false]) {
      for (const d of PUERITIA) for (const xn of d.xn ? [true] : y >= 60 ? [false, true] : [false]) for (const hall of d.home ? [d.home === 'hall'] : [true, false]) {
        if (d.xn && y < 60) continue;
        for (const k of ['', 'saved', 'ran', 'stood', 'given', 'hid']) { const t = b({ y, mo, honest, xn, hall, home: mo ? 'your mother' : 'the cook', did: () => k || undefined }); f(d.beat(t), `${d.id} ${y}`, t); }
      }
      for (const [id, r] of Object.entries(REDIIT)) for (const hall of [true, false]) for (const k of ['saved', 'stood', 'silent', 'promised', 'gave', 'absent', 'found', 'school']) { const t = b({ y, mo, hall, a: 32, did: () => k }); expect(r.title(t)).toBeTruthy(); f(r.beat(t), id, t); }
    }
  };
  it('are whole, in plain words, with choices that differ', () => {
    all((sc, what) => {
      const words = [sc.text, ...sc.opts.flatMap((o) => [o.say, o.then, o.bad ?? ''])].join('\n');
      expect(words, what).not.toMatch(/undefined|NaN|\$\{| — | – |  | ,|\.\.\.\./);
      expect(sc.opts.length, what).toBeGreaterThanOrEqual(2);
      expect(new Set(sc.opts.map((o) => JSON.stringify([o.g, o.p, o.bg]))).size, what).toBe(sc.opts.length);
      for (const o of sc.opts) if (o.p !== undefined) expect(o.bad, `${what}: ${o.say}`).toBeTruthy();
      // a boy with an empty purse is not shut out of the scene
      expect(sc.opts.some((o) => !(o.g?.money && o.g.money < 0)), what).toBe(true);
    });
  });
  it('keep to the home and the faith', () => {
    all((sc, what, t) => {
      if (!t.hall) expect(sc.text, what).not.toMatch(/\b(atrium|peristyle|your father's study|doorkeeper|steward)\b/);
      if (t.xn) expect(sc.text, what).not.toMatch(/\b(your genius|the Lares)\b/);
      if (t.y < 60) expect(sc.text, what).not.toMatch(/\b(bishop|church|baptis)/);
    });
  });
  it('have their titles once each', () => {
    const titles = PUERITIA.map((d) => (typeof d.title === 'string' ? d.title : d.title(b({}))));
    expect(new Set(titles).size).toBe(titles.length);
  });
  it('come in their order, with months between', () => {
    const s = boy('patrician'), told = live(s).map((x) => x.id);
    const foes = told.filter((x) => /^pue_foe\d/.test(x)), pals = told.filter((x) => /^pue_pal\d/.test(x));
    expect(foes).toEqual([...foes].sort()); expect(pals).toEqual([...pals].sort());
    expect(foes.length).toBeGreaterThanOrEqual(4); expect(pals.length).toBeGreaterThanOrEqual(4);
  }, 60000);
});

describe('friends', () => {
  it('each come to it in a way of their own, and that is what they remember', () => {
    const s = boy('patrician'), play = ACTIONS.find((a) => a.id === 'child_play')!, sworn: string[] = [];
    player(s).stats.oratory = 4;
    for (let i = 0; i < 5; i++) { const p = playmates(s)[0]; let last = ''; for (let k = 0; k < 3; k++) last = play.run(s, p.id); sworn.push(last.split('\n')[0]); }
    expect(friendsOf(s)).toHaveLength(5);
    expect(new Set(sworn).size).toBe(5);
    expect(new Set(friendsOf(s).map((f) => remembered(s, f.id))).size).toBe(5);
  });
  it('and have a table of their own', () => {
    const s = boy('patrician'), d = EVENTS.child_friend_dinner, texts: string[] = [];
    for (const p of playmates(s).slice(0, 5)) (s.player.friends ??= []).push(p.id);
    for (let i = 0; i < 5; i++) { const c = d.ctx!(s)!; texts.push(d.text(s, c).replace(/^\S+/, '')); expect(d.options[0].effect(s, c)).toMatch(/His house \+(10|2)/); }
    expect(new Set(texts).size).toBe(5);
    expect(d.ctx!(s)).toBeUndefined();
  });
  it('the lists hold different things', () => {
    expect(new Set(WAYS.map((w) => w.sworn)).size).toBe(WAYS.length);
    expect(TABLES.length).toBeGreaterThanOrEqual(8);
    for (const l of [FAMOUS, PRIZES, FEVERS]) expect(l.length).toBeGreaterThanOrEqual(3);
  });
});

describe('what comes back', () => {
  const man = (did: string, a: number, home = 'hall'): GameState => {
    const s = boy('patrician'); const pc = player(s);
    delete s.sflags.ward; pc.birthYear = s.year - a; s.pending = [];
    Object.assign(s.sflags, { pue_who: s.playerId, pue_home: home, pue_did: did });
    return s;
  };
  it.each([['foe3s:saved:1|foe5s:hid:2', 'pue_r_foe', 33], ['pal5s:promised:1', 'pue_r_pal', 37], ['mat2:found:1', 'pue_r_mat', 43]])('%s brings %s, once', (did, id, a) => {
    const s = man(did, a, 'stair');
    pueritiaMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toEqual([id]);
    expect(EVENTS[id].text(s, {}) + EVENTS[id].options.map((o) => optionLabel(s, o, {})).join(' ')).toMatch(id === 'pue_r_mat' ? /garnet/ : new RegExp(id === 'pue_r_foe' ? boyOf(s).foe : boyOf(s).pal));
    resolveEvent(s, 1);
    s.stats.monthsPlayed += 60; s.pending = [];
    pueritiaMonthly(s);
    expect(s.pending).toEqual([]);
  });
  it('and is not the same for one who chose otherwise', () => {
    const texts = ['foe3s:saved:1', 'foe3s:stood:1|foe5s:gave:2'].map((d) => EVENTS.pue_r_foe.text(man(d, 33, 'stair'), {}));
    expect(texts[0]).not.toBe(texts[1]);
  });
  it('a man with no such boyhood is left alone', () => {
    const s = man('', 33); delete s.sflags.pue_did; pueritiaMonthly(s);
    expect(s.pending).toEqual([]);
  });
});

it('a Christian boy has the scenes of his faith, and a pagan has not', () => {
  const s = boy('novus', 'constantine'); if (!rel(s).cults.includes('christ')) rel(s).cults.push('christ');
  expect(live(s).some((x) => x.id.startsWith('pue_xn'))).toBe(true);
  expect(live(boy('novus', 'trajan')).some((x) => x.id.startsWith('pue_xn'))).toBe(false);
}, 60000);
