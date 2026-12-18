import { describe, it, expect } from 'vitest';
import { createNewGame, endMonth, migrate } from '../src/engine/game';
import { ANNAL_LINES, annalLine, annalsForView, annalsYearly, consulsLine, digestYear, seedAnnals } from '../src/engine/annals';
import { choiceVoice, pastVoice } from '../src/engine/annalVoice';
import { shortName, yearLabel } from '../src/engine/util';

const fresh = () => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 77 });

describe('the annals of the house', () => {
  it('a scene keeps its title and the choice made, told in the past, not the whole result', () => {
    expect(annalLine({ year: -63, month: 3, kind: 'event', text: 'The Vestal\'s Lot: Offer your daughter. — The lot passes her by. +2 pietas' }, 'Marcus')).toBe('The Vestal\'s Lot: Marcus offered his daughter.');
    expect(annalLine({ year: -63, month: 3, kind: 'event', text: 'Back to Rome: Return to Rome. — You are home.' }, 'Marcus')).toBe('Back to Rome: Marcus returned to Rome.');
    expect(annalLine({ year: -63, month: 3, kind: 'war', text: 'Victory over the Gauls! (Your legions cheer.) The Senate votes a thanksgiving.' }, 'Marcus')).toBe('Victory over the Gauls!');
    expect(annalLine({ year: -63, month: 3, kind: 'politics', text: 'You lay charges against C. Octavius. The trial is set for next month.' }, 'Marcus')).toBe('Marcus laid charges against C. Octavius.');
  });

  it('the annalist speaks of the man in the past, and leaves quoted words alone', () => {
    expect(choiceVoice('Write back to every friend you have.', 'Marcus')).toBe('Marcus wrote back to every friend he had.');
    expect(choiceVoice('"So be it."', 'Marcus')).toBe('“So be it,” said Marcus.');
    expect(choiceVoice('Clemency: pardon them all.', 'Marcus')).toBe('Marcus chose clemency: he pardoned them all.');
    expect(choiceVoice('A quiet family celebration.', 'Marcus')).toBe('Marcus chose a quiet family celebration.');
    expect(choiceVoice('With your century.', 'Marcus')).toBe('With his century.');
    expect(choiceVoice('Laugh: "You do not know whom you have caught."', 'Marcus')).toBe('Marcus laughed: "You do not know whom you have caught."');
    expect(pastVoice('Disaster: Roman arms are defeated by the Franks.', 'Marcus')).toBe('Disaster: Roman arms were defeated by the Franks.');
    expect(pastVoice('Your reputation grows: you are now an improver.', 'Marcus')).toBe("Marcus' reputation grew: he was now an improver.");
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
    expect(lines).toContain('A son was born to the house.');
    expect(lines).toContain('A Letter from Rhodes: Marcus answered him warmly.');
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
  it('a death is told once: the cause joins the chronicle, the heir and the funeral join the death', () => {
    const s = fresh();
    const y = s.year;
    const pc = s.people[s.playerId];
    s.log = [];
    s.player.houseHistory.push(`${yearLabel(y)}: death of Marcus Tullius, consul, aged 85.`);
    s.log.push({ year: y, month: 1, kind: 'family', text: 'Tullia Minor has died of a fever.' });
    s.log.push({ year: y, month: 1, kind: 'event', text: 'Mourning: Quietly, with the family alone. — The pyre is lit at dusk.' });
    s.log.push({ year: y, month: 2, kind: 'bad', text: 'Marcus Tullius dies suddenly, of a stroke at his own table, aged 85.' });
    s.log.push({ year: y, month: 2, kind: 'event', text: 'The Death of Marcus Tullius: Take up the burden of the house. — You are the head of the house now.' });
    const lines = digestYear(s, y);
    expect(lines[0]).toBe(`Marcus Tullius, consul, died suddenly, of a stroke at his own table, aged 85. ${pc.praenomen} took up the burden of the house.`);
    expect(lines).toContain('Tullia Minor died of a fever, and was buried quietly, with the family alone.');
    expect(lines.filter((l) => /Marcus Tullius/.test(l)).length).toBe(1);
    expect(lines.some((l) => l.startsWith('Mourning'))).toBe(false);
  });

  it('each year is headed by its consuls, apart from its lines', () => {
    const s = fresh();
    const [a, b] = s.magistrates.consul!.map((id) => s.people[id]);
    s.log.push({ year: s.year, month: 0, kind: 'politics', text: 'A speech.' });
    annalsYearly(s);
    const entry = s.annals!.find((x) => x.year === s.year)!;
    expect(entry.lines[0]).toBe(`In the consulship of ${shortName(a)} and ${shortName(b)}.`);
    expect(consulsLine(s, s.year)).toMatch(/^In the consulship of .+ and .+\.$/);
    expect(consulsLine({ ...s, year: 330, magistrates: {}, log: [], people: {} } as typeof s, 329)).toBe('');
    const view = annalsForView(s).find((x) => x.year === s.year)!;
    expect(view.consuls).toBe(consulsLine(s, s.year));
    expect(view.lines.some((l) => l.startsWith('In the consulship'))).toBe(false);
  });

  it('the late empire counts its years by indictions too', () => {
    const s = fresh();
    const t = { ...s, year: 314, log: [{ year: 313, month: 0, kind: 'politics' as const, text: 'A new year begins: AD 313, the consulship of Constantinus and Licinius.' }] };
    expect(consulsLine(t as typeof s, 313)).toBe('In the consulship of Constantinus and Licinius, in the first indiction.');
    const u = { ...s, year: 400, log: [{ year: 320, month: 0, kind: 'politics' as const, text: 'A new year begins: AD 320, with no consuls.' }] };
    expect(consulsLine(u as typeof s, 320)).toBe('In a year without consuls, in the eighth indiction.');
  });

  it('a year written by an older annalist is told again in the new voice', () => {
    const s = fresh();
    s.annals = [{ year: s.year - 1 || -1, who: 'M. Tullius', age: 20, lines: ['Back to Rome: Return to Rome.', 'You lay charges against C. Octavius.'] }];
    const v = annalsForView(s)[0];
    expect(v.lines).toEqual(['Back to Rome: Marcus returned to Rome.', 'Marcus laid charges against C. Octavius.']);
  });
});
