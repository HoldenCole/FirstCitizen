import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { exportSave, importSave } from '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { ACTIONS, sellProperty } from '../src/engine/actions';
import { EVENTS } from '../src/engine/events';
import { adopt, adoptionCandidates, divorce, dowryBack, givable, heirCandidates, killPerson, marriageCandidates, marry, playerDies, proposeMarriage, relationLabel } from '../src/engine/family';
import { CHARGES, dropDeadTrial, exilePlayer, prosecutionTargets, resolveTrial, scheduleTrial, sentenceWords, trialStakes } from '../src/engine/courts';
import { dowryEstimate } from '../src/engine/dos';
import { PURGE_GAP, purgeable } from '../src/engine/eraActions';
import { SWORN_OFF } from '../src/engine/religionPolitics';
import { PLAYER_FIELDS } from '../src/engine/successionKeys';
import { rand } from '../src/engine/rng';
import { endMonth } from '../src/engine/turn';
import { estateValue, propertyValue } from '../src/engine/util';
import { senateCommandChance } from '../src/engine/warCommand';
import type { GameState, Person } from '../src/engine/types';
import { flagKeys } from './flagKeys';
import { KEPT_FLAGS, KEPT_SFLAGS } from './houseKeys';

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const act = (id: string) => ACTIONS.find((a) => a.id === id)!;

function game(scenario = 'gracchi', seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario } as never);
  s.pending = [];
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 50;
  pc.senator = true;
  pc.offices.push({ office: 'praetor', year: s.year - 5 });
  s.player.inRome = true;
  s.player.money = 1_000_000;
  return s;
}
function son(s: GameState, years = 25): Person {
  const pc = s.people[s.playerId];
  const k = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - years, nomen: pc.nomen, fatherId: pc.id });
  pc.childrenIds.push(k.id);
  return k;
}
const foe = (s: GameState) => prosecutionTargets(s)[0];

describe('what dies with the head of the house', () => {
  it('his crimes, his defeats, his service and his seats are not his heir\'s', () => {
    const s = game();
    const heir = son(s);
    Object.assign(s.player, { repetundaeRisk: 70, bribeRisk: 40, prosecutions: [s.year, s.year], board: { id: 'x', since: 0, until: 9e9 }, focus: 'x', quietUntil: 9e9 });
    Object.assign(s.flags, { repulsa_consul: 3, repulsaYear_consul: s.year, veteran: 1, juryBribes: 3, boardHeld: 1, triumphWaitUntil: 9e9, withdrawn: 1 });
    playerDies(s, 'of a fever');
    expect(s.playerId).toBe(heir.id);
    expect([s.player.repetundaeRisk, s.player.bribeRisk]).toEqual([0, 0]);
    expect([s.player.prosecutions, s.player.board, s.player.focus, s.player.quietUntil]).toEqual([undefined, undefined, undefined, undefined]);
    for (const k of ['repulsa_consul', 'repulsaYear_consul', 'veteran', 'juryBribes', 'boardHeld', 'triumphWaitUntil', 'withdrawn']) expect(s.flags[k], k).toBeUndefined();
  });

  it('every flag is either cleared at the succession or listed as the house\'s or the world\'s', () => {
    const base = game();
    son(base);
    const keys = flagKeys();
    expect(keys.flags.length).toBeGreaterThan(900);
    const unlisted: string[] = [];
    for (const kind of ['flags', 'sflags'] as const) {
      const kept = new Set(kind === 'flags' ? KEPT_FLAGS : KEPT_SFLAGS);
      for (const k of keys[kind]) {
        if (kept.has(k)) continue;
        const s = clone(base);
        const key = k.replace(/\*$/, 'zz');
        (s[kind] as Record<string, unknown>)[key] = kind === 'flags' ? 1 : 'x';
        playerDies(s, 'of a fever');
        if (s[kind][key] !== undefined) unlisted.push(`${kind}.${k}`);
      }
    }
    // clear it in engine/successionKeys.ts if it was the dead man's; name it in tests/houseKeys.ts if it was not
    expect(unlisted).toEqual([]);
  });

  it('every field of the player marked as his own is empty for the heir', () => {
    const s = game();
    son(s);
    const p = s.player as unknown as Record<string, unknown>;
    const his = Object.entries(PLAYER_FIELDS).filter(([k, v]) => v === 'his' && k !== 'calling').map(([k]) => k);
    for (const k of his) p[k] = k === 'heirId' ? undefined : ['repetundaeRisk', 'bribeRisk', 'quietUntil'].includes(k) ? 9 : ['prosecutions', 'postsHeld', 'decorations', 'friends'].includes(k) ? ['civica'] : k === 'lastStudy' ? { oratory: 1 } : {};
    playerDies(s, 'of a fever');
    for (const k of his) expect(p[k] === undefined || p[k] === 0 || Object.keys(p[k] as object).length === 0, k).toBe(true);
  });
});

describe('trials and the dead', () => {
  it('a death on the other side ends the case, whoever brought it', () => {
    for (const role of ['prosecutor', 'defendant'] as const) {
      const s = game();
      const o = foe(s);
      scheduleTrial(s, { charge: 'ambitus', playerRole: role, prosecutorId: role === 'prosecutor' ? s.playerId : o.id, defendantId: role === 'prosecutor' ? o.id : s.playerId, strength: 50 });
      s.pending.push({ eventId: 'trial_day', ctx: { charge: 'ambitus' } });
      const dig = s.people[s.playerId].dignitas;
      killPerson(s, o);
      expect(s.player.trial).toBeUndefined();
      expect(s.pending.some((e) => e.eventId === 'trial_day')).toBe(false);
      expect(s.log.some((l) => /strikes/.test(l.text))).toBe(true);
      expect(s.people[s.playerId].dignitas).toBe(dig);
    }
  });
  it('a save made with a dead party drops the case at the month\'s end, and no verdict is given on him', () => {
    const s = game();
    const o = foe(s);
    scheduleTrial(s, { charge: 'ambitus', playerRole: 'prosecutor', prosecutorId: s.playerId, defendantId: o.id, strength: 50 });
    o.alive = false;
    const z = clone(s);
    expect(resolveTrial(z, 'self').text).toBe('The defendant has died. The case is dropped.');
    s.month = 4; s.player.trial!.year = s.year; s.player.trial!.month = 5;
    endMonth(s);
    expect(s.player.trial).toBeUndefined();
    expect(s.pending.some((e) => e.eventId === 'trial_day')).toBe(false);
    expect(dropDeadTrial(s)).toBe(false);
  });
  it('the verdict states its stakes and what it changed', () => {
    const s = game();
    const o = foe(s);
    scheduleTrial(s, { charge: 'ambitus', playerRole: 'prosecutor', prosecutorId: s.playerId, defendantId: o.id, strength: 50 });
    s.people[s.playerId].dignitas = 100;
    const stakes = trialStakes(s);
    expect(EVENTS.trial_verdict.options[0].hint!(s, {})).toContain(stakes);
    let won = 0, lost = 0;
    for (let i = 0; i < 40 && (!won || !lost); i++) {
      const z = clone(s); z.rng = i * 7919 + 1;
      const before = z.people[z.playerId].dignitas;
      const r = resolveTrial(z, 'bribe');
      const d = z.people[z.playerId].dignitas - before;
      expect(r.text).toMatch(/denarii/);
      expect(r.text).toContain(`${d > 0 ? '+' : '−'}${Math.abs(d)} Dignitas`);
      expect(stakes).toContain(`dignitas ${d > 0 ? '+' : '−'}${Math.abs(d)}`);
      if (r.won) won++; else lost++;
    }
    expect(won && lost).toBeTruthy();
    expect(CHARGES.ambitus).toBeDefined();
  });
  it('a condemned man is told all he loses', () => {
    const s = game();
    s.people[s.playerId].dignitas = 400; s.player.popularity = 50;
    expect(sentenceWords(s, 5)).toMatch(/dignitas −40%, popularity −15/);
    expect(EVENTS.seianus_fall.options[2].hint!(s, {})).toContain(sentenceWords(s, 5));
    expect(exilePlayer(s, 5)).toContain('dignitas −160, popularity −15');
  });
});

describe('marriage and adoption', () => {
  function single(seed = 7) {
    const s = game('gracchi', seed);
    const pc = s.people[s.playerId];
    pc.birthYear = s.year - 30;
    if (pc.spouseId) { const w = s.people[pc.spouseId]; w.spouseId = undefined; pc.spouseId = undefined; }
    return { s, pc };
  }
  it('a wife sent home takes at least what she brought, and is not given to him twice', () => {
    const { s, pc } = single();
    s.player.money = 20_000;
    const m = marriageCandidates(s, pc.id).sort((a, b) => b.dowry - a.dowry)[0];
    expect(m.dowry).toBeGreaterThan(5_000);
    marry(s, pc, m.person, m.dowry);
    expect(s.player.money).toBe(20_000 + m.dowry);
    s.player.money = 1_000; // the rest is in land
    expect(dowryBack(s)).toBe(m.dowry);
    expect(dowryEstimate(s, m.person)).toBe(m.dowry);
    expect(divorce(s, pc.id)).toContain(m.dowry.toLocaleString());
    expect(s.player.money).toBe(1_000 - m.dowry);
    expect(marriageCandidates(s, pc.id).some((x) => x.person.id === m.person.id)).toBe(false);
    expect(proposeMarriage(s, pc.id, m.person.id).text).toMatch(/ended in divorce/);
  });
  it('no house gives a famous man, a husband, a magistrate or an only son', () => {
    const s = game('catiline');
    for (const f of Object.values(s.families)) if (!f.isPlayer) f.relation = 60;
    const antony = Object.values(s.people).find((p) => p.hist === 'antony')!;
    expect(givable(s, antony)).toBe(false);
    const c = adoptionCandidates(s);
    expect(c.length).toBeGreaterThan(0);
    for (const p of c) expect([p.hist, p.spouseId, p.currentOffice]).toEqual([undefined, undefined, undefined]);
  });
  it('an adopted man knows his father, and brings his wife', () => {
    const s = game('catiline');
    for (const f of Object.values(s.families)) if (!f.isPlayer) f.relation = 60;
    const old = s.playerId;
    const p = adoptionCandidates(s)[0];
    const wife = makePerson(s, { familyId: p.familyId, gender: 'f', birthYear: s.year - 18, nomen: 'Livia' });
    p.spouseId = wife.id; wife.spouseId = p.id;
    adopt(s, p.id);
    const brother = son(s, 10);
    expect(wife.familyId).toBe(s.playerFamilyId);
    playerDies(s, 'of a fever');
    expect(s.playerId).toBe(p.id);
    expect(relationLabel(s, s.people[old])).toBe('adoptive father');
    expect(relationLabel(s, brother)).toBe('brother');
    expect(heirCandidates(s)[0].id).toBe(brother.id);
  });
});

describe('state and odds', () => {
  it('a purge kills a man properly: his seat, his marriage and his house go on without him', () => {
    const s = game();
    s.princepsId = s.playerId;
    const o = Object.values(s.people).find((p) => p.alive && p.senator && s.families[p.familyId].headId === p.id && !s.families[p.familyId].isPlayer
      && Object.values(s.people).some((x) => x.alive && x.gender === 'm' && x.familyId === p.familyId && x.id !== p.id))!;
    const wife = makePerson(s, { familyId: o.familyId, gender: 'f', birthYear: s.year - 30, nomen: 'Livia' });
    o.spouseId = wife.id; wife.spouseId = o.id; o.opinion = -60;
    s.magistrates.consul = [o.id]; s.senate.princepsSenatus = o.id;
    const mine = son(s, 32); mine.senator = true; mine.opinion = -90;
    expect(purgeable(s).map((p) => p.id)).toContain(o.id);
    expect(purgeable(s).map((p) => p.id)).not.toContain(mine.id);
    const purge = act('proscribe');
    expect(purge.blocked!(s)).toBeNull();
    purge.run(s, o.id);
    expect(o.alive).toBe(false);
    expect(s.magistrates.consul).toEqual([]);
    expect(wife.spouseId).toBeUndefined();
    expect(s.families[o.familyId].headId).not.toBe(o.id);
    expect(s.senate.princepsSenatus).toBeUndefined();
    expect(purge.blocked!(s)).toMatch(/12 months/);
    s.stats.monthsPlayed += PURGE_GAP;
    for (const p of Object.values(s.people)) p.opinion = 0;
    expect(purge.blocked!(s)).toMatch(/No senator has given/);
  });
  it('the promise to leave the skies alone survives a save', () => {
    const s = game();
    const o = EVENTS.omens_questioned.options.find((x) => /no more/.test(x.label))!;
    o.effect!(s, {});
    expect(s.flags.skiesAt).toBe(SWORN_OFF);
    expect(importSave(exportSave(s)).flags.skiesAt).toBe(SWORN_OFF);
  });
  it('a war is granted at the odds shown', () => {
    const base = game();
    base.people[base.playerId].currentOffice = 'consul';
    base.player.influence = 80;
    const w = { id: 'w1', name: 'the Ligurians', province: 'gallia_cisalpina', enemyStrength: 40, startedYear: base.year, progress: 0, severity: 2 };
    base.world.wars = [w];
    const shown = senateCommandChance(base, w);
    // the roll falls between the odds before the favours are spent and the odds after
    let seen = 0;
    for (let i = 1; i < 4000 && !seen; i++) {
      const s = clone(base); s.rng = i * 104729;
      const probe = clone(s); probe.player.influence -= 20;
      const text = act('seek_command_senate').run(s, 'w1');
      const low = senateCommandChance(probe, w);
      expect(low).toBeLessThan(shown);
      const probed = clone(base); probed.rng = i * 104729;
      const r = rand(probed);
      if (r >= low && r < shown) { seen++; expect(text).toMatch(/The Senate decrees you/); }
    }
    expect(seen).toBe(1);
  });
  it('a code that is no save says so', () => {
    for (const bad of [{ people: {} }, { people: {}, player: {} }, {}]) expect(() => importSave(btoa(JSON.stringify(bad)))).toThrow('Not a First Citizen save.');
  });
});

describe('loopholes', () => {
  it('the quaestor skims once a month, at falling odds, until a clerk notices', () => {
    const s = game();
    s.people[s.playerId].currentOffice = 'quaestor';
    const a = act('quaestor_skim');
    const p0 = a.odds!(s)!;
    let uses = 0;
    for (let i = 0; i < 12; i++) {
      s.stats.monthsPlayed++;
      if (a.blocked!(s)) break;
      expect(a.odds!(s)).toBeLessThanOrEqual(p0);
      a.run(s); uses++;
      expect(a.blocked!(s)).toMatch(/clerk|once a month/);
    }
    expect(uses).toBeLessThan(12);
    expect(a.blocked!(s)).toMatch(/clerk/);
    s.year++;
    s.stats.monthsPlayed++;
    expect(a.blocked!(s)).toBeNull();
  });
  it('a latifundium sold without its slaves goes for less than it cost with them', () => {
    const s = game();
    s.player.properties = [{ id: 'L', type: 'latifundium', name: '', condition: 100, boughtYear: s.year }];
    const full = estateValue(s.player.properties[0]);
    expect(full).toBe(propertyValue('latifundium', 100));
    const before = s.player.money;
    act('estate_orders').run(s, 'L|labour|tenants');
    expect(estateValue(s.player.properties[0])).toBeLessThan(full);
    expect(sellProperty(s, 'L')).toContain('without its slaves');
    expect(s.player.money - before).toBeLessThan(full);
  });
  it('one temple a year, and none twice in a generation', () => {
    const s = game();
    s.player.money = 1e8;
    const a = act('endow_building');
    const opt = (v: string) => a.arg!.options(s).find((o) => o.value === v)!;
    const names: string[] = [];
    for (let i = 0; i < 7; i++) {
      expect(opt('100000').disabled).toBeUndefined();
      a.run(s, '100000');
      names.push(s.player.works!.at(-1)!.name);
      expect(opt('100000').disabled).toMatch(/still at work/);
      s.year++;
    }
    expect(new Set(names).size).toBe(7);
    expect(opt('100000').disabled).toMatch(/restored every temple/);
    const money = s.player.money;
    a.run(s, '100000');
    expect(s.player.money).toBe(money);
    a.run(s, '1200000');
    expect(opt('1200000').disabled).toMatch(/still stands/);
    s.year += 20;
    expect(opt('100000').disabled).toBeUndefined();
    expect(opt('1200000').disabled).toBeUndefined();
  });
});
