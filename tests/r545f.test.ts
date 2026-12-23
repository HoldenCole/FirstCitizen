// Round 545, part F: voices that belong to one man, a house with secrets of its own, and a life that has a shape.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { ASKS, TOPICS } from '../src/data/talk';
import { RES_AEMULI, RES_AMICI } from '../src/data/resAmici';
import { RES_PATRONI } from '../src/data/resPatroni';
import { NATURE_WAYS } from '../src/data/natureWords';
import { voiceScenes } from '../src/data/voices';
import { createNewGame } from '../src/engine/newgame';
import { NOTE_EVERY } from '../src/engine/nature';
import { ownOf, RES_ALL, resMeets, resOf, wasOf } from '../src/engine/res';
import { openTalk } from '../src/engine/sermo';
import { ARCANA } from '../src/data/arcana';
import { GRAVE, MEDIUM, RUINS, type Grave, type Told0 } from '../src/data/vitae';
import { playerDies } from '../src/engine/family';
import { BELT, COOKSHOP, TENT_LIVES } from '../src/data/tentLives';
import { arcScene, arcOf } from '../src/engine/sui';
import { CAMP_MOST } from '../src/engine/soldier';
import { RETOLD } from '../src/data/retold';
import { HEIR_ORDER, HEIR_SCENES, type HeirTold } from '../src/data/heres';
import { SESSIONS, type SatWith, type SessionKind } from '../src/data/sessions';
import { heirScene } from '../src/engine/heres';
import { uxorDue, UXOR_FROM } from '../src/engine/libertusUxor';
import { performAction } from '../src/engine/actions';
import { retoldText } from '../src/engine/retold';
import { highPoints } from '../src/engine/highPoints';
import { arcBegins, HOUSE_SECRETS, MOST } from '../src/engine/sui';
import { stopped, type Beat } from '../src/engine/scenae';
import { falls, mediumScene } from '../src/engine/vitaeState';
import type { GameState, Person } from '../src/engine/types';
import { build, type Recipe } from './fixtures/eventStates';

const RECIPES = JSON.parse(readFileSync(new URL('./fixtures/allEvents.json', import.meta.url), 'utf8')) as Recipe[];
const recipe = (id: string): GameState => build(RECIPES.find((r) => r.id === id)!);
const game = (over: Record<string, unknown> = {}): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 11, scenario: 'catiline', ...over } as Parameters<typeof createNewGame>[0]); s.pending = []; return s; };
const men = (s: GameState): Person[] => Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && s.year - p.birthYear > 50 && !voiceScenes(p).length && p.id !== s.princepsId);
const quiet = (s: GameState): void => { s.pending = []; for (const p of men(s)) s.families[p.familyId].relation = 0; };

/** Whole sentences, quotes in pairs, no dash for ornament, no loose ends of a template. */
export function clean(t: string): void {
  expect(t, t).not.toMatch(/[—–]| - |\$\{|undefined|NaN|\[object|\b(the|a|an|of|to|and|his|her|in|is|was|for|with|on|at|by)\s+\1\b/i);
  expect(t.trim(), t).toMatch(/[.!?"]$/);
  expect((t.match(/"/g) ?? []).length % 2, t).toBe(0);
}

describe('each man has one matter', () => {
  it('there are enough of them, each with a beginning, a middle and an end', () => {
    expect(RES_PATRONI.length).toBeGreaterThanOrEqual(12);
    expect(RES_AEMULI.length).toBeGreaterThanOrEqual(6);
    expect(RES_AMICI.length).toBeGreaterThanOrEqual(6);
    expect(new Set(RES_ALL.map((r) => r.id)).size).toBe(RES_ALL.length);
    for (const r of RES_ALL) {
      expect(r.stages.length, r.id).toBeGreaterThanOrEqual(3);
      for (const st of r.stages) {
        if (st.topic) { expect(TOPICS.some((t) => t.id === st.topic), st.topic).toBe(true); continue; }
        if (st.ask) expect(ASKS.some((a) => a.id === st.ask), st.ask).toBe(true);
        for (const did of ['', '000', '111', '222', 'aaa', 'b1c', '0a2']) {
          const w = wasOf({ praenomen: 'Gaius', nomen: 'Vibius', cognomen: 'Rufus', gender: 'm' } as Person, did);
          clean(st.open!(w));
          const l = st.ans!(w);
          expect(l.length).toBe(3);
          for (const [you, he] of l) { clean(you); clean(he); }
        }
      }
      r.aside.forEach(clean);
    }
  });
  it('is dealt at the first talk, kept, and told to its end over years', () => {
    const s = game({ scenario: 'gracchi' }); quiet(s);
    const p = men(s).find((x) => !x.hist)!;
    p.opinion = 20;
    const seen: string[] = [];
    for (let k = 0; k < 24 && (ownOf(s, p.id)?.stage ?? 0) < 3; k++) {
      s.pending = []; s.stats.monthsPlayed += 5;
      if (!openTalk(s, p.id, 'call')) continue;
      const c = s.pending[0].ctx;
      if (c.src === 'o') seen.push(`${c.key}${c.i}@${s.stats.monthsPlayed}`);
      else expect(TOPICS[Number(c.i)]?.id ?? '', 'no other man\'s matter').not.toMatch(/^a_/);
      expect(EVENTS.sermo.text(s, c).length).toBeGreaterThan(60);
      resolveEvent(s, k % 3); if (s.pending.length) resolveEvent(s, k % 3);
    }
    const own = ownOf(s, p.id)!;
    expect(own.stage).toBe(own.res.stages.length);
    expect(seen.map((x) => x.split('@')[0])).toEqual([0, 1, 2].map((n) => `${own.res.id}${n}`));
    const at = seen.map((x) => Number(x.split('@')[1]));
    expect(at[1] - at[0]).toBeGreaterThanOrEqual(9);
  });
  it('no two men have the same, nor does the next man of the next game', () => {
    const s = game({ scenario: 'gracchi', heard: {} });
    const l = men(s).slice(0, 9).map((p) => resOf(s, p)!.res.id);
    expect(new Set(l).size).toBe(l.length);
    const t = game({ scenario: 'gracchi', seed: 77, heard: s.heard });
    const next = resOf(t, men(t)[0])!.res.id;
    expect(l).not.toContain(next);
    const u = game({ scenario: 'gracchi' });
    expect(resOf(u, men(u)[0])!.res.id).toBe(resOf(game({ scenario: 'gracchi' }), men(u)[0])!.res.id); // no dice
  });
  it('a friend comes with his, and is not kept to the hearth of a great man', () => {
    const s = game(); quiet(s);
    const p = men(s)[0];
    s.player.friends = [p.id]; p.opinion = 60; s.stats.monthsPlayed = 41;
    const x = resMeets(s)!;
    expect(x.ctx).toMatchObject({ pid: p.id, src: 'o', kind: 'meet', i: 0 });
    expect(RES_AMICI.some((r) => r.id === x.ctx.key)).toBe(true);
    s.pending = [x]; resolveEvent(s, 0);
    s.stats.monthsPlayed += 5;
    expect(resMeets(s)).toBeUndefined();
    s.stats.monthsPlayed += 12;
    const y = resMeets(s);
    expect(y?.ctx.pid === p.id && y.ctx.i === 1).toBe(true);
  });
});

describe('the workings of talk', () => {
  it('his opinion is not shown before you have spoken, and stands in the details', () => {
    const s = game(); quiet(s);
    const p = men(s)[0];
    openTalk(s, p.id, 'call');
    const c = s.pending[0].ctx, o = EVENTS.sermo.options;
    for (const i of [0, 1, 2]) { expect(o[i].hint!(s, c)).not.toMatch(/opinion/i); expect(o[i].details!(s, c)).toMatch(/^His opinion/); }
    s.flags.talkShown = 1;
    expect(o[0].hint!(s, c)).toMatch(/^His opinion/);
    delete s.flags.talkShown;
    let out = resolveEvent(s, 0); if (s.pending.length) out = resolveEvent(s, 0);
    expect(out).toMatch(/opinion/);
  });
});

describe('what he says of himself', () => {
  it('comes once a year at the most, in other words each time, and never beside the dead', () => {
    const s = recipe('friend_loan');
    const said = (): boolean => { const t = recipe('friend_loan'); Object.assign(t.flags, s.flags); t.stats.monthsPlayed = s.stats.monthsPlayed; t.people[t.playerId].traits = ['generous']; t.player.money = 1e6; const out = EVENTS.friend_loan.options[1].effect(t, t.pending[0].ctx); s.flags = t.flags; heard.push(out); return [NATURE_WAYS.stingy!.against, 'You cross the street'].flat().some((w) => out.includes(w)); };
    const heard: string[] = [];
    s.stats.monthsPlayed = 100;
    expect(said()).toBe(true);
    s.stats.monthsPlayed += 3; expect(said()).toBe(false); expect(heard[1]).toMatch(/Stress|stress/);
    s.stats.monthsPlayed += NOTE_EVERY; expect(said()).toBe(true);
    expect(heard[2]).not.toBe(heard[0]);
    s.stats.monthsPlayed += NOTE_EVERY; s.flags.natureGrief = s.stats.monthsPlayed + 2; expect(said()).toBe(false);
  });
  it('a scene in the dress of its age has choices of its own, and no act of the older one', () => {
    const s = recipe('salutatio');
    s.people[s.playerId].traits = ['generous'];
    const c = { ...s.pending[0].ctx, day: 'x' };
    expect(EVENTS.salutatio.options[1].hint!(s, c)).not.toContain('nature');
  });
});

describe('the bride', () => {
  it('of thirty-five does not speak like the bride of fourteen', () => {
    const texts = [14, 35].map((n) => { const s = recipe('sponsa_loquitur'), c = s.pending[0].ctx, w = s.people[String(c.pid)]; w.birthYear = s.year - n; if (w.birthYear === 0) w.birthYear = -1; return [EVENTS.sponsa_loquitur.text(s, c), ...[0, 1, 2].map((i) => EVENTS.sponsa_loquitur.options[i].effect(s, c))]; });
    texts[0].forEach((t, i) => expect(t.replace(/Her opinion.*|\d+/g, '')).not.toBe(texts[1][i].replace(/Her opinion.*|\d+/g, '')));
    expect(texts[1].join(' ')).not.toMatch(/I will be short|My brother does that|My father wishes it/);
  });
});

/** Every line of a beat is a whole one, whatever way the dice fall. */
export function cleanBeat(b: Beat): void {
  clean(b.text);
  expect(b.opts.length).toBeGreaterThanOrEqual(2);
  for (const o of b.opts) { clean(o.say); clean(stopped(o.then)); if (o.bad) clean(stopped(o.bad)); if (o.p !== undefined) expect(o.bad, o.say).toBeTruthy(); }
}
/** Answers every scene of these ids with the n-th choice that is open. */
function playOut(s: GameState, ids: RegExp, n = 0, max = 12): string[] {
  const seen: string[] = [];
  while (max-- > 0 && s.pending[0] && ids.test(s.pending[0].eventId)) {
    const pe = s.pending[0], ev = EVENTS[pe.eventId];
    const open = ev.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx));
    seen.push(ev.text(s, pe.ctx));
    resolveEvent(s, open[Math.min(n, open.length - 1)].i);
  }
  return seen;
}

describe('the secrets of the house', () => {
  it('there are fifteen, and each of the new ones is whole on every path', () => {
    expect(HOUSE_SECRETS.length).toBeGreaterThanOrEqual(12);
    expect(new Set(HOUSE_SECRETS).size).toBe(HOUSE_SECRETS.length);
    for (const a of ARCANA) {
      const walk = (did: string[]): void => {
        const f = a.scenes[did.length];
        if (!f) return;
        const b = f({ name: 'Livia', did, he: 'she' });
        cleanBeat(b);
        b.opts.forEach((o, i) => walk([...did, o.k ?? String(i)]));
      };
      walk([]);
    }
  });
  it('a life has at most three, and the next life of the same player has others', () => {
    const heard: Record<string, number> = {}, lives: string[][] = [];
    for (const seed of [11, 12, 13]) {
      const s = game({ scenario: 'gracchi', seed }); quiet(s); s.heard = heard;
      s.player.money = 60_000; s.people[s.playerId].birthYear = s.year - 34;
      for (let m = 0; m < 400; m++) {
        s.stats.monthsPlayed += 3; s.pending = [];
        for (const a of Object.values(s.player.arcs ?? {})) a.st = '';
        arcBegins(s);
      }
      lives.push(Object.keys(s.player.arcs ?? {}).filter((k) => HOUSE_SECRETS.includes(k)));
      expect(lives[lives.length - 1].length).toBeLessThanOrEqual(MOST);
      expect(lives[lives.length - 1].length).toBeGreaterThanOrEqual(2);
    }
    expect(lives[1].some((k) => lives[0].includes(k))).toBe(false);
  });
});

describe('a life has a shape', () => {
  const t0: Told0 = { k: 'exile', v: 0, age: 40, wife: 'Livia', child: 'Gaius', childF: false, mother: 'Aurelia', friend: 'M. Bibulus', steward: 'Pallas', he: 'Marcus', best: 'A. Rupilius', bestT: 'you voted to spare him', bestSaid: 'he voted to spare me', bestF: false, worst: 'M. Silus', worstT: 'you ruined him', worstSaid: 'he ruined me', worstF: false, masks: true, senator: true, year: -60, did: '', name: 'the Dacians', freed: false };
  const bare: Told0 = { ...t0, wife: '', child: '', mother: '', friend: '', best: '', bestT: '', worst: '', worstT: '', masks: false, senator: false, freed: true };
  it('every beat is whole, for a man with everybody and for a man with nobody', () => {
    for (const t of [t0, bare]) for (const v of [0, 1, 2]) for (const did of ['', 'best', 'worst', 'none', 'read']) {
      for (const f of MEDIUM) cleanBeat(f({ ...t, v, did }));
      for (const fs of Object.values(RUINS)) for (const f of fs) cleanBeat(f({ ...t, v, did }));
    }
    const a = { name: 'A. Rupilius', f: false, said: 'he voted to spare me', kin: false }, w = { name: 'Livia', f: true, said: 'he sold my dowry', kin: true };
    for (const pyre of [true, false]) for (const q of [true, false]) for (const did of ['', 'true', 'out']) for (const wants of ['', 'to see his table full']) {
      const g: Grave = { dead: 'M. Tullius', heir: 'P. Tullius', son: q, young: pyre, quiet: q, pyre, steward: 'Pallas', wants, a, b: a, w, did };
      for (const f of Object.values(GRAVE)) cleanBeat(f(g));
    }
  });
  const withDeeds = (s: GameState): Person[] => {
    const [a, b, c] = men(s).filter((p) => p.familyId !== s.playerFamilyId);
    a.deeds = [{ r: 'You forgave me my debt', v: 25, y: s.year - 3, to: s.playerId }];
    b.deeds = [{ r: 'You spoke for me in court', v: 20, y: s.year - 5, to: s.playerId }];
    c.deeds = [{ r: 'You ruined me', v: -60, y: s.year - 8, to: s.playerId }];
    return [a, b, c];
  };
  it('near forty he looks back, once', () => {
    const s = game({ scenario: 'gracchi' }); quiet(s); withDeeds(s);
    s.people[s.playerId].birthYear = s.year - 40; s.stats.monthsPlayed = 60;
    const sc = mediumScene(s)!;
    expect(sc.eventId).toBe('vitae_medium');
    s.pending = [sc];
    const seen = playOut(s, /vitae_medium/, 1);
    expect(seen.length).toBe(3);
    expect(seen[1]).toContain('You ruined him');
    expect(s.sflags.wants).toBe('house');
    s.stats.monthsPlayed += 12;
    expect(mediumScene(s)).toBeUndefined();
  });
  it('a fall is told in beats, by the people of his life', () => {
    for (const k of ['nota', 'exile', 'war', 'ranks'] as const) {
      const s = game({ scenario: 'gracchi' }); quiet(s); const [a, , c] = withDeeds(s);
      falls(s, k, { name: 'the Dacians' });
      const seen = playOut(s, /ruina/);
      expect(seen.length, k).toBe(RUINS[k].length);
      if (k === 'exile') { expect(seen.join()).toContain(a.nomen.slice(0, 3)); expect(seen.join()).toContain('You ruined him'); expect(s.people[c.id].alive).toBe(true); }
    }
  });
  it('those he helped and the one he hurt speak at the grave, the heir answers, and the last screen has it', () => {
    const s = game({ scenario: 'gracchi' }); quiet(s); const [, , c] = withDeeds(s);
    s.people[s.people[s.playerId].motherId ?? '']!.alive = false; // his mother would have a speech of her own (R710, tests/r710.test.ts)
    s.sflags.wants = 'house';
    const boy = { ...structuredClone(s.people[s.playerId]), id: 'kid', praenomen: 'Publius', birthYear: s.year - 20, fatherId: s.playerId, childrenIds: [], offices: [], spouseId: undefined };
    s.people.kid = boy as Person; s.people[s.playerId].childrenIds.push('kid'); s.player.heirId = 'kid';
    playerDies(s, 'of a fever');
    s.pending = s.pending.filter((p) => p.eventId === 'succession');
    resolveEvent(s, 0);
    const op = s.people[c.id].opinion;
    const seen = playOut(s, /exsequiae/);
    expect(seen.length).toBe(4);
    expect(seen[0]).toContain('He forgave me my debt');
    expect(seen[1]).toContain('He spoke for me in court');
    expect(seen[2]).toContain('He ruined me');
    expect(seen[3]).toContain('to see his table full');
    expect(s.people[c.id].opinion).toBeGreaterThan(op);
    const last = highPoints(s, 6).join('\n');
    expect(last).toContain('"He ruined me."');
    expect(last).toContain('"It is true, and it was wrong."');
    expect(s.sflags.graveWord).toBe(`${c.id}|true`);
  });
});

describe('the soldier', () => {
  it('two more men of the tent have four scenes each, whole on every path, and the Mule has an end', () => {
    for (const l of TENT_LIVES) {
      expect(l.scenes.length).toBe(4); expect(l.titles.length).toBe(4);
      const walk = (did: string[]): void => {
        const f = l.scenes[did.length];
        if (!f) return;
        const b = f({ n: 'the Mule', N: 'The Mule', other: 'Sparrow', did, place: 'Spain' });
        cleanBeat(b);
        b.opts.forEach((o, i) => walk([...did, o.k ?? String(i)]));
      };
      walk([]);
    }
    for (const a of ['partner', 'joke', 'plough']) for (const c of ['mended', 'carried', 'leftmoney', 'leftbehind']) for (const f of [BELT, COOKSHOP]) cleanBeat(f({ n: 'the Mule', N: 'The Mule', other: 'Sparrow', did: [a, 'mules', c], place: 'Spain' }));
  });
  it('a full service tells all three stories to their end', () => {
    const s = recipe('tent_wound');
    s.pending = []; s.player.arcs = {}; s.flags.nearAt = -99; s.stats.monthsPlayed = 20;
    const seen: Record<string, number> = {};
    for (let m = 0; m < 130; m++) {
      s.stats.monthsPlayed++;
      const sc = arcScene(s) ?? arcBegins(s);
      if (!sc) continue;
      s.pending = [sc];
      expect(EVENTS[sc.eventId].valid!(s, sc.ctx), sc.eventId).toBe(true);
      const k = sc.eventId === 'contubernalis' ? String(sc.ctx.k) : 'tent';
      seen[k] = (seen[k] ?? 0) + 1;
      resolveEvent(s, 0);
    }
    expect(seen).toEqual({ tent: 4, tent_reader: 4, tent_boy: 4 });
    expect(new Set(['tent', 'tent_reader', 'tent_boy'].map((k) => arcOf(s, k)!.w)).size).toBe(3);
  });
  it('no scene of the camp comes a third time, and the second is in other words', () => {
    for (const id of ['camp_dice_brawl', 'camp_cruel_centurion', 'camp_letter', 'camp_fever', 'camp_soothsayer']) {
      const s = recipe('tent_wound'), r = RETOLD[id];
      s.player.soldier!.rank = 0;
      s.world.wars.push({ ...structuredClone(s.world.wars[0]), id: 'w9', province: s.player.soldier!.province });
      expect(r, id).toBeTruthy();
      expect(r.of.some((re) => re.test(EVENTS[id].text(s, {}))), id).toBe(true);
      expect(EVENTS[id].weight!(s), id).toBeGreaterThan(0);
      for (let i = 0; i < CAMP_MOST; i++) { s.pending = [{ eventId: id, ctx: {} }]; resolveEvent(s, 1); }
      expect(EVENTS[id].weight!(s), id).toBe(0);
    }
  });
});

describe('the first years, and the first talks', () => {
  it('every scene of an heir and every first talk is whole', () => {
    for (const k of HEIR_ORDER) for (const answered of ['', 'true', 'out', 'reasons']) for (const v of [0, 1, 2]) for (const f of [true, false]) {
      const t: HeirTold = { old: f ? 'your father' : 'M. Tullius', steward: 'Pallas', who: 'Tullia', f, tie: k === 'sib' ? (f ? 'sister' : 'brother') : 'son', answered, v };
      cleanBeat(HEIR_SCENES[k](t));
    }
    for (const k of Object.keys(SESSIONS) as SessionKind[]) for (const f of [true, false]) for (const x of SESSIONS[k]) {
      const w: SatWith = f ? { n: 'Tullia', f, he: 'she', He: 'She', his: 'her', him: 'her', age: 9, father: true, year: -60 } : { n: 'Gaius', f, he: 'he', He: 'He', his: 'his', him: 'him', age: 9, father: false, year: -60 };
      cleanBeat(x(w));
    }
  });
  it('an heir has his own scenes in his first two years, each once', () => {
    const s = game({ scenario: 'gracchi' }); quiet(s);
    const me = s.people[s.playerId], old = { ...structuredClone(me), id: 'old', alive: false } as Person;
    s.people.old = old; me.fatherId = 'old';
    const sis = { ...structuredClone(me), id: 'sis', gender: 'f', nomen: 'Tullia', birthYear: s.year - 24, childrenIds: [], offices: [] } as Person;
    s.people.sis = sis; old.childrenIds = [me.id, 'sis'];
    const enemy = men(s)[0]; enemy.deeds = [{ r: 'You ruined me', v: -60, y: s.year - 3, to: s.playerId }];
    s.flags.heresAt = s.stats.monthsPlayed; s.flags.heresN = 0; s.sflags.heresOf = old.id;
    const ks: string[] = [];
    for (let m = 0; m < 40; m++) { s.stats.monthsPlayed++; s.pending = []; const sc = heirScene(s); if (!sc) continue; ks.push(String(sc.ctx.k)); s.pending = [sc]; expect(EVENTS.heres_novus.text(s, sc.ctx).length).toBeGreaterThan(200); resolveEvent(s, 0); }
    expect(ks).toEqual([...HEIR_ORDER]);
  });
  it('what his father had in his career he has in other words', () => {
    for (const id of ['senate_enrolled', 'equestrian_status', 'consul_year', 'prodigy_noticed', 'echo_tribe', 'echo_thanks']) {
      const r = RECIPES.find((x) => x.id === id)!, s = build(r), own = EVENTS[id].text(s, (r as { c: Record<string, string | number> }).c);
      expect(retoldText(id, own, 1), id).not.toBe(own);
    }
    const s = game(), own = EVENTS.command_assigned.text(s, { rank: 'consul', province: 'Asia' });
    expect(retoldText('command_assigned', own, 1)).not.toBe(own);
  });
  it('the first three talks with a child are scenes, no two children have the same one, and the fourth is a line', () => {
    const s = game({ scenario: 'gracchi' }); quiet(s);
    const me = s.people[s.playerId];
    for (const id of ['k1', 'k2']) { s.people[id] = { ...structuredClone(me), id, praenomen: id === 'k1' ? 'Gaius' : 'Publius', birthYear: s.year - 9, fatherId: me.id, childrenIds: [], offices: [], traits: [], opinion: 20, spouseId: undefined } as Person; me.childrenIds.push(id); }
    const seen: string[] = [];
    for (let k = 0; k < 4; k++) for (const id of ['k1', 'k2']) {
      s.pending = []; s.player.actionsLeft = 3; s.stats.monthsPlayed += 12;
      const op = s.people[id].opinion, out = performAction(s, 'near_talk', id);
      expect(s.people[id].opinion).toBe(op + 3);
      expect(s.pending.some((p) => p.eventId === 'sessio')).toBe(k < 3);
      if (k === 3) continue;
      const pe = s.pending[0];
      seen.push(String(pe.ctx.i));
      expect(resolveEvent(s, 0)).toContain(out.slice(0, 30));
    }
    expect(new Set(seen).size).toBe(6);
  });
  it('the woman a freedman calls his wife comes three times, until she is bought or has stopped asking', () => {
    const s = recipe('lib_porta');
    s.flags.lib_pretium = 0;
    expect(UXOR_FROM.map((m) => uxorDue(s, m))).toEqual(['lib_porta', 'lib_nola', 'lib_tacet']);
    expect(uxorDue(s, 99)).toBeUndefined();
    const b = recipe('lib_nola');
    b.pending = [{ eventId: 'lib_nola', ctx: {} }]; b.player.money = 5000;
    clean(EVENTS.lib_nola.text(b, {}));
    expect(resolveEvent(b, 0)).toContain('She is your wife in law now');
    b.flags.lib_pretium = 0; b.flags.libUxorN = 0;
    expect(uxorDue(b, 99)).toBeUndefined();
  });
});
