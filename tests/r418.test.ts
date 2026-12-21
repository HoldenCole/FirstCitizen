// R418: friends Rome had not yet met. Every power beyond the frontier has the year Rome first dealt with it
// (data/firstContact.ts); a people Rome has not yet met is offered neither an embassy of friendship nor a war; the first
// embassy to a people Rome has met but never befriended seeks a friendship and later ones renew it; the gifts suit the
// court; Parthia borders Roman Syria from 64 BC and never Cilicia; and a meeting inside the game is told once, in its
// year, unless a dated news line tells it (engine/firstContact.ts).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import '../src/engine/bellum';
import { createNewGame } from '../src/engine/newgame';
import { ACTIONS, performAction } from '../src/engine/actions';
import { AMICITIA, SEEK, amicitiaGifts, friendshipMade, giftsFor, warFronts } from '../src/engine/bellum';
import { chapterState, firstContactMonthly } from '../src/engine/firstContact';
import { newsMonth } from '../src/engine/foreign';
import { FIRST_CONTACT, FIRST_START, contactMonth, metRome } from '../src/data/firstContact';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { POWER_DEFS, bordersIn, powerExists } from '../src/data/powers';
import { PROVINCES, isRomanIn } from '../src/data/world';
import { foreignOf, rulerNow } from '../src/engine/foreignState';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const AMI_ID = 'amicitia_renew';
const act = (id: string) => ACTIONS.find((a) => a.id === id)!;
const opts = (s: GameState) => act(AMI_ID).arg!.options(s);

function consul(scenario: string, seed = 3): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Aurelius', background: 'nobilis', seed, scenario } as never);
  const pc = player(s);
  pc.birthYear = s.year - 42;
  pc.senator = true;
  pc.dignitas = 50;
  pc.currentOffice = 'consul';
  s.player.inRome = true;
  s.player.command = undefined;
  s.pending = [];
  s.player.actionsLeft = 3;
  s.world.wars = [];
  s.world.stability = 60;
  s.world.treasury = 5_000_000;
  return s;
}
const lines = (s: GameState, id: string) => s.log.filter((l) => l.text === FIRST_CONTACT[id].how).length;
function year(s: GameState, y: number): void {
  for (let m = 0; m < 12; m++) {
    s.year = y;
    s.month = m;
    firstContactMonthly(s);
  }
}

describe('R418: friends Rome had not yet met', () => {
  it('in 140 BC Parthia, the Britons, the Germans, India, Arabia Felix and Kush are offered neither friendship nor war', () => {
    const s = consul('gracchi');
    expect(s.year).toBe(-140);
    const os = opts(s);
    for (const id of ['parthia', 'britons', 'germans', 'india', 'arabia_felix', 'kush']) {
      expect(metRome(s, id), id).toBe(false);
      const o = os.find((x) => x.value === id)!;
      expect(o, id).toBeTruthy();
      expect(o.disabled, id).toBe(`Rome has had no dealings with ${POWER_DEFS[id].people} yet: the Senate has no road to them and no envoys who know their tongue.`);
      expect(o.label, id).toMatch(/^[A-Z].* \(no dealings with Rome yet\)$/);
      expect(o.detail, id).toBe(`Rome has had no dealings with ${POWER_DEFS[id].people} yet.`);
      // nothing of the meeting to come is told before it happens
      expect(`${o.label} ${o.detail} ${o.disabled}`, id).not.toMatch(/\b(Caesar|Ocean|Sulla|Orobazus|Euphrates|Samos|Gallus|Philae|BC|AD)\b|\d/);
      const left = s.player.actionsLeft, t0 = s.world.treasury;
      expect(performAction(s, AMI_ID, id)).toBe(o.disabled);
      expect(s.player.actionsLeft).toBe(left);
      expect(s.world.treasury).toBe(t0);
      expect(s.flags[`amicitia_${id}`]).toBeUndefined();
      expect(warFronts(s).some((d) => d.id === id), id).toBe(false);
    }
    // the closed ones come last; the peoples Rome knows are offered first
    const firstUnmet = os.findIndex((o) => /no dealings/.test(o.label));
    expect(os.slice(firstUnmet).every((o) => /no dealings/.test(o.label))).toBe(true);
    expect(os.find((o) => o.value === 'numidia')!.label).toMatch(/^Renew friendship with King Micipsa of Numidia \(gifts /);
    expect(os.find((o) => o.value === 'gauls')!.label).toMatch(/^Seek friendship with /);
    // every war Rome could move is on a people it has met
    for (const d of warFronts(s)) expect(metRome(s, d.id), d.id).toBe(true);
  });

  it('in 50 BC the Britons are offered as "Seek", and after one embassy as "Renew"', () => {
    const s = consul('catiline');
    s.year = -50; s.month = 3;
    expect(metRome(s, 'britons')).toBe(true);
    const o = opts(s).find((x) => x.value === 'britons')!;
    expect(o.disabled).toBeUndefined();
    expect(o.label).toMatch(/^Seek friendship with /);
    expect(o.detail).toMatch(/^Seek a first friendship: the first envoys Rome has ever sent them\. /);
    const f = foreignOf(s, 'britons');
    f.attitude = 0; f.you = 0;
    expect(o.detail).toBeDefined();
    const detail = opts(s).find((x) => x.value === 'britons')!.detail!;
    expect(detail).toContain(`Their attitude to Rome 0 → ${SEEK.att}`);
    expect(detail).toContain(`their regard for you 0 → ${SEEK.you}`);
    const g = amicitiaGifts(s, 'britons'), t0 = s.world.treasury, opt = s.player.standing.optimates;
    const text = performAction(s, AMI_ID, 'britons');
    expect(text).toMatch(/the first Rome has ever sent them/);
    expect(text).toContain(`their attitude to Rome +${SEEK.att}, their regard for you +${SEEK.you}`);
    expect(text).toContain(`${g.toLocaleString('en-US')} denarii`);
    expect(text).toContain('torques');
    expect(text).not.toMatch(/(^|[\s(])-\d/);
    expect(f.attitude).toBe(SEEK.att);
    expect(f.you).toBe(SEEK.you);
    expect(s.world.treasury).toBe(t0 - g);
    expect(s.player.standing.optimates).toBe(opt + SEEK.optimates);
    expect(s.flags.amicitia_britons).toBe(-50);
    expect(friendshipMade(s, POWER_DEFS.britons)).toBe(true);
    expect(act(AMI_ID).blocked!(s)).toContain('this year already');
    // the next year the friendship is renewed, with the old effects
    s.year = -49;
    expect(act(AMI_ID).blocked!(s)).toBeNull();
    const o2 = opts(s).find((x) => x.value === 'britons')!;
    expect(o2.label).toMatch(/^Renew friendship with /);
    expect(o2.detail).toMatch(/^Renew an old friendship\. /);
    const text2 = performAction(s, AMI_ID, 'britons');
    expect(text2).toMatch(/be renewed/);
    expect(text2).toContain(`their attitude to Rome +${AMICITIA.att}, their regard for you +${AMICITIA.you}`);
    expect(f.attitude).toBe(SEEK.att + AMICITIA.att);
    expect(f.you).toBe(SEEK.you + AMICITIA.you);
    expect(s.flags.amicitia_britons).toBe(-50);
  });

  it('a friendly footing, or an older friendship, counts as a friendship made', () => {
    const s = consul('gracchi');
    const at = (y: number, id: string) => { s.year = y; return friendshipMade(s, POWER_DEFS[id]); };
    expect(at(-140, 'gauls')).toBe(false);
    expect(at(-91, 'gauls')).toBe(true); // the Aedui, brothers of the Roman people
    expect(at(-97, 'parthia')).toBe(false);
    expect(at(-95, 'parthia')).toBe(true); // Orobazus' friendship, the footing of 96 BC
    expect(at(-40, 'parthia')).toBe(true); // renewed after a war, not sought again
    expect(at(-190, 'seleucids')).toBe(false);
    expect(at(-188, 'seleucids')).toBe(true); // the peace of Apamea
    expect(at(-140, 'ptolemies')).toBe(true);
    expect(at(-509, 'carthage')).toBe(true);
  });

  it('the gifts suit the court: a queen\'s, a king\'s with or without his name, a council\'s, a chief\'s', () => {
    const s = consul('catiline');
    s.year = -23;
    expect(rulerNow(s, 'kush')).toBe('Amanirenas');
    expect(giftsFor(s, POWER_DEFS.kush)).toMatch(/^an embroidered robe and a purple cloak, the gifts the Senate sends a friendly queen$/);
    s.year = -63;
    expect(rulerNow(s, 'mauri')).toBeUndefined();
    expect(giftsFor(s, POWER_DEFS.mauri)).toMatch(/^an ivory curule chair, an ivory sceptre and an embroidered toga, the gifts the Senate sends a friendly king$/);
    s.year = -150;
    expect(giftsFor(s, POWER_DEFS.carthage)).toMatch(/council/);
    expect(giftsFor(s, POWER_DEFS.carthage)).not.toMatch(/torques|chiefs|king/);
    s.year = -100;
    expect(giftsFor(s, POWER_DEFS.gauls)).toMatch(/^golden torques, silver cups and horses in their trappings for the chiefs/);
    s.year = 262;
    expect(giftsFor(s, POWER_DEFS.palmyra)).toMatch(/friendly king$/); // Odaenathus
    s.year = 268;
    expect(giftsFor(s, POWER_DEFS.palmyra)).toMatch(/friendly queen$/); // Zenobia
    // across the ages: only a people of tribes gets torques, and every kingdom or empire a king's or a queen's gifts
    for (const def of Object.values(POWER_DEFS)) {
      for (const y of [-200, -140, -90, -60, -23, 20, 100, 250, 268]) {
        if (!powerExists(def, y)) continue;
        s.year = y;
        const g = giftsFor(s, def);
        if (def.kind === 'tribes') expect(g, `${def.id} ${y}`).toMatch(/torques/);
        else expect(g, `${def.id} ${y}`).not.toMatch(/torques|chiefs/);
        if (def.kind === 'kingdom' || def.kind === 'empire') expect(g, `${def.id} ${y}`).toMatch(/friendly (king|queen)$/);
      }
    }
  });

  it('Parthia borders no Roman province in 100 BC and Syria in 60 BC, never Cilicia, and is no war front before it', () => {
    const p = POWER_DEFS.parthia;
    expect(p.borders).not.toContain('cilicia');
    const roman = (y: number) => bordersIn(p, y).filter((id) => isRomanIn(PROVINCES[id], y));
    expect(roman(-100)).toEqual([]);
    expect(roman(-91)).toEqual([]);
    expect(roman(-65)).toEqual([]);
    expect(roman(-64)).toEqual(['syria']);
    expect(roman(-60)).toEqual(['syria']);
    const s = consul('social');
    expect(s.year).toBe(-91);
    expect(warFronts(s).some((d) => d.id === 'parthia')).toBe(false);
    const t = consul('catiline');
    t.year = -60;
    expect(warFronts(t).some((d) => d.id === 'parthia')).toBe(true);
  });

  it('a first meeting inside the game is told once, in its year and month', () => {
    const s = consul('catiline');
    s.log = [];
    const m = contactMonth('britons');
    expect(m).toBe(6);
    s.year = -55; s.month = 5;
    expect(metRome(s, 'britons')).toBe(false);
    firstContactMonthly(s);
    expect(lines(s, 'britons')).toBe(0);
    s.month = 6;
    expect(metRome(s, 'britons')).toBe(true);
    year(s, -55);
    expect(lines(s, 'britons')).toBe(1);
    expect(s.flags.fc_britons).toBe(-55);
    expect(s.log.find((l) => l.text === FIRST_CONTACT.britons.how)!.kind).toBe('world');
    year(s, -55);
    year(s, -54);
    expect(lines(s, 'britons')).toBe(1);
    // a meeting before the game began is not told
    const t = consul('trajan');
    t.log = [];
    year(t, 98);
    expect(t.log.some((l) => Object.values(FIRST_CONTACT).some((c) => c.how === l.text))).toBe(false);
  });

  it('a meeting a dated news line tells is not told twice, and is told when the news is not heard', () => {
    const news = FOREIGN_NEWS.find((n) => n.id === 'orobazus')!;
    const nm = newsMonth(news);
    expect(nm).toBeLessThan(11);
    // Sulla is alive and the Senate hears of Orobazus: the meeting is told by the news alone
    const s = consul('gracchi');
    s.log = [];
    s.year = -96;
    s.flags.fn_orobazus = -96;
    year(s, -96);
    expect(lines(s, 'parthia')).toBe(0);
    expect(s.flags.fc_parthia).toBe(-96);
    // no news of Orobazus (Sulla is dead): the meeting is told once its month is past
    const t = consul('gracchi');
    t.log = [];
    for (let m = 0; m < 12; m++) {
      t.year = -96; t.month = m;
      firstContactMonthly(t);
      if (m <= nm) expect(t.flags.fc_parthia, `month ${m}`).toBeUndefined();
    }
    expect(lines(t, 'parthia')).toBe(1);
    // the Bosporus waits for the news of Mithridates' death, and is not told without it
    const u = consul('catiline');
    u.log = [];
    year(u, -63);
    expect(lines(u, 'bosporus')).toBe(0);
    u.flags.fn_mithridates_dies = -63;
    delete u.flags.fc_bosporus;
    year(u, -63);
    expect(lines(u, 'bosporus')).toBe(1);
  });

  it('a meeting that follows a great war\'s chapter waits for it, and is not told if the war went another way', () => {
    // the Albanians' Saturnalia attack of 66 BC (Round 508: the Iberians, met in the spring of 65 BC, follow the same chapter)
    const s = consul('catiline');
    const after = FIRST_CONTACT.albania.after!;
    expect(chapterState(s, after)).toBe('due'); // the war never began in this game
    s.sflags[`hw_${after.war}`] = '-74';
    s.world.wars = [{ id: 'wl', name: 'Mithridates and Tigranes', hist: after.war, province: 'asia', enemyStrength: 60, startedYear: -74, progress: 0, severity: 3 }];
    expect(chapterState(s, after)).toBe('wait');
    s.log = [];
    year(s, -66);
    expect(lines(s, 'albania')).toBe(0);
    expect(s.flags.fc_albania).toBeUndefined();
    s.sflags[`hwc_${after.war}_${after.chapter}`] = 'won';
    year(s, -66);
    expect(lines(s, 'albania')).toBe(1);
    const t = consul('catiline');
    t.sflags[`hw_${after.war}`] = '-74';
    t.sflags[`hwc_${after.war}_${after.chapter}`] = 'lost';
    t.log = [];
    year(t, -66);
    expect(lines(t, 'albania')).toBe(0);
    expect(t.flags.fc_albania).toBe(-66);
  });

  it('every power has its first year, checked against its own footing, with its sources', () => {
    const ids = Object.keys(POWER_DEFS).sort();
    expect(Object.keys(FIRST_CONTACT).sort()).toEqual(ids);
    for (const id of ids) {
      const def = POWER_DEFS[id], c = FIRST_CONTACT[id];
      expect(c.source.length, id).toBeGreaterThan(5);
      expect(c.how, id).toMatch(/^[A-Z].*[.!]$/);
      expect(c.how, id).not.toMatch(/(^|[\s(])-\d/);
      // a footing towards Rome (war, wariness, friendship) comes no sooner than Rome's first dealings with them; a power
      // born with a footing (Macedon in 218 BC, Persia in AD 224) may carry it from its first year
      def.footing.forEach(([y, st], i) => {
        if (st === 'neutral' || (i === 0 && y <= def.from)) return;
        expect(c.year, `${id} footing ${st} ${y}`).toBeLessThanOrEqual(y);
      });
      if (c.friend) expect(c.friend.year, id).toBeGreaterThanOrEqual(c.year);
      if (c.month !== undefined) expect(c.month >= 0 && c.month <= 11, id).toBe(true);
      // a dated line that tells the meeting, or that it follows, is of its own year
      for (const nid of [...(c.told ?? []), ...(c.waits ?? [])]) {
        const n = FOREIGN_NEWS.find((x) => x.id === nid);
        expect(n, `${id} ${nid}`).toBeTruthy();
        expect(n!.year, `${id} ${nid}`).toBe(c.year);
      }
      for (const nid of c.told ?? []) expect(FOREIGN_NEWS.find((x) => x.id === nid)!.power, `${id} ${nid}`).toBe(id);
      // an older meeting carries no line to tell
      if (c.year < FIRST_START) expect(c.told ?? c.waits ?? c.after ?? c.quiet, id).toBeUndefined();
    }
    // the years the brief names
    expect(FIRST_CONTACT.parthia.year).toBe(-96);
    expect(FIRST_CONTACT.britons.year).toBe(-55);
    expect(FIRST_CONTACT.germans.year).toBe(-113);
    expect(FIRST_CONTACT.arabia_felix.year).toBe(-26);
    expect(FIRST_CONTACT.caledonians.year).toBe(POWER_DEFS.caledonians.from);
    expect(FIRST_CONTACT.goths.year).toBe(POWER_DEFS.goths.from);
  });

  it('reading the embassy changes nothing and draws no dice', () => {
    for (const [sc, y] of [['gracchi', -140], ['catiline', -50]] as const) {
      const s = consul(sc);
      s.year = y;
      const before = JSON.stringify(s);
      const a = act(AMI_ID);
      a.visible!(s); a.blocked!(s); a.gain!(s);
      for (const o of a.arg!.options(s)) {
        expect(o.label.charAt(0)).toMatch(/[A-Z]/);
        expect(o.detail!.charAt(0)).toMatch(/[A-Z]/);
        expect(`${o.label} ${o.detail} ${o.disabled ?? ''}`).not.toMatch(/(^|[\s(])-\d/);
      }
      expect(a.gain!(s)).toContain(`their attitude to Rome +${SEEK.att}, their regard for you +${SEEK.you}`);
      expect(JSON.stringify(s)).toBe(before);
    }
  });
});
