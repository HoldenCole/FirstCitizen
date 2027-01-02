// R904: a quieter page of his own, and things told once.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { matchNoWords, noteRefusal } from '../src/engine/family';
import { dealWorks } from '../src/engine/incepta';
import { dealDays } from '../src/engine/noti';
import { openStreet } from '../src/engine/vicus';
import { player } from '../src/engine/util';
import { got } from '../src/ui/noti';
import type { Match } from '../src/engine/family';

const boy = (seed: number, startAge = 8) => createNewGame({ seed, praenomen: 'Gaius', nomen: 'Gavius', cognomen: '', background: 'plebs', traits: [], scenario: 'hannibal', startAge });

describe('R904', () => {
  it('less strain is good news, and more of it is bad', () => {
    const cls = (f: string) => (got(f) as unknown as { props: { class: string } }).props.class;
    expect([cls('−2 Stress'), cls('+1 Stress'), cls('Rufio +4'), cls('Rufio −4'), cls('stress −6')]).toEqual(['up', 'down', 'up', 'down', 'up']);
  });
  it('the guardian is named once in the day-book', () => {
    for (let seed = 1; seed < 6; seed++) expect(boy(seed).log.filter((l) => /guardian/.test(l.text)).length).toBe(1);
  });
  it('a boy who can swim is not taught it again', () => {
    let seen = 0;
    for (let seed = 1; seed < 30; seed++) for (const can of [0, 1]) {
      const s = boy(seed); s.pending = []; if (can) s.flags.gra_swim = 1;
      if (!openStreet(s)) continue;
      dealDays(s); dealWorks(s); const has = s.vicus!.work!.now.some((w) => w.id === 'swim'); if (can) expect(has).toBe(false); else if (has) seen++;
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('houses that say no do not all say it in the same words', () => {
    const s = createNewGame({ seed: 3, praenomen: 'Gaius', nomen: 'Gavius', cognomen: '', background: 'nobilis', traits: [], scenario: 'gracchi', startAge: 24 });
    const low = Object.values(s.families).filter((f) => !f.isPlayer).sort((a, b) => a.prestige - b.prestige)[0]; low.relation = 0; low.prestige = 1;
    const m = { person: { ...player(s), familyId: low.id }, houseId: low.id } as unknown as Match, said = new Set<string>();
    for (let i = 0; i < 4; i++) { said.add(matchNoWords(s, m)); noteRefusal(s, `p${i}`); }
    expect(said.size).toBe(4);
  });
});
