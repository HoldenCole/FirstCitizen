import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { SCENE_KEYS, SCENE_LEVELS, sceneLevel, setSceneLevel } from '../src/engine/sceneRules';
import { SCENE_TEXT } from '../src/ui/sceneText';
import { salutatioMonthly } from '../src/engine/salutatio';
import { nundinaeMonthly } from '../src/engine/nundinae';
import { octoberHorseMonthly } from '../src/engine/octoberHorse';
import { electionEveMonthly } from '../src/engine/electionEve';
import { ELECTION_MONTH } from '../src/data/offices';
import { winChance } from '../src/engine/elections';
import { upcoming } from '../src/engine/calendar';
import { performAction } from '../src/engine/actions';

const adult = (seed = 9) => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'social' });
  s.people[s.playerId].birthYear = s.year - 30; delete s.sflags.ward;
  s.player.inRome = true; s.pending = []; s.player.money = 100_000; s.player.influence = 50;
  return s;
};
const count = (s: ReturnType<typeof adult>, fn: (s: ReturnType<typeof adult>) => void, id: string, months = 240) => {
  let n = 0;
  for (let m = 0; m < months; m++) { s.stats.monthsPlayed++; s.pending = []; fn(s); if (s.pending.some((p) => p.eventId === id)) n++; }
  return n;
};

it('the setting is kept in the save, and the ordinary level is the default', () => {
  const s = adult();
  for (const k of SCENE_KEYS) expect(sceneLevel(s, k)).toBe('normal');
  setSceneLevel(s, 'market', 'less');
  const back = JSON.parse(JSON.stringify(s));
  expect(sceneLevel(back, 'market')).toBe('less');
  setSceneLevel(back, 'market', 'normal');
  expect(back.sflags.scene_market).toBeUndefined();
});

it('morning callers and market day: often, sometimes, or only when you choose', () => {
  const often = adult(); setSceneLevel(often, 'salutatio', 'more'); often.flags.salutatioSeen = 5;
  const some = adult(); some.flags.salutatioSeen = 5;
  const never = adult(); setSceneLevel(never, 'salutatio', 'less');
  const a = count(often, salutatioMonthly, 'salutatio'), b = count(some, salutatioMonthly, 'salutatio'), c = count(never, salutatioMonthly, 'salutatio');
  expect(a).toBeGreaterThan(b);
  expect(c).toBe(0);
  // the action still opens the scene at "only when I choose"
  never.pending = []; never.player.actionsLeft = 3;
  performAction(never, 'receive_callers');
  expect(never.pending[0]?.eventId).toBe('salutatio');

  const m1 = adult(); setSceneLevel(m1, 'market', 'more');
  const m2 = adult();
  const m3 = adult(); setSceneLevel(m3, 'market', 'less');
  expect(count(m1, nundinaeMonthly, 'nundinae')).toBeGreaterThan(count(m2, nundinaeMonthly, 'nundinae'));
  expect(count(m3, nundinaeMonthly, 'nundinae')).toBe(0);
});

it('festivals at "only when I choose" never come as a scene on their own, not even the first', () => {
  const s = adult(); setSceneLevel(s, 'festivals', 'less');
  let n = 0;
  for (let y = 0; y < 20; y++) { s.month = 9; s.pending = []; octoberHorseMonthly(s); if (s.pending.some((p) => p.eventId === 'october_horse')) n++; s.year++; }
  expect(n).toBe(0);
  const t = adult(); t.month = 9; octoberHorseMonthly(t);
  expect(t.pending.some((p) => p.eventId === 'october_horse')).toBe(true); // the first one, at the ordinary setting
});

it('the night before the vote: every election, close races, or never', () => {
  const eve = (lv: 'more' | 'normal' | 'less', seen: boolean) => {
    const s = adult(41);
    s.people[s.playerId].dignitas = 20; s.player.popularity = 30; s.player.clients = 10; // a man with a chance, and no more than that: a hopeless race is one line (R558), a won one is slept through
    setSceneLevel(s, 'eve', lv);
    if (seen) s.flags.eveSeen = 1;
    s.player.candidacy = { office: 'quaestor', year: s.year, effort: 10, spent: 0, endorsements: [] };
    s.month = ELECTION_MONTH - 1;
    electionEveMonthly(s);
    return s.pending.map((p) => p.eventId);
  };
  expect(eve('more', true)).toContain('election_eve');
  expect(eve('less', false)).not.toContain('election_eve');
  expect(eve('less', false)).toContain('polling_day'); // the vote itself always comes
  expect(eve('normal', false)).toContain('election_eve'); // the first one
});

it('every setting has words for its three levels', () => {
  for (const k of SCENE_KEYS) {
    expect(SCENE_TEXT[k].name.length).toBeGreaterThan(3);
    for (const v of SCENE_LEVELS) { expect(SCENE_TEXT[k].levels[v].label.length).toBeGreaterThan(2); expect(SCENE_TEXT[k].levels[v].tip.length).toBeGreaterThan(10); }
  }
});

it('the Senate\'s vote under the emperors keeps the same setting, and an open race is never called lost', () => {
  const eve = (lv: 'more' | 'less') => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 41, scenario: 'trajan' });
    s.people[s.playerId].birthYear = s.year - 31; delete s.sflags.ward;
    s.player.inRome = true; s.pending = [];
    setSceneLevel(s, 'eve', lv);
    s.player.candidacy = { office: 'quaestor', year: s.year, effort: 2, spent: 0, endorsements: [] };
    s.month = ELECTION_MONTH - 1;
    const p = winChance(s, 'quaestor'), before = s.log.length;
    electionEveMonthly(s);
    return { ids: s.pending.map((x) => x.eventId), p, lines: s.log.slice(before).map((l) => l.text).join(' ') };
  };
  expect(eve('more').ids).toContain('senate_eve');
  const quiet = eve('less');
  expect(quiet.ids).not.toContain('senate_eve');
  expect(quiet.lines).toContain('your chance');
  if (quiet.p > 0.1 && quiet.p < 0.9) expect(quiet.lines).toMatch(/you go to bed|put out the lamp/);
});

it('the calendar promises market day only when it will come', () => {
  const s = adult();
  const market = () => upcoming(s, 60).find((c) => c.text === 'a busy market day')?.months;
  expect(market()).toBe(0);
  s.flags[`nundinaeL_${s.playerId}`] = 5; s.flags.nundinaeAt = s.stats.monthsPlayed;
  expect(market()).toBe(24);
  setSceneLevel(s, 'market', 'more'); expect(market()).toBe(4);
  setSceneLevel(s, 'market', 'less'); expect(market()).toBeUndefined();
});
