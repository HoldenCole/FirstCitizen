// QA 25: battles were decided before you chose. A strong army's odds stop at 95%, and every answer to the crisis of the day
// printed that cap ("then victory 95%, otherwise 95%"). Now each answer trades something besides the odds, and says so; the
// reserve has its name for its age; and each scene is told one of several ways, never the same way twice running.
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { assignCommand, commandTitle, fightBattle, giveCommand, legionLosses, publicProvince, TACTICS, type Conduct, type Tactic } from '../src/engine/military';
import { armyAge, beginBattle, CAPTIVE_PRICE, CRISES, DEPLOYS, DRILL, foeOf, LEAD, RESERVE, reserveOf } from '../src/engine/battle';
import { PRICE } from '../src/engine/urbsCapta';
import { shortName } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

interface Setup { name?: string; prov?: string; year?: number; martial?: number; strength?: number; seed?: number; staff?: number }
function atWar(o: Setup = {}): GameState {
  const prov = o.prov ?? 'gallia_transalpina';
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: o.seed ?? 3, scenario: 'gracchi' });
  if (o.year !== undefined) s.year = o.year;
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 40;
  pc.stats.martial = o.martial ?? 12;
  pc.offices.push({ office: 'praetor', year: s.year - 3 });
  s.world.wars = [{ id: 'wx', name: o.name ?? 'the Cimbri', province: prov, enemyStrength: o.strength ?? 40, startedYear: s.year, progress: 0, severity: 2 }];
  s.pending = [];
  giveCommand(s, 'consul', prov, { years: 3 });
  s.pending = [];
  const cmd = s.player.command!;
  cmd.staff = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.id !== s.playerId).slice(0, o.staff ?? 2).map((p) => p.id);
  cmd.campaign!.advance = 60;
  cmd.loyalty = 50;
  return s;
}
const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s));

/** Fight to the crisis of the day: the first ground, then the tactic. */
function toCrisis(s: GameState, tactic = 1) {
  s.pending = [];
  beginBattle(s);
  if (s.pending[0].eventId === 'battle') resolveEvent(s, 0); // later battles skip ground that cannot change the odds (r565)
  const deploy = s.pending[0];
  resolveEvent(s, tactic);
  return { deploy, crisis: s.pending[0] };
}
function scene(s: GameState) {
  const pe = s.pending[0];
  const ev = EVENTS[pe.eventId];
  const opts = ev.options.filter((o) => !o.hidden?.(s, pe.ctx));
  return { title: ev.title(s, pe.ctx), text: ev.text(s, pe.ctx), labels: opts.map((o) => optionLabel(s, o, pe.ctx)), hints: opts.map((o) => o.details?.(s, pe.ctx) ?? o.hint?.(s, pe.ctx) ?? '') };
}

describe('the crisis of the day at the cap of the odds', () => {
  it('says the day is won whatever you do, and every answer states a different cost', () => {
    const s = atWar({ martial: 18, strength: 20 });
    const { crisis } = toCrisis(s);
    expect(crisis.eventId).toBe('battle_crisis');
    const sc = scene(s);
    expect(sc.text).toMatch(/whatever you do \(95% on every choice\): the question is what it costs/);
    expect(sc.hints).toHaveLength(4);
    expect(new Set(sc.hints).size).toBe(4);
    const all = sc.hints.join('\n');
    // the old collapse: the same number on both branches of a gamble
    expect(all).not.toMatch(/then victory|otherwise 95%|otherwise victory 95%/);
    const [reserve, lead, flank, drill] = sc.hints;
    expect(reserve).toMatch(/strength −3 in every legion, win or lose/);
    expect(reserve).toMatch(/the war \+22–38 instead of \+16–32, enemy strength −9 instead of −6/);
    expect(lead).toMatch(/\d+% you are killed/);
    expect(lead).toMatch(/legion loyalty \+4 more/);
    expect(flank).toMatch(/^Victory 95% either way\. \d+% he gets round in time/);
    expect(flank).toMatch(/[\d,]+ captives sold to the dealers \(\+[\d,]+ denarii\)/);
    expect(flank).toMatch(/25% he falls with his horsemen/);
    expect(drill).toMatch(/half the losses \(each legion −1–5 strength if you win, −5–11 if you lose\)/);
    expect(drill).toMatch(/dignitas \+10 instead of \+20/);
  });

  it('keeps the options in the order the bots and the war tests rely on', () => {
    const s = atWar();
    toCrisis(s);
    const { labels } = scene(s);
    expect(labels[0]).toMatch(/reserve|guard/i);
    expect(labels[1].startsWith('Take the standard')).toBe(true);
    expect(labels[2]).toMatch(/round their flank/);
    expect(labels[3]).toBe('Hold, and trust the drill.');
  });

  it('does not promise to break an enemy who is down to his last men (strength 10 is the floor)', () => {
    const s = atWar({ martial: 18, strength: 14 });
    toCrisis(s);
    const [reserve, , , drill] = scene(s).hints;
    // the reserve's pursuit (−9) and the usual (−6) both stop at 10: only the war's progress differs
    expect(reserve).not.toMatch(/enemy strength/);
    expect(reserve).toMatch(/the war \+22–38 instead of \+16–32$/);
    expect(drill).toMatch(/the war \+10–26 instead of \+16–32, enemy strength −3 instead of −4, dignitas/);
    s.pending = [];
    beginBattle(s);
    resolveEvent(s, 0);
    expect(scene(s).hints[1]).toMatch(/^\d+% victory, before the crisis of the day; dignitas \+20, the war \+16–32, enemy strength −4, each legion/);
  });

  it('shows the real odds, and no verdict, when the answers differ', () => {
    const s = atWar({ martial: 6, strength: 60 });
    toCrisis(s);
    const { text, hints } = scene(s);
    expect(text).not.toMatch(/whatever you do/);
    expect(hints[2]).toMatch(/^\d+% he gets round in time: victory \d+%, and if you win, .*; otherwise victory \d+%, and 25% he falls/);
  });
});

describe('what each answer trades: the same battle, the same dice', () => {
  /** a won day against the Cimbri on the hills, fought four ways from one state */
  function fourWays(): Record<string, { s: GameState; text: string; won: boolean }> & { base: GameState } {
    for (let seed = 1; seed < 40; seed++) {
      const base = atWar({ martial: 18, strength: 30, seed });
      const cmd = base.player.command!;
      cmd.imperatorSalute = true; // no salute to muddy the glory
      cmd.battle = { grounds: ['hills'], ground: 'hills', tactic: 'steady' };
      const ways: Record<string, Conduct> = { none: {}, reserve: RESERVE, drill: DRILL, lead: LEAD };
      const out: Record<string, { s: GameState; text: string; won: boolean }> = {};
      for (const [k, c] of Object.entries(ways)) {
        const s = clone(base);
        const r = fightBattle(s, 'steady', 0, c);
        out[k] = { s, ...r };
      }
      if (out.none.won) return Object.assign(out, { base });
    }
    throw new Error('no won day in 40 seeds');
  }
  const str = (s: GameState) => s.player.command!.roster!.map((l) => l.strength);

  it('the reserve spends 3 strength in every legion and runs the beaten enemy down', () => {
    const r = fourWays();
    expect(r.reserve.won).toBe(true);
    const w = (s: GameState) => s.world.wars[0];
    expect(w(r.reserve.s).progress).toBe(w(r.none.s).progress + RESERVE.pursuit!);
    expect(w(r.base).enemyStrength - w(r.reserve.s).enemyStrength).toBe(9);
    expect(w(r.base).enemyStrength - w(r.none.s).enemyStrength).toBe(6);
    str(r.reserve.s).forEach((x, i) => expect(x).toBe(str(r.none.s)[i] - RESERVE.spent!));
    expect(r.reserve.text).toMatch(/Your legions lose \d+ men in a hundred on average \(strength −\d+\)/);
  });

  it('the drill halves the losses and lets the enemy get away with half the glory', () => {
    const r = fourWays();
    const lost = (s: GameState) => str(r.base).map((x, i) => x - str(s)[i]);
    lost(r.drill.s).forEach((x, i) => expect(x).toBe(Math.round(lost(r.none.s)[i] / 2)));
    expect(r.drill.s.world.wars[0].progress).toBe(r.none.s.world.wars[0].progress - 6);
    expect(r.base.world.wars[0].enemyStrength - r.drill.s.world.wars[0].enemyStrength).toBe(3);
    const dig = (s: GameState) => s.people[s.playerId].dignitas - r.base.people[r.base.playerId].dignitas;
    expect(dig(r.none.s)).toBe(20);
    expect(dig(r.drill.s)).toBe(10);
  });

  it('your own sword wins the legions\' regard, win or lose', () => {
    const r = fourWays();
    expect(r.lead.s.player.command!.loyalty).toBe(r.none.s.player.command!.loyalty + LEAD.loyalty!);
    expect(r.lead.s.world.wars[0].progress).toBe(r.none.s.world.wars[0].progress);
  });

  it('a won battle costs a charge more men than a camp, as the deployment says', () => {
    expect(legionLosses(true, TACTICS.aggressive.spread)).toEqual([3, 14]);
    expect(legionLosses(true, TACTICS.steady.spread)).toEqual([2, 9]);
    expect(legionLosses(true, TACTICS.cautious.spread)).toEqual([1, 5]);
  });

  it('the losses each legion suffers stay inside the ranges the hints print', () => {
    const cases: [Tactic, Conduct][] = [['steady', {}], ['aggressive', RESERVE], ['cautious', DRILL], ['aggressive', DRILL]];
    for (const [t, c] of cases) {
      for (const won of [true, false]) {
        const [lo, hi] = legionLosses(won, TACTICS[t].spread, c);
        let min = Infinity, max = -Infinity, n = 0;
        const base = atWar({ martial: won ? 18 : 1, strength: won ? 10 : 100 });
        base.player.command!.battle = { grounds: ['hills'], ground: 'hills', tactic: t };
        for (let seed = 1; seed <= 400; seed++) {
          const s = clone(base);
          s.rng = seed * 7919;
          const before = str(s);
          if (fightBattle(s, t, 0, c).won !== won) continue;
          str(s).forEach((x, i) => { const d = before[i] - x - (c.spent ?? 0); min = Math.min(min, d); max = Math.max(max, d); n++; });
        }
        expect(n).toBeGreaterThan(50);
        expect(min).toBeGreaterThanOrEqual(lo);
        expect(max).toBeLessThanOrEqual(hi);
        expect([min, max]).toEqual([lo, hi]);
      }
    }
  });

  it('the drill\'s hint states the glory the event gives', () => {
    for (let seed = 1; seed < 30; seed++) {
      const s = atWar({ martial: 18, strength: 15, seed });
      s.player.command!.imperatorSalute = true;
      toCrisis(s);
      const hint = scene(s).hints[3];
      const said = Number(/dignitas \+(\d+) instead/.exec(hint)![1]);
      const before = s.people[s.playerId].dignitas;
      const out = resolveEvent(s, 3);
      if (!/Your share of the plunder/.test(out)) continue;
      expect(s.people[s.playerId].dignitas - before).toBe(said);
      return;
    }
    throw new Error('no won day');
  });

  it('the flank march sells its captives at the dealers\' price', () => {
    expect(CAPTIVE_PRICE).toBe(PRICE);
  });
});

describe('the army\'s words by age', () => {
  it('sends in the triarii only in the legion of maniples', () => {
    const a = atWar({ year: -150 });
    expect(armyAge(a)).toBe('manipular');
    expect(reserveOf(a).label).toMatch(/triarii/);
    // Marius takes the landless into the ranks in 107 BC: from then on the legion fights in cohorts
    expect(reserveOf(atWar({ year: -108 })).label).toMatch(/triarii/);
    for (const year of [-107, -77]) expect(reserveOf(atWar({ year })).label).toBe('Send in the reserve: the cohorts of the third line.');
    const b = atWar({ year: -60 });
    expect(armyAge(b)).toBe('cohort');
    expect(reserveOf(b).label).toMatch(/cohorts of the third line/);
    expect(reserveOf(b).label).not.toMatch(/triari/);
    const c = atWar({ year: 340, name: 'the Goths', prov: 'dacia' });
    expect(armyAge(c)).toBe('late');
    expect(reserveOf(c).label).toMatch(/comitatenses/);
    c.princepsId = c.playerId;
    expect(reserveOf(c).label).toMatch(/scholae/);
  });

  it('no triarii, hastati, principes or maniples after Marius or in AD 340, and no cohorts before him', () => {
    const MANIPULAR = /triari|hastati|principes|velites|maniple/i;
    for (const [year, name, prov, banned] of [[340, 'the Goths', 'dacia', MANIPULAR], [-77, 'Sertorius and the Spanish rebels', 'hispania_citerior', MANIPULAR], [-150, 'the Lusitanians', 'hispania_ulterior', /cohort/i]] as const) {
      for (let seed = 1; seed <= 6; seed++) {
        const s = atWar({ year, name, prov, seed });
        s.pending = [];
        beginBattle(s);
        const seen: string[] = [];
        for (const pick of [0, 1]) { const sc = scene(s); seen.push(sc.text, ...sc.labels, ...sc.hints); resolveEvent(s, pick); }
        const sc = scene(s);
        seen.push(sc.text, ...sc.labels, ...sc.hints, resolveEvent(s, seed % 4 === 2 ? 0 : seed % 4));
        for (const line of seen) expect(line).not.toMatch(banned);
      }
    }
  });
});

describe('each scene told several ways', () => {
  function campaign(o: Setup, battles: number) {
    const s = atWar(o);
    s.flags.priceNext = 1e9; // the crisis itself, not the scene of the day's price that may take its place (tests/r559)
    const crises: string[] = [], deploys: string[] = [], texts: string[] = [];
    for (let i = 0; i < battles; i++) {
      const cmd = s.player.command!;
      cmd.loyalty = 50;
      cmd.campaign!.advance = 60;
      for (const l of cmd.roster ?? []) l.strength = 100;
      const w = s.world.wars[0];
      w.progress = 0;
      w.enemyStrength = 40;
      const { deploy, crisis } = toCrisis(s);
      deploys.push(String(deploy.ctx.v));
      crises.push(String(crisis.ctx.v));
      texts.push(EVENTS.battle_crisis.text(s, crisis.ctx));
      resolveEvent(s, i % 2 ? 3 : 0);
    }
    return { s, crises, deploys, texts };
  }

  it('chooses the telling when the scene is queued, and never tells it the same way twice running', () => {
    const { crises, deploys } = campaign({ name: 'the Cimbri' }, 16);
    for (const k of crises) expect(CRISES.some((t) => t.key === k)).toBe(true);
    for (const k of deploys) expect(DEPLOYS.some((t) => t.key === k)).toBe(true);
    for (let i = 1; i < crises.length; i++) expect(crises[i]).not.toBe(crises[i - 1]);
    for (let i = 1; i < deploys.length; i++) expect(deploys[i]).not.toBe(deploys[i - 1]);
    expect(new Set(crises).size).toBeGreaterThanOrEqual(8);
    expect(new Set(deploys).size).toBeGreaterThanOrEqual(4);
  });

  it('names the enemy\'s people and, when you have a staff, one of your legates', () => {
    const { s, texts } = campaign({ name: 'the Cimbri' }, 12);
    expect(texts.some((t) => /The Cimbri|the Cimbri/.test(t))).toBe(true);
    const staff = (s.player.command!.staff ?? []).map((id) => shortName(s.people[id]));
    expect(texts.some((t) => staff.some((n) => t.includes(`Your legate ${n}`)))).toBe(true);
    expect(texts.join('\n')).not.toMatch(/\bthe the\b|undefined|NaN/);
  });

  it('fits the telling to the people: no chanting wedges for the Persians, no pikes for King Decebalus', () => {
    const persians = campaign({ name: 'the Persians', prov: 'syria', year: 300 }, 14);
    for (const k of [...persians.crises, ...persians.deploys]) expect(['host_wedge', 'host_dead', 'host_mass', 'host_boasts']).not.toContain(k);
    const dacians = campaign({ name: 'King Decebalus of Dacia', prov: 'dacia', year: 101 }, 10);
    for (const k of [...dacians.crises, ...dacians.deploys]) expect(k).not.toMatch(/^pikes_(push|wings|gaps|level|hedge|hired|step|elephants|beasts)$/);
    const hannibal = campaign({ name: 'Hannibal of Carthage', prov: 'italia', year: -217 }, 12);
    expect(hannibal.crises).toContain('host_punic');
    expect(hannibal.deploys).toContain('host_punic_d');
  });

  it('draws no dice when the scene is shown', () => {
    const s = atWar();
    toCrisis(s);
    const rng = s.rng;
    const a = scene(s);
    const b = scene(s);
    expect(b).toEqual(a);
    expect(s.rng).toBe(rng);
  });
});

describe('the enemy\'s name in a sentence', () => {
  it('starts a sentence with a capital when the envoys\' treaty is sworn', () => {
    const s = atWar({ name: 'the Lusitanians', prov: 'hispania_ulterior' });
    s.pending = [{ eventId: 'enemy_envoys', ctx: { war: 'wx' } }];
    expect(resolveEvent(s, 0)).toMatch(/in the old way\. The Lusitanians are at peace with Rome\./);
  });

  it('reads as a plural people whatever the war is called', () => {
    expect(foeOf('the Cimbri')).toBe('the Cimbri');
    expect(foeOf('Numidian raiders')).toBe('the Numidian raiders');
    expect(foeOf('Rebel slaves')).toBe('the rebel slaves');
    expect(foeOf('the slave army of Spartacus')).toBe('the slaves of Spartacus');
    expect(foeOf('Hannibal of Carthage')).toBe('the men of Hannibal of Carthage');
    expect(foeOf('Sertorius and the Spanish rebels')).toBe('Sertorius and the Spanish rebels');
    const s = atWar({ name: 'Rebel slaves', prov: 'sicilia' });
    s.pending = [{ eventId: 'enemy_envoys', ctx: { war: 'wx' } }];
    expect(scene(s).title).toBe('Envoys from the rebel slaves');
    expect(scene(s).text).toMatch(/envoys of the rebel slaves\./);
  });
});

describe('the provinces under the emperors', () => {
  function lots(year: number, rank: 'praetor' | 'consul', seeds = 25): string[] {
    const out: string[] = [];
    for (let seed = 1; seed <= seeds; seed++) {
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' });
      s.year = year;
      s.world.wars = [];
      s.pending = [];
      assignCommand(s, rank);
      const pe = s.pending.find((e) => e.eventId === 'province_lots');
      if (pe) out.push(String(pe.ctx.drawn), ...(pe.ctx.alt ? [String(pe.ctx.alt)] : []));
    }
    return out;
  }

  it('never puts Egypt in a senator\'s lot, and from 27 BC draws only among the Senate\'s provinces', () => {
    expect(lots(-29, 'praetor')).not.toContain('aegyptus');
    expect(lots(-29, 'consul')).not.toContain('aegyptus');
    const praetors = lots(-22, 'praetor');
    expect(praetors.length).toBeGreaterThan(0);
    for (const p of praetors) expect(['sicilia', 'sardinia', 'hispania_ulterior', 'macedonia', 'gallia_transalpina']).toContain(p);
    for (const p of lots(-22, 'consul')) expect(['asia', 'africa']).toContain(p);
    for (const p of lots(30, 'praetor')) expect(['sicilia', 'hispania_ulterior', 'gallia_transalpina']).toContain(p); // Sardinia the emperor's from AD 6, Macedonia AD 15-44
    expect(publicProvince('aegyptus', -20)).toBe(false);
    expect(publicProvince('syria', 50)).toBe(false);
  });

  it('draws no lot for the emperor himself, nor for anyone from AD 284', () => {
    expect(lots(330, 'praetor', 5)).toEqual([]);
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 2, scenario: 'gracchi' });
    s.year = 50;
    s.princepsId = s.playerId;
    s.pending = [];
    assignCommand(s, 'consul');
    expect(s.pending.some((e) => e.eventId === 'province_lots')).toBe(false);
  });

  it('gives each age its titles: proconsul and propraetor, the Princeps\' legate, and the late empire\'s dux and comes', () => {
    const at = (year: number) => { const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 2, scenario: 'gracchi' }); s.year = year; return s; };
    expect(commandTitle(at(-60), 'praetor', 'hispania_ulterior')).toBe('propraetor');
    expect(commandTitle(at(-60), 'consul', 'syria')).toBe('proconsul');
    expect(commandTitle(at(50), 'praetor', 'macedonia')).toBe('proconsul');
    expect(commandTitle(at(50), 'consul', 'syria')).toMatch(/legatus Augusti pro praetore/);
    expect(commandTitle(at(50), 'consul', 'asia', { imperial: true })).toBe('proconsul'); // whoever named him (Tacitus, Annals 3.35)
    expect(commandTitle(at(330), 'praetor', 'hispania_ulterior')).toBe('dux');
    expect(commandTitle(at(330), 'consul', 'pannonia', { imperial: true })).toBe('comes rei militaris');
    expect(commandTitle(at(330), 'consul', 'africa')).toBe('proconsul');
    const s = at(330);
    s.world.wars = [];
    const text = giveCommand(s, 'praetor', 'hispania_ulterior');
    expect(text).toMatch(/^You set out for Hispania Ulterior as dux with 2 legions/);
    expect(text).not.toMatch(/propraetor|legate/);
  });
});
