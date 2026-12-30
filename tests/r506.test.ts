// Round 506: the rites of an age. The pestilence that an angry heaven sends on Rome named the Esquiline's pyres in
// every century, and called for a dictator to drive the nail under the emperors and in a Christian life; a Christian
// house's plain wedding offered a pig to Tellus; a quiet funeral burned its dead in the age of the sarcophagi.
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/nuptiae';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { pestBlame, pestDead, pestRite } from '../src/engine/religion';
import { rel } from '../src/engine/religionState';
import { setStatus } from '../src/engine/faithState';
import { NO_WEDDING_MONTHS, nuptiaeMonthly } from '../src/engine/nuptiae';
import type { GameState } from '../src/engine/types';
import { lifeWord } from '../src/ui/map';
import type { Life } from '../src/engine/iterVitae';

type Ctx = Record<string, string | number>;

function life(year: number, o: { christian?: boolean; status?: 0 | 1 | 2 | 3 | 4; newRome?: boolean } = {}): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 5, scenario: 'social' });
  s.year = year;
  s.pending = [];
  s.player.inRome = true;
  s.people[s.playerId].senator = true; // a public rite is a senator's to move
  if (o.christian && !rel(s).cults.includes('christ')) rel(s).cults.push('christ');
  if (o.status !== undefined) setStatus(s, o.status);
  if (o.newRome) s.sflags.novaRoma = 'went';
  return s;
}
const PEST = EVENTS.pestilence;
const rite = PEST.options[2];

describe('R506: the pestilence names its own age', () => {
  it('the Esquiline burns only before Maecenas\' gardens; pyres to AD 150, then the tombs; the New Rome has its own wall', () => {
    expect(pestDead(life(-100))).toMatch(/Esquiline/);
    expect(pestDead(life(-20))).not.toMatch(/Esquiline/);
    expect(pestDead(life(-20))).toMatch(/pyres/);
    expect(pestDead(life(200))).not.toMatch(/pyre/);
    expect(pestDead(life(200))).toMatch(/tombs/);
    expect(pestDead(life(340, { newRome: true }))).toMatch(/Constantine/);
    expect(PEST.text(life(-100), {})).toMatch(/^A sickness is in the city\. The pyres burn day and night on the Esquiline; the courts are closed; men say the gods/);
  });
  it('the old priests blame the Christians from Decius to the Great Persecution; once the Church is the Empire\'s, both sides blame the other\'s sins', () => {
    expect(pestBlame(life(-100))).not.toMatch(/Christian/);
    expect(pestBlame(life(252, { status: 1 }))).toMatch(/Christians' fault/);
    expect(pestBlame(life(320, { status: 3 }))).not.toMatch(/Christians' fault/);
    expect(pestBlame(life(390, { status: 4 }))).toMatch(/bishops say God is punishing the city/);
    expect(pestBlame(life(390, { status: 4 }))).toMatch(/gods are punishing Rome for deserting them/);
  });
});

describe('R506: what Rome may do against it', () => {
  it('a dictator drives the nail only in the Republic; under the emperors the Senate decrees a supplication', () => {
    expect(pestRite(life(-100))).toBe('supplication'); // no dictator was named from 202 to 82 BC
    const rep = life(-60);
    expect(pestRite(rep)).toBe('nail');
    expect(optionLabel(rep, rite, {})).toMatch(/dictator/);
    const emp = life(120, { status: 1 });
    expect(pestRite(emp)).toBe('supplication');
    expect(optionLabel(emp, rite, {})).not.toMatch(/dictator/);
    expect(optionLabel(emp, rite, {})).toMatch(/supplication/);
    expect(rite.hidden!(emp, {})).toBe(false);
    expect(rite.blocked!(emp, {})).toBeNull();
  });
  it('a Christian asks the bishop to pray, but only when the Church may worship openly', () => {
    const tol = life(330, { christian: true, status: 3 });
    expect(pestRite(tol)).toBe('bishop');
    expect(optionLabel(tol, rite, {})).toMatch(/bishop/);
    const hunted = life(303, { christian: true, status: 0 });
    expect(pestRite(hunted)).toBeUndefined();
    expect(rite.hidden!(hunted, {})).toBe(true);
    expect(rite.blocked!(hunted, {})).toMatch(/Church/);
  });
  it('once sacrifice is forbidden, no public rite of the old gods is offered', () => {
    const pagan = life(395, { status: 4 });
    expect(pestRite(pagan)).toBeUndefined();
    expect(rite.hidden!(pagan, {})).toBe(true);
    expect(rite.blocked!(pagan, {})).toMatch(/forbids the old sacrifices/);
  });
  it('the rite chosen is told, with its numbers', () => {
    const s = life(120, { status: 1 });
    s.pending = [{ eventId: 'pestilence', ctx: {} }];
    const out = resolveEvent(s, 2);
    expect(out).toMatch(/every temple stands open/);
    expect(out).toMatch(/Stability \+2/);
  });
  it('a Christian who stays nurses the sick with the brethren; a pagan pays for sacrifices', () => {
    expect(optionLabel(life(330, { christian: true, status: 3 }), PEST.options[1], {})).toMatch(/brethren/);
    expect(optionLabel(life(-100), PEST.options[1], {})).toMatch(/sacrifices/);
  });
});

describe('R506: a funeral and a wedding of their age', () => {
  const quiet = (s: GameState) => {
    s.pending = [{ eventId: 'death_in_family', ctx: { rel: 'uncle', name: 'Gnaeus' } }];
    return resolveEvent(s, 0);
  };
  it('the family burns its dead before AD 150, lays them in stone after it, and a Christian house buries with the priest\'s prayers', () => {
    expect(quiet(life(-100))).toMatch(/pyre/);
    expect(quiet(life(200))).toMatch(/coffin of carved stone/);
    expect(quiet(life(200))).not.toMatch(/pyre/);
    expect(quiet(life(330, { christian: true, status: 3 }))).toMatch(/priest says the prayers/);
  });
  it('a Christian house\'s plain wedding has a blessing, not a pig for Tellus', () => {
    const s = createNewGame({ praenomen: 'Appius', nomen: 'Claudius', background: 'nobilis', seed: 61, scenario: 'constantine' });
    const pc = s.people[s.playerId];
    pc.birthYear = s.year - 48;
    s.pending = []; s.player.money = 200_000; s.player.inRome = true;
    for (const p of Object.values(s.people)) if (p.familyId === s.playerFamilyId && p.gender === 'f' && p.id !== pc.spouseId) p.alive = false;
    const d = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 20, birthMonth: 0, nomen: 'Claudia', fatherId: pc.id, motherId: pc.spouseId });
    pc.childrenIds.push(d.id);
    if (!rel(s).cults.includes('christ')) rel(s).cults.push('christ');
    for (let i = 0; i < 3000 && !s.pending.length; i++) { delete s.flags.nuptAt; nuptiaeMonthly(s); }
    expect(s.pending[0]?.eventId).toBe('nuptiae_petitio');
    resolveEvent(s, 0);
    s.stats.monthsPlayed = s.flags.nuptDay!;
    if (NO_WEDDING_MONTHS.includes(s.month)) s.month = 5;
    nuptiaeMonthly(s);
    expect(s.pending[0]?.eventId).toBe('nuptiae_dies');
    const ctx = s.pending[0].ctx as Ctx;
    const plain = EVENTS.nuptiae_dies.options.findIndex((o) => /dinner for the two houses/.test(o.label));
    expect(optionLabel(s, EVENTS.nuptiae_dies.options[plain], ctx)).toMatch(/^A blessing/);
    const out = resolveEvent(s, plain);
    expect(out).toMatch(/priest's blessing/);
    expect(out).not.toMatch(/Tellus/);
  });
});

describe('R506: the map says whose company a journey was in', () => {
  const life = (...from: number[]): Life => ({ who: '', from: -120, to: 0, friends: [],
    places: [{ key: 'x', name: 'Amisus', lon: 36, lat: 41, first: from[0], spans: from.map((f) => ({ kind: 'comes' as const, from: f, text: '' })) }] as Life['places'] });
  it('a companion under the Republic rode with a general; from 49 BC with Caesar', () => {
    expect(lifeWord('comes', life(-66))).toBe('rode with a general');
    expect(lifeWord('comes', life(-47))).toBe('rode with Caesar');
    expect(lifeWord('comes', life(-66, -47))).toBe('rode with a general, then with Caesar');
    expect(lifeWord('studied', life(-66))).toBe('studied');
  });
});

describe('R506: the eagles of 20 BC come back from the defeats this game had', () => {
  it('from Carrhae as history has it; from Saxa\'s Syria and Antony\'s Media where Rome won Carrhae', () => {
    const s = life(-20);
    const ev = EVENTS.comes_signa;
    expect(ev.text(s, {})).toMatch(/Crassus lost at Carrhae thirty-three years ago/);
    expect(optionLabel(s, ev.options[0], {})).toMatch(/thirty years/);
    s.sflags.hwc_carrhae_carrhae = 'won';
    const t = ev.text(s, {});
    expect(t).toMatch(/Decidius Saxa lost in Syria twenty years ago/);
    expect(t).toMatch(/marched with Antony/);
    expect(t).not.toMatch(/Carrhae|Crassus/);
    expect(optionLabel(s, ev.options[0], {})).toMatch(/sixteen years/);
  });
});
