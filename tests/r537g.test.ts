// Round 537g: the reader's review. The man of the street under the emperors, the month's work with a face to it, the end
// of the Dacian war, and the smaller faults the review found.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { ACTIONS, courtsCost, performAction } from '../src/engine/actions';
import { CAUSA, CLIENS, CONTIO, OPUS, caseOf } from '../src/engine/casus';
import { CASUS_GAP, owedScene } from '../src/engine/casusState';
import { daciaRomaeMonthly } from '../src/engine/daciaRomae';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { marriageCandidates, proposeMarriage } from '../src/engine/family';
import { HUM, householdName, humbleRung, humilesMonthly } from '../src/engine/humiles';
import { LAST_AGE, POST_BY_ID, POSTS, SITUATIONS, careerTrack, eligiblePosts, takePost } from '../src/engine/imperial';
import { createNewGame } from '../src/engine/newgame';
import { ownClassMatches, streetMan } from '../src/engine/ownClass';
import { noEnlisting } from '../src/engine/soldierState';
import { reigningPrinceps } from '../src/engine/court';
import type { Background, GameState } from '../src/engine/types';
import { addYears, age, nextOrdinal } from '../src/engine/util';
import { joinStaff } from '../src/engine/provinces';
import { pastVoice } from '../src/engine/annalVoice';
import { byDate, firstSentence } from '../src/ui/logFold';
import { nextGoals } from '../src/ui/panels';

function game(scenario: string, background: Background, years = 20, seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background, seed, scenario });
  s.pending = [];
  s.people[s.playerId].birthYear = addYears(s.year, -years);
  s.stats.monthsPlayed = 40;
  s.player.actionsLeft = 9;
  return s;
}
/** Trajan in Rome, in a year the itineraries keep him there. */
const inRome = (s: GameState): GameState => { s.year = 104; s.month = 5; return s; };
/** Every option that is open: hints with numbers, and an effect that says something. */
function sweep(make: () => GameState): void {
  const n = EVENTS[make().pending[0].eventId].options.length;
  for (let i = 0; i < n; i++) {
    const s = make(), { eventId, ctx } = s.pending[0], o = EVENTS[eventId].options[i];
    const title = EVENTS[eventId].title(s, ctx), text = EVENTS[eventId].text(s, ctx);
    expect(`${title} ${text}`).not.toMatch(/undefined|NaN|\[object/);
    if (o.hidden?.(s, ctx)) { expect(o.blocked?.(s, ctx) ?? null, `${eventId} ${i}`).not.toBeNull(); continue; }
    const hint = o.hint?.(s, ctx) ?? '';
    expect(hint, `${eventId} ${i}`).not.toBe('');
    expect(hint).not.toMatch(/undefined|NaN/);
    if (o.blocked?.(s, ctx)) continue;
    expect(resolveEvent(s, i)).not.toMatch(/undefined|NaN/);
  }
}

describe('a man of the street under the emperors', () => {
  const STARTS: [string, Background][] = [['nero', 'plebs'], ['trajan', 'plebs'], ['decius', 'plebs']];
  it('has brides of his own station, and they are likely', () => {
    for (const [sc, bg] of STARTS) {
      const s = game(sc, bg);
      const own = ownClassMatches(s, s.playerId);
      expect(own.length).toBeGreaterThanOrEqual(3);
      expect(new Set(own.map((m) => m.person.nomen)).size).toBe(own.length);
      for (const m of own) { expect(m.acceptChance).toBeGreaterThanOrEqual(0.65); expect(m.station).toBeTruthy(); expect(s.people[m.person.id]).toBeUndefined(); }
      expect(ownClassMatches(s, s.playerId)).toEqual(own); // a list rolls no dice and writes nothing
      expect(marriageCandidates(s, s.playerId).some((m) => m.station)).toBe(false);
    }
  });
  it('marries one of them, and no great house is allied by it', () => {
    const s = game('trajan', 'plebs');
    const before = Object.values(s.families).map((f) => [f.id, f.relation, f.alliance]);
    let r = { ok: false, text: '' };
    for (let k = 0; k < 20 && !r.ok; k++) r = proposeMarriage(s, s.playerId, ownClassMatches(s, s.playerId)[0].person.id), delete s.sflags.matchNo; // half a year goes by between two askings (R542)
    expect(r.ok).toBe(true);
    const wife = s.people[s.people[s.playerId].spouseId!];
    expect(wife.spouseId).toBe(s.playerId);
    expect(wife.familyId).toBe(s.playerFamilyId);
    expect(Object.values(s.families).map((f) => [f.id, f.relation, f.alliance])).toEqual(before);
  });
  it('offers none of them to a noble, a knight or a man of the Republic', () => {
    expect(ownClassMatches(game('trajan', 'nobilis'), 'x')).toEqual([]);
    const n = game('trajan', 'nobilis'); expect(ownClassMatches(n, n.playerId)).toEqual([]);
    const k = game('trajan', 'plebs'); k.flags.equestrian = 1; expect(ownClassMatches(k, k.playerId)).toEqual([]);
    const g = game('gracchi', 'plebs'); expect(ownClassMatches(g, g.playerId)).toEqual([]);
  });
  it('has a ladder of small places he can climb from the bottom', () => {
    const s = game('trajan', 'plebs');
    expect(careerTrack(s)).toBe('humble');
    expect(eligiblePosts(s).map((p) => p.id).sort()).toEqual(['viator', 'vigil']);
    takePost(s, 'viator');
    expect(s.player.inRome).toBe(true);
    delete s.player.post; s.player.postsHeld = ['viator'];
    expect(eligiblePosts(s).map((p) => p.id)).toContain('lictor');
    s.player.postsHeld.push('lictor'); s.people[s.playerId].stats.learning = 9;
    expect(eligiblePosts(s).map((p) => p.id)).toContain('scriba_q');
    for (const p of POSTS.filter((x) => x.track === 'humble')) expect(SITUATIONS.service.filter((x) => !x.posts || x.posts.includes(p.id)).length).toBeGreaterThanOrEqual(4);
    s.flags.equestrian = 1;
    expect(careerTrack(s)).toBe('equestrian');
  });
  it('is told a next rung that he can take', () => {
    const s = game('trajan', 'plebs');
    expect(humbleRung(s)).toContain(POST_BY_ID.viator.name);
    const line = nextGoals(s).find((x) => /next rung/.test(x))!;
    expect(line).not.toMatch(/Quaestor:|Military Tribune/);
    expect(nextGoals(s).join(' ')).not.toMatch(/quaestorship at 30/);
    s.era = 'republic';
    expect(humbleRung(s)).toBeUndefined();
  });
  it('may give his name to the legions, until he is too old', () => {
    const s = game('trajan', 'plebs');
    const a = ACTIONS.find((x) => x.id === 'enlist_ranks')!;
    expect(a.visible!(s)).toBe(true);
    performAction(s, 'enlist_ranks');
    expect(s.player.soldier).toBeTruthy();
    expect(noEnlisting(game('trajan', 'plebs', 36))).toMatch(/35/);
  });
  it('meets the people of his own story in turn, never over another scene', () => {
    const s = inRome(game('trajan', 'plebs'));
    reigningPrinceps(s)!.opinion = 0;
    s.pending = [{ eventId: 'birth', ctx: {} } as never];
    humilesMonthly(s); expect(s.pending).toHaveLength(1);
    s.pending = [];
    const seen: string[] = [];
    for (let k = 0; k < 48; k++) {
      s.month++; if (s.month > 11) { s.month = 0; s.year = addYears(s.year, 1); }
      humilesMonthly(s);
      for (const e of s.pending) { seen.push(e.eventId); if (e.eventId === 'hum_patronus') s.flags.humMan = 1; if (e.eventId === 'hum_libertus') s.flags.humDebt = 1; }
      s.pending = [];
    }
    expect(seen.sort()).toEqual(['hum_debitum', 'hum_incendium', 'hum_libertus', 'hum_patronus', 'hum_sponsa']);
  });
  it('is asked his name by Caesar, and later what he wants', () => {
    const s = inRome(game('trajan', 'plebs'));
    const pr = reigningPrinceps(s)!;
    pr.opinion = HUM.nameAt; humilesMonthly(s);
    expect(s.pending.map((e) => e.eventId)).toEqual(['hum_nomen']);
    s.pending = []; pr.opinion = HUM.favourAt; s.month += HUM.caesarGap; humilesMonthly(s);
    expect(s.pending.map((e) => e.eventId)).toEqual(['hum_gratia']);
    resolveEvent(s, 0);
    expect(s.flags.equestrian).toBe(1);
    expect(streetMan(s)).toBe(false);
  });
  it('every answer in his scenes says what it costs, and works', () => {
    for (const [id, ctx] of [['hum_patronus', {}], ['hum_libertus', {}], ['hum_incendium', {}], ['hum_debitum', {}], ['hum_nomen', {}], ['hum_gratia', {}], ['hum_sponsa', { bride: 1 }]] as const) {
      sweep(() => {
        const s = inRome(game('trajan', 'plebs'));
        s.flags.humMan = 1; s.flags.humDebt = 1; s.player.money = 5_000; s.player.influence = 20;
        s.sflags.humPatronus = 'Lucius Aufidius Threptus'; s.sflags.humLibertus = householdName(s);
        s.pending = [{ eventId: id, ctx: 'bride' in ctx ? { bride: ownClassMatches(s, s.playerId)[0].person.id } : {} }];
        return s;
      });
    }
  });
  it('names the freedman after the emperor who could have freed him', () => {
    const s = game('nero', 'plebs');
    expect(householdName(s)).toMatch(/^Tiberius Claudius/);
    s.year = 98; expect(householdName(s)).toMatch(/^Titus Flavius/);
    s.year = 250; expect(householdName(s)).toMatch(/^Marcus Aurelius/);
  });
});

describe('the month\'s work', () => {
  const pleader = () => { const s = inRome(game('trajan', 'plebs')); s.people[s.playerId].stats.oratory = 12; return s; };
  it('names a new client each time, and never the same line twice in a month', () => {
    const s = pleader();
    const lines = [0, 1, 2].map(() => { s.pending = []; return performAction(s, 'plead_case').split('.')[0]; });
    expect(new Set(lines).size).toBe(3);
    const c = [0, 1, 2].map(() => { s.player.money = 9_000; s.pending = []; return performAction(s, 'patronage').split('.')[0]; });
    expect(new Set(c).size).toBe(3);
  });
  it('stops at one man the second time in a month, not the first, and not again for some months', () => {
    const s = pleader();
    performAction(s, 'plead_case'); expect(s.pending).toHaveLength(0);
    performAction(s, 'plead_case'); expect(s.pending.map((e) => e.eventId)).toEqual(['casus_causa']);
    s.pending = [];
    s.stats.monthsPlayed += CASUS_GAP - 1;
    performAction(s, 'plead_case'); performAction(s, 'plead_case'); expect(s.pending).toHaveLength(0);
  });
  it('takes the place of the next chance event, once', () => {
    const s = pleader();
    performAction(s, 'plead_case'); performAction(s, 'plead_case');
    expect(owedScene(s)).toBe(true);
    expect(owedScene(s)).toBe(false);
  });
  it('every case can be answered three ways, in every age of the game', () => {
    for (const [id, list] of [['casus_causa', CAUSA], ['casus_cliens', CLIENS], ['casus_contio', CONTIO], ['casus_opus', OPUS]] as const) {
      for (const x of list) { expect(x.replies).toHaveLength(3); expect(new Set(x.replies.map((r) => r.label)).size).toBe(3); for (const r of x.replies) expect(!!r.k).toBe(!!r.sad); }
      for (let v = 0; v < list.length; v++) sweep(() => { const s = pleader(); s.player.money = 5_000; s.pending = [{ eventId: id, ctx: { v } }]; return s; });
    }
    const old = game('gracchi', 'plebs');
    for (let v = 0; v < 9; v++) expect(caseOf(old, CLIENS, v).id).not.toBe('letter');
  });
  it('warns when the courts cost more than they give', () => {
    const s = pleader(); s.people[s.playerId].stats.oratory = 0;
    expect(courtsCost(s)).toBe(true);
    expect(ACTIONS.find((a) => a.id === 'plead_case')!.gain!(s)).toMatch(/more dignitas than they give/);
  });
});

describe('the end of the Dacian war', () => {
  it('reaches a man in Rome as a scene, and the games follow it', () => {
    const s = game('trajan', 'plebs');
    s.year = 106; s.month = 8;
    daciaRomaeMonthly(s); expect(s.pending).toHaveLength(0); // not before the city has fallen
    s.sflags.hwc_dacia_sarmizegetusa = 'won';
    daciaRomaeMonthly(s); expect(s.pending.map((e) => e.eventId)).toEqual(['dac_caput']);
    s.pending = []; daciaRomaeMonthly(s); expect(s.pending).toHaveLength(0);
    s.year = 107; daciaRomaeMonthly(s); expect(s.pending.map((e) => e.eventId)).toEqual(['dac_ludi']);
    for (const id of ['dac_caput', 'dac_ludi']) for (const at of ['house', 'street', 'away']) {
      sweep(() => { const t = game('trajan', 'plebs'); t.year = 106; t.sflags.hwc_dacia_sarmizegetusa = 'won'; t.player.money = 5_000; t.pending = [{ eventId: id, ctx: { at, served: 0 } }]; return t; });
    }
  });
  it('and a war does not begin with one button', () => {
    const s = game('trajan', 'plebs');
    expect(EVENTS.hw_begins.options.length).toBeGreaterThan(2);
    void s;
  });
});

describe('smaller faults', () => {
  it('writes a man\'s going out on a staff into the year (defect 24)', () => {
    const s = game('gracchi', 'nobilis');
    const gov = Object.values(s.people).find((p) => p.alive && p.senator && !s.families[p.familyId].isPlayer)!;
    joinStaff(s, gov, 'hispania_citerior', 'legate');
    const l = s.log[s.log.length - 1];
    expect(l.kind).toBe('war');
    expect(pastVoice(l.text, 'Gaius')).toMatch(/joined the staff of/);
  });
  it('gives no road or legion to a man past the age', () => {
    const s = game('trajan', 'nobilis', LAST_AGE + 27);
    s.people[s.playerId].offices.push({ office: 'quaestor', year: 60 } as never, { office: 'praetor', year: 70 } as never);
    expect(POST_BY_ID.curator_viarum.needs(s)).toMatch(/60/);
    expect(POST_BY_ID.leg_legionis.needs(s)).toMatch(/60/);
    s.people[s.playerId].birthYear = s.year - 40;
    expect(POST_BY_ID.curator_viarum.needs(s)).toBeNull();
  });
  it('does not end a sentence at a first name', () => {
    expect(firstSentence('You spend an afternoon with Ti. Claudius Nero. He is well.')).toBe('You spend an afternoon with Ti. Claudius Nero.');
  });
  it('keeps the log in the order of its dates', () => {
    const l = (year: number, month: number, text: string) => ({ year, month, text, kind: 'info' as const });
    expect(byDate([l(1, 1, 'a'), l(1, 3, 'c'), l(1, 2, 'b')]).map((x) => x.text)).toEqual(['a', 'b', 'c']);
  });
  it('names the daughters of a house in their order', () => {
    const s = game('gracchi', 'nobilis');
    const names = new Set<string>();
    for (const f of Object.values(s.families)) {
      const girls = Object.values(s.people).filter((p) => p.familyId === f.id && p.gender === 'f' && p.alive && p.fatherId && /^(Prima|Secunda|Tertia|Quarta|Quinta|Sexta|Septima)$/.test(p.cognomen ?? ''));
      const rank = ['Prima', 'Secunda', 'Tertia', 'Quarta', 'Quinta', 'Sexta', 'Septima'];
      for (const a of girls) for (const b of girls) if (a.nomen === b.nomen && a.fatherId === b.fatherId && rank.indexOf(a.cognomen!) < rank.indexOf(b.cognomen!)) expect(age(s, a)).toBeGreaterThanOrEqual(age(s, b));
      for (const g of girls) names.add(g.cognomen!);
    }
    expect(typeof nextOrdinal(s, s.playerFamilyId, 'Rufia')).toBe('string');
  });
});
