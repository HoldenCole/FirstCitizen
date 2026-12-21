// R419: the war you voted comes home. Rome's war breaks your guest-friend's house; the hostages of your own hard peace
// sit at your table; the chief's son you raised leads the next war, or holds his people back (engine/belliReditus.ts,
// with hooks in hostage.ts).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import '../src/engine/belliReditus';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { DUX, HOLD, HOSPES_TO, LEAVE, OBSES, OUT, SPARE, WAIT, belliReditusMonthly, myWar, outOdds, parleyOdds, spareOdds } from '../src/engine/belliReditus';
import { foreignOf, foreignView } from '../src/engine/foreignState';
import type { GameState, War } from '../src/engine/types';

type Ctx = Record<string, string | number>;
const YEAR = 55; // the Germans have no king over them (Vannius driven out in AD 50, Civilis not yet risen); Parthia has its King of Kings
const GERMANS = 'the Germans across the Rhine';

function base(seed: number): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Aemilius', background: 'nobilis', seed, scenario: 'nero' });
  s.pending = [];
  s.year = YEAR;
  s.world.wars = [];
  const pc = s.people[s.playerId];
  pc.birthYear = YEAR - 45;
  pc.senator = true;
  pc.exiled = false;
  s.player.inRome = true; s.player.command = undefined;
  s.player.money = 100_000; s.player.influence = 60;
  for (const id of ['germans', 'parthia']) { const f = foreignOf(s, id); delete f.friend; f.you = 0; }
  delete s.sflags.hostage; delete s.sflags.hostageHome; delete s.sflags.bellumProv;
  return s;
}
function war(s: GameState, id: string, name = GERMANS, province = 'gallia_transalpina'): War {
  const w: War = { id, name, province, enemyStrength: 40, startedYear: s.year, progress: 0, severity: 1 };
  s.world.wars.push(w);
  return w;
}
const month = (s: GameState) => { s.stats.monthsPlayed++; belliReditusMonthly(s); };
const queued = (s: GameState, id: string) => s.pending.filter((p) => p.eventId === id);
const you = (s: GameState, id: string) => foreignView(s, id)?.you ?? 0;
/** Months until the scene is queued (clearing nothing else), or -1. */
function until(s: GameState, id: string, max: number): number {
  for (let m = 1; m <= max; m++) { month(s); if (queued(s, id).length) return m; }
  return -1;
}
/** A guest-friend among the Germans, Rome at war with them: the month his scene is queued, with its ctx. */
function hospes(seed: number, mine = false): { s: GameState; c: Ctx } {
  const s = base(seed);
  foreignOf(s, 'germans').friend = 'Segimundus';
  if (mine) s.sflags.bellumProv = `gallia_transalpina|${YEAR}`;
  war(s, 'w1');
  expect(until(s, 'belli_hospes', HOSPES_TO + 1)).toBeGreaterThan(0);
  return { s, c: queued(s, 'belli_hospes')[0].ctx };
}

describe('R419: the war breaks your guest-friend\'s house', () => {
  it('comes once for each war on his court, a few months after it begins', () => {
    const s = base(1);
    foreignOf(s, 'germans').friend = 'Segimundus';
    war(s, 'w1');
    const m = until(s, 'belli_hospes', 12);
    expect(m).toBeGreaterThanOrEqual(2);
    expect(m).toBeLessThanOrEqual(HOSPES_TO + 1);
    const c = queued(s, 'belli_hospes')[0].ctx;
    expect(c.wid).toBe('w1');
    expect(EVENTS.belli_hospes.valid!(s, c)).toBe(true);
    // he is spared and stays your guest-friend: the same war does not bring the scene again
    EVENTS.belli_hospes.options[1].effect(s, c);
    s.pending = [];
    for (let i = 0; i < 24; i++) { month(s); expect(queued(s, 'belli_hospes')).toHaveLength(0); }
    // the next war on his court is a new occasion
    s.world.wars = [];
    foreignOf(s, 'germans').friend = 'Segimundus';
    war(s, 'w2');
    expect(until(s, 'belli_hospes', 12)).toBeGreaterThan(0);
    expect(queued(s, 'belli_hospes')[0].ctx.wid).toBe('w2');
  });

  it('never comes beside another scene before its wait, and never twice at once', () => {
    const s = base(2);
    foreignOf(s, 'germans').friend = 'Segimundus';
    war(s, 'w1');
    s.pending = [{ eventId: 'some_other_scene', ctx: {} }, { eventId: 'and_another', ctx: {} }];
    for (let i = 0; i < 24; i++) month(s);
    expect(queued(s, 'belli_hospes')).toHaveLength(0);
    s.pending = [{ eventId: 'some_other_scene', ctx: {} }];
    month(s); // long past its time, it comes beside one other scene
    expect(queued(s, 'belli_hospes')).toHaveLength(1);
    for (let i = 0; i < 6; i++) month(s);
    expect(queued(s, 'belli_hospes')).toHaveLength(1);
  });

  it('a war you moved yourself has its own words, and only when bellumProv names it', () => {
    const { s, c } = hospes(3, true);
    expect(myWar(s, 'w1')).toBe(true);
    expect(c.mine).toBe(1);
    expect(EVENTS.belli_hospes.text(s, c)).toContain('your own motion');
    expect(EVENTS.belli_hospes.options[0].hint!(s, c)).toContain(`${OUT.regardMine}`.replace('-', '−'));
    const other = hospes(4).c;
    expect(other.mine).toBe(0);
    const t = hospes(4);
    expect(EVENTS.belli_hospes.text(t.s, t.c)).not.toContain('your own motion');
    // a motion of another year is another war
    const s2 = base(5);
    foreignOf(s2, 'germans').friend = 'Segimundus';
    s2.sflags.bellumProv = `gallia_transalpina|${YEAR - 1}`;
    war(s2, 'w1');
    expect(until(s2, 'belli_hospes', 8)).toBeGreaterThan(0);
    expect(queued(s2, 'belli_hospes')[0].ctx.mine).toBe(0);
    // the heir is not told his father's war was his
    const s3 = base(6);
    foreignOf(s3, 'germans').friend = 'Segimundus';
    s3.sflags.bellumProv = `gallia_transalpina|${YEAR}`;
    war(s3, 'w1');
    month(s3);
    s3.player.generation++;
    delete s3.sflags.bellumProv;
    expect(until(s3, 'belli_hospes', 8)).toBeGreaterThan(0);
    expect(queued(s3, 'belli_hospes')[0].ctx.mine).toBe(0);
  });

  it('bringing him out: money, odds, clients and regard as the hint says', () => {
    let won = 0, lost = 0;
    for (let seed = 10; seed < 40; seed++) {
      for (const mine of [false, true]) {
        const { s, c } = hospes(seed, mine);
        const opt = EVENTS.belli_hospes.options[0];
        expect(opt.blocked!(s, c)).toBeNull();
        const hint = opt.hint!(s, c);
        const p = outOdds(s, c);
        expect(hint).toContain('−4,000 denarii');
        expect(hint).toContain(`${Math.round(p * 100)}%`);
        expect(hint).toContain(`clients +${OUT.clients}`);
        const loss = mine ? OUT.regardMine : OUT.regard;
        expect(hint).toContain(`their regard for you −${-loss}`);
        const t = structuredClone(s);
        const money = t.player.money, clients = t.player.clients, hist = t.player.houseHistory.length, y0 = you(t, 'germans');
        const out = opt.effect(t, c);
        expect(t.player.money).toBe(money - OUT.cost);
        expect(foreignView(t, 'germans')!.friend).toBeUndefined();
        expect(you(t, 'germans')).toBe(y0 + loss);
        expect(out).toContain('−4,000 denarii');
        if (t.player.clients > clients) {
          won++;
          expect(t.player.clients).toBe(clients + OUT.clients);
          expect(t.player.houseHistory.length).toBe(hist + 1);
          expect(t.player.houseHistory.at(-1)).toContain('Segimundus');
        } else {
          lost++;
          expect(out).toContain('put to death');
          expect(t.player.houseHistory.length).toBe(hist);
        }
      }
    }
    expect(won).toBeGreaterThan(0);
    expect(lost).toBeGreaterThan(0);
    // blocked without the silver
    const { s, c } = hospes(41);
    s.player.money = OUT.cost - 1;
    expect(EVENTS.belli_hospes.options[0].blocked!(s, c)).toContain('4,000');
  });

  it('a letter to the general: influence at stated odds; the spared house raises their regard after the peace', () => {
    let spared = 0, burned = 0;
    for (let seed = 50; seed < 80; seed++) {
      const { s, c } = hospes(seed);
      const opt = EVENTS.belli_hospes.options[1];
      const hint = opt.hint!(s, c);
      expect(hint).toContain(`Influence −${SPARE.influence}`);
      expect(hint).toContain(`${Math.round(spareOdds(s) * 100)}%`);
      expect(hint).toContain(`their regard for you +${SPARE.peaceRegard}`);
      const t = structuredClone(s);
      const inf = t.player.influence, y0 = you(t, 'germans');
      opt.effect(t, c);
      expect(t.player.influence).toBe(inf - SPARE.influence);
      expect(you(t, 'germans')).toBe(y0);
      expect(foreignView(t, 'germans')!.friend).toBe('Segimundus');
      t.pending = [];
      t.world.wars = []; // the peace
      month(t);
      if (t.sflags.brSpared_germans === undefined && you(t, 'germans') === y0 + SPARE.peaceRegard) spared++;
      else { burned++; expect(you(t, 'germans')).toBe(y0); }
    }
    expect(spared).toBeGreaterThan(0);
    expect(burned).toBeGreaterThan(0);
  });

  it('in your own command it is your order: certain, and the legions lose their plunder', () => {
    const { s, c } = hospes(81);
    s.player.command = { province: 'gallia_transalpina', legions: 2, loyalty: 60, untilYear: YEAR + 2, extorted: 0 };
    const opt = EVENTS.belli_hospes.options[1];
    const hint = opt.hint!(s, c);
    expect(hint).toContain('Certain');
    expect(hint).toContain(`legion loyalty −${-SPARE.loyalty}`);
    s.player.influence = 0;
    expect(opt.blocked!(s, c)).toBeNull();
    const t = structuredClone(s);
    const out = opt.effect(t, c);
    expect(t.player.command!.loyalty).toBe(60 + SPARE.loyalty);
    expect(t.player.influence).toBe(0);
    expect(out).toContain(`legion loyalty −${-SPARE.loyalty} (now ${60 + SPARE.loyalty})`);
    expect(t.sflags.brSpared_germans).toBe('w1|Segimundus');
  });

  it('leaving him to his own people: driven out by chiefs, put to death by a king; regard and dignitas as stated', () => {
    for (const mine of [false, true]) {
      const { s, c } = hospes(90, mine);
      const opt = EVENTS.belli_hospes.options[2];
      const hint = opt.hint!(s, c);
      expect(hint).toContain('driven out');
      const loss = mine ? LEAVE.regardMine : LEAVE.regard;
      expect(hint).toContain(`their regard for you −${-loss}`);
      if (mine) expect(hint).toContain(`dignitas −${-LEAVE.dignitasMine}`);
      else expect(hint).not.toContain('dignitas');
      const t = structuredClone(s);
      const y0 = you(t, 'germans'), dig = t.people[t.playerId].dignitas;
      opt.effect(t, c);
      expect(foreignView(t, 'germans')!.friend).toBeUndefined();
      expect(you(t, 'germans')).toBe(y0 + loss);
      expect(t.people[t.playerId].dignitas).toBe(mine ? Math.max(0, dig + LEAVE.dignitasMine) : dig);
    }
    // a king's court: the King of Kings puts him to death
    const s = base(91);
    foreignOf(s, 'parthia').friend = 'Monaeses';
    war(s, 'p1', 'Parthian raiders', 'syria');
    expect(until(s, 'belli_hospes', 8)).toBeGreaterThan(0);
    const c = queued(s, 'belli_hospes')[0].ctx;
    expect(c.pid).toBe('parthia');
    expect(EVENTS.belli_hospes.options[2].hint!(s, c)).toContain('put to death');
  });

  it('the scene gives way when its premise goes: the friend gone, the war over', () => {
    const { s, c } = hospes(95);
    const t = structuredClone(s);
    delete foreignOf(t, 'germans').friend;
    expect(EVENTS.belli_hospes.valid!(t, c)).toBe(false);
    const u = structuredClone(s);
    u.world.wars = [];
    expect(EVENTS.belli_hospes.valid!(u, c)).toBe(false);
    // no scene for a friend who is the king himself
    const k = base(96);
    foreignOf(k, 'parthia').friend = 'King Vardanes';
    war(k, 'p1', 'Parthian raiders', 'syria');
    for (let i = 0; i < 12; i++) month(k);
    expect(queued(k, 'belli_hospes')).toHaveLength(0);
  });
});

describe('R419: the hostages of your hard peace sit at your table', () => {
  const peace = (s: GameState, kind: 'easy' | 'hard', by: string) => { s.sflags.peace_germans = `${s.year}|${kind}|${by}`; };
  it('a hard peace of your own sends one to your house within 18 months', () => {
    for (let seed = 100; seed < 112; seed++) {
      const s = base(seed);
      peace(s, 'hard', s.playerId);
      const m = until(s, 'war_hostage', OBSES.to + 2);
      expect(m).toBeGreaterThanOrEqual(OBSES.from);
      expect(m).toBeLessThanOrEqual(OBSES.to + 1);
      const p = queued(s, 'war_hostage');
      expect(p).toHaveLength(1);
      expect(p[0].ctx.why).toBe('peace');
      expect(p[0].ctx.pid).toBe('germans');
      const text = EVENTS.war_hostage.text(s, p[0].ctx);
      expect(text).toMatch(/peace you made|your own terms/);
      expect(text).not.toContain('By custom he goes to Rome');
      // once for that peace
      s.pending = [];
      for (let i = 0; i < 24; i++) { month(s); expect(queued(s, 'war_hostage')).toHaveLength(0); }
    }
  });
  it('an easy peace, another man\'s peace, or a hostage already in your house sends none', () => {
    const easy = base(120); peace(easy, 'easy', easy.playerId);
    const other = base(121); peace(other, 'hard', 'someone_else');
    const full = base(122); peace(full, 'hard', full.playerId); full.sflags.hostage = 'Flavus';
    for (const s of [easy, other, full]) {
      for (let i = 0; i < 24; i++) month(s);
      expect(queued(s, 'war_hostage')).toHaveLength(0);
    }
  });
  it('the boy who came with the peace is kept as the war\'s boy is', () => {
    const s = base(123);
    peace(s, 'hard', s.playerId);
    until(s, 'war_hostage', OBSES.to + 2);
    const c = queued(s, 'war_hostage')[0].ctx;
    const out = EVENTS.war_hostage.options[0].effect(s, c);
    expect(out).toContain('room beside your sons');
    expect(s.sflags.hostage).toBe(String(c.name));
    expect(s.sflags.hostagePid).toBe('germans');
  });
});

describe('R419: the chief\'s son you took leads the next war', () => {
  const home = (s: GameState, way: 'friend' | 'turned', raised = 'son') => {
    s.sflags.hostageHome = `${way}|Segimer|germans|Cheruscan|chief|${raised}`;
    s.flags.hostageHomeGen = s.player.generation;
  };
  it('the turned hostage is named at the head of his people\'s next war, which is stronger by the stated amount', () => {
    const s = base(200);
    home(s, 'turned');
    const w = war(s, 'w1');
    month(s);
    const lines = s.log.filter((l) => l.text.includes('Segimer, who grew up in your house'));
    expect(lines).toHaveLength(1);
    expect(lines[0].text).toContain('he knows how a legion marches');
    expect(lines[0].text).toContain(`(their strength +${DUX.strength}, now ${40 + DUX.strength})`);
    expect(w.enemyStrength).toBe(40 + DUX.strength);
    for (let i = 0; i < 12; i++) month(s);
    expect(s.log.filter((l) => l.text.includes('Segimer, who grew up in your house'))).toHaveLength(1);
    expect(w.enemyStrength).toBe(40 + DUX.strength);
    expect(queued(s, 'belli_dux')).toHaveLength(0); // you do not command there
  });
  it('a war already under way, another people\'s war, or the heir\'s life brings nothing', () => {
    const old = base(201); home(old, 'turned'); const w0 = war(old, 'w1'); w0.startedYear = YEAR - 1;
    const other = base(202); home(other, 'turned'); const w1 = war(other, 'p1', 'Parthian raiders', 'syria');
    const heir = base(203); home(heir, 'turned'); heir.player.generation++; const w2 = war(heir, 'w1');
    for (const [s, w] of [[old, w0], [other, w1], [heir, w2]] as const) {
      month(s);
      expect(w.enemyStrength).toBe(40);
      expect(s.log.some((l) => l.text.includes('Segimer, who grew up in your house'))).toBe(false);
    }
  });
  it('commanding in that province: parley at stated odds, or fight him for a certain gain', () => {
    const s = base(204);
    home(s, 'turned', 'son');
    s.player.command = { province: 'gallia_transalpina', legions: 2, loyalty: 60, untilYear: YEAR + 2, extorted: 0 };
    const w = war(s, 'w1');
    month(s);
    expect(queued(s, 'belli_dux')).toHaveLength(1);
    const c = queued(s, 'belli_dux')[0].ctx;
    expect(EVENTS.belli_dux.valid!(s, c)).toBe(true);
    const parley = EVENTS.belli_dux.options[0];
    const p = parleyOdds(s, c);
    const hint = parley.hint!(s, c);
    expect(hint).toContain(`${Math.round(p * 100)}%`);
    expect(hint).toContain(`the enemy's strength −${-DUX.parleyStrength}`);
    expect(hint).toContain(`the war +${DUX.parleyWar}`);
    expect(hint).toContain(`dignitas −${-DUX.parleyDignitas}`);
    let talked = 0, refused = 0;
    for (let i = 0; i < 40; i++) {
      const t = structuredClone(s);
      t.rng = (s.rng + i * 7919) >>> 0;
      const tw = t.world.wars[0], dig = t.people[t.playerId].dignitas;
      parley.effect(t, c);
      if (tw.progress > 0) {
        talked++;
        expect(tw.enemyStrength).toBe(w.enemyStrength + DUX.parleyStrength);
        expect(tw.progress).toBe(DUX.parleyWar);
        expect(t.people[t.playerId].dignitas).toBe(dig);
      } else {
        refused++;
        expect(tw.enemyStrength).toBe(w.enemyStrength);
        expect(t.people[t.playerId].dignitas).toBe(Math.max(0, dig + DUX.parleyDignitas));
      }
    }
    expect(talked).toBeGreaterThan(0);
    expect(refused).toBeGreaterThan(0);
    const fight = EVENTS.belli_dux.options[1];
    expect(fight.hint!(s, c)).toContain(`the enemy's strength −${-DUX.fightStrength}`);
    const t = structuredClone(s);
    fight.effect(t, c);
    expect(t.world.wars[0].enemyStrength).toBe(w.enemyStrength + DUX.fightStrength);
    expect(t.player.command!.loyalty).toBe(60 + DUX.fightLoyalty);
    // once for that war, and gone when the command is
    s.pending = [];
    for (let i = 0; i < 6; i++) month(s);
    expect(queued(s, 'belli_dux')).toHaveLength(0);
    const u = structuredClone(s);
    u.player.command = undefined;
    expect(EVENTS.belli_dux.valid!(u, c)).toBe(false);
  });
  it('a hostage who went home a friend holds his people back at the stated rate', () => {
    const s0 = base(300);
    home(s0, 'friend');
    const att0 = foreignOf(s0, 'germans').attitude;
    war(s0, 'w1');
    let held = 0;
    const N = 600;
    for (let i = 0; i < N; i++) {
      const s = structuredClone(s0);
      s.rng = (1 + i * 2654435761) >>> 0;
      month(s);
      const w = s.world.wars[0];
      if (w.progress > 0) {
        held++;
        expect(w.progress).toBe(HOLD.war);
        expect(foreignView(s, 'germans')!.attitude).toBe(Math.min(100, att0 + HOLD.attitude));
        expect(s.log.at(-1)!.text).toContain('holds his own people back');
      } else {
        expect(foreignView(s, 'germans')!.attitude).toBe(att0);
        expect(s.log.at(-1)!.text).toContain('could not hold');
      }
      // one roll for each war
      const lines = s.log.length;
      month(s);
      expect(s.log.length).toBe(lines);
    }
    expect(Math.abs(held / N - HOLD.chance)).toBeLessThan(0.07);
  });
  it('the friend gone home is not given the guest-friend scene for his own people\'s war', () => {
    const s = base(301);
    home(s, 'friend');
    foreignOf(s, 'germans').friend = 'Segimer';
    war(s, 'w1');
    for (let i = 0; i < 4 + HOSPES_TO + WAIT; i++) month(s);
    expect(queued(s, 'belli_hospes')).toHaveLength(0);
  });
});
