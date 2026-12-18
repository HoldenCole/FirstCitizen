// A Roman house names its eldest son for his father. When the head of a great house dies and his heir bears the same
// name, the death line says so, or the son's next deed reads like a dead man's (QA reading 4).
import { expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { killPerson } from '../src/engine/family';
import { shortName } from '../src/engine/util';

it('the death of a house head names his namesake heir', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 19, scenario: 'catiline' });
  const fam = Object.values(s.families).find((f) => !f.isPlayer && f.headId && s.people[f.headId]?.alive && s.people[f.headId].gender === 'm')!;
  const head = s.people[fam.headId!];
  for (const id of head.childrenIds) { const c = s.people[id]; if (c) c.alive = false; }
  const son = makePerson(s, { familyId: fam.id, gender: 'm', birthYear: s.year - 24, birthMonth: 0, praenomen: head.praenomen, nomen: head.nomen, cognomen: head.cognomen, fatherId: head.id });
  head.childrenIds.push(son.id);
  son.praenomen = head.praenomen; // makePerson may give a younger son a name of his own
  expect(shortName(son)).toBe(shortName(head));
  killPerson(s, head);
  expect(fam.headId).toBe(son.id);
  const line = s.log[s.log.length - 1].text;
  expect(line).toContain(`${shortName(head)} has died.`);
  expect(line).toMatch(/His son of the same name, 24 years old, now leads the /);
});
