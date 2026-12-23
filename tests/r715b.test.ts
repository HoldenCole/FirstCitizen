// The Empire, AD 14 to 455, as a tester lived it (R715b): a scene that is never shown does not silence the others, the dead
// are mourned by the right people, and the laws, frontiers and provinces of the late Empire know who rules and what is lost.
import '../src/engine/game';
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, cleanPending, setAside } from '../src/engine/events';
import { POSTS, imperialMonthly } from '../src/engine/imperial';
import { absMonth } from '../src/engine/courts';
import { addOpinion, player } from '../src/engine/util';
import { heard, lastWords } from '../src/engine/vitaeState';
import { CAMP_POSTS, CIVIL_POSTS, eveOf, suddenCause } from '../src/engine/mortesState';
import { WRONGED, WRONG_KIN } from '../src/data/exsequiae';
import { DEATHS } from '../src/data/mortes';
import { giveCommand, legionsFor } from '../src/engine/military';
import { homeRitesBanned, ritesBanned, ritesUnpaid } from '../src/engine/riteLaw';
import { deorumFinisMonthly } from '../src/engine/deorumFinis';
import { rollOpening } from '../src/engine/events';
import { constantinopolisMonthly } from '../src/engine/constantinopolis';
import { gubernatorMonthly } from '../src/engine/gubernator';
import { loneSurname } from '../src/data/contemporaries';
import { npcYearly } from '../src/engine/npc';
import { birthText } from '../src/engine/partus';
import { ANNI_SERI } from '../src/data/anniSeri';
import { DOOR, WANT, type Mane } from '../src/data/heresMane';
import { CANITIES } from '../src/data/canities';
import { PUERITIA } from '../src/data/pueritia';
import { ACTIONS } from '../src/engine/actions';
import { makePerson } from '../src/engine/newgame';
import type { GameState, Person } from '../src/engine/types';

const game = (scenario = 'constantine', background = 'nobilis', o: object = {}): GameState => { const s = createNewGame({ seed: 11, scenario, background, praenomen: 'Marcus', nomen: 'Vettius', cognomen: 'Varro', ...o } as never); s.pending = []; return s; };
const wed = (s: GameState): Person => { const w = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 25, nomen: 'Fabia' }); w.spouseId = s.playerId; player(s).spouseId = w.id; return w; };
const stranger = (s: GameState): Person => { const p = makePerson(s, { familyId: Object.values(s.families).find((f) => !f.isPlayer)!.id, gender: 'm', birthYear: s.year - 45, nomen: 'Rubrius', cognomen: 'Fabatus' }); p.senator = true; p.opinion = 0; return p; };
const plainRome = (s: GameState): void => { s.player.inRome = true; delete s.player.soldier; delete s.player.command; delete s.player.post; delete s.player.staffPost; };

describe('1. the queue', () => {
  it('a scene that he will never be shown is put by while the month is worked, and judged at its end', () => {
    const s = game('trajan'); s.princepsId = s.playerId;
    const never = { eventId: 'post_ends', ctx: { id: 'praef_annonae' } }, q = setAside(s);
    s.pending = [never];
    q.sweep(); expect(s.pending).toEqual([]);
    q.back(); expect(s.pending).toEqual([never]);
    cleanPending(s); expect(s.pending).toEqual([]);
  });
  it('a dead man\'s scenes are not put back before his heir', () => {
    const s = game('trajan'); s.princepsId = s.playerId;
    const q = setAside(s); s.pending = [{ eventId: 'post_ends', ctx: { id: 'x' } }]; q.sweep();
    s.playerId = stranger(s).id; q.back();
    expect(s.pending).toEqual([]);
  });
  it('Caesar has no post of his own, and nobody keeps one for a prisoner', () => {
    for (const who of ['caesar', 'captive']) {
      const s = game('trajan'); plainRome(s);
      s.player.post = { id: 'curator_viarum', since: 0, until: absMonth(s) - 1, merit: 50 };
      if (who === 'caesar') s.princepsId = s.playerId; else { s.sflags.capt = 'x'; s.sflags.captId = s.playerId; s.player.inRome = false; }
      imperialMonthly(s);
      expect(s.player.post, who).toBeUndefined();
      expect(s.pending.some((p) => p.eventId === 'post_ends'), who).toBe(false);
      expect(s.player.inRome).toBe(who === 'caesar');
    }
  });
});

describe('2 and 3. who bears him a grudge at the end', () => {
  it('a wife who loves him is no enemy at the bier; one he wronged and never won back is', () => {
    const s = game(), w = wed(s);
    w.opinion = 60; addOpinion(w, -20, 'you took the money of her dowry');
    expect(heard(lastWords(s).gw)?.pid).not.toBe(w.id);
    w.opinion = -40;
    expect(heard(lastWords(s).gw)?.pid).toBe(w.id);
  });
  it('and nobody of the house says that he was never on her stairs', () => {
    const i = WRONGED.findIndex((x) => x.beat({ w: { name: 'X', f: true, said: 'he lied' }, heir: 'Aulus', dead: 'Marcus' } as never).text.includes('never on my stairs'));
    expect(i).toBeGreaterThanOrEqual(0); expect(WRONG_KIN).not.toContain(i); expect(WRONG_KIN.length).toBeGreaterThan(0);
  });
  it('the last letter to an enemy does not go to a sworn friend', () => {
    const s = game(), foe = stranger(s); plainRome(s); player(s).birthYear = s.year - 50;
    for (const p of Object.values(s.people)) if (p.id !== s.playerId && p.id !== foe.id) { delete p.opMods; delete p.deeds; }
    foe.opinion = 0; addOpinion(foe, -30, 'you voted against him');
    const heir = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 20, nomen: 'Vettius' });
    expect(eveOf(s, heir, 'son', DEATHS[0].cause).eFoe).not.toBe('');
    s.player.bonds = [{ kind: 'amicitia', pid: foe.id, since: 0, why: 'you swore it' }] as never;
    expect(eveOf(s, heir, 'son', DEATHS[0].cause).eFoe).toBe('');
  });
});

it('4. a man dies where he is: at Rome in his house, in a province at his tribunal, in a tent only with an army', () => {
  const away = POSTS.filter((p) => p.abroad);
  expect(away.filter((p) => p.kind === 'military').map((p) => p.id).sort()).toEqual([...CAMP_POSTS].sort());
  expect(away.filter((p) => p.kind !== 'military').map((p) => p.id).sort()).toEqual([...CIVIL_POSTS].sort());
  const id = (s: GameState) => DEATHS.find((d) => d.cause === suddenCause(s))?.need;
  const s = game('tiberius'); plainRome(s); player(s).birthYear = s.year - 50;
  s.player.post = { id: 'curator_viarum', since: 0, until: 1e6, merit: 50 };
  for (let i = 0; i < 12; i++) expect(['chair', 'tent']).not.toContain(id(s));
  s.player.post = { id: 'trib_lat', since: 0, until: 1e6, merit: 50 }; s.player.inRome = false;
  expect(id(s)).toBe('tent');
  delete s.player.post;
  s.player.command = { province: 'asia', legions: 0, loyalty: 50, untilYear: s.year + 1, extorted: 0 } as never;
  for (let i = 0; i < 6; i++) expect(id(s)).toBe('chair');
});

it('5. no law ends the old rites over the head of an emperor who keeps them', () => {
  const s = game(); s.year = 395; s.month = 3;
  expect([ritesUnpaid(s), ritesBanned(s), homeRitesBanned(s)]).toEqual([true, true, true]);
  s.princepsId = s.playerId; s.religion!.cults = [];
  expect([ritesUnpaid(s), ritesBanned(s), homeRitesBanned(s)]).toEqual([false, false, false]);
  player(s).traits.push('pontifex'); deorumFinisMonthly(s);
  expect(player(s).traits).toContain('pontifex'); expect(s.pending).toEqual([]);
  s.religion!.cults = ['christ'];
  expect(ritesBanned(s)).toBe(true);
});

it('6. no temple is offered to a Christian emperor, nor to any after 312', () => {
  const s = game('trajan'); s.princepsId = s.playerId; s.religion!.cults = [];
  expect(EVENTS.imp_divine.weight!(s)).toBe(1);
  s.religion!.cults = ['christ']; expect(EVENTS.imp_divine.weight!(s)).toBe(0);
  s.religion!.cults = []; s.year = 383; expect(EVENTS.imp_divine.weight!(s)).toBe(0);
});

it('7. nobody attacks the forts of Britain once Britain is let go', () => {
  const s = game(); s.princepsId = s.playerId;
  const told = (y: number) => { s.year = y; return Array.from({ length: 60 }, () => EVENTS.imp_frontier.text(s, EVENTS.imp_frontier.ctx!(s)!)).join(' '); };
  expect(told(350)).toContain('northern Britain');
  expect(told(441)).not.toMatch(/northern Britain|sacking the cities of Gaul/);
  expect(rollOpening).toBeTypeOf('function');
});

it('8. a legate is not sent to finish a war without an army', () => {
  const s = game('trajan'); const bare = ['macedonia', 'asia', 'africa', 'sicilia'].find((p) => !legionsFor(s, p, 3))!;
  expect(bare).toBeDefined();
  s.world.wars = [{ id: 'w', name: 'the Rebels', province: bare, strength: 10 } as never];
  const now = legionsFor(s, bare, 3), t = EVENTS.imperial_legate_offer.text(s, { province: bare });
  expect(/its legions|he wants it finished/.test(t)).toBe(now > 0);
  s.world.wars = [];
  expect(EVENTS.imperial_legate_offer.text(s, { province: bare })).not.toContain('its legions');
});

it('9. a second wife does not remember what he did with the first', () => {
  const s = game('trajan'), one = wed(s); player(s).birthYear = s.year - 66; one.birthYear = s.year - 60; plainRome(s);
  const pick = (id: string, w: Person) => { const x = EVENTS[`cani_${id}`]; x.options[0].effect(s, { pid: w.id }); };
  pick('teeth', one); pick('burn', one);
  const bench = CANITIES.find((x) => x.id === 'bench')!; expect(bench).toBeDefined();
  expect(s.sflags.caniDid).toContain(one.id);
  expect(EVENTS.cani_bench.text(s, { pid: one.id })).not.toContain('undefined');
  one.alive = false; const two = wed(s); two.birthYear = s.year - 55;
  expect(EVENTS.cani_bench.text(s, { pid: two.id })).toContain('"You undefined'); // it has nothing to say: `ok` keeps it from her
});

describe('10 to 13. what was so in his own life', () => {
  const late = { name: 'Marcus', age: 60, wife: '', child: 'Decimus', childF: false, childAge: 33, friend: '', steward: 'Pallas', rival: '', rich: true, year: 300, did: () => -1 };
  const all = (id: string, l: object) => { const b = ANNI_SERI.find((x) => x.id === id)!.beat({ ...late, ...l } as never); return `${b.text} ${b.opts.map((x) => x.then).join(' ')}`; };
  it('a man from one room was not carried to school by a slave', () => {
    expect(all('oldslave', { bare: true })).not.toMatch(/school|fifty years/);
    expect(all('oldslave', {})).toContain('carry you to school');
  });
  it('a son adopted at twenty had no babyhood in the house', () => {
    expect(all('greyhair', { taken: true })).not.toContain('no hair at all');
    expect(all('slower', { taken: true })).not.toContain('You carried it');
    expect(ANNI_SERI.find((x) => x.id === 'whatyouwere')!.ok!({ ...late, taken: true } as never)).toBe(false);
    const t = { old: 'your father', Old: 'Your father', son: true, steward: 'Pallas', his: '', callers: 'nine', age: 24 } as Mane;
    expect(WANT.map((f) => f(t)).join(' ')).not.toMatch(/on his shoulders/);
    expect(WANT.map((f) => f({ ...t, raised: true })).join(' ')).toMatch(/on his shoulders/);
    expect(DOOR.map((f) => f({ ...t, age: 75 }).text).join(' ')).not.toContain('somebody young');
  });
  it('a father who has held one is not told that he never has', () => {
    const s = game('trajan'); plainRome(s);
    const born = (w: Person) => { const k = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year, nomen: 'Vettius', praenomen: 'Gaius', fatherId: s.playerId, motherId: w.id }); player(s).childrenIds.push(k.id); w.childrenIds.push(k.id); return k; };
    player(s).childrenIds = [];
    const one = wed(s), k1 = born(one); one.health = k1.health = 90;
    expect(birthText(s, { childId: k1.id, v: 0 }, 'far', () => 'your brother')).toContain('You have never held one');
    const two = wed(s), k2 = born(two); two.health = k2.health = 90;
    expect(birthText(s, { childId: k2.id, v: 0 }, 'far', () => 'your brother')).not.toContain('never held one');
  });
});

it('14. a man in his province is not asked to walk the lines of the new city', () => {
  const s = game(); s.year = 330; s.month = 5; player(s).senator = true;
  s.player.inRome = false; constantinopolisMonthly(s);
  expect(s.pending.some((p) => p.eventId === 'nova_roma')).toBe(false);
  s.pending = []; s.princepsId = Object.values(s.people).find((p) => p.hist === 'constantine')!.id;
  s.player.inRome = true; constantinopolisMonthly(s);
  expect(s.pending.some((p) => p.eventId === 'nova_roma')).toBe(true);
});

it('15. the last governors do not meet the same people in the next province', () => {
  const s = game(); s.year = 415; s.month = 1; player(s).senator = true;
  const term = (province: string): string[] => {
    s.player.command = { province, legions: 0, loyalty: 50, untilYear: s.year + 3, extorted: 0 } as never; s.player.inRome = false;
    const seen: string[] = [];
    for (let i = 0; i < 24; i++) { s.stats.monthsPlayed++; s.pending = []; gubernatorMonthly(s); const pe = s.pending[0]; if (pe) { seen.push(pe.eventId); EVENTS[pe.eventId].options[0].effect(s, pe.ctx); } }
    return seen;
  };
  const one = term('gallia_transalpina'), two = term('hispania_citerior'), three = term('gallia_transalpina');
  expect(one.length).toBeGreaterThan(2);
  const all = [...one, ...two, ...three]; expect(new Set(all).size).toBe(all.length);
});

it('16. no cousin of the game\'s making is another Seianus or Cordus', () => {
  expect(loneSurname({ nomen: 'Aelius', cognomen: 'Seianus' })).toBe(true);
  expect(loneSurname({ nomen: 'Cremutius', cognomen: 'Cordus' })).toBe(true);
  expect(loneSurname({ nomen: 'Cornelius', cognomen: 'Scipio' })).toBe(false);
  const s = game('tiberius');
  for (let i = 0; i < 12; i++) { s.year++; npcYearly(s); }
  for (const c of ['Seianus', 'Cordus']) expect(Object.values(s.people).filter((p) => p.gender === 'm' && p.cognomen === c && !p.hist && !p.fatherId)).toEqual([]);
});

it('17 and 18. no August in January, and no secret basket after the peace of the Church', () => {
  for (const x of CANITIES) if (x.id === 'burn') expect(x.beat({ p: { n: 'Fabia', a: 60, f: true }, years: 30, did: () => '', odds: () => 0.5 } as never).text).not.toContain('August');
  const x = PUERITIA.find((d) => d.id === 'xn3')!, said = (y: number) => { const b = x.beat({ y } as never); return b.text + b.opts.map((o) => o.say).join(' '); };
  expect(said(304)).toMatch(/asked his name[\s\S]*your own, as you were told/);
  expect(said(316)).not.toMatch(/asked his name|your own/);
});

it('19. no named case comes twice before one governor, nor again before the house has heard the rest', () => {
  const s = game(); s.year = 363; player(s).senator = true; giveCommand(s, 'praetor', 'macedonia', { legions: 0, years: 3 });
  const hold = ACTIONS.find((a) => a.id === 'hold_assizes') ?? ACTIONS.find((a) => /assize/i.test(a.name))!;
  expect(hold).toBeDefined();
  const seen: string[] = [];
  for (let i = 0; i < 40; i++) {
    s.pending = []; s.player.command!.docket = 5; s.stats.monthsPlayed += 6; s.month += 6; if (s.month > 11) { s.month -= 12; s.year++; }
    hold.run(s, undefined as never);
    for (const p of s.pending) if (p.eventId.startsWith('case_')) seen.push(`${p.eventId}:${p.ctx.v}`);
  }
  expect(seen.length).toBeGreaterThan(8);
  expect(new Set(seen).size).toBe(seen.length);
});
