// R542, part P2-1: the end of every tie is a scene, the turning points of a life are scenes, a dated line that names a
// man is told only where that man is as history had him, and the defects of the report that went with them.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { endMonth } from '../src/engine/turn';
import { EVENTS, cleanPending, optionLabel, resolveEvent } from '../src/engine/events';
import { killPerson } from '../src/engine/family';
import { exitusMonthly } from '../src/engine/exitus';
import { exileNpc, resolveTrial } from '../src/engine/courts';
import { onTheBay, versuraeMonthly } from '../src/engine/versurae';
import { noteIdes, noteTriumph } from '../src/engine/versuraeState';
import { regardOf, sharedLines } from '../src/engine/una';
import { owesEither } from '../src/engine/owing';
import { namesHold, princeless } from '../src/engine/historyNames';
import { offScriptRuler } from '../src/engine/timeline';
import { collegeBarred, runElection } from '../src/engine/elections';
import { bathName } from '../src/engine/balneae';
import { stageView } from '../src/engine/stage';
import { HIS_PREFIXES, HIS_SPREFIXES } from '../src/engine/successionKeys';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { addOpinion, player, shortName } from '../src/engine/util';
import { saysText, natureOf } from '../src/engine/natura';
import { bioLine } from '../src/ui/forum';
import { build, type Recipe } from './fixtures/eventStates';
import type { GameState, Person } from '../src/engine/types';

type Pl = Recipe['pl'];
const him = (over: Record<string, unknown> = {}) => ({ id: 'x1', familyId: '@f:Cornelius', praenomen: 'Lucius', nomen: 'Cornelius', cognomen: 'Lentulus', ...over });
const JULIUS = { familyId: '@f:Julius', praenomen: 'Gaius', nomen: 'Julius', cognomen: 'Caesar', hist: 'caesar' };
function man(sc: string, y: number, pl: unknown[] = [him()], d: Record<string, unknown> = {}): GameState {
  const s = build({ id: 'none', sc, y, c: {}, d, me: { birthYear: y - 43, senator: true, health: 90, dignitas: 100 }, pl: pl as Pl, fam: [] } as Recipe);
  s.pending = []; s.player.inRome = true; s.player.money = 50_000; s.gameOver = undefined as never;
  return s;
}
const X = (s: GameState): Person => s.people.x1;
const ids = (s: GameState) => s.pending.map((e) => e.eventId);
const textOf = (s: GameState, i = 0) => EVENTS[s.pending[i].eventId].text(s, s.pending[i].ctx);
const labels = (s: GameState) => { const pe = s.pending[0]; return EVENTS[pe.eventId].options.filter((o) => !o.hidden?.(s, pe.ctx)).map((o) => optionLabel(s, o, pe.ctx)); };

describe('the end of a tie is a scene', () => {
  const TIES: [string, (s: GameState) => void][] = [
    ['ex_magister', (s) => { s.sflags.exi_mag = `${s.playerId}|x1`; }],
    ['ex_alumnus', (s) => { s.people[s.playerId].birthYear = s.year - 62; s.flags.pupil_x1 = s.year - 8; }],
    ['ex_patronus', (s) => { s.sflags.dynastOf = 'x1'; s.flags.dynastLedger = 2; }],
    ['ex_inimicus', (s) => { X(s).opinion = -70; X(s).deeds = [{ y: s.year - 3, r: 'You had me struck from the roll', v: -30, to: s.playerId }]; }],
  ];
  for (const [id, tie] of TIES) it(id, () => {
    const s = man('catiline', -60);
    tie(s);
    killPerson(s, X(s), ', of a fever');
    exitusMonthly(s);
    expect(ids(s)).toEqual([id]);
    expect(textOf(s)).toContain(shortName(X(s)));
    expect(labels(s).length).toBeGreaterThanOrEqual(3);
  });

  it('a man he only knew is no scene', () => {
    const s = man('catiline', -60);
    killPerson(s, X(s), ', of a fever');
    exitusMonthly(s);
    expect(ids(s)).toEqual([]);
  });

  it('names what they did together, and differs for a man loved, let go cold and wronged', () => {
    const texts = [35, 0, -40].map((op) => {
      const s = man('catiline', -60);
      s.sflags.exi_mag = `${s.playerId}|x1`;
      X(s).opinion = op;
      if (op < 0) X(s).deeds = [{ y: -65, r: 'You spoke against me in court', v: -25, to: s.playerId }];
      if (op > 0) X(s).deeds = [{ y: -65, r: 'You spoke for me in court', v: 25, to: s.playerId }];
      expect(regardOf(s, X(s))).toBe(op > 0 ? 'loved' : op < 0 ? 'wronged' : 'neglected');
      killPerson(s, X(s), ', of a fever');
      exitusMonthly(s);
      return `${textOf(s)} ${labels(s).join('/')}`;
    });
    expect(new Set(texts).size).toBe(3);
    expect(texts[0]).toContain('In 65 BC you spoke for him in court.');
    expect(texts[2]).toContain('In 65 BC you spoke against him in court.');
    expect(texts[2]).toContain('you wronged him');
  });

  it('two deaths in a month do not come together: the nearer first, the other a month later', () => {
    const s = man('catiline', -60, [him(), him({ id: 'x2', familyId: '@f:Claudius', nomen: 'Claudius', cognomen: 'Pulcher' })]);
    s.sflags.exi_mag = `${s.playerId}|x1`;
    s.sflags.dynastOf = 'x2';
    killPerson(s, s.people.x2, ', of a fever');
    killPerson(s, X(s), ', of a fever');
    exitusMonthly(s);
    expect(ids(s)).toEqual(['ex_magister']);
    s.pending = [];
    s.stats.monthsPlayed++;
    exitusMonthly(s);
    expect(ids(s)).toEqual(['ex_patronus']);
    s.pending = [];
    exitusMonthly(s);
    expect(ids(s)).toEqual([]);
  });

  it('all of it is his own, and goes with him', () => {
    for (const p of ['exi_', 'ver_']) expect(HIS_PREFIXES).toContain(p);
    expect(HIS_SPREFIXES).toContain('exi_');
  });
});

describe('the turning points', () => {
  const tried = (role: 'defendant' | 'prosecutor', charge = 'repetundae') => {
    const s = man('catiline', -60);
    s.player.trial = { id: 't', charge, prosecutorId: role === 'defendant' ? 'x1' : s.playerId, defendantId: role === 'defendant' ? s.playerId : 'x1', month: s.month, year: s.year, playerRole: role, strength: 40, prepared: 0 };
    return s;
  };
  it('his own verdict has an evening, either way; a civil suit has none', () => {
    const seen = new Set<string>();
    for (let k = 1; k < 40; k++) {
      const s = tried('defendant');
      s.rng = k * 7919;
      const r = resolveTrial(s, 'self');
      const id = r.won ? 'ver_absolvo' : 'ver_damno';
      expect(ids(s)).toContain(id);
      expect(EVENTS[id].valid!(s, s.pending.find((e) => e.eventId === id)!.ctx)).toBe(true);
      seen.add(id);
    }
    expect(seen.size).toBe(2);
    const c = tried('defendant', 'civil');
    resolveTrial(c, 'self');
    expect(ids(c).filter((x) => x.startsWith('ver_'))).toEqual([]);
  });
  it('a man condemned in his absence sits up in no house in Rome', () => {
    for (let k = 1; k < 20; k++) {
      const s = tried('defendant');
      s.player.inRome = false;
      s.rng = k * 7919;
      resolveTrial(s, 'self');
      expect(ids(s)).not.toContain('ver_damno');
    }
  });
  it('the fall of his great man is a scene, once, and ends the account', () => {
    const s = man('catiline', -60);
    s.sflags.dynastOf = 'x1';
    exileNpc(s, X(s));
    versuraeMonthly(s);
    expect(ids(s)).toEqual(['ver_ruina']);
    expect(s.sflags.dynastOf).toBeUndefined();
    const op = X(s).opinion;
    resolveEvent(s, 0);
    expect(X(s).opinion).toBeGreaterThan(op);
    s.pending = [];
    versuraeMonthly(s);
    expect(ids(s)).toEqual([]);
  });
  it('his master rides in triumph', () => {
    const s = man('catiline', -60);
    noteTriumph(s, X(s));
    expect(ids(s)).toEqual([]); // a stranger's triumph is news
    s.sflags.exi_mag = `${s.playerId}|x1`;
    noteTriumph(s, X(s));
    noteTriumph(s, X(s));
    expect(ids(s)).toEqual(['ver_triumphus']);
  });
  it('the Ides, for Caesar\'s own man, and for nobody else', () => {
    const make = () => man('catiline', -44, [him(JULIUS)], { month: 2 });
    const a = make();
    X(a).opinion = 0;
    noteIdes(a, X(a));
    expect(ids(a)).toEqual([]);
    const s = make();
    s.sflags.dynastOf = 'x1';
    killPerson(s, X(s), ', stabbed');
    noteIdes(s, X(s));
    exitusMonthly(s);
    expect(ids(s)).toEqual(['ver_idus']); // and no second scene of the same death
  });
  it('the mountain, for a man with something on the bay', () => {
    const s = man('nero', 79, [], { month: 7 });
    s.player.properties = []; s.player.acquaintances = [];
    versuraeMonthly(s);
    expect(ids(s)).toEqual([]);
    expect(s.log.filter((l) => l.text.startsWith('Vesuvius erupts')).length).toBe(1);
    const t = man('nero', 79, [], { month: 7 });
    t.player.properties = [{ id: 'p', type: 'villa' } as never];
    expect(onTheBay(t)).toBe('villa');
    versuraeMonthly(t);
    expect(ids(t)).toEqual(['ver_vesuvius']);
    expect(textOf(t)).toContain('Baiae');
  });
  it('the civil war speaks of what he owes to either man', () => {
    const s = man('catiline', -49, [him(JULIUS)], { era: 'civil_war' });
    s.sflags.cwRebel = 'x1';
    X(s).opinion = 0;
    expect(owesEither(s)).toBe('');
    s.sflags.dynastOf = 'x1'; s.flags.dynastLedger = -2;
    expect(owesEither(s)).toContain('you owe him two good turns');
    expect(EVENTS.civil_war.text(s, {})).toContain('you owe him two good turns');
  });
});

describe('a line that names a man is told where he is as history had him', () => {
  /** A man no history knows holds the throne in the last years of the Republic. */
  const off = (y: number) => {
    const s = man('catiline', y, [him()], { era: 'principate', princepsId: 'x1' });
    X(s).offices.push({ office: 'princeps', year: y - 2 });
    return s;
  };
  it('Philippi and Antony are not named where a fictional man rules', () => {
    const s = off(-40);
    expect(offScriptRuler(s)).toBeTruthy();
    const line = FOREIGN_NEWS.find((n) => /Philippi|Brutus and Cassius/.test(n.text))!;
    expect(line).toBeDefined();
    expect(namesHold(s, line.text)).toBe(false);
    expect(namesHold(s, 'A letter on Antony\'s orders')).toBe(false);
    expect(namesHold(s, 'The river has frozen')).toBe(true);
  });
  it('the frontier record keeps its princes to their own history', () => {
    const s = off(-19);
    expect(princeless(s, 'Agrippa takes the Cantabrian strongholds')).toBe(true);
    expect(princeless(s, 'The Cantabri are beaten')).toBe(false);
  });
  it('no baths are named for an emperor who never reigned', () => {
    const s = man('nero', 85, [him({ hist: 'titus', alive: false })]);
    X(s).offices = [];
    expect(bathName(s)).toBe('the Baths of Nero');
  });
});

describe('the defects', () => {
  it('6: a battle told after its war is over still names the enemy', () => {
    const s = man('nero', 70);
    s.world.wars = [];
    s.player.soldier = { province: 'gallia_transalpina', legion: 'XXI Rapax', rank: 0, bond: 50, comrades: ['Vitalis'], wounds: 0, since: 60 } as never;
    s.pending = [{ eventId: 'soldier_fight', ctx: { hw: 'batavi', ch: 'cerialis', war: 'gone', name: 'Julius Civilis and the Batavians' } }];
    const v = stageView(s, s.pending[0]);
    expect(v).toBeDefined();
    expect(v!.against).not.toBe('Robbers of the road');
  });
  it('7, 8: the last battle of a war names its general, and is fought before the log says how the war ended', () => {
    let days = 0;
    for (const seed of [1, 2, 3, 4]) { if (days) break; // which man lives to see the last battle is a matter of dice
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Lucilius', background: 'miles', seed, scenario: 'nero' } as never);
    const sol = structuredClone(s.player.soldier!);
    for (let m = 0; m < 6 * 12 && !s.gameOver; m++) {
      if (!s.player.soldier) { s.player.soldier = structuredClone(sol); s.player.inRome = false; player(s).exiled = false; delete s.sflags.capt; } // he stays in the line, whatever his answers bring him
      s.people[s.playerId].health = 95; s.player.stress = 5;
      if (s.player.soldier) { s.player.soldier.province = s.year < 72 ? 'gallia_transalpina' : 'syria'; s.player.soldier.wounds = 0; }
      cleanPending(s);
      for (let g = 0; s.pending.length && g < 20 && !s.gameOver; g++) {
        const pe = s.pending[0];
        if (/^soldier_(fight|battle)$/.test(pe.eventId) && pe.ctx.hw) { // a named day is told as soldier_battle
          days++;
          const v = stageView(s, pe)!;
          expect(v.against).not.toBe('Robbers of the road');
          if (pe.ctx.ch === 'cerialis') expect(JSON.stringify([pe.ctx, v])).toContain('Cerialis');
          expect(s.log.filter((l) => l.year === s.year && l.month === s.month && /^The war against .*(Civilis|Jewish|Judaea)/.test(l.text)).map((l) => l.text)).toEqual([]);
        }
        const i = EVENTS[pe.eventId].options.findIndex((o) => !o.blocked?.(s, pe.ctx) && !o.hidden?.(s, pe.ctx));
        resolveEvent(s, Math.max(0, i)); cleanPending(s);
      }
      endMonth(s);
    }
    }
    expect(days).toBeGreaterThan(0);
  }, 120_000);
  it('30: Cicero\'s note does not know of Catiline\'s plans once the year is over', () => {
    const s = man('catiline', -62), bio = 'Consul this year, and the greatest speaker in Rome. He knows Catiline is planning something.';
    expect(bioLine(s, 'cicero', bio) ?? '').not.toContain('Catiline');
    s.year = -63;
    expect(bioLine(s, 'cicero', bio)).toContain('Consul this year');
  });
  it('31: the great man does not send a freedman to a pupil of fifteen years', () => {
    const s = man('catiline', -52, [him(JULIUS)]);
    const c = { pid: 'x1' };
    X(s).opinion = 5;
    expect(EVENTS.dynast_offer.text(s, c)).toContain('freedman');
    s.sflags.exi_mag = `${s.playerId}|x1`;
    X(s).opinion = 60;
    expect(EVENTS.dynast_offer.text(s, c)).not.toContain('freedman');
    expect(EVENTS.dynast_offer.title(s, c)).toContain('Asks You Himself');
  });
  it('31: a man who has been consul says no more "When I stand"', () => {
    const s = man('catiline', -52);
    const p = Object.values(s.people).find((q) => q.alive && q.gender === 'm' && natureOf(q) === 'driven' && s.year - q.birthYear >= 30 && q.familyId !== s.playerFamilyId && q.id !== s.princepsId && !q.exiled);
    expect(p).toBeDefined();
    p!.opinion = 60;
    p!.offices = [{ office: 'consul', year: -59 }];
    for (let y = -58; y < -40; y++) { s.year = y; expect(saysText(s, p!) ?? '').not.toMatch(/When I stand|rise together/); }
  });
  it('42: no quaestors past sixty, and no two praetors of one name', () => {
    const s = man('catiline', -60);
    s.stats.monthsPlayed = 36;
    const old = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.hist).slice(0, 12);
    for (const p of old) { p.birthYear = -125; p.offices = []; p.currentOffice = undefined; p.exiled = false; p.ambition = 1; }
    for (const id of runElection(s, 'quaestor', -60, false).winners) expect(-59 - s.people[id].birthYear).toBeLessThanOrEqual(60);
    const [a, b] = old;
    Object.assign(b, { nomen: a.nomen, cognomen: 'Bibulus' }); a.cognomen = 'Bibulus';
    expect(collegeBarred(s, 'praetor', -60, b.id, [a.id])).toBe(true);
  });
  it('what is between two people reads as plain sentences', () => {
    const s = man('catiline', -60);
    addOpinion(X(s), 12, 'You became one of my men');
    expect(sharedLines(s, X(s))).toContain('ou became one of his men.');
    expect(player(s).alive).toBe(true);
  });
});
