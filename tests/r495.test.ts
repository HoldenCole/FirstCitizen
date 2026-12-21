// Round 495: The world remembers the day as it went. A line that names a day of a dated great war (data/histwars.ts:
// Zama, Cannae, Carrhae, Aquae Sextiae, Arausio, Vercellae, Alesia, the betrayal of Bocchus, Numantia, Abritus) is told
// as that day went in this game (data/histwars.ts retell): a king's note on the World card, a dated line of a power's
// sketch, a dated line of the world's news, a town on a province map. Where you led the day it names you (or, once play
// has passed to your heir, the man of your house who led it), where it went the other way it says so, and while the day
// is still to come the line waits (or the town is shown as it was before the day). Review 36's leftover (R481): "Scipio's
// friend at Zama" stayed on the card of a game where you beat Hannibal yourself.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { dayCome, dayStands, retell, HIST_BY_ID } from '../src/data/histwars';
import { POWER_DEFS, sketchIn } from '../src/data/powers';
import { PROVINCE_DETAIL } from '../src/data/provinceDetail';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { applyChapter } from '../src/engine/histwars';
import { newsText } from '../src/engine/foreign';
import { pastRulers } from '../src/ui/world';
import { asTold } from '../src/ui/provinceMap';
import type { GameState, War } from '../src/engine/types';

function game(year: number, scenario = 'gracchi'): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 495, scenario } as never);
  s.pending = [];
  s.year = year; s.month = 3;
  s.world.wars = [];
  return s;
}
/** The day fought in this game: won or lost, by you (or the man of the house named) or by history's general. */
function fought(s: GameState, war: string, chapter: string, how: 'won' | 'lost', by?: string): void {
  s.sflags[`hw_${war}`] = String(HIST_BY_ID[war].from);
  s.sflags[`hwc_${war}_${chapter}`] = how;
  if (by) { s.sflags[`hwy_${war}_${chapter}`] = '1'; s.sflags[`hwp_${war}_${chapter}`] = by; }
}
const note = (s: GameState, power: string, name: string) => pastRulers(s, POWER_DEFS[power]).find((r) => r.name === name)?.note;
const place = (s: GameState, prov: string, name: string) =>
  PROVINCE_DETAIL[prov].places.filter((p) => (p.from === undefined || s.year >= p.from) && (p.to === undefined || s.year < p.to)).filter((p) => p.name === name).map((p) => asTold(s, p));

describe('R495: how a day stands in this game', () => {
  it('as history, yours (by you or a forebear), or the other way', () => {
    const s = game(-150);
    const r = { war: 'hannibal', chapter: 'zama', yours: 'beaten by {you} at Zama, in {your} year', other: 'the victor of Zama' };
    expect(dayStands(s, 'hannibal', 'zama')).toBe('history');
    expect(retell(s, 'beaten at Zama', r)).toBe('beaten at Zama');
    fought(s, 'hannibal', 'zama', 'won', s.playerId);
    expect(dayStands(s, 'hannibal', 'zama')).toBe('yours');
    expect(retell(s, 'beaten at Zama', r)).toBe('beaten by you at Zama, in your year');
    // play has passed to the heir: the forebear is named
    const old = Object.values(s.people).find((p) => p.id !== s.playerId && p.cognomen)!;
    s.sflags.hwp_hannibal_zama = old.id;
    const name = `${old.praenomen} ${old.nomen} ${old.cognomen}`;
    expect(retell(s, 'beaten at Zama', r)).toBe(`beaten by ${name} at Zama, in ${name}${name.endsWith('s') ? '\'' : '\'s'} year`);
    // won back by history's general after you lost it: the day is his, as history has it
    fought(s, 'hannibal', 'zama', 'won');
    delete s.sflags.hwy_hannibal_zama;
    expect(dayStands(s, 'hannibal', 'zama')).toBe('history');
    fought(s, 'hannibal', 'zama', 'lost');
    expect(dayStands(s, 'hannibal', 'zama')).toBe('other');
    expect(retell(s, 'beaten at Zama', r)).toBe('the victor of Zama');
  });

  it('waits while the war is still to break out before the day, or burns, or stands in its peace', () => {
    const s = game(-115);
    expect(dayCome(s, 'cimbri', 'aquae')).toBe(false); // the Cimbric war is still to come
    s.sflags.hw_cimbri = '-113';
    s.year = -104;
    s.world.wars.push({ id: 'w_c', name: 'the Cimbri', province: 'gallia_transalpina', enemyStrength: 60, startedYear: -113, progress: 0, severity: 3, hist: 'cimbri' } as never);
    expect(dayCome(s, 'cimbri', 'aquae')).toBe(false); // burning, the day not yet fought
    expect(retell(s, 'Marius destroyed the Teutones', { war: 'cimbri', chapter: 'aquae' })).toBeUndefined();
    s.sflags.hwc_cimbri_aquae = 'won';
    expect(dayCome(s, 'cimbri', 'aquae')).toBe(true);
    // a game that began after the war, or a war that missed its years: history has it
    const t = game(-60, 'catiline');
    expect(dayCome(t, 'cimbri', 'aquae')).toBe(true);
    t.sflags.hw_carrhae = 'missed';
    expect(dayCome(t, 'carrhae', 'carrhae')).toBe(true);
    // a war at its peace waits for the day after the peace (the Dacian bridge of AD 105)
    const d = game(103, 'trajan');
    d.sflags.hw_dacia = '101'; d.sflags.hwt_dacia = '102';
    expect(dayCome(d, 'dacia', 'bridge')).toBe(false);
  });

  it('keeps which man of the house led the day (applyChapter)', () => {
    const s = game(-202, 'hannibal');
    const def = HIST_BY_ID.hannibal;
    const war = { id: 'w_h', name: 'Hannibal', province: 'africa', enemyStrength: 50, startedYear: -218, progress: 60, severity: 3, hist: 'hannibal', chapter: 16 } as War;
    s.world.wars.push(war);
    applyChapter(s, war, def.chapters.find((c) => c.id === 'zama')!, true, 'you', false);
    expect(s.sflags.hwp_hannibal_zama).toBe(s.playerId);
    expect(dayStands(s, 'hannibal', 'zama')).toBe('yours');
  });
});

describe('R495: the World card remembers', () => {
  it('Masinissa and Hannibal after a Zama you won, or Rome lost', () => {
    const s = game(-140);
    expect(note(s, 'numidia', 'Masinissa')).toMatch(/^Scipio's friend at Zama/);
    expect(note(s, 'carthage', 'Hannibal')).toMatch(/beaten at Zama, made suffete/);
    fought(s, 'hannibal', 'zama', 'won', s.playerId);
    expect(note(s, 'numidia', 'Masinissa')).toBe('who led the Numidian horse for you at Zama, and rode bareback into his nineties');
    expect(note(s, 'carthage', 'Hannibal')).toMatch(/beaten by you at Zama/);
    fought(s, 'hannibal', 'zama', 'lost');
    delete s.sflags.hwy_hannibal_zama;
    expect(note(s, 'numidia', 'Masinissa')).toBe('Rome\'s friend against Hannibal, who rode bareback into his nineties');
    expect(note(s, 'carthage', 'Hannibal')).toMatch(/he beat the Romans at Zama and lost the war all the same/);
  });

  it('the Parthians and Carrhae: the line waits for the battle, and tells it as it went', () => {
    const s = game(-53, 'catiline');
    s.month = 2; // March 53 BC: Crassus is in Mesopotamia, the battle not yet fought
    s.sflags.hw_carrhae = '-54';
    s.world.wars.push({ id: 'w_p', name: 'the Parthians', province: 'syria', enemyStrength: 75, startedYear: -54, progress: 0, severity: 3, hist: 'carrhae', chapter: 1 } as never);
    const p = POWER_DEFS.parthia;
    expect(sketchIn(p, s.year, s)).not.toMatch(/Carrhae/);
    s.world.wars = [];
    s.sflags.hwc_carrhae_carrhae = 'lost';
    expect(sketchIn(p, s.year, s)).toMatch(/They destroyed Crassus at Carrhae/);
    s.sflags.hwc_carrhae_carrhae = 'won';
    expect(sketchIn(p, s.year, s)).toMatch(/A Roman army beat them at Carrhae, and the eagles stayed with the legions\./);
    expect(sketchIn(p, s.year, s)).not.toMatch(/destroyed Crassus/);
    s.year = -30;
    expect(note(s, 'parthia', 'Orodes II')).toBe('whose general Surena was beaten by the Romans at Carrhae');
    fought(s, 'carrhae', 'carrhae', 'lost', s.playerId);
    expect(note(s, 'parthia', 'Orodes II')).toBe('whose general Surena destroyed a Roman army under your command at Carrhae');
    // without the game, the sketch reads as history (a card drawn for no game)
    expect(sketchIn(p, -30)).toMatch(/They destroyed Crassus at Carrhae/);
  });

  it('the kings of the north and of Africa, and the Massiliots, each as their day went', () => {
    const s = game(-80);
    fought(s, 'cimbri', 'aquae', 'won', s.playerId);
    fought(s, 'cimbri', 'vercellae', 'lost');
    fought(s, 'jugurtha', 'bocchus', 'won', s.playerId);
    expect(note(s, 'germans', 'Teutobod')).toMatch(/taken after your victory at Aquae Sextiae/);
    expect(note(s, 'germans', 'Boiorix')).toBe('king of the Cimbri, who asked the Romans to name the day and the field, and beat them at Vercellae');
    expect(note(s, 'mauri', 'Bocchus')).toBe('Jugurtha\'s father-in-law, who joined him against Rome and then left him to you in 105 BC');
    expect(sketchIn(POWER_DEFS.massilia, s.year, s)).toMatch(/After you destroyed the Teutones near Aquae Sextiae/);
    const g = game(-40, 'catiline');
    fought(g, 'gaul', 'alesia', 'won', g.playerId);
    expect(note(g, 'gauls', 'Vercingetorix')).toMatch(/surrendered to you at Alesia$/);
  });

  it('Cniva after an Abritus Rome won', () => {
    const s = game(260, 'decius');
    expect(note(s, 'goths', 'Cniva')).toMatch(/where both fell/);
    fought(s, 'goths', 'abritus', 'won');
    expect(note(s, 'goths', 'Cniva')).toBe('who took Philippopolis and was beaten by the Romans in the marshes at Abritus in AD 251');
  });
});

describe('R495: the news and the province maps remember', () => {
  it('the boy-king of Syracuse mocks Cannae only where Rome lost it', () => {
    const n = FOREIGN_NEWS.find((x) => x.id === 'hieronymus_turns')!;
    expect(n.after).toEqual({ war: 'hannibal', chapter: 'cannae' });
    const s = game(-214, 'hannibal');
    s.sflags.hwc_hannibal_cannae = 'lost';
    expect(newsText(s, n)).toMatch(/how the battle at Cannae had gone/);
    s.sflags.hwc_hannibal_cannae = 'won';
    expect(newsText(s, n)).toMatch(/what Rome would pay him for it, since Carthage had offered him half of Sicily/);
    expect(newsText(s, n)).not.toMatch(/Cannae/);
  });

  it('Cannae is a granary until its day, then the battle as it went', () => {
    const s = game(-218, 'hannibal');
    s.sflags.hw_hannibal = '-218';
    s.world.wars.push({ id: 'w_h', name: 'Hannibal', province: 'italia', enemyStrength: 80, startedYear: -218, progress: 0, severity: 3, hist: 'hannibal', chapter: 0 } as never);
    const [before] = place(s, 'italia', 'Cannae');
    expect(before.note).toBe('the granary');
    expect(before.desc).toMatch(/where the armies keep their corn/);
    s.year = -216; s.month = 8;
    s.sflags.hwc_hannibal_cannae = 'lost';
    expect(place(s, 'italia', 'Cannae')[0].desc).toBe('Where Hannibal destroyed eight legions in an afternoon.');
    expect(place(s, 'italia', 'Cannae')[0].note).toBe('216 BC');
    s.sflags.hwc_hannibal_cannae = 'won';
    expect(place(s, 'italia', 'Cannae')[0].desc).toBe('Where the Romans beat Hannibal in 216 BC.');
  });

  it('Zama, Aquae Sextiae, Arausio and Numantia; Thapsus waits for 46 BC', () => {
    const s = game(-120);
    fought(s, 'hannibal', 'zama', 'won', s.playerId);
    expect(place(s, 'africa', 'Zama')[0].desc).toBe('Where you beat Hannibal and ended the war.');
    expect(place(s, 'africa', 'Thapsus').map((p) => p.desc)).toEqual(['A harbour town on the coast south of Hadrumetum.']);
    expect(place(s, 'gallia_transalpina', 'Aquae Sextiae')[0].desc).toBe('Rome\'s first fort in Gaul, built by the hot springs.');
    expect(place(s, 'gallia_transalpina', 'Arausio')[0].desc).toBe('A Gallic town on the road up the Rhone valley.');
    s.year = -90;
    s.sflags.hw_cimbri = '-113';
    s.sflags.hwc_cimbri_arausio = 'won';
    s.sflags.hwc_cimbri_aquae = 'won';
    expect(place(s, 'gallia_transalpina', 'Arausio')[0].desc).toBe('In 105 BC a Roman army beat the Cimbri here.');
    expect(place(s, 'gallia_transalpina', 'Aquae Sextiae')[0].desc).toMatch(/Marius destroyed the Teutones here in 102 BC/);
    s.year = -40;
    expect(place(s, 'africa', 'Thapsus').map((p) => p.desc)).toEqual(['Caesar crushed the last Pompeians here in 46 BC.']);
    // Numantia in 133 BC: the stronghold until it falls, then the ruin
    const n = game(-133);
    n.sflags.hw_numantia = '-140';
    n.world.wars.push({ id: 'w_n', name: 'the Numantines', province: 'hispania_citerior', enemyStrength: 50, startedYear: -140, progress: 50, severity: 2, hist: 'numantia', chapter: 7 } as never);
    const [held] = place(n, 'hispania_citerior', 'Numantia');
    expect(held.kind).toBe('town');
    expect(held.note).toBe('Celtiberian stronghold');
    n.world.wars = [];
    fought(n, 'numantia', 'fall', 'won', n.playerId);
    const [fell] = place(n, 'hispania_citerior', 'Numantia');
    expect(fell.kind).toBe('ruin');
    expect(fell.desc).toBe('Starved out and burned by you.');
  });
});
