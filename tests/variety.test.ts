// Scenes that come round often open in different words: the opening is chosen when the scene is queued (or, for scenes
// queued in other files, by a steady pick that their effects record), never the same twice running when another fits,
// and text() stays a pure function of the state and the ctx.
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { backlashMonthly } from '../src/engine/backlash';
import { scheduleTrial, trialChance } from '../src/engine/courts';
import { LAWS } from '../src/data/laws';
import type { GameState, Person } from '../src/engine/types';

type Ctx = Record<string, string | number>;

function game(seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 40;
  pc.senator = true;
  s.player.inRome = true;
  s.player.money = 1_000_000;
  s.player.influence = 200;
  s.pending = [];
  return s;
}
const key = (t: string) => t.slice(0, 60);
const senators = (s: GameState): Person[] => Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.senator && !s.families[p.familyId].isPlayer);

/** Queue a random scene the way pickRandomEvent does (its ctx() rolls the opening) n times; the openings shown, in order. */
function rolled(s: GameState, id: string, n = 20): string[] {
  const ev = EVENTS[id];
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const c = ev.ctx!(s) as Ctx;
    const t = ev.text(s, c);
    expect(ev.text(s, c)).toBe(t); // the same state and ctx give the same words
    out.push(key(t));
  }
  return out;
}
function varied(keys: string[]) {
  expect(new Set(keys).size).toBeGreaterThanOrEqual(3);
  for (let i = 1; i < keys.length; i++) expect(keys[i], `opening ${i} repeats the one before`).not.toBe(keys[i - 1]);
}

describe('random scenes roll their opening when queued', () => {
  it('grain riot: varied, and only in a real shortage', () => {
    const s = game();
    s.world.grain = 20;
    varied(rolled(s, 'grain_riot'));
    const ev = EVENTS.grain_riot;
    expect(ev.cooldown).toBe(36);
    s.world.wars = [];
    s.world.grain = 35;
    expect(ev.weight!(s)).toBe(0);
    s.world.grain = 25;
    expect(ev.weight!(s)).toBe(3);
    s.world.grain = 35;
    s.world.wars = [{ province: 'sicilia' } as never];
    expect(ev.weight!(s)).toBe(3);
  });
  it('plague: varied, likelier in a pestilence year, late summer or a hungry city', () => {
    const s = game();
    s.world.grain = 30;
    varied(rolled(s, 'plague'));
    const ev = EVENTS.plague;
    expect(ev.cooldown).toBe(84);
    s.year = 166;
    expect(ev.weight!(s)).toBe(1);
    s.year = -150; s.month = 3; s.world.grain = 60;
    expect(ev.weight!(s)).toBeCloseTo(0.08);
    s.world.grain = 20;
    expect(ev.weight!(s)).toBeCloseTo(0.68);
  });
  it('plague never names the Esquiline in the New Rome', () => {
    const s = game();
    s.year = 340; s.sflags.novaRoma = 'went';
    for (const k of rolled(s, 'plague')) expect(k).not.toMatch(/Esquiline/);
  });
  it('merchant venture: varied, rarer, and remembers how the last went', () => {
    const s = game();
    varied(rolled(s, 'merchant_venture'));
    expect(EVENTS.merchant_venture.cooldown).toBe(40);
    expect(EVENTS.merchant_venture.weight!(s)).toBe(1.5);
    EVENTS.merchant_venture.options[1].effect(s, {});
    expect(s.flags.merchantLast).toBe(3);
  });
  it('veterans: varied, rarer, and remember what you did last time', () => {
    const s = game();
    varied(rolled(s, 'veterans'));
    expect(EVENTS.veterans.cooldown).toBe(60);
    EVENTS.veterans.options[2].effect(s, {});
    expect(s.flags.veteransLast).toBe(3);
  });
  it('assassination plot: varied, rarer', () => {
    const s = game();
    varied(rolled(s, 'assassination_plot'));
    expect(EVENTS.assassination_plot.cooldown).toBe(36);
  });
  it('the ruler\'s frontier wars and famines: varied, and rarer', () => {
    const s = game();
    varied(rolled(s, 'imp_frontier'));
    varied(rolled(s, 'imp_famine'));
    s.year = 170;
    varied(rolled(s, 'imp_frontier'));
    varied(rolled(s, 'imp_famine'));
    expect(EVENTS.imp_frontier.cooldown).toBe(36);
    expect(EVENTS.imp_famine.cooldown).toBe(36);
  });
  it('omen: varied at home, abroad and in exile, and no Capitol steps away from Rome', () => {
    const s = game();
    varied(rolled(s, 'omen'));
    s.player.inRome = false;
    const abroad = rolled(s, 'omen');
    varied(abroad);
    for (const k of abroad) expect(k).not.toMatch(/Capitol|cattle market|atrium/);
    s.people[s.playerId].exiled = true;
    const exile = rolled(s, 'omen');
    varied(exile);
    for (const k of exile) expect(k).not.toMatch(/Capitol|cattle market/);
    expect(EVENTS.omen.text(s, {})).toMatch(/exile/); // an old save's ctx has no opening: the first that fits
  });
});

describe('the trial beats', () => {
  it('trial day, speech and verdict vary from trial to trial, never twice running', () => {
    const s = game();
    const day: string[] = [], speech: string[] = [], verdict: string[] = [];
    for (let i = 0; i < 20; i++) {
      const opp = senators(s)[i % 5];
      delete s.player.trial;
      s.pending = [];
      const civil = i % 4 === 3;
      scheduleTrial(s, civil
        ? { charge: 'civil', prosecutorId: opp.id, defendantId: s.playerId, playerRole: 'defendant', strength: 50 }
        : { charge: i % 2 ? 'repetundae' : 'vis', prosecutorId: s.playerId, defendantId: opp.id, playerRole: 'prosecutor', strength: 50 });
      s.pending = [{ eventId: 'trial_day', ctx: { charge: s.player.trial!.charge } }];
      const t = EVENTS.trial_day.text(s, s.pending[0].ctx);
      expect(EVENTS.trial_day.text(s, s.pending[0].ctx)).toBe(t);
      if (civil) expect(t).toMatch(/judge/);
      if (civil) expect(t).not.toMatch(/jury|juror/);
      day.push(key(t));
      resolveEvent(s, 0);
      const sp = s.pending[0];
      expect(sp.eventId).toBe('trial_speech');
      const st = EVENTS.trial_speech.text(s, sp.ctx);
      expect(EVENTS.trial_speech.text(s, sp.ctx)).toBe(st);
      speech.push(key(st));
      resolveEvent(s, 0);
      const vp = s.pending[0];
      expect(vp.eventId).toBe('trial_verdict');
      const vt = EVENTS.trial_verdict.text(s, vp.ctx);
      expect(EVENTS.trial_verdict.text(s, vp.ctx)).toBe(vt);
      if (civil) expect(vt).not.toMatch(/jury|juror|urn/);
      verdict.push(key(vt));
      resolveEvent(s, 0);
      s.people[s.playerId].exiled = false;
      s.player.inRome = true;
    }
    expect(new Set(day).size).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < day.length; i++) expect(day[i]).not.toBe(day[i - 1]);
    varied(speech);
    varied(verdict);
  });
  it('a push at a trial already at the most a court allows is blocked, and says why', () => {
    const s = game();
    const opp = senators(s)[0];
    scheduleTrial(s, { charge: 'repetundae', prosecutorId: s.playerId, defendantId: opp.id, playerRole: 'prosecutor', strength: 99 });
    s.player.trial!.edge = 2;
    expect(Math.round(trialChance(s, 'self') * 100)).toBe(97);
    const [, patrons, bribe] = EVENTS.trial_verdict.options;
    expect(patrons.blocked!(s, {})).toMatch(/cannot rise above 97%/);
    expect(patrons.hint!(s, {})).toMatch(/cannot rise above 97%/);
    expect(bribe.blocked!(s, {})).toMatch(/cannot rise above 97%/);
  });
  it('a civil suit is heard by a judge: the verdict scene offers his friends and his price, not a jury', () => {
    const s = game();
    const opp = senators(s)[0];
    scheduleTrial(s, { charge: 'civil', prosecutorId: opp.id, defendantId: s.playerId, playerRole: 'defendant', strength: 40 });
    const [, patrons, bribe] = EVENTS.trial_verdict.options;
    expect(patrons.labelFn!(s, {})).toMatch(/judge/);
    expect(bribe.labelFn!(s, {})).toBe('Bribe the judge.');
    expect(EVENTS.trial_day.options[3].labelFn!(s, {})).toMatch(/judge/);
  });
});

describe('scenes queued in other files pick a steady opening that their effects record', () => {
  it('election lost: never the same opening twice running', () => {
    const s = game();
    const w = senators(s)[0];
    const seen: string[] = [];
    for (let i = 0; i < 20; i++) {
      s.year += 1;
      s.stats.electionsLost += 1;
      s.flags.repulsa_quaestor = 1 + (i % 4);
      const c: Ctx = { office: 'quaestor', place: 3 + (i % 5), of: 10, winner: w.id };
      s.pending = [{ eventId: 'election_lost', ctx: c }];
      const t = EVENTS.election_lost.text(s, c);
      expect(EVENTS.election_lost.text(s, c)).toBe(t);
      seen.push(key(t));
      resolveEvent(s, 0);
    }
    varied(seen);
  });
  it('tribune veto: never the same opening twice running', () => {
    const s = game();
    const laws = Object.keys(LAWS);
    const seen: string[] = [];
    for (let i = 0; i < 20; i++) {
      s.month = (s.month + 1) % 12;
      const c: Ctx = { law: laws[i % laws.length] };
      const t = EVENTS.tribune_veto.text(s, c);
      expect(EVENTS.tribune_veto.text(s, c)).toBe(t);
      seen.push(key(t.replace(/your .*? is read/, 'your bill is read')));
      EVENTS.tribune_veto.options[0].effect(s, c);
    }
    varied(seen);
  });
  it('backlash riot: rolled when queued, never twice running', () => {
    const s = game();
    const seen: string[] = [];
    for (let n = 0; n < 2000 && seen.length < 20; n++) {
      s.pending = [];
      s.flags.backlashHeat = 40;
      backlashMonthly(s);
      const p = s.pending[0];
      if (p?.eventId !== 'backlash_riot') continue;
      const t = EVENTS.backlash_riot.text(s, p.ctx);
      expect(EVENTS.backlash_riot.text(s, p.ctx)).toBe(t);
      seen.push(key(t));
    }
    expect(seen.length).toBe(20);
    varied(seen);
  });
});

describe('scenes that must fit where you are and when', () => {
  it('a child born while you are away comes by letter, naming who lifted him in your place', () => {
    const s = game();
    const kid = Object.values(s.people).find((p) => p.familyId === s.playerFamilyId && p.id !== s.playerId) ?? s.people[s.playerId];
    const c: Ctx = { childId: kid.id, male: 1 };
    expect(EVENTS.birth.text(s, c)).toMatch(/^The midwife washes/);
    s.player.inRome = false;
    const t = EVENTS.birth.text(s, c);
    expect(t).toMatch(/^A letter from home finds you/);
    expect(t).toMatch(/in your place/);
    expect(EVENTS.birth.options[0].labelFn!(s, c)).toMatch(/Write home/);
  });
  it('under the emperors exile ends by Caesar\'s pardon, not a tribune\'s law', () => {
    const s = game();
    s.era = 'principate';
    s.year = 40;
    expect(EVENTS.exile_ends.text(s, {})).toMatch(/Caesar has pardoned you/);
    expect(EVENTS.exile_letters.options[1].labelFn!(s, {})).toBe('Petition Caesar for his pardon.');
    s.era = 'republic';
    s.year = -100;
    expect(EVENTS.exile_ends.text(s, {})).toMatch(/tribune/);
    expect(EVENTS.exile_letters.options[1].labelFn!(s, {})).toMatch(/tribune/);
  });
  it('the triumphal ornaments belong to the settled Principate', () => {
    const s = game();
    s.era = 'principate';
    s.year = -35;
    expect(EVENTS.triumph_ornaments.text(s, {})).not.toMatch(/ornaments|Princeps/);
    expect(EVENTS.triumph_ornaments.options[0].labelFn!(s, {})).not.toMatch(/Princeps/);
    s.year = 5;
    expect(EVENTS.triumph_ornaments.text(s, {})).toMatch(/triumphal ornaments/);
  });
});
