// Consultant review 32 fixes: G1 (the king your house raised is not halved), G8 (no Parthian gold, no unmet courts),
// G9 (no repetundae before 149 BC), G13 (the king's gold at a plan of 0; Brogitarus in his own years).
import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { successions } from '../src/engine/foreign';
import { foreignOf, rulerNow } from '../src/engine/foreignState';
import { knowExterus } from '../src/engine/exteri';
import { courts, goldCharge } from '../src/engine/regisAurum';
import { hostNames } from '../src/engine/hospites';
import { POWER_DEFS } from '../src/data/powers';
import { metRome } from '../src/data/firstContact';
import { log } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const game = (sc: string, bg = 'nobilis', seed = 2) => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: bg, seed, scenario: sc } as never);
/** 175 BC, every court's ruler already announced but the Seleucids' (so successions tells only theirs). */
function at175(sc = 'hannibal'): GameState {
  const s = game(sc);
  s.year = -175; s.month = 0;
  for (const id of Object.keys(s.foreign ?? {})) { const r = rulerNow(s, id); if (r) s.foreign![id].rulerSeen = r; }
  return s;
}

it('G1: a new king your house knows keeps his court\'s regard; a told accession takes the halving into its own line', () => {
  const s = at175();
  const now = rulerNow(s, 'seleucids')!;
  expect(now).toBe('Antiochus IV');
  const f = foreignOf(s, 'seleucids');
  f.you = 35; f.rulerSeen = 'Seleucus IV';
  knowExterus(s, 'seleucids', 'Antiochus IV', 'prince', { note: 'took his throne' });
  successions(s);
  expect(f.you).toBe(35);
  expect(f.rulerSeen).toBe('Antiochus IV');
  expect(s.log.some((e) => /owes you nothing/.test(e.text))).toBe(false);
  // a stranger on the throne: halved, as before
  const t = at175();
  const g = foreignOf(t, 'seleucids');
  g.you = 36; g.rulerSeen = 'Seleucus IV';
  successions(t);
  expect(g.you).toBe(18);
  expect(t.log[t.log.length - 1].text).toMatch(/owes you nothing for the friendship of the last reign: their regard for you falls from 36 to 18/);
  // the client king's end already told this month (kings.ts): one line, not two
  const u = at175();
  const h = foreignOf(u, 'seleucids');
  h.you = 30; h.rulerSeen = 'Seleucus IV';
  log(u, 'King Seleucus IV of Syria reigns no longer. Antiochus IV holds his throne, and owes you nothing: no more gifts each January, and no cavalry.', 'politics');
  const n = u.log.length;
  successions(u);
  expect(u.log.length).toBe(n);
  expect(u.log[n - 1].text).toMatch(/holds his throne.*His court's regard for you falls from 30 to 15\.$/);
});

it('G8 and G9: only kingdoms Rome has met send gold, and the charge before 149 BC is the people\'s, not the extortion court\'s', () => {
  const s = game('gracchi');
  s.year = -109;
  expect(courts(s)).not.toContain('parthia');
  expect(courts(s).length).toBeGreaterThan(0);
  for (const id of courts(s)) { expect(POWER_DEFS[id].kind).toBe('kingdom'); expect(metRome(s, id)).toBe(true); }
  s.year = -60;
  expect(courts(s)).not.toContain('parthia'); // the King of Kings never sues a senator for the Senate's leave
  const old = game('hannibal');
  old.year = -189;
  expect(goldCharge(old)).toBe('peculatus');
  old.year = -149;
  expect(goldCharge(old)).toBe('repetundae');
  old.year = -189;
  const take = EVENTS.regis_aurum.options[1];
  const ctx = { fam: 'none', pid: 'pergamon', suit: 0 };
  expect(take.hint!(old, ctx)).toMatch(/peculatus\), as the Petillii charged the Scipios over King Antiochus' gold/);
  expect(take.hint!(old, ctx)).toMatch(/the court's regard for you/);
  old.year = -120;
  expect(take.hint!(old, ctx)).toMatch(/\(repetundae\)/);
});

it('G13: Brogitarus serves only in his own years, and a rival\'s plan at 0 is not shown falling', () => {
  const s = game('gracchi');
  s.year = -122;
  expect(hostNames(s, 'galatians')).not.toContain('Brogitarus');
  expect(hostNames(s, 'galatians').length).toBeGreaterThan(0);
  s.year = -60;
  expect(hostNames(s, 'galatians')).toContain('Brogitarus');
  // the scene's text and the expose hint at a plan of 0
  const r = game('social');
  const rival = (r.rivals ?? [])[0];
  if (rival) {
    rival.progress = 0;
    const ctx = { fam: rival.famId, pid: 'pontus', suit: 1 };
    expect(EVENTS.regis_aurum.options[0].hint!(r, ctx)).not.toMatch(/0 → 0/);
  }
});
