import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { ACTIONS, actionDesc, actionName, performAction } from '../src/engine/actions';
import { warFace } from '../src/data/warfare';
import { joinedToItaly } from '../src/data/world';
import { npcGovernors } from '../src/engine/provstate';
import { aloneExamples, takeThrone } from '../src/engine/purple';
import { scheduleMotion } from '../src/engine/senate';
import { MASK_FROM } from '../src/engine/imagines';
import { borrowers } from '../src/engine/usura';
import { peterShrine } from '../src/engine/faith';
import { sonsLine } from '../src/engine/senexNuptiae';
import { contemporaries, contemporariesMonthly } from '../src/engine/contemporaries';
import { failingHeir } from '../src/engine/regisMors';
import { attitudeWordOne } from '../src/engine/foreignState';
import { partnerVerb } from '../src/engine/commerce';
import { annalLine } from '../src/engine/annals';
import { pastVoice } from '../src/engine/annalVoice';
import { tidy } from '../src/engine/effects';
import { fullName, player, shortName } from '../src/engine/util';
import { famousNames, figureOf, nomenKey } from '../src/data/contemporaries';
import { EARLY_IMPERIAL_GENTES } from '../src/data/names';
import { POWER_DEFS } from '../src/data/powers';
import type { GameState } from '../src/engine/types';

const game = (scenario: string, seed = 536) => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario } as never);
const at = (s: GameState, year: number, month = 5) => { s.year = year; s.month = month; return s; };
const byHist = (s: GameState, h: string) => Object.values(s.people).find((p) => p.hist === h)!;

describe('R536: who fights, who governs, where', () => {
  it('gives a named foe his own way of war (18)', () => {
    expect(warFace('Dacian War')).toBeTruthy();
    expect(JSON.stringify(warFace('War with the Persians'))).not.toMatch(/Parthian/);
  });
  it('never makes the reigning emperor a governor (20)', () => {
    const s = game('nero');
    expect(Object.values(npcGovernors(s)).some((g) => g.id === s.princepsId)).toBe(false);
  });
  it('counts Cisalpine Gaul as Italy from 42 BC (21)', () => {
    expect(joinedToItaly('gallia_cisalpina', -43)).toBe(false);
    expect(joinedToItaly('gallia_cisalpina', -42)).toBe(true);
    expect(joinedToItaly('hispania', 100)).toBe(false);
  });
});

describe('R536: nothing before its year (23, 26, 30)', () => {
  it('names only risings that have been', () => {
    expect(aloneExamples(20)).not.toMatch(/Vindex|Saturninus|Cassius|Scribonianus/);
    expect(aloneExamples(69)).toMatch(/Vindex/);
    expect(aloneExamples(69)).not.toMatch(/Saturninus|Cassius/);
    expect(aloneExamples(120)).not.toMatch(/Avidius/);
    expect(aloneExamples(200)).toMatch(/Avidius/);
  });
  it('keeps the borrowers and the shrine of Peter to their years', () => {
    expect(borrowers(-60)).not.toContain('Salamis on Cyprus');
    expect(borrowers(-50)).toContain('the king of Cappadocia');
    expect(borrowers(100)).not.toContain('the king of Cappadocia');
    for (const y of [-200, -150, -133, -20, 60, 200, 375]) expect(borrowers(y).length).toBeGreaterThan(0);
    expect(peterShrine(314)).not.toMatch(/basilica/);
    expect(peterShrine(360)).toMatch(/basilica/);
  });
  it('waits a generation for the mask that offends Caesar', () => {
    const s = game('trajan');
    expect(EVENTS.mask_funeral.valid!(at(s, MASK_FROM), {})).toBe(true);
    expect(EVENTS.mask_funeral.valid!(at(s, MASK_FROM - 1), {})).toBe(false);
  });
  it('has no source references in what the powers are and give', () => {
    // (the rulers' notes on the World card keep theirs: tests/r485.test.ts)
    const show = JSON.stringify(POWER_DEFS, (k, v) => (k === 'note' ? undefined : v));
    expect(show.match(/\([^()"]*\d+\.\d+[^()"]*\)/g) ?? []).toEqual([]);
  });
});

describe('R536: names (24, 29, 43)', () => {
  it('calls Caesar\'s heir by the name of the year', () => {
    const s = game('catiline');
    const o = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && !p.hist && p.familyId !== s.playerFamilyId && contemporaries(s).includes(p)) ?? contemporaries(s)[0];
    const c = byHist(s, 'caesar');
    o.hist = 'octavian'; o.birthYear = -63;
    at(s, -50); contemporariesMonthly(s);
    expect(o.styled).toBeUndefined();
    c.alive = false; c.deathYear = -44;
    at(s, -43); contemporariesMonthly(s);
    expect(shortName(o)).toBe('Caesar Octavianus');
    s.princepsId = o.id; s.era = 'principate'; at(s, -27, 0); contemporariesMonthly(s);
    expect(fullName(o)).toBe('Augustus');
  });
  it('tells Titus from Vespasian', () => {
    const s = game('nero');
    const t = byHist(s, 'titus'), v = byHist(s, 'vespasian');
    expect(t && v).toBeTruthy();
    expect(shortName(t)).toBe('Titus Flavius');
    expect(shortName(v)).not.toBe(shortName(t));
  });
  it('lends no random man a famous name, however it is spelt', () => {
    expect(nomenKey('Julius')).toBe(nomenKey('Iulius'));
    expect(famousNames().has('Sextus|Iulius|Frontinus')).toBe(true);
    expect(JSON.stringify(EARLY_IMPERIAL_GENTES)).not.toMatch(/Tacitus|Frontinus/);
  });
});

describe('R536: deaths in their month (37, 38)', () => {
  it('Domitian does not die before September', () => {
    const s = game('trajan');
    const d = contemporaries(s).find((p) => p.alive && p.id !== s.princepsId && !figureOf(p)?.ruler)!;
    d.hist = 'domitian'; d.birthYear = 51;
    expect(figureOf(d)!.deathMonth).toBe(8);
    for (let m = 0; m < 8; m++) { at(s, 96, m); contemporariesMonthly(s); expect(d.alive).toBe(true); }
  });
  it('no one names Shapur II before he is born', () => {
    const s = at(game('constantine'), 308);
    expect(failingHeir(s, 'persia')).toBeUndefined();
  });
});

describe('R536: the words', () => {
  it('counts the sons who live (27)', () => {
    const s = game('trajan');
    const pc = player(s);
    const son = (id: string, birthYear: number, alive = true) => { s.people[id] = { ...pc, id, gender: 'm', birthYear, alive, childrenIds: [], fatherId: pc.id, hist: undefined }; pc.childrenIds.push(id); return s.people[id]; };
    pc.childrenIds = [];
    const a = son('sonA', s.year - 25);
    expect(sonsLine(s, a)).toMatch(/the only son of this house all his life/);
    const b = son('sonB', s.year - 23);
    expect(sonsLine(s, a)).toMatch(/^Your sons/);
    b.alive = false;
    expect(sonsLine(s, a)).toMatch(/only son left/);
  });
  it('rests a soldier in camp, not in the country (40)', () => {
    const s = game('trajan');
    const rest = ACTIONS.find((a) => a.id === 'rest')!;
    expect(actionName(s, rest)).toBe('Retire to the Country');
    s.player.inRome = false;
    expect(actionName(s, rest)).toBe('Take Some Rest');
    expect(actionDesc(s, rest)).not.toMatch(/city/);
    s.pending = [];
    const out = performAction(s, 'rest');
    expect(out).not.toMatch(/villa/);
    expect(s.log.some((e) => e.text.startsWith('Take Some Rest: '))).toBe(true);
  });
  it('votes the emperor\'s powers once (35)', () => {
    const s = game('trajan');
    takeThrone(s, 'vacant');
    const n = s.log.length;
    scheduleMotion(s);
    expect(s.log.slice(n).some((e) => /all the powers held by the principes/.test(e.text))).toBe(false);
    expect(s.laws.some((l) => l.id === 'lex_de_imperio')).toBe(true);
  });
  it('agrees in number, and puts the annals in the past (31, 32, 42)', () => {
    expect(partnerVerb('the brothers Seius', 'manages', 'manage')).toBe('manage');
    expect(partnerVerb('Theon', 'manages', 'manage')).toBe('manages');
    expect(attitudeWordOne(60)).not.toMatch(/friends|allies/);
    expect(pastVoice('You speak their tongue, and need no interpreter.', 'Marcus')).toMatch(/needed no interpreter/);
    const line = annalLine({ year: 100, month: 1, kind: 'event', text: 'Philo, Who Writes Faster Than You Speak: Buy him. — He is yours.' } as never, 'Marcus');
    expect(line).toMatch(/Than He Spoke/);
    expect(tidy('Their regard for you +0 (now 100)')).toBe('Their regard for you unchanged (now 100)');
    expect(tidy('Regard +0.5')).toBe('Regard +0.5');
  });
  it('states what the thanks to Jupiter are worth (41)', () => {
    const s = game('trajan');
    expect(EVENTS.election_won.options.some((o) => /Dignitas \+2, stress −10/.test(o.hint?.(s, {}) ?? ''))).toBe(true);
  });
  it('does not reproach an emperor with the consulship (doubt 5)', () => {
    const s = game('trajan');
    expect(EVENTS.house_disappointed.options[1].labelFn!(s, {})).not.toMatch(/Republic/);
  });
});
