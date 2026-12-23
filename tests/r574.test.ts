// The race in three scenes (engine/race.ts): fair odds, honest money, and a picture that says the same as the words.
import { expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { startRace } from '../src/engine/raceState';
import { stageView } from '../src/engine/stage';
import { raceArt } from '../src/ui/raceArt';

const game = () => { const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 574, scenario: 'nero' }); s.pending = []; s.player.money = 100_000; return s; };
const names = ['the Greens', 'the Blues', 'the Reds', 'the Whites'];
const bet = (p: number, stake = 500, gain = 600) => ({ mine: 1, who: names[1], p, stake, gain, names });

it('a bet kept to the end wins as often as the odds it was made at', () => {
  const s = game();
  for (const p of [0.08, 0.4, 0.48]) {
    let won = 0; const n = 3000;
    for (let i = 0; i < n; i++) { startRace(s, bet(p, 0, 0)); resolveEvent(s, 0); resolveEvent(s, 0); won += Number(s.pending[0].ctx.won); resolveEvent(s, 0); }
    expect(Math.abs(won / n - p), `${p}: ${won / n}`).toBeLessThan(0.035);
  }
});
it('every way through pays what the hints said', () => {
  const s = game();
  for (let i = 0; i < 400; i++) {
    const m = s.player.money = 100_000; startRace(s, bet(0.4));
    let sold = 0;
    for (const id of ['race_laps', 'race_turn']) {
      const pe = s.pending[0], ev = EVENTS[id]; expect(pe.eventId).toBe(id);
      const open = ev.options.map((o, k) => ({ o, k })).filter(({ o }) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx)), { o, k } = open[(i + (id === 'race_turn' ? Math.floor(i / 3) : 0)) % open.length];
      const hint = o.hint!(s, pe.ctx), was = s.player.money, sell = /on the day/.exec(hint);
      if (sell) sold += Number(pe.ctx.stake);
      resolveEvent(s, k);
      if (sell) { const d = Number(/([+−])([\d,]+) denarii on the day/.exec(hint)![2].replace(/,/g, '')) * (hint.includes('−') ? -1 : 1); expect(s.player.money - was).toBe(d); expect(Number(s.pending[0].ctx.stake)).toBe(0); }
      // yours stands in the picture where the words put it, and a wreck is last
      const v = stageView(s, s.pending[0])!;
      expect([...v.race!.order].sort().join('')).toBe('0123');
      if (v.race!.out >= 0) { expect(v.race!.order[3]).toBe(v.race!.out); expect(v.race!.out).not.toBe(v.race!.mine); }
    }
    const pe = s.pending[0], was = s.player.money, c = pe.ctx, v = stageView(s, pe)!;
    expect(v.race!.order[0] === v.race!.mine).toBe(!!Number(c.won));
    resolveEvent(s, 0);
    expect(s.player.money - was).toBe(Number(c.won) ? Number(c.gain) : 0 - Number(c.stake));
    expect(s.pending).toEqual([]); expect(m).toBe(100_000); expect(sold).toBeGreaterThanOrEqual(0);
  }
});
it('the laps are counted as the year counted them, and the names on the sand are the ones in the bet', () => {
  const s = game(); startRace(s, bet(0.99));
  const says = (y: number) => { s.year = y; return [0, 1, 2].map((say) => ['1023', '0123', '0231'].map((order) => EVENTS.race_laps.text(s, { ...s.pending[0].ctx, say, order }) + EVENTS.race_turn.text(s, { ...s.pending[0].ctx, say, order })).join(' ')).join(' '); };
  expect(says(68)).toMatch(/dolphin/); expect(says(-100)).toMatch(/\begg/); expect(says(-100)).not.toMatch(/dolphin/); expect(says(-200)).not.toMatch(/dolphin|\begg/);
  for (const y of [-200, -100, 68]) { expect(says(y)).not.toMatch(/\b(NEXT|MINE|WRECK)\b/); expect(says(y)).not.toMatch(/(^|[.!?] |\n)the /); }
  s.year = 68; const art = raceArt(stageView(s, s.pending[0])!);
  for (const n of names) expect(art).toContain(`<b>${n.slice(4)}</b>`);
});
