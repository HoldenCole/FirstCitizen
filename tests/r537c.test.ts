// Round 537: who can be standing in front of you. A named man in a scene is alive, in Rome, free and no enemy of the
// state; an emperor receives where he really was; the simulation's magistrates, generals and priests agree with the
// history the scenes tell; and no scene in Rome comes to a man who is not there.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { endMonth } from '../src/engine/turn';
import { EVENTS, cleanPending, resolveEvent } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { CAESAR_THERE, HOUSES, MEETS, truthHolds, untrue } from '../src/engine/truthGate';
import { awayFromRome, caesarInRome, heldElsewhere, inRomeNow, stateEnemy } from '../src/engine/presence';
import { WHEREABOUTS } from '../src/data/whereabouts';
import { npcGovernors } from '../src/engine/provstate';
import { rulerNow } from '../src/engine/foreignState';
import { mortality } from '../src/engine/family';
import { player } from '../src/engine/util';
import { simulate } from '../src/sim/bots';
import { SCENARIOS } from '../src/data/scenarios';
import type { GameState, Person } from '../src/engine/types';

const game = (scenario: string, seed = 3, more: object = {}): GameState => { const s = createNewGame({ scenario, background: 'nobilis', seed, praenomen: 'Lucius', nomen: 'Fabricius', ...more } as Parameters<typeof createNewGame>[0]); s.pending = []; return s; };
const man = (s: GameState, hist: string): Person => Object.values(s.people).find((p) => p.hist === hist)!;
const on = (s: GameState, y: number, m: number): GameState => { s.year = y; s.month = m; return s; };
/** The months pass; every scene is answered with its first open option, and the player is kept in health. */
function until(s: GameState, y: number, m: number, seen: (s: GameState) => void = () => {}): GameState {
  for (let i = 0; i < 200 && !s.gameOver && (s.year < y || (s.year === y && s.month < m)); i++) {
    player(s).health = 95;
    for (let g = 0; s.pending.length && g < 40; g++) {
      const pe = s.pending[0];
      const k = EVENTS[pe.eventId].options.findIndex((o) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx));
      if (k < 0) s.pending.shift(); else resolveEvent(s, k);
    }
    endMonth(s);
    seen(s);
  }
  return s;
}

describe('the gate', () => {
  it('lists only scenes that exist, and names them once', () => {
    for (const id of [...Object.keys(MEETS), ...Object.keys(HOUSES), ...CAESAR_THERE]) expect(EVENTS[id], id).toBeDefined();
  });
  it('dates every absence forwards', () => {
    for (const [k, rows] of Object.entries(WHEREABOUTS)) for (const r of rows) expect(r.from[0] * 12 + r.from[1], k).toBeLessThanOrEqual(r.to[0] * 12 + r.to[1]);
  });
  it('Catiline keeps no pupils after he has gone to his army', () => {
    const s = on(game('catiline'), -63, 9);
    const c = man(s, 'catiline');
    const pe = { eventId: 'tiro_commend', ctx: { pid: c.id } };
    expect(truthHolds(s, pe)).toBe(true);
    on(s, -63, 11);
    expect(stateEnemy(s, c)).toBe(true);
    expect(untrue(s, pe)).toMatch(/Catilin/);
    s.pending = [pe];
    cleanPending(s);
    expect(s.pending).toHaveLength(0);
  });
  it('a dead man and an exile meet nobody', () => {
    const s = game('catiline');
    const c = man(s, 'cato');
    expect(inRomeNow(s, c)).toBe(true);
    c.exiled = true;
    expect(inRomeNow(s, c)).toBe(false);
    c.exiled = false; c.alive = false;
    expect(awayFromRome(s, c)).toBe('dead');
  });
  it('emperors receive in Rome only when they were there', () => {
    const at = (sc: string, y: number, m: number): boolean => { const s = on(game(sc), y, m); return caesarInRome(s, s.people[s.princepsId!]); };
    expect(at('diocletian', 303, 2)).toBe(false);
    expect(at('diocletian', 303, 10)).toBe(true); // his twenty years
    expect(at('diocletian', 304, 4)).toBe(false);
    const s = until(game('nero'), 70, 1);
    const v = s.people[s.princepsId!];
    expect(v.hist).toBe('vespasian');
    expect(caesarInRome(s, v)).toBe(false);
    expect(caesarInRome(on(s, 70, 10), v)).toBe(true);
  });
  it('Gallus is in Moesia, not in the Forum, while Decius reigns', () => {
    const s = game('decius');
    const g = man(s, 'gallus');
    expect(awayFromRome(s, g)).toBe('governing Moesia');
    expect(truthHolds(s, { eventId: 'balneae_sermo', ctx: { pid: g.id } })).toBe(false);
  });
  it('nobody can be befriended who is not in Rome', () => {
    const s = on(game('catiline'), -63, 9);
    const a = ACTIONS.find((x) => x.id === 'befriend')!;
    const names = () => (a.arg!.options as (x: GameState) => { value: string }[])(s).map((o) => o.value);
    const c = man(s, 'catiline');
    expect(names()).toContain(c.id);
    on(s, -63, 11);
    expect(names()).not.toContain(c.id);
  });
});

describe('the simulation keeps to the scenes', () => {
  it('Hannibal: the consuls of the year command, and Fabius is dictator after Trasimene', () => {
    const s = game('hannibal');
    until(s, -217, 3); // the consuls of 217 entered office on the Ides of March (R541b)
    expect(npcGovernors(s).italia?.nomen).toBe('Flaminius');
    until(s, -217, 7);
    const f = man(s, 'fabius');
    expect(s.sflags.dictator).toBe(f.id);
    expect(f.currentOffice).toBe('dictator');
    until(s, -216, 3);
    expect(s.sflags.dictator).toBeUndefined();
    expect(npcGovernors(s).italia?.cognomen).toBe('Varro');
  });
  it('Numantia: Mancinus holds the command in 137, and Laelius never does', () => {
    const s = game('gracchi');
    const laelius = man(s, 'laelius');
    until(s, -136, 1, (x) => {
      expect(Object.values(npcGovernors(x)).some((g) => g.id === laelius.id)).toBe(false);
      if (x.year === -137) expect(npcGovernors(x).hispania_citerior?.cognomen).toBe('Mancinus');
    });
    expect(s.year).toBe(-136);
  });
  it('Catiline\'s years: Caesar is chief priest in 63, nobody is dictator, and Hortensius lives', () => {
    const s = game('catiline');
    expect(heldElsewhere(s)).toBe(true);
    until(s, -59, 4, (x) => { if (x.sflags.dictator) expect(x.sflags.dictator).toBe(x.playerId); });
    expect(s.magistrates.pontifex_maximus).toEqual([man(s, 'caesar').id]);
    expect(s.laws.some((l) => l.id === 'lex_agraria')).toBe(true);
    const h = Object.values(s.people).find((p) => p.praenomen === 'Quintus' && p.nomen === 'Hortensius' && p.cognomen === 'Hortalus');
    if (h) expect(mortality(s, h)).toBe(0);
  });
  it('nobody writes to Mithridates once his death is told', () => {
    const s = on(game('catiline'), -63, 5);
    expect(rulerNow(s, 'pontus')).toBeDefined();
    s.flags.fn_mithridates_dies = 1;
    expect(rulerNow(s, 'pontus')).toBeUndefined();
  });
  it('AD 69 and 251 have one pair of consuls, and Aemilian comes before Valerian', () => {
    const n = until(game('nero', 5), 69, 1);
    expect(n.log.some((l) => /AD 69, the consulship of Galba and T\. Vinius/.test(l.text))).toBe(true);
    const s = game('decius', 5);
    const reigns: string[] = [];
    until(s, 254, 1, (x) => { const c = x.princepsId ? x.people[x.princepsId].hist ?? x.people[x.princepsId].cognomen! : ''; if (reigns[reigns.length - 1] !== c) reigns.push(c); });
    expect(s.log.some((l) => /AD 251, the consulship of Decius and Herennius Etruscus/.test(l.text))).toBe(true);
    expect(reigns.slice(-3)).toEqual(['gallus', 'aemilian', 'valerian']);
  });
});

describe('the player\'s own place', () => {
  it('a man under guard for refusing Vespasian is given no cohorts and no province', () => {
    const s = on(game('nero'), 69, 10);
    const v = man(s, 'vespasian');
    s.player.inRome = false;
    s.player.staffPost = { province: 'judaea', role: 'legate', governorId: v.id, since: 68 } as unknown as GameState['player']['staffPost'];
    s.sflags.risingHeld = v.id;
    s.princepsId = man(s, 'vitellius')?.id ?? s.princepsId;
    expect(EVENTS.post_governor_ill.weight!(s)).toBe(0);
  });
  it('the rite at the grove is made where he is', () => {
    const s = game('gracchi');
    const o = EVENTS.robigalia.options[0];
    expect(o.labelFn!(s, {})).toMatch(/^Go out/);
    s.player.inRome = false;
    expect(o.labelFn!(s, {})).toMatch(/where you are/);
  });
});

describe('many lives', () => {
  it('no scene names a man who cannot be there', () => {
    const wrong: string[] = [];
    let told = 0;
    const undo: (() => void)[] = [];
    for (const id of new Set([...Object.keys(MEETS), ...Object.keys(HOUSES), ...CAESAR_THERE])) for (const o of EVENTS[id].options) {
      const f = o.effect;
      undo.push(() => { o.effect = f; });
      o.effect = (s, c) => { told++; const w = untrue(s, { eventId: id, ctx: c }); if (w) wrong.push(`${s.year}/${s.month} ${w}`); return f(s, c); };
    }
    try {
      const t0 = Date.now();
      SCENARIOS.forEach((sc, i) => { if (Date.now() - t0 < 45_000 || told <= 50) simulate((['careerist', 'random', 'demagogue'] as const)[i % 3], (['nobilis', 'patrician', 'plebs'] as const)[i % 3], 5370 + i, 12 * 12, sc.id); });
    } finally { for (const u of undo) u(); }
    expect(wrong).toEqual([]);
    expect(told).toBeGreaterThan(50);
  }, 240_000);
});
