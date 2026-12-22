// The Caristia. On 22 February, the day after the days of the dead, the living kin dined together, set out food for the
// household Lares, and made up their quarrels: "let the cruel brother, the mother who hates her children, stay away"
// (Ovid, Fasti 2.617–638); Valerius Maximus says a kinsman who was quarrelling with the family did not come (2.1.8).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { addOpinion, age, player, shortName } from './util';
import { isWard } from './childState';
import { relationLabel } from './family';
import { isChristian } from './religionState';
import { christianStatus } from './faithState';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const GIFT = 500;
export const peaceChance = (s: GameState) => fx.checkChance(s, 'oratory', 6);

/** Your wife, and the children who have no household of their own yet, eat at your table every day: nobody asks if they will come. */
const underYourRoof = (s: GameState, p: Person): boolean => {
  const pc = player(s);
  if (p.id === pc.spouseId) return true;
  return pc.childrenIds.includes(p.id) && !p.spouseId && age(s, p) < 25;
};
/** The kinsman of your own house who is most at odds with you. */
export const estranged = (s: GameState): Person | undefined =>
  Object.values(s.people).filter((p) => p.alive && !p.exiled && p.id !== s.playerId && p.familyId === s.playerFamilyId && age(s, p) >= 16 && p.opinion < -5 && !underYourRoof(s, p))
    .sort((a, b) => a.opinion - b.opinion)[0];

/** Years between feasts that come to a scene: a new estrangement after GAP_NEW, the same kinsman again after GAP_SAME. */
export const GAP_NEW = 3;
export const GAP_SAME = 6;
/** How the last feast with him ended, kept in flags.caristiaEnd for the next time he stays away. */
const END = { empty: 0, quarrel: -1, peace: 1, gift: 2 } as const;

type Opening = { ok: (s: GameState, k: Person, again: boolean) => boolean; text: (s: GameState, k: Person, c: Record<string, string | number>) => string };
const he = (k: Person) => (k.gender === 'f' ? 'she' : 'he');
const his = (k: Person) => (k.gender === 'f' ? 'her' : 'his');
const FEAST = 'the Caristia, when the whole family eats together, sets out cakes for the household gods, and makes up its quarrels';
/** The ways the feast can open, chosen when it is queued (never the way it opened last time while another fits). */
export const OPENINGS: Opening[] = [
  { ok: () => true,
    text: (_s, k) => `The days of the dead are over, and tomorrow is ${FEAST}. Whoever is still quarrelling stays away.\n\n${shortName(k)} has not said whether ${he(k)} is coming. The whole family is waiting to see what you do.` },
  { ok: (s, _k, again) => again && (s.flags.caristiaEnd ?? END.empty) > 0,
    text: (_s, k, c) => `${c.yrs} years ago you made peace with ${shortName(k)} at the Caristia, and for a while it held. It has worn through since: ${he(k)} crosses the street when ${he(k)} sees your litter. Tomorrow is ${FEAST}, and the family remembers that the last peace was your doing.` },
  { ok: (s, _k, again) => again && (s.flags.caristiaEnd ?? END.empty) <= 0,
    text: (s, k, c) => `${c.yrs} years ago ${(s.flags.caristiaEnd ?? END.empty) === END.quarrel ? `the Caristia ended with ${shortName(k)} shouting across the table and the children sent out` : `you let ${shortName(k)}'s couch stand empty at the Caristia`}, and nothing has mended since. Tomorrow is ${FEAST}, and everyone is watching to see whether you will try a second time.` },
  { ok: (s, k) => player(s).childrenIds.includes(k.id),
    text: (s, k) => { const pc = player(s); const wife = pc.spouseId ? s.people[pc.spouseId] : undefined; const rel = relationLabel(s, k);
      return `Your ${rel} ${shortName(k)} has not eaten at your table since the autumn. Tomorrow is ${FEAST}, and a ${rel} who stays away from it shames ${his(k)} father before the whole house.${wife?.alive && wife.id === k.motherId ? ' Your wife says a father loses nothing by going first.' : ''}`; } },
  { ok: (s, k) => s.year >= 8 && k.birthYear <= player(s).birthYear - 10,
    text: (s, k) => `Ovid says the Caristia is no place for "the cruel brother, or the mother who hates her children". Your ${relationLabel(s, k)} ${shortName(k)} has not said whether ${he(k)} will come tomorrow, when the family dines together and makes up its quarrels; at ${his(k)} age ${he(k)} does not expect to be the one who goes first.` },
  { ok: (s) => s.year >= 336 && (isChristian(s) || christianStatus(s) >= 3),
    text: (_s, k) => `The bishops preach that the Caristia is a pagan feast and the cakes set out for the household gods are food for demons, and the Church keeps the feast of Peter's chair on the same day. But the families of Rome still dine together on 22 February and make up their quarrels, and yours is no different. ${shortName(k)} has not said whether ${he(k)} is coming.` },
];

export function caristiaMonthly(s: GameState): void {
  const pc = player(s);
  if (s.month !== 1 || s.year >= 390 || s.gameOver || pc.exiled || !s.player.inRome || s.pending.length || isWard(s) || age(s, pc) < 18) return;
  const k = estranged(s);
  if (!k) return;
  const again = s.sflags.caristiaKid === k.id;
  const last = s.flags.caristiaAt ?? -9999;
  if (s.year - last < (again ? GAP_SAME : GAP_NEW)) return;
  const fit = OPENINGS.map((o, i) => (o.ok(s, k, again) ? i : -1)).filter((i) => i >= 0);
  const fresh = fit.filter((i) => i !== s.flags.caristiaOp);
  // an opening that tells what is at stake (the same quarrel again, a child, an elder) before the plain one
  const told = fresh.filter((i) => i > 0);
  const op = pick(s, told.length ? told : fresh.length ? fresh : fit);
  s.flags.caristiaAt = s.year;
  s.flags.caristiaOp = op;
  s.sflags.caristiaKid = k.id;
  s.pending.push({ eventId: 'caristia', ctx: { kid: k.id, op, yrs: s.year - last } });
}

const EV: Record<string, EventDef> = {
  caristia: {
    id: 'caristia', image: '🍞', title: () => 'The feast of kin',
    valid: (s, c) => !!s.people[String(c.kid)]?.alive,
    text: (s, c) => OPENINGS[Number(c.op ?? 0)]?.text(s, s.people[String(c.kid)], c) ?? OPENINGS[0].text(s, s.people[String(c.kid)], c),
    options: [
      { label: 'Go to see them first, with a gift.', labelFn: (s, c) => `Go to see ${shortName(s.people[String(c.kid)])} first, with a gift.`, hint: () => `−${GIFT}; their opinion +15, for certain`,
        blocked: (s) => (s.player.money < GIFT ? 'Not enough money' : null),
        effect: (s, c) => { const k = s.people[String(c.kid)]; addOpinion(k, 15, 'you came to make peace before the Caristia'); s.flags.caristiaEnd = END.gift; return fx.join(`You go yourself, the day before, with a jar of good wine. It is very awkward for a quarter of an hour, and then it is not.`, fx.money(s, -GIFT), `${shortName(k)}'s opinion +15`); } },
      { label: 'Invite them, and settle it at the table.', hint: (s) => `Oratory check ${pct(peaceChance(s))}: peace (their opinion +20, stress −3); otherwise the old quarrel at dinner, in front of everyone (their opinion −10, stress +4)`,
        effect: (s, c) => {
          const k = s.people[String(c.kid)];
          if (chance(s, peaceChance(s))) { s.flags.caristiaEnd = END.peace; addOpinion(k, 20, 'you made peace at the Caristia'); return fx.join('Over the cakes you find the right words, and the family drinks to the two of you.', `${shortName(k)}'s opinion +20`, fx.stress(s, -3)); }
          s.flags.caristiaEnd = END.quarrel;
          addOpinion(k, -10, 'the Caristia went wrong');
          return fx.join('The quarrel starts again over the second course, louder, and the children are sent out.', `${shortName(k)}'s opinion −10`, fx.stress(s, 4));
        } },
      { label: 'Let their couch stand empty.', hint: () => 'Their opinion −10; the family takes your side, or pretends to',
        effect: (s, c) => { const k = s.people[String(c.kid)]; s.flags.caristiaEnd = END.empty; addOpinion(k, -10, 'you left their couch empty at the Caristia'); return fx.join('The couch stays empty all evening. Nobody mentions it, which is how everyone knows.', `${shortName(k)}'s opinion −10`); } },
    ],
  },
};
Object.assign(EVENTS, EV);
