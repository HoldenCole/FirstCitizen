import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { POWER_DEFS, footingIn, powerExists } from '../src/data/powers';
import { PROVINCES, isRomanIn } from '../src/data/world';
import { PROTECT, marchOdds, protectionFee, protectorMonthly } from '../src/engine/protector';
import { foreignOf } from '../src/engine/foreignState';
import { EVENTS } from '../src/engine/events';
import type { GameState } from '../src/engine/types';

/** A client or allied kingdom beside a Roman province in a year, if any. */
function pair(year: number): { power: string; prov: string } | undefined {
  for (const d of Object.values(POWER_DEFS)) {
    if (d.kind !== 'kingdom' || !powerExists(d, year) || !['client', 'ally'].includes(footingIn(d, year))) continue;
    const prov = d.borders.find((b) => PROVINCES[b] && isRomanIn(PROVINCES[b], year));
    if (prov && d.rulers.some((r) => r.from <= year && year <= r.to)) return { power: d.id, prov };
  }
  return undefined;
}

function governor(year: number): { s: GameState; power: string } {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 3, scenario: 'catiline' });
  const p = pair(year)!;
  s.year = year; s.pending = [];
  s.world.wars = [];
  s.player.inRome = false;
  s.player.command = { province: p.prov, legions: 2, loyalty: 60, untilYear: year + 1, extorted: 0 } as never;
  return { s, power: p.power };
}

describe('Round 397: the king next door', () => {
  it('a governor beside a client king gets his plea once a command, and never in Rome', () => {
    const { s } = governor(-51);
    let n = 0;
    for (let i = 0; i < 600 && !s.pending.length; i++) { s.month = i % 12; protectorMonthly(s); n++; }
    const p = s.pending.find((x) => x.eventId === 'protector_plea');
    expect(POWER_DEFS[String(p?.ctx.power)]?.borders, `after ${n} months`).toContain(s.player.command!.province); // one of the kings beside him: the Jews' or Egypt's
    s.pending = [];
    for (let i = 0; i < 600; i++) protectorMonthly(s);
    expect(s.pending.length).toBe(0); // once a command
    const t = governor(-51).s;
    t.player.inRome = true;
    for (let i = 0; i < 600; i++) protectorMonthly(t);
    expect(t.pending.length).toBe(0);
  });

  it('each answer does what its hint says', () => {
    const { s, power } = governor(-51);
    const ctx = { power, prov: s.player.command!.province, open: 0 };
    const ev = EVENTS.protector_plea;
    expect(ev.valid!(s, ctx)).toBe(true);
    expect(ev.text(s, ctx)).toContain('Kings remember who came');
    const f = foreignOf(s, power);
    f.you = 0; f.attitude = 0;
    ev.options[1].effect(s, ctx);
    expect(f.you).toBe(PROTECT.letterYou);
    expect(f.attitude).toBe(PROTECT.letterAtt);
    const money = s.player.money, risk = s.player.bribeRisk;
    const fee = protectionFee(s, power);
    expect(ev.options[2].hint!(s, ctx)).toContain(`+${fee.toLocaleString('en-US')} denarii, bribery exposure +${PROTECT.feeRisk}`);
    ev.options[2].effect(s, ctx);
    expect(s.player.money - money).toBe(fee);
    expect(s.player.bribeRisk - risk).toBe(PROTECT.feeRisk);
    expect(ev.options[0].hint!(s, ctx)).toContain(`Martial check (${Math.round(marchOdds(s) * 100)}%)`);
  });
});
