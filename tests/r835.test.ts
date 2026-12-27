// R835: what the hunter of the eighth round found, and must not come back.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import '../src/ui/conquest';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { creditorsMonthly, lenders } from '../src/engine/creditors';
import { absMonth } from '../src/engine/courts';
import { playerDies } from '../src/engine/family';
import { npcGovernors } from '../src/engine/provstate';
import { openStages } from '../src/engine/stageBeats';
import { choiceVoice, pastVoice } from '../src/engine/annalVoice';
import { digestYear } from '../src/engine/annals';
import { lifeTold } from '../src/engine/lastPage';
import { fortWords } from '../src/engine/castellumWords';
import { byHand } from '../src/engine/quies';
import { atWar, general, governor } from '../src/data/fortuna/manus';
import { elder } from '../src/data/fortuna/types';
import { LAWS } from '../src/data/laws';
import { age, calledAfter, log, player } from '../src/engine/util';
import { picked } from '../src/ui/ring';
import { readChoice } from '../src/ui/facts';
import type { GameState } from '../src/engine/types';
import { championNames } from '../src/engine/provocatio';
import { whoseName } from '../src/engine/util';
import { yearBehind } from '../src/ui/accounts';
import { oldFaith } from '../src/data/fortuna/types';

const game = (scenario: string, background: string, seed = 11): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: background as never, seed, scenario });
  s.pending = []; s.player.inRome = true;
  return s;
};
const withSon = (s: GameState): void => {
  const pc = player(s); pc.birthYear = s.year - 60;
  pc.childrenIds.push(makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 25, nomen: pc.nomen, fatherId: pc.id }).id);
};

describe('a loan he goes to law over', () => {
  const sued = (): { s: GameState; id: string } => {
    for (let seed = 1; seed < 40; seed++) {
      const s = game('gracchi', 'novus', seed), l = lenders(s)[0]; if (!l) continue;
      l.opinion = -60; s.player.debts = [{ personId: l.id, amount: 60_000, due: absMonth(s), at: absMonth(s) - 36 }];
      s.pending = [{ eventId: 'debt_due', ctx: { pid: l.id } }]; resolveEvent(s, 2); s.pending = [];
      if (s.player.trial) return { s, id: l.id };
    }
    throw new Error('nobody sues');
  };
  it('is about the loan, and is not asked for again before the year is out', () => {
    const { s } = sued();
    expect(s.player.trial!.claim).toMatch(/60,000 denarii that he lent you/);
    // each step is the end of a month; the eleventh ends the year, and the page after it is the same month a year later (R837)
    for (let i = 0; i < 11; i++) { s.month++; if (s.month > 11) { s.month = 0; s.year = s.year + 1 || 1; } creditorsMonthly(s); expect(s.pending.some((e) => e.eventId === 'debt_due'), `month ${i + 1}`).toBe(i === 10); }
  });
  it('falls when he is paid', () => {
    const { s, id } = sued(); s.player.money = 100_000;
    s.pending = [{ eventId: 'debt_due', ctx: { pid: id } }]; resolveEvent(s, 0);
    expect(s.player.trial).toBeUndefined(); expect(s.player.debts).toEqual([]); expect(s.player.money).toBe(40_000);
  });
});

describe('a death', () => {
  it('does not carry out the will before the deathbed, nor offer what is in it', () => {
    const s = game('gracchi', 'novus'); withSon(s); s.player.money = 90_000; s.flags.will_people = 1;
    playerDies(s, 'of a fever');
    expect(s.pending[0].eventId).toBe('mors_lectus');
    expect(s.log.some((l) => /By his will/.test(l.text))).toBe(false);
    expect(EVENTS.mors_lectus.options[1].blocked!(s, s.pending[0].ctx)).toMatch(/already/);
    resolveEvent(s, 3);
    expect(s.log.some((l) => /By his will/.test(l.text))).toBe(true);
  });
  it('in a province does not put him in his hall in Rome that night', () => {
    for (const away of [false, true]) {
      const s = game('caesar', 'nobilis'); withSon(s); s.player.money = 90_000;
      if (away) { s.player.inRome = false; s.player.command = { province: 'africa', title: 'Proconsul', legions: 1, loyalty: 50, monthsLeft: 12 } as never; }
      playerDies(s, 'of a fever'); s.pending = s.pending.filter((e) => e.eventId === 'succession'); openStages(s);
      expect(s.pending.some((e) => e.eventId === 'stage_heir')).toBe(!away);
    }
  });
});

describe('the emperors\' world', () => {
  it('sends no senator to govern Egypt', () => {
    for (let seed = 1; seed <= 6; seed++) expect(npcGovernors(game('trajan', 'novus', seed)).aegyptus?.senator ?? false).toBe(false);
  });
  it('gives a governor without legions no soldiers\' scenes', () => {
    const s = game('constantine', 'nobilis'); s.player.inRome = false;
    s.player.command = { province: 'africa', title: 'Proconsul', legions: 0, loyalty: 0, monthsLeft: 12 } as never;
    expect(general(s)).toBe(false); expect(governor(s)).toBe(true);
    s.world.wars = []; expect(atWar(s)).toBe(false);
  });
  it('has no gladiators after 404', () => {
    const s = game('constantine', 'nobilis'), a = ACTIONS.find((x) => x.id === 'private_games')!;
    expect(a.visible!(s)).toBe(true); s.year = 440; expect(a.visible!(s)).toBe(false);
  });
});

describe('what the page says', () => {
  it('shortens every law to whole clauses', () => {
    for (const l of Object.values(LAWS)) { const t = picked(l.effectsText); expect(t, l.id).not.toMatch(/\(\s*\)|\s,|^[,;.]|[+−]|[,;:]$/); }
  });
  it('tells what a choice comes to without a mark that means nothing', () => {
    expect(JSON.stringify(readChoice('Your influence becomes −3', 'words'))).not.toMatch(/becomes −/);
  });
  it('calls an old man of the House old', () => {
    for (let seed = 1; seed <= 8; seed++) { const s = game('trajan', 'novus', seed), c = elder(-100)(s); if (c) expect(age(s, s.people[String(c.who)])).toBeGreaterThanOrEqual(58); }
  });
  it('gives a guest-friend\'s heirs each a name of his own', () => {
    expect(calledAfter('Megabates')).toBe('Megabates the Younger'); expect(calledAfter('Megabates the Younger')).toBe('Megabates the Third');
  });
  it('keeps the roof of a fort a roof', () => {
    expect(fortWords('fo_dux_bread', 'Stones are falling on the roof of your tent, and one came through.')).toBe('Stones are falling on your roof, and one came through.');
  });
  it('names the hanger-on as the long telling does', () => {
    expect(byHand('balneae_cenipeta', 'You cannot shake off Menogenes at the baths. Whichever one you choose, he is there before you.')).toMatch(/^Menogenes is always at the baths/);
  });
});

describe('the chronicle', () => {
  it('turns speech and news into the past without breaking them', () => {
    expect(choiceVoice('"He lost," you say. "Somebody does. Remember it."', 'Marcus')).toBe('“He lost,” said Marcus. “Somebody does. Remember it.”');
    expect(choiceVoice('"What key?" Then follow him.', 'Marcus')).toBe('“What key?” said Marcus, and followed him.');
    expect(pastVoice('The country of the Quadi is laid waste, and their envoys come to beg for peace.', 'Marcus')).toBe('The country of the Quadi was laid waste, and their envoys came to beg for peace.');
  });
  it('tells a friend\'s death once', () => {
    const s = game('gracchi', 'novus'), y = `${-s.year} BC`;
    s.player.houseHistory.push(`${y}: P. Sempronius Tuditanus, friend of the house for 25 years, died.`);
    log(s, 'P. Sempronius Tuditanus, your friend, has died.', 'family');
    expect(digestYear(s, s.year).filter((l) => /Tuditanus/.test(l))).toHaveLength(1);
  });
  it('remembers the provinces he governed', () => {
    const s = game('gracchi', 'novus'), pc = player(s); pc.birthYear = s.year - 50;
    s.player.houseHistory.push(`${-s.year} BC: C. Plinius returned from governing Macedonia.`);
    expect(lifeTold(s).join(' ')).toMatch(/governor of Macedonia/);
  });
});

describe('the fifth hunter, second list', () => {
  const rome = () => createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'novus' as never, seed: 5, scenario: 'gracchi' });
  it('mends the building he paid for, and says beforehand that one can be lost', () => {
    const s = rome(); s.player.money = 50_000; s.player.properties = [{ id: 'a', type: 'farm', name: '', condition: 50, boughtYear: s.year }, { id: 'b', type: 'insula', name: '', condition: 20, boughtYear: s.year }];
    const e = EVENTS.fo_mi_crack, ctx = {} as never;
    const say = String((e.options[1].hint as (s: never, c: never) => string)(s as never, ctx));
    expect(say).toMatch(/you lose the building/);
    e.options[0].effect(s, ctx);
    expect(s.player.properties.map((p) => Math.round(p.condition))).toEqual([50, 60]);
  });
  it('gives every champion a name of his own people', () => {
    expect(championNames('King Cniva of the Goths')).toContain('Respa'); expect(championNames('the Sarmatians')).toContain('Zizais');
    expect(championNames('the Gallic tribes')).toContain('Segomaros'); expect(championNames('the Palmyrenes')).toContain('Hairan');
  });
  it('writes whose debts they are', () => { expect([whoseName('D. Herennius'), whoseName('M. Cato')]).toEqual(["D. Herennius'", "M. Cato's"]); });
  it('tells the news of January once', () => {
    const s = rome(); s.log = [{ year: s.year - 1, month: 0, text: 'Vettulena has died.', kind: 'family' }, { year: s.year - 1, month: 4, text: 'Your son Marcus is born.', kind: 'family' }];
    expect(yearBehind(s, []).join()).toMatch(/Marcus/); expect(yearBehind(s, []).join()).not.toMatch(/Vettulena/);
  });
  it('asks no Christian and no captive for what he cannot do', () => {
    const s = rome(); expect(oldFaith(s)).toBe(true); s.year = 392; expect(oldFaith(s)).toBe(false);
    const c = rome(); c.princepsId = Object.keys(c.people).find((k) => k !== c.playerId && c.people[k].alive); const ctx = { pid: c.princepsId! } as never;
    expect(EVENTS.imperial_succession.valid!(c, ctx)).toBe(true); c.sflags.capt = 'x'; c.sflags.captId = c.playerId; expect(EVENTS.imperial_succession.valid!(c, ctx)).toBe(false);
  });
});
