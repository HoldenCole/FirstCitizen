import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { killPerson, marry } from '../src/engine/family';
import { absMonth } from '../src/engine/courts';
import { claimOf } from '../src/engine/dos';
import { bonded } from '../src/engine/bonds';
import { liberi } from '../src/engine/iusLiberorum';
import { rel } from '../src/engine/religionState';
import { fmtMoney, gentes, shortName } from '../src/engine/util';
import { femaleName } from '../src/data/names';
import type { GameState, Person } from '../src/engine/types';
import {
  BARREN_YEARS, CHURCH_MERIT, DIVORCE_DIGNITAS, GIVE_FRIEND, REFUSE_DIGNITAS, REFUSE_HER, TAKE_HER,
  adoptable, dosSum, fortune, marciaFriend, papiaText, sterilitasMonthly,
} from '../src/engine/sterilitas';

const IDS = ['sterilitas_offer', 'sterilitas_adopt', 'sterilitas_marcia'];

/** A head of house married six years to a woman of a great house (named for it, so a divorce sends her home), no child. */
function married(o: { seed?: number; scenario?: string; year?: number; age?: number } = {}): { s: GameState; pc: Person; w: Person } {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: o.seed ?? 337, scenario: o.scenario ?? 'social' });
  if (o.year !== undefined) s.year = o.year;
  s.pending = [];
  s.player.inRome = true;
  delete s.player.soldier;
  s.player.money = 1_000_000;
  s.player.stress = 30;
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - (o.age ?? 32);
  pc.birthMonth = 0;
  const fam = Object.values(s.families).find((f) => !f.isPlayer && f.headId && s.people[f.headId]?.alive)!;
  const w = makePerson(s, { familyId: fam.id, gender: 'f', birthYear: s.year - 27, nomen: femaleName(fam.nomen) });
  marry(s, pc, w, 10_000);
  s.pending = s.pending.filter((p) => p.eventId !== 'sponsa_loquitur'); // the wedding is over (R537)
  s.flags[`wed_${w.id}`] = absMonth(s) - (BARREN_YEARS + 1) * 12;
  return { s, pc, w };
}
const houseOf = (s: GameState, w: Person) => Object.values(s.families).find((f) => !f.isPlayer && femaleName(f.nomen) === w.nomen)!;
/** Months pass until a scene of this module comes (or n months). */
function drive(s: GameState, n = 4000): string | undefined {
  for (let k = 0; k < n && !s.pending.length; k++) { sterilitasMonthly(s); s.stats.monthsPlayed++; }
  return s.pending[0]?.eventId;
}
const childOf = (s: GameState, pc: Person, w: Person) => {
  const kid = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 1, nomen: pc.nomen, fatherId: pc.id, motherId: w.id });
  pc.childrenIds.push(kid.id);
  return kid;
};

it('years of a barren marriage bring her offer; refusing it keeps her, and a man too young to adopt is told when he may', () => {
  const { s, pc, w } = married();
  expect(liberi(s)).toBe(0);
  expect(drive(s)).toBe('sterilitas_offer');
  const c = s.pending.shift()!.ctx;
  expect(c.wid).toBe(w.id);
  const ev = EVENTS.sterilitas_offer;
  expect(ev.valid!(s, c)).toBe(true);
  const text = ev.text(s, c);
  expect(text).toContain(`${BARREN_YEARS + 1} years married`);
  expect(text).toContain('Carvilius');
  expect(text).not.toContain('lex Papia');
  expect(ev.options[0].blocked).toBeUndefined();
  const op = w.opinion, dg = pc.dignitas, st = s.player.stress;
  const out = ev.options[0].effect(s, c);
  expect(w.opinion).toBe(Math.min(100, op + REFUSE_HER));
  expect(pc.dignitas).toBe(dg + REFUSE_DIGNITAS);
  expect(s.player.stress).toBeGreaterThan(st);
  expect(pc.spouseId).toBe(w.id);
  expect(out).toContain('Decisions tab');
  expect(s.pending.length).toBe(0);
  // once for each wife, however long they stay married
  s.stats.monthsPlayed += 120;
  expect(drive(s, 3000)).toBeUndefined();
});

it('a husband of forty who keeps her is offered a son by adoption, and the adoption ends the premise', () => {
  const { s, pc } = married({ seed: 338, age: 40 });
  for (const f of Object.values(s.families)) if (!f.isPlayer) f.relation = 60;
  expect(adoptable(s).length).toBeGreaterThan(0);
  expect(drive(s)).toBe('sterilitas_offer');
  const c = s.pending.shift()!.ctx;
  expect(EVENTS.sterilitas_offer.options[0].hint!(s, c)).toMatch(/adopt one of \d young m[ae]n/);
  EVENTS.sterilitas_offer.options[0].effect(s, c);
  expect(s.pending[0]?.eventId).toBe('sterilitas_adopt');
  const a = s.pending.shift()!.ctx;
  const ev = EVENTS.sterilitas_adopt;
  ev.options.slice(0, 3).forEach((o, i) => {
    const filled = !!a[`c${i + 1}`];
    expect(o.hidden!(s, a)).toBe(!filled);
    expect(o.blocked!(s, a) === null).toBe(filled);
  });
  const son = s.people[String(a.c1)];
  expect(ev.options[0].labelFn!(s, a)).toContain(shortName(son));
  ev.options[0].effect(s, a);
  expect(son.familyId).toBe(s.playerFamilyId);
  expect(pc.childrenIds).toContain(son.id);
  expect(s.player.heirId).toBe(son.id);
  expect(liberi(s)).toBe(1);
  expect(s.player.decisions?.adopt_heir).toBe(absMonth(s));
  // with a son in the house, neither scene still holds
  expect(EVENTS.sterilitas_offer.valid!(s, c)).toBe(false);
  expect(ev.valid!(s, a)).toBe(false);
  // and 'Not yet' is always open
  expect(ev.options[3].blocked).toBeUndefined();
});

it('divorce for the getting of children: her dowry is claimed back, her house is offended, faith is broken, Rome blames him', () => {
  const { s, pc, w } = married({ seed: 339 });
  const fam = houseOf(s, w);
  const head = fam.headId!;
  expect(bonded(s, head)).toBe(true);
  expect(drive(s)).toBe('sterilitas_offer');
  const c = s.pending.shift()!.ctx;
  const ev = EVENTS.sterilitas_offer;
  const sum = dosSum(s, w);
  const hint = ev.options[1].hint!(s, c);
  expect(hint).toContain(`${fmtMoney(sum)} denarii`);
  expect(hint).toContain(`the ${gentes(fam.nomen)} −35`);
  expect(hint).toContain('pietas −6, and 35% that Fides sends a sign');
  expect(hint).toContain(`dignitas −${-DIVORCE_DIGNITAS}`);
  expect(ev.options[1].blocked!(s, c)).toBeNull();
  const rel0 = fam.relation, dg = pc.dignitas, money = s.player.money;
  const out = ev.options[1].effect(s, c);
  expect(out).toContain('dissolved');
  expect(pc.spouseId).toBeUndefined();
  expect(w.spouseId).toBeUndefined();
  expect(w.familyId).toBe(fam.id);
  expect(claimOf(s)?.wid).toBe(w.id);
  expect(claimOf(s)?.sum).toBe(sum);
  expect(s.player.money).toBe(money); // the claim comes later, through engine/dos.ts
  // her house: −35 for the divorce, −15 for the faith broken with its head; dignitas −2 for Carvilius' blame, −4 for the faith
  expect(fam.relation).toBe(Math.max(-100, Math.max(-100, rel0 - 35) - 15));
  expect(pc.dignitas).toBe(Math.max(0, dg + DIVORCE_DIGNITAS - 4));
  expect(bonded(s, head)).toBe(false);
  expect(ev.valid!(s, c)).toBe(false); // she is no longer his wife
});

it('before Carvilius no Roman has put away a blameless wife: the divorce is blocked, the other choices stay open', () => {
  const { s } = married({ seed: 344, year: -240 });
  expect(drive(s)).toBe('sterilitas_offer');
  const c = s.pending.shift()!.ctx;
  const ev = EVENTS.sterilitas_offer;
  expect(ev.text(s, c)).toContain('five hundred years');
  expect(ev.options[1].blocked!(s, c)).not.toBeNull();
  expect(ev.options[0].blocked).toBeUndefined();
});

it('after Constantine it is a divorce by consent; a Christian after 380 hears the bishop and loses standing', () => {
  const { s, pc } = married({ seed: 340, scenario: 'constantine', year: 385 });
  rel(s).cults.push('christ');
  s.flags.churchMerit = 50;
  expect(drive(s)).toBe('sterilitas_offer');
  const c = s.pending.shift()!.ctx;
  const ev = EVENTS.sterilitas_offer;
  const text = ev.text(s, c);
  expect(text).toContain('Constantine');
  expect(text).toContain('what God has joined');
  expect(text).toContain('martyr');
  expect(text).not.toContain('Juno');
  expect(ev.options[1].labelFn!(s, c)).toContain('divorce by consent');
  expect(ev.options[1].hint!(s, c)).toContain(`standing in the Church −${-CHURCH_MERIT}`);
  // no friend asks for a wife in the Christian Empire
  expect(c.fid).toBe('');
  expect(ev.options[2].hidden!(s, c)).toBe(true);
  expect(ev.options[2].blocked!(s, c)).not.toBeNull();
  const out = ev.options[1].effect(s, c);
  expect(out).toContain('divorce by consent');
  expect(s.flags.churchMerit).toBe(50 + CHURCH_MERIT);
  expect(pc.spouseId).toBeUndefined();
});

it('under the lex Papia the childless husband is told what the law costs him, and what a divorce would add', () => {
  const { s } = married({ seed: 341, scenario: 'nero' });
  expect(s.year).toBeGreaterThanOrEqual(9);
  expect(papiaText(s)).toContain('only half of any legacy');
  expect(papiaText(s)).toContain('(−1)');
  expect(drive(s)).toBe('sterilitas_offer');
  const c = s.pending.shift()!.ctx;
  expect(EVENTS.sterilitas_offer.text(s, c)).toContain('lex Papia Poppaea');
  const hint = EVENTS.sterilitas_offer.options[1].hint!(s, c);
  expect(hint).toContain('nothing of any legacy from outside your kin (now half)');
  expect(hint).toContain('−2 against you in every election (now −1)');
  s.year = 330; // repealed by Constantine in 320
  expect(papiaText(s)).toBe('');
});

it('in the late Republic an old friend asks for her: she goes to his house, he is bound to you, and she comes back his rich widow', () => {
  const { s, pc, w } = married({ seed: 342 });
  const home = houseOf(s, w);
  const other = Object.values(s.families).find((f) => !f.isPlayer && f.id !== home.id && f.wealth > 100_000)!;
  const old = makePerson(s, { familyId: other.id, gender: 'm', birthYear: s.year - 58, nomen: other.nomen, opinion: 100 });
  old.senator = pc.senator;
  expect(marciaFriend(s, w)).toBeDefined();
  expect(drive(s)).toBe('sterilitas_offer');
  const c = s.pending.shift()!.ctx;
  const f = s.people[String(c.fid)];
  expect(f).toBeDefined();
  const ev = EVENTS.sterilitas_offer;
  expect(ev.text(s, c)).toContain(`give him ${shortName(w)}`);
  expect(ev.options[2].hidden!(s, c)).toBe(false);
  expect(ev.options[2].blocked!(s, c)).toBeNull();
  expect(ev.options[2].labelFn!(s, c)).toContain(shortName(f));
  // her father must consent, as Philippus did
  const dad = makePerson(s, { familyId: home.id, gender: 'm', birthYear: s.year - 55, nomen: home.nomen, opinion: -10 });
  w.fatherId = dad.id;
  expect(ev.options[2].blocked!(s, c)).toContain('will not consent');
  dad.opinion = 10;
  expect(ev.options[2].blocked!(s, c)).toBeNull();
  expect(ev.options[2].labelFn!(s, c)).toContain(`her father ${shortName(dad)}'s consent`);
  const money = s.player.money, sum = dosSum(s, w), op = f.opinion, rel0 = home.relation;
  ev.options[2].effect(s, c);
  expect(w.spouseId).toBe(f.id);
  expect(f.spouseId).toBe(w.id);
  expect(pc.spouseId).toBeUndefined();
  expect(w.familyId).toBe(f.familyId);
  expect(s.player.money).toBe(money - sum);
  expect(f.opinion).toBe(Math.min(100, op + GIVE_FRIEND));
  expect(bonded(s, f.id, 'amicitia')).toBe(true);
  // her own house takes no offence, and no faith is broken with its head
  expect(home.relation).toBe(rel0);
  expect(bonded(s, home.headId!)).toBe(true);
  // he dies: she comes back a rich widow
  const legacy = fortune(s, f);
  expect(legacy).toBeGreaterThan(0);
  killPerson(s, f);
  s.pending = [];
  expect(drive(s, 3)).toBe('sterilitas_marcia');
  const m = s.pending.shift()!.ctx;
  expect(m.sum).toBe(legacy);
  const back = EVENTS.sterilitas_marcia;
  expect(back.valid!(s, m)).toBe(true);
  expect(back.options[0].blocked!(s, m)).toBeNull();
  const money2 = s.player.money, wop = w.opinion;
  back.options[0].effect(s, m);
  expect(pc.spouseId).toBe(w.id);
  expect(w.spouseId).toBe(pc.id);
  expect(w.familyId).toBe(s.playerFamilyId);
  expect(s.player.money).toBe(money2 + legacy);
  expect(w.opinion).toBe(Math.min(100, wop + TAKE_HER));
  expect(back.valid!(s, m)).toBe(false); // married again: the scene has nothing left to offer
  expect(s.sflags.marciaWife).toBeUndefined();
});

it('the widow is forgotten if she marries another, or the head who gave her is dead', () => {
  const { s, pc, w } = married({ seed: 345 });
  const home = houseOf(s, w);
  const other = Object.values(s.families).find((f) => !f.isPlayer && f.id !== home.id)!;
  const f = makePerson(s, { familyId: other.id, gender: 'm', birthYear: s.year - 60, nomen: other.nomen });
  // as the gift leaves it
  pc.spouseId = undefined; w.spouseId = f.id; f.spouseId = w.id; w.familyId = f.familyId;
  s.sflags.marciaWife = w.id; s.sflags.marciaFriend = f.id; s.sflags.marciaBy = 'someone else';
  killPerson(s, f);
  s.pending = [];
  expect(drive(s, 5)).toBeUndefined();
  expect(s.sflags.marciaWife).toBeUndefined();
});

it('no scene for a ward, an exile, a man away or too young, a new marriage or a father; and it lapses if she dies or a child comes', () => {
  const quiet = (setup: (s: GameState, pc: Person, w: Person) => void) => { const { s, pc, w } = married({ seed: 343 }); setup(s, pc, w); return drive(s, 2000); };
  expect(quiet(() => undefined)).toBe('sterilitas_offer');
  expect(quiet((s) => { s.sflags.ward = s.playerId; })).toBeUndefined();
  expect(quiet((_s, pc) => { pc.exiled = true; })).toBeUndefined();
  expect(quiet((s) => { s.player.inRome = false; })).toBeUndefined();
  expect(quiet((s, pc) => { pc.birthYear = s.year - 20; })).toBeUndefined();
  expect(quiet((s, _pc, w) => { s.flags[`wed_${w.id}`] = absMonth(s) - 24; })).toBeUndefined();
  expect(quiet((s, pc, w) => { childOf(s, pc, w); })).toBeUndefined();
  {
    const { s, w } = married({ seed: 343 });
    expect(drive(s)).toBe('sterilitas_offer');
    const c = s.pending[0].ctx;
    killPerson(s, w, '', true);
    expect(EVENTS.sterilitas_offer.valid!(s, c)).toBe(false);
  }
  {
    const { s, pc, w } = married({ seed: 343 });
    expect(drive(s)).toBe('sterilitas_offer');
    const c = s.pending[0].ctx;
    childOf(s, pc, w);
    expect(EVENTS.sterilitas_offer.valid!(s, c)).toBe(false);
  }
});

it('every option states its effect with numbers, hidden options can be blocked, and no text draws dice', () => {
  const DICE = /(?:^|[^\w.])(?:fx\.)?(pick|rand|chance|randInt|shuffle|weightedPick|gauss|roll)\(s\b/;
  const TOUCHES = /\.(money|dignitas|popularity|influence|stress|health|clients|standing)\(/;
  const bad: string[] = [];
  for (const id of IDS) {
    const ev = EVENTS[id];
    expect(ev?.id).toBe(id);
    const parts: [string, unknown][] = [['title', ev.title], ['text', ev.text]];
    ev.options.forEach((o, i) => {
      if (!o.hint) bad.push(`${id}[${i}]: no hint`);
      if (o.hidden && !o.blocked) bad.push(`${id}[${i}]: hidden but never blocked`);
      parts.push([`${i} hint`, o.hint], [`${i} labelFn`, o.labelFn], [`${i} blocked`, o.blocked], [`${i} hidden`, o.hidden]);
      if (!o.hint || !TOUCHES.test(String(o.effect))) return;
      let text: string | undefined;
      try { text = String(o.hint(createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 1, scenario: 'social' }), {})); } catch { text = undefined; }
      if (text !== undefined && !/\d/.test(text)) bad.push(`${id}[${i}]: hint without a number: ${text}`);
    });
    for (const [where, fn] of parts) if (typeof fn === 'function' && DICE.test(String(fn))) bad.push(`${id}: ${where} draws dice`);
  }
  expect(bad).toEqual([]);
});
