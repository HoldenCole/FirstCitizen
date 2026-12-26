// R809: what the buyers of 26 December ran into.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { createNewGame } from '../src/engine/game';
import { ACTIONS, actionName } from '../src/engine/actions';
import { EVENTS } from '../src/engine/events';
import { weightOf } from '../src/engine/quies';
import { citySpots, openHere } from '../src/engine/ring';
import { togaText } from '../src/engine/togaDay';
import type { GameState } from '../src/engine/types';
import { player } from '../src/engine/util';
import { HON } from '../src/data/honos';

describe('the city while a scene waits', () => {
  it('has the same open places as without the scene, and the look changes nothing', () => {
    for (const seed of [1, 2, 3]) {
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', background: 'nobilis', seed, scenario: 'gracchi', startAge: 32 } as never); s.pending = [];
      const open = citySpots(s).filter((x) => openHere(s, x)); expect(open.length).toBeGreaterThan(6);
      s.pending = [{ eventId: 'market_day', ctx: {} }]; const was = JSON.stringify(s); expect(citySpots(s).filter((x) => openHere(s, x))).toEqual(open); expect(JSON.stringify(s)).toBe(was);
    }
  });
});

describe('what is said fits the man it is said to', () => {
  const life = (extra: object): GameState => { const s = createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', background: 'nobilis', seed: 4, scenario: 'gracchi', ...extra } as never); s.pending = []; return s; };
  it('nobody near him dies in one line of the day-book', () => {
    const s = life({ startAge: 32 }); for (const eventId of ['contub_kin', 'contub_patron', 'amicus_mortuus', 'pater_lectus', 'ex_patronus', 'ex_magister', 'death_in_family']) { expect(EVENTS[eventId], eventId).toBeDefined(); expect(weightOf(s, { eventId, ctx: {} }), eventId).toBe('great'); }
  });
  it('a poor man has no slave who folds togas, and nobody in his hall', () => {
    for (const scenario of ['trajan', 'gracchi']) { const s = life({ scenario, background: 'plebs' }); s.player.clients = 0; expect(togaText(s)).toContain('out of the window'); expect(togaText(s)).not.toContain('slave'); s.player.clients = 9; expect(togaText(s)).not.toContain('out of the window'); }
  });
  it('a tribune calls the people himself', () => {
    const s = life({ startAge: 32, scenario: 'hannibal' }), a = ACTIONS.find((x) => x.id === 'speech_rostra')!; const plain = actionName(s, a); player(s).currentOffice = 'tribune_plebs' as never;
    if (/Tribune Calls/.test(plain)) expect(actionName(s, a)).toBe('Call the People Together'); else expect(actionName(s, a)).toBe(plain);
  });
  it('and his door is not a tribune\'s for ever', () => { const t = { f: 'X', F: 'X', a: 'Y', odds: () => 0.5, fee: (n: number) => n }; expect(HON.tribunus.first.text(t)).toMatch(/^By law/); expect(HON.tribunus.first.text({ ...t, out: true })).toMatch(/^Your year is over/); });
});
