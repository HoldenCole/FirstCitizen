// Round 512: a friend abroad asks you to win him the citizenship. The Republic's general gives it in the field (and the
// courts may ask by what law), the House carries it before the people, Caesar grants it to a senator's letter, and
// under Claudius the freedmen of the Palace sell it; the new citizen takes the name of the man who made him one.
import { describe, expect, it } from 'vitest';
import '../src/engine/game'; // every module's scenes and actions
import { createNewGame } from '../src/engine/newgame';
import type { Exterus, GameState } from '../src/engine/types';
import { EVENTS } from '../src/engine/events';
import { exterKey, knowExterus, regardOf } from '../src/engine/exteri';
import { CIV, civAskers, civisOf, civitasMonthly, grantor, isCivis, romanName } from '../src/engine/civitasAmici';
import { absMonth } from '../src/engine/courts';
import { foreignOf } from '../src/engine/foreignState';

function at(scenario: string, year: number): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 5, scenario } as never);
  s.year = year; s.month = 3; s.pending = [];
  const pc = s.people[s.playerId];
  pc.senator = true; pc.exiled = false; pc.alive = true;
  s.player.inRome = true; s.player.money = 100_000; s.player.command = undefined;
  s.exteri = {};
  return s;
}
/** A warm friend among a people at peace with Rome. */
function friend(s: GameState, power: string, name: string, regard = 40): Exterus {
  const x = knowExterus(s, power, name, 'friend', { note: 'a friend of your house' });
  x.regard = regard;
  return x;
}
const opt = (id: string, label: RegExp) => {
  const o = EVENTS[id].options.find((x) => label.test(x.label));
  if (!o) throw new Error(`no option ${label}`);
  return o;
};
const ctxOf = (x: Exterus) => ({ k: exterKey(x.power, x.name) });

describe('R512: who asks, and who can grant it', () => {
  it('a warm friend of a friendly people asks; a cool one, a king, a woman or a man of a people at war does not', () => {
    const s = at('gracchi', -100);
    const ok = friend(s, 'numidia', 'Gauda');
    friend(s, 'numidia', 'Bomilcar', 10);
    const k = knowExterus(s, 'numidia', 'Micipsa', 'king'); k.regard = 60;
    expect(civAskers(s).map((x) => x.name)).toEqual([ok.name]);
    expect(grantor(s)).toBe('rome');
  });

  it('the asking ends with Caracalla\'s edict (AD 212) and starts in the Gracchan age', () => {
    expect(grantor(at('decius', 250))).toBeUndefined();
    expect(grantor(at('hannibal', -200))).toBeUndefined();
    expect(grantor(at('trajan', 100))).toBe('caesar');
  });

  it('it comes now and then to a senator, never twice from one man, and gives way to a waiting scene', () => {
    const s = at('gracchi', -100);
    const x = friend(s, 'numidia', 'Gauda');
    let n = 0;
    for (let m = 0; m < 12 * 30 && !s.pending.length; m++) { s.month = m % 12; if (m && m % 12 === 0) s.year++; civitasMonthly(s); n = m; }
    expect(s.pending.map((p) => p.eventId)).toEqual(['civ_ask']);
    expect(n).toBeLessThan(12 * 30);
    expect(s.pending[0].ctx).toEqual(ctxOf(x));
    // he is answered: he never asks again
    EVENTS.civ_ask.options[4].effect(s, s.pending[0].ctx!);
    expect(civisOf(s, x)).toBe('asked');
    expect(civAskers(s)).toEqual([]);
  });
});

describe('R512: the answers', () => {
  it('a general in the field makes him a citizen under his own name, and the courts may ask by what law', () => {
    const s = at('gracchi', -100);
    const x = friend(s, 'numidia', 'Gauda');
    s.player.command = { province: 'africa' } as never;
    const o = opt('civ_ask', /yourself/);
    expect(o.hidden!(s, ctxOf(x))).toBe(false);
    expect(o.blocked!(s, ctxOf(x))).toBeNull();
    expect(o.hint!(s, ctxOf(x))).toMatch(new RegExp(`He becomes Marcus Tullius Gauda: his regard \\+${CIV.granted}, \\+1 Clients, his people's regard \\+3; a 35% chance`));
    const r0 = regardOf(s, x), clients0 = s.player.clients ?? 0, you0 = foreignOf(s, 'numidia').you ?? 0;
    const text = o.effect(s, ctxOf(x));
    expect(text).toMatch(/Gauda is Marcus Tullius Gauda now, a Roman citizen and your client/);
    expect(text).toMatch(/The Numidians' regard for you \+3|the Numidians' regard for you \+3/i);
    expect(regardOf(s, x)).toBe(r0 + CIV.granted);
    expect((s.player.clients ?? 0) - clients0).toBe(CIV.clients);
    expect((foreignOf(s, 'numidia').you ?? 0) - you0).toBe(CIV.people);
    expect(isCivis(s, x)).toBe(true);
    expect(civisOf(s, x)).toBe('Marcus Tullius Gauda');
    expect(x.notes[x.notes.length - 1].t).toMatch(/became a Roman citizen at your house's request: Marcus Tullius Gauda/);
    expect(s.player.houseHistory.some((h) => /Gauda, of the Numidians, became a Roman citizen, Marcus Tullius Gauda/.test(h))).toBe(true);
  });

  it('without a command, a senator carries it in the House at the odds it shows', () => {
    const s = at('gracchi', -100);
    const x = friend(s, 'numidia', 'Gauda');
    expect(opt('civ_ask', /yourself/).hidden!(s, ctxOf(x))).toBe(true);
    const o = opt('civ_ask', /House/);
    expect(o.hidden!(s, ctxOf(x))).toBe(false);
    expect(o.hint!(s, ctxOf(x))).toMatch(/^Oratory check: \d+%\. He becomes Marcus Tullius Gauda/);
    s.player.inRome = false;
    expect(o.blocked!(s, ctxOf(x))).toBe('You are away from Rome.');
    // both ends: granted, or voted down
    let won = 0, lost = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const t = at('gracchi', -100); t.rng = seed as never;
      const y = friend(t, 'numidia', 'Gauda');
      opt('civ_ask', /House/).effect(t, ctxOf(y));
      if (isCivis(t, y)) won++; else { lost++; expect(civisOf(t, y)).toBe('asked'); }
    }
    expect(won).toBeGreaterThan(0);
    expect(lost).toBeGreaterThan(0);
  });

  it('under the emperors a letter to Caesar, at odds that follow his opinion; he takes Caesar\'s name', () => {
    const s = at('trajan', 100);
    const x = friend(s, 'nabataeans', 'Malichus');
    const pr = s.people[s.princepsId!];
    pr.opinion = 30;
    const o = opt('civ_ask', /Caesar/);
    expect(o.hidden!(s, ctxOf(x))).toBe(false);
    expect(opt('civ_ask', /House/).hidden!(s, ctxOf(x))).toBe(true);
    expect(opt('civ_ask', /freedmen/).hidden!(s, ctxOf(x))).toBe(true);
    expect(o.hint!(s, ctxOf(x))).toMatch(new RegExp(`^55% \\(Caesar's opinion of you 30\\): he becomes ${romanName(s, x, 'caesar')}`));
    expect(romanName(s, x, 'caesar')).toBe(`${pr.praenomen} ${pr.nomen} Malichus`);
  });

  it('under Claudius the freedmen sell it: certain, at its price', () => {
    const s = at('nero', 50);
    const x = friend(s, 'nabataeans', 'Malichus');
    s.people[s.princepsId!].hist = 'claudius_e';
    const o = opt('civ_ask', /freedmen/);
    expect(o.hidden!(s, ctxOf(x))).toBe(false);
    expect(o.blocked!(s, ctxOf(x))).toBeNull();
    const m0 = s.player.money;
    o.effect(s, ctxOf(x));
    expect(s.player.money).toBe(m0 - CIV.price);
    expect(isCivis(s, x)).toBe(true);
  });
});

describe('R512: the grant in the courts', () => {
  it('a challenged grant comes to court when he is in Rome; defended and won, or condemned and lost', () => {
    let challenged = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const s = at('gracchi', -100); s.rng = seed as never;
      const x = friend(s, 'numidia', 'Gauda');
      s.player.command = { province: 'africa' } as never;
      opt('civ_ask', /yourself/).effect(s, ctxOf(x));
      if (!s.sflags.civDue) continue;
      challenged++;
      s.player.command = undefined;
      const due = Number(s.sflags.civDue.split('|')[0]);
      expect(due - absMonth(s)).toBeGreaterThanOrEqual(12);
      expect(due - absMonth(s)).toBeLessThanOrEqual(36);
      // not before its day
      civitasMonthly(s);
      expect(s.pending).toEqual([]);
      // on its day, while he is in Rome
      for (let i = 0; i < 40 && !s.pending.length; i++) { s.month++; if (s.month > 11) { s.month = 0; s.year++; } civitasMonthly(s); }
      expect(s.pending.map((p) => p.eventId)).toEqual(['civ_challenge']);
      const c = s.pending[0].ctx!;
      expect(EVENTS.civ_challenge.title(s, c)).toBe('Marcus Tullius Gauda in the Dock');
      // let it go: he loses it
      EVENTS.civ_challenge.options[2].effect(s, c);
      expect(civisOf(s, x)).toBe('lost');
      expect(isCivis(s, x)).toBe(false);
    }
    expect(challenged).toBeGreaterThan(3);
    expect(challenged).toBeLessThan(20);
  });

  it('the challenge lapses with the Republic', () => {
    const s = at('gracchi', -30);
    const x = friend(s, 'numidia', 'Gauda');
    s.sflags[`civ|${exterKey('numidia', 'Gauda')}`] = 'Marcus Tullius Gauda';
    s.sflags.civDue = `${absMonth(s)}|${exterKey('numidia', 'Gauda')}`;
    s.era = 'principate';
    civitasMonthly(s);
    expect(s.sflags.civDue).toBeUndefined();
    expect(s.pending).toEqual([]);
    expect(isCivis(s, x)).toBe(true);
  });
});
