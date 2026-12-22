// The purple (engine/purple.ts): under the emperors a general takes the throne in the forms of AD 69 and 193, not by
// crossing the Rubicon. A lone revolt is crushed, the odds follow the emperor's hold, every hint shows the number its
// effect rolls, victory comes in the imperial forms, and the throne never stands empty.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import type { GameState } from '../src/engine/types';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent, optionLabel } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { giveCommand } from '../src/engine/military';
import { killPerson } from '../src/engine/family';
import { rand } from '../src/engine/rng';
import { beginCivilWar, checkEra, endCivilWar } from '../src/engine/era';
import { courtMonthly } from '../src/engine/court';
import { visibleDecisions } from '../src/engine/decisions';
import { botMonth } from '../src/sim/bots';
import {
  ARMIES, battleOdds, beginUsurpation, declareOdds, emperorHold, forces, guardOdds, guardPrice, legionsOf, purpleMonthly,
  takeThrone, throneOdds, type ArmyId,
} from '../src/engine/purple';

type S = GameState;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const clear = (s: S) => { for (let k = 0; k < 40 && s.pending.length; k++) resolveEvent(s, 0); s.pending = []; };
const nextRand = (s: S) => rand({ rng: s.rng } as S);
/** Set the dice so that the next roll satisfies ok. */
function rig(s: S, ok: (r: number) => boolean): void {
  for (let seed = 1; seed < 200_000; seed++) if (ok(rand({ rng: seed } as S))) { s.rng = seed; return; }
  throw new Error('no such seed');
}
function nextMonth(s: S): void {
  s.month++;
  if (s.month >= 12) { s.month = 0; s.year = s.year === -1 ? 1 : s.year + 1; }
}
const action = (id: string) => ACTIONS.find((a) => a.id === id)!;
const pendingIds = (s: S) => s.pending.map((e) => e.eventId);
const hint = (s: S, i: number) => { const pe = s.pending[0]; return EVENTS[pe.eventId].options[i].hint!(s, pe.ctx); };

/** A general of the given quality in a province, under the scenario's emperor, who has reigned reignAgo years. */
function general(o: { scenario?: string; seed?: number; prov?: string; legions?: number; martial?: number; loyalty?: number; reignAgo?: number } = {}): S {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'patrician', seed: o.seed ?? 3, scenario: o.scenario ?? 'trajan' });
  clear(s);
  const em = s.people[s.princepsId!];
  const rec = em.offices.find((x) => x.office === 'princeps');
  if (rec) rec.year -= o.reignAgo ?? 0; else em.offices.push({ office: 'princeps', year: s.year - (o.reignAgo ?? 0) });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 45;
  pc.stats.martial = o.martial ?? 14;
  pc.dignitas = 600;
  giveCommand(s, 'consul', o.prov ?? 'pannonia', { legions: o.legions ?? 3, imperial: true });
  s.player.command!.loyalty = o.loyalty ?? 85;
  s.pending = [];
  return s;
}

/** Plays a bid month by month with a fixed policy until it is decided; returns the months it took and whether you won. */
const POLICY: Record<string, number> = { purple_army: 1, purple_alone: 0, purple_march: 0, purple_bribe: 2, purple_battle: 1, purple_lost: 1 };
function playBid(s: S, max = 40): { months: number; won: boolean } {
  let m = 0;
  for (; m < max && s.sflags.purple; m++) {
    nextMonth(s);
    purpleMonthly(s);
    for (let k = 0; k < 10 && s.pending[0]?.eventId.startsWith('purple_') && s.sflags.purple; k++) resolveEvent(s, POLICY[s.pending[0].eventId] ?? 0);
  }
  return { months: m, won: s.princepsId === s.playerId };
}

describe('the purple: odds', () => {
  it('a lone revolt of two legions against a long-reigning, well-liked emperor is crushed within months', () => {
    let wins = 0, months = 0;
    const N = 30;
    for (let i = 0; i < N; i++) {
      const s = general({ legions: 2, martial: 10, loyalty: 80, reignAgo: 10 });
      s.rng = 1000 + i * 7919;
      expect(emperorHold(s)).toBeGreaterThan(0.7);
      expect(throneOdds(s)).toBeLessThan(0.1);
      beginUsurpation(s, 'promised');
      const r = playBid(s);
      expect(s.sflags.purple).toBeUndefined();
      if (r.won) wins++;
      months += r.months;
    }
    expect(wins).toBeLessThanOrEqual(3);
    expect(months / N).toBeLessThanOrEqual(12);
  });

  it('with no army declared, the battle is all but hopeless', () => {
    const s = general({ legions: 3, martial: 16, loyalty: 90 });
    expect(forces(s, [])).toMatchObject({ own: 3, declared: 0 });
    for (const t of ['aggressive', 'steady', 'cautious'] as const) expect(battleOdds(s, t)).toBeLessThan(0.15);
    // the whole army stands behind the emperor until its legate chooses otherwise
    expect(forces(s).loyal).toBeGreaterThanOrEqual(20);
  });

  it('the odds follow the emperor\'s hold: a hated emperor falls, a long reign is a wall', () => {
    const fresh = general({ reignAgo: 0 });
    const old = general({ reignAgo: 10 });
    expect(emperorHold(old)).toBeGreaterThan(emperorHold(fresh));
    expect(throneOdds(old)).toBeLessThan(throneOdds(fresh));
    const nero = general({ scenario: 'nero', prov: 'hispania_citerior', legions: 1 });
    expect(emperorHold(nero)).toBeLessThan(0.2);
    expect(throneOdds(nero)).toBeGreaterThan(0.5);
    // a donative paid now raises your legions' loyalty, and the odds with it
    expect(throneOdds(fresh, 10)).toBeGreaterThan(throneOdds(fresh));
    // silver beats a promise, a promise beats a letter
    expect(declareOdds(fresh, 'rhine', 'paid')).toBeGreaterThan(declareOdds(fresh, 'rhine', 'promised'));
    expect(declareOdds(fresh, 'rhine', 'promised')).toBeGreaterThan(declareOdds(fresh, 'rhine', 'letters'));
    // the rest of your own province's army knows you best
    expect(declareOdds(fresh, 'danube', 'letters')).toBeGreaterThan(declareOdds(fresh, 'rhine', 'letters'));
  });
});

describe('the purple: the hints are the dice', () => {
  it('an army declares exactly when the roll falls under the odds its rider\'s scene shows', () => {
    for (const how of [0, 1, 2]) {
      const s = general({ reignAgo: 0 });
      s.player.money = 10_000_000;
      beginUsurpation(s, 'promised');
      nextMonth(s);
      purpleMonthly(s);
      expect(pendingIds(s)).toEqual(['purple_army']);
      const a = s.pending[0].ctx.army as ArmyId;
      expect(a).toBe('danube'); // the rest of your own province's army is asked first
      const p = declareOdds(s, a, (['paid', 'promised', 'letters'] as const)[how]);
      expect(hint(s, how)).toContain(`${pct(p)} they declare for you`);
      const r = nextRand(s);
      resolveEvent(s, how);
      expect((s.sflags.purpleWith ?? '').includes(a)).toBe(r < p);
      expect((s.sflags.purpleAgainst ?? '').includes(a)).toBe(r >= p);
    }
  });

  it('the battle and the Guard roll the numbers their hints show', () => {
    const s = general({ reignAgo: 0 });
    beginUsurpation(s, 'promised');
    s.sflags.purpleWith = 'danube,rhine';
    s.sflags.purpleQueue = '';
    s.sflags.purple = 'guard';
    s.pending = [{ eventId: 'purple_bribe', ctx: {} }];
    s.player.money = 5_000_000;
    expect(hint(s, 0)).toContain(pct(guardOdds(s, false)));
    expect(hint(s, 0)).toContain((guardPrice(s)).toLocaleString('en-US').slice(0, 3));
    expect(hint(s, 1)).toContain(pct(guardOdds(s, true)));
    resolveEvent(s, 2); // send them nothing: on to the battle
    expect(s.sflags.purple).toBe('battle');
    s.pending = [{ eventId: 'purple_battle', ctx: {} }];
    const p = battleOdds(s, 'steady');
    expect(hint(s, 1)).toContain(`Victory ${pct(p)}`);
    const r = nextRand(s);
    resolveEvent(s, 1);
    expect(s.princepsId === s.playerId).toBe(r < p);
  });
});

describe('the purple: victory in the imperial forms', () => {
  it('a won battle makes you emperor by the Senate\'s law: no dictatorship, no Rubicon, the old emperor unseated', () => {
    const s = general({ reignAgo: 0 });
    const trajan = s.people[s.princepsId!];
    s.player.money = 1_000_000;
    const before = s.player.money;
    s.pending = [{ eventId: 'troops_acclaim', ctx: {} }];
    resolveEvent(s, 0); // take the purple, and pay the donative now
    expect(s.player.money).toBe(before - 3 * 30_000);
    expect(s.era).toBe('civil_war');
    expect(s.sflags.purple).toBe('armies');
    expect(pendingIds(s)).not.toContain('rubicon');
    s.sflags.purpleWith = 'danube,rhine,east';
    s.sflags.purpleQueue = '';
    s.sflags.purple = 'battle';
    s.pending = [{ eventId: 'purple_battle', ctx: {} }];
    rig(s, (r) => r < battleOdds(s, 'steady'));
    resolveEvent(s, 1);
    expect(s.era).toBe('principate');
    expect(s.princepsId).toBe(s.playerId);
    expect(s.people[s.playerId].currentOffice).toBe('princeps');
    expect(trajan.currentOffice).toBeUndefined();
    expect(Object.values(s.people).filter((p) => p.currentOffice === 'princeps')).toHaveLength(1);
    expect(s.player.command).toBeUndefined();
    expect(s.people[s.playerId].offices.some((o) => o.office === 'dictator')).toBe(false);
    // Rome: the Guard's gift, the fallen emperor, his memory, the Senate's law; never the Republic's scenes
    // (the field and the gate come before it since R554, and the first night and an old friend after)
    expect(pendingIds(s)).toEqual(['throne_field', 'throne_gate', 'purple_guard', 'purple_fallen', 'purple_senate', 'palat_night', 'throne_known']);
    for (const id of ['became_princeps', 'proscriptions', 'rubicon', 'npc_princeps']) expect(pendingIds(s)).not.toContain(id);
    expect(visibleDecisions(s).map((d) => d.id)).not.toContain('dictator_perpetuo');
    expect(s.sflags.purple).toBeUndefined();
    expect(s.sflags.cwRebel === s.playerId && s.era === 'civil_war').toBe(false);

    resolveEvent(s, 0); resolveEvent(s, 0); // the dead, and the way in
    const treasury = s.world.treasury;
    resolveEvent(s, 0); // the Guard's gift from the treasury
    expect(s.world.treasury).toBe(treasury - 1_000_000);
    expect(EVENTS.purple_fallen.text(s, {})).toContain(trajan.cognomen ?? '');
    resolveEvent(s, 0); // let him choose his own death
    expect(trajan.alive).toBe(false);
    expect(pendingIds(s).slice(0, 2)).toEqual(['purple_memory', 'purple_senate']);
    const rel = s.families[trajan.familyId].relation;
    resolveEvent(s, 0); // condemn his memory
    expect(s.families[trajan.familyId].relation).toBeLessThan(rel);
    expect(s.player.houseHistory.some((h) => h.includes('condemned the memory'))).toBe(true);
    expect(EVENTS.purple_senate.text(s, {})).toContain('confers every power');
    resolveEvent(s, 2); // date the reign from the acclamation
    expect(s.sflags.purpleFallen).toBeUndefined();
    expect(s.flags.purpleDue).toBeUndefined(); // the donative was paid on the spot: nothing owed
  });

  it('promised silver falls due six months after victory, and a spared emperor lives on his island', () => {
    const s = general({ reignAgo: 0 });
    const trajan = s.people[s.princepsId!];
    beginUsurpation(s, 'promised');
    expect(s.flags.purpleOwed).toBe(3 * 60_000);
    s.sflags.purpleWith = 'danube,rhine,east';
    s.flags.purpleGuard = 1; // the Guard stayed in its camp
    takeThrone(s, 'battle');
    expect(pendingIds(s)).toEqual(['throne_field', 'throne_gate', 'purple_fallen', 'purple_senate', 'palat_night', 'throne_known']);
    resolveEvent(s, 0); resolveEvent(s, 0);
    resolveEvent(s, 3); // spare him: an island
    expect(trajan.alive).toBe(true);
    expect(trajan.exiled).toBe(true);
    expect(s.sflags.exEmperor).toBe(trajan.id);
    expect(pendingIds(s)).toEqual(['purple_senate', 'palat_night', 'throne_known']); // no memory to judge: he lives
    resolveEvent(s, 0);
    expect(pendingIds(s)).toEqual(['palat_night', 'throne_known']); // the first night in the palace (R545e), and somebody who knew him (R554)
    s.pending = [];
    for (let m = 0; m < 7; m++) { nextMonth(s); purpleMonthly(s); }
    expect(pendingIds(s)).toContain('purple_debt');
    s.pending = s.pending.filter((e) => e.eventId === 'purple_debt');
    const treasury = s.world.treasury;
    resolveEvent(s, 0);
    expect(s.world.treasury).toBe(treasury - 3 * 60_000);
    expect(s.flags.purpleOwed).toBeUndefined();
  });

  it('the Guard can sell a weak emperor: no battle, and no second gift', () => {
    const s = general({ scenario: 'nero', prov: 'hispania_citerior', legions: 1 });
    const nero = s.people[s.princepsId!];
    expect(s.sflags.pretender).toBeDefined(); // Galba, who will rise in Spain in the spring
    beginUsurpation(s, 'promised');
    s.sflags.purple = 'guard';
    s.sflags.purpleQueue = '';
    s.pending = [{ eventId: 'purple_bribe', ctx: {} }];
    s.player.money = 5_000_000;
    rig(s, (r) => r < guardOdds(s, false));
    resolveEvent(s, 0);
    expect(nero.alive).toBe(false);
    expect(s.princepsId).toBe(s.playerId);
    expect(pendingIds(s)).not.toContain('purple_guard');
    expect(pendingIds(s)).toContain('purple_memory');
    // Galba, gathering his own legions in Spain, is too late: he will not rise against the man who took Rome first
    expect(s.sflags.pretender).toBeUndefined();
    expect(s.log.some((l) => l.text.includes('sends envoys to recognise you'))).toBe(true);
  });

  it('a lost battle leaves you a public enemy without an army, and the emperor on his throne', () => {
    const s = general({ reignAgo: 0 });
    const trajan = s.people[s.princepsId!];
    beginUsurpation(s, 'promised');
    s.sflags.purple = 'battle';
    s.sflags.purpleQueue = '';
    s.pending = [{ eventId: 'purple_battle', ctx: {} }];
    rig(s, (r) => r >= battleOdds(s, 'steady'));
    resolveEvent(s, 1);
    expect(s.era).toBe('principate');
    expect(s.princepsId).toBe(trajan.id);
    expect(s.flags.wasHostis).toBe(1);
    expect(s.player.command).toBeUndefined();
    expect(s.flags.purpleOwed).toBeUndefined();
    expect(pendingIds(s)[0]).toBe('purple_lost');
  });
});

describe('the purple: the course of the bid', () => {
  it('the usurper\'s death ends the rebellion, and the emperor takes a quarter of the estate', () => {
    const s = general();
    const em = s.princepsId!;
    beginUsurpation(s, 'promised');
    s.player.money = 400_000;
    s.sflags.cwRebel = 'someone else'; // the house has a new head
    nextMonth(s);
    purpleMonthly(s);
    expect(s.era).toBe('principate');
    expect(s.princepsId).toBe(em);
    expect(s.sflags.purple).toBeUndefined();
    expect(s.player.money).toBe(300_000);
  });

  it('an emperor who dies during the march is replaced by the loyal armies\' man, unless you are already the stronger', () => {
    const s = general();
    const trajan = s.people[s.princepsId!];
    beginUsurpation(s, 'promised');
    killPerson(s, trajan, ', of a fever');
    nextMonth(s);
    purpleMonthly(s);
    expect(s.era).toBe('civil_war');
    const next = s.people[s.sflags.purpleFoe];
    expect(next.alive).toBe(true);
    expect(next.id).not.toBe(s.playerId);
    expect(s.princepsId).toBe(next.id);
    expect(next.currentOffice).toBe('princeps');

    const t = general();
    beginUsurpation(t, 'promised');
    t.sflags.purpleWith = (Object.keys(ARMIES) as ArmyId[]).filter((a) => legionsOf(t, a) > 0).join(',');
    killPerson(t, t.people[t.princepsId!], ', of a fever');
    nextMonth(t);
    purpleMonthly(t);
    expect(t.princepsId).toBe(t.playerId);
    expect(t.era).toBe('principate');
  });

  it('a war for the throne begun by another road is fought and settled in these forms', () => {
    const s = general();
    s.sflags.cwFromPrincipate = '1';
    beginCivilWar(s, s.playerId, 'senate');
    purpleMonthly(s);
    expect(s.sflags.purple).toBe('armies');
    s.pending = [];
    endCivilWar(s, true);
    expect(s.princepsId).toBe(s.playerId);
    expect(pendingIds(s)).not.toContain('became_princeps');
    expect(pendingIds(s)).toContain('purple_senate');
  });

  it('when nothing is afoot the monthly hook rolls no dice and leaves no flags', () => {
    const s = general();
    const r = s.rng;
    for (let m = 0; m < 3; m++) { nextMonth(s); purpleMonthly(s); }
    expect(s.rng).toBe(r);
    expect(Object.keys(s.flags).filter((k) => k.startsWith('purple'))).toEqual([]);
    expect(Object.keys(s.sflags).filter((k) => k.startsWith('purple') || k === 'exEmperor')).toEqual([]);
  });
});

describe('the purple: the action and the acclamation', () => {
  it('Let Your Legions Hail You Emperor: shown to a general under an emperor, with the odds of the whole bid', () => {
    const s = general();
    const a = action('purple_bid');
    expect(a.visible!(s)).toBe(true);
    expect(a.blocked!(s)).toBeNull();
    expect(a.odds!(s)).toBe(throneOdds(s));
    s.player.command!.loyalty = 60;
    expect(a.blocked!(s)).toContain('60/70');
    s.player.command!.loyalty = 85;
    s.flags.wasHostis = 1;
    expect(a.blocked!(s)).toContain('public enemy');
    delete s.flags.wasHostis;
    a.run(s);
    expect(s.pending[0]).toEqual({ eventId: 'troops_acclaim', ctx: { bid: 1 } });
    expect(optionLabel(s, EVENTS.troops_acclaim.options[2], { bid: 1 })).toContain('Think better of it');
    expect(EVENTS.troops_acclaim.text(s, { bid: 1 })).toContain('Augustus');
    s.player.command = undefined;
    expect(a.visible!(s)).toBe(false);
  });

  it('before 27 BC the soldiers hail an Imperator, and a march on Rome is the Republic\'s civil war, as it always was', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'patrician', seed: 5, scenario: 'catiline' });
    clear(s);
    s.year = -60;
    const ruler = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
    s.era = 'principate';
    s.princepsId = ruler.id;
    ruler.currentOffice = 'princeps';
    const pc = s.people[s.playerId];
    pc.birthYear = -105;
    giveCommand(s, 'consul', 'gallia_transalpina', { legions: 4 });
    s.player.command!.loyalty = 90;
    s.pending = [{ eventId: 'troops_acclaim', ctx: {} }];
    const text = EVENTS.troops_acclaim.text(s, {});
    expect(text).toContain('Imperator');
    expect(text).not.toContain('Augustus');
    expect(text).not.toContain('emperor');
    expect(optionLabel(s, EVENTS.troops_acclaim.options[2], {})).not.toContain('emperor');
    expect(action('purple_bid').visible!(s)).toBe(false);
    resolveEvent(s, 1);
    expect(s.era).toBe('civil_war');
    expect(s.sflags.purple).toBeUndefined();
    expect(pendingIds(s)).toContain('rubicon');
    purpleMonthly(s);
    expect(s.sflags.purple).toBeUndefined();
    s.pending = [];
    endCivilWar(s, true);
    expect(pendingIds(s)).toContain('became_princeps');
  });
});

describe('the throne is never empty, and history resumes', () => {
  it('a dead emperor with no heir is followed by the man history crowned', () => {
    const s = general();
    s.year = 117;
    killPerson(s, s.people[s.princepsId!], ', at Selinus');
    s.player.command = undefined;
    checkEra(s);
    expect(s.people[s.princepsId!].hist).toBe('hadrian');
  });

  it('an empty throne is filled', () => {
    const s = general();
    s.year = 117;
    s.people[s.princepsId!].currentOffice = undefined;
    s.princepsId = undefined;
    checkEra(s);
    expect(s.princepsId).toBeDefined();
    expect(s.people[s.princepsId!].hist).toBe('hadrian');
    expect(pendingIds(s)).toContain('imperial_succession');
  });

  it('when your house loses the throne, its rival is the man history made emperor', () => {
    const s = general();
    s.year = 117;
    s.player.command = undefined;
    const trajan = s.people[s.princepsId!];
    trajan.currentOffice = undefined;
    // the last emperor of your house has died
    const kin = Object.values(s.people).find((p) => p.familyId === s.playerFamilyId && p.id !== s.playerId)!;
    kin.offices.push({ office: 'princeps', year: 110 });
    kin.currentOffice = 'princeps';
    s.princepsId = kin.id;
    killPerson(s, kin, ', of old age');
    rig(s, (r) => r > 0.97); // the succession is contested
    courtMonthly(s);
    expect(pendingIds(s)[0]).toBe('purple_contested');
    expect(s.people[String(s.pending[0].ctx.rival)].hist).toBe('hadrian');
  });

  it('an NPC usurper who wins leaves one emperor, not two', () => {
    const s = general();
    s.player.command = undefined;
    const rebel = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== s.princepsId)!;
    beginCivilWar(s, rebel.id, 'senate');
    endCivilWar(s, true);
    expect(s.princepsId).toBe(rebel.id);
    expect(Object.values(s.people).filter((p) => p.currentOffice === 'princeps').map((p) => p.id)).toEqual([rebel.id]);
  });
});

describe('a guard for a ruler before Augustus\' prefects', () => {
  it('a ruler before 2 BC chooses the captain of his guard; from 2 BC a Praetorian Prefect', () => {
    const s = general();
    s.player.command = undefined;
    s.people[s.princepsId!].currentOffice = undefined;
    s.princepsId = s.playerId;
    s.people[s.playerId].currentOffice = 'princeps';
    s.year = -30;
    expect(action('appoint_prefect').visible!(s)).toBe(false);
    expect(action('appoint_guard_captain').visible!(s)).toBe(true);
    expect(EVENTS.prefect_ambition.title(s, {})).toBe('An Ambitious Captain');
    s.year = 10;
    expect(action('appoint_prefect').visible!(s)).toBe(true);
    expect(action('appoint_guard_captain').visible!(s)).toBe(false);
    expect(EVENTS.prefect_ambition.title(s, {})).toBe('An Ambitious Prefect');
  });
});

describe('a death risk says when the house would end', () => {
  it('the hints of a lost bid, a lost civil war and a pardoned conspiracy name the missing heir', () => {
    const s = general();
    const risks: [string, number][] = [['purple_lost', 0], ['purple_lost', 1], ['purple_lost', 2], ['purple_alone', 1], ['purple_alone', 2], ['rubicon_lost', 0], ['rubicon_lost', 1], ['conspiracy', 1]];
    for (const p of Object.values(s.people)) if (p.familyId === s.playerFamilyId && p.id !== s.playerId) p.alive = false;
    s.player.heirId = undefined;
    s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
    for (const [id, i] of risks) expect(EVENTS[id].options[i].hint!(s, {})).toContain('(no heir: your house ends with you)');
    // a son to inherit: the note goes
    const pc = s.people[s.playerId];
    const son = { ...JSON.parse(JSON.stringify(pc)), id: `p${s.nextId++}`, fatherId: pc.id, birthYear: s.year - 20, childrenIds: [], spouseId: undefined, offices: [], currentOffice: undefined };
    s.people[son.id] = son;
    pc.childrenIds.push(son.id);
    for (const [id, i] of risks) expect(EVENTS[id].options[i].hint!(s, {})).not.toContain('no heir');
  });
});

describe('the purple through the month loop', () => {
  it('bots play a bid to its end through the real month, never in the Republic\'s forms', () => {
    for (const [sc, prov] of [['nero', 'hispania_citerior'], ['trajan', 'pannonia'], ['constantine', 'gallia_transalpina']] as const) {
      for (const seed of [1, 2]) {
        const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'patrician', seed, scenario: sc });
        clear(s);
        const pc = s.people[s.playerId];
        pc.birthYear = s.year - 45;
        pc.stats.martial = 18;
        pc.dignitas = 1500;
        s.player.money = 3_000_000;
        giveCommand(s, 'consul', prov, { legions: 3, imperial: true, years: 5 });
        s.player.command!.loyalty = 92;
        s.pending = [{ eventId: 'troops_acclaim', ctx: {} }];
        resolveEvent(s, 1); // take the purple, and promise the donative
        expect(s.sflags.purple).toBe('armies');
        let m = 0;
        for (; m < 36 && s.sflags.purple && !s.gameOver; m++) {
          botMonth(s, 'warlord');
          expect(pendingIds(s)).not.toContain('became_princeps');
          expect(pendingIds(s)).not.toContain('rubicon');
        }
        expect(s.sflags.purple).toBeUndefined();
        expect(m).toBeLessThanOrEqual(15);
        expect(s.era === 'civil_war' && s.sflags.cwRebel === s.playerId).toBe(false);
        if (s.princepsId === s.playerId) {
          expect(s.era).toBe('principate');
          expect(s.sflags.pretender).toBeUndefined();
          expect(Object.values(s.people).filter((p) => p.currentOffice === 'princeps').map((p) => p.id)).toEqual([s.playerId]);
        }
      }
    }
  });
});
