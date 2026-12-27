// R848: what the three testers of 27 December found: the money of a law, the men a court sends away, one head to a house,
// the purse that a hopeless accuser took, and pages which said two things at once.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { LAWS } from '../src/data/laws';
import { coinWords, treasuryShown } from '../src/data/coinage';
import { headOf } from '../src/engine/rivalState';
import { courtsEveMonthly } from '../src/engine/courtsEve';
import { newOpus, chooseSite, opusStrokes } from '../src/engine/opus';
import { yearTold, before } from '../src/engine/annus';
import { shortText } from '../src/engine/quies';
import { DIES } from '../src/engine/graecia';
import { about } from '../src/engine/forma';
import { noOther } from '../src/engine/conquest/rules';
import { opusPlate, type SiteView } from '../src/ui/opusArt';
import { ASK_WORDS } from '../src/data/toldTexts';
import { newConquest } from '../src/engine/conquest/rules';
import { trialChance } from '../src/engine/courts';
import { log } from '../src/engine/util';
import { consulsLine } from '../src/engine/annals';
import { yearConsuls } from '../src/engine/fasti';
import { awayFromRome } from '../src/engine/presence';
import { exilePlayer } from '../src/engine/courts';
import { championNames } from '../src/engine/provocatio';
import { bySea } from '../src/data/fortuna/types';
import { COMMON } from '../src/data/fortuna/common';
import type { GameState } from '../src/engine/types';

const game = (over: object = {}): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed: 9, scenario: 'gracchi', ...over } as never); s.pending = []; return s; };

describe('the money of a law', () => {
  it('is said in the coin in which the treasury is shown', () => {
    for (const l of Object.values(LAWS)) {
      const t = l.onEnact?.treasury, m = l.monthly?.treasury;
      expect(l.effectsText, l.id).not.toMatch(/\d[\d,.]*M?(?: denarii)? a month|osts (?:the treasury )?\d/);
      for (const n of [t, m]) if (n) expect(coinWords(l.effectsText, -140), l.id).toContain(treasuryShown(Math.abs(n), -140).replace(/\u2060/g, ''));
    }
  });
});

describe('men and houses', () => {
  it('the head whom the members\' page names leads the house', () => {
    const s = game(); let n = 0;
    for (const f of Object.values(s.families)) {
      const h = f.headId ? s.people[f.headId] : undefined; if (f.isPlayer || !h?.alive || h.exiled || s.year - h.birthYear < 25) continue;
      const other = Object.values(s.people).find((p) => p.familyId === f.id && p.id !== h.id && p.alive && p.gender === 'm' && !p.exiled && s.year - p.birthYear > 25); if (!other) continue;
      other.dignitas = h.dignitas + 500; n++; expect(headOf(s, f)?.id).toBe(h.id);
    }
    expect(n).toBeGreaterThan(0);
  });
  it('a hopeless accuser is offered no purse, and nobody pays the same one twice', () => {
    let hopeless = 0;
    const count = (strength: number, dropped: boolean): number => {
      let n = 0;
      for (let k = 0; k < 160; k++) {
        const s = game({ seed: k + 1 }), foe = Object.values(s.people).find((p) => p.senator && p.alive && !s.families[p.familyId].isPlayer)!;
        if (dropped) foe.opMods = [{ r: 'You dropped the charge against him', v: 10 }];
        s.player.trial = { charge: 'repetundae', prosecutorId: s.playerId, defendantId: foe.id, playerRole: 'prosecutor', strength, prepared: 0, year: s.year, month: s.month + 1 } as never;
        const hope = trialChance(s, 'self'); courtsEveMonthly(s); if (s.pending.some((e) => e.eventId === 'trial_terms')) { n++; if (hope < 0.25) hopeless++; }
      }
      return n;
    };
    expect(count(95, false)).toBeGreaterThan(0); expect(count(95, true)).toBe(0); count(1, false); expect(hopeless).toBe(0);
  });
  it('no man known to be dead sees to the house', () => {
    const s = game(); s.player.household = []; const was = about(s).steward;
    log(s, `Marcus Vibius ${was} has died at Cirta at 45.`, 'family'); expect(about(s).steward).not.toBe(was);
  });
  it('Hiero sends no comfort for an army that won at the lake', () => {
    const s = game({ scenario: 'hannibal' }), hiero = EVENTS[DIES.find((d) => d.id === 'gr_hiero_216')!.id]; s.year = -216; s.people[s.playerId].senator = true;
    const before = hiero.valid?.(s, {}); s.sflags.hwc_hannibal_trasimene = 'won'; expect(hiero.valid?.(s, {})).toBe(false); expect(before).not.toBe(undefined);
  });
});

describe('what is told', () => {
  it('the months of a long wait are told in their order, with the year when it turns', () => {
    const s = game(), was = before(s), at = (year: number, month: number, text: string, kind: never) => { s.year = year; s.month = month; log(s, text, kind); };
    at(-139, 10, 'The war against the pirates begins.', 'war' as never); at(-138, 0, 'A son is born to your sister.', 'family' as never); at(-138, 2, 'The harvest of your farm has failed.', 'bad' as never);
    const t = yearTold(s, 6, was, {}, []), i = ['pirates', 'sister', 'harvest'].map((w) => t.indexOf(w));
    expect(i[0]).toBeGreaterThan(-1); expect(i).toEqual([...i].sort((a, b) => a - b)); expect(t).toContain('138 BC');
  });
  it('a dream is told short with the dream in it', () => {
    const s = game();
    for (const kind of ['election', 'trial', 'battle']) for (const line of [0, 1, 2]) {
      const pe = { eventId: 'dream', ctx: { kind, line } }, full = EVENTS.dream.text(s, pe.ctx), short = shortText(s, pe as never, full);
      expect(short.startsWith('You dream')).toBe(true); expect(short).not.toContain('$'); expect(short).toMatch(/or else/);
    }
  });
  it('what a caller asks for is fit for any trade', () => { for (const l of ASK_WORDS.loan) expect(String(l)).not.toMatch(/kiln|building trade/); });
  it('who has no walled town is told so when silver is not what he lacks', () => {
    const c = (silver: number) => { const w = newConquest('gaul', 0, 'even', 5); w.silver = [silver, silver] as never; for (const t of Object.values(w.towns)) t.owner = 1; return w; }; expect(noOther(c(9), 0)).toContain('walled town'); expect(noOther(c(0), 0)).toContain('silver');
  });
});

describe('the building page', () => {
  it('a part that has not set is not said to have set, and the last share is one', () => {
    const s = game(); s.player.money = 500000; s.player.inRome = true; s.player.opus = newOpus(s, 'market'); chooseSite(s, 'aventine'); const o = s.player.opus!; expect(o.site).toBe('aventine');
    o.crew = 2; o.parts[0].done = 99; o.parts[0].green = 0.5; o.purse = 1;
    const l = opusStrokes(s, 0); expect(l.find((x) => x.id === 'shore')!.why).not.toBe('It has set.'); expect(l.find((x) => x.id === 'ask')?.does).toContain('the last share');
  });
  it('the shading of what is wet stays on the stone', () => {
    const v: SiteView = { kind: 'shrine', site: 'subura', winter: false, done: [1, 1, 1, 0], green: [0, 0, 0.6, 0], gangs: [0, 0, 0, 0], idle: 0, stone: 0 } as never;
    expect(opusPlate(v)).toMatch(/<mask id="opm2w"[\s\S]*mask="url\(#opm2w\)"/);
  });
});

describe('the lives under the emperors', () => {
  const life = (scenario: string, over: object = {}): GameState => game({ scenario, startAge: 30, ...over });
  it('the first year is named after the same men on every page', () => {
    for (const x of ['tiberius', 'nero', 'trajan', 'decius', 'diocletian', 'constantine']) for (const startAge of [16, 30]) {
      const s = life(x, { startAge }), named = yearConsuls(s).named.replace(/^(the|your) consulship( of)?,?/, ''), line = consulsLine(s, s.year);
      if (/^the consulship of/.test(yearConsuls(s).named)) for (const one of named.split(' and ')) expect(line, `${x}: ${named} against ${line}`).toContain(one.trim());
    }
  });
  it('a consul in the chair at Rome governs no province', () => {
    for (const x of ['decius', 'constantine', 'trajan']) for (let seed = 1; seed < 6; seed++) { const s = life(x, { seed }); for (const p of yearConsuls(s).suffects) expect(awayFromRome(s, p) ?? '').not.toContain('governing'); }
  });
  it('a condemned man marches no army about', () => {
    const s = life('nero'); s.vita = { who: s.playerId } as never; exilePlayer(s, 10); expect(s.vita).toBeUndefined();
  });
  it('the man who comes out of the Jewish line is a Jew', () => { for (const n of championNames('the Jewish rebels')) expect(n).toMatch(/^(Jonathan|Eleazar|Simon|Judas|Malachias|Netiras|Tephthaeus|Silas|Alexas|Gyphthaeus)$/); expect(championNames('the Celtiberians')).toContain('Corocotta'); });
  it('no tide comes in on the Danube', () => {
    const s = life('trajan'); s.month = 6; s.player.inRome = false; s.player.soldier = { province: 'pannonia', rank: 1 } as never; expect(bySea(s)).toBe(false);
    for (const id of ['fo_sea_bottle', 'fo_last_boat', 'fo_great_shipwreck']) expect(COMMON.find((f) => f.id === id)!.when!(s), id).toBeFalsy();
  });
  it('nobody had been naming Claudius, nor Nerva', () => {
    for (const [dead, next, word] of [['caligula', 'claudius_e', 'curtain'], ['domitian', 'nerva', 'ladders']]) {
      const s = life('tiberius'), l = Object.values(s.people).filter((p) => p.gender === 'm' && p.alive && p.id !== s.playerId), [a, b] = l; a.hist = dead; a.alive = false; b.hist = next;
      const t = EVENTS.imperial_succession.text(s, { pid: b.id, dead: a.id, how: 'history' }); expect(t).toContain(word); expect(t).not.toContain('naming for months');
    }
  });
});
