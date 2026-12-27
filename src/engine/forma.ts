// The shape of a life (R545): the strongest things a man did to other people, good and bad, read from the memory that the
// house already keeps (engine/una.ts), and turned into something that one of them can say aloud. Read by the look back at
// forty, by the fall and by the funeral (engine/vitae.ts). Pure: no dice, no state.
import { friendly } from './bonds';
import type { GameState, Person } from './types';
import { sharedWith } from './una';
import { DEED_WORDS } from './nature';
import { bestFriend, childrenNow, motherNow, nameOf, wifeNow } from './intima';
import { servant, SERVANT_NAMES } from './householdState';
import { age, player, shortName, yearLabel } from './util';

/** One deed and the one it was done to. `t` is "you gave him the money when he asked for a loan". */
export interface Mark { pid: string; name: string; f: boolean; t: string; v: number; y?: number }

const TOO_SMALL = 8;
/** Phrases that say what he thought, or are no deed: nobody stands up at a funeral to say them. */
const NO_DEED = /^you (were in|are |have |did not|had |said that you had|listened to (?:his|her)|talked|walked|sat up|sat and|sent a gift|said good evening|looked at the ceiling|nodded)/i;
/** What stands out, best and worst, one for each person: the heaviest first. */
export function marks(s: GameState): { best: Mark[]; worst: Mark[] } {
  const best: Mark[] = [], worst: Mark[] = [];
  for (const p of Object.values(s.people)) {
    if (!p.alive || p.id === s.playerId || p.exiled || age(s, p) < 14 || !(p.deeds?.length || p.inner?.said?.length || p.opMods?.length)) continue;
    const all = sharedWith(s, p).filter((x) => Math.abs(x.v) >= TOO_SMALL && !NO_DEED.test(x.t) && speakable(x.t));
    const mark = (x: (typeof all)[number]): Mark => ({ pid: p.id, name: p.familyId === s.playerFamilyId || p.gender === 'f' ? nameOf(p) : shortName(p), f: p.gender === 'f', t: x.t, v: x.v, ...(x.y !== undefined ? { y: x.y } : {}) });
    const up = all.find((x) => x.v > 0), down = all.find((x) => x.v < 0);
    if (up) best.push(mark(up));
    if (down) worst.push(mark(down));
  }
  const heavy = (a: Mark, b: Mark) => Math.abs(b.v) - Math.abs(a.v) || a.pid.localeCompare(b.pid);
  return { best: best.sort(heavy), worst: worst.sort(heavy) };
}
/** The last time that he stood up in public for you (1) or against you (−1); 0: he never has (R728). It goes before any
 *  older thing: nobody stands for a man in March and against him in July over what was forgiven in March. */
export const stood = (s: GameState, pid: string): 1 | -1 | 0 => { const x = (s.sflags.stoodBy ?? '').split('|').find((y) => y.slice(1) === pid); return !x ? 0 : x[0] === '+' ? 1 : -1; };
export function noteStood(s: GameState, pid: string, side: 1 | -1): void {
  s.sflags.stoodBy = [...(s.sflags.stoodBy ?? '').split('|').filter((y) => y && y.slice(1) !== pid), `${side > 0 ? '+' : '-'}${pid}`].slice(-24).join('|');
}
/** Does he hold it against him still? Not when he likes him well enough, is his sworn friend or lends to him, or remembers a
 *  better thing than the bad one. What was heavy takes more liking to outweigh. */
export function stillWronged(s: GameState, m: Mark, all = marks(s)): boolean {
  const p = s.people[m.pid];
  return !!p && stood(s, p.id) !== 1 && p.opinion < Math.max(10, Math.abs(m.v) / 2) && !friendly(s, p.id) && !(s.player.debts ?? []).some((d) => d.personId === p.id) && !all.best.some((b) => b.pid === m.pid && b.v >= Math.abs(m.v));
}
const speakable = (t: string): boolean => /^you [a-z]/.test(t) && !/[|"]|\d{4,}/.test(t) && t.length < 110;

/** Turned into the speech of the one it was done to: "he gave me the money when I asked for a loan". */
export function saidBy(m: { t: string; f: boolean }): string {
  // an old save may keep a memory in the present ("you wait on him in the mornings"): what is remembered is past
  m = { ...m, t: m.t.replace(/^you (wait|trade|call)\b/, 'you $1ed').replace('tradeed', 'traded') };
  let t = m.t.replace(/^you /, 'he ').replace(/^he were (\w+s) together/, 'we were $1 together').replace(/^he were\b/, 'he was').replace(/\byou were\b/g, 'he was').replace(/\byou have\b/g, 'he has').replace(/\byou are\b/g, 'he is')
    .replace(/\byourself\b/g, 'himself').replace(/\byour\b/g, 'his').replace(/\byou\b/g, 'he');
  const rest = m.t.replace(/^you /, '');
  if (DEED_WORDS.has(rest)) return t; // a great choice of his life: "him" in it is another man
  const own = m.t.replace(/^you \w+/, '');
  if (m.f) { if (/\b(her|she|herself)\b/.test(own)) t = t.replace(/\bher (?=(?:own |dead )?(?:father|brother|sister|son|daughter|house|family|mother|hands?|money|dowry|portion|name|husband|people|kin|kinsman|word|hair|room|keys|day|bedside|ring|chair|fever|will|wishes|side|sake|wedding|marriage|vow|opinion|smile|head|eyes|feet|mind|honour|fault|death|counsel|litter|teacher|jewels|freedom|quarrel|stories|step(?:son|daughter|mother)?|own)\b)/g, 'my ').replace(/\bher\b/g, 'me').replace(/\bherself\b/g, 'myself').replace(/\bshe was\b/g, 'I was').replace(/\bshe\b/g, 'I'); }
  else if (/\b(him|his|he|himself)\b/.test(own)) {
    // the first word is the dead man; every "he" and "him" of the old sentence was the speaker
    const [head, tail] = [m.t.match(/^you \w+/)![0], own];
    const spoke = tail.replace(/\bhimself\b/g, 'myself').replace(/\bhis\b/g, 'my').replace(/\bhim\b/g, 'me').replace(/\bhe was\b/g, 'I was').replace(/\bhe\b/g, 'I').replace(/\byourself\b/g, 'himself').replace(/\byou were\b/g, 'he was').replace(/\byour\b/g, 'his').replace(/\byou\b/g, 'he');
    t = `${head.replace(/^you /, 'he ').replace(/^he were/, 'he was')}${spoke}`;
  }
  return t;
}
/** "In 63 BC he gave me the money." */
export const sentence = (m: { t: string; f: boolean; y?: number }): string => { const x = saidBy(m); return m.y !== undefined ? `In ${yearLabel(m.y)} ${x}.` : `${x.charAt(0).toUpperCase()}${x.slice(1)}.`; };

/** With no steward in the house a name is found for the man who sees to things: never that of one who is known to be dead (R848). */
function stewardless(s: GameState): string {
  const n = SERVANT_NAMES.length, gone = (x: string): boolean => s.log.some((l) => l.text.includes(`${x} has died`) || l.text.includes(`${x} is dead`));
  for (let i = 0; i < n; i++) { const x = SERVANT_NAMES[((s.seed >>> 4) + i) % n]; if (!gone(x)) return x; }
  return SERVANT_NAMES[(s.seed >>> 4) % n];
}
/** Who is about him: those who can come into a scene. */
export interface About { wife: string; child: string; childF: boolean; mother: string; friend: string; steward: string; he: string }
export function about(s: GameState): About {
  const w = wifeNow(s), k = childrenNow(s).filter((p) => age(s, p) >= 7).sort((a, b) => a.birthYear - b.birthYear)[0], m = motherNow(s), f = bestFriend(s);
  const st = servant(s, 'dispensator') ?? servant(s, 'scriba') ?? servant(s, 'vilicus');
  return { wife: w ? nameOf(w) : '', child: k ? nameOf(k) : '', childF: k?.gender === 'f', mother: m ? nameOf(m) : '', friend: f && !f.exiled ? shortName(f) : '', steward: (st?.name ?? stewardless(s)).split(' ').pop()!, he: player(s).praenomen };
}
export const personOf = (s: GameState, id: unknown): Person | undefined => s.people[String(id ?? '')];
