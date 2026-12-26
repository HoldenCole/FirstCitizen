// R790: a war won in Conquest goes home. The life after it begins in the house of the man who won it, and has a quarrel about it.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { EVENTS } from '../src/engine/events';
import { createNewGame, endMonth, resolveEvent } from '../src/engine/game';
import { AVITUM_SCENES, believed, carried, rivalOf } from '../src/engine/avitum';
import { kinOf, type Legacy } from '../src/engine/avitumState';
import { homeDoor } from '../src/engine/conquest/domum';
import { newConquest, seatOf } from '../src/engine/conquest/rules';
import { WARS, type WarId } from '../src/data/conquest';
import { absMonth } from '../src/engine/courts';
import { scenarioOf } from '../src/data/scenarios';
import { byHand } from '../src/engine/quies';
import { wordCount } from '../src/engine/brevis';
import type { GameState } from '../src/engine/types';

const won = (war: WarId, me: 0 | 1 = 0) => { const c = newConquest(war, me, 'even', 5); c.towns[seatOf(c, me ? 0 : 1)].owner = me; if (war === 'four') c.towns.cremona.owner = me; c.phase = 'over'; c.won = me; c.turn = 12; return c; };
const L: Legacy = { war: 'the war in Spain', year: -209, gens: 2, role: 'legate to Publius Scipio', place: 'New Carthage', band: 'The victors of Baecula', people: 'punic', foe: 'Gisco' };
const life = (seed = 3, scenario = 'gracchi', a: Legacy = L): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', cognomen: 'Celer', background: 'nobilis', seed, scenario, avitum: a });
/** month by month, answering what comes; the house's own quarrel as `pick` says */
function live(s: GameState, months: number, pick: (id: string) => number): string[] {
  const seen: string[] = []; for (let i = 0; i < months && !s.gameOver; i++) { while (s.pending.length && !s.gameOver) { const p = s.pending[0], own = AVITUM_SCENES.includes(p.eventId), e = EVENTS[p.eventId]; if (own) seen.push(p.eventId); let o = own ? pick(p.eventId) : e.options.findIndex((x) => !x.hidden?.(s, p.ctx) && !x.blocked?.(s, p.ctx)); if (e.options[o]?.hidden?.(s, p.ctx) || e.options[o]?.blocked?.(s, p.ctx)) o = e.options.findIndex((x) => !x.hidden?.(s, p.ctx) && !x.blocked?.(s, p.ctx)); resolveEvent(s, Math.max(0, o)); } endMonth(s, 'abstain'); } return seen;
}
describe('the door home', () => {
  it('stands open after a war that Rome won here and in history, and leads to the years after it', () => {
    for (const w of WARS) { const d = homeDoor(won(w.id)); if (w.id === 'spartacus') { expect(d).toBeUndefined(); continue; } expect(d, w.id).toBeDefined(); const y = scenarioOf(d!.scenario).year; expect(y, w.id).toBeGreaterThan(w.year); expect(d!.avitum.place, w.id).not.toBe('Rome'); expect(d!.say).toContain(d!.avitum.place); expect(d!.say).toContain('Ancestry +5'); }
    expect(homeDoor(won('scipio'))!.as).toBe('grandson'); expect(homeDoor(won('mithridates'))!.as).toBe('son'); expect(homeDoor(won('dacia'))!.as).toBe('heir');
  });
  it('is shut for the other side, for a war that was lost or is not over, and for one that two played', () => {
    expect(homeDoor(won('hannibal', 1))).toBeUndefined(); const lost = won('hannibal'); lost.won = 1; expect(homeDoor(lost)).toBeUndefined(); const on = won('hannibal'); on.phase = 'mine'; expect(homeDoor(on)).toBeUndefined(); const two = won('hannibal'); two.two = {} as never; expect(homeDoor(two)).toBeUndefined();
  });
  it('takes the name of the commander whom the player made', () => { const c = won('hannibal'); c.dux = { name: 'Titus Vibius Celer', role: 2, fell: { at: seatOf(c, 1), turn: 4 } } as never; const d = homeDoor(c)!; expect([d.nomen, d.cognomen]).toEqual(['Vibius', 'Celer']); expect(d.avitum.name).toBe('Titus Vibius Celer'); expect(d.avitum.fell).toBe('Carthage'); expect(d.say).toContain('Your grandfather Titus Vibius Celer took Carthage'); });
});
describe('the life after it', () => {
  it('is any other life without it, to the last die', () => { const plain = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', cognomen: 'Celer', background: 'nobilis', seed: 3, scenario: 'gracchi' }), with1 = life(); expect(with1.rng).toBe(plain.rng); expect(plain.avitum).toBeUndefined(); expect(with1.families[with1.playerFamilyId].prestige).toBe(plain.families[plain.playerFamilyId].prestige + 5); expect(with1.player.houseHistory.join()).toContain('legate to Publius Scipio, took New Carthage'); });
  it('is no matter of a house that has no commander among its fathers', () => { expect(createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'plebs', seed: 3, scenario: 'gracchi', avitum: L }).avitum).toBeUndefined(); });
  it('tells its scenes in their order, each once, over two or three years', () => {
    let whole = 0; for (const seed of [3, 4, 5, 6]) { const s = life(seed), from = absMonth(s), seen = live(s, 60, () => 0); expect(seen).toEqual(AVITUM_SCENES.slice(0, seen.length)); expect(new Set(seen).size).toBe(seen.length); if (seen.length === 6) { whole++; expect(s.avitum!.end).toMatch(/won|lost/); expect(s.avitum!.next).toBe(7); } expect(absMonth(s)).toBeGreaterThan(from); } expect(whole).toBeGreaterThan(1);
  }, 60_000);
  it('ends with the pay book, if he takes it to the other house', () => { let done = 0; for (const seed of [3, 4, 5]) { const s = life(seed), seen = live(s, 60, (id) => (id === 'av_book' ? 2 : 0)); if (!seen.includes('av_book')) continue; expect(seen).not.toContain('av_answer'); if (seen.includes('av_after')) { done++; expect(s.avitum!.end).toBe('both'); } } expect(done).toBeGreaterThan(0); }, 60_000);
  it('gives him what he gathered on the day, and says how likely it is', () => {
    const s = life(), bare = believed(s); s.avitum!.man = 2; s.avitum!.foeSaw = 1; s.avitum!.picture = 1; expect(believed(s) - bare).toBeCloseTo(0.5, 5); expect(believed(s)).toBeLessThanOrEqual(0.9); s.avitum!.book = 'kept'; expect(carried(s)).toBeLessThan(believed(s)); s.avitum!.next = 5;
    const o = EVENTS.av_answer.options[0]; expect(o.hint!(s, {})).toContain(`${Math.round(carried(s) * 100)}%: Dignitas +8`); expect(EVENTS.av_answer.text(s, {})).toContain('the old man at your table, a man from the other side of the gate and your own picture');
  });
  it('is spoken of as the years make it: his father is his son\'s grandfather', () => { const s = life(); expect(kinOf(s)).toBe('grandfather'); s.player.generation = 2; expect(kinOf(s)).toBe('great-grandfather'); s.player.generation = 3; expect(kinOf(s)).toBe('ancestor'); });
  it('is told in few words by hand, and loses nothing that matters', () => {
    const s0 = life(); s0.avitum!.next = 4; expect(byHand('av_book', EVENTS.av_book.text(s0, {}))).toMatch(/pay book from the war in Spain\. On the day of New Carthage it says: "First in: \S+\. I was behind him with the horse\."/);
    for (const w of WARS) { const d = homeDoor(won(w.id)); if (!d) continue; const s = life(3, d.scenario, d.avitum); AVITUM_SCENES.forEach((id, i) => { for (const end of i === 5 ? ['won', 'lost', 'both'] as const : [undefined]) for (const gens of [1, 2, 3, 6]) { s.avitum!.gens = gens; s.avitum!.next = i + 1; s.avitum!.end = end; const full = EVENTS[id].text(s, {}), t = byHand(id, full); expect(t, `${w.id} ${id} ${end} ${gens}\n${full}`).toBeDefined(); expect(t).not.toMatch(/undefined|\$|  |\.\.| ,/); expect(wordCount(t!), `${w.id} ${id} ${t}`).toBeLessThanOrEqual(75); expect(t!.length).toBeLessThan(full.length); } }); }
  });
  it('reads well in every age and for every people', () => {
    for (const w of WARS) { const d = homeDoor(won(w.id)); if (!d) continue; const s = life(3, d.scenario, d.avitum); expect(rivalOf(s), w.id).toBeDefined(); AVITUM_SCENES.forEach((id, i) => { for (const end of i === 5 ? ['won', 'lost', 'both'] as const : [undefined]) { s.avitum!.next = i + 1; s.avitum!.end = end; const t = EVENTS[id].text(s, {}); expect(t, `${w.id} ${id}`).not.toMatch(/undefined|NaN|\bThe The\b|the The/); } }); }
  });
});
