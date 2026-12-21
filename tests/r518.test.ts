// Round 518: kings your house knew die when history says. Herod died in 4 BC and Orodes II in 37 BC, but their records
// in the house's book of people abroad lived on, so the map and the last screen showed them at their courts a
// generation later. A king of his people's dated list dies in the last year of his reign when the next reign follows at
// once or his realm ends with him; in the year his list gives when he outlived his reign (Perseus, taken at Pydna, died a
// prisoner two years on); and in his old age, never before his reign is over, when his list says he lived on, when it
// falls silent after him, or when his was a magistrate's year.
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { POWER_DEFS, civicPower } from '../src/data/powers';
import { foreignOf } from '../src/engine/foreignState';
import { fateWords, knowExterus } from '../src/engine/exteri';
import { diesOf, kingDies, reignOf, senectusMonthly } from '../src/engine/senectus';
import { friendAt, friendsOf } from '../src/engine/iterVitae';
import { abroadLegacy } from '../src/engine/famaExterna';

/** A house with no guest-friends and no one known abroad, so each record can be set up by itself. */
const game = (sc: string, seed = 11): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc, startAge: 20 } as never);
  s.pending = [];
  for (const f of Object.values(s.foreign ?? {})) delete f.friend;
  s.exteri = {};
  return s;
};
/** Run the months to January of the year given, as the turn does (senectus runs each month; its quiet deaths each January). */
function runToYear(s: GameState, year: number): void {
  while (s.year < year || s.month !== 0) {
    s.month++;
    if (s.month > 11) { s.month = 0; s.year++; }
    s.pending = [];
    senectusMonthly(s);
  }
}
const worldLines = (s: GameState, re: RegExp) => s.log.filter((l) => l.kind === 'world' && re.test(l.text));

describe('R518: which reign is his, and when it ends', () => {
  it('Orodes II died with his reign, for the next began at once', () => {
    const s = game('catiline');
    const x = knowExterus(s, 'parthia', 'Orodes II', 'met', { note: 'met on the Euphrates' });
    expect(reignOf(x)!.last.name).toBe('Orodes II');
    expect(kingDies(x)).toBe(-37);
  });
  it('"Juba", met as a prince, is Juba I of the Numidians, and dies with his realm in 46 BC', () => {
    const s = game('catiline');
    s.year = -61;
    const x = knowExterus(s, 'numidia', 'Juba', 'met', { note: 'took a gift from your house before he came to his throne' });
    expect(reignOf(x)!.first.from).toBe(-60);
    expect(kingDies(x)).toBe(-46);
  });
  it('a man reigning again soon after is one reign: Tiridates I of Armenia lives through 58 to 72', () => {
    const s = game('nero');
    s.year = 55;
    const x = knowExterus(s, 'armenia', 'Tiridates I', 'king', {});
    expect(reignOf(x)!.last.to).toBe(72);
    expect(kingDies(x)).toBeGreaterThanOrEqual(73);
  });
  it('a king who outlived his reign dies in the year his list gives: Perseus, a prisoner, in 166 BC', () => {
    const s = game('hannibal');
    s.year = -172;
    const x = knowExterus(s, 'macedon', 'Perseus', 'king', {});
    expect(kingDies(x)).toBe(-166);
  });
  it('one who lived on, the year unknown, dies in his old age but never while he reigns (Genthius)', () => {
    const s = game('hannibal');
    s.year = -175;
    const x = knowExterus(s, 'illyrians', 'Genthius', 'king', { born: -260 });
    expect(diesOf(x)).toBeLessThan(-168);
    expect(kingDies(x)).toBe(-167);
  });
  it('a Greek magistrate\'s year is not his death: Aristaenus lives on after his last year as general', () => {
    const s = game('hannibal');
    s.year = -190;
    const x = knowExterus(s, 'achaeans', 'Aristaenus', 'met', { born: -240 });
    expect(civicPower(POWER_DEFS.achaeans)).toBe(true);
    expect(kingDies(x)).toBe(Math.max(diesOf(x), -184));
  });
  it('a man of a king\'s name whom no listed reign fits dies in his old age like anyone else', () => {
    const s = game('trajan');
    s.year = 30;
    const x = knowExterus(s, 'parthia', 'Orodes', 'met', { born: -10 });
    expect(reignOf(x)).toBeUndefined();
    expect(kingDies(x)).toBe(diesOf(x));
  });
  it('the dated lists: a death year is never before the reign ends, and no ruler both died and lived on', () => {
    for (const d of Object.values(POWER_DEFS)) for (const r of d.rulers) {
      if (r.died !== undefined) expect(r.died, `${d.id} ${r.name}`).toBeGreaterThanOrEqual(r.to);
      expect(r.died !== undefined && r.livedOn, `${d.id} ${r.name}`).toBeFalsy();
    }
  });
});

describe('R518: the record, the word home and the friendship', () => {
  it('Orodes II, known from 45 BC, is dead from 37 BC: his record keeps the year, the map greys him, word comes', () => {
    const s = game('catiline');
    s.year = -45;
    knowExterus(s, 'parthia', 'Orodes II', 'met', { note: 'met on the Euphrates as one of the Parthians' });
    runToYear(s, -38);
    expect(s.exteri![Object.keys(s.exteri!).find((k) => k.endsWith('Orodes II'))!].at).toBeUndefined();
    runToYear(s, -36);
    expect(fateWords(s, 'parthia', 'Orodes II')).toBe('died in 37 BC');
    const f = friendsOf(s).find((g) => g.name === 'Orodes II')!;
    expect(friendAt(f, -38)).toBe('abroad');
    expect(friendAt(f, -36)).toBe('dead');
    expect(worldLines(s, /^Word comes from Ctesiphon that Orodes II, King of Kings, is dead\. Your house knew him from 45 BC\.$/)).toHaveLength(1);
  });
  it('a king long dead when this is first read is put right without a word (Herod, read in AD 10)', () => {
    const s = game('catiline');
    s.year = -39;
    knowExterus(s, 'judaea', 'Herod', 'met', { note: 'your house spoke for his crown in the Senate' });
    s.year = 9; s.month = 11;
    runToYear(s, 10);
    expect(fateWords(s, 'judaea', 'Herod')).toBe('died in 4 BC');
    expect(worldLines(s, /Herod/)).toHaveLength(0);
  });
  it('a king who was the house\'s guest-friend takes the friendship with him (Juba II, AD 23)', () => {
    const s = game('trajan');
    s.year = -20;
    knowExterus(s, 'mauri', 'Juba II', 'king', { note: 'swore guest-friendship with you at his court' });
    foreignOf(s, 'mauri').friend = 'King Juba II';
    s.year = 22; s.month = 11;
    runToYear(s, 24);
    expect(foreignOf(s, 'mauri').friend).toBeUndefined();
    expect(fateWords(s, 'mauri', 'Juba II')).toBe('died in AD 23');
    expect(worldLines(s, /King Juba II of Mauretania is dead\. Your house knew him from 20 BC, and the guest-friendship was with him: your house has no friend at that court now\./)).toHaveLength(1);
  });
  it('the last screen no longer counts a dead king among the house\'s friends abroad', () => {
    const s = game('catiline');
    s.year = -45;
    knowExterus(s, 'parthia', 'Orodes II', 'met', { note: 'met on the Euphrates as one of the Parthians' });
    s.year = -40;
    expect(abroadLegacy(s).join(' ')).toMatch(/Orodes II/);
    runToYear(s, -30);
    expect(abroadLegacy(s).join(' ')).not.toMatch(/Friends of the house abroad: [^.]*Orodes II/);
  });
});
