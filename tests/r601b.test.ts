import { describe, it, expect } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { resolveEvent } from '../src/engine/game';
import type { GameState, Person } from '../src/engine/types';
import { addOpinion, houseHasMasks, shortName } from '../src/engine/util';
import { divisionSeen } from '../src/engine/discessio';
import { withCaesar } from '../src/engine/colloquia';
import { embassyTargets } from '../src/engine/embassy';
import { embassyCourts } from '../src/engine/abroad';
import { homeMonths } from '../src/engine/homeScenes';
import { provinceScene } from '../src/engine/annusProvinciae';
import { ripaMonthly } from '../src/engine/ripa';
import { ritesUnpaid } from '../src/engine/riteLaw';
import { reignYears } from '../src/engine/purple';
import { soldUp } from '../src/engine/vitaeState';
import { sharedWith } from '../src/engine/una';
import { campCaesar, campCaesarMonthly } from '../src/engine/civilwar';
import { adulteryMonthly } from '../src/engine/adultery';
import { imperialMonthly } from '../src/engine/imperial';
import { christianMonthly } from '../src/engine/christianEmpire';
import { sellaVacuaMonthly } from '../src/engine/sellaVacua';
import { seianusMonthly } from '../src/engine/seianus';
import { comeHome } from '../src/engine/captivitas';
import { commandTitle } from '../src/engine/military';
import { placeOf } from '../src/engine/place';
import { hierosolymaMonthly } from '../src/engine/hierosolyma';
import { expositioMonthly } from '../src/engine/expositio';
import { athensMonthly } from '../src/engine/athens';
import { recallFriends } from '../src/engine/exsilium';
import { religionMonthly } from '../src/engine/religion';
import { FARM, type FarmT } from '../src/data/promissa';
import { PLOTS, type Plot } from '../src/data/insidiae';
import { DAYS_EMPIRE } from '../src/data/dailyLifeEmpire';
import { HIST_WARS } from '../src/data/histwars';
import { constantinopolisMonthly } from '../src/engine/constantinopolis';
import { rulerNow } from '../src/engine/foreignState';
import { isCitizen } from '../src/engine/citizenState';
import { readFileSync } from 'node:fs';

const game = (scenario: string, background = 'nobilis', seed = 5): GameState => { const s = createNewGame({ seed, scenario, background, praenomen: 'Marcus', nomen: 'Vibius' } as never); s.pending = []; return s; };
const me = (s: GameState): Person => s.people[s.playerId];
const senator = (s: GameState, y: number, age = 45): GameState => { s.year = y; me(s).birthYear = y - age; me(s).senator = true; s.player.soldier = undefined; s.player.inRome = true; return s; };
const text = (s: GameState, id: string, c: Record<string, unknown> = {}): string => EVENTS[id].text(s, c as never);
const labels = (s: GameState, id: string, c: Record<string, unknown> = {}): string => EVENTS[id].options.map((o) => o.labelFn?.(s, c as never) ?? o.label).join('|');
const others = (s: GameState): Person[] => Object.values(s.people).filter((p) => p.alive && p.id !== s.playerId && p.id !== s.princepsId && p.gender === 'm' && p.senator && !p.hist && !p.exiled);
/** the events and log lines a monthly function brings when it is asked many times in the same month */
function asks(s: GameState, f: (s: GameState) => void, n = 400): { ev: Set<string>; log: string } {
  const ev = new Set<string>(), from = s.log.length;
  for (let i = 0; i < n; i++) { s.pending = []; f(s); s.pending.forEach((e) => ev.add(e.eventId)); }
  s.pending = [];
  return { ev, log: s.log.slice(from).map((l) => l.text).join('\n') };
}
const relegated = (s: GameState): void => { me(s).exiled = true; s.player.inRome = false; };

describe('R601b: where the others are', () => {
  it('no hand is taken of an emperor, or of a man who is not in Rome (1)', () => {
    const s = senator(game('tiberius'), 32), foe = others(s)[0], pr = s.people[s.princepsId!];
    const m = { title: 'T', route: 'senate', proposerId: s.playerId, debate: [{ speakerId: pr.id, stance: 'against', text: '' }, { speakerId: foe.id, stance: 'against', text: '' }] } as never;
    divisionSeen(s, m, 'for', 200, 150, true);
    expect(s.pending[0].ctx.oid).toBe(foe.id);
    s.pending = []; foe.exiled = true; divisionSeen(s, m, 'for', 200, 150, true);
    expect(s.pending[0].ctx.oid).toBe('');
  });
  it('a magistrate or a candidate does not travel with Caesar (2)', () => {
    const s = senator(game('trajan'), 130); me(s).opinion = 50; s.people[s.princepsId!].opinion = 80;
    me(s).currentOffice = 'aedile'; expect(withCaesar(s, ['syria'])).toBe(false);
    me(s).currentOffice = undefined; s.player.candidacy = { office: 'praetor', year: 130 } as never; expect(withCaesar(s, ['syria'])).toBe(false);
  });
  it('his friends in Rome are in Rome, and the emperor is not one of them (26)', () => {
    const s = senator(game('tiberius'), 21); others(s).forEach((p) => { p.opinion = 40; }); s.people[s.princepsId!].opinion = 40; relegated(s);
    const away = others(s)[0]; away.exiled = true;
    const ids = recallFriends(s).map((p) => p.id); expect(ids.length).toBeGreaterThan(0); expect(ids).not.toContain(s.princepsId); expect(ids).not.toContain(away.id);
  });
  it('no embassy goes beyond the Danube to Goths who are inside the Empire (44)', () => {
    const s = senator(game('constantine'), 410);
    expect(embassyCourts(s).map((d) => d.id)).not.toContain('goths'); expect(embassyTargets(s).map((x) => x.pid)).not.toContain('goths');
  });
  it('nobody draws a circle round the King of Kings, and none goes while Valerian is held (37)', () => {
    const s = senator(game('decius'), 265); expect(embassyTargets(s).map((x) => x.pid)).not.toContain('persia');
    const circle = Object.values(EVENTS).flatMap((e) => e.options).find((o) => /draw the circle/.test(o.label))!;
    expect(circle.blocked!(s, { pid: 'persia' })).toBeTruthy(); expect(circle.blocked!(s, { pid: 'syria' }) ?? null).toBeNull();
  });
});

describe('R601b: where he is', () => {
  it('the churches, the bishops and the censor find him in Rome or not at all (5, 6, 36)', () => {
    const s = senator(game('decius', 'nobilis'), 251); s.month = 9; s.flags.lapsed = 1; delete s.flags.persecution; s.player.inRome = false;
    const away = asks(s, christianMonthly); expect(away.ev.has('lapsed_return')).toBe(false); expect(away.ev.has('decius_censor')).toBe(false);
    s.player.inRome = true; delete s.flags.lapsedAsked; expect(asks(s, christianMonthly).ev.has('lapsed_return')).toBe(true);
  });
  it('a man who is not worthy is not asked again (6)', () => {
    const s = senator(game('constantine'), 334); s.flags.christian = 1; s.sflags.faith = 'christian'; s.flags.churchMerit = 200;
    const no = EVENTS.ordination.options.find((o) => /not worthy/.test(o.label))!;
    no.effect(s, {} as never); s.flags.churchMerit = 200; expect(asks(s, christianMonthly).ev.has('ordination')).toBe(false);
  });
  it('scenes of the house in Rome wait for him there (11, 12, 28)', () => {
    const s = senator(game('trajan'), 138); s.player.inRome = false;
    expect(homeMonths({ eventId: 'mother_marriage', ctx: {} })).toBeGreaterThan(0);
    expect(homeMonths({ eventId: 'ruina', ctx: { k: 'war', n: 1 } })).toBeGreaterThan(0); expect(homeMonths({ eventId: 'ruina', ctx: { k: 'war', n: 0 } })).toBeUndefined();
    s.flags.expAt_x = 0; expect(asks(s, expositioMonthly, 5).ev.size).toBe(0);
  });
  it('the last scene of a province year comes when he is going home (14)', () => {
    const s = game('gracchi'); s.year = -120; s.sflags.provSeen = 'pons'; /* its last scene is not his going home */ s.player.command = { province: 'asia', legions: 1, loyalty: 60, untilYear: -119, extorted: 0 };
    let n = 0; const live = (year: number) => { for (let m = 0; m < 12; m++) { s.year = year; s.month = m; s.stats.monthsPlayed++; s.pending = []; const e = provinceScene(s); if (e) { n++; s.pending = [e]; resolveEvent(s, 0); } } };
    live(-120); expect(n).toBe(3); live(-119); expect(n).toBeGreaterThanOrEqual(4);
  });
  it('in a war for the throne the province has no stories, and the river waits (30)', () => {
    const s = senator(game('trajan'), 99); s.player.inRome = false; s.player.command = { province: 'pannonia', legions: 3, loyalty: 60, untilYear: 101, extorted: 0 };
    s.sflags.purple = 'march'; expect(provinceScene(s)).toBeUndefined(); expect(asks(s, ripaMonthly, 60).ev.size).toBe(0);
  });
  it('Sejanus' + "\'" + ' friend sits beside him only in the House (19)', () => {
    const s = senator(game('tiberius'), 32); s.month = 2; s.flags.sejFriend = 1; s.player.inRome = false; expect(asks(s, seianusMonthly).ev.size).toBe(0);
  });
  it('no school at Rhodes for a man at his post, or for one who has been there (23)', () => {
    const s = senator(game('tiberius'), 20, 22); me(s).senator = false; const id = Object.values(EVENTS).find((e) => /rhodes/i.test(e.id))!;
    expect(id.weight!(s)).toBeGreaterThan(0); s.player.inRome = false; expect(id.weight!(s)).toBe(0);
    s.player.inRome = true; s.player.diplomas = ['rhodes']; expect(id.weight!(s)).toBe(0);
  });
  it('a father at Athens has no letter from Athens (29)', () => {
    const s = senator(game('constantine'), 331); const son = others(s)[0]; son.fatherId = s.playerId; s.sflags.athensSon = son.id; s.flags.athensNext = 0; s.sflags.studyAt = 'athens';
    expect(asks(s, athensMonthly, 5).ev.size).toBe(0); delete s.sflags.studyAt; expect(asks(s, athensMonthly, 1).ev.has('athens_letter')).toBe(true);
  });
  it('sold up while he is away, he reads of it (27)', () => {
    const s = senator(game('constantine'), 321); expect(soldUp(s).k).toBe('bankrupt'); relegated(s);
    const c = soldUp(s); expect(c.k).toBe('soldAway'); expect(text(s, 'ruina', c)).not.toMatch(/undefined/); expect(EVENTS.ruina.title(s, c as never)).toBeTruthy();
  });
  it('the book of the house is not on a table in Rome when he is not (45)', () => {
    const s = senator(game('constantine'), 410); s.player.inRome = false; expect(text(s, 'hg_liber_august')).toContain('sent after you'); s.player.inRome = true; expect(text(s, 'hg_liber_august')).not.toContain('sent after you');
  });
  it('a man who goes to Theodosius is gone from Rome until the war is decided (46)', () => {
    const s = senator(game('constantine'), 393); s.month = 7; s.player.money = 1e5; me(s).currentOffice = undefined; s.player.candidacy = { office: 'consul', year: 393 } as never;
    const go = EVENTS.eugenius_rome.options.find((o) => /Thessalonica|Theodosius|east/i.test(o.label + (typeof o.hint === 'function' ? o.hint(s, {} as never) : '')) && /2,000/.test(String(o.hint?.(s, {} as never))))!;
    go.effect(s, {} as never); expect(s.player.inRome).toBe(false); expect(s.player.candidacy).toBeUndefined(); expect(placeOf(s).at).toBe('Thessalonica');
    s.year = 395; asks(s, constantinopolisMonthly, 1); expect(s.player.inRome).toBe(true); expect(s.sflags.fledWho).toBeUndefined();
  });
});

describe('R601b: offices, ranks and births', () => {
  it('a messenger to the consuls has no consular ancestors (4)', () => {
    const s = game('trajan', 'miles'); s.player.houseHistory = ['AD 110: M. Vibius was made Messenger to the Consuls.']; expect(houseHasMasks(s)).toBe(false);
    s.player.houseHistory.push('AD 111: M. Vibius was elected consul.'); expect(houseHasMasks(s)).toBe(true);
  });
  it('the lot falls on no magistrate, and on no man fresh from the consulship (13)', () => {
    const s = senator(game('trajan'), 90); s.month = 0; me(s).offices = [{ office: 'praetor', year: 84 }, { office: 'consul', year: 89 }] as never;
    expect(asks(s, imperialMonthly).ev.has('proconsul_lot')).toBe(false);
    me(s).offices = [{ office: 'praetor', year: 84 }] as never; expect(asks(s, imperialMonthly).ev.has('proconsul_lot')).toBe(true);
    me(s).currentOffice = 'praetor'; expect(asks(s, imperialMonthly).ev.has('proconsul_lot')).toBe(false);
  });
  it('a public province has a proconsul, whoever named him (38)', () => {
    const s = senator(game('tiberius'), 40); expect(commandTitle(s, 'consul', 'africa', { imperial: true })).toBe('proconsul');
  });
  it('a captive who was no citizen is not given back a citizen' + "\'" + 's rights (16)', () => {
    const s = game('trajan', 'provincial'); s.sflags.citizen = 'none'; s.flags.peregrine = 1; s.sflags.capt = 'dacia'; s.sflags.captId = s.playerId; s.sflags.captSeat = 'ranks'; s.flags.captFrom = 0;
    const by = text(s, 'capt_home', { how: 'peace' }); expect(by).not.toMatch(/ship/);
    const t = comeHome(s, 'peace'); expect(isCitizen(s)).toBe(false); expect(t).not.toMatch(/rights as a citizen/); expect(t).toMatch(/cohort/);
    const c = game('trajan', 'miles'); c.sflags.capt = 'hannibal'; expect(text(c, 'capt_home', { how: 'peace' })).toMatch(/ship/);
  });
  it('the farm has the man the house does not know, and lies where it lies (17, 18)', () => {
    const t = (o: Partial<FarmT>): FarmT => ({ sum: (n) => n, tally: 2, mater: true, kin: 'brother', far: false, talk: 0.5, ...o });
    const all = (o: Partial<FarmT>) => FARM.map((x) => { const b = x.beat(t(o)); return [b.text, ...b.opts.map((p) => p.say + p.then)].join(' '); }).join(' ');
    expect(all({ kin: 'cousin' })).not.toMatch(/[Yy]our brother/); expect(all({ kin: 'brother' })).toMatch(/[Yy]our brother/);
    expect(all({ far: true })).toMatch(/a ship and three weeks/); expect(all({ far: true })).not.toMatch(/three days/); expect(all({ tally: -3, far: true })).not.toMatch(/three days/);
  });
  it('a boy who was a slave had no seal and no place at the dinner (10)', () => {
    const p = { foe: 'F', tale: 't', name: 'Marcus', steward: 'S', mother: 'M', friend: 'X', odds: 0.5, sum: 300, find: 0.5, did: () => '', door: '', rome: 'Rome' } as Plot;
    const say = (freed: boolean) => PLOTS.tabula({ ...p, freed }).map((b) => b.text).join(' ');
    expect(say(true)).not.toMatch(/your seal|at a dinner/); expect(say(false)).toMatch(/your seal/);
  });
  it('only brothers of one father quarrel over what he left, and only when he is dead (41)', () => {
    const s = senator(game('constantine'), 372); const f = others(s)[0], b = others(s)[1]; me(s).fatherId = f.id; b.fatherId = f.id; b.opinion = -40; b.birthYear = 340;
    const e = EVENTS.kin_brother_share;
    expect(e.weight!(s)).toBe(0); f.alive = false; expect(e.weight!(s)).toBeGreaterThan(0);
    b.fatherId = undefined as never; me(s).motherId = 'm'; b.motherId = 'm'; expect(e.weight!(s)).toBe(0);
  });
  it('a pupil is a pupil of the man who taught him, not of his house (47)', () => {
    const s = senator(game('constantine'), 399, 60), p = others(s)[0]; s.flags[`pupil_${p.id}`] = 346;
    expect(sharedWith(s, p).some((x) => /taught/.test(x.t))).toBe(false); s.flags[`pupil_${p.id}`] = 392; expect(sharedWith(s, p).some((x) => /taught/.test(x.t))).toBe(true);
  });
  it('a father-in-law is not spoken to as a son-in-law (50)', () => {
    const s = senator(game('constantine'), 438), h = others(s)[0], x = others(s)[1]; h.birthYear = 400;
    const d = { ...h, id: 'dau', gender: 'f', fatherId: s.playerId, familyId: s.playerFamilyId, spouseId: h.id, birthYear: 410 } as Person; s.people.dau = d; h.spouseId = 'dau'; me(s).childrenIds = ['dau'];
    const c = { pid: h.id, eid: x.id, fam: x.familyId }; const t = `${text(s, 'kin_feud', c)} ${labels(s, 'kin_feud', c)}`;
    expect(t).not.toMatch(/wife\'s/); expect(t).toMatch(/daughter/);
  });
});

describe('R601b: the years', () => {
  it('Arminius sends nobody after AD 19 (7)', () => { expect(rulerNow(Object.assign(game('tiberius'), { year: 21, month: 11 }), 'germans')).not.toBe('Arminius'); });
  it('Marcellus of Tingis is not quoted before 298 (8)', () => { const s = game('decius'); s.year = 250; expect(text(s, 'army_sacrifice')).not.toMatch(/Marcellus/); s.year = 303; expect(text(s, 'army_sacrifice')).toMatch(/Marcellus/); });
  it('Severus speaks while he lives (9)', () => { const s = game('decius', 'miles'); s.year = 255; expect(text(s, 'cst_wife')).not.toMatch(/Severus says/); s.year = 200; expect(text(s, 'cst_wife')).toMatch(/Severus says/); });
  it('the refused blades: you know now (3)', () => {
    const s = game('trajan'); s.year = 132; s.month = 7; s.flags.hierAeliaFounded = 1; s.flags.hierAelia = 1; const t = asks(s, hierosolymaMonthly, 30).log; expect(t).not.toMatch(/You [^.]* knows/);
    expect(readFileSync('src/engine/hierosolyma.ts', 'utf8')).toMatch(/d\.who === 'You' \? 'know' : 'knows'/);
  });
  it('the commander at Vetera is Munius Lupercus (22)', () => { expect(JSON.stringify(HIST_WARS)).toMatch(/Munius Lupercus/); expect(JSON.stringify(HIST_WARS)).not.toMatch(/Munius Lupus/); });
  it('Agrippina is not thanked for before she dies (35)', () => {
    const s = senator(game('tiberius'), 33); s.month = 2; expect(textsOf(s)).not.toMatch(/agrippina33/); s.month = 10; expect(textsOf(s)).toMatch(/agrippina33/);
  });
  it('years on the throne are counted from the year he took it (32)', () => { const s = game('diocletian'); s.year = 305; expect(reignYears(s, s.people[s.princepsId!])).toBeGreaterThanOrEqual(20); });
  it('no Christians are tried in Africa in AD 42 (34)', () => {
    const s = senator(game('tiberius'), 42); s.player.inRome = false; s.flags.persecution = 1; s.player.command = { province: 'africa', legions: 1, loyalty: 60, untilYear: 43, extorted: 0 };
    expect(asks(s, religionMonthly).ev.has('christians_accused')).toBe(false);
  });
  it('the treasury pays for no expiation after Gratian (42)', () => { expect(ritesUnpaid({ year: 382, month: 10 })).toBe(true); expect(ritesUnpaid({ year: 382, month: 3 })).toBe(false); const s = senator(game('constantine'), 386); expect(asks(s, religionMonthly).ev.has('prodigy')).toBe(false); });
  it('one emperor' + "\'" + 's memory is settled once (31)', () => { expect(readFileSync('src/engine/religion.ts', 'utf8')).toMatch(/memorySettled !== dead\.id/); });
  it('the host has spoken to no emperor; it is not that nobody has seen one (33)', () => { expect(JSON.stringify(DAYS_EMPIRE.map((d) => d))).not.toMatch(/No one here has ever seen an emperor/); });
  it('a dead tent-mate has not been dead for years (24)', () => { expect(readFileSync('src/data/tentLives.ts', 'utf8')).not.toMatch(/dead for years/); });
  it('the men are not canvassed for where the Senate chooses (43)', () => {
    const s = senator(game('constantine'), 359), p = others(s)[0]; expect(text(s, 'friend_race', { pid: p.id, office: 'consul' })).not.toMatch(/whitened toga|tribes/);
    s.year = -120; s.era = 'republic' as never; s.princepsId = undefined; expect(text(s, 'friend_race', { pid: p.id, office: 'consul' })).toMatch(/whitened toga/);
  });
  it('the boy turned away gives out no consulships under an emperor (39)', () => { const s = senator(game('constantine'), 349); expect(text(s, 'heir_passed', { hid: others(s)[0].id })).not.toMatch(/first man in Rome/); });
  it('opinions are whole numbers (40)', () => { const s = game('constantine'), p = others(s)[0]; p.opinion = 8.399999999999999; addOpinion(p, 0.3); expect(Number.isInteger(p.opinion)).toBe(true); });
  it('no lamb for Neptune from a Christian, or under the law (48)', () => {
    const s = senator(game('constantine'), 439); const o = EVENTS.sea_overdue.options.find((x) => /wait/.test(x.label))!; expect(String(o.effect(s, {} as never))).not.toMatch(/sacrifice a lamb/);
    const t = senator(game('trajan'), 100); expect(String(o.effect(t, {} as never))).toMatch(/lamb/);
  });
  it('there are Vestals until 394 (49)', () => { const s = senator(game('constantine'), 424); const w = others(s)[0]; expect(text(s, 'wife_intercedes', { wid: w.id })).not.toMatch(/Vestal/); s.year = 360; expect(text(s, 'wife_intercedes', { wid: w.id })).toMatch(/Vestal/); });
  it('from 326 only the husband brings the charge (51)', () => {
    const s = senator(game('constantine'), 425), h = others(s)[0];
    s.people.dau = { ...h, id: 'dau', gender: 'f', fatherId: s.playerId, spouseId: h.id, birthYear: 400 } as Person; h.spouseId = 'dau'; h.familyId = others(s)[1].familyId;
    let c: Record<string, unknown> | undefined; for (let i = 0; i < 4000 && !c; i++) { s.pending = []; adulteryMonthly(s); c = s.pending[0]?.ctx; }
    expect(c?.aid).toBe(h.id); expect(text(s, 'lex_julia', c)).toContain(`${shortName(h)} has laid the charge himself`); expect(text(s, 'lex_julia', c)).not.toMatch(/pander/);
  });
  it('one thing between them is told once (20)', () => {
    const s = senator(game('trajan'), 99), p = others(s)[0];
    const all = sharedWith(s, p).map((x) => x.t); expect(new Set(all).size).toBe(all.length);
    expect(readFileSync('src/engine/una.ts', 'utf8')).toContain('turned(`you ${x.t}`, p)');
  });
  it('a legion on Licinius' + "\'" + ' land keeps its oath to him until the peace of 317 (25)', () => {
    const s = game('constantine', 'miles'); s.year = 312; s.month = 9; const con = Object.values(s.people).find((p) => p.hist === 'constantine')!;
    s.era = 'principate'; s.princepsId = con.id; s.player.soldier!.province = 'pannonia';
    expect(campCaesar(s)).toBe('Licinius'); campCaesarMonthly(s); s.year = 317; s.month = 2; expect(campCaesar(s)).toBeUndefined();
    const n = s.log.length; campCaesarMonthly(s); expect(s.log.slice(n).map((l) => l.text).join()).toMatch(/swears to the new one/);
    s.year = 312; s.player.soldier!.province = 'syria'; expect(campCaesar(s)).toBe('Maximinus'); s.year = 314; expect(campCaesar(s)).toBe('Licinius');
    s.player.soldier!.province = 'gallia_transalpina'; expect(campCaesar(s)).toBeUndefined();
  });
  it('the great wars have their own generals (21)', () => { expect(readFileSync('src/engine/season.ts', 'utf8')).toMatch(/whoCommands\(s, war, gov\)/); });
});
/** which motions of thanks the Senate has in hand this month */
function textsOf(s: GameState): string { let out = ''; for (let i = 0; i < 400; i++) { s.pending = []; s.flags.sellaAt = -999; sellaVacuaMonthly(s); out += JSON.stringify(s.pending); } s.pending = []; return out; }
