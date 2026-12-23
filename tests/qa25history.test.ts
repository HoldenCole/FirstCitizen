// History and wording: imperial civil wars in imperial words and forms, the dictatorship and the Rubicon in their
// years, the Ides only for a dictator, the player's chosen name, callings and elections in good English, hints that
// never promise 100% → 100%, the Senate's eve in several openings, the Senate's honours voted once per Caesar, and
// the Senate's hands off an emperor's command.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame, playerPraenomen } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { beginCivilWar, canCrossRubicon, checkEra, endCivilWar, strongmanCandidates } from '../src/engine/era';
import { imperialNames } from '../src/engine/factionNames';
import { censorElectionYear, eligibility, holdElections, imperialTribunes, inaugurate, senateChooses, winChance } from '../src/engine/elections';
import { CERTAIN, chanceAfter, electionEveMonthly, officePlural, senateStake } from '../src/engine/electionEve';
import { clientKings, enactMotion, lawAvailable, makeDecreeMotion, scheduleMotion, senateCommand } from '../src/engine/senate';
import { DECISIONS, decisionReqs, decisionVisible, gateFails } from '../src/engine/decisions';
import { ARCS, arcsMonthly } from '../src/engine/arcs';
import { religionMonthly } from '../src/engine/religion';
import { currentHeir } from '../src/engine/family';
import { NO_HEIR_NOTE } from '../src/engine/heirNote';
import { caesarDictatorship } from '../src/engine/arcIdes';
import { absMonth } from '../src/engine/courts';
import { contemporariesMonthly } from '../src/engine/contemporaries';
import { practiseCalling, rankPhrase } from '../src/engine/commerce';
import { CALLINGS, CALLING_XP } from '../src/data/trades';
import { ELECTION_MONTH, officeship } from '../src/data/offices';
import { adulatioMonthly, freedmenOf, honoured, outdone } from '../src/engine/adulatio';
import { silentThroughHonours } from '../src/engine/amicusCaesaris';
import { reigningPrinceps } from '../src/engine/court';
import { player, shortName } from '../src/engine/util';
import type { Command, GameState, Person } from '../src/engine/types';

type Ctx = Record<string, string | number>;
const make = (scenario: string, seed = 1, praenomen = 'Gaius', nomen = 'Vibius') => {
  const s = createNewGame({ praenomen, nomen, background: 'nobilis', seed, scenario });
  s.pending = [];
  return s;
};
const lastLog = (s: GameState) => s.log[s.log.length - 1].text;
const D = (id: string) => DECISIONS.find((d) => d.id === id)!;
const makePrinceps = (s: GameState) => { s.era = 'principate'; s.princepsId = s.playerId; player(s).currentOffice = 'princeps'; };
const command = (s: GameState, province: string, imperial = false): Command => {
  s.player.command = { province, legions: 2, loyalty: 60, untilYear: s.year, extorted: 0, imperial };
  return s.player.command;
};
const senatorOf = (s: GameState): Person => Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.senator && p.id !== s.playerId && p.id !== s.princepsId)!;

describe('a civil war under the emperors is a war for the throne', () => {
  it('the legions hail a pretender emperor: no Rubicon, no censors, no tribes, no rebel in the lists', () => {
    const s = make('trajan', 1);
    s.year = 120;
    const pr = reigningPrinceps(s)!;
    const rebel = strongmanCandidates(s).find((p) => p.id !== pr.id)!;
    beginCivilWar(s, rebel.id, 'senate');
    expect(s.era).toBe('civil_war');
    expect(s.sflags.cwFromPrincipate).toBe('1');
    expect(imperialNames(s)).toBe(true);
    expect(lastLog(s)).toBe(`CIVIL WAR: the legions hail ${shortName(rebel)} emperor, and he marches on Rome to take the purple from ${shortName(pr)}!`);
    // the Senate still elects, as under the emperors; no censors, no elected military tribunes
    expect(senateChooses(s)).toBe(true);
    expect(imperialTribunes(s)).toBe(true);
    for (let y = 120; y < 126; y++) expect(censorElectionYear(s, y)).toBe(false);
    const consular = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== rebel.id && p.offices.some((o) => o.office === 'consul'))!;
    expect(eligibility(s, consular, 'censor').reasons).toContain('Censors are no longer elected: the emperors now take the censorship themselves.');
    expect(eligibility(s, rebel, 'consul').reasons).toContain('A man in arms against Rome stands for no office in it.');
    // no Republican bill comes back with the war
    expect(lawAvailable(s, 'lex_agraria').ok).toBe(false);
    holdElections(s);
    expect(Object.keys(s.electedNext)).toContain('consul');
    expect(Object.keys(s.electedNext)).not.toContain('censor');
    expect(Object.keys(s.electedNext)).not.toContain('military_tribune');
    expect(Object.values(s.electedNext).flat()).not.toContain(rebel.id);
    // and no tribes elect a chief priest while the throne is empty: the robe waits for the next emperor
    pr.alive = false;
    s.magistrates.pontifex_maximus = [];
    const n = s.log.length;
    inaugurate(s);
    expect(s.log.slice(n).some((l) => l.text.includes('The tribes elect'))).toBe(false);
    expect(s.magistrates.pontifex_maximus).toBeUndefined();
  });

  it('the Republic\'s tribes still elect a chief priest when the robe falls vacant', () => {
    const s = make('gracchi', 1);
    s.magistrates.pontifex_maximus = [];
    const n = s.log.length;
    inaugurate(s);
    expect(s.log.slice(n).some((l) => l.text.includes('The tribes elect'))).toBe(true);
  });

  it('a player hailed emperor by his legions hears "Ave Imperator", not "Alea iacta est"', () => {
    const s = make('trajan', 2);
    s.year = 120;
    const pr = reigningPrinceps(s)!;
    beginCivilWar(s, s.playerId, 'senate');
    expect(lastLog(s)).toBe(`AVE IMPERATOR. Your legions hail you emperor, and you march on Rome to take the purple from ${shortName(pr)}. Civil war has begun.`);
    expect(s.pending.map((e) => e.eventId)).toContain('rubicon');
    expect(EVENTS.rubicon.title(s, {})).toBe('Ave Imperator');
    expect(EVENTS.rubicon.text(s, {})).not.toMatch(/river|Rubicon|sacred boundary/);
    // a Republican march on Rome keeps its words
    const r = make('catiline', 2);
    beginCivilWar(r, r.playerId, 'senate');
    expect(lastLog(r)).toMatch(/^ALEA IACTA EST/);
    expect(EVENTS.rubicon.title(r, {})).toBe('Alea Iacta Est');
    expect(EVENTS.rubicon.text(r, { from: 'gallia_cisalpina' })).toContain('little river'); // only Cisalpine Gaul ends at it (R570)
  });

  it('a march on a First Citizen of the Republic\'s last years is in the words of its day: no emperor, no purple', () => {
    const s = make('catiline', 3);
    s.year = -50;
    const first = strongmanCandidates(s)[0];
    s.era = 'principate'; s.princepsId = first.id; first.currentOffice = 'princeps'; // a civil war won early made him master of Rome
    beginCivilWar(s, s.playerId, 'senate');
    expect(lastLog(s)).toBe(`AVE IMPERATOR. Your legions hail you imperator, and you march on Rome to take the state from ${shortName(first)}. Civil war has begun.`);
    const words = [EVENTS.rubicon.text(s, {}), EVENTS.rubicon_lost.text(s, {})].join(' ');
    expect(words).not.toMatch(/emperor|purple|Praetorian/i);
    expect(words).toContain('the First Citizen’s cavalry');
    // a general of his hailed by his legions
    const r = make('catiline', 4);
    r.year = -50;
    const holder = strongmanCandidates(r)[0];
    r.era = 'principate'; r.princepsId = holder.id; holder.currentOffice = 'princeps';
    const rebel = strongmanCandidates(r).find((p) => p.id !== holder.id)!;
    beginCivilWar(r, rebel.id, 'senate');
    expect(lastLog(r)).toBe(`CIVIL WAR: the legions hail ${shortName(rebel)} imperator, and he marches on Rome to take the state from ${shortName(holder)}!`);
    expect(EVENTS.civil_war.text(r, { rebel: rebel.id })).not.toMatch(/emperor|purple|Praetorian/i);
    // under the emperors, a war for an empty throne is not a war to free the Republic
    const e = make('trajan', 5);
    e.year = 117;
    reigningPrinceps(e)!.alive = false;
    e.princepsId = undefined;
    const claimant = strongmanCandidates(e)[0];
    beginCivilWar(e, claimant.id, 'senate');
    const t = EVENTS.civil_war.text(e, { rebel: claimant.id });
    expect(t).toContain('to claim the empty throne');
    expect(t).not.toMatch(/Republic|consuls/);
  });

  it('the Republic\'s march on Rome is not offered under the emperors', () => {
    const cross = ACTIONS.find((a) => a.id === 'cross_rubicon')!;
    const r = make('catiline', 6);
    command(r, 'gallia_cisalpina');
    expect(cross.visible!(r)).toBe(true);
    const e = make('nero', 6);
    e.year = 94; e.world.stability = 30;
    command(e, 'syria');
    expect(cross.visible!(e)).toBe(false);
  });

  it('a war for an empty throne whose claimant fell leaves him the last emperor, and the succession runs', () => {
    const s = make('trajan', 4);
    s.year = 117;
    const old = reigningPrinceps(s)!;
    old.alive = false; // the throne fell empty; the claimant (once the player) fought for it and died
    s.princepsId = undefined;
    const rebel = strongmanCandidates(s)[0];
    beginCivilWar(s, rebel.id, 'senate');
    expect(lastLog(s)).toBe(`CIVIL WAR: the legions hail ${shortName(rebel)} emperor, and he marches on Rome to claim the empty throne!`);
    s.sflags.throneClaim = old.id;
    s.sflags.cwSide = 'loyalist';
    endCivilWar(s, false);
    expect(s.era).toBe('principate');
    expect(s.princepsId).toBe(old.id);
    expect(rebel.alive).toBe(false);
    expect(s.pending.map((e) => e.eventId)).not.toContain('republic_saved');
    expect(s.sflags.cwFromPrincipate).toBeUndefined();
    checkEra(s);
    expect(s.princepsId).not.toBe(old.id);
    expect(s.people[s.princepsId!].alive).toBe(true);
  });
});

describe('the Republic\'s forms in their years', () => {
  it('the dictatorship for life ends with the Republic: not in AD 121, and not once a law has made a Princeps', () => {
    const s = make('trajan', 3);
    makePrinceps(s);
    s.year = 121;
    expect(gateFails(s, D('dictator_perpetuo').gate)).toContain('Until 45 BC');
    expect(decisionVisible(s, D('dictator_perpetuo'))).toBe(false);
    // a man who won a civil war in 50 BC may still take it, while the forms of the Republic stand
    const r = make('catiline', 3);
    makePrinceps(r);
    r.year = -50;
    expect(gateFails(r, D('dictator_perpetuo').gate)).toEqual([]);
    const forms = () => decisionReqs(r, D('dictator_perpetuo')).find((q) => q.label.startsWith('The forms of the Republic'))!;
    expect(forms().ok).toBe(true);
    r.laws.push({ id: 'lex_de_imperio', enactedYear: -50, proposerId: '' });
    expect(forms().ok).toBe(false);
  });

  it('the Rubicon is not offered once the Principate has begun, even in a Republic that lasted', () => {
    const s = make('catiline', 5);
    command(s, 'gallia_cisalpina');
    s.year = -20;
    expect(gateFails(s, D('cross_rubicon').gate)).toContain('Until 28 BC');
    expect(canCrossRubicon(s)).toMatch(/no frontier/);
    s.year = -50;
    expect(gateFails(s, D('cross_rubicon').gate)).toEqual([]);
    expect(canCrossRubicon(s) ?? '').not.toMatch(/no frontier/);
  });

  it('a ruler of the Republic\'s last years reads no word a Roman of his day could not use', () => {
    expect(D('pater_patriae').desc).not.toMatch(/Augustus/);
    expect(D('roman_death').desc).not.toMatch(/emperor|Seneca/i);
    expect(D('new_capital').desc).not.toMatch(/emperor|Empire/);
    expect(D('dictator_perpetuo').desc).not.toMatch(/Caesar/);
    const s = make('catiline', 6);
    makePrinceps(s);
    s.year = -64;
    const words = () => D('new_capital').arg!.options(s).map((o) => `${o.label} ${o.detail ?? ''}`).join(' ');
    const where = () => D('new_capital').arg!.options(s).map((o) => o.value);
    expect(words()).not.toMatch(/Diocletian|Augusta|Rhine army|Persians/);
    // only cities Rome holds: Antioch from Pompey's settlement (64), the Treveri only after Caesar's war in Gaul
    expect(where()).toEqual(['byzantium', 'nicomedia', 'mediolanum', 'antiochia']);
    s.year = -100;
    expect(where()).toEqual(['byzantium', 'mediolanum']);
    s.year = -40;
    expect(where()).toContain('treveri');
    expect(words()).toMatch(/Treveri on the Moselle On the Moselle, among the Belgae/);
    expect(words()).toMatch(/to watch the Parthians/);
    s.year = 300;
    expect(words()).toMatch(/Diocletian's city/);
    expect(words()).toMatch(/Augusta Treverorum On the Moselle, the Rhine army at the door/);
    expect(words()).toMatch(/to watch the Persians/);
    // with no city chosen, the court goes to one Rome holds
    s.year = -100;
    s.world.treasury = 1e8;
    D('new_capital').run(s, undefined);
    expect(['byzantium', 'mediolanum']).toContain(s.sflags.newCapital);
  });
});

describe('the Ides of March need a dictator', () => {
  const caesarOf = (s: GameState) => Object.values(s.people).find((p) => p.hist === 'caesar' && p.alive)!;

  it('a dictatorship laid down years ago is no tyranny; a dictator is named as what he is', () => {
    const s = make('catiline', 2);
    s.year = -44; s.month = 0;
    const c = caesarOf(s);
    delete s.sflags.dictator;
    c.offices.push({ office: 'dictator', year: -49 });
    expect(caesarDictatorship(s)).toBeUndefined();
    expect(ARCS.ides.start(s)).toBe(false);
    // dictator for a term
    s.sflags.dictator = c.id;
    s.flags.dictatorUntil = absMonth(s) + 4;
    expect(caesarDictatorship(s)).toBe('term');
    expect(ARCS.ides.start(s)).toBe(true);
    expect(EVENTS.id_lupercalia.text(s, {})).toContain('Caesar, dictator, watches');
    expect(EVENTS.id_lupercalia.text(s, {})).not.toContain('for life');
    // the term run out
    s.flags.dictatorUntil = absMonth(s) - 1;
    expect(caesarDictatorship(s)).toBeUndefined();
    // master of Rome after a civil war: dictator for life
    s.era = 'principate';
    s.princepsId = c.id;
    expect(caesarDictatorship(s)).toBe('life');
    expect(EVENTS.id_lupercalia.text(s, {})).toContain('Caesar, dictator for life, watches');
  });

  it('without the Ides, Caesar dies an ordinary death, not on the Ides of March', () => {
    const s = make('catiline', 2);
    s.year = -44; s.month = 11;
    if (s.arcs) delete s.arcs.ides;
    const c = caesarOf(s);
    for (let i = 0; i < 300 && c.alive; i++) contemporariesMonthly(s);
    expect(c.alive).toBe(false);
    expect(s.log.some((l) => l.text.includes('Ides of March'))).toBe(false);
  });

  it('Antony is called consul at the Lupercalia only if this game made him consul', () => {
    const s = make('catiline', 2);
    s.year = -44; s.month = 1;
    const c = caesarOf(s);
    s.era = 'principate'; s.princepsId = c.id;
    const ant = Object.values(s.people).find((p) => p.hist === 'antony' && p.alive)!;
    s.magistrates.consul = [c.id, ant.id];
    expect(EVENTS.id_lupercalia.text(s, {})).toContain('Then the consul Antony, naked and oiled');
    expect(ARCS.ides.stages[0].absent(s)).toContain('at the Lupercalia the consul Antony offered');
    s.magistrates.consul = [c.id, Object.values(s.people).find((p) => p.alive && p.senator && p.id !== ant.id && p.id !== c.id)!.id];
    expect(EVENTS.id_lupercalia.text(s, {})).toContain('Then Antony, naked and oiled');
    expect(ARCS.ides.stages[0].absent(s)).toContain('at the Lupercalia Antony offered');
  });

  it('a dictator for life does not die by chance as January 44 closes, the month before the Ides arc begins', () => {
    const s = make('catiline', 4);
    s.year = -44; s.month = 0;
    if (s.arcs) delete s.arcs.ides;
    const c = caesarOf(s);
    s.era = 'principate'; s.princepsId = c.id;
    expect(ARCS.ides.start(s)).toBe(true);
    for (let i = 0; i < 200; i++) contemporariesMonthly(s);
    expect(c.alive).toBe(true);
    // the arc begins in the next hook, and tells his death on the Ides
    arcsMonthly(s);
    expect(s.arcs?.ides).toBeDefined();
    // no dictatorship: nothing waits for him, and he dies an ordinary death in his year
    const t = make('catiline', 4);
    t.year = -44; t.month = 0;
    if (t.arcs) delete t.arcs.ides;
    delete t.sflags.dictator;
    const d = caesarOf(t);
    expect(ARCS.ides.start(t)).toBe(false);
    for (let i = 0; i < 200 && d.alive; i++) contemporariesMonthly(t);
    expect(d.alive).toBe(false);
    expect(t.log.some((l) => l.text.includes('Ides of March'))).toBe(false);
  });

  it('the triumvirs\' lists say what being found means to a man with no heir', () => {
    // a house with an heir at the start (the first seed that has one)
    const s = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => make('catiline', seed)).find((g) => currentHeir(g))!;
    s.year = -43; s.month = 10;
    (s.arcs ??= {}).ides = { stage: 3, tally: -2, stances: [] };
    const hide = EVENTS.id_proscribed.options[2];
    expect(hide.label).toBe('Hide in Rome.');
    const rest = '; otherwise you hide in a tomb until the lists close (stress +15)';
    const killed: Person[] = [];
    for (let h = currentHeir(s); h && killed.length < 100; h = currentHeir(s)) { h.alive = false; killed.push(h); }
    expect(killed.length).toBeGreaterThan(0);
    expect(hide.hint!(s, {})).toBe(`30% you are found and killed${NO_HEIR_NOTE}${rest}`);
    killed[0].alive = true;
    expect(currentHeir(s)).toBeDefined();
    expect(hide.hint!(s, {})).toBe(`30% you are found and killed${rest}`);
  });

  it('a man with no wife is hidden from the lists by a freedman, not by his wife', () => {
    let hidden = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = make('catiline', seed);
      s.year = -43; s.month = 10;
      (s.arcs ??= {}).ides = { stage: 3, tally: -2, stances: [] };
      const pc = player(s);
      const w = pc.spouseId ? s.people[pc.spouseId] : undefined;
      if (w) w.alive = false;
      const text = EVENTS.id_proscribed.options[2].effect(s, {});
      if (!pc.alive) continue;
      hidden++;
      expect(text).toContain('An old freedman of your house hides you');
      expect(text).not.toContain('Your wife');
    }
    expect(hidden).toBeGreaterThan(0);
  });

  describe('the Lupercalia of 44 BC is told once', () => {
    // a young senator in Rome in January 44 BC, with Caesar dictator: the yearly rite (religion.ts) is decided as January
    // closes, then the Ides arc (arcs.ts) opens with its own Lupercalia, in the same hook
    const setUp = (seed: number) => {
      const s = make('catiline', seed);
      s.year = -44; s.month = 0;
      const pc = player(s);
      pc.birthYear = -66; // 22: of an age to run with the Luperci
      s.player.inRome = true;
      delete s.player.soldier; delete s.player.staffPost; delete s.player.command; delete s.player.post; delete s.player.quietUntil;
      delete s.sflags.ward;
      if (s.arcs) delete s.arcs.ides;
      const c = Object.values(s.people).find((p) => p.hist === 'caesar' && p.alive)!;
      s.sflags.dictator = c.id;
      s.flags.dictatorUntil = absMonth(s) + 6;
      return s;
    };
    const monthEnd = (s: GameState) => { religionMonthly(s); arcsMonthly(s); };
    const ids = (s: GameState) => s.pending.map((e) => e.eventId);

    it('the yearly scene stands aside for the arc\'s', () => {
      let both = 0;
      for (let seed = 1; seed <= 6; seed++) {
        const s = setUp(seed);
        religionMonthly(s);
        if (!ids(s).includes('fest_lupercalia')) continue;
        both++;
        arcsMonthly(s);
        expect(ids(s)).toContain('id_lupercalia');
        expect(ids(s)).not.toContain('fest_lupercalia');
      }
      expect(both).toBeGreaterThan(0);
    });

    it('and so does its line in the log', () => {
      const s = setUp(3);
      s.sflags.riteWho_lupercalia = s.playerId;
      s.flags.rite_lupercalia = -44; // a scene last year: this year the rite is a line in the log (religionState riteDue)
      monthEnd(s);
      expect(ids(s)).toContain('id_lupercalia');
      expect(s.sflags.riteLater_lupercalia).toBeUndefined();
      s.month = 1;
      religionMonthly(s); // February closes: the lines kept for February are written
      expect(s.log.filter((l) => l.year === -44 && l.month === 1 && l.text.startsWith('The Lupercalia:'))).toEqual([]);
    });

    it('without the arc\'s scene, the yearly rite goes on', () => {
      const s = setUp(3);
      delete s.sflags.dictator; // no dictator, no Ides
      s.sflags.riteWho_lupercalia = s.playerId;
      s.flags.rite_lupercalia = -44;
      monthEnd(s);
      expect(ids(s)).not.toContain('id_lupercalia');
      expect(s.sflags.riteLater_lupercalia).toMatch(/^The Lupercalia:/);
      // away from the city: the news of the crown is a line, and the yearly rite is not touched either
      const t = setUp(3);
      t.player.staffPost = { governorId: senatorOf(t).id, province: 'Asia', role: 'legate', untilYear: -43 };
      t.sflags.riteWho_lupercalia = t.playerId;
      t.flags.rite_lupercalia = -44;
      monthEnd(t);
      expect(ids(t)).not.toContain('id_lupercalia');
      expect(t.log.some((l) => l.text.startsWith('News from Rome: at the Lupercalia'))).toBe(true);
      expect(t.sflags.riteLater_lupercalia).toMatch(/^The Lupercalia:/);
    });
  });
});

describe('the name the player chose', () => {
  it('a famous Roman of these years keeps his name; the player is told his own, and the logs use it', () => {
    const real = playerPraenomen({ praenomen: 'Gaius', nomen: 'Julius', cognomen: 'Caesar', scenario: 'catiline' });
    expect(real).not.toBe('Gaius');
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', cognomen: 'Caesar', background: 'patrician', seed: 4, scenario: 'catiline' });
    expect(player(s).praenomen).toBe(real);
    expect(s.log.some((l) => l.text.startsWith(`${real} Julius assumes the toga virilis`))).toBe(true);
    expect(s.log.some((l) => l.text.startsWith('Gaius Julius assumes'))).toBe(false);
    expect(Object.values(s.people).some((p) => p.hist === 'caesar' && p.praenomen === 'Gaius')).toBe(true);
    expect(playerPraenomen({ praenomen: 'Marcus', nomen: 'Ulpius', cognomen: 'Traianus', scenario: 'trajan' })).not.toBe('Marcus');
    expect(playerPraenomen({ praenomen: 'Gaius', nomen: 'Vibius', scenario: 'gracchi' })).toBe('Gaius');
  });

  it('an ordinary Roman who bears the chosen name takes another praenomen; the player keeps his', () => {
    const base = make('gracchi', 7);
    const twin = Object.values(base.people).find((p) => p.alive && p.gender === 'm' && !p.hist && !base.families[p.familyId].isPlayer
      && playerPraenomen({ praenomen: p.praenomen, nomen: p.nomen, cognomen: p.cognomen, scenario: 'gracchi' }) === p.praenomen)!;
    const s = createNewGame({ praenomen: twin.praenomen, nomen: twin.nomen, cognomen: twin.cognomen, background: 'nobilis', seed: 7, scenario: 'gracchi' });
    const pc = player(s);
    const key = (p: Person) => `${p.praenomen}|${p.nomen}|${p.cognomen ?? ''}`;
    expect(pc.praenomen).toBe(twin.praenomen);
    expect(s.people[twin.id].praenomen).not.toBe(twin.praenomen);
    expect(Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && key(p) === key(pc)).map((p) => p.id)).toEqual([pc.id]);
  });
});

describe('words in good English', () => {
  it('every rank of every calling reads in a sentence, with one article and no stray capital', () => {
    for (const c of Object.values(CALLINGS)) for (const r of c.ranks) {
      const ph = rankPhrase(r);
      expect(ph, r).toMatch(/^(a|an|the) /);
      expect(ph, r).not.toMatch(/^(a|an|the) (a|an|the) /i);
      expect(ph.charAt(0), r).toBe(ph.charAt(0).toLowerCase());
    }
    expect(rankPhrase('A second Cato')).toBe('a second Cato');
    expect(rankPhrase('Builder of Rome')).toBe('a builder of Rome');
    expect(rankPhrase('Improver')).toBe('an improver');
    expect(rankPhrase('Oracle of the law')).toBe('an oracle of the law');
    const s = make('gracchi', 8);
    s.player.calling = { id: 'agricola', xp: CALLING_XP[4] - 1, since: s.year };
    expect(practiseCalling(s)).toContain('You are now a second Cato.');
  });

  it('the eve of the vote names the men to be elected and the office, never "the consul" for the consulship', () => {
    const OFFICES_RUN = ['consul', 'praetor', 'aedile', 'tribune_plebs', 'quaestor'];
    expect(OFFICES_RUN.map(officePlural)).toEqual(['consuls', 'praetors', 'aediles', 'tribunes of the plebs', 'quaestors']);
    const r = make('gracchi', 9);
    for (const office of OFFICES_RUN) {
      r.player.candidacy = { office, year: r.year, effort: 2, spent: 0, endorsements: [] };
      expect(EVENTS.election_eve.text(r, {})).toContain(`to elect next year's ${officePlural(office)}.`);
    }
    const s = make('trajan', 9);
    for (const office of OFFICES_RUN) {
      s.player.candidacy = { office, year: s.year, effort: 2, spent: 0, endorsements: [] };
      for (let v = 0; v < 8; v++) for (const stake of ['caesar', 'cold', 'rival', 'defeat', 'close', 'plain']) {
        const t = EVENTS.senate_eve.text(s, { v, stake, names: 9, seats: 2, presider: '' });
        expect(t).not.toMatch(/(for|of) the (consul|praetor|aedile|quaestor)\b/);
        expect(t).not.toContain('tribune_plebs');
      }
    }
    expect(officeship('tribune_plebs')).toBe('tribunate');
  });

  it('a hint never promises a chance of 100% becoming 100%, and a certain race sells no paid move', () => {
    expect(chanceAfter(1, 1)).toBe('your chance is already certain (100%)');
    expect(chanceAfter(0.5, 0.6)).toBe('your chance becomes 60%');
    expect(chanceAfter(0.5, 0.502)).toBe('your chance stays at 50%');
    const s = make('gracchi', 9);
    const pc = player(s);
    pc.birthYear = s.year - 31; pc.dignitas = 5000;
    s.player.inRome = true; s.player.popularity = 100; s.player.money = 1e6; s.player.clients = 400; s.player.influence = 50;
    s.player.candidacy = { office: 'quaestor', year: s.year, effort: 200, spent: 500_000, endorsements: Object.keys(s.families).slice(0, 8) };
    expect(winChance(s, 'quaestor')).toBe(1);
    s.flags.prerogFor = 1;
    const hints = [...EVENTS.election_eve.options, ...EVENTS.polling_day.options].map((o) => o.hint?.(s, {}) ?? '');
    s.flags.prerogFor = 0;
    hints.push(...EVENTS.polling_day.options.map((o) => o.hint?.(s, {}) ?? ''));
    for (const h of hints) {
      expect(h).not.toMatch(/becomes 100%/);
      expect(h).not.toMatch(/100% → 100%|100% to 100%/);
    }
    expect(hints.some((h) => h.includes('already certain'))).toBe(true);
    // no rival, no promise about his opinion
    expect(EVENTS.polling_day.options[3].hint!(s, {})).toBe('You do not stand this year; dignitas +2');
    // the silver, the clients' breakfast, the story, the greeting and the augur all buy nothing now: blocked, and why
    const rival = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId && !p.hist)!;
    s.player.candidacy.rival = { id: rival.id, push: 5, moves: 0 };
    const eve = EVENTS.election_eve.options, day = EVENTS.polling_day.options;
    for (const o of [eve[1], eve[2], eve[3], day[1], day[2]]) expect(o.blocked!(s, {}), o.label).toBe(CERTAIN);
    expect(eve[0].blocked).toBeUndefined();
    expect(day[3].blocked!(s, {})).toBeNull(); // withdrawing is no purchase
    // a race still open sells them as before
    s.player.candidacy = { office: 'quaestor', year: s.year, effort: 0, spent: 0, endorsements: [] };
    pc.dignitas = 0; s.player.popularity = 10;
    while (winChance(s, 'quaestor') < 0.4) pc.dignitas += 5; // open: what would not move the chance is not sold (R545)
    expect(winChance(s, 'quaestor')).toBeLessThan(0.995);
    for (const o of [eve[1], eve[2]]) expect(o.blocked!(s, {}), o.label).toBeNull();
    // and the Senate's eve: no doors, no dinners for a seat already won
    const t = make('trajan', 9);
    t.people[t.playerId].birthYear = t.year - 31;
    t.player.influence = 40; t.player.money = 1e6; t.people[t.playerId].dignitas = 5000; t.player.popularity = 100; t.player.clients = 400; // far ahead of the whole field, new men of the towns included
    t.player.candidacy = { office: 'quaestor', year: t.year, effort: 200, spent: 0, endorsements: [] };
    expect(winChance(t, 'quaestor')).toBe(1);
    expect(EVENTS.senate_eve.options[1].blocked!(t, {})).toBe(CERTAIN);
    expect(EVENTS.senate_eve.options[2].blocked!(t, {})).toBe(CERTAIN);
  });

  it('the centuries vote for consuls and praetors; the tribes for the rest', () => {
    const s = make('gracchi', 9);
    const greet = EVENTS.polling_day.options[1];
    s.player.candidacy = { office: 'praetor', year: s.year, effort: 2, spent: 0, endorsements: [] };
    expect(greet.labelFn!(s, {})).toMatch(/century/);
    s.player.candidacy.office = 'quaestor';
    expect(greet.labelFn!(s, {})).toMatch(/tribe/);
  });
});

describe('the night before the Senate votes', () => {
  /** A seat worth fighting for under Trajan: an aedileship the Senate could give either way. */
  const contested = () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'novus', seed: 9, scenario: 'trajan' });
    const pc = s.people[s.playerId];
    pc.birthYear = s.year - 37;
    s.pending = [];
    s.player.inRome = true; s.player.influence = 40; s.player.popularity = 60;
    s.player.candidacy = { office: 'aedile', year: s.year, effort: 2, spent: 50_000, endorsements: ['a', 'b', 'c', 'd'] };
    for (let d = 0; d <= 50_000 && !senateStake(s, 'aedile'); d += 25) pc.dignitas = d;
    s.month = ELECTION_MONTH - 1;
    return s;
  };

  it('opens differently each year, is drawn when queued, and reads without dice', () => {
    const s = contested();
    reigningPrinceps(s)!.opinion = 0;
    expect(senateStake(s, 'aedile')).not.toBe('');
    const vs: number[] = [];
    const texts: string[] = [];
    for (let k = 0; k < 24; k++) {
      s.pending = []; delete s.flags.eveYear;
      electionEveMonthly(s);
      const pe = s.pending[0];
      expect(pe?.eventId).toBe('senate_eve');
      expect(String(pe.ctx.stake)).not.toBe('');
      vs.push(Number(pe.ctx.v));
      const rng = s.rng;
      const t = EVENTS.senate_eve.text(s, pe.ctx);
      expect(EVENTS.senate_eve.text(s, pe.ctx)).toBe(t);
      expect(s.rng).toBe(rng);
      expect(t).toContain(`your chance at ${Math.round(winChance(s, 'aedile') * 100)}%`);
      texts.push(t);
    }
    for (let k = 1; k < vs.length; k++) {
      expect(vs[k]).not.toBe(vs[k - 1]);
      expect(texts[k]).not.toBe(texts[k - 1]);
    }
    expect(new Set(vs).size).toBeGreaterThanOrEqual(3);
  });

  it('turns on the year\'s mood: a war on the frontier, a hard year, a quiet one', () => {
    const s = contested();
    reigningPrinceps(s)!.opinion = 0;
    s.world.wars = [{ id: 'wd', name: 'the Dacians', province: 'pannonia', enemyStrength: 60, startedYear: s.year - 1, progress: 0, severity: 2 }];
    s.world.stability = 20;
    const seen = new Map<number, Ctx>();
    for (let k = 0; k < 60; k++) {
      s.pending = []; delete s.flags.eveYear;
      electionEveMonthly(s);
      const pe = s.pending[0];
      seen.set(Number(pe.ctx.v), pe.ctx);
    }
    const texts = [...seen.values()].map((c) => EVENTS.senate_eve.text(s, c));
    expect(texts.some((x) => x.includes('the war against the Dacians'))).toBe(true);
    expect(texts.some((x) => x.includes('a hard year in the city'))).toBe(true);
    expect(texts.some((x) => x.includes('A quiet year'))).toBe(false);
    // a quiet year, with no war and no trouble
    s.world.wars = []; s.world.stability = 70; s.world.plebUnrest = 20;
    const quiet: string[] = [];
    for (let k = 0; k < 60; k++) {
      s.pending = []; delete s.flags.eveYear;
      electionEveMonthly(s);
      quiet.push(EVENTS.senate_eve.text(s, s.pending[0].ctx));
    }
    expect(quiet.some((x) => x.includes('A quiet year'))).toBe(true);
    expect(quiet.some((x) => x.includes('the war against') || x.includes('a hard year'))).toBe(false);
  });

  it('what is at stake: the emperor\'s favour or his silence, a defeat still fresh', () => {
    const s = contested();
    const pr = reigningPrinceps(s)!;
    // (at an even chance: the emperor's opinion moves the count as well, and a hopeless race is no scene)
    pr.opinion = 50;
    expect(senateStake(s, 'aedile', 0.5)).toBe('caesar');
    pr.opinion = -40;
    expect(senateStake(s, 'aedile', 0.5)).toBe('cold');
    pr.opinion = 0;
    expect(senateStake(s, 'aedile', 0.5)).toBe('close');
    expect(senateStake(s, 'aedile', 0.8)).toBe('plain');
    s.flags.repulsa_aedile = 1; s.flags.repulsaYear_aedile = s.year - 1;
    expect(senateStake(s, 'aedile', 0.5)).toBe('defeat');
    expect(EVENTS.senate_eve.text(s, { v: 0, stake: 'defeat' })).toContain('Last year they passed you over for the aedileship.');
    // (his word comes down only for a man with some chance: beside one in fifty it was no word at all, R571)
    expect(EVENTS.senate_eve.text(s, { v: 0, stake: 'caesar' })).toContain('Nobody has heard him say that he is thinking of you for this');
    s.people[s.playerId].dignitas += 2000; s.player.influence = 200; s.player.candidacy!.effort = 400; pr.opinion = 50;
    expect(EVENTS.senate_eve.text(s, { v: 0, stake: 'caesar' })).toContain('the emperor would be glad to see your name carried');
  });

  it('a race already settled is one line in the annals, never the same line twice running', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'novus', seed: 9, scenario: 'trajan' });
    s.pending = [];
    s.people[s.playerId].birthYear = s.year - 31;
    s.player.inRome = true;
    s.player.candidacy = { office: 'quaestor', year: s.year, effort: 200, spent: 0, endorsements: [] };
    s.people[s.playerId].dignitas = 5000; s.player.popularity = 100; s.player.clients = 400; // far ahead of the whole field, new men of the towns included
    s.month = ELECTION_MONTH - 1;
    expect(winChance(s, 'quaestor')).toBe(1);
    expect(senateStake(s, 'quaestor')).toBe('');
    const lines: string[] = [];
    for (let k = 0; k < 8; k++) {
      delete s.flags.eveYear;
      const n = s.log.length;
      electionEveMonthly(s);
      expect(s.pending).toEqual([]);
      expect(s.log.length).toBe(n + 1);
      lines.push(lastLog(s));
    }
    for (const l of lines) expect(l).toContain('(your chance: 100%)');
    for (let k = 1; k < lines.length; k++) expect(lines[k]).not.toBe(lines[k - 1]);
    // a race no night at the doors could lift above one in ten is settled too
    s.player.candidacy = { office: 'consul', year: s.year, effort: 0, spent: 0, endorsements: [] };
    expect(winChance(s, 'consul')).toBeLessThanOrEqual(0.1);
    expect(senateStake(s, 'consul')).toBe('');
    delete s.flags.eveYear;
    electionEveMonthly(s);
    expect(s.pending).toEqual([]);
    expect(lastLog(s)).toMatch(/consul(s|ship)/);
    expect(lastLog(s)).toMatch(/\(your chance: \d+%\)\.$/);
  });
});

describe('the Senate\'s honours, voted once to each Caesar', () => {
  const game = (seed: number) => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario: 'trajan' });
    s.pending = []; s.player.inRome = true;
    const pc = s.people[s.playerId]; pc.senator = true; pc.currentOffice = undefined;
    return s;
  };
  const reign = (s: GameState, hist: string | undefined, year: number, traits?: string[]): Person => {
    const pr = reigningPrinceps(s)!;
    pr.hist = hist;
    if (traits) pr.traits = traits;
    s.year = year;
    return pr;
  };
  /** Run the monthly hook, answering each scene with `answer` (or clearing it), the cooldown cleared after each. */
  const run = (s: GameState, months: number, answer: (id: string, ctx: Ctx) => number | undefined, stop = () => false) => {
    for (let k = 0; k < months && !stop(); k++) {
      adulatioMonthly(s);
      const pe = s.pending[0];
      if (pe) {
        const i = answer(pe.eventId, pe.ctx);
        if (i !== undefined) resolveEvent(s, i);
        s.pending = []; delete s.flags.adulatioAt;
      }
      s.stats.monthsPlayed++;
    }
  };

  it('a month bears his name once; then a temple, then the gods\' procession, then nothing is left to outdo', () => {
    const s = game(3);
    const pr = reign(s, 'trajan_f', 105);
    const o = EVENTS.adulatio_flood.options[0];
    const ctx: Ctx = { pid: pr.id, t: 0, a: 0, b: 2 };
    const labels: string[] = [];
    for (let k = 0; k < 3; k++) {
      expect(o.hidden!(s, ctx)).toBe(false);
      expect(o.blocked!(s, ctx)).toBeNull();
      labels.push(o.labelFn!(s, ctx));
      o.effect(s, ctx);
    }
    expect(labels[0]).toMatch(/month of his birth/);
    expect(labels[1]).toMatch(/temple to his Genius/);
    expect(labels[2]).toMatch(/procession/);
    expect(outdone(s, pr.id)).toBe(3);
    expect(o.hidden!(s, ctx)).toBe(true);
    expect(o.blocked!(s, ctx)).toBeTruthy();
    // the next Caesar is a new man to flatter
    expect(o.labelFn!(s, { ...ctx, pid: 'the_next_caesar' })).toMatch(/month of his birth/);
    // Tiberius refuses the month every time, and nothing is counted
    const t = game(4);
    const tib = reign(t, 'tiberius_c', 20);
    const tctx: Ctx = { pid: tib.id, t: 0, a: 0, b: 2 };
    o.effect(t, tctx);
    expect(outdone(t, tib.id)).toBe(0);
    expect(o.labelFn!(t, tctx)).toMatch(/month of his birth/);
  });

  it('a freedman voted honours is not voted them again under the same Caesar', () => {
    const s = game(4);
    const pr = reign(s, 'claudius_e', 49);
    expect(freedmenOf(s, pr).map(([n]) => n)).toEqual(['Callistus', 'Narcissus']);
    const names: string[] = [];
    run(s, 100_000, (id, c) => { if (id !== 'adulatio_freedman') return undefined; names.push(String(c.name)); return 1; }, () => names.length >= 2);
    expect([...names].sort()).toEqual(['Callistus', 'Narcissus']);
    expect(honoured(s, pr.id, 'Callistus') && honoured(s, pr.id, 'Narcissus')).toBe(true);
    run(s, 3000, (id) => { expect(id).not.toBe('adulatio_freedman'); return undefined; });
    // an idle Caesar of no history leaves the palace to four freedmen, each honoured once
    const g = game(5);
    const idle = reign(g, undefined, 120, ['lazy']);
    const gen: string[] = [];
    run(g, 100_000, (id, c) => { if (id !== 'adulatio_freedman') return undefined; gen.push(String(c.name)); return 1; }, () => gen.length >= 4);
    expect(gen.length).toBe(4);
    expect(new Set(gen).size).toBe(4);
    expect(freedmenOf(g, idle).every(([n]) => honoured(g, idle.id, n))).toBe(true);
  });

  it('a title or an oath voted once is not proposed again to the same Caesar', () => {
    const s = game(2);
    reign(s, 'trajan_f', 105);
    const floods: number[] = [];
    let count = 0;
    run(s, 200_000, (id, c) => { if (id === 'adulatio_flood') { floods.push(Number(c.a), Number(c.b)); count++; } return undefined; }, () => count >= 12);
    expect(count).toBe(12);
    for (const i of [1, 4, 5]) expect(floods.filter((x) => x === i).length, `proposal ${i}`).toBeLessThanOrEqual(1);
  });

  it('what you did under one Caesar is remembered under him, not under the next', () => {
    const s = game(5);
    const pr = reign(s, 'trajan_f', 105);
    const ctx: Ctx = { pid: pr.id, t: 0, a: 0, b: 2 };
    s.sflags.adulatioMovedBy = s.playerId; s.sflags.adulatioMovedFor = 'Narcissus'; s.sflags.adulatioMovedUnder = 'claudius_long_dead';
    expect(EVENTS.adulatio_flood.text(s, ctx)).not.toContain('Narcissus');
    s.sflags.adulatioMovedUnder = pr.id;
    expect(EVENTS.adulatio_flood.text(s, ctx)).toContain('you moved the honours of Narcissus');
    s.sflags.adulatioSilentBy = s.playerId; s.sflags.adulatioSilentUnder = 'claudius_long_dead';
    expect(silentThroughHonours(s)).toBe(false);
    s.sflags.adulatioSilentUnder = pr.id;
    expect(silentThroughHonours(s)).toBe(true);
  });
});

describe('the Senate prorogues a proconsul, never an emperor or his legate', () => {
  const prorogue = (s: GameState) => enactMotion(s, makeDecreeMotion(s, 'prorogue', senatorOf(s), { target: s.playerId }));
  const seek = () => ACTIONS.find((a) => a.id === 'seek_prorogation')!;

  it('a proconsul of the Republic', () => {
    const s = make('gracchi', 10);
    const cmd = command(s, 'macedonia');
    expect(senateCommand(s)).toBe(cmd);
    expect(seek().visible!(s)).toBe(true);
    prorogue(s);
    expect(cmd.untilYear).toBe(s.year + 1);
  });

  it('the emperor\'s own command, and an imperial legate\'s', () => {
    const e = make('trajan', 10);
    makePrinceps(e);
    const own = command(e, 'syria');
    expect(senateCommand(e)).toBeUndefined();
    expect(seek().visible!(e)).toBe(false);
    prorogue(e);
    expect(own.untilYear).toBe(e.year);
    enactMotion(e, makeDecreeMotion(e, 'recall', senatorOf(e), { target: e.playerId }));
    expect(e.player.command).toBe(own);
    const l = make('trajan', 11);
    const legate = command(l, 'syria', true);
    expect(senateCommand(l)).toBeUndefined();
    prorogue(l);
    expect(legate.untilYear).toBe(l.year);
  });
});

describe('a client king is named Friend and Ally once, and he is the king who reigns', () => {
  const names = (s: GameState, kingdom: string) => clientKings(s).filter((k) => k.kingdom === kingdom).map((k) => k.king);
  const motionTitle = (s: GameState) => s.senate.motion?.title ?? '';

  it('Pergamum under Eumenes II has no King Attalus, and each Ptolemy is his own king', () => {
    const s = make('hannibal', 1);
    s.year = -170;
    expect(names(s, 'Pergamum')).toEqual(['King Eumenes']);
    expect(names(s, 'Egypt')).toEqual(['King Ptolemy Philometor']);
    s.year = -150;
    expect(names(s, 'Pergamum')).toEqual(['King Attalus Philadelphus']);
    s.year = -135;
    expect(names(s, 'Pergamum')).toEqual(['King Attalus Philometor']);
    s.year = -130; // willed to Rome
    expect(names(s, 'Pergamum')).toEqual([]);
    s.year = -210;
    expect(names(s, 'Pergamum')).toEqual(['King Attalus']);
    // at most one king of a kingdom in any year but the year a reign passes to the next
    for (let y = -218; y <= 360; y++) {
      if (y === 0) continue;
      s.year = y;
      const byKingdom = new Map<string, number>();
      for (const k of clientKings(s)) byKingdom.set(k.kingdom, (byKingdom.get(k.kingdom) ?? 0) + 1);
      for (const [kingdom, n] of byKingdom) expect(n, `${kingdom} ${y}`).toBeLessThanOrEqual(2);
    }
  });

  it('in sixty years of Senate business each king comes before the House once at most', () => {
    const s = make('hannibal', 3);
    const seen = new Map<string, number>();
    for (let y = -210; y <= -150; y++) {
      for (let m = 0; m < 12; m++) {
        s.year = y; s.month = m;
        s.senate.motion = undefined;
        scheduleMotion(s);
        const title = motionTitle(s);
        if (!/Friend and Ally$/.test(title)) continue;
        seen.set(title, (seen.get(title) ?? 0) + 1);
        if (/of Pergamum/.test(title) && y >= -196 && y <= -160) expect(title).toBe('Name King Eumenes of Pergamum Friend and Ally');
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(3);
    for (const [title, n] of seen) expect(n, title).toBe(1);
    // a king once named is not offered again, even in a later reign of his (Ptolemy Soter came back in 88)
    const t = make('social', 1);
    t.year = -110;
    t.flags.amicusRex_ptolemy9 = 1;
    t.year = -85;
    expect(names(t, 'Egypt')).toEqual([]);
  });
});
