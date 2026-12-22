// The Senate's day (R543): the agenda of each age, who comes, who is asked, what is said about the matter in hand, and
// the man who goes for the player.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { DECREES, LAWS } from '../src/data/laws';
import { DECREE_WORDS, LAW_WORDS } from '../src/data/curiaLaws';
import { LATE_REPUBLIC, MIDDLE_REPUBLIC } from '../src/data/curiaMatters';
import { CHRISTIAN_SENATE, EARLY_EMPIRE, LATE_EMPIRE } from '../src/data/curiaMattersEmpire';
import { PRODIGIA_COMMON, PRODIGIA_IMPERIAL, PRODIGIA_LIVY, PRODIGIA_OBSEQUENS } from '../src/data/prodigia';
import { MATTERS, askingOrder, inHouse, isDated, lineFor, mattersNow, nextMatter, notAsked, prodigyOf, remitOf, seatHouse, sendRound, tooFew } from '../src/engine/curiaDay';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { attackerOf, chargesOf, lacessitMonthly, pointOdds } from '../src/engine/lacessit';
import { makeDecreeMotion, openDebate, projectedVotes, resolveMotion, senateSize } from '../src/engine/senate';
import { TOLD_MAX } from '../src/engine/told';
import { player } from '../src/engine/util';
import type { GameState, Motion } from '../src/engine/types';

const ERAS = { middle: MIDDLE_REPUBLIC, late: LATE_REPUBLIC, early: EARLY_EMPIRE, third: LATE_EMPIRE, christian: CHRISTIAN_SENATE };
const SC: [string, number][] = [['hannibal', -215], ['gracchi', -130], ['social', -70], ['nero', 5], ['trajan', 100], ['decius', 205], ['constantine', 330]];

function game(scenario: string, year: number, rank = 2): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 543, scenario } as never);
  s.year = year; s.month = 5; s.pending = [];
  const pc = player(s);
  pc.senator = true; pc.exiled = false; pc.birthYear = year - 45; s.player.inRome = true; pc.currentOffice = undefined;
  s.magistrates = Object.fromEntries(Object.entries(s.magistrates).map(([k, v]) => [k, (v ?? []).filter((id: string) => id !== pc.id)])) as never;
  pc.offices = ['quaestor', ...(rank > 2 ? ['praetor'] : []), ...(rank > 3 ? ['consul'] : [])].map((office, i) => ({ office, year: year - 9 + i * 3 })) as never;
  return s;
}
const mover = (s: GameState) => Object.values(s.people).find((p) => p.senator && p.alive && p.gender === 'm' && p.id !== s.playerId && p.id !== s.princepsId)!;
function put(s: GameState, id: string): Motion {
  const m = makeDecreeMotion(s, id, mover(s));
  s.senate.motion = m;
  openDebate(s, m);
  return m;
}

describe('the agenda', () => {
  it('has fifteen kinds of business or more in every age, and lists the memory can hold', () => {
    for (const [era, list] of Object.entries(ERAS)) {
      expect(list.length, era).toBeGreaterThanOrEqual(15);
      for (const own of [true, false]) expect(list.filter((m) => isDated(m) === own).length, `${era} ${own}`).toBeLessThanOrEqual(TOLD_MAX);
    }
    for (const l of [PRODIGIA_LIVY, PRODIGIA_OBSEQUENS, PRODIGIA_IMPERIAL, PRODIGIA_COMMON]) expect(l.length).toBeLessThanOrEqual(TOLD_MAX);
    expect(new Set(MATTERS.map((m) => m.key)).size).toBe(MATTERS.length);
  });
  it('gives every matter, law and decree its own words, and never repeats one', () => {
    const all: string[] = [];
    const take = (id: string, w: { yes: string[]; no: string[]; dodge: string[] }) => {
      expect(w.yes.length, id).toBeGreaterThan(0); expect(w.dodge.length, id).toBeGreaterThan(0);
      all.push(...w.yes, ...w.no, ...w.dodge);
    };
    for (const m of MATTERS) take(m.key, m);
    for (const id of Object.keys(LAWS)) take(id, LAW_WORDS[id]);
    const own = new Set(MATTERS.map((m) => m.key));
    for (const id of Object.keys(DECREES)) if (!own.has(id)) take(id, DECREE_WORDS[id]);
    expect(all.filter((t, i) => all.indexOf(t) !== i)).toEqual([]);
    expect(all.filter((t) => /\s[-–—]\s|"|undefined/.test(t))).toEqual([]);
  });
  it('puts only business of the year before the House, in every year', () => {
    for (const [sc, from, to] of [['hannibal', -218, -134], ['social', -133, -31], ['nero', -27, 192], ['decius', 193, 420]] as const) {
      const s = game(sc, from);
      for (let y = from; y <= to; y++) {
        s.year = y;
        for (const mo of [0, 2, 6, 10]) {
          s.month = mo;
          const list = mattersNow(s);
          expect(list.length, `${y}`).toBeGreaterThan(0);
          for (const m of list) expect(m.years.some(([f, t]) => y >= f && y <= t), `${m.key} ${y}`).toBe(true);
        }
      }
    }
  });
  it('comes to nearly every matter once before it comes to any twice', () => {
    const s = game('trajan', 97);
    const seen: string[] = [];
    for (let i = 0; i < 14; i++) { s.stats.monthsPlayed++; s.month = (i * 5) % 12; s.year++; const b = nextMatter(s)!; expect(b.params.effects).toBeTruthy(); seen.push(b.id); }
    expect(new Set(seen).size).toBe(14);
  });
  it('tells each prodigy in its own year only, and once', () => {
    const s = game('hannibal', PRODIGIA_LIVY[0][0] as number);
    const a = prodigyOf(s);
    expect(PRODIGIA_LIVY.some((l) => l[0] === s.year && l[2] === a)).toBe(true);
    const heard = [a];
    for (let i = 0; i < 8; i++) { s.stats.monthsPlayed++; heard.push(prodigyOf(s)); }
    expect(new Set(heard).size).toBe(heard.length);
  });
  it('says what is left to the House in each age', () => {
    expect(remitOf(game('nero', 20)).gone).toMatch(/Caesar/);
    expect(new Set(SC.map(([sc, y]) => remitOf(game(sc, y)).still)).size).toBeGreaterThanOrEqual(5);
  });
});

describe('who comes', () => {
  it('is never the whole House, and differs from month to month', () => {
    for (const [sc, y] of SC) {
      const s = game(sc, y), seen = new Set<number>();
      const all = s.senate.seats.optimates + s.senate.seats.moderates + s.senate.seats.populares;
      for (let mo = 0; mo < 12; mo++) {
        s.month = mo; s.stats.monthsPlayed++;
        const m = put(s, 'temple');
        expect(m.day!.present).toBeLessThan(all); expect(m.day!.present).toBeGreaterThan(all * 0.12);
        expect(m.day!.why).toBeTruthy();
        seen.add(m.day!.present);
      }
      expect(seen.size, sc).toBeGreaterThan(6);
      expect(senateSize(s)).toBeGreaterThanOrEqual(300);
    }
  });
  it('counts the vote among those present and never turns it round', () => {
    const m = { route: 'senate', day: { present: 211, why: '', asked: 'early' } } as Motion;
    for (let yes = 0; yes <= 600; yes++) {
      const [y, n] = inHouse(m, [yes, 600 - yes]);
      expect(y + n).toBe(211);
      expect(y > n).toBe(yes > 300);
    }
  });
  it('holds over a vote that needs more men than have come, unless they are fetched', () => {
    const find = () => { for (let k = 0; k < 400; k++) { const s = game('hannibal', -186); s.stats.monthsPlayed += k; s.month = 8; const m = put(s, 'a_bacchic'); if (tooFew(m)) return s; } return undefined; };
    const s = find();
    if (s) {
      const t = structuredClone(s);
      t.player.influence = 20; sendRound(t);
      expect(tooFew(t.senate.motion)).toBe(false); expect(t.player.influence).toBe(16);
      expect(resolveMotion(s)).toBe(false);
      expect(s.log.some((l) => /held over/.test(l.text))).toBe(true);
    }
    const g = game('hannibal', -186), m = put(g, 'a_bacchic');
    expect(m.day!.need).toBe(100);
    m.day!.present = 88; expect(tooFew(m)).toBe(true);
  });
});

describe('the order of asking', () => {
  it('asks the first man of the House first until Sulla, and the consuls-designate after him', () => {
    for (const [sc, y, want] of [['gracchi', -130, 'the princeps senatus'], ['social', -70, 'the consuls-designate']] as const) {
      const s = game(sc, y), men = Object.values(s.people).filter((p) => p.senator && p.alive && p.gender === 'm' && !p.currentOffice && p.id !== s.playerId);
      s.senate.princepsSenatus = men[0].id;
      s.electedNext = { ...(s.electedNext ?? {}), consul: [men[1].id, men[2].id] } as never;
      expect(askingOrder(s)[0].name).toBe(want);
    }
  });
  it('always reaches a consular, and often not a man at the back, who may still vote', () => {
    const asked = (rank: number) => { let n = 0; for (let k = 0; k < 60; k++) { const s = game('social', -70, rank); s.stats.monthsPlayed += k; if (!notAsked(s, put(s, 'temple'))) n++; } return n; };
    expect(asked(4)).toBe(60);
    const praetorian = asked(3), back = asked(2);
    expect(praetorian).toBeGreaterThan(back); expect(back).toBeGreaterThan(5); expect(back).toBeLessThan(55);
  });
  it('lets a magistrate and the mover speak when they like', () => {
    const s = game('social', -70); player(s).currentOffice = 'tribune_plebs';
    expect(put(s, 'temple').day!.asked).toBe('free');
    const t = game('social', -70), m = makeDecreeMotion(t, 'temple', player(t));
    seatHouse(t, m); expect(m.day!.asked).toBe('free');
  });
});

describe('what is said', () => {
  it('is about the matter in hand', () => {
    for (const [sc, y] of SC) {
      const s = game(sc, y);
      for (const x of mattersNow(s)) {
        s.stats.monthsPlayed++;
        const m = put(s, x.key), words = [...x.yes, ...x.no, ...x.dodge];
        const lines = m.debate!.map((d) => d.line);
        expect(new Set(lines).size, x.key).toBe(lines.length);
        expect(lines.some((l) => words.some((w) => l.startsWith(w))), x.key).toBe(true);
      }
    }
    expect(readFileSync(new URL('../src/engine/senate.ts', import.meta.url), 'utf8')).not.toMatch(/Let us be practical men/);
  });
  it('runs out rather than repeats itself', () => {
    const s = game('social', -70), m = put(s, 'temple');
    const said: string[] = [];
    for (;;) { const l = lineFor(s, m, 'yes', said); if (!l) break; expect(said).not.toContain(l); said.push(l); }
    expect(said.length).toBeLessThanOrEqual(DECREE_WORDS.temple.yes.length);
  });
});

describe('the man who goes for the player', () => {
  function attacked(own: boolean): GameState {
    const s = game('social', -70, 3);
    const p = Object.values(s.people).find((x) => x.senator && x.alive && x.gender === 'm' && x.familyId !== s.playerFamilyId && x.id !== s.princepsId && x.faction === 'populares')!;
    p.opinion = -60;
    const m = makeDecreeMotion(s, own ? 'triumph' : 'temple', own ? player(s) : mover(s));
    s.senate.motion = m; openDebate(s, m);
    if (own) m.debate = [{ speakerId: p.id, stance: 'against', line: 'x', moved: 0 }];
    s.sflags.curiaClash = `${p.id}|-75|1|An older matter`;
    for (let k = 0; k < 400 && !s.pending.length; k++) lacessitMonthly(s);
    return s;
  }
  it('comes, speaks to the motion or to something true, and shows the odds of every reply', () => {
    for (const own of [true, false]) {
      const s = attacked(own), q = s.pending[0];
      expect(q.eventId).toBe('curia_lacessit');
      const ev = EVENTS.curia_lacessit, text = ev.text(s, q.ctx);
      expect(text).not.toMatch(/NAME|undefined/); expect(text).toMatch(/you had the better of him/);
      if (own) expect(DECREE_WORDS.triumph.no.some((l) => text.includes(l))).toBe(true);
      else expect([...chargesOf(s), 'plain']).toContain(q.ctx.charge);
      ev.options.forEach((o) => { if (!o.hidden?.(s, q.ctx)) { expect(optionLabel(s, o, q.ctx)).toBeTruthy(); expect(o.hint!(s, q.ctx)).toMatch(/\d/); } });
      expect(ev.options[0].hint!(s, q.ctx)).toContain(`${Math.round(pointOdds(s) * 100)}%`);
      expect(!!ev.options[3].blocked!(s, q.ctx)).toBe(own);
    }
  });
  it('is remembered: by him, by his house, and at the next attack; and there are never more than two in a debate', () => {
    for (let k = 1; k < 60; k++) for (const i of [0, 1, 2]) {
      const s = attacked(false), aid = String(s.pending[0].ctx.aid), before = projectedVotes(s, s.senate.motion!);
      s.rng = k * 7919;
      delete s.sflags.curiaClash;
      let n = 0;
      while (s.pending.length) { resolveEvent(s, i); n++; }
      expect(n).toBeLessThanOrEqual(2);
      expect(projectedVotes(s, s.senate.motion!)).not.toEqual(before);
      if (i < 2) expect(s.sflags.curiaClash.split('|')[0]).toBe(aid);
    }
  });
  it('never brings on a bound man, a kinsman or Caesar', () => {
    const s = game('trajan', 100);
    for (let k = 0; k < 40; k++) { const p = attackerOf(s, put(s, 'temple')); if (p) { expect(p.id).not.toBe(s.princepsId); expect(p.familyId).not.toBe(s.playerFamilyId); } }
  });
});
