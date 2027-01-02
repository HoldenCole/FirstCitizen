import { it, expect } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { allStances, ARCS, arcsMonthly } from '../src/engine/arcs';
import { headingOnly } from '../src/engine/hingeDays';
import type { GameState } from '../src/engine/types';

/** A scene of an arc that runs by the calendar; the hinge days round it (hg_, R538b) have their own tests (r538b.test.ts). */
const ofArc = (id?: string): boolean => { const a = EVENTS[id ?? '']?.arc; return !!a && !headingOnly(a.id); };

/** Answer the event in front: the given option, or the first one open if that is blocked (a man with no money cannot pay a physician). */
function answer(s: GameState, i: number): string {
  const pe = s.pending[0];
  const ev = pe && EVENTS[pe.eventId];
  if (ev && ev.options[i]?.blocked?.(s, pe.ctx)) { const j = ev.options.findIndex((o) => !o.blocked?.(s, pe.ctx)); if (j >= 0) i = j; }
  return resolveEvent(s, i);
}


const GR = ['gr_bill', 'gr_veto', 'gr_treasure', 'gr_again', 'gr_capitol', 'gr_trials', 'gr_hissed'];

/** Play a gracchi game from late 134 to the end of 132, keeping the player an adult in Rome; choose `pick` in arc scenes. */
function playThrough(seed: number, pick: number, keep: (s: GameState) => void) {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' });
  const seen: string[] = [];
  for (let m = 0; m < 12 * 9 && s.year <= -132 && !s.gameOver; m++) {
    keep(s);
    for (let k = 0; k < 30 && s.pending.length; k++) {
      const id = s.pending[0].eventId;
      if (GR.includes(id)) seen.push(id);
      answer(s, GR.includes(id) ? pick : 0);
    }
    endMonth(s);
  }
  return { s, seen };
}
const inRome = (s: GameState) => { const pc = s.people[s.playerId]; pc.birthYear = s.year - 30; pc.exiled = false; s.player.inRome = true; delete s.player.staffPost; delete s.player.soldier; delete s.player.command; };

it('the Gracchan crisis comes to a man in Rome as six scenes, and Tiberius dies once, on the Capitol', () => {
  // option 0 everywhere is the reformers' side; option 1 the Senate's (no death roll)
  const { s, seen } = playThrough(3, 1, inRome);
  expect(seen).toEqual(['gr_bill', 'gr_veto', 'gr_treasure', 'gr_again', 'gr_capitol', 'gr_hissed']);
  const tib = Object.values(s.people).find((p) => p.hist === 'tiberius')!;
  expect(tib.alive).toBe(false);
  expect(tib.deathYear).toBe(-133);
  expect(s.log.filter((l) => l.text.includes('Tiberius Sempronius Gracchus') && l.text.includes('died')).length).toBeLessThanOrEqual(1);
  expect(s.arcs!.gracchi.tally).toBeLessThan(0);
  expect(allStances(s).length).toBeGreaterThanOrEqual(5);
  expect(allStances(s).some((x) => x.startsWith('Followed'))).toBe(true);
});

it('a friend of Gracchus faces Popillius\' court in 132', () => {
  for (const seed of [4, 5, 6]) {
    let me = '';
    const { s, seen } = playThrough(seed, 0, (st) => { me ||= st.playerId; inRome(st); st.people[st.playerId].health = 100; });
    if (s.playerId !== me) continue; // clubbed to death beside him: his heir is not asked
    if (seen.includes('gr_capitol') && s.arcs!.gracchi.tally > 0) expect(seen).toContain('gr_trials');
  }
});

it('a man away from Rome hears of it in the log, and is remembered as away', () => {
  const { s, seen } = playThrough(3, 0, (st) => { inRome(st); st.player.staffPost = { governorId: st.playerId, province: 'hispania_citerior', role: 'legate', untilYear: -120 }; st.player.inRome = false; });
  expect(seen).toEqual([]);
  expect(s.log.some((l) => l.text.includes('bench'))).toBe(true);
  expect(allStances(s).some((x) => x.includes('Away in the provinces'))).toBe(true);
});

it('an arc never starts late: a game loaded after its first date does not replay it', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 2, scenario: 'gracchi' });
  s.year = -133; s.month = 4; delete s.arcs;
  for (let m = 0; m < 12; m++) { arcsMonthly(s); s.month = (s.month + 1) % 12; }
  expect((s.arcs as GameState['arcs'])?.gracchi).toBeUndefined();
});

it('every arc event exists and is tagged', () => {
  for (const a of Object.values(ARCS)) for (const st of a.stages) if (typeof st.eventId === 'string') expect(EVENTS[st.eventId]?.arc).toBeTruthy();
});

it('in 123 Gaius Gracchus remembers which side you took', () => {
  for (const tally of [3, -3]) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 7, scenario: 'gracchi' });
    s.arcs = { gracchi: { stage: 6, tally, stances: tally < 0 ? ['Followed Nasica up the Capitol against Tiberius Gracchus, 133 BC'] : [], done: true } }; // what he did that day is what is remembered (r540a)
    s.year = -123; s.month = 0; s.pending = [];
    s.people[s.playerId].birthYear = -155;
    arcsMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toContain('gr_gaius');
    const text = EVENTS.gr_gaius.text(s, {});
    expect(text.includes(tally > 0 ? 'stood by his brother' : 'behind Nasica')).toBe(true);
  }
});

/** Play a scenario to a given year, keeping the player an adult senator in Rome; take option `pick` in arc scenes. */
function playArc(scenario: string, seed: number, until: number, pick: number | Record<string, number>) {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario });
  const seen: string[] = [];
  for (let m = 0; m < 12 * 30 && s.year <= until && !s.gameOver; m++) {
    const pc = s.people[s.playerId];
    pc.birthYear = s.year - 40; pc.exiled = false; pc.senator = true; pc.health = 100;
    s.player.inRome = true; delete s.player.staffPost; delete s.player.soldier; delete s.player.command; delete s.flags.exileUntil;
    s.player.money = Math.max(s.player.money, 50_000);
    for (let k = 0; k < 30 && s.pending.length; k++) {
      const ev = EVENTS[s.pending[0].eventId];
      if (ofArc(ev?.id)) seen.push(s.pending[0].eventId);
      const want = typeof pick === 'number' ? pick : (pick[s.pending[0].eventId] ?? 0);
      answer(s, ev?.arc ? Math.min(want, ev.options.length - 1) : 0);
    }
    endMonth(s);
  }
  return { s, seen };
}

it('Gaius Gracchus: six scenes from 123 to 120, he dies on the Aventine in 121, and the tax share pays or is lost', () => {
  for (const pick of [0, 1, 2, 3]) {
    const { s, seen } = playArc('gracchi', 4, -120, { gg_grain: 2, gg_aventine: pick === 0 ? 3 : pick }); // (the man of seed 3 dies of a sudden illness in 123)
    if (!s.arcs?.gracchi_echo) continue; // he died before his time in this game
    const gg = Object.values(s.people).find((p) => p.hist === 'gaius_g')!;
    expect(gg.alive).toBe(false);
    expect(gg.deathYear).toBe(-121);
    expect(seen).toContain('gr_gaius');
    expect(seen).toContain('gg_grain');
    expect(s.flags.asiaStake ?? 0).toBe(0); // the share was settled
    if (s.gameOver) continue; // killed on the Aventine
    expect(seen).toContain('gg_aventine');
    expect(s.laws.some((l) => l.id === 'lex_frumentaria')).toBe(true);
    if (pick === 1) expect(s.arcs.gracchi_echo.stances.some((x) => x.includes('Aventine'))).toBe(true);
  }
});

it('the Year of Four Emperors from the inside: six scenes, the emperors fall on their dates, and the Flavian side is rewarded', () => {
  for (const pick of [0, 1, 2]) {
    const { s, seen } = playArc('nero', 3, 70, { fe_galba: 1, fe_forum: pick === 0 ? 2 : 1, fe_bedriacum: 2, fe_table: pick === 2 ? 1 : 0, fe_capitol: 1, fe_reckoning: 0 });
    if (s.flags.fourEmperors === 2 || !s.arcs?.four_emperors) continue; // history left its course
    if (s.gameOver) continue;
    expect(seen.slice(0, 5)).toEqual(['fe_galba', 'fe_forum', 'fe_bedriacum', 'fe_table', 'fe_capitol']);
    const vit = Object.values(s.people).find((p) => p.hist === 'vitellius');
    if (vit) expect(vit.alive).toBe(false);
    expect(s.flags.othoLoan ?? 0).toBe(0); // the loan was settled
    expect(s.log.some((l) => /Otho remembers his creditors/.test(l.text))).toBe(true);
    // a young man who rode out to join Vespasian at Alexandria that winter (R490) is not in Rome for the reckoning
    const onRoad = (s.player.journeys ?? []).some((j) => j.what === 'comes' && j.y * 12 + j.m <= 70 * 12 + 1 && j.y >= 69);
    if (s.arcs.four_emperors.tally !== 0 && !onRoad) expect(seen).toContain('fe_reckoning');
  }
});

it('the conspiracy of Catiline: five scenes for a senator, Catiline dies at Pistoria, Clodius remembers in 58', () => {
  const { s, seen } = playArc('catiline', 4, -58, { cat_election: 1, cat_laeca: 2, cat_oration: 0, catiline_debate: 0 }); // the consul's side throughout
  expect(seen.slice(0, 4)).toEqual(['cat_election', 'cat_laeca', 'cat_oration', 'catiline_debate']);
  expect(seen).toContain('cat_pater');
  const cat = Object.values(s.people).find((p) => p.hist === 'catiline')!;
  expect(cat.alive).toBe(false);
  expect(cat.deathYear).toBe(-62);
  if (!s.gameOver && s.flags.catilineVote === 1 && Object.values(s.people).some((p) => p.hist === 'clodius' && p.alive)) expect(seen).toContain('cat_clodius_enemy');
});

it('Sulla: the eastern command, the march, Marius\' terror and the lists', () => {
  for (const pick of [1, 0]) {
    const { s, seen } = playArc('social', 8, -82, pick);
    if (!s.arcs?.sulla) continue; // Sulla died young in this game
    if (s.gameOver || !s.people[s.playerId]) continue;
    expect(seen[0]).toBe('su_sulpicius');
    expect(seen).toContain('su_march');
    expect(seen.some((x) => x.startsWith('su_terror'))).toBe(true);
    if (pick === 1) expect(seen).toContain('su_auction');
  }
});

it('the Ides of March: Caesar dies on the Ides, whatever you do', () => {
  for (const seed of [2, 5]) {
    const { s, seen } = playArc('catiline', seed, -43, 0);
    if (!s.arcs?.ides) continue; // the Republic fell some other way, or Caesar died before his time
    const c = Object.values(s.people).find((p) => p.hist === 'caesar')!;
    expect(c.alive).toBe(false);
    expect(c.deathYear).toBe(-44);
    // he was there, or a trial's exile or a journey that month took him away and the news came to him (the dice of a
    // seed can send a man into exile in February 44 BC)
    const away = s.log.some((l) => l.year === -44 && /News from Rome: on the Ides of March/.test(l.text));
    expect(seen.includes('id_ides') || away).toBe(true);
  }
});

it('a stage waits until the last scene is answered, so it can depend on the answer', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 2, scenario: 'catiline' });
  s.year = -44; s.month = 2;
  s.arcs = { ides: { stage: 2, tally: 2, stances: [], waiting: 'id_ides' } };
  s.pending = [{ eventId: 'id_ides', ctx: {} }];
  arcsMonthly(s);
  expect(s.pending.map((p) => p.eventId)).toEqual(['id_ides']);
  s.pending = [];
  s.arcs.ides.tally = -1;
  arcsMonthly(s);
  expect(s.pending.map((p) => p.eventId)).toContain('id_flight');
});

/** Play the Hannibal start through 215, a man of thirty in Rome; `ride` is the choice in the election of 216. */
function playHannibal(seed: number, ride: number) {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'hannibal' });
  const seen: string[] = [];
  for (let m = 0; m < 12 * 5 && s.year <= -215 && !s.gameOver; m++) {
    const pc = s.people[s.playerId];
    pc.birthYear = s.year - 30; pc.health = 100;
    if (!s.flags.cannaeCaptive) { pc.exiled = false; s.player.inRome = true; delete s.flags.exileUntil; }
    delete s.player.staffPost; delete s.player.soldier; delete s.player.command;
    for (let k = 0; k < 30 && s.pending.length; k++) {
      const id = s.pending[0].eventId;
      if (ofArc(id)) seen.push(id);
      answer(s, EVENTS[id]?.arc ? (id === 'han_election' ? ride : 0) : 0);
    }
    endMonth(s);
  }
  return { s, seen };
}

it('Hannibal in Italy: the scenes follow the war as it went, and Paullus dies at Cannae only if Cannae is lost', () => {
  for (const seed of [1, 2, 3, 8]) {
    const { s, seen } = playHannibal(seed, 0);
    expect(seen[0]).toBe('han_trasimene');
    expect(seen).toContain('han_election');
    expect(seen.includes('han_minucius')).toBe(s.sflags.hwc_hannibal_trasimene === 'lost');
    const paullus = Object.values(s.people).find((p) => p.hist === 'paullus')!;
    if (s.sflags.hwc_hannibal_cannae === 'lost') {
      expect(seen).toContain('han_mourning');
      expect(seen).toContain('han_varro');
      expect(paullus.alive).toBe(false);
    } else if (s.sflags.hwc_hannibal_cannae === 'won') {
      expect(seen).toContain('han_relief');
      expect(paullus.alive).toBe(true);
    }
  }
});

it('a man who rides with the legions in 216 is on the field at Cannae', () => {
  for (const seed of [1, 4, 5]) { // (in 2 and 3 he gets down beside Paullus the horseman, and is killed before the field's own scene)
    const { s, seen } = playHannibal(seed, 2);
    const at = s.sflags.hwc_hannibal_cannae;
    if (at) expect(seen).toContain(at === 'lost' ? 'han_field' : 'han_field_won');
    expect(s.flags.cannaeArmy).toBeUndefined();
  }
});
