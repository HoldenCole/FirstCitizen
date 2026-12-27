// Regression tests for the fourth QA pass (defects A–N): one block per defect.
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { declareCandidacy } from '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import type { GameState, Person } from '../src/engine/types';
import { scheduleTrial, trialChance, trialPushWasted, advocateChance, findAdvocate, resolveTrial, deciders, civilSuit, TRIAL_CAP } from '../src/engine/courts';
import { greatnessMonthly, pactMatch, pactPartners } from '../src/engine/greatness';
import { addBond, inheritBonds, inheritWhy, cleanWhy } from '../src/engine/bonds';
import { femaleName } from '../src/data/names';
import { kingsMonthly, TRIBUTE } from '../src/engine/kings';
import { kinship } from '../src/engine/rivalFuneral';
import { caesarsHouse, enemyOf, headOf, planDone, planVerb, PLANS, remember, rivals } from '../src/engine/rivalState';
import { rivalsMonthly } from '../src/engine/rivals';
import { endorsement, rivalCandidate, rivalCandidatesMonthly } from '../src/engine/rivalCands';
import { householdMonthly } from '../src/engine/household';
import { surety } from '../src/engine/creditors';
import { balneaeMonthly, FUR_OPENINGS, SERMO_OPENINGS, VET_OPENINGS, REPEAT_GAP } from '../src/engine/balneae';
import { gentes, player, shortName, stat } from '../src/engine/util';

const game = (seed: number, scenario = 'social', nomen = 'Tullius') => {
  const s = createNewGame({ praenomen: 'Marcus', nomen, background: 'nobilis', seed, scenario });
  s.pending = [];
  return s;
};
/** Grown men of other houses, alive and free, the most distinguished first. */
const others = (s: GameState) => Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.familyId !== s.playerFamilyId && s.year - p.birthYear >= 25).sort((a, b) => b.dignitas - a.dignitas);

describe('A and K: a trial at the most a court allows; a civil suit is heard by one judge', () => {
  const trial = (charge: 'repetundae' | 'civil') => {
    const s = game(11);
    const opp = others(s)[0];
    scheduleTrial(s, { charge, prosecutorId: opp.id, defendantId: s.playerId, playerRole: 'defendant', strength: 40 });
    return s;
  };
  it('a paid push that would add nothing at the cap is blocked with the reason; below the cap it is open', () => {
    const s = trial('repetundae');
    s.player.trial!.edge = 0.9; // the witnesses and the speech have already won it
    expect(trialChance(s, 'self')).toBe(TRIAL_CAP);
    // as electionEve.ts does for a certain election: the chance cannot rise, so the money buys nothing more
    expect(trialPushWasted(s, 'patrons')).toBe("Your chance cannot rise above 97%, the most a court allows: a call on the jurors' patrons would buy nothing more.");
    expect(trialPushWasted(s, 'bribe')).toContain('cannot rise above 97%, the most a court allows: a bribe to the jury would buy nothing more');
    const a = findAdvocate(s)!;
    expect(a).toBeTruthy();
    expect(trialPushWasted(s, 'advocate')).toContain(`${shortName(a)}'s fee would buy nothing more`);
    s.player.trial!.edge = -0.3;
    expect(trialChance(s, 'self')).toBeLessThan(TRIAL_CAP);
    expect(trialPushWasted(s, 'patrons')).toBeNull();
    expect(trialPushWasted(s, 'bribe')).toBeNull();
  });
  it('the advocate estimate leaves the trial as it found it', () => {
    const s = trial('repetundae');
    const a = findAdvocate(s)!;
    expect(a).toBeTruthy();
    const t = s.player.trial!;
    const before = JSON.stringify(t);
    const ch = advocateChance(s, a);
    expect(JSON.stringify(s.player.trial)).toBe(before);
    // the same number the old hint got by setting the advocate on the trial and putting it back
    t.advocate = 'x'; t.advocateOratory = stat(a, 'oratory');
    expect(ch).toBe(trialChance(s, 'self'));
  });
  it('a civil suit names the judge, never a jury, in its verdict and its blocked reason', () => {
    for (let seed = 0; seed < 6; seed++) {
      const s = trial('civil');
      s.rng = seed * 7919 + 1;
      expect(civilSuit(s)).toBe(true);
      expect(deciders(s)).toBe('the judge');
      const r = resolveTrial(s, 'self');
      expect(r.text).toMatch(/^(?:Everybody had seen the judge .*)?The judge (?:confers with his advisers|writes for some time|has his answer before the advisers)/);
      expect(r.text).not.toMatch(/\bjur(y|ors?)\b/i);
      expect(s.log.slice(-3).map((l) => l.text).join(' ')).not.toMatch(/\bjudges\b|\bjury\b/);
    }
    const s = trial('civil');
    s.player.trial!.edge = 0.9;
    expect(trialPushWasted(s, 'bribe')).toContain('a bribe to the judge would buy nothing more');
    expect(trialPushWasted(s, 'patrons')).toContain("a call on the judge's friends would buy nothing more");
    expect(deciders(trial('repetundae'))).toBe('the jury');
  });
});

describe('B: the pact partner demands only what can be given', () => {
  function pact(): { s: GameState; a: Person; b: Person } {
    const s = game(21);
    const [a, b] = others(s);
    s.sflags.pact = `${a.id},${b.id}`;
    delete s.player.command;
    return { s, a, b };
  }
  /** months pass until the partner asks (strain held at zero, so the pact never breaks under the test) */
  const demand = (s: GameState) => {
    for (let i = 0; i < 2000; i++) {
      s.pending = []; s.flags.pactStrain = 0;
      greatnessMonthly(s);
      const pe = s.pending.find((e) => e.eventId === 'pact_strain');
      if (pe) return pe;
    }
    throw new Error('no demand');
  };
  it('no marriage is demanded when either house has no one free to marry', () => {
    const { s, a, b } = pact();
    for (const p of Object.values(s.people)) if (p.fatherId === a.id || p.fatherId === b.id || p.fatherId === s.playerId) p.betrothedTo = 'promised';
    expect(pactMatch(s, a)).toBeUndefined();
    for (let k = 0; k < 6; k++) {
      s.month = 2 + 3 * (k % 4); // a month whose demand would have been a marriage
      const pe = demand(s);
      expect(pe.ctx.kind).not.toBe('kin');
    }
  });
  it('a marriage demand names the two children, gives the match, and lapses with the partner', () => {
    const { s, a } = pact();
    for (const p of Object.values(s.people)) if (p.fatherId === a.id || p.fatherId === s.playerId) p.betrothedTo = 'promised';
    const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 20, nomen: player(s).nomen, fatherId: s.playerId });
    const girl = makePerson(s, { familyId: a.familyId, gender: 'f', birthYear: s.year - 20, nomen: femaleName(a.nomen), fatherId: a.id });
    expect(pactMatch(s, a)?.map((p) => p.id)).toEqual([son.id, girl.id]);
    s.month = 2; // partner [2 % 2] = a; demand [2 % 3] = a marriage
    const pe = demand(s);
    expect(pe.ctx).toMatchObject({ pid: a.id, kind: 'kin', mine: son.id, his: girl.id });
    const text = EVENTS.pact_strain.text(s, pe.ctx);
    expect(text).toContain(`your son ${son.praenomen}`);
    expect(EVENTS.pact_strain.options[0].hint!(s, pe.ctx)).toContain('(no dowry: his terms)');
    s.pending = [pe];
    resolveEvent(s, 0);
    expect(son.spouseId).toBe(girl.id);
    // a demand that waits while its man dies, or its match is spoken for, is dropped
    const again = { pid: a.id, kind: 'kin', mine: son.id, his: girl.id };
    expect(EVENTS.pact_strain.valid!(s, again)).toBe(false); // they are married now
    expect(EVENTS.pact_strain.valid!(s, { pid: a.id, kind: 'law' })).toBe(true);
    a.alive = false;
    expect(pactPartners(s).some((p) => p.id === a.id)).toBe(false);
    expect(EVENTS.pact_strain.valid!(s, { pid: a.id, kind: 'law' })).toBe(false);
  });
});

describe('C: an inherited bond reads as plain English', () => {
  it('a reason is retold once per heir, never stacked as prefixes', () => {
    const pact = 'a pact made in the warm room of the baths';
    expect(inheritWhy(pact, 'yours')).toBe(`${pact}, between your father and him`);
    expect(inheritWhy(inheritWhy(pact, 'yours'), 'his')).toBe(`${pact}, between his father and yours`);
    expect(inheritWhy(pact, 'his')).toBe(`${pact}, between his father and you`);
    expect(inheritWhy(pact, 'kin')).toBe(`${pact}, between his kinsman and you`);
    const took = 'he took your son Lucius into his following';
    expect(inheritWhy(took, 'yours')).toBe("he took your father's son Lucius into his following");
    expect(inheritWhy(inheritWhy(took, 'yours'), 'his')).toBe("his father took your father's son Lucius into his father's following");
    expect(inheritWhy('you saved him from ruin', 'yours')).toBe('your father saved him from ruin');
    expect(inheritWhy(inheritWhy('you saved him from ruin', 'yours'), 'yours')).toBe('your grandfather saved him from ruin');
    expect(inheritWhy('You gave him your son in adoption', 'yours')).toBe("your father gave him your father's son in adoption");
    // old saves: the stacked prefixes read back as the same plain words
    expect(cleanWhy("his father's: your father's: he took your son Lucius into his following")).toBe("his father took your father's son Lucius into his father's following");
    for (const w of [inheritWhy(pact, 'yours'), inheritWhy(took, 'his'), cleanWhy("his kinsman's: you saved him from ruin")]) expect(w).not.toMatch(/'s: |: /);
  });
  it('the heir\'s ledger holds the retold reason', () => {
    const s = game(31);
    const a = others(s)[0];
    addBond(s, 'amicitia', a.id, 'you defended him on a capital charge');
    inheritBonds(s);
    expect(s.player.bonds!.find((b) => b.pid === a.id)!.why).toBe('your father defended him on a capital charge');
  });
});

describe('D: a double nomen is feminine in every word', () => {
  it('Aurelius Valerius has a daughter Aurelia Valeria', () => {
    expect(femaleName('Aurelius Valerius')).toBe('Aurelia Valeria');
    expect(femaleName('Cornelius')).toBe('Cornelia');
    expect(femaleName('Fabius')).toBe('Fabia');
    expect(femaleName('Perperna')).toBe('Perperna');
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Aurelius Valerius', background: 'nobilis', seed: 41, scenario: 'diocletian' });
    const women = Object.values(s.people).filter((p) => p.gender === 'f' && /Valeri/.test(p.nomen));
    for (const w of women) expect(w.nomen).not.toMatch(/Aurelius|Valerius/);
  });
});

describe('E: a client king\'s gifts end with his reign', () => {
  const client = (name: string, year: number) => {
    const s = game(51);
    s.sflags.kingClient = name;
    s.year = year; s.month = 0;
    return s;
  };
  it('Nicomedes pays while he reigns; when Bithynia becomes a province the clientship ends', () => {
    const s = client('Nicomedes', -75);
    const m0 = s.player.money;
    kingsMonthly(s);
    expect(s.player.money).toBe(m0 + TRIBUTE);
    const t = client('Nicomedes', -73);
    const m1 = t.player.money;
    kingsMonthly(t);
    expect(t.player.money).toBe(m1);
    expect(t.sflags.kingClient).toBeUndefined();
    expect(t.log.slice(-2).map((l) => l.text).join(' ')).toContain('Bithynia is a Roman province now');
  });
  it('a king whose heir owes you nothing ends it too; a king you raised yourself has no end written', () => {
    const s = client('Bocchus', -79);
    kingsMonthly(s);
    expect(s.sflags.kingClient).toBeUndefined();
    expect(s.log.slice(-2).map((l) => l.text).join(' ')).toContain('owes you nothing');
    const h = client('Juba', -30);
    h.sflags.kingRealm = 'the tribes beyond the frontier';
    const m = h.player.money;
    kingsMonthly(h);
    expect(h.sflags.kingClient).toBe('Juba');
    expect(h.player.money).toBe(m + TRIBUTE);
  });
});

describe('F: the man behind the bier is named for what he was to the dead', () => {
  it('a son wears his father\'s mask; a brother or a far kinsman is the new head of the house', () => {
    const s = game(61);
    s.player.inRome = true;
    const f = Object.values(s.families).find((x) => !x.isPlayer && headOf(s, x))!;
    const grand = makePerson(s, { familyId: f.id, gender: 'm', birthYear: s.year - 90, nomen: f.nomen });
    const dead = makePerson(s, { familyId: f.id, gender: 'm', birthYear: s.year - 60, nomen: f.nomen, fatherId: grand.id });
    const son = makePerson(s, { familyId: f.id, gender: 'm', birthYear: s.year - 30, nomen: f.nomen, fatherId: dead.id });
    const brother = makePerson(s, { familyId: f.id, gender: 'm', birthYear: s.year - 55, nomen: f.nomen, fatherId: grand.id });
    const stranger = makePerson(s, { familyId: f.id, gender: 'm', birthYear: s.year - 50, nomen: f.nomen });
    expect(kinship(s, son, dead)).toEqual(['son', 'father']);
    expect(kinship(s, brother, dead)).toEqual(['brother', 'brother']);
    expect(kinship(s, stranger, dead)).toBeUndefined();
    const text = (heir: Person) => EVENTS.rival_funeral.text(s, { fam: f.id, dead: dead.id, heir: heir.id });
    expect(text(son)).toContain(`His son ${shortName(son)}`);
    expect(text(son)).toContain("in his father's mask");
    expect(text(brother)).toContain(`His brother ${shortName(brother)}`);
    expect(text(brother)).not.toMatch(/His son|father's mask/);
    expect(text(stranger)).toContain('the new head of the house, walks behind the bier');
    expect(text(stranger)).not.toMatch(/His son|father's mask/);
    // what he remembers is told of the right man
    s.rivals = [{ famId: f.id, plan: 'coalition', progress: 0, since: 0, memory: [], tags: [] }];
    s.pending = [{ eventId: 'rival_funeral', ctx: { fam: f.id, dead: dead.id, heir: brother.id } }];
    resolveEvent(s, 3);
    expect(s.rivals[0].memory.slice(-1)[0]).toContain('you rejoiced at the death of their brother');
    expect((brother.opMods ?? []).map((m) => m.r).join(' ')).toContain('You rejoiced at the death of his brother');
  });
});

describe('G: Caesar is no rival house; a house does not marry into its own name', () => {
  it('Caesar\'s house leaves the rivals, and Caesar never plays the enemy in a scene', () => {
    const s = game(71, 'trajan');
    const caesar = s.people[s.princepsId!];
    expect(caesar?.alive).toBe(true);
    expect(caesarsHouse(s)).toBe(caesar.familyId);
    s.families[caesar.familyId].relation = -60;
    s.rivals = [{ famId: caesar.familyId, plan: 'coalition', progress: 10, since: -1e9, memory: [], tags: [] }];
    expect(rivals(s)).toHaveLength(0);
    rivalsMonthly(s);
    expect((s.rivals ?? []).some((r) => r.famId === caesar.familyId)).toBe(false);
    expect(s.log.slice(-3).map((l) => l.text).join(' ')).toContain("Caesar's own house now");
    // the only senator who dislikes you is Caesar: no one moves against you in his place
    s.rivals = [];
    for (const p of Object.values(s.people)) if (p.opinion < 0) p.opinion = 0;
    caesar.senator = true; caesar.opinion = -90;
    for (let i = 0; i < 20; i++) expect(enemyOf(s)?.id).not.toBe(caesar.id);
  });
  it('a rival\'s marriage never turns a house of his own name', () => {
    const s = game(72);
    const f = Object.values(s.families).find((x) => !x.isPlayer && headOf(s, x))!;
    f.relation = -60;
    // the only house allied to you bears his name (another branch, or the same name twice)
    for (const x of Object.values(s.families)) x.alliance = false;
    const g = Object.values(s.families).find((x) => !x.isPlayer && x.id !== f.id)!;
    g.nomen = `Aurelius ${f.nomen}`; g.alliance = true;
    s.rivals = [{ famId: f.id, plan: 'marriage', progress: 99, since: -1e9, memory: [], tags: [] }];
    rivalsMonthly(s);
    const line = s.log.find((l) => l.text.includes('has finished what he started'))!;
    expect(line).toBeTruthy();
    expect(line.text).not.toContain(`marry into the ${gentes(f.nomen)}: relation with the ${gentes(g.nomen)}`);
    expect(g.alliance).toBe(true);
    const m = /The (.+?) marry into the (.+?):/.exec(line.text);
    if (m) expect(m[1].split(' ').some((w) => m[2].split(' ').includes(w))).toBe(false);
  });
});

describe('G (review 26): under the emperors a consulship comes by Caesar\'s nomination', () => {
  it('the centuries in the Republic; Caesar\'s commendation after AD 14', () => {
    const r = game(74);
    expect(planVerb(r, 'consulship')).toBe('canvassing the centuries for the consulship');
    expect(planDone(r, 'consulship')).toBe(PLANS.consulship.done);
    const i = game(75, 'trajan');
    expect(planVerb(i, 'consulship')).toContain("Caesar's freedmen and friends for a nomination");
    expect(planVerb(i, 'consulship')).not.toContain('centuries');
    expect(planDone(i, 'consulship')).toContain('Caesar has named him among his candidates');
    expect(planVerb(i, 'coalition')).toBe(PLANS.coalition.verb);
    // a ripe plan in the log says so too
    const f = Object.values(i.families).find((x) => !x.isPlayer && x.id !== caesarsHouse(i) && headOf(i, x))!;
    f.relation = -60;
    i.rivals = [{ famId: f.id, plan: 'consulship', progress: 99, since: -1e9, memory: [], tags: [] }];
    rivalsMonthly(i);
    const line = i.log.find((l) => l.text.includes('has finished what he started'))!;
    expect(line.text).toContain('Caesar has named him');
    expect(line.text).not.toContain('every client and every debtor');
  });
});

describe('H and N: the rival candidate\'s moves', () => {
  function candidate(seed = 3, scenario = 'gracchi'): GameState {
    const s = game(seed, scenario, 'Vibius');
    s.people[s.playerId].birthYear = s.year - 31;
    s.month = 0;
    declareCandidacy(s, 'quaestor');
    rivalCandidatesMonthly(s);
    return s;
  }
  it('H: no second bribery charge is offered while a case waits in the courts', () => {
    const s = candidate();
    const p = rivalCandidate(s)!;
    const ctx = { rival: p.id };
    expect(EVENTS.rc_bribe.options[0].blocked!(s, ctx)).toBeNull();
    scheduleTrial(s, { charge: 'civil', prosecutorId: others(s)[0].id, defendantId: s.playerId, playerRole: 'defendant', strength: 40 });
    expect(EVENTS.rc_bribe.options[0].blocked!(s, ctx)).toContain('You already have a case in the courts');
  });
  it('N: the endorsement opens differently each time, never the same twice running, and keeps its +4', () => {
    const s = candidate(5);
    const p = rivalCandidate(s)!;
    const seen: Record<string, string | number>[] = [];
    for (let i = 0; i < 24; i++) { delete s.sflags.rcSpoken; seen.push(endorsement(s, p, 'quaestor')); } // each in a canvass of its own: within one, a house speaks once (R701a)
    for (let i = 1; i < seen.length; i++) expect(seen[i].v).not.toBe(seen[i - 1].v);
    const texts = new Set(seen.map((c) => EVENTS.rc_endorse.text(s, c)));
    expect(new Set(seen.map((c) => c.v)).size).toBeGreaterThanOrEqual(4);
    expect(texts.size).toBeGreaterThanOrEqual(4);
    for (const t of texts) expect(t).toContain('the tribes');
    // the figure stands under the choice that costs it, and no longer in the scene (R711)
    for (const c of seen) expect(EVENTS.rc_endorse.options[1].hint!(s, c)).toContain('+4');
    // a house that backed him before says so; the consulship is the centuries' to give
    const again = seen.find((c) => Number(c.again) === 1)!;
    expect(again).toBeTruthy();
    expect(EVENTS.rc_endorse.text(s, again)).not.toBe(EVENTS.rc_endorse.text(s, { ...again, again: 0 }));
    expect(EVENTS.rc_endorse.text(s, { ...seen[0], office: 'consul' })).toContain('the centuries');
    expect(seen.every((c) => c.fam !== p.familyId && c.fam !== s.playerFamilyId)).toBe(true);
    // the numbers are what they were: his campaign +4 if you let him have them
    s.pending = [{ eventId: 'rc_endorse', ctx: seen[0] }];
    const before = s.player.candidacy!.rival!.push;
    resolveEvent(s, 1);
    expect(s.player.candidacy!.rival!.push).toBe(before + 4);
  });
  it('N: under the emperors the word comes from the Palatine, and from AD 14 the Senate elects', () => {
    const s = game(73, 'trajan');
    s.year = 101; s.month = 0; // Trajan came to Rome in the autumn of 99: until then his word comes by letter (R571)
    const p = others(s).find((x) => x.id !== s.princepsId)!;
    const c = endorsement(s, p, 'praetor');
    expect(c.imp).toBe(1);
    expect(c.fam).toBe('palatine');
    const text = EVENTS.rc_endorse.text(s, c);
    expect(text).toMatch(/Caesar|Palatine/);
    expect(EVENTS.rc_endorse.options[1].hint!(s, c)).toContain('+4'); // under the choice, not in the scene (R711)
    expect(text).not.toMatch(/clients of the house|atrium of the/);
    expect(EVENTS.rc_endorse.title(s, c)).toContain('Friend on the Palatine');
    expect(EVENTS.rc_endorse.options[0].labelFn!(s, c)).toContain('Palatine');
    const all = new Set(Array.from({ length: 4 }, (_, v) => EVENTS.rc_endorse.text(s, { ...c, v })));
    expect(all.size).toBe(4);
    for (const t of all) expect(t).toMatch(/senators who choose the magistrates now/);
  });
  it('N: a First Citizen who is no Caesar (a warlord in 84 BC) is named for himself and his house, never Caesar, emperor or the Palatine', () => {
    const s = game(12);
    s.people[s.playerId].birthYear = s.year - 31;
    s.month = 0;
    declareCandidacy(s, 'quaestor');
    const first = others(s)[0];
    s.era = 'principate'; s.princepsId = first.id; s.year = -84;
    const p = others(s).find((x) => x.familyId !== first.familyId)!;
    const c = endorsement(s, p, 'praetor');
    expect(c.imp).toBe(1);
    const texts = Array.from({ length: 4 }, (_, v) => [0, 1].map((again) => EVENTS.rc_endorse.text(s, { ...c, v, again }))).flat();
    const labels = EVENTS.rc_endorse.options.map((o) => o.labelFn!(s, c));
    const results: string[] = [];
    for (let i = 0; i < 12; i++) for (const k of [0, 1]) {
      const t = structuredClone(s);
      t.rng = (s.rng + i * 7919) >>> 0;
      t.player.influence = 100;
      results.push(EVENTS.rc_endorse.options[k].effect(t, c));
    }
    for (const t of [...texts, EVENTS.rc_endorse.title(s, c), ...labels, ...results]) expect(t).not.toMatch(/Caesar|Palatine|emperor/i);
    expect(texts.filter((t) => t.includes(shortName(first))).length).toBeGreaterThanOrEqual(6);
    expect(texts.join(' ')).toContain(`the house of the ${gentes(s.families[first.familyId].nomen)}`);
    expect(EVENTS.rc_endorse.title(s, c)).toContain("Has the First Citizen's Ear");
    expect(labels).toEqual([`Pay your own call on ${shortName(first)}.`, `Let it go: one does not quarrel with ${shortName(first)}.`]);
    // the call costs its 5 influence, printed the way every result prints a stat
    for (let i = 0; i < results.length; i += 2) expect(results[i]).toContain('−5 Influence');
    // from Augustus' settlement a Caesar by name is Caesar on the Palatine; from AD 69 every Princeps took the name
    s.year = -20;
    expect(EVENTS.rc_endorse.title(s, c)).toContain("First Citizen's Ear");
    s.year = 70;
    expect(EVENTS.rc_endorse.title(s, c)).toContain('Friend on the Palatine');
    expect(EVENTS.rc_endorse.text(s, { ...c, v: 1 })).toContain('Caesar said');
  });
});

describe('I: the toga of manhood while the father is abroad; the matrons\' news', () => {
  function withSon(seed: number): { s: GameState; son: Person } {
    const s = game(seed);
    const pc = player(s);
    pc.birthYear = s.year - 45;
    const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 16, birthMonth: 0, nomen: pc.nomen, fatherId: pc.id });
    pc.childrenIds.push(son.id);
    s.month = 1;
    return { s, son };
  }
  it('abroad, he hears of it by letter, and the letter names who led the boy down', () => {
    const { s, son } = withSon(81);
    s.player.inRome = false;
    householdMonthly(s);
    const pe = s.pending.find((e) => e.eventId === 'son_toga' && e.ctx.id === son.id)!;
    expect(pe.ctx.away).toBeTruthy();
    expect(String(pe.ctx.by)).toMatch(/his grandfather|his uncle|his brother|your kinsman|your sworn friend|your steward/);
    const text = EVENTS.son_toga.text(s, pe.ctx);
    expect(text).toContain('A letter from Rome finds you');
    expect(text).toContain(`${String(pe.ctx.by)} will lead him down to the Forum in your place`);
    expect(text).not.toContain('you lead him to the Forum');
    const home = withSon(82);
    home.s.player.inRome = true;
    householdMonthly(home.s);
    const pe2 = home.s.pending.find((e) => e.eventId === 'son_toga')!;
    expect(pe2.ctx.away).toBeUndefined();
    expect(EVENTS.son_toga.text(home.s, pe2.ctx)).toContain('you lead him to the Forum');
  });
  it('the matrons\' news is in plain English', () => {
    const s = game(83);
    const f = Object.values(s.families).find((x) => !x.isPlayer)!;
    s.sflags.nemesis = f.id;
    const wife = s.people[player(s).spouseId ?? ''] ?? makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 30, nomen: 'Cornelia' });
    const text = EVENTS.matrons_intelligence.text(s, { id: wife.id });
    expect(text).toContain(`The wife of a senator of the ${gentes(f.nomen)}`);
    expect(text).toContain('short of money and means to borrow');
    expect(text).not.toContain('Senator');
  });
});

describe('J: Caesar, the dead and the exiled stand surety for no one', () => {
  it('the greatest friend is passed over when he is Caesar or in exile', () => {
    const s = game(91);
    const [caesar, exile, friend, lender] = others(s);
    for (const p of Object.values(s.people)) if (p.opinion >= 40) p.opinion = 0;
    for (const p of [caesar, exile, friend]) { p.senator = true; p.opinion = 90; }
    caesar.dignitas = 99_999; exile.dignitas = 99_998; friend.dignitas = 10;
    s.princepsId = caesar.id;
    exile.exiled = true;
    expect(surety(s, lender.id)?.id).toBe(friend.id);
    friend.alive = false;
    expect(surety(s, lender.id)).toBeUndefined();
  });
});

describe('L: what happens every few years does not read the same every time', () => {
  it('a rival\'s ripe plan lands in the log with its numbers, not in a one-button scene', () => {
    const s = game(101);
    const f = Object.values(s.families).find((x) => !x.isPlayer && headOf(s, x))!;
    f.relation = -60;
    s.rivals = [{ famId: f.id, plan: 'coalition', progress: 99, since: -1e9, memory: [], tags: [] }];
    remember(s, f.id, 'you prosecuted his cousin', 'court');
    rivalsMonthly(s);
    expect(s.pending.some((e) => e.eventId === 'rival_plan_done')).toBe(false);
    const line = s.log.find((l) => l.text.includes('has finished what he started'))!;
    expect(line.text).toContain('Your motions in the Senate lose support for a year (−8% in every bloc)');
    expect(line.text).toContain('They have not forgotten: you prosecuted his cousin.');
    expect(rivals(s)[0].progress).toBe(0);
  });
  it('the bath-thief, the old soldier and the word in the warm room: no opening twice in a life, and a long rest between', () => {
    const s = game(102);
    const pc = player(s);
    pc.birthYear = s.year - 40; pc.senator = true; s.player.inRome = true;
    const seen: { id: string; v: number; at: number }[] = [];
    for (let k = 0; k < 6000; k++) {
      s.stats.monthsPlayed++;
      balneaeMonthly(s);
      const pe = s.pending.shift();
      if (pe && (pe.eventId === 'balneae_fur' || pe.eventId === 'balneae_sermo' || pe.eventId === 'balneae_veteranus')) {
        seen.push({ id: pe.eventId, v: Number(pe.ctx.v), at: s.stats.monthsPlayed });
        expect(EVENTS[pe.eventId].text(s, pe.ctx).length).toBeGreaterThan(100);
      }
    }
    for (const id of ['balneae_fur', 'balneae_sermo', 'balneae_veteranus']) {
      const mine = seen.filter((x) => x.id === id);
      expect(mine.length).toBeGreaterThan(3);
      // the first four times he meets it (more than a whole life at the baths), four different openings
      expect(new Set(mine.slice(0, 4).map((x) => x.v)).size).toBe(Math.min(4, mine.length));
      for (let i = 1; i < mine.length; i++) {
        expect(mine[i].v).not.toBe(mine[i - 1].v);
        expect(mine[i].at - mine[i - 1].at).toBeGreaterThanOrEqual(REPEAT_GAP);
      }
    }
    // a life from sixteen to sixty-five at the baths has room for four visits of one scene at most
    expect(Math.floor((65 - 16) * 12 / REPEAT_GAP) + 1).toBeLessThanOrEqual(4);
    expect(new Set(VET_OPENINGS.map((o) => o(s, { served: 0 }))).size).toBe(VET_OPENINGS.length);
    s.year = 120; // the man at the wall is told of Hadrian's years and those after (R541b)
    expect(VET_OPENINGS.filter((o) => o(s, { served: 0 }).includes('rubbing his back against the marble wall'))).toHaveLength(1);
    expect(new Set(FUR_OPENINGS.map((o) => o(s, { what: 'ring' }))).size).toBe(FUR_OPENINGS.length);
    const [a, b] = others(s);
    expect(new Set(SERMO_OPENINGS.map((o) => o(s, a, b))).size).toBe(SERMO_OPENINGS.length);
  });
});

describe('M: the numbers a hint promises are the numbers paid', () => {
  it('the Sullan auction: the hint states both sums and the result pays them', () => {
    const s = game(111);
    s.player.money = 30_000;
    const hint = EVENTS.su_auction.options[0].hint!(s, {});
    expect(hint).toContain('−20,000 denarii');
    expect(hint).toContain('+45,000');
    expect(hint).toContain('+25,000 in all');
    const out = EVENTS.su_auction.options[0].effect(s, {});
    expect(s.player.money).toBe(30_000 + 25_000);
    expect(out).toContain('−20,000 denarii');
    expect(out).toContain('+45,000 denarii');
  });
  it('a letter from the province names the house in the plural', () => {
    const s = game(112);
    const f = Object.values(s.families).find((x) => !x.isPlayer)!;
    const out = ACTIONS.find((a) => a.id === 'write_to_rome')!.run(s, f.id);
    expect(out).toContain(`relation with the ${gentes(f.nomen)} +3`);
    expect(out).toContain(`head of the ${gentes(f.nomen)}`);
    expect(out).not.toContain(`the ${f.nomen} +3`);
  });
});
