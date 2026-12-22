// Round 540, the second reading of whole lives: what the emperors' age means while two men fight for the throne, a dead
// usurper's burial, whom the deathbed speaks to, and a run of words that did not fit the man, the place or the year.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS, type EventDef } from '../src/engine/events';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { birthTick, relationLabel, marry, playerDies } from '../src/engine/family';
import { beginCivilWar } from '../src/engine/era';
import { imperialMonthly, situationsFor, SITUATIONS } from '../src/engine/imperial';
import { imperialNames, taxFarmers } from '../src/engine/factionNames';
import { dayYear } from '../src/engine/cotidieState';
import { grievanceText, remember } from '../src/engine/rivalState';
import { grievance } from '../src/engine/rivalDeals';
import { INTERLUDE_FIGURES } from '../src/data/interludes';
import { exempt } from '../src/engine/munera';
import { oweVow } from '../src/engine/vows';
import { rel } from '../src/engine/religionState';
import { endMonth } from '../src/engine/turn';
import { player, shortName } from '../src/engine/util';
import type { GameState, Person } from '../src/engine/types';

function game(scenario = 'catiline', seed = 5): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario });
  player(s).birthYear = s.year - 40;
  s.pending = [];
  return s;
}
function withWife(s: GameState): Person {
  const w = makePerson(s, { familyId: Object.keys(s.families).find((f) => f !== s.playerFamilyId)!, gender: 'f', birthYear: s.year - 25, nomen: 'Cornelia' });
  s.people[w.id] = w;
  marry(s, player(s), w, 0);
  s.pending = [];
  return w;
}
function withSon(s: GameState, wife?: Person): Person {
  const pc = player(s);
  const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 18, nomen: pc.nomen, fatherId: pc.id, motherId: wife?.id });
  s.people[son.id] = son;
  pc.childrenIds.push(son.id);
  s.player.heirId = son.id;
  return son;
}
const christian = (s: GameState): void => { if (!rel(s).cults.includes('christ')) rel(s).cults.push('christ'); };
const text = (s: GameState, id: string, c: Record<string, string | number> = {}): string => (EVENTS[id] as EventDef).text(s, c);
const option = (s: GameState, id: string, i: number, c: Record<string, string | number> = {}): string => { const o = EVENTS[id].options[i]; return o.labelFn ? o.labelFn(s, c) : o.label; };

describe('R540b: the throne', () => {
  it('a start in AD 312 has one war of Constantine, and none of Constantine against himself', () => {
    for (const seed of [2, 7]) {
      const s = game('constantine', seed);
      for (let i = 0; i < 48 && !s.gameOver; i++) {
        s.pending = [];
        endMonth(s);
        expect(s.era === 'civil_war' && s.sflags.cwRebel === s.princepsId).toBe(false);
        if (s.sflags.pretender) expect(s.sflags.pretender).not.toBe(s.princepsId);
      }
      expect(s.log.filter((l) => /^CIVIL WAR: .*Constantin/.test(l.text)).length).toBeLessThanOrEqual(1);
    }
  });

  it('the man on the throne raises no war against himself', () => {
    const s = game('constantine');
    beginCivilWar(s, s.princepsId!, 'senate');
    expect(s.era).toBe('principate');
  });

  it('it is still the emperors\' age while the throne is fought for', () => {
    const s = game('trajan');
    const settled = dayYear(s);
    s.player.post = { id: 'praef_coh', since: s.year * 12 + s.month, until: s.year * 12 + s.month + 24, merit: 50, province: 'pannonia' };
    const rebel = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId && p.id !== s.princepsId && s.year - p.birthYear > 30)!;
    beginCivilWar(s, rebel.id, 'senate');
    expect(s.era).toBe('civil_war');
    expect(imperialNames(s)).toBe(true);
    expect(dayYear(s)).toBe(settled);
    imperialMonthly(s);
    expect(s.player.post?.id).toBe('praef_coh');
  });

  it('Jovian reigns between Julian and Valentinian', () => {
    const list = Object.values(INTERLUDE_FIGURES).flat() as unknown as { key: string; reign?: number; died?: number; dies?: number }[];
    const j = list.find((m) => m.key === 'jovian')!;
    expect([j.reign, j.dies]).toEqual([363, 364]);
  });
});

describe('R540b: the dead', () => {
  it('a beaten usurper has no public funeral, and the treasury takes its quarter', () => {
    const s = game('trajan');
    withSon(s);
    s.player.money = 100_000;
    playerDies(s, 'cut down while fleeing after his legions were beaten', true);
    const e = s.pending.find((p) => p.eventId === 'succession')!;
    expect(s.player.money).toBeLessThanOrEqual(75_000);
    const t = text(s, 'succession', e.ctx as never);
    expect(t).toMatch(/enemy of the state/);
    expect(t).not.toMatch(/carried to the Forum/);
    const open = EVENTS.succession.options.filter((o) => !o.hidden?.(s, e.ctx));
    expect(open.length).toBeGreaterThan(0);
    for (const o of EVENTS.succession.options) if (o.hidden?.(s, e.ctx)) expect(o.blocked!(s, e.ctx)).toBeTruthy();
    expect(open.some((o) => /games|great man|Rostra/i.test(o.label))).toBe(false);
  });

  it('the deathbed speaks to the dying man as "you", and of a kinsman as "he" or "she"', () => {
    const s = game();
    const wife = withWife(s); withSon(s, wife);
    playerDies(s, 'after a long illness, in his bed');
    const e = s.pending.find((p) => p.eventId === 'mors_lectus')!;
    for (let o = 0; o < 3; o++) {
      const t = text(s, 'mors_lectus', { ...(e.ctx as Record<string, string | number>), o, unsaid: '' });
      expect(t).toMatch(/\bYou\b|\byou\b/);
      expect(t).toMatch(/your wife/);
      expect(t).not.toMatch(/\bhis (house|bed|wife|son|daughter|friend|freedman)\b/);
    }
    // the short scene tells of him from outside
    expect(text(s, 'mors_subita', { deceased: 'Gaius Vibius', short: 'Vibius', where: 'in his house in Rome', cause: 'suddenly', age: 50, o: 0 })).toMatch(/in his house in Rome/);
    // a kinsman's death is told of him, not to him
    const s2 = game('catiline', 6);
    const kin = withSon(s2); kin.alive = false;
    const t = text(s2, 'contub_kin', { pid: kin.id, rel: 'son', age: 18 });
    expect(t).toMatch(/\b(he|him|his)\b/);
    const sis = makePerson(s2, { familyId: s2.playerFamilyId, gender: 'f', birthYear: s2.year - 30, nomen: 'Vibia', fatherId: player(s2).fatherId });
    s2.people[sis.id] = sis; sis.alive = false;
    expect(text(s2, 'contub_kin', { pid: sis.id, rel: 'sister', age: 30 })).toMatch(/\b(she|her)\b/);
  });

  it('a divorced wife is a former wife, not a kinswoman', () => {
    const s = game();
    const w = withWife(s), pc = player(s);
    s.flags[`divorced_${pc.id}_${w.id}`] = 1;
    delete pc.spouseId; delete w.spouseId;
    expect(relationLabel(s, w)).toBe('former wife');
  });
});

describe('R540b: what a rival remembers', () => {
  it('every note has its subject, old saves\' notes too', () => {
    const s = game();
    for (const [was, is] of [
      ['humiliated our head in the Senate', 'you humiliated the head of their house in the Senate'],
      ['paid a witch to curse him', 'you paid a witch to curse him'],
      ['was shown to have cursed you', 'you told the Forum that he had cursed you'],
      ['rejoiced at the death of our cousin', 'you rejoiced at the death of their cousin'],
    ]) expect(grievanceText(s, `63 BC: ${was}`)).toBe(is);
    expect(grievanceText(s, '63 BC: you defied Caesar\'s summons')).toBe('you defied Caesar\'s summons');
  });

  it('a feud of the fathers is not dated to the start of the life', () => {
    const s = game();
    const fam = Object.values(s.families).find((f) => !f.isPlayer)!;
    remember(s, fam.id, 'the two houses had already hated each other for twenty years', 'insult');
    const r = { famId: fam.id, memory: ['AD 312: the two houses had already hated each other for twenty years'] } as never;
    expect(grievance(s, r)).toMatch(/hated each other/);
    expect(grievance(s, r)).not.toMatch(/AD 312/);
  });
});

describe('R540b: the man, the place and the year', () => {
  it('no child is got while the husband is away', () => {
    const s = game();
    const w = withWife(s);
    s.flags[`wed_${w.id}`] = s.year * 12 - 60;
    s.player.inRome = false; // away for four years
    const before = w.childrenIds.length;
    const step = () => { s.month++; if (s.month > 11) { s.month = 0; s.year++; } };
    for (let i = 0; i < 9; i++) { birthTick(s); step(); }
    const early = w.childrenIds.length; // got before he left
    for (let i = 0; i < 40; i++) { birthTick(s); step(); }
    expect(w.childrenIds.length).toBe(early);
    expect(early).toBeGreaterThanOrEqual(before);
    s.player.inRome = true;
    for (let i = 0; i < 9; i++) { birthTick(s); step(); }
    expect(w.childrenIds.length).toBe(early);
    w.birthYear = s.year - 22; player(s).health = 100;
    for (let i = 0; i < 200; i++) { birthTick(s); step(); }
    expect(w.childrenIds.length).toBeGreaterThan(early);
  });

  it('a child\'s sickbed waits for a father at home', () => {
    const s = game();
    const k = withSon(s); k.birthYear = s.year - 5;
    s.player.inRome = true;
    expect(EVENTS.kin_fever.weight!(s)).toBeGreaterThan(0);
    s.player.inRome = false;
    expect(EVENTS.kin_fever.weight!(s)).toBe(0);
    expect(EVENTS.kin_fever.valid!(s, { cid: k.id })).toBe(false);
  });

  it('a Christian pays his vow to the church, and keeps a first beard without the Lares', () => {
    const s = game('constantine');
    christian(s);
    const k = withSon(s);
    oweVow(s, 10_000, 'the church', k.id);
    s.player.money = 50_000;
    expect(text(s, 'vow_falls_due')).not.toMatch(/priests|The god/);
    expect(EVENTS.vow_falls_due.options[0].effect(s, {})).not.toMatch(/temple/);
    expect([0, 2].map((i) => option(s, 'first_beard', i, { sonId: k.id })).join(' ')).not.toMatch(/Lares|Capitol/);
    expect(text(s, 'first_beard', { sonId: k.id })).toMatch(/prayer/);
  });

  it('the certificate of AD 250 is in the box only of a man who has one', () => {
    const s = game('decius');
    s.year = 251;
    expect(text(s, 'hg_dec_news')).not.toMatch(/You have yours at home/);
    EVENTS.decian_libellus.options[0].effect(s, {});
    expect(text(s, 'hg_dec_news')).toMatch(/You have yours at home/);
  });

  it('tax-farmers give way to customs-farmers, and those to Caesar\'s collectors', () => {
    const s = game();
    const at = (y: number) => { s.year = y; return taxFarmers(s); };
    expect([at(-70), at(155), at(340)]).toEqual(['tax-farmers', 'customs-farmers', 'tax-collectors']);
    s.year = 155;
    for (let v = 0; v < 3; v++) expect(text(s, 'case_publicani', { city: 'Londinium', v })).not.toMatch(/publicani|company|free city/);
    s.year = -70;
    expect(text(s, 'case_publicani', { city: 'Ephesus', v: 0 })).toMatch(/publicani/);
  });

  it('no jury sits at a criminal trial in the fourth century', () => {
    const s = game('constantine');
    s.year = 349;
    const foe = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId)!;
    s.player.trial = { id: 't', charge: 'repetundae', prosecutorId: s.playerId, defendantId: foe.id, playerRole: 'prosecutor', strength: 40, prep: 0, year: 349, month: 5 } as never;
    expect(text(s, 'trial_day')).not.toMatch(/\bjur(y|ors?)\b/);
    expect(text(s, 'trial_day')).toMatch(/prefect/);
    for (let o = 0; o < 14; o++) expect(text(s, 'trial_verdict', { o })).not.toMatch(/absolvo.*urn/);
    s.year = -63;
    (s.player.trial as unknown as { id: string }).id = 't2';
    expect(text(s, 'trial_day')).toMatch(/jur|provincials/);
  });

  it('nobody crosses a river in Spain, and no king comes to a post there', () => {
    const s = game('trajan');
    const raid = SITUATIONS.military.find((x) => x.id === 'raid')!;
    s.player.post = { id: 'praef_coh', since: 0, until: 1e6, merit: 50, province: 'hispania_citerior' };
    expect(raid.text(s, {})).not.toMatch(/river/);
    s.player.post.province = 'pannonia';
    expect(raid.text(s, {})).toMatch(/crossed the river/);
    const ids = (p: string) => situationsFor('praef_coh', p).map((i) => SITUATIONS.military[i].id);
    expect(ids('hispania_citerior')).not.toContain('king');
    expect(ids('pannonia')).toContain('king');
  });

  it('a senator\'s son, or a man at his post, is on no town\'s council', () => {
    const s = game('trajan');
    const pc = player(s); pc.senator = false;
    const f = pc.fatherId ? s.people[pc.fatherId] : undefined;
    if (f) { f.senator = false; f.offices = []; }
    delete s.player.post; delete s.player.staffPost; delete s.player.command; delete s.player.soldier;
    expect(exempt(s)).toBe(false);
    s.player.post = { id: 'praef_coh', since: 0, until: 1e6, merit: 50, province: 'pannonia' };
    expect(exempt(s)).toBe(true);
    delete s.player.post;
    const dad = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 70, nomen: pc.nomen });
    dad.offices = [{ office: 'consul', year: s.year - 20 }]; s.people[dad.id] = dad; pc.fatherId = dad.id;
    expect(exempt(s)).toBe(true);
  });

  it('votes are not bought by the tribe once the Senate chooses', () => {
    const s = game('constantine');
    const foe = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId)!;
    expect(text(s, 'rc_bribe', { rival: foe.id })).not.toMatch(/tribe|divisores/);
    s.year = -63; s.era = 'crisis';
    expect(text(s, 'rc_bribe', { rival: foe.id })).toMatch(/tribe by tribe/);
  });

  it('a rival abroad or out of the Senate is not asked to speak in it', () => {
    const s = game();
    const fam = Object.values(s.families).find((f) => !f.isPlayer && s.people[f.headId ?? '']?.alive)!;
    s.people[fam.headId!].traits = ['cruel'];
    s.rivals = [{ famId: fam.id, plan: 'consulship', progress: 50, since: 0, memory: [] } as never];
    player(s).senator = false; s.player.inRome = true;
    const seen = () => text(s, 'rival_terms', { fam: fam.id });
    expect(seen()).not.toMatch(/rise in the Senate/);
    s.player.inRome = false;
    expect(seen()).toMatch(/letter/i);
    expect(seen()).not.toMatch(/Forum|the baths/);
    expect(shortName(player(s))).toBeTruthy();
  });
});
