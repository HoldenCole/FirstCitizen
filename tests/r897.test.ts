import { describe, expect, it } from 'vitest';
import { DESKS, KIN, PLAIN, SCHOOLED, STEPS } from '../src/data/professio';
import { CASES } from '../src/data/negotia';
import { COURSES } from '../src/data/schools';
import { CALLINGS, CALLING_XP } from '../src/data/trades';
import { ACTIONS, actionShown, performAction, pleaOdds } from '../src/engine/actions';
import { callingBlocked, callingMonthly, callingPay, takeCalling } from '../src/engine/commerce';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { ahead, jobOdds, jobs, KNOWN, OFFER_GAP, professioMonthly, stepWhy } from '../src/engine/professio';
import type { GameState } from '../src/engine/types';
import { schoolLine, stepMonth } from '../src/engine/professioState';

const fitGame = (): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Gavius', background: 'plebs', scenario: 'gracchi', seed: 3, startAge: 24 } as never) as GameState; s.pending = []; s.player.diplomas = []; s.player.actionsLeft = 9; Object.assign(s.people[s.playerId].stats, { oratory: 9, learning: 10, stewardship: 9 }); s.player.money = 50_000; return s; };
const law = (id = 'advocate', xp = 80, d: string[] = []) => { const s = fitGame(); s.player.calling = { id, xp, since: s.year } as never; s.player.diplomas = d; return s; };

describe('schooling and the callings', () => {
  it('names only real courses, and every calling is helped by some', () => {
    for (const id of Object.keys(CALLINGS)) expect(Object.keys(SCHOOLED[id] ?? {}).length, id).toBeGreaterThanOrEqual(4);
    for (const t of Object.values(SCHOOLED)) for (const c of Object.keys(t)) expect(COURSES[c], c).toBeDefined();
    for (const d of Object.values(DESKS)) for (const w of [...d.slots, ...d.great]) for (const c of Object.keys(w.helps)) expect(COURSES[c], c).toBeDefined();
    for (const x of STEPS) { expect(CALLINGS[x.of], x.id).toBeDefined(); expect(PLAIN[x.id], x.id).toBeTruthy(); for (const c of x.needs) expect(COURSES[c], c).toBeDefined(); }
    for (const [a, b] of KIN) { expect(CALLINGS[a]).toBeDefined(); expect(CALLINGS[b]).toBeDefined(); }
    for (const l of Object.values(CASES)) for (const c of l) for (const o of c.opts) if (o.need) expect(COURSES[o.need], o.need).toBeDefined();
  });
  it('pays a schooled jurist more, and he rises faster', () => {
    const a = law('jurist'), b = law('jurist', 80, ['letters', 'grammar', 'rhetoric', 'law', 'edict']);
    expect(callingPay(b) / callingPay(a)).toBeGreaterThan(1.5); expect(schoolLine(a, 'jurist')).toMatch(/nothing that helps.*Civil Law would add 30%/); expect(schoolLine(b, 'jurist')).toMatch(/adds 65% to its pay and 33%/);
    callingMonthly(a, []); callingMonthly(b, []); expect(b.player.calling!.xp - 80).toBeCloseTo((a.player.calling!.xp - 80) * 1.325, 3);
  });
  it('helps a man who pleads without being an advocate', () => { const s = fitGame(), p = pleaOdds(s); s.player.diplomas = ['letters', 'grammar', 'rhetoric', 'law']; expect(pleaOdds(s)).toBeCloseTo(p + 0.09, 5); });
  it('shuts no calling that was open, and opens four by study', () => {
    const s = fitGame(); for (const id of ['advocate', 'negotiator', 'argentarius', 'redemptor', 'agricola']) expect(callingBlocked(s, id) ?? '', id).not.toMatch(/studied/);
    for (const [id, c] of [['medicus', 'medicine'], ['architectus', 'geometry'], ['philosophus', 'philosophy_stoa'], ['scriptor', 'rhetoric']]) { const t = fitGame(); t.player.diplomas = ['letters']; expect(callingBlocked(t, id)).toMatch(/studied/); t.player.diplomas.push(c); expect(callingBlocked(t, id), id).toBeNull(); }
  });
  it('carries half of what he knows to a neighbouring trade', () => { const s = law('advocate', 100, ['letters', 'law']); expect(takeCalling(s, 'jurist')).toMatch(/Half of what you learnt/); expect(s.player.calling!.xp).toBe(50); });
});

describe('the work that waits', () => {
  it('is a choice of three, each with its odds and what his studies add, and no two months alike', () => {
    for (const id of Object.keys(DESKS)) {
      const s = law(id, 10), seen = new Set<string>(); expect(actionShown(s, ACTIONS.find((a) => a.id === 'take_work')!), id).toBe(true);
      for (let m = 0; m < 40; m++) { const j = jobs(s).filter((x) => x.slot !== undefined); expect(j).toHaveLength(3); for (const x of j) { if (x.slot === 0) { expect(seen.has(x.what), `${id}: ${x.what}`).toBe(false); seen.add(x.what); } s.flags[`art_n${x.slot}`] = (s.flags[`art_n${x.slot}`] ?? 0) + 1; } s.stats.monthsPlayed++; }
    }
  });
  it('goes better for a schooled man, and is done once a month', () => {
    const s = law(), t = law('advocate', 80, ['letters', 'grammar', 'rhetoric', 'law', 'edict']);
    expect(jobOdds(t, jobs(t)[0]) - jobOdds(s, jobs(s)[0])).toBeCloseTo(0.16, 5); expect(jobOdds(t, jobs(t)[1])).toBeGreaterThan(jobOdds(s, jobs(s)[1]));
    const before = s.player.calling!.xp; s.player.actionsLeft = 9; expect(performAction(s, 'take_work', '0')).toBeTruthy(); expect(s.player.calling!.xp).toBeGreaterThan(before); expect(jobs(s).some((j) => j.key === '0')).toBe(false);
    expect(actionShown(s, ACTIONS.find((a) => a.id === 'plead_case')!)).toBe(false);
  });
});

describe('the steps of a career', () => {
  it('asks for rank and schooling, and says which', () => {
    const s = law('advocate', 0), town = STEPS.find((x) => x.id === 'adv_town')!; expect(stepWhy(s, town)).toBe('rank 4 of 5, The Civil Law'); expect(ahead(s).length).toBeGreaterThan(3);
    s.player.calling!.xp = CALLING_XP[3]; s.player.diplomas = ['law']; expect(stepWhy(s, town)).toBe('');
    expect(stepWhy(law('jurist', 300, ['law', 'edict']), STEPS.find((x) => x.id === 'jur_leave')!)).toBeUndefined(); // no Caesar yet
  });
  it('offers one, and the answer lasts', () => {
    const s = law('advocate', 30); professioMonthly(s); expect(s.pending).toHaveLength(0); s.stats.monthsPlayed += OFFER_GAP; professioMonthly(s);
    expect(s.pending[0].eventId).toBe('art_adv_field'); const p = jobOdds(s, jobs(s)[1]); resolveEvent(s, 1); expect(s.flags.art_h_adv_field).toBe(2); expect(jobOdds(s, jobs(s)[1])).toBeCloseTo(Math.min(0.95, p + KNOWN), 5);
    takeCalling(s, 'none'); expect(s.flags.art_h_adv_field).toBeUndefined();
  });
  it('lets him say no, and does not ask again for three years', () => {
    const s = law('advocate', 30); s.flags.art_last = s.stats.monthsPlayed - 9; professioMonthly(s); resolveEvent(s, 3); s.stats.monthsPlayed += 12; professioMonthly(s); expect(s.pending).toHaveLength(0); s.stats.monthsPlayed += 36; professioMonthly(s); expect(s.pending[0]?.eventId).toBe('art_adv_field');
  });
  it('pays a salary each month where it says so', () => { const s = law('medicus', 80, ['medicine', 'grammar']), was = callingPay(s); s.flags.art_h_med_house = 1; expect(stepMonth(s)).toBe(120); expect(callingPay(s)).toBe(was + 120); });
  it('has every step drawn as an event with a way to refuse', () => { for (const x of STEPS) { const e = EVENTS[`art_${x.id}`]; expect(e, x.id).toBeDefined(); expect(e.options.length, x.id).toBe(x.opts.length + 1); } });
  it('tells him once what a course has opened, where the page asks', () => {
    const s = fitGame(); s.player.diplomas = ['letters', 'grammar', 'medicine']; (s as { ianua?: unknown }).ianua = {}; professioMonthly(s); s.stats.monthsPlayed += OFFER_GAP; professioMonthly(s);
    expect(s.pending[0]).toMatchObject({ eventId: 'art_open', ctx: { id: 'medicus' } }); resolveEvent(s, 0); expect(s.player.calling!.id).toBe('medicus');
  });
});
