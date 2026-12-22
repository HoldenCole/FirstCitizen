// Round 504: consultant review 37's small slips (L9, L10, L13). The pestilence abroad named for its province and year
// and told more than one way; a consul's atrium and a wedding feast only for a man at home; the Goths in Asia only in
// the years of their sea raids; the frontier beyond northern Italy called Raetia; no Caledonian embassy while Agricola
// marched; the German guest-friends of the late empire; Adherbal at Cirta after Micipsa; "Cniva's Goths hold"; "the
// rebels of Asia"; peace terms for raiders and risings, and no fetials' pig under the emperors; the Moors of the empire
// with their own names; an embassy's words never the last embassy's.
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { giveCommand } from '../src/engine/military';
import { envoyPowers, foreignMonthly } from '../src/engine/foreign';
import { hostNames, plainOf, PLAIN_YEARS } from '../src/engine/hospites';
import { DEATHBEDS, planOf } from '../src/engine/regisMors';
import { captorMany } from '../src/engine/captivitas';
import { foeName, foeOf } from '../src/engine/foeName';
import { drawHostage } from '../src/engine/hostage';
import { ENEMY_PEOPLE, NAME_POOLS, POWER_PEOPLE } from '../src/data/hostages';
import { POWER_DEFS, bordersIn, rulerIn } from '../src/data/powers';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

type Ctx = Record<string, string | number>;

const game = (scenario = 'social', seed = 3): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario });
  s.pending = [];
  return s;
};
const text = (s: GameState, id: string, ctx: Ctx) => EVENTS[id].text(s, ctx);
/** Every opening a scene could show for these facts: each index tried in turn (openingText falls back to the first that
 *  fits when the index does not). */
const allTexts = (s: GameState, id: string, ctx: Ctx, n = 14) => [...new Set(Array.from({ length: n }, (_, o) => text(s, id, { ...ctx, o })))];

describe('R504: the pestilence abroad', () => {
  it('names the province as its year names it, and its governor\'s town', () => {
    const s = game('trajan');
    s.year = 106;
    const t = allTexts(s, 'plague_abroad', { prov: 'hispania_citerior', role: 'governor' });
    expect(t.length).toBeGreaterThan(3);
    for (const x of t) expect(x).not.toMatch(/Hispania Citerior/);
    expect(t.some((x) => /Tarraconensis/.test(x))).toBe(true);
  });

  it('is told more than one way, burned before the second century and buried after, with Asclepius before Constantine and the churches after', () => {
    const s = game('trajan');
    s.year = 120;
    const early = allTexts(s, 'plague_abroad', { prov: 'syria', role: 'officer' }).join('\n');
    expect(early).toMatch(/pyres/);
    expect(early).toMatch(/Asclepius/);
    expect(early).not.toMatch(/gravediggers|churches/);
    s.year = 330;
    const late = allTexts(s, 'plague_abroad', { prov: 'syria', role: 'officer' }).join('\n');
    expect(late).toMatch(/gravediggers/);
    expect(late).toMatch(/churches/);
    expect(late).not.toMatch(/pyres|Asclepius/);
  });

  it('an army in the field keeps its own camp words', () => {
    const s = game('trajan');
    s.year = 120;
    for (const x of allTexts(s, 'plague_abroad', { prov: 'syria', role: 'army' })) expect(x).toMatch(/Sickness has come into the camp/);
  });
});

describe('R504: gifts at a wedding or a consulship come where the man is', () => {
  const xen = (s: GameState, kind: string) => allTexts(s, 'xenia', { kind, pids: 'numidia', names: 'Masgaba', gifts: 'a golden crown', ret: 100 }, 10).join('\n');
  it('the atrium and the feast only for a man in Rome; abroad the messengers find him where he is', () => {
    const s = game('social');
    s.year = -100;
    s.player.inRome = true;
    expect(xen(s, 'wedding')).toMatch(/sit through the feast/);
    expect(xen(s, 'wedding')).not.toMatch(/find you where you are/);
    expect(xen(s, 'consul')).toMatch(/your atrium is full/);
    s.player.inRome = false;
    expect(xen(s, 'wedding')).not.toMatch(/sit through the feast/);
    expect(xen(s, 'wedding')).toMatch(/find you where you are/);
    expect(xen(s, 'consul')).not.toMatch(/your atrium is full/);
  });
});

describe('R504: the peoples beyond the frontiers, in their own years', () => {
  it('the Goths border Asia only in the years of their sea raids', () => {
    expect(bordersIn(POWER_DEFS.goths, 250)).not.toContain('asia');
    expect(bordersIn(POWER_DEFS.goths, 260)).toContain('asia');
    expect(bordersIn(POWER_DEFS.goths, 275)).toContain('asia');
    expect(bordersIn(POWER_DEFS.goths, 290)).not.toContain('asia');
    expect(bordersIn(POWER_DEFS.goths, 260)).toContain('moesia');
  });

  it('a boy given for the peace beyond northern Italy is given on the frontier of Raetia, once the Alps are Rome\'s', () => {
    const s = game('trajan');
    s.year = 100;
    const t = allTexts(s, 'war_hostage', { why: 'post', prov: 'gallia_cisalpina', gov: 'the governor', name: 'Hnaudifridus', adj: 'German', lord: '', pid: 'germans' });
    expect(t.some((x) => /Raetia/.test(x))).toBe(true);
    for (const x of t) expect(x).not.toMatch(/northern Italy|Cisalpine/);
  });

  it('no Caledonian embassy waits on Caesar while Agricola marches into their country', () => {
    const s = game('trajan');
    s.world.wars = [];
    s.year = 82;
    expect(envoyPowers(s).map((d) => d.id)).not.toContain('caledonians');
    s.year = 90;
    expect(envoyPowers(s).map((d) => d.id)).toContain('caledonians');
  });

  it('German guest-friends of the late empire bear names of their own age; the early names keep to theirs', () => {
    const s = game('trajan');
    s.year = 278;
    expect(hostNames(s, 'germans').some((n) => ['Semno', 'Igillus'].includes(n))).toBe(true);
    s.year = 300;
    const late = plainOf(s, 'germans');
    for (const n of ['Catumerus', 'Mallovendus', 'Deudorix', 'Cruptorix']) expect(late).not.toContain(n);
    expect(late).toContain('Hariulfus');
    expect(late).toContain('Hnaudifridus');
    s.year = 50;
    const early = plainOf(s, 'germans');
    expect(early).toContain('Catumerus');
    expect(early).not.toContain('Hariulfus');
    expect(PLAIN_YEARS.germans).toContainEqual(['Hariulfus', 261, 400]);
  });

  it('a Caledonian of the second century bears no Pict\'s name, and the Picts bear their own after AD 297', () => {
    const s = game('trajan');
    s.year = 100;
    expect(plainOf(s, 'caledonians')).toEqual(['Nectovelius']);
    expect(hostNames(s, 'caledonians')).not.toContain('Emchath');
    s.year = 350;
    const late = plainOf(s, 'caledonians');
    for (const n of ['Emchath', 'Virolec', 'Tarain', 'Drest', 'Talorc', 'Nechtan']) expect(late).toContain(n);
    expect(late).not.toContain('Nectovelius');
  });

  it('a Moorish boy of the empire bears a Moorish name of the empire; one of the Republic a name of the Republic', () => {
    const s = game('trajan');
    const later = new Set(NAME_POOLS.mauretanian);
    const earlier = new Set(NAME_POOLS.moorish);
    for (const hp of [ENEMY_PEOPLE['Moorish raiders'], ENEMY_PEOPLE['the Moorish tribes'], POWER_PEOPLE.mauri]) {
      s.year = 346;
      for (let i = 0; i < 20; i++) { const b = drawHostage(s, hp)!; expect(later.has(String(b.name)), String(b.name)).toBe(true); expect(b.adj).toBe('Moorish'); }
      s.year = -50;
      for (let i = 0; i < 20; i++) { const b = drawHostage(s, hp)!; expect(earlier.has(String(b.name)), String(b.name)).toBe(true); }
    }
  });
});

describe('R504: Numidia after Micipsa', () => {
  it('Adherbal holds Cirta from Micipsa\'s death until his cousin takes it, and Jugurtha reigns alone after', () => {
    const d = POWER_DEFS.numidia;
    expect(rulerIn(d, -119)?.name).toBe('Micipsa');
    expect(rulerIn(d, -116)?.name).toBe('Adherbal');
    expect(rulerIn(d, -110)?.name).toBe('Jugurtha');
  });

  it('Micipsa\'s deathbed looks to Adherbal, with Jugurtha the rival, and its letter has a year', () => {
    const bed = DEATHBEDS.find((e) => e.power === 'numidia' && e.king === 'Micipsa')!;
    expect(bed.heir).toBe('Adherbal');
    expect(bed.side?.name).toBe('Jugurtha');
    expect(planOf(bed)).toEqual({ L: -119, T: -118 });
  });
});

describe('R504: the enemy in a sentence', () => {
  it('plural captors hold, one man holds', () => {
    expect(captorMany('Cniva\'s Goths')).toBe(true);
    expect(captorMany('the Parthians')).toBe(true);
    expect(captorMany('Mithridates\' men')).toBe(true);
    expect(captorMany('the King of Pontus')).toBe(false);
    expect(captorMany('Jugurtha')).toBe(false);
  });

  it('a province\'s rising is "the rebels of Asia", not "the men of Rebels of Asia"', () => {
    expect(foeOf('Rebels of Asia')).toBe('the rebels of Asia');
    expect(foeName('Rebels of Asia')).toBe('the rebels of Asia');
  });
});

// ————— terms of peace —————
function atWar(name: string, prov: string, year: number): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 3, scenario: 'gracchi' });
  s.year = year;
  const pc = player(s);
  pc.birthYear = s.year - 40;
  pc.stats.martial = 25;
  pc.offices.push({ office: 'praetor', year: s.year - 3 });
  s.world.wars = [{ id: 'wx', name, province: prov, enemyStrength: 40, startedYear: s.year - 1, progress: 70, severity: 2 }];
  s.pending = [];
  giveCommand(s, 'consul', prov, { years: 3, imperial: year > -27 }); // (the lot gives no legions in Asia or Baetica: the emperor's own man has them, R545d)
  s.pending = [{ eventId: 'enemy_envoys', ctx: { war: 'wx' } }];
  return s;
}
const label = (s: GameState) => optionLabel(s, EVENTS.enemy_envoys.options[0], s.pending[0].ctx);

describe('R504: raiders and risings make their own peace, and the pig belongs to the Republic', () => {
  it('Moorish raiders give their chiefs\' sons and an end to the raids: no tribute', () => {
    const s = atWar('Moorish raiders', 'hispania_ulterior', 150);
    expect(label(s)).toBe('Grant them terms: hostages from their chiefs, and an end to the raids.');
    const out = resolveEvent(s, 0);
    expect(out).toMatch(/^The Moorish raiders send the sons of their chiefs to your camp as hostages/);
    expect(out).not.toMatch(/tribute|slaughtered pig/);
  });

  it('a province\'s rising gives up its arms and its leaders, and its towns are fined', () => {
    const s = atWar('Rebels of Asia', 'asia', 100);
    expect(label(s)).toBe('Grant them terms: their arms and their leaders given up, and their towns fined.');
    const out = resolveEvent(s, 0);
    expect(out).toMatch(/^The rebels of Asia pile their arms before your tribunal/);
    expect(out).not.toMatch(/tribute|slaughtered pig/);
  });

  it('a treaty with a people sworn over a pig in the Republic, and written down for Caesar under the emperors', () => {
    const r = atWar('the Arverni', 'gallia_transalpina', -100);
    expect(resolveEvent(r, 0)).toMatch(/slaughtered pig, in the old way\. The Arverni are at peace with Rome\./);
    const e = atWar('the Quadi', 'pannonia', 172);
    const out = resolveEvent(e, 0);
    expect(out).not.toMatch(/pig/);
    expect(out).toMatch(/written down and sent to Caesar\. The Quadi are at peace with Rome\./);
  });

  it('the hostages counted in a camp of the emperors\' age are not sworn for over a pig', () => {
    const s = game('trajan');
    s.year = 346;
    const t = allTexts(s, 'war_hostage', { name: 'Firmus', adj: 'Moorish', lord: '', pid: 'mauri' }).join('\n');
    expect(t).not.toMatch(/pig/);
    expect(t).toMatch(/sent to Caesar/);
    s.year = -100;
    expect(allTexts(s, 'war_hostage', { name: 'Volux', adj: 'Moorish', lord: '', pid: 'mauri' }).join('\n')).not.toMatch(/sent to Caesar/);
  });
});

describe('R504: an embassy never opens with the last embassy\'s words, and the moneylenders keep to their years', () => {
  it('Roman moneylenders at forty-eight in the hundred are no complaint of 118 or 106 BC', () => {
    const s = game('social');
    const pc = player(s);
    pc.senator = true; s.player.inRome = true; s.player.command = undefined;
    // a people between -20 and 20 to Rome brings a complaint (foreign.ts envoyKind)
    for (const f of Object.values(s.foreign!)) f.attitude = 0;
    let seen = 0;
    for (const y of [-118, -106]) {
      s.year = y; s.flags.foreignYear = y;
      for (let i = 0; i < 300; i++) {
        s.pending = [];
        delete s.flags.fenvAt;
        foreignMonthly(s);
        const pe = s.pending.find((e) => e.eventId === 'foreign_envoys');
        if (pe?.ctx.kind === 'complaint') { seen++; expect(text(s, 'foreign_envoys', pe.ctx)).not.toMatch(/forty-eight in the hundred/); }
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});
