// R556: the emperors after Constantine's house, their consuls, how they are made and judged, and the end of the city.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { FASTI } from '../src/data/fasti';
import { MEMORY } from '../src/data/consecratio';
import { dated } from '../src/data/datedThings';
import { INTERLUDE_FIGURES } from '../src/data/interludes';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { consulship, yearConsuls } from '../src/engine/fasti';
import { obeysRome } from '../src/engine/galliae';
import { DAYS, hingeDaysMonthly } from '../src/engine/hingeDays';
import { createNewGame } from '../src/engine/newgame';
import { westMonthly } from '../src/engine/romaUltima';
import { powersLine } from '../src/engine/senate';
import { holdThroneNews, shownRuler, throneSeen } from '../src/engine/throneNews';
import { player, shortName } from '../src/engine/util';
import { botMonth } from '../src/sim/bots';
import type { GameState } from '../src/engine/types';

const game = (y: number, m: number, seed = 7): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'plebs', seed, scenario: 'constantine' } as Parameters<typeof createNewGame>[0]);
  s.year = y; s.month = m; s.pending = []; s.log = []; s.player.inRome = true;
  player(s).birthYear = y - 30;
  return s;
};
const seat = (s: GameState, hist: string): void => { const p = Object.values(s.people).find((x) => x.id !== s.playerId && x.alive)!; p.hist = hist; s.princepsId = p.id; };

/** One life from 312 to its end, the man kept under forty: who ruled in January, and every line. */
function life(seed: number): { rulers: Record<number, string>; text: string; end?: GameState['gameOver']; last: number } {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: 'plebs', seed, scenario: 'constantine' } as Parameters<typeof createNewGame>[0]);
  const rulers: Record<number, string> = {}, lines = new Set<string>();
  while (s.year < 460 && !s.gameOver) {
    const p = player(s);
    if (s.year - p.birthYear > 38) p.birthYear = s.year - 30; // under forty and well: no sudden death (valetudo.ts)
    p.health = 90;
    s.player.money = Math.max(s.player.money, 5000);
    if (s.month === 0) rulers[s.year] = s.people[s.princepsId ?? '']?.hist ?? '';
    botMonth(s, 'careerist' as never);
    for (const l of s.log.slice(-60)) if (l.year >= 337) lines.add(dated(l.text, l.year));
  }
  return { rulers, text: [...lines].join('\n'), end: s.gameOver, last: s.year };
}

describe('R556 the rulers from 364 to 455', () => {
  it('a life on the rails has history\'s emperors, no vote of the people, no Princeps, and an end that is told', () => {
    const l = life(4);
    expect([l.last, l.end?.title, l.end?.reason.slice(0, 200)]).toEqual([455, 'The Last Page', expect.any(String)]);
    const want: [number, string][] = [[365, 'valentinian'], [376, 'gratian'], [384, 'valentinian_ii'], [388, 'maximus_e'], [389, 'valentinian_ii'], [393, 'eugenius'], [395, 'theodosius'], [396, 'honorius'], [423, 'honorius'], [424, 'johannes'], [426, 'valentinian_iii'], [455, 'valentinian_iii']];
    for (const [y, h] of want) expect([y, l.rulers[y]]).toEqual([y, h]);
    expect(l.text).not.toMatch(/people make it law|\bPrinceps(?! Senatus)/);
    expect(l.text).not.toMatch(/emperor['’](?!s)/);
    for (const line of ['AD 375, the year after the consulship of Gratian and Equitius', 'AD 379, the consulship of Decimius Magnus Ausonius and Q. Clodius Hermogenianus Olybrius', 'AD 388, the consulship of Maximus.', 'AD 391, the consulship of Eutolmius Tatianus and Q. Aurelius Symmachus', 'AD 395, the consulship of Anicius Hermogenianus Olybrius and Anicius Probinus']) expect(l.text).toContain(line);
  }, 240_000);
});

describe('R556 the consuls', () => {
  it('the fasti run from 353 to 455, but for 375, which had none', () => {
    for (let y = 353; y <= 455; y++) if (y !== 375) expect(FASTI[y]?.length, String(y)).toBeGreaterThan(0);
  });
  it('the header and the Senate page name the same men, and the game\'s own pair sits after them', () => {
    const s = game(312, 0), y = yearConsuls(s);
    for (const n of y.named) expect(consulship(s)).toContain(n);
  });
});

describe('R556 how an emperor is made, and what becomes of him', () => {
  it('the law of the people ends by 235, the decree by 282', () => {
    expect(powersLine('Titus', 79)).toMatch(/people make it law/);
    expect(powersLine('Probus', 276)).not.toMatch(/people/);
    expect(powersLine('Carus', 282)).not.toMatch(/votes|law/);
  });
  it('the title turns with the age', () => {
    expect(dated('The Princeps\' opinion +8', 376)).toBe('The emperor\'s opinion +8');
    expect(dated('The Princeps\' opinion +8', 100)).toBe('The Princeps\' opinion +8');
  });
  it('every emperor of the late lists has a line of his own, and Trajan and Julian are not judged alike', () => {
    const reigning = Object.values(INTERLUDE_FIGURES).flat().filter((f) => f.reign && f.reign >= 337);
    expect(reigning.length).toBeGreaterThan(8);
    for (const f of reigning) expect(MEMORY[f.key], f.key).toBeDefined();
    expect(MEMORY.trajan_f.fate).toBe('god');
    expect(MEMORY.maximinus.fate).toBe('damned');
    expect(MEMORY.constantine.text).toMatch(/Constantinople/);
    const s = game(363, 7); seat(s, 'jovian');
    const d = Object.values(s.people).find((x) => x.id !== s.playerId && x.id !== s.princepsId)!;
    for (const [h, damn] of [['julian', false], ['trajan_f', false], ['maximinus', true]] as [string, boolean][]) {
      d.hist = h;
      const labels = EVENTS.deification.options.map((o) => optionLabel(s, o, { pid: d.id })).join('|');
      expect(/condemn/.test(labels)).toBe(damn);
      expect(labels).not.toMatch(/Move that his memory be damned/);
    }
  });
});

describe('R556 the news of a new ruler waits for its scene', () => {
  it('the old name stands until the scene is read', () => {
    const s = game(312, 9); seat(s, 'maxentius'); throneSeen(s);
    const old = s.princepsId!;
    const next = Object.values(s.people).find((x) => x.alive && x.id !== old && x.id !== s.playerId)!;
    s.princepsId = next.id;
    s.pending = [{ eventId: 'hg_pons_charge', ctx: {} }, { eventId: 'imperial_succession', ctx: {} }];
    s.log.push({ year: 312, month: 9, text: `${shortName(next)} is emperor now.`, tone: 'politics' } as never);
    holdThroneNews(s);
    expect(s.log.some((l) => /emperor now/.test(l.text))).toBe(false);
    expect(s.pending[1].then?.length).toBe(1);
    expect(shownRuler(s)?.id).toBe(old);
    s.pending = [];
    expect(shownRuler(s)?.id).toBe(next.id);
  });
});

describe('R556 the great days', () => {
  const ids = Object.keys(EVENTS).filter((k) => /^hg_(adr|tribute|alt|theo|sacr|frig|ala|capta|van|liber)_/.test(k));
  it('each is told to a man of the street in its month, once', () => {
    for (const [y, m, hist, id] of [[378, 10, 'gratian', 'hg_tribute_boy'], [382, 11, 'gratian', 'hg_alt_out'], [389, 5, 'valentinian_ii', 'hg_theo_entry'], [391, 2, 'valentinian_ii', 'hg_sacr_law'], [394, 11, 'theodosius', 'hg_frig_vesta'], [408, 10, 'honorius', 'hg_ala_ration'], [410, 8, 'honorius', 'hg_capta_gate']] as [number, number, string, string][]) {
      const s = game(y, m); player(s).senator = false; seat(s, hist);
      hingeDaysMonthly(s);
      expect(s.pending.map((e) => e.eventId), id).toContain(id);
      const n = s.pending.length; hingeDaysMonthly(s); expect(s.pending.length).toBe(n);
    }
  });
  it('a game that has left history\'s rails hears nothing of them, and keeps Britain', () => {
    const s = game(410, 8); seat(s, 'honorius'); s.flags.fasti_drift = 99;
    hingeDaysMonthly(s); expect(s.pending.filter((e) => ids.includes(e.eventId))).toEqual([]);
    s.month = 10; westMonthly(s); expect(obeysRome(s, 'britannia')).toBe(true);
  });
  it('Britain goes in the autumn of 410, and its governor comes home', () => {
    const s = game(410, 10); seat(s, 'honorius');
    s.player.command = { province: 'britannia' } as never; s.player.inRome = false;
    westMonthly(s);
    expect(s.player.command).toBeUndefined();
    expect(s.player.inRome).toBe(true);
    expect(obeysRome(s, 'britannia')).toBe(false);
  });
  it('the book may be closed after 410, and is closed in 455', () => {
    const s = game(410, 9); seat(s, 'honorius'); s.pending = [{ eventId: 'hg_liber_august', ctx: {} }];
    resolveEvent(s, 2);
    expect(s.gameOver?.title).toBe('The City Is Taken');
    const go = game(410, 9); seat(go, 'honorius'); go.pending = [{ eventId: 'hg_liber_august', ctx: {} }];
    resolveEvent(go, 0);
    expect(go.gameOver).toBeUndefined();
    expect(DAYS.some((d) => d.id === 'liber_455')).toBe(true);
  });
});
