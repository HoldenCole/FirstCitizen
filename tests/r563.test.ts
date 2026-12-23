// Round 563: the tenth beginning, Rome under Tiberius (AD 19), and its chain of scenes (engine/tiberiana.ts).
import { describe, expect, it } from 'vitest';
import { endMonth } from '../src/engine/game';
import { createNewGame, SAVE_VERSION } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { DAYS } from '../src/engine/hingeDays';
import { DAYS as TOLD } from '../src/engine/dayTold';
import { askOdds, charges, inTheHouse, lineOdds, tabletPrice } from '../src/engine/tiberiana';
import { SCENARIOS } from '../src/data/scenarios';
import { CONTEMPORARIES, famousNames, figureByKey, OWN_LIST, START_BIOS } from '../src/data/contemporaries';
import { FASTI, fastiIn, readFasti } from '../src/data/fasti';
import { contemporaries } from '../src/engine/contemporaries';
import { botMonth, type Persona } from '../src/sim/bots';
import { addYears, age, shortName } from '../src/engine/util';
import { rumours } from '../src/engine/rumours';
import { bioLine } from '../src/ui/forum';
import type { Background, GameState } from '../src/engine/types';

const BAD = /undefined|NaN|\[object|\$\{|\bnull\b/;
const make = (background: Background = 'nobilis', seed = 5, startAge?: number): GameState =>
  createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background, seed, scenario: 'tiberius', startAge });
const CITY = ['hg_tib_ashes,20,1', 'hg_tib_piso,20,4', 'hg_tib_bronze,20,11', 'hg_tib_masks,23,8', 'hg_tib_book,25,2', 'hg_tib_ladder,27,11'];

type Who = 'house' | 'street' | 'boy' | 'away';
/** Lives on in one place, answering by `pick`, or the first answer that is open. */
function live(who: Who, until: number, pick: Record<string, number> = {}, seed = 5) {
  const s = make(who === 'street' ? 'plebs' : 'nobilis', seed), me = s.playerId, seen: string[] = [], texts: string[] = [];
  const hold = () => {
    const pc = s.people[me];
    pc.health = 100; pc.exiled = false; s.player.stress = 0; s.player.money = Math.max(s.player.money, 60_000);
    for (const k of ['withdrawn', 'exileUntil']) delete s.flags[k];
    for (const k of ['cmIter', 'cmWho', 'capt', 'captId', 'abroadMission']) delete s.sflags[k];
    delete s.player.trial; delete s.player.candidacy; delete s.player.soldier; delete s.player.staffPost; delete s.player.command; delete s.player.post;
    if (who === 'boy') pc.birthYear = s.year - 10;
    if (who === 'house') pc.senator = true;
    if (who === 'street') { pc.senator = false; delete pc.fatherId; }
    s.player.inRome = who !== 'away';
  };
  while (s.year <= until && !s.gameOver && s.playerId === me) {
    hold();
    for (let k = 0; k < 40 && s.pending.length && s.playerId === me; k++) {
      hold();
      const pe = s.pending[0], ev = EVENTS[pe.eventId];
      if (ev.valid && !ev.valid(s, pe.ctx)) { s.pending.shift(); continue; }
      const mine = pe.eventId.startsWith('hg_tib') || (pe.eventId === 'day_told' && String(pe.ctx.day).startsWith('tib_')) || pe.eventId.startsWith('seianus_');
      const open = ev.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx));
      const i = pick[pe.eventId] ?? (open.find(({ o }) => !/% you die/.test(o.hint?.(s, pe.ctx) ?? '')) ?? open[0]).i;
      if (mine) { seen.push([pe.eventId === 'day_told' ? `${pe.ctx.day}:${pe.ctx.way}` : pe.eventId, s.year, s.month].join()); texts.push(ev.text(s, pe.ctx)); }
      const n = s.pending.length, out = resolveEvent(s, i);
      if (mine) texts.push(String(out));
      if (s.pending.length === n && s.pending[0] === pe) s.pending.shift();
    }
    hold();
    endMonth(s);
  }
  return { s, seen, texts };
}

describe('the start', () => {
  it('stands in its place in the list, with Tiberius on the throne and his real career behind him', () => {
    const years = SCENARIOS.map((x) => x.year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    expect(SCENARIOS.map((x) => x.id)).toContain('tiberius');
    const s = make(), t = s.people[s.princepsId!];
    expect([t.hist, shortName(t), age(s, t)]).toEqual(['tiberius_c', 'Tiberius', 59]); // sixty in November
    expect(t.offices.filter((o) => o.office === 'consul').map((o) => o.year)).toEqual([-13, -7, 18]);
    expect(s.magistrates.consul.map((id) => s.people[id].nomen).sort()).toEqual(['Junius', 'Norbanus']);
  });
  it('seats the men of the year at their real ages, and says nothing of them that had not happened', () => {
    const s = make(), of = (k: string) => contemporaries(s).find((p) => p.hist === k)!;
    for (const [k, a] of [['sejanus', 38], ['germanicus', 33], ['drusus_c', 32], ['piso_cn', 62], ['arruntius', 46], ['asinius_g', 59], ['cremutius', 58], ['lepidus_m', 48], ['claudius_e', 28]] as const) {
      expect(of(k), k).toBeTruthy();
      expect(Math.abs(age(s, of(k)) - a), k).toBeLessThanOrEqual(1);
    }
    expect(new Set(contemporaries(s).map((p) => p.hist)).size).toBe(contemporaries(s).length);
    for (const f of CONTEMPORARIES.tiberius) expect(f.bio, f.key).not.toMatch(/\bwill (die|fall|be)\b|years later|Capri|accused|starv|suicide/i);
    for (const [k, b] of Object.entries(START_BIOS.tiberius)) {
      expect(bioLine(s, k, b), k).toBeTruthy();
      expect(b).not.toMatch(/Capri|strangled|his fall|died|poison/);
    }
    expect(rumours(s, 40).join(' ')).not.toMatch(/common soldier|opened his veins|Nero/);
  });
  it('knows no year 0', () => {
    for (const bg of SCENARIOS.find((x) => x.id === 'tiberius')!.backgrounds) for (const seed of [1, 2, 3]) {
      const s = make(bg, seed);
      expect(s.version).toBe(SAVE_VERSION);
      for (const p of Object.values(s.people)) { expect(p.birthYear, shortName(p)).not.toBe(0); for (const o of p.offices) expect(o.year, shortName(p)).not.toBe(0); }
      expect(JSON.stringify(s)).not.toMatch(/undefined|NaN/);
      expect(age(s, s.people[s.playerId])).toBe(bg === 'libertus' ? 30 : 16);
    }
  });
  it('its men and its consuls belong to it alone: the older starts do not read them', () => {
    const own = CONTEMPORARIES[OWN_LIST].map((f) => f.key);
    for (const sc of ['catiline', 'nero']) {
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed: 5, scenario: sc });
      expect(contemporaries(s).some((p) => own.includes(p.hist!))).toBe(false);
      expect(fastiIn(s, 31)).toBeUndefined(); expect(fastiIn(s, 69)).toBeTruthy();
    }
    expect(famousNames().size).toBeLessThan(famousNames('tiberius').size);
    const s = make();
    for (let y = 19; y <= 67; y++) {
      expect(fastiIn(s, y), String(y)).toBeTruthy();
      for (const n of FASTI[y].map(readFasti)) if (n.prince) expect(figureByKey(n.prince.key!), `${y} ${n.prince.key}`).toBeTruthy();
    }
  });
});

describe('twenty-five years and more', () => {
  const lives: [Background, Persona, number][] = [['nobilis', 'careerist', 1], ['heir', 'careerist', 2], ['novus', 'demagogue', 3], ['plebs', 'random', 4], ['miles', 'warlord', 5], ['provincial', 'careerist', 6], ['libertus', 'random', 7], ['patrician', 'careerist', 8]];
  for (const [bg, persona, seed] of lives) it(`${bg}: plays without a crash, and the Caesars follow on their dates`, () => {
    const s = make(bg, seed), reigns: string[] = [], bad: string[] = [];
    let last = '';
    const seen = new Map<string, string[]>(), kept: [string, (typeof EVENTS)[string]['text']][] = [];
    for (const [id, e] of Object.entries(EVENTS)) if (id.startsWith('hg_tib')) {
      kept.push([id, e.text]);
      const text = e.text;
      e.text = (x, c) => { const t = text(x, c); if (x === s) { if (BAD.test(t)) bad.push(id); seen.set(id, [...new Set([...(seen.get(id) ?? []), `${x.year},${x.month}`])]); } return t; };
    }
    for (let m = 0; m < 12 * 37 && !s.gameOver; m++) {
      const h = s.princepsId ? s.people[s.princepsId].hist ?? 'other' : 'none';
      if (h !== last && s.princepsId !== s.playerId) reigns.push(`${h} ${s.year}`);
      last = h;
      botMonth(s, persona);
      for (const l of s.log) if (BAD.test(l.text)) bad.push(l.text);
    }
    for (const [id, t] of kept) EVENTS[id].text = t;
    expect(bad).toEqual([]);
    for (const [id, when] of seen) expect(when.length, `${id} ${when.join(' ')}`).toBe(1);
    expect(s.year).toBeGreaterThanOrEqual(44);
    const want = ['tiberius_c 19', 'caligula 37', 'claudius_e 41', 'nero_f 54'];
    expect(reigns).toEqual(want.slice(0, reigns.length));
    expect(reigns.length).toBeGreaterThanOrEqual(3);
  }, 600_000);
});

describe('the chain', () => {
  it('a man of the Senate has every scene once, in its month, and then the hunt', () => {
    const { s, seen, texts } = live('house', 32);
    expect(seen.filter((x) => x.startsWith('hg_'))).toEqual([...CITY, 'hg_tib_letter,31,9', 'hg_tib_informer,32,5']);
    // what the letter said is told once: the scene that comes after it begins after it
    const hunt = seen.findIndex((x) => /^seianus_(fall|stairs)/.test(x));
    expect(hunt).toBeGreaterThan(seen.indexOf('hg_tib_letter,31,9')); expect(seen[hunt]).toMatch(/,31,(10|11)$|,32,/);
    expect(texts.filter((t) => /eighteenth of October/.test(t))).toHaveLength(1);
    expect(texts.join('\n')).not.toMatch(BAD);
    expect(contemporaries(s).find((p) => p.hist === 'sejanus')!.alive).toBe(false);
  });
  it('a man of the street has the other afternoon', () => {
    const { seen, texts } = live('street', 32, { hg_tib_piso: 0 });
    expect(seen.filter((x) => x.startsWith('hg_'))).toEqual([...CITY, 'hg_tib_ropes,31,9', 'hg_tib_informer,32,5']);
    expect(texts.join('\n')).toMatch(/You had hold of Piso/);
    expect(texts.join('\n')).not.toMatch(BAD);
  });
  it('a boy and a man abroad have the four great days, and the others as news', () => {
    for (const [who, way] of [['boy', 'boy'], ['away', 'letter']] as const) {
      const { s, seen } = live(who, 32);
      expect(seen.filter((x) => x.startsWith('tib_'))).toEqual([`tib_ashes:${way},20,1`, `tib_piso:${way},20,4`, `tib_masks:${way},23,8`, `tib_letter:${way},31,9`]);
      expect(seen.some((x) => x.startsWith('hg_'))).toBe(false);
      expect(s.log.some((l) => /Terentius/.test(l.text))).toBe(true);
    }
  });
  it('Germanicus is alive until Rome hears of it, and Piso and Sejanus die in their months', () => {
    const { s } = live('house', 31);
    const of = (k: string) => contemporaries(s).find((p) => p.hist === k)!;
    expect([of('germanicus').deathYear, of('germanicus').diedMonth]).toEqual([19, 11]);
    expect([of('piso_cn').deathYear, of('piso_cn').diedMonth]).toEqual([20, 4]);
    expect([of('drusus_c').deathYear, of('drusus_c').diedMonth]).toEqual([23, 8]);
    expect([of('sejanus').deathYear, of('sejanus').diedMonth]).toEqual([31, 9]);
  });
  it('what he said comes back: the informer has it on his tablet, and it moves the odds', () => {
    const s = make(); s.year = 32; s.month = 5;
    expect(EVENTS.hg_tib_informer.text(s, {})).toMatch(/laughed at a recital/);
    const clean = lineOdds(s), price = tabletPrice(s), few = askOdds(s);
    Object.assign(s.flags, { hgx_tib_ashes: 2, hgx_tib_piso: 2, hgx_tib_book: 4, hgx_tib_ladder: 3, hgx_tib_letter: 2 });
    const t = EVENTS.hg_tib_informer.text(s, {});
    expect(t).toMatch(/He had his orders/); expect(t).toMatch(/He stood on him/); expect(t).toMatch(/a work on bees/); expect(t).toMatch(/joke about a shoe/);
    expect(charges(s)).toHaveLength(5);
    expect(lineOdds(s)).toBeLessThan(clean); expect(tabletPrice(s)).toBeGreaterThan(price); expect(askOdds(s)).toBeGreaterThan(few);
    for (const o of EVENTS.hg_tib_informer.options) expect(o.hint!(s, {})).toMatch(/%|denarii/);
  });
  it('a book that was kept is asked for in 37, and a book that was given up is not', () => {
    for (const [choice, again] of [[0, false], [1, true], [3, true]] as const) {
      const { seen, texts } = live('house', 37, { hg_tib_book: choice, hg_tib_informer: 3 });
      expect(seen.includes('hg_tib_marcia,37,5'), String(choice)).toBe(again);
      if (choice === 3) expect(texts.join('\n')).toMatch(/say(s)? that they are about bees/);
    }
  });
  it('no other start has any of it', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed: 5, scenario: 'catiline' });
    s.year = 20; for (const d of DAYS.filter((x) => x.id.startsWith('tib_'))) expect(d.ready!(s), d.id).toBe(false);
    for (const k of ['tib_ashes', 'tib_piso', 'tib_masks', 'tib_letter']) expect(TOLD[k], k).toBeTruthy();
  });
  it('a senator\'s son may listen at the door of the temple', () => {
    const s = make('nobilis'); s.people[s.playerId].senator = false;
    expect(inTheHouse(s)).toBe(true);
    expect(inTheHouse(make('plebs'))).toBe(false);
  });
  it('every answer of every scene can be given, by every kind of man', () => {
    for (const id of Object.keys(EVENTS).filter((x) => x.startsWith('hg_tib'))) EVENTS[id].options.forEach((o, i) => {
      for (const seed of [1, 2, 3, 4, 5]) {
        const s = make('nobilis', seed); s.year = 31; s.month = 9; s.people[s.playerId].birthYear = addYears(31, -40); s.people[s.playerId].senator = true; s.player.money = 60_000;
        if (seed > 2) s.flags.sejFriend = 1;
        s.pending = [{ eventId: id, ctx: {} }];
        if (o.blocked?.(s, {})) continue;
        expect(`${o.hint!(s, {})} ${resolveEvent(s, i)}`, `${id} ${i}`).not.toMatch(BAD);
      }
    });
  });
});
