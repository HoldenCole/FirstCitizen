// Consultant review 31's quick defects: one refuge in each exile (F1), a father's charge dies with him (F2), and your
// own peace stays yours after a cognomen (F3).
import { it, expect } from 'vitest';
import '../src/engine/game';
import type { GameState } from '../src/engine/types';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { foreignOf } from '../src/engine/foreignState';
import { abroadMonthly } from '../src/engine/abroad';
import { hospitiumMonthly } from '../src/engine/hospitium';
import { markPeace, peaceOf } from '../src/engine/foreign';
import { playerDies } from '../src/engine/family';
import { player, shortName } from '../src/engine/util';

/** An exile of 40 with a guest-friend at a town (hospitium) and a friend at the Numidian court. */
function exile(town: string): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 7, scenario: 'gracchi' } as never);
  s.year = -110; s.pending = []; s.world.wars = [];
  const pc = player(s);
  pc.birthYear = s.year - 40;
  s.sflags.hospes = 'Sex. Otacilius'; s.sflags.hospesAt = town; s.flags.hospesBond = 3;
  for (const f of Object.values(s.foreign ?? {})) { delete f.friend; delete f.you; }
  delete s.sflags.tieAbroad;
  const nu = foreignOf(s, 'numidia');
  nu.friend = 'Nabdalsa'; nu.you = 50; nu.attitude = 10;
  s.flags.abroadLegatioAt = s.stats.monthsPlayed + 100_000;
  pc.exiled = true; pc.exiledUntil = s.year + 5; s.player.inRome = false;
  return s;
}
const refugeIds = (s: GameState) => s.pending.map((p) => p.eventId).filter((id) => id === 'abroad_refuge' || id === 'hospitium_refuge');
const month = (s: GameState) => { hospitiumMonthly(s); abroadMonthly(s); s.stats.monthsPlayed++; };

it('F1: an exile is offered one refuge at a time, and once he takes one no second is offered in that exile', () => {
  const s = exile('Antioch');
  month(s);
  expect(refugeIds(s)).toEqual(['hospitium_refuge']);
  // the court abroad waits while the guest-friend's door is open
  for (let i = 0; i < 6; i++) month(s);
  expect(refugeIds(s)).toEqual(['hospitium_refuge']);
  resolveEvent(s, 0); // under his roof at Antioch
  expect(s.pending.length).toBe(0);
  for (let i = 0; i < 24; i++) month(s);
  expect(refugeIds(s)).toEqual([]);
});

it('F1: a court abroad taken first closes the guest-friend\'s door; a purse from Italy is no refuge and still comes', () => {
  const s = exile('Antioch');
  delete s.sflags.hospes; // no guest-friend yet: the court's letter comes first
  abroadMonthly(s);
  expect(refugeIds(s)).toEqual(['abroad_refuge']);
  resolveEvent(s, 0); // to Numidia
  s.sflags.hospes = 'Sex. Otacilius';
  for (let i = 0; i < 24; i++) month(s);
  expect(refugeIds(s)).toEqual([]);
  // an Italian host under the interdict only sends money
  const t = exile('Arpinum');
  delete t.sflags.hospes;
  abroadMonthly(t);
  resolveEvent(t, 0);
  t.sflags.hospes = 'Sex. Otacilius';
  for (let i = 0; i < 3 && !t.pending.length; i++) month(t);
  expect(refugeIds(t)).toEqual(['hospitium_refuge']);
  expect(EVENTS.hospitium_refuge.options[0].labelFn!(t, {})).toBe('Accept his purse.');
});

it('F1: a new exile opens the door again', () => {
  const s = exile('Antioch');
  month(s);
  resolveEvent(s, 0);
  // recalled, then exiled again years later
  const pc = player(s);
  pc.exiled = false; pc.exiledUntil = undefined;
  month(s);
  s.year += 6; pc.exiled = true; pc.exiledUntil = s.year + 4;
  for (let i = 0; i < 3 && !s.pending.length; i++) month(s);
  expect(refugeIds(s).length).toBe(1);
});

it('F2: a treason charge laid for the father\'s march dies with him', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 4, scenario: 'gracchi' } as never);
  s.pending = [];
  s.sflags.protCharge = 'numidia';
  const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 9, nomen: 'Vibius', praenomen: 'Lucius', faction: 'moderates', fatherId: s.playerId });
  player(s).childrenIds.push(son.id);
  playerDies(s, 'of a fever');
  expect(s.playerId).toBe(son.id);
  expect(s.sflags.protCharge).toBeUndefined();
});

it('F3: your peace is kept by your person, not your name: a cognomen won later leaves it yours; an older save reads as before', () => {
  const s = createNewGame({ praenomen: 'Quintus', nomen: 'Caecilius', background: 'nobilis', seed: 9, scenario: 'gracchi' } as never);
  markPeace(s, { power: 'numidia' } as never, 'hard');
  expect(peaceOf(s, 'numidia')).toMatchObject({ year: s.year, kind: 'hard', mine: true, by: shortName(player(s)) });
  player(s).cognomen = 'Numidicus';
  const p = peaceOf(s, 'numidia')!;
  expect(p.mine).toBe(true);
  expect(p.by).toBe(shortName(player(s)));
  // the heir sees his father's peace, granted by his father
  const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 20, nomen: 'Caecilius', praenomen: 'Lucius', faction: 'moderates', fatherId: s.playerId });
  const father = shortName(player(s));
  player(s).childrenIds.push(son.id);
  playerDies(s, 'of a fever');
  expect(peaceOf(s, 'numidia')).toMatchObject({ mine: false, by: father });
  // a save from before this round kept the name
  s.sflags.peace_numidia = `-109|easy|${shortName(player(s))}`;
  expect(peaceOf(s, 'numidia')).toMatchObject({ year: -109, kind: 'easy', mine: true });
  s.sflags.peace_numidia = '-109|easy|C. Marius';
  expect(peaceOf(s, 'numidia')).toMatchObject({ mine: false, by: 'C. Marius' });
});

// —— The friend's answer in the first year (consultant 31's first hour: nothing followed the letter) ——
import { tieLetterMonthly, tieGift, TIE_REPLY, TIE_REPLY_FROM, TIE_REPLY_TO, TIE_REPLY_WAIT } from '../src/engine/tieLetter';
import { foreignView } from '../src/engine/foreignState';

function lettered(sc: string, bg: string, answer: number, money = 2_000) {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: bg, seed: 11, scenario: sc } as never);
  s.pending = []; s.stats.monthsPlayed = 1; delete s.flags.tieLetterDone; delete s.flags.tieLetterFrom;
  s.player.money = money;
  tieLetterMonthly(s);
  const ev = s.pending.find((e) => e.eventId === 'tie_letter')!;
  expect(ev).toBeTruthy();
  const gift = tieGift(s);
  EVENTS.tie_letter.options[answer].effect(s, ev.ctx);
  s.pending = [];
  return { s, gift, pid: String(ev.ctx.pid) };
}

it('the friend answers a letter 5–8 months later, once, returning a gift in kind; a letter left to lie gets no answer', () => {
  for (const [answer, gives] of [[0, true], [1, false], [2, false]] as const) {
    const { s, gift } = lettered('gracchi', 'plebs', answer);
    const from = s.stats.monthsPlayed;
    let at = -1;
    // the young kinsman at the door (R453) is answered when he comes, as a player would, so the reply finds a quiet month
    for (let i = 0; i < 20 && at < 0; i++) { s.stats.monthsPlayed++; tieLetterMonthly(s); if (s.pending.some((e) => e.eventId === 'tie_reply')) at = s.stats.monthsPlayed - from; else s.pending = []; }
    expect(at).toBeGreaterThanOrEqual(TIE_REPLY_FROM);
    expect(at).toBeLessThanOrEqual(TIE_REPLY_TO);
    const ev = s.pending.find((e) => e.eventId === 'tie_reply')!;
    expect(Number(ev.ctx.gift)).toBe(gives ? gift : 0);
    const text = EVENTS.tie_reply.text(s, ev.ctx);
    // R432: the answer varies (tests/r432.test.ts); when it commends a young man, it still asks the house to take him in
    if (ev.ctx.set === 'guest') expect(text).toContain('take him in for a season');
    else expect(String(ev.ctx.ask)).toMatch(/^trade_/); // a plebeian house's friend is a trading partner
    if (gives) expect(text).toContain(`worth about ${gift} denarii`);
    s.pending = [];
    for (let i = 0; i < 24; i++) { s.stats.monthsPlayed++; tieLetterMonthly(s); }
    expect(s.pending.length).toBe(0);
  }
  const lie = lettered('gracchi', 'plebs', 3).s;
  for (let i = 0; i < 24; i++) { lie.stats.monthsPlayed++; tieLetterMonthly(lie); }
  expect(lie.pending.length).toBe(0);
});

it('the answer waits for a quiet month, but not past its last', () => {
  const { s } = lettered('catiline', 'plebs', 1);
  const at = s.flags.tieReplyAt!;
  s.pending = [{ eventId: 'busy', ctx: {} }];
  for (let m = s.stats.monthsPlayed; m < at + TIE_REPLY_WAIT; m++) { s.stats.monthsPlayed = m; tieLetterMonthly(s); }
  expect(s.pending.some((e) => e.eventId === 'tie_reply')).toBe(false);
  s.stats.monthsPlayed = at + TIE_REPLY_WAIT;
  tieLetterMonthly(s);
  expect(s.pending.some((e) => e.eventId === 'tie_reply')).toBe(true);
});

it('each answer to the friend does what its hint says', () => {
  for (let i = 0; i < 3; i++) {
    const { s, gift, pid } = lettered('gracchi', 'plebs', 0);
    s.stats.monthsPlayed = s.flags.tieReplyAt!;
    tieLetterMonthly(s);
    const ev = s.pending.find((e) => e.eventId === 'tie_reply')!;
    const o = EVENTS.tie_reply.options[i];
    const d = [TIE_REPLY.lodgeRegard, TIE_REPLY.commendRegard, TIE_REPLY.refuseRegard][i];
    const y0 = foreignView(s, pid)!.you ?? 0;
    const m0 = s.player.money;
    const hint = String(o.hint!(s, ev.ctx));
    expect(hint).toContain(`${d < 0 ? '−' : '+'}${Math.abs(d)} (${y0 < 0 ? '−' : ''}${Math.abs(y0)} → ${y0 + d < 0 ? '−' : ''}${Math.abs(y0 + d)})`);
    expect(hint).toContain(`+${gift} denarii`);
    if (i === 0) expect(hint).toContain(`${TIE_REPLY.lodge} denarii`);
    o.effect(s, ev.ctx);
    expect(foreignView(s, pid)!.you).toBe(y0 + d);
    expect(s.player.money).toBe(m0 + gift - (i === 0 ? TIE_REPLY.lodge : 0));
  }
});
