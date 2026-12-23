// R474: royal weddings. The courts marry among themselves (four new 'kin' bonds in data/alliances.ts), and the house
// meets them three ways (engine/nuptiaeRegum.ts): a friend at one of the two courts writes of the wedding (a gift, the
// journey yourself, or good wishes, remembered a year later); a senator hears the House's suspicion of a marriage that
// joins a court Rome distrusts (envoys, a speech for the kings, silence; the marriage holds whatever is said); and a
// governor or legate meets a bride's train on the road through his province (an escort, the customs, or let it pass).
// The World tab names no court Rome has not met in a bond, and shows the house's part in one.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { migrate } from '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { BONDS } from '../src/data/alliances';
import { POWER_DEFS, footingIn, powerExists } from '../src/data/powers';
import { FIRST_CONTACT, knownToRome } from '../src/data/firstContact';
import { PROVINCES, isRomanIn } from '../src/data/world';
import { foreignOf, foreignView } from '../src/engine/foreignState';
import { bondInForce, bondsOf, foreignBondsMonthly } from '../src/engine/foreignBonds';
import { exterus, knowExterus, regardOf } from '../src/engine/exteri';
import { placeAt } from '../src/engine/iterVitae';
import { player } from '../src/engine/util';
import { ARCHELAUS, NUP, WEDDINGS, houseInBond, nuptiaeRegumMonthly, suspectOf, weddingBar, weddingCost, weddingGift, weddingMonths, weddingTie } from '../src/engine/nuptiaeRegum';
import { bondsShown, cardData } from '../src/ui/world';
import { mapLayout } from '../src/ui/map';
import { idesFell } from './idesFell';

type Ctx = Record<string, string | number>;
const BY_ID = Object.fromEntries(BONDS.map((b) => [b.id, b]));
const game = (sc: string, seed = 11): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc });
  s.pending = [];
  s.world.wars = []; // the start's wars are not this year's
  s.foreignWars = [];
  s.player.money = 50_000;
  player(s).dignitas = 20;
  return s;
};
const setAt = (s: GameState, y: number, m = 0) => { s.year = y; s.month = m; };
const next = (s: GameState) => {
  s.month++;
  if (s.month > 11) { s.month = 0; s.year = s.year === -1 ? 1 : s.year + 1; }
  s.stats.monthsPlayed++;
};
/** One month for these systems, in turn.ts order: the bonds come into force, then the weddings. */
const month = (s: GameState) => { foreignBondsMonthly(s); nuptiaeRegumMonthly(s); };
/** Months from now until the scene is queued (taken off the queue), at most twelve; the state is left at its month. */
function firstScene(s: GameState, id: string, months = 12): Ctx | undefined {
  for (let k = 0; k < months; k++) {
    month(s);
    const q = s.pending.find((p) => p.eventId === id);
    s.pending = [];
    if (q) return q.ctx as Ctx;
    next(s);
  }
  return undefined;
}
function befriend(s: GameState, power: string, friend: string, you = 20): void {
  const f = foreignOf(s, power);
  f.you = you;
  f.friend = friend;
  knowExterus(s, power, friend, 'friend', { token: true });
}
const you = (s: GameState, id: string) => foreignView(s, id)?.you ?? 0;
const opt = (id: string, i: number) => EVENTS[id].options[i];
const reroll = (s: GameState, k: number) => { s.rng = (k * 2654435761) >>> 0 || 1; };

describe('R474: the royal weddings in the bonds (data/alliances.ts)', () => {
  it('four new marriages, their courts standing in every year, sourced, binding only what history says', () => {
    for (const id of ['antiochis', 'laodice_perseus', 'prusias_perseus', 'glaphyra']) {
      const b = BY_ID[id];
      expect(b, id).toBeTruthy();
      expect(b.kind).toBe('kin');
      for (let y = b.from; y <= b.to; y++) {
        if (y === 0) continue;
        expect(powerExists(POWER_DEFS[b.a], y), `${id} ${b.a} ${y}`).toBe(true);
        expect(powerExists(POWER_DEFS[b.b], y), `${id} ${b.b} ${y}`).toBe(true);
      }
      expect(b.how).toMatch(/^[A-Z].+\.$/);
      expect(b.card.endsWith('.')).toBe(false);
      expect(b.source).toMatch(/\d/);
    }
    // the Cappadocians stood in Antiochus' line at Magnesia, the year Rome met them; the others never came to Rome's wars
    expect(BY_ID.antiochis.binds).toBe('fight');
    expect(BY_ID.antiochis.bindsFrom).toBe(FIRST_CONTACT.cappadocia.year);
    for (const id of ['laodice_perseus', 'prusias_perseus', 'glaphyra']) expect(BY_ID[id].binds, id).toBe('pact');
    // a road is a Roman province in every year of its bond
    expect(BY_ID.glaphyra.road).toEqual(['syria']);
    for (const b of BONDS) for (const p of b.road ?? []) {
      expect(PROVINCES[p], p).toBeTruthy();
      for (let y = b.from; y <= b.to; y++) if (y !== 0) expect(isRomanIn(PROVINCES[p], y), `${b.id} ${p} ${y}`).toBe(true);
    }
  });

  it('Antiochis\' wedding reaches Rome as a rumour of the Cappadocians, with no king\'s name, for Rome has not met them', () => {
    const b = BY_ID.antiochis;
    const s = game('hannibal');
    setAt(s, -193);
    expect(knownToRome(s, 'seleucids')).toBe(true);
    expect(knownToRome(s, 'cappadocia')).toBe(false);
    expect(b.rumour).toMatch(/the Cappadocians/);
    expect(b.rumour).not.toMatch(/Ariarathes|Antiochis/);
    for (let m = 0; m < 12; m++) { s.month = m; foreignBondsMonthly(s); }
    expect(s.log.filter((l) => l.text === b.rumour).length).toBe(1);
    expect(s.log.some((l) => l.text === b.how)).toBe(false);
    // and the Seleucid card does not name the Cappadocian court until Rome has met it, at Magnesia
    expect(bondsShown(s, 'seleucids').map((x) => x.id)).not.toContain('antiochis');
    expect(cardData(s, 'seleucids').bonds.some((t) => /Ariarathes/.test(t))).toBe(false);
    setAt(s, -189);
    expect(bondsShown(s, 'seleucids').map((x) => x.id)).toContain('antiochis');
  });

  it('the new bonds come into force on their dates and nowhere else', () => {
    const s = game('hannibal');
    const ids = (y: number, id: string) => { setAt(s, y); return bondsOf(s, id).map((b) => b.id); };
    expect(ids(-179, 'macedon')).not.toContain('laodice_perseus');
    expect(ids(-178, 'macedon')).toContain('laodice_perseus');
    expect(ids(-172, 'bithynia')).toEqual(['prusias_perseus']);
    expect(ids(-167, 'bithynia')).toEqual([]);
    expect(ids(-17, 'judaea')).toEqual(['glaphyra']);
    expect(ids(-6, 'judaea')).toEqual([]);
  });
});

describe('R474: a wedding at a court you know', () => {
  /** 178 BC: a guest-friend at Perseus' court; the letter's ctx and the state at its month. */
  function letter(setup: (s: GameState) => void = (s) => befriend(s, 'macedon', 'Hippias')): { s: GameState; c?: Ctx } {
    const s = game('hannibal');
    setAt(s, -178);
    setup(s);
    return { s, c: firstScene(s, 'regum_nuptiae') };
  }

  it('comes once, in the first month ships sail after the marriage comes into force, from the friend at court', () => {
    const { s, c } = letter();
    expect(c).toBeTruthy();
    expect(s.year).toBe(-178);
    expect(s.month).toBe(3); // April: the sea is shut until then
    expect(c).toMatchObject({ b: 'laodice_perseus', tie: 'macedon', w: 'Hippias' });
    const ev = EVENTS.regum_nuptiae;
    expect(ev.valid!(s, c!)).toBe(true);
    expect(ev.title(s, c!)).toBe('A Royal Wedding at Pella');
    const text = ev.text(s, c!);
    expect(text).toMatch(/Hippias/);
    expect(text).toMatch(/Laodice/);
    expect(text).toMatch(/regards your house at -?\d+|regards your house at −?\d+/);
    // and never again for this marriage
    for (let k = 0; k < 12; k++) { next(s); month(s); expect(s.pending.some((p) => p.eventId === 'regum_nuptiae'), `month ${k}`).toBe(false); s.pending = []; }
  });

  it('comes from a man the house knows there, or from the court itself when it thinks well of the house; not otherwise', () => {
    // no tie at either court
    expect(letter(() => {}).c).toBeUndefined();
    // a court whose regard is high enough writes itself
    const court = letter((s) => { foreignOf(s, 'seleucids').you = NUP.minYou; });
    expect(court.c).toMatchObject({ b: 'laodice_perseus', tie: 'seleucids', w: '' });
    expect(EVENTS.regum_nuptiae.text(court.s, court.c!)).toMatch(/under the royal seal|in the king's name/);
    expect(letter((s) => { foreignOf(s, 'seleucids').you = NUP.minYou - 1; }).c).toBeUndefined();
    // a man the house knows at the other court, warm enough
    const met = letter((s) => { knowExterus(s, 'seleucids', 'Heliodorus', 'met').regard = NUP.minOwn; });
    expect(met.c).toMatchObject({ tie: 'seleucids', w: 'Heliodorus' });
    expect(letter((s) => { knowExterus(s, 'seleucids', 'Heliodorus', 'met').regard = NUP.minOwn - 1; }).c).toBeUndefined();
    // a dead friend writes no letters
    expect(letter((s) => { befriend(s, 'macedon', 'Hippias'); knowExterus(s, 'macedon', 'Hippias', 'friend', { at: 'dead' }); }).c).toBeUndefined();
    // an exile, a captive: no letter
    expect(letter((s) => { befriend(s, 'macedon', 'Hippias'); player(s).exiled = true; }).c).toBeUndefined();
  });

  it('never names a court Rome has not met, nor comes from a court at war with Rome', () => {
    // 193 BC: a friend among the Cappadocians, whom Rome has not met: no letter of Antiochis' wedding
    const s = game('hannibal');
    setAt(s, -193);
    s.foreign = {}; s.exteri = {}; // whatever tie abroad this seed's house inherited: here the Cappadocian is the only friend
    befriend(s, 'cappadocia', 'Orophernes');
    expect(weddingTie(s, BY_ID.antiochis)).toEqual({ pid: 'cappadocia', w: 'Orophernes' });
    expect(firstScene(s, 'regum_nuptiae')).toBeUndefined();
    // 94 BC: a friend in Armenia, and Rome at war with Pontus
    const w = game('social');
    setAt(w, -94);
    befriend(w, 'armenia', 'Bagadates');
    w.world.wars.push({ name: POWER_DEFS.pontus.warName } as never);
    expect(firstScene(w, 'regum_nuptiae')).toBeUndefined();
    // at peace, it comes
    const p = game('social');
    setAt(p, -94);
    befriend(p, 'armenia', 'Bagadates');
    expect(firstScene(p, 'regum_nuptiae')).toMatchObject({ b: 'tigranes_cleopatra', tie: 'armenia' });
  });

  it('a gift costs what the hint says and moves what it says; the friend remembers it a year later', () => {
    const { s, c } = letter();
    const g = weddingGift(s, c!);
    expect(g).toBeGreaterThanOrEqual(1000);
    expect(g).toBeLessThanOrEqual(3000);
    const hint = opt('regum_nuptiae', 0).hint!(s, c!);
    expect(hint).toContain(`Costs ${g.toLocaleString('en-US')} denarii`);
    expect(hint).toContain(`Pella's regard for you +${NUP.giftHost}`);
    expect(hint).toContain(`Antioch's +${NUP.giftOther}`);
    expect(hint).toContain(`Hippias' own regard for your house +${NUP.giftOwn}`);
    const m0 = s.player.money, h0 = you(s, 'macedon'), o0 = you(s, 'seleucids');
    const r0 = regardOf(s, exterus(s, 'macedon', 'Hippias')!);
    const out = opt('regum_nuptiae', 0).effect(s, c!);
    expect(m0 - s.player.money).toBe(g);
    expect(you(s, 'macedon') - h0).toBe(NUP.giftHost);
    expect(you(s, 'seleucids') - o0).toBe(NUP.giftOther);
    expect(regardOf(s, exterus(s, 'macedon', 'Hippias')!) - r0).toBe(NUP.giftOwn);
    expect(out).toContain(`−${g.toLocaleString('en-US')} denarii`);
    expect(out).toContain(`Pella's regard for you +${NUP.giftHost}`);
    expect(houseInBond(s, 'laodice_perseus')).toBe('Your house sent a gift to the wedding.');
    expect(cardData(s, 'macedon').bonds.some((t) => t.endsWith('Your house sent a gift to the wedding.'))).toBe(true);
    // a year on, the friend writes again
    const n = s.log.length;
    for (let k = 0; k < NUP.echoGap; k++) { next(s); month(s); s.pending = []; }
    const echo = s.log.slice(n).find((l) => /Hippias writes from/.test(l.text));
    expect(echo?.text).toContain(`Pella's regard for you +${NUP.echoGift}`);
    expect(Object.keys(s.sflags).some((k) => k.startsWith('nup:w:'))).toBe(false);
  });

  it('going yourself: the cost and months the hint says, away from Rome on the map of your life, home when they are out', () => {
    const { s, c } = letter();
    expect(weddingBar(s, c!)).toBeNull();
    const cost = weddingCost(s, c!), months = weddingMonths(c!);
    expect(months).toBe(3); // Pella is 850 km from Rome
    const hint = opt('regum_nuptiae', 1).hint!(s, c!);
    expect(hint).toContain(`Costs ${cost.toLocaleString('en-US')} denarii`);
    expect(hint).toContain(`away ${months} months`);
    expect(hint).toContain(`Pella's regard for you +${NUP.wentHost}`);
    expect(hint).toContain(`Antioch's +${NUP.wentOther}`);
    const m0 = s.player.money, h0 = you(s, 'macedon'), o0 = you(s, 'seleucids');
    opt('regum_nuptiae', 1).effect(s, c!);
    expect(m0 - s.player.money).toBe(cost);
    expect(you(s, 'macedon') - h0).toBe(NUP.wentHost);
    expect(you(s, 'seleucids') - o0).toBe(NUP.wentOther);
    expect(s.player.inRome).toBe(false);
    expect(s.player.journeys?.some((j) => j.place === 'macedon' && j.what === 'season' && /wedding/.test(j.note ?? ''))).toBe(true);
    expect(exterus(s, 'macedon', 'Perseus')?.notes.some((x) => /guests at the wedding at Pella/.test(x.t))).toBe(true);
    // a reload while away keeps him away
    expect(migrate(JSON.parse(JSON.stringify(s))).player.inRome).toBe(false);
    // no second journey, no season abroad while away
    expect(weddingBar(s, c!)).toBe('You are abroad already.');
    for (let k = 1; k < months; k++) { next(s); month(s); s.pending = []; expect(s.player.inRome, `month ${k}`).toBe(false); }
    next(s); month(s); s.pending = [];
    expect(s.player.inRome).toBe(true);
    expect(s.log.some((l) => l.text === `You are home from the wedding at Pella after ${months} months.`)).toBe(true);
    expect(s.player.houseHistory.some((h) => /was a guest at the wedding of King Perseus and Laodice at Pella/.test(h))).toBe(true);
    expect(s.sflags['nup:at']).toBeUndefined();
  });

  it('going is barred to a man in office, in Rome\'s service, abroad, in the closed sea or short of money', () => {
    const { s, c } = letter();
    const barred = (f: (t: GameState) => void) => { const t = structuredClone(s); f(t); return weddingBar(t, c!); };
    expect(barred((t) => { player(t).currentOffice = 'praetor'; })).toMatch(/office/);
    expect(barred((t) => { t.player.candidacy = { office: 'quaestor', year: -177, effort: 0, spent: 0, endorsements: [] }; })).toMatch(/standing for office/);
    expect(barred((t) => { t.player.staffPost = { governorId: 'x', province: 'sicilia', role: 'tribune', untilYear: -176 }; })).toMatch(/Rome's service/);
    expect(barred((t) => { t.player.inRome = false; })).toMatch(/away from Rome/);
    expect(barred((t) => { t.month = 11; })).toMatch(/sea is shut/);
    expect(barred((t) => { t.player.money = 100; })).toMatch(/You need/);
    // the option says so, and its blocked() gives the same reason
    const t = structuredClone(s); t.player.money = 100;
    expect(opt('regum_nuptiae', 1).blocked!(t, c!)).toBe(weddingBar(t, c!));
  });

  it('good wishes cost nothing and move only the wedding court, a little; the friend\'s later letter says no more', () => {
    const { s, c } = letter();
    expect(opt('regum_nuptiae', 2).hint!(s, c!)).toBe(`Free. Pella's regard for you +${NUP.wishHost}`);
    const m0 = s.player.money, h0 = you(s, 'macedon'), o0 = you(s, 'seleucids');
    opt('regum_nuptiae', 2).effect(s, c!);
    expect(s.player.money).toBe(m0);
    expect(you(s, 'macedon') - h0).toBe(NUP.wishHost);
    expect(you(s, 'seleucids')).toBe(o0);
    const n = s.log.length;
    for (let k = 0; k < NUP.echoGap; k++) { next(s); month(s); s.pending = []; }
    const echo = s.log.slice(n).find((l) => /Hippias writes from/.test(l.text));
    expect(echo?.text).toMatch(/good wishes to a wedding and nothing more/);
    expect(echo?.text).not.toMatch(/regard/);
  });

  it('a letter still waiting is dropped once its writer is dead or Rome is at war with either court', () => {
    const { s, c } = letter();
    const ev = EVENTS.regum_nuptiae;
    const dead = structuredClone(s);
    knowExterus(dead, 'macedon', 'Hippias', 'friend', { at: 'dead' });
    expect(ev.valid!(dead, c!)).toBe(false);
    const war = structuredClone(s);
    war.year = -171; // Perseus' war: history's footing is war
    expect(ev.valid!(war, c!)).toBe(false);
    // every hint of the scene states a number
    for (const o of ev.options) expect(o.hint!(s, c!), o.label).toMatch(/\d/);
  });

  it('Raphia and Ptolemais are towns the map of a life can mark', () => {
    expect(placeAt('Raphia', -193)).toMatchObject({ name: 'Raphia' });
    expect(placeAt('Ptolemais', -150)).toMatchObject({ name: 'Ptolemais' });
    for (const w of Object.values(WEDDINGS)) if (w.place) expect(placeAt(w.place, -150), w.place).toBeTruthy();
  });
});

describe('R474: Rome\'s suspicion', () => {
  /** A senator in Rome in a year; the scene's ctx if it came. */
  function house(y: number, sc = 'hannibal', setup: (s: GameState) => void = () => {}): { s: GameState; c?: Ctx } {
    const s = game(sc);
    setAt(s, y);
    player(s).senator = true;
    s.player.inRome = true;
    setup(s);
    return { s, c: firstScene(s, 'regum_suspicio') };
  }

  it('Eumenes lays Perseus\' marriages before the House in 172 BC: the scene comes in February, to a senator in Rome', () => {
    const { s, c } = house(-172);
    expect(c).toMatchObject({ b: 'prusias_perseus', w: 'macedon' });
    expect(s.month).toBe(1);
    const text = EVENTS.regum_suspicio.text(s, c!);
    expect(text).toMatch(/King Eumenes of Pergamon has come to Rome himself/);
    expect(text).toMatch(/King Prusias of Bithynia/);
    expect(footingIn(POWER_DEFS.macedon, -172)).toBe('hostile');
    // and 178 BC, the Rhodian escort
    const r = house(-178);
    expect(r.c).toMatchObject({ b: 'laodice_perseus' });
    expect(EVENTS.regum_suspicio.text(r.s, r.c!)).toMatch(/Rhodians/);
  });

  it('only for a senator in Rome under the Republic, and only for a marriage with a court Rome distrusts', () => {
    expect(house(-172, 'hannibal', (s) => { player(s).senator = false; }).c).toBeUndefined();
    expect(house(-172, 'hannibal', (s) => { s.player.inRome = false; }).c).toBeUndefined();
    expect(house(-172, 'hannibal', (s) => { s.era = 'principate'; }).c).toBeUndefined();
    // Herod's son and Archelaus' daughter, two of Rome's client kings: nothing to suspect
    const s = game('catiline');
    setAt(s, -17);
    expect(suspectOf(s, BY_ID.glaphyra)).toBeUndefined();
    // Jugurtha's father-in-law: Rome is at war with the Numidians, so it is Bocchus a senator can speak for
    setAt(s, -108);
    expect(suspectOf(s, BY_ID.bocchus_jugurtha)).toBe('numidia');
  });

  it('speaking for the kings moves both courts and the hardest men in the House as the hint says; the marriage holds', () => {
    const { s, c } = house(-172);
    const hint = opt('regum_suspicio', 1).hint!(s, c!);
    expect(hint).toContain(`Pella's and Nicomedia's regard for you +${NUP.speakRegard}`);
    expect(hint).toContain(`standing with the Nobles ${NUP.speakOpt < 0 ? '−' : '+'}${Math.abs(NUP.speakOpt)}`);
    const a0 = you(s, 'macedon'), b0 = you(s, 'bithynia'), o0 = s.player.standing.optimates;
    const out = opt('regum_suspicio', 1).effect(s, c!);
    expect(you(s, 'macedon') - a0).toBe(NUP.speakRegard);
    expect(you(s, 'bithynia') - b0).toBe(NUP.speakRegard);
    expect(s.player.standing.optimates - o0).toBe(NUP.speakOpt);
    expect(out).toContain(`Pella's regard for you +${NUP.speakRegard}`);
    expect(bondInForce(s, BY_ID.prusias_perseus)).toBe(true);
    expect(houseInBond(s, 'prusias_perseus')).toBe('In the Senate your house spoke for the kings.');
  });

  it('the motion for envoys passes at the odds shown; either way the marriage holds', () => {
    const { s, c } = house(-172);
    const hint = opt('regum_suspicio', 0).hint!(s, c!);
    expect(hint).toMatch(/^\d+% that the House agrees/);
    expect(hint).toContain(`Dignitas +${NUP.moveDig}`);
    expect(hint).toContain(`Otherwise Dignitas −${-NUP.moveFailDig}`);
    const seen = { pass: 0, fail: 0 };
    for (let k = 1; k <= 30; k++) {
      const t = structuredClone(s);
      reroll(t, k);
      const d0 = player(t).dignitas, a0 = you(t, 'macedon'), o0 = t.player.standing.optimates;
      const out = opt('regum_suspicio', 0).effect(t, c!);
      if (/The House votes it/.test(out)) {
        seen.pass++;
        expect(player(t).dignitas - d0).toBe(NUP.moveDig);
        expect(t.player.standing.optimates - o0).toBe(NUP.moveOpt);
        expect(you(t, 'macedon') - a0).toBe(NUP.moveRegard);
      } else {
        seen.fail++;
        expect(player(t).dignitas - d0).toBe(NUP.moveFailDig);
        expect(you(t, 'macedon')).toBe(a0);
      }
      expect(bondInForce(t, BY_ID.prusias_perseus)).toBe(true);
    }
    expect(seen.pass).toBeGreaterThan(0);
    expect(seen.fail).toBeGreaterThan(0);
  });

  it('keeping silent changes nothing, and says so with the number', () => {
    const { s, c } = house(-172);
    expect(opt('regum_suspicio', 2).hint!(s, c!)).toMatch(/stays at −?\d+/);
    const before = JSON.stringify([s.player, s.foreign]);
    opt('regum_suspicio', 2).effect(s, c!);
    expect(JSON.stringify([s.player, s.foreign])).toBe(before);
  });
});

describe('R474: the bride\'s road', () => {
  const govern = (s: GameState, province: string, y: number) => {
    s.player.command = { province, legions: 2, loyalty: 60, untilYear: y + 2, extorted: 0 };
  };

  it('Glaphyra\'s train meets the governor of Syria in 17 BC, and states what an escort and the customs do', () => {
    const s = game('catiline');
    setAt(idesFell(s), -17);
    govern(s, 'syria', -17);
    const c = firstScene(s, 'regum_pompa');
    expect(c).toMatchObject({ r: 'glaphyra', prov: 'syria', as: 'cmd' });
    expect(s.month).toBe(3);
    const ev = EVENTS.regum_pompa;
    expect(ev.title(s, c!)).toBe('A Bride on the Road');
    expect(ev.text(s, c!)).toMatch(/Glaphyra, daughter of King Archelaus of Cappadocia/);
    expect(opt('regum_pompa', 0).hint!(s, c!)).toBe(`Costs ${NUP.escort.toLocaleString('en-US')} denarii. Mazaca's and Jerusalem's regard for you +${NUP.escortRegard}`);
    expect(opt('regum_pompa', 1).hint!(s, c!)).toBe(`+${NUP.toll.toLocaleString('en-US')} denarii. Mazaca's and Jerusalem's regard for you −${-NUP.tollRegard}`);
    const esc = structuredClone(s);
    const m0 = esc.player.money, a0 = you(esc, 'cappadocia'), b0 = you(esc, 'judaea');
    opt('regum_pompa', 0).effect(esc, c!);
    expect(m0 - esc.player.money).toBe(NUP.escort);
    expect(you(esc, 'cappadocia') - a0).toBe(NUP.escortRegard);
    expect(you(esc, 'judaea') - b0).toBe(NUP.escortRegard);
    expect(houseInBond(esc, 'glaphyra')).toBe('Your house gave the bride an escort on her road.');
    const toll = structuredClone(s);
    opt('regum_pompa', 1).effect(toll, c!);
    expect(toll.player.money - m0).toBe(NUP.toll);
    expect(you(toll, 'cappadocia') - a0).toBe(NUP.tollRegard);
    expect(you(toll, 'judaea') - b0).toBe(NUP.tollRegard);
    const pass = structuredClone(s);
    opt('regum_pompa', 2).effect(pass, c!);
    expect(pass.player.money).toBe(m0);
    expect(you(pass, 'judaea')).toBe(b0);
  });

  it('Archelaus on his way to Queen Berenice, 56 BC: from June, to the governor of Syria or a man on his staff', () => {
    const s = game('catiline');
    setAt(s, ARCHELAUS.year);
    s.player.staffPost = { governorId: 'x', province: 'syria', role: 'legate', untilYear: -55 };
    const c = firstScene(s, 'regum_pompa');
    expect(c).toMatchObject({ r: ARCHELAUS.id, prov: 'syria', as: 'staff' });
    expect(s.month).toBe(ARCHELAUS.month);
    expect(EVENTS.regum_pompa.title(s, c!)).toBe('A Bridegroom on the Road');
    expect(EVENTS.regum_pompa.text(s, c!)).toMatch(/Queen Berenice/);
    const m0 = s.player.money, p0 = you(s, 'ptolemies');
    expect(opt('regum_pompa', 1).hint!(s, c!)).toContain(`+${NUP.ransom.toLocaleString('en-US')} denarii`);
    opt('regum_pompa', 1).effect(s, c!);
    expect(s.player.money - m0).toBe(NUP.ransom);
    expect(you(s, 'ptolemies') - p0).toBe(NUP.tollRegard);
  });

  it('not for a man whose province is off the road, nor out of its year', () => {
    const s = game('catiline');
    setAt(s, -17);
    govern(s, 'asia', -17);
    expect(firstScene(s, 'regum_pompa')).toBeUndefined();
    const t = game('catiline');
    setAt(t, -55);
    govern(t, 'syria', -55);
    expect(firstScene(t, 'regum_pompa')).toBeUndefined();
  });
});

describe('R474: the map draws the royal marriages between the two seats', () => {
  it('Glaphyra\'s marriage is a kin line in the Wars view of 17 BC', () => {
    const s = game('catiline');
    setAt(s, -17);
    const lines = mapLayout(s, 'known', 'wars').bondLines;
    const g = lines.find((b) => b.key === 'glaphyra');
    expect(g?.kind).toBe('kin');
    expect(g?.name).toBe('Kin: the Cappadocians and the Jews');
  });
});
