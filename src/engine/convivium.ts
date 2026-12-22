// The dinner party as a scene. After the guests recline, the host decides: who has the place of honour on the
// middle couch, whether to put two enemies within reach of each other and let the wine work, or to keep the cups
// full and listen. Secrets slip out at Roman dinners; so do fists.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { chance, clamp, pick } from './rng';
import { addOpinion, addRelation, gentes, player, shortName, stat } from './util';
import { rivals } from './rivalState';
import { houseManInRome } from './presence';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const listenChance = (s: GameState) => clamp(0.3 + stat(player(s), 'intrigue') * 0.035, 0.1, 0.9);
export const reconcileChance = (s: GameState) => clamp(0.35 + stat(player(s), 'oratory') * 0.02 + (player(s).traits.includes('charismatic') ? 0.1 : 0), 0.1, 0.85);
/** the man of a house who comes to dinner: the first of it who is in Rome (engine/presence.ts) */
const guest = (s: GameState, famId: string): Person | undefined => houseManInRome(s, String(famId));

// every banquet now opens the scene at the table
const banquet = ACTIONS.find((a) => a.id === 'banquet');
if (banquet) {
  const run = banquet.run;
  banquet.run = (s, fid) => {
    const out = run(s, fid);
    if (fid && guest(s, fid) && !s.pending.some((e) => e.eventId === 'convivium')) {
      // the second guest: a rival of yours if you have one (enemies at one table), otherwise another great house
      const rv = rivals(s).find((r) => r.famId !== fid && guest(s, r.famId));
      const others = Object.values(s.families).filter((f) => !f.isPlayer && f.id !== fid && guest(s, f.id)).sort((a, b) => b.prestige - a.prestige).slice(0, 6);
      const second = rv?.famId ?? (others.length ? pick(s, others).id : undefined);
      if (second) s.pending.push({ eventId: 'convivium', ctx: { fam: fid, second, rival: rv ? 1 : 0 } });
    }
    return out;
  };
}

const EV: Record<string, EventDef> = {
  convivium: {
    id: 'convivium', image: '🍷', title: () => 'At Table',
    valid: (s, c) => !!guest(s, String(c.fam)) && !!guest(s, String(c.second)),
    text: (s, c) => {
      const g = guest(s, String(c.fam))!; const h = guest(s, String(c.second))!;
      return `Nine guests on three couches, as is proper. ${shortName(g)} of the ${gentes(s.families[g.familyId].nomen)} is your guest of honour. ${shortName(h)} of the ${gentes(s.families[h.familyId].nomen)} came too${Number(c.rival) ? ', and his house is your enemy' : ''}; both men glance at the empty place of honour on the middle couch. The slaves bring the first wine.`;
    },
    options: [
      { label: 'Give the place of honour to your guest of honour.', labelFn: (s, c) => `Give the place of honour to ${shortName(guest(s, String(c.fam))!)}.`, hint: () => 'His house +5 more; the other man feels the slight (opinion −5)',
        effect: (s, c) => { const g = guest(s, String(c.fam))!; const h = guest(s, String(c.second))!; addRelation(s, g.familyId, 5); addOpinion(h, -5, 'You seated him below another'); return `${shortName(g)} takes the consular place, pleased. ${shortName(h)} smiles with his mouth only.`; } },
      { label: 'Seat the two men side by side, and let the wine work.', hint: (s) => `Your charm decides it: ${pct(reconcileChance(s))} they part as friends of your house (both houses +8; a rival's plan is set back 25%). Otherwise they quarrel: both houses −5, dignitas −3`,
        effect: (s, c) => {
          const g = guest(s, String(c.fam))!; const h = guest(s, String(c.second))!;
          if (chance(s, reconcileChance(s))) {
            addRelation(s, g.familyId, 8); addRelation(s, h.familyId, 8);
            const r = rivals(s).find((x) => x.famId === h.familyId); if (r) r.progress = Math.max(0, r.progress - 25);
            return `By the third cup they are telling each other war stories. ${shortName(h)} leaves with his arm around your shoulder${r ? ', and his plan against you loses its urgency' : ''}.`;
          }
          addRelation(s, g.familyId, -5); addRelation(s, h.familyId, -5);
          return fx.join(`An old insult comes up with the fish course. Cups are thrown; ${shortName(h)} storms out. All Rome hears of it by morning`, fx.dignitas(s, -3));
        } },
      { label: 'Keep the cups full, and listen.', hint: (s) => `Your intrigue decides it: ${pct(listenChance(s))} a secret slips (a rival's plan set back 35%, or influence +6). Otherwise nothing but bad poetry (stress −2)`,
        effect: (s) => {
          if (!chance(s, listenChance(s))) return fx.join('You hear a great deal about racehorses and nothing of use', fx.stress(s, -2));
          const r = rivals(s)[0];
          if (r) { r.progress = Math.max(0, r.progress - 35); return `A guest who drank too much lets slip what the ${gentes(s.families[r.famId].nomen)} are planning, and who is helping them. You know where to push now (their plan set back 35%).`; }
          return fx.join('A drunk senator tells you which way the consul will vote next week, and why', fx.influence(s, 6));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
