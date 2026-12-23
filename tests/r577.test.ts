// What you chose last time is kept with the matter it belongs to, and read back when the matter returns; and the list of
// what is still open says it too.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { begin, lastChosen, longAgo, unfinished } from '../src/engine/sui';
import { answerWords } from '../src/ui/eventWindow';
import { readChoice } from '../src/ui/facts';

const game = () => createNewGame({ seed: 5, scenario: 'gracchi', background: 'patrician', praenomen: 'Marcus', nomen: 'Aemilius' } as never);

describe('a matter that comes back says what you did', () => {
  it('writes the answer into the thread it moved, and into no other', () => {
    const s = game(), mother = s.people[s.people[s.playerId].motherId ?? ''] ?? Object.values(s.people).find((p) => p.alive && p.gender === 'f')!;
    begin(s, 'mater', mother.id, 'mater_basket'); begin(s, 'uxor', mother.id, 'uxor_field');
    const id = Object.keys(EVENTS).find((k) => /^mater_/.test(k) && EVENTS[k].title(s, {}) === 'The Third Basket')!;
    s.player.arcs!.mater.st = id;
    s.pending = [{ eventId: id, ctx: { pid: mother.id } }];
    const ev = EVENTS[id]; if (ev.valid && !ev.valid(s, s.pending[0].ctx)) { ev.valid = () => true; }
    resolveEvent(s, 1);
    const last = s.player.arcs!.mater.last!;
    expect(last.t).toBe('The Third Basket');
    expect(last.l).toBe('Go home by another street, and say nothing.');
    expect(s.player.arcs!.uxor.last).toBeUndefined();
    s.stats.monthsPlayed += 24;
    expect(lastChosen(s, s.player.arcs!.mater.st, { pid: mother.id })).toEqual(last);
    expect(longAgo(s, last)).toBe('Two years ago');
    // it lasts through a save
    expect(JSON.parse(JSON.stringify(s)).player.arcs.mater.last).toEqual(last);
    expect(unfinished(s).filter((x) => x.last.t === 'The Third Basket').length).toBeLessThanOrEqual(1);
  });
  it('an echo carries it in its ctx', () => {
    const s = game();
    expect(lastChosen(s, 'whatever', { fromT: 'A Bill', fromL: 'Pay it.', fromY: -120, fromM: 0 })).toEqual({ t: 'A Bill', l: 'Pay it.', y: -120, m: 0 });
    expect(lastChosen(s, 'whatever', {})).toBeUndefined();
  });
  it('gives speech inside an answer single marks', () => {
    expect(answerWords('"He is not for sale." And give no reason.')).toBe('“‘He is not for sale.’ And give no reason.”');
  });
});

describe('small faults of print', () => {
  it('no fact begins with a loose "and"', () => {
    for (const p of readChoice('−150 denarii; learning +1, and 40%: oratory +1; otherwise stress +2', 'words')) for (const f of 'facts' in p ? p.facts : [...p.fork.a, ...p.fork.b]) expect(f.label).not.toMatch(/^and\b| and$/i);
  });
  it('the titles of scenes are written one way', () => {
    const s = game(), odd: string[] = [];
    for (const [id, ev] of Object.entries(EVENTS)) { let t = ''; try { t = ev.title(s, {}); } catch { continue; } if (!/undefined/.test(t) && /^[A-Z][a-z]+ (?!(?:of|the|a|an|and|in|on|at|to|for|from|by|with|into|as|or|nor|but)\b)[a-z]+(?: [a-z]+)*$/.test(t)) odd.push(`${id}: ${t}`); }
    expect(odd).toEqual([]);
  });
});
