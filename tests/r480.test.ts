// R480: consultant 36's small defects. A military tribune's year ends with it, so a later rout in that province does
// not reach a man who is elsewhere (K2); a prisoner's months are his captor's (K3); the dying king's letter is burned only
// when it asks to be, Hannibal's prisoners are pinned in Italy and follow their sale into Achaea, the border-posts demand
// needs a border, and a letter handed over at home waits for a man at home (K13). Also the kings of Iberia and the
// Bosporus that the World tab lacked in the third and fourth centuries.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { ACTIONS, actionBlocked, actionShown } from '../src/engine/actions';
import { tribuneYearEnd } from '../src/engine/season';
import { routSeat } from '../src/engine/histwars';
import { captivitasMonthly, takeCaptive } from '../src/engine/captivitas';
import { absMonth } from '../src/engine/courts';
import { placeAt } from '../src/engine/iterVitae';
import { amongNow } from '../src/engine/linguae';
import { ENVOY_OPENINGS } from '../src/engine/foreign';
import { fitting } from '../src/engine/events';
import { DEATHBEDS, letterMonth, regisMorsMonthly } from '../src/engine/regisMors';
import { foreignOf, rulerNow } from '../src/engine/foreignState';
import { knowExterus } from '../src/engine/exteri';
import { POWER_DEFS, rulerIn, sketchIn } from '../src/data/powers';
import { player } from '../src/engine/util';
import type { GameState, War } from '../src/engine/types';

type Ctx = Record<string, string | number>;
const game = (scenario: string, year: number, seed = 7, background = 'nobilis'): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario, startAge: 25 } as never);
  s.year = year;
  s.month = 4;
  s.pending = [];
  return s;
};
const warIn = (province: string): War => ({ id: `w_${province}`, province } as unknown as War);

describe('R480: consultant 36\'s small defects', () => {
  it('a military tribune\'s year leaves no claim on later wars in his province (K2)', () => {
    const s = game('social', -86);
    const g = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId)!;
    s.sflags.tribuneWith = g.id;
    s.sflags.tribuneProv = 'asia';
    s.player.staffPost = undefined;
    tribuneYearEnd(s);
    expect(s.sflags.tribuneWith).toBeUndefined();
    expect(s.sflags.tribuneProv).toBeUndefined();
    // years later, governing elsewhere, the war in Asia is not his: no rout can find him there
    s.year = -73;
    s.player.command = undefined;
    expect(routSeat(s, warIn('asia'))).toBeUndefined();
    // but a staff post he holds now still puts him in that army
    s.player.staffPost = { governorId: g.id, province: 'asia', role: 'legate', untilYear: -73 };
    expect(routSeat(s, warIn('asia'))).toBe('staff');
  });

  it('a prisoner has his own days and nothing else (R893): every other action says whose prisoner he is (K3)', () => {
    const s = game('hannibal', -216, 3, 'miles');
    s.month = 8;
    takeCaptive(s, 'hannibal', 'ranks', 'cannae');
    s.pending = [];
    s.player.actionsLeft = 3;
    s.player.money = 100000;
    const open = ACTIONS.filter((a) => actionShown(s, a) && !actionBlocked(s, a)).map((a) => a.id);
    expect(open).toEqual(['capt_day']);
    const rest = ACTIONS.find((a) => a.id === 'rest')!;
    expect(actionBlocked(s, rest)).toBe('You are a prisoner of Hannibal, held in the Carthaginian camp.');
  });

  it('Hannibal\'s prisoner is pinned in Italy, follows his sale into Achaea, and hears Punic and then Greek (K13)', () => {
    const s = game('hannibal', -216, 3, 'miles');
    s.month = 8;
    takeCaptive(s, 'hannibal', 'ranks', 'cannae');
    const first = s.player.journeys!.filter((j) => j.what === 'captive');
    expect(first.at(-1)!.place).toBe('Cannae');
    const at = placeAt('Cannae', -216)!;
    expect(at.lon).toBeGreaterThan(15);
    expect(at.lon).toBeLessThan(17); // Apulia, not Carthage (10.3° E, in Africa)
    expect(amongNow(s)?.tongues).toEqual(['punic']);
    // two years on, Hannibal sells the men Rome would not ransom
    s.flags.captFrom = absMonth(s) - 25;
    s.flags.captNext = absMonth(s) + 99;
    s.pending = [];
    captivitasMonthly(s);
    expect(s.flags.captSold).toBeDefined();
    const later = s.player.journeys!.filter((j) => j.what === 'captive');
    expect(later.at(-1)!.place).toBe('Aegium');
    expect(placeAt('Aegium', -214)).toBeTruthy();
    expect(amongNow(s)?.tongues).toEqual(['greek']);
  });

  it('the dying king\'s letter is burned only when the friend asked it (K13)', () => {
    const bed = DEATHBEDS.find((e) => e.power === 'pergamon' && e.king === 'Attalus II')!;
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 11, scenario: 'gracchi', startAge: 20 } as never);
    s.pending = [];
    const at = letterMonth(bed)!;
    s.year = Math.floor(at / 12); s.month = at - s.year * 12;
    s.world.wars = [];
    const f = foreignOf(s, 'pergamon');
    f.you = 40; f.friend = 'Menodorus'; f.rulerSeen = rulerNow(s, 'pergamon');
    knowExterus(s, 'pergamon', 'Menodorus', 'friend', { token: true });
    regisMorsMonthly(s);
    const c = s.pending.find((q) => q.eventId === 'regis_mors')?.ctx as Ctx | undefined;
    expect(c).toBeTruthy();
    const ev = EVENTS.regis_mors;
    const quiet = ev.options.findIndex((o) => /Keep the letter to yourself/.test(o.label));
    expect(quiet).toBeGreaterThanOrEqual(0);
    const say = (o: number) => ev.options[quiet].effect(s, { ...c!, o, old: 0 });
    expect(say(1)).toMatch(/You burn the letter, as Menodorus would wish/);
    expect(say(0)).toMatch(/^You lock the letter away and say nothing/);
    expect(ev.text(s, { ...c!, o: 0, old: 0 })).not.toMatch(/burn the letter/);
  });

  it('envoys ask for Roman border posts pulled back only where Rome has a border with them (K13)', () => {
    const demand = ENVOY_OPENINGS.demand;
    const posts = demand.findIndex((o) => /posts on the border/.test(o.text(game('catiline', -41), { power: 'britons', kind: 'demand' })));
    expect(posts).toBeGreaterThanOrEqual(0);
    // the Britons in 41 BC: no Roman province beside them
    const b = game('catiline', -41);
    expect(fitting(demand, b, { power: 'britons', kind: 'demand' })).not.toContain(posts);
    // the Germans under Trajan: the Rhine provinces lie beside them
    const g = game('trajan', 100);
    expect(fitting(demand, g, { power: 'germans', kind: 'demand' })).toContain(posts);
  });

  it('a letter handed over in the atrium, by his mother or at his door waits for a man at home (K13)', () => {
    const s = game('nero', 68, 5, 'miles');
    s.player.soldier = { province: 'hispania_citerior', rank: 1, regard: 50, bond: 50 } as never;
    s.player.inRome = false;
    const pid = 'parthia';
    const homeOnly = /waits in your atrium|^Your mother (brings|hands|weeps)|at your door|at the door|^Pinned to the back of your father's accounts|^Your father's old clerk|^At the market/;
    for (const kind of ['old', 'trade', 'soldier', 'kin']) {
      for (let o = 0; o < 24; o++) {
        const text = EVENTS.tie_letter.text(s, { kind, name: 'Vardanes', pid, o });
        expect(text, `${kind} ${o}`).not.toMatch(homeOnly);
      }
    }
    // at home in Rome the atrium can come again
    const h = game('nero', 68, 5, 'nobilis');
    h.player.soldier = undefined; h.player.inRome = true;
    const all = Array.from({ length: 24 }, (_, o) => EVENTS.tie_letter.text(h, { kind: 'old', name: 'Vardanes', pid, o }));
    expect(all.some((t) => /waits in your atrium/.test(t))).toBe(true);
  });

  it('the World tab names the kings of Iberia and the Bosporus in the late empire', () => {
    expect(rulerIn(POWER_DEFS.caucasus, 312)?.name).toBe('Mirian');
    expect(rulerIn(POWER_DEFS.caucasus, 75)?.name).toBe('Mithridates');
    expect(rulerIn(POWER_DEFS.caucasus, 370)?.name).toBe('Sauromaces');
    expect(rulerIn(POWER_DEFS.bosporus, 140)?.name).toBe('Rhoemetalces');
    expect(rulerIn(POWER_DEFS.bosporus, 160)?.name).toBe('Eupator');
    expect(rulerIn(POWER_DEFS.bosporus, 250)?.name).toBe('Rhescuporis');
    expect(rulerIn(POWER_DEFS.bosporus, 303)?.name).toBe('Thothorses');
    expect(rulerIn(POWER_DEFS.bosporus, 312)?.name).toBe('Rhadamsades');
    expect(rulerIn(POWER_DEFS.bosporus, 330)?.name).toBe('Rhescuporis');
    // the conversion of Iberia comes into its description under Constantine, not before
    expect(sketchIn(POWER_DEFS.caucasus, 312)).not.toMatch(/faith of Christ/);
    expect(sketchIn(POWER_DEFS.caucasus, 335)).toMatch(/faith of Christ/);
    expect(player(game('constantine', 312))).toBeTruthy();
  });
});
