import { describe, expect, it } from 'vitest';
import { ambitionWords, AMBITION_BY_ID, ambitionProgress, chooseAmbition } from '../src/engine/ambitions';
import { ACTIONS, actionShown } from '../src/engine/actions';
import { EVENTS } from '../src/engine/events';
import { createNewGame } from '../src/engine/game';
import { hingeDaysMonthly } from '../src/engine/hingeDays';
import { forumStatueMonthly } from '../src/engine/aetasSera';
import { CASES } from '../src/engine/provinces';
import { courtGift } from '../src/engine/court';
import { LATE_CASES } from '../src/data/casesLate';
import { dated } from '../src/data/datedThings';
import { LAWS, lawOfAge, repealable } from '../src/data/laws';
import { VENTURES } from '../src/data/trades';
import { VOWS } from '../src/data/proposita';
import { wish } from '../src/engine/propositumState';
import { player } from '../src/engine/util';
import type { Background, GameState } from '../src/engine/types';

const game = (scenario: string, background: Background = 'plebs', seed = 5): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', cognomen: 'Rufus', background, seed, scenario });
  player(s).birthYear = s.year - 30; s.pending = []; s.player.money = 60_000;
  return s;
};
/** The year moved on, and a man put on the throne of it. */
const at = (year: number, month: number, bg: Background = 'plebs'): GameState => {
  const s = game('constantine', bg); s.year = year; s.month = month; player(s).birthYear = year - 35;
  const c = Object.values(s.people).find((p) => p.hist === 'constantine' || p.hist === 'constantine_y')!;
  c.alive = true; delete c.deathYear; s.princepsId = c.id; s.religion!.cults = s.religion!.cults.filter((x) => x !== 'christ');
  return s;
};
const weightOf = (id: string, year: number): number => { const s = game('constantine'); s.year = year; s.player.command = { province: 'africa', role: 'propraetor', legions: 0 } as unknown as GameState['player']['command']; return CASES.find((c) => c.id === id)!.weight(s); };

describe('item 4: everything has its last year', () => {
  it('no bill of the Republic is carried or repealed under Diocletian, and no extortion law is repealed after Caracalla', () => {
    for (const l of Object.values(LAWS)) expect(lawOfAge(l, 300, 'principate'), l.id).toBe(false);
    for (const id of ['lex_repetundae', 'lex_frumentaria']) { expect(repealable(id, 250, true), id).toBe(false); expect(repealable(id, -100, false), id).toBe(true); }
    const s = game('constantine', 'nobilis'); player(s).senator = true;
    for (const id of ['propose_law', 'carry_bill']) { const a = ACTIONS.find((x) => x.id === id); if (a) expect(actionShown(s, a), id).toBe(false); }
  });
  it('the old cases of the bench stop, and the late ones begin', () => {
    for (const id of ['citizenship', 'citizen_killed', 'banker']) { expect(weightOf(id, 211), id).toBeGreaterThan(0); expect(weightOf(id, 212), id).toBe(0); }
    expect(weightOf('publicani', 284)).toBe(0);
    for (const id of Object.keys(LATE_CASES)) expect(weightOf(id, 200), id).toBe(0);
    expect(weightOf('curiales', 212)).toBeGreaterThan(0);
    for (const id of ['fugitive', 'palatine', 'colonus', 'nummi']) expect(weightOf(id, 325), id).toBeGreaterThan(0);
    expect(weightOf('prices', 303)).toBeGreaterThan(0); expect(weightOf('prices', 306)).toBe(0);
    for (const [y, on] of [[320, false], [321, true], [323, false], [326, true], [331, true], [334, false]] as const) expect(weightOf('lustral', y) > 0, String(y)).toBe(on);
  });
  it('every late case can be told with every answer, and an event shows only its own year\'s telling', () => {
    for (const [id, vs] of Object.entries(LATE_CASES)) for (const [v, t] of vs.entries()) for (let i = 0; i < 3; i++) for (const seed of [1, 9, 23]) {
      const s = game('constantine', 'nobilis', seed); s.year = t.from; player(s).senator = true;
      s.player.command = { province: 'africa', role: 'propraetor', legions: 0, monthsLeft: 12, docket: 3 } as unknown as GameState['player']['command'];
      const c = { city: 'Carthage', v };
      const ev = EVENTS[`case_${id}`];
      expect((ev.text as (s: GameState, c: object) => string)(s, c)).toContain('Carthage');
      const out = ev.options[i].effect(s, c);
      expect(out, `${id} ${v} ${i}`).toMatch(/[+−]\d/);
      expect(out).not.toMatch(/undefined|NaN/);
    }
  });
  it('an auxiliary of AD 250 and after is a citizen already', () => {
    expect(game('trajan', 'provincial').flags.peregrinus).toBe(1);
    const s = game('constantine', 'provincial');
    expect(s.flags.peregrinus).toBeUndefined(); expect(s.player.soldier?.unit).toBe('auxilia');
  });
  it('the ventures and the words of an age end with it', () => {
    const v = (id: string) => VENTURES[id as keyof typeof VENTURES];
    for (const id of ['wine_gaul', 'amber', 'oil_spain', 'army_supply']) expect(v(id).until, id).toBeLessThan(284);
    expect(dated('The tax-farmers of Asia', 300)).toBe('The tax-collectors of Asia');
    expect(dated('The tax-farmers of Asia', -100)).toBe('The tax-farmers of Asia');
    expect(dated('+5 in elections while he reigns', 312)).not.toMatch(/election/);
  });
});

describe('item 5: the news of 324 to 337 reaches a pagan with no rank', () => {
  const comes = (y: number, m: number, id: string, set: (s: GameState) => void = () => {}): GameState => { const s = at(y, m); set(s); hingeDaysMonthly(s); expect(s.pending.map((p) => p.eventId), id).toContain(id); return s; };
  it('Licinius and Nicaea, Crispus and Fausta, the new city, the emperor\'s end', () => {
    const t = (id: string, s: GameState) => { const x = EVENTS[id].text; return typeof x === 'string' ? x : x(s, {}); };
    let s = comes(325, 7, 'hg_as_sailor'); expect(t('hg_as_sailor', s)).toMatch(/Licinius.*Nicaea/s);
    s = at(326, 4); hingeDaysMonthly(s); expect(s.log.some((l) => /Crispus/.test(l.text))).toBe(true);
    s = comes(326, 8, 'hg_as_chisel'); expect(t('hg_as_chisel', s)).toMatch(/Crispus.*Fausta/s);
    s = comes(330, 5, 'hg_as_leaving'); expect(t('hg_as_leaving', s)).toMatch(/eleventh of May/);
    s = comes(337, 5, 'hg_as_baths', (x) => { x.people[x.princepsId!].alive = false; x.people[x.princepsId!].deathYear = 337; });
    expect(t('hg_as_baths', s)).toMatch(/baptised/);
  });
  it('a man who is away has it as news, once', () => {
    for (const [y, m, re] of [[325, 7, /Nicaea/], [326, 8, /Fausta/], [330, 5, /eleventh of May/]] as const) {
      const s = at(y, m); s.player.inRome = false; player(s).exiled = true;
      hingeDaysMonthly(s); hingeDaysMonthly(s);
      expect(s.log.filter((l) => re.test(l.text)).length, String(y)).toBe(1);
      expect(s.pending.length).toBe(0);
    }
  });
  it('the shallow letters are remembered eleven years after', () => {
    const s = at(326, 8); let i = 0;
    do { s.flags = { ...s.flags, hgx_asName: 0 }; EVENTS.hg_as_chisel.options[1].effect(s, {}); } while (!s.flags.hgx_asName && ++i < 40);
    expect(s.flags.hgx_asName).toBe(2);
    expect((EVENTS.hg_as_baths.text as (s: GameState, c: object) => string)(s, {})).toContain('Restitutus');
  });
  it('the woman with the herbs comes back only to the man who helped her', () => {
    const s = at(331, 9); hingeDaysMonthly(s); expect(s.pending.length).toBe(0);
    const h = at(331, 9); h.flags.hgx_asGold = 1; hingeDaysMonthly(h); expect(h.pending[0]?.eventId).toBe('hg_as_gold_again');
  });
});

describe('item 6: rewards possible in their age', () => {
  it('the general\'s wish is a triumph, the ornaments, or a statue', () => {
    const w = (sc: string, y?: number) => { const s = game(sc, 'nobilis'); if (y) s.year = y; return ambitionWords(s, AMBITION_BY_ID.triumph); };
    expect(w('gracchi').name).toBe('A Triumph');
    expect(w('trajan').name).toBe('The Triumphal Ornaments');
    expect(w('constantine').name).toBe('A Statue in Trajan\'s Forum');
    expect(VOWS.own.means(wish(game('constantine', 'nobilis')))).toMatch(/Trajan/);
    expect(VOWS.own.means(wish(game('gracchi', 'nobilis')))).toMatch(/a triumph/);
    expect(AMBITION_BY_ID.triumph.closed!(at(320, 1))).toMatch(/Senate/);
  });
  it('the ornaments fulfil the wish, and so does the statue of a prefect of the City', () => {
    const t = game('trajan', 'nobilis'); chooseAmbition(t, 'triumph');
    EVENTS.triumph_ornaments.options[0].effect(t, {});
    expect(ambitionProgress(t, t.player.ambition!)).toBe(1);
    const s = at(320, 3, 'nobilis'); const pc = player(s); pc.senator = true; pc.dignitas = 300; s.people[s.princepsId!].opinion = 70;
    chooseAmbition(s, 'triumph'); expect(s.player.ambition?.id).toBe('triumph');
    forumStatueMonthly(s); expect(s.pending.length).toBe(0); // no office yet
    s.player.postsHeld = ['praef_urbi']; forumStatueMonthly(s);
    expect(s.pending[0]?.eventId).toBe('forum_statue');
    EVENTS.forum_statue.options[0].effect(s, {});
    expect(ambitionProgress(s, s.player.ambition!)).toBe(1);
    s.pending = []; forumStatueMonthly(s); expect(s.pending.length).toBe(0);
  });
  it('a friend of Caesar is offered nothing that the Career page would refuse him', () => {
    const s = at(320, 3); player(s).birthYear = 295; s.people[s.princepsId!].opinion = 90;
    expect(courtGift.best(s)).not.toBe('praef_urbi');
    const hint = EVENTS.court_post.options[0].hint!(s, {});
    expect(hint).not.toMatch(/Prefect of the City/);
    expect(dated(hint, s.year)).not.toMatch(/election/);
  });
});
