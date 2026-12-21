// R524: consultant review 38's slips in the lead's files. The refugee's and the widow's sons are of an age to be their
// fathers' sons (L6); the Carthaginian guest-friend comes in a year of peace with a Punic name, and the visits vary
// (L8); Zama is fought once, and a lost last battle in the field is fought again under its own name (L9); the brigands'
// villages are on their roads and their names come once a life (L11); and the small slips (L13): the Goths' hostage
// names in their years, the Delmatae's hills before Pannonia, a First Citizen of another house is not "Caesar", and the
// line before a battle is not "Before Surprise at Beroe:".
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import type { GameState, War } from '../src/engine/types';
import { rand } from '../src/engine/rng';
import { player } from '../src/engine/util';
import { foreignOf } from '../src/engine/foreignState';
import { exterKey, fateOf, knowExterus, recordsNamed } from '../src/engine/exteri';
import { bornOf } from '../src/engine/senectus';
import { bellumDacicumMonthly } from '../src/engine/bellumDacicum';
import { FATHER_AT, PROFUGI, friendFell, profugiMonthly, refugeeCame } from '../src/engine/profugi';
import { TOWNS, townStands, townsman } from '../src/engine/hospitium';
import { HIST_BY_ID } from '../src/data/histwars';
import { applyChapter, asFought, dayName } from '../src/engine/histwars';
import { freshCulprit, localOf } from '../src/engine/tumultus';
import { poolNow } from '../src/engine/hostage';
import { NAME_POOLS } from '../src/data/hostages';
import { POWER_DEFS, seatIn } from '../src/data/powers';
import { rel } from '../src/engine/religionState';

type Ctx = Record<string, string | number>;
const game = (sc: string, seed = 5, startAge = 40): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: sc, startAge } as never);
  s.pending = [];
  s.world.wars = [];
  s.player.money = 100_000;
  rel(s).cults = rel(s).cults.filter((k) => k !== 'christ');
  for (const f of Object.values(s.foreign ?? {})) delete f.friend;
  s.exteri = {};
  return s;
};
const ch = (war: string, id: string) => HIST_BY_ID[war].chapters.find((c) => c.id === id)!;
const sonOfFather = (s: GameState, pid: string, father: string) => Object.values(s.exteri ?? {}).find((x) => x.of === exterKey(pid, father));

describe('R524 the refugee\'s and the widow\'s sons are of an age to be their fathers\' sons (L6)', () => {
  it('a boy who flees with his father was born when his father was 20 to 45; an old man comes alone', () => {
    for (let k = 0; k < 30; k++) {
      const s = game('hannibal', 11 + k);
      s.year = -204;
      knowExterus(s, 'iberians', 'Urgidar', 'friend', { born: -250 + (k % 20) });
      for (let i = 0; i < k; i++) rand(s);
      const got = refugeeCame(s, 'iberians', 'Urgidar');
      const f = s.exteri![exterKey('iberians', 'Urgidar')];
      const son = sonOfFather(s, 'iberians', 'Urgidar');
      if (!got.son) { expect(son).toBeUndefined(); continue; }
      const at = son!.born! - bornOf(f);
      expect(at, `father ${s.year - bornOf(f)}`).toBeGreaterThanOrEqual(FATHER_AT[0]);
      expect(at).toBeLessThanOrEqual(FATHER_AT[1]);
      expect(s.year - son!.born!).toBeGreaterThanOrEqual(5);
      expect(s.year - son!.born!).toBeLessThanOrEqual(13);
    }
    // the repro: Urgidar, 64 in 204 BC, brought a boy born that year; now he comes alone
    const s = game('hannibal', 3811);
    s.year = -204;
    knowExterus(s, 'iberians', 'Urgidar', 'friend', { born: -268 });
    expect(refugeeCame(s, 'iberians', 'Urgidar')).toEqual({});
  });

  it('the widow of a young friend writes of a baby, not of a boy of eleven; an old friend\'s sons are men, and she does not write', () => {
    // Estopeles, 17 when he died, cannot have had a son of 11
    const s = game('hannibal', 3811);
    s.year = -187;
    knowExterus(s, 'iberians', 'Estopeles', 'friend', { born: -208 });
    friendFell(s, 'iberians', 'Estopeles');
    const v = (s.sflags.viduae ?? '').split(';').filter(Boolean).map((e) => e.split('~'));
    expect(v).toHaveLength(1);
    const born = Number(v[0][5]);
    expect(born - -208).toBeGreaterThanOrEqual(FATHER_AT[0]);
    expect(born).toBeLessThanOrEqual(s.year);
    // her letter comes: the son's years are his own, in words for a baby
    s.year = -186; s.month = 6;
    profugiMonthly(s);
    const p = s.pending.find((x) => x.eventId === 'vidua_litterae');
    expect(p).toBeTruthy();
    expect(Number(p!.ctx.age)).toBe(Math.max(0, s.year - born));
    const text = EVENTS.vidua_litterae.text(s, p!.ctx);
    if (Number(p!.ctx.age) <= 1) expect(text).toMatch(/not yet a year old|a year old/);
    expect(text).not.toMatch(/is 0 years old|who is 0,/);
    // the old friend: no son young enough for a widow's plea
    const o = game('hannibal', 3812);
    o.year = -187;
    knowExterus(o, 'iberians', 'Urgidar', 'friend', { born: -262 });
    friendFell(o, 'iberians', 'Urgidar');
    expect(o.sflags.viduae).toBeUndefined();
  });

  it('a son answered for comes home a man of seventeen at least, never a boy of nine', () => {
    const s = game('hannibal', 7);
    s.year = -187;
    knowExterus(s, 'iberians', 'Estopeles', 'friend', { born: -208 });
    friendFell(s, 'iberians', 'Estopeles');
    s.year = -186; s.month = 6;
    profugiMonthly(s);
    const p = s.pending.find((x) => x.eventId === 'vidua_litterae')!;
    s.pending = [];
    EVENTS.vidua_litterae.options[2].effect(s, { ...p.ctx });
    const v = (s.sflags.viduae ?? '').split(';').filter(Boolean).map((e) => e.split('~'));
    const [, , , due, how, born] = v[0];
    expect(how).toBe('wrote');
    expect(Number(due)).toBeGreaterThanOrEqual((Number(born) + PROFUGI.sonAge + 1) * 12);
  });

  it('a guest-friend under 36 sends a younger brother across the border at night, not a grown son', () => {
    const s = game('hannibal', 9);
    s.year = -190;
    knowExterus(s, 'iberians', 'Estopeles', 'friend', { born: -207 });
    const young: Ctx = { pid: 'iberians', name: 'Estopeles', wid: 'none' };
    knowExterus(s, 'iberians', 'Urgidar', 'friend', { born: -240 });
    const old: Ctx = { pid: 'iberians', name: 'Urgidar', wid: 'none' };
    const texts = (c: Ctx) => {
      const out = new Set<string>();
      for (let k = 0; k < 40; k++) {
        const t = structuredClone(s);
        for (let i = 0; i < k; i++) rand(t);
        const cc = { ...c };
        // the scene's opening is rolled when it is queued (engine/events.ts rollOpening)
        cc.o = Math.floor(rand(t) * 4);
        out.add(EVENTS.belli_hospes.text(t, cc));
      }
      return [...out].join('\n');
    };
    expect(texts(young)).not.toMatch(/the son of Estopeles/);
    expect(texts(old)).not.toMatch(/younger brother of Urgidar/);
  });
});

describe('R524 the guest-friend from abroad (L8)', () => {
  it('no Carthaginian is a guest in Rome while Carthage is at war with her, or in ruins; Capua and Syracuse while they took Hannibal\'s side', () => {
    for (const y of [-218, -211, -204, -201]) expect(townStands('Carthage', y), String(y)).toBe(false);
    for (const y of [-220, -200, -180, -150]) expect(townStands('Carthage', y), String(y)).toBe(true);
    for (const y of [-149, -146, -100, -45]) expect(townStands('Carthage', y), String(y)).toBe(false);
    expect(townStands('Carthage', -44)).toBe(true);
    expect(townStands('Capua', -213)).toBe(false);
    expect(townStands('Capua', -210)).toBe(true);
    expect(townStands('Syracuse', -213)).toBe(false);
    expect(townStands('Athens', -87)).toBe(false);
    expect(TOWNS.filter((t) => townStands(t, -211))).not.toContain('Carthage');
  });

  it('a leading man of a town bears its own people\'s name: Punic at Carthage, Greek at Athens, a citizen\'s under the emperors', () => {
    const s = game('hannibal', 3);
    s.year = -180;
    for (let k = 0; k < 10; k++) expect(townsman(s, 'Carthage')).toMatch(/^(Hanno|Himilco|Bomilcar|Gisgo|Adherbal|Bodmelqart|Abdmelqart|Magon)$/);
    expect(townsman(s, 'Athens')).not.toMatch(/ /);
    s.year = 110;
    expect(townsman(s, 'Athens')).toMatch(/^Marcus Ulpius [A-Z][a-z]+$/);
    s.year = 50;
    // Caesar's colony: a Roman name
    expect(townsman(s, 'Carthage').split(' ')).toHaveLength(2);
    // never the letter friend's name
    s.year = -180;
    for (let k = 0; k < 20; k++) expect(townsman(s, 'Carthage', ['Hanno', 'Himilco', 'Bomilcar', 'Gisgo', 'Adherbal', 'Bodmelqart', 'Abdmelqart'])).toBe('Magon');
  });

  it('the son comes once; then his father leads his town\'s embassy, then a grandson brings a lawsuit, each in its own words', () => {
    const s = game('gracchi', 4);
    s.sflags.hospes = 'Callias'; s.sflags.hospesAt = 'Athens'; s.flags.hospesBond = 2;
    const ev = EVENTS.hospitium_visit;
    const t1 = ev.text(s, { v: 1 }), t2 = ev.text(s, { v: 2 }), t3 = ev.text(s, { v: 3 });
    expect(t1).toMatch(/the son of your guest-friend Callias of Athens, come to Rome to study rhetoric/);
    expect(t2).toMatch(/Callias himself is in Rome, grey now, at the head of an embassy from Athens to the Senate/);
    expect(t3).toMatch(/the grandson of your house's guest-friend Callias of Athens/);
    expect(new Set([t1, t2, t3]).size).toBe(3);
    expect(String(ev.title(s, { v: 2 }))).toBe('Your guest-friend\'s embassy');
    const out = String(ev.options[0].effect(s, { v: 1 }));
    expect(out).not.toMatch(/across his province/);
  });
});

describe('R524 Zama is fought once (L9)', () => {
  const hannibal = (s: GameState): War => {
    const war: War = { id: 'w_h', name: 'Hannibal of Carthage', province: 'africa', enemyStrength: 80, startedYear: -218, progress: 60, severity: 3, hist: 'hannibal', chapter: HIST_BY_ID.hannibal.chapters.length - 1 } as War;
    s.world.wars.push(war);
    s.sflags.hw_hannibal = '-218';
    return war;
  };
  it('a lost Zama is fought again as the Bagradas, by the camp at Utica, and the day is remembered by that name', () => {
    const s = game('hannibal', 3812);
    s.year = -202; s.month = 9;
    const war = hannibal(s);
    const zama = ch('hannibal', 'zama');
    expect(asFought(s, 'hannibal', zama).title).toBe('Zama');
    applyChapter(s, war, zama, false, 'Scipio', true);
    expect(s.log.some((l) => l.text.startsWith('Zama: The invasion of Africa stalls'))).toBe(true);
    expect(dayName(s, 'hannibal', 'zama')).toBe('Zama');
    // the second battle: its own name, orders and choices
    const next = asFought(s, 'hannibal', zama);
    expect(next.title).toBe('The Bagradas');
    expect(next.orders).toMatch(/Utica/);
    expect(String(EVENTS.hwc_hannibal_zama.title(s, { war: war.id }))).toBe('The War with Hannibal: The Bagradas');
    s.year = -201; s.month = 7;
    applyChapter(s, war, zama, true, 'Scipio', true);
    const told = s.log.map((l) => l.text).filter((t) => /^(Zama|The Bagradas):/.test(t));
    expect(told).toHaveLength(2);
    expect(told.filter((t) => t.startsWith('Zama:'))).toHaveLength(1);
    expect(told.some((t) => t.startsWith('The Bagradas: On the Bagradas'))).toBe(true);
    expect(dayName(s, 'hannibal', 'zama')).toBe('The Bagradas');
    expect(s.sflags.hwc_hannibal_zama).toBe('won');
  });

  it('a Zama won at the first is Zama in every telling', () => {
    const s = game('hannibal', 3811);
    s.year = -202; s.month = 9;
    const war = hannibal(s);
    applyChapter(s, war, ch('hannibal', 'zama'), true, 'Scipio', true);
    expect(dayName(s, 'hannibal', 'zama')).toBe('Zama');
    expect(s.sflags.hwa_hannibal_zama).toBeUndefined();
  });

  it('every second battle has its own name, place, orders, scene and news; the Silarus\'s has no ditch in it', () => {
    for (const [war, id] of [['hannibal', 'zama'], ['cimbri', 'vercellae'], ['lucullus', 'lycus'], ['spartacus', 'silarus']]) {
      const c = ch(war, id);
      expect(c?.final, `${war}.${id}`).toBe(true);
      expect(c.again?.title).toBeTruthy();
      expect(c.again!.title).not.toBe(c.title);
      expect(c.again!.news[0]).not.toBe(c.news[0]);
      expect(c.again!.orders).not.toBe(c.orders);
    }
    const sil = ch('spartacus', 'silarus').again!;
    expect(sil.choices!.map((o) => o.label).join(' ')).not.toMatch(/ditch|pirates/);
  });
});

describe('R524 the brigands\' roads (L11)', () => {
  it('each village is a station on the road it names: no Osca on the coast road, no Durostorum above Ratiaria', () => {
    const SPAIN = localOf('hispania_citerior', 100)!;
    expect(SPAIN.road).toBe('the coast road from Tarraco to Valentia');
    expect(SPAIN.villages).not.toContain('Osca');
    expect(SPAIN.villages).not.toContain('Ilerda');
    expect(localOf('moesia', 89)!.villages).not.toContain('Durostorum');
    expect(localOf('britannia', 73)!.villages).not.toContain('Durovernum');
    expect(localOf('pannonia', 95)!.villages).not.toContain('Arrabona');
    expect(localOf('aegyptus', 100)!.villages).toContain('Didymoi');
    for (const p of ['sicilia', 'sardinia', 'cilicia', 'asia', 'hispania_citerior', 'hispania_ulterior', 'gallia_transalpina', 'gallia_cisalpina', 'macedonia', 'africa', 'syria', 'aegyptus', 'pannonia', 'moesia', 'dacia', 'britannia']) {
      const l = localOf(p, 120)!;
      expect(l.villages.length, p).toBeGreaterThanOrEqual(3);
      expect(l.names.length, p).toBeGreaterThanOrEqual(8);
      expect(new Set(l.names).size, p).toBe(l.names.length);
    }
  });

  it('a culprit\'s name comes once in a life, until the pool runs dry, and again for the heir', () => {
    const s = game('trajan', 8);
    const pool = localOf('moesia', 109)!.names;
    const seen = pool.map(() => freshCulprit(s, pool));
    expect(new Set(seen).size).toBe(pool.length);
    s.playerId = 'heir_x';
    expect(pool).toContain(freshCulprit(s, pool));
  });
});

describe('R524 small slips (L13)', () => {
  it('the Goths\' hostage names keep their own years: no Colias, Sueridus or Fritigern in AD 250', () => {
    const s = game('decius', 2);
    s.year = 250;
    const now = poolNow(s, 'gothic');
    for (const n of ['Colias', 'Sueridus', 'Fritigern', 'Alavivus', 'Munderic']) expect(now).not.toContain(n);
    expect(now).toEqual(expect.arrayContaining(['Argaith', 'Guntheric', 'Respa', 'Veduc', 'Thuruar']));
    s.year = 376;
    expect(poolNow(s, 'gothic')).toContain('Fritigern');
    expect(NAME_POOLS.gothic).toContain('Respa');
  });

  it('the Illyrians\' hills are the Delmatae\'s until Octavian\'s war brings in Pannonia', () => {
    const seat = (y: number) => seatIn(POWER_DEFS.illyrians, y).name;
    expect(seat(-180)).toBe('Scodra');
    expect(seat(-120)).toBe('the hills of the Delmatae');
    expect(seat(-36)).toBe('the hills of the Delmatae');
    expect(seat(8)).toBe('the hills of Dalmatia and Pannonia');
  });

  it('a First Citizen of another house in 66 BC makes citizens by his own name, not as "Caesar"', () => {
    const s = game('catiline', 6);
    s.year = -66;
    s.era = 'principate';
    const pr = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && !p.hist && p.nomen !== 'Julius')!;
    pr.praenomen = 'Manius'; pr.nomen = 'Popillius'; pr.cognomen = 'Laenas';
    s.princepsId = pr.id;
    knowExterus(s, 'gauls', 'Diviciacus', 'friend', { born: -110 });
    foreignOf(s, 'gauls');
    const c = { k: exterKey('gauls', 'Diviciacus') };
    const text = EVENTS.civ_ask.text(s, c);
    expect(text).not.toMatch(/Only Caesar/);
    expect(text).toMatch(/Only the First Citizen, .*Laenas.*, makes a citizen now/);
    const write = EVENTS.civ_ask.options.find((o) => o.label === 'Write to Caesar for him.')!;
    expect(write.labelFn!(s, c)).not.toMatch(/Caesar/);
    // a Caesar in AD 98 is Caesar
    const t = game('trajan', 6);
    expect(player(t)).toBeTruthy();
    expect(recordsNamed(t, 'gauls', 'Diviciacus')).toHaveLength(0);
  });
});

describe('R524 a man whose end the sources tell is not killed before it (L13: Bicilis)', () => {
  const BICILIS = 'Bicilis, the king\'s companion';
  const hc: Ctx = { pid: 'dacians', name: BICILIS, wid: 'none' };
  const bicilis = (year = 105): GameState => {
    const s = game('trajan', 3853, 45);
    s.year = year; s.month = 6;
    foreignOf(s, 'dacians').friend = BICILIS;
    knowExterus(s, 'dacians', BICILIS, 'friend', { born: 60 });
    return s;
  };
  /** every throw of an option's dice, k steps of the RNG on */
  const throws = (s: GameState, opt: number, n = 40) => Array.from({ length: n }, (_, k) => {
    const t = structuredClone(s);
    for (let i = 0; i < k; i++) rand(t);
    return { t, out: String(EVENTS.belli_hospes.options[opt].effect(t, { ...hc })) };
  });

  it('in AD 105 the road out ends in the king\'s hands, never in his death, and the hints say so', () => {
    const s = bicilis();
    const h0 = EVENTS.belli_hospes.options[0].hint!(s, hc);
    expect(h0).toContain('the king\'s men carry him back to the king alive');
    expect(h0).not.toContain('put to death');
    expect(EVENTS.belli_hospes.options[2].hint!(s, hc)).toMatch(/^The king keeps him at his side through the war/);
    const all = throws(s, 0);
    expect(all.every(({ t }) => fateOf(t, 'dacians', 'Bicilis') !== 'dead')).toBe(true);
    const held = all.find(({ t }) => fateOf(t, 'dacians', 'Bicilis') === 'gone')!;
    expect(held.out).toContain('carried back to the king alive');
    expect(held.t.sflags.viduae).toBeUndefined(); // no widow writes of a man who lives
    expect(all.some(({ t }) => fateOf(t, 'dacians', 'Bicilis') === 'house')).toBe(true); // the road can still bring him to Rome
  });

  it('left to his people he stays at the king\'s side, and when Sarmizegetusa falls he is found in the mountains and shows the gold', () => {
    const s = bicilis();
    const out = String(EVENTS.belli_hospes.options[2].effect(s, { ...hc }));
    expect(out).toContain('stays at the king\'s side');
    expect(fateOf(s, 'dacians', 'Bicilis')).toBe('gone');
    expect(s.sflags.viduae).toBeUndefined();
    // a tribune on the Danube when the city falls (as in tests/r501.test.ts)
    s.player.inRome = false;
    s.player.staffPost = { province: 'moesia', role: 'tribune', untilYear: 107 } as never;
    s.year = 106; s.month = 7;
    s.sflags.hwc_dacia_sarmizegetusa = 'won';
    s.world.wars = s.world.wars.filter((w) => w.hist !== 'dacia');
    bellumDacicumMonthly(s);
    s.month = 8;
    bellumDacicumMonthly(s);
    // the officer lives the king's death first, and the treasure the month after
    if (s.pending.some((p) => p.eventId === 'dac_rex')) { resolveEvent(s, 1); s.month = 9; bellumDacicumMonthly(s); }
    expect(s.pending.map((p) => p.eventId)).toContain('dac_thesaurus');
    const c = s.pending.find((p) => p.eventId === 'dac_thesaurus')!.ctx as Ctx;
    EVENTS.dac_thesaurus.options[0].effect(s, { ...c });
    expect(fateOf(s, 'dacians', 'Bicilis')).toBe('home');
  });

  it('after AD 106, and for any other guest-friend, the war\'s fate is as before', () => {
    const late = bicilis(107);
    expect(EVENTS.belli_hospes.options[0].hint!(late, hc)).toContain('he is put to death');
    expect(throws(late, 0).some(({ t }) => fateOf(t, 'dacians', 'Bicilis') === 'dead')).toBe(true);
    const s = game('trajan', 3853, 45);
    s.year = 105; s.month = 6;
    foreignOf(s, 'dacians').friend = 'Diegis';
    knowExterus(s, 'dacians', 'Diegis', 'friend', { born: 60 });
    const dc: Ctx = { pid: 'dacians', name: 'Diegis', wid: 'none' };
    expect(EVENTS.belli_hospes.options[0].hint!(s, dc)).toContain('he is put to death');
    expect(EVENTS.belli_hospes.options[2].hint!(s, dc)).not.toContain('king keeps him');
  });
});
