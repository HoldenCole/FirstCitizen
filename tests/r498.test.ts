// R498: the gods beyond the frontier, and your own gods. The Gods view marks the sanctuaries of the peoples beyond Rome's
// frontiers in the years Rome knew them (the Germans' groves, Zalmoxis' city, Armenia's temples, Anahita's fire, Dushara,
// Ammon, Philae, the Syrian Goddess), each with its dated story. The road of a god you worship yourself is edged in gold
// and says so, and the god a friend abroad sent your house has a gold road of its own from his country.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { rel } from '../src/engine/religionState';
import { SACRA, inRuin, sacrumLines } from '../src/data/sacra';
import { POWER_DEFS, seatIn } from '../src/data/powers';
import { SEAS } from '../src/data/mapRegions';
import { project } from '../src/data/mapPath';
import { hostTown } from '../src/engine/hospites';
import { friendGods, godRoadLine, godsSummary, ownGodRoads, sacraNow, sacrumLine } from '../src/ui/mapGods';
import { mapLayout } from '../src/ui/map';
import type { Exterus, GameState } from '../src/engine/types';

const game = (scenario: string, year: number, month = 4): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 498, scenario } as never);
  s.pending = []; s.year = year; s.month = month;
  return s;
};
const ids = (s: GameState): string[] => sacraNow(s).map((x) => x.id);
const sac = (id: string) => SACRA.find((x) => x.id === id)!;
const BEYOND = ['semnones', 'tanfana', 'baduhenna', 'ubii', 'sarmizegetusa', 'ashtishat', 'istakhr', 'petra', 'ammon', 'philae', 'hierapolis'];
type Box = [number, number, number, number];
const overlaps = (a: Box, b: Box): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const textBox = (x: number, y: number, text: string, size: number, anchor: string, k: number): Box => {
  const w = text.length * size * k;
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return [x0, y - size * 0.75, x0 + w, y + size * 0.2];
};
/** A guest-friend of the house abroad who sent it his people's god (engine/deusHospitis.ts). */
const withGod = (s: GameState, deus: NonNullable<Exterus['deus']>, at?: Exterus['at']): string => {
  const key = 'cappadocia|Ariarathes';
  s.exteri = { ...(s.exteri ?? {}), [key]: { name: 'Ariarathes', power: 'cappadocia', role: 'friend', since: -95, by: s.playerId, notes: [], deus, ...(at ? { at } : {}) } };
  return key;
};

describe('R498: the gods beyond the frontier, by year', () => {
  it('each stands from the year Rome knew it, and the timeless ones from the first start', () => {
    const social = ids(game('social', -91));
    for (const id of ['ammon', 'philae', 'hierapolis']) expect(social, id).toContain(id);
    for (const id of ['sarmizegetusa', 'ashtishat', 'petra', 'ubii', 'semnones', 'tanfana', 'baduhenna', 'istakhr']) expect(social, id).not.toContain(id);
    expect(ids(game('catiline', -60))).toEqual(expect.arrayContaining(['sarmizegetusa', 'ashtishat', 'petra']));
    expect(ids(game('catiline', -3))).not.toContain('ubii');
    expect(ids(game('catiline', -2))).toContain('ubii');
    expect(ids(game('nero', 4))).not.toContain('semnones');
    expect(ids(game('nero', 5))).toContain('semnones');
    expect(ids(game('nero', 14, 8))).not.toContain('tanfana');
    expect(ids(game('nero', 14, 9))).toContain('tanfana');
    expect(ids(game('nero', 27))).not.toContain('baduhenna');
    expect(ids(game('nero', 28))).toContain('baduhenna');
    expect(ids(game('decius', 223))).not.toContain('istakhr');
    expect(ids(game('decius', 224))).toContain('istakhr');
  });
  it('a sanctuary razed or pulled down lies in ash from its month', () => {
    expect(inRuin(sac('tanfana'), 14, 9)).toBe(true);
    expect(inRuin(sac('sarmizegetusa'), 106, 6)).toBe(false);
    expect(inRuin(sac('sarmizegetusa'), 106, 7)).toBe(true);
    expect(inRuin(sac('ashtishat'), 300, 11)).toBe(false);
    expect(inRuin(sac('ashtishat'), 301, 0)).toBe(true);
    for (const id of ['semnones', 'baduhenna', 'ubii', 'istakhr', 'petra', 'ammon', 'philae', 'hierapolis']) expect(inRuin(sac(id), 300, 0), id).toBe(false);
  });
  it('each has a line from its first month, and no line before it', () => {
    for (const id of BEYOND) {
      const x = sac(id);
      expect(sacrumLines(x.lines, x.from, x.fromMonth ?? 0).length, id).toBeGreaterThan(0);
      for (const l of x.lines) expect(l.from * 12 + (l.fromMonth ?? 0), `${id}: ${l.text.slice(0, 30)}`).toBeGreaterThanOrEqual(x.from * 12 + (x.fromMonth ?? 0));
    }
  });
});

describe('R498: their stories, told to the year', () => {
  it('Zalmoxis\' city: Burebista\'s priest, the first war\'s terms, Trajan\'s sack', () => {
    const at = (y: number, m = 4) => sacrumLine(game('trajan', y, m), 'sarmizegetusa');
    expect(at(-50)).toContain('Decaeneus sits at King Burebista\'s side');
    expect(at(-50)).not.toContain('(60 BC)');
    expect(at(-40)).not.toContain('Decaeneus');
    expect(at(103)).toContain('a Roman garrison holds his city');
    expect(at(105)).not.toContain('garrison');
    expect(at(106, 6)).not.toContain('Sargetia');
    expect(at(106, 8)).toContain('under the bed of the river Sargetia (AD 106).');
  });
  it('Philae: Gallus\' boast, then his fall; Diocletian\'s frontier', () => {
    const at = (y: number, m = 4) => sacrumLine(game('nero', y, m), 'philae');
    expect(at(-29, 2)).not.toContain('Gallus');
    expect(at(-29, 3)).toContain('neither Rome nor the kings of Egypt had gone before (29 BC)');
    expect(at(-28)).not.toContain('took his own life');
    expect(at(-26)).toContain('Gallus took his own life (26 BC)');
    expect(at(297)).not.toContain('Blemmyes');
    expect(at(298)).toContain('share its temples');
  });
  it('the Germans\' groves and altar, Ammon, Hierapolis and Istakhr', () => {
    expect(sacrumLine(game('nero', 50), 'semnones')).not.toContain('Masyus');
    expect(sacrumLine(game('nero', 92), 'semnones')).toContain('Masyus went to Rome with Ganna');
    expect(sacrumLine(game('nero', 92), 'semnones')).toMatch(/^The Semnones' grove, where every people of the Suebi/);
    expect(sacrumLine(game('nero', 14, 9), 'tanfana')).toContain('levelled it to the ground (AD 14).');
    expect(sacrumLine(game('nero', 28), 'baduhenna')).toContain('nine hundred Roman soldiers (AD 28).');
    expect(sacrumLine(game('nero', 8), 'ubii')).not.toContain('Segimundus');
    expect(sacrumLine(game('nero', 9), 'ubii')).toContain('Segimundus');
    expect(sacrumLine(game('social', -50), 'ammon')).not.toContain('fallen silent');
    expect(sacrumLine(game('social', -20), 'ammon')).toContain('fallen silent');
    expect(sacrumLine(game('social', -20), 'ammon')).not.toContain('(25 BC)');
    expect(sacrumLine(game('social', -55), 'hierapolis')).not.toContain('Crassus');
    expect(sacrumLine(game('social', -54), 'hierapolis')).toContain('he fell over him (54 BC).');
    expect(sacrumLine(game('decius', 279), 'istakhr')).not.toContain('Kartir');
    expect(sacrumLine(game('decius', 280), 'istakhr')).toContain('Kartir');
    expect(sacrumLine(game('constantine', 312), 'ashtishat')).toContain('the first church of Armenia was built on their ground (AD 301).');
    expect(sacrumLine(game('trajan', 107), 'petra')).toContain('the province of Arabia');
  });
  it('no source is named in the player\'s text', () => {
    for (const id of BEYOND) for (const l of sac(id).lines) expect(l.text, id).not.toMatch(/Tacitus|Strabo|Dio\b|Herodotus|Agathangelos|Tabari|Procopius|Lucian|Plutarch|Arrian|Suda/);
  });
});

describe('R498: your own gods', () => {
  it('the road of a god you worship yourself is yours, and says so', () => {
    const s = game('trajan', 120);
    expect(ownGodRoads(s).size).toBe(0);
    rel(s).cults.push('mithras', 'isis', 'bacchus');
    expect([...ownGodRoads(s)].sort()).toEqual(['bacchus', 'isis', 'mithras']);
    const L = mapLayout(s, 'known', 'gods');
    expect(L.gods.roads.find((r) => r.id === 'mithras')?.mine).toBe(true);
    expect(L.gods.roads.find((r) => r.id === 'isis')?.mine).toBe(true);
    expect(L.gods.roads.find((r) => r.id === 'asclepius')?.mine).toBe(false);
    expect(godRoadLine(s, 'mithras')).toMatch(/You are one of his initiates\.$/);
    expect(godRoadLine(s, 'isis')).toMatch(/You are one of her initiates\.$/);
    expect(godRoadLine(s, 'asclepius')).not.toContain('initiates');
    // Bacchus' road is long gone by AD 120: the line beneath the map names only the gods drawn
    expect(godsSummary(s)).toContain('You worship Isis and Mithras yourself.');
  });
  it('a Christian is told so on Christ\'s road, as before', () => {
    const s = game('constantine', 313);
    rel(s).cults.push('christ');
    expect(godRoadLine(s, 'christ')).toMatch(/You are one of them\.$/);
    expect(godsSummary(s)).toContain('You worship Christ yourself.');
  });
  it('the god a friend abroad sent your house has a road from his country, and tells where it stands', () => {
    const s = game('social', -90);
    expect(friendGods(s)).toEqual([]);
    const key = withGod(s, { short: 'the bronze Ma', where: 'home' });
    const from = hostTown('cappadocia', 'Ariarathes', -95);
    expect(godRoadLine(s, `x:${key}`)).toBe(`The bronze Ma, which your guest-friend Ariarathes sent your house from ${from}, stands in your household shrine, beside the Lares.`);
    const L = mapLayout(s, 'known', 'gods');
    const r = L.gods.roads.find((x) => x.id === `x:${key}`)!;
    expect(r.friend).toBe(key);
    expect(r.state).toBe('devotion');
    expect(r.label).toBe(`The bronze Ma, from ${from}`);
    const seat = seatIn(POWER_DEFS.cappadocia, -95);
    const [ax, ay] = project(seat.lon, seat.lat);
    expect(r.d.startsWith(`M${ax.toFixed(1)} ${ay.toFixed(1)}Q`)).toBe(true);
    expect(godsSummary(s)).toContain('Your house keeps the bronze Ma, sent by a friend abroad.');
  });
  it('a god given to a temple of Rome, or kept in a chest; a dead friend; none while it is on its way', () => {
    const s = game('social', -90);
    const key = withGod(s, { short: 'the bronze Ma', where: 'temple', at: 'the temple of Bellona by the Circus Flaminius' });
    expect(godRoadLine(s, `x:${key}`)).toContain('stands in the temple of Bellona by the Circus Flaminius, with his name on the base.');
    withGod(s, { short: 'the bronze Ma', where: 'kept' }, 'dead');
    expect(godRoadLine(s, `x:${key}`)).toContain('which your late guest-friend Ariarathes sent your house');
    expect(godRoadLine(s, `x:${key}`)).toMatch(/lies in its chest in your house\.$/);
    for (const where of ['sent', 'jerusalem', 'thanks'] as const) {
      withGod(s, { short: 'the bronze Ma', where });
      expect(friendGods(s), where).toEqual([]);
      expect(mapLayout(s, 'known', 'gods').gods.roads.some((x) => x.friend), where).toBe(false);
    }
  });
  it('your own gods are drawn only in the Gods view', () => {
    const s = game('social', -90);
    withGod(s, { short: 'the bronze Ma', where: 'home' });
    rel(s).cults.push('isis');
    for (const view of ['wars', 'trade', 'temper', 'regard', 'life'] as const) expect(mapLayout(s, 'known', view, undefined, -90).gods.roads, view).toEqual([]);
  });
});

describe('R498: the layout beyond the frontier', () => {
  const cases: [string, number, number][] = [['catiline', -54, 4], ['nero', 28, 4], ['trajan', 106, 8], ['decius', 262, 4], ['constantine', 312, 4]];
  it('the marks beyond the frontier are drawn in their frames, with their names clear of the others and of the seas', () => {
    for (const [scen, y, m] of cases) for (const frame of ['known', 'mediterranean', 'east'] as const) {
      const L = mapLayout(game(scen, y, m), frame, 'gods');
      const known = frame !== 'mediterranean', z = frame === 'east' ? 0.5 : 1;
      const seaNames: Box[] = SEAS.filter((n) => (known || !n.wide) && !n.rotate).map((n) => { const [x, yy] = project(...n.at); return textBox(x, yy, n.name, known ? Math.round(n.size * 1.3 * z) : n.size, 'middle', 0.62); });
      const named = L.gods.marks.filter((mk) => mk.word);
      const words: Box[] = named.map((mk) => textBox(mk.word!.x, mk.word!.y, mk.name, mk.fs, mk.word!.a, 0.55));
      for (let i = 0; i < words.length; i++) {
        for (const q of seaNames) expect(overlaps(words[i], q), `${y} ${frame} ${named[i].id}`).toBe(false);
        for (let j = i + 1; j < words.length; j++) expect(overlaps(words[i], words[j]), `${y} ${frame} ${named[i].id}/${named[j].id}`).toBe(false);
      }
    }
    // the known world's frame shows the north and the east: the Germans' groves, Dacia, Armenia, Persia, Arabia, Egypt
    const k28 = mapLayout(game('nero', 28), 'known', 'gods').gods.marks.map((x) => x.id);
    expect(k28).toEqual(expect.arrayContaining(['semnones', 'tanfana', 'baduhenna', 'ubii', 'ashtishat', 'petra', 'ammon', 'philae', 'hierapolis']));
    const k262 = mapLayout(game('decius', 262), 'known', 'gods').gods.marks;
    expect(k262.map((x) => x.id)).toContain('istakhr');
    expect(k262.find((x) => x.id === 'sarmizegetusa')?.ruin).toBe(true);
  });
});
