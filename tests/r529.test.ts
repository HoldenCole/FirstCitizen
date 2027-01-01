import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { cleanPending, EVENTS, resolveEvent } from '../src/engine/events';
import { ARCS } from '../src/engine/arcs';
import { player, age } from '../src/engine/util';
import { absMonth } from '../src/engine/courts';
import { killPerson, relationLabel } from '../src/engine/family';
import { soldierMonthly, doFight } from '../src/engine/soldier';
import { loseComrade, contuberniumMonthly, FALLEN, KIN } from '../src/engine/contubernium';
import { cladesMonthly, CLADES } from '../src/engine/clades';
import { botMonth } from '../src/sim/bots';
import type { GameState } from '../src/engine/types';

const soldier = (seed = 3, scenario = 'gracchi'): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'miles', seed, scenario });
  s.pending = [];
  return s;
};
const ids = (s: GameState) => s.pending.map((p) => p.eventId);
/** Answer the scene at the head of the queue with the first option that is not blocked (or the one asked for). */
function answer(s: GameState, label?: RegExp): string {
  const pe = s.pending[0];
  const ev = EVENTS[pe.eventId];
  const i = label ? ev.options.findIndex((o) => label.test(o.label)) : ev.options.findIndex((o) => !o.blocked?.(s, pe.ctx));
  expect(i, `${pe.eventId} ${label}`).toBeGreaterThanOrEqual(0);
  return resolveEvent(s, i);
}

describe('a tentmate dies on screen', () => {
  it('a lost day takes a tentmate, and his death is a scene with how it happened', () => {
    const s = soldier();
    const sol = s.player.soldier!;
    const before = [...sol.comrades];
    const dead = loseComrade(s, 'battle', before[1], 'at the ford');
    expect(dead).toBe(before[1]);
    expect(sol.comrades).not.toContain(dead);
    expect(sol.comrades.length).toBe(3);
    expect(ids(s)).toEqual(['contub_fallen']);
    const pe = s.pending[0];
    const text = EVENTS.contub_fallen.text(s, pe.ctx);
    expect(text).toContain(dead.split(',')[0]);
    expect(EVENTS.contub_fallen.title(s, pe.ctx)).toBe('A Tentmate Falls');
  });

  it('a vow to carry him home comes due when he leaves the legions', () => {
    const s = soldier();
    loseComrade(s, 'fever');
    const name = String(s.pending[0].ctx.name);
    expect(EVENTS.contub_fallen.title(s, s.pending[0].ctx)).toBe('Fever in the Tent');
    answer(s, /carry him home/);
    expect(s.sflags.contubAshes?.startsWith(name)).toBe(true);
    delete s.player.soldier;
    s.player.inRome = true;
    s.year += 2;
    contuberniumMonthly(s);
    expect(ids(s)).toContain('contub_home');
    expect(EVENTS.contub_home.text(s, {})).toContain(name.split(',')[0]);
    s.player.money = 500; // a share of 150 is not given out of an empty purse (engine/purse.ts, R545e)
    const m0 = s.player.money;
    const out = answer(s, /share of the spoils/);
    expect(s.player.money).toBe(m0 - 150);
    expect(out).toMatch(/\+2 Clients/);
    expect(s.sflags.contubAshes).toBeUndefined();
  });

  it('a vow of vengeance is paid in the next fight won going forward', () => {
    const s = soldier();
    loseComrade(s, 'battle');
    answer(s, /avenge/);
    expect(s.sflags.contubAvenge).toBeTruthy();
    player(s).stats.martial = 25;
    let out = '';
    for (let i = 0; i < 20 && s.sflags.contubAvenge; i++) out = doFight(s, { scene: 0 }, 'forward');
    expect(out).toContain(`Renown +${FALLEN.avenge.renown}`);
    expect(s.sflags.contubAvenge).toBeUndefined();
  });

  it('the cudgels leave a grudge that comes back when the vine-staff is yours', () => {
    const s = soldier();
    loseComrade(s, 'flogged');
    const ctx = s.pending[0].ctx;
    // only the choices that fit a man beaten to death by his own legion are shown
    const shown = EVENTS.contub_fallen.options.filter((o) => !o.hidden?.(s, ctx)).map((o) => o.label);
    expect(shown).toContain('Remember the name of the centurion who asked for it.');
    expect(shown).not.toContain('Swear to avenge him.');
    answer(s, /centurion/);
    expect(s.sflags.contubGrudge).toBe(String(ctx.centurion));
    s.player.soldier!.rank = 3;
    for (let i = 0; i < 200 && !ids(s).includes('contub_grudge'); i++) contuberniumMonthly(s);
    expect(ids(s)).toContain('contub_grudge');
    s.pending = [{ eventId: 'contub_grudge', ctx: {} }];
    answer(s, /keep him alive/);
    expect(s.sflags.contubGrudge).toBeUndefined();
    expect(s.player.houseHistory.some((h) => h.includes('spared a sleeper'))).toBe(true);
  });

  it('taking in his woman and boy costs every month and ends with the boy grown', () => {
    const s = soldier();
    loseComrade(s, 'battle');
    s.pending[0].ctx.kin = 'wife';
    answer(s, /woman and his boy/);
    const m0 = s.player.money;
    contuberniumMonthly(s);
    expect(s.player.money).toBe(m0 - FALLEN.widow.cost);
    s.flags.contubOrphanUntil = absMonth(s);
    contuberniumMonthly(s);
    expect(s.flags.contubOrphanUntil).toBeUndefined();
    expect(s.log.some((l) => l.text.includes('is grown'))).toBe(true);
  });
});

describe('a death in the house is a scene', () => {
  const house = (): GameState => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 11, scenario: 'catiline' });
    s.pending = [];
    player(s).birthYear = s.year - 35;
    return s;
  };
  it('a wife dies: how it happened, the dowry and the epitaph', () => {
    const s = house();
    const pc = player(s);
    let wife = pc.spouseId ? s.people[pc.spouseId] : undefined;
    if (!wife) { wife = Object.values(s.people).find((p) => p.gender === 'f' && p.alive && p.familyId !== s.playerFamilyId && age(s, p) >= 18)!; pc.spouseId = wife.id; wife.spouseId = pc.id; wife.familyId = s.playerFamilyId; }
    expect(relationLabel(s, wife)).toBe('wife');
    killPerson(s, wife);
    expect(ids(s)).toEqual(['contub_kin']);
    const ctx = s.pending[0].ctx;
    expect(EVENTS.contub_kin.title(s, ctx)).toBe('Your Wife');
    const text = EVENTS.contub_kin.text(s, ctx);
    expect(text).toMatch(/is dead/);
    expect(text.split('\n\n')[1].length).toBeGreaterThan(40); // how it happened
    const shown = EVENTS.contub_kin.options.filter((o) => !o.hidden?.(s, ctx)).map((o) => o.label);
    expect(shown.length).toBe(4); // and one more, by what was between them (R542, engine/exitus.ts)
    expect(shown.slice(0, 3)).toEqual(['Write her epitaph yourself, and set it up by the road.', 'Send her dowry back to her father\'s house.', 'Keep the dowry, as the law allows a man with children.']);
    s.player.money = 10_000;
    answer(s, /epitaph/);
    expect(s.player.money).toBe(10_000 - KIN.epitaph);
    expect(s.player.houseHistory.at(-1)).toContain('She kept the house');
  });
  it('an uncle keeps the plain Mourning, and a distant death stays in the log', () => {
    const s = house();
    const fam = Object.values(s.people).find((p) => p.alive && p.familyId === s.playerFamilyId && p.id !== s.playerId && !['wife', 'son', 'daughter', 'brother', 'sister', 'father', 'mother'].includes(relationLabel(s, p)));
    if (fam) { killPerson(s, fam); expect(ids(s)).toEqual(['death_in_family']); }
    s.pending = [];
    const stranger = Object.values(s.people).find((p) => p.alive && p.familyId !== s.playerFamilyId && p.dignitas < 100)!;
    killPerson(s, stranger);
    expect(ids(s)).toEqual([]);
  });
});

describe('the great defeats, from the line', () => {
  const at = (key: string, scenario: string, seed = 5): GameState => {
    const s = soldier(seed, scenario);
    const d = CLADES[key];
    s.year = d.year; s.month = d.month ?? 5;
    s.player.soldier!.province = d.prov;
    return s;
  };
  it('every disaster has three beats or more, shown as crisis scenes, each with its own options', () => {
    for (const d of Object.values(CLADES)) {
      for (const n of [1, 2, 3]) {
        const ev = EVENTS[`clades_${d.key}_${n}`];
        expect(ev, `${d.key} ${n}`).toBeTruthy();
        expect(ev.arc?.id).toBe(`clades_${d.key}`);
        expect(ARCS[ev.arc!.id].title).toBe(d.title);
        expect(ev.options.length).toBe(3);
        expect(ev.options.map((o) => o.label)).not.toContain('Hold your place in the line.');
      }
    }
  });
  it('Mancinus: the lost day in the fog becomes the set piece, not the fight menu, and its last beat comes a year on', () => {
    const s = at('mancinus', 'gracchi');
    s.pending = [{ eventId: 'soldier_fight', ctx: { war: 'w1', hw: 'numantia', ch: 'treaty', good: 0 } }, { eventId: 'capt_rout', ctx: { hw: 'numantia', ch: 'treaty' } }];
    cladesMonthly(s);
    expect(ids(s)).toEqual(['clades_mancinus_1']);
    expect(EVENTS.clades_mancinus_1.text(s, s.pending[0].ctx)).toContain('Nobilior');
    answer(s, /Carry a lame/);
    expect(ids(s)[0]).toBe('clades_mancinus_2');
    expect(EVENTS.clades_mancinus_2.text(s, s.pending[0].ctx)).toContain('twenty thousand');
    answer(s, /quaestor/);
    expect(ids(s)[0]).toBe('clades_mancinus_feast');
    answer(s, /incense/);
    expect(s.player.houseHistory.at(-1)).toContain('Numantia');
    s.pending = [];
    s.year += 1;
    cladesMonthly(s);
    expect(ids(s)).toContain('clades_mancinus_3');
    expect(EVENTS.clades_mancinus_3.text(s, {})).toContain('one man\'s blood');
  });
  it('a day Rome won keeps the fight, as a battle scene', () => {
    const s = at('mancinus', 'gracchi');
    s.pending = [{ eventId: 'soldier_fight', ctx: { war: 'w1', hw: 'numantia', ch: 'treaty', good: 1 } }];
    cladesMonthly(s);
    expect(ids(s)).toEqual(['soldier_battle']);
    expect(EVENTS.soldier_battle.arc?.id).toBe('clades_battle');
    expect(EVENTS.soldier_battle.title(s, s.pending[0].ctx)).toBe('Trapped in the Fog');
    expect(EVENTS.capt_rout.arc).toBeTruthy();
  });
  it('Arausio, Carrhae, Abritus and Cannae take over their lost days; each walks through to the end or to death or capture', () => {
    const cases: [string, string, string, string][] = [['arausio', 'gracchi', 'cimbri', 'arausio'], ['carrhae', 'catiline', 'carrhae', 'carrhae'], ['abritus', 'decius', 'goths', 'abritus'], ['cannae', 'hannibal', 'hannibal', 'cannae']];
    for (const [key, sc, hw, ch] of cases) {
      for (let seed = 1; seed <= 4; seed++) {
        const s = at(key, sc, seed);
        s.pending = [{ eventId: 'soldier_fight', ctx: { war: 'w', hw, ch, good: 0 } }];
        cladesMonthly(s);
        expect(ids(s)[0], key).toBe(`clades_${key}_1`);
        let steps = 0;
        while (s.pending.length && s.pending[0].eventId.startsWith(`clades_${key}`) && steps < 6) { answer(s); steps++; }
        expect(steps).toBeGreaterThanOrEqual(1);
        const first = s.playerId; const over = !player(s).alive || s.playerId !== first || !s.player.soldier || !!s.sflags.capt || steps === 3;
        expect(over, key).toBe(true);
      }
    }
  });
  it('Cannae: a man who cuts his way out is held for the Senate\'s decree', () => {
    const s = at('cannae', 'hannibal');
    s.pending = [{ eventId: 'clades_cannae_3', ctx: { prep: 1 } }];
    player(s).stats.martial = 25;
    answer(s, /Tuditanus/);
    expect(s.flags.cannRanks).toBe(1);
  });
  it('Teutoburg comes on its date to a soldier of the Rhine, and surrender makes him a captive of the Cherusci', () => {
    const s = at('varus', 'nero');
    s.player.soldier!.rank = 0;
    cladesMonthly(s);
    expect(ids(s)[0]).toBe('clades_varus_1');
    expect(EVENTS.clades_varus_1.text(s, {})).toContain('Segestes');
    answer(s, /guide/);
    answer(s, /Burn the wagons/);
    expect(ids(s)[0]).toBe('clades_varus_3');
    answer(s, /Ceionius/);
    expect(s.sflags.capt).toBe('varus');
    expect(s.log.some((l) => l.text.includes('give me back my legions'))).toBe(true);
  });
});

describe('the end of a war he was in', () => {
  it('is a scene when it ends, won or lost', () => {
    const s = soldier();
    s.world.wars = [{ id: 'wx', name: 'the Sardinians', province: s.player.soldier!.province, enemyStrength: 50, startedYear: s.year, progress: -60, severity: 2 }];
    cladesMonthly(s);
    expect(s.sflags.cladesWar).toBe('wx');
    s.world.wars = [];
    s.pending = [];
    cladesMonthly(s);
    expect(ids(s)).toEqual(['clades_war_end']);
    const ctx = s.pending[0].ctx;
    expect(EVENTS.clades_war_end.title(s, ctx)).toBe('The War Is Lost');
    expect(EVENTS.clades_war_end.text(s, ctx)).toContain('the Sardinians');
    expect(EVENTS.clades_war_end.arc).toBeTruthy();
    const shown = EVENTS.clades_war_end.options.filter((o) => !o.hidden?.(s, ctx));
    expect(shown.length).toBe(3);
  });
});

describe('a soldier\'s life with the new scenes', () => {
  it('bot lives in the ranks see tentmates die as scenes, without crashing', () => {
    let fallen = 0;
    for (let seed = 1; seed <= 12; seed++) { // in about a third of these lives one dies
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'miles', seed: 7700 + seed, scenario: 'gracchi' });
      const first = s.playerId;
      for (let m = 0; m < 12 * 8 && !s.gameOver && s.playerId === first; m++) {
        cleanPending(s); // as the game does before it shows one (ui/App.tsx)
        fallen += s.pending.filter((p) => p.eventId === 'contub_fallen').length;
        for (const p of s.pending) {
          const ev = EVENTS[p.eventId];
          if (!ev) continue;
          const t = ev.text(s, p.ctx);
          expect(t).not.toMatch(/undefined|NaN|\[object/);
        }
        botMonth(s, 'careerist');
      }
    }
    expect(fallen).toBeGreaterThan(0);
  }, 200_000);
  it('soldierMonthly runs the new hooks for a man not in the ranks', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 2, scenario: 'catiline' });
    expect(() => soldierMonthly(s)).not.toThrow();
  });
});
