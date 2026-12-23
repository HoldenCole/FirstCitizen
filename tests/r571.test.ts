// Round 571: a reading of the Empire end to end. A reigning emperor meets no scene written for a subject; no rite of the old
// gods comes after the law of 24 February 391; and the throne taken by a plot is read to its end.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { endMonth } from '../src/engine/turn';
import { EVENTS, cleanPending, resolveEvent } from '../src/engine/events';
import { ACTIONS, actionBlocked } from '../src/engine/actions';
import { grantOffice, runCheat } from '../src/engine/cheats';
import { absMonth } from '../src/engine/courts';
import { hailable } from '../src/engine/coniuratio';
import { yourWords } from '../src/engine/histwars';
import { taxFarmers } from '../src/engine/factionNames';
import { practising } from '../src/engine/commerce';
import { rulerWords } from '../src/engine/rulerWords';
import { huntedHere } from '../src/engine/edictLand';
import { HOME_RITE_ACTIONS, HOME_RITE_SCENES, RITE_ACTIONS, RITE_SCENES, homeRitesBanned, riteBar, ritesBanned } from '../src/engine/riteLaw';
import { NOT_CAESAR } from '../src/data/ranks';
import type { GameState } from '../src/engine/types';
import { build } from './fixtures/eventStates';

type Start = Parameters<typeof createNewGame>[0];
const start = (scenario: string, seed: number, background = 'nobilis'): GameState =>
  createNewGame({ praenomen: 'Lucius', nomen: 'Fabricius', cognomen: 'Varro', background, scenario, seed } as Start);
const glob = (list: string) => {
  const ids = list.split(/\s+/).filter(Boolean), exact = new Set(ids.filter((x) => !x.endsWith('*'))), heads = ids.filter((x) => x.endsWith('*')).map((x) => x.slice(0, -1));
  return (id: string) => exact.has(id) || heads.some((h) => id.startsWith(h));
};
const text = (s: GameState): string => { const pe = s.pending[0]; const t = EVENTS[pe.eventId].text; return typeof t === 'function' ? t(s, pe.ctx) : t; };
/** Live on, a month at a time, and answer whatever comes with the first, second, third... open answer. */
function live(s: GameState, months: number, seen: (s: GameState, id: string) => void): void {
  for (let m = 0; m < months && !s.gameOver; m++) {
    cleanPending(s);
    for (let g = 0; s.pending.length && g < 30 && !s.gameOver; g++) {
      const pe = s.pending[0], open = EVENTS[pe.eventId].options.map((o, i) => (o.blocked?.(s, pe.ctx) ? -1 : i)).filter((i) => i >= 0);
      seen(s, pe.eventId);
      resolveEvent(s, open[(m + g) % Math.max(1, open.length)] ?? 0);
      if (s.pending[0] === pe) s.pending.shift();
      cleanPending(s);
    }
    if (!s.gameOver) endMonth(s);
  }
}

describe('the sweep: what never comes', () => {
  const subject = glob(NOT_CAESAR);
  for (const [scenario, seed] of [['trajan', 3], ['decius', 5], ['constantine', 5]] as const) {
    it(`no scene for a subject reaches the emperor (${scenario})`, () => {
      const s = start(scenario, seed);
      grantOffice(s, 'consul'); runCheat(s, 'money_big'); runCheat(s, 'princeps');
      s.pending = [];
      expect(s.princepsId).toBe(s.playerId);
      const wrong: string[] = [];
      let reigned = 0;
      live(s, 180, (g, id) => { if (g.princepsId !== g.playerId) return; reigned++; if (subject(id)) wrong.push(`${g.year}.${g.month} ${id}`); });
      expect(reigned).toBeGreaterThan(20);
      // nor does the game make a second Suetonius Tranquillus or Domitius Ulpianus, to be given an army
      expect(Object.values(s.people).filter((p) => !p.hist && ['Suetonius Tranquillus', 'Domitius Ulpianus'].includes(`${p.nomen} ${p.cognomen}`))).toEqual([]);
      expect(wrong).toEqual([]);
    }, 60_000);
  }
  it('no rite of the old gods after the law of February 391, nor at home after November 392', () => {
    const s = build({ id: 'none', sc: 'constantine', y: 390, c: {}, d: { month: 6 }, me: {}, pl: [], fam: [] });
    s.pending = [];
    const wrong: string[] = [];
    let after = 0;
    live(s, 180, (g, id) => {
      if (!ritesBanned(g)) return;
      after++;
      if (RITE_SCENES.has(id) || (homeRitesBanned(g) && HOME_RITE_SCENES.has(id))) wrong.push(`${g.year}.${g.month} ${id}`);
    });
    expect(after).toBeGreaterThan(20);
    expect(wrong).toEqual([]);
  }, 60_000);
  it('every rite on the lists is a real scene or action, and is shut in its month and not before', () => {
    for (const id of [...RITE_SCENES, ...HOME_RITE_SCENES]) expect(EVENTS[id], id).toBeTruthy();
    for (const id of [...RITE_ACTIONS, ...HOME_RITE_ACTIONS]) expect(ACTIONS.some((a) => a.id === id), id).toBe(true);
    const s = start('constantine', 1);
    s.year = 391; s.month = 1;
    expect(riteBar(s, 'sacrifice')).toBeNull();
    s.month = 2;
    for (const id of RITE_ACTIONS) expect(actionBlocked(s, ACTIONS.find((a) => a.id === id)!), id).toBeTruthy();
    expect(riteBar(s, 'keep_parentalia')).toBeNull();
    s.year = 392; s.month = 10;
    expect(riteBar(s, 'keep_parentalia')).toBeTruthy();
  });
});

describe('the throne taken by a plot', () => {
  /** On the day of the games, with the blow at its best. */
  function day(scenario: string, seed: number, lead: boolean): GameState {
    const s = start(scenario, seed);
    if (scenario === 'trajan') { s.year = 100; s.month = 4; } // he came to Rome in the autumn of 99
    if (lead) grantOffice(s, 'consul');
    s.player.popularity = seed % 2 ? 100 : 0;
    Object.assign(s.flags, { coniStep: 3, coniEdge: 80, coniAt: absMonth(s) });
    s.sflags.coniOf = s.princepsId!;
    s.religion!.lastPrinceps = s.princepsId; // as any month of his reign leaves it
    s.pending = [{ eventId: 'coni_day', ctx: {} }];
    expect(hailable(s)).toBe(lead);
    return s;
  }
  function until(scenario: string, lead: boolean, want: (s: GameState, was: string) => boolean): { s: GameState; was: string; said: string; before: number } {
    for (let seed = 1; seed < 80; seed++) {
      const s = day(scenario, seed, lead), was = s.princepsId!, before = s.people[s.playerId].dignitas;
      const said = String(resolveEvent(s, 0) ?? '');
      if (!s.gameOver && want(s, was)) return { s, was, said, before };
    }
    throw new Error('no such end in eighty games');
  }
  it('hailed: one sum of dignitas, the true one, and five scenes in the palace', () => {
    const { s, said, before } = until('trajan', true, (g) => g.princepsId === g.playerId);
    expect(s.people[s.playerId].dignitas - before).toBe(250);
    expect(said).toContain('+250 Dignitas');
    expect(said.match(/Dignitas/g)).toHaveLength(1);
    expect(s.pending.map((e) => e.eventId)).toEqual(['palat_night', 'palat_guard', 'palat_widow', 'palat_senate', 'palat_family']);
    // the man thrown in the river is no god on his murderer's letter
    s.pending.splice(0, 2);
    resolveEvent(s, 3);
    s.pending = [];
    const at = s.log.length;
    endMonth(s);
    const news = s.log.slice(at).map((l) => l.text).join('\n');
    expect(news).not.toContain('a god, on your letter');
    expect(news).toContain('Nobody in the Senate moves that');
  });
  it('another man: found and lifted up if he is in Rome, sent for if he is not', () => {
    const near = until('trajan', true, (g, was) => g.princepsId !== g.playerId && g.princepsId !== was);
    expect(near.said).toMatch(/have him up on their shoulders/);
    // Germanicus was in the East from AD 17 until he died there in October 19
    const far = until('tiberius', false, (g, was) => g.princepsId !== was);
    expect(far.s.people[far.s.princepsId!].hist).toBe('germanicus');
    expect(far.said).not.toMatch(/sitting up in bed|shoulders/);
    expect(far.said).toMatch(/write and tell/);
  });
  it('the new man gives his thanks when both are in Rome, and not before', () => {
    const { s } = until('trajan', false, (g, was) => g.princepsId !== was);
    s.pending = []; s.player.inRome = false;
    endMonth(s); endMonth(s);
    expect(s.pending.some((e) => e.eventId === 'coni_thanks')).toBe(false);
    expect(s.flags.coniThanks).toBeDefined();
    s.player.inRome = true; s.pending = [];
    for (let i = 0; i < 3 && !s.pending.some((e) => e.eventId === 'coni_thanks'); i++) { s.pending = []; endMonth(s); }
    expect(s.pending.some((e) => e.eventId === 'coni_thanks')).toBe(true);
  });
  it('a Decius stabbed at Rome in 250 is not looked for in the marsh in 251', () => {
    const { s } = until('decius', false, (g, was) => g.princepsId !== was);
    const seen: string[] = [];
    s.pending = [];
    live(s, 21, (_g, id) => seen.push(id));
    expect(seen.filter((id) => ['hg_dec_fallen', 'hg_dec_news', 'hg_dec_terms'].includes(id))).toEqual([]);
    expect(s.log.map((l) => l.text).join('\n')).not.toContain('before his father\'s eyes');
  });
  it('the man who kills Tiberius is Caesar after him', () => {
    const { s } = until('tiberius', true, (g) => g.princepsId === g.playerId);
    expect(rulerWords(s, 'Nobody says "Caesar", all through it.')).toContain('"Caesar"');
  });
});

describe('what the reading found', () => {
  it('the news from Persia names the man who follows Julian, and comes when he dies', () => {
    const s = build({ id: 'julian_dead', sc: 'constantine', y: 363, c: {}, d: { month: 6 }, me: {}, pl: [], fam: [] });
    expect(text(s)).toContain('Jovian');
  });
  it('your own wars are told to you as yours', () => {
    expect(yourWords('The Princeps, an old soldier, is going east himself.', false)).toBe('You are sending the legions east.');
    expect(yourWords('The Princeps tears up his own clothes for bandages.', false)).toMatch(/^The general tears up his own cloak/);
  });
  it('farmers of the tax, of the customs, and then Caesar\'s own collectors', () => {
    const at = (year: number) => taxFarmers({ era: 'principate', year, sflags: {} });
    expect([at(-100), at(98), at(303)]).toEqual(['tax-farmers', 'customs-farmers', 'tax-collectors']);
  });
  it('no triumphal ornaments after Hadrian: a statue', () => {
    const s = build({ id: 'triumph_ornaments', sc: 'trajan', y: 170, c: {}, d: {}, me: {}, pl: [], fam: [] });
    const t = EVENTS.triumph_ornaments.title as (g: GameState) => string;
    expect(t(s)).toBe('A Statue for Your War');
    s.year = 101;
    expect(t(s)).toBe('The Triumphal Ornaments');
  });
  it('Caesar keeps no shop of his own calling', () => {
    const s = start('trajan', 2);
    runCheat(s, 'princeps');
    expect(practising(s)).not.toBe('self');
  });
  it('the hunt for Christians ends in Rome with Diocletian\'s reign, whatever goes on in the East', () => {
    const s = start('diocletian', 2);
    s.year = 302;
    expect(huntedHere(s)).toBe(true);
    s.year = 308;
    expect(huntedHere(s)).toBe(false);
  });
  it('an election lost to nobody in particular still says what happened', () => {
    const s = build({ id: 'election_lost', sc: 'trajan', y: 98, c: { office: 'quaestor' }, d: {}, me: {}, pl: [], fam: [] });
    expect(String(resolveEvent(s, 0) ?? '')).toMatch(/[a-z]{4,}/);
  });
  it('a cousin made by the game never has the whole name of a living man of his house', () => {
    const s = start('trajan', 9), me = s.people[s.playerId], seen = new Set<string>();
    for (let i = 0; i < 9; i++) {
      const p = makePerson(s, { familyId: me.familyId, gender: 'm', birthYear: 70, nomen: me.nomen, cognomen: me.cognomen });
      const k = `${p.praenomen}|${p.nomen}|${p.cognomen}`;
      expect(seen.has(k) || k === `${me.praenomen}|${me.nomen}|${me.cognomen}`, k).toBe(false);
      seen.add(k);
    }
  });
});
