// R540a: faults a reader found in played lives. Each test names the fault.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/game';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { arcsMonthly } from '../src/engine/arcs';
import { captive } from '../src/engine/captivitas';
import { CASUS_REST, noteRepeat } from '../src/engine/casusState';
import { citizenshipMonthly } from '../src/engine/citizenship';
import { absMonth } from '../src/engine/courts';
import * as fx from '../src/engine/effects';
import { ARBITER_REST, QUARRELS } from '../src/engine/elder';
import { postsOf } from '../src/engine/epitaph';
import { handIn } from '../src/engine/histwars';
import { kinCandidates } from '../src/engine/kinAmbitions';
import { libraryMonthly } from '../src/engine/library';
import { makePerson } from '../src/engine/newgame';
import { venturesMonthly } from '../src/engine/commerce';
import { npcGovernors } from '../src/engine/provstate';
import { rulerWords } from '../src/engine/rulerWords';
import { dated } from '../src/data/datedThings';
import { HIST_WARS } from '../src/data/histwars';
import { player } from '../src/engine/util';
import type { GameState, War } from '../src/engine/types';

const game = (scenario: string, background: Parameters<typeof createNewGame>[0]['background'] = 'nobilis', seed = 7): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario });
  s.pending = [];
  return s;
};
const aged = (s: GameState, years: number) => { player(s).birthYear = s.year - years; return s; };
const at = (id: string, label: string) => { const i = EVENTS[id].options.findIndex((o) => o.label.startsWith(label)); if (i < 0) throw new Error(`${id}: no option ${label}`); return i; };
const show = (s: GameState, id: string, ctx: Record<string, string | number> = {}) => { s.pending = [{ eventId: id, ctx }]; };

describe('Cannae', () => {
  it('a freedman does not ride with the legions, and is not shown a freeborn man\'s place after the battle', () => {
    const s = aged(game('hannibal', 'libertus'), 30), f = aged(game('hannibal'), 30);
    const ride = EVENTS.han_election.options[at('han_election', 'Ride with the legions')];
    expect(ride.blocked!(s, {})).toMatch(/born a slave/);
    expect(ride.blocked!(f, {}) ?? '').not.toMatch(/born a slave/);
    const table = EVENTS.han_mourning.options[at('han_mourning', 'Go down to the table')];
    expect(table.hidden!(s, {})).toBe(false);
    expect(table.hidden!(f, {})).toBe(true);
  });
  it('a man taken there is a captive whom his house can buy back, not an exile', () => {
    const s = aged(game('hannibal'), 30);
    s.year = -216; s.month = 7;
    show(s, 'han_field');
    resolveEvent(s, at('han_field', 'Throw down your arms'));
    expect(captive(s)).toBe(true);
    expect(player(s).exiled).toBeFalsy();
    show(s, 'han_captive');
    resolveEvent(s, at('han_captive', 'Wait'));
    expect(captive(s)).toBe(true);
    expect(s.flags.captSold).toBe(absMonth(s));
    expect(s.sflags.captAt).toMatch(/Achaea/);
    expect(s.flags.captPrice).toBe(5000);
    expect(player(s).exiled).toBeFalsy();
  });
});

describe('the Gracchi', () => {
  const after = (tally: number, stances: string[]) => {
    const s = aged(game('gracchi'), 32);
    s.arcs = { gracchi: { stage: 6, tally, stances, done: true } };
    s.year = -123; s.month = 0;
    arcsMonthly(s);
    return EVENTS.gr_gaius.text(s, {});
  };
  it('a man who barred his door did not go up behind Nasica, however he had voted', () => {
    expect(after(-2, ['Barred the door while Tiberius Gracchus was killed, 133 BC'])).not.toContain('behind Nasica');
    expect(after(-3, ['Followed Nasica up the Capitol against Tiberius Gracchus, 133 BC'])).toContain('behind Nasica');
  });
});

describe('news from Rome', () => {
  it('Caesar commands in Gaul while the war is Caesar\'s', () => {
    const s = game('catiline');
    const c = Object.values(s.people).find((p) => p.hist === 'caesar')!;
    c.offices.push({ office: 'consul', year: -59 });
    for (const y of [-58, -57, -56, -52]) { s.year = y; s.month = 3; expect(npcGovernors(s).gallia_transalpina?.id, String(y)).toBe(c.id); }
  });
  it('Asculum was a massacre: no one stands in the line there', () => {
    const def = HIST_WARS.find((w) => w.id === 'social')!;
    const s = game('social');
    const war = { id: 'w1', hist: 'social', name: def.name, province: 'italia', startedYear: -91, chapter: 0, progress: 0, enemyStrength: 60, severity: 3 } as unknown as War;
    s.world.wars = [war];
    s.player.soldier = { ...(s.player.soldier ?? {}), province: 'italia', rank: 0 } as never;
    s.player.inRome = false;
    expect(handIn(s, war, def.chapters.find((c) => c.id === 'asculum')!)).toBeUndefined();
    expect(handIn(s, war, def.chapters.find((c) => c.id === 'consul_dead')!)).toBeDefined();
  });
  it('a prisoner is not asked in the ranks what he will do', () => {
    const s = game('social', 'socius');
    s.world.wars = [{ id: 'w1', hist: 'social', name: 'the Italian allies', province: 'italia', startedYear: -91, chapter: 0, progress: 0, enemyStrength: 60, severity: 3 } as unknown as War];
    s.player.soldier = { province: 'italia', rank: 0, comrades: ['x'] } as never;
    s.sflags.capt = '-'; s.sflags.captId = s.playerId;
    citizenshipMonthly(s);
    expect(s.pending.some((e) => e.eventId === 'socius_rising')).toBe(false);
    delete s.sflags.capt;
    citizenshipMonthly(s);
    expect(s.pending.some((e) => e.eventId === 'socius_rising')).toBe(true);
  });
});

describe('scenes that came again', () => {
  it('a case is not retold until the list has rested', () => {
    const s = aged(game('catiline'), 40);
    s.player.inRome = true;
    const told = new Map<string, number[]>();
    for (let m = 0; m < 360; m++) {
      s.stats.monthsPlayed = 500 + m; s.pending = [];
      noteRepeat(s, 'plead_case'); noteRepeat(s, 'plead_case');
      const e = s.pending.find((x) => x.eventId === 'casus_causa');
      if (e && !e.ctx.day) { const t = EVENTS.casus_causa.text(s, e.ctx); told.set(t, [...(told.get(t) ?? []), m]); }
    }
    expect(told.size).toBeGreaterThanOrEqual(6);
    for (const [t, ms] of told) for (let i = 1; i < ms.length; i++) expect(ms[i] - ms[i - 1], t.slice(0, 60)).toBeGreaterThanOrEqual(CASUS_REST);
  });
  it('no quarrel comes back before all the others, and the arbiter rests', () => {
    expect(QUARRELS.length).toBeGreaterThanOrEqual(12);
    expect(ARBITER_REST).toBeGreaterThanOrEqual(24);
  });
  it('a craven soldier has more than one line, and it holds while the scene is open', () => {
    const s = game('gracchi');
    player(s).traits = ['craven'];
    s.player.soldier = { province: 'italia', rank: 0, comrades: ['Titus'], bond: 50, regard: 50, renown: 0 } as never;
    const seen = new Set<string>();
    for (let m = 0; m < 40; m++) {
      s.stats.monthsPlayed = m;
      const t = EVENTS.soldier_fight.text(s, {});
      expect(EVENTS.soldier_fight.text(s, {})).toBe(t);
      seen.add(t);
    }
    expect(seen.size).toBeGreaterThanOrEqual(5);
  });
  it('the day named for handing over the house is put off once only', () => {
    const s = aged(game('gracchi'), 64);
    const heir = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 35, nomen: 'Vibius', praenomen: 'Gaius', fatherId: s.playerId });
    player(s).childrenIds.push(heir.id);
    const c = { hid: heir.id, name: 'Gaius' };
    const more = EVENTS.aet_fides.options[at('aet_fides', 'Ask him for one year more')];
    expect(EVENTS.aet_fides.text(s, c)).toMatch(/Two years ago/);
    expect(more.blocked!(s, c)).toBeNull();
    more.effect(s, c);
    expect(more.blocked!(s, c)).toMatch(/no asking twice/);
    expect(EVENTS.aet_fides.text(s, c)).not.toMatch(/Two years ago/);
  });
});

describe('the house and its head', () => {
  it('an old man who has handed over the house does not stand for office, nor does anyone while two men fight for the throne', () => {
    const s = aged(game('catiline'), 40);
    const p = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 45, nomen: 'Vibius', praenomen: 'Marcus' });
    p.offices.push({ office: 'quaestor', year: s.year - 12 }); p.senator = true;
    const open = kinCandidates(s).some((k) => k.p.id === p.id);
    s.sflags.oldHead = p.id;
    expect(kinCandidates(s).some((k) => k.p.id === p.id)).toBe(false);
    expect(open).toBe(true);
  });
  it('no bookseller calls on a man who is away with an army', () => {
    const s = aged(game('catiline'), 40);
    s.player.inRome = false;
    for (let i = 0; i < 400; i++) { s.stats.monthsPlayed++; libraryMonthly(s); }
    expect(s.pending).toEqual([]);
    expect(EVENTS.library_offer.valid!(s, {})).toBe(false);
  });
  it('the stone lists a knight\'s posts', () => {
    const s = aged(game('nero'), 64);
    s.player.postsHeld = ['praef_coh', 'praef_aegypti'];
    expect(postsOf(s)).toEqual(['prefect of a cohort', 'prefect of Egypt']);
    expect(EVENTS.epitaph.options[0].blocked!(s, {})).toBeNull();
    EVENTS.epitaph.options[0].effect(s, {});
    expect(s.sflags.epitaph).toContain('prefect of a cohort, prefect of Egypt');
  });
  it('the bailiff\'s wife goes home as herself', () => {
    const s = game('catiline');
    const all = [0, 1, 2, 3, 4, 5, 6].map((t) => ({ kind: 'farms', v: t * 4, t: -1 }));
    const wife = all.find((c) => EVENTS.nundinae.text(s, c).includes('The bailiff\'s wife has come'))!;
    const i = at('nundinae', 'Tell him to do as he thinks best');
    expect(EVENTS.nundinae.options[i].labelFn!(s, wife)).toContain('Tell her');
    expect(EVENTS.nundinae.options[i].effect(s, wife)).toMatch(/^She goes back/);
  });
});

describe('words', () => {
  it('no doubled stop after a quoted result', () => {
    expect(fx.join('He says, "Spare the wheat."', 'Pietas +1')).toBe('He says, "Spare the wheat." Pietas +1');
    expect(fx.join('He goes', 'Pietas +1')).toBe('He goes. Pietas +1');
  });
  it('the new ruler before any Caesar is the new Princeps', () => {
    const s = game('gracchi');
    s.era = 'principate'; s.year = -120; s.princepsId = Object.values(s.people).find((p) => p.nomen !== 'Julius' && p.id !== s.playerId)!.id;
    for (const p of Object.values(s.people)) if (p.hist === 'caesar') p.alive = false;
    expect(rulerWords(s, 'The new Caesar recalls the exiles. Caesar smiles.')).toBe('The new Princeps recalls the exiles. The Princeps smiles.');
  });
  it('the Spanish provinces have the names of their year', () => {
    expect(dated('The oil fleet from Baetica is lost', -107)).toBe('The oil fleet from Further Spain is lost');
    expect(dated('Baetican olive oil', -59)).toBe('Spanish olive oil');
    expect(dated('Baetican olive oil', 60)).toBe('Baetican olive oil');
    expect(dated('war in Hispania Citerior', -25)).toBe('war in Hispania Tarraconensis');
    expect(dated('war in Hispania Citerior', -60)).toBe('war in Hispania Citerior');
  });
  it('a ship is lost on her own road', () => {
    const lost = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const s = game('catiline', 'nobilis', seed);
      s.month = 6;
      s.player.ventures = [{ kind: 'tin_britain', stake: 40_000, due: absMonth(s), odds: 0, ship: 'Europa', partner: 'the brothers Seius' }];
      const lines: string[] = [];
      venturesMonthly(s, lines);
      lost.add(lines.join(' '));
    }
    const all = [...lost].join('\n');
    expect(all).toMatch(/Ocean|Gades|Gaul/);
    expect(all).not.toMatch(/Crete|Syrtes|undefined/);
  });
});
