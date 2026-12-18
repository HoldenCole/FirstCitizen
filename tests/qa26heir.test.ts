import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { currentHeir, heirCandidates, lastHeirInPower, playerDies, willHeir } from '../src/engine/family';
import { DECISIONS } from '../src/engine/decisions';
import { EVENTS } from '../src/engine/events';
import { player } from '../src/engine/util';
import type { GameState, Person } from '../src/engine/types';

/** A house of one father and two grown sons, no brothers, nephews or cousins. */
function house(): { s: GameState; sons: Person[] } {
  const s = createNewGame({ praenomen: 'Lucius', nomen: 'Aemilius', background: 'nobilis', seed: 261, scenario: 'gracchi' });
  const pc = player(s);
  for (const p of Object.values(s.people)) if (p.familyId === s.playerFamilyId && p.id !== pc.id) p.alive = false;
  pc.childrenIds = []; s.player.heirId = undefined;
  const sons = [24, 20].map((a, i) => {
    const p = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - a, birthMonth: 0, nomen: 'Aemilius', praenomen: ['Quintus', 'Marcus'][i], fatherId: pc.id, opinion: 30 });
    pc.childrenIds.push(p.id);
    return p;
  });
  return { s, sons };
}

const emancipate = (s: GameState, id: string) => DECISIONS.find((d) => d.id === 'emancipate')!.run(s, id);

it('freeing one son of two leaves the other the heir, and only the last is warned', () => {
  const { s, sons: [elder, younger] } = house();
  expect(currentHeir(s)?.id).toBe(elder.id);
  expect(lastHeirInPower(s, elder.id)).toBe(false);
  const picker = DECISIONS.find((d) => d.id === 'emancipate')!.arg!;
  const detail = (id: string) => (picker.options(s) as { value: string; detail?: string }[]).find((o) => o.value === id)!.detail ?? '';
  expect(detail(elder.id)).not.toContain('only heir');
  const text = emancipate(s, elder.id);
  expect(text).not.toContain('only your will');
  expect(currentHeir(s)?.id).toBe(younger.id);
  // now the younger is the last one in your power: the picker says so before you free him
  expect(lastHeirInPower(s, younger.id)).toBe(true);
  expect(detail(younger.id)).toContain('He is your only heir');
});

it('a house whose sons were all emancipated passes by will to the eldest, not into silence', () => {
  const { s, sons: [elder, younger] } = house();
  emancipate(s, younger.id);
  const last = emancipate(s, elder.id);
  expect(last).toContain('only your will can name him');
  expect(heirCandidates(s)).toHaveLength(0);
  expect(willHeir(s)?.id).toBe(elder.id);
  expect(currentHeir(s)?.id).toBe(elder.id);
  playerDies(s, 'in his sleep');
  expect(s.gameOver).toBeUndefined();
  expect(s.playerId).toBe(elder.id);
  expect(s.flags[`emancipated_${elder.id}`]).toBeUndefined();
  expect(s.log.some((l) => l.text.includes('his will names') && l.text.includes('the son he emancipated'))).toBe(true);
});

it('a house with no son at all still ends', () => {
  const { s, sons } = house();
  for (const p of sons) p.alive = false;
  expect(currentHeir(s)).toBeUndefined();
  playerDies(s, 'in his sleep');
  expect(s.gameOver?.reason).toContain('without an heir');
});

it('the freedwoman scene warns before it frees the last son, and its hint needs no son to read', () => {
  const { s, sons: [elder, younger] } = house();
  const opt = EVENTS.son_freedwoman.options[2];
  expect(opt.hint!(s, {})).toContain('his opinion +25');
  expect(opt.hint!(s, { pid: younger.id })).not.toContain('only heir');
  emancipate(s, elder.id);
  expect(opt.hint!(s, { pid: younger.id })).toContain('he is your only heir');
});
