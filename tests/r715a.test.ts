// Round 715, tester A: who is where, who is alive, and what a man of the house would know. Each fault of the twenty lives
// of the Republic is put before the engine as a state, and the scene is read.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { createNewGame } from '../src/engine/newgame';
import { matchBar } from '../src/engine/family';
import { senatorsShut } from '../src/engine/galliae';
import { urgentWar } from '../src/engine/provinces';
import { HOME_SCENES, holdHomeScenes } from '../src/engine/homeScenes';
import { holders, holdersWords } from '../src/engine/elections';
import { designateBar, player } from '../src/engine/util';
import { livesAt, townShut } from '../src/engine/place';
import { triumviriMonthly } from '../src/engine/triumviri';
import { barOf } from '../src/engine/amiciExteri';
import { endMonth } from '../src/engine/turn';
import { aulaMonthly } from '../src/engine/aula';
import { loansMonthly } from '../src/engine/fortune';
import { ofAge } from '../src/engine/coniunx';
import { dutyThen } from '../src/engine/malaTempora';
import { embassyMonthly } from '../src/engine/embassy';
import { templeMonthly } from '../src/engine/templeVow';
import { CINNA } from '../src/data/malaTempora';
import { ASK, WANT, type Mane } from '../src/data/heresMane';
import { exterKey } from '../src/engine/exteri';
import { namesTaken } from '../src/engine/householdState';
import type { GameState, Person } from '../src/engine/types';

const game = (over: Record<string, unknown> = {}): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 11, scenario: 'gracchi', ...over } as Parameters<typeof createNewGame>[0]); s.pending = []; return s; };
const at = (s: GameState, year: number, month: number): GameState => { s.year = year; s.month = month; return s; };
const read = (s: GameState, id: string, ctx: Record<string, string | number> = {}): string => EVENTS[id].text(s, ctx);
const label = (s: GameState, id: string, i: number, ctx: Record<string, string | number> = {}): string => { const o = EVENTS[id].options[i]; return o.labelFn?.(s, ctx) ?? o.label; };
/** A son of the head, of an age to marry. */
function son(s: GameState, id: string): Person {
  const pc = player(s), p = { ...structuredClone(pc), id, praenomen: 'Gaius', birthYear: s.year - 24, fatherId: pc.id, adoptedBy: undefined, childrenIds: [], offices: [], spouseId: undefined, betrothedTo: undefined, alive: true } as Person;
  s.people[id] = p; pc.childrenIds.push(id);
  return p;
}
/** He lives at the Ptolemies' court, as a man whom it took in. */
function atAlexandria(s: GameState): GameState {
  s.player.inRome = false; player(s).exiled = true; s.flags.withdrawn = 1; s.sflags.refugeCourt = 'ptolemies';
  return s;
}

describe('offices and provinces', () => {
  it('no senator governs Egypt, or is sent to a war there', () => {
    const s = at(game(), -24, 11);
    expect(senatorsShut(s, 'aegyptus')).toBe(true);
    expect(senatorsShut(s, 'syria')).toBe(false);
    expect(urgentWar(s, (id) => !senatorsShut(s, id))?.province).not.toBe('aegyptus');
  });
  it('a man elected for next year does not leave with a governor', () => {
    const s = game();
    expect(designateBar(s)).toBeNull();
    s.electedNext = { ...(s.electedNext ?? {}), aedile: [s.playerId] };
    expect(designateBar(s)).toMatch(/designate/);
    expect(ACTIONS.find((a) => a.id === 'seek_staff_post')!.blocked!(s)).toBeTruthy();
  });
  it('the Three are three until Lepidus is put out, and one when only Caesar is left at Rome', () => {
    expect(holders(at(game(), -40, 5))).toHaveLength(3);
    expect(holders(at(game(), -34, 5))).not.toContain('lepidus');
    const late = at(game(), -30, 5);
    expect(holders(late)).toEqual(['octavian']);
    expect(holdersWords(late).long).not.toMatch(/Three/);
  });
});

describe('what is done at Rome is done by a man who is at Rome', () => {
  it('the temple waits for him', () => {
    for (const id of ['temple_bids', 'temple_trouble', 'temple_dedication', 'fest_parentalia', 'fest_lupercalia', 'child_famous']) expect(HOME_SCENES.has(id), id).toBe(true);
    const s = game(); s.sflags.templeGod = 'mars'; s.player.inRome = false;
    for (let i = 0; i < 12; i++) templeMonthly(s);
    expect(s.pending.some((e) => e.eventId.startsWith('temple_'))).toBe(false);
  });
  it('a triumph waits, and is not vetoed a second time', () => {
    const s = game(); s.player.inRome = false;
    s.pending = [{ eventId: 'triumph', ctx: { verse: 0 } }];
    holdHomeScenes(s);
    expect(s.pending).toHaveLength(0);
    expect(s.flags.triumphVoted).toBe(2);
  });
});

describe('a man who lives where the news comes from', () => {
  it('at Alexandria he sees the city fall, and is not sent the news of it', () => {
    const s = atAlexandria(at(game(), -32, 9));
    expect(livesAt(s, 'Alexandria')).toBe(true);
    s.sflags.triumviri = '1'; s.flags.trv_war = -32; s.flags.trv_actium = -31;
    for (const k of ['antony', 'octavian']) s.people[k] = { ...structuredClone(player(s)), id: k, hist: k, exiled: false, familyId: Object.keys(s.families).find((f) => f !== s.playerFamilyId)! } as Person;
    at(s, -30, 7); triumviriMonthly(s);
    expect(s.log.map((l) => l.text).join(' ')).toMatch(/You were there/);
    expect(s.log.map((l) => l.text).join(' ')).not.toMatch(/News from Egypt/);
    s.player.inRome = true;
    expect(livesAt(s, 'Alexandria')).toBe(false);
  });
  it('Massilia under siege receives nobody', () => {
    const s = at(game(), -49, 5);
    expect(townShut(s, 'massilia')).toBe(false); // there is no such war in this game
    s.era = 'civil_war'; s.people.cx = { ...structuredClone(player(s)), id: 'cx', hist: 'caesar' } as Person; s.sflags.cwRebel = 'cx';
    expect(townShut(s, 'massilia')).toBe(true);
    expect(townShut(s, 'ptolemies')).toBe(false);
    s.month = 10;
    expect(townShut(s, 'massilia')).toBe(false);
  });
  it('Caesar puts nobody to death at Alexandria in a game where he lost', () => {
    for (const lost of [true, false]) {
      const s = at(game(), -48, 8);
      s.era = 'civil_war'; s.people.cx = { ...structuredClone(player(s)), id: 'cx', hist: 'caesar' } as Person; s.sflags.cwRebel = 'cx';
      if (lost) s.flags.hg_salva = 1;
      s.aula = { met: { pothinus: s.year }, backs: {}, heard: {} } as unknown as GameState['aula'];
      s.exteri = { [exterKey('ptolemies', 'Pothinus')]: { power: 'ptolemies', name: 'Pothinus', role: 'met', since: -49, by: s.playerId, notes: [] } };
      at(s, -47, 0); aulaMonthly(s);
      const told = s.log.map((l) => l.text).filter((t) => /Pothinus/.test(t)).join(' ');
      expect(told, String(lost)).toMatch(lost ? /not seen at court any more/ : /Caesar's order/);
      if (lost) expect(told).not.toMatch(/Caesar/);
    }
  });
});

describe('the same men, face to face', () => {
  it('writes no letter to a man in the town he lives in', () => {
    const s = atAlexandria(at(game(), -40, 5)), x = { power: 'ptolemies', name: 'Apollonius', role: 'friend', since: -45, by: s.playerId, notes: [] } as const;
    s.exteri = { [exterKey('ptolemies', 'Apollonius')]: { ...x, notes: [] } };
    expect(barOf(s, { ...x, notes: [] }, 'news' as never)).toMatch(/so do you/);
  });
  it('a guest in Massilia is on the walls with the exiles', () => {
    const s = at(game(), -49, 4);
    expect(EVENTS.gr_massilia_exile.valid!(s, {})).toBe(false);
    s.player.inRome = false; s.sflags.seasonAt = 'court:massilia'; s.sflags.seasonWho = s.playerId; s.flags.seasonUntil = 9e9;
    expect(livesAt(s, 'Massilia')).toBe(true);
    expect(EVENTS.gr_massilia_exile.valid!(s, {})).toBe(true);
  });
  it('nobody is like Aemilius Paullus before his triumph of 167', () => {
    for (const [y, name] of [[-179, false], [-120, true]] as const) {
      const s = at(game(), y, 8), o = EVENTS.triumph.options.find((x) => /^Spare him/.test(x.label))!;
      expect(/Paullus/.test(o.effect(s, { verse: 0 }))).toBe(name);
    }
  });
  it('no province is drawn for a praetor who goes straight on to the consulship', () => {
    const s = at(game({ scenario: 'gracchi' }), -121, 11), pc = player(s);
    pc.currentOffice = 'praetor'; s.electedNext = { ...(s.electedNext ?? {}), consul: [s.playerId] }; pc.offices.push({ office: 'praetor', year: s.year });
    for (let i = 0; i < 2 && s.year === -121; i++) { s.pending = []; endMonth(s); }
    expect(player(s).currentOffice).toBe('consul');
    expect(s.player.command).toBeUndefined();
    expect(s.log.map((l) => l.text).join(' ')).toMatch(/no province is drawn for you while you are consul/);
  });
});

describe('23 BC, with him as consul', () => {
  it('the book goes to the consul who sits with Augustus', () => {
    const s = at(game(), -23, 5);
    s.magistrates.consul = [s.playerId];
    expect(read(s, 'hg_aug_ring')).toMatch(/to you, who are consul with him/);
    expect(read(s, 'hg_aug_ring')).not.toMatch(/Piso/);
    expect(read(s, 'hg_aug_will')).toMatch(/your colleague/);
    s.magistrates.consul = [];
    expect(read(s, 'hg_aug_ring')).toMatch(/Piso, who is consul/);
  });
});

describe('the house', () => {
  it('a son set free is not told whom he may marry', () => {
    const s = game(), k = son(s, 'kx');
    expect(ofAge(s, k)).toBe(true);
    expect(EVENTS.son_freedwoman.valid!(s, { pid: 'kx' })).toBe(true);
    s.flags.emancipated_kx = 1;
    expect(ofAge(s, k)).toBe(false);
    expect(EVENTS.son_freedwoman.valid!(s, { pid: 'kx' })).toBe(false);
  });
  it('an infant writes no letters', () => {
    const s = game(), pc = player(s), c = { dead: pc.id, mourn: '', glad: '', rank: 5 };
    pc.birthYear = s.year - 1;
    expect(label(s, 'luctus_gentium', 0, c)).toMatch(/nurse's arms/);
    pc.birthYear = s.year - 11;
    expect(label(s, 'luctus_gentium', 0, c)).toMatch(/at his side/);
  });
  it('an adopted heir has no childhood in that house', () => {
    const t: Mane = { me: 'Marcus', full: 'Marcus Tullius', age: 20, year: -162, old: 'your father', Old: 'Your father', son: true, adopted: true, steward: 'Eros', callers: 'a dozen', rel: 'sib', name: 'Quintus', f: false, his: '' };
    const all = [...ASK.sib.map((b) => b(t).text), ...WANT.map((w) => w(t))].join('\n');
    expect(all).not.toMatch(/when you were small/);
    expect(all).toMatch(/first father's house/);
    expect(ASK.sib.map((b) => b({ ...t, adopted: false }).text).join('\n')).toMatch(/when you were small/);
  });
  it('no wedding in the month of the funeral, nor in February or May', () => {
    const s = at(game(), -120, 5);
    expect(matchBar(s, s.playerId)).toBeNull();
    s.flags.heresAt = s.stats.monthsPlayed;
    expect(matchBar(s, s.playerId)).toMatch(/in black/);
    s.stats.monthsPlayed += 3;
    expect(matchBar(s, s.playerId)).toBeNull();
    s.month = 1; expect(matchBar(s, s.playerId)).toMatch(/February/);
    s.month = 4; expect(matchBar(s, s.playerId)).toMatch(/May/);
  });
  it('the bride does not count months of talk that never were', () => {
    const s = game(), w = son(s, 'wx'); w.gender = 'f'; player(s).spouseId = 'wx'; w.spouseId = s.playerId;
    for (const y of [16, 24, 34]) { w.birthYear = s.year - y; expect(read(s, 'sponsa_loquitur', { pid: 'wx' })).not.toMatch(/two months/); }
  });
  it('the Senate does not sit in the house of a freedman', () => {
    const s = game({ background: 'libertus', scenario: 'caesar' }); s.player.influence = 100;
    const ev = Object.values(EVENTS).find((e) => e.options.some((o) => o.label === 'Call the great men of the Senate to your house.'))!;
    const o = ev.options.find((x) => x.label === 'Call the great men of the Senate to your house.')!;
    expect(o.blocked!(s, {})).toMatch(/slave|like yours/);
    const n = game(); n.player.influence = 100;
    expect(o.blocked!(n, {})).toBeNull();
  });
  it('a freedman keeps his short name to himself', () => {
    const s = game(); s.player.household = [{ id: 'x1', name: 'Marcus Tullius Epaphroditus', role: 'vilicus', skill: 5, loyalty: 50, freed: true, since: 0 }];
    expect(namesTaken(s).has('Epaphroditus')).toBe(true);
  });
});

describe('men and years', () => {
  it('a man of history does not beg off his interest', () => {
    const s = game(), p = Object.values(s.people).find((x) => x.alive && x.senator && x.id !== s.playerId)!;
    p.hist = 'agrippa'; s.player.loans = [{ personId: p.id, amount: 80_000, year: s.year }]; s.month = 0;
    for (let i = 0; i < 200; i++) loansMonthly(s, []);
    expect(s.pending.some((e) => e.eventId === 'debtor_default')).toBe(false);
  });
  it('there is no emperor in 87 BC', () => {
    expect(JSON.stringify(CINNA)).not.toMatch(/emperor|Danube/);
    const s = game();
    for (const m of [10, 11]) expect(dutyThen(at(s, -87, m)) ?? '').not.toMatch(/emperor/);
  });
  it('the king of Syria marches on Alexandria in his own years only', () => {
    const s = at(game(), -157, 6), pc = player(s);
    pc.birthYear = s.year - 60; pc.offices.push({ office: 'consul', year: s.year - 12 } as Person['offices'][number]);
    for (let i = 0; i < 400; i++) { s.stats.monthsPlayed += 60; s.pending = []; embassyMonthly(s); for (const e of s.pending) expect(String(e.ctx.king ?? '')).not.toMatch(/Syria/); }
  });
  it('a regent who became king dies a king', () => {
    const e = Object.values(EVENTS).find((x) => x.id === 'regis_mors') ?? Object.values(EVENTS).find((x) => typeof x.title === 'function' && /Is Failing/.test(String(x.title)))!;
    const s = at(game(), 11, 8);
    expect((e.title as (s: GameState, c: Record<string, string>) => string)(s, { pid: 'thrace', k: 'Rhoemetalces', king: 'Rhoemetalces', heir: 'Cotys', friend: 'x' })).toBe('The King Is Failing');
  });
  it('nobody who left of his own will is told of a sentence', () => {
    const s = at(game(), -32, 2); s.player.inRome = false; player(s).exiled = true; s.flags.withdrawn = 1;
    const c = { pid: 'commagene', name: 'Theodorus', prov: 'syria', ago: 20 };
    const said = Array.from({ length: 12 }, (_, o) => read(s, 'vicinus_farewell', { ...c, o })).join('\n');
    expect(said).toMatch(/Theodorus/);
    expect(said).not.toMatch(/your sentence|Rome's sentence/);
    delete s.flags.withdrawn;
    expect(Array.from({ length: 12 }, (_, o) => read(s, 'vicinus_farewell', { ...c, o })).join('\n')).toMatch(/your sentence/);
  });
});
