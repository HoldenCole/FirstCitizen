import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS, cleanPending, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import {
  COURT_EVENT, KEEP_COST, RECALL_EVENT, STAY_GAP, WINE_COST, abroadMonthly, abroadSuccession, courtKind, courtOdds, courtThanks,
  estateGift, foreignTieHint, partingGift, precedents, refugeSummary, traderShare, tutorFee,
} from '../src/engine/abroad';
import { houseRefuges, writeRefuges } from '../src/engine/abroadState';
import { foreignOf, foreignView, rulerNow } from '../src/engine/foreignState';
import { POWER_DEFS, powerExists, rulerIn } from '../src/data/powers';
import { courtWays, godsIn, goodsIn } from '../src/data/courtWays';
import { rand } from '../src/engine/rng';
import { player } from '../src/engine/util';
import { houseDeeds, houseLine } from '../src/ui/map';
import type { GameState } from '../src/engine/types';

// R440: an exile who takes refuge at a foreign court lives a chapter there (engine/abroad.ts): the ruler's table, the
// ruler's requests and Romans with news in turn, and at the recall the choice to go home or to stay, as Rutilius Rufus
// stayed at Smyrna (Seneca, Letters 24.4). The Your-house view's summary line names the refuge (H9).

type Ctx = Record<string, string | number>;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const pct = (p: number) => `${Math.round(p * 100)}%`;

/** A man of 40 exiled in 91 BC for `years` years, with a guest-friend at the Numidian court (King Gauda's). */
function exiled(years = 5, seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Marius', background: 'nobilis', seed, scenario: 'social' } as never);
  s.pending = []; s.month = 0;
  const pc = player(s);
  pc.birthYear = s.year - 40;
  for (const f of Object.values(s.foreign ?? {})) { delete f.friend; delete f.you; }
  delete s.sflags.tieAbroad; delete s.sflags.hospes;
  const f = foreignOf(s, 'numidia');
  f.friend = 'Nabdalsa'; f.you = 40; f.attitude = 10;
  s.flags.abroadLegatioAt = s.stats.monthsPlayed + 100_000;
  s.player.money = 50_000;
  pc.exiled = true; s.player.inRome = false; s.flags.exileUntil = s.year + years;
  return s;
}
/** One month as turn.ts runs it for an exile: the scenes abroad, the calendar, and in January the letter that ends the
 *  exile when its term has come. */
function month(s: GameState): void {
  abroadMonthly(s);
  s.month++; s.stats.monthsPlayed++;
  if (s.month > 11) { s.month = 0; s.year++; }
  if (player(s).exiled && s.flags.exileUntil !== undefined && s.year >= s.flags.exileUntil && s.month === 0) s.pending.push({ eventId: 'exile_ends', ctx: {} });
}
/** Answer whatever waits (each scene by `choose`, else its first allowed option); the chapter's scenes met, and when. */
function answer(s: GameState, choose: (id: string) => number = () => 0): { id: string; at: number }[] {
  const met: { id: string; at: number }[] = [];
  for (let n = 0; n < 20; n++) {
    cleanPending(s);
    const pe = s.pending[0];
    if (!pe) break;
    met.push(...stepOne(s, choose));
  }
  return met;
}
/** Answer the first scene that waits; the month whose turn queued it is the one before the calendar now shows. */
function stepOne(s: GameState, choose: (id: string) => number = () => 0): { id: string; at: number }[] {
  const pe = s.pending[0];
  const out = pe.eventId.startsWith('abroad_court') ? [{ id: pe.eventId, at: s.stats.monthsPlayed - 1 }] : [];
  const ev = EVENTS[pe.eventId];
  let i = choose(pe.eventId);
  if (!ev.options[i] || ev.options[i].blocked?.(s, pe.ctx)) i = ev.options.findIndex((o) => !o.blocked?.(s, pe.ctx));
  resolveEvent(s, i);
  return out;
}
/** The guest-friend's offer comes, and he goes. */
function goAbroad(s: GameState): void {
  abroadMonthly(s);
  expect(s.pending[0]?.eventId).toBe('abroad_refuge');
  resolveEvent(s, 0);
  expect(s.sflags.refugeCourt).toBe('numidia');
}
/** Live at the court until the recall waits (answering every scene before it with its first option); the recall is
 *  left at the head of the queue. */
function untilRecall(s: GameState): { id: string; at: number }[] {
  const met: { id: string; at: number }[] = [];
  for (let i = 0; i < 12 * 8; i++) {
    month(s);
    cleanPending(s);
    if (s.pending.some((p) => p.eventId === RECALL_EVENT)) {
      while (s.pending[0] && s.pending[0].eventId !== RECALL_EVENT) met.push(...stepOne(s));
      return met;
    }
    met.push(...answer(s));
  }
  throw new Error('no recall');
}
/** A copy of the state whose next roll lands under p (win) or not. */
function rolled(s: GameState, p: number, win: boolean): GameState {
  for (let k = 1; k < 100_000; k++) {
    if ((rand({ rng: k } as GameState) < p) === win) { const t = structuredClone(s); t.rng = k; return t; }
  }
  throw new Error('no roll');
}

describe('R440: a refuge at a court abroad is a chapter of the exile', () => {
  it('a life exiled with a refuge taken meets the table first, then requests and news in turn, and the recall last; going home ends it', () => {
    const s = exiled(5);
    const from = s.stats.monthsPlayed;
    goAbroad(s);
    const met: { id: string; at: number }[] = [];
    for (let i = 0; i < 12 * 7 && player(s).exiled; i++) { month(s); met.push(...answer(s)); }
    const ids = met.map((m) => m.id);
    expect(ids[0]).toBe(COURT_EVENT.table);
    expect(met[0].at - from).toBe(2); // the table two months after he comes
    expect(ids[ids.length - 1]).toBe(RECALL_EVENT);
    const mid = ids.slice(1, -1);
    expect(mid.length).toBeGreaterThanOrEqual(3);
    mid.forEach((id, i) => expect(courtKind(id)).toBe(i % 2 === 0 ? 'request' : 'news'));
    expect(new Set(ids).size).toBe(ids.length);
    // spread over the exile, months apart, the recall in the autumn before the term
    for (let i = 1; i < met.length - 1; i++) expect(met[i].at - met[i - 1].at).toBeGreaterThanOrEqual(4);
    expect(met[met.length - 1].at - from).toBeGreaterThanOrEqual(12 * 4);
    // the recall answered "go home": in January he is home, and the house's record closes the refuge
    expect(player(s).exiled).toBe(false);
    month(s);
    expect(s.sflags.refugeCourt).toBeUndefined();
    expect(houseRefuges(s).at(-1)).toEqual({ id: 'numidia', from: -91, to: -86, king: 'Gauda', how: 'home' });
    // Gauda received him; Hiempsal reigned when he left (88 BC on)
    expect(s.player.houseHistory.some((h) => h.includes('recalled from exile, took leave of the court of King Hiempsal of Numidia to come home.'))).toBe(true);
  });

  it('the recall, going home: the parting gift and the court\'s good will go with him, and the exile ends in January', () => {
    const s = exiled(5);
    goAbroad(s);
    untilRecall(s);
    expect(s.pending[0].eventId).toBe(RECALL_EVENT);
    expect([s.year, s.month]).toEqual([-87, 10]); // queued in October's turn of the year before the term, read as November begins
    const ev = EVENTS[RECALL_EVENT];
    const c = s.pending[0].ctx;
    expect(ev.text(s, c)).toContain('Men have chosen both ways.');
    const hint = ev.options[0].hint!(s, c);
    const f = foreignView(s, 'numidia')!, y0 = f.you ?? 0, a0 = f.attitude, m0 = s.player.money, gift = partingGift(s, 'numidia');
    expect(hint).toContain(den(gift));
    expect(hint).toContain('their regard for you +8');
    expect(hint).toContain('attitude to Rome +3');
    resolveEvent(s, 0);
    expect(foreignView(s, 'numidia')!.you).toBe(y0 + 8);
    expect(foreignView(s, 'numidia')!.attitude).toBe(a0 + 3);
    expect(s.player.money).toBe(m0 + gift);
    expect(s.flags.refugeHome).toBe(1);
    expect(player(s).exiled).toBe(true); // until January
    const met: string[] = [];
    for (let i = 0; i < 4 && player(s).exiled; i++) { month(s); met.push(...answer(s).map((m) => m.id)); }
    expect(met).toEqual([]); // no more scenes once he has chosen to go
    expect(player(s).exiled).toBe(false);
    expect(s.player.inRome).toBe(true);
  });

  it('the recall, staying: no term and no January letter, the scenes go on slowly, and the house remembers the recall refused', () => {
    const s = exiled(5);
    goAbroad(s);
    untilRecall(s);
    const c = s.pending[0].ctx;
    const hint = EVENTS[RECALL_EVENT].options[1].hint!(s, c);
    const y0 = foreignView(s, 'numidia')!.you ?? 0, m0 = s.player.money, estate = estateGift(s, 'numidia');
    expect(hint).toContain(den(estate));
    expect(hint).toContain('their regard for you +10');
    resolveEvent(s, 1);
    expect(foreignView(s, 'numidia')!.you).toBe(y0 + 10);
    expect(s.player.money).toBe(m0 + estate);
    expect(s.flags.exileUntil).toBeUndefined();
    expect(s.flags.refugeStay).toBe(1);
    expect(s.player.houseHistory.some((h) => h.includes('would not come home when Rome recalled him'))).toBe(true);
    // years go by: he stays an exile, no letter comes in January, and the court's life comes round every STAY_GAP months
    const met: { id: string; at: number }[] = [];
    const at0 = s.stats.monthsPlayed;
    for (let i = 0; i < STAY_GAP * 2 + 2; i++) {
      month(s);
      expect(s.pending.some((p) => p.eventId === 'exile_ends')).toBe(false);
      met.push(...answer(s));
    }
    expect(player(s).exiled).toBe(true);
    expect(s.sflags.refugeCourt).toBe('numidia');
    expect(met.length).toBe(2);
    expect(met[0].at - at0).toBe(STAY_GAP);
    expect(met.every((m) => m.id !== RECALL_EVENT)).toBe(true);
    expect(refugeSummary(s)[0]).toBe('your refuge at the court of King Gauda of Numidia at Cirta, since 91 BC, the recall refused');
    expect(foreignTieHint(s, 'numidia')).toContain('you live among them, and will not go home');
    // a senator cannot shorten an exile he has refused to end
    expect(EVENTS.abroad_court_envoy.options[1].blocked!(s, {})).toBe('You have told Rome you will not come home.');
    // he dies there: the house's record keeps the years, and the recall he refused
    const year = s.year;
    abroadSuccession(s);
    expect(s.sflags.refugeCourt).toBeUndefined();
    expect(houseRefuges(s).at(-1)).toEqual({ id: 'numidia', from: -91, to: year, king: 'Gauda', how: 'stay' });
    expect(refugeSummary(s)[0]).toBe(`your refuge at the court of King Gauda of Numidia at Cirta, 91–${-year} BC, the recall refused`);
  });

  it('staying when the January letter already waits takes it out of the queue', () => {
    const s = exiled(5);
    goAbroad(s);
    untilRecall(s);
    s.pending.push({ eventId: 'exile_ends', ctx: {} });
    resolveEvent(s, 1);
    expect(s.pending.some((p) => p.eventId === 'exile_ends')).toBe(false);
    expect(player(s).exiled).toBe(true);
  });

  it('the recall comes in the term\'s own year when the term was cut short, and a man who has been home is never offered it', () => {
    const s = exiled(5);
    goAbroad(s);
    s.flags.exileUntil = s.year; // a tribune's bill: the term is now
    month(s);
    expect(s.pending.map((p) => p.eventId)).toContain(RECALL_EVENT);
    const t = exiled(5);
    goAbroad(t);
    player(t).exiled = false; // home by another road (Cannae's recall, an old save's repair)
    month(t);
    expect(t.sflags.refugeCourt).toBeUndefined();
    expect(houseRefuges(t).at(-1)?.how).toBe('home');
  });
});

describe('R440: every hint states what its choice does', () => {
  const s = exiled(5);
  goAbroad(s);
  const k = rulerNow(s, 'numidia')!;
  const fam = s.playerFamilyId;
  const men = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.id !== s.playerId && p.familyId !== fam && !p.exiled);
  const senator = men.find((p) => p.senator)!;
  const outcast = men.find((p) => p !== senator)!;
  outcast.exiled = true;
  const base: Ctx = { pid: 'numidia', k };
  const ctx: Record<string, Ctx> = {
    abroad_court_table: { ...base, o: 0 },
    abroad_court_letter: { ...base, prov: 'africa', who: senator.id, m: 0 },
    abroad_court_tutor: base,
    abroad_court_counsel: base,
    abroad_court_trader: { ...base, g: 0 },
    abroad_court_envoy: { ...base, who: senator.id },
    abroad_court_exile: { ...base, who: outcast.id },
    abroad_court_recall: base,
  };
  type Case = [ev: string, opt: number, odds: ((s: GameState, c: Ctx) => number) | undefined, win: boolean, you: number, att: number, money: number];
  const N = 'numidia';
  const cases: Case[] = [
    ['abroad_court_table', 0, undefined, true, 8, 0, 0],
    ['abroad_court_table', 1, undefined, true, 4, 0, 0],
    ['abroad_court_table', 2, undefined, true, -2, 0, 0],
    ['abroad_court_letter', 0, courtOdds.plead, true, 10, 5, courtThanks(s, N)],
    ['abroad_court_letter', 0, courtOdds.plead, false, -4, 0, 0],
    ['abroad_court_letter', 1, courtOdds.truth, true, 4, 8, 0],
    ['abroad_court_letter', 1, courtOdds.truth, false, -6, 0, 0],
    ['abroad_court_letter', 2, undefined, true, -6, 0, 0],
    ['abroad_court_tutor', 0, courtOdds.latin, true, 10, 6, 0],
    ['abroad_court_tutor', 0, courtOdds.latin, false, -4, 0, 0],
    ['abroad_court_tutor', 1, courtOdds.rhetor, true, 8, 0, 0],
    ['abroad_court_tutor', 1, courtOdds.rhetor, false, -3, 0, 0],
    ['abroad_court_tutor', 2, undefined, true, -2, 0, tutorFee(s, N)],
    ['abroad_court_counsel', 0, undefined, true, -3, 10, 0],
    ['abroad_court_counsel', 1, courtOdds.firm, true, 10, -4, 0],
    ['abroad_court_counsel', 1, courtOdds.firm, false, 4, -8, 0],
    ['abroad_court_counsel', 2, courtOdds.meet, true, 6, 6, 0],
    ['abroad_court_counsel', 2, courtOdds.meet, false, -3, 0, 0],
    ['abroad_court_trader', 0, courtOdds.trader, true, 0, 3, traderShare(s, N)],
    ['abroad_court_trader', 0, courtOdds.trader, false, -4, 0, 0],
    ['abroad_court_trader', 1, undefined, true, 0, 0, 0],
    ['abroad_court_trader', 2, undefined, true, 6, 0, -WINE_COST],
    ['abroad_court_envoy', 0, undefined, true, -5, 5, 0],
    ['abroad_court_envoy', 1, courtOdds.plea, true, -3, 0, 0],
    ['abroad_court_envoy', 1, courtOdds.plea, false, -3, 0, 0],
    ['abroad_court_envoy', 2, undefined, true, 4, 0, 0],
    ['abroad_court_exile', 0, undefined, true, 0, 0, -KEEP_COST],
    ['abroad_court_exile', 1, courtOdds.present, true, 3, 0, 0],
    ['abroad_court_exile', 1, courtOdds.present, false, -6, 0, 0],
    ['abroad_court_exile', 2, undefined, true, 2, 0, 0],
    ['abroad_court_recall', 0, undefined, true, 8, 3, partingGift(s, N)],
    ['abroad_court_recall', 1, undefined, true, 10, 0, estateGift(s, N)],
  ];

  it('each scene has a hint on every option, and its odds are the odds the effect rolls', () => {
    for (const id of [...Object.values(COURT_EVENT), RECALL_EVENT]) {
      const ev = EVENTS[id];
      expect(ev, id).toBeDefined();
      for (const o of ev.options) expect(typeof o.hint, `${id}: ${o.label}`).toBe('function');
      expect(ev.valid!(s, ctx[id]), id).toBe(true);
      expect(ev.text(s, ctx[id]), id).not.toMatch(/undefined|NaN|\[object|\s{2}|[.!?]\s+[a-z][a-z]+\b/);
    }
  });

  it.each(cases)('%s option %i (roll %#): the effect moves what the hint says, by as much', (id, opt, odds, win, you, att, money) => {
    const c = ctx[id];
    const o = EVENTS[id].options[opt];
    const hint = o.hint!(s, c).toLowerCase();
    if (odds) expect(hint).toContain(pct(odds(s, c)));
    if (you) expect(hint).toContain(`their regard for you ${sg(you)}`);
    if (att) expect(hint).toContain(`attitude to rome ${sg(att)}`);
    if (money) expect(hint).toContain(den(Math.abs(money)));
    const t = odds ? rolled(s, odds(s, c), win) : structuredClone(s);
    const f0 = foreignView(t, N)!, y0 = f0.you ?? 0, a0 = f0.attitude, m0 = t.player.money;
    const term0 = t.flags.exileUntil;
    o.effect(t, c);
    const f = foreignView(t, N)!;
    expect((f.you ?? 0) - y0).toBe(you);
    expect(f.attitude - a0).toBe(att);
    expect(t.player.money - m0).toBe(money);
    if (id === 'abroad_court_envoy' && opt === 1) expect(t.flags.exileUntil).toBe(win ? term0! - 1 : term0);
  });

  it('the Romans\' opinions move as the hints say', () => {
    const t = structuredClone(s);
    const o0 = t.people[outcast.id].opinion;
    expect(EVENTS.abroad_court_exile.options[0].hint!(t, ctx.abroad_court_exile)).toContain('opinion of you +20');
    EVENTS.abroad_court_exile.options[0].effect(t, ctx.abroad_court_exile);
    expect(t.people[outcast.id].opinion).toBe(Math.min(100, o0 + 20));
    const u = structuredClone(s);
    const g0 = u.people[senator.id].opinion;
    EVENTS.abroad_court_envoy.options[2].effect(u, ctx.abroad_court_envoy);
    expect(u.people[senator.id].opinion).toBe(Math.max(-100, g0 - 3));
  });
});

describe('R440: the court as the exile meets it, in its own years', () => {
  it('every court\'s table names its customs and its gods, and reads as plain sentences in every year it stands', () => {
    const s = exiled(5);
    goAbroad(s);
    for (const d of Object.values(POWER_DEFS)) {
      const years = [d.from, ...d.rulers.map((r) => r.from), d.to ?? d.from + 50].filter((y) => y >= -218 && y <= 400 && powerExists(d, y));
      for (const y of years) {
        s.year = y;
        foreignOf(s, d.id).friend = 'Nabdalsa';
        delete foreignOf(s, d.id).ruler;
        s.sflags.refugeCourt = d.id;
        const c: Ctx = { pid: d.id, k: rulerNow(s, d.id) ?? '' };
        for (let o = 0; o < 6; o++) {
          const text = EVENTS.abroad_court_table.text(s, { ...c, o });
          const where = `${d.id} ${y} opening ${o}`;
          expect(text, where).not.toMatch(/undefined|NaN|\[object|\(\s*\)|\s{2}|[.!?]\s+[a-z][a-z]+\b/);
          expect(text, where).not.toMatch(/\b(the|a|of|at|in|and|his|her)\s+\1\b/i);
          const g = godsIn(d.id, y);
          // the gods line names the shrine unless the court's ways have just named it (R458: the grove of Daphne once)
          const shrine = g?.match(/, worshipped (?:in|at) ([^,]+)/);
          const once = g && shrine ? g.replace(shrine[0], '') : g;
          if (g) expect(text.includes(`Their worship is their own: ${g}.`)
            || (!!shrine && text.includes(`Their worship is their own: ${once}.`) && text.includes(shrine[1].replace(/^the /, '').split(' outside ')[0])), where).toBe(true);
          const w = courtWays(s, d.id, rulerNow(s, d.id) ?? '');
          if (w) expect(text, where).toContain(w);
          expect(g, where).not.toMatch(/\(|\d/); // no sources or dates read out in a scene
          for (let i = 0; i < 12; i++) expect(goodsIn(d.id, i), where).toMatch(/^[a-z][^()\d]*[a-z]$/i);
        }
        expect(EVENTS.abroad_court_table.title(s, c), d.id).not.toMatch(/undefined/);
        for (const id of [RECALL_EVENT, COURT_EVENT.trader]) expect(EVENTS[id].text(s, { ...c, g: 1 }), `${id} ${d.id} ${y}`).not.toMatch(/undefined|NaN|\s{2}|[.!?]\s+[a-z][a-z]+\b/);
      }
    }
  });

  it('the men who chose are named only once their choice was made', () => {
    expect(precedents(-200)).toContain('Themistocles');
    expect(precedents(-200)).toContain('Camillus');
    expect(precedents(-200)).not.toMatch(/Hannibal|Rutilius|Sulla|Metellus|Cicero|Ovid/);
    expect(precedents(-150)).toContain('Hannibal');
    expect(precedents(-90)).toContain('Metellus Numidicus');
    expect(precedents(-90)).not.toMatch(/Rutilius|Sulla|Cicero/);
    expect(precedents(-70)).toContain('Rutilius Rufus');
    expect(precedents(-50)).toContain('Cicero');
    expect(precedents(10)).not.toContain('Ovid');
    expect(precedents(20)).toContain('Ovid');
  });

  it('the dated customs hold only in their years: Hannibal at Prusias\' court, Pompey\'s agents in Cappadocia', () => {
    const s = exiled(5);
    s.year = -186;
    expect(courtWays(s, 'bithynia', rulerIn(POWER_DEFS.bithynia, -186)!.name)).toContain('Hannibal');
    s.year = -150;
    expect(courtWays(s, 'bithynia', 'Prusias II')).not.toContain('Hannibal');
    expect(courtWays(s, 'bithynia', 'Prusias II')).toContain('freedman of the Roman people');
    s.year = -70;
    expect(courtWays(s, 'cappadocia', 'Ariobarzanes I')).not.toContain('Pompey');
    s.year = -51;
    expect(courtWays(s, 'cappadocia', 'Ariobarzanes III')).toContain('Pompey');
  });
});

describe('R440 (H9): the Your-house summary line names the refuge, its court and its years', () => {
  it('while he is there, and after he has gone home; the hovered deed keeps its year', () => {
    const s = exiled(5);
    goAbroad(s);
    expect(houseLine(s)).toContain('; your refuge at the court of King Gauda of Numidia at Cirta, since 91 BC. The colour is');
    expect(houseDeeds(s, 'numidia').join('; ')).toContain('took refuge at their court in exile in 91 BC');
    expect(foreignTieHint(s, 'numidia')).toContain('you live among them in exile');
    for (let i = 0; i < 12 * 7 && player(s).exiled; i++) { month(s); answer(s); }
    month(s);
    expect(houseLine(s)).toContain('; your refuge at the court of King Gauda of Numidia at Cirta, 91–86 BC.');
  });

  it('a court that falls ends the refuge, and the line says so', () => {
    const s = exiled(5);
    goAbroad(s);
    foreignOf(s, 'numidia').gone = true;
    month(s);
    expect(s.sflags.refugeCourt).toBeUndefined();
    expect(s.log.some((l) => l.text.includes('Numidia is no more'))).toBe(true);
    expect(refugeSummary(s)[0]).toBe('your refuge at the court of King Gauda of Numidia at Cirta, 91 BC, until Numidia fell');
  });

  it('an old save\'s record ("power:year") still reads, as one year', () => {
    const s = exiled(5);
    s.sflags.refugeAt = 'parthia:-63';
    expect(refugeSummary(s)).toEqual(['your refuge at Ctesiphon among the Parthians, 63 BC']);
    expect(houseDeeds(s, 'parthia').join('; ')).toContain('took refuge at their court in exile in 63 BC');
  });

  it('the record keeps its shape whatever the ruler is called', () => {
    const s = exiled(5);
    writeRefuges(s, [{ id: 'parthia', from: -63, to: -60, king: 'Orodes, son of Phraates: II', how: 'home' }, { id: 'numidia', from: -59 }]);
    expect(houseRefuges(s)).toEqual([{ id: 'parthia', from: -63, to: -60, king: 'Orodes son of Phraates II', how: 'home' }, { id: 'numidia', from: -59 }]);
  });
});
