import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { ACTIONS } from '../src/engine/actions';
import { DECISIONS } from '../src/engine/decisions';
import { EVENTS } from '../src/engine/events';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { courtBenches } from '../src/engine/oratio';
import { byVoice } from '../src/engine/tally';
import { byHand, hisToAnswer } from '../src/engine/quies';
import { LIS, type LisT } from '../src/data/lis';
import { shortened } from '../src/ui/brief';

const words = (o: Partial<LisT>): LisT => ({ F: 'Petronia Prisca', f: 'Petronia', G: 'Petronii', he: 'she', him: 'her', his: 'her', He: 'She', His: 'Her', cls: 'noble', noble: true, poor: false, dead: true, hall: 'hall',
  mum: 'your mother', Mum: 'Your mother', hasMum: true, farm: 'your farm', town: 'Nola', slave: 'Dama', patron: 'your patron', pa: 'your father', did: () => false, court: 'the court', judge: 'the judge', Judge: 'The judge', open: '', bishop: false,
  fee: (n) => n, price: 4000, year: 303, ...o });
const told = (i: number, o: Partial<LisT> = {}): string | undefined => byHand(`lis_nomen_${i + 1}`, LIS.nomen.scenes[i].beat(words(o)).text);

describe('R805: the short telling of the bought-up debt knows who holds the papers', () => {
  it('a woman is called she', () => {
    for (let i = 0; i < 6; i++) { const t = told(i); expect(t, `scene ${i + 1}`).toBeTruthy(); expect(t, `scene ${i + 1}`).not.toMatch(/\$\d/); }
    expect(told(0)).toContain('She lays out nineteen papers');
    expect(told(1)).toContain('my dear," she says');
    expect(told(2)).toContain('Petronia once lent your father her sister\'s dowry');
    expect(told(4)).toContain('blood on her ear');
    expect(told(5)).toContain('She wants 4,000 denarii');
  });
  it('and a man he', () => {
    const man = { f: 'Petronius', he: 'he', him: 'him', his: 'his', He: 'He', His: 'His' };
    expect(told(1, man)).toContain('my dear," he says'); expect(told(2, man)).toContain('his sister\'s dowry'); expect(told(4, man)).toContain('blood on his ear');
  });
  it('a poor family loses a pot and a blanket, not the silver and a mule', () => {
    const t = told(1, { poor: true, noble: false, cls: 'poor' }); expect(t).toContain('the good pot'); expect(t).not.toContain('silver');
  });
  it('who has no mother hears it from the old nurse', () => {
    const o = { mum: 'the old nurse', Mum: 'The old nurse', hasMum: false };
    for (let i = 0; i < 6; i++) expect(told(i, o)).not.toMatch(/[Yy]our mother/);
  });
});

describe('R805: nobody gives a word for a vote but the man himself', () => {
  it('a favour called in for the House is his to answer', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Valerius', background: 'nobilis', scenario: 'catiline', seed: 7 });
    const p = Object.values(s.people).find((x) => x.alive && x.senator && x.familyId !== s.playerFamilyId && Math.abs(x.opinion) < 20)!;
    s.senate.motion = { ...(s.senate.motion ?? {}), id: 'm1', title: 'The Marcian water' } as never;
    const pe = { eventId: 'favour_called', ctx: { person: p.id, want: 'for', motion: 'm1' } };
    expect(EVENTS.favour_called.valid!(s, pe.ctx)).toBe(true); expect(hisToAnswer(s, pe)).toBe(true);
  });
});

describe('R805: an action\'s words are cut where a sentence can end', () => {
  it('no hanging word, no open bracket, no half condition, and whole sentences first', () => {
    for (const d of [...ACTIONS, ...DECISIONS].map((a) => a.desc)) for (const n of [14, 20, 24, 30]) {
      const t = shortened(d, n); if (!t || t === d) continue;
      expect(t).not.toMatch(/\b(?:that|and|but|or|for|to|of|if|when|with|the|an?|by|from)\.$/i);
      expect(t.split('(').length, t).toBe(t.split(')').length);
      expect(t).not.toMatch(/[.!?] (?:If|When|Since|Although) [^,.]*\.$/);
    }
    expect(shortened('March your legions on Rome. Win, and the Republic is yours. Lose, and you are a public enemy, and every man may kill you.', 14)).toBe('March your legions on Rome. Win, and the Republic is yours.');
  });
});

describe('R805: the institutions of the year', () => {
  it('a jury is of senators, then of knights, then of three orders', () => {
    expect(courtBenches(-140).join()).not.toMatch(/knight|treasury/i); expect(courtBenches(-110).join()).toMatch(/knights/); expect(courtBenches(-75).join()).not.toMatch(/knight|treasury/i);
    expect(courtBenches(-63)).toContain('The treasury men'); expect(courtBenches(19)).not.toContain('The treasury men');
    for (const y of [-140, -110, -75, -63, 19]) expect(new Set(courtBenches(y)).size).toBe(5);
  });
  it('the vote is given aloud until the ballot laws of 139 and 131 BC', () => {
    expect([byVoice(-140), byVoice(-139), byVoice(-135, true), byVoice(-131, true)]).toEqual([true, false, true, false]);
  });
});
