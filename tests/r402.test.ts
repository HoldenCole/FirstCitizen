// R402: war by the vote of the Roman people. The consul in office, in Rome (or Caesar), moves war on a power on a
// Roman frontier, which the Senate and the centuries carry or vote down at odds he is shown (Caesar's will is certain),
// or moves to renew a friendship with a power at peace with Rome, paid for by the treasury (engine/bellum.ts).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import '../src/engine/bellum';
import { createNewGame } from '../src/engine/newgame';
import { ACTIONS, actionShown, performAction } from '../src/engine/actions';
import { AMICITIA, REFUSED, WAR, amicitiaGifts, declareWar, refuseWar, warFronts, warOdds, warParts, warSeverity, warStanding, warTargets } from '../src/engine/bellum';
import { MAX_WARS, foreignMonthly } from '../src/engine/foreign';
import { atWarWithRome, foreignOf, powersNow } from '../src/engine/foreignState';
import { POWER_DEFS, footingIn, type PowerDef } from '../src/data/powers';
import { assignCommand } from '../src/engine/military';
import { addYears, player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const WAR_ID = 'bellum_indicere', AMI_ID = 'amicitia_renew';
const act = (id: string) => ACTIONS.find((a) => a.id === id)!;
const opts = (s: GameState, id: string) => act(id).arg!.options(s);

function start(scenario: string, seed: number): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Aurelius', background: 'nobilis', seed, scenario } as never);
  const pc = player(s);
  pc.birthYear = s.year - 42;
  pc.senator = true;
  pc.dignitas = 50;
  s.player.inRome = true;
  s.player.command = undefined;
  s.pending = [];
  s.player.actionsLeft = 3;
  s.world.wars = [];
  s.world.stability = 60;
  s.world.treasury = 5_000_000;
  return s;
}
const consul = (scenario = 'social', seed = 3): GameState => { const s = start(scenario, seed); player(s).currentOffice = 'consul'; return s; };
const caesar = (scenario = 'trajan', seed = 3): GameState => { const s = start(scenario, seed); s.princepsId = s.playerId; player(s).currentOffice = 'princeps'; return s; };
/** A power Rome could fight now: on a frontier, at peace with Rome, with a province open to the war (R500: Caesar's
 *  will needs no raid to answer, engine/bellum.ts warTargets; a consul's motion keeps to the raid's frontiers). */
const openFront = (s: GameState): PowerDef => warFronts(s).find((d) => !atWarWithRome(s, d.id) && warTargets(s, d).length > 0)!;

describe('R402: war by the vote of the Roman people', () => {
  it('only the consul in office in Rome, or Caesar, sees the two motions', () => {
    const s = consul();
    for (const id of [WAR_ID, AMI_ID]) expect(actionShown(s, act(id)), id).toBe(true);
    player(s).currentOffice = 'praetor';
    for (const id of [WAR_ID, AMI_ID]) expect(actionShown(s, act(id)), id).toBe(false);
    player(s).currentOffice = 'consul';
    s.player.inRome = false;
    expect(actionShown(s, act(WAR_ID))).toBe(false);
    s.player.inRome = true;
    player(s).exiled = true;
    expect(actionShown(s, act(WAR_ID))).toBe(false);
    player(s).exiled = false;
    player(s).alive = false;
    expect(actionShown(s, act(AMI_ID))).toBe(false);
    // under the emperors a consul moves nothing: only Caesar
    const e = start('trajan', 3);
    player(e).currentOffice = 'consul';
    expect(e.princepsId).not.toBe(e.playerId);
    for (const id of [WAR_ID, AMI_ID]) expect(actionShown(e, act(id)), id).toBe(false);
    const c = caesar();
    for (const id of [WAR_ID, AMI_ID]) expect(actionShown(c, act(id)), id).toBe(true);
  });

  it('the war picker offers only standing powers with a war name on a Roman frontier, and says why one is closed', () => {
    for (const [sc, mk] of [['gracchi', consul], ['social', consul], ['catiline', consul], ['trajan', caesar]] as const) {
      const s = mk(sc, 5);
      const os = opts(s, WAR_ID);
      expect(os.length, sc).toBeGreaterThan(0);
      const standing = new Set(powersNow(s).map((d) => d.id));
      for (const o of os) {
        const def = POWER_DEFS[o.value];
        expect(standing.has(def.id), `${sc} ${def.id}`).toBe(true);
        expect(def.warName, `${sc} ${def.id}`).toBeTruthy();
        if (!o.disabled) expect(warTargets(s, def).length, `${sc} ${def.id}`).toBeGreaterThan(0);
        else expect(o.disabled).toMatch(/^[A-Z].*\.$/);
        expect(o.detail).toBeTruthy();
      }
      // a people Rome already fights is closed, with the reason, and choosing it costs nothing
      const def = openFront(s);
      expect(def, sc).toBeTruthy();
      s.world.wars.push({ id: 'wx', name: def.warName!, province: warTargets(s, def)[0].id, enemyStrength: 50, startedYear: s.year, progress: 0, severity: 2 });
      const o = opts(s, WAR_ID).find((x) => x.value === def.id)!;
      expect(o.disabled).toContain('at war');
      const left = s.player.actionsLeft;
      expect(performAction(s, WAR_ID, def.id)).toBe(o.disabled);
      expect(s.player.actionsLeft).toBe(left);
      expect(s.world.wars.length).toBe(1);
      // the friendship picker offers every standing power, and closes the one at war
      const fo = opts(s, AMI_ID);
      expect(fo.map((x) => x.value).sort()).toEqual([...standing].sort());
      expect(fo.find((x) => x.value === def.id)!.disabled).toContain('at war');
    }
  });

  it('war is closed while Rome fights as many wars as it can, with the count', () => {
    const s = consul();
    const def = openFront(s);
    for (let i = 0; i < MAX_WARS; i++) s.world.wars.push({ id: `w${i}`, name: 'Rebel slaves', province: `nowhere${i}`, enemyStrength: 40, startedYear: s.year, progress: 0, severity: 1 });
    expect(act(WAR_ID).blocked!(s)).toContain(`${MAX_WARS} wars`);
    expect(performAction(s, WAR_ID, def.id)).toContain(`${MAX_WARS} wars`);
  });

  it('the odds stay within 5–90% and follow the parts the player is shown; Caesar\'s will is certain', () => {
    const s = consul();
    const def = openFront(s);
    const f = foreignOf(s, def.id);
    const pc = player(s);
    f.attitude = -100; pc.stats.oratory = 25;
    expect(warOdds(s, def.id)).toBe(0.9);
    f.attitude = 100; pc.stats.oratory = 0;
    for (let i = 0; i < 4; i++) s.world.wars.push({ id: `w${i}`, name: 'Rebel slaves', province: `nowhere${i}`, enemyStrength: 40, startedYear: s.year, progress: 0, severity: 1 });
    s.world.stability = 30;
    expect(warOdds(s, def.id)).toBe(0.05);
    s.world.wars = [{ id: 'w0', name: 'Rebel slaves', province: 'nowhere', enemyStrength: 40, startedYear: s.year, progress: 0, severity: 1 }];
    s.world.stability = 50;
    f.attitude = -40; pc.stats.oratory = 6;
    pc.traits = [];
    const friend = ['ally', 'client', 'friend'].includes(footingIn(def, s.year)) ? 0.3 : 0;
    expect(warOdds(s, def.id)).toBeCloseTo(Math.min(0.9, Math.max(0.05, 0.3 + 0.2 + 0.1 - 0.1 - friend)), 6);
    const p = warParts(s, def.id);
    expect([p.base, p.hate, p.oratory, p.wars, p.unrest]).toEqual([0.3, 0.2, 0.1, -0.1, 0]);
    // every option's detail states its odds
    const o = opts(s, WAR_ID).find((x) => x.value === def.id)!;
    expect(o.detail).toContain(`Odds ${Math.round(warOdds(s, def.id) * 100)}%`);
    expect(act(WAR_ID).odds!(s, def.id)).toBe(warOdds(s, def.id));
    const c = caesar();
    expect(warOdds(c, openFront(c).id)).toBe(1);
  });

  it('a war carried is a war under the power\'s name in a frontier province, and moves the numbers as the picker said', () => {
    const s = consul();
    const def = openFront(s);
    const f = foreignOf(s, def.id);
    f.attitude = -30; f.you = 10; f.might = 50;
    const pc = player(s);
    const dig = pc.dignitas, opt = s.player.standing.optimates;
    const targets = warTargets(s, def).map((p) => p.id);
    const st = warStanding(s, def);
    const detail = opts(s, WAR_ID).find((x) => x.value === def.id)!.detail!;
    expect(detail).toContain('their attitude to Rome −30 → −60');
    expect(detail).toContain('their regard for you 10 → −10');
    expect(detail).toContain(`dignitas +${WAR.dignitas}`);
    expect(detail).toContain('stability −4');
    const text = declareWar(s, def);
    const war = s.world.wars.find((w) => w.name === def.warName)!;
    expect(war).toBeTruthy();
    expect(targets).toContain(war.province);
    expect(war.severity).toBe(warSeverity(50));
    expect(war.severity).toBe(2);
    expect(war.enemyStrength).toBeGreaterThanOrEqual(20);
    expect(f.attitude).toBe(WAR.att);
    expect(f.you).toBe(-10);
    expect(pc.dignitas).toBe(dig + WAR.dignitas);
    expect(s.player.standing.optimates).toBe(opt + st);
    expect(s.world.stability).toBe(56);
    expect(text).toContain('−30 → −60');
    expect(text).toContain('their regard for you −20');
    expect(text).toContain(`+${WAR.dignitas} Dignitas`);
    expect(text).toContain('stability −4');
    expect(text).not.toMatch(/(^|[\s(])-\d/);
    const line = s.log.find((l) => l.kind === 'war' && l.text.includes('Bellona'));
    expect(line?.text).toContain(def.people);
    expect(s.sflags.bellumProv).toBe(`${war.province}|${s.year}`);
    // foreign.ts follows it under the power's name, to its peace
    s.flags.foreignYear = s.year;
    foreignMonthly(s);
    expect(s.sflags[`fw_${def.id}`]?.split('|')[0]).toBe(war.id);
    // a court already sworn against Rome stays where it is
    const t = consul('social', 4);
    const d2 = openFront(t);
    foreignOf(t, d2.id).attitude = -80;
    expect(declareWar(t, d2)).toContain('their attitude to Rome stays −80');
    expect(foreignOf(t, d2.id).attitude).toBe(-80);
  });

  it('the Optimates favour a just war and murmur at an unjust one', () => {
    const s = consul();
    const any = Object.values(POWER_DEFS)[0];
    for (const def of [...warFronts(s), any]) {
      const fo = footingIn(def, s.year);
      expect(warStanding(s, def), `${def.id} ${fo}`).toBe(['ally', 'client', 'friend'].includes(fo) ? WAR.unjust : ['hostile', 'wary', 'war'].includes(fo) ? WAR.just : 0);
    }
  });

  it('a motion voted down costs dignitas, and the court hears that Rome debated war on it', () => {
    const s = consul();
    const def = openFront(s);
    const f = foreignOf(s, def.id);
    f.attitude = 0; f.you = 5;
    const dig = player(s).dignitas;
    const text = refuseWar(s, def);
    expect(s.world.wars.length).toBe(0);
    expect(player(s).dignitas).toBe(dig + REFUSED.dignitas);
    expect(f.attitude).toBe(REFUSED.att);
    expect(f.you).toBe(5 + REFUSED.you);
    expect(text).toContain('−2 Dignitas');
    expect(text).toContain('their attitude to Rome −10, their regard for you −10');
    expect(text.charAt(0)).toMatch(/[A-Z]/);
  });

  it('in the Republic the motion is carried or voted down at the odds shown, once a year', () => {
    let carried = 0, refused = 0;
    const base = consul();
    const def = openFront(base);
    foreignOf(base, def.id).attitude = 0;
    player(base).stats.oratory = 12;
    player(base).traits = [];
    const p = warOdds(base, def.id);
    expect(p).toBeGreaterThan(0.1);
    expect(p).toBeLessThan(0.9);
    for (let i = 0; i < 40; i++) {
      const s: GameState = structuredClone(base);
      s.rng = (base.rng + i * 7919) | 0;
      const dig = player(s).dignitas;
      const text = performAction(s, WAR_ID, def.id);
      expect(s.player.actionsLeft).toBe(2);
      expect(s.flags.bellumYear).toBe(s.year);
      if (s.world.wars.some((w) => w.name === def.warName)) {
        carried++;
        expect(player(s).dignitas).toBe(dig + WAR.dignitas);
      } else {
        refused++;
        expect(player(s).dignitas).toBe(dig + REFUSED.dignitas);
        expect(text).toContain('Rome debated war on them');
      }
      // once a year: closed until next January, and trying again costs nothing
      expect(act(WAR_ID).blocked!(s)).toContain('once this year');
      expect(performAction(s, WAR_ID, def.id)).toContain('once this year');
      expect(s.player.actionsLeft).toBe(2);
      s.year = addYears(s.year, 1);
      expect(act(WAR_ID).blocked!(s)).toBeNull();
    }
    expect(carried).toBeGreaterThan(0);
    expect(refused).toBeGreaterThan(0);
  });

  it('Caesar wills war: certain, applauded, and no vote is taken', () => {
    const s = caesar();
    const def = openFront(s);
    expect(def).toBeTruthy();
    const text = performAction(s, WAR_ID, def.id);
    expect(s.world.wars.some((w) => w.name === def.warName)).toBe(true);
    expect(text).toMatch(/applaud/);
    expect(text).not.toMatch(/\bvot(e|es|ed|ing)\b/i);
    expect(act(WAR_ID).gain!(s)).not.toMatch(/\bvot(e|es|ed|ing)\b/i);
    expect(s.sflags.bellumProv).toBeUndefined();
    const line = s.log.find((l) => l.kind === 'war' && l.text.includes('Bellona'))!;
    expect(line.text).not.toMatch(/\bvot(e|es|ed|ing)\b/i);
  });

  it('a friendship renewed: the treasury pays, the court warms, the Optimates (or Caesar\'s glory) answer, once a year', () => {
    const s = consul();
    const def = powersNow(s).find((d) => !atWarWithRome(s, d.id))!;
    const f = foreignOf(s, def.id);
    f.attitude = 90; f.you = 0;
    const g = amicitiaGifts(s, def.id);
    expect(g).toBeGreaterThanOrEqual(4000);
    expect(g).toBeLessThanOrEqual(16000);
    const t0 = s.world.treasury, opt = s.player.standing.optimates, dig = player(s).dignitas;
    const detail = opts(s, AMI_ID).find((x) => x.value === def.id)!.detail!;
    expect(detail).toContain('Their attitude to Rome 90 → 100');
    expect(detail).toContain('their regard for you 0 → 10');
    const text = performAction(s, AMI_ID, def.id);
    expect(s.world.treasury).toBe(t0 - g);
    expect(f.attitude).toBe(100);
    expect(f.you).toBe(AMICITIA.you);
    expect(s.player.standing.optimates).toBe(opt + AMICITIA.optimates);
    expect(player(s).dignitas).toBe(dig);
    expect(text).toContain(`${g.toLocaleString('en-US')} denarii`);
    expect(text).toContain('their attitude to Rome +10');
    expect(act(AMI_ID).blocked!(s)).toContain('this year already');
    s.year = addYears(s.year, 1);
    expect(act(AMI_ID).blocked!(s)).toBeNull();
    // an empty treasury cannot pay the gifts
    s.world.treasury = 1000;
    expect(act(AMI_ID).blocked!(s)).toContain('treasury cannot pay');
    expect(opts(s, AMI_ID).every((o) => !!o.disabled)).toBe(true);
    // under the emperors it is Caesar's own glory
    const c = caesar();
    const d2 = powersNow(c).find((d) => !atWarWithRome(c, d.id))!;
    const cd = player(c).dignitas, co = c.player.standing.optimates;
    const ct = performAction(c, AMI_ID, d2.id);
    expect(player(c).dignitas).toBe(cd + AMICITIA.dignitas);
    expect(c.player.standing.optimates).toBe(co);
    expect(ct).toMatch(/applauds/);
    expect(ct).not.toMatch(/\bvot(e|es|ed|ing)\b/i);
  });

  it('the consul who carried a war draws its province at the end of his year', () => {
    const s = consul();
    const def = openFront(s);
    declareWar(s, def);
    const war = s.world.wars.find((w) => w.name === def.warName)!;
    s.year = addYears(s.year, 1);
    player(s).currentOffice = undefined;
    s.pending = [];
    assignCommand(s, 'consul');
    const lot = s.pending.find((e) => e.eventId === 'province_lots')!;
    expect(lot.ctx.drawn).toBe(war.province);
    expect(s.sflags.bellumProv).toBeUndefined();
    // a mark left from an older year draws nothing for him
    const t = consul('social', 9);
    t.sflags.bellumProv = `${war.province}|${addYears(t.year, -3)}`;
    assignCommand(t, 'consul');
    expect(t.sflags.bellumProv).toBeUndefined();
  });

  it('every text across the ages reads whole: capitals after a stop, true minus signs, nothing out of its years', () => {
    const bad: string[] = [];
    const check = (s: GameState, where: string, text: string | undefined) => {
      if (!text) return;
      if (/[.!?]\s+[a-z][a-z]+\b/.test(text)) bad.push(`${where} lowercase: ${text}`);
      if (/\bundefined\b|\bNaN\b|\[object Object\]|\bnull\b|\bInfinity\b/.test(text)) bad.push(`${where} broken: ${text}`);
      if (/\b(the|a|an|of|to|and|his|her|in|is|was|for|with|on|at|by)\s+\1\b/i.test(text)) bad.push(`${where} doubled: ${text}`);
      if (/(^|[\s(])-\d/.test(text)) bad.push(`${where} hyphen minus: ${text}`);
      if (s.year < -31 && /\bemperors?\b/i.test(text)) bad.push(`${where} emperor: ${text}`);
      if (s.year < -27 && /\bAugustus\b/.test(text)) bad.push(`${where} Augustus: ${text}`);
      if (asCaesarState(s) && /\bvot(e|es|ed|ing)\b/i.test(text)) bad.push(`${where} a vote under Caesar: ${text}`);
    };
    const asCaesarState = (s: GameState) => s.princepsId === s.playerId;
    let carried = 0;
    const lives: [string, (sc: string, seed: number) => GameState][] = [['hannibal', consul], ['gracchi', consul], ['social', consul], ['catiline', consul], ['nero', caesar], ['trajan', caesar], ['decius', caesar], ['constantine', caesar]];
    for (const [sc, mk] of lives) {
      for (const seed of [1, 2]) {
        const s = mk(sc, seed);
        for (const id of [WAR_ID, AMI_ID]) {
          const a = act(id);
          check(s, `${sc} ${id} name`, `${a.name}. ${a.desc}`);
          check(s, `${sc} ${id} gain`, a.gain!(s));
          for (const o of a.arg!.options(s)) { check(s, `${sc} ${id} label`, o.label); check(s, `${sc} ${id} detail`, o.detail); check(s, `${sc} ${id} closed`, o.disabled); }
        }
        const def = warFronts(s).find((d) => !atWarWithRome(s, d.id) && warTargets(s, d).length > 0);
        if (def) {
          carried++;
          const t: GameState = structuredClone(s);
          check(s, `${sc} war carried`, declareWar(s, def));
          for (const l of s.log.slice(-3)) check(s, `${sc} war log`, l.text);
          if (!asCaesarState(t)) check(t, `${sc} war voted down`, refuseWar(t, def));
        }
        const p = powersNow(s).find((d) => !atWarWithRome(s, d.id));
        if (p) check(s, `${sc} friendship`, performAction(s, AMI_ID, p.id));
      }
    }
    expect(bad).toEqual([]);
    expect(carried).toBeGreaterThanOrEqual(12);
  });

  it('reading the motions changes nothing and draws no dice', () => {
    for (const s of [consul(), caesar()]) {
      openFront(s) && foreignOf(s, openFront(s).id);
      const before = JSON.stringify(s);
      for (const id of [WAR_ID, AMI_ID]) {
        const a = act(id);
        a.visible!(s); a.blocked!(s); a.gain!(s); a.odds?.(s); a.desc.trim();
        for (const o of a.arg!.options(s)) { a.odds?.(s, o.value); expect(o.label.charAt(0)).toMatch(/[A-Z]/); expect(o.detail!.charAt(0)).toMatch(/[A-Z]/); }
        expect(a.gain!(s)).not.toMatch(/(^|[\s(])-\d/);
      }
      expect(JSON.stringify(s)).toBe(before);
    }
  });
});
