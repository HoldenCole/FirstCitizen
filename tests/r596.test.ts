import { describe, it, expect } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { NAMES, PROV_STORIES, type Prov } from '../src/data/anniProvinciae';
import { mayLive, provinceScene } from '../src/engine/annusProvinciae';
import { placeFor } from '../src/ui/places';
import type { GameState } from '../src/engine/types';

const game = (seed = 5): GameState => { const s = createNewGame({ seed, scenario: 'gracchi', background: 'nobilis', praenomen: 'Marcus', nomen: 'Vibius' } as never); s.pending = []; s.year = -120; s.people[s.playerId].birthYear = -162; s.player.money = 20_000; return s; };
const governs = (s: GameState, province: string) => { s.player.command = { province, legions: 1, loyalty: 60, untilYear: -120, extorted: 0 }; };
/** lives the months there; the titles, in order */
function months(s: GameState, n: number, pick = 0): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    s.stats.monthsPlayed++; s.pending = []; s.month = Math.min(11, i);
    const e = provinceScene(s);
    if (!e) continue;
    s.pending.push(e); out.push(`${e.ctx.k}/${EVENTS.annus_prov.title(s, e.ctx)}`); resolveEvent(s, pick);
  }
  return out;
}
describe('R596: a year in a province is one story', () => {
  it('comes in four scenes inside a year, all of one story', () => {
    const s = game(); governs(s, 'asia');
    const t = months(s, 11);
    expect(t.length).toBe(4); expect(new Set(t.map((x) => x.split('/')[0])).size).toBe(1); expect(new Set(t).size).toBe(4);
  });
  it('is not told again in the next province', () => {
    const s = game(); governs(s, 'asia'); const a = months(s, 12);
    s.player.command = undefined; months(s, 3); governs(s, 'africa');
    const b = months(s, 12); expect(b.length).toBe(4); expect(b[0].split('/')[0]).not.toBe(a[0].split('/')[0]);
  });
  it('is dropped when he goes home, and is not for a war or for Italy', () => {
    const s = game(); governs(s, 'asia'); months(s, 4); expect(s.sflags.provStory).toBeTruthy();
    s.player.command = undefined; expect(provinceScene(s)).toBeUndefined(); expect(s.sflags.provStory).toBeUndefined();
    governs(s, 'italia'); expect(mayLive(s)).toEqual([]);
    governs(s, 'asia'); s.player.command!.war = 'w'; expect(months(s, 8)).toEqual([]);
  });
  it('gives the chest to a quaestor, and the interpreter only where one is needed', () => {
    const s = game(), gov = Object.values(s.people).find((p) => p.senator && p.alive && !p.hist && p.id !== s.playerId)!;
    s.player.staffPost = { governorId: gov.id, province: 'sicilia', role: 'quaestor', untilYear: -118 };
    expect(mayLive(s).map((x) => x.id)).toContain('arca');
    s.player.staffPost.role = 'legate'; expect(mayLive(s).map((x) => x.id)).not.toContain('arca');
    s.player.staffPost = undefined; governs(s, 'asia'); expect(mayLive(s).map((x) => x.id)).not.toContain('interpres');
    governs(s, 'hispania_citerior'); expect(mayLive(s).map((x) => x.id)).toContain('interpres');
  });
  it('remembers what he did, and every line is whole', () => {
    const say = (x: Prov, st: number, n: number) => PROV_STORIES[st].scenes[n].beat(x);
    PROV_STORIES.forEach((st, i) => st.scenes.forEach((sc, n) => {
      const before = n ? st.scenes[n - 1].beat({ man: 'M', woman: 'W', boy: 'B', old: 'O', tongue: 'T', prov: 'P', chief: 'C', name: 'N', did: () => '' }).opts.map((o) => o.k!) : [''];
      for (const k of before) {
        const [man, woman, boy, old, tongue] = NAMES.celtic, b = say({ man, woman, boy, old, tongue, prov: 'Britannia', chief: 'C. Varius', name: 'Marcus', did: () => k }, i, n);
        expect(b.opts.length).toBe(3); expect(new Set(b.opts.map((o) => o.k)).size).toBe(3);
        for (const w of [b.text, ...b.opts.flatMap((o) => [o.say, o.then, o.bad ?? ''])]) expect(w, sc.title).not.toMatch(/undefined|\$\{|—|–/);
      }
      const s = game(); governs(s, 'asia'); expect(placeFor(s, { id: 'annus_prov', title: sc.title, text: '' }), sc.title).toBeTruthy();
    }));
  });
});
