import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { currentHeir, marry, playerDies } from '../src/engine/family';
import { focusAction, focusPaused, runFocus } from '../src/engine/focus';
import { naturalDeath, valetudoMonthly } from '../src/engine/valetudo';
import { slowDeath } from '../src/engine/valetudoState';
import { botMonth, type Persona } from '../src/sim/bots';
import { civilWarMonthly } from '../src/engine/civilwar';
import { player, shortName, age } from '../src/engine/util';
import type { GameState, Person } from '../src/engine/types';

function adult(seed = 3, sc = 'catiline'): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc });
  s.people[s.playerId].birthYear = s.year - 40;
  s.pending = [];
  s.player.actionsLeft = 3;
  return s;
}
/** a son of 18 and a wife, so the deathbed has someone at it */
function withFamily(s: GameState): { son: Person; wife: Person } {
  const pc = player(s);
  const wife = makePerson(s, { familyId: Object.keys(s.families).find((f) => f !== s.playerFamilyId)!, gender: 'f', birthYear: s.year - 35, nomen: 'Cornelia' });
  s.people[wife.id] = wife;
  marry(s, pc, wife, 0);
  s.pending = []; // the wedding is over (sponsa_loquitur, R537)
  const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 18, nomen: pc.nomen, fatherId: pc.id, motherId: wife.id });
  s.people[son.id] = son;
  pc.childrenIds.push(son.id);
  s.player.heirId = son.id;
  return { son, wife };
}
const answer = (s: GameState, label: RegExp) => {
  const pe = s.pending.shift()!;
  const o = EVENTS[pe.eventId].options.find((x) => label.test(x.label))!;
  return o.effect(s, pe.ctx);
};

describe('R528: warnings that are scenes', () => {
  it('each threshold warns once, again only when it worsens, and afresh after recovery', () => {
    const s = adult();
    player(s).health = 45; s.player.stress = 10;
    valetudoMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toEqual(['valetudo']);
    const c = s.pending[0].ctx;
    expect(EVENTS.valetudo.title(s, c)).toBe('Your Health Is Failing');
    expect(EVENTS.valetudo.text(s, c)).toMatch(/Your health is 45 of 100, your stress 10 of 100\..*chance you die in any month is (?:\d+|less than 1)%/s);
    s.pending = [];
    valetudoMonthly(s);
    expect(s.pending).toEqual([]);
    player(s).health = 25;
    valetudoMonthly(s);
    expect(EVENTS.valetudo.title(s, s.pending[0].ctx)).toBe('Gravely Ill');
    s.pending = [];
    player(s).health = 80; valetudoMonthly(s);
    expect(s.pending).toEqual([]);
    player(s).health = 45; valetudoMonthly(s);
    expect(s.pending.length).toBe(1);
    s.pending = [];
    s.player.stress = 96; player(s).health = 80; valetudoMonthly(s);
    expect(EVENTS.valetudo.title(s, s.pending[0].ctx)).toBe('The Breaking Point');
  });

  it('a drunkard is spoken to about the wine, and can put it down', () => {
    const s = adult();
    player(s).traits.push('drunkard');
    valetudoMonthly(s);
    const c = s.pending[0].ctx;
    expect(c.kind).toBe('drink');
    expect(EVENTS.valetudo.text(s, c)).toMatch(/wine/);
    const opts = EVENTS.valetudo.options.filter((o) => !o.hidden?.(s, c)).map((o) => o.label);
    expect(opts).toContain('Water your wine, and keep to it.');
    expect(opts).not.toContain('Take the waters at the springs of Campania.');
  });

  it('resting from a warning costs next month\'s actions and says so', () => {
    const s = adult();
    player(s).health = 25; valetudoMonthly(s);
    const out = answer(s, /^Rest in the country/);
    expect(out).toMatch(/−\d+ Stress, \+\d+ Health, you lose next month's actions/);
    expect(s.flags.lostActions).toBe(3);
    expect(s.flags.valetudoSeen).toBe(1);
  });

  it('the dice that would kill an unwarned man bring the warning instead; once seen, they can kill', () => {
    const s = adult();
    withFamily(s);
    player(s).birthYear = s.year - 80;
    player(s).health = 5;
    for (let i = 0; i < 400 && player(s).alive; i++) naturalDeath(s);
    expect(player(s).alive).toBe(true);
    expect(s.pending.filter((p) => p.eventId === 'valetudo').length).toBe(1);
    const old = s.playerId;
    answer(s, /^Ignore it/);
    for (let i = 0; i < 400 && s.playerId === old; i++) naturalDeath(s);
    expect(s.playerId).not.toBe(old);
    expect(s.pending[0].eventId).toBe('mors_lectus');
    expect(s.pending[0].ctx.warned).toBe(1);
  });
});

describe('R528: the deathbed and the funeral', () => {
  it('a slow death gets a deathbed with the wife and heir at it, then the funeral with the house in numbers', () => {
    const s = adult();
    const { son, wife } = withFamily(s);
    s.player.money = 40_000;
    s.player.household = [{ id: 'sv1', name: 'Eros', role: 'scriba', skill: 5, loyalty: 80, freed: false, since: 0 }];
    const dead = shortName(player(s));
    playerDies(s, 'after a long illness');
    expect(s.playerId).toBe(son.id);
    expect(s.pending.map((p) => p.eventId).slice(0, 2)).toEqual(['mors_lectus', 'succession']);
    const bed = s.pending[0];
    expect(EVENTS.mors_lectus.title(s, bed.ctx)).toBe(`The Deathbed of ${dead}`);
    const text = EVENTS.mors_lectus.text(s, bed.ctx);
    expect(text).toContain(`your wife ${shortName(wife)}`);
    expect(text).toContain(`your son ${shortName(son)}, ${age(s, son)}`);
    expect(text).toContain('after a long illness');
    expect(text).toContain('Eros');
    const freed = answer(s, /^Free your faithful slaves/);
    expect(freed).toMatch(/Eros/);
    expect(s.player.household![0].freed).toBe(true);
    const fun = EVENTS.succession.text(s, s.pending[0].ctx);
    expect(fun).toMatch(/What passes to you: [\d,]+ denarii; clients \d+( → \d+)?/);
    expect(fun).toMatch(/standing with the .*halved/);
    expect(fun).toContain(`You are now`);
    expect(EVENTS.succession.arc?.stage).toBe(2);
  });

  it('a sudden death is told in a short scene, how and where', () => {
    const s = adult();
    const { son } = withFamily(s);
    const dead = shortName(player(s));
    playerDies(s, 'killed at Cannae, in the ring of Hannibal\'s army');
    const pe = s.pending[0];
    expect(pe.eventId).toBe('mors_subita');
    expect(EVENTS.mors_subita.title(s, pe.ctx)).toBe(`How ${dead} Died`);
    const t = EVENTS.mors_subita.text(s, pe.ctx);
    expect(t).toContain('killed at Cannae');
    expect(t).not.toContain('in his house in Rome'); // a man killed at Cannae does not die in his house as well (R541b)
    expect(t).toContain(shortName(son));
    expect(s.pending[1].eventId).toBe('succession');
    // a sudden death that names no place of its own is told where he lives
    const h = adult(); withFamily(h);
    playerDies(h, 'suddenly, clutching his arm');
    expect(EVENTS.mors_subita.text(h, h.pending[0].ctx)).toContain('in his house in Rome');
  });

  it('slow and sudden causes are told apart', () => {
    expect(slowDeath('after a long illness')).toBe(true);
    expect(slowDeath('of a fever that would not break')).toBe(true);
    expect(slowDeath('suddenly, of a stroke at his own table')).toBe(false);
    expect(slowDeath('stabbed in the crowd on the Sacred Way')).toBe(false);
    expect(slowDeath('by his own hand, in the old Roman way')).toBe(false);
  });
});

describe('R528: the standing focus stops grinding', () => {
  it('at high stress the focus rests instead of pleading, and says so', () => {
    const s = adult();
    s.player.focus = 'courts';
    expect(focusAction(s, 'courts')).toBe('plead_case');
    s.player.stress = 95;
    expect(focusPaused(s)).toMatch(/stress 95/);
    expect(focusAction(s, 'courts')).toBe('rest');
    const before = s.log.length;
    runFocus(s);
    const lines = s.log.slice(before).map((l) => l.text);
    expect(lines.some((l) => /will not let the courts have the month: stress 95/.test(l))).toBe(true);
    expect(lines.some((l) => l.startsWith('Plead a Case'))).toBe(false);
  });

  it('low health holds it back too', () => {
    const s = adult();
    player(s).health = 30;
    expect(focusPaused(s)).toMatch(/health 30/);
    expect(focusAction(s, 'forum')).not.toBe('speech_rostra');
  });
});

describe('R528: in bot lives, no death by illness or stress comes unwarned', () => {
  it('every natural death of a sick or worn-out man follows a warning scene he answered', () => {
    // mark each generation that answered a warning (or had his last days told)
    const marked = new Set<string>();
    const restore: (() => void)[] = [];
    for (const id of ['valetudo', 'last_days']) for (const o of EVENTS[id].options) {
      const f = o.effect;
      o.effect = (s, c) => { marked.add(s.playerId); return f(s, c); };
      restore.push(() => { o.effect = f; });
    }
    let ill = 0; let warnings = 0;
    const bad: string[] = [];
    try {
      const lives: [string, Persona, number, boolean][] = [];
      const scs = ['gracchi', 'catiline', 'nero', 'trajan'];
      for (let i = 0; i < 12; i++) lives.push([scs[i % 4], (['careerist', 'demagogue', 'random'] as Persona[])[i % 3], 5280 + i, i % 2 === 0]);
      for (const [sc, p, seed, grind] of lives) {
        const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: sc });
        s.player.focus = 'courts';
        for (let m = 0; m < 12 * 30 && !s.gameOver; m++) {
          if (grind) { s.player.stress = Math.max(s.player.stress, 95); player(s).health = Math.min(player(s).health, 14); } // a life of lost cases, no sleep and a fever
          const who = s.playerId; const h = player(s).health; const st = s.player.stress;
          botMonth(s, p);
          if (s.playerId !== who) {
            const pe = s.pending.find((x) => x.eventId === 'succession') ?? s.pending.find((x) => x.eventId.startsWith('mors_'));
            const cause = String(pe?.ctx.cause ?? '');
            const natural = /long illness|would not break|stroke at his own table|fever caught on the road/.test(cause);
            if (natural && (h < 60 || st >= 80)) { ill++; if (!marked.has(who)) bad.push(`${sc} ${seed}: ${cause} (health ${h}, stress ${st})`); }
          }
          if (s.pending.some((x) => x.eventId === 'valetudo')) warnings++;
        }
      }
    } finally { for (const r of restore) r(); }
    expect(bad).toEqual([]);
    expect(ill).toBeGreaterThan(0); // the check saw real deaths
    expect(warnings).toBeGreaterThan(0);
  }, 600_000);
});

// heirs are found where the brief says: currentHeir is used by the deathbed's will
it('the heir named at the bed is the heir who succeeds', () => {
  const s = adult();
  const { son } = withFamily(s);
  expect(currentHeir(s)?.id).toBe(son.id);
});

describe('R528: an 8-year-old heir inherits no command and no side in a civil war (ck_vet defect 4)', () => {
  it('the father\'s command, posting and side die with him; the war\'s scenes of marching and legions are closed to the boy', () => {
    const s = adult(11, 'catiline');
    const { son } = withFamily(s);
    son.birthYear = s.year - 8;
    const rebel = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.senator)!;
    s.era = 'civil_war';
    s.sflags.cwRebel = rebel.id;
    s.sflags.cwSide = 'rebel';
    s.player.command = { province: 'gallia_cis', legions: 2, loyalty: 60, untilYear: s.year + 2 } as GameState['player']['command'];
    playerDies(s, 'devoted to the gods below, riding alone into the enemy, as the Decii did');
    expect(s.playerId).toBe(son.id);
    expect(s.player.command).toBeUndefined();
    expect(s.player.post).toBeUndefined();
    expect(s.player.candidacy).toBeUndefined();
    expect(s.sflags.cwSide).toBe('neutral');
    // the war's first hour: the boy can only stand aside
    const cw = EVENTS.civil_war;
    const ctx = { rebel: rebel.id };
    expect(cw.options[0].blocked?.(s, ctx)).toMatch(/is [78]: a boy marches with no one/);
    expect(cw.options[1].blocked?.(s, ctx)).toMatch(/is [78]:/);
    expect(cw.options[2].blocked?.(s, ctx) ?? null).toBeNull();
    // no legate sells a legion to a boy, however long the war lasts
    expect(EVENTS.cw_defector.valid?.(s, {})).toBe(false);
    s.pending = [];
    for (let i = 0; i < 300; i++) civilWarMonthly(s);
    expect(s.pending.filter((p) => p.eventId.startsWith('cw_'))).toEqual([]);
  });

  it('a grown heir keeps his father\'s side', () => {
    const s = adult(12, 'catiline');
    const { son } = withFamily(s);
    son.birthYear = s.year - 20;
    s.era = 'civil_war'; s.sflags.cwSide = 'rebel'; s.sflags.cwRebel = 'nobody';
    playerDies(s, 'killed in battle');
    expect(s.sflags.cwSide).toBe('rebel');
    expect(EVENTS.cw_defector.valid?.(s, {})).toBe(true);
  });
});
