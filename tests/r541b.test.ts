// Round 541b: time and sequence. Before 153 BC the consuls' year turns on the Ides of March and the vote is held in January
// (Livy, Periochae 47; 22.1; 23.24); a scene is headed with the month it happens in, and comes before the news of how it
// came out; and things of one age are not told of another.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { endMonth } from '../src/engine/game';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { ARCS } from '../src/engine/arcs';
import { DAYS } from '../src/engine/hingeDays';
import { fileLines, sceneDate } from '../src/engine/sceneDate';
import { declareMonths, declaring, entryMonth, magYear, pollMonth, pollYear, termEnd, termLeft, toPolls } from '../src/engine/romanYear';
import { eligibility } from '../src/engine/elections';
import { placedByCause } from '../src/engine/valetudoState';
import { dated } from '../src/data/datedThings';
import { DAYS_REPUBLIC } from '../src/data/dailyLife';
import { VET_OPENINGS } from '../src/engine/balneae';
import { lettersMonthly } from '../src/engine/letters';
import { tribusMonthly } from '../src/engine/tribules';
import { youthCaseMonthly } from '../src/engine/youthCase';
import { householdName } from '../src/engine/humiles';
import { isWard, wardMonthly } from '../src/engine/childState';
import { addYears } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const game = (scenario: string, seed = 5): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed, scenario });
/** One month, with every scene answered by its last open choice (or its first: the last may be to stand down). */
function month(s: GameState, first = false): void {
  for (let k = 0; k < 60 && s.pending.length && !s.gameOver; k++) {
    const pe = s.pending[0], ev = EVENTS[pe.eventId];
    const open = ev ? ev.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.blocked?.(s, pe.ctx) && !/you die/.test(o.hint?.(s, pe.ctx) ?? '')) : [];
    const n = s.pending.length;
    if (open.length) resolveEvent(s, open[first ? 0 : open.length - 1].i);
    if (s.pending.length === n && s.pending[0] === pe) s.pending.shift();
  }
  { const pc = s.people[s.playerId]; pc.health = 100; s.player.stress = 0; pc.exiled = false; delete s.player.trial; }
  endMonth(s);
}
const consuls = (s: GameState): string => (s.magistrates.consul ?? []).map((id) => s.people[id].nomen).sort().join(' ');

describe('the old calendar, before 153 BC', () => {
  it('knows its months', () => {
    expect([entryMonth(-218), entryMonth(-154), entryMonth(-153), entryMonth(-63), entryMonth(300)]).toEqual([2, 2, 0, 0, 0]);
    const at = (year: number, m: number) => ({ year, month: m }) as GameState;
    expect([toPolls(at(-217, 0)), toPolls(at(-217, 7)), toPolls(at(-63, 3))]).toEqual([0, 5, 3]);
    expect([pollYear(at(-216, 0)), pollYear(at(-217, 8)), pollYear(at(-63, 3))]).toEqual([-217, -217, -63]); // both name the consuls of 216
    expect([pollMonth(at(-217, 8)), pollMonth(at(-63, 3))]).toEqual([0, 6]);
    expect([magYear(at(-216, 1)), magYear(at(-216, 2)), magYear(at(-63, 0))]).toEqual([-217, -216, -63]);
    expect([termLeft(at(-216, 1)), termLeft(at(-217, 2)), termLeft(at(-63, 11))]).toEqual([1, 12, 1]);
    // 154 BC: its men entered in March, and left with December when the first year of January began
    expect(termLeft(at(-154, 2))).toBe(10);
    expect(declaring(at(-217, 8)) && !declaring(at(-217, 3))).toBe(true);
    expect(declareMonths(at(-217, 8))).toEqual([6, 11]);
    expect(termEnd(-217)).toBe('the Ides of March, 216 BC');
    expect(termEnd(-91)).toBe('the end of 91 BC');
  });
  it('seats the consuls of each year in March and elects them in January, and names the year rightly', () => {
    const s = game('hannibal');
    expect([s.year, s.month]).toEqual([-218, 2]);
    const seated: Record<number, string> = { [-218]: consuls(s) };
    for (let i = 0; i < 40 && !s.gameOver; i++) {
      const was = consuls(s), y = s.year, m = s.month;
      month(s);
      if (s.month === 2) seated[s.year] = consuls(s);
      else if (s.month === 0) expect(consuls(s).split(' ').filter((n) => was.includes(n)).length, `January ${s.year}`).toBeGreaterThan(0); // the old men are still in office
      if (m === 0 && s.month === 1) expect(s.electedNext.consul?.length, `elected in January ${y}`).toBe(2);
    }
    expect(seated[-216]).toBe('Aemilius Terentius');
    expect(seated[-215]).toContain('Sempronius');
    expect(s.log.some((l) => l.year === -216 && l.month === 2 && /The Ides of March, and new consuls\. The year is named: 216 BC, .*(Paullus|Varro)/.test(l.text))).toBe(true);
    expect(s.log.some((l) => /^A new year begins/.test(l.text))).toBe(false);
  });
  it('a man elected in January enters in March, and serves his year', () => {
    const s = game('hannibal', 8);
    while (!(s.year === -211 && s.month === 8)) month(s, true);
    s.pending = [];
    const pc = s.people[s.playerId];
    pc.birthYear = -240; s.player.inRome = true; pc.exiled = false; delete s.player.soldier; delete s.player.staffPost; delete s.player.command; pc.currentOffice = undefined;
    s.player.influence = 200; s.player.money = 500_000;
    const office = ['military_tribune', 'quaestor', 'tribune_plebs', 'aedile'].find((o) => eligibility(s, pc, o).ok)!;
    expect(office).toBeTruthy();
    s.player.candidacy = { office, year: pollYear(s), canvass: 500, bribes: 0, endorsements: [] } as never;
    const until = (y: number, m: number) => { for (let i = 0; i < 30 && (s.year !== y || s.month !== m); i++) { s.player.inRome = true; month(s, true); } expect([s.year, s.month]).toEqual([y, m]); };
    until(-210, 1);
    expect(s.player.lastElection).toMatchObject({ office, year: -210, month: 0 }); // his name was before the people in January
    if (!s.electedNext[office].includes(s.playerId)) s.electedNext[office][0] = s.playerId; // whoever won: his year is what is asked here
    expect(pc.currentOffice).toBeUndefined();
    s.player.inRome = true; month(s);
    expect([s.month, pc.currentOffice]).toEqual([2, office]);
    expect(pc.offices).toContainEqual(expect.objectContaining({ office, year: -210 }));
    until(-209, 1);
    expect(pc.currentOffice).toBe(office);
    month(s);
    expect(pc.currentOffice).not.toBe(office);
  });
  it('goes over to January in 153 BC without a gap or a second vote', () => {
    const s = game('hannibal');
    s.year = -154; s.month = 4;
    // (as the game stands in May 154: its consuls in office since March)
    s.flags.seatedYear = -154;
    // (the consuls of 218 are men whose deaths history dates, and would be past a hundred: two others sit in their chairs)
    for (const id of s.magistrates.consul) delete s.people[id].currentOffice;
    s.magistrates.consul = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.senator && !p.hist && !p.currentOffice && p.id !== s.playerId && !s.families[p.familyId].isPlayer && !s.sflags[`fastiMan_${p.id}`]).slice(0, 2).map((p) => p.id);
    for (const id of s.magistrates.consul) Object.assign(s.people[id], { birthYear: -198, health: 90, currentOffice: 'consul' });
    const was = consuls(s), old = [...s.magistrates.consul];
    for (let i = 0; i < 7; i++) { s.gameOver = undefined as never; month(s); if (s.month === 7) expect(s.electedNext.consul?.length).toBe(2); }
    expect([s.year, s.month]).toEqual([-154, 11]);
    const kept = () => consuls(s).split(' ').some((n) => was.split(' ').includes(n)); // (one may have died)
    expect(kept()).toBe(true);
    month(s);
    expect([s.year, s.month]).toEqual([-153, 0]);
    expect(s.magistrates.consul).not.toEqual(old);
    for (let i = 0; i < 3; i++) month(s);
    expect(s.log.filter((l) => l.year === -153 && /new consuls|A new year begins/.test(l.text))).toHaveLength(1);
  });
  it('seats new men every March and votes every January of a long war', () => {
    for (const seed of [5, 8, 13]) {
      const s = game('hannibal', seed);
      for (let i = 0; i < 12 * 14 && !s.gameOver; i++) month(s);
      const lines = (re: RegExp, m: number) => s.log.filter((l) => l.month === m && re.test(l.text)).map((l) => l.year);
      const turned = lines(/new consuls\. The year is named/, 2), voted = lines(/^The consuls elected|^L\. Postumius Albinus is dead/, 0); // the men for 215 were chosen in the autumn of 216, and one was dead by the new year (Livy 23.24)
      for (const l of [turned, voted]) { expect(l.length).toBeGreaterThan(3); for (let i = 1; i < l.length; i++) expect(l[i] - l[i - 1]).toBe(1); }
      expect(s.log.some((l) => /^The consuls elected/.test(l.text) && l.month !== 0 && !(l.year === -216 && /Postumius/.test(l.text)))).toBe(false);
    }
  });
  it('an old save, whose men came in with January, neither votes twice nor turns twice', () => {
    const s = game('hannibal');
    delete s.flags.seatedYear; s.year = -216; s.month = 0;
    for (const id of s.magistrates.consul) s.people[id].offices.push({ office: 'consul', year: -216 });
    const sat = [...s.magistrates.consul];
    month(s); expect(Object.values(s.electedNext).flat()).toEqual([]);
    month(s); expect(s.month).toBe(2); expect(s.magistrates.consul.some((id) => sat.includes(id))).toBe(true);
    while (!(s.year === -215 && s.month === 2)) month(s);
    expect(s.magistrates.consul.some((id) => sat.includes(id))).toBe(false);
  });
  it('leaves the later years as they were', () => {
    const s = game('gracchi');
    expect(s.month).toBe(0);
    for (let i = 0; i < 12; i++) { month(s); if (s.month === 7) expect(s.electedNext.consul?.length).toBeGreaterThan(0); }
    expect(s.log.some((l) => l.month === 0 && /^A new year begins/.test(l.text))).toBe(true);
    expect(s.flags.seatedYear).toBeUndefined();
  });
});

describe('a scene is headed with the month it happens in', () => {
  /** Months a text names as today's: at its head, or by a day of the month. */
  const named = (t: string): number[] => {
    const out: number[] = [];
    const re = new RegExp(`(?:^|\\n)(?:The [a-z-]+ of |It is the [a-z-]+ of |It was done in a night, the [a-z-]+ of )?(${MONTHS.join('|')})\\b(?=[,. ])`, 'g');
    for (let m = re.exec(t); m; m = re.exec(t)) out.push(MONTHS.indexOf(m[1]));
    return out;
  };
  const src = (id: string): string => String(EVENTS[id].text).replace(/^[^`']*[`']/, '').replace(/\\n/g, '\n');
  const say = (s: GameState, id: string): string => { try { return EVENTS[id].text(s, {}); } catch { return src(id); } };
  it('every scene of a hinge day names the month of its day', () => {
    const s = game('gracchi');
    let n = 0;
    for (const d of DAYS) {
      const ids = [...String(d.scenes).matchAll(/["'](hg_[a-z_]+)["']/g)].map((m) => m[1]);
      if (/^\(\) => \[\]$/.test(String(d.scenes))) { expect(d.after ?? d.news, d.id).toBeTruthy(); continue; } // a day told only in the log
      for (const id of ids) {
        const at = EVENTS[id].date ?? d.at;
        for (const m of named(say(s, id))) { n++; expect(MONTHS[m], `${id}: ${say(s, id).slice(0, 60)}`).toBe(MONTHS[at[1]]); }
      }
    }
    expect(n).toBeGreaterThan(20);
  });
  it('and so does every stage of an arc', () => {
    const s = game('gracchi');
    let n = 0;
    for (const a of Object.values(ARCS)) for (const st of a.stages) {
      if (st.month === undefined || st.year > 9_999) continue;
      const ids = typeof st.eventId === 'string' ? [st.eventId] : [...String(st.eventId).matchAll(/["']([a-z_]{5,})["']/g)].map((m) => m[1]);
      for (const id of ids) { if (!EVENTS[id]) continue; n++; for (const m of named(say(s, id))) expect(MONTHS[m], id).toBe(MONTHS[(EVENTS[id].date ?? [0, st.month])[1]]); }
    }
    expect(n).toBeGreaterThan(20);
  });
  it('a chain that is played keeps its months, and never runs backwards', () => {
    let dates = 0;
    for (const sc of ['hannibal', 'constantine', 'catiline']) {
      const s = game(sc);
      let last = -1e9;
      for (let i = 0; i < 100 && !s.gameOver; i++) {
        for (let k = 0; k < 40 && s.pending.length; k++) {
          const pe = s.pending[0], ev = EVENTS[pe.eventId];
          const [y, m] = sceneDate(s);
          if (ev.arc) {
            for (const t of named(ev.text(s, pe.ctx))) { dates++; expect(MONTHS[t], `${pe.eventId} ${y}`).toBe(MONTHS[m]); }
            expect(y * 12 + m, pe.eventId).toBeGreaterThanOrEqual(last - 1);
            last = y * 12 + m;
          }
          const o = ev.options.findIndex((x) => !x.blocked?.(s, pe.ctx) && !x.hidden?.(s, pe.ctx) && !/you die/.test(x.hint?.(s, pe.ctx) ?? ''));
          const n = s.pending.length; resolveEvent(s, Math.max(0, o)); if (s.pending.length === n && s.pending[0] === pe) s.pending.shift();
        }
        const pc = s.people[s.playerId]; pc.health = 100; pc.exiled = false; s.player.inRome = true; delete s.player.soldier;
        endMonth(s);
      }
    }
    expect(dates).toBeGreaterThan(2);
  });
  it('the Milvian Bridge: Maxentius has not gone out until he goes, and nobody is master of Rome before the day is over', () => {
    let told = false;
    for (const seed of [5, 8, 21]) {
      const s = game('constantine', seed), order: string[] = [];
      for (let i = 0; i < 100 && !s.gameOver && !(s.year === 312 && s.month === 11); i++) {
        for (let k = 0; k < 40 && s.pending.length; k++) {
          const pe = s.pending[0];
          if (s.year === 312) order.push(pe.eventId);
          if (pe.eventId === 'hg_pons_circus') {
            told = true;
            expect(sceneDate(s)).toEqual([312, 9]);
            expect(s.log.filter((l) => /master of Rome|Milvian Bridge, north of Rome|drowned in the Tiber/.test(l.text) && l.year === 312)).toEqual([]);
          }
          const ev = EVENTS[pe.eventId], o = ev.options.findIndex((x) => !x.blocked?.(s, pe.ctx) && !x.hidden?.(s, pe.ctx) && !/you die/.test(x.hint?.(s, pe.ctx) ?? ''));
          const n = s.pending.length; resolveEvent(s, Math.max(0, o)); if (s.pending.length === n && s.pending[0] === pe) s.pending.shift();
        }
        const pc = s.people[s.playerId]; pc.health = 100; pc.exiled = false; s.player.inRome = true; delete s.player.soldier; delete s.player.staffPost; delete s.player.command; delete s.player.post; for (const k of ['cmIter', 'cmWho']) delete s.sflags[k];
        endMonth(s);
      }
      if (!order.includes('hg_pons_circus')) continue;
      const after = (a: string, b: string) => { if (order.includes(a) && order.includes(b)) expect(order.indexOf(a), `${a} before ${b}`).toBeLessThan(order.indexOf(b)); };
      after('milvian_vision', 'hg_pons_corn'); after('hg_pons_corn', 'hg_pons_circus'); after('hg_pons_entry', 'npc_princeps');
      expect(s.log.some((l) => l.year === 312 && l.month === 9 && /Milvian Bridge, north of Rome/.test(l.text))).toBe(true); // and then it is told, under October
    }
    expect(told).toBe(true);
    for (const o of EVENTS.milvian_vision.options) expect(String(o.effect)).not.toMatch(/marches out/);
  });
  it('news kept back is filed under its own month', () => {
    const s = game('gracchi');
    s.log = [{ year: -133, month: 0, text: 'a', kind: 'info' }, { year: -133, month: 2, text: 'c', kind: 'info' }] as never;
    fileLines(s, [{ year: -133, month: 1, text: 'b', kind: 'war' }]);
    expect(s.log.map((l) => l.text)).toEqual(['a', 'b', 'c']);
  });
  it('Laeca\'s dinner is the night before the Senate met, in November', () => {
    const st = ARCS.catiline.stages.find((x) => x.eventId === 'cat_laeca')!;
    expect([st.year, st.month]).toEqual([-63, 10]);
    expect(EVENTS.cat_laeca.text(game('catiline'), {})).toContain('sixth of November');
  });
});

describe('dated slips', () => {
  const at = (sc: string, year: number) => { const s = game(sc); s.year = year; return s; };
  it('the war years: the tax, the order to burn, the market', () => {
    const day = (id: string) => DAYS_REPUBLIC.find((d) => d.id === id)!;
    expect(day('h_tax_tributum').text).not.toContain('double');
    expect([day('h_farm_burnt').from, day('h_farm_burnt').to, day('h_farm_burnt').months]).toEqual([-217, -215, [3, 4]]);
    expect(day('h_market_price').text).not.toContain('burnt');
  });
  it('schools: no grammaticus before 168 BC, no rhetor before the sixties of that century, no Rhodes before 120', () => {
    expect(dated('with the grammaticus, reading Homer and Ennius', -215)).toBe('with the Greek tutor, reading Homer and Livius Andronicus');
    expect(dated('with the rhetor, declaiming', -211)).not.toMatch(/rhetor/);
    expect(dated('with the rhetor, declaiming', -90)).toBe('with the rhetor, declaiming');
    const s = at('hannibal', -214); s.people[s.playerId].birthYear = -236; s.people[s.playerId].senator = false;
    expect(EVENTS.rhodes.weight!(s)).toBe(0);
    s.year = -80; s.people[s.playerId].birthYear = -102;
    expect(EVENTS.rhodes.weight!(s)).toBeGreaterThan(0);
  });
  it('one day of Saturnalia before the late Republic', () => {
    expect(dated('Dice are legal for a week.', -218)).toBe('Dice are legal for the day.');
    expect(dated('Dice are legal for a week.', 50)).toBe('Dice are legal for a week.');
  });
  it('the girl of 217 BC is no mime of the Floralia, and has no elegies', () => {
    const s = at('hannibal', -217), t = EVENTS.youth_love.text(s, { name: 'Philaenium' });
    expect(t).not.toMatch(/Floralia|mimes/);
    expect(EVENTS.youth_love.options[1].hint!(s, { name: 'Philaenium' })).not.toContain('elegies');
    expect(EVENTS.youth_love.text(at('nero', 60), { name: 'Eucharis' })).toContain('Floralia');
  });
  it('no Greek bronzes by letter before the taste for them', () => {
    const s = at('hannibal', -214); s.people[s.playerId].birthYear = -250;
    for (let i = 0; i < 1500; i++) { s.pending = []; s.flags[`letterN_${s.playerId}`] = 0; s.flags.letterAt = -999; lettersMonthly(s); if (s.pending[0]) expect(s.pending[0].ctx.kind).not.toBe('statues'); }
  });
  it('blocks have three floors in 216 BC and six under Caesar', () => {
    expect(EVENTS.insula_cracks.text(at('hannibal', -216), {})).toContain('to the third');
    expect(EVENTS.insula_cracks.text(at('catiline', -60), {})).toContain('to the sixth');
  });
  it('the old man at the marble wall belongs to Hadrian\'s years', () => {
    for (const y of [-61, 313]) for (const o of VET_OPENINGS) expect(o(at('gracchi', y), { served: 0 })).not.toMatch(/marble wall/);
    expect(VET_OPENINGS.some((o) => o(at('gracchi', 125), { served: 0 }).includes('marble wall'))).toBe(true);
    for (const o of VET_OPENINGS) expect(o(at('gracchi', -61), { served: 0 })).not.toContain('bounty');
  });
  it('no second Narcissus in the household after Claudius', () => {
    for (let g = 0; g < 10; g++) { const s = at('nero', 74); s.player.generation = g; expect(householdName(s)).not.toMatch(/Narcissus|Callistus/); }
  });
  it('late antiquity: no tribesman at the door, no Sardinians looking for a prosecutor, no pagans before the word, ships from Berenice', () => {
    const s = at('constantine', 316); s.people[s.playerId].birthYear = 295; s.people[s.playerId].senator = false; s.player.inRome = true;
    for (let i = 0; i < 2000; i++) { s.pending = []; s.stats.monthsPlayed++; tribusMonthly(s); youthCaseMonthly(s); expect(s.pending).toEqual([]); }
    expect(dated('from Myos Hormos to the pepper coast', 300)).toBe('from Berenice to the pepper coast');
    expect(dated('from Myos Hormos to the pepper coast', 10)).toContain('Myos Hormos');
  });
  it('a guardian who is banished hands the boy on', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed: 5, scenario: 'nero' });
    const g = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && !s.families[p.familyId]?.isPlayer)!;
    s.sflags.ward = s.playerId; s.sflags.guardian = g.id; g.exiled = true;
    s.people[s.playerId].birthYear = addYears(s.year, -10);
    if (!isWard(s)) return;
    const lines: string[] = []; wardMonthly(s, lines);
    expect(s.sflags.guardian).not.toBe(g.id);
    expect(lines.join(' ')).toContain('is banished');
  });
});

describe('seams', () => {
  it('one building stands, and a man cut down in the Forum does not die in his house', () => {
    const cut = 'cut down by the Praetorians at the temple of Vesta, trying to save Piso', home = 'in his house in Rome';
    expect(placedByCause(cut, home)).toBe(true);
    expect(EVENTS.mors_subita.text(game('nero'), { o: 0, deceased: 'Gaius Rufius', age: 40, cause: cut, where: '', heirName: 'x', heirRel: 'son' })).not.toMatch(/his house in Rome|dies ,/);
    expect(placedByCause('suddenly, in the night', home)).toBe(false);
    expect(placedByCause('of a long illness', home)).toBe(false);
  });
  it('a great war opens in the words of its age, and never speaks of the player\'s news', () => {
    const lines = new Set<string>();
    for (const [sc, y] of [['hannibal', -218], ['gracchi', -88], ['nero', 66], ['constantine', 312]] as const) {
      const t = EVENTS.hw_begins.text(at(sc, y), { hw: 'jewish' });
      expect(t).not.toMatch(/Whoever commands there|read the news/);
      lines.add(t.split('The war will be fought in')[1]);
    }
    expect(lines.size).toBe(4);
  });
  function at(sc: string, y: number): GameState { const s = game(sc); s.year = y; return s; }
});
