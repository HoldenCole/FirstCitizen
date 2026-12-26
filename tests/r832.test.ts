// R832: the second clean-up round. The day-book, once full, lost count of its own lines.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { ACTIONS } from '../src/engine/actions';
import { mattersNow } from '../src/engine/curiaDay';
import { EVENTS } from '../src/engine/events';
import { killPerson } from '../src/engine/family';
import { maybeHitch } from '../src/engine/games';
import { scenePlace } from '../src/engine/place';
import { oneOpinion } from '../src/engine/sessions';
import { ACTION_WORDS, CALLING_WORDS } from '../src/data/periodWords';
import { consulsLine } from '../src/engine/annals';
import { createNewGame } from '../src/engine/newgame';
import { endMonth } from '../src/engine/turn';
import type { GameState } from '../src/engine/types';
import { log, trimLog } from '../src/engine/util';

const game = (seed: number, scenario = 'gracchi'): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', background: 'nobilis', seed, scenario, startAge: 30 } as never);

describe('a day-book that is full', () => {
  it('keeps the consuls of the year in which the game began', () => {
    const s = game(3), was = consulsLine(s, s.year), y = s.year;
    expect(was).toMatch(/consulship/);
    s.year += 1; for (let i = 0; i < 700; i++) log(s, `Day ${i}.`); trimLog(s); for (let i = 0; i < 5; i++) log(s, `More ${i}.`); trimLog(s);
    expect(s.log.length).toBeLessThanOrEqual(601); expect(consulsLine(s, y)).toBe(was);
  });
  it('is not cut while a scene is being told, only as a month begins', () => {
    const s = game(4); while (s.log.length < 600) log(s, 'A day.');
    const first = s.log[0], days = () => s.log.filter((x) => x.text === 'A day.').length, was = days();
    for (let i = 0; i < 20; i++) log(s, 'One line more.'); expect(s.log[0]).toBe(first); expect(s.log.length).toBeGreaterThan(600);
    s.pending = []; endMonth(s); expect(days()).toBeLessThan(was);
  });
});
describe('prices', () => {
  it('no edict of 301 is quoted in 250', () => {
    for (const w of [ACTION_WORDS.study_rhetoric.tetrarchy, CALLING_WORDS.teacher.tetrarchy, CALLING_WORDS.advocate.tetrarchy]) expect(JSON.stringify(w)).not.toMatch(/301/);
  });
});

describe('what is told is what happened', () => {
  it('an evening with two gains tells one figure', () => {
    expect(oneOpinion('She laughs. Her opinion +8.', 'You talk of the well. Her opinion +3, stress −3.')).toBe('She laughs. Her opinion +11.\n\nYou talk of the well. Stress −3.');
    expect(oneOpinion('She is silent. Her opinion −5.', 'Nothing more is said, her opinion +3')).toMatch(/Her opinion −2\./);
    expect(oneOpinion('She is asleep.', 'Her opinion +3.')).toBe('She is asleep.\n\nHer opinion +3.');
  });
  it('a brother who falls in a battle does not die at dinner', () => {
    const s = game(6), me = s.people[s.playerId], b = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId === me.familyId && p.id !== me.id)!;
    expect(b).toBeTruthy(); s.pending = []; killPerson(s, b, ', killed in battle against the Numantines');
    const pe = s.pending.find((x) => x.eventId === 'contub_kin')!; expect(pe).toBeTruthy();
    expect(EVENTS.contub_kin.text(s, pe.ctx)).toMatch(/killed in battle against the Numantines/); expect(EVENTS.contub_kin.text(s, pe.ctx)).not.toMatch(/fever|last breath|atrium/);
  });
  it('the same thing does not go wrong at the games twice in four years', () => {
    const s = game(7), seen: string[] = []; for (let i = 0; i < 40; i++) { s.pending = []; s.stats.monthsPlayed += 1; maybeHitch(s, 'munus', 5000); for (const x of s.pending) seen.push(String(x.ctx.hitch)); }
    expect(new Set(seen).size).toBe(seen.length); expect(seen.length).toBeGreaterThan(0);
  });
  it('a ship is at sea', () => { expect(scenePlace(game(8), 'fo_navis_chest').where).toBe('at sea'); });
});
describe('a man who is Caesar', () => {
  const s = game(9, 'trajan'); s.princepsId = s.playerId;
  it('is not sent a deputation by himself', () => { for (let m = 0; m < 12; m++) { s.month = m; const l = mattersNow(s); expect(l.length).toBeGreaterThan(2); for (const x of l) expect(`${x.title} ${x.desc}`).not.toMatch(/Caesar/); } });
  it('commends nobody for an election that is over', () => { const a = ACTIONS.find((x) => x.id === 'commend_candidate')!; s.month = 2; expect(a.blocked?.(s) ?? '').not.toMatch(/chosen/); s.month = 9; expect(a.blocked!(s)).toMatch(/chosen/); });
  it('adds no month to a calendar that needs none', () => { const a = ACTIONS.find((x) => x.id === 'intercalate')!; expect(a.visible!(s)).toBe(false); });
});
