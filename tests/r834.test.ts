// R834: what the hunter of the seventh round found, and must not come back.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { pickGuardian } from '../src/engine/childState';
import { creditorsMonthly, lenders } from '../src/engine/creditors';
import { absMonth } from '../src/engine/courts';
import { marriageCandidates, matchBar, playerDies } from '../src/engine/family';
import { tiroPatronusMonthly, TIRO_END } from '../src/engine/tiroPatronus';
import { byHand, weightOf } from '../src/engine/quies';
import { noteTold } from '../src/engine/exteri';
import { choiceVoice, pastVoice } from '../src/engine/annalVoice';
import { houseHasMasks, player, wearsPurple } from '../src/engine/util';
import { readChoice } from '../src/ui/facts';
import { PUERITIA, type Boy } from '../src/data/pueritia';
import type { GameState } from '../src/engine/types';

const game = (scenario: string, background: string, seed = 11): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: background as never, seed, scenario });
  s.pending = []; s.player.inRome = true;
  return s;
};
/** The head of the house dies, and a son of that age has it. */
function inherits(s: GameState, years: number): void {
  const pc = player(s); pc.birthYear = s.year - 60;
  const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - years, nomen: pc.nomen, fatherId: pc.id });
  pc.childrenIds.push(son.id); playerDies(s, 'of a fever');
}

describe('a boy and his guardian', () => {
  it('is never the ward of the man on the throne', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const s = game('trajan', 'plebs', seed); inherits(s, 8);
      const g = pickGuardian(s); if (g) expect(wearsPurple(s, g)).toBe(false);
    }
  });
  it('arranges no weddings, has finished no school, and keeps none of his father\'s patrons', () => {
    const s = game('gracchi', 'novus'); s.sflags.tiroPatron = 'x'; s.sflags.tiroOf = s.playerId; s.flags.tiroDone = 1;
    for (const p of Object.values(s.people)) if (p.familyId === s.playerFamilyId) p.stats.learning = 9;
    inherits(s, 6); player(s).stats.learning = 9;
    expect(matchBar(s, s.playerId)).toMatch(/not of age/);
    expect(s.player.diplomas ?? []).toEqual([]);
    tiroPatronusMonthly(s);
    expect(s.sflags.tiroPatron).toBeUndefined(); expect(s.flags.tiroDone).toBeUndefined();
  });
  it('does not speak from the Rostra at six', () => {
    const s = game('gracchi', 'novus'); s.player.money = 50_000; inherits(s, 6); s.player.inRome = true; s.player.money = 50_000;
    expect(EVENTS.death_in_family.options[1].blocked!(s, { rel: 'uncle', name: 'Marcus', age: 50 })).toMatch(/too young/);
  });
});

describe('a loan', () => {
  const borrower = (): { s: GameState; id: string } => {
    for (let seed = 1; seed < 40; seed++) {
      const s = game('gracchi', 'novus', seed); player(s).dignitas = 60; s.player.actionsLeft = 9; const l = lenders(s)[0]; if (!l) continue;
      s.player.debts = [{ personId: l.id, amount: 60_000, due: absMonth(s) + 12, at: absMonth(s) }];
      return { s, id: l.id };
    }
    throw new Error('nobody lends');
  };
  it('is owed to the heir when the lender dies', () => {
    const { s, id } = borrower(), dead = s.people[id]; dead.alive = false;
    const heirs = Object.values(s.people).filter((p) => p.alive && p.familyId === dead.familyId && p.gender === 'm');
    if (!heirs.length) heirs.push(makePerson(s, { familyId: dead.familyId, gender: 'm', birthYear: s.year - 30, nomen: dead.nomen }));
    creditorsMonthly(s);
    expect(s.player.debts!.length).toBe(1); expect(s.people[s.player.debts![0].personId].alive).toBe(true);
    expect(s.people[s.player.debts![0].personId].familyId).toBe(dead.familyId); expect(s.player.debts![0].amount).toBe(60_000);
  });
  it('cannot be put off for ever: a man out of patience goes to law, and the debt stands', () => {
    const { s, id } = borrower(); const say = EVENTS.debt_due.options[2]; s.people[id].opinion = 0;
    expect(say.labelFn!(s, { pid: id })).toMatch(/three more years/); say.effect(s, { pid: id });
    s.people[id].opinion = -30; expect(say.labelFn!(s, { pid: id })).toMatch(/cannot pay/);
    const owed = s.player.debts![0].amount; say.effect(s, { pid: id });
    expect(s.player.trial?.charge).toBe('civil'); expect(s.player.debts![0].amount).toBe(owed); expect(s.player.debts![0].due).toBe(absMonth(s) + 12);
    // and the second time it is taken out of the house, and not asked for every year for ever
    s.player.money = 1_000; expect(say.hint!(s, { pid: id })).toMatch(/moneylenders/); say.effect(s, { pid: id });
    expect(s.player.debts).toEqual([]); expect(s.player.money).toBe(1_000 - owed);
  });
});

it('a patron\'s farewell is never kept back until it is lost, and is said after AD 284 too', () => {
  const s = game('gracchi', 'novus'); expect(weightOf(s, { eventId: 'tiro_graduate', ctx: {} })).toBe('great');
  const p = lenders(s)[0] ?? Object.values(s.people).find((x) => x.alive && x.senator)!;
  s.sflags.tiroPatron = p.id; s.sflags.tiroOf = s.playerId; s.year = TIRO_END; p.birthYear = s.year - 50; player(s).birthYear = s.year - 25; player(s).offices = []; delete p.currentOffice;
  tiroPatronusMonthly(s);
  expect(s.pending.some((x) => x.eventId === 'tiro_graduate')).toBe(true);
});

it('the emperor\'s house does not marry a freedman\'s son for the asking', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const s = game('trajan', 'plebs', seed), fam = s.people[s.princepsId!]?.familyId; player(s).birthYear = s.year - 30; delete player(s).spouseId;
    s.month = 6;
    for (const m of marriageCandidates(s, s.playerId)) if ((m.houseId ?? m.person.familyId) === fam) expect(m.acceptChance).toBeLessThan(0.35);
  }
});

it('a condemned man has no procession, and nobody speaks for him', () => {
  const s = game('catiline', 'novus'); player(s).exiled = true; inherits(s, 25);
  const e = s.pending.find((x) => x.eventId === 'succession')!, ev = EVENTS.succession;
  expect(ev.text(s, e.ctx)).toMatch(/dead in exile/); expect(ev.text(s, e.ctx)).not.toMatch(/winds through the Forum/);
  expect(ev.options.filter((o) => !o.hidden?.(s, e.ctx)).length).toBe(1);
  expect(() => resolveEvent(s, 0)).not.toThrow();
});

it('another man\'s office gives a house no masks', () => {
  const s = game('catiline', 'plebs'), f = s.families[s.playerFamilyId]; f.prestige = 0; f.patrician = false;
  s.player.houseHistory = ['59 BC: C. Plinius took the consul Bibulus out of the Forum when his rods were broken.', '58 BC: C. Plinius lost to the praetor over a wall.'];
  expect(houseHasMasks(s)).toBe(false);
  s.player.houseHistory.push('50 BC: C. Plinius was elected Aedile.'); expect(houseHasMasks(s)).toBe(true);
});

it('the record abroad says "your father" of your father\'s years', () => {
  const s = game('gracchi', 'novus'), y = s.year; inherits(s, 20);
  expect(noteTold(s, { y, t: 'saw his cousin throw you' })).toBe('saw his cousin throw your father');
  expect(noteTold(s, { y: y + 5, t: 'saw his cousin throw you' })).toBe('saw his cousin throw you');
});

describe('words', () => {
  const t = (greek: string): Boy => ({ n: 'Lucius', y: -150, a: 9, hall: false, xn: false, mo: true, home: 'x', foe: 'V', pal: 'P', bro: 'b', man: 'm', greek, g: 'g', honest: true, did: () => undefined, regard: 0 });
  it('the short telling keeps the Greek\'s own name', () => {
    for (const id of ['greek1', 'greek3']) { const say = byHand(`pue_${id}`, PUERITIA.find((d) => d.id === id)!.beat(t('Dorus')).text)!; expect(say).toMatch(/Dorus/); expect(say).not.toMatch(/Lysis/); }
  });
  it('and whoever is at home when there is no mother', () => {
    const say = (id: string, b: Boy): string => byHand(`pue_${id}`, PUERITIA.find((d) => d.id === id)!.beat(b).text)!;
    const alone = { ...t('Dorus'), mo: false, home: 'the woman next door' };
    expect(say('cat', alone)).toMatch(/The woman next door looks at the cat/); expect(say('cat', { ...alone, mo: true, home: 'your mother' })).toMatch(/Your mother looks at the cat/);
    expect(say('measure', alone)).toMatch(/He is asking you/); expect(say('measure', t('Dorus'))).toMatch(/Your mother is asking/);
  });
  it('the annals know a surname from a verb, and a raid from a noun', () => {
    expect(choiceVoice('Ask P. Licinius Crassus Dives to give the laudatio.', 'Marcus')).toBe('Marcus asked P. Licinius Crassus Dives to give the laudatio.');
    expect(pastVoice('Heruli and Goths sail out of the Black Sea in hundreds of boats and raid Byzantium.', 'Marcus')).toMatch(/and raided Byzantium/);
  });
  it('each side of a chance has a name that says something, and one coin is a sum', () => {
    const f = readChoice('35%: dignitas +2; otherwise it does not', 'words')[0]; expect('fork' in f && f.fork.otherName).toBe('It fails');
    const g = readChoice('70%: +90 denarii, and it does not end there; otherwise +90 denarii, and it does not end there', 'words')[0]; expect('fork' in g).toBe(false); expect(JSON.stringify(g)).toMatch(/90/); // both sides say the same: there is no chance to show (R835)
    expect(readChoice('−1 denarius', 'words')).toEqual([{ facts: [{ label: 'Money', value: '−1 denarius', cls: 'down' }] }]);
  });
});
