import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { poetMonthly } from '../src/engine/poet';

it('a poet in an enemy\'s circle mocks you; won over at dinner, he later dedicates his book to you', () => {
  let tested = false;
  for (let seed = 1; seed < 40 && !tested; seed++) {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed, scenario: 'social' });
    const pc = s.people[s.playerId]; pc.senator = true; pc.dignitas = 300; pc.birthYear = s.year - 45;
    const foe = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
    foe.opinion = -60;
    for (let k = 0; k < 5000 && !s.flags.poetSeen; k++) { s.pending = []; poetMonthly(s); }
    const e = s.pending.find((p) => p.eventId === 'poet_verses');
    if (!e) continue;
    expect(EVENTS.poet_verses.text(s, e.ctx)).toContain(String(e.ctx.name));
    s.player.money = 50_000;
    EVENTS.poet_verses.options[1].effect(s, e.ctx);
    if (!s.sflags.poetFriend) continue; // the dinner went badly this time
    tested = true;
    s.stats.monthsPlayed += 61;
    let book;
    for (let k = 0; k < 2000 && !book; k++) { s.pending = []; poetMonthly(s); book = s.pending.find((p) => p.eventId === 'poet_book'); }
    expect(book).toBeTruthy();
    const dig = pc.dignitas;
    EVENTS.poet_book.options[0].effect(s, book!.ctx);
    expect(pc.dignitas).toBeGreaterThan(dig);
  }
  expect(tested).toBe(true);
});
