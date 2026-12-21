import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { currentHeir, playerDies } from '../src/engine/family';
import { eligiblePosts } from '../src/engine/imperial';
import { inaugurate } from '../src/engine/elections';
import { factionName, eraFactionWords } from '../src/engine/factionNames';
import { join } from '../src/engine/effects';
import { acquaintanceLines } from '../src/engine/acquaintances';
import { age, ownTriumphs, yearLabel } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const withHeir = (scenario = 'social', seed = 5): GameState => {
  for (let k = seed; k < seed + 40; k++) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: k, scenario });
    if (currentHeir(s)) return s;
  }
  throw new Error('no game with an heir');
};

it('the dead man\'s queued business does not pass to his heir; news of the family does', () => {
  const s = withHeir();
  s.pending = [{ eventId: 'triumph_request', ctx: {} }, { eventId: 'death_in_family', ctx: { name: 'x', rel: 'cousin' } }];
  playerDies(s, 'of a fever');
  const ids = s.pending.map((e) => e.eventId);
  expect(ids).not.toContain('triumph_request');
  expect(ids).toContain('death_in_family');
  // his last scene (a deathbed or a few lines, engine/valetudo.ts, R528) comes first, then the funeral
  expect(ids[0]).toBe('mors_lectus');
  expect(ids[1]).toBe('succession');
});

it('triumphs and crowns are each man\'s own: the heir starts with none', () => {
  const s = withHeir();
  const father = s.people[s.playerId];
  s.player.triumphs = 2;
  s.flags[`triumphs_${father.id}`] = 2;
  s.player.decorations = ['civica'];
  expect(ownTriumphs(s)).toBe(2);
  playerDies(s, 'of a fever');
  expect(ownTriumphs(s)).toBe(0);
  expect(s.player.decorations).toEqual([]);
  const succ = s.pending.find((e) => e.eventId === 'succession')!;
  expect(String(succ.ctx.crowns)).toBe('civica');
  const text = EVENTS.succession.text(s, succ.ctx);
  expect(text).toMatch(/triumphed 2 times/);
  expect(text).toMatch(/oak-leaf crown/);
  // a boy does not give the speech himself
  if (age(s, s.people[s.playerId]) < 14) expect(text).toMatch(/speaking for the boy/);
});

it('an old save counts a man\'s triumphs from the chronicle, by his name and his years', () => {
  const s = withHeir();
  const pc = s.people[s.playerId];
  const y = pc.birthYear + 35;
  s.player.houseHistory.push(`${yearLabel(y)}: ${pc.praenomen.charAt(0)}. ${pc.nomen} celebrated a triumph.`);
  s.player.houseHistory.push(`${yearLabel(pc.birthYear - 10)}: ${pc.praenomen.charAt(0)}. ${pc.nomen} celebrated a triumph.`); // his grandfather, before he was born
  expect(ownTriumphs(s)).toBe(1);
});

it('no boy is offered a post in Caesar\'s service', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'novus', seed: 3, scenario: 'trajan' });
  const pc = s.people[s.playerId];
  s.flags.equestrian = 1;
  pc.birthYear = s.year - 13;
  expect(eligiblePosts(s)).toEqual([]);
  pc.birthYear = s.year - 22;
  expect(eligiblePosts(s).some((p) => p.id === 'procurator')).toBe(false);
});

it('under the emperors the chief priesthood goes with the throne, not to the tribes', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'novus', seed: 3, scenario: 'trajan' });
  s.magistrates.pontifex_maximus = [];
  inaugurate(s);
  expect(s.magistrates.pontifex_maximus).toEqual([s.princepsId]);
  expect(s.log.some((l) => /tribes elect/.test(l.text))).toBe(false);
});

it('a civil war for the throne keeps the imperial bloc names', () => {
  expect(factionName({ era: 'civil_war', year: 312, sflags: {} }, 'optimates')).toBe('Traditionalists');
  expect(factionName({ era: 'civil_war', year: -49, sflags: {} }, 'optimates')).toBe('Optimates');
  expect(eraFactionWords({ era: 'civil_war', year: -10, sflags: { cwFromPrincipate: '1' } }, 'Optimates +10; populares −5')).toBe('Traditionalists +10; courtiers −5');
});

it('after a bracket a capital starts a new sentence', () => {
  expect(join('Drill (no improvement this time)', "Officers' regard +2")).toBe("Drill (no improvement this time). Officers' regard +2");
  expect(join('You win (your chance +5%)', 'the jury murmurs')).toBe('You win (your chance +5%), the jury murmurs');
  expect(join('You win', '(your chance +5%)')).toBe('You win (your chance +5%)');
});

it('the men a father met are spoken of as his father\'s, and Church marks die with him', () => {
  const s = withHeir();
  s.player.acquaintances = [{ id: 'a1', name: 'Lucius Sextius', kind: 'client', met: s.year - 3, how: 'whose case you won', owed: 5, due: 0, by: s.playerId }];
  s.flags.churchRank = 4; s.flags.confessor = 1;
  playerDies(s, 'of a fever');
  expect(acquaintanceLines(s)[0]).toMatch(/^Lucius Sextius, whose case your (father|brother|uncle|grandfather|kinsman|son|nephew|cousin|house) won/);
  expect(s.flags.churchRank).toBeUndefined();
  expect(s.flags.confessor).toBeUndefined();
});
