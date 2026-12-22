// The last act of a life (engine/oldAge.ts): what age takes and forbids, the son who waits, the house handed over while
// the old man lives, and his deathbed.
import { describe, expect, it } from 'vitest';
import { exportSave, importSave } from '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { ACTIONS } from '../src/engine/actions';
import { decisionBlocked, DECISIONS, takeDecision, visibleDecisions } from '../src/engine/decisions';
import { eligibility } from '../src/engine/elections';
import { EVENTS, resolveEvent } from '../src/engine/events';
import * as fx from '../src/engine/effects';
import { currentHeir, handBar, handHouse, heirCandidates, killPerson, playerDies } from '../src/engine/family';
import { POSTS } from '../src/engine/imperial';
import { aetasMonthly, REFUSE } from '../src/engine/oldAge';
import { AETAS_GAP, fieldBar, healthCeiling, INFIRMITIES, oldHead, readBar } from '../src/engine/oldAgeState';
import { slowDeath } from '../src/engine/valetudoState';
import { naturalDeath } from '../src/engine/valetudo';
import { endMonth } from '../src/engine/turn';
import type { GameState, Person } from '../src/engine/types';

function game(years = 66, scenario = 'gracchi', seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario } as never);
  s.pending = [];
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - years;
  pc.senator = true;
  pc.offices.push({ office: 'quaestor', year: s.year - years + 31 }, { office: 'praetor', year: s.year - years + 41 }, { office: 'consul', year: s.year - years + 45 });
  s.player.inRome = true;
  s.player.money = 100_000;
  return s;
}
function son(s: GameState, years = 32): Person {
  const pc = s.people[s.playerId];
  const k = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - years, nomen: pc.nomen, fatherId: pc.id });
  k.opinion = 20;
  pc.childrenIds.push(k.id);
  return k;
}
const me = (s: GameState) => s.people[s.playerId];
const BAD = /undefined|NaN|\[object|\bnull\b|\b[a-z]+_[a-z_0-9]+\b/;

describe('the body', () => {
  it('mends only so far past sixty, and less with every infirmity', () => {
    const s = game(78);
    me(s).health = 50;
    expect(healthCeiling(s)).toBe(61);
    fx.health(s, 40);
    expect(me(s).health).toBe(61);
    me(s).traits.push('deaf', 'tremor');
    expect(healthCeiling(s)).toBe(55);
    // what he already has above it wears off, and is not cut off
    me(s).health = 80;
    expect(fx.health(s, 5)).toMatch(/can rise no higher/);
    aetasMonthly(s);
    expect(me(s).health).toBe(79);
    me(s).birthYear = s.year - 40;
    fx.health(s, 40);
    expect(me(s).health).toBe(100);
  });
  it('the page moves away: fight it, hide it or say so, each as its hint says', () => {
    for (const k of INFIRMITIES.filter((x) => x !== 'gouty')) for (let i = 0; i < 3; i++) for (const rng of [1, 99, 12345]) {
      const s = game();
      s.rng = rng;
      s.pending = [{ eventId: 'aet_corpus', ctx: { k } }];
      expect(EVENTS.aet_corpus.text(s, { k })).not.toMatch(BAD);
      expect(EVENTS.aet_corpus.options[i].hint!(s, { k })).toMatch(/\d/);
      const out = resolveEvent(s, i);
      expect(out).not.toMatch(BAD);
      if (i) expect(me(s).traits).toContain(k); else expect(me(s).traits.includes(k)).toBe(s.flags[`aetHeld_${k}`] === undefined);
      expect(!!s.flags[`aetHid_${k}`]).toBe(i === 1);
    }
  });
  it('failing eyes stop the reading until someone reads to him, and the reason is given', () => {
    const s = game();
    const read = ACTIONS.find((a) => a.id === 'study_philosophy')!;
    expect(read.blocked!(s)).toBeNull();
    me(s).traits.push('dim_eyes');
    expect(read.blocked!(s)).toMatch(/no one in the house reads to you/);
    s.flags.aetReader = 1;
    expect(readBar(s)).toBeNull();
    me(s).traits.push('short_breath');
    expect(ACTIONS.find((a) => a.id === 'speech_rostra')!.blocked!(s)).toMatch(/breath/);
    expect(ACTIONS.find((a) => a.id === 'train_arms')!.blocked!(s)).toMatch(/breath/);
  });
  it('what is known keeps him from an army; what he hides does not, until it comes out', () => {
    const s = game(61);
    expect(fieldBar(s)).toBeNull();
    me(s).traits.push('short_breath');
    s.flags.aetHid_short_breath = 1;
    expect(fieldBar(s)).toBeNull();
    for (let i = 0; i < 2000 && s.pending[0]?.eventId !== 'aet_patet'; i++) { s.pending = []; s.stats.monthsPlayed++; aetasMonthly(s); }
    expect(s.pending[0].eventId).toBe('aet_patet');
    expect(fieldBar(s)).toMatch(/breath/);
  });
});

describe('the world treats him as old', () => {
  it('gives no army, province or minor post to an old man, and says why', () => {
    const s = game(70, 'trajan');
    for (const id of ['curator_viarum', 'leg_legionis', 'procurator', 'praef_classis', 'praef_coh', 'scriba_q']) expect(POSTS.find((p) => p.id === id)!.needs(s), id).toBeTruthy();
    expect(POSTS.find((p) => p.id === 'leg_legionis')!.needs(s)).toMatch(/60/);
    expect(POSTS.find((p) => p.id === 'praef_urbi')!.needs(s)).toBeNull(); // the city's own great post had no limit
    expect(ACTIONS.find((a) => a.id === 'seek_staff_post')!.blocked!(s)).toMatch(/60/);
    expect(EVENTS.imperial_legate_offer.valid!(s, {})).toBe(false);
    expect(EVENTS.proconsul_lot.valid!(s, {})).toBe(false);
    const r = game(66);
    expect(ACTIONS.find((a) => a.id === 'seek_command_senate')!.blocked!(r)).toMatch(/65/);
    expect(eligibility(r, me(r), 'aedile').reasons.join(' ')).toMatch(/young man's office/);
    expect(eligibility(r, me(r), 'consul').reasons.join(' ')).not.toMatch(/young man/);
  });
  it('a consul of sixty-eight draws no province when his year is out', () => {
    const s = game(68);
    me(s).currentOffice = 'consul';
    s.magistrates.consul = [s.playerId];
    s.month = 11;
    endMonth(s);
    expect(s.pending.some((p) => p.eventId === 'province_lots')).toBe(false);
    expect(s.log.some((l) => /no province is drawn for you/.test(l.text))).toBe(true);
  });
  it('one scene of old age in eight months at most, and none before fifty-eight', () => {
    const y = game(57);
    son(y);
    const rng = y.rng;
    for (let i = 0; i < 50; i++) aetasMonthly(y);
    expect(y.rng).toBe(rng);
    expect(y.pending.length).toBe(0);
    const s = game(64);
    son(s);
    const at: number[] = [];
    const seen = new Set<string>();
    for (let m = 0; m < 600; m++) {
      s.stats.monthsPlayed++;
      aetasMonthly(s);
      if (!s.pending.length) continue;
      const pe = s.pending[0];
      at.push(m); seen.add(pe.eventId);
      const ev = EVENTS[pe.eventId];
      expect(`${ev.title(s, pe.ctx)} ${ev.text(s, pe.ctx)}`, pe.eventId).not.toMatch(BAD);
      const i = ev.options.findIndex((o) => !o.blocked?.(s, pe.ctx) && !/keys/.test(o.label));
      expect(resolveEvent(s, i)).not.toMatch(BAD);
      s.pending = [];
      me(s).birthYear = s.year - 64;
    }
    expect(seen.size).toBeGreaterThan(4);
    for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(AETAS_GAP);
  });
});

describe('the son who waits', () => {
  it('a refusal costs what it says, and is remembered', () => {
    const s = game();
    const k = son(s);
    const ctx = { hid: k.id, name: 'Marcus Tullius', st: 0, wife: '' };
    s.pending = [{ eventId: 'aet_premit', ctx }];
    expect(EVENTS.aet_premit.options[0].hint!(s, ctx)).toContain(`−${-REFUSE}`);
    resolveEvent(s, 0);
    expect(k.opinion).toBe(20 + REFUSE);
    expect(s.sflags.aetMemo).toBe('refused');
    playerDies(s, 'after a long illness');
    const bed = s.pending[0];
    expect(bed.eventId).toBe('mors_lectus');
    expect(EVENTS.mors_lectus.text(s, bed.ctx)).toMatch(/asked you once when the house would be his/);
    expect(EVENTS.mors_lectus.options.some((o) => /ring/.test(o.label))).toBe(true);
    expect(s.sflags.aetMemo).toBeUndefined();
  });
  it('the day he named comes round, and he may keep his word or break it', () => {
    const s = game();
    const k = son(s);
    s.pending = [{ eventId: 'aet_premit', ctx: { hid: k.id, name: 'x', st: 0 } }];
    resolveEvent(s, 2);
    s.stats.monthsPlayed += 24;
    aetasMonthly(s);
    expect(s.pending[0]?.eventId).toBe('aet_fides');
    const t = structuredClone(s);
    resolveEvent(s, 2);
    expect(k.opinion).toBeLessThan(10);
    resolveEvent(t, 0);
    expect(t.playerId).toBe(k.id);
  });
});

describe('the house handed over', () => {
  const hand = (seal = false) => {
    const s = game(64);
    const k = son(s);
    Object.assign(s.player, { influence: 100, popularity: 50, clients: 100 });
    s.sflags.willLegacies = 'x:1000';
    const father = s.playerId;
    const text = takeDecision(s, 'hand_over', seal ? 'seal' : 'all');
    return { s, k, father, text };
  };
  it('is a decision for a man of fifty-eight with a grown heir and nothing in hand', () => {
    const d = DECISIONS.find((x) => x.id === 'hand_over')!;
    const young = game(57); son(young, 30);
    expect(visibleDecisions(young)).not.toContain(d);
    const s = game(60);
    expect(visibleDecisions(s)).not.toContain(d);
    const k = son(s, 30);
    expect(decisionBlocked(s, d)).toBeNull();
    me(s).currentOffice = 'consul';
    expect(decisionBlocked(s, d)).toMatch(/Lay down/);
    me(s).currentOffice = undefined;
    k.birthYear = s.year - 18;
    expect(handBar(s)).toMatch(/wait until he is 22/);
  });
  it('makes the son the player, with the father alive in the house, no funeral and no mourning', () => {
    const { s, k, father, text } = hand();
    expect(text).not.toMatch(BAD);
    expect(s.playerId).toBe(k.id);
    expect(oldHead(s)?.id).toBe(father);
    expect(s.people[father].alive).toBe(true);
    expect([s.player.influence, s.player.popularity, s.player.clients]).toEqual([60, 35, 90]);
    expect(s.player.money).toBe(100_000);
    expect(s.pending.map((p) => p.eventId)).toEqual(['pater_claves']);
    expect(EVENTS.pater_claves.text(s, s.pending[0].ctx)).not.toMatch(BAD);
    expect(s.sflags.willLegacies).toBeUndefined();
    expect(s.sflags.luctusGentium).toBeUndefined();
    expect(s.sflags.memHeir).toBeUndefined();
    expect(heirCandidates(s).some((p) => p.id === father)).toBe(false);
    expect(hand(true).s.player.influence).toBe(75);
  });
  it('is saved and read back, and the months go on with the old man in them', () => {
    const { s, father } = hand();
    const z = importSave(exportSave(s))!;
    expect(oldHead(z)?.id).toBe(father);
    z.people[father].health = 100;
    const seen = new Set<string>();
    for (let m = 0; m < 400 && seen.size < 6; m++) {
      z.pending = z.pending.filter((p) => p.eventId.startsWith('pater_'));
      while (z.pending.length) {
        const pe = z.pending[0], ev = EVENTS[pe.eventId];
        seen.add(pe.eventId);
        expect(`${ev.title(z, pe.ctx)} ${ev.text(z, pe.ctx)}`).not.toMatch(BAD);
        ev.options.forEach((o) => expect(o.hint!(z, pe.ctx)).not.toMatch(BAD));
        expect(resolveEvent(z, m % ev.options.length)).not.toMatch(BAD);
        z.pending = z.pending.filter((p) => p.eventId.startsWith('pater_'));
      }
      z.stats.monthsPlayed++;
      aetasMonthly(z);
    }
    expect([...seen].sort()).toEqual(['pater_aeger', 'pater_anulus', 'pater_claves', 'pater_consilium', 'pater_sella', 'pater_verbum'].filter((x) => seen.has(x)).sort());
    expect(seen.size).toBeGreaterThanOrEqual(5);
    for (let i = 0; i < 6; i++) { z.pending = []; endMonth(z); }
    expect(z.gameOver).toBeUndefined();
  });
  it('the old man dies in a scene that remembers, and leaves nothing standing', () => {
    const { s, father } = hand();
    s.pending = [];
    s.sflags.oldHeadMemo = 'refused,ring,chair,sat';
    const prestige = s.families[s.playerFamilyId].prestige;
    s.people[father].dignitas = 400;
    killPerson(s, s.people[father]);
    expect(s.families[s.playerFamilyId].prestige).toBe(prestige + 10);
    expect(s.pending.map((p) => p.eventId)).toEqual(['pater_lectus']);
    const text = EVENTS.pater_lectus.text(s, s.pending[0].ctx);
    expect(text).toMatch(/old Appius/);
    expect(text).toMatch(/chair/);
    expect(text).toMatch(/winter/);
    resolveEvent(s, 2);
    for (const k of Object.keys(s.sflags)) expect(k.startsWith('oldHead'), k).toBe(false);
  });
  it('if the son dies first with no one after him, the old man takes the keys back and the house goes on', () => {
    const { s, father } = hand();
    s.pending = [];
    for (const p of heirCandidates(s)) p.alive = false;
    expect(currentHeir(s)?.id).toBe(father);
    playerDies(s, 'of a fever');
    expect(s.gameOver).toBeUndefined();
    expect(s.playerId).toBe(father);
    expect(s.sflags.oldHead).toBeUndefined();
    s.pending = [];
    playerDies(s, 'of old age, in his bed');
    expect(s.gameOver).toBeDefined();
  });
  it('nothing of the kind while he is in exile or his heir is away in it', () => {
    const s = game(64);
    const k = son(s);
    k.exiled = true;
    s.player.heirId = k.id;
    expect(handHouse(s)).toMatch(/exile/);
    expect(s.playerId).not.toBe(k.id);
  });
});

it('a man who dies old and well dies in his bed, with people round it', () => {
  const s = game(80);
  son(s);
  me(s).health = 61;
  const old = s.playerId;
  for (let i = 0; i < 3000 && s.playerId === old; i++) naturalDeath(s);
  expect(s.playerId).not.toBe(old);
  expect(s.pending[0].eventId).toBe('mors_lectus');
  expect(slowDeath(String(s.pending[0].ctx.cause))).toBe(true);
});
