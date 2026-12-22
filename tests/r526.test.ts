// R526: one timeline. The scripted history follows the game's own history (engine/timeline.ts): a Princeps Pompey is not
// stabbed at Pelusium and Caesar's Alexandria does not follow; Caesar's war, when it comes, is against Princeps Pompey;
// Marius in flight is no man of the Senate; a rising in the player's own province is his to answer; a new First Citizen
// is a plausible man and his accession a scene; the Social War breaks out after Drusus is dead.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, cleanPending, resolveEvent } from '../src/engine/events';
import type { GameState, Person } from '../src/engine/types';
import { beginCivilWar, checkEra, kinWord } from '../src/engine/era';
import { legionSide } from '../src/engine/civilwar';
import { killPerson } from '../src/engine/family';
import { contemporariesMonthly } from '../src/engine/contemporaries';
import { republicBeats } from '../src/engine/republicBeats';
import { leaderOf } from '../src/engine/comitatus';
import { ITINERA } from '../src/data/itinera';
import { HIST_BY_ID } from '../src/data/histwars';
import { outbreak } from '../src/engine/histwars';
import { GATES, divergence, figure, hasFled, holds, isFree, offScript, offScriptRuler, timelineMonthly, toldDeathHolds } from '../src/engine/timeline';
import { endMonth } from '../src/engine/turn';
import { botMonth, type Persona } from '../src/sim/bots';
import { shortName } from '../src/engine/util';

const start = (scenario: string, seed = 7, background = 'nobilis'): GameState =>
  createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario } as never);
const reroll = (s: GameState, k: number) => { s.rng = (k * 2654435761) >>> 0 || 1; };
let n = 0;
/** A new man in the game, made from another (same house unless told). */
function mk(s: GameState, base: Person, over: Partial<Person>): Person {
  const p: Person = { ...JSON.parse(JSON.stringify(base)), id: `t526_${n++}`, hist: undefined, childrenIds: [], offices: [], currentOffice: undefined, ...over };
  s.people[p.id] = p;
  return p;
}
/** 52 BC, and Pompey has taken the throne: the timeline has seen it. */
function pompeyRules(seed = 7): { s: GameState; pom: Person } {
  const s = start('catiline', seed);
  timelineMonthly(s); // the start, as history has it
  s.year = -52; s.month = 0; s.pending = [];
  const pom = figure(s, 'pompey_m')!;
  pom.alive = true; pom.exiled = false;
  s.era = 'principate'; s.princepsId = pom.id; pom.currentOffice = 'princeps'; pom.offices.push({ office: 'princeps', year: -52 });
  timelineMonthly(s);
  return { s, pom };
}
const caesarLeg = ITINERA.find((x) => x.id === 'it_caesar')!;

describe('R526: Pompey on the throne in 52 BC', () => {
  it('records the divergence: from which year, for which man, and who rules', () => {
    const { s, pom } = pompeyRules();
    expect(offScriptRuler(s)?.id).toBe(pom.id);
    expect(offScript(s, 'pompey_m')).toBe('throne:-52');
    expect(divergence(s)).toEqual({ since: -52, men: ['pompey_m'] });
  });

  it('no Pelusium: Caesar\'s Alexandria does not open while Pompey rules, nor after he dies on the throne', () => {
    const { s, pom } = pompeyRules();
    const caesar = figure(s, 'caesar')!;
    caesar.alive = true; caesar.exiled = false;
    caesar.offices.push({ office: 'consul', year: -48 });
    s.year = -48; s.month = 9;
    expect(holds(s, GATES.it_caesar)).toBe(false);
    expect(leaderOf(s, caesarLeg)).toBeUndefined();
    // his history's death (a beach in Egypt) is not the death of a reigning Princeps, and no year forces it
    expect(toldDeathHolds(s, pom)).toBe(false);
    s.month = 11;
    for (let k = 1; k <= 20; k++) { reroll(s, k); contemporariesMonthly(s); }
    expect(pom.alive).toBe(true);
    killPerson(s, pom, ', in his bed', true);
    s.princepsId = caesar.id; caesar.currentOffice = 'princeps'; // even with Caesar master after him
    expect(holds(s, GATES.it_caesar)).toBe(false);
    expect(leaderOf(s, caesarLeg)).toBeUndefined();
  });

  it('as history: Pompey stabbed in Egypt in 48 BC, no throne, Caesar consul: the leg opens', () => {
    const s = start('catiline', 7);
    timelineMonthly(s);
    s.year = -48; s.month = 9;
    const pom = figure(s, 'pompey_m')!;
    killPerson(s, pom, ', stabbed on a beach in Egypt', true);
    pom.deathYear = -48;
    const caesar = figure(s, 'caesar')!;
    caesar.alive = true; caesar.exiled = false;
    caesar.offices.push({ office: 'consul', year: -48 });
    expect(holds(s, GATES.it_caesar)).toBe(false); // R536: without his war there is no Pelusium
    s.era = 'civil_war'; s.sflags.cwRebel = caesar.id;
    expect(holds(s, GATES.it_caesar)).toBe(true);
    expect(leaderOf(s, caesarLeg)?.id).toBe(caesar.id);
  });

  it('Caesar\'s war comes in 49 BC against Princeps Pompey, told as such', () => {
    const { s, pom } = pompeyRules();
    const caesar = figure(s, 'caesar')!;
    caesar.alive = true; caesar.exiled = false;
    s.year = -49; s.month = 0; s.pending = [];
    delete s.flags.cwCooldown;
    checkEra(s);
    expect(s.era).toBe('civil_war');
    expect(s.sflags.cwRebel).toBe(caesar.id);
    const pe = s.pending.find((e) => e.eventId === 'civil_war')!;
    const text = EVENTS.civil_war.text(s, pe.ctx);
    expect(text).toContain(`to take the state from ${shortName(pom)}`);
    expect(text).not.toMatch(/Pelusium|emperor|purple/);
    expect(s.log.some((l) => l.text.includes(`take the state from ${shortName(pom)}`))).toBe(true);
  });

  it('a new Princeps after him is his kin and said so, or no namesake of his', () => {
    const { s, pom } = pompeyRules();
    s.year = -48; s.month = 6;
    // a Pompeius who is no kin of his, consul and ambitious: Rome does not take a stranger with his name for his heir
    const rufus = mk(s, pom, { praenomen: 'Gnaeus', cognomen: 'Rufus', birthYear: -95, fatherId: undefined, dignitas: 5000, alive: true, exiled: false, senator: true, offices: [{ office: 'consul', year: -55 }] });
    killPerson(s, pom, ', in his bed', true);
    s.pending = [];
    checkEra(s);
    const next = s.people[s.princepsId!];
    expect(next.alive).toBe(true);
    expect(next.id).not.toBe(rufus.id);
    expect(next.nomen === pom.nomen ? kinWord(s, pom, next) : 'ok').toBeTruthy();
    const pe = s.pending.find((e) => e.eventId === 'imperial_succession')!;
    expect(pe.ctx.dead).toBe(pom.id);
    const text = EVENTS.imperial_succession.text(s, pe.ctx);
    expect(text).toContain(`${shortName(pom)} is dead`);
    expect(text).toContain(shortName(next));
    expect(text.split('\n\n').length).toBe(2);
    expect(text).not.toMatch(/emperor|Praetorian/);
    expect(EVENTS.imperial_succession.options.length).toBe(3);
    for (const o of EVENTS.imperial_succession.options) expect(o.hint!(s, pe.ctx)).toMatch(/\d/);

    // his own son of age: the throne stays in the house, and the scene says whose son he is
    const t = pompeyRules().s;
    const p2 = figure(t, 'pompey_m')!;
    t.year = -48; t.month = 6;
    const son = mk(t, p2, { praenomen: 'Sextus', cognomen: 'Magnus', birthYear: -75, fatherId: p2.id, alive: true, exiled: false, dignitas: 10 });
    killPerson(t, p2, ', in his bed', true);
    t.pending = [];
    checkEra(t);
    expect(t.princepsId).toBe(son.id);
    const q = t.pending.find((e) => e.eventId === 'imperial_succession')!;
    expect(q.ctx).toMatchObject({ how: 'kin', kin: 'son' });
    expect(EVENTS.imperial_succession.text(t, q.ctx)).toMatch(/is his son/);
    expect(t.log.some((l) => /His son, .* succeeds him as Princeps/.test(l.text))).toBe(true);
  });
});

describe('R526: Marius in flight', () => {
  it('Marius fled to Africa in 88 BC is out of Rome\'s affairs until he comes back with Cinna', () => {
    const s = start('social', 7);
    timelineMonthly(s);
    const marius = figure(s, 'marius')!, sulla = figure(s, 'sulla')!;
    for (const p of [marius, sulla]) { p.alive = true; p.exiled = false; }
    s.families[marius.familyId].patrician = true; // (for the control below: before Sulla the first man of the Senate was a patrician, R545d)
    s.year = -88; s.month = 9; s.era = 'republic';
    republicBeats(s);
    expect(s.log.some((l) => l.text.includes('Marius escapes to Africa'))).toBe(true);
    expect(marius.exiled).toBe(true);
    expect(hasFled(s, 'marius')).toBe(true);
    expect(isFree(s, 'marius')).toBe(false);
    expect(offScript(s, 'marius')).toBeUndefined(); // history's own flight is no divergence
    expect(EVENTS.su_terror.valid!(s, {})).toBe(false);
    // the censors of January do not name an outlaw first man of the Senate
    const censors = Object.values(s.people).filter((p) => p.alive && p.senator && p.id !== marius.id && p.id !== s.playerId).slice(0, 2).map((p) => p.id);
    const tryCensors = (st: GameState): string | undefined => {
      st.month = 11; st.pending = [];
      delete st.flags['ps_-87'];
      st.people[marius.id].dignitas = 1e6;
      st.magistrates.censor = censors;
      st.electedNext.censor = censors;
      endMonth(st);
      return st.senate.princepsSenatus;
    };
    const fled = JSON.parse(JSON.stringify(s)) as GameState;
    expect(tryCensors(fled)).not.toBe(marius.id);
    // (a control: had he not fled, his dignitas would have made him first man of the Senate)
    const home = JSON.parse(JSON.stringify(s)) as GameState;
    home.people[marius.id].exiled = false; delete home.sflags.tl_fled_marius;
    home.flags.fasti_drift = 1; // (on history's rails the records say whom the censors name, dignitas or no: R541)
    expect(tryCensors(home)).toBe(marius.id);
    // November 87: back with Cinna, and Marius' terror can be told
    s.year = -87; s.month = 10;
    republicBeats(s);
    expect(isFree(s, 'marius')).toBe(true);
    expect(EVENTS.su_terror.valid!(s, {})).toBe(true);
    // dead before his return, the terror is never told
    const d = start('social', 8);
    const m2 = figure(d, 'marius')!;
    killPerson(d, m2, '', true);
    d.year = -87; d.month = 11;
    expect(EVENTS.su_terror.valid!(d, {})).toBe(false);
    expect(EVENTS.su_sulpicius.valid!(d, {})).toBe(false);
  });
});

describe('R526: the rising in your own province', () => {
  /** AD 68, a soldier of the legion in Galba's own province, and Galba rises. */
  function galba(seed = 7, prov = 'hispania_citerior'): GameState {
    const s = start('nero', seed, 'miles');
    s.pending = [];
    s.player.soldier!.province = prov;
    const id = s.sflags.pretender!;
    delete s.sflags.pretender;
    beginCivilWar(s, id, 'senate');
    return s;
  }
  it('Galba rises in Hispania Tarraconensis: the scene says so and gives a choice with odds, never "far from all this"', () => {
    const s = galba();
    expect(s.pending.map((e) => e.eventId)).toEqual(['tl_rising']);
    const pe = s.pending[0];
    const text = EVENTS.tl_rising.text(s, pe.ctx);
    expect(text).toMatch(/Galba has risen, and he has risen here/);
    expect(text).toMatch(/Hispania/);
    expect(text).not.toMatch(/far from all this/);
    const hints = EVENTS.tl_rising.options.map((o) => o.hint!(s, pe.ctx));
    expect(hints[0]).toMatch(/You march with .*Galba/);
    expect(hints[1]).toMatch(/^\d+% you get away/);
    expect(hints[2]).toMatch(/^\d+% you are left out of it/);
    // a soldier elsewhere still waits on the news
    const far = galba(7, 'syria');
    expect(far.pending.map((e) => e.eventId)).toEqual(['civil_war']);
  });
  it('each answer sets his side, and the side holds for the rest of the war', () => {
    const seen = new Set<string>();
    for (let k = 1; k <= 40; k++) {
      for (const i of [0, 1, 2]) {
        const s = galba();
        reroll(s, k);
        const out = (resolveEvent(s, i) as unknown as string) ?? '';
        void out;
        const side = s.sflags.cwSide;
        expect(s.sflags.tl_side).toBe(side);
        expect(legionSide(s)).toBe(side);
        if (i === 0) expect(side).toBe('rebel');
        if (i === 1) expect(['loyalist', 'rebel']).toContain(side);
        if (i === 2) expect(['neutral', 'rebel']).toContain(side);
        seen.add(`${i}:${side}`);
      }
    }
    expect([...seen].sort()).toEqual(['0:rebel', '1:loyalist', '1:rebel', '2:neutral', '2:rebel']);
  });
  it('Vespasian hailed in July 69: a man serving in Syria is asked there; Rome hears the news', () => {
    const s = start('nero', 7, 'miles');
    s.pending = [];
    s.player.soldier!.province = 'syria';
    s.flags.fourEmperors = 1;
    const v = figure(s, 'vespasian')!;
    v.alive = true; v.exiled = false;
    s.year = 69; s.month = 6;
    timelineMonthly(s);
    expect(s.log.some((l) => l.text.startsWith('On the first of July the legions in Egypt swear to Vespasian'))).toBe(true);
    const pe = s.pending.find((e) => e.eventId === 'tl_rising')!;
    expect(pe.ctx).toMatchObject({ kind: 'script', id: 'vespasian', prov: 'syria' });
    expect(EVENTS.tl_rising.text(s, pe.ctx)).toMatch(/This is Syria, where you serve/);
    expect(EVENTS.tl_rising.options[0].hint!(s, pe.ctx)).toMatch(/Vespasianus' opinion of you \+25/);
    // after a history that left the year's course (no flavian script), nothing is told
    const t = start('nero', 7, 'miles');
    t.pending = []; t.flags.fourEmperors = 2; t.year = 69; t.month = 6;
    timelineMonthly(t);
    expect(t.pending.some((e) => e.eventId === 'tl_rising')).toBe(false);
  });
});

describe('R526: the Social War in its season', () => {
  it('breaks out in October 91 at the earliest, and only once Drusus is dead', () => {
    const def = HIST_BY_ID.social;
    expect(outbreak(def)).toEqual({ year: -91, month: 9 });
    const s = start('social', 7);
    const drusus = figure(s, 'drusus')!;
    expect(def.when!(s)).toBe(!drusus.alive && s.world.alliesDiscontent > 50 && !s.laws.some((l) => l.id === 'lex_civitate'));
    s.world.alliesDiscontent = 80; s.laws = s.laws.filter((l) => l.id !== 'lex_civitate');
    drusus.alive = true;
    expect(def.when!(s)).toBe(false);
    killPerson(s, drusus, '', true);
    expect(def.when!(s)).toBe(true);
    // Drusus is not killed before September 91
    const t = start('social', 7);
    const d2 = figure(t, 'drusus')!;
    for (let m = 0; m < 8; m++) { t.month = m; for (let k = 1; k <= 10; k++) { reroll(t, k * 13 + m); contemporariesMonthly(t); } }
    expect(d2.alive).toBe(true);
  });
});

// ————— bot lives: no scripted line names a dead man as alive, or a ruler who is not ruling —————

interface Hit { life: string; year: number; what: string }
const checked: string[] = [];
const ends: Record<string, GameState> = {};
function sweep(lives: [string, Persona, number, string, ((s: GameState) => void)?][], years: number): Hit[] {
  const hits: Hit[] = [];
  let life = '';
  let cur: GameState | undefined;
  const restore: (() => void)[] = [];
  for (const [id, e] of Object.entries(EVENTS)) {
    if (!Array.isArray(e.options)) continue;
    e.options.forEach((o) => {
      const orig = o.effect;
      o.effect = (s: GameState, c: Record<string, string | number>) => {
        const g = GATES[id] ?? (id.startsWith('comes_') && c.it ? GATES[String(c.it)] : undefined);
        if (g) checked.push(id);
        if (g && !holds(s, g)) hits.push({ life, year: s.year, what: `${id}${c.it ? `(${c.it})` : ''} shown with its premise failed` });
        if (id === 'imperial_succession') {
          const p = s.people[String(c.pid)], d = c.dead ? s.people[String(c.dead)] : undefined;
          if (s.princepsId !== p.id || !p.alive) hits.push({ life, year: s.year, what: `succession scene for ${shortName(p)}, who is not ruling` });
          if (d && c.how !== 'kin' && p.nomen === d.nomen) hits.push({ life, year: s.year, what: `${shortName(p)} succeeds his namesake ${shortName(d)}, no kin` });
        }
        if (id === 'tl_rising' && c.kind === 'cw' && s.sflags.cwRebel !== String(c.rebel)) hits.push({ life, year: s.year, what: 'a rising for a rebel who is not the rebel' });
        return orig(s, c);
      };
      restore.push(() => { o.effect = orig; });
    });
  }
  try {
    for (const [sc, persona, seed, bg, setup] of lives) {
      life = `${sc} ${persona} ${seed}`;
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: bg, seed, scenario: sc } as never);
      cur = s;
      setup?.(s);
      let seen = s.log.length;
      for (let i = 0; i < 12 * years && !s.gameOver; i++) {
        botMonth(s, persona);
        cleanPending(s);
        for (const l of s.log.slice(Math.max(0, seen))) {
          // the censors' first man of the Senate is in Rome, not an outlaw in flight
          const m = /The censors name (.+) Princeps Senatus/.exec(l.text);
          if (m) {
            const ps = s.people[s.senate.princepsSenatus ?? ''];
            if (ps && (ps.exiled || (ps.hist && hasFled(s, ps.hist)))) hits.push({ life, year: l.year, what: `${m[1]} named Princeps Senatus in exile or flight` });
          }
          // a Princeps whose history never made him one is not killed by history's line for another man's end
          if (/stabbed on a beach in Egypt/.test(l.text)) {
            const pom = figure(s, 'pompey_m') ?? figure(s, 'pompey');
            if (pom?.offices.some((o) => o.office === 'princeps')) hits.push({ life, year: l.year, what: 'a Princeps Pompey stabbed at Pelusium' });
          }
          if (/succeeds him as Princeps/.test(l.text) && !s.people[s.princepsId ?? '']) hits.push({ life, year: l.year, what: 'a succession with no man on the throne' });
        }
        seen = s.log.length;
      }
      ends[life] = s;
    }
  } finally {
    for (const r of restore) r();
  }
  void cur;
  return hits;
}

/** Pompey seizes the throne as the game begins (63 BC): the bots live on in that history. */
const pompeySeizes = (s: GameState): void => {
  timelineMonthly(s);
  const pom = figure(s, 'pompey_m');
  if (!pom) return;
  s.era = 'principate'; s.princepsId = pom.id; pom.currentOffice = 'princeps'; pom.offices.push({ office: 'princeps', year: s.year });
};
/** Marius dies young, in 100 BC. */
const mariusDies = (s: GameState): void => { const m = figure(s, 'marius'); if (m) killPerson(s, m, '', true); };

describe('R526: bot lives keep one timeline', () => {
  it('across starts and seeds, forced alternate histories included, no scripted line contradicts the game\'s history', () => {
    const hits = sweep([
      ['catiline', 'careerist', 11, 'nobilis', pompeySeizes],
      ['catiline', 'warlord', 12, 'nobilis'],
      ['social', 'careerist', 13, 'nobilis'],
      ['social', 'demagogue', 14, 'nobilis', mariusDies],
      ['nero', 'warlord', 15, 'miles'],
      ['nero', 'careerist', 16, 'nobilis'],
      ['gracchi', 'careerist', 17, 'nobilis'],
    ], 22);
    expect(hits.map((h) => `${h.life} ${h.year}: ${h.what}`)).toEqual([]);
    // the sweep saw dated scenes with premises, and the forced histories took hold
    expect(checked.length).toBeGreaterThan(5);
    const alt = ends['catiline careerist 11'];
    expect(divergence(alt)?.since).toBe(-63);
    expect(alt.log.some((l) => /Pompey is dead, stabbed on the beach at Pelusium/.test(l.text))).toBe(false);
    process.stdout.write(`R526 sweep: ${checked.length} gated scenes shown; ${[...new Set(checked)].join(', ')}\n`);
    for (const [k, s] of Object.entries(ends)) process.stdout.write(`  ${k}: ended ${s.year}, ${JSON.stringify(divergence(s) ?? null)}, ruler ${s.princepsId ? shortName(s.people[s.princepsId]) : '-'}\n`);
  }, 600_000);
});
