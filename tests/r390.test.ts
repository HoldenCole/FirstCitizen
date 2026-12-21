import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { KINGS, KING_REGARD, endedReign, kingCanAsk, makeClientKing } from '../src/engine/kings';
import { HOME_REGARD, TURN, hostageMonthly, warPeoples } from '../src/engine/hostage';
import { EMBASSY, embassyMonthly, embassyTargets } from '../src/engine/embassy';
import { foreignOf, foreignView, rulerNow } from '../src/engine/foreignState';
import { POWER_DEFS } from '../src/data/powers';
import { ENEMY_PEOPLE, NAME_POOLS, POWER_PEOPLE } from '../src/data/hostages';
import type { GameState } from '../src/engine/types';

const game = (seed = 3, scenario = 'social') => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario });
  s.pending = [];
  return s;
};
const war = (s: GameState, id: string, name: string, province: string) => {
  s.world.wars.push({ id, name, province, enemyStrength: 40, startedYear: s.year, progress: 0, severity: 1 });
  s.player.command = { province, legions: 2, loyalty: 60, untilYear: s.year + 3, war: id, extorted: 0 };
};

describe('R390: client kings belong to the powers', () => {
  it('every king of a realm with a power names a power that exists, and his years fall inside its own', () => {
    for (const k of KINGS) {
      // Syracuse is a power of its own since R471 (data/powersGraecia.ts), with Hiero II among its rulers
      const d = POWER_DEFS[k.power!];
      expect(d, k.name).toBeTruthy();
      expect(d.rulers.some((r) => r.name === k.name || r.name.startsWith(`${k.name} `)), k.name).toBe(true);
    }
  });

  it('a king the powers list does not seat that year is not offered (Eumenes II reigns in Pergamon in 190 BC)', () => {
    const s = game();
    s.year = -190;
    expect(rulerNow(s, 'pergamon')).toBe('Eumenes II');
    expect(kingCanAsk(s, KINGS.find((k) => k.name === 'Attalus')!)).toBe(false);
    s.year = -200;
    expect(kingCanAsk(s, KINGS.find((k) => k.name === 'Attalus')!)).toBe(true);
    // a king at war with Rome seeks no Roman patron: Tigranes in 69 BC
    s.year = -69;
    expect(kingCanAsk(s, KINGS.find((k) => k.name === 'Tigranes')!)).toBe(false);
  });

  it('a client king raises his court’s regard and is your guest-friend there; abandoning him costs the court and Rome', () => {
    const s = game();
    s.year = -80; // Ariobarzanes I reigns in Cappadocia
    delete s.foreign?.cappadocia?.friend;
    const y0 = foreignView(s, 'cappadocia')?.you ?? 0;
    const ctx = { king: 'Ariobarzanes', style: rulerNow(s, 'cappadocia')!, pid: 'cappadocia' };
    expect(ctx.style).toBe('Ariobarzanes I');
    const hint = EVENTS.king_offer.options[0].hint!(s, ctx);
    expect(hint).toContain(`+${KING_REGARD.accept}`);
    expect(hint).toContain('Dignitas'.toLowerCase());
    const txt = EVENTS.king_offer.options[0].effect(s, ctx);
    expect(s.sflags.kingClient).toBe('Ariobarzanes I');
    expect(s.sflags.kingKey).toBe('Ariobarzanes');
    expect(foreignView(s, 'cappadocia')?.you).toBe(Math.min(100, y0 + KING_REGARD.accept));
    expect(foreignView(s, 'cappadocia')?.friend).toBe('King Ariobarzanes I');
    expect(txt).toMatch(/regard .* for you \+15/);
    const a1 = foreignView(s, 'cappadocia')!.attitude, y1 = foreignView(s, 'cappadocia')!.you!;
    const out = EVENTS.king_needs.options[2].effect(s, { kind: 'debt' });
    expect(s.sflags.kingClient).toBeUndefined();
    expect(foreignView(s, 'cappadocia')?.you).toBe(y1 + KING_REGARD.abandon);
    expect(foreignView(s, 'cappadocia')?.attitude).toBe(a1 + KING_REGARD.abandonAttitude);
    expect(foreignView(s, 'cappadocia')?.friend).toBeUndefined();
    expect(out).toContain('−25');
    expect(s.sflags.kingsLost).toContain('Ariobarzanes');
  });

  it('the clientship ends when the powers list seats another on his throne, and says so without killing him', () => {
    const s = game();
    s.year = -60;
    s.sflags.kingClient = 'Ptolemy XII'; s.sflags.kingKey = 'Ptolemy'; s.sflags.kingPid = 'ptolemies';
    foreignOf(s, 'ptolemies').friend = 'King Ptolemy XII'; s.sflags.kingFriend = 'King Ptolemy XII';
    expect(endedReign(s)).toBe('');
    s.year = -57; // Berenice IV holds the throne while her father is in exile
    const line = endedReign(s);
    expect(line).toContain('Berenice IV');
    expect(line).not.toContain('dead');
    expect(s.sflags.kingClient).toBeUndefined();
    expect(s.foreign?.ptolemies?.friend).toBeUndefined();
  });

  it('a king of your own making from a people that is swallowed by Rome stops paying', () => {
    const s = game();
    s.year = -52;
    delete s.sflags.kingClient;
    expect(makeClientKing(s, 'Cingetorix', 'the Treveran lands', 'gauls')).toBe(true);
    expect(endedReign(s)).toBe('');
    s.year = -50; // Gaul stands as a power until 51 BC
    expect(endedReign(s)).toContain('the Gauls');
    expect(s.sflags.kingClient).toBeUndefined();
  });
});

describe('R390: the chief’s son belongs to a people', () => {
  it('every name pool is real names, and every people names a pool and an existing power', () => {
    for (const hp of [...Object.values(ENEMY_PEOPLE), ...Object.values(POWER_PEOPLE)]) {
      expect(NAME_POOLS[hp.pool]?.length, hp.adj).toBeGreaterThan(1);
      if (hp.power) expect(POWER_DEFS[hp.power], hp.adj).toBeTruthy();
    }
  });

  it('a war against the Arverni gives a Gaulish boy with a Gaulish name, and his people in the scene', () => {
    const s = game(5);
    s.year = -58;
    war(s, 'w1', 'the Arverni', 'gallia_transalpina');
    expect(warPeoples(s).map((p) => p.power)).toEqual(['gauls']);
    s.player.money = 50_000;
    for (let i = 0; i < 3000 && !s.pending.length; i++) hostageMonthly(s);
    const p = s.pending[0];
    expect(p?.eventId).toBe('war_hostage');
    expect(p.ctx.pid).toBe('gauls');
    expect(NAME_POOLS.celtic).toContain(p.ctx.name);
    expect(POWER_PEOPLE.gauls.tribes).toContain(p.ctx.adj);
    expect(EVENTS.war_hostage.text(s, p.ctx)).toContain(String(p.ctx.adj));
    EVENTS.war_hostage.options[0].effect(s, p.ctx);
    expect(s.sflags.hostagePid).toBe('gauls');
    expect(s.sflags.hostageGens).toBe(p.ctx.adj);
  });

  it('a war with no people to name keeps the old way (a Thracian border makes a Thracian or Illyrian boy)', () => {
    const s = game(6);
    s.player.command = { province: 'macedonia', legions: 2, loyalty: 60, untilYear: s.year + 3, war: 'nosuchwar', extorted: 0 };
    const ps = warPeoples(s).map((p) => p.power);
    expect(ps.length).toBeGreaterThan(0);
    for (const id of ps) expect(POWER_DEFS[id!].borders).toContain('macedonia');
    war(s, 'w2', 'Sicilian brigands', 'sicilia');
    expect(warPeoples(s)).toEqual([]);
  });

  it('going home a friend makes him your guest-friend at his court; turning sets the court against you and Rome', () => {
    const s = game(7);
    s.year = -56;
    delete s.foreign?.gauls?.friend; delete s.sflags.kingClient;
    const y0 = foreignView(s, 'gauls')?.you ?? 0;
    const ctx = { name: 'Litaviccus', pid: 'gauls', adj: 'Aeduan', lord: '' };
    expect(EVENTS.hostage_friend.options[0].hint!(s, ctx)).toContain(`+${HOME_REGARD}`);
    const txt = EVENTS.hostage_friend.options[0].effect(s, ctx);
    expect(foreignView(s, 'gauls')?.friend).toBe('Litaviccus');
    expect(foreignView(s, 'gauls')?.you).toBe(Math.min(100, y0 + HOME_REGARD));
    expect(s.sflags.kingClient).toBe('Litaviccus');
    expect(s.sflags.kingPid).toBe('gauls');
    expect(txt).toContain('guest-friend');
    const t = game(8);
    t.year = -56;
    const f0 = foreignView(t, 'gauls')!;
    const a0 = f0.attitude, r0 = f0.you ?? 0;
    expect(EVENTS.hostage_turns.options[0].hint!(t, ctx)).toContain('−20');
    EVENTS.hostage_turns.options[0].effect(t, ctx);
    expect(foreignView(t, 'gauls')?.you).toBe(r0 + TURN.regard);
    expect(foreignView(t, 'gauls')?.attitude).toBe(a0 + TURN.attitude);
  });

  it('an old save’s hostage (no people kept) still goes home', () => {
    const s = game(9);
    s.sflags.hostage = 'Cotys'; s.sflags.hostageWay = 'son'; s.flags.hostageDue = s.year; s.flags.hostageLoyal = 0.8;
    hostageMonthly(s);
    expect(['hostage_friend', 'hostage_turns']).toContain(s.pending[0]?.eventId);
    const ev = EVENTS[s.pending[0].eventId];
    expect(ev.text(s, s.pending[0].ctx)).toContain('Cotys');
    expect(() => ev.options[0].effect(s, s.pending[0].ctx)).not.toThrow();
  });
});

describe('R390: the old consular’s king is a real one', () => {
  const elder = (seed: number, year: number) => {
    const s = game(seed);
    s.year = year;
    s.player.inRome = true;
    const pc = s.people[s.playerId];
    pc.birthYear = s.year - 60;
    pc.offices.push({ office: 'consul', year: s.year - 10 } as never);
    return s;
  };

  it('a king making war on a friend of Rome is the first to be sent to; yielding ends his war', () => {
    const s = elder(11, -90);
    s.foreignWars = [{ id: 'pontus_cappadocia', by: 'pontus', on: 'cappadocia', started: -91, score: 1 }];
    const ts = embassyTargets(s);
    expect(ts).toContainEqual({ pid: 'pontus', foe: 'cappadocia' });
    const ctx = { pid: 'pontus', ruler: rulerNow(s, 'pontus')!, foe: 'cappadocia', o: 0 };
    const text = EVENTS.elder_embassy.text(s, ctx);
    expect(text).toContain('King Mithridates VI of Pontus');
    expect(text).toContain('Cappadocia');
    const hint = EVENTS.elder_embassy.options[0].hint!(s, ctx);
    expect(hint).toContain(`+${EMBASSY.winAtt}`);
    expect(hint).toContain(`−${-EMBASSY.loseAtt}`);
    const a0 = foreignView(s, 'pontus')!.attitude, y0 = foreignView(s, 'pontus')!.you ?? 0;
    const out = EVENTS.elder_embassy.options[0].effect(s, ctx);
    const a1 = foreignView(s, 'pontus')!.attitude;
    if (/yield|will do what Rome asks/.test(out)) {
      expect(a1).toBe(Math.min(100, a0 + EMBASSY.winAtt));
      expect(foreignView(s, 'pontus')!.you).toBe(Math.min(100, y0 + EMBASSY.winYou));
      expect(s.foreignWars).toEqual([]);
    } else {
      expect(a1).toBe(Math.max(-100, a0 + EMBASSY.loseAtt));
      expect(s.foreignWars.length).toBe(1);
    }
  });

  it('negotiation is certain and moves the court a little; the scene is queued from the powers, with openings that do not repeat', () => {
    const s = elder(12, -90);
    s.foreignWars = [{ id: 'pontus_cappadocia', by: 'pontus', on: 'cappadocia', started: -91, score: 1 }];
    const opens: number[] = [];
    for (let n = 0; n < 4; n++) {
      s.pending = []; s.flags.embassyAt = -999;
      for (let i = 0; i < 3000 && !s.pending.length; i++) { s.stats.monthsPlayed++; embassyMonthly(s); }
      const p = s.pending[0];
      expect(p?.eventId).toBe('elder_embassy');
      expect(p.ctx.pid).toBeTruthy();
      expect(p.ctx.ruler).toBe(rulerNow(s, String(p.ctx.pid)));
      opens.push(Number(p.ctx.o));
    }
    for (let i = 1; i < opens.length; i++) expect(opens[i]).not.toBe(opens[i - 1]);
    const ctx = { pid: 'pontus', ruler: rulerNow(s, 'pontus')!, foe: 'cappadocia' };
    const a0 = foreignView(s, 'pontus')!.attitude, y0 = foreignView(s, 'pontus')!.you ?? 0;
    EVENTS.elder_embassy.options[1].effect(s, ctx);
    expect(foreignView(s, 'pontus')!.attitude).toBe(a0 + EMBASSY.talkAtt);
    expect(foreignView(s, 'pontus')!.you).toBe(y0 + EMBASSY.talkYou);
  });

  it('a king who has died while the Senate debated is no longer waited on; with no power fitting, the old kings remain', () => {
    const s = elder(13, -90);
    expect(EVENTS.elder_embassy.valid!(s, { pid: 'pontus', ruler: 'Mithridates V' })).toBe(false);
    expect(EVENTS.elder_embassy.valid!(s, { king: 'the king of Pontus, who has crossed into Cappadocia' })).toBe(true);
    s.foreign = {};
    for (const id of Object.keys(POWER_DEFS)) s.foreign[id] = { attitude: 50, might: 10 };
    s.foreignWars = [];
    expect(embassyTargets(s)).toEqual([]);
    for (let i = 0; i < 3000 && !s.pending.length; i++) { s.stats.monthsPlayed++; embassyMonthly(s); }
    expect(String(s.pending[0]?.ctx.king)).toMatch(/^the king of /);
  });
});
