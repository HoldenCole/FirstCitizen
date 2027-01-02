// The houses that ask for him (R892). He was eighteen, and good at what he did, and no one ever came: he had to open the page of
// matches himself. Now a house comes to him, within a year or so of his eighteenth birthday, and then another from time to time
// while he is free: the more people think of him, the better the house. It finds him in the camp as well, by letter. He may take
// her, ask for more with her, see her first (which opens her page, engine/amor.ts), or say no. The words are data/proci.ts.
import { COMES, MEET_FIRST, MORE, NO_THANKS, SHE, WRITES } from '../data/proci';
import { begin, betroth, giverOf, giverWord } from './amor';
import { amorOf } from './amorState';
import { isCaptive } from './captiveState';
import { fortAge } from './castellumState';
import { isWard } from './childState';
import * as fx from './effects';
import { EVENTS } from './events';
import { marriageCandidates, refusedLately, type Match } from './family';
import { matchHouse } from './gensName';
import { nameOf } from './intima';
import { lot } from './origoState';
import { ownMatches } from './ownClass';
import { chance, clamp } from './rng';
import { told, type Ctx } from './scenae';
import { tellIndex } from './told';
import type { GameState } from './types';
import { addRelation, age, player, shortName, WED_AGE } from './util';

const now = (s: GameState): number => s.stats.monthsPlayed;
/** The lists as they would be if he were at home, and in a lucky month: a letter goes anywhere. */
function asHome<T>(s: GameState, f: () => T): T {
  const p = s.player, was = { rome: p.inRome, sol: p.soldier, m: s.month }; p.inRome = true; delete p.soldier; if (s.month === 1 || s.month === 4) s.month++;
  try { return f(); } finally { p.inRome = was.rome; if (was.sol) p.soldier = was.sol; s.month = was.m; }
}
const lists = (s: GameState): Match[] => asHome(s, () => [...marriageCandidates(s, s.playerId), ...ownMatches(s, s.playerId)]).filter((m) => m.person.gender === 'f' && age(s, m.person) >= WED_AGE && !m.person.hist && !refusedLately(s, m.person.id));
/** What people say of him, from 0 to 1: his skills, his name, and what he has done with a sword. */
const merit = (s: GameState): number => { const pc = player(s), best = Object.values(pc.stats).sort((a, b) => b - a); return clamp((best[0] + best[1] - 8) / 18 + pc.dignitas / 200 + (s.player.soldier?.renown ?? 0) / 300 + (s.flags.tab_name ?? 0) / 300, 0, 1); };
const prest = (s: GameState, m: Match): number => (m.station ? 0 : 10 + (matchHouse(s, m.person).fam.prestige ?? 0) + m.dowry / 1000);
/** Who asks now: of those who would say yes, a better house for a better man. */
export function whoAsks(s: GameState): Match | undefined {
  const asked = (s.sflags.pro_asked ?? '').split(' '), l = lists(s).filter((m) => m.acceptChance >= 0.3 && !asked.includes(m.person.id)).sort((a, b) => prest(s, a) - prest(s, b) || a.person.id.localeCompare(b.person.id));
  return l[clamp(Math.floor(merit(s) * l.length) + (lot(s.seed, `pro${now(s)}`) % 3) - 1, 0, l.length - 1)];
}
const matchOf = (s: GameState, c: Ctx): Match | undefined => lists(s).find((m) => m.person.id === c.id);
const away = (s: GameState): boolean => !s.player.inRome;
function put(s: GameState, m: Match, t: string): string {
  const own = !!m.station, g = own ? undefined : giverOf(s, m.person), w = own ? 'father' : giverWord(s, m.person);
  const who: Record<string, string> = { n: nameOf(m.person), f: g?.alive ? shortName(g) : `her ${w}`, w, h: own ? `the ${m.person.nomen}` : `the ${matchHouse(s, m.person).fam.nomen}`, a: String(age(s, m.person)), d: w === 'father' ? 'daughter' : w === 'brother' ? 'sister' : w === 'uncle' ? 'niece' : w === 'cousin' ? 'cousin' : 'ward' };
  return t.replace(/\{([nfwhad])\}/g, (_x, k: string, at: number) => (at === 0 || /(^|\n|[.?!]"? |")$/.test(t.slice(0, at)) ? who[k].replace(/^./, (x) => x.toUpperCase()) : who[k]));
}
const MORE_BY = 1.4, CROSS = 4, NAY = 2;
const moreOdds = (s: GameState, m: Match): number => clamp(fx.checkChance(s, 'oratory', 8) * 0.6 + m.acceptChance * 0.4, 0.1, 0.9);
const den = (n: number): string => `${n.toLocaleString('en-US')} denarii`;
const tenth = (n: number): number => Math.round(n / 10) * 10;
EVENTS.pro_venit = told({ id: 'pro_venit', image: '💍', title: (_s, c) => (c.far ? 'A Letter About a Wedding' : 'Somebody Has Come About a Wedding'), valid: (s, c) => !player(s).spouseId && !amorOf(s) && !!matchOf(s, c) }, {
  who: (s, c) => matchOf(s, c)?.person,
  beat: (s, c) => {
    const m = matchOf(s, c); if (!m) return undefined; const pr = m.station ? '' : ` The house of ${put(s, m, '{h}')}`;
    const text = put(s, m, `${(c.far ? WRITES : COMES)[Number(c.v) || 0] ?? COMES[0]}\n\n${SHE[Number(c.w) || 0] ?? SHE[0]}${m.station ? ` Her father is ${m.station}.` : `${pr} would be joined to yours.`} She would bring ${den(tenth(m.dowry))}.`);
    const wait = away(s) ? ', and the wedding waits until you are home' : ', and the wedding is some months off';
    return { text, opts: [
      { say: 'Say yes.', then: '', also: `you are betrothed${wait}; ${den(tenth(m.dowry))} with her` },
      { say: 'Say yes, for a little more.', then: put(s, m, MORE.yes), p: moreOdds(s, m), also: `betrothed, with ${den(tenth(m.dowry * MORE_BY))}`, bad: put(s, m, MORE.no), alsoBad: m.station ? 'he goes home' : `he goes home, and his house thinks the less of yours (−${CROSS})` },
      ...(away(s) ? [] : [{ say: 'Say that you would like to meet her first.', then: put(s, m, MEET_FIRST), also: 'you may call on her (Family), and ask for her when you like' }]),
      { say: 'Say no, and thank him.', then: put(s, m, NO_THANKS), also: m.station ? 'somebody else may come another year' : `his house −${NAY}; somebody else may come another year` }] };
  },
  acts: 1, most: 4,
  then: (s, c, i, _x, out, ok) => {
    const m = matchOf(s, c); if (!m) return out; const last = away(s) ? 2 : 3, fam = m.station ? undefined : matchHouse(s, m.person).fam.id;
    if (i === last) { if (fam) addRelation(s, fam, -NAY); return out; }
    if (i === 2) { begin(s, m, 'domus'); return out; }
    if (i === 1 && !ok) { if (fam) addRelation(s, fam, -CROSS); return out; }
    const t = asHome(s, () => betroth(s, i === 1 ? { ...m, dowry: m.dowry * MORE_BY } : m)); return [out, t].filter(Boolean).join('\n\n');
  },
});

/** At eighteen it is not long before somebody comes; and while he is free somebody comes again, but not for ever. */
const AGAIN = 11, MOST = 6, OLDEST = 45;
export function proci(s: GameState): void {
  const pc = player(s), a = age(s, pc);
  if (s.gameOver || !pc.alive || pc.gender !== 'm' || pc.spouseId || pc.betrothedTo || amorOf(s) || isWard(s) || a < WED_AGE || a > OLDEST || pc.exiled || isCaptive(s) || s.pending.length) return;
  if (s.player.soldier && fortAge(s)) return; // the law of those years: a man in the ranks has no wife (engine/vitaCastrensis.ts)
  const n = s.flags.pro_n ?? 0; if (n >= MOST) return;
  const first = (s.flags.pro_in ??= now(s)), due = n ? (s.flags.pro_at ?? first) + AGAIN : first + 2 + lot(s.seed, 'proci') % 7;
  if (now(s) < due || !chance(s, 0.6)) return;
  const m = whoAsks(s); if (!m) return;
  const far = away(s); s.flags.pro_n = n + 1; s.flags.pro_at = now(s); s.sflags.pro_asked = [...(s.sflags.pro_asked ?? '').split(' ').filter(Boolean), m.person.id].slice(-8).join(' ');
  s.pending.push({ eventId: 'pro_venit', ctx: { id: m.person.id, v: tellIndex(s, far ? 'pro_writes' : 'pro_comes', (far ? WRITES : COMES).map((_x, i) => i)), w: lot(s.seed, `she${m.person.id}`) % SHE.length, ...(far ? { far: 1 } : {}) } });
}
