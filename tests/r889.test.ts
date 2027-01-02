import { describe, expect, it } from 'vitest';
import { DAYS, MANNERS, TUTORS, WINGS, type Kind } from '../src/data/alumnus';
import * as A from '../src/engine/alumnus';
import { alOf, housed, SLOTS } from '../src/engine/alumnusState';
import { guardianOf, isWard } from '../src/engine/childState';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { payerOf, schoolPaid } from '../src/engine/solusState';
import { endMonth } from '../src/engine/turn';
import type { GameState } from '../src/engine/types';
import { fullName, player } from '../src/engine/util';

// The people who bring him up (R889): days played in three moments, what each man likes found out by trying, a wing, a house and its name
const boy = (seed: number, o = {}): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Gavius', background: 'plebs', scenario: 'hannibal', seed, startAge: 7, ...o } as never) as GameState; s.pending = []; A.sync(s); return s; };
const orphan = (seed: number, took = 'street'): GameState => boy(seed, { origin: { alone: 'fire', took } });
const answer = (s: GameState, want: (id: string) => number = () => 0) => { for (let k = 0; s.pending.length && k < 60; k++) { const pe = s.pending[0], d = EVENTS[pe.eventId]; if (d && (!d.valid || d.valid(s, pe.ctx))) { const open = d.options.map((o, i) => [o, i] as const).filter(([o]) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx)).map(([, i]) => i); resolveEvent(s, open[want(pe.eventId)] ?? open[0] ?? 0); } if (s.pending[0] === pe) s.pending.shift(); } };
const best = (s: GameState) => { const p = alOf(s)!.day!, b = A.bondOf(s, p.slot)!, t = A.tasteOf(s, b), w = A.momentOf(p).ways; const n = w.findIndex((x) => t.likes.includes(x.m)); return n >= 0 ? n : 0; };
const spend = (s: GameState, k: 'g' | 't' | 'w' | 'p0' | 'p1') => { if (!A.goWith(s, k)) return false; for (let i = 0; i < 3; i++) A.be(s, best(s)); expect(alOf(s)!.day!.over).toBe(1); A.closeDay(s); return true; };

describe('the days', () => {
  it('are written whole: three moments each, two or three ways, and enough of them for every kind of man', () => {
    expect(new Set(DAYS.map((d) => d.id)).size).toBe(DAYS.length);
    for (const d of DAYS) for (const m of d.moments) { expect(m.ways.length, d.id).toBe(3); expect(new Set(m.ways.map((w) => w.m)).size, d.id).toBe(3); expect(m.ways.filter((w) => w.bold).length, d.id).toBeLessThan(2); expect(m.text.split(' ').length, d.id).toBeLessThan(40); for (const w of m.ways) expect(w.good.split(' ').length, `${d.id}: ${w.say}`).toBeLessThan(40); }
    for (const k of ['guardian', 'house', 'peer', ...Object.keys(TUTORS), ...Object.keys(WINGS)] as Kind[]) expect(DAYS.filter((d) => d.who.includes(k)).length, k).toBeGreaterThan(1);
    for (const m of MANNERS) expect(DAYS.filter((d) => d.moments.some((x) => x.ways.some((w) => w.m === m))).length).toBeGreaterThan(15);
  });
  it('cost two points, come every fourth month with each, and bring him nearer', () => {
    const s = boy(3); expect(A.bondOf(s, 'g')?.id).toBe(guardianOf(s)!.id); s.player.actionsLeft = 6;
    const was = A.bondOf(s, 'g')!.b; expect(spend(s, 'g')).toBe(true); expect(s.player.actionsLeft).toBe(5); expect(A.bondOf(s, 'g')!.b).not.toBe(was); expect(A.dayShut(s, 'g')).toMatch(/The next is in/); expect(A.goWith(s, 'g')).toBeUndefined();
  });
  it('a guess is a guess until it has been tried, and then the odds are true', () => {
    const s = boy(5), b = A.bondOf(s, 'g')!, t = A.tasteOf(s, b); expect(new Set([...t.likes, t.not]).size).toBe(3);
    s.player.actionsLeft = 6; A.goWith(s, 'g'); const w = A.momentOf(alOf(s)!.day!).ways[0], before = A.seemOdds(s, b, w); expect(before.sure).toBe(false); A.be(s, 0); const after = A.seemOdds(s, b, w); expect(after.sure).toBe(true);
    if (t.likes.includes(w.m)) expect(after.p).toBeGreaterThan(before.p); else if (t.not === w.m) expect(after.p).toBeLessThan(before.p); else expect(after.p).toBeCloseTo(before.p);
  });
});
describe('a boyhood of them', () => {
  it('brings friends for life, a teacher and a man to follow, and they come to see him a man', () => {
    let friends = 0, wings = 0, tutors = 0, toga = 0, high = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const s = boy(seed * 31); const seen: string[] = [];
      for (let m = 0; m < 125 && !s.gameOver; m++) {
        answer(s, (id) => { seen.push(id); return 0; }); if (!isWard(s) && alOf(s)?.end) break;
        if (A.among(s)) { const a = alOf(s); if (a) { if (A.roomFor(s) && !A.meetShut(s)) A.meetBoy(s); const t = A.asksOf(s).find((x) => x.id === 'tutor'); if (t && !A.askShut(s, t)) A.askHim(s, 'tutor'); if (a.pick) A.takeTutor(s, 'greek'); for (const k of SLOTS) if (a.b[k] && !A.dayShut(s, k)) spend(s, k); } }
        endMonth(s, 'abstain'); expect(() => JSON.stringify(s)).not.toThrow();
      }
      friends += (s.player.friends ?? []).length; if (seen.includes('al_ala')) wings++; if (alOf(s)?.b.t) tutors++; if (seen.includes('al_toga')) toga++; high += SLOTS.filter((k) => (alOf(s)?.b[k]?.b ?? 0) >= 90).length;
    }
    expect(friends).toBeGreaterThan(3); expect(wings).toBeGreaterThan(3); expect(tutors).toBeGreaterThan(3); expect(toga).toBeGreaterThan(3); expect(high).toBeGreaterThan(2);
  }, 90_000);
});
describe('a boy with nobody', () => {
  it('has no guardian to ask, and sweeps for his lessons', () => {
    const s = orphan(11); expect(A.bondOf(s, 'g')).toBeUndefined(); expect(A.canHire(s)?.work).toBe(true); A.hire(s, 'work'); A.takeTutor(s, 'veteran'); expect(A.bondOf(s, 't')?.k).toBe('veteran'); expect(A.dayCost(s, 't')).toBe(1.5);
  });
  it('is taken into a great house when he is known for something, lives there, and can take its name', () => {
    let took = 0, named = 0;
    for (let seed = 1; seed <= 30 && took < 4; seed++) { // it is in one life of three (R909)
      const s = orphan(seed * 17, seed % 2 ? 'street' : 'house'); player(s).birthYear = s.year - 9; s.flags.solSeen = 60; if (!A.houseMay(s)) continue; const seen: string[] = [];
      for (let m = 0; m < 30 && !housed(s) && !s.gameOver; m++) { answer(s, (id) => { seen.push(id); return 0; }); endMonth(s, 'abstain'); }
      if (!housed(s)) continue; took++; expect(seen).toContain('al_domus'); A.sync(s);
      const h = guardianOf(s)!; expect(A.bondOf(s, 'g')).toMatchObject({ id: h.id, k: 'house' }); expect(payerOf(s)?.id).toBe(h.id); for (const c of ['letters', 'grammar', 'rhetoric']) expect(schoolPaid(s, c)).toBe(true); expect(A.houseNear(s)).toBeUndefined();
      alOf(s)!.b.g!.b = 95; delete s.sflags.ward; s.pending = [{ eventId: 'al_toga', ctx: {} }]; answer(s);
      const pc = player(s); expect(pc.nomen).toBe(s.families[h.familyId].nomen); expect(pc.cognomen).toMatch(/Gavianus$/); expect(pc.adoptedBy).toBe(h.id); expect(s.families[s.playerFamilyId].nomen).toBe(pc.nomen); expect(fullName(pc)).toContain('Gavianus'); named++;
      h.alive = false; h.deathYear = s.year; s.pending = []; s.player.money = 0; for (let m = 0; m < 4 && !alOf(s)!.mourned; m++) { A.alumnusMonthly(s); } expect(s.pending.map((e) => e.eventId)).toContain('al_legatum'); s.pending = [{ eventId: 'al_legatum', ctx: {} }]; answer(s); expect(s.player.money).toBeGreaterThanOrEqual(4000);
    }
    expect(took).toBeGreaterThan(2); expect(named).toBe(took);
  }, 60_000);
  it('if the master dies, the next one keeps him', () => {
    const s = orphan(51); const h = Object.values(s.people).find((p) => p.alive && p.senator && !p.hist && s.families[p.familyId]?.headId !== p.id && p.familyId !== s.playerFamilyId && s.people[s.families[p.familyId]!.headId!]?.alive)!;
    s.pending = [{ eventId: 'al_domus', ctx: { pid: h.id } }]; answer(s); expect(housed(s)).toBe(true); h.alive = false; A.sync(s); expect(housed(s)).toBe(true); expect(guardianOf(s)!.id).toBe(s.families[h.familyId].headId);
  });
  it('the cup decides whether the master trusts him, and the son who took it can put it right', () => {
    const inHouse = (): GameState => {
      const s = orphan(51), h = Object.values(s.people).find((p) => p.alive && p.senator && !p.hist && p.familyId !== s.playerFamilyId)!; s.people.boy1 = { ...structuredClone(player(s)), id: 'boy1', praenomen: 'Lucius', nomen: h.nomen, cognomen: h.cognomen, familyId: h.familyId, fatherId: h.id, childrenIds: [] }; h.childrenIds = ['boy1'];
      s.pending = [{ eventId: 'al_domus', ctx: { pid: h.id } }]; answer(s); expect(alOf(s)!.b.p0).toMatchObject({ n: 'Lucius', b: 5 }); s.pending = [{ eventId: 'al_culpa', ctx: {} }]; return s;
    };
    let s = inHouse(); const was = alOf(s)!.b.g!.b; answer(s, () => 2); expect(alOf(s)!.b.g!.b).toBe(was - 10); expect(alOf(s)!.b.p0!.b).toBe(35); expect(A.doubted(s)?.n).toBe('Lucius'); expect(A.askShut(s, A.asksOf(s)[0])).toContain('Win Lucius over');
    alOf(s)!.b.g!.b = 95; alOf(s)!.b.g!.step = 3; s.sflags.ward = ''; expect(optionLabel(s, EVENTS.al_toga.options[0], {})).not.toContain('Take the name'); expect(EVENTS.al_toga.text(s, {})).toContain('not forgotten the cup'); s.sflags.ward = s.playerId; alOf(s)!.b.g!.b = 20;
    alOf(s)!.doubt!.at -= 6; alOf(s)!.last = undefined; delete s.flags.solAt; s.pending = []; A.alumnusMonthly(s); expect(s.pending[0]?.eventId).toBe('al_verum'); answer(s); expect(A.doubted(s)).toBeUndefined(); expect(alOf(s)!.b.g!.b).toBe(45); expect(A.askShut(s, A.asksOf(s)[0]) ?? '').not.toContain('cup');
    const ends = new Set<string>(); for (let i = 0; i < 40 && ends.size < 2; i++) { s = inHouse(); s.rng = (s.rng + i * 7919) >>> 0; answer(s); ends.add(A.doubted(s) ? 'thief' : 'believed'); } expect(ends.size).toBe(2);
  });
  it('the cup goes missing in about one life in three, not in every one', () => {
    const s = orphan(51); let n = 0; for (let i = 1; i <= 300; i++) { s.seed = i * 7919; if (A.jealous(s)) n++; } expect(n).toBeGreaterThan(70); expect(n).toBeLessThan(130);
  });
});
