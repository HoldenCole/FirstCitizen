// Round 472: tongues. The languages a Roman speaks and how he came by each (engine/linguae.ts): Latin his own, Greek from
// the grammaticus and the rhetors (fluent from Athens or Rhodes), a people's tongue from years among them, a working
// tongue from one of them under his roof; and what each opens, with the odds the hint shows rolled by the effect: an
// audience abroad without an interpreter, the border market, envoys answered in their own tongue, a friend's franker
// letter, a letter taken on the road (engine/interpres.ts). Save version 17 seeds an old save's tongues; an heir starts
// with his own.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { migrate } from '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { SAVE_VERSION, createNewGame, makePerson } from '../src/engine/newgame';
import { COURSES } from '../src/data/schools';
import { attend } from '../src/engine/education';
import { playerDies } from '../src/engine/family';
import { flatterOdds, plainOdds } from '../src/engine/abroad';
import { MARKET } from '../src/engine/vicinus';
import { DOOR, ENVOY } from '../src/engine/foreign';
import { foreignOf } from '../src/engine/foreignState';
import { exterKey, knowExterus } from '../src/engine/exteri';
import { ownTongue } from '../src/engine/amiciExteri';
import { LETTER, letterWar } from '../src/engine/interpres';
import { hostNames } from '../src/engine/hospites';
import { provState } from '../src/engine/provstate';
import {
  TONGUE_AMONG, TONGUE_EDGE, TONGUE_HOUSE, TONGUE_MARKET, TONGUE_REGARD, amongNow, learningLines, linguaeMonthly, newTongues,
  placeTongues, provinceTongues, schoolTongue, seedTongues, spanWords, speaks, tongueLevel, tongueLines, tongueName, tongueOf, tongueRule,
} from '../src/engine/linguae';
import { provinceNameIn } from '../src/data/world';
import { rand } from '../src/engine/rng';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

type Ctx = Record<string, string | number>;
const game = (background = 'nobilis', scenario = 'catiline', seed = 7): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario } as never);
  s.pending = []; s.log = [];
  return s;
};
const months = (s: GameState, n: number) => { for (let i = 0; i < n; i++) linguaeMonthly(s); };
/** A clone whose next roll falls in [lo, hi). */
function rollIn(s: GameState, lo: number, hi: number): GameState {
  for (let k = 1; k < 200_000; k++) { const r = rand({ rng: k } as GameState); if (r >= lo && r < hi) { const t = structuredClone(s); t.rng = k; return t; } }
  throw new Error('no roll');
}
const rolled = (s: GameState, p: number, win: boolean): GameState => (win ? rollIn(s, 0, p) : rollIn(s, p, 1));

describe('Round 472: which tongue each people speaks', () => {
  it('powers and provinces map to their tongues, by rule where no entry names them', () => {
    expect(['carthage', 'numidia', 'mauri'].map(tongueOf)).toEqual(['punic', 'punic', 'punic']);
    expect(['gauls', 'britons', 'galatians'].map(tongueOf)).toEqual(['celtic', 'celtic', 'celtic']);
    expect(['parthia', 'persia', 'armenia'].map(tongueOf)).toEqual(['persian', 'persian', 'persian']);
    expect(['judaea', 'nabataeans', 'palmyra'].map(tongueOf)).toEqual(['aramaic', 'aramaic', 'aramaic']);
    expect(['germans', 'goths', 'thracians', 'dacians', 'iberians'].map(tongueOf)).toEqual(['germanic', 'germanic', 'thracian', 'thracian', 'iberian']);
    expect(['ptolemies', 'seleucids', 'cretans'].map(tongueOf)).toEqual(['greek', 'greek', 'greek']);
    expect(tongueOf('sarmatians')).toBeUndefined();
    expect(tongueName('persian', -53)).toBe('Parthian');
    expect(tongueName('persian', 260)).toBe('Persian');
    expect(provinceTongues('syria', -50)).toEqual(['greek', 'aramaic']);
    expect(provinceTongues('hispania_ulterior', -100)).toEqual(['iberian']);
    expect(provinceTongues('hispania_ulterior', 14)).toEqual([]);
    expect(provinceTongues('gallia_cisalpina', -90)).toEqual(['celtic']);
    expect(provinceTongues('gallia_cisalpina', -40)).toEqual([]);
    expect(provinceTongues('pannonia', 14)).toEqual([]);
    expect(placeTongues('Rhodes', -60)).toEqual(['greek']);
    expect(placeTongues('Pandateria', 10)).toEqual([]);
    expect(spanWords(30)).toBe('two and a half years');
    expect(spanWords(18)).toBe('a year and a half');
    expect(spanWords(72)).toBe('six years');
  });
});

describe('Round 472: how he comes by a tongue', () => {
  it('a new game: Latin his own, Greek from his schooling; a provincial has his mother\'s tongue', () => {
    const s = game();
    expect(s.player.tongues!.latin).toMatchObject({ level: 3, how: 'your own tongue' });
    expect(s.player.diplomas).toContain('grammar');
    expect(s.player.tongues!.greek).toMatchObject({ level: 1, how: 'from the grammaticus' });
    const pl = game('plebs');
    expect(pl.player.diplomas ?? []).not.toContain('grammar');
    expect(tongueLevel(pl, 'greek')).toBe(0);
    const pr = game('provincial', 'nero');
    expect(pr.player.tongues!.iberian).toMatchObject({ level: 3, how: 'your mother\'s tongue' });
    expect(pr.player.tongues!.latin.level).toBe(2);
    expect(tongueLines(pr)[0]).toBe('Iberian, your mother\'s tongue');
    expect(tongueLines(pr)[1]).toBe('Latin (fluent), learned among the Romans of your province');
  });

  it('the schools: the grammaticus gives working Greek, the rhetors add to it, Athens makes it fluent', () => {
    const s = game('plebs');
    s.player.schooling = { course: 'grammar', months: COURSES.grammar.months - 1 };
    s.player.money = 10_000; s.player.inRome = true; s.flags.lessonAt = -1;
    const out = attend(s);
    expect(out).toContain('Greek: a working tongue');
    expect(s.player.tongues!.greek).toMatchObject({ level: 1, how: 'from the grammaticus' });
    expect(s.log.some((l) => l.text.startsWith('Your grammaticus has taught you Greek'))).toBe(true);
    expect(schoolTongue(s, COURSES.rhetoric)).toBe('');
    expect(s.player.tongues!.greek.how).toBe('from the grammaticus and the rhetors');
    expect(schoolTongue(s, COURSES.philosophy_stoa)).toBe('Greek: fluent');
    expect(s.player.tongues!.greek).toMatchObject({ level: 2, how: 'from the schools of Athens' });
    expect(schoolTongue(s, COURSES.rhodes)).toBe(''); // fluent already
  });

  it('years among a people: a working tongue at 30 months, fluency at 72, each logged with how', () => {
    const s = game('plebs');
    s.player.inRome = false;
    s.player.command = { province: 'africa', legions: 2, loyalty: 60, untilYear: s.year + 9, extorted: 0 } as never;
    expect(amongNow(s)).toEqual({ tongues: ['punic'], at: `in ${provinceNameIn('africa', s.year)}` });
    months(s, TONGUE_AMONG.working - 1);
    expect(speaks(s, 'punic')).toBe(false);
    expect(learningLines(s)).toContain(`Punic: ${TONGUE_AMONG.working - 1} months among its speakers, the last in ${provinceNameIn('africa', s.year)}; ${TONGUE_AMONG.working} give a working tongue`);
    months(s, 1);
    expect(s.player.tongues!.punic).toMatchObject({ level: 1, how: `from two and a half years in ${provinceNameIn('africa', s.year)}` });
    expect(s.log.at(-1)!.text).toBe(`Two and a half years in ${provinceNameIn('africa', s.year)}: you can get by in Punic now, enough to bargain, give an order and follow what is said in front of you.`);
    months(s, TONGUE_AMONG.fluent - TONGUE_AMONG.working);
    expect(s.player.tongues!.punic).toMatchObject({ level: 2, how: `from six years in ${provinceNameIn('africa', s.year)}` });
    expect(tongueLines(s)).toContain(`Punic (fluent), from six years in ${provinceNameIn('africa', s.year)}`);
    // Syria teaches both its tongues; schooled Greek goes on to fluency, and its line keeps the school
    const t = game();
    t.player.inRome = false;
    t.player.staffPost = { governorId: 'x', province: 'syria', role: 'legate', untilYear: t.year + 9 } as never;
    months(t, TONGUE_AMONG.fluent);
    expect(t.player.tongues!.aramaic.level).toBe(2);
    expect(t.player.tongues!.greek).toMatchObject({ level: 2, how: `from the grammaticus, and six years in ${provinceNameIn('syria', t.year)}` });
  });

  it('months in more than one place say so, and exile, a court and captivity count', () => {
    const s = game('plebs');
    s.player.inRome = false;
    s.player.command = { province: 'sicilia', legions: 2, loyalty: 60, untilYear: s.year + 9, extorted: 0 } as never;
    months(s, 12);
    s.player.command = { province: 'asia', legions: 2, loyalty: 60, untilYear: s.year + 9, extorted: 0 } as never;
    months(s, TONGUE_AMONG.working - 12);
    expect(s.player.tongues!.greek.how).toBe(`from two and a half years among men who speak it, the last of them in ${provinceNameIn('asia', s.year)}`);
    const e = game('plebs');
    player(e).exiled = true; e.sflags.exsAt = 'rhodes';
    expect(amongNow(e)).toEqual({ tongues: ['greek'], at: 'in exile at Rhodes' });
    e.sflags.exsAt = 'pandateria';
    expect(amongNow(e)!.tongues).toEqual([]);
    e.sflags.refugeCourt = 'parthia';
    expect(amongNow(e)).toEqual({ tongues: ['persian'], at: 'among the Parthians' });
    const c = game('plebs');
    c.sflags.capt = 'cimbri'; c.sflags.captId = c.playerId; c.sflags.captWho = 'the Cimbri';
    expect(amongNow(c)).toEqual({ tongues: ['germanic'], at: 'as a prisoner of the Cimbri' });
  });

  it('one of a people under his roof gives a working tongue in three years, if he came old enough to have it', () => {
    const s = game('plebs');
    const boy = knowExterus(s, 'gauls', 'Divico', 'boy', { born: s.year - 12, at: 'house' });
    knowExterus(s, 'numidia', 'Masgaba', 'prince', { born: s.year - 4, at: 'house' });
    expect(amongNow(s)).toBeUndefined();
    months(s, TONGUE_HOUSE.months - 1);
    expect(speaks(s, 'celtic')).toBe(false);
    expect(learningLines(s)).toContain(`Celtic: ${TONGUE_HOUSE.months - 1} months with one of its speakers under your roof; ${TONGUE_HOUSE.months} give a working tongue`);
    months(s, 1);
    expect(s.player.tongues!.celtic).toMatchObject({ level: 1, how: `from ${boy.name}, a boy of the Gauls raised in your house` });
    expect(s.log.at(-1)!.text).toContain('with Divico under your roof: you can get by in Celtic now');
    expect(tongueLevel(s, 'punic')).toBe(0); // the prince came at four, and learned Latin instead
    months(s, 200);
    expect(s.player.tongues!.celtic.level).toBe(1); // never fluency from the house
    // abroad, the house teaches nothing
    const t = game('plebs');
    knowExterus(t, 'gauls', 'Divico', 'boy', { born: t.year - 12, at: 'house' });
    t.player.inRome = false;
    t.player.command = { province: 'italia', legions: 2, loyalty: 60, untilYear: t.year + 9, extorted: 0 } as never;
    months(t, TONGUE_HOUSE.months);
    expect(tongueLevel(t, 'celtic')).toBe(0);
  });
});

describe('Round 472: what a tongue opens, at the odds the hint shows', () => {
  it('an audience abroad: plain words and flattery gain his tongue\'s edge, shown and rolled', () => {
    const s = game();
    const id = 'numidia';
    const f = foreignOf(s, id);
    f.attitude = 0; f.you = 0; delete f.friend;
    const p0 = plainOdds(s, id), q0 = flatterOdds(s, id);
    s.player.tongues!.punic = { level: 2, how: 'from six years in Africa' };
    const p1 = plainOdds(s, id), q1 = flatterOdds(s, id);
    expect(p1 - p0).toBeCloseTo(TONGUE_EDGE[2]);
    expect(q1 - q0).toBeCloseTo(TONGUE_EDGE[2]);
    const ev = EVENTS.abroad_audience;
    const c: Ctx = { pid: id, o: 0 };
    expect(ev.options[0].hint!(s, c)).toContain(`${Math.round(p1 * 100)}% (oratory; you speak Punic: +10%)`);
    expect(ev.options[1].hint!(s, c)).toContain(`${Math.round(q1 * 100)}% (intrigue; you speak Punic: +10%)`);
    // a roll between the old odds and the new: it wins with the tongue, and would have lost without it
    const won = rollIn(s, p0, p1);
    expect(ev.options[0].effect(won, c)).toContain('agrees to it');
    const lost = rollIn(s, p0, p1);
    delete lost.player.tongues!.punic;
    expect(ev.options[0].effect(lost, c)).toContain('refuses every point');
    // working: half the edge
    s.player.tongues!.punic.level = 1;
    expect(plainOdds(s, id) - p0).toBeCloseTo(TONGUE_EDGE[1]);
  });

  it('the border market: the open market\'s risk falls when he speaks their tongue, and that risk is rolled', () => {
    const s = game('nobilis', 'catiline', 3);
    s.year = -70; s.month = 0; s.world.wars = []; s.player.inRome = false; s.player.money = 100_000;
    s.player.command = { province: 'gallia_transalpina', legions: 2, loyalty: 60, untilYear: -68, extorted: 0 } as never;
    const c: Ctx = { power: 'gauls', name: hostNames(s, 'gauls')[0], prov: 'gallia_transalpina', o: 0 };
    const ev = EVENTS.vicinus_market;
    expect(ev.options[1].hint!(s, c)).toContain(`${Math.round(MARKET.openRisk * 100)}% chance`);
    s.player.tongues!.celtic = { level: 1, how: 'from Divico' };
    const risk = MARKET.openRisk - TONGUE_MARKET;
    const hint = ev.options[1].hint!(s, c);
    expect(hint).toContain(`${Math.round(risk * 100)}% chance`);
    expect(hint).toContain('you speak Celtic and know a trader from a scout: −10%');
    const f = foreignOf(s, 'gauls'); const ps = provState(s, 'gallia_transalpina');
    let bad = 0; const N = 3000;
    for (let i = 0; i < N; i++) {
      s.rng = 1000 + i * 7919;
      f.you = 0; f.attitude = 0; ps.prosperity = 50; ps.rep = 0; ps.unrest = 30;
      ev.options[1].effect(s, c);
      if (ps.rep !== 0) bad++;
    }
    expect(Math.abs(bad / N - risk)).toBeLessThan(0.03);
  });

  it('envoys answered in their own tongue: a little more of their court\'s regard, shown in the hint', () => {
    const s = game();
    s.player.tongues!.punic = { level: 1, how: 'x' };
    const env = EVENTS.foreign_envoys;
    const c: Ctx = { power: 'numidia', kind: 'complaint', open: 1 };
    const f = foreignOf(s, 'numidia');
    f.attitude = 0; f.you = 0;
    expect(env.options[0].hint!(s, c)).toContain(`their regard for you +${ENVOY.forYou + TONGUE_REGARD} (you answer them in Punic: +${TONGUE_REGARD})`);
    env.options[0].effect(s, c);
    expect(f.you).toBe(ENVOY.forYou + TONGUE_REGARD);
    const door = EVENTS.foreign_door;
    const d: Ctx = { power: 'numidia', name: 'Bomilcar', ask: 0 };
    f.you = 0;
    expect(door.options[1].hint!(s, d)).toBe(`Their regard for you +${DOOR.hear + TONGUE_REGARD} (you answer them in Punic: +${TONGUE_REGARD})`);
    door.options[1].effect(s, d);
    expect(f.you).toBe(DOOR.hear + TONGUE_REGARD);
    // without the tongue, as before
    delete s.player.tongues!.punic;
    f.you = 0;
    expect(door.options[1].hint!(s, d)).toBe(`Their regard for you +${DOOR.hear}`);
  });

  it('a friend abroad who writes in his own tongue adds one more true line', () => {
    const s = game();
    const x = knowExterus(s, 'numidia', 'Gauda', 'friend', {});
    expect(ownTongue(s, x)).toBe('');
    s.player.tongues!.punic = { level: 1, how: 'x' };
    const f = foreignOf(s, 'numidia');
    f.you = 12;
    const line = ownTongue(s, x);
    expect(line).toContain('writes it in Punic, which you read');
    expect(line).toContain('the court\'s regard for you stands at 12');
    expect(line).toContain(`their strength at ${Math.round(f.might)} in a hundred`);
    expect(EVENTS.ext_news_answer.text(s, { key: exterKey('numidia', 'Gauda'), o: 0 })).toContain('writes it in Punic');
  });

  it('a letter taken on the road: read by himself at his level\'s odds, or by the interpreters at theirs', () => {
    const s = game();
    s.player.inRome = false;
    s.world.wars = [{ id: 'wg', name: 'the Revolt in Gaul', province: 'gallia_transalpina', enemyStrength: 50, startedYear: s.year, progress: 0, severity: 2 } as never];
    s.player.command = { province: 'gallia_transalpina', legions: 2, loyalty: 60, untilYear: s.year + 2, extorted: 0, war: 'wg' } as never;
    expect(letterWar(s)!.tongue).toBe('celtic');
    const ev = EVENTS.interpres_letter;
    expect(ev.weight!(s)).toBe(LETTER.weight);
    const c = ev.ctx!(s)!;
    expect(ev.valid!(s, c)).toBe(true);
    for (let o = 0; o < 3; o++) expect(ev.text(s, { ...c, o })).toContain('Celtic');
    expect(ev.text(s, c)).toContain('You do not read Celtic');
    expect(ev.options[0].hidden!(s, c)).toBe(true);
    expect(ev.options[0].blocked!(s, c)).toBe('You do not read Celtic.');
    const progress = (t: GameState) => t.world.wars[0].progress;
    // the interpreters: 60%
    expect(ev.options[1].hint!(s, c)).toContain(`${Math.round(LETTER.interp * 100)}%`);
    let t = rolled(s, LETTER.interp, true); ev.options[1].effect(t, c); expect(progress(t)).toBe(LETTER.right);
    t = rolled(s, LETTER.interp, false); ev.options[1].effect(t, c); expect(progress(t)).toBe(LETTER.wrong);
    // a working tongue: 80%
    s.player.tongues!.celtic = { level: 1, how: 'x' };
    expect(ev.options[0].hidden!(s, c)).toBe(false);
    expect(ev.options[0].blocked!(s, c)).toBeNull();
    expect(ev.options[0].hint!(s, c)).toContain(`${Math.round(LETTER.self[1] * 100)}% (your working Celtic)`);
    t = rolled(s, LETTER.self[1], true); ev.options[0].effect(t, c); expect(progress(t)).toBe(LETTER.right);
    t = rolled(s, LETTER.self[1], false); ev.options[0].effect(t, c); expect(progress(t)).toBe(LETTER.wrong);
    // fluent: certain, whatever the roll
    s.player.tongues!.celtic.level = 2;
    expect(ev.options[0].hint!(s, c)).toContain('Certain');
    t = rolled(s, 0.999, false); ev.options[0].effect(t, c); expect(progress(t)).toBe(LETTER.right);
    // to Rome, unread
    const dig = player(s).dignitas;
    ev.options[2].effect(s, c);
    expect(player(s).dignitas).toBe(dig + LETTER.romeDig);
    // no war, or a war in a land with no tongue the game knows: no letter
    s.world.wars = [];
    expect(ev.weight!(s)).toBe(0);
    expect(ev.valid!(s, c)).toBe(false);
  });
});

describe('Round 472: the character sheet, the heir, and old saves', () => {
  it('the sheet lists his tongues best first, each with how he came by it', () => {
    const s = game();
    s.player.tongues!.punic = { level: 2, how: 'from six years in Africa' };
    s.player.tongues!.celtic = { level: 0, how: '', m: 4, w: 'in Gallia Transalpina' };
    expect(tongueLines(s)).toEqual(['Latin, your own tongue', 'Punic (fluent), from six years in Africa', 'Greek (working), from the grammaticus']);
    expect(learningLines(s)).toEqual([`Celtic: 4 months among its speakers, the last in Gallia Transalpina; ${TONGUE_AMONG.working} give a working tongue`]);
    expect(tongueRule()).toContain('Two and a half years among a people give a working tongue and six years a fluent one');
  });

  it('an heir does not inherit his father\'s tongues: he has Latin and the Greek of his own schooling', () => {
    const s = game('nobilis', 'catiline', 13);
    s.player.tongues!.punic = { level: 2, how: 'from six years in Africa' };
    const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 20, nomen: 'Vibius', praenomen: 'Lucius', faction: 'moderates', fatherId: s.playerId });
    player(s).childrenIds.push(son.id);
    son.diplomas = ['letters', 'grammar'];
    playerDies(s, 'of a fever');
    expect(s.playerId).toBe(son.id);
    expect(s.player.tongues!.punic).toBeUndefined();
    expect(s.player.tongues!.latin).toMatchObject({ level: 3, how: 'your own tongue', since: s.year - 20 });
    expect(s.player.tongues!.greek).toMatchObject({ level: 1, how: 'from the grammaticus' });
    expect(newTongues(s)).toEqual(s.player.tongues);
  });

  it('an old v16 save gets its tongues from what it knows of him; a save that has them keeps them', () => {
    const s = game('nobilis', 'catiline', 11);
    const y = s.year;
    s.provinces.africa = { ...(s.provinces.africa ?? {}), governed: [y - 6, y - 5, y - 4] } as never;
    s.player.diplomas = ['letters', 'grammar', 'rhetoric', 'philosophy_stoa'];
    knowExterus(s, 'gauls', 'Divico', 'boy', { born: y - 16, at: 'house' }).since = y - 4;
    const old = JSON.parse(JSON.stringify(s));
    old.version = 16;
    delete old.player.tongues;
    const m = migrate(old);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(17); // v17 brought the tongues; later versions keep them (R492: v18)
    expect(m.version).toBe(SAVE_VERSION);
    const ts = m.player.tongues!;
    expect(ts.latin.level).toBe(3);
    expect(ts.greek).toMatchObject({ level: 2, how: 'from the schools of Athens' });
    expect(ts.punic).toMatchObject({ level: 1, how: `from three years in ${provinceNameIn('africa', y - 6)}` });
    expect(ts.celtic).toMatchObject({ level: 1, how: 'from Divico, a boy of the Gauls raised in your house' });
    expect(seedTongues(m)).toEqual(ts); // pure
    const kept = JSON.parse(JSON.stringify(m));
    kept.version = 16;
    kept.player.tongues = { latin: { level: 3, how: 'your own tongue' } };
    expect(Object.keys(migrate(kept).player.tongues!)).toEqual(['latin']);
  });
});
