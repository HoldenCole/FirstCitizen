// The great days of a life (R707): the first polling day walked through hour by hour, with people this life has met.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { holdCount } from '../src/engine/electionEve';
import { projectRace, winChance } from '../src/engine/elections';
import { cleanPending, EVENTS, resolveEvent } from '../src/engine/events';
import { keepInMind } from '../src/engine/intima';
import { comers, primaTold } from '../src/engine/primaComitia';
import { pollYear, toPolls } from '../src/engine/romanYear';
import { openStages } from '../src/engine/stageBeats';
import { stageView } from '../src/engine/stage';
import { exilePlayer, trialChance } from '../src/engine/courts';
import { surprise } from '../src/engine/trialTurn';
import { age, player, shortName } from '../src/engine/util';
import { inRomeNow } from '../src/engine/presence';
import type { GameState, Person } from '../src/engine/types';

const game = (seed = 3, scenario = 'gracchi', background = 'plebs') => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background, seed, scenario } as Parameters<typeof createNewGame>[0]);
/** The morning of his first vote, with one man he helped and one he wronged. */
function day(seed = 3): { s: GameState; friend: Person; foe: Person } {
  const s = game(seed); s.pending = [];
  while (toPolls(s) !== 0) s.month = (s.month + 1) % 12;
  player(s).birthYear = s.year - 30;
  s.player.candidacy = { office: 'quaestor', year: pollYear(s), effort: 20, spent: 0, endorsements: [] } as unknown as NonNullable<GameState['player']['candidacy']>;
  const field = new Set(projectRace(s, 'quaestor').map((r) => r.id));
  const men = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !field.has(p.id) && age(s, p) > 25 && inRomeNow(s, p) && !p.hist);
  const [friend, foe] = men;
  keepInMind(s, friend, 'lent him money when he needed it', 25); keepInMind(s, foe, 'told his father', -25);
  s.flags.prerogFor = 1; s.pending = [{ eventId: 'polling_day', ctx: {} }];
  return { s, friend, foe };
}
const at = (s: GameState) => s.pending[0].eventId;
const answer = (s: GameState, i: number): string => { const id = at(s), t = resolveEvent(s, i); holdCount(s, id); cleanPending(s); if (s.pending.length) openStages(s); return t; };

describe('the first polling day', () => {
  it('brings the man he helped and the man he wronged, each with his deed', () => {
    const { s, friend, foe } = day(), who = comers(s)!;
    expect([who.pro.id, who.con.id]).toEqual([friend.id, foe.id]);
    openStages(s); openStages(s); // asking twice changes nothing
    expect(s.pending.map((p) => p.eventId)).toEqual(['polling_day', 'prima_linea', 'prima_funis', 'prima_extrema']);
    answer(s, 0);
    const text = EVENTS.prima_linea.text(s, s.pending[0].ctx);
    expect(text).toContain(shortName(friend)); expect(text).toContain('lent me money'); expect(text).toContain(shortName(foe)); expect(text).toContain('told my father');
  });
  it('shows the chance that the votes then give, whatever he chooses', () => {
    const { s } = day(); openStages(s); answer(s, 0);
    const hint = EVENTS.prima_linea.options[0].hint!(s, s.pending[0].ctx), told = /becomes (\d+)%|stays at (\d+)%/.exec(hint)!;
    answer(s, 0);
    expect(Math.round(100 * winChance(s, 'quaestor'))).toBe(Number(told[1] ?? told[2]));
    expect(s.flags.dayVotes).toBe(1);
  });
  it('moves the two crowds on the field, and always shows thirty-five', () => {
    const { s } = day(); openStages(s); answer(s, 0);
    for (let g = 0; g < 3; g++) {
      const v = stageView(s, s.pending[0])!;
      expect(v.poll!.mine + v.poll!.his).toBe(35); expect(v.says).toMatch(/Your agents give you \d+ of 35 tribes/); expect(v.step).toBe(g + 2); expect(v.of).toBe(5);
      const open = EVENTS[at(s)].options.findIndex((o) => !o.blocked?.(s, s.pending[0].ctx)); answer(s, open);
    }
    expect(at(s)).toMatch(/^election_(won|lost)$/); expect(stageView(s, s.pending[0])!.step).toBe(5);
  });
  it('opens and closes answers at noon by what he did in the morning', () => {
    const steps = 1, tale = 2;
    const noon = (i: number) => { const { s } = day(); openStages(s); answer(s, 0); answer(s, i); const c = s.pending[0].ctx, o = EVENTS.prima_funis.options; return [steps, tale].map((k) => !o[k].blocked!(s, c)); };
    expect(noon(0)).toEqual([true, false]); // he walked with his friend: the friend will speak
    expect(noon(2)).toEqual([false, true]); // he owned to the wrong: the other may say so
  });
  it('says who settled it only when the margin bears it out', () => {
    const { s, friend, foe } = day(); s.sflags.primaOf = s.playerId; s.sflags.primaWho = `${friend.id}=3|${foe.id}=-3`; s.flags.dayVotesYear = s.year;
    const night = (mine: number, other: number) => { s.player.lastElection = { office: 'quaestor', year: s.year, month: s.month, seats: 1, rows: [{ id: s.playerId, score: mine }, { id: 'z', score: other }].sort((a, b) => b.score - a.score) }; };
    night(52, 50); expect(primaTold(s, true)).toContain('you would have lost');
    night(60, 50); expect(primaTold(s, true)).not.toContain('you would have lost');
    night(50, 52); expect(primaTold(s, false)).toContain(`${shortName(foe)} took 3 from you`);
    night(50, 70); expect(primaTold(s, false)).not.toContain('took 3 from you');
  });
  it('comes once in a life, never to a man who has stood before, and never under the emperors', () => {
    const a = day().s; a.flags.repulsa_quaestor = 1; openStages(a); expect(a.pending.length).toBe(1);
    const b = day().s; openStages(b); b.pending = [{ eventId: 'polling_day', ctx: {} }]; openStages(b); expect(b.pending.length).toBe(1);
    const c = game(3, 'tiberius'); c.year = 20; c.player.candidacy = { office: 'quaestor', year: pollYear(c), effort: 0, spent: 0, endorsements: [] } as never; c.pending = [{ eventId: 'polling_day', ctx: {} }]; openStages(c); expect(c.pending.some((p) => p.eventId === 'prima_linea')).toBe(false);
  });
});

describe('one more witness', () => {
  /** The accused on the day, when his witnesses have been heard; `i`: how he used that hour. */
  function court(i: number, win: boolean, wrong = true): { s: GameState; foe: Person } {
    const { s, friend, foe } = day(5); s.player.candidacy = undefined; s.year = -70; for (const p of [friend, foe]) p.birthYear = -110;
    if (!wrong) foe.inner = undefined, foe.opMods = [], foe.deeds = [];
    const opp = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && ![friend.id, foe.id].includes(p.id) && !p.hist)!;
    s.player.trial = { id: 't', charge: 'repetundae', prosecutorId: opp.id, defendantId: s.playerId, playerRole: 'defendant', month: s.month, year: s.year, strength: 50, prepared: 1 };
    player(s).stats.oratory = win ? 30 : 0; s.pending = [{ eventId: 'trial_day', ctx: { charge: 'repetundae' } }]; openStages(s);
    let g = 0; do { const c = structuredClone(s); answer(c, i); if ((c.player.trial!.day === 'broke') === win || i !== 1) { Object.assign(s, c); break; } s.rng = (Number(s.rng) + 7919) as never; } while (g++ < 60);
    return { s, foe: s.people[foe.id] };
  }
  it('comes between the witnesses and the speech, with what he really did', () => {
    const { s, foe } = court(1, true);
    expect(s.pending.map((p) => p.eventId)).toEqual(['trial_turn', 'trial_speech']);
    const t = EVENTS.trial_turn.text(s, s.pending[0].ctx); expect(t).toContain(shortName(foe)); expect(t).toContain('told my father');
    expect([stageView(s, s.pending[0])!, stageView(s, s.pending[1])!].map((v) => [v.step, v.of])).toEqual([[2, 4], [3, 4]]);
    openStages(s); expect(s.pending.length).toBe(2);
  });
  it('a man with nothing behind him gets a liar, and cannot own to a lie', () => {
    const { s } = court(0, true, false); for (const p of Object.values(s.people)) { p.inner = undefined; p.opMods = []; p.deeds = []; }
    expect(surprise(s).k).toBe('liar'); expect(EVENTS.trial_turn.options[0].blocked!(s, { k: 'liar' })).toBeTruthy();
  });
  it('the hour before opens and shuts his answers, and his answer opens words in the speech', () => {
    const lost = court(1, false).s; expect(lost.player.trial!.day).toBe('beaten'); expect(EVENTS.trial_turn.options[1].blocked!(lost, lost.pending[0].ctx)).toBeTruthy();
    const open = (s: GameState) => EVENTS.trial_speech.options.slice(3).map((o) => !o.blocked!(s, {}));
    for (const [i, want] of [[0, [true, false]], [3, [false, true]]] as const) { const { s } = court(0, true); expect(open(s)).toEqual([false, false]); answer(s, i); expect(at(s)).toBe('trial_speech'); expect(open(s)).toEqual(want); }
  });
  it('says the chance that there then is', () => {
    const { s } = court(0, true); const c = s.pending[0].ctx, told = /\((\d+)%\)/.exec(EVENTS.trial_turn.options[3].hint!(s, c))![1]; answer(s, 3);
    expect(Math.round(100 * trialChance(s, 'self'))).toBe(Number(told));
  });
});

describe('an exile, out and home', () => {
  it('has the whole window for its three days, and leaves the other falls in theirs', () => {
    const { s, friend, foe } = day(7); s.player.candidacy = undefined; s.player.inRome = true; s.pending = [];
    exilePlayer(s, 4); const pe = s.pending.find((p) => p.eventId === 'ruina')!; s.pending = [pe];
    expect([pe.ctx.b, pe.ctx.w].map((x) => String(x).split('|')[0])).toEqual([friend.id, foe.id]);
    const sets: unknown[] = []; for (let g = 0; g < 3; g++) { const v = stageView(s, s.pending[0])!; sets.push([v.look.set, v.step, v.of]); if (g === 1) expect([v.us[1].id, v.them[0].id]).toEqual([friend.id, foe.id]); resolveEvent(s, 0); }
    expect(sets).toEqual([['packing', 1, 3], ['lastdinner', 2, 3], ['gateout', 3, 3]]);
    expect(stageView(s, { eventId: 'ruina', ctx: { k: 'nota', n: 0 } })).toBeUndefined();
    // four years later: the same people at the same gate, and what he took is in the cart
    s.year += 4; s.pending = [{ eventId: 'exile_ends', ctx: {} }]; openStages(s); expect(s.pending.map((p) => p.eventId)).toEqual(['ex_home', 'exile_ends']);
    const t = EVENTS.ex_home.text(s, s.pending[0].ctx); expect(t).toContain('four years'); expect(t).toContain(shortName(friend)); expect(t).toContain(shortName(foe));
    const was = foe.opinion; resolveEvent(s, 0); expect(foe.opinion).toBeLessThan(was); expect(at(s)).toBe('exile_ends');
    resolveEvent(s, 0); expect(player(s).exiled).toBe(false); expect(s.sflags.exLeft).toBeUndefined();
  });
  it('a man who only withdrew comes home as before', () => {
    const { s } = day(7); player(s).exiled = true; s.flags.withdrawn = 1; s.pending = [{ eventId: 'exile_ends', ctx: {} }]; openStages(s); expect(s.pending.length).toBe(1); expect(stageView(s, s.pending[0])).toBeUndefined();
  });
});
