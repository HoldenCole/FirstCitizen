// R852: the buyers' twenty-second list, the history reader's and the RPG player's.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { createNewGame, backgroundDesc } from '../src/engine/newgame';
import { beginFortuna, openNow } from '../src/engine/fortuna';
import { FORS } from '../src/data/fortuna/index';
import { EVENTS } from '../src/engine/events';
import { DATED_NEWS } from '../src/data/historyLock';
import { knownToRome, metRome } from '../src/data/firstContact';
import { sampleGame } from '../src/engine/samples';
import { feastOf, festivalOf } from '../src/engine/religionState';
import { weightOf, setQuiet } from '../src/engine/quies';
import { choosePrize, doAbove, doAgainst, doDuty, dutiesNow, monthEndChance, tentBegin, tentMonthly } from '../src/engine/papilio';
import { tentOf } from '../src/engine/papilioState';
import { newConquest } from '../src/engine/conquest/rules';
import { ordersEve } from '../src/engine/conquest/duxWays';
import { warOf } from '../src/data/conquest';
import { newHouse } from '../src/engine/conquest/dux';
import { enlist } from '../src/engine/conquest/duxRoad';
import { march } from '../src/engine/conquest/rules';
import { armiesOf, near } from '../src/engine/conquest/state';
import { atLimit, readChoice } from '../src/ui/facts';
import { spotName } from '../src/ui/spotNames';
import { endMonth } from '../src/engine/turn';
import { yearLabel } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const game = (o: Record<string, unknown> = {}): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed: 5, scenario: 'hannibal', startAge: 30, ...o } as never);

describe('the war with Hannibal', () => {
  it('no comic chance in the month of a great defeat or the one after it', () => {
    const s = game(); beginFortuna(s); s.pending = []; s.stats.monthsPlayed = 20; s.year = -216; s.month = 7;
    const free = openNow(s).length; expect(free).toBeGreaterThan(20);
    s.sflags.hwc_hannibal_cannae = 'lost';
    for (const m of [7, 8]) { s.month = m; for (const [f] of openNow(s)) expect(f.great || f.set === 'punica' || FORS[f.id].set, f.id).toBeTruthy(); expect(openNow(s).length).toBeLessThan(free / 3); }
    s.month = 9; expect(openNow(s).length).toBeGreaterThan(free / 2);
  });
  it('the autumn of 218 BC is told, in its own months', () => {
    const l = ['rhone', 'alps', 'ticinus'].map((id) => DATED_NEWS.find((x) => x.id === id)!);
    expect(l.map((x) => [x.year, x.month])).toEqual([[-218, 8], [-218, 9], [-218, 10]]);
    const s = game(); for (let i = 0; i < 10; i++) { s.pending = []; endMonth(s); }
    for (const x of l) expect(s.log.some((e) => e.text.startsWith(x.text.slice(0, 40)) && e.year === x.year && e.month === x.month), x.id).toBe(true);
  });
  it('Hannibal calls nobody out before a battle; a Gaul may', () => {
    const calls = (war: 'hannibal' | 'gaul'): number => { let n = 0; for (let i = 1; i < 70; i++) { const h = newHouse(i * 7919, warOf(war), 0), c = newConquest(war, 0, 'even', i); enlist(c, h); const a = armiesOf(c, 0).find((x) => x.chief.name === c.dux!.name || x.aide?.name === c.dux!.name), foe = armiesOf(c, 1)[0]; if (!a || !foe) continue; c.dux!.ways = []; const by = near(c, a.at).find((x) => !x.sea); if (!by) continue; foe.at = by.to; c.armies = [a, foe]; a.steps = 2; delete foe.watch; march(c, a, by.to); if (c.fight?.kind === 'field') n += ordersEve(c, c.fight).some((x) => x.way === 'duel') ? 1 : 0; } return n; };
    expect(calls('hannibal')).toBe(0); expect(calls('gaul')).toBeGreaterThan(3);
  });
  it('Philip\'s kingdom is a name in Rome before an envoy goes to it', () => {
    const s = game(); s.pending = []; expect(knownToRome(s, 'macedon')).toBe(true); expect(metRome(s, 'macedon')).toBe(false); expect(knownToRome(s, 'parthia')).toBe(false);
  });
  it('a senator called Minucius hears that the other one is of his house', () => {
    const say = (nomen: string) => EVENTS.han_minucius.text(game({ nomen }), {}); expect(say('Minucius')).toContain('a kinsman of yours'); expect(say('Vibius')).not.toContain('kinsman');
  });
});

describe('dates', () => {
  it('a scene to try stands in the month and year of its own day', () => {
    const at = (id: 'siege' | 'wall') => { const s = sampleGame(id, 3)!; return [yearLabel(s.year), s.month]; };
    expect(at('siege')).toEqual(['86 BC', 2]); expect(at('wall')).toEqual(['52 BC', 8]);
  });
  it('the festival year has no holes while the old calendar stands', () => {
    for (const y of [-218, -50, 100, 300]) for (let m = 0; m < 12; m++) expect(feastOf(y, m), `${y} ${m}`).toBeTruthy();
    expect(feastOf(400, 4)).toBe(festivalOf(400, 4));
  });
  it('who begins as a centurion is not handed a borrowed sword', () => { expect(backgroundDesc('miles', 'social')).toContain('borrowed sword'); expect(backgroundDesc('miles', 'social', true)).toMatch(/eighty men/); expect(backgroundDesc('miles', 'social', true)).not.toContain('borrowed'); });
});

describe('odds that are kept', () => {
  it('the man at the centurion\'s stool is not a centurion\'s own self', () => { const s = game({ background: 'miles' }); s.player.soldier!.rank = 0; expect(spotName(s, 'staff')).toBe('The centurion'); s.player.soldier!.rank = 3; expect(spotName(s, 'staff')).toBe('The first spear'); });
  it('the soldier\'s chance is what comes of it when the other man has had his month', () => {
    let said = 0, won = 0, n = 0;
    for (let i = 0; i < 260; i++) {
      const s = game({ background: 'miles', seed: i * 77 + 5 }); s.pending = []; setQuiet(s, true); tentBegin(s); choosePrize(s, tentOf(s)!.offer[0]);
      for (let m = 0; m < 8 && tentOf(s)?.c; m++) {
        s.player.actionsLeft = 3; s.pending = []; doAgainst(s, 'wrestle'); doAbove(s, 'wine'); const d = dutiesNow(s).find((x) => !x.why); if (d && tentOf(s)?.c) doDuty(s, d.id);
        const c = tentOf(s)?.c; if (!c) break; const last = c.day === 1, p = monthEndChance(s); expect(p).toBeGreaterThanOrEqual(0); expect(p).toBeLessThanOrEqual(0.95);
        tentMonthly(s); if (last) { n++; said += p; won += tentOf(s)?.end?.won ? 1 : 0; }
      }
    }
    expect(n).toBeGreaterThan(120); expect(Math.abs(said - won) / n).toBeLessThan(0.08);
  });
  it('a gain that cannot be had is shown as that, and not as an outcome', () => {
    const f = JSON.stringify(atLimit(readChoice('60%: influence +0; otherwise influence −3, stress +3', 'words'), true)); expect(f).toContain('at its limit'); expect(f).not.toContain('He does not');
    expect(JSON.stringify(readChoice('52%: a secret slips. Otherwise you hear only bad poetry (stress −2)', 'words'))).toContain('"otherName":"You hear only bad poetry"');
  });
  it('the evening when he has what he wanted is his own, and no servant\'s', () => { const s = game(); s.sflags.vow = 'safe'; expect(weightOf(s, { eventId: 'propos_met', ctx: { k: 'safe' } } as never)).toBe('great'); });
});
