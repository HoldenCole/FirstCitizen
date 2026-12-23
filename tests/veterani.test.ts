import { it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import '../src/engine/game';
import '../src/engine/veterani';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { player } from '../src/engine/util';
import { nextRandom } from '../src/engine/rng';
import { playerArmyStrength } from '../src/engine/era';
import { botMonth } from '../src/sim/bots';
import {
  veteraniMonthly, veteraniOdds, colonyStrength, ruler, sitesFor, buyCost, takeCost, payCost, warCost, voteCost, warPush, voteEffort,
  BILL_INFLUENCE, BILL_STANDING, BILL_POPULARITY, BILL_CLIENTS, BILL_FAIL_DIGNITAS, BUY_CLIENTS, BUY_POPULARITY, TAKE_CLIENTS,
  TAKE_POPULARITY, TAKE_DISCONTENT, WAIT_POPULARITY, ANGRY_MONTHS, ANGRY_STRENGTH, RETURN, DUE, MAX_ASKS, RIVAL_OPINION,
  DENOUNCE_DIGNITAS, DENOUNCE_STANDING, DENOUNCE_FAIL_DIGNITAS, DENOUNCE_BACK, LETGO_POPULARITY, LETGO_DIGNITAS, SPEAK_CLIENTS,
  SPEAK_DIGNITAS, SPEAK_FAIL_OPINION, PAY_CLIENTS, HEARD, HEARD_OPINION, SILENT_OPINION, SILENT_STRESS, PATRON_AFTER,
  PATRON_CLIENTS, PATRON_DIGNITAS, DECLINE_DIGNITAS, FARMER_AFTER, FARM_PRICE, FARM_POPULARITY, IGNORE_POPULARITY, ACCUSER,
  PLEA_POPULARITY, PLEA_DIGNITAS, PLEA_CLIENTS, PLEA_FAIL_OPINION, PLEA_FAIL_INFLUENCE, STREET_MEN, STREET_DIGNITAS, HOME_DIGNITAS,
} from '../src/engine/veterani';
import type { Command, GameState, PendingEvent, Person } from '../src/engine/types';

const IDS = ['veterani_petition', 'veterani_poached', 'veterani_marsh', 'veterani_patron', 'veterani_war', 'veterani_vote', 'veterani_street', 'veterani_farmer'];
const pct = (p: number) => `${Math.round(p * 100)}%`;
const opt = (id: string, i: number) => EVENTS[id].options[i];

/** A man of forty at home in Rome in the year given, with money, free of office, army and exile. */
function game(year: number, seed = 41): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario: year < -27 ? 'catiline' : 'trajan' });
  if (year > -44 && year < -27) for (const p of Object.values(s.people)) if (p.hist === 'caesar') { p.alive = false; p.deathYear = -44; } // the calendar leapt over the Ides (R584)
  s.year = year; s.month = 2; s.pending = [];
  s.era = year >= -27 ? 'principate' : 'republic';
  const pc = player(s);
  pc.birthYear = year - 40; pc.birthMonth = 0; pc.exiled = false; pc.dignitas = 60; pc.currentOffice = undefined;
  s.player.inRome = true; s.player.money = 200_000; s.player.popularity = 40; s.player.influence = 30; s.player.stress = 10; s.player.clients = 20;
  s.player.standing = { optimates: 0, moderates: 0, populares: 0 };
  delete s.player.command; delete s.player.staffPost; delete s.player.soldier; delete s.player.post; delete s.player.candidacy; delete s.player.trial;
  delete s.sflags.ward; delete s.flags.colonies; delete s.flags.veteransAngry; delete s.sflags.pact; delete s.flags.boniUntil; delete s.sflags.dictator; delete s.sflags.gangLead;
  s.magistrates.dictator = [];
  s.world.alliesDiscontent = 40;
  return s;
}
/** The man history gives the throne to, reigning. */
function emperor(s: GameState, hist: string): Person {
  let p = Object.values(s.people).find((x) => x.alive && x.hist === hist && x.familyId !== s.playerFamilyId);
  if (!p) { p = Object.values(s.people).find((x) => x.alive && x.gender === 'm' && !x.hist && x.familyId !== s.playerFamilyId)!; p.hist = hist; }
  s.era = 'principate'; s.princepsId = p.id; p.opinion = 0;
  return p;
}
/** A famous man by his hist key, alive and outside the house (a man of no fame is given the part if history has not seated him yet). */
function famous(s: GameState, hist: string): Person {
  let p = Object.values(s.people).find((x) => x.alive && !x.exiled && x.hist === hist && x.familyId !== s.playerFamilyId);
  if (!p) { p = Object.values(s.people).find((x) => x.alive && !x.exiled && x.gender === 'm' && !x.hist && x.familyId !== s.playerFamilyId)!; p.hist = hist; }
  return p;
}
/** A senator outside the house who dislikes you, so that a rival can be found. */
function foe(s: GameState): Person {
  const p = Object.values(s.people).find((x) => x.alive && !x.exiled && x.senator && x.gender === 'm' && x.familyId !== s.playerFamilyId && x.id !== s.princepsId)!;
  p.opinion = -50;
  return p;
}
/** Give him a command of `legions` legions and let the watcher see it. */
function serve(s: GameState, legions = 2, province = 'macedonia'): Command {
  const names = ['X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];
  const cmd = { province, legions, loyalty: 70, untilYear: s.year + 1, extorted: 0, months: 3, roster: Array.from({ length: legions }, (_, i) => ({ id: `l${i}`, name: `Legio ${names[i]}`, veterans: 50, strength: 80, eagle: true })) } as Command;
  s.player.command = cmd; s.player.inRome = false;
  s.stats.monthsPlayed++;
  veteraniMonthly(s);
  return cmd;
}
const comeHome = (s: GameState) => { delete s.player.command; s.player.inRome = true; };
/** Months pass until the scene wanted comes; other scenes go unanswered. */
function drive(s: GameState, id: string, n = 400): PendingEvent | undefined {
  for (let i = 0; i < n; i++) {
    s.stats.monthsPlayed++;
    veteraniMonthly(s);
    const e = s.pending.find((x) => x.eventId === id);
    if (e) { s.pending = [e]; return e; }
    s.pending = [];
  }
  return undefined;
}
/** Every scene of this module that comes in n months. */
function seen(s: GameState, n = 300): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    s.stats.monthsPlayed++;
    veteraniMonthly(s);
    for (const e of s.pending) if (e.eventId.startsWith('veterani_')) out.push(e.eventId);
    s.pending = [];
  }
  return out;
}
/** An RNG state whose next draw falls in [lo, hi): to make the first roll of an effect land just under or over its odds. */
function seedFor(lo: number, hi: number): number {
  for (let x = 1; x < 20_000_000; x++) { const t = { rng: x } as GameState; const r = nextRandom(t); if (r >= lo && r < hi) return x; }
  throw new Error('no seed');
}
const below = (p: number) => seedFor(Math.max(0, p - 0.004), p);
const above = (p: number) => seedFor(p, Math.min(1, p + 0.004));
function snap(s: GameState) {
  const pc = player(s);
  return { money: s.player.money, influence: s.player.influence, popularity: s.player.popularity, clients: s.player.clients, dignitas: pc.dignitas, stress: s.player.stress, opt: s.player.standing.optimates, pop: s.player.standing.populares, colonies: s.flags.colonies ?? 0, angry: s.flags.veteransAngry ?? 0, strength: playerArmyStrength(s), allies: s.world.alliesDiscontent };
}
/** A colony settled by the player, of the given kind, due for nothing yet. */
function colony(s: GameState, kind: 'law' | 'bought' | 'taken' | 'great', n = 2, prov = '', town = 'Hispellum'): void {
  s.sflags.veteraniColony = `${town}, somewhere`; s.sflags.veteraniColonyTown = town; s.sflags.veteraniColonyProv = prov;
  s.sflags.veteraniColonyKind = kind; s.sflags.veteraniColonyBy = s.playerId;
  s.flags.veteraniColonyYear = s.year; s.flags.veteraniColonyN = n;
}

it('a finished command of legions brings the old centurions to your door in Rome two to four months later', () => {
  for (const seed of [41, 42, 43]) {
    const s = game(-70, seed);
    serve(s, 3); comeHome(s);
    const e = drive(s, 'veterani_petition')!;
    expect(e).toBeDefined();
    const dt = s.stats.monthsPlayed - (s.flags.veteraniEnd ?? 0);
    expect(dt).toBeGreaterThanOrEqual(DUE[0]); expect(dt).toBeLessThanOrEqual(DUE[1]);
    expect(e.ctx.n).toBe(3); expect(e.ctx.ask).toBe(1);
    const text = EVENTS.veterani_petition.text(s, e.ctx);
    expect(text).toContain('the Tenth'); expect(text).toContain('Macedonia'); expect(text).toContain('three legions');
  }
});

it('no scene without a finished command of legions, while abroad, while a scene waits, for a ward or an exile', () => {
  // no command at all, or one with no legions
  { const s = game(-70); expect(seen(s, 200)).toEqual([]); }
  { const s = game(-70); serve(s, 0); comeHome(s); expect(seen(s, 200)).toEqual([]); }
  // a command still held
  { const s = game(-70); serve(s, 2); expect(seen(s, 100)).toEqual([]); }
  // abroad on a staff post when it would come: it waits for him
  {
    const s = game(-70); serve(s, 2); comeHome(s);
    s.player.inRome = false;
    expect(seen(s, 12)).toEqual([]);
    s.player.inRome = true;
    expect(drive(s, 'veterani_petition', 6)).toBeDefined();
  }
  // a scene waiting in the queue
  {
    const s = game(-70); serve(s, 2); comeHome(s);
    let pushed = 0;
    for (let i = 0; i < 12; i++) { s.stats.monthsPlayed++; s.pending = [{ eventId: 'street_start', ctx: {} }]; veteraniMonthly(s); pushed += s.pending.filter((e) => e.eventId.startsWith('veterani_')).length; }
    expect(pushed).toBe(0);
    s.pending = [];
    expect(drive(s, 'veterani_petition', 3)).toBeDefined(); // the cause waited
  }
  // a ward
  { const s = game(-70); serve(s, 2); comeHome(s); s.sflags.ward = s.playerId; expect(seen(s, 30)).toEqual([]); }
  // an exile: the command ends in exile, and nothing is owed
  { const s = game(-70); serve(s, 2); comeHome(s); player(s).exiled = true; s.stats.monthsPlayed++; veteraniMonthly(s); player(s).exiled = false; expect(s.sflags.veteraniKind).toBeUndefined(); expect(seen(s, 30)).toEqual([]); }
  // before Marius the men go home to their farms
  { const s = game(-120); serve(s, 2); comeHome(s); expect(seen(s, 30)).toEqual([]); expect(s.log.some((l) => l.text.includes('citizen farmers'))).toBe(true); }
});

it('a new command given in the month the old one ended still closes the old one out', () => {
  const s = game(-70);
  const cmd = serve(s, 2);
  cmd.months = 9; s.stats.monthsPlayed++; veteraniMonthly(s);
  // newYear: endCommand, then a fresh command for another province with no months served
  s.player.command = { ...cmd, province: 'asia', months: 0, legions: 1 } as Command;
  s.stats.monthsPlayed++; veteraniMonthly(s);
  expect(s.sflags.veteraniKind).toBe('petition');
  expect(s.flags.veteraniN).toBe(2);
  expect(s.sflags.veteraniProv).toBe('asia');
});

it('a great man\'s veterans are greatness.ts\'s scene; a colony it settles is remembered here without being counted twice', () => {
  const s = game(-70);
  player(s).dignitas = 400;
  serve(s, 2); s.flags.vetLegions = 2; // greatness.ts keeps a command's legions on its books...
  comeHome(s); delete s.flags.vetLegions; s.pending.push({ eventId: 'veterans_land', ctx: { n: 2 } }); // ...and asks the month it ends
  s.stats.monthsPlayed++; veteraniMonthly(s);
  expect(s.sflags.veteraniKind).toBeUndefined();
  s.pending = [];
  s.flags.colonies = (s.flags.colonies ?? 0) + 2; // veterans_land settles them
  s.stats.monthsPlayed++; veteraniMonthly(s);
  expect(s.sflags.veteraniColonyKind).toBe('great');
  expect(s.flags.veteraniColonyN).toBe(2);
  expect(s.flags.colonies).toBe(2);
  // greatness.ts still holding the legions (its own scene waits first): it will ask, so this module stands aside
  const t = game(-70);
  player(t).dignitas = 400;
  serve(t, 3); t.flags.vetLegions = 3; comeHome(t);
  t.stats.monthsPlayed++; veteraniMonthly(t);
  expect(t.sflags.veteraniKind).toBeUndefined();
  expect(t.sflags.veteraniGreatBy).toBe(t.playerId);
  // a command greatness.ts never counted (held wholly in civil war): no one else asks, so the petition is this module's
  const u = game(-42);
  u.era = 'civil_war';
  player(u).dignitas = 400;
  serve(u, 2); comeHome(u);
  u.stats.monthsPlayed++; veteraniMonthly(u);
  expect(u.sflags.veteraniKind).toBe('petition');
  expect(u.flags.veteraniN).toBe(2);
  expect(u.sflags.veteraniGreatBy).toBeUndefined();
});

it('carrying the bill: the odds shown are the odds used, and every number in the hint is the number applied', () => {
  for (const pass of [true, false]) {
    const s = game(-70);
    serve(s, 2); comeHome(s);
    const e = drive(s, 'veterani_petition')!;
    const o = opt('veterani_petition', 0);
    const p = veteraniOdds(s, 'bill');
    const hint = o.hint!(s, e.ctx);
    expect(hint).toContain(`${pct(p)} it passes`);
    expect(hint).toContain(`colonies of your veterans +2 (civil war strength +${colonyStrength(s, 2)})`);
    expect(hint).toContain(`Clients +${BILL_CLIENTS * 2}, Popularity +${BILL_POPULARITY}`);
    expect(hint).toContain(`Dignitas −${-BILL_FAIL_DIGNITAS}, your veterans angry for ${ANGRY_MONTHS} months (civil war strength −${ANGRY_STRENGTH})`);
    expect(hint).toContain(`they come back in ${RETURN[0]} to ${RETURN[1]} months`);
    expect(hint).toContain(`Influence −${BILL_INFLUENCE}, Populares +${BILL_STANDING}, Optimates −${BILL_STANDING}`);
    expect(o.labelFn!(s, e.ctx)).toBe('Back a land bill: a friendly tribune carries it to the people.');
    const a = snap(s), gain = colonyStrength(s, 2);
    s.rng = pass ? below(p) : above(p);
    const out = resolveEvent(s, 0);
    const b = snap(s);
    expect(b.influence - a.influence).toBe(-BILL_INFLUENCE);
    expect(b.pop - a.pop).toBe(BILL_STANDING); expect(b.opt - a.opt).toBe(-BILL_STANDING);
    if (pass) {
      expect(b.colonies - a.colonies).toBe(2);
      expect(b.clients - a.clients).toBe(BILL_CLIENTS * 2);
      expect(b.popularity - a.popularity).toBe(BILL_POPULARITY);
      expect(b.strength - a.strength - (b.popularity - a.popularity) / 5).toBeCloseTo(gain);
      expect(s.sflags.veteraniColonyKind).toBe('law');
      expect(s.sflags.veteraniKind).toBeUndefined();
      expect(out).toContain(`Colonies of your veterans +2 (civil war strength +${gain})`);
    } else {
      expect(b.dignitas - a.dignitas).toBe(BILL_FAIL_DIGNITAS);
      expect(b.angry).toBe(ANGRY_MONTHS);
      expect(b.strength - a.strength).toBeCloseTo(-ANGRY_STRENGTH);
      expect(b.colonies).toBe(a.colonies);
      const due = (s.flags.veteraniDue ?? 0) - s.stats.monthsPlayed;
      expect(due).toBeGreaterThanOrEqual(RETURN[0]); expect(due).toBeLessThanOrEqual(RETURN[1]);
      expect(s.sflags.veteraniKind).toBe('petition');
    }
  }
  // a consul carries it himself, and better
  const s = game(-70); serve(s, 2); comeHome(s);
  const e = drive(s, 'veterani_petition')!;
  const plain = veteraniOdds(s, 'bill');
  player(s).currentOffice = 'consul';
  expect(opt('veterani_petition', 0).labelFn!(s, e.ctx)).toBe('Carry a land bill for them yourself.');
  expect(veteraniOdds(s, 'bill')).toBeGreaterThan(plain);
  s.player.influence = 2;
  expect(opt('veterani_petition', 0).blocked!(s, e.ctx)).toBeTruthy();
});

it('buying the land and taking it from the towns apply exactly what their hints state', () => {
  {
    const s = game(-70); serve(s, 2); comeHome(s);
    const e = drive(s, 'veterani_petition')!;
    const o = opt('veterani_petition', 1);
    const hint = o.hint!(s, e.ctx), gain = colonyStrength(s, 2);
    expect(o.labelFn!(s, e.ctx)).toContain('40,000 denarii');
    expect(hint).toContain('−40,000 denarii'); expect(hint).toContain(`Clients +${BUY_CLIENTS * 2}`); expect(hint).toContain(`Popularity +${BUY_POPULARITY}`);
    const a = snap(s);
    resolveEvent(s, 1);
    const b = snap(s);
    expect(b.money - a.money).toBe(-buyCost(2));
    expect(b.clients - a.clients).toBe(BUY_CLIENTS * 2);
    expect(b.popularity - a.popularity).toBe(BUY_POPULARITY);
    expect(b.colonies - a.colonies).toBe(2);
    expect(b.strength - a.strength - (b.popularity - a.popularity) / 5).toBeCloseTo(gain);
    expect(s.sflags.veteraniColonyKind).toBe('bought');
    expect(s.flags.veteraniFarmerDue).toBeUndefined();
    const due = (s.flags.veteraniPatronDue ?? 0) - s.stats.monthsPlayed;
    expect(due).toBeGreaterThanOrEqual(PATRON_AFTER[0]); expect(due).toBeLessThanOrEqual(PATRON_AFTER[1]);
    s.player.money = 100;
    s.pending = [e]; s.sflags.veteraniKind = 'petition'; s.sflags.veteraniBy = s.playerId;
    expect(o.blocked!(s, e.ctx)).toBeTruthy();
  }
  for (const year of [-95, -70, -42]) {
    const s = game(year); serve(s, 2); comeHome(s);
    const e = drive(s, 'veterani_petition')!;
    const o = opt('veterani_petition', 2);
    expect(o.labelFn!(s, e.ctx)).toBe(year <= -89 ? 'Settle them on the public land the allied towns farm.' : 'Settle them on land taken from the Italian towns.');
    const hint = o.hint!(s, e.ctx);
    expect(hint).toContain(`−${takeCost(2).toLocaleString('en-US')} denarii`); expect(hint).toContain(`Clients +${TAKE_CLIENTS * 2}`);
    expect(hint).toContain(`Popularity −${-TAKE_POPULARITY}`); expect(hint).toContain(`Italian discontent +${TAKE_DISCONTENT}`);
    const a = snap(s);
    resolveEvent(s, 2);
    const b = snap(s);
    expect(b.money - a.money).toBe(-takeCost(2));
    expect(b.clients - a.clients).toBe(TAKE_CLIENTS * 2);
    expect(b.popularity - a.popularity).toBe(TAKE_POPULARITY);
    expect(b.allies - a.allies).toBe(TAKE_DISCONTENT);
    expect(b.colonies - a.colonies).toBe(2);
    expect(s.sflags.veteraniColonyKind).toBe('taken');
    expect(sitesFor(s, 'taken').map((x) => x.town)).toContain(s.sflags.veteraniColonyTown);
    const due = (s.flags.veteraniFarmerDue ?? 0) - s.stats.monthsPlayed;
    expect(due).toBeGreaterThanOrEqual(FARMER_AFTER[0]); expect(due).toBeLessThanOrEqual(FARMER_AFTER[1]);
  }
});

it('telling them to wait: anger, a stated chance a rival takes them up, and three asks at most', () => {
  // the rival takes them up
  {
    const s = game(-70); foe(s); serve(s, 2); comeHome(s);
    const e = drive(s, 'veterani_petition')!;
    const o = opt('veterani_petition', 3);
    const p = veteraniOdds(s, 'poach');
    const hint = o.hint!(s, e.ctx);
    expect(hint).toContain(`Popularity −${-WAIT_POPULARITY}`);
    expect(hint).toContain(`${pct(p)} a rival takes up their cause`);
    const a = snap(s);
    s.rng = below(p);
    resolveEvent(s, 3);
    expect(s.flags.veteraniPoach).toBe(1);
    expect(snap(s).popularity - a.popularity).toBe(WAIT_POPULARITY);
    expect(s.flags.veteransAngry).toBe(ANGRY_MONTHS);
    const r = drive(s, 'veterani_poached', 30)!;
    expect(r).toBeDefined();
    expect(s.people[String(r.ctx.pid)]?.alive).toBe(true);
  }
  // they do not: they come back, and the third time is the last
  {
    const s = game(-70); serve(s, 2); comeHome(s);
    let e = drive(s, 'veterani_petition')!;
    s.rng = above(veteraniOdds(s, 'poach'));
    resolveEvent(s, 3);
    expect(s.flags.veteraniPoach).toBeUndefined();
    for (let ask = 2; ask <= MAX_ASKS; ask++) {
      e = drive(s, 'veterani_petition', 30)!;
      expect(e.ctx.ask).toBe(ask);
      if (ask < MAX_ASKS) { s.rng = above(veteraniOdds(s, 'poach')); resolveEvent(s, 3); }
    }
    expect(opt('veterani_petition', 3).labelFn!(s, e.ctx)).toBe('Send them away with nothing.');
    expect(opt('veterani_petition', 3).hint!(s, e.ctx)).toContain('they will not come back');
    expect(opt('veterani_petition', 0).hint!(s, e.ctx)).toContain('they will not ask again');
    resolveEvent(s, 3);
    expect(s.sflags.veteraniKind).toBeUndefined();
    expect(seen(s, 60)).toEqual([]);
  }
});

it('a rival who takes them up: outbid, denounce (odds shown are used) or let them go, each as its hint says', () => {
  const setup = () => {
    const s = game(-70); const f = foe(s); serve(s, 2); comeHome(s);
    drive(s, 'veterani_petition');
    s.rng = below(veteraniOdds(s, 'poach')); resolveEvent(s, 3);
    const e = drive(s, 'veterani_poached', 30)!;
    const rival = s.people[String(e.ctx.pid)];
    rival.opinion = 0;
    return { s, e, rival, f };
  };
  {
    const { s, e, rival } = setup();
    const hint = opt('veterani_poached', 0).hint!(s, e.ctx);
    expect(hint).toContain('−40,000 denarii'); expect(hint).toContain(`Clients +${BUY_CLIENTS * 2}`); expect(hint).toContain(`opinion of you −${-RIVAL_OPINION}`);
    const a = snap(s);
    resolveEvent(s, 0);
    const b = snap(s);
    expect(b.money - a.money).toBe(-buyCost(2)); expect(b.clients - a.clients).toBe(BUY_CLIENTS * 2); expect(b.colonies - a.colonies).toBe(2);
    expect(rival.opinion).toBe(RIVAL_OPINION);
    expect(s.sflags.veteraniKind).toBeUndefined();
  }
  for (const win of [true, false]) {
    const { s, e, rival } = setup();
    const p = veteraniOdds(s, 'denounce');
    const hint = opt('veterani_poached', 1).hint!(s, e.ctx);
    expect(hint).toContain(`Oratory check ${pct(p)}`);
    expect(hint).toContain(`Dignitas +${DENOUNCE_DIGNITAS}, Optimates +${DENOUNCE_STANDING}`);
    expect(hint).toContain(`in ${DENOUNCE_BACK} months`); expect(hint).toContain(`Dignitas −${-DENOUNCE_FAIL_DIGNITAS}`);
    const a = snap(s);
    s.rng = win ? below(p) : above(p);
    resolveEvent(s, 1);
    const b = snap(s);
    expect(rival.opinion).toBe(RIVAL_OPINION);
    if (win) {
      expect(b.dignitas - a.dignitas).toBe(DENOUNCE_DIGNITAS); expect(b.opt - a.opt).toBe(DENOUNCE_STANDING);
      expect((s.flags.veteraniDue ?? 0) - s.stats.monthsPlayed).toBe(DENOUNCE_BACK);
      expect(drive(s, 'veterani_petition', DENOUNCE_BACK + 1)).toBeDefined();
    } else {
      expect(b.dignitas - a.dignitas).toBe(DENOUNCE_FAIL_DIGNITAS);
      expect(s.sflags.veteraniKind).toBeUndefined();
    }
  }
  {
    const { s, e } = setup();
    expect(opt('veterani_poached', 2).hint!(s, e.ctx)).toBe(`Popularity −${-LETGO_POPULARITY}, Dignitas −${-LETGO_DIGNITAS}`);
    const a = snap(s);
    resolveEvent(s, 2);
    const b = snap(s);
    expect(b.popularity - a.popularity).toBe(LETGO_POPULARITY); expect(b.dignitas - a.dignitas).toBe(LETGO_DIGNITAS);
    expect(s.sflags.veteraniKind).toBeUndefined();
  }
});

it('no Republican land bill after 31 BC: Caesar settles the men himself, and a waiting petition ends at Actium', () => {
  {
    const s = game(-30); emperor(s, 'octavian'); serve(s, 2); comeHome(s);
    expect(seen(s, 60)).toEqual([]);
    expect(s.log.some((l) => l.text.includes('the young Caesar settles them himself'))).toBe(true);
    expect(s.log.some((l) => l.text.includes('Augustus'))).toBe(false);
  }
  {
    const s = game(-20); emperor(s, 'octavian'); serve(s, 2); comeHome(s);
    expect(seen(s, 60)).toEqual([]);
    expect(s.log.some((l) => l.text.includes('Augustus settles them himself'))).toBe(true);
  }
  {
    // a Republic that outlives Actium has no general's petition either
    const s = game(-25); s.era = 'republic'; delete s.princepsId; serve(s, 2); comeHome(s);
    expect(seen(s, 60)).toEqual([]);
  }
  {
    const s = game(-32); serve(s, 2); comeHome(s);
    s.stats.monthsPlayed++; veteraniMonthly(s);
    expect(s.sflags.veteraniKind).toBe('petition');
    s.year = -30;
    expect(seen(s, 60)).toEqual([]);
    expect(s.sflags.veteraniKind).toBeUndefined();
    expect(EVENTS.veterani_petition.valid!(s, { n: 2, ask: 1 })).toBe(false);
  }
});

it('marsh and mountain: from 13 BC under a Princeps; the military treasury only from AD 6, Percennius only after AD 14', () => {
  { const s = game(-14); emperor(s, 'octavian'); serve(s, 2); comeHome(s); expect(seen(s, 60)).toEqual([]); }
  for (const year of [-13, -5, 3, 5, 6, 10, 14, 15, 60]) {
    const s = game(year); emperor(s, year < 14 ? 'octavian' : 'tiberius'); serve(s, 2); comeHome(s);
    const e = drive(s, 'veterani_marsh', 12)!;
    expect(e).toBeDefined();
    const text = EVENTS.veterani_marsh.text(s, e.ctx);
    expect(text.includes('military treasury')).toBe(year >= 6);
    expect(text.includes('Percennius')).toBe(year >= 15);
    expect(text.includes('twenty years')).toBe(year >= 5);
    expect(text.includes('sixteen years')).toBe(year < 5);
    if (year < 14) expect(opt('veterani_marsh', 2).hint!(s, e.ctx)).toContain('Augustus');
  }
  { const s = game(300); emperor(s, 'diocletian'); serve(s, 2); comeHome(s); expect(seen(s, 60)).toEqual([]); }
});

it('the kept-on veterans: speaking (odds shown are used), a quiet gift and silence apply what the hints state', () => {
  const setup = () => { const s = game(20); const pr = emperor(s, 'tiberius'); serve(s, 2); comeHome(s); const e = drive(s, 'veterani_marsh', 12)!; return { s, pr, e }; };
  for (const win of [true, false]) {
    const { s, pr, e } = setup();
    const p = veteraniOdds(s, 'speak');
    const hint = opt('veterani_marsh', 0).hint!(s, e.ctx);
    expect(hint).toContain(`${pct(p)}:`); expect(hint).toContain(`Clients +${SPEAK_CLIENTS * 2}, Dignitas +${SPEAK_DIGNITAS}`); expect(hint).toContain(`opinion of you −${-SPEAK_FAIL_OPINION}`);
    const a = snap(s);
    s.rng = win ? below(p) : above(p);
    resolveEvent(s, 0);
    const b = snap(s);
    if (win) { expect(b.clients - a.clients).toBe(SPEAK_CLIENTS * 2); expect(b.dignitas - a.dignitas).toBe(SPEAK_DIGNITAS); expect(pr.opinion).toBe(0); }
    else { expect(b.clients).toBe(a.clients); expect(pr.opinion).toBe(SPEAK_FAIL_OPINION); }
    expect(s.sflags.veteraniKind).toBeUndefined();
  }
  for (const heard of [true, false]) {
    const { s, pr, e } = setup();
    const hint = opt('veterani_marsh', 1).hint!(s, e.ctx);
    expect(hint).toContain(`−${payCost(2).toLocaleString('en-US')} denarii`); expect(hint).toContain(`Clients +${PAY_CLIENTS * 2}`);
    expect(hint).toContain(`${pct(HEARD)} `); expect(hint).toContain(`opinion of you −${-HEARD_OPINION}`);
    const a = snap(s);
    s.rng = heard ? below(HEARD) : above(HEARD);
    resolveEvent(s, 1);
    const b = snap(s);
    expect(b.money - a.money).toBe(-payCost(2)); expect(b.clients - a.clients).toBe(PAY_CLIENTS * 2);
    expect(pr.opinion).toBe(heard ? HEARD_OPINION : 0);
  }
  {
    const { s, pr, e } = setup();
    expect(opt('veterani_marsh', 2).hint!(s, e.ctx)).toContain(`opinion of you +${SILENT_OPINION}; Stress +${SILENT_STRESS}`);
    const a = snap(s);
    resolveEvent(s, 2);
    expect(pr.opinion).toBe(SILENT_OPINION);
    expect(snap(s).stress - a.stress).toBe(SILENT_STRESS);
  }
});

it('payoff scenes follow only a colony: none without one, whatever the war, the election or the streets', () => {
  const s = game(-70);
  s.era = 'civil_war'; s.sflags.cwSide = 'rebel'; s.sflags.cwRebel = s.playerId;
  s.player.candidacy = { office: 'praetor', year: s.year, effort: 4, spent: 0, endorsements: [] };
  s.sflags.gangLead = 'Sextus Fannius the Tanner';
  expect(seen(s, 200)).toEqual([]);
  // a colony on bought land never brings a dispossessed farmer
  const t = game(-70); colony(t, 'bought'); t.flags.veteraniPatronDue = t.stats.monthsPlayed + 30;
  const ids = seen(t, 200);
  expect(ids).not.toContain('veterani_farmer');
  expect(ids).toContain('veterani_patron');
});

it('the colony names you patron: a colony abroad makes its province count you its patron in every election', () => {
  {
    const s = game(-70); delete s.sflags.patronOf; colony(s, 'bought'); s.flags.veteraniPatronDue = s.stats.monthsPlayed + 1;
    const e = drive(s, 'veterani_patron', 5)!;
    expect(opt('veterani_patron', 0).hint!(s, e.ctx)).toBe(`Clients +${PATRON_CLIENTS}, Dignitas +${PATRON_DIGNITAS}`);
    const a = snap(s);
    resolveEvent(s, 0);
    const b = snap(s);
    expect(b.clients - a.clients).toBe(PATRON_CLIENTS); expect(b.dignitas - a.dignitas).toBe(PATRON_DIGNITAS);
    expect(s.sflags.patronOf).toBeUndefined();
  }
  {
    const s = game(-95); delete s.sflags.patronOf; for (const p of Object.values(s.provinces)) p.patron = false;
    colony(s, 'law', 2, 'africa', 'Thibaris'); s.flags.veteraniPatronDue = s.stats.monthsPlayed + 1;
    const e = drive(s, 'veterani_patron', 5)!;
    expect(opt('veterani_patron', 0).hint!(s, e.ctx)).toContain('your provincial clients in every election +2');
    resolveEvent(s, 0);
    expect(s.provinces.africa.patron).toBe(true);
    expect(s.sflags.patronOf).toBe('africa');
  }
  {
    const s = game(-70); colony(s, 'bought'); s.flags.veteraniPatronDue = s.stats.monthsPlayed + 1;
    drive(s, 'veterani_patron', 5);
    const a = snap(s);
    resolveEvent(s, 1);
    expect(snap(s).dignitas - a.dignitas).toBe(DECLINE_DIGNITAS);
  }
});

it('the colony comes when you call: to your side in a civil war, to the vote, to the streets, each once and as the hint says', () => {
  for (const side of ['rebel', 'loyalist'] as const) {
    const s = game(-49); colony(s, 'law', 3);
    s.era = 'civil_war'; s.sflags.cwSide = side; s.sflags.cwRebel = 'someone'; s.flags.cwProgress = 0;
    const e = drive(s, 'veterani_war', 10)!;
    expect(opt('veterani_war', 0).hint!(s, e.ctx)).toBe(`−${warCost(3).toLocaleString('en-US')} denarii; War +${warPush(3)} in your favour`);
    const a = snap(s);
    resolveEvent(s, 0);
    expect(snap(s).money - a.money).toBe(-warCost(3));
    expect(s.flags.cwProgress).toBe(side === 'rebel' ? warPush(3) : -warPush(3));
    expect(seen(s, 60)).not.toContain('veterani_war'); // once a war
  }
  {
    const s = game(-70); colony(s, 'bought', 2); s.month = 3;
    s.player.candidacy = { office: 'praetor', year: s.year, effort: 1, spent: 0, endorsements: [] };
    const e = drive(s, 'veterani_vote', 40)!;
    const hint = opt('veterani_vote', 0).hint!(s, e.ctx);
    expect(hint).toContain(`−${voteCost(2).toLocaleString('en-US')} denarii; Canvassing +${voteEffort(2)} (your chance `);
    const a = snap(s);
    resolveEvent(s, 0);
    expect(snap(s).money - a.money).toBe(-voteCost(2));
    expect(s.player.candidacy!.effort).toBe(1 + voteEffort(2));
    expect(seen(s, 60)).not.toContain('veterani_vote'); // once an election year
  }
  {
    const s = game(-55); colony(s, 'bought', 2); s.sflags.gangLead = 'Sextus Fannius the Tanner'; s.flags.gang = 1;
    const e = drive(s, 'veterani_street', 10)!;
    expect(opt('veterani_street', 0).hint!(s, e.ctx)).toContain(`Your men +${STREET_MEN}; Dignitas −${-STREET_DIGNITAS}`);
    const a = snap(s);
    resolveEvent(s, 0);
    expect(s.flags.gang).toBe(1 + STREET_MEN);
    expect(snap(s).dignitas - a.dignitas).toBe(STREET_DIGNITAS);
    expect(seen(s, 60)).not.toContain('veterani_street');
  }
  {
    const s = game(-55); colony(s, 'bought', 2); s.sflags.gangLead = 'Sextus Fannius the Tanner';
    drive(s, 'veterani_street', 10);
    const a = snap(s);
    resolveEvent(s, 1);
    expect(snap(s).dignitas - a.dignitas).toBe(HOME_DIGNITAS);
  }
});

it('the dispossessed farmer follows only land taken from the towns: pay, send away (a stated chance of a suit) or plead', () => {
  const setup = (year = -70) => { const s = game(year); foe(s); colony(s, 'taken', 2, '', 'Cremona'); s.flags.veteraniFarmerDue = s.stats.monthsPlayed + 1; const e = drive(s, 'veterani_farmer', 5)!; return { s, e }; };
  {
    const { s, e } = setup();
    expect(e).toBeDefined();
    expect(opt('veterani_farmer', 0).hint!(s, e.ctx)).toBe(`−${FARM_PRICE.toLocaleString('en-US')} denarii; Popularity +${FARM_POPULARITY}`);
    const a = snap(s);
    resolveEvent(s, 0);
    const b = snap(s);
    expect(b.money - a.money).toBe(-FARM_PRICE); expect(b.popularity - a.popularity).toBe(FARM_POPULARITY);
  }
  for (const sued of [true, false]) {
    const { s, e } = setup();
    expect(opt('veterani_farmer', 1).hint!(s, e.ctx)).toContain(`Popularity −${-IGNORE_POPULARITY}; ${pct(ACCUSER)} an enemy`);
    const a = snap(s);
    s.rng = sued ? below(ACCUSER) : above(ACCUSER);
    resolveEvent(s, 1);
    expect(snap(s).popularity - a.popularity).toBe(IGNORE_POPULARITY);
    expect(!!s.player.trial).toBe(sued);
    if (sued) { expect(s.player.trial!.charge).toBe('civil'); expect(s.player.trial!.claim).toContain('Cremona'); }
  }
  for (const win of [true, false]) {
    // no ruler: the consuls, on an oratory check
    const { s, e } = setup();
    expect(ruler(s)).toBeUndefined();
    const p = veteraniOdds(s, 'plea');
    const o = opt('veterani_farmer', 2);
    expect(o.labelFn!(s, e.ctx)).toBe('Ask the consuls to find your veterans other land.');
    expect(o.hint!(s, e.ctx)).toContain(`Oratory check ${pct(p)}: he gets his farm back and your veterans other land (Popularity +${PLEA_POPULARITY}, Dignitas +${PLEA_DIGNITAS}, Clients −${-PLEA_CLIENTS}); otherwise Influence −${-PLEA_FAIL_INFLUENCE}`);
    const a = snap(s);
    s.rng = win ? below(p) : above(p);
    resolveEvent(s, 2);
    const b = snap(s);
    if (win) { expect(b.popularity - a.popularity).toBe(PLEA_POPULARITY); expect(b.dignitas - a.dignitas).toBe(PLEA_DIGNITAS); expect(b.clients - a.clients).toBe(PLEA_CLIENTS); }
    else expect(b.influence - a.influence).toBe(PLEA_FAIL_INFLUENCE);
  }
  {
    // 41 BC: the young Caesar, never yet Augustus
    const { s, e } = setup(-41);
    const oct = famous(s, 'octavian');
    expect(ruler(s)?.id).toBe(oct.id);
    oct.opinion = 0;
    const o = opt('veterani_farmer', 2);
    expect(o.labelFn!(s, e.ctx)).toBe('Petition the young Caesar to give him back his farm.');
    const p = veteraniOdds(s, 'plea');
    expect(o.hint!(s, e.ctx)).toContain(`${pct(p)}:`);
    expect(o.hint!(s, e.ctx)).toContain(`the young Caesar's opinion of you −${-PLEA_FAIL_OPINION}`);
    expect(EVENTS.veterani_farmer.text(s, e.ctx)).not.toContain('Augustus');
    s.rng = above(p);
    resolveEvent(s, 2);
    expect(oct.opinion).toBe(PLEA_FAIL_OPINION);
  }
});

it('a cause dies with the man it came for; a son keeps his father\'s colony, and anyone else loses it', () => {
  const heir = (s: GameState, son: boolean): Person => {
    const old = player(s);
    const p = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 25, birthMonth: 0, nomen: old.nomen });
    if (son) p.fatherId = old.id;
    s.people[p.id] = p; s.playerId = p.id;
    return p;
  };
  {
    const s = game(-70); serve(s, 2); comeHome(s); s.stats.monthsPlayed++; veteraniMonthly(s);
    expect(s.sflags.veteraniKind).toBe('petition');
    heir(s, true);
    expect(seen(s, 30)).toEqual([]);
    expect(s.sflags.veteraniKind).toBeUndefined();
  }
  {
    const s = game(-70); colony(s, 'taken'); s.flags.veteraniFarmerDue = s.stats.monthsPlayed + 40;
    const p = heir(s, true);
    s.stats.monthsPlayed++; veteraniMonthly(s);
    expect(s.sflags.veteraniColonyBy).toBe(p.id);
    expect(s.flags.veteraniFarmerDue).toBeUndefined();
  }
  {
    const s = game(-70); colony(s, 'bought');
    heir(s, false);
    s.stats.monthsPlayed++; veteraniMonthly(s);
    expect(s.sflags.veteraniColony).toBeUndefined();
  }
  {
    // a command held when the man died closes out with nothing owed to his heir
    const s = game(-70); serve(s, 2);
    heir(s, true); comeHome(s);
    expect(seen(s, 30)).toEqual([]);
  }
});

it('the anger runs down over the two years promised, outside the Republic\'s eras too', () => {
  const s = game(-70); serve(s, 2); comeHome(s);
  drive(s, 'veterani_petition');
  s.rng = above(veteraniOdds(s, 'poach'));
  resolveEvent(s, 3);
  expect(s.flags.veteransAngry).toBe(ANGRY_MONTHS);
  s.era = 'civil_war';
  for (let i = 0; i < ANGRY_MONTHS; i++) { s.stats.monthsPlayed++; veteraniMonthly(s); s.pending = []; }
  expect(s.flags.veteransAngry).toBe(0);
  expect(s.flags.veteraniAngry).toBeUndefined();
  // in the Republic greatness.ts counts it down: this module leaves it alone
  const t = game(-70); serve(t, 2); comeHome(t);
  drive(t, 'veterani_petition');
  t.rng = above(veteraniOdds(t, 'poach'));
  resolveEvent(t, 3);
  t.stats.monthsPlayed++; veteraniMonthly(t);
  expect(t.flags.veteransAngry).toBe(ANGRY_MONTHS);
});

it('the petition reads the land question of its year, and never names a man or an institution before its time', () => {
  const marks: [number, string][] = [[-107, 'the head-count who owned nothing'], [-103, 'a hundred iugera in Africa'], [-95, 'Saturninus'], [-85, 'Sulla marched'], [-75, 'twenty-three legions'], [-63, 'Rullus'], [-60, 'Flavius'], [-59, 'This year Caesar carried'], [-52, 'Bibulus'], [-47, 'citizens'], [-44, 'Ides of March'], [-42, 'eighteen'], [-41, 'This year the farmers'], [-35, 'In 41 BC']];
  for (const [year, mark] of marks) {
    const s = game(year); serve(s, 2); comeHome(s);
    const e = drive(s, 'veterani_petition')!;
    const text = EVENTS.veterani_petition.text(s, e.ctx);
    expect(text).toContain(mark);
    for (const bad of ['Augustus', 'military treasury', 'Princeps']) expect(text).not.toContain(bad);
    for (const o of EVENTS.veterani_petition.options) for (const x of [o.hint?.(s, e.ctx), o.labelFn?.(s, e.ctx)]) if (x) expect(x).not.toContain('Augustus');
  }
  const s = game(-104); serve(s, 2); comeHome(s);
  const e = drive(s, 'veterani_petition')!;
  expect(EVENTS.veterani_petition.text(s, e.ctx)).not.toContain('Saturninus');
});

it('reading a scene changes nothing: the same words twice, and the game untouched', () => {
  const scenes: [GameState, PendingEvent][] = [];
  const add = (s: GameState, id: string, n = 60) => { const e = drive(s, id, n); if (!e) throw new Error(`no ${id}`); scenes.push([s, e]); };
  { const s = game(-70); foe(s); serve(s, 2); comeHome(s); add(s, 'veterani_petition'); }
  { const s = game(-70); foe(s); serve(s, 2); comeHome(s); drive(s, 'veterani_petition'); s.rng = below(veteraniOdds(s, 'poach')); resolveEvent(s, 3); add(s, 'veterani_poached'); }
  { const s = game(20); emperor(s, 'tiberius'); serve(s, 2); comeHome(s); add(s, 'veterani_marsh'); }
  { const s = game(-95); colony(s, 'law', 2, 'africa', 'Thibaris'); s.flags.veteraniPatronDue = s.stats.monthsPlayed + 1; add(s, 'veterani_patron'); }
  { const s = game(-44); colony(s, 'law', 2); s.era = 'civil_war'; s.sflags.cwSide = 'rebel'; s.sflags.cwRebel = 'x'; add(s, 'veterani_war'); }
  { const s = game(-55); colony(s, 'bought', 2); s.month = 3; s.player.candidacy = { office: 'consul', year: s.year, effort: 2, spent: 0, endorsements: [] }; add(s, 'veterani_vote'); }
  { const s = game(-55); colony(s, 'bought', 2); s.sflags.gangLead = 'Sextus Fannius the Tanner'; add(s, 'veterani_street'); }
  { const s = game(-36); colony(s, 'taken', 2, '', 'Cremona'); s.flags.veteraniFarmerDue = s.stats.monthsPlayed + 1; add(s, 'veterani_farmer'); }
  for (const [s, e] of scenes) {
    const ev = EVENTS[e.eventId];
    const before = JSON.stringify(s);
    const read = () => [ev.title(s, e.ctx), ev.text(s, e.ctx), ...ev.options.flatMap((o) => [o.label, o.labelFn?.(s, e.ctx), o.hint?.(s, e.ctx), o.blocked?.(s, e.ctx)])].join('|');
    const first = read();
    expect(read()).toBe(first);
    expect(JSON.stringify(s)).toBe(before);
    expect(ev.valid!(s, e.ctx)).toBe(true);
    expect(ev.options.some((o) => !o.blocked || !o.blocked(s, e.ctx))).toBe(true);
  }
});

it('every option states its effect with numbers, hidden options can be blocked, and no text draws dice', () => {
  const NAMES = '(pick|rand|chance|randInt|shuffle|weightedPick|gauss|roll)';
  const DICE = new RegExp(`(?:^|[^\\w.])(?:fx\\.)?${NAMES}\\(s\\b|\\.${NAMES}\\)\\(s\\b|__vite_ssr_import_\\d+__\\.${NAMES}\\(s\\b`);
  const TOUCHES = /\.(money|dignitas|popularity|influence|stress|health|clients|standing)\(/;
  const bad: string[] = [];
  for (const id of IDS) {
    const ev = EVENTS[id];
    expect(ev?.id).toBe(id);
    expect(ev.valid).toBeDefined();
    expect(ev.options.length).toBeGreaterThanOrEqual(2);
    const parts: [string, unknown][] = [['title', ev.title], ['text', ev.text]];
    const src = ev.options.map((o) => String(o.effect) + String(o.hint ?? '')).join('\n') + String(ev.text);
    for (const k of ['candidacy!', 'command!', 'trial!', 'campaign!']) if (src.includes(k) && !ev.valid) bad.push(`${id}: ${k} without valid`);
    ev.options.forEach((o, i) => {
      if (!o.hint) bad.push(`${id}[${i}]: no hint`);
      if (o.hidden && !o.blocked) bad.push(`${id}[${i}]: hidden but never blocked`);
      parts.push([`${i} hint`, o.hint], [`${i} labelFn`, o.labelFn], [`${i} blocked`, o.blocked], [`${i} hidden`, o.hidden]);
      if (!o.hint || !TOUCHES.test(String(o.effect))) return;
      let text: string | undefined;
      try { text = String(o.hint(createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 1, scenario: 'social' }), {})); } catch { text = undefined; }
      if (text !== undefined && !/\d/.test(text)) bad.push(`${id}[${i}]: hint without a number: ${text}`);
    });
    for (const [where, fn] of parts) if (typeof fn === 'function' && DICE.test(String(fn))) bad.push(`${id}: ${where} draws dice`);
  }
  expect(bad).toEqual([]);
  // each id is defined once, in this module, in the shape engine ids are counted by (tests/eventIds.test.ts)
  const dir = join(__dirname, '../src/engine');
  const where = new Map<string, string[]>();
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts'))) {
    const text = readFileSync(join(dir, f), 'utf8');
    for (const m of text.matchAll(/^\s+([a-z0-9_]+): \{\s*\n\s+(?:[a-z]+: [^\n]*\n\s+)?id: '([a-z0-9_]+)', image/gm)) if (m[1] === m[2] && IDS.includes(m[1])) where.set(m[1], [...(where.get(m[1]) ?? []), f]);
  }
  for (const id of IDS) expect(where.get(id)).toEqual(['veterani.ts']);
});

it('forty years of bot games with the hook beside the real turn never throw and always leave a choice', () => {
  let ours = 0;
  for (const [scenario, persona, seed] of [['social', 'warlord', 3], ['catiline', 'careerist', 5], ['trajan', 'warlord', 7]] as const) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario });
    for (let m = 0; m < 12 * 40 && !s.gameOver; m++) {
      veteraniMonthly(s);
      for (const e of s.pending) {
        if (!e.eventId.startsWith('veterani_')) continue;
        ours++;
        const ev = EVENTS[e.eventId];
        expect(ev.options.some((o) => !o.blocked || !o.blocked(s, e.ctx))).toBe(true);
        expect(() => [ev.title(s, e.ctx), ev.text(s, e.ctx), ...ev.options.map((o) => o.hint?.(s, e.ctx))]).not.toThrow();
      }
      botMonth(s, persona);
    }
  }
  console.log(`veterani scenes in three forty-year bot games: ${ours}`);
}, 900_000);
