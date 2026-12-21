// Round 468: names for six centuries (consultant 35, J15). A court's nobles come from engine/hospites.ts: a man history
// names is offered only in his own years, inside his court's; no court lists or offers its own king; every court has
// three names or more in every century outside the named men's years. The houses of the empire's starts inherit more
// than the Bosporan grain (engine/tieAbroad.ts), a merchant friend bears his people's plain names, and no house holds a
// tie with a people Rome has not met (data/firstContact.ts): no Seleucid friend in 218 BC.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import type { Background, GameState } from '../src/engine/types';
import { POWER_DEFS, powerExists, rulerIn } from '../src/data/powers';
import { FIRST_CONTACT, knownToRome } from '../src/data/firstContact';
import { SCENARIOS } from '../src/data/scenarios';
import { HOST_LISTS, hostNames, hostTown, plainHosts } from '../src/engine/hospites';
import { TIES, tiesFor } from '../src/engine/tieAbroad';

const game = (scenario = 'gracchi', background: Background = 'nobilis', seed = 1): GameState =>
  createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario } as never);
/** a name as engine/hospites.ts compares a noble's with a king's: no numeral, no "of …", no vowels */
const key = (n: string) => n.replace(/ of .*$/, '').replace(/\s+[IVXL]+$/, '').toLowerCase().replace(/[^a-z]|[aeiouy]/g, '');
const PLAIN = -9999;
/** the years a court stands in the game's six centuries and the texts' last years (218 BC to AD 400) */
const yearsOf = (id: string): number[] => {
  const d = POWER_DEFS[id];
  const out: number[] = [];
  for (let y = Math.max(-218, d.from); y <= Math.min(400, d.to ?? 400); y++) if (y !== 0 && powerExists(d, y)) out.push(y);
  return out;
};
const plainOf = (id: string) => (HOST_LISTS[id] ?? []).filter(([, f]) => f === PLAIN).map(([n]) => n);
const inNamedYears = (id: string, y: number) => (HOST_LISTS[id] ?? []).some(([, f, t]) => f !== PLAIN && y >= f && y <= t);
const at = (s: GameState, y: number): GameState => { s.year = y; return s; };

describe('the name pools', () => {
  it('a man history names is dated inside his court\'s own years', () => {
    const bad: string[] = [];
    for (const [id, list] of Object.entries(HOST_LISTS)) {
      const d = POWER_DEFS[id];
      if (!d) { bad.push(`${id}: no such court`); continue; }
      for (const [n, f, t] of list) {
        if (f === PLAIN) continue;
        if (f > t) bad.push(`${id}: ${n} ${f}..${t} ends before it begins`);
        if (f < d.from || t > (d.to ?? Infinity)) bad.push(`${id}: ${n} ${f}..${t} outside the court's ${d.from}..${d.to ?? ''}`);
        let stands = false;
        for (let y = f; y <= t; y++) if (powerExists(d, y)) stands = true;
        if (!stands) bad.push(`${id}: ${n} is never offered`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('no court lists its own king, nor offers the man who reigns over it', () => {
    const s = game();
    const bad: string[] = [];
    for (const [id, list] of Object.entries(HOST_LISTS)) {
      const d = POWER_DEFS[id];
      // a plain name is offered in any year, so it may be no king's; a dated man may not share a king's years
      for (const [n, f, t] of list) for (const r of d.rulers)
        if (key(r.name) === key(n) && (f === PLAIN || (r.from <= t && f <= r.to))) bad.push(`${id}: ${n} is ${r.name}`);
      for (const y of yearsOf(id)) {
        const k = rulerIn(d, y)?.name;
        if (!k) continue;
        for (const n of [...hostNames(at(s, y), id), ...plainHosts(s, id)]) if (key(n) === key(k)) bad.push(`${id} ${y}: ${n} under ${k}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('every court offers three names or more in every century, at a year outside the named men\'s own', () => {
    const s = game();
    const thin: string[] = [];
    for (const id of Object.keys(POWER_DEFS)) {
      for (let c = -300; c < 400; c += 100) {
        const ys = yearsOf(id).filter((y) => y > c && y <= c + 100 && !inNamedYears(id, y));
        if (!ys.length) continue;
        const y = ys[Math.floor(ys.length / 2)];
        // the Caledonians' own names are known only from the four men of engine/hospites.ts; before the Picts are named
        // (AD 297) the one plain name is Nectovelius', a northern Briton's of the second century (R504, consultant
        // review 37: not a Pict's name from Adomnán on an envoy of AD 80)
        if (id === 'caledonians' && y < 297) continue;
        const names = hostNames(at(s, y), id);
        if (names.length < 3) thin.push(`${id} ${y}: ${names.join(', ')}`);
      }
    }
    expect(thin).toEqual([]);
    // the names that serve every year are three or more at every court
    expect(Object.keys(HOST_LISTS).filter((id) => plainOf(id).length < 3)).toEqual([]);
  });

  it('a named man is offered in no year but his own: Gordius not in 217 or 70 BC, Argentocoxus not in AD 95', () => {
    const s = game();
    const bad: string[] = [];
    for (const [id, list] of Object.entries(HOST_LISTS)) {
      const plain = new Set(plainOf(id));
      for (const y of yearsOf(id)) {
        for (const n of new Set([...hostNames(at(s, y), id), ...plainHosts(s, id)])) {
          if (!plain.has(n) && !list.some(([m, f, t]) => m === n && y >= f && y <= t)) bad.push(`${id} ${y}: ${n}`);
        }
      }
    }
    expect(bad).toEqual([]);
    expect(hostNames(at(s, -217), 'cappadocia')).not.toContain('Gordius');
    expect(hostNames(at(s, -70), 'cappadocia')).not.toContain('Gordius');
    expect(hostNames(at(s, -90), 'cappadocia')).toContain('Gordius');
    expect(hostNames(at(s, 95), 'caledonians')).not.toContain('Argentocoxus');
    expect(hostNames(at(s, 210), 'caledonians')).toEqual(['Argentocoxus']);
    // the Alexandrian court no longer turns on two names: the men of Raphia in 218 BC, the papyri's in 63 BC
    const raphia = hostNames(at(s, -218), 'ptolemies'), late = hostNames(at(s, -63), 'ptolemies');
    expect(raphia.length).toBeGreaterThanOrEqual(3);
    expect(late.length).toBeGreaterThanOrEqual(3);
    expect(raphia.filter((n) => late.includes(n))).toEqual([]);
    // a merchant of the court bears a plain name even in the named men's years
    expect(plainHosts(at(s, -218), 'ptolemies')).toEqual(plainOf('ptolemies'));
  });
});

describe('the inherited tie', () => {
  it('the empire\'s merchant houses inherit more than the Bosporan grain (AD 68, 98 and 250)', () => {
    for (const scenario of ['nero', 'trajan', 'decius']) {
      const ids = new Set<string>(), powers = new Set<string>(), friends = new Set<string>();
      let grain = 0, houses = 0;
      for (const background of ['novus', 'plebs'] as const) for (let seed = 1; seed <= 24; seed++) {
        const s = game(scenario, background, seed);
        const t = TIES.find((x) => x.id === s.sflags.tieAbroad);
        expect(t, `${scenario} ${background} ${seed}`).toBeDefined();
        ids.add(t!.id);
        houses++;
        if (t!.id === 'bosporus_grain') grain++;
        powers.add(t!.power);
        const f = s.foreign?.[t!.power]?.friend;
        if (f) friends.add(f);
      }
      expect(ids.size, scenario).toBeGreaterThan(1);
      expect(powers.size, scenario).toBeGreaterThan(1);
      expect(friends.size, scenario).toBeGreaterThan(3);
      // the grain of the Bosporus is one trade among several, not every other house's
      expect(grain, scenario).toBeLessThan(houses / 2);
      const offered = tiesFor(game(scenario, 'novus'), 'novus').map((t) => t.id);
      expect(offered).toEqual(expect.arrayContaining(['pepper', 'bosporus_grain', 'amber', 'myrrh']));
    }
    for (const scenario of ['diocletian', 'constantine']) expect(tiesFor(game(scenario, 'plebs'), 'plebs').map((t) => t.id)).toContain('nisibis_silk');
  });

  it('no house holds a tie with a people Rome has not met: no Seleucid friend in 218 BC, no Bosporan factor in January 63 BC', () => {
    // no tie opens before the year Rome first dealt with its court
    for (const t of TIES) {
      const c = FIRST_CONTACT[t.power];
      if (c) expect(t.from, t.id).toBeGreaterThanOrEqual(c.year);
    }
    for (const sc of SCENARIOS) for (const background of sc.backgrounds) {
      const s = game(sc.id, background, 5);
      for (const t of tiesFor(s, background)) expect(knownToRome(s, t.power), `${sc.id} ${background} ${t.id}`).toBe(true);
    }
    for (const background of ['heir', 'patrician', 'nobilis'] as const) {
      const offered = tiesFor(game('hannibal', background), background);
      expect(offered.some((t) => t.power === 'seleucids'), background).toBe(false);
      // the envoys Rome sent into Spain when Saguntum fell took the Seleucid letter's place
      expect(offered.map((t) => t.id), background).toContain('bargusii');
    }
    // Apamea, 188 BC: the letter's tie opens once Rome has met the king
    expect(TIES.find((t) => t.id === 'ilium_letter')!.from).toBeGreaterThanOrEqual(FIRST_CONTACT.seleucids.year);
    expect(tiesFor(game('gracchi'), 'nobilis').map((t) => t.id)).toContain('ilium_letter');
    expect(tiesFor(game('social'), 'nobilis').map((t) => t.id)).toContain('ilium_letter');
    expect(tiesFor(game('catiline', 'novus'), 'novus').map((t) => t.id)).not.toContain('bosporus_grain');
    expect(tiesFor(game('social', 'plebs'), 'plebs').map((t) => t.id)).not.toContain('incense');
  });

  it('a merchant friend bears his people\'s plain names; a noble of the court may be the man of his years', () => {
    let seen = 0;
    for (const sc of SCENARIOS) for (const background of sc.backgrounds) for (let seed = 1; seed <= 6; seed++) {
      const s = game(sc.id, background, seed);
      const t = TIES.find((x) => x.id === s.sflags.tieAbroad);
      if (!t?.plain) continue;
      expect(plainOf(t.power), `${sc.id} ${background} ${seed} ${t.id}`).toContain(s.foreign?.[t.power]?.friend);
      seen++;
    }
    expect(seen).toBeGreaterThan(20);
    // 218 BC: the oil merchant is never King Ptolemy's minister; the envoys' guest-token is kept by a man of the court
    const merchants = new Set<string>(), court = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const n = game('hannibal', 'novus', seed);
      if (n.sflags.tieAbroad === 'alexandria_oil') merchants.add(n.foreign!.ptolemies!.friend!);
      const o = game('hannibal', 'nobilis', seed);
      if (o.sflags.tieAbroad === 'alexandria_envoys') court.add(o.foreign!.ptolemies!.friend!);
    }
    expect([...merchants].every((f) => plainOf('ptolemies').includes(f))).toBe(true);
    expect(merchants.size).toBeGreaterThan(2);
    const raphia = hostNames(game('hannibal'), 'ptolemies');
    expect([...court].every((f) => raphia.includes(f))).toBe(true);
  });

  it('every tie reads as a sentence where it is offered', () => {
    const bad: string[] = [];
    for (const sc of SCENARIOS) for (const background of sc.backgrounds) {
      const s = game(sc.id, background, 3);
      for (const t of tiesFor(s, background)) {
        const names = t.plain ? plainHosts(s, t.power) : hostNames(s, t.power);
        const friend = t.friend ? names[0] : '';
        const text = t.how(s, background, friend, hostTown(t.power, friend, s.year));
        const where = `${sc.id} ${background} ${t.id}`;
        if (!/^[A-Z]/.test(text)) bad.push(`${where}: starts in lower case`);
        if (/\.$/.test(text)) bad.push(`${where}: ends in a full stop`);
        if (/\bundefined\b|\bNaN\b|\bnull\b/.test(text)) bad.push(`${where}: broken value`);
        if (/\b(the|a|an|of|to|and|his|her|in|is|was|for|with|on|at|by)\s+\1\b/i.test(text)) bad.push(`${where}: doubled word`);
        if (/[.!?]\s+[a-z][a-z]+\b/.test(text)) bad.push(`${where}: sentence starts in lower case`);
        if (t.friend && !text.includes(friend)) bad.push(`${where}: the friend is not named`);
      }
    }
    expect(bad).toEqual([]);
  });
});
