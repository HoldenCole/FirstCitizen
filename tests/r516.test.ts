// Round 516: the world mourns a great Roman. The courts that loved the dead head of the house answer his funeral two to
// six months on, in their own way, and the heir chooses how to receive them; the peoples who hated him are glad.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { EVENTS } from '../src/engine/events';
import { abroadSuccession, LUCTUS_FELT } from '../src/engine/abroadState';
import { LUCTUS, luctusGentiumMonthly } from '../src/engine/luctusGentium';
import { foreignOf } from '../src/engine/foreignState';
import { player } from '../src/engine/util';

const game = (sc: string, seed = 5) => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc } as never);

/** The head of the house dies with these courts' regard for him; the record is written as the succession does it. */
function deathWith(regard: Record<string, number>, rank: number, sc = 'catiline'): GameState {
  const s = game(sc);
  s.world.wars = [];
  for (const [id, v] of Object.entries(regard)) { const f = foreignOf(s, id); f.you = v; delete f.gone; }
  const deadId = s.playerId;
  abroadSuccession(s, { id: deadId, rank });
  s.pending = []; s.log = [];
  return s;
}
const months = (s: GameState, n: number) => { for (let i = 0; i < n; i++) { s.stats.monthsPlayed++; luctusGentiumMonthly(s); } };

describe('R516: the courts that felt for him are written down before the succession halves their regard', () => {
  it('keeps the regard he had, one way or the other, and the dead man\'s rank', () => {
    const s = deathWith({ parthia: 70, numidia: 30, armenia: -55 }, 4);
    const [dead, , rank, list] = s.sflags.luctusGentium!.split('|');
    expect(dead).toBe(s.playerId);
    expect(rank).toBe('4');
    expect(list.split(',').sort()).toEqual(['armenia:-55', 'parthia:70']);
    expect(foreignOf(s, 'parthia').you).toBe(35);
    expect(LUCTUS_FELT).toBe(40);
  });
  it('the succession passes the dead man and his rank (family.ts)', () => {
    const src = readFileSync('src/engine/family.ts', 'utf8');
    expect(src).toMatch(/const deadRank = rankOf\(s, pc\);[^\n]*\n\s+pc\.alive = false;/);
    expect(src).toContain('abroadSuccession(s, { id: pc.id, rank: deadRank });');
  });
});

describe('R516: the answer to the funeral', () => {
  it('waits two months, then the Parthian king mourns in the Parthians\' way', () => {
    const s = deathWith({ parthia: 70 }, 4);
    months(s, LUCTUS.from - 1);
    expect(s.pending).toHaveLength(0);
    months(s, 1);
    const pe = s.pending.find((p) => p.eventId === 'luctus_gentium')!;
    expect(pe).toBeTruthy();
    expect(s.sflags.luctusGentium).toBeUndefined();
    const text = EVENTS.luctus_gentium.text(s, pe.ctx);
    expect(text).toMatch(/has put off his hunting and the banquets of his nobles/);
    expect(text).toMatch(/Phraates/);
  });
  it('received at the tomb: three quarters of his regard, dignitas, and a line in the house history', () => {
    const s = deathWith({ parthia: 70 }, 4);
    months(s, LUCTUS.from);
    const pe = s.pending.find((p) => p.eventId === 'luctus_gentium')!;
    const dig = player(s).dignitas;
    const hist = s.player.houseHistory.length;
    const out = String(EVENTS.luctus_gentium.options[0].effect(s, pe.ctx));
    expect(foreignOf(s, 'parthia').you).toBe(53);
    expect(player(s).dignitas).toBe(dig + LUCTUS.dignitas);
    expect(out).toMatch(/the regard of the Parthians for you \+18 \(now 53\)/);
    expect(s.player.houseHistory.length).toBe(hist + 1);
    expect(s.player.houseHistory.at(-1)).toMatch(/the Parthians mourned/);
  });
  it('thanked by letter: each court +5', () => {
    const s = deathWith({ parthia: 70 }, 4);
    months(s, LUCTUS.from);
    const pe = s.pending.find((p) => p.eventId === 'luctus_gentium')!;
    EVENTS.luctus_gentium.options[1].effect(s, pe.ctx);
    expect(foreignOf(s, 'parthia').you).toBe(35 + LUCTUS.letter);
  });
  it('a man below a senator is mourned only by a court that loved him well', () => {
    const s = deathWith({ parthia: 50 }, 1);
    months(s, LUCTUS.last);
    expect(s.pending.some((p) => p.eventId === 'luctus_gentium')).toBe(false);
    const t = deathWith({ parthia: 65 }, 1);
    months(t, LUCTUS.from);
    expect(t.pending.some((p) => p.eventId === 'luctus_gentium')).toBe(true);
  });
  it('the peoples who hated him are glad, in a line, when no court mourns him', () => {
    const s = deathWith({ armenia: -60 }, 4);
    months(s, LUCTUS.from);
    expect(s.pending).toHaveLength(0);
    expect(s.log.map((l) => l.text).join(' ')).toMatch(/They hated .+; you are his heir/);
  });
  it('another scene waiting holds the answer back until the sixth month', () => {
    const s = deathWith({ parthia: 70 }, 4);
    s.pending.push({ eventId: 'succession', ctx: {} });
    months(s, LUCTUS.last - 1);
    expect(s.pending.some((p) => p.eventId === 'luctus_gentium')).toBe(false);
    months(s, 1);
    expect(s.pending.some((p) => p.eventId === 'luctus_gentium')).toBe(true);
  });
  it('under the emperors, kings mourning a subject trouble Caesar', () => {
    const s = deathWith({ parthia: 70 }, 4, 'trajan');
    const pr = s.people[s.princepsId!];
    pr.alive = true;
    const before = pr.opinion;
    months(s, LUCTUS.from);
    const pe = s.pending.find((p) => p.eventId === 'luctus_gentium')!;
    expect(EVENTS.luctus_gentium.options[0].hint!(s, pe.ctx)).toMatch(/Caesar does not like kings to mourn a subject: his opinion −4/);
    EVENTS.luctus_gentium.options[0].effect(s, pe.ctx);
    expect(pr.opinion).toBeLessThan(before);
  });
  it('three peoples of one kind mourn him each in their own words', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = deathWith({ galatians: 70, germans: 65, gauls: 60 }, 4);
      s.month = seed;
      months(s, LUCTUS.from);
      const pe = s.pending.find((p) => p.eventId === 'luctus_gentium')!;
      const body = EVENTS.luctus_gentium.text(s, pe.ctx).split('\n\n')[1];
      const said = body.split(/(?<=\.) (?=[A-Z])/).map((l) => l.replace(/the (Galatians|Germans|Gauls)/g, 'X'));
      expect(said.length).toBe(3);
      expect(new Set(said).size).toBe(3);
    }
  });
  it('a queen\'s envoy pours wine in the queen\'s name, not his master\'s (Cleopatra, 40 BC)', () => {
    const seen: string[] = [];
    for (let m = 0; m < 12; m++) {
      const s = deathWith({ ptolemies: 70 }, 4);
      s.year = -40; s.month = m;
      months(s, LUCTUS.from);
      const pe = s.pending.find((p) => p.eventId === 'luctus_gentium')!;
      seen.push(EVENTS.luctus_gentium.text(s, pe.ctx));
    }
    expect(seen.join(' ')).not.toMatch(/his master's/);
    expect(seen.some((t) => /in the queen's name/.test(t))).toBe(true);
    expect(seen.some((t) => /Queen Cleopatra VII/.test(t))).toBe(true);
  });
  it('a boy heir\'s guardian writes the letters, in his name', () => {
    const s = deathWith({ parthia: 70 }, 4);
    months(s, LUCTUS.from);
    const pe = s.pending.find((p) => p.eventId === 'luctus_gentium')!;
    player(s).birthYear = s.year - 6;
    const o = EVENTS.luctus_gentium.options[1];
    expect(o.labelFn!(s, pe.ctx)).toMatch(/^Have your guardian thank them by letter in your name/);
    expect(o.effect(s, pe.ctx)).toMatch(/^Your guardian writes to each in your name/);
  });
  it('no one cheers in the streets of a forest: the glad line fits the seat', () => {
    for (let m = 0; m < 12; m++) {
      const s = deathWith({ parthia: 70, germans: -70, britons: -65 }, 4, 'trajan');
      s.month = m;
      months(s, LUCTUS.from);
      const pe = s.pending.find((p) => p.eventId === 'luctus_gentium')!;
      const glad = EVENTS.luctus_gentium.text(s, pe.ctx).split('Not everyone grieves. ')[1] ?? '';
      expect(glad).not.toMatch(/(forest|mountains|land of)[^.]*cheered in the streets/i);
      const said = glad.split(/(?<=\.) (?=[A-Z])/).filter((l) => /^[A-Z]/.test(l));
      expect(new Set(said.map((l) => l.replace(/the (Germans|Britons)/g, 'X'))).size).toBe(said.length);
    }
  });
  it('a kingdom with no king named this year mourns through its court, not its chiefs (Armenia, AD 98)', () => {
    const s = deathWith({ armenia: 70 }, 4, 'trajan');
    months(s, LUCTUS.from);
    const pe = s.pending.find((p) => p.eventId === 'luctus_gentium')!;
    const text = EVENTS.luctus_gentium.text(s, pe.ctx);
    expect(text).toMatch(/[Tt]he court of Armenia/);
    expect(text).not.toMatch(/chiefs/);
  });
});
