// Round 817: the small scenes go round among the same few men of the Senate, and each scene says what you last did to the man in it (the RPG
// buyer: "six to eight lasting people who fill the small scenes and remember").
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { beginFortuna, lastTime } from '../src/engine/fortuna';
import { FORS } from '../src/data/fortuna/index';
import { MEMINIT } from '../src/data/fortuna/meminit';
import type { GameState } from '../src/engine/types';

const life = (seed: number): GameState => { const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed, scenario: 'gracchi' }); s.people[s.playerId].senator = true; s.player.money = 90_000; s.player.inRome = true; beginFortuna(s); return s; };
const senator = (s: GameState) => Object.values(s.people).find((p) => p.alive && p.senator && !p.hist && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;

describe('the same few men, and what they remember', () => {
  it('there is a line for each answer of each scene, short, and said of him', () => {
    for (const [id, l] of Object.entries(MEMINIT)) {
      expect(FORS[id], id).toBeTruthy(); expect(l.length, id).toBe(FORS[id].opts.length);
      for (const x of l) { expect(x.split(' ').length, x).toBeLessThanOrEqual(15); expect(x, x).toMatch(/^(you|he|your) /); expect(x, x).toMatch(/\b(him|his|he)\b/); expect(x, x).not.toMatch(/[.!?]$/); }
    }
  });
  it('an answer is kept with the man, his page says it, and the next scene with him recalls it with its year', () => {
    const s = life(3), p = senator(s); p.opinion = 0; const first = { w: 1, who: p.id };
    expect(EVENTS.fo_painter_sale.text(s, first)).not.toMatch(/ago/);
    EVENTS.fo_painter_sale.options[2].effect(s, first); expect(s.fortuna!.met![p.id]).toMatch(/^fo_painter_sale\|2\|/); expect((p.opMods ?? []).some((m) => m.r === 'You gave him your painter')).toBe(true);
    const c = { w: 1, who: p.id }, say = (): string => lastTime(s, 'fo_wager_race', c);
    expect(say()).toBe('Not long ago you gave him your painter.'); const m = s.month; s.month = m < 6 ? m + 5 : m - 7; if (m >= 6) s.year += 1; expect(say()).toBe('Not a year ago you gave him your painter.'); s.month = m; if (m >= 6) s.year -= 1; s.year += 1; expect(say()).toBe('A year ago you gave him your painter.'); s.year += 1; expect(EVENTS.fo_wager_race.text(s, c)).toMatch(/back\?" Two years ago you gave him your painter\.$/);
    s.year += 9; expect(say()).toBe('Years ago you gave him your painter.'); expect(lastTime(s, 'fo_name_forgotten', c)).toBe(''); expect(lastTime(s, 'fo_wager_race', { w: 1, who: 'nobody' })).toBe('');
  });
  it('a wife in the scene is not the man in it', () => {
    const s = life(4), p = senator(s), w = Object.values(s.people).find((x) => x.alive && x.gender === 'f')!; w.familyId = s.playerFamilyId; w.spouseId = s.playerId; s.people[s.playerId].spouseId = w.id;
    EVENTS.fo_dv_choice.options[1].effect(s, { w: 1, who: w.id, him: p.id });
    expect(Object.keys(s.fortuna!.met!)).toEqual([p.id]); expect((w.opMods ?? []).some((m) => /emptied her cup/.test(m.r))).toBe(false);
  });
  it('over some lives most scenes after the first few are with a man he knows, and never with more than a handful of living men', () => {
    let scenes = 0, known = 0;
    for (const seed of [3, 7, 11]) {
      const s = life(seed), me = s.playerId;
      for (let m = 0; m < 300 && !s.gameOver && s.playerId === me; m++) {
        s.people[me].health = 100; s.people[me].senator = true; s.player.money = Math.max(s.player.money, 50_000);
        for (let k = 0; k < 40 && s.pending.length && s.playerId === me; k++) {
          const pe = s.pending[0], ev = EVENTS[pe.eventId]; if (!ev || (ev.valid && !ev.valid(s, pe.ctx))) { s.pending.shift(); continue; }
          if (MEMINIT[pe.eventId]) { const him = String(pe.ctx.him ?? pe.ctx.foe ?? pe.ctx.who); if (Object.keys(s.fortuna?.met ?? {}).length) { scenes++; if (s.fortuna!.met![him]) known++; } }
          const open = ev.options.map((o, i) => ({ o, i, h: o.hint?.(s, pe.ctx) ?? '' })).filter(({ o, h }) => !o.blocked?.(s, pe.ctx) && !o.hidden?.(s, pe.ctx) && !/you die|exile/.test(h)), n = s.pending.length;
          resolveEvent(s, open[(m * 7 + k) % Math.max(1, open.length)]?.i ?? 0); if (s.pending.length === n && s.pending[0] === pe) s.pending.shift();
        }
        endMonth(s);
      }
      expect(Object.keys(s.fortuna?.met ?? {}).filter((id) => s.people[id]?.alive).length).toBeLessThanOrEqual(8);
    }
    expect(scenes).toBeGreaterThan(5); expect(known / scenes).toBeGreaterThan(0.4);
  }, 60_000);
});
