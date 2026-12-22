import { describe, expect, it } from 'vitest';
import { turnSecs } from '../src/ui/monthTurn';
import { store, DEFAULT_PREFS } from '../src/ui/store';

describe('R564: the turn of the month has a page', () => {
  it('stays long enough to read, and is short with nothing to read', () => {
    expect(turnSecs([])).toBeLessThan(1.5);
    expect(turnSecs(['x'.repeat(90)])).toBeGreaterThan(3);
    expect(turnSecs(['x'.repeat(150), 'x'.repeat(150), 'x'.repeat(150)])).toBeLessThan(13);
  });
  it('comes only when the month brought something, or a new year, and can be hidden', () => {
    store.turned = undefined; store.prefs = { ...DEFAULT_PREFS };
    store.turnPage({ month: 'Martius', year: '140 BC', lines: [] }); expect(store.turned).toBeUndefined();
    const page = { month: 'Martius', year: '140 BC', lines: ['Your cousin has died.'] };
    store.turnPage(page); expect(store.turned).toBe(page); expect(store.notesWait).toBe(true);
    store.pageTurned(page); expect(store.turned).toBeUndefined();
    store.turnPage({ month: 'Ianuarius', year: '139 BC', under: 'The consulship of Piso and Laenas', lines: [] }); expect(store.turned).toBeDefined();
    store.turned = undefined; store.prefs = { ...DEFAULT_PREFS, monthPage: false };
    store.turnPage(page); expect(store.turned).toBeUndefined();
  });
});
