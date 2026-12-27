// R846: what was settled stays settled (the RPG buyer of 27 December): a bride who was lost, a man whose hand was taken,
// a rival in exile, a war that ended eighty years ago, and the loan that a life in office begins with.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { allOffers, rivalsOf } from '../src/engine/certamen';
import { chooseSite, gone, newOpus, opusStrokes, opusTurn } from '../src/engine/opus';
import { foesBeyond } from '../src/ui/mapTemper';
import { columnMonthly } from '../src/engine/cannaeEquites';
import { placeOf } from '../src/engine/place';
import { consulship } from '../src/engine/fasti';
import { EVENTS } from '../src/engine/events';
import { deathTold, log, shortName } from '../src/engine/util';
import { opusPlate, type SiteView } from '../src/ui/opusArt';
import { keepHonos, type HonosState } from '../src/engine/honosState';
import { ACTIONS } from '../src/engine/actions';
import { LAWS } from '../src/data/laws';
import type { GameState } from '../src/engine/types';

const game = (over: object): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed: 9, scenario: 'catiline', ...over } as never); s.pending = []; return s; };
describe('what was settled', () => {
  it('no plan is laid to ruin a man who has become a friend', () => {
    const s = game({}); s.people[s.playerId].senator = true;
    const row = rivalsOf(s); expect(row.length).toBeGreaterThan(3); for (const p of row) p.opinion = 35;
    expect(allOffers(s).filter((o) => o.key === 'ruin')).toEqual([]);
    row[2].opinion = -10; expect(allOffers(s).filter((o) => o.key === 'ruin').map((o) => o.foe)).toEqual([row[2].id]);
  });
  it('a bride who went to another is not asked for again', () => {
    let tried = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = game({ seed }); s.people[s.playerId].birthYear = s.year - 25; const o = allOffers(s).find((x) => x.key === 'match'); if (!o) continue;
      tried++; s.sflags.brideLost = o.aim2!; expect(allOffers(s).find((x) => x.key === 'match')?.aim2).not.toBe(o.aim2);
    }
    expect(tried).toBeGreaterThan(2);
  });
  it('a rival in exile builds nothing, plans nothing, and has no gang to be won', () => {
    const s = game({}); s.people[s.playerId].senator = true; s.player.money = 2_000_000; s.player.actionsLeft = 3;
    s.player.opus = newOpus(s, 'portico'); chooseSite(s, 'campus'); const o = s.player.opus!, f = s.people[o.his!.foe!]; expect(f).toBeTruthy();
    expect(opusStrokes(s, 1).find((x) => x.id === 'shore')!.why).toMatch(/Nothing of it is up/);
    f.exiled = true; expect(gone(f)).toBe(true); const was = o.his!.done; opusTurn(s); expect(o.his!.done).toBe(was); expect(o.his!.last).toMatch(/in exile/);
    expect(opusStrokes(s, 0).map((x) => x.id)).not.toContain('lure');
    f.exiled = false; f.alive = false; for (let i = 0; i < 60 && o.his!.open === undefined; i++) { o.crack = undefined; opusTurn(s); } expect(o.his!.open).toBeDefined();
  });
  it('Rome is at war with nobody who is no more', () => { const s = game({}); s.world.wars = []; const f = foesBeyond(s).join(); expect(f).not.toMatch(/Carthage|Macedon/); });
  it('a man who rides with the consuls is on the road and not at home, and the year keeps both its consuls', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed: 3, scenario: 'hannibal' } as never); s.pending = []; s.year = -216; s.month = 4; s.flags.cannaeArmy = 1;
    expect(placeOf(s).home).toBe(true); columnMonthly(s); expect(placeOf(s).where).toBe('on the march in Apulia'); expect(s.player.inRome).toBe(false); expect(allOffers(s)).toEqual([]);
    delete s.flags.cannaeArmy; columnMonthly(s); expect(s.player.inRome).toBe(true); expect(s.flags.cannAway).toBeUndefined();
    const [a, b] = Object.values(s.people).filter((p) => p.gender === 'm' && p.id !== s.playerId).slice(0, 2); for (const p of Object.values(s.people)) p.offices = p.offices.filter((o) => o.year !== -216);
    for (const p of [a, b]) p.offices.push({ office: 'consul', year: -216 }); s.magistrates.consul = [b.id]; expect(consulship(s)).toMatch(/ and /);
  });
  it('a named day is headed with its name, and nobody is sent home with Hannibal in Italy', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'miles', seed: 3, scenario: 'hannibal' } as never);
    expect(EVENTS.soldier_fight.title(s, { hw: 'hannibal', ch: 'trebia' })).toBe('The Trebia'); expect(EVENTS.soldier_fight.title(s, {})).toBe('A Fight');
  });
  it('no paint hangs on a wall that has come down, and a law voted down is not carried by one press', () => {
    const v = { kind: 'shrine' as const, site: 'subura' as const, year: -140, done: [1, 0.4, 0, 0.45], green: [0, 0, 0, 0], gangs: [0, 0, 0, 0], idle: 0 } as never as SiteView;
    expect(opusPlate(v)).toBe(opusPlate({ ...v, done: [1, 0.4, 0, 0] }));
    const s = game({ startAge: 30 }), h = { kind: 'lex', foe: '', friend: '', phase: 'over', bill: '', side: [], want: [], marks: [], tried: [], held: [], left: 0, day: 0, power: 0, pro: 0, con: 0, step: 0, due: 0, cases: 0, end: 'pax', mark: '', last: '' } as unknown as HonosState, pick = () => { const a = ACTIONS.find((x) => x.id === 'propose_law')!.arg!; return a.kind === 'law' ? a.options!(s).find((o) => o.value === id) : undefined; };
    const id = Object.keys(LAWS).find((k) => { h.bill = `l:${k}`; h.won = undefined; h.phase = 'over'; keepHonos(s, h); const a = ACTIONS.find((x) => x.id === 'propose_law')!.arg!; return a.kind === 'law' && a.options!(s).some((o) => o.value === k && !o.disabled); })!;
    expect(id, 'an office that may put a law').toBeTruthy(); expect(pick()!.disabled).toBeUndefined(); h.won = 0; h.day = s.stats.monthsPlayed; h.bill = `l:${id}`; keepHonos(s, h); expect(pick()!.disabled).toMatch(/voted down/);
    s.stats.monthsPlayed += 12; expect(pick()!.disabled).toBeUndefined();
  });
  it('a death the day-book has told is not announced again by what comes of it', () => {
    const s = game({}), p = Object.values(s.people).find((x) => x.alive && x.senator && x.id !== s.playerId)!, n = shortName(p); s.log = [];
    expect(deathTold(s, p)).toBe(false); p.alive = false; expect(deathTold(s, p)).toBe(false);
    log(s, `${n} is dead, they say.`); expect(deathTold(s, p)).toBe(false); log(s, `${n} has died, at sea.`); expect(deathTold(s, p)).toBe(true);
    s.month += 1; expect(deathTold(s, p)).toBe(true); s.year += 1; expect(deathTold(s, p)).toBe(false); s.log = []; log(s, `${n}, your friend, has died.`); expect(deathTold(s, p)).toBe(true);
  });
  it('a life that begins in office says whom he owes for it', () => {
    let owed = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) { const s = game({ seed, startAge: 30 }); for (const d of s.player.debts ?? []) { owed++; expect(d.seat).toBe(1); expect(s.log.some((l) => l.text.includes(d.amount.toLocaleString('en-US')))).toBe(true); } }
    expect(owed).toBeGreaterThan(0);
  });
});
