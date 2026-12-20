import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { TERMS, foreignMonthly } from '../src/engine/foreign';
import { foreignOf } from '../src/engine/foreignState';
import { EVENTS } from '../src/engine/events';
import { endWar } from '../src/engine/military';
import type { GameState } from '../src/engine/types';

/** A praetor commanding in Africa in 130 BC against Numidian raiders, a war followed under Numidia's name. */
function general(): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 11 });
  s.year = -130; s.month = 4; s.flags.foreignYear = -130;
  s.pending = [];
  s.player.command = { province: 'africa', legions: 2, loyalty: 60, untilYear: -128, war: 'wt', extorted: 0 } as never;
  s.world.wars = [{ id: 'wt', name: 'Numidian raiders', province: 'africa', enemyStrength: 40, startedYear: -131, progress: 60, severity: 2 }] as never;
  foreignMonthly(s); // followed under Numidia's name, and the court learns your name
  return s;
}

describe('Round 396: terms in the field', () => {
  it('a war won by your own legions ends with their envoys at your tent', () => {
    const s = general();
    expect(s.sflags.fw_numidia).toBe('wt|africa|2');
    expect(s.sflags.fwy_numidia).toBe('wt');
    endWar(s, s.world.wars[0], true);
    foreignMonthly(s);
    const p = s.pending.find((x) => x.eventId === 'foreign_terms');
    expect(p?.ctx).toMatchObject({ power: 'numidia', prov: 'africa', sev: 2 });
    expect(s.log.some((l) => l.text.startsWith('Beaten in Africa, the Numidians send their chief men to your tent'))).toBe(true);
    expect(EVENTS.foreign_terms.valid!(s, p!.ctx)).toBe(true);
    expect(EVENTS.foreign_terms.text(s, p!.ctx)).toContain('the Senate must confirm it');
  });

  it('each answer does what its hint says', () => {
    const s = general();
    endWar(s, s.world.wars[0], true);
    foreignMonthly(s);
    const ctx = s.pending.find((x) => x.eventId === 'foreign_terms')!.ctx;
    const f = foreignOf(s, 'numidia');
    f.attitude = 0; f.you = 0; f.might = 50;
    const ev = EVENTS.foreign_terms;
    const treasury = s.world.treasury;
    expect(ev.options[1].hint!(s, ctx)).toContain(`The treasury +${(TERMS.hardGold * 2).toLocaleString('en-US')} denarii`);
    const out = ev.options[1].effect(s, ctx);
    expect(s.world.treasury - treasury).toBe(TERMS.hardGold * 2);
    expect(f.attitude).toBe(-TERMS.hardAtt);
    expect(f.you).toBe(-TERMS.hardYou);
    expect(f.might).toBe(50 - TERMS.hardMight);
    expect(out).toContain(`the treasury +${(TERMS.hardGold * 2).toLocaleString('en-US')} denarii`);
    f.attitude = 0; f.you = 0;
    ev.options[0].effect(s, ctx);
    expect(f.attitude).toBe(TERMS.easyAtt);
    expect(f.you).toBe(TERMS.easyYou);
  });

  it('a war you did not finish, or lost, brings no envoys to your tent', () => {
    const s = general();
    s.player.command = undefined;
    endWar(s, s.world.wars[0], true);
    foreignMonthly(s);
    expect(s.pending.some((x) => x.eventId === 'foreign_terms')).toBe(false);
    const t = general();
    t.world.wars[0].progress = -60;
    foreignMonthly(t);
    endWar(t, t.world.wars[0], false);
    foreignMonthly(t);
    expect(t.pending.some((x) => x.eventId === 'foreign_terms')).toBe(false);
  });
});
