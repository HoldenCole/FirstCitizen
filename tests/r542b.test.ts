// Round 542, part b: scenes and lines that know who the hero is and where he stands. A stranger to Rome has no father the
// Forum remembers; a scene read twice in a life is told in other words; a pupil's master does not meet him as a stranger;
// the annals keep one tense.
import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { build, type Recipe } from './fixtures/eventStates';
import '../src/engine/game';
import '../src/engine/turn';
import { RETOLD } from '../src/data/retold';
import { choiceVoice, pastVoice } from '../src/engine/annalVoice';
import { castOf } from '../src/engine/cast';
import { nextOf, wonCase } from '../src/engine/casusState';
import { findAdvocate, kinOfFoe } from '../src/engine/courts';
import { cleanPending, EVENTS } from '../src/engine/events';
import { elderOf, guestOnce } from '../src/engine/exteri';
import { newToRome } from '../src/engine/house';
import { createNewGame } from '../src/engine/newgame';
import { homeTownMan } from '../src/engine/place';
import { retoldText } from '../src/engine/retold';
import { feastInItsPlace } from '../src/engine/turn';
import type { Exterus, GameState } from '../src/engine/types';
import { shortName } from '../src/engine/util';

const RECIPES = JSON.parse(readFileSync('tests/fixtures/allEvents.json', 'utf8')) as Recipe[];
const stateOf = (id: string): GameState => build(RECIPES.find((r) => r.id === id)!);
const fresh = (background: string, scenario = 'catiline', seed = 5): GameState =>
  createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario } as Parameters<typeof createNewGame>[0]);
const shown = (s: GameState): string => { const pe = s.pending[0]; return EVENTS[pe.eventId].text(s, pe.ctx); };

describe('scenes read twice are told in other words (43)', () => {
  // the ranks and the table are looked at below; the games of the Empire have their own list of reasons (familia.ts HIRE_WHY)
  const ids = Object.keys(RETOLD).filter((id) => !['soldier_fight', 'soldier_battle', 'convivium', 'familia_hire'].includes(id) && RECIPES.some((r) => r.id === id));
  it.each(ids)('%s', (id) => {
    const recipe = RECIPES.find((r) => r.id === id)!;
    const texts = new Set<string>();
    const n = RETOLD[id].ways.length + 1;
    let flags: Record<string, number> = {};
    for (let i = 0; i < n; i++) {
      const s = build(recipe);
      if (id !== 'iter_caupona') s.player.inRome = true; // an inn is met on the road
      s.flags = { ...s.flags, ...flags };
      cleanPending(s);
      if (!s.pending.length || s.pending[0].eventId !== id) throw new Error('the scene does not open in its own state');
      const first = shown(s), own = EVENTS[id].text(s, { ...s.pending[0].ctx, rt: 0 });
      cleanPending(s);
      expect(shown(s)).toBe(first); // it does not change while it is open
      if (i === 0) expect(first).toBe(own); else expect(first, `${id} way ${i}`).not.toBe(own);
      expect(first).not.toMatch(/\$\d/);
      texts.add(first);
      flags = Object.fromEntries(Object.entries(s.flags).filter(([k]) => k.startsWith('rt_')));
    }
    expect(texts.size).toBe(n);
  });
  it('the table laid, and the funeral games', () => {
    for (const [id, own] of [['convivium', 'Nine guests on three couches, as is proper. A is your guest.'], ['convivium', 'Seven guests on the one curved couch, as is the fashion. A is your guest.'], ['familia_hire', 'as the great houses do. The steward has come to hire your men: 20 of them']])
      expect(new Set([0, 1, 2].map((n) => retoldText(id, own, n))).size, own).toBe(3);
  });
  it('the ranks before a battle, and the press itself', () => {
    const press = 'The two lines meet with a noise like a cart going over. After that there is only the man in front of you, and the shield of the man beside you, and no room to fall down.';
    for (const id of ['stage_shock', 'soldier_fight', 'soldier_battle']) expect(new Set([0, 1, 2].map((n) => retoldText(id, press, n))).size).toBe(3);
  });
});

describe('who the hero is', () => {
  it('a provincial is new to Rome and his mother is of his own people (15, 16)', () => {
    const s = fresh('provincial', 'nero');
    expect(newToRome(s)).toBe(true);
    const mother = s.people[s.people[s.playerId].motherId!];
    expect(Object.values(s.families).filter((f) => !f.isPlayer).map((f) => f.nomen)).not.toContain(mother.nomen);
    expect(newToRome(fresh('nobilis'))).toBe(false);
  });
  it('a veteran who came out a Roman lives at Rome, and so do his heirs (14)', () => {
    const s = fresh('provincial', 'nero');
    delete s.player.soldier;
    s.flags.veteran = 1; s.flags.citizen = 1;
    s.player.generation = 2;
    expect(homeTownMan(s)).toBe(false);
  });
  it('a friend abroad is what he was: billeted, not lodged; an uncle, not a father (17)', () => {
    const s = fresh('nobilis');
    const x = { id: 'y', name: 'Dadas', role: 'guest', of: 'f', notes: [{ y: -60, t: "was billeted with a sutler of your legion at his uncle's asking" }] } as unknown as Exterus;
    s.exteri = { f: { id: 'f', name: 'Cotys', notes: [] } as unknown as Exterus, y: x };
    expect(guestOnce(x)).toBe('whom you once billeted with a sutler of your legion');
    expect(elderOf(s, x)).toBe('uncle');
  });
  it('no man of the accuser\'s name and house speaks for you (26)', () => {
    const s = fresh('nobilis');
    const foe = Object.values(s.people).find((p) => p.senator && p.alive && p.id !== s.playerId && p.familyId !== s.playerFamilyId)!;
    s.player.trial = { playerRole: 'defendant', prosecutorId: foe.id, defendantId: s.playerId } as never;
    const brother = Object.values(s.people).find((p) => p.senator && p.alive && p.id !== foe.id && p.id !== s.playerId && p.familyId !== s.playerFamilyId)!;
    Object.assign(brother, { familyId: foe.familyId, nomen: foe.nomen, opinion: 100 }); brother.stats.oratory = 20;
    expect(kinOfFoe(s, brother)).toBe(true);
    const a = findAdvocate(s) as { id?: string } | undefined;
    expect(a?.id).not.toBe(brother.id);
  });
  it('Catiline knows his own pupil', () => {
    const s = stateOf('cat_election');
    const cat = Object.values(s.people).find((p) => p.hist === 'catiline')!;
    const before = EVENTS.cat_election.text(s, {});
    s.sflags.tiroPatron = cat.id;
    expect(EVENTS.cat_election.text(s, {})).not.toBe(before);
    expect(EVENTS.cat_laeca.text(s, {})).toMatch(/asked for you himself/);
  });
});

describe('a man with a past', () => {
  it('an old soldier may answer the story that he ran (34)', () => {
    const s = stateOf('rc_slander');
    const ctx = s.pending[0].ctx, at = EVENTS.rc_slander.options.findIndex((o) => o.label === 'Let your record at the war answer him.');
    const o = EVENTS.rc_slander.options[at];
    s.flags.veteran = 1; s.flags.citizen = 1;
    // the story goes with the month of play
    for (let k = 0; k < 4 && !EVENTS.rc_slander.text(s, ctx).includes('ran from the line'); k++) s.stats.monthsPlayed++;
    expect(EVENTS.rc_slander.text(s, ctx)).toContain('ran from the line');
    expect(o.hidden!(s, ctx)).toBe(false);
    expect(o.hint!(s, ctx)).toMatch(/^\d+%: popularity \+3/);
    expect(o.effect(s, ctx)).toMatch(/[Pp]opularity/);
  });
  it('a client you sent away does not come back in gratitude (18)', () => {
    const s = stateOf('acq_back_client');
    const ctx = s.pending[0].ctx, open = () => EVENTS.acq_back_client.options.filter((o) => !o.hidden?.(s, ctx)).map((o) => o.label);
    const a = s.player.acquaintances!.find((x) => x.id === ctx.acq)!;
    a.owed = 1;
    expect(open()).toEqual(['Welcome them.']);
    a.owed = -1;
    expect(open()).not.toContain('Welcome them.');
    expect(open()).toHaveLength(2);
  });
});

describe('where he stands', () => {
  it('home scenes do not open for an exile (33)', () => {
    for (const id of ['fest_saturnalia', 'freedman_fortune', 'feud_rumour']) {
      const s = stateOf(id);
      s.people[s.playerId].exiled = true; s.player.inRome = false; s.flags.exileUntil = s.year + 5;
      cleanPending(s);
      expect(s.pending.some((p) => p.eventId === id), id).toBe(false);
    }
  });
  it('the Saturnalia comes after the Nones of December (24)', () => {
    const s = fresh('nobilis');
    s.month = 11;
    s.pending = [{ eventId: 'fest_saturnalia', ctx: {} }, { eventId: 'catiline_debate', ctx: {} }];
    feastInItsPlace(s);
    expect(s.pending.map((p) => p.eventId)).toEqual(['catiline_debate', 'fest_saturnalia']);
  });
  it('the picture over a scene is of the man the scene names (4)', () => {
    for (const r of RECIPES) {
      const s = build(r);
      if (!['fam', 'house'].some((k) => s.families[String(r.c[k] ?? '')])) continue;
      const men = castOf(s, r.id, r.c);
      const text = `${EVENTS[r.id].title(s, r.c)} ${EVENTS[r.id].text(s, r.c)}`;
      for (const k of ['fam', 'house']) {
        const f = s.families[String(r.c[k] ?? '')];
        if (!f || f.isPlayer) continue;
        const named = men.filter((p) => p.familyId === f.id), told = Object.values(s.people).filter((p) => p.alive && p.familyId === f.id && text.includes(shortName(p)));
        if (named.length && told.length === 1 && men.length < 3 && named[0].id !== told[0].id) expect(named.map((p) => p.id), r.id).toContain(told[0].id);
      }
    }
  });
});

describe('lines of a month, and of the annals', () => {
  it('no case at law comes back before the list has gone round (44)', () => {
    const s = fresh('nobilis');
    const lines = Array.from({ length: 18 }, () => wonCase(s));
    expect(new Set(lines).size).toBe(18);
    expect(new Set([0, 1, 2].map(() => nextOf(s, 'x', ['a', 'b', 'c']))).size).toBe(3);
  });
  it('one tense, and nouns left alone (45)', () => {
    expect(choiceVoice('Join the hunt: gifts, visits, praise of his verses.', 'Marcus')).toBe('Marcus joined the hunt: gifts, visits, praise of his verses.');
    expect(choiceVoice('Think of the children and speak of peace.', 'Marcus')).toBe('Marcus thought of the children and spoke of peace.');
    expect(pastVoice('M. Cocceius Nerva is dead.', 'Marcus')).toBe('M. Cocceius Nerva died.');
    expect(pastVoice('Word comes from Artaxata that King Vologaeses is dead.', 'Marcus')).toBe('Word came from Artaxata that King Vologaeses was dead.');
    expect(pastVoice('The Senate votes him all the powers, by one decree, and the people make it law.', 'Marcus')).toMatch(/voted .* and the people made it law/);
    expect(pastVoice('Titus besieges the city from the north side with four legions and breaks the third wall.', 'Marcus')).toMatch(/besieged .* and broke the third wall/);
    expect(pastVoice("The last instalment of the dowry falls due: 500 denarii go to the Appuleii.", 'Marcus')).toMatch(/fell due/);
    expect(pastVoice('L. Fabius is dead, and what you owed him passes to his son.', 'Marcus')).toBe('L. Fabius died, and what Marcus owed him passed to his son.');
  });
});
