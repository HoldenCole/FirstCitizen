// R709: the western provinces after 407, a governor's life there, the end of the old rites, ordinary months of catastrophe,
// and gold. Each block says what would have been wrong before.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { endMonth } from '../src/engine/turn';
import { governsLate } from '../src/engine/gubernator';
import { conventusMonthly } from '../src/engine/conventus';
import { provincesMonthly } from '../src/engine/provinces';
import { limesMonthly } from '../src/engine/limes';
import { magnaHolds } from '../src/engine/magnaeProvinciae';
import { mayLive } from '../src/engine/annusProvinciae';
import { giveCommand } from '../src/engine/military';
import { hisToGive, obeysRome } from '../src/engine/galliae';
import { heldAt } from '../src/data/occidens';
import { FESTIVALS, collegeOf, electionReligion, festivalOf } from '../src/engine/religionState';
import { patron, patronBattle, patronsFor } from '../src/engine/faithState';
import { deorumFinisMonthly, endedNow } from '../src/engine/deorumFinis';
import { ACTIONS, actionBlocked, actionShown, performAction } from '../src/engine/actions';
import { CONSUL_DECREES } from '../src/engine/offices';
import { rel } from '../src/engine/religionState';
import { darkTime, dutyThen, notNow, shutIn } from '../src/engine/malaTempora';
import { malaMonthly } from '../src/engine/malaActiones';
import { hingeDaysMonthly } from '../src/engine/hingeDays';
import { coinWords, bare, sum, treasuryShown } from '../src/data/coinage';
import { dated } from '../src/data/datedThings';
import type { GameState } from '../src/engine/types';

function at(year: number, month = 5, seed = 11): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'constantine' } as never);
  s.year = year; s.month = month; s.pending = []; s.world.wars = [];
  const p = s.people[s.playerId];
  p.birthYear = year - 45; p.senator = true;
  s.player.inRome = true;
  return s;
}
const govern = (s: GameState, province: string, years = 3): GameState => { giveCommand(s, 'consul', province, { legions: 0, years, imperial: true }); return s; };

describe('the West as it stood', () => {
  it('knows who holds what, by the year', () => {
    expect(heldAt('w_aquitania', 417 * 12)).toBeUndefined();
    expect(heldAt('w_aquitania', 420 * 12)).toBe('gothi_t');
    for (const [prov, last] of [['britannia', 409], ['africa', 439]] as const) {
      const s = at(last + 3); s.flags.westAt = (last + 3) * 12;
      expect(obeysRome(s, prov), prov).toBe(false);
      expect(hisToGive(s, prov), prov).toBe(false);
    }
  });
});

describe('a governor in the West after 407', () => {
  it('goes out under the right title and is met by his clerks, not by lictors and publicani', () => {
    const s = govern(at(425), 'gallia_transalpina');
    const e = s.pending.find((x) => x.ctx.province === 'gallia_transalpina')!;
    expect(e.eventId).toBe('gub_arrival');
    const text = (EVENTS.gub_arrival.text as (s: GameState, c: unknown) => string)(s, e.ctx);
    expect(text).not.toMatch(/lictor|publican/i);
    expect(s.log.some((l) => /vicar of the Seven Provinces/.test(l.text))).toBe(true);
    EVENTS.gub_arrival.options[0].effect(s, e.ctx);
    expect(s.player.command!.edict).toBe('provincials');
  });
  it('hears nothing of circuits, silver dinners, market days on the Rhine or the older years in a province', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const s = govern(at(425, 5, seed), 'gallia_transalpina');
      expect(mayLive(s)).toEqual([]);
      expect(magnaHolds(s)).toBe(false);
      const met: string[] = [];
      for (let i = 0; i < 30; i++) {
        s.pending = []; s.stats.monthsPlayed++; if (++s.month > 11) { s.month = 0; s.year++; }
        s.player.command!.untilYear = s.year + 1;
        provincesMonthly(s); conventusMonthly(s); limesMonthly(s);
        met.push(...s.pending.map((e) => e.eventId));
      }
      expect(met.filter((x) => /^(prov_|conventus_|limes_)/.test(x))).toEqual([]);
    }
  });
  it('an older governor still has them', () => {
    const s = at(200); s.player.command = { province: 'gallia_transalpina', legions: 0, loyalty: 50, untilYear: 202, extorted: 0 } as never;
    expect(governsLate(s)).toBe(false);
    expect(mayLive(s).length).toBeGreaterThan(0);
  });
  it('is told the story of Domnulus, a scene at a time and months apart, and the last remembers the first', () => {
    const s = govern(at(425, 0), 'gallia_transalpina', 3), met: [string, number][] = [];
    for (let i = 0; i < 46 && s.player.command && !s.gameOver; i++) {
      for (const e of [...s.pending]) {
        s.pending = s.pending.filter((x) => x !== e);
        if (!e.eventId.startsWith('gub_')) continue;
        met.push([e.eventId, i]);
        EVENTS[e.eventId].options[e.eventId === 'gub_guest' ? 1 : 0].effect(s, e.ctx);
      }
      s.people[s.playerId].health = 90; s.player.stress = 10;
      endMonth(s);
    }
    expect(met.map((x) => x[0])).toEqual(['gub_arrival', 'gub_book', 'gub_guest', 'gub_bagaudae', 'gub_bishop', 'gub_letter', 'gub_leave']);
    for (let i = 2; i < met.length; i++) expect(met[i][1] - met[i - 1][1]).toBeGreaterThanOrEqual(3);
  }, 60_000);
  it('in 436 Narbo starves, and in the new year Litorius\' horsemen bring two measures each', () => {
    // each date from a fresh game: one that was set down in the fifth century does not stay on history's rails for years
    const seen = [[436, 9], [437, 1], [439, 8]].map(([y, m]) => {
      const s = govern(at(y, m), 'gallia_transalpina', 3);
      s.pending = []; s.flags.westAt = y * 12 + m;
      hingeDaysMonthly(s);
      return s.pending.find((e) => e.eventId.startsWith('gub_'))?.eventId;
    });
    expect(seen).toEqual(['gub_shoe', 'gub_wheat', 'gub_peace']);
  }, 60_000);
});

describe('the old religion of the state ends when it ended', () => {
  it('no games are voted to a god once the treasury has stopped paying for the gods', () => {
    const games = CONSUL_DECREES.find((d) => d.id === 'games')!;
    expect(games.title(at(370))).toContain('Votive Games');
    for (const y of [383, 400, 440]) expect(games.title(at(y))).toBe('Games for the Emperors\' Health');
  });
  it('the four colleges go one by one, each with its reason, and the last man of each has a scene', () => {
    for (const [k, y, m] of [['epulo', 391, 2], ['augur', 392, 10], ['pontifex', 394, 9], ['xvvir', 407, 4]] as const) {
      const s = at(y, m - 1);
      s.people[s.playerId].traits.push(k);
      deorumFinisMonthly(s);
      expect(collegeOf(s), k).toBe(k);
      expect(endedNow(s, k)).toBeUndefined();
      s.month = m; deorumFinisMonthly(s);
      expect(collegeOf(s), k).toBeUndefined();
      expect(endedNow(s, k)!.why).toContain(String(y));
      expect(s.pending).toEqual([{ eventId: 'finis_collegii', ctx: { k } }]);
      s.pending = []; deorumFinisMonthly(s);
      expect(s.pending).toEqual([]);
    }
  });
  it('Mars and Jupiter do nothing for a house after November 392, and cannot be chosen from 391', () => {
    const s = at(392, 9);
    rel(s).patron = 'mars'; expect(patronBattle(s)).toBeGreaterThan(0);
    s.month = 10; expect([patron(s), patronBattle(s)]).toEqual([undefined, 0]);
    rel(s).patron = 'jupiter'; expect(electionReligion(s).map((x) => x[0]).join()).not.toMatch(/Jupiter/);
    expect(patronsFor(at(380)).some((p) => p.id === 'mars')).toBe(true);
    expect(patronsFor(at(391, 5))).toEqual([]);
    rel(s).cults.push('christ'); rel(s).patron = 'peter';
    expect(patron(s)).toBe('peter');
  });
  it('the festival year is the one they kept', () => {
    expect(festivalOf(380, 9)).toBe(FESTIVALS[9]);
    expect([festivalOf(420, 3), festivalOf(420, 11)]).toEqual(['Easter', 'Christmas']);
  });
  it('a Christian layman may found a church, and plead for the Church once he is chosen', () => {
    const act = (id: string) => ACTIONS.find((a) => a.id === id)!;
    const s = at(410, 3, 5); s.year = 420; s.people[s.playerId].birthYear = 375;
    expect(actionShown(s, act('found_titulus'))).toBe(false);
    rel(s).cults.push('christ'); s.player.money = 100_000; s.player.actionsLeft = 3;
    expect(actionShown(s, act('church_defensor')) && !actionShown(s, act('plead_church'))).toBe(true);
    performAction(s, 'found_titulus', 'church');
    expect(s.sflags.titulus).toBe('church'); expect(s.player.money).toBe(40_000);
    s.flags.defensor = 1;
    expect(actionShown(s, act('plead_church'))).toBe(true);
    expect(actionShown(s, act('church_defensor'))).toBe(false);
  });
});

describe('catastrophe reaches the ordinary months', () => {
  const act = (id: string) => ACTIONS.find((a) => a.id === id)!;
  it('in a siege or a sack the Actions page is short, with four things of its own', () => {
    const s = at(410, 8), was = at(405, 8);
    const list = (x: GameState) => ACTIONS.filter((a) => actionShown(x, a)).map((a) => a.id);
    expect(shutIn(s)?.id).toBe('capta');
    expect(list(s).length).toBeLessThan(list(was).length / 2);
    expect(list(s)).toEqual(expect.arrayContaining(['mala_bread', 'mala_hide', 'mala_bury', 'rest']));
    expect(list(s)).not.toContain('banquet');
    expect(list(was).some((x) => x.startsWith('mala_'))).toBe(false);
    s.player.inRome = false; expect(list(s).some((x) => x.startsWith('mala_'))).toBe(false);
  });
  it('no embassy is offered and no dinner given while it lasts', () => {
    const s = at(409, 7); // between two sieges: "a freedman of Caesar's household asks me to go to Persia"
    expect(darkTime(s)).toBeDefined();
    s.pending = [{ eventId: 'abroad_legatio_offer', ctx: {} }, { eventId: 'birth', ctx: {} }];
    malaMonthly(s);
    expect(s.pending.map((e) => e.eventId)).toEqual(['birth']);
    expect(notNow(s, 'vis_frisii') && !notNow(at(420), 'vis_frisii')).toBe(true);
  });
  it('nobody speaks of a spotless record in the sack or in the month after it', () => {
    for (const [y, m] of [[410, 8], [410, 10]]) expect(dutyThen(at(y, m))).toBeDefined();
    expect(dutyThen(at(415, 3))).toBeUndefined();
  });
  it('the plate is buried, and dug up again', () => {
    const s = at(410, 8); s.player.actionsLeft = 3; s.player.money = 20_000;
    expect(actionBlocked(s, act('mala_bury'))).toBeNull();
    performAction(s, 'mala_bury');
    for (let i = 0; i < 12; i++) { s.stats.monthsPlayed++; malaMonthly(s); }
    expect(s.player.money).toBe(20_000);
    s.month = 9; malaMonthly(s);
    expect(s.flags.malaBuried).toBeUndefined();
    expect(s.log.some((l) => /dig up what you buried/.test(l.text))).toBe(true);
  });
});

describe('gold after 370, and the state on its own scale', () => {
  it('tells sums in solidi from 371, and in nummi what is worth less than one', () => {
    expect(dated('It costs 15,000 denarii.', 370)).toBe('It costs 15,000 nummi.');
    expect(dated('It costs 15,000 denarii.', 371)).toBe('It costs 375 solidi.');
    expect(dated('−60 denarii; stress −2', 400)).toBe('−1½ solidi; stress −2');
    expect([sum(40), sum(8), sum(0)]).toEqual(['1 solidus', '1,400 nummi', '0 solidi']);
    expect(dated('between 4,000 and 8,000 denarii', 400)).toBe('between 100 and 200 solidi');
    expect(dated('a fine of 1.20M denarii', 400)).toBe('a fine of 30,000 solidi');
    expect(dated('five thousand denarii', 400)).toBe('125 solidi');
    expect(dated('Salary 800/month', 400).replace('\u2060', '')).toBe('Salary 20/month');
  });
  it('a number and its coin in two elements agree, and nothing is turned twice', () => {
    expect(dated(' denarii', 400)).toBe(' solidi');
    expect(dated(`${bare(4000, 400)} denarii`, 400).replace('\u2060', '')).toBe('100 solidi');
    expect(dated('Denarii', 400)).toBe('Solidi');
    for (const y of [-218, -60, 100, 320, 380, 440]) for (const t of ['Treasury −300,000; plebeian unrest −4.', 'the treasury +250,000 denarii', '−1,500 denarii of 12 denarii', `Denarii +${bare(4000, y)}`, '300/month']) expect(dated(dated(t, y), y), `${y} ${t}`).toBe(dated(t, y));
  });
  it('the treasury is a state\'s: tens of millions after Macedon, hundreds under Tiberius, and gold in the end', () => {
    expect(treasuryShown(5_000_000, -157)).toBe('25.0M');
    expect(treasuryShown(27_000_000, 14)).toBe('540.0M');
    expect(treasuryShown(6_000_000, 420).replace('\u2060', '')).toBe('300k');
    expect(coinWords('Treasury −300,000; plebeian unrest −4.', 100).replace('\u2060', '')).toBe('Treasury −6.00M denarii; plebeian unrest −4.');
    expect(coinWords('Treasury −300,000; plebeian unrest −4.', 420).replace('\u2060', '')).toBe('Treasury −15,000 solidi; plebeian unrest −4.');
  });
});
