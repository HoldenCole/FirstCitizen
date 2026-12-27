// R837: what the casual buyer of the third check met on 27 December.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { CERT_LINE, CERT_TOLD } from '../src/data/certamina';
import { FORS } from '../src/data/fortuna/index';
import { allOffers, begin, finish } from '../src/engine/certamen';
import { answer } from '../src/engine/conquest/ask';
import { openWar } from '../src/engine/conquest/begin';
import { shutRoad } from '../src/engine/conquest/boons';
import { near } from '../src/engine/conquest/state';
import { newConquest } from '../src/engine/conquest/rules';
import { ventureBlocked } from '../src/engine/commerce';
import { EVENTS } from '../src/engine/events';
import { manArt } from '../src/ui/conquestArt';
import { exilePlayer } from '../src/engine/courts';
import { creditorsMonthly } from '../src/engine/creditors';
import { fits } from '../src/engine/fortuna';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { absMonth } from '../src/engine/courts';
import { player } from '../src/engine/util';
import { endMonth } from '../src/engine/turn';

const life = (scenario = 'gracchi', seed = 5): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Volumnius', seed, scenario, background: 'nobilis', startAge: 34 } as Parameters<typeof createNewGame>[0]); s.pending = []; return s; };

describe('R837: the casual buyer of 27 December', () => {
  it('nobody sets out to ruin the emperor who has sent him to an island', () => {
    const s = life('nero'), lord = s.princepsId!; expect(s.people[lord]?.alive).toBe(true);
    delete s.people[lord].hist; // a man of the game's own who has come to the throne, as Galba's successor had
    exilePlayer(s, 6, { by: lord }); s.pending = [];
    const l = allOffers(s); expect(l.length).toBeGreaterThan(0);
    expect(l.filter((o) => o.key === 'ruin' && o.foe === lord)).toEqual([]);
  });

  it('a debt is only fought over by a man who cannot simply pay it, and the tablets are opened in the month that they name', () => {
    const s = life(), who = Object.values(s.people).find((p) => p.alive && p.senator && p.id !== s.playerId)!;
    s.player.debts = [{ personId: who.id, amount: 5000, due: absMonth(s) + 3, at: absMonth(s) - 20 }] as GameState['player']['debts'];
    s.player.money = 60000; expect(allOffers(s).some((o) => o.key === 'debt')).toBe(false);
    s.player.money = 900; const o = allOffers(s).find((x) => x.key === 'debt')!; expect(o).toBeTruthy();
    begin(s, o); finish(s, s.player.certamen!, true); expect(s.player.debts![0].amount).toBe(2500);
    // the end of the month before: the page that follows is the first of the month in the ledger
    s.player.debts![0].due = absMonth(s) + 2; creditorsMonthly(s); expect(s.pending.some((e) => e.eventId === 'debt_due')).toBe(false);
    s.player.debts![0].due = absMonth(s) + 1; creditorsMonthly(s); expect(s.pending.some((e) => e.eventId === 'debt_due')).toBe(true);
  });

  it('nobody marches over a bridge that is down while he is still asked about it', () => {
    const c = openWar('hannibal', 0, 'easy', 4); c.phase = 'mine'; delete c.fight; delete c.shut;
    const a = c.armies.find((x) => x.side === c.me && near(c, x.at).some((n) => !n.sea))!, to = near(c, a.at).find((n) => !n.sea)!.to;
    c.silver[c.me] = 20; c.asks = [{ id: 'bridge', at: a.at, who: to }];
    expect(shutRoad(c, a.at, to, true)).toBe('bridge'); expect(shutRoad(c, to, a.at, true)).toBe('bridge');
    expect(answer(c, true)).toBe(true); expect(shutRoad(c, a.at, to, true)).toBeUndefined();
    c.asks = [{ id: 'bridge', at: a.at, who: to }]; expect(answer(c, false)).toBe(true); expect(shutRoad(c, a.at, to, true)).toBe('bridge');
  });

  it('the dog growls at the shutters of a house, and not of a camp', () => {
    const s = life(); s.fortuna = { ...(s.fortuna as NonNullable<GameState['fortuna']>), man: s.playerId, had: {}, sets: [], from: 0, kept: ['a yellow dog with one ear'] } as GameState['fortuna'];
    const f = FORS.fo_dog_night, home = { ...f, when: undefined }; expect(fits(s, home)).toBe(true);
    s.player.inRome = false; s.player.command = { province: 'syria', legions: 2, loyalty: 60, war: s.world.wars[0]?.id ?? 'w' } as unknown as GameState['player']['command'];
    expect(fits(s, home)).toBe(false); expect(fits(s, FORS.fo_dog_follows)).toBe(false);
    expect(player(s).alive).toBe(true);
  });

  it('the seat that he has lost is not empty again next month, and the chronicle says whose deed it was', () => {
    const s = life(); player(s).senator = true; player(s).dignitas = 150; s.player.money = 50000;
    let o: ReturnType<typeof allOffers>[number] | undefined; for (let i = 0; i < 24 && !(o = allOffers(s).find((x) => x.key === 'college')); i++) s.stats.monthsPlayed++;
    expect(o).toBeTruthy(); begin(s, o!); finish(s, s.player.certamen!, false);
    const l = s.player.houseHistory.at(-1)!; expect(l).toMatch(/: M\. Volumnius .*lost the empty seat among the .+ to .+\.$/); expect(CERT_LINE.test(l)).toBe(true);
    for (let i = 0; i < 12; i++) { s.stats.monthsPlayed++; s.player.certPast = undefined; expect(allOffers(s).some((x) => x.key === 'college')).toBe(false); }
    s.year += 2; expect(allOffers(s).some((x) => x.key === 'college')).toBe(true);
  });
  it('every end of a contest has a line in the chronicle, and the year remembers it', () => {
    for (const k of Object.keys(CERT_TOLD) as (keyof typeof CERT_TOLD)[]) if (k !== 'law') for (const t of CERT_TOLD[k]) {
      const l = `140 BC: M. Volumnius ${t('Sex. Sulpicius Galba', 'the pontiffs')}.`; expect(l).not.toMatch(/undefined/);
      if (k !== 'recall' && k !== 'citizen') expect(CERT_LINE.test(l), l).toBe(true);
    }
  });
});

describe('R837: the history buyer of 27 December', () => {
  it('the people of a place that is nobody\'s are drawn as themselves', () => {
    const c = newConquest('hannibal', 1, 'even', 11), foot = manArt(c, 0, 'foot'), own = manArt(c, 0, 'foot', undefined, 'riders');
    expect(own).not.toBe(foot); expect(manArt(c, 0, 'foot', undefined, 'romans')).toBe(foot);
  });
  it('no captain sails for Spain while the war with Carthage is there, and none for Egypt in the winter', () => {
    const s = life(); s.player.money = 1e6; s.month = 5; s.year = -216;
    expect(ventureBlocked(s, 'oil_spain')).toMatch(/Spain/); expect(ventureBlocked(s, 'grain_sicily')).toBeNull();
    s.year = -139; expect(ventureBlocked(s, 'oil_spain')).toBeNull();
    const f = FORS.fo_ms_share; expect(f.when!(s)).toBe(true); s.month = 0; expect(f.when!(s)).toBe(false);
  });
  it('nobody takes the waters in Campania while Hannibal is there', () => {
    const o = EVENTS.valetudo.options.find((x) => /springs/.test(x.label))!, s = life(); expect(o.labelFn!(s, {})).toMatch(/Campania/); s.year = -213; expect(o.labelFn!(s, {})).toMatch(/Caere/);
  });
  it('what the month brought home stands once in the day-book, also where its words are those of 218 BC', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed: 5, scenario: 'hannibal' }); s.player.money = 1e6;
    s.month = 5; s.player.ventures = [{ kind: 'wine_gaul', stake: 20000, due: absMonth(s), odds: 1, ship: 'Aurora' }] as never;
    const kid = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && s.families[p.familyId]?.isPlayer)!; kid.birthYear = s.year - 13; kid.diplomas = ['letters']; kid.studying = { course: 'grammar', months: 999 };
    for (let i = 0; i < 2; i++) { s.pending = []; endMonth(s); }
    for (const re of [/^Wine for Gaul: /, / finishes Grammar/]) expect(s.log.filter((l) => re.test(l.text)).map((l) => l.text), String(re)).toHaveLength(1);
  });
});
