// Where a man was born, and of what people (R870): the pages offer only what can be, each answer does what it says, the town
// is his for life and his house's after him, and a game begun without a word of it is the game that it always was.
import { describe, expect, it } from 'vitest';
import { FATHERS, KIN_OF, PATRIA_BY_ID, PATRIAE, bornThere, familyThere, patriaeIn, usualPatria } from '../src/data/origines';
import { PATRIA_DAYS } from '../src/data/patriaDays';
import { SCENARIOS } from '../src/data/scenarios';
import { ACTIONS, performAction } from '../src/engine/actions';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { originLine, origoMonthly, peopleLine } from '../src/engine/origo';
import { giftsFrom, homeRegard, homeVotes, patriaParts, sneerAt, type Origin } from '../src/engine/origoState';
import { playerDies } from '../src/engine/family';
import type { Background, GameState, StatKey } from '../src/engine/types';
import { birthFor, placeFor } from '../src/ui/patria';
import '../src/engine/game';

const make = (sc: string, bg: Background, origin?: Origin, seed = 7): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Duillius', background: bg, scenario: sc, seed, startAge: 16, origin });
const me = (s: GameState) => s.people[s.playerId];
const SC = (y: number) => [...SCENARIOS].sort((a, b) => Math.abs(a.year - y) - Math.abs(b.year - y))[0];

describe('the page of the birthplace', () => {
  it('offers only towns that stood then, and Rome always first', () => {
    for (const x of SCENARIOS) { const t = patriaeIn(x.year); expect(t[0].id).toBe('roma'); expect(t.length, x.id).toBeGreaterThan(5); }
    expect(patriaeIn(100).map((p) => p.id)).not.toContain('pompeii');
    expect(patriaeIn(-140).map((p) => p.id)).not.toContain('londinium');
  });
  it('every birth can be had somewhere, and a change of one never leaves an impossible pair', () => {
    for (const x of SCENARIOS) for (const bg of x.backgrounds) {
      const u = usualPatria(bg, x.year, x.auxLevy ?? x.levy); expect(bornThere(PATRIA_BY_ID[u], bg, x.year), `${x.id} ${bg} ${u}`).toBe(true);
      for (const p of patriaeIn(x.year)) {
        const b = birthFor(p, bg, x.year, x.backgrounds), q = placeFor(p.id, bg, x.year, x.auxLevy ?? x.levy);
        expect(bornThere(p, b, x.year), `${x.id} ${p.id} ${bg}→${b}`).toBe(true); expect(bornThere(PATRIA_BY_ID[q], bg, x.year)).toBe(true);
        if (p.kind !== 'city') expect(familyThere(p, b, x.year).length).toBeGreaterThan(20);
      }
    }
  });
});

describe('what a birth gives', () => {
  it('is exactly what the page says, and rolls no dice', () => {
    for (const x of SCENARIOS) for (const bg of x.backgrounds) for (const p of patriaeIn(x.year)) {
      if (!bornThere(p, bg, x.year)) continue;
      const o: Origin = { patria: p.id, father: 'learning', boy: 'intrigue' }, a = make(x.id, bg), b = make(x.id, bg, o), g = giftsFrom(o);
      for (const k of Object.keys(g) as StatKey[]) expect(me(b).stats[k], `${x.id} ${bg} ${p.id} ${k}`).toBe(Math.min(20, me(a).stats[k] + g[k]!));
      expect(b.player.influence - a.player.influence).toBe(p.kind === 'city' ? 6 : 0);
      expect(b.sflags.patria).toBe(p.id);
    }
  }, 60_000);
  it('a game with no word of it has none of it', () => {
    const s = make('gracchi', 'nobilis'); origoMonthly(s);
    expect(Object.keys(s.sflags).filter((k) => /^(patria|ori)/.test(k))).toEqual([]);
    expect(patriaParts(s)).toEqual([]); expect(originLine(s)).toBeUndefined(); expect(ACTIONS.find((a) => a.id === 'home_town')!.visible!(s)).toBe(false);
  });
  it('unanswered questions are answered by fate, the same way each time', () => {
    const a = make('gracchi', 'novus', { patria: 'arpinum' }), b = make('gracchi', 'novus', { patria: 'arpinum' });
    expect(a.sflags.oriFather).toBeTruthy(); expect(a.sflags.oriFather).toBe(b.sflags.oriFather); expect(a.sflags.oriLeft).toBe(b.sflags.oriLeft);
    expect(peopleLine(a)).toContain(FATHERS[KIN_OF.novus][a.sflags.oriFather as StatKey].was);
  });
});

describe('the town', () => {
  it('votes for him, more as it thinks more of him, and Rome sneers less as the years go', () => {
    const p = PATRIA_BY_ID.arpinum, q = PATRIA_BY_ID.italica;
    expect(homeVotes(p, 100)).toBeGreaterThan(homeVotes(p, 20)); expect(sneerAt(q, 'novus', -100)).toBeLessThan(sneerAt(q, 'novus', 150)); expect(sneerAt(q, 'novus', 250)).toBe(0);
    const s = make('gracchi', 'novus', { patria: 'arpinum' }); expect(patriaParts(s).length).toBe(2);
  });
  it('can be gone back to and given things, and then makes him its patron; his heir has the town and not the scenes', () => {
    const s = make('gracchi', 'novus', { patria: 'arpinum', left: 'key' }); s.pending = []; s.player.money = 500_000; s.player.actionsLeft = 9;
    const a = ACTIONS.find((x) => x.id === 'home_town')!, act = (v: string) => { s.player.actionsLeft = 9; s.pending = []; return performAction(s, 'home_town', v); };
    expect(a.visible!(s)).toBe(true);
    const was = s.player.money; act('visit'); expect(s.player.money).toBe(was - 40); expect(homeRegard(s)).toBe(26);
    act('library'); act('baths'); expect(homeRegard(s)).toBeGreaterThanOrEqual(60);
    const o = a.arg!.kind === 'route' ? a.arg!.options(s).map((x) => x.value) : []; expect(o).not.toContain('baths'); expect(o).toContain('visit');
    s.pending = []; origoMonthly(s); expect(s.pending[0]?.eventId).toBe('ori_patron'); const c = s.player.clients; resolveEvent(s, 0); expect(s.player.clients).toBe(c + 12);
    expect(originLine(s)).toMatch(/patron/);
    // the heir
    const son = { ...structuredClone(me(s)), id: 'son1', praenomen: 'Lucius', birthYear: s.year - 20, fatherId: s.playerId, childrenIds: [], offices: [], spouseId: undefined };
    s.people.son1 = son; me(s).childrenIds.push('son1'); 
    playerDies(s, 'Caius Duillius is dead.');
    expect(s.playerId).toBe('son1'); expect(s.sflags.patria).toBe('arpinum'); expect(homeRegard(s)).toBeGreaterThanOrEqual(60); expect(s.sflags.oriFather).toBeUndefined();
    expect(patriaParts(s).length).toBe(1); expect(originLine(s)).toMatch(/^The house comes from/); s.pending = []; for (let i = 0; i < 40; i++) origoMonthly(s); expect(s.pending.filter((e) => e.eventId.startsWith('ori_'))).toEqual([]);
  });
});

describe('the days that came to each town', () => {
  // a day past one long life is a line in the day-book of his heirs
  it('fall in years when the town stood and somebody could have been born there', () => {
    expect(new Set(PATRIA_DAYS.map((d) => d.id)).size).toBe(PATRIA_DAYS.length);
    for (const d of PATRIA_DAYS) { const p = PATRIA_BY_ID[d.town]; expect(p, d.id).toBeTruthy(); expect(d.m).toBeGreaterThanOrEqual(0); expect(d.m).toBeLessThan(12); expect(SCENARIOS.some((x) => x.year <= d.y && d.y - x.year <= 120 && patriaeIn(x.year).includes(p)), `${d.id} is never reached`).toBe(true); }
    for (const p of PATRIAE) if (p.kind !== 'city') expect(PATRIA_DAYS.some((d) => d.town === p.id), p.id).toBe(true);
  });
  it('are told once at Rome, by letter to a man in camp or a province, and in a line to an heir', () => {
    for (const d of PATRIA_DAYS) {
      const x = SCENARIOS.filter((q) => patriaeIn(q.year).some((p) => p.id === d.town)).sort((a, b) => Math.abs(a.year - d.y) - Math.abs(b.year - d.y))[0], bg = birthFor(PATRIA_BY_ID[d.town], 'novus', x.year, x.backgrounds);
      const at = (f: (s: GameState) => void): GameState => { const s = make(x.id, bg, { patria: d.town }); s.year = d.y; s.month = d.m; s.pending = []; f(s); origoMonthly(s); return s; };
      const home = at(() => undefined); if (!home.player.soldier) { expect(home.pending.map((e) => e.eventId), d.id).toContain(d.id); const n = home.pending.filter((e) => e.eventId === d.id).length; origoMonthly(home); expect(home.pending.filter((e) => e.eventId === d.id).length).toBe(n); }
      const away = at((s) => { s.player.inRome = false; }), e = away.pending.find((q) => q.eventId === 'ori_news'); expect(e, d.id).toBeTruthy(); expect(EVENTS.ori_news.title(away, e!.ctx)).toBe(d.title); expect(EVENTS.ori_news.text(away, e!.ctx)).toMatch(/^A letter has found you/);
      const heir = at((s) => { s.player.generation = 2; }); expect(heir.pending.some((q) => q.eventId.startsWith('ori_'))).toBe(false); expect(heir.log.some((l) => l.text.startsWith(`News from ${PATRIA_BY_ID[d.town].name}`)), d.id).toBe(true);
    }
  });
  it('take no town out from under a man who can no longer go there', () => {
    const s = make(SC(60).id, 'novus', { patria: 'pompeii' }); s.year = 79; s.month = 7; s.pending = []; origoMonthly(s);
    expect(s.flags.patriaGone).toBe(79); expect(ACTIONS.find((a) => a.id === 'home_town')!.visible!(s)).toBe(false); expect(originLine(s)).toMatch(/no more/);
  });
});
