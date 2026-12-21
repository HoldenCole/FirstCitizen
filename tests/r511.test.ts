// Round 511: a guest-friend made at a dinner in Rome keeps his own name. The scene names him by who he is the night you
// meet ("Pheroras, Herod's brother"); before, that label was kept as his name, so his letters read "A letter from
// Pheroras, Herod's brother at Jerusalem". Now he goes by his own name and his record opens with who he is and how
// your house came to know him; the Dacian war still knows a Bicilis met at the envoys' lodging from one met otherwise.
import { describe, expect, it } from 'vitest';
import '../src/engine/game'; // every module's scenes and actions
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { EVENTS } from '../src/engine/events';
import { foreignOf } from '../src/engine/foreignState';
import { BICILIS_ROME, describeExterus, exterus, recordsNamed } from '../src/engine/exteri';

function at(scenario: string, year: number): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 11, scenario } as never);
  s.year = year; s.month = 0; s.pending = [];
  const pc = s.people[s.playerId];
  pc.senator = true; pc.exiled = false; pc.alive = true;
  s.player.inRome = true; s.player.money = 100_000;
  for (const f of Object.values(s.foreign ?? {})) delete f.friend;
  return s;
}
/** The option that makes the friend, by its label. */
const option = (id: string, label: RegExp) => {
  const o = EVENTS[id].options.find((x) => label.test(x.label));
  if (!o) throw new Error(`no option ${label} in ${id}`);
  return o;
};

const CASES: [string, number, string, string, RegExp, string, RegExp][] = [
  ['hannibal', -189, 'vis_eumenes', 'pergamon', /dinner worthy/, 'Philetaerus', /the king's brother, who stayed late at your table in Rome/],
  ['hannibal', -183, 'vis_demetrius', 'macedon', /^Dine with him/, 'Antigonus', /son of Echecrates, who kept the door while Prince Demetrius dined with you/],
  ['social', -73, 'vis_syrians', 'seleucids', /road home/, 'Seleucus', /Prince Antiochus' brother, who went home from Rome/],
  ['catiline', -40, 'vis_herod', 'judaea', /ships and soldiers/, 'Pheroras', /Herod's brother, your guest-friend for the money your house lent Herod in Rome/],
  ['nero', 89, 'vis_diegis', 'dacians', /Diegis' men/, 'Vezinas', /of King Decebalus' council, who had your name from Diegis' men in Rome/],
  ['trajan', 102, 'vis_dacians', 'dacians', /Seek out the envoys/, 'Bicilis', /the king's companion, who drank with you in Rome/],
];

describe('R511: a guest-friend made at a dinner in Rome keeps his own name', () => {
  for (const [scen, year, id, power, label, name, note] of CASES) {
    it(`${id}: ${name} is kept as "${name}", and his record says who he is`, () => {
      const s = at(scen, year);
      const text = option(id, label).effect(s, {});
      // the night you meet him the scene still says who he is, with its comma
      expect(text).toMatch(new RegExp(`${name}, [^.]*, is your guest-friend`));
      expect(foreignOf(s, power).friend).toBe(name);
      const x = exterus(s, power, name)!;
      expect(x).toBeDefined();
      expect(x.name).toBe(name);
      expect(x.notes[0].t).toMatch(note);
      expect(recordsNamed(s, power, name)).toHaveLength(1);
      // the World tab's line names him once, by his own name, and says who he is
      const line = describeExterus(s, x);
      expect(line.startsWith(`${name}, your house's guest-friend among`)).toBe(true);
      expect(line).not.toMatch(/,\s*,/);
    });
  }

  it('Pheroras still dies in 6 BC: his record keeps the year history gives', () => {
    const s = at('catiline', -40);
    option('vis_herod', /ships and soldiers/).effect(s, {});
    const x = exterus(s, 'judaea', 'Pheroras')!;
    expect(x.born).toBe(-68);
    expect(x.senex?.dies).toBe(-6);
  });

  it('a court where you already have a friend keeps him, and no record is made for the man at the dinner', () => {
    const s = at('hannibal', -189);
    foreignOf(s, 'pergamon').friend = 'Attalus';
    const text = option('vis_eumenes', /dinner worthy/).effect(s, {});
    expect(text).not.toMatch(/is your guest-friend/);
    expect(foreignOf(s, 'pergamon').friend).toBe('Attalus');
    expect(exterus(s, 'pergamon', 'Philetaerus')).toBeUndefined();
  });

  it('the gold under the river: the Dacian war knows the Bicilis who drank with you in Rome', () => {
    const s = at('trajan', 102);
    option('vis_dacians', /Seek out the envoys/).effect(s, {});
    expect(exterus(s, 'dacians', 'Bicilis')!.notes[0].t).toBe(BICILIS_ROME);
    const th = EVENTS.dac_thesaurus;
    expect(th.text(s, {})).toMatch(/drank with you in Rome/);
    // a Bicilis the house knows by another road (the guest-friend lists) is known, but not from the envoys' lodging
    const t = at('trajan', 102);
    foreignOf(t, 'dacians').friend = 'Bicilis';
    expect(th.text(t, {})).toMatch(/You know him, and he knows you at once/);
    expect(th.text(t, {})).not.toMatch(/drank with you/);
    // a save from before Round 511 keeps him under the scene's label, and is read the same
    const u = at('trajan', 102);
    foreignOf(u, 'dacians').friend = 'Bicilis, the king\'s companion';
    expect(th.text(u, {})).toMatch(/drank with you in Rome/);
  });
});
