// R484: the chief's son on a frontier post folded into the hostage thread; dated kings' sons a Roman house can take in,
// and the day the Senate decided their going home; a dying king's court whose outcomes stay inside history.
import { idesFell } from './idesFell';
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { botMonth } from '../src/sim/bots';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { hostageMonthly, postPeoples, RAISE_COST } from '../src/engine/hostage';
import { ASK_MEMORY, KEEP_COST, PRINCE_HOME, REGII, REMEMBER, regiiMonthly } from '../src/engine/regii';
import { DEATHBEDS, REGIS, accessionRegard, deathbedKey, planOf } from '../src/engine/regisMors';
import { memoriaMonthly } from '../src/engine/memoria';
import { foreignOf, foreignView, rulerNow } from '../src/engine/foreignState';
import { exterus } from '../src/engine/exteri';
import { POWER_DEFS, bordersIn } from '../src/data/powers';
import { POWER_PEOPLE } from '../src/data/hostages';
import { PROVINCES } from '../src/data/world';
import type { GameState } from '../src/engine/types';

const game = (scenario: string, seed = 484): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Valerius', background: 'nobilis', seed, scenario });
  s.pending = [];
  idesFell(s); // history's years after 44 BC
  return s;
};
/** A senator of praetorian rank at home in Rome, in a given year. */
const senator = (scenario: string, year: number, seed = 484): GameState => {
  const s = game(scenario, seed);
  s.year = year;
  const pc = s.people[s.playerId];
  pc.senator = true;
  pc.offices.push({ office: 'praetor', year: year - 3 } as never);
  s.player.inRome = true; s.player.command = undefined; s.player.staffPost = undefined; s.player.money = 100_000;
  return s;
};
const runRegii = (s: GameState, n = 3000) => { for (let i = 0; i < n && !s.pending.length; i++) { s.stats.monthsPlayed++; regiiMonthly(s); } };
const logSince = (s: GameState, n: number) => s.log.slice(n).map((l) => l.text).join(' ');
const pct = (p: number) => `${Math.round(p * 100)}%`;
const govOf = (s: GameState) => Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId && p.senator)!;

describe('K6: a chief\'s son on a frontier post is a ward of the hostage thread', () => {
  it('only on a land frontier with a free people of chiefs at peace beyond it: never Asia, never Italy, never Spain after 19 BC', () => {
    const s = game('hannibal');
    s.world.wars = [];
    let spainFree = 0;
    for (let y = -218; y <= 400; y++) {
      s.year = y;
      expect(postPeoples(s, 'asia'), `Asia ${y}`).toEqual([]);
      expect(postPeoples(s, 'italia'), `Italia ${y}`).toEqual([]);
      for (const p of ['hispania_citerior', 'hispania_ulterior']) {
        const ids = postPeoples(s, p);
        if (y > -19) expect(ids, `${p} ${y}`).toEqual([]);
        else spainFree += ids.length;
        expect(ids, `${p} ${y}`).not.toContain('mauri'); // across the straits, not over a frontier
      }
      expect(postPeoples(s, 'gallia_transalpina'), `${y}`).not.toContain('britons');
      for (const p of Object.keys(PROVINCES)) {
        for (const id of postPeoples(s, p)) {
          expect(POWER_PEOPLE[id]?.lord, `${p} ${id} ${y}`).toBeUndefined();
          expect(bordersIn(POWER_DEFS[id], y), `${p} ${id} ${y}`).toContain(p);
        }
      }
    }
    // free Spain had its chiefs while it lasted
    expect(spainFree).toBeGreaterThan(0);
  });

  it('the old scene is gone, and the phantom hostage of the frontier ride with it', () => {
    expect(EVENTS.post_hostage).toBeUndefined();
    const src = readFileSync(join(__dirname, '../src/engine/postings.ts'), 'utf8');
    expect(src).not.toContain('chieftain\'s son as a hostage');
    expect(src).not.toContain('A chieftain of the tribes beyond');
  });

  it('on the Danube under Trajan the boy has a name of his people, and lives the ward\'s life: his record, his years, his going home', () => {
    const s = game('trajan');
    s.world.wars = []; s.player.money = 50_000; s.year = 100;
    s.player.staffPost = { governorId: govOf(s).id, province: 'pannonia', role: 'legate', untilYear: 103 };
    const ids = postPeoples(s, 'pannonia');
    expect(ids.length).toBeGreaterThan(0);
    for (let i = 0; i < 3000 && !s.pending.length; i++) hostageMonthly(s);
    const p = s.pending[0];
    expect(p?.eventId).toBe('war_hostage');
    expect(p.ctx.why).toBe('post');
    expect(p.ctx.prov).toBe('pannonia');
    expect(ids).toContain(String(p.ctx.pid));
    expect(String(p.ctx.name).length).toBeGreaterThan(1);
    const text = EVENTS.war_hostage.text(s, p.ctx);
    expect(text).toContain(String(p.ctx.name));
    expect(text).toContain('Pannonia');
    expect(text).toContain('When your post ends he goes to Rome with you');
    expect(text).not.toContain('tribes beyond');
    expect(text).not.toContain('He is twelve, speaks no Latin');
    // once a post: the flag holds until the post ends
    expect(s.flags.hostagePost).toBe(1);
    resolveEvent(s, 0);
    expect(s.player.money).toBe(50_000 - RAISE_COST);
    expect(s.sflags.hostage).toBe(String(p.ctx.name));
    expect(s.sflags.hostageWay).toBe('son');
    expect(s.sflags.hostageWhy).toBe('post');
    const x = exterus(s, String(p.ctx.pid), String(p.ctx.name));
    expect(x?.role).toBe('hostage');
    expect(x?.at).toBe('house');
    expect(x?.notes.at(-1)?.t).toContain('given for the peace on the frontier of Pannonia');
    s.player.staffPost = undefined;
    hostageMonthly(s);
    expect(s.flags.hostagePost).toBeUndefined();
    // his father's letter comes to him as to any ward
    s.year += 3;
    for (let i = 0; i < 600 && !s.pending.length; i++) hostageMonthly(s);
    expect(s.pending[0]?.eventId).toBe('hostage_letter');
    s.pending = [];
    // he goes home in his years, as a boy given for a peace and not one taken in a war
    s.year = s.flags.hostageDue!;
    hostageMonthly(s);
    expect(['hostage_friend', 'hostage_turns']).toContain(s.pending[0]?.eventId);
    expect(s.pending[0].ctx.why).toBe('post');
    expect(s.sflags.hostage).toBeUndefined();
    expect(s.sflags.hostageWhy).toBeUndefined();
    const home = EVENTS.hostage_friend.text(s, s.pending[0].ctx);
    expect(home).toContain('gave for the peace');
    expect(home).not.toContain('the boy from the war');
  });

  it('a boy is of a tribe that lies beyond his frontier: Germans beyond the Danube go by their people\'s name, Gauls by the Province\'s neighbours', () => {
    const adjs: Record<string, Set<string>> = { germans: new Set(), gauls: new Set() };
    for (const [sc, year, prov] of [['trajan', 100, 'pannonia'], ['catiline', -70, 'gallia_transalpina']] as const) {
      for (let r = 1; r <= 40; r++) {
        const s = game(sc, 600 + r);
        s.world.wars = []; s.year = year;
        s.player.staffPost = { governorId: govOf(s).id, province: prov, role: 'tribune', untilYear: year + 2 };
        for (let i = 0; i < 3000 && !s.pending.length; i++) hostageMonthly(s);
        const c = s.pending[0]?.ctx;
        if (c && (c.pid === 'germans' || c.pid === 'gauls')) adjs[String(c.pid)].add(`${prov}:${String(c.adj)}`);
      }
    }
    expect([...adjs.germans]).toEqual(['pannonia:German']);
    expect(adjs.gauls.size).toBeGreaterThan(0);
    for (const a of adjs.gauls) expect(['gallia_transalpina:Aeduan', 'gallia_transalpina:Sequanian']).toContain(a);
  });

  it('no chief\'s son beyond Spain under the emperors, beyond Asia, or beyond Italy in the war with Hannibal', () => {
    const cases: [string, number, string][] = [['nero', 74, 'hispania_citerior'], ['trajan', 105, 'hispania_citerior'], ['decius', 260, 'hispania_citerior'],
      ['diocletian', 309, 'hispania_citerior'], ['constantine', 324, 'asia'], ['hannibal', -214, 'italia'], ['hannibal', -206, 'italia']];
    for (const [sc, year, prov] of cases) {
      const s = game(sc);
      s.year = year;
      s.player.staffPost = { governorId: govOf(s).id, province: prov, role: 'legate', untilYear: year + 2 };
      for (let i = 0; i < 1500; i++) {
        delete s.flags.hostagePost;
        hostageMonthly(s);
        expect(s.pending.length, `${prov} ${year}`).toBe(0);
      }
    }
  });

  it('the consultant\'s lives that met the old scene in Spain, Italy and Sardinia meet no chief\'s son there now', () => {
    for (const [sc, bg, seed] of [['trajan', 'nobilis', 3664], ['hannibal', 'nobilis', 3611]] as const) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Valerius', background: bg, seed, scenario: sc });
      for (let m = 0; m < 12 * 40 && !s.gameOver; m++) {
        botMonth(s, 'careerist');
        for (const p of s.pending.filter((q) => q.eventId === 'war_hostage' && q.ctx.why === 'post')) {
          const prov = String(p.ctx.prov);
          expect(['asia', 'italia', 'sicilia', 'sardinia'], `${sc} ${s.year}`).not.toContain(prov);
          if (s.year > -18) expect(prov, `${sc} ${s.year}`).not.toMatch(/^hispania/);
          expect(String(p.ctx.name).length).toBeGreaterThan(1);
        }
      }
    }
  }, 120_000);

  it('the boy given for a frontier peace sends his word years later without the opening of a war that never was', () => {
    for (let r = 1; r <= 25; r++) {
      const s = game('catiline', 900 + r);
      s.year = 10;
      s.sflags.memHostage = 'friend|Cotys|thracians|Thracian|';
      s.sflags.memHostageWhy = 'post';
      s.flags.memHostageAt = s.stats.monthsPlayed - 100;
      s.flags.memHostageGen = s.player.generation;
      memoriaMonthly(s);
      const p = s.pending.find((q) => q.eventId === 'memoria_hostage_gift');
      expect(p, `seed ${r}`).toBeTruthy();
      expect(p!.ctx.why).toBe('post');
      expect(EVENTS.memoria_hostage_gift.text(s, p!.ctx)).not.toContain('in the war that brought the boy');
      expect(s.sflags.memHostageWhy).toBeUndefined();
    }
  });
});

describe('Proposal 6: kings\' sons of dated treaties in a Roman house', () => {
  it('Demetrius of Macedon comes in his years by the Senate\'s decree, goes home in 191 BC, and his father\'s court remembers how he was kept', () => {
    const s = senator('hannibal', -196);
    runRegii(s);
    const arrive = s.pending.shift()!;
    expect(arrive.eventId).toBe('regius_arrives');
    expect(arrive.ctx.id).toBe('demetrius_mac');
    const text = EVENTS.regius_arrives.text(s, arrive.ctx);
    expect(text).toContain('King Philip of Macedon');
    expect(text).toContain('Cynoscephalae');
    // the choices state their numbers, and what he will remember is told by his father's court, not a reign
    const h0 = EVENTS.regius_arrives.options[0].hint!(s, arrive.ctx);
    expect(h0).toContain(`−${KEEP_COST.toLocaleString('en-US')} denarii`);
    expect(h0).toContain(`when he goes home, a memory of 0 or more: the Macedonians' regard for you +${PRINCE_HOME.regard}`);
    expect(EVENTS.regius_arrives.options[1].hint!(s, arrive.ctx)).toContain(`below 0: regard −${-PRINCE_HOME.badRegard}`);
    EVENTS.regius_arrives.options[0].effect(s, arrive.ctx);
    expect(s.sflags.regius).toBe('demetrius_mac');
    expect(s.flags.regiusBond).toBe(1);
    // a boy of eleven runs up no debts
    s.year = -194; s.flags.regiusFrom = -196;
    for (let i = 0; i < 400; i++) { regiiMonthly(s); if (s.pending.length) { expect(s.pending[0].eventId).not.toBe('regius_debts'); s.pending = []; } }
    // not before history's year
    s.year = -192;
    for (let i = 0; i < 24; i++) regiiMonthly(s);
    expect(s.pending.length).toBe(0);
    expect(s.sflags.regius).toBe('demetrius_mac');
    // 191 BC: the House decides, and his host may speak
    s.year = -191; s.month = 0;
    regiiMonthly(s);
    const ask = s.pending.shift()!;
    expect(ask.eventId).toBe('regius_release');
    expect(EVENTS.regius_release.text(s, ask.ctx)).toContain('Thermopylae');
    const opts = EVENTS.regius_release.options;
    expect(opts.length).toBe(3);
    for (const o of opts) expect(o.hint!(s, ask.ctx)).toContain('lets him go whatever is said');
    expect(opts[0].hint!(s, ask.ctx)).toContain(`his memory of your house +${ASK_MEMORY}`);
    expect(opts[1].hint!(s, ask.ctx)).toContain(`his memory of your house −${ASK_MEMORY}`);
    const f = foreignOf(s, 'macedon');
    f.you = 10; delete f.friend;
    const n = s.log.length;
    opts[0].effect(s, ask.ctx);
    expect(s.sflags.regius).toBeUndefined();
    expect(s.sflags.regiusGone).toBeUndefined(); // he never reigns, and holds no other prince back
    expect(foreignOf(s, 'macedon').you).toBe(10 + PRINCE_HOME.regard);
    expect(foreignOf(s, 'macedon').friend).toBe('Demetrius');
    expect(exterus(s, 'macedon', 'Demetrius')?.at).toBeUndefined();
    expect(logSince(s, n)).toContain('Demetrius leaves your house');
    // his embassy of 183 BC, and his death in 180 BC
    s.year = -183;
    const n2 = s.log.length;
    regiiMonthly(s);
    expect(logSince(s, n2)).toContain('his father\'s envoy');
    s.year = -180;
    const n3 = s.log.length;
    regiiMonthly(s);
    expect(logSince(s, n3)).toContain('put to death');
    expect(logSince(s, n3)).toContain('he was your guest-friend there');
    expect(foreignOf(s, 'macedon').friend).toBeUndefined();
    expect(exterus(s, 'macedon', 'Demetrius')?.at).toBe('dead');
    expect(s.sflags.regiusFate).toBeUndefined();
  });

  it('a Demetrius kept coldly and spoken against goes home with no love for the house that kept him', () => {
    const s = senator('hannibal', -193);
    s.sflags.regius = 'demetrius_mac'; s.flags.regiusFrom = -196; s.flags.regiusBond = 0; s.flags.regiusStage = 2;
    s.year = -191; s.month = 0;
    regiiMonthly(s);
    const ask = s.pending.shift()!;
    expect(ask.eventId).toBe('regius_release');
    const f = foreignOf(s, 'macedon');
    f.you = 10; delete f.friend;
    EVENTS.regius_release.options[1].effect(s, ask.ctx);
    expect(foreignOf(s, 'macedon').you).toBe(10 + PRINCE_HOME.badRegard);
    expect(foreignOf(s, 'macedon').friend).toBeUndefined();
    s.year = -180;
    const n = s.log.length;
    regiiMonthly(s);
    expect(logSince(s, n)).toContain('put to death');
    expect(logSince(s, n)).not.toContain('lost its friend');
  });

  it('a host away from the House hears the decision, and the prince goes home in its year all the same', () => {
    const s = senator('hannibal', -193);
    s.sflags.regius = 'demetrius_mac'; s.flags.regiusFrom = -196; s.flags.regiusBond = 1; s.flags.regiusStage = 2;
    s.player.inRome = false;
    s.year = -191; s.month = 0;
    const n = s.log.length;
    regiiMonthly(s);
    expect(s.pending.length).toBe(0);
    expect(s.sflags.regius).toBeUndefined();
    expect(logSince(s, n)).toContain('The Senate has voted to send Demetrius home, while you were away from the House');
  });

  it('Tigranes comes by Caesar\'s word in 30–22 BC, goes home in 20 BC with Tiberius, and reigns remembering how he was kept', () => {
    for (const warm of [true, false]) {
      const s = senator('catiline', -29);
      s.sflags.regiiDone = 'juba';
      // R536: Caesar's word needs a Caesar (Octavian, master of Rome since Alexandria fell)
      const oct = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId && p.familyId !== s.playerFamilyId && !p.hist)!;
      oct.hist = 'octavian'; s.era = 'principate'; s.princepsId = oct.id;
      runRegii(s);
      const arrive = s.pending.shift()!;
      expect(arrive.eventId).toBe('regius_arrives');
      expect(arrive.ctx.id).toBe('tigranes');
      expect(EVENTS.regius_arrives.text(s, arrive.ctx)).toContain('Artavasdes');
      expect(EVENTS.regius_arrives.options[0].hint!(s, arrive.ctx)).toContain(`when he reigns, a memory of 0 or more: the Armenians' regard for you +${REMEMBER.regard}`);
      EVENTS.regius_arrives.options[warm ? 0 : 1].effect(s, arrive.ctx);
      if (!warm) s.flags.regiusBond = -2; // a guardian who reported his debts
      s.year = -21;
      for (let i = 0; i < 24; i++) { regiiMonthly(s); s.pending = []; }
      expect(s.sflags.regius).toBe('tigranes');
      s.year = -20;
      const n = s.log.length;
      regiiMonthly(s);
      expect(logSince(s, n)).toContain('Tiberius takes him east');
      expect(s.sflags.regiusGone).toBe('tigranes');
      expect(rulerNow(s, 'armenia')).toBe('Tigranes III');
      const f = foreignOf(s, 'armenia');
      f.you = 0; delete f.friend;
      regiiMonthly(s);
      expect(foreignView(s, 'armenia')?.you).toBe(warm ? REMEMBER.regard : REMEMBER.badRegard);
      expect(s.sflags.memRex).toBe(`tigranes|${warm ? 'good' : 'bad'}`);
      if (warm) {
        expect(foreignView(s, 'armenia')?.friend).toBe('King Tigranes III');
        s.pending = [];
        memoriaMonthly(s);
        const p = s.pending.find((q) => q.eventId === 'memoria_rex');
        expect(p?.ctx.id).toBe('tigranes');
        expect(EVENTS.memoria_rex.text(s, p!.ctx)).toMatch(/Tiberius set the diadem|Ten years I waited/);
      }
    }
  });

  it('Antiochus is exchanged for his nephew in 178 BC with his host\'s word, and reigns from 175 BC remembering it', () => {
    const s = senator('hannibal', -180);
    s.sflags.regius = 'antiochus'; s.flags.regiusFrom = -186; s.flags.regiusBond = 0; s.flags.regiusStage = 2;
    s.year = -178; s.month = 0;
    regiiMonthly(s);
    const ask = s.pending.shift()!;
    expect(ask.eventId).toBe('regius_release');
    expect(EVENTS.regius_release.text(s, ask.ctx)).toContain('his son Demetrius');
    EVENTS.regius_release.options[0].effect(s, ask.ctx);
    expect(s.flags.regiusBond).toBe(ASK_MEMORY);
    expect(s.sflags.regiusGone).toBe('antiochus');
    s.year = -175;
    expect(rulerNow(s, 'seleucids')).toBe('Antiochus IV');
    const f = foreignOf(s, 'seleucids');
    f.you = 0; delete f.friend;
    regiiMonthly(s);
    expect(foreignView(s, 'seleucids')?.you).toBe(REMEMBER.regard);
  });

  it('Demetrius of Syria asks the House to let him go in 163 BC and is refused whatever his host says; his flight follows in 162 BC', () => {
    const s = senator('hannibal', -165);
    s.sflags.regius = 'demetrius'; s.flags.regiusFrom = -176; s.flags.regiusBond = 0; s.flags.regiusStage = 2;
    s.year = -163; s.month = 0;
    regiiMonthly(s);
    const ask = s.pending.shift()!;
    expect(ask.eventId).toBe('regius_release');
    for (const o of EVENTS.regius_release.options) expect(o.hint!(s, ask.ctx)).toContain('keeps him whatever is said');
    expect(EVENTS.regius_release.options[0].hint!(s, ask.ctx)).toContain('Standing with the Optimates −2');
    expect(EVENTS.regius_release.options[0].effect(s, ask.ctx)).toContain('a boy on the throne of Syria suits Rome better');
    expect(s.sflags.regius).toBe('demetrius');
    expect(s.flags.regiusBond).toBe(ASK_MEMORY);
    s.year = -162;
    regiiMonthly(s);
    expect(s.pending[0]?.eventId).toBe('regius_plot');
  });

  it('every dated prince has a window a senator can reach, and the House\'s answers are history\'s', () => {
    for (const d of REGII) {
      expect(d.from, d.id).toBeLessThan(d.to - 1);
      if (d.ask) expect(d.ask.year, d.id).toBeLessThanOrEqual(d.to);
    }
    const asks = Object.fromEntries(REGII.filter((d) => d.ask).map((d) => [d.id, d.ask!.granted]));
    expect(asks).toEqual({ antiochus: true, demetrius: false, demetrius_mac: true });
  });
});

describe('K8: a dying king\'s court whose outcomes stay inside history', () => {
  /** What history did, which every line must tell, and what it never did. */
  const TRUE: Record<string, string> = {
    Antigonus: 'Perseus is crowned', Lysias: 'takes the city from him by force', Agathocles: 'tear Agathocles and his kin apart in the stadium',
    Pothinus: 'Pothinus keeps the boy', Hyrcanus: 'gives Aristobulus the crown', Antipas: 'the lesser name of ethnarch',
    // Micipsa's heir is Adherbal and Jugurtha the side (R504, consultant review 37: Adherbal held Cirta 118–112 BC)
    Jugurtha: 'Adherbal is beaten in the field and flees to Rome', Musa: 'Musa rules beside her son', Hormizd: 'throw Hormizd into a fortress in chains',
  };
  const FALSE = ['dares not touch him', 'holds his share', 'must treat with him', 'holds Alexandria for the boy king', 'the soldiers take his pay',
    'Lysias\' friends are put out of the palace', 'slips through their net', 'comes through it'];
  const sides = DEATHBEDS.filter((e) => e.side);

  it('every side the house can stand with is told as history has it, in both of the house\'s fortunes', () => {
    expect(sides.map((e) => e.side!.name).sort()).toEqual(Object.keys(TRUE).sort());
    for (const e of sides) {
      const seen = new Set<string>();
      for (let r = 1; r <= 60; r++) {
        const s = game('hannibal', 700 + r);
        s.year = planOf(e)!.T;
        s.sflags[`rmSide_${e.power}`] = deathbedKey(e);
        const f = foreignOf(s, e.power);
        f.you = 60; f.friend = 'Leonnatus';
        const out = accessionRegard(s, POWER_DEFS[e.power], e.heir, e.king, 60, false)!;
        expect(out, e.side!.name).toBeTruthy();
        expect(out.line, e.side!.name).toContain(TRUE[e.side!.name]);
        for (const bad of FALSE) expect(out.line, `${e.side!.name}: ${bad}`).not.toContain(bad);
        if (out.you === 60 + REGIS.backWin) { seen.add('forgiven'); expect(f.friend).toBe('Leonnatus'); expect(out.line).toContain('rises from 60 to 70'); }
        else {
          expect(out.you).toBe(30);
          expect(out.line).toContain('falls from 60 to 30');
          seen.add(f.friend ? 'marked' : 'friend lost');
          if (!f.friend) { expect(out.line).toContain('Leonnatus'); expect(exterus(s, e.power, 'Leonnatus')?.at).toBe('gone'); }
        }
      }
      expect([...seen].sort(), e.side!.name).toEqual(['forgiven', 'friend lost', 'marked']);
    }
  });

  it('no word of a side contradicts history, wherever it is told', () => {
    for (const e of sides) {
      const sd = e.side!;
      for (const t of [sd.then, sd.spared, sd.marked, sd.down, sd.who, ...(sd.alt ?? []).map((a) => a[1])]) for (const bad of FALSE) expect(t, `${sd.name}: ${bad}`).not.toContain(bad);
      expect(sd.then, sd.name).toContain(TRUE[sd.name]);
    }
  });

  it('the stand states its cost, its odds and what is at stake for the house and its friend', () => {
    for (const e of sides) {
      const s = game('hannibal', 488);
      s.year = planOf(e)!.L;
      const f = foreignOf(s, e.power);
      f.you = 60;
      const c = { pid: e.power, k: deathbedKey(e), king: e.king, heir: e.heir, friend: 'Leonnatus', T: planOf(e)!.T, gift: 1000, old: 0 };
      const h = EVENTS.regis_mors.options[1].hint!(s, c);
      expect(h).toContain('Costs 1,000 denarii');
      expect(h).toContain('Your gold will not decide who rules');
      expect(h).toContain(`${pct(e.side!.p)}: it forgives your house`);
      expect(h).toContain(`rises +${REGIS.backWin} (60 → 70)`);
      expect(h).toContain('halves (to 30)');
      expect(h).toContain(`${pct(e.side!.fall)} that Leonnatus loses his place at court`);
    }
  });

  it('a friend who is the side\'s own man goes the way history took him: Agathocles dies whatever the house\'s fortune', () => {
    const e = sides.find((x) => x.side!.name === 'Agathocles')!;
    const s0 = game('hannibal', 489);
    s0.year = planOf(e)!.L;
    foreignOf(s0, e.power).you = 60;
    const c = { pid: e.power, k: deathbedKey(e), king: e.king, heir: e.heir, friend: 'Agathocles', T: planOf(e)!.T, gift: 1000, old: 0 };
    expect(EVENTS.regis_mors.text(s0, c)).toContain('Agathocles asks whether your house will stand with him: he and Sosibius mean to rule for the boy themselves.');
    expect(EVENTS.regis_mors.options[1].hint!(s0, c)).toContain('Either way Agathocles has staked his life on it');
    const fortunes = new Set<number>();
    for (let r = 1; r <= 30; r++) {
      const s = game('hannibal', 800 + r);
      s.year = planOf(e)!.T;
      s.sflags[`rmSide_${e.power}`] = deathbedKey(e);
      const f = foreignOf(s, e.power);
      f.you = 60; f.friend = 'Agathocles';
      const out = accessionRegard(s, POWER_DEFS[e.power], e.heir, e.king, 60, false)!;
      fortunes.add(out.you);
      expect(f.friend).toBeUndefined();
      expect(exterus(s, e.power, 'Agathocles')?.at).toBe('dead');
      expect(out.line).toContain('Agathocles was your house\'s friend at that court, and it has none now');
    }
    expect([...fortunes].sort()).toEqual([30, 70]);
  });
});
