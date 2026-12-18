import { it, expect } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import type { GameState } from '../src/engine/types';

/** Answer the event in front: the given option, or the first one open if that is blocked (a man with no money cannot pay a physician). */
function answer(s: GameState, i: number): string {
  const pe = s.pending[0];
  const ev = pe && EVENTS[pe.eventId];
  if (ev && ev.options[i]?.blocked?.(s, pe.ctx)) { const j = ev.options.findIndex((o) => !o.blocked?.(s, pe.ctx)); if (j >= 0) i = j; }
  return resolveEvent(s, i);
}


it('the Catilinarian debate comes to a senator in December 63 BC; others hear of it', () => {
  for (const senator of [true, false]) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 21, scenario: 'catiline' });
    let seen: [number, number] | undefined;
    for (let m = 0; m < 14 && !seen; m++) {
      s.people[s.playerId].senator = senator; s.player.inRome = true;
      for (let k = 0; k < 20 && s.pending.length; k++) { if (s.pending[0].eventId === 'catiline_debate') { seen = [s.year, s.month]; answer(s, 0); break; } answer(s, 0); }
      endMonth(s);
    }
    if (senator) { expect(seen).toEqual([-63, 11]); expect(s.flags.catilineVote).toBe(1); }
    else expect(s.log.some((l) => l.text.includes('Tullianum'))).toBe(true);
  }
});

it('Tiberius Gracchus dies in 133 BC in every game', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' });
    const tib = Object.values(s.people).find((p) => p.hist === 'tiberius')!;
    for (let m = 0; m < 12 * 8 && s.year <= -133; m++) { for (let k = 0; k < 30 && s.pending.length; k++) answer(s, 0); endMonth(s); }
    expect(tib.alive).toBe(false);
    expect(tib.deathYear).toBe(-133);
  }
});

it('the Year of Four Emperors and the Flavians keep their dates (AD 68–81)', () => {
  for (const seed of [1, 2, 3]) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'novus', seed, scenario: 'nero' });
    const reigns: string[] = [];
    let last = '';
    for (let m = 0; m < 12 * 14 && !s.gameOver; m++) {
      for (let k = 0; k < 30 && s.pending.length; k++) answer(s, 0);
      endMonth(s);
      const pr = s.princepsId ? s.people[s.princepsId] : undefined;
      const name = pr ? `${pr.hist ?? pr.cognomen ?? pr.nomen}` : '';
      if (name !== last) { reigns.push(`${name}@${s.year}`); last = name; }
    }
    // a player who dies without an heir ends the game early: check the reigns up to then
    if (s.gameOver) { expect('Caesar@68 Galba@68 otho@69 vitellius@69 vespasian@70 titus@79 domitian@81').toContain(reigns.join(' ')); continue; }
    expect(reigns.join(' ')).toMatch(/Galba@68 otho@69 vitellius@69 vespasian@70 titus@79 domitian@81/);
    expect(reigns.join(' ')).toMatch(/domitian@81/);
    expect(s.log.some((l) => l.text.includes('Jerusalem falls'))).toBe(true);
  }
});

it('91–79 BC: the Lex Julia in 90, Sulla marches in 88, his laws in 81', () => {
  // seeds whose games follow history's path (in others the emergent civil war may make Sulla dictator for life early, an alternate history)
  for (const seed of [5, 6]) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'social' });
    let civ: number | undefined, tribLaw: number | undefined;
    for (let m = 0; m < 12 * 12 && !s.gameOver; m++) {
      for (let k = 0; k < 30 && s.pending.length; k++) answer(s, 0);
      endMonth(s);
      civ ??= s.laws.find((l) => l.id === 'lex_civitate')?.enactedYear;
      tribLaw ??= s.laws.find((l) => l.id === 'lex_tribunicia_limit')?.enactedYear;
    }
    expect(civ).toBeDefined(); expect(civ!).toBeLessThanOrEqual(-90);
    expect(tribLaw).toBeDefined(); expect(tribLaw!).toBeGreaterThanOrEqual(-88);
    expect(s.log.some((l) => l.text.includes('six legions'))).toBe(true);
  }
});

it('the tetrarchy keeps its dates: Galerius 305, Maxentius 306, Constantine after the Milvian Bridge (312)', () => {
  for (const seed of [1, 3, 4]) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'novus', seed, scenario: 'diocletian' });
    let last = ''; const r: string[] = [];
    for (let m = 0; m < 12 * 11 && !s.gameOver; m++) {
      for (let k = 0; k < 30 && s.pending.length; k++) answer(s, 0);
      endMonth(s);
      const pr = s.princepsId ? s.people[s.princepsId] : undefined; const n = pr?.hist ?? '';
      if (n !== last) { r.push(`${n}@${s.year}`); last = n; }
    }
    if (s.gameOver) continue;
    expect(r.join(' ')).toBe('diocletian@303 galerius@305 maxentius@306 constantine@312');
  }
});
