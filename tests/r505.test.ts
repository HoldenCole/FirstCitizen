// Round 505: the freedman writes first (consultant review 37, proposal 7). R477's man abroad waited behind a menu that
// no life opened; now the chance comes to the house as a scene: a freedman who asks to be sent, a shipowner of Puteoli
// with room in his station, a guest-friend with a counting-house to let in his own city, a lender on the India cargoes.
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { OFFER, offerCities } from '../src/engine/institor';
import { allMen } from '../src/engine/institorState';
import { EMPORIUM_BY_ID } from '../src/data/emporia';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

type Ctx = Record<string, string | number>;
const EV = EVENTS.inst_offer;

/** A head of house of 30 in Rome in a year, with money to spare and no man abroad. */
function house(year: number, o: { background?: string; calling?: string; seed?: number; money?: number } = {}): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: o.seed ?? 3, scenario: 'social' });
  s.year = year;
  s.month = 4;
  s.pending = [];
  const pc = player(s);
  pc.birthYear = year - 30;
  s.player.inRome = true;
  s.player.money = o.money ?? 200_000;
  s.sflags.background = o.background ?? 'nobilis';
  if (o.calling) s.player.calling = { id: o.calling, xp: 0, since: year - 2 };
  return s;
}
const text = (s: GameState, c: Ctx) => EV.text(s, c);

describe('R505: who is offered a man abroad', () => {
  it('a merchant, a banker, or a man of the allies or the provinces most; any other head of house less', () => {
    expect(EV.weight!(house(-100, { calling: 'negotiator' }))).toBe(OFFER.trade);
    expect(EV.weight!(house(-100, { background: 'provincial' }))).toBe(OFFER.trade);
    expect(EV.weight!(house(-100, { background: 'socius' }))).toBe(OFFER.trade);
    expect(EV.weight!(house(-100))).toBe(OFFER.other);
    expect(OFFER.trade).toBeGreaterThan(OFFER.other);
    expect(EV.cooldown).toBe(OFFER.cooldown);
  });

  it('not a young man, an exile, a man away from Rome, a soldier, a house with a man abroad, or one without the stake twice over', () => {
    let s = house(-100, { calling: 'negotiator' });
    player(s).birthYear = -100 - 22;
    expect(EV.weight!(s)).toBe(0);
    s = house(-100, { calling: 'negotiator' }); player(s).exiled = true; expect(EV.weight!(s)).toBe(0);
    s = house(-100, { calling: 'negotiator' }); s.player.inRome = false; expect(EV.weight!(s)).toBe(0);
    s = house(-100, { calling: 'negotiator', money: 40_000 });
    for (const e of offerCities(s)) expect(e.stake * 2).toBeLessThanOrEqual(40_000);
    s = house(-100, { calling: 'negotiator', money: 5_000 }); expect(EV.weight!(s)).toBe(0);
    s = house(-100, { calling: 'negotiator' });
    const c = EV.ctx!(s)!;
    resolveEvent(Object.assign(s, { pending: [{ eventId: 'inst_offer', ctx: c }] }), 0);
    expect(allMen(s).length).toBe(1);
    expect(EV.weight!(s)).toBe(0);
  });
});

describe('R505: the offer and its answer', () => {
  it('names a city open to the house this year, a freedman of the house, and the way it came', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = house(-100, { calling: 'negotiator', seed });
      s.rng = (seed * 2654435761) >>> 0 || 1;
      const c = EV.ctx!(s)!;
      expect(offerCities(s).map((e) => e.id)).toContain(String(c.city));
      expect(String(c.name)).toMatch(/^Gaius Vibius [A-Z][a-z]+$/);
      expect(['asks', 'ship', 'friend', 'india']).toContain(String(c.how));
      expect(c.o).toBeDefined();
      const t = text(s, c);
      expect(t).toContain(EMPORIUM_BY_ID[String(c.city)].name);
      expect(t).toContain(String(c.name).split(' ').pop()!);
      expect(text(s, c)).toBe(t); // the words are chosen once, at queuing
    }
  });

  it('sending him spends the stake and sets him up there under the name the scene gave', () => {
    const s = house(-100, { calling: 'negotiator' });
    const c = EV.ctx!(s)!;
    s.pending = [{ eventId: 'inst_offer', ctx: c }];
    const e = EMPORIUM_BY_ID[String(c.city)];
    expect(optionLabel(s, EV.options[0], c)).toBe(`Send ${String(c.name).split(' ').pop()} to ${e.name}.`);
    const hint = EV.options[0].hint!(s, c);
    expect(hint).toContain(`A stake of ${e.stake.toLocaleString('en-US')} denarii`);
    expect(hint).toMatch(/\d+% of years are good/);
    const m0 = s.player.money;
    const out = resolveEvent(s, 0);
    expect(s.player.money).toBe(m0 - e.stake);
    const men = allMen(s);
    expect(men.length).toBe(1);
    expect(men[0].name).toBe(String(c.name));
    expect(men[0].city.id).toBe(e.id);
    expect(out).toContain(String(c.name));
  });

  it('"not now" spends nothing and sends no one', () => {
    const s = house(-100, { calling: 'negotiator' });
    const c = EV.ctx!(s)!;
    s.pending = [{ eventId: 'inst_offer', ctx: c }];
    const m0 = s.player.money;
    resolveEvent(s, 1);
    expect(s.player.money).toBe(m0);
    expect(allMen(s).length).toBe(0);
  });

  it('a guest-friend at a court writes from his own city, and stands surety for the man sent', () => {
    let found: { s: GameState; c: Ctx } | undefined;
    for (let seed = 1; seed <= 40 && !found; seed++) {
      const s = house(-100, { calling: 'negotiator', seed });
      s.rng = (seed * 40503) >>> 0 || 1;
      s.foreign!.ptolemies.friend = 'Sosibius';
      const c = EV.ctx!(s)!;
      if (c.how === 'friend') found = { s, c };
    }
    expect(found).toBeDefined();
    const { s, c } = found!;
    expect(c.city).toBe('alexandria');
    expect(c.friend).toBe('Sosibius');
    expect(text(s, c)).toMatch(/^A letter comes from Sosibius at Alexandria/);
    s.pending = [{ eventId: 'inst_offer', ctx: c }];
    expect(resolveEvent(s, 0)).toContain('Sosibius stands surety for him');
  });

  it('the India lender only at Alexandria or Berenice once the India ships sail; the Tyrians\' station only for Tyre, under the emperors', () => {
    const s = house(-100, { calling: 'negotiator' });
    const base = { city: 'alexandria', how: 'india', name: 'Gaius Vibius Eros' };
    s.year = 50;
    expect(text(s, { ...base, o: 5 })).toMatch(/India cargoes/);
    s.year = 60;
    const tyre = { city: 'tyre', how: 'ship', name: 'Gaius Vibius Eros', o: 3 };
    expect(text(s, tyre)).toMatch(/The Tyrians keep a station of their own at Puteoli/);
    expect(text(s, { ...tyre, city: 'ephesus' })).not.toMatch(/Tyrians/);
    for (let seed = 1; seed <= 30; seed++) {
      const r = house(-100, { calling: 'negotiator', seed });
      r.rng = (seed * 69069) >>> 0 || 1;
      const c = EV.ctx!(r)!;
      expect(c.how).not.toBe('india'); // no India ships in 100 BC
    }
  });

  it('the offer goes stale if the city closes or a man is sent another way first', () => {
    const s = house(-100, { calling: 'negotiator' });
    const c = EV.ctx!(s)!;
    expect(EV.valid!(s, c)).toBe(true);
    expect(EV.valid!(s, { ...c, city: 'londinium' })).toBe(false); // not open in 100 BC
    s.player.money = 1_000;
    expect(EV.valid!(s, c)).toBe(false);
  });
});
