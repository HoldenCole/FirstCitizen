import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { foreignOf } from '../src/engine/foreignState';
import * as fx from '../src/engine/effects';
import { CLERK, EVIDENCE, GOLD, PROVED, REGARD, RISK, goldFor, jugurthaMonthly } from '../src/engine/jugurtha';
import type { GameState } from '../src/engine/types';

const game = (seed = 11): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'gracchi' } as never);
  s.people[s.playerId].traits = []; // a plain man: his temper would add its own stress to the choices (engine/nature.ts)
  return s;
};
/** The month before a stage (the hook runs then, and the scene is seen on the day), at home in Rome, free of posts,
 *  cases and other business. */
function before(s: GameState, year: number, month: number, senator = true): GameState {
  s.year = month === 0 ? year - 1 : year;
  s.month = month === 0 ? 11 : month - 1;
  const pc = s.people[s.playerId];
  pc.senator = senator;
  pc.exiled = false;
  s.player.inRome = true;
  s.player.soldier = undefined;
  s.player.staffPost = undefined;
  s.player.command = undefined;
  s.player.post = undefined;
  s.player.trial = undefined;
  s.player.money = 50_000;
  s.pending = [];
  return s;
}
const lines = (s: GameState) => s.log.map((l) => l.text);
const pendingIds = (s: GameState) => s.pending.map((p) => p.eventId);
const regard = (s: GameState) => foreignOf(s, 'numidia').you ?? 0;
const trialOf = (s: GameState) => s.player.trial;
const hintOf = (s: GameState, id: string, i: number) => EVENTS[id].options[i].hint?.(s, s.pending.find((p) => p.eventId === id)?.ctx ?? {}) ?? '';
const blockedOf = (s: GameState, id: string, i: number) => EVENTS[id].options[i].blocked?.(s, {}) ?? null;
function soldierIn(s: GameState, province: string): void {
  s.player.soldier = { rank: 0, renown: 0, regard: 50, bond: 50, province, campaigns: 0, wounds: 0, enlistedYear: -135, comrades: [], lastFight: 0 };
}
function numantineWar(s: GameState): void {
  if (!s.world.wars.some((w) => w.hist === 'numantia')) s.world.wars.push({ id: 'w_num', name: 'Numantine War', province: 'hispania_citerior', enemyStrength: 60, startedYear: -143, progress: 0, severity: 2, hist: 'numantia' });
}
/** Call the hook up to n times in the same month (the meeting before Numantia is a monthly chance). */
function tries(s: GameState, n = 60): void {
  for (let i = 0; i < n && !s.pending.length; i++) jugurthaMonthly(s);
}

describe('Round 395: Jugurtha\'s gold', () => {
  it('before Numantia he meets only a Roman serving in Hispania Citerior, while the siege lasts', () => {
    const s = before(game(), -134, 5, false);
    soldierIn(s, 'hispania_citerior');
    numantineWar(s);
    tries(s);
    expect(pendingIds(s)).toEqual(['jugurtha_numantia']);
    s.pending = [];
    tries(s);
    expect(s.pending.length, 'once a life').toBe(0);

    const home = before(game(), -134, 5, false);
    numantineWar(home);
    tries(home);
    expect(home.pending.length, 'not at home').toBe(0);
    const elsewhere = before(game(), -134, 5, false);
    soldierIn(elsewhere, 'macedonia');
    numantineWar(elsewhere);
    tries(elsewhere);
    expect(elsewhere.pending.length, 'not in another province').toBe(0);
    const late = before(game(), -131, 5, false);
    soldierIn(late, 'hispania_citerior');
    numantineWar(late);
    tries(late);
    expect(late.pending.length, 'not after the siege').toBe(0);
  });

  it('befriending him, or advising him, does what the hint says', () => {
    const s = before(game(), -134, 5, false);
    soldierIn(s, 'hispania_citerior');
    s.pending = [{ eventId: 'jugurtha_numantia', ctx: {} }];
    expect(hintOf(s, 'jugurtha_numantia', 0)).toContain(`+${REGARD.friend}`);
    const out = resolveEvent(s, 0);
    expect(regard(s)).toBe(REGARD.friend);
    expect(s.flags.jugMet).toBe(1);
    expect(out).toContain(`regard for you +${REGARD.friend}`);

    const t = before(game(), -134, 5, false);
    soldierIn(t, 'hispania_citerior');
    t.pending = [{ eventId: 'jugurtha_numantia', ctx: {} }];
    const d0 = t.people[t.playerId].dignitas;
    expect(hintOf(t, 'jugurtha_numantia', 1)).toBe(`Dignitas +1; the Numidians' regard for you +${REGARD.advice}`);
    resolveEvent(t, 1);
    expect(t.people[t.playerId].dignitas).toBe(d0 + 1);
    expect(regard(t)).toBe(REGARD.advice);
    expect(t.flags.jugMet).toBe(2);
  });

  it('the gold comes once a life to a senator at home; his friend of Numantia is offered more', () => {
    const s = before(game(), -116, 3);
    jugurthaMonthly(s);
    expect(pendingIds(s)).toEqual(['jugurtha_gold']);
    const ctx = s.pending[0].ctx;
    expect(ctx.y).toBe(-116);
    expect(ctx.gold).toBe(goldFor(s));
    expect(ctx.gold).toBe(GOLD.base);
    expect(EVENTS.jugurtha_gold.text(s, ctx)).toContain('Adherbal');
    expect(EVENTS.jugurtha_gold.text(s, ctx)).not.toContain('Numantia');

    const f = before(game(), -116, 3);
    f.flags.jugMet = 1;
    jugurthaMonthly(f);
    const fc = f.pending[0].ctx;
    expect(Number(fc.gold)).toBeGreaterThan(Number(ctx.gold));
    expect(EVENTS.jugurtha_gold.text(f, fc)).toContain('before Numantia');

    // once a life: the next year his money is at work, the same man only hears of it
    s.pending = [];
    before(s, -112, 9);
    jugurthaMonthly(s);
    expect(s.pending.length).toBe(0);
    expect(lines(s).some((t) => t.includes('Cirta has fallen'))).toBe(true);
  });

  it('a man who is not there, or not in the House, gets a dated line', () => {
    const away = before(game(), -116, 3);
    away.player.inRome = false;
    jugurthaMonthly(away);
    expect(away.pending.length).toBe(0);
    const l = away.log.find((x) => x.text.includes('commissioners'));
    expect(l).toBeDefined();
    expect([l!.year, l!.month]).toEqual([-116, 3]);

    const knight = before(game(), -116, 3, false);
    jugurthaMonthly(knight);
    expect(knight.pending.length).toBe(0);
    expect(lines(knight).some((t) => t.includes('Jugurtha has the better half'))).toBe(true);

    const p = before(game(), -110, 0);
    p.player.inRome = false;
    jugurthaMonthly(p);
    const pl = p.log.find((x) => x.text.includes('A city for sale'));
    expect(pl?.text).toContain('Baebius');
    expect([pl!.year, pl!.month]).toEqual([-110, 0]);
  });

  it('taking the gold and speaking for him does what the hint says', () => {
    const s = before(game(), -116, 3);
    jugurthaMonthly(s);
    const g = Number(s.pending[0].ctx.gold);
    const hint = hintOf(s, 'jugurtha_gold', 1);
    expect(hint).toContain(`+${g.toLocaleString('en-US')} denarii`);
    expect(hint).toContain(`bribery exposure +${RISK.spoke}`);
    expect(hint).toContain(`regard for you +${REGARD.gold}`);
    expect(hint).toContain('will care very much'); // who will mind, not what the court will do
    expect(hint).not.toMatch(/evidence|accused/);
    const m0 = s.player.money;
    const b0 = s.player.bribeRisk;
    const o0 = s.player.standing.optimates;
    resolveEvent(s, 1);
    expect(s.player.money).toBe(m0 + g);
    expect(s.player.bribeRisk).toBe(b0 + RISK.spoke);
    expect(s.player.standing.optimates).toBe(Math.min(100, o0 + 2));
    expect(regard(s)).toBe(REGARD.gold);
    expect(s.flags.jugGold).toBe(-116);
    expect(s.flags.jugSpoke).toBe(1);
  });

  it('Jugurtha before the people: a citizen shouts, a senator speaks in the House', () => {
    const s = before(game(), -110, 0, false);
    jugurthaMonthly(s);
    expect(pendingIds(s)).toEqual(['jugurtha_people']);
    expect(blockedOf(s, 'jugurtha_people', 1)).toBeTruthy();
    expect(blockedOf(s, 'jugurtha_people', 2)).toBeTruthy();
    expect(blockedOf(s, 'jugurtha_people', 0)).toBeNull();
    s.player.popularity = 40;
    expect(hintOf(s, 'jugurtha_people', 0)).toBe('Popularity +4');
    const out = resolveEvent(s, 0);
    expect(s.player.popularity).toBe(44);
    expect(out).toContain('A city for sale');

    const sen = before(game(), -110, 0);
    jugurthaMonthly(sen);
    expect(blockedOf(sen, 'jugurtha_people', 0)).toBeTruthy();
    expect(blockedOf(sen, 'jugurtha_people', 3)).toBeTruthy();
    const d0 = sen.people[sen.playerId].dignitas;
    resolveEvent(sen, 1);
    expect(sen.people[sen.playerId].dignitas).toBe(d0 + 2);
    expect(regard(sen)).toBe(REGARD.expel);
  });

  it('the Mamilian court tries only the man who took the gold, and names the law first', () => {
    const s = before(game(), -109, 3);
    s.flags.jugGold = -116;
    jugurthaMonthly(s);
    const t = s.player.trial;
    expect(t?.charge).toBe('maiestas');
    expect(t?.defendantId).toBe(s.playerId);
    expect(t?.playerRole).toBe('defendant');
    expect(t?.strength).toBe(EVIDENCE.gold);
    const pros = s.people[t!.prosecutorId];
    expect(pros.alive && pros.senator && !s.families[pros.familyId].isPlayer).toBe(true);
    const all = lines(s);
    const law = all.findIndex((x) => x.includes('Mamilius'));
    const named = all.findIndex((x) => x.includes('names you before the Mamilian court'));
    expect(law).toBeGreaterThanOrEqual(0);
    expect(named).toBeGreaterThan(law);

    const spoke = before(game(), -109, 3);
    spoke.flags.jugGold = -116;
    spoke.flags.jugSpoke = 1;
    jugurthaMonthly(spoke);
    expect(spoke.player.trial?.strength).toBe(EVIDENCE.spoke);

    const clean = before(game(), -109, 3);
    jugurthaMonthly(clean);
    expect(clean.player.trial).toBeUndefined();
    expect(lines(clean).some((x) => x.includes('Mamilius'))).toBe(true);
    expect(clean.pending.length).toBe(0);
  });

  it('a case already waiting puts the court\'s charge behind it', () => {
    const s = before(game(), -109, 3);
    s.flags.jugGold = -112;
    s.player.trial = { id: 't_x', charge: 'repetundae', prosecutorId: 'nobody', defendantId: s.playerId, playerRole: 'defendant', strength: 30, year: -109, month: 4, prepared: 0 } as GameState['player']['trial'];
    jugurthaMonthly(s);
    expect(trialOf(s)?.charge).toBe('repetundae');
    expect(s.flags.jugCourtDue).toBe(1);
    s.player.trial = undefined;
    s.month = 4;
    jugurthaMonthly(s);
    expect(trialOf(s)?.charge).toBe('maiestas');
    expect(s.flags.jugCourtDue).toBeUndefined();
  });

  it('his friend of Numantia is asked; the answer is a stated gamble, the other ways are certain', () => {
    const mk = () => { const s = before(game(), -109, 3); s.flags.jugMet = 1; s.people[s.playerId].dignitas = 20; jugurthaMonthly(s); return s; };
    const s = mk();
    expect(pendingIds(s)).toEqual(['jugurtha_commission']);
    expect(s.player.trial).toBeUndefined();
    const p = fx.checkChance(s, 'oratory', 10);
    expect(hintOf(s, 'jugurtha_commission', 0)).toContain(`${Math.round(p * 100)}%`);
    expect(hintOf(s, 'jugurtha_commission', 0)).toContain(`evidence ${EVIDENCE.friend}`);

    const m0 = s.player.money;
    const b0 = s.player.bribeRisk;
    resolveEvent(s, 1);
    expect(s.player.money).toBe(m0 - CLERK);
    expect(s.player.bribeRisk).toBe(b0 + RISK.clerk);

    const d = mk();
    resolveEvent(d, 2);
    expect(d.people[d.playerId].dignitas).toBe(18);
    expect(regard(d)).toBe(REGARD.disown);
    expect(d.flags.jugMet).toBe(4);
    expect(d.player.trial).toBeUndefined();

    // a poor speaker who answers for himself is nearly always charged (5% he is believed)
    let charged = 0;
    for (let i = 0; i < 10; i++) {
      const a = mk();
      a.people[a.playerId].stats.oratory = 0;
      a.people[a.playerId].traits = [];
      a.rng = 1000 + i * 7919;
      resolveEvent(a, 0);
      if (a.player.trial) { charged++; expect(a.player.trial.strength).toBe(EVIDENCE.friend); expect(a.player.trial.charge).toBe('maiestas'); }
    }
    expect(charged).toBeGreaterThanOrEqual(7);

    const away = before(game(), -109, 3);
    away.flags.jugMet = 1;
    away.player.inRome = false;
    jugurthaMonthly(away);
    expect(away.pending.length).toBe(0);
    expect(lines(away).some((x) => x.includes('your steward tells them nothing'))).toBe(true);
  });

  it('the verdicts prove right the man who named the gold', () => {
    const s = before(game(), -109, 10);
    s.flags.jugDenounced = -116;
    const d0 = s.people[s.playerId].dignitas;
    jugurthaMonthly(s);
    const l = lines(s).find((x) => x.includes('The Mamilian court has done its work'));
    expect(l).toContain('proves you right');
    expect(l).toContain(`+${PROVED} Dignitas`);
    expect(s.people[s.playerId].dignitas).toBe(d0 + PROVED);
    const other = before(game(), -109, 10);
    jugurthaMonthly(other);
    expect(lines(other).find((x) => x.includes('The Mamilian court has done its work'))).not.toContain('proves you right');
  });

  it('his end: a line for all once the war is won, a scene for his friend in Rome, none for the man who took him', () => {
    const s = before(game(), -104, 0);
    s.sflags.hwc_jugurtha_bocchus = 'won';
    s.flags.jugMet = 1;
    jugurthaMonthly(s);
    const l = s.log.find((x) => x.text.includes('Tullianum'));
    expect([l?.year, l?.month]).toEqual([-104, 0]);
    expect(pendingIds(s)).toEqual(['jugurtha_prison']);

    const notYet = before(game(), -104, 0);
    jugurthaMonthly(notYet);
    expect(lines(notYet).some((x) => x.includes('Tullianum'))).toBe(false);

    const mine = before(game(), -104, 0);
    mine.sflags.hwc_jugurtha_bocchus = 'won';
    mine.sflags.hwy_jugurtha_bocchus = '1';
    mine.flags.jugMet = 1;
    jugurthaMonthly(mine);
    expect(lines(mine).some((x) => x.includes('whom you brought out of Africa'))).toBe(true);
    expect(mine.pending.length).toBe(0);
  });

  it('a game begun after a date hears nothing of it, and every choice has a hint', () => {
    const s = before(game(), -110, 7);
    const n = s.log.length;
    jugurthaMonthly(s);
    expect(s.log.length).toBe(n);
    expect((s.sflags.jugDone ?? '').split(',')).toEqual(['g116', 'g112', 'g111', 'p110']);
    for (const id of ['jugurtha_numantia', 'jugurtha_gold', 'jugurtha_people', 'jugurtha_commission', 'jugurtha_prison']) {
      expect(EVENTS[id].options.length).toBeGreaterThanOrEqual(3);
      for (const o of EVENTS[id].options) expect(o.hint, `${id}: ${o.label}`).toBeDefined();
    }
  });
});
