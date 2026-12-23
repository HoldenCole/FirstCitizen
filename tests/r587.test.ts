// Round 587: the player inside the event he travelled to; annals a grandson would read; where he is and who he is.
import { describe, expect, it } from 'vitest';
import { endMonth } from '../src/engine/game';
import { createNewGame, seatLaterFigures } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { hingeDaysMonthly } from '../src/engine/hingeDays';
import { adest } from '../src/engine/adest';
import { annalLine, annalsYearly, digestYear } from '../src/engine/annals';
import { choiceVoice } from '../src/engine/annalVoice';
import { CHILD_FAILS } from '../src/engine/childhood';
import { lastPageText } from '../src/engine/lastPage';
import { notBroughtYet } from '../src/engine/libertusState';
import { fullName, player, shortName } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

type Seen = [id: string, year: number, month: number, text: string];
const ordinal = (y: number, m: number) => (y < 0 ? y + 1 : y) * 12 + m;
/** Real months with the first answer that cannot kill him, kept well and where `keep` puts him. */
function live(s: GameState, until: [number, number], keep: (s: GameState) => void = () => {}, pick: Record<string, number> = {}): Seen[] {
  const seen: Seen[] = [], me = s.playerId;
  while (!s.gameOver && s.playerId === me && ordinal(s.year, s.month) < ordinal(...until)) {
    for (let k = 0; k < 40 && s.pending.length && s.playerId === me; k++) {
      const pe = s.pending[0], ev = EVENTS[pe.eventId];
      if (ev.valid && !ev.valid(s, pe.ctx)) { s.pending.shift(); continue; }
      seen.push([pe.eventId, s.year, s.month, ev.text(s, pe.ctx)]);
      const open = ev.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx));
      const want = pick[pe.eventId];
      const i = open.some((x) => x.i === want) ? want : (open.find(({ o }) => !/% you die/.test(o.hint?.(s, pe.ctx) ?? '')) ?? open[0]).i;
      const n = s.pending.length;
      resolveEvent(s, i);
      if (s.pending.length === n && s.pending[0] === pe) s.pending.shift();
    }
    const pc = s.people[me];
    pc.health = 100; s.player.stress = 0; delete s.player.trial; delete s.player.candidacy;
    keep(s);
    endMonth(s);
  }
  return seen;
}
const game = (scenario: string, seed = 5, background = 'nobilis'): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background, seed, scenario } as Parameters<typeof createNewGame>[0]);

/** He rides out of Rome with Decius (engine/comitatus.ts it_decius). */
function withDecius(seed: number): GameState {
  const s = game('decius', seed);
  s.people[s.playerId].birthYear = s.year - 30;
  const d = Object.values(s.people).find((p) => p.hist === 'decius')!;
  Object.assign(s.sflags, { cmIter: 'it_decius', cmWho: s.playerId, cmCaesar: 'Decius', cmCaesarId: d.id });
  s.flags.cmFrom = s.stats.monthsPlayed; s.player.inRome = false; s.pending = [];
  return s;
}

describe('he is there', () => {
  it('a friend who rode with Decius lives Beroe, the letter, the marsh and the ferry, in his own words, and then goes home', () => {
    let whole = 0;
    for (const seed of [5, 6, 7]) {
      const s = withDecius(seed);
      s.year = 250; s.month = 3;
      expect(adest(s, { prov: 'moesia' })).toBe('train');
      const seen = live(s, [251, 9], () => {}, { capt_rout: 1 });
      if (process.env.SHOW) console.log(seed, seen.filter((x) => /hg_|comes|capt/.test(x[0])).map((x) => `${x[0]} ${x[1]}:${x[2] + 1}\n${x[3]}`).join('\n\n'), s.log.slice(-60).map((l) => `${l.year}:${l.month} ${l.text}`).filter((l) => /compan|Decius|home/.test(l)).join('\n'));
      const mine = seen.filter((x) => /^(hg_dec|comes_)/.test(x[0]));
      if (mine.some((x) => x[0] === 'hg_dec_terms')) whole++;
      for (const x of mine) expect(x[3], x[0]).not.toMatch(/forage|dictated it to you|as an officer/);
      expect(new Set(mine.map((x) => x[0])).size).toBe(mine.length);
      if (mine.some((x) => x[0] === 'hg_dec_terms')) { expect(s.sflags.cmIter).toBeUndefined(); expect(s.player.inRome).toBe(true); }
    }
    expect(whole).toBeGreaterThan(0);
  }, 60_000);
});

/** In the enemy's hands since `from`, with the war's days as history had them. */
function captive(scenario: string, hw: string, at: [number, number], from: number, days: Record<string, string>): GameState {
  const s = game(scenario);
  s.pending = []; [s.year, s.month] = at; s.people[s.playerId].birthYear = s.year - 28;
  Object.assign(s.sflags, { capt: hw, captId: s.playerId, captAt: 'x', captWho: 'x', captSeat: 'staff', ...days });
  Object.assign(s.flags, { captFrom: from, captNext: 1e9, captPrice: 3000 });
  s.player.inRome = false;
  return s;
}
const shows = (s: GameState): string[] => { hingeDaysMonthly(s); return s.pending.map((e) => e.eventId).filter((id) => id.startsWith('hg_med')); };

describe('the prisoner and the traveller', () => {
  it.each([
    ['hannibal', 'hannibal', [-216, 7], -216 * 12 - 6, { hwc_hannibal_cannae: 'lost' }, 'hg_med_cannae'],
    ['gracchi', 'numantia', [-133, 3], -135 * 12, { hwc_numantia_wall: 'won' }, 'hg_med_numantia'],
    ['social', 'sertorius', [-73, 4], -75 * 12, { hwc_sertorius_perperna: 'won' }, 'hg_med_osca'],
    ['nero', 'jewish', [70, 8], 68 * 12, { hwc_jewish_jerusalem: 'won' }, 'hg_med_jerusalem'],
    ['decius', 'goths', [251, 6], 251 * 12 + 5, { hwc_goths_abritus: 'lost' }, 'hg_med_ferry'],
  ] as const)('%s: a prisoner sees it from inside', (sc, hw, at, from, days, id) => {
    const s = captive(sc, hw, [...at], from, { ...days });
    if (hw === 'goths') s.flags.hg_dec_news = 1;
    expect(shows(s)).toEqual([id]);
    // no choice leaves him in a state that breaks the next month, and every risky one says its odds
    EVENTS[id].options.forEach((o, i) => {
      const t = structuredClone(s); t.pending = [{ eventId: id, ctx: {} }];
      const h = o.hint!(t, {}); if (/otherwise/.test(h)) expect(h).toMatch(/\d+%/);
      resolveEvent(t, i);
      if (t.playerId === s.playerId && !t.gameOver && /you are free/.test(h) && !/check|%/.test(h)) { expect(t.sflags.capt).toBeUndefined(); expect(t.player.inRome).toBe(true); }
      if (hw === 'jewish' && t.playerId === s.playerId) expect(t.sflags.capt).toBeUndefined();
    });
    // a free man in Rome, and a man sold away, see nothing of it
    const free = captive(sc, hw, [...at], from, { ...days }); delete free.sflags.capt; free.player.inRome = true; free.flags.hg_dec_news = 1;
    expect(shows(free)).toEqual([]);
    const sold = captive(sc, hw, [...at], from, { ...days }); sold.flags.captSold = 1; sold.flags.hg_dec_news = 1;
    expect(shows(sold)).toEqual([]);
  });
  it('a visitor at Athens or Alexandria is there on the day', () => {
    const visit = (sc: string, at: [number, number], town: string) => { const s = game(sc); s.pending = []; [s.year, s.month] = at; s.people[s.playerId].birthYear = s.year - 28; Object.assign(s.sflags, { seasonAt: town, seasonWho: s.playerId }); Object.assign(s.flags, { seasonFrom: 0, seasonMonths: 5 }); s.player.inRome = false; return s; };
    expect(shows(visit('social', [-88, 4], 'athens'))).toEqual(['hg_med_athens']);
    expect(shows(visit('social', [-88, 4], 'rhodes'))).toEqual([]);
    expect(shows(visit('decius', [267, 9], 'athens'))).toEqual(['hg_med_dexippus']);
    const a = visit('trajan', [215, 11], 'alexandria');
    const c = Object.values(a.people).find((p) => p.id === a.princepsId)!; c.hist = 'caracalla';
    expect(shows(a)).toEqual(['hg_med_alexandria']);
  });
});

describe('where he is and who he is', () => {
  it('a house begun in AD 19 comes to the Year of Four Emperors', () => {
    const s = game('tiberius', 3);
    // he is met as the consul of 33
    s.year = 31; for (let i = 0; i < 28; i++) { s.pending = []; player(s).health = 100; endMonth(s); }
    s.year = 68; s.month = 3; s.pending = [];
    player(s).birthYear = 40;
    for (const p of Object.values(s.people)) if (p.hist === 'nero_f' || p.hist === 'otho') p.alive = true;
    s.flags.fourEmperors = 0; delete s.flags.feStep; // as a save of the old kind has it: asked, and answered, in AD 19
    seatLaterFigures(s);
    const nero = Object.values(s.people).find((p) => p.hist === 'nero_f')!;
    s.people[s.princepsId!].currentOffice = undefined;
    s.princepsId = nero.id; nero.currentOffice = 'princeps'; nero.offices.push({ office: 'princeps', year: 54 });
    const seen: string[] = [];
    let last = s.princepsId;
    while (!s.gameOver && s.year < 71) {
      s.pending = []; player(s).health = 100;
      endMonth(s);
      if (s.princepsId !== last) { last = s.princepsId; seen.push(shortName(s.people[last!]).split(' ').pop()!); }
    }
    expect(seen).toEqual(['Galba', 'Otho', 'Vitellius', 'Vespasianus']);
  }, 60000);
  it('the third century has every one of its emperors, and no invented one', () => {
    const s = game('trajan', 2);
    s.year = 213; s.pending = []; player(s).birthYear = 188;
    const seen: string[] = [];
    let last = s.princepsId;
    while (!s.gameOver && s.year < 251) {
      s.pending = []; const p = player(s); p.health = 100; if (s.year - p.birthYear > 45) p.birthYear = s.year - 25;
      endMonth(s);
      if (s.princepsId !== last) { last = s.princepsId; seen.push(s.people[last!].hist ?? '?'); }
    }
    expect(seen).toEqual(['caracalla', 'macrinus', 'elagabal', 'severus_a', 'maximinus', 'gordian', 'philip_e', 'decius']);
  }, 100000);
  it('a man freed this month is not received by Caesar, nor given a case; his patron or a year may bring him', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'libertus', seed: 4, scenario: 'tiberius' });
    s.stats.monthsPlayed = 0; player(s).dignitas = 0; for (const p of Object.values(s.people)) p.opinion = 0;
    expect(notBroughtYet(s, 'palace')).toMatch(/doorkeepers/);
    expect(notBroughtYet(s, 'court')).toMatch(/slave the other day/);
    s.stats.monthsPlayed = 13;
    expect(notBroughtYet(s, 'palace')).toBeNull();
    expect(notBroughtYet(game('tiberius'), 'palace')).toBeNull(); // a freeborn man was never asked
  });
  it('a boy fails at what he tried', () => {
    for (const [place, lines] of Object.entries(CHILD_FAILS)) for (const l of lines) if (place !== 'forum') expect(l, place).not.toMatch(/races|wrong side|orator/);
    expect(CHILD_FAILS.salutation.join(' ')).not.toMatch(/shouting/);
  });
});

describe('annals a grandson would read', () => {
  const line = (text: string, kind = 'event') => annalLine({ year: 48, month: 1, kind, text } as never, 'Marcus');
  it('the broken lines are whole', () => {
    expect(line('His Mother: Free the old slaves, as the will asks. — They weep.')).toBe('His Mother: Marcus freed the old slaves, as the will asked.');
    expect(line('What You Owed Him: Write to his son, and tell him what you owed. — He writes.')).toBe('What He Owed Him: Marcus wrote to his son, and told him what he owed.');
    expect(line("A bad season: storms took enough of the company's fifty ships that your share pays nothing.", 'bad')).toBe("A bad season: storms took enough of the company's fifty ships that Marcus' share paid nothing.");
    expect(choiceVoice('Let me be a boy a little longer.', 'Marcus')).toBe('Marcus asked to be a boy a little longer.');
    expect(choiceVoice('Tell her to leave him and come home.', 'Marcus')).toBe('Marcus told her to leave him and come home.');
    expect(choiceVoice('Keep the house: there is too much to do.', 'Marcus')).toBe('Marcus kept the house.');
    expect(choiceVoice('"He is not for sale." And give no reason.', 'Marcus')).toBe('“He is not for sale,” said Marcus, and gave no reason.');
    expect(line('DEFEAT. You placed 5 of 7 in the race for the consulship.'.replace('DEFEAT', 'Defeat'), 'bad')).toBe('Marcus stood for the consulship and lost.');
    expect(line('A grateful client remembers you in his will: +944 denarii.', 'good')).toBe('A grateful client remembered Marcus in his will.');
  });
  it('accounts, vows and the answers of every year are left out, and a thing is told once', () => {
    const s = game('tiberius'), y = s.year;
    const put = (kind: string, text: string) => s.log.push({ year: s.year, month: 2, kind, text } as never);
    s.log = [];
    put('good', "Heracleides sends the year's accounts from Delos: +5,197 denarii.");
    put('event', "Vows for the Emperor's Safety, as you always answer it: Attend, as everyone does. — You stand in the rain.");
    put('event', 'An Invitation Across the River, as you always answer it: Cross over with a small escort, and go. — You go.');
    put('family', 'A son is born to your house: Decimus Tullius.');
    put('event', 'Brigands: Give them what they ask. — They take it.');
    expect(digestYear(s, y).filter((l) => /accounts|Vows|Invitation|always/.test(l))).toEqual([]);
    expect(digestYear(s, y).join(' ')).toMatch(/A son was born to the house.*Brigands/);
    annalsYearly(s);
    s.year = y + 1; s.log = [];
    for (const n of ['One', 'Two', 'Three']) put('event', `A Tale of ${n}: Sit down. — You sit.`);
    put('event', 'Brigands: Give them what they ask. — They take it.');
    expect(digestYear(s, s.year).join(' ')).not.toMatch(/Brigands/);
  });
  it('the last page is plain text to send to somebody', () => {
    const s = game('tiberius'), pc = player(s);
    pc.alive = false; pc.deathYear = s.year; pc.diedMonth = 4;
    s.gameOver = { reason: 'He left no heir.', score: 1234, cause: 'of a fever' };
    s.sflags.epitaph = 'He paid what he owed.';
    const t = lastPageText(s);
    expect(t).toMatch(new RegExp(`^${fullName(pc).toUpperCase()}\n`));
    expect(t).toMatch(/of a fever/); expect(t).toMatch(/He paid what he owed/);
    expect(t).not.toMatch(/1234|undefined|<|score/i);
  });
});
