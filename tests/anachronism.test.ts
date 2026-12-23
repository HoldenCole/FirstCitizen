import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { ACTIONS, actionShown } from '../src/engine/actions';
import { visibleDecisions } from '../src/engine/decisions';
import { botMonth, type Persona } from '../src/sim/bots';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { DATED, dated, outOfYear } from '../src/data/datedThings';

/**
 * Bot lives across every age, with every scene, choice, result, visible action and decision checked against the year
 * it is shown in: Republican machinery in the Empire, buildings before they stood, men quoted before they were born,
 * and broken words. A hit names the rule, where it was shown, the first year and a snippet.
 */
type Rule = [string, RegExp, (y: number) => boolean];
const before = (y0: number) => (y: number) => y < y0;
const after = (y0: number) => (y: number) => y > y0;
const ANACHRONISMS: Rule[] = [
  ['tribal assembly', /\btribal (assembly|vote|elections?)\b|\bcomitia tributa\b|\bthe tribes vote\b/i, after(30)],
  ['centuriate assembly', /\bcomitia centuriata\b|\bcenturiate assembly\b/i, after(30)],
  ['censors', /\bcensors?\b|\bcensorship\b/i, (y) => y > 100 && !(y >= 248 && y <= 253)],
  ['senatus consultum ultimum', /\bsenatus consultum ultimum\b|\bultimate decree\b/i, after(-27)],
  ['triarii/hastati/maniples', /\btriarii\b|\bhastati\b|\bmaniples?\b|\bvelites\b/i, after(-100)],
  ['dictator for life', /\bDictator for Life\b/i, after(-27)],
  ['Rubicon', /\bRubicon\b/, after(-27)],
  ['emperor', /\bemperors?\b/i, before(-31)],
  ['Praetorians', /\bPraetorian(s| Guard| cohorts?)\b/, before(-27)],
  ['praetorian prefect', /\bpraetorian prefect\b/i, before(-2)],
  ['Augusta', /\bAugusta\b/, before(14)],
  ['Augustus', /\bAugustus\b/, before(-27)],
  ['a gate of Aurelian\'s wall', /\b(Flaminian|Tiburtine|Salarian|Pincian|Asinarian|Ostian|Nomentan|Appian) Gate\b/, before(271)],
  ['Constantinople', /\bConstantinople\b/, before(324)],
  ['solidus', /\bsolid(us|i)\b/i, before(309)],
  ['follis', /\bfollis\b/i, before(294)],
  ['Christian', /\bChristians?\b|\bChrist\b/, before(33)],
  ['bishop', /\bbishops?\b/i, before(60)],
  ['church', /\bchurch(es)?\b/i, before(60)],
  ['pope', /\bpope\b/i, before(250)],
  ['monks', /\bmonks?\b|\bmonaster(y|ies)\b/i, before(270)],
  ['Tetrarchs', /\bTetrarch|\btetrarch(s|y)\b/, before(293)], // (one tetrarch, small letter: Herod Antipas of Galilee)
  ['diocese', /\bdioceses?\b/i, before(297)],
  ['Mithras', /\bMithra(s|eum)\b/, before(70)],
  ['Sol Invictus', /\bSol Invictus\b|\bUnconquered Sun\b/, before(218)],
  ['Colosseum', /\bColosseum\b|\bFlavian Amphitheatre\b/, before(80)],
  ['Pantheon', /\bPantheon\b/, before(-25)],
  ['Baths of Agrippa', /\bBaths of Agrippa\b|\bAgrippa's baths\b/i, before(-25)],
  ['Baths of Nero', /\bBaths of Nero\b|\bNero's baths\b/i, before(62)],
  ['Baths of Titus', /\bBaths of Titus\b|\bTitus' baths\b/i, before(80)],
  ['Baths of Trajan', /\bBaths of Trajan\b|\bTrajan's baths\b/i, before(109)],
  ['Baths of Caracalla', /\bBaths of Caracalla\b|\bCaracalla's baths\b/i, before(216)],
  ['Baths of Diocletian', /\bBaths of Diocletian\b|\bDiocletian's baths\b/i, before(306)],
  ['Aurelian Walls', /\bAurelian(?:'s)? Walls?\b/, before(271)],
  ["Hadrian's Wall", /\bHadrian's Wall\b/, before(122)],
  ["Trajan's Column", /\bTrajan's Column\b/, before(113)],
  ["Trajan's Forum", /\bForum of Trajan\b|\bTrajan's Forum\b/, before(112)],
  ['Forum of Augustus', /\bForum of Augustus\b/, before(-2)],
  ['Theatre of Pompey', /\bTheatre of Pompey\b|\bPompey's theatre\b/i, before(-55)],
  ['Theatre of Marcellus', /\bTheatre of Marcellus\b/, before(-13)],
  ['Curia Julia', /\bCuria Julia\b/, before(-29)],
  ['Ara Pacis', /\bAra Pacis\b/, before(-9)],
  ['Golden House', /\bDomus Aurea\b|\bGolden House\b/, before(64)],
  ['Arch of Titus', /\bArch of Titus\b/, before(81)],
  ['Arch of Constantine', /\bArch of Constantine\b/, before(315)],
  ['Basilica Julia', /\bBasilica Julia\b/, before(-46)],
  ['Via Egnatia', /\bVia Egnatia\b|\bEgnatian Way\b/, before(-146)],
  ['Via Aurelia', /\bVia Aurelia\b|\bAurelian Way\b/, before(-241)],
  ['Via Flaminia', /\bVia Flaminia\b|\bFlaminian Way\b/, before(-220)],
  ['July', /\bJuly\b/, before(-44)],
  ['Caligula', /\bCaligula\b/, before(12)],
  ['Vespasian', /\bVespasian\b/, before(9)],
  ['Trajan', /\bTrajan\b/, before(53)],
  ['Hadrian', /\bHadrian\b/, before(76)],
  // the emperor, not a Marcus of the Republic's Aurelii (M. Aurelius Cotta, consul 74 BC; the Aurelii Orestae and Scauri)
  ['Marcus Aurelius', /\bMarcus Aurelius\b(?! (?:Cotta|Orestes|Scaurus)\b)/, before(121)],
  ['Diocletian', /\bDiocletian\b/, before(244)],
  ['Constantine', /\bConstantine\b/, before(272)],
  ['Augustine', /\bAugustine\b/, before(354)],
  ['Ambrose', /\bAmbrose\b/, before(339)],
  ['Jerome', /\bJerome\b/, before(347)],
  ['Seneca', /\bSeneca\b/, before(-54)],
  ['Cicero', /\bCicero\b/, before(-106)],
  ['the dictator Caesar', /\bthe dictator Caesar\b|\bDivus Iulius\b|\bCaesar crossed\b/, before(-49)],
  ['doubled word', /\b(the|a|an|of|to|and|his|her|in|is|was|for|with|on|at|by)\s+\1\b/i, () => true],
  ['an a', /\ban a\b|\ba an\b/i, () => true],
  ['candidates for the office', /\bcandidates? for the (consul|praetor|quaestor|aedile|tribune|censor)\b(?!ship)/i, () => true],
  ['broken value', /\bundefined\b|\bNaN\b|\[object Object\]|\bnull\b|\bInfinity\b/, () => true],
  ['same percent', /from (\d+)% to \1%/, () => true],
  ['lowercase sentence start', /[.!?]\s+(?!e\.g\.|i\.e\.)[a-z][a-z]+\b/, () => true],
];

interface Hit { rule: string; year: number; where: string; text: string; n: number }

function audit(scenarios: string[], personas: Persona[], years: number, seed0: number, background: 'nobilis' | 'novus' = 'nobilis'): Hit[] {
  const hits = new Map<string, Hit>();
  const check = (year: number, where: string, text: string) => {
    if (!text) return;
    // the table of dated things (data/datedThings.ts), on the text as the player reads it: a thing named outside its years
    const shown = dated(text, year);
    for (const d of outOfYear(shown, year)) {
      const m = d.re.exec(shown)!;
      const k = `dated: ${d.id}|${where}`;
      const h = hits.get(k);
      if (h) h.n++;
      else hits.set(k, { rule: `dated: ${d.id}`, year, where, text: shown.slice(Math.max(0, m.index - 60), m.index + 80).replace(/\s+/g, ' '), n: 1 });
    }
    for (const [rule, re, bad] of ANACHRONISMS) {
      if (!bad(year)) continue;
      const m = re.exec(text);
      if (!m) continue;
      const i = Math.max(0, m.index - 60);
      const snip = text.slice(i, m.index + m[0].length + 60).replace(/\s+/g, ' ');
      const k = `${rule}|${where}`;
      const h = hits.get(k);
      if (h) h.n++;
      else hits.set(k, { rule, year, where, text: snip, n: 1 });
    }
  };
  const restore: (() => void)[] = [];
  for (const [id, e] of Object.entries(EVENTS)) {
    if (!Array.isArray(e.options)) continue;
    e.options.forEach((o, i) => {
      const orig = o.effect;
      o.effect = (s: GameState, c: Record<string, string | number>) => {
        // the scene as the player saw it, read before the choice changes anything (text and labels roll no dice)
        try {
          check(s.year, `event ${id} text`, e.text(s, c));
          check(s.year, `event ${id} title`, e.title(s, c));
          e.options.forEach((x, j) => {
            if (x.hidden?.(s, c)) return;
            check(s.year, `event ${id} option ${j}`, x.labelFn ? x.labelFn(s, c) : x.label);
            check(s.year, `event ${id} hint ${j}`, x.hint ? x.hint(s, c) : '');
          });
        } catch { /* a premise gone: the scene would not be shown */ }
        const r = orig(s, c);
        check(s.year, `event ${id} result ${i}`, r);
        return r;
      };
      restore.push(() => { o.effect = orig; });
    });
  }
  try {
    let seed = seed0;
    for (const sc of scenarios) for (const p of personas) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background, seed: seed++, scenario: sc });
      // the log keeps its last 600 entries: follow the newest entry seen by identity, not the log's length
      let last = s.log[s.log.length - 1];
      for (let i = 0; i < 12 * years && !s.gameOver; i++) {
        botMonth(s, p);
        if (i % 6 === 0) {
          for (const a of ACTIONS) if (actionShown(s, a)) check(s.year, `action ${a.id}`, `${a.name}. ${a.desc}`);
          for (const d of visibleDecisions(s)) check(s.year, `decision ${d.id}`, `${d.name}. ${d.desc}`);
        }
        const from = last ? s.log.lastIndexOf(last) + 1 : 0;
        for (let j = from; j < s.log.length; j++) check(s.log[j].year, `log ${s.log[j].kind}`, s.log[j].text);
        last = s.log[s.log.length - 1];
      }
    }
  } finally {
    for (const r of restore) r();
  }
  return [...hits.values()];
}

describe('nothing is shown out of its age', () => {
  it('no anachronisms or broken words across the ages (bot lives from 218 BC to AD 357)', () => {
    const hits = audit(['hannibal', 'gracchi', 'social', 'catiline', 'nero', 'trajan', 'decius', 'diocletian', 'constantine'], ['careerist', 'warlord'], 35, 701);
    expect(hits.map((h) => `${h.rule} | ${h.where} | ${h.year} | ×${h.n} | ${h.text}`)).toEqual([]);
  }, 1_500_000);

  it('Rome under Tiberius, from AD 19 (R563)', () => {
    const hits = audit(['tiberius'], ['careerist', 'warlord', 'demagogue'], 35, 811);
    expect(hits.map((h) => `${h.rule} | ${h.where} | ${h.year} | ×${h.n} | ${h.text}`)).toEqual([]);
  }, 1_500_000);

  it('the other starts of a life: a new man and a knight\'s son, other lives, the same ages', () => {
    const hits = audit(['hannibal', 'gracchi', 'catiline', 'trajan', 'decius', 'constantine'], ['demagogue'], 25, 9701, 'novus');
    expect(hits.map((h) => `${h.rule} | ${h.where} | ${h.year} | ×${h.n} | ${h.text}`)).toEqual([]);
  }, 1_500_000);
});

describe('the table of dated things (data/datedThings.ts)', () => {
  it('each thing has a year, one name each, and words that are themselves in their year', () => {
    expect(new Set(DATED.map((d) => d.id)).size).toBe(DATED.length);
    for (const d of DATED) {
      expect(d.from !== undefined || d.to !== undefined, d.id).toBe(true);
      expect(d.re.global, `${d.id}: the test of a name keeps no place`).toBe(false);
      if (d.before) expect(d.from, d.id).toBeDefined();
      if (d.after) expect(d.to, d.id).toBeDefined();
      for (const [re] of [...(d.before ?? []), ...(d.after ?? [])]) expect(re.global, `${d.id}: ${re}`).toBe(true);
    }
  });

  it('turning a text twice changes nothing more', () => {
    const t = 'The jury votes; no juror, no jury. +500 denarii, ten thousand sesterces, +4 with the Populares, Optimates −2. Homer and Ennius. He says Mass; the whole Mass.';
    for (const y of [-218, -180, -140, 100, 250, 300, 390]) expect(dated(dated(t, y), y), String(y)).toBe(dated(t, y));
  });
});
