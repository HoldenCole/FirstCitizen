import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { BACKGROUNDS, createNewGame } from '../src/engine/newgame';
import { SCENARIOS } from '../src/data/scenarios';
import { botMonth, type Persona } from '../src/sim/bots';
import { addressAs, ancestorsMasked, birthLine, birthOf, hasGreatKin, humbleBorn, manOfYourRank, monthsSinceToga, togaNew, wellBorn, youngMan } from '../src/engine/station';
import { sponsorOf, youngInvitable } from '../src/engine/comitatus';
import { ITINERA } from '../src/data/itinera';
import type { Background, GameState } from '../src/engine/types';
import { age, player } from '../src/engine/util';

const game = (background: Background, scenario = 'catiline', seed = 530) => createNewGame({ praenomen: 'Marcus', nomen: 'Seius', background, seed, scenario });
const months = (s: GameState, n: number) => { for (let i = 0; i < n; i++) { s.month++; if (s.month > 11) { s.month = 0; s.year = s.year === -1 ? 1 : s.year + 1; } s.stats.monthsPlayed++; } };

describe('station: who the player is', () => {
  it('reads his birth from his background', () => {
    expect(birthOf(game('plebs'))).toBe('subura');
    expect(birthOf(game('miles'))).toBe('conscript');
    expect(birthOf(game('novus'))).toBe('newman');
    expect(birthOf(game('nobilis'))).toBe('noble');
    expect(birthOf(game('patrician'))).toBe('patrician');
    expect(birthOf(game('heir'))).toBe('noble');
    expect(birthOf(game('provincial', 'trajan'))).toBe('provincial');
    expect(birthOf(game('socius', 'social'))).toBe('ally');
    expect(wellBorn(game('plebs'))).toBe(false);
    expect(humbleBorn(game('miles'))).toBe(true);
    expect(wellBorn(game('nobilis'))).toBe(true);
  });

  it('describes him truly, and calls him young only while he is', () => {
    const s = game('plebs');
    expect(birthLine(s)).toBe('a shopkeeper\'s son from the Subura');
    expect(birthLine(game('nobilis'))).toBe('a young man of good family');
    expect(youngMan(s)).toBe('young man');
    player(s).birthYear -= 20;
    expect(age(s, player(s))).toBeGreaterThanOrEqual(30);
    expect(youngMan(s)).toBe('man');
  });

  it('a stranger calls him senator only when he sits in the Senate', () => {
    const s = game('plebs');
    expect(addressAs(s)).toBe('friend');
    expect(manOfYourRank(s)).toBe('a man of your means');
    player(s).senator = true;
    expect(addressAs(s)).toBe('senator');
    expect(manOfYourRank(s)).toBe('a senator');
    expect(addressAs(game('nobilis'))).toBe('noble sir');
  });

  it('a new man has no ancestors\' masks, and no kin among the great unless a senator is his kinsman', () => {
    expect(ancestorsMasked(game('plebs'))).toBe(false);
    expect(ancestorsMasked(game('novus'))).toBe(false);
    expect(ancestorsMasked(game('patrician'))).toBe(true);
    expect(hasGreatKin(game('nobilis'))).toBe(true);
    const s = game('plebs');
    expect(hasGreatKin(s)).toBe(false);
  });

  it('counts the months since the toga from the real day', () => {
    const s = game('plebs');
    expect(monthsSinceToga(s)).toBe(0);
    expect(togaNew(s)).toBe(true);
    months(s, 21);
    expect(monthsSinceToga(s)).toBe(21);
    expect(togaNew(s)).toBe(false);
  });
});

describe('scenes that claimed a birth, a rank or kin he lacks', () => {
  const young = ITINERA.find((it) => it.young)!;

  it('a Subura boy with no kin, no patron and no standing is not asked into a general\'s train', () => {
    const s = game('plebs');
    expect(sponsorOf(s)).toBeUndefined();
    expect(youngInvitable(s, young)).toBe(false);
  });

  it('when a patron writes for a humble young man, the letter names the patron, not a kinsman, and no good family', () => {
    const s = game('plebs');
    const pat = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.senator && p.familyId !== s.playerFamilyId)!;
    s.sflags.tiroPatron = pat.id;
    const sp = sponsorOf(s)!;
    expect(sp.train).toBe('a patron\'s');
    const e = EVENTS.comes_contubernium;
    const ctx = { it: young.id };
    const text = e.text(s, ctx);
    expect(text).not.toMatch(/kinsman|good family/);
    expect(e.options[0].labelFn!(s, ctx)).not.toMatch(/kinsman/);
  });

  it('he cannot pay for a train with money he does not have', () => {
    const s = game('plebs');
    s.player.money = 100;
    const e = EVENTS.comes_contubernium;
    expect(e.options[0].blocked!(s, { it: young.id })).toMatch(/You need/);
    s.player.money = 1000;
    expect(e.options[0].blocked!(s, { it: young.id })).toBeNull();
    expect(e.options[1].blocked!(s, { it: young.id })).toMatch(/You need 2,400 denarii/);
  });

  it('a noble young man is offered the place by a kinsman, as a young man of good family', () => {
    const s = game('nobilis');
    expect(sponsorOf(s)?.train).toBe('a kinsman\'s');
  });

  it('"the toga is a few weeks old" is never shown 21 months after the toga', () => {
    const s = game('plebs');
    months(s, 21);
    const men = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.senator).slice(0, 2);
    const ctx = { o: 0, fol: 0, m0: men[0].id, m1: men[1].id };
    expect(EVENTS.tiro_pick.text(s, ctx)).not.toMatch(/weeks old/);
    const fresh = game('plebs');
    expect(EVENTS.tiro_pick.text(fresh, ctx)).toMatch(/weeks old/);
  });

  it('the charioteer is not told that a shopkeeper\'s son is a senator', () => {
    const s = game('plebs');
    const opt = EVENTS.circus_star.options[2];
    expect(opt.labelFn!(s, {})).not.toMatch(/senator/);
    player(s).senator = true;
    expect(opt.labelFn!(s, {})).toMatch(/a senator does not/);
  });

  it('the first choice swears by ancestors only for a man who has them, and by no Republic under the emperors', () => {
    const lab = (s: GameState) => EVENTS.intro.options[0].labelFn!(s, {});
    expect(lab(game('nobilis'))).toBe('I will serve the Republic, as my ancestors did.');
    expect(lab(game('plebs'))).not.toMatch(/ancestors/);
    expect(lab(game('nobilis', 'trajan'))).not.toMatch(/Republic/);
  });

  it('the background blurbs read right in every start: no Republic under the emperors', () => {
    for (const sc of SCENARIOS.filter((x) => x.era === 'principate')) {
      for (const b of sc.backgrounds) expect(`${sc.id} ${b}: ${BACKGROUNDS[b].desc}`).not.toMatch(/Republic/);
    }
  });
});

// ——— bot lives: every background, several starts ———
interface Hit { rule: string; where: string; text: string }
const HUMBLE_WELLBORN = /\b(?:a|as a) young man of good family\b|young men of good family|\bnoble sir\b|a friend of good family|natural rulers/i;
const SENATOR_ADDRESS = /[,"]\s*senator[.!?,"]|a senator does not keep company/i;

function lives(runs: [string, Background][], personas: Persona[], years: number): Hit[] {
  const hits: Hit[] = [];
  const check = (s: GameState, where: string, text: string) => {
    if (!text) return;
    const snip = (re: RegExp) => { const m = re.exec(text)!; return text.slice(Math.max(0, m.index - 80), m.index + m[0].length + 40).replace(/\s+/g, ' '); };
    const tag = `${s.sflags.background} ${s.year}`;
    if (humbleBorn(s) && HUMBLE_WELLBORN.test(text)) hits.push({ rule: 'humble called well-born', where: `${tag} ${where}`, text: snip(HUMBLE_WELLBORN) });
    if (!player(s).senator && SENATOR_ADDRESS.test(text)) hits.push({ rule: 'non-senator addressed as senator', where: `${tag} ${where}`, text: snip(SENATOR_ADDRESS) });
    if (/weeks old/i.test(text) && monthsSinceToga(s) > 3) hits.push({ rule: 'toga weeks old, months later', where: `${tag} ${where} (${monthsSinceToga(s)} months)`, text: snip(/weeks old/i) });
  };
  const restore: (() => void)[] = [];
  for (const [id, e] of Object.entries(EVENTS)) {
    if (!Array.isArray(e.options)) continue;
    e.options.forEach((o) => {
      const orig = o.effect;
      o.effect = (s: GameState, c: Record<string, string | number>) => {
        try {
          check(s, `event ${id} text`, e.text(s, c));
          e.options.forEach((x, j) => { if (!x.hidden?.(s, c)) check(s, `event ${id} option ${j}`, x.labelFn ? x.labelFn(s, c) : x.label); });
        } catch { /* a premise gone: the scene would not be shown */ }
        return orig(s, c);
      };
      restore.push(() => { o.effect = orig; });
    });
  }
  try {
    let seed = 5300;
    for (const [sc, bg] of runs) for (const p of personas) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Seius', background: bg, seed: seed++, scenario: sc });
      for (let i = 0; i < 12 * years && !s.gameOver; i++) botMonth(s, p);
    }
  } finally {
    for (const r of restore) r();
  }
  return hits;
}

describe('bot lives over every background', () => {
  it('no humble man is called well-born, no non-senator is hailed as senator, no stale toga line', () => {
    const runs: [string, Background][] = [
      ['catiline', 'plebs'], ['gracchi', 'miles'], ['catiline', 'miles'], ['nero', 'plebs'], ['trajan', 'miles'],
      ['social', 'socius'], ['trajan', 'provincial'], ['gracchi', 'novus'], ['catiline', 'nobilis'], ['nero', 'patrician'], ['social', 'heir'],
    ];
    const hits = lives(runs, ['careerist', 'random'], 18);
    expect(hits.map((h) => `${h.rule} | ${h.where} | ${h.text}`)).toEqual([]);
  }, 900_000);
});
