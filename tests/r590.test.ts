import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { ARCS } from '../src/engine/arcs';
import { quaestorLot, quaestorLotsNow } from '../src/engine/offices';
import { toPolls } from '../src/engine/romanYear';
import { giveCommand } from '../src/engine/military';
import '../src/engine/game';

const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : /\.tsx?$/.test(f) ? [join(d, f)] : []));

describe('R590: the historian\'s second look', () => {
  it('no party is called the Moderates', () => {
    for (const f of files('src')) expect(readFileSync(f, 'utf8'), f).not.toMatch(/\bModerates?\b/);
  });
  it('tells a war\'s end the way the war ended', () => {
    const s = createNewGame({ seed: 5, praenomen: 'Marcus', nomen: 'Vibius', scenario: 'hannibal', background: 'nobilis' });
    const t = (c: Record<string, string | number>) => EVENTS.clades_war_end.text(s, { role: 'ranks', years: 2, months: 24, ...c });
    const title = (c: Record<string, string | number>) => EVENTS.clades_war_end.title(s, { role: 'ranks', years: 2, months: 24, ...c });
    expect(title({ name: 'Hannibal', won: 1 })).toBe('The War Is Won');
    expect(t({ name: 'Hannibal', won: 1 })).toMatch(/harbour of Carthage/);
    expect(title({ name: 'Antiochus', won: 0, terms: 1 })).toBe('The War Is Over');
    expect(t({ name: 'Antiochus', won: 0, terms: 1 })).toMatch(/There are terms/);
  });
  it('holds the elections of 59 BC in October', () => {
    const s = createNewGame({ seed: 5, praenomen: 'Marcus', nomen: 'Vibius', scenario: 'catiline', background: 'nobilis' });
    s.month = 0;
    s.year = -60; const usual = toPolls(s);
    s.year = -59; const late = toPolls(s);
    expect(late - usual).toBe(3);
  });
  it('asks another question in 122 BC when the allies are citizens already', () => {
    const s = createNewGame({ seed: 5, praenomen: 'Marcus', nomen: 'Vibius', scenario: 'gracchi', background: 'nobilis' });
    s.year = -122; s.month = 5;
    const st = ARCS.gracchi_echo.stages.find((x) => x.year === -122 && x.month === 5)!;
    const id = () => (typeof st.eventId === 'function' ? st.eventId(s) : st.eventId);
    expect(id()).toBe('gg_drusus');
    s.laws.push({ id: 'lex_civitate', enactedYear: -125, proposerId: '' });
    expect(id()).toBe('gg_stands');
    expect(EVENTS.gg_stands.options).toHaveLength(3);
  });
  it('gives a quaestor of the emperors work of his own age', () => {
    const s = createNewGame({ seed: 5, praenomen: 'Marcus', nomen: 'Vibius', scenario: 'trajan', background: 'nobilis' });
    expect(quaestorLot(s, 'militaris').name).toBe('Quaestor to Caesar');
    expect(quaestorLotsNow(s)).not.toContain('ostiensis');
    const r = createNewGame({ seed: 5, praenomen: 'Marcus', nomen: 'Vibius', scenario: 'gracchi', background: 'nobilis' });
    expect(quaestorLot(r, 'militaris').name).toBe('Quaestor to a consul');
    expect(quaestorLotsNow(r)).toHaveLength(4);
  });
  it('gives a senator of AD 267 a province and no war', () => {
    const s = createNewGame({ seed: 5, praenomen: 'Marcus', nomen: 'Vibius', scenario: 'decius', background: 'nobilis' });
    s.year = 267; s.people[s.playerId].senator = true;
    s.world.wars.push({ ...(s.world.wars[0] ?? { id: 'w9', name: 'the Goths', severity: 2, progress: 0, startedYear: 267 }), id: 'w9', province: 'macedonia' } as never);
    giveCommand(s, 'praetor', 'macedonia');
    expect(s.player.command!.legions).toBe(0);
    expect(s.player.command!.war).toBeUndefined();
  });
});
