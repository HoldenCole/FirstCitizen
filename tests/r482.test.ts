// Round 482: one war, one peace (battle.ts enemy_envoys and foreign.ts terms); a client king's troubles in their own
// years, with their own answers (kings.ts king_needs); envoys and councils that speak for their own kind of people
// (foreign.ts foreign_door and foreign_consilium, hospites.ts).
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { giveCommand } from '../src/engine/military';
import { campTermsFor, foreignMonthly, TERMS } from '../src/engine/foreign';
import { kingsMonthly, needKinds, KING_REGARD, NEED_FX, NEED_FROM, NEED_LETTER } from '../src/engine/kings';
import { HOST_LISTS, hostNames } from '../src/engine/hospites';
import { foreignView, rulerNow } from '../src/engine/foreignState';
import { POWER_DEFS } from '../src/data/powers';
import { player } from '../src/engine/util';
import type { GameState, War } from '../src/engine/types';

const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
const reroll = (s: GameState, k: number) => { s.rng = (k * 2654435761) >>> 0 || 1; };

// ————— K4: one war, one peace —————

interface Setup { name: string; prov: string; year: number; power?: string; other?: War }
/** The player commands against a war that has had its battles; `power`: the war is followed under that power's name,
 *  as foreign.ts watchWars follows it (sflags fw_<power> = "war id|province|severity"). */
function atWar(o: Setup): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 3, scenario: 'gracchi' });
  s.year = o.year;
  const pc = player(s);
  pc.birthYear = s.year - 40;
  pc.stats.martial = 25;
  pc.offices.push({ office: 'praetor', year: s.year - 3 });
  s.world.wars = [{ id: 'wx', name: o.name, province: o.prov, enemyStrength: 40, startedYear: s.year - 1, progress: 70, severity: 2 }];
  s.pending = [];
  giveCommand(s, 'consul', o.prov, { years: 3 });
  s.pending = [];
  if (o.other) s.world.wars.push(o.other);
  if (o.power) { s.sflags[`fw_${o.power}`] = `wx|${o.prov}|2`; s.flags[`fw_${o.power}`] = 70; s.sflags[`fwy_${o.power}`] = 'wx'; }
  s.pending = [{ eventId: 'enemy_envoys', ctx: { war: 'wx' } }];
  return s;
}
const opt = (s: GameState, i: number) => EVENTS[s.pending[0].eventId].options[i];
const label = (s: GameState, i: number) => optionLabel(s, opt(s, i), s.pending[0].ctx);
const hint = (s: GameState, i: number) => opt(s, i).hint!(s, s.pending[0].ctx);
const tentLines = (s: GameState) => s.log.filter((l) => /send their chief men to your tent/.test(l.text)).length;

describe('R482 K4: a war won by a treaty at your tent ends in one peace', () => {
  it('granting the Arverni peace opens their terms at once, pays once, and the next month sends no second set', () => {
    const s = atWar({ name: 'the Arverni', prov: 'gallia_transalpina', year: -100, power: 'gauls' });
    expect(campTermsFor(s, s.world.wars[0])?.id).toBe('gauls');
    expect(label(s, 0)).toBe('Grant them peace, and dictate its terms in your own tent.');
    expect(hint(s, 0)).toContain(`easy terms (their attitude to Rome +${TERMS.easyAtt}, their regard for you +${TERMS.easyYou})`);
    expect(hint(s, 0)).toContain(`hard terms (the treasury +500,000 denarii, dignitas +${TERMS.hardDig}, popularity +${TERMS.hardPop})`);
    const dig0 = player(s).dignitas;
    const out = resolveEvent(s, 0);
    expect(out).toContain('Their envoys stay in your tent to hear its terms');
    expect(player(s).dignitas).toBe(dig0); // the treaty itself pays nothing: the terms are the peace's one reward
    expect(s.world.wars.some((w) => w.id === 'wx')).toBe(false);
    expect(s.sflags.fw_gauls).toBeUndefined();
    expect(tentLines(s)).toBe(1);
    // the terms are the very next scene, and open from the treaty just granted
    expect(s.pending[0].eventId).toBe('foreign_terms');
    expect(s.pending[0].ctx.camp).toBe('treaty');
    expect(EVENTS.foreign_terms.valid!(s, s.pending[0].ctx)).toBe(true);
    expect(EVENTS.foreign_terms.text(s, s.pending[0].ctx)).toMatch(/the Roman people will give them peace|Peace, you tell them|have their answer, and it is peace/);
    // hard terms, paid once
    const t1 = s.world.treasury, d1 = player(s).dignitas;
    resolveEvent(s, 1);
    expect(s.world.treasury - t1).toBe(500_000);
    expect(player(s).dignitas - d1).toBe(TERMS.hardDig);
    expect(s.sflags.peace_gauls).toMatch(/\|hard\|/);
    // the months after: watchWars finds no war gone, so no second set of terms and no second payment
    const t2 = s.world.treasury, d2 = player(s).dignitas;
    s.flags.foreignYear = s.year; // the months, not the year's turn
    for (let m = 0; m < 3; m++) { s.month = (s.month + 1) % 12; foreignMonthly(s); }
    expect(s.pending.some((p) => p.eventId === 'foreign_terms')).toBe(false);
    expect(tentLines(s)).toBe(1);
    expect(s.world.treasury).toBe(t2);
    expect(player(s).dignitas).toBe(d2);
  });

  it('a surrender taken from a power opens its terms at once as well, after the surrender\'s own dignitas', () => {
    const base = atWar({ name: 'the Arverni', prov: 'gallia_transalpina', year: -100, power: 'gauls' });
    expect(hint(base, 1)).toContain('and their terms are yours to set at once');
    let done = false;
    for (let k = 1; k < 60 && !done; k++) {
      const s = clone(base);
      reroll(s, k);
      const d0 = player(s).dignitas;
      const out = resolveEvent(s, 1);
      if (!/deditio/.test(out)) continue;
      done = true;
      expect(player(s).dignitas - d0).toBe(15);
      expect(s.pending[0].eventId).toBe('foreign_terms');
      expect(s.pending[0].ctx.camp).toBe('deditio');
      expect(EVENTS.foreign_terms.text(s, s.pending[0].ctx)).toMatch(/faith of the Roman people|surrender is made in the old words|law of surrender/);
      expect(s.sflags.fw_gauls).toBeUndefined();
      resolveEvent(s, 0); // easy terms
      s.flags.foreignYear = s.year;
      foreignMonthly(s);
      expect(s.pending.some((p) => p.eventId === 'foreign_terms')).toBe(false);
      expect(tentLines(s)).toBe(1);
    }
    expect(done).toBe(true);
  });

  it('while the same people fight Rome elsewhere, the treaty settles your war alone, and no terms follow it later', () => {
    const other: War = { id: 'wy', name: 'the Arverni', province: 'gallia_cisalpina', enemyStrength: 40, startedYear: -101, progress: 10, severity: 2 };
    const s = atWar({ name: 'the Arverni', prov: 'gallia_transalpina', year: -100, power: 'gauls', other });
    expect(campTermsFor(s, s.world.wars[0])).toBeUndefined();
    expect(label(s, 0)).toBe('Grant them terms: tribute, hostages and their arms.');
    const d0 = player(s).dignitas;
    expect(resolveEvent(s, 0)).toMatch(/in the old way\. The Arverni are at peace with Rome\./);
    expect(player(s).dignitas - d0).toBe(6);
    expect(s.sflags.fw_gauls).toBeUndefined();
    expect(s.log.some((l) => /keep the peace you gave them/.test(l.text))).toBe(true);
    s.world.wars = s.world.wars.filter((w) => w.id !== 'wy');
    s.flags.foreignYear = s.year;
    foreignMonthly(s);
    expect(s.pending.some((p) => p.eventId === 'foreign_terms')).toBe(false);
  });

  it('pirates, brigands and rebel slaves make their own kind of peace: no tribute, no treaty over a pig', () => {
    const cases: [string, string, number, RegExp, RegExp][] = [
      ['Cilician pirates', 'cilicia', -74, /their ships and captives given up, and the men settled inland/, /give up their ships, their yards and the captives they held for ransom, and you settle the men on land far from the sea/],
      ['Saxon pirates', 'britannia', 300, /their ships and captives given up, and the men settled inland/, /The Saxon pirates give up their ships/],
      ['Isaurian brigands', 'cilicia', -70, /their captives and strongholds given up, and the men settled in the plain/, /you settle them on land in the plain/],
      ['Sicilian brigands', 'sicilia', -60, /their captives and strongholds given up/, /The Sicilian brigands bring down the captives/],
      ['Rebel slaves', 'sicilia', -100, /their arms and their leaders given up, and the rest sent back to their masters/, /the rest go back in chains to the estates they fled/],
    ];
    for (const [name, prov, year, lab, done] of cases) {
      const s = atWar({ name, prov, year });
      expect(label(s, 0), name).toMatch(lab);
      expect(label(s, 0), name).not.toMatch(/tribute|hostages/);
      expect(hint(s, 0), name).toContain('dignitas +6');
      const d0 = player(s).dignitas;
      const out = resolveEvent(s, 0);
      expect(out, name).toMatch(done);
      expect(out, name).not.toMatch(/slaughtered pig|tribute/);
      expect(player(s).dignitas - d0, name).toBe(6);
      expect(s.pending.some((p) => p.eventId === 'foreign_terms'), name).toBe(false);
    }
    // the Brigantes of Britain are a people, not brigands
    const b = atWar({ name: 'the Brigantes', prov: 'britannia', year: 100 });
    expect(label(b, 0)).toBe('Grant them terms: tribute, hostages and their arms.');
  });
});

// ————— K9: a client king's troubles in their own years —————

/** Ptolemy of Egypt as your client in a year (his court's style that year, so his reign does not end at once). */
function ptolemyClient(year: number, scenario = 'hannibal'): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 5, scenario });
  s.year = year; s.pending = [];
  s.sflags.kingClient = rulerNow(s, 'ptolemies') ?? 'Ptolemy'; s.sflags.kingKey = 'Ptolemy'; s.sflags.kingPid = 'ptolemies'; s.flags.kingSince = year - 4;
  const pc = player(s);
  pc.senator = true; s.player.inRome = true; pc.stats.oratory = 9; pc.dignitas = 50;
  s.player.influence = 20; s.player.money = 100_000;
  return s;
}
const needs = EVENTS.king_needs;

describe('R482 K9: a client king\'s troubles come in their own years', () => {
  it('a debt to Roman bankers only from 70 BC, a frontier case from 193 BC, a rival brother only in his years', () => {
    expect(NEED_FROM).toEqual({ debt: -70, border: -193 });
    const s = ptolemyClient(-200);
    expect(needKinds(s)).toEqual([]);
    s.year = -191; // Ptolemy V, when the consul's envoy stood before Antiochus at Antioch
    expect(needKinds(s)).toEqual(['border']);
    s.year = -160;
    expect(needKinds(s)).toEqual(['brother', 'border']);
    s.year = -111;
    expect(needKinds(s)).toEqual(['border']);
    s.year = -60;
    expect(needKinds(s)).toEqual(['debt', 'border']);
  });

  it('kingsMonthly brings no trouble in a year none fits, and a fitting one in a year one does', () => {
    const s = ptolemyClient(-200);
    s.stats.monthsPlayed = 100; s.flags.kingNeedAt = 0;
    for (let i = 0; i < 400; i++) { s.month = 1 + (i % 11); s.pending = []; kingsMonthly(s); expect(s.pending).toEqual([]); }
    expect(s.sflags.kingClient).toBeTruthy();
    const t = ptolemyClient(-60, 'social');
    t.stats.monthsPlayed = 100; t.flags.kingNeedAt = 0;
    for (let i = 0; i < 400 && !t.pending.length; i++) { t.month = 1 + (i % 11); kingsMonthly(t); }
    expect(t.pending[0]?.eventId).toBe('king_needs');
    expect(['debt', 'border']).toContain(t.pending[0].ctx.kind);
  });

  it('under the emperors, or while Romans fight Romans, the Senate settles no king\'s trouble', () => {
    const s = ptolemyClient(-60, 'social');
    expect(needs.valid!(s, { kind: 'debt' })).toBe(true);
    s.era = 'principate';
    expect(needs.valid!(s, { kind: 'debt' })).toBe(false);
    s.era = 'civil_war';
    expect(needs.valid!(s, { kind: 'debt' })).toBe(false);
  });

  it('only a senator in Rome may speak for him; away, he may write to his friends in the House', () => {
    const s = ptolemyClient(-60, 'social');
    const c = { kind: 'debt' };
    expect(needs.options[0].blocked!(s, c)).toBeNull();
    expect(needs.options[1].hidden!(s, c)).toBe(true);
    expect(needs.options[1].blocked!(s, c)).toBeTruthy();
    s.player.inRome = false;
    expect(needs.options[0].blocked!(s, c)).toMatch(/away from Rome/);
    expect(needs.options[1].hidden!(s, c)).toBe(false);
    expect(needs.options[1].blocked!(s, c)).toBeNull();
    s.player.inRome = true; player(s).senator = false;
    expect(needs.options[0].blocked!(s, c)).toMatch(/do not sit in the Senate/);
    expect(needs.options[1].blocked!(s, c)).toBeNull();
    s.player.influence = NEED_LETTER.inf - 1;
    expect(needs.options[1].blocked!(s, c)).toMatch(/too little influence/);
    // the letter spends its influence and moves the court's regard as the trouble's outcome does
    s.player.influence = 20;
    const y0 = foreignView(s, 'ptolemies')!.you ?? 0;
    const out = needs.options[1].effect(s, c);
    expect(s.player.influence).toBe(20 - NEED_LETTER.inf);
    const y1 = foreignView(s, 'ptolemies')!.you ?? 0;
    expect([NEED_FX.debt.won.you, NEED_FX.debt.lost.you]).toContain(y1 - y0);
    expect(out).toMatch(/sends no soldiers|two cohorts/);
  });

  it('each trouble has its own hint, its own ending won and lost, and its own fall', () => {
    const s = ptolemyClient(-60, 'social');
    const debtHint = needs.options[0].hint!(s, { kind: 'debt' });
    const borderHint = needs.options[0].hint!(s, { kind: 'border' });
    expect(debtHint).toContain(`the Senate sends no soldiers and gives him time to pay (dignitas +${NEED_FX.debt.won.dig}`);
    expect(debtHint).toContain('a legate goes with soldiers to collect');
    expect(borderHint).toContain('the three towns stay his');
    expect(borderHint).toContain('the three towns go back to his neighbour');
    expect(debtHint).not.toEqual(borderHint);
    const seen: Record<string, Set<string>> = { debt: new Set(), border: new Set() };
    for (const kind of ['debt', 'border'] as const) {
      for (let k = 1; k < 80; k++) {
        const t = clone(s);
        reroll(t, k);
        const d0 = player(t).dignitas, y0 = foreignView(t, 'ptolemies')!.you ?? 0;
        const out = needs.options[0].effect(t, { kind });
        expect(out).not.toContain('The Senate confirms him');
        const won = kind === 'debt' ? /sends no soldiers/.test(out) : /leave the towns in his hands/.test(out);
        const fx = won ? NEED_FX[kind].won : NEED_FX[kind].lost;
        expect(player(t).dignitas - d0).toBe(fx.dig);
        expect((foreignView(t, 'ptolemies')!.you ?? 0) - y0).toBe(fx.you);
        seen[kind].add(won ? 'won' : 'lost');
      }
    }
    expect([...seen.debt].sort()).toEqual(['lost', 'won']);
    expect([...seen.border].sort()).toEqual(['lost', 'won']);
    // bought: certain, the trouble's own ending
    expect(needs.options[3].effect(clone(s), { kind: 'debt' })).toContain('the bankers must wait');
    expect(needs.options[3].effect(clone(s), { kind: 'border' })).toContain('they leave the towns in his hands');
    // abandoned: the fall fits the trouble, and his land still hears of it
    const a = needs.options[2].effect(clone(s), { kind: 'debt' });
    expect(a).toContain('The legate sails with soldiers to collect');
    expect(a).toContain('hears what your friendship is worth');
    expect(needs.options[2].effect(clone(s), { kind: 'border' })).toContain('gives the three towns to King');
  });

  it('a rival brother ends his own way: the younger Ptolemy and Cyprus', () => {
    const s = ptolemyClient(-160);
    const h = needs.options[0].hint!(s, { kind: 'brother' });
    expect(h).toContain('Cyprus stays his');
    expect(h).toContain('the Senate gives his brother leave to take Cyprus');
    expect(h).toContain('Optimates −5');
    expect(h).toContain(`the regard of ${POWER_DEFS.ptolemies.people} for you +${KING_REGARD.kept}`);
    expect(needs.options[3].effect(clone(s), { kind: 'brother' })).toContain('the younger Ptolemy home without Cyprus');
  });
});

// ————— K11: envoys and councils speak for their own kind of people —————

const trajan = (year: number): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'novus', seed: 61, scenario: 'trajan' });
  s.year = year; s.pending = [];
  return s;
};
const door = EVENTS.foreign_door;

describe('R482 K11: the door and the council speak for kings, chiefs and cities each in their own words', () => {
  it('a Caledonian envoy is sent away to Caesar for his chiefs, a king\'s for the friendship of kings, a free city\'s for its privileges', () => {
    const s = trajan(99);
    const cal = { power: 'caledonians', name: 'Nectovelius', o: 0, ask: 0 };
    expect(rulerNow(s, 'caledonians')).toBeUndefined();
    expect(optionLabel(s, door.options[2], cal)).toBe('Send him away: what his chiefs want of Rome, they must ask of Caesar.');
    expect(door.options[2].hint!(s, cal)).not.toMatch(/kings/);
    const out = door.options[2].effect(clone(s), cal);
    expect(out).toContain('what the chiefs of his people want of Rome they must ask of Caesar');
    expect(out).not.toMatch(/friendship of kings/);
    for (const id of ['parthia', 'armenia']) expect(optionLabel(s, door.options[2], { power: id, name: 'X', o: 0, ask: 0 })).toBe('Send him away: the friendship of kings is Caesar\'s to give.');
    const r = trajan(50);
    expect(optionLabel(r, door.options[2], { power: 'rhodes', name: 'X', o: 0, ask: 0 })).toBe('Send him away: a free city\'s privileges are Caesar\'s to grant.');
    // a people of cantons led this year by a king is a king's: and in a year with no king, its chiefs'
    const tribes = Object.values(POWER_DEFS).filter((d) => d.kind === 'tribes' && /king/i.test(d.title) && d.rulers.length);
    expect(tribes.length).toBeGreaterThan(0);
    for (const d of tribes) {
      const reign = d.rulers.find((x) => x.from >= 14 && x.from <= 380);
      if (!reign) continue;
      const t = trajan(reign.from);
      const want = rulerNow(t, d.id) ? 'the friendship of kings' : 'his chiefs';
      expect(optionLabel(t, door.options[2], { power: d.id, name: 'X', o: 0, ask: 0 }), `${d.id} ${reign.from}`).toContain(want);
    }
  });

  it('Caesar\'s council names the frontier, and on the road speaks as the road does', () => {
    const s = trajan(130);
    const pr = s.princepsId ?? '';
    const sar = { power: 'sarmatians', kind: 'friendship', pr, lean: 'peace', where: 'at Gerasa', open: 3 };
    const road = EVENTS.foreign_consilium.text(s, sar);
    expect(road).toContain('Caesar wants no new war on the Danube, and every man who rides with him knows it.');
    expect(road).not.toContain('along the wall');
    const palace = EVENTS.foreign_consilium.text(s, { ...sar, where: '', open: 0 });
    expect(palace).toContain('Caesar wants no new war on the Danube, and everyone along the wall knows it.');
    expect(EVENTS.foreign_consilium.text(s, { ...sar, lean: 'war' })).toContain('Caesar wants a war on the Danube');
    expect(EVENTS.foreign_consilium.text(s, { ...sar, lean: 'war' })).toContain('travelling cloak');
    expect(EVENTS.foreign_consilium.text(s, { ...sar, power: 'caledonians', where: '', open: 0 })).toContain('no new war beyond the Wall');
    expect(EVENTS.foreign_consilium.text(trajan(99), { ...sar, power: 'caledonians', where: '', open: 0 })).toContain('no new war in the north of Britain');
    expect(EVENTS.foreign_consilium.text(trajan(170), { ...sar, power: 'germans', where: '', open: 0 })).toContain('no new war on the Danube');
    expect(EVENTS.foreign_consilium.text(trajan(100), { ...sar, power: 'germans', where: '', open: 0 })).toContain('no new war on the Rhine');
    expect(EVENTS.foreign_consilium.text(trajan(115), { ...sar, power: 'parthia', where: 'at Antioch' })).toContain('no new war on the Euphrates');
    // what they ask Caesar to confirm: their chiefs, or their king
    expect(EVENTS.foreign_consilium.text(s, { ...sar, power: 'caledonians' })).toContain('ask Caesar to confirm their chiefs in it');
    expect(rulerNow(s, 'armenia')).toBeTruthy();
    expect(EVENTS.foreign_consilium.text(s, { ...sar, power: 'armenia' })).toContain('ask Caesar to confirm their king in it');
    // a kingdom whose throne stands empty asks for its kingdom, not for chiefs it does not have
    const empty = trajan(99);
    expect(rulerNow(empty, 'armenia')).toBeUndefined();
    expect(EVENTS.foreign_consilium.text(empty, { ...sar, power: 'armenia' })).toContain('ask Caesar to confirm their kingdom in it');
  });

  it('the Caledonians\' names come in their own years, and the plain names serve every year', () => {
    const s = trajan(99);
    const at = (y: number) => { s.year = y; return s; };
    expect(hostNames(at(99), 'caledonians')).not.toContain('Vepogenus');
    expect(hostNames(at(99), 'caledonians')).not.toContain('Lossio');
    expect(hostNames(at(170), 'caledonians')).toEqual(['Vepogenus']);
    expect(hostNames(at(210), 'caledonians')).toEqual(['Argentocoxus']);
    expect(hostNames(at(230), 'caledonians')).toEqual(['Lossio']);
    const plain = (HOST_LISTS.caledonians ?? []).filter(([, f]) => f === -9999).map(([n]) => n);
    expect(plain.length).toBeGreaterThanOrEqual(3);
    expect(plain).not.toContain('Vepogenus');
    expect(plain).not.toContain('Lossio');
  });
});
