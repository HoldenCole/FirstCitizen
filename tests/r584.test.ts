// Round 584: the end of the Republic, 49 to 42 BC, lived by side and by place; and a game in which Caesar loses his war.
import { describe, expect, it } from 'vitest';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { endCivilWar } from '../src/engine/era';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { inExileCamp } from '../src/engine/exsiliumState';
import { fastiOnRails } from '../src/engine/fasti';
import { raidHappens } from '../src/data/raiderSeas';
import { caesarLost, idesCame } from '../src/engine/timeline';
import type { GameState } from '../src/engine/types';

interface Run { s: GameState; seen: string[]; days: string[]; texts: Record<string, string>; log: string[] }
/** Plays from 63 BC, a man of thirty at the war; the war is made to go to `won`, and the lucky chances fall to him. */
function play(o: { until: number; pick?: Record<string, number>; won?: boolean; post?: boolean; seed?: number }): Run {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed: o.seed ?? 5, scenario: 'catiline' });
  const seen: string[] = [], days: string[] = [], texts: Record<string, string> = {}, log: string[] = [], logged = new Set<unknown>();
  for (let m = 0; m < 400 && s.year <= o.until; m++) {
    const pc = s.people[s.playerId];
    pc.health = 100; s.player.stress = 0; s.player.money = Math.max(s.player.money, 60_000);
    delete s.player.trial; delete s.player.candidacy; delete s.player.staffPost; delete s.player.command; delete s.player.post; delete s.player.soldier;
    if (!pc.exiled) s.player.inRome = true;
    if (o.post && s.year >= -49) { s.player.inRome = false; pc.exiled = false; s.player.soldier = { rank: 0, bond: 30, regard: 40, province: 'macedonia', comrades: [], role: 'line' } as unknown as GameState['player']['soldier']; }
    if (s.era === 'civil_war' && s.year === -48) s.flags.cwProgress = o.won === false ? -40 : 40;
    for (let k = 0; k < 60 && s.pending.length; k++) {
      const pe = s.pending[0], ev = EVENTS[pe.eventId];
      if (!ev || (ev.valid && !ev.valid(s, pe.ctx))) { s.pending.shift(); continue; }
      const open = ev.options.map((x, i) => ({ i, x, h: x.hint?.(s, pe.ctx) ?? '' })).filter(({ x }) => !x.blocked?.(s, pe.ctx) && !x.hidden?.(s, pe.ctx));
      const want = o.pick?.[pe.eventId];
      if (want !== undefined) expect(open.map((x) => x.i), pe.eventId).toContain(want);
      if (s.year >= -49) { seen.push(pe.eventId); if (/^hg_(fin|sal)/.test(pe.eventId)) days.push(`${pe.eventId.slice(3)} ${s.year},${s.month}`); texts[pe.eventId] = ev.text(s, pe.ctx); }
      const n = s.pending.length;
      const said = resolveEvent(s, want ?? (open.find((x) => !/you die|command|serve/i.test(x.h + x.x.label)) ?? open[0]).i);
      if (s.year >= -49) texts[`${pe.eventId}>`] = String(said);
      if (s.pending.length === n && s.pending[0] === pe) s.pending.shift();
    }
    expect(s.gameOver, `${s.year},${s.month}`).toBeFalsy();
    endMonth(s);
    for (const l of s.log) if (!logged.has(l)) { logged.add(l); if (l.year >= -49) log.push(`${l.year},${l.month} ${l.text}`); }
  }
  return { s, seen, days, texts, log };
}
const LATER = /Octavian|young Caesar|Philippi\b|the Three\b|triumvir|on the lists of\b|Ides of March|Sextus Pompeius|Ventidius|proscribed/i;
const THREE = /^(id_|tres_|hortensia|orb_|proscription_sale|triumv)/;

describe('the end of the Republic, by side and by place', () => {
  it('with Pompey: the cart, the bread, the field, Utica, and the triumph seen by a man forgiven', () => {
    const { days, texts, seen } = play({ until: -46, pick: { civil_war: 0, hg_fin_appia: 0, hg_fin_field: 2 } });
    expect(days).toEqual(['fin_appia -49,1', 'fin_roots -48,5', 'fin_oath -48,7', 'fin_field -48,7', 'fin_utica -46,3', 'fin_triumphs -46,8']);
    expect(seen).not.toContain('npc_princeps');
    expect(seen).not.toContain('abroad_refuge');
    expect(texts.exile_ends).toMatch(/a paper in your belt/);
    expect(texts.hg_fin_triumphs).toMatch(/You stood outside that door/);
  }, 200_000);
  it('with Caesar: he eats Pompey\'s dinner before Rome is told, and saves a neighbour who remembers it', () => {
    const { days, texts, seen, log } = play({ until: -42, pick: { civil_war: 1, hg_fin_appia: 1, hg_fin_dinner: 0, id_ides: 2 } });
    expect(days.slice(0, 6)).toEqual(['fin_appia -49,1', 'fin_roots -48,5', 'fin_fourth -48,7', 'fin_dinner -48,7', 'fin_triumphs -46,8', 'fin_hall -44,2']);
    expect(seen.indexOf('hg_fin_dinner')).toBeLessThan(seen.indexOf('npc_princeps'));
    expect(texts.hg_fin_triumphs).toMatch(/you know all the words/);
    if (texts.hg_fin_name) expect(texts.hg_fin_name).toMatch(/You had me let off once/);
    expect(log.some((l) => l.startsWith('-48,7') && /master of Rome/.test(l))).toBe(true);
  }, 200_000);
  it('at home: he keeps the grandfather, and seven years later there is somebody at the back door', () => {
    const { days, texts, log } = play({ until: -42, pick: { civil_war: 2, hg_fin_appia: 3, id_ides: 2, hg_fin_name: 0 } });
    expect(days).toEqual(['fin_appia -49,1', 'fin_door -49,3', 'fin_triumphs -46,8', 'fin_hall -44,2', 'fin_pyre -44,3', 'fin_name -42,1', 'fin_stone -42,11']);
    expect(texts.hg_fin_name).toMatch(/how he is.*ten feet away/);
    expect(texts.hg_fin_stone).toMatch(/told to wait seven years ago/);
    const news = log.findIndex((l) => /beat Pompey on the plain of Pharsalus/.test(l)), end = log.findIndex((l) => /Caesar is master of Rome/.test(l));
    expect(news).toBeGreaterThan(-1); expect(news).toBeLessThan(end);
  }, 200_000);
  it('serving away: the war comes by post', () => {
    const { days } = play({ until: -42, post: true, pick: { civil_war: 2 } });
    expect(days).toEqual(['fin_letters -48,8', 'fin_coin -44,4', 'fin_name -42,1', 'fin_draft -42,11']);
  }, 200_000);
});

describe('the lists, and the neighbour', () => {
  const at = (ampend: number, amp: number): GameState => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed: 5, scenario: 'catiline' });
    s.year = -42; s.month = 11; s.player.inRome = true; s.flags.hgx_ampend = ampend; s.flags.hgx_amp = amp;
    return s;
  };
  it('ends as he chose, and only a living man can be sent his grandfather', () => {
    const ev = EVENTS.hg_fin_stone, all = [1, 2, 3, 4, 5].map((e) => ev.text(at(e, 2), {}));
    expect(new Set(all).size).toBe(5);
    expect(ev.options[0].blocked?.(at(1, 2), {})).toBeFalsy();
    for (const e of [2, 3, 4, 5]) expect(ev.options[0].blocked?.(at(e, 2), {})).toBeTruthy();
  });
  it('hiding him says its danger, and selling him its price', () => {
    const s = at(0, 1), o = EVENTS.hg_fin_name.options;
    expect(o[0].hint?.(s, {})).toMatch(/20% the soldiers find him/);
    expect(o.find((x) => /send for the soldiers/.test(x.label))!.hint?.(s, {})).toMatch(/25,000/);
  });
  it('says each death that may come', () => {
    expect(EVENTS.hg_fin_field.options[1].hint?.(at(0, 3), {})).toMatch(/12% you die/);
  });
});

describe('a Caesar who lost his war', () => {
  it('has no heir in the consulship, no Three, no lists and no Philippi; and the game goes on', () => {
    const { s, days, seen, log } = play({ until: -36, won: false, pick: { civil_war: 0, hg_fin_appia: 4 }, seed: 6 }); // a life in which Pompey does not die of age before he is at the gate
    expect(caesarLost(s)).toBe(true); expect(idesCame(s)).toBe(false); expect(fastiOnRails(s)).toBe(false);
    expect(days).toEqual(['fin_appia -49,1', 'fin_door -49,3', 'sal_men -48,10', 'sal_pompey -47,2', 'sal_boy -47,8']);
    expect(seen.filter((x) => THREE.test(x))).toEqual([]);
    expect(log.filter((l) => /^-(4[0-7]|3)/.test(l) && LATER.test(l) && !/great-nephew/i.test(l))).toEqual([]);
    expect(log.some((l) => /murdered as he stepped ashore/.test(l))).toBe(false);
    expect(s.year).toBe(-35);
  }, 200_000);
  it('gives the man in Pompey\'s camp the dinner, and sends him home', () => {
    const { days, s, texts } = play({ until: -48, won: false, pick: { civil_war: 0, hg_fin_appia: 0 } });
    expect(days).toEqual(['fin_appia -49,1', 'fin_roots -48,5', 'fin_oath -48,7', 'sal_dinner -48,7', 'sal_men -48,10']);
    expect(texts.exile_ends).toMatch(/behind Pompey's eagles/);
    expect(s.people[s.playerId].exiled).toBeFalsy(); expect(inExileCamp(s)).toBe(false);
  }, 200_000);
  it('leaves no fleet of Sextus on the map', () => {
    expect(raidHappens({ id: 'sextus' }, false)).toBe(false); expect(raidHappens({ id: 'messana' }, false)).toBe(false);
    expect(raidHappens({ id: 'sextus' }, true)).toBe(true); expect(raidHappens({ id: 'cilicia' }, false)).toBe(true);
  });
  it('is marked only by the end of his own war', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed: 5, scenario: 'catiline' });
    const other = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.hist !== 'caesar' && p.gender === 'm')!;
    s.era = 'civil_war'; s.sflags.cwRebel = other.id; s.sflags.cwSide = 'neutral';
    endCivilWar(s, false);
    expect(caesarLost(s)).toBe(false);
  });
});
