// R401: an inherited tie abroad. Each house opens the game with one friendship beyond the frontier, drawn from its
// background and the year (engine/tieAbroad.ts): a court's regard, and mostly a guest-friend there. It rolls no dice,
// and it opens Write to a Ruler Abroad to a young man whose house is known at that court.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { SCENARIOS } from '../src/data/scenarios';
import { TIES, forebear, inheritTie, tiesFor } from '../src/engine/tieAbroad';
import { foreignView, rulerNow } from '../src/engine/foreignState';
import { ACTIONS, actionShown } from '../src/engine/actions';
import type { Background, GameState } from '../src/engine/types';

const start = (scenario: string, background: Background, seed = 7): GameState =>
  createNewGame({ praenomen: 'Marcus', nomen: 'Aurelius', background, seed, scenario, startAge: 16 } as never);

describe('R401: an inherited tie abroad', () => {
  it('every old house and every trading house opens the game with a tie, at a court that stands and is at peace with Rome', () => {
    let combos = 0, tied = 0;
    for (const sc of SCENARIOS) {
      for (const bg of sc.backgrounds as Background[]) {
        const s = start(sc.id, bg);
        if (['miles', 'socius', 'provincial', 'libertus'].includes(bg)) continue; // a man from the ranks has at most a private friend (R545e)
        combos++;
        const id = s.sflags.tieAbroad;
        if (['patrician', 'nobilis', 'heir', 'novus', 'plebs'].includes(bg)) expect(id, `${sc.id} ${bg}`).toBeTruthy();
        if (!id) continue;
        tied++;
        const t = TIES.find((x) => x.id === id)!;
        const f = foreignView(s, t.power)!;
        expect(f.you, `${sc.id} ${bg}`).toBeGreaterThanOrEqual(t.regard);
        if (t.friend) {
          expect(f.friend, `${sc.id} ${bg}`).toBeTruthy();
          // the guest-friend is a noble of the court, never the man who reigns there
          expect(f.friend).not.toBe(rulerNow(s, t.power));
        }
        // the chronicle tells how the house came by it, with the numbers
        const line = s.log.find((l) => l.kind === 'world' && l.text.includes('(their regard for you +'));
        expect(line, `${sc.id} ${bg}`).toBeTruthy();
        if (t.friend) expect(line!.text).toContain(f.friend!);
        expect(line!.text.charAt(0)).toMatch(/[A-Z]/);
      }
    }
    expect(tied).toBe(combos);
  });

  it('rolls no dice: the world after the tie is the world before it', () => {
    const s = start('gracchi', 'nobilis', 11);
    const rng = s.rng;
    delete s.sflags.tieAbroad;
    inheritTie(s, 'nobilis');
    expect(s.rng).toBe(rng);
    expect(s.sflags.tieAbroad).toBeTruthy();
  });

  it('who in the house earned it goes by the years since', () => {
    expect(forebear(-91, -96)).toBe('your father');
    expect(forebear(-140, -188)).toBe('your grandfather');
    expect(forebear(-140, -202)).toBe('your grandfather'); // Zama, 62 years before: a grandfather fought there at twenty
    expect(forebear(-91, -188)).toBe('your great-grandfather');
    expect(forebear(-63, -273)).toBe('a forebear of your house');
  });

  it('each tie is offered only where its court stands in the opening years it names', () => {
    for (const sc of SCENARIOS) {
      const s = start(sc.id, 'novus');
      for (const t of tiesFor(s, 'novus')) {
        expect(s.year).toBeGreaterThanOrEqual(t.from);
        expect(s.year).toBeLessThanOrEqual(t.to);
      }
    }
  });

  it('a young man of the Subura may write to the king who knows his house, and only to him', () => {
    const s = start('gracchi', 'plebs', 3);
    const t = TIES.find((x) => x.id === s.sflags.tieAbroad)!;
    const letter = ACTIONS.find((a) => a.id === 'abroad_letter')!;
    s.player.money = 16_000; // enough for any gift (15,000 at most), far short of a rich man's fortune
    const pc = s.people[s.playerId];
    pc.senator = false;
    expect(actionShown(s, letter)).toBe(true);
    const opts = letter.arg!.options!(s) as { value: string; disabled?: string }[];
    const mine = opts.find((o) => o.value === t.power);
    if (mine) expect(mine.disabled ?? '').not.toMatch(/knows your house/);
    const others = opts.filter((o) => o.value !== t.power && !(foreignView(s, o.value)?.you));
    for (const o of others) expect(o.disabled ?? '', o.value).toMatch(/knows your house|worth 50,000|at war/);
    // without the tie, and with no seat and no fortune, there is no one to write to
    for (const id of Object.keys(s.foreign ?? {})) { const f = s.foreign![id]; delete f.friend; f.you = 0; }
    s.player.money = 500;
    expect(actionShown(s, letter)).toBe(false);
  });
});
