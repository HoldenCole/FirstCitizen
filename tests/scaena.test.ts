import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { player } from '../src/engine/util';
import { living } from '../src/engine/arcs';
import { setStatus } from '../src/engine/faithState';
import { rel } from '../src/engine/religionState';
import {
  scaenaMonthly, scaenaOdds, protege, takeOn, starById, patronCost, stageKey, STARS,
  PATRON, SNUB, RELEASE, RIOT, CLAQ, SHUT, FLOWERS, SON, STAGE, LABERIUS, ATHENS, PASSAGE, CAESAR_PAYS,
} from '../src/engine/scaena';
import type { GameState, PendingEvent, Person } from '../src/engine/types';

const IDS = ['scaena_star', 'scaena_riot', 'scaena_ban', 'scaena_son', 'scaena_stage', 'scaena_laberius'];
const pct = (p: number) => `${Math.round(p * 100)}%`;

/** A man of thirty-five at home in Rome in the year given, with money, free of office, army and exile. */
function game(year: number, seed = 41): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario: year < 0 ? 'catiline' : 'trajan' });
  s.year = year; s.month = 5; s.pending = [];
  s.era = year >= -27 ? 'principate' : 'republic';
  const pc = player(s);
  pc.birthYear = year - 35; pc.birthMonth = 0; pc.exiled = false; pc.senator = false; pc.dignitas = 50; pc.currentOffice = undefined;
  s.player.inRome = true; s.player.money = 100_000; s.player.popularity = 40; s.player.influence = 20; s.player.stress = 10;
  delete s.player.command; delete s.player.staffPost; delete s.player.soldier; delete s.player.post;
  delete s.sflags.ward; delete s.flags.equestrian;
  return s;
}
/** The man history gives the throne to, reigning. */
function emperor(s: GameState, hist: string): Person {
  let p = Object.values(s.people).find((x) => x.alive && x.hist === hist);
  if (!p) { p = Object.values(s.people).find((x) => x.alive && x.gender === 'm' && !x.hist && x.familyId !== s.playerFamilyId)!; p.hist = hist; }
  s.era = 'principate'; s.princepsId = p.id;
  return p;
}
function son(s: GameState, years: number): Person {
  const p = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - years, birthMonth: 0, nomen: player(s).nomen });
  p.fatherId = s.playerId; s.people[p.id] = p; player(s).childrenIds.push(p.id);
  return p;
}
/** Months pass until the scene wanted comes; other scenes go unanswered. */
function drive(s: GameState, id: string, n = 8000): PendingEvent | undefined {
  for (let i = 0; i < n; i++) {
    s.stats.monthsPlayed++;
    scaenaMonthly(s);
    const e = s.pending.find((x) => x.eventId === id);
    if (e) { s.pending = [e]; return e; }
    s.pending = [];
  }
  return undefined;
}
function quiet(s: GameState, id: string, n = 3000): boolean {
  return drive(s, id, n) === undefined;
}

it('under Augustus a pantomime star asks for your patronage; a patron pays, is cheered, and keeps him', () => {
  const s = game(-20); emperor(s, 'octavian');
  const e = drive(s, 'scaena_star')!;
  expect(['pylades', 'bathyllus']).toContain(e.ctx.star);
  expect(EVENTS.scaena_star.text(s, e.ctx)).toContain(e.ctx.star === 'pylades' ? 'Bathyllus' : 'Pylades');
  expect(EVENTS.scaena_star.options[0].hint!(s, e.ctx)).toContain(`${pct(scaenaOdds(s, 'frown'))} the Senate`);
  const money = s.player.money; const pop = s.player.popularity;
  resolveEvent(s, 0);
  expect(s.player.money).toBe(money - patronCost(s));
  expect(s.player.popularity).toBe(pop + PATRON.pop);
  expect(protege(s)?.id).toBe(e.ctx.star);
  // nobody else comes asking while you keep him, and the heir of the house does not inherit him
  expect(quiet(s, 'scaena_star')).toBe(true);
  s.playerId = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.familyId === s.playerFamilyId)?.id ?? 'nobody';
  expect(protege(s)).toBeUndefined();
});

it('no pantomime before Augustus: comedy and tragedy in the Republic, Roscius and Aesopus in Cicero\'s Rome', () => {
  const cases: [number, number][] = [[-200, 1], [-160, 2], [-120, 3], [-70, 4], [-40, 5], [-25, 6]];
  for (const [year, seed] of cases) {
    const s = game(year, seed);
    const e = drive(s, 'scaena_star');
    expect(e, `a star in ${year}`).toBeTruthy();
    expect(starById(String(e!.ctx.star))?.art).not.toBe('pantomime');
    if (year === -200) expect(e!.ctx.star).toBe('pellio');
    if (year === -70) expect(['roscius', 'aesopus']).toContain(e!.ctx.star);
  }
  expect(STARS.filter((x) => x.art === 'pantomime').every((x) => x.from >= -22)).toBe(true);
  // the Republic's frown is lighter than the Principate's
  expect(scaenaOdds(game(-70), 'frown')).toBeLessThan(scaenaOdds(game(-20), 'frown'));
});

it('Caligula\'s Mnester: to turn him away is dignified, and offends the Princeps who adores him', () => {
  const s = game(39); const cal = emperor(s, 'caligula'); cal.opinion = 0;
  const e = drive(s, 'scaena_star')!;
  expect(e.ctx.star).toBe('mnester');
  expect(EVENTS.scaena_star.options[2].hint!(s, e.ctx)).toContain(`opinion ${'−'}5`);
  const dig = player(s).dignitas; const pop = s.player.popularity;
  resolveEvent(s, 2);
  expect(player(s).dignitas).toBe(dig + SNUB.dig);
  expect(s.player.popularity).toBe(pop + SNUB.pop);
  expect(cal.opinion).toBe(SNUB.loved);
  expect(protege(s)).toBeUndefined();
});

it('a riot at a praetor\'s games: the factions fight, and the man in the chair answers for it', () => {
  const s = game(10); emperor(s, 'octavian'); player(s).currentOffice = 'praetor';
  const e = drive(s, 'scaena_riot')!;
  expect(e.ctx.role).toBe('magistrate');
  expect(EVENTS.scaena_riot.options[0].hint!(s, e.ctx)).toContain(`Martial check ${pct(scaenaOdds(s, 'quell'))}`);
  const dig = player(s).dignitas; const pop = s.player.popularity; const opt = s.player.standing.optimates;
  resolveEvent(s, 1);
  expect(player(s).dignitas).toBe(dig + RIOT.flogDig);
  expect(s.player.popularity).toBe(pop + RIOT.flogPop);
  expect(s.player.standing.optimates).toBe(opt + RIOT.flogOpt);
});

it('a patron\'s dancer: his fans riot under your name, and you may let him go', () => {
  const s = game(10); emperor(s, 'octavian');
  takeOn(s, starById('g:pantomime:Pierus')!);
  const e = drive(s, 'scaena_riot')!;
  expect(e.ctx.role).toBe('patron');
  expect(e.ctx.a).toBe('Pierus');
  expect(EVENTS.scaena_riot.options[1].hint!(s, e.ctx)).toContain(pct(scaenaOdds(s, 'blood')));
  const pop = s.player.popularity; const dig = player(s).dignitas;
  resolveEvent(s, 2);
  expect(protege(s)).toBeUndefined();
  expect(s.player.popularity).toBe(pop + CLAQ.dropPop);
  expect(player(s).dignitas).toBe(dig + CLAQ.dropDig);
  // no theatre riots before the pantomime came
  const r = game(-70); takeOn(r, starById('roscius')!); player(r).currentOffice = 'praetor';
  expect(quiet(r, 'scaena_riot')).toBe(true);
});

it('Tiberius banishes the dancers in AD 23: the patron must choose, and nobody seeks a patron while they are gone', () => {
  const s = game(23); emperor(s, 'tiberius_c');
  takeOn(s, starById('g:pantomime:Hylas')!);
  const e = drive(s, 'scaena_ban')!;
  expect(e.ctx.kind).toBe('ban');
  expect(EVENTS.scaena_ban.text(s, e.ctx)).toContain('Tiberius');
  expect(EVENTS.scaena_ban.options[0].hint!(s, e.ctx)).toContain(`${pct(scaenaOdds(s, 'hide'))} he is found`);
  const dig = player(s).dignitas;
  resolveEvent(s, 2);
  expect(protege(s)).toBeUndefined();
  expect(player(s).dignitas).toBe(dig + SHUT.dig);
  for (let i = 0; i < 2000; i++) { s.stats.monthsPlayed++; scaenaMonthly(s); expect(s.pending).toEqual([]); }

  // paying his passage keeps him, and the same ban does not come twice
  const t = game(56); emperor(t, 'nero_f');
  takeOn(t, starById('g:pantomime:Tyrannus')!);
  expect(drive(t, 'scaena_ban')?.ctx.kind).toBe('ban');
  const money = t.player.money;
  resolveEvent(t, 1);
  expect(t.player.money).toBe(money - PASSAGE);
  expect(protege(t)?.name).toBe('Tyrannus');
  expect(quiet(t, 'scaena_ban')).toBe(true);
});

it('Domitian has Paris killed in 83: his patron may lay flowers where he fell, at the risk the hint shows', () => {
  const s = game(83); emperor(s, 'domitian');
  takeOn(s, starById('paris2')!);
  const e = drive(s, 'scaena_ban')!;
  expect(e.ctx.kind).toBe('fall');
  expect(EVENTS.scaena_ban.title(s, e.ctx)).toBe('Paris Is Dead');
  expect(EVENTS.scaena_ban.options[0].hint!(s, e.ctx)).toContain(`${pct(scaenaOdds(s, 'flowers'))}`);
  const stress = s.player.stress;
  resolveEvent(s, 2);
  expect(s.player.stress).toBe(stress + FLOWERS.homeStress);
  expect(protege(s)).toBeUndefined();
});

it('a senator\'s son who wants to dance breaks the decree of AD 19, and is never asked about before it', () => {
  const s = game(30); emperor(s, 'tiberius_c'); player(s).senator = true;
  const boy = son(s, 18);
  const e = drive(s, 'scaena_son')!;
  expect(e.ctx.pid).toBe(boy.id);
  expect(EVENTS.scaena_son.text(s, e.ctx)).toContain('AD 19');
  expect(EVENTS.scaena_son.options[1].hint!(s, e.ctx)).toContain(`${pct(scaenaOdds(s, 'accuser'))} an accuser`);
  const dig = player(s).dignitas; const opt = s.player.standing.optimates;
  resolveEvent(s, 1);
  expect(boy.opinion).toBe(SON.let);
  expect([dig + SON.dig, dig + SON.dig + SON.accDig]).toContain(player(s).dignitas);
  expect(s.player.standing.optimates).toBe(opt + SON.opt);
  expect(quiet(s, 'scaena_son')).toBe(true); // once for each son

  const early = game(10); emperor(early, 'octavian'); player(early).senator = true; son(early, 18);
  expect(quiet(early, 'scaena_son')).toBe(true);
  // a plebeian's son is not bound by the decree
  const pleb = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'plebs', seed: 9, scenario: 'trajan' });
  Object.assign(pleb, { year: 120, pending: [] }); player(pleb).birthYear = 80; pleb.player.inRome = true; delete pleb.sflags.ward; delete pleb.flags.equestrian;
  pleb.families[pleb.playerFamilyId].prestige = 0; son(pleb, 18);
  expect(quiet(pleb, 'scaena_son')).toBe(true);
});

it('under Nero a son on the stage pleases Caesar', () => {
  const s = game(62); const nero = emperor(s, 'nero_f'); nero.opinion = 0; player(s).senator = true;
  son(s, 20);
  drive(s, 'scaena_son');
  expect(EVENTS.scaena_son.text(s, s.pending[0].ctx)).toContain('Juvenalia');
  const pop = s.player.popularity; const dig = player(s).dignitas;
  resolveEvent(s, 1);
  expect(nero.opinion).toBe(SON.neroOp);
  expect(s.player.popularity).toBe(pop + SON.neroPop);
  expect(player(s).dignitas).toBe(dig + SON.neroDig);
});

it('a son sent to Athens learns there, and writes home', () => {
  const s = game(120); player(s).senator = true;
  const boy = son(s, 16);
  drive(s, 'scaena_son');
  const money = s.player.money; const learn = boy.stats.learning;
  resolveEvent(s, 2);
  expect(s.player.money).toBe(money - ATHENS);
  expect(boy.stats.learning).toBe(Math.min(25, learn + 1));
  expect(s.sflags.athensSon).toBe(boy.id);
});

it('the Princeps may sing on the stage, once a reign; a private man is never asked', () => {
  const s = game(64); s.era = 'principate'; s.princepsId = s.playerId; s.flags.senateFavour = 40;
  drive(s, 'scaena_stage');
  expect(s.pending[0]?.eventId).toBe('scaena_stage');
  expect(EVENTS.scaena_stage.options[0].hint!(s, {})).toContain(`Oratory check ${pct(scaenaOdds(s, 'naples'))}`);
  const pop = s.player.popularity; const dig = player(s).dignitas;
  resolveEvent(s, 0);
  const good = s.player.popularity === pop + STAGE.naples.pop;
  if (!good) expect(s.player.popularity).toBe(pop + STAGE.naples.badPop);
  expect(s.flags.senateFavour).toBe(40 + (good ? STAGE.naples.sen : STAGE.naples.badSen));
  expect(player(s).dignitas).toBe(dig + (good ? 0 : STAGE.naples.badDig));
  expect(s.flags[stageKey(s)]).toBe(64);
  expect(quiet(s, 'scaena_stage')).toBe(true);
  // refusing pleases the Senate
  const r = game(100); r.princepsId = r.playerId; r.flags.senateFavour = 40;
  drive(r, 'scaena_stage');
  resolveEvent(r, 2);
  expect(r.flags.senateFavour).toBe(40 + STAGE.refuse);
  const p = game(64); emperor(p, 'nero_f');
  expect(quiet(p, 'scaena_stage')).toBe(true);
});

it('in 46-44 BC Caesar asks a knight to act in his mime: he pays and remembers; a senator is never asked', () => {
  const s = game(-45); s.flags.equestrian = 1;
  const caesar = living(s, 'caesar')!;
  caesar.offices.push({ office: 'dictator', year: -49 }); caesar.opinion = 0;
  const e = drive(s, 'scaena_laberius')!;
  expect(e.ctx.cid).toBe(caesar.id);
  const money = s.player.money; const dig = player(s).dignitas;
  resolveEvent(s, 0);
  expect(s.player.money).toBe(money + CAESAR_PAYS);
  expect(caesar.opinion).toBe(LABERIUS.straightOp);
  expect(player(s).dignitas).toBe(dig + LABERIUS.straightDig);
  expect(quiet(s, 'scaena_laberius')).toBe(true);

  const r = game(-46, 3); r.flags.equestrian = 1;
  const cz = living(r, 'caesar')!; cz.offices.push({ office: 'dictator', year: -49 }); cz.opinion = 0;
  drive(r, 'scaena_laberius');
  resolveEvent(r, 2);
  expect(cz.opinion).toBe(LABERIUS.refuseOp);

  const sen = game(-45); sen.flags.equestrian = 1; player(sen).senator = true;
  living(sen, 'caesar')!.offices.push({ office: 'dictator', year: -49 });
  expect(quiet(sen, 'scaena_laberius')).toBe(true);
  const late = game(-44); late.month = 4; late.flags.equestrian = 1; // after the Ides
  living(late, 'caesar')!.offices.push({ office: 'dictator', year: -49 });
  expect(quiet(late, 'scaena_laberius')).toBe(true);
});

it('under the Christian emperors the star is an actress bound to the stage, whom you may petition to free', () => {
  const s = game(390); setStatus(s, 4);
  const e = drive(s, 'scaena_star')!;
  expect(starById(String(e.ctx.star))?.art).toBe('actress');
  expect(EVENTS.scaena_star.text(s, e.ctx)).toContain('bishop');
  expect(EVENTS.scaena_star.options[1].hint!(s, e.ctx)).toContain(`Oratory check ${pct(scaenaOdds(s, 'release'))}`);
  const fav = rel(s).favour ?? 0; const inf = s.player.influence; const dig = player(s).dignitas;
  resolveEvent(s, 1);
  if ((rel(s).favour ?? 0) === fav + RELEASE.church) expect(player(s).dignitas).toBe(dig + RELEASE.dig);
  else expect(s.player.influence).toBe(inf + RELEASE.fail);
  // a patron of the theatre pays in the Christians' regard
  const p = game(395); setStatus(p, 4);
  drive(p, 'scaena_star');
  const f0 = rel(p).favour ?? 0;
  resolveEvent(p, 0);
  expect(rel(p).favour).toBe(f0 + PATRON.church);
});

it('nothing for a ward, an exile, or a man away from Rome', () => {
  expect(drive(game(-70), 'scaena_star')).toBeTruthy();
  const ex = game(-70); player(ex).exiled = true;
  const away = game(-70); away.player.inRome = false;
  const ward = game(-70); ward.sflags.ward = ward.playerId;
  const soldier = game(-70); soldier.player.command = { province: 'sicilia', legions: 2, loyalty: 60, untilYear: -68, extorted: 0 };
  for (const s of [ex, away, ward, soldier]) {
    for (let i = 0; i < 3000; i++) { s.stats.monthsPlayed++; scaenaMonthly(s); }
    expect(s.pending).toEqual([]);
  }
});

it('every option shows a hint with numbers, draws no dice while read, and every scene leaves a choice open', () => {
  const DICE = /(?:^|[^\w.])(?:fx\.)?(pick|rand|chance|randInt|shuffle|weightedPick|gauss|roll)\(s\b/;
  const s = game(30); s.player.money = 0;
  for (const id of IDS) {
    const ev = EVENTS[id];
    expect(ev.options.length).toBe(3);
    expect(DICE.test(String(ev.title)) || DICE.test(String(ev.text))).toBe(false);
    for (const o of ev.options) {
      expect(/\d/.test(String(o.hint!(s, {}))), `${id}: ${o.label}`).toBe(true);
      for (const f of [o.hint, o.labelFn, o.blocked]) if (f) expect(DICE.test(String(f)), `${id}: ${o.label}`).toBe(false);
    }
    // with no money at all, something can still be chosen
    expect(ev.options.some((o) => !o.blocked?.(s, { role: 'patron', kind: 'ban', star: 'g:pantomime:Hylas' }))).toBe(true);
  }
});
