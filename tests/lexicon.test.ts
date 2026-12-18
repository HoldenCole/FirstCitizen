import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { LEXICON, lexTip, lexTipFor, lexiconFor, markTerms, searchLexicon } from '../src/data/lexicon';
import type { LexSegment } from '../src/data/lexicon';
import { lexNodes } from '../src/ui/lexicon';

const marked = (segs: LexSegment[]) => segs.filter((s): s is Extract<LexSegment, { key: string }> => 'key' in s);
const keys = (text: string, year: number) => marked(markTerms(text, year)).map((s) => s.key);
const joined = (segs: LexSegment[]) => segs.map((s) => s.text).join('');

describe('lexicon data', () => {
  it('has at least 150 entries with unique keys', () => {
    expect(LEXICON.length).toBeGreaterThanOrEqual(150);
    expect(new Set(LEXICON.map((e) => e.key)).size).toBe(LEXICON.length);
  });

  it('never gives one spelling to two entries', () => {
    const owner = new Map<string, string>();
    const clashes: string[] = [];
    for (const e of LEXICON) {
      expect(e.terms.length, e.key).toBeGreaterThan(0);
      for (const t of e.terms) {
        expect(t, `${e.key}: terms are lower case`).toBe(t.toLowerCase());
        expect(t.trim(), e.key).toBe(t);
        const prev = owner.get(t);
        if (prev && prev !== e.key) clashes.push(`${t}: ${prev} / ${e.key}`);
        owner.set(t, e.key);
      }
    }
    expect(clashes).toEqual([]);
  });

  it('keeps every definition short, plain and sourced', () => {
    for (const e of LEXICON) {
      expect(e.title.length, e.key).toBeGreaterThan(0);
      expect(e.source.length, `${e.key} has a source`).toBeGreaterThan(3);
      for (const d of [{ def: e.def, source: e.source }, ...(e.era ?? [])]) {
        expect(d.def.length, `${e.key}: under 280 characters`).toBeLessThan(280);
        expect(d.def.length, e.key).toBeGreaterThan(40);
        expect(d.def, `${e.key}: ends with a full stop`).toMatch(/\.$/);
        if (d.source !== undefined) expect(d.source.length, e.key).toBeGreaterThan(3);
      }
      if (e.from !== undefined && e.to !== undefined) expect(e.from, e.key).toBeLessThanOrEqual(e.to);
    }
  });

  it('gives each year at most one definition per entry', () => {
    for (const e of LEXICON) {
      const eras = e.era ?? [];
      for (let a = 0; a < eras.length; a++)
        for (let b = a + 1; b < eras.length; b++) {
          const lo = Math.max(eras[a].from ?? -Infinity, eras[b].from ?? -Infinity);
          const hi = Math.min(eras[a].to ?? Infinity, eras[b].to ?? Infinity);
          expect(lo > hi, `${e.key}: eras ${a} and ${b} overlap`).toBe(true);
        }
    }
  });

  it('holds no personal names as terms', () => {
    const names = ['caesar', 'augustus', 'cicero', 'cato', 'gracchus', 'sulla', 'marius', 'arius', 'tiro', 'constantine', 'scipio', 'pompey'];
    for (const e of LEXICON) for (const n of names) expect(e.terms, e.key).not.toContain(n);
  });
});

describe('lexiconFor', () => {
  const def = (key: string, year: number) => lexiconFor(year).find((x) => x.key === key);

  it('switches era definitions at the right years', () => {
    const republic = def('consul', -100)!;
    const principate = def('consul', 100)!;
    const late = def('consul', 300)!;
    expect(republic.def).toMatch(/centuries/);
    expect(republic.source).toBe('Polybius 6.12');
    expect(principate.source).toBe('Tacitus, Annals 1.81');
    expect(late.def).toMatch(/honour rather than a post/);
    expect(new Set([republic.def, principate.def, late.def]).size).toBe(3);
    expect(def('consul', -28)!.def).toBe(republic.def);
    expect(def('consul', -27)!.def).toBe(principate.def);
    expect(def('consul', 283)!.def).toBe(principate.def);
    expect(def('consul', 284)!.def).toBe(late.def);
    expect(def('tribune', -133)!.title).toBe('Tribune of the plebs');
    expect(def('tribune', 350)!.title).toBe('Tribune');
  });

  it('leaves out words that do not belong to the year', () => {
    expect(def('follis', 300)).toBeUndefined();
    expect(def('follis', 330)).toBeDefined();
    expect(def('solidus', 300)).toBeUndefined();
    expect(def('solidus', 310)).toBeDefined();
    expect(def('praetorians', -50)).toBeUndefined();
    expect(def('praetorians', 100)).toBeDefined();
    expect(def('praetorians', 313)).toBeUndefined();
    expect(def('bishop', 30)).toBeUndefined();
    expect(def('scu', -200)).toBeUndefined();
    expect(def('scu', -63)).toBeDefined();
    expect(def('maniple', -50)).toBeUndefined();
  });

  it('is in alphabetical order and searchable', () => {
    const all = lexiconFor(-63);
    const titles = all.map((x) => x.title);
    expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })));
    expect(searchLexicon(all, 'fasces').map((x) => x.key)).toContain('fasces');
    expect(searchLexicon(all, 'TAX farmers').map((x) => x.key)).toContain('publicani');
    expect(searchLexicon(all, '', 'calendar').every((x) => x.cat === 'calendar')).toBe(true);
    expect(searchLexicon(all, 'zzzz')).toEqual([]);
  });

  it('builds tips as "Title — definition (source)"', () => {
    const it0 = def('lictor', -100)!;
    expect(lexTip(it0)).toBe(`Lictor — ${it0.def} (Livy 1.8)`);
    expect(lexTipFor('lictor', -100)).toBe(lexTip(it0));
    expect(lexTipFor('follis', -100)).toBe('');
  });
});

describe('markTerms', () => {
  it('marks only the first use of each entry, across spellings', () => {
    const text = 'The consul spoke; the consul left, and both consuls agreed with the consulship of his father.';
    const segs = markTerms(text, -100);
    expect(joined(segs)).toBe(text);
    const m = marked(segs);
    expect(m.map((s) => s.key)).toEqual(['consul']);
    expect(text.indexOf(m[0].text)).toBe(4);
  });

  it('shares the first-use rule across calls through `seen`', () => {
    const seen = new Set<string>();
    expect(keys('The Senate met.', -100)).toEqual(['senate']);
    expect(marked(markTerms('The Senate met.', -100, seen)).map((s) => s.key)).toEqual(['senate']);
    expect(marked(markTerms('Then the Senate rose and the lictors cleared the way.', -100, seen)).map((s) => s.key)).toEqual(['lictor']);
    expect([...seen].sort()).toEqual(['lictor', 'senate']);
  });

  it('matches whole words only, never inside a longer word', () => {
    expect(keys('He was consulting the tribunal about Censorinus.', -100)).toEqual([]);
    expect(keys('The proconsul arrived.', -100)).toEqual(['proconsul']);
    expect(keys('The consulted augurs.', -100)).toEqual(['augur']);
    // 'consular' is listed as a spelling of consul, so it is marked as that entry
    expect(marked(markTerms('a consular army', -100))).toEqual([expect.objectContaining({ text: 'consular', key: 'consul' })]);
  });

  it('is case-insensitive but keeps the original casing', () => {
    const m = marked(markTerms('THE SENATE AND the Lictors', -100));
    expect(m.map((s) => s.text)).toEqual(['SENATE', 'Lictors']);
  });

  it('lets the longest spelling win', () => {
    expect(marked(markTerms('He was elected pontifex maximus by the tribes.', -150))[0]).toMatchObject({ text: 'pontifex maximus', key: 'pontifex-maximus' });
    expect(marked(markTerms('A tribune of the plebs vetoed it.', -133))[0]).toMatchObject({ text: 'tribune of the plebs', key: 'tribune' });
    expect(marked(markTerms('The military tribunes drew lots.', -150))[0]).toMatchObject({ text: 'military tribunes', key: 'military-tribune' });
    expect(marked(markTerms('The tribune  of the plebs', -133))[0].text).toBe('tribune  of the plebs');
    // the final decree only exists from 121 BC: before that the same words are an ordinary decree
    expect(marked(markTerms('They passed the senatus consultum ultimum.', -63))[0].key).toBe('scu');
    expect(marked(markTerms('They passed the senatus consultum ultimum.', -200))[0]).toMatchObject({ text: 'senatus consultum', key: 'senatus-consultum' });
  });

  it('returns one segment when there is nothing to mark', () => {
    expect(markTerms('A quiet morning with nothing to explain.', -100)).toEqual([{ text: 'A quiet morning with nothing to explain.' }]);
    expect(markTerms('', -100)).toEqual([{ text: '' }]);
  });

  it('skips titles in personal names but not words after a name', () => {
    expect(keys('The censors name Q. Fabius Maximus Princeps Senatus, first to speak in the Senate.', -200)).toEqual(['censor', 'senate']);
    expect(keys('He was made princeps senatus.', -200)).toEqual(['princeps-senatus']);
    expect(keys('They met Cato Censor at the gate.', -180)).toEqual([]);
    expect(keys('Censors met.', -180)).toEqual(['censor']);
    expect(keys('The tribune Marcus Octavius vetoed the bill.', -133)).toEqual(['tribune', 'veto']);
    expect(keys('The Morning Salutatio: Grant it.', -100)).toEqual(['salutatio']);
    expect(keys("Caesar's Legions crossed.", -49)).toEqual(['legion']);
    expect(keys('The Roman Senate voted.', -100)).toEqual(['senate']);
  });

  it('does not take barbarian tribes for voting tribes', () => {
    expect(keys('WAR: Sardinian hill tribes rise in Sardinia.', -200)).toEqual([]);
    expect(keys('Victory over Alpine tribes!', -200)).toEqual([]);
    expect(keys('The rural tribes vote first.', -200)).toEqual(['tribe']);
  });

  it('leaves words used in another sense in the game unmarked', () => {
    expect(keys('Quintus puts on the plain white toga of a man.', -150)).toEqual(['toga-virilis']);
    expect(keys('The Italian allies have waited a century for the citizenship.', -100)).not.toContain('century');
    expect(keys('The tally of the centuries is read out.', -100)).toEqual(['century']);
    expect(keys('Three hundred men are waiting to see what kind of senator you are.', -100)).toEqual(['senator']);
    expect(keys('She pleads before the Hundred Men in the Forum.', 100)).toEqual(['centumviri', 'forum']);
    expect(keys('The Isis sails for Britain; the priests of Isis bless her.', 100)).toEqual(['isis']);
    expect(keys('Choose a Patron: You take Saint Paul as the patron of your house.', 330)).toEqual([]);
    expect(keys('The slaves have already started calling her Aquila.', 100)).toEqual([]);
    expect(keys('You wait in the shade of the Villa Publica while the tablets are counted.', -100)).toEqual(['villa-publica']);
    expect(keys('You move into the Domus Publica on the Sacred Way.', -100)).toEqual(['domus-publica']);
  });

  it('handles curly apostrophes, line breaks and punctuation', () => {
    const text = '“The pontiff’s ruling,” said the augur.\n\nThe lictors’ rods were bound in red.';
    const segs = markTerms(text, -100);
    expect(joined(segs)).toBe(text);
    expect(marked(segs).map((s) => s.text)).toEqual(['pontiff', 'augur', 'lictors']);
    for (const s of marked(segs)) expect(s.tip).toMatch(/ — .+\(.+\)$/);
  });

  it('marks a 3,000-character text in under 2 ms', () => {
    const para = 'At dawn the clients crowd the atrium for the salutatio; the nomenclator whispers names. In the Forum a praetor hears an extortion case before the jurors while tax-farmers argue over the census, and a tribune threatens his veto. ';
    let text = '';
    while (text.length < 3000) text += para;
    text = text.slice(0, 3000);
    markTerms(text, -70);
    const n = 200;
    const t0 = performance.now();
    for (let i = 0; i < n; i++) markTerms(text, -70);
    const per = (performance.now() - t0) / n;
    expect(per).toBeLessThan(2);
  });
});

describe('markTerms on real scenes', () => {
  for (const scenario of ['hannibal', 'constantine'] as const) {
    it(`marks terms in most event texts (${scenario})`, () => {
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 11, scenario });
      const texts: string[] = [];
      for (const ev of Object.values(EVENTS)) {
        if (texts.length >= 50) break;
        let text: string;
        try {
          text = ev.text(s, ev.ctx?.(s) ?? {});
        } catch {
          continue; // an event whose premise this state lacks
        }
        if (typeof text === 'string' && text.length > 40) texts.push(text);
      }
      expect(texts.length).toBe(50);
      let hit = 0;
      for (const t of texts) {
        let segs: LexSegment[] = [];
        expect(() => (segs = markTerms(t, s.year))).not.toThrow();
        expect(joined(segs)).toBe(t);
        const ks = marked(segs).map((x) => x.key);
        expect(new Set(ks).size).toBe(ks.length);
        if (ks.length) hit++;
      }
      expect(hit / texts.length).toBeGreaterThan(0.6);
    });
  }
});

describe('lexNodes', () => {
  type El = { type: unknown; props: Record<string, unknown> };
  const isEl = (x: unknown): x is El => typeof x === 'object' && x !== null && 'props' in x;
  const flat = (x: unknown): string => (Array.isArray(x) ? x.map(flat).join('') : isEl(x) ? flat(x.props.children) : x == null ? '' : String(x));

  it('wraps terms in focusable spans with the tip and keeps the text', () => {
    const text = 'The aediles paid for the games.';
    const nodes = lexNodes(text, -100);
    expect(flat(nodes)).toBe(text);
    const span = nodes.find(isEl)!;
    expect(span.type).toBe('span');
    expect(span.props.class).toBe('lex');
    expect(span.props.tabIndex).toBe(0);
    expect(span.props['data-lex']).toBe('aedile');
    expect(String(span.props['data-tip'])).toMatch(/^Aedile — /);
  });

  it('colours signed numbers inside and outside terms when asked', () => {
    const text = 'Vow a Temple: +2 Pietas, −300 denarii.';
    const nodes = lexNodes(text, -100, { marked: true });
    expect(flat(nodes)).toBe(text);
    const all: El[] = [];
    const walk = (x: unknown) => {
      if (Array.isArray(x)) x.forEach(walk);
      else if (isEl(x)) {
        all.push(x);
        walk(x.props.children);
      }
    };
    walk(nodes);
    expect(all.filter((e) => e.type === 'b').map((e) => e.props.class)).toEqual(['mk-up', 'mk-down']);
    expect(all.filter((e) => e.type === 'span').map((e) => e.props['data-lex'])).toEqual(['vow', 'pietas', 'denarius']);
  });
});
