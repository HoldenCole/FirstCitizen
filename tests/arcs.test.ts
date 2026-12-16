import { it, expect } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { allStances, ARCS, arcsMonthly } from '../src/engine/arcs';
import type { GameState } from '../src/engine/types';

const GR = ['gr_bill', 'gr_veto', 'gr_treasure', 'gr_again', 'gr_capitol', 'gr_trials', 'gr_hissed'];

/** Play a gracchi game from late 134 to the end of 132, keeping the player an adult in Rome; choose `pick` in arc scenes. */
function playThrough(seed: number, pick: number, keep: (s: GameState) => void) {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' });
  const seen: string[] = [];
  for (let m = 0; m < 12 * 9 && s.year <= -132 && !s.gameOver; m++) {
    keep(s);
    for (let k = 0; k < 30 && s.pending.length; k++) {
      const id = s.pending[0].eventId;
      if (GR.includes(id)) seen.push(id);
      resolveEvent(s, GR.includes(id) ? pick : 0);
    }
    endMonth(s);
  }
  return { s, seen };
}
const inRome = (s: GameState) => { const pc = s.people[s.playerId]; pc.birthYear = s.year - 30; pc.exiled = false; s.player.inRome = true; delete s.player.staffPost; delete s.player.soldier; delete s.player.command; };

it('the Gracchan crisis comes to a man in Rome as six scenes, and Tiberius dies once, on the Capitol', () => {
  // option 0 everywhere is the reformers' side; option 1 the Senate's (no death roll)
  const { s, seen } = playThrough(3, 1, inRome);
  expect(seen).toEqual(['gr_bill', 'gr_veto', 'gr_treasure', 'gr_again', 'gr_capitol', 'gr_hissed']);
  const tib = Object.values(s.people).find((p) => p.hist === 'tiberius')!;
  expect(tib.alive).toBe(false);
  expect(tib.deathYear).toBe(-133);
  expect(s.log.filter((l) => l.text.includes('Tiberius Sempronius Gracchus') && l.text.includes('died')).length).toBeLessThanOrEqual(1);
  expect(s.arcs!.gracchi.tally).toBeLessThan(0);
  expect(allStances(s).length).toBeGreaterThanOrEqual(5);
  expect(allStances(s).some((x) => x.startsWith('Followed'))).toBe(true);
});

it('a friend of Gracchus faces Popillius\' court in 132', () => {
  for (const seed of [4, 5, 6]) {
    const { s, seen } = playThrough(seed, 0, (st) => { inRome(st); st.people[st.playerId].health = 100; });
    if (!s.people[s.playerId].alive || s.playerId !== Object.keys(s.people).find((id) => id === s.playerId)) continue;
    if (seen.includes('gr_capitol') && s.arcs!.gracchi.tally > 0) expect(seen).toContain('gr_trials');
  }
});

it('a man away from Rome hears of it in the log, and is remembered as away', () => {
  const { s, seen } = playThrough(3, 0, (st) => { inRome(st); st.player.staffPost = { governorId: st.playerId, province: 'hispania_citerior', role: 'legate', untilYear: -120 }; st.player.inRome = false; });
  expect(seen).toEqual([]);
  expect(s.log.some((l) => l.text.includes('bench'))).toBe(true);
  expect(allStances(s).some((x) => x.includes('Away in the provinces'))).toBe(true);
});

it('an arc never starts late: a game loaded after its first date does not replay it', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 2, scenario: 'gracchi' });
  s.year = -133; s.month = 4; delete s.arcs;
  for (let m = 0; m < 12; m++) { arcsMonthly(s); s.month = (s.month + 1) % 12; }
  expect((s.arcs as GameState['arcs'])?.gracchi).toBeUndefined();
});

it('every arc event exists and is tagged', () => {
  for (const a of Object.values(ARCS)) for (const st of a.stages) if (typeof st.eventId === 'string') expect(EVENTS[st.eventId]?.arc).toBeTruthy();
});

it('in 123 Gaius Gracchus remembers which side you took', () => {
  for (const tally of [3, -3]) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 7, scenario: 'gracchi' });
    s.arcs = { gracchi: { stage: 6, tally, stances: [], done: true } };
    s.year = -123; s.month = 0; s.pending = [];
    s.people[s.playerId].birthYear = -155;
    arcsMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toContain('gr_gaius');
    const text = EVENTS.gr_gaius.text(s, {});
    expect(text.includes(tally > 0 ? 'stood by his brother' : 'behind Nasica')).toBe(true);
  }
});
