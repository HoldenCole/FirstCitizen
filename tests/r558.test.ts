import { expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { HABIT_SCENES, habitOf, runHabits } from '../src/engine/habits';
import { setSceneLevel } from '../src/engine/sceneRules';
import { electionEveMonthly } from '../src/engine/electionEve';
import { ELECTION_MONTH } from '../src/data/offices';
import { performAction } from '../src/engine/actions';
import type { GameState } from '../src/engine/types';

const game = (scenario = 'gracchi', seed = 5): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario });
  s.people[s.playerId].birthYear = s.year - 31; delete s.sflags.ward; s.pending = []; s.player.inRome = true;
  return s;
};
const omen = (s: GameState) => { s.pending.push({ eventId: 'omen', ctx: { o: 0 } }); };
const ask = (s: GameState, opt: number) => { omen(s); resolveEvent(s, opt); };

it('every scene a household can answer is a scene', () => { for (const id of HABIT_SCENES) expect(EVENTS[id], id).toBeTruthy(); });

it('two like answers, and the third is given for him, and written down; the sixth is asked again', () => {
  const s = game();
  s.player.money = 50000;
  ask(s, 2); omen(s);
  expect(habitOf(s, s.pending[0])).toBeUndefined();
  resolveEvent(s, 2);
  for (let i = 0; i < 3; i++) {
    omen(s); runHabits(s);
    expect(s.pending).toHaveLength(0);
    expect(s.log[s.log.length - 1].text).toMatch(/^An Omen, as you always answer it: It is weather/);
  }
  omen(s); runHabits(s);
  expect(s.pending).toHaveLength(1);
  resolveEvent(s, 0); // a different answer breaks the habit
  omen(s); runHabits(s);
  expect(s.pending).toHaveLength(1);
});

it('what waits behind another scene is still there after, and the answer must be open to him', () => {
  const s = game();
  s.player.money = 50000;
  ask(s, 0); ask(s, 0);
  s.pending.push({ eventId: 'street_gang', ctx: {} }); omen(s);
  runHabits(s);
  expect(s.pending.map((p) => p.eventId)).toEqual(['street_gang']);
  s.pending = []; omen(s);
  setSceneLevel(s, 'habits', 'more');
  runHabits(s);
  expect(s.pending).toHaveLength(1);
});

it('a race nothing could save is one line, not a scene', () => {
  const s = game('social', 41);
  s.player.popularity = 0; s.people[s.playerId].dignitas = 0; s.player.influence = 0; s.player.clients = 0; s.flags.eveSeen = 1;
  s.player.candidacy = { office: 'consul', year: s.year, effort: 0, spent: 0, endorsements: [] };
  s.month = ELECTION_MONTH - 1;
  electionEveMonthly(s);
  expect(s.pending.some((p) => p.eventId === 'polling_day')).toBe(false);
  expect(s.log[s.log.length - 1].text).toMatch(/consulship|Polling day/);
});

it('the tribune who forbade the last bill is known again within his year, and can be shamed or bargained with', () => {
  const s = game();
  const law = 'lex_tabellaria', bill = () => { s.senate.motion = { id: 'm', kind: 'law', title: 't', lawId: law, proposerId: s.playerId } as never; s.pending = [{ eventId: 'tribune_veto', ctx: { law } }]; };
  bill();
  expect(EVENTS.tribune_veto.text(s, { law })).not.toMatch(/same tribune/);
  resolveEvent(s, 5);
  expect(s.senate.motion!.vetoed).toBeFalsy();
  bill();
  expect(EVENTS.tribune_veto.text(s, { law })).toMatch(/same tribune as last time\. You struck out a clause/);
  resolveEvent(s, 0);
  expect(s.senate.motion!.vetoed).toBe(true);
  s.year++;
  expect(EVENTS.tribune_veto.text(s, { law })).not.toMatch(/same tribune/);
});

it('three months\' work in one month are three different lines', () => {
  const s = game('trajan');
  s.player.post = { id: 'praef_coh', province: 'moesia', until: s.year + 2, merit: 40 } as never;
  s.player.inRome = false; s.player.actionsLeft = 3;
  const said = [0, 1, 2].map(() => performAction(s, 'post_duty').split(/Merit|Your record/)[0]);
  expect(new Set(said).size).toBe(3);
});
