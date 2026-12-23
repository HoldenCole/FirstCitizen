// R431: the people who come back (engine/vicinus.ts, regii.ts, memoria.ts, hostage.ts; ui/world.tsx), built on the
// record of the people your house knows abroad (engine/exteri.ts).
import { idesFell } from './idesFell';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { BOY, TOKEN, TOKEN_CHANCE, VIC_BOY_HOME, VIC_PART_WAIT, VIC_TIE_REGARD, knownGo, neighbours, rollVic, tokenBackDue, vicinusMonthly } from '../src/engine/vicinus';
import { exterKey, exterus, knowExterus } from '../src/engine/exteri';
import { foreignOf, rulerNow } from '../src/engine/foreignState';
import { hostNames } from '../src/engine/hospites';
import { deadDays, memoriaMonthly } from '../src/engine/memoria';
import { raisedKings } from '../src/engine/regii';
import type { GameState } from '../src/engine/types';

type Ctx = Record<string, string | number>;
function governor(year: number, prov: string, seed = 3): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'catiline' } as never);
  s.year = year; s.month = 0; s.pending = [];
  s.world.wars = [];
  s.exteri = {};
  for (const f of Object.values(s.foreign ?? {})) delete f.friend;
  s.player.inRome = false;
  s.player.money = 100_000;
  s.player.command = { province: prov, legions: 2, loyalty: 60, untilYear: year + 2, extorted: 0 } as never;
  return s;
}
/** Run vicinus month by month for n months; the scenes queued. `busy` keeps something in the queue (not cleared). */
function months(s: GameState, n: number, busy = false): { id: string; ctx: Ctx }[] {
  const out: { id: string; ctx: Ctx }[] = [];
  for (let i = 0; i < n; i++) {
    s.stats.monthsPlayed++;
    if (busy) s.pending = [{ eventId: 'busy', ctx: {} }];
    vicinusMonthly(s);
    for (const p of s.pending) if (p.eventId !== 'busy') out.push({ id: p.eventId, ctx: p.ctx });
    s.pending = busy ? [{ eventId: 'busy', ctx: {} }] : [];
    s.month++;
    if (s.month > 11) { s.month = 0; s.year++; }
  }
  if (busy) s.pending = [];
  return out;
}
/** Give every neighbour court of the province a guest-friend of your house, with a note of what passed. */
function friendsAt(s: GameState, prov: string, note = 'lodged his nephew in Rome'): Record<string, string> {
  const out: Record<string, string> = {};
  for (const id of neighbours(s, prov)) {
    const n = hostNames(s, id).find((x) => x !== rulerNow(s, id))!;
    foreignOf(s, id).friend = n;
    knowExterus(s, id, n, 'friend', { note });
    out[id] = n;
  }
  return out;
}
const textOf = (id: string, s: GameState, c: Ctx) => EVENTS[id].text(s, c);

describe('Round 431: the people who come back', () => {
  it('the house\'s guest-friend is the go-between, greeted as a friend with his own opening, and parts as an old friend', () => {
    let met = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = governor(-70, 'gallia_transalpina', seed);
      const friends = friendsAt(s, 'gallia_transalpina');
      vicinusMonthly(s);
      const id = String(s.sflags.vicPower);
      expect(s.sflags.vicName).toBe(friends[id]);
      expect(s.sflags.vicTie).toBe('self');
      // his people's regard counts from the friendship
      expect(foreignOf(s, id).you ?? 0).toBeGreaterThanOrEqual(VIC_TIE_REGARD.friend);
      const ev = months(s, 30).filter((e) => e.id.startsWith('vicinus_'));
      for (const e of ev) {
        met++;
        expect(e.ctx.tie).toBe('self');
        const t = textOf(e.id, s, e.ctx);
        expect(t).toContain(friends[id]);
        expect(t).toMatch(/your guest-friend/);
        expect(t).toContain('lodged his nephew in Rome');
        // the opening shown is one of his own (a friend's), never a stranger's
        expect(t).not.toMatch(/asks to see you alone, without the interpreters|under a green branch: |comes to your tribunal with a dozen kinsmen/);
      }
      // the parting is as between old friends, and his record keeps what passed
      if (ev.length) {
        s.player.command = undefined; s.player.inRome = true;
        const part = months(s, 2).find((e) => e.id === 'vicinus_farewell')!;
        expect(part.ctx.tie).toBe('self');
        expect(textOf('vicinus_farewell', s, part.ctx)).toMatch(/as old friends part/);
        expect(exterus(s, id, friends[id])!.notes.some((n) => /came to your tribunal when you governed/.test(n.t))).toBe(true);
      }
    }
    expect(met).toBeGreaterThan(6);
  });

  it('an heir posted where his father knew a man meets his son; a king\'s kinsman comes for a king', () => {
    const s = governor(-70, 'gallia_transalpina', 5);
    const id = neighbours(s, 'gallia_transalpina')[0];
    const old = hostNames(s, id)[0];
    const x = knowExterus(s, id, old, 'go', { token: true, note: 'broke a guest-token with you when your command ended' });
    x.since = s.year - 35; x.by = 'someone-else';
    for (const o of neighbours(s, 'gallia_transalpina')) if (o !== id) foreignOf(s, o).you = -50; // only his court is likely, not certain
    const k = knownGo(s, id)!;
    expect(k.who.name).toBe(old);
    expect(k.tie).toBe('son');
    // force the court for the test, then name the go-between
    s.sflags.vicProv = ''; delete s.sflags.vicProv;
    for (let seed = 0; seed < 30 && s.sflags.vicPower !== id; seed++) { delete s.sflags.vicProv; delete s.sflags.vicPower; vicinusMonthly(s); }
    expect(s.sflags.vicPower).toBe(id);
    expect(s.sflags.vicTie).toBe('son');
    expect(s.sflags.vicName).not.toBe(old);
    expect(s.sflags.vicOf).toBe(exterKey(id, old));
    const ev = months(s, 30).filter((e) => e.id.startsWith('vicinus_'));
    expect(ev.length).toBeGreaterThan(0);
    const son = exterus(s, id, String(s.sflags.vicName))!;
    expect(son.of).toBe(exterKey(id, old));
    expect(textOf(ev[0].id, s, ev[0].ctx)).toContain(`the son of ${old}`);
    // a king your house knows does not come himself: his kinsman does
    const t = governor(-70, 'gallia_transalpina', 6);
    const kid = neighbours(t, 'gallia_transalpina')[0];
    knowExterus(t, kid, 'King Testus', 'king', { note: 'sent your house a gift' });
    foreignOf(t, kid).friend = 'King Testus';
    expect(knownGo(t, kid)!.tie).toBe('kin');
  });

  it('the parting waits for a quiet month through a long busy spell, and after a few years he writes instead', () => {
    let late = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const s = governor(-70, 'gallia_transalpina', seed);
      months(s, 30);
      if (!s.flags.vicBeats) continue;
      const id = String(s.sflags.vicPower), name = String(s.sflags.vicName);
      s.player.command = undefined; s.player.inRome = true;
      // twenty busy months after the command: the old code let him go after three
      expect(months(s, 20, true).filter((e) => e.id === 'vicinus_farewell')).toEqual([]);
      expect(s.sflags.vicPower).toBe(id);
      const part = months(s, 1).find((e) => e.id === 'vicinus_farewell')!;
      expect(part).toBeDefined();
      expect(part.ctx.late).toBe(1);
      expect(textOf('vicinus_farewell', s, part.ctx)).toMatch(/ago|after your command/);
      expect(exterus(s, id, name)).toBeDefined();
      late++;
      // past VIC_PART_WAIT busy months: a letter, not the scene, and the record keeps it
      const t = governor(-70, 'gallia_transalpina', seed);
      months(t, 30);
      t.player.command = undefined; t.player.inRome = true;
      const ev = months(t, VIC_PART_WAIT + 2, true);
      expect(ev.filter((e) => e.id === 'vicinus_farewell')).toEqual([]);
      expect(t.sflags.vicPower).toBeUndefined();
      expect(t.log.some((l) => /there was never an hour to take leave of you/.test(l.text))).toBe(true);
      expect(exterus(t, id, name)!.notes.some((n) => /wrote his farewell/.test(n.t))).toBe(true);
    }
    expect(late).toBeGreaterThan(3);
  });

  it('the boy taken in is a record under your roof, with his scenes, and goes home at about 18 with a choice', () => {
    const s = governor(-70, 'gallia_transalpina', 2);
    const id = neighbours(s, 'gallia_transalpina')[0];
    const father = hostNames(s, id)[0], boy = hostNames(s, id)[1];
    const c: Ctx = { power: id, name: father, prov: 'gallia_transalpina', ask: 'son', boy, o: 0 };
    s.player.command = { province: 'gallia_transalpina', legions: 2, loyalty: 60, untilYear: -68, extorted: 0 } as never;
    const m0 = s.player.money;
    const r = EVENTS.vicinus_ask.options[0].effect(s, c) as string;
    expect(r).toContain(boy);
    expect(s.player.money).toBe(m0 - 1000);
    const x = exterus(s, id, boy)!;
    expect(x.role).toBe('boy');
    expect(x.at).toBe('house');
    expect(x.born).toBe(s.year - 12);
    expect(x.of).toBe(exterKey(id, father));
    expect(s.sflags.vicBoy).toBe(exterKey(id, boy));
    // his years in your house: a scene or two, then home at 18
    s.player.command = undefined; s.player.inRome = true;
    const seen = months(s, 12 * 7).map((e) => e.id);
    expect(seen).toContain('vicinus_boy_latin');
    expect(seen.some((e) => e === 'vicinus_boy_quarrel' || e === 'vicinus_boy_fever')).toBe(true);
    expect(s.year - x.born!).toBeGreaterThanOrEqual(VIC_BOY_HOME);
    const home = seen.indexOf('vicinus_boy_home');
    expect(home).toBeGreaterThan(-1);
    // the homecoming: gifts, his record goes home, the state clears
    const hc: Ctx = { key: exterKey(id, boy), power: id, name: boy, o: 0 };
    s.sflags.vicBoy = exterKey(id, boy); x.at = 'house';
    const y0 = foreignOf(s, id).you ?? 0;
    const t = EVENTS.vicinus_boy_home.options[0].effect(s, hc) as string;
    expect(t).toMatch(/1,000 denarii/);
    expect(foreignOf(s, id).you).toBe(Math.min(100, y0 + BOY.giftYou));
    expect(x.at).toBeUndefined();
    expect(s.sflags.vicBoy).toBeUndefined();
    expect(x.notes[x.notes.length - 1].t).toMatch(/went home/);
    // keeping him longer moves his going home to 20, once
    s.sflags.vicBoy = exterKey(id, boy); x.at = 'house';
    expect(EVENTS.vicinus_boy_home.options[2].hidden?.(s, hc)).toBe(false);
    EVENTS.vicinus_boy_home.options[2].effect(s, hc);
    expect(s.flags.vicBoyKept).toBe(1);
    expect(EVENTS.vicinus_boy_home.options[2].hidden?.(s, hc)).toBe(true);
  });

  it('the raid hostage is a record, and goes home at the parting', () => {
    const s = governor(-70, 'gallia_transalpina', 2);
    const id = neighbours(s, 'gallia_transalpina')[0];
    vicinusMonthly(s);
    const c: Ctx = { power: String(s.sflags.vicPower), name: String(s.sflags.vicName), prov: 'gallia_transalpina', o: 0 };
    s.flags.vicBeats = 2;
    EVENTS.vicinus_raid.options[1].effect(s, c);
    const k = s.sflags.vicHost!;
    expect(k).toBeDefined();
    const h = s.exteri![k];
    expect(h.role).toBe('hostage');
    expect(h.at).toBe('house');
    s.player.command = undefined; s.player.inRome = true;
    const part = months(s, 2).find((e) => e.id === 'vicinus_farewell')!;
    expect(part.ctx.hostage).toBe(1);
    expect(h.at).toBeUndefined();
    expect(s.sflags.vicHost).toBeUndefined();
    expect(id).toBeDefined();
  });

  it('the token comes back once, in its window, heirs counted; and the boy grown comes back too', () => {
    const s = governor(60, 'germania_inferior', 4);
    s.player.command = undefined; s.player.inRome = true;
    const id = 'germans';
    const name = hostNames(s, id)[0];
    const x = knowExterus(s, id, name, 'go', { token: true, note: 'broke a guest-token with you when your command ended' });
    x.since = s.year - 6;
    expect(tokenBackDue(s, x)).toBe(true);
    let first: { id: string; ctx: Ctx } | undefined;
    let n = 0;
    for (let i = 0; i < 300 && !first; i++) { const ev = months(s, 1).filter((e) => e.id === 'vicinus_token'); if (ev.length) first = ev[0]; }
    expect(first).toBeDefined();
    expect(first!.ctx.key).toBe(exterKey(id, name));
    expect(s.sflags.vicRediit).toContain(exterKey(id, name));
    const txt = textOf('vicinus_token', s, first!.ctx);
    expect(txt).toMatch(/token/);
    expect(txt).toContain(name);
    // an heir does not get him again
    const heir = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId)!;
    s.playerId = heir.id;
    n += months(s, 200).filter((e) => e.id === 'vicinus_token' && e.ctx.key === exterKey(id, name)).length;
    expect(n).toBe(0);
    // each answer does what its hint says: the loan
    const c: Ctx = { ...first!.ctx, ask: 'loan' };
    const m0 = s.player.money, y0 = foreignOf(s, id).you ?? 0;
    expect(EVENTS.vicinus_token.options[0].hint!(s, c)).toContain(`−${TOKEN.loan.toLocaleString('en-US')} denarii`);
    EVENTS.vicinus_token.options[0].effect(s, c);
    expect(s.player.money).toBe(m0 - TOKEN.loan);
    expect(foreignOf(s, id).you).toBe(Math.min(100, y0 + TOKEN.loanYou));
    expect(TOKEN_CHANCE).toBeGreaterThan(0);
    // the boy your house raised, grown and gone home, comes back in his window
    const t = governor(60, 'germania_inferior', 7);
    t.player.command = undefined; t.player.inRome = true;
    const b = knowExterus(t, id, hostNames(t, id)[1], 'boy', { born: t.year - 25 });
    expect(tokenBackDue(t, b)).toBe(true);
    let got = 0;
    for (let i = 0; i < 300 && !got; i++) got = months(t, 1).filter((e) => e.id === 'vicinus_token').length;
    expect(got).toBe(1);
    expect(tokenBackDue(t, { ...b, born: t.year - 19 })).toBe(false); // too soon after he went home
  });

  it('the king your house raised writes to the heir when the head of the house changes, once', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 2, scenario: 'catiline' } as never);
    idesFell(s).year = -20; s.pending = [];
    const king = rulerNow(s, 'mauri');
    expect(king).toBe('Juba II');
    const old = s.playerId;
    knowExterus(s, 'mauri', 'Juba II', 'prince', { at: 'home', note: 'took his throne, and remembers your house warmly' });
    expect(raisedKings(s).map((k) => k.name)).toEqual(['Juba II']);
    const heir = Object.values(s.people).find((p) => p.alive && p.id !== old && p.gender === 'm')!;
    s.sflags.memHead = old;
    s.playerId = heir.id;
    const got: { id: string; ctx: Ctx }[] = [];
    for (let i = 0; i < 8; i++) { s.stats.monthsPlayed++; memoriaMonthly(s); for (const p of s.pending) got.push({ id: p.eventId, ctx: p.ctx }); s.pending = []; }
    const letter = got.find((e) => e.id === 'memoria_heir' && e.ctx.rex === 1)!;
    expect(letter).toBeDefined();
    expect(letter.ctx.name).toBe('King Juba II');
    expect(EVENTS.memoria_heir.valid!(s, letter.ctx)).toBe(true);
    expect(EVENTS.memoria_heir.text(s, letter.ctx)).toMatch(/Juba/);
    expect(s.sflags.memRexHeir).toContain(exterKey('mauri', 'Juba II'));
    // once per king: the next change of head brings no second letter from him
    s.sflags.memHead = heir.id;
    s.playerId = old;
    const again: string[] = [];
    for (let i = 0; i < 8; i++) { s.stats.monthsPlayed++; memoriaMonthly(s); for (const p of s.pending) if (p.ctx.rex) again.push(p.eventId); s.pending = []; }
    expect(again).toEqual([]);
  });

  it('the warm answer names the right dead man, and the king\'s letter shows no change that does not happen', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 2, scenario: 'catiline' } as never);
    const heir = s.people[s.playerId];
    const ids = Object.keys(s.people).filter((k) => k !== heir.id);
    const [a, b, k] = ids.map((i) => s.people[i]);
    heir.fatherId = a.id; a.fatherId = b.id;
    expect(deadDays(s, { dead: a.id })).toBe('your father\'s last days');
    expect(deadDays(s, { dead: b.id })).toBe('your grandfather\'s last days');
    expect(deadDays(s, { dead: k.id })).toMatch(/^the last days of .+, your kinsman$/);
    const pid = Object.keys(s.foreign ?? {})[0];
    const r = EVENTS.memoria_heir.options[1].effect(s, { pid, dead: b.id, name: 'X', kind: 'guest' }) as string;
    expect(r).toContain('your grandfather\'s last days');
    expect(r).not.toContain('your father\'s last days');
    // the raised king's letter at the bounds: no "(100 → 100)", no "+5" that cannot happen
    s.year = -20;
    const c: Ctx = { id: 'juba', pid: 'mauri', kin: '' };
    foreignOf(s, 'mauri').you = 100;
    s.player.command = { province: 'africa', legions: 2, loyalty: 100, untilYear: -18, extorted: 0 } as never;
    const opts = EVENTS.memoria_rex.options;
    for (const o of opts) {
      const h = o.hint?.(s, c) ?? '';
      expect(h).not.toMatch(/100 → 100/);
      expect(h).not.toMatch(/^[;,]|; ,|; $/);
    }
    expect(opts[1].hint!(s, c)).not.toMatch(/loyalty \+5/);
    const out = opts[1].effect(s, c) as string;
    expect(out).not.toMatch(/\+0|loyalty/);
    const kin = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId)!;
    kin.opinion = 100;
    expect(opts[3].hint!(s, { ...c, kin: kin.id })).not.toMatch(/opinion of you \+10/);
  });

  it('the go-between\'s openings never repeat one of the last two of the same beat in a life', () => {
    const fake = [{ text: () => 'a' }, { text: () => 'b' }, { text: () => 'c' }];
    const s = governor(-70, 'gallia_transalpina', 1);
    const seq: number[] = [];
    for (let i = 0; i < 40; i++) seq.push(rollVic(s, 'test_beat', fake, {}));
    for (let i = 2; i < seq.length; i++) { expect(seq[i]).not.toBe(seq[i - 1]); expect(seq[i]).not.toBe(seq[i - 2]); }
    // through the real flow: many commands in one life, strangers each time
    const by: Record<string, number[]> = {};
    for (let cmd = 0; cmd < 14; cmd++) {
      s.player.command = { province: 'gallia_transalpina', legions: 2, loyalty: 60, untilYear: s.year + 2, extorted: 0 } as never;
      s.player.inRome = false;
      for (const e of months(s, 36)) if (e.id.startsWith('vicinus_') && e.id !== 'vicinus_farewell') (by[e.id] ??= []).push(Number(e.ctx.o));
      s.player.command = undefined; s.player.inRome = true;
      months(s, 2);
      s.exteri = {};
      for (const f of Object.values(s.foreign ?? {})) { delete f.friend; delete f.lastAt; }
      s.year = -70; // keep the same world (and forget the courts' last scenes, which count absolute months)
    }
    let checked = 0;
    for (const [id, os] of Object.entries(by)) {
      for (let i = 2; i < os.length; i++) { checked++; expect(os[i], `${id} #${i}`).not.toBe(os[i - 1]); expect(os[i], `${id} #${i}`).not.toBe(os[i - 2]); }
    }
    expect(checked).toBeGreaterThan(5);
  });

  it('the World tab lists the people your house knows abroad, by court, only when there is one', async () => {
    const { KnownAbroad } = await import('../src/ui/world');
    const s = governor(-70, 'gallia_transalpina', 1);
    expect(KnownAbroad({ s })).toBeNull();
    knowExterus(s, 'gauls', 'Cotuatus', 'go', { token: true, note: 'broke a guest-token with you' });
    knowExterus(s, 'gauls', 'Litaviccus', 'boy', { born: s.year - 14, at: 'house', note: 'came to your house at twelve' });
    knowExterus(s, 'numidia', 'Gauda', 'friend', { note: 'swore guest-friendship with you at his court' });
    const text = flat(KnownAbroad({ s }));
    expect(text).toContain('People your house knows abroad');
    for (const n of ['Cotuatus', 'Litaviccus', 'Gauda']) expect(text).toContain(n);
    expect(text).toMatch(/under your roof now/);
    expect(text).toMatch(/broke a guest-token with you/);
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
