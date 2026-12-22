import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { consulsOut } from '../src/engine/historyLock';
import { asSeated, passedIn } from '../src/engine/fastiPassed';
import { fastiInaugurated, fastiOnRails, passedOver, prepareFasti } from '../src/engine/fasti';
import { log, player, shortName } from '../src/engine/util';
import { FASTI, readFasti } from '../src/data/fasti';

const game = (scenario: string, seed = 7, background = 'nobilis') =>
  createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: background as 'nobilis', seed, scenario } as Parameters<typeof createNewGame>[0]);
const names = (s: GameState, ids: string[]) => ids.map((id) => `${s.people[id].praenomen}|${s.people[id].nomen}|${s.people[id].cognomen ?? ''}`);
const recorded = (y: number) => FASTI[y].map((e) => { const m = readFasti(e).man!; return `${m.praenomen}|${m.nomen}|${m.cognomen ?? ''}`; });

describe('R545d: history that heals', () => {
  it('a consulship of 191 BC passes over one man, and 190 and 189 BC are the recorded men\'s', () => {
    const s = game('hannibal');
    s.year = -192;
    prepareFasti(s, -191);
    const real = s.sflags['fasti_-191'].split(',');
    const out = consulsOut(s, [s.playerId, 'nobody']);
    expect(out[0]).toBe(s.playerId);
    expect(real).toContain(out[1]);
    s.year = -191; s.magistrates.consul = out;
    fastiInaugurated(s);
    expect(passedIn(s, -191)).toHaveLength(1);
    expect(fastiOnRails(s)).toBe(true);
    const lost = passedIn(s, -191)[0].lost;
    expect(real).toContain(lost);
    expect(passedOver(s, -190).map((p) => p.id)).toEqual([lost]);
    for (const y of [-190, -189]) {
      s.year = y - 1;
      prepareFasti(s, y);
      expect(names(s, consulsOut(s, ['x', 'y'])).sort()).toEqual(recorded(y).sort());
    }
  });
  it('a dead man\'s chair falls to the man passed over before', () => {
    const s = game('hannibal');
    s.year = -192; prepareFasti(s, -191);
    const out = consulsOut(s, [s.playerId, 'nobody']);
    s.year = -191; s.magistrates.consul = out; fastiInaugurated(s);
    const lost = passedIn(s, -191)[0].lost;
    prepareFasti(s, -190);
    const [a, b] = s.sflags['fasti_-190'].split(',');
    s.people[a].alive = false;
    expect(consulsOut(s, ['x', 'y'])).toEqual([b, lost]);
  });
  it('the news names the consul there is', () => {
    const s = game('hannibal');
    s.year = -190; prepareFasti(s, -189);
    const [fulvius, manlius] = s.sflags['fasti_-189'].split(',');
    s.year = -189; s.magistrates.consul = [s.playerId, manlius];
    fastiInaugurated(s);
    expect(passedIn(s, -189)[0].lost).toBe(fulvius);
    const line = 'Ambracia, which the consul Fulvius took after a long siege';
    expect(asSeated(s, line)).toBe('Ambracia, which the consul Manlius Vulso took after a long siege');
    log(s, line);
    expect(s.log[s.log.length - 1].text).toContain('the consul Manlius Vulso');
    expect(s.log.some((l) => l.text.startsWith(`${shortName(s.people[fulvius])}, whom most of Rome had down`))).toBe(true);
    // a year on, the line still names him; a game where Fulvius sat keeps his name
    expect(asSeated({ ...s, year: -188 } as GameState, line)).toContain('Manlius');
    expect(asSeated(game('hannibal'), line)).toBe(line);
  });
  it('Cicero keeps his year beside a player who wins a chair in it', () => {
    const s = game('catiline');
    s.year = -64; prepareFasti(s, -63);
    const cic = Object.values(s.people).find((p) => p.hist === 'cicero')!.id;
    s.sflags['fasti_-63'] = [cic, Object.values(s.people).find((p) => p.nomen === 'Antonius' && p.alive)!.id].join(',');
    expect(consulsOut(s, [s.playerId, 'nobody'])[1]).toBe(cic);
  });
  it('the player on the throne, and a Republic that outlives its years, are real breaks', () => {
    const s = game('trajan');
    s.princepsId = s.playerId; player(s).currentOffice = 'princeps';
    fastiInaugurated(s);
    expect(s.flags.fasti_drift).toBe(1);
    const r = game('catiline');
    r.year = -20;
    expect(fastiOnRails(r)).toBe(false);
  });
});
