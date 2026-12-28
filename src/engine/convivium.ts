// The dinner party as a scene. After the guests recline, the host decides: who has the place of honour on the
// middle couch, whether to put two enemies within reach of each other and let the wine work, or to keep the cups
// full and listen. Secrets slip out at Roman dinners; so do fists.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { chance, clamp, pick } from './rng';
import { addOpinion, addRelation, gentes, player, shortName, stat, wearsPurple } from './util';
import { rivals } from './rivalState';
import { houseManInRome } from './presence';
import { gainText, secondCourse, tableNames, tableScene, takeGain } from './sermo';
import { hasAtrium } from './house';
import { tell, type Line } from './told';
import { wifeOf } from './wife';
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
      // (the same man does not lie on the second couch at two dinners running: a rival did, at every one of them)
      const last = s.sflags.dinedLast, foes = rivals(s).map((r) => r.famId);
      const rv = rivals(s).find((r) => r.famId !== fid && r.famId !== last && guest(s, r.famId) && !wearsPurple(s, guest(s, r.famId)!));
      // (the man on the throne is not placed beside another to see what the wine will do)
      const others = Object.values(s.families).filter((f) => !f.isPlayer && f.id !== fid && f.id !== last && !foes.includes(f.id) && !!guest(s, f.id) && !wearsPurple(s, guest(s, f.id)!)).sort((a, b) => b.prestige - a.prestige).slice(0, 6);
      const second = rv?.famId ?? (others.length ? pick(s, others).id : undefined);
      if (second) { s.sflags.dinedLast = second; s.pending.push({ eventId: 'convivium', ctx: { fam: fid, second, rival: rv ? 1 : 0 } }); } else delete s.sflags.dinedLast;
    }
    return out;
  };
}

// ——— how the evening may go, so that two dinners are not told in the same words ———
const SEATED: Line[] = [
  'HE takes the consular place, pleased. OTHER smiles with his mouth only.',
  'HE makes a small show of refusing, and is there before you can ask again. OTHER lets a slave take off his sandals, and says nothing for the whole of the first course.',
  'HE settles himself on the cushion as if it had been made for him. OTHER remarks that he has always preferred the lower place: one sees more from it.',
  'HE is given the place, and nobody in the room fails to see it. OTHER asks to have his cup changed, and then to have it changed again.',
];
const FRIENDS: Line[] = [
  'By the third cup they are telling each other war stories. OTHER leaves with his arm around your shoulder',
  'It begins with the weather. Then it turns out that they had the same bad schoolmaster, and after that nobody else can get a word in. OTHER leaves last, and singing',
  'They do not speak until the fruit. Then HE laughs at something OTHER has said to the slave, and it is over, whatever it was. They go down the street together behind one torch',
  'You put the one good dish where both must reach for it. They have to help each other. By the time it is empty OTHER has asked HE to his farm',
];
const QUARREL: Line[] = [
  'An old insult comes up with the fish course. Cups are thrown; OTHER storms out. All Rome hears of it by morning',
  'HE says something about a lawsuit, quite pleasantly. OTHER answers it, not pleasantly at all. They are both on their feet before the wine is mixed, and both gone before it is poured. All Rome hears of it by morning',
  'It is about a boundary, or about a grandfather: by the time you have understood which, OTHER has called for his shoes. The porter hears it all, and by morning so has the city',
  'They are so polite to each other that the other guests stop eating to listen. Then OTHER is polite about the wife of HE. The dinner ends there, and is talked of for a month',
];
const NOTHING: Line[] = [
  'You hear a great deal about racehorses and nothing of use',
  'You hear about a lawsuit, from the side that lost it, twice',
  'Somebody recites. When he has finished, he says that there is a second book',
  'The talk is of gout, and what is good for it. Nothing is good for it',
  'They praise your cook, your couches and your health, and you see that each of them is listening as hard as you are',
];
const PLAN: Line[] = [
  'A guest who drank too much lets slip what the RIVAL are planning, and who is helping them. You know where to push now',
  'Two men at the lowest end are arguing in whispers about what the RIVAL owe one of them, and for what. You have only to go on admiring the ceiling',
  'A cousin of the RIVAL says that he must not say it, and then says it to the man beside him, who is deaf. You are not',
];
const VOTE: Line[] = [
  'A drunk senator tells you which way the consul will vote next week, and why',
  'Somebody\'s secretary, who was only asked to make up the number, knows who wrote whose speech. He is proud of it',
  'You learn from the oysters who has paid for them: not your oysters, last week\'s, at another house. It explains three votes',
];
const say = (s: GameState, key: string, list: Line[], he?: Person, other?: Person, rival = ''): string =>
  tell(s, key, list).replace(/\bHE\b/g, he ? shortName(he) : '').replace(/\bOTHER\b/g, other ? shortName(other) : '').replace(/\bRIVAL\b/g, rival);

type Ctx = Record<string, string | number>;
const both = (s: GameState, c: Ctx): [Person, Person] => [guest(s, String(c.fam))!, guest(s, String(c.second))!];
/** The seating is done, and the evening goes on: the second course, in the same window, if somebody has something to say. */
function goOn(s: GameState, c: Ctx, out: string): string {
  const [g, h] = [guest(s, String(c.fam)), guest(s, String(c.second))];
  // (nobody whispers in Caesar's ear, or puts his steward's troubles before him)
  const i = g && h && !wearsPurple(s, g) ? secondCourse(s, g) : -1;
  if (i >= 0) {
    const w = tableScene(i)!.by === 'wife' ? wifeOf(s)?.id : undefined;
    s.pending.unshift({ eventId: 'convivium', ctx: { ...c, turn: 2, scene: i, out: fx.tidy(out).replace(/([^.!?])$/, '$1.'), ...(w ? { lady: w } : {}) } });
  }
  return out;
}
const onNow = (c: Ctx) => Number(c.turn) === 2;
const later = (s: GameState, c: Ctx, n: number) => { const [g, h] = both(s, c); return tableScene(Number(c.scene))!.ans(tableNames(s, g, h))[n]; };
function tableAnswer(s: GameState, c: Ctx, n: number): string {
  const [g, h] = both(s, c);
  const [, he, gain] = later(s, c, n);
  return `${he}\n\n${takeGain(s, gain, g, h)}.`;
}
/** One option of the seating, which becomes an answer when the second course is in. */
const option = (n: number, first: EventDef['options'][number]): EventDef['options'][number] => ({
  label: first.label,
  labelFn: (s, c) => (onNow(c) ? later(s, c, n)[0] : first.labelFn?.(s, c) ?? first.label),
  hint: (s, c) => (onNow(c) ? gainText(later(s, c, n)[2]) : first.hint!(s, c)),
  blocked: (s, c) => (onNow(c) && s.player.money < -(later(s, c, n)[2].money ?? 0) ? 'You have not the money.' : null),
  effect: (s, c) => (onNow(c) ? tableAnswer(s, c, n) : goOn(s, c, first.effect(s, c))),
});

const EV: Record<string, EventDef> = {
  convivium: {
    id: 'convivium', image: '🍷', goesOn: true, title: () => 'At Table',
    valid: (s, c) => !!guest(s, String(c.fam)) && !!guest(s, String(c.second)) && (!onNow(c) || !!tableScene(Number(c.scene))),
    text: (s, c) => {
      const [g, h] = both(s, c);
      if (onNow(c)) return `${c.out}\n\n${tableScene(Number(c.scene))!.open(tableNames(s, g, h))}`;
      return `${hasAtrium(s) ? '' : 'You have taken the upper room of a cookshop for the night, since yours would not hold them, and hired the lamps. '}${s.year >= 236 ? 'Seven guests on the one curved couch, as is the fashion.' : 'Nine guests on three couches, as is proper.'} ${shortName(g)} of the ${gentes(s.families[g.familyId].nomen)} is your guest of honour. ${shortName(h)} of the ${gentes(s.families[h.familyId].nomen)} came too${Number(c.rival) ? ', and his house is your enemy' : ''}; both men glance at the empty place of honour ${s.year >= 236 ? 'at the end of it' : 'on the middle couch'}. ${hasAtrium(s) ? 'The slaves bring' : 'The boy of the house brings'} the first wine.`;
    },
    options: [
      option(0, { label: 'Give the place of honour to your guest of honour.', labelFn: (s, c) => `Give the place of honour to ${shortName(guest(s, String(c.fam))!)}.`, hint: () => 'His house +5 more; the other man feels the slight (opinion −5)',
        effect: (s, c) => { const [g, h] = both(s, c); addRelation(s, g.familyId, 5); addOpinion(h, -5, 'You seated him below another'); return `${say(s, 'seated', SEATED, g, h)} The ${gentes(s.families[g.familyId].nomen)} +5, his own opinion −5.`; } }),
      option(1, { label: 'Seat the two men side by side, and let the wine work.', hint: (s) => `Your charm decides it: ${pct(reconcileChance(s))} they part as friends of your house (both houses +8; a rival's plan is set back 25%). Otherwise they quarrel: both houses −5, dignitas −3`,
        effect: (s, c) => {
          const [g, h] = both(s, c);
          if (chance(s, reconcileChance(s))) {
            addRelation(s, g.familyId, 8); addRelation(s, h.familyId, 8);
            const r = rivals(s).find((x) => x.famId === h.familyId); if (r) r.progress = Math.max(0, r.progress - 25);
            return `${say(s, 'friends', FRIENDS, g, h)}${r ? ', and his plan against you loses its urgency (set back 25%)' : ''}. Both houses +8.`;
          }
          addRelation(s, g.familyId, -5); addRelation(s, h.familyId, -5);
          return fx.join(`${say(s, 'quarrel', QUARREL, g, h)}: both houses −5`, fx.dignitas(s, -3));
        } }),
      option(2, { label: 'Keep the cups full, and listen.', hint: (s) => `Your intrigue decides it: ${pct(listenChance(s))} a secret slips (a rival's plan set back 35%, or influence +6). Otherwise you hear only bad poetry (stress −2)`,
        effect: (s) => {
          if (!chance(s, listenChance(s))) return fx.join(say(s, 'nothing', NOTHING), fx.stress(s, -2));
          const r = rivals(s)[0];
          if (r) { r.progress = Math.max(0, r.progress - 35); return `${say(s, 'plan', PLAN, undefined, undefined, gentes(s.families[r.famId].nomen))} (their plan set back 35%).`; }
          return fx.join(say(s, 'vote', VOTE), fx.influence(s, 6));
        } }),
    ],
  },
};
Object.assign(EVENTS, EV);
