// Round 582: the first ballot, 139 BC. Played through real months by a man of the city, with clients and without.
import { describe, expect, it } from 'vitest';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { stageView } from '../src/engine/stage';
import type { GameState } from '../src/engine/types';

const mine = /^hg_(tab|stars)_/;
function play(clients: number, until: number, pick: Record<string, number> = {}): { s: GameState; seen: string[]; texts: string[] } {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed: 5, scenario: 'gracchi' }), seen: string[] = [], texts: string[] = [];
  for (let m = 0; m < 300 && s.year <= until; m++) {
    s.player.clients = clients; s.player.inRome = true; s.player.stress = 0; s.people[s.playerId].health = 100; s.player.money = Math.max(s.player.money, 9000);
    delete s.player.candidacy; delete s.player.trial; delete s.player.soldier; delete s.player.staffPost; delete s.player.command; delete s.player.post;
    for (let k = 0; k < 40 && s.pending.length; k++) {
      const pe = s.pending[0], ev = EVENTS[pe.eventId];
      if (ev.valid && !ev.valid(s, pe.ctx)) { s.pending.shift(); continue; }
      const own = mine.test(pe.eventId);
      if (own) { seen.push(`${pe.eventId},${s.year},${s.month}`); texts.push(ev.text(s, pe.ctx)); if (/wax|count/.test(pe.eventId)) expect(stageView(s, pe)).toMatchObject({ kind: 'election', unit: 'none', says: '', look: { set: 'campus' } }); }
      if (pe.eventId === 'hg_tab_aloud') expect(s.log.some((l) => /Gabinius carries his ballot law/.test(l.text))).toBe(false);
      const open = ev.options.map((o, i) => ({ i, o, h: o.hint?.(s, pe.ctx) ?? '' })).filter(({ o }) => !o.blocked?.(s, pe.ctx));
      const i = pick[pe.eventId] ?? (open.find((x) => !/you die/.test(x.h)) ?? open[0]).i;
      if (own) expect(open.map((x) => x.i)).toContain(i);
      const n = s.pending.length; resolveEvent(s, i);
      if (s.pending.length === n && s.pending[0] === pe) s.pending.shift();
      s.people[s.playerId].exiled = false;
    }
    if (s.gameOver) break;
    endMonth(s);
  }
  return { s, seen, texts };
}
describe('the first ballot', () => {
  it('is lived by a man with clients, in its months, and the law is told when he has seen it carried', () => {
    const { s, seen } = play(6, -139);
    expect(seen).toEqual(['hg_tab_aloud,-139,4', 'hg_tab_wax,-139,6', 'hg_tab_count,-139,6', 'hg_stars_notice,-139,9']);
    expect(s.log.filter((l) => /Gabinius carries his ballot law/.test(l.text)).length).toBe(1);
    expect(s.laws.some((l) => l.id === 'lex_tabellaria')).toBe(true);
  });
  it('is another day for a man with none, and Marius brings it back', () => {
    const { seen, texts } = play(0, -119, { hg_tab_aloud: 2, hg_tab_wax: 4 });
    expect(texts[0]).toMatch(/owns your stairs/);
    expect(seen).toContain('hg_tab_narrow,-119,4');
    expect(texts[texts.length - 1]).toMatch(/you shook it/);
  }, 120_000);
});
