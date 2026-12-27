// R838: the eleventh round of repairs: second halves wait for the first, the great battles stand in the annals, and a consul of history is no debt-buyer.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { FORS } from '../src/data/fortuna/index';
import { FASTI } from '../src/data/fasti';
import { HIST_WARS, greatDay } from '../src/data/histwars';
import { annalLine, digestYear } from '../src/engine/annals';
import { SEQUELS, fits, openNow } from '../src/engine/fortuna';
import * as fx from '../src/engine/effects';
import { lettersMonthly } from '../src/engine/letters';
import { lisOf } from '../src/engine/lisState';
import { createNewGame } from '../src/engine/newgame';
import type { GameState, LogEntry } from '../src/engine/types';
import { yearBehind } from '../src/ui/accounts';
import { BIRTHS } from '../src/data/partus';
import { EVENTS } from '../src/engine/events';
import { wifeAtHome } from '../src/engine/exsiliumState';
import { placeLine } from '../src/engine/place';
import { birthCtx } from '../src/engine/partus';
import { monthSaid } from '../src/ui/monthSaid';
import { beyondLine, warsSummary } from '../src/ui/mapTemper';
import { readChoice, readResult } from '../src/ui/facts';

const life = (seed: number, scenario: string, background = 'nobilis'): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background, seed, scenario } as never);

describe('R838', () => {
  it('a scene that speaks of an earlier one waits for it', () => {
    for (const id of SEQUELS) { expect(FORS[id], id).toBeTruthy(); expect(Object.values(FORS).some((f) => f.after?.includes(id)), id).toBe(true); }
    const s = life(3, 'catiline'); Object.assign(s, { fortuna: { man: s.playerId, from: 0, sets: ['do_wolf'], had: {} } }); s.stats.monthsPlayed = 20;
    const has = (): boolean => openNow(s).some(([f]) => f.id === 'fo_dw_cub');
    expect(fits(s, FORS.fo_dw_cub)).toBe(true); expect(has()).toBe(false);
    s.fortuna!.had.fo_dw_boy = '0+'; expect(has()).toBe(true);
  });
  it('a day of history stands first on the page of the new year, and in the annals, in the past tense', () => {
    const s = life(4, 'hannibal'), text = 'The Trebia: On the Trebia, the army of Ti. Sempronius Longus wades a freezing river at dawn, unfed, into Hannibal\'s trap. Two thirds of it never come back.';
    expect(greatDay(text)).toBe(true); expect(greatDay('Your house: a fire')).toBe(false);
    s.log.push({ year: -218, month: 11, kind: 'bad', text } as LogEntry); s.year = -217; s.month = 0;
    expect(yearBehind(s, [])[0]).toBe(text); expect(yearBehind(s, [text])).not.toContain(text);
    expect(digestYear(s, -218).join(' ')).toMatch(/the army of Ti\. Sempronius Longus waded a freezing river/);
    for (const w of HIST_WARS) for (const c of w.chapters) for (const n of [c.news].flat()) if (typeof n === 'string') expect(annalLine({ year: -200, month: 3, kind: 'bad', text: `${c.title}: ${n.replace('{gov}', 'C. Flaminius')}` } as LogEntry, 'Marcus')).not.toMatch(/not spoke|\b(?:wades|stalls|closes|ambushes|survives|swallow|carve)\b/);
  });
  it('the Republic page and the map speak of the war in the East as the World page does', () => {
    const s = life(6, 'catiline'); expect(s.world.wars).toHaveLength(0);
    expect(beyondLine(s)).toMatch(/^Beyond them Rome is at war with .*Pontus/); expect(warsSummary(s)).toContain(beyondLine(s));
  });
  it('a friend abroad writes only when he has something to say', () => {
    const s = life(3, 'catiline', 'miles'); s.player.stress = 0; s.sflags.letterKind = 'tip'; s.player.soldier ??= {} as never; s.people[s.playerId].birthYear = s.year - 30;
    for (let i = 0; i < 80; i++) { s.pending = []; s.stats.monthsPlayed += 50; lettersMonthly(s); expect(s.pending).toHaveLength(0); }
    s.player.stress = 40; let n = 0; for (let i = 0; i < 80 && !n; i++) { s.pending = []; s.stats.monthsPlayed += 50; lettersMonthly(s); n = s.pending.length; }
    expect(s.pending[0]?.ctx.kind).toBe('counsel');
  });
  it('nobody at home says the same thing twice about the same kind of news', () => {
    const s = life(4, 'gracchi', 'nobilis'); const heard: string[] = [];
    for (let i = 0; i < 12; i++) { const text = `Son ${i} finishes Letters.`; const w = monthSaid(s, [text]); if (w) heard.push(w.words); expect(monthSaid(s, [text])).toEqual(w); s.log.push({ year: s.year, month: i, text } as never); }
    expect(heard.length).toBeGreaterThan(0); expect(new Set(heard).size).toBe(heard.length);
  });
  it('a wife who kept the house at Rome is not brought to bed on the island', () => {
    const s = life(9, 'nero', 'nobilis'), pc = s.people[s.playerId];
    const w = Object.values(s.people).find((p) => p.gender === 'f' && p.alive && p.id !== pc.motherId && p.familyId !== s.playerFamilyId && !p.spouseId)!;
    w.birthYear = s.year - 24; pc.birthYear = s.year - 30; pc.spouseId = w.id; w.spouseId = pc.id; pc.exiled = true; s.player.inRome = false; s.flags.exileUntil = s.year + 4;
    expect(wifeAtHome(s, w)).toBe(false); s.sflags.exLeft = `${s.year}|||`; expect(wifeAtHome(s, w)).toBe(true);
    const kid = { ...w, id: 'kid', fatherId: pc.id, motherId: w.id, birthYear: s.year, gender: 'f' as const, childrenIds: [], spouseId: undefined }; s.people.kid = kid; w.childrenIds.push('kid');
    const at = (): string => BIRTHS[Number(birthCtx(s, kid).v)].at;
    expect(at()).toBe('away'); expect(EVENTS.birth.text(s, birthCtx(s, kid))).not.toMatch(/followed you|hired bed/); delete s.sflags.exLeft; expect(at()).toBe('exile');
    s.flags.exsExileAt = s.year * 12 + s.month; expect(placeLine(s)).toMatch(/until/);
  });
  it('nobody whom history makes consul soon buys up your debts', () => {
    for (let seed = 1; seed <= 40; seed++) for (const sc of ['catiline', 'gracchi']) {
      const s = life(seed, sc), foe = s.people[lisOf(s)?.foe ?? '']; if (!foe) continue;
      const name = [foe.praenomen, foe.nomen, foe.cognomen].filter(Boolean).join('|');
      for (let y = s.year - 3; y <= s.year + 12; y++) expect(FASTI[y]?.some((n) => n.replace(/^[^A-Za-z]+/, '') === name) ?? false, `${sc} ${seed} ${name}`).toBe(false);
    }
  });
  it('results and hints read as sentences', () => {
    expect(fx.join('He says "Mind the corner by the baker"', 'Stress −2')).toBe('He says "Mind the corner by the baker." Stress −2');
    const f = readChoice('35% your name goes down on the tablet (Dignitas −1, Stress +8); otherwise Clients +3, Learning +1', 'words')[0];
    expect('fork' in f && f.fork.otherName).toBe('It goes well');
    const r = readResult('They stay. Influence +3, regard of the house of Porcius +5'); expect(r.prose).toBe('They stay.'); expect(JSON.stringify(r.facts)).toMatch(/house of Porcius/);
  });
});
