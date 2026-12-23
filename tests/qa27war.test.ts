// QA 27: the war news named whoever governed the province for famous deeds ("the army of L. Furius Camillus bought its life
// with a treaty" at Numantia; "L. Verginius Rufus held Vetera"); one town list served every province (Cales and Bibracte
// stormed in Transalpine Gaul, Cales twice), and works carried the same name twice; and the provincials raised a statue to a
// just governor every month he governed. Now a famous beat tells its own history, each province has its own towns, never
// repeated in a command, a second work of the name is called the second, and there is one statue a command.
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { applyChapter, histWarsMonthly } from '../src/engine/histwars';
import { HIST_BY_ID } from '../src/data/histwars';
import { giveCommand, governJustly } from '../src/engine/military';
import { PROVINCE_TOWNS, provinceTowns, siegeTown, workName } from '../src/engine/provinces';
import { provState } from '../src/engine/provstate';
import { performAction } from '../src/engine/actions';
import { endMonth } from '../src/engine/turn';
import type { GameState, War } from '../src/engine/types';

function fresh(seed = 5): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' });
  s.pending = [];
  return s;
}

function histWar(s: GameState, hist: string, province: string, startedYear: number): War {
  const w: War = { id: `w_${hist}`, name: HIST_BY_ID[hist].name, province, enemyStrength: 50, startedYear, progress: 0, severity: 2, hist, chapter: 0 };
  s.world.wars = [w];
  return w;
}

describe('historical beats name history\'s commanders', () => {
  it('the Numantine treaty is Mancinus\'s, in 137 BC, never the governor\'s', () => {
    const def = HIST_BY_ID.numantia;
    const treaty = def.chapters.find((c) => c.id === 'treaty')!;
    expect(def.from + treaty.at).toBe(-137);
    for (const good of [true, false]) {
      const s = fresh();
      const w = histWar(s, 'numantia', 'hispania_citerior', -140);
      const news = applyChapter(s, w, treaty, good, 'L. Furius Camillus', true);
      expect(news).toContain('Mancinus');
      expect(news).not.toContain('Camillus');
      expect(news).not.toContain('{gov}');
    }
    // through the monthly news itself, with whoever governs Spain
    let seen = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const s = fresh(seed);
      s.year = -137; s.month = 4; s.flags.hwYear = s.year;
      histWar(s, 'numantia', 'hispania_citerior', -140);
      for (let i = 0; i < 60 && !s.sflags.hwc_numantia_treaty; i++) histWarsMonthly(s);
      const line = s.log.find((l) => l.text.startsWith('Trapped in the Fog:'));
      if (!line) continue;
      seen++;
      expect(line.text).toContain('C. Hostilius Mancinus');
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('Vetera is never said to have held when history is told; it falls under Munius Lupercus', () => {
    const ch = HIST_BY_ID.batavi.chapters.find((c) => c.id === 'vetera')!;
    for (const good of [true, false]) {
      const s = fresh();
      const w = histWar(s, 'batavi', HIST_BY_ID.batavi.province, 69);
      const news = applyChapter(s, w, ch, good, 'L. Verginius Rufus', true);
      expect(news).not.toMatch(/holds? Vetera|Vetera (?:holds|held)|held Vetera/);
      expect(news).not.toContain('Verginius');
      expect(news).toMatch(/surrenders|falls/);
    }
    expect(ch.npcNews![0]).toContain('Munius Lupercus');
  });
});

describe('each province besieges its own towns', () => {
  it('Transalpine Gaul never yields Cales or Bibracte, and no town twice in a command', () => {
    const s = fresh();
    s.year = -52;
    s.world.wars = [{ id: 'wc', name: 'the Cimbri', province: 'gallia_transalpina', enemyStrength: 40, startedYear: s.year, progress: 0, severity: 2 }];
    giveCommand(s, 'consul', 'gallia_transalpina', { years: 3 });
    s.pending = [];
    const list = PROVINCE_TOWNS.gallia_transalpina;
    const named: string[] = [];
    for (let i = 0; i < list.length + 3; i++) {
      const t = siegeTown(s, 'gallia_transalpina');
      expect(t).not.toMatch(/Cales|Bibracte|Durocortorum|Massilia/);
      const name = list.find((n) => t.endsWith(` ${n}`));
      if (i < list.length) expect(name).toBeDefined();
      if (name) named.push(name);
      else expect(t).toMatch(/^the enemy's /);
    }
    expect(new Set(named).size).toBe(named.length);
    expect(named.length).toBe(list.length);
    // a new command starts the record afresh
    s.player.command = undefined;
    s.month = s.month === 12 ? 1 : s.month + 1;
    if (s.month === 1) s.year += 1;
    giveCommand(s, 'consul', 'gallia_transalpina', { years: 1 });
    const again = siegeTown(s, 'gallia_transalpina');
    expect(list.some((n) => again.endsWith(` ${n}`))).toBe(true);
    // in 109 BC Caesar's Gaul is not yet a Roman war: only the towns of the old province
    s.year = -109;
    expect(provinceTowns(s, 'gallia_transalpina')).toEqual(['Tolosa', 'Solonium']);
    expect(PROVINCE_TOWNS.gallia_transalpina).not.toContain('Bibracte');
    // a province with no list gets a nameless place, not a wrong name
    expect(siegeTown(s, 'nowhere')).toMatch(/^the enemy's /);
  });

  it('a second work of the same name is called the second', () => {
    const s = fresh();
    expect(workName(s, 'road', 'Caecilius')).toBe('Via Caecilia');
    provState(s, 'gallia_transalpina').works.push({ type: 'road', name: 'Via Caecilia', year: -108, by: 'Caecilius' });
    expect(workName(s, 'road', 'Caecilius')).toBe('the second Via Caecilia');
    provState(s, 'africa').works.push({ type: 'road', name: 'the second Via Caecilia', year: -102, by: 'Caecilius' });
    expect(workName(s, 'road', 'Caecilius')).toBe('the third Via Caecilia');
    expect(workName(s, 'aqueduct', 'Caecilius')).toBe('Aqua Caecilia');
  });
});

describe('one statue a command', () => {
  it('governing justly month after month raises one statue, and its dignitas comes once', () => {
    const s = fresh(7);
    giveCommand(s, 'consul', 'macedonia', { years: 2 });
    s.pending = [];
    const pc = s.people[s.playerId];
    const texts: string[] = [];
    const gains: number[] = [];
    for (let m = 0; m < 30 && s.player.command && !s.gameOver; m++) {
      const before = pc.dignitas;
      texts.push(performAction(s, 'govern'));
      gains.push(pc.dignitas - before);
      s.pending = [];
      endMonth(s);
      s.pending = [];
    }
    expect(texts.length).toBeGreaterThan(6);
    expect(texts.filter((t) => t.includes('raise a statue')).length).toBe(1);
    // the line states what it gives, and the statue's +3 comes only once
    texts.forEach((t, i) => expect(t).toContain(`+${gains[i]} Dignitas`));
    expect(gains.filter((g) => g === 3).length).toBe(1);
  });

  it('a new command may earn a new statue', () => {
    const s = fresh(8);
    giveCommand(s, 'consul', 'asia', { years: 1 });
    expect(governJustly(s)).toContain('raise a statue');
    expect(governJustly(s)).not.toContain('raise a statue');
    s.player.command = undefined;
    s.year += 1;
    giveCommand(s, 'consul', 'asia', { years: 1 });
    expect(governJustly(s)).toContain('raise a statue');
  });
});
