import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS, PLAGUE_DO, PLAGUE_HEALTH, ROME_ONLY, cleanPending, pestilenceOf, pickRandomEvent, plagueStation } from '../src/engine/events';
import { ACTIONS, actionBlocked, armsGround, growthChance, performAction } from '../src/engine/actions';
import { atLiberty, prodigyMonthly } from '../src/engine/prodigy';
import { christianMonthly, edictHere, edictLand } from '../src/engine/christianEmpire';
import { NO_HEIR_NOTE, heirNote } from '../src/engine/heirNote';
import { currentHeir, playerDies } from '../src/engine/family';
import { withdraw } from '../src/engine/arcs';
import { setStatus } from '../src/engine/faithState';
import { rel } from '../src/engine/religionState';
import { GROUND_IDS } from '../src/data/warfare';
import { player, playerFamilyMembers } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const fresh = (scenario = 'social', seed = 7) => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario });
  s.pending = [];
  return s;
};
const someMan = (s: GameState) => Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
function armyAbroad(s: GameState, prov = 'macedonia') {
  s.player.inRome = false;
  s.world.wars.push({ id: 'wq', name: 'the Scordisci', province: prov, enemyStrength: 50, startedYear: s.year, progress: 0, severity: 2 });
  s.player.command = { province: prov, legions: 2, loyalty: 50, untilYear: s.year + 1, war: 'wq', extorted: 0, campaign: { supply: 70, advance: 0 } };
}
function governorAbroad(s: GameState, prov = 'asia') {
  s.player.inRome = false;
  s.player.command = { province: prov, legions: 1, loyalty: 50, untilYear: s.year + 1, extorted: 0 };
}
function staffAbroad(s: GameState, prov = 'syria') {
  s.player.inRome = false;
  s.player.staffPost = { governorId: someMan(s).id, province: prov, role: 'legate', untilYear: s.year + 1 };
}
/** no son, brother or kinsman left: playerDies would end the game */
function noHeir(s: GameState) {
  for (const p of playerFamilyMembers(s)) if (p.gender === 'm' && p.id !== s.playerId) p.alive = false;
  delete s.player.heirId;
}
function withHeir(s: GameState) {
  const pc = player(s);
  const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 6, nomen: pc.nomen, fatherId: pc.id });
  pc.childrenIds.push(son.id);
}

describe('defect 1: the pestilence happens where the man is', () => {
  const ev = EVENTS.plague_abroad;
  const keyOf = ['march', 'isolate', 'physicians', 'burials', 'tend', 'apollo', 'quarters'];

  it('Rome\'s pestilence is Rome-only, and a pending one is dropped once he has left the city', () => {
    expect(ROME_ONLY.has('plague')).toBe(true);
    const s = fresh();
    expect(EVENTS.plague.valid!(s, {})).toBe(true);
    s.pending = [{ eventId: 'plague', ctx: {} }];
    armyAbroad(s);
    expect(EVENTS.plague.valid!(s, {})).toBe(false);
    cleanPending(s);
    expect(s.pending).toEqual([]);
  });

  it('abroad the random pool offers the camp\'s or the province\'s pestilence, never the Esquiline\'s; in Rome the reverse', () => {
    const s = fresh('trajan');
    s.year = 166; // the plague out of the East: its weight is high
    armyAbroad(s, 'pannonia');
    const clear = () => { for (const k of Object.keys(s.flags)) if (k.startsWith('ev_') || k.startsWith('evn_')) delete s.flags[k]; };
    let abroad = 0;
    for (let i = 0; i < 400; i++) {
      clear();
      const e = pickRandomEvent(s);
      expect(e?.eventId).not.toBe('plague');
      if (e?.eventId === 'plague_abroad') { abroad++; expect(e.ctx).toMatchObject({ prov: 'pannonia', role: 'army' }); }
    }
    expect(abroad).toBeGreaterThan(0);
    // home again: the Rome pestilence can come, the camp's cannot
    delete s.player.command;
    s.player.inRome = true;
    s.world.grain = 20;
    let rome = 0;
    for (let i = 0; i < 600; i++) {
      clear();
      const e = pickRandomEvent(s);
      expect(e?.eventId).not.toBe('plague_abroad');
      if (e?.eventId === 'plague') rome++;
    }
    expect(rome).toBeGreaterThan(0);
  });

  it('who meets it, and as what: a general in the field, a governor, an officer under another; not a soldier, an exile or a man at home', () => {
    let s = fresh(); armyAbroad(s);
    expect(plagueStation(s)).toEqual({ prov: 'macedonia', role: 'army' });
    s = fresh(); governorAbroad(s);
    expect(plagueStation(s)).toEqual({ prov: 'asia', role: 'governor' });
    s = fresh(); staffAbroad(s);
    expect(plagueStation(s)).toEqual({ prov: 'syria', role: 'officer' });
    s = fresh();
    expect(plagueStation(s)).toBeUndefined();
    expect(ev.weight!(s)).toBe(0);
    withdraw(s, 3); // with Brutus in Macedonia, or any exile: the exile's letters, not this
    expect(plagueStation(s)).toBeUndefined();
    s = fresh(); armyAbroad(s);
    s.player.soldier = { rank: 0, renown: 0, regard: 50, bond: 50, province: 'macedonia', campaigns: 0, wounds: 0, enlistedYear: s.year, comrades: [], lastFight: 0 };
    expect(plagueStation(s)).toBeUndefined();
  });

  it('is era-aware: the plague out of the East (AD 165-189), the plague of Cyprian (249-270), Syracuse in 212 BC, and an ordinary one', () => {
    let s = fresh('trajan'); s.year = 166; armyAbroad(s, 'pannonia');
    let c = ev.ctx!(s)!;
    expect(ev.title(s, c)).toBe('The Pestilence from the East');
    expect(ev.text(s, c)).toMatch(/Lucius Verus/);
    expect(ev.options[5].labelFn!(s, c)).toMatch(/Phoebus the unshorn/);
    expect(ev.weight!(s)).toBe(3);
    s.year = 165; // it began in the East: Pannonia has not got it yet
    expect(pestilenceOf(s, 'pannonia')).toBeUndefined();
    expect(pestilenceOf(s, 'syria')).toBe('antonine');
    expect(ev.weight!(s)).toBeCloseTo(0.3);

    s = fresh('trajan'); s.year = 252; governorAbroad(s, 'africa');
    c = ev.ctx!(s)!;
    expect(ev.title(s, c)).toBe('The Great Pestilence');
    expect(ev.text(s, c)).toMatch(/eyes run red/);
    expect(ev.options[5].labelFn!(s, c)).toMatch(/Salutaris/);
    s.year = 270;
    expect(pestilenceOf(s, 'pannonia')).toBe('cyprian'); // the Gothic war
    expect(pestilenceOf(s, 'africa')).toBeUndefined();

    s = fresh('hannibal'); s.year = -212; s.month = 8; armyAbroad(s, 'sicilia');
    c = ev.ctx!(s)!;
    expect(ev.text(s, c)).toMatch(/Syracuse/);
    expect(ev.options[0].labelFn!(s, c)).toMatch(/marsh/);

    s = fresh(); armyAbroad(s);
    c = ev.ctx!(s)!;
    expect(ev.title(s, c)).toBe('Pestilence in the Camp');
    expect(ev.text(s, c)).not.toMatch(/Esquiline/);
    s = fresh(); governorAbroad(s);
    expect(ev.title(s, ev.ctx!(s)!)).toBe('Pestilence in the Province');
  });

  it('each post sees the answers that fit it, and every answer does exactly what its hint says', () => {
    const setups: [string, (s: GameState) => void, string[]][] = [
      ['army', armyAbroad, ['march', 'isolate', 'apollo', 'quarters']],
      ['governor', governorAbroad, ['physicians', 'burials', 'apollo', 'quarters']],
      ['officer', staffAbroad, ['tend', 'apollo', 'quarters']],
    ];
    for (const [role, setup, shown] of setups) {
      for (let i = 0; i < ev.options.length; i++) {
        const s = fresh();
        setup(s);
        const pc = player(s);
        pc.traits = []; // no Stoic to soften the stress, no Christian to refuse the sacrifice
        pc.health = 80; pc.dignitas = 50; s.player.stress = 50; s.player.money = 50_000;
        const ctx = ev.ctx!(s)!;
        const o = ev.options[i];
        const key = keyOf[i];
        expect(!!o.hidden?.(s, ctx)).toBe(!shown.includes(key));
        if (!shown.includes(key)) { expect(o.blocked?.(s, ctx)).toBeTruthy(); continue; }
        expect(o.blocked?.(s, ctx) ?? null).toBeNull();
        const d = PLAGUE_DO[key][role as 'army']!;
        const cmd = s.player.command;
        const ps = (s.provinces[String(ctx.prov)] ??= { prosperity: 50, unrest: 30, publicani: 40, rep: 0, works: [], governed: [] });
        const gov = s.player.staffPost ? s.people[s.player.staffPost.governorId] : undefined;
        if (gov) gov.opinion = 0;
        if (cmd?.war) cmd.roster = [{ id: 'l1', name: 'I', veterans: 50, strength: 90, eagle: true }, { id: 'l2', name: 'II', veterans: 50, strength: 80, eagle: true }];
        const snap = () => ({ money: s.player.money, str: cmd?.roster?.map((l) => l.strength) ?? [], supply: cmd?.campaign?.supply ?? 0, loyal: cmd?.loyalty ?? 0, prosper: ps.prosperity, unrest: ps.unrest, regard: ps.rep, dignitas: pc.dignitas, stress: s.player.stress, health: pc.health, favour: gov?.opinion ?? 0 });
        const hint = o.hint!(s, ctx);
        const a = snap();
        o.effect(s, ctx);
        const b = snap();
        expect(b.money - a.money).toBe(d.money ?? 0);
        b.str.forEach((x, j) => expect(x - a.str[j]).toBe(d.str ?? 0));
        expect(b.supply - a.supply).toBe(d.supply ?? 0);
        expect(b.loyal - a.loyal).toBe(d.loyal ?? 0);
        expect(b.prosper - a.prosper).toBe(d.prosper ?? 0);
        expect(b.unrest - a.unrest).toBe(d.unrest ?? 0);
        expect(b.regard - a.regard).toBe(d.regard ?? 0);
        expect(b.dignitas - a.dignitas).toBe(d.dignitas ?? 0);
        expect(b.stress - a.stress).toBe(d.stress ?? 0);
        expect(b.favour - a.favour).toBe(d.favour ?? 0);
        expect([0, -PLAGUE_HEALTH]).toContain(b.health - a.health);
        // the hint states each of those numbers, and the odds of taking it yourself
        expect(hint).toContain(`${Math.round(d.sick * 100)}%`);
        expect(hint).toContain(`health −${PLAGUE_HEALTH}`);
        for (const v of [d.str, d.supply, d.loyal, d.prosper, d.unrest, d.regard, d.dignitas, d.favour, d.stress]) if (v) expect(hint).toContain(v < 0 ? `−${-v}` : `+${v}`);
        if (d.money) expect(hint).toContain(`−${(-d.money).toLocaleString()} denarii`);
      }
    }
  });

  it('a Christian is not asked to sacrifice, and a pending scene is dropped if he has come home', () => {
    const s = fresh(); armyAbroad(s);
    const ctx = ev.ctx!(s)!;
    player(s).traits = [];
    rel(s).cults.push('christ');
    expect(ev.options[5].blocked!(s, ctx)).toMatch(/Christian/);
    s.pending = [{ eventId: 'plague_abroad', ctx }];
    delete s.player.command;
    s.player.inRome = true;
    cleanPending(s);
    expect(s.pending).toEqual([]);
  });
});

describe('defect 2: the Forum\'s scenes wait for a man in Rome, and arms practice abroad is the camp\'s', () => {
  function readyForDispensation(): GameState {
    const s = fresh();
    const pc = player(s);
    pc.birthYear = s.year - 35;
    pc.offices = [];
    s.player.popularity = 60;
    s.flags[`triumphs_${pc.id}`] = 1;
    s.sflags[`agnomen_${pc.id}`] = '-';
    for (const k of ['prodigy_noticed', 'private_legion', 'young_imperium', 'agnomen', 'young_crown']) s.flags[`pd_${k}_${pc.id}`] = s.year;
    s.player.inRome = true;
    return s;
  }
  const until = (s: GameState, id: string, n = 400) => { for (let i = 0; i < n && !s.pending.some((e) => e.eventId === id); i++) { s.pending = []; prodigyMonthly(s); } return s.pending.some((e) => e.eventId === id); };

  it('the dispensation is put to the people only while he is in Rome', () => {
    const s = readyForDispensation();
    s.player.inRome = false;
    expect(atLiberty(s)).toBe(false);
    expect(until(s, 'dispensation')).toBe(false);
    s.player.inRome = true;
    expect(until(s, 'dispensation')).toBe(true);
  });

  it('a dispensation waiting in the month he sails to Brutus in Macedonia is dropped', () => {
    const s = readyForDispensation();
    s.pending = [{ eventId: 'dispensation', ctx: {} }];
    expect(EVENTS.dispensation.valid!(s, {})).toBe(true);
    withdraw(s, 3); // what "Sail to Brutus in Macedonia" does (arcIdes.ts)
    expect(EVENTS.dispensation.valid!(s, {})).toBe(false);
    cleanPending(s);
    expect(s.pending).toEqual([]);
  });

  it('the other Roman doors of the prodigy\'s path close behind him too', () => {
    const s = readyForDispensation();
    const gm = someMan(s);
    s.world.wars = [{ id: 'wz', name: 'the Marsi', province: 'macedonia', enemyStrength: 60, startedYear: s.year - 3, progress: 5, severity: 2 }];
    expect(EVENTS.prodigy_noticed.valid!(s, { pid: gm.id })).toBe(true);
    expect(EVENTS.private_legion.valid!(s, { war: 'wz' })).toBe(true);
    armyAbroad(s); // a command from the lots, resolved first: no second command by special decree
    expect(EVENTS.prodigy_noticed.valid!(s, { pid: gm.id })).toBe(false);
    expect(EVENTS.private_legion.valid!(s, { war: 'wz' })).toBe(false);
    expect(EVENTS.young_imperium.valid!(s, { war: 'wz' })).toBe(false);
  });

  it('training at arms says the Campus Martius only in Rome', () => {
    const a = ACTIONS.find((x) => x.id === 'train_arms')!;
    expect(a.name).not.toMatch(/Campus/);
    expect(a.desc).not.toMatch(/Campus|Tiber/);
    const run = (s: GameState) => { const out: string[] = []; for (let i = 0; i < 30; i++) { s.player.actionsLeft = 3; s.pending = []; player(s).stats.martial = 4; out.push(performAction(s, 'train_arms')); } return out.join('\n'); };
    let s = fresh();
    expect(armsGround(s).flavour[0]).toMatch(/Campus Martius/);
    expect(run(s)).toMatch(/Campus/);
    s = fresh(); armyAbroad(s);
    expect(run(s)).not.toMatch(/Campus|Tiber/);
    expect(armsGround(s).flavour[0]).toMatch(/camp/);
    s = fresh(); withdraw(s, 3);
    expect(run(s)).not.toMatch(/Campus|Tiber/);
  });

  it('like any study it may be taken twice in a month, at falling odds', () => {
    const s = fresh();
    player(s).stats.martial = 4;
    s.player.actionsLeft = 3;
    const a = ACTIONS.find((x) => x.id === 'train_arms')!;
    const before = growthChance(s, 'martial');
    performAction(s, 'train_arms');
    expect(actionBlocked(s, a)).toBeNull();
    expect(growthChance(s, 'martial')).toBeLessThanOrEqual(before - 0.15 + 1e-9);
  });
});

describe('defect 3: the Fourth Edict runs where its emperor enforced it', () => {
  const at = (s: GameState, y: number, m: number) => { s.year = y; s.month = m; };
  function persecution(): GameState {
    const s = fresh('diocletian');
    setStatus(s, 0);
    delete s.flags.libellus;
    player(s).traits = player(s).traits.filter((t) => t !== 'stoic');
    return s;
  }

  it('in the West it ends with Diocletian\'s abdication (May 305)', () => {
    const s = persecution();
    expect(edictLand(s)).toBe('west');
    at(s, 304, 2); expect(edictHere(s, 'fourth')).toBe(true);
    at(s, 305, 3); expect(edictHere(s, 'fourth')).toBe(true);
    at(s, 305, 4); expect(edictHere(s, 'fourth')).toBe(false);
    at(s, 305, 5); expect(edictHere(s, 'fourth')).toBe(false);
    expect(edictHere(s, 'first')).toBe(false);
    governorAbroad(s, 'africa');
    expect(edictLand(s)).toBe('west');
    expect(edictHere(s, 'fourth')).toBe(false);
  });

  it('Constantius never enforced it in Gaul and Britain', () => {
    const s = persecution();
    governorAbroad(s, 'britannia');
    at(s, 304, 6);
    expect(edictLand(s)).toBe('constantius');
    expect(edictHere(s, 'fourth')).toBe(false);
    expect(edictHere(s, 'first')).toBe(false);
  });

  it('in the East it runs to Galerius\' edict of 311, and again under Maximinus Daia to 313', () => {
    const s = persecution();
    governorAbroad(s, 'syria');
    expect(edictLand(s)).toBe('maximinus');
    at(s, 305, 5); expect(edictHere(s, 'fourth')).toBe(true);
    at(s, 310, 8); expect(edictHere(s, 'fourth')).toBe(true);
    expect(edictHere(s, 'first')).toBe(true);
    // Galerius' edict of toleration
    setStatus(s, 2); s.flags.hb_galerius = 1;
    at(s, 311, 6); expect(edictHere(s, 'fourth')).toBe(false);
    at(s, 311, 11); expect(edictHere(s, 'fourth')).toBe(true);
    expect(edictHere(s, 'first')).toBe(false);
    at(s, 313, 3); expect(edictHere(s, 'fourth')).toBe(true);
    at(s, 313, 4); expect(edictHere(s, 'fourth')).toBe(false);
    // the Balkans went to Licinius, not Maximinus
    s.player.command!.province = 'macedonia';
    expect(edictLand(s)).toBe('east');
    at(s, 311, 11); expect(edictHere(s, 'fourth')).toBe(false);
    setStatus(s, 0);
    at(s, 308, 2); expect(edictHere(s, 'fourth')).toBe(true);
  });

  it('no commission comes to a man in Rome in June 305; one in Syria still faces it', () => {
    const s = persecution();
    at(s, 305, 5);
    for (let i = 0; i < 150; i++) { s.pending = []; delete s.flags.libellus; christianMonthly(s); at(s, 305, 5); expect(s.pending.some((e) => e.eventId === 'great_sacrifice')).toBe(false); }
    governorAbroad(s, 'syria');
    let met = false;
    for (let i = 0; i < 150 && !met; i++) { s.pending = []; delete s.flags.libellus; setStatus(s, 0); christianMonthly(s); at(s, 305, 5); met = s.pending.some((e) => e.eventId === 'great_sacrifice'); }
    expect(met).toBe(true);
    expect(EVENTS.great_sacrifice.text(s, {})).toMatch(/East/);
  });

  it('a scene queued in April 305 is dropped when May comes in Rome', () => {
    const s = persecution();
    at(s, 305, 4);
    s.pending = [{ eventId: 'great_sacrifice', ctx: {} }, { eventId: 'traditor', ctx: {} }];
    cleanPending(s);
    expect(s.pending).toEqual([]);
  });

  it('the commission does not summon the emperor himself', () => {
    const s = persecution();
    at(s, 304, 2);
    expect(edictHere(s, 'fourth')).toBe(true);
    s.princepsId = s.playerId;
    expect(edictHere(s, 'fourth')).toBe(false);
    expect(edictHere(s, 'first')).toBe(false);
    s.pending = [{ eventId: 'great_sacrifice', ctx: {} }, { eventId: 'traditor', ctx: {} }];
    cleanPending(s);
    expect(s.pending).toEqual([]);
  });

  it('its death roll says what it means for a man with no heir', () => {
    const s = persecution();
    at(s, 304, 2);
    const refuse = EVENTS.great_sacrifice.options.find((o) => /Refuse/.test(o.label))!;
    noHeir(s);
    expect(refuse.hint!(s, {})).toContain(`25%: you die there${NO_HEIR_NOTE}`);
    withHeir(s);
    expect(refuse.hint!(s, {})).not.toContain(NO_HEIR_NOTE);
  });
});

describe('defect 4: a chance of death says when it would end the house', () => {
  it('heirNote speaks exactly when playerDies would end the game', () => {
    const s = fresh();
    noHeir(s);
    expect(currentHeir(s)).toBeUndefined();
    expect(heirNote(s)).toBe(NO_HEIR_NOTE);
    const t = fresh();
    withHeir(t);
    expect(heirNote(t)).toBe('');
    playerDies(t, 'of a test');
    expect(t.gameOver).toBeUndefined();
    playerDies(s, 'of a test');
    expect(s.gameOver).toBeTruthy();
  });

  // the commonest hints with a chance of the player's death (bot games: the battle crisis, the arcs' days of blood,
  // the Fourth Edict and the Decian commission, the dagger in the crowd, the martyr's confession, the plot at court)
  const DEADLY = ['battle_crisis', 'gg_aventine', 'su_march', 'su_terror_sullan', 'great_sacrifice', 'decian_libellus', 'traditor', 'backlash_plot', 'fe_forum', 'fe_bedriacum', 'fe_capitol', 'christian_denounced', 'gr_capitol', 'coni_oath', 'coni_guard', 'coni_nerve', 'coni_day', 'guard_coup'];
  it.each(DEADLY)('%s: every option that can kill you says so when you have no heir, and only then', (id) => {
    const setup = () => {
      const s = fresh();
      armyAbroad(s);
      s.player.command!.battle = { grounds: [GROUND_IDS[0]], ground: GROUND_IDS[0], tactic: 'steady' };
      return s;
    };
    const ev = EVENTS[id];
    expect(ev).toBeTruthy();
    const deadly = ev.options.filter((o) => /playerDies|confess\(|betrayed\(s|strike\(s\)/.test(String(o.effect))); // (imports are rewritten under test: no paren after the name)
    expect(deadly.length).toBeGreaterThan(0);
    for (const o of deadly) {
      const s = setup();
      noHeir(s);
      expect(o.hint!(s, {})).toContain(NO_HEIR_NOTE);
      const t = setup();
      withHeir(t);
      expect(o.hint!(t, {})).not.toContain(NO_HEIR_NOTE);
    }
  });

  it('the martyr\'s hint no longer promises an heir who does not exist', () => {
    const confess = EVENTS.christian_denounced.options.find((o) => /Christianus sum/.test(o.label))!;
    const s = fresh();
    noHeir(s);
    expect(confess.hint!(s, {})).not.toMatch(/your heir inherits/i);
    const t = fresh();
    withHeir(t);
    expect(confess.hint!(t, {})).toMatch(/your heir inherits/);
  });
});
