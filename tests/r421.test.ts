import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { POWER_DEFS, footingIn, powerExists } from '../src/data/powers';
import { PROVINCES, isRomanIn } from '../src/data/world';
import { EVENTS } from '../src/engine/events';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { DOOR, doorLoan, doorOpen, envoyYear, foreignMonthly, inRomeAlready, loanBack, queueTerms, unheard } from '../src/engine/foreign';
import { HOSPES_REGARD, rollAudience } from '../src/engine/abroad';
import { foreignOf, rulerNow } from '../src/engine/foreignState';
import { protectorMonthly } from '../src/engine/protector';
import { reigningPrinceps } from '../src/engine/court';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const now = (s: GameState): number => s.year * 12 + s.month;
const doors = (s: GameState) => s.pending.filter((p) => p.eventId === 'foreign_door');

/** A senator at home in Rome under Trajan, who is in Rome himself (AD 100). */
function senator(seed: number): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'trajan' });
  s.year = 100; s.month = 3; s.era = 'principate';
  player(s).senator = true;
  s.player.inRome = true; s.player.command = undefined; s.player.soldier = undefined;
  s.pending = [];
  return s;
}

describe('Round 421: a person at the door', () => {
  it('a senator in Rome meets about half the embassies heard without him at his door, never two in a year', () => {
    const s = senator(3);
    expect(doorOpen(s)).toBe(true);
    let met = 0;
    const N = 600;
    for (let i = 0; i < N; i++) {
      delete s.flags.fdoorYear; // as if a fresh year: the door is free
      s.pending = []; delete s.sflags.fenvHeard; delete s.flags.fenvHeardYear;
      unheard(s, POWER_DEFS.armenia, false);
      const d = doors(s);
      if (d.length) { met++; expect(s.sflags.fenvHeard).toBeUndefined(); } else expect(s.sflags.fenvHeard).toContain('Armenia');
    }
    expect(Math.abs(met / N - DOOR.chance)).toBeLessThan(0.07);
    // within one year: at most one at the door, the rest told in December, the one at the door left out of that line
    for (let seed = 1; seed <= 12; seed++) {
      const t = senator(seed);
      t.year = 101;
      const ids = ['parthia', 'armenia', 'bosporus', 'germans', 'sarmatians'];
      for (const id of ids) unheard(t, POWER_DEFS[id], false);
      expect(doors(t).length).toBeLessThanOrEqual(1);
      const atDoor = doors(t)[0]?.ctx.power;
      t.month = 11;
      const line = envoyYear(t);
      for (const id of ids) {
        const d = POWER_DEFS[id];
        const told = line.includes(d.name) || line.includes(d.people.replace(/^the /, ''));
        expect(told, `${id} at the door: ${atDoor}; line: ${line}`).toBe(id !== atDoor);
      }
    }
  });

  it('a year whose only embassy came to the door logs no December line; away from Rome none come to the door', () => {
    let checked = 0;
    for (let seed = 1; seed <= 40 && checked < 5; seed++) {
      const s = senator(seed);
      unheard(s, POWER_DEFS.parthia, false);
      if (!doors(s).length) continue;
      checked++;
      s.month = 11;
      const n = s.log.length;
      expect(envoyYear(s)).toBe('');
      expect(s.log.length).toBe(n);
    }
    expect(checked).toBe(5);
    const away = senator(4);
    away.player.inRome = false;
    expect(doorOpen(away)).toBe(false);
    for (let i = 0; i < 60; i++) { away.year = 100 + i; unheard(away, POWER_DEFS.parthia, false); }
    expect(doors(away).length).toBe(0);
    // nor before AD 14, when the Senate heard them: told as it happens
    const old = senator(5);
    old.year = 10;
    expect(doorOpen(old)).toBe(false);
  });

  it('in the months of play the door comes at most once a year, and its embassy is never told again in December', () => {
    let met = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = senator(seed);
      s.month = 0;
      const perYear = new Map<number, number>();
      for (let i = 0; i < 12 * 8; i++) {
        s.pending = [];
        delete s.flags.fenvAt; // an embassy may come any month
        foreignMonthly(s);
        for (const d of doors(s)) {
          met++;
          perYear.set(s.year, (perYear.get(s.year) ?? 0) + 1);
          const def = POWER_DEFS[String(d.ctx.power)];
          expect(EVENTS.foreign_door.valid!(s, d.ctx)).toBe(true);
          expect(EVENTS.foreign_door.text(s, d.ctx)).toContain(String(d.ctx.name));
          if (s.month < 11) expect(s.sflags.fenvHeard ?? '').not.toContain(def.name);
        }
        s.month = (s.month + 1) % 12;
        if (s.month === 0) s.year++;
      }
      for (const n of perYear.values()) expect(n).toBe(1);
    }
    expect(met).toBeGreaterThan(3);
  });

  it('each answer at the door does what its hint says', () => {
    const s = senator(6);
    const ev = EVENTS.foreign_door;
    expect(DOOR.friendAt).toBe(HOSPES_REGARD);
    const f = foreignOf(s, 'armenia');
    for (let ask = 0; ask < 5; ask++) {
      const c: Record<string, string | number> = { power: 'armenia', name: 'Mithrenes', ask, o: 0 };
      if (ask === 1) c.loan = doorLoan(s, 'armenia');
      f.you = 0; f.attitude = 0; delete f.friend; delete s.sflags.fdoorLoan;
      s.player.influence = 50; s.player.money = 100_000;
      const pc = player(s), dig = pc.dignitas;
      const hint = ev.options[0].hint!(s, c);
      expect(hint).toContain(`their regard for you +${DOOR.grant}`);
      expect(hint).toContain(`at ${DOOR.friendAt} he would offer you guest-friendship (now 0 → ${DOOR.grant})`);
      expect(ev.options[0].blocked!(s, c)).toBeNull();
      const out = ev.options[0].effect(s, c);
      expect(f.you).toBe(DOOR.grant);
      expect(f.friend).toBeUndefined();
      const inf = [DOOR.wordInf, 0, 0, DOOR.letterInf, DOOR.publicanInf][ask];
      const att = [DOOR.att, 0, 0, 0, DOOR.att][ask];
      expect(50 - s.player.influence).toBe(inf);
      expect(f.attitude).toBe(att);
      if (inf) expect(hint).toContain(`Influence −${inf}`);
      if (att) expect(hint).toContain(`their attitude to Rome +${att}`); else expect(hint).not.toContain('attitude');
      if (ask === 1) {
        const n = Number(c.loan);
        expect(hint).toContain(`−${n.toLocaleString('en-US')} denarii now; in ${DOOR.loanMonths} months, 75% they repay ${loanBack(n).toLocaleString('en-US')} denarii`);
        expect(100_000 - s.player.money).toBe(n);
        expect(s.sflags.fdoorLoan).toBe(`armenia|${n}|${now(s) + DOOR.loanMonths}`);
      } else if (ask === 2) {
        expect(hint).toContain(`−${DOOR.lodge.toLocaleString('en-US')} denarii for their keep, dignitas +${DOOR.lodgeDig}`);
        expect(100_000 - s.player.money).toBe(DOOR.lodge);
        expect(pc.dignitas - dig).toBe(DOOR.lodgeDig);
      } else expect(s.player.money).toBe(100_000);
      expect(out).toContain(`their regard for you +${DOOR.grant}`);
    }
    // the guest-friend: when their regard reaches 40, one to a court
    const c = { power: 'armenia', name: 'Mithrenes', ask: 0, o: 0 };
    f.you = 30; delete f.friend;
    expect(ev.options[0].hint!(s, c)).toContain('Mithrenes your guest-friend (their regard for you reaches 45)');
    expect(ev.options[0].effect(s, c)).toContain('Mithrenes of the Armenians is your guest-friend');
    expect(f.friend).toBe('Mithrenes');
    expect(s.player.houseHistory.some((h) => h.includes('guest-friendship was sworn with Mithrenes'))).toBe(true);
    f.you = 30; f.friend = 'Artaces';
    ev.options[0].effect(s, { ...c, name: 'Orontes' });
    expect(f.friend).toBe('Artaces');
    // too little influence or silver bars the request, and says so
    s.player.influence = 0; s.player.money = 0;
    expect(ev.options[0].blocked!(s, c)).toContain(`${DOOR.wordInf} needed`);
    expect(ev.options[0].blocked!(s, { ...c, ask: 2 })).toContain(`${DOOR.lodge.toLocaleString('en-US')} denarii`);
    // the kind word, and the door shut in Caesar's name
    f.you = 0;
    expect(ev.options[1].hint!(s, c)).toBe(`Their regard for you +${DOOR.hear}`);
    ev.options[1].effect(s, c);
    expect(f.you).toBe(DOOR.hear);
    const pr = reigningPrinceps(s)!;
    pr.opinion = 0; f.you = 0;
    expect(ev.options[2].hint!(s, c)).toContain(`Their regard for you −${-DOOR.away}`);
    expect(ev.options[2].hint!(s, c)).toContain(`Caesar's opinion +${DOOR.awayCaesar}`);
    ev.options[2].effect(s, c);
    expect(f.you).toBe(DOOR.away);
    expect(pr.opinion).toBe(DOOR.awayCaesar);
  });

  it('a loan made at the door comes back at the stated odds, with twelve in the hundred', () => {
    const s = senator(8);
    s.player.inRome = false; // no embassy of the month at his door to muddle the count
    let back = 0;
    const N = 300;
    for (let i = 0; i < N; i++) {
      s.sflags.fdoorLoan = `armenia|5000|${now(s)}`;
      const money = s.player.money, n = s.log.length;
      foreignMonthly(s);
      expect(s.sflags.fdoorLoan).toBeUndefined();
      const told = s.log.slice(n).map((l) => l.text).join(' ');
      if (/keep faith/.test(told)) { back++; expect(s.player.money - money).toBe(loanBack(5000)); expect(told).toContain('+5,600 denarii'); } else expect(told).toContain('will not come back');
    }
    expect(Math.abs(back / N - DOOR.loanPay)).toBeLessThan(0.07);
  });
});

describe('Round 421: no embassy beside a king or envoys already in Rome', () => {
  it('Eumenes in Rome in 189 BC: no other embassy of Pergamon is heard or told that month', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 4, scenario: 'hannibal' });
    s.year = -189; s.month = 1;
    for (const x of FOREIGN_NEWS) s.flags[`fn_${x.id}`] = 0; // the dated news is not what we look at
    expect(inRomeAlready(s, 'pergamon')).toBe(false);
    s.month = 2;
    expect(inRomeAlready(s, 'pergamon')).toBe(true);
    expect(inRomeAlready(s, 'rhodes')).toBe(false);
    s.month = 3;
    expect(inRomeAlready(s, 'pergamon')).toBe(true); // not yet told: it comes this month
    s.flags.vis_eumenes = -189;
    expect(inRomeAlready(s, 'pergamon')).toBe(false);
    delete s.flags.vis_eumenes;
    // a month of embassies in February of 189 BC: never Pergamon's
    player(s).senator = true; s.player.inRome = true;
    for (let i = 0; i < 400; i++) {
      s.month = 2; s.pending = [];
      delete s.flags.fenvAt; delete s.flags.fenvYear; delete s.flags.vis_eumenes;
      const n = s.log.length;
      foreignMonthly(s);
      expect(s.pending.some((p) => p.eventId === 'foreign_envoys' && p.ctx.power === 'pergamon')).toBe(false);
      expect(s.log.slice(n).some((l) => /nvoys of/.test(l.text) && /Pergam/.test(l.text))).toBe(false);
    }
    // an embassy already waiting keeps waiting that month, and goes home with the king's own business after three
    s.month = 2;
    s.sflags.fenvWait = 'pergamon|0'; s.flags.fenvWaitAt = now(s);
    s.pending = [];
    foreignMonthly(s);
    expect(s.sflags.fenvWait).toBe('pergamon|0');
    s.flags.fenvWaitAt = now(s) - 3;
    const n = s.log.length;
    foreignMonthly(s);
    expect(s.sflags.fenvWait).toBeUndefined();
    expect(s.log.slice(n).some((l) => /Pergam/.test(l.text) && /nvoys/.test(l.text))).toBe(false);
  });

  it('the Dacians in the Senate house in AD 102: their embassy is not folded into the December line', () => {
    const s = senator(9);
    s.year = 102; s.month = 11;
    expect(inRomeAlready(s, 'dacians')).toBe(true);
    s.sflags.fenvWait = 'dacians|0'; s.flags.fenvWaitAt = now(s) - 3;
    foreignMonthly(s);
    expect(s.sflags.fenvWait).toBeUndefined();
    expect(doors(s).length).toBe(0);
    expect(s.log.some((l) => l.year === 102 && /Dacia/.test(l.text) && /Caesar heard envoys|came to Caesar|audience to envoys|came and went at the palace/.test(l.text))).toBe(false);
  });
});

describe('Round 421: the same words never twice', () => {
  it('four peaces with peoples of cantons in one life never repeat their opening, telling, terms or frame', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 11, scenario: 'catiline' });
    s.year = -58; s.pending = [];
    s.player.command = { province: 'gallia_transalpina', legions: 4, loyalty: 70, untilYear: -50, extorted: 0 } as never;
    const firsts: string[] = [], frames: string[] = [], easy: string[] = [], hard: string[] = [], bodies: string[] = [], opens: number[] = [];
    for (let i = 0; i < 4; i++) {
      queueTerms(s, POWER_DEFS.gauls, 'gallia_transalpina', 1);
      const p = s.pending.pop()!;
      const [first, frame] = EVENTS.foreign_terms.text(s, p.ctx).split('\n\n');
      firsts.push(first); frames.push(frame); opens.push(Number(p.ctx.o));
      const a = JSON.parse(JSON.stringify(s)) as GameState, b = JSON.parse(JSON.stringify(s)) as GameState;
      easy.push(EVENTS.foreign_terms.options[0].effect(a, p.ctx));
      hard.push(EVENTS.foreign_terms.options[1].effect(b, p.ctx));
      bodies.push(EVENTS.foreign_terms.text(s, { ...p.ctx, o: 0 }).split('\n\n')[0]); // the same opening: only the telling differs
    }
    for (const xs of [firsts, frames, easy, hard, bodies, opens.map(String)]) expect(new Set<string>(xs).size, JSON.stringify(xs)).toBe(4);
  });

  it('the King Next Door never comes the same way, or with the same plot, twice running', () => {
    let pair: { power: string; prov: string } | undefined;
    for (const d of Object.values(POWER_DEFS)) {
      if (d.kind !== 'kingdom' || !powerExists(d, -51) || !['client', 'ally'].includes(footingIn(d, -51))) continue;
      const prov = d.borders.find((b) => PROVINCES[b] && isRomanIn(PROVINCES[b], -51));
      if (prov && d.rulers.some((r) => r.from <= -51 && -51 <= r.to)) { pair = { power: d.id, prov }; break; }
    }
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 3, scenario: 'catiline' });
    s.year = -51; s.pending = []; s.world.wars = [];
    s.player.inRome = false;
    s.player.command = { province: pair!.prov, legions: 2, loyalty: 60, untilYear: -50, extorted: 0 } as never;
    let last: Record<string, string | number> | undefined, lastText = '';
    const plots = new Set<number>(), opens = new Set<number>();
    for (let k = 0; k < 10; k++) {
      s.pending = []; delete s.sflags.protCmd;
      for (let i = 0; i < 3000 && !s.pending.length; i++) protectorMonthly(s);
      const p = s.pending.find((x) => x.eventId === 'protector_plea')!;
      expect(p).toBeDefined();
      const text = EVENTS.protector_plea.text(s, p.ctx);
      expect(text).toContain('Kings remember who came');
      expect(text).not.toMatch(/undefined|\bNaN\b/);
      if (last) {
        expect(p.ctx.open).not.toBe(last.open);
        expect(p.ctx.plot).not.toBe(last.plot);
        expect(text.slice(0, 160)).not.toBe(lastText.slice(0, 160));
      }
      plots.add(Number(p.ctx.plot)); opens.add(Number(p.ctx.open));
      last = p.ctx; lastText = text;
    }
    expect(plots.size).toBeGreaterThanOrEqual(4);
    expect(opens.size).toBeGreaterThanOrEqual(4);
    // every plot keeps its answers' numbers, and each ending is told in its own words
    const f = foreignOf(s, pair!.power);
    const wins = new Set<string>();
    for (let plot = 0; plot < 6; plot++) {
      const c = { power: pair!.power, prov: pair!.prov, open: 0, plot };
      expect(EVENTS.protector_plea.options[0].hint!(s, c)).toMatch(/^Martial check \(\d+%\): .*30% chance your enemies charge you with treason.*the legions' loyalty −8/);
      f.you = 0; f.attitude = 0;
      const letter = EVENTS.protector_plea.options[1].effect(s, c);
      expect(f.you).toBe(10); expect(f.attitude).toBe(5);
      wins.add(letter);
    }
    expect(wins.size).toBe(6);
  });

  it('a queen who sends to the governor is a queen, and she', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 3, scenario: 'catiline' });
    s.year = -45;
    expect(rulerNow(s, 'ptolemies')).toBe('Cleopatra VII');
    const t = EVENTS.protector_plea.text(s, { power: 'ptolemies', prov: 'syria', open: 5, plot: 0 });
    expect(t).toContain('Cleopatra VII, queen of Egypt,');
    expect(t).toContain('sent by his mother');
    expect(t).toMatch(/Her own nobles mean to kill her/);
  });

  it('an embassy\'s audiences never repeat the last two settings, and fit the court', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 5, scenario: 'hannibal' });
    const yearWith = (id: string, from: number, to: number) => { for (let y = from; y <= to; y++) { s.year = y; if (rulerNow(s, id)) return y; } return undefined; };
    const run = (id: string, year: number, hostile: boolean) => {
      s.year = year;
      foreignOf(s, id).attitude = hostile ? -50 : 20;
      const seq: number[] = [], texts: string[] = [];
      for (let i = 0; i < 40; i++) {
        const c = { pid: id, w: 0 };
        const o = rollAudience(s, c);
        seq.push(o);
        texts.push(EVENTS.abroad_audience.text(s, { ...c, o }));
      }
      for (let i = 2; i < seq.length; i++) { expect(seq[i]).not.toBe(seq[i - 1]); expect(seq[i]).not.toBe(seq[i - 2]); }
      return { seq, texts };
    };
    const royalYear = yearWith('pergamon', -200, -140)!;
    for (const hostile of [false, true]) {
      const r = run('pergamon', royalYear, hostile);
      expect(new Set(r.seq).size).toBeGreaterThanOrEqual(7);
      expect(r.texts.filter((t) => /road to a hunt/.test(t)).length).toBeLessThan(10);
    }
    const cityYear = yearWith('carthage', -218, -147);
    expect(cityYear).toBeDefined();
    if (cityYear !== undefined) {
      const r = run('carthage', cityYear, false);
      expect(new Set(r.seq).size).toBeGreaterThanOrEqual(4);
      for (const t of r.texts) expect(t).not.toMatch(/hunt|throne|palace/);
    }
    const tribeYear = yearWith('gauls', -218, -52);
    expect(tribeYear).toBeDefined();
    if (tribeYear !== undefined) {
      const r = run('gauls', tribeYear, true);
      expect(new Set(r.seq).size).toBeGreaterThanOrEqual(4);
      for (const t of r.texts) expect(t).not.toMatch(/throne|palace|petitioners|^the /);
    }
    // kept waiting: the summons comes in more than one way
    const w = new Set<number>();
    for (let i = 0; i < 12; i++) w.add(rollAudience(s, { pid: 'pergamon', w: 1 }));
    expect(w.size).toBeGreaterThanOrEqual(2);
  });
});
