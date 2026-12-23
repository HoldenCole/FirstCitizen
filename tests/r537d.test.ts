// The historian's review, errors by period: things named outside their years (data/datedThings.ts), and the great news of
// Rome that no scene told (data/homeNews.ts).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { ACTIONS } from '../src/engine/actions';
import { EVENTS, optionLabel } from '../src/engine/events';
import { factionName } from '../src/engine/factionNames';
import { homeNewsMonthly } from '../src/engine/homeNews';
import { createNewGame } from '../src/engine/newgame';
import { rulerWords } from '../src/engine/rulerWords';
import { hasFled } from '../src/engine/timeline';
import { log } from '../src/engine/util';
import { dated, inUse, outOfYear } from '../src/data/datedThings';
import { HOME_NEWS } from '../src/data/homeNews';
import { lexiconFor } from '../src/data/lexicon';
import { datedProps } from '../src/ui/datedWords';
import { botMonth } from '../src/sim/bots';
import type { GameState } from '../src/engine/types';

const game = (scenario: string, year?: number, month = 0): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 5, scenario });
  if (year !== undefined) s.year = year;
  s.month = month;
  s.pending = [];
  return s;
};
const action = (id: string) => ACTIONS.find((a) => a.id === id)!;

describe('words by their year', () => {
  it('money is told in quadrigati and asses until the denarius of about 211 BC', () => {
    expect(dated('−2,000 denarii; ten thousand sesterces', -212)).toBe('−2,000 quadrigati; ten thousand asses');
    expect(dated('−2,000 denarii', -211)).toBe('−2,000 denarii');
    expect(dated('−2,000 denarii', 293)).toBe('−2,000 denarii');
    expect(dated('You need 500 denarii.', 294)).toBe('You need 500 nummi.');
    // the sums of the Edict on Prices are in denarii of account; what a man has in his purse that year is nummi
    expect(dated('a schoolmaster fifty denarii of account a month', 303)).toContain('fifty denarii of account');
    expect(dated('he owes you fifty denarii', 303)).toContain('fifty nummi');
    const s = game('hannibal');
    log(s, 'You pay 500 denarii.');
    expect(s.log[s.log.length - 1].text).toBe('You pay 500 quadrigati.');
    const d = lexiconFor(-218).find((e) => e.key === 'denarius')!;
    expect(d.title).toBe('Quadrigatus');
    expect(lexiconFor(-218).some((e) => ['optimates', 'populares', 'jury', 'sesterces', 'factions'].includes(e.key))).toBe(false);
  });

  it('nobody speaks of Optimates and Populares before the Gracchi', () => {
    const early = game('gracchi', -140);
    expect(factionName(early, 'optimates')).toBe('Nobles');
    expect(factionName(early, 'populares')).toBe('People\'s men');
    expect(rulerWords(early, '+6 standing with the Populares, −4 with the Optimates')).toBe('+6 standing with the people\'s men, −4 with the nobles');
    early.year = -133;
    expect(factionName(early, 'optimates')).toBe('Optimates');
    const empire = game('trajan');
    expect(factionName(empire, 'optimates')).toBe('Traditionalists');
  });

  it('a jury is a court before 149 BC and again once the prefects judge', () => {
    for (const y of [-180, 260]) {
      expect(dated('The jury is seated, and the jurors\' patrons know it.', y)).toBe('The court is seated, and the judges\' patrons know it.');
      expect(dated('There is no jury to hide behind.', y)).toBe('There is no bench of judges to hide behind.');
    }
    expect(dated('The jury is seated.', -60)).toBe('The jury is seated.');
  });

  it('the interface\'s own words follow the year too', () => {
    const p = { children: ['You need ', 500, ' denarii'], 'data-tip': 'Bribe the jury.', class: 'denarii' };
    datedProps(p, -218);
    expect(p.children).toEqual(['You need ', 500, ' quadrigati']);
    expect(p['data-tip']).toBe('Bribe the court.');
    expect(p.class).toBe('denarii');
  });

  it('the offices are described as they were in the age', () => {
    const quaestor = 'Financial officer of the Republic. Holding the quaestorship enrols you in the Senate for life.';
    expect(dated(quaestor, -60)).toBe(quaestor);
    expect(dated(quaestor, 100)).toContain('of the Senate and the people');
    expect(dated(quaestor, 330)).toContain('games in December');
    expect(inUse('vigintivirate', 300)).toBe(false);
    const s = game('diocletian');
    s.people[s.playerId].birthYear = s.year - 22;
    expect(action('seek_board').visible!(s)).toBe(false);
  });
});

describe('scenes in their age', () => {
  it('the circus: teams, then the Reds and the Whites, then four colours; the odds do not change', () => {
    const at = (y: number, sc: string) => action('go_races').arg!.options(game(sc, y));
    const early = at(-218, 'hannibal'), late = at(-60, 'catiline'), empire = at(100, 'trajan');
    for (const o of early) expect(o.label).not.toMatch(/Reds|Whites|Greens|Blues/);
    for (const o of late) expect(o.label).toMatch(/Reds|Whites/);
    expect(empire.some((o) => /Greens/.test(o.label))).toBe(true);
    const odds = (l: typeof early) => l.map((o) => o.detail!.slice(0, 4));
    expect(odds(early)).toEqual(odds(empire));
    const s = game('catiline', -60);
    const ev = EVENTS.circus_colour;
    expect(ev.options.filter((o) => !o.hidden?.(s, {})).map((o) => o.label)).toEqual(['The Reds.', 'The Whites.', expect.stringContaining('None')]);
    expect(outOfYear(ev.text(s, {}), -60)).toEqual([]);
  });

  it('the masters of the mint propose under the emperors, and only mark the coin before 137 BC', () => {
    const ev = EVENTS.board_coin;
    expect(ev.text(game('trajan'), {})).toContain('emperor');
    expect(ev.text(game('hannibal'), {})).toContain('small mark');
    expect(ev.text(game('social'), {})).toContain('ancestors');
  });

  it('no certificate in 304, and no wine on the food before 309', () => {
    const s = game('diocletian', 304, 3);
    const e = EVENTS.great_sacrifice;
    const said = [e.text(s, {}), ...e.options.map((o) => optionLabel(s, o, {}))].join(' ');
    expect(said).not.toMatch(/certificate|sprinkled/);
    s.year = 310;
    expect(e.text(s, {})).toContain('sprinkled');
    expect(optionLabel(s, EVENTS.decian_libellus.options[0], {})).toContain('certificate');
  });

  it('a man with no seat does not vote on the captives of Cannae', () => {
    const s = game('hannibal', -216, 9);
    const vote = EVENTS.han_varro.options[0];
    s.people[s.playerId].senator = false;
    expect(optionLabel(s, vote, {})).not.toMatch(/Vote/);
    s.people[s.playerId].senator = true;
    expect(optionLabel(s, vote, {})).toBe('Vote to ransom them.');
  });

  it('in January 218 BC Hannibal is in Spain', () => {
    expect(createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 5, scenario: 'hannibal' }).log.map((l) => l.text).join(' ')).not.toMatch(/Hannibal rages in Italia/);
  });
});

describe('the news of Rome (data/homeNews.ts)', () => {
  const told = (s: GameState) => HOME_NEWS.filter((n) => s.flags[`hn_${n.id}`] !== undefined).map((n) => n.id);
  const play = (s: GameState, from: [number, number], to: [number, number]) => {
    for (let y = from[0]; y <= to[0]; y++) for (let m = y === from[0] ? from[1] : 0; m <= (y === to[0] ? to[1] : 11); m++) { s.year = y; s.month = m; homeNewsMonthly(s); }
  };

  it('from the Good Goddess to Cicero\'s return, each once, and Cicero is out of Rome between', () => {
    const s = game('catiline');
    s.world.wars = [];
    const bib = Object.values(s.people).find((p) => p.hist === 'bibulus')!;
    bib.offices.push({ office: 'consul', year: -59 });
    play(s, [-62, 0], [-58, 3]);
    expect(told(s)).toEqual(['bona_dea', 'bona_dea_trial', 'pompey_triumph', 'pact_of_three', 'bibulus_shut_in', 'cicero_exile']);
    expect(hasFled(s, 'cicero')).toBe(true);
    play(s, [-58, 4], [-56, 0]);
    expect(told(s)).toContain('cicero_return');
    expect(hasFled(s, 'cicero')).toBe(false);
    expect(s.log.filter((l) => l.text.includes('Good Goddess')).length).toBe(1);
  });

  it('nothing of a dead man, of a consul who was not consul, or under a First Citizen', () => {
    const s = game('catiline');
    Object.values(s.people).find((p) => p.hist === 'clodius')!.alive = false;
    play(s, [-62, 0], [-56, 0]);
    expect(told(s)).not.toContain('bona_dea');
    expect(told(s)).not.toContain('bibulus_shut_in');
    expect(told(s)).not.toContain('cicero_exile');
    const t = game('catiline');
    t.era = 'principate';
    t.princepsId = t.playerId;
    play(t, [-62, 0], [-56, 0]);
    expect(told(t)).toEqual([]);
  });

  it('Diocletian keeps his twentieth year at Rome in November 303 and leaves before the new year', () => {
    const s = game('diocletian');
    play(s, [303, 0], [304, 3]);
    expect(told(s)).toEqual(['vicennalia', 'vicennalia_left']);
  });

  it('Mancinus is handed over in the year after his treaty, and only if the treaty was sworn', () => {
    const s = game('gracchi');
    play(s, [-137, 0], [-136, 8]);
    expect(told(s)).toEqual([]);
    s.sflags.hwc_numantia_treaty = 'lost';
    play(s, [-137, 9], [-136, 3]);
    expect(told(s)).toEqual([]);
    play(s, [-136, 4], [-136, 5]);
    expect(told(s)).toEqual(['mancinus_handed_over']);
  });

  it('a played life in the 250s hears of the plague, of Aemilian hailed and of Aemilian dead', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 1, scenario: 'decius' });
    while (!s.gameOver && s.year < 254) botMonth(s, 'careerist');
    expect(told(s).sort()).toEqual(['aemilian_dead', 'aemilian_hailed', 'plague_252']);
  }, 120_000);

  it('a line names nothing outside its own years', () => {
    for (const n of HOME_NEWS) expect(outOfYear(dated(n.text, n.at[0]), n.at[0]).map((d) => d.id), n.id).toEqual([]);
  });
});
