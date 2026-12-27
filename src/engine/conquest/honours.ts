// Conquest: armies that are somebody (R735). A band that has won twice gets a name, and its loss is felt; a commander learns
// from the way he won; and a beaten one may be wounded, or taken, and has his price.
import { TITLES } from '../../data/conquest/titles';
import { clamp, rand } from '../rng';
import { power } from './proelium';
import { free } from './orders';
import { dice, did, eats, other, placeOf, sideOf, wintry, type Army, type Conquest, type Fight, type Lesson, type News, type Unit, type Who } from './state';

type Say = (c: Conquest, n: News) => void;
export interface Before { a: Army; units: Unit[]; men: number[] }
export const before = (a: Army): Before => ({ a, units: a.units.slice(), men: a.units.map((u) => u.men) });
export interface Honour { /** a band of yours has a name now */ named?: string; /** a named band is no more, and whose it was */ gone?: [string, Who][]; /** a commander was wounded, or taken */ hurt?: string; caught?: [string, Who] }
export const GENERAL = 5, OFFICER = 3;
/** The battles after which a man has learnt something. */
const LEARNS = [1, 3, 6];

/** The name for a band that has earned one: from the lists of its war, or from where it won. */
export function titleFor(c: Conquest, side: Who, u: Unit, at: string): string {
  const used = new Set([...c.armies.flatMap((a) => a.units.map((x) => x.title)), ...(c.lost ?? []).map((x) => x.title)]), l = TITLES[c.war]?.[side][u.k] ?? [];
  return (u.name ? undefined : l.find((x) => !used.has(x))) ?? [`The victors of ${placeOf(c, at).name.replace(/^The /, 'the ')}`, `The steadfast of ${placeOf(c, at).name.replace(/^The /, 'the ')}`, `The survivors of ${placeOf(c, at).name.replace(/^The /, 'the ')}`].find((x) => !used.has(x)) ?? ['The old hands', 'The hard men', 'The front rank', 'The unbroken'].find((x) => !used.has(x)) ?? 'The old hands';
}
/** What there was to learn in that battle, the likeliest first. */
export function lessonsOf(c: Conquest, f: Fight, a: Army, kept: number): Lesson[] {
  const came = (f.attack ? c.me : other(c.me)) === a.side, horse = a.units.filter((u) => u.k === 'horse').length;
  const l: (Lesson | false)[] = [!!f.lair && !came && 'snare', f.kind === 'siege' && came && 'walls', a.side === c.me && f.lane !== undefined && 'voice', !!a.tired && came && 'march', !came && 'rock', (wintry(c) || !eats(c, a, f.at)) && 'store', horse >= 2 && 'horse', kept > 0.85 && 'care', 'foot', 'purse', 'care', 'horse', 'rock'];
  return [...new Set(l.filter((x): x is Lesson => !!x))].filter((x) => a.chief.gift !== x && a.aide?.gift !== x && !a.chief.knows?.includes(x));
}
const LIKES: Lesson[] = ['march', 'foot', 'horse', 'rock', 'walls', 'care', 'snare', 'purse', 'store', 'voice'];
export const learn = (a: Army, x: Lesson): void => { (a.chief.knows ??= []).push(x); };
export const likes = (l: readonly Lesson[]): Lesson => l.slice().sort((x, y) => LIKES.indexOf(x) - LIKES.indexOf(y))[0];

/** After a battle on land: names, lessons, wounds, prisoners. */
export function aftermath(c: Conquest, f: Fight, win: Army | undefined, lose: Army | undefined, was: Before[], say: Say): Honour {
  const s = dice(c), out: Honour = {}, at = f.at;
  for (const b of was) {
    if (b.a.chief.knows?.includes('care')) b.units.forEach((u, i) => { if (b.a.units.includes(u)) u.men = Math.min(100, Math.round(u.men + (b.men[i] - u.men) * 0.4)); });
    const gone = b.units.filter((u) => u.title && !b.a.units.includes(u));
    for (const u of gone) {
      (c.lost ??= []).push({ of: b.a.side, title: u.title!, k: u.k }); (out.gone ??= []).push([u.title!, b.a.side]); did(c, b.a.side, 'standard');
      say(c, { at, by: other(b.a.side), kind: 'name', text: `${u.title} fell, and ${b.a.side === c.me ? 'the standard is lost' : 'you have the standard'}`, good: b.a.side !== c.me });
    }
    if (gone.length) { b.a.shaken = c.turn + 2; c.silver[other(b.a.side)] += gone.length; }
  }
  if (win?.units.length) {
    delete win.shaken; const wins = (win.chief.wins = (win.chief.wins ?? 0) + 1), old = win.units.filter((u) => u.vet >= 2 && !u.title).sort((x, y) => power(y) - power(x))[0];
    if (old) { old.title = titleFor(c, win.side, old, at); did(c, win.side, 'name'); if (win.side === c.me) out.named = old.title; }
    if (win.chief.knows?.includes('purse')) c.silver[win.side] += 2;
    if (LEARNS.includes(wins)) {
      const b = was.find((x) => x.a === win), kept = b ? win.units.reduce((n, u) => n + u.men, 0) / Math.max(1, b.men.reduce((n, m) => n + m, 0)) : 1, l = lessonsOf(c, f, win, kept).slice(0, 2) as [Lesson, Lesson];
      if (win.side !== c.me || (c.column && win.id !== c.column.id)) learn(win, likes(l)); else if (l.length === 2) (c.asks ??= []).unshift({ id: 'lesson', army: win.id, at: win.at, pick: l });
      did(c, win.side, 'lesson');
    }
  }
  if (lose) {
    const x = lose.chief, mine = lose.side === c.me, r = rand(s);
    if (!lose.units.length) {
      if (r < 0.5 && x.gift) {
        (c.held ??= []).push({ name: x.name, of: lose.side, ...(x.general ? { general: true as const } : {}) }); if (x.general) c.hired.push(`+${x.name}`); out.caught = [x.name, lose.side]; did(c, lose.side, 'caught');
        say(c, { at, by: other(lose.side), kind: 'taken', text: `${x.name} is ${mine ? 'a prisoner' : 'your prisoner'}`, good: !mine });
        const n = x.general ? GENERAL : OFFICER; if (mine) (c.asks ??= []).push({ id: 'ransom', who: x.name, n }); else caught(c, x.name, n, lose.side);
      } else free(c, x.name);
      if (lose.aide) free(c, lose.aide.name);
    } else if (r < 0.24 && x.health > 0) { x.health = clamp(Math.min(x.health, 100) - 40 - Math.floor(rand(s) * 25), 10, 100); if (mine) out.hurt = x.name; did(c, lose.side, 'wound'); say(c, { at: lose.at, by: other(lose.side), kind: 'name', text: `${x.name} is carried off wounded`, good: !mine }); }
  }
  return out;
}
/** He is among his own again, and can be given an army. */
/** A man of his in your hands: his own side buys him back, if it can. But the man who comes again in every war (sworn.ts) is brought before you, and what you do with him he remembers (R788): it was one line, "is taken". */
export function caught(c: Conquest, who: string, n: number, side: Who): void { const r = c.dux?.rival; if (r?.face && r.name === who) (c.asks ??= []).unshift({ id: 'chains', who }); else if (c.silver[side] >= n) (c.asks ??= []).push({ id: 'captive', who, n }); }
export function release(c: Conquest, name: string): void { if (c.dux && c.held?.some((x) => x.name === name && x.of !== c.me)) (c.dux.freed ??= []).push(name); c.held = (c.held ?? []).filter((x) => x.name !== name); c.hired = c.hired.filter((x) => x !== name && x !== `+${name}`); }
export const peopleOf = (c: Conquest, side: Who): string => sideOf(c, side).name;
