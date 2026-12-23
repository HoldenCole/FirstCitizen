// A year in a province as one story (R596): four scenes with the same people in them, spread over the months of a governor's
// command or of an officer's year on the staff. The words are data/anniProvinciae.ts. A house does not live the same one twice
// until it has lived them all.
import type { GameState } from './types';
import { lateWest } from './galliae';
import { EVENTS } from './events';
import { NAMES, PROV_STORIES, type Prov, type ProvStory } from '../data/anniProvinciae';
import { PROVINCES, provinceNameIn } from '../data/world';
import { isFastiMan } from './fasti';
import { steady } from './intima';
import { PROVINCE_TONGUES } from './linguae';
import { told, type Ctx } from './scenae';
import { player, shortName } from './util';

/** the first scene comes after so many months in the province, and the next after so many more */
const FIRST = 1, GAP = 2, BETWEEN = 5;
const now = (s: GameState): number => s.stats.monthsPlayed;
const post = (s: GameState): { province: string; seat: 'gov' | 'staff'; chief: string } | undefined => {
  const c = s.player.command, t = s.player.staffPost;
  return c ? { province: c.province, seat: 'gov', chief: '' } : t ? { province: t.province, seat: 'staff', chief: t.governorId } : undefined;
};
const tongue = (s: GameState, prov: string): string => {
  const t = PROVINCE_TONGUES[prov];
  return !t || (t.until !== undefined && s.year > t.until) ? 'latin' : t.t[0];
};
/** In a war for the throne nobody comes to a commander about a quarry or a bridge. */
const onTheMarch = (s: GameState): boolean => !!s.sflags.purple || (s.era === 'civil_war' && s.sflags.cwRebel === s.playerId);
/** The stories whose last scene is his going home: it waits for the last months of his term, and the story is not begun
 *  when there is no room for the three before it. */
const GOES_HOME = new Set(PROV_STORIES.filter((x) => x.id !== 'pons').map((x) => x.id));
const termOf = (s: GameState): number => (s.player.command ?? s.player.staffPost)?.untilYear ?? s.year;
const roomFor = (s: GameState): boolean => termOf(s) !== s.year || s.month <= 5;
const leavingSoon = (s: GameState): boolean => s.year > termOf(s) || (s.year === termOf(s) && s.month >= 9);
const did = (s: GameState): string[] => (s.sflags.provDid ?? '').split(' ').filter(Boolean);
const storyOf = (s: GameState): ProvStory | undefined => PROV_STORIES.find((x) => x.id === s.sflags.provStory);

function prov(s: GameState): Prov {
  const p = post(s), [man, woman, boy, old, speech] = NAMES[tongue(s, p?.province ?? '')] ?? NAMES.latin, chief = s.people[p?.chief ?? ''];
  return { man, woman, boy, old, tongue: speech, prov: provinceNameIn(p?.province ?? 'sicilia', s.year), chief: chief ? shortName(chief) : 'the governor', name: player(s).praenomen, did: (n) => did(s)[n] ?? '' };
}
/** Which of them could be lived here. */
export function mayLive(s: GameState): ProvStory[] {
  const p = post(s);
  if (!p || p.province === 'italia' || lateWest(s, p.province)) return []; // the West after 407 has its own (engine/gubernator.ts)
  const chief = s.people[p.chief], t = tongue(s, p.province);
  return PROV_STORIES.filter((x) => x.for === p.seat && (!x.role || s.player.staffPost?.role === x.role)
    && (!x.strange || (t !== 'latin' && t !== 'greek' && s.year - PROVINCES[p.province].from > 14))
    && (!x.chief || (!!chief?.alive && !chief.hist && !isFastiMan(s, chief.id))));
}
const closed = (s: GameState): void => { delete s.sflags.provStory; delete s.sflags.provDid; delete s.sflags.provAt; };

/** The next scene of the year, in a month when nothing else is asked of him. */
export function provinceScene(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  const p = post(s);
  const where = p && `${s.playerId}:${p.seat}:${p.province}:${p.chief}`;
  if (s.sflags.provStory && s.sflags.provAt !== where) closed(s); // he has gone home, or died, with it half told
  if (!p || !where || s.player.command?.war || onTheMarch(s) || s.pending.length) return undefined;
  let x = storyOf(s);
  if (!x) {
    if (s.sflags.provWas !== where) { s.sflags.provWas = where; s.flags.provNext = now(s) + FIRST; }
    if (now(s) < (s.flags.provNext ?? 0)) return undefined;
    const seen = (s.sflags.provSeen ?? '').split(' '), may = mayLive(s).filter((y) => !seen.includes(y.id));
    if (!roomFor(s)) return undefined;
    x = may.sort((a, b) => steady(s.seed, a.id, s.playerId) - steady(s.seed, b.id, s.playerId))[0];
    if (!x) return undefined;
    s.sflags.provStory = x.id; s.sflags.provAt = where; s.sflags.provDid = '';
    s.sflags.provSeen = [...seen.filter(Boolean), x.id].join(' ');
  } else if (now(s) < (s.flags.provNext ?? 0)) return undefined;
  const n = did(s).length;
  if (n >= x.scenes.length) { closed(s); return undefined; }
  if (n === x.scenes.length - 1 && GOES_HOME.has(x.id) && !leavingSoon(s)) return undefined;
  s.flags.provNext = now(s) + GAP;
  return { eventId: 'annus_prov', ctx: { k: x.id, n } };
}
const sceneOf = (c: Ctx) => (PROV_STORIES.find((x) => x.id === c.k) ?? PROV_STORIES[0]).scenes[Number(c.n) || 0];

Object.assign(EVENTS, {
  annus_prov: told({
    id: 'annus_prov', image: '🏺', title: (_s, c) => sceneOf(c).title, valid: (s, c) => !!post(s) && s.sflags.provStory === c.k,
  }, {
    beat: (s, c) => sceneOf(c).beat(prov(s)), acts: 1,
    then: (s, c, _i, x, _out, ok) => {
      s.sflags.provDid = [...did(s), ok ? x.k ?? '-' : `${x.k}No`].join(' ');
      if (Number(c.n) >= 3) { closed(s); s.flags.provNext = now(s) + BETWEEN; }
    },
  }),
});
