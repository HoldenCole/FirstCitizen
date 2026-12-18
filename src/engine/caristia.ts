// The Caristia. On 22 February, the day after the days of the dead, the living kin dined together, set out food for the
// household Lares, and made up their quarrels: "let the cruel brother, the mother who hates her children, stay away"
// (Ovid, Fasti 2.617–638); Valerius Maximus says a kinsman who was quarrelling with the family did not come (2.1.8).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { addOpinion, age, player, shortName } from './util';
import { isWard } from './childState';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const GIFT = 500;
export const peaceChance = (s: GameState) => fx.checkChance(s, 'oratory', 6);

/** The kinsman of your own house who is most at odds with you. */
export const estranged = (s: GameState): Person | undefined =>
  Object.values(s.people).filter((p) => p.alive && !p.exiled && p.id !== s.playerId && p.familyId === s.playerFamilyId && age(s, p) >= 16 && p.opinion < -5)
    .sort((a, b) => a.opinion - b.opinion)[0];

export function caristiaMonthly(s: GameState): void {
  const pc = player(s);
  if (s.month !== 1 || s.year >= 390 || s.gameOver || pc.exiled || !s.player.inRome || s.pending.length || isWard(s) || age(s, pc) < 18) return;
  if (s.year - (s.flags.caristiaAt ?? -9999) < 3) return;
  const k = estranged(s);
  if (!k) return;
  s.flags.caristiaAt = s.year;
  s.pending.push({ eventId: 'caristia', ctx: { kid: k.id } });
}

const EV: Record<string, EventDef> = {
  caristia: {
    id: 'caristia', image: '🍞', title: () => 'The feast of kin',
    valid: (s, c) => !!s.people[String(c.kid)]?.alive,
    text: (s, c) => { const k = s.people[String(c.kid)]; const he = k.gender === 'f' ? 'she' : 'he'; return `The days of the dead are over, and tomorrow is the Caristia, when the whole family eats together, sets out cakes for the household gods, and makes up its quarrels. Whoever is still quarrelling stays away.\n\n${shortName(k)} has not said whether ${he} is coming. The whole family is waiting to see what you do.`; },
    options: [
      { label: 'Go to see them first, with a gift.', labelFn: (s, c) => `Go to see ${shortName(s.people[String(c.kid)])} first, with a gift.`, hint: () => `−${GIFT}; their opinion +15, for certain`,
        blocked: (s) => (s.player.money < GIFT ? 'Not enough money' : null),
        effect: (s, c) => { const k = s.people[String(c.kid)]; addOpinion(k, 15, 'you came to make peace before the Caristia'); return fx.join(`You go yourself, the day before, with a jar of good wine. It is very awkward for a quarter of an hour, and then it is not.`, fx.money(s, -GIFT), `${shortName(k)}'s opinion +15`); } },
      { label: 'Invite them, and settle it at the table.', hint: (s) => `Oratory check ${pct(peaceChance(s))}: peace (their opinion +20, stress −3); otherwise the old quarrel at dinner, in front of everyone (their opinion −10, stress +4)`,
        effect: (s, c) => {
          const k = s.people[String(c.kid)];
          if (chance(s, peaceChance(s))) { addOpinion(k, 20, 'you made peace at the Caristia'); return fx.join('Over the cakes you find the right words, and the family drinks to the two of you.', `${shortName(k)}'s opinion +20`, fx.stress(s, -3)); }
          addOpinion(k, -10, 'the Caristia went wrong');
          return fx.join('The quarrel starts again over the second course, louder, and the children are sent out.', `${shortName(k)}'s opinion −10`, fx.stress(s, 4));
        } },
      { label: 'Let their couch stand empty.', hint: () => 'Their opinion −10; the family takes your side, or pretends to',
        effect: (s, c) => { const k = s.people[String(c.kid)]; addOpinion(k, -10, 'you left their couch empty at the Caristia'); return fx.join('The couch stays empty all evening. Nobody mentions it, which is how everyone knows.', `${shortName(k)}'s opinion −10`); } },
    ],
  },
};
Object.assign(EVENTS, EV);
