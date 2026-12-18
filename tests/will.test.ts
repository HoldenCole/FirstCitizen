import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { takeDecision } from '../src/engine/decisions';
import { heirCandidates, playerDies } from '../src/engine/family';
import { makePerson } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';

function father(): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 9, scenario: 'social' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 60;
  for (const by of [30, 26]) {
    const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - by, nomen: pc.nomen });
    son.fatherId = pc.id;
    s.people[son.id] = son;
  }
  s.player.money = 200_000;
  s.pending = [];
  return s;
}

it('a disinherited son hates you now and contests the will after your death', () => {
  const s = father();
  const [elder, younger] = heirCandidates(s);
  expect(elder && younger).toBeTruthy();
  s.player.heirId = elder.id;
  const before = younger.opinion;
  takeDecision(s, 'make_will', `disinherit:${younger.id}`);
  expect(younger.opinion).toBeLessThan(before);
  playerDies(s, 'of a fever');
  expect(s.playerId).toBe(elder.id);
  const ev = s.pending.find((e) => e.eventId === 'will_contested');
  expect(ev).toBeTruthy();
  const money = s.player.money;
  s.pending = [ev!];
  resolveEvent(s, 1);
  expect(s.player.money).toBeLessThan(money);
});

it('a legacy to a friend is paid at death and his house remembers', () => {
  const s = father();
  const friend = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  friend.opinion = 50;
  const rel = s.families[friend.familyId].relation;
  takeDecision(s, 'make_will', `legacy:${friend.id}`);
  expect(s.sflags.willLegacies).toContain(friend.id);
  playerDies(s, 'of old age');
  expect(s.families[friend.familyId].relation).toBe(rel + 10);
  expect(s.sflags.willLegacies).toBeUndefined();
});

it('the funeral offers a choice of laudatio and games', () => {
  const s = father();
  playerDies(s, 'of old age');
  const ev = s.pending.find((e) => e.eventId === 'succession')!;
  s.pending = [ev];
  const pop = s.player.popularity;
  resolveEvent(s, 3);
  expect(s.player.popularity).toBeGreaterThan(pop);
});

it('a childless old man with no friendly house can buy an adoption', () => {
  const s = createNewGame({ praenomen: 'Lucius', nomen: 'Aemilius', background: 'nobilis', seed: 11, scenario: 'social' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 58;
  for (const p of Object.values(s.people)) if (p.familyId === s.playerFamilyId && p.id !== pc.id && p.gender === 'm') p.alive = false;
  for (const f of Object.values(s.families)) if (!f.isPlayer) f.relation = 0;
  s.player.money = 100_000;
  const cand = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && s.families[p.familyId].headId !== p.id && s.year - p.birthYear >= 14 && s.year - p.birthYear <= 30)!;
  s.pending = [];
  takeDecision(s, 'adopt_bought', cand.id);
  expect(heirCandidates(s).some((h) => h.id === cand.id)).toBe(true);
});
