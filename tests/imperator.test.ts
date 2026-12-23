import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { player, shortName } from '../src/engine/util';
import {
  imperatorMonthly, reignKey, seenKey, seenInReign, casesHeard, jokePool, brigadeClubOdds,
  GAP, REIGN_MAX, VILLAGE, BRIGADE, BATH, BATH_COST, FOUNDLING, ROAD, JOKE,
} from '../src/engine/imperator';
import type { GameState, PendingEvent } from '../src/engine/types';

const IDS = ['imper_village', 'imper_brigade', 'imper_bath', 'imper_foundling', 'imper_road', 'imper_joke'];
const LETTER_IDS = ['imper_brigade', 'imper_bath', 'imper_foundling'];

/** The player on the throne, in the year given. */
function caesar(year = 120, seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Ulpius', background: 'patrician', seed, scenario: 'trajan' });
  s.year = year; s.era = 'principate'; s.princepsId = s.playerId; s.player.money = 500_000; s.pending = [];
  delete s.sflags.ward;
  return s;
}
/** Months pass until a case of the kind wanted comes (the reign's cap and its memory of cases lifted for the search);
 *  other cases go unanswered. */
function until(s: GameState, id: string, n = 4000): PendingEvent | undefined {
  for (let i = 0; i < n; i++) {
    s.stats.monthsPlayed++;
    s.flags[reignKey(s)] = 0;
    delete s.sflags[seenKey(s)];
    imperatorMonthly(s);
    const e = s.pending.find((x) => x.eventId === id);
    if (e) { s.pending = [e]; return e; }
    s.pending = [];
  }
  return undefined;
}

it('only the man on the throne is brought the emperor\'s cases', () => {
  const s = caesar();
  s.princepsId = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.familyId !== s.playerFamilyId)!.id;
  for (let i = 0; i < 800; i++) { s.stats.monthsPlayed++; imperatorMonthly(s); }
  expect(s.pending).toEqual([]);
  expect(until(caesar(), 'imper_road')).toBeTruthy();
});

it('ten cases a reign at most, eight months apart at least, never the same kind twice running', () => {
  const s = caesar();
  const seen: { id: string; at: number }[] = [];
  for (let i = 0; i < 1500; i++) {
    s.stats.monthsPlayed++;
    imperatorMonthly(s);
    if (s.pending.length) { seen.push({ id: s.pending[0].eventId, at: s.stats.monthsPlayed }); s.pending = []; }
  }
  expect(seen.length).toBe(REIGN_MAX);
  expect(casesHeard(s)).toBe(REIGN_MAX);
  const group = (id: string) => (LETTER_IDS.includes(id) ? 'letter' : id);
  for (let i = 1; i < seen.length; i++) {
    expect(seen[i].at - seen[i - 1].at).toBeGreaterThanOrEqual(GAP);
    expect(group(seen[i].id)).not.toBe(group(seen[i - 1].id));
  }
  // two letters in a row never ask the same question
  const letters = seen.filter((x) => LETTER_IDS.includes(x.id)).map((x) => x.id);
  for (let i = 1; i < letters.length; i++) expect(letters[i]).not.toBe(letters[i - 1]);
  // the count is the reigning man's own: an heir who takes the throne starts afresh
  const heir = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId)!;
  s.playerId = heir.id; s.princepsId = heir.id;
  expect(casesHeard(s)).toBe(0);
});

it('no case comes twice in one reign: one woman on the road, each letter, village and joke once; an heir hears them afresh', () => {
  const s = caesar(120);
  const seen: PendingEvent[] = [];
  for (let i = 0; i < 6000; i++) {
    s.stats.monthsPlayed++;
    s.flags[reignKey(s)] = 0; // the count lifted, the memory kept
    imperatorMonthly(s);
    if (s.pending.length) { seen.push(s.pending[0]); s.pending = []; }
  }
  const ids = seen.map((e) => e.eventId);
  expect(ids.filter((x) => x === 'imper_road').length).toBe(1);
  for (const id of LETTER_IDS) expect(ids.filter((x) => x === id).length, id).toBe(1);
  const villages = seen.filter((e) => e.eventId === 'imper_village').map((e) => Number(e.ctx.place));
  expect(new Set(villages).size).toBe(villages.length);
  const jokes = seen.filter((e) => e.eventId === 'imper_joke').map((e) => Number(e.ctx.v));
  expect(jokes.length).toBeGreaterThan(0);
  expect(new Set(jokes).size).toBe(jokes.length);
  expect(seenInReign(s, 'road')).toBe(true);
  // a new emperor: the woman on the road may stop him too
  const heir = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.familyId === s.playerFamilyId) ?? Object.values(s.people).find((p) => p.alive && p.id !== s.playerId)!;
  s.playerId = heir.id; s.princepsId = heir.id;
  expect(seenInReign(s, 'road')).toBe(false);
  let road = false;
  for (let i = 0; i < 4000 && !road; i++) { s.stats.monthsPlayed++; imperatorMonthly(s); road = s.pending.some((e) => e.eventId === 'imper_road'); s.pending = []; }
  expect(road).toBe(true);
  // in 238 Skaptopara petitions once; the next village is another
  const t = caesar(238);
  const places: number[] = [];
  for (let i = 0; i < 6000; i++) {
    t.stats.monthsPlayed++; t.flags[reignKey(t)] = 0;
    imperatorMonthly(t);
    for (const e of t.pending) if (e.eventId === 'imper_village') places.push(Number(e.ctx.place));
    t.pending = [];
  }
  expect(places.filter((x) => x === -1).length).toBe(1);
  expect(places[0]).toBe(-1);
  expect(places.some((x) => x >= 0 && EVENTS.imper_village.text(t, { place: x, plaint: 0 }).includes('Thrace'))).toBe(false);
});

it('Skaptopara, AD 238: the usual rescript changes nothing; an edict wins the crowd and costs the camps', () => {
  const s = caesar(238);
  const e = until(s, 'imper_village')!;
  expect(EVENTS.imper_village.title(s, e.ctx)).toBe('The Petition of Skaptopara');
  expect(EVENTS.imper_village.text(s, e.ctx)).toContain('Aurelius Pyrrus');
  const before = [s.flags.legionLoyalty ?? 60, s.player.popularity, s.world.alliesDiscontent, s.player.money, s.player.stress];
  expect(resolveEvent(s, 0)).toContain('carve');
  expect([s.flags.legionLoyalty ?? 60, s.player.popularity, s.world.alliesDiscontent, s.player.money, s.player.stress]).toEqual(before);
  s.pending = [e]; s.player.popularity = 50; s.world.alliesDiscontent = 50; s.flags.legionLoyalty = 60;
  resolveEvent(s, 1);
  expect(s.flags.legionLoyalty).toBe(60 + VILLAGE.edictLegions);
  expect(s.player.popularity).toBe(50 + VILLAGE.edictPopularity);
  expect(s.world.alliesDiscontent).toBe(50 + VILLAGE.edictAllies);
  s.pending = [e]; s.world.alliesDiscontent = 50;
  resolveEvent(s, 2);
  expect(s.world.alliesDiscontent).toBe(50 + VILLAGE.shelveAllies);
  // in any other year the village has no name; before AD 14 no village writes at all
  const t = caesar(150);
  const f = until(t, 'imper_village')!;
  expect(EVENTS.imper_village.text(t, f.ctx)).not.toContain('Skaptopara');
  expect(EVENTS.imper_village.text(t, f.ctx)).toMatch(/^A petition has come up to you from a village/);
  expect(until(caesar(5), 'imper_village', 1500)).toBeUndefined();
});

it('Pliny writes from Bithynia in 110; under Trajan the governor of Bithynia; at other times a nameless governor', () => {
  const s = caesar(110);
  expect(Object.values(s.people).find((p) => p.hist === 'pliny')?.alive).toBe(true);
  const e = until(s, 'imper_brigade')!;
  expect(EVENTS.imper_brigade.text(s, e.ctx)).toMatch(/^Pliny, your legate in Bithynia, writes: .*Nicomedia/);
  const t = caesar(100);
  expect(EVENTS.imper_bath.text(t, until(t, 'imper_bath')!.ctx)).toMatch(/^The governor of Bithynia writes: the people of Prusa/);
  const u = caesar(300);
  const txt = EVENTS.imper_brigade.text(u, until(u, 'imper_brigade')!.ctx);
  expect(txt).toMatch(/^A governor writes/);
  expect(txt).not.toContain('Nicomedia');
});

it('the fire brigade: permitting it pleases the city, and turns political about as often as the hint says', () => {
  const s = caesar(150);
  const e = until(s, 'imper_brigade')!;
  s.world.stability = 50; s.world.alliesDiscontent = 40;
  expect(EVENTS.imper_brigade.options[1].hint!(s, e.ctx)).toContain(`${Math.round(brigadeClubOdds(s) * 100)}%`);
  resolveEvent(s, 1);
  expect(s.world.alliesDiscontent).toBe(40 + BRIGADE.permitAllies);
  expect([50, 50 + BRIGADE.clubStability]).toContain(s.world.stability);
  let clubs = 0; const N = 400;
  for (let i = 0; i < N; i++) { s.pending = [e]; s.world.stability = 50; resolveEvent(s, 1); if (s.world.stability < 50) clubs++; }
  expect(Math.abs(clubs / N - brigadeClubOdds(s))).toBeLessThan(0.08);
  s.pending = [e]; s.world.alliesDiscontent = 40;
  resolveEvent(s, 0); // Trajan's answer
  expect(s.world.alliesDiscontent).toBe(40 + BRIGADE.refuseAllies);
});

it('the bath: build it from your own purse only if you have the money', () => {
  const s = caesar(150);
  const e = until(s, 'imper_bath')!;
  s.player.money = BATH_COST - 1;
  expect(EVENTS.imper_bath.options[1].blocked!(s, e.ctx)).toBeTruthy();
  expect(resolveEvent(s, 1)).toContain('You need');
  s.player.money = BATH_COST + 1000; s.world.alliesDiscontent = 40;
  const d = player(s).dignitas;
  resolveEvent(s, 1);
  expect(s.player.money).toBe(1000);
  expect(s.world.alliesDiscontent).toBe(40 + BATH.payAllies);
  expect(player(s).dignitas).toBe(d + BATH.payDignitas);
});

it('the foundling: freedom without repayment, as Trajan ruled, costs you with the old houses', () => {
  const s = caesar(150);
  const e = until(s, 'imper_foundling')!;
  s.player.standing.optimates = 10;
  const d = player(s).dignitas;
  resolveEvent(s, 0);
  expect(player(s).dignitas).toBe(d + FOUNDLING.freeDignitas);
  expect(s.player.standing.optimates).toBe(10 + FOUNDLING.freeStanding);
  s.pending = [e];
  resolveEvent(s, 2);
  expect(s.player.standing.optimates).toBe(10 + FOUNDLING.freeStanding + FOUNDLING.keepStanding);
});

it('"Then stop being emperor!": hearing her costs you an afternoon and wins the road; riding on loses it', () => {
  const s = caesar(130);
  const e = until(s, 'imper_road')!;
  expect(EVENTS.imper_road.text(s, e.ctx)).toContain('Then stop being emperor!');
  s.player.popularity = 50; s.player.stress = 10;
  const d = player(s).dignitas;
  resolveEvent(s, 0);
  expect(s.player.popularity).toBe(50 + ROAD.stopPopularity);
  expect(player(s).dignitas).toBe(d + ROAD.stopDignitas);
  expect(s.player.stress).toBeGreaterThan(10);
  expect(s.player.stress).toBeLessThanOrEqual(10 + ROAD.stopStress);
  s.pending = [e]; s.player.popularity = 50;
  resolveEvent(s, 1);
  expect(s.player.popularity).toBe(50 + ROAD.rideOnPopularity);
});

it('a senator\'s joke: free tongues win the Senate and the man; a trial kills him; an island removes him', () => {
  const s = caesar(120);
  expect(jokePool(s).length).toBeGreaterThan(0);
  const e = until(s, 'imper_joke')!;
  const p = s.people[String(e.ctx.pid)];
  expect(p.senator && p.alive && p.familyId !== s.playerFamilyId).toBe(true);
  s.flags.senateFavour = 40; p.opinion = 0;
  resolveEvent(s, 0);
  expect(s.flags.senateFavour).toBe(40 + JOKE.pardonSenate);
  expect(p.opinion).toBe(JOKE.pardonOpinion);
  s.pending = [e]; s.flags.senateFavour = 40;
  const rel = s.families[p.familyId].relation;
  resolveEvent(s, 1);
  expect(p.alive).toBe(false);
  expect(s.flags.senateFavour).toBe(40 + JOKE.trySenate);
  expect(s.families[p.familyId].relation).toBe(Math.max(-100, rel + JOKE.tryHouse));
  expect(s.log.some((l) => l.kind === 'politics' && l.text.includes(shortName(p)) && l.text.includes('strangled'))).toBe(true);
  // the dead man's case is dropped from the queue
  s.pending = [e];
  expect(resolveEvent(s, 0)).toBe('');
  const f = until(s, 'imper_joke')!;
  const q = s.people[String(f.ctx.pid)];
  s.flags.senateFavour = 40;
  resolveEvent(s, 2);
  expect(q.exiled).toBe(true);
  expect(s.flags.senateFavour).toBe(40 + JOKE.exileSenate);
  // once you pay informers, they say so; after the Severans the Senate no longer tries such charges
  s.flags.delatores = 1;
  const g = until(s, 'imper_joke')!;
  expect(EVENTS.imper_joke.text(s, g.ctx)).toContain('every joke in Rome');
  expect(until(caesar(260), 'imper_joke', 1500)).toBeUndefined();
});

it('every choice states its numbers, every case leaves a choice open, and reading a case rolls no dice', () => {
  const s = caesar();
  const DICE = /(?:^|[^\w.])(?:fx\.)?(pick|rand|chance|randInt|shuffle|weightedPick|gauss|roll)\(s\b/;
  const TOUCHES = /\.(money|dignitas|popularity|influence|stress|health|clients|standing)\(/;
  s.player.money = 0;
  for (const id of IDS) {
    const ev = EVENTS[id];
    expect(ev, id).toBeTruthy();
    expect(DICE.test(String(ev.text)) || DICE.test(String(ev.title)), id).toBe(false);
    expect(ev.options.some((o) => !o.blocked?.(s, {})), id).toBe(true);
    for (const o of ev.options) {
      expect(o.hint, `${id}: ${o.label}`).toBeTruthy();
      if (TOUCHES.test(String(o.effect))) expect(String(o.hint!(s, {})), `${id}: ${o.label}`).toMatch(/\d/);
      for (const fn of [o.hint, o.blocked, o.hidden, o.labelFn]) if (fn) expect(DICE.test(String(fn)), `${id}: ${o.label}`).toBe(false);
    }
  }
});
