// Round 513: a commander sends to the kings on his frontier for men (engine/auxiliaRegum.ts).
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import type { GameState, War } from '../src/engine/types';
import { ACTIONS } from '../src/engine/actions';
import { POWER_DEFS } from '../src/data/powers';
import { choiceKey, foreignOf, overKey, rulerNow, stillKey } from '../src/engine/foreignState';
import { ensureRoster, raiseRoster, syncLegions } from '../src/engine/campaign';
import { AUX, CONTINGENT, auxBar, auxCourts, auxOdds, auxParts, auxUnit, auxiliaRegumMonthly, bestAuxCourt } from '../src/engine/auxiliaRegum';

const act = ACTIONS.find((a) => a.id === 'rex_auxilia')!;
const reroll = (s: GameState, k: number) => { s.rng = (k * 2654435761) >>> 0 || 1; };

/** Crassus' year: a war against Parthia fought from Syria, 54 BC, the player in command there. */
function crassus(year = -54, province = 'syria', name = POWER_DEFS.parthia.warName ?? 'Parthian raiders'): { s: GameState; war: War } {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 11, scenario: 'social' });
  s.year = year;
  s.pending = [];
  const war: War = { id: 'wx', name, province, enemyStrength: 60, startedYear: year, progress: 0, severity: 2 };
  s.world.wars = [war];
  s.player.command = { province, legions: 4, loyalty: 60, untilYear: year + 3, war: war.id, extorted: 0 };
  ensureRoster(s, s.player.command);
  return { s, war };
}
/** Ask a court, rerolling the dice until the wanted answer comes (the odds stay as shown). */
function askUntil(s: GameState, id: string, want: 'sent' | 'refused'): string {
  for (let k = 1; k < 400; k++) {
    const t = JSON.parse(JSON.stringify(s)) as GameState;
    reroll(t, k);
    const text = act.run(t, id);
    if (t.sflags[`rexAux_${id}`]?.endsWith(`|${want}`)) { Object.assign(s, t); return text; }
  }
  throw new Error(`no ${want} from ${id}`);
}

describe('R513: the courts a commander can send to', () => {
  it('in 54 BC the kings on the Syrian frontier who are Rome\'s friends can be asked, never Parthia itself', () => {
    const { s } = crassus();
    const ids = auxCourts(s).map((d) => d.id);
    for (const id of ['armenia', 'judaea', 'nabataeans', 'commagene']) expect(ids, id).toContain(id);
    expect(ids).not.toContain('parthia');
    expect(act.visible!(s)).toBe(true);
    expect(act.blocked!(s)).toBeNull();
  });

  it('is hidden without a war, and a court at war with Rome or hostile to it is not on the list', () => {
    const { s } = crassus();
    delete s.player.command!.war;
    expect(act.visible!(s)).toBe(false);
    const { s: t, war } = crassus();
    t.sflags[overKey('judaea')] = war.id; // the king went over to the enemy in this war
    expect(auxCourts(t).map((d) => d.id)).not.toContain('judaea');
  });

  it('your own client king can be asked wherever he reigns', () => {
    const { s } = crassus(-50, 'cilicia', 'Cilician pirates');
    s.sflags.kingClient = 'Deiotarus'; s.sflags.kingPid = 'galatians';
    expect(auxCourts(s).map((d) => d.id)).toContain('galatians');
    const { s: far } = crassus(-50, 'hispania_citerior', 'the Lusitanians');
    expect(auxCourts(far).map((d) => d.id)).not.toContain('galatians');
    far.sflags.kingClient = 'Deiotarus'; far.sflags.kingPid = 'galatians';
    expect(auxCourts(far).map((d) => d.id)).toContain('galatians');
  });
});

describe('R513: the odds, shown on every court', () => {
  it('start from the footing and add the mood, a king who kept faith, your client king, your guest-friend, their regard and the war', () => {
    const { s, war } = crassus();
    const base = auxOdds(s, 'judaea');
    expect(auxParts(s, 'judaea')[0][1]).toBe(AUX.base.client);
    s.sflags[choiceKey(war.id, 'judaea')] = 'keep';
    expect(auxOdds(s, 'judaea')).toBeCloseTo(Math.min(AUX.max, base + AUX.kept), 5);
    foreignOf(s, 'judaea').friend = 'Ananel';
    expect(auxParts(s, 'judaea').some(([k]) => k.includes('Ananel'))).toBe(true);
    war.progress = -100;
    const low = auxOdds(s, 'judaea');
    war.progress = 100;
    expect(auxOdds(s, 'judaea')).toBeGreaterThan(low);
    expect(auxOdds(s, 'judaea')).toBeLessThanOrEqual(AUX.max);
  });

  it('every court in the picker states its odds and their parts', () => {
    const { s } = crassus();
    for (const o of act.arg!.options(s)) {
      expect(o.label).toMatch(/\d+%\)$/);
      expect(o.detail).toMatch(/\d+%/);
    }
    expect(act.gain!(s)).toMatch(/\+2/);
  });
});

describe('R513: they come, or they refuse', () => {
  it('men who come join the army as a unit named for their people and king, once in the war', () => {
    const { s } = crassus();
    const n = s.player.command!.roster!.length;
    const text = askUntil(s, 'armenia', 'sent');
    const r = s.player.command!.roster!;
    expect(r.length).toBe(n + 1);
    const u = r[r.length - 1];
    expect(u.auxilia).toBe(true);
    expect(u.eagle).toBe(false);
    expect(u.name).toBe(`Armenian mailed horse of ${rulerNow(s, 'armenia')}`);
    expect(s.player.command!.legions).toBe(n + 1);
    expect(text).toMatch(/the Armenian mailed horse, and|the Armenian mailed horse behind|the Armenian mailed horse march|the Armenian mailed horse come/);
    expect(text).toMatch(/\(Armenian mailed horse of /);
    expect(text).toMatch(/regard for you \+2/);
    expect(auxBar(s, 'armenia')).toMatch(/already/);
  });

  it('a refusal costs their regard for you, and the court is not asked again in the war', () => {
    const { s } = crassus();
    foreignOf(s, 'commagene').you = 20;
    const text = askUntil(s, 'commagene', 'refused');
    expect(foreignOf(s, 'commagene').you).toBe(20 + AUX.refused);
    expect(text).toMatch(/chance they would come/);
    expect(auxBar(s, 'commagene')).toMatch(/refused/);
  });

  it('a king who sits still sends no man, and one who has not yet answered Rome waits', () => {
    const { s, war } = crassus();
    s.sflags[stillKey('nabataeans')] = war.id;
    expect(auxBar(s, 'nabataeans')).toMatch(/sits still/);
    s.sflags[choiceKey(war.id, 'judaea')] = 'asked';
    expect(auxBar(s, 'judaea')).toMatch(/not yet given Rome an answer/);
    expect(bestAuxCourt(s)).not.toBe('nabataeans');
  });

  it('a full army takes no more', () => {
    const { s } = crassus();
    const cmd = s.player.command!;
    cmd.roster = raiseRoster(s, AUX.cap);
    syncLegions(cmd);
    expect(act.blocked!(s)).toMatch(/as large as you can feed/);
    expect(bestAuxCourt(s)).toBeUndefined();
  });

  it('Deiotarus sends his legion drilled in the Roman manner', () => {
    const { s } = crassus(-50, 'cilicia', 'Cilician pirates');
    expect(rulerNow(s, 'galatians')).toBe('Deiotarus');
    expect(auxUnit(s, 'galatians')).toEqual({ name: 'Legion of King Deiotarus', noun: 'legion of King Deiotarus', drill: 20 });
    const text = askUntil(s, 'galatians', 'sent');
    expect(text).toMatch(/the legion of King Deiotarus/);
  });
});

describe('R513: the kings\' men go home', () => {
  it('when the war ends, with your thanks; the record of who was asked goes with the war', () => {
    const { s } = crassus();
    askUntil(s, 'armenia', 'sent');
    const n = s.player.command!.roster!.length;
    const before = foreignOf(s, 'armenia').you ?? 0;
    s.world.wars = [];
    delete s.player.command!.war;
    const at = s.log.length;
    auxiliaRegumMonthly(s);
    expect(s.player.command!.roster!.length).toBe(n - 1);
    expect(s.log.slice(at).map((l) => l.text).join(' ')).toMatch(/go home with your thanks/);
    expect(foreignOf(s, 'armenia').you).toBe(before + AUX.home);
    expect(Object.keys(s.sflags).filter((k) => k.startsWith('rexAux'))).toEqual([]);
  });

  it('they slip away by night when their king goes over to the enemy', () => {
    const { s, war } = crassus();
    askUntil(s, 'armenia', 'sent');
    s.sflags[overKey('armenia')] = war.id;
    const at = s.log.length;
    auxiliaRegumMonthly(s);
    expect(s.log.slice(at).map((l) => l.text).join(' ')).toMatch(/slip out of your camp by night/);
    expect(s.player.command!.roster!.some((l) => l.name.startsWith('Armenian'))).toBe(false);
  });

  it('with the command, their marks are forgotten', () => {
    const { s } = crassus();
    askUntil(s, 'armenia', 'sent');
    delete s.player.command;
    auxiliaRegumMonthly(s);
    expect(Object.keys(s.sflags).filter((k) => k.startsWith('rexAuxL_'))).toEqual([]);
  });
});

describe('R513: the table', () => {
  it('names a real people for every court', () => {
    for (const k of Object.keys(CONTINGENT)) expect(POWER_DEFS[k], k).toBeTruthy();
  });
});

describe('R513: under the emperors the Princeps sends his legates to the record\'s serious wars first', () => {
  it('a war of the record of severity 2 or more is the urgent one; a war the record does not hold is not', async () => {
    const { urgentWar, LEGATE_URGENT } = await import('../src/engine/provinces');
    const { EVENTS } = await import('../src/engine/events');
    const { RECORD_BY_ID } = await import('../src/data/limesRecord');
    const { s, war } = crassus(-26, 'hispania_citerior', 'the Cantabri');
    expect(urgentWar(s)).toBeUndefined();
    expect(RECORD_BY_ID.cantabri26).toBeTruthy();
    s.sflags[`lrw_${war.id}`] = 'cantabri26';
    expect(urgentWar(s)?.id).toBe(war.id);
    war.severity = 1;
    expect(urgentWar(s)).toBeUndefined();
    expect(LEGATE_URGENT.chance).toBeGreaterThan(0.03);
    war.severity = 2;
    expect(EVENTS.imperial_legate_offer.text(s, { province: 'hispania_citerior' })).toMatch(/There is war there against the Cantabri, and he wants it finished\./);
    expect(EVENTS.imperial_legate_offer.text(s, { province: 'syria' })).not.toMatch(/There is war/);
  });
});

describe('R513: R500\'s hooks for raids and brigands', () => {
  it('a raid under the emperors is never "a grave threat"; the record keeps that for its own grave wars', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync('src/engine/foreign.ts', 'utf8');
    expect(src).toMatch(/const severity = f\.might >= 70 && !imperial \? 3/);
    const prov = fs.readFileSync('src/engine/provinces.ts', 'utf8');
    expect(prov).toMatch(/underEmperors\(s\) \? \[\] : \['prov_bandits'\]/);
  });
});
