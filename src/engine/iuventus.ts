// A young man's years, between the toga and the Senate. Cicero asked the jury to forgive youth its loves ("let some
// allowance be made for that age", Pro Caelio 28); the poet Gallus loved the mime actress Cytheris and made her
// Lycoris in his elegies; the young Antony stood surety for his friend Curio's debts of six million sesterces, until
// Curio's father had him barred from the house (Cicero, Philippics 2.44-46).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import * as fx from './effects';
import { addOpinion, age, log, player, shortName } from './util';

export const GIFTS = 2000;
export const SURETY = 6000;
export const DEFAULT_ODDS = 0.5;
export const poemOdds = (s: GameState) => fx.checkChance(s, 'learning', 8);
const NAMES = ['Cytheris', 'Arbuscula', 'Dionysia', 'Origo', 'Volumnia'];

const youngFriend = (s: GameState): Person | undefined => {
  const fr = (s.player.friends ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && !p.exiled && p.gender === 'm');
  if (fr.length) return pick(s, fr);
  const pool = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && !p.hist && p.familyId !== s.playerFamilyId && Math.abs(age(s, p) - age(s, player(s))) <= 4);
  return pool.length ? pick(s, pool) : undefined;
};

export function iuventusMonthly(s: GameState): void {
  const pc = player(s); const a = age(s, pc);
  if (s.gameOver || pc.exiled) return;
  if (s.flags.suretyAt !== undefined && s.stats.monthsPlayed - s.flags.suretyAt >= 18) {
    delete s.flags.suretyAt; const who = s.people[s.sflags.suretyFor ?? '']; delete s.sflags.suretyFor;
    if (chance(s, DEFAULT_ODDS)) log(s, fx.join(`${who ? shortName(who) : 'Your friend'} cannot pay; the moneylenders come to you, as his surety`, fx.money(s, -SURETY)), 'bad');
    else log(s, `${who ? shortName(who) : 'Your friend'} pays his debts after all (his father died and left him enough). Your name comes off the bond.`, 'good');
  }
  if (s.pending.length || a < 16 || a > 24) return;
  if (!s.flags.youthLove && !pc.spouseId && a <= 21 && chance(s, 0.03)) { s.flags.youthLove = 1; s.pending.push({ eventId: 'youth_love', ctx: { name: pick(s, NAMES) } }); return; }
  if (!s.flags.youthSurety && a >= 17 && chance(s, 0.02)) {
    const f = youngFriend(s); if (!f) return;
    s.flags.youthSurety = 1; s.pending.push({ eventId: 'youth_surety', ctx: { pid: f.id } });
  }
}

const N = (c: Record<string, unknown>) => String(c.name);
const F = (s: GameState, c: Record<string, unknown>) => s.people[String(c.pid)];
const father = (s: GameState) => { const f = s.people[player(s).fatherId ?? '']; return f?.alive ? f : undefined; };
const EV: Record<string, EventDef> = {
  youth_love: {
    id: 'youth_love', image: '🎭', title: (_s, c) => N(c),
    text: (_s, c) => `${N(c)} dances in the mimes at the Floralia, a freedwoman with a laugh you can hear from the back of the theatre. Half the young men of Rome are in love with her. For a month, by some miracle, she has preferred you. Your friends are envious; your family has heard.`,
    options: [
      { label: 'Love her openly, and pay for it.', hint: () => `−${GIFTS.toLocaleString('en-US')} denarii in gifts; stress −10; dignitas −1 (the old men talk)`, blocked: (s) => (s.player.money < GIFTS ? `You need ${GIFTS.toLocaleString('en-US')} denarii` : null),
        effect: (s, c) => fx.join(`A summer of suppers, litters and a villa at Baiae with ${N(c)}`, fx.money(s, -GIFTS), fx.stress(s, -10), fx.dignitas(s, -1)) },
      { label: 'Write her poems instead of buying her pearls.', hint: (s) => `Learning check ${Math.round(poemOdds(s) * 100)}%: your elegies are copied all over Rome (popularity +2, learning +1); otherwise she laughs at them (stress +3)`,
        effect: (s, c) => (chance(s, poemOdds(s)) ? fx.join(`Your elegies to "${N(c)}" are sung at dinner parties all over the city`, fx.popularity(s, 2), fx.improve(s, 'learning')) : fx.join(`${N(c)} reads your verses aloud to her friends, doing your voice`, fx.stress(s, 3))) },
      { label: 'End it, as your family wishes.', hint: (s) => `Stress +6${father(s) ? `; ${shortName(father(s)!)} +10` : ''}; dignitas +1`,
        effect: (s, c) => { const f = father(s); if (f) addOpinion(f, 10, 'He ended it with the actress'); return fx.join(`You do not go to see ${N(c)} dance again`, fx.stress(s, 6), f ? `${shortName(f)} +10` : '', fx.dignitas(s, 1)); } },
    ],
  },
  youth_surety: {
    id: 'youth_surety', image: '🎲', title: (s, c) => `${shortName(F(s, c))} needs a surety`,
    valid: (s, c) => !!F(s, c)?.alive,
    text: (s, c) => `${shortName(F(s, c))} owes the moneylenders on the Sacred Way more than his father knows: dice, a racehorse, a girl, a dinner that got out of hand. They will extend it if a friend of good family puts his name to the bond as surety. He asks you, with the charm that got him into debt in the first place.`,
    options: [
      { label: 'Put your name to the bond.', hint: (s, c) => `${shortName(F(s, c))} +15 now; in 18 months, ${Math.round(DEFAULT_ODDS * 100)}% he defaults and you pay ${SURETY.toLocaleString('en-US')} denarii`,
        effect: (s, c) => { const f = F(s, c); addOpinion(f, 15, 'He stood surety for me'); s.flags.suretyAt = s.stats.monthsPlayed; s.sflags.suretyFor = f.id; return fx.join(`You sign. ${shortName(f)} embraces you and goes straight back to the dice`, `${shortName(f)} +15`); } },
      { label: 'Refuse him.', hint: (s, c) => `${shortName(F(s, c))} −15`, effect: (s, c) => { addOpinion(F(s, c), -15, 'He would not stand surety for me'); return `${shortName(F(s, c))} laughs it off, and does not ask you to dinner again (−15).`; } },
      { label: 'Tell his father.', hint: (s, c) => `${shortName(F(s, c))} −30; dignitas +1 (the old men approve)`, effect: (s, c) => { addOpinion(F(s, c), -30, 'He told my father'); return fx.join(`His father pays the debts and bars the door to his son's friends, including you`, `${shortName(F(s, c))} −30`, fx.dignitas(s, 1)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
