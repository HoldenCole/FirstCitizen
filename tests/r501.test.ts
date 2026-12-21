// R501: one record for every man abroad (consultant review 37, L3, L4, L11, the L13 title slip and proposal 3). The
// friendship's end is the man's fate in the house's record, and every reader respects it (engine/belliReditus.ts,
// senectus.ts, bellumDacicum.ts, vicinus.ts); a god the house keeps already never comes twice (deusHospitis.ts); the
// governor condemned and sent away has his parting where his sentence put him (vicinus.ts); and the refugee in your
// house and the widow of the friend who died for Rome have their own scenes (profugi.ts).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import type { GameState } from '../src/engine/types';
import { rand } from '../src/engine/rng';
import { player } from '../src/engine/util';
import { foreignOf, foreignView } from '../src/engine/foreignState';
import { bareName, exterKey, exterus, fateExterus, fateOf, knowExterus, recordsNamed } from '../src/engine/exteri';
import { senectusMonthly, bornOf, diesOf } from '../src/engine/senectus';
import { bellumDacicumMonthly } from '../src/engine/bellumDacicum';
import { DEUS, GODS, OWN_SHORTS, deusMonthly, freshGodIndex, keptGod, ownChoices } from '../src/engine/deusHospitis';
import { VIC_PART_WAIT, exileWhere, fatherDead, vicinusMonthly } from '../src/engine/vicinus';
import { PROFUGI, REFUGE_NOTE, profugiMonthly } from '../src/engine/profugi';
import { rel } from '../src/engine/religionState';

type Ctx = Record<string, string | number>;
const BICILIS = 'Bicilis, the king\'s companion';
const game = (sc: string, seed = 5, startAge = 40): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: sc, startAge } as never);
  s.pending = [];
  s.world.wars = [];
  s.player.money = 100_000;
  rel(s).cults = rel(s).cults.filter((k) => k !== 'christ');
  for (const f of Object.values(s.foreign ?? {})) delete f.friend;
  return s;
};
/** Run an option's effect on copies of the state, the RNG moved on a step at a time, until `want` holds; the copy. */
function until(s: GameState, ev: string, opt: number, c: Ctx, want: (t: GameState, out: string) => boolean): { t: GameState; out: string } {
  for (let k = 0; k < 80; k++) {
    const t = structuredClone(s);
    for (let i = 0; i < k; i++) rand(t);
    const out = String(EVENTS[ev].options[opt].effect(t, { ...c }));
    if (want(t, out)) return { t, out };
  }
  throw new Error(`no outcome of ${ev}[${opt}] in 80 tries`);
}
const logged = (s: GameState, re: RegExp) => s.log.filter((l) => re.test(l.text));
const pendingIds = (s: GameState) => s.pending.map((p) => p.eventId);

/** Bicilis, the house's guest-friend among the Dacians (the label a scene in Rome gave him), in AD 105. */
function bicilisFriend(seed = 3763): GameState {
  const s = game('trajan', seed, 45);
  s.year = 105; s.month = 6;
  foreignOf(s, 'dacians').friend = BICILIS;
  knowExterus(s, 'dacians', BICILIS, 'friend', { born: 60 });
  return s;
}
const hospesCtx: Ctx = { pid: 'dacians', name: BICILIS, wid: 'none' };
/** The treasure's month: Sarmizegetusa fallen in July of AD 106, the treasure's day in August. */
function treasureMonth(s: GameState): void {
  s.year = 106; s.month = 7;
  s.sflags.hwc_dacia_sarmizegetusa = 'won';
  s.world.wars = s.world.wars.filter((w) => w.hist !== 'dacia');
  bellumDacicumMonthly(s);
  s.month = 8;
  bellumDacicumMonthly(s);
}

describe('R501 L3: the friend who fled to your house (Bicilis, seed 3763)', () => {
  it('the scene names him by his own name, and the record says he lives under your roof, with his son', () => {
    const s = bicilisFriend();
    expect(EVENTS.belli_hospes.title(s, hospesCtx)).toBe('Bicilis and the War');
    const { t, out } = until(s, 'belli_hospes', 0, hospesCtx, (x) => fateOf(x, 'dacians', 'Bicilis') === 'house');
    const x = exterus(t, 'dacians', BICILIS)!;
    expect(x.at).toBe('house');
    expect(x.notes.some((n) => n.t === REFUGE_NOTE)).toBe(true);
    expect(foreignView(t, 'dacians')?.friend).toBeUndefined();
    // his son came with him, a record of his own under your roof
    const son = Object.values(t.exteri!).find((y) => y.of === exterKey('dacians', BICILIS));
    expect(son?.at).toBe('house');
    expect(out).toContain(`his son ${son!.name}`);
    expect(out).not.toContain('companion');
  });

  it('when Sarmizegetusa falls he is not taken in the mountains: Caesar\'s freedman comes to your door, with odds on his life', () => {
    const { t: s } = until(bicilisFriend(), 'belli_hospes', 0, hospesCtx, (x) => fateOf(x, 'dacians', 'Bicilis') === 'house');
    treasureMonth(s);
    expect(pendingIds(s)).toContain('dac_bicilis');
    expect(pendingIds(s)).not.toContain('dac_thesaurus');
    const ev = EVENTS.dac_bicilis;
    const c = s.pending.find((p) => p.eventId === 'dac_bicilis')!.ctx as Ctx;
    expect(ev.text(s, c)).toMatch(/Caesar/);
    expect(ev.text(s, c)).toMatch(/under your roof/);
    for (const o of ev.options) expect(o.hint!(s, c)).toMatch(/\d+%/);
    // asked for, he lives and stays under your roof; given to the questioners, he dies, and his record says so
    const lives = until(s, 'dac_bicilis', 0, c, (x) => fateOf(x, 'dacians', 'Bicilis') === 'house');
    expect(lives.out).toMatch(/back at your table/);
    const dies = until(s, 'dac_bicilis', 0, c, (x) => fateOf(x, 'dacians', 'Bicilis') === 'dead');
    expect(recordsNamed(dies.t, 'dacians', 'Bicilis').every((y) => y.at === 'dead')).toBe(true);
    const sworn = until(s, 'dac_bicilis', 2, c, (x) => fateOf(x, 'dacians', 'Bicilis') === 'house');
    expect(sworn.out).toMatch(/another of the king's men/);
    // the treasure's day is settled: no prisoner scene follows
    s.pending = []; s.month = 9;
    bellumDacicumMonthly(s);
    expect(pendingIds(s)).toEqual([]);
  });

  it('in his old age he dies in your house in Rome, not at Sarmizegetusa', () => {
    const { t: s } = until(bicilisFriend(), 'belli_hospes', 0, hospesCtx, (x) => fateOf(x, 'dacians', 'Bicilis') === 'house');
    const x = exterus(s, 'dacians', BICILIS)!;
    s.year = diesOf(x); s.month = 0;
    senectusMonthly(s);
    expect(x.at).toBe('dead');
    expect(logged(s, /Bicilis of the Dacians, who fled to your house from Rome's war on his people in AD 105, dies in your house in Rome/)).toHaveLength(1);
    expect(logged(s, /Word comes from .* that Bicilis/)).toEqual([]);
    expect(s.year - bornOf(x)).toBeGreaterThan(50);
  });
});

describe('R501 L3: the dead do not come back', () => {
  it('Bicilis dead before the war\'s end: another prisoner shows the place, in a line, and no scene says he was taken', () => {
    // the war itself no longer kills him before AD 106, when the sources tell his end (Round 524); a death by any other
    // road (here, a fever in the winter of AD 105) is the case this guards
    const dead = bicilisFriend();
    fateExterus(dead, 'dacians', BICILIS, 'friend', 'dead', 'died of a fever in the winter of AD 105');
    expect(exterus(dead, 'dacians', BICILIS)!.notes.at(-1)!.t).toMatch(/died of a fever/);
    // a tribune on the Danube when the city falls
    player(dead).exiled = false;
    dead.player.inRome = false;
    dead.player.staffPost = { province: 'moesia', role: 'tribune', untilYear: 107 } as never;
    treasureMonth(dead);
    expect(pendingIds(dead)).not.toContain('dac_thesaurus');
    expect(pendingIds(dead)).not.toContain('dac_bicilis');
    expect(logged(dead, /Another of the king's men, taken in the mountains, shows Caesar's engineers/)).toHaveLength(1);
    expect(dead.flags.dac_thesaurus).toBe(106);
  });

  it('a friend alive at home still meets the officer as before, and what he does is written to his one record', () => {
    const s = bicilisFriend();
    s.player.inRome = false;
    s.player.staffPost = { province: 'moesia', role: 'tribune', untilYear: 107 } as never;
    delete s.exteri![exterKey('dacians', BICILIS)];
    treasureMonth(s);
    // the officer lives the king's death first, and the treasure the month after
    if (pendingIds(s).includes('dac_rex')) { resolveEvent(s, 1); s.month = 9; bellumDacicumMonthly(s); }
    expect(pendingIds(s)).toContain('dac_thesaurus');
    s.pending = s.pending.filter((p) => p.eventId === 'dac_thesaurus');
    resolveEvent(s, 0);
    const xs = recordsNamed(s, 'dacians', 'Bicilis');
    expect(xs).toHaveLength(1);
    expect(xs[0]).toBe(exterus(s, 'dacians', BICILIS));
    expect(xs[0].notes.at(-1)!.t).toMatch(/Sargetia|wrong valleys/);
  });

  it('a friend put to death by his own people never dies again of old age, and his widow writes instead', () => {
    const s = game('nero', 7, 45);
    s.year = 55;
    foreignOf(s, 'parthia').friend = 'Carenes';
    knowExterus(s, 'parthia', 'Carenes', 'friend', { born: 15 });
    const c: Ctx = { pid: 'parthia', name: 'Carenes', wid: 'none' };
    EVENTS.belli_hospes.options[2].effect(s, c);
    const x = exterus(s, 'parthia', 'Carenes')!;
    expect(x.at).toBe('dead');
    // the widow's letter comes a few months on
    let got: Ctx | undefined;
    for (let m = 0; m < PROFUGI.viduaTo + 2 && !got; m++) {
      s.month++; if (s.month > 11) { s.month = 0; s.year++; }
      profugiMonthly(s);
      got = s.pending.find((p) => p.eventId === 'vidua_litterae')?.ctx as Ctx | undefined;
    }
    expect(got).toBeDefined();
    expect(EVENTS.vidua_litterae.title(s, got!)).toBe('Carenes\'s Widow');
    for (const o of EVENTS.vidua_litterae.options) expect(o.hint!(s, got!)).toMatch(/\d+%/);
    s.pending = [];
    // his old age comes and goes: no word of his death, no letter from him
    s.year = diesOf(x) + 1; s.month = 0;
    senectusMonthly(s);
    expect(logged(s, /Carenes.*old age/)).toEqual([]);
    expect(pendingIds(s).filter((id) => id.startsWith('amicus_'))).toEqual([]);
  });

  it('the widow\'s son raised in your house goes home a man ten years on, Rome\'s friend or his father\'s avenger', () => {
    const s = game('nero', 8, 45);
    s.year = 55;
    knowExterus(s, 'parthia', 'Vologases the Younger', 'friend', { at: 'dead' });
    // a boy of nine (born AD 46): a man of seventeen by AD 63, so the ten years or so decide when he goes (Round 524 waits
    // for his seventeenth year, and a younger boy would go later)
    s.sflags.viduae = `parthia~${exterKey('parthia', 'Vologases the Younger')}~Orodes~0~~46`;
    profugiMonthly(s);
    const c = s.pending.find((p) => p.eventId === 'vidua_litterae')!.ctx as Ctx;
    resolveEvent(s, 1);
    expect(exterus(s, 'parthia', 'Orodes')?.at).toBe('house');
    let grown: Ctx | undefined;
    for (let m = 0; m < PROFUGI.grownTo + 2 && !grown; m++) {
      s.month++; if (s.month > 11) { s.month = 0; s.year++; }
      profugiMonthly(s);
      grown = s.pending.find((p) => p.eventId === 'vidua_filius')?.ctx as Ctx | undefined;
    }
    expect(grown).toBeDefined();
    expect(String(c.son)).toBe('Orodes');
    expect(exterus(s, 'parthia', 'Orodes')?.at).toBeUndefined(); // he went home
    const t = EVENTS.vidua_filius.text(s, grown!);
    expect(t).toMatch(/grew up in your house/);
    expect(t).toMatch(Number(grown!.friend) ? /a friend of Rome/ : /hate Rome most/);
  });

  it('a boy raised in your house whose father is dead is sent for by his kinsmen: no letter from the dead', () => {
    const s = game('catiline', 4, 45);
    s.year = -60;
    knowExterus(s, 'parthia', 'Orobazus', 'go', { at: 'dead', note: 'was put to death by his own people as a friend of Rome' });
    const key = exterKey('parthia', 'Deudorix');
    knowExterus(s, 'parthia', 'Deudorix', 'boy', { at: 'house', of: exterKey('parthia', 'Orobazus'), born: s.year - 19 });
    s.sflags.vicBoy = key;
    vicinusMonthly(s);
    const pe = s.pending.find((p) => p.eventId === 'vicinus_boy_home')!;
    expect(pe).toBeDefined();
    expect(fatherDead(s, pe.ctx as Ctx)).toBe(true);
    const text = EVENTS.vicinus_boy_home.text(s, pe.ctx);
    expect(text).toMatch(/Orobazus is dead/);
    expect(text).not.toMatch(/from Orobazus|his father wants him home/);
    expect(EVENTS.vicinus_boy_home.options[1].labelFn!(s, pe.ctx)).toMatch(/^Ask his kinsmen/);
  });
});

describe('R501: the refugee in your house', () => {
  it('his son grows up beside yours, and his people ask for him back once the war is over, with the odds stated', () => {
    const s = game('nero', 9, 45);
    s.year = 55;
    foreignOf(s, 'germans').friend = 'Segimundus';
    knowExterus(s, 'germans', 'Segimundus', 'friend', { born: 10 });
    const { t } = until(s, 'belli_hospes', 0, { pid: 'germans', name: 'Segimundus', wid: 'none' }, (x) => fateOf(x, 'germans', 'Segimundus') === 'house');
    let filius: Ctx | undefined;
    for (let m = 0; m < PROFUGI.filiusAfter + 2 && !filius; m++) {
      t.month++; if (t.month > 11) { t.month = 0; t.year++; }
      profugiMonthly(t);
      filius = t.pending.find((p) => p.eventId === 'profugus_filius')?.ctx as Ctx | undefined;
    }
    expect(filius).toBeDefined();
    expect(EVENTS.profugus_filius.text(t, filius!)).toMatch(/Segimundus/);
    resolveEvent(t, 0);
    const son = exterus(t, 'germans', String(filius!.son))!;
    expect(son.notes.some((n) => /taught with the children of your house/.test(n.t))).toBe(true);
    let reditus: Ctx | undefined;
    for (let m = 0; m < 400 && !reditus; m++) {
      t.month++; if (t.month > 11) { t.month = 0; t.year++; }
      profugiMonthly(t);
      reditus = t.pending.find((p) => p.eventId === 'profugus_reditus')?.ctx as Ctx | undefined;
    }
    expect(reditus).toBeDefined();
    const ev = EVENTS.profugus_reditus;
    expect(ev.text(t, reditus!)).toMatch(/asks for Segimundus back/);
    expect(ev.options[0].hint!(t, reditus!)).toMatch(/\d+%.*\d+%/);
    // kept in Rome: he lives on under your roof
    resolveEvent(t, 2);
    expect(exterus(t, 'germans', 'Segimundus')?.at).toBe('house');
  });

  it('sent home and driven out again by the next war, he comes back with the same son; dead, his widow writes of that son', () => {
    const s = game('nero', 10, 45);
    s.year = 55;
    foreignOf(s, 'germans').friend = 'Segimundus';
    knowExterus(s, 'germans', 'Segimundus', 'friend', { born: 10 });
    const c: Ctx = { pid: 'germans', name: 'Segimundus', wid: 'none' };
    const { t, out } = until(s, 'belli_hospes', 0, c, (x) => fateOf(x, 'germans', 'Segimundus') === 'house');
    const son = String(/his son (\w+)/.exec(out)![1]);
    // the envoys' scene sends him home, and his son with him
    fateExterus(t, 'germans', 'Segimundus', 'friend', 'home', 'went home from your house Rome\'s friend');
    fateExterus(t, 'germans', son, 'boy', 'home', 'went home with his father');
    foreignOf(t, 'germans').friend = 'Segimundus';
    t.year += 6;
    const n0 = Object.keys(t.exteri!).length;
    const again = until(t, 'belli_hospes', 0, c, (x) => fateOf(x, 'germans', 'Segimundus') === 'house');
    expect(again.out).toContain(`his son ${son}`);
    expect(Object.keys(again.t.exteri!).length).toBe(n0); // no second son made up
    expect(exterus(again.t, 'germans', son)?.at).toBe('house');
    // no boyhood scene a second time
    for (let m = 0; m < PROFUGI.filiusAfter + 2; m++) {
      again.t.month++; if (again.t.month > 11) { again.t.month = 0; again.t.year++; }
      profugiMonthly(again.t);
      expect(pendingIds(again.t)).not.toContain('profugus_filius');
      again.t.pending = [];
    }
    // taken on the road instead, his widow writes of the son the house knows, a boy of 10, and gives his own age
    exterus(t, 'germans', son)!.born = t.year - 10;
    const d = until(t, 'belli_hospes', 0, c, (x) => fateOf(x, 'germans', 'Segimundus') === 'dead').t;
    let got: Ctx | undefined;
    for (let m = 0; m < PROFUGI.viduaTo + 2 && !got; m++) {
      d.month++; if (d.month > 11) { d.month = 0; d.year++; }
      profugiMonthly(d);
      got = d.pending.find((p) => p.eventId === 'vidua_litterae')?.ctx as Ctx | undefined;
    }
    expect(String(got!.son)).toBe(son);
    expect(Number(got!.age)).toBe(d.year - exterus(d, 'germans', son)!.born!);
    // a son who is a man already: no letter asks for him
    exterus(t, 'germans', son)!.born = t.year - 20;
    const e = until(t, 'belli_hospes', 0, c, (x) => fateOf(x, 'germans', 'Segimundus') === 'dead').t;
    expect(e.sflags.viduae ?? '').toBe(t.sflags.viduae ?? '');
  });

  it('a boy of his raised in your house is there when he flees to you, and no one sends for the boy while he stays', () => {
    const s = game('catiline', 4, 45);
    s.year = -60;
    foreignOf(s, 'parthia').friend = 'Orobazus';
    knowExterus(s, 'parthia', 'Orobazus', 'friend', { born: -100 });
    const key = exterKey('parthia', 'Deudorix');
    knowExterus(s, 'parthia', 'Deudorix', 'boy', { at: 'house', of: exterKey('parthia', 'Orobazus'), born: s.year - 19 });
    s.sflags.vicBoy = key;
    const { t, out } = until(s, 'belli_hospes', 0, { pid: 'parthia', name: 'Orobazus', wid: 'none' }, (x) => fateOf(x, 'parthia', 'Orobazus') === 'house');
    expect(out).toContain('beside his son Deudorix, who lives under your roof already');
    vicinusMonthly(t);
    expect(pendingIds(t)).not.toContain('vicinus_boy_home');
    // once his father is home again, his kinsmen send for him as before
    knowExterus(t, 'parthia', 'Orobazus', 'friend', { at: 'home' });
    vicinusMonthly(t);
    expect(pendingIds(t)).toContain('vicinus_boy_home');
  });
});

describe('R501 L4: the same god twice', () => {
  // the Bosporan kingdom stands from 63 BC, free Gaul until 51 BC
  const deusGame = (year = -40) => { const s = game('gracchi', 5, 30); s.year = year; return s; };
  /** A friend of `years` standing at a court, his record made (of: his father's key). */
  function friend(s: GameState, pid: string, name: string, of?: string, years = 10): void {
    foreignOf(s, pid).friend = name;
    foreignOf(s, pid).you = 10;
    knowExterus(s, pid, name, 'friend', { born: s.year - 40, ...(of ? { of } : {}) });
    exterus(s, pid, name)!.since = s.year - years;
  }
  const queue = (s: GameState) => { for (let i = 0; i < 4000 && !s.pending.some((p) => p.eventId.startsWith('deus_')); i++) deusMonthly(s); return s.pending.find((p) => p.eventId.startsWith('deus_')); };

  it('the heir whose father sent the gold Aphrodite sends something of his own, and asks after his father\'s god', () => {
    const s = deusGame();
    knowExterus(s, 'bosporus', 'Leucon', 'friend', { at: 'dead' });
    exterus(s, 'bosporus', 'Leucon')!.deus = { short: 'the gold Aphrodite', where: 'home' };
    friend(s, 'bosporus', 'Paerisades', exterKey('bosporus', 'Leucon'));
    expect(keptGod(s, 'the gold Aphrodite')).toBeDefined();
    expect(freshGodIndex(s, 'bosporus', false)).toBe(-1);
    const pe = queue(s)!;
    expect(pe.eventId).toBe('deus_heres');
    const ev = EVENTS.deus_heres;
    const text = ev.text(s, pe.ctx);
    expect(text).toMatch(/father sent your house the gold Aphrodite|father sent your house the gold Aphrodite long ago/);
    expect(text).toMatch(/salted sturgeon/);
    expect(ev.options[1].labelFn!(s, pe.ctx)).toBe('Write that his father\'s gold Aphrodite still stands in your household shrine.');
    const you0 = foreignView(s, 'bosporus')!.you!;
    s.pending = [pe];
    resolveEvent(s, 1);
    expect(foreignView(s, 'bosporus')!.you).toBe(you0 + DEUS.answerRegard);
    expect(exterus(s, 'bosporus', 'Paerisades')!.deus).toEqual({ short: 'the salt sturgeon', where: 'thanks' });
    // nothing more from him, and the god is still counted once
    s.pending = [];
    for (let i = 0; i < 3000; i++) deusMonthly(s);
    expect(s.pending).toEqual([]);
  });

  it('a friend of the same people sends the god the house lacks, then his own gift; a god put away is set up at last', () => {
    const s = deusGame(-130);
    knowExterus(s, 'gauls', 'Diviciacus', 'friend', { at: 'dead' });
    exterus(s, 'gauls', 'Diviciacus')!.deus = { short: 'the bronze Mercury', where: 'kept' };
    friend(s, 'gauls', 'Litaviccus', exterKey('gauls', 'Diviciacus'));
    const pe = queue(s)!;
    expect(pe.eventId).toBe('deus_hospitis');
    expect(GODS.gauls[Number(pe.ctx.gi)].short).toBe('the mistletoe');
    // his son, a friend in turn: both gods kept, his own gift, and his grandfather's Mercury out of its chest
    s.pending = []; s.flags.deusAt = -1e6;
    exterus(s, 'gauls', 'Litaviccus')!.deus = { short: 'the mistletoe', where: 'home' };
    exterus(s, 'gauls', 'Litaviccus')!.at = 'dead';
    delete foreignOf(s, 'gauls').friend;
    friend(s, 'gauls', 'Eporedorix', exterKey('gauls', 'Diviciacus'));
    const own = queue(s)!;
    expect(own.eventId).toBe('deus_heres');
    expect(EVENTS.deus_heres.options[1].labelFn!(s, own.ctx)).toMatch(/out of its chest/);
    s.pending = [own];
    resolveEvent(s, 1);
    expect(exterus(s, 'gauls', 'Diviciacus')!.deus!.where).toBe('home');
  });

  it('at a sickbed a kept god never comes again; and the heir\'s gifts are never a god\'s name', () => {
    const s = deusGame();
    knowExterus(s, 'bosporus', 'Leucon', 'friend', { at: 'dead' });
    exterus(s, 'bosporus', 'Leucon')!.deus = { short: 'the gold Aphrodite', where: 'temple', at: 'the temple of Venus of Eryx on the Capitol' };
    friend(s, 'bosporus', 'Paerisades');
    player(s).health = 20;
    for (let i = 0; i < 3000; i++) deusMonthly(s);
    expect(s.pending).toEqual([]);
    const godShorts = new Set(Object.values(GODS).flat().map((d) => d.short));
    for (const o of OWN_SHORTS()) expect(godShorts.has(o), o).toBe(false);
    for (const pid of Object.keys(GODS)) expect(ownChoices(s, pid).length, pid).toBeGreaterThan(0);
  });

  it('the boar comes down the amber road from the Aestii, not out of the Hercynian forest', () => {
    const boar = GODS.germans[0];
    expect(boar.thing).toMatch(/Aestii/);
    expect(boar.note(50)).toMatch(/Aestii/);
    expect(`${boar.thing} ${boar.note(50)}`).not.toMatch(/Hercynian/);
  });
});

describe('R501 L11: the governor already in exile', () => {
  function governor(seed: number): GameState | undefined {
    const s = game('catiline', seed, 45);
    s.year = -70; s.month = 0;
    s.exteri = {};
    s.player.inRome = false;
    s.player.command = { province: 'gallia_transalpina', legions: 2, loyalty: 60, untilYear: -68, extorted: 0 } as never;
    for (let i = 0; i < 30; i++) { s.stats.monthsPlayed++; vicinusMonthly(s); s.pending = []; s.month++; if (s.month > 11) { s.month = 0; s.year++; } }
    if (!s.flags.vicBeats) return undefined;
    s.player.command = undefined;
    return s;
  }
  const part = (s: GameState, n = 1) => {
    for (let i = 0; i < n; i++) {
      s.stats.monthsPlayed++; vicinusMonthly(s);
      const p = s.pending.find((e) => e.eventId === 'vicinus_farewell');
      if (p) return p;
      s.pending = []; s.month++; if (s.month > 11) { s.month = 0; s.year++; }
    }
    return undefined;
  };

  it('relegated to an island, he has the late parting as a letter there, never the packed baggage or the milestone', () => {
    let seen = 0;
    for (let seed = 1; seed <= 8 && seen < 2; seed++) {
      const s = governor(seed);
      if (!s) continue;
      player(s).exiled = true;
      s.sflags.exsAt = 'amorgos';
      expect(exileWhere(s)).toBe('on Amorgos');
      const p = part(s)!;
      expect(p).toBeDefined();
      expect(p.ctx.late).toBe(1);
      const text = EVENTS.vicinus_farewell.text(s, p.ctx);
      expect(text).toMatch(/on Amorgos/);
      expect(text).toMatch(/never an hour for leave-taking/);
      expect(text).not.toMatch(/baggage is packed|successor has his lictors|road home is open|last milestone|comes to see you off|walks out with you to the gate|embraces you/);
      expect(EVENTS.vicinus_farewell.options[2].labelFn!(s, p.ctx)).toBe('Let the letter lie.');
      seen++;
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('a friend comes to the town of his exile to take his leave there', () => {
    let seen = 0;
    for (let seed = 1; seed <= 8 && seen < 1; seed++) {
      const s = governor(seed);
      if (!s) continue;
      const id = String(s.sflags.vicPower);
      foreignOf(s, id).you = 60;
      player(s).exiled = true;
      s.sflags.exsAt = 'massilia';
      const p = part(s)!;
      const text = EVENTS.vicinus_farewell.text(s, p.ctx);
      expect(text).toMatch(/come a long road to find you at Massilia/);
      expect(text).toMatch(/He stays a day and a night with you/);
      expect(text).not.toMatch(/last milestone|baggage/);
      seen++;
    }
    expect(seen).toBe(1);
  });

  it('a prisoner of the enemy has no parting: it waits, then lapses unseen; and a late parting a month on says "a month"', () => {
    let seen = 0;
    for (let seed = 1; seed <= 8 && seen < 1; seed++) {
      const s = governor(seed);
      if (!s) continue;
      s.sflags.capt = '1'; s.sflags.captId = s.playerId;
      expect(part(s, VIC_PART_WAIT - 1)).toBeUndefined();
      expect(s.sflags.vicPower).toBeDefined();
      expect(part(s, 3)).toBeUndefined();
      expect(s.sflags.vicPower).toBeUndefined();
      seen++;
    }
    expect(seen).toBe(1);
    const s = governor(2) ?? governor(3)!;
    player(s).exiled = true;
    s.sflags.exsAt = 'amorgos';
    const p = part(s)!;
    p.ctx.ago = 1;
    expect(EVENTS.vicinus_farewell.text(s, p.ctx)).toMatch(/ended a month ago/);
  });
});

describe('R501: one record for every man, under any label', () => {
  it('a man the house knows under a label is the same man by his own name', () => {
    const s = game('trajan', 1, 40);
    knowExterus(s, 'dacians', BICILIS, 'friend');
    expect(bareName(BICILIS)).toBe('Bicilis');
    expect(recordsNamed(s, 'dacians', 'Bicilis')).toHaveLength(1);
    expect(fateOf(s, 'dacians', 'Bicilis')).toBe('home');
    fateExterus(s, 'dacians', 'Bicilis', 'met', 'dead', 'died');
    // both records, the label's and the plain name's, say so
    expect(recordsNamed(s, 'dacians', 'Bicilis').map((x) => x.at)).toEqual(['dead', 'dead']);
    expect(fateOf(s, 'dacians', 'Bicilis')).toBe('dead');
  });
});
