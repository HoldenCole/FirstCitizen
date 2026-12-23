// Round 715c: a face stays a man's own, a picture is of the place that is told, and the words of a page fit the man who reads it.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { firstKey } from '../src/data/contemporaries';
import { CANITIES, type Old } from '../src/data/canities';
import { SCENARIOS } from '../src/data/scenarios';
import { ACTIONS } from '../src/engine/actions';
import { EVENTS } from '../src/engine/events';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { placeOf } from '../src/engine/place';
import { presentIn } from '../src/engine/present';
import type { GameState, Person } from '../src/engine/types';
import { inRomeWords } from '../src/engine/util';
import { castWords } from '../src/ui/castWords';
import { readChoice } from '../src/ui/facts';
import { bloodOf, faceIndex, keepBlood, portray } from '../src/ui/looks';
import { canStand, placeFor, sceneOf } from '../src/ui/places';
import { subjectOf } from '../src/ui/subjects';

const game = (o = {}): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 715, ...o });
const told = (s: GameState, id: string, ctx = {}) => ({ id, image: EVENTS[id].image, title: EVENTS[id].title(s, ctx), text: EVENTS[id].text(s, ctx) });
const face = (s: GameState, p: Person) => [faceIndex(s, p), bloodOf(s, p)];
/** he has left Rome and lives in some town: so a man with Pompey or with Brutus is counted */
const away = (s: GameState) => { s.people[s.playerId].exiled = true; s.player.inRome = false; s.flags.withdrawn = 1; return s; };

describe('a face', () => {
  const family = () => {
    const s = game(), pc = s.people[s.playerId], base = { ...pc, look: undefined, childrenIds: [], blood: undefined, hist: undefined };
    const put = (id: string, o: Partial<Person>) => (s.people[id] = { ...base, id, fatherId: undefined, motherId: undefined, ...o } as Person);
    put('grand', { familyId: 'gone' }); put('mum', { gender: 'f', familyId: s.playerFamilyId, fatherId: 'grand' });
    const kids = Array.from({ length: 30 }, (_, i) => put(`kid${i}`, { fatherId: pc.id, motherId: 'mum' }));
    return { s, kids, mum: s.people.mum, put };
  };
  it('does not change when a mother is found, a wife goes home or a grandfather is forgotten', () => {
    const { s, kids, mum, put } = family();
    keepBlood(s);
    const was = [mum, ...kids].map((p) => face(s, p));
    mum.familyId = 'another'; delete mum.fatherId; delete s.people.grand;
    put('freed', { gender: 'f' }); keepBlood(s);
    for (const k of kids) k.motherId = 'freed';
    delete kids[0].fatherId; delete kids[1].motherId;
    expect([mum, ...kids].map((p) => face(s, p))).toEqual(was);
  });
  it('is kept in the save, and the looks the player chooses still come first', () => {
    const { s, kids } = family(); keepBlood(s);
    const t = JSON.parse(JSON.stringify(s)) as GameState, k = t.people[kids[2].id];
    expect(face(t, k)).toEqual(face(s, kids[2]));
    k.look = { eyes: 'grey', skin: 1 };
    expect(bloodOf(t, k)).toMatchObject({ eyes: 'grey', skin: 1, line: bloodOf(s, kids[2]).line });
    // a second keeping writes nothing over the first
    const b = k.blood; keepBlood(t); expect(k.blood).toBe(b);
  });
  it('of a man of history is one under every key the lists give him', () => {
    const s = game(), pc = s.people[s.playerId];
    for (const [a, b] of [['pompey', 'pompey_m'], ['cicero_y', 'cicero']]) {
      expect(firstKey(a)).toBe(firstKey(b));
      expect(face(s, { ...pc, look: undefined, hist: a, id: 'x' })).toEqual(face(s, { ...pc, look: undefined, hist: b, id: 'y' }));
    }
  });
  it('is dark in no patrician and no man of history, whoever the mother was, and seldom in anybody else', () => {
    const { s, put } = family(), dark = (p: Person) => bloodOf(s, p).skin >= 4;
    put('south', { gender: 'f', familyId: 'plebs' }); let n = 0;
    while (!dark(s.people.south)) { delete s.people.south; put(`south`, { gender: 'f', familyId: 'plebs' }); s.people.south.id = `south${n++}`; }
    s.people.south.id = `south${n - 1}`; s.people[s.people.south.id] = s.people.south;
    s.families[s.playerFamilyId].patrician = true;
    for (let i = 0; i < 200; i++) expect(dark(put(`pat${i}`, { fatherId: s.playerId, motherId: s.people.south.id }))).toBe(false);
    let of = 0, black = 0;
    for (const { id: scenario } of SCENARIOS) { const g = game({ scenario }); for (const p of Object.values(g.people)) { const d = bloodOf(g, p).skin >= 4; of++; if (d) { black++; expect(p.hist).toBeUndefined(); expect(g.families[p.familyId]?.patrician).not.toBe(true); } } }
    expect(black / of).toBeLessThan(0.03);
  });
  it('is written down before it is first drawn', () => {
    expect(readFileSync('src/ui/store.ts', 'utf8')).toMatch(/commit\(\) \{\s*forget\(\);\s*if \(this\.game\) keepBlood\(this\.game\)/);
  });
  it('a Thracian of the cohorts wears no toga until he is a citizen', () => {
    const s = game({ background: 'provincial', scenario: 'trajan' }), pc = { ...s.people[s.playerId], look: undefined };
    expect(s.flags.peregrinus).toBe(1);
    expect(portray(s, pc).dress.some((d) => /toga|praetexta/.test(d.part))).toBe(false);
  });
});

describe('the ground of a scene', () => {
  it('is the camp of the histories, though the man in it counts as an exile', () => {
    const s = away(game({ scenario: 'catiline' }));
    s.year = -48;
    expect(placeFor(s, told(s, 'hg_fin_oath'))).toBe('tent'); expect(placeFor(s, told(s, 'hg_sal_dinner'))).toBe('tent');
    expect(placeFor(s, told(s, 'hg_fin_roots'))).toBe('camp'); expect(placeFor(s, told(s, 'hg_fin_phil1'))).toMatch(/^(tent|camp|field)$/);
  });
  it('is the hall of his house when somebody of his has died there, with nobody at the loom', () => {
    const s = game(), t = { id: 'contub_kin', image: '⚱', title: 'Your Wife', text: 'Marcia, your wife, is dead. The body lies seven days in the atrium.' };
    expect(placeFor(s, t)).toBe('atrium'); expect(canStand(s, t, 'loom', sceneOf(s, t))).toBe(false);
  });
  it('is no church where the gods\' own house is told of, nor where an old Vestal comes to him', () => {
    const s = game({ scenario: 'constantine' }); s.year = 394; s.month = 10;
    expect(placeFor(s, told(s, 'finis_collegii', { k: 'pontifex' }))).toBe('atrium');
    expect(placeFor(s, told(s, 'hg_frig_vesta'))).toBe('steps'); expect(placeFor(s, told(s, 'hg_ala_pepper'))).toBe('steps');
    expect(castWords('She Cannot Sleep', told(s, 'finis_collegii', { k: 'pontifex' }).text).who).toContain('vestal');
    expect(castWords('The Fire', told(s, 'hg_frig_vesta').text).thing).not.toBe('fire');
  });
  it('is an empty hall when everybody has run out of it', () => {
    expect(subjectOf({ id: 'hg_fin_hall', title: 'Nobody Left in the Hall' }, 'curia')).toEqual({ piece: 'emptyHall' });
  });
  it('is the farm when he has ridden out to it, and a house door in a country town', () => {
    const s = game(), road = { ...placeOf(s), kind: 'road' as const, home: false, at: 'Nomentum' }, home = { ...road, kind: 'home' as const };
    expect(placeFor(s, { id: 'lis_limes_2', image: '🌾', title: 'You Could Read by It', text: 'The barn burned.' }, road)).toBe('farm');
    expect(placeFor(s, { id: 'egen_porter', image: '🚪', title: 'The Porter Has Been Told', text: 'You have dined in this house.' }, home)).toBe('doorstep');
  });
  it('is not dark for a leave "until the lamps are lit", and a vote is no sack of corn', () => {
    const s = game(), t = { id: 'x_test', image: '🚪', title: 'A Door', text: 'She has leave until the lamps are lit. She stands at your door.' };
    expect(sceneOf(s, t).night).toBe(false);
    expect(subjectOf({ id: 'lib_tessera', title: 'Your First Vote' }, 'campus')).toBeUndefined(); expect(subjectOf({ id: 'lib_tessera', title: 'A Ticket for the Corn' }, 'street')).toBeTruthy();
  });
  it('holds the people who are there, not those who are talked of', () => {
    expect(castWords('The Porter', 'The porter has come out. Over the wall the master is telling the story about the mule.').thing).toBeUndefined();
    expect(castWords('Under the Bridge', 'You keep things in it: a lead soldier, a coin.').who).not.toContain('soldier');
    expect(castWords('What Did He Say?', 'He said that you were goat thieves, and the sons of goat thieves.').thing).not.toBe('goat');
    expect(castWords('She Asks', 'Thallusa has not been to you for months; she will not sit. There is a man in that house.').who[0]).toBe('woman');
  });
  it('is dark when the words say that it is', () => {
    const s = game(), at = (text: string) => sceneOf(s, { id: 'x_test', image: '🚪', title: 'A Door', text }).night;
    for (const w of ['It is the seventh, before light. You are at the door.', 'It is getting dark at the door.', 'They come to the door after supper.']) expect(at(w), w).toBe(true);
    expect(at('They come to the door in the morning.')).toBe(false);
  });
});

describe('the words', () => {
  it('"away from Rome" is not in Rome', () => {
    expect(inRomeWords('in Rome')).toBe(true); expect(inRomeWords('in his house in Rome')).toBe(true);
    for (const w of ['away from Rome', 'Away from Rome', 'at Massilia', undefined]) expect(inRomeWords(w), String(w)).toBe(false);
  });
  it('the last Vestal is one woman, and he has met her', () => {
    const s = game({ scenario: 'constantine' }); s.year = 394; s.month = 11;
    expect(EVENTS.hg_frig_vesta.text(s, {})).toMatch(/She was a Vestal/);
    EVENTS.finis_collegii.options[1].effect(s, { k: 'pontifex' });
    expect(EVENTS.hg_frig_vesta.text(s, {})).toMatch(/It is Primigenia, who came to you.*Porta Capena/s);
  });
  it('a wife who came late did not hear him at thirty', () => {
    const bed = CANITIES.find((x) => x.id === 'bed')!, o = (me: number, years: number) => bed.beat({ me, years, p: { n: 'Quarta', a: 40, f: true } } as Old).text;
    expect(o(55, 30)).toMatch(/When you were thirty/); expect(o(62, 22)).not.toMatch(/thirty/);
  });
  it('the large face is hers who stands in the door, and nobody\'s when he is not there', () => {
    const s = game(), [a, b] = Object.values(s.people);
    expect(presentIn('cani_chest', 'x', [a, b], () => true)).toEqual([a]); expect(presentIn('lis_servus_2', 'x', [a], () => true)).toEqual([]);
  });
  it('a sum that may be lost is told as money', () => {
    expect(readChoice('up to −600 denarii', 'words').flatMap((x) => ('facts' in x ? x.facts : [])).map((x) => `${x.label} ${x.value}`)).toEqual(['Money at most −600 denarii']);
  });
  it('no man asks for the Christians to be tolerated when theirs is the religion of the state', () => {
    const s = game({ scenario: 'constantine' }); s.people[s.playerId].senator = true;
    expect(ACTIONS.find((x) => x.id === 'petition_religion')!.visible!({ ...s, religion: { ...s.religion!, christians: 60, status: 4 } } as GameState)).toBe(false);
  });
});

describe('the pages', () => {
  it('know when the colleges have come to an end, and when Caesar reads them', () => {
    expect(readFileSync('src/ui/gods.tsx', 'utf8')).toMatch(/ritesBanned\(s\) \? 'none: the colleges are coming to an end/);
    expect(readFileSync('src/ui/counsel.ts', 'utf8')).toMatch(/caesar \? 'They like to be asked, even now'/);
  });
  it('the map opens whole, and nothing lies over Egypt', () => {
    expect(readFileSync('src/ui/map.tsx', 'utf8')).toMatch(/near \? 1\.8 : whole;/);
    const css = readFileSync('src/ui/places.css', 'utf8');
    expect(css).toMatch(/\.world-card\.low \{ position: static;/); expect(css).toMatch(/\.worldmap\.full \.world-drawer\.low \{ display: none; \}/);
  });
  it('the last line of a list of names is one line, across the whole list', () => {
    expect(readFileSync('src/ui/everyday.css', 'utf8')).toMatch(/\.picker-list\.cols \.btn\.picker-rest-of[^{]*\{ display: block;/);
  });
  it('large letters leave the names on a stage scene room', () => {
    expect(readFileSync('src/ui/moments.css', 'utf8')).toMatch(/html\[data-text="150"\] \.st \.st-art \{ min-height: 32vh; \}/);
  });
});
