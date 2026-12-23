// R711: births and weddings with the wife in them; marriage and politics; a household that grows old; plainer political cards; the family
// after fifty; five doors under "Pay a Call"; two slips.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { ACTIONS, performAction } from '../src/engine/actions';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { CANITIES } from '../src/data/canities';
import { CANI_GAP, canitiesScene } from '../src/engine/canities';
import { iraScene } from '../src/engine/domusIra';
import { kinWarning, salonShut, strike, touches } from '../src/engine/iraState';
import { openTalk } from '../src/engine/sermo';
import { courtFoe } from '../src/engine/visitState';
import { ageOf, lastYear } from '../src/engine/vernaState';
import { vernaScene } from '../src/engine/vernae';
import { birthCtx, birthText } from '../src/engine/partus';
import { scheduleTrial } from '../src/engine/courts';
import { createNewGame } from '../src/engine/newgame';
import { headOf } from '../src/engine/rivalState';
import { age, fullName } from '../src/engine/util';
import type { GameState, Servant } from '../src/engine/types';
import { build, type Recipe } from './fixtures/eventStates';

const ALL = JSON.parse(readFileSync('tests/fixtures/allEvents.json', 'utf8')) as Recipe[];
const from = (id: string): GameState => build(ALL.find((r) => r.id === id)!);
const step = (s: GameState, n: number): void => { s.stats.monthsPlayed += n; s.month += n; while (s.month > 11) { s.month -= 12; s.year += 1; } };
/** The old man of the fixtures, with the whole of his family about him and nothing pending. */
const old = (): GameState => { const s = from('cani_teeth'); s.pending = []; s.stats.monthsPlayed = 500; return s; };
const open = (s: GameState, i: number): string => resolveEvent(s, i) as unknown as string;

describe('the family after fifty', () => {
  it('twenty scenes, each with three answers that do different things, and no two alike', () => {
    expect(CANITIES.length).toBe(20);
    const opens = new Set<string>();
    for (const x of CANITIES) {
      const s = from(`cani_${x.id}`), ev = EVENTS[`cani_${x.id}`], c = s.pending[0].ctx;
      expect(ev.valid!(s, c), x.id).toBe(true);
      opens.add(ev.text(s, c).slice(0, 40));
      const hints = ev.options.filter((o) => !o.hidden?.(s, c)).map((o) => o.hint!(s, c));
      expect(hints.length, x.id).toBeGreaterThanOrEqual(3);
      expect(new Set(hints).size, `${x.id}: ${hints.join(' / ')}`).toBe(hints.length);
    }
    expect(opens.size).toBe(20);
  });
  it('they come about every eight months, none twice, and not to a man of forty', () => {
    const s = old(), seen: string[] = [];
    for (let i = 0; i < 160; i++) {
      const g = canitiesScene(s);
      if (g) { expect(canitiesScene(s)).toBeUndefined(); expect(EVENTS[g.eventId].valid!(s, g.ctx)).toBe(true); seen.push(g.eventId); }
      step(s, 1);
      if (age(s, s.people[s.playerId]) > 72) break;
    }
    expect(seen.length).toBeGreaterThanOrEqual(9);
    expect(new Set(seen).size).toBe(seen.length);
    expect(CANI_GAP).toBe(8);
    const y = old(); y.people[y.playerId].birthYear = y.year - 40;
    expect(canitiesScene(y)).toBeUndefined();
  });
});

describe('births', () => {
  it('six children, and no birth is told in the words of another', () => {
    const s = old(), w = s.people.x1, texts = new Set<string>(), says = new Set<string>();
    w.birthYear = s.year - 22; w.childrenIds = [];
    for (let i = 0; i < 6; i++) {
      const kid = { ...s.people.x5, id: `k${i}`, birthYear: s.year, gender: i % 2 ? 'f' as const : 'm' as const, fatherId: s.playerId, motherId: 'x1', childrenIds: [] };
      s.people[kid.id] = kid; w.childrenIds.push(kid.id);
      const c = birthCtx(s, kid), t = birthText(s, c, 'far from Rome', () => 'Your brother')!;
      expect(t).not.toMatch(/undefined/);
      texts.add(t); says.add(t.split('\n')[0]);
      step(s, 20);
    }
    expect(texts.size).toBe(6); expect(says.size).toBe(6);
  });
});

describe('a blow against her house', () => {
  const him = (s: GameState) => s.people.x9;
  it('the list of men to accuse says whose brother he is', () => {
    const s = old();
    expect(touches(s, him(s))[0]?.side).toBe('wife');
    expect(kinWarning(s, him(s))).toContain('your wife');
    const d = ACTIONS.find((a) => a.id === 'prosecute')!.arg!.options(s).find((o) => o.value === 'x9');
    if (d) expect(d.detail).toContain('your wife');
    expect(touches(s, s.people.x4)[0]?.side).toBe('daughter');
    expect(touches(s, s.people.x4)[0]?.rel).toBe('husband');
  });
  it('a charge brings her in that evening, and she can have it dropped', () => {
    const s = old();
    scheduleTrial(s, { charge: 'repetundae', prosecutorId: s.playerId, defendantId: 'x9', playerRole: 'prosecutor', strength: 50 });
    const e = s.pending.find((x) => x.eventId === 'ira_accuses')!;
    expect(e).toBeTruthy();
    s.pending = [e];
    const ev = EVENTS.ira_accuses, labels = ev.options.map((o) => optionLabel(s, o, e.ctx));
    expect(ev.options.filter((o) => !o.hidden?.(s, e.ctx)).length).toBe(4);
    open(s, labels.findIndex((l) => /^Drop the charge/.test(l)));
    expect(s.player.trial).toBeUndefined();
  });
  it('told that it is no business of hers, she shuts her salon; and after the verdict she remembers what he answered', () => {
    const s = old();
    scheduleTrial(s, { charge: 'repetundae', prosecutorId: s.playerId, defendantId: 'x9', playerRole: 'prosecutor', strength: 50 });
    s.pending = s.pending.filter((x) => x.eventId === 'ira_accuses');
    const labels = EVENTS.ira_accuses.options.map((o) => optionLabel(s, o, s.pending[0].ctx));
    open(s, labels.findIndex((l) => /no business/.test(l)));
    expect(salonShut(s)).toBe(true);
    const salon = ACTIONS.find((a) => a.id === 'spouse_salon')!;
    expect(salon.blocked!(s)).toMatch(/headache/);
    s.player.trial = undefined;
    strike(s, him(s), 'exiled');
    expect(iraScene(s)).toBeUndefined();
    step(s, 1);
    const g = iraScene(s)!;
    expect(g.eventId).toBe('ira_after');
    expect(EVENTS.ira_after.text(s, g.ctx)).toContain('no business of mine');
    expect(iraScene(s)).toBeUndefined();
  });
  it('a stranger is nobody at home, and a man of hers whom he helps is thanked for once', () => {
    const s = old(), o = Object.values(s.people).find((p) => p.gender === 'm' && !touches(s, p).length && p.familyId !== s.playerFamilyId)!;
    strike(s, o, 'sued'); expect(s.pending.length).toBe(0);
    strike(s, him(s), 'raised'); strike(s, him(s), 'raised');
    expect(s.pending.map((e) => e.eventId)).toEqual(['ira_raised']);
    s.pending = []; strike(s, him(s), 'raised'); expect(s.pending.length).toBe(0);
  });
});

describe('the household', () => {
  const man = (s: GameState): Servant => ({ id: 'sv77', name: 'Philemon', role: 'dispensator', skill: 6, loyalty: 60, freed: false, since: s.year * 12 + s.month, came: 30 });
  it('grows older by the year, and always by the same reckoning', () => {
    const s = old(), x = { ...man(s), came: undefined }, a = ageOf(s, x);
    expect(a).toBeGreaterThanOrEqual(26); expect(a).toBeLessThanOrEqual(40);
    step(s, 120); expect(ageOf(s, x)).toBe(a + 10);
  });
  it('he tires, dies, and somebody else comes: the boy whom he trained, or one of two men in the passage', () => {
    for (const train of [true, false]) {
      const s = old(), x = man(s); s.player.household = [x]; s.flags.vernaNursed = 1; s.player.money = 50_000;
      s.year += 30; s.people[s.playerId].birthYear += 30;
      const t = vernaScene(s)!; expect(t.eventId).toBe('verna_tired');
      s.pending = [t];
      const l = EVENTS.verna_tired.options.map((o) => optionLabel(s, o, t.ctx));
      open(s, l.findIndex((w) => (train ? /a boy to train/ : /Say nothing/).test(w)));
      s.year += lastYear(x) - 60; s.people[s.playerId].birthYear += lastYear(x) - 60; step(s, 8); s.pending = [];
      const d = vernaScene(s)!; expect(d.eventId).toBe('verna_dies');
      s.pending = [d]; open(s, 0);
      expect(s.player.household!.some((y) => y.id === 'sv77')).toBe(false);
      if (train) { expect(s.player.household!.map((y) => [y.name, ageOf(s, y)])).toEqual([[t.ctx.boy, 19]]); continue; }
      step(s, 1); s.pending = [];
      const n = vernaScene(s)!; expect(n.eventId).toBe('verna_next');
      s.pending = [n]; open(s, 0);
      expect(s.player.household!.map((y) => y.name)).toEqual([n.ctx.a]);
    }
  });
});

describe('Pay a Call', () => {
  const call = () => ACTIONS.find((a) => a.id === 'befriend')!;
  it('five doors with a line each, and the rest a click away', () => {
    const s = old(), spec = call().arg!, l = spec.options(s);
    expect(spec.lead).toBe(5);
    expect(l.length).toBeGreaterThan(5);
    expect(new Set(l.slice(0, 5).map((o) => o.detail!.split('.')[0])).size).toBe(5);
    for (const o of l.slice(0, 5)) expect(o.detail, o.label).toMatch(/^[A-Z].*[.?!] /);
    expect(new Set(l.map((o) => o.value)).size).toBe(l.length);
  });
  it('no small talk with a man whom he is fighting in the courts', () => {
    const s = old(), p = s.people[call().arg!.options(s)[0].value];
    s.player.trial = { id: 't', charge: 'vis', prosecutorId: p.id, defendantId: s.playerId, playerRole: 'defendant', strength: 40, month: 6, year: s.year, prepared: 0 };
    expect(courtFoe(s, p)).toBeTruthy();
    expect(call().arg!.options(s).find((o) => o.value === p.id)?.disabled).toBeTruthy();
    expect(openTalk(s, p.id, 'call')).toBe(false);
    const before = p.opinion; performAction(s, 'befriend', p.id); expect(p.opinion).toBe(before);
  });
});

describe('the plain cards, and the slips', () => {
  it('the figures of a battle stand under the choice in a few words, and whole on asking', () => {
    for (const id of ['battle_deploy', 'battle_crisis']) {
      const s = from(id), c = s.pending[0].ctx;
      for (const o of EVENTS[id].options) if (!o.hidden?.(s, c) && o.hint) expect(o.hint(s, c).length, o.hint(s, c)).toBeLessThan(170);
    }
  });
  it('in AD 268 nobody is building a great basilica for Easter', () => {
    const s = from('christian_easter'); const c = s.pending[0].ctx;
    s.year = 268; expect(EVENTS.christian_easter.text(s, c)).not.toMatch(/basilica/i);
    s.year = 350; expect(EVENTS.christian_easter.text(s, c)).toMatch(/basilica/i);
  });
  it('the mother names the same head of the hostile house as the Overview', () => {
    let s!: GameState;
    for (let seed = 1; !s?.sflags.inheritedFoe; seed++) s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' } as Parameters<typeof createNewGame>[0]);
    const c = {}, h = headOf(s, s.families[s.sflags.inheritedFoe!])!;
    // an older man of theirs, who counts for less
    s.people.x99 = { ...h, id: 'x99', praenomen: 'Servius', cognomen: 'Vetus', birthYear: h.birthYear - 20, dignitas: 0, childrenIds: [], offices: [] };
    expect(EVENTS.inim_mater.text(s, c)).toContain(`is ${fullName(h)}`);
  });
});
