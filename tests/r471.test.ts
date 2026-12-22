// R471: the Greek world on the map — Massilia, Syracuse, the Aetolians, the Achaeans and Rhodes (data/powersGraecia.ts),
// and their doors into a Roman life (engine/graecia.ts; Rhodes in engine/patresGentes.ts).
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import type { GameState, Person, Soldier } from '../src/engine/types';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { foreignOf } from '../src/engine/foreignState';
import { living } from '../src/engine/arcs';
import { player } from '../src/engine/util';
import { DIES, GRAECIA as G, graeciaMonthly } from '../src/engine/graecia';
import { PATRES } from '../src/engine/patresGentes';
import { exterus } from '../src/engine/exteri';
import { HOME_REGARD } from '../src/engine/hostage';
import { successions } from '../src/engine/foreign';
import { rulerMid } from '../src/engine/abroad';
import { hostNames, hostTown, plainHosts } from '../src/engine/hospites';
import { accessionRegard } from '../src/engine/regisMors';
import { KINGS, kingCanAsk } from '../src/engine/kings';
import { POWER_DEFS, civicPower, powerExists, rulerIn, sketchIn } from '../src/data/powers';
import { GREEK_POWERS } from '../src/data/powersGraecia';
import { FIRST_CONTACT } from '../src/data/firstContact';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { POWERS, REGIONS, capitalIn, ownerOf } from '../src/data/mapRegions';
import { PROVINCES } from '../src/data/world';

const GREEKS = ['massilia', 'syracuse', 'aetolians', 'achaeans', 'rhodes'];

/** A senator of 45 in his seat in Rome, in a game begun in 218 BC, in the given year and month. */
function senator(year: number, month = 0, seed = 3): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'hannibal' } as never);
  s.year = year; s.month = month; s.pending = []; s.world.wars = []; s.log = [];
  const pc = player(s);
  pc.birthYear = year - 45; pc.senator = true; pc.exiled = false; pc.dignitas = 20;
  s.player.inRome = true; s.player.command = undefined; s.player.post = undefined; s.player.staffPost = undefined;
  s.player.money = 50_000; s.player.influence = 20;
  return s;
}
/** A famous man brought on for the test. */
function bring(s: GameState, key: string, nomen: string, born: number): Person {
  const fam = Object.values(s.families).find((f) => !f.isPlayer)!;
  const p = makePerson(s, { familyId: fam.id, gender: 'm', birthYear: born, nomen });
  p.hist = key;
  return p;
}
const lines = (s: GameState) => s.log.map((l) => l.text).join('\n');
const choose = (s: GameState, id: string, i: number) => {
  const ev = s.pending.find((p) => p.eventId === id)!;
  s.pending = s.pending.filter((p) => p !== ev);
  return EVENTS[id].options[i].effect(s, ev.ctx);
};
const ctxOf = (s: GameState, id: string) => s.pending.find((p) => p.eventId === id)!.ctx;
const regardOf = (s: GameState, id: string) => foreignOf(s, id).you ?? 0;
const NEW_EVENTS = ['gr_massilia_218', 'gr_hiero_216', 'gr_fides_191', 'gr_flaccus_125', 'gr_graeci_150', 'gr_achaios', 'gr_achaios_hunt', 'gr_achaios_talk', 'gr_achaios_vote', 'gr_achaios_plea', 'gr_massilia_siege', 'gr_massilia_exile'];

describe('R471: the five Greek powers as data', () => {
  it('stand in their dated years, with the rulers the sources name and empty years where they name none', () => {
    for (const id of GREEKS) {
      expect(POWER_DEFS[id], id).toBe(GREEK_POWERS[id]);
      expect(POWER_DEFS[id].id).toBe(id);
      expect(POWER_DEFS[id].from).toBe(-218);
    }
    const d = POWER_DEFS;
    expect([powerExists(d.syracuse, -212), powerExists(d.syracuse, -211)]).toEqual([true, false]);
    expect([powerExists(d.aetolians, -167), powerExists(d.aetolians, -166)]).toEqual([true, false]);
    expect([powerExists(d.achaeans, -146), powerExists(d.achaeans, -145)]).toEqual([true, false]);
    expect([powerExists(d.massilia, -49), powerExists(d.massilia, -48)]).toEqual([true, false]);
    // Rhodes loses its freedom to Claudius in AD 44 and has it back from AD 53 until Vespasian
    expect([44, 45, 52, 53, 73, 74].map((y) => powerExists(d.rhodes, y))).toEqual([true, false, false, true, true, false]);
    expect(rulerIn(d.syracuse, -216)?.name).toBe('Hiero II');
    expect(rulerIn(d.syracuse, -215)?.name).toBe('Hieronymus');
    expect(rulerIn(d.syracuse, -213)?.name).toBe('Epicydes');
    expect(rulerIn(d.achaeans, -207)?.name).toBe('Philopoemen');
    expect(rulerIn(d.achaeans, -160)).toBeUndefined(); // no general known: the council speaks
    expect(rulerIn(d.aetolians, -191)?.name).toBe('Phaeneas');
    expect(rulerIn(d.massilia, -100)).toBeUndefined();
    expect(rulerIn(d.rhodes, -167)).toBeUndefined();
    // each ruler's years run forward, inside the power's own
    for (const id of GREEKS) for (const r of d[id].rulers) {
      expect(r.from <= r.to, `${id} ${r.name}`).toBe(true);
      if (id !== 'syracuse') expect(r.from >= d[id].from && r.to <= (d[id].to ?? 9999), `${id} ${r.name}`).toBe(true);
    }
    // a city or league with no king is governed by its council; Hiero's Syracuse keeps a king's ways
    expect(GREEKS.filter((id) => civicPower(d[id]))).toEqual(['massilia', 'aetolians', 'achaeans', 'rhodes']);
  });

  it('a card tells only what has happened by its year', () => {
    const d = POWER_DEFS;
    expect(sketchIn(d.achaeans, -183)).not.toMatch(/poison|carried off to Italy|Corinth/);
    expect(sketchIn(d.achaeans, -182)).toMatch(/poison/);
    expect(sketchIn(d.syracuse, -216)).not.toMatch(/Hieronymus|under Marcellus/);
    expect(sketchIn(d.rhodes, -168)).not.toMatch(/Delos|lost Caria/);
    expect(sketchIn(d.massilia, -126)).not.toMatch(/Salluvii|Marius|Milo/);
    expect(sketchIn(d.aetolians, -212)).not.toMatch(/treaty with Rome/);
    for (const id of GREEKS) {
      const lore = d[id].lore ?? [];
      for (let i = 1; i < lore.length; i++) expect(lore[i].from >= lore[i - 1].from, `${id} lore order`).toBe(true);
      for (const l of lore) expect(l.from >= d[id].from && l.from <= (d[id].to ?? 9999), `${id} ${l.from}`).toBe(true);
      // the footing and strength lines start when the power does
      expect(d[id].footing[0][0]).toBe(d[id].from);
      expect(d[id].strength[0][0]).toBe(d[id].from);
      for (const p of d[id].borders) expect(PROVINCES[p], `${id} border ${p}`).toBeTruthy();
    }
  });

  it('Rome knew each before 218 BC, and their news is dated', () => {
    for (const id of GREEKS) {
      const c = FIRST_CONTACT[id];
      expect(c, id).toBeTruthy();
      expect(c.year < -218, id).toBe(true);
    }
    const news = (id: string) => FOREIGN_NEWS.find((n) => n.id === id);
    expect(news('hiero_dies')?.year).toBe(-215);
    expect(news('syracuse_falls')?.power).toBe('syracuse');
    expect(news('corinth_falls')?.year).toBe(-146);
    expect(news('massilia_falls')?.year).toBe(-49);
    expect(news('rhodes_claudius')?.year).toBe(44);
    // what the House hears as a day of its own is not news told twice
    for (const id of ['massilia_hannibal', 'massilia_salluvii', 'aetolian_fides', 'achaean_return']) expect(news(id), id).toBeUndefined();
  });

  it('the map colours each and paints its lands while it stands', () => {
    for (const id of GREEKS) expect(POWERS[id], id).toBeTruthy();
    const region = (id: string) => REGIONS.find((r) => r.id === id)!;
    expect(ownerOf(region('syracusae'), -216)).toBe('syracuse');
    expect(ownerOf(region('rhodus'), -100)).toBe('rhodes');
    expect(ownerOf(region('peraea'), -180)).toBe('rhodes');
    expect(ownerOf(region('peraea'), -160)).not.toBe('rhodes');
    expect(ownerOf(region('peloponnesus'), -195)).toBeUndefined();
    expect(ownerOf(region('peloponnesus'), -190)).toBe('achaeans');
    expect(ownerOf(region('massilia'), -100)).toBe('massilia');
    // Sicily is governed from Lilybaeum while Syracuse is a king's, and from Syracuse once Marcellus has taken it
    expect(capitalIn('sicilia', -218)?.[0]).toBe('Lilybaeum');
    expect(capitalIn('sicilia', -212)?.[0]).toBe('Lilybaeum');
    expect(capitalIn('sicilia', -211)?.[0]).toBe('Syracusae');
  });
});

describe('R471: the House hears the Greeks', () => {
  it('218 BC: Massilia\'s warning comes to a senator in his seat, and the hints say what the choices do', () => {
    const s = senator(-218, 5);
    graeciaMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toContain('gr_massilia_218');
    expect(EVENTS.gr_massilia_218.valid!(s, {})).toBe(true);
    const hint = EVENTS.gr_massilia_218.options[0].hint!(s, {});
    expect(hint).toBe(`Dignitas +${G.maScipioDig}; Massilia's regard for you +${G.maScipioRegard}`);
    expect(EVENTS.gr_massilia_218.options[2].hint!(s, {})).toContain(`Massilia's regard for you −${-G.maDoubtRegard}`);
    const dig = player(s).dignitas, r0 = regardOf(s, 'massilia');
    const out = choose(s, 'gr_massilia_218', 0);
    expect(player(s).dignitas).toBe(dig + G.maScipioDig);
    expect(regardOf(s, 'massilia')).toBe(r0 + G.maScipioRegard);
    expect(out).toContain(`Massilia's regard for you +${G.maScipioRegard}`);
    expect(s.flags.gr_massilia_218).toBe(-218);
    graeciaMonthly(s);
    expect(s.pending.some((p) => p.eventId === 'gr_massilia_218')).toBe(false); // once
  });

  it('a man outside the House hears the day in a line; a senator on a post by a letter', () => {
    const s = senator(-218, 5);
    player(s).senator = false;
    graeciaMonthly(s);
    expect(s.pending.length).toBe(0);
    expect(lines(s)).toMatch(/Only the Massiliots welcomed them as friends/);
    const p = senator(-216, 1);
    p.player.inRome = false;
    p.player.staffPost = { governorId: 'x', province: 'sicilia', role: 'legate', untilYear: -214 };
    graeciaMonthly(p);
    const letter = p.pending.find((e) => e.eventId === 'lc_letter');
    expect(letter?.ctx.d).toBe('gr_hiero_216');
  });

  it('216 BC: Hiero\'s gifts; 191 BC: the faith of the Romans; 125 BC: Flaccus sent to Massilia', () => {
    const h = senator(-216, 1);
    graeciaMonthly(h);
    expect(EVENTS.gr_hiero_216.text(h, {})).toMatch(/two hundred and twenty pounds/);
    const r0 = regardOf(h, 'syracuse');
    expect(choose(h, 'gr_hiero_216', 0)).toMatch(/temple of Jupiter/);
    expect(regardOf(h, 'syracuse')).toBe(r0 + G.hiVictoryRegard);

    const a = senator(-191, 7);
    graeciaMonthly(a);
    expect(a.pending.map((p) => p.eventId)).toContain('gr_fides_191');
    expect(EVENTS.gr_fides_191.options[1].hint!(a, {})).toBe(`Dignitas +${G.aeFaithDig}; standing with the Optimates −1; the Aetolians' regard for you +${G.aeFaithRegard}`);
    const ae = regardOf(a, 'aetolians');
    choose(a, 'gr_fides_191', 1);
    expect(regardOf(a, 'aetolians')).toBe(ae + G.aeFaithRegard);
    expect(EVENTS.gr_fides_191.options[2].hint!(a, {})).toBe('Nothing changes');

    const f = senator(-125, 2);
    graeciaMonthly(f);
    expect(f.pending.map((p) => p.eventId)).toContain('gr_flaccus_125');
    expect(EVENTS.gr_flaccus_125.options[1].hint!(f, {})).toBe(`Standing with the Populares +${G.flBillPop}; standing with the Optimates −${-G.flBillOpt}; Massilia's regard for you −${-G.flBillRegard}`);
  });

  it('a day whose people has fallen is not held, and none comes before its month', () => {
    const s = senator(-125, 1);
    graeciaMonthly(s);
    expect(s.pending.length).toBe(0); // February: not yet
    const g = senator(-125, 2);
    foreignOf(g, 'massilia').gone = true;
    graeciaMonthly(g);
    expect(g.pending.length).toBe(0);
    expect(lines(g)).not.toMatch(/Salluvii/);
    expect(DIES.map((d) => `${d.id} ${d.power}`)).toEqual(['gr_massilia_218 massilia', 'gr_hiero_216 syracuse', 'gr_fides_191 aetolians', 'gr_flaccus_125 massilia', 'gr_graeci_150 achaeans']);
  });

  it('167 BC: Rhodes is the House\'s day in patresGentes, now moving Rhodes\' regard and mood; a line if the day cannot be held', () => {
    const s = senator(-167, 4);
    const hint = EVENTS.pg_rhodes.options[0].hint!(s, {});
    expect(hint).toContain(`Rhodes' regard for you +${PATRES.rhCatoRegard}`);
    expect(hint).toContain(`Rhodes' attitude to Rome +${PATRES.rhCatoAtt}`);
    expect(EVENTS.pg_rhodes.options[1].hint!(s, {})).toContain(`Rhodes' regard for you −${-PATRES.rhWarRegard}`);
    expect(EVENTS.pg_rhodes.options[3].hint!(s, {})).toBe('Nothing changes');
    const r0 = regardOf(s, 'rhodes'), a0 = foreignOf(s, 'rhodes').attitude;
    EVENTS.pg_rhodes.options[1].effect(s, {});
    expect(regardOf(s, 'rhodes')).toBe(r0 + PATRES.rhWarRegard);
    expect(foreignOf(s, 'rhodes').attitude).toBe(a0 + PATRES.rhWarAtt);
    // Cato alive: the House's day tells it, not this module
    graeciaMonthly(s);
    expect(lines(s)).not.toMatch(/The House has punished Rhodes/);
    const q = senator(-167, 4);
    living(q, 'cato_e')!.alive = false;
    graeciaMonthly(q);
    expect(lines(q)).toMatch(/The House has punished Rhodes/);
  });
});

describe('R471: one of the thousand Achaeans', () => {
  /** A praetorian senator in Rome when the thousand are shared out: the offer comes within the window. */
  function offered(): GameState | undefined {
    for (let seed = 1; seed <= 20; seed++) {
      const s = senator(-167, 8, seed);
      player(s).offices.push({ office: 'praetor', year: -175 });
      for (let i = 0; i < 16 && !s.pending.length; i++) {
        graeciaMonthly(s);
        if (!s.pending.length) { s.month++; if (s.month > 11) { s.month = 0; s.year++; } }
      }
      if (s.pending.some((p) => p.eventId === 'gr_achaios')) return s;
    }
    return undefined;
  }

  it('comes only to a senator of praetorian rank in Rome, in 167–166 BC', () => {
    const low = senator(-167, 8);
    for (let i = 0; i < 16; i++) { graeciaMonthly(low); low.month++; if (low.month > 11) { low.month = 0; low.year++; } }
    expect(low.pending.some((p) => p.eventId === 'gr_achaios')).toBe(false);
    const late = senator(-165, 0);
    player(late).offices.push({ office: 'praetor', year: -175 });
    for (let i = 0; i < 12; i++) { graeciaMonthly(late); late.month++; }
    expect(late.pending.some((p) => p.eventId === 'gr_achaios')).toBe(false);
  });

  it('lives in your house, waits through the vote of 155 BC, goes home in 150 BC, and writes in 146 BC', () => {
    const s = offered()!;
    expect(s).toBeDefined();
    const c = ctxOf(s, 'gr_achaios');
    const name = String(c.n);
    expect(EVENTS.gr_achaios.text(s, c)).toContain(name);
    const hint = EVENTS.gr_achaios.options[0].hint!(s, c);
    expect(hint).toMatch(/^−1,500 denarii; his memory of your house \+1/);
    expect(hint).toContain(`the Achaeans' regard for you +${HOME_REGARD}`);
    const money = s.player.money;
    choose(s, 'gr_achaios', 0);
    expect(s.player.money).toBe(money - G.keep);
    expect(s.sflags.grAchaios).toBe(`${name}|${String(c.t)}`);
    expect(exterus(s, 'achaeans', name)?.at).toBe('house');
    expect(s.flags.grAchaiosBond).toBe(G.keepMem);

    // 155 BC: the House votes on the thousand again
    s.year = -155; s.month = 3; s.pending = []; s.flags.grAchaiosStage = 1;
    graeciaMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toContain('gr_achaios_vote');
    expect(EVENTS.gr_achaios_vote.text(s, ctxOf(s, 'gr_achaios_vote'))).toMatch(/Aulus Postumius/);
    choose(s, 'gr_achaios_vote', 0);
    expect(s.flags.grAchaiosBond).toBe(G.keepMem + G.voteFreeMem);

    // 150 BC: the old Greeks; he waits for the vote, then goes home
    s.year = -150; s.month = 2; s.pending = [];
    foreignOf(s, 'achaeans').friend = undefined as never; delete foreignOf(s, 'achaeans').friend;
    graeciaMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toContain('gr_graeci_150');
    expect(EVENTS.gr_graeci_150.text(s, {})).toContain(`${name} of`);
    expect(EVENTS.gr_graeci_150.options[0].hint!(s, {})).toContain(`his memory of your house +${G.ogHomeMem}`);
    graeciaMonthly(s);
    expect(s.sflags.grAchaios).toBeDefined(); // still waiting while the day is before you
    choose(s, 'gr_graeci_150', 0);
    const r0 = regardOf(s, 'achaeans');
    s.month = 3;
    graeciaMonthly(s);
    expect(s.sflags.grAchaios).toBeUndefined();
    expect(s.sflags.grAchaiosHome).toBe(`${name}|${String(c.t)}`);
    expect(regardOf(s, 'achaeans')).toBe(Math.min(100, r0 + HOME_REGARD));
    expect(foreignOf(s, 'achaeans').friend).toBe(name);
    const x = exterus(s, 'achaeans', name)!;
    expect(x.at).toBeUndefined();
    expect(x.notes.some((n) => /went home from your house Rome's friend/.test(n.t))).toBe(true);
    expect(lines(s)).toContain(`${name} goes home to`);

    // 146 BC: his letter before Corinth falls
    s.year = -146; s.month = 2; s.pending = [];
    graeciaMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toContain('gr_achaios_plea');
    const pc = ctxOf(s, 'gr_achaios_plea');
    expect(EVENTS.gr_achaios_plea.text(s, pc)).toMatch(/Critolaus/);
    expect(EVENTS.gr_achaios_plea.options[0].blocked!(s, pc)).toBeNull();
    s.player.inRome = false;
    expect(EVENTS.gr_achaios_plea.options[0].blocked!(s, pc)).toMatch(/seat/);
    s.player.inRome = true;
    choose(s, 'gr_achaios_plea', 0);
    expect(exterus(s, 'achaeans', name)!.notes.some((n) => /you spoke for his people/.test(n.t))).toBe(true);
    s.month = 9;
    graeciaMonthly(s);
    expect(lines(s)).toMatch(/A last letter comes from/);
    expect(s.sflags.grAchaiosHome).toBeUndefined();
  });

  it('a house that kept him coldly sends him home its enemy', () => {
    const s = senator(-150, 2);
    s.sflags.grAchaios = 'Lycon|Megalopolis'; s.flags.grAchaiosFrom = -166; s.flags.grAchaiosBond = -2;
    s.flags.gr_graeci_150 = -150;
    const r0 = regardOf(s, 'achaeans');
    graeciaMonthly(s);
    expect(s.sflags.grAchaios).toBeUndefined();
    expect(s.sflags.grAchaiosHome).toBeUndefined();
    expect(regardOf(s, 'achaeans')).toBe(Math.max(-100, r0 + G.homeBad));
    expect(lines(s)).toMatch(/does not look back at your door/);
  });

  it('the hunt with a son of the house, or his questions about Rome, a year after he came', () => {
    const s = senator(-165, 0);
    s.sflags.grAchaios = 'Lycon|Megalopolis'; s.flags.grAchaiosFrom = -167; s.flags.grAchaiosBond = 0;
    const c = { n: 'Lycon', t: 'Megalopolis' };
    expect(EVENTS.gr_achaios_talk.valid!(s, c)).toBe(true);
    const learning = player(s).stats.learning;
    expect(EVENTS.gr_achaios_talk.options[0].hint!(s, c)).toMatch(/^Learning \+1; his memory of your house \+1/);
    EVENTS.gr_achaios_talk.options[0].effect(s, c);
    expect(player(s).stats.learning).toBe(Math.min(25, learning + 1));
    expect(s.flags.grAchaiosBond).toBe(1);
    expect(EVENTS.gr_achaios_talk.valid!(s, { n: 'Archippus', t: 'Aegium' })).toBe(false); // not the man in your house
  });
});

describe('R471: the siege of Massilia, 49 BC', () => {
  // R536: the siege belongs to Caesar's civil war, so the war must be on
  const caesarMarches = (s: GameState) => { s.era = 'civil_war'; s.sflags.cwRebel = Object.values(s.people).find((p) => p.hist === 'caesar')!.id; };
  it('a soldier in the lines in Gaul is put to the siege works; an exile in the city carries stones', () => {
    const s = senator(-49, 3);
    bring(s, 'caesar', 'Iulius', -100);
    caesarMarches(s);
    s.player.soldier = { rank: 1, renown: 10, regard: 50, bond: 50, province: 'gallia_transalpina', campaigns: 2, wounds: 0, enlistedYear: -52, comrades: [], lastFight: 0 } as Soldier;
    graeciaMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toContain('gr_massilia_siege');
    expect(EVENTS.gr_massilia_siege.options[0].hint!(s, {})).toMatch(/^Martial check \d+%: renown \+4; else health −10$/);
    const r0 = s.player.soldier!.renown, h0 = player(s).health;
    const out = choose(s, 'gr_massilia_siege', 0);
    expect(s.player.soldier!.renown === r0 + G.towerRenown || player(s).health === Math.max(0, h0 + G.towerHurt)).toBe(true);
    expect(out).toMatch(/Renown \+4|Health/);

    const e = senator(-49, 4);
    bring(e, 'caesar', 'Iulius', -100);
    caesarMarches(e);
    player(e).exiled = true; e.sflags.exsAt = 'massilia'; e.player.inRome = false;
    graeciaMonthly(e);
    expect(e.pending.map((p) => p.eventId)).toContain('gr_massilia_exile');
    expect(EVENTS.gr_massilia_exile.options[0].hint!(e, {})).toBe(`Massilia's regard for you +${G.wallRegard}; a 25% chance of a wound: health −10`);

    const away = senator(-49, 4);
    bring(away, 'caesar', 'Iulius', -100);
    caesarMarches(away);
    graeciaMonthly(away);
    expect(away.pending.some((p) => /gr_massilia_(siege|exile)/.test(p.eventId))).toBe(false);
  });
});

describe('R471: the Greek cities in the systems that already were', () => {
  it('a league\'s general of the year leads it, and the house\'s regard does not go with the old one', () => {
    const s = senator(-207, 0);
    const f = foreignOf(s, 'achaeans');
    f.rulerSeen = 'Aratus'; f.you = 60;
    successions(s);
    expect(lines(s)).toMatch(/In the Achaean League, Philopoemen now leads as general\./);
    expect(f.you).toBe(60);
    expect(accessionRegard(s, POWER_DEFS.achaeans, 'Philopoemen', 'Aratus', 60, false)).toBeUndefined();
    // a council, not chiefs, where no one is named
    expect(rulerMid(s, 'rhodes')).toBe('the council of the Rhodians');
    expect(rulerMid(s, 'achaeans')).toBe('the general Philopoemen of the Achaean League');
  });

  it('King Hiero may seek a Roman patron while he reigns in Syracuse, and not after', () => {
    const hiero = KINGS.find((k) => k.name === 'Hiero')!;
    expect(hiero.power).toBe('syracuse');
    const s = senator(-216, 0);
    expect(kingCanAsk(s, hiero)).toBe(true);
    s.year = -214;
    expect(kingCanAsk(s, hiero)).toBe(false);
  });

  it('each city\'s guest-friends are its own men, the named ones only in their years', () => {
    const s = senator(-216, 0);
    const at = (y: number) => { s.year = y; return s; };
    expect(hostNames(at(-216), 'syracuse')).toEqual(['Thraso', 'Zoippus']);
    expect(hostNames(at(-213), 'syracuse')).toEqual(['Sosis', 'Apollonides']);
    expect(hostNames(at(-197), 'aetolians')).toEqual(['Alexander Isius', 'Archedamus']);
    expect(hostNames(at(-164), 'achaeans')).toEqual(['Eureas', 'Anaxidamus', 'Satyrus']);
    expect(hostNames(at(-190), 'rhodes')).toEqual(['Pausistratus', 'Eudamus', 'Pamphilidas']);
    // between the named men's years, and for a merchant at any time, the people's plain names
    expect(hostNames(at(-100), 'massilia')).toEqual(['Zenothemis', 'Hegestratus', 'Crinas', 'Charmis']);
    expect(hostNames(at(-120), 'rhodes')).toEqual(['Agesander', 'Polydorus', 'Athenodorus', 'Stratocles', 'Leonides']);
    expect(plainHosts(at(-190), 'rhodes')).not.toContain('Eudamus');
    for (const id of GREEKS) expect(hostNames(at(-217), id), id).not.toContain('Apollonius');
    // a man of the League writes from his own city
    expect(hostTown('achaeans', 'Apollonidas', -185)).toBe('Sicyon');
    expect(hostTown('achaeans', 'Eureas', -164)).toBe('Aegium');
  });

  it('every choice of the new scenes states its numbers, with true minus signs', () => {
    const s = senator(-150, 2);
    const son = makePerson(s, { familyId: player(s).familyId, gender: 'm', birthYear: -164, nomen: 'Vibius' });
    s.sflags.grAchaios = 'Lycon|Megalopolis'; s.flags.grAchaiosFrom = -166;
    const c = { n: 'Lycon', t: 'Megalopolis', son: son.id };
    for (const id of NEW_EVENTS) {
      const ev = EVENTS[id];
      expect(ev, id).toBeDefined();
      const text = ev.text(s, c) + ev.title(s, c);
      expect(text, id).not.toMatch(/undefined|NaN|null/);
      if (ev.options.length < 2) continue;
      for (const o of ev.options) {
        const h = o.hint!(s, c);
        expect(h, `${id}: ${o.label}`).toBeTruthy();
        if (h !== 'Nothing changes') expect(h, `${id}: ${o.label}`).toMatch(/\d/);
        expect(h, `${id}: ${o.label}`).not.toMatch(/-\d/);
      }
    }
  });
});
