import { describe, expect, it } from 'vitest';
import { EVENTS } from '../src/engine/events';
import { standingTitle } from '../src/engine/family';
import { createNewGame } from '../src/engine/newgame';
import { triumphMonthly } from '../src/engine/triumph';
import { gentes, player } from '../src/engine/util';
import { markup } from '../src/ui/marks';

type Opts = Parameters<typeof createNewGame>[0];
const game = (background: Opts['background'] = 'nobilis') => createNewGame({ praenomen: 'Gaius', nomen: 'Licinius', cognomen: 'Varro', background, scenario: 'gracchi', seed: 7 } as Opts);
const cls = (t: string, n: string) => markup(t).find((p) => p.t === n)?.cls;

describe('what the interface critic of the third cycle found', () => {
  it('a man in exile has no triumph', () => {
    const s = game(); const pc = player(s);
    s.flags.triumphPetition = 1; s.sflags.triumphPetitionId = pc.id; s.flags.triumphWaitUntil = s.stats.monthsPlayed + 6;
    for (const id of ['triumph_request', 'triumph_veto', 'triumph']) expect(EVENTS[id].valid!(s, {}), id).toBe(true);
    pc.exiled = true;
    for (const id of ['triumph_request', 'triumph_veto', 'triumph']) expect(EVENTS[id].valid!(s, {}), id).toBe(false);
    triumphMonthly(s);
    expect(s.flags.triumphPetition).toBeUndefined(); expect(s.flags.triumphWaitUntil).toBeUndefined();
    const n = s.log.length; triumphMonthly(s); expect(s.log.length).toBe(n); // told once
  });
  it('a consul is a former consul when his year is over', () => {
    const s = game(); const pc = player(s);
    pc.offices.push({ office: 'consul', year: s.year - 3 } as never);
    expect(standingTitle(s, pc)).toBe('former consul');
    pc.currentOffice = 'consul'; expect(standingTitle(s, pc)).toBe('consul');
  });
  it('the consul\'s grandson is not told that no man of his house was consul', () => {
    expect(String((EVENTS.consul_year.text as (s: unknown, c: unknown) => string)(game('nobilis'), {}))).not.toMatch(/No man of your house/);
    expect(String((EVENTS.consul_year.text as (s: unknown, c: unknown) => string)(game('novus'), {}))).toMatch(/No man of your house/);
  });
  it('gains are green and losses red', () => {
    expect(cls('His opinion +9.', '+9')).toBe('up');
    expect(cls('His opinion −40, his house −15.', '−15')).toBe('down');
    expect(cls("The enemy's strength −13.", '−13')).toBe('up');
    expect(cls('He leaves to jeers (his dignitas −15).', '−15')).toBe('up');
  });
  it('the plural of a house in -o', () => { expect(gentes('Varro')).toBe('Varrones'); expect(gentes('Licinius')).toBe('Licinii'); });
});
