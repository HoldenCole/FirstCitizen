// R485: kings Rome knew by name. The gaps in the dated ruler lists of data/powersWest.ts and data/powersEast.ts are
// filled where an ancient writer names the man: Thrace, Mauretania, Dacia, the Goths, the Sarmatians, the Germans, Gaul,
// Spain, Britain, Pontus, the Seleucids, the Nabataeans, Armenia and Arabia Felix.
import { describe, expect, it } from 'vitest';
import { POWER_DEFS, rulerIn } from '../src/data/powers';
import { createNewGame } from '../src/engine/newgame';
import { rulerNow } from '../src/engine/foreignState';
import { pastRulers, reignSpan } from '../src/ui/world';
import { citiesIn } from '../src/engine/provinces';
import { assizeTowns, seatOf } from '../src/engine/conventus';
import { PROVINCE_DETAIL } from '../src/data/provinceDetail';

const king = (id: string, y: number) => rulerIn(POWER_DEFS[id], y);

describe('R485: kings Rome knew by name', () => {
  it('names the king of each filled year', () => {
    const want: [string, number, string][] = [
      ['thracians', -44, 'Rhascuporis'], ['thracians', -15, 'Rhoemetalces'],
      ['mauri', -81, 'Ascalis'], ['mauri', -62, 'Mastanesosus'],
      ['dacians', -31, 'Dicomes'], ['dacians', -30, 'Cotiso'], ['dacians', 85, 'Duras'],
      ['goths', 248, 'Ostrogotha'], ['goths', 340, 'Geberic'], ['goths', 360, 'Ermanaric'], ['goths', 370, 'Athanaric'],
      ['sarmatians', 174, 'Banadaspus'], ['sarmatians', 322, 'Rausimod'],
      ['germans', 30, 'Vannius'], ['germans', 69, 'Julius Civilis'], ['germans', 360, 'Vadomarius'], ['germans', 374, 'Macrianus'],
      ['gauls', -54, 'Ambiorix'],
      ['iberians', -180, 'Thurrus'], ['iberians', -153, 'Carus'], ['iberians', -133, 'Rhetogenes'],
      ['britons', 41, 'Togodumnus'], ['britons', 43, 'Caratacus'],
      ['pontus', -200, 'Mithridates'], ['pontus', -189, 'Pharnaces I'],
      ['seleucids', -96, 'Seleucus VI'], ['seleucids', -91, 'Demetrius III'], ['seleucids', -85, 'Antiochus XII'],
      ['nabataeans', -169, 'Aretas I'], ['nabataeans', -98, 'Aretas II'], ['nabataeans', -96, 'Obodas I'],
      ['armenia', -100, 'Artavasdes I'], ['armenia', -4, 'Artavasdes III'], ['armenia', 1, 'Tigranes IV'],
      ['armenia', 260, 'Hormizd-Ardashir'], ['armenia', 280, 'Narseh'], ['armenia', 290, 'Tiridates III'],
      ['arabia_felix', 55, 'Charibael'],
    ];
    const got = want.map(([id, y]) => `${id} ${y}: ${king(id, y)?.name ?? '-'}`);
    expect(got).toEqual(want.map(([id, y, n]) => `${id} ${y}: ${n}`));
  });

  it('keeps each list in order of accession, every reign inside its realm\'s years and sourced', () => {
    const added = new Set(['Rhascuporis', 'Rhoemetalces', 'Ascalis', 'Mastanesosus', 'Dicomes', 'Cotiso', 'Duras', 'Ostrogotha', 'Geberic',
      'Ermanaric', 'Banadaspus', 'Rausimod', 'Vannius', 'Julius Civilis', 'Vadomarius', 'Macrianus', 'Ambiorix', 'Thurrus', 'Carus',
      'Rhetogenes', 'Togodumnus', 'Mithridates', 'Seleucus VI', 'Demetrius III', 'Antiochus XII', 'Aretas I', 'Aretas II',
      'Artavasdes I', 'Tigranes IV', 'Artavasdes III', 'Hormizd-Ardashir', 'Narseh', 'Charibael']);
    const bad: string[] = [];
    for (const id of ['thracians', 'mauri', 'dacians', 'goths', 'sarmatians', 'germans', 'gauls', 'iberians', 'britons', 'pontus', 'seleucids', 'nabataeans', 'armenia', 'arabia_felix']) {
      const d = POWER_DEFS[id];
      d.rulers.forEach((r, i) => {
        if (r.to < r.from) bad.push(`${id}: ${r.name} ends before he begins`);
        if (i && d.rulers[i - 1].from > r.from) bad.push(`${id}: ${r.name} out of order`);
        if (!added.has(r.name)) return;
        if (r.from < d.from || (d.to !== undefined && r.to > d.to)) bad.push(`${id}: ${r.name} outside the realm's years`);
        if (!r.note || !/\([^()]*\)$/.test(r.note)) bad.push(`${id}: ${r.name} has no sourced note`);
      });
    }
    expect(bad).toEqual([]);
  });

  it('gives the regent and the Persian prince their own titles', () => {
    expect(king('thracians', -15)?.title).toBe('regent');
    expect(king('thracians', -10)?.title).toBeUndefined();
    expect(king('armenia', 260)?.title).toBe('great king');
  });

  it('the World card folds the rulers before this one, newest first, with what the writers remember', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 4852, scenario: 'catiline' });
    s.year = 47;
    const past = pastRulers(s, POWER_DEFS.thracians);
    expect(past[0].name).toBe('Rhoemetalces III');
    expect(past.map((r) => r.name)).toContain('Rhascuporis');
    const regent = past.find((r) => r.title === 'regent')!;
    expect(regent.span).toBe('16–13 BC');
    expect(regent.note).toMatch(/Dio 54\.20/);
    // only reigns already over: the king of this year is not among them, so the card tells no future
    s.year = -45;
    expect(pastRulers(s, POWER_DEFS.thracians).map((r) => r.name)).not.toContain('Rhascuporis');
    s.year = 61;
    expect(pastRulers(s, POWER_DEFS.britons).map((r) => r.name)).not.toContain('Boudica');
    expect(pastRulers(s, POWER_DEFS.britons).find((r) => r.name === 'Togodumnus')?.span).toBe('AD 41–42');
    expect(reignSpan(-4, 6)).toBe('4 BC–AD 6');
    expect(reignSpan(-62, -62)).toBe('62 BC');
  });

  it('the World card names the new king for a year that had none', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 4851, scenario: 'catiline' });
    s.year = -30;
    expect(rulerNow(s, 'dacians')).toBe('Cotiso');
    s.year = -62;
    expect(rulerNow(s, 'mauri')).toBe('Mastanesosus');
  });

  it('a free city is no town of the province: Syracuse before 211 BC, Massilia before 49 BC', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 4853, scenario: 'hannibal' });
    expect(citiesIn('sicilia', -215)).not.toContain('Syracuse');
    expect(citiesIn('sicilia', -215)?.[0]).toBe('Lilybaeum');
    expect(citiesIn('sicilia', -200)?.[0]).toBe('Syracuse');
    expect(assizeTowns('sicilia', -215)).not.toContain('Syracuse');
    s.year = -215;
    expect(seatOf(s, 'sicilia')).toBe('Lilybaeum');
    s.year = -150;
    expect(seatOf(s, 'sicilia')).toBe('Syracuse');
    expect(citiesIn('gallia_transalpina', -60)).not.toContain('Massilia');
    expect(citiesIn('gallia_transalpina', -40)).toContain('Massilia');
    expect(citiesIn('gallia_transalpina', -120)).not.toContain('Narbo');
  });

  it('Henna is Ceres\' town until the slave war of 135 BC begins there', () => {
    const live = (p: { from?: number; to?: number }, y: number) => (p.from === undefined || y >= p.from) && (p.to === undefined || y < p.to);
    const henna = (y: number) => PROVINCE_DETAIL.sicilia.places.filter((p) => p.name === 'Henna' && live(p, y));
    expect(henna(-150).map((p) => p.note)).toEqual(['the shrine of Ceres']);
    expect(henna(-135).map((p) => p.note)).toEqual(['slave revolts']);
    expect(henna(-150)[0].desc).not.toMatch(/slave/);
  });
});
