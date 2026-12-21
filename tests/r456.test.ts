// R456: the friend's god. Once in a friendship a guest-friend abroad sends his people's god, a healer first to a sickbed,
// another god years into the friendship; the house sets it up at home, gives it to the Roman temple of the god it is
// taken to be, or puts it away; a Jew sends no image but offers the Temple in Jerusalem; and the friend's obituary
// remembers where his god went.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { foreignOf, foreignView } from '../src/engine/foreignState';
import { exterus, knowExterus } from '../src/engine/exteri';
import { player } from '../src/engine/util';
import { hostTown } from '../src/engine/hospites';
import { rel } from '../src/engine/religionState';
import { DEUS, GODS, deusLine, deusMonthly, godIndex, templeGift } from '../src/engine/deusHospitis';
import { senectusMonthly } from '../src/engine/senectus';

type Ctx = Record<string, string | number>;
const game = (sc = 'gracchi', seed = 5): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc, startAge: 30 } as never);
  s.pending = [];
  rel(s).cults = rel(s).cults.filter((k) => k !== 'christ');
  return s;
};
/** Clear the house's friends abroad and give it one at each court named, a friend of `years` standing. */
function friends(s: GameState, list: [string, string][], years = 0): void {
  for (const f of Object.values(s.foreign ?? {})) delete f.friend;
  for (const [pid, name] of list) {
    foreignOf(s, pid).friend = name;
    foreignOf(s, pid).you = 10;
    knowExterus(s, pid, name, 'friend', { born: s.year - 40 });
    exterus(s, pid, name)!.since = s.year - years;
  }
}
const pend = (s: GameState) => s.pending.find((p) => p.eventId === 'deus_hospitis');
/** Run the monthly check (the same month: each call rolls the odds again) until the god comes, or give up. */
function queue(s: GameState, tries = 3000): Ctx | undefined {
  for (let i = 0; i < tries && !pend(s); i++) deusMonthly(s);
  return pend(s)?.ctx as Ctx | undefined;
}
const ev = () => EVENTS.deus_hospitis;
const opt = (i: number) => ev().options[i];

describe('R456: a god at the sickbed', () => {
  it('a friend at Pergamon hears you are gravely ill and sends Asclepius with a remedy; set up at home, it heals', () => {
    const s = game('gracchi');
    friends(s, [['pergamon', 'Athenaeus']]);
    player(s).health = 30;
    const c = queue(s)!;
    expect(c).toBeDefined();
    expect(GODS.pergamon[Number(c.gi)].god).toBe('Asclepius');
    expect(ev().valid!(s, c)).toBe(true);
    expect(ev().title(s, c)).toBe(`A God from ${hostTown('pergamon', 'Athenaeus', s.year)}`);
    const text = ev().text(s, c);
    expect(text).toContain('marble Asclepius');
    expect(text).toContain('remedy');
    expect(text).toContain('Their regard for your house stands at 10');
    expect(opt(0).hint!(s, c)).toContain(`Health +${DEUS.healHealth}, stress −4`);
    expect(opt(0).hint!(s, c)).toContain('Their regard for you +2 (10 → 12)');
    s.player.stress = 50;
    const h0 = player(s).health;
    const r = opt(0).effect(s, c);
    expect(player(s).health).toBe(h0 + DEUS.healHealth);
    expect(s.player.stress).toBe(46);
    expect(foreignView(s, 'pergamon')!.you).toBe(12);
    expect(r).toContain('household shrine');
    expect(exterus(s, 'pergamon', 'Athenaeus')!.deus).toEqual({ short: 'the marble Asclepius', where: 'home' });
  });

  it('the Gauls send the Druids\' mistletoe to a sickbed and Mercury to a healthy friend, whose temple takes him', () => {
    const s = game('gracchi');
    friends(s, [['gauls', 'Litaviccus']]);
    player(s).health = 30;
    s.player.inRome = true;
    const c = queue(s)!;
    expect(GODS.gauls[Number(c.gi)].short).toBe('the mistletoe');
    expect(opt(0).labelFn!(s, c)).toMatch(/^Drink the mistletoe/);
    expect(opt(1).blocked!(s, c)).toBe('No Roman temple would take a Druid\'s mistletoe.');

    const t = game('gracchi', 9);
    friends(t, [['gauls', 'Litaviccus']], 7);
    player(t).health = 90;
    t.player.inRome = true;
    t.player.money = 5_000;
    const d = queue(t)!;
    expect(d).toBeDefined();
    expect(GODS.gauls[Number(d.gi)].short).toBe('the bronze Mercury');
    expect(ev().text(t, d)).toContain('worship Mercury above all their gods');
    expect(opt(1).blocked!(t, d)).toBeNull();
    expect(opt(1).labelFn!(t, d)).toContain('the temple of Mercury by the Circus Maximus');
    expect(opt(1).hint!(t, d)).not.toContain('optimates');
    const pi0 = rel(t).pietas, pop0 = t.player.popularity;
    opt(1).effect(t, d);
    expect(t.player.money).toBe(5_000 - DEUS.templeCost);
    expect(Math.round(rel(t).pietas - pi0)).toBe(DEUS.templePietas);
    expect(Math.round(t.player.popularity - pop0)).toBe(DEUS.templePop);
    expect(foreignView(t, 'gauls')!.you).toBe(10 + DEUS.templeRegard);
    expect(exterus(t, 'gauls', 'Litaviccus')!.deus).toMatchObject({ where: 'temple', at: 'the temple of Mercury by the Circus Maximus' });
  });
});

describe('R456: the god in Rome', () => {
  it('Isis on the Capitol before 43 BC costs the optimates\' good opinion, and her temple after it does not', () => {
    const s = game('catiline');
    friends(s, [['ptolemies', 'Sosibius']]);
    player(s).health = 30;
    s.player.inRome = true;
    s.player.money = 5_000;
    const c = queue(s)!;
    expect(GODS.ptolemies[Number(c.gi)].god).toBe('Isis and Serapis');
    expect(opt(1).labelFn!(s, c)).toContain('the altars of Isis on the Capitol');
    expect(opt(1).hint!(s, c)).toContain('−3 standing with the optimates');
    const o0 = s.player.standing.optimates;
    const r = opt(1).effect(s, c);
    expect(s.player.standing.optimates).toBe(o0 + DEUS.suspectStanding);
    expect(r).toContain('standing with the');
    s.year = -40;
    expect(opt(1).labelFn!(s, c)).toContain('the temple of Isis and Serapis in the Campus Martius');
    expect(opt(1).hint!(s, c)).not.toContain('optimates');
  });

  it('a dedication needs Rome, an open temple and a Roman god to take it, and says which is missing', () => {
    const s = game('hannibal');
    s.year = -210;
    friends(s, [['galatians', 'Ortiagon']]);
    player(s).health = 30;
    s.player.money = 5_000;
    const c = queue(s)!;
    s.player.inRome = false;
    expect(opt(1).blocked!(s, c)).toBe('You must be in Rome to dedicate it.');
    s.player.inRome = true;
    expect(opt(1).blocked!(s, c)).toBe('Rome has no temple of the Great Mother yet.');
    s.year = -200;
    expect(opt(1).blocked!(s, c)).toBeNull();
    expect(opt(1).labelFn!(s, c)).toContain('the temple of Victory on the Palatine');
    s.year = -150;
    expect(opt(1).labelFn!(s, c)).toContain('the temple of the Great Mother on the Palatine');
    s.player.money = 50;
    expect(opt(1).blocked!(s, c)).toMatch(/You need 200 denarii/);

    const p = game('constantine');
    friends(p, [['persia', 'Tamsapor']]);
    player(p).health = 30;
    p.player.inRome = true;
    const d = queue(p)!;
    expect(opt(1).blocked!(p, d)).toBe('Rome has no temple of Ohrmazd.');
    p.year = 360;
    expect(opt(1).blocked!(p, d)).toBe('The law has shut the temples.');
  });
});

describe('R456: a God without an image', () => {
  it('a friend in Judaea sends no image, but offers a gift to the Temple in Jerusalem', () => {
    const s = game('catiline');
    friends(s, [['judaea', 'Antipater']], 7);
    player(s).health = 90;
    s.player.money = 30_000;
    const c = queue(s)!;
    expect(c).toBeDefined();
    expect(Number(c.gift)).toBe(templeGift(s));
    expect(Number(c.gift)).toBe(1_000);
    expect(ev().title(s, c)).toMatch(/^A Letter from /);
    expect(ev().text(s, c)).toContain('He sends no image');
    expect(ev().text(s, c)).toContain('the Temple in Jerusalem');
    expect(opt(0).hidden!(s, c)).toBe(true);
    expect(opt(1).hidden!(s, c)).toBe(true);
    expect(opt(2).hidden!(s, c)).toBe(false);
    expect(opt(3).labelFn!(s, c)).toBe('Write to thank him.');
    expect(opt(2).hint!(s, c)).toContain('Costs 1,000 denarii');
    opt(2).effect(s, c);
    expect(s.player.money).toBe(29_000);
    expect(foreignView(s, 'judaea')!.you).toBe(10 + DEUS.jerusalemRegard);
    expect(deusLine(exterus(s, 'judaea', 'Antipater'))).toBe('Your house\'s gift to the Temple in Jerusalem was made in his name.');
  });
});

describe('R456: when no god comes', () => {
  it('not to a Christian, not after 391, not from a people at war, not from a people with no god in the table, not to a boy', () => {
    const s = game('constantine');
    friends(s, [['india', 'Sandares']]);
    player(s).health = 30;
    rel(s).cults.push('christ');
    expect(queue(s, 400)).toBeUndefined();
    rel(s).cults = rel(s).cults.filter((k) => k !== 'christ');
    s.year = 392;
    expect(queue(s, 400)).toBeUndefined();
    s.year = 391;
    expect(queue(s, 400)).toBeDefined();

    const h = game('hannibal');
    friends(h, [['carthage', 'Hanno']]);
    player(h).health = 30;
    expect(queue(h, 400)).toBeUndefined();

    const t = game('trajan');
    friends(t, [['caledonians', 'Calgacus']]);
    player(t).health = 30;
    expect(queue(t, 400)).toBeUndefined();

    const b = game('gracchi');
    friends(b, [['pergamon', 'Athenaeus']]);
    player(b).health = 30;
    player(b).birthYear = b.year - 12;
    expect(queue(b, 400)).toBeUndefined();
  });

  it('once in a friendship, and three years between two friends\' gods', () => {
    const s = game('gracchi');
    friends(s, [['pergamon', 'Athenaeus'], ['seleucids', 'Heracleides']], 7);
    player(s).health = 30;
    const c = queue(s)!;
    const first = String(c.pid);
    opt(3).effect(s, c);
    s.pending = [];
    expect(queue(s, 400)).toBeUndefined();
    s.year += 3;
    const d = queue(s)!;
    expect(d).toBeDefined();
    expect(String(d.pid)).not.toBe(first);
    opt(3).effect(s, d);
    s.pending = [];
    s.year += 4;
    expect(queue(s, 400)).toBeUndefined();
  });

  it('each people\'s god keeps to its years', () => {
    expect(godIndex('armenia', 300, false)).toBe(0);
    expect(godIndex('armenia', 301, false)).toBe(-1);
    expect(godIndex('commagene', -80, false)).toBe(-1);
    expect(godIndex('commagene', -70, false)).toBe(0);
    expect(GODS.mauri[godIndex('mauri', -30, true)].god).toBe('Baal Hammon');
    expect(GODS.mauri[godIndex('mauri', -20, true)].god).toBe('Isis');
    expect(GODS.mauri[1].roman!(20)).toBeUndefined();
    expect(GODS.mauri[1].noRoman!(20)).toContain('Tiberius');
    expect(GODS.britons[godIndex('britons', -30, false)].god).toBe('Camulos');
    expect(GODS.britons[godIndex('britons', 50, false)].short).toBe('the mistletoe');
    expect(godIndex('britons', 62, false)).toBe(-1);
    expect(GODS.carthage[godIndex('carthage', -180, true)].god).toBe('Eshmun');
    expect(GODS.carthage[godIndex('carthage', -180, false)].god).toBe('Melqart');
    for (const [pid, list] of Object.entries(GODS)) for (const d of list) {
      expect(d.short.startsWith('the '), pid).toBe(true);
      if (!d.temple) expect(d.thing.length, pid).toBeGreaterThan(10);
      if (!d.temple) expect(d.note(-100).length, pid).toBeGreaterThan(10);
    }
  });
});

describe('R456: the obituary remembers the god', () => {
  it('when the friend dies, his heir\'s letter says the god he sent still stands in your house', () => {
    const s = game('gracchi');
    friends(s, [['pergamon', 'Athenaeus']]);
    player(s).health = 30;
    const c = queue(s)!;
    opt(0).effect(s, c);
    s.pending = [];
    const x = exterus(s, 'pergamon', 'Athenaeus')!;
    expect(deusLine(x)).toBe('You still keep the marble Asclepius that he sent your house.');
    x.senex = { dies: s.year, wrote: 1 };
    for (let i = 0; i < 30 && !s.pending.some((p) => p.eventId === 'amicus_obit'); i++) {
      s.month++;
      if (s.month > 11) { s.month = 0; s.year++; }
      senectusMonthly(s);
    }
    const ob = s.pending.find((p) => p.eventId === 'amicus_obit');
    expect(ob).toBeDefined();
    expect(EVENTS.amicus_obit.text(s, ob!.ctx as Ctx)).toContain('You still keep the marble Asclepius that he sent your house.');
  });
});
