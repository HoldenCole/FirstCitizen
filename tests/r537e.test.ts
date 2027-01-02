// R537e: a call, a walk at a great man's side and a dinner are talks that go on in one window; what you promised or
// refused comes up again; a life does not hear the same words twice while the list has others; broken sentences mended.
import { describe, expect, it } from 'vitest';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { playerDies } from '../src/engine/family';
import { performAction } from '../src/engine/game';
import { EVENTS, optionLabel, resolveEvent, talkGoesOn } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { VOICES } from '../src/data/voices';
import { ASKS, MATTERS, TABLE, TOPICS, type Facts } from '../src/data/talk';
import { AT_HIS_SIDE, ERRANDS, HECKLERS, RACE_LOST, RACE_WON, SKIRMISHES } from '../src/data/toldTexts';
import { SKIRMISH_SCENES } from '../src/data/histwars';
import { figureOf } from '../src/data/contemporaries';
import { TOLD_MAX, raceLine, tell, tellIndex } from '../src/engine/told';
import { financeVenture } from '../src/engine/commerce';
import { atWalls } from '../src/engine/provinces';
import { matterOf, openTalk } from '../src/engine/sermo';
import type { GameState, Person } from '../src/engine/types';

const game = (scenario = 'catiline', seed = 3): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario } as Parameters<typeof createNewGame>[0]);
  s.pending = []; s.player.money = 50_000; s.player.influence = 50; s.player.actionsLeft = 9;
  return s;
};
const ordinary = (s: GameState) => ACTIONS.find((a) => a.id === 'befriend')!.arg!.options(s).map((o) => s.people[o.value]).filter((p) => !p.hist).sort((a, b) => b.dignitas - a.dignitas); // the greatest first, as the list used to run (R711)
const F: Facts = { he: 'X', his: 'Xii', mine: 'Vibii', office: 'praetor', war: 'the war', law: 'Lex', lawPassed: true, count: '3 to 2', deed: 'You did it.', deedYear: 'last year', next: 'consul', son: 'Gaius', daughter: 'Julia', wife: 'Livia', dead: 'His son Gaius', to: 'Gaius', myOffice: 'quaestor', money: '300' };

describe('a call is a conversation', () => {
  it('goes on for a second turn in the same window, and tells its numbers at the end', () => {
    const s = game('catiline', 4), p = ordinary(s)[0]; // (many a call is one question long; this one has two)
    performAction(s, 'befriend', p.id);
    expect(s.pending.map((e) => e.eventId)).toEqual(['sermo']);
    const ev = EVENTS.sermo, first = ev.text(s, s.pending[0].ctx), said = optionLabel(s, ev.options[0], s.pending[0].ctx);
    const before = p.opinion, lines = s.log.length;
    expect(resolveEvent(s, 0)).toBe('');
    expect(talkGoesOn(s, 'sermo')).toBe(true);
    expect(s.log.length).toBe(lines);
    const second = ev.text(s, s.pending[0].ctx);
    expect(second).toContain(said);
    expect(second).not.toContain(first);
    const out = resolveEvent(s, 0);
    expect(out).toMatch(/His opinion [+−]\d|His opinion is as it was/);
    expect(s.pending.length).toBe(0);
    const d = Math.round(p.opinion - before);
    if (d) expect(out).toContain(`His opinion ${d > 0 ? '+' : '−'}${Math.abs(d)}`);
  });
  it('uses no dice, so the month goes as it would have gone', () => {
    const s = game(), p = ordinary(s)[0], rng = s.rng;
    expect(openTalk(s, p.id, 'call')).toBe(true);
    resolveEvent(s, 1); resolveEvent(s, 1);
    expect(s.rng).toBe(rng);
  });
  it('remembers a promise, and he asks after it at the next call', () => {
    const s = game(), p = ordinary(s)[0];
    s.sflags[`talk_${p.id}`] = `vow:coin|${s.stats.monthsPlayed}|300`;
    s.stats.monthsPlayed += 5;
    openTalk(s, p.id, 'call');
    expect(EVENTS.sermo.text(s, s.pending[0].ctx)).toContain('300 denarii');
    const money = s.player.money, op = p.opinion;
    resolveEvent(s, 0); resolveEvent(s, 2);
    expect(s.player.money).toBe(money - 300);
    expect(p.opinion).toBeGreaterThan(op);
    expect(matterOf(s, p.id)?.key).not.toBe('vow:coin');
  });
  it('cannot be paid with money he has not got', () => {
    const s = game(), p = ordinary(s)[0];
    s.sflags[`talk_${p.id}`] = `vow:coin|${s.stats.monthsPlayed - 5}|300`; s.player.money = 10;
    openTalk(s, p.id, 'call');
    expect(EVENTS.sermo.options[0].blocked!(s, s.pending[0].ctx)).toMatch(/money/);
  });
  it('no scene of a talk is told twice in one life', () => {
    const s = game(), seen = new Set<string>(), men = ordinary(s);
    for (let i = 0; i < 80; i++) {
      s.stats.monthsPlayed++;
      const p = men[i % men.length];
      delete s.sflags[`talk_${p.id}`];
      if (!openTalk(s, p.id, 'call')) continue;
      const c = s.pending[0].ctx, key = `${c.src}${c.key ?? ''}${c.i}`; // a man's own matter is numbered by its scene (R545)
      expect(seen.has(key), key).toBe(false);
      seen.add(key);
      resolveEvent(s, i % 3); if (s.pending.length) resolveEvent(s, i % 3);
    }
    expect(seen.size).toBeGreaterThan(12);
  });
});

describe('the voices of famous men', () => {
  it('every key is a man of the lists, in years when he lived, and no scene is empty', () => {
    expect(new Set(VOICES.map((v) => v.who[0])).size).toBeGreaterThanOrEqual(30);
    for (const v of VOICES) {
      for (const k of v.who) {
        const m = figureOf({ hist: k } as Person);
        expect(m, k).toBeTruthy();
        expect(v.from - m!.born, k).toBeGreaterThanOrEqual(15);
        expect(v.to - m!.born, k).toBeLessThan(90);
      }
      expect(v.from).toBeLessThanOrEqual(v.to);
      expect(v.one.length).toBe(3); expect(v.two.length).toBe(3);
    }
  });
  it('Crassus speaks as Crassus in 63 BC', () => {
    const s = game(), p = Object.values(s.people).find((x) => x.hist === 'crassus')!;
    openTalk(s, p.id, 'call');
    expect(EVENTS.sermo.text(s, s.pending[0].ctx)).toContain('houses while they are burning');
  });
});

describe('At Table', () => {
  it('goes on into a second course, and nobody but the first guests is asked for', () => {
    const s = game();
    const fam = ACTIONS.find((a) => a.id === 'banquet')!.arg!.options(s)[0].value;
    performAction(s, 'banquet', fam);
    const out = resolveEvent(s, 0);
    expect(out).toContain('+5');
    expect(s.pending[0].eventId).toBe('convivium');
    expect(talkGoesOn(s, 'convivium')).toBe(true);
    expect(EVENTS.convivium.text(s, s.pending[0].ctx)).toContain(TABLE[Number(s.pending[0].ctx.scene)].open({ wife: '', steward: '', guest: '', other: '' }).slice(-12));
    expect(resolveEvent(s, 1)).toMatch(/[+−]\d/);
    expect(s.pending.length).toBe(0);
  });
  it('women, slaves and freedmen all have scenes of their own', () => {
    for (const by of ['wife', 'steward', 'freedman', 'cook', 'girl'] as const) expect(TABLE.some((t) => t.by === by), by).toBe(true);
  });
});

describe('what was told is not told again', () => {
  it('every line of a list comes once before any comes twice, and only in its years', () => {
    const s = game('hannibal'); // 218 BC
    s.year = -210;
    const fit = HECKLERS.filter((l) => typeof l === 'string' || (l[0] <= -210 && l[1] >= -210)).length;
    const got = Array.from({ length: fit }, () => { s.stats.monthsPlayed++; return tell(s, 'hecklers', HECKLERS); });
    expect(new Set(got).size).toBe(fit);
    expect(got.join(' ')).not.toContain('Caesar');
    const last = got[got.length - 1];
    expect(tell(s, 'hecklers', HECKLERS)).not.toBe(last);
  });
  it('an heir begins again, and is not held to what his father promised', () => {
    const s = game(), pc = s.people[s.playerId];
    const heir = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 25, nomen: pc.nomen, fatherId: pc.id });
    pc.childrenIds.push(heir.id);
    tellIndex(s, 'x', [0, 1, 2]);
    s.sflags.talk_p1 = 'vow:coin|3|300';
    playerDies(s, 'of a fever');
    expect(s.playerId).toBe(heir.id);
    expect([s.flags.told_x, s.sflags.talk_p1]).toEqual([undefined, undefined]);
  });
  it('no list is longer than its memory', () => {
    for (const l of [RACE_WON, RACE_LOST, HECKLERS, AT_HIS_SIDE, ASKS, TABLE, ...Object.values(ERRANDS), ...SKIRMISHES]) expect(l.length).toBeLessThan(TOLD_MAX);
    expect(SKIRMISHES.length).toBe(SKIRMISH_SCENES.length);
  });
  it('a race is told with the right number: the favourite wins, the Greens win', () => {
    const s = game();
    for (let i = 0; i < 14; i++) {
      s.stats.monthsPlayed++;
      const many = raceLine(s, i % 2 === 0, 'the Greens'), one = raceLine(s, i % 2 === 0, 'the favourite');
      expect(many + one).not.toMatch(/[[\]|]|WHO/);
      expect(many).not.toMatch(/Greens (wins|takes|leads|crashes|comes|has|lies|finishes)\b/);
      expect(one).not.toMatch(/favourite (win|take|lead|crash|come|have|lie|finish)\b/);
    }
  });
});

describe('sentences mended', () => {
  it('no caller holds a hat, and no afternoon begins with "Good morning"', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    for (const f of readdirSync('src/engine').filter((x) => x.endsWith('.ts'))) expect(readFileSync(`src/engine/${f}`, 'utf8'), f).not.toContain('hat in his hands');
    expect(readFileSync('src/engine/natura.ts', 'utf8')).not.toContain("'Good morning.'");
  });
  it('a sister is mourned as a sister, and a man abroad does not stand at the tomb', () => {
    const i = EVENTS.contub_kin ? 'contub_kin' : Object.keys(EVENTS).find((k) => EVENTS[k].options.some((o) => o.label.startsWith('Speak the eulogy yourself')))!;
    const opt = EVENTS[i].options.find((o) => o.label.startsWith('Speak the eulogy yourself'))!;
    const s = game();
    expect(opt.effect(s, { rel: 'sister', name: 'Vibia' })).not.toMatch(/boy|young man/);
    expect(opt.effect(s, { rel: 'brother', name: 'Marcus' })).toMatch(/boy who stole figs/);
    s.player.inRome = false;
    expect(opt.effect(s, { rel: 'sister', name: 'Vibia' })).toMatch(/write/);
  });
  it('a staff officer before Jerusalem in AD 70 is told of a wall, and a field battle does not name the enemy twice', () => {
    const s = game('trajan');
    s.year = 70;
    const war = { id: 'w', name: 'the Jewish rebels', province: 'syria', enemyStrength: 50, startedYear: 67, progress: 40, severity: 2, hist: 'jewish', chapter: 1 };
    s.world.wars = [war];
    expect(atWalls(s, war)).toBe(true);
    s.player.staffPost = { governorId: ordinary(s)[0].id, province: 'syria', role: 'tribune' } as unknown as NonNullable<typeof s.player.staffPost>;
    expect(EVENTS.staff_battle.text(s, { walls: 1, say: 0 })).toMatch(/wall/);
    for (const say of [0, 1, 2]) {
      const t = EVENTS.staff_battle.text(s, { walls: 0, say });
      expect(t).not.toMatch(/raiders and rebels|\bWAR\b|\bHE\b|\bMINE\b/);
      expect(t).toContain('Jewish rebels');
    }
  });
  it('no camel goes to the northern sea, and no Syrian leads the train there', () => {
    for (let seed = 1; seed < 40; seed++) {
      const s = game('trajan', seed);
      s.player.money = 1e6;
      const out = financeVenture(s, 'amber');
      expect(out).toMatch(/sets out under/);
      expect(out).not.toMatch(/camel|Syrian|Alexandrian|Delos/);
    }
  });
  it('an aide on a general\'s staff is not given a cohort', () => {
    const s = game();
    for (const [war, say] of [[1, 0], [1, 1], [1, 2], [0, 0], [0, 1]]) expect(EVENTS.tribune_skirmish.text(s, { staff: 1, war, say })).not.toContain('Your cohort');
    expect(EVENTS.tribune_skirmish.text(s, {})).toContain('Your cohort is ambushed');
  });
});

it('every line of the talks is whole: three answers, quotes closed, no slot left open', () => {
  const n = { wife: 'Livia', steward: 'Eros', guest: 'X', other: 'Y' };
  const texts: string[] = [];
  for (const t of TOPICS) { const o = t.open(F); texts.push(...Object.values(o) as string[]); const a = t.ans(F); expect(a.length, t.id).toBe(3); texts.push(...a.flatMap((x) => [x[1], x[2], x[3]])); expect(o.all ?? (o.blunt && o.smooth && o.kind && o.grave), t.id).toBeTruthy(); }
  for (const a of ASKS) { texts.push(a.say(F)); expect(a.ans(F).length).toBe(3); texts.push(...a.ans(F).flatMap((x) => [x[0], x[1]])); }
  for (const m of Object.values(MATTERS)) { texts.push(m.open(F)); expect(m.ans(F).length).toBe(3); texts.push(...m.ans(F).flatMap((x) => [x[0], x[1]])); }
  for (const t of TABLE) { texts.push(t.open(n)); expect(t.ans(n).length).toBe(3); texts.push(...t.ans(n).flatMap((x) => [x[0], x[1]])); }
  for (const v of VOICES) texts.push(v.open, v.ask, ...[...v.one, ...v.two].flatMap((x) => [x[0], x[1]]));
  for (const t of texts) {
    expect((t.match(/"/g) ?? []).length % 2, t).toBe(0);
    expect(t).not.toMatch(/undefined|\$\{|—|–| {2}/);
    expect(t.trim(), t).toMatch(/[.!?"’]$/);
  }
});
