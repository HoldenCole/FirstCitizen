// R406: the tie as a thread. The inherited tie abroad (engine/tieAbroad.ts) reaches every house at every start; a court
// that knows the house takes a token letter from a young man; a people with no ruler is written to through its chiefs or
// the guest-friend; chiefs hold no thrones; no guest-friend bears a king's name; hostages keep their own tribe and years;
// and the inherited friend writes in the first months (engine/tieLetter.ts).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import '../src/engine/tieLetter';
import { createNewGame } from '../src/engine/newgame';
import { SCENARIOS } from '../src/data/scenarios';
import { POWER_DEFS } from '../src/data/powers';
import { TIES } from '../src/engine/tieAbroad';
import { HOST_LISTS, hostNames } from '../src/engine/hospites';
import { TOKEN_MAX, TOKEN_MIN, abroadMonthly, letterGift, rulerMid, tokenLetter, tokenRegard } from '../src/engine/abroad';
import { TIE_ASK_REGARD, TIE_GIFT_REGARD, TIE_LIE_REGARD, TIE_WARM_REGARD, tieGift, tieLetterMonthly } from '../src/engine/tieLetter';
import { drawHostage } from '../src/engine/hostage';
import { NAME_POOLS, NAME_TRIBE, POWER_PEOPLE } from '../src/data/hostages';
import { foreignOf, foreignView, rulerNow } from '../src/engine/foreignState';
import { ACTIONS, actionShown, performAction } from '../src/engine/actions';
import { EVENTS } from '../src/engine/events';
import type { Background, GameState } from '../src/engine/types';

const start = (scenario: string, background: Background, seed = 7): GameState =>
  createNewGame({ praenomen: 'Marcus', nomen: 'Aurelius', background, seed, scenario, startAge: 16 } as never);
const bare = (n: string) => n.replace(/ of .*$/, '').replace(/\s+[IVXL]+$/, '').trim().toLowerCase();
const RULERS = new Set(Object.values(POWER_DEFS).flatMap((d) => d.rulers.map((r) => bare(r.name))));

describe('R406: no guest-friend bears a king\'s name', () => {
  it('no name in any guest-friend list is the name of a ruler in data/powers*.ts', () => {
    const bad: string[] = [];
    for (const [id, list] of Object.entries(HOST_LISTS)) for (const [n] of list) if (RULERS.has(bare(n))) bad.push(`${id}: ${n}`);
    expect(bad).toEqual([]);
  });
  it('hostNames never offers a ruler\'s name, for any court in any year, nor does any inherited tie', () => {
    const s = start('gracchi', 'novus');
    const bad = new Set<string>();
    for (let y = -220; y <= 330; y += 2) {
      s.year = y;
      for (const id of Object.keys(POWER_DEFS)) for (const n of hostNames(s, id)) if (RULERS.has(bare(n))) bad.add(`${id} ${y}: ${n}`);
    }
    expect([...bad]).toEqual([]);
    for (const sc of SCENARIOS) for (const bg of sc.backgrounds as Background[]) {
      const g = start(sc.id, bg);
      const t = TIES.find((x) => x.id === g.sflags.tieAbroad);
      const f = t ? g.foreign?.[t.power]?.friend : undefined;
      if (f) expect(RULERS.has(bare(f)), `${sc.id} ${bg}: ${f}`).toBe(false);
    }
  });
});

describe('R406: every house at every start holds a tie', () => {
  it('every noble or trading house opens with a tie, and no soldier with a friend at court (R545e), at a court that stands and is at peace with Rome', () => {
    const none: string[] = [];
    for (const sc of SCENARIOS) for (const bg of sc.backgrounds as Background[]) for (const seed of [1, 7, 23]) {
      const s = start(sc.id, bg, seed);
      // a man freed this morning had no father in law to inherit a guest-friend from (R538e)
      if (bg === 'libertus') { expect(s.sflags.tieAbroad).toBeUndefined(); continue; }
      if (['miles', 'socius', 'provincial'].includes(bg)) { const t = TIES.find((x) => x.id === s.sflags.tieAbroad); if (t) expect(t.plain, `${sc.id} ${bg} ${t.id}`).toBe(true); continue; }
      if (!s.sflags.tieAbroad) none.push(`${sc.id} ${bg} ${seed}`);
    }
    expect(none).toEqual([]);
  });
  it('the ally of 218 BC and the provincial of AD 68 have private friends of their own, and the soldier of 218 BC has none', () => {
    expect(start('hannibal', 'miles').sflags.tieAbroad).toBeUndefined();
    expect(start('hannibal', 'socius').sflags.tieAbroad).toBe('brundisium_alexandria');
    expect(start('nero', 'provincial').sflags.tieAbroad).toBe('batavian_kin');
  });
});

const letter = ACTIONS.find((a) => a.id === 'abroad_letter')!;
const opt = (s: GameState, id: string) => letter.arg!.options(s).find((o) => o.value === id);

describe('R406: a token letter, and a letter where no one rules', () => {
  it('a poor young man known at a court sends a token of 100–500 denarii, for the regard the hint states', () => {
    for (const [sc, bg, money] of [['catiline', 'plebs', 600], ['social', 'socius', 90], ['gracchi', 'miles', 120], ['nero', 'novus', 4_000], ['trajan', 'plebs', 20_000]] as const) {
      const s = start(sc, bg);
      const t = TIES.find((x) => x.id === s.sflags.tieAbroad)!;
      s.player.money = money;
      s.people[s.playerId].senator = false;
      expect(tokenLetter(s, t.power), `${sc} ${bg}`).toBe(true);
      const g = letterGift(s, t.power);
      expect(g).toBeGreaterThanOrEqual(TOKEN_MIN);
      expect(g).toBeLessThanOrEqual(TOKEN_MAX);
      expect(g).toBe(Math.min(TOKEN_MAX, Math.max(TOKEN_MIN, Math.round(money / 10 / 50) * 50)));
      expect(actionShown(s, letter), `${sc} ${bg}`).toBe(true);
      const o = opt(s, t.power)!;
      expect(o.label).toContain(`a token ${g.toLocaleString('en-US')} denarii`);
      const y0 = foreignView(s, t.power)!.you ?? 0;
      const to = Math.min(100, y0 + tokenRegard(s));
      expect(o.detail).toContain(`→ ${to}`);
      if (money < g) { expect(o.disabled).toMatch(/Even a token costs 100 denarii/); continue; }
      expect(o.disabled).toBeFalsy();
      s.pending = []; s.player.actionsLeft = 3;
      const out = performAction(s, 'abroad_letter', t.power);
      expect(out).toContain('in your own hand');
      expect(foreignView(s, t.power)!.you).toBe(to);
      expect(s.player.money).toBeLessThanOrEqual(money - g + Math.floor((g * 0.75) / 5) * 5);
      expect(s.player.money).toBeGreaterThanOrEqual(money - g);
    }
  });
  it('a senator still sends a king\'s gift', () => {
    const s = start('gracchi', 'nobilis');
    const t = TIES.find((x) => x.id === s.sflags.tieAbroad)!;
    s.people[s.playerId].senator = true;
    expect(tokenLetter(s, t.power)).toBe(false);
    expect(letterGift(s, t.power)).toBeGreaterThanOrEqual(2000);
  });
  it('a Gallic tie with no king among the Gauls: the letter goes to the guest-friend for the chiefs, not hidden', () => {
    const s = start('catiline', 'plebs');
    expect(rulerNow(s, 'gauls')).toBeFalsy();
    for (const f of Object.values(s.foreign ?? {})) { delete f.friend; f.you = 0; }
    const g = foreignOf(s, 'gauls');
    g.friend = 'Eporedorix'; g.you = 15;
    s.player.money = 1_000;
    s.people[s.playerId].senator = false;
    expect(actionShown(s, letter)).toBe(true);
    const o = opt(s, 'gauls')!;
    expect(o.label).toContain('Your guest-friend Eporedorix among the Gauls');
    expect(o.detail).toContain('Eporedorix answers in kind');
    s.pending = []; s.player.actionsLeft = 3;
    const out = performAction(s, 'abroad_letter', 'gauls');
    expect(out).toContain('your guest-friend Eporedorix at Bibracte, for the chiefs of the Gauls to hear');
    expect(foreignView(s, 'gauls')!.you).toBe(15 + tokenRegard(s));
    // without a guest-friend, the chiefs read it
    delete g.friend; s.flags.abroadLetter_gauls = -99;
    expect(opt(s, 'gauls')!.label).toContain('The chiefs of the Gauls');
    expect(opt(s, 'gauls')!.detail).toContain('the chiefs answer in kind');
  });
});

describe('R406: chiefs hold no thrones, and titles go lower case mid-sentence', () => {
  it('the high priest is named in lower case mid-sentence, and offers a table; a tribe offers its fires; an empty throne its nobles', () => {
    const s = start('gracchi', 'nobilis');
    expect(rulerMid(s, 'judaea')).toBe(`the high priest ${rulerNow(s, 'judaea')} of Judaea`);
    foreignOf(s, 'judaea').friend = 'Numenius';
    const txt = EVENTS.abroad_refuge.text(s, { pid: 'judaea' });
    expect(txt).toContain('a place at the table of the high priest');
    expect(txt).not.toContain('High priest');
    const c = start('catiline', 'nobilis');
    foreignOf(c, 'germans').friend = 'Catumerus';
    expect(EVENTS.abroad_refuge.text(c, { pid: 'germans' })).toContain('a place at the fires of his people');
    const t = start('trajan', 'nobilis');
    foreignOf(t, 'armenia').friend = 'Megabates';
    const a = EVENTS.abroad_refuge.text(t, { pid: 'armenia' });
    expect(a).toContain('a place among the nobles of Armenia while the throne stands empty');
    expect(a).not.toContain('fires');
  });
  it('a chief who rises is said to lead his people, not to hold a throne; warnings from a tribe vary and name no court', () => {
    const s = start('catiline', 'nobilis');
    const g = foreignOf(s, 'germans');
    g.friend = 'Catumerus';
    s.sflags.abroadNews_germans = '';
    s.pending = [];
    abroadMonthly(s);
    const news = s.log.map((l) => l.text).find((x) => x.startsWith('A letter from Catumerus'))!;
    expect(news).toContain(`${rulerNow(s, 'germans')} leads the Germans now`);
    expect(news).not.toMatch(/throne|Chief /);
    const warns = new Set<string>();
    for (let i = 0; i < 3; i++) {
      g.attitude = -40; abroadMonthly(s);
      g.attitude = 0; abroadMonthly(s);
    }
    for (const l of s.log) if (l.text.startsWith('Catumerus writes from')) warns.add(l.text);
    expect(warns.size).toBe(3);
    for (const w of warns) expect(w).not.toContain('court');
  });
});

describe('R406: hostages keep their own tribe and their own years', () => {
  it('a war with the Germans in 108 BC gives a Cimbrian boy; in AD 15 each name keeps its own tribe', () => {
    const s = start('social', 'nobilis');
    s.year = -108;
    for (let i = 0; i < 30; i++) {
      const c = drawHostage(s, POWER_PEOPLE.germans)!;
      expect(c.adj).toBe('Cimbrian');
      expect(NAME_POOLS.cimbric).toContain(c.name);
    }
    s.year = 15;
    for (let i = 0; i < 60; i++) {
      const c = drawHostage(s, POWER_PEOPLE.germans)!;
      expect(NAME_POOLS.germanic).toContain(c.name);
      expect(c.adj).toBe(NAME_TRIBE[String(c.name)]);
      expect(c.name).not.toBe('Chariovalda'); // a Batavian, of a people inside the frontier
    }
    // the Gauls too: Dumnorix is an Aeduan, Cingetorix a Treveran
    s.year = -55;
    for (let i = 0; i < 30; i++) { const c = drawHostage(s, POWER_PEOPLE.gauls)!; expect(c.adj).toBe(NAME_TRIBE[String(c.name)]); }
  });
});

describe('R406: the inherited friend writes in the first months', () => {
  const ready = (sc: string, bg: Background) => {
    const s = start(sc, bg);
    s.pending = []; s.stats.monthsPlayed = 1; delete s.flags.tieLetterDone; delete s.flags.tieLetterFrom;
    tieLetterMonthly(s);
    const ev = s.pending.find((e) => e.eventId === 'tie_letter')!;
    return { s, ev };
  };
  it('comes once, in a quiet month from the second, with an opening for the kind of tie', () => {
    const { s, ev } = ready('gracchi', 'plebs');
    expect(ev).toBeTruthy();
    expect(s.flags.tieLetterDone).toBe(1);
    const text = EVENTS.tie_letter.text(s, ev.ctx);
    expect(text).toContain(String(ev.ctx.name));
    expect(text).toMatch(/partner|trader|ships|clerk/);
    s.pending = [];
    tieLetterMonthly(s);
    expect(s.pending.length).toBe(0);
    // a boy hears from the friend only once he is sixteen, in his first months as a man
    const b = start('gracchi', 'plebs');
    const pc = b.people[b.playerId];
    pc.birthYear = b.year - 12; pc.birthMonth = b.month;
    b.pending = []; b.stats.monthsPlayed = 1;
    tieLetterMonthly(b);
    expect(b.pending.length).toBe(0);
    b.stats.monthsPlayed = 50; pc.birthYear = b.year - 16;
    tieLetterMonthly(b);
    expect(b.pending.length).toBe(0); // the month he is first seen a man
    b.stats.monthsPlayed = 51;
    tieLetterMonthly(b);
    expect(b.pending.some((e) => e.eventId === 'tie_letter')).toBe(true);
    // an old save of a grown man long after the start: no letter
    const o = start('gracchi', 'plebs');
    o.pending = []; o.stats.monthsPlayed = 200; o.people[o.playerId].birthYear = o.year - 30;
    tieLetterMonthly(o);
    expect(o.pending.length).toBe(0);
    expect(o.flags.tieLetterDone).toBe(1);
    // a soldier's father's friend, a mother's kin: other words
    const m = ready('gracchi', 'miles');
    expect(EVENTS.tie_letter.text(m.s, m.ev.ctx)).toMatch(/soldier|father's old friend/);
    const k = ready('trajan', 'provincial');
    expect(EVENTS.tie_letter.text(k.s, k.ev.ctx)).toMatch(/kinsman|cousin|kin/);
  });
  it('each answer does what its hint says', () => {
    const cases: [number, number][] = [[0, TIE_GIFT_REGARD], [1, TIE_WARM_REGARD], [2, TIE_ASK_REGARD], [3, TIE_LIE_REGARD]];
    for (const [i, d] of cases) {
      const { s, ev } = ready('catiline', 'plebs');
      const pid = String(ev.ctx.pid);
      s.player.money = 2_000;
      const o = EVENTS.tie_letter.options[i];
      const y0 = foreignView(s, pid)!.you ?? 0;
      const hint = String(o.hint!(s, ev.ctx));
      expect(hint).toContain(`${d < 0 ? '−' : '+'}${Math.abs(d)} (${y0} → ${y0 + d})`);
      const cost = tieGift(s);
      if (i === 0) { expect(cost).toBe(200); expect(hint).toContain('Costs 200 denarii'); }
      const out = String(o.effect(s, ev.ctx));
      expect(foreignView(s, pid)!.you).toBe(y0 + d);
      expect(s.player.money).toBe(i === 0 ? 2_000 - cost : 2_000);
      expect(out).toContain(`their regard for you ${d < 0 ? '−' : '+'}${Math.abs(d)}`);
      if (i === 2) expect(out).toMatch(/attitude −?\d+/);
    }
  });
});
