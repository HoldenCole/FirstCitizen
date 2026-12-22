import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { cleanPending, EVENTS, resolveEvent } from '../src/engine/events';
import { beginBattle } from '../src/engine/battle';
import * as fx from '../src/engine/effects';
import { digest, foeLook, goesOn, stageAsk, stageEnd, stageView, voters, type StageView } from '../src/engine/stage';
import { EDGE, openStages } from '../src/engine/stageBeats';
import { plateKey, stagePlate } from '../src/ui/stageArt';
import { dated, outOfYear } from '../src/data/datedThings';
import type { GameState } from '../src/engine/types';

const game = (o: Record<string, unknown> = {}): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', cognomen: 'Varro', background: 'nobilis', seed: 7, scenario: 'gracchi', ...o } as never);
const recruit = (): GameState => {
  const s = game({ background: 'miles', startAge: 19 });
  const prov = s.player.soldier!.province;
  s.world.wars = [{ id: 'w1', name: 'the Celtiberians', province: prov, enemyStrength: 50, progress: 10, severity: 2, startedYear: s.year } as never];
  return s;
};
const ENEMIES_OF_ROME = [['Hannibal of Carthage', 'punic'], ['the slave army of Spartacus', 'slaves'], ['King Decebalus of Dacia', 'dacians'], ['the Parthians', 'mailed'], ['the Persians', 'mailed'], ['Mithridates of Pontus', 'pikes'], ['Jugurtha of Numidia', 'riders'], ['the Italian allies', 'romans'], ['the Celtiberians', 'hillmen'], ['the Cimbri and Teutones', 'tribes'], ['King Cniva of the Goths', 'tribes'], ['the Gallic tribes', 'tribes']];
const ids = (s: GameState) => s.pending.map((p) => p.eventId);
const show = (s: GameState) => { cleanPending(s); openStages(s); return stageView(s, s.pending[0])!; };

describe('the first steps', () => {
  it('a small fight has two steps and a named battle three; asking twice changes nothing', () => {
    const s = recruit();
    s.pending = [{ eventId: 'soldier_fight', ctx: { war: 'w1', scene: 5, say: 0 } }];
    openStages(s); openStages(s);
    expect(ids(s)).toEqual(['stage_stand', 'soldier_fight']);
    s.pending = [{ eventId: 'soldier_battle', ctx: { war: 'w1', scene: 5, say: 0 } }];
    openStages(s); openStages(s);
    expect(ids(s)).toEqual(['stage_stand', 'stage_shock', 'soldier_battle']);
    expect(s.pending.map((p) => stageAsk(s, p)?.step)).toEqual([1, 2, 3]);
  });
  it('the steps of one affair stay on one stage, and the scene opens with the press and not the field again', () => {
    const s = recruit();
    s.pending = [{ eventId: 'soldier_fight', ctx: { war: 'w1', scene: 5, say: 0 } }];
    const first = show(s);
    const opening = EVENTS.stage_stand.text(s, s.pending[0].ctx).split('\n')[0];
    resolveEvent(s, 0);
    const second = show(s);
    expect(goesOn(first, second)).toBe(true);
    expect(plateKey(first)).toBe(plateKey(second));
    expect(EVENTS.soldier_fight.text(s, s.pending[0].ctx)).not.toContain(opening);
  });
  it('a check won or lost moves the odds that the next hint shows, and only those of that scene', () => {
    for (const want of [EDGE, -EDGE]) {
      let done = false;
      for (let seed = 1; seed < 60 && !done; seed++) {
        const s = recruit(); s.rng = seed * 7919;
        s.pending = [{ eventId: 'soldier_fight', ctx: { war: 'w1', scene: 5, say: 0 } }];
        openStages(s);
        const plain = fx.checkChance(s, 'martial', 7);
        resolveEvent(s, 1); cleanPending(s);
        if (Number(s.pending[0].ctx.edge) !== want) continue;
        done = true;
        expect(fx.checkChance(s, 'martial', 7)).toBeCloseTo(plain + want / 100, 6);
        resolveEvent(s, 0);
        expect(s.flags.stageEdge).toBeUndefined();
      }
      expect(done).toBe(true);
    }
  });
  it('one answer of every first step to a fight leaves the odds alone, and up and down are the same size', () => {
    for (const id of ['stage_stand', 'stage_shock', 'stage_wing', 'stage_road', 'stage_dawn', 'stage_bier']) {
      const s = recruit();
      const hints = EVENTS[id].options.map((o) => o.hint!(s, {}));
      expect(hints.some((h) => h.includes('does not change the odds')), id).toBe(true);
      for (const h of hints.filter((x) => x.includes('check'))) expect(h, id).toMatch(/\+5%; otherwise −5%/);
    }
  });
  it('a triumph goes from the gate to the Capitol, and its verses are sung once', () => {
    const s = game({ startAge: 44 });
    s.pending = [{ eventId: 'triumph', ctx: { verse: 0 } }];
    show(s);
    expect(ids(s)).toEqual(['stage_gate', 'stage_way', 'triumph']);
    const before = s.player.triumphs;
    resolveEvent(s, 0); show(s);
    expect(EVENTS.stage_way.text(s, s.pending[0].ctx)).toContain('bald adulterer');
    resolveEvent(s, 1); show(s);
    expect(EVENTS.triumph.text(s, s.pending[0].ctx)).not.toContain('bald adulterer');
    resolveEvent(s, 0);
    expect(s.player.triumphs).toBe(before + 1);
  });
  it('a small child is buried quietly, in the ordinary window', () => {
    const s = game();
    s.pending = [{ eventId: 'death_in_family', ctx: { rel: 'son', name: 'Gaius', age: 3 } }];
    expect(stageAsk(s, s.pending[0])).toBeUndefined();
    openStages(s);
    expect(ids(s)).toEqual(['death_in_family']);
  });
  it('every first step reads whole and answers in every age', () => {
    for (const scenario of ['hannibal', 'gracchi', 'nero', 'decius', 'constantine']) {
      const make = () => {
        const s = game({ scenario, startAge: 40 }), other = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
        s.player.money = 50_000; s.player.inRome = true;
        s.player.staffPost = { province: 'asia', governorId: other.id, role: 'tribune', untilYear: s.year + 1 } as never;
        s.world.wars = [{ id: 'w1', name: 'the Celtiberians', province: 'asia', enemyStrength: 50, progress: 10, severity: 2, startedYear: s.year } as never];
        return { s, other };
      };
      const o = make().other;
      const mains: [string, Record<string, string | number>][] = [['staff_battle', { say: 0 }], ['tribune_skirmish', { say: 0 }], ['triumph', { verse: 1 }], ['death_in_family', { rel: 'mother', name: 'Cornelia', age: 60 }],
        ['succession', { deceased: 'Gaius Valerius', age: 60, funeral: 1000 }], ['tiro_funeral', { pid: o.id, o: 0, son: 1 }]];
      for (const [id, ctx] of mains) for (let k = 0; k < 3; k++) {
        const { s } = make();
        s.pending = [{ eventId: id, ctx: { ...ctx, ...(id === 'succession' ? { heirId: s.playerId } : {}) } }];
        for (let guard = 0; guard < 4 && (cleanPending(s), openStages(s), s.pending[0]); guard++) {
          const pe = s.pending[0], ev = EVENTS[pe.eventId], v = stageView(s, pe);
          expect(v, `${scenario} ${pe.eventId}`).toBeDefined();
          const said = [ev.title(s, pe.ctx), ev.text(s, pe.ctx), v!.says, v!.place, v!.against, ...ev.options.map((x) => x.hint?.(s, pe.ctx) ?? '')];
          const i = ev.options[k] && !ev.options[k].blocked?.(s, pe.ctx) ? k : 0;
          said.push(resolveEvent(s, i));
          if (pe.eventId.startsWith('stage_')) expect(outOfYear(dated(said.join('\n'), s.year), s.year).map((d) => d.re.source), `${scenario} ${pe.eventId}`).toEqual([]);
          expect(said.join('\n'), `${scenario} ${pe.eventId}`).not.toMatch(/undefined|NaN|\[object/);
        }
        expect(s.pending.some((p) => p.eventId === id), `${scenario} ${id}`).toBe(false);
      }
    }
  });
  it('a first step whose decisive scene is gone goes too', () => {
    const s = recruit();
    s.pending = [{ eventId: 'soldier_fight', ctx: { war: 'w1', scene: 5, say: 0 } }];
    openStages(s);
    s.pending = s.pending.slice(0, 1);
    cleanPending(s);
    expect(ids(s)).toEqual([]);
  });
});

describe('what stands on the stage', () => {
  it('a general\'s battle, step by step, ends with the tide run out', () => {
    const s = game({ startAge: 44 });
    s.world.wars = [{ id: 'w1', name: 'the Celtiberians', province: 'hispania_citerior', enemyStrength: 40, progress: 10, severity: 2, startedYear: s.year } as never];
    s.player.command = { province: 'hispania_citerior', legions: 4, loyalty: 70, untilYear: s.year + 1, extorted: 0, war: 'w1', months: 6, campaign: { supply: 60, advance: 30 } } as never;
    s.player.inRome = false;
    s.pending = []; beginBattle(s);
    for (let i = 1; i <= 3; i++) {
      const v = show(s), pe = s.pending[0], was = digest(s);
      expect([v.kind, v.step, v.of]).toEqual(['battle', i, 3]);
      resolveEvent(s, 0);
      const end = stageEnd(s, v, pe, was);
      if (i < 3) expect(end.won).toBeUndefined();
      else { expect(end.won).toBe(s.stats.battlesWon > was.battles ? 'won' : 'lost'); expect(end.view.tide).toBeCloseTo(end.won === 'won' ? 0.9 : 0.1); }
    }
  });
  it('knows each enemy by his look', () => {
    for (const [name, look] of ENEMIES_OF_ROME) expect(foeLook(name), name).toBe(look);
  });
  it('the emperor hears a great charge in his hall when the juries are gone; before that the jurors sit in the Forum', () => {
    for (const [scenario, set, unit] of [['social', 'forum', 'votes'], ['constantine', 'hall', 'mind']]) {
      const s = game({ scenario, startAge: 40 });
      const foe = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
      s.player.trial = { id: 't', charge: 'repetundae', prosecutorId: foe.id, defendantId: s.playerId, playerRole: 'defendant', month: s.month, year: s.year, strength: 50, prepared: 1 };
      s.pending = [{ eventId: 'trial_day', ctx: {} }];
      const v = show(s);
      expect([v.look.set, v.unit]).toEqual([set, unit]);
      expect(v.them[0].id).toBe(foe.id);
    }
  });
  it('193 centuries, 35 tribes, and the count follows the chance', () => {
    const s = game({ startAge: 42 });
    const sum = (office: string, p: number, k: 'n' | 'yours') => voters(s, office, p).reduce((a, g) => a + g[k], 0);
    expect(sum('consul', 0.5, 'n')).toBe(193);
    expect(sum('quaestor', 0.5, 'n')).toBe(35);
    expect(Math.abs(sum('consul', 0.6, 'yours') / 193 - 0.6)).toBeLessThan(0.06);
    expect(sum('consul', 0, 'yours')).toBe(0);
    expect(sum('consul', 1, 'yours')).toBe(193);
  });
  it('a Christian house buries its dead without a pyre or masks', () => {
    const s = game({ scenario: 'decius', faith: 'christian' });
    s.pending = [{ eventId: 'death_in_family', ctx: { rel: 'mother', name: 'Cornelia', age: 60 } }];
    const v = show(s);
    expect([v.look.rite, v.look.burns, v.look.woman]).toEqual(['christian', false, true]);
  });
  it('any event may ask for the stage', () => {
    const s = game();
    const was = EVENTS.stage_gate.stage;
    EVENTS.stage_gate.stage = { kind: 'battle', step: 2, of: 3, title: 'Cannae', ground: 'river', foe: 'punic', tide: 0.3 };
    try {
      const v = stageView(s, { eventId: 'stage_gate', ctx: {} })!;
      expect([v.kind, v.step, v.of, v.title, v.look.ground, v.look.foe, v.tide]).toEqual(['battle', 2, 3, 'Cannae', 'river', 'punic', 0.3]);
    } finally { EVENTS.stage_gate.stage = was; }
  });
});

describe('the plates', () => {
  const base: StageView = { kind: 'battle', step: 1, of: 2, title: '', place: '', us: [{ id: 'a', role: '' }], them: [], against: '', tide: 0.5, unit: 'line', groups: [], says: '',
    look: { ground: 'plain', foe: 'tribes', age: 'cohort', set: 'forum', rite: 'plain', winter: false, elephants: false, horse: false, woman: false, burns: true, year: -60 } };
  const looks: [StageView['kind'], Partial<StageView['look']>][] = [
    ...(['plain', 'hills', 'river', 'forest', 'walls', 'pass'] as const).map((ground) => ['battle', { ground }] as [StageView['kind'], Partial<StageView['look']>]),
    ...(['tribes', 'dacians', 'riders', 'mailed', 'pikes', 'punic', 'romans', 'hillmen', 'slaves'] as const).map((foe) => ['battle', { foe }] as [StageView['kind'], Partial<StageView['look']>]),
    ['trial', {}], ['trial', { set: 'hall', year: 300 }], ['election', { set: 'campus' }], ['election', { set: 'curia' }], ['election', { set: 'night' }],
    ['triumph', {}], ['triumph', { horse: true }], ['funeral', { rite: 'noble' }], ['funeral', { set: 'road' }], ['funeral', { rite: 'christian', year: 250, set: 'road' }], ['funeral', { set: 'house' }],
  ];
  it('every one draws, without a hole in it, each from its own facts, and the same way twice', () => {
    const seen = new Set<string>();
    for (const [kind, look] of looks) {
      const v = { ...base, kind, look: { ...base.look, ...look } }, art = stagePlate(v);
      expect(art, JSON.stringify(look)).not.toMatch(/NaN|undefined|null|Infinity/);
      for (const [, id] of art.matchAll(/href="#([^"]+)"/g)) expect(art).toContain(`id="${id}"`);
      expect(stagePlate(v)).toBe(art);
      seen.add(art);
    }
    expect(seen.size).toBeGreaterThanOrEqual(looks.length - 2); // the plain field and the tribes are the ground of both lists
  });
});
