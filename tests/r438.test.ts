// R438: a cast you can act on (engine/amiciExteri.ts; engine/exteri.ts; ui/world.tsx): every person the house knows
// abroad can be written to, sent a gift, asked for news, sent a young man or asked to pay what he owes, each at a stated
// cost and odds, and each answers months later and keeps his own regard for your house.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import '../src/engine/amiciExteri';
import { createNewGame } from '../src/engine/newgame';
import { endMonth } from '../src/engine/game';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { ACTIONS, performAction } from '../src/engine/actions';
import {
  AMICUS, LOAN, PRESS_GAP, WAR_WAIT, amiciExteriMonthly, amicusChoices, answerMonths, barOf, beyondReach, caughtOdds, costOf, courierCost,
  debtOf, kingGold, newsOf, oddsOf, offered, pressed, sonToSend, standingLine,
} from '../src/engine/amiciExteri';
import { describeExterus, exterKey, knowExterus, noteExterus, regardFromRecord, regardOf } from '../src/engine/exteri';
import { atWarWithRome, foreignOf, powersNow, rulerNow } from '../src/engine/foreignState';
import { POWER_DEFS } from '../src/data/powers';
import { TOKEN } from '../src/engine/vicinus';
import { rand } from '../src/engine/rng';
import { player } from '../src/engine/util';
import type { Exterus, GameState, Person } from '../src/engine/types';

type Ctx = Record<string, string | number>;
function fresh(year = -70, seed = 3): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'catiline' } as never);
  s.year = year; s.month = 0; s.pending = [];
  s.world.wars = [];
  s.exteri = {};
  for (const f of Object.values(s.foreign ?? {})) { delete f.friend; f.you = 0; }
  const pc = player(s);
  pc.birthYear = year - 35; pc.exiled = false; pc.dignitas = 40;
  for (const p of Object.values(s.people)) if (p.fatherId === s.playerId) p.fatherId = 'nobody'; // no son of an age to go unless a test makes one
  s.nextId++;
  s.player.inRome = true;
  s.player.command = undefined;
  s.player.money = 100_000;
  s.player.influence = 0;
  s.player.actionsLeft = 20;
  return s;
}
/** Run the answers month by month for n months; the scenes queued (cleared each month, as if answered). */
function months(s: GameState, n: number): { id: string; ctx: Ctx }[] {
  const out: { id: string; ctx: Ctx }[] = [];
  for (let i = 0; i < n; i++) {
    s.stats.monthsPlayed++;
    s.month++;
    if (s.month > 11) { s.month = 0; s.year = s.year === -1 ? 1 : s.year + 1; }
    amiciExteriMonthly(s);
    for (const p of s.pending) out.push({ id: p.eventId, ctx: p.ctx });
    s.pending = [];
  }
  return out;
}
const war = (s: GameState, power: string): void => {
  s.world.wars = [{ id: 'wx', name: POWER_DEFS[power].warName!, province: 'asia', enemyStrength: 50, startedYear: s.year, progress: 0, severity: 1 } as never];
};
const opt = (s: GameState, id: string, key: string) => ACTIONS.find((a) => a.id === id)!.arg!.options(s).find((o) => o.value === key);
const lastLog = (s: GameState): string => s.log[s.log.length - 1].text;
/** Send a letter of this kind and fix how it goes (the roll itself is tested apart). */
function sendAs(s: GameState, id: string, x: Exterus, ok: 0 | 1): string {
  const t = performAction(s, id, exterKey(x.power, x.name));
  expect(x.wait, t).toBeDefined();
  x.wait!.ok = ok;
  return t;
}
/** Each option's hint, read before the choice, against what it does (money, Dignitas, Influence, his regard, his
 *  court's regard for you, his people's attitude to Rome). */
function hintsMatch(s: GameState, id: string, c: Ctx): number {
  let n = 0;
  const num = (m: RegExpMatchArray | null): number => (m ? Number(m[1].replace('−', '-').replace(/,/g, '')) : 0);
  EVENTS[id].options.forEach((o, i) => {
    if (o.hidden?.(s, c)) { expect(o.blocked?.(s, c), `${id} ${i}`).toBeTruthy(); return; }
    const t = JSON.parse(JSON.stringify(s)) as GameState;
    const x = t.exteri![String(c.key)];
    const f = foreignOf(t, x.power);
    const hint = o.hint!(t, c);
    const b = { money: t.player.money, dig: player(t).dignitas, inf: t.player.influence, reg: regardOf(t, x), you: f.you ?? 0, att: f.attitude };
    const out = o.effect(t, c);
    const y = t.exteri![String(c.key)];
    const where = `${id} option ${i}: ${hint} => ${out}`;
    expect(t.player.money - b.money, where).toBe(num(hint.match(/([+−][\d,]+) denarii/)));
    expect(player(t).dignitas - b.dig, where).toBe(num(hint.match(/Dignitas ([+−]\d+)/)));
    expect(t.player.influence - b.inf, where).toBe(num(hint.match(/Influence ([+−]\d+)/)));
    expect(regardOf(t, y) - b.reg, where).toBe(num(hint.match(/\bregard ([+−]\d+) \(/)));
    expect((foreignOf(t, x.power).you ?? 0) - b.you, where).toBe(num(hint.match(/(?:court|people)'s regard for you ([+−]\d+)/)));
    expect(foreignOf(t, x.power).attitude - b.att, where).toBe(num(hint.match(/to Rome ([+−]\d+)/)));
    expect(out, where).not.toMatch(/undefined|NaN|null/);
    n++;
  });
  return n;
}

describe('Round 438: a cast you can act on', () => {
  it('a man known with knowExterus can be written to at the stated cost; his answer comes in its months and moves his regard as stated', () => {
    const s = fresh();
    const x = knowExterus(s, 'numidia', 'Gauda', 'friend', { note: 'swore guest-friendship with you at his court' });
    const key = exterKey('numidia', 'Gauda');
    const o = opt(s, 'ext_letter', key)!;
    expect(o.disabled).toBeUndefined();
    const cost = costOf(s, x, 'letter');
    expect(cost).toBe(courierCost('numidia'));
    expect(o.label).toContain(`${cost.toLocaleString('en-US')} denarii`);
    expect(o.detail).toContain(`${Math.round(oddsOf(s, x, 'letter') * 100)}%`);
    expect(x.regard).toBeUndefined();
    const r0 = regardOf(s, x);
    expect(r0).toBe(40); // a friend (30) who swore guest-friendship (+10)
    // the odds shown are the odds rolled: the letter's first draw decides it
    const t = JSON.parse(JSON.stringify(s)) as GameState;
    const willGo = rand(t) < oddsOf(s, x, 'letter');
    const m0 = s.player.money;
    const ap = s.player.actionsLeft;
    const text = performAction(s, 'ext_letter', key);
    expect(x.wait?.ok).toBe(willGo ? 1 : 0);
    expect(s.player.money).toBe(m0 - cost);
    expect(s.player.actionsLeft).toBe(ap - 0.5);
    expect(text).toContain(`−${cost} denarii`);
    expect(text).toContain(`${answerMonths('numidia')} months`);
    expect(x.regard).toBe(r0); // fixed from the record at the first letter
    expect(standingLine(s, x)).toMatch(/a letter on the road, his answer due about/);
    // one letter at a time
    for (const id of ['ext_letter', 'ext_gift', 'ext_news']) expect(opt(s, id, key)!.disabled).toMatch(/still on the road/);
    // the answer comes in its month, not before
    x.wait!.ok = 1;
    const you0 = foreignOf(s, 'numidia').you ?? 0;
    months(s, answerMonths('numidia') - 1);
    expect(x.wait).toBeDefined();
    months(s, 1);
    expect(x.wait).toBeUndefined();
    expect(x.regard).toBe(r0 + AMICUS.letterWarm);
    expect(foreignOf(s, 'numidia').you).toBe(you0 + 1); // his court's regard takes a quarter, in whole points
    expect(lastLog(s)).toContain('Gauda');
    expect(lastLog(s)).toContain(`His regard for your house +${AMICUS.letterWarm} (now ${r0 + AMICUS.letterWarm})`);
    expect(x.answered).toBe(s.year * 12 + s.month);
    expect(standingLine(s, x)).toMatch(/^His regard: a friend \(\+45\) · last answered \w+ 70 BC, warmly\.$/);
  });

  it('written to again within a year, he is half as likely to answer warmly, and a brief answer costs regard', () => {
    const s = fresh();
    const x = knowExterus(s, 'numidia', 'Gauda', 'friend', { note: 'swore guest-friendship with you at his court' });
    expect(pressed(s, x)).toBe(false);
    expect(oddsOf(s, x, 'letter')).toBe(0.5); // 30% + 40/200
    sendAs(s, 'ext_letter', x, 1);
    months(s, answerMonths('numidia'));
    expect(pressed(s, x)).toBe(true);
    x.regard = 40;
    expect(oddsOf(s, x, 'letter')).toBe(0.25);
    expect(opt(s, 'ext_letter', exterKey(x.power, x.name))!.detail).toMatch(/half as likely to answer well, and a brief answer costs his regard/);
    sendAs(s, 'ext_letter', x, 0);
    months(s, answerMonths('numidia'));
    expect(x.regard).toBe(40 + AMICUS.letterCold);
    expect(x.answer).toBe('coldly');
    expect(lastLog(s)).toContain(`His regard for your house −${-AMICUS.letterCold}`);
    s.stats.monthsPlayed += PRESS_GAP;
    expect(pressed(s, x)).toBe(false);
  });

  it('a man whose people are at war with Rome cannot answer, except in secret at a stated risk; his answer waits for the peace', () => {
    const s = fresh();
    const x = knowExterus(s, 'pontus', 'Archelaus', 'friend', { note: 'swore guest-friendship with you at his court' });
    const key = exterKey('pontus', 'Archelaus');
    expect(offered(s, x, 'secret')).toBe(false);
    war(s, 'pontus');
    expect(atWarWithRome(s, 'pontus')).toBe(true);
    for (const id of ['ext_letter', 'ext_gift', 'ext_news']) expect(opt(s, id, key)!.disabled).toMatch(/at war with Rome: he cannot answer a Roman's letter now, except in secret/);
    const m0 = s.player.money, ap = s.player.actionsLeft;
    expect(performAction(s, 'ext_letter', key)).toMatch(/at war with Rome/);
    expect([s.player.money, s.player.actionsLeft]).toEqual([m0, ap]);
    // the secret letter: its risk stated, and what a letter taken costs
    const sec = opt(s, 'ext_secret', key)!;
    expect(sec.disabled).toBeUndefined();
    expect(sec.detail).toContain(`Odds the letter is taken on the road: ${Math.round(caughtOdds(s) * 100)}%`);
    expect(sec.detail).toContain(`Dignitas ${'−'}${-AMICUS.secretDig}, Influence −${-AMICUS.secretInf}`);
    expect(ACTIONS.find((a) => a.id === 'ext_secret')!.odds!(s, key)).toBe(Math.round((1 - caughtOdds(s)) * 100) / 100);
    expect(costOf(s, x, 'secret')).toBe(3 * courierCost('pontus'));
    // taken on the road: read in the House
    sendAs(s, 'ext_secret', x, 0);
    const r0 = regardOf(s, x), dig0 = player(s).dignitas;
    s.player.influence = 20;
    months(s, answerMonths('pontus'));
    expect(player(s).dignitas).toBe(dig0 + AMICUS.secretDig);
    expect(s.player.influence).toBe(20 + AMICUS.secretInf);
    expect(regardOf(s, x)).toBe(r0 + AMICUS.secretRegard);
    expect(lastLog(s)).toMatch(/read aloud in the House/);
    // through: a scene, whose hints match what it does
    sendAs(s, 'ext_secret', x, 1);
    const q = months(s, answerMonths('pontus'));
    expect(q.map((e) => e.id)).toEqual(['ext_secret_answer']);
    expect(EVENTS.ext_secret_answer.text(s, q[0].ctx)).toMatch(/Archelaus/);
    expect(hintsMatch(s, 'ext_secret_answer', q[0].ctx)).toBe(2);
    // an open letter sent in peace waits while the war lasts, then is lost
    s.world.wars = [];
    sendAs(s, 'ext_letter', x, 1);
    war(s, 'pontus');
    months(s, answerMonths('pontus') + 2);
    expect(x.wait).toBeDefined();
    expect(standingLine(s, x)).toMatch(/his answer held up by the war/);
    months(s, WAR_WAIT);
    expect(x.wait).toBeUndefined();
    expect(lastLog(s)).toMatch(/went to war with Rome while your letter was on the road, and it is lost in the war/);
  });

  it('the dead, the gone, those under your roof and kings whose reign is over are not offered', () => {
    const s = fresh();
    knowExterus(s, 'gauls', 'Cotuatus', 'go', { at: 'dead', note: 'died of the Roman fever in your house' });
    knowExterus(s, 'gauls', 'Litaviccus', 'boy', { born: s.year - 14, at: 'house', note: 'came to your house at twelve' });
    knowExterus(s, 'gauls', 'Dumnacus', 'friend', { at: 'gone', note: 'stayed in Rome, for his people were no more' });
    knowExterus(s, 'numidia', 'Gauda', 'friend');
    const keys = (id: string) => ACTIONS.find((a) => a.id === id)!.arg!.options(s).map((o) => o.value);
    for (const id of ['ext_letter', 'ext_gift', 'ext_news', 'ext_commend', 'ext_debt', 'ext_secret']) {
      for (const n of ['Cotuatus', 'Litaviccus', 'Dumnacus']) expect(keys(id)).not.toContain(exterKey('gauls', n));
    }
    expect(keys('ext_letter')).toEqual([exterKey('numidia', 'Gauda')]);
    expect(beyondReach(s, s.exteri![exterKey('gauls', 'Cotuatus')])).toBe('He is dead.');
    expect(amicusChoices(s, s.exteri![exterKey('gauls', 'Litaviccus')])).toEqual([]);
    // a king your house knew, whose reign is over, and one too old to be living
    s.year = 10;
    const k = knowExterus(s, 'parthia', 'Phraataces', 'king', { note: 'met Gaius Caesar on the Euphrates island; you sent his gold back' });
    expect(beyondReach(s, k)).toMatch(new RegExp(`^His reign is over \\(${rulerNow(s, 'parthia')} rules at Ctesiphon now\\)`));
    expect(offered(s, k, 'letter')).toBe(false);
    const old = knowExterus(s, 'parthia', 'Sinnaces', 'friend');
    expect(beyondReach(s, old)).toBeUndefined();
    old.since = -40; // met as a grown man in 40 BC: he would be past 75 in AD 10
    expect(beyondReach(s, old)).toMatch(/^He would be past 75 if he lived/);
    expect(offered(s, old, 'letter')).toBe(false);
  });

  it('a debt is offered only when the record shows one, called in once; the scene offers what fits him, and its hints match its effects', () => {
    const s = fresh();
    const plain = knowExterus(s, 'numidia', 'Gauda', 'friend', { note: 'swore guest-friendship with you at his court' });
    expect(debtOf(s, plain)).toBeUndefined();
    expect(offered(s, plain, 'debt')).toBe(false);
    // the go-between who came back with the token and borrowed
    const go = knowExterus(s, 'gauls', 'Cotuatus', 'go', { token: true, note: 'came back with the other half of the token, and you lent him what he asked' });
    expect(debtOf(s, go)).toEqual({ kind: 'loan', what: `your house lent him ${LOAN.toLocaleString('en-US')} denarii on his word` });
    expect(LOAN).toBe(TOKEN.loan);
    expect(opt(s, 'ext_debt', exterKey('gauls', 'Cotuatus'))!.detail).toMatch(/The record shows that your house lent him 2,000 denarii on his word\. Odds he owns the debt: \d+%/);
    sendAs(s, 'ext_debt', go, 1);
    expect(go.called).toBe(s.year);
    expect(offered(s, go, 'debt')).toBe(false);
    expect(barOf(s, go, 'debt')).toMatch(/still on the road/);
    const q = months(s, answerMonths('gauls'));
    expect(q.map((e) => e.id)).toEqual(['ext_debt_answer']);
    expect(q[0].ctx.v).toBe('loan');
    expect(EVENTS.ext_debt_answer.text(s, q[0].ctx)).toMatch(/Cotuatus/);
    expect(hintsMatch(s, 'ext_debt_answer', q[0].ctx)).toBe(3); // with interest, without, or released
    expect(barOf(s, go, 'debt')).toMatch(/called in what he owed it/);
    // a king who reigns, whom your house spoke for: a king's gift or his word for Rome
    const kn = rulerNow(s, 'numidia')!;
    const king = knowExterus(s, 'numidia', kn, 'king', { note: 'came to Rome as a suppliant; you spoke for his terms' });
    const ck: Ctx = { key: exterKey('numidia', kn), by: s.playerId, v: 'king', what: debtOf(s, king)!.what, gold: kingGold(s, king), goods: 'horses', o: 0 };
    expect(ck.what).toBe('your house spoke for him and for the Numidians');
    expect(hintsMatch(s, 'ext_debt_answer', ck)).toBe(3);
    // anyone else of rank: goods, or his voice among his own people
    const noble = knowExterus(s, 'numidia', 'Gulussa', 'friend', { note: 'asked you to speak for his people in Rome, and you did' });
    const cn: Ctx = { key: exterKey('numidia', 'Gulussa'), by: s.playerId, v: 'noble', what: debtOf(s, noble)!.what, gold: 0, goods: 'horses', o: 0 };
    expect(hintsMatch(s, 'ext_debt_answer', cn)).toBe(3);
    // refused: a line, and he will owe nothing again
    const boy = knowExterus(s, 'gauls', 'Litaviccus', 'boy', { born: s.year - 30, note: 'came to your house at twelve, the son of Cotuatus, to learn Latin' });
    expect(debtOf(s, boy)?.kind).toBe('raised');
    const r0 = regardOf(s, boy), dig0 = player(s).dignitas;
    sendAs(s, 'ext_debt', boy, 0);
    months(s, answerMonths('gauls'));
    expect(regardOf(s, boy)).toBe(r0 + AMICUS.debtRefused);
    expect(player(s).dignitas).toBe(dig0 + AMICUS.debtRefusedDig);
    expect(boy.notes[boy.notes.length - 1].t).toBe('would not own the debt your house called in');
    expect(offered(s, boy, 'commend')).toBe(false); // one who would not own a debt takes in no young man of yours
  });

  it('a frank answer about his court is a scene read from the world as it stands; a guarded one is a line', () => {
    const s = fresh();
    const x = knowExterus(s, 'numidia', 'Gauda', 'friend', { note: 'swore guest-friendship with you at his court' });
    const news = newsOf(s, x);
    expect(news).toContain(rulerNow(s, 'numidia')!);
    expect(news).toMatch(/\(attitude −?\d+\)/);
    sendAs(s, 'ext_news', x, 1);
    const q = months(s, answerMonths('numidia'));
    expect(q.map((e) => e.id)).toEqual(['ext_news_answer']);
    const text = EVENTS.ext_news_answer.text(s, q[0].ctx);
    expect(text).toContain(rulerNow(s, 'numidia')!);
    expect(text).toMatch(/His regard for your house stands at \d+/);
    expect(hintsMatch(s, 'ext_news_answer', q[0].ctx)).toBe(2);
    s.stats.monthsPlayed += PRESS_GAP;
    const r0 = regardOf(s, x);
    sendAs(s, 'ext_news', x, 0);
    expect(months(s, answerMonths('numidia'))).toEqual([]);
    expect(lastLog(s)).toContain(rulerNow(s, 'numidia')!);
    expect(regardOf(s, x)).toBe(r0 + AMICUS.newsGuarded);
    expect(x.answer).toBe('guardedly');
  });

  it('a son of the house is sent to his house for a season and comes home the better for it; a war sends him home at once', () => {
    const s = fresh();
    const x = knowExterus(s, 'numidia', 'Gauda', 'friend', { note: 'swore guest-friendship with you at his court' });
    const key = exterKey('numidia', 'Gauda');
    expect(sonToSend(s)).toBeUndefined();
    expect(amicusChoices(s, x).find((c) => c.a.id === 'ext_commend')!.button).toBe('Commend a young man');
    const pc = player(s);
    const son: Person = { ...JSON.parse(JSON.stringify(pc)), id: 'p_son438', praenomen: 'Gaius', birthYear: s.year - 18, birthMonth: 0, fatherId: s.playerId, childrenIds: [], spouseId: undefined, offices: [], currentOffice: undefined, senator: false };
    son.stats = { ...son.stats, learning: 5 };
    s.people[son.id] = son;
    s.nextId++;
    expect(sonToSend(s)?.id).toBe('p_son438');
    const c = amicusChoices(s, x).find((y) => y.a.id === 'ext_commend')!;
    expect(c.button).toBe('Send your son Gaius');
    expect(c.detail).toMatch(/Your son Gaius goes\. Odds he is well received: \d+% \(his regard \+6, his court's \+1, and Gaius' Learning \+1\)/);
    const m0 = s.player.money;
    sendAs(s, 'ext_commend', x, 1);
    expect(s.player.money).toBe(m0 - (2 * courierCost('numidia') + AMICUS.keep));
    expect(x.wait?.son).toBe('p_son438');
    expect(opt(s, 'ext_commend', key)!.disabled).toMatch(/still on the road/);
    const r0 = regardOf(s, x);
    months(s, answerMonths('numidia'));
    expect(s.people.p_son438.stats.learning).toBe(6);
    expect(regardOf(s, x)).toBe(r0 + AMICUS.commendWell);
    expect(lastLog(s)).toMatch(/Your son Gaius comes home from Gauda's house/);
    expect(x.notes[x.notes.length - 1].t).toBe('took your son Gaius into his house for a season');
    expect(barOf(s, x, 'commend')).toMatch(/wait \d more years?/);
    // a war between his people and Rome sends the young man home with no harm done
    s.year += AMICUS.commendEvery;
    sendAs(s, 'ext_commend', x, 1);
    war(s, 'numidia');
    const r1 = regardOf(s, x);
    months(s, answerMonths('numidia'));
    expect(x.wait).toBeUndefined();
    expect(regardOf(s, x)).toBe(r1);
    expect(lastLog(s)).toMatch(/home early from Cirta: Rome and the Numidians are at war/);
  });

  it('his own regard: read from the record until the first letter, then his own, moved by what other scenes add', () => {
    const s = fresh();
    const x = knowExterus(s, 'gauls', 'Cotuatus', 'go', { token: true, note: 'broke a guest-token with you when your command in Gaul ended' });
    expect(regardFromRecord(s, x)).toBe(20); // a go-between (10) and a guest-token (+10)
    noteExterus(s, x, 'would not take in his cousin');
    expect(x.regard).toBeUndefined(); // not yet fixed: the record still gives it
    expect(regardOf(s, x)).toBe(12);
    x.regard = 30;
    noteExterus(s, x, 'went home from your house and turned on Rome');
    expect(x.regard).toBe(-10);
    noteExterus(s, x, 'was turned away', { regard: false });
    expect(x.regard).toBe(-10);
  });

  it('a man met abroad is described as one, and a woman is written to as one', () => {
    const s = fresh(91);
    const d = knowExterus(s, 'parthia', 'Darius', 'met', { note: 'handed over as a hostage on the Euphrates bridge; you brought him to Rome' });
    expect(describeExterus(s, d)).toMatch(/^Darius, met abroad, of the Parthians, known to your house since AD 91/);
    expect(regardFromRecord(s, d)).toBe(0);
    const g = knowExterus(s, 'germans', 'Ganna', 'met', { she: true, note: 'the seer of the Germans after Veleda, who came to Domitian with King Masyus' });
    const choices = amicusChoices(s, g);
    expect(choices.find((c) => c.a.id === 'ext_letter')!.button).toBe('Write to her');
    expect(choices.find((c) => c.a.id === 'ext_letter')!.detail).toMatch(/Her answer in about \d+ months\. Odds of a warm answer: \d+% \(her regard \+5/);
    sendAs(s, 'ext_letter', g, 1);
    expect(barOf(s, g, 'letter')).toMatch(/^Your last letter to her is still on the road \(her answer due about/);
  });

  it('letters across the ages: every kind sent month after month in real games, answered without a broken word', () => {
    let answered = 0, scenes = 0;
    for (const [sc, seed] of [['catiline', 41], ['trajan', 42], ['constantine', 43]] as const) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: sc } as never);
      const pc = player(s);
      pc.birthYear = s.year - 30; pc.birthMonth = 0;
      s.player.money = 1_000_000;
      const ids = powersNow(s).filter((d) => d.id !== 'rome').slice(0, 5).map((d) => d.id);
      const notes = ['came back with the other half of the token, and you lent him what he asked', 'asked you to speak for his people in Rome, and you did', 'swore guest-friendship with you at his court', 'gave his son Bocchar to your house to raise', ''];
      ids.forEach((id, i) => {
        knowExterus(s, id, `Amicus${i}`, (['friend', 'go', 'guest', 'envoy', 'met'] as const)[i], { note: notes[i] || undefined, she: i === 4 });
        const r = rulerNow(s, id);
        if (r) knowExterus(s, id, r, 'king', { note: 'heard you speak for him in the Senate' });
      });
      const kinds = ['ext_letter', 'ext_gift', 'ext_news', 'ext_commend', 'ext_debt', 'ext_secret'];
      const n0 = s.log.length;
      for (let m = 0; m < 48 && !s.gameOver; m++) {
        if (m === 20) { const id = ids.find((d) => POWER_DEFS[d].warName); if (id) war(s, id); }
        if (m === 34) s.world.wars = [];
        s.player.actionsLeft = Math.max(s.player.actionsLeft, 2);
        s.pending = [];
        const a = ACTIONS.find((y) => y.id === kinds[m % kinds.length])!;
        const open = a.visible!(s) ? a.arg!.options(s).filter((o) => !o.disabled) : [];
        if (open.length) {
          const t = performAction(s, a.id, open[m % open.length].value);
          expect(t, `${sc} ${a.id}`).not.toMatch(/undefined|NaN|null|\[object/);
        }
        for (const x of Object.values(s.exteri ?? {})) { standingLine(s, x); amicusChoices(s, x); }
        endMonth(s);
        amiciExteriMonthly(s); // as turn.ts will call it
        for (let k = 0; k < 10 && s.pending.length; k++) {
          const pe = s.pending[0];
          const ev = EVENTS[pe.eventId];
          if (pe.eventId.startsWith('ext_')) {
            scenes++;
            expect(`${ev.title(s, pe.ctx)} ${ev.text(s, pe.ctx)}`, sc).not.toMatch(/undefined|NaN|null|\[object/);
          }
          const i = ev.options.findIndex((o) => !o.blocked?.(s, pe.ctx));
          if (i < 0 || !resolveEvent(s, i)) s.pending.shift();
        }
        expect(Number.isFinite(s.player.money) && Number.isFinite(player(s).dignitas) && Number.isFinite(s.player.influence), sc).toBe(true);
      }
      for (const l of s.log.slice(n0)) expect(l.text, sc).not.toMatch(/undefined|NaN|\bnull\b|\[object/);
      answered += Object.values(s.exteri ?? {}).filter((x) => x.answered !== undefined).length;
      for (const x of Object.values(s.exteri ?? {})) if (x.regard !== undefined) expect(Math.abs(x.regard)).toBeLessThanOrEqual(100);
    }
    expect(answered).toBeGreaterThan(5);
    expect(scenes).toBeGreaterThan(0);
  });

  it('the World tab lists each person with his regard and last answer, and what your house can send him', async () => {
    const { KnownAbroad } = await import('../src/ui/world');
    const s = fresh();
    expect(KnownAbroad({ s })).toBeNull();
    const x = knowExterus(s, 'numidia', 'Gauda', 'friend', { note: 'swore guest-friendship with you at his court' });
    knowExterus(s, 'gauls', 'Litaviccus', 'boy', { born: s.year - 14, at: 'house', note: 'came to your house at twelve' });
    let text = flat(KnownAbroad({ s }));
    expect(text).toContain('People your house knows abroad');
    expect(text).toContain('Gauda');
    expect(text).toContain('His regard: a friend (+40) · not yet written to.');
    expect(text).toContain('What your house can send');
    for (const b of ['Write to him', 'Send a gift', 'Ask for news', 'Commend a young man']) expect(text).toContain(b);
    expect(text).toContain(`A messenger’s journey to Cirta: ${courierCost('numidia')} denarii.`);
    expect(text).toMatch(/under your roof now/);
    sendAs(s, 'ext_letter', x, 1);
    text = flat(KnownAbroad({ s }));
    expect(text).toMatch(/a letter on the road, his answer due about \w+ 70 BC/);
    expect(text).toMatch(/Your last letter to him is still on the road/);
    months(s, answerMonths('numidia'));
    text = flat(KnownAbroad({ s }));
    expect(text).toMatch(/His regard: a friend \(\+45\) · last answered \w+ 70 BC, warmly\./);
  });
});

/** The text of a Preact vnode tree (function components called, DOM nodes walked). */
function flat(v: unknown): string {
  if (v == null || typeof v === 'boolean') return '';
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (Array.isArray(v)) return v.map(flat).join('');
  const n = v as { type: unknown; props: Record<string, unknown> };
  if (typeof n.type === 'function') return flat((n.type as (p: unknown) => unknown)(n.props));
  return flat(n.props?.children);
}
