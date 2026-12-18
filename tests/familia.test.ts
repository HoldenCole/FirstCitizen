import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { ACTIONS, performAction } from '../src/engine/actions';
import { bondsWith } from '../src/engine/bonds';
import type { GameState } from '../src/engine/types';
import {
  familiaMonthly, TROUPES, OFFER_MIN, MAN_VALUE, BLOOD_PRICE, RUDIS_WINS, STAR_PRICE, SCHOOL_LOSS,
  hireFee, missioFee, caesarFee, streetFee, deaths, escapees, killed, payoff, saleValue, men, condition,
} from '../src/engine/familia';

type Ctx = Record<string, string | number>;

function game(scenario = 'social', seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Titus', nomen: 'Pomponius', background: 'novus', seed, scenario });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 40; pc.exiled = false; pc.senator = false;
  delete s.sflags.ward;
  s.player.inRome = true; s.pending = []; s.player.money = 200_000; s.player.popularity = 50;
  return s;
}
function troupe(s: GameState, n = 20, cond = 65): void {
  s.flags.familia = n; s.flags.familiaCond = cond; s.sflags.familiaLanista = 'Aulus Numisius Hilarus of Capua';
  s.sflags.familiaStar = 'Celadus'; s.sflags.familiaArm = 'Thracian'; s.flags.familiaWins = 0; delete s.flags.familiaNext;
}
/** Run the month's hook until the scene comes up, clearing whatever else it raises. */
function drive(s: GameState, id: string, o: { n?: number; keep?: (s: GameState) => void; ok?: (c: Ctx) => boolean } = {}) {
  for (let k = 0; k < (o.n ?? 20_000); k++) {
    s.pending = []; s.stats.monthsPlayed += 1; o.keep?.(s);
    familiaMonthly(s);
    const pe = s.pending.find((p) => p.eventId === id && (!o.ok || o.ok(p.ctx)));
    if (pe) { s.pending = []; return pe; }
  }
  return undefined;
}
/** Try an option many times over on copies of the game, each with its own dice. */
const trials = (s: GameState, n: number, f: (t: GameState) => void): GameState[] =>
  Array.from({ length: n }, (_, k) => { const t = structuredClone(s); t.rng = 1000 + k * 7919; f(t); return t; });

it('a lanista calls on a man of means in the Republic, and he buys a troupe with a Samnite or a Gaul for its star', () => {
  const s = game();
  const pe = drive(s, 'familia_offer')!;
  expect(pe).toBeTruthy();
  expect(String(pe.ctx.lanista)).toMatch(/ of (Capua|Ravenna|Praeneste)$/);
  expect(['Samnite', 'Gaul']).toContain(pe.ctx.arm);
  expect(EVENTS.familia_offer.options[0].hint!(s, pe.ctx)).toContain('−20,000 denarii');
  const money = s.player.money;
  const text = EVENTS.familia_offer.options[0].effect(s, pe.ctx);
  expect(s.player.money).toBe(money - TROUPES.small.cost);
  expect(s.flags.familia).toBe(20);
  expect(s.flags.familiaCond).toBe(65);
  expect(s.sflags.familiaLanista).toBe(pe.ctx.lanista);
  expect(s.sflags.familiaStar).toBe(pe.ctx.star);
  expect(text).toContain('20,000');
  // a poorer man is never asked, and the forty are out of reach of a man with only 20,000
  const p = game(); p.player.money = OFFER_MIN - 1;
  expect(drive(p, 'familia_offer', { n: 3000 })).toBeUndefined();
  p.player.money = OFFER_MIN;
  expect(EVENTS.familia_offer.options[1].blocked!(p, pe.ctx)).toBeTruthy();
  expect(EVENTS.familia_offer.options[2].blocked).toBeUndefined();
});

it('under the emperors the stars are Thracians, murmillones and net-men, the troupe works the towns, and after 325 the bishops disapprove', () => {
  const s = game('trajan');
  const pe = drive(s, 'familia_offer')!;
  expect(['Thracian', 'murmillo', 'retiarius']).toContain(pe.ctx.arm);
  expect(EVENTS.familia_offer.text(s, pe.ctx)).toMatch(/emperor's now/);
  s.year = 340;
  expect(EVENTS.familia_offer.text(s, pe.ctx)).toMatch(/Berytus/);
  troupe(s);
  const hire = drive(s, 'familia_hire', { keep: (t) => troupe(t) })!;
  expect(EVENTS.familia_hire.text(s, hire.ctx)).toMatch(/bishop preaches against them/);
});

it('hired out for a funeral: the fee, and the price of the dead; mercy pays less', () => {
  const s = game('trajan'); // AD 98: no candidacies and no street war, so hiring out is the troupe's business
  troupe(s);
  const pe = drive(s, 'familia_hire', { keep: (t) => troupe(t) })!;
  expect(pe).toBeTruthy();
  troupe(s);
  const fee = hireFee(s);
  expect(fee).toBe(20 * 400);
  expect(EVENTS.familia_hire.options[0].hint!(s, pe.ctx)).toContain(`+${fee.toLocaleString('en-US')} denarii`);
  const runs = trials(s, 40, (t) => { t.flags.m0 = t.player.money; EVENTS.familia_hire.options[0].effect(t, pe.ctx); });
  for (const t of runs) {
    const dead = 20 - (t.flags.familia ?? 0);
    expect([0, deaths(s)]).toContain(dead);
    expect(t.player.money).toBe(t.flags.m0 + fee + dead * BLOOD_PRICE);
    expect(t.flags.familiaWins).toBe(1);
  }
  expect(runs.some((t) => t.flags.familia === 20)).toBe(true);
  expect(runs.some((t) => t.flags.familia === 20 - deaths(s))).toBe(true);
  // a senator hiring out his men is a lanista: dignitas −1, and the hint says so
  const sen = structuredClone(s); const pc = sen.people[sen.playerId]; pc.senator = true; pc.dignitas = 50;
  expect(EVENTS.familia_hire.options[1].hint!(sen, pe.ctx)).toContain('dignitas −1');
  const m0 = sen.player.money;
  EVENTS.familia_hire.options[1].effect(sen, pe.ctx);
  expect(pc.dignitas).toBe(49);
  expect(sen.player.money - m0).toBe(missioFee(s) + (20 - (sen.flags.familia ?? 0)) * BLOOD_PRICE);
  // refusing rests them
  const r = structuredClone(s);
  EVENTS.familia_hire.options[2].effect(r, pe.ctx);
  expect(r.flags.familiaCond).toBe(70);
});

it('the star wins the wooden sword: freed he walks behind you, kept he fights on, sold he pays', () => {
  const s = game('trajan');
  const due = (t: GameState) => { troupe(t); t.flags.familiaWins = RUDIS_WINS; };
  troupe(s);
  const pe = drive(s, 'familia_rudis', { keep: due })!;
  expect(pe).toBeTruthy();
  expect(EVENTS.familia_rudis.text(s, pe.ctx)).toMatch(/rudis/);
  const name = s.sflags.familiaStar!;
  const free = structuredClone(s);
  const cl = free.player.clients;
  EVENTS.familia_rudis.options[0].effect(free, pe.ctx);
  expect(free.sflags.familiaFreed).toBe(name);
  expect(free.sflags.familiaStar).toBeUndefined();
  expect(free.flags.familia).toBe(19);
  expect(free.player.clients).toBe(cl + 1);
  expect(free.player.popularity).toBe(53);
  // a new favourite rises, and the freedman rides with you when you hunt runaways
  free.stats.monthsPlayed += 1; familiaMonthly(free);
  expect(free.sflags.familiaStar).toBeTruthy();
  expect(free.sflags.familiaStar).not.toBe(name);
  expect(EVENTS.familia_breakout.options[0].hint!(free, {})).toContain(`${name}, your freedman, rides with you`);
  // kept: the crowd hisses, he trains the young men, and calls again only after three more wins
  const keep = structuredClone(s);
  EVENTS.familia_rudis.options[1].effect(keep, pe.ctx);
  expect(keep.player.popularity).toBe(48);
  expect(keep.flags.familiaCond).toBe(70);
  expect(keep.flags.familiaNext).toBe((keep.flags.familiaWins ?? 0) + 3);
  // sold to the emperor's school
  expect(EVENTS.familia_rudis.options[2].labelFn!(s, pe.ctx)).toMatch(/emperor's school/);
  const sell = structuredClone(s);
  const m0 = sell.player.money;
  EVENTS.familia_rudis.options[2].effect(sell, pe.ctx);
  expect(sell.player.money).toBe(m0 + STAR_PRICE);
  expect(sell.flags.familia).toBe(19);
});

it('a breakout: hunt them down, buy off the town, or face the magistrates and an enemy\'s charge', () => {
  const s = game('trajan');
  const keep = (t: GameState) => troupe(t, 20, 0); // badly kept men break out most
  troupe(s, 20, 0);
  const pe = drive(s, 'familia_breakout', { keep, n: 80_000 })!;
  expect(pe).toBeTruthy();
  troupe(s, 20, 0);
  expect(EVENTS.familia_breakout.text(s, pe.ctx)).toMatch(/remembers Spartacus/);
  const then = structuredClone(s); then.year = -72; // the year he is still loose
  expect(EVENTS.familia_breakout.text(then, pe.ctx)).toMatch(/Spartacus, who broke out of Lentulus Batiatus' school .* is loose in Italy/);
  const foe = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  foe.opinion = -60;
  const e = escapees(s), k = killed(s);
  expect([e, k]).toEqual([5, 2]);
  // pay off the town
  const pay = structuredClone(s); const m0 = pay.player.money;
  EVENTS.familia_breakout.options[1].effect(pay, pe.ctx);
  expect(pay.player.money).toBe(m0 - payoff(s));
  expect(pay.flags.familia).toBe(20 - e);
  // hunt them: taken (−2, dignitas +2) or lost (−5, health −10, dignitas −3)
  const d0 = s.people[s.playerId].dignitas, h0 = s.people[s.playerId].health;
  const hunts = trials(s, 40, (t) => EVENTS.familia_breakout.options[0].effect(t, pe.ctx));
  for (const t of hunts) {
    const me = t.people[t.playerId];
    if (t.flags.familia === 20 - k) expect(me.dignitas).toBe(d0 + 2);
    else { expect(t.flags.familia).toBe(20 - e); expect(me.dignitas).toBe(Math.max(0, d0 - 3)); expect(me.health).toBe(Math.max(0, h0 - 10)); }
  }
  expect(new Set(hunts.map((t) => t.flags.familia)).size).toBe(2);
  // the magistrates: dignitas −3, and half the time a trial for violence
  const mags = trials(s, 40, (t) => EVENTS.familia_breakout.options[2].effect(t, pe.ctx));
  for (const t of mags) { expect(t.flags.familia).toBe(20 - e); expect(t.people[t.playerId].dignitas).toBe(Math.max(0, d0 - 3)); }
  expect(mags.some((t) => t.player.trial?.charge === 'vis')).toBe(true);
  expect(mags.some((t) => !t.player.trial)).toBe(true);
});

it('a friend\'s candidacy: after 63 BC the lex Tullia, and a dead man\'s will to get round it', () => {
  const s = game('catiline');
  s.year = -60;
  troupe(s);
  const f = Object.values(s.people).find((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  f.opinion = 90; f.birthYear = s.year - 45;
  const pe = drive(s, 'familia_lend', { keep: (t) => troupe(t), ok: (c) => c.kind === 'friend' })!;
  expect(pe).toBeTruthy();
  troupe(s);
  const fr = s.people[String(pe.ctx.pid)];
  fr.opinion = 40;
  expect(EVENTS.familia_lend.text(s, pe.ctx)).toMatch(/Cicero's law of 63 BC/);
  // the will: within the law, he owes you
  const will = structuredClone(s);
  EVENTS.familia_lend.options[2].effect(will, pe.ctx);
  expect(will.people[fr.id].opinion).toBe(45);
  expect(bondsWith(will, fr.id, 'beneficium').length).toBe(1);
  expect(will.flags.familiaCond).toBe(60);
  // openly: more thanks, and 35% your name is read out in court
  expect(EVENTS.familia_lend.options[3].hint!(s, pe.ctx)).toContain('35% his rivals prosecute him under the lex Tullia');
  const open = trials(s, 30, (t) => { t.people[t.playerId].dignitas = 50; EVENTS.familia_lend.options[3].effect(t, pe.ctx); });
  for (const t of open) { expect(t.people[fr.id].opinion).toBe(50); expect([46, 50]).toContain(t.people[t.playerId].dignitas); }
  expect(new Set(open.map((t) => t.people[t.playerId].dignitas)).size).toBe(2);
  // refuse
  const no = structuredClone(s); const opt0 = no.player.standing.optimates;
  EVENTS.familia_lend.options[4].effect(no, pe.ctx);
  expect(no.people[fr.id].opinion).toBe(35);
  expect(no.player.standing.optimates).toBeGreaterThan(opt0);
  // before Cicero's law there is no law to get round, and lending carries no risk
  s.year = -80;
  expect(EVENTS.familia_lend.options[2].blocked!(s, pe.ctx)).toBeTruthy();
  expect(EVENTS.familia_lend.options[2].hidden!(s, pe.ctx)).toBe(true);
  expect(EVENTS.familia_lend.options[3].hint!(s, pe.ctx)).not.toContain('lex Tullia');
  expect(EVENTS.familia_lend.options[3].labelFn!(s, pe.ctx)).toBe('Lend them for his games.');
});

it('65 BC: Caesar, aedile, hires gladiators from every school in Italy, once', () => {
  const s = game('social');
  s.year = -65;
  troupe(s);
  const pe = drive(s, 'familia_lend', { keep: (t) => troupe(t), ok: (c) => c.kind === 'caesar' })!;
  expect(pe).toBeTruthy();
  troupe(s);
  expect(EVENTS.familia_lend.text(s, pe.ctx)).toMatch(/silver/);
  expect(EVENTS.familia_lend.options[2].blocked!(s, pe.ctx)).toBeTruthy(); // the friend's choices are not Caesar's
  const fee = caesarFee(s);
  const runs = trials(s, 30, (t) => { t.flags.m0 = t.player.money; EVENTS.familia_lend.options[0].effect(t, pe.ctx); });
  for (const t of runs) expect(t.player.money - t.flags.m0).toBe(fee + (20 - (t.flags.familia ?? 0)) * BLOOD_PRICE);
  expect(drive(s, 'familia_lend', { keep: (t) => troupe(t), ok: (c) => c.kind === 'caesar', n: 3000 })).toBeUndefined();
});

it('the street war: the troupe is your muscle; with no war of your own, Milo and Clodius both want to hire it', () => {
  const s = game('social');
  s.year = -56;
  troupe(s, 40, 80);
  s.sflags.gangLead = 'Sextus Fannius the Tanner'; s.flags.gang = 1; s.flags.gangFoe = 2;
  const pe = drive(s, 'familia_streets', { keep: (t) => troupe(t, 40, 80), ok: (c) => c.kind === 'war' })!;
  expect(pe).toBeTruthy();
  troupe(s, 40, 80); s.flags.gang = 1;
  expect(EVENTS.familia_streets.text(s, pe.ctx)).toMatch(/Sextus Fannius the Tanner/);
  EVENTS.familia_streets.options[0].effect(s, pe.ctx);
  expect(s.flags.gang).toBe(3);
  expect(s.flags.familia).toBe(38);
  expect(s.flags.familiaCond).toBe(70);
  delete s.sflags.gangLead;
  const hire = drive(s, 'familia_streets', { keep: (t) => troupe(t, 40, 80), ok: (c) => c.kind === 'hire' })!;
  expect(hire).toBeTruthy();
  troupe(s, 40, 80);
  expect(EVENTS.familia_streets.options[0].blocked!(s, hire.ctx)).toBeTruthy();
  const m0 = s.player.money, opt0 = s.player.standing.optimates, fee = streetFee(s);
  expect(fee).toBe(40 * 250);
  EVENTS.familia_streets.options[1].effect(s, hire.ctx);
  expect(s.player.money).toBe(m0 + fee);
  expect(s.player.standing.optimates).toBeGreaterThan(opt0);
  expect(s.flags.familia).toBe(38);
  // after Clodius is dead there is no one to hire them, and no war means no scene
  s.year = -50;
  expect(drive(s, 'familia_streets', { keep: (t) => troupe(t, 40, 80), n: 3000 })).toBeUndefined();
});

it('the troupe can always be sold, at a price that follows its condition, even from exile', () => {
  const s = game();
  troupe(s, 20, 50);
  const a = ACTIONS.find((x) => x.id === 'sell_familia')!;
  expect(a.visible!(s)).toBe(true);
  expect(a.blocked).toBeUndefined();
  expect(saleValue(s)).toBe(Math.round(20 * MAN_VALUE * 0.5));
  expect(a.gain!(s)).toContain('9,000');
  expect(a.gain!(s)).toMatch(/Kept, about \d+% a year they break out/);
  s.people[s.playerId].exiled = true;
  s.player.actionsLeft = 3;
  const m0 = s.player.money;
  performAction(s, 'sell_familia');
  expect(s.player.money).toBe(m0 + 9_000);
  expect(s.flags.familia).toBeUndefined();
  expect(s.sflags.familiaStar).toBeUndefined();
  expect(a.visible!(s)).toBe(false);
  // a fitter troupe fetches more
  troupe(s, 20, 90);
  expect(saleValue(s)).toBe(16_200);
});

it('nothing stirs for a ward, an exile, a man abroad, a boy, or once the games are dying (AD 390) and gone (404)', () => {
  const tweaks: [string, (s: GameState) => void][] = [
    ['ward', (s) => { s.sflags.ward = s.playerId; }],
    ['exile', (s) => { s.people[s.playerId].exiled = true; }],
    ['abroad', (s) => { s.player.inRome = false; }],
    ['a boy of 16', (s) => { s.people[s.playerId].birthYear = s.year - 16; }],
    ['AD 390', (s) => { s.year = 390; }],
    ['AD 405', (s) => { s.year = 405; }],
  ];
  for (const [why, tweak] of tweaks) {
    for (const owner of [true, false]) {
      const s = game();
      if (owner) { troupe(s, 20, 0); s.flags.familiaWins = RUDIS_WINS; }
      tweak(s);
      const before = JSON.stringify([s.flags, s.sflags, s.player.money, s.log.length]);
      for (let k = 0; k < 3000; k++) { s.stats.monthsPlayed += 1; familiaMonthly(s); }
      expect(s.pending, `${why}${owner ? ' (owner)' : ''}`).toEqual([]);
      expect(JSON.stringify([s.flags, s.sflags, s.player.money, s.log.length]), why).toBe(before);
    }
  }
});

it('a man who owns the gladiator school gets its star and its politics, not a second income, breakout or loss of face', () => {
  const s = game('trajan');
  const pc = s.people[s.playerId]; pc.senator = true; pc.dignitas = 100;
  s.player.properties.push({ id: 'prLudus', type: 'ludus', name: '', condition: 80, boughtYear: s.year });
  expect(men(s)).toBe(60);
  const seen = new Set<string>();
  for (let k = 0; k < 6000; k++) { s.pending = []; s.stats.monthsPlayed += 1; familiaMonthly(s); for (const p of s.pending) seen.add(p.eventId); }
  expect([...seen]).toEqual(['familia_rudis']);
  expect(s.sflags.familiaStar).toBeTruthy();
  expect(pc.dignitas).toBe(100); // commerce.ts docks the school yearly; this module never does
  // keeping the star, or losing a man, moves the school's own condition (its income follows it)
  const pr = s.player.properties[s.player.properties.length - 1];
  pr.condition = 50; s.sflags.familiaStar = 'Priscus'; s.sflags.familiaArm = 'murmillo'; s.flags.familiaWins = RUDIS_WINS;
  expect(condition(s)).toBe(50);
  const keep = structuredClone(s);
  EVENTS.familia_rudis.options[1].effect(keep, { where: 'Nola' });
  expect(keep.player.properties.find((p) => p.type === 'ludus')!.condition).toBe(55);
  expect(EVENTS.familia_rudis.options[0].hint!(s, {})).toContain(`school condition −${SCHOOL_LOSS}`);
  EVENTS.familia_rudis.options[0].effect(s, { where: 'Nola' });
  expect(pr.condition).toBe(50 - SCHOOL_LOSS);
  expect(s.sflags.familiaFreed).toBe('Priscus');
  // the sale action is for a bought troupe; the school is sold from the Estates panel
  expect(ACTIONS.find((x) => x.id === 'sell_familia')!.visible!(s)).toBe(false);
});

it('the troupe\'s scenes keep the house rules: a hint with numbers on every choice, no dice when drawn, hidden choices blockable, one choice always open', () => {
  const DICE = /(?:^|[^\w.])(?:fx\.)?(pick|rand|chance|randInt|shuffle|weightedPick|gauss|roll)\(s\b/;
  const TOUCHES = /\.(money|dignitas|popularity|influence|stress|health|clients|standing)\(/;
  const scenes: [string, Ctx][] = [
    ['familia_offer', { lanista: 'Marcus Ampliatus of Capua', star: 'Pacius', arm: 'Samnite' }], ['familia_hire', { fam: '', town: 'Nola' }],
    ['familia_lend', { kind: 'caesar' }], ['familia_lend', { kind: 'friend', pid: '' }], ['familia_rudis', { where: 'Capua' }],
    ['familia_breakout', {}], ['familia_streets', { kind: 'war' }], ['familia_streets', { kind: 'hire' }],
  ];
  for (const [id, ctx] of scenes) {
    const ev = EVENTS[id];
    expect(ev, id).toBeTruthy();
    for (const fn of [ev.title, ev.text]) expect(DICE.test(String(fn)), id).toBe(false);
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 1, scenario: 'social' });
    for (const o of ev.options) {
      const where = `${id}: ${o.label}`;
      expect(o.hint, where).toBeTruthy();
      for (const fn of [o.hint, o.labelFn, o.blocked, o.hidden]) if (fn) expect(DICE.test(String(fn)), where).toBe(false);
      if (o.hidden) expect(o.blocked, where).toBeTruthy();
      if (TOUCHES.test(String(o.effect))) expect(String(o.hint!(s, {})), where).toMatch(/\d/);
    }
    const poor = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 1, scenario: 'social' });
    poor.player.money = 0; troupe(poor); poor.year = -60;
    expect(ev.options.some((o) => !o.blocked?.(poor, ctx)), `${id} ${JSON.stringify(ctx)}`).toBe(true);
  }
});
