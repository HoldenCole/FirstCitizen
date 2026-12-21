// Round 393 (consultant review 29): the world's defects. Each test would have caught one.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import type { GameState } from '../src/engine/types';
import { PROVINCES, enemiesFor, isRomanIn } from '../src/data/world';
import { POWER_DEFS, bordersIn, powerExists, rulerIn } from '../src/data/powers';
import { RIVALRIES } from '../src/data/rivalries';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { foreignWarsMonthly, heardOf, historysSide } from '../src/engine/foreignWars';
import { foreignOf, foreignView } from '../src/engine/foreignState';
import { foeOf } from '../src/engine/foeName';
import { enemyKind } from '../src/data/warfare';
import { HOST_LISTS, abroadMonthly, abroadSuccession, hostNames, hostTown } from '../src/engine/abroad';
import { abroadSuccession as successionState } from '../src/engine/abroadState';
import { TOWNS, hospitiumMonthly, townStands } from '../src/engine/hospitium';
import { playerDies } from '../src/engine/family';
import { makePerson } from '../src/engine/newgame';
import { player } from '../src/engine/util';

const game = (scenario: string, seed = 7): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario });
const RIV = Object.fromEntries(RIVALRIES.map((r) => [r.id, r]));
/** run one January of the foreign wars */
const january = (s: GameState, year: number) => { s.year = year; s.month = 0; foreignWarsMonthly(s); };

describe('D5: the Pontic armies end with Mithridates; Pharnaces has his own war', () => {
  it('no Pontic armies in Asia after 63 BC; King Pharnaces’ armies only in 48–47 BC', () => {
    expect(enemiesFor(PROVINCES.asia, -63)).toContain('Pontic armies');
    for (const y of [-62, -50, -48, -47, -46]) expect(enemiesFor(PROVINCES.asia, y), String(y)).not.toContain('Pontic armies');
    for (const y of [-48, -47]) expect(enemiesFor(PROVINCES.asia, y)).toContain('King Pharnaces’ armies');
    for (const y of [-63, -49, -46]) expect(enemiesFor(PROVINCES.asia, y)).not.toContain('King Pharnaces’ armies');
    // the name reads as a plural subject ("King Pharnaces’ armies rise in Asia") and fights as a king's army
    expect(foeOf('King Pharnaces’ armies')).toBe('King Pharnaces’ armies');
    expect(enemyKind('King Pharnaces’ armies')).toBe('phalanx');
  });
});

describe('D6: a quarrel\'s war ends with its span, marched on and won as history tells', () => {
  it('every outcome names a side of its own quarrel, and every steered year lies inside it', () => {
    for (const r of RIVALRIES) {
      for (const x of [r.victor, r.attacker]) if (x !== undefined) expect([r.a, r.b], r.id).toContain(x);
      for (const st of r.steer ?? []) {
        expect([r.a, r.b], r.id).toContain(st.side);
        expect(st.from <= st.to && st.from >= r.from && st.to <= r.to, `${r.id} ${st.from}`).toBe(true);
      }
      // a quarrel can flare at least once before its last year
      expect(r.from < r.to, r.id).toBe(true);
    }
  });

  it('a war still running in its quarrel\'s last year ends that January, in history\'s victor\'s favour', () => {
    for (const r of RIVALRIES) {
      const year = r.to;
      if (!powerExists(POWER_DEFS[r.a], year) || !powerExists(POWER_DEFS[r.b], year)) continue;
      for (const score of [-3, 3]) {
        const s = game('social');
        const war = { id: r.id, by: r.a, on: r.b, started: year - 1, score };
        s.foreignWars = [war];
        january(s, year);
        expect((s.foreignWars ?? []).some((w) => w.id === r.id), `${r.id} ${year}`).toBe(false);
        // the victor is named when Rome knows both sides; knowing one, it hears a rumour of the war's end (Round 461)
        const heard = heardOf(s, war);
        if (r.victor && heard === 'both') expect(s.log.some((l) => l.text.includes(`ends in ${POWER_DEFS[r.victor!].name}'s favour`)), `${r.id} ${score}`).toBe(true);
        if (heard === 'one') expect(s.log.some((l) => l.text.includes(`the war over ${r.over}`)), `${r.id} ${score}`).toBe(true);
      }
      // and one left over from an old save, past its span, makes its peace unfought
      const t = game('social');
      t.foreignWars = [{ id: r.id, by: r.a, on: r.b, started: year - 2, score: 0 }];
      if (powerExists(POWER_DEFS[r.a], year + 1) && powerExists(POWER_DEFS[r.b], year + 1)) {
        january(t, year + 1);
        // (another quarrel's dated war may begin that January: Round 452, data/rivalries.ts windows)
        expect((t.foreignWars ?? []).some((w) => w.id === r.id), r.id).toBe(false);
      }
    }
  });

  it('Ariovistus cannot win the Gauls\' war after Caesar has beaten him (58 BC): it is over by January 58, his', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const s = game('catiline', seed);
      s.foreignWars = [{ id: 'germans_gauls', by: 'germans', on: 'gauls', started: -60, score: -2 }];
      january(s, -59);
      january(s, -58);
      expect((s.foreignWars ?? []).some((w) => w.id === 'germans_gauls')).toBe(false);
      expect(s.log.some((l) => l.text.includes('ends in Germania\'s favour') || l.text.includes('ends in Gaul\'s favour'))).toBe(true);
      const before = s.log.length;
      for (let y = -57; y <= -50; y++) january(s, y);
      expect(s.log.slice(before).some((l) => /Sequani and the Aedui/.test(l.text))).toBe(false);
    }
  });

  it('the side history names marches first, whatever the might', () => {
    const s = game('catiline', 3);
    s.rules = { ...(s.rules ?? {}), frontiers: 'high' } as GameState['rules'];
    let flared = 0;
    for (let k = 0; k < 40 && flared < 5; k++) {
      s.foreignWars = [];
      foreignOf(s, 'germans').might = 10; foreignOf(s, 'gauls').might = 90;
      january(s, -70 + (k % 10));
      const w = (s.foreignWars ?? []).find((x) => x.id === 'germans_gauls');
      if (w) { flared++; expect(w.by).toBe('germans'); }
    }
    expect(flared).toBeGreaterThan(0);
  });
});

describe('D7: the news and the wars tell the same history', () => {
  it('the dated outcomes match the news lines they stand on', () => {
    expect(historysSide(RIV.palmyra_persia, 262)).toBe('palmyra');
    expect(historysSide(RIV.palmyra_persia, 266)).toBe('palmyra');
    expect(historysSide(RIV.syria_egypt, -200)).toBe('seleucids'); // panium
    expect(historysSide(RIV.syria_egypt, -145)).toBe('ptolemies'); // philometor
    expect(historysSide(RIV.syria_parthia, -141)).toBe('parthia'); // babylon_falls
    expect(historysSide(RIV.syria_parthia, -138)).toBe('parthia'); // demetrius_taken
    expect(historysSide(RIV.syria_parthia, -129)).toBe('parthia'); // sidetes_falls
    expect(historysSide(RIV.numidia_carthage, -150)).toBe('numidia'); // masinissa_carthage
    expect(historysSide(RIV.iberia_armenia, 35)).toBe('caucasus'); // pharasmanes
    expect(historysSide(RIV.syria_egypt, -190)).toBeUndefined();
    for (const id of ['panium', 'philometor', 'babylon_falls', 'demetrius_taken', 'sidetes_falls', 'masinissa_carthage', 'odaenathus', 'pharasmanes']) {
      expect(FOREIGN_NEWS.some((n) => n.id === id), id).toBe(true);
    }
  });

  it('in 262–266 Odaenathus wins every year\'s battles against a stronger Persia, told with the usual lines', () => {
    for (let r = 1; r <= 24; r++) {
      const s = game('social', r);
      s.rng = r * 7919;
      foreignOf(s, 'palmyra').might = 60; foreignOf(s, 'persia').might = 100;
      s.foreignWars = [{ id: 'palmyra_persia', by: 'persia', on: 'palmyra', started: 261, score: 0 }];
      for (let y = 262; y <= 266; y++) {
        s.foreignWars = (s.foreignWars ?? []).filter((x) => x.id === 'palmyra_persia');
        const w = s.foreignWars[0];
        if (!w) break;
        const before = s.log.length;
        const score = w.score;
        foreignOf(s, 'palmyra').might = 60; foreignOf(s, 'persia').might = 100;
        january(s, y);
        const lines = s.log.slice(before).map((l) => l.text);
        if ((s.foreignWars ?? []).includes(w)) {
          expect(w.score).toBe(score + (w.by === 'palmyra' ? 1 : -1)); // Palmyra won the year, whoever marched first
          expect(lines.some((t) => /goes on: this year the Palmyrenes|ends with the Palmyrenes ahead|this one goes to the Palmyrenes/.test(t)), lines.join(' | ')).toBe(true);
        } else expect(lines.some((t) => t.includes('ends in Palmyra\'s favour')), lines.join(' | ')).toBe(true);
      }
    }
  });
});

describe('D10: a border Rome did not yet hold', () => {
  it('no British border with the Province before Caesar reached the Channel; the Moors and Germans likewise', () => {
    expect(bordersIn(POWER_DEFS.britons, -116)).not.toContain('gallia_transalpina');
    expect(bordersIn(POWER_DEFS.britons, -57)).not.toContain('gallia_transalpina');
    expect(bordersIn(POWER_DEFS.britons, -56)).toContain('gallia_transalpina');
    expect(bordersIn(POWER_DEFS.britons, -116)).toContain('britannia');
    expect(bordersIn(POWER_DEFS.mauri, -100)).not.toContain('africa');
    expect(bordersIn(POWER_DEFS.mauri, -46)).toContain('africa');
    expect(bordersIn(POWER_DEFS.germans, -100)).not.toContain('gallia_transalpina');
    expect(bordersIn(POWER_DEFS.germans, -58)).toContain('gallia_transalpina');
    expect(bordersIn(POWER_DEFS.germans, -20)).not.toContain('gallia_cisalpina');
  });

  it('every dated border is one of the power\'s borders, dated after the province became Roman and within the power\'s life', () => {
    for (const d of Object.values(POWER_DEFS)) {
      for (const [prov, y] of Object.entries(d.borderFrom ?? {})) {
        expect(d.borders, `${d.id} ${prov}`).toContain(prov);
        expect(isRomanIn(PROVINCES[prov], y - 1), `${d.id} ${prov}: the province was Roman before ${y}`).toBe(true);
        expect(y >= d.from && y <= (d.to ?? 9999), `${d.id} ${prov}`).toBe(true);
      }
    }
  });
});

/** A name without regnal number, "of the Breuci" or vowels, as the engine compares a noble with a king. */
const key = (n: string) => n.replace(/ of .*$/, '').replace(/\s+[IVXL]+$/, '').toLowerCase().replace(/[^a-z]|[aeiouy]/g, '');

describe('D11: a guest-friend is never his people\'s ruler, and writes from his own people\'s town', () => {
  it('in every year a court stands, no noble offered bears the name of the man who reigns over it', () => {
    const s = game('social');
    for (const id of Object.keys(HOST_LISTS)) {
      const d = POWER_DEFS[id];
      for (let y = Math.max(-218, d.from); y <= Math.min(400, d.to ?? 400); y++) {
        if (!powerExists(d, y)) continue;
        s.year = y;
        const king = rulerIn(d, y)?.name;
        if (!king) continue;
        for (const n of hostNames(s, id)) expect(key(n), `${id} ${y}: ${n} under ${king}`).not.toBe(key(king));
      }
    }
  });

  it('no man history knows is listed as a noble in years his people\'s list makes him their ruler', () => {
    for (const [id, list] of Object.entries(HOST_LISTS)) {
      for (const [name, from, to] of list) {
        if (from === -9999) continue;
        for (const r of POWER_DEFS[id].rulers) expect(key(r.name) === key(name) && r.from <= to && from <= r.to, `${id}: ${name}`).toBe(false);
      }
    }
    expect(HOST_LISTS.gauls.some(([n]) => n === 'Diviciacus')).toBe(false);
  });

  it('an Aeduan writes from Bibracte, not the Arvernian Gergovia; the letters and the refuge name his town', () => {
    const s = game('catiline');
    s.year = -60;
    expect(hostTown('gauls', 'Eporedorix')).toBe('Bibracte');
    expect(hostTown('gauls', 'Moritasgus')).toBe('Agedincum');
    expect(hostTown('numidia', 'Nabdalsa')).toBe('Cirta');
    for (let o = 0; o < 3; o++) {
      s.player.inRome = true;
      const t = EVENTS.abroad_hospes.text(s, { pid: 'gauls', name: 'Cotus', o });
      expect(t).toContain('Bibracte');
      expect(t).not.toContain('Gergovia');
    }
    foreignOf(s, 'gauls').friend = 'Cotus';
    player(s).exiled = true;
    expect(EVENTS.abroad_refuge.text(s, { pid: 'gauls' })).toContain('a house at Bibracte');
  });
});

describe('D14: the refuge comes once in each exile, from a town that stands', () => {
  const sworn = (town: string, year: number): GameState => {
    const s = game('social', 300);
    s.year = year; s.pending = []; s.player.inRome = true;
    player(s).birthYear = s.year - 40;
    s.sflags.hospes = 'Lucius Vettius'; s.sflags.hospesAt = town; s.flags.hospesBond = 3;
    return s;
  };
  const exile = (s: GameState, years: number) => { player(s).exiled = true; s.player.inRome = false; s.flags.exileUntil = s.year + years; };
  const months = (s: GameState, n: number, f: (s: GameState) => void): number => {
    let seen = 0;
    for (let i = 0; i < n; i++) {
      s.month = (s.month + 1) % 12; if (s.month === 0) s.year++;
      s.stats.monthsPlayed++;
      f(s);
      seen += s.pending.filter((p) => p.eventId === 'hospitium_refuge' || p.eventId === 'abroad_refuge').length;
      s.pending = [];
    }
    return seen;
  };

  it('an exile the courts set in s.flags.exileUntil brings one refuge, not one a year; a recall does not bring another; a new exile does', () => {
    const s = sworn('Massilia', -90);
    exile(s, 5);
    expect(months(s, 36, hospitiumMonthly)).toBe(1);
    s.flags.exileUntil! -= 1; // a tribune's bill takes a year off
    expect(months(s, 12, hospitiumMonthly)).toBe(0);
    player(s).exiled = false; s.player.inRome = true; delete s.flags.exileUntil;
    months(s, 2, hospitiumMonthly);
    exile(s, 3);
    expect(months(s, 24, hospitiumMonthly)).toBe(1);
  });

  it('Carthage, in ruins 146–44 BC, takes no exile in those years; Lugdunum and Puteoli only from their founding', () => {
    expect(townStands('Carthage', -150)).toBe(true);
    for (const y of [-146, -100, -45]) expect(townStands('Carthage', y), String(y)).toBe(false);
    expect(townStands('Carthage', -44)).toBe(true);
    expect(townStands('Lugdunum', -44)).toBe(false);
    expect(townStands('Lugdunum', -43)).toBe(true);
    expect(townStands('Puteoli', -195)).toBe(false);
    const s = sworn('Carthage', -100);
    exile(s, 5);
    expect(months(s, 24, hospitiumMonthly)).toBe(0);
    expect(EVENTS.hospitium_refuge.valid!(s, {})).toBe(false);
    // the offer never names a town that does not stand that year
    const t = game('social', 11);
    t.year = -100; t.pending = []; player(t).birthYear = t.year - 40; t.player.inRome = true;
    const towns = new Set<string>();
    for (let k = 0; k < 200_000 && towns.size < 13; k++) {
      delete t.sflags.hospes; delete t.flags.hospesOffered; t.pending = [];
      hospitiumMonthly(t);
      const p = t.pending.find((e) => e.eventId === 'hospitium_offer');
      if (p) towns.add(String(p.ctx.town));
    }
    expect(towns.size).toBeGreaterThan(5);
    for (const town of towns) expect(TOWNS).toContain(town);
    expect(towns.has('Carthage') || towns.has('Lugdunum')).toBe(false);
  });

  it('the refuge of a guest-friend abroad is offered once in an exile, even when a recall shortens it', () => {
    const s = game('gracchi', 5);
    s.year = -110; s.pending = [];
    foreignOf(s, 'numidia').friend = 'Nabdalsa'; foreignOf(s, 'numidia').attitude = 20;
    s.flags.abroadLegatioAt = 1e9;
    exile(s, 5);
    expect(months(s, 12, abroadMonthly)).toBe(1);
    s.flags.exileUntil! -= 1;
    expect(months(s, 12, abroadMonthly)).toBe(0);
  });
});

describe('D15: the audience comes a month after you set out, as the hint promises', () => {
  it('even with other scenes waiting', () => {
    const s = game('catiline', 5);
    s.year = -60;
    const pc = player(s);
    pc.birthYear = s.year - 35; pc.senator = true; pc.exiled = false; pc.currentOffice = undefined;
    s.player.money = 200_000; s.player.inRome = true; s.pending = []; s.world.wars = [];
    s.player.command = undefined; s.player.candidacy = undefined; s.player.soldier = undefined; s.player.post = undefined; s.player.staffPost = undefined;
    foreignOf(s, 'parthia').attitude = -25;
    for (let i = 0; i < 600 && !s.pending.length; i++) { s.stats.monthsPlayed++; abroadMonthly(s); }
    expect(s.pending[0]?.eventId).toBe('abroad_legatio_offer');
    expect(EVENTS.abroad_legatio_offer.options[0].hint!(s, s.pending[0].ctx)).toContain('After a month, an audience');
    resolveEvent(s, 0);
    s.pending.push({ eventId: 'hospitium_visit', ctx: {} }, { eventId: 'hospitium_shelter', ctx: {} });
    s.stats.monthsPlayed++;
    abroadMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toContain('abroad_audience');
  });
});

describe('D19: the abroad succession runs from a module with no scenes, and family.ts calls it', () => {
  it('one function, re-exported by abroad.ts; family.ts imports it from the module with no events', () => {
    expect(abroadSuccession).toBe(successionState);
    const src = (f: string) => readFileSync(join(__dirname, '../src/engine', f), 'utf8');
    expect(src('abroadState.ts')).not.toMatch(/EVENTS|from '\.\/events'/);
    expect(src('family.ts')).toMatch(/import \{ abroadSuccession \} from '\.\/abroadState'/);
    expect(src('family.ts')).not.toMatch(/from '\.\/abroad'/);
    // R516: the call also names the dead head and his rank, for the courts' mourning (engine/luctusGentium.ts)
    expect(src('family.ts')).toContain('abroadSuccession(s, { id: pc.id, rank: deadRank });');
  });

  it('when the player dies, the heir keeps the guest-friend at half the regard; letters, embassy and lost names die', () => {
    const s = game('catiline', 9);
    const father = player(s);
    father.birthYear = s.year - 50;
    const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 20, nomen: father.nomen, praenomen: 'Lucius', faction: 'moderates', fatherId: s.playerId });
    father.childrenIds.push(son.id);
    const f = foreignOf(s, 'parthia');
    f.you = 60; f.friend = 'Monaeses';
    s.flags.abroadLetter_parthia = 5; s.sflags.fwy_parthia = 'w1'; s.sflags.abroadMission = 'parthia'; s.flags.abroadDone = 1;
    playerDies(s, 'of a fever');
    expect(s.playerId).toBe(son.id);
    expect(foreignView(s, 'parthia')!.you).toBe(30);
    expect(foreignView(s, 'parthia')!.friend).toBe('Monaeses');
    expect(s.flags.abroadLetter_parthia).toBeUndefined();
    expect(s.sflags.fwy_parthia).toBeUndefined();
    expect(s.sflags.abroadMission).toBeUndefined();
    expect(s.flags.abroadDone).toBeUndefined();
  });
});
