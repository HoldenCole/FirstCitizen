// Round 542, part P2-3: the lives of those nearest to you, told over years; tentmates who stay and come back; the tempers
// at work in Rome; choices of the city that come back years after.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { ACTIONS, performAction } from '../src/engine/actions';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { TRAITS, BIRTH_TRAITS } from '../src/data/traits';
import { ACTS, STANCE } from '../src/data/natureRules';
import { mateLines } from '../src/engine/contubernales';
import { ROWS } from '../src/engine/echo';
import { HOME_SCENES } from '../src/engine/homeScenes';
import { endMonth } from '../src/engine/turn';
import { createNewGame } from '../src/engine/newgame';
import { playerDies } from '../src/engine/family';
import { endService } from '../src/engine/soldier';
import { enlist } from '../src/engine/soldierState';
import { ARC_DEFS, arcBegins, arcOf, arcScene, begin, type Echo } from '../src/engine/sui';
import { traitMark } from '../src/engine/nature';
import { talkMark } from '../src/engine/sermo';
import { botMonth } from '../src/sim/bots';
import type { GameState } from '../src/engine/types';
import { build, type Recipe } from './fixtures/eventStates';

const RECIPES = JSON.parse(readFileSync(new URL('./fixtures/allEvents.json', import.meta.url), 'utf8')) as Recipe[];
const recipe = (id: string): GameState => build(RECIPES.find((r) => r.id === id)!);
const game = (over: Record<string, unknown> = {}): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 11, scenario: 'catiline', ...over } as Parameters<typeof createNewGame>[0]); s.pending = []; return s; };
const SCENES = Object.keys(EVENTS).filter((id) => /^(mater|uxor|filius|filia|servus|tent|mates)_/.test(id) && HOME_SCENES.has(id) || /^tent_(saving|silver|wound)$/.test(id));
/** Play the scene that is open, as the player would. */
const take = (s: GameState, i: number): string => resolveEvent(s, i);
/** Bring the next scene of a life to the fore, whenever it is due. */
function next(s: GameState): string | undefined {
  s.pending = [];
  s.stats.monthsPlayed += 90;
  s.player.inRome = !s.player.soldier;
  const x = arcScene(s);
  if (x) s.pending.push(x);
  return x?.eventId;
}

describe('lives of their own', () => {
  it('every scene of a life holds in its recipe, and says what each choice does', () => {
    expect(SCENES.length).toBeGreaterThanOrEqual(35);
    for (const id of SCENES) {
      const s = recipe(id), c = s.pending[0].ctx, ev = EVENTS[id];
      expect(ev.valid!(s, c), id).toBe(true);
      expect(ev.options.length, id).toBeGreaterThanOrEqual(3);
      expect(ev.text(s, c).length, id).toBeGreaterThan(200);
      for (const o of ev.options) expect(o.hint!(s, c), id).toBeTruthy();
    }
  });
  it('whatever is chosen, each life goes on to an end, and never stops half way', () => {
    const first: Record<string, string> = { mater: 'mater_basket', uxor: 'uxor_clay', filius: 'filius_rooms', filia: 'filia_letters', servus: 'servus_chreste', mates: 'mates_door', tent: 'tent_saving' };
    for (const [key, id] of Object.entries(first)) for (const way of [0, 1, 2]) for (const turn of [0, 1]) {
      const s = recipe(id);
      s.player.money = 1e6; s.player.influence = 100;
      const seen = [id];
      take(s, way);
      for (let k = 0; k < 9 && arcOf(s, key)?.st; k++) {
        const m = s.people[s.people[s.playerId].motherId ?? ''];
        if (key === 'mater' && arcOf(s, key)!.st === 'mater_wait' && m) m.alive = false;
        const pe = s.pending.find((p) => p.eventId.startsWith(`${key}_`));
        const got = pe ? pe.eventId : next(s);
        if (!got) continue;
        s.pending = s.pending.filter((p) => p.eventId === got);
        seen.push(got);
        const ev = EVENTS[got], c = s.pending[0].ctx;
        const open = ev.options.map((o, i) => (o.hidden?.(s, c) || o.blocked?.(s, c) ? -1 : i)).filter((i) => i >= 0);
        s.people[s.playerId].health = 90;
        take(s, open[(way + turn * k) % open.length]);
      }
      expect(arcOf(s, key)!.st, `${key} ${way} ${turn}: ${seen.join(' > ')}`).toBe('');
      expect(seen.length, seen.join(' > ')).toBeGreaterThanOrEqual(3);
    }
  });
  it('a later scene remembers what was done in an earlier one', () => {
    const s = recipe('mater_end'), c = s.pending[0].ctx;
    const texts = [['silent', 'paid', 'brother'], ['silent', 'denied', 'lied'], ['stopped', 'denied', 'refused']].map((did) => { arcOf(s, 'mater')!.did = did; return EVENTS.mater_end.text(s, c); });
    expect(new Set(texts).size).toBe(3);
    expect(texts[1]).toContain('she never wrote');
  });
  it('the plot is played: the clue, the proof, the table, and the years after, with no dice in the truth of it', () => {
    for (const op of [-60, 0]) {
      const s = recipe('filius_clue');
      s.people.x1.opinion = op; s.player.money = 50_000;
      take(s, 1);
      expect(s.pending[0].eventId).toBe('filius_proof');
      take(s, 0);
      expect(s.pending[0].eventId).toBe('filius_table');
      const c = s.pending[0].ctx;
      expect(EVENTS.filius_table.text(s, c)).toContain('You know what you know');
      expect(EVENTS.filius_table.options[0].hint!(s, c)).toMatch(/You know (what|that)/);
      expect(EVENTS.filius_table.options.length).toBe(5);
      take(s, 1);
      expect(arcOf(s, 'filius')!.st).toBe('filius_after');
    }
  });
  it('the rumour in the Forum can be answered by finding out first', () => {
    const s = recipe('idom_son_rumour'), o = EVENTS.idom_son_rumour.options, i = o.length - 1;
    expect(o[i].label).toContain('find out first');
    expect(o[i].blocked!(s, s.pending[0].ctx)).toBeNull();
    take(s, i);
    expect(s.pending[0].eventId).toBe('filius_proof');
    expect(EVENTS.filius_proof.valid!(s, s.pending[0].ctx)).toBe(true);
    take(s, 2);
    take(s, 3); // the council of the house
    expect(s.pending[0]).toMatchObject({ eventId: 'idom_council', ctx: { kind: 'plot', council: 'kin' } });
  });
  it('no scene of a life comes within six months of the last, nor in exile, nor to a man abroad', () => {
    const s = recipe('uxor_enemy');
    s.pending = []; s.stats.monthsPlayed = 200;
    expect(arcScene(s)?.eventId).toBe('uxor_enemy');
    s.stats.monthsPlayed += 5;
    expect(arcScene(s)).toBeUndefined();
    s.stats.monthsPlayed += 1;
    s.player.inRome = false;
    expect(arcScene(s)).toBeUndefined();
    s.player.inRome = true;
    expect(arcScene(s)?.eventId).toBe('uxor_enemy'); // the scene was not answered: it waits
  });
  it('a life ends when the person dies or the marriage is over, and the heir begins with none', () => {
    const s = recipe('uxor_enemy');
    s.people.x1.alive = false;
    s.stats.monthsPlayed = 300;
    arcScene(s);
    expect(arcOf(s, 'uxor')!.st).toBe('');
    const t = recipe('filius_rooms');
    t.player.mates = [{ n: 'Aulus Pupius, called Sparrow', prov: 'sicilia', from: 60, to: 66, camps: 6 }];
    t.player.echoes = [{ ev: 'echo_bread', at: 1, ctx: {} } as Echo];
    begin(t, 'uxor', 'x9', 'uxor_clay');
    playerDies(t, 'of a fever');
    expect([t.player.arcs, t.player.mates, t.player.echoes]).toEqual([undefined, undefined, undefined]);
  });
  it('a house does not live the same life in two generations running', () => {
    const s = recipe('uxor_clay');
    s.pending = []; delete s.player.arcs; s.stats.monthsPlayed = 100;
    s.sflags.suiTold = ARC_DEFS.map((d) => `${d.key}:${s.player.generation - 1}`).join('|');
    expect(arcBegins(s)).toBeUndefined();
    s.sflags.suiTold = '';
    expect(arcBegins(s)).toBeDefined();
  });
});

describe('your mother', () => {
  it('can be talked with, given a present and asked, at home; and written to from far away', () => {
    const s = game();
    const m = s.people[s.people[s.playerId].motherId!];
    const open = (id: string) => { const a = ACTIONS.find((x) => x.id === id)!; return a.visible!(s) && a.arg!.options(s).some((o) => o.value === m.id && !o.disabled); };
    for (const id of ['near_talk', 'near_counsel', 'near_gift']) expect(open(id), id).toBe(true);
    const before = m.opinion;
    performAction(s, 'near_talk', m.id);
    expect(m.opinion).toBeGreaterThan(before);
    expect(open('near_talk')).toBe(false);
    expect(ACTIONS.find((x) => x.id === 'near_letter')!.visible!(s)).toBe(false);
    const camp = game({ background: 'miles' });
    camp.stats.monthsPlayed = 10;
    const his = camp.people[camp.people[camp.playerId].motherId!];
    expect(performAction(camp, 'near_letter', his.id)).toContain('opinion +4');
  });
  it('comes to want something, and tells it', () => {
    const s = game();
    for (let i = 0; i < 40 && !s.people[s.people[s.playerId].motherId!].inner?.want; i++) { s.pending = []; endMonth(s); }
    expect(s.people[s.people[s.playerId].motherId!].inner?.want).toMatch(/^m_/);
  });
});

describe('the men of the tent', () => {
  it('stay the same three men when he follows the general', () => {
    const s = game();
    const sol = enlist(s, 'sicilia');
    const before = [...sol.comrades];
    const gen = Object.values(s.people).find((p) => p.alive && p.senator)!;
    EVENTS.offer_follow.options[0].effect(s, { gen: gen.id, province: 'hispania_citerior' });
    expect(sol.comrades).toEqual(before);
    expect(EVENTS.offer_follow.options[0].hint!(s, {})).toContain('your tentmates come with you');
  });
  it('are kept by name at the discharge, with the years, and one of them comes to his door', () => {
    const s = game();
    const sol = enlist(s, 'sicilia');
    const before = [...sol.comrades];
    s.year += 6; sol.campaigns = 6;
    endService(s);
    expect(s.player.mates!.map((m) => m.n)).toEqual(before);
    expect(mateLines(s)[0]).toContain('six years in the same tent');
    s.year += 1; s.stats.monthsPlayed = 100; s.sflags.suiTold = ['mater', 'uxor', 'filius', 'filia', 'servus'].map((k) => `${k}:${s.player.generation}`).join('|');
    const x = arcBegins(s)!;
    expect(x.eventId).toBe('mates_door');
    expect(EVENTS.mates_door.text(s, x.ctx)).toContain(before[0]);
  });
  it('a man parted from you by his wound is still a man you know', () => {
    const s = recipe('tent_wound');
    const n = arcOf(s, 'tent')!.w;
    s.player.money = 500;
    take(s, 1);
    expect(s.player.soldier!.comrades).not.toContain(n);
    expect(s.player.soldier!.comrades.length).toBe(3);
    expect(s.player.mates!.map((m) => m.n)).toEqual([n]);
  });
});

describe('the tempers in Rome', () => {
  it('every temper a man is born with has choices in the city, for him and against him', () => {
    const camp = /^(camp|legion|soldier|tent|contub|legate|battle|mutiny|clades|decimatio|urbs_capta|triumph)/;
    for (const t of BIRTH_TRAITS) {
      let forHim = 0, against = 0;
      for (const [id, acts] of Object.entries(ACTS)) if (!camp.test(id)) for (const a of Object.values(acts)) { const v = STANCE[a][t]; if (v < 0) forHim++; else if (v > 0) against++; }
      expect(forHim, t).toBeGreaterThanOrEqual(3);
      expect(against, t).toBeGreaterThanOrEqual(3);
    }
  });
  it('the common scenes of the city carry the mark, and the stress is what the hint says', () => {
    const s = recipe('salutatio');
    s.people[s.playerId].traits = ['generous'];
    expect(traitMark(s, 'salutatio', 2)).toMatchObject({ name: 'Generous', way: 'against' });
    expect(EVENTS.salutatio.options[2].hint!(s, s.pending[0].ctx)).toContain('against your nature (Generous): stress +5');
    s.player.stress = 20;
    EVENTS.salutatio.options[2].effect(s, s.pending[0].ctx);
    expect(s.player.stress).toBe(25);
  });
  it('a tone of voice in talk is marked too', () => {
    const s = game();
    const p = Object.values(s.people).find((x) => x.alive && x.senator && x.familyId !== s.playerFamilyId)!;
    s.people[s.playerId].traits = ['honest', 'craven', 'charismatic', 'generous', 'calm'];
    const c = { pid: p.id, kind: 'call', src: 't', i: 0, turn: 1, ask: -1 };
    expect([0, 1, 2].some((i) => talkMark(s, 'sermo', i, c))).toBe(true);
    expect([0, 1, 2].some((i) => /nature \(/.test(EVENTS.sermo.options[i].hint!(s, c)))).toBe(true);
  });
  it('each temper says in plain words what it does, and the numbers are those of the game', () => {
    const names = ['oratory', 'martial', 'intrigue', 'stewardship', 'learning'] as const;
    for (const t of BIRTH_TRAITS) {
      const d = TRAITS[t];
      expect(d.desc.length, t).toBeGreaterThan(60);
      expect(d.desc, t).toMatch(/\d/);
      expect(d.desc, t).toMatch(/stress/);
      for (const n of names) {
        const v = d.stats?.[n];
        const m = new RegExp(`${n} ([+−]\\d+)`, 'i').exec(d.desc);
        expect(m?.[1], `${t} ${n}`).toBe(v ? `${v > 0 ? '+' : '−'}${Math.abs(v)}` : undefined);
      }
      if (d.stress) expect(d.desc, t).toContain(`${-d.stress * 10} stress every month`);
      // the cost it names is a cost the rules charge him
      const costs = Object.values(STANCE).map((r) => r[t]).filter((v) => v > 0);
      for (const m of d.desc.matchAll(/costs? (\d)(?: or (\d))? stress/g)) for (const n of [m[1], m[2]].filter(Boolean)) if (!(t === 'ambitious' && n === '1')) expect(costs, `${t}: ${m[0]}`).toContain(Number(n));
    }
  });
});

describe('choices that come back', () => {
  it('at least fifteen common choices say their odds, and lead to a scene that is there', () => {
    expect(ROWS.length).toBeGreaterThanOrEqual(15);
    for (const r of ROWS) {
      expect(EVENTS[r.ev], r.ev).toBeDefined();
      if (r.at !== 'talk') expect(EVENTS[r.at].options[r.i], `${r.at} ${r.i}`).toBeDefined();
    }
    const s = recipe('salutatio');
    expect(EVENTS.salutatio.options[2].hint!(s, s.pending[0].ctx)).toContain('30%: ');
  });
  it('comes about as often as the hint says, and years later', () => {
    let came = 0;
    const N = 300;
    for (let k = 0; k < N; k++) {
      const s = recipe('salutatio');
      s.seed = k * 7919; s.stats.monthsPlayed = 50;
      EVENTS.salutatio.options[2].effect(s, s.pending[0].ctx);
      const e = s.player.echoes?.[0];
      if (!e) continue;
      came++;
      expect(e.ev).toBe('echo_clerk');
      expect(e.at).toBeGreaterThanOrEqual(50 + 18);
      s.pending = []; s.stats.monthsPlayed = e.at;
      if (came === 1) expect(arcScene(s)?.eventId).toBe('echo_clerk');
    }
    expect(came / N).toBeGreaterThan(0.2);
    expect(came / N).toBeLessThan(0.4);
  });
  it('once told, it is not promised again', () => {
    const s = recipe('salutatio');
    s.flags.echo_clerk = 1;
    expect(EVENTS.salutatio.options[2].hint!(s, s.pending[0].ctx)).not.toContain('30%');
  });
});

it('in played lives the scenes come, a few a year at most, and nobody is flooded', () => {
  for (const [sc, seed] of [['hannibal', 3], ['nero', 2]] as const) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc });
    const at: number[] = [];
    const own = new Set([...SCENES.filter((id) => !['filius_proof', 'filius_table'].includes(id)), ...Object.keys(EVENTS).filter((x) => x.startsWith('echo_'))]);
    const gen = s.player.generation;
    const undo: (() => void)[] = [];
    for (const id of own) for (const o of EVENTS[id].options) { const was = o.effect; o.effect = (x, c) => { at.push(x.stats.monthsPlayed); return was(x, c); }; undo.push(() => { o.effect = was; }); }
    try { for (let i = 0; i < 12 * 30 && !s.gameOver && s.player.generation === gen; i++) botMonth(s, 'careerist'); } finally { undo.forEach((f) => f()); }
    expect(at.length, sc).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1], `${sc}: ${at.join(' ')}`).toBeGreaterThanOrEqual(1);
    expect(at.length, sc).toBeLessThanOrEqual(45);
  }
}, 120_000);

