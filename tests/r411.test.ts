// R411: the world remembers your house. The king who grew up in your house writes as king (warm or cold), the hostage
// you raised sends his gift or his message, and the guest-friends abroad write to the heir after a succession
// (engine/memoria.ts, with hooks in regii.ts, hostage.ts and abroadState.ts).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import '../src/engine/memoria';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { regiiMonthly } from '../src/engine/regii';
import { COLD, HEIR_WARM, HOSTAGE_WORD, REX, memoriaMonthly } from '../src/engine/memoria';
import { abroadSuccession } from '../src/engine/abroadState';
import { foreignOf, foreignView } from '../src/engine/foreignState';
import { playerDies } from '../src/engine/family';
import { tieGift } from '../src/engine/tieLetter';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

type Ctx = Record<string, string | number>;
const senator = (seed: number, year: number): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Aemilius', background: 'nobilis', seed, scenario: 'hannibal' });
  s.pending = [];
  s.year = year;
  const pc = s.people[s.playerId];
  pc.senator = true;
  pc.offices.push({ office: 'praetor', year: year - 3 } as never);
  s.player.inRome = true; s.player.command = undefined; s.player.money = 100_000;
  return s;
};
const you = (s: GameState, id: string) => foreignView(s, id)?.you ?? 0;
const att = (s: GameState, id: string) => foreignView(s, id)!.attitude;
const reignLines = (s: GameState) => s.log.filter((l) => l.text.includes('who grew up in your house, reigns over')).length;

/** Demetrius, gone home with the given memory of your house, and now reigning: the month he takes the throne. */
function reigning(seed: number, bond: number): GameState {
  const s = senator(seed, -162);
  s.sflags.regiusGone = 'demetrius';
  s.flags.regiusBond = bond;
  regiiMonthly(s);
  return s;
}

describe('R411: the king who grew up in your house writes to you as king', () => {
  it('a lodged prince who reigns brings the scene, and the chronicle line is told once', () => {
    const s = reigning(4, 2);
    expect(reignLines(s)).toBe(1);
    expect(s.sflags.memRex).toBe('demetrius|good');
    s.stats.monthsPlayed++;
    memoriaMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toEqual(['memoria_rex']);
    const p = s.pending[0];
    expect(p.ctx.pid).toBe('seleucids');
    expect(EVENTS.memoria_rex.valid!(s, p.ctx)).toBe(true);
    const text = EVENTS.memoria_rex.text(s, p.ctx);
    expect(text).toContain('Demetrius I');
    expect(text).toMatch(/Circeii|Seleucus/);
    // the scene and the months after it do not tell the reign again
    EVENTS.memoria_rex.options[4].effect(s, p.ctx);
    s.pending = [];
    for (let i = 0; i < 6; i++) { s.stats.monthsPlayed++; regiiMonthly(s); memoriaMonthly(s); }
    expect(reignLines(s)).toBe(1);
    expect(s.pending.length).toBe(0);
    expect(s.sflags.memRex).toBeUndefined();
  });

  it('each request does what its hint says', () => {
    const s = reigning(5, 1);
    s.stats.monthsPlayed++;
    memoriaMonthly(s);
    const ctx = s.pending[0].ctx as Ctx;
    const ev = EVENTS.memoria_rex;
    const y0 = you(s, 'seleucids'), a0 = att(s, 'seleucids');
    // a gift
    let t = structuredClone(s);
    expect(ev.options[0].hint!(t, ctx)).toContain(`+${REX.gift.toLocaleString('en-US')} denarii`);
    expect(ev.options[0].hint!(t, ctx)).toContain(`their regard for you −${-REX.giftRegard} (${y0} → ${y0 + REX.giftRegard})`);
    ev.options[0].effect(t, ctx);
    expect(t.player.money).toBe(s.player.money + REX.gift);
    expect(you(t, 'seleucids')).toBe(y0 + REX.giftRegard);
    // his horse: with no command, his promise (regard); with one, the army's loyalty
    t = structuredClone(s);
    expect(ev.options[1].hint!(t, ctx)).toContain(`+${REX.promise} (${y0} → ${y0 + REX.promise})`);
    ev.options[1].effect(t, ctx);
    expect(you(t, 'seleucids')).toBe(y0 + REX.promise);
    t = structuredClone(s);
    t.player.command = { province: 'syria', legions: 2, loyalty: 50, untilYear: t.year + 2, extorted: 0 } as GameState['player']['command'];
    expect(ev.options[1].hint!(t, ctx)).toContain(`loyalty +${REX.horse} (50 → ${50 + REX.horse})`);
    ev.options[1].effect(t, ctx);
    expect(t.player.command!.loyalty).toBe(50 + REX.horse);
    expect(you(t, 'seleucids')).toBe(y0);
    // a word for Rome
    t = structuredClone(s);
    const d0 = player(t).dignitas;
    expect(ev.options[2].hint!(t, ctx)).toContain(`attitude to Rome +${REX.word} (${a0} → ${Math.min(100, a0 + REX.word)})`);
    expect(ev.options[2].hint!(t, ctx)).toContain(`dignitas +${REX.wordDignitas}`);
    ev.options[2].effect(t, ctx);
    expect(att(t, 'seleucids')).toBe(Math.min(100, a0 + REX.word));
    expect(player(t).dignitas).toBe(d0 + REX.wordDignitas);
    // a place at his court for a young man of the house
    t = structuredClone(s);
    const kin = makePerson(t, { familyId: t.playerFamilyId, gender: 'm', birthYear: t.year - 20, nomen: 'Aemilius', praenomen: 'Lucius', faction: 'moderates' });
    kin.opinion = 0;
    const kctx = { ...ctx, kin: kin.id };
    expect(ev.options[3].blocked!(t, { ...ctx, kin: '' })).toBeTruthy();
    expect(ev.options[3].blocked!(t, kctx)).toBeNull();
    expect(ev.options[3].hint!(t, kctx)).toContain(`Lucius: his dignitas +${REX.kinDignitas}, his opinion of you +${REX.kinOpinion} (0 → ${REX.kinOpinion})`);
    const kd = kin.dignitas;
    ev.options[3].effect(t, kctx);
    expect(t.people[kin.id].dignitas).toBe(kd + REX.kinDignitas);
    expect(t.people[kin.id].opinion).toBe(REX.kinOpinion);
    // nothing asked
    t = structuredClone(s);
    expect(ev.options[4].hint!(t, ctx)).toContain(`+${REX.clean} (${y0} → ${Math.min(100, y0 + REX.clean)})`);
    ev.options[4].effect(t, ctx);
    expect(you(t, 'seleucids')).toBe(Math.min(100, y0 + REX.clean));
    // a ward may only thank him
    t = structuredClone(s);
    t.sflags.ward = t.playerId;
    expect([0, 1, 2, 3].every((i) => !!ev.options[i].blocked!(t, ctx))).toBe(true);
    expect(ev.options[4].blocked).toBeUndefined();
    // the king dead or gone: the letter is not shown
    t = structuredClone(s);
    t.year = -140;
    expect(ev.valid!(t, ctx)).toBe(false);
  });

  it('a king who remembers your house badly sends a cold letter, with its own small choice', () => {
    const s = reigning(6, -3);
    expect(reignLines(s)).toBe(1);
    expect(s.log.at(-1)!.text).toContain('remembers who would have kept him');
    s.stats.monthsPlayed++;
    memoriaMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toEqual(['memoria_rex_cold']);
    const ctx = s.pending[0].ctx as Ctx;
    const ev = EVENTS.memoria_rex_cold;
    const y0 = you(s, 'seleucids');
    let t = structuredClone(s);
    expect(ev.options[0].hint!(t, ctx)).toContain(`−${COLD.mend.toLocaleString('en-US')} denarii; their regard for you +${COLD.mendRegard} (${num(y0)} → ${num(y0 + COLD.mendRegard)})`);
    ev.options[0].effect(t, ctx);
    expect(t.player.money).toBe(s.player.money - COLD.mend);
    expect(you(t, 'seleucids')).toBe(y0 + COLD.mendRegard);
    t = structuredClone(s);
    const d0 = player(t).dignitas;
    expect(ev.options[1].hint!(t, ctx)).toContain(`Dignitas +${COLD.proudDignitas}; their regard for you −${-COLD.proudRegard}`);
    ev.options[1].effect(t, ctx);
    expect(player(t).dignitas).toBe(d0 + COLD.proudDignitas);
    expect(you(t, 'seleucids')).toBe(y0 + COLD.proudRegard);
    t = structuredClone(s);
    ev.options[2].effect(t, ctx);
    expect(you(t, 'seleucids')).toBe(y0);
    expect(t.player.money).toBe(s.player.money);
  });
});
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);

describe('R411: the hostage comes home', () => {
  const boy = { name: 'Masintha', pid: 'numidia', adj: 'Numidian', lord: 'chief' };
  const game = () => { const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 11, scenario: 'catiline' }); s.pending = []; s.player.money = 50_000; s.player.influence = 30; return s; };

  it('the boy who went home Rome\'s friend sends a gift and a request, a year or more later', () => {
    const s = game();
    s.sflags.hostageWas = 'son';
    EVENTS.hostage_friend.options[0].effect(s, boy);
    s.pending = [];
    expect(s.sflags.memHostage).toBe('friend|Masintha|numidia|Numidian|chief');
    for (let i = 0; i < 11; i++) { s.stats.monthsPlayed++; memoriaMonthly(s); }
    expect(s.pending.length).toBe(0); // not in the first year
    s.stats.monthsPlayed += 30;
    memoriaMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toEqual(['memoria_hostage_gift']);
    const ctx = s.pending[0].ctx as Ctx;
    expect(EVENTS.memoria_hostage_gift.text(s, ctx)).toContain('Masintha');
    const ev = EVENTS.memoria_hostage_gift;
    const y0 = you(s, 'numidia'), a0 = att(s, 'numidia');
    let t = structuredClone(s);
    expect(ev.options[0].hint!(t, ctx)).toBe(`+${HOSTAGE_WORD.gift.toLocaleString('en-US')} denarii; influence −5 (30 → 25); the Numidians: their attitude to Rome +5 (${num(a0)} → ${num(Math.min(100, a0 + 5))}), their regard for you +5 (${num(y0)} → ${num(Math.min(100, y0 + 5))})`);
    ev.options[0].effect(t, ctx);
    expect(t.player.money).toBe(s.player.money + HOSTAGE_WORD.gift);
    expect(t.player.influence).toBe(s.player.influence - 5);
    expect(att(t, 'numidia')).toBe(Math.min(100, a0 + 5));
    expect(you(t, 'numidia')).toBe(Math.min(100, y0 + 5));
    t = structuredClone(s);
    ev.options[1].effect(t, ctx);
    expect(t.player.money).toBe(s.player.money + HOSTAGE_WORD.gift);
    expect(you(t, 'numidia')).toBe(y0 + HOSTAGE_WORD.keepRegard);
    t = structuredClone(s);
    const d0 = player(t).dignitas;
    expect(ev.options[2].hint!(t, ctx)).toContain(`Dignitas +${HOSTAGE_WORD.returnDignitas}; the Numidians: their regard for you +${HOSTAGE_WORD.returnRegard}`);
    ev.options[2].effect(t, ctx);
    expect(player(t).dignitas).toBe(d0 + HOSTAGE_WORD.returnDignitas);
    expect(you(t, 'numidia')).toBe(Math.min(100, y0 + HOSTAGE_WORD.returnRegard));
    expect(t.player.money).toBe(s.player.money);
  });

  it('the boy who turned sends a message across the frontier: to the Senate, answered, or burned', () => {
    const s = game();
    const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 17, nomen: 'Vibius', praenomen: 'Titus', faction: 'moderates', fatherId: s.playerId });
    player(s).childrenIds.push(son.id);
    EVENTS.hostage_turns.options[0].effect(s, boy);
    expect(s.sflags.memHostage).toBe('turned|Masintha|numidia|Numidian|chief');
    s.stats.monthsPlayed += 40;
    memoriaMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toEqual(['memoria_hostage_word']);
    const ctx = s.pending[0].ctx as Ctx;
    expect(ctx.son).toBe(son.id);
    // the warning to your son is one of its openings
    expect(EVENTS.memoria_hostage_word.text(s, { ...ctx, o: 2 })).toContain('to your son Titus');
    const ev = EVENTS.memoria_hostage_word;
    const y0 = you(s, 'numidia');
    let t = structuredClone(s);
    const d0 = player(t).dignitas;
    expect(ev.options[0].hint!(t, ctx)).toBe(`Dignitas +2; the Numidians: their regard for you −5 (${num(y0)} → ${num(Math.max(-100, y0 - 5))})`);
    ev.options[0].effect(t, ctx);
    expect(player(t).dignitas).toBe(d0 + HOSTAGE_WORD.senateDignitas);
    expect(you(t, 'numidia')).toBe(Math.max(-100, y0 + HOSTAGE_WORD.senateRegard));
    t = structuredClone(s);
    ev.options[1].effect(t, ctx);
    expect(player(t).dignitas).toBe(Math.max(0, d0 + HOSTAGE_WORD.answerDignitas));
    expect(you(t, 'numidia')).toBe(Math.min(100, y0 + HOSTAGE_WORD.answerRegard));
    t = structuredClone(s);
    ev.options[2].effect(t, ctx);
    expect(you(t, 'numidia')).toBe(y0);
    expect(player(t).dignitas).toBe(d0);
  });

  it('the message is for the man who raised him: his heir does not get it', () => {
    const s = game();
    EVENTS.hostage_turns.options[0].effect(s, boy);
    s.player.generation++;
    s.stats.monthsPlayed += 40;
    memoriaMonthly(s);
    expect(s.pending.length).toBe(0);
    expect(s.sflags.memHostage).toBeUndefined();
  });
});

describe('R411: a king remembers your father', () => {
  const house = () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 9, scenario: 'catiline' });
    s.pending = [];
    const father = player(s);
    father.birthYear = s.year - 50;
    const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 22, nomen: father.nomen, praenomen: 'Lucius', faction: 'moderates', fatherId: s.playerId });
    father.childrenIds.push(son.id);
    for (const f of Object.values(s.foreign ?? {})) delete f.friend;
    return { s, father, son };
  };

  it('each standing friend writes to the heir in his first months, the inherited tie first, at most two', () => {
    const { s, father, son } = house();
    s.sflags.tieAbroad = 'deiotarus'; // the Galatians, an old house's tie
    const p = foreignOf(s, 'parthia'); p.you = 60; p.friend = 'Monaeses';
    const g = foreignOf(s, 'galatians'); g.you = 40; g.friend = 'Adiatorix';
    const n = foreignOf(s, 'numidia'); n.you = 20; n.friend = 'Nabdalsa';
    memoriaMonthly(s); // it sees the head of the house
    playerDies(s, 'of a fever');
    expect(s.playerId).toBe(son.id);
    const list = s.sflags.memHeir!.split(',');
    expect(list.length).toBe(2);
    expect(list[0]).toBe('galatians:20');
    expect(s.sflags.memHeirOf).toBe(father.id);
    s.player.money = 2_000;
    const seen: { at: number; ev: string; ctx: Ctx }[] = [];
    const start = s.stats.monthsPlayed;
    for (let i = 0; i < 20; i++) {
      s.stats.monthsPlayed++;
      memoriaMonthly(s);
      while (s.pending.length) { const q = s.pending.shift()!; seen.push({ at: s.stats.monthsPlayed - start, ev: q.eventId, ctx: q.ctx as Ctx }); }
    }
    const letters = seen.filter((x) => x.ev === 'memoria_heir');
    expect(letters.length).toBe(2);
    expect(letters[0].ctx.pid).toBe('galatians');
    expect(letters[0].ctx.kind).toBe('old');
    expect(letters[0].at).toBeGreaterThanOrEqual(2);
    expect(letters[1].at - letters[0].at).toBeGreaterThanOrEqual(3);
    expect(letters[1].ctx.pid).not.toBe('galatians');
    const first = letters[0].ctx;
    const text = EVENTS.memoria_heir.text(s, first);
    expect(text).toContain(`${father.praenomen} ${father.nomen}`);
    expect(EVENTS.memoria_heir.text(s, { ...first, o: 1 })).toContain(`your father, ${father.praenomen} ${father.nomen}`);
    expect(EVENTS.memoria_heir.text(s, { ...first, o: 0 })).toContain(`to the son of ${father.praenomen} ${father.nomen}`);
    const ev = EVENTS.memoria_heir;
    // the gift wins back what the succession halved
    expect(you(s, 'galatians')).toBe(20);
    let t = structuredClone(s);
    const gift = tieGift(t);
    expect(ev.options[0].hint!(t, first)).toContain(`Costs ${gift.toLocaleString('en-US')} denarii`);
    expect(ev.options[0].hint!(t, first)).toContain('+20 (20 → 40)');
    ev.options[0].effect(t, first);
    expect(you(t, 'galatians')).toBe(40);
    expect(t.player.money).toBe(2_000 - gift);
    // a warm answer
    t = structuredClone(s);
    expect(ev.options[1].hint!(t, first)).toContain(`+${HEIR_WARM} (20 → ${20 + HEIR_WARM})`);
    ev.options[1].effect(t, first);
    expect(you(t, 'galatians')).toBe(20 + HEIR_WARM);
    // a lapsed bond: the friend is lost
    t = structuredClone(s);
    ev.options[2].effect(t, first);
    expect(foreignView(t, 'galatians')!.friend).toBeUndefined();
    expect(you(t, 'galatians')).toBe(20);
    expect(ev.valid!(t, first)).toBe(false);
    // a ward's guardian writes, but sends no gift
    t = structuredClone(s);
    t.sflags.ward = t.playerId;
    expect(ev.options[0].blocked!(t, first)).toBeTruthy();
    expect(ev.options[1].blocked).toBeUndefined();
    // a court that falls takes its letter with it
    t = structuredClone(s);
    foreignOf(t, 'galatians').gone = true;
    expect(ev.valid!(t, first)).toBe(false);
  });

  it('nothing comes to a house with no friend abroad, no king it raised and no hostage', () => {
    const { s } = house();
    delete s.sflags.tieAbroad;
    memoriaMonthly(s);
    playerDies(s, 'of a fever');
    expect(s.sflags.memHeir).toBeUndefined();
    abroadSuccession(s);
    expect(s.sflags.memHeir).toBeUndefined();
    s.pending = [];
    for (let i = 0; i < 48; i++) { s.stats.monthsPlayed++; memoriaMonthly(s); }
    expect(s.pending.length).toBe(0);
  });
});
