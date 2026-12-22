import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/urbsCapta';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { fightBattle } from '../src/engine/military';
import { rel } from '../src/engine/religionState';
import { absMonth } from '../src/engine/courts';
import { addYears, fmtMoney, yearLabel } from '../src/engine/util';
import {
  urbsCaptaMonthly, recentVictory, memories, townFor, sackShare, saleSum, ransomFor, plateValue, sageOdds,
  PRICE, SACK_LOYALTY, SACK_PIETAS, SELL_STAIN, SPARE_DIGNITAS, SPARE_WAR, PATRON_CLIENTS, RETURN_LOYALTY, SPOLIA_PIETAS, SPOLIA_DIGNITAS,
  MEMOR_MIN, MEMOR_MAX, RANSOM_DIGNITAS,
} from '../src/engine/urbsCapta';
import type { GameState } from '../src/engine/types';

const setup = (seed: number, enemy = 'the Vaccaei') => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Fabius', background: 'nobilis', seed, scenario: 'social' });
  s.people[s.playerId].birthYear = s.year - 40; s.pending = [];
  s.world.wars = [{ id: 'wv', name: enemy, province: 'hispania_citerior', enemyStrength: 20, startedYear: s.year, progress: 0, severity: 2 }];
  s.player.command = { province: 'hispania_citerior', legions: 4, loyalty: 50, untilYear: s.year + 2, extorted: 0, war: 'wv', months: 6, campaign: { supply: 60, advance: 30 } } as unknown as GameState['player']['command'];
  s.player.money = 50_000;
  return s;
};
const win = (s: GameState) => { for (let k = 0; k < 60; k++) if (fightBattle(s, 'steady', 0.6).won) return; throw new Error('never won'); };
const drive = (s: GameState, n = 400) => { for (let k = 0; k < n && !s.pending.length; k++) urbsCaptaMonthly(s); return s.pending[0]; };
/** Move the clock to the year a remembered deed comes due, and bring the general home. */
const homeAt = (s: GameState, due: number) => { s.year = due; s.player.command = undefined; s.player.inRome = true; s.pending = []; };

it('after a battle won in command a town opens its gates; sold under the crown, its sons come to accuse you years later', () => {
  const s = setup(21);
  for (let k = 0; k < 200; k++) urbsCaptaMonthly(s);
  expect(s.pending.length).toBe(0); // no victory, no town
  win(s);
  expect(recentVictory(s)?.how).toBe('battle');
  const ev = drive(s);
  expect(ev?.eventId).toBe('urbs_capta');
  expect(ev.ctx.town).toBe('a hill-fort of the Vaccaei');
  expect(Number(ev.ctx.n) % 1000).toBe(0);
  expect(Number(ev.ctx.n)).toBeGreaterThanOrEqual(8000);
  expect(EVENTS.urbs_capta.text(s, ev.ctx)).toContain(`${PRICE} denarii a head`);
  // the same victory is not offered twice
  expect(recentVictory(s)).toBeUndefined();
  s.pending = [];
  const money = s.player.money, risk = s.player.repetundaeRisk, loy = s.player.command!.loyalty;
  const sell = EVENTS.urbs_capta.options[2];
  expect(sell.hint!(s, ev.ctx)).toContain(`+${fmtMoney(saleSum(ev.ctx))} denarii`);
  sell.effect(s, ev.ctx);
  expect(s.player.money).toBe(money + Number(ev.ctx.n) * PRICE);
  expect(s.player.repetundaeRisk).toBe(risk + SELL_STAIN);
  expect(s.player.command!.loyalty).toBe(loy + 4);
  const m = memories(s)[0];
  expect(m.kind).toBe('sold');
  expect(m.amount).toBe(Number(ev.ctx.n) * PRICE);
  expect(m.town).toBe('a hill-fort of the Vaccaei');
  const wait = m.due - s.year;
  expect(wait).toBeGreaterThanOrEqual(MEMOR_MIN);
  expect(wait).toBeLessThanOrEqual(MEMOR_MAX);
  // abroad, the accusers wait for you
  for (let k = 0; k < 100; k++) urbsCaptaMonthly(s);
  expect(s.pending.length).toBe(0);
  homeAt(s, m.due);
  const acc = drive(s);
  expect(acc?.eventId).toBe('urbs_accusers');
  expect(acc.ctx.ago).toBe(wait);
  expect(memories(s).length).toBe(0);
  s.pending = []; s.player.money = 500_000; s.player.repetundaeRisk = 30;
  const dig = s.people[s.playerId].dignitas;
  const cost = ransomFor(m.amount);
  EVENTS.urbs_accusers.options[2].effect(s, acc.ctx);
  expect(s.player.money).toBe(500_000 - cost);
  expect(s.player.repetundaeRisk).toBe(30 - SELL_STAIN);
  expect(s.people[s.playerId].dignitas).toBe(dig + RANSOM_DIGNITAS);
});

it('no town opens to pirates or a slave army, and the children option needs children', () => {
  for (const foe of ['Cilician pirates', 'Rebel slaves', 'the Cimbri and Teutones']) {
    const s = setup(22, foe);
    win(s);
    expect(recentVictory(s)).toBeUndefined();
    for (let k = 0; k < 200; k++) urbsCaptaMonthly(s);
    expect(s.pending.some((p) => p.eventId === 'urbs_capta')).toBe(false);
  }
  const s = setup(23);
  s.people[s.playerId].childrenIds = [];
  const opt = EVENTS.urbs_accusers.options[1];
  expect(opt.hidden!(s, {})).toBe(true);
  expect(opt.blocked!(s, {})).toBeTruthy();
});

it('a sacked town pays your soldiers and burns a temple, and its gods are yours to dispose of', () => {
  const s = setup(24);
  win(s);
  const ev = drive(s);
  s.pending = [];
  const money = s.player.money, loy = s.player.command!.loyalty, piety = rel(s).pietas;
  EVENTS.urbs_capta.options[0].effect(s, ev.ctx);
  expect(s.player.money).toBe(money + sackShare(ev.ctx));
  expect(sackShare(ev.ctx)).toBe(8000 * 3); // Hispania Citerior, a war of severity 2
  expect(s.player.command!.loyalty).toBe(Math.min(100, loy + SACK_LOYALTY));
  expect(rel(s).pietas).toBe(Math.max(0, piety + SACK_PIETAS));
  const next = s.pending[0];
  expect(next?.eventId).toBe('urbs_spolia');
  s.pending = [];
  const p2 = rel(s).pietas, d2 = s.people[s.playerId].dignitas;
  EVENTS.urbs_spolia.options[0].effect(s, next.ctx);
  expect(rel(s).pietas).toBe(Math.min(100, p2 + SPOLIA_PIETAS));
  expect(s.people[s.playerId].dignitas).toBe(d2 + SPOLIA_DIGNITAS);
  // kept for the villa: the plate is melted down, and the censors may ask one day
  const m0 = s.player.money;
  EVENTS.urbs_spolia.options[1].effect(s, next.ctx);
  expect(s.player.money).toBe(m0 + plateValue(next.ctx));
  expect(memories(s).some((m) => m.kind === 'villa' && m.amount === plateValue(next.ctx))).toBe(true);
  // under an emperor it is the Princeps who hears of a sacked town, and an informer who asks about the bronzes
  const pr = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId)!;
  s.era = 'principate'; s.princepsId = pr.id;
  expect(EVENTS.urbs_capta.options[0].hint!(s, ev.ctx)).toMatch(/reaches the Princeps .*: his opinion −8/);
  expect(EVENTS.urbs_spolia.options[1].hint!(s, next.ctx)).toContain('Informers would care');
});

it('a spared town sends an embassy years later to make you its patron', () => {
  const s = setup(25);
  win(s);
  const ev = drive(s);
  s.pending = [];
  const war = s.world.wars[0], prog = war.progress, dig = s.people[s.playerId].dignitas;
  expect(EVENTS.urbs_capta.options[1].hint!(s, ev.ctx)).toContain(`the war +${SPARE_WAR}`);
  EVENTS.urbs_capta.options[1].effect(s, ev.ctx);
  expect(war.progress).toBe(prog + SPARE_WAR);
  expect(s.people[s.playerId].dignitas).toBe(dig + SPARE_DIGNITAS);
  const m = memories(s)[0];
  expect(m.kind).toBe('spared');
  homeAt(s, m.due);
  const emb = drive(s);
  expect(emb?.eventId).toBe('urbs_memor');
  expect(EVENTS.urbs_memor.text(s, emb.ctx)).toContain('hostages');
  s.pending = [];
  delete s.sflags.patronOf;
  const cl = s.player.clients;
  expect(EVENTS.urbs_memor.options[0].hint!(s, emb.ctx)).toContain('Hispania Citerior');
  EVENTS.urbs_memor.options[0].effect(s, emb.ctx);
  expect(s.player.clients).toBe(cl + PATRON_CLIENTS);
  expect(s.sflags.patronOf).toBe('hispania_citerior');
  expect(s.provinces?.hispania_citerior?.patron).toBe(true);
});

it('a stronghold taken by siege brings its gods to you; sent home, the town remembers', () => {
  const s = setup(26);
  urbsCaptaMonthly(s); // the chronicle is read from here on
  s.player.houseHistory.push(`${yearLabel(s.year)}: Gaius Fabius took the walled town of Cales.`);
  const ev = drive(s);
  expect(ev?.eventId).toBe('urbs_spolia');
  expect(ev.ctx).toMatchObject({ town: 'the walled town of Cales', how: 'siege', prov: 'hispania_citerior' });
  expect(EVENTS.urbs_spolia.text(s, ev.ctx)).toContain('Whatever became of the houses');
  s.pending = [];
  const loy = s.player.command!.loyalty;
  EVENTS.urbs_spolia.options[2].effect(s, ev.ctx);
  expect(s.player.command!.loyalty).toBe(loy + RETURN_LOYALTY);
  expect(memories(s)[0]).toMatchObject({ kind: 'gods', town: 'the walled town of Cales' });
  // an old siege in the chronicle is history, not news
  const o = setup(27);
  o.player.houseHistory.push(`${yearLabel(addYears(o.year, -5))}: Gaius Fabius took the citadel of Thala.`);
  for (let k = 0; k < 200; k++) urbsCaptaMonthly(o);
  expect(o.pending.length).toBe(0);
});

it('the Sambre won, the Atuatuci are sold: fifty-three thousand head; in the war with Hannibal it is Tarentum', () => {
  const s = setup(28);
  s.year = -57;
  s.world.wars = [{ id: 'wg', name: 'the Gallic tribes', province: 'gallia_transalpina', enemyStrength: 60, startedYear: -58, progress: 30, severity: 3, hist: 'gaul', chapter: 2, chapterAt: absMonth(s) }];
  s.player.command!.province = 'gallia_transalpina';
  s.player.command!.war = 'wg';
  expect(recentVictory(s)).toBeUndefined(); // the chapter has not been won
  s.sflags.hwc_gaul_sambre = 'won';
  expect(recentVictory(s)?.key).toBe('gaul_sambre');
  const ev = drive(s);
  expect(ev?.eventId).toBe('urbs_capta');
  expect(ev.ctx.n).toBe(53_000);
  expect(EVENTS.urbs_capta.text(s, ev.ctx)).toContain('Atuatuci');
  expect(EVENTS.urbs_capta.text(s, ev.ctx)).toContain('Scipio'); // after 146 BC a man remembers Carthage
  expect(EVENTS.urbs_capta.options[2].hint!(s, ev.ctx)).toContain('+212k denarii');
  expect(EVENTS.urbs_capta.options[3].labelFn!(s, ev.ctx)).toContain('Scipio');
  s.pending = [];
  expect(recentVictory(s)).toBeUndefined(); // offered once
  // the war with Hannibal: the towns that went over to him
  s.year = -209;
  const t = townFor(s, { id: 'wh', name: 'Hannibal of Carthage', province: 'italia', enemyStrength: 80, startedYear: -218, progress: 0, severity: 3, hist: 'hannibal' });
  expect(t).toEqual({ town: 'Tarentum', n: 30_000 });
  expect(EVENTS.urbs_capta.options[3].labelFn!(s, {})).toContain('Marcellus');
  s.year = -250;
  expect(EVENTS.urbs_capta.options[3].labelFn!(s, {})).not.toMatch(/Marcellus|Scipio/);
});

it('weeping for the town spares its temples; whether its wise man lives turns on your discipline', () => {
  const s = setup(29);
  win(s);
  const ev = drive(s);
  s.pending = [];
  expect(EVENTS.urbs_capta.options[3].hint!(s, ev.ctx)).toContain(`${Math.round(sageOdds(s) * 100)}%`);
  const piety = rel(s).pietas;
  EVENTS.urbs_capta.options[3].effect(s, ev.ctx);
  expect(rel(s).pietas).toBe(piety); // no temple burns
  expect(s.pending[0]?.eventId).toBe('urbs_spolia');
  // a sage who dies leaves a tomb to be found; one who lives leaves nothing to remember
  const tomb = memories(s).find((m) => m.kind === 'tomb');
  if (tomb) {
    homeAt(s, tomb.due); s.player.inRome = false; // a letter finds you anywhere
    expect(drive(s)?.eventId).toBe('urbs_tomb');
  }
});

it('every hint of the town scenes states its numbers', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 1, scenario: 'social' });
  const ids = ['urbs_capta', 'urbs_spolia', 'urbs_memor', 'urbs_accusers', 'urbs_curse', 'urbs_tomb', 'urbs_bronzes'];
  const touches = /\.(money|dignitas|popularity|influence|stress|health|clients|standing)\(/;
  for (const id of ids) {
    const e = EVENTS[id];
    expect(e, id).toBeTruthy();
    expect(e.options.some((o) => !o.blocked?.(s, {}))).toBe(true);
    for (const o of e.options) {
      expect(o.hint, `${id}: ${o.label}`).toBeTruthy();
      if (touches.test(o.effect.toString())) expect(String(o.hint!(s, {})), `${id}: ${o.label}`).toMatch(/\d/);
    }
    expect(e.text(s, { town: 'Capua', prov: 'sicilia', ago: 7, amount: 1000, n: 9000, enemy: 'the Vaccaei' })).toBeTruthy();
  }
});
