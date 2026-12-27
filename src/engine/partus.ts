// A birth in the house (R711): chosen when the child is born and kept in the scene, so that no two in one life are told alike
// (the words are data/partus.ts). His wife is there, and what he does that night is what she remembers. No dice.
import { BIRTHS, FEASTED, HER_WISHES, QUIET, SAT, type Cradle } from '../data/partus';
import { keepInMind, nameOf, steady } from './intima';
import { tellIndex } from './told';
import { age, fullName, player } from './util';
import type { GameState, Person } from './types';
import * as fx from './effects';
import { wifeAtHome } from './exsiliumState';

type Ctx = Record<string, string | number>;
const childOf = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.childId)];
const herOf = (s: GameState, c: Ctx): Person | undefined => { const k = childOf(s, c), w = k && s.people[k.motherId ?? '']; return w?.alive ? w : undefined; };
const atHand = (s: GameState): boolean => s.player.inRome && !player(s).exiled; // from the day the column leaves for Cannae he is not (engine/cannaeEquites.ts columnMonthly): until then he is at home
/** She can be spoken to: he is at home, or she went with him into exile. */
export const withHer = (s: GameState, c: Ctx): boolean => !!herOf(s, c) && (atHand(s) || (!!player(s).exiled && !wifeAtHome(s, herOf(s, c)!)) || (s.sflags.novaRoma === 'went' && s.year >= 330));

function cradle(s: GameState, k: Person, w: Person, far = 'far from home', stand = 'your brother'): Cradle {
  const all = w.childrenIds.map((id) => s.people[id]).filter((x): x is Person => !!x && x.id !== k.id), alive = all.filter((x) => x.alive);
  const sib = alive.filter((x) => age(s, x) >= 3 && age(s, x) < 17).sort((a, b) => b.birthYear - a.birthYear)[0];
  const dead = all.filter((x) => !x.alive && (x.deathYear ?? 0) - x.birthYear < 14).pop();
  const boy = k.gender === 'm';
  return {
    W: nameOf(w), K: fullName(k), k: nameOf(k), boy, he: boy ? 'he' : 'she', him: boy ? 'him' : 'her', his: boy ? 'his' : 'her', day: boy ? 'ninth' : 'eighth',
    sib: sib && { name: nameOf(sib), age: age(s, sib), she: sib.gender === 'f' }, n: alive.length, sisters: alive.filter((x) => x.gender === 'f').length, brothers: alive.filter((x) => x.gender === 'm').length,
    years: age(s, w), lost: dead && nameOf(dead), weak: w.health < 45 || k.health < 45 || steady(k.id, 'hard birth') < 0.12, far, stand,
    held: player(s).childrenIds.some((id) => id !== k.id && !!s.people[id] && s.people[id].adoptedBy !== s.playerId),
  };
}
const fits = (s: GameState, c: Cradle): number[] => {
  const w = s.people[player(s).spouseId ?? ''], at = player(s).exiled && !(w && wifeAtHome(s, w)) ? 'exile' : atHand(s) || (s.sflags.novaRoma === 'went' && s.year >= 330) ? 'home' : 'away';
  return BIRTHS.flatMap((b, i) => (b.at === at && (b.ok?.(c) ?? true) ? [i] : []));
};
/** Which telling, settled when the child is born: what is true of this birth alone before what is true of any. */
export function birthCtx(s: GameState, k: Person): Ctx {
  const w = s.people[k.motherId ?? ''], c: Ctx = { childId: k.id, male: k.gender === 'm' ? 1 : 0 };
  if (!w?.alive) return c;
  const all = fits(s, cradle(s, k, w)), own = all.filter((i) => BIRTHS[i].first && !((s.flags.told_partus ?? 0) & (1 << i)));
  c.v = tellIndex(s, 'partus', own.length ? own : all);
  return c;
}
/** The words, or nothing when there is nobody to say them (the plain announcement stands). A man who has gone abroad or come home
 *  since it was queued reads one that is true of where he is now. */
export function birthText(s: GameState, c: Ctx, far: string, stand: (k: Person) => string): string | undefined {
  const k = childOf(s, c), w = herOf(s, c);
  if (!k || !w) return undefined;
  const x = cradle(s, k, w, far, stand(k)), ok = fits(s, x), v = Number(c.v ?? -1);
  return ok.length ? BIRTHS[ok.includes(v) ? v : ok[ok.length - 1]].text(x) : undefined;
}
const line = (s: GameState, key: string, list: string[]): string => list[tellIndex(s, key, [...list.keys()])];
export const feasted = (s: GameState): string => line(s, 'partusFeast', FEASTED);
export const quiet = (s: GameState): string => line(s, 'partusQuiet', QUIET);
export function satWithHer(s: GameState, c: Ctx): string {
  const w = herOf(s, c)!, k = childOf(s, c)!;
  keepInMind(s, w, `sat up with her on the night when ${nameOf(k)} was born`, 8);
  w.health = Math.min(100, w.health + 3);
  return fx.join(line(s, 'partusSat', SAT), 'her opinion +8, her health +3', fx.influence(s, -2));
}
export function askedHer(s: GameState, c: Ctx): string {
  const w = herOf(s, c)!, k = childOf(s, c)!, can = HER_WISHES.flatMap((x, i) => (!x.boy || k.gender === 'm' ? [i] : []));
  const x = HER_WISHES[tellIndex(s, 'partusWish', can)];
  keepInMind(s, w, `${x.keep}, when ${nameOf(k)} was a day old`, 3);
  k.stats[x.stat] = Math.min(25, k.stats[x.stat] + 1);
  return fx.join(x.say, `${nameOf(k)}'s ${x.stat} +1`, 'her opinion +3');
}
