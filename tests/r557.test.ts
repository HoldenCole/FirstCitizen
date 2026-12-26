// The ages of the Republic and after (R557): the ladder of offices by date, the late praetorship as a burden, the offices
// that the Three gave away, the Senate's own days, and trials and laws by age.
import { beforeAll, describe, expect, it } from 'vitest';
import '../src/engine/game';
import { LAWS, OLD_LAWS, stillNamed } from '../src/data/laws';
import { CURIA_YEARS, FLOOR, GRAVE, LIGHT } from '../src/data/curiaYears';
import { CONSUL_AGAIN_FREELY, CONSUL_ONCE, LADDER, ladderFor } from '../src/data/offices';
import { ACTIONS } from '../src/engine/actions';
import { courtKind, DECIDERS } from '../src/engine/bench';
import { MATTERS, dayMatter, dayVoices, graveMonth, nextMatter } from '../src/engine/curiaDay';
import { eligibility, fillMagistratesForYear, ladder, leastAge, listed, needsLine, threeHold } from '../src/engine/elections';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { idesFell } from './idesFell';
import { absentFine, askOdds, gamesCost, praeturaLine, praeturaMonthly } from '../src/engine/praetura';
import { makeDecreeMotion, openDebate, scheduleMotion } from '../src/engine/senate';
import { stageAsk, stageView } from '../src/engine/stage';
import { askSilver, askYear, holdsHisThird, tresviriLine, tresviriMonthly } from '../src/engine/tresviri';
import { addYears, player, seatsFor } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const fresh = (scenario: string, year?: number, month = 0, seed = 5): GameState => {
  const s = createNewGame({ seed, scenario, background: 'nobilis', praenomen: 'Lucius', nomen: 'Rufius' } as never);
  if (year !== undefined) s.year = year;
  s.month = month; s.pending = []; s.senate.motion = undefined;
  return s;
};
const aged = (s: GameState, n: number): void => { player(s).birthYear = addYears(s.year, -n); };
const act = (id: string) => ACTIONS.find((a) => a.id === id)!;

describe('the ladder of offices for each age', () => {
  it('covers every year once, and says what it is', () => {
    for (let y = -218; y <= 420; y++) if (y !== 0) for (const emperors of [y >= -27]) expect(ladderFor(y, false, emperors).ages.praetor, `${y}`).toBeGreaterThan(10);
    expect(new Set(LADDER.map((l) => l.id)).size).toBe(LADDER.length);
    for (const l of LADDER) expect(l.note.length, l.id).toBeGreaterThan(40);
  });
  it('is custom before 180 BC, law after it, and goes by birth under the emperors', () => {
    const h = fresh('hannibal'), g = fresh('gracchi'), t = fresh('trajan'), c = fresh('constantine', 325);
    expect(leastAge(h, player(h), 'praetor')).toBeLessThan(leastAge(g, player(g), 'praetor'));
    expect(leastAge(g, player(g), 'consul')).toBeGreaterThanOrEqual(40);
    aged(h, 29); aged(g, 29);
    expect(eligibility(h, player(h), 'quaestor').reasons.join()).not.toMatch(/age|young|years old/i);
    expect(ladder(t).id).toBe('empire');
    expect(ladder(t).ages.quaestor).toBe(25);
    expect(ladder(t).ages.praetor).toBe(30);
    expect(leastAge(t, player(t), 'consul')).toBeLessThanOrEqual(42);
    expect(ladder(c).id).toBe('christian');
    expect(leastAge(c, player(c), 'quaestor')).toBeLessThan(20);
    expect(needsLine(g, player(g), 'consul')).toMatch(/Praetor/);
  });
  it('seats the praetors of the year', () => {
    const n = (sc: string, y: number) => seatsFor(fresh(sc), 'praetor', y);
    expect([n('hannibal', -217), n('hannibal', -197), n('gracchi', -130), n('catiline', -63)]).toEqual([4, 6, 6, 8]);
    expect(seatsFor(fresh('catiline'), 'quaestor', -63)).toBe(20);
    expect(n('trajan', 100)).toBe(18);
  });
  it('bars a second consulship between 150 and 105 BC, and not in the war with Hannibal', () => {
    expect(CONSUL_ONCE).toEqual([-150, -105]);
    expect(CONSUL_AGAIN_FREELY).toEqual([-216, -202]);
    const s = fresh('gracchi', -134); aged(s, 55);
    player(s).offices = [{ office: 'quaestor', year: -160 }, { office: 'praetor', year: -150 }, { office: 'consul', year: -147 }] as never;
    expect(eligibility(s, player(s), 'consul').ok).toBe(false);
  });
});

describe('the late praetorship', () => {
  let s: GameState;
  beforeAll(() => { s = fresh('constantine', 325); aged(s, 26); s.player.money = 500_000; player(s).senator = true; });
  it('is not stood for, and the letter comes years ahead', () => {
    expect(listed(s, 'praetor')).toBe(true);
    expect(eligibility(s, player(s), 'praetor').reasons.join()).toMatch(/No one stands for this office now/);
    for (let i = 0; i < 400 && !s.sflags.praetOffice; i++) praeturaMonthly(s);
    expect(s.sflags.praetOffice).toBe('quaestor');
    expect(s.flags.praetYear).toBeGreaterThan(s.year);
    expect(praeturaLine(s)).toContain(`${s.flags.praetYear}`);
    expect(s.pending.map((e) => e.eventId)).toContain('praet_letter');
  });
  it('is paid for, whichever way he turns', () => {
    const pc = player(s); s.pending = []; pc.currentOffice = 'praetor' as never;
    for (const i of [0, 1, 2, 3]) {
      const before = s.player.money;
      s.pending = [{ eventId: 'praet_games', ctx: { office: 'praetor' } }] as never;
      resolveEvent(s, i);
      expect(before - s.player.money, `${i}`).toBeGreaterThanOrEqual(gamesCost(s, 'praetor', 'least'));
    }
    s.player.money = 1000;
    expect(absentFine(s, 'praetor')).toBeLessThanOrEqual(1000);
  });
  it('lets a poor man off', () => {
    s.player.money = 100; s.sflags.praetOffice = 'praetor'; s.flags.praetYear = 329; delete s.sflags.praetFree;
    s.pending = [{ eventId: 'praet_letter', ctx: { office: 'praetor', year: 329 } }] as never;
    resolveEvent(s, 1);
    expect(s.sflags.praetOffice).toBeUndefined();
    expect(s.sflags.praetFree).toContain('praetor');
  });
  it('names a man of a senatorial house who asks for it', () => {
    const t = fresh('constantine', 325); player(t).senator = true;
    expect(askOdds(t)).toBe(1);
    expect(act('praetura_ask').visible!(t)).toBe(true);
    expect(act('praetura_ask').visible!(fresh('trajan'))).toBe(false);
  });
});

describe('offices from the Three', () => {
  const three = (year = -41, month = 1): GameState => {
    const s = fresh('catiline', year, month); aged(s, 45);
    idesFell(s); s.sflags.triumviri = 'y'; s.princepsId = undefined; // the lex Titia has passed
    const pc = player(s);
    pc.senator = true; pc.offices = [{ office: 'quaestor', year: -56 }, { office: 'praetor', year: -48 }] as never;
    s.player.influence = 100; s.player.money = 1_000_000;
    return s;
  };
  it('stops every vote and every invented pact while history runs, and none when it has been left', () => {
    const s = three();
    expect(threeHold(s)).toBe(true);
    expect(eligibility(s, player(s), 'consul').reasons.join()).toMatch(/No office is voted on now/);
    expect(tresviriLine(s)).toMatch(/Nobody votes/);
    s.flags.fasti_drift = 1;
    expect(threeHold(s)).toBe(false);
    expect(act('tres_ask').visible!(s)).toBe(false);
    expect(threeHold(three(-44))).toBe(false);
    expect(threeHold(three(-29))).toBe(false);
  });
  it('takes the price only for a promise, and the promise falls with the man', () => {
    let promised = 0;
    for (let i = 0; i < 20; i++) {
      const s = three(); s.rng = 1000 + i * 7919;
      const money = s.player.money;
      expect(act('tres_ask').odds!(s, 'lepidus:praetor')).toBeGreaterThan(0);
      act('tres_ask').run(s, 'lepidus:consul');
      if (!s.sflags.tresFrom) { expect(s.player.money).toBe(money); continue; }
      promised++;
      expect(money - s.player.money).toBe(askSilver('lepidus', 'consul'));
      expect(s.flags.tresYear).toBe(askYear(s, 'consul'));
      s.year = -36; s.month = 9; s.flags.tresYear = -35; s.pending = [];
      expect(holdsHisThird(s, 'lepidus')).toBe(false);
      tresviriMonthly(s);
      expect(s.pending.map((e) => e.eventId)).toContain('tres_fallen');
      expect(s.sflags.tresFrom).toBeUndefined();
    }
    expect(promised).toBeGreaterThan(3);
  });
  it('makes a man consul in September for a promise that is kept', () => {
    for (let i = 0; i < 20; i++) {
      const s = three(-39, 8); s.rng = 77 + i * 7919;
      s.sflags.tresFrom = 'antony'; s.sflags.tresOffice = 'consul'; s.flags.tresYear = -39;
      tresviriMonthly(s);
      if (!s.pending.some((e) => e.eventId === 'tres_fasces')) { expect(s.flags.tresYear).toBe(-38); continue; }
      s.pending = s.pending.filter((e) => e.eventId === 'tres_fasces');
      resolveEvent(s, 0);
      expect(player(s).offices.some((o) => o.office === 'consul' && o.year === -39)).toBe(true);
      return;
    }
    expect.unreachable();
  });
});

describe('the House in its real years', () => {
  it('has a matter behind every entry, in its own year and month', () => {
    const keys = new Set(MATTERS.map((m) => m.key));
    for (const f of FLOOR) expect(keys.has(f.key), f.key).toBe(true);
    for (const k of LIGHT) expect(keys.has(k), k).toBe(true);
    for (const [y, a, b] of GRAVE) expect(a <= b && b < 12, `${y}`).toBe(true);
    for (const d of CURIA_YEARS) { expect(d.m.years, d.m.key).toEqual([[d.at[0], d.at[0]]]); expect(d.m.months, d.m.key).toEqual([d.at[1]]); }
    for (const f of FLOOR) {
      const m = MATTERS.find((x) => x.key === f.key)!;
      expect(m.years.some(([a, b]) => f.year >= a && f.year <= b), f.key).toBe(true);
    }
  });
  it('puts the captives of Cannae before the House in its month, once, and speaks in Fabius\' voice for the spring', () => {
    const s = fresh('hannibal', -216, 8); s.sflags.hwc_hannibal_cannae = 'lost';
    expect(dayMatter(s)?.id).not.toBe('y_captives'); // in Rome he hears them himself, in a scene of its own (han_varro), and the day was told twice
    s.player.inRome = false; scheduleMotion(s);
    expect(s.senate.motion?.decreeId).toBe('y_captives');
    s.senate.history.push({ title: s.senate.motion!.title, year: s.year, month: 8, passed: true } as never);
    expect(dayMatter(s)?.id).not.toBe('y_captives');
    const t = fresh('hannibal', -217, 6);
    expect(dayMatter(t)).toBeUndefined(); // no battle by the lake, no sacred spring
    t.sflags.hwc_hannibal_trasimene = 'lost';
    scheduleMotion(t);
    const m = t.senate.motion!;
    expect(m.decreeId).toBe('y_spring');
    const fab = Object.values(t.people).find((p) => p.hist === 'fabius')!;
    const his = dayVoices(t, m).find((v) => v.p === fab);
    if (his) expect(m.debate!.some((d) => d.speakerId === fab.id && d.line === his.line && d.stance === 'for')).toBe(true);
    t.flags.fasti_drift = 1;
    expect(dayMatter(t)).toBeUndefined();
  });
  it('asks for no amnesty while Caesar lives', () => {
    const s = fresh('catiline', -44, 2);
    const c = Object.values(s.people).find((p) => p.hist === 'caesar')!;
    expect(c.alive).toBe(true);
    expect(dayMatter(s)?.id).toBeUndefined();
    c.alive = false;
    expect(dayMatter(s)?.id).toBeUndefined(); // killed some other way
    s.sflags.triumviri = '1'; // the Ides, as history has them
    expect(dayMatter(s)?.id).toBe('y_amnesty');
  });
  it('keeps games, temples, kings and small censures off the floor in the months of a great day', () => {
    for (const [sc, y, mo] of [['hannibal', -216, 7], ['hannibal', -216, 9], ['catiline', -44, 4], ['catiline', -63, 10]] as const) {
      for (let i = 0; i < 40; i++) {
        const s = fresh(sc, y, mo, 5); s.rng = 3 + i * 104729;
        expect(graveMonth(s)).toBe(true);
        scheduleMotion(s);
        const m = s.senate.motion;
        expect(['games', 'temple', 'censure', 'embassy', 'colony', 'expel_greeks', ...LIGHT], `${y}.${mo} ${m?.title}`).not.toContain(m?.decreeId);
        const b = nextMatter(s);
        if (b) expect(LIGHT).not.toContain(b.id);
      }
    }
    const quiet = fresh('hannibal', -214, 5);
    expect(graveMonth(quiet)).toBe(false);
  });
  it('lets a named man speak on his own side', () => {
    const s = fresh('catiline', -56, 5);
    const m = makeDecreeMotion(s, 'y_two_gauls', Object.values(s.people).find((p) => p.alive && p.senator && p.id !== s.playerId && !p.hist)!);
    openDebate(s, m);
    const v = dayVoices(s, m);
    expect(v.length).toBeGreaterThan(0);
    for (const x of v) expect(m.debate!.find((d) => d.speakerId === x.p.id)).toMatchObject({ stance: x.stance, line: x.line });
  });
});

describe('trials and laws by age', () => {
  const tried = (sc: string, year: number, charge: string): GameState => {
    const s = fresh(sc, year);
    s.player.trial = { id: 't1', charge, prosecutorId: Object.values(s.people).find((p) => p.alive && p.senator && p.id !== s.playerId)!.id, defendantId: s.playerId, playerRole: 'defendant', strength: 50, prepared: 0, year, month: 1 };
    return s;
  };
  it('has no jurors before 149 BC, and none of their words', () => {
    for (const charge of ['repetundae', 'ambitus', 'maiestas']) {
      const old = tried('hannibal', -210, charge), later = tried('gracchi', -120, charge);
      expect(['people', 'recoverers', 'judge']).toContain(courtKind(old));
      expect(courtKind(later)).toBe('jury');
      expect(DECIDERS[courtKind(old)]).not.toMatch(/jur/);
      const text = EVENTS.trial_day.text;
      const words = typeof text === 'function' ? text(old, {}) : text;
      expect(words).not.toMatch(/\bjur(y|ies|or|ors)\b/i);
      const pe = { eventId: 'trial_day', ctx: {} } as never;
      if (stageAsk(old, pe)) expect(JSON.stringify(stageView(old, pe) ?? {})).not.toMatch(/\bjur(y|ies|or|ors)\b/i);
    }
  });
  it('shows a law only while a man of that year would name it', () => {
    expect(stillNamed('lex_tabellaria', -120, false)).toBe(true);
    expect(stillNamed('lex_tabellaria', 312, true)).toBe(false);
    for (const l of OLD_LAWS) expect(l.text.length).toBeGreaterThan(20);
    expect(Object.keys(LAWS).some((id) => stillNamed(id, 312, true))).toBe(true);
  });
  it('leaves a full college behind after the years are filled', () => {
    const s = fresh('gracchi'); fillMagistratesForYear(s, s.year);
    expect(s.magistrates.praetor!.length).toBe(6);
  });
});
