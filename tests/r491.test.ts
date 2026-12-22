// Round 491: Neighbours on every frontier post (consultant review 36, proposal 2). A man on a frontier post (a governor,
// a legion's legate, a prefect, the procurator, a broad- or narrow-stripe tribune, a centurion of rank 3 and up) has a
// "Beyond the river" card in the province view (engine/ripa.ts ripaCard): two or three chiefs or kings of the dated
// peoples beyond, never of a people at war with Rome or one that does not stand that year; the market, the ford and a
// standing grievance. About once a season such a post brings a scene with one of those peoples, chosen from what fits
// the frontier and the year, its odds stated; the chiefs met join the house's record of foreigners (engine/exteri.ts),
// and the next man of the house on that frontier, or the heir, hears of them.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { EVENTS } from '../src/engine/events';
import { POWER_DEFS, footingIn, powerExists } from '../src/data/powers';
import { rulerNow } from '../src/engine/foreignState';
import { hostNames } from '../src/engine/hospites';
import { exterKey, exterus } from '../src/engine/exteri';
import {
  CHIEFS, FRONTIER_PROVS, HIST_SCENES, RIPA, STANDING_SCENES, beyondOf, chiefsBeyond, ripaAnswers, ripaCard, ripaFit, ripaMonthly, ripaPost, seasonOf,
  type RipaAnswer, type RipaFx,
} from '../src/engine/ripa';

type Ctx = Record<string, string | number>;
const BASES: Record<string, GameState> = {};
const scOf = (y: number): string => (y < 98 ? 'nero' : y < 250 ? 'trajan' : 'decius');
/** a start of that age with every court's own dated king (no king of the start's making), no court broken, no war */
function base(y: number): GameState {
  const sc = scOf(y);
  if (!BASES[sc]) {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 7, scenario: sc } as never);
    for (const f of Object.values(s.foreign ?? {})) { delete f.ruler; delete f.rulerUntil; delete f.gone; delete f.lastAt; }
    s.world.wars = [];
    s.player.command = undefined; s.player.staffPost = undefined; s.player.soldier = undefined;
    s.player.money = 100000;
    s.pending = [];
    BASES[sc] = s;
  }
  return BASES[sc];
}
/** move a state to a year, the player on a post in a province (no copy: for reading the card) */
function move(s: GameState, year: number, prov: string, id = 'leg_legionis', month = 3): GameState {
  s.year = year; s.month = month;
  s.player.post = { id, since: year * 12 + month, until: year * 12 + month + 36, merit: 50, province: prov };
  return s;
}
/** a fresh copy, for playing */
const at = (year: number, prov: string, id = 'leg_legionis', month = 3): GameState => move(JSON.parse(JSON.stringify(base(year))), year, prov, id, month);
const look = (year: number, prov: string, id = 'leg_legionis') => ripaCard(move(base(year), year, prov, id));
const names = (year: number, prov: string, id = 'leg_legionis') => (look(year, prov, id)?.chiefs ?? []).map((c) => c.name);
const tick = (s: GameState) => { s.month++; if (s.month > 11) { s.month = 0; s.year++; } };
/** what the log says this month (the log keeps its last 600 lines, so it is read by date, not by length) */
const toldNow = (s: GameState): string => s.log.filter((l) => l.year === s.year && l.month === s.month).map((l) => l.text).join(' ');
const BAD = /undefined|NaN|null|\[object/;

describe('the card beyond the river', () => {
  it('names the kings and chiefs history names, on their own frontiers and in their own years', () => {
    // the Frisii's leaders and Boiocalus of the Ampsivarii on the Rhine in AD 58 (Annals 13.54–56)
    expect(names(58, 'gallia_transalpina')).toEqual(expect.arrayContaining(['Verritus', 'Malorix', 'Boiocalus']));
    // King Decebalus beyond the lower Danube under Domitian's peace, and again after the first war
    expect(names(95, 'moesia')).toContain('Decebalus');
    expect(names(103, 'moesia')).toContain('Decebalus');
    // the reigning King of Kings on the Euphrates; the Persian and the Armenian kings of AD 300
    expect(names(131, 'syria', 'trib_lat')).toContain(rulerNow(base(131), 'parthia'));
    expect(names(300, 'syria')).toEqual(expect.arrayContaining(['Narseh', 'Tiridates III']));
    // Ostrogotha of the Goths beyond Moesia in 248, Rasparaganus of the Roxolani beyond Dacia under Hadrian
    expect(names(248, 'moesia', 'procurator')).toContain('Ostrogotha');
    expect(names(120, 'dacia')).toContain('Rasparaganus');
    // King Ptolemy beside Africa in AD 24; Queen Cartimandua of the Brigantes in AD 55
    expect(names(24, 'africa')).toContain('Ptolemy');
    const brit = look(55, 'britannia')!;
    expect(brit.chiefs.find((c) => c.name === 'Cartimandua')).toMatchObject({ king: true, she: true, people: 'the Brigantes' });
    // Vannius of the Quadi beyond the middle Danube, never on the Rhine
    expect(names(40, 'pannonia')).toContain('Vannius');
    expect(names(40, 'gallia_transalpina')).not.toContain('Vannius');
    // the market, the ford and the grievance are the frontier's own that year
    const rhine = look(58, 'gallia_transalpina')!;
    expect(rhine.title).toBe('Beyond the Rhine');
    expect(rhine.grievance).toMatch(/fields along the bank/);
    expect(look(300, 'syria')!.market).toMatch(/Nisibis/);
    expect(look(130, 'britannia')!.ford).toMatch(/eighty miles/);
    // where no river divides them from Rome, the card does not speak of a ford or a bank
    expect(look(120, 'dacia')).toMatchObject({ crossing: 'The crossings', bank: 'the forts' });
    expect(look(120, 'moesia')).toMatchObject({ crossing: 'The ford', bank: 'the bank' });
  });

  it('a people at war sends no chief, and the card says so', () => {
    const rhine69 = look(69, 'gallia_transalpina')!;
    expect(rhine69.chiefs).toEqual([]);
    expect(rhine69.war).toContain('the Germans');
    const moesia101 = look(101, 'moesia')!;
    expect(moesia101.chiefs.some((c) => c.power === 'dacians')).toBe(false);
    expect(moesia101.war).toContain('the Dacians');
    expect(moesia101.chiefs.length).toBeGreaterThan(0);
    // and a war fought in the province itself, under that people's name, keeps them away too
    const s = at(120, 'moesia');
    expect(chiefsBeyond(s, 'moesia').some((c) => c.power === 'sarmatians')).toBe(true);
    s.world.wars = [{ id: 'w_test', name: 'the Sarmatians', province: 'moesia' } as never];
    expect(chiefsBeyond(s, 'moesia').some((c) => c.power === 'sarmatians')).toBe(false);
  });

  it('no people before or after it stands, and only frontiers Rome holds that year', () => {
    expect(look(230, 'moesia')!.chiefs.some((c) => c.power === 'goths')).toBe(false); // the Goths come in 238
    expect(look(110, 'moesia')!.chiefs.some((c) => c.power === 'dacians')).toBe(false); // the kingdom ends in 106
    expect(ripaPost(move(base(280), 280, 'dacia'))).toBeUndefined(); // Dacia given up in 271
    expect(ripaPost(move(base(120), 120, 'asia'))).toBeUndefined(); // no frontier
    expect(ripaPost(move(base(120), 120, 'moesia', 'leg_legionis'))).toMatchObject({ kind: 'legate', prov: 'moesia' });
    expect(ripaPost(move(base(62), 62, 'aegyptus', 'praef_aegypti'))).toMatchObject({ kind: 'prefect', prov: 'aegyptus' });
  });

  it('in every year of every frontier: real men only, of peoples standing and at peace', () => {
    const bad: string[] = [];
    let cards = 0, named = 0;
    for (const prov of FRONTIER_PROVS) {
      for (let y = -64; y <= 406; y += 2) {
        if (y === 0) continue;
        const s = move(base(y), y, prov);
        const c = ripaCard(s);
        if (!c) continue;
        cards++;
        if (c.chiefs.length > 3) bad.push(`${prov} ${y}: ${c.chiefs.length} chiefs`);
        for (const t of [c.title, c.market, c.ford, c.grievance, c.tradeNote]) if (BAD.test(t)) bad.push(`${prov} ${y}: ${t}`);
        for (const ch of c.chiefs) {
          named++;
          const d = POWER_DEFS[ch.power];
          if (!d || !powerExists(d, y)) { bad.push(`${prov} ${y}: ${ch.name} of ${ch.power}, which does not stand`); continue; }
          if (footingIn(d, y) === 'war') bad.push(`${prov} ${y}: ${ch.name} of ${ch.power}, at war with Rome`);
          if (!beyondOf(s, prov).includes(ch.power)) bad.push(`${prov} ${y}: ${ch.name} of ${ch.power}, not beyond this frontier`);
          const real = rulerNow(s, ch.power) === ch.name
            || CHIEFS.some((x) => x.name === ch.name && x.power === ch.power && y >= x.from && y <= x.to && x.provs.includes(prov))
            || hostNames(s, ch.power).includes(ch.name);
          if (!real) bad.push(`${prov} ${y}: ${ch.name} of ${ch.power} is no man of that court that year`);
          if (ch.ruler !== (rulerNow(s, ch.power) === ch.name)) bad.push(`${prov} ${y}: ${ch.name} shown as reigning wrongly`);
        }
      }
    }
    expect(bad).toEqual([]);
    expect(cards).toBeGreaterThan(1000);
    expect(named).toBeGreaterThan(cards * 2);
  });

  it('the men history names: in their court\'s years, beyond a frontier of their people, never a king\'s name in his years', () => {
    // a name as engine/hospites.ts compares a noble's with a king's (tests/r468.test.ts): no numeral, no "of …", no vowels
    const key = (n: string) => n.replace(/ of .*$/, '').replace(/\s+[IVXL]+$/, '').toLowerCase().replace(/[^a-z]|[aeiouy]/g, '');
    const bad: string[] = [];
    const seen = new Set<string>();
    for (const c of CHIEFS) {
      const d = POWER_DEFS[c.power];
      if (!d) { bad.push(`${c.name}: no court ${c.power}`); continue; }
      if (seen.has(`${c.power}|${c.name}`)) bad.push(`${c.name} listed twice`);
      seen.add(`${c.power}|${c.name}`);
      if (c.from > c.to || c.from < d.from || c.to > (d.to ?? Infinity)) bad.push(`${c.name} ${c.from}..${c.to} outside the court's ${d.from}..${d.to ?? ''}`);
      for (const r of d.rulers) if (key(r.name) === key(c.name) && r.from <= c.to && c.from <= r.to) bad.push(`${c.name} shares the name of ${r.name} in his years`);
      for (const p of c.provs) {
        let ok = false;
        for (let y = c.from; y <= c.to && !ok; y++) if (y !== 0 && beyondOf(move(base(y), y, p), p).includes(c.power)) ok = true;
        if (!ok) bad.push(`${c.name}: ${c.power} never beyond ${p} in ${c.from}..${c.to}`);
      }
    }
    expect(bad).toEqual([]);
    // the kings of the Black Sea coast are met in Arrian's scene, not across a river of the game's provinces
    expect(CHIEFS.filter((c) => c.power === 'caucasus').map((c) => c.name)).toEqual(['Malassas', 'Rhesmagas', 'Spadagas', 'Julianus', 'Anchialus']);
  });
});

// ————————————————— the scenes —————————————————
interface Snap { money: number; trade: number; raid: number; merit: number }
const snap = (s: GameState): Snap => ({ money: s.player.money, trade: s.flags.ripaTrade ?? 40, raid: s.flags.ripaRaid ?? 0, merit: s.player.post?.merit ?? 0 });
/** the words each sure effect is stated with, in the hint and in the result */
const WORD: Record<keyof RipaFx, RegExp> = {
  regard: /regard [+−]/, raid: /raid odds/i, trade: /trade [+−]/, money: /denarii/, dignitas: /Dignitas/, merit: /merit in the post/, stress: /Stress/,
  health: /Health/, clients: /Clients/, influence: /Influence/, prosp: /prosperity/, unrest: /unrest/, att: /temper towards Rome/, learning: /Learning/,
};
/** Every option of a scene, on a copy of the state: sane words, a hint with its numbers, and the sure effects done. */
function play(s0: GameState, id: string, c: Ctx, tag: string, bad: string[]): void {
  const e = EVENTS[`ripa_${id}`];
  if (!e) { bad.push(`${tag}: no event ripa_${id}`); return; }
  const title = e.title(s0, c), text = e.text(s0, c);
  if (BAD.test(title) || BAD.test(text)) bad.push(`${tag}: ${title} | ${text}`);
  if (/[.!?] [a-z]/.test(text)) bad.push(`${tag}: a sentence starts in lower case: ${text}`);
  if (e.valid && !e.valid(s0, c)) bad.push(`${tag}: not valid on its own post`);
  const answers: RipaAnswer[] = ripaAnswers(id);
  const list = e.options.filter((o) => !o.last); // the answer for a man with no other is checked in r550
  if (answers.length !== list.length) bad.push(`${tag}: ${answers.length} answers for ${list.length} options`);
  list.forEach((o, i) => {
    const s: GameState = JSON.parse(JSON.stringify(s0));
    const label = o.labelFn ? o.labelFn(s, c) : o.label;
    const hint = typeof o.hint === 'function' ? o.hint(s, c) : o.hint ?? '';
    if (BAD.test(label) || BAD.test(hint)) bad.push(`${tag} [${label}]: ${hint}`);
    if (!/\d/.test(hint)) bad.push(`${tag} [${label}]: a hint without numbers: ${hint}`);
    if (o.blocked?.(s, c)) bad.push(`${tag} [${label}]: blocked with ${s.player.money} denarii`);
    const a = answers[i];
    const random = new Set([...Object.keys(a?.win ?? {}), ...Object.keys(a?.lose ?? {}), ...Object.keys(a?.risk ?? {})]);
    for (const k of Object.keys(a?.d ?? {}) as (keyof RipaFx)[]) if (!WORD[k].test(hint)) bad.push(`${tag} [${label}]: the hint does not state ${k}: ${hint}`);
    const before = snap(s);
    const out = o.effect(s, c);
    const after = snap(s);
    if (BAD.test(out) || !/\d/.test(out)) bad.push(`${tag} [${label}] => ${out}`);
    for (const [k, v] of Object.entries(a?.d ?? {}) as [keyof RipaFx, number][]) {
      if (!WORD[k].test(out)) bad.push(`${tag} [${label}]: the result does not state ${k}: ${out}`);
      if (random.has(k)) continue;
      // the sure numbers move as stated (short of the bounds)
      if (k === 'money' && after.money - before.money !== v) bad.push(`${tag} [${label}]: money ${after.money - before.money}, stated ${v}`);
      if (k === 'trade' && before.trade + v >= 0 && before.trade + v <= 100 && after.trade - before.trade !== v) bad.push(`${tag} [${label}]: trade ${after.trade - before.trade}, stated ${v}`);
      if (k === 'raid' && Math.abs(before.raid + v) <= RIPA.raidMax && after.raid - before.raid !== v) bad.push(`${tag} [${label}]: raid ${after.raid - before.raid}, stated ${v}`);
      if (k === 'merit' && before.merit + v >= 0 && before.merit + v <= 100 && after.merit - before.merit !== v) bad.push(`${tag} [${label}]: merit ${after.merit - before.merit}, stated ${v}`);
    }
    // the man met is in the house's record now, and on this post's list and the frontier's memory
    if (a && !a.noChief && c.name) {
      const x = exterus(s, String(c.power), String(c.name));
      if (!x) bad.push(`${tag} [${label}]: ${c.name} not recorded`);
      else {
        if (!(s.sflags.ripaChiefs ?? '').split(',').includes(exterKey(String(c.power), String(c.name)))) bad.push(`${tag}: ${c.name} not on the post's list`);
        if (!(s.sflags[`ripaMem_${c.prov}`] ?? '').includes(exterKey(String(c.power), String(c.name)))) bad.push(`${tag}: ${c.name} not in the frontier's memory`);
      }
    }
  });
}
/** a post started as the monthly hook starts it (its trade and raid odds set), with nothing queued */
function onPost(year: number, prov: string, id: string, month = 3): GameState {
  const s = at(year, prov, id, month);
  ripaMonthly(s);
  s.pending = [];
  return s;
}

describe('the scenes of a frontier post', () => {
  it('every everyday scene, with every chief of the card and every opening, resolves as its hint says', () => {
    const bad: string[] = [];
    const posts: [number, string, string, number][] = [
      [120, 'moesia', 'leg_legionis', 3], // the Danube, a client king beyond
      [120, 'dacia', 'praef_alae', 3], // no river: the forts and the border
      [300, 'syria', 'procurator', 3], // a kingdom and an empire: houses, not halls
      [55, 'britannia', 'praef_coh', 3], // a queen among the chiefs
      [62, 'aegyptus', 'praef_aegypti', 3], // the prefect is the governor there
      [362, 'gallia_transalpina', 'trib_lat', 0], // the Rhine in winter: the ice
    ];
    for (const [y, prov, post, m] of posts) {
      const s0 = onPost(y, prov, post, m);
      const p = ripaPost(s0)!;
      const chiefs = chiefsBeyond(s0, prov);
      expect(chiefs.length, `${prov} ${y}`).toBeGreaterThan(0);
      for (const id of STANDING_SCENES) for (const ch of chiefs) {
        const c: Ctx = { power: ch.power, name: ch.name, tribe: ch.people, king: ch.king ? 1 : 0, she: ch.she ? 1 : 0, o: 0, prov, kind: p.kind };
        for (let o = 1; o < 3; o++) { // the other openings' words
          const t = EVENTS[`ripa_${id}`].text(s0, { ...c, o });
          if (BAD.test(t) || /[.!?] [a-z]/.test(t)) bad.push(`${id} ${prov} ${y} opening ${o}: ${t}`);
        }
        play(s0, id, c, `${id} ${prov} ${y} ${ch.name}`, bad);
      }
    }
    expect(bad).toEqual([]);
  }, 60_000);

  it('every dated scene fits its frontier and year, and resolves as its hint says', () => {
    // [scene, year, month, province, post, variant expected]
    const dated: [string, number, number, string, string, string?][] = [
      ['land', 58, 2, 'gallia_transalpina', 'leg_legionis', 'frisii'], ['land', 58, 8, 'gallia_transalpina', 'leg_legionis', 'ampsivarii'],
      ['hides', 20, 3, 'gallia_transalpina', 'leg_legionis'],
      ['hermunduri', 30, 3, 'pannonia', 'leg_legionis'], ['hermunduri', 120, 3, 'pannonia', 'trib_ang'],
      ['vannius', 50, 3, 'pannonia', 'leg_legionis'],
      ['crafts', 95, 3, 'moesia', 'leg_legionis'],
      ['transdanubians', 62, 3, 'moesia', 'leg_legionis'],
      ['brittunculi', 100, 3, 'britannia', 'praef_coh'],
      ['arrian', 131, 3, 'syria', 'trib_lat'],
      ['hostages', 54, 3, 'syria', 'leg_legionis'],
      ['subsidy', 118, 3, 'moesia', 'leg_legionis', 'roxolani'], ['subsidy', 248, 3, 'moesia', 'procurator', 'goths'], ['subsidy', 248, 3, 'dacia', 'leg_legionis', 'goths'],
      ['subsidy', 364, 3, 'gallia_transalpina', 'leg_legionis', 'alamanni'],
      ['centmarket', 190, 3, 'pannonia', 'praef_alae'],
      ['maeatae', 197, 3, 'britannia', 'leg_legionis', 'gaul'], ['maeatae', 200, 3, 'britannia', 'leg_legionis', 'east'],
      ['nile', 62, 3, 'aegyptus', 'praef_aegypti'],
      ['throne', 130, 3, 'syria', 'leg_legionis', 'hadrian'], ['throne', 150, 3, 'syria', 'leg_legionis', 'pius'],
      ['nisibis', 300, 3, 'syria', 'leg_legionis'],
      ['ptolemy', 24, 3, 'africa', 'leg_legionis'],
      ['iazyges', 190, 3, 'dacia', 'leg_legionis'],
    ];
    const bad: string[] = [];
    for (const [id, y, m, prov, post, v] of dated) {
      const s0 = onPost(y, prov, post, m);
      const c = ripaFit(s0, id);
      if (!c) { bad.push(`${id} does not fit ${prov} ${y}`); continue; }
      if (v !== undefined && c.v !== v) bad.push(`${id} ${y}: variant ${c.v}, expected ${v}`);
      play(s0, id, { ...c, prov, kind: ripaPost(s0)!.kind }, `${id} ${prov} ${y}`, bad);
    }
    // every dated scene is tried above
    expect(new Set(dated.map((d) => d[0]))).toEqual(new Set(HIST_SCENES));
    // and none fits outside its frontier or its years
    for (const id of HIST_SCENES) {
      if (ripaFit(onPost(200, 'aegyptus', 'praef_aegypti'), id) && id !== 'nile') bad.push(`${id} fits Egypt in 200`);
      if (ripaFit(onPost(350, 'moesia', 'leg_legionis'), id)) bad.push(`${id} fits Moesia in 350`);
    }
    // nor while the people is at war: no Decebalus' craftsmen in 101, no Frisii in a German war
    if (ripaFit(onPost(101, 'moesia', 'leg_legionis'), 'crafts')) bad.push('crafts in the Dacian war');
    expect(bad).toEqual([]);
  }, 60_000);

  it('about one scene a season on a post, never two; none in its first months, none from a people at war', () => {
    const posts: [number, string, string][] = [[120, 'moesia', 'leg_legionis'], [150, 'syria', 'trib_lat'], [190, 'pannonia', 'praef_alae'], [130, 'britannia', 'praef_coh'], [24, 'africa', 'leg_legionis']];
    for (const [y, prov, post] of posts) {
      const s = at(y, prov, post, 0);
      const start = s.year * 12 + s.month;
      const per = new Map<number, number>();
      const kinds = new Set<string>();
      for (let m = 0; m < 12 * 8; m++) {
        ripaMonthly(s);
        const am = s.year * 12 + s.month;
        for (const p of s.pending) {
          if (!p.eventId.startsWith('ripa_')) continue;
          expect(am - start, `${prov}: a scene in the post's first months`).toBeGreaterThanOrEqual(RIPA.first);
          per.set(seasonOf(am), (per.get(seasonOf(am)) ?? 0) + 1);
          kinds.add(p.eventId);
          const e = EVENTS[p.eventId];
          expect(e.valid?.(s, p.ctx) ?? true).toBe(true);
          (e.options.find((o) => !o.blocked?.(s, p.ctx)) ?? e.options[0]).effect(s, p.ctx);
        }
        s.pending = [];
        tick(s);
      }
      const first = seasonOf(start + RIPA.first) + 1, last = seasonOf(s.year * 12 + s.month) - 1;
      let full = 0;
      for (let si = first; si <= last; si++) if (per.get(si)) full++;
      expect(Math.max(...per.values()), `${prov}: two scenes in a season`).toBe(1);
      expect(full / (last - first + 1), `${prov}: seasons with a scene`).toBeGreaterThan(0.85);
      expect(kinds.size, `${prov}: kinds of scene in eight years`).toBeGreaterThanOrEqual(4);
    }
    // a people at war with Rome brings no scene: the Rhine in AD 69, the Dacians in 101 (the Roxolani still come)
    const rhine = at(69, 'gallia_transalpina', 'leg_legionis', 0);
    const moesia = at(101, 'moesia', 'leg_legionis', 0);
    for (let m = 0; m < 12; m++) {
      for (const s of [rhine, moesia]) {
        ripaMonthly(s);
        for (const p of s.pending) if (p.eventId.startsWith('ripa_')) {
          expect(p.ctx.power, `${s.year} ${p.eventId}`).not.toBe(s === rhine ? 'germans' : 'dacians');
          EVENTS[p.eventId].options[0].effect(s, p.ctx);
        }
        s.pending = [];
        tick(s);
      }
    }
  }, 60_000);

  it('a busy month gives way: nothing queued over another scene, nor within two months of a court\'s last', () => {
    const s = onPost(120, 'moesia', 'leg_legionis', 3);
    s.flags.ripaStart = (s.year - 1) * 12;
    s.pending = [{ eventId: 'some_other_scene', ctx: {} }];
    for (let i = 0; i < 6; i++) { ripaMonthly(s); tick(s); }
    expect(s.pending.filter((p) => p.eventId.startsWith('ripa_'))).toEqual([]);
    s.pending = [];
    const am = s.year * 12 + s.month;
    for (const id of beyondOf(s, 'moesia')) (s.foreign![id] ??= { attitude: 0 } as never).lastAt = am;
    ripaMonthly(s);
    expect(s.pending).toEqual([]);
  });
});

describe('the house remembers the men beyond', () => {
  /** a post on the Rhine in 55, played for two years: the men met are in the house's record */
  function served(): GameState {
    const s = at(55, 'gallia_transalpina', 'leg_legionis', 0);
    for (let m = 0; m < 24; m++) {
      ripaMonthly(s);
      for (const p of s.pending) if (p.eventId.startsWith('ripa_')) EVENTS[p.eventId].options[0].effect(s, p.ctx);
      s.pending = [];
      tick(s);
    }
    return s;
  }

  it('the next time a man of the house takes up that frontier, he hears whom the house knows there', () => {
    const s = served();
    const met = (s.sflags.ripaChiefs ?? '').split(',').filter(Boolean);
    expect(met.length).toBeGreaterThan(0);
    for (const k of met) expect(s.exteri?.[k]?.notes.some((n) => /met on the Rhine as one of/.test(n.t)), k).toBe(true);
    // he leaves the post; the post's state goes, the frontier's memory stays
    s.player.post = undefined;
    ripaMonthly(s);
    expect(s.sflags.ripaKey).toBeUndefined();
    expect(s.sflags.ripaMem_gallia_transalpina).toBeTruthy();
    // three years on he is on the Rhine again, as a tribune
    s.year += 3;
    move(s, s.year, 'gallia_transalpina', 'trib_lat', 3);
    ripaMonthly(s);
    expect(toldNow(s)).toMatch(/Your own notes from the Rhine name the men beyond it who know your house: /);
    const card = ripaCard(s)!;
    expect(card.chiefs[0].met).toBe(true);
    expect(card.chiefs[0].regard).toBeTruthy();
    expect(card.memory).toMatch(/^Your house remembers .+, from your own years on the Rhine\.$/);
  });

  it('the heir hears of the men his father dealt with, and is named to them when he takes up the frontier', () => {
    const s = served();
    const father = s.people[s.playerId];
    const heir = { ...JSON.parse(JSON.stringify(father)), id: 'p_r491_heir', fatherId: father.id };
    s.people[heir.id] = heir;
    s.playerId = heir.id;
    s.player.post = undefined;
    s.month = (s.month + 1) % 12;
    ripaMonthly(s);
    expect(toldNow(s)).toMatch(/Among the papers your father kept on the Rhine: the men beyond it he dealt with, .+\. They will know your name\./);
    expect(s.sflags.ripaWho).toBeUndefined();
    // years later the son is legate on the Rhine himself
    s.year += 4;
    move(s, s.year, 'gallia_transalpina', 'leg_legionis', 3);
    ripaMonthly(s);
    expect(toldNow(s)).toMatch(/Your father's notes from the Rhine name the men beyond it who know your house: /);
    expect(ripaCard(s)!.memory).toMatch(/from your father's years on the Rhine/);
    // a dead man is not named
    for (const k of (s.sflags.ripaChiefs ?? '').split(',').filter(Boolean)) s.exteri![k].at = 'dead';
    expect(ripaCard(s)!.memory).toBeUndefined();
  });
});
