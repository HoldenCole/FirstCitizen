// Round 819: what the buyers of 26 December named. A sure poll is still his to watch; a creditor can be paid; the Senate after Cannae; a man
// without land has no bailiff; one line for a thing that went up and down in one answer; the races of 218 BC.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { readFileSync } from 'node:fs';
import { createNewGame } from '../src/engine/newgame';
import { strike, strokes } from '../src/engine/certamen';
import { ACTIONS } from '../src/engine/actions';
import { npcGovernors } from '../src/engine/provstate';
import { readResult } from '../src/ui/facts';
import type { GameState } from '../src/engine/types';

const life = (scenario: string, background = 'nobilis', seed = 5): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background, seed, scenario } as never);

describe('what the buyers named', () => {
  it('a sure poll is not counted before he has seen it', () => { expect(readFileSync('src/ui/comitia.tsx', 'utf8')).not.toMatch(/dayChance\(s, 240\)/); });
  it('a creditor can be paid in full: he signs, and the debt is gone', () => {
    const s = life('gracchi'), foe = Object.values(s.people).find((p) => p.alive && p.senator && p.familyId !== s.playerFamilyId)!;
    s.player.money = 50_000; s.player.debts = [{ personId: foe.id, amount: 6000, due: 1 }, { personId: 'x', amount: 5000, due: 9 }] as never; s.player.actionsLeft = 2;
    s.player.certamen = { key: 'debt', man: s.playerId, foe: foe.id, start: 0, until: 1e9, b: { t: 'doors', need: [3, 4, 4], sand: [3, 4, 5], sum: [7000, 2000, 2000], mark: 0, seized: 0 } } as never;
    const all = strokes(s, 0).find((x) => x.id === 'all')!; expect(all.why).toBeFalsy(); expect(all.p).toBe(1);
    expect(strike(s, 'all', 0)).toBe(true);
    expect(s.player.money).toBe(43_000); expect(s.player.debts).toEqual([{ personId: 'x', amount: 4000, due: 9 }]);
    s.player.money = 100; expect(strokes(s, 1).find((x) => x.id === 'all')!.why).toBeTruthy();
  });
  it('a man without land hears no news of his farms on market day', () => {
    for (const land of [false, true]) {
      const s = life('gracchi', 'plebs'), day = ACTIONS.find((a) => a.id === 'market_day')!; s.player.properties = land ? [{ id: 'p1', type: 'farm', boughtYear: -145, condition: 100 }] as never : [];
      const kinds: string[] = []; for (let i = 0; i < 8; i++) { s.pending = []; day.run(s); kinds.push(String(s.pending[0].ctx.kind)); }
      expect(kinds.includes('farms')).toBe(land);
    }
  });
  it('one thing that goes up and down in one answer is one line, with both in brackets', () => {
    const f = readResult('It goes badly, dignitas −4. They cheer you home, dignitas +2').facts; expect(f).toHaveLength(1);
    expect(`${f[0].label} ${f[0].value} ${f[0].note} ${f[0].cls}`).toBe('Dignitas −2 (−4, +2) down');
    expect(readResult('You sweat, stress +2. You sleep, stress −2').facts.map((x) => x.value)).toEqual(['as it was']);
  });
  it('Fabius is in Rome in 216 BC', () => {
    const s = life('hannibal'), f = Object.values(s.people).find((p) => p.hist === 'fabius')!; f.offices.push({ office: 'dictator', year: -217 }, { office: 'consul', year: -217 }); s.year = -216;
    expect(Object.values(npcGovernors(s)).some((p) => p.id === f.id)).toBe(false);
  });
  it('an emperor keeps his own name, and the true consuls sit in the year each life begins', () => {
    for (const [sc, cons, who] of [['tiberius', ['Junius', 'Norbanus'], 'Tiberius'], ['nero', ['Catius', 'Galerius'], 'Nero'], ['trajan', [], 'Marcus Ulpius Traianus'], ['hannibal', ['Cornelius', 'Sempronius'], '']] as const) for (const seed of [1, 2, 3, 4]) {
      const s = life(sc, 'nobilis', seed);
      if (cons.length) expect(s.magistrates.consul.map((id) => s.people[id].nomen).sort(), `${sc} ${seed}`).toEqual([...cons]);
      if (who) expect(s.people[s.princepsId!].thrown, `${sc} ${seed}`).toBeUndefined();
    }
  });
});
