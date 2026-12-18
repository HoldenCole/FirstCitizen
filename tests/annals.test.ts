import { describe, it, expect } from 'vitest';
import { createNewGame, endMonth, migrate } from '../src/engine/game';
import { ANNAL_LINES, annalLine, annalsForView, annalsYearly, digestYear, seedAnnals } from '../src/engine/annals';
import { yearLabel } from '../src/engine/util';

const fresh = () => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 77 });

describe('the annals of the house', () => {
  it('a scene keeps its title and the choice made, not the whole result', () => {
    expect(annalLine({ year: -63, month: 3, kind: 'event', text: 'The Vestal\'s Lot: Offer your daughter. — The lot passes her by. +2 pietas' })).toBe('The Vestal\'s Lot: Offer your daughter.');
    expect(annalLine({ year: -63, month: 3, kind: 'war', text: 'Victory over the Gauls! (Your legions cheer.) The Senate votes a thanksgiving.' })).toBe('Victory over the Gauls!');
  });

  it('a closed year keeps its milestones first, then its weightiest lines, and nothing routine', () => {
    const s = fresh();
    const y = s.year;
    s.log = [];
    s.player.houseHistory.push(`${yearLabel(y)}: Marcus was elected quaestor.`);
    s.log.push({ year: y, month: 1, kind: 'info', text: 'Study Rhetoric: you read Demosthenes.' });
    s.log.push({ year: y, month: 2, kind: 'politics', text: 'The Senate debates the grain law. You speak for it.' });
    s.log.push({ year: y, month: 3, kind: 'family', text: 'A son is born to your house.' });
    s.log.push({ year: y, month: 4, kind: 'event', text: 'A Letter from Rhodes: Answer him warmly. — He sends wine.' });
    const lines = digestYear(s, y);
    expect(lines[0]).toBe('Marcus was elected quaestor.');
    expect(lines).toContain('A son is born to your house.');
    expect(lines).toContain('A Letter from Rhodes: Answer him warmly.');
    expect(lines.some((l) => l.startsWith('Study Rhetoric'))).toBe(false);
    expect(lines.length).toBeLessThanOrEqual(ANNAL_LINES);
  });

  it('the calendar turning writes the year into the annals, and they outlive the log', () => {
    const s = fresh();
    const first = s.year;
    for (let i = 0; i < 40 && !s.gameOver; i++) {
      s.pending = [];
      s.log.push({ year: s.year, month: s.month, kind: 'politics', text: `A speech in month ${i}.` });
      endMonth(s);
    }
    expect(s.annals?.length).toBeGreaterThanOrEqual(3);
    expect(s.annals![0].year).toBe(first);
    s.log = [];
    expect(s.annals![0].lines.length).toBeGreaterThan(0);
    const view = annalsForView(s);
    expect(view[0].year).toBe(first);
  });

  it('writing a year twice keeps one entry for it', () => {
    const s = fresh();
    s.log.push({ year: s.year, month: 0, kind: 'politics', text: 'A speech.' });
    annalsYearly(s);
    annalsYearly(s);
    expect(s.annals!.filter((a) => a.year === s.year).length).toBe(1);
  });

  it('an old save starts its annals from what its log still holds', () => {
    const s = fresh();
    const prev = s.year - 1 === 0 ? -1 : s.year - 1;
    s.log.push({ year: prev, month: 5, kind: 'war', text: 'Your legion holds the ford.' });
    expect(seedAnnals(s).some((a) => a.year === prev)).toBe(true);
    const old = JSON.parse(JSON.stringify(s));
    old.version = 11;
    delete old.annals;
    const m = migrate(old);
    expect(m.annals?.some((a) => a.year === prev)).toBe(true);
  });
});
