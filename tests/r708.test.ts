// Round 708: Actium, January 27 BC and 23 BC; the men history still needs; scenes of one day that remember each other;
// careers and small dates.
import { describe, expect, it } from 'vitest';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { POST_BY_ID } from '../src/engine/imperial';
import { fastiOnRails } from '../src/engine/fasti';
import { figure } from '../src/engine/timeline';
import { neededByHistory, neededWhy } from '../src/engine/historyLock';
import { prosecutionTargets, scheduleTrial, dropDeadTrial } from '../src/engine/courts';
import { governorOf } from '../src/engine/provstate';
import { player } from '../src/engine/util';
import { awayScene } from '../src/ui/places';
import type { GameState } from '../src/engine/types';

interface Run { s: GameState; days: string[]; texts: Record<string, string>; order: string[]; needed: Record<string, string | undefined>; gov?: string }
/** From 63 BC to 23, a man who keeps his head down unless told otherwise. */
function play(pick: Record<string, number>, o: { senator?: boolean; post?: boolean; until?: number } = {}): Run {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed: 6, scenario: 'catiline' });
  const r: Run = { s, days: [], texts: {}, order: [], needed: {} };
  const seen = new Set<unknown>();
  for (let m = 0; m < 520 && s.year <= (o.until ?? -23); m++) {
    const pc = player(s);
    pc.health = 100; s.player.stress = 0; s.player.money = Math.max(s.player.money, 200_000);
    if (s.year >= -34) pc.birthYear = s.year - 32; // he does not die of his years before they come
    delete s.player.trial; delete s.player.candidacy; delete s.player.staffPost; delete s.player.command; delete s.player.post; delete s.player.soldier;
    if (!pc.exiled) s.player.inRome = true;
    if (s.year >= -33) pc.senator = !!o.senator && !pc.exiled;
    if (o.post && s.year >= -32 && !pc.exiled) { s.player.inRome = false; s.player.soldier = { rank: 0, bond: 30, regard: 40, province: 'gallia_transalpina', comrades: [], role: 'line', renown: 0, campaigns: 0, wounds: 0, enlistedYear: -34, lastFight: -999 } as unknown as GameState['player']['soldier']; }
    if (s.era === 'civil_war' && s.year === -48) s.flags.cwProgress = 40;
    if (s.year === -56 && s.month === 6) r.gov = governorOf(s, 'syria')?.nomen;
    for (let k = 0; k < 60 && s.pending.length; k++) {
      const pe = s.pending[0], ev = EVENTS[pe.eventId];
      if (!ev || (ev.valid && !ev.valid(s, pe.ctx))) { s.pending.shift(); continue; }
      const open = ev.options.map((x, i) => ({ i, x, h: x.hint?.(s, pe.ctx) ?? '' })).filter(({ x }) => !x.blocked?.(s, pe.ctx) && !x.hidden?.(s, pe.ctx));
      const want = pick[pe.eventId];
      if (want !== undefined) expect(open.map((x) => x.i), pe.eventId).toContain(want);
      if (/^hg_(act|res|aug)_/.test(pe.eventId)) r.days.push(pe.eventId.slice(3));
      r.order.push(pe.eventId); r.texts[pe.eventId] = ev.text(s, pe.ctx);
      const n = s.pending.length;
      const said = resolveEvent(s, want ?? (open.find((x) => !/you die|command|serve|exile/i.test(x.h + x.x.label) && !/^Accept, and go/.test(x.x.label)) ?? open[0]).i);
      r.texts[`${pe.eventId}>`] = String(said);
      if (s.pending.length === n && s.pending[0] === pe) s.pending.shift();
    }
    expect(s.gameOver, `${s.year},${s.month}`).toBeFalsy();
    if (s.year === -29 && s.month === 3) { const a = figure(s, 'agrippa'); r.needed = { agrippa: neededWhy(s, a), maecenas: neededWhy(s, figure(s, 'maecenas')) }; }
    endMonth(s);
    for (const l of s.log) if (!seen.has(l)) { seen.add(l); r.order.push(`log ${l.year},${l.month} ${l.text}`); }
  }
  return r;
}

describe('Actium, and the name', () => {
  it('a senator who stays: the thirteenth, the sixteenth, the door, the ring and the will, each remembering the last', () => {
    const r = play({ civil_war: 2, id_ides: 2, hg_act_door: 3, hg_act_brundisium: 2, hg_res_give: 2, hg_aug_will: 0 }, { senator: true });
    expect(fastiOnRails(r.s)).toBe(true);
    expect(r.days).toEqual(['act_door', 'act_brundisium', 'res_give', 'res_name', 'res_door', 'aug_ring', 'aug_will']);
    expect(r.texts.hg_res_give).toMatch(/He still owes you the fare/);
    expect(r.texts.hg_res_name).toMatch(/Nobody has sat down next to you today but Orbius/);
    expect(r.texts.hg_aug_ring).toMatch(/You said, Let him/);
    expect(r.gov).toBe('Gabinius');
    expect(r.needed.agrippa).toMatch(/right hand/); expect(r.needed.maecenas).toMatch(/right hand/);
  }, 300_000);
  it('with Antony: the day is told only when it has been lived, and Orbius is there again', () => {
    const r = play({ civil_war: 2, id_ides: 2, hg_act_door: 0, hg_act_eve: 1, hg_act_shore: 0 }, { senator: true, until: -27 });
    expect(r.days.slice(0, 3)).toEqual(['act_door', 'act_eve', 'act_shore']);
    expect(r.days).not.toContain('act_music');
    const told = r.order.findIndex((x) => /News from Greece: on the second of September/.test(x));
    expect(told).toBeGreaterThan(r.order.indexOf('hg_act_eve'));
    expect(r.texts.exile_ends).toMatch(/mostly sitting/);
  }, 300_000);
  it('with Caesar: the man on the hen-coop sits beside him four years later', () => {
    const r = play({ civil_war: 2, id_ides: 2, hg_act_door: 1, hg_act_brundisium: 0, hg_act_line: 1, hg_act_water: 0 }, { senator: true, until: -27 });
    expect(r.days.slice(0, 6)).toEqual(['act_door', 'act_brundisium', 'act_line', 'act_water', 'res_give', 'res_name']);
    expect(r.texts.hg_res_give).toMatch(/You have answered for him since Actium/);
    expect(r.texts.exile_ends).toMatch(/figurehead/);
  }, 300_000);
  it('a man of the street stands outside the doors; a soldier has it by post', () => {
    expect(play({ civil_war: 2, id_ides: 2, hg_act_door: 1, hg_act_brundisium: 2 }, {}).days).toEqual(['act_door', 'act_brundisium', 'res_crowd', 'res_door', 'aug_musa']);
    expect(play({ civil_war: 2, id_ides: 2 }, { post: true, until: -26 }).days).toEqual(['act_oath', 'res_lot']);
  }, 300_000);
});

describe('the men history still needs', () => {
  it('no court will hear a charge against a man whose deeds are to come, and the action says why', () => {
    for (const scenario of ['catiline', 'gracchi', 'hannibal', 'tiberius', 'trajan'] as const) {
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed: 5, scenario });
      const opts = ACTIONS.find((a) => a.id === 'prosecute')!.arg!.options!(s);
      for (const p of prosecutionTargets(s)) if (neededByHistory(s, p)) expect(opts.find((o) => o.value === p.id)?.disabled, p.cognomen).toMatch(/praetor|judge/);
      expect(opts.some((o) => !o.disabled), scenario).toBe(true); // and there are always others
    }
  });
  it('Caesar in 63 BC is out of reach, a man whose last deed is done is not, and a charge in an old save is struck out', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed: 6, scenario: 'catiline' });
    const c = figure(s, 'caesar')!;
    expect(neededByHistory(s, c)).toBe(true);
    scheduleTrial(s, { charge: 'ambitus', prosecutorId: s.playerId, defendantId: c.id, playerRole: 'prosecutor', strength: 50 });
    expect(dropDeadTrial(s)).toBe(true); expect(s.player.trial).toBeUndefined();
    s.flags.fasti_drift = 1;
    expect(neededByHistory(s, c)).toBe(false);
  });
});

describe('scenes of one day', () => {
  it('the litter: he carried it, and the evening knows', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed: 6, scenario: 'catiline' });
    s.year = -44; s.month = 2;
    const c = figure(s, 'caesar')!; c.alive = false;
    const ctx = { to: s.playerId, pid: c.id, reg: 'loved' }, ev = EVENTS.ver_idus;
    expect(ev.text(s, ctx)).toMatch(/Nobody would touch him/);
    s.flags.hgx_hall = 1;
    expect(ev.text(s, ctx)).not.toMatch(/Nobody would touch him|three slaves/);
    expect(optionLabel(s, ev.options[0], ctx)).toMatch(/Go back to his house/);
  });
  it('the name of the dictator is held until he has been asked on Trasimene', () => {
    let named = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed, scenario: 'hannibal' });
      const names = (): boolean => s.log.some((l) => /is named dictator for six months/.test(l.text));
      for (let m = 0; m < 24 && !names() && !s.gameOver; m++) {
        player(s).health = 100;
        for (let k = 0; k < 40 && s.pending.length; k++) {
          const pe = s.pending[0], ev = EVENTS[pe.eventId];
          if (!ev || (ev.valid && !ev.valid(s, pe.ctx))) { s.pending.shift(); continue; }
          if (pe.eventId === 'han_trasimene' && s.sflags.dictator) { expect(names(), String(seed)).toBe(false); named++; }
          resolveEvent(s, ev.options.findIndex((x) => !x.blocked?.(s, pe.ctx) && !x.hidden?.(s, pe.ctx)));
          if (s.pending[0] === pe) s.pending.shift();
        }
        if (!names()) endMonth(s);
      }
    }
    expect(named).toBeGreaterThan(0);
  });
});

describe('careers and pictures', () => {
  it('a knight begins with a cohort; the broad stripe wants Caesar\'s grant, and is not laid down for a cohort', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'plebs', seed: 5, scenario: 'trajan' });
    const pc = player(s); pc.birthYear = s.year - 22; pc.senator = false; s.flags.equestrian = 1; s.families[s.playerFamilyId].prestige = 30; delete pc.fatherId;
    expect(POST_BY_ID.trib_lat.needs(s)).toMatch(/grant of the broad stripe/);
    expect(POST_BY_ID.praef_coh.needs(s)).toBeNull();
    expect(POST_BY_ID.trib_ang.needs(s)).toMatch(/After the prefecture of a cohort/);
    s.flags.latusClavus = 1;
    expect(POST_BY_ID.trib_lat.needs(s)).toBeNull();
    s.player.postsHeld = ['trib_lat'];
    expect(POST_BY_ID.praef_coh.needs(s)).toMatch(/quaestorship/);
  });
  it('an officer under a governor has a camp behind him, a procurator a hall', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'plebs', seed: 5, scenario: 'trajan' });
    s.player.inRome = false;
    const at = (id: string): string | undefined => { s.player.post = { id, since: s.year, until: s.year + 2, merit: 0, province: 'pannonia' } as GameState['player']['post']; return awayScene(s)?.place; };
    expect(at('trib_ang')).toBe('camp');
    expect(at('procurator')).toBe('hall');
  });
});
