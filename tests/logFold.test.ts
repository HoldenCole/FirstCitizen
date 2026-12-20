import { describe, it, expect } from 'vitest';
import { chronicleItems, foldSummary, sideItems } from '../src/ui/logFold';
import type { LogEntry } from '../src/engine/types';

const e = (month: number, kind: LogEntry['kind'], text: string, year = -38): LogEntry => ({ year, month, kind, text });

describe('the side log folds a month of small notices', () => {
  it('folds the deaths of other men into one line, and keeps a death in the family apart', () => {
    const names = ['T. Cornelius Cethegus', 'C. Popillius Laenas', 'Q. Calpurnius Bibulus', 'A. Didius', 'M. Mucius Scaevola', 'Sex. Sempronius Asellio', 'L. Aelius Seianus', 'P. Marcius Censorinus', 'Cn. Domitius', 'M. Licinius', 'Ti. Gracchus'];
    const log = [
      e(11, 'info', 'Attend to Your Post: You inspect the camp.', -39),
      ...names.map((n) => e(0, 'info', `${n} has died.`)),
      e(0, 'family', 'Valeria Tertia has died.'),
      e(0, 'politics', 'A new year begins: 38 BC, the consulship of Cn. Domitius Ahenobarbus and T. Lutatius Cerco.'),
    ];
    const items = sideItems(log);
    const folds = items.filter((i) => i.fold);
    expect(folds.length).toBe(1);
    expect(folds[0].fold!.items.length).toBe(11);
    expect(foldSummary('death', folds[0].fold!.items)).toBe('Eleven deaths this month: Ti. Gracchus, M. Licinius and nine more.');
    expect(items.some((i) => !i.fold && i.l.text === 'Valeria Tertia has died.')).toBe(true);
    // newest first, one line per fold
    expect(items[0].l.text).toMatch(/^A new year begins/);
    expect(items.length).toBe(4);
  });

  it('folds one action\'s results and the Senate\'s votes within a month, not across months', () => {
    const log = [
      e(10, 'info', 'Attend to Your Post: A month of route marches.', -39),
      e(11, 'info', 'Attend to Your Post: Deserters are brought in.', -39),
      e(11, 'info', 'Attend to Your Post: You ride the forts.', -39),
      e(11, 'politics', 'PASSED: Votive Games for Hercules Victor (354 for, 248 against).', -39),
      e(11, 'politics', 'REJECTED: A Grain Law (100 for, 400 against).', -39),
      e(11, 'politics', 'PASSED: Censure T. Calpurnius Bibulus (336 for, 264 against).', -39),
    ];
    const items = sideItems(log);
    const posts = items.filter((i) => i.fold?.kind === 'head:Attend to Your Post');
    expect(posts.length).toBe(1);
    expect(posts[0].fold!.items.length).toBe(2);
    expect(items.some((i) => !i.fold && i.l.month === 10)).toBe(true);
    const votes = items.find((i) => i.fold?.kind === 'vote')!;
    expect(foldSummary('vote', votes.fold!.items)).toBe('Three votes in the Senate this month: two passed, one rejected.');
  });

  it('leaves a lone notice as a plain line', () => {
    const items = sideItems([e(0, 'info', 'M. Pompeius Probus has died.'), e(0, 'info', 'Market: Oil is dear.')]);
    expect(items.every((i) => !i.fold)).toBe(true);
  });
});

describe('the Chronicle folds a run of one notice across months', () => {
  it('folds three years of a governor\'s monthly assizes into one line, and keeps what breaks the run apart', () => {
    const log: LogEntry[] = [];
    for (let m = 0; m < 36; m++) log.push(e(m % 12, 'info', `Govern Justly: The assizes at Corduba, month ${m + 1}.`, -61 + Math.floor(m / 12)));
    log.splice(20, 0, e(8, 'war', 'WAR: the Lusitanians raid the valley of the Baetis.', -60));
    const items = chronicleItems([...log].reverse());
    // the run, broken once by the war: two folds and the war line between them
    expect(items.length).toBe(3);
    expect(items[0].fold!.items.length).toBe(16);
    expect(items[1].fold).toBeUndefined();
    expect(items[2].fold!.items.length).toBe(20);
    expect(items[2].fold!.items.at(-1)!.year).toBe(-61);
    // across months, the summary does not say "this month"
    const deaths = [e(3, 'info', 'A. Didius has died.'), e(4, 'info', 'Cn. Domitius has died.')];
    expect(foldSummary('death', chronicleItems(deaths)[0].fold!.items)).toBe('Two deaths: A. Didius, Cn. Domitius.');
    // a lone notice stays a plain line
    expect(chronicleItems([e(1, 'info', 'Govern Justly: one month.')])[0].fold).toBeUndefined();
  });
});
