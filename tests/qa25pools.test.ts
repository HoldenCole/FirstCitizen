// QA pass 25: scenes that came round too often, word for word. Each test drives the trigger many times and checks the
// cap (a cooldown or a gap), the variety (never the same telling twice running) and that the answers fit the scene.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { LATE_CASES } from '../src/data/casesLate';
import { EVENTS, SON_DEBTS, pickRandomEvent } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { DECISIONS } from '../src/engine/decisions';
import { absMonth } from '../src/engine/courts';
import { governorOf, provState } from '../src/engine/provstate';
import { isWard } from '../src/engine/childState';
import { reigningPrinceps } from '../src/engine/court';
import { giveCommand } from '../src/engine/military';
import { addBond } from '../src/engine/bonds';
import { meet } from '../src/engine/acquaintances';
import { headOf } from '../src/engine/rivalState';
import { age, player, shortName } from '../src/engine/util';
import type { GameState } from '../src/engine/types';
import { CASES, CASE_COOLDOWN, EMBASSY_ASKS, EMBASSY_GAP, EMBASSY_OPENINGS, PROVINCE_EMBASSY_GAP, corrupt, extortioner, provincesMonthly, provincesYearly } from '../src/engine/provinces';
import { POST_BY_ID, POST_SCENE_GAP, POSTS, SITUATIONS, answerHint, imperialMonthly, maxTerms, postEndText, situationsFor } from '../src/engine/imperial';
import { ROME_FRIEND_GAP, ROME_LETTERS, officiaMonthly } from '../src/engine/officia';
import { IMPERIAL_TRIUMPHS, SCHOOL_SCENES, earlyTogaFamous, schoolScenesFor, unseenTriumph } from '../src/engine/childhood';
import { DEBATES, INVECTIVE_GAP, TAUNTS, invectiveMonthly } from '../src/engine/invective';

/** a month on (the engine's own calendar has no year 0, but these tests stay on one side of it) */
const step = (s: GameState) => { s.month++; if (s.month > 11) { s.month = 0; s.year++; } };
const game = (seed: number, scenario?: string, background: 'nobilis' | 'patrician' = 'nobilis') => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background, seed, scenario });
  s.pending = [];
  return s;
};
/** never the same as the one before, nor (with `two`) the one before that */
const fresh = <T,>(xs: T[], two = true) => { for (let i = 1; i < xs.length; i++) { expect(xs[i]).not.toEqual(xs[i - 1]); if (two && i >= 2) expect(xs[i]).not.toEqual(xs[i - 2]); } };
const gaps = (ats: number[], min: number) => { for (let i = 1; i < ats.length; i++) expect(ats[i] - ats[i - 1]).toBeGreaterThanOrEqual(min); };

describe('provincial embassies (provinces.ts)', () => {
  const patron = (seed = 41, scenario = 'trajan') => {
    const s = game(seed, scenario);
    for (const id of ['asia', 'sicilia', 'africa']) { const ps = provState(s, id); ps.patron = true; ps.rep = 80; }
    return s;
  };

  it('come at most every three years, from one province at most every five, never asking what was asked the last two times', () => {
    const s = patron();
    const seen: { at: number; province: string; ask: string; o: number; text: string }[] = [];
    for (let y = 0; y < 150; y++) {
      s.year++;
      for (const id of ['asia', 'sicilia', 'africa']) { const ps = provState(s, id); ps.patron = true; ps.rep = 80; }
      provincesYearly(s);
      const pe = s.pending.find((e) => e.eventId === 'provincial_embassy');
      if (pe) {
        const ev = EVENTS.provincial_embassy;
        expect(ev.valid!(s, pe.ctx)).toBe(true);
        seen.push({ at: absMonth(s), province: String(pe.ctx.province), ask: String(pe.ctx.ask), o: Number(pe.ctx.o), text: ev.text(s, pe.ctx) });
        for (const o of ev.options) expect(o.hint!(s, pe.ctx)).toMatch(/\d/);
      }
      s.pending = [];
    }
    expect(seen.length).toBeGreaterThan(8);
    expect(seen.length).toBeLessThanOrEqual(Math.ceil((150 * 12) / EMBASSY_GAP));
    gaps(seen.map((x) => x.at), EMBASSY_GAP);
    fresh(seen.map((x) => x.ask));
    fresh(seen.map((x) => x.o), false); // who is at the door: never the same opening twice running
    fresh(seen.map((x) => x.text), false);
    for (const id of ['asia', 'sicilia', 'africa']) gaps(seen.filter((x) => x.province === id).map((x) => x.at), PROVINCE_EMBASSY_GAP);
    expect(new Set(seen.map((x) => x.ask)).size).toBeGreaterThanOrEqual(4);
    expect(new Set(seen.map((x) => x.o)).size).toBe(EMBASSY_OPENINGS.length);
  });

  it('never come to a man abroad, nor from the province he rules, and he is never asked to accuse himself', () => {
    // governing Asia: abroad, so no envoys at all, and one already queued is turned back
    const s = patron(43);
    giveCommand(s, 'praetor', 'asia');
    expect(s.player.inRome).toBe(false);
    for (let y = 0; y < 60; y++) { s.year++; provincesYearly(s); }
    expect(s.pending.some((e) => e.eventId === 'provincial_embassy')).toBe(false);
    expect(EVENTS.provincial_embassy.valid!(s, { province: 'asia', ask: 'remission', o: 0, city: 'Ephesus' })).toBe(false);
    // even were he in Rome, Asia does not send to its own governor, and its complaint about "the governor" is never his
    s.player.inRome = true;
    const from: string[] = [];
    for (let y = 0; y < 200; y++) {
      s.year++;
      provincesYearly(s);
      for (const e of s.pending) if (e.eventId === 'provincial_embassy') from.push(String(e.ctx.province));
      s.pending = [];
    }
    expect(from.length).toBeGreaterThan(5);
    expect(from).not.toContain('asia');
    expect(EMBASSY_ASKS.find((a) => a.id === 'governor')!.can!(s, 'asia')).toBe(false);
    expect(EVENTS.provincial_embassy.valid!(s, { province: 'asia', ask: 'governor', o: 0, city: 'Ephesus' })).toBe(false);
  });

  it('a temple is vowed to whom the age would honour: Roma, Caesar, Augustus, the deified emperors', () => {
    const temple = (s: GameState) => EVENTS.provincial_embassy.text(s, { province: 'asia', ask: 'temple', o: 0, city: 'Ephesus' });
    expect(temple(game(45, 'gracchi'))).toContain('the goddess Roma');
    expect(temple(patron(46))).toContain('Rome and the deified emperors');
    const s = game(47, 'catiline');
    const oct = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: -63, nomen: 'Octavius' });
    oct.hist = 'octavian';
    s.era = 'principate'; s.princepsId = oct.id;
    s.year = -30;
    expect(temple(s)).toContain('Rome and Caesar');
    expect(temple(s)).not.toContain('Augustus');
    s.year = -20;
    expect(temple(s)).toContain('Rome and Augustus');
    oct.hist = undefined; // another man's principate honours him, not a name he never bore
    expect(temple(s)).toContain(`Rome and ${shortName(oct)}`);
  });

  it('a complaint names a corrupt governor of theirs, never an honest one, and every sum is in denarii', () => {
    const s = patron(44);
    const gov = EMBASSY_ASKS.find((a) => a.id === 'governor')!;
    for (const id of ['asia', 'sicilia', 'africa']) {
      const g = governorOf(s, id);
      expect(gov.can!(s, id)).toBe(!!g && corrupt(g));
    }
    for (const a of EMBASSY_ASKS) for (const o of a.answers) {
      const h = o.hint(s, { province: 'asia', ask: a.id, o: 0, city: 'Ephesus', gid: '' });
      for (const m of h.matchAll(/[+−-]\d{1,3}(,\d{3})+/g)) expect(h.slice(m.index! + m[0].length)).toMatch(/^ denarii/);
    }
  });

  it('never come to a reigning emperor, and one already on its way is turned back', () => {
    const s = patron();
    s.princepsId = s.playerId;
    for (let y = 0; y < 80; y++) { s.year++; provincesYearly(s); }
    expect(s.pending.some((e) => e.eventId === 'provincial_embassy')).toBe(false);
    expect(EVENTS.provincial_embassy.valid!(s, { province: 'asia', ask: 'temple', city: 'Ephesus' })).toBe(false);
  });

  it('every request has its own three answers, each with its numbers', () => {
    const s = patron();
    const labels = new Set<string>();
    for (const a of EMBASSY_ASKS) {
      const ctx = { province: 'asia', ask: a.id, city: 'Ephesus', gid: '' };
      const ev = EVENTS.provincial_embassy;
      expect(ev.title(s, ctx)).toContain(a.title);
      ev.options.filter((z) => !z.last).forEach((o) => { expect(o.hint!(s, ctx)).toMatch(/\d/); labels.add(o.labelFn!(s, ctx)); });
    }
    expect(labels.size).toBe(EMBASSY_ASKS.length * 3);
  });
});

describe('scenes at an imperial post (imperial.ts)', () => {
  const atPost = (id: string, seed = 52) => {
    const s = game(seed, 'trajan');
    s.player.post = { id, since: absMonth(s), until: absMonth(s) + 100_000, merit: 50, province: POST_BY_ID[id].abroad ? 'pannonia' : undefined };
    return s;
  };
  const drive = (s: GameState, eventId: string, months: number) => {
    const got: { at: number; sit: number; text: string; labels: string[] }[] = [];
    for (let m = 0; m < months; m++) {
      step(s);
      s.player.post!.merit = 50;
      imperialMonthly(s);
      const pe = s.pending.find((e) => e.eventId === eventId);
      if (pe) {
        const ev = EVENTS[eventId];
        expect(ev.valid!(s, pe.ctx)).toBe(true);
        got.push({ at: absMonth(s), sit: Number(pe.ctx.sit), text: ev.text(s, pe.ctx), labels: ev.options.filter((z) => !z.last).map((o) => o.labelFn!(s, pe.ctx)) });
        ev.options.forEach((o) => expect(o.hint!(s, pe.ctx)).toMatch(/\d/));
      }
      s.pending = [];
    }
    return got;
  };

  it('a road curator meets a trouble at most once a year, never one of the last three, with answers that belong to it', () => {
    const s = atPost('curator_viarum');
    const got = drive(s, 'post_fiscal', 50 * 12);
    expect(got.length).toBeGreaterThan(10);
    expect(got.length).toBeLessThanOrEqual(50);
    gaps(got.map((g) => g.at), POST_SCENE_GAP);
    const allowed = situationsFor('curator_viarum');
    for (let i = 0; i < got.length; i++) {
      expect(allowed).toContain(got[i].sit);
      for (let k = 1; k <= 3 && i - k >= 0; k++) expect(got[i].sit).not.toBe(got[i - k].sit);
    }
    fresh(got.map((g) => g.text), false);
    // the old one-size answers are gone: a bribe is not answered by being generous to a town
    expect(got.flatMap((g) => g.labels)).not.toContain('Be generous to the town.');
    expect(new Set(got.map((g) => g.sit)).size).toBe(allowed.length);
  });

  it('every post has its own troubles: the fleet fights pirates, the legate raiders, the prefect of Egypt the Nile', () => {
    for (const p of POSTS) {
      const pool = situationsFor(p.id);
      expect(pool.length).toBeGreaterThanOrEqual(4);
      for (const i of pool) { const x = SITUATIONS[p.kind][i]; expect(!x.posts || x.posts.includes(p.id)).toBe(true); }
    }
    const ids = (post: string) => situationsFor(post).map((i) => SITUATIONS[POST_BY_ID[post].kind][i].id);
    expect(ids('praef_classis')).toContain('pirates');
    expect(ids('praef_classis')).not.toContain('raid');
    expect(ids('leg_legionis')).toContain('raid');
    expect(ids('curator_viarum')).not.toContain('oxen');
    expect(ids('procurator')).not.toContain('bridge');
    expect(ids('praef_aegypti')).toContain('nile');
  });

  it('every answer of every trouble states its numbers, and no trouble repeats an answer', () => {
    const s = atPost('praef_urbi');
    for (const kind of Object.keys(SITUATIONS) as (keyof typeof SITUATIONS)[]) {
      for (const x of SITUATIONS[kind]) {
        expect(new Set(x.answers.map((a) => a.label)).size).toBe(3);
        for (const a of x.answers) expect(answerHint(s, a)).toMatch(/\d/);
      }
    }
  });

  it('the legate and the prefect of Egypt are held to the same pace', () => {
    for (const [post, ev] of [['leg_legionis', 'post_military'], ['praef_aegypti', 'post_egypt'], ['praef_annonae', 'post_city']] as const) {
      const got = drive(atPost(post, 60), ev, 30 * 12);
      expect(got.length).toBeGreaterThan(5);
      gaps(got.map((g) => g.at), POST_SCENE_GAP);
      fresh(got.map((g) => g.sit));
    }
  });

  it('the end of a term reads by post, by how it went and by the age, and never twice the same way running', () => {
    const s = atPost('curator_viarum');
    const texts = new Set<string>();
    for (const id of ['curator_viarum', 'leg_legionis', 'praef_classis', 'praef_urbi', 'praef_aegypti']) {
      s.player.post = { ...s.player.post!, id, province: POST_BY_ID[id].abroad ? 'pannonia' : undefined };
      for (const merit of [80, 50, 20]) { s.player.post.merit = merit; for (let v = 0; v < 9; v++) texts.add(postEndText(s, { id, v })); }
    }
    expect(texts.size).toBe(5 * 3 * 9);
    s.player.post!.merit = 80;
    expect(postEndText(s, { id: 'praef_aegypti', v: 0 })).toMatch(/the Palatine/);
    s.year = 290;
    expect(postEndText(s, { id: 'praef_aegypti', v: 0 })).toMatch(/the court/);
    // the queue: ten terms in a row as road curator
    const s2 = atPost('curator_viarum');
    const vs: number[] = [];
    const words: string[] = [];
    for (let t = 0; t < 10; t++) {
      s2.player.post = { id: 'curator_viarum', since: absMonth(s2), until: absMonth(s2), merit: 80 };
      imperialMonthly(s2);
      const pe = s2.pending.find((e) => e.eventId === 'post_ends')!;
      vs.push(Number(pe.ctx.v));
      words.push(EVENTS.post_ends.text(s2, pe.ctx));
      s2.pending = [];
      step(s2);
    }
    fresh(vs);
    fresh(words);
  });

  it('a post is held twice at most (a procurator stewards four provinces), and the offers stop', () => {
    const s = atPost('curator_viarum');
    delete s.player.post;
    player(s).offices.push({ office: 'quaestor', year: s.year - 2 });
    s.player.postsHeld = ['curator_viarum'];
    expect(POST_BY_ID.curator_viarum.needs(s)).toBeNull();
    s.player.postsHeld.push('curator_viarum');
    expect(POST_BY_ID.curator_viarum.needs(s)).toMatch(/two terms/);
    expect(maxTerms('procurator')).toBe(4);
    expect(maxTerms('leg_legionis')).toBe(2);
  });
});

describe('a friend writes from Rome (officia.ts)', () => {
  it('three years apart at least, and never one of the last two letters', () => {
    const s = game(31, 'social');
    const a = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.exiled)!;
    a.senator = true; a.opinion = 30; addBond(s, 'amicitia', a.id, 'friends');
    s.player.inRome = false;
    const got: { at: number; v: number; text: string }[] = [];
    for (let m = 0; m < 900; m++) {
      s.stats.monthsPlayed++;
      a.opinion = 30;
      officiaMonthly(s);
      const pe = s.pending.find((e) => e.eventId === 'friend_in_rome');
      if (pe) got.push({ at: s.stats.monthsPlayed, v: Number(pe.ctx.v), text: EVENTS.friend_in_rome.text(s, pe.ctx) });
      s.pending = [];
    }
    expect(ROME_FRIEND_GAP).toBeGreaterThanOrEqual(36);
    expect(ROME_LETTERS.length).toBeGreaterThanOrEqual(6);
    expect(got.length).toBeGreaterThan(6);
    gaps(got.map((g) => g.at), ROME_FRIEND_GAP);
    fresh(got.map((g) => g.v));
    fresh(got.map((g) => g.text));
    expect(new Set(got.map((g) => g.v)).size).toBeGreaterThanOrEqual(5);
    for (const g of got) expect(g.text).toContain(shortName(a));
  });
});

describe('boyhood (childhood.ts)', () => {
  const ward = (scenario?: string, seed = 3) => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, startAge: 10, scenario });
    s.pending = []; s.player.inRome = true;
    return s;
  };
  const clearCooldowns = (s: GameState) => { for (const k of Object.keys(s.flags)) if (k.startsWith('ev_')) delete s.flags[k]; };

  it('no triumph, no scene: a boy in Rome in AD 98 never watches one', () => {
    const s = ward('trajan');
    expect(isWard(s)).toBe(true);
    expect(unseenTriumph(s)).toBeUndefined();
    expect(EVENTS.child_triumph.weight!(s)).toBe(0);
    for (let i = 0; i < 300; i++) { clearCooldowns(s); expect(pickRandomEvent(s)?.eventId).not.toBe('child_triumph'); }
  });

  it('a triumph this game recorded is watched once, naming the general and his war, and only while it is news', () => {
    const s = ward();
    s.log.push({ year: s.year, month: s.month, text: 'The war against the Testi in Macedonia ends in Roman victory.', kind: 'war' });
    step(s);
    s.log.push({ year: s.year, month: s.month, text: 'Lucius Testius rides in triumph through the streets of Rome.', kind: 'politics' });
    expect(EVENTS.child_triumph.weight!(s)).toBeGreaterThan(0);
    const c = EVENTS.child_triumph.ctx!(s)!;
    expect(c.name).toBe('Lucius Testius');
    const text = EVENTS.child_triumph.text(s, c);
    expect(text).toMatch(/triumph of Lucius Testius over the Testi/);
    expect(EVENTS.child_triumph.title(s, c)).toMatch(/Lucius Testius/);
    expect(EVENTS.child_triumph.weight!(s)).toBe(0);
    expect(EVENTS.child_triumph.ctx!(s)).toBeUndefined();
    // a triumph half a year old is not news
    const s2 = ward();
    s2.log.push({ year: s2.year, month: s2.month, text: 'Lucius Testius rides in triumph through the streets of Rome.', kind: 'politics' });
    for (let m = 0; m < 6; m++) step(s2);
    expect(unseenTriumph(s2)).toBeUndefined();
  });

  it('under the emperors, the triumphs history records, under the emperor who held them', () => {
    const s = ward('trajan');
    expect(reigningPrinceps(s)?.hist).toBe('trajan_f');
    s.year = 107; s.month = 6;
    const t = unseenTriumph(s)!;
    expect(t.name).toBe('Trajan');
    expect(t.over).toBe('Dacia');
    const c = EVENTS.child_triumph.ctx!(s)!;
    expect(EVENTS.child_triumph.text(s, c)).toMatch(/Decebalus/);
    expect(unseenTriumph(s)).toBeUndefined();
    // Domitian's triumph does not happen under Trajan
    const s2 = ward('trajan');
    s2.year = 89; s2.month = 11;
    expect(unseenTriumph(s2)).toBeUndefined();
    // the table runs in order of date, and every emperor it waits for is a man the game knows
    const known = ['contemporaries.ts', 'interludes.ts', 'scenarios.ts'].map((f) => readFileSync(join(__dirname, '../src/data', f), 'utf8')).join('\n');
    for (let i = 0; i < IMPERIAL_TRIUMPHS.length; i++) {
      const x = IMPERIAL_TRIUMPHS[i];
      if (i) expect(x.y * 12 + x.m).toBeGreaterThan(IMPERIAL_TRIUMPHS[i - 1].y * 12 + IMPERIAL_TRIUMPHS[i - 1].m);
      for (const k of [x.under, ...(x.alive ?? [])]) expect(known).toContain(`'${k}'`);
    }
  });

  it('the log lines the triumph scene reads are the ones the engine writes', () => {
    const src = (f: string) => readFileSync(join(__dirname, '../src/engine', f), 'utf8');
    expect(src('senate.ts')).toContain('rides in triumph through the streets of Rome.');
    expect(src('military.ts')).toContain('ends in Roman victory.');
  });

  it('the schoolmaster canes for something new each time, fitting the course, and not more than every two years', () => {
    const s = ward();
    const ev = EVENTS.child_schoolmaster;
    expect(ev.cooldown).toBeGreaterThanOrEqual(24);
    for (const course of ['letters', 'grammar', 'rhetoric', 'law', 'war', 'medicine', 'agronomy']) {
      s.player.schooling = { course, months: 4 };
      const vs: number[] = [];
      const texts: string[] = [];
      for (let i = 0; i < 30; i++) {
        const c = ev.ctx!(s)!;
        vs.push(Number(c.v));
        texts.push(ev.text(s, c));
        expect(schoolScenesFor(course)).toContain(Number(c.v));
        for (const o of ev.options) expect(o.hint!(s, c)).toMatch(/\d/);
      }
      fresh(vs);
      fresh(texts);
      expect(schoolScenesFor(course).length).toBeGreaterThanOrEqual(3);
    }
    expect(SCHOOL_SCENES.length).toBeGreaterThanOrEqual(8);
    // and through the monthly draw: two canings are never closer than the cooldown
    const s2 = ward(undefined, 5);
    s2.player.schooling = { course: 'grammar', months: 4 };
    const ats: number[] = [];
    for (let m = 0; m < 12 * 5; m++) { step(s2); player(s2).birthYear = s2.year - 10; const e = pickRandomEvent(s2); if (e?.eventId === 'child_schoolmaster') ats.push(absMonth(s2)); }
    gaps(ats, 24);
  });

  it('the early toga names only the boys who had taken it by then (Octavian from 48 BC, Marcus Aurelius from AD 136)', () => {
    expect(earlyTogaFamous(-60)).toBe('');
    expect(earlyTogaFamous(97)).toBe('Octavian');
    expect(earlyTogaFamous(140)).toBe('Octavian and Marcus Aurelius');
    const d = DECISIONS.find((x) => x.id === 'child_early_toga')!;
    expect(d.desc).not.toMatch(/Octavian|Marcus Aurelius/);
    const s = ward('trajan');
    s.year = 97;
    const line = d.reqs!(s)[0].label;
    expect(line).toMatch(/as Octavian was/);
    expect(line).not.toMatch(/Marcus Aurelius/);
  });
});

describe('a son in debt (events.ts son_debts)', () => {
  const withSon = () => {
    const s = game(61, 'social');
    const pc = player(s);
    pc.birthYear = s.year - 46;
    const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 20, nomen: pc.nomen, fatherId: pc.id });
    pc.childrenIds = [son.id];
    s.player.money = 1_000_000;
    return { s, son };
  };

  it('a different folly each time, half as dear again each time he relapses, and three years between', () => {
    const { s, son } = withSon();
    const ev = EVENTS.son_debts;
    expect(ev.cooldown).toBeGreaterThanOrEqual(36);
    expect(ev.weight!(s)).toBeGreaterThan(0);
    const got = Array.from({ length: 6 }, () => ev.ctx!(s)!);
    got.forEach((c, n) => {
      expect(c.pid).toBe(son.id);
      expect(c.n).toBe(n);
      expect(c.sum).toBe(Math.round((SON_DEBTS[Number(c.k)].base * (1 + n / 2)) / 100) * 100);
      const text = ev.text(s, c);
      expect(text).toContain(Number(c.sum).toLocaleString());
      if (n === 1) expect(text).toMatch(/again/);
      if (n === 2) expect(text).toMatch(/third time/);
      for (const o of ev.options) expect(o.hint!(s, c)).toMatch(/\d/);
    });
    fresh(got.map((c) => c.k));
    fresh(got.map((c) => ev.text(s, c)));
    // too poor to pay: the paying answers are closed
    s.player.money = 0;
    expect(ev.options[0].blocked!(s, got[5])).toBeTruthy();
    // disowned in the Forum: no one lends to him again
    s.player.money = 1_000_000;
    ev.options[2].effect(s, got[5]);
    expect(ev.weight!(s)).toBe(0);
    expect(ev.ctx!(s)).toBeUndefined();
  });

  it('an old save\'s scene still reads (6,000 at the dice)', () => {
    const { s, son } = withSon();
    const text = EVENTS.son_debts.text(s, { pid: son.id });
    expect(text).toMatch(/6,000/);
  });
});

describe('a rival\'s invective (invective.ts)', () => {
  it('three years apart at least, never the taunt of the last two attacks, nor the same debate twice running', () => {
    const s = game(19, 'social');
    s.player.inRome = true;
    player(s).senator = true;
    const f = Object.values(s.families).find((x) => !x.isPlayer && headOf(s, x)?.senator)!;
    f.relation = -40;
    s.rivals = [{ famId: f.id, plan: 'coalition', progress: 60, since: s.year, memory: [], tags: [] }];
    const got: { at: number; taunt: string; d: number; text: string }[] = [];
    for (let i = 0; i < 2000; i++) {
      s.stats.monthsPlayed++;
      invectiveMonthly(s);
      const pe = s.pending.find((e) => e.eventId === 'rival_invective');
      if (pe) got.push({ at: s.stats.monthsPlayed, taunt: String(pe.ctx.taunt), d: Number(pe.ctx.d), text: EVENTS.rival_invective.text(s, pe.ctx) });
      s.pending = [];
    }
    expect(INVECTIVE_GAP).toBeGreaterThanOrEqual(36);
    expect(TAUNTS.length).toBeGreaterThanOrEqual(12);
    expect(DEBATES.length).toBeGreaterThanOrEqual(6);
    expect(got.length).toBeGreaterThan(10);
    gaps(got.map((g) => g.at), INVECTIVE_GAP);
    fresh(got.map((g) => g.taunt));
    fresh(got.map((g) => g.d), false);
    fresh(got.map((g) => g.text), false);
    expect(new Set(got.map((g) => g.taunt)).size).toBeGreaterThanOrEqual(8);
  });
});

describe('the assizes (provinces.ts case_*)', () => {
  it('each kind of case at most once in two years, never told the same way twice running', () => {
    const s = game(11, undefined, 'patrician');
    giveCommand(s, 'consul', 'macedonia');
    s.pending = [];
    const act = ACTIONS.find((a) => a.id === 'hold_assizes')!;
    const seen: Record<string, { at: number; v: number }[]> = {};
    let quiet = 0;
    for (let m = 0; m < 30 * 12; m++) {
      step(s);
      s.player.command!.docket = 5;
      const out = act.run(s);
      const pe = s.pending.find((e) => e.eventId.startsWith('case_'));
      if (pe) {
        (seen[pe.eventId] ??= []).push({ at: absMonth(s), v: Number(pe.ctx.v) });
        EVENTS[pe.eventId].options.forEach((o) => expect(o.hint!(s, pe.ctx)).toMatch(/\d/));
      } else { quiet++; expect(out).toMatch(/Nothing on this circuit/); }
      s.pending = [];
    }
    for (const xs of Object.values(seen)) { gaps(xs.map((x) => x.at), CASE_COOLDOWN); fresh(xs.map((x) => x.v), false); }
    expect(Object.keys(seen).sort()).toEqual(CASES.filter((c) => !(c.id in LATE_CASES)).map((c) => `case_${c.id}`).sort()); // the late empire's kinds have their years (r613)
    expect(quiet).toBeGreaterThan(0);
    const boundary = seen.case_boundary.map((x) => x.v);
    expect(new Set(boundary).size).toBeGreaterThanOrEqual(4);
    fresh(boundary);
  });

  it('every telling of every case has its own words and its numbers', () => {
    const s = game(11, undefined, 'patrician');
    giveCommand(s, 'consul', 'macedonia');
    expect(CASES.find((c) => c.id === 'boundary')!.variants.length).toBeGreaterThanOrEqual(6);
    for (const c of CASES) {
      expect(c.variants.length).toBeGreaterThanOrEqual(3);
      const ev = EVENTS[`case_${c.id}`];
      const texts = new Set<string>();
      c.variants.forEach((_, v) => {
        const ctx = { city: 'Pella', v };
        texts.add(ev.text(s, ctx));
        ev.options.forEach((o) => expect(o.hint!(s, ctx)).toMatch(/\d/));
      });
      expect(texts.size).toBe(c.variants.length);
    }
  });
});

describe('the governor\'s bargain (provinces.ts staff_extortion)', () => {
  const setup = () => {
    const s = game(71, 'social');
    const men = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && !p.hist && p.id !== s.playerId && p.familyId !== s.playerFamilyId && !p.currentOffice && age(s, p) >= 24 && age(s, p) <= 45);
    const gov = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.senator && p.id !== s.playerId && !men.includes(p))!;
    for (const p of Object.values(s.people)) p.traits = p.traits.filter((t) => t !== 'greedy' && t !== 'deceitful');
    gov.traits = ['honest', 'stoic'];
    s.player.staffPost = { governorId: gov.id, province: 'macedonia', role: 'tribune', untilYear: s.year + 5 };
    return { s, gov, men };
  };

  it('an honest governor with honest men about him is never accused, however long you serve', () => {
    const { s, gov } = setup();
    expect(extortioner(s, gov)).toBeUndefined();
    for (let m = 0; m < 36; m++) {
      delete s.flags.staffExtortionAsked;
      s.pending = [];
      provincesMonthly(s);
      expect(s.pending.some((e) => e.eventId === 'staff_extortion')).toBe(false);
    }
  });

  it('a greedy colleague is the one who offers, never the honest governor; a corrupt governor offers himself', () => {
    const { s, gov, men } = setup();
    const aide = men[0];
    aide.traits = [...aide.traits.filter((t) => t !== 'honest'), 'greedy'];
    for (let i = 0; i < 20; i++) expect(extortioner(s, gov)?.id).toBe(aide.id);
    const ctx = { pid: aide.id, v: 1 };
    expect(EVENTS.staff_extortion.title(s, ctx)).toMatch(/Colleague/);
    const text = EVENTS.staff_extortion.text(s, ctx);
    expect(text).toContain(shortName(aide));
    expect(text).toContain(shortName(gov));
    expect(text).toMatch(/behind the governor's back/);
    for (const o of EVENTS.staff_extortion.options) expect(o.hint!(s, ctx)).toMatch(/\d/);
    gov.traits = ['greedy'];
    expect(extortioner(s, gov)?.id).toBe(gov.id);
    expect(EVENTS.staff_extortion.title(s, { pid: gov.id, v: 0 })).toMatch(/Governor/);
    // an old save's scene, with no one named: the governor, as before
    expect(EVENTS.staff_extortion.title(s, {})).toMatch(/Governor/);
  });
});

describe('the odds on an action before its target is chosen (officia.ts, imperial.ts, favours.ts)', () => {
  /** what the Actions panel shows (odds with no target) against the best of the targets the picker offers */
  const tag = (s: GameState, id: string) => {
    const a = ACTIONS.find((x) => x.id === id)!;
    const offered = a.arg!.options(s).filter((o) => !o.disabled).map((o) => a.odds!(s, o.value)!);
    return { shown: a.odds!(s), best: Math.max(...offered), offered: offered.length };
  };

  it('asking a favour shows the best man\'s odds, not 0%', () => {
    const s = game(61);
    s.player.inRome = true;
    const men = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.exiled && age(s, p) >= 30).slice(0, 3);
    men.forEach((p, i) => { p.opinion = 20 + i * 25; p.senator = true; });
    const t = tag(s, 'ask_favour');
    expect(t.offered).toBeGreaterThan(0);
    expect(t.shown).toBeGreaterThan(0);
    expect(t.shown).toBeCloseTo(t.best, 10);
  });

  it('a petition for a post shows the odds of the best post open to you', () => {
    const s = game(62, 'trajan');
    expect(reigningPrinceps(s)).toBeDefined();
    player(s).birthYear = s.year - 19; // old enough to be a broad-stripe tribune, the first post a senator's son asks for
    s.families[s.playerFamilyId].prestige = 40;
    const t = tag(s, 'petition_post');
    expect(t.offered).toBeGreaterThan(0);
    expect(t.shown).toBeGreaterThan(0);
    expect(t.shown).toBeCloseTo(t.best, 10);
  });

  it('calling in a favour shows the odds of the man most likely to pay who can help now', () => {
    const s = game(63, 'social');
    s.player.inRome = true;
    meet(s, 'poet', 'whom you paid for an epigram', 1);
    meet(s, 'client', 'whose case you won', 4); // he can only canvass at an election, and there is none
    const t = tag(s, 'call_favour');
    expect(t.offered).toBe(1);
    expect(t.shown).toBeCloseTo(t.best, 10);
    expect(t.shown).toBeGreaterThan(0);
  });
});
