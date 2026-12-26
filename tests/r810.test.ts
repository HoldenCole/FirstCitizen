// What belongs to a year comes in it (R810): the history buyer's faults of 26 December.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { dated } from '../src/data/datedThings';
import { DECISIONS } from '../src/engine/decisions';
import { cleanPending, EVENTS, resolveEvent } from '../src/engine/events';
import { honosOf } from '../src/engine/honosState';
import { IN_OFFICE } from '../src/engine/inOffice';
import { commanderOf } from '../src/engine/military';
import { createNewGame } from '../src/engine/newgame';
import { endMonth } from '../src/engine/turn';
import type { GameState } from '../src/engine/types';

const lawEnacted = (s: GameState, id: string): boolean => s.laws.some((l) => l.id === id);
const tribune = (seed: number): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'plebs', seed, scenario: 'hannibal', startAge: IN_OFFICE } as never);
/** Lives it; `bill`: the law he chooses on the first morning. */
function year(s: GameState, bill: RegExp | undefined, months: number): void {
  for (let m = 0; m < months && !s.gameOver; m++) {
    cleanPending(s);
    for (let g = 0; s.pending.length && g < 25; g++, cleanPending(s)) {
      const pe = s.pending[0], ev = EVENTS[pe.eventId], open = ev.options.map((_x, i) => i).filter((i) => !ev.options[i].hidden?.(s, pe.ctx) && !ev.options[i].blocked?.(s, pe.ctx));
      const said = open.find((i) => bill?.test(ev.options[i].labelFn?.(s, pe.ctx) ?? ev.options[i].label));
      resolveEvent(s, said ?? open[0] ?? 0);
    }
    endMonth(s);
  }
}

describe('a law that history dates, and the player has it before the tribes', () => {
  it('is his to win or to lose, and nobody carries it over his head', () => {
    let won = 0, lost = 0;
    for (let seed = 1; seed <= 14; seed++) {
      const s = tribune(seed); year(s, /Senators out of Trade/, 7);
      const h = honosOf(s)!; if (h?.bill !== 'l:lex_claudia') continue;
      expect(h.phase, `seed ${seed}`).not.toBe('count');
      expect(s.log.some((l) => /The tribune Q\. Claudius carries/.test(l.text)), `seed ${seed}`).toBe(false);
      expect(lawEnacted(s, 'lex_claudia'), `seed ${seed}`).toBe(!!h.won);
      if (h.won) won++; else lost++;
    }
    expect(won + lost).toBeGreaterThan(6); expect(won).toBeGreaterThan(0); expect(lost).toBeGreaterThan(0);
  }, 60000);
  it('and with another law in his hand, history has its own', () => {
    const s = tribune(3); year(s, /Aqueduct|Roads|Land/, 4);
    expect(honosOf(s)?.bill).not.toBe('l:lex_claudia'); expect(lawEnacted(s, 'lex_claudia')).toBe(true);
  });
});

describe('scenes and pages keep to the year', () => {
  const at = (id: string, y: number, m: number): boolean => { const s = tribune(5); s.year = y; s.month = m; return !!EVENTS[id] && (EVENTS[id].valid?.(s, { w: 1 }) ?? true); };
  it('nobody is home from Cannae before Cannae', () => {
    expect(at('fo_punica_deserter', -216, 2)).toBe(false); expect(at('fo_punica_farmers', -218, 4)).toBe(false); expect(at('fo_punica_gold', -218, 5)).toBe(false);
  });
  it('the coin has its own short name, and the wolf keeps her den', () => {
    expect(dated('51,424 den.', -218)).toBe('51,424 quadr.'); expect(dated(' den.', -218)).toBe(' quadr.'); expect(dated('51,424 den.', -100)).toBe('51,424 den.');
    expect(dated('The shepherds dug out the den. Four cubs', -218)).toContain('den. Four');
  });
  it('and no Roman has crossed the Rubicon in 218 BC', () => {
    const s = tribune(5), d = DECISIONS.find((x) => x.id === 'cross_rubicon')!; expect(d.nameNow?.(s)).toBe('March on Rome'); s.year = -60; expect(d.nameNow?.(s)).toBe('Cross the Rubicon');
    expect(commanderOf(s, s.world.wars[0]?.id ?? '')).not.toContain('a Roman governor');
  });
});
