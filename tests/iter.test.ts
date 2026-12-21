import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import {
  iterMonthly, homeward, seaSeason, stormOdds, captainOdds, prayOdds, cargoLoss, vowSum, stolenSum, robbedSum, banditOdds, permitAge,
  WAIT_STRESS, EARLY, INN, FLEAS, CARRIAGE, HELP, SOMEONE_GAIN, PASSED_BY, MULES, LETTER, VOW_PAID, VOW_BROKEN, PAINTED, PAINTED_PIETAS,
  WRECK_HURT, STORM_HURT, TABLET_HELP, HOST_CALM, ROBBED_HURT, NIGHT_STRESS,
} from '../src/engine/iter';
import { rel } from '../src/engine/religionState';
import { addYears, player } from '../src/engine/util';
import type { Command, GameState, Person } from '../src/engine/types';

type Ctx = Record<string, string | number>;
type Kind = 'staff' | 'post';

function setup(scenario = 'social', seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario });
  const pc = s.people[s.playerId];
  s.pending = []; s.player.inRome = true; s.player.money = 50_000; s.player.stress = 20; s.player.diplomas = ['letters', 'grammar'];
  pc.senator = true; pc.exiled = false; pc.birthYear = s.year - 34; pc.health = 90;
  delete s.player.command; delete s.player.staffPost; delete s.player.post; delete s.player.soldier; delete s.player.trial; delete s.player.candidacy;
  return s;
}
const governorOf = (s: GameState): Person => Object.values(s.people).find((p) => p.alive && p.gender === 'm' && !p.exiled && p.familyId !== s.playerFamilyId)!;
const opt = (id: string, label: string) => EVENTS[id].options.find((o) => o.label.startsWith(label))!;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const den = (n: number) => n.toLocaleString('en-US');

function leave(s: GameState, prov: string, kind: Kind): void {
  if (kind === 'staff') s.player.staffPost = { governorId: governorOf(s).id, province: prov, role: 'quaestor', untilYear: addYears(s.year, 1) };
  else s.player.post = { id: prov === 'aegyptus' ? 'praef_aegypti' : 'praef_alae', since: 0, until: 99_999, merit: 50, province: prov };
  s.player.inRome = false;
}
/** One departure from Rome in `month`: a month at home, then gone. Returns the scene the crossing brought, if any. */
function cross(s: GameState, prov: string, month: number, kind: Kind = 'staff') {
  s.pending = []; delete s.flags.iterAt;
  delete s.player.staffPost; delete s.player.post; s.player.inRome = true; s.month = month;
  iterMonthly(s);
  leave(s, prov, kind); s.stats.monthsPlayed++;
  iterMonthly(s);
  return s.pending[0];
}
function setOut(s: GameState, prov: string, month: number, id: string, kind: Kind = 'staff') {
  for (let k = 0; k < 400; k++) { const e = cross(s, prov, month, kind); if (e?.eventId === id) return e; }
  throw new Error(`no ${id}`);
}
/** December, with a command (or staff post) that lapses at the turn of the year, until the crossing brings `id`. */
function comeHome(s: GameState, prov: string, id: string, what: 'command' | 'staff' = 'command') {
  for (let k = 0; k < 400; k++) {
    s.pending = []; delete s.flags.iterAt; s.month = 11; s.player.inRome = false;
    if (what === 'command') s.player.command = { province: prov, legions: 2, loyalty: 50, untilYear: s.year, extorted: 0 } as Command;
    else s.player.staffPost = { governorId: governorOf(s).id, province: prov, role: 'legate', untilYear: s.year };
    iterMonthly(s);
    if (s.pending[0]?.eventId === id) return s.pending[0];
  }
  throw new Error(`no ${id}`);
}
/** The turn of the year, as endCommand and endStaffPost leave it: home. */
function newYear(s: GameState): void { delete s.player.command; delete s.player.staffPost; s.player.inRome = true; s.month = 0; s.year = addYears(s.year, 1); }

it('the sea is shut from November to March and safe only in high summer (Vegetius 4.39)', () => {
  expect([10, 11, 0, 1, 2].map(seaSeason)).toEqual(['closed', 'closed', 'closed', 'closed', 'closed']);
  expect([5, 6, 7].map(seaSeason)).toEqual(['open', 'open', 'open']);
  expect([3, 4, 8, 9].map(seaSeason)).toEqual(['doubtful', 'doubtful', 'doubtful', 'doubtful']);
  expect(stormOdds('open', false)).toBeLessThan(stormOdds('doubtful', false));
  expect(stormOdds('doubtful', false)).toBeLessThan(stormOdds('closed', false));
  expect(stormOdds('closed', true)).toBeGreaterThan(stormOdds('closed', false));
  expect(captainOdds('closed')).toBeLessThan(captainOdds('open'));
});

it('setting out in winter the sea is shut: waiting costs stress and the governor\'s goodwill, sailing risks the storm', () => {
  const s = setup();
  const e = setOut(s, 'africa', 0, 'iter_mare_clausum');
  expect(e.ctx).toMatchObject({ dir: 'out', port: 'Ostia', season: 'closed', prov: 'africa', long: 0 });
  expect(EVENTS.iter_mare_clausum.valid!(s, e.ctx)).toBe(true);
  expect(EVENTS.iter_mare_clausum.text(s, e.ctx)).toContain('Africa');
  const g = s.people[s.player.staffPost!.governorId];
  const sail = opt('iter_mare_clausum', 'Sail now');
  const hint = sail.hint!(s, e.ctx);
  expect(hint).toContain(`Storm risk ${pct(stormOdds('closed', false))}`);
  expect(hint).toContain(`${den(cargoLoss(s))} denarii of baggage`);
  expect(hint).toContain(`vow ${den(vowSum(s))} denarii to Neptune`);
  expect(hint).toContain(`opinion +${EARLY.staff}`);
  const wait = opt('iter_mare_clausum', 'Wait');
  expect(wait.labelFn!(s, e.ctx)).toBe('Wait at Ostia for spring.');
  g.opinion = 0;
  wait.effect(s, e.ctx);
  expect(s.player.stress).toBe(20 + WAIT_STRESS);
  expect(g.opinion).toBe(-EARLY.staff);
  // sailing: the storm comes as often as the helper says; otherwise he lands early and his governor is pleased
  let storms = 0;
  const N = 300;
  for (let k = 0; k < N; k++) {
    s.pending = []; s.rng = 1000 + k * 7919; g.opinion = 0;
    sail.effect(s, e.ctx);
    if (s.pending[0]?.eventId === 'iter_tempestas') { storms++; expect(s.pending[0].ctx).toMatchObject({ late: 1, season: 'closed', dir: 'out' }); expect(g.opinion).toBe(0); }
    else expect(g.opinion).toBe(EARLY.staff);
  }
  expect(storms / N).toBeGreaterThan(stormOdds('closed', false) - 0.1);
  expect(storms / N).toBeLessThan(stormOdds('closed', false) + 0.1);
  // he came home before the scene was shown: it is dropped
  s.player.inRome = true;
  expect(EVENTS.iter_mare_clausum.valid!(s, e.ctx)).toBe(false);
});

it('Caesar\'s prefect of Egypt sails from Puteoli on the long voyage; waiting for spring costs merit in the post', () => {
  const s = setup('trajan', 3);
  const e = setOut(s, 'aegyptus', 1, 'iter_mare_clausum', 'post');
  expect(e.ctx).toMatchObject({ port: 'Puteoli', long: 1 });
  expect(EVENTS.iter_mare_clausum.text(s, e.ctx)).toContain('Prefect of Egypt');
  expect(opt('iter_mare_clausum', 'Sail now').hint!(s, e.ctx)).toContain(`Storm risk ${pct(stormOdds('closed', true))}`);
  opt('iter_mare_clausum', 'Wait').effect(s, e.ctx);
  expect(s.player.post!.merit).toBe(50 - EARLY.post);
});

it('a governor\'s year ends in winter: the scene meets him as he comes home, and Rome is waiting for him', () => {
  const s = setup();
  const e = comeHome(s, 'asia', 'iter_mare_clausum');
  expect(e.ctx).toMatchObject({ dir: 'home', port: 'Ephesus', what: 'command', long: 1 });
  expect(homeward(s)).toBe('asia');
  expect(EVENTS.iter_mare_clausum.valid!(s, e.ctx)).toBe(true); // still December
  newYear(s);
  expect(homeward(s)).toBeUndefined();
  expect(EVENTS.iter_mare_clausum.valid!(s, e.ctx)).toBe(true); // home in January
  expect(EVENTS.iter_mare_clausum.text(s, e.ctx)).toContain('needed in Rome');
  const wait = opt('iter_mare_clausum', 'Wait');
  // a senator misses the new consuls' first sittings
  expect(wait.hint!(s, e.ctx)).toContain(`influence −${EARLY.senate}`);
  s.player.influence = 10;
  wait.effect(s, e.ctx);
  expect(s.player.influence).toBe(10 - EARLY.senate);
  // a defendant at the harbour loses ground at his trial; one who sails and lands early gains it
  s.player.trial = { id: 't1', charge: 'repetundae', prosecutorId: governorOf(s).id, defendantId: s.playerId, month: 3, year: s.year, playerRole: 'defendant', strength: 50, prepared: 0 };
  expect(wait.hint!(s, e.ctx)).toContain(`your chance at trial −${Math.round(EARLY.trial * 100)}%`);
  wait.effect(s, e.ctx);
  expect(s.player.trial!.edge).toBeCloseTo(-EARLY.trial);
  for (let k = 0; k < 50 && s.player.trial!.edge! < 0; k++) { s.pending = []; s.rng = 50 + k * 101; opt('iter_mare_clausum', 'Sail now').effect(s, e.ctx); }
  expect(s.player.trial!.edge).toBeCloseTo(0);
  // a man who left again at once (a new command): the scene is dropped; nor does it pass to an heir
  s.player.inRome = false;
  expect(EVENTS.iter_mare_clausum.valid!(s, e.ctx)).toBe(false);
  s.player.inRome = true;
  expect(EVENTS.iter_mare_clausum.valid!(s, { ...e.ctx, who: 'someone_else' })).toBe(false);
});

it('the storm: throw the baggage over, pray and vow, or trust the captain; a wreck leaves a tablet in Neptune\'s temple', () => {
  const s = setup();
  const e = setOut(s, 'africa', 8, 'iter_tempestas'); // September: the doubtful season
  expect(e.ctx.season).toBe('doubtful');
  const money = s.player.money, loss = cargoLoss(s);
  opt('iter_tempestas', 'Throw').effect(s, e.ctx);
  expect(s.player.money).toBe(money - loss);
  // the prayer: a vow to Neptune, at the odds the hint shows
  rel(s).pietas = 20;
  const sum = vowSum(s), pray = opt('iter_tempestas', 'Pray');
  expect(pray.labelFn!(s, e.ctx)).toBe('Pray to Neptune, and vow an offering.');
  expect(pray.hint!(s, e.ctx)).toContain(`${pct(prayOdds(s))} the wind drops`);
  const h0 = player(s).health;
  pray.effect(s, e.ctx);
  expect(s.flags.iterVow).toBe(sum);
  expect(s.sflags.iterVowGod).toBe('Neptune');
  expect([h0, h0 - STORM_HURT]).toContain(player(s).health);
  // the captain, until the ship breaks up
  const trust = opt('iter_tempestas', 'Trust');
  expect(trust.hint!(s, e.ctx)).toContain(`${pct(captainOdds('doubtful'))} he runs before the wind`);
  const before = prayOdds(s);
  let wrecked = false;
  for (let k = 0; k < 100 && !wrecked; k++) {
    s.rng = 77 + k * 131; player(s).health = 90;
    const m = s.player.money, lost = cargoLoss(s);
    trust.effect(s, e.ctx);
    if (s.sflags.iterTablet) { wrecked = true; expect(player(s).health).toBe(90 - WRECK_HURT); expect(s.player.money).toBe(m - lost); }
    else { expect(player(s).health).toBe(90); expect(s.player.money).toBe(m); }
  }
  expect(wrecked).toBe(true);
  expect(s.sflags.iterTablet).toBe(`Neptune|${s.year}`);
  expect(s.player.houseHistory.some((h) => h.includes('votive tablet in the temple of Neptune after a shipwreck'))).toBe(true);
  // the tablet on the god's wall helps the next prayer at sea
  expect(prayOdds(s)).toBeCloseTo(before + TABLET_HELP);
  expect(EVENTS.iter_tempestas.text(s, e.ctx)).toContain('still in Neptune\'s temple');
});

it('a vow made at sea falls due when he lands: paid, the tablet goes up; forgotten, pietas falls; an heir inherits it', () => {
  const s = setup();
  s.flags.iterVow = 800; s.sflags.iterVowGod = 'Neptune'; s.sflags.iterVowBy = s.playerId;
  iterMonthly(s);
  expect(s.pending[0]?.eventId).toBe('iter_votum');
  expect(EVENTS.iter_votum.text(s, {})).toContain('800 denarii');
  const r = rel(s); r.pietas = 40;
  const m = s.player.money;
  expect(opt('iter_votum', 'Pay').hint!(s, {})).toContain('−800 denarii');
  opt('iter_votum', 'Pay').effect(s, {});
  expect(s.player.money).toBe(m - 800);
  expect(r.pietas).toBe(40 + VOW_PAID);
  expect(s.flags.iterVow).toBeUndefined();
  expect(s.sflags.iterTablet).toBe(`Neptune|${s.year}`);
  expect(EVENTS.iter_votum.valid!(s, {})).toBe(false);
  // forgotten
  s.flags.iterVow = 500; s.sflags.iterVowGod = 'Neptune'; s.sflags.iterVowBy = s.playerId;
  opt('iter_votum', 'Forget').effect(s, {});
  expect(r.pietas).toBe(40 + VOW_PAID - VOW_BROKEN);
  expect(s.flags.iterVow).toBeUndefined();
  // too poor to pay it all: a painted tablet is still within reach
  s.flags.iterVow = 5000; s.sflags.iterVowGod = 'Neptune'; s.player.money = 300;
  expect(opt('iter_votum', 'Pay').blocked!(s, {})).toBeTruthy();
  expect(opt('iter_votum', 'Leave a painted').blocked!(s, {})).toBeNull();
  opt('iter_votum', 'Leave a painted').effect(s, {});
  expect(s.player.money).toBe(300 - PAINTED);
  expect(r.pietas).toBe(40 + VOW_PAID - VOW_BROKEN - PAINTED_PIETAS);
  // a father's vow binds his heir (Digest 50.12.2): the vow outlives the man, and the scene says so
  const father = governorOf(s);
  s.flags.iterVow = 1200; s.sflags.iterVowGod = 'Neptune'; s.sflags.iterVowBy = father.id;
  expect(EVENTS.iter_votum.text(s, {})).toContain('died before he paid it');
});

it('a Christian calls on Christ and the saints, not Neptune, and pays his vow to the poor of the church', () => {
  const s = setup('constantine', 5);
  rel(s).cults = ['christ'];
  const e = setOut(s, 'aegyptus', 9, 'iter_tempestas', 'post');
  const pray = opt('iter_tempestas', 'Pray');
  expect(pray.labelFn!(s, e.ctx)).toBe('Pray to Christ and the saints, and vow an offering.');
  expect(EVENTS.iter_tempestas.text(s, e.ctx)).not.toContain('Neptune');
  pray.effect(s, e.ctx);
  expect(s.sflags.iterVowGod).toBe('Christ and the saints');
  s.pending = [];
  iterMonthly(s);
  expect(s.pending[0]?.eventId).toBe('iter_votum');
  expect(EVENTS.iter_votum.text(s, {})).toContain('poor of the church');
  expect(opt('iter_votum', 'Leave a painted').labelFn!(s, {})).toContain('lamp');
  // passing by a robbed man is a sin for him
  const p0 = rel(s).pietas;
  expect(opt('iter_viator', 'Ride on').hint!(s, {})).toContain(`Pietas −${PASSED_BY}`);
  opt('iter_viator', 'Ride on').effect(s, {});
  expect(rel(s).pietas).toBe(Math.max(0, p0 - PASSED_BY));
});

it('by road: the inn at the stage and the robbed traveller; no warrants for the state post in the Republic', () => {
  const s = setup();
  const seen = new Set<string>();
  for (let k = 0; k < 200; k++) { const e = cross(s, 'gallia_cisalpina', 5); if (e) seen.add(e.eventId); }
  expect([...seen].sort()).toEqual(['iter_caupona', 'iter_latrones', 'iter_viator']); // brigands in the road too (R502)
  expect(permitAge(s)).toBe(false);
  const inn = setOut(s, 'gallia_cisalpina', 5, 'iter_caupona');
  expect(inn.ctx.road).toBe('flaminia');
  expect(['Ocriculum', 'Narnia', 'Fanum Fortunae', 'Ariminum']).toContain(inn.ctx.town);
  expect(EVENTS.iter_caupona.text(s, inn.ctx)).toContain('the Flaminian Way');
  // the carriage: a cold night, nothing stolen
  const m0 = s.player.money;
  opt('iter_caupona', 'Sleep in your carriage').effect(s, inn.ctx);
  expect(s.player.stress).toBe(20 + CARRIAGE.stress);
  expect(player(s).health).toBe(90 - CARRIAGE.health);
  expect(s.player.money).toBe(m0);
  // the landlord's bed: the price and the fleas always, a thief one night in four
  const bed = opt('iter_caupona', 'Take the landlord');
  expect(bed.hint!(s, inn.ctx)).toContain(`−${den(stolenSum(s))} denarii`);
  let robbed = 0, clean = 0;
  for (let k = 0; k < 60; k++) {
    s.rng = 300 + k * 97; s.player.stress = 20;
    const m = s.player.money, lost = stolenSum(s);
    bed.effect(s, inn.ctx);
    expect(s.player.stress).toBe(20 + FLEAS);
    if (m - s.player.money === INN) clean++;
    else { expect(m - s.player.money).toBe(INN + lost); robbed++; }
  }
  expect(robbed).toBeGreaterThan(0);
  expect(clean).toBeGreaterThan(robbed);
  // riding on in the dark: brigands at the helper's odds
  const night = opt('iter_caupona', 'Ride on');
  expect(night.hint!(s, inn.ctx)).toContain(`${pct(banditOdds(s))} brigands`);
  for (let k = 0; k < 30; k++) {
    s.rng = 900 + k * 53; s.player.stress = 20; player(s).health = 90;
    const m = s.player.money, lost = robbedSum(s);
    night.effect(s, inn.ctx);
    if (s.player.money === m) expect(s.player.stress).toBe(20 + NIGHT_STRESS);
    else { expect(s.player.money).toBe(m - lost); expect(player(s).health).toBe(90 - ROBBED_HURT); }
  }
  // a guest-friend near the road: the door is open to you, if he lives by this road and near tonight's stage
  const host = opt('iter_caupona', 'Turn off');
  expect(host.hidden!(s, inn.ctx)).toBe(true);
  expect(host.blocked!(s, inn.ctx)).toBeTruthy();
  s.sflags.hospes = 'Gnaeus Lollius'; s.sflags.hospesAt = 'Capua'; s.flags.hospesBond = 1; s.player.stress = 20;
  const at = (town: string) => ({ ...inn.ctx, town });
  expect(host.hidden!(s, at('Ariminum'))).toBe(true); // Capua is on the Appian Way, not the Flaminian
  s.sflags.hospesAt = 'Ariminum';
  expect(host.hidden!(s, at('Narnia'))).toBe(true); // three days short of him
  expect(host.hidden!(s, at('Ariminum'))).toBe(false);
  expect(host.blocked!(s, at('Ariminum'))).toBeNull();
  expect(host.labelFn!(s, at('Ariminum'))).toContain('Gnaeus Lollius in Ariminum');
  host.effect(s, at('Ariminum'));
  expect(s.flags.hospesBond).toBe(2);
  expect(s.player.stress).toBe(20 - HOST_CALM);
  // he plans his stages to sleep under his friend's roof: Ariminum comes up far oftener than one night in four
  let there = 0, inns = 0;
  for (let k = 0; k < 400 && inns < 60; k++) { const e = cross(s, 'gallia_cisalpina', 5); if (e?.eventId === 'iter_caupona') { inns++; if (e.ctx.town === 'Ariminum') there++; } }
  expect(there / inns).toBeGreaterThan(0.4);
  delete s.sflags.hospes; delete s.sflags.hospesAt;
  // the man in the ditch: help him, and he may be somebody
  const man = setOut(s, 'gallia_cisalpina', 5, 'iter_viator');
  const help = opt('iter_viator', 'Help him');
  let somebody = false, nobody = false;
  for (let k = 0; k < 40; k++) {
    s.rng = 4000 + k * 37;
    const m = s.player.money, cl = s.player.clients, dg = player(s).dignitas;
    help.effect(s, man.ctx);
    expect(s.player.money).toBe(m - HELP);
    if (s.player.clients - cl === SOMEONE_GAIN.clients) { somebody = true; expect(player(s).dignitas).toBe(dg + SOMEONE_GAIN.dignitas); }
    else { nobody = true; expect(s.player.clients - cl).toBe(1); }
  }
  expect(somebody && nobody).toBe(true);
  // a pagan who rides past loses nothing
  const p0 = rel(s).pietas, m1 = s.player.money;
  opt('iter_viator', 'Ride on').effect(s, man.ctx);
  expect(rel(s).pietas).toBe(p0);
  expect(s.player.money).toBe(m1);
});

it('under the emperors an officer rides the state post on a dated warrant, and it can run out', () => {
  const s = setup('trajan', 9);
  s.year = 112;
  expect(permitAge(s)).toBe(true);
  const e = setOut(s, 'pannonia', 4, 'iter_diploma', 'post');
  expect(EVENTS.iter_diploma.valid!(s, e.ctx)).toBe(true);
  expect(EVENTS.iter_diploma.text(s, e.ctx)).toContain('Trajan');
  const m = s.player.money;
  opt('iter_diploma', 'Hire mules').effect(s, e.ctx);
  expect(s.player.money).toBe(m - MULES);
  const pr = s.people[s.princepsId!];
  pr.opinion = 0;
  const write = opt('iter_diploma', 'Write to Caesar');
  expect(write.blocked!(s, e.ctx)).toBeNull();
  write.effect(s, e.ctx);
  expect(pr.opinion).toBe(LETTER.opinion);
  expect(s.player.stress).toBe(20 + LETTER.stress);
  // too poor to hire: the warrant (or the letter) is still open
  s.player.money = 100;
  expect(opt('iter_diploma', 'Hire mules').blocked!(s, e.ctx)).toBeTruthy();
  expect(opt('iter_diploma', 'Use it anyway').blocked).toBeUndefined();
  // before AD 14 there is no such warrant
  s.year = 10;
  expect(permitAge(s)).toBe(false);
  expect(EVENTS.iter_diploma.valid!(s, e.ctx)).toBe(false);
});

it('no crossing scene for a governor setting out (his landing is the arrival scene), an exile, or an heir; and a cooldown between', () => {
  const s = setup();
  // a governor sets out: provinces.ts lands him (the raiders' dice are another matter: every crossing is thrown for them,
  // engine/praedones.ts, R502)
  const crossingScenes = () => s.pending.filter((e) => !e.eventId.startsWith('praedo_'));
  for (let k = 0; k < 100; k++) {
    s.pending = []; delete s.flags.iterAt; delete s.player.command; s.player.inRome = true; s.month = 0;
    iterMonthly(s);
    s.player.command = { province: 'africa', legions: 2, loyalty: 50, untilYear: addYears(s.year, 1), extorted: 0 } as Command; s.player.inRome = false;
    iterMonthly(s);
    expect(crossingScenes().length).toBe(0);
  }
  delete s.player.command;
  // an exile on his way out
  player(s).exiled = true;
  for (let k = 0; k < 50; k++) { s.pending = []; delete s.flags.iterAt; s.player.inRome = true; iterMonthly(s); leave(s, 'africa', 'staff'); iterMonthly(s); expect(crossingScenes().length).toBe(0); }
  player(s).exiled = false;
  // an heir who takes over while the crossing is due does not inherit it
  s.pending = []; delete s.flags.iterAt; delete s.player.staffPost; s.player.inRome = true; iterMonthly(s);
  leave(s, 'africa', 'staff');
  s.pending = [{ eventId: 'iter_votum', ctx: {} }]; // a busy month: the crossing waits
  iterMonthly(s);
  expect(s.flags.iterDue).toBeDefined();
  const heir = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId && !p.exiled)!;
  s.pending = []; s.playerId = heir.id;
  iterMonthly(s);
  expect(s.flags.iterDue).toBeUndefined();
  expect(s.pending.length).toBe(0);
  expect(s.sflags.iterWho).toBe(heir.id);
  // one scene in a year at most
  const t = setup();
  setOut(t, 'gallia_cisalpina', 5, 'iter_caupona');
  for (let k = 0; k < 40; k++) {
    t.pending = []; delete t.player.staffPost; t.player.inRome = true; iterMonthly(t);
    leave(t, 'gallia_cisalpina', 'staff'); iterMonthly(t);
    expect(t.pending.length).toBe(0);
  }
});

it('every hint of an option that changes a stat names its numbers, and every scene leaves an open choice', () => {
  const touches = /\.(money|dignitas|popularity|influence|stress|health|clients|standing)\(|needApply|pietas\(/;
  for (const sc of ['social', 'trajan', 'constantine']) {
    const s = setup(sc);
    if (sc === 'constantine') rel(s).cults = ['christ'];
    const ctx: Ctx = { who: s.playerId, dir: 'home', prov: 'asia', what: 'command', season: 'closed', long: 1, port: 'Ephesus', road: 'appia', town: 'Capua', days: 9 };
    s.flags.iterVow = 600; s.sflags.iterVowGod = 'Neptune';
    s.player.money = 0;
    for (const id of ['iter_mare_clausum', 'iter_tempestas', 'iter_votum', 'iter_caupona', 'iter_viator', 'iter_diploma']) {
      const ev = EVENTS[id];
      expect(ev.options.some((o) => !o.blocked?.(s, ctx)), id).toBe(true);
      for (const o of ev.options) {
        const h = o.hint!(s, ctx);
        expect(h.length, `${id}: ${o.label}`).toBeGreaterThan(0);
        if (touches.test(o.effect.toString()) && !(id === 'iter_viator' && o.label === 'Ride on.' && sc !== 'constantine')) expect(h, `${sc} ${id}: ${o.label}`).toMatch(/\d/);
      }
    }
  }
});
