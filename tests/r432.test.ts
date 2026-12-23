// R432: the friend's answer, many ways (consultant review 32, G10). The inherited friend's answer differs by kind of
// friend and by how the young man's letter went; a young man he commends is named, recorded and comes back within two
// years; a soldier or provincial is asked to take him in at his camp or town, not in Rome (engine/tieLetter.ts).
import { it, expect } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { foreignView, rulerNow } from '../src/engine/foreignState';
import { exterKey, exterus, describeExterus } from '../src/engine/exteri';
import { influenceCap, player } from '../src/engine/util';
import { TIE_ANSWERS, TIE_ASK, TIE_GUEST, TIE_REPLY, tieLetterMonthly, youngNames } from '../src/engine/tieLetter';

type Ctx = Record<string, string | number>;
const START = (sc: string, bg: string, seed = 11) => {
  const make = (n: number) => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: bg, seed: n, scenario: sc } as never);
  // a man from the ranks has a friend abroad only if the friend is a private man (R545e): the first game from this seed on in which he has one
  let s = make(seed);
  for (let n = seed + 1; !s.sflags.tieAbroad && n < seed + 12; n++) s = make(n);
  s.player.money = 3_000; player(s).dignitas = 20; s.player.stress = 30;
  s.player.influence = Math.max(0, influenceCap(s) - 12);
  return s;
};
/** One life's letter and its answer: the letter, the young man's reply (0 gift, 1 warm, 2 ask), the friend's answer. */
function answerIn(s: GameState, answer: number): Ctx {
  s.pending = []; s.stats.monthsPlayed = 1; delete s.flags.tieLetterDone; delete s.flags.tieLetterFrom;
  tieLetterMonthly(s);
  const ev = s.pending.find((e) => e.eventId === 'tie_letter')!;
  expect(ev).toBeTruthy();
  EVENTS.tie_letter.options[answer].effect(s, ev.ctx);
  s.pending = [];
  s.stats.monthsPlayed = s.flags.tieReplyAt!;
  tieLetterMonthly(s);
  const r = s.pending.find((e) => e.eventId === 'tie_reply')!;
  expect(r).toBeTruthy();
  s.pending = [];
  return r.ctx;
}
/** Ask again a month later (a fresh answer from the same court) until the friend commends a young man. */
function guestIn(s: GameState): Ctx {
  for (let i = 0; i < 60; i++) {
    s.stats.monthsPlayed++; s.flags.tieReplyAt = s.stats.monthsPlayed; s.flags.tieAns = 2; s.pending = [];
    tieLetterMonthly(s);
    const c = s.pending.find((e) => e.eventId === 'tie_reply')!.ctx;
    s.pending = [];
    if (c.set === 'guest') return c;
  }
  throw new Error('no young man');
}
const visible = (id: string, s: GameState, c: Ctx) => EVENTS[id].options.filter((o) => !o.hidden?.(s, c));
const textOf = (id: string, s: GameState, c: Ctx) => EVENTS[id].text(s, c);

it('16 lives over four starts give at least 6 different answers, and no opening comes twice running', () => {
  const asks: string[] = []; const opens: number[] = []; const heads: string[] = [];
  let lastOpen: number | undefined;
  for (const [sc, bg] of [['gracchi', 'patrician'], ['gracchi', 'plebs'], ['catiline', 'miles'], ['nero', 'provincial']]) {
    const s = START(sc, bg);
    if (lastOpen !== undefined) s.flags.open_tie_reply = lastOpen;
    for (let life = 0; life < 4; life++) {
      const c = answerIn(s, life % 3);
      expect(TIE_ANSWERS).toContain(String(c.ask));
      asks.push(String(c.ask)); opens.push(Number(c.o));
      const text = textOf('tie_reply', s, c);
      heads.push(text.slice(0, 50));
      expect(text).not.toMatch(/undefined|NaN/);
      expect(visible('tie_reply', s, c).length).toBe(3);
      lastOpen = Number(c.o);
    }
  }
  expect(new Set(asks).size).toBeGreaterThanOrEqual(6);
  for (let i = 1; i < opens.length; i++) { expect(opens[i]).not.toBe(opens[i - 1]); expect(heads[i]).not.toBe(heads[i - 1]); }
  // the stock line of review 32 opens at most a quarter of them
  expect(heads.filter((h) => /has answered from .*, and your gift has done its work/.test(h)).length).toBeLessThanOrEqual(4);
});

it('the return gift varies with what was sent and who the friend is', () => {
  const seen = new Set<string>();
  for (const [sc, bg, money] of [['gracchi', 'patrician', 1_000], ['gracchi', 'patrician', 5_000], ['gracchi', 'plebs', 1_000], ['catiline', 'miles', 3_000], ['nero', 'provincial', 5_000]] as const) {
    const s = START(sc, bg); s.player.money = money;
    const c = answerIn(s, 0);
    expect(Number(c.gift)).toBeGreaterThan(0);
    const text = textOf('tie_reply', s, c);
    expect(text).toContain(`worth about ${Number(c.gift)} denarii`);
    seen.add(text.replace(/worth about.*$/, '').replace(/^.*?(a |an )/, ''));
  }
  expect(seen.size).toBeGreaterThanOrEqual(4);
});

it('a soldier or provincial is asked to take the young man in at his camp, never in Rome; a man in Rome is asked in Rome', () => {
  for (const [sc, bg] of [['catiline', 'miles'], ['trajan', 'provincial'], ['social', 'socius'], ['nero', 'provincial']]) {
    const s = START(sc, bg);
    expect(s.player.soldier).toBeTruthy();
    answerIn(s, 1);
    for (let k = 0; k < 4; k++) {
      const c = guestIn(s);
      expect(c.far).toBe('camp');
      const text = textOf('tie_reply', s, c);
      expect(text).toContain('your camp');
      expect(text).not.toMatch(/\b(in|to) Rome\b/);
    }
  }
  const r = START('gracchi', 'patrician');
  answerIn(r, 1);
  const c = guestIn(r);
  expect(c.far).toBe('rome');
  expect(textOf('tie_reply', r, c)).toMatch(/in Rome before the year is out/);
  // the commission to buy in Rome is never asked of a man at his camp
  const m = START('hannibal', 'socius');
  for (let i = 0; i < 20; i++) { const x = answerIn(m, i % 3); expect(x.set).not.toBe('buy'); }
});

function lodged(way: number) {
  const s = START('gracchi', 'patrician');
  answerIn(s, 1);
  const c = guestIn(s);
  const pid = String(c.pid); const friend = String(c.name);
  expect(friend).toBeTruthy();
  const young = String(c.young);
  expect(young).toBeTruthy();
  expect(young).not.toBe(friend);
  expect(young).not.toBe(rulerNow(s, pid));
  expect(youngNames(s, pid, friend)).toContain(young);
  expect(textOf('tie_reply', s, c)).toContain(young);
  EVENTS.tie_reply.options[0].effect(s, c);
  const x = exterus(s, pid, young)!;
  expect(x).toMatchObject({ role: 'guest', at: 'house', of: exterKey(pid, friend), by: s.playerId });
  expect(describeExterus(s, x)).toContain('under your roof');
  // the friend's card on the World tab names him
  expect(describeExterus(s, exterus(s, pid, friend)!)).toContain(young);
  s.flags.tieGuestWay = way;
  const from = s.stats.monthsPlayed;
  let ev: { eventId: string; ctx: Ctx } | undefined;
  for (let i = 0; i < 24 && !ev; i++) {
    s.stats.monthsPlayed++; tieLetterMonthly(s);
    if (s.stats.monthsPlayed - from === TIE_GUEST.home) expect(exterus(s, pid, young)!.at).toBeUndefined();
    ev = s.pending.find((e) => e.eventId === 'tie_guest');
  }
  expect(ev).toBeTruthy();
  expect(s.stats.monthsPlayed - from).toBeLessThanOrEqual(24);
  s.pending = [];
  return { s, c: ev!.ctx, pid, young };
}

it('the young man is named and recorded, and comes back within two years in each of the three ways', () => {
  for (const [way, name] of [[1, 'thanks'], [2, 'envoy'], [3, 'debt']] as const) {
    const { s, c, pid, young } = lodged(way);
    expect(c.way).toBe(name);
    expect(c.young).toBe(young);
    const text = textOf('tie_guest', s, c);
    expect(text).toContain(young);
    const opts = visible('tie_guest', s, c);
    expect(opts.length).toBe(name === 'envoy' ? 3 : 2);
    for (const o of opts) {
      const t = structuredClone(s);
      const y0 = foreignView(t, pid)!.you ?? 0; const m0 = t.player.money; const d0 = player(t).dignitas; const i0 = t.player.influence;
      const hint = String(o.hint!(t, c));
      expect(o.blocked?.(t, c) ?? null).toBeNull();
      o.effect(t, c);
      const dy = (foreignView(t, pid)!.you ?? 0) - y0; const dm = t.player.money - m0; const dd = player(t).dignitas - d0; const di = t.player.influence - i0;
      if (o.label.startsWith('Keep the gift')) { expect([dm, dy]).toEqual([TIE_GUEST.gift, TIE_GUEST.regard]); expect(hint).toContain(`+${TIE_GUEST.gift} denarii`); }
      else if (o.label.startsWith('Dedicate')) expect([dd, dy]).toEqual([1, TIE_GUEST.regard + TIE_GUEST.templeRegard]);
      else if (o.label.startsWith('Speak')) { expect([[TIE_GUEST.speakDig, TIE_GUEST.speakWin], [TIE_GUEST.speakFailDig, TIE_GUEST.speakFail]]).toContainEqual([dd, dy]); expect(hint).toMatch(/Oratory check \d+%/); }
      else if (o.label.startsWith('Work')) expect([di, dy]).toEqual([-TIE_GUEST.influence, TIE_GUEST.influenceRegard]);
      else if (o.label.startsWith('Receive')) expect(dy).toBe(TIE_GUEST.aloof);
      else if (o.label.startsWith('Take the money')) { expect(dm).toBe(TIE_GUEST.debt); expect(TIE_GUEST.debt).toBeGreaterThan(TIE_REPLY.lodge); expect(hint).toContain(`+${TIE_GUEST.debt} denarii`); }
      else if (o.label.startsWith('Send it back')) expect([dd, dy]).toEqual([1, TIE_GUEST.backRegard]);
      else throw new Error(o.label);
      if (dy) expect(hint).toContain(`${dy < 0 ? '−' : '+'}${Math.abs(dy)}`);
      expect(exterus(t, pid, young)!.notes.length).toBeGreaterThan(1);
    }
  }
});

it('one commended to a client writes a cooler letter; one turned away does not write at all', () => {
  const s = START('gracchi', 'patrician');
  answerIn(s, 1);
  const c = guestIn(s);
  const pid = String(c.pid);
  const t = structuredClone(s);
  EVENTS.tie_reply.options[1].effect(s, c);
  expect(exterus(s, pid, String(c.young))!.at).toBeUndefined();
  let ev: { ctx: Ctx } | undefined;
  for (let i = 0; i < 24 && !ev; i++) { s.stats.monthsPlayed++; tieLetterMonthly(s); ev = s.pending.find((e) => e.eventId === 'tie_guest'); }
  expect(ev!.ctx).toMatchObject({ way: 'thanks', warm: 0, gift: TIE_GUEST.coolGift, r: TIE_GUEST.coolRegard });
  expect(textOf('tie_guest', s, ev!.ctx)).toContain('politely and no more');
  EVENTS.tie_reply.options[2].effect(t, c);
  expect(exterus(t, pid, String(c.young))).toBeUndefined();
  expect(describeExterus(t, exterus(t, pid, String(c.name))!)).toContain(`would not take in his sister's son ${c.young}`);
  for (let i = 0; i < 36; i++) { t.stats.monthsPlayed++; tieLetterMonthly(t); }
  expect(t.pending.some((e) => e.eventId === 'tie_guest')).toBe(false);
  // an heir does not hear from the young man his father took in
  const h = START('gracchi', 'patrician');
  answerIn(h, 1);
  const hc = guestIn(h);
  EVENTS.tie_reply.options[0].effect(h, hc);
  exterus(h, String(hc.pid), String(hc.young))!.by = 'someone else';
  for (let i = 0; i < 24; i++) { h.stats.monthsPlayed++; tieLetterMonthly(h); }
  expect(h.pending.some((e) => e.eventId === 'tie_guest')).toBe(false);
});

it('every answer of every kind shows three options, each doing what its hint says', () => {
  const sets: Record<string, string> = { guest: 'old_guest', news: 'old_news', buy: 'old_buy', trader: 'trade_trader', gift: 'soldier_horses', invite: 'kin_invite' };
  for (const [set, ask] of Object.entries(sets)) {
    const s = START('gracchi', 'patrician'); if (set === 'invite') s.month = 5; // the sea is open
    const base = answerIn(s, 0);
    const c: Ctx = { ...base, set, ask, young: 'Numenius' };
    const pid = String(c.pid); const back = Number(c.gift);
    expect(back).toBeGreaterThan(0);
    const opts = visible('tie_reply', s, c);
    expect(opts.length).toBe(3);
    for (const o of EVENTS.tie_reply.options.filter((x) => !opts.includes(x) && !x.last)) expect(o.blocked!(s, c)).toBe('Not this letter');
    for (const o of opts) {
      const t = structuredClone(s);
      const y0 = foreignView(t, pid)!.you ?? 0; const m0 = t.player.money; const d0 = player(t).dignitas; const i0 = t.player.influence; const c0 = t.player.clients; const st0 = t.player.stress;
      const hint = String(o.hint!(t, c));
      expect(o.blocked?.(t, c) ?? null).toBeNull();
      expect(hint).toContain(`+${back} denarii`);
      o.effect(t, c);
      const dy = (foreignView(t, pid)!.you ?? 0) - y0; const dm = t.player.money - m0 - back; const dd = player(t).dignitas - d0; const di = t.player.influence - i0;
      const L = o.label;
      const want: Record<string, () => void> = {
        'Take the young man in for the season.': () => expect([dm, dy]).toEqual([-TIE_REPLY.lodge, TIE_REPLY.lodgeRegard]),
        'Commend him to a client who keeps a decent lodging.': () => expect([dm, dy]).toEqual([0, TIE_REPLY.commendRegard]),
        'Excuse yourself: the house has no room this year.': () => expect([dm, dy]).toEqual([0, TIE_REPLY.refuseRegard]),
        'Carry his warning to the men who should hear it.': () => expect([dd, di, dy]).toEqual([TIE_ASK.newsDig, TIE_ASK.newsInf, TIE_ASK.newsRegard]),
        'Keep his confidence, and thank him for it.': () => expect([dm, dy]).toEqual([0, TIE_ASK.keepRegard]),
        'Trade on the news before it is known.': () => { expect([TIE_ASK.newsGain, -TIE_ASK.newsLoss]).toContain(dm); expect(dy).toBe(0); expect(hint).toMatch(/Stewardship check \d+%/); },
        'Choose it yourself, and haggle hard.': () => { expect([[TIE_ASK.buyFee, TIE_ASK.buyWin], [-TIE_ASK.buyOver, TIE_ASK.buyLoseRegard]]).toContainEqual([dm, dy]); expect(hint).toMatch(/Stewardship check \d+%/); },
        'Hand his list to a dealer and send the goods on.': () => expect([dm, dy]).toEqual([0, TIE_ASK.buyDealer]),
        'Send his money back with your regrets.': () => expect([dm, dy]).toEqual([0, TIE_ASK.buyRefuse]),
        'Take his man as your client and stand by him.': () => expect([t.player.clients - c0, di, dy]).toEqual([1, -TIE_ASK.clientInf, TIE_ASK.clientRegard]),
        'Lend him the price of his first cargo.': () => { expect([[TIE_ASK.loanBack - TIE_ASK.loan, TIE_ASK.loanWin], [-TIE_ASK.loan, TIE_ASK.loanLose]]).toContainEqual([dm, dy]); expect(hint).toContain(`${Math.round(TIE_ASK.loanP * 100)}%`); },
        'Give him a letter to the right men, and no more.': () => expect([dm, dy]).toEqual([0, TIE_ASK.letterRegard]),
        'Keep it, and thank him as it deserves.': () => expect([dd, dy]).toEqual([1, TIE_ASK.keepGiftRegard]),
        'Sell it at market.': () => expect([dm, dy]).toEqual([TIE_ASK.goods, TIE_ASK.sellRegard]),
        'Give it on to a great man, in your own name.': () => expect([di, dy]).toEqual([TIE_ASK.passInf, 0]),
        'Promise to come when your duties allow.': () => expect([dm, dy]).toEqual([0, TIE_ASK.promiseRegard]),
        'Send a freedman with gifts in your place.': () => expect([dm, dy]).toEqual([-TIE_ASK.envoyCost, TIE_ASK.envoyRegard]),
        'Go to him for a season.': () => expect([dm, dy, t.player.stress - st0, di]).toEqual([-TIE_ASK.visitCost, TIE_ASK.visitRegard, TIE_ASK.visitStress, TIE_ASK.visitInf]),
      };
      expect(want[L]).toBeTruthy();
      want[L]();
      if (dy && !/check|%/.test(hint)) expect(hint).toContain(`${dy < 0 ? '−' : '+'}${Math.abs(dy)} (`);
      expect(hint).not.toMatch(/-\d/);
    }
  }
  // a man serving with the legions cannot leave for a season
  const m = START('catiline', 'miles');
  const mc: Ctx = { ...answerIn(m, 1), set: 'invite', ask: 'soldier_invite' };
  expect(EVENTS.tie_reply.options.find((o) => o.label === 'Go to him for a season.')!.blocked!(m, mc)).toMatch(/post/);
});
