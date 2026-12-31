// Courtship (R874): meeting her, calling, writing, a rival, asking, the months of the ring and the wedding.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { PLACES, RIVAL, SPONSA, TOPIC_KEYS, TOPICS, VOX, type AmorPlace } from '../src/data/amores';
import * as A from '../src/engine/amor';
import { amorOf, betrothed, clearAmor, herOf } from '../src/engine/amorState';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { marriageCandidates, matchBar, proposeMarriage } from '../src/engine/family';
import { endMonth, exportSave, importSave } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { isGain } from '../src/ui/marks';
import { age, player, WED_AGE } from '../src/engine/util';

const BAD = /undefined|NaN|\[object|\.\.| \.|  /;
const game = (seed = 5, background = 'nobilis', scenario = 'gracchi'): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario } as Parameters<typeof createNewGame>[0]);
  player(s).birthYear = s.year - 22; s.month = 2; s.pending = []; s.player.actionsLeft = 9; s.player.money = 50000; return s;
};
const met = (s: GameState): GameState => { A.goOut(s, 'cena'); A.speakTo(s, [...A.seenNow(s)].sort((x, y) => y.acceptChance - x.acceptChance)[0].person.id); return s; };
const month = (s: GameState): void => { for (let n = 0; s.pending.length && n < 30; n++) { const e = s.pending[0], i = EVENTS[e.eventId].options.findIndex((o) => !o.hidden?.(s, e.ctx) && !o.blocked?.(s, e.ctx)); resolveEvent(s, Math.max(0, i)); } endMonth(s); };

describe('meeting her', () => {
  it('three women of age at each place, one action, each place once a month', () => {
    for (const bg of ['nobilis', 'plebs', 'libertus']) {
      const s = game(5, bg); s.month = 6; expect(A.mayCourt(s)).toBe(true);
      for (const k of Object.keys(PLACES) as AmorPlace[]) {
        const left = s.player.actionsLeft, t = A.goOut(s, k); expect(t).toBeTruthy(); expect(t).not.toMatch(BAD);
        expect(s.player.actionsLeft).toBe(left - 1); expect(A.seenNow(s).length).toBeGreaterThan(0);
        for (const m of A.seenNow(s)) { expect(age(s, m.person)).toBeGreaterThanOrEqual(WED_AGE); expect(A.clueOf(s, m.person)).not.toMatch(BAD); }
        A.goOut(s, k); expect(s.player.actionsLeft).toBe(left - 1);
      }
    }
  });
  it('races only in the months of the games; nobody married, too young or a woman can go', () => {
    const s = game(); expect(A.placesNow(s).find((x) => x.key === 'ludi')!.why).toMatch(/next races are in Aprilis/);
    player(s).birthYear = s.year - 16; expect(A.mayCourt(s)).toBe(false);
    const t = game(); const m = marriageCandidates(t, t.playerId)[0]; player(t).spouseId = m.person.id; expect(A.mayCourt(t)).toBe(false);
  });
});

describe('at her door', () => {
  it('every subject has a taste, and says the number that it said it would', () => {
    for (const k of TOPIC_KEYS) for (const f of [A.visit, A.write, A.giveHer] as const) {
      const s = met(game()); s.stats.monthsPlayed += 3; const a = amorOf(s)!, w0 = a.w;
      const d = f === A.visit ? A.talkWorth(s, k) : f === A.write ? A.letterWorth(s, k) : A.giftWorth(s, k);
      expect(A.isKnown(s, k)).toBe(false); const t = f(s, k); expect(t, `${k}`).not.toMatch(BAD);
      expect(a.w).toBe(Math.max(0, w0 + d)); expect(A.isKnown(s, k)).toBe(true);
    }
  });
  it('two loved, one hated; a subject wears out; she forgets a man who is silent', () => {
    const s = met(game()), w = herOf(s)!, all = TOPIC_KEYS.map((k) => A.takes(w, k));
    expect(all.filter((x) => x === 'love')).toHaveLength(2); expect(all.filter((x) => x === 'hate')).toHaveLength(1);
    const k = TOPIC_KEYS.find((x) => A.takes(w, x) === 'love')!, first = A.talkWorth(s, k); s.stats.monthsPlayed++; A.visit(s, k); expect(A.talkWorth(s, k)).toBeLessThan(first);
    amorOf(s)!.gone = 1; for (let i = 0; i < 12 && amorOf(s); i++) { s.stats.monthsPlayed++; A.amorMonthly(s); } expect(amorOf(s)).toBeUndefined();
  });
  it('a rival who is let alone takes her, unless she loves the other man', () => {
    for (const fond of [30, 95]) {
      const s = met(game()), a = amorOf(s)!, id = a.id; a.w = fond; a.riv = { name: 'Titus Pupius', what: 'a dealer in marble', n: 95, at: 0 }; a.did.last = s.stats.monthsPlayed + 9;
      A.amorMonthly(s); if (fond === 95) { expect(amorOf(s)!.riv!.n).toBe(60); continue; }
      expect(amorOf(s)).toBeUndefined(); expect(s.player.amorPast).toContain(id);
      const e = s.pending.find((x) => x.eventId === 'amor_finis')!; expect(EVENTS.amor_finis.text(s, e.ctx)).not.toMatch(BAD);
    }
  });
});

describe('the ring and the day', () => {
  it('her feeling changes the odds, and the page adds up', () => {
    const s = met(game()), a = amorOf(s)!; a.w = 40; const cold = A.askOdds(s).p; a.w = 90; const o = A.askOdds(s);
    expect(o.p).toBeGreaterThan(cold - 0.001); expect(o.p).toBeCloseTo(Math.min(0.97, Math.max(0.03, o.parts.reduce((n, x) => n + x[1], 0))), 6);
  });
  it('months between the yes and the wedding; both are bound; a save keeps it; the wedding tells of the courtship', () => {
    let s = met(game()); const m = A.matchNow(s)!; amorOf(s)!.w = 80; const t = A.betroth(s, m); expect(t).not.toMatch(BAD);
    expect(betrothed(s)).toBeTruthy(); expect(player(s).betrothedTo).toBe(m.person.id); expect(matchBar(s, s.playerId)).toMatch(/betrothed/);
    expect(amorOf(s)!.day! - s.stats.monthsPlayed).toBeGreaterThanOrEqual(3);
    s = importSave(exportSave(s))!; const start = s.stats.monthsPlayed;
    for (let i = 0; i < 9 && !player(s).spouseId; i++) month(s);
    expect(player(s).spouseId).toBe(m.person.id); expect(s.stats.monthsPlayed - start).toBeGreaterThanOrEqual(3); expect(amorOf(s)).toBeUndefined(); expect(player(s).betrothedTo).toBeUndefined();
    expect([1, 4]).not.toContain(s.month); const e = s.pending.find((x) => x.eventId === 'nuptiae_meae')!; expect(e.ctx.am).toBe(1); expect(EVENTS.nuptiae_meae.text(s, e.ctx)).not.toMatch(BAD);
    expect(s.people[m.person.id].opinion).toBeGreaterThan(40);
  });
  it('a neighbour\'s daughter comes into the register only at the wedding', () => {
    let s = game(5, 'plebs'); A.goOut(s, 'cena'); const m = A.seenNow(s).find((x) => x.station)!; A.speakTo(s, m.person.id); expect(s.people[m.person.id]).toBeUndefined();
    A.betroth(s, m); s = importSave(exportSave(s))!; for (let i = 0; i < 9 && !player(s).spouseId; i++) month(s);
    expect(s.people[player(s).spouseId!].nomen).toBe(m.person.nomen);
  });
  it('asked outright, without a courtship, it is a ring all the same; without the callback they marry at once', () => {
    const s = game(), c = marriageCandidates(s, s.playerId).sort((x, y) => y.acceptChance - x.acceptChance)[0]; let r = proposeMarriage(s, s.playerId, c.person.id, (m) => A.betroth(s, m));
    for (let i = 0; i < 40 && !r.open; i++) { delete s.flags[`matchNo_${c.person.id}`]; s.stats.monthsPlayed += 13; r = proposeMarriage(s, s.playerId, c.person.id, (m) => A.betroth(s, m)); }
    expect(r.open).toBe(true); expect(player(s).spouseId).toBeUndefined(); expect(amorOf(s)!.met).toBe('pactum');
  });
  it('to break it off costs what the button says', () => {
    const s = met(game()), m = A.matchNow(s)!; player(s).dignitas = 20; A.betroth(s, m); const w = s.people[m.person.id], op = w.opinion, d = player(s).dignitas, said = A.breakCost(s); expect(said).toMatch(/dignitas −4/);
    A.letGo(s); expect(player(s).dignitas).toBe(d - 4); expect(w.opinion).toBe(Math.max(-100, op - 40)); expect(w.betrothedTo).toBeUndefined(); expect(player(s).betrothedTo).toBeUndefined();
  });
  it('her death ends it with a scene; the heir does not inherit a courtship', () => {
    const s = met(game()), id = amorOf(s)!.id; s.people[id].alive = false; A.amorMonthly(s); expect(s.pending.some((x) => x.eventId === 'amor_finis' && x.ctx.k === 'mors')).toBe(true);
    const t = met(game()); clearAmor(t); expect(t.player.amor).toBeUndefined();
  });
});

describe('the scenes', () => {
  it('every variant reads, and each choice does what its hint says to her feeling', () => {
    for (const [id, list] of [['amor_vox', VOX], ['amor_rivalis', RIVAL], ['amor_sponsa', SPONSA]] as const) for (const y of list) for (let i = 0; i < 4; i++) {
      const s = met(game()), a = amorOf(s)!; a.w = 50; if (id === 'amor_rivalis') a.riv = { name: 'Titus Pupius', what: 'a dealer in marble', n: 40, at: 0 }; if (id === 'amor_sponsa') A.betroth(s, A.matchNow(s)!); a.w = 50;
      const ctx = { k: y.key, pid: a.id }, ev = EVENTS[id], o = ev.options[i]; if (!o || o.hidden?.(s, ctx)) continue;
      expect(`${ev.title(s, ctx)} ${ev.text(s, ctx)}`).not.toMatch(BAD); const hint = o.hint?.(s, ctx) ?? ''; expect(hint).not.toMatch(/undefined|NaN/);
      s.pending = [{ eventId: id, ctx }]; const r = resolveEvent(s, i), said = JSON.stringify(r); expect(said).not.toMatch(/undefined|NaN/);
      const by = Math.round(a.w) - 50; if (by) expect(hint.replace(/−/g, '-'), `${y.key} ${i}`).toContain(`${by > 0 ? '+' : ''}${by}`);
    }
  });
  it('each is told once to a house, and nothing is told to a man who courts nobody', () => {
    const s = game(), dice = s.rng; A.amorMonthly(s); expect(A.amorScene(s)).toBeUndefined(); expect(s.rng).toBe(dice);
    const seen: string[] = []; for (let i = 0; i < 40; i++) { if (!amorOf(s)) { s.month = 2; s.player.actionsLeft = 9; A.goOut(s, 'cena'); const m = A.seenNow(s)[0]; if (!m) { s.stats.monthsPlayed++; continue; } A.speakTo(s, m.person.id); } amorOf(s)!.w = 60; s.stats.monthsPlayed += 3; const e = A.amorScene(s); if (e) seen.push(String(e.ctx.k)); if (i % 3 === 2) clearAmor(s); }
    expect(seen.length).toBeGreaterThan(4); expect(new Set(seen).size).toBe(seen.length);
  });
  it('what is good for him is coloured so', () => { for (const [t, up, good] of [['her feeling', true, true], ['Her feeling for you', false, false], ['her uncle\'s yes', false, false], ['her uncle\'s yes', true, true], ['His suit', false, true], ['his suit', true, false]] as const) expect(isGain(t, up), t).toBe(good); });
  it('every subject has its words', () => { for (const k of TOPIC_KEYS) { const t = TOPICS[k]; expect([t.love.length, t.so.length, t.hate.length, t.clue.length]).toEqual([3, 2, 2, 2]); expect(t.dear).toBeGreaterThan(0); } });
});
