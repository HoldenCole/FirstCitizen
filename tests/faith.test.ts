import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { endMonth, performAction } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { isChristian, rel, battleReligion } from '../src/engine/religionState';
import { birthChristianChance, christianStatus, policyStability } from '../src/engine/faithState';
import { faithMonthly } from '../src/engine/faith';
import { stabilityTarget } from '../src/engine/turn';

const game = (scenario: string, extra: Record<string, unknown> = {}) => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 7, scenario, ...extra });
/** clear the opening events with their first allowed option */
function clear(s: ReturnType<typeof game>): void { for (let i = 0; i < 10 && s.pending.length; i++) { const n = s.pending.length; resolveEvent(s, 0); if (s.pending.length === n) s.pending.shift(); } }

describe('faith and the state', () => {
  it('the faith you are born into depends on when and where', () => {
    expect(birthChristianChance(-100, 'italia')).toBe(0);
    expect(birthChristianChance(100, 'italia')).toBeLessThan(0.01);
    expect(birthChristianChance(303, 'asia')).toBeGreaterThan(birthChristianChance(303, 'italia'));
    expect(birthChristianChance(303, 'italia')).toBeGreaterThan(birthChristianChance(303, 'britannia'));
    expect(birthChristianChance(320, 'italia')).toBeGreaterThan(birthChristianChance(300, 'italia')); // after the peace of the Church
    expect(isChristian(game('diocletian', { faith: 'christian' }))).toBe(true);
    expect(isChristian(game('diocletian', { faith: 'pagan' }))).toBe(false);
    let born = 0;
    for (let seed = 1; seed <= 200; seed++) if (isChristian(createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'provincial', seed, scenario: 'constantine', faith: 'fate' }))) born++; // about 8% in Pannonia
    console.log(`fate in AD 312: ${born}/200 provincials born Christian`);
    expect(born).toBeGreaterThan(0);
  });

  it('each age opens with the Christians in their historical standing', () => {
    expect(christianStatus(game('decius'))).toBe(0);
    expect(christianStatus(game('diocletian'))).toBe(0);
    expect(christianStatus(game('constantine'))).toBe(2);
    expect(christianStatus(game('trajan'))).toBe(1);
  });

  it('an emperor can legalise the Church centuries early, and pays for it', () => {
    const s = game('trajan');
    clear(s);
    const control = game('trajan');
    clear(control);
    for (const g of [s, control]) { g.princepsId = g.playerId; }
    const before = s.world.stability;
    const text = performAction(s, 'religious_edict', '2');
    console.log(text);
    expect(christianStatus(s)).toBe(2);
    expect(s.world.stability).toBeLessThan(before);
    expect(policyStability(s)).toBeGreaterThan(policyStability(control));
    for (let m = 0; m < 120; m++) { endMonth(s); endMonth(control); s.pending = []; control.pending = []; }
    console.log(`Christians after 10 years: tolerated ${rel(s).christians.toFixed(3)}% vs illicit ${rel(control).christians.toFixed(3)}%`);
    expect(rel(s).christians).toBeGreaterThan(rel(control).christians);
  }, 60_000);

  it('a governor decides how hard to enforce an edict of persecution', () => {
    const s = game('diocletian', { faith: 'pagan' });
    clear(s);
    s.player.command = { province: 'asia', legions: 2, loyalty: 60, untilYear: s.year + 2 } as NonNullable<typeof s.player.command>;
    faithMonthly(s);
    expect(s.pending.some((e) => e.eventId === 'persecution_orders')).toBe(true);
    while (s.pending[0]?.eventId !== 'persecution_orders') s.pending.shift();
    resolveEvent(s, 2); // look the other way
    expect(s.player.command!.enforce).toBe(1);
    expect(rel(s).favour).toBeGreaterThan(0);
  });

  it('a pagan can be taught and baptised at Easter', () => {
    const s = game('constantine', { faith: 'pagan' });
    clear(s);
    s.flags.catechumen = 1; s.flags.heardGospel = 1;
    for (let i = 0; i < 4; i++) { delete s.flags.instructAt; performAction(s, 'attend_instruction'); s.player.actionsLeft = 3; }
    expect(s.flags.instruction).toBe(4);
    s.month = 3; s.pending = [];
    faithMonthly(s);
    expect(s.pending.some((e) => e.eventId === 'easter_baptism')).toBe(true);
    while (s.pending[0]?.eventId !== 'easter_baptism') s.pending.shift();
    resolveEvent(s, 0);
    expect(isChristian(s)).toBe(true);
  });

  it('patrons have real effects', () => {
    const s = game('trajan', { faith: 'pagan' });
    clear(s);
    performAction(s, 'choose_patron', 'mars');
    expect(rel(s).patron).toBe('mars');
    expect(battleReligion(s).total).toBeGreaterThan(0);
    expect(stabilityTarget(s)).toBeGreaterThan(0);
  });
});
