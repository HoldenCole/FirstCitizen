import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { ACHIEVEMENTS, ACHIEVEMENT_BY_ID, ACHIEVEMENT_SEGMENTS, HONOUR_GOALS, checkAchievements, steamApiName, type AchievementDef } from '../src/engine/achievements';
import { botMonth } from '../src/sim/bots';
import { player } from '../src/engine/util';
import type { Background, GameState, Person } from '../src/engine/types';

// Every id here is a Steam achievement's API name (FC_ + the id in capitals) and sits in players' saves: add new
// ids to this list, but never rename or remove one.
const SHIPPED = [
  'accusator', 'adoptio', 'agnomen', 'amicitia', 'bishop', 'boy_accuser', 'cannae', 'censor', 'centurion', 'constantinople',
  'consul', 'consular_bride', 'consular_house', 'corona_civica', 'dives', 'divus', 'domus', 'dynasty', 'faction_leader',
  'familia_gladiatoria', 'familia_urbana', 'fides_servata', 'five_caesars', 'generations', 'graecia_capta', 'great_games',
  'imperator', 'inimicitiae', 'last_republican', 'lawgiver', 'liberi', 'martyr', 'master_trade', 'nemo_supra', 'novus_consul',
  'old_age', 'papa', 'pater_patriae', 'patronus', 'patronus_causarum', 'plebiscitum', 'pontifex', 'possessiones', 'praetor',
  'primus_pilus', 'princeps', 'princeps_senatus', 'province_thanks', 'proscriptus', 'quaestor', 'restorer', 'rubicon', 'sacerdos',
  'sectatores', 'spolia_opima', 'suo_anno', 'tribune', 'triumph', 'tyrannicide', 'vestal',
];

const fresh = (background: Background = 'nobilis', scenario = 'gracchi', extra: Record<string, unknown> = {}): GameState =>
  createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background, seed: 5, scenario, ...extra });

const BASE = fresh();
const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
const def = (id: string): AchievementDef => ACHIEVEMENT_BY_ID[id];
const check = (id: string, s: GameState) => def(id).check!(s);
/** men and women of other houses, to borrow as kin, friends and foes in a test */
const others = (s: GameState, gender: 'm' | 'f', n: number): Person[] =>
  Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === gender && p.familyId !== s.playerFamilyId && !p.hist).slice(0, n);
const line = (s: GameState, text: string) => s.player.houseHistory.push(`AD 100: ${text}`);

describe('the honours of the house: ids, names and segments', () => {
  it('the ids are the shipped list, unique, and each makes a valid Steam API name', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual([...SHIPPED].sort());
    for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9_]*$/);
    const names = ids.map(steamApiName);
    expect(new Set(names).size).toBe(names.length);
    for (const n of names) expect(n).toMatch(/^FC_[A-Z0-9_]{2,60}$/);
    expect(steamApiName('corona_civica')).toBe('FC_CORONA_CIVICA');
    expect(Object.keys(ACHIEVEMENT_BY_ID).sort()).toEqual([...ids].sort());
  });

  it('there are 50–60 of them, every segment has at least two, and each desc is one plain sentence', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(50);
    expect(ACHIEVEMENTS.length).toBeLessThanOrEqual(60);
    const segs = new Set(ACHIEVEMENT_SEGMENTS.map((g) => g.id));
    expect(segs.size).toBe(ACHIEVEMENT_SEGMENTS.length);
    for (const a of ACHIEVEMENTS) {
      expect(segs.has(a.segment), a.id).toBe(true);
      expect(a.name.length, a.id).toBeGreaterThan(2);
      expect(a.name.length, a.id).toBeLessThanOrEqual(32);
      expect(a.desc, a.id).toMatch(/^[A-Z][^\n]*\.$/);
      expect(a.desc.slice(0, -1), a.id).not.toMatch(/[.!?]\s+[A-Z]/);
    }
    for (const g of ACHIEVEMENT_SEGMENTS) expect(ACHIEVEMENTS.filter((a) => a.segment === g.id).length, g.id).toBeGreaterThanOrEqual(2);
    expect(ACHIEVEMENTS.filter((a) => a.hidden).map((a) => a.id).sort()).toEqual(['martyr', 'restorer', 'tyrannicide']);
  });

  it('every id the engine grants directly is defined, and every honour without a check is granted somewhere', () => {
    const dir = join(__dirname, '..', 'src', 'engine');
    const src = readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
    const granted = new Set([...src.matchAll(/achievements\.push\('([a-z0-9_]+)'\)/g)].map((m) => m[1]));
    expect(granted.size).toBeGreaterThan(5);
    for (const id of granted) expect(ACHIEVEMENT_BY_ID[id], `granted but not defined: ${id}`).toBeDefined();
    for (const a of ACHIEVEMENTS.filter((x) => !x.check)) expect(granted.has(a.id), `never granted: ${a.id}`).toBe(true);
  });

  it('docs/ACHIEVEMENTS.md lists every honour by its Steam API name', () => {
    const doc = readFileSync(join(__dirname, '..', 'docs', 'ACHIEVEMENTS.md'), 'utf8');
    const rows = doc.split('\n').filter((l) => /^\| `FC_[A-Z0-9_]+` \|/.test(l));
    expect(rows.length).toBe(ACHIEVEMENTS.length);
    for (const a of ACHIEVEMENTS) {
      const row = rows.find((l) => l.startsWith(`| \`${steamApiName(a.id)}\` |`));
      expect(row, a.id).toBeDefined();
      expect(row, a.id).toContain(` ${a.name} |`);
      expect(row, a.id).toContain(` ${a.desc} |`);
    }
  });
});

describe('the checks read the state and never change it', () => {
  const states: [string, GameState][] = [
    ['a nobilis in 140 BC', fresh()],
    ['an heir in 140 BC', fresh('heir')],
    ['a Christian in AD 250', fresh('novus', 'decius', { faith: 'christian' })],
    ['a soldier under Nero', fresh('miles', 'nero')],
    ['a new man in 63 BC', fresh('novus', 'catiline')],
  ];
  it.each(states)('each check gives the same answer twice and leaves the state as it was: %s', (_label, s) => {
    for (const a of ACHIEVEMENTS.filter((x) => x.check)) {
      const before = JSON.stringify(s);
      const r1 = a.check!(s);
      const r2 = a.check!(s);
      expect(typeof r1, a.id).toBe('boolean');
      expect(r2, a.id).toBe(r1);
      expect(JSON.stringify(s), a.id).toBe(before);
    }
  });

  it.each(states)('no honour is won just by starting a game: %s', (_label, s) => {
    expect(ACHIEVEMENTS.filter((a) => a.check?.(s)).map((a) => a.id)).toEqual([]);
  });

  it('checkAchievements adds each honour once, and logs it', () => {
    const s = clone(BASE);
    s.player.clients = HONOUR_GOALS.clients;
    s.stats.lawsPassed = 3;
    checkAchievements(s);
    checkAchievements(s);
    expect(s.player.achievements.filter((x) => x === 'patronus')).toHaveLength(1);
    expect(s.player.achievements.filter((x) => x === 'lawgiver')).toHaveLength(1);
    expect(s.log.some((l) => l.text.includes('Honour of the house: Patronus'))).toBe(true);
  });
});

/** Each case: the state a player would be in once he has done what the honour asks. */
const CASES: [id: string, setup: (s: GameState) => void, start?: () => GameState][] = [
  ['graecia_capta', (s) => { s.player.diplomas = ['letters', 'rhodes']; }],
  ['patronus', (s) => { s.player.clients = HONOUR_GOALS.clients; }],
  ['familia_urbana', (s) => {
    s.player.household = (['vilicus', 'dispensator', 'medicus', 'scriba', 'paedagogus', 'nomenclator'] as const)
      .map((role, i) => ({ id: `sv${i}`, name: `Servant ${i}`, role, skill: 5, loyalty: 60, freed: false, since: 0 }));
  }],
  ['domus', (s) => { s.player.properties.push({ id: 'pdomus', type: 'domus', name: 'Domus', condition: 90, boughtYear: s.year }); }],
  ['quaestor', (s) => { player(s).offices.push({ office: 'quaestor', year: s.year + 9 }); }],
  ['tribune', (s) => { player(s).offices.push({ office: 'tribune_plebs', year: s.year + 12 }); }],
  ['praetor', (s) => { player(s).offices.push({ office: 'praetor', year: s.year + 20 }); }],
  ['consul', (s) => { player(s).offices.push({ office: 'consul', year: s.year + 30 }); }],
  ['suo_anno', (s) => { player(s).offices.push({ office: 'consul', year: player(s).birthYear + 42 }); }],
  ['censor', (s) => { player(s).offices.push({ office: 'censor', year: s.year + 35 }); }],
  ['pontifex', (s) => { player(s).offices.push({ office: 'pontifex_maximus', year: s.year + 35 }); }],
  ['novus_consul', (s) => { player(s).offices.push({ office: 'consul', year: s.year + 30 }); }, () => fresh('novus')],
  ['lawgiver', (s) => { s.stats.lawsPassed = 3; }],
  ['plebiscitum', (s) => {
    s.year += 12;
    player(s).offices.push({ office: 'tribune_plebs', year: s.year });
    s.laws.push({ id: 'lex_frumentaria', enactedYear: s.year, proposerId: s.playerId });
  }],
  ['faction_leader', (s) => { s.sflags.leaderOf = 'optimates'; }],
  ['accusator', (s) => { const [m] = others(s, 'm', 1); m.exiled = true; s.sflags.reditusExiles = `${m.id}:repetundae:${s.year}`; }],
  ['nemo_supra', (s) => { const [m] = others(s, 'm', 1); m.offices.push({ office: 'consul', year: s.year - 5 }); m.exiled = true; s.sflags.reditusExiles = `${m.id}:repetundae:${s.year}`; }],
  ['boy_accuser', (s) => { const [m] = others(s, 'm', 1); m.exiled = true; s.sflags.youthCaseOf = m.id; s.sflags.reditusExiles = `${m.id}:repetundae:${s.year}`; }],
  ['patronus_causarum', (s) => { s.flags.casesWon = HONOUR_GOALS.cases; }],
  ['generations', (s) => { s.player.generation = 3; }],
  ['liberi', (s) => {
    const kids = others(s, 'm', HONOUR_GOALS.children);
    kids.forEach((k, i) => { k.birthYear = s.year - 17 - i; player(s).childrenIds.push(k.id); });
    // one who died a grown man still counts
    kids[0].birthYear = s.year - 30; kids[0].alive = false; kids[0].deathYear = s.year - 1;
  }],
  ['consular_bride', (s) => {
    const [d] = others(s, 'f', 1); const [h] = others(s, 'm', 1);
    h.offices.push({ office: 'consul', year: s.year - 3 });
    d.spouseId = h.id; h.spouseId = d.id; player(s).childrenIds.push(d.id);
  }],
  ['adoptio', (s) => { s.player.decisions = { adopt_heir: 200, [`${s.playerId}:adopt_heir`]: 200 }; }],
  ['consular_house', (s) => {
    const pc = player(s); const [f, g] = others(s, 'm', 2);
    for (const p of [f, g]) { p.familyId = s.playerFamilyId; p.offices.push({ office: 'consul', year: s.year - 30 }); }
    pc.fatherId = f.id; f.fatherId = g.id;
    pc.offices.push({ office: 'consul', year: s.year + 30 });
    s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
  }],
  ['amicitia', (s) => { s.player.bonds = others(s, 'm', HONOUR_GOALS.friends).map((p) => ({ kind: 'amicitia' as const, pid: p.id, since: 0, why: 'test' })); }],
  ['sectatores', (s) => { s.sflags.followers = others(s, 'm', HONOUR_GOALS.followers).map((p) => p.id).join(','); }],
  ['inimicitiae', (s) => { const f = s.sflags.inheritedFoe!; s.families[f].relation = 30; s.sflags.nemesis = Object.keys(s.families).find((k) => k !== f && k !== s.playerFamilyId)!; }],
  ['centurion', (s) => { line(s, 'Marcus Tullius was made Centurion in Syria.'); }],
  ['primus_pilus', (s) => { s.flags.primipilaris = 1; }],
  ['corona_civica', (s) => { s.player.decorations = ['civica']; }],
  ['imperator', (s) => { player(s).traits.push('imperator'); }],
  ['spolia_opima', (s) => { line(s, 'Marcus Tullius killed an enemy king with his own hand, and dedicated the spolia opima to Jupiter Feretrius.'); }],
  ['province_thanks', (s) => { line(s, 'the council of Sicily set up a statue of Marcus Tullius in Syracuse.'); }],
  ['dives', (s) => { s.player.money = HONOUR_GOALS.worth; }],
  ['possessiones', (s) => { const p0 = s.player.properties[0]; while (s.player.properties.length < HONOUR_GOALS.properties) s.player.properties.push({ ...p0, id: `p${s.player.properties.length}` }); }],
  ['familia_gladiatoria', (s) => { s.flags.familia = 20; }],
  ['master_trade', (s) => { s.player.calling = { id: 'advocate', xp: 300, since: s.year }; }],
  ['great_games', (s) => { s.flags.gamesScale = 10; }],
  ['sacerdos', (s) => { player(s).traits.push('augur'); }],
  ['vestal', (s) => { const [d] = others(s, 'f', 1); d.familyId = s.playerFamilyId; d.vestal = s.year; s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1; }],
  ['fides_servata', (s) => { s.religion!.status = 1; }, () => fresh('novus', 'decius', { faith: 'christian' })],
  ['martyr', (s) => { line(s, 'Marcus Tullius died a martyr for the Christian faith.'); }],
  ['bishop', (s) => { s.flags.churchRank = 4; }],
  ['papa', (s) => { line(s, 'Marcus Tullius was chosen bishop of Rome, successor of Saint Peter.'); }],
  ['cannae', (s) => { s.arcs = { cannae: { stage: 3, tally: 0, stances: ['Stood beside the consul Paullus at Cannae, 216 BC'] } }; }, () => fresh('nobilis', 'hannibal')],
  ['proscriptus', (s) => { s.arcs = { ides: { stage: 5, tally: -1, stances: ['Hid from the triumvirs\' lists, 43 BC'] } }; }, () => fresh('nobilis', 'catiline')],
  ['last_republican', (s) => { s.year = -27; }, () => fresh('novus', 'catiline')],
  ['five_caesars', (s) => {
    s.year += 12;
    const men = others(s, 'm', 5);
    men.forEach((m, i) => m.offices.push({ office: 'princeps', year: s.year - 11 + i * 2 }));
    s.princepsId = men[4].id;
  }, () => fresh('novus', 'nero')],
  ['constantinople', (s) => { s.flags.novaRoma = 1; }, () => fresh('nobilis', 'constantine')],
  ['old_age', (s) => { player(s).birthYear = s.year - 75; }],
  ['pater_patriae', (s) => { s.player.decisions = { pater_patriae: 300 }; }],
  ['divus', (s) => { line(s, 'the Senate declared Marcus Tullius Cicero a god, Divus.'); }],
  ['restorer', (s) => { s.player.decisions = { restore_republic: 400 }; }],
  ['agnomen', (s) => { line(s, 'Marcus Tullius took the name Africanus.'); }],
  ['rubicon', (s) => { s.era = 'civil_war'; s.sflags.cwRebel = s.playerId; s.sflags.cwSide = 'rebel'; }],
];

describe('each honour is won by doing what it says', () => {
  it('every honour with a check has a case here', () => {
    const covered = new Set(CASES.map((c) => c[0]));
    expect(ACHIEVEMENTS.filter((a) => a.check && !covered.has(a.id)).map((a) => a.id)).toEqual([]);
  });

  it.each(CASES)('%s', (id, setup, start) => {
    const s = start ? start() : clone(BASE);
    expect(check(id, s), 'before').toBe(false);
    setup(s);
    const before = JSON.stringify(s);
    expect(check(id, s), 'after').toBe(true);
    expect(JSON.stringify(s)).toBe(before);
    checkAchievements(s);
    expect(s.player.achievements).toContain(id);
  });
});

describe('the edges of the harder checks', () => {
  it('an heir does not inherit his father\'s offices as honours, but a consular grandfather counts for Gens Consularis', () => {
    const s = fresh('heir');
    const f = s.people[player(s).fatherId!];
    expect(f.offices.some((o) => o.office === 'consul')).toBe(true);
    expect(check('consul', s)).toBe(false);
    expect(check('quaestor', s)).toBe(false);
    f.offices.push({ office: 'censor', year: s.year + 2 });
    expect(check('censor', s)).toBe(true);
  });

  it('the young accuser needs his own verdict: the governor exiled by someone else does not count', () => {
    const s = clone(BASE);
    const [m] = others(s, 'm', 1);
    s.sflags.youthCaseOf = m.id;
    m.exiled = true;
    expect(check('boy_accuser', s)).toBe(false);
  });

  it('keeping the faith: a lapse, a bought certificate, or a convert after the storm wins nothing', () => {
    const lapsed = fresh('novus', 'decius', { faith: 'christian' });
    lapsed.religion!.status = 1;
    lapsed.flags.libellaticus = 1;
    expect(check('fides_servata', lapsed)).toBe(false);
    const convert = fresh('novus', 'decius', { faith: 'pagan' });
    convert.religion!.status = 1;
    convert.religion!.cults.push('christ');
    expect(check('fides_servata', convert)).toBe(false);
    const still = fresh('novus', 'decius', { faith: 'christian' });
    expect(check('fides_servata', still)).toBe(false); // the persecution has not ended
  });

  it('sworn friends who are dead or broken with do not count', () => {
    const s = clone(BASE);
    const men = others(s, 'm', HONOUR_GOALS.friends);
    s.player.bonds = men.map((p) => ({ kind: 'amicitia' as const, pid: p.id, since: 0, why: 'test' }));
    expect(check('amicitia', s)).toBe(true);
    s.player.bonds[0].broken = 10;
    expect(check('amicitia', s)).toBe(false);
    delete s.player.bonds[0].broken;
    men[1].alive = false;
    expect(check('amicitia', s)).toBe(false);
  });

  it('five emperors are counted from the head\'s birth, and the cached count follows a new reign', () => {
    const s = fresh('novus', 'nero');
    const men = others(s, 'm', 5);
    s.year += 20;
    men.slice(0, 4).forEach((m, i) => m.offices.push({ office: 'princeps', year: s.year - 15 + i * 3 }));
    s.princepsId = men[3].id;
    expect(check('five_caesars', s)).toBe(false);
    men[4].offices.push({ office: 'princeps', year: s.year });
    s.princepsId = men[4].id;
    expect(check('five_caesars', s)).toBe(true);
    // an emperor who took the throne before the head was born is not one he saw
    player(s).birthYear = s.year - 10;
    expect(check('five_caesars', s)).toBe(false);
  });

  it('the Rubicon is not crossed by a war for the throne under the emperors', () => {
    const s = fresh('nobilis', 'trajan');
    s.era = 'civil_war';
    s.sflags.cwRebel = s.playerId;
    s.sflags.cwFromPrincipate = '1';
    expect(check('rubicon', s)).toBe(false);
  });
});

describe('a bot life wins honours of its own', () => {
  it('two 40-year bot lives each earn at least five different honours, all of them known, none twice', () => {
    const runs: [Background, 'careerist' | 'warlord', number][] = [['nobilis', 'careerist', 11], ['miles', 'warlord', 15]];
    for (const [background, persona, seed0] of runs) {
      // a warlord who seizes the standard can die young on a bad day (the miles at seed 15 fell at 26 in 130 BC once
      // R460-R470 moved the dice): take the first of a few seeds whose life lasts the forty years
      let s!: GameState;
      for (let seed = seed0; seed < seed0 + 6; seed++) {
        s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background, seed });
        let m = 0;
        for (; m < 480 && !s.gameOver; m++) botMonth(s, persona);
        if (m === 480) break;
      }
      expect(s.gameOver, `${persona}: no life of six lasted forty years`).toBeFalsy();
      const got = s.player.achievements;
      expect(new Set(got).size, `${persona}: ${got.join(', ')}`).toBe(got.length);
      expect(got.length, `${persona}: ${got.join(', ')}`).toBeGreaterThanOrEqual(5);
      for (const id of got) expect(ACHIEVEMENT_BY_ID[id], id).toBeDefined();
      // and on a lived-in state every check is still pure
      const before = JSON.stringify(s);
      for (const a of ACHIEVEMENTS.filter((x) => x.check)) expect(a.check!(s), a.id).toBe(a.check!(s));
      expect(JSON.stringify(s)).toBe(before);
    }
  }, 900_000);
});
