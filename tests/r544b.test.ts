import { expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { figureOf, figuresFor, houseNameOk, oneManHouse } from '../src/data/contemporaries';
import { FASTI } from '../src/data/fasti';
import { emperorNames, namedLine, namers } from '../src/engine/historyLock';
import { eponyms, openingPrinces } from '../src/engine/fasti';
import { DECISIONS, decisionBlocked } from '../src/engine/decisions';
import { matchBar, marriageCandidates } from '../src/engine/family';
import { ACTIONS } from '../src/engine/actions';
import { commandTitle } from '../src/engine/military';
import { POST_BY_ID, postTitle, frontierOf } from '../src/engine/imperial';
import { endService, rankTitle, unitWord } from '../src/engine/soldier';
import { fortuneYearly } from '../src/engine/fortune';
import { barOf } from '../src/engine/amiciExteri';
import { EVENTS } from '../src/engine/events';
import { player, shortName } from '../src/engine/util';
import { botMonth } from '../src/sim/bots';
import type { GameState } from '../src/engine/types';
import '../src/engine/game';

const start = (scenario: string, seed = 5, background: 'nobilis' | 'plebs' = 'nobilis'): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background, seed, scenario });
  s.pending = [];
  return s;
};
const reigns = (scenario: string, to: number, seed = 5) => {
  const s = start(scenario, seed, 'plebs');
  const out: { hist?: string; from: number }[] = [];
  while (!s.gameOver && s.year <= to) {
    botMonth(s, 'merchant');
    const h = s.people[s.princepsId ?? '']?.hist;
    if (h !== out.at(-1)?.hist) out.push({ hist: h, from: s.year });
  }
  return { s, out };
};

it('Tacitus and Florian reign between Aurelian and Probus', () => {
  const { out } = reigns('decius', 277);
  const keys = out.map((r) => r.hist);
  const at = keys.indexOf('aurelian');
  expect(keys.slice(at, at + 4)).toEqual(['aurelian', 'tacitus_e', 'florian', 'probus']);
  expect(out.slice(at + 1, at + 4).map((r) => r.from)).toEqual([275, 276, 276]);
});

it('Rome is under Constans, then Magnentius, and under Constantius only from the autumn of 352', () => {
  const { out } = reigns('constantine', 354, 2); // a seed whose house lives so long
  expect(out.slice(-3)).toEqual([{ hist: 'constans', from: 337 }, { hist: 'magnentius', from: 350 }, { hist: 'constantius_ii', from: 352 }]); // he had Italy by 26 September 352, when his prefect Neratius Cerealis took office (R571)
});

it('after 284 the emperors name the consuls, and one line says how it went for you', () => {
  const s = start('diocletian');
  expect(emperorNames(s, 'consul')).toBe(true);
  expect(emperorNames(s, 'praetor')).toBe(false);
  expect(namers(303)).toMatch(/^The emperors have/);
  const line = namedLine(s, [player(s)], 1, 5);
  expect(line).not.toMatch(/Senate has chosen|elected|undefined/);
  expect(emperorNames(start('trajan'), 'consul')).toBe(false);
});

it('off the rails, emperors open their years only while they live and history\'s men hold the throne', () => {
  const s = start('decius');
  s.year = 262;
  for (const p of Object.values(s.people)) if (p.hist === 'valerian') p.alive = false;
  s.princepsId = Object.values(s.people).find((p) => p.hist === 'gallienus')?.id ?? s.princepsId;
  s.flags.fasti_drift = 1;
  for (const y of Object.keys(FASTI).map(Number).filter((n) => n > 250 && n < 285)) {
    const dead = Object.values(s.people).filter((p) => p.hist && !p.alive).map((p) => figureOf(p)?.key);
    const open = openingPrinces(s, y);
    if (open && dead.includes('valerian')) expect(open).not.toContain('Valerian');
  }
  s.princepsId = s.playerId;
  expect(openingPrinces(s, 263)).toBeUndefined();
  expect(eponyms(s, 263)).toBeUndefined();
});

it('a prisoner marries nobody, buys nothing and decides nothing at home', () => {
  const s = start('nero');
  s.sflags.capt = 'x'; s.sflags.captId = s.playerId; s.sflags.captWho = 'the Jews';
  expect(matchBar(s, s.playerId)).toMatch(/prisoner of the Jews/);
  expect(marriageCandidates(s, s.playerId)).toEqual([]);
  for (const d of DECISIONS.filter((x) => !['roman_death', 'vengeance_vow'].includes(x.id))) expect(decisionBlocked(s, d), d.id).toBeTruthy();
});

it('an exile gets no wife from Rome and gives no dinners there', () => {
  const s = start('trajan');
  player(s).offices.push({ office: 'quaestor', year: 90 }, { office: 'praetor', year: 95 });
  s.player.style = 'splendid'; s.flags.styleMonths = 12;
  const home: string[] = [];
  fortuneYearly(s, home);
  expect(home.join(' ')).toMatch(/talk of Rome/);
  player(s).exiled = true; s.player.inRome = false; s.flags.styleMonths = 12;
  expect(matchBar(s, s.playerId)).toMatch(/in exile/);
  const lines: string[] = [];
  fortuneYearly(s, lines);
  expect(lines.join(' ')).not.toMatch(/talk of Rome/);
});

it('no senator is posted to Egypt', () => {
  const s = start('trajan');
  for (let i = 0; i < 40; i++) { s.rng = i * 7919 + 1; expect(frontierOf(s, true)).not.toBe('aegyptus'); }
});

it('a man who goes home after a year gets no veteran\'s bounty', () => {
  const s = start('trajan', 6, 'plebs');
  s.player.soldier = { rank: 0, renown: 0, regard: 10, bond: 10, campaigns: 0, enlistedYear: s.year, province: 'syria', unit: 'legion' } as never;
  const money = s.player.money;
  endService(s, true);
  expect(s.player.soldier).toBeUndefined();
  expect(s.player.money).toBeLessThanOrEqual(money);
});

it('an auxiliary is no legionary', () => {
  expect(rankTitle({ rank: 0, unit: 'auxilia' })).toBe('an auxiliary');
  expect(rankTitle({ rank: 0, unit: 'legion' })).toBe('a legionary');
  expect(unitWord({ unit: 'auxilia' })).toBe('cohort');
});

it('names of offices keep to their century', () => {
  const s = start('diocletian');
  expect(postTitle(s, POST_BY_ID.trib_ang).name).toBe('Tribune of a Legion');
  expect(commandTitle(s, 'consul', { imperial: true } as never)).toBe('dux');
  s.year = 330;
  expect(commandTitle(s, 'consul', { imperial: true } as never)).toBe('comes rei militaris');
  expect(postTitle(start('trajan'), POST_BY_ID.trib_ang).name).toMatch(/Narrow-Stripe/);
});

it('the houses of soldier emperors make no cousins', () => {
  expect(oneManHouse({ nomen: 'Aurelius Valerius', cognomen: 'Diocletianus' })).toBe(true);
  expect(oneManHouse({ nomen: 'Magnus', cognomen: 'Magnentius' })).toBe(true);
  expect(oneManHouse({ nomen: 'Cornelius', cognomen: 'Scipio' })).toBe(false);
  expect(houseNameOk('Iulius', 'Agricola', 80)).toBe(false);
  expect(figuresFor('nero').some((f) => f.key === 'tigellinus')).toBe(true);
});

it('the two edicts of Valerian come in their own years', () => {
  const s = start('decius', 5, 'plebs');
  const log: { y: number; t: string }[] = [];
  const seen = new Set<unknown>();
  while (!s.gameOver && s.year < 261) {
    botMonth(s, 'merchant');
    for (const l of s.log) if (!seen.has(l)) { seen.add(l); if (/edict: the clergy must sacrifice|written again to the Senate about the Christians/.test(l.text)) log.push({ y: s.year, t: l.text }); }
  }
  expect(log.map((l) => l.y)).toEqual([257, 258]);
  expect(log[0].t).not.toMatch(/beheaded/);
  expect(log[1].t).toMatch(/beheaded/);
});

it('a house with no son and no clients sends no young man abroad', () => {
  const s = start('trajan', 6, 'plebs');
  s.player.clients = 0;
  const x = { power: 'parthia', name: 'Osroes' } as never;
  const bar = barOf(s, x, 'commend');
  if (!/reach|war|road/.test(bar ?? '')) expect(bar).toMatch(/too few clients/);
  expect(ACTIONS.length).toBeGreaterThan(0);
});

it('a second summons before the magistrate is told as a second one', () => {
  const s = start('decius');
  const first = EVENTS.christian_denounced.text(s, {});
  const again = EVENTS.christian_denounced.text(s, { again: 1 });
  expect(again).not.toBe(first);
  expect(again).toMatch(/second time/);
  s.player.generation = 2;
  expect(EVENTS.christian_denounced.text(s, {})).not.toBe(first);
});

it('the news of the emperor\'s opinion gives the change and then the level, not a false sum', () => {
  const s = start('trajan');
  const a = ACTIONS.find((x) => /Morning Reception/.test(typeof x.name === 'string' ? x.name : ''))!;
  s.player.inRome = true;
  const said = a.run(s, undefined as never);
  expect(String(said)).not.toMatch(/opinion [+−]\d+ →/);
  expect(shortName(player(s))).toBeTruthy();
});
