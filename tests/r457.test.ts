// R457: loose ends of R448 and R449. A flight that names where it goes is found there (the camp of Sertorius, the lands
// beyond the frontier, the East); a man relegated to an island gets his Italian guest-friend's letter there; a man who
// leaves before the verdict is told what service he leaves; and the province map reads the footing as this game left
// it, so a peace the House made ends "at war" there as on the World tab.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { exilePlayer } from '../src/engine/courts';
import { exileAt, freeToGo } from '../src/engine/exsiliumState';
import { takeDecision } from '../src/engine/decisions';
import { player } from '../src/engine/util';
import { writePax } from '../src/engine/paxSenatus';
import { courtLines } from '../src/ui/provinceMap';

const game = (sc = 'social', seed = 3): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc, startAge: 30 } as never);
  s.pending = [];
  return s;
};

describe('R457: a flight is found where it went', () => {
  it('the camp of Sertorius is where the proscribed man lives, and he is free to go on from there', () => {
    const s = game('social');
    const t = exilePlayer(s, 4, { town: { name: 'the camp of Sertorius', what: 'the outlawed Marian who holds Spain against Sulla\'s men' } });
    expect(t).toContain('you go into exile in the camp of Sertorius, the outlawed Marian who holds Spain against Sulla\'s men, for 4 years');
    expect(exileAt(s)).toBe('in the camp of Sertorius');
    expect(freeToGo(s)).toBe(true);
  });
  it('a man who fled to the East is never found at Massilia, nor on an island off Italy under the emperors', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = game('social', seed);
      exilePlayer(s, 10, { east: true });
      expect(exileAt(s), `seed ${seed}`).not.toContain('Massilia');
      const e = game('nero', seed);
      exilePlayer(e, 10, { east: true, by: e.princepsId });
      expect(exileAt(e), `seed ${seed}`).not.toMatch(/Pandateria|Pontia|Planasia/);
      expect(exileAt(e), `seed ${seed}`).toMatch(/^on (Cythnus|Seriphos|Gyarus|Amorgos)$/);
    }
  });
});

describe('R457: the exile hears where he is', () => {
  it('an Italian guest-friend\'s letter finds a relegated man on his island, not on the road', () => {
    const s = game('nero');
    exilePlayer(s, 5, { place: 'seriphos' });
    s.sflags.hospes = 'Lucius Statius';
    s.sflags.hospesAt = 'Capua';
    const text = EVENTS.hospitium_refuge.text(s, {});
    expect(text).toContain('a letter finds you on Seriphos');
    expect(text).not.toContain('on the road');
  });
  it('leaving before the verdict says what service you leave', () => {
    const s = game('social');
    const gov = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.senator && p.id !== s.playerId)!;
    s.player.staffPost = { governorId: gov.id, province: 'sicilia', role: 'legate', since: s.year } as never;
    s.player.trial = { playerRole: 'defendant' } as never;
    const r = String(takeDecision(s, 'voluntary_exile'));
    expect(r).toContain('You leave by night for Massilia');
    expect(r).toMatch(/you leave .*staff in Sicil/i);
    expect(s.player.staffPost).toBeUndefined();
    expect(player(s).exiled).toBe(true);
  });
});

describe('R457: the province map reads the peace', () => {
  it('with Hannibal\'s war ended by a peace on record, Carthage is no longer "at war" on the province map', () => {
    const s = game('hannibal');
    s.world.wars = s.world.wars.filter((w) => w.hist !== 'hannibal');
    s.year = -205;
    // the war gone from the field with its last battle unwon reads as a war lost (hostile), not a dated war still burning
    const before = courtLines(s, 'carthage').find((l) => l[0] === 'With Rome')!;
    expect(before[1]).toBe('hostile');
    writePax(s, 'carthage', 'accepted', 'Hannibal', 'the terms');
    const after = courtLines(s, 'carthage').find((l) => l[0] === 'With Rome')!;
    expect(after[1]).toBe('an uneasy peace');
  });
});
