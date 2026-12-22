// Every event of the game, built and played: the text is whole, some option is open, and each open option resolves without
// a fault whichever way the dice fall. The states come from tests/fixtures/allEvents.json (see eventStates.ts there).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { ACTIONS, performAction } from '../src/engine/actions';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { hintLine, tidy } from '../src/engine/effects';
import { edictTerms } from '../src/engine/faith';
import { absMonth } from '../src/engine/courts';
import { giveCommand } from '../src/engine/military';
import { rand } from '../src/engine/rng';
import type { GameState } from '../src/engine/types';
import { build, type Recipe } from './fixtures/eventStates';

const RECIPES = JSON.parse(readFileSync(new URL('./fixtures/allEvents.json', import.meta.url), 'utf8')) as Recipe[];
const BY_ID = new Map(RECIPES.map((r) => [r.id, r]));
/** Scenes no longer queued, kept so that an old save holding one still resolves. */
const RETIRED = new Set(['command_assigned', 'heir_comes_of_age', 'intro_faith', 'rival_plan_done', 'tribune_posting']);
/** What must never reach the reader: broken values, templates, ids of people and events, doubled words and stops. */
const BAD = /undefined|NaN|\[object|\$\{|\bnull\b|Infinity|\b[a-z]+_[a-z_0-9]+\b|\b[pfxy]\d+\b|(?<!\.)\.\.(?!\.)|,,|\(\)|;;|\b(the|a|of|to) \1\b|[ (]-\d/;

const seedWhere = (f: (x: number) => boolean): number => { for (let k = 1; ; k++) if (f(rand({ rng: k } as GameState))) return k; };
const DICE = [seedWhere((x) => x < 0.02), seedWhere((x) => x > 0.98), seedWhere((x) => x > 0.45 && x < 0.55)];

/** The faults of one scene in one state; 'stale' if the scene no longer holds in it. */
function faults(id: string, make: () => GameState): string[] | 'stale' {
  const ev = EVENTS[id], out: string[] = [], s = make(), c = s.pending[0].ctx;
  const read = (what: string, f: () => string | null | undefined): string => {
    try {
      const t = f() ?? '';
      const m = BAD.exec(t);
      if (m) out.push(`${id} ${what}: "${t.slice(Math.max(0, m.index - 40), m.index + 40)}"`);
      return t;
    } catch (e) { out.push(`${id} ${what} threw ${(e as Error).message}`); return ''; }
  };
  if (ev.valid && !ev.valid(s, c)) return 'stale';
  if (!read('title', () => ev.title(s, c))) out.push(`${id} has no title`);
  if (!read('text', () => ev.text(s, c))) out.push(`${id} has no text`);
  let open = 0;
  ev.options.forEach((o, i) => {
    if (o.hidden?.(s, c)) return;
    if (!read(`label ${i}`, () => optionLabel(s, o, c))) out.push(`${id} option ${i} has no label`);
    if (read(`why ${i}`, () => o.blocked?.(s, c))) return;
    open++;
    read(`hint ${i}`, () => hintLine(o.hint?.(s, c) ?? ''));
    for (const seed of DICE) {
      const t = make();
      t.rng = seed;
      read(`result ${i}`, () => resolveEvent(t, i));
    }
  });
  if (!open) out.push(`${id}: every option is blocked`);
  return out;
}

describe('every event builds, and every option resolves', () => {
  const ids = Object.keys(EVENTS), stale: string[] = [], PARTS = 6;
  for (let part = 0; part < PARTS; part++) {
    it(`part ${part + 1} of ${PARTS}`, () => {
      const out: string[] = [];
      ids.forEach((id, i) => {
        const r = BY_ID.get(id);
        if (i % PARTS !== part || !r) return;
        const f = faults(id, () => build(r));
        if (f === 'stale') stale.push(id); else out.push(...f);
      });
      expect(out).toEqual([]);
    }, 60_000);
  }
  it('covers the game', () => {
    // a new scene needs no recipe (its own tests come first), but few may lack one, and few recipes may have gone stale
    const bare = ids.filter((id) => !BY_ID.has(id) && !RETIRED.has(id));
    expect(bare.length, `no recipe: ${bare.join(' ')}`).toBeLessThanOrEqual(60);
    expect(stale.length, `the scene no longer holds in its recipe: ${stale.join(' ')}`).toBeLessThanOrEqual(25);
  });
});

/** A man of consular age at home in the given year, with nothing pending. */
function man(sc: string, y: number, age = 43, d: Recipe['d'] = {}, me: Recipe['me'] = {}): GameState {
  const s = build({ id: 'none', sc, y, c: {}, d, me: { birthYear: y - age, senator: age >= 30, health: 90, dignitas: 100, ...me }, pl: [], fam: [] });
  s.pending = [];
  s.player.money = 100_000;
  s.player.inRome = true;
  return s;
}
const motion = (s: GameState) => ({ id: 'm1', title: 'A Law on Land', lawId: 'x', kind: 'law', support: { optimates: 0.5, populares: 0.5, moderates: 0.5 },
  proposerId: Object.values(s.people).find((p) => p.alive && p.senator && p.familyId !== s.playerFamilyId)!.id }) as unknown as NonNullable<GameState['senate']['motion']>;
const board = (id: string) => () => man('social', -100, 24, { player: { board: { id, since: -1200, until: 1e6, caseDone: true } } });

const CHRISTIAN = { religion: { cults: ['christ'] } };

/** The actions no played game had taken when the sweep was written. */
const RARE: Record<string, [make: () => GameState, arg?: string]> = {
  appoint_guard_captain: [() => { const s = man('catiline', -21, 45, { era: 'principate' }); s.princepsId = s.playerId; return s; }, 'first'],
  attend_instruction: [() => man('constantine', 320, 40, { flags: { catechumen: 1 } })],
  board_freedom: [board('stlitibus')], board_streets: [board('viis')], board_watch: [board('capitales')],
  cross_rubicon: [() => { const s = man('catiline', -49, 50, { era: 'crisis', world: { stability: 25 } }, { offices: [{ office: 'consul', year: -59 }] }); giveCommand(s, 'consul', 'gallia_transalpina', {}); s.player.command!.loyalty = 90; s.pending = []; return s; }],
  dictator_edict: [() => { const s = man('hannibal', -150, 45, { flags: { dictatorAt: 5 } }); s.sflags.dictator = s.playerId; return s; }, 'grain'],
  incubation: [() => man('hannibal', -150, 45, {}, { health: 40 })],
  keep_lupercalia: [() => man('social', -100, 22, { month: 1 })], keep_saturnalia: [() => man('social', -100, 40, { month: 11 })],
  paint_sign: [() => { const s = man('constantine', 320, 43, CHRISTIAN); giveCommand(s, 'consul', 'pannonia', {}); s.player.command!.war = 'w1'; s.pending = []; return s; }],
  petition_citizenship: [() => man('social', -100, 28, { flags: { peregrinus: 1 } })],
  pilgrimage: [() => man('constantine', 350, 40, CHRISTIAN)], serve_church: [() => man('diocletian', 305, 40, CHRISTIAN)],
  quaestor_grain: [() => man('social', -100, 31, { sflags: { quaestorPost: 'ostiensis' } }, { currentOffice: 'quaestor' })],
  sacred_feast: [() => man('social', -100, 40, { month: 8 }, { traits: ['epulo'] })],
  sibylline_oracle: [() => { const s = man('social', -60, 40, {}, { traits: ['xvvir'] }); s.senate.motion = motion(s); s.religion!.prodigyAt = absMonth(s) - 1; return s; }, 'for'],
  watch_skies: [() => { const s = man('social', -60, 40, {}, { traits: ['augur'] }); s.senate.motion = motion(s); return s; }],
};
describe('the rarest actions', () => {
  it.each(Object.keys(RARE))('%s', (id) => {
    const [make, want] = RARE[id], a = ACTIONS.find((x) => x.id === id)!;
    const s = make();
    expect(a.visible?.(s) ?? true).toBe(true);
    expect(a.blocked?.(s) ?? null).toBeNull();
    const arg = want === 'first' ? a.arg!.options(s)[0].value : want;
    for (const seed of DICE) {
      const t = make();
      t.rng = seed;
      const before = t.player.actionsLeft;
      const text = performAction(t, id, arg);
      expect(text).not.toMatch(BAD);
      expect(text.length).toBeGreaterThan(5);
      expect(t.player.actionsLeft).toBeLessThan(before);
    }
  });
});

describe('what the sweep found', () => {
  const ev = (id: string) => EVENTS[id];
  it('a loss is printed with a minus sign, and a hint begins with a capital', () => {
    expect(tidy('officers\' regard -3, bond (-8)')).toBe('officers\' regard −3, bond (−8)');
    expect(hintLine('renown +6, health -20')).toBe('Renown +6, health −20');
    expect(tidy('a well-known man of 1-2 words')).toBe('a well-known man of 1-2 words');
  });
  it('the edict against the Christians is the one its emperor sent', () => {
    const at = (y: number, m = 3) => edictTerms({ year: y, month: m } as GameState);
    expect(at(250)).toMatch(/given a paper to say/);
    expect(at(257, 9)).not.toBe(at(250));
    expect(at(259)).not.toBe(at(257, 9));
    expect(at(303)).not.toBe(at(259));
  });
  it('no Quintilian before his book, no Paula before she sails', () => {
    expect(ev('child_tablet').text(man('hannibal', -200, 5), {})).not.toMatch(/Quintilian/);
    expect(ev('child_tablet').text(man('trajan', 120, 5), {})).toMatch(/Quintilian/);
  });
  it('a man with no wife is led to the stairs by a slave, and only a senator goes on to the Curia', () => {
    const id = Object.keys(EVENTS).find((k) => /mist at the edges/.test((() => { try { return EVENTS[k].text(man('social', -90), {}); } catch { return ''; } })()))!;
    const s = man('social', -90, 43, {}, { senator: false, spouseId: null });
    expect(ev(id).text(s, {})).toMatch(/a slave takes your arm/);
    expect(ev(id).options.some((o) => o.blocked?.(s, {}) === 'Only a senator has a seat in the Curia')).toBe(true);
  });
  it('a march on Rome and the first day of power say what they cost', () => {
    const s = man('catiline', -49);
    expect(ev('rubicon').options[0].hint!(s, {})).toMatch(/−40/);
    expect(ev('became_princeps').options[0].effect(s, {})).toMatch(/favour \+15/);
    expect(ev('became_princeps').options[1].effect(s, {})).toMatch(/loyalty \+10.*favour −20/);
  });
  it('an army bought off, and an army given its way, are the more loyal for it, and the result says so', () => {
    for (const i of [0, 3]) {
      const s = man('social', -100);
      giveCommand(s, 'consul', 'hispania_citerior', {});
      s.player.command!.loyalty = 10;
      expect(ev('mutiny').options[i].effect(s, {})).toMatch(i ? /loyalty \+15/ : /loyalty \+20/);
    }
  });
  it('a steward who has stolen tells you nothing: the hint says the money is gone', () => {
    const r = BY_ID.get('steward_theft');
    if (!r) return;
    const s = build(r), c = s.pending[0].ctx;
    const sum = /about ([\d,]+) denarii/.exec(ev('steward_theft').text(s, c))![1];
    for (const o of ev('steward_theft').options) expect(o.hint!(s, c)).toContain(`−${sum} denarii`);
  });
  it('nobody cites Trajan\'s ruling on foundlings before Trajan', () => {
    const at = (y: number) => {
      const s = man('social', y, 45, { sflags: { expositus_k1: `x|f|${y - 18}|4|@me|x1|Fortunata|3` } });
      return ev('expositio_reditus').text(s, { id: 'k1' });
    };
    expect(at(-73)).not.toMatch(/Trajan/);
    expect(at(-73)).toMatch(/^On a farm/);
    expect(at(150)).toMatch(/Trajan ruled/);
  });
});
