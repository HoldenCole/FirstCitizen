import { it, expect } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';

it('the Catilinarian debate comes to a senator in December 63 BC; others hear of it', () => {
  for (const senator of [true, false]) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 21, scenario: 'catiline' });
    let seen: [number, number] | undefined;
    for (let m = 0; m < 14 && !seen; m++) {
      s.people[s.playerId].senator = senator; s.player.inRome = true;
      for (let k = 0; k < 20 && s.pending.length; k++) { if (s.pending[0].eventId === 'catiline_debate') { seen = [s.year, s.month]; resolveEvent(s, 0); break; } resolveEvent(s, 0); }
      endMonth(s);
    }
    if (senator) { expect(seen).toEqual([-63, 11]); expect(s.flags.catilineVote).toBe(1); }
    else expect(s.log.some((l) => l.text.includes('Tullianum'))).toBe(true);
  }
});

it('Tiberius Gracchus dies in 133 BC in every game', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' });
    const tib = Object.values(s.people).find((p) => p.hist === 'tiberius')!;
    for (let m = 0; m < 12 * 8 && s.year <= -133; m++) { for (let k = 0; k < 30 && s.pending.length; k++) resolveEvent(s, 0); endMonth(s); }
    expect(tib.alive).toBe(false);
    expect(tib.deathYear).toBe(-133);
  }
});

it('the Year of Four Emperors and the Flavians keep their dates (AD 68–81)', () => {
  for (const seed of [1, 2, 3]) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'novus', seed, scenario: 'nero' });
    const reigns: string[] = [];
    let last = '';
    for (let m = 0; m < 12 * 14 && !s.gameOver; m++) {
      for (let k = 0; k < 30 && s.pending.length; k++) resolveEvent(s, 0);
      endMonth(s);
      const pr = s.princepsId ? s.people[s.princepsId] : undefined;
      const name = pr ? `${pr.hist ?? pr.cognomen ?? pr.nomen}` : '';
      if (name !== last) { reigns.push(`${name}@${s.year}`); last = name; }
    }
    expect(reigns.join(' ')).toMatch(/Galba@68 otho@69 vitellius@69 vespasian@70 titus@79 Domitianus@81/);
    expect(reigns.join(' ')).toMatch(/Domitianus@81/);
    expect(s.log.some((l) => l.text.includes('Jerusalem falls'))).toBe(true);
  }
});
