// Round 478: Friends and foes. A seventh view of the world map paints each people Rome has dealt with by its mind to
// Rome, in the World tab's seven attitude bands from sworn enemies to allies, with the dark red of war over a people
// that fights Rome now, and a gold ring round a client of Rome whatever its mind. A people known only by hearsay stays
// blank parchment, as in every view.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { atWarWithRome, attitudeWord, foreignOf } from '../src/engine/foreignState';
import { footingNow } from '../src/engine/paxSenatus';
import { knownToRome } from '../src/data/firstContact';
import { POWER_DEFS, powerExists } from '../src/data/powers';
import { TEMPERS, TEMPER_COLOUR, TEMPER_WORD, clientOfRome, temperLine, temperOf, temperOfAttitude, temperSummary, warsSummary } from '../src/ui/mapTemper';
import { foreignWarSummary } from '../src/engine/foreignWars';
import type { GameState } from '../src/engine/types';
import { sinceWord } from '../src/ui/world';
import { botMonth } from '../src/sim/bots';
import { describeExterus, exterus, noteExterus } from '../src/engine/exteri';
import { inheritedTie } from '../src/engine/tieAbroad';
import { foreignView } from '../src/engine/foreignState';

const SCENARIOS = ['hannibal', 'gracchi', 'social', 'catiline', 'nero', 'trajan', 'decius', 'diocletian', 'constantine'];
const game = (scenario: string, seed = 478): GameState =>
  createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario } as never);
const standing = (s: GameState) => Object.values(POWER_DEFS).filter((d) => powerExists(d, s.year) && !s.foreign?.[d.id]?.gone);

describe('Friends and foes: the bands', () => {
  it('the seven bands are the World tab\'s attitude words, one to one, on the same thresholds', () => {
    const toBand = new Map<string, string>(), toWord = new Map<string, string>();
    for (let a = -100; a <= 100; a += 0.5) {
      const w = attitudeWord(a), t = temperOfAttitude(a);
      expect(toBand.get(w) ?? t, `${a}: ${w}`).toBe(t);
      expect(toWord.get(t) ?? w, `${a}: ${t}`).toBe(w);
      toBand.set(w, t);
      toWord.set(t, w);
      // the legend's words begin with the World tab's
      expect(TEMPER_WORD[t].startsWith(w), `${t}: "${TEMPER_WORD[t]}" against "${w}"`).toBe(true);
    }
    expect(toBand.size).toBe(7);
  });

  it('every band has its own colour and words, war first and alliance last', () => {
    expect(TEMPERS[0]).toBe('war');
    expect(TEMPERS[TEMPERS.length - 1]).toBe('allies');
    expect(new Set(TEMPERS.map((t) => TEMPER_COLOUR[t])).size).toBe(TEMPERS.length);
    expect(new Set(TEMPERS.map((t) => TEMPER_WORD[t])).size).toBe(TEMPERS.length);
    for (const t of TEMPERS) expect(TEMPER_COLOUR[t], t).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('Friends and foes: the peoples', () => {
  it('a people at war with Rome is painted for war, in every start where Rome fights one', () => {
    let wars = 0;
    for (const sc of SCENARIOS) {
      const s = game(sc);
      for (const d of standing(s)) {
        if (!knownToRome(s, d.id)) continue;
        const t = temperOf(s, d.id);
        if (atWarWithRome(s, d.id)) {
          wars++;
          expect(t, `${sc}: ${d.id}`).toBe('war');
          expect(temperLine(s, d.id), `${sc}: ${d.id}`).toMatch(/^at war with Rome/);
        } else {
          expect(t, `${sc}: ${d.id}`).toBe(temperOfAttitude(foreignOf(s, d.id).attitude));
        }
      }
    }
    expect(wars, 'no start has Rome at war with a people on the map').toBeGreaterThan(0);
  });

  it('a people known only by hearsay is left blank, with no line', () => {
    let hearsay = 0;
    for (const sc of SCENARIOS) {
      const s = game(sc);
      for (const d of standing(s)) {
        if (knownToRome(s, d.id)) continue;
        hearsay++;
        expect(temperOf(s, d.id), `${sc}: ${d.id}`).toBeUndefined();
        expect(temperLine(s, d.id), `${sc}: ${d.id}`).toBeUndefined();
        expect(clientOfRome(s, d.id), `${sc}: ${d.id}`).toBe(false);
      }
    }
    expect(hearsay, 'every start knows every people').toBeGreaterThan(0);
  });

  it('a client of Rome is named so on its line, whatever its mind; no other people is', () => {
    let clients = 0;
    for (const sc of SCENARIOS) {
      const s = game(sc);
      for (const d of standing(s)) {
        if (!knownToRome(s, d.id)) continue;
        const client = footingNow(s, d) === 'client';
        expect(clientOfRome(s, d.id), `${sc}: ${d.id}`).toBe(client);
        expect(temperLine(s, d.id)!.includes('a client of Rome'), `${sc}: ${d.id}`).toBe(client);
        if (client) clients++;
      }
    }
    expect(clients, 'no start has a client of Rome').toBeGreaterThan(0);
  });

  it('the line gives the mind as a signed number, and moves with it', () => {
    const s = game('trajan');
    const d = standing(s).find((x) => knownToRome(s, x.id) && !atWarWithRome(s, x.id))!;
    const f = foreignOf(s, d.id);
    f.attitude = 41;
    expect(temperOf(s, d.id)).toBe('friends');
    expect(temperLine(s, d.id)).toMatch(/^friends of the Roman people \(\+41\)/);
    f.attitude = -70;
    expect(temperOf(s, d.id)).toBe('sworn');
    expect(temperLine(s, d.id)).toMatch(/^sworn enemies of Rome \(−70\)/);
    f.attitude = 0;
    expect(temperLine(s, d.id)).toMatch(/^cool to Rome \(0\)/);
  });

  it('the summary counts each people Rome knows once, and the bands add up to them', () => {
    for (const sc of SCENARIOS) {
      const s = game(sc);
      const ids = standing(s).map((d) => d.id);
      const text = temperSummary(s, [...ids, ...ids]);
      const known = ids.filter((id) => temperOf(s, id)).length;
      expect(text, sc).toMatch(known === 1 ? /^Rome knows one people/ : new RegExp(`^Of the ${known} peoples`));
      const counted = [...text.split(':')[1].matchAll(/(\d+) (?:at war|sworn|hostile|wary|cool|friendly|friends?|all(?:y|ies))\b/g)].reduce((a, m) => a + Number(m[1]), 0);
      expect(counted, `${sc}: ${text}`).toBe(known);
    }
    expect(temperSummary(game('hannibal'), [])).toBe('Rome has dealt with none of the peoples on this map.');
    // one of a band reads in the singular
    const s = game('gracchi');
    const one = standing(s).find((d) => temperOf(s, d.id) && !atWarWithRome(s, d.id))!;
    foreignOf(s, one.id).attitude = 40;
    expect(temperSummary(s, [one.id])).toBe(`Rome knows one people on this map: 1 friend of the Roman people.${clientOfRome(s, one.id) ? ' 1 is a client of Rome.' : ''}`);
    foreignOf(s, one.id).attitude = 70;
    expect(temperSummary(s, [one.id])).toMatch(/: 1 ally\./);
  });
});

describe('Friends and foes: on the map', () => {
  it('is a view of its own, with Rome\'s wars and the kings\' bonds drawn as on the Wars view', async () => {
    const { mapLayout } = await import('../src/ui/map');
    for (const sc of ['hannibal', 'catiline', 'trajan', 'constantine']) {
      const s = game(sc);
      for (const frame of ['mediterranean', 'known'] as const) {
        const wars = mapLayout(s, frame, 'wars'), temper = mapLayout(s, frame, 'temper'), trade = mapLayout(s, frame, 'trade');
        expect(temper.warArcs.map((a) => a.key), `${sc} ${frame}`).toEqual(wars.warArcs.map((a) => a.key));
        expect(temper.bondLines.map((b) => b.key), `${sc} ${frame}`).toEqual(wars.bondLines.map((b) => b.key));
        // the views that are not about war leave Rome's own wars off
        expect(trade.warArcs.some((a) => a.rome), `${sc} ${frame}`).toBe(false);
      }
    }
  });
});

describe('the World card counts a ruler\'s years by his title', () => {
  it('a king reigns, a general commands, a chief leads, a magistrate holds office', () => {
    expect(sinceWord('king')).toBe('reigning since');
    expect(sinceWord('King of Kings')).toBe('reigning since');
    expect(sinceWord('queen')).toBe('reigning since');
    expect(sinceWord('general')).toBe('in command since');
    expect(sinceWord('chief')).toBe('leading them since');
    for (const t of ['magistrate', 'ethnarch', 'high priest', 'high priest and ethnarch']) expect(sinceWord(t), t).toBe('in office since');
    // every title the powers use reads as one of these
    for (const d of Object.values(POWER_DEFS)) for (const t of [d.title, ...d.rulers.map((r) => r.title).filter((x): x is string => !!x)]) expect(sinceWord(t), `${d.id}: ${t}`).toMatch(/ since$/);
  });
});

describe('an inherited guest-friend is an old friend, not one met the year the game began', () => {
  it('his line says he is from before your time, with no date on the tie, until something new passes', () => {
    let seen = 0;
    for (const sc of SCENARIOS) for (let seed = 1; seed <= 6; seed++) {
      const s = game(sc, seed);
      const tie = inheritedTie(s);
      const name = tie ? foreignView(s, tie.power)?.friend : undefined;
      const x = tie && name ? exterus(s, tie.power, name) : undefined;
      if (!x) continue;
      seen++;
      const line = describeExterus(s, x);
      expect(line, `${sc} ${seed}`).toContain('an old friend of your house from before your time');
      expect(line, `${sc} ${seed}`).not.toContain('known to your house since');
      expect(line, `${sc} ${seed}`).toMatch(/the old tie of your houses$/);
      noteExterus(s, x, 'wrote to thank you for the wine');
      expect(describeExterus(s, x), `${sc} ${seed}`).toMatch(/wrote to thank you for the wine \((\d+ BC|AD \d+)\)$/);
    }
    expect(seen, 'no start gave an inherited friend').toBeGreaterThan(5);
  });
});

describe('the Wars view names its wars', () => {
  it('Rome\'s wars by name, then each war between peoples Rome knows of; none among peoples known by hearsay', () => {
    let foreign = 0;
    for (const sc of SCENARIOS) for (const seed of [1, 2]) {
      const s = game(sc, seed);
      // let the world run three years, reading the view each half-year: the kings' dated wars are short (Raphia's war,
      // Burebista's on the Boii) and the undated quarrels flare only in their windows, so one look at month 36 can miss them
      for (let m = 1; m <= 36 && !s.gameOver; m++) {
        botMonth(s, 'careerist');
        if (m % 6) continue;
        const line = warsSummary(s);
        if (s.world.wars.length) {
          expect(line, `${sc} ${seed}`).toMatch(/^Rome is at war with /);
          for (const w of s.world.wars) expect(line, `${sc} ${seed}`).toContain(w.name);
        } else expect(line, `${sc} ${seed}`).toMatch(/^The provinces are at peace\./);
        const known = (s.foreignWars ?? []).filter((w) => knownToRome(s, w.by) && knownToRome(s, w.on));
        for (const w of known.slice(0, 3)) expect(line, `${sc} ${seed}`).toContain(foreignWarSummary(w, s));
        for (const w of (s.foreignWars ?? []).filter((x) => !known.includes(x))) expect(line, `${sc} ${seed}`).not.toContain(foreignWarSummary(w, s));
        foreign += known.length;
        expect(line).not.toMatch(/undefined|NaN/);
      }
    }
    expect(foreign, 'no war between known peoples in any start').toBeGreaterThan(0);
  }, 120000);
});
