// Bishops, laws, seers, converting, and the great days of the faith (R860–R864), and the faults the religion testers found.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import type { GameState } from '../src/engine/types';
import { ACTIONS, actionShown } from '../src/engine/actions';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { VATES } from '../src/data/vates';
import { LEGES } from '../src/data/leges';
import { PAPAE } from '../src/data/pontifices';
import { creedLine, nearFaith, recallOdds, speakOdds } from '../src/engine/conversio';
import { bishopOfRome, papaAt } from '../src/engine/episcopi';
import { christianStatus, enterChurch, leaveChurch, mayBeDenounced, regionalShare, setStatus } from '../src/engine/faithState';
import { askOdds, lawGrowth, lawPeace, lawsInForce, legesMonthly } from '../src/engine/legesSacrae';
import { isChristian, rel } from '../src/engine/religionState';
import { foretell, foretoldLine, vatesHere, vatesMonthly } from '../src/engine/vates';
import { player } from '../src/engine/util';

const game = (scenario: string, extra: Record<string, unknown> = {}): GameState => { const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 7, scenario, ...extra }); s.pending = []; return s; };
const act = (id: string) => ACTIONS.find((a) => a.id === id)!;
const at = (s: GameState, y: number, m = 5): GameState => { const d = y - s.year; s.year = y; s.month = m; for (const p of Object.values(s.people)) p.birthYear += d; return s; };
const ERA = (y: number): string => (y < -80 ? 'gracchi' : y < 0 ? 'catiline' : y < 90 ? 'nero' : y < 240 ? 'trajan' : y < 300 ? 'decius' : 'constantine');
const BAD = /undefined|NaN|\[object|\$\{|\bnull\b|\.\.(?!\.)|,,|;;|\(\)/;

describe('the bishops of Rome', () => {
  it('follow one another without overlapping, and history has them by name', () => {
    for (let i = 1; i < PAPAE.length; i++) expect(PAPAE[i].from[0] * 12 + PAPAE[i].from[1], PAPAE[i].name).toBeGreaterThanOrEqual(PAPAE[i - 1].to[0] * 12 + PAPAE[i - 1].to[1]);
    expect(papaAt(251, 6)?.name).toBe('Cornelius');
    expect(papaAt(330, 5)?.name).toBe('Sylvester');
    expect(papaAt(452, 7)?.name).toBe('Leo');
    expect(papaAt(250, 6)).toBeUndefined(); // after Fabian nobody dared
  });
  it('do not know what has not happened yet', () => { const s = at(game('nero'), 62); const b = bishopOfRome(s); expect(b?.name).toBe('Peter'); expect(b!.who).not.toMatch(BAD); });
});

describe('seers and teachers', () => {
  it('every one of them can be met, and every way answers', () => {
    const faults: string[] = [];
    for (const v of VATES) for (const xn of [false, true]) {
      const y = v.years[0][0], make = (): GameState => {
        const s = at(game(ERA(y)), y); s.player.money = 50_000;
        if (xn && y > 40) enterChurch(s);
        s.pending = [{ eventId: 'vates_met', ctx: { id: v.id } }]; return s;
      };
      const ev = EVENTS.vates_met, s0 = make(), c = s0.pending[0].ctx, open = ev.options.map((o, i) => (o.hidden?.(s0, c) ? -1 : i)).filter((i) => i >= 0);
      if (open.length < 2) faults.push(`${v.id}: ${open.length} ways`);
      for (const i of open) {
        const s = make(), o = ev.options[i], said = [ev.text(s, c), optionLabel(s, o, c), String(o.hint?.(s, c) ?? '')].join(' | ');
        if (o.blocked?.(s, c)) continue;
        const out = resolveEvent(s, i) ?? '';
        if (BAD.test(said) || BAD.test(out)) faults.push(`${v.id} ${i}: ${(BAD.exec(said) ?? BAD.exec(out))![0]} in ${said.slice(-200)} => ${out}`);
        if (/told something that is to come/.test(said) && !foretoldLine(s) && !/not explained|already/.test(out)) faults.push(`${v.id} ${i}: nothing foretold`);
      }
    }
    expect(faults).toEqual([]);
  });
  it('are found where they were, when they were, by the action', () => {
    const s = game('gracchi');
    expect(vatesHere(s).length).toBeGreaterThan(0);
    const a = act('seek_vates'), v = vatesHere(s)[0];
    a.run(s, v.id);
    expect(s.pending[0]).toMatchObject({ eventId: 'vates_met', ctx: { id: v.id } });
    s.pending = [];
    expect(a.arg!.options(s).find((o) => o.value === v.id)!.disabled).toBeTruthy();
    s.year += 1; a.run(s, v.id);
    expect(s.pending).toEqual([]); // the second time is a line, not a scene
  });
  it('what is foretold is kept, and comes out or lapses', () => {
    const s = game('trajan');
    foretell(s, 'a seer'); expect(foretoldLine(s)).toBeTruthy();
    s.sflags.foretold = 'purse'; s.flags.foretoldWas = s.player.money = 10_000;
    vatesMonthly(s); expect(foretoldLine(s)).toBeTruthy();
    s.player.money = 1_000; vatesMonthly(s);
    expect(foretoldLine(s)).toBeUndefined(); expect(s.flags.foretoldTrue).toBe(1);
    foretell(s, 'a seer'); s.year += 6; s.sflags.foretold = 'sick'; vatesMonthly(s);
    expect(foretoldLine(s)).toBeUndefined();
  });
});

describe('the laws on religion', () => {
  it('stand as history made them, and a Princeps makes and takes them back', () => {
    const s = at(game('constantine'), 330); setStatus(s, 3); legesMonthly(s);
    expect(lawsInForce(s).map((l) => l.id)).toEqual(expect.arrayContaining(['sunday', 'court', 'exempt']));
    expect(lawGrowth(s)).toBeGreaterThan(1);
    s.princepsId = s.playerId;
    const a = act('lex_sacra'); expect(a.visible!(s)).toBe(true);
    const o = a.arg!.options(s).find((x) => x.value === '-sunday')!; expect(o).toBeTruthy();
    a.run(s, '-sunday'); expect(lawsInForce(s).some((l) => l.id === 'sunday')).toBe(false);
    expect(a.blocked!(s)).toBeTruthy();
    s.year += 2; legesMonthly(s);
    expect(lawsInForce(s).some((l) => l.id === 'sunday'), 'history does not make a law again that the player took back').toBe(false);
  });
  it('every law can be signed and taken back by a Princeps, and says so plainly', () => {
    const faults: string[] = [], a = act('lex_sacra');
    for (const l of LEGES) {
      const s = at(game('constantine', { faith: l.side === 'gods' ? 'pagan' : 'christian' }), Math.max(330, l.from)); setStatus(s, l.need[1] as 0); s.princepsId = s.playerId; s.pending = [];
      const o = a.arg!.options(s).find((x) => x.value === l.id); if (!o || o.disabled) { faults.push(`${l.id}: ${o?.disabled ?? 'not offered'}`); continue; }
      const out = a.run(s, l.id); if (!lawsInForce(s).some((x) => x.id === l.id)) faults.push(`${l.id}: signed and not in force`);
      s.year += 2; const back = a.run(s, `-${l.id}`); if (lawsInForce(s).some((x) => x.id === l.id)) faults.push(`${l.id}: taken back and still in force`);
      for (const t of [o.detail ?? '', out, back]) if (BAD.test(t)) faults.push(`${l.id}: ${t}`);
    }
    expect(faults).toEqual([]);
  });
  it('are sane in number', () => { const s = at(game('constantine'), 380); setStatus(s, 4); legesMonthly(s); expect(Math.abs(lawPeace(s))).toBeLessThanOrEqual(6); for (const l of LEGES) { const p = askOdds(s, l); expect(p).toBeGreaterThanOrEqual(0); expect(p).toBeLessThanOrEqual(1); } });
});

describe('converting his own', () => {
  it('a man speaks to his kin, and the page says who believes', () => {
    const s = game('constantine', { faith: 'christian' });
    const kin = Object.values(s.people).find((p) => p.alive && p.familyId === s.playerFamilyId && p.id !== s.playerId)!;
    kin.creed = 'hearer';
    expect(creedLine(s, kin)).toBeTruthy(); expect(nearFaith(s).some((x) => x.p.id === kin.id)).toBe(true);
    for (const f of [speakOdds, recallOdds]) { const p = f(s, kin); expect(p).toBeGreaterThan(0); expect(p).toBeLessThan(1); }
    delete kin.creed; expect(actionShown(s, act('speak_faith'))).toBe(true);
  });
  it('a bishop sends men out, and a church that takes root raises the share there', () => {
    const s = at(game('constantine', { faith: 'christian' }), 340), a = act('send_mission'); s.flags.churchRank = 4; s.player.money = 1e6;
    expect(actionShown(s, a)).toBe(true);
    const k = a.arg!.options(s)[0].value, was = regionalShare(s, k);
    for (let i = 0; i < 30 && !(rel(s).missions?.[k]); i++) { expect(a.run(s, k)).not.toMatch(BAD); expect(a.blocked!(s)).toBeTruthy(); s.year += 1; }
    expect(regionalShare(s, k)).toBeGreaterThan(was);
  });
  it('a man who lapses leaves the Church and its orders, and can no longer be denounced for it', () => {
    const s = game('decius'); enterChurch(s); s.flags.churchRank = 3;
    expect(isChristian(s)).toBe(true); expect(mayBeDenounced(s)).toBe(true);
    leaveChurch(s);
    expect(isChristian(s)).toBe(false); expect(s.flags.churchRank ?? 0).toBe(0); expect(s.flags.lapsed).toBeTruthy();
  });
  it('a persecutor cannot be a Christian of the gods\' cult', () => { const s = game('diocletian'); expect(christianStatus(s)).toBe(0); expect(rel(s).cults).not.toContain('christ'); });
});

describe('the great days of the faith', () => {
  for (const id of ['hg_xn_gardens', 'hg_xn_treasure', 'hg_xn_lateran', 'hg_xn_sicininus', 'hg_xn_mincio']) it(`${id} reads well to a pagan and to a Christian`, () => {
    const y = { hg_xn_gardens: 64, hg_xn_treasure: 258, hg_xn_lateran: 324, hg_xn_sicininus: 366, hg_xn_mincio: 452 }[id]!;
    for (const xn of [false, true]) for (let i = 0; i < 3; i++) {
      const s = at(game(ERA(y)), y); player(s).senator = true; if (xn) enterChurch(s); s.player.money = 50_000; s.pending = [{ eventId: id, ctx: {} }];
      const o = EVENTS[id].options[i], c = s.pending[0].ctx, said = `${EVENTS[id].text(s, c)} | ${optionLabel(s, o, c)} | ${o.hint?.(s, c) ?? ''}`;
      expect(said).not.toMatch(BAD);
      const was = rel(s).favour ?? 0; const out = resolveEvent(s, i) ?? '';
      expect(out).not.toMatch(BAD);
      const m = /the Christians' regard ([+−]\d+)/.exec(said);
      if (m) expect((rel(s).favour ?? 0) - was).toBe(Number(m[1].replace('−', '-')));
    }
  });
});

describe('the chance on every action', () => {
  it('is a chance, or nothing until somebody is chosen', () => {
    for (const [y, st] of [[-60, 0], [64, 3], [250, 3], [330, 4], [330, 0], [390, 4]] as const) {
      const s = at(game(ERA(y)), y);
      if (y > 30) setStatus(s, st);
      for (const a of ACTIONS) { if (!actionShown(s, a)) continue; const o = a.odds?.(s); if (o !== undefined) { expect(o, `${a.id} in ${y}`).toBeGreaterThanOrEqual(0); expect(o, `${a.id} in ${y}`).toBeLessThanOrEqual(1); } }
    }
  });
});
