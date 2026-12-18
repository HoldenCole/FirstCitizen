import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/adulatio';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { reigningPrinceps } from '../src/engine/court';
import { temperOf } from '../src/engine/maiestas';
import { provState } from '../src/engine/provstate';
import {
  adulatioMonthly, againstOdds, floodSilence, freedmenOf, keptSilent, movedHonours, oldHouses,
  AGAINST, AGAINST_CAESAR, EXTRA, GAP, GAULS, GAUL_PROVINCE, MODEST, MOVE, OUTDO, REBUKE, SILENT, THRASEA, WITH_HOUSE,
} from '../src/engine/adulatio';
import type { GameState, Person } from '../src/engine/types';

type Ctx = Record<string, string | number>;
const IDS = ['adulatio_freedman', 'adulatio_gauls', 'adulatio_flood', 'adulatio_thanks'];

const game = (seed: number, scenario = 'trajan'): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario });
  s.pending = []; s.player.inRome = true;
  const pc = s.people[s.playerId]; pc.senator = true; pc.currentOffice = undefined;
  return s;
};
/** Seat a Caesar of history (or of none) in his years: the reigning Princeps takes his key and nature. */
const reign = (s: GameState, hist: string | undefined, year: number, traits?: string[]): Person => {
  const pr = reigningPrinceps(s)!;
  pr.hist = hist;
  if (traits) pr.traits = traits;
  s.year = year;
  return pr;
};
/** Run the monthly hook until the wanted scene comes; other scenes are cleared, and their cooldown with them. */
const drive = (s: GameState, id: string, want: (c: Ctx) => boolean = () => true, n = 50000): Ctx => {
  for (let k = 0; k < n; k++) {
    adulatioMonthly(s);
    const pe = s.pending[0];
    if (pe) {
      if (pe.eventId === id && want(pe.ctx)) return pe.ctx;
      s.pending = []; delete s.flags.adulatioAt;
    }
    s.stats.monthsPlayed++;
  }
  throw new Error(`${id} never came`);
};
/** Everything the hook brings over many months, with the cooldown cleared after each scene. */
const seen = (s: GameState, months: number): string[] => {
  const out: string[] = [];
  for (let k = 0; k < months; k++) {
    adulatioMonthly(s);
    if (s.pending.length) { out.push(`${s.pending[0].eventId}:${String(s.pending[0].ctx.kind ?? s.pending[0].ctx.name ?? '')}`); s.pending = []; delete s.flags.adulatioAt; }
    s.stats.monthsPlayed++;
  }
  return out;
};
const op = (d: number, before: number) => Math.max(-100, Math.min(100, before + d));
const st = (d: number, before: number) => Math.max(-100, Math.min(100, before + d));

it('every option is hinted, states its numbers, and no text or hint draws dice', () => {
  const TOUCHES = /\.(money|dignitas|popularity|influence|stress|health|clients|standing)\(/;
  const DICE = /(?:^|[^\w.])(?:fx\.)?(pick|rand|chance|randInt|shuffle|weightedPick|gauss|roll)\(s\b/;
  for (const id of IDS) {
    const e = EVENTS[id];
    expect(e, id).toBeTruthy();
    expect(e.valid, id).toBeTruthy();
    for (const fn of [e.title, e.text]) expect(DICE.test(String(fn)), id).toBe(false);
    for (const o of e.options) {
      expect(o.hint, `${id}: ${o.label}`).toBeTruthy();
      for (const fn of [o.hint, o.labelFn, o.blocked, o.hidden]) if (fn) expect(DICE.test(String(fn)), `${id}: ${o.label}`).toBe(false);
      expect(!o.hidden || !!o.blocked).toBe(true);
      // as tests/hintNumbers does: a fresh Republican game and an empty context still give numbers
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 1, scenario: 'social' });
      if (TOUCHES.test(o.effect.toString())) expect(o.hint!(s, {}), `${id}: ${o.label}`).toMatch(/\d/);
    }
  }
});

it('the flood of honours under Trajan: outdoing the House pleases him; the cooldown holds', () => {
  const s = game(1);
  const pr = reigningPrinceps(s)!, pc = s.people[s.playerId];
  expect(pr.hist).toBe('trajan_f');
  expect(freedmenOf(s, pr)).toEqual([]); // he kept his freedmen in their place
  const c = drive(s, 'adulatio_flood');
  for (const o of EVENTS.adulatio_flood.options) expect(o.hint!(s, c)).toMatch(/\d/);
  expect(EVENTS.adulatio_flood.text(s, c)).toContain('Trajan');
  const o0 = pr.opinion, d0 = pc.dignitas, t0 = s.player.standing.optimates;
  const out = resolveEvent(s, 0);
  expect(out).toContain('Traditionalists'); // the imperial bloc names
  expect(pr.opinion).toBe(op(OUTDO.caesar, o0));
  expect(pc.dignitas).toBe(d0 + OUTDO.dignitas);
  expect(s.player.standing.optimates).toBe(st(OUTDO.trad, t0));
  for (let k = 0; k < GAP; k++) { adulatioMonthly(s); s.stats.monthsPlayed++; }
  expect(s.pending.length).toBe(0);
});

it('no scene in the Republic, for the Princeps himself, outside Rome, or after the soldier-emperors begin', () => {
  const rep = game(2, 'social');
  expect(seen(rep, 3000)).toEqual([]);
  const own = game(3); own.princepsId = own.playerId;
  expect(seen(own, 3000)).toEqual([]);
  const away = game(4); away.player.inRome = false;
  expect(seen(away, 3000)).toEqual([]);
  const late = game(5); late.year = 236;
  expect(seen(late, 3000)).toEqual([]);
});

it('the scene is dropped if Caesar dies while it waits', () => {
  const s = game(6);
  const c = drive(s, 'adulatio_flood');
  reigningPrinceps(s)!.alive = false;
  expect(EVENTS.adulatio_flood.valid!(s, c)).toBe(false);
  expect(resolveEvent(s, 0)).toBe('');
  expect(s.pending.length).toBe(0);
});

it('Tiberius rebukes the flood of flattery ("men fit to be slaves") and likes restraint', () => {
  const s = game(7);
  const pr = reign(s, 'tiberius_c', 20), pc = s.people[s.playerId];
  expect(freedmenOf(s, pr)).toEqual([]);
  let c = drive(s, 'adulatio_flood');
  expect(EVENTS.adulatio_flood.text(s, c)).toContain('shut door');
  expect(EVENTS.adulatio_flood.options[0].hint!(s, c)).toContain(`Caesar's opinion −${-REBUKE.caesar}`);
  pc.dignitas = 100;
  let o0 = pr.opinion;
  const out = resolveEvent(s, 0);
  expect(out).toContain('fit to be slaves');
  expect(out).toContain('thirteen Caesars');
  expect(pr.opinion).toBe(op(REBUKE.caesar, o0));
  expect(pc.dignitas).toBe(100 + REBUKE.dignitas);
  c = drive(s, 'adulatio_flood');
  o0 = pr.opinion;
  resolveEvent(s, 1);
  expect(pr.opinion).toBe(op(MODEST.tiberius, o0));
});

it('silence at a thanksgiving under a harsh Caesar costs his favour, is written in the chronicle, and costs more next time', () => {
  const s = game(8);
  const pr = reign(s, undefined, 120, ['wrathful', 'deceitful']), pc = s.people[s.playerId];
  expect(temperOf(pr)).toBe('harsh');
  const c = drive(s, 'adulatio_thanks');
  expect(c.kind).toBe('plot');
  expect(EVENTS.adulatio_thanks.title(s, c)).toBe('Thanksgiving for Caesar\'s Safety');
  expect(optionLabel(s, EVENTS.adulatio_thanks.options[2], c)).toBe('Keep silent, as Thrasea Paetus did.');
  const o0 = pr.opinion, d0 = pc.dignitas, t0 = s.player.standing.optimates;
  resolveEvent(s, 2);
  expect(pr.opinion).toBe(op(THRASEA.harsh, o0));
  expect(pc.dignitas).toBe(d0 + THRASEA.dignitas);
  expect(s.player.standing.optimates).toBe(st(THRASEA.trad, t0));
  expect(keptSilent(s)).toBe(true);
  expect(s.player.houseHistory.at(-1)).toContain('kept silent while the Senate voted thanksgivings for Caesar\'s safety');

  // the next flood under the same Caesar: he has not forgotten, and silence costs more
  const f = drive(s, 'adulatio_flood');
  expect(EVENTS.adulatio_flood.text(s, f)).toContain('has not forgotten that you kept silent');
  expect(floodSilence(s, f)).toBe(SILENT.harsh + SILENT.again);
  expect(EVENTS.adulatio_flood.options[2].hint!(s, f)).toContain(`Caesar's opinion −${-(SILENT.harsh + SILENT.again)}`);
  const o1 = pr.opinion, t1 = s.player.standing.optimates;
  resolveEvent(s, 2);
  expect(pr.opinion).toBe(op(SILENT.harsh + SILENT.again, o1));
  expect(s.player.standing.optimates).toBe(st(SILENT.trad, t1));

  // a new Caesar did not see it; and the heir did not keep silent
  s.sflags.adulatioSilentUnder = 'someone_else';
  expect(floodSilence(s, f)).toBe(SILENT.harsh);
  s.playerId = 'p_heir';
  expect(keptSilent(s)).toBe(false);
});

it('the Gauls in the Senate: Claudius in AD 47-48 only, once a game; speaking for them wins him and Gaul and loses the old houses', () => {
  const s = game(9);
  const pr = reign(s, 'claudius_e', 48);
  const c = drive(s, 'adulatio_gauls');
  expect(s.flags.adulatioGauls).toBe(1);
  expect(EVENTS.adulatio_gauls.text(s, c)).toContain('was once new');
  const hs = oldHouses(s, pr);
  expect(hs.length).toBeGreaterThan(0);
  expect(hs.some((f) => f.id === pr.familyId || f.id === s.playerFamilyId)).toBe(false);
  for (const o of EVENTS.adulatio_gauls.options.slice(0, 2)) expect(o.hint!(s, c)).toContain(`the ${hs[0].nomen.slice(0, 3)}`);
  const rel = hs.map((f) => f.relation), o0 = pr.opinion, cl = s.player.clients, rep = provState(s, GAUL_PROVINCE).rep;
  resolveEvent(s, 0);
  expect(pr.opinion).toBe(op(GAULS.forCaesar, o0));
  expect(s.player.clients).toBe(cl + GAULS.clients);
  expect(provState(s, GAUL_PROVINCE).rep).toBe(Math.min(100, rep + GAULS.regard));
  hs.forEach((f, i) => expect(f.relation).toBe(Math.max(-100, rel[i] - GAULS.houses)));
  expect(s.log.some((l) => l.text.includes('Aedui'))).toBe(true);
  // once a game: the rest of the year brings other honours, never the Gauls again
  expect(seen(s, 2000).some((x) => x.startsWith('adulatio_gauls'))).toBe(false);
  // and never outside the debate's years
  const t = game(10);
  reign(t, 'claudius_e', 50);
  expect(seen(t, 2000).some((x) => x.startsWith('adulatio_gauls'))).toBe(false);
});

it('speaking against the Gauls is the reverse', () => {
  const s = game(11);
  const pr = reign(s, 'claudius_e', 47);
  const c = drive(s, 'adulatio_gauls');
  const hs = oldHouses(s, pr), rel = hs.map((f) => f.relation), o0 = pr.opinion, rep = provState(s, GAUL_PROVINCE).rep;
  expect(EVENTS.adulatio_gauls.options[1].hint!(s, c)).toContain(`+${GAULS.houses} each`);
  resolveEvent(s, 1);
  expect(pr.opinion).toBe(op(GAULS.againstCaesar, o0));
  expect(provState(s, GAUL_PROVINCE).rep).toBe(Math.max(-100, rep - GAULS.regard));
  hs.forEach((f, i) => expect(f.relation).toBe(Math.min(100, rel[i] + GAULS.houses)));
});

it('the honours of Pallas (Claudius, AD 51-54): moving them puts your name on the bronze and in the chronicle, and the House remembers', () => {
  const s = game(12);
  const pr = reign(s, 'claudius_e', 52), pc = s.people[s.playerId];
  const c = drive(s, 'adulatio_freedman');
  expect(c.name).toBe('Pallas');
  expect(s.flags.adulatioPallas).toBe(1);
  expect(EVENTS.adulatio_freedman.title(s, c)).toBe('The Honours of Pallas');
  expect(EVENTS.adulatio_freedman.text(s, c)).toContain('Barea Soranus');
  for (const o of EVENTS.adulatio_freedman.options) expect(o.hint!(s, c)).toMatch(/\d/);
  s.player.influence = 0;
  const o0 = pr.opinion, d0 = pc.dignitas, t0 = s.player.standing.optimates, k0 = s.player.standing.populares;
  resolveEvent(s, 0);
  expect(pr.opinion).toBe(op(MOVE.caesar, o0));
  expect(pc.dignitas).toBe(d0 + MOVE.dignitas);
  expect(s.player.influence).toBe(MOVE.influence);
  expect(s.player.standing.optimates).toBe(st(MOVE.trad, t0));
  expect(s.player.standing.populares).toBe(st(MOVE.court, k0));
  expect(movedHonours(s)).toBe(true);
  expect(s.player.houseHistory.at(-1)).toContain('Pallas');
  expect(s.player.houseHistory.at(-1)).toContain('bronze');
  // a later flood of honours remembers the man who moved them
  const f = drive(s, 'adulatio_flood');
  expect(EVENTS.adulatio_flood.text(s, f)).toContain('you moved the honours of Pallas');
  // Pallas comes once a game; Claudius' other freedmen may still be honoured in their years
  const later = seen(s, 3000);
  expect(later.some((x) => x === 'adulatio_freedman:Pallas')).toBe(false);
  expect(later.some((x) => x === 'adulatio_freedman:Narcissus')).toBe(true);
});

it('speaking against the money is an oratory check against the House\'s fear, as the hint says', () => {
  const outcomes = new Set<string>();
  for (const seed of [13, 14, 15, 16, 17, 18]) {
    const s = game(seed);
    const pr = reign(s, 'claudius_e', 53), pc = s.people[s.playerId];
    const c = drive(s, 'adulatio_freedman');
    expect(EVENTS.adulatio_freedman.options[2].hint!(s, c)).toContain(`${Math.round(againstOdds(s) * 100)}%`);
    const o0 = pr.opinion, d0 = pc.dignitas, t0 = s.player.standing.optimates;
    resolveEvent(s, 2);
    expect(pr.opinion).toBe(op(AGAINST_CAESAR.ambiguous, o0));
    expect(s.player.standing.optimates).toBe(st(AGAINST.trad, t0));
    const won = s.log.some((l) => l.text.includes('struck from the decree'));
    expect(pc.dignitas).toBe(Math.max(0, d0 + (won ? AGAINST.won : AGAINST.lost)));
    outcomes.add(won ? 'won' : 'lost');
    expect(movedHonours(s)).toBe(false);
  }
  expect(outcomes.size).toBe(2);
});

it('a Caesar ruled by his freedmen: the House honours one of them; a vote with the House is a small thing', () => {
  const s = game(19);
  const pr = reign(s, undefined, 120, ['epicurean', 'craven']);
  const men = freedmenOf(s, pr).map(([n]) => n);
  expect(men.length).toBeGreaterThan(0);
  const c = drive(s, 'adulatio_freedman');
  expect(men).toContain(String(c.name));
  expect(EVENTS.adulatio_freedman.title(s, c)).toBe(`Honours for ${String(c.name)}`);
  const o0 = pr.opinion, t0 = s.player.standing.optimates;
  resolveEvent(s, 1);
  expect(pr.opinion).toBe(op(WITH_HOUSE.caesar, o0));
  expect(s.player.standing.optimates).toBe(st(WITH_HOUSE.trad, t0));
  expect(movedHonours(s)).toBe(false);
  // Claudius' freedmen by their years: Polybius died in 47, Callistus about 51
  const cl = game(20);
  const cpr = reign(cl, 'claudius_e', 45);
  expect(freedmenOf(cl, cpr).map(([n]) => n)).toEqual(['Polybius', 'Callistus', 'Narcissus']);
  cl.year = 52;
  expect(freedmenOf(cl, cpr).map(([n]) => n)).toEqual(['Narcissus']);
});

it('Agrippina, AD 59: walking out behind Thrasea Paetus costs Nero\'s favour; in 65 Cerialis\' temple is an omen', () => {
  const s = game(21);
  const pr = reign(s, 'nero_f', 59, ['epicurean', 'wrathful', 'charismatic']);
  s.month = 5;
  const c = drive(s, 'adulatio_thanks');
  expect(c.kind).toBe('agrippina');
  expect(EVENTS.adulatio_thanks.text(s, c)).toContain('Thrasea Paetus');
  expect(optionLabel(s, EVENTS.adulatio_thanks.options[2], c)).toBe('Walk out of the Curia behind Thrasea Paetus.');
  expect(EVENTS.adulatio_thanks.options[2].hint!(s, c)).toContain(`Caesar's opinion −${-THRASEA.harsh}`);
  const o0 = pr.opinion;
  const out = resolveEvent(s, 2);
  expect(out).toContain('no start of freedom');
  expect(pr.opinion).toBe(op(THRASEA.harsh, o0));
  expect(keptSilent(s)).toBe(true);
  expect(s.sflags.adulatioSilentOn).toContain('Agrippina');
  expect(s.player.houseHistory.at(-1)).toContain('Thrasea Paetus');

  s.year = 65; delete s.flags.adulatioAt;
  const p = drive(s, 'adulatio_thanks', (x) => x.kind === 'piso');
  expect(EVENTS.adulatio_thanks.text(s, p)).toContain('Anicius Cerialis');
  const o1 = pr.opinion;
  expect(resolveEvent(s, 1)).toContain('omen');
  expect(pr.opinion).toBe(op(EXTRA.caesar, o1));
  // each comes once a game
  expect(seen(s, 2000).some((x) => x === 'adulatio_thanks:piso' || x === 'adulatio_thanks:agrippina')).toBe(false);
});

it('a death in Caesar\'s house brings honours for the dead', () => {
  const s = game(22);
  const pr = reigningPrinceps(s)!, pc = s.people[s.playerId];
  const proto = Object.values(s.people).find((p) => p.gender === 'f' && p.familyId !== s.playerFamilyId)!;
  s.people.dw = { ...structuredClone(proto), id: 'dw', familyId: pr.familyId, alive: false, deathYear: s.year, hist: undefined, offices: [], childrenIds: [], spouseId: pr.id };
  pr.spouseId = 'dw';
  const c = drive(s, 'adulatio_thanks', (x) => x.kind === 'death');
  expect(c.dead).toBe('dw');
  expect(c.rel).toBe('wife');
  expect(EVENTS.adulatio_thanks.title(s, c)).toBe('Honours for the Dead');
  expect(optionLabel(s, EVENTS.adulatio_thanks.options[1], c)).toContain('her name in the hymn of the Salii');
  const o0 = pr.opinion, d0 = pc.dignitas, t0 = s.player.standing.optimates;
  resolveEvent(s, 1);
  expect(pr.opinion).toBe(op(EXTRA.caesar, o0));
  expect(pc.dignitas).toBe(d0 + EXTRA.dignitas);
  expect(s.player.standing.optimates).toBe(st(EXTRA.trad, t0));
});
