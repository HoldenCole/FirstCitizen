import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import type { GameState, PendingEvent } from '../src/engine/types';
import { headOf } from '../src/engine/rivalState';
import { bonded } from '../src/engine/bonds';
import { rel } from '../src/engine/religionState';
import { setStatus } from '../src/engine/faithState';
import {
  balneaeMonthly, sceneChance, bathName, COOLDOWN, SCENE_CHANCE, BATHER_CHANCE, DINNER, SPOIL, SPOIL_COST, MENO_SPITE, LOOT,
  chaseOdds, jokeOdds, HADRIAN_GIFT, leakOdds, bathCost, bathDignitas, hasPrivateBath, RELIEF_FLOOR, RETINUE,
} from '../src/engine/balneae';

const IDS = ['balneae_cenipeta', 'balneae_cenipeta_rumor', 'balneae_fur', 'balneae_veteranus', 'balneae_hadrian', 'balneae_hadrian_crowd', 'balneae_sermo', 'balneae_strepitus', 'balneae_comitatus', 'balneae_mixta'];

/** a grown man of forty in Rome, in the scenario's year or the one given */
function man(seed: number, scenario = 'social', year?: number): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario, faith: 'pagan' });
  s.pending = [];
  if (year !== undefined) s.year = year;
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 40; pc.exiled = false; s.player.inRome = true;
  delete s.sflags.ward;
  return s;
}
/** months pass until the scene comes; other scenes are set aside unanswered */
function drive(s: GameState, id: string, months = 8000): PendingEvent | undefined {
  for (let k = 0; k < months; k++) {
    s.stats.monthsPlayed++;
    balneaeMonthly(s);
    const pe = s.pending.shift();
    if (pe?.eventId === id) return pe;
  }
  return undefined;
}

it('a scene at the baths every year or two, never the same twice running, and only for a grown man in the city', () => {
  const s = man(901);
  const seen: { id: string; at: number }[] = [];
  for (let k = 0; k < 2400; k++) {
    s.stats.monthsPlayed++;
    balneaeMonthly(s);
    const pe = s.pending.shift();
    if (pe) seen.push({ id: pe.eventId, at: s.stats.monthsPlayed });
  }
  expect(seen.length).toBeGreaterThan(60);
  expect(seen.length).toBeLessThan(240);
  for (let i = 1; i < seen.length; i++) {
    expect(seen[i].at - seen[i - 1].at).toBeGreaterThanOrEqual(COOLDOWN);
    expect(seen[i].id).not.toBe(seen[i - 1].id);
  }
  const kinds = new Set(seen.map((x) => x.id));
  expect(kinds.size).toBeGreaterThanOrEqual(4);
  expect(kinds.has('balneae_hadrian') || kinds.has('balneae_comitatus') || kinds.has('balneae_mixta')).toBe(false); // not Caesar, not the late empire
  expect(seen.filter((x) => x.id === 'balneae_cenipeta').length).toBeLessThanOrEqual(1); // one dinner-hunter in a life
  // an afternoon at the baths (leisure.ts) makes a scene likelier that month and the next
  expect(sceneChance(s)).toBe(SCENE_CHANCE);
  s.flags.bathMonth = s.stats.monthsPlayed;
  expect(sceneChance(s)).toBe(BATHER_CHANCE);
  // a boy, an exile, a man abroad, a ward, a Roman before there were public baths: nothing
  const setups: ((t: GameState) => void)[] = [
    (t) => { t.people[t.playerId].birthYear = t.year - 14; },
    (t) => { t.people[t.playerId].exiled = true; },
    (t) => { t.player.inRome = false; },
    (t) => { t.sflags.ward = t.playerId; },
    (t) => { t.year = -210; },
  ];
  for (const setup of setups) {
    const t = man(902);
    setup(t);
    for (let k = 0; k < 600; k++) { t.stats.monthsPlayed++; balneaeMonthly(t); }
    expect(t.pending.length).toBe(0);
  }
});

it('the dinner-hunter: asked to dinner, he comes back with what he heard of your rival', () => {
  const s = man(903);
  s.player.money = 10_000;
  const ev = drive(s, 'balneae_cenipeta')!;
  expect(ev).toBeTruthy();
  expect(EVENTS.balneae_cenipeta.text(s, ev.ctx)).toContain('Achilles');
  EVENTS.balneae_cenipeta.options[0].effect(s, ev.ctx);
  expect(s.player.money).toBe(10_000 - DINNER);
  // a rival house
  const fam = Object.values(s.families).find((f) => !f.isPlayer && f.headId && headOf(s, f))!;
  fam.relation = -40;
  s.rivals = [{ famId: fam.id, plan: 'prosecution', progress: 50, since: 0, memory: [], tags: [] }];
  const r = drive(s, 'balneae_cenipeta_rumor')!;
  expect(r.ctx.pid).toBe(headOf(s, fam)!.id);
  expect(EVENTS.balneae_cenipeta_rumor.text(s, r.ctx)).toContain('collecting witnesses against you');
  expect(EVENTS.balneae_cenipeta_rumor.options[0].hint!(s, r.ctx)).toBe(`Influence −${SPOIL_COST}; their plan against you set back ${SPOIL}%`);
  s.player.influence = 20;
  EVENTS.balneae_cenipeta_rumor.options[0].effect(s, r.ctx);
  expect(s.rivals[0].progress).toBe(50 - SPOIL);
  expect(s.player.influence).toBe(20 - SPOIL_COST);
  // he brings news once
  expect(drive(s, 'balneae_cenipeta_rumor', 1500)).toBeUndefined();
});

it('the dinner-hunter mocked: a laugh at the odds shown, or an enemy at your rival\'s table', () => {
  const s = man(904);
  s.player.money = 10_000;
  const fam = Object.values(s.families).find((f) => !f.isPlayer && f.headId && headOf(s, f))!;
  fam.relation = -40;
  s.rivals = [{ famId: fam.id, plan: 'coalition', progress: 40, since: 0, memory: [], tags: [] }];
  const ev = drive(s, 'balneae_cenipeta')!;
  const hint = EVENTS.balneae_cenipeta.options[2].hint!(s, ev.ctx);
  expect(hint).toContain(`Oratory check ${Math.round(jokeOdds(s) * 100)}%`);
  expect(hint).toContain(`+${MENO_SPITE}%`);
  const pop = s.player.popularity;
  EVENTS.balneae_cenipeta.options[2].effect(s, ev.ctx);
  const laughed = s.player.popularity === pop + 3 && s.rivals[0].progress === 40;
  const spited = s.player.popularity === pop && s.rivals[0].progress === 40 + MENO_SPITE;
  expect(laughed || spited).toBe(true);
  // either way he never comes to dinner, so he brings no news
  expect(drive(s, 'balneae_cenipeta_rumor', 1500)).toBeUndefined();
});

it('the bath-thief: a chase at the odds shown, the keeper made to pay, or a laugh', () => {
  const s = man(905);
  s.player.money = 5_000;
  const ev = drive(s, 'balneae_fur')!;
  const v = LOOT[String(ev.ctx.what)].value;
  expect(EVENTS.balneae_fur.text(s, ev.ctx)).toContain(bathName(s));
  // laugh it off: replace it, and the city likes you for it
  const pop = s.player.popularity;
  EVENTS.balneae_fur.options[2].effect(s, ev.ctx);
  expect(s.player.money).toBe(5_000 - v);
  expect(s.player.popularity).toBe(pop + 2);
  // the keeper pays its worth: no loss, but the neighbourhood thinks it mean
  const m = s.player.money;
  EVENTS.balneae_fur.options[1].effect(s, ev.ctx);
  expect(s.player.money).toBe(m);
  expect(s.player.popularity).toBe(pop + 1);
  // the chase, at the odds the hint shows
  expect(EVENTS.balneae_fur.options[0].hint!(s, ev.ctx)).toContain(`Martial check ${Math.round(chaseOdds(s) * 100)}%`);
  const p2 = s.player.popularity;
  EVENTS.balneae_fur.options[0].effect(s, ev.ctx);
  const caught = s.player.money === m && s.player.popularity === p2 + 2;
  const lost = s.player.money === m - v && s.player.popularity === p2 - 1;
  expect(caught || lost).toBe(true);
  // a poor man cannot replace it, but can always make the keeper pay
  s.player.money = 10;
  expect(EVENTS.balneae_fur.options[2].blocked!(s, ev.ctx)).toBeTruthy();
  expect(EVENTS.balneae_fur.options[1].blocked).toBeUndefined();
});

it('the old soldier: a private man helps an old comrade of his legion', () => {
  const s = man(906);
  s.player.money = 5_000;
  s.people[s.playerId].offices.push({ office: 'military_tribune', year: s.year - 18 });
  const ev = drive(s, 'balneae_veteranus')!;
  expect(ev.ctx.served).toBe(1);
  expect(EVENTS.balneae_veteranus.text(s, ev.ctx)).toContain('your legion');
  const cl = s.player.clients, pop = s.player.popularity;
  EVENTS.balneae_veteranus.options[0].effect(s, ev.ctx);
  expect(s.player.money).toBe(5_000 - 800);
  expect(s.player.clients).toBe(cl + 2);
  expect(s.player.popularity).toBe(pop + 2);
});

it('Caesar at the public baths: Hadrian\'s gift, and the row of old men the next time', () => {
  const s = man(907, 'trajan', 120);
  s.era = 'principate'; s.princepsId = s.playerId;
  s.player.money = 50_000;
  const seen: string[] = [];
  for (let k = 0; k < 2000; k++) {
    s.stats.monthsPlayed++;
    balneaeMonthly(s);
    const pe = s.pending.shift();
    if (!pe) continue;
    seen.push(pe.eventId);
    if (pe.eventId === 'balneae_hadrian') EVENTS.balneae_hadrian.options[0].effect(s, pe.ctx);
    if (pe.eventId === 'balneae_hadrian_crowd') {
      const pop = s.player.popularity;
      EVENTS.balneae_hadrian_crowd.options[0].effect(s, pe.ctx);
      expect(s.player.popularity).toBe(Math.min(100, pop + 3));
    }
  }
  // the emperor meets only his own scenes, each once, the gift before the crowd
  expect(seen).toEqual(['balneae_hadrian', 'balneae_hadrian_crowd']);
  expect(s.player.money).toBe(50_000 - HADRIAN_GIFT);
});

it('a word in the warm room: a favour owed both ways, or his words carried to his enemy at the odds shown', () => {
  const s = man(908);
  s.people[s.playerId].senator = true;
  const ev = drive(s, 'balneae_sermo')!;
  const him = s.people[String(ev.ctx.pid)], foe = s.people[String(ev.ctx.foe)];
  expect(him.familyId).not.toBe(s.playerFamilyId);
  expect(foe.familyId).not.toBe(him.familyId);
  expect(foe.faction).not.toBe(him.faction);
  expect(EVENTS.balneae_sermo.text(s, ev.ctx)).toContain('alliance for the elections');
  const op = him.opinion, relation = s.families[him.familyId].relation;
  EVENTS.balneae_sermo.options[0].effect(s, ev.ctx);
  expect(him.opinion).toBe(Math.min(100, op + 10));
  expect(s.families[him.familyId].relation).toBe(Math.min(100, relation + 5));
  expect(bonded(s, him.id, 'gratia') && bonded(s, him.id, 'beneficium')).toBe(true);
  // the next man to take you aside, and you tell his enemy
  const ev2 = drive(s, 'balneae_sermo')!;
  const h2 = s.people[String(ev2.ctx.pid)], f2 = s.people[String(ev2.ctx.foe)];
  expect(h2.id).not.toBe(him.id); // a man already bound to you does not ask again
  expect(EVENTS.balneae_sermo.options[2].hint!(s, ev2.ctx)).toContain(`${Math.round(leakOdds(s) * 100)}% it comes out`);
  const fo = f2.opinion, ho = h2.opinion, hr = s.families[h2.familyId].relation, inf = s.player.influence;
  EVENTS.balneae_sermo.options[2].effect(s, ev2.ctx);
  expect(f2.opinion).toBe(Math.min(100, fo + 10));
  expect(s.player.influence).toBeGreaterThan(inf);
  const kept = h2.opinion === ho && s.families[h2.familyId].relation === hr;
  const out = h2.opinion === Math.max(-100, ho - 25) && s.families[h2.familyId].relation === Math.max(-100, hr - 20);
  expect(kept || out).toBe(true);
  // under the emperors after AD 100 it is a petition to Caesar
  // (one of three things, by the man who asks: only men who are in Rome ask since R571, so the seed is looked for)
  const asked = Array.from({ length: 12 }, (_, i) => {
    const t = man(909 + i, 'trajan', 120);
    t.people[t.playerId].senator = true;
    return EVENTS.balneae_sermo.text(t, drive(t, 'balneae_sermo')!.ctx);
  });
  for (const a of asked) expect(a).toMatch(/petition to|and he means to ask|reads such letters sooner/);
  expect(asked.some((a) => a.includes('petition'))).toBe(true);
});

it('the noise: a bath of your own eases you month by month while the house is yours', () => {
  const s = man(910, 'trajan', 120);
  s.player.money = 100_000;
  s.player.properties.push({ id: 'prDomus', type: 'domus', name: 'House on the Palatine', condition: 90, boughtYear: s.year });
  const ev = drive(s, 'balneae_strepitus')!;
  expect(ev.ctx.prop).toBe('prDomus');
  const text = EVENTS.balneae_strepitus.text(s, ev.ctx);
  expect(text).toContain('hair-plucker');
  expect(text).toContain('Seneca');
  const cost = bathCost(s, ev.ctx), dig0 = s.people[s.playerId].dignitas;
  expect(cost).toBe(15_000);
  expect(bathDignitas(s, ev.ctx)).toBe(2);
  EVENTS.balneae_strepitus.options[0].effect(s, ev.ctx);
  expect(s.player.money).toBe(100_000 - cost);
  expect(s.people[s.playerId].dignitas).toBe(dig0 + 2);
  expect(hasPrivateBath(s)).toBe(true);
  // the bath works on you even in months when other business fills the day, and never below the floor
  s.player.stress = 40;
  for (let k = 0; k < 24; k++) { s.stats.monthsPlayed++; s.pending = [{ eventId: 'busy', ctx: {} }]; balneaeMonthly(s); }
  expect(s.player.stress).toBeLessThan(40);
  s.player.stress = RELIEF_FLOOR;
  for (let k = 0; k < 24; k++) { s.stats.monthsPlayed++; s.pending = [{ eventId: 'busy', ctx: {} }]; balneaeMonthly(s); }
  expect(s.player.stress).toBe(RELIEF_FLOOR);
  s.pending = [];
  expect(drive(s, 'balneae_strepitus', 1500)).toBeUndefined(); // no more complaints of the noise
  // sell the house and the bath goes with it
  s.player.properties = s.player.properties.filter((p) => p.id !== 'prDomus');
  balneaeMonthly(s);
  expect(hasPrivateBath(s)).toBe(false);
  expect(s.sflags.balneum).toBeUndefined();
});

it('the late empire: fifty slaves at the door, and a Christian\'s unease at mixed bathing', () => {
  const s = man(911, 'constantine', 380);
  s.people[s.playerId].senator = true;
  s.player.money = 50_000;
  rel(s).cults = [...rel(s).cults.filter((x) => x !== 'christ'), 'christ'];
  setStatus(s, 4);
  // both come once in a life, in either order
  const got: Record<string, PendingEvent> = {};
  for (let k = 0; k < 8000 && !(got.balneae_comitatus && got.balneae_mixta); k++) {
    s.stats.monthsPlayed++;
    balneaeMonthly(s);
    const pe = s.pending.shift();
    if (pe && !got[pe.eventId]) got[pe.eventId] = pe;
  }
  const ev = got.balneae_comitatus;
  expect(EVENTS.balneae_comitatus.text(s, ev.ctx)).toContain('Where are our people?');
  const peer = s.people[String(ev.ctx.pid)], po = peer.opinion, dig0 = s.people[s.playerId].dignitas;
  EVENTS.balneae_comitatus.options[0].effect(s, ev.ctx);
  expect(s.player.money).toBe(50_000 - RETINUE);
  expect(s.people[s.playerId].dignitas).toBe(dig0 + 3);
  expect(peer.opinion).toBe(Math.min(100, po + 5));
  const ev2 = got.balneae_mixta;
  expect(EVENTS.balneae_mixta.text(s, ev2.ctx)).toContain('Laodicea');
  const f0 = rel(s).favour ?? 0, m0 = s.flags.churchMerit ?? 0;
  EVENTS.balneae_mixta.options[0].effect(s, ev2.ctx);
  expect(rel(s).favour).toBe(f0 + 3);
  expect(s.flags.churchMerit ?? 0).toBeGreaterThan(m0);
  // in Constantine's city, the Baths of Zeuxippus
  s.sflags.novaRoma = 'went';
  expect(bathName(s)).toBe('the Baths of Zeuxippus');
  // a pagan never meets the mixed-bathing scene; nobody meets the fifty slaves in the Republic
  const t = man(912, 'constantine', 380);
  rel(t).cults = rel(t).cults.filter((x) => x !== 'christ');
  setStatus(t, 4);
  expect(drive(t, 'balneae_mixta', 3000)).toBeUndefined();
  const r = man(913);
  r.people[r.playerId].senator = true;
  expect(drive(r, 'balneae_comitatus', 3000)).toBeUndefined();
});

it('every option is hinted, every hint that touches a stat states a number, and every scene leaves a choice open', () => {
  const s = man(914);
  for (const id of IDS) {
    const e = EVENTS[id];
    expect(e, id).toBeTruthy();
    expect(e.options.length).toBeGreaterThanOrEqual(2);
    for (const o of e.options) {
      expect(o.hint, `${id}: ${o.label}`).toBeTruthy();
      let text = '';
      try { text = String(o.hint!(s, {})); } catch { continue; } // a hint that names a man needs him in the context
      if (/\.(money|dignitas|popularity|influence|stress|health|clients|standing)\(/.test(o.effect.toString())) expect(text, `${id}: ${o.label}`).toMatch(/\d/);
    }
  }
  // a man with nothing: some door is always open
  const poor = man(915);
  poor.player.money = 0; poor.player.influence = 0;
  for (const id of ['balneae_cenipeta', 'balneae_fur', 'balneae_veteranus', 'balneae_hadrian', 'balneae_hadrian_crowd', 'balneae_mixta']) {
    expect(EVENTS[id].options.some((o) => !o.blocked?.(poor, {})), id).toBe(true);
  }
});
