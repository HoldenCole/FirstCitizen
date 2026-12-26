// R824: a newcomer's contents list. Four pages, one more each month, sooner if something calls for one; all of them for everybody else.
import { describe, expect, it } from 'vitest';
import '../src/ui/conquest';
import '../src/engine/game';
import { TAB_ORDER, tabKey } from '../src/ui/keys';
import { BY_MONTH, calledFor, FIRST, headsGroup, isNew, pagesShown, stepPage, WHAT_FOR } from '../src/ui/pages';
import { DEFAULT_PREFS, asChosen } from '../src/ui/store';
import { yearBehind } from '../src/ui/accounts';
import { createNewGame } from '../src/engine/newgame';
import { yearLabel } from '../src/engine/util';
import { STEPS } from '../src/ui/tutorial';

const at = (m: number) => ({ stats: { monthsPlayed: m } }) as never, few = { pages: 'few' as const, opened: [], called: [] };

describe('the contents list', () => {
  it('is whole for whoever has played before, and for settings kept from before', () => {
    expect(pagesShown(at(0), DEFAULT_PREFS)).toEqual(TAB_ORDER); expect(pagesShown(at(0), asChosen({ theme: 'dark' }))).toEqual(TAB_ORDER);
  });
  it('begins with four pages and gains one each month, until every page is there', () => {
    expect([...FIRST, ...BY_MONTH].sort()).toEqual([...TAB_ORDER].sort());
    for (let m = 0; m <= BY_MONTH.length; m++) expect(pagesShown(at(m), few)).toHaveLength(FIRST.length + m);
    expect(pagesShown(at(2), few)).toEqual(['overview', 'actions', 'career', 'family', 'chronicle', 'help']); // in the order they always have
    expect(pagesShown(at(400), few)).toEqual(TAB_ORDER);
  });
  it('keeps what was opened by its key or a link, and what something called for', () => {
    expect(pagesShown(at(0), { ...few, opened: ['world'] })).toContain('world');
    expect(calledFor(at(0), few, ['overview', 'senate'])).toEqual(['senate']); expect(calledFor(at(0), { ...few, called: ['senate'] }, ['senate'])).toEqual([]);
    expect(pagesShown(at(0), { ...few, called: ['senate'] })).toContain('senate');
    expect(isNew(few, 'career')).toBe(true); expect(isNew({ ...few, opened: ['career'] }, 'career')).toBe(false); expect(isNew(few, 'actions')).toBe(false); expect(isNew(DEFAULT_PREFS, 'career')).toBe(false);
  });
  it('steps only through what is in it, and rules off its groups', () => {
    const l = pagesShown(at(0), few); expect(stepPage(l, 'actions', 1)).toBe('family'); expect(stepPage(l, 'overview', -1)).toBe('help'); expect(stepPage(l, 'help', 1)).toBe('overview');
    expect(l.filter((t) => headsGroup(l, t))).toEqual(['family', 'help']); expect(TAB_ORDER.filter((t) => headsGroup(TAB_ORDER, t))).toEqual(['family', 'senate', 'chronicle']);
    expect(new Set(TAB_ORDER.map(tabKey)).size).toBe(TAB_ORDER.length);
  });
  it('says in a line what each later page is for, and the tour passes over those that are not open', () => {
    for (const t of BY_MONTH) { expect(WHAT_FOR[t], t).toBeTruthy(); expect(WHAT_FOR[t]!.split(' ').length, t).toBeLessThanOrEqual(16); }
    expect(STEPS.filter((x) => x.page).map((x) => x.page)).toEqual(['decisions', 'career']);
  });
});

describe('the page of the new year', () => {
  it('has the man himself in it, from the annals of his house when the day-book says little', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Rufius', background: 'nobilis', seed: 9, scenario: 'gracchi' }), y = s.year; s.year = y + 1; s.log = [{ year: y, month: 5, kind: 'war', text: 'The Numantine War rages in Spain' }];
    s.player.houseHistory = [`${yearLabel(y - 1)}: M. Rufius was born.`, `${yearLabel(y)}: M. Rufius carried the Lex Agraria, against Ti. Licinius.`];
    const l = yearBehind(s, []); expect(l[0]).toMatch(/^M\. Rufius carried/); expect(l.join(' ')).not.toMatch(/was born/); expect(l).toHaveLength(2);
    expect(yearBehind(s, ['M. Rufius carried the Lex Agraria, against Ti. Licinius.'])[0]).toMatch(/Numantine/); // not twice on one page
  });
});
