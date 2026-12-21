// Round 458: consultant 35's defects outside R452's files. The House's terms are friendship and a frontier, never Roman
// silver (J18: engine/paxSenatus.ts, tested in r448); the Senate names only kings Rome has met and is not fighting, and
// the vote reaches the king's court (J2: engine/senate.ts); no hostage from a lawless war, and no client king without
// a people behind him (J7: engine/hostage.ts); a royal ward's arrival reads as a sentence (J13: engine/regii.ts); the
// grove of Daphne is named once at the Seleucid table (J14: engine/abroad.ts); a strong court lowers the ceiling of a
// threat (J11: engine/abroad.ts threatOdds); the courses abroad are dated and the bench at Athens is no longer all
// Bosporans (J17: data/schools.ts, engine/education.ts, engine/peregrinatio.ts); the name pools are dated (J15:
// engine/hospites.ts).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import type { GameState, Person } from '../src/engine/types';
import { KING_VOTE, clientKings, enactMotion, makeDecreeMotion } from '../src/engine/senate';
import { foreignOf, foreignView } from '../src/engine/foreignState';
import { EVENTS } from '../src/engine/events';
import { hostageMonthly } from '../src/engine/hostage';
import { threatOdds } from '../src/engine/abroad';
import { courseBlocked } from '../src/engine/education';
import { peregrinatioMonthly } from '../src/engine/peregrinatio';
import { hostNames } from '../src/engine/hospites';
import { player } from '../src/engine/util';

const game = (scenario: string, seed = 1, background = 'nobilis'): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario } as never);
  s.pending = [];
  return s;
};
const senatorOf = (s: GameState): Person => Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.senator && p.id !== s.playerId)!;
const kings = (s: GameState, kingdom: string) => clientKings(s).filter((k) => k.kingdom === kingdom).map((k) => k.king);

describe('R458 J2: the Senate names only kings Rome has met and is not fighting', () => {
  it('no Attalus in 215 BC, no Ariarathes in 216 or 190 BC, no Prusias in 215 BC, no Auletes before 59 BC', () => {
    const s = game('hannibal', 1);
    s.world.wars = [];
    s.year = -215; s.month = 4;
    expect(kings(s, 'Pergamum')).toEqual([]); // Rome first dealt with Attalus in the Aetolian treaty of 211 BC
    expect(kings(s, 'Bithynia')).toEqual([]); // first met in 205 BC
    s.year = -216;
    expect(kings(s, 'Cappadocia')).toEqual([]);
    s.year = -209;
    expect(kings(s, 'Pergamum')).toEqual(['King Attalus']);
    s.year = -190; // Ariarathes' Cappadocians fight for Antiochus at Magnesia: Rome is hostile to them
    expect(kings(s, 'Cappadocia')).toEqual([]);
    s.year = -187; // he has made his peace
    expect(kings(s, 'Cappadocia')).toEqual(['King Ariarathes']);
    const t = game('social', 2);
    t.world.wars = [];
    for (const y of [-80, -70, -60]) { t.year = y; expect(kings(t, 'Egypt'), String(y)).toEqual([]); }
    t.year = -59;
    expect(kings(t, 'Egypt')).toEqual(['King Ptolemy Auletes']);
  });

  it('the vote reaches the court: their attitude to Rome, and their regard for how you voted', () => {
    const s = game('gracchi', 3);
    s.world.wars = [];
    const pro = senatorOf(s);
    const m = makeDecreeMotion(s, 'embassy', pro, { kingdom: 'Pergamum', pid: 'pergamon', effects: '' }, 'Name King Attalus Philometor of Pergamum Friend and Ally');
    const f = foreignOf(s, 'pergamon');
    f.attitude = 10; f.you = 0;
    m.playerStance = 'for';
    enactMotion(s, m);
    expect(foreignView(s, 'pergamon')!.attitude).toBe(10 + KING_VOTE.attitude);
    expect(foreignView(s, 'pergamon')!.you).toBe(KING_VOTE.forYou);
    const m2 = makeDecreeMotion(s, 'embassy', pro, { kingdom: 'Pergamum', pid: 'pergamon', effects: '' });
    m2.playerStance = 'against';
    enactMotion(s, m2);
    expect(foreignView(s, 'pergamon')!.you).toBe(KING_VOTE.forYou + KING_VOTE.againstYou);
    // a senator who took no side is not remembered
    const m3 = makeDecreeMotion(s, 'embassy', pro, { kingdom: 'Pergamum', pid: 'pergamon', effects: '' });
    const y0 = foreignView(s, 'pergamon')!.you;
    enactMotion(s, m3);
    expect(foreignView(s, 'pergamon')!.you).toBe(y0);
  });
});

describe('R458 J7: no hostage from a lawless war, and no client king without a people', () => {
  const commander = (seed: number, warName: string, province: string): GameState => {
    const s = game('gracchi', seed);
    s.world.wars = [{ id: 'w1', name: warName, province, progress: 0, severity: 1, enemyStrength: 40, startedYear: s.year } as never];
    s.player.command = { province, legions: 2, loyalty: 60, untilYear: s.year + 3, war: 'w1', extorted: 0 } as never;
    return s;
  };
  it('a war against pirates or slaves never offers a chief\'s son', () => {
    for (const [name, prov] of [['Cilician pirates', 'asia'], ['Rebel slaves', 'sicilia']] as const) {
      for (let seed = 1; seed <= 6; seed++) {
        const s = commander(seed, name, prov);
        for (let i = 0; i < 400; i++) { delete s.flags.hostageCmd; s.pending = []; hostageMonthly(s); expect(s.pending.map((e) => e.eventId)).not.toContain('war_hostage'); }
      }
    }
  });
  it('a war against a named people still can', () => {
    const s = commander(4, 'the Arverni', 'gallia_transalpina');
    let seen = false;
    for (let i = 0; i < 600 && !seen; i++) { delete s.flags.hostageCmd; s.pending = []; hostageMonthly(s); seen = s.pending.some((e) => e.eventId === 'war_hostage'); }
    expect(seen).toBe(true);
  });
  it('a boy of no people (an old save) goes home a friend of Rome, not a client king', () => {
    const s = game('gracchi', 5);
    delete s.sflags.kingClient;
    const ctx = { name: 'Masintha', pid: '', adj: '', lord: '' };
    expect(EVENTS.hostage_friend.options[0].hint!(s, ctx)).not.toMatch(/client king/);
    EVENTS.hostage_friend.options[0].effect(s, ctx);
    expect(s.sflags.kingClient).toBeUndefined();
  });
});

describe('R458: the slips (J13, J14, J11)', () => {
  it('the royal ward of 46 BC arrives in one sentence, and Caesar has named your house', () => {
    const s = game('catiline', 6);
    s.year = -40;
    const text = EVENTS.regius_arrives.text(s, { id: 'juba', o: 2 });
    expect(text).toMatch(/Juba, the son of King Juba of Numidia, who killed himself after Thapsus, is to be lodged/);
    expect(text).toContain('Caesar has named yours');
    expect(text).not.toMatch(/; the boy walked/);
  });
  it('the Seleucid table names the grove of Daphne once', () => {
    let checked = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = game('gracchi', seed);
      s.year = -132;
      const text = EVENTS.abroad_court_table.text(s, { pid: 'seleucids', o: 0 });
      const n = (text.match(/Daphne/g) ?? []).length;
      expect(n).toBeLessThanOrEqual(1);
      if (n) checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });
  it('a threat is never a sure thing before a king at the height of his power', () => {
    const s = game('social', 7);
    const pc = player(s);
    pc.stats.martial = 25; pc.dignitas = 400;
    const f = foreignOf(s, 'parthia');
    f.might = 90; f.attitude = 0;
    expect(threatOdds(s, 'parthia')).toBeLessThanOrEqual(0.35 + 1e-9);
    f.might = 70;
    expect(threatOdds(s, 'parthia')).toBeLessThanOrEqual(0.55 + 1e-9);
    f.might = 40;
    expect(threatOdds(s, 'parthia')).toBeLessThanOrEqual(0.85 + 1e-9);
    expect(threatOdds(s, 'parthia')).toBeGreaterThan(0.55);
  });
});

describe('R458 J17 and J15: dated schools and dated names', () => {
  it('no young Roman goes to Athens before 150 BC or to Rhodes before 120 BC', () => {
    const s = game('hannibal', 8);
    s.player.diplomas = ['letters', 'grammar', 'rhetoric'];
    s.player.soldier = undefined;
    player(s).birthYear = -225;
    s.year = -200;
    expect(courseBlocked(s, 'philosophy_stoa')).toMatch(/^Not yet: young Romans first go to Athens to study about 150 BC/);
    expect(courseBlocked(s, 'rhodes')).toMatch(/^Not yet: young Romans first go to Rhodes to study about 120 BC/);
    s.year = -140;
    expect(courseBlocked(s, 'philosophy_stoa')).toBeNull();
    expect(courseBlocked(s, 'rhodes')).toMatch(/^Not yet/);
    s.year = -100;
    expect(courseBlocked(s, 'rhodes')).toBeNull();
  });
  it('the bench seats a court not met there before, while one is left', () => {
    const s = game('constantine', 9);
    s.player.diplomas = ['letters', 'grammar', 'rhetoric'];
    const seen: string[] = [];
    for (const course of ['philosophy_academy', 'rhodes']) {
      s.pending = [];
      s.sflags.peregDone = [...(s.sflags.peregDone ?? '').split(',').filter(Boolean), `x${s.playerId}`].join(',');
      s.player.schooling = { course, months: 5 };
      peregrinatioMonthly(s);
      const b = s.pending.find((e) => e.eventId === 'pereg_bench');
      if (b) seen.push(String(b.ctx.pid));
    }
    expect(seen.length).toBeGreaterThan(0);
    if (seen.length === 2) expect(seen[0]).not.toBe(seen[1]);
  });
  it('Argentocoxus, Sosibius and Gordius only in their own years', () => {
    const s = game('nero', 10);
    s.year = 95;
    expect(hostNames(s, 'caledonians')).not.toContain('Argentocoxus');
    s.year = 210;
    expect(hostNames(s, 'caledonians')).toContain('Argentocoxus');
    s.year = -63;
    expect(hostNames(s, 'ptolemies')).not.toContain('Sosibius');
    expect(hostNames(s, 'ptolemies').length).toBeGreaterThanOrEqual(3);
    s.year = -217;
    expect(hostNames(s, 'cappadocia')).not.toContain('Gordius');
    s.year = 250;
    expect(hostNames(s, 'bosporus').length).toBeGreaterThanOrEqual(5);
  });
});
