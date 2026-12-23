import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { idesFell } from './idesFell';
import { SCENARIOS } from '../src/data/scenarios';
import { VISIT, VISITS, visitorsMonthly } from '../src/engine/romeVisitors';
import { REGII, regiiMonthly } from '../src/engine/regii';
import { foreignOf } from '../src/engine/foreignState';
import { EVENTS } from '../src/engine/events';
import type { GameState } from '../src/engine/types';

const NEW = ['vis_eumenes', 'vis_demetrius', 'vis_phrygia', 'vis_saturninus', 'vis_syrians', 'vis_auletes', 'vis_cleopatra', 'vis_herod', 'vis_diegis', 'vis_dacians', 'vis_parthamasiris', 'vis_pipa', 'vis_zenobia', 'vis_hormizd', 'vis_tricennalia'];
/** The years of a first life: sixteen in the start year, sixty at its end. */
const life = (y: number) => [y, y + 44] as const;
const visitOf = (id: string) => VISITS.find((v) => v.id === id)!;

/** A rich senator of a start date, in Rome in a year, with that year's Caesar given his name. */
function senator(scenario: string, year: number, caesar?: string, seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario } as never);
  s.year = year; s.month = 0; s.pending = [];
  const pc = s.people[s.playerId];
  pc.senator = true; pc.exiled = false; pc.alive = true; pc.dignitas = 40;
  s.player.inRome = true; s.player.money = 100_000; s.player.command = undefined; s.player.staffPost = undefined;
  if (caesar && s.princepsId) s.people[s.princepsId].hist = caesar;
  // the world's news a visit follows has been told by its year (R465: Herod's day waits for the news of Jerusalem)
  for (const v of VISITS) if (v.news && v.year <= year) s.flags[`fn_${v.news}`] = v.year;
  return year > -44 && year < -27 ? idesFell(s) : s;
}
const runYear = (s: GameState) => { for (let m = 0; m < 12; m++) { s.month = m; visitorsMonthly(s); } };
const scenarioFor = (year: number) => [...SCENARIOS].filter((x) => x.year <= year).sort((a, b) => b.year - a.year)[0].id;

describe('Round 407: kings in Rome in every age', () => {
  it('every start date meets at least two visits inside a first life, and each comes to a man who is there', () => {
    for (const sc of SCENARIOS) {
      const [a, b] = life(sc.year);
      const mine = VISITS.filter((v) => v.year >= a && v.year <= b);
      expect(mine.length, `${sc.id}: ${mine.map((v) => v.id).join(', ')}`).toBeGreaterThanOrEqual(2);
      for (const v of mine) {
        const s = senator(sc.id, v.year, v.caesar);
        runYear(s);
        expect(s.pending.map((p) => p.eventId), `${sc.id} ${v.id}`).toContain(v.id);
      }
      // most of them at ages 20–55
      expect(mine.filter((v) => v.year >= sc.year + 4 && v.year <= sc.year + 39).length, sc.id).toBeGreaterThanOrEqual(sc.id === 'catiline' || sc.id === 'nero' || sc.id === 'trajan' ? 2 : 1);
    }
  });

  it('a man away from Rome hears it in a line; a man who is no senator misses the delegation; another Caesar means no visit', () => {
    const away = senator('nero', 89, 'domitian');
    away.player.inRome = false;
    runYear(away);
    expect(away.pending.length).toBe(0);
    expect(away.log.some((l) => l.text.includes('Diegis') && l.kind === 'world')).toBe(true);
    const plain = senator('constantine', 336, 'constantine');
    plain.people[plain.playerId].senator = false;
    runYear(plain);
    expect(plain.pending.length).toBe(0);
    expect(plain.log.some((l) => l.text.includes('thirtieth year'))).toBe(true);
    const other = senator('nero', 102, 'hadrian');
    runYear(other);
    expect(other.pending.length).toBe(0);
  });

  it('Parthamasiris comes to a man serving in the east as a scene in the camp, and to a senator in Rome as Caesar\'s letter', () => {
    const camp = senator('trajan', 114, 'trajan_f');
    camp.player.inRome = false;
    camp.player.command = { province: 'syria', legions: 2, loyalty: 60, untilYear: 116, extorted: 0 };
    runYear(camp);
    expect(camp.pending.map((p) => p.eventId)).toContain('vis_parthamasiris');
    const ev = EVENTS.vis_parthamasiris;
    expect(ev.text(camp, {})).toContain('In the camp at Elegeia');
    expect(ev.options[0].blocked!(camp, {})).toBeNull();
    expect(ev.options[2].blocked!(camp, {})).toBeTruthy();
    const house = senator('trajan', 114, 'trajan_f');
    expect(ev.text(house, {})).toContain('letter');
    expect(ev.options[0].blocked!(house, {})).toBeTruthy();
    expect(ev.options[2].blocked!(house, {})).toBeNull();
    // a man in Spain, neither in the east nor in the House, hears a line
    const far = senator('trajan', 114, 'trajan_f');
    far.player.inRome = false;
    far.player.command = { province: 'hispania_citerior', legions: 1, loyalty: 60, untilYear: 116, extorted: 0 };
    runYear(far);
    expect(far.pending.length).toBe(0);
    expect(far.log.some((l) => l.text.includes('Elegeia'))).toBe(true);
  });

  it('every new scene states its effects with numbers, and its choices do what the hints say', () => {
    for (const id of NEW) {
      const v = visitOf(id);
      const ev = EVENTS[id];
      expect(ev, id).toBeTruthy();
      ev.options.forEach((o, i) => {
        const s = senator(scenarioFor(v.year), v.year, v.caesar);
        if (id === 'vis_parthamasiris' && i < 2) { s.player.inRome = false; s.player.command = { province: 'syria', legions: 2, loyalty: 60, untilYear: 116, extorted: 0 }; }
        expect(o.blocked?.(s, {}) ?? null, `${id} #${i} blocked`).toBeNull();
        const hint = String(o.hint!(s, {}));
        const text = o.effect(s, {}) as string;
        expect(text.length, `${id} #${i}`).toBeGreaterThan(10);
        if (hint === 'Nothing changes' || hint.includes('%')) return;
        for (const n of hint.match(/[+−]\d+(?:,\d{3})*/g) ?? []) expect(text, `${id} #${i}: ${hint}`).toContain(n);
      });
    }
  });

  it('a guest-friend is made only where you have none, and a king\'s regard moves by the hint\'s number', () => {
    const s = senator('hannibal', -189);
    const f = foreignOf(s, 'pergamon');
    f.you = 0; delete f.friend;
    EVENTS.vis_eumenes.options[2].effect(s, {});
    expect(f.you).toBe(VISIT.eumHost);
    expect(f.friend).toBe('Philetaerus'); // his own name; the label is his record's first line (Round 511)
    expect(s.player.money).toBe(100_000 - VISIT.eumDinner);
    f.friend = 'Someone else';
    EVENTS.vis_eumenes.options[2].effect(s, {});
    expect(f.friend).toBe('Someone else');
    const t = senator('hannibal', -189);
    t.people[t.playerId].senator = false;
    expect(EVENTS.vis_eumenes.options[0].blocked!(t, {})).toBe('Only a senator has a seat there.');
  });

  it('the Piper\'s debt is settled, one way or the other, when he reigns again', () => {
    let paid = 0, lost = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = senator('social', -57, undefined, seed);
      EVENTS.vis_auletes.options[0].effect(s, {});
      expect(s.flags.visAuletesLoan).toBe(VISIT.audLoan);
      const m0 = s.player.money;
      s.year = -56; runYear(s);
      expect(s.flags.visAuletesLoan, 'not before he reigns').toBe(VISIT.audLoan);
      s.year = -55; runYear(s);
      expect(s.flags.visAuletesLoan).toBeUndefined();
      if (s.player.money === m0 + VISIT.audBack) paid++; else { expect(s.player.money).toBe(m0); lost++; }
    }
    expect(paid).toBeGreaterThan(10);
    expect(lost).toBeGreaterThan(3);
  });

  it('kings\' sons: a start that history allows has a window a praetorian senator can reach in his first life', () => {
    for (const id of ['hannibal', 'social', 'catiline', 'decius']) {
      const sc = SCENARIOS.find((x) => x.id === id)!;
      const ok = REGII.some((d) => d.from <= sc.year + 44 && d.to - 2 >= sc.year + 14);
      expect(ok, id).toBe(true);
    }
  });

  it('Antiochus, Antigonus and Tiridates come to a praetorian senator in their years, Antigonus with his own escape', () => {
    const cases: [string, string, number, string?][] = [['antiochus', 'hannibal', -185], ['antigonus', 'social', -60], ['tiridates', 'decius', 275, 'aurelian']];
    for (const [id, sc, year, caesar] of cases) {
      const s = senator(sc, year, caesar);
      s.people[s.playerId].offices.push({ office: 'praetor', year: year - 3 } as never);
      for (let i = 0; i < 3000 && !s.pending.length; i++) { s.stats.monthsPlayed++; regiiMonthly(s); }
      expect(s.pending[0]?.eventId, id).toBe('regius_arrives');
      expect(s.pending[0].ctx.id, id).toBe(id);
      const text = EVENTS.regius_arrives.text(s, s.pending[0].ctx);
      expect(text).not.toContain('a boy to your door');
      expect(text).not.toContain('a tutor');
    }
    const s = senator('social', -56);
    s.sflags.regius = 'antigonus'; s.flags.regiusFrom = -60; s.flags.regiusBond = 0; s.flags.regiusStage = 2;
    regiiMonthly(s);
    expect(s.pending[0]?.eventId).toBe('regius_plot');
    expect(EVENTS.regius_plot.text(s, s.pending[0].ctx)).toContain('Brundisium');
    expect(EVENTS.regius_plot.text(s, s.pending[0].ctx)).not.toContain('Polybius');
  });
});
