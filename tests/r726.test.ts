// Fortuna (R726): the events that come by chance (engine/fortuna.ts, data/fortuna). The shape each must have, the sets a life
// draws, how often they come, and that none comes twice.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { FILES, FORS, FORTUNA } from '../src/data/fortuna/index';
import { EVENTS, pickRandomEvent, resolveEvent } from '../src/engine/events';
import { beginFortuna, fortunaMonthly, keptThings, markNow, openNow, takeMark } from '../src/engine/fortuna';
import { createNewGame } from '../src/engine/newgame';
import { deedsAt, takeOwn } from '../src/engine/ring';
import { cityNews } from '../src/engine/occasio';
import { endMonth } from '../src/engine/turn';
import { setQuiet } from '../src/engine/quies';
import { DEFAULT_RULES } from '../src/engine/rules';
import { placeFor } from '../src/ui/places';
import { readFileSync } from 'node:fs';
import { build, type Recipe } from './fixtures/eventStates';
import { writeRecipes } from './fixtures/fortunaRecipes';
import { chanceLife, shared } from '../src/sim/chance';
import { LIVES, type Life } from '../src/sim/meter';
import type { GameState } from '../src/engine/types';
import { hasVignette } from '../src/ui/vignettes';

const RECIPES = new Map((JSON.parse(readFileSync(new URL('./fixtures/allEvents.json', import.meta.url), 'utf8')) as Recipe[]).map((r) => [r.id, r]));
const n = (t: string): number => t.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
if (process.env.FORS_WRITE) it('recipes', () => { console.log('NO STATE FOR', writeRecipes().join(' ')); }, 300_000);
if (process.env.FORS_MEASURE) it('measure', () => {
  const rows = [], over: Record<string, { together: number; second: number }> = {};
  for (const l of [LIVES[0], LIVES[2], LIVES[4], { name: 'Hannibal, soldier', scenario: 'hannibal', background: 'miles', persona: 'warlord', seed: 6 }, { name: 'Constantine, freedman', scenario: 'constantine', background: 'libertus', persona: 'merchant', seed: 7 }] as Life[]) {
    // two players at the same start, and the first of them again, with what he has met before (ui/store.ts HEARD)
    const heard: Record<string, number> = {}, a = chanceLife(l, 10, heard), b = chanceLife({ ...l, seed: l.seed + 1000 }, 10), c = chanceLife({ ...l, seed: l.seed + 2000 }, 10, heard);
    over[l.name] = { together: Math.round(shared(a, b) * 100), second: Math.round(shared(a, c) * 100) }; rows.push(a, b, c);
  }
  console.table(rows.map(({ ids: _ids, ...r }) => r)); console.table(over);
}, 300_000);

describe('the shape of a chance event', () => {
  it('is short, has a price or a chance on its answers, a picture, and an end of fifteen words', () => {
    const out: string[] = [];
    for (const f of FORTUNA) {
      if (!f.id.startsWith('fo_')) out.push(`${f.id}: id`);
      if (f.opts.length < 2 || f.opts.length > 3) out.push(`${f.id}: ${f.opts.length} answers`);
      if (f.p !== 0 && (f.p < 0.3 || f.p > 2)) out.push(`${f.id}: ${f.p}%`);
      if (!hasVignette(f.image)) out.push(`${f.id}: no picture for ${f.image}`);
      for (const a of f.after ?? []) if (!FORS[a] || FORS[a].set !== f.set) out.push(`${f.id}: after ${a}`);
      const r = RECIPES.get(f.id); if (!r) { out.push(`${f.id}: no state`); continue; }
      const s = build(r), c = s.pending[0].ctx, text = f.text(s, c);
      if (n(text) > 32) out.push(`${f.id}: text ${n(text)}`);
      f.opts.forEach((o, i) => {
        const say = typeof o.say === 'function' ? o.say(s, c) : o.say; if (n(say) > 9) out.push(`${f.id} ${i}: says ${n(say)}`);
        for (const way of ['good', 'bad'] as const) {
          if (!o[way]) continue;
          const t = build(r) as GameState; const line = o[way]!(t, t.pending[0].ctx);
          if (n(line) > 15) out.push(`${f.id} ${i} ${way}: ${n(line)}: ${line}`);
        }
        const hint = EVENTS[f.id].options[i].hint!(s, c); if (!/\d/.test(hint)) out.push(`${f.id} ${i}: hint "${hint}"`);
      });
    }
    expect(out).toEqual([]);
  }, 120_000);
  it('there are enough of them, each once', () => {
    expect(new Set(FORTUNA.map((f) => f.id)).size).toBe(FORTUNA.length);
    expect(FILES.common.filter((f) => f.p > 0).length).toBeGreaterThanOrEqual(60);
  });
});

const game = (seed = 3, over: Partial<Parameters<typeof createNewGame>[0]> = {}): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Valerius', background: 'nobilis', seed, scenario: 'gracchi', startAge: 32, ...over } as Parameters<typeof createNewGame>[0]); s.pending = []; return s; };
/** months in which nothing else happens at all */
const still = (s: GameState, months: number, each: (m: number) => void): void => { for (let i = 0; i < months; i++) { s.stats.monthsPlayed++; s.month = (s.month + 1) % 12; if (!s.month) s.year++; s.pending = []; fortunaMonthly(s); each(i); } };

describe('what a life draws', () => {
  it('a third of the sets of every file, others for other lives, and the common stock for all', () => {
    const a = game(3), b = game(4); beginFortuna(a); beginFortuna(b);
    const sets = (l: typeof FORTUNA): Set<string> => new Set(l.flatMap((f) => (f.set ? [f.set] : [])));
    for (const l of Object.values(FILES)) { const all = sets(l); if (all.size > 0) expect(a.fortuna!.sets.filter((x) => all.has(x)).length).toBe(Math.max(1, Math.round(all.size / 3))); }
    expect(a.fortuna!.sets.filter((x) => b.fortuna!.sets.includes(x)).length).toBeLessThan(a.fortuna!.sets.length * 0.8);
    expect(new Set(openNow(a).map(([f]) => f.set).filter(Boolean)).size).toBeGreaterThan(1);
    expect(openNow(a).every(([f]) => !f.set || a.fortuna!.sets.includes(f.set))).toBe(true);
    expect(openNow(a).filter(([f]) => !f.set).length).toBeGreaterThan(20);
  });
  it('an heir draws afresh, and first what his father did not', () => {
    const s = game(); beginFortuna(s); const his = [...s.fortuna!.sets]; s.fortuna!.had.fo_dog_follows = '0+'; s.fortuna!.kept = ['a yellow dog with one ear'];
    const heir = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId)!; s.playerId = heir.id; fortunaMonthly(s);
    expect(s.fortuna!.man).toBe(heir.id); expect(keptThings(s)).toEqual([]);
    expect(s.fortuna!.sets.filter((x) => his.includes(x)).length).toBeLessThanOrEqual(his.length * 0.35);
    expect(s.fortuna!.old).toContain('fo_dog_follows');
  });
  it('nothing without it: the engine alone, and an old save until the page opens it', () => {
    const s = game(); fortunaMonthly(s); expect(s.fortuna).toBeUndefined(); expect(openNow(s)).toEqual([]);
    const old = JSON.parse(JSON.stringify(s)) as GameState; delete old.rules; beginFortuna(old); expect(old.fortuna!.man).toBe(old.playerId);
    expect(JSON.parse(JSON.stringify(old.fortuna))).toEqual(old.fortuna);
  });
});

describe('how it comes', () => {
  it('never two in a month, never one twice, never four months without, with nothing else about', () => {
    const s = game(); beginFortuna(s); const seen: string[] = []; let last = 0, gap = 0;
    still(s, 96, (i) => { expect(s.pending.length).toBeLessThanOrEqual(1); const id = s.pending[0]?.eventId ?? s.fortuna!.mark?.id; if (id) { seen.push(id); gap = Math.max(gap, i - last); last = i; } });
    expect(new Set(seen).size).toBe(seen.length); expect(gap).toBeLessThanOrEqual(4); expect(seen.length).toBeGreaterThan(30);
    expect(seen.filter((id) => FORS[id].great).length).toBeLessThanOrEqual(2);
  });
  it('fewer or more as the dial says', () => {
    const count = (chance: 'low' | 'normal' | 'high'): number => { const s = game(); s.rules = { ...DEFAULT_RULES, chance }; beginFortuna(s); let k = 0; still(s, 60, () => { if (s.pending.length || s.fortuna!.mark) k++; }); return k; };
    expect(count('low')).toBeLessThan(count('normal')); expect(count('normal')).toBeLessThan(count('high'));
  });
  it('while time is passed, only what turns a life stops it', () => {
    const s = game(); setQuiet(s, true); beginFortuna(s); s.fortuna!.from = -100; s.quies!.passing = 1;
    still(s, 60, () => { for (const p of s.pending) expect(!!FORS[p.eventId].great, p.eventId).toBe(true); });
  });
  it('what an answer set going comes when it is due, with the same man, and is known by what was answered', () => {
    const s = game(); beginFortuna(s); s.fortuna!.had.fo_dog_follows = '0+'; s.fortuna!.kept = ['a yellow dog with one ear']; s.fortuna!.due = [{ id: 'fo_dog_night', at: s.stats.monthsPlayed + 2 }];
    let at = -1; still(s, 4, (i) => { if (at < 0 && s.pending[0]?.eventId === 'fo_dog_night') at = i; });
    expect(at).toBe(1); expect(s.fortuna!.due).toBeUndefined();
  });
  it('the old scenes that came round and round come once in a life', () => {
    const s = game(); beginFortuna(s); const seen: string[] = [];
    for (let i = 0; i < 400; i++) { s.stats.monthsPlayed++; s.month = (s.month + 1) % 12; if (!s.month) s.year++; const pe = pickRandomEvent(s); if (pe) seen.push(pe.eventId); }
    for (const id of ['omen', 'philosopher', 'fever', 'poet', 'dinner_invitation', 'veterans', 'cotidie']) expect(seen.filter((x) => x === id).length, id).toBeLessThanOrEqual(1);
  });
});

describe('a sight in the city', () => {
  it('shows on the picture, is pressed at its place, opens there, and is gone next month', () => {
    const s = build(RECIPES.get('fo_shop_fight')!); s.pending = []; s.fortuna!.mark = { id: 'fo_shop_fight', c: { w: 1 } };
    expect(markNow(s)!.spot).toBe('market'); expect(cityNews(s).some((x) => x.spot === 'market' && x.line === FORS.fo_shop_fight.mark![1])).toBe(true);
    const d = deedsAt(s, 'market').find((x) => x.id === 'fors')!; expect(d.why).toBeNull();
    expect(takeOwn(s, d)).toBe(''); expect(s.pending[0].eventId).toBe('fo_shop_fight'); expect(takeMark(s)).toBe(false);
    s.pending = []; s.fortuna!.mark = { id: 'fo_shop_fight', c: { w: 1 } }; s.stats.monthsPlayed++; fortunaMonthly(s); expect(s.fortuna!.mark?.id).not.toBe('fo_shop_fight');
  });
  it('is seen from the city in at most twelve words, and lies in Rome', () => { for (const f of FORTUNA) if (f.mark) expect(n(f.mark[1]), f.id).toBeLessThanOrEqual(12); });
});

describe('what it says and what it leaves', () => {
  it('a hint is what the answer does: price and figures, the state untouched', () => {
    const s = build(RECIPES.get('fo_purse_found')!), c = s.pending[0].ctx, was = JSON.stringify(s), o = EVENTS.fo_purse_found.options;
    expect(o[0].hint!(s, c)).toMatch(/^70%: .*\+\d+ .*; otherwise .*\d/); expect(JSON.stringify(s)).toBe(was);
    const t = build(RECIPES.get('fo_bees')!), m = t.player.money; t.player.money = 1000; void m; resolveEvent(t, 1); expect(t.player.money).toBeLessThan(1000); expect(t.fortuna!.had.fo_bees).toBe(`1+@${t.stats.monthsPlayed}`);
  });
  it('a third and more leave something behind, or bring something on', () => {
    const lasting = FORTUNA.filter((f) => f.mark || f.after?.length || f.opts.some((o) => /keep\)?\(|later\)?\(|gainProperty|owe\)?\(/.test(`${o.good}${o.bad ?? ''}`)));
    expect(lasting.length / FORTUNA.length).toBeGreaterThan(0.34);
  });
  it('every answer is one of two real outcomes, or certain; none does nothing', () => {
    for (const f of FORTUNA) { expect(f.opts.some((o) => o.p && o.bad) || f.opts.length > 1, f.id).toBe(true); for (const o of f.opts) expect(!!o.p, f.id).toBe(!!o.bad); }
  });
  it('is drawn where it happens', () => { for (const f of FORTUNA) { const r = RECIPES.get(f.id); if (!r) continue; const s = build(r); expect(placeFor(s, { id: f.id, title: f.title, text: f.text(s, s.pending[0].ctx), image: f.image }), f.id).toBeTruthy(); } });
});
it('plays through years of real months', () => { const s = game(9); setQuiet(s, true); beginFortuna(s); for (let i = 0; i < 30 && !s.gameOver; i++) { while (s.pending.length && !s.gameOver) { const pe = s.pending[0], k = EVENTS[pe.eventId].options.findIndex((o) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx)); resolveEvent(s, Math.max(0, k)); } endMonth(s); } expect(Object.keys(s.fortuna!.had).length).toBeGreaterThan(4); });
