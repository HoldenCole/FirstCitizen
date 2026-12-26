// R833: the third hunter's faults. What he saw go wrong, each held to what is true.
import { describe, expect, it } from 'vitest';
import '../src/ui/conquest';
import '../src/engine/game';
import { warOf } from '../src/data/conquest';
import { beginMade, dealOne } from '../src/engine/conquest/factum';
import { newConquest } from '../src/engine/conquest/rules';
import { change as pass, forTwo, hand, stepOf, yieldWar } from '../src/engine/conquest/duo';
import { newHouse, WARS } from '../src/engine/conquest/dux';
import { callBack, comeHome, deal, enlist } from '../src/engine/conquest/duxRoad';
import { chanceOf, newGreat, playGreat, overOf } from '../src/engine/conquest/pugnae';
import type { Who } from '../src/engine/conquest/state';
import { EVENTS } from '../src/engine/events';
import { FORS } from '../src/data/fortuna';
import { fits } from '../src/engine/fortuna';
import { plainly } from '../src/engine/annus';
import { eraFactionWords } from '../src/engine/factionNames';
import { createNewGame } from '../src/engine/newgame';
import { scenePlace } from '../src/engine/place';
import { keepBack } from '../src/engine/quies';
import { enlist as swear } from '../src/engine/soldierState';
import { ARC_DEFS } from '../src/engine/sui';
import { stageView } from '../src/engine/stage';
import type { GameState } from '../src/engine/types';

const game = (o: Record<string, unknown> = {}): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', background: 'nobilis', seed: 7, scenario: 'gracchi', startAge: 30, ...o } as never);
const copy = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

describe('a war by letter', () => {
  it('ends for both: the letter that ends it is newer than any the other has sent', () => {
    for (const first of [true, false]) {
      const f = dealOne(31), c = forTwo(beginMade(f, f.first as Who, 'even', 9), true); let sent = -1;
      for (let i = 0; i < 9 && c.phase !== 'over'; i++) { c.asks = []; if (c.turn === 3 && (c.me === c.two!.first) === first) { yieldWar(c); pass(c); } else { sent = stepOf(c); hand(c); } }
      expect(c.phase).toBe('over'); expect(stepOf(c)).toBeGreaterThan(sent + 1);
    }
  });
});

describe('war after war', () => {
  const road = (seed: number) => { const w = warOf('sicily'), h = newHouse(seed * 7919, w, 0); const c = newConquest('sicily', 0, 'even', seed); enlist(c, h); c.phase = 'over'; c.won = 0; c.how = 'map'; comeHome(h, c); deal(h); return h; };
  it('a war that is given up at once costs him nothing', () => {
    const h = road(3); h.silver = 9; h.old = ['the Old Third']; if (h.pick) { delete h.pick; delete h.shown; }
    const was = copy(h), l = h.letters?.[0]; expect(l).toBeTruthy();
    enlist(newConquest(l!.war, l!.me, 'even', 77), h, l); expect(h.silver).toBe(0); expect(h.away).toBe(77);
    callBack(h); expect(h.away).toBeUndefined(); expect(h.before).toBeUndefined(); expect(copy(h)).toEqual(was);
  });
  it('he is known for something, whether or not it was chosen', () => {
    let n = 0; for (let k = 1; k < 12; k++) { const h = road(k); if (!h.pick?.length) continue; n++; const had = h.men[h.now].ways.length, w = WARS.find((x) => x.id === h.letters?.[0]?.war); if (!w) continue; enlist(newConquest(w.id, h.letters![0].me, 'even', k + 500), h, h.letters![0]); expect(h.pick).toBeUndefined(); expect(h.men[h.now].ways.length).toBeGreaterThanOrEqual(had); }
    expect(n).toBeGreaterThan(0);
  });
});

describe('Teutoburg', () => {
  it('is never called hopeless while it is being won, nor sure while it is being lost', () => {
    const said: [number, boolean][] = [];
    for (let k = 0; k < 60; k++) { const g = newGreat('teutoburg', 0, 'even', 4000 + k); const p = chanceOf(g); expect(p).toBeGreaterThan(0); expect(p).toBeLessThan(1); playGreat(g); said.push([p, overOf(g) === 'won']); }
    const mean = said.reduce((a, [p]) => a + p, 0) / 60, won = said.filter(([, w]) => w).length / 60; expect(Math.abs(mean - won)).toBeLessThan(0.3);
  });
});

describe('a life', () => {
  it('keeps no feast for another month', () => {
    for (const id of ['october_horse', 'compitalia', 'fest_saturnalia', 'robigalia']) { const s = game(); s.held = []; const pe = { eventId: id, ctx: {} }; s.pending = [pe]; expect(EVENTS[id], id).toBeTruthy(); expect(keepBack(s, pe), id).toBe(false); expect(s.held).toEqual([]); }
  });
  it('the boy in the tent is a new man', () => {
    const s = game({ background: 'miles', scenario: 'trajan' }); if (!s.player.soldier) swear(s, 'pannonia'); const sol = s.player.soldier!, boy = ARC_DEFS.find((d) => d.key === 'tent_boy')!; sol.bond = 40; sol.rank = 0; (s.player.arcs ??= {}).tent = { w: sol.comrades[1], did: [], st: '', at: 0 } as never;
    expect(boy.start(s)).toBeTruthy(); s.stats.monthsPlayed += 96; s.year += 8; expect(boy.start(s)).toBeUndefined();
    delete sol.came; expect(boy.start(s)).toBeUndefined();
  });
  it('a recruit has no doorway, no stairs and no papers of his own', () => {
    const s = game(); swear(s, 'pannonia'); for (const id of ['fo_dog_follows', 'fo_bees', 'fo_drunk_promise', 'fo_fall_stairs', 'fo_kin_trouble']) for (let m = 0; m < 12; m++) { s.month = m; s.player.money = 5000; expect(fits(s, FORS[id], 'soldier'), id).toBe(false); }
  });
  it('Cannae is fought at Cannae, in August', () => {
    const s = game({ scenario: 'hannibal' }); s.year = -216; s.month = 8; s.flags.cannaeArmy = 1;
    expect(scenePlace(s, 'han_field').where).toBe('at Cannae'); expect(scenePlace(s, 'hg_cann_busa').where).toBe('at Canusium');
    const pe = { eventId: 'hg_cann_horse', ctx: {} }; s.pending = [pe]; expect(stageView(s, pe)?.place).toMatch(/Sextilis 216 BC/);
  });
  it('says whole sentences, and whose regard it is', () => {
    expect(plainly('The Claudii marry into the Didii: relation with the Claudii −12')).toBe('The Claudii marry into the Didii.');
    expect(eraFactionWords({ era: 'republic', year: -140 }, 'popularity +4, the Populares\' regard +3')).toBe('popularity +4, the regard of the people\'s men +3');
  });
  it('a debt is told of the right man, short or long', async () => {
    const { BREVIS } = await import('../src/data/brevis') as unknown as { BREVIS: Record<string, [RegExp, string][]> }, l = BREVIS?.lis_nomen_3; if (!l) return;
    const long = 'Your mother tells you, because you ask her. There was no paper for it; for they had been friends once, Valeria and old Syrus, when they were both young and had nothing. It was her sister\'s dowry. She had lent it';
    expect(long.replace(l[0][0], l[0][1])).toMatch(/Valeria once lent old Syrus her sister's dowry/);
  });
});
