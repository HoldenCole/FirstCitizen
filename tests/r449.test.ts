import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS, cleanPending, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { ACTIONS, actionBlocked, performAction } from '../src/engine/actions';
import { exilePlayer as condemn, sentenceWords } from '../src/engine/courts';
import { withdraw } from '../src/engine/arcs';
import { RECALL_EVENT, VISIT_EVENT, abroadMonthly, precedents } from '../src/engine/abroad';
import { houseRefuges, refugeOpen } from '../src/engine/abroadState';
import { hospitiumMonthly } from '../src/engine/hospitium';
import { postingsMonthly } from '../src/engine/postings';
import { FOE_COST, ISLAND_COST, RECALL_COST, begOdds, exsiliumMonthly, recallOdds } from '../src/engine/exsilium';
import { EXILE_SEATS, SEAT_BY_ID, exileAt, exileTerm, exileTown, freeToGo, seatStands } from '../src/engine/exsiliumState';
import { foreignOf } from '../src/engine/foreignState';
import { rand } from '../src/engine/rng';
import { player, yearLabel } from '../src/engine/util';
import type { GameState, Person } from '../src/engine/types';

// R449: exile is a place, and a voice. A sentence (or a withdrawal) ends the man's post, his place on a staff and his
// service in the ranks; a second sentence lengthens the first; the place a sentence names is where he goes and where
// every later scene finds him (a free city under the Republic, an island under the emperors: Tacitus, Annals 3.68–69);
// a guest-friend's letter to a man who only withdrew speaks of no sentence, and a short withdrawal is a season's visit;
// an exile writes to Rome for his recall (Cicero, Letters to Atticus 3) and to the man who condemned him.

type Ctx = Record<string, string | number>;

/** A man of 40 at the start of a year, no guest-friends anywhere, 20,000 denarii. */
function fresh(scenario = 'social', seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Marius', background: 'nobilis', seed, scenario } as never);
  s.pending = []; s.month = 0;
  const pc = player(s);
  pc.birthYear = s.year - 40;
  for (const f of Object.values(s.foreign ?? {})) { delete f.friend; delete f.you; }
  delete s.sflags.tieAbroad; delete s.sflags.hospes; delete s.sflags.hospesAt;
  s.flags.abroadLegatioAt = s.stats.monthsPlayed + 100_000;
  s.player.money = 20_000;
  delete s.player.soldier; delete s.player.staffPost; delete s.player.post; delete s.player.board;
  s.player.command = undefined; s.player.candidacy = undefined;
  return s;
}
// the packing, the last dinner and the gate (engine/vitae.ts, R545) come before anything else that an exile brings; these
// tests are about what comes after
const exilePlayer: typeof condemn = (s, ...a) => { const t = condemn(s, ...a); s.pending = s.pending.filter((p) => p.eventId !== 'ruina'); return t; };
const senator = (s: GameState, n = 0): Person => Object.values(s.people).filter((p) => p.alive && p.senator && p.gender === 'm' && !p.exiled && !s.families[p.familyId]?.isPlayer).sort((a, b) => (a.id < b.id ? -1 : 1))[n];
/** Every kind of service at once: a legate's place on a staff (and the army a tribune chose), a post, the ranks, a board. */
function inService(s: GameState): Person {
  const gov = senator(s);
  s.player.staffPost = { governorId: gov.id, province: 'asia', role: 'legate', untilYear: s.year + 1 };
  s.sflags.tribuneWith = gov.id; s.sflags.tribuneProv = 'asia';
  s.player.post = { id: 'trib_lat', since: s.year, until: s.year + 2, merit: 0 };
  s.player.soldier = { rank: 3, renown: 60, regard: 50, bond: 50, province: 'asia', campaigns: 4, wounds: 0, enlistedYear: s.year - 4, comrades: [], lastFight: 0 };
  s.player.board = { id: 'viis', since: s.year, until: s.year + 1 };
  return gov;
}
const unserved = (s: GameState) => {
  expect(s.player.staffPost).toBeUndefined();
  expect(s.player.post).toBeUndefined();
  expect(s.player.soldier).toBeUndefined();
  expect(s.player.board).toBeUndefined();
  expect(s.sflags.tribuneWith).toBeUndefined();
};
/** A clone of the state whose next roll falls under p (win) or not. */
function rolled(s: GameState, p: number, win: boolean): GameState {
  for (let k = 1; k < 100_000; k++) if ((rand({ rng: k } as GameState) < p) === win) { const t = structuredClone(s); t.rng = k; return t; }
  throw new Error('no roll');
}
/** One month as turn.ts runs these for an exile, then the calendar; the January letter that ends a term. */
function month(s: GameState): void {
  abroadMonthly(s);
  exsiliumMonthly(s);
  s.month++; s.stats.monthsPlayed++;
  if (s.month > 11) { s.month = 0; s.year++; }
  if (player(s).exiled && s.flags.exileUntil !== undefined && s.year >= s.flags.exileUntil && s.month === 0) s.pending.push({ eventId: 'exile_ends', ctx: {} });
}
/** Answer whatever waits with its first allowed option; the events met. */
function answer(s: GameState): string[] {
  const met: string[] = [];
  for (let n = 0; n < 20; n++) {
    cleanPending(s);
    const pe = s.pending[0];
    if (!pe) break;
    met.push(pe.eventId);
    const ev = EVENTS[pe.eventId];
    resolveEvent(s, Math.max(0, ev.options.findIndex((o) => !o.blocked?.(s, pe.ctx))));
  }
  return met;
}
const act = (id: string) => ACTIONS.find((a) => a.id === id)!;

describe('R449 I2: a sentence takes a man\'s post and his century with his office', () => {
  it('a sentence ends the staff post, the post, the ranks and the board, and the line says so', () => {
    const s = fresh();
    const gov = inService(s);
    s.people[s.playerId].senator = true; // a legate came from the Senate; any other man goes out as a companion (engine/station.ts staffWord)
    const t = exilePlayer(s, 3);
    unserved(s);
    expect(s.player.postsHeld).toContain('trib_lat');
    expect(t).toContain(`staff in Asia, where you served as legate`);
    expect(t).toMatch(/your post as broad-stripe tribune goes to another man/i);
    expect(t).toMatch(/struck from the rolls of your legion as centurion/);
    expect(t).toMatch(/your seat as warden of the streets goes to another young man/i);
    expect(t).toContain(gov.nomen);
    expect(freeToGo(s)).toBe(true);
  });

  it('a withdrawal ends them too (and the office of a military tribune, and a candidacy), with a line in the log', () => {
    const s = fresh();
    inService(s);
    player(s).currentOffice = 'military_tribune';
    s.magistrates.military_tribune = [...(s.magistrates.military_tribune ?? []), s.playerId];
    s.player.candidacy = { office: 'quaestor', year: s.year, effort: 0, spent: 0, endorsements: [] };
    const n = s.log.length;
    const line = withdraw(s, 1);
    unserved(s);
    expect(player(s).currentOffice).toBeUndefined();
    expect(s.magistrates.military_tribune ?? []).not.toContain(s.playerId);
    expect(s.player.candidacy).toBeUndefined();
    expect(line).toMatch(/military tribune/);
    expect(line).toMatch(/candidacy lapses/);
    expect(s.log.slice(n).some((e) => e.text === line)).toBe(true);
    expect(s.flags.withdrawn).toBe(1);
    // and an exiled military tribune is posted to no army in January
    player(s).currentOffice = 'military_tribune';
    postingsMonthly(s);
    expect(s.pending.some((p) => p.eventId === 'tribune_general')).toBe(false);
  });

  it('a man condemned who then withdraws stays condemned, on the longer term', () => {
    const s = fresh();
    exilePlayer(s, 5);
    const term = exileTerm(s)!;
    withdraw(s, 1);
    expect(s.flags.withdrawn).toBeUndefined();
    expect(exileTerm(s)).toBe(term);
    expect(s.sflags.exsAt).toBeDefined();
  });

  it('no court seats a man who still serves, and an exile keeps no service past the month', () => {
    const s = fresh();
    const f = foreignOf(s, 'numidia');
    f.friend = 'Nabdalsa'; f.you = 40; f.attitude = 10;
    // exiled by some road that left his post in place
    player(s).exiled = true; s.player.inRome = false; s.flags.exileUntil = s.year + 4;
    inService(s);
    expect(freeToGo(s)).toBe(false);
    expect(EVENTS.abroad_refuge.valid!(s, { pid: 'numidia' })).toBe(false);
    expect(refugeOpen(s)).toBe(false);
    const t = EVENTS.abroad_refuge.options[0].effect(s, { pid: 'numidia' });
    expect(t).toMatch(/You cannot go/);
    expect(s.sflags.refugeCourt).toBeUndefined();
    // the exile's own month strikes him from them, and says so
    exsiliumMonthly(s);
    unserved(s);
    expect(s.log.some((e) => /^In exile, you leave/.test(e.text))).toBe(true);
    expect(EVENTS.abroad_refuge.valid!(s, { pid: 'numidia' })).toBe(true);
  });

  it('a second sentence lengthens the first and says so; he stays where he is, and his refuge abroad holds', () => {
    const s = fresh();
    const f = foreignOf(s, 'numidia');
    f.friend = 'Nabdalsa'; f.you = 40; f.attitude = 10;
    s.player.money = 0;
    const t1 = exilePlayer(s, 3, { by: senator(s).id });
    const at = s.sflags.exsAt!;
    const term = exileTerm(s)!;
    expect(term).toBe(s.year + 3);
    expect(t1).not.toMatch(/fined/);
    // the hint of a scene that may pass a second sentence reads the one in hand
    expect(sentenceWords(s, 4)).toContain(`4 years more on the exile you are serving, to ${yearLabel(s.year + 7)}`);
    const t2 = exilePlayer(s, 4);
    expect(exileTerm(s)).toBe(term + 4);
    expect(t2).toContain(`You are already in exile ${exileAt(s)}: the new sentence adds 4 years to the first, which now runs until ${yearLabel(term + 4)}.`);
    expect(t2).not.toMatch(/fined 0|Massilia for/);
    expect(s.sflags.exsAt).toBe(at);
    // at a court abroad: a later sentence does not close the refuge, nor bring a second door
    abroadMonthly(s);
    expect(s.pending[0]?.eventId).toBe('abroad_refuge');
    resolveEvent(s, 0);
    expect(s.sflags.refugeCourt).toBe('numidia');
    const t3 = exilePlayer(s, 2);
    expect(t3).toMatch(/adds 2 years/);
    expect(t3).toContain(exileTown(s)!);
    for (let i = 0; i < 3; i++) { month(s); answer(s); }
    expect(s.sflags.refugeCourt).toBe('numidia');
    expect(houseRefuges(s).filter((r) => r.id === 'numidia')).toHaveLength(1);
    expect(houseRefuges(s)[0].to).toBeUndefined();
  });

  it('the fine is named only when there is money to take', () => {
    for (const m of [0, -5_000]) {
      const s = fresh();
      s.player.money = m;
      expect(exilePlayer(s, 3)).not.toMatch(/fined/);
      expect(sentenceWords(fresh(), 3)).toMatch(/a fine of 35%/);
    }
    const s = fresh();
    s.player.money = 1_000;
    expect(exilePlayer(s, 3)).toMatch(/You are fined 350 denarii\./);
    const poor = fresh();
    poor.player.money = 0;
    expect(sentenceWords(poor, 3)).not.toMatch(/fine/);
  });
});

describe('R449 I2: the place a sentence names is where he goes, and every later scene finds him there', () => {
  it('under the Republic: a free city open that year, varied, named in the sentence, the guest-friend\'s letter and the town\'s own scene', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 24; seed++) {
      const s = fresh('social', seed);
      const t = exilePlayer(s, 3);
      const x = SEAT_BY_ID[s.sflags.exsAt!];
      expect(x, t).toBeDefined();
      expect(x.island).toBeUndefined();
      expect(seatStands(x, s.year)).toBe(true);
      expect(t).toContain(`you go into exile at ${x.name}`);
      expect(t).not.toMatch(/Massilia for/);
      expect(exileTown(s)).toBe(x.name);
      seen.add(x.id);
      const f = foreignOf(s, 'numidia');
      f.friend = 'Nabdalsa'; f.you = 40; f.attitude = 10;
      expect(EVENTS.abroad_refuge.text(s, { pid: 'numidia' })).toContain(`His letter finds you at ${x.name}`);
    }
    expect(seen.size).toBeGreaterThanOrEqual(3);
    // in 88–85 BC Mithridates held Asia and Athens: no Smyrna, no Athens, no Mytilene
    const open = EXILE_SEATS.filter((x) => !x.island && seatStands(x, -87)).map((x) => x.id);
    expect(open).not.toContain('smyrna');
    expect(open).not.toContain('athens');
    expect(open).not.toContain('mytilene');
    // the town's own scene, once, four months on
    const s = fresh('social', 3);
    exilePlayer(s, 3);
    const town = exileTown(s)!;
    const met: string[] = [];
    for (let i = 0; i < 12; i++) { month(s); met.push(...answer(s)); }
    expect(met.filter((id) => id === 'exs_pupils')).toHaveLength(1);
    expect(EVENTS.exs_pupils.title(s, {})).toBe(`Young Romans at ${town}`);
  });

  it('under the emperors: an island he may not leave (Caesar\'s own off Italy when the sentence is his), and the island\'s scene', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const s = fresh('trajan', seed);
      const t = exilePlayer(s, 3);
      const x = SEAT_BY_ID[s.sflags.exsAt!];
      expect(x.island).toBe('aegean');
      expect(t).toContain(`relegated for 3 years to the island of ${x.name}`);
      expect(exileAt(s)).toBe(`on ${x.name}`);
      const c = fresh('trajan', seed);
      exilePlayer(c, 3, { by: c.princepsId });
      expect(SEAT_BY_ID[c.sflags.exsAt!].island).toBe('tyrrhenian');
    }
    const s = fresh('trajan', 2);
    const f = foreignOf(s, 'parthia');
    f.friend = 'Sanatruces'; f.you = 50; f.attitude = 10;
    exilePlayer(s, 3);
    const x = SEAT_BY_ID[s.sflags.exsAt!];
    expect(freeToGo(s)).toBe(false);
    const met: string[] = [];
    for (let i = 0; i < 12; i++) { month(s); met.push(...answer(s)); }
    expect(met).not.toContain('abroad_refuge'); // no court can take in a man who may not leave his island
    expect(met.filter((id) => id === 'exs_island')).toHaveLength(1);
    expect(EVENTS.exs_island.title(s, {})).toBe(`The Island of ${x.name}`);
    expect(EVENTS.exs_island.options[0].hint!(s, {})).toContain('1,000 denarii');
    const m0 = s.player.money;
    EVENTS.exs_island.options[0].effect(s, {});
    expect(m0 - s.player.money).toBe(ISLAND_COST);
  });

  it('a guest-friend\'s roof outside Italy is where he lives from then on', () => {
    const s = fresh('social', 5);
    s.sflags.hospes = 'Balbus'; s.sflags.hospesAt = 'Gades'; s.flags.hospesBond = 3;
    exilePlayer(s, 3);
    hospitiumMonthly(s);
    expect(s.pending[0]?.eventId).toBe('hospitium_refuge');
    resolveEvent(s, 0);
    exsiliumMonthly(s);
    expect(s.sflags.exsAt).toBe('town:Gades');
    expect(exileTown(s)).toBe('Gades');
    expect(exileAt(s)).toBe('at Gades');
    expect(EVENTS.exs_pupils.title(s, {})).toBe('Young Romans at Gades');
    // a second sentence finds him there
    expect(exilePlayer(s, 2)).toContain('already in exile at Gades');
  });

  it('a sentence that names its place keeps it (Massilia for the man who left before the verdict)', () => {
    const s = fresh('trajan');
    const t = exilePlayer(s, 4, { place: 'massilia' });
    expect(s.sflags.exsAt).toBe('massilia');
    expect(t).toContain('you go into exile at Massilia');
  });
});

describe('R449 I3: a withdrawal is not a sentence, and a short one is a visit', () => {
  it('the guest-friend writes of a withdrawal, not a sentence, to a man who left Rome for years', () => {
    const s = fresh('gracchi');
    const f = foreignOf(s, 'numidia');
    f.friend = 'Nabdalsa'; f.you = 40; f.attitude = 10;
    withdraw(s, 3);
    const t = EVENTS.abroad_refuge.text(s, { pid: 'numidia' });
    expect(t).not.toMatch(/sentence/);
    expect(t).toMatch(/left Rome until the storm there passes/);
    expect(EVENTS.abroad_refuge.title(s, { pid: 'numidia' })).toBe('A Door beyond the Frontier');
    expect(EVENTS.abroad_refuge.options[1].labelFn!(s, { pid: 'numidia' })).toBe('Stay where you are, and thank him.');
  });

  it('a year away is a season\'s visit: an invitation, the table, the host\'s country and a night\'s talk, then the road home', () => {
    const s = fresh('gracchi');
    const f = foreignOf(s, 'numidia');
    f.friend = 'Nabdalsa'; f.you = 40; f.attitude = 10;
    withdraw(s, 1);
    abroadMonthly(s);
    expect(s.pending[0]?.eventId).toBe('abroad_refuge');
    const c = s.pending[0].ctx as Ctx;
    expect(EVENTS.abroad_refuge.title(s, c)).toBe('An Invitation beyond the Frontier');
    expect(EVENTS.abroad_refuge.text(s, c)).toMatch(/away from Rome for a season/);
    expect(EVENTS.abroad_refuge.text(s, c)).not.toMatch(/sentence/);
    expect(EVENTS.abroad_refuge.options[0].labelFn!(s, c)).toBe('Spend the season with your guest-friend.');
    resolveEvent(s, 0);
    expect(s.flags.refugeVisit).toBe(1);
    const met: string[] = [];
    for (let i = 0; i < 14 && player(s).exiled; i++) {
      month(s);
      if (s.pending[0]?.eventId === RECALL_EVENT) {
        expect(EVENTS[RECALL_EVENT].title(s, s.pending[0].ctx)).toBe('The Road Home');
        expect(EVENTS[RECALL_EVENT].text(s, s.pending[0].ctx)).toMatch(/Scipio Africanus left Rome for his farm at Liternum/);
      }
      met.push(...answer(s));
    }
    const court = met.filter((id) => id.startsWith('abroad_'));
    expect(court).toEqual(['abroad_court_table', VISIT_EVENT.sights, VISIT_EVENT.talk, RECALL_EVENT]);
    expect(player(s).exiled).toBe(false);
  });

  it('no invitation with too little of the absence left to go anywhere', () => {
    const s = fresh('gracchi');
    const f = foreignOf(s, 'numidia');
    f.friend = 'Nabdalsa'; f.you = 40; f.attitude = 10;
    s.month = 9;
    withdraw(s, 1);
    abroadMonthly(s);
    expect(s.pending.some((p) => p.eventId === 'abroad_refuge')).toBe(false);
  });

  it('a sentence passed on a guest abroad makes the visit an exile there', () => {
    const s = fresh('gracchi');
    const f = foreignOf(s, 'numidia');
    f.friend = 'Nabdalsa'; f.you = 40; f.attitude = 10;
    withdraw(s, 1);
    abroadMonthly(s);
    resolveEvent(s, 0);
    const t = exilePlayer(s, 3);
    expect(t).toMatch(/^Condemned in your absence\./);
    expect(t).toMatch(/you stay at .* with your hosts/);
    month(s);
    expect(s.sflags.refugeCourt).toBe('numidia');
    expect(s.flags.refugeVisit).toBeUndefined();
    expect(s.flags.withdrawn).toBeUndefined();
  });

  it('precedents for a man who only withdrew name Scipio at Liternum, from his death on', () => {
    expect(precedents(-150, true)).toMatch(/Liternum/);
    expect(precedents(-150)).not.toMatch(/Liternum/);
    expect(precedents(-190, true)).not.toMatch(/Liternum/);
  });
});

describe('R449: an exile\'s letters, at the odds and for the effects their lines state', () => {
  function exiledWithFriend(): { s: GameState; p: Person } {
    const s = fresh();
    exilePlayer(s, 4);
    const p = senator(s, 1);
    p.opinion = 60;
    s.player.actionsLeft = 3;
    s.player.stress = 20;
    return { s, p };
  }

  it('a letter to Rome for the recall: a year off when the friend carries it, stress +5 when he cannot; the messenger paid either way', () => {
    const { s, p } = exiledWithFriend();
    const a = act('exs_recall_letter');
    expect(a.category).toBe('self');
    expect(a.visible!(s)).toBe(true);
    expect(actionBlocked(s, a)).toBeNull();
    const odds = recallOdds(s, p);
    expect(a.odds!(s, p.id)).toBe(odds);
    const opt = a.arg!.options(s).find((o) => o.value === p.id)!;
    expect(opt.detail).toContain(`${Math.round(odds * 100)}%`);
    const term = exileTerm(s)!;
    expect(a.gain!(s)).toContain(`a year off your exile (to ${yearLabel(term - 1)})`);
    expect(a.gain!(s)).toContain('stress +5');
    expect(a.gain!(s)).toContain(`${RECALL_COST} denarii`);
    const win = rolled(s, odds, true);
    const m0 = win.player.money;
    const t = performAction(win, 'exs_recall_letter', p.id);
    expect(exileTerm(win)).toBe(term - 1);
    expect(m0 - win.player.money).toBe(RECALL_COST);
    expect(t).toContain(`now ends in ${yearLabel(term - 1)}`);
    expect(win.flags.exileUntil).toBe(term - 1);
    expect(win.flags.exsExileTo === undefined || win.flags.exsExileTo === term - 1).toBe(true);
    // once a year
    win.player.actionsLeft = 3;
    expect(actionBlocked(win, a)).toMatch(/write again in 12 months/);
    const lose = rolled(s, odds, false);
    const l0 = lose.player.money;
    performAction(lose, 'exs_recall_letter', p.id);
    expect(exileTerm(lose)).toBe(term);
    expect(lose.player.stress - 20).toBe(5);
    expect(l0 - lose.player.money).toBe(RECALL_COST);
  });

  it('no letter for the recall when the exile ends with the new year, or for a man who only withdrew', () => {
    const { s } = exiledWithFriend();
    s.flags.exileUntil = s.year + 1;
    expect(actionBlocked(s, act('exs_recall_letter'))).toBe('Your exile already ends with the new year.');
    const w = fresh();
    withdraw(w, 3);
    expect(act('exs_recall_letter').visible!(w)).toBe(false);
    expect(act('exs_foe_letter').visible!(w)).toBe(false);
  });

  it('a letter to the man who condemned him: begging at its odds, defiance certain, each moving what its line says', () => {
    const s = fresh();
    const foe = senator(s, 2);
    foe.opinion = 20;
    exilePlayer(s, 4, { by: foe.id });
    s.player.actionsLeft = 3; s.player.stress = 20; player(s).dignitas = 50;
    const a = act('exs_foe_letter');
    expect(a.category).toBe('self');
    expect(a.visible!(s)).toBe(true);
    const [beg, defy] = a.arg!.options(s);
    const odds = begOdds(s, foe);
    expect(a.odds!(s, 'beg')).toBe(odds);
    expect(beg.detail).toContain(`${Math.round(odds * 100)}%: his opinion +15 and a year off your exile; if he will not: dignitas −3 and stress +4`);
    expect(defy.detail).toBe('Certain: dignitas +4, stress −6; his opinion −15');
    const term = exileTerm(s)!;
    // defiance
    const d = structuredClone(s);
    const dig0 = player(d).dignitas, m0 = d.player.money, o0 = d.people[foe.id].opinion;
    performAction(d, 'exs_foe_letter', 'defy');
    expect(player(d).dignitas - dig0).toBe(4);
    expect(d.player.stress - 20).toBe(-6);
    expect(d.people[foe.id].opinion - o0).toBe(-15);
    expect(m0 - d.player.money).toBe(FOE_COST);
    // begging, granted
    const w = rolled(s, odds, true);
    const wo = w.people[foe.id].opinion;
    performAction(w, 'exs_foe_letter', 'beg');
    expect(w.people[foe.id].opinion - wo).toBe(15);
    expect(exileTerm(w)).toBe(term - 1);
    // begging, refused
    const l = rolled(s, odds, false);
    const ld = player(l).dignitas;
    performAction(l, 'exs_foe_letter', 'beg');
    expect(player(l).dignitas - ld).toBe(-3);
    expect(l.player.stress - 20).toBe(4);
    expect(exileTerm(l)).toBe(term);
  });

  it('the place scenes state what they move', () => {
    const s = fresh();
    exilePlayer(s, 3);
    s.player.stress = 30;
    const d0 = player(s).dignitas, i0 = s.player.influence;
    EVENTS.exs_pupils.options[0].effect(s, {});
    expect(EVENTS.exs_pupils.options[0].hint!(s, {})).toBe('Dignitas +3; influence +3 (their fathers hear of it); stress −4');
    expect(player(s).dignitas - d0).toBe(3);
    expect(s.player.influence - i0).toBe(3);
    expect(s.player.stress).toBe(26);
  });
});
