// The price of the day (R559). A strong general's battles were won before they were fought (95% on every ground and every
// tactic), so on a day that is his whatever he does the crisis is not "will the line hold" but "whom do you spend to end it
// today": a young officer with a name and a father is holding the bad end of the field, and has sent for help. What he is
// worth against a finished war is the general's to say; the father writes to him afterwards.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { addOpinion, addRelation, age, fullName, player, shortName } from './util';
import { absMonth } from './courts';
import { chance, clamp, pick, rand } from './rng';
import { killPerson, playerDies } from './family';
import { battleStakes, type Conduct, type Tactic } from './military';
import { PROVINCES } from '../data/world';
import type { Ground } from '../data/warfare';
import { heirNote } from './heirNote';
import * as fx from './effects';
import { neededByHistory } from './historyLock';

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;
/** What engine/battle.ts lends this module (it cannot be imported from here without a cycle). */
export const field: { decide?: (s: GameState, extra: number, line: string, c: Conduct) => { won: boolean; text: string }; odds?: (s: GameState, extra: number) => number; foe?: (s: GameState) => string } = {};

const SAVE: Conduct = { spent: 2, pursuit: -8 };
const FINISH: Conduct = { pursuit: 8 };
const RIDE: Conduct = { loyalty: 6 };
const BACK: Conduct = { spent: 5, gloryMult: 0.5 };
const FINISH_FALLS = 0.6, RIDE_FALLS = 0.15, RIDE_WOUND = 0.3, RIDE_DEATH = 0.03, LEGION_SPENT = 25;

const his = (s: GameState, id: unknown): Person | undefined => { const p = s.people[String(id ?? '')]; return p?.alive ? p : undefined; };
/** Who will write about him: his father, or whoever is the oldest man left of his house. */
function elder(s: GameState, p: Person): Person | undefined {
  const f = p.fatherId ? s.people[p.fatherId] : undefined;
  if (f?.alive && f.id !== s.playerId) return f;
  return Object.values(s.people).filter((q) => q.alive && q.gender === 'm' && q.id !== p.id && q.id !== s.playerId && q.familyId === p.familyId && q.birthYear < p.birthYear - 14).sort((a, b) => a.birthYear - b.birthYear)[0];
}
const hisFather = (s: GameState, c: Ctx): boolean => s.people[String(c.p)]?.fatherId === c.e;
/** The young man at the bad end of the field: one of your staff, or a tribune of twenty-odd whose father you know. */
function youngMan(s: GameState): Person | undefined {
  const ok = (p?: Person): p is Person => !!p?.alive && p.gender === 'm' && !p.hist && p.id !== s.playerId && !p.exiled && !p.currentOffice && age(s, p) >= 18 && age(s, p) <= 34 && p.id !== s.sflags.priceMan && !!elder(s, p) && !neededByHistory(s, p);
  const staff = (s.player.command?.staff ?? []).map((id) => s.people[id]).filter(ok);
  if (staff.length && chance(s, 0.6)) return pick(s, staff);
  const young = Object.values(s.people).filter((p) => ok(p) && p.familyId !== s.playerFamilyId && !p.senator);
  return young.length ? pick(s, young) : staff[0];
}
/** The young man who is given the left of the line on a day that is played (engine/pugna.ts), and what became of him there: the
 *  same man, the same interval between two of them, and the same letter afterwards. */
export function priceMan(s: GameState): Person | undefined { return absMonth(s) < (s.flags.priceNext ?? -1e9) ? undefined : youngMan(s); }
export function priceDone(s: GameState, id: string, how: 'fell' | 'saved' | 'back'): string {
  const p = his(s, id), e = p && elder(s, p);
  if (!p || !e) return '';
  const c: Ctx = { p: p.id, e: e.id }, name = shortName(p);
  s.flags.priceNext = absMonth(s) + 9; s.sflags.priceMan = p.id;
  if (how === 'fell') { falls(s, c, ', killed holding the left of the line'); return `${name} is dead`; }
  after(s, c, how);
  if (how === 'back') { addOpinion(p, -15, 'You left him in the ring'); return `${name} came off without your help. (His opinion −15)`; }
  addOpinion(p, 30, 'You did not leave him there'); addRelation(s, p.familyId, 10);
  return `${name} is alive. (His opinion +30; his house +10)`;
}
/** At the crisis of a day already won: the scene of its price, if there is a man to pay it. True if it was queued. */
export function queuePrice(s: GameState): boolean {
  if (absMonth(s) < (s.flags.priceNext ?? -1e9) || !chance(s, 0.7)) return false; // never two days running
  const p = youngMan(s);
  if (!p) return false;
  s.flags.priceN = (s.flags.priceN ?? 0) + 1;
  s.flags.priceNext = absMonth(s) + 9;
  s.sflags.priceMan = p.id;
  s.pending.unshift({ eventId: 'battle_price', ctx: { p: p.id, e: elder(s, p)!.id, o: s.flags.priceN % OPENS.length } });
  return true;
}

const WHERE: Record<Ground, string> = { plain: 'the farm on the left', hills: 'the spur on the left', river: 'the lower ford', forest: 'the clearing on the left' };
const where = (s: GameState) => WHERE[(s.player.command?.battle?.ground as Ground) ?? 'plain'];
const legionOf = (s: GameState) => { const r = (s.player.command?.roster ?? []).filter((l) => !l.auxilia); return r[r.length - 1]; };
const OPENS: ((s: GameState, p: string, foe: string) => string)[] = [
  (s, p, foe) => `The centre is through. You can see their backs. Then a rider comes in from ${where(s)} with blood down one side of his horse, and it is not the horse's. ${p} is there, with what is left of ${legionName(s)}, and everything ${foe} have not lost is going over him. "He says he can give you an hour," says the rider. "He said to say it cheerfully."`,
  (s, p, foe) => `It is won; the men beside you have begun to say so. Only ${where(s)} has not heard. ${p} was put there this morning because it was the quiet end, and ${foe} have found that it is the only way out. That is his second messenger. You did not notice the first.`,
  (s, p, foe) => `You could end the war this afternoon. ${cap(foe)} are running for the road, and your reserve is standing in the shade with its shields still covered. And at ${where(s)} there is a standard that has not moved for an hour, with fewer men round it each time you look. ${p} is under it. His father asked you to keep him near you.`,
  (s, p, foe) => `"Sir," says the trumpeter, who is not supposed to speak. He is looking at ${where(s)}. ${p} has drawn ${legionName(s)} into a ring there, and ${foe} are all round it, and more of them are coming, because everywhere else they are beaten.`,
];
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const legionName = (s: GameState) => legionOf(s)?.name ?? 'his men';

function after(s: GameState, c: Ctx, how: 'fell' | 'saved' | 'back'): void {
  s.sflags.priceHow = `${how}|${c.p}|${c.e}`;
  s.flags.priceAt = absMonth(s) + 2;
}
function falls(s: GameState, c: Ctx, how: string): string {
  const p = his(s, c.p);
  if (!p) return '';
  const name = shortName(p);
  killPerson(s, p, how);
  after(s, c, 'fell');
  return name;
}
/** Lost after all: the ring at the bad end of the field is where a lost day ends. */
const lostToo = (s: GameState, c: Ctx, text: string): string => { const n = falls(s, c, ', killed in the ring where he had been told to stand'); return fx.join(text, n ? `${n} was still standing there when the line went. Nobody saw the end of it` : ''); };
const decide = (s: GameState, extra: number, line: string, c: Conduct) => field.decide!(s, extra, line, c);
const odds = (s: GameState, x: number) => pct(field.odds?.(s, x) ?? 0.95);
const gain = (s: GameState, c: Conduct) => { const g = battleStakes(s, (s.player.command?.battle?.tactic as Tactic) ?? 'steady', c).gain; return `the war +${g[0]}–${g[1]}`; };

const EV: Record<string, EventDef> = {
  battle_price: {
    id: 'battle_price', image: '🔥', title: () => 'The Price of the Day',
    valid: (s, c) => !!s.player.command?.battle?.tactic && !!his(s, c.p),
    text: (s, c) => { const p = his(s, c.p)!, e = his(s, c.e); return `${OPENS[Number(c.o) % OPENS.length](s, fullName(p), field.foe?.(s) ?? 'the enemy')}\n\nHe is ${age(s, p)}${e ? `, and of the house of ${shortName(e)}` : ''}. The day is yours (victory ${odds(s, 0)}, ${gain(s, {})}). What is left to settle is what you pay for it.`; },
    options: [
      { label: 'Send him the reserve.', hint: (s) => `He is brought off alive; the enemy gets away: ${gain(s, SAVE)}; every legion −${SAVE.spent} strength`, effect: (s, c) => {
        const p = his(s, c.p)!, r = decide(s, 0.07, 'The covers come off the shields, and the reserve goes left at a run. You watch the road, and what is getting away down it.', SAVE);
        if (!r.won) return lostToo(s, c, r.text);
        addOpinion(p, 25, 'You sent the reserve to him'); addRelation(s, p.familyId, 8); after(s, c, 'saved');
        return fx.join(r.text, `${shortName(p)} walks back in the middle of them, carrying somebody else's helmet. (His opinion +25; his house +8)`);
      } },
      { label: 'Finish it. Everything after the ones who are running.', hint: (s, c) => { const p = his(s, c.p); return `${pct(FINISH_FALLS)} ${p ? shortName(p) : 'he'} is dead when you get to him; ${gain(s, FINISH)}; ${legionName(s)} −${LEGION_SPENT} strength`; }, effect: (s, c) => {
        const p = his(s, c.p)!, n = shortName(p), r = decide(s, 0, 'You point at the road. Nobody asks about the left.', FINISH), l = legionOf(s);
        if (!r.won) return lostToo(s, c, r.text);
        if (l) l.strength = clamp(l.strength - LEGION_SPENT, 5, 100);
        const cost = l ? `(${l.name} −${LEGION_SPENT} strength)` : '';
        if (chance(s, FINISH_FALLS)) { falls(s, c, ', killed holding the end of the field while the battle was won elsewhere'); return fx.join(r.text, `You ride over at dusk. They have laid him straight, and somebody has found his boots. He gave you more than the hour. ${cost}`); }
        addOpinion(p, -15, 'You left him in the ring'); after(s, c, 'back');
        return fx.join(r.text, `You ride over at dusk. ${n} is sitting on a shield, alive, with eleven men. He gets up for you. He does not say anything. (His opinion −15) ${cost}`);
      } },
      { label: 'Go to him yourself, with whoever is near.', hint: (s, c) => { const p = his(s, c.p); return `${pct(1 - RIDE_FALLS)} you bring ${p ? shortName(p) : 'him'} off alive; ${pct(RIDE_WOUND)} a wound (health −15); ${pct(RIDE_DEATH)} you are killed${heirNote(s)}; dignitas +4, loyalty +${RIDE.loyalty}`; }, effect: (s, c) => {
        const p = his(s, c.p)!, n = shortName(p);
        if (chance(s, RIDE_DEATH)) { const r = decide(s, 0, 'You have your horse round before anyone can speak. Forty of them follow you.', RIDE); playerDies(s, 'riding to bring off a young officer who was cut off on the left'); return r.text; }
        const r = decide(s, 0, 'You have your horse round before anyone can speak. Forty of them follow you, and the trumpeter, who has no sword.', RIDE);
        const hurt = chance(s, RIDE_WOUND) ? fx.join('Something goes into your thigh that you do not feel until the evening', fx.health(s, -15), fx.addTrait(s, 'scarred')) : '';
        if (!r.won) return fx.join(lostToo(s, c, r.text), hurt);
        if (chance(s, RIDE_FALLS)) { falls(s, c, ', killed a little before his general reached him'); return fx.join(r.text, 'You are in time for the standard and for thirty of the men. You are not in time for him', hurt, fx.dignitas(s, 4)); }
        addOpinion(p, 40, 'You came for him yourself'); addRelation(s, p.familyId, 12); after(s, c, 'saved');
        return fx.join(r.text, `${n} looks up from behind a dead horse and says, "Oh, good." The whole left has that by nightfall. (His opinion +40; his house +12)`, hurt, fx.dignitas(s, 4));
      } },
      { label: 'Sound the recall for him, and let the left go.', hint: () => `He lives; half the glory; every legion −${BACK.spent} strength; his opinion −8`, effect: (s, c) => {
        const p = his(s, c.p)!, r = decide(s, 0, 'The recall goes up, twice, because the first time nobody on the left believes it.', BACK);
        if (!r.won) return lostToo(s, c, r.text);
        addOpinion(p, -8, 'You called him off the field'); after(s, c, 'back');
        return fx.join(r.text, `${shortName(p)} brings his men back in step, which was not necessary, and reports to you that he could have held. (His opinion −8)`);
      } },
    ],
  },
  price_letter: {
    id: 'price_letter', image: '✉', title: (s, c) => (c.how === 'saved' ? (hisFather(s, c) ? 'From a Father' : 'From the Oldest of His House') : c.how === 'fell' ? 'Two Questions' : 'What He Says of You'),
    valid: (s, c) => !!his(s, c.e) && (c.how === 'fell' || !!his(s, c.p)),
    text: (s, c) => {
      const e = fullName(his(s, c.e)!), n = s.people[String(c.p)] ? shortName(s.people[String(c.p)]) : 'him', w = String(c.w);
      if (c.how === 'fell') return `${e} has written to you himself; the hand goes downhill. They have told him that ${n} held ${w} until the evening. "I have two questions," he writes, "and you are the only man who can answer them. Did he know that nobody was coming? Did you?"`;
      if (c.how === 'saved') return `A letter from ${e}, and a small heavy box. ${n} has been home, he writes, and has eaten everything in the house. "He will not tell us what happened. He says, ask the general. ${hisFather(s, c) ? 'His mother has asked me' : 'The women have asked me'} to ask the general." The box has honey in it, packed in straw.`;
      return `${e} writes about the harvest, and a boundary, and then on the back of the last leaf about ${n}. "He tells the story very well. In the story you are a man on a hill a long way off. I would like to hear it from the hill."`;
    },
    options: [
      { label: 'Tell him all of it, as it was.', hint: (_s, c) => (c.how === 'fell' ? 'His house +10: it is the truth; stress +5' : c.how === 'saved' ? 'His house +8; dignitas +1' : 'His house +6; stress +2'), effect: (s, c) => {
        const e = his(s, c.e)!;
        if (c.how === 'fell') { addRelation(s, e.familyId, 10); addOpinion(e, 15, 'You told him how his boy died'); return fx.join('You write "Yes", and then you write it again. It is the shortest letter you have ever sent to a man of his rank. He keeps it, somebody tells you years later, with the boots. (His house +10)', fx.stress(s, 5)); }
        if (c.how === 'saved') { addRelation(s, e.familyId, 8); return fx.join('It takes four pages. You leave out the trumpeter, and then put him in again. (His house +8)', fx.dignitas(s, 1)); }
        addRelation(s, e.familyId, 6);
        return fx.join('You write what could be seen from the hill, and what could not, and what you decided in between. He writes back one line: "Thank you. I have stopped him telling it." (His house +6)', fx.stress(s, 2));
      } },
      { label: 'Praise the young man, and leave yourself out of it.', hint: (_s, c) => (c.how === 'fell' ? 'His house +3; he will know that you did not answer' : 'His house +4; his opinion +8'), effect: (s, c) => {
        const e = his(s, c.e)!, p = his(s, c.p);
        if (c.how === 'fell') { addRelation(s, e.familyId, 3); return 'You write two pages about courage. You read them over, and find neither of his questions in them, and seal them. (His house +3)'; }
        addRelation(s, e.familyId, 4); if (p) addOpinion(p, 8, 'You praised him to his father');
        return 'You write that he stood where he was put, and that you have known consuls who could not. It is read aloud at dinner, in front of him, which he bears. (His house +4; his opinion +8)';
      } },
      { label: 'Say that no messenger ever reached you.', hidden: (_s, c) => c.how !== 'fell', blocked: (_s, c) => (c.how === 'fell' ? null : 'There is nothing to hide.'),
        hint: () => '65%: his house +6; otherwise a rider who lived tells him, and his house −30, dignitas −4', effect: (s, c) => {
          const e = his(s, c.e)!;
          if (rand(s) < 0.35) { addRelation(s, e.familyId, -30); addOpinion(e, -40, 'You lied to him about his boy'); return fx.join('He thanks you. A month later he meets a man with one arm at the baths, who had been a very good rider. (His house −30)', fx.dignitas(s, -4)); }
          addRelation(s, e.familyId, 6);
          return 'He thanks you. He says it is a comfort to know that it was nobody\'s doing. (His house +6)';
        } },
    ],
  },
};
Object.assign(EVENTS, EV);

/** The letter, two months after the day. */
export function priceMonthly(s: GameState): void {
  if (s.flags.priceAt === undefined || absMonth(s) < s.flags.priceAt || s.gameOver) return;
  const [how, p, e] = (s.sflags.priceHow ?? '').split('|');
  delete s.flags.priceAt; delete s.sflags.priceHow;
  if (!how || !player(s).alive || !his(s, e)) return;
  if (how !== 'fell' && !his(s, p)) return;
  const prov = PROVINCES[s.player.command?.province ?? '']?.name;
  s.pending.push({ eventId: 'price_letter', ctx: { how, p, e, w: prov ? `his end of the field in ${prov}` : 'his end of the field' } });
}
