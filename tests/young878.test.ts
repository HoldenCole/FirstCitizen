// The young ages and the orphan start, played through as a player would (R878): a boy's estate that does not sink by itself, the
// words of the house he has, friends he can go about with, and a plain reason wherever something is shut.
import { describe, expect, it } from 'vitest';
import { PUERITIA } from '../src/data/pueritia';
import { ACTIONS, actionBlocked, actionShown, performAction, upkeepPerMonth } from '../src/engine/actions';
import { isWard } from '../src/engine/childState';
import { EVENTS } from '../src/engine/events';
import { endMonth } from '../src/engine/game';
import { houseWords } from '../src/engine/house';
import { createNewGame } from '../src/engine/newgame';
import { boyOf } from '../src/engine/pueritia';
import type { GameState } from '../src/engine/types';
import { nothingToEnrolIn } from '../src/engine/education';
import { counsel, waitFor } from '../src/ui/counsel';

type Opts = Parameters<typeof createNewGame>[0];
type Took = 'friend' | 'house' | 'shop' | 'street';
const TOOKS: Took[] = ['friend', 'house', 'shop', 'street'];
const boy = (background: string, startAge = 7, more: Partial<Opts> = {}): GameState => { const s = createNewGame({ praenomen: 'Gaius', nomen: 'Marius', background, scenario: 'gracchi', seed: 11, startAge, ...more } as Opts); s.pending = []; return s; };
const orphan = (took: Took, seed = 11, startAge = 7): GameState => boy('plebs', startAge, { seed, origin: { alone: 'fever', took } } as Partial<Opts>);
const act = (id: string) => ACTIONS.find((a) => a.id === id)!;

describe('a boy with a shop and no land', () => {
  it('is not run into debt by his bread and rent', () => {
    const s = boy('plebs');
    expect(s.player.properties).toHaveLength(0);
    expect(upkeepPerMonth(s)).toBe(0);
    const had = s.player.money;
    for (let i = 0; i < 24 && !s.gameOver; i++) { s.pending = []; endMonth(s); }
    expect(s.player.money).toBeGreaterThanOrEqual(had - 150); // his sisters' Letters, and nothing else
    expect(EVENTS.intro_child.text(s, {})).toMatch(/what the shop makes pays for bread and rent/);
  });
  it('and a grown man, and a boy with land, still pay for their house', () => {
    expect(upkeepPerMonth(boy('plebs', 16))).toBeGreaterThan(0);
    expect(upkeepPerMonth(boy('patrician'))).toBeGreaterThan(0);
  });
});

describe('the words of an orphan\'s home', () => {
  it.each(TOOKS)('with %s name no bed, stair, nurse or guardian that he has not got', (took) => {
    const s = orphan(took), t = boyOf(s), bad = /\bfour flights\b|\byour nurse\b|\byour bed\b|\bon your bed\b|\byour own door\b|\byour house and\b|\b[Yy]our mother\b/;
    expect(isWard(s)).toBe(true);
    for (const d of PUERITIA) {
      if (d.home === 'hall' || d.xn || !EVENTS[`pue_${d.id}`].valid!(s, {})) continue;
      const sc = d.beat(t);
      for (const x of [sc.text, ...sc.opts.flatMap((o) => [o.say, o.then, o.bad ?? ''])]) {
        const said = houseWords(s, x);
        expect(said, `${took} ${d.id}`).not.toMatch(bad);
        if (took !== 'friend') expect(said, `${took} ${d.id}`).not.toMatch(/\b[Yy]our guardian\b/);
        expect(houseWords(s, said), `${took} ${d.id}: said twice over`).toBe(said);
      }
    }
  });
});

describe('friends', () => {
  it('whom a boy has already are there to go about with, when he can keep no more', () => {
    for (const [age, seen] of [[8, 'small'], [13, 'big']] as const) {
      const s = boy('patrician', age), a = act('child_play');
      const mates = Object.values(s.people).filter((p) => p.alive && p.id !== s.playerId && p.gender === 'm' && s.year - p.birthYear < 18).slice(0, 5);
      expect(mates.length, seen).toBeGreaterThan(0);
      while (mates.length < 5) { const c = structuredClone(mates[0]); c.id = `mate${mates.length}`; s.people[c.id] = c; mates.push(c); }
      s.player.friends = mates.map((p) => p.id);
      const open = a.arg!.options(s).filter((o) => !o.disabled);
      expect(open.map((o) => o.value).sort()).toEqual([...s.player.friends].sort());
      const said = new Set<string>();
      for (let i = 0; i < 5; i++) { s.player.actionsLeft = 3; const r = performAction(s, 'child_play', mates[0].id); expect(r).not.toMatch(/\{n\}|undefined/); said.add(r.split(/[−+]\d/)[0]); }
      expect(said.size).toBe(5);
    }
  });
});

describe('what is shut says why', () => {
  it('being seen, when everybody has seen him and he is not yet ten', () => {
    const s = orphan('house'); s.flags.solSeen = 100; s.flags.solAsked = 1;
    expect(actionShown(s, act('solus_shine'))).toBe(true);
    expect(actionBlocked(s, act('solus_shine'))).toMatch(/when you are ten/);
  });
  it('a course, when he is too young for the next', () => {
    const s = boy('novus'); s.people[s.playerId].stats.learning = 2;
    expect(nothingToEnrolIn(s)).toBeNull();
    s.player.diplomas = ['letters'];
    expect(nothingToEnrolIn(s)).toMatch(/^The next is .+ From the age of 11/);
    expect(actionBlocked(s, act('enrol_course'))).toBe(nothingToEnrolIn(s));
  });
  it('and the page sends a boy who cannot read to school first', () => {
    expect(((s) => counsel(s, ACTIONS.filter((a) => actionShown(s, a) && !actionBlocked(s, a))))(orphan('house')).some((x) => x.a.id === 'enrol_course' && /Letters first/.test(x.why))).toBe(true);
    expect(waitFor(orphan('house'), act('enrol_course'))).toBe(0); // not held back in a first life
    expect(waitFor(orphan('street'), act('solus_work'))).toBe(0);
    expect(waitFor(boy('plebs', 16), act('enrol_course'))).toBe(2);
  });
});

describe('who pays', () => {
  it('does not pay again for what he has learned', () => {
    const s = orphan('house'), p = Object.values(s.people).find((x) => x.alive && x.senator && x.id !== s.playerId)!; s.player.diplomas = ['letters'];
    const hint = EVENTS.sol_quis.options[0].hint!(s, { pid: p.id, k: 'learning' });
    expect(hint).toMatch(/pays for Grammar and Rhetoric/); expect(hint).not.toMatch(/Letters/);
  });
});

describe('a boy', () => {
  it('is met by a Christian as a boy, with nobody brought before him', () => {
    const s = orphan('street');
    expect(EVENTS.meet_christian.text(s, { kind: 'boy' })).toMatch(/bread is given out/);
    expect(EVENTS.meet_christian.options.some((o) => /magistrates/.test(o.label) && o.hidden?.(s, { kind: 'boy' }))).toBe(true);
  });
  it('has a scene to every season up to his toga, in the last years as well', () => {
    expect(PUERITIA.filter((d) => d.th === 'day' && d.ages[0] === 13).length).toBeGreaterThanOrEqual(8);
  });
});
