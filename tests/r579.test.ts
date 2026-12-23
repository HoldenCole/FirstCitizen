// R579: a scene out of the histories names the writer it comes from (data/sources.ts), in one line of the event window.
import { afterEach, describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { SOURCES, sourceOf } from '../src/data/sources';
import { EventWindow, SourceLine } from '../src/ui/eventWindow';
import { StageWindow } from '../src/ui/stage';
import { DEFAULT_PREFS, store } from '../src/ui/store';

const ids = Object.keys(EVENTS), rows = Object.entries(SOURCES);
/** The words of a rendered line, or undefined where nothing is drawn. */
const line = (id: string): string | undefined => {
  const v = SourceLine({ id }) as { type: string; props: { class: string; children: unknown } } | null;
  if (!v) return undefined;
  expect(v.type).toBe('p'); expect(v.props.class).toBe('ev-source');
  return [v.props.children].flat(5).join('');
};

describe('R579: the sources of the scenes', () => {
  afterEach(() => { store.prefs = { ...DEFAULT_PREFS }; });

  it('every key is a real scene, or the start of a family with at least two', () => {
    const lost = rows.map(([k]) => k).filter((k) => (k.endsWith('*') ? ids.filter((id) => id.startsWith(k.slice(0, -1))).length < 2 : !(k in EVENTS)));
    expect(lost).toEqual([]);
  });

  it('covers more than 250 scenes', () => {
    expect(ids.filter((id) => sourceOf(id)).length).toBeGreaterThan(250);
  });

  it('a citation names a writer or a stone, and a place in it', () => {
    // a whole work, cited without a chapter
    const whole = new Set(['Cicero, On his House', 'Cicero, On the Command of Pompey', 'Galen, On his Own Books', 'Deeds of Shapur']);
    for (const [k, { src }] of rows) for (const part of src.split('; ')) {
      expect(part, k).toMatch(/^[A-Z]/);
      expect(/\d/.test(part) || whole.has(part), `${k}: ${part}`).toBe(true);
      expect(part, k).not.toMatch(/\s$|^\s|[.,–]$|  |--|—|\d-\d/);
    }
  });

  it('a note is short and plain', () => {
    for (const [k, { note }] of rows) if (note !== undefined) {
      expect(note, k).toMatch(/^[A-Z].*\.$/);
      expect(note.length, k).toBeLessThan(130);
      expect(note, k).not.toMatch(/—|!/);
    }
  });

  it('a scene has its own source before its family\'s, and one without a source has none', () => {
    expect(sourceOf('clades_carrhae_2')).toBe(SOURCES['clades_carrhae_*']);
    expect(sourceOf('hg_pist_after')).toBe(SOURCES.hg_pist_after);
    expect(sourceOf('clades_war_end')).toBeUndefined();
    expect(sourceOf('toString')).toBeUndefined();
  });

  it('the line stands in the window, and can be turned off', () => {
    store.prefs = { ...DEFAULT_PREFS };
    expect(DEFAULT_PREFS.sources).toBe(true);
    expect(line('cann_oath')).toBe('Livy 22.53.');
    expect(line('clades_cannae_1')).toBe('Livy 22.45–51; Polybius 3.115–116. The battle is in Livy; your place in the line is invented.');
    expect(line('clades_war_end')).toBeUndefined();
    // both views of the window hold it: the question, and what came of the answer
    expect(EventWindow.toString().match(/SourceLine/g)?.length).toBe(2);
    // and so does the stage, where the battles are fought (ui/stage.tsx)
    expect(StageWindow.toString()).toMatch(/SourceLine/);
    store.prefs = { ...DEFAULT_PREFS, sources: false };
    expect(line('cann_oath')).toBeUndefined();
  });
});
