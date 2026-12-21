// R430: one record of the people your house knows abroad (engine/exteri.ts; GameState.exteri, save version 15).
import { it, expect } from 'vitest';
import '../src/engine/game';
import { migrate } from '../src/engine/game';
import { SAVE_VERSION, createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { EXTERI_NOTES, describeExterus, exterKey, exteriOf, exterus, friendRecord, isHouseFriend, knowExterus, noteExterus, plainName } from '../src/engine/exteri';
import { foreignOf } from '../src/engine/foreignState';

const game = (sc: string, bg = 'patrician', seed = 1) => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: bg, seed, scenario: sc } as never);

it('the inherited friend is a record from the first day, and every guest-friend made later has one', () => {
  let seen = 0;
  for (const sc of ['hannibal', 'gracchi', 'social', 'catiline', 'nero', 'trajan', 'decius', 'constantine']) {
    for (const bg of ['patrician', 'nobilis', 'novus', 'provincial']) {
      const s = game(sc, bg);
      for (const [power, f] of Object.entries(s.foreign ?? {})) {
        if (!f.friend) continue;
        seen++;
        const x = exterus(s, power, f.friend)!;
        expect(x, `${sc}/${bg} ${power}`).toBeDefined();
        expect(x.role).toBe('friend');
        expect(x.since).toBe(s.year);
        expect(x.by).toBe(s.playerId);
        expect(x.notes[0].t).toMatch(/old tie/);
      }
    }
  }
  expect(seen).toBeGreaterThan(5);
  // the court's guest-friend sworn at his own court (abroad_hospes)
  const s = game('gracchi', 'nobilis');
  s.foreign!.numidia ??= { attitude: 30, might: 50 };
  delete s.foreign!.numidia.friend;
  EVENTS.abroad_hospes.options[0].effect(s, { pid: 'numidia', name: 'Gauda' });
  const g = exterus(s, 'numidia', 'Gauda')!;
  expect(g.role).toBe('friend');
  expect(g.token).toBe(true);
  expect(isHouseFriend(s, 'numidia', 'Gauda')).toBe(true);
});

it('a record is made once and kept: its notes, its moves, its name without a title', () => {
  const s = game('gracchi');
  const a = knowExterus(s, 'pontus', 'King Mithridates V', 'king', { note: 'sent a gift' });
  expect(a.name).toBe('Mithridates V');
  expect(exterKey('pontus', 'King Mithridates V')).toBe('pontus|Mithridates V');
  expect(plainName('Queen Cleopatra')).toBe('Cleopatra');
  const b = knowExterus(s, 'pontus', 'Mithridates V', 'go', { at: 'house' });
  expect(b).toBe(a);
  expect(b.role).toBe('king'); // the first way of knowing him stays
  expect(b.at).toBe('house');
  knowExterus(s, 'pontus', 'Mithridates V', 'go', { at: 'home' });
  expect(b.at).toBeUndefined();
  for (let i = 0; i < 12; i++) noteExterus(s, b, `note ${i}`);
  expect(b.notes.length).toBe(EXTERI_NOTES);
  expect(b.notes[b.notes.length - 1].t).toBe('note 11');
  knowExterus(s, 'pontus', 'Mithridates V', 'go', { at: 'dead' });
  expect(exteriOf(s, 'pontus').some((x) => x.name === 'Mithridates V')).toBe(false);
  expect(describeExterus(s, b)).toMatch(/^Mithridates V, a king your house knows, of the men of Pontus|^Mithridates V, a king your house knows, of /);
});

it('the court friend read without a record stores nothing, and an old save gains records for its friends', () => {
  const s = game('gracchi', 'novus');
  const f = foreignOf(s, 'armenia');
  f.friend = 'King Artavasdes I';
  const before = JSON.stringify(s.exteri ?? {});
  const r = friendRecord(s, 'armenia')!;
  expect(r.name).toBe('Artavasdes I');
  expect(r.role).toBe('king');
  expect(JSON.stringify(s.exteri ?? {})).toBe(before);
  // a v14 save
  const old = JSON.parse(JSON.stringify(s));
  old.version = 14;
  delete old.exteri;
  const m = migrate(old);
  expect(m.version).toBe(SAVE_VERSION);
  expect(SAVE_VERSION).toBeGreaterThanOrEqual(15); // v15 brought the records; later versions keep them (R463: v16)
  expect(m.exteri!['armenia|Artavasdes I'].role).toBe('king');
});
