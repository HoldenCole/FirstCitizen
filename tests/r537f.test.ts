// Round 537, the family as people, tempers at work in the scenes, moral choices that do not tell their far outcome, and
// the promised scenes (Delphi, the family council, the eulogy, the last screen).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { ACTS, BARS, COLOUR } from '../src/data/natureRules';
import { ACTIONS, performAction } from '../src/engine/actions';
import { addBond } from '../src/engine/bonds';
import { allied, BROKEN, MET, nearLines, nearMonthly, nearScene, PROMISE, WANTS, wantOf } from '../src/engine/coniunx';
import { councilMatter, councilQuarrel, MATTERS } from '../src/engine/domesticum';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { killPerson, marry, playerDies } from '../src/engine/family';
import { highPoints, lifeDeeds } from '../src/engine/highPoints';
import { innerOf, keepInMind, mindOf, tieOf } from '../src/engine/intima';
import { EXTRAS, natureHint, stanceOf, traitMark, views } from '../src/engine/nature';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { ORACLES, pythiaMonthly, pythiaSpeaks } from '../src/engine/pythia';
import { takeDecision } from '../src/engine/decisions';
import { noteJourney } from '../src/engine/iterVitae';
import type { GameState, Person } from '../src/engine/types';
import { player } from '../src/engine/util';
import { foldKey } from '../src/ui/logFold';

function game(traits: string[] = []): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 7, scenario: 'social' });
  const pc = player(s);
  s.pending = []; s.log = [];
  pc.birthYear = s.year - 40; pc.traits = traits; pc.senator = true;
  s.player.money = 100_000; s.player.influence = 30; s.player.inRome = true;
  delete pc.spouseId; pc.childrenIds = [];
  return s;
}
function person(s: GameState, over: Partial<Person>, fam = s.playerFamilyId): Person {
  const p = makePerson(s, { familyId: fam, nomen: over.gender === 'f' ? 'Aelia' : s.families[fam].nomen, gender: over.gender ?? 'm', birthYear: over.birthYear ?? s.year - 25 } as never);
  Object.assign(p, { traits: [], opinion: 20, health: 90, alive: true, familyId: fam, ...over });
  s.people[p.id] = p;
  return p;
}
const house = (s: GameState) => Object.values(s.families).find((f) => !f.isPlayer && f.headId && s.people[f.headId]?.alive)!;
function wife(s: GameState, over: Partial<Person> = {}): Person {
  const w = person(s, { gender: 'f', birthYear: s.year - 24, ...over });
  player(s).spouseId = w.id; w.spouseId = s.playerId;
  return w;
}
function child(s: GameState, gender: 'm' | 'f', years: number, over: Partial<Person> = {}): Person {
  const k = person(s, { gender, birthYear: s.year - years, fatherId: s.playerId, ...over });
  player(s).childrenIds.push(k.id);
  return k;
}
function friend(s: GameState, over: Partial<Person> = {}): Person {
  const p = person(s, { birthYear: s.year - 38, opinion: 60, ...over }, house(s).id);
  addBond(s, 'amicitia', p.id, 'he held your horse at the ford');
  return p;
}
const show = (s: GameState, id: string, ctx: Record<string, string | number> = {}) => { s.pending = [{ eventId: id, ctx }]; };
const months = (s: GameState, n: number, f: (s: GameState) => void) => { for (let i = 0; i < n; i++) { s.stats.monthsPlayed++; f(s); } };

describe('tempers at work', () => {
  it('covers the scenes that matter, and every rule names a real option', () => {
    expect(Object.keys(ACTS).length).toBeGreaterThanOrEqual(40);
    expect(Object.keys(COLOUR).length).toBeGreaterThanOrEqual(40);
    for (const [id, acts] of Object.entries(ACTS)) for (const i of Object.keys(acts)) expect(EVENTS[id]?.options[Number(i)], `${id} ${i}`).toBeTruthy();
    for (const b of BARS) { expect(b.i, b.id).toBeGreaterThan(0); expect(EVENTS[b.id].options[b.i], b.id).toBeTruthy(); }
  });
  it('an honest man cannot take the king\'s gold as lightly as a greedy one', () => {
    const take = (t: string) => { const s = game([t]); s.player.stress = 30; show(s, 'jugurtha_gold'); const hint = EVENTS.jugurtha_gold.options[1].hint!(s, {}); const out = resolveEvent(s, 1); return { s, hint, out }; };
    const good = take('honest'), bad = take('greedy');
    expect(good.hint).toContain('against your nature (Honest): stress +7');
    expect(bad.hint).toContain('in your nature (Greedy): stress −3');
    expect(good.s.player.stress).toBe(37);
    expect(bad.s.player.stress).toBe(27);
    expect(good.out).toContain('where you will not have to look at it');
    expect(good.s.player.money).toBe(bad.s.player.money);
  });
  it('bars a few choices, never the first, and shows which temper is at work', () => {
    const s = game(['craven']);
    show(s, 'grain_riot');
    expect(EVENTS.grain_riot.options[1].blocked!(s, {})).toMatch(/craven/);
    expect(resolveEvent(s, 1)).toMatch(/craven/);
    expect(s.pending).toHaveLength(1);
    expect(traitMark(s, 'grain_riot', 1)).toMatchObject({ name: 'Craven', way: 'bar' });
    expect(traitMark(s, 'grain_riot', 2)).toMatchObject({ way: 'for' });
    expect(traitMark(game(), 'grain_riot', 2)).toBeUndefined();
  });
  it('opens a choice to one temper only, last in the list, hidden and shut to the rest', () => {
    for (const x of EXTRAS) {
      const l = EVENTS[x.id].options.filter((z) => !z.last), o = l[l.length - 1];
      expect(o.label, x.id).toBe(x.label);
      const plain = game();
      expect(o.hidden!(plain, {})).toBe(true);
      expect(o.blocked!(plain, {})).toBeTruthy();
      expect(o.hidden!(game([x.traits[0]]), {})).toBe(false);
      expect(o.hint!(plain, {})).toMatch(/\d/);
    }
    const s = game(['honest']);
    show(s, 'bribe_offer');
    const d = player(s).dignitas;
    resolveEvent(s, 3);
    expect(player(s).dignitas).toBe(d + 4);
  });
  it('tells the scene to this man in a line of its own', () => {
    const plain = EVENTS.omen.text(game(), { v: 0 }), pious = EVENTS.omen.text(game(['pious']), { v: 0 });
    expect(pious.startsWith(plain)).toBe(true);
    expect(pious).toContain('You cover your head');
  });
  it('brings the great choices home to those who care about such things', () => {
    const s = game(); const w = wife(s, { traits: ['honest'] });
    expect(views(s, 'jugurtha_gold', 1)).toHaveLength(1);
    show(s, 'jugurtha_gold');
    expect(EVENTS.jugurtha_gold.options[1].hint!(s, {})).toContain('will care');
    const op = w.opinion;
    resolveEvent(s, 1);
    expect(w.opinion).toBeLessThan(op);
    expect(nearLines(s, w)!.said[0].text).toContain('took Jugurtha\'s gold');
  });
  it('weighs the heavier temper of two', () => {
    expect(stanceOf(['calm', 'generous'], 'cruel')).toEqual({ trait: 'generous', stress: 5 });
    expect(natureHint({ trait: 'brave', stress: -4 })).toBe('in your nature (Brave): stress −4');
  });
});

describe('those nearest to you', () => {
  it('a wedding is lived through: she speaks before it, and tells you what she hopes for on the night', () => {
    const s = game(); const h = house(s); const b = person(s, { gender: 'f', birthYear: s.year - 18 }, h.id);
    marry(s, player(s), b, 5000);
    expect(s.pending.map((p) => p.eventId)).toEqual(['sponsa_loquitur']);
    const ctx = s.pending[0].ctx;
    expect(EVENTS.sponsa_loquitur.text(s, ctx)).toContain('She wants to speak to you');
    const op = b.opinion;
    resolveEvent(s, 0);
    expect(b.opinion).toBe(Math.min(100, op + 8));
    expect(s.pending[0].eventId).toBe('nuptiae_meae');
    const text = EVENTS.nuptiae_meae.text(s, s.pending[0].ctx);
    expect(text).toContain('Talassio');
    resolveEvent(s, 0);
    const m = mindOf(s, b);
    expect(m.told).toBe(1);
    expect(m.by).toBe(s.stats.monthsPlayed + PROMISE);
    expect(text).toContain(wantOf(s, b)!.asks(s, b));
  });
  it('a word kept is remembered, and a word not kept is a quarrel that can be mended', () => {
    const s = game(); const w = wife(s); const m = innerOf(s, w);
    m.want = 'nurse'; m.told = 1; m.since = s.stats.monthsPlayed;
    performAction(s, 'near_promise', w.id);
    const op = w.opinion, cash = s.player.money;
    performAction(s, 'near_grant', w.id);
    expect(w.opinion).toBe(op + MET + 4);
    expect(s.player.money).toBe(cash - WANTS.nurse.give!.cost!);
    expect(mindOf(s, w).had).toEqual(['nurse']);
    expect(nearLines(s, w)!.said.some((x) => x.text.includes('freed her old nurse'))).toBe(true);
    s.pending = []; // the evening after the gift is a scene of its own
    m.want = 'villa'; m.told = 1;
    performAction(s, 'near_promise', w.id);
    const before = w.opinion;
    months(s, PROMISE, nearMonthly);
    expect(w.opinion).toBe(before + BROKEN);
    expect(mindOf(s, w).feud?.about).toBe('the house by the sea');
    expect(nearLines(s, w)!.lines.join(' ')).toContain('quarrel between you');
    s.player.actionsLeft = 3;
    performAction(s, 'near_peace', w.id);
    expect(mindOf(s, w).feud).toBeUndefined();
  });
  it('a wish that only the years can bring comes true of itself', () => {
    const s = game(); const w = wife(s); const m = innerOf(s, w);
    m.want = 'villa'; m.told = 1; m.since = s.stats.monthsPlayed;
    s.player.properties.push({ id: 'pv', type: 'villa', name: '', condition: 90, boughtYear: s.year });
    nearMonthly(s);
    expect(mindOf(s, w).had).toContain('villa');
    expect(s.log.some((l) => l.text.includes('bought a house by the sea'))).toBe(true);
  });
  it('wife, growing child and friend can be talked to, asked and given to; strangers cannot', () => {
    const s = game(); const w = wife(s), k = child(s, 'm', 9), f = friend(s); child(s, 'f', 3);
    expect([w, k, f].map((p) => tieOf(s, p))).toEqual(['wife', 'child', 'friend']);
    const talk = ACTIONS.find((a) => a.id === 'near_talk')!, counsel = ACTIONS.find((a) => a.id === 'near_counsel')!;
    const mother = s.people[s.playerId].motherId!; // R542: she can be talked to as well
    expect(talk.arg!.options(s).map((o) => o.value).sort()).toEqual([w.id, k.id, f.id, mother].sort());
    expect(counsel.arg!.options(s).map((o) => o.value)).not.toContain(k.id);
    for (const p of [w, k, f, s.people[mother]]) { s.player.actionsLeft = 3; s.pending = []; /* R545: the first talks open a scene */ const op = p.opinion; expect(performAction(s, 'near_talk', p.id).length).toBeGreaterThan(20); expect(p.opinion).toBe(op + 3); }
    expect(talk.arg!.options(s).every((o) => !!o.disabled)).toBe(true);
    s.player.actionsLeft = 3; s.pending = [];
    expect(performAction(s, 'near_counsel', w.id)).toContain('"');
    performAction(s, 'near_gift', f.id);
    expect(nearLines(s, f)!.said[0].text).toMatch(/you gave him/);
    expect(allied(s, w)).toBe(false);
  });
  it('every wish has its words, and none throws in any state', () => {
    const s = game(); const w = wife(s), son = child(s, 'm', 18), girl = child(s, 'f', 12), f = friend(s);
    for (const [id, x] of Object.entries(WANTS)) for (const p of x.tie === 'wife' ? [w] : x.tie === 'friend' ? [f] : [son, girl]) {
      expect(x.asks(s, p), id).toMatch(/^".*"$/);
      expect(`${x.page(s, p)} ${x.about} ${x.met}`, id).not.toMatch(/undefined|\$|—| - /);
      x.fits(s, p);
    }
  });
  it('a wish and a quarrel come in place of a chance scene, and only when there is something to say', () => {
    const s = game(); s.stats.monthsPlayed = 200;
    expect(nearScene(s)).toBeUndefined();
    const w = wife(s); const m = innerOf(s, w); m.want = 'letters'; m.since = s.stats.monthsPlayed - 6;
    const ask = nearScene(s)!;
    expect(ask).toMatchObject({ eventId: 'near_asks', ctx: { pid: w.id } });
    show(s, ask.eventId, ask.ctx);
    resolveEvent(s, 3);
    expect(mindOf(s, w).feud).toBeTruthy();
    s.stats.monthsPlayed += 4;
    expect(nearScene(s)).toBeUndefined(); // half a year between two of them
    s.stats.monthsPlayed += 3;
    const row = nearScene(s)!;
    expect(row.eventId).toBe('near_quarrel');
    show(s, row.eventId, row.ctx);
    expect(EVENTS.near_quarrel.text(s, row.ctx)).toContain('the tutor she never had');
    resolveEvent(s, 0);
    expect(mindOf(s, w).feud).toBeUndefined();
  });
  it('prompts you when a child is of an age to marry, once in four years', () => {
    const s = game(); const k = child(s, 'f', 20);
    for (const f of Object.values(s.families)) if (!f.isPlayer) f.relation = 60;
    person(s, { birthYear: s.year - 24 }, house(s).id);
    s.stats.monthsPlayed = 200;
    const ev = nearScene(s)!;
    expect(ev).toMatchObject({ eventId: 'nubilis', ctx: { pid: k.id } });
    expect(EVENTS.nubilis.options[0].hint!(s, ev.ctx)).toMatch(/\d+% they agree/);
    show(s, 'nubilis', ev.ctx);
    expect(resolveEvent(s, 2)).toBeTruthy();
    s.stats.monthsPlayed += 40;
    expect(nearScene(s)).toBeUndefined();
    s.stats.monthsPlayed += 10;
    expect(nearScene(s)?.eventId).toBe('nubilis');
  });
  it('a sworn friend\'s death is a scene of its own, and never a line among others', () => {
    const s = game(); const f = friend(s, { dignitas: 300 });
    s.stats.monthsPlayed += 130;
    keepInMind(s, f, 'bought back his father\'s cup', 14);
    killPerson(s, f, ' of a fever');
    expect(s.pending[0].eventId).toBe('amicus_mortuus');
    const text = EVENTS.amicus_mortuus.text(s, s.pending[0].ctx);
    expect(text).toContain('sworn friend for 10 years');
    expect(text).toContain('he held your horse at the ford');
    expect(text).toContain('you bought back his father\'s cup');
    expect(s.player.houseHistory.at(-1)).toContain('friend of Gaius Vibius for 10 years');
    // two great men die the same month: they may be folded together, the friend may not
    const others = Object.values(s.people).filter((p) => p.alive && p.familyId !== s.playerFamilyId && p.gender === 'm').slice(0, 3);
    for (const p of others) { p.dignitas = 300; killPerson(s, p, ' of a fever'); }
    expect(foldKey(s.log.find((l) => l.text.includes('your friend, has died'))!)).toBeNull();
    resolveEvent(s, 0);
  });
});

describe('moral choices say who will care, not what will come', () => {
  const s = game();
  const hint = (id: string, i: number, c = {}) => { try { return EVENTS[id].options[i].hint!(s, c); } catch { return String(EVENTS[id].options[i].hint); } };
  it.each([['jugurtha_gold', 1], ['jugurtha_gold', 3], ['hospitium_offer', 0], ['youth_love', 0], ['youth_surety', 1], ['salutatio', 0], ['vow_falls_due', 2], ['expositio_dies', 2], ['tie_reply', 0], ['urbs_capta', 1], ['urbs_capta', 2], ['cat_friends', 2], ['qp_books', 0]] as [string, number][])('%s %i', (id, i) => {
    expect(hint(id, i)).not.toMatch(/one day|within two years|5–10 years|if he rises|you will be accused|sends a sign|years on|if Rome ever/i);
  });
  it('still states the odds of an exposed child', () => { expect(String(EVENTS.expositio_dies.options[2].hint)).toContain('FOUND_ODDS'); });
});

describe('the promised scenes', () => {
  it('Delphi gives one line with two meanings, and it comes true one way or the other', () => {
    for (const o of Object.values(ORACLES)) expect(o.fair && o.dark && o.good.says && o.ill.says).toBeTruthy();
    const s = game(); s.player.money = 50_000;
    const out = takeDecision(s, 'delphi');
    expect(out).toContain('The Pythia has spoken');
    expect(s.pending[0].eventId).toBe('pythia_answer');
    const id = String(s.pending[0].ctx.o), text = EVENTS.pythia_answer.text(s, s.pending[0].ctx);
    expect(text).toContain(ORACLES[id].line);
    resolveEvent(s, 0);
    pythiaMonthly(s);
    expect(s.pending).toHaveLength(0);
    // the other thing happens
    s.stats.electionsLost++; player(s).exiled = true; s.player.trial = undefined;
    for (const kid of player(s).childrenIds) s.people[kid].alive = false;
    if (id === 'door') s.stats.electionsWon++;
    pythiaMonthly(s);
    expect(s.pending[0].eventId).toBe('pythia_true');
    expect(EVENTS.pythia_true.text(s, s.pending[0].ctx)).toContain(ORACLES[id].line);
    resolveEvent(s, 0);
    expect(s.sflags.pythia).toBeUndefined();
    expect(ORACLES[pythiaSpeaks(s) && String(s.pending[0].ctx.o)]).not.toBe(ORACLES[id]);
  });
  it('the family council has a complaint in it, drawn from the house', () => {
    const s = game(); const w = wife(s, { opinion: 30 }); child(s, 'm', 18, { praenomen: 'Lucius' }); child(s, 'm', 16, { praenomen: 'Titus' });
    takeDecision(s, 'family_council');
    expect(s.pending[0].eventId).toBe('council_quarrel');
    const first = String(s.pending[0].ctx.kind);
    for (let i = 0; i < 3; i++) { const t = JSON.parse(JSON.stringify(s)) as GameState; expect(optionLabel(t, EVENTS.council_quarrel.options[i], t.pending[0].ctx).length).toBeGreaterThan(8); expect(EVENTS.council_quarrel.options[i].hint!(t, t.pending[0].ctx)).toBeTruthy(); expect(resolveEvent(t, i)).toBeTruthy(); }
    s.pending = [];
    councilQuarrel(s);
    expect(s.pending[0].ctx.kind).not.toBe(first); // not the same quarrel two years running
    innerOf(s, w).feud = { at: 0, about: 'the old nurse, who died a slave' };
    expect(councilMatter(s)!.kind).toBe('feud');
  });
  it('every matter of the council reads whole', () => {
    const s = game(); s.player.money = -100;
    const w = wife(s), a = child(s, 'm', 24), m = person(s, { gender: 'f', birthYear: s.year - 60 });
    child(s, 'm', 18); player(s).motherId = m.id; innerOf(s, w).feud = { at: 0, about: 'her brother' }; Object.assign(innerOf(s, a), { want: 'purse', told: 1 });
    for (const [k, x] of Object.entries(MATTERS)) {
      const who = x.find(s);
      expect(who, k).toBeTruthy();
      const text = `${x.text(s, who![0], who![1])} ${x.answers(who![0], who![1]).map((y) => `${y.label} ${y.hint}`).join(' ')}`;
      expect(text, k).not.toMatch(/undefined|NaN|—/);
    }
  });
  it('the eulogy tells the wars, the exile and the friends, and not only the offices', () => {
    const s = game(); child(s, 'm', 22); const f = friend(s, { dignitas: 200 });
    s.provinces = { ...(s.provinces ?? {}), hispania_ulterior: { ...(s.provinces?.hispania_ulterior ?? {}), battles: [{ year: s.year - 5, won: true, enemy: 'the Lusitanians', at: 0.5 }, { year: s.year - 4, won: true, enemy: 'the Lusitanians', at: 0.6 }] } } as never;
    noteJourney(s, 'Massilia', 'exile');
    const told = lifeDeeds(s).join('; ');
    expect(told).toContain('he beat the Lusitanians');
    expect(told).toContain('driven from Rome');
    expect(told).toContain('called him friend');
    playerDies(s, 'of a fever');
    const ev = s.pending.find((p) => p.eventId === 'succession')!;
    const text = EVENTS.succession.text(s, ev.ctx);
    expect(text).toContain('he beat the Lusitanians');
    expect(text).toContain('called him friend');
    expect(f.alive).toBe(true);
  });
  it('the last screen keeps the triumph and the exile, however long the house went on', () => {
    const s = game();
    s.player.houseHistory = ['120 BC: the house was founded.', '110 BC: C. Vibius celebrated a triumph.', '108 BC: C. Vibius went into exile at Massilia.', ...Array.from({ length: 40 }, (_x, i) => `${100 - i} BC: C. Vibius returned from service as legate in Italia.`), '50 BC: death of Gaius Vibius, aged 70.'];
    const l = highPoints(s);
    expect(l).toHaveLength(14);
    expect(l[0]).toContain('founded');
    expect(l.join(' ')).toContain('triumph');
    expect(l.join(' ')).toContain('exile');
    expect(l.at(-1)).toContain('death of');
  });
});
