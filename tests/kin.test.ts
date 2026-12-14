import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { takeDecision } from '../src/engine/decisions';
import { kinElectionParts, kinsfolk, kinYearly } from '../src/engine/kinState';
import { kinTie } from '../src/engine/family';
import { age, player } from '../src/engine/util';

/** A married man of 30 with a father-in-law (a senator) and a brother-in-law in another house. */
function married(seed = 21) {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed });
  s.pending = [];
  const pc = player(s);
  pc.birthYear = s.year - 30;
  s.player.money = 50_000;
  const fam = Object.values(s.families).find((f) => !f.isPlayer && f.prestige >= 20)!;
  const fil = makePerson(s, { familyId: fam.id, gender: 'm', birthYear: s.year - 58, nomen: fam.nomen, faction: 'moderates' });
  fil.senator = true;
  const wife = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 22, nomen: fam.nomen, faction: 'moderates', fatherId: fil.id });
  const bil = makePerson(s, { familyId: fam.id, gender: 'm', birthYear: s.year - 26, nomen: fam.nomen, faction: 'moderates', fatherId: fil.id });
  fil.childrenIds.push(wife.id, bil.id);
  pc.spouseId = wife.id; wife.spouseId = pc.id;
  return { s, fil, wife, bil, fam };
}

it('in-laws are kin across houses', () => {
  const { s, fil, bil } = married();
  expect(kinTie(s, fil)).toBe('father-in-law');
  expect(kinTie(s, bil)).toBe('brother-in-law');
  expect(kinsfolk(s, { outside: true }).map((p) => p.id)).toEqual(expect.arrayContaining([fil.id, bil.id]));
});

it('kin in the Senate canvass for a man they like and against one they hate', () => {
  const { s, fil } = married();
  fil.opinion = 50;
  expect(kinElectionParts(s).some(([l, v]) => /canvass/.test(l) && v > 0)).toBe(true);
  fil.opinion = -50;
  expect(kinElectionParts(s).some(([l, v]) => /against/.test(l) && v < 0)).toBe(true);
});

it('every kin event resolves every option, stating what happened', () => {
  const ids = ['kin_loan', 'kin_post', 'kin_son_command', 'kin_feud', 'kin_trial', 'kin_canvass', 'kin_turns'];
  for (const id of ids) {
    for (let opt = 0; opt < 3; opt++) {
      const { s, fil, bil, fam } = married(30 + opt);
      const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 20, nomen: 'Vibius', faction: 'moderates', fatherId: s.playerId });
      player(s).childrenIds.push(son.id);
      s.player.candidacy = { office: 'quaestor', year: s.year, effort: 0, spent: 0, endorsements: [] };
      fil.opinion = id === 'kin_turns' ? -50 : 50;
      const foe = Object.values(s.families).find((f) => !f.isPlayer && f.id !== fam.id)!;
      const pid = id === 'kin_son_command' ? son.id : id === 'kin_post' ? bil.id : fil.id;
      s.pending = [{ eventId: id, ctx: { pid, fam: foe.id } }];
      const before = s.pending.length;
      const out = resolveEvent(s, opt);
      if (s.pending.length === before && s.pending[0]?.eventId === id) continue; // option blocked or absent
      expect(out, `${id}#${opt}`).not.toMatch(/undefined|NaN/);
    }
  }
});

it('a loan to kin comes back in January, usually with interest', () => {
  let repaid = 0;
  for (let seed = 40; seed < 50; seed++) {
    const { s, bil } = married(seed);
    s.pending = [{ eventId: 'kin_loan', ctx: { pid: bil.id } }];
    resolveEvent(s, 1);
    const after = s.player.money;
    expect(s.flags[`kinloan_${bil.id}`]).toBeGreaterThan(0);
    kinYearly(s, []);
    expect(s.flags[`kinloan_${bil.id}`]).toBeUndefined();
    if (s.player.money > after) repaid++;
  }
  expect(repaid).toBeGreaterThanOrEqual(5);
});

it('calling on warm kin brings money or votes, and cools him a little', () => {
  const { s, fil } = married();
  fil.opinion = 80;
  const before = { money: s.player.money, infl: s.player.influence };
  const r = takeDecision(s, 'call_on_kin', fil.id);
  expect(r).not.toMatch(/undefined|NaN/);
  expect(s.player.money > before.money || s.player.influence > before.infl || /troubles/.test(r)).toBe(true);
  expect(fil.opinion).toBeLessThan(80);
  expect(age(s, player(s))).toBe(30);
});
