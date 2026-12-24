// R541c: the scenes fit the man (his house, his means, who serves him, his years, where he is); each age has its own
// patrons, callers and dinners; what one game has told waits in the next until the rest of the list has been heard.
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import '../src/engine/game';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { rulerWords } from '../src/engine/rulerWords';
import { abroad, hasFreedmen, hasLand, hasSlaves, hasSteward, houseHolds, houseKind } from '../src/engine/house';
import { forYears, tieYears } from '../src/engine/house';
import { createNewGame } from '../src/engine/newgame';
import { DAYS, daysAt, hasDay, takeDay } from '../src/engine/cotidieState';
import { openTalk } from '../src/engine/sermo';
import { setStatus } from '../src/engine/faithState';
import { tradedWith } from '../src/engine/memoria';
import { TOLD_MAX, tell, tellAge } from '../src/engine/told';
import { ASKS, ASKS_AGE, TABLE, TOPICS, type Facts } from '../src/data/talk';
import { TALK_HANNIBAL } from '../src/data/talkHannibal';
import { TALK_EMPIRE } from '../src/data/talkEmpire';
import { TALK_THIRD } from '../src/data/talkThird';
import { TALK_CHRISTIAN } from '../src/data/talkChristian';
import { CLIENT_TRADES, DAYS_MORE } from '../src/data/dailyLifeMore';
import { GIRLS, girlNames, girlOf } from '../src/data/actresses';
import { VOICES_MORE, VOICES_NAMED } from '../src/data/voicesMore';
import { voiceScenes } from '../src/data/voices';
import { ASK_WORDS } from '../src/data/toldTexts';
import type { GameState } from '../src/engine/types';
import { build, type Recipe } from './fixtures/eventStates';

const RECIPES = JSON.parse(readFileSync(new URL('./fixtures/allEvents.json', import.meta.url), 'utf8')) as Recipe[];

/** What a text may not say of him, each with the man it would be wrong of. */
const WRONG: [string, RegExp, (s: GameState) => boolean][] = [
  ['an atrium', /\byour (?:own )?(?:atrium|peristyle|hall|courtyard|stables?)\b/i, (s) => houseKind(s) !== 'atrium'],
  ['a steward', /\byour (?:own )?steward\b/i, (s) => !hasSteward(s)],
  ['a doorkeeper', /\byour (?:own )?(?:door-?keeper|porter|nomenclator)\b/i, (s) => houseKind(s) !== 'atrium' && !hasSteward(s)],
  ['a litter', /\byour (?:own )?litter\b/i, (s) => houseKind(s) !== 'atrium'],
  ['a cook', /\byour (?:own )?cook\b/i, (s) => houseKind(s) !== 'atrium'],
  ['slaves', /\byour (?:own )?slaves?\b(?! (?:past|days|secretary))/i, (s) => !hasSlaves(s)],
  ['a freedman', /\byour freedm[ae]n (?:says|has|knows|hears|had|signs|writes)\b/i, (s) => !hasFreedmen(s)],
  ['a bailiff', /\byour (?:own )?bailiff\b/i, (s) => houseKind(s) !== 'atrium' && !hasLand(s)],
  ['a room up a stair', /\byour (?:own )?room is on\b|\byou are on the third floor\b|\byou have half a room\b|\bon your (?:own )?stair\b|\byour landlord\b|\byour one room\b/i, (s) => houseKind(s) === 'atrium'],
  ['a caller in his atrium', /\b(?:waits?|waiting|stands?) in your atrium\b/i, (s) => abroad(s)],
  ['too many years', /\byou (?:have|had) (?:\w+ ){0,4}for (?:fifteen|twenty|thirty|forty) years\b/i, (s) => s.year - s.people[s.playerId].birthYear < 30],
];
export function wrongOf(s: GameState, text: string, where: string): string[] {
  return WRONG.flatMap(([what, re, of]) => { const m = re.exec(text); return m && of(s) ? [`${where}: ${what}: "${text.slice(Math.max(0, m.index - 50), m.index + 60).replace(/\s+/g, ' ')}"`] : []; });
}

type Hero = 'poor' | 'noble' | 'freedman' | 'abroad' | 'indebted' | 'soldier';
function as(s: GameState, h: Hero): GameState {
  const me = s.people[s.playerId], fam = s.families[s.playerFamilyId];
  if (h === 'noble') { s.player.money = Math.max(s.player.money, 200_000); s.player.properties.push({ id: 'prX', type: 'domus', name: '', condition: 80, boughtYear: s.year }); return s; }
  me.senator = false; me.offices = []; delete me.currentOffice; delete s.flags.equestrian;
  fam.patrician = false; fam.prestige = 0;
  s.sflags.background = h === 'freedman' ? 'libertus' : h === 'abroad' ? 'provincial' : 'plebs';
  s.player.generation = 1; s.player.properties = []; s.player.household = []; s.player.clients = h === 'poor' ? 0 : 3;
  s.player.money = h === 'indebted' ? -3_000 : 140;
  if (h === 'abroad') s.player.inRome = false;
  if (h === 'soldier') { s.player.inRome = false; s.player.soldier = { rank: 0, renown: 0, regard: 30, bond: 20, province: 'sicilia', campaigns: 0, wounds: 0, enlistedYear: s.year, comrades: ['Aulus Pupius, called Sparrow'], lastFight: -1e6 }; }
  return s;
}
function wrongIn(r: Recipe, h: Hero): string[] {
  const ev = EVENTS[r.id], make = () => as(build(r), h), s = make(), c = s.pending[0].ctx, out: string[] = [];
  if (!houseHolds(s, s.pending[0])) return []; // not told to him at all
  try { if (ev.valid && !ev.valid(s, c)) return []; } catch { return []; }
  const read = (what: string, f: () => string | null | undefined, at = s) => { let t = ''; try { t = f() ?? ''; } catch { return; } out.push(...wrongOf(at, rulerWords(at, t), `${r.id} (${h}) ${what}`)); };
  read('title', () => ev.title(s, c)); read('text', () => ev.text(s, c));
  ev.options.forEach((o, i) => {
    if (o.hidden?.(s, c)) return;
    read(`label ${i}`, () => optionLabel(s, o, c));
    if (o.blocked?.(s, c)) return;
    read(`hint ${i}`, () => o.hint?.(s, c));
    for (const seed of [1, 7, 40]) { const t = make(); t.rng = seed; read(`result ${i}`, () => resolveEvent(t, i), t); }
  });
  return out;
}

describe('every scene fits the man', () => {
  for (const h of ['poor', 'indebted', 'freedman', 'abroad', 'soldier', 'noble'] as Hero[]) {
    it(`${h}`, () => {
      const out = RECIPES.filter((r) => EVENTS[r.id]).flatMap((r) => wrongIn(r, h));
      expect([...new Set(out)]).toEqual([]);
    }, 240_000);
  }
});

// ————— every day scene, talk and dinner, for the same men —————
const F: Facts = { he: 'C. Laelius', his: 'Laelii', mine: 'Vibii', office: 'praetor', war: 'the war', law: 'a law', lawPassed: true, count: '1 to 0', deed: 'You came.', deedYear: 'last year', next: 'consul', son: 'Gaius', daughter: 'Laelia', wife: 'Papiria', dead: 'His son Gaius', to: 'Gaius', myOffice: 'praetor', money: '300', age: 41 };
const NAMES = { wife: 'Papiria', steward: 'Felix', guest: 'C. Laelius', other: 'M. Porcius' };
const AGES: [string, number, number][] = [['Hannibal', -217, -202], ['late Republic', -133, -31], ['early Empire', -20, 235], ['third century', 236, 312], ['Constantine', 325, 337]];
const meets = (t: { from?: number; to?: number }, a: number, b: number) => (t.from ?? -9999) <= b && (t.to ?? 9999) >= a;
/** His own: written for years that do not reach far outside the age. */
const own = (t: { from?: number; to?: number }, a: number, b: number) => t.from !== undefined && meets(t, a, b) && t.from >= a - 25 && (t.to === undefined ? a > 300 : t.to <= Math.max(b + 170, b));
const man = (h: Hero, year = -120, scenario?: string): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: h === 'noble' ? 'nobilis' : h === 'freedman' ? 'libertus' : 'plebs', seed: 77, scenario });
  s.year = year; return as(s, h);
};
const topicTexts = (t: (typeof TOPICS)[number]) => [...Object.values(t.open(F)) as string[], ...t.ans(F).flatMap((a) => [a[1], a[2], a[3]])];
const askTexts = (a: (typeof ASKS)[number]) => [a.say(F), ...a.ans(F).flatMap((x) => [x[0], x[1]])];
const tableTexts = (t: (typeof TABLE)[number]) => [t.open(NAMES), ...t.ans(NAMES).flatMap((x) => [x[0], x[1]])];
const dayTexts = (d: (typeof DAYS)[number]) => [d.title, d.text, ...d.replies.flatMap((r) => [r.label, r.say, r.sad ?? ''])];

describe('days, talk and dinners fit the man too', () => {
  it('no daily line says what he has not', () => {
    const out: string[] = [];
    for (const h of ['poor', 'indebted', 'freedman', 'abroad', 'soldier', 'noble'] as Hero[]) {
      const s = man(h);
      for (const t of TOPICS) for (const x of topicTexts(t)) out.push(...wrongOf(s, rulerWords(s, x), `${t.id} (${h})`));
      for (const a of [...ASKS, ...ASKS_AGE]) for (const x of askTexts(a)) out.push(...wrongOf(s, rulerWords(s, x), `${a.id} (${h})`));
      for (const t of TABLE) {
        if ((t.by === 'steward' && !hasSteward(s)) || (t.by === 'cook' && houseKind(s) !== 'atrium') || (t.by === 'freedman' && !hasFreedmen(s))) continue; // engine/sermo.ts does not serve it
        for (const x of tableTexts(t)) out.push(...wrongOf(s, rulerWords(s, x), `${t.id} (${h})`));
      }
      for (const d of DAYS) { s.year = Math.max(d.from, Math.min(d.to, -120)); if (d.place === 'street' && h === 'noble') continue; for (const x of dayTexts(d)) out.push(...wrongOf(s, rulerWords(s, x), `${d.id} (${h})`)); }
    }
    expect([...new Set(out)]).toEqual([]);
  });
  it('a morning of the great house is not told to a man in one room', () => {
    for (const [year, sc] of [[-215, 'hannibal'], [-100, 'gracchi'], [100, 'trajan'], [320, 'constantine']] as const) {
      const s = man('poor', year, sc), seen: string[] = [];
      for (let i = 0; i < 30 && hasDay(s, 'callers'); i++) { s.stats.monthsPlayed++; seen.push(takeDay(s, 'callers')); }
      expect(seen.filter((id) => /levy|lists|callers_slave|votes|rounds|refugee|dole|poet|tenant|widow|deacon/.test(id)), String(year)).toEqual([]);
    }
  });
  it('the years of a tie are those both men can have had', () => {
    expect(tieYears(20, 17, 60)).toBe(1);
    expect(forYears(20, 17, 60)).toBe('for a year');
    expect(forYears(20, 15)).toBe('');
    expect(forYears(20, 50, 61)).toBe('for twenty years');
    expect(forYears(30, 41)).toBe('for twenty years');
    const s = man('noble'), dead = Object.values(s.people).find((p) => p.familyId !== s.playerFamilyId && p.gender === 'm')!;
    dead.alive = false; dead.deathYear = s.year; dead.birthYear = s.year - 17;
    expect(tradedWith(s, { dead: dead.id })).not.toMatch(/twenty|years/);
    dead.birthYear = s.year - 60;
    expect(tradedWith(s, { dead: dead.id })).toContain('for twenty years');
    const noise = TOPICS.find((t) => t.id === 'a_noise')!;
    expect(noise.open({ ...F, age: 24 }).all).not.toContain('thirty years');
  });
  it('a poor man does not bring a queen a bronze', () => {
    const s = man('indebted', 75, 'nero'), ev = Object.values(EVENTS).find((e) => e.options.some((o) => o.label === 'Call on the king and the queen with a gift.'))!;
    const o = ev.options.find((x) => x.label === 'Call on the king and the queen with a gift.')!;
    expect(o.blocked!(s, {})).toBeTruthy();
    expect(o.blocked!(man('noble', 75, 'nero'), {})).toBeNull();
  });
});

describe('each age has a set of its own', () => {
  const count = (a: number, b: number) => ({
    talks: TOPICS.filter((t) => !t.follow && own(t, a, b)).length, walks: TOPICS.filter((t) => t.follow && own(t, a, b)).length,
    asks: [...ASKS, ...ASKS_AGE].filter((t) => own(t, a, b)).length, table: TABLE.filter((t) => t.id !== 's_taster' && own(t, a, b)).length,
    tasks: DAYS.filter((d) => d.place === 'mentor' && own(d, a, b)).length, callers: DAYS.filter((d) => d.place === 'callers' && own(d, a, b)).length,
  });
  it('at least twelve talks and tasks each, besides callers and dinners', () => {
    for (const [name, a, b] of AGES) {
      if (name === 'late Republic') continue; // its own is the older set, which names no year
      const n = count(a, b);
      expect(n.talks + n.walks + n.asks + n.tasks, `${name} ${JSON.stringify(n)}`).toBeGreaterThanOrEqual(12);
      expect(n.table).toBeGreaterThanOrEqual(2); expect(n.callers).toBeGreaterThanOrEqual(3); expect(n.tasks).toBeGreaterThanOrEqual(3);
    }
  });
  it('the talk of the age comes before the talk of any age, and the flour-covered woman stays in the Republic', () => {
    for (const [sc, year] of [['hannibal', -215], ['trajan', 105], ['decius', 251], ['constantine', 330]] as const) {
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 5, scenario: sc });
      s.year = year; if (sc === 'constantine') setStatus(s, 3); // the faith was made lawful in 313
      const p = Object.values(s.people).find((q) => q.alive && q.gender === 'm' && !q.hist && !q.senator && q.familyId !== s.playerFamilyId && s.year - q.birthYear > 30 && s.year - q.birthYear < 60)!;
      p.opinion = 40; s.families[p.familyId].relation = 0; s.world.plebUnrest = 10; s.world.grain = 80; s.world.wars = [];
      s.sflags[`res_${p.id}`] = 'wine|3|0|000'; // his own matter is told to its end (R545): what is left is the talk of the age
      const ids: string[] = [];
      for (let k = 0; k < 7; k++) {
        s.pending = []; s.stats.monthsPlayed += 5; expect(openTalk(s, p.id, k % 3 === 2 ? 'follow' : 'call')).toBe(true);
        const c = s.pending[0].ctx; ids.push(TOPICS[Number(c.i)].id); expect(c.ask, ids.at(-1)).toBeDefined();
        const ev = EVENTS.sermo; expect(ev.text(s, c).length).toBeGreaterThan(40); expect(ev.options[0].labelFn!(s, c)).toBeTruthy();
        expect(resolveEvent(s, 0)).toBeDefined(); expect(`${ev.text(s, s.pending[0].ctx)}`).not.toContain('lock-up');
      }
      expect(new Set(ids).size).toBe(7);
      expect(ids.filter((id) => /^[afrm]_/.test(id)), `${sc}: ${ids}`).toEqual([]);
    }
    const w = ASKS.find((a) => a.id === 'w_street')!;
    expect([w.from, w.to]).toEqual([-133, -31]);
  });
  it('famous men speak their own lines, and two houses of the fourth century have a voice', () => {
    for (const [k, n] of [['fabius', 4], ['cicero', 5], ['nerva', 2], ['verginius', 2]] as const) expect(voiceScenes({ hist: k }).length, k).toBeGreaterThanOrEqual(n);
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 5, scenario: 'constantine' });
    for (const [nomen, cognomen] of [['Ceionius', 'Volusianus'], ['Aurelius', 'Symmachus']]) {
      const p = Object.values(s.people).find((q) => q.alive && q.gender === 'm' && !q.hist && q.familyId !== s.playerFamilyId)!;
      Object.assign(p, { nomen, cognomen }); s.pending = []; s.stats.monthsPlayed += 9; delete s.sflags.talkLast;
      expect(openTalk(s, p.id, 'call')).toBe(true);
      expect(s.pending[0].ctx.src).toBe('v'); expect(EVENTS.sermo.text(s, s.pending[0].ctx)).toMatch(/Ceionius|Symmachus/);
    }
  });
  it('the woman he loves, the callers and their trades belong to the age', () => {
    const names = [-215, -120, -50, 100, 251, 330].map((y) => girlNames(y)?.join() ?? `old${y}`);
    expect(new Set(names).size).toBe(names.length);
    for (const y of [-215, 100, 251, 330]) for (const n of girlNames(y)!) {
      const s = man('noble', y), t = EVENTS.youth_love.text(s, { name: n });
      expect(t).toContain(n); expect(t).not.toContain('Floralia');
      expect(girlOf(n, y + 10)?.name).toBe(n);
    }
    for (const [, l] of GIRLS.map((g) => [g[0], g[2]] as const)) expect(l.length).toBe(5);
    for (const [, l] of CLIENT_TRADES) expect(l.length).toBe(8);
    for (const y of [-215, 100, 251, 330]) for (const k of Object.keys(ASK_WORDS) as (keyof typeof ASK_WORDS)[]) {
      const s = man('noble', y), i = tellAge(s, `ask_${k}`, ASK_WORDS[k]);
      expect(typeof ASK_WORDS[k][i - 1], `${k} ${y}`).not.toBe('string');
    }
    for (const l of [ASKS_AGE, TABLE, ...Object.values(ASK_WORDS), ...(['callers', 'mentor', 'street', 'dinner'] as const).map(daysAt)]) expect(l.length).toBeLessThan(TOLD_MAX);
  });
});

describe('what one game has told waits in the next', () => {
  const list = ['a', 'b', 'c', 'd', 'e', 'f'];
  const game = (seed: number, heard?: Record<string, number>) => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, heard });
  const hear = (s: GameState, n: number) => Array.from({ length: n }, () => { s.stats.monthsPlayed++; return tell(s, 'x541', list); });
  it('nothing repeats over several games until the list is used up, and then it begins again', () => {
    const one = game(1, {}), a = hear(one, 2), two = game(2, one.heard), b = hear(two, 2), three = game(3, two.heard), c = hear(three, 2);
    expect(new Set([...a, ...b, ...c]).size).toBe(6);
    const four = game(4, three.heard), d = hear(four, 6);
    expect(new Set(d).size).toBe(6);
  });
  it('the heir goes on where his father stopped', () => {
    const s = game(1, {}), a = hear(s, 3);
    for (const k of Object.keys(s.flags)) if (k.startsWith('told_')) delete s.flags[k]; // engine/successionKeys.ts
    expect(new Set([...a, ...hear(s, 3)]).size).toBe(6);
  });
  it('a game that is given no memory keeps none, and tells what it always told', () => {
    const s = game(9), t = game(9, {});
    expect(s.heard).toBeUndefined(); expect('heard' in s).toBe(false);
    expect(hear(s, 6)).toEqual(hear(t, 6));
    expect(s.rng).toBe(t.rng);
  });
  it('the page keeps the memory between games, and hands it to a save that is opened again', async () => {
    const box = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) });
    try {
      const { loadHeard, store } = await import('../src/ui/store');
      expect(loadHeard()).toEqual({});
      const one = game(1, loadHeard()), save = structuredClone(one);
      store.setGame(one); hear(store.game!, 2); store.saveNow();
      const h = loadHeard()!;
      expect(h.x541).toBe(store.game!.heard!.x541);
      store.setGame(save); expect(store.game!.heard).toEqual(h);
      box.set('first-citizen-heard-v1', 'not json'); expect(loadHeard()).toEqual({}); // spoilt: it begins again
      store.game = undefined;
    } finally { vi.unstubAllGlobals(); }
  });
  it('talks do not come back in the next game', () => {
    const seen: string[] = []; let heard: Record<string, number> = {};
    for (let g = 0; g < 3; g++) {
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 40 + g, scenario: 'decius', heard });
      const p = Object.values(s.people).find((q) => q.alive && q.gender === 'm' && !q.hist && !q.senator && q.familyId !== s.playerFamilyId && s.year - q.birthYear > 30)!;
      p.opinion = 20; s.families[p.familyId].relation = 0; s.sflags[`res_${p.id}`] = 'wine|3|0|000'; // his own matter is told (R545)
      for (let k = 0; k < 3; k++) { s.pending = []; s.stats.monthsPlayed += 6; if (openTalk(s, p.id, 'call') && s.pending[0].ctx.src === 't') seen.push(TOPICS[Number(s.pending[0].ctx.i)].id); }
      heard = s.heard!;
    }
    expect(seen.length).toBeGreaterThan(6);
    expect(new Set(seen).size, seen.join()).toBe(seen.length);
  });
});

it('the new texts are clean: no dashes, whole sentences, quotes in pairs, nothing twice', () => {
  const NEW = new Set([...TALK_HANNIBAL, ...TALK_EMPIRE, ...TALK_THIRD, ...TALK_CHRISTIAN]);
  const texts = [...[...NEW].flatMap(topicTexts), ...ASKS_AGE.flatMap(askTexts), ...TABLE.slice(-8).flatMap(tableTexts), ...DAYS_MORE.flatMap((d) => [d.text, ...d.replies.map((r) => r.label)]),
    ...[...VOICES_MORE, ...VOICES_NAMED].flatMap((v) => [v.open, v.ask, ...[...v.one, ...v.two].flatMap((x) => [x[0], x[1]])]), ...GIRLS.flatMap(([, , l]) => l.map((g) => g.text))];
  for (const t of texts) {
    expect(t, t).not.toMatch(/[—–]| - |\$\{|undefined/);
    expect(t.trim(), t).toMatch(/[.!?"]$/);
    expect((t.match(/"/g) ?? []).length % 2, t).toBe(0);
  }
  const long = texts.filter((t) => t.length > 40);
  expect(new Set(long).size).toBe(long.length);
  expect(new Set(DAYS.map((d) => d.id)).size).toBe(DAYS.length);
  expect(new Set(TOPICS.map((t) => t.id)).size).toBe(TOPICS.length);
});
